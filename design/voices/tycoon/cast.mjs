// 挑嗓子：每人用几个种子各造一副，量音高，再写进 voices.json。node design/voices/tycoon/cast.mjs [谁] [种子,种子]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { people } from './people.mjs';
import { job, fetchOutput, sleep } from '../platform.mjs';
import { load, RATE } from '../cut.mjs';
export const disk = path => new URL(path, import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
// 说话的音高：逐帧自相关，取中位数和起伏
export function pitchOf(d) {
  const rate = RATE / 4, x = new Float32Array(Math.floor(d.length / 4)).map((_, i) => (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] + d[i * 4 + 3]) / 4), size = Math.round(rate * .04), got = []; let top = 0;
  for (const v of x) top = Math.max(top, Math.abs(v));
  for (let at = 0; at + size * 2 < x.length; at += size) {
    let e = 0; for (let i = 0; i < size; i++) e += x[at + i] ** 2; if (Math.sqrt(e / size) < top * .08) continue;
    const c = []; let best = 0;
    for (let lag = Math.floor(rate / 550); lag <= rate / 65; lag++) { let s = 0, f = 0; for (let i = 0; i < size; i++) { s += x[at + i] * x[at + i + lag]; f += x[at + i + lag] ** 2; } c[lag] = s / Math.sqrt(e * f + 1e-9); best = Math.max(best, c[lag]); }
    if (best < .6) continue; for (let lag = Math.floor(rate / 550) + 1; lag < rate / 65; lag++) if (c[lag] > best * .9 && c[lag] >= c[lag - 1] && c[lag] >= (c[lag + 1] ?? 0)) { got.push(rate / lag); break; }
  }
  got.sort((a, b) => a - b); return { mid: Math.round(got[got.length >> 1] || 0), low: Math.round(got[Math.floor(got.length * .1)] || 0), high: Math.round(got[Math.floor(got.length * .9)] || 0) };
}
// 网关偶尔塞回来一段网页，不是音频就等等再取
const isWav = data => Buffer.from(data).subarray(0, 4).toString('latin1') === 'RIFF';
export const have = path => existsSync(path) && isWav(readFileSync(path));
export async function audio(done) {
  for (let turn = 0; turn < 8; turn++) { const data = await fetchOutput(done).catch(() => null); if (data && Buffer.isBuffer(data) && isWav(data)) return data; await sleep(4000 * (turn + 1)); }
  throw new Error('一直取不到音频');
}
export async function throat(id, seed) {
  const path = disk('../raw/tycoon/cast-' + id + '-' + seed + '.wav'), { hello, voice } = people[id];
  if (!have(path)) writeFileSync(path, await audio(await job({ runtime_profile: 'bushuila-breeze-voice-design:1', business_ref: 'tycoon-voice', input: { parameters: { graph: { 1: { class_type: 'BreezeTTS2Eval', inputs: { text: hello, instruction: voice, seed, cfg_scale: 4, purpose: 'limited_internal_evaluation' } } } } } })));
  return path;
}
if (process.argv[1]?.endsWith('cast.mjs')) {
  const who = process.argv[2]?.split(',') || Object.keys(people), seeds = (process.argv[3] || '42,23,7').split(',').map(Number);
  await Promise.all(who.flatMap(id => seeds.map(async seed => { try { const d = load(await throat(id, seed)); console.log(people[id].name, seed, JSON.stringify(pitchOf(d)), (d.length / RATE).toFixed(1) + 's', '想要', people[id].pitch.join('-')); } catch (e) { console.log(id, seed, '没造成', e.message.slice(0, 200)); } })));
}
