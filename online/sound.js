// 全部游戏共用的音效，现场合成，不用音频文件。静音状态记在这台设备上。
const key = 'gamecollections.mute';
let muted = localStorage.getItem(key) === '1';
let context, output;

// 浏览器要等第一次点按才准出声。
function wake() {
  if (muted) return;
  if (!context) {
    context = new AudioContext();
    output = context.createDynamicsCompressor();
    const volume = context.createGain();
    volume.gain.value = .5;
    output.connect(volume).connect(context.destination);
  }
  if (context.state === 'suspended') context.resume();
}
addEventListener('pointerdown', wake, true);
addEventListener('keydown', wake, true);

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

export function sound(name, ...details) {
  if (muted || !context || context.state !== 'running' || document.hidden) return;
  sounds[name](...details);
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
