window.__ModuleLoader__.load({
  id: '@local/dsh-remote-ssh',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const NS = 'dsh-remote-ssh'

    const DICT = {
      zh: {
        nav: '远程访问',
        title: '远程访问',
        lede: '通过 SSH 在浏览器里使用另一台电脑的完整 DSH：不开放局域网端口，也不需要额外申请密钥。',
        connectTitle: '连接另一台电脑',
        connectDesc: '在对方电脑上安装并开启本插件，然后填入它的 SSH 地址。',
        target: 'SSH 地址',
        targetPlaceholder: 'user@host',
        sshPort: 'SSH 端口',
        connect: '连接',
        connecting: '正在连接',
        cancel: '取消',
        disconnect: '断开',
        open: '在浏览器中打开',
        copy: '复制链接',
        copied: '已复制',
        phaseConnecting: '正在检查 SSH 连接…',
        phaseWaitingLogin: '已在「终端」打开登录窗口：请输入该电脑的登录密码，完成后会自动继续。',
        phaseReading: '正在读取对方的配对文件…',
        phaseForwarding: '正在建立 SSH 隧道…',
        ready: '已连接。浏览器应已打开对方的 DSH；如果没有打开，点下面的按钮。',
        credentialNote: '链接包含这台电脑的登录凭据，请只在自己信任的设备上打开。',
        failed: '连接失败',
        sessions: '活动隧道',
        hosts: '已记录的机器',
        forget: '移除',
        lastConnected: '上次连接',
        none: '暂无',
        hint: '需要对方开启「远程登录」。有可用的 SSH 密钥时会直接连接；没有时会在「终端」里要求输入一次密码，之后 8 小时内复用同一条连接。',
        shareTitle: '本机共享',
        shareLabel: '允许通过 SSH 远程使用这台电脑',
        shareDesc: '只把当前进程的登录令牌写入本机 0600 权限的配对文件；对方通过 SSH 读取它并建立隧道。关闭后立即删除。',
        pairingFile: '配对文件',
        updatedAt: '更新于',
        notPublished: '尚未写入',
        on: '已开启',
        off: '已关闭',
        errInvalidTarget: 'SSH 地址格式应为 user@host。',
        errPortRange: 'SSH 端口应在 1–65535 之间。',
        errPairingMissing: '对方没有安装或没有开启本插件，读不到配对文件。',
        errPairingInvalid: '对方的配对文件内容无效。',
        errLoginTimeout: '等待终端登录超时，请重试。',
        errTunnelFailed: 'SSH 隧道没有成功打开本地端口。',
        errSshUnreachable: 'SSH 连不上这台电脑，请检查地址、端口和网络。',
        errNoPort: '本机没有可用的本地端口。',
        errLoginRequired: '需要先登录一次 SSH。',
        errCancelled: '连接已取消。',
        errRequest: '请求失败',
        copyFailed: '复制失败，请手动选择链接。',
        errUnknown: '未知错误。',
      },
      en: {
        nav: 'Remote access',
        title: 'Remote access',
        lede: 'Use another computer\'s full DSH in a browser over SSH: no LAN port is opened and no key has to be created for it.',
        connectTitle: 'Connect to another computer',
        connectDesc: 'Install and enable this plugin there, then enter its SSH address.',
        target: 'SSH target',
        targetPlaceholder: 'user@host',
        sshPort: 'SSH port',
        connect: 'Connect',
        connecting: 'Connecting',
        cancel: 'Cancel',
        disconnect: 'Disconnect',
        open: 'Open in browser',
        copy: 'Copy link',
        copied: 'Copied',
        phaseConnecting: 'Checking the SSH connection…',
        phaseWaitingLogin: 'A Terminal window is waiting for sign-in: enter that computer\'s password and this continues automatically.',
        phaseReading: 'Reading the remote pairing file…',
        phaseForwarding: 'Opening the SSH tunnel…',
        ready: 'Connected. The other DSH should be open in your browser; use the button below if it is not.',
        credentialNote: 'The link carries that computer\'s login credential; open it only on devices you trust.',
        failed: 'Connection failed',
        sessions: 'Active tunnels',
        hosts: 'Saved computers',
        forget: 'Forget',
        lastConnected: 'Last connected',
        none: 'None',
        hint: 'The other computer needs Remote Login enabled. An available SSH key connects directly; otherwise Terminal asks for the password once and the same connection is reused for 8 hours.',
        shareTitle: 'Share this computer',
        shareLabel: 'Allow SSH remote access to this computer',
        shareDesc: 'Writes this process\'s login token to a 0600 pairing file; the other computer reads it over SSH and opens a tunnel. Turning it off deletes the file.',
        pairingFile: 'Pairing file',
        updatedAt: 'Updated',
        notPublished: 'Not written yet',
        on: 'On',
        off: 'Off',
        errInvalidTarget: 'The SSH address must look like user@host.',
        errPortRange: 'The SSH port must be between 1 and 65535.',
        errPairingMissing: 'That computer does not have this plugin installed or enabled, so its pairing file is unavailable.',
        errPairingInvalid: 'The remote pairing file is not valid.',
        errLoginTimeout: 'Sign-in in the Terminal window timed out; try again.',
        errTunnelFailed: 'The SSH tunnel did not open its local port.',
        errSshUnreachable: 'SSH could not reach that computer; check the address, port, and network.',
        errNoPort: 'No free local port is available.',
        errLoginRequired: 'Sign in to that SSH host first.',
        errCancelled: 'The connection attempt was cancelled.',
        errRequest: 'The request failed',
        copyFailed: 'Copy failed; select the link manually.',
        errUnknown: 'Unknown error.',
      },
    }

    const CSS = `
.dsh-remote-page { max-width: 720px; color: var(--dsw-alias-label-primary); font-size: 14px; line-height: 1.55; }
.dsh-remote-page h2 { margin: 0 0 6px; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
.dsh-remote-lede { margin: 0 0 22px; color: var(--dsw-alias-label-secondary); }
.dsh-remote-section { border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; padding: 18px 20px 20px; margin-bottom: 14px; background: var(--dsw-alias-bg-layer-1); }
.dsh-remote-section h3 { margin: 0 0 14px; font-size: 14px; font-weight: 600; }
.dsh-remote-row { display: flex; align-items: flex-start; gap: 16px; justify-content: space-between; }
.dsh-remote-row-main { min-width: 0; }
.dsh-remote-row-title { font-weight: 500; margin-bottom: 4px; }
.dsh-remote-desc { color: var(--dsw-alias-label-secondary); font-size: 13px; overflow-wrap: anywhere; }
.dsh-remote-switch { flex: none; width: 40px; height: 24px; padding: 0; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); position: relative; cursor: pointer; transition: background .15s ease, border-color .15s ease; }
.dsh-remote-switch.is-on { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
.dsh-remote-switch:disabled { opacity: .5; cursor: default; }
.dsh-remote-switch:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.dsh-remote-knob { position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: var(--dsw-alias-label-primary); transition: transform .15s ease, background .15s ease; }
.dsh-remote-switch.is-on .dsh-remote-knob { transform: translateX(16px); background: var(--dsw-alias-bg-base); }
.dsh-remote-meta { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); font-size: 12px; color: var(--dsw-alias-label-secondary); display: flex; flex-wrap: wrap; gap: 6px 14px; min-width: 0; }
.dsh-remote-meta code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.dsh-remote-form { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px; }
.dsh-remote-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.dsh-remote-field.grow { flex: 1 1 220px; }
.dsh-remote-field label { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dsh-remote-input { height: 32px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); padding: 0 10px; font-size: 13px; outline: none; min-width: 0; }
.dsh-remote-input:focus { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 1px var(--dsw-alias-brand-primary); }
.dsh-remote-input.port { width: 92px; }
.dsh-remote-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 14px; }
.dsh-remote-button { height: 32px; padding: 0 14px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-size: 13px; cursor: pointer; }
.dsh-remote-button:hover:not(:disabled) { background: var(--dsw-alias-bg-overlay); }
.dsh-remote-button.primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.dsh-remote-button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.dsh-remote-button:disabled { opacity: .55; cursor: default; }
.dsh-remote-note { margin-top: 10px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dsh-remote-status { display: flex; gap: 8px; align-items: flex-start; margin-top: 14px; padding: 10px 12px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); font-size: 13px; overflow-wrap: anywhere; }
.dsh-remote-status > div { min-width: 0; }
.dsh-remote-status.error { color: var(--dsw-alias-state-error-primary); }
.dsh-remote-status.ok { color: var(--dsw-alias-state-success-primary); }
.dsh-remote-status.pending { color: var(--dsw-alias-label-secondary); }
.dsh-remote-dot { flex: none; width: 8px; height: 8px; border-radius: 50%; margin-top: 6px; background: currentColor; }
.dsh-remote-sessions { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.dsh-remote-session { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 10px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); font-size: 12.5px; min-width: 0; }
.dsh-remote-session span { min-width: 0; overflow-wrap: anywhere; }
.dsh-remote-session code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; }
.dsh-remote-session-actions { display: flex; flex: none; gap: 6px; }
.dsh-remote-hosts { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.dsh-remote-host { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 10px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); font-size: 12.5px; min-width: 0; }
.dsh-remote-host-main { min-width: 0; overflow-wrap: anywhere; }
.dsh-remote-host-sub { color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.dsh-remote-host code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; }
.dsh-remote-empty { color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.dsh-remote-panel { height: 100%; overflow: auto; padding: 28px 32px 56px; box-sizing: border-box; }
.dsh-remote-panel .dsh-remote-page { margin: 0 auto; }
`

    function codeText(t, code) {
      switch (code) {
        case 'invalid-target': return t('errInvalidTarget')
        case 'pairing-missing': return t('errPairingMissing')
        case 'pairing-invalid': return t('errPairingInvalid')
        case 'login-timeout': return t('errLoginTimeout')
        case 'tunnel-failed': return t('errTunnelFailed')
        case 'ssh-unreachable': return t('errSshUnreachable')
        case 'no-port': return t('errNoPort')
        case 'login-required': return t('errLoginRequired')
        case 'cancelled': return t('errCancelled')
        default: return t('errUnknown')
      }
    }

    function phaseText(t, phase) {
      switch (phase) {
        case 'connecting': return t('phaseConnecting')
        case 'waiting-login': return t('phaseWaitingLogin')
        case 'reading': return t('phaseReading')
        case 'forwarding': return t('phaseForwarding')
        default: return t('connecting')
      }
    }

    function Switch({ checked, disabled, label, onChange }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': label,
        className: `dsh-remote-switch${checked ? ' is-on' : ''}`,
        disabled,
        onClick: () => onChange(!checked),
      }, h('span', { className: 'dsh-remote-knob' }))
    }

    function useTranslate(ctx) {
      const [, bump] = useState(0)
      useEffect(() => {
        const dispose = ctx.locale.subscribe(() => bump((value) => value + 1))
        return typeof dispose === 'function' ? dispose : undefined
      }, [ctx])
      return ctx.locale.bind(NS)
    }

    function useApi() {
      return useCallback((path) => new URL(path, document.baseURI).href, [])
    }

    async function copyText(text) {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch {
        // fall through to the legacy path
      }
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', 'readonly')
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const copied = document.execCommand('copy')
        area.remove()
        return copied
      } catch {
        return false
      }
    }

    function RemoteGlyph({ size = 16 }) {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: size,
        height: size,
        'aria-hidden': true,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
        h('rect', { x: 1.2, y: 2.6, width: 5.8, height: 4.4, rx: 1 }),
        h('path', { d: 'M2.6 9.4h3M5.6 9.4h2.2' }),
        h('rect', { x: 9, y: 2.6, width: 5.8, height: 4.4, rx: 1 }),
        h('path', { d: 'M9.4 9.4h2.4M11.8 9.4h1.6' }),
        h('path', { d: 'M5.2 11.6h5.6M8 11.6v1.8' }),
      )
    }

    function RemotePanelIcon({ size }) {
      return h(RemoteGlyph, { size: typeof size === 'number' ? size : 16 })
    }

    function RemotePanel({ ctx }) {
      return h('div', { className: 'dsh-remote-panel' }, h(RemoteAccessPage, { ctx }))
    }

    function RemoteAccessPage({ ctx }) {
      const t = useTranslate(ctx)
      const api = useApi()
      const [state, setState] = useState(undefined)
      const [loadError, setLoadError] = useState(undefined)
      const [target, setTarget] = useState('')
      const [port, setPort] = useState('22')
      const [busy, setBusy] = useState(false)
      const [attempt, setAttempt] = useState(undefined)
      const [attemptId, setAttemptId] = useState(undefined)
      const [actionError, setActionError] = useState(undefined)
      const [copied, setCopied] = useState(false)
      const timer = useRef(undefined)
      const portTouched = useRef(false)
      const formTouched = useRef(false)

      const requestError = useCallback((error) => {
        const detail = error instanceof Error ? error.message : String(error)
        return `${t('errRequest')}: ${detail}`
      }, [t])

      const refresh = useCallback(async () => {
        try {
          const response = await fetch(api('remote-access/state'), {
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
          })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          setState(await response.json())
          setLoadError(undefined)
        } catch (error) {
          setLoadError(requestError(error))
        }
      }, [api, requestError])

      useEffect(() => {
        refresh()
      }, [refresh])

      useEffect(() => {
        if (portTouched.current) return
        const saved = state?.defaults?.sshPort
        if (typeof saved === 'number' && saved > 0) setPort(String(saved))
      }, [state])

      useEffect(() => {
        if (!state || formTouched.current) return
        const first = state.hosts?.[0]
        if (first === undefined) return
        setTarget(first.target)
        portTouched.current = true
        setPort(String(first.sshPort))
        formTouched.current = true
      }, [state])

      useEffect(() => () => clearInterval(timer.current), [])

      const stopPolling = () => clearInterval(timer.current)

      const pollAttempt = useCallback((id) => {
        stopPolling()
        const startedAt = Date.now()
        timer.current = setInterval(async () => {
          if (Date.now() - startedAt > 240_000) {
            stopPolling()
            setBusy(false)
            setActionError(t('errUnknown'))
            return
          }
          try {
            const response = await fetch(api(`remote-ssh/attempt?id=${encodeURIComponent(id)}`), {
              credentials: 'same-origin',
              headers: { accept: 'application/json' },
            })
            if (response.status === 404) {
              stopPolling()
              setBusy(false)
              setActionError(t('errUnknown'))
              return
            }
            if (!response.ok) return
            const next = await response.json()
            setAttempt(next)
            if (next.state === 'done' || next.state === 'error') {
              stopPolling()
              setBusy(false)
              refresh()
            }
          } catch {
            // keep polling; the Host may be restarting
          }
        }, 800)
      }, [api, refresh, t])

      const startConnect = async (targetValue, portValue) => {
        setActionError(undefined)
        setAttempt(undefined)
        setAttemptId(undefined)
        const portNumber = Number(portValue)
        if (!Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) {
          setActionError(t('errPortRange'))
          return
        }
        setBusy(true)
        try {
          const response = await fetch(api('remote-ssh/connect'), {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ target: targetValue.trim(), sshPort: portNumber }),
          })
          const body = await response.json().catch(() => ({}))
          if (!response.ok) {
            setBusy(false)
            setActionError(codeText(t, body.error))
            return
          }
          setAttemptId(body.id)
          pollAttempt(body.id)
        } catch (error) {
          setBusy(false)
          setActionError(requestError(error))
        }
      }

      const connect = () => startConnect(target, port)

      const forgetHost = async (host) => {
        setActionError(undefined)
        try {
          const response = await fetch(api('remote-access/hosts'), {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ action: 'forget', target: host.target, sshPort: host.sshPort }),
          })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          setState(await response.json())
        } catch (error) {
          setActionError(requestError(error))
        }
      }

      const cancel = async () => {
        stopPolling()
        const id = attemptId
        setBusy(false)
        setAttempt(undefined)
        setAttemptId(undefined)
        if (id) {
          try {
            await fetch(api('remote-ssh/disconnect'), {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ id }),
            })
          } catch {
            // the attempt is best-effort cancelled
          }
        }
        refresh()
      }

      const disconnect = async (id) => {
        setActionError(undefined)
        try {
          const response = await fetch(api('remote-ssh/disconnect'), {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(id ? { id } : {}),
          })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          await response.json()
          setAttempt(undefined)
          setAttemptId(undefined)
          await refresh()
        } catch (error) {
          setActionError(requestError(error))
        }
      }

      const setPairing = async (enabled) => {
        setActionError(undefined)
        try {
          const response = await fetch(api('remote-access/pairing'), {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ enabled }),
          })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          setState(await response.json())
        } catch (error) {
          setActionError(requestError(error))
        }
      }

      const openUrl = async (url) => {
        setActionError(undefined)
        try {
          const response = await fetch(api('remote-ssh/open'), {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ url }),
          })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
        } catch (error) {
          setActionError(requestError(error))
        }
      }

      const copyUrl = async (url) => {
        if (await copyText(url)) {
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } else {
          setActionError(t('copyFailed'))
        }
      }

      const pairing = state?.pairing
      const sessions = state?.sessions ?? []
      const hosts = state?.hosts ?? []
      const done = attempt?.state === 'done'
      const when = pairing?.updatedAt
        ? `${t('updatedAt')} ${new Date(pairing.updatedAt).toLocaleString()}`
        : t('notPublished')

      return h('div', { className: 'dsh-remote-page' },
        h('style', null, CSS),
        h('h2', null, t('title')),
        h('p', { className: 'dsh-remote-lede' }, t('lede')),

        h('section', { className: 'dsh-remote-section' },
          h('h3', null, t('connectTitle')),
          h('div', { className: 'dsh-remote-desc' }, t('connectDesc')),
          h('div', { className: 'dsh-remote-form' },
            h('div', { className: 'dsh-remote-field grow' },
              h('label', { htmlFor: 'dsh-remote-target' }, t('target')),
              h('input', {
                id: 'dsh-remote-target',
                className: 'dsh-remote-input',
                value: target,
                placeholder: t('targetPlaceholder'),
                spellCheck: false,
                autoComplete: 'off',
                onChange: (event) => {
                  formTouched.current = true
                  setTarget(event.target.value)
                },
              }),
            ),
            h('div', { className: 'dsh-remote-field' },
              h('label', { htmlFor: 'dsh-remote-port' }, t('sshPort')),
              h('input', {
                id: 'dsh-remote-port',
                className: 'dsh-remote-input port',
                value: port,
                inputMode: 'numeric',
                onChange: (event) => {
                  portTouched.current = true
                  setPort(event.target.value.replace(/[^0-9]/g, ''))
                },
              }),
            ),
          ),
          h('div', { className: 'dsh-remote-actions' },
            h('button', {
              type: 'button',
              className: 'dsh-remote-button primary',
              disabled: busy || target.trim() === '',
              onClick: connect,
            }, busy ? t('connecting') : t('connect')),
            busy ? h('button', {
              type: 'button',
              className: 'dsh-remote-button',
              onClick: cancel,
            }, t('cancel')) : null,
          ),
          h('div', { className: 'dsh-remote-note' }, t('hint')),

          attempt && attempt.state === 'running'
            ? h('div', { className: 'dsh-remote-status pending', role: 'status' },
                h('span', { className: 'dsh-remote-dot' }),
                h('span', null, phaseText(t, attempt.phase)),
              )
            : null,
          done
            ? h('div', { className: 'dsh-remote-status ok', role: 'status' },
                h('span', { className: 'dsh-remote-dot' }),
                h('div', null,
                  h('div', null, t('ready')),
                  h('div', { className: 'dsh-remote-actions' },
                    h('button', { type: 'button', className: 'dsh-remote-button', onClick: () => openUrl(attempt.url) }, t('open')),
                    h('button', { type: 'button', className: 'dsh-remote-button', onClick: () => copyUrl(attempt.url) }, copied ? t('copied') : t('copy')),
                  ),
                  h('div', { className: 'dsh-remote-desc' }, t('credentialNote')),
                ),
              )
            : null,
          attempt && attempt.state === 'error'
            ? h('div', { className: 'dsh-remote-status error', role: 'alert' },
                h('span', { className: 'dsh-remote-dot' }),
                h('div', null,
                  h('div', null, `${t('failed')}: ${codeText(t, attempt.code)}`),
                  attempt.message ? h('div', { className: 'dsh-remote-desc' }, attempt.message) : null,
                ),
              )
            : null,
          actionError ? h('div', { className: 'dsh-remote-status error', role: 'alert' }, h('span', { className: 'dsh-remote-dot' }), h('span', null, actionError)) : null,
          loadError ? h('div', { className: 'dsh-remote-status error', role: 'alert' }, h('span', { className: 'dsh-remote-dot' }), h('span', null, loadError)) : null,

          h('div', { className: 'dsh-remote-meta' },
            h('span', null, t('hosts')),
            hosts.length === 0 ? h('span', { className: 'dsh-remote-empty' }, t('none')) : null,
          ),
          hosts.length > 0
            ? h('ul', { className: 'dsh-remote-hosts' }, ...hosts.map((host) => {
                const session = sessions.find((entry) => entry.target === host.target && (entry.sshPort === undefined || entry.sshPort === host.sshPort))
                return h('li', { key: `${host.target}:${host.sshPort}`, className: 'dsh-remote-host' },
                  h('div', { className: 'dsh-remote-host-main' },
                    h('div', null, h('code', null, host.target), ` :${host.sshPort}`),
                    h('div', { className: 'dsh-remote-host-sub' }, `${t('lastConnected')} ${new Date(host.lastConnectedAt).toLocaleString()}`),
                  ),
                  h('div', { className: 'dsh-remote-session-actions' },
                    session?.url
                      ? h('button', { type: 'button', className: 'dsh-remote-button', onClick: () => openUrl(session.url) }, t('open'))
                      : h('button', {
                          type: 'button',
                          className: 'dsh-remote-button',
                          onClick: () => {
                            formTouched.current = true
                            setTarget(host.target)
                            setPort(String(host.sshPort))
                            startConnect(host.target, String(host.sshPort))
                          },
                        }, t('connect')),
                    h('button', { type: 'button', className: 'dsh-remote-button', onClick: () => forgetHost(host) }, t('forget')),
                  ),
                )
              }))
            : null,

          h('div', { className: 'dsh-remote-meta' },
            h('span', null, t('sessions')),
            sessions.length === 0 ? h('span', { className: 'dsh-remote-empty' }, t('none')) : null,
          ),
          sessions.length > 0
            ? h('ul', { className: 'dsh-remote-sessions' }, ...sessions.map((session) => h('li', { key: session.id, className: 'dsh-remote-session' },
                h('span', null, h('code', null, session.target), ` · 127.0.0.1:${session.localPort} → :${session.remotePort}`),
                h('div', { className: 'dsh-remote-session-actions' },
                  session.url ? h('button', { type: 'button', className: 'dsh-remote-button', onClick: () => openUrl(session.url) }, t('open')) : null,
                  h('button', { type: 'button', className: 'dsh-remote-button', onClick: () => disconnect(session.id) }, t('disconnect')),
                ),
              )))
            : null,
        ),

        h('section', { className: 'dsh-remote-section' },
          h('h3', null, t('shareTitle')),
          h('div', { className: 'dsh-remote-row' },
            h('div', { className: 'dsh-remote-row-main' },
              h('div', { className: 'dsh-remote-row-title' }, t('shareLabel')),
              h('div', { className: 'dsh-remote-desc' }, t('shareDesc')),
            ),
            h(Switch, {
              checked: Boolean(pairing?.enabled),
              disabled: !pairing,
              label: t('shareLabel'),
              onChange: setPairing,
            }),
          ),
          h('div', { className: 'dsh-remote-meta' },
            h('span', null, `${t('pairingFile')}: `, h('code', null, pairing?.file ?? '—')),
            h('span', null, `${pairing?.enabled ? t('on') : t('off')} · ${when}`),
          ),
          pairing?.error ? h('div', { className: 'dsh-remote-status error', role: 'alert' }, h('span', { className: 'dsh-remote-dot' }), h('span', null, pairing.error)) : null,
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICT), 'remote-ssh: dictionaries')
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'remote-ssh',
        }, (props) => h(RemotePanel, { ...props, ctx })))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'remote-ssh',
          order: 30,
          label: () => ctx.locale.bind(NS)('nav'),
        }, (props) => h(RemotePanelIcon, { ...props, ctx })))
      },
    }
  },
})
