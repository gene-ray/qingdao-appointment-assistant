# 青岛预约挂号助手

**复制这个项目链接发给你的 Agent，再告诉它你想挂什么号。**

```text
https://github.com/gene-ray/qingdao-appointment-assistant
```

用 **豆包工作、Codex、Claude Code 或 WorkBuddy** 都可以按这个方式开始。你可以把下面这段整句发过去，把医院、科室、日期和预算换成自己的需求：

> 请打开 https://github.com/gene-ray/qingdao-appointment-assistant ，先打开仓库里的 skills/qingdao-appointment/SKILL.md，再按里面的步骤，帮我查青岛市中医医院本部全科门诊未来 7 天的号，挂号费不超过 200 元，到院支付。找到合适的时段先告诉我，我确认后再预约一单。

Agent 会在健康青岛的官方页面查号，告诉你可选时段和费用。你授权后，它可以提交一单，并回到官方记录核实是否预约成功。

实际查号和预约需要 Agent 能操作浏览器。遇到登录、验证码或在线付款，在官方页面由你本人接手。如果 Agent 只能看到首页，把[挂号技能文件](skills/qingdao-appointment/SKILL.md)直接发给它。浏览器连接方法见[接入指南](docs/agent-setup.md)。

## 想先试一下？

在 Agent 里打开项目目录，让它运行 `npm run demo`，试一遍选时段、提交和核对订单。模拟仅在本机运行，使用虚构数据，需要 Node.js 20 或更新版本。重启模拟服务即可重新体验。开发者可用 `npm test` 验证校验、诊断和模拟预约。

## 支持范围

真实场景通过 Agent 操作健康青岛的官方网页。正常查号、选号、人工接手、单次提交及回查都在共享技能里。当前实现提供四款工具的接入方法，未逐款用真实患者账号验收。能否走完整流程取决于当前会话能否正常登录、目标医院是否开放网页预约，以及当天是否有可选时段。

诊断模块 `booking-guard.mjs` 面向支持浏览器 DOM 和 CDP 的执行环境，可辅助判断按钮状态、遮罩、具体时段和到院支付。待支付、提交结果不明、空时段和有效预约分别处理。详情见[安全与隐私说明](SECURITY.md)与[贡献指南](CONTRIBUTING.md)。

本项目采用 [MIT 许可证](LICENSE)。
