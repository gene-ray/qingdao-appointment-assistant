# Agent 接入指南

## 把项目链接发给 Agent

发给 Agent：「请打开 https://github.com/gene-ray/qingdao-appointment-assistant ，先打开仓库里的 skills/qingdao-appointment/SKILL.md，再按步骤，帮我查青岛医院的号。」

如果客户端读不到项目链接或只能看到首页，下载或克隆仓库，把目录交给 Agent，请它直接读取 [挂号技能](../skills/qingdao-appointment/SKILL.md)，或把该文件作为附件发给它。查号和预约还需要浏览器能访问并操作健康青岛。

| 工具 | 如何开启浏览器 |
| --- | --- |
| Codex | 桌面端可用时启用浏览器工具。CLI 或无内置浏览器的环境可按下文连接 Playwright MCP。Codex 可读取根目录的 `AGENTS.md`。 |
| Claude Code | 使用 [Claude in Chrome](https://code.claude.com/docs/en/chrome) 的会话可用 `/chrome` 连接浏览器。也可使用下文的 MCP 命令。根目录的 `CLAUDE.md` 会导入项目入口。 |
| WorkBuddy | 支持浏览器操控的版本可按[官方说明](https://cloud.tencent.com/document/product/1831/134400)启用。也可以在连接器设置中添加下文的 MCP 配置并启用。 |
| 豆包工作 | 在支持浏览器操作的会话中发项目链接和挂号需求。需要登录时，接手该浏览器页面，完成后让豆包工作继续。浏览器操作与接管能力见[官方介绍](https://www.bytedance.com/newsroom/introducing-doubao-work?locale=zh)。 |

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

WorkBuddy 的连接器手动配置可使用下面的模板。合并到已有的 `mcpServers` 中，保留已装的连接器。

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

正式使用前核对健康青岛现行规则及目标医院支持范围。Agent 协助查号和核对预约信息。任何会创建真实预约、待支付订单、候补或占号的操作，都由你在官方页面亲自完成。提交后让 Agent 回查订单，只有官方预约记录显示有效才算成功。本地模拟中，Agent 可以提交模拟订单。
