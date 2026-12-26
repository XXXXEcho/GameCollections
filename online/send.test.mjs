import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer, request } from 'node:http';
import { gunzipSync } from 'node:zlib';
import { send } from './send.mjs';

test('没变的不重发，变了马上发新的；文字压缩，语音原样', async t => {
  const files = { '/a.js': ['text/javascript', '甲'.repeat(500)], '/0.mp3': ['audio/mpeg', Buffer.alloc(3000, 7)] };
  const server = createServer((req, res) => {
    const [mime, body] = files[req.url.split('?')[0]] || ['text/plain', '找不到页面'];
    send(req, res, { mime, body, status: mime === 'text/plain' ? 404 : 200 });
  }).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const get = async (path, headers = {}) => {
    const [res] = await once(request({ port: server.address().port, path, headers }).end(), 'response'), parts = [];
    for await (const part of res) parts.push(part);
    return { status: res.statusCode, headers: res.headers, body: Buffer.concat(parts) };
  };
  const gzip = { 'accept-encoding': 'gzip, deflate' };

  const first = await get('/a.js?x=1', gzip);
  assert.equal(first.headers['content-encoding'], 'gzip');
  assert.ok(first.body.length < 200);
  assert.equal(gunzipSync(first.body).toString(), files['/a.js'][1]);
  assert.equal((await get('/a.js')).body.toString(), files['/a.js'][1]);

  const seen = { ...gzip, 'if-none-match': first.headers.etag }, same = await get('/a.js', seen);
  assert.deepEqual([same.status, same.body.length], [304, 0]);
  files['/a.js'][1] = '乙'.repeat(500);
  const changed = await get('/a.js', seen);
  assert.equal(changed.status, 200);
  assert.equal(gunzipSync(changed.body).toString(), files['/a.js'][1]);

  const voice = await get('/0.mp3', gzip);
  assert.equal(voice.headers['content-encoding'], undefined);
  assert.deepEqual(voice.body, files['/0.mp3'][1]);
  assert.equal((await get('/0.mp3', { 'if-none-match': voice.headers.etag })).status, 304);

  const missing = await get('/none', gzip);
  assert.deepEqual([missing.status, missing.headers.etag], [404, undefined]);
});
