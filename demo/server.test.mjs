import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

test('模拟预约校验时段，回查订单并防止重复挂号', { timeout: 10000 }, async t => {
  const server = spawn(process.execPath, [fileURLToPath(new URL('./server.mjs', import.meta.url))], {
    env: { ...process.env, PORT: '0' },
  });
  const lines = createInterface({ input: server.stdout });
  t.after(() => {
    lines.close();
    server.kill();
  });
  const [line] = await once(lines, 'line', { signal: AbortSignal.timeout(5000) });
  const base = new URL(line.split(' ').at(-1));
  assert.equal(base.hostname, '127.0.0.1');
  const get = async path => (await fetch(new URL(path, base))).text();
  const submit = (slot, origin = base.origin) => fetch(new URL('/book', base), {
    method: 'POST',
    headers: { origin },
    redirect: 'manual',
    body: new URLSearchParams({ slot }),
  });

  assert.match(await get('/records'), /暂无预约记录/);
  assert.match(await get('/'), /剩余 2 个时段/);
  assert.match(await get('/confirm'), /09:00—09:20/);
  assert.equal((await submit('2')).status, 400);
  assert.equal((await submit('1', 'https://example.invalid')).status, 403);
  assert.match(await get('/records'), /暂无预约记录/);

  const booking = await submit('0');
  assert.equal(booking.status, 303);
  assert.equal(booking.headers.get('location'), '/records');
  assert.match(await get('/records'), /待取号[\s\S]*09:00—09:20/);

  await submit('1');
  const records = await get('/records');
  assert.match(records, /09:00—09:20/);
  assert.doesNotMatch(records, /09:20—09:40/);
  assert.match(await get('/confirm'), /已预约/);
});
