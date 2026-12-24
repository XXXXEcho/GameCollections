  // 江与江心岛：四座石桥、夜市岛（大榕树、临水戏台、布棚摊子、小码头）、疍民船、渡轮、芦苇荷叶，西头是沙洲和白鹭。
  // 颜色只用几样：石、木、灰瓦、米白、叶绿、水色。会动的只有四样：渡轮、一条钓船、一只飞鹭、摊子上的热气
  zoneRiver(E, add) {
    const { P, poly, line, oval, shade, TAU } = E, g = E.pen, STONE = '#b7ab9a', WOOD = '#a98a68', TILE = '#8a8288', WALL = '#efe6d2', LEAF = ['#6f8a5c', '#86a06c', '#9db580'];
    const rnd = (n) => { const v = Math.sin(n * 91.7 + 13.3) * 43758.5453; return v - Math.floor(v); }, dark = () => E.night > 0.5;
    const lamp = (x, y, z, r) => (this.lamps = this.lamps || []).push([x, y, z, r]), flat = (x, y, f, b) => add(x, y, f, -60 + (b || 0));
    // 一笔画很多个椭圆、很多片叶子，省笔数
    const dots = (l, c) => { g.fillStyle = c; g.beginPath(); l.forEach(([x, y, a, b, r]) => { r = r || 0; g.moveTo(x + a * Math.cos(r), y + a * Math.sin(r)); g.ellipse(x, y, a, b, r, 0, TAU); }); g.fill(); };
    const strokes = (l, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); l.forEach((s) => s.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))); g.stroke(); };
    const lan = (p, r, c) => { if (dark()) { const h = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 4.5); h.addColorStop(0, 'rgba(255,205,125,.5)'); h.addColorStop(1, 'rgba(255,205,125,0)'); g.fillStyle = h; g.fillRect(p[0] - r * 4.5, p[1] - r * 4.5, r * 9, r * 9); } g.fillStyle = '#8a6a4c'; g.fillRect(p[0] - r * 0.45, p[1] - r * 1.25, r * 0.9, r * 2.5); oval(p, r, r * 1.02, dark() ? '#ffd58a' : c); oval([p[0] - r * 0.3, p[1] - r * 0.2], r * 0.35, r * 0.55, 'rgba(255,246,222,.5)'); };
    const fade = (l, a) => { const ys = l.map((p) => p[1]), h = g.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys)); h.addColorStop(0, 'rgba(47,86,94,' + a + ')'); h.addColorStop(1, 'rgba(47,86,94,0)'); g.fillStyle = h; g.beginPath(); l.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.fill(); };
    const wake = (F, L, W, a) => { const S = E.S, p = F.q(0.05, W * 0.9, 0), k = F.swap ? -1 : 1, r = L * 1.118 * S; oval(p, r, W * 1.25 * S, 'rgba(47,86,94,' + a + ')', k * 0.4636); };
    const shim = (p, k) => { if (!dark()) return; const S = E.S; dots([0, 1, 2, 3, 4].map((i) => [p[0] + (i % 2 ? 1 : -1) * S * 0.022, p[1] + i * S * 0.075, S * (0.1 - i * 0.015) * k, S * 0.018]), 'rgba(255,208,130,.4)'); }, glim = (x, y, k) => flat(x, y, () => shim(P(x, y, 0), k), 4);
    const PAPER = ['#d9a98a', '#e6cfa2', '#c98f78'];

    // ---- 石桥 ----
    const bridge = (X, Y0, Y1) => {
      const a = Y0 - 0.52, b = Y1 + 0.52, D = 0.33, K = 1.2247;
      // 桥墙的下沿跟着岸线收，免得石墙压在草地上
      const deep = (y) => { let z = 0; for (let d = 0; d <= D * K; d += 0.02) if (this.wet(X + 0.66 + d, y + d)) z = d / K; return Math.min(D, z); };
      let ya = 9e9, yb = -9e9; const foot = []; for (let i = 0; i <= 24; i++) { const y = a + ((b - a) * i) / 24, z = deep(y); foot.push([y, -z]); if (z > (Y1 > Y0 ? D - 0.05 : 0.17)) { ya = Math.min(ya, y); yb = Math.max(yb, y); } }
      const n = Y1 > Y0 ? 2 : 1, gap = n > 1 ? 0.16 : 0.07, w = (yb - ya - gap * (n + 1)) / n;
      // 桥面两边的石条、桥头接路
      flat(X, (a + b) / 2, () => { const F = E.frame(X, 0, 0, false, 1), e = foot.filter((p) => p[1] > -0.28), q = (u, y, z) => P(X + u, y, z); F.top(-0.62, a, -0.45, b, 0.02, '#cfc3ad'); F.top(0.45, a, 0.62, b, 0.02, '#cfc3ad');
        poly([...e.filter((p) => p[0] > ya).map((p) => q(0.62, p[0], p[1])), q(0.2, b, 0), q(0.2, b, -0.275), q(0.62, b, -0.275), ...(e.some((p) => p[0] > ya) ? [q(0.62, yb, -0.275)] : [])], '#bccf9b'); F.top(-0.62, b - 0.01, 0.6, b + 0.42, 0.004, '#efe5cd'); }, 1);
      flat(X + 1, (ya + yb) / 2, () => fade([P(X + 0.63, ya, -D), P(X + 0.63, yb, -D), P(X + 0.63, yb - 0.12, -D - 0.34), P(X + 0.63, ya, -D - 0.34)], 0.34));
      add(X + 0.63, a, () => {
        const S = E.S, q = (y, z, dx) => P(X + 0.63 + (dx || 0), y, z); poly([q(a, 0.02), q(b, 0.02), ...foot.slice().reverse().map((p) => q(p[0], p[1]))], shade(STONE, 0.74));
        strokes([[q(a, -0.035), q(yb + 0.05, -0.035)]], shade(STONE, 0.6), S * 0.02);
        for (let k = 0; k < n; k++) {
          const l = ya + gap + k * (w + gap), r = w / 2, m = l + r, h = Math.min(0.24, r), arc = (dy, dz, t0, t1) => Array.from({ length: 13 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / 12; return q(m - Math.cos(t) * r + dy, -D + Math.sin(t) * h + dz); });
          poly(arc(0, 0, 0, Math.PI), '#577f86'); poly([...arc(0, 0, 0, 0.95), ...arc(0.09, 0.03, 0, 0.8).reverse()], shade(STONE, 0.86)); strokes([arc(0, 0, 0, Math.PI)], shade(STONE, 0.92), S * 0.03);
        }
        // 分水尖
        if (n > 1) { const m = (ya + yb) / 2, t = -0.1; poly([q(m - 0.09, t), q(m, t - 0.02, 0.17), q(m + 0.09, t)], shade(STONE, 1)); poly([q(m, t - 0.02, 0.17), q(m + 0.09, t), q(m + 0.09, -D), q(m, -D, 0.17)], shade(STONE, 0.88)); }
      }, -0.1);
      // 矮石栏，一格一段，好让棋子排在中间
      for (let Y = Y0; Y <= Y1; Y++) [-0.6, 0.56].forEach((u) => add(X + u, Y, () => {
        const F = E.frame(X, Y, 0.02, false, 1), c = '#c6baa6'; F.side(-0.5, 0, 0.5, 0.15, u + 0.05, c, 0.8); F.top(u - 0.01, -0.5, u + 0.05, 0.5, 0.155, '#d8ccb6');
        (Y === Y1 ? [-0.48, 0, 0.48] : [-0.48, 0]).forEach((v) => { F.side(v - 0.035, 0, v + 0.035, 0.21, u + 0.06, c, 0.74); F.front(u - 0.02, 0, u + 0.06, 0.21, v + 0.035, c, 0.92); F.top(u - 0.02, v - 0.035, u + 0.06, v + 0.035, 0.21, '#ddd2bd'); });
      }));
      // 桥头石灯，只立在靠里的一边
      [Y0 - 0.5, Y1 + 0.5].forEach((y) => { lamp(X - 0.66, y, 0.34, 0.6); add(X - 0.66, y, () => { const F = E.frame(X - 0.66, y, 0, false, 1); F.box(-0.028, -0.028, 0, 0.028, 0.028, 0.28, STONE); F.box(-0.055, -0.055, 0.28, 0.055, 0.055, 0.39, dark() ? '#ffd58a' : '#e6dac0'); F.box(-0.08, -0.08, 0.39, 0.08, 0.08, 0.42, '#a39a92', '#b1a8a0'); }); });
    };
    bridge(0, 5, 6); bridge(16, 5, 6); bridge(8, 3, 3); bridge(8, 7, 7);

    // ---- 植物、石头 ----
    const reeds = (x, y, n, k, s) => add(x, y, () => {
      const S = E.S, A = [[], []], heads = []; oval(P(x + 0.02, y + 0.02, 0), S * 0.34 * k, S * 0.12 * k, 'rgba(70,104,96,.2)');
      for (let i = 0; i < n; i++) { const r = rnd(s + i), t = rnd(s * 3 + i * 1.7), p = P(x + (r - 0.5) * 0.5 * k, y + (t - 0.5) * 0.4 * k, 0), h = S * k * (0.5 + rnd(s + i * 5) * 0.42), d = S * k * (r - 0.42) * 0.42; A[i % 2].push([p, d, h]); if (i % 4 === 1) heads.push([p[0] + d * 0.62, p[1] - h * 0.98, S * 0.028 * k, S * 0.08 * k, 0.16]); }
      A.forEach((l, j) => { const w = S * 0.034 * k; g.fillStyle = j ? '#9aae78' : '#7b9464'; g.beginPath(); l.forEach(([p, d, h]) => { g.moveTo(p[0] - w, p[1]); g.quadraticCurveTo(p[0] - w * 0.4, p[1] - h * 0.6, p[0] + d, p[1] - h); g.quadraticCurveTo(p[0] + w, p[1] - h * 0.5, p[0] + w, p[1]); }); g.fill(); }); dots(heads, '#a58c6c');
    });
    const lotus = (x, y, n, k, s, fl) => { flat(x, y, () => {
      const S = E.S, a = [], b = []; for (let i = 0; i < n; i++) { const t = i * 2.4 + s, d = Math.sqrt((i + 0.4) / n), p = P(x + Math.cos(t) * d * 0.62 * k, y + Math.sin(t) * d * 0.3 * k, 0), r = S * (0.1 + rnd(s + i) * 0.07); (i % 3 ? a : b).push([p[0], p[1], r, r * 0.52]); }
      dots([...a, ...b].map((e) => [e[0] + S * 0.015, e[1] + S * 0.03, e[2], e[3]]), 'rgba(50,90,94,.25)'); dots(a, '#8ba878'); dots(b, '#a3b98a');
    }, 2); if (fl) add(x, y, () => { const S = E.S; for (let i = 0; i < fl; i++) { const p = P(x + (rnd(s + i * 9) - 0.5) * 0.7 * k, y + (rnd(s + i * 4) - 0.5) * 0.3 * k, 0.09), r = S * 0.062; dots([[p[0] - r * 0.8, p[1], r * 0.5, r, -0.7], [p[0] + r * 0.8, p[1], r * 0.5, r, 0.7]], '#d9b3ac'); oval([p[0], p[1] - r * 0.2], r * 0.55, r * 1.1, '#ead0c6'); } }); };
    const bush = (x, y, r, s) => add(x, y, () => { const S = E.S * r, p = P(x, y, 0), B = [[-0.55, 0.2, 0.42], [0.5, 0.18, 0.44], [-0.02, 0.42, 0.52]]; oval([p[0] + S * 0.12, p[1] + S * 0.02], S * 1.02, S * 0.34, 'rgba(60,20,50,.13)'); LEAF.forEach((c, i) => dots(B.map((b) => [p[0] + (b[0] - i * 0.07) * S, p[1] - (b[1] + i * 0.1) * S, b[2] * S * (1 - i * 0.24), b[2] * S * (0.84 - i * 0.24)]), c)); });
    const rock = (x, y, r) => add(x, y, () => { const S = E.S * r, p = P(x, y, 0); poly([[p[0] - S, p[1]], [p[0] - S * 0.7, p[1] - S * 0.62], [p[0] + S * 0.1, p[1] - S * 0.82], [p[0] + S * 0.9, p[1] - S * 0.3], [p[0] + S * 0.95, p[1] + S * 0.1], [p[0] + S * 0.1, p[1] + S * 0.4]], shade(STONE, 0.8)); poly([[p[0] - S * 0.7, p[1] - S * 0.62], [p[0] + S * 0.1, p[1] - S * 0.82], [p[0] + S * 0.9, p[1] - S * 0.3], [p[0], p[1] - S * 0.1]], '#c6bcab'); });

    // ---- 船 ----
    // at(t) 给出此刻的位置；停着的船直接传坐标
    const sampan = (x, y, o) => add(x, y, () => {
      const S = E.S, L = (o.L || 1.25) / 2, W = o.W || 0.16, c = o.c || WOOD, dx = o.drift ? Math.sin(E.t * 0.05) * o.drift : 0, F = E.frame(x + (o.swap ? 0 : dx), y + (o.swap ? dx : 0), o.drift ? Math.sin(E.t * 0.9) * 0.008 : 0, !!o.swap, 1), q = F.q, near = [], far = [], low = [], n = 10;
      for (let i = 0; i <= n; i++) { const t = -1 + (2 * i) / n, m = Math.abs(t), w = W * (1 - 0.84 * Math.pow(m, 3)), z = 0.1 + 0.13 * Math.pow(m, 2.4); near.push(q(t * L, w, z)); far.push(q(t * L, -w, z)); low.push(q(t * L * 0.86, w * 0.8, 0)); }
      wake(F, L, W, 0.2); poly([...near, ...low.reverse()], shade(c, F.FV - 0.04)); poly([...near, ...far.slice().reverse()], shade(c, 0.66));
      const f1 = [], f2 = []; for (let i = 0; i <= n; i++) { const t = -1 + (2 * i) / n, w = W * 0.56 * (1 - 0.8 * Math.pow(Math.abs(t), 3)); f1.push(q(t * L * 0.86, w, 0.075)); f2.push(q(t * L * 0.86, -w * 1.2, 0.075)); } poly([...f1, ...f2.reverse()], '#cdb48e'); strokes([near, far], shade(c, 1.22), Math.max(0.8, S * 0.022));
      if (o.mat) { const [u0, u1] = o.mat, A = [], B = [], k = 6; for (let i = 0; i <= k; i++) { const t = (i / k) * Math.PI, v = Math.cos(t) * W * 1.02, z = 0.13 + Math.sin(t) * 0.22; A.push(q(u0, v, z)); B.push(q(u1, v, z)); } for (let i = 0; i < k; i++) poly([A[i], B[i], B[i + 1], A[i + 1]], shade('#b5a384', (o.swap ? 0.66 : 0.8) + (i / k) * 0.34)); strokes([0.33, 0.66].map((t) => A.map((p, i) => [p[0] + (B[i][0] - p[0]) * t, p[1] + (B[i][1] - p[1]) * t])), shade('#b5a384', 0.7), S * 0.014); poly(B, dark() ? '#e8b878' : '#6d6258'); }
      if (o.man) { const p = q(-L * 0.66, 0, 0.1), k = S * 0.95; line([[p[0] + k * 0.08, p[1] - k * 0.2], [p[0] + k * 0.52, p[1] - k * 0.44]], '#8f7a5c', S * 0.016); line([[p[0] + k * 0.52, p[1] - k * 0.44], [p[0] + k * 0.56, p[1] + k * 0.12]], 'rgba(255,255,255,.4)', 0.8); oval([p[0], p[1] - k * 0.12], k * 0.065, k * 0.13, '#7f8f92'); oval([p[0], p[1] - k * 0.265], k * 0.05, k * 0.05, '#dcbd9c'); poly([[p[0] - k * 0.13, p[1] - k * 0.265], [p[0], p[1] - k * 0.375], [p[0] + k * 0.13, p[1] - k * 0.265]], '#d6c49c'); }
      if (o.lamp) lan(q(L * 0.74, 0, 0.36), S * 0.05, PAPER[1]);
    }, 0);
    // 渡轮：两头一样，来回慢慢开，不用掉头
    const cabin = [2.95, 5.45, 0.3, 0.8]; (this.lamps = this.lamps || []).push(cabin);
    add(2.95, 5.45, () => {
      const S = E.S, x = (cabin[0] = 2.95 + Math.sin(E.t * 0.05 + 0.4) * 0.65), F = E.frame(x, 5.45, 0, false, 1), q = F.q, L = 0.9, W = 0.27, n = 12, near = [], far = [], low = [];
      for (let i = 0; i <= n; i++) { const t = -1 + (2 * i) / n, w = W * (1 - 0.66 * Math.pow(Math.abs(t), 4)), z = 0.16 + 0.05 * t * t; near.push(q(t * L, w, z)); far.push(q(t * L, -w, z)); low.push(q(t * L * 0.93, w * 0.9, 0)); }
      wake(F, L, W * 1.1, 0.2); poly([...near, ...low.reverse()], shade('#7f9699', 0.92)); strokes([near], '#e2d8c2', S * 0.045); poly([...near, ...far.reverse()], '#cbb893');
      F.box(-0.55, -0.17, 0.16, 0.55, 0.17, 0.46, WALL); for (let i = 0; i < 5; i++) F.front(-0.5 + i * 0.21, 0.27, -0.36 + i * 0.21, 0.4, 0.172, dark() ? '#ffd58a' : '#7d969b', 1); F.side(-0.1, 0.27, 0.1, 0.4, 0.552, dark() ? '#ffd58a' : '#7d969b', 0.92);
      [-0.4, 0, 0.4].forEach((u) => shim(q(u, 0.42, 0), 0.8)); F.box(-0.64, -0.23, 0.46, 0.64, 0.23, 0.5, '#a9a7a0', '#c9c4b6'); F.box(-0.16, -0.1, 0.5, 0.16, 0.1, 0.66, WALL, '#c9c4b6'); F.front(-0.12, 0.55, 0.12, 0.62, 0.102, dark() ? '#ffd58a' : '#7d969b', 1);
    });

    // ---- 江心岛 ----
    flat(6.2, 5.2, () => this.shape(E, [[6.35, 4.35], [6.55, 5.2], [6.5, 6.3], [6.1, 6.25], [5.95, 5.6], [5.95, 4.6]], '#d3c8b0'), 1);
    // 翘角屋顶：檐口两头扬起，屋脊燕尾
    const roof = (F, u0, v0, u1, v1, z, h, n, up, c) => {
      const S = E.S, q = F.q, m = (v0 + v1) / 2, k = 10, ea = [], es = []; for (let i = 0; i <= k; i++) { const t = i / k, m1 = Math.abs(2 * t - 1), e = (0.18 * m1 * m1 + 0.82 * Math.pow(m1, 7)) * up, o = Math.pow(m1, 7) * 0.05, d = 2 * t - 1; ea.push(q((u0 + u1) / 2 + ((u1 - u0) / 2) * d + Math.sign(d) * o, v1 + o, z + e)); es.push(q(u1 + o, (v0 + v1) / 2 - ((v1 - v0) / 2) * d - Math.sign(d) * o, z + e)); }
      const A = q(u0 + n, m, z + h), B = q(u1 - n, m, z + h), hl = q(u0 + n * 0.45, m + (v1 - m) * 0.52, z + h * 0.45), hr = q(u1 - n * 0.45, m + (v1 - m) * 0.52, z + h * 0.42), hb = q(u1 - n * 0.45, m + (v0 - m) * 0.52, z + h * 0.42), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      poly([...ea, hr, B, A, hl], shade(c, F.FV + 0.08)); poly([...es, hb, B, hr], shade(c, F.FU + 0.05)); const T = []; for (let i = 1; i < k; i++) T.push([ea[i], mix(A, B, i / k)]); strokes(T, shade(c, F.FV - 0.04), Math.max(0.5, S * 0.014)); strokes([2, 4, 6, 8].map((i) => [es[i], mix(B, mix(hr, hb, i / k), 0.55)]), shade(c, F.FU - 0.05), Math.max(0.5, S * 0.014));
      strokes([ea, es], shade(c, 0.62), S * 0.035); strokes([[ea[0], hl, A], [ea[k], hr, B], [es[k], hb, B]], shade(c, 0.74), S * 0.034); const w = u1 - u0 - 2 * n; strokes([Array.from({ length: 9 }, (_, i) => { const t = i / 8, e = Math.pow(Math.abs(2 * t - 1), 2.6); return q(u0 + n - 0.07 + (w + 0.14) * t, m, z + h + 0.015 + e * up * 0.9); })], shade(c, 0.7), S * 0.05);
    };
    // 临水戏台
    lamp(5.98, 4.3, 0.5, 1.25);
    add(5.98, 3.98, () => {
      const S = E.S, F = E.frame(5.98, 3.98, 0, false, 1), q = F.q; fade([q(-0.4, 0.4, 0), q(0.02, 0.4, 0), q(0.02, 0.4, -0.3), q(-0.4, 0.4, -0.3)], 0.32); E.shadow(6.3, 4.4, 0.24, 0.14); F.box(-0.4, -0.34, 0, 0.4, 0.4, 0.2, STONE, '#cdb48e'); F.front(-0.4, 0.15, 0.4, 0.2, 0.402, '#d8ccb6'); F.side(-0.34, 0.15, 0.4, 0.2, 0.402, '#d8ccb6');
      F.side(-0.3, 0.2, 0.34, 0.84, -0.3, WALL, 0.9); F.side(-0.3, 0.2, 0.34, 0.27, -0.298, '#b08a6c', 0.9); F.side(-0.17, 0.27, 0.2, 0.84, -0.296, dark() ? '#ffd58a' : '#dcc7a6', 0.96); [[-0.3, -0.17], [0.2, 0.34]].forEach(([l, r]) => F.side(l, 0.27, r, 0.84, -0.294, '#c39584', 0.9));
      F.front(-0.32, 0.2, 0.32, 0.84, -0.28, WALL, 0.84); { const T = E.frame(5.98, 4.06, 0.2, false, 1); T.box(-0.1, -0.1, 0, 0.08, 0.1, 0.15, '#c39584', '#d9b6a2'); T.front(-0.1, 0.11, 0.08, 0.15, 0.102, '#e6d3b4', 0.95); } const post = (u, v) => { F.front(u - 0.024, 0.2, u + 0.024, 0.84, v + 0.024, '#97705a', 0.95); F.side(v - 0.024, 0.2, v + 0.024, 0.84, u + 0.024, '#97705a', 0.78); }; post(0.32, -0.26); post(-0.32, 0.33); post(0.32, 0.33);
      poly([q(-0.32, 0.345, 0.78), q(0.32, 0.345, 0.78), ...Array.from({ length: 13 }, (_, i) => q(0.32 - (i / 12) * 0.64, 0.345, 0.66 + (i % 3 ? 0 : 0.055)))], shade('#c39584', 0.96)); F.front(-0.34, 0.76, 0.34, 0.86, 0.355, '#b08a6c', 0.95); F.side(-0.28, 0.76, 0.355, 0.86, 0.35, '#b08a6c', 0.78); roof(F, -0.45, -0.4, 0.45, 0.47, 0.84, 0.29, 0.16, 0.12, TILE); [-0.32, 0.32].forEach((u) => lan(q(u, 0.42, 0.69), S * 0.045, PAPER[0]));
    });
    // 布棚摊子
    const stall = (x, y, c, pot) => { lamp(x, y + 0.2, 0.4, 0.75); add(x, y, () => {
      const S = E.S, F = E.frame(x, y, 0, false, 1), q = F.q; E.shadow(x + 0.08, y + 0.06, 0.24, 0.16); [-0.2, 0.2].forEach((u) => F.front(u - 0.012, 0, u + 0.012, 0.6, -0.12, '#8a6a4c')); F.box(-0.2, -0.1, 0, 0.2, 0.1, 0.22, WOOD, '#d8c6a0'); F.front(-0.17, 0.04, 0.17, 0.17, 0.102, '#c9b08a', 0.92);
      if (pot) { E.drum(x + 0.07, y, 0.22, 0.06, 0.07, '#8f8a86'); for (let i = 0; i < 3; i++) { const k = (E.t * 0.22 + i / 3) % 1, p = q(0.07, 0, 0.32 + k * 0.5); g.globalAlpha = (1 - k) * 0.34; oval([p[0] + Math.sin(k * 5 + i) * S * 0.03, p[1]], S * (0.04 + k * 0.06), S * (0.03 + k * 0.05), '#fffaf0'); } g.globalAlpha = 1; } else dots([-0.11, 0, 0.11].map((u) => { const p = q(u, 0, 0.24); return [p[0], p[1], S * 0.045, S * 0.03]; }), '#c9a08a');
      [-0.2, 0.2].forEach((u) => F.front(u - 0.012, 0.2, u + 0.012, 0.5, 0.13, '#8a6a4c')); for (let i = 0; i < 5; i++) { const a = -0.25 + i * 0.1, k = i % 2 ? '#e8dfcb' : c; poly([q(a, -0.14, 0.61), q(a + 0.1, -0.14, 0.61), q(a + 0.1, 0.17, 0.51), q(a, 0.17, 0.51)], k); poly([q(a, 0.17, 0.51), q(a + 0.1, 0.17, 0.51), q(a + 0.1, 0.17, 0.46), q(a + 0.05, 0.17, 0.435), q(a, 0.17, 0.46)], shade(k, 0.9)); }
      if (dark()) lan(q(0, 0.2, 0.38), S * 0.04, PAPER[1]);
    }); };
    stall(6.27, 5.04, '#b4bea6', true); stall(6.27, 5.5, '#cdb2a3', false);
    // 大榕树：石砌树池当凳子，气根垂到地，低枝挂灯
    lamp(6.1, 6.1, 0.75, 1.4); lamp(5.6, 6.3, 0.7, 0.9);
    add(6.27, 6.02, () => {
      const S = E.S, x = 6.27, y = 6.02; E.shadow(x + 0.16, y + 0.06, 0.34, 0.17); E.drum(x, y, 0, 0.22, 0.1, '#c6baa6'); oval(P(x, y, 0.1), S * 0.26, S * 0.26 * E.el, '#a08e74'); const p = P(x, y, 0.1), X = (u) => p[0] + u * S, Y = (v) => p[1] - v * S;
      // 树干往江面斜，左边受光
      const stem = (l, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(X(l[0][0]), Y(l[0][1])); for (let i = 1; i < l.length; i++) l[i].length > 2 ? g.quadraticCurveTo(X(l[i][0]), Y(l[i][1]), X(l[i][2]), Y(l[i][3])) : g.lineTo(X(l[i][0]), Y(l[i][1])); g.fill(); };
      stem([[-0.24, -0.03], [-0.14, 0.4, -0.72, 0.95], [-0.44, 1], [-0.24, 0.66, -0.12, 0.62], [-0.18, 0.9, -0.28, 1.05], [-0.04, 1.05], [0, 0.86, 0.06, 0.7], [0.14, 0.8, 0.2, 1], [0.38, 0.95], [0.1, 0.5, 0.23, -0.02], [0, -0.09, -0.24, -0.03]], '#7f6650');
      stem([[-0.22, -0.03], [-0.12, 0.4, -0.68, 0.95], [-0.56, 0.98], [-0.2, 0.55, -0.05, -0.06]], '#9d8267');
      strokes([[-1.16, 0.5], [-0.72, 0.3], [-0.52, 0.06], [-0.42, 0.22], [0.3, 0.14]].map(([u, v]) => [[X(u * 0.97), Y(0.95)], [X(u), Y(v)]]), '#8f785f', Math.max(0.8, S * 0.02));
      const R = [
        [['#718c5e', '#8ba572', '#a8bd8b'], [[-1.08, 1.62, 0.3], [-0.68, 1.82, 0.36], [-0.24, 1.84, 0.36], [0.12, 1.64, 0.28]]],
        [['#698557', '#849f6b', '#9db580'], [[-1.46, 1.34, 0.28], [-1.04, 1.38, 0.36], [-0.52, 1.46, 0.4], [-0.02, 1.4, 0.36], [0.32, 1.36, 0.25]]],
        [['#657f56', '#7d9868', '#90aa78'], [[-1.6, 1.08, 0.2], [-1.24, 1.0, 0.28], [-0.78, 1.04, 0.32], [-0.3, 1.08, 0.33], [0.14, 1.06, 0.28], [0.44, 1.12, 0.19]]]];
      R.forEach(([c, l], j) => [0, 1, 2].forEach((i) => { const m = i < 2 ? l : l.filter((_, n) => n < l.length - 1 - (j === 2)); dots(m.map((b) => [X(b[0] - [0, 0.03, 0.09][i]), Y(b[1] + [0, 0.07, 0.15][i]), b[2] * S * [1, 0.88, 0.52][i], b[2] * S * [0.82, 0.66, 0.28][i]]), c[i]); }));
      dots(Array.from({ length: 20 }, (_, i) => { const a = rnd(i + 3) * TAU, d = Math.sqrt(rnd(i * 2 + 9)); return [X(-0.56 + Math.cos(a) * d * 1.0), Y(1.46 + Math.sin(a) * d * 0.5), S * 0.036, S * 0.02, -0.4]; }), '#abc091');
      [[-1.36, 0.62, 0], [-0.96, 0.46, 1], [-0.42, 0.6, 2], [0.2, 0.6, 0]].forEach(([u, v, c]) => { line([[X(u), Y(0.88)], [X(u), Y(v)]], '#7a6450', S * 0.012); lan([X(u), Y(v)], S * 0.066, PAPER[c]); });
    }, -0.35);
    // 岛东的小码头和两条舢板
    lamp(9.92, 5.3, 0.38, 0.8);
    flat(9.6, 5.45, () => { g.globalAlpha = 0.18; poly([P(9.1, 5.62, 0), P(10.05, 5.62, 0), P(10.15, 5.78, 0), P(9.2, 5.78, 0)], '#2f565e'); g.globalAlpha = 1; });
    add(9.5, 5.4, () => { const F = E.frame(9.5, 5.4, 0, false, 1), S = E.S, q = F.q; [-0.3, 0.02, 0.34, 0.5].forEach((u) => F.front(u - 0.025, -0.08, u + 0.025, 0.1, 0.17, '#7f6650', 0.9)); F.box(-0.48, -0.17, 0.08, 0.56, 0.17, 0.13, WOOD, '#c9b08a'); strokes(Array.from({ length: 9 }, (_, i) => [q(-0.38 + i * 0.105, -0.17, 0.13), q(-0.38 + i * 0.105, 0.17, 0.13)]), '#a98f6c', Math.max(0.6, S * 0.012)); F.front(0.42, 0.13, 0.46, 0.4, -0.13, '#8a6a4c'); lan(q(0.44, -0.13, 0.4), S * 0.05, PAPER[1]); });
    sampan(9.75, 5.86, { L: 1.1, mat: [-0.2, 0.18] }); bush(9.0, 6.02, 0.2, 1); [[0.92, 6.62], [16.92, 6.6], [8.94, 3.62], [8.94, 7.44]].forEach(([x, y], i) => { bush(x, y, 0.17, i); rock(x - 0.12, y - 0.16, 0.09); }); bush(8.88, 4.1, 0.2, 3); rock(9.12, 4.35, 0.1);

    // ---- 江面 ----
    sampan(-1.6, 5.7, { L: 1.2, man: true, drift: 0.16, mat: [-0.1, 0.3] });
    // 南岸一小片连家船
    sampan(12.8, 6.08, { L: 1.25, mat: [-0.28, 0.2], lamp: true }); sampan(13.62, 5.92, { L: 1.15, mat: [-0.24, 0.16] }); lamp(13.3, 6.08, 0.3, 0.6); glim(13.42, 6.26, 0.9);
    reeds(1.6, 4.4, 14, 0.9, 3); reeds(1.15, 4.5, 9, 0.7, 5); lotus(2.3, 4.55, 9, 0.9, 1, 1);
    reeds(4.7, 6.2, 14, 0.9, 7); reeds(4.2, 6.28, 9, 0.7, 9); lotus(3.5, 6.12, 11, 1, 4, 2);
    lotus(10.35, 3.38, 9, 0.8, 2, 1); reeds(9.72, 3.14, 12, 0.8, 12); reeds(14.55, 6.28, 14, 0.9, 15); lotus(14.95, 6.0, 8, 0.75, 6, 1);
    // 夜里岛东放河灯
    const FLOAT = [[9.72, 4.72], [9.98, 4.4], [10.24, 4.76], [10.12, 4.04], [10.46, 4.38], [10.66, 4.74], [10.6, 3.98]]; FLOAT.forEach(([x, y]) => lamp(x, y, 0.06, 0.24)); glim(10.05, 5.42, 1); glim(5.2, 6.35, 0.9); glim(5.72, 4.55, 1.1);
    add(10.6, 4.3, () => { if (!dark()) return; const S = E.S; FLOAT.forEach(([x, y]) => { const p = P(x, y, 0.04); shim([p[0], p[1] + S * 0.07], 0.7); dots([[p[0] - S * 0.05, p[1], S * 0.035, S * 0.05, -0.8], [p[0] + S * 0.05, p[1], S * 0.035, S * 0.05, 0.8]], '#e8b9a0'); oval([p[0], p[1] - S * 0.02], S * 0.032, S * 0.05, '#ffe2a6'); }); });
    // 过浅水的踏脚石
    [[6.12, 6.52], [5.98, 6.68]].forEach(([x, y]) => add(x, y, () => { const p = P(x, y, 0), S = E.S; oval([p[0], p[1] + S * 0.04], S * 0.14, S * 0.075, shade(STONE, 0.74)); oval(p, S * 0.14, S * 0.07, '#cbc0ae'); }));

    // ---- 西头：沙洲、白鹭 ----
    const bar = (x, y, l, w, s) => flat(x, y, () => { const o = (k, d) => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU, r = k * (0.78 + rnd(s + i) * 0.44); return [x + Math.cos(a) * l * r + d, y + Math.sin(a) * w * r + d]; }); this.shape(E, o(1.12, 0), 'rgba(236,240,226,.3)'); this.shape(E, o(1, 0), '#cfc3a2'); this.shape(E, o(0.8, -0.04), '#ddd1b2'); }, 3);
    const egret = (x, y, f, k) => add(x, y, () => { const S = E.S * (k || 1), p = P(x, y, 0), X = (u) => p[0] + u * f * S, Y = (v) => p[1] - v * S; E.shadow(x + 0.05, y, 0.07, 0.14); strokes([[[X(-0.02), Y(0)], [X(-0.01), Y(0.16)]], [[X(0.04), Y(0.01)], [X(0.02), Y(0.16)]]], '#7d776c', S * 0.014); oval([X(-0.02), Y(0.21)], S * 0.115, S * 0.06, '#e2dccb', -0.35 * f); oval([X(-0.01), Y(0.225)], S * 0.1, S * 0.05, '#f4eee0', -0.35 * f); g.strokeStyle = '#f4eee0'; g.lineWidth = S * 0.032; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(0.06), Y(0.24)); g.bezierCurveTo(X(0.16), Y(0.3), X(0.02), Y(0.35), X(0.09), Y(0.42)); g.stroke(); line([[X(0.1), Y(0.42)], [X(0.2), Y(0.395)]], '#b99a5e', S * 0.018); });
    bar(-3.8, 5.75, 0.95, 0.24, 2); bar(-6.6, 5.15, 1.3, 0.3, 5); bar(-9.3, 5.8, 1.1, 0.26, 8);
    egret(-3.5, 5.7, 1); egret(-4.15, 5.8, -1, 0.9); egret(-6.2, 5.1, -1, 0.9); reeds(-4.45, 5.72, 9, 0.6, 21); reeds(-7.4, 5.1, 11, 0.7, 23); reeds(-9.9, 5.8, 9, 0.6, 25);
    reeds(-2.3, 4.62, 14, 0.95, 27); reeds(-2.85, 4.7, 9, 0.7, 28); lotus(-1.45, 4.86, 9, 0.85, 3, 1);
    reeds(-5.6, 6.42, 14, 0.95, 31); reeds(-6.2, 6.45, 10, 0.75, 32); lotus(-4.95, 6.24, 9, 0.9, 7, 1); reeds(-9.0, 4.72, 13, 0.9, 35); reeds(-9.6, 4.75, 9, 0.7, 37);
    sampan(-7.0, 5.55, { L: 1.15, c: '#9a8a74' });
    // 一只飞过江面的白鹭
    add(-3.9, 5.2, () => { const S = E.S, k = Math.sin(E.t * 0.06 + 0.5), x = -3.9 + k * 2.3, p = P(x, 5.2, 1.0), w = Math.sin(E.t * 2.2) * 0.09, f = Math.cos(E.t * 0.06 + 0.5) > 0 ? 1 : -1, X = (u) => p[0] + u * f * S, Y = (v) => p[1] - v * S; E.shadow(x, 5.2, 0.09, 0.12); poly([[X(-0.03), Y(0.02)], [X(-0.12), Y(0.12 + w)], [X(-0.3), Y(0.13 + w * 1.6)], [X(-0.1), Y(0.02)]], '#e2dccb'); oval(p, S * 0.12, S * 0.035, '#f4eee0', 0.25 * f); poly([[X(0.06), Y(0)], [X(0.02), Y(0.14 + w)], [X(-0.12), Y(0.25 + w * 2)], [X(-0.06), Y(0)]], '#f4eee0'); line([[X(0.1), Y(-0.03)], [X(0.2), Y(-0.06)]], '#b99a5e', S * 0.016); }, 2);
  }
