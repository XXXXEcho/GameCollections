// 大富翁的人物：四位主角和四位路人。都是 Q 版真人，头大身小，手脚能动，脸会变。
// 身高约 3 个单位，面朝 +z，自己的右手在 -x 一侧。
import { T, canvasTexture, shoot } from './toy.js';
import { Clay, limb, turned, scalp, blob, bend, block, hoop, disc, material } from './sculpt.js';

const { sin, cos, abs, max, min, PI, exp } = Math;
// 调深浅：k 为负往深里走，为正往亮里走。按看到的颜色混，不会发灰。
const shade = (color, k) => {
  const n = parseInt(new T.Color(color).getHexString(), 16), to = k < 0 ? [26, 14, 30] : [255, 250, 242];
  return '#' + [n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.round(v + (to[i] - v) * abs(k)).toString(16).padStart(2, '0')).join('');
};
const step = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- 头 ----------
// 圆里带一点方：腮帮饱满，下巴短而圆，正面略平好放五官。脸皮、头皮、头发都从这个形状长出来，所以贴合。
function headShape(p) {
  const y = p.y, low = max(0, -y);
  p.x *= .97 + .045 * exp(-(((y + .3) / .32) ** 2)) - .1 * low ** 2.5;
  if (p.z > 0) p.z *= .9 + .05 * exp(-(((y + .3) / .4) ** 2));
  if (y < 0) p.y = y * (.86 - .13 * low * low);
  return p;
}
// 头面上的点：az 从正前方往左耳转，el 是仰角，out 离头皮多远
const spot = (az, el, out = 1) => headShape(new T.Vector3(sin(az) * cos(el), sin(el), cos(az) * cos(el))).multiplyScalar(out);
// 一缕贴着头走的头发
function lock(k, color, path, radii, { flat = .34, kind = 'hair', fade, sides = 12, rings = 14 } = {}) {
  const points = path.map(p => p.length === 4 ? p.slice(0, 3) : spot(...p).toArray());
  const middle = points[points.length >> 1];
  k.add(limb(points, radii, { flat, up: middle, sides, rings }), color, { kind, fade });
}
const W = 512, H = 400;
const patch = (() => {
  const wide = 2.05, tall = wide * H / W;
  const made = new T.SphereGeometry(1.003, 48, 38, PI / 2 - wide / 2, wide, PI / 2 - tall / 2 + .03, tall);
  return bend(made, headShape);
})();

// ---------- 脸 ----------
// 坐标以脸心为原点，横 512 竖 400，实际按两倍画，近看也清楚。look 是长相，mood 是表情。
// 眼睛大、位置低、分得开；鼻子嘴巴离眼睛近，只轻轻一笔；下巴留得少。
export const manner = { face: 'B' };
const eyeLine = 40;
function paintFace(g, look, mood) {
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, W, H);
  g.translate(W / 2, H / 2 + eyeLine);
  g.lineCap = g.lineJoin = 'round';
  const { gap = 92, size = 1, iris = '#7a4526', brow, ink = '#2b1814', fold = '#c98f74', lip = '#c4574c', lash: female, old } = look, style = manner.face;
  const happy = mood === 'happy', sad = mood === 'sad', shock = mood === 'shock', shut = mood === 'blink';
  const oval = (x, y, a, b, color, turn = 0) => {
    g.beginPath();
    g.ellipse(x, y, a, b, turn, 0, 7);
    g.fillStyle = color;
    g.fill();
  };
  // 中间粗两头尖的一笔
  const stroke = (x0, y0, cx, cy, x1, y1, thick, color, bias = .5) => {
    const up = [], down = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t;
      const x = a * x0 + b * cx + c * x1, y = a * y0 + b * cy + c * y1;
      let dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy);
      const long = Math.hypot(dx, dy) || 1, r = thick / 2 * sin(PI * t ** (bias < .5 ? .65 : bias > .5 ? 1.5 : 1)) ** .6;
      dx /= long; dy /= long;
      up.push([x - dy * r, y + dx * r]);
      down.push([x + dy * r, y - dx * r]);
    }
    g.beginPath();
    [...up, ...down.reverse()].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p));
    g.closePath();
    g.fillStyle = color;
    g.fill();
  };
  const glow = (x, y, r, color, squash = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(1, squash);
    const wash = g.createRadialGradient(0, 0, 0, 0, 0, r);
    wash.addColorStop(0, color);
    wash.addColorStop(.35, color);
    wash.addColorStop(1, color.slice(0, 7) + '00');
    g.fillStyle = wash;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  };
  // 刘海、帽檐投下的淡影
  const veil = g.createLinearGradient(0, -H / 2 - eyeLine, 0, -H / 2 - eyeLine + 130);
  veil.addColorStop(0, look.veil || '#c0705650');
  veil.addColorStop(1, '#c0705600');
  g.fillStyle = veil;
  g.fillRect(-W / 2, -H / 2 - eyeLine, W, 130);
  for (const s of [-1, 1]) glow(s * (gap + 20), 58, 40, look.blush || '#ff7a7450', .66);
  look.under?.(g, oval, stroke, glow);

  const ew = (style === 'B' ? 38 : style === 'C' ? 21 : 34) * size, eh = (style === 'B' ? 50 : style === 'C' ? 32 : 43) * size;
  for (const s of [-1, 1]) {
    const x = s * gap, y = 0;
    if (happy) stroke(x - ew * 1.02, 13, x, -eh * 1.08, x + ew * 1.02, 13, 15 * size, ink);
    else if (shut) stroke(x - ew, 6, x, 28, x + ew, 6, 11 * size, ink);
    else if (shock) {
      oval(x, y, ew * 1.08, eh * 1.02, ink);
      oval(x, y, ew * 1.08 - 6, eh * 1.02 - 6, '#ffffff');
      oval(x, y, ew * .3, ew * .32, ink);
    } else if (style === 'C') {
      // 豆豆眼：一颗亮豆子，两点高光
      oval(x, y, ew, eh, ink);
      oval(x - ew * .3, -eh * .42, ew * .36, eh * .26, '#ffffff', -.2);
      oval(x + ew * .34, eh * .42, ew * .17, eh * .11, '#ffffffc0');
    } else {
      // 整颗都是虹膜，几乎不露眼白：上深下亮，像玻璃珠
      g.save();
      g.beginPath();
      g.ellipse(x, y, ew, eh, 0, 0, 7);
      g.clip();
      const ball = g.createLinearGradient(0, -eh, 0, eh);
      if (style === 'B') {
        ball.addColorStop(0, shade(iris, -.8));
        ball.addColorStop(.42, shade(iris, -.35));
        ball.addColorStop(.75, shade(iris, .12));
        ball.addColorStop(1, shade(iris, .5));
      } else {
        ball.addColorStop(0, shade(iris, -.9));
        ball.addColorStop(.5, shade(iris, -.72));
        ball.addColorStop(1, shade(iris, -.1));
      }
      g.fillStyle = ball;
      g.fillRect(x - ew, -eh, ew * 2, eh * 2);
      // 下面一弯透亮
      const bright = g.createRadialGradient(x, eh * .78, 2, x, eh * .62, ew * .95);
      bright.addColorStop(0, shade(iris, style === 'B' ? .6 : .38));
      bright.addColorStop(1, shade(iris, .2) + '00');
      g.fillStyle = bright;
      g.fillRect(x - ew, 0, ew * 2, eh);
      oval(x, -eh * .02, ew * .46, eh * .46, shade(iris, -.94));
      g.restore();
      oval(x - ew * .3, -eh * .4, ew * .36, eh * .27, '#ffffff', -.25);
      oval(x + ew * .38, eh * .34, ew * .17, eh * .13, '#fffffff0');
      oval(x - ew * .36, eh * .3, ew * .09, eh * .07, '#ffffffb0');
    }
    if (!happy && !shut && !shock) {
      if (sad) {
        // 上眼皮往外耷拉，只盖住眼珠
        g.save();
        g.beginPath();
        g.ellipse(x, y, ew + 1.5, eh + 1.5, 0, 0, 7);
        g.clip();
        g.fillStyle = look.skin;
        g.beginPath();
        g.moveTo(x - s * ew * 1.3, -eh * 1.3);
        g.lineTo(x + s * ew * 1.4, -eh * 1.3);
        g.lineTo(x + s * ew * 1.4, -eh * .08);
        g.quadraticCurveTo(x, -eh * .42, x - s * ew * 1.3, -eh * .98);
        g.fill();
        g.restore();
        stroke(x - s * ew * 1.08, -eh * .84, x, -eh * .44, x + s * ew * 1.16, -eh * .1, 11 * size, ink);
      } else {
        // 上眼线压住眼珠，眼尾略出一点
        stroke(x - s * ew * 1.0, -eh * .42, x - s * ew * .1, -eh * 1.46, x + s * ew * 1.1, -eh * .3, (style === 'C' ? 9 : 14) * size, ink, .6);
        if (female) {
          stroke(x + s * ew * .8, -eh * .66, x + s * ew * 1.2, -eh * .66, x + s * (ew * 1.12 + 13), -eh * .92, 12, ink, .4);
          stroke(x + s * ew * .92, -eh * .36, x + s * ew * 1.25, -eh * .3, x + s * (ew * 1.12 + 17), -eh * .48, 10, ink, .4);
        }
      }
    }
    if (old) for (const [dy, up] of [[-2, -7], [10, 12]]) stroke(x + s * (ew + 13), dy, x + s * (ew + 21), (dy + up) / 2 + 1, x + s * (ew + 29), up, 4.5, fold);
    // 眉：短而软
    if (brow) {
      const by = -eh - 24 - (shock ? 13 : happy ? 7 : 0), tilt = sad ? -12 : look.tilt || 0;
      stroke(x - s * 22, by + tilt * .8 + 3, x, by - 9, x + s * 24, by - tilt * .6 + 3, (look.browWide || 9) * 1.5, brow, .42);
    }
  }

  // 嘴：靠近眼睛，小小的
  const my = look.mouth || 60;
  if (happy || mood === 'talk') {
    const w = happy ? 27 : 15, h = happy ? 33 : 20;
    const mouth = () => {
      g.beginPath();
      g.moveTo(-w, my - 9);
      g.quadraticCurveTo(0, my - 3, w, my - 9);
      g.bezierCurveTo(w * 1.02, my + h, -w * 1.02, my + h, -w, my - 9);
      g.closePath();
    };
    mouth();
    g.fillStyle = '#9c2f3a';
    g.fill();
    g.save();
    g.clip();
    oval(0, my + h * .78, w * .8, h * .5, '#ff8a88');
    g.restore();
    mouth();
    g.lineWidth = 5;
    g.strokeStyle = shade(lip, -.4);
    g.stroke();
  } else if (sad) {
    stroke(-15, my + 10, 0, my - 9, 15, my + 10, 8.5, shade(lip, -.25));
    for (const s of [-1, 1]) {
      const x = s * (gap + 8), y = eh + 15;
      g.beginPath();
      g.moveTo(x, y - 21);
      g.bezierCurveTo(x + 15, y + 2, x + 12, y + 17, x, y + 17);
      g.bezierCurveTo(x - 12, y + 17, x - 15, y + 2, x, y - 21);
      g.fillStyle = '#6cc4f7';
      g.fill();
      oval(x - 4, y + 6, 3.5, 6, '#ffffff');
    }
  } else if (shock) {
    oval(0, my + 5, 12, 16, shade(lip, -.4));
    oval(0, my + 6, 8, 11.5, '#9c2f3a');
  } else {
    const m = look.smirk || 0;
    stroke(-19, my - 4, 0, my + 13, 19, my - 4 + m, 9.5, shade(lip, -.25));
  }
  look.over?.(g, oval, stroke, glow);
  g.setTransform(1, 0, 0, 1, 0, 0);
}

// ---------- 花纹 ----------
const cloths = new Map();
function cloth(key, w, h, draw, repeat = [1, 1]) {
  if (!cloths.has(key)) {
    const map = canvasTexture(w, h, draw);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(...repeat);
    map.anisotropy = 8;
    cloths.set(key, map);
  }
  return cloths.get(key);
}
function flower(g, x, y, r, petal, heart, count = 5, turn = 0) {
  g.fillStyle = petal;
  for (let i = 0; i < count; i++) {
    const a = turn + i / count * PI * 2;
    g.beginPath();
    g.ellipse(x + cos(a) * r * .56, y + sin(a) * r * .56, r * .5, r * .3, a, 0, 7);
    g.fill();
  }
  g.fillStyle = heart;
  g.beginPath();
  g.arc(x, y, r * .2, 0, 7);
  g.fill();
}
// 提花缎：同色深浅的小团花
const brocade = (main, repeat = [3, 2]) => cloth('b' + main + repeat, 256, 256, (g, w, h) => {
  g.fillStyle = main;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = shade(main, .22);
  for (const [x, y] of [[64, 64], [192, 192]]) {
    flower(g, x, y, 34, shade(main, .2), shade(main, .5), 6);
    g.lineWidth = 4;
    g.beginPath();
    g.arc(x, y, 46, 0, 7);
    g.stroke();
  }
  for (const [x, y] of [[192, 64], [64, 192]]) flower(g, x, y, 15, shade(main, .15), shade(main, .3), 4, PI / 4);
}, repeat);
// 粗布：横竖线和缝线
const denim = (main, repeat = [2, 2]) => cloth('d' + main + repeat, 256, 256, (g, w, h) => {
  g.fillStyle = main;
  g.fillRect(0, 0, w, h);
  g.lineWidth = 2;
  for (let i = -h; i < w; i += 9) {
    g.strokeStyle = i % 2 ? shade(main, .1) : shade(main, -.09);
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + h, h);
    g.stroke();
  }
}, repeat);

// ---------- 零件 ----------
const headSize = .66, neckAt = .75, skullAt = .46;
const headBall = [0, neckAt + skullAt, .02, headSize * .92];
function skull(k, skin, { nose = 1, noseColor } = {}) {
  k.add(blob(1, 1, 1, headShape, 40), skin, { kind: 'skin' });
  for (const s of [-1, 1]) {
    // 耳朵：外廓、耳窝、耳垂
    k.add(blob(.075, .2, .13), skin, { at: [s * .975, -.12, -.04], turn: [.12, s * -.5, s * .1], kind: 'skin' });
    k.add(limb([[s * 1.01, .01, .05], [s * 1.055, .05, -.05], [s * 1.06, -.08, -.13], [s * 1.02, -.24, -.06]], [.02, .028, .028, .034], { sides: 8, rings: 9 }), skin, { kind: 'skin' });
    k.add(blob(.03, .1, .06, null, 12), shade(skin, -.2), { at: [s * 1.03, -.1, -.02], turn: [.12, s * -.5, 0], kind: 'skin' });
  }
  k.add(blob(.062 * nose, .05 * nose, .055 * nose), noseColor || skin, { at: [0, -.255, .94], kind: 'skin' });
}
// 手：掌心、四根弯着的手指、拇指
function hand(k, skin, y = -.38) {
  k.add(blob(.095, .115, .075), skin, { at: [0, y, .01], kind: 'skin' });
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .046, long = [.9, 1.05, 1, .84][i];
    k.add(limb([[x, y - .05, .035], [x * 1.05, y - .135 * long, .06], [x * 1.02, y - .125 * long, .12], [x * .95, y - .06, .128]], [.031, .031, .029, .025], { sides: 7, rings: 7 }), skin, { kind: 'skin' });
  }
  k.add(limb([[.07, y + .02, .03], [.105, y - .03, .085], [.06, y - .06, .135]], [.034, .033, .027], { sides: 7, rings: 5 }), skin, { kind: 'skin' });
}
const gold2 = '#f0b93e';
const inner = side => [[-side * .3, -.05, 0, .26]];
// 袖子：map 是印花，没有就用纯色。wide 是袖口半径，trims 是袖口的一道道边 [位置, 粗细, 颜色]
function sleeve(c, { map, color, r = .13, wide = .15, trims = [], bare = 0, skin = c.skin, crease = 5 }) {
  return side => {
    const upper = new Clay(), lower = new Clay(), near = inner(side);
    const put = (k, shape) => map ? k.print(shape, map) : k.add(shape, color);
    // 肩头圆，往下有几道褶
    const tube = (list, folds = crease) => turned(list, { sides: 24, cloth: true, folds, depth: .035, steps: 12 });
    if (bare < 2) put(upper, tube([[r * .95, -.36], [r, -.25], [r * 1.08, -.1], [r * 1.06, .02], [r * .7, .1], [.001, .125]]));
    else {
      upper.add(limb([[0, 0, 0], [0, -.18, 0], [0, -.33, 0]], [r * 1.02, r * .98, r * .84]), skin, { kind: 'skin' });
      put(upper, tube([[r * 1.28, -.1], [r * 1.25, -.02], [r * 1.05, .07], [.001, .13]], 0));
      upper.add(hoop(r * 1.27, .02), shade(c.main, -.3), { at: [0, -.095, 0], turn: [PI / 2, 0, 0] });
    }
    if (bare) {
      if (bare < 2) upper.add(turned([[r * 1.02, -.4], [r * 1.16, -.385], [r * 1.16, -.3], [r * 1.02, -.285]], { steps: 8 }), trims[0]?.[2] || color);
      lower.add(limb([[0, .02, 0], [0, -.12, .005], [0, -.3, 0]], [r * .82, r * .84, r * .6]), skin, { kind: 'skin' });
    } else {
      put(lower, tube([[wide, -.3], [wide * .97, -.24], [(r + wide) / 2, -.1], [r * .98, .02], [r * .6, .09]], 6));
      // 袖口里面是暗的
      lower.add(disc(wide * .95, .004), shade(typeof color === 'string' ? color : c.main, -.6), { at: [0, -.285, 0] });
      lower.add(limb([[0, -.24, 0], [0, -.34, 0]], [.075, .07], { sides: 9, rings: 3 }), skin, { kind: 'skin' });
      for (const [y, thick, tint, kind] of trims) lower.add(turned([[wide * .985, y - thick], [wide * 1.045, y - thick * .7], [wide * 1.045, y + thick * .7], [wide * .97, y + thick]], { folds: 6, depth: .03, steps: 7 }), tint, { kind });
    }
    hand(lower, skin);
    return [upper.done(near), lower.done(near)];
  };
}
// 腿和鞋
function trouser(c, { color, map, r = .15, bare, shoe, toe, soleColor = '#f6efe2', style = 'shoe', cuff }) {
  return side => {
    const upper = new Clay(), lower = new Clay(), near = [[0, .25, 0, .34], [-side * .2, -.1, 0, .16]];
    const put = (k, shape) => map ? k.print(shape, map) : k.add(shape, color);
    const tube = (list, folds = 4) => turned(list, { sides: 24, cloth: true, folds, depth: .03, steps: 10 });
    put(upper, tube([[r * .96, -.33], [r * 1.02, -.18], [r * 1.12, 0], [r * .8, .1], [.001, .12]]));
    if (bare) {
      put(lower, tube([[r * 1.08, -.1], [r * 1.12, -.05], [r * 1, .05], [r * .5, .09]]));
      lower.add(turned([[r * 1.05, -.13], [r * 1.18, -.115], [r * 1.18, -.055], [r * 1.06, -.04]], { steps: 7 }), cuff);
      lower.add(limb([[0, -.06, -.01], [0, -.15, -.02], [0, -.3, 0]], [r * .7, r * .72, r * .46]), c.skin, { kind: 'skin' });
    } else {
      put(lower, tube([[r * 1.02, -.27], [r * 1.06, -.2], [r * .98, -.05], [r * .9, .05], [r * .5, .1]]));
      if (cuff) lower.add(turned([[r * 1.0, -.285], [r * 1.1, -.27], [r * 1.09, -.215], [r * 1, -.2]], { steps: 7 }), cuff);
    }
    const foot = p => { if (p.y < 0) p.y *= .55; if (p.z > 0) p.x *= 1 + .1 * p.z; else p.x *= .88; };
    if (style === 'sandal') {
      lower.add(blob(.115, .1, .19, foot), c.skin, { at: [0, -.35, .065], kind: 'skin' });
      for (let i = 0; i < 5; i++) lower.add(blob(.026 - i * .002, .024, .036, null, 9), c.skin, { at: [side * (.075 - i * .037), -.365, .245 - abs(i - 1) * .012], kind: 'skin' });
      lower.add(disc(.5, 1, 30), shoe, { at: [0, -.405, .07], size: [.3, .045, .47] });
      for (let i = 0; i < 3; i++) lower.add(disc(.5, 1, 30), shade(shoe, -.18), { at: [0, -.395 - i * .012, .07], size: [.304, .005, .475] });
      lower.add(limb([[-.125, -.38, .02], [-.08, -.27, .1], [0, -.315, .2]], [.02, .024, .018], { sides: 7 }), toe).add(limb([[.125, -.38, .02], [.08, -.27, .1], [0, -.315, .2]], [.02, .024, .018], { sides: 7 }), toe);
      lower.add(limb([[-.12, -.36, -.02], [-.08, -.26, -.075], [0, -.25, -.1], [.08, -.26, -.075], [.12, -.36, -.02]], [.016, .016, .016, .016, .016], { sides: 6 }), toe);
    } else {
      if (style === 'boot') lower.add(turned([[.125, -.36], [.135, -.26], [.15, -.16], [.14, -.14]], { steps: 9 }), shoe);
      lower.add(blob(.135, .125, .215, foot), shoe, { at: [0, -.345, .062] });
      lower.add(blob(.115, .07, .1, foot), toe || shade(shoe, .16), { at: [0, -.345, .2] });
      lower.add(disc(.5, 1, 30), soleColor, { at: [0, -.405, .068], size: [.29, .045, .475] });
      if (style === 'boot') for (const y of [-.27, -.31]) lower.add(limb([[-.05, y, .13 + (-.27 - y)], [.05, y, .13 + (-.27 - y)]], [.012, .012], { sides: 5, rings: 2 }), '#f6efe2');
      else if (toe) lower.add(blob(.035), '#fff3dc', { at: [0, -.27, .22] });
    }
    return [upper.done(near), lower.done(near)];
  };
}
// 茉莉花：两层花瓣、花心、叶子
function jasmine(k, at, size, turn = [0, 0, 0], leaves = 0) {
  const face = new T.Euler(...turn), p = new T.Vector3(), place = (x, y, z) => {
    p.set(x * size, y * size, z * size).applyEuler(face);
    return [at[0] + p.x, at[1] + p.y, at[2] + p.z];
  };
  for (const [count, far, long, lift, start] of [[5, .1, .088, 0, 0], [5, .058, .06, .028, PI / 5]]) {
    for (let i = 0; i < count; i++) {
      const a = start + i / count * PI * 2;
      k.add(blob(long * size, long * .58 * size, .022 * size, q => { q.y *= 1 - q.x * .28; }, 11), count && lift ? '#ffffff' : '#fff9ee', { at: place(cos(a) * far, sin(a) * far, lift), turn: [turn[0], turn[1], turn[2] + a] });
    }
  }
  k.add(blob(.034 * size, .034 * size, .026 * size, null, 9), '#ffd44a', { at: place(0, 0, .05) });
  for (let i = 0; i < leaves; i++) {
    const a = 2.3 + i * 2.1;
    k.add(blob(.11 * size, .045 * size, .016 * size, q => { q.y *= 1 - q.x * .45; }, 10), i % 2 ? '#4fa85c' : '#3a8d4b', { at: place(cos(a) * .17, sin(a) * .17, -.02), turn: [turn[0], turn[1], turn[2] + a] });
  }
}
// 交领：从肩头斜到腰，压出厚度
// layers：[颜色, 半宽, 离领口多远, 往外垫多高]
// 沿着上身的表面走：body 是上身的轮廓，squash 是前后压扁多少。layers：[颜色, 半宽, 离领口多远, 往外垫多高]
function crossed(k, body, squash, layers, deep = .24) {
  const girth = y => {
    let i = 1;
    while (i < body.length - 1 && body[i][1] < y) i++;
    const [a, b] = [body[i - 1], body[i]], t = max(0, min(1, (y - a[1]) / (b[1] - a[1])));
    return a[0] + (b[0] - a[0]) * t;
  };
  const front = (x, y, out) => [x, y, squash * Math.sqrt(max(.001, girth(y) ** 2 - x * x)) + out];
  for (const [color, width, shift, out] of layers) {
    for (const s of [-1, 1]) {
      const dx = shift * .75 * s, dy = -shift * .6, o = out + (s > 0 ? .012 : 0);
      const path = [[.13, .665], [.085, .58], [.01, .48], [-.08, .38], [-.17, deep]].map(([x, y]) => front(s * x + dx, y + dy, .008 + o));
      k.add(limb([[s * .1 + dx * .3, .765, -.08], [s * .135 + dx * .6, .73 + dy * .3, .03 + o], ...path], [width, width, width, width, width, width, width * .8], { flat: .3, up: [s * .25, .4, 1], sides: 10, rings: 26 }), color);
    }
  }
}
// 贴着脸长的胡子：从 az0 到 az1 一排，一缕缕叠着往下梳
function beard(k, color, { from = -1.05, to = 1.05, count = 9, top = az => -.36, drop = az => .5, wide = .13, out = 1.05, tip = .03, curl = 0 }) {
  for (const layer of [0, 1]) {
    const n = count - layer;
    for (let i = 0; i < n; i++) {
      const az = from + (to - from) * (i + .5 * (1 + layer * .0)) / n, el = top(az) - layer * .05, low = drop(az) * (layer ? .8 : 1);
      const a = spot(az, el, out - .13), b = spot(az * 1.02, el - .3, out + .05 + layer * .02), c = b.clone().add(new T.Vector3(-sin(az) * .1, -low * .6, -.03 * cos(az))), d = c.clone().add(new T.Vector3(-sin(az) * .16 + curl, -low * .55, -.1 * cos(az)));
      k.add(limb([a, b, c, d].map(v => v.toArray()), [wide * .5, wide, wide * .92, tip], { flat: .5, up: [sin(az), .2, cos(az)], sides: 10, rings: 12 }), layer ? shade(color, .1) : color, { kind: 'hair', fade: shade(color, -.1) });
    }
  }
}
// 上唇的八字胡，左右各三缕
function moustache(k, color, { long = .5, droop = .1, wide = .085, lift = 0 } = {}) {
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const y = -.35 - i * .03;
    k.add(limb([[s * .015, y, .985], [s * long * .45, y - .035 - i * .012, .985 - long * .06], [s * long * .85, y - droop * (1 + i * .3) + lift * .5, .93 - long * .22], [s * long * (1.12 - i * .08), y - droop * 1.7 + lift, .83 - long * .28]], [wide * .6, wide, wide * .66, .014], { flat: .6, up: [s * .4, .2, 1], sides: 9, rings: 12 }), i % 2 ? shade(color, .1) : color, { kind: 'hair' });
  }
}
// 立体的眉毛
function brows(k, color, { az = .37, el = .1, wide = .05, tilt = 0, long = .17 } = {}) {
  for (const s of [-1, 1]) for (const q of [-1, 0, 1]) lock(k, q ? color : shade(color, .12), [[s * (az - long * .85), el - tilt + q * .026, .985], [s * (az + .01), el + .04 + q * .024, 1.012], [s * (az + long), el + tilt * .6 - .035 + q * .034, .985]], [wide * .4, wide, .01], { flat: .55, sides: 8, rings: 8 });
}
const neck = (k, c, r = .12) => k.add(limb([[0, .64, -.01], [0, .92, 0]], [r * 1.12, r], { sides: 14, rings: 4 }), c.skin, { kind: 'skin' });
// 沿着身体一圈的边：body 是轮廓，在 y 处加一道宽 h、凸出 out 的箍
function band(k, r, y, h, color, { squash = .85, out = .012, kind, folds = 0, depth = 0 } = {}) {
  k.add(turned([[r, y - h], [r + out, y - h * .7], [r + out, y + h * .7], [r, y + h]], { squash, sides: 40, steps: 6, folds, depth }), color, { kind });
}
// 盘扣：两边的襻和中间的结
function frog(k, y, z, color, w = .085) {
  for (const s of [-1, 1]) for (const q of [-1, 1]) k.add(limb([[s * .012, y, z + .012], [s * w * .6, y + q * .018, z + .006], [s * w, y, z - .012]], [.01, .012, .01], { sides: 6, rings: 7 }), color);
  k.add(blob(.024), color, { at: [0, y, z + .02], kind: 'metal' });
}
const ribbon = (k, color, points, wide, options) => k.add(limb(points, points.map((_, i) => wide * (i === points.length - 1 ? .8 : 1)), { flat: .16, sides: 9, rings: 14, ...options }), color);

// ---------- 八个人 ----------
// 身体零件以胯为原点，头以头心为原点且按半径 1 来捏。
const cast = [
  // 阿敏，撑伞姑娘
  {
    tall: 1, legs: .4, shoulder: [.255, .58], hold: 'umbrella',
    look: { skin: '#ffe2cf', lash: true, size: 1.17, gap: 97, iris: '#8a4a26', brow: '#6b4538', browWide: 6, blush: '#ff6f7c70', lip: '#d8545c', fold: '#dd9a80', mouth: 64 },
    head(k, c) {
      const hair = '#40251f', deep = '#2c1719', coral = '#ef6a63';
      skull(k, c.skin, { nose: .82 });
      const edge = a => 1.06 + 1.22 * step(.55, 2.1, abs(a));
      k.add(scalp(edge, { shape: headShape, thick: .1, grooves: 54, depth: .014 }), hair, { kind: 'hair' });
      // 齐眉的薄刘海，往两边分
      for (const [a, tip, low, r, up] of [[-.06, -.13, .27, .11, 1.1], [.08, .13, .25, .11, 1.115], [-.24, -.37, .24, .125, 1.095], [.25, .37, .23, .125, 1.095], [-.44, -.6, .17, .125, 1.085], [.44, .6, .17, .125, 1.085], [-.64, -.83, .04, .12, 1.075], [.64, .83, .04, .12, 1.075]]) {
        lock(k, abs(a) < .1 ? shade(hair, .06) : hair, [[a * .45, 1.22, up], [a * .75, .95, up + .012], [a, .68, up + .008], [(a + tip) / 2, .5, up - .012], [tip, low, 1.035]], [.05, r, r * 1.08, r * .8, .022], { flat: .3 });
      }
      for (const s of [-1, 1]) {
        // 鬓发：贴着脸颊，到下巴收住，末端往里弯
        lock(k, hair, [[s * .92, .62, 1.07], [s * 1.08, .2, 1.085], [s * 1.12, -.2, 1.09], [s * 1.02, -.58, 1.1], [s * .84, -.8, 1.08]], [.05, .13, .14, .1, .03], { flat: .36 });
        lock(k, shade(hair, .05), [[s * 1.12, .5, 1.05], [s * 1.3, .08, 1.075], [s * 1.34, -.36, 1.1], [s * .9, -.9, .2, 0], [s * .78, -1.12, .28, 0]], [.05, .14, .16, .14, .04], { flat: .42 });
        // 双丫髻：盘起来的发束，绕着转
        const at = [s * .62, .98, -.16];
        k.add(blob(.33, .31, .31, p => {
          const a = Math.atan2(p.y, p.x * s), far = Math.hypot(p.x, p.y);
          p.multiplyScalar(1 + .045 * sin(a * 2 + far * 9));
        }, 30), hair, { at, turn: [-.25, s * .55, 0], kind: 'hair' });
        k.add(limb([[at[0] - s * .2, at[1] - .2, at[2] + .2], [at[0] + s * .1, at[1] - .24, at[2] + .22], [at[0] + s * .3, at[1] - .04, at[2] + .08], [at[0] + s * .18, at[1] + .2, at[2] + .1], [at[0] - s * .1, at[1] + .2, at[2] + .2]], [.04, .085, .09, .08, .03], { flat: .8 }), shade(hair, .05), { kind: 'hair' });
        // 珊瑚色发带：一圈、蝴蝶结、两条飘带
        k.add(hoop(.225, .045), coral, { at: [at[0] - s * .1, at[1] - .2, at[2] + .02], turn: [PI / 2 - .2, s * -.5, 0] });
        const bow = [s * .82, .72, .02];
        for (const q of [1, -1]) k.add(limb([bow, [bow[0] + s * .1, bow[1] + q * .1 + .04, bow[2] + .08], [bow[0] + s * .2, bow[1] + q * .13, bow[2] + .02], [bow[0] + s * .09, bow[1] + q * .02, bow[2] - .02]], [.03, .065, .07, .03], { flat: .4 }), coral);
        k.add(blob(.05), '#ffd34d', { at: bow, kind: 'metal' });
        ribbon(k, coral, [bow, [s * .98, .46, -.02], [s * 1.12, .14, -.1], [s * 1.08, -.22, -.06]], .055);
        ribbon(k, shade(coral, -.12), [bow, [s * .94, .5, -.14], [s * 1.12, .24, -.28], [s * 1.18, -.06, -.3]], .05);
      }
      // 披在背后的长发，中间系一道
      for (const s of [-1, 1]) for (const [x, r, low] of [[.72, .19, -1.5], [.58, .2, -1.74]]) {
        k.add(limb([[s * x * 1.2, .1, -.5], [s * x * 1.24, -.5, -.5], [s * x * 1.08, -1, -.56], [s * x * .96, low, -.52]], [r * .7, r, r, .06], { flat: .6, up: [s, 0, -1], rings: 16 }), hair, { kind: 'hair', fade: deep });
      }
      for (const [x, r, low] of [[0, .24, -2.16], [-.26, .21, -2.06], [.26, .21, -2.06], [-.47, .16, -1.9], [.47, .16, -1.9]]) {
        k.add(limb([[x * 1.2, -.05, -.78], [x * 1.25, -.6, -.98], [x * 1.05, -1.2, -.92], [x * .9, -1.62, -.86], [x * 1.05, low, -.8]], [r * .7, r, r * .95, r * .82, .055], { flat: .55, up: [0, 0, 1], rings: 18 }), x ? hair : shade(hair, .04), { kind: 'hair', fade: deep });
      }
      k.add(limb([[-.36, -1.5, -.78], [-.2, -1.52, -1.04], [.2, -1.52, -1.04], [.36, -1.5, -.78]], [.06, .06, .06, .06], { flat: .6, up: [0, 1, 0] }), coral);
      // 鬓边的茉莉和步摇
      jasmine(k, [.46, 1.06, .36], 1.7, [-.5, .35, 0], 2);
      jasmine(k, [.76, .86, .38], 1.25, [-.15, .7, .5], 1);
      jasmine(k, [.22, 1.2, .3], 1.05, [-.8, .1, .3]);
      jasmine(k, [-.5, 1.08, .32], 1.25, [-.5, -.35, .2], 1);
      k.add(hoop(.05, .013), '#ffd34d', { at: [-.9, .52, .4], turn: [0, -.9, 0], kind: 'metal' });
      for (let i = 0; i < 4; i++) k.add(blob(i === 3 ? .045 : .027, i === 3 ? .06 : .027, .027, null, 10), i === 3 ? '#7fdcae' : i % 2 ? '#fff6ea' : '#ffd34d', { at: [-.915, .43 - i * .075, .41], kind: 'gloss' });
    },
    body(k, c) {
      const coral = '#ef6a63';
      k.add(limb([[0, .66, -.01], [0, .9, 0]], [.105, .1], { sides: 14, rings: 4 }), c.skin, { kind: 'skin' });
      const chest = [[.2, .02], [.228, .1], [.232, .2], [.262, .34], [.285, .46], [.27, .58], [.2, .67], [.11, .72]];
      k.print(turned(chest, { squash: .8, sides: 40, cloth: true, steps: 20 }), brocade(c.main, [6, 3]));
      crossed(k, chest, .8, [['#fffaf0', .036, 0, 0], [coral, .012, .04, .008], [shade(c.main, -.35), .03, .07, .004]]);
      // 宽腰封：两道金线，前面结扣，挂一串玉佩
      k.add(turned([[.228, .03], [.25, .05], [.25, .2], [.232, .225]], { squash: .82, sides: 36, steps: 9 }), coral);
      for (const y of [.062, .192]) k.add(turned([[.247, y - .012], [.257, y], [.247, y + .012]], { squash: .82, sides: 36, steps: 5 }), '#ffd34d', { kind: 'metal' });
      jasmine(k, [0, .128, .215], .62, [0, 0, 0]);
      for (const q of [1, -1]) k.add(limb([[0, .13, -.2], [q * .12, .22, -.27], [q * .24, .17, -.26], [q * .12, .1, -.24]], [.03, .07, .065, .03], { flat: .4 }), coral);
      for (const q of [1, -1]) ribbon(k, shade(coral, q * .05), [[q * .02, .1, -.23], [q * .09, -.1, -.33], [q * .13, -.34, -.4]], .055);
      ribbon(k, '#7fdcae', [[.1, .07, .21], [.12, -.05, .28], [.125, -.14, .31]], .014, { flat: 1 });
      k.add(hoop(.042, .017), '#7fdcae', { at: [.125, -.18, .325], turn: [-.2, .3, 0], kind: 'gloss' });
      for (let i = 0; i < 5; i++) k.add(limb([[.125, -.22, .33], [.105 + i * .01, -.36, .355]], [.009, .008], { sides: 5, rings: 3 }), coral);
    },
    skirt(k, c) {
      const hem = cloth('hem' + c.main, 1024, 512, (g, w, h) => {
        const wash = g.createLinearGradient(0, 0, 0, h);
        wash.addColorStop(0, '#fff8ea');
        wash.addColorStop(.55, '#fdf0d8');
        wash.addColorStop(1, '#d5eed9');
        g.fillStyle = wash;
        g.fillRect(0, 0, w, h);
        g.fillStyle = c.main;
        g.fillRect(0, h - 40, w, 40);
        g.fillStyle = '#ffd34d';
        g.fillRect(0, h - 48, w, 7);
        g.fillRect(0, h - 12, w, 4);
        // 一枝枝茉莉从裙边长上来
        for (let i = 0; i < 9; i++) {
          const x = (i + .5) / 9 * w, y = h - 60;
          g.strokeStyle = '#4fa85c';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(x - 30, y + 10);
          g.quadraticCurveTo(x + 12, y - 40, x + (i % 2 ? 24 : -18), y - 115);
          g.stroke();
          for (const [dx, dy, s] of [[4, -36, 1], [-14, -70, -1], [18, -84, 1]]) {
            g.fillStyle = '#5cb56a';
            g.beginPath();
            g.ellipse(x + dx + s * 13, y + dy, 15, 6, s * -.5, 0, 7);
            g.fill();
          }
          flower(g, x + (i % 2 ? 24 : -18), y - 122, 26, '#ffffff', '#ffd34d', 5, i);
          flower(g, x + (i % 2 ? -6 : 14), y - 62, 19, '#ffffff', '#ffd34d', 5, i * 2);
        }
      });
      k.print(turned([[.475, -.62], [.47, -.56], [.405, -.36], [.29, -.1], [.2, .06]], { squash: .92, folds: 18, depth: .045, sides: 90, steps: 18, cloth: true }), hem);
      k.add(disc(.44, .004, 40), '#c9b08a', { at: [0, -.575, 0], size: [1, 1, .9] });
      // 外面一层短衫下摆，开衩翻卷
      k.print(turned([[.4, -.25], [.39, -.21], [.325, -.06], [.235, .06]], { squash: .92, folds: 7, depth: .05, sides: 70, steps: 12, cloth: true }), brocade(c.main, [5, 1]));
      k.add(turned([[.4, -.268], [.422, -.25], [.418, -.222], [.392, -.212]], { squash: .92, folds: 7, depth: .05, sides: 70, steps: 6 }), '#fffaf0');
    },
    arm: c => sleeve(c, { map: brocade(c.main, [2, 1]), color: c.main, r: .108, wide: .185, trims: [[-.285, .02, '#fffaf0'], [-.245, .012, '#ef6a63'], [-.222, .007, '#ffd34d', 'metal']], crease: 5 }),
    leg: c => trouser(c, { color: '#fff3dc', r: .115, shoe: '#ef6a63', toe: '#f58d84' }),
    prop() {
      const k = new Clay(), wood = '#9a6236';
      k.add(limb([[0, -1, 0], [0, 1.35, 0]], [.027, .024], { sides: 9, rings: 4 }), wood);
      k.add(limb([[0, -1.02, 0], [0, -.8, 0]], [.036, .034], { sides: 9, rings: 3 }), '#6b3d22');
      k.add(blob(.04), '#ffd34d', { at: [0, -1.07, 0], kind: 'metal' });
      ribbon(k, '#ef6a63', [[0, -1.08, 0], [.05, -1.22, .03], [.02, -1.4, .02]], .035);
      // 油纸伞面：一圈圈，画茉莉枝，八根骨
      const paper = cloth('paper', 1024, 512, (g, w, h) => {
        const wash = g.createLinearGradient(0, 0, 0, h);
        wash.addColorStop(0, '#d8453f');
        wash.addColorStop(.5, '#ee5f55');
        wash.addColorStop(1, '#f47c6c');
        g.fillStyle = wash;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#fff3dc';
        g.fillRect(0, h - 46, w, 46);
        g.fillStyle = '#d8453f';
        g.fillRect(0, h - 30, w, 8);
        g.fillStyle = '#ffd34d';
        g.fillRect(0, h * .2, w, 6);
        for (let i = 0; i < 24; i++) {
          g.fillStyle = 'rgba(120,20,24,.22)';
          g.fillRect(i / 24 * w - 1.5, 0, 3, h);
        }
        for (let i = 0; i < 6; i++) {
          const x = (i + .5) / 6 * w, y = h * .6;
          g.strokeStyle = '#6b3a24';
          g.lineWidth = 6;
          g.beginPath();
          g.moveTo(x - 62, y + 70);
          g.quadraticCurveTo(x - 10, y + 10, x + 58, y - 48);
          g.stroke();
          for (const [dx, dy, a] of [[-40, 34, -.9], [-6, 26, .5], [34, -4, -.8], [52, -22, .4]]) {
            g.fillStyle = '#3f8f52';
            g.beginPath();
            g.ellipse(x + dx, y + dy, 22, 9, a, 0, 7);
            g.fill();
          }
          flower(g, x + 8, y + 4, 40, '#ffffff', '#ffd34d', 5, i);
          flower(g, x + 56, y - 50, 29, '#ffffff', '#ffd34d', 5, i * 1.7);
          flower(g, x - 42, y + 62, 27, '#fff6ea', '#ffd34d', 5, i * 2.3);
        }
      });
      k.print(turned([[.98, .965], [.8, 1.115], [.56, 1.25], [.28, 1.355], [.02, 1.4]], { sides: 72, folds: 24, depth: .012, steps: 18, cloth: true }), paper);
      k.add(turned([[.955, .955], [.78, 1.09], [.5, 1.235], [.02, 1.35]], { sides: 48, steps: 9 }), '#c99a62');
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * PI * 2, x = cos(a), z = sin(a);
        k.add(limb([[x * .05, 1.31, z * .05], [x * .5, 1.21, z * .5], [x * .94, .955, z * .94]], [.007, .009, .007], { sides: 4, rings: 5 }), '#8a5a30');
        if (i % 2) k.add(limb([[x * .035, .86, z * .035], [x * .5, 1.18, z * .5]], [.007, .007], { sides: 4, rings: 1 }), '#8a5a30');
      }
      k.add(turned([[.03, .8], [.05, .82], [.05, .89], [.03, .91]], { steps: 6 }), '#6b3d22');
      k.add(turned([[.075, 1.36], [.07, 1.41], [.03, 1.45], [.025, 1.52], [0, 1.54]], { steps: 9 }), '#6b3d22');
      return k.done();
    }
  },
  // 老陈，茶行掌柜
  {
    tall: .97, legs: .38, shoulder: [.345, .58], hold: 'teapot',
    look: { skin: '#ffdcc2', size: .84, gap: 90, iris: '#6b4022', brow: '', old: true, fold: '#d99a78', lip: '#c4695a', mouth: 84, blush: '#ff7f6a70' },
    head(k, c) {
      const white = '#ddd6ca', navy = '#27304f', gold = '#f0b93e';
      skull(k, c.skin, { nose: 1.5, noseColor: '#ffc7a6' });
      k.add(scalp(a => 1.34 + .92 * step(.75, 2, abs(a)), { shape: headShape, thick: .055, grooves: 60, depth: .012 }), white, { kind: 'hair' });
      brows(k, '#f7f3ea', { wide: .055, el: .1, tilt: -.03, long: .18 });
      // 瓜皮帽：六瓣提花缎、滚边、珊瑚顶、正面一块镶金的玉
      k.print(turned([[1.03, .3], [1.055, .4], [1.03, .62], [.9, .88], [.6, 1.1], [.25, 1.2], [.001, 1.215]], { sides: 72, folds: 6, depth: .014, steps: 22, cloth: true }), brocade(navy, [6, 2]), { at: [0, 0, -.05] });
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * PI * 2 + PI / 6, x = sin(a), z = cos(a);
        k.add(limb([[x * 1.05, .42, z * 1.05 - .05], [x * 1.0, .72, z * 1.0 - .05], [x * .64, 1.09, z * .64 - .05], [0, 1.225, -.05]], [.012, .012, .012, .012], { sides: 6, rings: 14 }), gold);
      }
      k.add(turned([[1.035, .24], [1.085, .265], [1.095, .34], [1.085, .42], [1.04, .445]], { sides: 60, steps: 10 }), c.main, { at: [0, 0, -.05] });
      for (const y of [.262, .425]) k.add(hoop(1.09, .014, PI * 2, 60), gold, { at: [0, y, -.05], turn: [PI / 2, 0, 0], kind: 'metal' });
      k.add(blob(.115, .105, .115), '#e8483f', { at: [0, 1.29, -.05], kind: 'gloss' }).add(turned([[.09, 1.2], [.12, 1.21], [.06, 1.245]], { steps: 6 }), gold, { at: [0, 0, -.05], kind: 'metal' });
      k.add(blob(.1, .125, .045), '#74d6a4', { at: [0, .345, 1.045], turn: [-.05, 0, 0], kind: 'gloss' });
      k.add(hoop(.115, .02), gold, { at: [0, .345, 1.04], turn: [-.05, 0, 0], size: [1, 1.2, 1], kind: 'metal' });
      for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; k.add(blob(.017, .017, .014, null, 7), gold, { at: [cos(a) * .14, .345 + sin(a) * .168, 1.045], kind: 'metal' }); }
      // 细金边圆眼镜，带一点反光
      for (const s of [-1, 1]) {
        k.add(hoop(.235, .017, PI * 2, 36), gold, { at: [s * .345, -.135, .955], turn: [0, s * .34, 0], kind: 'metal' });
        k.add(limb([[s * .56, -.1, .87], [s * .9, -.06, .52], [s * 1.06, -.06, .02], [s * 1.07, -.14, -.14]], [.013, .013, .013, .013], { sides: 6, rings: 10 }), gold, { kind: 'metal' });
      }
      k.add(limb([[-.125, -.11, 1.0], [0, -.075, 1.02], [.125, -.11, 1.0]], [.014, .014, .014], { sides: 6, rings: 7 }), gold, { kind: 'metal' });
      moustache(k, '#fbf8f1', { long: .46, droop: .08, wide: .085, lift: .06 });
      // 山羊胡：一把细丝
      for (let i = 0; i < 9; i++) {
        const x = (i - 4) * .055, back = abs(i - 4) * .025;
        k.add(limb([[x, -.58 + back, .8 - back], [x * 1.25, -.92, .88 - back], [x * .95, -1.24, .85 - back], [x * .4 + .02, -1.6 + abs(i - 4) * .05, .74]], [.07, .085, .06, .012], { flat: .65, sides: 9, rings: 14 }), i % 2 ? '#fbf8f1' : '#e6dfd2', { kind: 'hair' });
      }
    },
    body(k, c) {
      const navy = '#27304f', gold = '#f0b93e', robe = brocade(c.main, [5, 3]);
      neck(k, c);
      k.print(turned([[.33, 0], [.37, .08], [.395, .2], [.385, .34], [.33, .5], [.27, .6], [.2, .69], [.12, .73]], { squash: .9, sides: 44, cloth: true }), robe);
      // 马褂：织金缎，对襟，领口袖笼镶边
      const vest = [[.385, .02], [.41, .1], [.425, .22], [.412, .36], [.355, .52], [.29, .62], [.19, .72]];
      k.print(turned(vest, { squash: .91, sides: 48, cloth: true, steps: 22 }), cloth('vest', 512, 512, (g, w, h) => {
        g.fillStyle = navy;
        g.fillRect(0, 0, w, h);
        for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) {
          const cx = (x + (y % 2) / 2) * w / 6, cy = (y + .5) * h / 5.4;
          g.strokeStyle = '#4d5d8f';
          g.lineWidth = 4;
          g.beginPath();
          g.arc(cx, cy, 27, 0, 7);
          g.stroke();
          flower(g, cx, cy, 19, '#465688', '#c79a3c', 4, PI / 4);
        }
        g.fillStyle = gold;
        g.fillRect(0, h - 30, w, 8);
        g.fillStyle = '#18203a';
        g.fillRect(0, h - 22, w, 22);
        for (let i = 0; i < 40; i++) g.fillRect(i / 40 * w, h - 44, w / 80, 9);
      }), {});
      band(k, .39, .03, .02, gold, { squash: .91, out: .025, kind: 'metal' });
      k.add(limb([[0, .69, .17], [0, .58, .295], [0, .4, .372], [0, .2, .398], [0, .05, .375]], [.02, .02, .02, .02, .02], { flat: .5, sides: 8, rings: 18 }), '#18203a');
      for (const [y, z] of [[.56, .305], [.42, .367], [.28, .395], [.14, .397]]) frog(k, y, z, gold);
      k.add(turned([[.135, .66], [.165, .68], [.155, .77], [.125, .785]], { steps: 9 }), '#fffaf0').add(hoop(.145, .012), gold, { at: [0, .775, 0], turn: [PI / 2, 0, 0], kind: 'metal' });
      // 怀表链和玉佩
      k.add(limb([[.02, .28, .41], [.12, .2, .42], [.22, .27, .37]], [.008, .008, .008], { sides: 5, rings: 12 }), gold, { kind: 'metal' });
      k.add(hoop(.05, .022), '#74d6a4', { at: [.3, -.1, .31], turn: [0, .7, 0], kind: 'gloss' });
      for (let i = 0; i < 5; i++) k.add(limb([[.3, -.15, .315], [.28 + i * .012, -.34, .335]], [.01, .009], { sides: 5, rings: 3 }), '#e8483f');
    },
    skirt(k, c) {
      const gown = cloth('gown' + c.main, 1024, 512, (g, w, h) => {
        g.fillStyle = c.main;
        g.fillRect(0, 0, w, h);
        for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) {
          const cx = (x + (y % 2) / 2 + .25) * w / 8, cy = 60 + y * 130;
          g.strokeStyle = shade(c.main, .2);
          g.lineWidth = 4;
          g.beginPath();
          g.arc(cx, cy, 38, 0, 7);
          g.stroke();
          flower(g, cx, cy, 27, shade(c.main, .2), shade(c.main, .45), 6);
        }
        // 江崖海水：下摆一圈浪
        g.fillStyle = shade(c.main, -.42);
        g.fillRect(0, h - 86, w, 86);
        for (let row = 0; row < 3; row++) for (let i = -1; i < 26; i++) {
          g.strokeStyle = ['#9cc0f5', '#5f8fdb', '#dbe9ff'][row];
          g.lineWidth = 5;
          g.beginPath();
          g.arc((i + row / 2) * w / 24, h - 26 - row * 20 + 12, 19, PI, PI * 2);
          g.stroke();
        }
        g.fillStyle = gold2;
        g.fillRect(0, h - 92, w, 7);
        g.fillRect(0, h - 8, w, 8);
      });
      k.print(turned([[.45, -.615], [.448, -.55], [.43, -.35], [.4, -.1], [.36, .06]], { squash: .9, folds: 10, depth: .022, sides: 70, steps: 16, cloth: true }), gown);
      k.add(disc(.43, .004, 40), shade(c.main, -.6), { at: [0, -.58, 0], size: [1, 1, .9] });
    },
    arm: c => sleeve(c, { map: brocade(c.main, [2, 2]), color: c.main, r: .125, wide: .165, trims: [[-.27, .034, '#fffaf0'], [-.225, .008, '#f0b93e', 'metal']], crease: 5 }),
    leg: c => trouser(c, { color: '#e9e2d4', r: .12, shoe: '#27304f', toe: '#3a4670' }),
    prop() {
      const k = new Clay(), clay = '#a4532f', dark = '#7f3a20';
      k.add(turned([[.001, -.19], [.13, -.19], [.15, -.175], [.235, -.08], [.25, .02], [.2, .11], [.13, .15], [.12, .155]], { steps: 24, sides: 36 }), clay, { kind: 'gloss' });
      k.add(turned([[.135, .145], [.15, .16], [.12, .19], [.05, .215], [.001, .22]], { steps: 14, sides: 32 }), dark, { kind: 'gloss' }).add(blob(.034, .04, .034), dark, { at: [0, .25, 0], kind: 'gloss' });
      k.add(limb([[0, -.05, .2], [0, -.02, .3], [0, .07, .37], [0, .15, .43]], [.066, .048, .034, .026], { sides: 12 }), clay, { kind: 'gloss' });
      k.add(limb([[0, .1, -.19], [0, .15, -.3], [0, .06, -.39], [0, -.07, -.33], [0, -.1, -.21]], [.026, .028, .028, .026, .024], { sides: 9, rings: 18 }), dark, { kind: 'gloss' });
      for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; k.add(blob(.032, .02, .012, null, 9), '#c77b4e', { at: [.247, -.0 + sin(a) * .035, cos(a) * .035], turn: [a, PI / 2, 0], kind: 'gloss' }); }
      return k.done();
    }
  },
  // 小林，漆器匠人
  {
    tall: 1.04, legs: .47, shoulder: [.285, .58], hold: 'brush',
    look: { skin: '#f9cda8', size: 1.08, gap: 95, iris: '#7b4720', brow: '#4a2c1c', browWide: 10, tilt: 3, fold: '#cf8d68', lip: '#b34a40', mouth: 64, blush: '#ff8a6468', smirk: -5,
      over(g, oval) { oval(122, 62, 17, 7, '#e2483de0', -.4); oval(139, 51, 6, 4, '#e2483dc8', -.4); } },
    head(k, c) {
      const hair = '#54301d', tip = '#7f4c28', deep = '#3a2014';
      skull(k, c.skin, { nose: .95 });
      k.add(scalp(a => 1.0 + 1.12 * step(.75, 2.2, abs(a)), { shape: headShape, thick: .07, grooves: 40, depth: .02 }), deep, { kind: 'hair' });
      // 蓬松短发：一圈圈发束，从发旋往外翻，发梢晒得发亮
      const tuft = (az, el, long, wide, lean = 0) => {
        const a = spot(az, el, 1.02), out = a.clone().normalize(), side = new T.Vector3(cos(az), 0, -sin(az));
        const b = a.clone().addScaledVector(out, long * .5).addScaledVector(side, lean * .3), d = a.clone().addScaledVector(out, long * .82).add(new T.Vector3(0, long * .12, long * .22)).addScaledVector(side, lean);
        k.add(limb([a.toArray(), b.toArray(), d.toArray()], [wide, wide * .92, .022], { flat: .55, up: [side.z, .2, -side.x], sides: 10, rings: 10 }), tip, { kind: 'hair', fade: hair });
      };
      for (let i = 0; i < 9; i++) tuft(i / 9 * PI * 2 + .2, 1.02, .36, .17, i % 2 ? .1 : -.1);
      for (let i = 0; i < 13; i++) tuft(i / 13 * PI * 2, .7, .3, .165, i % 2 ? .12 : -.08);
      for (let i = 0; i < 4; i++) tuft(i / 4 * PI * 2 + .5, 1.36, .4, .16, .06);
      // 头巾上面垂下来几缕刘海
      for (const [a, b, low] of [[-.3, -.5, .4], [-.05, -.16, .44], [.2, .32, .37], [.46, .62, .4]]) lock(k, hair, [[a * .7, 1.0, 1.14], [a, .78, 1.2], [(a + b) / 2, .58, 1.17], [b, low, 1.07]], [.08, .12, .1, .016], { flat: .4, fade: tip });
      for (const s of [-1, 1]) lock(k, hair, [[s * 1.2, .5, 1.03], [s * 1.22, .15, 1.06], [s * 1.16, -.14, 1.05]], [.09, .1, .02], { flat: .4 });
      // 拧成麻花的头巾
      for (const q of [0, 1]) k.add(limb(Array.from({ length: 33 }, (_, i) => {
        const a = i / 32 * PI * 2, w = i / 32 * PI * 2 * 9 + q * PI;
        return [sin(a) * (1.04 + .03 * cos(w)), .55 + cos(a) * -.03 + .04 * sin(w), cos(a) * (1.05 + .03 * cos(w)) - .06];
      }), Array(33).fill(.052), { sides: 8, rings: 120 }), q ? '#fffaf0' : '#e8564a');
      k.add(blob(.1, .085, .085), '#fffaf0', { at: [.22, .57, -1.12] });
      for (const [x, y, t] of [[.1, .2, '#e8564a'], [.42, .26, '#fffaf0']]) ribbon(k, t, [[.22, .56, -1.14], [(x + .22) / 2 + .03, .42, -1.26], [x, y, -1.2]], .075, { flat: .3 });
      // 耳后别一支细笔
      k.add(limb([[1.06, .2, -.38], [1.1, .16, .1], [1.08, .1, .5]], [.022, .026, .022], { sides: 7, rings: 6 }), '#d99a4e').add(limb([[1.08, .1, .5], [1.05, .07, .66]], [.03, .008], { sides: 7, rings: 4 }), '#2b2f38');
    },
    body(k, c) {
      const leather = '#8f5428', cream = '#fbf3e1';
      neck(k, c);
      const shirt = [[.24, .01], [.255, .1], [.262, .22], [.285, .36], [.305, .48], [.285, .59], [.2, .68], [.12, .725]];
      k.print(turned(shirt, { squash: .8, sides: 44, cloth: true }), cloth('linen', 256, 256, (g, w, h) => {
        g.fillStyle = cream;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < w; i += 16) { g.fillStyle = i % 32 ? '#f1e4c8' : '#e9d9b8'; g.fillRect(i, 0, 3, h); }
      }, [4, 1]));
      k.add(turned([[.125, .665], [.158, .68], [.15, .735], [.12, .745]], { steps: 8 }), '#e8564a');
      for (const y of [.62, .56]) k.add(blob(.017), '#a8703a', { at: [0, y, y > .6 ? .2 : .232] });
      // 围裙：厚帆布，双线，胸口绣一只漆碗，下摆溅满漆点
      const apron = cloth('apron' + c.main, 1024, 1024, (g, w, h) => {
        g.fillStyle = c.main;
        g.fillRect(0, 0, w, h);
        g.lineWidth = 2;
        for (let i = -h; i < w; i += 11) { g.strokeStyle = i % 2 ? shade(c.main, .12) : shade(c.main, -.08); g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); }
        g.setLineDash([18, 12]);
        g.strokeStyle = '#fff1c4';
        g.lineWidth = 5;
        for (const y of [34, 50, h - 40, h - 56]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
        g.setLineDash([]);
        const dot = (x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, r, r * .85, 0, 0, 7); g.fill(); };
        const colors = ['#d8392e', '#2b2f38', '#2f8f7f', '#d8392e'];
        for (let i = 0; i < 46; i++) { const x = (i * 337) % w, y = h * .5 + ((i * 211) % (h * .42)); dot(x, y, 5 + (i * 7) % 15, colors[i % 4]); if (i % 5 === 0) { g.fillRect(x - 4, y, 8, 40 + i); dot(x, y + 40 + i, 7, colors[i % 4]); } }
        // 漆碗，正中偏上
        g.fillStyle = '#d8392e'; g.beginPath(); g.moveTo(w / 2 - 54, 190); g.quadraticCurveTo(w / 2 - 40, 268, w / 2, 268); g.quadraticCurveTo(w / 2 + 40, 268, w / 2 + 54, 190); g.fill();
        g.fillStyle = '#2b1a16'; g.fillRect(w / 2 - 54, 182, 108, 12); g.fillRect(w / 2 - 20, 266, 40, 12);
        flower(g, w / 2, 228, 19, '#ffd34d', '#fff', 5);
      });
      k.print(turned([[.36, -.33], [.345, -.2], [.305, -.02], [.268, .12], [.275, .24], [.298, .38], [.308, .46]], { squash: .86, sides: 48, cloth: true, folds: 6, depth: .02, steps: 20 }), apron, { at: [0, 0, .008] });
      band(k, .305, .465, .016, leather, { squash: .86, out: .014 });
      // 皮背带、铜扣、腰带工具包
      for (const s of [-1, 1]) {
        k.add(limb([[s * .17, .45, .235], [s * .185, .57, .2], [s * .17, .68, .06], [s * .13, .66, -.14], [s * .15, .46, -.26]], [.034, .034, .034, .034, .034], { flat: .3, up: [0, .5, 1], sides: 9, rings: 20 }), leather);
        k.add(hoop(.032, .009), '#f0b93e', { at: [s * .18, .53, .228], turn: [-.3, s * .3, 0], kind: 'metal' });
      }
      k.add(turned([[.275, .09], [.296, .1], [.296, .16], [.275, .17]], { squash: .87, sides: 44, steps: 7 }), leather);
      k.add(block(.085, .085, .03, .02), '#f0b93e', { at: [0, .13, .262], kind: 'metal' }).add(block(.045, .045, .036, .01), leather, { at: [0, .13, .264] });
      k.add(block(.19, .17, .1, .035), shade(leather, .12), { at: [.21, .04, .19], turn: [0, .8, 0] }).add(block(.2, .06, .115, .025), leather, { at: [.21, .115, .192], turn: [0, .8, 0] });
      for (const [i, color] of ['#d8392e', '#2b2f38', '#2f8f7f'].entries()) {
        const x = .165 + i * .045, z = .235 - i * .035;
        k.add(limb([[x, .08, z], [x + .01, .25, z + .01]], [.012, .011], { sides: 6, rings: 3 }), '#d99a4e').add(limb([[x + .01, .25, z + .01], [x + .012, .32, z + .012]], [.02, .005], { sides: 7, rings: 5 }), color);
      }
    },
    arm: c => sleeve(c, { map: cloth('linen2', 128, 128, (g, w, h) => { g.fillStyle = '#fbf3e1'; g.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 16) { g.fillStyle = '#eadbbb'; g.fillRect(i, 0, 3, h); } }, [3, 1]), color: '#fbf3e1', r: .118, bare: 1, trims: [[0, 0, '#fffaf0']] }),
    leg: c => trouser(c, { map: denim('#46587f', [2, 1]), r: .13, shoe: '#a4602f', toe: '#b97640', style: 'boot', cuff: '#7d92bd' }),
    prop() {
      const k = new Clay();
      k.add(limb([[0, -.75, 0], [0, -.4, 0], [0, .1, 0], [0, .85, 0]], [.034, .046, .038, .05], { sides: 12, rings: 16 }), '#c98a4a', { kind: 'gloss' });
      for (const y of [-.12, -.16, -.2, -.24, -.28]) k.add(hoop(.045, .012), '#e8564a', { at: [0, y, 0], turn: [PI / 2, 0, 0] });
      k.add(hoop(.05, .014), '#8a5228', { at: [0, -.82, 0] });
      k.add(block(.42, .2, .14, .04), '#e0b04a', { at: [0, .95, 0], kind: 'metal' });
      for (const x of [-.15, -.05, .05, .15]) k.add(blob(.016), '#8a6a1c', { at: [x, .95, .072], kind: 'metal' });
      // 猪鬃一根根，下半截浸满朱漆
      for (let i = 0; i < 9; i++) for (const z of [-.035, .035]) {
        const x = (i - 4) * .046;
        k.add(limb([[x, 1.03, z], [x * 1.08, 1.2, z * 1.3], [x * 1.0, 1.42 - abs(i - 4) * .022, z * .8]], [.036, .042, .012], { sides: 7, rings: 8 }), '#4a2c1c', { kind: 'hair' });
      }
      k.add(turned([[.235, 1.17], [.25, 1.24], [.24, 1.34], [.19, 1.46], [.09, 1.52], [.001, 1.525]], { squash: .42, folds: 11, depth: .035, sides: 66, steps: 16 }), '#e2382d', { kind: 'gloss' });
      for (const [x, y] of [[.15, 1.08], [-.09, 1.12]]) k.add(limb([[x, 1.24, .085], [x, y + .05, .09], [x, y, .09]], [.024, .02, .032], { sides: 9, rings: 7 }), '#e2382d', { kind: 'gloss' });
      return k.done();
    }
  },
  // 大伟，摆渡依伯
  {
    tall: 1.03, legs: .45, shoulder: [.355, .58], hold: 'oar',
    look: { skin: '#d8935f', size: .88, gap: 92, iris: '#5d3418', ink: '#23120c', brow: '', old: true, fold: '#a9683d', lip: '#9a4a38', mouth: 84, blush: '#d2502e58', veil: '#7a3a2066' },
    head(k, c) {
      const hair = '#aaa298', white = '#ded8cc', deep = '#8f877d';
      skull(k, c.skin, { nose: 1.4, noseColor: '#cb8150' });
      k.add(scalp(a => 1.24 + .92 * step(.7, 2.1, abs(a)), { shape: headShape, thick: .075, grooves: 50, depth: .018, crown: -.5 }), hair, { kind: 'hair' });
      // 往后梳的短发，前面翘起一排
      for (let i = 0; i < 8; i++) {
        const a = (i - 3.5) * .24, low = .6 + abs(i - 3.5) * .02;
        lock(k, i % 2 ? hair : shade(hair, .14), [[a * 1.1, low, .93], [a, low + .1, 1.06], [a * .8, 1.06, 1.12], [a * .5, 1.36, 1.1]], [.05, .13, .13, .04], { flat: .42 });
      }
      brows(k, white, { wide: .06, el: .12, tilt: .02, long: .18 });
      // 络腮胡连着鬓角，下巴最长
      beard(k, hair, { from: -1.42, to: 1.42, count: 13, top: a => -.3 + .34 * step(.7, 1.4, abs(a)), drop: a => .34 * cos(a * .95) + .12, wide: .13, out: 1.02 });
      beard(k, white, { from: -.62, to: .62, count: 6, top: () => -.5, drop: a => .46 * cos(a * 1.4) + .1, wide: .125, out: 1.1 });
      moustache(k, white, { long: .44, droop: .12, wide: .095 });
      // 斗笠背在身后：竹篾编纹、滚边、尖顶
      const weaveHat = cloth('hat', 1024, 512, (g, w, h) => {
        g.fillStyle = '#e2b566';
        g.fillRect(0, 0, w, h);
        for (let y = 0; y < 16; y++) for (let x = 0; x < 64; x++) {
          g.fillStyle = (x + y) % 2 ? '#edc57c' : '#cf9c4c';
          g.fillRect(x * w / 64 + 1, y * h / 16 + 1, w / 64 - 2, h / 16 - 2);
        }
        g.fillStyle = 'rgba(122,72,20,.5)';
        for (const y of [.2, .45, .7]) g.fillRect(0, h * y, w, 6);
        g.fillStyle = '#8f5a26';
        g.fillRect(0, h - 26, w, 26);
      });
      const at = [0, .06, -1.0], lean = [-1.05, 0, 0], onHat = (r, y) => ({ at: [at[0], at[1] + cos(lean[0]) * y, at[2] + sin(lean[0]) * y], turn: [PI / 2 + lean[0], 0, 0] });
      const cone = [[1.36, -.05], [1.32, -.01], [1.0, .13], [.62, .31], [.28, .5], [.1, .62], [.001, .66]];
      k.print(turned(cone, { sides: 60, steps: 20, cloth: true }), weaveHat, { at, turn: lean });
      k.add(turned(cone.map(([r, y]) => [r * .97, y - .035]), { sides: 40, steps: 10 }), '#b98544', { at, turn: lean });
      k.add(hoop(1.345, .034, PI * 2, 60), '#8f5a26', onHat(1.3, -.03));
      k.add(blob(.075, .07, .075), '#e8483f', { at: onHat(0, .68).at });
      for (const s of [-1, 1]) k.add(limb([[s * .6, .3, -.86], [s * 1.0, -.2, -.42], [s * 1.02, -.62, .1], [s * .5, -1.08, .55], [s * .04, -1.2, .7]], [.022, .022, .022, .022, .022], { sides: 7, rings: 20 }), '#d8392e');
    },
    body(k, c) {
      const navy = '#2c4577', rope = '#d9b878';
      neck(k, c, .135);
      const shirt = [[.3, .01], [.31, .1], [.325, .22], [.355, .38], [.365, .49], [.33, .6], [.23, .69], [.13, .735]];
      k.print(turned(shirt, { squash: .8, sides: 44, cloth: true }), cloth('tee', 256, 256, (g, w, h) => {
        g.fillStyle = '#fbf3e1';
        g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 43) { g.fillStyle = '#c9d6ea'; g.fillRect(0, y, w, 15); }
      }, [1, 1]));
      // 红褂子敞怀：补丁、明线、滚边
      const coat = cloth('coat' + c.main, 1024, 512, (g, w, h) => {
        g.fillStyle = c.main;
        g.fillRect(0, 0, w, h);
        g.lineWidth = 2;
        for (let i = 0; i < w; i += 9) { g.strokeStyle = i % 2 ? shade(c.main, .1) : shade(c.main, -.1); g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); }
        g.fillStyle = shade(c.main, -.35);
        g.fillRect(0, h - 26, w, 26);
        g.strokeStyle = '#ffd9a8';
        g.lineWidth = 4;
        g.setLineDash([14, 10]);
        g.beginPath(); g.moveTo(0, h - 38); g.lineTo(w, h - 38); g.stroke();
        for (const [x, y] of [[250, 300], [820, 210]]) { g.fillStyle = shade(c.main, -.25); g.fillRect(x, y, 84, 78); g.strokeRect(x + 5, y + 5, 74, 68); }
      });
      const open = turned([[.36, -.13], [.352, 0], [.352, .14], [.37, .3], [.392, .46], [.355, .6], [.25, .7], [.15, .75]], { squash: .84, sides: 60, cloth: true, steps: 22 });
      // 前襟中间让开：往两边推
      bend(open, p => { if (p.z > 0) { const near = 1 - min(1, abs(p.x) / .15); p.z -= near * .2; } return p; });
      k.print(open, coat, { at: [0, 0, -.01] });
      for (const s of [-1, 1]) k.add(limb([[s * .12, .745, .02], [s * .15, .64, .2], [s * .165, .46, .285], [s * .165, .2, .27], [s * .175, -.12, .265]], [.026, .03, .03, .03, .03], { flat: .45, up: [0, .2, 1], sides: 9, rings: 20 }), shade(c.main, -.35));
      // 靛蓝腰带、麻绳、小酒葫芦
      k.add(turned([[.315, .02], [.345, .04], [.35, .11], [.34, .17], [.315, .185]], { squash: .82, sides: 48, steps: 10, folds: 9, depth: .018 }), navy);
      for (const y of [.075, .125]) k.add(hoop(.348, .012, PI * 2, 48), rope, { at: [0, y, 0], turn: [PI / 2, 0, 0], size: [1, .83, 1] });
      k.add(blob(.055, .05, .04), navy, { at: [-.13, .1, .29] });
      ribbon(k, navy, [[-.13, .09, .3], [-.17, -.05, .34], [-.15, -.2, .34]], .05).add(limb([[-.13, .09, .3], [-.08, -.03, .345], [-.075, -.15, .345]], [.045, .045, .035], { flat: .18, sides: 9 }), shade(navy, .15));
      k.add(blob(.075, .08, .075), '#c98a3a', { at: [.27, -.06, .24], kind: 'gloss' }).add(blob(.047, .05, .047), '#d69a4a', { at: [.27, .045, .24], kind: 'gloss' }).add(blob(.017, .024, .017), '#7a4a22', { at: [.27, .1, .24] }).add(hoop(.03, .01), '#d8392e', { at: [.27, .005, .24], turn: [PI / 2, 0, 0] });
      // 贝壳项链
      k.add(limb([[-.15, .75, .03], [-.09, .63, .2], [0, .565, .255], [.09, .63, .2], [.15, .75, .03]], [.009, .009, .009, .009, .009], { sides: 5, rings: 16 }), '#6b4326');
      for (const [x, y, z] of [[-.055, .592, .243], [0, .56, .265], [.055, .592, .243]]) k.add(blob(.022, .03, .014, null, 10), x ? '#fff3dc' : '#ffd9c0', { at: [x, y - .015, z], kind: 'gloss' });
    },
    arm: c => sleeve(c, { map: denim(c.main, [2, 1]), color: c.main, r: .128, bare: 2 }),
    leg: c => trouser(c, { map: denim('#3a5288', [2, 1]), r: .15, bare: true, shoe: '#d9b06a', toe: '#7a4a22', style: 'sandal', cuff: '#5f79ae' }),
    prop() {
      const k = new Clay();
      k.add(limb([[0, -.9, 0], [0, .3, 0], [0, 1.2, 0]], [.042, .046, .04], { sides: 12, rings: 8 }), '#b5763f', { kind: 'gloss' });
      k.add(limb([[-.15, 1.235, 0], [0, 1.25, 0], [.15, 1.235, 0]], [.04, .046, .04], { sides: 10, rings: 6 }), '#8a5228', { kind: 'gloss' });
      k.add(limb([[0, -.6, 0], [0, -.82, 0], [0, -1.1, 0], [0, -1.32, 0]], [.05, .13, .155, .13], { flat: .24, sides: 16, rings: 18 }), '#d09a58', { kind: 'gloss' });
      k.add(limb([[0, -1.18, 0], [0, -1.34, 0]], [.152, .13], { flat: .28, sides: 16 }), '#d8392e', { kind: 'gloss' }).add(limb([[0, -1.1, 0], [0, -1.13, 0]], [.153, .153], { flat: .27, sides: 16, rings: 2 }), '#fffaf0');
      for (let i = 0; i < 6; i++) k.add(hoop(.05, .013), i % 2 ? '#fff3dc' : '#e6cfa0', { at: [0, -.1 + i * .026, 0], turn: [PI / 2, 0, 0] });
      return k.done();
    }
  },
  // 送财依伯
  {
    tall: .93, legs: .36, shoulder: [.35, .56], hold: 'ingot',
    look: { skin: '#ffd8bd', size: .72, gap: 88, iris: '#6b4022', brow: '', old: true, fold: '#d9987a', mouth: 84, blush: '#ff5f4f88', lip: '#c4574c' },
    colors: { main: '#d9332a' },
    head(k, c) {
      const gold = '#ffc43a', white = '#e6e0d5', black = '#23263a';
      skull(k, c.skin, { nose: 1.6, noseColor: '#ffb894' });
      k.add(scalp(a => 1.3 + .95 * step(.7, 2, abs(a)), { shape: headShape, thick: .05, grooves: 56, depth: .012 }), white, { kind: 'hair' });
      brows(k, '#f7f3ea', { wide: .056, el: .1, tilt: -.04, long: .18 });
      // 财神纱帽：黑身金边，两翅镂花，正面如意
      k.print(turned([[1.03, .36], [1.06, .5], [1.04, .82], [.95, 1.02], [.001, 1.09]], { sides: 60, steps: 18, cloth: true }), brocade(black, [7, 1]), { at: [0, 0, -.05] });
      k.add(blob(.62, .46, .4), black, { at: [0, 1.16, -.36] }).add(limb([[-.62, 1.08, -.2], [0, 1.13, .1], [.62, 1.08, -.2]], [.04, .05, .04], { sides: 8 }), gold, { kind: 'metal' });
      k.add(turned([[1.03, .29], [1.085, .32], [1.09, .42], [1.04, .46]], { sides: 60, steps: 9 }), c.main, { at: [0, 0, -.05] });
      for (const y of [.31, .44]) k.add(hoop(1.085, .015, PI * 2, 60), gold, { at: [0, y, -.05], turn: [PI / 2, 0, 0], kind: 'metal' });
      for (const [x, y, r] of [[0, .6, .13], [-.13, .52, .085], [.13, .52, .085], [0, .43, .075]]) k.add(blob(r, r, .05), gold, { at: [x, y, 1.0 - abs(x) * .3], turn: [-.12, 0, 0], kind: 'metal' });
      k.add(blob(.065, .065, .04), '#74d6a4', { at: [0, .6, 1.04], kind: 'gloss' });
      for (const s of [-1, 1]) {
        k.add(limb([[s * .85, .66, -.42], [s * 1.2, .75, -.5], [s * 1.62, .7, -.5], [s * 1.86, .66, -.48]], [.045, .13, .16, .12], { flat: .18, up: [0, .1, 1], rings: 16 }), black).add(hoop(.09, .014), gold, { at: [s * 1.6, .7, -.46], kind: 'metal' });
        k.add(limb([[s * .85, .66, -.4], [s * 1.2, .75, -.475], [s * 1.62, .7, -.47]], [.014, .014, .014], { sides: 6 }), gold, { kind: 'metal' });
      }
      moustache(k, '#f7f3ea', { long: .5, droop: .17, wide: .09 });
      beard(k, white, { from: -1.05, to: 1.05, count: 11, top: a => -.42 + .22 * step(.6, 1.1, abs(a)), drop: a => .82 * cos(a * 1.1) + .12, wide: .125, out: 1.03, tip: .02 });
    },
    body(k, c) {
      const gold = '#ffc43a';
      neck(k, c);
      k.print(turned([[.34, 0], [.39, .08], [.42, .2], [.405, .34], [.345, .5], [.28, .61], [.2, .7], [.12, .73]], { squash: .92, sides: 48, cloth: true }), brocade(c.main, [5, 3]));
      k.add(turned([[.14, .66], [.215, .68], [.23, .72], [.18, .77], [.13, .78]], { steps: 9, sides: 30 }), gold, { kind: 'metal' });
      // 胸前一块福字补子
      k.print(bend(new T.PlaneGeometry(.3, .27, 8, 8), p => { p.z = -.42 * p.x * p.x; return p; }), cloth('fu', 256, 256, (g, w, h) => {
        g.fillStyle = gold; g.fillRect(0, 0, w, h);
        g.fillStyle = '#8c1a16'; g.fillRect(14, 14, w - 28, h - 28);
        g.strokeStyle = gold; g.lineWidth = 6; g.strokeRect(28, 28, w - 56, h - 56);
        g.fillStyle = gold; g.font = '900 160px "STKaiti","KaiTi","Microsoft YaHei",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', w / 2, h / 2 + 8);
      }), { at: [0, .4, .378], turn: [-.2, 0, 0] });
      k.add(turned([[.4, .03], [.44, .05], [.442, .14], [.41, .16]], { squash: .93, sides: 48, steps: 8 }), '#23263a');
      for (let i = -2; i <= 2; i++) k.add(block(.085, .08, .035, .018), i ? '#74d6a4' : gold, { at: [sin(i * .3) * .435, .095, cos(i * .3) * .412], turn: [0, i * .3, 0], kind: i ? 'gloss' : 'metal' });
    },
    skirt(k, c) {
      const gold = '#ffc43a', robe = cloth('luck', 1024, 512, (g, w, h) => {
        g.fillStyle = c.main; g.fillRect(0, 0, w, h);
        for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) {
          const cx = (x + (y % 2) / 2 + .25) * w / 9, cy = 60 + y * 120;
          g.strokeStyle = '#f07a4a'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 32, 0, 7); g.stroke(); g.strokeRect(cx - 11, cy - 11, 22, 22);
        }
        g.fillStyle = '#8c1a16'; g.fillRect(0, h - 90, w, 90);
        for (let row = 0; row < 3; row++) for (let i = -1; i < 24; i++) { g.strokeStyle = [gold, '#ff9d5c', '#ffe6a8'][row]; g.lineWidth = 6; g.beginPath(); g.arc((i + row / 2) * w / 22, h - 26 - row * 20 + 14, 20, PI, PI * 2); g.stroke(); }
        g.fillStyle = gold; g.fillRect(0, h - 97, w, 8); g.fillRect(0, h - 10, w, 10);
      });
      k.print(turned([[.48, -.6], [.475, -.52], [.45, -.32], [.42, -.08], [.38, .06]], { squash: .92, folds: 10, depth: .022, sides: 70, steps: 16, cloth: true }), robe);
      k.add(disc(.46, .004, 40), shade(c.main, -.6), { at: [0, -.565, 0], size: [1, 1, .92] });
    },
    arm: c => sleeve(c, { map: brocade(c.main, [2, 2]), color: c.main, r: .128, wide: .2, trims: [[-.275, .026, '#ffc43a', 'metal'], [-.235, .01, '#8c1a16']], crease: 5 }),
    leg: c => trouser(c, { color: '#fff3dc', r: .12, shoe: '#23263a', toe: '#3a3f5c' }),
    prop() {
      const k = new Clay();
      k.add(blob(.29, .11, .17, p => { p.y += abs(p.x) ** 2.4 * 1.25 - .1; p.z *= 1 - abs(p.x) * .3; }, 30), '#ffc43a', { kind: 'metal' });
      k.add(blob(.15, .13, .125), '#ffd76a', { at: [0, .07, 0], kind: 'metal' });
      k.add(hoop(.155, .012, PI * 2, 30), '#e09a1c', { at: [0, .045, 0], turn: [PI / 2, 0, 0], kind: 'metal' });
      return k.done();
    }
  },
  // 讨债先生
  {
    tall: 1.02, legs: .5, shoulder: [.275, .59], hold: 'abacus',
    look: { skin: '#f2d2ba', size: .74, gap: 88, iris: '#4a3a48', brow: '#20202c', browWide: 9, tilt: 12, fold: '#c4937a', mouth: 86, blush: '#c06a7a30', smirk: -9, lip: '#8b3f42' },
    colors: { main: '#474566' },
    head(k, c) {
      const hair = '#22212c', gold = '#e0ad3c';
      skull(k, c.skin, { nose: 1.1 });
      k.add(scalp(a => 1.12 + .98 * step(.8, 2.2, abs(a)) + .16 * exp(-((a / .16) ** 2)), { shape: headShape, thick: .085, grooves: 70, depth: .009, crown: -.1 }), hair, { kind: 'hair' });
      // 油头：左右各一大片往后梳
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lock(k, i % 2 ? hair : shade(hair, .08), [[s * (.08 + i * .17), .58 - i * .05, 1.02], [s * (.12 + i * .22), .86 - i * .05, 1.12], [s * (.2 + i * .3), 1.2 - i * .08, 1.1], [s * (.9 + i * .3), 1.24 - i * .1, 1.07]], [.03, .13, .13, .04], { flat: .34 });
      // 翘胡子
      for (const s of [-1, 1]) for (const q of [0, 1]) k.add(limb([[s * .02, -.36 - q * .03, .97], [s * .17, -.4 - q * .015, .95], [s * .38, -.42, .87], [s * .5, -.35 + q * .02, .81], [s * .48, -.27 + q * .03, .85]], [.035, .042, .026, .015, .006], { flat: .7, sides: 9, rings: 16 }), hair, { kind: 'hair' });
      // 单片眼镜和细链
      k.add(hoop(.225, .018, PI * 2, 34), gold, { at: [.345, -.135, .955], turn: [0, .34, 0], kind: 'metal' });
      k.add(limb([[.55, -.2, .86], [.72, -.42, .82], [.78, -.8, .6], [.6, -1.15, .5]], [.009, .009, .009, .009], { sides: 5, rings: 16 }), gold, { kind: 'metal' });
    },
    body(k, c) {
      const gold = '#e0ad3c', dark = shade(c.main, -.35);
      neck(k, c, .105);
      const shape = [[.26, -.04], [.262, .05], [.245, .18], [.262, .32], [.292, .46], [.272, .59], [.19, .69], [.11, .735]];
      const pin = cloth('pin' + c.main, 256, 256, (g, w, h) => { g.fillStyle = c.main; g.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 32) { g.fillStyle = '#8f8cb8'; g.fillRect(i, 0, 3, h); } }, [5, 1]);
      k.print(turned(shape, { squash: .8, sides: 44, cloth: true, steps: 22 }), pin);
      // 白衬衫、酒红马甲、领带、翻领
      k.add(limb([[0, .68, .1], [0, .56, .208], [0, .4, .222]], [.09, .095, .03], { flat: .22 }), '#fffaf5');
      k.add(limb([[0, .4, .215], [0, .28, .205], [0, .1, .2]], [.05, .06, .035], { flat: .22 }), '#8c2f42');
      k.add(limb([[0, .635, .175], [0, .6, .2]], [.028, .024], { sides: 8, rings: 3 }), '#c9384a').add(limb([[0, .59, .21], [0, .48, .24], [0, .36, .235]], [.02, .036, .02], { flat: .45 }), '#c9384a').add(blob(.012), gold, { at: [0, .5, .255], kind: 'metal' });
      for (const s of [-1, 1]) {
        k.add(limb([[s * .1, .745, .0], [s * .135, .66, .14], [s * .125, .52, .215], [s * .03, .33, .222]], [.035, .055, .055, .012], { flat: .3, up: [s * .2, .2, 1], rings: 16 }), dark);
        k.add(limb([[s * .06, .72, .09], [s * .075, .665, .15]], [.032, .012], { flat: .35, sides: 8, rings: 5 }), '#fffaf5');
        k.add(block(.1, .018, .02, .006), dark, { at: [s * .16, .1, .19], turn: [0, s * .45, 0] });
      }
      for (const y of [.24, .14]) k.add(blob(.018), gold, { at: [.045, y, .215], kind: 'metal' });
      for (const [x, y] of [[-.02, .02], [.02, .035], [0, -.01]]) k.add(blob(.026, .034, .012), '#c9384a', { at: [.17 + x, .5 + y, .205] });
    },
    arm: c => sleeve(c, { map: cloth('pin' + c.main, 1, 1), color: c.main, r: .108, wide: .118, trims: [[-.285, .016, '#fffaf5'], [-.255, .008, shade(c.main, -.35)]], crease: 4 }),
    leg: c => trouser(c, { map: denim('#35334f', [2, 1]), r: .115, shoe: '#1b1a22', toe: '#fffaf5', soleColor: '#0f0f15' }),
    prop() {
      const k = new Clay(), wood = '#6b3a24';
      for (const [x, y, w, h] of [[0, .2, .62, .05], [0, -.2, .62, .05], [-.29, 0, .05, .42], [.29, 0, .05, .42], [0, .07, .56, .025]]) k.add(block(w, h, .055, .012), wood, { at: [x, y, 0], kind: 'gloss' });
      for (const x of [-.29, .29]) for (const y of [-.2, .2]) k.add(block(.075, .075, .065, .012), '#e0ad3c', { at: [x, y, 0], kind: 'metal' });
      for (let i = 0; i < 7; i++) {
        const x = -.22 + i * .073;
        k.add(limb([[x, -.18, 0], [x, .18, 0]], [.006, .006], { sides: 5, rings: 1 }), '#d9b878');
        for (const y of [-.155, -.12, -.085, i % 3 ? -.05 : .035, i % 2 ? .15 : .105]) k.add(blob(.033, .018, .033, null, 10), i % 2 ? '#c9384a' : '#2b1a16', { at: [x, y, 0], kind: 'gloss' });
      }
      return k.done();
    }
  },
  // 包工头
  {
    tall: .98, legs: .4, shoulder: [.36, .58], hold: 'hammer',
    look: { skin: '#e6a873', size: .78, gap: 90, iris: '#5d3418', brow: '#4a2c1c', browWide: 13, tilt: 5, fold: '#b9764a', mouth: 86, blush: '#e0603c60', lip: '#9a4a38' },
    colors: { main: '#f5802e' },
    head(k, c) {
      const hair = '#4a2c1c', shell = '#ffc926';
      skull(k, c.skin, { nose: 1.5, noseColor: '#d99560' });
      k.add(scalp(a => 1.25 + .95 * step(.7, 2, abs(a)), { shape: headShape, thick: .045, grooves: 50, depth: .014 }), hair, { kind: 'hair' });
      // 安全帽：三道棱、帽檐、护额、贴纸
      k.add(turned([[1.06, .32], [1.08, .42], [1.05, .68], [.88, .97], [.5, 1.16], [.001, 1.22]], { sides: 60, steps: 22 }), shell, { at: [0, 0, -.05], kind: 'gloss' });
      k.add(turned([[1.05, .29], [1.15, .285], [1.17, .31], [1.08, .36]], { sides: 60, steps: 9 }), shade(shell, -.12), { at: [0, 0, -.05], kind: 'gloss' });
      k.add(blob(.72, .035, .34, null, 30), shade(shell, -.08), { at: [0, .325, .95], kind: 'gloss' });
      for (const x of [-.3, 0, .3]) k.add(limb([[x * 1.05, .74, 1.0 - abs(x) * .22], [x, 1.02, .72 - abs(x) * .1], [x * .95, 1.215 - abs(x) * .2, .1], [x * .95, 1.17 - abs(x) * .2, -.45], [x * 1.05, .74, -1.06 + abs(x) * .2]], [.05, .065, .07, .065, .05], { flat: .7, up: [0, 1, 0], rings: 24 }), '#ffd95a', { kind: 'gloss' });
      k.add(disc(.13, .02, 26), '#fffaf0', { at: [.0, .56, 1.035], turn: [PI / 2 - .12, 0, 0] }).add(disc(.1, .024, 26), '#2f7bd0', { at: [0, .56, 1.04], turn: [PI / 2 - .12, 0, 0] });
      for (const s of [-1, 1]) k.add(limb([[s * 1.03, .32, -.05], [s * 1.0, -.3, .12], [s * .62, -.86, .42], [0, -1.0, .58]], [.022, .022, .022, .022], { flat: .5, sides: 7, rings: 18 }), '#3c414d');
      moustache(k, hair, { long: .42, droop: .1, wide: .115 });
    },
    body(k, c) {
      const lime = '#eef27a';
      neck(k, c, .135);
      k.print(turned([[.35, 0], [.38, .08], [.395, .2], [.385, .36], [.355, .5], [.31, .61], [.22, .7], [.13, .735]], { squash: .86, sides: 48, cloth: true }), cloth('plaid', 256, 256, (g, w, h) => {
        g.fillStyle = '#4d79b8'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < w; i += 64) { g.fillStyle = '#ffffff40'; g.fillRect(i, 0, 14, h); g.fillRect(0, i, w, 14); g.fillStyle = '#1f3d6e60'; g.fillRect(i + 32, 0, 18, h); g.fillRect(0, i + 32, w, 18); }
      }, [5, 3]));
      // 反光背心
      const vest = turned([[.41, -.06], [.418, .06], [.425, .2], [.41, .38], [.375, .53], [.3, .65], [.2, .73]], { squash: .87, sides: 60, cloth: true, steps: 22 });
      bend(vest, p => { if (p.z > 0) p.z -= .12 * (1 - min(1, abs(p.x) / .075)); return p; });
      k.print(vest, cloth('hivis' + c.main, 1024, 512, (g, w, h) => {
        g.fillStyle = c.main; g.fillRect(0, 0, w, h);
        g.strokeStyle = shade(c.main, -.1); g.lineWidth = 2;
        for (let i = 0; i < w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); }
        for (const y of [250, 372]) { g.fillStyle = lime; g.fillRect(0, y - 10, w, 62); g.fillStyle = '#e8ecf2'; g.fillRect(0, y + 4, w, 34); }
        g.fillStyle = shade(c.main, -.35); g.fillRect(0, h - 18, w, 18);
      }));
      for (const s of [-1, 1]) k.add(limb([[s * .1, .75, .06], [s * .095, .62, .25], [s * .08, .4, .35], [s * .08, .1, .36], [s * .085, -.06, .35]], [.014, .014, .014, .014, .014], { sides: 7, rings: 18 }), shade(c.main, -.35));
      k.add(turned([[.36, -.03], [.385, -.015], [.385, .045], [.36, .06]], { squash: .87, sides: 40, steps: 7 }), '#8f5428').add(block(.09, .075, .03, .02), '#e0ad3c', { at: [0, .015, .335], kind: 'metal' });
      k.add(block(.15, .15, .1, .03), '#a4602f', { at: [-.27, -.06, .21], turn: [0, -.85, 0] }).add(limb([[-.27, -.02, .23], [-.27, .12, .24]], [.02, .02], { sides: 7, rings: 3 }), '#d8392e');
      k.add(blob(.05, .05, .03), '#ffd34d', { at: [.27, -.05, .24], turn: [0, .8, 0], kind: 'gloss' });
      k.add(block(.1, .12, .012, .008), '#fffaf0', { at: [.19, .42, .325], turn: [-.12, .5, 0] });
    },
    arm: c => sleeve(c, { map: cloth('plaid', 1, 1), color: '#4d79b8', r: .13, bare: 1, trims: [[0, 0, '#6b93cc']] }),
    leg: c => trouser(c, { map: denim('#6b5a48', [2, 1]), r: .145, shoe: '#c98a3a', toe: '#e0a552', style: 'boot', soleColor: '#3a2a22', cuff: '#8a765f' }),
    prop() {
      const k = new Clay();
      k.add(limb([[0, -.34, 0], [0, -.1, 0], [0, .5, 0]], [.046, .036, .032], { sides: 10, rings: 10 }), '#c98a4a', { kind: 'gloss' });
      k.add(limb([[0, -.34, 0], [0, -.14, 0]], [.052, .046], { sides: 10, rings: 5 }), '#d8392e');
      k.add(limb([[0, .54, -.05], [0, .54, .2]], [.065, .075], { sides: 14, rings: 4 }), '#9aa5b5', { kind: 'metal' }).add(limb([[0, .54, -.05], [0, .55, -.17], [0, .46, -.28]], [.055, .04, .012], { flat: .6, sides: 10 }), '#9aa5b5', { kind: 'metal' });
      return k.done();
    }
  },
  // 扒手
  {
    tall: .95, legs: .45, shoulder: [.265, .58], hold: 'sack',
    look: { skin: '#f3cba6', size: .74, gap: 88, iris: '#3f5a3a', brow: '#2c2a36', browWide: 8, tilt: 11, fold: '#c48f6c', mouth: 62, blush: '#c06a5a38', smirk: -8, lip: '#8b3f3a', veil: '#5a3a4a60',
      under(g) { // 眼罩：带缝线的黑布
        g.save();
        g.translate(0, -4);
        g.scale(1, 1.12);
        g.fillStyle = '#262a40';
        g.beginPath();
        g.moveTo(-215, -34);
        g.bezierCurveTo(-110, -62, -40, -50, 0, -30);
        g.bezierCurveTo(40, -50, 110, -62, 215, -34);
        g.bezierCurveTo(190, 44, 120, 56, 74, 50);
        g.bezierCurveTo(34, 46, 16, 32, 0, 22);
        g.bezierCurveTo(-16, 32, -34, 46, -74, 50);
        g.bezierCurveTo(-120, 56, -190, 44, -215, -34);
        g.fill();
        g.setLineDash([9, 7]);
        g.strokeStyle = '#5b648c';
        g.lineWidth = 2.5;
        g.stroke();
        g.setLineDash([]);
        g.restore();
        for (const s of [-1, 1]) { g.fillStyle = '#fffaf2'; g.beginPath(); g.ellipse(s * 88, 0, 35, 41, 0, 0, 7); g.fill(); }
      } },
    colors: { main: '#3f4a6a' },
    head(k, c) {
      const hair = '#2c2a36';
      skull(k, c.skin, { nose: 1.05 });
      k.add(scalp(a => 1.2 + 1 * step(.7, 2, abs(a)), { shape: headShape, thick: .05, grooves: 44, depth: .018 }), hair, { kind: 'hair' });
      for (const [a, b, low] of [[-.4, -.55, .42], [-.15, -.3, .47], [.12, .3, .44]]) lock(k, hair, [[a, .85, 1.04], [(a + b) / 2, .66, 1.1], [b, low, 1.05]], [.09, .09, .014], { flat: .4 });
      // 毛线帽：竖罗纹、翻边、补丁、绒球
      k.add(turned([[1.05, .38], [1.09, .5], [1.05, .76], [.86, 1.04], [.5, 1.24], [.001, 1.29]], { sides: 110, folds: 36, depth: .022, steps: 20 }), c.main, { at: [0, 0, -.06], fade: shade(c.main, -.2) });
      k.add(turned([[1.06, .3], [1.14, .33], [1.16, .43], [1.13, .53], [1.07, .55]], { sides: 110, folds: 36, depth: .022, steps: 10 }), shade(c.main, .18), { at: [0, 0, -.06] });
      for (let i = 0; i < 40; i++) { const y = 1 - (i + .5) / 20, a = i * 2.4, r = Math.sqrt(1 - y * y); k.add(blob(.055, .055, .055, null, 7), i % 3 ? '#e4e8f2' : '#c3cadb', { at: [cos(a) * r * .14, 1.38 + y * .14, -.06 + sin(a) * r * .14] }); }
      k.add(block(.24, .2, .03, .02), '#c9584a', { at: [.5, .82, .74], turn: [-.5, .6, .15] });
      for (const s of [-1, 1]) k.add(limb([[.5 + s * .06, .76, .8], [.5 - s * .06, .88, .76]], [.01, .01], { sides: 5, rings: 1 }), '#ffe9c4');
    },
    body(k, c) {
      neck(k, c, .105);
      k.print(turned([[.24, .01], [.25, .1], [.255, .22], [.278, .36], [.288, .48], [.265, .59], [.19, .68], [.11, .725]], { squash: .8, sides: 44, cloth: true }), cloth('stripe', 256, 512, (g, w, h) => {
        g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, w, h);
        for (let y = 20; y < h; y += 74) { g.fillStyle = '#2c3350'; g.fillRect(0, y, w, 37); }
        for (let i = 0; i < w; i += 8) { g.fillStyle = 'rgba(20,20,40,.06)'; g.fillRect(i, 0, 3, h); }
      }));
      // 红领巾和吊带
      k.add(turned([[.12, .65], [.175, .665], [.185, .72], [.15, .765], [.115, .775]], { steps: 9, folds: 7, depth: .03, sides: 36 }), '#d8453f');
      k.add(blob(.038), '#c23a34', { at: [.06, .66, .165] });
      for (const [x, y] of [[.02, .5], [.13, .52]]) ribbon(k, '#d8453f', [[.06, .66, .17], [(x + .06) / 2, .58, .225], [x, y, .245]], .05, { flat: .25 });
      for (const s of [-1, 1]) k.add(limb([[s * .13, .04, .175], [s * .135, .3, .198], [s * .13, .54, .19], [s * .12, .69, .03], [s * .13, .5, -.2], [s * .13, .06, -.17]], [.024, .024, .024, .024, .024, .024], { flat: .35, up: [0, .3, 1], sides: 8, rings: 26 }), '#7a5236');
      k.add(turned([[.25, .01], [.268, .02], [.268, .075], [.25, .085]], { squash: .82, sides: 40, steps: 7 }), '#5a3a28').add(block(.07, .06, .025, .012), '#c9d1da', { at: [0, .048, .222], kind: 'metal' });
    },
    arm: c => sleeve(c, { map: cloth('stripe', 1, 1), color: '#fbf6ea', r: .102, wide: .108, trims: [[-.27, .024, '#2c3350']], crease: 4 }),
    leg: c => trouser(c, { map: denim(c.main, [2, 1]), r: .12, shoe: '#d8453f', toe: '#fffaf0', cuff: '#7482ab' }),
    prop() {
      const k = new Clay(), sack = cloth('sack', 512, 512, (g, w, h) => {
        g.fillStyle = '#c99f64'; g.fillRect(0, 0, w, h);
        g.lineWidth = 2;
        for (let i = 0; i < w; i += 10) { g.strokeStyle = 'rgba(94,58,22,.28)'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.strokeStyle = 'rgba(255,236,196,.3)'; g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
        for (const x of [128, 384]) { g.fillStyle = '#7a4a22'; g.beginPath(); g.arc(x, 300, 62, 0, 7); g.fill(); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(x, 300, 52, 0, 7); g.fill(); g.fillStyle = '#7a4a22'; g.fillRect(x - 17, 283, 34, 34); g.fillStyle = '#ffd34d'; g.fillRect(x - 9, 291, 18, 18); }
      });
      k.print(turned([[.001, -.66], [.2, -.64], [.31, -.5], [.32, -.34], [.24, -.16], [.1, -.03], [.075, .01]], { sides: 60, folds: 9, depth: .015, steps: 24, squash: .9, cloth: true }), sack);
      k.print(turned([[.07, .0], [.1, .05], [.17, .12], [.19, .15]], { sides: 54, folds: 9, depth: .16, steps: 10, cloth: true }), sack);
      for (const y of [-.015, .012]) k.add(hoop(.082, .018), '#d8453f', { at: [0, y, 0], turn: [PI / 2, 0, 0] });
      for (const [x, y] of [[.08, .16], [-.05, .17]]) k.add(disc(.06, .018, 18), '#ffd34d', { at: [x, y, .02], turn: [1.1, x * 5, 0], kind: 'metal' });
      return k.done();
    }
  }
];

// ---------- 骨架和动作 ----------
const faceCache = new Map();
function faceOf(who, mood) {
  const key = who + mood + manner.face;
  if (!faceCache.has(key)) faceCache.set(key, canvasTexture(W * 2, H * 2, g => paintFace(g, cast[who].look, mood)));
  return faceCache.get(key);
}
const upperArm = .34, foreArm = .4, thigh = .33;
const down = new T.Vector3(0, -1, 0), spare = new T.Vector3(), aim = new T.Vector3(), pole = new T.Vector3(), turnBy = new T.Quaternion(), euler = new T.Euler();
// 两节胳膊够到 target（躯干坐标）：算出肘弯多少、肩怎么转，肘尖朝外下方。
function reach(arm, target, quaternion) {
  aim.set(...target).sub(arm.shoulder.position);
  const far = Math.min(upperArm + foreArm - .005, Math.max(.12, aim.length()));
  aim.normalize();
  const bend = Math.PI - Math.acos(Math.max(-1, Math.min(1, (upperArm ** 2 + foreArm ** 2 - far * far) / (2 * upperArm * foreArm))));
  spare.set(0, -upperArm - foreArm * Math.cos(bend), foreArm * Math.sin(bend)).normalize();
  quaternion.setFromUnitVectors(spare, aim);
  const elbow = spare.copy(down).applyQuaternion(quaternion).addScaledVector(aim, -spare.dot(aim)).normalize();
  pole.set(arm.side * .8, -1, -.35).addScaledVector(aim, -(arm.side * .8 * aim.x - aim.y - .35 * aim.z)).normalize();
  const angle = Math.atan2(aim.dot(elbow.clone().cross(pole)), elbow.dot(pole));
  quaternion.premultiply(turnBy.setFromAxisAngle(aim, angle));
  return -bend;
}

export class Figure {
  constructor(who, main) {
    const spec = this.spec = cast[who];
    this.who = who;
    const c = { skin: spec.look.skin, main: spec.colors?.main || main };
    const node = this.node = new T.Group();
    this.seat = spec.legs + thigh + .045;
    const hips = this.hips = new T.Group();
    node.add(hips);
    const torso = this.torso = new T.Group();
    hips.add(torso);
    const build = (make, shadows) => {
      const k = new Clay();
      make(k, c);
      return k.done(shadows);
    };
    torso.add(build(spec.body, [headBall]));
    this.skirt = new T.Group();
    if (spec.skirt) this.skirt.add(build(spec.skirt, [[0, .3, 0, .3]]));
    hips.add(this.skirt);
    const head = this.head = new T.Group();
    head.position.y = neckAt;
    const skullNode = new T.Group();
    skullNode.scale.setScalar(headSize);
    skullNode.position.y = skullAt;
    skullNode.add(build(spec.head, [[0, -1.35, 0, .5]]));
    this.face = new T.Mesh(patch, material('skin', { vertexColors: false, side: T.FrontSide, map: faceOf(who, 'calm'), transparent: true, roughness: .46, envMapIntensity: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.face.receiveShadow = true;
    skullNode.add(this.face);
    head.add(skullNode);
    torso.add(head);
    this.arms = [-1, 1].map(side => {
      const shoulder = new T.Group(), elbow = new T.Group();
      const [upper, lower] = spec.arm(c)(side);
      shoulder.position.set(side * spec.shoulder[0], spec.shoulder[1], 0);
      elbow.position.y = -upperArm;
      shoulder.add(upper, elbow);
      elbow.add(lower);
      torso.add(shoulder);
      return { shoulder, elbow, side };
    });
    this.legs = [-1, 1].map(side => {
      const hip = new T.Group(), knee = new T.Group();
      const [upper, lower] = spec.leg(c)(side);
      hip.position.set(side * (spec.stance || .13), 0, 0);
      knee.position.y = -thigh;
      hip.add(upper, knee);
      knee.add(lower);
      hips.add(hip);
      return { hip, knee, side };
    });
    this.prop = spec.prop();
    this.arms[0].elbow.add(this.prop);
    this.size = spec.tall;
    this.now = {};
    this.mood = 'calm';
    this.update({ t: 0 });
  }

  show(mood) {
    if (this.mood === mood) return;
    this.mood = mood;
    this.face.material.map = faceOf(this.who, mood);
  }

  // 往目标姿势靠，动作之间不跳。
  glide(name, value, speed) {
    const old = this.now[name];
    return this.now[name] = old === undefined ? value : old + (value - old) * speed;
  }

  // t 时间；step 走到第几步（一周期两步）；move 0 站着到 1 在走；ride 骑什么；mood 心情；talk 在说话
  // gaze 是抬头的角度，俯视的棋盘上抬一点才看得见脸
  // grips 是车把两头的节点，给了就真的伸手去握
  update({ t, step = 0, move = 0, ride = 'foot', mood = '', talk = false, speed = 1, grips = null, gaze = 0 }) {
    const { arms, legs, torso, head, hips, skirt, who } = this, { sin, cos, abs, max, PI } = Math;
    const phase = step * PI * 2, still = 1 - move, foot = ride === 'foot', time = t + who * 1.7;
    const happy = mood === 'happy', sad = mood === 'sad', shock = mood === 'shock';
    // 表情：眨眼每三四秒一次
    const beat = time % 3.7;
    this.show(happy ? 'happy' : sad ? 'sad' : shock ? 'shock' : talk && sin(t * 16) > -.2 ? 'talk' : beat < .12 ? 'blink' : 'calm');

    const g = (name, value, k = .22) => this.glide(name, value, Math.min(1, k * speed));
    const breath = sin(time * 2.1);
    let lift = 0, squash = 1;
    const pose = { lean: 0, sway: 0, twist: 0, nod: 0, tilt: 0, look: 0 };
    // 胳膊：[肩前后, 肩内外, 肘]；自己的右手在前
    const right = [0, .16, -.2], left = [0, .16, -.2], hipX = [0, 0], knee = [0, 0];

    if (foot) {
      const swing = sin(phase) * move;
      const reachOut = this.spec.skirt ? .58 : .85;
      hipX[0] = -swing * reachOut;
      hipX[1] = swing * reachOut;
      knee[0] = max(0, -cos(phase)) * move * 1.05;
      knee[1] = max(0, cos(phase)) * move * 1.05;
      left[0] = -swing * .8;
      left[2] = -.25 - move * .45;
      lift = abs(sin(phase)) * move * .1;
      pose.lean = move * .1;
      pose.sway = sin(phase) * move * .07;
      pose.twist = sin(phase) * move * .14;
      pose.nod = -move * .06;
      // 站着时呼吸、偶尔左右看看
      const idle = mood ? 0 : still * max(0, sin(time * .55)) ** 3;
      pose.look = still * sin(time * .45) * .35 * (idle > .05 ? 1 : .4);
      pose.tilt = still * sin(time * .9) * .05;
      squash = 1 + breath * .012 * still;
      // 各人拿东西的样子
      if (who === 0) right.grab = [-.6, .4, .16];
      else if (who === 1) { right[0] = -.55 - idle * .25; right[1] = -.05; right[2] = -1.25 - idle * .4; pose.nod += idle * -.12; left[0] = left[0] * .6 + still * .5; left[2] = -.3 - still * .7; }
      else if (who === 2) { right.grab = [-.56, .4, .2]; left[1] = .16 + still * .42; left[2] -= still * 1.25; left[0] += still * .25; }
      else if (who === 3) { right[0] = -.6 + swing * .15; right[1] = .62; right[2] = -.95; }
      else if (who === 4) { right[0] = -.85; right[1] = -.15; right[2] = -1.1; left[0] = -.85 * still + left[0]; left[2] = -1.1 * still + left[2] * move; }
      else if (who === 5) { right[0] = -.8; right[1] = -.25; right[2] = -1.15; }
      else if (who === 6) { right[0] = -.35 + swing * .5; right[2] = -1.7; left[1] = .16 + still * .4; left[2] -= still * 1.2; }
      else if (who === 7) { right[0] = -.5; right[1] = .05; right[2] = -2.05; pose.lean += .16; pose.look *= 2; }
    } else {
      // 骑车开车：坐着，两手扶把。自行车脚跟着轮子蹬
      const car = ride === 'car', bike = ride === 'bike';
      const spin = [phase * .5, phase * .5 + PI];
      hipX[0] = hipX[1] = bike ? -1.05 : -1.38;
      knee[0] = knee[1] = bike ? 1.1 : 1.3;
      if (bike) for (const i of [0, 1]) { hipX[i] += sin(spin[i]) * .34; knee[i] += cos(spin[i]) * .34; }
      right[0] = left[0] = car ? -1.12 : -.92;
      right[1] = left[1] = car ? -.12 : .1;
      right[2] = left[2] = car ? -.35 : -.42;
      pose.lean = bike ? .2 + move * .08 : car ? -.06 : .06;
      pose.nod = -pose.lean * .7;
      pose.sway = sin(phase) * move * (bike ? .05 : .015);
      pose.look = still * sin(time * .45) * .3;
      if (who === 0 && !car) right.grab = [-.6, .4, .16];
    }

    if (happy) {
      const jump = foot ? abs(sin(t * 7)) : 0;
      lift += jump * .34;
      squash = 1 + (jump - .4) * .09;
      if (who !== 0 && who !== 2 && who !== 3) {
        right.grab = null;
        right[0] = -2.35;
        right[1] = .85;
        right[2] = -.5;
      }
      left[0] = -2.75 + sin(t * 14) * .18;
      left[1] = .72;
      left[2] = -.3;
      pose.nod = -.16;
      pose.look = 0;
      pose.tilt = sin(t * 7) * .09;
      if (foot) { knee[0] = knee[1] = jump * .7; hipX[0] = -jump * .3; hipX[1] = jump * .1; }
    } else if (sad) {
      pose.lean = .1;
      pose.nod = .06;
      pose.tilt = .16;
      pose.look = sin(t * 3) * .12;
      left[0] = .06;
      left[1] = .06;
      left[2] = -.12;
      squash = .97;
    } else if (shock) {
      const shake = sin(t * 42) * .025;
      lift += .1;
      pose.lean = -.2;
      pose.sway = shake;
      pose.nod = -.1;
      left[0] = -1.75;
      left[1] = 1;
      left[2] = -1.5;
      if (who === 1 || who > 3) { right[0] = -1.75; right[1] = 1; right[2] = -1.5; }
    }

    hips.position.y = this.seat + g('lift', lift, .6);
    const s = g('squash', squash, .4);
    this.node.scale.set(this.size / Math.sqrt(s), this.size * s, this.size / Math.sqrt(s));
    torso.rotation.set(g('lean', pose.lean), g('twist', pose.twist), g('sway', pose.sway));
    head.rotation.set(g('nod', pose.nod - gaze), g('look', pose.look - pose.twist * .8, .12), g('tilt', pose.tilt - pose.sway));
    if (!foot && grips && !happy && !shock) {
      torso.updateWorldMatrix(true, false);
      [right, left].forEach((arm, i) => {
        if (!arm.grab && !(sad && i)) arm.grab = torso.worldToLocal(grips[i].getWorldPosition(new T.Vector3())).toArray();
      });
    }
    [[arms[0], right, 'r'], [arms[1], left, 'l']].forEach(([arm, way, id]) => {
      const goal = arm.goal ||= new T.Quaternion();
      const bend = way.grab ? reach(arm, way.grab, goal) : (goal.setFromEuler(euler.set(way[0], 0, arm.side * way[1])), way[2]);
      arm.shoulder.quaternion.slerp(goal, this.now[id + 'e'] === undefined ? 1 : Math.min(1, .3 * speed));
      arm.elbow.rotation.x = g(id + 'e', bend, .3);
    });
    legs.forEach((leg, i) => {
      leg.hip.rotation.x = g('h' + i, hipX[i], .5);
      leg.hip.rotation.z = leg.side * (foot ? 0 : .14);
      leg.knee.rotation.x = g('k' + i, knee[i], .5);
    });
    // 裙摆跟着迈步摆；坐下时收短，露出腿
    skirt.rotation.set(g('sx', foot ? -pose.lean * .3 : -.3), 0, sin(phase + .6) * move * .07);
    const short = g('short', foot ? 1 : ride === 'bike' ? .3 : .42, .5), trim = ride === 'bike' ? .8 : 1;
    skirt.scale.set(trim, short, trim * (1 + (1 - short) * .25));
    this.carry(ride);
  }

  // 手里的东西：平时怎么拿，骑车时背到身后。
  carry(ride) {
    const { prop, who, torso, arms } = this, foot = ride === 'foot', hand = arms[0].elbow;
    const held = foot || who === 0 && ride !== 'car' || who > 3;
    const place = (parent, at, turn, size = 1) => {
      if (prop.parent !== parent) parent.add(prop);
      prop.position.set(...at);
      prop.rotation.set(...turn);
      prop.scale.setScalar(size);
      prop.visible = true;
    };
    // 伞和大刷子扛在右肩后面，不挡脸、不穿头：握点固定，另一头朝后上方
    if (held && (who === 0 || who === 2)) {
      const [hand, up] = who ? [[-.56, .4, .2], .42] : [[-.6, .4, .16], .72];
      place(torso, [hand[0] - .09 * up, hand[1] + .72 * up, hand[2] - .69 * up], [-.76, 0, .1], .92);
    } else if (held) {
      // 角度是相对小臂的：小臂朝哪，东西就跟着摆正
      const [at, turn, size] = [
        null,
        [[0, -.5, .16], [1.8, 0, 0], 1],
        null,
        [[0, -.42, .06], [1.5, 0, .6], 1],
        [[.18, -.46, .16], [1.9, 0, 0], 1.15],
        [[.12, -.46, .1], [1.9, .3, 0], .95],
        [[0, -.42, .04], [1.2, 0, 0], .95],
        [[0, -.44, -.02], [2.7, 0, 0], .95]
      ][who];
      place(hand, at, turn, size);
    } else if (who === 0) place(torso, [-.1, .25, -.42], [.3, 0, .5], .72);
    else if (who === 2) place(torso, [0, .3, -.4], [0, 0, .7], .85);
    else if (who === 3) place(torso, [0, .3, -.5], [0, 0, -.7], .85);
    else prop.visible = false;
  }
}

// ---------- 定妆照 ----------
// 每人只捏一次，换着姿势拍。
const models = new Map();
function posed(who, color, mood, yaw) {
  if (!models.has(who)) models.set(who, new Figure(who, color));
  const figure = models.get(who), frame = new T.Group();
  figure.now = {};
  for (let i = 0; i < 40; i++) figure.update({ t: 1.12, mood });
  frame.rotation.y = yaw;
  frame.add(figure.node);
  return { frame, figure };
}
// 大头照：四位主角各三种表情。返回 [人][心情] 的画布
export function headshots(colors, moods = ['', 'happy', 'sad']) {
  const shots = shoot(colors.flatMap((color, who) => moods.map(mood => () => {
    const { frame, figure } = posed(who, color, mood === 'happy' ? '' : mood, .28);
    figure.prop.visible = false;
    figure.show(mood || 'calm');
    frame.position.y = -(figure.seat + neckAt + skullAt) * figure.size;
    return frame;
  })), { w: 256, h: 256, eye: [0, .5, 6], at: [0, .06, 0], fov: 16.5 });
  return colors.map((_, who) => shots.slice(who * moods.length, (who + 1) * moods.length));
}
// 全身照：开场介绍和收市时的赢家
export function fullshot(who, color, mood) {
  return shoot([() => posed(who, color, mood, .3).frame], { w: 560, h: 616, eye: [0, 2.6, 10], at: [-.32, mood === 'happy' ? 1.7 : 1.5, 0], fov: mood === 'happy' ? 24 : 21 })[0];
}
