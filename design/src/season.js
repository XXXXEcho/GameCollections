  // 四季纸飞机的画法：水彩格子、手工纸、花枝、名牌、纸飞机。LAB 里是布局。只画图，不管规则
  season(LAB) {
/* 四季纸飞机：一圈 52 格，是一年的 52 周。
   静的东西（雾、山、纸、格子、花枝、名牌）每个 turn 只画一次，存进离屏画布；
   每一帧只贴一张底图、16 个影子、16 架飞机和两片薄雾。不使用 ctx.filter。 */
const { R, W, H, land, names, marks } = LAB, planes = LAB.planes;
const D = LAB.D, U = LAB.U;
const SERIF = "'Noto Serif SC','Songti SC','SimSun',serif";

/* ---------- 颜色 ---------- 下标：0 冬 蓝，1 夏 绿，2 春 红，3 秋 黄 */
const F = [
  { zi: '冬', pale: '#c6d8e5', wash: '#9fbfd6', mid: '#6d9dc3', deep: '#356797', ink: '#244668' },
  { zi: '夏', pale: '#bfd8c6', wash: '#93bfa3', mid: '#66a878', deep: '#357657', ink: '#224d3b' },
  { zi: '春', pale: '#f6d6d1', wash: '#ebafae', mid: '#db7f8d', deep: '#b8435e', ink: '#812b43' },
  { zi: '秋', pale: '#f4e2b2', wash: '#ebcb7e', mid: '#e0b04c', deep: '#b98122', ink: '#785010' }
];
const PAPER = { hi: '#fdfaf2', mid: '#f8f3e7', lo: '#eee7d8', edge: '#d3c8b3', shade: '#a99c86' }, INK = '#38342f', INK2 = '#6a6358';

/* ---------- 小工具 ---------- */
const rnd = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => { const p = hex(h); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext('2d')]; };
const LAT = (() => { const r = rnd(77), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = r(); return a; })();
const vn = (x, y, p = 256) => { let X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const m = (n) => (((n % p) + p) % p) & 255, x0 = m(X), x1 = m(X + 1), y0 = m(Y) * 256, y1 = m(Y + 1) * 256; return lerp(lerp(LAT[y0 + x0], LAT[y0 + x1], u), lerp(LAT[y1 + x0], LAT[y1 + x1], u), v); };
const fbm = (x, y, p, o = 4) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += vn(x, y, p) * a; n += a; x *= 2; y *= 2; p *= 2; a *= .5; } return s / n; };

/* ---------- 纹理：纸纹（带一点左上来光的凹凸）和水彩的沉淀 ---------- */
const TEX = (() => {
  const n = Math.round(256 * Math.min(D, 2)), [c, g] = mk(n, n), im = g.createImageData(n, n), ht = new Float32Array(n * n), k = 256 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) ht[y * n + x] = .55 * fbm(x * k / 2, y * k / 2, 128, 2) + .5 * fbm(x * k / 8, y * k / 8, 32, 2);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const e = (ht[y * n + x] - ht[((y + n - 1) % n) * n + (x + n - 1) % n]) / k * 2.1, i = (y * n + x) * 4, a = clamp(Math.abs(e), 0, 1), up = e < 0; im.data[i] = up ? 92 : 255; im.data[i + 1] = up ? 80 : 253; im.data[i + 2] = up ? 66 : 246; im.data[i + 3] = a * (up ? 44 : 92); }
  g.putImageData(im, 0, 0); return { grain: c, gk: k };
})();
const BLOT = (() => { const n = 256, [c, g] = mk(n, n), im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = fbm(x / 32 + fbm(x / 64, y / 64, 4, 2) * 1.5, y / 32, 8, 5), e = clamp((v - .4) * 3.2); im.data[(y * n + x) * 4 + 3] = 255 * e * e * (3 - 2 * e); } g.putImageData(im, 0, 0); return c; })();
const tintCache = {}, tint = (col) => tintCache[col] || (tintCache[col] = (() => { const [c, g] = mk(256, 256); g.drawImage(BLOT, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 256, 256); return c; })());
const grainOver = (g, a) => { g.save(); g.globalAlpha = a; g.rotate(.47); g.scale(TEX.gk, TEX.gk); g.fillStyle = g.createPattern(TEX.grain, 'repeat'); const m = (W + H) / TEX.gk; g.fillRect(-m, -m, 2 * m, 2 * m); g.restore(); };

/* ---------- 毛边路径 ---------- */
const inset = (p, d) => { let A = 0; const n = p.length; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } const sg = A > 0 ? 1 : -1, L = p.map((a, i) => { const b = p[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * sg, ny = dx / l * sg; return [a[0] + nx * d, a[1] + ny * d, dx, dy]; }); return p.map((_, i) => { const a = L[(i + n - 1) % n], b = L[i], t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / (a[2] * b[3] - a[3] * b[2]); return [a[0] + a[2] * t, a[1] + a[3] * t]; }); };
const deckle = (p, amp, round, freq, seed, step = .1) => {
  const n = p.length, pts = [];
  for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], u = (q) => { const dx = q[0] - b[0], dy = q[1] - b[1], l = Math.hypot(dx, dy); return [b[0] + dx / l * Math.min(round, l * .45), b[1] + dy / l * Math.min(round, l * .45)]; }, s = u(a), e = u(c), ne = (() => { const dx = b[0] - c[0], dy = b[1] - c[1], l = Math.hypot(dx, dy); return [c[0] + dx / l * Math.min(round, l * .45), c[1] + dy / l * Math.min(round, l * .45)]; })();
    for (let t = 0; t < 1; t += .2) { const w = 1 - t; pts.push([w * w * s[0] + 2 * w * t * b[0] + t * t * e[0], w * w * s[1] + 2 * w * t * b[1] + t * t * e[1]]); }
    const l = Math.hypot(ne[0] - e[0], ne[1] - e[1]), m = Math.max(2, Math.ceil(l / step)); for (let j = 0; j < m; j++) pts.push([lerp(e[0], ne[0], j / m), lerp(e[1], ne[1], j / m)]); }
  const P = new Path2D(); pts.forEach((q, i) => { const x = q[0] + (fbm(q[0] * freq + seed, q[1] * freq, 256, 3) - .5) * 2 * amp, y = q[1] + (fbm(q[0] * freq + 31, q[1] * freq + seed, 256, 3) - .5) * 2 * amp; i ? P.lineTo(x, y) : P.moveTo(x, y); }); P.closePath(); return P;
};

/* ---------- 四季的印花：r=1 的单位图形 ---------- 雪花、荷叶、海棠、银杏 */
const petalPath = (g, notch) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-.26, -.16, -.56, -.6, -.33, -.93); g.quadraticCurveTo(-.14, -1.06, 0, -1 + notch); g.quadraticCurveTo(.14, -1.06, .33, -.93); g.bezierCurveTo(.56, -.6, .26, -.16, 0, 0); g.closePath(); };
const fanPath = (g, sd = 0) => { g.beginPath(); g.moveTo(0, .1); g.quadraticCurveTo(-.35, -.05, -.98, -.42); const n = 26; for (let i = 0; i <= n; i++) { const t = i / n, a = lerp(-1.17, 1.17, t), cut = .42 * Math.exp(-Math.pow((t - .5) / .045, 2)), r = 1.06 - cut + .035 * Math.sin(i * 2.1 + sd) - .05 * Math.abs(t - .5) * 2; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.quadraticCurveTo(.35, -.05, 0, .1); g.closePath(); };
const motif = (g, k, r, col, cut) => {
  g.save(); g.scale(r, r); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  if (k === 0) { g.lineWidth = .17; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -.98); g.moveTo(-.3, -.86); g.lineTo(0, -.56); g.lineTo(.3, -.86); g.stroke(); g.restore(); } }
  else if (k === 1) { g.translate(0, .5); for (const [an, l, w] of [[-1.36, 1.02, .2], [1.36, 1.02, .2], [-.72, 1.2, .27], [.72, 1.2, .27], [0, 1.36, .33]]) { g.save(); g.rotate(an); g.beginPath(); g.moveTo(0, -.1); g.bezierCurveTo(-w * 1.25, -l * .36, -w * 1.05, -l * .72, 0, -l); g.bezierCurveTo(w * 1.05, -l * .72, w * 1.25, -l * .36, 0, -.1); g.fill(); if (cut) { g.strokeStyle = cut; g.lineWidth = .07; g.stroke(); } g.restore(); } }
  else if (k === 2) { for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * Math.PI * .4); g.scale(.94, 1); petalPath(g, .2); g.fill(); g.restore(); } if (cut) { g.fillStyle = cut; g.beginPath(); g.arc(0, 0, .2, 0, 7); g.fill(); } }
  else { g.translate(0, .32); fanPath(g); g.fill(); g.lineWidth = .13; g.beginPath(); g.moveTo(0, .05); g.quadraticCurveTo(.02, .4, .16, .66); g.stroke(); if (cut) { g.strokeStyle = cut; g.lineWidth = .05; g.beginPath(); for (const a of [-.8, -.42, .42, .8]) { g.moveTo(Math.sin(a) * .3, -Math.cos(a) * .3); g.lineTo(Math.sin(a) * .84, -Math.cos(a) * .84); } g.stroke(); } }
  g.restore();
};

/* ---------- 版面 ---------- */
const V = LAB.V, S = V.S;
const O = V.P(0, 0, 0), onBoard = (g) => g.setTransform(S * D, 0, 0, S * V.s * D, O[0] * D, O[1] * D), flat = (g) => g.setTransform(D, 0, 0, D, 0, 0);
const X0 = V.P(-.62, 8.5)[0], X1 = V.P(17.62, 8.5)[0], side = LAB.side || X0;
const SUN = (() => { const v = [-.62, -.42, .62], l = Math.hypot(...v); return v.map((q) => q / l); })(), SH = [-SUN[0] / SUN[2], -SUN[1] / SUN[2]];

/* ---------- 背景：雾海远山 ---------- */
const ridge = (g, base, amp, bumps, col, a, seed, fade, near = 0) => {
  const [c, q] = mk(W * D, H * D); flat(q); const f = (x) => { const u = x / H, rg = 1 - Math.abs(2 * fbm(u * 5.5 + seed, seed * 1.7, 256, 5) - 1); let y = base - amp * (fbm(u * 4 + seed, seed, 256, 6) - .5) * 1.7; for (const [bx, bw, bh] of bumps) { const d = (x / W - bx) / bw; y -= bh * Math.exp(-(Math.abs(d) ** 1.3)) * (.62 + .5 * rg); } return y * H + 1.6 * (vn(x * .35, seed) - .5); };
  q.beginPath(); q.moveTo(-5, H); for (let x = -5; x <= W + 5; x += 1.2) q.lineTo(x, f(x)); q.lineTo(W + 5, H); q.closePath();
  const top = (base - Math.max(amp * .5, ...bumps.map((b) => b[2] * .95))) * H, G = q.createLinearGradient(0, top, 0, top + fade * H); G.addColorStop(0, rgba(col, a)); G.addColorStop(.3, rgba(col, a * .6)); G.addColorStop(.7, rgba(col, a * .17)); G.addColorStop(1, rgba(col, 0)); q.fillStyle = G; q.fill();
  // 皴：顺着山势往下拖的淡墨
  q.globalCompositeOperation = 'source-atop'; const r = rnd(seed * 97 | 0), dk = mix(col, '#4d6468', .55), un = H / 720, span = side * 1.25; q.lineCap = 'round';
  for (let i = 0; i < 560; i++) { let x = r() < .5 ? r() * span : W - r() * span, y = f(x) + Math.pow(r(), 1.7) * fade * H * .42; const sl = clamp((f(x + 5) - f(x - 5)) / 10, -1.1, 1.1), l = (10 + r() * 34) * un, dir = sl === 0 ? 0 : sl > 0 ? 1 : -1, dp = clamp(1 - (y - f(x)) / (fade * H * .45)); q.strokeStyle = r() < .72 ? rgba(dk, (.05 + .1 * r()) * dp) : `rgba(255,252,240,${.12 * dp})`; q.lineWidth = (.7 + r() * 2.6) * un; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + dir * l * .35, y + l * .35, x + dir * l * .5 + (r() - .5) * 8 * un, y + l); q.stroke(); }
  for (const [lw, al] of [[16, .06], [8, .08], [3, .14]]) { q.strokeStyle = rgba(dk, al); q.lineWidth = lw * un; q.beginPath(); for (let x = -5; x <= W + 5; x += 2) q.lineTo(x, f(x)); q.stroke(); }
  q.globalAlpha = .2; q.drawImage(tint(dk), 0, top, W, fade * H * .8); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over';
  if (near) for (let i = 0; i < 150; i++) { const x = r() < .5 ? r() * span : W - r() * span, gate = fbm(x / 60, seed, 256, 2); if (gate < .5) continue; const h = (2.5 + r() * 5) * un, y = f(x); q.fillStyle = rgba(dk, .16 + r() * .2); for (let j = 0; j < 4; j++) { q.beginPath(); q.ellipse(x + (r() - .5) * h * .5, y - h * (j / 4) * .9, h * (.42 - j * .08), h * .17, 0, 0, 7); q.fill(); } }
  g.drawImage(c, 0, 0, W, H);
};
const haze = (g, x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const G = g.createRadialGradient(0, 0, 0, 0, 0, 1); G.addColorStop(0, rgba(col, a)); G.addColorStop(.45, rgba(col, a * .55)); G.addColorStop(1, rgba(col, 0)); g.fillStyle = G; g.fillRect(-1, -1, 2, 2); g.restore(); };
const MIST = (() => { const w = 512, h = 160, [c, g] = mk(w, h), im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fbm(x / 64 + 1.2 * fbm(x / 64, y / 20, 8, 2), y / 15, 8, 5), e = Math.sin(Math.PI * y / h) * Math.min(1, Math.min(x, w - x) / 90), a = clamp((v - .36) * 2.5) * e, i = (y * w + x) * 4; im.data[i] = 250; im.data[i + 1] = 248; im.data[i + 2] = 241; im.data[i + 3] = 255 * a * a * (3 - 2 * a); } g.putImageData(im, 0, 0); return c; })();
const mist = (g, x, y, w, h, a) => { g.save(); g.globalAlpha = a; g.drawImage(MIST, x, y, w, h); g.restore(); };
function backdrop(g) {
  const G = g.createLinearGradient(0, 0, W * .35, H); G.addColorStop(0, '#f1ebdd'); G.addColorStop(.4, '#dfe3dd'); G.addColorStop(1, '#d5ddd9'); g.fillStyle = G; g.fillRect(0, 0, W, H);
  haze(g, W * .02, -H * .05, H * .95, H * .8, '#fff1d2', .85); haze(g, W, 0, H * .7, H * .7, '#c4d3dc', .5);
  ridge(g, .33, .08, [[.955, .05, .17], [.87, .05, .06], [.05, .08, .05]], '#a3b9c4', .6, 3.1, .3);
  haze(g, W * .9, H * .43, H * .6, H * .1, '#f3f2ea', .7);
  ridge(g, .50, .07, [[.045, .045, .17], [.12, .05, .09], [.99, .05, .06]], '#8fa9ae', .66, 11.7, .28, 1);
  haze(g, W * .08, H * .58, H * .6, H * .12, '#f4f1e8', .85); haze(g, W * .02, H * .5, H * .3, H * .05, '#f6f3ea', .5);
  ridge(g, .69, .07, [[.965, .05, .15], [.89, .04, .07], [.16, .06, .05]], '#87a29e', .6, 23.3, .28, 1);
  haze(g, W * .95, H * .78, H * .6, H * .12, '#f2f3ea', .85); haze(g, W * .05, H * .86, H * .6, H * .16, '#f7efea', .8);
  ridge(g, .95, .05, [[.03, .08, .07], [.9, .1, .05]], '#9bb0ab', .4, 37.9, .25);
  haze(g, W * .5, H * 1.02, W * .6, H * .2, '#f4f3ec', .85);
  mist(g, -W * .16, H * .47, W * .62, H * .2, .75); mist(g, W * .58, H * .38, W * .6, H * .16, .6); mist(g, W * .56, H * .68, W * .64, H * .2, .7); mist(g, -W * .12, H * .74, W * .5, H * .17, .6);
}

/* ---------- 纸 ---------- */
const sheet = deckle([[-.62, -.62], [17.62, -.62], [17.62, 17.62], [-.62, 17.62]], .085, .22, 1.7, 5, .06);
const dropShadow = (g, path, dx, dy, blur, col) => { g.save(); g.shadowColor = col; g.shadowBlur = blur * D; g.shadowOffsetX = dx * D + 6000; g.shadowOffsetY = dy * D; const m = g.getTransform(); g.setTransform(m.a, m.b, m.c, m.d, m.e - 6000, m.f); g.fillStyle = '#000'; g.fill(path); g.restore(); };
function paper(g) {
  onBoard(g); dropShadow(g, sheet, S * 1.0, S * 1.15, S * 2.4, 'rgba(66,74,82,.30)'); dropShadow(g, sheet, S * .35, S * .42, S * .7, 'rgba(66,66,70,.26)'); dropShadow(g, sheet, 2, S * .16, 4, 'rgba(70,62,54,.34)');
  const th = Math.max(3, S * .13); for (let i = th; i > 0; i -= .5 / D) { flat(g); g.translate(0, i); g.transform(S, 0, 0, S * V.s, O[0], O[1]); g.fillStyle = mix('#b7a98f', '#ece3d1', 1 - i / th); g.fill(sheet); }
  onBoard(g); const G = g.createLinearGradient(-1, -1, 15, 18); G.addColorStop(0, PAPER.hi); G.addColorStop(.5, PAPER.mid); G.addColorStop(1, PAPER.lo); g.fillStyle = G; g.fill(sheet);
  g.save(); g.clip(sheet);
  [[17, 0], [17, 17], [0, 17], [0, 0]].forEach(([x, y], k) => { const q = g.createRadialGradient(x, y, 0, x, y, 9.5); q.addColorStop(0, rgba(F[k].pale, .5)); q.addColorStop(1, rgba(F[k].pale, 0)); g.fillStyle = q; g.fillRect(-1, -1, 19, 19); });
  flat(g); const r = rnd(9); for (let i = 0; i < 300; i++) { const x = lerp(X0, X1, r()), y = lerp(O[1] - S, O[1] + 18 * S * V.s, r()), a = r() * 6.3, l = 5 + r() * 16, b = (r() - .5) * 8; g.strokeStyle = r() < .6 ? `rgba(255,255,255,${.25 + r() * .4})` : `rgba(150,126,92,${.05 + r() * .1})`; g.lineWidth = .4 + r() * .5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l / 2 + b, y + Math.sin(a) * l / 2 - b, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.restore();
  onBoard(g); g.lineWidth = .04; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke(sheet);
  // 版画的压痕框
  const m = .3, box = (d) => { g.beginPath(); g.rect(-m + d, -m + d, 17 + 2 * m, 17 + 2 * m); g.stroke(); }; g.lineWidth = .8 / S; g.strokeStyle = 'rgba(255,255,255,.9)'; box(1 / S); g.strokeStyle = 'rgba(140,124,98,.28)'; box(0);
}

/* ---------- 一块水彩 ---------- 红绿色弱分不出粉和青，所以静的时候绿比粉深一截 */
const QUIET = [.5, 1, .4, .5];
function wash(g, poly, k, live, o = {}) {
  const seed = o.seed || 1, r = rnd(seed * 131 + 7), f = F[k], base = live ? (k === 2 ? mix(f.mid, f.deep, .3) : mix(f.wash, f.mid, .9)) : mix(f.pale, f.wash, QUIET[k]), top = live ? mix(f.wash, f.mid, k === 2 ? .95 : .4) : mix(f.pale, f.wash, QUIET[k] - .4), edge = live ? f.deep : mix(f.mid, f.wash, .15), P = deckle(inset(poly, o.gap ?? .05), o.amp ?? .034, o.round ?? .08, 2.9, seed * 3.7, .07), xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y, dk = o.dark || 0, z = Math.max(w, h);
  g.save(); g.translate(.8 / S, 1 / S); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1 / S; g.stroke(P); g.restore();
  g.save(); g.clip(P); const a = r() * 6.3, R2 = z * .6, G = g.createLinearGradient(x + w / 2 - Math.cos(a) * R2, y + h / 2 - Math.sin(a) * R2, x + w / 2 + Math.cos(a) * R2, y + h / 2 + Math.sin(a) * R2);
  G.addColorStop(0, mix(top, edge, dk)); G.addColorStop(1, mix(base, edge, dk)); g.fillStyle = G; g.fillRect(x, y, w, h);
  const spot = (sx, sy, sr, c0, c1) => { const Q = g.createRadialGradient(sx, sy, 0, sx, sy, sr); Q.addColorStop(0, c0); Q.addColorStop(1, c1); g.fillStyle = Q; g.fillRect(x, y, w, h); };
  spot(x + w * (.25 + r() * .5), y + h * (.25 + r() * .5), z * (.3 + r() * .2), rgba(PAPER.hi, live ? .3 : .34), rgba(PAPER.hi, 0));
  const cx = r() < .5 ? 0 : 1, cy = r() < .3 ? 0 : 1; spot(x + w * cx, y + h * cy, z * .62, rgba(edge, live ? .22 : .26), rgba(edge, 0));
  g.globalAlpha = live ? .15 : .24; const s = 40 + 26 * z; g.drawImage(tint(edge), r() * (256 - Math.min(s, 200)), r() * (256 - Math.min(s, 200)), Math.min(s, 200), Math.min(s, 200), x, y, w, h); g.globalAlpha = 1;
  for (let j = 0; j < (z > 3 ? 3 : 1); j++) { const bx = x + w * (.1 + r() * .8), by = y + h * (.1 + r() * .8), br = Math.min(w, h) * (.34 + r() * .24), o6 = r() * 6; const B = deckle([0, 1, 2, 3, 4, 5, 6].map((i) => { const t = o6 + i * .8976, q = br * (.75 + r() * .5); return [bx + Math.cos(t) * q * 1.25, by + Math.sin(t) * q]; }), br * .22, br * .6, 5 / br * .4, seed * 5.1 + j, .05); g.fillStyle = rgba(PAPER.hi, live ? .07 : .13); g.fill(B); g.strokeStyle = rgba(edge, .085); g.lineWidth = .03; g.stroke(B); g.strokeStyle = rgba(edge, .05); g.lineWidth = .12; g.stroke(B); g.lineWidth = .24; g.stroke(B); }
  g.strokeStyle = edge; for (const [lw, al] of [[.3, .05], [.18, .07], [.1, .1], [.045, live ? .36 : .42]]) { g.globalAlpha = al; g.lineWidth = lw * (o.pool || 1); g.stroke(P); } g.restore();
  return P;
}

/* ---------- 棋盘 ---------- */
function board(g, turn) {
  onBoard(g); let sd = 1; const live = (k) => k === turn;
  // 机库
  R.bay.forEach((b, k) => { wash(g, b.p, k, live(k), { seed: 60 + k, gap: .06, round: .3, amp: .035, pool: 2.2 });
    R.pads[k].forEach((p) => { g.save(); g.beginPath(); g.arc(p[0], p[1], .74, 0, 7); g.fillStyle = 'rgba(253,250,242,.9)'; g.shadowColor = 'rgba(255,255,255,.6)'; g.shadowBlur = 5 * D; g.fill(); g.restore(); g.lineWidth = .8 / S; g.strokeStyle = rgba(live(k) ? F[k].deep : F[k].mid, .55); g.beginPath(); g.arc(p[0], p[1], .74, 0, 7); g.stroke(); g.strokeStyle = rgba(F[k].mid, .3); g.beginPath(); g.arc(p[0], p[1], .64, 0, 7); g.stroke(); }); });
  // 环线
  R.ring.forEach((c, i) => { wash(g, c.p, c.k, live(c.k), { seed: ++sd, round: c.tri ? .07 : .1 }); });
  R.lane.forEach((l, k) => l.forEach((c, i) => wash(g, c.p, k, live(k), { seed: ++sd, dark: live(k) ? i * .07 : .02 + i * .05 })));
  R.core.forEach((c, k) => wash(g, c.p, k, live(k), { seed: ++sd, dark: live(k) ? .3 : .22, round: .05, pool: 1.6 }));
  // 起飞点
  R.start.forEach((p, k) => { const c = R.ring[R.idx(k, 1)].c, a = Math.atan2(c[1] - p[1], c[0] - p[0]), col = live(k) ? F[k].deep : F[k].mid; g.save(); g.translate(p[0], p[1]); g.beginPath(); g.arc(0, 0, .4, 0, 7); g.fillStyle = rgba(live(k) ? F[k].wash : F[k].pale, .75); g.fill(); g.strokeStyle = rgba(col, .75); g.lineWidth = 1 / S; g.stroke(); g.rotate(a); g.fillStyle = rgba(live(k) ? F[k].deep : col, .85); g.beginPath(); g.moveTo(.22, 0); g.lineTo(-.17, -.15); g.lineTo(-.09, 0); g.lineTo(-.17, .15); g.fill(); g.restore(); });
  // 印花
  const pr = (c, k, r) => { g.save(); g.translate(c[0], c[1]); motif(g, k, r, live(k) ? 'rgba(253,250,242,.82)' : rgba(F[k].deep, .33), live(k) ? rgba(F[k].mid, .9) : null); g.restore(); };
  R.ring.forEach((c) => pr(c.c, c.k, c.tri ? .22 : .27)); R.lane.forEach((l, k) => l.forEach((c) => pr(c.c, k, .22))); R.core.forEach((b, k) => { const c = V.P(...b.c), d = [[0, -.06], [.06, 0], [0, .06], [-.06, 0]][k]; g.save(); flat(g); g.fillStyle = live(k) ? rgba(PAPER.hi, .96) : rgba(F[k].deep, .62); g.font = `600 ${S * .56}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(F[k].zi, c[0] + d[0] * S, c[1] + d[1] * S); g.restore(); });
  // 到家的飞机：停机位上开出这一季的花（叶）
  planes.filter((p) => p.home).forEach((p) => { const c = V.P(p.x, p.y, 0), r = S * .8, l = live(p.k); g.save(); flat(g); if (p.k === 0 || p.k === 2) flower(g, c[0], c[1], r, .3, V.s, p.k ? HAITANG : MEI, 90 + p.k); else if (p.k === 1) lotusLeaf(g, c[0], c[1], r * .9, r * .9 * V.s, .5, 6, l); else for (let i = 0; i < 5; i++) ginkgo(g, c[0], c[1], r * .56, i * 1.2566, .9, i + 60, .2); g.restore(); });
  // 航线
  for (let k = 0; k < 4; k++) { const a = R.ring[R.idx(k, 18)].c, b = R.ring[R.idx(k, 30)].c, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, p = (t) => [a[0] + ux * t, a[1] + uy * t]; g.save(); g.lineCap = 'round'; g.strokeStyle = rgba(live(k) ? F[k].deep : mix(F[k].mid, F[k].deep, .4), live(k) ? .85 : .55); g.lineWidth = Math.max(1 / S, .055); g.setLineDash([.17, .2]); g.beginPath(); g.moveTo(...p(.75)); g.lineTo(...p(l - .8)); g.stroke(); g.setLineDash([]); g.beginPath(); const e = p(l - .68), n = [-uy, ux]; g.moveTo(e[0] - ux * .2 + n[0] * .15, e[1] - uy * .2 + n[1] * .15); g.lineTo(...e); g.lineTo(e[0] - ux * .2 - n[0] * .15, e[1] - uy * .2 - n[1] * .15); g.stroke(); g.restore(); }
  flat(g); g.save(); onBoard(g); g.clip(sheet); flat(g); grainOver(g, .42);
  const L = g.createLinearGradient(X0, 0, X1, H); L.addColorStop(0, 'rgba(255,248,226,.40)'); L.addColorStop(.42, 'rgba(255,250,236,.10)'); L.addColorStop(.6, 'rgba(96,92,112,0)'); L.addColorStop(1, 'rgba(96,92,116,.17)'); g.fillStyle = L; g.fillRect(0, 0, W, H); g.restore();
}

/* ---------- 花枝 ---------- */
const spline = (p, n = 90) => { const o = [], m = p.length - 1; for (let i = 0; i <= n; i++) { const u = i / n * m, j = Math.min(m - 1, Math.floor(u)), t = u - j, q = (z) => p[clamp(z, 0, m)], a = q(j - 1), b = q(j), c = q(j + 1), d = q(j + 2), f = (h) => .5 * (2 * b[h] + (c[h] - a[h]) * t + (2 * a[h] - 5 * b[h] + 4 * c[h] - d[h]) * t * t + (3 * b[h] - a[h] - 3 * c[h] + d[h]) * t * t * t); o.push([f(0), f(1)]); } return o; };
function branch(g, pts, w0, w1, col, seed, snow) {
  const s = spline(pts), n = s.length, L = [], Q = []; for (let i = 0; i < n; i++) { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / (n - 1), w = lerp(w0, w1, Math.pow(t, .8)) * (.8 + .5 * fbm(i * .22 + seed, seed, 256, 3)) + .7 * Math.exp(-((((i * 7 + seed * 13) % 23) - 11) ** 2) / 5) * lerp(w0, w1, t) * .25; L.push([s[i][0] - dy / l * w / 2, s[i][1] + dx / l * w / 2]); Q.push([s[i][0] + dy / l * w / 2, s[i][1] - dx / l * w / 2]); }
  g.save(); g.beginPath(); L.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); Q.slice().reverse().forEach((p) => g.lineTo(...p)); g.closePath(); const ys = s.map((p) => p[1]), G = g.createLinearGradient(0, Math.min(...ys) - w0, w0 * .8, Math.max(...ys) + w0); G.addColorStop(0, mix(col, '#c8b6a4', .35)); G.addColorStop(1, mix(col, '#2e2623', .15)); g.fillStyle = G; g.fill(); g.clip();
  g.lineWidth = Math.max(.5, w0 * .13); g.strokeStyle = 'rgba(40,28,26,.35)'; g.beginPath(); (s[0][0] < s[n - 1][0] ? L : Q).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.lineWidth = w0 * .5; g.globalAlpha = .55; g.stroke(); g.globalAlpha = 1; g.lineWidth = .5; const r = rnd(seed); for (let i = 0; i < n - 6; i += 3) { const o = r(), z = 3 + (r() * 5 | 0); g.strokeStyle = r() < .5 ? 'rgba(255,240,224,.28)' : 'rgba(40,28,26,.28)'; g.beginPath(); for (let j = 0; j < z && i + j < n; j++) { const p = L[i + j], q = Q[i + j]; g[j ? 'lineTo' : 'moveTo'](lerp(p[0], q[0], o), lerp(p[1], q[1], o)); } g.stroke(); } g.restore();
  if (snow) { const up = s[0][0] < s[n - 1][0] ? Q : L; const run = (i0, i1, h) => { g.beginPath(); for (let i = i0; i <= i1; i++) g[i > i0 ? 'lineTo' : 'moveTo'](up[i][0], up[i][1] + w0 * .22); for (let i = i1; i >= i0; i--) { const t = (i - i0) / (i1 - i0), b = Math.pow(Math.sin(Math.PI * clamp(t, .02, .98)), .5); g.lineTo(up[i][0], up[i][1] - h * b * (.75 + .5 * vn(i * .3, seed))); } g.closePath(); const y = up[(i0 + i1) >> 1][1], G2 = g.createLinearGradient(0, y - h, 0, y + w0 * .3); G2.addColorStop(0, '#ffffff'); G2.addColorStop(.6, '#f2f6f9'); G2.addColorStop(1, '#b9cbd8'); g.fillStyle = G2; g.fill(); }; for (const [a, b, h] of snow) run(Math.round(a * (n - 1)), Math.round(b * (n - 1)), h); }
  return (t) => { const i = clamp(Math.round(t * (n - 1)), 1, n - 2), a = s[i - 1], b = s[i + 1]; return [s[i][0], s[i][1], Math.atan2(b[1] - a[1], b[0] - a[0])]; };
}
// 海棠和梅：花瓣一瓣一瓣叠，边上颜色沉一点
function flower(g, x, y, r, rot, sq, c, seed) {
  const q = rnd(seed * 17 + 3); g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, sq); g.rotate(q() * 6.3);
  for (let j = 0; j < 5; j++) { const i = [0, 2, 4, 1, 3][j]; g.save(); g.rotate(i * Math.PI * .4 + (q() - .5) * .2); g.scale((c.wide || 1.12) * (.94 + q() * .14) * r, r * (.92 + q() * .14)); petalPath(g, c.notch); g.shadowColor = c.sh; g.shadowBlur = r * .22 * D; g.shadowOffsetX = r * .05 * D; g.shadowOffsetY = r * .07 * D; const G = g.createRadialGradient(0, -.1, .02, 0, -.35, .85); G.addColorStop(0, c.in); G.addColorStop(.3, c.a); G.addColorStop(.72, c.b); G.addColorStop(1, c.e); g.fillStyle = G; g.fill(); g.shadowColor = 'transparent'; g.clip(); g.strokeStyle = c.e; g.globalAlpha = .55; g.lineWidth = .1; petalPath(g, c.notch); g.stroke(); g.globalAlpha = .3; g.lineWidth = .02; g.beginPath(); for (const d of [-.2, -.07, .07, .2]) { g.moveTo(0, -.2); g.quadraticCurveTo(d, -.5, d * 1.5, -.82); } g.stroke(); g.restore(); }
  g.scale(r, r); g.lineCap = 'round'; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + q() * .3, l = .26 + q() * .24; g.strokeStyle = c.st; g.lineWidth = .028; g.beginPath(); g.moveTo(Math.cos(a) * .06, Math.sin(a) * .06); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.stroke(); g.fillStyle = c.an; g.beginPath(); g.arc(Math.cos(a) * l, Math.sin(a) * l, .048, 0, 7); g.fill(); } g.fillStyle = c.st; g.beginPath(); g.arc(0, 0, .08, 0, 7); g.fill(); g.restore();
}
function bud(g, x, y, r, a, c) { g.save(); g.translate(x, y); g.rotate(a); g.scale(r, r); const G = g.createRadialGradient(-.15, -.75, .05, 0, -.5, .8); G.addColorStop(0, c.a); G.addColorStop(.5, c.b); G.addColorStop(1, c.bud); g.fillStyle = G; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-.62, -.2, -.52, -.9, 0, -1.12); g.bezierCurveTo(.52, -.9, .62, -.2, 0, 0); g.fill(); g.strokeStyle = rgba(c.bud, .5); g.lineWidth = .06; g.beginPath(); g.moveTo(.02, -.05); g.quadraticCurveTo(.26, -.5, -.02, -1.05); g.stroke(); g.fillStyle = c.cal; g.beginPath(); g.moveTo(0, .16); g.quadraticCurveTo(-.4, -.02, -.32, -.42); g.quadraticCurveTo(-.12, -.22, 0, -.36); g.quadraticCurveTo(.12, -.22, .32, -.42); g.quadraticCurveTo(.4, -.02, 0, .16); g.fill(); g.restore(); }
function leaf(g, x, y, l, a, c1, c2) { g.save(); g.translate(x, y); g.rotate(a); g.scale(l, l); const G = g.createLinearGradient(-.25, -.2, .3, -.7); G.addColorStop(0, c1); G.addColorStop(.52, mix(c1, c2, .35)); G.addColorStop(.54, c2); G.addColorStop(1, mix(c1, c2, .6)); g.fillStyle = G; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-.36, -.25, -.28, -.75, 0, -1); g.bezierCurveTo(.3, -.72, .34, -.25, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,252,238,.6)'; g.lineWidth = .025; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(.03, -.5, 0, -.94); g.stroke(); g.restore(); }
function ginkgo(g, x, y, r, a, sq, seed, ton = 0) {
  const q = rnd(seed * 29 + 1), f = F[3]; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = mix(f.deep, '#8d8a4a', .35); g.lineCap = 'round'; g.lineWidth = Math.max(.7, r * .045); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * .1 * (q() - .5) * 4, -r * .4, 0, -r * .78); g.stroke(); g.translate(0, -r * .78); g.scale(r * sq, r); g.save(); fanPath(g, seed); g.shadowColor = 'rgba(120,84,24,.25)'; g.shadowBlur = r * .2 * D; g.shadowOffsetX = r * .06 * D; g.shadowOffsetY = r * .1 * D; const G = g.createRadialGradient(0, .1, .05, 0, 0, 1.1); G.addColorStop(0, mix('#d9d9a0', f.wash, ton)); G.addColorStop(.45, mix('#f3dc9b', f.mid, ton)); G.addColorStop(1, mix('#e3b352', f.deep, ton * .8)); g.fillStyle = G; g.fill(); g.shadowColor = 'transparent'; g.clip();
  const h = q() < .5 ? -1 : 1, G3 = g.createLinearGradient(0, 0, h * .9, -.3); G3.addColorStop(0, 'rgba(150,98,20,.26)'); G3.addColorStop(.25, 'rgba(150,98,20,.05)'); G3.addColorStop(1, 'rgba(255,248,220,.22)'); g.fillStyle = G3; h < 0 ? g.fillRect(-1.2, -1.2, 1.2, 1.6) : g.fillRect(0, -1.2, 1.2, 1.6);
  g.lineWidth = .012; for (let i = 0; i < 30; i++) { const b = lerp(-1.15, 1.15, i / 29), o = q(); g.strokeStyle = o < .55 ? 'rgba(255,250,226,.5)' : 'rgba(140,92,20,.28)'; g.beginPath(); g.moveTo(Math.sin(b) * .12, -Math.cos(b) * .12); g.lineTo(Math.sin(b) * 1.1, -Math.cos(b) * 1.1); g.stroke(); } g.strokeStyle = 'rgba(160,104,24,.4)'; g.lineWidth = .05; fanPath(g, seed); g.stroke(); g.restore(); g.restore();
}
function lotusLeaf(g, x, y, rx, ry, rot, seed, live, alpha = 1) {
  const q = rnd(seed * 41 + 5), f = F[1], n = 120, rim = (a) => 1 + .035 * Math.sin(a * 5 + seed) + .022 * Math.sin(a * 11 + seed * 2) + .012 * Math.sin(a * 23 + seed), P = new Path2D(), nk = 1.9 + (seed % 5) * .25; for (let i = 0; i <= n; i++) { const a = i / n * 6.283, d = Math.abs(((a - nk + 9.42) % 6.283) - 3.1416), c = rim(a) - .5 * Math.exp(-((d / .055) ** 2)); P[i ? 'lineTo' : 'moveTo'](Math.cos(a) * c, Math.sin(a) * c); } P.closePath();
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.scale(rx, ry); g.rotate(rot); g.save(); g.shadowColor = 'rgba(48,66,60,.36)'; g.shadowBlur = rx * .3 * D; g.shadowOffsetX = rx * .16 * D; g.shadowOffsetY = rx * .2 * D; const c0 = live ? '#a9cbaa' : '#c6d8c2', c1 = live ? '#6fa07d' : '#a6c2a6', c2 = live ? '#467a5c' : '#86aa8e', G = g.createRadialGradient(.02, .02, .02, 0, 0, 1.05); G.addColorStop(0, '#d5e2c4'); G.addColorStop(.12, c0); G.addColorStop(.55, c1); G.addColorStop(1, c2); g.fillStyle = G; g.fill(P); g.restore(); g.save(); g.clip(P);
  const m = 17, an = []; for (let i = 0; i < m; i++) an.push(nk + (i + .5 + (q() - .5) * .3) / m * 6.283);
  an.forEach((a, i) => { const b = an[(i + 1) % m] + (i === m - 1 ? 6.283 : 0), md = (a + b) / 2, up = .5 + .5 * Math.cos(md + rot + 2.45); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1.2, a, md); g.closePath(); g.fillStyle = `rgba(28,62,46,${.05 + .11 * (1 - up)})`; g.fill(); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1.2, md, b); g.closePath(); g.fillStyle = `rgba(244,250,224,${.04 + .16 * up})`; g.fill(); });
  g.globalAlpha = alpha * .4; g.drawImage(tint(c2), 20, 20, 170, 170, -1.1, -1.1, 2.2, 2.2); g.globalAlpha = alpha; g.lineCap = 'round';
  an.forEach((a) => { const e = .93, j = a + .05; g.strokeStyle = 'rgba(238,246,220,.55)'; g.lineWidth = .014; g.beginPath(); g.moveTo(Math.cos(a) * .05, Math.sin(a) * .05); g.quadraticCurveTo(Math.cos(j) * .5, Math.sin(j) * .5, Math.cos(a) * .68, Math.sin(a) * .68); g.stroke(); g.lineWidth = .009; g.beginPath(); for (const d of [-.1, .1]) { g.moveTo(Math.cos(a) * .68, Math.sin(a) * .68); g.lineTo(Math.cos(a + d) * e, Math.sin(a + d) * e); } g.stroke(); });
  g.strokeStyle = live ? 'rgba(38,82,60,.4)' : 'rgba(80,120,94,.35)'; g.lineWidth = .07; g.stroke(P); g.strokeStyle = 'rgba(246,250,230,.7)'; g.lineWidth = .02; g.stroke(P); g.restore(); g.fillStyle = 'rgba(240,246,222,.85)'; g.beginPath(); g.arc(0, 0, .045, 0, 7); g.fill(); g.restore();
}
function lotusBud(g, x, y, r, a) { g.save(); g.translate(x, y); g.rotate(a); g.scale(r, r); const pt = (o, w, h, c1, c2) => { g.save(); g.rotate(o); const G = g.createLinearGradient(0, 0, 0, -h); G.addColorStop(0, '#e4ead0'); G.addColorStop(.35, c1); G.addColorStop(1, c2); g.fillStyle = G; g.shadowColor = 'rgba(90,96,84,.28)'; g.shadowBlur = r * .12 * D; g.beginPath(); g.moveTo(0, .05); g.bezierCurveTo(-w, -h * .2, -w * .9, -h * .72, 0, -h); g.bezierCurveTo(w * .9, -h * .72, w, -h * .2, 0, .05); g.fill(); g.shadowColor = 'transparent'; g.clip(); g.strokeStyle = 'rgba(200,150,150,.3)'; g.lineWidth = .02; g.beginPath(); for (const d of [-.5, -.2, .1, .4]) { g.moveTo(0, 0); g.quadraticCurveTo(w * d, -h * .5, w * d * .3, -h); } g.stroke(); g.restore(); }; pt(-.62, .4, 1.1, '#fbf8f0', '#efd9d4'); pt(.62, .4, 1.1, '#f6f1e8', '#eccfcc'); pt(-.3, .46, 1.35, '#fdfbf4', '#f0dad6'); pt(.34, .46, 1.35, '#f8f4ea', '#edd2cf'); pt(0, .5, 1.5, '#fffdf7', '#f2dcd8'); g.restore(); }

const HAITANG = { in: '#f6dcc9', a: '#fdf1ed', b: '#f7d3d3', e: '#dd8f9b', sh: 'rgba(150,60,80,.28)', notch: .1, wide: 1.2, st: '#c9808a', an: '#cf9a45', bud: '#b94d63', cal: '#7a4a48' };
const MEI = { in: '#dfe3cb', a: '#fdfefe', b: '#f0f5f8', e: '#b3c9d8', sh: 'rgba(52,84,112,.3)', notch: .02, wide: 1.34, st: '#9fae9a', an: '#c8a75c', bud: '#8fb0c6', cal: '#5b6156' };
function stain(g, x, y, r, col, a, seed) { const q = rnd(seed); for (let i = 0; i < 5; i++) { const px = x + (q() - .5) * r, py = y + (q() - .5) * r * .7, z = r * (.5 + q() * .6); g.save(); g.globalAlpha = a; g.beginPath(); g.ellipse(px, py, z, z * .8, q() * 3, 0, 7); g.clip(); haze(g, px, py, z, z * .8, col, .8); g.globalAlpha = a * .5; g.drawImage(tint(col), px - z, py - z, 2 * z, 2 * z); g.restore(); } }

function botanics(g, turn) {
  const u = U, bx0 = X0, bx1 = X1, w = side;
  const layer = (k, fn) => { const [c, q] = mk(W * D, H * D); flat(q); fn(q); if (k !== turn) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = rgba(['#d5dee2', '#dbe3d9', '#ece2de', '#efe9d8'][k], .44); q.fillRect(0, 0, W, H); } g.save(); flat(g); g.clip(outline()); g.shadowColor = 'rgba(70,62,66,.34)'; g.shadowBlur = 12 * u * D; g.shadowOffsetX = 14 * u * D; g.shadowOffsetY = 12 * u * D; g.drawImage(c, 0, 0, W, H); g.restore(); g.drawImage(c, 0, 0, W, H); };
  // 左上：秋，银杏
  haze(g, w * .5, 40 * u, w * .8, 120 * u, F[3].wash, .3);
  layer(3, (q) => { const b = branch(q, [[-12, 30 * u], [w * .28, 16 * u], [w * .58, 30 * u], [w * .9, 14 * u], [w * 1.04, 20 * u]], 9 * u, 2.4 * u, '#7b6552', 3), b2 = branch(q, [[w * .22, 19 * u], [w * .32, 44 * u], [w * .36, 72 * u]], 4 * u, 1.6 * u, '#7b6552', 5);
    [[.12, 2.7, 24, .9, .3], [.2, 3.5, 28, .85, 0], [.34, 2.9, 27, .95, .55], [.45, 3.6, 25, .8, .1], [.5, 2.75, 31, .95, .2], [.62, 3.3, 28, .9, .7], [.72, 2.6, 25, .8, .1], [.8, 3.5, 29, .95, .3], [.93, 2.9, 24, .85, .5], [.97, 4.1, 20, .8, .1]].forEach(([t, a, r, s, k], i) => { const p = b(t); ginkgo(q, p[0], p[1], r * u, a, s, i + 1, k); });
    [[.55, 3.9, 24, .9, .2], [.98, 3.2, 30, .95, .5], [.95, 2.4, 26, .85, 0]].forEach(([t, a, r, s, k], i) => { const p = b2(t); ginkgo(q, p[0], p[1], r * u, a, s, i + 21, k); }); });
  // 左下：春，海棠
  haze(g, w * .4, H - 60 * u, w * .8, 130 * u, F[2].wash, .32);
  layer(2, (q) => { const y = H, b = branch(q, [[-14, y - 18 * u], [w * .2, y - 44 * u], [w * .42, y - 40 * u], [w * .66, y - 72 * u], [w * .97, y - 62 * u]], 12 * u, 2.6 * u, '#6d544c', 8), b2 = branch(q, [[w * .16, y - 40 * u], [w * .24, y - 84 * u], [w * .4, y - 112 * u], [w * .5, y - 134 * u]], 6 * u, 1.8 * u, '#6d544c', 9), b3 = branch(q, [[w * .5, y - 48 * u], [w * .66, y - 26 * u], [w * .84, y - 22 * u]], 4 * u, 1.5 * u, '#6d544c', 10);
    const pk = (f, t, a, l, r) => { const p = f(t), x = p[0] + Math.sin(a) * l * u, z = p[1] - Math.cos(a) * l * u; q.strokeStyle = '#a5705f'; q.lineWidth = 1.1 * u; q.lineCap = 'round'; q.beginPath(); q.moveTo(p[0], p[1]); q.quadraticCurveTo(p[0] + Math.sin(a) * l * .5 * u + 2 * u, p[1] - Math.cos(a) * l * .7 * u, x, z); q.stroke(); return [x, z]; };
    [[b, .3, -.7, 25], [b, .66, 1, 21], [b, .56, -.9, 23], [b, .9, .2, 24], [b2, .5, -1.1, 23], [b2, .9, 1.2, 22], [b3, .8, 2, 19], [b, .1, .5, 20]].forEach(([f, t, a, l]) => { const p = f(t); leaf(q, p[0], p[1], l * u, a, '#bccb9a', '#8aa673'); });
    [[b, .98, .9, 13, 8], [b, .97, .1, 17, 9], [b, .8, -.4, 22, 8], [b2, .99, .5, 14, 9], [b2, .97, -.3, 19, 8], [b2, .7, 1.2, 20, 7], [b3, .98, 1.7, 13, 8], [b3, .9, .7, 15, 7], [b, .4, -.2, 24, 8]].forEach(([f, t, a, l, r]) => { const p = pk(f, t, a, l); bud(q, p[0], p[1], r * u, a, HAITANG); });
    // 一簇一簇地开，簇与簇之间留空
    [[b, .2, [[-.9, 14, 15, .62], [.6, 17, 16, .78], [2.3, 9, 14, .55], [-.1, 6, 18, .92]]], [b, .56, [[-1.1, 15, 13, .55], [.9, 15, 15, .7], [.05, 13, 18, .9]]], [b, .8, [[1.5, 9, 12, .55], [.2, 7, 15, .82]]], [b2, .62, [[-1, 12, 13, .58], [.9, 9, 15, .84]]], [b2, .86, [[-.2, 4, 12, .7]]], [b3, .55, [[2.2, 9, 12, .6], [.4, 4, 14, .85]]]].forEach(([f, t, l], i) => l.forEach(([a, d, r, sq], j) => { const p = pk(f, t, a, d); flower(q, p[0], p[1], r * u, a * .8, sq, HAITANG, i * 7 + j + 2); })); });
  // 右上：冬，梅与雪
  haze(g, W - w * .4, 50 * u, w * .8, 130 * u, '#a9c0cf', .5);
  layer(0, (q) => { const x = (t) => W - w * t, b = branch(q, [[x(-.06), 14 * u], [x(.2), 40 * u], [x(.34), 32 * u], [x(.6), 62 * u], [x(.74), 50 * u], [x(.97), 66 * u]], 13 * u, 2.4 * u, '#5d5350', 13, [[.06, .3, 6 * u], [.38, .62, 5 * u], [.72, .88, 3.5 * u]]), b2 = branch(q, [[x(.3), 34 * u], [x(.42), 14 * u], [x(.62), 12 * u], [x(.8), -6 * u]], 5 * u, 1.5 * u, '#5d5350', 14, [[.35, .62, 3.4 * u]]), b3 = branch(q, [[x(.18), 38 * u], [x(.26), 78 * u], [x(.4), 96 * u], [x(.46), 126 * u]], 6 * u, 1.5 * u, '#5d5350', 15, [[.4, .66, 3.6 * u]]);
    [[b, .95, -.4, 8], [b, .84, .6, 7], [b2, .55, .4, 7], [b2, .8, -.6, 7], [b3, .97, 2.6, 8], [b3, .8, 1.6, 7], [b, .5, 2.4, 7]].forEach(([f, t, a, r]) => { const p = f(t); bud(q, p[0] + Math.sin(a) * 4 * u, p[1] - Math.cos(a) * 4 * u, r * u, a, MEI); });
    [[b, .34, 2, 6, 15], [b, .56, -2, 9, 16], [b, .68, 0, -5, 14], [b, .92, 2, -4, 13], [b3, .3, 4, 2, 15], [b3, .62, -6, 4, 14], [b2, .3, 0, 0, 12], [b, .16, -4, 10, 14]].forEach(([f, t, dx, dy, r], i) => { const p = f(t); flower(q, p[0] + dx * u, p[1] + dy * u, r * u, i * 1.3 % 3, .76 + (i % 3) * .1, MEI, i + 40); }); });
}

/* ---------- 名牌 ---------- */
const PL = LAB.PL;
const plateAt = (k) => LAB.at[k];
function coin(g, x, y, r, k, live) {
  g.save(); g.shadowColor = live ? 'rgba(60,54,48,.38)' : 'rgba(60,54,48,.2)'; g.shadowBlur = r * .3 * D; g.shadowOffsetX = r * .1 * D; g.shadowOffsetY = r * .14 * D; const f = F[k], a = live ? mix(f.mid, f.deep, .3) : f.pale, b = live ? f.deep : mix(f.wash, f.mid, .12), G = g.createLinearGradient(x - r, y - r, x + r, y + r); G.addColorStop(0, a); G.addColorStop(1, b); g.fillStyle = G; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore();
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.globalAlpha = live ? .3 : .16; g.drawImage(tint(f.deep), 30 * k, 40, 120, 120, x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1; g.restore();
  g.strokeStyle = live ? 'rgba(255,253,244,.75)' : rgba(f.deep, .3); g.lineWidth = Math.max(.8, r * .035); g.beginPath(); g.arc(x, y, r * .84, 0, 7); g.stroke(); g.fillStyle = live ? '#fffdf4' : mix(f.deep, f.ink, .35); g.font = `600 ${PL.fc}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(marks[k], x, y + PL.fc * .02);
}
function plates(g, turn) {
  for (let k = 0; k < 4; k++) { const [x, y] = plateAt(k), live = k === turn, { w, h, r } = PL, p = deckle([[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => [a / 40, b / 40]), .022, .1, 2.2, 50 + k * 7, .05); g.save(); g.scale(40, 40);
    dropShadow(g, p, 5 * U, 8 * U, 16 * U, `rgba(70,66,62,${live ? .3 : .16})`); g.globalAlpha = live ? 1 : .8; const G = g.createLinearGradient(x / 40, y / 40, (x + w) / 40, (y + h) / 40); G.addColorStop(0, live ? '#fffdf6' : '#f8f5ec'); G.addColorStop(1, live ? '#f6f0e2' : '#ece9df'); g.fillStyle = G; g.fill(p); g.lineWidth = .8 / 40; g.strokeStyle = `rgba(255,255,255,${live ? .8 : .35})`; g.stroke(p); g.save(); g.clip(p); g.scale(1 / 40, 1 / 40); grainOver(g, .4); g.restore(); g.restore();
    const cx = x + r + (h - 2 * r) / 2 + 2; if (live) { g.save(); g.scale(40, 40); g.clip(p); g.scale(1 / 40, 1 / 40); haze(g, cx - r * .5, y + h * .6, r * 3.6, h * 1.05, F[k].wash, .75); g.restore(); } coin(g, cx, y + h / 2, r, k, live);
    const tx = cx + r + PL.tg; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = live ? INK : '#544e47'; g.font = `600 ${PL.fs}px ${SERIF}`; g.fillText(names[k], tx, y + h * .45);
    const home = planes.filter((q) => q.k === k && q.home).length, m = PL.m, st = PL.st; for (let i = 0; i < (LAB.planeCount || 4); i++) { g.save(); g.translate(tx + m + i * st, y + h * .72); motif(g, k, m, i < home ? F[k].deep : rgba(live ? F[k].mid : F[k].mid, .34), i < home ? '#fffdf4' : null); g.restore(); }
    g.fillStyle = INK2; g.font = `500 ${PL.cf}px ${SERIF}`; g.textAlign = 'right'; g.fillText('归 ' + home, x + w - PL.pr, y + h * .72 + PL.cf * .36); }
}

/* ---------- 掷骰子：荷叶是按钮，骰子歇在旁边那片叶子上 ---------- */
const BTN = LAB.BTN, DIE = LAB.DIE;
function dieArt(g, x, y, s, val = 5, yaw = .62) {
  const c = Math.cos(yaw), n = Math.sin(yaw), T = [V.s, V.c], P = (a, b, z) => [x + (a * c - b * n) * s, y + ((a * n + b * c) * T[0] - z * T[1]) * s], faces = [[[-.5, -.5, 1], [.5, -.5, 1], [.5, .5, 1], [-.5, .5, 1]], [[-.5, .5, 1], [.5, .5, 1], [.5, .5, 0], [-.5, .5, 0]], [[.5, .5, 1], [.5, -.5, 1], [.5, -.5, 0], [.5, .5, 0]]], pal = [['#fffef8', '#f6f1e4'], ['#e9e1cf', '#d6ccb7'], ['#d3c9b6', '#bdb19c']], pp = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.27, .27], [.5, .5], [.73, .73]], 4: [[.27, .27], [.73, .73], [.27, .73], [.73, .27]], 5: [[.27, .27], [.73, .73], [.27, .73], [.73, .27], [.5, .5]], 6: [[.27, .24], [.27, .5], [.27, .76], [.73, .24], [.73, .5], [.73, .76]] }, pip = { 1: [1, 2, 3], 2: [2, 3, 1], 3: [3, 1, 2], 4: [4, 1, 5], 5: [5, 3, 1], 6: [6, 2, 3] }[val].map((n) => pp[n]);
  g.save(); g.shadowColor = 'rgba(30,52,42,.5)'; for (const [dx, dy, bl] of [[.55, .34, .5], [.14, .1, .16]]) { g.save(); g.shadowBlur = bl * s * D; g.shadowOffsetX = 6000 + dx * s * D; g.shadowOffsetY = dy * s * D; g.beginPath(); [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].forEach(([a, b], i) => { const q = P(a, b, .1); g[i ? 'lineTo' : 'moveTo'](q[0] - 6000 / D, q[1]); }); g.fill(); g.restore(); } g.restore();
  faces.forEach((f, i) => { const q = f.map((p) => P(...p)), G = g.createLinearGradient(...q[0], ...q[2]); G.addColorStop(0, pal[i][0]); G.addColorStop(1, pal[i][1]); g.beginPath(); q.forEach((p, j) => g[j ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fillStyle = g.strokeStyle = G; g.lineJoin = 'round'; g.lineWidth = s * .13; g.stroke(); g.fill(); g.save(); const ax = q[1][0] - q[0][0], ay = q[1][1] - q[0][1], bx = q[3][0] - q[0][0], by = q[3][1] - q[0][1]; g.transform(ax, ay, bx, by, q[0][0], q[0][1]); pip[i].forEach(([a, b]) => { const rr = pip[i].length === 1 ? .15 : .095; g.fillStyle = pip[i].length === 1 ? '#a84a56' : '#4a4d49'; g.beginPath(); g.arc(a, b, rr, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .03; g.beginPath(); g.arc(a, b, rr + .01, .2, 1.8); g.stroke(); }); g.restore(); });
  const e = [P(-.5, .5, 1), P(.5, .5, 1), P(.5, -.5, 1)]; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(.8, s * .035); g.lineJoin = 'round'; g.beginPath(); e.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke();
}
function corner(g, live, bare) {
  if (LAB.hideControls) return;
  const u = U; haze(g, BTN.x - 40 * u, BTN.y, side * .8, 130 * u, F[1].wash, .4);
  const stem = (x0, y0, x1, y1, x2, y2, w) => { g.strokeStyle = '#9db594'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke(); };
  stem(W - 6 * u, H + 10, W - 24 * u, H - 80 * u, W - 27 * u, H - 148 * u, 2.6 * u); lotusBud(g, W - 27 * u, H - 144 * u, 21 * u, .06);
  lotusLeaf(g, W - 8 * u, H - 6 * u, 60 * u, 44 * u, .4, 3, false, .75);
  lotusLeaf(g, DIE.x, DIE.y, DIE.rx, DIE.ry, 1.4, 7, false); if (LAB.auto || bare) return; lotusLeaf(g, BTN.x, BTN.y, BTN.rx, BTN.ry, 0, 4, live); if (!live) return;
  g.fillStyle = '#fffdf2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(24,58,42,.55)'; g.shadowBlur = 6 * D; g.font = `600 ${BTN.fs}px ${SERIF}`; g.fillText('掷骰', BTN.x, BTN.y); g.shadowColor = 'transparent'; g.shadowBlur = 0;
}

/* ---------- 纸飞机 ---------- */
const PS = .95, MODEL = { N: [.98, 0, .0], K: [-.4, 0, -.26], wing: (s) => ({ A: [-.78, .66 * s, .22], F: [-.62, .3 * s, .09], B: [-.56, .085 * s, .06] }) };
function planeArt(p, live) {
  const f = F[p.k], cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), cr = Math.cos(p.roll || 0), sr = Math.sin(p.roll || 0), cp = Math.cos(p.pitch || 0), sp0 = Math.sin(p.pitch || 0), w3 = ([a, b, c0]) => { const v = b * cr - c0 * sr, q = b * sr + c0 * cr, u = a * cp - q * sp0, w = a * sp0 + q * cp; return [(u * cs - v * sn) * PS * p.sz, (u * sn + v * cs) * PS * p.sz, w * PS * p.sz]; }, pj = (q) => [q[0] * S, (q[1] * V.s - q[2] * V.c) * S], size = Math.ceil(S * 3.2), [c, g] = mk(size * D, size * D), [c2, h] = mk(size * D, size * D); g.setTransform(D, 0, 0, D, size / 2 * D, size / 2 * D); h.setTransform(D, 0, 0, D, size / 2 * D, size / 2 * D);
  const gr = p.k === 1, lit = live ? mix(f.mid, '#ffffff', .3) : mix(gr ? f.mid : f.wash, '#ffffff', gr ? .3 : .34), mid = live ? mix(f.mid, f.deep, .42) : gr ? mix(f.mid, f.deep, .08) : mix(f.wash, f.mid, .55), dk = live ? mix(f.deep, f.ink, .5) : mix(f.mid, f.deep, gr ? .6 : .38), light = live || gr;
  const tone = (t) => t < .5 ? mix(dk, mid, t * 2) : mix(mid, lit, t * 2 - 1);
  const face = (a, b, d, bias = 0) => { const A = w3(a), B = w3(b), C = w3(d), u = B.map((v, i) => v - A[i]), v = C.map((q, i) => q - A[i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) * (n[2] < 0 ? -1 : 1); n = n.map((q) => q / l); const t = clamp((n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2] - .42) / .5 + bias), P = [A, B, C].map(pj), G = g.createLinearGradient(...P[0], (P[1][0] + P[2][0]) / 2, (P[1][1] + P[2][1]) / 2); G.addColorStop(0, tone(clamp(t + .12))); G.addColorStop(1, tone(clamp(t - .06))); g.beginPath(); P.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fillStyle = g.strokeStyle = G; g.lineJoin = 'round'; g.lineWidth = .5; g.stroke(); g.fill(); return P; };
  const M = MODEL, wings = [-1, 1].map(M.wing); // 先画中间的折沟，再画两翼
  wings.forEach((w) => face(M.N, w.B, M.K, -.25));
  wings.sort((a, b) => w3(a.A)[1] - w3(b.A)[1]).forEach((w) => { const s = Math.sign(w.A[1]); face(M.N, w.F, w.A, -.1); face(M.N, w.B, w.F, .16);
    // 印花
    const ctr = w3([-.36, .315 * s, .105]), q = pj(ctr), sl = .3 * s; g.save(); g.beginPath(); [M.N, w.A, w.F, w.B].map((z) => pj(w3(z))).forEach((z, j) => j ? g.lineTo(...z) : g.moveTo(...z)); g.closePath(); g.clip(); g.transform(cs * S, sn * V.s * S, -sn * S, (cs * V.s - sl * V.c) * S, q[0], q[1]); g.rotate(p.k === 3 ? -Math.PI / 2 : Math.PI / 2); if (p.k === 3) g.translate(0, -.03); motif(g, p.k, (p.k === 3 ? .21 : .19) * p.sz, light ? '#fffdf2' : mix(f.deep, f.ink, .15), p.k === 3 ? null : light ? f.deep : mix(f.wash, '#ffffff', .2)); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = .6; g.beginPath(); g.moveTo(...pj(w3(M.N))); g.lineTo(...pj(w3(w.F))); g.stroke();
    g.strokeStyle = 'rgba(255,254,248,.5)'; g.lineWidth = .6; g.beginPath(); g.moveTo(...pj(w3(w.B))); g.lineTo(...pj(w3(M.N))); g.stroke(); g.strokeStyle = 'rgba(255,254,248,.95)'; g.lineWidth = .9; g.beginPath(); g.moveTo(...pj(w3(M.N))); g.lineTo(...pj(w3(w.A))); g.stroke(); g.strokeStyle = rgba(dk, .5); g.lineWidth = .6; g.beginPath(); g.moveTo(...pj(w3(w.A))); g.lineTo(...pj(w3(w.F))); g.lineTo(...pj(w3(w.B))); g.stroke(); });
  // 影子：把每个点顺着光投到纸面
  const z0 = .16, sp = (m, lift) => { const q = w3(m), z = q[2] + lift; return [(q[0] + SH[0] * z) * S, (q[1] + SH[1] * z) * V.s * S]; }, lift = p.lift; const sd = (bl, al, lf) => { h.save(); h.shadowColor = `rgba(62,54,66,${al})`; h.shadowBlur = bl * S * D; h.shadowOffsetX = 6000; h.beginPath(); [M.N, wings[0].A, wings[0].B, wings[1].B, wings[1].A].map((m) => sp(m, lf)).forEach((q, i) => h[i ? 'lineTo' : 'moveTo'](q[0] - 6000 / D, q[1])); h.closePath(); h.fill(); h.restore(); };
  sd(.34, .34, lift + .12); sd(.12, .34, lift); return { c, c2, size };
}

const outline = () => { const p = new Path2D(), n = 24; for (let e = 0; e < 4; e++) for (let i = 0; i < n; i++) { const t = -.62 + 18.24 * i / n, q = [[t, -.62], [17.62, t], [17 - t, 17.62], [-.62, 17 - t]][e], z = V.P(q[0], q[1], 0); e + i ? p.lineTo(z[0], z[1]) : p.moveTo(z[0], z[1]); } p.closePath(); return p; };
const bloom = (g, x, y, r, k, l) => { if (k === 0 || k === 2) flower(g, x, y, r, .3, V.s, k ? HAITANG : MEI, 90 + k); else if (k === 1) lotusLeaf(g, x, y, r * .9, r * .9 * V.s, .5, 6, l); else for (let i = 0; i < 5; i++) ginkgo(g, x, y, r * .56, i * 1.2566, .9, i + 60, .2); };
return { bloom, F, S, D, V, SH, SUN, U, PAPER, INK, SERIF, mk, mix, rgba, clamp, flat, motif, haze, backdrop, paper, board, botanics, grainOver, plates, corner, dieArt, planeArt, BTN, DIE, X0, X1, side };
  }
