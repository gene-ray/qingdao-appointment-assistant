import { createServer } from 'node:http';

const host = '127.0.0.1';
const port = Number(process.env.PORT ?? 4173);
const date = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const slots = ['09:00—09:20', '09:20—09:40'];
let bookedSlot;

function page(title, body) {
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}｜挂号模拟</title>
<style>
body{font:17px/1.6 system-ui,sans-serif;max-width:640px;margin:3rem auto;padding:0 1rem;color:#173448}
nav{display:flex;gap:1rem}label{display:block;margin:.5rem 0}
button{font:inherit;padding:.35rem .8rem}a{color:#075f79}
</style><header><p>本地模拟 · 虚构数据</p>
<nav aria-label="页面导航"><a href="/">门诊排班</a><a href="/records">我的预约／挂号</a></nav></header>
<main><h1>${title}</h1>${body}</main></html>`;
}

function details(time) {
  return `<dl><dt>就诊人</dt><dd>演示就诊人</dd>
<dt>医院及院区</dt><dd>示例医院（本部）</dd><dt>科室</dt><dd>全科门诊</dd>
<dt>医生</dt><dd>演示医生</dd><dt>就诊日期</dt><dd>${date}</dd>
${time ? `<dt>具体时段</dt><dd>${time}</dd>` : ''}
<dt>挂号费</dt><dd>25 元</dd><dt>支付方式</dt><dd>到院支付</dd></dl>`;
}

const server = createServer(async (req, res) => {
  const authority = `${host}:${server.address().port}`;
  if (req.headers.host !== authority) {
    res.writeHead(403).end();
    return;
  }
  const path = new URL(req.url, `http://${authority}`).pathname;
  const render = (title, body, status = 200) => {
    res.writeHead(status, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    }).end(page(title, body));
  };
  if (req.method === 'GET' && path === '/') {
    render('门诊排班', details() + (bookedSlot
      ? '<p>已有有效预约。<a href="/records">查看预约记录</a></p>'
      : '<p>上午可预约，剩余 2 个时段。</p><a href="/confirm">选择时段</a>'));
  } else if (req.method === 'GET' && path === '/confirm') {
    render('确认预约', details() + (bookedSlot
      ? '<p>同一就诊人已预约。<a href="/records">查看预约记录</a></p>'
      : `<form method="post" action="/book"><fieldset><legend>请选择具体时段</legend>
${slots.map((slot, index) => `<label><input type="radio" name="slot" value="${index}" required> ${slot}</label>`).join('')}
</fieldset><button type="submit">确认预约</button></form>`));
  } else if (req.method === 'POST' && path === '/book') {
    if (req.headers.origin !== `http://${authority}`) {
      res.writeHead(403).end();
      return;
    }
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 256) {
        res.writeHead(413).end();
        return;
      }
    }
    const index = new URLSearchParams(body).get('slot');
    const slot = ['0', '1'].includes(index) ? slots[Number(index)] : undefined;
    if (!slot) {
      render('请选择有效时段', '<a href="/confirm">返回选择</a>', 400);
      return;
    }
    if (!bookedSlot) bookedSlot = slot;
    res.writeHead(303, { Location: '/records' }).end();
  } else if (req.method === 'GET' && path === '/records') {
    render('我的预约／挂号', bookedSlot
      ? '<p>预约有效 · 待取号</p>' + details(bookedSlot)
      : '<p>暂无预约记录。</p>');
  } else {
    render('页面未找到', '<a href="/">返回门诊排班</a>', 404);
  }
});

server.listen(port, host, () => {
  console.log(`挂号模拟已启动，请打开 http://${host}:${server.address().port}/`);
});
