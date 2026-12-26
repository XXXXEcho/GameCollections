// 拼一张试嗓页：每人的几副嗓子放一起听，另附已经录好的台词。node design/voices/tycoon/sample.mjs 输出.html 头像图.png
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { people, scripts } from './people.mjs';
import { disk, have } from './cast.mjs';
const [out, faces] = process.argv.slice(2), dir = disk('../raw/tycoon/'), seeds = JSON.parse(readFileSync(disk('voices.json'), 'utf8')), all = readdirSync(dir);
const run = (...a) => execFileSync('ffmpeg', ['-v', 'error', ...a, '-'], { maxBuffer: 1 << 28 }).toString('base64');
const mp3 = f => 'data:audio/mpeg;base64,' + run('-i', dir + f, '-ac', '1', '-af', 'loudnorm=I=-16', '-ar', '44100', '-b:a', '64k', '-f', 'mp3');
const face = i => 'data:image/jpeg;base64,' + run('-i', faces, '-vf', `crop=440:415:${(i % 4) * 460 + 10}:${(i >> 3) + Math.floor(i / 4) * 430 + 5},scale=160:-1`, '-frames:v', '1', '-f', 'mjpeg');
// 试过很多副的人只摆几副差得开的；第一个是眼下用的，小林还没定
const keep = { lin: [42, 102, 101, 7], wei: [1023, 104, 106] };
const cards = Object.keys(people).map((id, i) => {
  const l = all.filter(f => f.startsWith('cast-' + id + '-') && have(dir + f)).map(f => ({ f, seed: +f.match(/-(\d+)\.wav/)[1] })).filter(x => !keep[id] || keep[id].includes(x.seed)).sort((a, b) => keep[id] ? keep[id].indexOf(a.seed) - keep[id].indexOf(b.seed) : (b.seed === seeds[id]) - (a.seed === seeds[id]) || a.seed - b.seed);
  const done = scripts(id).flatMap((s, n) => { const f = all.find(x => x.startsWith(id + '-' + n + '-') && !x.includes('-cut') && have(dir + x)); return f ? [{ f, t: s.lines.map(x => x[1]).slice(0, 2).join('、') + (s.lines.length > 2 ? '…' : '') }] : []; });
  console.log(people[id].name, l.map(x => x.seed).join(), '已录', done.length, '组');
  return `<section><h2><img alt="" src="${face(i)}">${people[id].name}</h2><div>${l.map((x, k) => `<button data-a="${mp3(x.f)}">${people[id].name} ${k + 1} 号${id !== 'lin' && x.seed === seeds[id] ? '<small>我选的</small>' : ''}</button>`).join('')}</div>${done.length ? '<p>已经录好的台词（1 号嗓子）</p><div>' + done.map(x => `<button class="line" data-a="${mp3(x.f)}">${x.t}</button>`).join('') + '</div>' : ''}</section>`;
}).join('');
writeFileSync(out, `<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>大富翁试嗓</title><style>body{margin:0;padding:18px;background:#fff1cf;color:#3a2430;font:700 16px/1.4 "PingFang SC","Microsoft YaHei",sans-serif;max-width:860px;margin:auto}h1{font-size:24px;margin:0}p{margin:10px 0 6px;color:#7a5a3c;font-size:14px}h2{display:flex;align-items:center;gap:10px;font-size:20px;margin:22px 0 8px}h2 img{width:64px;height:64px;object-fit:cover;border-radius:50%;border:2.5px solid #3a2430}div{display:flex;flex-wrap:wrap;gap:8px}button{min-height:48px;padding:6px 14px;border:2.5px solid #3a2430;border-radius:14px;background:#fff8e6;color:inherit;font:inherit;font-size:15px;box-shadow:0 3px 0 #3a243055;cursor:pointer}button small{display:block;font-size:12px;color:#b4471f}.on{background:#ffc93c}</style><h1>八个人的嗓子</h1><p>点一下听，再点别的会自动换。</p>${cards}<script>let a=new Audio();document.onclick=e=>{const b=e.target.closest('button');if(!b)return;document.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));a.pause();a=new Audio(b.dataset.a);b.classList.add('on');a.onended=()=>b.classList.remove('on');a.play()}</script></html>`);
