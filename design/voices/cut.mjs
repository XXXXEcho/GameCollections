// 把一组连着录的台词按停顿切开，修齐音量，再拼成一个人一个 mp3，写出每句的位置。
import { spawnSync } from 'node:child_process';

export const RATE = 44100;
function ffmpeg(args, input) {
  const run = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { input, maxBuffer: 1 << 30 });
  if (run.status) throw new Error('ffmpeg: ' + run.stderr);
  return run.stdout;
}
export function load(path) {
  const raw = ffmpeg(['-i', path, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-']);
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
}
// 按台词切开。先按静音切碎，再看怎样分给各句最合理：每句时长和字数相称，句子中间没有标点就不该有停顿。
// 有的句子挨得紧，没有真正的静音，就一档档放宽，在声音低下去的缝里切。odd 是长短不对劲的那几句；怎么都切不出来返回 null，要重录
export function cut(data, lines) {
  const step = RATE / 100, loud = Array.from({ length: Math.floor(data.length / step) }, (_, i) => {
    let sum = 0;
    for (let k = i * step; k < (i + 1) * step; k++) sum += data[k] ** 2;
    return 10 * Math.log10(sum / step + 1e-12);
  });
  const top = [...loud].sort((a, b) => b - a)[Math.floor(loud.length * .05)];
  let good = null;
  for (const [drop, still] of [[34, 7], [28, 5], [23, 4], [19, 3], [15, 2], [11, 2]]) {
    const now = arrange(loud, top, lines, drop, still);
    if (now && (!good || now.odd.length < good.odd.length)) good = now;
    if (good && !good.odd.length) break;
  }
  if (!good) return null;
  const { spans, odd } = good;
  // 两头往外放到声音真正落下去的地方，但不越过两句之间最低的那一点
  const edges = spans.map(([a, b], i) => {
    const low = (from, to) => { let at = from; for (let k = from; k <= to; k++) if (loud[k] < loud[at]) at = k; return at; };
    const left = i ? low(spans[i - 1][1], a) : 0, right = i < spans.length - 1 ? low(b, spans[i + 1][0]) : loud.length - 1;
    while (a > left && loud[a - 1] > top - 34) a--;
    while (b < right && loud[b + 1] > top - 34) b++;
    return [Math.max(left, a - 3), Math.min(right, b + 7)];
  });
  return Object.assign(edges.map(([a, b]) => level(data.slice(a * step, b * step))), { odd });
}
function arrange(loud, top, lines, drop, still) {
  const bits = [];
  loud.forEach((v, i) => {
    if (v < top - drop) return;
    const last = bits.at(-1);
    if (last && i - last[1] < still) last[1] = i;
    else bits.push([i, i]);
  });
  // 几十毫秒的小响动是气口或杂音，不算一句
  const solid = bits.filter(([a, b]) => b - a >= 4 && Math.max(...loud.slice(a, b + 1)) > top - 20);
  const n = lines.length, m = solid.length;
  if (m < n) return null;
  const size = lines.map(line => line.replace(/[，。！？]/g, '').length), inside = lines.map(line => (line.slice(0, -1).match(/[，。！？]/g) || []).length);
  const spoken = solid.reduce((sum, [a, b]) => sum + b - a + 1, 0) / size.reduce((a, b) => a + b);
  const fit = (i, from, to) => {
    let talk = 0;
    for (let k = from; k <= to; k++) talk += solid[k][1] - solid[k][0] + 1;
    let cost = Math.log(talk / (spoken * (size[i] + .6) * .8)) ** 2;
    for (let k = from; k < to; k++) cost += (k - from < inside[i] ? .15 : 1.2) * Math.min(1, (solid[k + 1][0] - solid[k][1]) / 40);
    return cost;
  };
  // best[i][k]：前 i 句用掉前 k 块的最小代价
  const best = Array.from({ length: n + 1 }, () => Array(m + 1).fill(Infinity)), from = Array.from({ length: n + 1 }, () => []);
  best[0][0] = 0;
  for (let i = 1; i <= n; i++) for (let k = i; k <= m - (n - i); k++) for (let j = i - 1; j < k; j++) {
    const cost = best[i - 1][j] + fit(i - 1, j, k - 1);
    if (cost < best[i][k]) [best[i][k], from[i][k]] = [cost, j];
  }
  const spans = [];
  for (let i = n, k = m; i; i--) {
    spans.unshift([solid[from[i][k]][0], solid[k - 1][1]]);
    k = from[i][k];
  }
  // 没有标点却断开一大截，多半是前后多出了别的声音
  const broken = i => !inside[i] && solid.some(([a], k) => k && a > spans[i][0] && a <= spans[i][1] && a - solid[k - 1][1] > 25);
  const odd = lines.filter((_, i) => { const each = (spans[i][1] - spans[i][0]) / (spoken * (size[i] + .6)); return each > 2.3 || each < .33 || broken(i); });
  return { spans, odd };
}
// 每句一样响：按说话部分的平均响度对齐，过头的地方柔柔压住，头尾收干净
function level(part) {
  const size = RATE / 50, parts = [];
  for (let i = 0; i + size <= part.length; i += size) parts.push(part.subarray(i, i + size).reduce((sum, v) => sum + v * v, 0) / size);
  parts.sort((a, b) => b - a);
  const strong = parts.slice(0, Math.max(1, Math.ceil(parts.length * .5))), gain = .2 / Math.sqrt(strong.reduce((a, b) => a + b) / strong.length + 1e-9);
  const head = RATE * .008, tail = RATE * .03;
  return part.map((v, i) => {
    const x = v * gain * Math.min(1, i / head, (part.length - 1 - i) / tail);
    return Math.abs(x) < .6 ? x : Math.sign(x) * (.6 + .35 * Math.tanh((Math.abs(x) - .6) / .35));
  });
}
// clips：[[话的名字, 波形], ...]。平台录出来就是 24 kHz，存得再高也不会更清楚，只会更大
export function pack(clips, path) {
  const gap = Math.round(RATE * .09), size = clips.reduce((n, [, data]) => n + data.length + gap, gap), all = new Float32Array(size), list = {};
  let at = gap;
  for (const [name, data] of clips) {
    all.set(data, at);
    (list[name] ||= []).push([+(at / RATE).toFixed(3), +(data.length / RATE).toFixed(3)]);
    at += data.length + gap;
  }
  ffmpeg(['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '40k', path], Buffer.from(all.buffer));
  return { total: +(size / RATE).toFixed(3), ...list };
}
export function save(data, path, rate = RATE) {
  ffmpeg(['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-ar', String(rate), '-c:a', 'pcm_s16le', path], Buffer.from(data.buffer, data.byteOffset, data.byteLength));
}
// 切好的句子隔开重新排好，给语音识别听
export function spaced(clips, gap = .55) {
  const pause = Math.round(RATE * gap), all = new Float32Array(clips.reduce((n, c) => n + c.length + pause, pause));
  let at = pause;
  for (const clip of clips) {
    all.set(clip, at);
    at += clip.length + pause;
  }
  return all;
}
// 收紧：句中停顿最多留 0.14 秒，还超过 budget 秒就加快，最多快四成，音高不变
export function tighten(clip, budget) {
  const step = RATE / 100, loud = [], keep = [];
  for (let i = 0; i + step <= clip.length; i += step) loud.push(Math.sqrt(clip.subarray(i, i + step).reduce((sum, v) => sum + v * v, 0) / step));
  const floor = Math.max(...loud) * .035;
  let quiet = 0;
  loud.forEach((v, i) => {
    quiet = v < floor ? quiet + 1 : 0;
    if (quiet <= 14) keep.push(clip.subarray(i * step, (i + 1) * step));
  });
  let out = new Float32Array(keep.reduce((n, part) => n + part.length, 0)), at = 0;
  for (const part of keep) {
    // 剪开的地方接 2 毫秒，免得有喀声
    out.set(part, at);
    if (at && part.byteOffset !== keep[keep.indexOf(part) - 1].byteOffset + step * 4) for (let i = 0; i < 88; i++) out[at + i] *= i / 88;
    at += part.length;
  }
  const speed = Math.min(1.4, out.length / RATE / budget);
  if (speed < 1.04) return out;
  const raw = ffmpeg(['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-af', 'atempo=' + speed.toFixed(3), '-f', 'f32le', '-'], Buffer.from(out.buffer));
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
}
// 最后润色：可以把嗓子调高一点、调亮一点；再按手机喇叭放得出的部分（500 Hz 以上）把每句拉到一样响，低嗓门才不吃亏
export function polish(clip, { pitch = 1, bright = 0 } = {}) {
  const buffer = Buffer.from(clip.buffer, clip.byteOffset, clip.byteLength), wave = ['-f', 'f32le', '-ar', String(RATE), '-ac', '1'];
  const run = filters => { const raw = ffmpeg([...wave, '-i', '-', '-af', filters, '-f', 'f32le', '-'], buffer); return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)); };
  const shape = ['highpass=f=110', ...(pitch !== 1 ? ['rubberband=pitch=' + pitch + ':formant=preserved'] : []), ...(bright ? ['equalizer=f=230:t=o:w=1.2:g=-' + bright * .6, 'equalizer=f=2600:t=o:w=1.6:g=' + bright] : [])];
  const out = run(shape.join()), heard = run([...shape, 'highpass=f=500', 'highpass=f=500'].join()), size = RATE / 50, parts = [];
  for (let i = 0; i + size <= heard.length; i += size) parts.push(heard.subarray(i, i + size).reduce((sum, v) => sum + v * v, 0) / size);
  parts.sort((a, b) => b - a);
  const strong = parts.slice(0, Math.max(1, Math.ceil(parts.length * .5))), gain = Math.min(5, .16 / Math.sqrt(strong.reduce((a, b) => a + b) / strong.length + 1e-9));
  const tail = RATE * .02;
  return out.map((v, i) => {
    const x = v * gain * Math.min(1, i / 200, (out.length - 1 - i) / tail);
    return Math.abs(x) < .6 ? x : Math.sign(x) * (.6 + .35 * Math.tanh((Math.abs(x) - .6) / .35));
  });
}
