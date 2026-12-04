# DSH Remote SSH

[English](README.md)

在一台电脑上通过 SSH 使用另一台电脑的完整 **DeepSeek Harness (DSH)**。
被访问的 DSH 始终跑在自己那台电脑上；本插件只负责建立 SSH 隧道，并在浏览器里显示对方的完整 DSH——会话、工作区、文件、工具和设置都仍在对方机器上。

![插件图标](icon.svg)

## 工作原理

- **B（被访问的电脑）**：DSH 插件把当前进程的带令牌地址写到
  `~/.dsh/remote-access/pairing.json`（权限 `0600`），**不开放任何网络端口**。
- **A（你坐的电脑）**：插件通过 SSH 读取该文件，把 B 的本地端口转发到 A 的本地端口，再用带令牌的地址在默认浏览器打开 B 的 DSH。
  已有 SSH agent 或 ControlMaster 时直接复用；没有时打开「终端」让你输一次密码，连接复用 8 小时。

## 功能

- 浏览器里使用远程完整 DSH，不暴露局域网端口，不需要额外 SSH 密钥。
- 侧栏顶部 **远程访问** 面板 + 设置里的同名入口。
- **已记录的机器**：每次连接成功记录 `user@host`、SSH 端口和最后连接时间，DSH 重启后仍在；提供「连接 / 打开 / 移除」。
- 活动隧道一键 **打开**；密码登录通过 ControlMaster 复用 8 小时。
- 远端共享开关；关闭后立即删除配对文件。

## 要求

- 两台电脑都安装本插件。
- 被访问的电脑开启 **远程登录**（系统设置 → 通用 → 共享 → 远程登录），并接受你的 SSH 登录。
- 本机能通过 SSH 连到对方。

## 安装

本插件以本地目录方式安装，不发布到 npm：

```sh
git clone https://github.com/tangf-ai/dsh-remote-ssh.git
```

在 DSH 中打开 **Plugins → Add plugin →** 选择克隆下来的目录并启用。两台电脑都要装。

包名 `@local/dsh-remote-ssh` 是有意保留的：DSH 只要求 bundle 名在 profile 内唯一，插件本身按目录分发。

## 使用

1. 在被访问的电脑上打开 **远程访问**，保持共享开关开启。
2. 在另一台电脑打开 **远程访问**，填 `user@host` 和 SSH 端口，点 **连接**。
3. 如果弹出「终端」，输入对方登录密码；隧道建立后浏览器会打开对方的 DSH。
4. 之后该机器会出现在 **已记录的机器** 列表：可再次「连接」，或对活动隧道点「打开」。

## 数据记录

| 位置 | 内容 |
|---|---|
| `~/.dsh/remote-access/pairing.json` | 当前进程的带令牌 DSH 地址，`0600`，每次启动重写 |
| `~/.dsh/remote-access/settings.json` | 共享开关、默认值、已记录的机器（地址、SSH 端口、最后连接时间，不含令牌） |
| `~/.dsh/remote-access/*.sock` | 密码登录复用的 SSH ControlMaster |
| `~/.dsh/remote-access/login-*.command` | 一次性的终端登录脚本，成功后删除 |

## 安全

- 配对文件等同于远端 DSH 窗口的登录凭据，权限 `0600`，**不要复制到别的机器**。
- 不开放入站端口，流量都走 SSH。
- 关闭共享只会删除配对文件；已经换过令牌的浏览器仍持有签名 cookie（默认 30 天），要立即切断请断开隧道。
- 仅在首次连接已知主机时使用 `StrictHostKeyChecking=accept-new`。

## 限制

- 远程界面必须由浏览器渲染。DSH 外壳会把 `http(s)` 链接交给系统浏览器，而插件页面里嵌另一个 Host 会因跨源 `SameSite=Strict` cookie 失败。
- 远端按 `$HOME/.dsh` 查找配对文件，自定义 `DSH_HOME` 暂不支持。
- 终端输密码的方式仅限 macOS；其他平台需要免密 SSH（key 或 ControlMaster）。
- 远端 DSH 重启后端口和令牌会变，需要在「已记录的机器」里重新连接。

## 开发

- `index.js`：Host 半边，负责配对文件、HTTP 路由、SSH 探测 / ControlMaster / 隧道生命周期。
- `client.js`：Client 半边，侧栏面板和设置页。
- 无构建步骤，源码即产物；修改后在 **Plugins** 里重新启用即可。

## 许可证

[MIT](LICENSE)
