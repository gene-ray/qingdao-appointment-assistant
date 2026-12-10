# Agent 接入指南

## 把项目链接发给 Agent

发给 Agent：「请打开 https://github.com/gene-ray/qingdao-appointment-assistant ，按仓库里的挂号技能，帮我查〔医院、院区、科室或医生〕在〔日期范围〕的号，挂号费不超过〔金额〕，到院支付。找到符合条件的时段后，请帮我提交一单，再告诉我结果。」

如果客户端读不到项目链接或只能看到首页，下载或克隆仓库，把目录交给 Agent，请它直接读取 [挂号技能](../skills/qingdao-appointment/SKILL.md)，或把该文件作为附件发给它。查号和预约还需要浏览器能访问并操作健康青岛。

以下接入方式依据客户端与浏览器工具的公开文档。使用前确认你的版本能读取挂号技能、操作网页，并让你在同一浏览器中接手。客户端能调用浏览器工具，并不代表已通过健康青岛的真实预约验收。

## 可以先试客户端的浏览器

| 工具 | 如何接入 |
| --- | --- |
| Codex | 桌面端可用时启用浏览器工具。CLI 或无内置浏览器的环境可按下文连接 Playwright MCP。Codex 可读取根目录的 `AGENTS.md`。 |
| Claude Code | 使用 [Claude in Chrome](https://code.claude.com/docs/en/chrome) 的会话可用 `/chrome` 连接浏览器。也可使用下文的 MCP 命令。根目录的 `CLAUDE.md` 会导入项目入口。 |
| WorkBuddy | 支持浏览器操控的版本可按[官方说明](https://cloud.tencent.com/document/product/1831/134400)启用。也可以在连接器设置中添加下文的 MCP 配置并启用。 |
| 豆包工作 | 在支持浏览器操作的会话中发项目链接和挂号需求。需要登录时，接手该浏览器页面，完成后让豆包工作继续。浏览器操作与接管能力见[官方介绍](https://www.bytedance.com/newsroom/introducing-doubao-work?locale=zh)。 |
| ChatGPT Agent（智能体模式） | 在有云浏览器的智能体模式里发送项目链接。通过接管功能完成登录和验证。云浏览器能否访问医院入口取决于站点规则与当前环境。见[云浏览器说明](https://help.openai.com/en/articles/20001280-using-cloud-browser-in-chatgpt)。 |
| OpenClaw | 启用浏览器工具，使用能显示窗口的专用浏览器配置。登录和验证由用户在该浏览器完成。见[手动登录说明](https://docs.openclaw.ai/tools/browser-login)与[浏览器接管说明](https://docs.openclaw.ai/tools/browser/profiles)。 |

## 可通过 Playwright MCP 接入的其他客户端

Playwright MCP 负责打开、读取和操作网页。把项目链接或技能文件发给 Agent 后，请它使用已连接的浏览器工具。以下是接入路径，具体菜单以各客户端版本为准。

| 工具 | 配置入口 |
| --- | --- |
| Cursor | 在 MCP 设置中添加本地服务器，可用下方的通用配置。 |
| VS Code + GitHub Copilot | 在 Agent 会话的 MCP 设置中添加本地服务器，启动命令为 `npx -y @playwright/mcp@latest`。按 VS Code 的配置向导保存。见 [VS Code 官方文档](https://code.visualstudio.com/docs/agents/reference/mcp-configuration)。 |
| Windsurf（Cascade） | 在 Cascade 的 MCP 设置里添加服务器，可用下方的通用配置。 |
| Cline | 在 MCP 服务器设置中添加，或将通用配置合并到 `cline_mcp_settings.json`。 |
| Qoder | 在 MCP 设置中新增 STDIO 服务器。CLI 可运行 `qoder mcp add qingdao-browser -- npx -y @playwright/mcp@latest`。见 [Qoder 官方文档](https://docs.qoder.com/cli/mcp-servers)。 |
| CodeBuddy IDE | 将通用配置合并到用户目录的 `.codebuddy/mcp.json`。见 [CodeBuddy 官方文档](https://www.codebuddy.cn/docs/ide/User-guide/MCP)。 |
| Claude Desktop | 在支持本地 MCP 的桌面客户端中按安装指南添加服务器，可用下方的通用配置。 |
| Gemini CLI | 按客户端的 MCP 安装流程添加本地服务器，可用下方的通用配置。 |
| Google Antigravity | 在 MCP 设置中添加本地服务器，可用下方的通用配置。 |
| Kiro | 将通用配置合并到项目的 `.kiro/settings/mcp.json`，在会话中启用工具。 |
| JetBrains Junie | 按 Junie 的 MCP 配置流程添加本地服务器，可用下方的通用配置。 |
| Goose | 在扩展设置中新增 STDIO 扩展，启动命令为 `npx -y @playwright/mcp@latest`。 |
| OpenCode | 在 `opencode.json` 的 `mcp` 中新增条目。类型为 `local`，命令为 `["npx", "-y", "@playwright/mcp@latest"]`。 |

以上客户端的安装示例也可参考 [Playwright MCP 官方接入说明](https://github.com/microsoft/playwright-mcp#getting-started)。仅支持联网搜索的会话可以阅读公开指引，实际查号还需要可交互的浏览器。

接好后可先用本地模拟验证网页能否打开、点击和读取状态。模拟服务运行在本机，浏览器也需要能访问本机端口。对于云端会话，可以先验证它能否打开健康青岛的公开入口，并确认你能接手该浏览器。

## 可选的通用浏览器连接

已有浏览器工具即可开始。没有时可使用微软维护的 [Playwright MCP](https://github.com/microsoft/playwright-mcp)。需要 Node.js、`npx` 和客户端允许启动本地 MCP。首次使用前阅读官方安装说明，并在客户端启用工具。

Codex CLI：

```sh
codex mcp add qingdao-browser -- npx -y @playwright/mcp@latest
```

Claude Code：

```sh
claude mcp add qingdao-browser -- npx -y @playwright/mcp@latest
```

WorkBuddy 和上面标注「通用配置」的客户端可参考下面的模板。合并到所用客户端的 `mcpServers` 中，保留已有连接器。

```json
{
  "mcpServers": {
    "qingdao-browser": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    }
  }
}
```

## 从模拟切换到真实挂号

在同一个 Agent 浏览器会话打开健康青岛。遇到登录或验证先接手，完成后让 Agent 从当前页面继续。如果浏览器只提供后台或无头模式，改用当前客户端支持的可交互浏览器。无需把密码、验证码或 Cookie 交给 Agent。

平台规则允许时，只要你已在消息里明确请 Agent 提交一单，实际时段、费用和支付方式也符合你的要求，Agent 就会通过官方页面直接提交，并回查订单。需要本人验证、确认协议、付款，或平台要求本人操作时，Agent 会在当前页面提示你接手。只有官方预约记录显示有效才算成功。本地模拟中，Agent 可以提交模拟订单。
