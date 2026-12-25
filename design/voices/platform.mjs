// 算力平台：提交任务、等结果、下载、传素材。密钥只从环境变量 COMPUTE_TOKEN 读，不写进文件、不打印。
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const base = process.env.COMPUTE_BASE || 'https://lz.xmxc.com/compute';
// 刚设好的用户变量，已经开着的程序看不到，直接问系统
const token = process.env.COMPUTE_TOKEN || execFileSync('powershell', ['-NoProfile', '-Command', "[Environment]::GetEnvironmentVariable('COMPUTE_TOKEN','User')"], { encoding: 'utf8' }).trim();
if (!token) throw new Error('没有 COMPUTE_TOKEN');
export const sleep = ms => new Promise(go => setTimeout(go, ms));

export async function call(method, path, body, headers = {}) {
  for (let turn = 0; ; turn++) {
    try {
      const json = body && !(body instanceof Uint8Array) && !(body instanceof FormData);
      const r = await fetch(base + path, { method, headers: { Authorization: 'Bearer ' + token, ...(json ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: json ? JSON.stringify(body) : body, signal: AbortSignal.timeout(60000) });
      if (r.ok) return /json/.test(r.headers.get('content-type')) ? r.json() : Buffer.from(await r.arrayBuffer());
      const text = await r.text();
      // 忙、临时故障、半路上的网关报错（网页格式）就等等再来；编号和内容不变，不会重复建任务
      if (turn > 5 || r.status < 500 && r.status !== 429 && !text.startsWith('<')) throw Object.assign(new Error(method + ' ' + path + ' ' + r.status + ' ' + text.slice(0, 600)), { final: true });
    } catch (error) {
      if (error.final || turn > 5) throw error;
    }
    await sleep(1500 * 2 ** turn);
  }
}
// 同样的内容得到同样的编号，重跑时接着用已经做好的任务
const idOf = value => 'guandan-' + createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 40);
export async function job(body, wait = 5400000) {
  const { id } = await call('POST', '/v1/jobs', body, { 'Idempotency-Key': idOf(body) });
  return finished(id, wait);
}
export async function finished(id, wait = 5400000) {
  for (const end = Date.now() + wait; Date.now() < end; await sleep(2500)) {
    const now = await call('GET', '/v1/jobs/' + id);
    if (['failed', 'canceled', 'expired'].includes(now.state)) throw new Error(id + ' ' + now.state + ' ' + JSON.stringify(now.error));
    if (now.state !== 'succeeded') continue;
    const done = await call('GET', '/v1/jobs/' + id + '/result');
    if (done.availability === 'ready') return done;
  }
  throw new Error(id + ' 等太久');
}
export const fetchOutput = (done, n = 0) => call('GET', '/v1/jobs/' + done.id + '/outputs/' + done.outputs[n].index);
export async function upload(data, filename, type) {
  const about = { filename, content_type: type, size_bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') };
  const { id } = await call('POST', '/v1/assets', about, { 'Idempotency-Key': idOf(about) });
  await call('PUT', '/v1/assets/' + id + '/content', new Uint8Array(data), { 'Content-Type': 'application/octet-stream' }).catch(error => { if (!/409/.test(error.message)) throw error; });
  return id;
}
