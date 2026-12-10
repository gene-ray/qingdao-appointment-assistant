# Agent 接入指南

## 先让 Agent 读取项目

用桌面端、本地终端或 IDE 打开本仓库。给 Agent 一条指令：「读取 `skills/qingdao-appointment/SKILL.md`，按里面的流程帮我查号。」这个路径可用于四款工具，即使客户端未自动识别 Skill，也可以当普通 Markdown 读取。

| 工具 | 如何开启浏览器 |
| --- | --- |
| Codex | 桌面端可用时启用浏览器工具。CLI 或无内置浏览器的环境可按下文连接 Playwright MCP。Codex 可读取根目录的 `AGENTS.md`。 |
| Claude Code | 使用 [Claude in Chrome](https://code.claude.com/docs/en/chrome) 的会话可用 `/chrome` 连接浏览器。也可使用下文的 MCP 命令。根目录的 `CLAUDE.md` 会导入项目入口。 |
| WorkBuddy | 支持浏览器操控的版本可按[官方说明](https://cloud.tencent.com/document/product/1831/134400)启用。也可以在连接器设置中添加下文的 MCP 配置并启用。 |
| TRAE | 在 Agent 的 MCP 设置中手动添加下文配置，并为当前 Agent 启用浏览器工具。操作位置参见 [TRAE MCP 文档](https://docs.trae.ai/ide/model-context-protocol)。 |

这些是接入方法。请先通过模拟页确认你的客户端可以打开网页、点击按钮并读取状态。普通联网搜索能力只能看公开内容。使用本地模拟时，Agent 的浏览器需要能访问同一台机器上的本地端口。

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

WorkBuddy、TRAE 的手动配置入口可使用下面的模板。合并到已有的 `mcpServers` 中，保留已装的连接器。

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

正式使用前核对健康青岛现行规则及目标医院支持范围。提交一次后回查订单，只有官方预约记录显示有效才算成功。
