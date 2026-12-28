  // ---- 藏式墙：上窄下宽，黑色梯形窗套，墙头一道深红边玛草，彩色香布 ----
  // tb：收分的墙体。[u0,u1,v0,v1] 是墙脚，t 是墙头每边往里收多少；返回在墙面上点位置的函数
  tb(E, F, u0, u1, v0, v1, z0, z1, t, c, top) {
    const q = F.q, sh = E.shade, k = (z) => (t * (z - z0)) / (z1 - z0);
    E.poly([q(u0, v1, z0), q(u1, v1, z0), q(u1 - t, v1 - t, z1), q(u0 + t, v1 - t, z1)], sh(c, F.FV + 0.07)); E.poly([q(u1, v0, z0), q(u1, v1, z0), q(u1 - t, v1 - t, z1), q(u1 - t, v0 + t, z1)], sh(c, F.FU + 0.05));
    E.poly([q(u0 + t, v0 + t, z1), q(u1 - t, v0 + t, z1), q(u1 - t, v1 - t, z1), q(u0 + t, v1 - t, z1)], top || sh(c, 1));
    return { a: (u, z) => q(u, v1 - k(z) + 0.004, z), b: (v, z) => q(u1 - k(z) + 0.004, v, z), u0, u1, v0, v1, z0, z1, t, k };
  }
  // 墙头的边玛草：深红一道，压白点和檐口
  pema(E, W, h, c, dots) {
    const z1 = W.z1, z0 = z1 - h, sh = E.shade, A = (z, u) => W.a(u, z), B = (z, v) => W.b(v, z), k0 = W.k(z0), k1 = W.k(z1);
    E.poly([A(z0, W.u0 + k0), A(z0, W.u1 - k0), A(z1, W.u1 - k1), A(z1, W.u0 + k1)], sh(c, 0.95)); E.poly([B(z0, W.v0 + k0), B(z0, W.v1 - k0), B(z1, W.v1 - k1), B(z1, W.v0 + k1)], sh(c, 0.76));
    if (dots) { const n = Math.max(2, Math.round((W.u1 - W.u0) / 0.13)), m = Math.max(2, Math.round((W.v1 - W.v0) / 0.13)), r = E.S * 0.017; for (let i = 0; i < n; i++) E.oval(A((z0 + z1) / 2, W.u0 + k1 + ((W.u1 - W.u0 - 2 * k1) * (i + 0.5)) / n), r, r, '#fff3da'); for (let i = 0; i < m; i++) E.oval(B((z0 + z1) / 2, W.v0 + k1 + ((W.v1 - W.v0 - 2 * k1) * (i + 0.5)) / m), r, r, '#e8d5bb'); }
    E.line([A(z1, W.u0 + k1), A(z1, W.u1 - k1), B(z1, W.v0 + k1)], '#fff3da', E.S * 0.028); E.line([A(z0, W.u0 + k0), A(z0, W.u1 - k0), B(z0, W.v0 + k0)], '#fff3da', E.S * 0.016);
  }
  // 窗：side 为真画在右侧墙上。黑窗套上窄下宽，窗楣伸出来，挂一条打褶的香布
  pane3(E, W, m, z, w, h, side, lit, plain) {
    const f = side ? W.b : W.a, S = E.S, d = side ? 0.86 : 1, s = side ? -1 : 1, quad = (a, b, za, zb, c) => E.poly([f(m - a, za), f(m + a, za), f(m + b, zb), f(m - b, zb)], c), sh = E.shade;
    quad(w * 0.86, w * 0.66, z - h * 0.14, z + h * 1.06, sh('#3b2b30', d)); quad(w * 0.46, w * 0.44, z, z + h * 0.9, lit ? '#ffd873' : sh('#6d8fa0', d)); E.line([f(m, z), f(m, z + h * 0.9)], sh('#a8552f', d), S * 0.018); if (h > 0.13) E.line([f(m - w * 0.45, z + h * 0.45), f(m + w * 0.45, z + h * 0.45)], sh('#a8552f', d), S * 0.014);
    if (!plain) { const y = z + h * 1.06; quad(w * 0.84, w * 0.84, y - h * 0.24, y, sh('#fffaf0', d)); E.line([f(m - w * 0.84, y - h * 0.24), f(m + w * 0.84, y - h * 0.24)], sh('#3f7fc0', d), S * 0.02); E.line([f(m - w * 0.88, y), f(m + w * 0.88, y)], sh('#b5452f', d), S * 0.034); }
  }
  // 门：黑门套、红门、彩色门帘
  door3(E, W, m, w, h, z, cloth) {
    const f = W.a, S = E.S, quad = (a, b, za, zb, c) => E.poly([f(m - a, za), f(m + a, za), f(m + b, zb), f(m - b, zb)], c); quad(w * 0.86, w * 0.7, z, z + h * 1.08, '#3b2b30'); quad(w * 0.52, w * 0.5, z, z + h * 0.94, '#a63a2a'); E.line([f(m, z), f(m, z + h * 0.94)], '#6f2219', S * 0.016); [-0.25, 0.25].forEach((a) => E.oval(f(m + w * a, z + h * 0.42), S * 0.014, S * 0.014, '#f4c95a'));
    quad(w * 0.92, w * 0.92, z + h * 0.78, z + h * 1.1, cloth || '#fffaf0'); E.line([f(m - w * 0.92, z + h * 0.78), f(m + w * 0.92, z + h * 0.78)], '#3f7fc0', S * 0.022); E.line([f(m - w * 0.98, z + h * 1.1), f(m + w * 0.98, z + h * 1.1)], '#c98f1e', S * 0.036);
  }
  // 经幡：蓝、白、红、绿、黄，从 a 荡到 b；a、b 是画面上的点
  flags(E, a, b, sag, size) {
    const n = Math.max(5, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (E.S * size * 1.5))), c = ['#3f7fd0', '#ffffff', '#dd4433', '#3f9e54', '#f2c12e'], at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * sag * E.S], s = E.S * size, l = []; for (let i = 0; i <= 14; i++) l.push(at(i / 14)); E.line(l, '#7a6a5a', E.S * 0.012);
    for (let i = 0; i < n; i++) { const p = at((i + 0.18) / n), q = at((i + 0.86) / n); E.poly([p, q, [q[0] - s * 0.05, q[1] + s], [p[0] - s * 0.05, p[1] + s]], c[i % 5]); }
  }
  house(E, c, night) {
    const [px, py] = c.plot, F = E.frame(px, py, 0, false, 1), { box, top, q } = F, S = E.S, lv = c.lv, pl = c.own >= 0 && !this.dark ? this.P4[c.own] : null, col = pl ? pl.bg : '#8c3a34', lit = night > 0.35, sh = E.shade;
    if (lv) box(-0.45, -0.45, 0, 0.45, 0.45, 0.05, pl ? pl.bg : '#b89f78', pl ? pl.rim : '#ecd9ae'); else { box(-0.42, -0.42, 0, 0.42, 0.42, 0.02, '#93904c', '#bdb76c'); const w = 0.33; E.g.setLineDash([S * 0.09, S * 0.09]); E.line([q(-w, w, 0.025), q(w, w, 0.025), q(w, -w, 0.025), q(-w, -w, 0.025), q(-w, w, 0.025)], '#8a8440', Math.max(1, S * 0.03)); E.g.setLineDash([]); }
    if (!lv) return;
    const k = c.grow, B = E.frame(px, py, 0.05 + (k < 1 ? (1 - k) * 0.7 : 0), false, Math.max(0.02, k)), bq = B.q, W0 = '#fdf7ea', roof = (r, z) => { E.poly([bq(-r + 0.05, -r + 0.05, z - 0.02), bq(r - 0.05, -r + 0.05, z - 0.02), bq(r - 0.05, r - 0.05, z - 0.02), bq(-r + 0.05, r - 0.05, z - 0.02)], sh(col, 1.05)); }, horn = (r, z, h) => [[-r, r], [r, r], [r, -r], [-r, -r]].forEach(([u, v]) => { const a = bq(u, v, z), b = bq(u, v, z + h); E.line([a, b], '#7a5a40', S * 0.022); }), wrap = (r, z, h) => { this.flags(E, bq(-r, -r, z + h), bq(r, -r, z + h), 0.05, 0.075); this.flags(E, bq(-r, r, z + h), bq(-r, -r, z + h), 0.05, 0.075); };
    const wood = 'JK'.includes(c.g), tent = 'DFTU'.includes(c.g) && lv === 1;
    if (tent) { // 牧区一层是黑牦牛毛帐篷
      const T = 0.5, a = bq(-0.4, 0.34, 0), b = bq(0.4, 0.34, 0), d = bq(0.4, -0.34, 0), e = bq(-0.4, -0.34, 0), r0 = bq(-0.2, 0, T), r1 = bq(0.2, 0, T); E.poly([e, d, r1, r0], sh('#4a3a3c', 1.25)); E.poly([a, e, r0], sh('#4a3a3c', 1.1)); E.poly([b, d, r1], sh('#4a3a3c', 0.8)); E.poly([a, b, r1, r0], '#54433f'); for (let i = 1; i < 5; i++) { const t = i / 5, m = (s, f) => [s[0] + (f[0] - s[0]) * t, s[1] + (f[1] - s[1]) * t]; E.line([m(a, b), m(r0, r1)], '#6d5850', S * 0.012); }
      const m = bq(0, 0.34, 0), n = bq(0, 0.12, 0.33); E.poly([bq(-0.13, 0.342, 0), bq(0.13, 0.342, 0), n], lit ? '#ffd873' : '#2a2023'); E.poly([bq(-0.13, 0.342, 0), n, bq(-0.2, 0.342, 0)], col); E.poly([bq(0.13, 0.342, 0), n, bq(0.2, 0.342, 0)], sh(col, 0.85)); E.line([r0, r1], col, S * 0.05); [[r0, a], [r1, b], [r1, d]].forEach(([u, v]) => { E.line([u, [u[0], u[1] - S * 0.16]], '#7a5a40', S * 0.025); }); this.flags(E, [r0[0], r0[1] - S * 0.16], bq(-0.46, -0.44, 0.1), 0.04, 0.07); this.flags(E, [r1[0], r1[1] - S * 0.16], bq(0.46, -0.44, 0.1), 0.04, 0.07); void m; return;
    }
    if (lv === 1) {
      const W = this.tb(E, B, -0.38, 0.38, -0.36, 0.3, 0, 0.46, 0.04, wood ? '#cfa06a' : W0); this.pema(E, W, 0.09, '#8c3a34', true); this.door3(E, W, 0, 0.15, 0.27, 0); [-0.235, 0.235].forEach((u) => this.pane3(E, W, u, 0.12, 0.1, 0.17, false, lit)); this.pane3(E, W, -0.05, 0.12, 0.11, 0.17, true, lit);
      if (wood) { B.gable(-0.45, -0.44, 0.45, 0.4, 0.45, 0.26, col); E.poly([bq(0.345, -0.36, 0.45), bq(0.345, 0.3, 0.45), bq(0.345, -0.03, 0.68)], sh('#cfa06a', 0.76)); B.gable(-0.45, -0.44, 0.45, 0.4, 0.46, 0.26, col); } else { roof(0.34, 0.47); horn(0.31, 0.46, 0.2); wrap(0.31, 0.46, 0.2); }
    } else if (lv === 2) {
      const W = this.tb(E, B, -0.4, 0.4, -0.38, 0.34, 0, 0.48, 0.035, wood ? '#bf8d58' : W0); this.door3(E, W, 0, 0.17, 0.32, 0); [-0.26, 0.26].forEach((u) => this.pane3(E, W, u, 0.14, 0.1, 0.18, false, lit)); [-0.17, 0.12].forEach((v) => this.pane3(E, W, v, 0.14, 0.1, 0.18, true, lit));
      const U = this.tb(E, B, -0.36, 0.36, -0.34, 0.28, 0.48, 0.94, 0.035, wood ? '#cfa06a' : W0); E.line([W.a(-0.36, 0.48), W.a(0.36, 0.48), W.b(-0.34, 0.48)], '#8c3a34', S * 0.05); this.pema(E, U, 0.1, '#8c3a34', true);
      B.box(-0.14, 0.24, 0.52, 0.14, 0.34, 0.8, '#b5452f', col); B.front(-0.115, 0.6, 0.115, 0.76, 0.342, lit ? '#ffd873' : '#6d8fa0', 1); [-0.04, 0.04].forEach((u) => E.line([bq(u, 0.345, 0.6), bq(u, 0.345, 0.76)], '#f4c95a', S * 0.016)); B.front(-0.14, 0.74, 0.14, 0.8, 0.344, '#fffaf0', 1); E.line([bq(-0.14, 0.345, 0.745), bq(0.14, 0.345, 0.745)], '#3f7fc0', S * 0.02);
      [-0.24, 0.24].forEach((u) => this.pane3(E, U, u, 0.58, 0.09, 0.17, false, lit)); [-0.17, 0.1].forEach((v) => this.pane3(E, U, v, 0.58, 0.09, 0.17, true, lit));
      if (wood) B.gable(-0.44, -0.42, 0.44, 0.38, 0.94, 0.27, col); else { roof(0.31, 0.95); horn(0.28, 0.94, 0.2); wrap(0.28, 0.94, 0.2); }
    } else if (lv === 3) {
      const W = this.tb(E, B, -0.42, 0.42, -0.4, 0.36, 0, 1.3, 0.07, W0); this.pema(E, W, 0.13, '#8c3a34', true); [0.44, 0.84].forEach((z) => E.line([W.a(-0.42 + W.k(z), z), W.a(0.42 - W.k(z), z), W.b(-0.4 + W.k(z), z)], '#d9b98c', S * 0.022));
      this.door3(E, W, 0, 0.19, 0.32, 0, '#fffaf0'); [0.11, 0.53, 0.92].forEach((z, r) => { [-0.27, 0.27].forEach((u) => this.pane3(E, W, u * (1 - r * 0.05), z, 0.1, 0.18, false, lit)); [-0.21, 0.13].forEach((v) => this.pane3(E, W, v, z, 0.1, 0.18, true, lit)); });
      [0.47, 0.87].forEach((z) => { B.box(-0.16, 0.24, z, 0.16, 0.38, z + 0.27, '#b5452f', col); B.front(-0.13, z + 0.08, 0.13, z + 0.23, 0.382, lit ? '#ffd873' : '#6d8fa0', 1); [-0.045, 0.045].forEach((u) => E.line([bq(u, 0.385, z + 0.08), bq(u, 0.385, z + 0.23)], '#f4c95a', S * 0.016)); B.front(-0.16, z + 0.21, 0.16, z + 0.27, 0.384, '#fffaf0', 1); E.line([bq(-0.16, 0.386, z + 0.215), bq(0.16, 0.386, z + 0.215)], '#3f7fc0', S * 0.02); });
      roof(0.36, 1.31); const R = this.tb(E, E.frame(px, py, 0.05 + 1.3 * k, false, k), -0.16, 0.16, -0.24, 0.06, 0, 0.2, 0.02, W0, col); this.pema(E, R, 0.06, '#8c3a34'); horn(0.33, 1.3, 0.2); wrap(0.33, 1.3, 0.2);
    } else {
      this.tb(E, B, -0.45, 0.45, -0.45, 0.42, 0, 0.14, 0.02, '#d8c3a0'); const W = this.tb(E, B, -0.42, 0.42, -0.42, 0.37, 0.14, 0.92, 0.05, W0); this.pema(E, W, 0.11, '#8c3a34', true); this.door3(E, W, 0, 0.22, 0.34, 0.14, '#ffe28a'); [0.24, 0.6].forEach((z) => { [-0.29, 0.29].forEach((u) => this.pane3(E, W, u, z, 0.095, 0.17, false, lit)); [-0.25, -0.02, 0.21].forEach((v) => this.pane3(E, W, v, z, 0.085, 0.17, true, lit)); }); this.pane3(E, W, -0.09, 0.58, 0.07, 0.17, false, lit); this.pane3(E, W, 0.09, 0.58, 0.07, 0.17, false, lit); roof(0.37, 0.93);
      const U = this.tb(E, B, -0.31, 0.31, -0.33, 0.24, 0.92, 1.5, 0.04, '#a63a2e'); this.pema(E, U, 0.11, '#6f2320', true); [-0.18, 0, 0.18].forEach((u) => this.pane3(E, U, u, 1.04, 0.085, 0.2, false, lit)); [-0.18, 0.06].forEach((v) => this.pane3(E, U, v, 1.04, 0.085, 0.2, true, lit)); roof(0.26, 1.51);
      const V = this.tb(E, B, -0.19, 0.19, -0.22, 0.12, 1.5, 1.8, 0.02, '#fbe3a2'); this.pane3(E, V, 0, 1.56, 0.1, 0.15, false, lit); this.pane3(E, V, -0.05, 1.56, 0.1, 0.15, true, lit); this.pema(E, V, 0.07, '#8c3a34'); roof(0.17, 1.81); E.line([bq(-0.17, 0.1, 1.8), bq(0.17, 0.1, 1.8), bq(0.17, -0.2, 1.8)], '#f4c95a', S * 0.04); [[-0.37, 0.32], [0.37, 0.32], [0.37, -0.37]].forEach(([u, v]) => { E.line([bq(u, v, 0.92), bq(u, v, 1.1)], '#c98f1e', S * 0.045); E.oval(bq(u, v, 1.12), S * 0.032, S * 0.04, '#f4c95a'); }); this.flags(E, bq(-0.17, 0.1, 1.95), bq(-0.4, 0.34, 1.08), 0.03, 0.065); this.flags(E, bq(0.17, -0.2, 1.95), bq(0.39, -0.39, 1.08), 0.03, 0.065);
      const z = 1.5; [[-0.27, 0.2], [0.27, 0.2]].forEach(([u, v]) => { E.line([bq(u, v, z), bq(u, v, z + 0.24)], '#c98f1e', S * 0.05); E.oval(bq(u, v, z + 0.26), S * 0.035, S * 0.045, '#f4c95a'); }); const p = bq(0, -0.05, 2.17), r = S * (0.15 + Math.sin(E.t * 3) * 0.02); E.g.fillStyle = '#ffe58a'; E.g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * E.TAU - Math.PI / 2, w = i % 2 ? r * 0.42 : r; E.g.lineTo(p[0] + Math.cos(a) * w, p[1] + Math.sin(a) * w); } E.g.fill();
    }
  }
  // 起点立一道彩门，垭口是玛尼堆和经幡，其余小物件照旧
  prop(E, c) {
    const S = E.S, x = c.x, y = c.y - 0.12;
    if (c.type === 'go') { const Q = E.frame(x, y, 0.12, false, 1); [-0.42, 0.34].forEach((u) => { Q.box(u, -0.05, 0, u + 0.08, 0.04, 0.7, '#a63a2e'); Q.box(u - 0.02, -0.07, 0, u + 0.1, 0.06, 0.1, '#efe0bf'); }); Q.box(-0.5, -0.07, 0.62, 0.5, 0.06, 0.8, '#a63a2e', '#c98f1e'); Q.front(-0.5, 0.62, 0.5, 0.68, 0.062, '#3f7fc0', 1); [-0.36, -0.18, 0, 0.18, 0.36].forEach((u) => E.oval(Q.q(u, 0.065, 0.74), S * 0.024, S * 0.024, '#f4c95a')); Q.hip(-0.56, -0.14, 0.8, 0.56, 0.13, 0.94, 0.09, '#e0a82e'); return; }
    if (c.type === 'gate') { this.mani(E, x, y, 0.12, 0.62); return; }
    if (c.type === 'ride' && c.name.includes('机场')) { this.vehicle(E, { name: '机场' }, [x, y], -0.28); return; }
    if (c.type === 'ride') { const Q = E.frame(x, y, 0.12, false, 1); [-0.07, 0.07].forEach((v) => E.line([Q.q(-0.46, v, 0.01), Q.q(0.46, v, 0.01)], '#6d6470', S * 0.025)); Q.box(-0.4, -0.13, 0.05, 0.4, 0.12, 0.4, '#3f7d4e', '#dfe5dc'); Q.front(-0.4, 0.13, 0.4, 0.17, 0.122, '#f2c12e', 1); Q.side(-0.13, 0.13, 0.12, 0.17, 0.402, '#f2c12e', 0.9); for (let i = 0; i < 5; i++) Q.front(-0.35 + i * 0.145, 0.22, -0.25 + i * 0.145, 0.33, 0.123, E.night > 0.35 ? '#ffd873' : '#294a5a', 1); Q.side(-0.09, 0.2, 0.08, 0.35, 0.403, '#294a5a', 0.95); return; }
    super.prop(E, c);
  }
