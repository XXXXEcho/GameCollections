// 录大富翁的台词：node design/voices/tycoon/make.mjs [只录谁，如 amin,wei]
// 加 QUICK=1 只用已经录好的，不提交新任务、不做听写核对，先装进游戏听
// 嗓子的种子在 voices.json（用 cast.mjs 挑）。一组组念 → 切开 → 语音识别核对，念错的换种子重录 → 一人一个 mp3，打招呼的八句另外合成 hi.mp3
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { people, scripts } from './people.mjs';
import { throat, disk, pitchOf, audio, have } from './cast.mjs';
import { call, finished, upload } from '../platform.mjs';
import { load, cut, pack, save, spaced, tighten, polish, RATE } from '../cut.mjs';
import { alike } from '../heard.mjs';
import { clearer, squeeze } from './clear.mjs';

const seeds = JSON.parse(readFileSync(disk('voices.json'), 'utf8')), who = process.argv[2]?.split(',') || Object.keys(people), tries = +(process.env.TRIES || 3), t0 = Date.now();
const quick = !!process.env.QUICK, said = (...w) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...w), raw = name => disk('../raw/tycoon/' + name), hash = t => { let a = 7; for (const c of t) a = Math.imul(a ^ c.codePointAt(0), 16777619) >>> 0; return a.toString(36) + t.length; };
async function voiceOf(id) {
  const ref = raw('ref-' + id + '-' + seeds[id] + '.wav'); save(load(await throat(id, seeds[id])), ref);
  const asset_id = await upload(readFileSync(ref), 'tycoon-' + id + '.wav', 'audio/wav');
  return (await call('POST', '/v1/voices', { name: '大富翁 ' + people[id].name, asset_id, reference_text: people[id].hello }, { 'Idempotency-Key': 'tycoon-voice-' + asset_id })).id;
}
async function listen(path) {
  const form = new FormData(); form.append('model', 'moss-asr:1'); form.append('response_format', 'json'); form.append('file', new Blob([readFileSync(path)], { type: 'audio/wav' }), 'a.wav');
  const { id } = await call('POST', '/v1/audio/transcriptions', form, { 'Idempotency-Key': 'tycoon-asr-' + hash(readFileSync(path).toString('base64')), Prefer: 'respond-async' }), { result } = await finished(id); return result.text ?? result.content ?? '';
}
async function record(id, n, voice_id, { tone, lines }, turn) {
  const text = lines.map(([, w]) => w + '。').join(''), instruction = people[id].manner + tone, seed = 42 + turn * 101, body = { voice_id, text, instruction, seed, business_ref: 'tycoon-voice' }, key = hash(JSON.stringify(body)), path = raw(id + '-' + n + '-' + key + '.wav');
  if (quick && !have(path)) return null;
  if (!have(path)) {
    const ask = async mark => finished((await call('POST', '/v1/speech', body, { 'Idempotency-Key': 'tycoon-say-' + id + '-' + n + '-' + key + mark })).id);
    writeFileSync(path, await audio(await ask('').catch(() => ask('-again'))));
  }
  const data = load(path), clips = lines.length > 1 ? cut(data, lines.map(([, w]) => w)) : Object.assign([data], { odd: [] }); if (!clips) return null;
  if (quick) return { clips, heard: '', bad: lines.map(([, w]) => clips.odd.includes(w)) };
  const check = raw(id + '-' + n + '-' + key + '-cut.wav'); save(spaced(clips), check, 16000); const heard = await listen(check), { miss } = alike(lines.map(([, w]) => w), heard);
  return { clips, heard, bad: lines.map(([, w], i) => miss.has(i) || clips.odd.includes(w)) };
}
async function person(id) {
  const voice = await voiceOf(id), out = await Promise.all(scripts(id).map(async (part, n) => {
    const best = part.lines.map(() => null);
    for (let turn = 0; turn < tries && best.some(b => !b || b.bad); turn++) {
      const go = () => record(id, n, voice, part, turn), got = await go().catch(go).catch(e => said(id, n, '没录成', e.message.slice(0, 120))); if (!got) continue;
      got.clips.forEach((clip, i) => { if (!best[i] || best[i].bad && !got.bad[i]) best[i] = { clip, bad: got.bad[i], heard: got.heard }; });
    }
    return part.lines.map(([key, w], i) => { if (!best[i]) throw new Error(id + ' ' + w + ' 录不出来'); if (best[i].bad) said(people[id].name, '存疑', w, '｜听成', best[i].heard); return [key, tighten(squeeze(best[i].clip), .35 + w.replace(/[，。！？]/g, '').length * .165)]; });
  }));
  const flat = out.flat(), clean = clearer(flat.map(([, c]) => c)), clips = flat.map(([key], i) => [key, polish(clean[i])]), whole = spaced(clips.map(([, c]) => c)); said(people[id].name, '频段原来', clean.was.join(), '补', clean.gain.join(), '现在', clean.now.join()); said(people[id].name, clips.length + ' 句', JSON.stringify(pitchOf(whole))); return clips;
}
const index = disk('../../../online/voices/tycoon/lines.json');
const done = await Promise.allSettled(who.map(async id => {
  const clips = await person(id), hi = clips.find(([k]) => k === 'hi')[1]; save(hi, raw('hi-' + id + '.wav'), RATE);
  return [id, pack(clips.filter(([k]) => k !== 'hi'), disk('../../../online/voices/tycoon/' + id + '.mp3'))];
}));
done.forEach((d, i) => d.reason && said(who[i], '失败', d.reason.stack.slice(0, 300)));
const book = existsSync(index) ? JSON.parse(readFileSync(index, 'utf8')) : {}; for (const d of done) if (d.value) book[d.value[0]] = d.value[1];
const ready = Object.keys(people).filter(id => existsSync(raw('hi-' + id + '.wav'))); book.hi = pack(ready.map(id => [id, load(raw('hi-' + id + '.wav'))]), disk('../../../online/voices/tycoon/hi.mp3'));
writeFileSync(index, JSON.stringify(book)); said('完');
