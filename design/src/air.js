  // 常规飞行棋棋盘，17 x 17 格：四角停机坪，十字跑道 52 格，四色循环，拐角是三角格。
  // 只写右上这四分之一，另外三份转 90 度得到。k 是颜色：0 蓝右上，1 绿右下，2 红左下，3 黄左上
  route() {
    const spin = (p, k) => { let [x, y] = p; for (let i = 0; i < k; i++) [x, y] = [17 - y, x]; return [x, y]; }, box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    const mid = (p) => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length], cell = (p, k, c) => { const q = p.map((v) => spin(v, k)); return { p: q, c: c ? spin(c, k) : mid(q), hit: -9 }; };
    const Q = [box(8, 0, 1, 2), box(9, 0, 1, 2), box(10, 0, 1, 2), [[11, 0], [13, 2], [11, 2]], box(11, 2, 2, 1), box(11, 3, 2, 1), [[11, 4], [13, 4], [11, 6]], [[13, 4], [13, 6], [11, 6]], box(13, 4, 1, 2), box(14, 4, 1, 2), [[15, 4], [17, 6], [15, 6]], box(15, 6, 2, 1), box(15, 7, 2, 1)];
    const ring = [], lane = [], core = [], bay = [], pads = [], start = [];
    for (let k = 0; k < 4; k++) {
      Q.forEach((p) => ring.push({ ...cell(p, k), k: ring.length % 4, tri: p.length === 3 })); lane.push([0, 1, 2, 3, 4].map((i) => cell(box(8, 2 + i, 1, 1), k)));
      core.push(cell([[7, 7], [10, 7], [8.5, 8.5]], k, [8.5, 7.62])); bay.push(cell(box(13.12, 0, 3.88, 3.88), k)); pads.push([[14.1, 1], [16, 1], [14.1, 2.9], [16, 2.9]].map((p) => spin(p, k))); start.push(spin([12.4, 0.6], k));
    }
    const idx = ringIndex, at = (k, s, n) => { const c = s < 0 ? pads[k][n || 0] : s === 0 ? start[k] : s <= 50 ? ring[idx(k, s)].c : s <= 55 ? lane[k][s - 51].c : core[k].c; return [c[0], c[1], 0.1]; };
    return { ring, lane, core, bay, pads, start, at, idx };
  }
  // 机位：坐在桌边稍微低头看，近大远小。整盘装进 box = [上, 高, 最宽]，cx 是中线
  sit(cx, box, tilt, far) {
    const e = (tilt * Math.PI) / 180, s = Math.sin(e), c = Math.cos(e), L = far, r = 9.12, hu = r * s * L * (1 / (L + r * c) + 1 / (L - r * c)), wu = (2 * r * L) / (L - r * c), S = Math.min(box[1] / hu, box[2] / wu), cy = box[0] + (box[1] - hu * S) / 2 + (r * s * L * S) / (L + r * c);
    return { S, s, c, L, cx, cy, P: (x, y, z) => { const q = L / (L - (y - 8.5) * c - (z || 0) * s); return [cx + (x - 8.5) * S * q, cy + ((y - 8.5) * s - (z || 0) * c) * S * q, q]; } };
  }
  layout(MODE) {
    const N = { names: ['老陈', '阿敏', '大伟', '小林'], marks: ['陈', '敏', '伟', '林'] };
    if (MODE === 'land') return { W: 844, H: 390, land: true, U: 0.6, V: this.sit(422, [9, 370, 520], 54, 46), PL: { w: 136, h: 52, r: 17.5, fs: 15.5, fc: 16.5, tg: 9, m: 4.5, st: 11.8, cf: 11, pr: 9 }, at: [[698, 80], [698, 142], [10, 142], [10, 80]], BTN: { x: 782, y: 334, rx: 48, ry: 42, fs: 22 }, DIE: { x: 700, y: 352, rx: 32, ry: 24, s: 22 }, ...N };
    if (MODE === 'port') return { W: 390, H: 844, land: true, U: 0.66, side: 150, V: this.sit(195, [152, 330, 380], 62, 74), PL: { w: 176, h: 56, r: 19, fs: 17, fc: 18, tg: 11, m: 5.4, st: 15, cf: 12.5, pr: 12 }, at: [[204, 88], [204, 492], [10, 492], [10, 88]], BTN: { x: 292, y: 716, rx: 76, ry: 67, fs: 34 }, DIE: { x: 138, y: 736, rx: 54, ry: 40, s: 38 }, ...N };
    return { W: 1280, H: 720, land: false, U: 1, auto: true, V: this.sit(640, [16, 676, 900], 54, 46), PL: { w: 184, h: 80, r: 25, fs: 20, fc: 24, tg: 13, m: 6, st: 15, cf: 13, pr: 13 }, at: [[1084, 176], [1084, 404], [12, 404], [12, 176]], BTN: { x: 0, y: 0, rx: 1, ry: 1, fs: 1 }, DIE: { x: 1176, y: 630, rx: 70, ry: 52, s: 46 }, ...N };
  }
  // 第一次要画时才准备：贴图、棋盘、花枝。静的东西每家的回合各画一张，存着反复用
  ready3() {
    const L = this.L, D = Math.min(L.auto ? 1.5 : 2.5, window.devicePixelRatio || 1), top = this.V.P(8.5, 17.6, 0)[2], St = L.V.S * top, m = St * 4.2, w = St * 18.24 + m * 2, R = this.R, planes = this.fleet;
    this.A = this.season({ ...L, R, planes, D }); this.T = this.season({ ...L, R, planes: [], D, W: w, H: w, V: { S: St, s: 1, c: 0, P: (x, y) => [m + (x + 0.62) * St, m + (y + 0.62) * St] }, side: 1 }); this.T.w = w; this.T.m = m; this.bases = {}; this.blooms = {}; this.sprites = new Map(); this.uiKey = '';
    // 四家的底图趁空先画好，轮到时不会卡一下
    const ahead = () => [2, 3, 0, 1].forEach((k, i) => setTimeout(() => { if (this.E && !this.E.dead) this.base3(k); }, 700 + i * 260));
    if (document.fonts && document.fonts.load) document.fonts.load("600 20px 'Noto Serif SC'", '陈敏伟林春夏秋冬掷骰').then(() => { this.bases = {}; this.uiKey = ''; ahead(); }).catch(() => {});
    ahead();
  }
  base3(turn) {
    if (this.bases[turn]) return this.bases[turn]; const A = this.A, T = this.T, { W, H } = this.L, D = A.D, V = this.V; if (!this.back) { const [c, g] = A.mk(W * D, H * D); A.flat(g); A.backdrop(g); A.grainOver(g, 0.22); this.back = c; }
    const [t, q] = T.mk(T.w * D, T.w * D); T.paper(q); T.board(q, turn); const [c, g] = A.mk(W * D, H * D); g.drawImage(this.back, 0, 0);
    // 把平铺的棋盘按远近一行一行贴上去
    const f = V.S * V.L, y0 = V.P(0, -4.7, 0)[1], y1 = Math.min(H, V.P(0, 21.7, 0)[1]), St = T.S, h = 1 / D; for (let y = y0; y < y1; y += h) { const d = y - V.cy, Y = (d * V.L) / (f * V.s + d * V.c), k = V.L / (V.L - Y * V.c), v = (T.m + (Y + 9.12) * St) * D, dv = Math.max(1, (h / (V.S * V.s * k)) * St * D); if (v < 0 || v + dv > t.height) continue; const w = (T.w / St) * V.S * k; g.drawImage(t, 0, v, t.width, dv, (V.cx - w / 2) * D, y * D, w * D, 1.6); }
    A.flat(g); A.botanics(g, turn); A.haze(g, W * 0.5, H * 1.045, W * 0.62, H * 0.1, '#f2f2ec', 0.85); return (this.bases[turn] = c);
  }
  // 名牌、荷叶按钮：内容变了才重画
  ui3() {
    const A = this.A, { W, H } = this.L, turn = this.lit, ph = this.state.phase, can = ph === 'roll', key = [turn, can, ph === 'choose', ...this.fleet.map((o) => (o.done ? 1 : 0))].join(''); if (key === this.uiKey) return this.uiC; const [c, g] = A.mk(W * A.D, H * A.D); A.flat(g); A.plates(g, turn); A.flat(g); A.corner(g, can, ph === 'choose'); this.uiKey = key; return (this.uiC = c);
  }
  sprite(o, live) {
    const sz = o.done ? 0.74 : 1, yaw = (Math.round((o.yaw / Math.PI) * 24) / 24) * Math.PI, free = o.fast && (Math.abs(o.pitch) > 0.02 || Math.abs(o.roll) > 0.02), lift = live ? 0.42 : 0.26; if (free) return { ...this.A.planeArt({ k: o.k4, yaw: o.yaw, pitch: o.pitch, roll: o.roll, lift, sz: 1 }, live), lift };
    const key = o.k4 + '|' + live + '|' + sz + '|' + (((Math.round(yaw * 100) % 628) + 628) % 628); let s = this.sprites.get(key); if (!s) { s = { ...this.A.planeArt({ k: o.k4, yaw, lift, sz }, live), lift }; this.sprites.set(key, s); if (this.sprites.size > 56) this.sprites.delete(this.sprites.keys().next().value); } return s;
  }
  paintAir() {
    const E = this.E, g = E.g, { W, H } = this.L, V = this.V; if (!this.A) this.ready3(); const A = this.A, F = A.F, turn = this.lit < 0 ? 1 : this.lit, dt = Math.min(0.05, E.t - (this.t0 || 0)); this.t0 = E.t;
    if (turn !== this.shown) { this.was = this.shown == null ? turn : this.shown; this.shown = turn; this.lamp = 0; } this.lamp = Math.min(1, this.lamp + (E.still() ? 1 : dt * 2.6));
    // 推近：只在飞航线、撞机、到家时靠过去一点
    const Z = this.lens, to = Z.on ? V.P(Z.on.x, Z.on.y, 0) : [W / 2, H / 2], k = E.still() ? 1 : 1 - Math.pow(0.02, dt); if (E.still()) this.falls.length = 0; Z.m += ((E.still() ? 1 : Z.on ? Z.want : 1) - Z.m) * k; Z.x += (to[0] - Z.x) * k; Z.y += (to[1] - Z.y) * k; const dx = Math.min(0, Math.max(W - W * Z.m, Z.x + (W / 2 - Z.x) * 0.55 - Z.x * Z.m)), dy = Math.min(0, Math.max(H - H * Z.m, Z.y + (H / 2 - Z.y) * 0.55 - Z.y * Z.m));
    g.save(); g.translate(dx, dy); g.scale(Z.m, Z.m); g.drawImage(this.base3(this.lamp < 1 ? this.was : turn), 0, 0, W, H); if (this.lamp < 1) { g.globalAlpha = this.lamp * this.lamp * (3 - 2 * this.lamp); g.drawImage(this.base3(turn), 0, 0, W, H); g.globalAlpha = 1; }
    const area = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => { const z = V.P(q[0], q[1], 0); i ? g.lineTo(z[0], z[1]) : g.moveTo(z[0], z[1]); }); g.closePath(); g.fill(); };
    [...this.R.ring, ...this.R.lane.flat()].forEach((c) => { const a = 1 - (E.t - c.hit) / 0.6; if (a > 0 && c.hit > 0) area(c.p, 'rgba(255,253,244,' + a * 0.7 + ')'); });
    this.marks.forEach((m) => { const p = V.P(m.x, m.y, 0), r = V.S * p[2] * (0.62 + Math.sin(E.t * 3) * 0.04); g.lineWidth = 3; g.strokeStyle = 'rgba(255,253,244,.95)'; g.beginPath(); g.ellipse(p[0], p[1], r, r * V.s, 0, 0, 7); g.stroke(); g.lineWidth = 1.4; g.strokeStyle = F[m.k].deep; g.setLineDash([4, 3.4]); g.stroke(); g.setLineDash([]); });
    const heap = {}; this.fleet.forEach((o) => { o.dx = 0; if (o.fast || o.s < 0 || o.s >= 56) return; const q = o.k4 + ':' + o.s; (heap[q] = heap[q] || []).push(o); }); Object.values(heap).forEach((l) => l.length > 1 && l.forEach((o, i) => { o.dx = (i - (l.length - 1) / 2) * 0.55; }));
    const list = this.fleet.map((o) => { const live = o.k4 === turn, s = this.sprite(o, live), up = Math.max(0, o.z - 0.1) + (live && !o.done ? Math.sin(E.t * 1.1 + o.n * 2.3 + o.k4) * 0.035 : 0), x = o.x + o.dx, p = V.P(x, o.y, 0), q = V.P(x, o.y, s.lift + up); return { o, s, up, p, q, d: o.y + (o.fast ? 30 : 0) }; }).sort((a, b) => a.d - b.d);
    // 到家的停机位上，开出这一季的花
    this.fleet.forEach((o) => { if (!o.done) return; const live = o.k4 === turn, key = o.k4 + '' + live, z = V.S * 2.4, p = V.P(o.x, o.y, 0); let c = this.blooms[key]; if (!c) { const [a, q] = A.mk(z * A.D, z * A.D); A.flat(q); A.bloom(q, z / 2, z / 2, V.S * 0.82, o.k4, live); c = this.blooms[key] = a; } const t = Math.min(1, Math.max(0, (E.t - (o.since || -9)) / 0.9)), w = z * p[2] * (1 - Math.pow(1 - t, 3)); g.drawImage(c, p[0] - w / 2, p[1] - w / 2, w, w); });
    list.forEach(({ s, up, p }) => { const w = s.size * p[2]; g.globalAlpha = 1 / (1 + Math.max(0, up) * 0.7); g.drawImage(s.c2, p[0] - w / 2 + up * A.SH[0] * V.S, p[1] - w / 2 + up * A.SH[1] * V.S * V.s, w, w); }); g.globalAlpha = 1;
    this.petal(g, dt, false); list.forEach(({ o, s, q }) => { const w = s.size * q[2], hot = this.hot.includes(o); if (hot) { const h = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], w * 0.42); h.addColorStop(0, 'rgba(255,250,226,' + (0.75 + Math.sin(E.t * 4) * 0.2) + ')'); h.addColorStop(1, 'rgba(255,250,226,0)'); g.fillStyle = h; g.fillRect(q[0] - w / 2, q[1] - w / 2, w, w); } g.drawImage(s.c, q[0] - w / 2, q[1] - w / 2, w, w);
      if (o.shield) { g.strokeStyle = 'rgba(255,253,244,.9)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(q[0], q[1], w * 0.3, w * 0.25, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(214,232,236,.32)'; g.fill(); } });
    this.petal(g, 0, true); list.forEach(({ o, q }) => { if (this.hot.includes(o)) { const r = Math.max(9, V.S * 0.4), x = q[0] + V.S * 0.72, y = q[1] - V.S * 0.7; g.fillStyle = '#fffdf4'; g.beginPath(); g.arc(x, y, r + 1.4, 0, 7); g.fill(); g.fillStyle = F[o.k4].deep; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fffdf4'; g.font = '700 ' + r * 1.4 + 'px ' + A.SERIF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.n + 1, x, y + 0.5); } });
    g.restore(); g.globalAlpha = Math.max(0, 1 - (Z.m - 1) * 4); g.drawImage(this.ui3(), 0, 0, W, H); g.globalAlpha = 1;
    // 骰子永远在右下那片荷叶上
    if (this.L.hideControls) return;
    const B = A.DIE, Q = this.dice, v = Q ? Q.v : this.lastV || 5; let x = B.x, y = B.y + 1, yaw = 0.62, n = v; if (Q && Q.k < 1) { const t = Q.k, h = Math.abs(Math.sin(t * Math.PI * 2.4)) * (1 - t); y -= h * B.s * 2.6; x -= (1 - t) * (1 - t) * B.s * 1.6; yaw += (1 - t) * 9; n = t > 0.82 ? v : 1 + (Math.floor(t * 17) + v) % 6; } g.globalAlpha = Math.max(0, 1 - (Z.m - 1) * 4); A.dieArt(g, x, y, B.s, n, yaw); g.globalAlpha = 1;
  }
  // 花瓣：起飞、到家、飞过航线时落几片自己那个季节的
  shed(x, y, z, k, n, pow) { if (this.E.still()) return; const p = this.V.P(x, y, z); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (0.3 + Math.random()) * (pow || 1) * this.V.S; this.falls.push({ x: p[0], y: p[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - v * 0.7, r: Math.random() * 6, w: (Math.random() - 0.5) * 3, s: this.V.S * (0.13 + Math.random() * 0.13), k, life: 1.3 + Math.random() * 1.1, top: Math.random() > 0.4 }); } }
  petal(g, dt, top) { if (dt) { this.falls.forEach((f) => { f.life -= dt; f.x += (f.vx + Math.sin(f.life * 4 + f.r) * 9) * dt; f.y += f.vy * dt; f.vx *= 0.985; f.vy = f.vy * 0.97 + 26 * dt; f.r += f.w * dt; }); this.falls = this.falls.filter((f) => f.life > 0); } this.falls.forEach((f) => { if (f.top !== top) return; g.save(); g.globalAlpha = Math.min(1, f.life * 1.4); g.translate(f.x, f.y); g.rotate(f.r); g.scale(1, 0.72); this.A.motif(g, f.k, f.s, this.A.F[f.k].mid, null); g.restore(); }); }
