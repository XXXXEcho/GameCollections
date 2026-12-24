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
    const idx = (k, s) => (13 * k + 2 + s) % 52, at = (k, s, n) => { const c = s < 0 ? pads[k][n || 0] : s === 0 ? start[k] : s <= 50 ? ring[idx(k, s)].c : s <= 55 ? lane[k][s - 51].c : core[k].c; return [c[0], c[1], 0.1]; };
    return { ring, lane, core, bay, pads, start, at, idx };
  }
  mesh(E, list) {
    const V = E.eye, out = [];
    list.forEach((f) => {
      const p = f.p, a = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], b = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
      let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...n) || 1; n = n.map((v) => v / l); let face = n[0] * V[0] + n[1] * V[1] + n[2] * V[2]; if (face < 0) { if (!f.two) return; n = n.map((v) => -v); }
      let d = 0; p.forEach((q) => { d += (q[0] * V[0] + q[1] * V[1] + q[2] * V[2]) * 1.63; }); out.push({ d: d / p.length + (f.lift || 0), f, s: Math.round(Math.max(0.7, Math.min(1.1, 0.8 + 0.26 * n[2] + 0.1 * n[1] - 0.05 * n[0])) * 25) / 25 });
    });
    out.sort((a, b) => a.d - b.d).forEach((o) => E.poly(o.f.p.map((q) => E.P(q[0], q[1], q[2])), E.shade(o.f.c, o.s)));
  }
  plane(E, o, k, hot) {
    const C = this.K4[k], sc = 1.12 * (o.k || 1), cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), cr = Math.cos(o.roll), sr = Math.sin(o.roll);
    const T = (f, r, u) => { const r1 = r * cr - u * sr, u1 = r * sr + u * cr, f2 = f * cp - u1 * sp, u2 = f * sp + u1 * cp; return [o.x + (f2 * cy - r1 * sy) * sc, o.y + (f2 * sy + r1 * cy) * sc, o.z + (u2 + 0.13) * sc]; };
    const L = [], N = 8, tube = (S, c, up, sq) => { for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < N; j++) { const a = (j / N) * E.TAU, b = ((j + 1) / N) * E.TAU, g = (s, t) => T(s[0], Math.cos(t) * s[1], up + Math.sin(t) * s[1] * sq + (s[2] || 0)); L.push({ p: [g(S[i], a), g(S[i + 1], a), g(S[i + 1], b), g(S[i], b)].reverse(), c: typeof c === 'function' ? c(i, j) : c }); } };
    tube([[-0.5, 0.025, 0.07], [-0.36, 0.08, 0.03], [-0.12, 0.15], [0.16, 0.17], [0.34, 0.14], [0.42, 0.09], [0.44, 0.001]], (i, j) => (i === 4 || i === 5 ? '#fff6e2' : j > 3 ? '#fff6e2' : C.bg), 0, 1);
    tube([[-0.12, 0.001], [-0.07, 0.075], [0.06, 0.1], [0.18, 0.07], [0.22, 0.001]], '#2b5d86', 0.13, 0.95);
    const slab = (P0, th, c) => { const n = P0.length, up = P0.map((p) => T(p[0], p[1], p[2] + th)), dn = P0.map((p) => T(p[0], p[1], p[2])); L.push({ p: up, c, two: true, lift: 0.02 }); L.push({ p: dn, c: C.dark, two: true, lift: -0.02 }); for (let i = 0; i < n; i++) L.push({ p: [dn[i], dn[(i + 1) % n], up[(i + 1) % n], up[i]], c, two: true }); };
    [1, -1].forEach((s) => { slab([[0.2, s * 0.1, -0.03], [0.14, s * 0.6, 0.05], [-0.02, s * 0.6, 0.05], [-0.1, s * 0.1, -0.03]], 0.03, C.lite); slab([[0.157, s * 0.44, 0.024], [0.14, s * 0.6, 0.055], [-0.02, s * 0.6, 0.055], [-0.045, s * 0.44, 0.024]], 0.032, '#fff6e2'); slab([[-0.34, s * 0.03, 0.05], [-0.39, s * 0.24, 0.08], [-0.49, s * 0.24, 0.08], [-0.48, s * 0.03, 0.05]], 0.022, C.lite); });
    L.push({ p: [T(-0.3, 0, 0.09), T(-0.42, 0, 0.32), T(-0.53, 0, 0.32), T(-0.5, 0, 0.08)], c: C.bg, two: true, lift: 0.03 }); L.push({ p: [T(-0.385, 0, 0.255), T(-0.42, 0, 0.32), T(-0.53, 0, 0.32), T(-0.52, 0, 0.255)], c: '#fff6e2', two: true, lift: 0.05 });
    const h = Math.max(0, o.z - 0.1); E.shadow(o.x + h * 0.25, o.y + h * 0.1, 0.34 * sc, 0.3 / (1 + h * 0.7), 0.09);
    if (hot) { const p = E.P(o.x, o.y, 0.1), q = E.S * (0.78 + Math.sin(E.t * 5) * 0.05); E.g.lineWidth = E.S * 0.13; E.g.strokeStyle = C.dark; E.g.beginPath(); E.g.ellipse(p[0], p[1], q, q * E.el, 0, 0, E.TAU); E.g.stroke(); E.g.lineWidth = E.S * 0.07; E.g.strokeStyle = '#fff'; E.g.stroke(); }
    this.mesh(E, L);
    const a = T(0.46, 0, 0), e = E.t * 34, g = E.g; const disc = Array.from({ length: 16 }, (_, i) => E.P(...T(0.46, Math.cos((i / 16) * E.TAU) * 0.25, Math.sin((i / 16) * E.TAU) * 0.25)));
    if (o.fast) { g.globalAlpha = 0.3; E.poly(disc, '#ffffff'); g.globalAlpha = 1; } else { const t = o.idle ? 0.6 + k : e * 0.4; E.line([E.P(...T(0.46, Math.cos(t) * 0.24, Math.sin(t) * 0.24)), E.P(...T(0.46, -Math.cos(t) * 0.24, -Math.sin(t) * 0.24))], '#4a3b3a', E.S * 0.05); }
    E.oval(E.P(...a), E.S * 0.055, E.S * 0.055, '#ffcf3f');
    if (o.shield) { const p = E.P(o.x, o.y, o.z + 0.15), r = E.S * 0.82; g.globalAlpha = 0.24 + Math.sin(E.t * 4) * 0.06; E.oval(p, r, r * 0.8, '#bdf3ff'); g.globalAlpha = 0.9; g.strokeStyle = '#e9fdff'; g.lineWidth = E.S * 0.035; g.beginPath(); g.ellipse(p[0], p[1], r, r * 0.8, 0, 0, E.TAU); g.stroke(); g.globalAlpha = 1; }
  }
  // 平放在棋盘上的小飞机图案，指向 a
  mark(E, x, y, a, r, c) {
    const F = [[0.95, 0], [0.6, 0.12], [0.22, 0.14], [-0.12, 0.86], [-0.34, 0.86], [-0.2, 0.13], [-0.58, 0.1], [-0.74, 0.38], [-0.9, 0.38], [-0.8, 0]], q = [...F, ...F.slice(1, -1).reverse().map((p) => [p[0], -p[1]])], s = Math.sin(a), k = Math.cos(a);
    E.poly(q.map((p) => E.P(x + (p[0] * k - p[1] * s) * r, y + (p[0] * s + p[1] * k) * r, 0.08)), c);
  }
  chip(E, c, r, col) { const p = E.P(c[0], c[1], 0.075), R = r * E.S * Math.SQRT2; E.oval(p, R, R * E.el, col || '#fffdf6'); }
  slot(E, cell, C, z) {
    const m = [cell.p.reduce((a, q) => a + q[0], 0) / cell.p.length, cell.p.reduce((a, q) => a + q[1], 0) / cell.p.length], at = (h, f) => cell.p.map((q) => E.P(m[0] + (q[0] - m[0]) * f, m[1] + (q[1] - m[1]) * f, h));
    E.poly(at(0, 0.955), C.dark); E.poly(at(z || 0.07, 0.955), C.bg); const a = 1 - (E.t - cell.hit) / 0.55; if (a > 0) { E.g.globalAlpha = a * 0.7; E.poly(at(z || 0.07, 0.955), '#fff'); E.g.globalAlpha = 1; }
  }
  paintBoard(E) {
    const R = this.R, S = E.S, g = E.g, K = this.K4, rim = [], N = 6, a0 = -0.42, a1 = 17.42, r0 = 0.8;
    [[a1 - r0, a0 + r0, -90], [a1 - r0, a1 - r0, 0], [a0 + r0, a1 - r0, 90], [a0 + r0, a0 + r0, 180]].forEach(([x, y, d]) => { for (let i = 0; i <= N; i++) { const t = ((d + (i / N) * 90) * Math.PI) / 180; rim.push([x + Math.cos(t) * r0, y + Math.sin(t) * r0]); } });
    const ply = (z, c, f) => E.poly(rim.map((p) => E.P(8.5 + (p[0] - 8.5) * (f || 1), 8.5 + (p[1] - 8.5) * (f || 1), z)), c);
    g.globalAlpha = 0.16; ply(-1.5, '#174a78', 1.01); g.globalAlpha = 1; for (let z = -0.62; z < -0.02; z += 0.06) ply(z, z < -0.3 ? '#7fb0cf' : '#a9cfe4'); ply(0, '#ffffff'); ply(0.002, '#f6f3e6', 0.985);
    R.bay.forEach((b, k) => { const on = this.lit === k; this.slot(E, b, K[k], 0.09); if (on) { const q = b.p.map((p) => E.P(p[0], p[1], 0.1)); g.strokeStyle = '#fff'; g.lineWidth = S * (0.13 + Math.sin(E.t * 4) * 0.03); g.lineJoin = 'round'; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.stroke(); }
      R.pads[k].forEach((p) => { this.chip(E, p, 0.72, K[k].dark); this.chip(E, p, 0.66); this.mark(E, p[0], p[1], ((k * 90 + 180) * Math.PI) / 180, 0.46, K[k].tile); }); });
    // 四条航线：直飞对面，横穿对家的终点跑道
    K.forEach((C, k) => { const a = R.ring[R.idx(k, 18)].c, b = R.ring[R.idx(k, 30)].c, on = this.lit === k, L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], f = on ? (E.t * 0.9) % 0.4 : 0; for (let d = 0.62 + f; d < L - 0.7; d += 0.4) E.line([E.P(a[0] + u[0] * d, a[1] + u[1] * d, 0.01), E.P(a[0] + u[0] * (d + 0.17), a[1] + u[1] * (d + 0.17), 0.01)], C.bg, S * 0.11); [0.27, 0.73].forEach((t) => this.mark(E, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(u[1], u[0]), 0.42, C.bg)); });
    K.forEach((C, k) => { const s = R.start[k], h = ((k * 90 + 90) * Math.PI) / 180; this.chip(E, s, 0.47, C.bg); this.chip(E, s, 0.38); this.mark(E, s[0], s[1], h, 0.3, C.bg); });
    R.ring.forEach((c, i) => { this.slot(E, c, K[c.k]); this.chip(E, c.c, c.tri ? 0.4 : 0.37); });
    R.lane.forEach((l, k) => l.forEach((c) => { this.slot(E, c, K[k]); this.chip(E, c.c, 0.33); }));
    R.core.forEach((c, k) => { this.slot(E, c, K[k], 0.09); this.chip(E, c.c, 0.44); this.mark(E, c.c[0], c.c[1], ((k * 90 + 90) * Math.PI) / 180, 0.36, K[k].bg); });
    K.forEach((C, k) => { const e = R.ring[13 * k].c, a = ((k * 90 + 90) * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], q = (f, w) => E.P(e[0] + u[0] * f + v[0] * w, e[1] + u[1] * f + v[1] * w, 0.08); E.poly([q(0.27, 0), q(0.02, 0.25), q(0.02, 0.09), q(-0.25, 0.09), q(-0.25, -0.09), q(0.02, -0.09), q(0.02, -0.25)], C.bg); const f = R.ring[R.idx(k, 18)].c, t = R.ring[R.idx(k, 30)].c; this.mark(E, f[0], f[1], Math.atan2(t[1] - f[1], t[0] - f[0]), 0.32, C.bg); });
  }
  paintSky() {
    const E = this.E, g = E.g, W = E.W, H = E.H, S = E.S, s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#4fa9e2'); s.addColorStop(1, '#bfe6f5'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    // 天空只在棋盘四周留几朵慢云，不抢棋盘
    const u = Math.max(W, H) / 10; [[0.02, 0.5, 1.5], [0.98, 0.56, 1.7], [0.1, 1.0, 2.1], [0.9, 1.02, 2.2], [0.5, 1.04, 2.3], [0.16, 0.05, 1], [0.86, 0.02, 1.1]].forEach(([x, y, k], i) => E.cloud(W * x + Math.sin(E.t * 0.15 + i * 2) * u * 0.22, H * y, u * k * 0.62, 0.62, '#fff'));
    this.paintBoard(E);
    this.marks.forEach((m) => { const C = this.K4[m.k], p = E.P(m.x, m.y, 0.09), r = S * (0.62 + Math.sin(E.t * 5) * 0.05); g.lineWidth = S * 0.17; g.strokeStyle = C.dark; g.beginPath(); g.ellipse(p[0], p[1], r, r * E.el, 0, 0, E.TAU); g.stroke(); g.lineWidth = S * 0.09; g.strokeStyle = '#fff'; g.stroke(); });
    // 同色停在一格时错开一点，看得出是几架
    const heap = {}; this.fleet.forEach((o) => { o.dx = 0; if (o.fast || o.s < 0 || o.s >= 56) return; const k = o.k4 + ':' + o.s; (heap[k] = heap[k] || []).push(o); }); Object.values(heap).forEach((l) => l.length > 1 && l.forEach((o, i) => { o.dx = (i - (l.length - 1) / 2) * (o.s === 0 ? 0.62 : 0.5); }));
    this.fleet.filter((o) => !o.gone).map((o) => ({ o, d: E.depth(o.x, o.y) + (o.fast ? 30 : 0) })).sort((a, b) => a.d - b.d).forEach(({ o }) => { const hot = this.hot.includes(o); this.plane(E, { ...o, x: o.x + (o.dx || 0) }, o.k4, hot); const p = E.P(o.x + (o.dx || 0), o.y, o.z + 0.1);
      if (o.done) { const q = [p[0] + S * 0.5, p[1] - S * 0.42], r = S * 0.36; E.oval(q, r, r, '#fff'); g.fillStyle = '#f0a400'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * E.TAU - Math.PI / 2, w = r * (i % 2 ? 0.36 : 0.82); g.lineTo(q[0] + Math.cos(a) * w, q[1] + Math.sin(a) * w); } g.fill(); }
      if (hot) { const r = Math.max(8.5, S * 0.4), q = [p[0] + S * 0.62, p[1] - S * 0.55]; E.oval(q, r + 1.5, r + 1.5, '#fff'); E.oval(q, r, r, this.K4[o.k4].dark); g.fillStyle = '#fff'; g.font = '900 ' + r * 1.45 + "px 'Noto Sans SC',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.n + 1, q[0], q[1] + 0.5); } });
    this.trail = this.trail.filter((t) => E.t - t.t < 1.3); this.trail.forEach((t) => { const a = (E.t - t.t) / 1.3, p = E.P(t.x, t.y, t.z); g.globalAlpha = (1 - a) * 0.75; E.oval(p, S * (0.09 + a * 0.2) * t.w, S * (0.08 + a * 0.17) * t.w, t.c); }); g.globalAlpha = 1;
    if (this.chute) { const c = this.chute, p = E.P(c.x, c.y, c.z), sw = Math.sin(E.t * 3) * S * 0.12, k = S * 0.95, C = this.K4[c.k]; for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : C.bg; const a0 = Math.PI + (i / 6) * Math.PI, a1 = Math.PI + ((i + 1) / 6) * Math.PI, u = [p[0] + sw, p[1] - k * 1.25]; g.beginPath(); g.moveTo(u[0] + Math.cos(a0) * k, u[1] + Math.sin(a0) * k * 0.02); g.quadraticCurveTo(u[0] + Math.cos(a0) * k * 0.7, u[1] - k * 0.92, u[0], u[1] - k * 0.92); g.quadraticCurveTo(u[0] + Math.cos(a1) * k * 0.7, u[1] - k * 0.92, u[0] + Math.cos(a1) * k, u[1]); g.closePath(); g.fill(); } [-1, -0.34, 0.34, 1].forEach((u) => E.line([[p[0] + sw + u * k, p[1] - k * 1.25], [p[0], p[1] - k * 0.3]], '#fff', 1.3)); E.oval([p[0], p[1] - k * 0.22], k * 0.2, k * 0.2, '#ffd9b5'); E.oval([p[0], p[1] + k * 0.05], k * 0.19, k * 0.2, C.bg); E.oval([p[0], p[1] - k * 0.32], k * 0.21, k * 0.12, C.dark); E.oval([p[0], p[1] - k * 0.24], k * 0.17, k * 0.055, '#2b5d86'); }
    // 大屏两侧空间够，请四位玩家站到自己的停机坪旁边
    if (this.stand) this.P4.forEach((p) => { const [x, y, k] = this.stand[p.k], F = Object.create(E), t = p.say; F.S = k; F.el = 0.4; F.P = (a, b, z) => [x, y - (z || 0) * k * 1.2]; F.shadow = () => {}; F.drum = () => {}; E.oval([x, y + k * 0.02], k * 0.34, k * 0.1, 'rgba(18,48,79,.22)'); p.say = ''; const on = p.on; p.on = on || p.cheer; this.hero(F, p, 0, 0, p.jump || 0, 0, true); p.on = on; p.say = t; });
    if (this.dice) { const D = this.dice, [cx, cy, q] = this.throwAt[D.k4], t = D.k, e = 1 - Math.pow(1 - t, 3); g.globalAlpha = D.a; E.oval([cx, cy + q * 0.62], q * 0.8, q * 0.3, 'rgba(20,40,90,.28)'); E.die(cx, cy - Math.abs(Math.sin(t * Math.PI * 2.6)) * (1 - t) * q * 1.5, q, D.v, (1 - e) * 16, -0.1); g.globalAlpha = 1; }
  }
