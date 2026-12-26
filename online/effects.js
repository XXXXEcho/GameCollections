// 牌桌特效：火花、烟、冲击波、彩纸都画在一张盖住全屏的画布上，大字用网页元素。没有东西在动时不占用计算。
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rand = (a, b) => a + Math.random() * (b - a);
const pick = list => list[Math.floor(Math.random() * list.length)];
const fire = ['#fff6c8', '#ffd84a', '#ffa21f', '#ff6a1a'];
let canvas, g, items = [], last = 0, running = false;

function open() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.id = 'effects';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  g = canvas.getContext('2d');
  const fit = () => {
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  addEventListener('resize', fit);
  fit();
}
function add(...list) {
  if (calm.matches) return;
  open();
  items.push(...list.map(item => ({ age: -(item.wait || 0), ...item })));
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(loop);
}
const drawing = {
  spark(p, t) {
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = p.color;
    g.lineWidth = p.size * (1 - t);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(p.x, p.y);
    g.lineTo(p.x - p.vx * .03, p.y - p.vy * .03);
    g.stroke();
  },
  puff(p, t) {
    g.globalAlpha = p.alpha * (1 - t) ** 1.5;
    const r = p.size * (.4 + t), wash = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    wash.addColorStop(0, p.color);
    wash.addColorStop(1, p.color + '00');
    g.fillStyle = wash;
    g.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  },
  ring(p, t) {
    g.globalAlpha = 1 - t;
    g.strokeStyle = p.color;
    g.lineWidth = p.width * (1 - t) + 1;
    g.beginPath();
    g.ellipse(p.x, p.y, p.size * (1 - (1 - t) ** 3), p.size * (1 - (1 - t) ** 3) * (p.flat || 1), 0, 0, 7);
    g.stroke();
  },
  glow(p, t) {
    g.globalCompositeOperation = 'lighter';
    const r = p.size * (t < .2 ? t / .2 : 1), wash = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    p.colors.forEach((c, i) => wash.addColorStop(i / (p.colors.length - 1), c));
    g.globalAlpha = t < .3 ? 1 : 1 - (t - .3) / .7;
    g.fillStyle = wash;
    g.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  },
  paper(p, t) {
    g.globalAlpha = Math.min(1, (1 - t) * 3);
    g.translate(p.x, p.y);
    g.rotate(p.spin * p.age);
    g.scale(1, Math.cos(p.age * p.flip));
    g.fillStyle = p.color;
    g.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * .66);
  },
  // 一道光扫过整手牌
  sweep(p, t) {
    g.globalCompositeOperation = 'lighter';
    const x = p.x - p.w / 2 - 40 + (p.w + 80) * t;
    g.beginPath();
    g.rect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
    g.clip();
    g.transform(1, 0, -.35, 1, .35 * p.y, 0);
    const wash = g.createLinearGradient(x - 46, 0, x + 46, 0);
    [p.color + '00', p.color, p.color + '00'].forEach((c, i) => wash.addColorStop(i / 2, c));
    g.fillStyle = wash;
    g.fillRect(x - 46, p.y - p.h, 92, p.h * 2);
  }
};
function loop() {
  const now = performance.now();
  const dt = Math.min(.04, (now - last) / 1000);
  last = now;
  g.clearRect(0, 0, innerWidth, innerHeight);
  items = items.filter(p => (p.age += dt) < p.life);
  for (const p of items) {
    if (p.age < 0) continue;
    if (p.vx !== undefined) {
      const drag = Math.exp(-(p.drag || 0) * dt);
      p.vx *= drag;
      p.vy = p.vy * drag + (p.fall || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    g.save();
    drawing[p.kind](p, p.age / p.life);
    g.restore();
  }
  if (items.length) requestAnimationFrame(loop);
  else {
    running = false;
    g.clearRect(0, 0, innerWidth, innerHeight);
  }
}

const sparks = (x, y, n, speed, colors, size = 4, extra) => Array.from({ length: n }, () => {
  const a = rand(0, Math.PI * 2), v = rand(.25, 1) * speed;
  return { kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(.35, .8), size: rand(.5, 1) * size, color: pick(colors), drag: 3, fall: 500, ...extra };
});

// 牌拍到桌上：两侧扬起一点灰
export function land(x, y, w, h, hard) {
  add(...Array.from({ length: hard ? 12 : 6 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return { kind: 'puff', x: x + side * w / 2, y: y + h * rand(.1, .5), vx: side * rand(30, hard ? 150 : 90), vy: rand(-26, 14), life: rand(.3, .55), size: rand(12, 24), color: '#d9fff0', alpha: .3, drag: 3 };
  }));
}
export const sweep = (x, y, w, h, color, wait = 0) => add({ kind: 'sweep', x, y, w, h, color, life: .4, wait });
// 发牌时先在屏幕外画一遍，第一次真用时就不会停一下
export function warm() {
  sweep(-300, -300, 40, 40, '#ffffff');
  land(-300, -300, 40, 40, true);
}

export function boom(x, y, power, colors = fire) {
  const r = 78 * power;
  add({ kind: 'glow', x, y, size: r * 1.75, life: .55, colors: ['#ffffff', colors[1], colors[3], colors[3] + '00'] },
    { kind: 'ring', x, y, size: r * 2.3, life: .5, width: 12 * power, color: colors[0] },
    { kind: 'ring', x, y, size: r * 1.7, life: .6, wait: .08, width: 7, color: colors[2] },
    ...sparks(x, y, Math.round(46 * power), 620 * power, colors, 5),
    ...Array.from({ length: Math.round(12 * power) }, () => ({ kind: 'puff', x: x + rand(-30, 30) * power, y: y + rand(-20, 20) * power, vx: rand(-90, 90), vy: rand(-130, 10), life: rand(.7, 1.3), size: rand(30, 58) * power, color: pick(['#4a3b38', '#6d5a50', '#2e2727']), alpha: .5, drag: 2, wait: .1 })));
}
// 互动用的几样：迸开、花瓣、热气
export const burst = (x, y, colors, n) => add(...sparks(x, y, n, 260, colors, 4, { life: rand(.3, .5) }));
export const petals = (x, y, colors) => add(...Array.from({ length: 16 }, () => ({ kind: 'paper', x, y, vx: rand(-170, 170), vy: rand(-230, -40), fall: 260, drag: 1.6, life: rand(.9, 1.6), size: rand(6, 11), spin: rand(-6, 6), flip: rand(3, 9), color: pick(colors) })));
export const steam = (x, y) => add(...Array.from({ length: 9 }, (_, i) => ({ kind: 'puff', x: x + rand(-9, 9), y, vx: rand(-9, 9), vy: rand(-62, -34), life: rand(.8, 1.3), size: rand(12, 22), color: '#ffffff', alpha: .55, drag: .6, wait: i * .1 })));
// 结算时把画布挪到面板里垫在人物后面，关掉再挪回来
export function behind(panel) {
  if (!panel && !canvas) return;
  open();
  const parent = panel || document.body;
  if (canvas.parentNode !== parent) parent.prepend(canvas);
}
export function confetti(from = 0) {
  const colors = ['#ffd23f', '#ff6b57', '#4fa3ff', '#46d39a', '#ff8fd0', '#ffffff'];
  add(...Array.from({ length: 110 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return { kind: 'paper', x: innerWidth / 2 - side * innerWidth * .52, y: innerHeight * .62, vx: side * rand(120, 900), vy: rand(-980, -380), fall: 900, drag: 1.1, life: rand(1.6, 3), size: rand(7, 14), spin: rand(-8, 8), flip: rand(4, 13), color: pick(colors), wait: from + rand(0, .25) };
  }));
}

// 打出牌型时的大字。look：run 蓝、pair 紫、steel 钢、fire 炸弹、gold 金
export function shout(text, x, y, look, size = 1) {
  document.querySelectorAll('.shout').forEach(old => old.remove());
  const node = document.createElement('p');
  node.className = 'shout ' + look;
  node.dataset.text = text;
  node.append(...[...text].map((c, i) => {
    const one = document.createElement('span');
    one.textContent = one.dataset.text = c;
    one.style.animationDelay = i * 45 + 'ms';
    return one;
  }));
  const half = text.length * 24 * size + 14;
  node.style.cssText = `left:${Math.max(half, Math.min(innerWidth - half, x))}px;top:${y}px;--k:${size}`;
  document.body.append(node);
  setTimeout(() => node.remove(), 1150);
}
export function shake(nodes, power = 1) {
  if (calm.matches) return;
  nodes.forEach(node => node.animate([0, -9, 8, -6, 4, -2, 0].map((d, i) => ({ translate: `${d * power}px ${(i % 2 ? d : -d) * .7 * power}px` })), 300 + 60 * power));
}
// 扔炸弹：一路冒火星，落地才炸
export function throwBomb(from, to, power, colors, hit) {
  if (calm.matches) return hit();
  const node = document.createElement('i'), start = performance.now(), time = 430, high = Math.min(150, Math.hypot(to.x - from.x, to.y - from.y) * .45 + 50);
  node.className = 'bomb-ball';
  document.body.append(node);
  const move = () => {
    const t = Math.min(1, (performance.now() - start) / time), x = from.x + (to.x - from.x) * t, y = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * high;
    node.style.transform = `translate(${x}px,${y}px) scale(${(.7 + Math.sin(t * Math.PI) * .55) * power}) rotate(${t * 400}deg)`;
    add(...sparks(x, y - 18, 3, 120, colors || fire, 3, { life: .35 }), { kind: 'puff', x, y, life: .4, size: 16, color: '#8b7a70', alpha: .35 });
    if (t < 1) return requestAnimationFrame(move);
    node.remove();
    hit();
  };
  requestAnimationFrame(move);
}
export function flashScreen() {
  const node = document.createElement('i');
  node.className = 'white-out';
  node.onanimationend = () => node.remove();
  document.body.append(node);
}
