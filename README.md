# DSH Remote SSH

[中文说明](README.zh.md)

Use another computer's full **DeepSeek Harness (DSH)** app from this one over SSH.
The remote DSH keeps running on its own machine; this plugin opens an SSH tunnel
and shows that machine's complete DSH in a browser — sessions, workspaces, files,
tools and settings all belong to the remote host.

![Plugin icon](icon.svg)

## How it works

```
computer B (the one you want to use)          computer A (where you sit)
┌──────────────────────────────────┐          ┌──────────────────────────────┐
│ DSH app, loopback only           │          │ DSH app → Remote access panel│
│ ~/.dsh/remote-access/            │          │   │                          │
│   pairing.json  (0600, token)    │◀── SSH ──│   ├─ read pairing.json       │
│ 127.0.0.1:<port> (browser UI)    │  tunnel  │   ├─ ssh -N -L 7788:<port>   │
└──────────────────────────────────┘          │   └─ open tokenized URL      │
                                              │        ↓                     │
                                              │   browser: B's full DSH      │
                                              └──────────────────────────────┘
```

- **B** publishes the tokenized URL of its running DSH to
  `~/.dsh/remote-access/pairing.json` (mode `0600`). No port is opened on the
  network.
- **A** reads that file over SSH, forwards B's loopback port to a local port, and
  opens the tokenized URL in the default browser. An existing SSH agent key or
  ControlMaster is reused; otherwise Terminal asks for the login password once
  and the connection is reused for 8 hours.

## Features

- Full remote DSH in a browser, no LAN exposure and no extra SSH key.
- Settings → **Remote access** entry, plus a **Remote access** panel in the
  sidebar's top panel list.
- Saved computers: every successful connection records `user@host`, SSH port and
  the last connection time; the list survives DSH restarts and offers
  **Connect** / **Open** / **Forget**.
- One-click **Open** for an active tunnel; the last password-based SSH login is
  reused for 8 hours through a ControlMaster.
- Sharing switch on the remote side; turning it off deletes the pairing file.

## Requirements

- DSH with this bundle installed on **both** computers.
- The reached computer has **Remote Login** enabled (System Settings → General →
  Sharing → Remote Login) and accepts your SSH login.
- The local computer can reach it over SSH.

## Install

This bundle is installed from a directory, not from npm:

```sh
git clone https://github.com/tangf-ai/dsh-remote-ssh.git
```

Then in DSH: **Plugins → Add plugin →** choose the cloned directory, and enable
it. Install it on both computers.

The package name `@local/dsh-remote-ssh` is intentional: DSH only needs the
bundle name to be unique in the profile, and the plugin is delivered as a local
directory.

## Use

1. On the computer you want to reach, open **Remote access** (sidebar or
   Settings) and leave the sharing switch on.
2. On the other computer, open **Remote access**, enter `user@host` and the SSH
   port, and click **Connect**.
3. If Terminal opens, type the remote login password. The tunnel opens and the
   remote DSH loads in the browser.
4. Later, the computer is listed under **Saved computers**: **Connect** again or
   **Open** an active tunnel. **Forget** removes the record.

## What is stored

| Location | Content |
|---|---|
| `~/.dsh/remote-access/pairing.json` | This process's tokenized DSH URL, mode `0600`, rewritten on every start |
| `~/.dsh/remote-access/settings.json` | Sharing switch, defaults, and saved computers (target, SSH port, last connection time; never a token) |
| `~/.dsh/remote-access/*.sock` | SSH ControlMaster sockets for password-based reuse |
| `~/.dsh/remote-access/login-*.command` | One-time Terminal sign-in helper, removed after a successful sign-in |

## Security

- The pairing file grants the same access as the remote DSH window itself. It is
  `0600` and contains a per-process token; never copy it to another machine.
- No inbound port is opened; all traffic goes through SSH.
- Turning sharing off deletes the pairing file and stops new reads, but a browser
  that already exchanged the token keeps its signed cookie until it expires
  (30 days by default) or that DSH restarts. Disconnect the tunnel to cut access
  now.
- `StrictHostKeyChecking=accept-new` only for the first contact of a saved host.

## Limitations

- The remote UI has to render in a browser. DSH's shell opens `http(s)` links
  externally, and embedding another Host inside a plugin page fails on
  cross-origin `SameSite=Strict` cookies.
- The remote shell must find the pairing file at `$HOME/.dsh`; a custom
  `DSH_HOME` on the remote side is not read.
- Terminal-assisted password sign-in is macOS-only; other platforms need a
  non-interactive SSH login (agent key or ControlMaster).
- Restarting the remote DSH changes its port and token; reconnect from the saved
  computer.
- One tunnel per connection; connecting twice opens two local ports.

## Development

- `index.js` — Host half: pairing file, HTTP routes, SSH probe / ControlMaster /
  tunnel lifecycle.
- `client.js` — Client half: the sidebar panel and the Settings page.
- No build step; the files are served as written.

After editing, restart DSH or toggle the plugin row in **Plugins**.

## License

[MIT](LICENSE)
