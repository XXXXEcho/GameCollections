// 录报牌：node design/voices/make.mjs [只录谁，如 0,3] [mahjong 或 bluff]
// 不写玩法就是掼蛋。麻将、唬牌的台词在同名的 .mjs，录到 online/voices/ 下同名的文件夹；和掼蛋一样的话从掼蛋那套里剪过来，不重录
// 1 造嗓子（种子在 voices.json）→ 2 按语气一组组念 → 3 按停顿切开，一个人的全拼在一起让语音识别听一遍，哪组不对就换种子重录哪组 → 4 拼成 online/voices/
// 中间文件放 raw/，不进仓库。同样的内容重跑时，平台直接给回已经做好的任务。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { people, scripts as guandan, keep as few } from './lines.mjs';
import { scripts as mahjong, keep as fewTiles } from './mahjong.mjs';
import { scripts as bluff, borrow, keep as fewBluffs } from './bluff.mjs';
import { call, job, finished, fetchOutput, upload } from './platform.mjs';
import { load, cut, pack, save, spaced, tighten, polish, RATE } from './cut.mjs';
import { alike } from './heard.mjs';

const disk = path => new URL(path, import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
mkdirSync(disk('raw'), { recursive: true });
const other = { mahjong: [mahjong, 'mj-', fewTiles, name => /^聊(?!mate)/.test(name)], bluff: [bluff, 'bl-', fewBluffs, borrow] }[process.argv[3]], [scripts, mark, keep, wanted] = other || [guandan, '', few], home = '../../online/voices/' + (other ? process.argv[3] + '/' : '');
mkdirSync(disk(home), { recursive: true });
const { throats, takes: chosen = {} } = JSON.parse(readFileSync(disk('voices.json'), 'utf8'));
const who = process.argv[2] ? process.argv[2].split(',').map(Number) : people.map((_, k) => k), tries = +(process.env.TRIES || 4);
const purpose = 'limited_internal_evaluation', started = Date.now(), said = (...words) => console.log(((Date.now() - started) / 1000).toFixed(0) + 's', ...words);

// 用一句话描述造出嗓子，存成平台上的音色
async function throat(k) {
  const { name, voice, hello } = people[k], seed = throats[k], path = disk('raw/cast-' + k + '-' + seed + '.wav');
  if (!existsSync(path)) writeFileSync(path, await fetchOutput(await job({ runtime_profile: 'bushuila-breeze-voice-design:1', business_ref: 'guandan-voice', input: { parameters: { graph: { 1: { class_type: 'BreezeTTS2Eval', inputs: { text: hello, instruction: voice, seed, cfg_scale: 4, purpose } } } } } })));
  save(load(path), disk('raw/ref-' + k + '.wav'));
  const asset_id = await upload(readFileSync(disk('raw/ref-' + k + '.wav')), 'guandan-' + k + '.wav', 'audio/wav');
  return (await call('POST', '/v1/voices', { name: '掼蛋 ' + name, asset_id, reference_text: hello }, { 'Idempotency-Key': 'guandan-voice-' + asset_id })).id;
}
async function listen(path, key) {
  const form = new FormData();
  form.append('model', 'moss-asr:1');
  form.append('response_format', 'json');
  form.append('file', new Blob([readFileSync(path)], { type: 'audio/wav' }), 'a.wav');
  const { id } = await call('POST', '/v1/audio/transcriptions', form, { 'Idempotency-Key': key, Prefer: 'respond-async' });
  const { result } = await finished(id);
  return result.text ?? result.content ?? JSON.stringify(result);
}
// 念一组，返回切好的句子；切不出来就换种子再念。第 turn 次从第 turn 个种子开始
async function record(k, n, voice_id, { tone, lines }, turn) {
  const text = lines.map(([, words]) => /[！？]$/.test(words) ? words : words + '。').join(''), instruction = people[k].manner + tone;
  for (; turn < tries; turn++) {
    const seed = (chosen[mark + k + '-' + n] ?? 42) + turn * 101, name = 'raw/' + mark + k + '-' + n + '-' + seed, body = { voice_id, text, instruction, seed, business_ref: 'guandan-voice' };
    if (!existsSync(disk(name + '.json')) || JSON.parse(readFileSync(disk(name + '.json'), 'utf8')).key !== JSON.stringify(body)) {
      const key = 'guandan-say-' + voice_id.slice(0, 8) + '-' + k + '-' + n + '-' + seed + '-' + hash(text + instruction);
      // 任务被取消或出错过，换个编号再交一次
      const ask = async mark => finished((await call('POST', '/v1/speech', body, { 'Idempotency-Key': key + mark })).id);
      const done = await ask('').catch(() => ask('-again')).catch(error => said(people[k].name, n, '种子', seed, '这次没录成：' + error.message.slice(0, 120)));
      if (!done) continue;
      writeFileSync(disk(name + '.wav'), await fetchOutput(done));
      writeFileSync(disk(name + '.json'), JSON.stringify({ key: JSON.stringify(body) }));
    }
    const clips = cut(load(disk(name + '.wav')), lines.map(([, words]) => words));
    if (clips) return { clips, seed, turn };
    said(people[k].name, n, '种子', seed, '切不出来，重录');
  }
  return null;
}
async function person(k) {
  const voice = await throat(k), parts = scripts(k), best = parts.map(() => null);
  let todo = parts.map((_, n) => [n, 0]);
  said(people[k].name, '嗓子好了');
  for (let round = 0; todo.length; round++) {
    const got = (await Promise.all(todo.map(async ([n, turn]) => [n, await record(k, n, voice, parts[n], turn)]))).filter(([, one]) => one);
    if (!got.length) break;
    const path = disk('raw/check-' + mark + k + '-' + round + '.wav'), rows = got.flatMap(([n]) => parts[n].lines.map(([, words]) => ({ n, words })));
    save(spaced(got.flatMap(([, one]) => one.clips)), path, 16000);
    const heard = await listen(path, 'guandan-asr-' + hash(readFileSync(path).toString('base64'))), { miss } = alike(rows.map(row => row.words), heard);
    writeFileSync(disk('raw/check-' + mark + k + '-' + round + '.txt'), heard);
    // 逐句挑：哪一遍念对了就留哪一遍；一直没念对的先留着第一遍
    let at = 0;
    for (const [n, one] of got) one.clips.forEach((clip, i) => {
      const words = parts[n].lines[i][1], wrong = miss.has(at++) || one.clips.odd.includes(words);
      const kept = (best[n] ||= [])[i];
      if (!kept || kept.wrong && !wrong) best[n][i] = { clip, wrong, seed: one.seed };
    });
    const left = n => best[n].map((one, i) => one.wrong && parts[n].lines[i][1]).filter(Boolean);
    todo = got.filter(([n, one]) => left(n).length && one.turn + 1 < tries).map(([n, one]) => [n, one.turn + 1]);
    said(people[k].name, '第', round + 1, '遍', todo.length ? '再录：' + todo.map(([n]) => n + ' ' + left(n).join('、')).join('；') : '完');
  }
  return parts.flatMap(({ lines, budget }, n) => lines.map(([name, words], i) => {
    if (!best[n]) throw new Error(people[k].name + ' 第 ' + n + ' 组录不出来');
    if (best[n][i].wrong) said(people[k].name, n, '还存疑', '种子', best[n][i].seed, words);
    return [name, polish(tighten(best[n][i].clip, budget), people[k].polish)];
  }));
}
function hash(text) {
  let a = 7;
  for (let i = 0; i < text.length; i++) a = Math.imul(a ^ text.charCodeAt(i), 16777619) >>> 0;
  return a.toString(36) + text.length;
}

// 掼蛋那套里已经录好、这里也用得上的
function shared(k) {
  const { total, ...list } = JSON.parse(readFileSync(disk('../../online/voices/lines.json'), 'utf8'))[k], all = load(disk('../../online/voices/' + k + '.mp3'));
  return Object.entries(list).filter(([name]) => wanted(name)).flatMap(([name, takes]) => takes.map(([from, long]) => [name, all.slice(Math.round(from * RATE), Math.round((from + long) * RATE))]));
}
const index = disk(home + 'lines.json'), book = {};
await Promise.all(who.map(async k => {
  const count = {}, own = (await person(k)).filter(([name]) => (count[name] = (count[name] || 0) + 1) <= (keep[name] ?? 9));
  const clips = [...own, ...(other ? shared(k) : [])];
  book[k] = pack(clips, disk(home + k + '.mp3'));
  said(people[k].name, clips.length + ' 句，共 ' + book[k].total + ' 秒');
}));
// 只录几个人时，别人的留着
writeFileSync(index, JSON.stringify({ ...(existsSync(index) ? JSON.parse(readFileSync(index, 'utf8')) : {}), ...book }));
