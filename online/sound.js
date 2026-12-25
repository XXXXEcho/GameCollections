// 全部游戏共用的音效，现场合成，不用音频文件。掼蛋另有一套更细的素材（foley.js）和报牌配音（voices/）。静音状态记在这台设备上。
const key = 'gamecollections.mute';
let muted = localStorage.getItem(key) === '1';
let context, output, table, lines, echo;

// 声音设备要几十毫秒才备好，趁进来时先备着，免得第一次点按卡一下。
function prepare() {
  if (muted || context) return;
  context = new AudioContext();
  output = context.createDynamicsCompressor();
  const volume = context.createGain();
  volume.gain.value = .5;
  output.connect(volume).connect(context.destination);
  // 掼蛋的素材走另一路：桌面上的声音一条，说话一条，都带一点房间回声；最后压住过响的
  const limit = new DynamicsCompressorNode(context, { threshold: -9, knee: 6, ratio: 9, attack: .002, release: .16 }), loud = new GainNode(context, { gain: 1.04 }), boost = new GainNode(context, { gain: 2 });
  table = context.createGain();
  lines = context.createGain();
  echo = context.createConvolver();
  const wet = new GainNode(context, { gain: .3 });
  table.connect(boost);
  lines.connect(boost);
  echo.connect(wet).connect(boost).connect(limit);
  limit.connect(loud).connect(context.destination);
}
setTimeout(prepare, 300);
// 浏览器要等第一次点按才准出声。手机上按下还不算，要到抬手才算，所以几种都听；来电话、切出去再回来也靠它恢复。
let awake = false;
function wake() {
  if (muted) return;
  prepare();
  awake = true;
  if (context.state !== 'running') context.resume().catch(() => {});
}
for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(type, wake, { capture: true, passive: true });

function envelope(at, length, level) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + .006);
  gain.gain.exponentialRampToValueAtTime(.0001, at + length);
  gain.connect(output);
  return gain;
}
// 一个音：频率、起始、长度、音量、滑到哪个频率、音色
function tone(pitch, wait = 0, length = .15, level = .25, slide = pitch, type = 'sine') {
  const at = context.currentTime + wait, voice = context.createOscillator();
  voice.type = type;
  voice.frequency.setValueAtTime(pitch, at);
  voice.frequency.exponentialRampToValueAtTime(slide, at + length);
  voice.connect(envelope(at, length, level));
  voice.start(at);
  voice.stop(at + length);
}
// 一下响动：碰撞、摩擦都靠过滤后的噪声
let hiss;
function knock(wait, length, level, pitch, sharp = 1, type = 'bandpass') {
  if (!hiss) {
    hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const at = context.currentTime + wait, source = context.createBufferSource(), filter = context.createBiquadFilter();
  source.buffer = hiss;
  filter.type = type;
  filter.frequency.value = pitch;
  filter.Q.value = sharp;
  source.connect(filter).connect(envelope(at, length, level));
  source.start(at, Math.random() * .5, length);
}
const chord = (notes, gap, length = .3, level = .2, type = 'triangle') => notes.forEach((note, i) => tone(note, i * gap, length, level, note, type));

const sounds = {
  tap() { tone(620, 0, .06, .12, 520); },
  turn() { chord([660, 880], .09, .22, .16); },
  dice() { [0, .07, .16, .24, .33, .46].forEach((wait, i) => knock(wait, .05, .5 - i * .05, 1500 + Math.random() * 900, 3)); },
  hop(step = 0) { tone(420 + step * 45, 0, .07, .13, 520 + step * 45, 'triangle'); },
  takeoff() { tone(240, 0, .4, .2, 760, 'triangle'); knock(0, .35, .1, 900); },
  jump() { tone(480, 0, .2, .2, 960, 'triangle'); },
  fly() { knock(0, .8, .22, 700, .7); tone(300, 0, .8, .12, 900, 'triangle'); },
  hit() { knock(0, .22, .9, 260, .8, 'lowpass'); tone(300, .03, .45, .25, 80, 'sawtooth'); },
  home() { chord([523, 659, 784, 1047], .08, .35, .2); },
  win() { chord([523, 659, 784, 1047, 784, 1047, 1319], .13, .45, .22); },
  lose() { chord([440, 392, 330, 262], .16, .4, .16); },
  bad() { tone(220, 0, .22, .18, 150, 'triangle'); },
  card() { knock(0, .07, .32, 2600, .8); },
  deal() { for (let i = 0; i < 7; i++) knock(i * .06, .05, .22, 2300 + i * 120, .8); },
  tick() { knock(0, .03, .35, 3200, 5); },
  tile() { knock(0, .035, .7, 2900, 4); tone(1250, 0, .045, .14, 900, 'triangle'); },
  shuffle() { for (let i = 0; i < 16; i++) knock(i * .045 + Math.random() * .03, .035, .35, 2200 + Math.random() * 1600, 4); },
  slam() { knock(0, .12, .8, 420, .8, 'lowpass'); knock(0, .05, .4, 2200, 1); },
  flip() { knock(0, .12, .25, 1800, .7); tone(500, .02, .12, .1, 900, 'triangle'); },
  tense() { tone(150, 0, .5, .2, 140, 'triangle'); tone(155, .25, .5, .16, 140, 'triangle'); },
  gold() { chord([988, 1319, 1568, 1976], .07, .4, .13, 'sine'); },
  coin() { tone(988, 0, .08, .15, 988, 'square'); tone(1319, .07, .22, .13, 1319, 'square'); },
  pay() { tone(520, 0, .1, .17, 420, 'triangle'); tone(390, .1, .18, .17, 300, 'triangle'); },
  build() { [0, .13, .26].forEach(wait => { knock(wait, .06, .6, 900, 2); tone(330, wait, .06, .12, 260, 'square'); }); },
  bell() { tone(1180, 0, .8, .14); tone(2360, 0, .5, .06); }
};

const ready = () => !muted && awake && context.state === 'running' && !document.hidden;
export function sound(name, ...details) {
  if (!ready()) return;
  // 掼蛋里，界面上那几声也换成它自己那套
  if (kit[name]) return play(name, typeof details[0] === 'object' ? details[0] : {});
  sounds[name](...details);
}

// ============ 掼蛋：成套素材 ============
const kit = {};
// 各种声音的大小：手上的小动作轻，牌落桌实在，炸弹最响
const levels = { pick: .34, drop: .3, tidy: .5, deal: .55, toss: .22, land: .85, slam: .95, sweep: .2, pass: .5, pluck: .3, pairs: .55, trio: .42, steel: .42, fuse: .42, boom1: .9, boom2: .95, boom3: 1, flush: .95, turn: .42, tick: .4, hurry: .5, warn: .5, gift: .5, refuse: .7, first: .7, place: .5, win: .75, lose: .6, star: .28, tap: .24,
  duo: .24, triple: .3, high: .24, king1: .42, king2: .7, wild: .3, roll: .5, scatter: .45, heart: .6, take: .22, breeze: .42, open: .55, cheer: .4, banner: .6, step: .42, crown: .34, hint: .36, nope: .42, chair: .42, page: .3 };
const turns = {};
let worker;
export function loadKit() {
  if (worker) return;
  worker = new Worker('/foley.js', { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (data.name) kit[data.name] = data.takes.map(wave);
    if (data.room) {
      // 声音设备可能还没备好（比如进来时是静音）。回声的采样率必须和设备一样，手机多是 48000
      const hang = () => {
        if (!context) return setTimeout(hang, 500);
        const step = 44100 / context.sampleRate, buffer = new AudioBuffer({ length: Math.floor(data.room[0].length / step) - 1, numberOfChannels: 2, sampleRate: context.sampleRate });
        data.room.forEach((from, side) => buffer.copyToChannel(Float32Array.from({ length: buffer.length }, (_, i) => {
          const at = i * step, n = Math.floor(at);
          return from[n] + (from[n + 1] - from[n]) * (at - n);
        }), side));
        echo.buffer = buffer;
      };
      hang();
    }
  };
}
function wave(samples) {
  const buffer = new AudioBuffer({ length: samples.length, sampleRate: 44100 });
  buffer.copyToChannel(samples, 0);
  return buffer;
}
// 四家坐四个方向：0 下方，1 右手，2 对面，3 左手。对面的远一点，回声多一点
const spots = { 0: { pan: 0, near: 1, wet: .5 }, 1: { pan: .55, near: .85, wet: .8 }, 2: { pan: 0, near: .74, wet: 1.2 }, 3: { pan: -.55, near: .85, wet: .8 } };
function send(buffer, bus, { wait = 0, seat = 0, level = 1, rate = 1, from = 0, long }) {
  const at = context.currentTime + Math.max(0, wait), spot = spots[seat] || spots[0];
  const source = new AudioBufferSourceNode(context, { buffer, playbackRate: rate }), gain = new GainNode(context, { gain: level * spot.near });
  source.connect(gain);
  gain.connect(new StereoPannerNode(context, { pan: spot.pan })).connect(bus);
  if (echo.buffer) gain.connect(new GainNode(context, { gain: spot.wet })).connect(echo);
  source.start(at, from, long);
  return { source, gain, at };
}
export const has = name => !!kit[name];
// 放一个素材。take 指定第几个版本，不给就轮着来；音高每次差一点点，听着不像复读
export function play(name, { take, level = 1, rate = 1, ...rest } = {}) {
  if (!ready() || !kit[name]) return;
  const takes = kit[name], n = take ?? (turns[name] = (turns[name] ?? -1) + 1);
  const loose = take === undefined && takes.length > 1 ? .97 + Math.random() * .06 : 1;
  send(takes[Math.min(n, take === undefined ? n % takes.length : takes.length - 1)], table, { ...rest, rate: rate * loose, level: level * levels[name] });
}

// ============ 报牌的配音 ============
// 一个人一个文件，几十句连着放，voices/lines.json 记着每句从第几秒起、多长。
const cast = {};
let book, talking = [];
export async function loadVoice(person) {
  if (cast[person]) return;
  cast[person] = {};
  try {
    book ||= fetch('/voices/lines.json').then(r => r.ok ? r.json() : null);
    const list = (await book)?.[person];
    if (!list) return;
    const data = await (await fetch('/voices/' + person + '.mp3')).arrayBuffer();
    while (!context) await new Promise(go => setTimeout(go, 500));
    const audio = await context.decodeAudioData(data);
    // 有的浏览器解码后开头多出一小段空白，按总长对回来
    cast[person] = { list, audio, shift: Math.max(0, Math.min(.06, audio.duration - list.total)) };
  } catch {
    cast[person] = null;
  }
}
// 让某人说一句。words 是台词的名字，同一句有几种念法时随机挑一种。同一个人的话排队说；别人插话时，前面的人自己小声下去
export function say(person, words, { seat = 0, wait = 0, level = 1, take, now: cut } = {}) {
  const voice = cast[person], takes = voice?.list?.[words];
  if (!ready() || !takes) return 0;
  const now = context.currentTime;
  talking = talking.filter(line => line.end > now);
  // 试听时，点下一句就停掉上一句
  if (cut) for (const line of talking.splice(0)) line.gain.gain.setTargetAtTime(0, now, .02);
  const mine = talking.findLast(line => line.person === person), late = Math.max(wait, mine ? mine.end - now + .06 : 0);
  // 排太久就不说了，免得话跟不上牌
  if (late > wait + 1.4) return 0;
  for (const line of talking) if (line.person !== person) line.gain.gain.setTargetAtTime(line.level * .4, now + late, .05);
  let n = take ?? Math.floor(Math.random() * takes.length);
  if (take === undefined && takes.length > 1 && voice.last?.[words] === n) n = (n + 1) % takes.length;
  (voice.last ||= {})[words] = n;
  const [from, long] = takes[n], { gain, at } = send(voice.audio, lines, { seat, wait: late, level, from: from + voice.shift, long });
  talking.push({ person, gain, level: gain.gain.value, end: at + long });
  // 说话时桌面上的声音让一让
  table.gain.setTargetAtTime(.62, at, .03);
  table.gain.setTargetAtTime(1, at + long, .15);
  return late + long;
}

export const isMuted = () => muted;
export function toggle() {
  muted = !muted;
  localStorage.setItem(key, muted ? '1' : '0');
  if (muted) context?.suspend();
  else {
    wake();
    sound('turn');
  }
}

// 静音开关，各页自己放位置。
export function soundButton() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sound';
  button.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path class="on" d="M15.500 9a4.200 4.200 0 0 1 0 6M18.200 6.500a8 8 0 0 1 0 11"/><path class="off" d="M16 9.500l5 5M21 9.500l-5 5"/></svg>';
  const show = () => {
    button.setAttribute('aria-label', muted ? '打开声音' : '关掉声音');
    button.querySelector('.on').style.display = muted ? 'none' : '';
    button.querySelector('.off').style.display = muted ? '' : 'none';
  };
  button.onclick = () => {
    toggle();
    show();
  };
  show();
  return button;
}
