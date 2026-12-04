/**
 * SSH remote access — Host half.
 *
 * Two jobs:
 * 1. Publish this process's tokenized Web URL to a 0600 pairing file, so a
 *    paired computer can read it over SSH instead of copying a login token.
 * 2. Drive SSH: reuse an existing ControlMaster (or ask the user to sign in
 *    once in Terminal), read the remote pairing file, forward the remote DSH
 *    loopback port to a local port, and open the resulting URL in a browser.
 */
import { spawn } from 'node:child_process'
import { chmod, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'
import { connect, createServer as createNetServer } from 'node:net'
import { homedir, hostname, userInfo } from 'node:os'
import path from 'node:path'

export const inject = ['webServer', 'connection']

const SSH_BIN = '/usr/bin/ssh'
const DEFAULT_LOCAL_PORT = 7788
const DEFAULT_SSH_PORT = 22
const LOGIN_TIMEOUT_MS = 180_000
const MAX_BODY_BYTES = 256 * 1024

class RemoteError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

function dshHome() {
  return process.env.DSH_HOME || path.join(homedir(), '.dsh')
}

function stateDir() {
  return path.join(dshHome(), 'remote-access')
}

function pairingPath() {
  return path.join(stateDir(), 'pairing.json')
}

function settingsPath() {
  return path.join(stateDir(), 'settings.json')
}

function controlPath(target, sshPort) {
  const digest = createHash('sha256').update(`${target}|${Number(sshPort)}`).digest('hex').slice(0, 16)
  return path.join(stateDir(), `ssh-${digest}.sock`)
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function shellQuote(value) {
  return `'${String(value).replaceAll("'", `'\\''`)}'`
}

function sshOptions(target, sshPort) {
  const options = [
    '-o', `ControlPath=${controlPath(target, sshPort)}`,
    '-o', 'ConnectTimeout=8',
    '-o', 'StrictHostKeyChecking=accept-new',
    '-o', 'ServerAliveInterval=15',
  ]
  if (Number(sshPort) !== DEFAULT_SSH_PORT) options.push('-p', String(Number(sshPort)))
  return options
}

/** Run one SSH invocation, bounded in time. Never uses a local shell. */
function runSsh(args, timeoutMs) {
  return new Promise((resolve) => {
    let child
    try {
      child = spawn(SSH_BIN, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    } catch (error) {
      resolve({ code: -1, stdout: '', stderr: String(error) })
      return
    }
    let stdout = ''
    let stderr = ''
    let settled = false
    const settle = (result) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      child.removeAllListeners()
      child.stdout?.removeAllListeners()
      child.stderr?.removeAllListeners()
      child.kill('SIGKILL')
      resolve(result)
    }
    const timer = setTimeout(() => settle({ code: -1, stdout, stderr: `${stderr}\n(ssh timed out)` }), timeoutMs)
    child.stdout?.on('data', (chunk) => {
      stdout += chunk
      if (stdout.length > 200_000) stdout = stdout.slice(-200_000)
    })
    child.stderr?.on('data', (chunk) => {
      stderr += chunk
      if (stderr.length > 60_000) stderr = stderr.slice(-60_000)
    })
    child.on('error', (error) => settle({ code: -1, stdout, stderr: `${stderr}\n${String(error)}` }))
    child.on('close', (code) => settle({ code: code ?? -1, stdout, stderr }))
  })
}

function canConnect(port) {
  return new Promise((resolve) => {
    const socket = connect({ host: '127.0.0.1', port })
    const done = (value) => {
      socket.removeAllListeners()
      socket.destroy()
      resolve(value)
    }
    socket.setTimeout(700)
    socket.once('connect', () => done(true))
    socket.once('timeout', () => done(false))
    socket.once('error', () => done(false))
  })
}

function canBind(port) {
  return new Promise((resolve) => {
    const server = createNetServer()
    server.once('error', () => resolve(false))
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)))
  })
}

async function readJsonFile(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch {
    return undefined
  }
}

async function writePrivateFile(file, value) {
  await mkdir(path.dirname(file), { recursive: true, mode: 0o700 })
  await writeFile(file, value, { mode: 0o600 })
  await chmod(file, 0o600)
}

async function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new RemoteError('body-too-large', 'Request body is too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(new RemoteError('invalid-json', 'Request body is not valid JSON'))
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

function isAdmitted(connection, headers) {
  try {
    const result = connection.admit({ headers })
    return typeof result === 'object' && result !== null && 'peer' in result
  } catch {
    return false
  }
}

function validTarget(value) {
  return typeof value === 'string'
    && /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}@[A-Za-z0-9][A-Za-z0-9.-]{0,252}$/.test(value)
}

function validPort(value) {
  const port = Number(value)
  return Number.isInteger(port) && port >= 1 && port <= 65535 ? port : undefined
}

function spawnDetached(command, args) {
  try {
    const child = spawn(command, args, { stdio: 'ignore', detached: true })
    child.on('error', () => {})
    child.unref()
    return true
  } catch {
    return false
  }
}

function openWithSystem(target) {
  if (process.platform === 'darwin') return spawnDetached('/usr/bin/open', [target])
  if (process.platform === 'win32') return spawnDetached('cmd', ['/c', 'start', '', target])
  return spawnDetached('xdg-open', [target])
}

export async function apply(ctx) {
  const connection = ctx.connection
  const webServer = ctx.webServer
  const settings = { pairing: true, sshPort: DEFAULT_SSH_PORT, localPort: DEFAULT_LOCAL_PORT, hosts: [] }
  const stored = await readJsonFile(settingsPath())
  if (stored && typeof stored === 'object') {
    if (typeof stored.pairing === 'boolean') settings.pairing = stored.pairing
    if (validPort(stored.sshPort)) settings.sshPort = Number(stored.sshPort)
    if (validPort(stored.localPort)) settings.localPort = Number(stored.localPort)
    if (Array.isArray(stored.hosts)) {
      settings.hosts = stored.hosts
        .filter((entry) => entry !== null && typeof entry === 'object' && typeof entry.target === 'string' && validTarget(entry.target))
        .map((entry) => ({
          target: entry.target,
          sshPort: validPort(entry.sshPort) ?? DEFAULT_SSH_PORT,
          lastConnectedAt: typeof entry.lastConnectedAt === 'string' ? entry.lastConnectedAt : new Date(0).toISOString(),
        }))
        .slice(0, 20)
    }
  }

  const attempts = new Map()
  const sessions = new Map()
  let publishedAt
  let publishError

  let writeChain = Promise.resolve()
  const saveSettings = () => {
    writeChain = writeChain
      .then(() => writePrivateFile(settingsPath(), `${JSON.stringify(settings, null, 2)}\n`))
      .catch((error) => {
        ctx.logger.warn('remote-ssh: settings were not saved: %s', error instanceof Error ? error.message : String(error))
      })
    return writeChain
  }

  const recordHost = async (target, sshPort) => {
    const connectedAt = new Date().toISOString()
    const existing = settings.hosts.find((host) => host.target === target && host.sshPort === sshPort)
    if (existing === undefined) settings.hosts.unshift({ target, sshPort, lastConnectedAt: connectedAt })
    else existing.lastConnectedAt = connectedAt
    settings.hosts = settings.hosts.slice(0, 20)
    await saveSettings()
  }

  const publishPairing = async () => {
    publishError = undefined
    if (!settings.pairing) {
      await rm(pairingPath(), { force: true })
      publishedAt = undefined
      return
    }
    try {
      const origin = webServer.getOrigin()
      const url = connection.authenticatedUrl(`${origin}/`)
      const parsed = new URL(url)
      const record = {
        version: 1,
        url,
        origin,
        host: hostname(),
        user: userInfo().username,
        port: Number(parsed.port || (parsed.protocol === 'https:' ? 443 : 80)),
        updatedAt: new Date().toISOString(),
      }
      await writePrivateFile(pairingPath(), `${JSON.stringify(record, null, 2)}\n`)
      publishedAt = record.updatedAt
    } catch (error) {
      publishError = error instanceof Error ? error.message : String(error)
      ctx.logger.warn('remote-ssh: pairing file was not published: %s', publishError)
    }
  }

  const pairingState = () => ({
    enabled: settings.pairing,
    file: pairingPath(),
    updatedAt: publishedAt,
    error: publishError,
  })

  const statePayload = () => ({
    pairing: pairingState(),
    defaults: { sshPort: settings.sshPort, localPort: settings.localPort },
    hosts: [...settings.hosts].sort((a, b) => b.lastConnectedAt.localeCompare(a.lastConnectedAt)),
    sessions: [...sessions.values()].map((session) => ({
      id: session.id,
      target: session.target,
      localPort: session.localPort,
      remotePort: session.remotePort,
      sshPort: session.sshPort,
      url: session.url,
      startedAt: session.startedAt,
    })),
  })

  const stopSession = (id) => {
    const session = sessions.get(id)
    if (!session) return false
    sessions.delete(id)
    try {
      session.child.kill('SIGKILL')
    } catch {
      // already gone
    }
    return true
  }

  const setAttempt = (attempt, patch) => {
    Object.assign(attempt, patch)
  }

  const ensureControlMaster = async (target, sshPort, attempt) => {
    if (attempt.cancelled) throw new RemoteError('cancelled', 'Connection attempt was cancelled')
    const check = await runSsh(['-S', controlPath(target, sshPort), '-O', 'check', target], 5_000)
    if (check.code === 0) return
    setAttempt(attempt, { phase: 'connecting' })
    const probe = await runSsh([...sshOptions(target, sshPort), target, 'true'], 15_000)
    if (attempt.cancelled) throw new RemoteError('cancelled', 'Connection attempt was cancelled')
    if (probe.code === 0) return
    const needsLogin = /permission denied|no more authentication methods|publickey,password|keyboard-interactive|too many authentication failures/i.test(probe.stderr)
    if (!needsLogin) {
      const detail = probe.stderr.trim().split('\n').filter(Boolean).slice(-3).join(' ')
      throw new RemoteError('ssh-unreachable', detail || 'SSH could not reach the host')
    }

    setAttempt(attempt, { phase: 'waiting-login' })
    if (process.platform !== 'darwin') {
      throw new RemoteError('login-required', 'Sign in to the SSH host first so this computer can reuse the connection')
    }
    const script = path.join(stateDir(), `login-${createHash('sha256').update(target).digest('hex').slice(0, 12)}.command`)
    const master = [
      '#!/bin/zsh',
      `exec ${shellQuote(SSH_BIN)} -M -fN -o ControlMaster=yes -o ControlPersist=8h`,
      ...sshOptions(target, sshPort).map((value) => (value.startsWith('-') ? value : shellQuote(value))),
      shellQuote(target),
    ].join(' ')
    await writePrivateFile(script, `${master}\n`)
    await chmod(script, 0o700)
    openWithSystem(script)

    const deadline = Date.now() + LOGIN_TIMEOUT_MS
    while (Date.now() < deadline) {
      if (attempt.cancelled) throw new RemoteError('cancelled', 'Connection attempt was cancelled')
      await sleep(1_000)
      const ready = await runSsh(['-S', controlPath(target, sshPort), '-O', 'check', target], 5_000)
      if (ready.code === 0) {
        rm(script, { force: true }).catch(() => {})
        return
      }
    }
    throw new RemoteError('login-timeout', 'SSH sign-in was not completed in the Terminal window')
  }

  const readPairing = async (target, sshPort) => {
    const result = await runSsh([
      ...sshOptions(target, sshPort),
      target,
      'cat "${DSH_HOME:-$HOME/.dsh}/remote-access/pairing.json"',
    ], 20_000)
    if (result.code !== 0) {
      throw new RemoteError('pairing-missing', result.stderr.trim() || 'Remote pairing file is unavailable')
    }
    try {
      return JSON.parse(result.stdout)
    } catch {
      throw new RemoteError('pairing-invalid', 'Remote pairing file is not valid JSON')
    }
  }

  const pickLocalPort = async (preferred) => {
    for (let port = preferred; port < preferred + 25; port += 1) {
      if (!(await canConnect(port)) && (await canBind(port))) return port
    }
    throw new RemoteError('no-port', 'No free local port is available')
  }

  const runAttempt = async (attempt) => {
    try {
      const { target, sshPort } = attempt
      await ensureControlMaster(target, sshPort, attempt)
      if (attempt.cancelled) throw new RemoteError('cancelled', 'Connection attempt was cancelled')

      setAttempt(attempt, { phase: 'reading' })
      const pairing = await readPairing(target, sshPort)
      if (!pairing || typeof pairing.url !== 'string') {
        throw new RemoteError('pairing-invalid', 'Remote pairing file has no URL')
      }
      let remoteUrl
      try {
        remoteUrl = new URL(pairing.url)
      } catch {
        throw new RemoteError('pairing-invalid', 'Remote pairing URL is not valid')
      }
      const remotePort = validPort(pairing.port) ?? Number(remoteUrl.port || 80)

      setAttempt(attempt, { phase: 'forwarding' })
      const localPort = await pickLocalPort(settings.localPort)
      const child = spawn(SSH_BIN, [
        ...sshOptions(target, sshPort),
        '-o', 'ControlMaster=no',
        '-o', 'ExitOnForwardFailure=yes',
        '-N',
        '-L', `127.0.0.1:${localPort}:127.0.0.1:${remotePort}`,
        target,
      ], { stdio: 'ignore' })
      child.on('error', () => {})
      child.on('exit', () => {
        const session = sessions.get(attempt.id)
        if (session && session.child === child) sessions.delete(attempt.id)
      })

      let ready = false
      for (let index = 0; index < 40; index += 1) {
        if (await canConnect(localPort)) {
          ready = true
          break
        }
        await sleep(200)
      }
      if (!ready) {
        child.kill('SIGKILL')
        throw new RemoteError('tunnel-failed', 'The SSH tunnel did not open its local port')
      }

      const localUrl = new URL(remoteUrl.href)
      localUrl.hostname = '127.0.0.1'
      localUrl.port = String(localPort)
      const session = {
        id: attempt.id,
        target,
        child,
        localPort,
        remotePort,
        sshPort,
        url: localUrl.href,
        startedAt: new Date().toISOString(),
      }
      sessions.set(session.id, session)
      await recordHost(target, sshPort)
      setAttempt(attempt, { state: 'done', phase: 'ready', url: localUrl.href, localPort })
      openWithSystem(localUrl.href)
    } catch (error) {
      const cancelled = attempt.cancelled === true
      const code = cancelled ? 'cancelled' : error instanceof RemoteError ? error.code : 'failed'
      setAttempt(attempt, {
        state: 'error',
        phase: 'failed',
        code,
        message: cancelled ? 'Connection attempt was cancelled' : error instanceof Error ? error.message : String(error),
      })
    }
  }

  await saveSettings()
  await publishPairing()

  const disposers = []

  disposers.push(webServer.register({
    kind: 'exact',
    path: '/remote-access/state',
    handler: (req, res) => {
      if (req.method !== 'GET') {
        res.writeHead(405, { allow: 'GET' })
        res.end()
        return
      }
      if (!isAdmitted(connection, req.headers)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return
      }
      sendJson(res, 200, statePayload())
    },
  }))

  disposers.push(webServer.register({
    kind: 'exact',
    path: '/remote-access/pairing',
    handler: async (req, res) => {
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'POST' })
        res.end()
        return
      }
      if (!isAdmitted(connection, req.headers)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return
      }
      try {
        const body = await readBody(req)
        settings.pairing = body.enabled !== false
        await saveSettings()
        await publishPairing()
        sendJson(res, 200, statePayload())
      } catch (error) {
        sendJson(res, 400, { error: error instanceof Error ? error.message : 'invalid request' })
      }
    },
  }))

  disposers.push(webServer.register({
    kind: 'exact',
    path: '/remote-access/hosts',
    handler: async (req, res) => {
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'POST' })
        res.end()
        return
      }
      if (!isAdmitted(connection, req.headers)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return
      }
      try {
        const body = await readBody(req)
        if (body.action !== 'forget' || !validTarget(body.target)) {
          sendJson(res, 400, { error: 'invalid-request' })
          return
        }
        const sshPort = validPort(body.sshPort) ?? settings.sshPort
        settings.hosts = settings.hosts.filter((host) => !(host.target === body.target && host.sshPort === sshPort))
        await saveSettings()
        sendJson(res, 200, statePayload())
      } catch (error) {
        sendJson(res, 400, { error: error instanceof Error ? error.message : 'invalid request' })
      }
    },
  }))

  disposers.push(webServer.register({
    kind: 'exact',
    path: '/remote-ssh/connect',
    handler: async (req, res) => {
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'POST' })
        res.end()
        return
      }
      if (!isAdmitted(connection, req.headers)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return
      }
      try {
        const body = await readBody(req)
        if (!validTarget(body.target)) {
          sendJson(res, 400, { error: 'invalid-target' })
          return
        }
        const sshPort = validPort(body.sshPort) ?? settings.sshPort
        for (const [id, existing] of attempts) {
          if (existing.state !== 'running' && attempts.size > 20) attempts.delete(id)
        }
        const attempt = {
          id: randomUUID(),
          target: body.target,
          sshPort,
          state: 'running',
          phase: 'connecting',
          startedAt: new Date().toISOString(),
          cancelled: false,
        }
        attempts.set(attempt.id, attempt)
        runAttempt(attempt)
        sendJson(res, 202, { id: attempt.id })
      } catch (error) {
        sendJson(res, 400, { error: error instanceof Error ? error.message : 'invalid request' })
      }
    },
  }))

  disposers.push(webServer.register({
    kind: 'exact',
    path: '/remote-ssh/attempt',
    handler: (req, res) => {
      if (req.method !== 'GET') {
        res.writeHead(405, { allow: 'GET' })
        res.end()
        return
      }
      if (!isAdmitted(connection, req.headers)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return
      }
      const id = new URL(req.url ?? '/', 'http://dsh.invalid').searchParams.get('id')
      const attempt = id ? attempts.get(id) : undefined
      if (!attempt) {
        sendJson(res, 404, { error: 'unknown-attempt' })
        return
      }
      sendJson(res, 200, {
        id: attempt.id,
        state: attempt.state,
        phase: attempt.phase,
        code: attempt.code,
        message: attempt.message,
        url: attempt.url,
        localPort: attempt.localPort,
        target: attempt.target,
      })
    },
  }))

  disposers.push(webServer.register({
    kind: 'exact',
    path: '/remote-ssh/disconnect',
    handler: async (req, res) => {
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'POST' })
        res.end()
        return
      }
      if (!isAdmitted(connection, req.headers)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return
      }
      try {
        const body = await readBody(req)
        if (typeof body.id === 'string') {
          stopSession(body.id)
          const pending = attempts.get(body.id)
          if (pending && pending.state === 'running') pending.cancelled = true
        } else {
          for (const id of [...sessions.keys()]) stopSession(id)
          for (const attempt of attempts.values()) {
            if (attempt.state === 'running') attempt.cancelled = true
          }
        }
        sendJson(res, 200, statePayload())
      } catch (error) {
        sendJson(res, 400, { error: error instanceof Error ? error.message : 'invalid request' })
      }
    },
  }))

  disposers.push(webServer.register({
    kind: 'exact',
    path: '/remote-ssh/open',
    handler: async (req, res) => {
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'POST' })
        res.end()
        return
      }
      if (!isAdmitted(connection, req.headers)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return
      }
      try {
        const body = await readBody(req)
        let target
        try {
          target = new URL(String(body.url))
        } catch {
          sendJson(res, 400, { error: 'invalid-url' })
          return
        }
        const owned = [...sessions.values()].some((session) => (
          target.hostname === '127.0.0.1' && Number(target.port) === session.localPort
        ))
        if (target.protocol !== 'http:' || !owned) {
          sendJson(res, 400, { error: 'invalid-url' })
          return
        }
        openWithSystem(target.href)
        sendJson(res, 200, { ok: true })
      } catch (error) {
        sendJson(res, 400, { error: error instanceof Error ? error.message : 'invalid request' })
      }
    },
  }))

  ctx.effect(() => () => {
    for (const dispose of disposers) {
      try {
        dispose()
      } catch {
        // already disposed
      }
    }
    for (const id of [...sessions.keys()]) stopSession(id)
    for (const attempt of attempts.values()) {
      if (attempt.state === 'running') attempt.cancelled = true
    }
    rm(pairingPath(), { force: true }).catch(() => {})
  }, 'remote-ssh: routes and processes')
}
