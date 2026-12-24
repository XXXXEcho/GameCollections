  // 码头与商帮：会馆、货栈、市廊、木栈桥、防波堤。x 7 到 19，y -9 到 4，东边是海
  zoneDocks(E, add) {
    const { poly, line, oval, shade, P } = E, g = E.pen, TAU = E.TAU;
    const wall = '#efe6d2', tile = '#8a8288', wood = '#a98a68', stone = '#b7ab9a', brick = '#cfb29b', deep = '#7a6d62', pave = '#dfd3bb', leaf = ['#6f8a5c', '#86a06c', '#9db580'];
    const dark = () => E.night > 0.5, glass = () => (dark() ? '#ffd58a' : '#8b9a9c'), warm = (c, f) => (dark() ? '#ffd58a' : shade(c, f));
    const lamp = (x, y, z, r) => { const L = (this.lamps = this.lamps || []); if (!L.some((l) => l[0] === x && l[1] === y)) L.push([x, y, z, r]); };
    // ---- 小工具：同色的细节并成一笔画完，省笔数 ----
    const path = (pts) => { pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
    const fill = (list, c) => { g.fillStyle = c; g.beginPath(); list.forEach(path); g.fill(); };
    const rule = (list, c, w) => { g.strokeStyle = c; g.lineWidth = Math.max(0.5, E.S * w); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); list.forEach((l) => l.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))); g.stroke(); };
    const blob = (list, c) => { g.fillStyle = c; g.beginPath(); list.forEach(([x, y, a, b]) => { g.moveTo(x + a, y); g.ellipse(x, y, a, b, 0, 0, TAU); }); g.fill(); };
    // 布景自己的受光：朝左下的墙亮，朝右下的墙收一点灰
    const frame = (x, y, z, sw, k) => { const F = E.frame(x, y, z, sw, k), a = F.front, b = F.side; F.FV = sw ? 0.76 : 0.95; F.FU = sw ? 0.95 : 0.76; F.front = (p, q, r, s, v, c, f) => a(p, q, r, s, v, c, f || F.FV); F.side = (p, q, r, s, u, c, f) => b(p, q, r, s, u, c, f || F.FU); F.box = (u0, v0, z0, u1, v1, z1, c, t) => { F.front(u0, z0, u1, z1, v1, c); F.side(v0, z0, v1, z1, u1, c); F.top(u0, v0, u1, v1, z1, t || c); }; return F; };
    // 光从左上来，影子落在右手边
    const cast = (x0, y0, x1, y1, h) => { const d = h * 0.42; fill([[P(x1, y0, 0), P(x1 + d, y0 + d * 0.3, 0), P(x1 + d, y1 + d * 0.3, 0), P(x1, y1, 0)]], 'rgba(60,20,50,.13)'); };
    const flat = (x, y, pts, c, b) => add(x, y, () => this.shape(E, pts, c), b || -60);
    const slab = (x0, y0, x1, y1, c, b) => add((x0 + x1) / 2, (y0 + y1) / 2, () => fill([[P(x0, y0, 0.004), P(x1, y0, 0.004), P(x1, y1, 0.004), P(x0, y1, 0.004)]], c), b || -50);
    // 立面上的方块、拱门、圆窗：at 是 (沿墙, 高) 到屏幕的函数
    const quad = (at, a, z0, b, z1) => [at(a, z0), at(b, z0), at(b, z1), at(a, z1)];
    const arch = (at, m, r, z0, z1) => { const pts = [at(m - r, z0)]; for (let i = 0; i < 7; i++) { const a = Math.PI - (i / 6) * Math.PI; pts.push(at(m + Math.cos(a) * r, z1 - r * 0.7 + Math.sin(a) * r * 0.7)); } pts.push(at(m + r, z0)); return pts; };
    const ring = (at, m, z, r) => Array.from({ length: 14 }, (_, i) => at(m + Math.cos((i / 14) * TAU) * r, z + Math.sin((i / 14) * TAU) * r));
    // 两坡瓦顶，瓦垄疏一点，屋脊两头微翘
    const roof = (F, u0, v0, u1, v1, h, r, gap, tl = tile) => {
      const q = F.q, m = (v0 + v1) / 2, n = Math.max(2, Math.round((u1 - u0) / (gap || 0.2))), f = F.swap ? 0.9 : 0.98, L = [];
      poly([q(u0, v0, h), q(u1, v0, h), q(u1, m, h + r), q(u0, m, h + r)], shade(tl, 1.12)); poly([q(u0, v1, h), q(u1, v1, h), q(u1, m, h + r), q(u0, m, h + r)], shade(tl, f));
      for (let i = 1; i < n; i++) { const u = u0 + ((u1 - u0) * i) / n; L.push([q(u, v1, h), q(u, m, h + r)]); } rule(L, shade(tl, f - 0.09), 0.014);
      rule([[q(u0, v1, h), q(u1, v1, h)]], shade(tl, f - 0.22), 0.03); rule([[q(u0, m, h + r + 0.06), q(u0 + 0.12, m, h + r + 0.02), q(u1 - 0.12, m, h + r + 0.02), q(u1, m, h + r + 0.06)]], shade(tl, 0.68), 0.045);
    };
    // 马头墙：一级一级往中间升，墙头压灰瓦，外角翘起。seg 是 [起, 止, 高]，沿 v 走
    const steps = (F, u0, u1, seg, c) => {
      const q = F.q, n = seg.length, o = 0.035, last = seg[n - 1], tip = []; poly([q(u1, seg[0][0], 0), ...seg.flatMap(([a, b, h]) => [q(u1, a, h), q(u1, b, h)]), q(u1, last[1], 0)], shade(c, F.FU)); F.front(u0, 0, u1, last[2], last[1], c);
      seg.forEach(([a, b, h], i) => {
        const up = i && seg[i - 1][2] > h, dn = i === n - 1 || seg[i + 1][2] < h, l = i && up ? a : a - o, r = dn ? b + o : b, y = h + 0.06; if (dn && i < n - 1) F.front(u0, seg[i + 1][2], u1, h, b, c);
        F.box(u0 - o, l, h, u1 + o, r, y, tile, '#9a9298'); if (dn) tip.push([q(u1 + o, r - 0.16, y), q(u1 + o, r, y), q(u1 + o, r + 0.035, y + 0.075)]); if (!up) tip.push([q(u1 + o, l + 0.16, y), q(u1 + o, l, y), q(u1 + o, l - 0.035, y + 0.075)]);
      }); fill(tip, shade(tile, F.FU - 0.05));
    };
    // 树：一团整的树冠，三层叶色，左上受光。松树是几层平平的云片
    const tree = (x, y, k, s) => add(x, y, () => {
      const p = P(x, y, 0), S = E.S * k, t = s % 2 ? 1 : -1; E.shadow(x + 0.07 * k, y, 0.27 * k, 0.15); rule([[[p[0], p[1]], [p[0] + t * S * 0.02, p[1] - S * 0.45]]], '#8d7560', 0.085 * k);
      const B = [[-0.29, 0.56, 0.23], [0.29, 0.58, 0.24], [0, 0.5, 0.24], [-0.19 * t, 0.82, 0.27], [0.2 * t, 0.78, 0.26], [0.02 * t, 1.0, 0.22]], at = (l, dx, dy, m, n) => l.map((b) => [p[0] + (b[0] + dx) * S, p[1] - (b[1] + dy) * S, b[2] * S * m, b[2] * S * n]);
      blob(at(B, 0, 0, 1, 0.88), leaf[0]); blob(at(B, -0.035, 0.05, 0.85, 0.7), leaf[1]); blob(at([B[0], B[3], B[5]], -0.06, 0.09, 0.55, 0.38), leaf[2]);
    });
    const pine = (x, y, k, t, z) => add(x, y, () => {
      const p = P(x, y, z || 0), S = E.S * k; E.shadow(x + 0.07 * k, y, 0.27 * k, 0.15, z); const at = (a, b) => [p[0] + a * S * t, p[1] - b * S]; rule([[at(0, 0), at(0.05, 0.3), at(-0.04, 0.6), at(0.04, 1.0)], [at(-0.01, 0.5), at(0.26, 0.62)]], '#8d7560', 0.06 * k);
      const B = [[-0.22, 0.6, 0.27, 0.1], [0.3, 0.68, 0.24, 0.09], [-0.12, 0.88, 0.27, 0.1], [0.08, 1.1, 0.23, 0.1]], lay = (dx, dy, m) => B.map((b) => { const q = at(b[0], b[1] + dy); return [q[0] + dx * S, q[1], b[2] * S * m, b[3] * S * m]; }); blob(lay(0, 0, 1), leaf[0]); blob(lay(-0.02, 0.03, 0.88), leaf[1]); blob(lay(-0.06, 0.055, 0.5), leaf[2]);
    });
    const bush = (x, y, k) => add(x, y, () => { const p = P(x, y, 0), S = E.S * k, at = (l, m) => l.map((b) => [p[0] + b[0] * S, p[1] - b[1] * S, b[2] * S * m, b[2] * S * 0.76 * m]); E.shadow(x + 0.04, y, 0.17 * k, 0.12); blob(at([[-0.16, 0.05, 0.13], [0.16, 0.06, 0.13], [0, 0.12, 0.17]], 1), leaf[0]); blob(at([[-0.17, 0.08, 0.13], [0.13, 0.09, 0.13], [-0.02, 0.16, 0.16]], 0.82), leaf[1]); });
    // 木箱和茶包，一堆一堆放
    const crate = (x, y, w, h, c, z, tea) => { const F = frame(x, y, z || 0, false, 1), q = F.q, d = w * 0.8; F.box(-w, -d, 0, w, d, h, c); if (tea) rule([[q(0, d, 0), q(0, d, h), q(0, -d, h)], [q(-w, 0, h), q(w, 0, h), q(w, 0, 0)]], shade(c, 0.78), 0.016); else rule([[q(-w, d, h * 0.5), q(w, d, h * 0.5), q(w, -d, h * 0.5)]], shade(c, 0.66), 0.014); };
    const pile = (x, y, z, tea) => add(x, y, () => { E.shadow(x + 0.04, y - 0.02, 0.21, 0.11, z); const c = tea ? '#dccfa9' : '#bda27d', d = tea ? '#d2c49b' : '#c9b18c', k = tea ? 0.11 : 0.12; crate(x - 0.13, y - 0.1, k, k * 1.2, c, z, tea); crate(x + 0.12, y - 0.07, k, k * 1.2, d, z, tea); if (tea) crate(x - 0.06, y + 0.12, k, k * 1.2, d, z, tea); crate(x - 0.02, y - 0.1, k, k * 1.2, d, z + k * 1.2, tea); }, 0.05);
    // 长货栈：青瓦、淡砖、一排拱门
    const store = (x, y, w, l, h, r, along, c, back) => add(along ? x : x + w / 2, along ? y + w / 2 : y, () => {
      const F = frame(x, y, 0, !along, 1), q = F.q, U = l / 2, V = w / 2, n = Math.max(2, Math.round(l / 0.8)), fr = (u, z) => q(u, V + 0.003, z), sd = (v, z) => q(U + 0.003, v, z), fv = F.FV, ms = Array.from({ length: n }, (_, i) => -U + (l * (i + 0.5)) / n);
      along ? cast(x - U, y - V, x + U, y + V, h + r * 0.4) : cast(x - V, y - U, x + V, y + U, h + r * 0.4); F.front(-U, 0, U, h, V, c, fv); poly([q(U, -V, 0), q(U, V, 0), q(U, V, h), q(U, 0, h + r), q(U, -V, h)], shade(c, F.FU));
      fill([quad(fr, -U, 0, U, 0.07), ...ms.map((m) => arch(fr, m, 0.15, 0.07, 0.48))], shade(stone, fv)); fill([quad(sd, -V, 0, V, 0.07), arch(sd, 0, 0.22, 0.07, h * 0.88)], shade(stone, F.FU)); fill(ms.map((m) => arch(fr, m, 0.11, 0.07, 0.43)), shade(deep, fv)); fill([arch(sd, 0, 0.17, 0.07, h * 0.8)], shade(wood, F.FU)); rule([[sd(0, 0.07), sd(0, h * 0.78)]], shade(wood, 0.6), 0.014);
      fill([ring(sd, 0, h + r * 0.42, 0.075)], warm(deep, F.FU)); roof(F, -U - 0.03, -V - 0.07, U + 0.05, V + 0.07, h, r, 0.24, '#9a9394'); rule([[q(U + 0.055, -V - 0.07, h - 0.02), q(U + 0.055, 0, h + r - 0.02), q(U + 0.055, V + 0.07, h - 0.02)]], shade(wall, F.FU + 0.02), 0.045);
    }, back || 0);

    // ---- 铺地：一条商街，连着会馆前的小广场和海边的石埠 ----
    flat(9, -2.2, [[6.9, -1.2], [7, -3.6], [9, -3.9], [11.6, -3.8], [11.8, -0.8], [9.4, -0.7]], pave); flat(13.2, -2.6, [[10.7, -0.2], [10.7, -4.4], [11.3, -5.4], [14.6, -5.4], [16, -4], [16, -0.2]], pave, -61); flat(16.9, -2.8, [[15, -0.2], [15.2, -5.3], [16.4, -5.8], [18.3, -5.6], [18.5, -3], [18.55, 0], [17.9, 1.7], [17, 1.5], [16.75, 0.3]], pave, -62);
    slab(10.65, -1.8, 13.4, 0.39, pave, -59); slab(13.3, -1.8, 16.6, 0.39, pave, -59); slab(12.68, -1.6, 13.32, 0.39, '#e9e0ca');

    // ---- 会馆：三级马头墙的大门面，前面是戏台院子 ----
    const hx = 13, hy = -4;
    add(hx, hy, () => {
      const F = frame(hx, hy, 0, false, 1), G = frame(hx, hy + 0.95, 0, true, 1), s = 0.053, at = (v, z) => G.q(s, v, z), sd = (v, z) => F.q(1.703, v, z), f = G.FU; cast(hx - 1.7, hy - 0.95, hx + 1.72, hy + 0.95, 1.5);
      const side = [[-0.95, -0.62, 1.28], [-0.62, -0.3, 1.58], [-0.3, 0.3, 1.9], [0.3, 0.62, 1.58], [0.62, 0.95, 1.28]]; steps(F, -1.7, -1.6, side, wall); roof(F, -1.6, -0.95, 1.6, 0.95, 1.16, 0.66, 0.2);
      steps(F, 1.6, 1.7, side, wall); fill([quad(sd, -0.95, 0, 0.95, 0.16), ...[-0.5, 0.5].map((v) => arch(sd, v, 0.13, 0.62, 0.98))], shade(stone, F.FU)); fill([-0.5, 0.5].map((v) => arch(sd, v, 0.09, 0.66, 0.93)), warm('#8b9a9c', F.FU));
      steps(G, -0.05, 0.05, [[-1.74, -1.12, 1.3], [-1.12, -0.52, 1.64], [-0.52, 0.52, 2.02], [0.52, 1.12, 1.64], [1.12, 1.74, 1.3]], wall);
      const R = [[-1.43, 0.86], [-0.82, 1.1], [0.82, 1.1], [1.43, 0.86]]; fill([[-1.12, 1.62], [-0.52, 2], [0.52, 2], [1.12, 1.62]].map(([v, z]) => quad(at, v - 0.03, 0.18, v + 0.03, z)), shade('#dfd4bd', f)); fill([quad(at, -1.74, 0, 1.74, 0.18), quad(at, -0.36, 0.05, 0.36, 1), arch(at, -0.82, 0.17, 0.05, 0.66), arch(at, 0.82, 0.17, 0.05, 0.66), ...R.map(([v, z]) => ring(at, v, z, 0.13))], shade(stone, f));
      fill([quad(at, -0.25, 0.05, 0.25, 0.84), arch(at, -0.82, 0.12, 0.05, 0.6), arch(at, 0.82, 0.12, 0.05, 0.6)], shade('#96785e', f)); rule([[at(0, 0.05), at(0, 0.84)]], '#6c5544', 0.016); fill([quad(at, -0.34, 1.16, 0.34, 1.42)], shade(wood, f)); fill([quad(at, -0.3, 1.2, 0.3, 1.38)], shade('#66807a', f));
      fill(R.map(([v, z]) => ring(at, v, z, 0.095)), warm('#8b9a9c', f)); rule(R.flatMap(([v, z]) => [[at(v, z - 0.095), at(v, z + 0.095)], [at(v - 0.095, z), at(v + 0.095, z)]]), shade(stone, f), 0.02);
      poly([G.q(s, -0.46, 1.12), G.q(s, 0.46, 1.12), G.q(s + 0.2, 0.5, 1), G.q(s + 0.2, -0.5, 1)], shade(tile, 0.98)); rule([[G.q(s + 0.2, -0.54, 1.05), G.q(s + 0.2, -0.42, 1), G.q(s + 0.2, 0.42, 1), G.q(s + 0.2, 0.54, 1.05)]], shade(tile, 0.68), 0.035); [-0.42, 0.42].forEach((v) => E.lantern(G.q(s + 0.14, v, 0.86), E.S * 0.055, '#c98d74', dark()));
    });
    // 院子：矮墙、石板、戏台、一棵松
    add(hx, -2.35, () => { const F = frame(hx, -2.3, 0, false, 1), q = F.q; F.box(-1.74, -0.68, 0, 1.74, 0.66, 0.05, '#cfc4ae', '#e2d8c2'); F.top(-0.32, -0.68, 0.32, 0.66, 0.052, '#ece4d0'); rule([-4, -3, -2, -1, 1, 2, 3, 4].map((i) => [q(i * 0.36, -0.66, 0.053), q(i * 0.36, 0.64, 0.053)]), '#d5cab4', 0.012); }, -20);
    const low = (x0, y0, x1, y1, b) => add((x0 + x1) / 2, (y0 + y1) / 2, () => { const F = frame(0, 0, 0, false, 1); F.box(x0, y0, 0, x1, y1, 0.34, wall); F.box(x0 - 0.03, y0 - 0.03, 0.34, x1 + 0.03, y1 + 0.03, 0.39, tile, '#9a9298'); }, b || 0);
    low(11.26, -2.95, 11.34, -1.62); low(14.66, -2.95, 14.74, -1.62); low(11.26, -1.68, 12.56, -1.6); low(13.44, -1.68, 14.74, -1.6, -0.2);
    [12.6, 13.4].forEach((x) => add(x, -1.64, () => { const F = frame(x, -1.64, 0, false, 1), a = F.q(0, 0, 0.78), n = 0.12; F.box(-0.07, -0.07, 0, 0.07, 0.07, 0.6, stone); poly([F.q(-n, n, 0.6), F.q(n, n, 0.6), a], shade(tile, 0.98)); poly([F.q(n, n, 0.6), F.q(n, -n, 0.6), a], shade(tile, 0.84)); }, 0.1));
    add(12.05, -2.4, () => {
      const F = frame(12.02, -2.38, 0.05, false, 1), q = F.q, sd = (u) => (v, z) => q(u, v, z), post = (u, v) => F.box(u - 0.025, v - 0.025, 0.26, u + 0.025, v + 0.025, 0.98, '#9a7c60'); E.shadow(12.2, -2.35, 0.46, 0.12, 0.05); F.box(-0.46, -0.42, 0, 0.46, 0.42, 0.26, stone, dark() ? '#e2bd86' : '#ccb08a'); rule([1, 2, 3].map((i) => [q(-0.46, -0.42 + i * 0.21, 0.262), q(0.46, -0.42 + i * 0.21, 0.262)]), '#b39570', 0.012);
      post(-0.4, -0.36); fill([quad(sd(-0.36), -0.36, 0.26, 0.36, 0.86)], dark() ? '#d9a98c' : '#c2a08e'); fill([quad(sd(-0.358), -0.2, 0.36, 0.2, 0.76)], dark() ? '#f0d5a8' : '#dccab0'); post(0.4, -0.36); post(-0.4, 0.36); post(0.4, 0.36); F.front(-0.42, 0.88, 0.42, 0.98, 0.37, wood); F.side(-0.36, 0.88, 0.36, 0.98, 0.41, wood);
      const e = 0.6, d = 0.56, a = [q(-e, d, 0.97), q(e, d, 0.97), q(e, -d, 0.97), q(-e, -d, 0.97)], m = [q(-0.26, 0.2, 1.24), q(0.26, 0.2, 1.24), q(0.26, -0.2, 1.24), q(-0.26, -0.2, 1.24)], mix = (s, t, k) => [s[0] + (t[0] - s[0]) * k, s[1] + (t[1] - s[1]) * k], ks = [0.14, 0.28, 0.42, 0.58, 0.72, 0.86];
      poly([a[3], a[2], m[2], m[3]], shade(tile, 1.1)); poly([a[0], a[3], m[3], m[0]], shade(tile, 1.14)); poly([a[0], a[1], m[1], m[0]], shade(tile, 0.98)); poly([a[1], a[2], m[2], m[1]], shade(tile, 0.82)); rule(ks.map((k) => [mix(a[0], a[1], k), mix(m[0], m[1], k)]), shade(tile, 0.88), 0.014); rule(ks.map((k) => [mix(a[1], a[2], k), mix(m[1], m[2], k)]), shade(tile, 0.74), 0.014);
      poly([q(0.27, 0.21, 1.23), q(0.27, -0.21, 1.23), q(0.27, 0, 1.44)], shade(wall, 0.74)); roof(F, -0.3, -0.24, 0.3, 0.24, 1.22, 0.23, 0.12); rule([[q(-0.65, 0.61, 1.05), a[0], q(-0.45, d, 0.97), q(0.45, d, 0.97), a[1], q(0.65, 0.61, 1.05)], [a[1], q(e, 0.4, 0.97), q(e, -0.4, 0.97), q(0.65, -0.61, 1.05)], [a[0], m[0]], [a[1], m[1]], [a[2], m[2]]], shade(tile, 0.68), 0.03);
      [[-0.3, 0.44], [0.3, 0.44], [0.46, -0.1]].forEach(([u, v]) => E.lantern(q(u, v, 0.8), E.S * 0.045, '#c98d74', dark()));
    });
    pine(14.2, -2.25, 0.85, 1, 0.05); lamp(13, -2.75, 0.55, 1.6); lamp(12.05, -2.3, 0.6, 1.1);

    // ---- 市廊：一长排骑楼，楼下六个拱，楼上小窗，挑出布棚 ----
    [[8.2, 0], [9.86, 1]].forEach(([x, n]) => add(x, -2.7, () => {
      const F = frame(x, -2.85, 0, false, 1), q = F.q, U = 0.83, c = n ? '#e6d9c4' : wall, at = (u, z) => q(u, 0.453, z), S3 = [[-0.5, -0.2, 1.12], [-0.2, 0.2, 1.36], [0.2, 0.52, 1.12]], ms = [-0.5, 0, 0.5]; if (n) cast(x - U, -3.35, x + U, -2.35, 1); steps(F, -U, -U + 0.07, S3, wall);
      F.front(-U + 0.05, 0, U - 0.05, 1.06, 0.45, c); fill([quad(at, -U + 0.05, 0.62, U - 0.05, 0.66), ...ms.map((m) => quad(at, m - 0.09, 0.72, m + 0.09, 0.96))], shade(stone, 0.92)); fill(ms.map((m) => arch(at, m, 0.2, 0, 0.56)), dark() ? '#e9b974' : '#93826f'); fill(ms.map((m) => quad(at, m - 0.062, 0.747, m + 0.062, 0.933)), warm('#8b9a9c', 0.9)); fill(ms.map((m) => quad(at, m - 0.17, 0, m + 0.17, 0.15)), shade(wood, 0.88));
      ['#c9b48c', '#a9b48c', '#c7a68c'].forEach((k, j) => blob(ms.map((m, i) => { const p = at(m + (((i + j) % 3) - 1) * 0.1, 0.18); return [p[0], p[1], E.S * 0.055, E.S * 0.04]; }), k)); roof(F, -U + 0.06, -0.5, U - 0.06, 0.54, 1.04, 0.34, 0.2); steps(F, U - 0.07, U, S3, wall);
    }));
    [[7.7, '#d0bfa2'], [8.7, '#b9c2ab'], [10.36, '#d0bfa2']].forEach(([x, c]) => add(x, -2.1, () => { const F = frame(x, -2.39, 0, false, 1), q = F.q; rule([-0.23, 0.23].map((u) => [q(u, 0.28, 0.44), q(u, 0.28, 0)]), '#9a836c', 0.02); poly([q(-0.24, 0, 0.6), q(0.24, 0, 0.6), q(0.25, 0.3, 0.46), q(-0.25, 0.3, 0.46)], shade(c, 0.98)); fill([[q(-0.25, 0.3, 0.46), q(0.25, 0.3, 0.46), q(0.25, 0.3, 0.41), q(-0.25, 0.3, 0.41)]], shade(c, 0.82)); }, 0.3)); lamp(8.2, -2.2, 0.35, 1.1); lamp(9.86, -2.2, 0.35, 1.1);
    // 灶头一缕炊烟
    add(10.4, -3.1, () => { for (let i = 0; i < 3; i++) { const k = (E.t * 0.09 + i / 3) % 1, p = P(10.4 + k * 0.2, -3.1 - k * 0.1, 1.45 + k * 1.1); g.globalAlpha = (1 - k) * 0.28; oval(p, E.S * (0.06 + k * 0.13), E.S * (0.05 + k * 0.1), '#f4efe4'); } g.globalAlpha = 1; }, 1);

    // ---- 货栈 ----
    store(16.4, -3.3, 0.94, 3.4, 0.76, 0.42, false, brick); store(17.52, -3.3, 0.94, 3.4, 0.76, 0.42, false, '#d6c3ad', 0.1); store(9.4, -5.9, 0.95, 2.6, 0.7, 0.4, true, brick); store(15.1, -7.6, 0.85, 1.9, 0.62, 0.36, true, '#dccdb6');
    pile(15.75, -1.35, 0); pile(17.3, -1.05, 0, 1); pile(17.85, -1.0, 0); lamp(17, -1.3, 0.5, 1.1);

    // ---- 树：三两成丛 ----
    tree(11.7, -0.95, 0.85, 2); bush(11.15, -0.55, 0.95); bush(11.35, -0.15, 0.8);
    [[8.85, -4.5, 1, 5], [8.1, -4.75, 0.8, 6], [15.4, -5.6, 0.95, 7], [15.95, -6.1, 0.75, 2], [18, 2, 0.85, 1], [18.05, 2.75, 0.7, 2]].forEach((t) => tree(...t)); bush(17.85, 3.3, 0.9);

    // 三根灯杆，夜里照着水边
    [[18.5, -1.2, 0.07], [18.38, -4.2, 0.07], [13.62, 3.72, 0.11]].forEach(([x, y, z]) => { lamp(x, y, z + 0.62, 0.9); add(x, y, () => { const F = frame(x, y, z, false, 1), q = F.q; rule([[q(0, 0, 0), q(0, 0, 0.56)]], '#8d7560', 0.035); F.box(-0.055, -0.055, 0.54, 0.055, 0.055, 0.68, dark() ? '#ffd58a' : '#e0d5bb'); fill([[q(-0.09, 0.09, 0.68), q(0.09, 0.09, 0.68), q(0.09, -0.09, 0.68), q(0, 0, 0.78)]], shade(tile, 0.8)); }, 0.1); });

    // ---- 江边木栈桥和两条福船 ----
    [[11.95, 1.05], [13.95, 0.95]].forEach(([x, w], n) => add(x, 3.9, () => {
      const y0 = n ? 3.55 : 3.3, y1 = n ? 4.5 : 4.35, F = frame(0, 0, 0, false, 1), a = x - w, b = x + w, pile_ = '#947c64'; fill([[P(a, y1, -0.1), P(b, y1, -0.1), P(b, y1 + 0.22, -0.1), P(a, y1 + 0.22, -0.1)]], 'rgba(45,80,85,.14)'); for (let i = 0; i < 5; i++) { const u = a + 0.08 + ((b - a - 0.16) * i) / 4; F.box(u - 0.035, y1 - 0.09, -0.24, u + 0.035, y1 - 0.02, 0.06, pile_); }
      F.box(a, y0, 0.05, b, y1, 0.11, wood, '#c9b18c'); rule(Array.from({ length: 9 }, (_, i) => [F.q(a + ((b - a) * (i + 1)) / 10, y0, 0.112), F.q(a + ((b - a) * (i + 1)) / 10, y1, 0.112)]), '#b59b77', 0.012); fill([0.1, 0.5, 0.9].map((k) => quad((u, z) => F.q(u, y1 - 0.04, z), a + (b - a) * k - 0.03, 0.11, a + (b - a) * k + 0.03, 0.24)), pile_);
    }, -8));
    pile(11.35, 3.7, 0.11); pile(12.5, 3.72, 0.11, 1); pile(14.45, 3.85, 0.11);
    // 船：k 是大小，sails 0 没有桅，1 一张大帆，2 两张帆
    const junk = (x, y, k, seed, sails, swap, move) => add(x, y, () => {
      const X = move ? move() : x, F = frame(X, y, seed ? Math.sin(E.t * 0.9 + seed) * 0.012 : 0, swap, k), q = (u, v, h) => F.q(u * k, v * k, h), c = '#a98d70', fl = swap ? 0.84 : 0.9; oval(P(X + 0.03, y + 0.05, 0), E.S * 1.05 * k, E.S * 0.4 * k, 'rgba(45,80,85,.16)', swap ? -0.5 : 0.42);
      const top = [[-0.86, 0.15, 0.46], [-0.6, 0.21, 0.34], [-0.2, 0.24, 0.22], [0.3, 0.22, 0.22], [0.66, 0.14, 0.32], [0.86, 0.08, 0.43]], bot = [[0.66, 0.06, 0], [0.3, 0.15, -0.02], [-0.3, 0.17, -0.02], [-0.72, 0.1, 0]], rim = (m, d) => top.map(([u, v, h]) => q(u, v * m, h - d));
      if (swap) fill([rim(1, 0).concat(bot.map(([u, v, h]) => q(u, v, h)))], shade(c, 0.7)); fill([rim(-1, 0).concat(rim(-0.9, 0.1).reverse())], shade(c, 0.66)); fill([rim(-0.92, 0.1).concat(rim(0.92, 0.1).reverse())], '#cbb48f');
      const mast = (u, h, w, s) => { rule([[q(u, 0, 0.12), q(u, 0, h)]], '#8a745f', 0.04 * k); const A = [[-0.42, 0.42], [-0.4, 0.75], [-0.3, 1.05], [-0.1, 1.3]], B = [[0.62, 0.4], [0.68, 0.7], [0.6, 0.98], [0.3, 1.27]], at = ([a, b]) => q(u + a * w, 0.03, 0.42 + (b - 0.42) * ((h - 0.5) / 0.9)); poly(A.map(at).concat(B.slice().reverse().map(at)), s); rule(A.map((a, i) => [at(a), at(B[i])]), shade(s, 0.84), 0.022 * k); };
      if (sails) mast(-0.12, 1.62, 0.62, '#e0d2b4'); const n = 6, a = [], b = [], u0 = sails ? -0.78 : -0.4, u1 = sails ? -0.4 : 0.2, H = sails ? 0.05 : 0; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI, v = Math.cos(t) * 0.17, h = 0.24 + Math.sin(t) * 0.22; a.push(q(u0, v, h + H)); b.push(q(u1, v, h)); } for (let i = 0; i < n; i++) poly([a[i], b[i], b[i + 1], a[i + 1]], shade('#9a8773', (swap ? 0.7 : 0.8) + (i / n) * 0.28)); fill([b], dark() ? '#f0bd74' : '#6b5b50');
      if (sails > 1) mast(0.48, 1.22, 0.4, '#e6dabf'); if (!swap) { fill([rim(1, 0).concat(bot.map(([u, v, h]) => q(u, v, h)))], shade(c, fl)); fill([[q(0.86, 0.08, 0.43), q(0.86, -0.08, 0.43), q(0.66, -0.06, 0), q(0.66, 0.06, 0)]], shade(c, 0.72)); } else { fill([[q(0.86, 0.08, 0.43), q(0.86, -0.08, 0.43), q(0.66, -0.06, 0), q(0.66, 0.06, 0)]], shade(c, 0.9)); }
      rule([rim(1, 0)], '#dccaa8', 0.03 * k); rule([top.map(([u, v, h]) => q(u, v * 0.96, h * 0.55))], shade(c, 0.74), 0.018 * k);
    }, 0.2);
    junk(12, 4.95, 0.95, 1, 2); junk(14.1, 5.05, 0.8, 4, 1);

    // ---- 东岸：石埠、防波堤、泊着的船、远处的小岛 ----
    add(18.5, -3, () => { const a = [18.2, -5.4], b = [18.56, -5.4], c = [18.8, -0.6], d = [18.42, -0.6], w = (p, z) => P(p[0], p[1], z); poly([w(b, 0.07), w(c, 0.07), w(c, -0.2), w(b, -0.2)], shade(stone, 0.76)); poly([w(d, 0.07), w(c, 0.07), w(c, -0.2), w(d, -0.2)], shade(stone, 0.95)); poly([w(a, 0.07), w(b, 0.07), w(c, 0.07), w(d, 0.07)], '#d0c6b3'); [0.12, 0.34, 0.56, 0.78].forEach((k) => { const F = frame(18.48 + k * 0.22, -5.4 + k * 4.8, 0.07, false, 1); F.box(-0.04, -0.04, 0, 0.04, 0.04, 0.1, '#978a80'); }); }, -40);
    [[18.5, 0.3, 19.8, 0.72], [19.8, 0.3, 21.4, 0.72], [20.98, 0.72, 21.4, 2.3]].forEach(([x0, y0, x1, y1], i) => add((x0 + x1) / 2, (y0 + y1) / 2, () => { const F = frame(0, 0, 0, false, 1), po = i === 2 ? [[21.06, 1.3]] : [[x0 + 0.5, 0.64]]; rule([i === 2 ? [P(x0, y1 + 0.14, 0), P(x1 + 0.16, y1 + 0.14, 0), P(x1 + 0.16, y0 - 0.3, 0)] : [P(x0 + 0.1, y1 + 0.12, 0), P(i ? 20.9 : x1, y1 + 0.12, 0)]], 'rgba(255,255,255,.24)', 0.16); F.box(x0, y0, -0.1, x1, y1, 0.16, '#b3a898', '#cdc2b0'); if (i === 1) [0.1, 0.04].forEach((z, k) => F.box(20.1, y1 + k * 0.1, -0.1, 20.5, y1 + 0.1 + k * 0.1, z, '#b3a898', '#c6bba8')); po.forEach(([x, y]) => F.box(x - 0.04, y - 0.04, 0.16, x + 0.04, y + 0.04, 0.27, '#978a80')); }, -0.4));
    add(21.19, 2.45, () => { E.drum(21.19, 2.4, -0.1, 0.3, 0.3, '#c6bba8'); const F = frame(21.19, 2.38, 0.2, false, 1), a = F.q(0, 0, 0.96); F.box(-0.12, -0.12, 0, 0.12, 0.12, 0.1, stone); F.box(-0.075, -0.075, 0.1, 0.075, 0.075, 0.6, wall); F.box(-0.09, -0.09, 0.6, 0.09, 0.09, 0.75, dark() ? '#ffd58a' : '#b9c4bf'); poly([F.q(-0.15, 0.15, 0.75), F.q(0.15, 0.15, 0.75), a], shade(tile, 0.98)); poly([F.q(0.15, 0.15, 0.75), F.q(0.15, -0.15, 0.75), a], shade(tile, 0.84)); }, 0.3); lamp(21.19, 2.4, 0.9, 1);
    junk(19.55, 1.5, 0.46, 0, 0, true); junk(20.15, 1.65, 0.46, 0, 0, true); junk(19.7, 3.1, 0.46, 0, 0); junk(23, -2.6, 0.62, 2, 2, false, () => 22.6 + Math.sin(E.t * 0.03) * 1.6);
    add(23.4, 0.2, () => { this.shape(E, [[22.5, 0.1], [23, -0.6], [23.9, -0.5], [24.4, 0.2], [23.9, 0.9], [22.9, 0.8]], '#dccda6', 'rgba(255,255,255,.28)', 0.4); this.shape(E, [[22.7, 0.1], [23.1, -0.4], [23.8, -0.35], [24.2, 0.2], [23.8, 0.65], [23, 0.6]], '#b7c995'); const p = P(24, 0.55, 0); blob([[p[0], p[1], E.S * 0.16, E.S * 0.11], [p[0] - E.S * 0.22, p[1] + E.S * 0.05, E.S * 0.11, E.S * 0.07]], '#a89d8e'); }, -3); pine(23.2, -0.05, 1, 1); pine(23.8, 0.1, 1.2, -1); bush(23.35, 0.4, 0.9);

    // ---- 北边：货栈散了，接上菜园和树林，一条土路穿过去 ----
    [[[11, -4.6], [11.05, -5.6], [11.1, -6.4], [10.95, -7.3]], [[10.95, -7.3], [10.75, -8.3], [11.1, -9.4], [10.8, -11]], [[11.1, -5.75], [12.4, -5.85], [14.5, -6], [14.62, -7.08]]].forEach((l) => add(l[1][0], l[1][1], () => { const p = l.map((a) => P(a[0], a[1], 0)); g.strokeStyle = '#d6cda9'; g.lineWidth = E.S * 0.34; g.lineCap = 'round'; g.beginPath(); g.moveTo(...p[0]); g.bezierCurveTo(...p[1], ...p[2], ...p[3]); g.stroke(); }, -63));
    [[11.95, -6.75], [13.1, -6.75], [11.95, -7.75], [13.1, -7.75]].forEach(([x, y], n) => add(x, y, () => { const F = frame(x, y, 0, false, 1); F.box(-0.5, -0.42, 0, 0.5, 0.42, 0.04, '#cbbb9b', '#d5c7a6'); if (n !== 2) for (let i = 0; i < 4; i++) F.box(-0.42, -0.36 + i * 0.2, 0.04, 0.42, -0.24 + i * 0.2, 0.11, n % 2 ? leaf[2] : leaf[1]); else rule([0, 1, 2, 3].map((i) => [F.q(-0.4, -0.3 + i * 0.2, 0.042), F.q(0.4, -0.3 + i * 0.2, 0.042)]), '#bfae8c', 0.04); }, -2));
    [[7.6, -7.4, 1.05], [8.15, -7.9, 0.85], [7.1, -8, 0.8], [10.9, -9.1, 1.05], [11.5, -9.5, 0.85], [17.2, -7.2, 1.05], [17.55, -6.55, 0.8], [17.75, -7.7, 0.8], [14.2, -9.8, 1], [14.8, -9.3, 0.8], [17.3, -10.3, 1], [17.9, -9.8, 0.8]].forEach(([x, y, k], i) => tree(x, y, k, i)); bush(14, -6.4, 0.9); bush(10.3, -7.1, 0.9); bush(16.5, -7.4, 1); bush(11.65, -5.35, 0.8); bush(18.2, -8.6, 0.9);
  }
