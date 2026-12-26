// 调清楚：平台给的声音高频少，听着闷。量一个人所有台词的频谱，往“近处说话”的样子拉，再补一点泛音
import { spawnSync } from 'node:child_process';
import { RATE } from '../cut.mjs';
// 各频段占总能量的分贝：低、暖、中、咬字、齿音、空气。孩子和姑娘没有最低那一段，就不管它
const bands = [[90, 220], [220, 450], [450, 900], [900, 1800], [1800, 3200], [3200, 5500], [5500, 9000]], want = [-13, -8, -6, -6, -8, -11.5, -16];
export function shape(clips) {
  const n = 2048, sum = new Float64Array(n / 2);
  for (const d of clips) for (let at = 0; at + n <= d.length; at += n) {
    const re = new Float64Array(n), im = new Float64Array(n); let e = 0;
    for (let i = 0; i < n; i++) { re[i] = d[at + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / n)); e += re[i] ** 2; }
    if (e / n < 1e-5) continue;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
    for (let len = 2; len <= n; len <<= 1) for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
      const a = -2 * Math.PI * k / len, c = Math.cos(a), s = Math.sin(a), p = i + k, q = p + len / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c;
      re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y;
    }
    for (let i = 0; i < n / 2; i++) sum[i] += (re[i] ** 2 + im[i] ** 2) / e;
  }
  const total = sum.reduce((a, b) => a + b);
  return bands.map(([a, b]) => 10 * Math.log10(sum.slice(Math.round(a * n / RATE), Math.round(b * n / RATE)).reduce((x, y) => x + y, 0) / total + 1e-9));
}
export function clearer(clips) {
  const now = shape(clips), gain = now.map((v, i) => Math.max(i < 3 ? -7 : -4, Math.min(i < 3 ? 0 : [4, 6, 9, 9][i - 3], want[i] - v)));
  const points = [[60, gain[0]], ...bands.map(([a, b], i) => [Math.round(Math.sqrt(a * b)), gain[i]]), [12000, Math.min(6, gain[6])]].map(([f, g]) => `entry(${f},${g.toFixed(1)})`).join(';');
  const filters = `firequalizer=gain_entry='${points}':delay=0.02,aexciter=amount=1.6:freq=5200:ceil=15000:drive=6,adynamicequalizer=dfrequency=6500:tfrequency=6500:dqfactor=1:tqfactor=1:threshold=8:ratio=3:mode=cutabove`;
  const out = clips.map(d => { const run = spawnSync('ffmpeg', ['-v', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-af', filters, '-f', 'f32le', '-'], { input: Buffer.from(d.buffer, d.byteOffset, d.byteLength), maxBuffer: 1 << 28 }); if (run.status) throw new Error('ffmpeg ' + run.stderr); return new Float32Array(run.stdout.buffer.slice(run.stdout.byteOffset, run.stdout.byteOffset + run.stdout.length)); });
  return Object.assign(out, { was: now.map(Math.round), gain: gain.map(Math.round), now: shape(out).map(Math.round) });
}
// 剪停顿：句子里的空白最多留 gap 秒，两头的空白去掉，接口处交叉淡化，不会有喀声
export function squeeze(d, gap = .08) {
  const s = RATE / 100, loud = []; let top = 0;
  for (let i = 0; i + s <= d.length; i += s) { let e = 0; for (let k = i; k < i + s; k++) e += d[k] ** 2; loud.push(Math.sqrt(e / s)); }
  top = [...loud].sort((a, b) => b - a)[Math.floor(loud.length * .05)] || 1; const on = loud.map(v => v > top * .045), runs = [];
  on.forEach((v, i) => { if (!v) return; const r = runs.at(-1); if (r && i - r[1] <= gap * 100 + 2) r[1] = i; else runs.push([i, i]); });
  // 字头字尾轻，各多留一点
  const parts = runs.filter(([a, b]) => b > a).map(([a, b]) => d.slice(Math.max(0, a - 2) * s, Math.min(d.length, (b + 5) * s))), fade = s, out = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0;
  parts.forEach((p, k) => { if (k) at -= fade; for (let i = 0; i < p.length; i++) out[at + i] += p[i] * (k && i < fade ? i / fade : 1) * (k < parts.length - 1 && i >= p.length - fade ? (p.length - i) / fade : 1); at += p.length; });
  return out.slice(0, at);
}
