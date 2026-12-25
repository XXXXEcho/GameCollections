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
// 金属：一组不成倍数的音各自衰减
const metal = (seconds, modes, level = 1) => {
  const out = make(seconds);
  for (const [pitch, loud, fall] of modes) add(out, sine(seconds, pitch, .0008, fall, loud * level));
  return out;
};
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

// 掌声：几十双手各拍各的，先密后稀
function applause(seconds, hands) {
  const out = make(seconds);
  for (let k = 0; k < hands; k++) {
    const pitch = 900 + rnd() * 1300, every = .13 + rnd() * .09, loud = .35 + rnd() * .65;
    for (let t = rnd() * .3; t < seconds - .1; t += every * (.85 + rnd() * .3)) {
      const swell = Math.min(1, t / .25) * Math.min(1, (seconds - t) / (seconds * .55));
      if (rnd() < .25 + swell) add(out, hiss(.05, 'band', pitch * (.92 + rnd() * .16), 1.3, .0006, .006 + rnd() * .005, 1), t, loud * swell);
    }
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
  // 手牌
  pick: () => several(4, i => done(add(add(make(.06), flick(2700 + i * 260)), sine(.05, 620 + i * 40, .001, .008, .3)), .5)),
  drop: () => several(3, i => done(add(add(make(.07), flick(1500 + i * 150)), sine(.06, 330 + i * 20, .001, .01, .5)), .5)),
  tidy: () => several(2, () => {
    const out = make(.42);
    for (let i = 0; i < 13; i++) add(out, flick(1700 + i * 130 + rnd() * 160), .02 + (i / 13) ** .8 * .3, .45 + i * .035);
    return done(add(out, slap(.25), .34, .7), .6);
  }),
  // 27 张牌一张张发到手里，前后都稍慢，中间最密，最后墩一下
  deal: () => [done((() => {
    const out = make(1.35);
    for (let i = 0; i < 27; i++) {
      const at = i * .0355 + rnd() * .006;
      add(out, flick(1900 + rnd() * 900), at, .55 + rnd() * .3);
      add(out, slide(.05, 1800, 3400, .35), Math.max(0, at - .03));
    }
    return add(add(out, slap(.5), 1.05, .9), slap(.35), 1.16, .7);
  })(), .75)],
  // 出牌
  toss: () => several(3, i => done(slide(.2, 700 + i * 90, 2900 + i * 200), .5)),
  land: () => several(5, () => done(slap(.35 + rnd() * .15), .8)),
  slam: () => several(3, () => done(drive(add(slap(1), slap(.7), .007, .6), 1.4), .95)),
  sweep: () => several(2, i => done(add(slide(.34, 2300 + i * 200, 700), slide(.2, 1500, 900), .12, .6), .45)),
  // 不要：指节在桌上敲两下
  pass: () => several(3, i => {
    const out = make(.3), one = () => [[hiss(.05, 'band', 1300, 1, .0006, .007, 1.5)], [sine(.12, t => (235 + i * 12) * (1 + .3 * Math.exp(-t / .006)), .001, .017, .55)], [sine(.12, 545 + i * 22, .0008, .016, .8)], [sine(.08, 930 + i * 30, .0006, .009, .45)]].reduce((all, [part]) => add(all, part), make(.12));
    return done(add(add(out, one()), one(), .115 + i * .008, .72), .75);
  }),
  // 顺子每落一张拨一根弦，一路往上
  pluck: () => several(10, i => done(tune(1, [[i, 0, 1, .55]]), .8, 120)),
  // 对子两声、三张三声，点数越大音越高
  duo: () => several(8, i => done(tune(.8, [[i, 0, .8, .45], [i + 2, .05, 1, .5]], .75), .8, 120)),
  triple: () => several(8, i => done((() => {
    const out = tune(.9, [[i, 0, .7, .5], [i + 2, .05, .8, .55], [i + 4, .1, 1, .6]], .8);
    [0, .05, .1].forEach((at, n) => add(out, wood(520 + n * 90, .5), at));
    return out;
  })(), .8, 120)),
  // 尖和级牌一声小铃，小王一声小锣，大王锣鼓一起
  high: () => several(2, i => done(metal(.9, [[note(12 + i), .6, .22], [note(12 + i) * 2.76, .25, .1], [note(12 + i) * 5.4, .1, .04]]), .7, 200)),
  king1: () => [done((() => {
    const out = metal(1.2, [[620, 1, .28], [934, .7, .24], [1420, .5, .18], [2150, .35, .12], [3120, .2, .07]]);
    return add(add(out, hiss(.05, 'band', 1800, .8, .0005, .01, 1.4)), drum(.7, 1.2), 0, .5);
  })(), .8)],
  king2: () => [done(add(add(add(make(1.9), gong(1.8, .9)), drum(1), 0, .9), drum(.8, 1.15), .12, .7), .92)],
  // 逢人配：一串细碎的亮光
  wild: () => several(2, i => done((() => {
    const out = make(1);
    for (let n = 0; n < 9; n++) {
      const pitch = note(12 + i + n) * (1 + rnd() * .004);
      add(out, metal(.5, [[pitch, .6, .12], [pitch * 2.01, .2, .05]]), n * .042, .5 + n * .06);
    }
    return out;
  })(), .6, 300)),
  // 反炸：别人的炸弹还没凉，鼓点先滚起来
  roll: () => [done((() => {
    const out = make(.75);
    for (let i = 0, t = 0; t < .42; i++, t += .055 - i * .002) add(out, drum(.45 + i * .07, 1.25), t, .5);
    return out;
  })(), .8)],
  // 被炸飞的牌哗啦啦散开
  scatter: () => several(2, () => done((() => {
    const out = make(.95);
    for (let i = 0; i < 16; i++) add(out, flick(1300 + rnd() * 2200), .04 + rnd() ** .8 * .6, .4 + rnd() * .6);
    for (let i = 0; i < 5; i++) add(out, slap(.2 + rnd() * .3), .35 + rnd() * .4, .5);
    return add(out, slide(.5, 2600, 900, .5));
  })(), .7)),
  // 三连对、钢板、三带二收尾的一声
  pairs: () => [done(tune(1.4, [[2, 0], [4, .012, .8], [4, .11], [6, .122, .8], [7, .22, 1.1, .7], [9, .232, .9, .7]]), .85, 120)],
  trio: () => [done(tune(1, [[2, 0, .9], [4, .02, .8], [7, .04, .9, .6]]), .8, 120)],
  steel: () => [done((() => {
    const out = make(1.5), plate = big => metal(1.4, [[523, .5, .3], [811, .7, .34], [1247, .8, .4], [1893, .6, .3], [2710, .5, .2], [3560, .35, .12], [4925, .25, .07]].map(([p, l, f]) => [p * big, l, f]));
    add(add(out, plate(1)), hiss(.05, 'band', 2400, .8, .0004, .008, 2.4));
    add(add(out, plate(1.122), .13, .95), hiss(.05, 'band', 2700, .8, .0004, .008, 2.2), .13);
    return drive(add(out, drum(.9), .13, .9), .7);
  })(), .8)],
  // 炸弹：引信一路嘶着飞过去，430 毫秒后落地
  fuse: () => several(2, i => {
    const out = make(.5);
    add(out, filter(fillNoise(make(.46)), 'band', t => 3600 + 2600 * t / .46, 1.1), 0, .5);
    for (let n = 0; n < 26; n++) add(out, hiss(.012, 'high', 4500, .8, .0004, .002, 1), rnd() * .43, rnd() * .9);
    add(out, sine(.45, t => 620 + i * 60 + 900 * Math.sin(Math.PI * Math.min(1, t / .45) * .62), .05, 9, .24));
    for (let n = 0; n < out.length; n++) out[n] *= .35 + .65 * Math.min(1, n / RATE / .4);
    return done(out, .5);
  }),
  boom1: () => several(2, () => done(blast(1), .92)),
  boom2: () => several(2, () => done(blast(2.2), .97)),
  // 同花顺：一把弦刮上去，再炸
  flush: () => [done((() => {
    const out = make(2.3);
    add(out, blast(2), 0, 1);
    for (let i = 0; i < 12; i++) add(out, string(note(3 + i), .8, .55, .8), .04 + i * .034);
    return add(out, cymbal(1.8, .5, .9), .02);
  })(), .97)],
  // 六张以上和天王炸：锣鼓齐上
  boom3: () => [done((() => {
    const out = make(2.9);
    add(out, blast(4), 0, 1.1);
    add(out, gong(2.7, .55), .03);
    add(out, cymbal(2, .6, .8), .01);
    return drive(add(add(out, drum(1), .34, .8), drum(1, 1.1), .5, .9), 1.05);
  })(), 1)],
  // 提醒
  turn: () => [done(tune(1.1, [[5, 0, .8, .4], [7, .1, 1, .45]]), .7, 120)],
  tick: () => several(2, i => done(wood(i ? 1180 : 940), .7, 200)),
  hurry: () => [done(add(add(make(.26), wood(1320)), wood(1320), .09, .8), .85, 200)],
  // 快出完了：梆子紧敲三下，跟一声亮弦
  warn: () => [done((() => {
    const out = make(1.1);
    [[0, .8], [.085, .85], [.17, 1]].forEach(([at, level]) => add(out, wood(1050, level), at));
    return add(add(out, string(note(9), .8, .8, .8), .27), string(note(7), .8, .6, .8), .275);
  })(), .85, 120)],
  // 有人只剩一两张，又轮到你：两下心跳
  heart: () => [done((() => {
    const out = make(.75), beat = pitch => add(sine(.2, t => pitch * (1 + .5 * Math.exp(-t / .02)), .004, .05, 1), hiss(.1, 'band', pitch * 3.4, .8, .003, .022, 1.5));
    return add(add(out, beat(112)), beat(98), .2, .8);
  })(), .8, 80)],
  // 这一轮归你；接风换搭档领出
  take: () => [done(tune(.9, [[7, 0, .7, .5], [10, .07, .9, .5]], .8), .7, 120)],
  breeze: () => [done((() => {
    const out = tune(1.5, [[2, .1, .5], [4, .17, .6], [5, .24, .7], [7, .31, .8], [9, .38, .9]], 1);
    return add(out, slide(.7, 500, 2400, .55));
  })(), .75, 120)],
  // 开局：惊堂木一拍，鼓一敲
  open: () => [done((() => {
    const out = add(add(make(1.1), wood(430, 1.2)), hiss(.05, 'band', 1200, .8, .0003, .008, 2));
    return add(add(out, drum(.8), .2, .8), string(note(5), .8, .8, .7), .2);
  })(), .8)],
  // 掌声
  cheer: () => [done(applause(2.4, 26), .8, 200)],
  // 进贡、还贡、抗贡
  gift: () => [done((() => {
    const out = make(1.1);
    add(out, slide(.26, 800, 2600, 1.2));
    add(out, slap(.4), .2, .9);
    return add(add(out, string(note(4), .8, .5, .4), .22), string(note(2), .8, .5, .4), .34);
  })(), .7)],
  refuse: () => [done(add(add(add(make(1.6), drum(1)), drum(1, 1.12), .15), cymbal(1.3, .28, .9), .15), .95)],
  // 名次
  first: () => [done((() => {
    const out = make(2.2);
    add(out, gong(2.1, .5));
    [[5, .02], [7, .1], [9, .18], [10, .28], [12, .3]].forEach(([n, at]) => add(out, string(note(n), 1.4, .75, .7), at));
    return out;
  })(), .9)],
  place: () => [done(tune(1.3, [[5, 0, .8], [7, .09, .9], [9, .18, 1, .6]]), .8, 120)],
  // 结算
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
  star: () => several(3, i => done((() => {
    const out = make(.9);
    add(out, metal(.9, [[note(10 + i * 2), .7, .2], [note(10 + i * 2) * 2.76, .3, .09], [note(10 + i * 2) * 5.4, .14, .04]]));
    add(out, string(note(5 + i * 2), .8, .6, .8));
    return add(out, slap(.8), 0, .5);
  })(), .75, 90)),
  // 结算：绶带落下、升一级、皇冠戴上
  banner: () => [done(add(add(add(make(.9), slide(.22, 600, 2000, .8)), drum(1), .16, .9), hiss(.3, 'band', 900, .7, .001, .05, .8), .16), .85)],
  step: () => several(3, i => done(add(string(note(5 + i * 2), .7, .8, .7), wood(700 + i * 130, .6)), .75, 120)),
  crown: () => [done(add(metal(1.1, [[note(15), .6, .3], [note(17), .5, .28], [note(19), .4, .24], [note(15) * 2.76, .2, .1]]), hiss(.05, 'high', 5000, .8, .0005, .01, .8)), .6, 300)],
  // 提示：竹筒两声；不能这么出：闷闷两下
  hint: () => [done(add(add(make(.3), wood(860, .8)), wood(1290, .8), .08), .6, 200)],
  nope: () => [done((() => {
    const out = make(.3), dull = () => add(sine(.12, t => 370 * (1 + .2 * Math.exp(-t / .01)), .001, .025, 1), hiss(.05, 'band', 900, 1, .001, .012, 1.8));
    return add(add(out, dull()), dull(), .11, .9);
  })(), .7)],
  // 椅子挪一下；规则翻一页
  chair: () => [done((() => {
    const out = make(.5), scrape = hiss(.26, 'band', t => 480 + 260 * Math.sin(t * 40), 2.2, .03, .2, 1);
    for (let i = 0; i < scrape.length; i++) scrape[i] *= .5 + .5 * Math.sin(i / RATE * TAU * 74);
    return add(add(out, scrape), slap(.6), .27, .8);
  })(), .7)],
  page: () => [done(add(slide(.3, 1500, 4200, 1), slap(.15), .2, .3), .5)],
  // 界面上点一下
  tap: () => [done(add(add(make(.07), wood(720, .5)), flick(2200), 0, .6), .5, 150)]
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
