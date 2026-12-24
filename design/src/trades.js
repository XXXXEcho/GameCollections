  // 四样买卖的铺面：inn 客栈、yard 车马行、opera 戏园、tea 茶楼。lv 1 或 2。part 不写就整栋画；'base' 只画不动的（可以贴片），'live' 只画会动的那一点热气
  trade(E, kind, x, y, lv, part) {
    const S = E.S, sh = E.shade, F = E.frame(x, y, 0, false, 1), B = E.frame(x, y, 0.05, false, 1), q = B.q, big = lv > 1, glow = E.night > 0.35, { poly, line, oval } = E, TAU = Math.PI * 2, LIT = '#ffd58a';
    const still = part !== 'live', moving = part !== 'base';
    // 一笔画完一批同色的面、一批同色的线，省笔数
    const many = (l, c) => { const g = E.g; g.fillStyle = c; g.beginPath(); l.forEach((s) => { s.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); }); g.fill(); };
    const rails = (l, c, w) => { const g = E.g; g.strokeStyle = c; g.lineWidth = Math.max(0.5, w * S); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); l.forEach((s) => s.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))); g.stroke(); };
    const dots = (l, r, c) => { const g = E.g; g.fillStyle = c; g.beginPath(); l.forEach((p) => { g.moveTo(p[0] + r * S, p[1]); g.arc(p[0], p[1], r * S, 0, TAU); }); g.fill(); };
    const fr = (u0, z0, u1, z1, v) => [q(u0, v, z0), q(u1, v, z0), q(u1, v, z1), q(u0, v, z1)], sd = (v0, z0, v1, z1, u) => [q(u, v0, z0), q(u, v1, z0), q(u, v1, z1), q(u, v0, z1)];
    const span = (a, b, n) => Array.from({ length: n }, (_, i) => n < 2 ? (a + b) / 2 : a + ((b - a) * i) / (n - 1)), lamp = (l, r) => { if (glow) l.forEach((p) => E.lantern(p, S * r, '#d98a5c', true)); else { dots(l, r, '#c46a50'); dots(l.map((p) => [p[0] - r * S * 0.3, p[1] - r * S * 0.25]), r * 0.4, '#efc79a'); } };
    // 两坡顶：dir 为 u 时屋脊沿 u，为 v 时屋脊沿 v。山墙的三角一起补上
    const roof = (u0, v0, u1, v1, h, r, c, dir, wall) => {
      const o = 0.035, d = sh(c, 0.62), tri = 0.8; if (dir === 'u') { const m = (v0 + v1) / 2; poly([q(u1, v0, h), q(u1, v1, h), q(u1, m, h + r)], sh(wall, B.FU)); poly([q(u0 - o, v0 - o, h), q(u1 + o, v0 - o, h), q(u1 + o, m, h + r), q(u0 - o, m, h + r)], sh(c, 1.1)); poly([q(u0 - o, v1 + o, h - 0.03), q(u1 + o, v1 + o, h - 0.03), q(u1 + o, m, h + r), q(u0 - o, m, h + r)], sh(c, 0.98)); const n = Math.round((u1 - u0) * 11); rails(span(u0, u1, n).map((u) => [q(u, v1 + o, h - 0.03), q(u, m, h + r)]), sh(c, tri), 0.013); rails([[q(u0 - o, m, h + r), q(u1 + o, m, h + r), q(u1 + o, v1 + o, h - 0.03)]], d, 0.045); }
      else { const m = (u0 + u1) / 2; poly([q(u0, v1, h), q(u1, v1, h), q(m, v1, h + r)], sh(wall, B.FV)); poly([q(u0 - o, v0 - o, h - 0.03), q(u0 - o, v1 + o, h - 0.03), q(m, v1 + o, h + r), q(m, v0 - o, h + r)], sh(c, 1.1)); poly([q(u1 + o, v0 - o, h - 0.03), q(u1 + o, v1 + o, h - 0.03), q(m, v1 + o, h + r), q(m, v0 - o, h + r)], sh(c, 0.86)); const n = Math.round((v1 - v0) * 11); rails(span(v0, v1, n).map((v) => [q(u1 + o, v, h - 0.03), q(m, v, h + r)]), sh(c, tri - 0.1), 0.013); rails([[q(m, v0 - o, h + r), q(m, v1 + o, h + r), q(u1 + o, v1 + o, h - 0.03)], [q(m, v1 + o, h + r), q(u0 - o, v1 + o, h - 0.03)]], d, 0.045); }
    };
    const arch = (u0, u1, z0, z1, v) => { const r = (u1 - u0) / 2, m = (u0 + u1) / 2, l = [q(u0, v, z0), q(u1, v, z0)]; for (let i = 0; i <= 10; i++) { const t = (i / 10) * Math.PI; l.push(q(m + Math.cos(t) * r, v, z1 - r + Math.sin(t) * r)); } return l; };
    const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], cu = kind === 'opera' ? -0.1 : 0, ang = (i, n) => ((i + 0.5) / n) * TAU, ring = (r, z, n) => Array.from({ length: n }, (_, i) => q(cu + Math.cos(ang(i, n)) * r, cu + Math.sin(ang(i, n)) * r, z));
    const nrm = (i, n) => [Math.cos(((i + 1) / n) * TAU), Math.sin(((i + 1) / n) * TAU)], tone = (i, n) => { const a = nrm(i, n); return 0.83 + 0.1 * a[1] - 0.13 * a[0]; }, see = (n) => { const on = (i) => { const a = nrm((i + n) % n, n); return a[0] * E.eye[0] + a[1] * E.eye[1] > 0.02; }, l = []; let i = 0; while (!on(i) || on(i - 1)) i++; for (; on(i); i++) l.push(i % n); return l; };
    const eave = (n, r, z, r1, h, c, trim, ribs) => {
      const lo = ring(r, z, n), md = ring(r * 0.6 + r1 * 0.4, z + h * 0.32, n), hi = ring(r1, z + h, n), vis = see(n), side = span(0, n - 1, n).map(Math.round).filter((i) => !vis.includes(i)), edge = vis.concat([(vis[vis.length - 1] + 1) % n]);
      [...side, ...vis].forEach((i) => { const j = (i + 1) % n; many([[lo[i], lo[j], md[j], hi[j], hi[i], md[i]]], sh(c, vis.includes(i) ? tone(i, n) + 0.1 : 1.06)); }); many([hi], sh(c, 1.08));
      if (ribs) rails(vis.flatMap((i) => span(1, ribs - 1, ribs - 1).map((k) => { const j = (i + 1) % n, t = k / ribs; return [mix(lo[i], lo[j], t), mix(md[i], md[j], t), mix(hi[i], hi[j], t)]; })), sh(c, 0.76), 0.013);
      const tip = (i) => [lo[i][0] + (lo[i][0] - hi[i][0]) * 0.1, lo[i][1] - S * 0.07]; rails(edge.map((i) => [hi[i], md[i], lo[i], tip(i)]), sh(c, 0.6), 0.034); rails([edge.map((i) => lo[i])], trim || sh(c, 0.6), 0.034);
    };
    if (still) F.box(-0.45, -0.45, 0, 0.45, 0.45, 0.05, '#c9bb97', '#e6d7b4');

    if (kind === 'inn') {
      const WOOD = '#bd8c60', DARK = '#6a4a3a', POST = '#e2bd8c', ROOF = '#66718c', NAVY = '#3f4b70', n = big ? 3 : 2, s = big ? 0.25 : 0.28, H = n * s; if (!still) return;
      // 一面走廊：深色的廊子，浅色的柱和栏杆，夜里透出窗光
      const gal = (at, a0, a1, z, k) => { many([at(a0, z + 0.045, a1, z + s - 0.03)], DARK); const w = (a1 - a0) / k; many(span(a0 + w / 2, a1 - w / 2, k).map((a) => at(a - w * 0.26, z + 0.06, a + w * 0.26, z + s - 0.06)), glow ? LIT : '#93705a'); };
      const F1 = (v) => (a, b, c, d) => fr(a, b, c, d, v), S1 = (u) => (a, b, c, d) => sd(a, b, c, d, u);
      B.box(-0.43, -0.43, 0, 0.43, -0.15, H, WOOD); B.box(-0.43, -0.43, 0, -0.15, 0.36, H, WOOD);
      for (let i = 0; i < n; i++) { const z = i * s; gal(F1(-0.148), -0.15, 0.41, z, 4); gal(S1(-0.148), -0.13, 0.34, z, 3); gal(F1(0.362), -0.41, -0.17, z, 2); gal(S1(0.432), -0.41, -0.17, z, 2); }
      const up = [], bar = []; for (let i = 0; i < n; i++) { const z = i * s; [-0.01, 0.13, 0.27, 0.41].forEach((u) => up.push([q(u, -0.14, z), q(u, -0.14, z + s)])); [0.02, 0.18, 0.35].forEach((v) => up.push([q(-0.14, v, z), q(-0.14, v, z + s)])); if (i) { bar.push([q(-0.14, 0.36, z + 0.09), q(-0.14, -0.14, z + 0.09), q(0.43, -0.14, z + 0.09)], [q(-0.43, 0.365, z + 0.09), q(-0.15, 0.365, z + 0.09)]); } }
      rails(up, POST, 0.022); rails(bar, POST, 0.032); roof(-0.43, -0.43, 0.43, -0.15, H, 0.17, ROOF, 'u', WOOD); roof(-0.43, -0.43, -0.15, 0.36, H, 0.17, ROOF, 'v', WOOD);
      // 第三面：矮一层的穿廊，挂一排灯笼
      const g0 = 0.24, gz = big ? 0.52 : 0.35; rails([[q(g0, 0.36, 0), q(g0, 0.36, gz)]], sh(POST, 0.8), 0.03); if (big) { B.box(g0, -0.15, 0, 0.42, 0.34, 0.27, WOOD); gal(S1(0.422), -0.13, 0.32, 0, 3); gal(F1(0.342), g0 + 0.02, 0.4, 0, 1); }
      roof(g0, -0.15, 0.42, 0.34, gz, 0.1, ROOF, 'v', WOOD); rails([-0.13, 0.1, 0.34].map((v) => [q(0.42, v, 0), q(0.42, v, gz)]), sh(POST, 0.86), 0.03);
      lamp(span(-0.07, 0.3, 4).map((v) => q(0.46, v, gz - 0.09)), 0.052); lamp([-0.38, -0.2].map((u) => q(u, 0.42, H - 0.13)), 0.05);
      // 角楼；屋脊上立一根曲杆，月亮灯挂在杆头
      let top = H + 0.19; if (big) { const T = H + 0.15; B.box(-0.41, -0.41, H - 0.05, -0.15, -0.15, T, WOOD); many([fr(-0.35, H + 0.05, -0.21, T - 0.03, -0.148), sd(-0.35, H + 0.05, -0.21, T - 0.03, -0.148)], glow ? LIT : DARK); B.hip(-0.47, -0.47, T, -0.09, -0.09, T + 0.14, 0.15, ROOF); top = T + 0.11; }
      const R = S * (big ? 0.35 : 0.34), c = q(-0.28, -0.28, top), m = [c[0], c[1] - R], w = R * 1.24, f = q(-0.29, -0.28 + w / S / 0.909, H + 0.16), h = m[1] - R * 1.24, k = R * 0.42; rails([[f, [f[0], h + k], ...span(Math.PI, Math.PI * 1.5, 6).map((t) => [f[0] + k + Math.cos(t) * k, h + k + Math.sin(t) * k]), [m[0], h], [m[0], m[1] - R]]], '#5d4334', 0.05);
      moon(m, R, NAVY);
    }
    function moon(m, R, NAVY) {
      const g = E.g; if (glow) { const h = g.createRadialGradient(m[0], m[1], R * 0.6, m[0], m[1], R * 2); h.addColorStop(0, 'rgba(255,213,138,.5)'); h.addColorStop(1, 'rgba(255,213,138,0)'); g.fillStyle = h; g.fillRect(m[0] - R * 2, m[1] - R * 2, R * 4, R * 4); }
      oval([m[0] + R * 0.08, m[1] + R * 0.08], R * 1.04, R * 1.04, '#5d4334'); oval(m, R, R, '#d2ab7b'); oval(m, R * 0.86, R * 0.86, NAVY); { const r = R * 0.7, d = R * 0.33, k = R * 0.58, a = Math.acos((r * r + d * d - k * k) / (2 * d * r)), b = Math.atan2(r * Math.sin(a), r * Math.cos(a) - d), t = -0.42, x0 = m[0] - R * 0.03, y0 = m[1] + R * 0.02; g.fillStyle = glow ? '#ffe3a0' : '#f8ebc8'; g.beginPath(); g.arc(x0, y0, r, t + a, t - a); g.arc(x0 + Math.cos(t) * d, y0 + Math.sin(t) * d, k, t - b, t + b, true); } g.fill();
    }

    if (kind === 'yard') {
      const BRICK = '#c9ae96', ROOF = '#6f6c74', RUST = '#c2764c', PALE = '#f3e3c4', H = big ? 0.78 : 0.5; if (!still) return;
      B.box(-0.43, -0.4, 0, 0.13, 0.14, H, BRICK); many([fr(-0.43, 0, 0.13, 0.06, 0.142)], '#9c8c80');
      const gt = [-0.35, 0.05]; many([arch(gt[0] - 0.045, gt[1] + 0.045, 0, 0.44, 0.143)], PALE); many([arch(gt[0], gt[1], 0, 0.39, 0.145)], glow ? LIT : '#4b3d3a'); rails([[q(-0.15, 0.147, 0), q(-0.15, 0.147, 0.39)]], RUST, 0.02);
      if (big) many([-0.33, -0.15, 0.03].map((u) => fr(u - 0.055, 0.53, u + 0.055, 0.68, 0.143)), glow ? LIT : '#5f7480');
      many([-0.28, -0.04].map((v) => sd(v - 0.07, H - 0.24, v + 0.07, H - 0.08, 0.132)), glow ? LIT : '#5f7480');
      roof(-0.43, -0.4, 0.13, 0.14, H, 0.24, ROOF, 'u', BRICK);
      // 卧式油罐
      const tank = (u, v0, v1, z, r) => { rails([[q(u - r * 0.7, v1 - 0.06, 0), q(u - r * 0.7, v1 - 0.06, z)], [q(u + r * 0.7, v1 - 0.06, 0), q(u + r * 0.7, v1 - 0.06, z)], [q(u + r * 0.7, v0 + 0.06, 0), q(u + r * 0.7, v0 + 0.06, z)]], '#5b4a44', 0.035); const at = (a, v) => q(u + Math.cos(a) * r, v, z + Math.sin(a) * r), N = 7; for (let i = 0; i < N; i++) { const a = -0.8 + (i / N) * 3.3, b = -0.8 + ((i + 1) / N) * 3.3 + 0.03; many([[at(a, v0), at(a, v1), at(b, v1), at(b, v0)]], sh(RUST, 0.68 + 0.42 * Math.max(0, Math.sin((a + b) / 2 - 0.15)))); } const cap = span(0, TAU, 19).map((a) => at(a, v1)); many([cap], sh(RUST, 0.9)); rails([cap], PALE, 0.022); const vm = (v0 + v1) / 2, w = (v) => span(-0.72, 2.42, 11).map((a) => at(a, v)); many([[...w(vm - 0.045), ...w(vm + 0.045).reverse()]], sh(PALE, 0.95)); const p = q(u, v1, z), g = E.g, d = r * S * 0.62; g.fillStyle = PALE; g.beginPath(); g.moveTo(p[0], p[1] - d * 1.2); g.bezierCurveTo(p[0] + d * 0.35, p[1] - d * 0.4, p[0] + d * 0.75, p[1] + d * 0.05, p[0] + d * 0.55, p[1] + d * 0.6); g.bezierCurveTo(p[0] + d * 0.3, p[1] + d * 1.1, p[0] - d * 0.5, p[1] + d * 0.9, p[0] - d * 0.6, p[1] + d * 0.25); g.bezierCurveTo(p[0] - d * 0.65, p[1] - d * 0.2, p[0] - d * 0.2, p[1] - d * 0.6, p[0], p[1] - d * 1.2); g.fill(); };
      tank(0.3, -0.43, -0.09, big ? 0.32 : 0.26, big ? 0.15 : 0.13);
      // 加油柱
      B.box(0.12, 0.27, 0, 0.24, 0.37, 0.29, PALE, '#fff3da'); many([fr(0.145, 0.16, 0.215, 0.25, 0.372)], glow ? LIT : '#5f7480'); B.box(0.11, 0.26, 0.29, 0.25, 0.38, 0.33, RUST);
      // 大车轮：靠在屋坡上，往后仰三十度，看过去接近正圆
      const r = big ? 0.36 : 0.31, cu = -0.15, cv = 0.02, cz = H + (big ? 0.12 : 0.09) + r * 0.8, w = (a, k, b) => q(cu + Math.cos(a) * r * k, cv + (b || 0) - Math.sin(a) * r * k * 0.5, cz + Math.sin(a) * r * k * 0.87), ring = (k, b) => span(0, TAU, 29).map((a) => w(a, k, b));
      rails([ring(1, -0.06)], '#5b3f34', 0.1); rails([ring(1)], RUST, 0.1); rails(span(0, Math.PI, 5).slice(0, 4).map((a) => [w(a + 0.2, 0.84), w(a + 0.2 + Math.PI, 0.84)]), PALE, 0.055); rails([ring(0.88)], PALE, 0.03); dots([w(0, 0)], 0.095, RUST); dots([w(0, 0)], 0.045, PALE);
    }

    if (kind === 'opera') {
      const WALL = '#efe2ca', PLUM = '#93506b', EAVE = '#86627a', ROOF = '#7d6a78', C = -0.13, R = 0.4, H = big ? 1.04 : 0.72, V = 0.87, G = big ? 0.5 : 0.46; if (!still) return;
      // 圆角的正面：平墙、圆弧、平墙，圆弧正对着人
      const plan = (o) => { const l = [[-0.43, C + R + o, 0, 1]]; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 - (i / 12) * (Math.PI / 2); l.push([C + Math.cos(a) * (R + o), C + Math.sin(a) * (R + o), Math.cos(a), Math.sin(a)]); } l.push([C + R + o, -0.43, 1, 0]); return l; };
      const band = (z0, z1, c, o, from, to) => { const l = plan(o).slice(from || 0, to), g = E.g, a = l.map((p) => q(p[0], p[1], z0)), b = l.map((p) => q(p[0], p[1], z1)), gr = g.createLinearGradient(a[0][0], 0, a[a.length - 1][0], 0), w = a[a.length - 1][0] - a[0][0]; a.forEach((p, i) => gr.addColorStop(Math.max(0, Math.min(1, (p[0] - a[0][0]) / w)), sh(c, 0.83 + 0.1 * l[i][3] - 0.13 * l[i][2]))); many([[...a, ...b.reverse()]], gr); };
      const lid = (z, c, o) => many([[...plan(o).map((p) => q(p[0], p[1], z)), q(-0.43, -0.43, z)]], c), A = (a, z, o) => q(C + Math.cos(a) * (R + (o || 0)), C + Math.sin(a) * (R + (o || 0)), z), arc = (a0, a1, z, o) => span(a0, a1, 9).map((a) => A(a, z, o));
      band(0, H, WALL, 0); band(0, 0.05, '#a89c90', 0.004); lid(H, ROOF, 0); band(H - 0.05, H + 0.03, '#fbf1dc', 0.025);
      // 大厅的翘角屋顶，lv 2 重檐
      if (big) { eave(4, 0.5, H + 0.06, 0.3, 0.16, EAVE, '#ecd9b6', 5); eave(4, 0.4, H + 0.27, 0.05, 0.26, EAVE, '#ecd9b6', 4); } else eave(4, 0.5, H + 0.06, 0.06, 0.32, EAVE, '#ecd9b6', 5);
      // 台口和幕
      many([[...arc(V + 0.62, V - 0.62, 0.02, 0.006), ...arc(V - 0.62, V + 0.62, G, 0.006)]], glow ? LIT : '#ecca96'); many([[...arc(V + 0.62, V - 0.62, 0.02, 0.008), ...arc(V - 0.62, V + 0.62, 0.075, 0.008)]], EAVE);
      many([1, -1].map((s) => [[0.62, 0.02], [0.43, 0.02], [0.47, 0.15], [0.35, 0.185], [0.24, 0.235], [0.14, 0.3], [0.05, 0.37], [0, G], [0.62, G]].map(([a, z]) => A(V + s * a, z, 0.01))), PLUM); rails([1, -1].flatMap((s) => [[[0.22, G], [0.36, 0.26], [0.5, 0.17], [0.53, 0.03]], [[0.44, G], [0.52, 0.28], [0.55, 0.17]]].map((l) => l.map(([a, z]) => A(V + s * a, z, 0.012)))), '#74405a', 0.016);
      // 雨棚和一圈灯泡
      many([[...arc(V + 0.75, V - 0.75, G + 0.02, 0), ...arc(V - 0.75, V + 0.75, G + 0.02, 0.08)]], '#fbf1dc'); { const g = E.g; many([[...arc(V + 0.75, V - 0.75, G - 0.05, 0.08), ...arc(V - 0.75, V + 0.75, G + 0.02, 0.08)]], PLUM); dots(span(V + 0.68, V - 0.68, 9).map((a) => A(a, G - 0.015, 0.08)), 0.021, glow ? '#ffe6b0' : '#f6e3bd'); }
      // 售票亭
      B.box(-0.44, 0.3, 0, -0.27, 0.44, 0.28, PLUM); many([fr(-0.41, 0.12, -0.3, 0.24, 0.442)], glow ? LIT : '#f6e8c4'); { const a = [q(-0.47, 0.47, 0.27), q(-0.24, 0.47, 0.27), q(-0.24, 0.27, 0.27), q(-0.355, 0.37, 0.41)]; many([[a[0], a[1], a[3]]], sh('#fbf1dc', 0.94)); many([[a[1], a[2], a[3]]], sh('#fbf1dc', 0.8)); }
      many([-0.33, -0.2].map((v) => sd(v - 0.045, 0.14, v + 0.045, H - 0.16, C + R + 0.004)), glow ? LIT : PLUM);
      // 两张大脸谱
      const mask = (a, z, k, face, ink, tilt) => { const p = A(a, z, 0.06), g = E.g, w = S * 0.235 * k, h = S * 0.33 * k; g.save(); g.translate(p[0], p[1]); g.rotate(tilt); const shape = (dx, dy, c, z) => { const [w0, h0] = [w, h], w1 = z || 1; g.fillStyle = c; shell(dx, dy, w0 * w1, h0 * w1); }, shell = (dx, dy, w, h) => { g.beginPath(); g.moveTo(dx, dy - h * 0.92); g.bezierCurveTo(dx + w * 0.8, dy - h, dx + w * 1.12, dy - h * 0.55, dx + w, dy - h * 0.05); g.bezierCurveTo(dx + w * 0.92, dy + h * 0.5, dx + w * 0.4, dy + h, dx, dy + h); g.bezierCurveTo(dx - w * 0.4, dy + h, dx - w * 0.92, dy + h * 0.5, dx - w, dy - h * 0.05); g.bezierCurveTo(dx - w * 1.12, dy - h * 0.55, dx - w * 0.8, dy - h, dx, dy - h * 0.92); g.fill(); };
        shape(S * 0.04, S * 0.03, '#4a2c3a', 1.06); if (face === PLUM) shape(0, 0, '#f6ecd8', 1.08); shape(0, 0, face); g.fillStyle = ink; g.beginPath(); [1, -1].forEach((s) => { g.moveTo(s * w * 0.16, h * 0.08); g.bezierCurveTo(s * w * 0.3, -h * 0.2, s * w * 0.62, -h * 0.5, s * w * 0.9, -h * 0.5); g.bezierCurveTo(s * w * 0.95, -h * 0.1, s * w * 0.62, h * 0.22, s * w * 0.16, h * 0.08); }); g.moveTo(0, -h * 0.86); g.quadraticCurveTo(w * 0.3, -h * 0.5, 0, -h * 0.2); g.quadraticCurveTo(-w * 0.3, -h * 0.5, 0, -h * 0.86); g.moveTo(-w * 0.34, h * 0.52); g.quadraticCurveTo(0, h * 0.72, w * 0.34, h * 0.52); g.quadraticCurveTo(0, h * 0.95, -w * 0.34, h * 0.52); g.fill(); g.fillStyle = glow ? LIT : face; g.beginPath(); [1, -1].forEach((s) => { g.moveTo(s * w * 0.66, -h * 0.13); g.ellipse(s * w * 0.5, -h * 0.13, w * 0.16, h * 0.075, -s * 0.5, 0, TAU); }); g.fill(); g.restore(); };
      const mz = big ? 1 : 0.86, mk = big ? 1.12 : 1; mask(V - 0.5, mz, mk, PLUM, '#f6ecd8', 0.12); mask(V + 0.5, mz, mk, '#f8efdc', PLUM, -0.12);
    }

    if (kind === 'tea') {
      const WALL = '#ead9b8', JADE = '#5f988a', ROOF = '#7b7480', WOOD = '#8d6a4e', V8 = see(8);
      const oct = (r, z0, z1, c, top) => { const a = ring(r, z0, 8), b = ring(r, z1, 8); V8.forEach((i) => many([[a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i]]], sh(c, tone(i, 8)))); if (top) many([b], top); return [a, b]; };
      const floor = (r, z, h) => { const [a, b] = oct(r, z, z + h, WALL), w = [], f = (i, k, m) => mix(mix(a[i], a[(i + 1) % 8], k), mix(b[i], b[(i + 1) % 8], k), m); V8.forEach((i) => w.push([f(i, 0.18, 0.34), f(i, 0.82, 0.34), f(i, 0.82, 0.9), f(i, 0.18, 0.9)])); many(w, glow ? LIT : '#6d5647'); rails(V8.concat([(V8[V8.length - 1] + 1) % 8]).map((i) => [a[i], b[i]]).concat([V8.concat([(V8[V8.length - 1] + 1) % 8]).map((i) => mix(a[i], b[i], 0.32))]), WOOD, 0.03); };
      let z = 0.05; const top = big ? 0.92 : 0.58, R = S * (big ? 0.35 : 0.33), b = q(0, 0, top + 0.02);
      if (still) {
        oct(0.44, 0, z, '#b7ab9a', '#d6cab2'); floor(0.36, z, 0.37); eave(8, 0.45, z + 0.35, big ? 0.3 : 0.2, 0.18, ROOF, JADE, 3); if (big) { floor(0.29, 0.55, 0.21); eave(8, 0.4, 0.74, 0.2, 0.18, ROOF, JADE, 3); }
        teapot(b, R, JADE);
      }
      if (moving) { const g = E.g, t = E.t; g.globalAlpha = 0.8; [[1.55, -1.6, 0], [0.05, -2.12, 1.7]].forEach(([u, v, k]) => { const p = [b[0] + u * R, b[1] + v * R], l = span(0, 1, 6).map((h) => [p[0] + Math.sin(h * 5 + t * 1.6 + k) * R * 0.13 * (0.3 + h), p[1] - h * R * 0.52]); rails([l], '#ffffff', 0.05); }); g.globalAlpha = 1; }
    }
    function teapot(b, R, c) {
      const g = E.g, X = (u) => b[0] + u * R, Y = (v) => b[1] + v * R, dk = sh(c, 0.62); g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = dk; g.lineWidth = R * 0.24; g.beginPath(); g.moveTo(X(-0.72), Y(-1.3)); g.bezierCurveTo(X(-1.75), Y(-1.75), X(-1.75), Y(-0.45), X(-0.8), Y(-0.5)); g.stroke();
      g.fillStyle = sh(c, 0.8); g.beginPath(); g.moveTo(X(0.6), Y(-0.35)); g.bezierCurveTo(X(1.25), Y(-0.4), X(1.05), Y(-1.2), X(1.45), Y(-1.5)); g.lineTo(X(1.66), Y(-1.38)); g.bezierCurveTo(X(1.42), Y(-1), X(1.5), Y(-0.25), X(0.6), Y(0)); g.fill();
      oval([X(0), Y(0)], R * 0.62, R * 0.2, dk); oval([X(0), Y(-0.8)], R, R * 0.84, sh(c, 0.82)); oval([X(-0.07), Y(-0.86)], R * 0.9, R * 0.74, c); oval([X(-0.36), Y(-1.12)], R * 0.3, R * 0.2, sh(c, 1.45), -0.5);
      oval([X(0), Y(-1.5)], R * 0.56, R * 0.2, dk); oval([X(0), Y(-1.56)], R * 0.5, R * 0.24, sh(c, 1.12)); oval([X(0), Y(-1.86)], R * 0.15, R * 0.15, dk);
    }
  }
  // 夜里给 light() 用的灯位：[x, y, z, 半径]
  tradeLamp(kind, x, y, lv) { const b = lv > 1; return kind === 'inn' ? [x - 0.28, y - 0.28, b ? 1.1 : 0.85, 1.05] : kind === 'yard' ? [x - 0.15, y + 0.2, 0.25, 0.8] : kind === 'opera' ? [x + 0.15, y + 0.2, b ? 0.8 : 0.5, 1] : [x + 0.1, y + 0.15, b ? 0.6 : 0.3, 0.95]; }
