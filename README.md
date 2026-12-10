# 青岛预约挂号助手

**复制这个项目链接发给你的 Agent，告诉它你想挂什么号，并请它找到合适的号后帮你提交。**

```text
https://github.com/gene-ray/qingdao-appointment-assistant
```

常见选择有 **豆包工作、WorkBuddy、Codex、Claude Code、ChatGPT Agent 和 OpenClaw**。用 **Cursor、VS Code + GitHub Copilot、Windsurf、Qoder 或腾讯云 CodeBuddy** 等工具，也可以按[接入指南](docs/agent-setup.md)连接浏览器。

把下面这段发给你的 Agent，再把医院、科室、日期和预算换成自己的需求：

> 请打开 https://github.com/gene-ray/qingdao-appointment-assistant ，按仓库里的挂号技能，帮我查青岛市中医医院本部全科门诊未来 7 天的号，挂号费不超过 200 元，到院支付。找到符合条件的时段，请帮我提交一单，挂完告诉我结果。

在平台允许的情况下，上面那句「找到符合条件的时段，请帮我提交一单」就已授权。Agent 会在健康青岛查号，核对就诊人、具体时段、费用和支付方式，符合要求就直接提交一单，再回查官方预约记录。**你不用自己点「确认预约」，也不用再确认一次。**

实际查号和预约需要 Agent 能操作浏览器。遇到必须本人完成的登录、验证、协议确认或在线付款，在官方页面处理，完成后让 Agent 继续。如果 Agent 只能看到首页，把[挂号技能文件](skills/qingdao-appointment/SKILL.md)直接发给它。浏览器连接方法见[接入指南](docs/agent-setup.md)。

## 想先试一下？

在 Agent 里打开项目目录，让它运行 `npm run demo`，试一遍选时段、提交和核对订单。模拟仅在本机运行，使用虚构数据，需要 Node.js 20 或更新版本。重启模拟服务即可重新体验。开发者可用 `npm test` 验证校验、诊断和模拟预约。

## 支持范围

共享技能涵盖查号、预约条件核对、按授权提交一单和结果回查。请遵守健康青岛与目标医院的使用规则。[接入指南](docs/agent-setup.md)列出了 19 款客户端的浏览器接入方式。真实医院流程尚未逐款验收。可查范围取决于登录状态、医院开放的预约渠道和页面实际显示的号源。

诊断模块 `booking-guard.mjs` 面向支持浏览器 DOM 和 CDP 的执行环境，可辅助判断按钮状态、遮罩、具体时段和到院支付。待支付、提交结果不明、空时段和有效预约分别处理。详情见[安全与隐私说明](SECURITY.md)与[贡献指南](CONTRIBUTING.md)。

本项目采用 [MIT 许可证](LICENSE)。
