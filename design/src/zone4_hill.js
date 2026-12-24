  // 洋楼山：路南一座缓坡台地，钟楼立在山顶，三栋带拱廊的洋楼，石阶、梅树、网球草坪；外围是茶山、果园和远丘
  zoneHill(E, add) {
    const g = E.pen, P = E.P, sh = E.shade, TAU = Math.PI * 2, me = this;
    const WALL = '#efe6d2', TILE = '#958d90', WOOD = '#a98a68', STONE = '#bdb2a1', LEAF = ['#6f8a5c', '#86a06c', '#9db580'], PLUM = ['#c3a3a2', '#d8bfbb', '#e9d9d2'], COPPER = '#8ea59b';
    const lit = () => E.night > 0.5, glass = () => (lit() ? '#ffd58a' : '#7e8a8c');
    // ---- 画笔：一条路径画一片，省笔数 ----
    const trace = (L, shut) => { g.beginPath(); L.forEach((l) => { l.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (shut) g.closePath(); }); };
    const fill = (L, c) => { g.fillStyle = c; trace(L, true); g.fill(); };
    const ink = (L, c, w) => { g.strokeStyle = c; g.lineWidth = Math.max(0.5, w * E.S); g.lineCap = 'round'; g.lineJoin = 'round'; trace(L); g.stroke(); };
    const puffs = (p, s, L, c, k, dx, dy) => { g.fillStyle = c; g.beginPath(); L.forEach((b) => { const x = p[0] + (b[0] + dx) * s, y = p[1] - (b[1] + dy) * s, r = b[2] * k * s; g.moveTo(x + r, y); g.ellipse(x, y, r, r * 0.88, 0, 0, TAU); }); g.fill(); };
    const wash = (pts, a, b) => { const xs = pts.map((p) => p[0]), G = g.createLinearGradient(Math.min(...xs), 0, Math.max(...xs), 0); G.addColorStop(0, a); G.addColorStop(1, b); return G; };
    // 大件（台地、小丘、路）宽过镜头边缘的余量，就放几个锚点，谁先进画面谁画，只画一次
    let bigs = 0; const big = (spots, d, f) => { const id = 'big' + bigs++; spots.forEach((s, j) => { const q = () => { for (let i = 0; i < j; i++) if (me.near2(E, spots[i][0], spots[i][1], 3.4)) return; E.stamp(id + (E.night > 0.5), spots[0][0], spots[0][1], f); }; q.live = true; add(s[0], s[1], q, d - E.depth(s[0], s[1])); }); };
    const ring = (cx, cy, rx, ry, sd, n) => Array.from({ length: n || 36 }, (_, i) => { const a = (i / (n || 36)) * TAU, r = 1 + 0.035 * Math.sin(2 * a + sd) + 0.03 * Math.sin(3 * a + sd * 2); return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]; });
    const scale = (l, cx, cy, k) => l.map((p) => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]);
    const hull = (L) => { const p = [].concat(...L).sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q) => { const o = []; q.forEach((c) => { while (o.length > 1) { const a = o[o.length - 2], b = o[o.length - 1]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 0) o.pop(); else break; } o.push(c); }); o.pop(); return o; }; return half(p).concat(half(p.slice().reverse())); };
    const at = (l, z) => l.map((p) => P(p[0], p[1], z));
    // 一圈里朝着镜头的那半边，从左到右
    const front = (l) => { let a = 0, b = 0; l.forEach((p, i) => { if (p[0] < l[a][0]) a = i; if (p[0] > l[b][0]) b = i; }); const walk = (s) => { const o = [a]; let i = a; while (i !== b) { i = (i + s + l.length) % l.length; o.push(i); } return o; }, m = walk(1), n = walk(-1), y = (o) => l[o[o.length >> 1]][1]; return y(m) > y(n) ? m : n; };
    // 台地：一圈石砌挡墙托着一片草
    const mesa = (l, z0, z1, top, cast) => {
      const a = at(l, z0), b = at(l, z1), f = front(b); fill([at(l.map((p) => [p[0] + cast, p[1] + cast * 0.12]), z0)], 'rgba(60,20,50,.13)');
      fill([[...f.map((i) => a[i]), ...f.slice().reverse().map((i) => b[i])]], wash(b, sh(STONE, 1.04), sh(STONE, 0.8)));
      ink([1, 2].map((n) => f.map((i) => [a[i][0], a[i][1] + ((b[i][1] - a[i][1]) * n) / 3])), 'rgba(90,70,80,.16)', 0.014);
      fill([b], top); ink([b.concat([b[0]])], '#cfc7ac', 0.03); ink([f.map((i) => b[i])], '#d6ccb7', 0.06);
    };
    // 石阶：朝 +y 或 +x 往下走
    const steps = (x, y, z1, z0, w, run, swap) => {
      const F = E.frame(x, y, 0, swap, 1), q = F.q, n = Math.round((z1 - z0) / 0.07), h = (z1 - z0) / n, r = run / n, T = [], R = [];
      for (let i = 0; i < n; i++) { const z = z1 - i * h; T.push([q(-w, i * r, z), q(w, i * r, z), q(w, i * r + r, z), q(-w, i * r + r, z)]); R.push([q(-w, i * r + r, z - h), q(w, i * r + r, z - h), q(w, i * r + r, z), q(-w, i * r + r, z)]); }
      const cheek = (s, t) => { const o = s + 0.07; fill([[q(s, 0, z1 + 0.09), q(o, 0, z1 + 0.09), q(o, run, z0 + 0.13), q(s, run, z0 + 0.13)]], '#d3c9b4'); fill([[q(s, run, z0), q(o, run, z0), q(o, run, z0 + 0.13), q(s, run, z0 + 0.13)]], sh(STONE, F.FV)); if (t) fill([[q(o, -0.12, z0), q(o, run, z0), q(o, run, z0 + 0.13), q(o, 0, z1 + 0.09), q(o, -0.12, z1 + 0.09)]], sh(STONE, F.FU)); };
      cheek(-w - 0.07); fill(R, sh(STONE, F.FV)); fill(T, '#d9cfba'); cheek(w, true);
    };
    // ---- 树 ----
    const CROWN = [[[-0.2, 0.5, 0.2], [0.2, 0.52, 0.21], [0, 0.46, 0.22], [-0.08, 0.76, 0.21], [0.14, 0.74, 0.18]], [[-0.17, 0.48, 0.19], [0.18, 0.46, 0.2], [0.02, 0.68, 0.24], [0.02, 0.92, 0.15]], [[-0.24, 0.52, 0.18], [0.02, 0.5, 0.23], [0.25, 0.56, 0.18], [-0.06, 0.72, 0.21]]];
    const cast = (x, y, z, r) => E.oval(P(x + r * 0.45, y + r * 0.08, z), r * E.S * 1.25, r * E.S * 1.25 * E.el, 'rgba(60,20,50,.17)');
    const tree = (x, y, z, k, v, C) => { const p = P(x, y, z), s = E.S * k, L = CROWN[v % 3], c = C || LEAF; cast(x, y, z, 0.27 * k); ink([[p, [p[0], p[1] - s * 0.45]]], '#8b7258', 0.075 * k); puffs(p, s, L, c[0], 1, 0, 0); puffs(p, s, L, c[1], 0.84, -0.035, 0.045); puffs(p, s, L.slice(-2), c[2], 0.52, -0.09, 0.1); };
    const plum = (x, y, z, k, v) => { const p = P(x, y, z), s = E.S * k, m = v % 2 ? -1 : 1, b = (u, w) => [p[0] + u * m * s, p[1] - w * s]; cast(x, y, z, 0.3 * k); ink([[p, b(0.03, 0.22), b(-0.12, 0.42), b(-0.24, 0.6)], [b(0.03, 0.22), b(0.16, 0.42), b(0.2, 0.62)], [b(-0.05, 0.33), b(0.02, 0.6)]], '#8d7566', 0.05 * k); const L = [[-0.27, 0.56, 0.17], [0.24, 0.55, 0.18], [0, 0.52, 0.16], [-0.12, 0.74, 0.18], [0.12, 0.78, 0.17]].map((o) => [o[0] * m, o[1], o[2]]); puffs(p, s, L, PLUM[0], 1, 0, 0); puffs(p, s, L, PLUM[1], 0.86, -0.03, 0.04); puffs(p, s, L.slice(0, 1).concat(L.slice(3)), PLUM[2], 0.52, -0.06, 0.08); };
    const cypress = (x, y, z, k) => { const p = P(x, y, z), s = E.S * k, w = 0.13 * s, h = 0.95 * s; cast(x, y, z, 0.15 * k); [[LEAF[0], 1, 0], [LEAF[1], 0.62, -0.03]].forEach(([c, f, d]) => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0] + d * s, p[1] - h); g.quadraticCurveTo(p[0] + d * s + w * 1.5 * f, p[1] - h * 0.35, p[0] + d * s + w * 0.75 * f, p[1] - 0.02 * s); g.quadraticCurveTo(p[0] + d * s, p[1] + 0.04 * s, p[0] + d * s - w * 0.75 * f, p[1] - 0.02 * s); g.quadraticCurveTo(p[0] + d * s - w * 1.5 * f, p[1] - h * 0.35, p[0] + d * s, p[1] - h); g.fill(); }); };
    const bush = (x, y, z, k, C) => { const p = P(x, y, z), s = E.S * k, L = [[-0.17, 0.08, 0.14], [0.16, 0.08, 0.15], [0, 0.14, 0.17]], c = C || LEAF; cast(x, y, z, 0.22 * k); puffs(p, s, L, c[1], 1, 0, 0); puffs(p, s, L, c[2], 0.66, -0.03, 0.05); };
    const hedge = (u0, v0, u1, v1, z, h) => { const F = E.frame(0, 0, z, false, 1); F.front(u0, 0, u1, h, v1, LEAF[1]); F.side(v0, 0, v1, h, u1, LEAF[1]); F.top(u0, v0, u1, v1, h, LEAF[2]); };
    // ---- 房子 ----
    const hip = (F, u0, v0, u1, v1, z, h, c, ribs) => {
      const q = F.q, U = u1 - u0, V = v1 - v0, d = Math.min(U, V) / 2, long = U >= V, a = long ? [u0 + d, v0 + d] : [u0 + d, v0 + d], b = long ? [u1 - d, v1 - d] : [u1 - d, v1 - d], A = q(a[0], a[1], z + h), B = q(b[0], b[1], z + h), n = [q(u0, v0, z), q(u1, v0, z), q(u1, v1, z), q(u0, v1, z)];
      fill([[n[0], n[1], long ? B : A, A]], sh(c, 1.1)); fill([[n[0], n[3], long ? A : B, A]], sh(c, 1.06)); fill([[n[3], n[2], B, long ? A : B]], sh(c, 0.95)); fill([[n[1], n[2], B, long ? B : A]], sh(c, 0.74));
      if (ribs) { const L = [], M = [], k = 0.115; for (let u = u0 + k; u < u1 - 0.02; u += k) { const t = Math.min(1, (u - u0) / d, (u1 - u) / d); L.push([q(u, v1, z), q(u, v1 - d * t, z + h * t)]); } for (let v = v0 + k; v < v1 - 0.02; v += k) { const t = Math.min(1, (v - v0) / d, (v1 - v) / d); M.push([q(u1, v, z), q(u1 - d * t, v, z + h * t)]); } ink(L, sh(c, 0.86), 0.012); ink(M, sh(c, 0.66), 0.012); }
      ink([[n[0], A, B, n[2]], [n[3], long ? A : B], [n[1], long ? B : A]], sh(c, 0.8), 0.03);
      fill([[q(u0, v1, z - 0.04), q(u1, v1, z - 0.04), n[2], n[3]]], sh(c, 0.66)); fill([[q(u1, v1, z - 0.04), q(u1, v0, z - 0.04), n[1], n[2]]], sh(c, 0.54));
    };
    const arch = (q, a0, a1, z0, z1) => { const r = (a1 - a0) / 2, m = (a0 + a1) / 2, l = [q(a0, z0), q(a1, z0)]; for (let i = 0; i <= 7; i++) { const t = (i / 7) * Math.PI; l.push(q(m + Math.cos(t) * r, z1 - r + Math.sin(t) * r)); } return l; };
    // 洋楼：两层拱廊，四坡灰瓦，门窗缩在廊子里
    const villa = (x, y, z, hw, hd, n, m, chim, gablet, dim) => {
      const F = E.frame(x, y, z, false, 1), q = F.q, fh = 0.44, H = 0.08 + fh * 2 + 0.05, f = (u, w) => q(u, hd + 0.002, w), s = (v, w) => q(hw + 0.002, v, w), span = (h, k) => Array.from({ length: k }, (_, i) => { const w = (h * 2 - 0.08) / k; return [-h + 0.04 + i * w + 0.035, -h + 0.04 + (i + 1) * w - 0.035]; });
      fill([[q(hw, -hd, 0), q(hw + (dim || 0.42), -hd + 0.1, 0), q(hw + (dim || 0.42), hd + 0.1, 0), q(-hw + 0.2, hd + 0.1, 0), q(hw, hd, 0)]], 'rgba(60,20,50,.15)');
      F.box(-hw - 0.07, -hd - 0.07, 0, hw + 0.07, hd + 0.07, 0.08, STONE, '#d3c9b4'); F.front(-hw, 0.08, hw, H, hd, WALL, 0.95); F.side(-hd, 0.08, hd, H, hw, WALL, 0.77);
      const A = span(hw, n), B = span(hd, m), day = lit() ? '#b98f66' : '#9a8f88';
      [0, 1].forEach((k) => { const z0 = 0.08 + k * fh + 0.02, z1 = z0 + fh - 0.09;
        fill(A.map(([a, b]) => arch(f, a, b, z0, z1)), sh(day, 0.92)); fill(B.map(([a, b]) => arch(s, a, b, z0, z1)), sh(day, 0.74));
        fill(A.map(([a, b]) => arch(f, a + 0.05, b - 0.03, z0 + 0.01, z1 - 0.07)), glass()); fill(B.map(([a, b]) => arch(s, a + 0.03, b - 0.05, z0 + 0.01, z1 - 0.07)), lit() ? '#f0c27c' : '#6c777b');
        if (!k) { const [a, b] = A[n >> 1]; fill([arch(f, a + 0.03, b - 0.03, z0 - 0.02, z1 - 0.05)], sh(WOOD, 0.86)); ink([[f((a + b) / 2, z0), f((a + b) / 2, z1 - 0.06)]], sh(WOOD, 0.66), 0.014); }
        if (k) { fill(A.map(([a, b]) => [f(a, z0), f(b, z0), f(b, z0 + 0.1), f(a, z0 + 0.1)]), sh(WALL, 0.84)); fill(B.map(([a, b]) => [s(a, z0), s(b, z0), s(b, z0 + 0.1), s(a, z0 + 0.1)]), sh(WALL, 0.66)); }
      });
      [0.08 + fh - 0.045, H - 0.05].forEach((w) => { fill([[q(-hw - 0.02, hd + 0.02, w), q(hw + 0.02, hd + 0.02, w), q(hw + 0.02, hd + 0.02, w + 0.05), q(-hw - 0.02, hd + 0.02, w + 0.05)]], sh('#f6efdf', 1)); fill([[q(hw + 0.02, hd + 0.02, w), q(hw + 0.02, -hd, w), q(hw + 0.02, -hd, w + 0.05), q(hw + 0.02, hd + 0.02, w + 0.05)]], sh('#f6efdf', 0.83)); });
      const o = 0.12, rh = Math.min(hw, hd) * 0.8; if (chim) { const c = E.frame(x + chim[0], y + chim[1], z + H, false, 1); c.box(-0.06, -0.06, 0, 0.06, 0.06, rh + 0.2, STONE, '#8d8279'); }
      hip(F, -hw - o, -hd - o, hw + o, hd + o, H + 0.03, rh, TILE, true);
      if (gablet) { const w = 0.3, gh = 0.27, v = hd + o + 0.01, zz = H + 0.03, b = (hd + o) * (1 - gh / rh), T = q(0, v, zz + gh), B = q(0, b, zz + gh); fill([[T, B, q(-w, v, zz)]], sh(TILE, 1.06)); fill([[T, B, q(w, v, zz)]], sh(TILE, 0.74)); fill([[q(-w, v, zz - 0.03), q(w, v, zz - 0.03), T]], sh(WALL, 0.97)); ink([[q(-w - 0.03, v, zz - 0.02), T, q(w + 0.03, v, zz - 0.02)]], sh(TILE, 0.86), 0.04); E.oval(q(0, v, zz + 0.095), E.S * 0.05, E.S * 0.05, glass()); }
    };
    // 钟楼：全区的记号。塔身、钟面、钟亭、铜绿尖顶
    const tower = (x, y, z) => {
      const F = E.frame(x, y, z, false, 1), q = F.q, R = 0.33;
      fill([[q(R, -R, 0), q(R + 0.75, -R + 0.16, 0), q(R + 0.75, R + 0.12, 0), q(-R + 0.2, R + 0.12, 0), q(R, R, 0)]], 'rgba(60,20,50,.15)');
      F.box(-R - 0.1, -R - 0.1, 0, R + 0.1, R + 0.1, 0.09, STONE, '#d3c9b4'); F.box(-R - 0.04, -R - 0.04, 0.09, R + 0.04, R + 0.04, 0.2, WALL);
      const tier = (r, z0, z1, e) => { F.front(-r, z0, r, z1, r, WALL, 0.95); F.side(-r, z0, r, z1, r, WALL, 0.77); const w = 0.055; fill([-r, r - w].map((u) => [q(u, r + 0.001, z0), q(u + w, r + 0.001, z0), q(u + w, r + 0.001, z1), q(u, r + 0.001, z1)]), sh('#f6efdf', 1)); fill([-r, r - w].map((v) => [q(r + 0.001, v, z0), q(r + 0.001, v + w, z0), q(r + 0.001, v + w, z1), q(r + 0.001, v, z1)]), sh('#f6efdf', 0.83)); F.box(-r - e, -r - e, z1, r + e, r + e, z1 + 0.055, '#e6dcc6', '#f0e7d3'); };
      const both = (r, a, b, z0, z1, c, k) => { fill([arch((u, w) => q(u, r + 0.003, w), a, b, z0, z1)], sh(c, k ? 1 : 0.92)); fill([arch((v, w) => q(r + 0.003, v, w), a, b, z0, z1)], sh(c, k ? 0.94 : 0.74)); };
      tier(R, 0.2, 1.2, 0.05); both(R, -0.1, 0.1, 0.62, 1.04, glass(), lit()); fill([arch((u, w) => q(u, R + 0.003, w), -0.12, 0.12, 0.2, 0.52)], sh(WOOD, 0.8));
      F.front(-R - 0.02, 0.55, R + 0.02, 0.585, R + 0.02, '#f0e7d3'); F.side(-R, 0.55, R + 0.02, 0.585, R + 0.02, '#f0e7d3');
      const r = R - 0.02; tier(r, 1.255, 1.77, 0.07);
      const hr = E.night > 0.5 ? 8.2 : E.night > 0.3 ? 4 : 9, dial = (m, k) => { const o = (R_) => Array.from({ length: 22 }, (_, i) => m(Math.cos((i / 22) * TAU) * R_, 1.51 + Math.sin((i / 22) * TAU) * R_)), ha = (hr / 12) * TAU, ma = (hr % 1) * TAU, tip = (a, l) => m(Math.sin(a) * l, 1.51 + Math.cos(a) * l); fill([o(0.215)], sh(COPPER, k * 0.86)); fill([o(0.175)], lit() ? '#ffe3ae' : sh('#f8f1e0', k)); ink([0, 3, 6, 9].map((i) => [tip((i / 12) * TAU, 0.13), tip((i / 12) * TAU, 0.155)]), '#8d7f78', 0.018); ink([[tip(ha, 0.085), tip(0, 0), tip(ma, 0.125)]], '#5f5458', 0.026); };
      dial((u, w) => q(u, r + 0.004, w), 1); dial((v, w) => q(r + 0.004, -v, w), 0.84);
      const b = R - 0.08; tier(b, 1.825, 2.2, 0.09); both(b, -0.12, 0.12, 1.86, 2.15, lit() ? '#e9b56e' : '#8f8580', lit()); const bell = q(0, b, 1.99); E.oval(bell, E.S * 0.05, E.S * 0.06, '#b49a6a');
      hip(F, -b - 0.12, -b - 0.12, b + 0.12, b + 0.12, 2.27, 0.56, COPPER, false); const t = q(0, 0, 2.83), u = q(0, 0, 2.97); ink([[t, u]], '#a08f6c', 0.028); E.oval([t[0], t[1] - E.S * 0.05], E.S * 0.04, E.S * 0.04, '#b9a57c');
    };
    // 园墙：矮白墙压一道灰瓦
    const wall = (x0, y0, x1, y1, z, h) => { const F = E.frame(0, 0, z, false, 1), t = 0.05; if (x1 - x0 > y1 - y0) { F.front(x0, 0, x1, h, y0 + t, WALL); F.side(y0 - t, 0, y0 + t, h, x1, WALL); F.front(x0 - 0.03, h, x1 + 0.03, h + 0.05, y0 + t + 0.03, TILE); F.top(x0 - 0.03, y0 - t - 0.03, x1 + 0.03, y0 + t + 0.03, h + 0.05, TILE, 1.06); } else { F.front(x0 - t, 0, x0 + t, h, y1, WALL); F.side(y0, 0, y1, h, x0 + t, WALL); F.side(y0 - 0.03, h, y1 + 0.03, h + 0.05, x0 + t + 0.03, TILE); F.top(x0 - t - 0.03, y0 - 0.03, x0 + t + 0.03, y1 + 0.03, h + 0.05, TILE, 1.06); } };
    const lamp = (x, y, z) => { const a = P(x, y, z), S = E.S, X = a[0], t = P(x, y, z + 0.74)[1], on = lit(); cast(x, y, z, 0.08); ink([[a, [X, t]]], '#7f756d', 0.036); g.fillStyle = on ? '#ffdf9f' : '#efe6d2'; g.beginPath(); g.moveTo(X - 0.05 * S, t); g.lineTo(X + 0.05 * S, t); g.lineTo(X + 0.075 * S, t - 0.15 * S); g.lineTo(X - 0.075 * S, t - 0.15 * S); g.fill(); g.fillStyle = '#7f756d'; g.beginPath(); g.moveTo(X - 0.1 * S, t - 0.14 * S); g.lineTo(X + 0.1 * S, t - 0.14 * S); g.lineTo(X, t - 0.25 * S); g.fill(); };

    // ==== 一 山 ====
    const z1 = 0.42, z2 = 0.88, z3 = 1.34, T1 = ring(3.75, 13.75, 3.4, 2.5, 0.6, 72), T2 = ring(4.05, 13.4, 2.58, 1.62, 2.1, 72), T3 = ring(3.7, 13.17, 1.66, 1.04, 0.3, 60);
    // 台地在某一列、某一行的边缘，石阶从那里起步
    const brink = (l, k, v) => { let m = -99; l.forEach((p, i) => { const q = l[(i + 1) % l.length], a = p[k] - v, b = q[k] - v; if (a * b <= 0 && a !== b) m = Math.max(m, p[1 - k] + ((q[1 - k] - p[1 - k]) * a) / (a - b)); }); return m; };
    const ax = 3.72, s3 = brink(T3, 0, ax) - 0.06, s2 = brink(T2, 0, ax) - 0.06, s1 = brink(T1, 0, ax) - 0.08, e1 = brink(T1, 1, 12.75) - 0.08;
    big([[2.3, 13.9], [5.4, 13.5]], 11, () => {
      mesa(T1, 0, z1, '#b3c494', 0.3); mesa(T2, z1, z2, '#b9c99a', 0.26); mesa(T3, z2, z3, '#dbd0b6', 0.24);
      ink([at([[ax, s3 + 0.45], [ax, s2 + 0.1]], z2), at([[ax, s2 + 0.45], [ax, s1 + 0.1]], z1)], '#d9ceb3', 0.36); ink([at([[ax, s2 + 0.8], [3.0, 15.42], [2.4, 15.44], [1.95, 15.3], [1.8, 15.05]], z1)], '#d9ceb3', 0.2);
      steps(ax, s3, z3, z2, 0.26, 0.5); steps(ax, s2, z2, z1, 0.26, 0.5); steps(ax, s1, z1, 0, 0.3, 0.5); steps(e1, 12.75, z1, 0, 0.24, 0.46, true);
    });
    add(2.86, 13.2, () => tower(2.86, 13.2, z3)); add(4.2, 13.16, () => villa(4.2, 13.16, z3, 0.76, 0.42, 5, 2, [-0.46, -0.2], true));
    add(5.78, 13.72, () => villa(5.78, 13.72, z2, 0.4, 0.4, 2, 2, [0.18, -0.22], false, 0.24)); add(1.8, 14.6, () => villa(1.8, 14.6, z1, 0.6, 0.42, 3, 2, [-0.3, -0.18]));
    // 路：从街上下来，绕山一圈，又回到街上
    const curve = (K) => { const o = []; for (let i = 0; i < K.length - 1; i++) { const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)]; for (let j = 0; j < 8; j++) { const t = j / 8, h = (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); o.push([h(0), h(1)]); } } o.push(K[K.length - 1]); return o; };
    const lane = curve([[0.42, 9.45], [0.25, 10.5], [-0.4, 12], [-0.62, 13.6], [-0.1, 15.3], [1.5, 16.75], [3.7, 17.2], [5.9, 16.75], [7.25, 15.55], [7.62, 14.1], [7.6, 12.3], [7.2, 10.45]]), foot = curve([[-0.45, 12.4], [-1.7, 11.5], [-2.3, 10.4], [-2.62, 9.7], [-3.05, 9.32]]);
    big([[0.3, 10.8], [-0.4, 13.4], [0.6, 16.2], [4.6, 17], [7.5, 14.6], [7.4, 11.6]], -40, () => { const l = at(lane, 0), f = at(foot, 0), t = at(ring(8.55, 14.75, 0.85, 0.7, 1, 24), 0); ink([l], '#cdbf9f', 0.52); ink([f], '#cdbf9f', 0.32); fill([t], '#cdbf9f'); fill([at(ring(4.85, 19.15, 2.3, 1.5, 1.4), 0), at(ring(-1.95, 17.75, 1.55, 1.4, 0.8), 0)], '#b1c38f'); ink([l], '#dfd4b9', 0.43); ink([f], '#dfd4b9', 0.24); fill([at(ring(8.55, 14.75, 0.8, 0.65, 1, 24), 0)], '#dfd4b9'); });
    // 灯沿着路外侧等距立着
    const posts = []; { let run = 0, due = 1.7; for (let i = 1; i < lane.length; i++) { const a = lane[i - 1], b = lane[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); run += d; if (run >= due) { due += 1.62; const x = b[0] - ((b[1] - a[1]) / d) * 0.38, y = b[1] + ((b[0] - a[0]) / d) * 0.38; if (y > 11 && x < 7.4) posts.push([x, y]); } } } posts.forEach(([x, y]) => add(x, y, () => lamp(x, y, 0)));
    // 梅坞、柏树、樟树
    [[1.0, 13.0, z1, 0.95], [1.5, 12.4, z1, 0.9], [2.5, 15.78, z1, 0.8], [1.75, 13.1, z1, 0.75], [4.98, 14.5, z2, 0.78], [7.9, 16.9, 0, 0.95], [8.7, 16.5, 0, 0.85], [8.6, 17.4, 0, 0.8]].forEach(([x, y, z, k], i) => add(x, y, () => plum(x, y, z, k, i)));
    [[3.28, 14.5, z2, 0.75], [4.16, 14.5, z2, 0.75], [3.2, 15.75, z1, 0.85], [4.24, 15.75, z1, 0.85]].forEach(([x, y, z, k]) => add(x, y, () => cypress(x, y, z, k)));
    [[6.25, 14.7, z1, 0.95], [5.55, 15.3, z1, 1.05], [6.45, 12.6, z1, 0.75]].forEach(([x, y, z, k], i) => add(x, y, () => tree(x, y, z, k, i)));
    // ==== 二 网球草坪和茶座 ====
    const CX = 8.72, CY = 12.55;
    add(CX, CY, () => { const F = E.frame(CX, CY, 0, false, 1), q = F.q, w = 0.52, h = 1.1; F.top(-w - 0.2, -h - 0.22, w + 0.2, h + 0.22, 0.004, '#a9bd8b'); F.top(-w, -h, w, h, 0.006, '#b7c89a'); const c = w * 0.74, r = (a, b, x, y) => [q(a, b, 0.008), q(x, b, 0.008), q(x, y, 0.008), q(a, y, 0.008), q(a, b, 0.008)]; ink([r(-w, -h, w, h), [q(-c, -h, 0.008), q(-c, h, 0.008)], [q(c, -h, 0.008), q(c, h, 0.008)], [q(-c, -0.55, 0.008), q(c, -0.55, 0.008)], [q(-c, 0.55, 0.008), q(c, 0.55, 0.008)], [q(0, -0.55, 0.008), q(0, 0.55, 0.008)]], '#eee7d4', 0.022); }, -2);
    add(CX, CY, () => { const F = E.frame(CX, CY, 0, false, 1), q = F.q; g.globalAlpha = 0.5; fill([[q(-0.6, 0, 0.02), q(0.6, 0, 0.02), q(0.6, 0, 0.16), q(-0.6, 0, 0.16)]], '#8f9a90'); g.globalAlpha = 1; ink([[q(-0.6, 0, 0), q(-0.6, 0, 0.18), q(0.6, 0, 0.18), q(0.6, 0, 0)]], '#e9e0cb', 0.03); });
    add(CX, 11.22, () => hedge(CX - 0.72, 11.15, CX + 0.72, 11.27, 0, 0.15), -1.5);
    add(CX + 0.78, CY, () => hedge(CX + 0.72, 11.27, CX + 0.84, CY + 1.32, 0, 0.13)); 
    const parasol = (x, y, c) => { cast(x, y, 0, 0.26); const S = E.S; [[-0.24, 0.02], [0.2, -0.12], [0.1, 0.24]].forEach(([a, b]) => E.drum(x + a, y + b, 0, 0.055, 0.1, '#c9b592')); E.drum(x, y, 0, 0.1, 0.18, '#d9cdb3'); const t = P(x, y, 0.62); ink([[P(x, y, 0.17), t]], '#a08a70', 0.03); const l = Array.from({ length: 8 }, (_, i) => P(x + Math.cos((i / 8) * TAU + 0.2) * 0.32, y + Math.sin((i / 8) * TAU + 0.2) * 0.32, 0.58)), a = P(x, y, 0.74); l.forEach((p, i) => fill([[p, l[(i + 1) % 8], a]], sh(c, [0.86, 0.92, 0.98, 1.05, 1.08, 1.02, 0.9, 0.84][i]))); E.oval([a[0], a[1] - S * 0.01], S * 0.025, S * 0.025, sh(c, 0.8)); };
    add(8.75, 14.45, () => parasol(8.75, 14.45, '#e6d9c0')); add(8.35, 15.0, () => parasol(8.35, 15.0, '#d5bdb0'));
    // ==== 三 街道之间：只种矮的 ====
    [[1.1, 7.0, 0.7], [1.55, 7.08, 0.55], [2.9, 6.98, 0.75], [3.35, 7.1, 0.55], [7.05, 8.15, 0.75], [6.85, 8.6, 0.55], [7.1, 9.35, 0.65], [9.1, 7.75, 0.7]].forEach(([x, y, k], i) => { if (!this.taken.has(Math.round(x) + ',' + Math.round(y))) add(x, y, () => bush(x, y, 0, k, i % 3 === 1 ? PLUM : null)); });
    // ==== 四 外围：茶山、果园、远丘 ====
    // 远山：剪影一层叠一层，山脊清楚，山脚化进草地，像淡墨
    const TONE = [['#8fa67f', '#a5b98d'], ['#9db28c', '#aebf98'], ['#abbd9b', '#b6c7a2']];
    const peak = (cx, cy, w, h, sd, far) => {
      const n = 26, top = [], rib = []; for (let i = 0; i <= n; i++) { const t = (i / n) * 2 - 1, a = Math.abs(t), k = (1 - a) * 0.3 + (0.5 + 0.5 * Math.cos(Math.PI * Math.pow(a, 0.94))) * 0.7; top.push([t * w, -h * (k + 0.05 * Math.sin(t * 7 + sd) * (1 - a) * Math.min(1, a * 4) + 0.02 * Math.sin(t * 17 + sd * 3) * (1 - a) * Math.min(1, a * 4))]); }
      for (let i = 0; i <= 8; i++) { const k = i / 8; rib.push([w * (0.05 * Math.sin(k * 6 + sd) + 0.16 * k) * k, -h * (1 - k) + w * 0.12 * k]); }
      const foot = [[w, w * 0.1], [w * 0.5, w * 0.3], [0, w * 0.36], [-w * 0.5, w * 0.3], [-w, w * 0.1]], lee = top.slice(n / 2).concat([[w, w * 0.1], [w * 0.5, w * 0.3]], rib.slice().reverse());
      add(cx, cy, () => { const p = P(cx, cy, 0), S = E.S, m = (l) => l.map((q) => [p[0] + q[0] * S, p[1] + q[1] * S]), G = g.createLinearGradient(0, p[1] - h * S, 0, p[1] + w * 0.22 * S), D = g.createLinearGradient(0, p[1] - h * S, 0, p[1] + w * 0.1 * S), c = TONE[far]; G.addColorStop(0, c[0]); G.addColorStop(0.55, c[1]); G.addColorStop(1, 'rgba(188,207,155,0)'); D.addColorStop(0, 'rgba(84,104,96,.2)'); D.addColorStop(1, 'rgba(84,104,96,0)'); fill([m(top.concat(foot))], G); fill([m(lee)], D); });
    };
    // 茶山：一垄一垄顺着坡弯过去，三笔画完整片
    const tea = (cx, cy, rx, ry, h, a, n, sd) => {
      const base = ring(cx, cy, rx, ry, sd), rows = [], ca = Math.cos(a), sa = Math.sin(a); for (let j = 0; j < n; j++) { const v = -0.84 + (1.6 * j) / (n - 1), U = Math.sqrt(1 - v * v) * 0.88, l = []; for (let i = 0; i <= 8; i++) { const u = -U + (2 * U * i) / 8, w = v + 0.16 * (1 - u * u) * (1 - v * v); l.push([cx + u * rx * ca - w * ry * sa, cy + u * rx * sa + w * ry * ca, h * Math.max(0, 1 - u * u - v * v)]); } rows.push(l); }
      const up = (dz) => rows.map((l) => l.map((p) => P(p[0], p[1], p[2] + dz))), W = (1.6 * ry) / (n - 1); add(cx, cy, () => { const b = at(base, h * 0.32); fill([b], '#b2c48f'); ink(up(0.02), '#91a879', W * 0.78); ink(up(0.06), wash(b, '#a9bf8b', '#97ae7a'), W * 0.6); ink(up(0.095), wash(b, '#b9ca9c', '#a3b887'), W * 0.22); }, -ry * 1.3);
    };
    // 小林子：一片树冠并成三笔
    const grove = (x, y, z, k, n, sd) => { const L = [], F = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + sd, r = Math.sqrt((i + 0.5) / n) * 0.62; F.push([Math.cos(a) * r, Math.sin(a) * r * 0.5 + 0.3, 0.2 + 0.05 * Math.sin(i * 5.1 + sd)]); } F.sort((a, b) => b[1] - a[1]); F.forEach((b) => L.push(b)); add(x, y, () => { const p = P(x, y, z), s = E.S * k; E.oval([p[0] + s * 0.1, p[1] - s * 0.12], s * 0.78, s * 0.3, 'rgba(60,20,50,.11)'); puffs(p, s, L, LEAF[0], 1, 0, 0); puffs(p, s, L, LEAF[1], 0.8, -0.03, 0.06); puffs(p, s, L.filter((_, i) => i % 2 === 0), LEAF[2], 0.5, -0.07, 0.11); }); };
    tea(-4.6, 11.5, 2.3, 1.8, 0.7, 0.18, 11, 1.2); tea(-4.3, 15.5, 2.35, 1.75, 0.7, -0.22, 11, 2.6); tea(0.4, 19.7, 2.3, 1.55, 0.6, 0.1, 10, 0.4); tea(6.5, 22.3, 2.3, 1.6, 0.6, -0.12, 10, 1.9);
    // 一道岭：[左右, 前后] 按画面方向错开，连成一片
    const ridge = (x, y, L) => L.forEach(([a, b, w, h, sd, far]) => peak(x + (a * 0.766 + b * 0.909) / 1.414, y + (b * 1.083 - a * 0.643) / 1.414, w, h, sd, far));
    ridge(-7.5, 8.5, [[-1.9, -0.45, 2.6, 2.3, 0.4, 2], [0.5, -0.5, 2.2, 1.75, 2.1, 1], [-0.9, 0.1, 2.1, 1.25, 4.4, 0]]); ridge(-8.8, 12.7, [[-1.2, -0.4, 2.8, 2.6, 1.3, 2], [0.8, -0.2, 2.0, 1.6, 3.3, 1], [-0.4, 0.4, 2.2, 1.2, 0.2, 0]]); ridge(-7.6, 18.2, [[-0.8, -0.4, 2.6, 2.1, 5.2, 1], [0.6, 0.2, 2.1, 1.4, 2.7, 0]]);
    grove(-6.5, 9.3, 0, 0.85, 8, 0.4); grove(-7.7, 13.9, 0, 0.85, 7, 1.7); grove(-6.6, 16.6, 0, 0.95, 9, 2.9); grove(8.9, 19.3, 0, 0.95, 9, 0.9); grove(3.1, 22.0, 0, 0.95, 9, 2.2); grove(-2.6, 20.6, 0, 0.9, 8, 3.6);
    const citrus = (x, y, v) => { tree(x, y, 0, 0.74, 2); const p = P(x, y, 0), s = E.S * 0.74, m = v % 2 ? -1 : 1; puffs(p, s, [[-0.2 * m, 0.5, 0.032], [0.05 * m, 0.6, 0.032], [0.22 * m, 0.48, 0.032], [-0.02 * m, 0.4, 0.032]], '#cfa57c', 1, 0, 0); };
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = 3.4 + c * 0.95, y = 18.2 + r * 0.95; add(x, y, () => citrus(x, y, r + c)); }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { if (r + c === 4) continue; const x = -2.9 + c * 0.95, y = 16.9 + r * 0.95 - c * 0.12; add(x, y, () => citrus(x, y, r + c * 2)); }
    // 茶农的屋子：一缕炊烟，一绳衣裳
    add(-3.1, 8.9, () => { const F = E.frame(-3.1, 8.9, 0, false, 1), q = F.q, w = 0.55, d = 0.34, h = 0.42, r = 0.3; fill([[q(w, -d, 0), q(w + 0.35, -d + 0.08, 0), q(w + 0.35, d + 0.1, 0), q(-w + 0.15, d + 0.1, 0), q(w, d, 0)]], 'rgba(60,20,50,.15)'); F.front(-w, 0, w, h, d, WALL); fill([[q(w, -d, 0), q(w, d, 0), q(w, d, h), q(w, 0, h + r), q(w, -d, h)]], sh(WALL, 0.7)); F.front(-0.1, 0, 0.12, 0.3, d + 0.002, WOOD, 0.8); F.front(-0.4, 0.14, -0.22, 0.3, d + 0.002, glass(), 1); F.front(0.24, 0.14, 0.42, 0.3, d + 0.002, glass(), 1); const a = w + 0.07, e = d + 0.09, z = h - 0.05; fill([[q(-a, -e, z), q(a, -e, z), q(a, 0, h + r), q(-a, 0, h + r)]], sh(TILE, 1.1)); fill([[q(-a, e, z), q(a, e, z), q(a, 0, h + r), q(-a, 0, h + r)]], sh(TILE, 0.95)); const L = []; for (let u = -a + 0.1; u < a; u += 0.115) L.push([q(u, e, z), q(u, 0, h + r)]); ink(L, sh(TILE, 0.84), 0.012); ink([[q(-a, 0, h + r), q(a, 0, h + r)]], sh(TILE, 0.72), 0.045); });
    add(-3.36, 8.76, () => { E.frame(-3.36, 8.76, 0.56, false, 1).box(-0.05, -0.05, 0, 0.05, 0.05, 0.3, STONE, '#8d8279'); g.fillStyle = '#f1ebdf'; for (let i = 0; i < 4; i++) { const k = (E.t * 0.09 + i / 4) % 1, p = P(-3.36, 8.76, 0.92 + k * 0.9), S = E.S; g.globalAlpha = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.3; g.beginPath(); g.ellipse(p[0] + (k * 0.26 + Math.sin(k * 5) * 0.04) * S, p[1], S * (0.045 + k * 0.13), S * (0.05 + k * 0.07), -0.3, 0, TAU); g.fill(); } g.globalAlpha = 1; }, 0.6);
    add(-1.95, 8.9, () => { const a = P(-2.2, 9.1, 0.42), b = P(-1.5, 8.75, 0.42), n = Math.sin(E.t * 1.2) * E.S * 0.012, m = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * E.S * 0.03]; ink([[P(-2.2, 9.1, 0), a], [P(-1.5, 8.75, 0), b]], WOOD, 0.03); ink([[a, m(0.5), b]], '#a99a88', 0.012); [[0.14, 0.36, '#e6dcc8'], [0.42, 0.6, '#b9c3c0'], [0.66, 0.86, '#d6c0b6']].forEach(([s, e, c]) => { const p = m(s), q = m(e), h = E.S * 0.2; fill([[p, q, [q[0] + n, q[1] + h], [p[0] + n, p[1] + h]]], c); }); });
    [[-2.75, 7.75, 0.9], [-2.1, 7.45, 0.8], [-4.75, 8.9, 0.85], [-1.2, 9.05, 0.8], [-5.0, 8.1, 0.7]].forEach(([x, y, k], i) => add(x, y, () => tree(x, y, 0, k, i)));
    add(-4.0, 9.2, () => wall(-4.05, 8.75, -4.05, 9.72, 0, 0.16)); add(-3.5, 9.72, () => wall(-4.1, 9.72, -2.95, 9.72, 0, 0.16)); add(-1.8, 9.72, () => wall(-2.25, 9.72, -1.35, 9.72, 0, 0.16));
    // 两只鸟在草坡上空慢慢绕，几片花瓣从梅坞飘下来
    add(-1.6, 14.4, () => { ink([0, 1].map((i) => { const a = E.t * 0.2 + i * 0.42, p = P(-1.6 + Math.cos(a) * 1.7, 14.4 + Math.sin(a) * 1.5, 2.1 + i * 0.14), f = Math.sin(E.t * 4 + i * 2) * 0.03, s = E.S; return [[p[0] - 0.11 * s, p[1] - (0.045 + f) * s], [p[0], p[1]], [p[0] + 0.11 * s, p[1] - (0.045 + f) * s]]; }), '#8d8489', 0.026); }, 6);
    add(1.2, 13.5, () => { g.fillStyle = PLUM[2]; g.beginPath(); for (let i = 0; i < 5; i++) { const k = (E.t * 0.09 + i * 0.2) % 1, p = P(0.7 + i * 0.28 + k * 0.5 + Math.sin(k * 7 + i) * 0.08, 12.9 + (i % 3) * 0.25, z1 + 0.75 * (1 - k)), r = E.S * 0.022; g.moveTo(p[0] + r, p[1]); g.ellipse(p[0], p[1], r * 1.4, r, k * 6 + i, 0, TAU); } g.fill(); }, 0.8);
    this.lamps = this.lamps || []; if (!this.lamps.hill) { this.lamps.hill = true; this.lamps.push(...posts.map(([x, y]) => [x, y, 0.82, 0.85]), [2.86, 13.5, z3 + 1.5, 1], [4.2, 13.7, z3 + 0.4, 1.1], [5.78, 14.15, z2 + 0.4, 0.9], [1.8, 15.05, z1 + 0.4, 1], [-3.1, 9.25, 0.25, 0.7]); }
  }
