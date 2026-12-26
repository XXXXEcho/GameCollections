// 掼蛋的音效素材：用算式做出纸牌、绒布、古筝、鼓、钹、爆炸的波形，不用音频文件。
// 整个文件在后台线程里跑，做好一段发回一段，不卡画面。每个素材可以有几个版本，轮着放才不像复读。
export const RATE = 44100;
const TAU = Math.PI * 2;

// 固定的随机数，每次做出来都一样，好检查
let seed = 7;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const make = seconds => new Float32Array(Math.ceil(seconds * RATE));
const fillNoise = out => {
  for (let i = 0; i < out.length; i++) out[i] = rnd() * 2 - 1;
  return out;
};
// 二阶滤波。pitch 可以是数，也可以是随时间变的函数
function filter(data, type, pitch, q = .8) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0, b1, b2, a1, a2;
  const moving = typeof pitch === 'function', out = new Float32Array(data.length);
  for (let i = 0; i < data.length; i++) {
    if (!i || moving && i % 32 === 0) {
      const w = TAU * Math.min(RATE * .45, Math.max(20, moving ? pitch(i / RATE) : pitch)) / RATE, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
      [b0, b1, b2] = type === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'high' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al];
      b0 /= a0;
      b1 /= a0;
      b2 /= a0;
      a1 = -2 * c / a0;
      a2 = (1 - al) / a0;
    }
    const x = data[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    out[i] = y1 = y;
  }
  return out;
}
// 起音 rise 秒，再按 fall 秒衰减到约三分之一
const shape = (data, rise, fall, level = 1) => {
  // 末尾四分之一收到零，免得断得突然
  const tail = data.length / 4;
  for (let i = 0; i < data.length; i++) {
    const t = i / RATE;
    data[i] *= level * Math.min(1, t / rise, (data.length - 1 - i) / tail) * Math.exp(-Math.max(0, t - rise) / fall);
  }
  return data;
};
const hiss = (seconds, type, pitch, q, rise, fall, level) => shape(filter(fillNoise(make(seconds)), type, pitch, q), rise, fall, level);
const sine = (seconds, pitch, rise, fall, level) => {
  const out = make(seconds);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    phase += TAU * (typeof pitch === 'function' ? pitch(i / RATE) : pitch) / RATE;
    out[i] = Math.sin(phase);
  }
  return shape(out, rise, fall, level);
};
const add = (out, part, at = 0, level = 1) => {
  const start = Math.round(at * RATE);
  for (let i = 0; i < part.length && start + i < out.length; i++) out[start + i] += part[i] * level;
  return out;
};
const drive = (data, amount) => {
  for (let i = 0; i < data.length; i++) data[i] = Math.tanh(data[i] * amount);
  return data;
};
// 去掉手机喇叭放不出的低频，定好最高音量，头尾收干净
const done = (data, peak, low = 45) => {
  const out = filter(data, 'high', low, .7);
  let top = 0;
  for (const v of out) top = Math.max(top, Math.abs(v));
  const tail = Math.min(out.length, RATE * .03);
  for (let i = 0; i < out.length; i++) out[i] *= peak / (top || 1) * Math.min(1, (out.length - 1 - i) / tail);
  return out;
};
const several = (n, build) => Array.from({ length: n }, (_, i) => build(i));

// ---- 乐器 ----
// 古筝拨弦：一小段噪声在弦上来回跑，越跑越圆。pluck 是拨的力度
function string(note, seconds, level = 1, pluck = .5) {
  // 滤波本身占 0.32 个采样，扣掉才准
  const out = make(seconds), period = RATE / note - .32, whole = Math.floor(period), part = period - whole, size = whole + 2;
  const start = new Float32Array(size), line = new Float32Array(size), hit = Math.round(size * .13);
  for (let i = 0; i < size; i++) start[i] = rnd() * 2 - 1;
  // 拨弦的位置靠边，音头亮
  const soft = filter(start, 'low', 1200 + pluck * 7000);
  let middle = 0;
  for (let i = 0; i < size; i++) middle += (line[i] = soft[i] - soft[(i + size - hit) % size]) / size;
  for (let i = 0; i < size; i++) line[i] -= middle;
  const loss = Math.exp(-3.2 / (note * Math.min(2.4, 620 / note + .5)));
  let last = 0;
  for (let i = 0; i < out.length; i++) {
    // 小数延迟：在相邻两点之间取值
    const near = line[(i + size - whole) % size], far = line[(i + size - whole - 1) % size], now = near * (1 - part) + far * part;
    out[i] = line[i % size] = (now * .68 + last * .32) * loss;
    last = now;
  }
  add(out, hiss(.02, 'band', 3400, 1, .0004, .004, .35 * pluck));
  add(out, sine(.09, note * .5, .001, .02, .12));
  return shape(out, .0006, 60, level);
}
// 木鱼、梆子
const wood = (pitch, level = 1) => {
  const out = make(.16);
  add(out, sine(.16, t => pitch * (1 + .12 * Math.exp(-t / .004)), .0005, .022, 1));
  add(out, sine(.16, pitch * 2.42, .0005, .009, .5));
  add(out, hiss(.02, 'band', pitch * 3, 1.5, .0003, .003, .7));
  return shape(out, .0002, 9, level);
};
// 堂鼓：皮面加鼓腔，中频留够，手机上也听得见
const drum = (level = 1, tight = 1) => {
  const out = make(.7);
  add(out, sine(.7, t => 92 * tight * (1 + .9 * Math.exp(-t / .022)), .001, .13, .7));
  add(out, sine(.5, t => 188 * tight * (1 + .35 * Math.exp(-t / .02)), .001, .075, .62));
  add(out, sine(.3, 442 * tight, .001, .045, .6));
  add(out, hiss(.06, 'band', 1300, .7, .0006, .015, 1.7));
  return drive(shape(out, .0003, 9, level * 1.3), 1.2);
};
// 小钹
const cymbal = (seconds, fall, level = 1) => {
  const out = hiss(seconds, 'high', 5200, .8, .001, fall, .6);
  for (let i = 0; i < 9; i++) add(out, sine(seconds, 2300 + i * 731 + rnd() * 240, .001, fall * (.5 + rnd() * .5), .06));
  return shape(out, .0004, 9, level);
};
// 铜锣：先沉后亮
const gong = (seconds, level = 1) => {
  const out = make(seconds);
  for (const [n, loud, fall] of [[1, 1, .9], [1.52, .7, .8], [2.03, .55, .7], [2.74, .5, .55], [3.61, .4, .45], [4.4, .34, .38], [5.8, .26, .3], [7.3, .2, .24]])
    add(out, sine(seconds, t => 196 * n * (1 - .025 * Math.exp(-t / .12)), .002 + n * .004, fall, loud));
  add(out, hiss(seconds, 'band', t => 1100 + 2600 * Math.min(1, t / .14), .7, .06, .3, .5));
  add(out, hiss(.08, 'low', 700, .8, .001, .02, .8));
  return shape(out, .0004, 9, level);
};

// ---- 纸牌 ----
// 牌拍在绒布上：纸面一声脆，绒布一声闷。hard 0 到 1
function slap(hard) {
  const out = make(.2), bend = .9 + rnd() * .2;
  add(out, hiss(.012, 'high', 3800, .8, .0003, .0022, .5 + hard * .5));
  add(out, hiss(.07, 'band', (1500 + hard * 900) * bend, .9, .0006, .009 + hard * .007, 1));
  add(out, hiss(.05, 'band', 3100 * bend, 1.4, .0005, .005, .5 + hard * .3));
  add(out, hiss(.12, 'band', 760 * bend, .8, .0008, .013 + hard * .009, 1.1 + hard * .9));
  add(out, hiss(.12, 'low', 420, .8, .0012, .018 + hard * .01, .5 + hard * .6));
  add(out, sine(.16, t => (165 + hard * 25) * bend * (.55 + .45 * Math.exp(-t / .02)), .001, .024 + hard * .012, .3 + hard * .35));
  return out;
}
// 麻将牌碰桌面：硬塑料一声脆，底下带一点木桌的闷
function clack(hard) {
  const out = make(.16), bend = .94 + rnd() * .12;
  add(out, hiss(.02, 'high', 3200, .8, .0002, .0025, .8 * hard));
  add(out, sine(.09, 2350 * bend, .0004, .009, .5 * hard));
  add(out, sine(.09, 3720 * bend, .0004, .006, .3 * hard));
  add(out, hiss(.06, 'band', 1250 * bend, 1.2, .0005, .009, 1.3));
  add(out, sine(.14, t => 330 * bend * (1 + .3 * Math.exp(-t / .008)), .0008, .022, .6));
  return out;
}
// 指尖拨一下牌边
const flick = (pitch, level = 1) => {
  const out = make(.05);
  add(out, hiss(.05, 'band', pitch, 1.6, .0006, .0055, 1));
  add(out, hiss(.02, 'high', 6000, .8, .0003, .002, .3));
  add(out, sine(.05, pitch * .24, .0008, .007, .22));
  return shape(out, .0002, 9, level);
};
const slide = (seconds, from, to, level = 1) => {
  const out = filter(fillNoise(make(seconds)), 'band', t => from * (to / from) ** (t / seconds), .9);
  for (let i = 0; i < out.length; i++) {
    const t = i / out.length;
    out[i] *= level * Math.sin(Math.PI * t ** .7) ** 1.5 * (.8 + .2 * rnd());
  }
  return out;
};

// ---- 爆炸 ----
// 先一声裂响，再一股轰鸣往下沉，最后碎渣落地。power 1 到 4
function blast(power) {
  const long = 1.1 + power * .35, out = make(long);
  add(out, hiss(.05, 'high', 1800, .7, .0003, .008, 1.1));
  add(out, hiss(long, 'low', t => 260 + (3400 + power * 700) * Math.exp(-t / (.07 + power * .02)), .7, .002, .17 + power * .075, 1.5));
  add(out, sine(long, t => 46 + (150 - power * 8) * Math.exp(-t / .075), .002, .16 + power * .06, .8));
  // 手机喇叭放不出低音，靠这一层听出分量
  add(out, sine(long, t => 210 + 420 * Math.exp(-t / .06), .001, .1 + power * .03, 1));
  add(out, hiss(long, 'band', t => 1150 - 620 * Math.min(1, t / .5), .7, .003, .12 + power * .055, 2.6));
  drive(out, 1.5 + power * .25);
  for (let i = 0; i < 10 + power * 9; i++) {
    const t = .1 + rnd() ** 1.6 * (long - .25);
    add(out, hiss(.03, 'band', 900 + rnd() * 3200, 2.5, .0005, .003 + rnd() * .006, 1), t, (.5 - t / long * .4) * rnd());
  }
  return out;
}

// 宫商角徵羽，从 D 起
const D = 293.66, scale = [0, 2, 4, 7, 9];
const note = n => D * 2 ** (Math.floor(n / 5) + scale[(n % 5 + 5) % 5] / 12);
const tune = (seconds, notes, tail = 1.1) => {
  const out = make(seconds);
  for (const [n, at, level = 1, pluck = .5] of notes) add(out, string(note(n), Math.min(tail, seconds - at), level, pluck), at);
  return out;
};

// ---- 素材表：名字 → 几个版本 ----
export const recipes = {
  // 选牌、发牌、牌落桌
  pick: () => several(4, i => done(add(add(make(.06), flick(2700 + i * 260)), sine(.05, 620 + i * 40, .001, .008, .3)), .5)),
  deal: () => [done((() => {
    const out = make(1.35);
    for (let i = 0; i < 27; i++) {
      const at = i * .0355 + rnd() * .006;
      add(out, flick(1900 + rnd() * 900), at, .55 + rnd() * .3);
      add(out, slide(.05, 1800, 3400, .35), Math.max(0, at - .03));
    }
    return add(add(out, slap(.5), 1.05, .9), slap(.35), 1.16, .7);
  })(), .75)],
  land: () => several(5, () => done(slap(.35 + rnd() * .15), .8)),
  // 轮到你；倒计时
  turn: () => [done(tune(1.1, [[5, 0, .8, .4], [7, .1, 1, .45]]), .7, 120)],
  tick: () => several(2, i => done(wood(i ? 1180 : 940), .7, 200)),
  // 炸弹两档：五张以内；同花顺、六张以上和天王炸，锣鼓齐上
  boom1: () => several(2, () => done(blast(1), .92)),
  boom3: () => [done((() => {
    const out = make(2.9);
    add(out, blast(4), 0, 1.1);
    add(out, gong(2.7, .55), .03);
    add(out, cymbal(2, .6, .8), .01);
    return drive(add(add(out, drum(1), .34, .8), drum(1, 1.1), .5, .9), 1.05);
  })(), 1)],
  // 头游、赢、输
  first: () => [done((() => {
    const out = make(2.2);
    add(out, gong(2.1, .5));
    [[5, .02], [7, .1], [9, .18], [10, .28], [12, .3]].forEach(([n, at]) => add(out, string(note(n), 1.4, .75, .7), at));
    return out;
  })(), .9)],
  win: () => [done((() => {
    const out = make(3.6);
    [[0, 1], [.16, .7], [.32, 1.1], [.64, 1], [.8, .8], [.96, 1.2]].forEach(([at, level]) => add(out, drum(level), at, .75));
    add(out, cymbal(1.2, .25, .6), .32);
    add(out, cymbal(2.2, .6, .9), .96);
    add(out, gong(2.4, .4), .96);
    [[5, 0], [7, .16], [9, .32], [7, .48], [9, .64], [10, .8]].forEach(([n, at]) => { add(out, string(note(n), 1, .85, .75), at); add(out, string(note(n - 5), 1, .5, .5), at); });
    // 收尾一把大琶音
    [0, 2, 4, 5, 7, 9, 10, 12].forEach((n, i) => add(out, string(note(n), 2.2, .7, .7), .96 + i * .022));
    return out;
  })(), .95)],
  lose: () => [done((() => {
    const out = make(3);
    add(out, drum(.7, .85), 0, .55);
    [[5, 0], [4, .26], [2, .54], [1, .84], [-1, 1.2], [0, 1.24]].forEach(([n, at]) => add(out, string(note(n), 1.7, .8, .28), at));
    return out;
  })(), .75, 60)],
  // 界面上点一下；不能这么出，闷闷两下
  tap: () => [done(add(add(make(.07), wood(720, .5)), flick(2200), 0, .6), .5, 150)],
  nope: () => [done((() => {
    const out = make(.3), dull = () => add(sine(.12, t => 370 * (1 + .2 * Math.exp(-t / .01)), .001, .025, 1), hiss(.05, 'band', 900, 1, .001, .012, 1.8));
    return add(add(out, dull()), dull(), .11, .9);
  })(), .7)],
  // 互动：好意的、捣乱的、放鞭炮
  petal: () => [done(tune(1.1, [[9, 0, .6, .4], [11, .07, .7, .4], [12, .14, .8, .4], [14, .21, .9, .45]], .8), .6, 200)],
  bonk: () => several(2, i => done(add(add(add(make(.5), hiss(.05, 'band', 1150, .8, .0004, .009, 2)), sine(.4, t => (410 + i * 40) * (1 + .5 * Math.exp(-t / .03) + .03 * Math.sin(t * 90)), .001, .09, .9)), wood(620, .7)), .85, 150)),
  crackers: () => [done((() => {
    const out = make(1.25);
    for (let i = 0; i < 17; i++) {
      const at = i * .052 + rnd() * .03, crack = add(hiss(.09, 'band', 1300 + rnd() * 1500, .7, .0003, .009, 2.4), sine(.09, t => 190 + 260 * Math.exp(-t / .01), .0005, .014, .8));
      add(out, crack, at, .5 + rnd() * .5);
    }
    return add(out, hiss(.9, 'band', 3200, .8, .02, .4, .22));
  })(), .85, 120)],
  // 麻将：牌落桌一声脆的；洗牌哗啦啦
  tile: () => several(4, () => done(clack(.9), .85, 150)),
  shuffle: () => [done((() => {
    const out = make(1.5);
    for (let i = 0; i < 52; i++) {
      const t = rnd() ** .85 * 1.2;
      add(out, clack(.25 + rnd() * .5), t, Math.sin(Math.PI * Math.min(1, (t + .1) / 1.35)) * (.35 + rnd() * .5));
    }
    return out;
  })(), .7, 150)]
};
// 房间的回声，淡淡一层，声音才像在同一张桌上
export function room() {
  return [0, 1].map(() => {
    const out = filter(fillNoise(make(.55)), 'low', t => 6500 * Math.exp(-t / .3) + 600, .7);
    shape(out, .004, .11);
    [.011, .019, .027, .041].forEach(at => { out[Math.round((at + rnd() * .004) * RATE)] += .5 * (rnd() < .5 ? -1 : 1); });
    return out;
  });
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.postMessage({ room: room() });
  // 先做常用的
  for (const [name, build] of Object.entries(recipes)) {
    const takes = build();
    self.postMessage({ name, takes }, takes.map(take => take.buffer));
  }
  self.postMessage({ over: true });
  self.close();
}
