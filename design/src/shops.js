  // 四处办事的地方：百货行 shop、车行 garage、戏台 stage、大地皮 lot。中心在 (x, y)，占地不出 0.47，朝左下开门。全是静物，可以直接走 E.stamp
  shopfront(E, kind, x, y) {
    const F = E.frame(x, y, 0, false, 1), { q, front, side, top, box, FV, FU } = F, S = E.S, sh = E.shade, TAU = E.TAU, glow = E.night > 0.35, lit = '#ffd58a';
    // 同色的面并成一笔画完；笔随用随取，不存
    const trace = (l) => l.forEach((a) => { a.forEach((p, i) => (i ? E.g.lineTo(p[0], p[1]) : E.g.moveTo(p[0], p[1]))); E.g.closePath(); });
    const fill = (l, c) => { const g = E.g; g.fillStyle = c; g.beginPath(); trace(l); g.fill(); };
    const strokes = (l, c, w) => { const g = E.g; g.strokeStyle = c; g.lineWidth = Math.max(0.6, S * w); g.lineCap = g.lineJoin = 'round'; g.beginPath(); l.forEach((a) => a.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))); g.stroke(); };
    const fr = (v) => (u0, z0, u1, z1) => [q(u0, v, z0), q(u1, v, z0), q(u1, v, z1), q(u0, v, z1)], sr = (u) => (v0, z0, v1, z1) => [q(u, v0, z0), q(u, v1, z0), q(u, v1, z1), q(u, v0, z1)];
    const ring = (u, v, z, r, n, a0, a1) => Array.from({ length: (n || 20) + (a1 == null ? 0 : 1) }, (_, i) => { const a = (a0 || 0) + (((a1 == null ? TAU : a1 - a0) * i) / (n || 20)); return q(u + Math.cos(a) * r, v, z + Math.sin(a) * r); });
    const hull = (p) => { p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const h = (l) => { const o = []; l.forEach((c) => { while (o.length > 1) { const a = o[o.length - 2], b = o[o.length - 1]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break; o.pop(); } o.push(c); }); o.pop(); return o; }; return h(p).concat(h(p.reverse())); };
    const halo = (p, r, a) => { if (!glow) return; const g = E.g, h = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], S * r); h.addColorStop(0, 'rgba(255,205,120,' + a + ')'); h.addColorStop(1, 'rgba(255,205,120,0)'); g.fillStyle = h; g.fillRect(p[0] - S * r, p[1] - S * r, S * r * 2, S * r * 2); };
    box(-0.45, -0.45, 0, 0.45, 0.45, 0.05, '#c9bb97', '#e6d7b4');
    // 医院：白墙两层，顶上立一块红十字
    if (kind === 'clinic') {
      box(-0.38, -0.36, 0.05, 0.38, 0.3, 0.92, '#fbf6ec', '#d9e6e2'); front(-0.385, 0.05, 0.385, 0.13, 0.303, '#9fc4bd'); side(-0.36, 0.05, 0.303, 0.13, 0.383, '#9fc4bd'); [0.47, 0.88].forEach((z) => { front(-0.4, z, 0.4, z + 0.05, 0.31, '#e98d80'); side(-0.36, z, 0.31, z + 0.05, 0.4, '#e98d80'); });
      const win = glow ? lit : '#7fb0b8', P1 = fr(0.306), P2 = sr(0.386); fill([[-0.31, 0.6], [-0.09, 0.6], [0.13, 0.6], [-0.31, 0.2], [0.16, 0.2]].map(([u, z]) => P1(u, z, u + 0.17, z + 0.21)), '#ffffff'); fill([[-0.31, 0.6], [-0.09, 0.6], [0.13, 0.6], [-0.31, 0.2], [0.16, 0.2]].map(([u, z]) => P1(u + 0.02, z + 0.02, u + 0.15, z + 0.19)), win); fill([[-0.26, 0.6], [0.02, 0.6], [-0.26, 0.2], [0.02, 0.2]].map(([v, z]) => P2(v, z, v + 0.17, z + 0.21)), sh('#ffffff', FU)); fill([[-0.26, 0.6], [0.02, 0.6], [-0.26, 0.2], [0.02, 0.2]].map(([v, z]) => P2(v + 0.02, z + 0.02, v + 0.15, z + 0.19)), win);
      fill([P1(-0.1, 0.05, 0.12, 0.42)], '#e98d80'); fill([P1(-0.075, 0.05, 0.095, 0.39)], glow ? lit : '#5c8f97'); strokes([[q(0.01, 0.307, 0.05), q(0.01, 0.307, 0.39)]], '#fbf6ec', 0.02); box(-0.16, 0.3, 0.43, 0.18, 0.44, 0.47, '#ffffff');
      const c = q(0, 0.05, 1.24), r = S * 0.25, g = E.g; halo(c, 0.8, 0.5); strokes([[q(-0.12, 0.05, 0.92), q(-0.12, 0.05, 1.1)], [q(0.12, 0.05, 0.92), q(0.12, 0.05, 1.1)]], '#6d6470', 0.035); E.oval(c, r * 1.12, r * 1.12, '#3a2430'); E.oval(c, r, r, '#ffffff'); g.fillStyle = '#d8392f'; g.fillRect(c[0] - r * 0.2, c[1] - r * 0.62, r * 0.4, r * 1.24); g.fillRect(c[0] - r * 0.62, c[1] - r * 0.2, r * 1.24, r * 0.4); return;
    }
    // 警局：青灰砖楼，窗上有铁栏，顶上一盏蓝灯，门口一根黑白杆
    if (kind === 'jail') {
      box(-0.4, -0.36, 0.05, 0.4, 0.3, 0.8, '#8595b3', '#b9c4d8'); front(-0.41, 0.05, 0.41, 0.14, 0.303, '#5d6b87'); side(-0.36, 0.05, 0.303, 0.14, 0.403, '#5d6b87'); front(-0.42, 0.76, 0.42, 0.86, 0.32, '#eef1f6'); side(-0.36, 0.76, 0.32, 0.86, 0.42, '#eef1f6');
      const P1 = fr(0.306), P2 = sr(0.406), hole = glow ? lit : '#2e3a52', A1 = [[-0.34, 0.32], [0.17, 0.32]], A2 = [[-0.26, 0.32], [0.02, 0.32]]; fill(A1.map(([u, z]) => P1(u, z, u + 0.18, z + 0.26)), '#eef1f6'); fill(A1.map(([u, z]) => P1(u + 0.02, z + 0.02, u + 0.16, z + 0.24)), hole); strokes(A1.flatMap(([u, z]) => [0.055, 0.09, 0.125].map((d) => [q(u + d, 0.31, z + 0.02), q(u + d, 0.31, z + 0.24)])), '#3a2430', 0.018); fill(A2.map(([v, z]) => P2(v, z, v + 0.18, z + 0.26)), sh('#eef1f6', FU)); fill(A2.map(([v, z]) => P2(v + 0.02, z + 0.02, v + 0.16, z + 0.24)), hole); strokes(A2.flatMap(([v, z]) => [0.055, 0.09, 0.125].map((d) => [q(0.41, v + d, z + 0.02), q(0.41, v + d, z + 0.24)])), '#3a2430', 0.018);
      fill([P1(-0.11, 0.05, 0.11, 0.5)], '#eef1f6'); fill([P1(-0.085, 0.05, 0.085, 0.47)], '#34508a'); strokes([[q(0, 0.307, 0.05), q(0, 0.307, 0.47)]], '#eef1f6', 0.018);
      const c = q(0, 0.32, 0.98), r = S * 0.19, g = E.g; E.oval(c, r * 1.16, r * 1.16, '#3a2430'); E.oval(c, r, r, '#34508a'); g.fillStyle = '#ffd84d'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, w = i % 2 ? r * 0.34 : r * 0.78; g.lineTo(c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w); } g.fill();
      const l = q(-0.22, -0.1, 0.98); halo(l, 0.5, 0.4); E.drum(x - 0.22, y - 0.1, 0.86, 0.06, 0.1, '#5aa2ff', 0.02); for (let i = 0; i < 6; i++) strokes([[q(0.3, 0.42, 0.05 + i * 0.075), q(0.3, 0.42, 0.125 + i * 0.075)]], i % 2 ? '#ffffff' : '#3a2430', 0.05); return;
    }

    if (kind === 'shop') {
      // 墙线：s 0–1 是正面，1–2 是圆角，2–3 是侧面；o 是往外挑多少
      const C = 0.08, R = 0.26, L = 0.5, at = (s, o, z) => { if (s <= 1) return q(C - L + L * s, C + R + o, z); if (s >= 2) return q(C + R + o, C - L * (s - 2), z); const a = ((2 - s) * Math.PI) / 2; return q(C + Math.cos(a) * (R + o), C + Math.sin(a) * (R + o), z); };
      const run = (a, b) => { const l = [a]; for (let i = 0; i <= 8; i++) { const s = 1 + i / 8; if (s > a && s < b) l.push(s); } l.push(b); return l; };
      const band = (a, b, z0, z1, o0, o1) => { const l = run(a, b); return [...l.map((s) => at(s, o0, z0)), ...l.reverse().map((s) => at(s, o1 == null ? o0 : o1, z1))]; };
      const round = (c, k) => { const a = at(1, 0, 0)[0], b = at(2, 0, 0)[0], h = E.g.createLinearGradient(a, 0, b, 0); h.addColorStop(0, sh(c, FV * (k || 1))); h.addColorStop(1, sh(c, FU * (k || 1))); return h; };
      const lid = (o, z) => [...run(0, 3).map((s) => at(s, o, z)), q(C - L, C - L, z)], A = '#c67d6a', W = '#f4e9d2', K = '#fbf3e0';
      fill([band(0, 3, 0.05, 1.18, 0)], round(W)); fill([band(0, 3, 0.74, 1.16, 0.002)], round('#ecd6c0')); fill([band(0, 3, 0.05, 0.11, 0.012)], round('#a5968a'));
      // 橱窗、货、门
      const G = glow ? lit : '#b7cdcb', win = [band(0.06, 0.96, 0.13, 0.5, 0.005), band(2.04, 2.94, 0.13, 0.5, 0.005)];
      fill([band(0.03, 0.99, 0.11, 0.52, 0.003), band(2.01, 2.97, 0.11, 0.52, 0.003), band(1.18, 1.82, 0.05, 0.52, 0.003)], '#7d5a48'); fill(win, G); fill([band(1.24, 1.48, 0.12, 0.5, 0.005), band(1.52, 1.76, 0.12, 0.5, 0.005)], glow ? lit : '#8fb0b0');
      const goods = (s0) => { const p = (s, z) => at(s0 + s, 0.007, z); fill([[p(0.1, 0.13), p(0.36, 0.13), p(0.27, 0.27), p(0.31, 0.36), p(0.26, 0.39), p(0.2, 0.39), p(0.15, 0.36), p(0.19, 0.27)]], '#5f8d8b'); fill([[p(0.42, 0.13), p(0.64, 0.13), p(0.64, 0.24), p(0.42, 0.24)], [p(0.46, 0.25), p(0.6, 0.25), p(0.6, 0.33), p(0.46, 0.33)]], A); fill([[p(0.74, 0.13), p(0.86, 0.13), p(0.9, 0.24), p(0.83, 0.3), p(0.84, 0.36), p(0.76, 0.36), p(0.77, 0.3), p(0.7, 0.24)]], '#d3a860'); }; goods(0); goods(2);
      // 二楼
      const up = [0.12, 0.42, 0.72, 2.1, 2.4, 2.7].map((s) => [s, s + 0.18]).concat([[1.1, 1.3], [1.4, 1.6], [1.7, 1.9]]); fill(up.map(([a, b]) => band(a - 0.03, b + 0.03, 0.83, 1.09, 0.004)), round(K, 1.1)); fill(up.map(([a, b]) => band(a, b, 0.85, 1.07, 0.006)), glow ? lit : '#5f808c');
      // 条纹雨棚
      const n = 15, st = [0, 1].map((k) => Array.from({ length: n }, (_, i) => i).filter((i) => i % 2 === k)); fill([band(0, 3, 0.44, 0.6, 0.008)], 'rgba(60,30,40,.2)');
      [K, A].forEach((c, k) => { const l = st[1 - k]; fill(l.map((i) => band((i * 3) / n, ((i + 1) * 3) / n, 0.6, 0.76, 0.12, 0.005)), round(c, 1.13)); fill(l.map((i) => { const a = (i * 3) / n, b = ((i + 1) * 3) / n, d = b - a; return [at(a, 0.12, 0.6), at(b, 0.12, 0.6), at(b, 0.12, 0.57), at(b - d * 0.25, 0.12, 0.55), at(a + d * 0.25, 0.12, 0.55), at(a, 0.12, 0.57)]; }), round(c, 0.95)); });
      // 女儿墙和平顶
      fill([band(0, 3, 1.14, 1.19, 0.035)], round(K)); fill([band(0, 3, 1.19, 1.27, 0.012)], round(W)); fill([lid(0.018, 1.27)], K); fill([lid(-0.035, 1.27).map((p, i, l) => (i === l.length - 1 ? q(C - L + 0.04, C - L + 0.04, 1.27) : i === 0 ? q(C - L + 0.04, C + R - 0.035, 1.27) : i === l.length - 2 ? q(C + R - 0.035, C - L + 0.04, 1.27) : p))], '#d6c6aa');
      // 楼顶的大提袋
      const zb = 1.33, ph = 0.42, c = Math.cos(ph), s = Math.sin(ph), b = (p, d, z) => q(C + p * c + d * s, C - p * s + d * c, zb + z), w = 0.2, d = 0.1, h = 0.36;
      E.drum(x + C, y + C, 1.27, 0.23, 0.06, '#f1e6cd');
      const loop = (e) => Array.from({ length: 11 }, (_, i) => b(-Math.cos((i / 10) * Math.PI) * 0.085, e, h - 0.02 + Math.sin((i / 10) * Math.PI) * 0.15));
      strokes([loop(-d * 0.7)], '#8a5146', 0.03); E.poly([b(-w, d, 0), b(w, d, 0), b(w, d, h), b(-w, d, h)], sh(A, 1.08)); E.poly([b(w, d, 0), b(w, -d, 0), b(w, -d, h), b(w, d, h)], sh(A, 0.78)); E.poly([b(-w, d, h), b(w, d, h), b(w, -d, h), b(-w, -d, h)], sh(A, 0.62)); fill([[b(-w * 0.86, d * 0.2, h - 0.01), b(-w * 0.7, 0, h + 0.07), b(-w * 0.3, 0, h + 0.03), b(w * 0.1, 0, h + 0.08), b(w * 0.5, 0, h + 0.03), b(w * 0.86, -d * 0.2, h + 0.05), b(w * 0.86, d * 0.6, h), b(-w * 0.8, d * 0.8, h - 0.01)]], '#f6ecd6'); fill([Array.from({ length: 18 }, (_, i) => b(Math.cos((i / 18) * TAU) * 0.085, d + 0.002, 0.16 + Math.sin((i / 18) * TAU) * 0.085))], glow ? lit : K); strokes([loop(d)], '#8a5146', 0.035);
    }

    if (kind === 'garage') {
      const A = '#668fa3', W = '#f1e7d2', v1 = 0.1, dk = '#454650';
      // 侧墙、筒形铁皮顶
      side(-0.43, 0.05, v1, 0.72, 0.42, '#dccfb8'); fill([sr(0.422)(-0.36, 0.26, -0.2, 0.54), sr(0.422)(-0.12, 0.26, 0.04, 0.54)], glow ? lit : '#5f808c'); strokes([-0.28, -0.04].flatMap((v) => [[q(0.424, v, 0.26), q(0.424, v, 0.54)], [q(0.424, v - 0.08, 0.4), q(0.424, v + 0.08, 0.4)]]), '#e9dfca', 0.014);
      const m = 12, arc = (i, v) => { const a = (i / m) * Math.PI; return q(Math.cos(a) * 0.45, v, 0.7 + Math.sin(a) * 0.3); }; for (let i = 0; i < m; i++) { const a = ((i + 0.5) / m) * Math.PI; if (Math.cos(a) * 0.45 + Math.sin(a) * 0.9 > 0) E.poly([arc(i, -0.45), arc(i, v1), arc(i + 1, v1), arc(i + 1, -0.45)], sh('#a9adb0', 0.74 + 0.3 * Math.sin(a) - 0.06 * Math.cos(a))); }
      // 门面：肩膀加圆拱
      const face = [[-0.45, 0.05], [0.45, 0.05], [0.45, 0.78], [0.35, 0.78]]; for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; face.push([Math.cos(a) * 0.35, 0.86 + Math.sin(a) * 0.34]); } face.push([-0.35, 0.78], [-0.45, 0.78]);
      const lidq = []; for (let i = 2; i < face.length - 1; i++) { const a = face[i], b = face[i + 1]; lidq.push([q(a[0], v1, a[1]), q(b[0], v1, b[1]), q(b[0], v1 + 0.05, b[1]), q(a[0], v1 + 0.05, a[1])]); } fill(lidq, sh(A, 1.05)); side(v1, 0.05, v1 + 0.05, 0.78, 0.45, W); const f = v1 + 0.05; E.poly(face.map((p) => q(p[0], f, p[1])), sh(W, 0.96)); strokes([face.slice(2).map((p) => q(p[0], f, p[1]))], A, 0.045);
      // 大门洞
      front(-0.33, 0.05, 0.33, 0.56, f + 0.001, A, 0.9); front(-0.29, 0.05, 0.29, 0.52, f + 0.002, glow ? '#f3c27c' : '#5a565c', 1); fill([[q(-0.29, f + 0.003, 0.05), q(0.29, f + 0.003, 0.05), q(0.29, f + 0.003, 0.3), q(-0.05, f + 0.003, 0.36), q(-0.29, f + 0.003, 0.2)]], glow ? '#e0a968' : '#77707a');
      E.poly([q(-0.29, f, 0.052), q(0.29, f, 0.052), q(0.29, 0.45, 0.052), q(-0.29, 0.45, 0.052)], '#cdc3b2');
      E.shadow(x - 0.33, y + 0.33, 0.13, 0.2, 0.05);
      // 门洞里探出半个车头
      { const CB = '#efe3c9', o = -0.05, wh = Array.from({ length: 14 }, (_, i) => q(o + 0.153, 0.25 + Math.cos((i / 14) * TAU) * 0.058, 0.115 + Math.sin((i / 14) * TAU) * 0.058)); E.shadow(x + o, y + 0.23, 0.18, 0.2, 0.05); fill([fr(0.33)(o - 0.15, 0.055, o - 0.08, 0.12), fr(0.33)(o + 0.08, 0.055, o + 0.15, 0.12)], '#45454f'); box(o - 0.15, 0.12, 0.1, o + 0.15, 0.34, 0.21, CB); box(o - 0.1, 0.12, 0.21, o + 0.1, 0.32, 0.275, CB); fill([wh], '#45454f'); fill([[q(o - 0.12, 0.17, 0.275), q(o + 0.12, 0.17, 0.275), q(o + 0.11, 0.13, 0.4), q(o - 0.11, 0.13, 0.4)]], glow ? '#fff0c4' : '#7f9fa6'); fill([fr(0.342)(o - 0.055, 0.115, o + 0.055, 0.26)], '#8b8a90'); [-0.105, 0.105].forEach((u) => E.oval(q(o + u, 0.35, 0.215), S * 0.045, S * 0.045, glow ? lit : '#fffaf0')); }
      // 挂在门头的自行车
      const B = (v, du, dz) => { const p = (u, z) => q(u + du, v, z + dz), c = (u) => { const l = ring(u + du, v, 0.77 + dz, 0.135, 20); return [...l, l[0]]; }; return [[c(-0.18), c(0.18)], [[p(-0.18, 0.77), p(-0.02, 0.76), p(0.11, 0.95), p(-0.08, 0.95), p(-0.18, 0.77)], [p(-0.02, 0.76), p(-0.09, 1)], [p(0.18, 0.77), p(0.1, 1.02), p(0.17, 1.04)], [p(-0.14, 1), p(-0.05, 1.005)]]]; };
      const s0 = B(f + 0.002, 0.035, -0.035); strokes([...s0[0], ...s0[1]], 'rgba(70,50,50,.2)', 0.035); const b0 = B(f + 0.04, 0, 0); strokes(b0[0], dk, 0.036); strokes(b0[1], sh(A, 0.72), 0.036);
      // 轮胎垛
      { const tyre = (z, r) => Array.from({ length: 25 }, (_, i) => q(-0.34 + Math.cos((i / 24) * TAU) * r, 0.34 + Math.sin((i / 24) * TAU) * r, z)); [0.09, 0.175, 0.26].forEach((z, i) => { strokes([tyre(z, 0.075)], '#45454f', 0.088); strokes([tyre(z + 0.022, 0.082)], '#6b6b77', 0.018); }); }
      // 加油机
      box(0.29, 0.17, 0.05, 0.45, 0.31, 0.09, '#b8ab98'); box(0.31, 0.19, 0.09, 0.43, 0.29, 0.55, A); front(0.33, 0.38, 0.41, 0.5, 0.292, '#fbf3e0', 1); const p = q(0.37, 0.24, 0.66); halo(p, 0.5, 0.5); E.drum(x + 0.37, y + 0.24, 0.55, 0.03, 0.05, '#d9cdb8'); E.oval(p, S * 0.1, S * 0.1, glow ? lit : '#fbf3e0'); strokes([[q(0.43, 0.25, 0.46), q(0.45, 0.31, 0.32), q(0.45, 0.31, 0.17), q(0.43, 0.29, 0.2)]], dk, 0.022);
    }

    if (kind === 'stage') {
      const A = '#a96578', T = '#887084', R = '#574657', z0 = 0.28, ze = 1.12, wood = '#9a6450';
      box(-0.44, -0.44, 0.05, 0.44, 0.44, z0 - 0.03, '#b7ab9a'); box(-0.45, -0.45, z0 - 0.03, 0.45, 0.45, z0, '#cba77c', '#dcbf95');
      strokes([-0.22, 0, 0.22].flatMap((u) => [[q(u, 0.442, 0.07), q(u, 0.442, 0.24)], [q(0.442, u, 0.07), q(0.442, u, 0.24)]]), '#8f8578', 0.014);
      // 台口里头
      front(-0.36, z0, 0.36, 0.85, -0.3, glow ? lit : '#c69a78', 1); top(-0.36, -0.3, 0.36, 0.3, z0 + 0.002, glow ? '#eebb78' : '#b98f6c');
      [[-0.36, -0.3], [0.36, -0.3]].forEach(([u, v]) => box(u - 0.025, v - 0.025, z0, u + 0.025, v + 0.025, 0.85, wood));
      // 侧面一整幅幕
      side(-0.28, z0 + 0.04, 0.28, ze, 0.36, A, 0.78); strokes([-0.2, -0.11, -0.02, 0.07, 0.16, 0.24].map((v) => [q(0.362, v, z0 + 0.05), q(0.362, v, ze)]), sh(A, 0.6), 0.02);
      // 大鼓
      const r = 0.2, zc = z0 + 0.265, rim = [...ring(0, 0.1, zc, r * 0.96), ...ring(0, 0.19, zc, r * 1.08), ...ring(0, 0.28, zc, r)]; E.shadow(x + 0.02, y + 0.16, 0.2, 0.2, z0); strokes([[q(-0.13, 0.24, z0), q(0.1, 0.24, z0 + 0.14)], [q(0.13, 0.24, z0), q(-0.1, 0.24, z0 + 0.14)]], '#6a4638', 0.04);
      fill([hull(rim)], sh('#a35f4c', 0.86)); fill([ring(0, 0.28, zc, r)], sh('#8c4d3e', 1)); fill([ring(0, 0.282, zc, r * 0.84)], '#f6e8ca'); fill([ring(0, 0.284, zc, r * 0.34)], '#e6d0a6'); fill(Array.from({ length: 14 }, (_, i) => ring(Math.cos((i / 14) * TAU) * r * 0.92, 0.284, zc + Math.sin((i / 14) * TAU) * r * 0.92, r * 0.045, 6)), '#ecd29a');
      // 前面两幅收起的幕
      const drape = (k) => { const g = E.g, p = (u, z) => q(u * k, 0.3, z), P = [p(0.36, ze), p(0.04, ze), p(0.07, 0.72), p(0.23, 0.6), p(0.17, 0.44), p(0.17, z0 + 0.02), p(0.36, z0 + 0.02)]; g.fillStyle = sh(A, k < 0 ? 1.02 : 0.92); g.beginPath(); g.moveTo(...P[0]); g.lineTo(...P[1]); g.quadraticCurveTo(...P[2], ...P[3]); g.quadraticCurveTo(...P[4], ...P[5]); g.lineTo(...P[6]); g.closePath(); g.fill(); strokes([[p(0.28, ze), p(0.23, 0.76), p(0.3, 0.6), p(0.27, z0 + 0.04)], [p(0.16, ze), p(0.15, 0.8), p(0.27, 0.6), p(0.22, z0 + 0.04)]], sh(A, 0.72), 0.018); strokes([[p(0.22, 0.61), p(0.37, 0.58)]], '#e2c184', 0.035); }; drape(-1); drape(1);
      [[-0.38, 0.32], [0.38, 0.32]].forEach(([u, v]) => box(u - 0.028, v - 0.028, z0, u + 0.028, v + 0.028, ze, wood));
      halo(q(0, 0.3, 0.55), 0.7, 0.35);
      // 翘角大屋顶：t 沿檐口，s 从檐到脊
      const H = 0.42, eu = 0.46, ev = 0.44, ru = 0.24, lift = (t, s) => 0.2 * Math.pow(Math.abs(t), 5) * (1 - s) * (1 - s), za = (s) => ze - 0.04 + H * Math.pow(s, 1.5);
      const f0 = (t, s) => q(t * (ru + (eu - ru) * Math.pow(1 - s, 1.25)), ev * (1 - s), za(s) + lift(t, s)), f1 = (t, s) => q(ru + (eu - ru) * Math.pow(1 - s, 1.25), t * ev * (1 - s), za(s) + lift(t, s));
      const N = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => i / 10), slope = (f) => [...N.map((i) => f(i * 2 - 1, 0)), ...N.slice(1).map((s) => f(1, s)), ...N.slice().reverse().map((s) => f(-1, s))];
      const lip = (f) => [...N.map((i) => f(i * 2 - 1, 0)), ...N.slice().reverse().map((i) => { const p = f(i * 2 - 1, 0); return [p[0], p[1] + S * 0.05]; })]; fill([lip(f0), lip(f1)], R);
      E.poly(slope(f1), sh(T, 0.8)); E.poly(slope(f0), sh(T, 1.0)); const tiles = (f, k) => strokes([-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map((t) => [f(t, 0.02), f(t, 0.5), f(t, 1)]), sh(T, k), 0.014); tiles(f0, 0.84); tiles(f1, 0.66);
      strokes([N.map((s) => f0(1, s)), N.map((s) => f0(-1, s)), N.map((s) => f1(-1, s))], R, 0.04); const zr = za(1); strokes([[q(-0.29, 0, zr + 0.09), q(-0.23, 0, zr + 0.01), q(0, 0, zr - 0.005), q(0.23, 0, zr + 0.01), q(0.29, 0, zr + 0.09)]], R, 0.06); E.drum(x, y, zr, 0.028, 0.05, '#d9ad6c'); E.oval(q(0, 0, zr + 0.09), S * 0.05, S * 0.055, '#e2bd7e');
      [-0.42, 0.42].forEach((u) => { const p = q(u, 0.41, 0.98); strokes([[[p[0], p[1] - S * 0.16], p]], R, 0.014); E.lantern(p, S * 0.05, '#dba070', glow); });
    }

    if (kind === 'lot') {
      const A = '#cc8152', stone = '#c6baa8', z = 0.052;
      top(-0.38, -0.38, 0.38, 0.38, z, '#bd9d74', 1); strokes([[q(-0.25, 0.23, z), q(-0.25, -0.12, z), q(0.25, -0.12, z), q(0.25, 0.23, z), q(-0.25, 0.23, z)]], '#fbf0d6', 0.026);
      const post = (u, v, cap) => { const w = cap ? 0.045 : 0.026, h = cap ? 0.33 : 0.23; box(u - w, v - w, 0.05, u + w, v + w, h, stone); if (cap) box(u - w - 0.01, v - w - 0.01, h, u + w + 0.01, v + w + 0.01, h + 0.035, A); }, rope = (a, b) => [0, 1, 2, 3, 4, 5, 6].map((i) => { const k = i / 6; return q(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0.21 - Math.sin(k * Math.PI) * 0.05); });
      const c = 0.405, line = (l) => strokes(l.slice(1).map((p, i) => rope(l[i], p)), '#9a7c60', 0.026);
      line([[-c, c], [-c, -c], [c, -c]]); [[-c, -c, 1], [c, -c, 1]].forEach((p) => post(...p));
      // 空白大招牌
      fill([[q(-0.33, -0.27, z), q(0.33, -0.27, z), q(0.37, -0.36, z), q(-0.29, -0.36, z)]], 'rgba(60,20,50,.16)'); [-0.3, 0.3].forEach((u) => box(u - 0.03, -0.3, 0.05, u + 0.03, -0.24, 1.2, '#8a6750')); box(-0.41, -0.27, 0.6, 0.41, -0.2, 1.24, A); front(-0.36, 0.65, 0.36, 1.19, -0.198, glow ? '#ffe9bd' : '#fcf5e4', 1); halo(q(0, -0.2, 0.92), 0.8, 0.3); F.hip(-0.46, -0.35, 1.24, 0.46, -0.12, 1.36, 0.09, '#6d6470');
      // 桩子和布条
      { const pegs = [[-0.25, -0.12], [0.25, -0.12], [-0.25, 0.23], [0.25, 0.23]].map(([u, v]) => [q(u, v, 0.05), q(u, v, 0.3)]); strokes(pegs, '#7d5c46', 0.034); fill(pegs.map(([, b]) => [b, [b[0] + S * 0.18, b[1] + S * 0.02], [b[0] + S * 0.13, b[1] + S * 0.065], [b[0] + S * 0.18, b[1] + S * 0.11], [b[0], b[1] + S * 0.1]]), A); }
      line([[c, -c], [c, 0], [c, c], [0, c], [-c, c]]); [[-c, c, 1], [c, 0], [0, c], [c, c, 1]].forEach((p) => post(...p));
    }
  }
