// 麻将和扑克的牌面，全部用画布画。返回画布，3D 牌桌贴图和手牌共用。
import { pictures, heroes } from './toy.js';

const cache = new Map();
function draw(key, w, h, paint) {
  if (!cache.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext('2d'), w, h);
    cache.set(key, canvas);
  }
  return cache.get(key);
}
const urls = new Map();
export function url(canvas) {
  if (!urls.has(canvas)) urls.set(canvas, canvas.toDataURL());
  return urls.get(canvas);
}

// ---------- 麻将，180 × 240 ----------
const green = ['#57c07a', '#15803f', '#0b5a2b'], blue = ['#5a9be8', '#1c56a8', '#103a78'], red = ['#f2766b', '#c9281f', '#8e150f'];

// 一根竹子：三节，竹身鼓、竹节收，左侧受光。
function bamboo(g, x, y, length, [light, base, dark], tilt = 0, width = 21) {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  const body = g.createLinearGradient(-width / 2, 0, width / 2, 0);
  body.addColorStop(0, base);
  body.addColorStop(.32, light);
  body.addColorStop(.62, base);
  body.addColorStop(1, dark);
  const joints = 3, step = length / joints;
  for (let i = 0; i < joints; i++) {
    const top = -length / 2 + i * step;
    g.beginPath();
    g.moveTo(-width * .5, top + 1);
    g.quadraticCurveTo(-width * .34, top + step / 2, -width * .5, top + step - 1);
    g.lineTo(width * .5, top + step - 1);
    g.quadraticCurveTo(width * .34, top + step / 2, width * .5, top + 1);
    g.closePath();
    g.fillStyle = body;
    g.fill();
  }
  for (let i = 0; i <= joints; i++) {
    const at = -length / 2 + i * step;
    g.beginPath();
    g.roundRect(-width * .58, at - 3.2, width * 1.16, 6.4, 3.2);
    g.fillStyle = dark;
    g.fill();
    g.beginPath();
    g.roundRect(-width * .44, at - 2.2, width * .5, 1.9, 1);
    g.fillStyle = light;
    g.fill();
  }
  g.restore();
}
const stick = { short: 58, long: 82 };
const bamboos = {
  2: [[90, 70, 'l', green], [90, 170, 'l', blue]],
  3: [[90, 70, 'l', green], [48, 170, 'l', blue], [132, 170, 'l', blue]],
  4: [[52, 70, 'l', green], [128, 70, 'l', blue], [52, 170, 'l', blue], [128, 170, 'l', green]],
  5: [[40, 70, 'l', green], [140, 70, 'l', blue], [90, 120, 'l', red], [40, 170, 'l', blue], [140, 170, 'l', green]],
  6: [[42, 70, 'l', green], [90, 70, 'l', green], [138, 70, 'l', green], [42, 170, 'l', blue], [90, 170, 'l', blue], [138, 170, 'l', blue]],
  7: [[90, 46, 's', red], [42, 120, 's', green], [90, 120, 's', blue], [138, 120, 's', green], [42, 194, 's', green], [90, 194, 's', blue], [138, 194, 's', green]],
  8: [[30, 68, 'l', green], [68, 72, 'l', green, .42], [112, 72, 'l', green, -.42], [150, 68, 'l', green],
    [30, 172, 'l', blue], [68, 168, 'l', blue, -.42], [112, 168, 'l', blue, .42], [150, 172, 'l', blue]],
  9: [46, 120, 194].flatMap(y => [[42, y, 's', red], [90, y, 's', blue], [138, y, 's', green]])
};
// 一条：站在竹枝上的翠鸟。
function bird(g) {
  bamboo(g, 90, 214, 118, green, Math.PI / 2, 15);
  const feather = (x, y, rx, ry, turn, color) => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0, 7);
    g.fillStyle = color;
    g.fill();
    g.restore();
  };
  [[-.95, blue[1]], [-.6, green[1]], [-.25, red[1]], [.1, blue[1]]].forEach(([turn, color], i) => {
    feather(66 - i * 2 - 26 * Math.sin(.9 - turn), 150 + 34 * Math.cos(turn), 10, 42, turn + .9, color);
    feather(66 - i * 2 - 40 * Math.sin(.9 - turn), 156 + 44 * Math.cos(turn), 5, 9, turn + .9, '#ffd35c');
  });
  const body = g.createLinearGradient(60, 60, 130, 170);
  body.addColorStop(0, green[0]);
  body.addColorStop(1, green[2]);
  feather(94, 122, 34, 50, -.35, body);
  feather(104, 134, 20, 34, -.3, '#ffe9b0');
  feather(80, 124, 17, 38, -.5, blue[1]);
  feather(76, 130, 9, 26, -.5, blue[0]);
  feather(116, 66, 27, 26, 0, green[1]);
  feather(124, 73, 14, 12, 0, '#fff6dc');
  g.beginPath();
  g.moveTo(138, 58);
  g.lineTo(168, 68);
  g.lineTo(138, 77);
  g.fillStyle = '#f0a020';
  g.fill();
  [[104, 42, -.7], [114, 36, -.25], [126, 38, .2]].forEach(([x, y, t]) => feather(x, y, 4.5, 14, t, red[1]));
  feather(123, 60, 7, 7, 0, '#fff');
  feather(125, 60, 4, 4.4, 0, '#16202e');
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.strokeStyle = '#e08a1c';
  for (const x of [88, 106]) {
    g.beginPath();
    g.moveTo(x, 168);
    g.lineTo(x, 203);
    g.stroke();
  }
}

function coin(g, x, y, r, [light, base, dark]) {
  const disc = (radius, color) => {
    g.beginPath();
    g.arc(x, y, radius, 0, 7);
    g.fillStyle = color;
    g.fill();
  };
  const rim = g.createLinearGradient(x - r, y - r, x + r, y + r);
  rim.addColorStop(0, light);
  rim.addColorStop(.5, base);
  rim.addColorStop(1, dark);
  disc(r, rim);
  disc(r * .76, '#fffaf0');
  disc(r * .62, base);
  g.fillStyle = '#fffaf0';
  const petals = r > 40 ? 8 : 6;
  for (let i = 0; i < petals; i++) {
    const a = i / petals * Math.PI * 2;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * r * .34, y + Math.sin(a) * r * .34, r * .2, r * .1, a, 0, 7);
    g.fill();
  }
  disc(r * .15, light);
}
const coins = {
  1: [[90, 120, 66, red]],
  2: [[90, 66, 41, green], [90, 174, 41, blue]],
  3: [[42, 48, 32, blue], [90, 120, 32, red], [138, 192, 32, green]],
  4: [[50, 66, 34, blue], [130, 66, 34, green], [50, 174, 34, green], [130, 174, 34, blue]],
  5: [[44, 54, 30, blue], [136, 54, 30, green], [90, 120, 30, red], [44, 186, 30, green], [136, 186, 30, blue]],
  6: [[54, 48, 29, green], [126, 48, 29, green], [54, 128, 29, red], [126, 128, 29, red], [54, 194, 29, red], [126, 194, 29, red]],
  7: [[36, 34, 23, green], [90, 56, 23, green], [144, 78, 23, green], [56, 144, 26, red], [124, 144, 26, red], [56, 204, 26, red], [124, 204, 26, red]],
  8: [34, 92, 150, 208].flatMap(y => [[56, y, 25, blue], [124, y, 25, blue]]),
  9: [[44, green], [120, red], [196, blue]].flatMap(([y, c]) => [[36, y, 25, c], [90, y, 25, c], [144, y, 25, c]])
};
const brush = '"STKaiti","KaiTi","楷体","Kaiti SC","Noto Serif SC",serif';

// 花牌：字牌写一个大字，春夏秋冬梅兰竹菊画一枝花、角上写字。
function flower(g, n, suit) {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (suit === 'z') {
    if (n === 7) {
      g.strokeStyle = blue[1];
      g.lineWidth = 9;
      g.strokeRect(38, 48, 104, 144);
      g.lineWidth = 3;
      g.strokeRect(52, 62, 76, 116);
      return;
    }
    g.fillStyle = n === 5 ? red[1] : n === 6 ? green[1] : '#17294f';
    g.font = '900 148px ' + brush;
    g.fillText('东南西北中發'[n - 1], 90, 126);
    return;
  }
  const [petal, heart, count] = [['#f58aa5', '#ffd35c', 5], ['#ff9d5c', '#c9281f', 8], ['#e8b23a', '#8e5a10', 6], ['#8fc4ef', '#ffffff', 6], ['#e5484d', '#ffd35c', 5], ['#a98be0', '#ffe9b0', 5], ['#57c07a', '#0b5a2b', 4], ['#f5c531', '#b5651d', 12]][n - 1];
  bamboo(g, 96, 186, 84, green, .18, 12);
  const bloom = (x, y, r) => {
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2 - Math.PI / 2;
      g.beginPath();
      g.ellipse(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .52, r * (count > 6 ? .2 : .34), a, 0, 7);
      g.fillStyle = petal;
      g.fill();
      g.strokeStyle = '#0000001c';
      g.lineWidth = 2;
      g.stroke();
    }
    g.beginPath();
    g.arc(x, y, r * .24, 0, 7);
    g.fillStyle = heart;
    g.fill();
  };
  bloom(104, 116, 52);
  bloom(48, 178, 28);
  g.fillStyle = n < 5 ? red[1] : blue[1];
  g.font = '900 60px ' + brush;
  g.fillText('春夏秋冬梅兰竹菊'[n - 1], 38, 42);
}
export const mahjongBack = () => draw('mb', 180, 240, (g, w, h) => {
  const wash = g.createLinearGradient(0, 0, w, h);
  ['#4a86cf', '#2a5da6'].forEach((c, i) => wash.addColorStop(i, c));
  g.fillStyle = wash;
  g.fillRect(0, 0, w, h);
});

export function mahjong(code, gold = false) {
  return draw('m' + code + gold, 180, 240, (g, w, h) => {
    const ivory = g.createLinearGradient(0, 0, w, h);
    (gold ? ['#fff3b8', '#ffd95e', '#f3b62c'] : ['#fffef8', '#fbf6e6', '#efe6cd']).forEach((c, i) => ivory.addColorStop(i / 2, c));
    g.fillStyle = ivory;
    g.fillRect(0, 0, w, h);
    const n = +code[0], suit = code[1];
    if (suit === 's') {
      if (n === 1) bird(g);
      else for (const [x, y, size, color, tilt] of bamboos[n]) bamboo(g, x, y, size === 'l' ? stick.long : stick.short, color, tilt, n > 6 ? 19 : 22);
    } else if (suit === 't') coins[n].forEach(c => coin(g, ...c));
    else if (suit === 'z' || suit === 'h') flower(g, n, suit);
    else {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.shadowColor = '#0003';
      g.shadowOffsetY = 2;
      g.font = '900 112px ' + brush;
      g.fillStyle = '#17294f';
      g.fillText('一二三四五六七八九'[n - 1], w / 2, 68);
      g.font = '900 116px ' + brush;
      g.fillStyle = '#c9281f';
      g.fillText('萬', w / 2, 174);
    }
    if (gold) {
      g.shadowColor = 'transparent';
      g.strokeStyle = '#c98a10';
      g.lineWidth = 7;
      g.strokeRect(7, 7, w - 14, h - 14);
    }
  });
}

// ---------- 扑克，200 × 280 ----------
const suits = {
  h: 'M50 90C10 60 0 42 0 25A25 25 0 0 1 50 17 25 25 0 0 1 100 25C100 42 90 60 50 90Z',
  d: 'M50 0L92 48 50 96 8 48Z',
  s: 'M50 0C66 22 98 38 98 62A23 23 0 0 1 57 73L66 98H34L43 73A23 23 0 0 1 2 62C2 38 34 22 50 0Z',
  c: 'M50 0A22 22 0 0 1 69 34 23 23 0 1 1 58 72L66 98H34L42 72A23 23 0 1 1 31 34 22 22 0 0 1 50 0Z'
};
const inkOf = s => s === 'h' || s === 'd' ? '#d92b2b' : '#1b2338';
const pictureOf = {};
function portrait(kind) {
  if (!pictureOf[kind]) {
    pictureOf[kind] = new Image();
    pictureOf[kind].src = pictures().faces[kind];
  }
  return pictureOf[kind];
}
// 人头牌用四家的动物，要等小图解码好。
export const ready = () => Promise.all([...heroes, 'cat'].map(kind => portrait(kind).decode()));

export function poker(code, wild = '') {
  const isWild = code === wild;
  const level = wild && !isWild && code.slice(0, -1) === wild.slice(0, -1);
  return draw('p' + code + isWild + level, 200, 280, (g, w, h) => {
    const joker = code === 'BJ' || code === 'SJ';
    const suit = code.slice(-1), rank = joker ? '' : code.slice(0, -1);
    const ink = joker ? (code === 'BJ' ? '#d92b2b' : '#1b2338') : inkOf(suit);
    const paper = g.createLinearGradient(0, 0, w, h);
    (isWild ? ['#fff6cf', '#ffdf7a'] : ['#ffffff', '#f3f4f8']).forEach((c, i) => paper.addColorStop(i, c));
    g.fillStyle = paper;
    g.fillRect(0, 0, w, h);
    const symbol = (x, y, size, color = ink) => {
      g.save();
      g.translate(x - size / 2, y - size / 2);
      g.scale(size / 100, size / 100);
      g.fillStyle = color;
      g.fill(new Path2D(suits[suit]));
      g.restore();
    };
    g.fillStyle = ink;
    g.textBaseline = 'middle';
    if (joker) {
      const sky = g.createLinearGradient(0, 40, 0, 260);
      (code === 'BJ' ? ['#ffb03a', '#ee3f33'] : ['#8fa3c8', '#3a4766']).forEach((c, i) => sky.addColorStop(i, c));
      g.beginPath();
      g.roundRect(56, 24, 126, 232, 18);
      g.fillStyle = sky;
      g.fill();
      g.drawImage(portrait(code === 'BJ' ? 'panda' : 'cat'), 50, 82, 138, 138);
      g.fillStyle = '#ffe07a';
      g.beginPath();
      [[84, 92], [78, 50], [102, 70], [119, 38], [136, 70], [160, 50], [154, 92]].forEach(p => g.lineTo(...p));
      g.fill();
      g.fillStyle = ink;
      g.font = '900 40px "Microsoft YaHei",sans-serif';
      g.textAlign = 'center';
      [...(code === 'BJ' ? '大王' : '小王')].forEach((c, i) => g.fillText(c, 28, 40 + i * 44));
      return;
    }
    g.textAlign = 'center';
    g.font = '900 ' + (rank === '10' ? 58 : 66) + 'px Georgia,"Times New Roman",serif';
    g.fillText(rank, rank === '10' ? 38 : 35, 44);
    symbol(35, 100, 40);
    const court = { J: 'fox', Q: 'rabbit', K: 'bear' }[rank];
    if (court) {
      const back = g.createLinearGradient(0, 30, 0, 250);
      (inkOf(suit) === '#d92b2b' ? ['#ffe3dc', '#ffb0a3'] : ['#dfe7fb', '#a9b9e2']).forEach((c, i) => back.addColorStop(i, c));
      g.beginPath();
      g.roundRect(94, 24, 90, 232, 14);
      g.fillStyle = back;
      g.fill();
      g.drawImage(portrait(court), 88, 106, 102, 102);
      g.translate(26, 14);
      g.scale(.9, .96);
      g.fillStyle = '#f5b92e';
      g.beginPath();
      if (rank === 'J') g.ellipse(125, 88, 34, 9, 0, 0, 7);
      else (rank === 'K' ? [[92, 100], [86, 56], [108, 78], [125, 44], [142, 78], [164, 56], [158, 100]] : [[100, 84], [104, 58], [115, 74], [125, 50], [135, 74], [146, 58], [150, 84]]).forEach(p => g.lineTo(...p));
      g.fill();
      g.setTransform(1, 0, 0, 1, 0, 0);
      symbol(139, 234, 26);
    } else symbol(rank === 'A' ? 142 : 144, 208, rank === 'A' ? 100 : 88);
    if (level) {
      g.beginPath();
      [[126, 0], [200, 0], [200, 74]].forEach(p => g.lineTo(...p));
      g.fillStyle = '#24a35a';
      g.fill();
      g.fillStyle = '#fff';
      g.font = '900 30px "Microsoft YaHei",sans-serif';
      g.fillText('级', 177, 24);
    }
    if (isWild) {
      g.lineWidth = 9;
      g.strokeStyle = '#e59a10';
      g.strokeRect(6, 6, w - 12, h - 12);
      g.beginPath();
      g.arc(164, 38, 27, 0, 7);
      g.fillStyle = '#e59a10';
      g.fill();
      g.fillStyle = '#fff';
      g.font = '900 32px "Microsoft YaHei",sans-serif';
      g.fillText('配', 164, 40);
    }
  });
}

// 掼蛋的牌：点数又高又窄，占牌宽四成。
// 手牌竖着叠，花色放点数右边；桌上的牌横着叠（flat），花色放点数下面。这样叠起来每张都认得。
export function guandan(code, wild, flat = false) {
  return draw('g' + code + (code === wild) + (code.slice(0, -1) === wild.slice(0, -1)) + flat, 200, 280, (g, w, h) => {
    const joker = code === 'BJ' || code === 'SJ', isWild = code === wild, suit = code.slice(-1), rank = joker ? '' : code.slice(0, -1);
    const red = joker ? code === 'BJ' : suit === 'h' || suit === 'd', ink = red ? '#cf1820' : '#15171d';
    g.beginPath();
    g.roundRect(0, 0, w, h, 17);
    g.clip();
    const paper = g.createLinearGradient(0, 0, w * .5, h);
    (isWild ? ['#fffdf2', '#ffeeb4'] : ['#ffffff', '#f6f7f8', '#e6e8ec']).forEach((c, i, all) => paper.addColorStop(i / (all.length - 1), c));
    g.fillStyle = paper;
    g.fillRect(0, 0, w, h);
    const edge = () => {
      g.beginPath();
      g.roundRect(1.5, 1.5, w - 3, h - 3, 16);
      g.lineWidth = 3;
      g.strokeStyle = isWild ? '#d9941c' : '#9aa1ad';
      g.stroke();
    };
    const symbol = (x, y, size) => {
      g.save();
      g.translate(x - size / 2, y - size / 2);
      g.scale(size / 100, size / 100);
      const path = new Path2D(suits[suit]);
      if (isWild) {
        const gold = g.createLinearGradient(0, 0, 0, 100);
        ['#ffe27a', '#ffb21c'].forEach((c, i) => gold.addColorStop(i, c));
        g.fillStyle = gold;
        g.lineWidth = 9;
        g.lineJoin = 'round';
        g.strokeStyle = '#cf1820';
        g.stroke(path);
      } else {
        const wash = g.createLinearGradient(0, 0, 0, 100);
        (red ? ['#e5262d', '#b80f17'] : ['#2b2e37', '#0c0d11']).forEach((c, i) => wash.addColorStop(i, c));
        g.fillStyle = wash;
      }
      g.fill(path);
      g.restore();
    };
    if (joker) {
      const glow = g.createRadialGradient(118, 178, 10, 118, 178, 120);
      glow.addColorStop(0, red ? '#ffcf6b' : '#c6d0e4');
      glow.addColorStop(1, red ? '#ffcf6b00' : '#c6d0e400');
      g.fillStyle = glow;
      g.fillRect(0, 0, w, h);
      if (!red) g.filter = 'grayscale(1)';
      g.drawImage(portrait(red ? 'panda' : 'cat'), 48, 116, 144, 144);
      g.filter = 'none';
      const crown = g.createLinearGradient(0, 60, 0, 130);
      (red ? ['#ffe27a', '#f0940f'] : ['#eef1f6', '#8d97ab']).forEach((c, i) => crown.addColorStop(i, c));
      g.fillStyle = crown;
      g.strokeStyle = red ? '#a85a00' : '#5b6477';
      g.lineWidth = 4;
      g.lineJoin = 'round';
      g.beginPath();
      [[84, 126], [74, 80], [100, 101], [120, 62], [140, 101], [166, 80], [156, 126]].forEach(p => g.lineTo(...p));
      g.closePath();
      g.stroke();
      g.fill();
      g.fillStyle = ink;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '900 45px "Microsoft YaHei","PingFang SC",sans-serif';
      [...(red ? '大王' : '小王')].forEach((c, i) => g.fillText(c, 32, 33 + i * 46));
      return edge();
    }
    const width = { 10: 76, J: 48, Q: 66, K: 68, A: 68 }[rank] || 56;
    g.save();
    g.fillStyle = ink;
    g.font = 'bold 100px "Times New Roman",Times,"Noto Serif",serif';
    g.textBaseline = 'alphabetic';
    g.translate(11, 85);
    g.scale(width / g.measureText(rank).width, 1.1);
    g.fillText(rank, 0, 0);
    g.restore();
    if (flat) symbol(39, 122, 48);
    else symbol(22 + width + 22, 53, 45);
    symbol(143, 214, 92);
    if (rank === wild.slice(0, -1)) {
      g.beginPath();
      [[136, 0], [200, 0], [200, 64]].forEach(p => g.lineTo(...p));
      g.fillStyle = '#1fa45c';
      g.fill();
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '900 27px "Microsoft YaHei","PingFang SC",sans-serif';
      g.fillText('级', 180, 21);
    }
    if (isWild) {
      g.beginPath();
      g.roundRect(14, 160, 38, 106, 7);
      g.fillStyle = '#ef6c1a';
      g.fill();
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '900 29px "Microsoft YaHei","PingFang SC",sans-serif';
      [...'逢人配'].forEach((c, i) => g.fillText(c, 33, 181 + i * 32));
    }
    edge();
  });
}

// 圆角的牌面，铺在平桌上用
const rounds = new Map();
export function rounded(from) {
  if (!rounds.has(from)) {
    const canvas = Object.assign(document.createElement('canvas'), { width: from.width, height: from.height }), g = canvas.getContext('2d');
    g.beginPath();
    g.roundRect(1, 1, from.width - 2, from.height - 2, 17);
    g.save();
    g.clip();
    g.drawImage(from, 0, 0);
    g.restore();
    g.lineWidth = 2;
    g.strokeStyle = '#0003';
    g.stroke();
    rounds.set(from, canvas);
  }
  return rounds.get(from);
}
export function back(kind) {
  return draw('b' + kind, 200, 280, (g, w, h) => {
    const [a, b] = kind === 'bluff' ? ['#ff7a59', '#d63e5c'] : ['#4f86e8', '#2c56b8'];
    const wash = g.createLinearGradient(0, 0, w, h);
    wash.addColorStop(0, a);
    wash.addColorStop(1, b);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    g.beginPath();
    g.roundRect(13, 13, w - 26, h - 26, 14);
    g.fillStyle = wash;
    g.fill();
    g.save();
    g.clip();
    g.strokeStyle = '#ffffff2e';
    g.lineWidth = 6;
    for (let i = -h; i < w + h; i += 30) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + h, h);
      g.moveTo(i + h, 0);
      g.lineTo(i, h);
      g.stroke();
    }
    g.restore();
    g.beginPath();
    g.arc(w / 2, h / 2, 36, 0, 7);
    g.fillStyle = '#fff';
    g.fill();
    g.save();
    g.translate(w / 2 - 20, h / 2 - 20);
    g.scale(.4, .4);
    g.fillStyle = b;
    g.fill(new Path2D(suits.s));
    g.restore();
  });
}
