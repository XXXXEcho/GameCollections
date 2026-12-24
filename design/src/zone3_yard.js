  // 船厂：东南角。罗星塔立在江口礁石上；船台上一条没造完的木船，船尾朝海；后面是轮机厂，再往南是工人的小屋和矮丘
  zoneYard(E, add) {
    const P = E.P, g = E.pen, sh = E.shade, TAU = E.TAU, line = E.line, oval = E.oval, poly = E.poly;
    const WHITE = '#efe6d2', TILE = '#8a8288', WOOD = '#a98a68', STONE = '#b7ab9a', PALE = '#cfc5b2', BRICK = '#b89d8b', G1 = '#6f8a5c', G2 = '#86a06c', G3 = '#9db580', SHADE = 'rgba(60,20,50,.13)';
    const fr = (x, y, z) => E.frame(x, y, z || 0, false, 1), lit = () => E.night > 0.5, win = () => (lit() ? '#ffd58a' : '#6f8790');
    const lamp = (x, y, z, r) => (this.lamps = this.lamps || []).push([x, y, z, r]);
    // 只填不描边，半透明的影子和水面用
    const area = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
    // 光从左上来，影子落在右下（x 变大的方向）
    const cast = (x0, y0, x1, y1, h) => { const o = h * 0.42, d = h * 0.1; area([P(x0, y1), P(x0 + o, y1 + d), P(x1 + o, y1 + d), P(x1 + o, y0 + d), P(x1, y0), P(x1, y1)], SHADE); };
    // 拱形门窗：q(a, z) 给出墙面上的点
    const arch = (q, a0, a1, z0, z1, c) => { const r = (a1 - a0) / 2, m = (a0 + a1) / 2, l = [q(a0, z0), q(a1, z0)]; for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI; l.push(q(m + Math.cos(t) * r, z1 - r + Math.sin(t) * r)); } poly(l, c); };
    // 两坡顶，瓦垄画得稀
    const roof = (F, u0, v0, u1, v1, h, r, c, step) => {
      const m = (v0 + v1) / 2, q = F.q; poly([q(u0, v0, h), q(u1, v0, h), q(u1, m, h + r), q(u0, m, h + r)], sh(c, 1.08)); poly([q(u0, v1, h), q(u1, v1, h), q(u1, m, h + r), q(u0, m, h + r)], sh(c, 0.97));
      for (let u = u0 + step; u < u1 - 0.03; u += step) line([q(u, v1, h), q(u, m, h + r)], sh(c, 0.86), Math.max(0.5, E.S * 0.014)); line([q(u0, m, h + r), q(u1, m, h + r)], sh(c, 0.68), E.S * 0.045); line([q(u0, v1, h), q(u1, v1, h)], sh(c, 0.72), E.S * 0.03);
    };
    // 山墙：长方形加三角
    const gableEnd = (F, u, v0, v1, h, r, c) => poly([F.q(u, v0, 0), F.q(u, v1, 0), F.q(u, v1, h), F.q(u, (v0 + v1) / 2, h + r), F.q(u, v0, h)], sh(c, F.FU + 0.04));

    // ---- 树和灌木：三种灰绿，成丛 ----
    const tree = (x, y, k, n) => {
      const p = P(x, y, 0), s = E.S * k, w = (n % 3) * 0.05; E.shadow(x + 0.1 * k, y + 0.02, 0.29 * k, 0.13); line([p, [p[0] + s * 0.02, p[1] - s * 0.45]], '#8d7358', s * 0.1);
      const B = [[-0.25, 0.44, 0.27], [0.25, 0.42, 0.27], [0, 0.7 + w, 0.33]]; B.forEach((b) => oval([p[0] + b[0] * s, p[1] - b[1] * s], b[2] * s, b[2] * s * 0.88, G1)); B.forEach((b) => oval([p[0] + (b[0] - 0.045) * s, p[1] - (b[1] + 0.06) * s], b[2] * s * 0.86, b[2] * s * 0.72, G2)); oval([p[0] - s * 0.09, p[1] - (0.9 + w) * s], s * 0.16, s * 0.1, G3);
    };
    const bush = (x, y, k) => { const p = P(x, y, 0), s = E.S * k; E.shadow(x + 0.05, y, 0.17 * k, 0.12); [[-0.16, 0.1, 0.15, G1], [0.15, 0.09, 0.15, G1], [0, 0.15, 0.18, G2], [-0.05, 0.2, 0.1, G3]].forEach((b) => oval([p[0] + b[0] * s, p[1] - b[1] * s], b[2] * s, b[2] * s * 0.8, b[3])); };
    const pine = (x, y, z, k) => { const p = P(x, y, z), s = E.S * k; line([p, [p[0] + s * 0.05, p[1] - s * 0.4], [p[0] - s * 0.06, p[1] - s * 0.85]], '#8d7358', s * 0.08); [[-0.3, 0.62, 0.32], [0.26, 0.5, 0.27], [-0.02, 0.92, 0.34]].forEach((b) => { oval([p[0] + b[0] * s, p[1] - b[1] * s], b[2] * s, b[2] * s * 0.42, G1); oval([p[0] + (b[0] - 0.03) * s, p[1] - (b[1] + 0.05) * s], b[2] * s * 0.82, b[2] * s * 0.28, G2); }); };
    const mound = (x, y, r, h, c) => add(x, y, () => { const p = P(x, y, 0), R = r * E.S, H = h * E.S, w = g.createLinearGradient(0, p[1] - H, 0, p[1] + R * 0.3); w.addColorStop(0, c); w.addColorStop(1, 'rgba(188,207,155,0)'); g.fillStyle = w; g.beginPath(); g.moveTo(p[0] - R, p[1] + R * 0.12); g.bezierCurveTo(p[0] - R * 0.6, p[1] - H * 0.2, p[0] - R * 0.45, p[1] - H, p[0] - R * 0.05, p[1] - H); g.bezierCurveTo(p[0] + R * 0.4, p[1] - H, p[0] + R * 0.55, p[1] - H * 0.1, p[0] + R, p[1] + R * 0.12); g.lineTo(p[0] + R * 0.8, p[1] + R * 0.32); g.lineTo(p[0] - R * 0.8, p[1] + R * 0.32); g.fill(); }, -0.8);

    // ---- 铺地：船台四周的石坪，先画，压在草地上。大块的挂两个锚点，免得镜头边上一闪一闪 ----
    [[[[11.6, 12.9], [14.6, 11.1]], [[10.7, 9.9], [13, 9.75], [15.6, 9.75], [15.8, 12], [15.6, 14.2], [13, 14.3], [10.6, 14], [10.3, 12]]], [[[15.4, 13.1], [17.2, 10.9]], [[14.4, 9.75], [16.8, 9.8], [18.1, 10], [18.45, 10.8], [18.5, 12.4], [18.4, 13.9], [16.6, 14.1], [14.4, 14.2], [14.2, 12]]], [[[11.6, 15.9], [13.6, 14.3]], [[10.6, 13.4], [12.6, 13.2], [14.7, 13.4], [15, 15.2], [14.7, 16.7], [12.5, 16.9], [10.5, 16.7], [10.2, 15.2]]]].forEach(([at, l]) => at.forEach(([x, y]) => add(x, y, () => this.shape(E, l, '#d5d2c4'), -60)));

    // ---- 罗星塔：八角七层石塔，立在礁石上 ----
    const TX = 19.45, TY = 7.05, ring = (r, z, a) => Array.from({ length: 8 }, (_, i) => { const t = ((i + 0.5) / 8) * TAU + (a || 0); return [TX + Math.cos(t) * r, TY + Math.sin(t) * r, z]; });
    // 八角柱的可见面，f 是明暗系数
    const oct = (r0, z0, r1, z1, c) => { const a = ring(r0, z0), b = ring(r1, z1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, t = ((i + 1) / 8) * TAU, nx = Math.cos(t), ny = Math.sin(t); if (nx * E.eye[0] + ny * E.eye[1] < 0.02) continue; poly([P(...a[i]), P(...a[j]), P(...b[j]), P(...b[i])], sh(c, 0.83 + 0.1 * ny - 0.13 * nx)); } poly(b.map((p) => P(...p)), c); };
    add(TX - 0.6, TY + 0.5, () => { // 礁石和短堤
      const S = E.S; g.globalAlpha = 0.3; oval(P(TX + 0.16, TY + 0.02, 0), S * 1.6, S * 1.1, '#ffffff'); g.globalAlpha = 1;
      const rock = (x, y, r, h, c) => { const n = 7, a = [], b = []; for (let i = 0; i < n; i++) { const t = (i / n) * TAU + 0.3, k = 0.86 + 0.24 * Math.abs(Math.sin(i * 2.3 + x * 3)); a.push([x + Math.cos(t) * r * k, y + Math.sin(t) * r * k, -0.04]); b.push([x + Math.cos(t) * r * k * 0.8, y + Math.sin(t) * r * k * 0.8, h]); } for (let i = 0; i < n; i++) { const j = (i + 1) % n, t = ((i + 0.5) / n) * TAU + 0.3; if (Math.cos(t) * E.eye[0] + Math.sin(t) * E.eye[1] < -0.1) continue; poly([P(...a[i]), P(...a[j]), P(...b[j]), P(...b[i])], sh(c, 0.82 + 0.1 * Math.sin(t) - 0.12 * Math.cos(t))); } poly(b.map((p) => P(...p)), c); };
      rock(TX, TY, 1.06, 0.26, '#a89d8e'); rock(TX + 0.75, TY + 0.55, 0.34, 0.14, '#aba091'); this.shape(E, [[TX - 0.7, TY - 0.55, 0.265], [TX, TY - 0.78, 0.265], [TX + 0.7, TY - 0.45, 0.265], [TX + 0.72, TY + 0.4, 0.265], [TX, TY + 0.74, 0.265], [TX - 0.7, TY + 0.45, 0.265]], '#a9bd8b'); [[18.1, 0.08], [18.28, 0.17], [18.46, 0.268]].forEach(([x, z]) => { const F = fr(x, 7.42); F.front(-0.13, 0, 0.1, z, 0.16, STONE); F.top(-0.13, -0.16, 0.1, 0.16, z, '#cbc1ae'); }); poly([P(18.54, 7.27, 0.268), P(18.54, 7.58, 0.268), P(18.95, 7.58, 0.268), P(19.3, 7.42, 0.268), P(19.0, 7.2, 0.268)], '#c6bca9');
    }, -1.2);
    add(TX, TY, () => {
      const S = E.S; E.shadow(TX + 0.3, TY + 0.06, 0.5, 0.18, 0.27); oct(0.58, 0.26, 0.56, 0.36, STONE); oct(0.5, 0.36, 0.49, 0.42, PALE); let z = 0.42, r = 0.38;
      for (let n = 0; n < 7; n++) {
        const h = 0.37 - n * 0.018, r1 = r - 0.022; oct(r, z, r1, z + h, PALE);
        // 每面一个小拱门，隔层错开
        for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU, nx = Math.cos(t), ny = Math.sin(t); if ((i + n) % 2 || nx * E.eye[0] + ny * E.eye[1] < 0.15) continue; const d = r * 0.925, w = r * 0.17; arch((a, b) => P(TX + nx * d - ny * a, TY + ny * d + nx * a, b), -w, w, z + 0.05, z + h * 0.74, lit() ? '#ffd58a' : '#8b8074'); }
        z += h; oct(r1 + 0.02, z - 0.03, r1 + 0.105, z + 0.025, STONE); oct(r1 + 0.105, z + 0.025, r1 - 0.02, z + 0.07, '#a39a90'); z += 0.055; r = r1;
      }
      oct(r + 0.05, z, 0.05, z + 0.2, '#9a9088'); const p = P(TX, TY, z + 0.2); line([p, [p[0], p[1] - S * 0.3]], '#8a8177', S * 0.045); [0.06, 0.15].forEach((k, i) => oval([p[0], p[1] - S * k], S * (0.07 - i * 0.02), S * 0.032, '#a39a90'));
    });
    add(TX + 0.7, TY + 0.05, () => pine(TX + 0.68, TY + 0.1, 0.26, 0.62), 0.1); lamp(TX, TY + 0.3, 1.4, 1.5); lamp(TX, TY, 3.1, 0.8);

    // ---- 船台和木船：船头朝岸，船尾朝海 ----
    const X0 = 12.25, L = 4.5, Y0 = 12, slope = (x) => 0.2 - (x - 11.8) * 0.028;
    [[11.8, 15.16], [15.16, 18.4]].forEach(([a, b], n) => add((a + b) / 2, Y0, () => {
      const S = E.S, w = 0.62, za = slope(a), zb = n ? 0.02 : slope(b); poly([P(a, Y0 - w, za), P(b, Y0 - w, zb), P(b, Y0 + w, zb), P(a, Y0 + w, za)], '#d2c8b6'); poly([P(a, Y0 + w, za), P(b, Y0 + w, zb), P(b, Y0 + w, 0), P(a, Y0 + w, 0)], sh(STONE, 0.9));
      for (let i = 0; i < 8; i++) { const x = a + 0.2 + i * 0.42; line([P(x, Y0 - 0.5, slope(x)), P(x, Y0 + 0.5, slope(x))], '#b09c82', S * 0.06); } [-0.3, 0.3].forEach((v) => line([P(a + (n ? 0 : 0.1), Y0 + v, za), P(b, Y0 + v, zb)], '#97805f', S * 0.075));
      // 滑道伸进水里
      if (n) { g.globalAlpha = 0.4; [-0.3, 0.3].forEach((v) => line([P(18.5, Y0 + v, 0), P(19.5, Y0 + v, 0)], '#97805f', S * 0.07)); g.globalAlpha = 1; }
    }, n ? -7.9 : -8));
    const beam = (s) => 0.54 * (s < 0.5 ? Math.pow(Math.sin((Math.PI / 2) * Math.min(1, (s + 0.015) / 0.515)), 0.8) : 1 - 0.3 * Math.pow((s - 0.5) / 0.5, 2)), keel = (s) => slope(X0 + L * s) + 0.1 + (s < 0.16 ? 0.42 * Math.pow(1 - s / 0.16, 2) : 0), rail = (s) => 1.14 + 0.46 * Math.pow(1 - s, 3) + 0.26 * Math.pow(s, 4), pw = (s) => 0.24 + (s < 0.35 ? 0.8 * Math.pow(1 - s / 0.35, 2) : 0) + (s > 0.7 ? 0.4 * Math.pow((s - 0.7) / 0.3, 2) : 0);
    const hull = (s, t, k) => P(X0 + L * s, Y0 + k * beam(s) * Math.pow(t, pw(s)), keel(s) + (rail(s) - keel(s)) * t), at = (t, s) => (typeof t === 'function' ? t(s) : t), run = (s0, s1, t, k, n) => Array.from({ length: n + 1 }, (_, i) => { const s = s0 + ((s1 - s0) * i) / n; return hull(s, at(t, s), k); });
    add(14.6, Y0, () => {
      const S = E.S, M = 11, done = (s) => 0.5 + 0.22 * s, rib = (s, t0, k, c, w) => line(Array.from({ length: 7 }, (_, i) => hull(s, t0 + ((1.03 - t0) * i) / 6, k)), c, S * w);
      area([P(12.6, Y0 + 0.2, 0.1), P(13.6, Y0 + 0.72, 0.05), P(16.9, Y0 + 0.7, 0), P(17.5, Y0 + 0.1, 0), P(16.7, Y0 - 0.5, 0)], SHADE);
      for (let i = 0; i < 6; i++) { const x = 12.95 + i * 0.68; fr(x, Y0, slope(x)).box(-0.08, -0.24, 0, 0.08, 0.24, 0.13, WOOD); }
      // 里侧：远处那半边的船壳和肋骨
      poly([...run(0.02, 1, 0.5, -1, 14), ...run(0.02, 1, 0.3, 1, 14).reverse()], sh('#a88e6d', 0.72)); poly([...run(0.02, 1, 0.3, -1, 14), ...run(0.02, 1, 0.66, -1, 14).reverse()], sh('#b0946f', 0.84)); for (let i = 1; i <= M; i++) rib(i / (M + 0.6), 0.25, -1, '#ab8f6b', 0.06); line(run(0, 1, 1, -1, 12), '#b99c75', S * 0.055);
      // 后半截甲板已经铺上
      poly([...run(0.56, 1, 0.68, -1, 6), ...run(0.56, 1, 0.68, 1, 6).reverse()], '#cdb48c'); [-0.5, 0, 0.5].forEach((k) => line([0.56, 0.7, 0.85, 1].map((s) => { const a = hull(s, 0.68, -1), b = hull(s, 0.68, 1), m = (k + 1) / 2; return [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; }), '#b0946d', S * 0.014)); [0.2, 0.32, 0.44, 0.56].forEach((s) => line([hull(s, 0.68, -1), hull(s, 0.68, 1)], '#c0a47b', S * 0.065));
      // 近侧：下半截船壳钉好了，上面露着肋骨
      const N = 4; for (let i = 0; i < N; i++) poly([...run(0, 1, (s) => (done(s) * i) / N, 1, 14), ...run(0, 1, (s) => (done(s) * (i + 1)) / N, 1, 14).reverse()], sh('#c9ae86', 0.74 + 0.05 * i)); for (let i = 1; i < N; i++) line(run(0, 1, (s) => (done(s) * i) / N, 1, 12), '#99805f', S * 0.018);
      for (let i = 1; i <= M; i++) rib(i / (M + 0.6), done(i / (M + 0.6)), 1, '#c2a67d', 0.07); line(run(0, 1, done, 1, 12), '#a58a66', S * 0.03); line(run(0, 1, 1, 1, 12), '#d1b78f', S * 0.06);
      // 船尾封板、船头立柱
      poly([...Array.from({ length: 9 }, (_, i) => hull(1, 0.76 * (1 - i / 8), -1)), ...Array.from({ length: 8 }, (_, i) => hull(1, (0.76 * (i + 1)) / 8, 1))], sh('#c9ae86', 0.7)); [0.26, 0.5].forEach((t) => line([hull(1, t, -1), hull(1, t, 1)], '#99805f', S * 0.018)); [-1, 1].forEach((k) => line([hull(1, 0.74, k), hull(1, 1.04, k)], '#c2a67d', S * 0.07)); line([hull(1, 0.76, -1), hull(1, 0.76, 1)], '#c2a67d', S * 0.05); line([hull(1, 1, -1), hull(1, 1, 1)], '#d1b78f', S * 0.065);
      line([hull(0.17, 0, 1), hull(0.06, 0, 1), hull(0, 0.15, 1), hull(0, 1, 1), P(X0 - 0.12, Y0, 1.84)], WOOD, S * 0.09);
    });
    // 近侧一排脚手架，只一层走板
    add(14.7, Y0 + 0.86, () => { const S = E.S, z = 0.62; area([P(12.95, Y0 + 0.86, 0), P(16.75, Y0 + 0.86, 0), P(16.75, Y0 + 1.0, 0), P(12.95, Y0 + 1.0, 0)], 'rgba(60,20,50,.07)'); for (let i = 0; i < 6; i++) { const x = 12.9 + i * 0.72; line([P(x, Y0 + 0.92, 0), P(x, Y0 + 0.92, z + 0.22)], '#8f7a5f', S * 0.035); } fr(14.7, Y0 + 0.84).box(-1.86, -0.07, z - 0.03, 1.86, 0.07, z, '#b59a76', '#cdb690'); line([P(16.56, Y0 + 0.86, z), P(17.3, Y0 + 0.86, 0)], '#b59a76', S * 0.07); });

    // ---- 轮机厂：长条砖房，一排拱窗，后面一根烟囱 ----
    const HX = 12.5, HY = 15.25;
    add(HX, HY, () => {
      const F = fr(HX, HY), q = F.q, w = 1.62, d = 0.72, h = 0.8, r = 0.46, S = E.S; cast(HX - w, HY - d, HX + w, HY + d, 1.1);
      F.front(-w, 0, w, h, d, BRICK); gableEnd(F, w, -d, d, h, r, BRICK); F.front(-w, 0, w, 0.09, d + 0.004, STONE); F.side(-d, 0, d, 0.09, w + 0.004, STONE);
      for (let i = 0; i < 6; i++) { const u = -w + 0.27 + i * 0.54; arch((a, z) => q(a, d + 0.006, z), u - 0.15, u + 0.15, 0.15, 0.64, sh(PALE, 0.92)); arch((a, z) => q(a, d + 0.008, z), u - 0.11, u + 0.11, 0.18, 0.6, win()); line([q(u, d + 0.01, 0.18), q(u, d + 0.01, 0.6)], sh(PALE, 0.92), S * 0.016); line([q(u - 0.11, d + 0.01, 0.42), q(u + 0.11, d + 0.01, 0.42)], sh(PALE, 0.92), S * 0.016); }
      for (let i = 0; i <= 6; i++) { const u = -w + i * 0.54; F.front(u - 0.035, 0, u + 0.035, h, d + 0.012, BRICK, 0.8); }
      arch((a, z) => q(w + 0.006, a, z), -0.27, 0.27, 0, 0.62, sh(PALE, 0.78)); arch((a, z) => q(w + 0.008, a, z), -0.22, 0.22, 0, 0.57, '#7a6552'); line([q(w + 0.01, 0, 0), q(w + 0.01, 0, 0.56)], '#5f4e40', S * 0.018); oval(q(w + 0.01, 0, h + 0.13), S * 0.075, S * 0.1, sh(PALE, 0.78)); oval(q(w + 0.012, 0, h + 0.13), S * 0.05, S * 0.07, win());
      roof(F, -w - 0.07, -d - 0.09, w + 0.07, d + 0.09, h, r, TILE, 0.19); line([q(w + 0.07, -d - 0.09, h), q(w + 0.07, 0, h + r), q(w + 0.07, d + 0.09, h)], sh(PALE, 0.8), S * 0.04);
      // 屋脊上的气楼
      F.box(-1.15, -0.13, h + r - 0.1, 1.15, 0.13, h + r + 0.1, PALE); F.front(-1.08, h + r - 0.03, 1.08, h + r + 0.07, 0.134, win(), 0.95); roof(F, -1.22, -0.2, 1.22, 0.2, h + r + 0.1, 0.12, TILE, 0.3);
    });
    add(11.55, 14.2, () => { const x = 11.55, y = 14.2, S = E.S; E.shadow(x + 0.2, y, 0.2, 0.16); fr(x, y).box(-0.2, -0.2, 0, 0.2, 0.2, 0.34, STONE, PALE); E.drum(x, y, 0.34, 0.135, 1.9, BRICK, 0.09); E.drum(x, y, 2.2, 0.115, 0.07, PALE); for (let i = 0; i < 8; i++) { const k = (E.t * 0.05 + i / 8) % 1, p = P(x + k * 0.45, y - k * 0.2, 2.3 + k * 1.1); g.globalAlpha = 0.34 * Math.min(1, k * 6) * (1 - k); oval(p, S * (0.09 + k * 0.2), S * (0.08 + k * 0.16), '#f1ece0'); } g.globalAlpha = 1; });
    lamp(HX + 1.7, HY, 0.4, 0.9); lamp(HX - 0.6, HY + 0.8, 0.4, 1); lamp(HX + 0.7, HY + 0.8, 0.4, 1);

    // ---- 木料堆：两垛方木，一垛圆木 ----
    const stack = (x, y, w, d, n) => add(x, y, () => { const F = fr(x, y); cast(x - w, y - d, x + w, y + d, n * 0.09); for (let i = 0; i < n; i++) { const c = i % 2 ? '#bfa47e' : '#b1956f'; F.box(-w + i * 0.02, -d, i * 0.09, w - i * 0.05, d, i * 0.09 + 0.08, c, '#c9b28e'); } for (let v = -d + 0.12; v < d - 0.04; v += 0.12) line([F.q(-w + n * 0.02, v, n * 0.09), F.q(w - n * 0.05, v, n * 0.09)], '#a58a66', E.S * 0.014); });
    stack(12.6, 13.75, 0.5, 0.2, 3); stack(13.95, 13.75, 0.5, 0.2, 2);
    add(16.1, 13.7, () => { const x = 16.1, y = 13.7, S = E.S; cast(x - 0.55, y - 0.2, x + 0.55, y + 0.2, 0.25); [[-0.16, 0.08], [0, 0.08], [0.16, 0.08], [-0.08, 0.2], [0.08, 0.2]].forEach(([v, z]) => { line([P(x - 0.55, y + v, z), P(x + 0.55, y + v, z)], '#a68a69', S * 0.15); line([P(x - 0.55, y + v - 0.02, z + 0.03), P(x + 0.5, y + v - 0.02, z + 0.03)], '#b89c79', S * 0.05); oval(P(x + 0.57, y + v, z), S * 0.06, S * 0.075, '#d6c19c'); }); });

    // ---- 码头和吊机 ----
    add(18.1, 10.75, () => { const F = fr(18.1, 10.75); g.globalAlpha = 0.28; area([F.q(0.4, 0.62, 0), F.q(1.12, 0.62, 0), F.q(1.12, -0.6, 0), F.q(0.4, -0.6, 0)], '#fff'); g.globalAlpha = 1; F.box(-0.8, -0.42, -0.03, 0.92, 0.42, 0.1, STONE, '#d6ccba'); [-0.24, 0.34].forEach((u) => line([F.q(u, -0.42, 0.102), F.q(u, 0.42, 0.102)], '#c3b8a5', E.S * 0.014)); [-0.28, 0.28].forEach((v) => E.drum(18.94, 10.75 + v, 0.1, 0.04, 0.1, '#8d8378')); }, -0.6);
    add(18.1, 10.7, () => {
      const x = 18.1, y = 10.7, S = E.S, F = fr(x, y, 0.1); E.shadow(x + 0.16, y, 0.3, 0.15, 0.1); E.drum(x, y, 0.1, 0.25, 0.1, STONE); F.box(-0.36, -0.14, 0.1, 0.1, 0.14, 0.42, WOOD, '#b89c79'); F.box(-0.4, -0.18, 0.42, 0.12, 0.18, 0.47, TILE); F.box(-0.01, -0.05, 0.47, 0.09, 0.05, 1.5, WOOD);
      const top = F.q(0.05, 0, 1.5), tip = F.q(1.1, 0, 1.62), foot = F.q(0.12, 0, 0.36); line([top, F.q(-0.36, 0, 0.47)], '#8b8074', S * 0.024); line([foot, tip], '#8f7455', S * 0.11); line([[foot[0], foot[1] - S * 0.02], [tip[0], tip[1] - S * 0.02]], '#bca07b', S * 0.05); line([top, tip], '#8b8074', S * 0.026);
      const h = F.q(1.1, 0, 0.78); line([tip, h], '#8b8074', S * 0.02); line([F.q(0.82, 0, 0.55), h, F.q(1.36, 0, 0.55)], '#8b8074', S * 0.016); line([F.q(0.72, 0, 0.52), F.q(1.46, 0, 0.52)], '#a68a69', S * 0.12); line([F.q(0.72, 0, 0.55), F.q(1.44, 0, 0.55)], '#c0a57f', S * 0.04);
    }, 0.2);
    add(19.6, 11.05, () => { E.shadow(19.6, 11.1, 0.32, 0.1); this.boat(E, 19.6, 11.05, 0.02, false, WOOD); });
    add(19.35, 14.45, () => { E.shadow(19.35, 14.5, 0.32, 0.1); this.boat(E, 19.35, 14.45, 0.02, false, '#9a8a78'); });
    lamp(17.55, 11.1, 0.7, 0.9); add(17.5, 11.05, () => { const p = P(17.5, 11.05, 0.1), t = P(17.5, 11.05, 0.72); line([p, t], '#7d7268', E.S * 0.035); oval([t[0], t[1] - E.S * 0.03], E.S * 0.05, E.S * 0.065, lit() ? '#ffd58a' : '#e6dcc4'); });

    // ---- 防波堤和小灯塔 ----
    const MY = 13.55; [18.75, 19.75].forEach((x) => add(x, MY, () => { const F = fr(x, MY), a = x < 19 ? -0.02 : -0.5; g.globalAlpha = 0.28; area([F.q(a, 0.42, 0), F.q(0.5, 0.42, 0), F.q(0.5, -0.4, 0), F.q(a, -0.4, 0)], '#fff'); g.globalAlpha = 1; F.box(-0.51, -0.2, -0.03, 0.51, 0.2, 0.15, STONE, '#d2c8b6'); line([F.q(0, -0.2, 0.152), F.q(0, 0.2, 0.152)], '#c0b5a2', E.S * 0.014); }));
    add(20.75, MY, () => {
      const x = 20.75, y = MY, S = E.S, F = fr(x, y); g.globalAlpha = 0.28; oval(P(x, y, 0), S * 1.02, S * 0.74, '#fff'); g.globalAlpha = 1; E.drum(x, y, -0.03, 0.52, 0.2, STONE, 0.5); E.shadow(x + 0.2, y, 0.26, 0.16, 0.17);
      E.drum(x, y, 0.17, 0.25, 0.12, PALE); E.drum(x, y, 0.29, 0.19, 1.0, WHITE, 0.125); arch((a, z) => F.q(a, 0.185, z), -0.05, 0.05, 0.29, 0.52, '#8b7a68'); [0.72, 1.0].forEach((z) => F.front(-0.025, z, 0.025, z + 0.1, 0.16, win(), 1));
      E.drum(x, y, 1.29, 0.19, 0.05, STONE); E.drum(x, y, 1.34, 0.095, 0.2, lit() ? '#ffd58a' : '#c9d6d2'); [-0.09, 0, 0.09].forEach((u) => { const p = P(x + u * 0.7, y - u * 0.7, 1.36); line([p, [p[0], p[1] - S * 0.2]], '#8a8177', S * 0.02); }); E.drum(x, y, 1.54, 0.14, 0.13, TILE, 0.015);
    }, 0.2); lamp(20.75, MY, 1.45, 1.7);

    // ---- 海上：远处一条三桅福船，慢慢漂 ----
    add(22.3, 8.2, () => {
      const S = E.S, x = 22.3 + Math.sin(E.t * 0.05) * 0.4, y = 8.2, z = Math.sin(E.t * 0.7) * 0.015, F = fr(x, y, z), q = F.q; g.globalAlpha = 0.2; oval(P(x + 0.1, y + 0.18, 0), S * 1.25, S * 0.62, '#3f6d74', 0.5); g.globalAlpha = 0.4; line([P(x + 1.0, y + 0.3, 0), P(x + 1.9, y + 0.42, 0)], '#fff', S * 0.03); line([P(x + 1.0, y - 0.1, 0), P(x + 1.7, y - 0.16, 0)], '#fff', S * 0.03); g.globalAlpha = 1;
      // 船身：左头右尾，尾楼高
      const U = [-1.05, -0.8, -0.4, 0, 0.45, 0.8, 1.02], H = [0.5, 0.38, 0.3, 0.29, 0.36, 0.54, 0.64], B = [0.1, 0.2, 0.27, 0.29, 0.28, 0.24, 0.2], deck = [...U.map((u, i) => q(u, -B[i], H[i])), ...U.map((u, i) => q(u, B[i], H[i])).reverse()];
      poly(deck, '#c4ab84'); poly([...U.map((u, i) => q(u, B[i], H[i])), q(0.9, 0.13, 0), q(0, 0.2, -0.02), q(-0.75, 0.1, 0)], sh('#95795f', 0.9)); poly([q(1.02, 0.2, 0.64), q(1.02, -0.2, 0.64), q(0.9, -0.12, 0), q(0.9, 0.13, 0)], sh('#95795f', 0.7)); line([...U.slice(0, 6), 0.97].map((u, i) => q(u, B[i] + 0.004, H[i] - 0.09)), '#d9c8a4', S * 0.03); poly([q(0.44, 0.16, 0.36), q(0.84, 0.16, 0.56), q(0.84, 0.16, 0.72), q(0.44, 0.16, 0.6)], sh('#ab9070', 0.88)); poly([q(0.84, 0.16, 0.56), q(0.84, -0.16, 0.56), q(0.84, -0.16, 0.72), q(0.84, 0.16, 0.72)], sh('#ab9070', 0.7)); poly([q(0.4, 0.19, 0.6), q(0.88, 0.19, 0.73), q(0.88, -0.19, 0.73), q(0.4, -0.19, 0.6)], '#9a8d84');
      [[-0.72, 0.4, 1.15, 0.3], [-0.05, 0.36, 1.85, 0.46], [0.66, 0.66, 1.3, 0.26]].forEach(([u, z0, z1, w]) => { line([q(u, 0, z0 - 0.1), q(u, 0, z1 + 0.12)], '#7d6a55', S * 0.035); const a = [], b = [], n = 6; for (let i = 0; i <= n; i++) { const k = i / n, t = z0 + 0.16 + (z1 - z0 - 0.16) * k; a.push(q(u - w * (0.62 - 0.1 * k), 0.05, t + 0.02)); b.push(q(u + w * (1.05 - 0.55 * k * k), 0.05, t + 0.12 * (1 - k * 0.2))); } poly([...a, ...b.slice().reverse()], '#e4d7ba'); for (let i = 0; i <= n; i++) line([a[i], b[i]], '#b9a282', S * 0.02); });
    });
    // 一只江鸥绕着塔慢慢飞
    add(TX, TY + 1, () => { const a = E.t * 0.22, S = E.S, p = P(TX + 1.7 + Math.cos(a) * 1.3, TY - 0.4 + Math.sin(a) * 1.3, 1.6), f = Math.sin(E.t * 2.4) * 0.05; line([[p[0] - S * 0.14, p[1] - S * (0.05 + f)], [p[0] - S * 0.05, p[1] - S * 0.06], p, [p[0] + S * 0.05, p[1] - S * 0.06], [p[0] + S * 0.14, p[1] - S * (0.05 + f)]], '#f6f1e4', S * 0.035); }, 3);

    // ---- 工人的小屋：白墙灰瓦，两小丛 ----
    const hut = (x, y, w, d, h, door) => add(x, y, () => { const F = fr(x, y), q = F.q, S = E.S, r = d * 0.72; cast(x - w, y - d, x + w, y + d, h + 0.15); F.front(-w, 0, w, h, d, WHITE); gableEnd(F, w, -d, d, h, r, WHITE); F.front(-w, 0, w, 0.06, d + 0.004, STONE); F.side(-d, 0, d, 0.06, w + 0.004, STONE); F.front(door - 0.07, 0, door + 0.07, 0.25, d + 0.006, '#9a7c5f', 0.95); F.front(-door - 0.08, 0.14, -door + 0.08, 0.27, d + 0.006, win(), 1); F.side(-0.07, 0.14, 0.07, 0.27, w + 0.006, win(), lit() ? 1 : 0.9); roof(F, -w - 0.06, -d - 0.07, w + 0.06, d + 0.07, h, r, TILE, 0.15); line([q(w + 0.06, -d - 0.07, h), q(w + 0.06, 0, h + r), q(w + 0.06, d + 0.07, h)], sh(TILE, 0.7), S * 0.03); });
    hut(15.75, 15.35, 0.45, 0.3, 0.4, 0.2); hut(17.1, 15.45, 0.42, 0.3, 0.38, -0.18); hut(16.35, 16.8, 0.48, 0.3, 0.4, 0.2); lamp(16.5, 15.95, 0.3, 1); lamp(16.4, 17.1, 0.3, 0.8);
    hut(11.15, 17.95, 0.46, 0.3, 0.4, 0.2); hut(12.5, 18.1, 0.42, 0.3, 0.38, -0.18); lamp(11.8, 18.4, 0.3, 1);
    // 晾衣绳
    add(17.5, 16.6, () => { const S = E.S, a = [17.15, 16.65], b = [18.0, 16.45], T = 0.52; [a, b].forEach((p) => line([P(p[0], p[1], 0), P(p[0], p[1], T)], '#8f7a5f', S * 0.03)); line([P(...a, T), P(17.57, 16.55, T - 0.05), P(...b, T)], '#a3927a', S * 0.014); ['#dcd6c4', '#a9bcbd', '#e8dfca', '#c4a994'].forEach((c, i) => { const k = 0.14 + i * 0.2, x = a[0] + 0.85 * k, y = a[1] - 0.2 * k, w = 0.11, s = Math.sin(E.t * 1.2 + i) * 0.03; poly([P(x, y, T - 0.05), P(x + w, y - 0.025, T - 0.05), P(x + w + s, y - 0.025 + s, T - 0.27), P(x + s, y + s, T - 0.27)], c); }); });

    // ---- 外围：矮丘、树丛 ----
    mound(13.2, 20.4, 3.1, 0.95, '#a0b783'); mound(16.6, 20.1, 2.4, 0.72, '#a6bd89'); mound(10.2, 20.6, 2.4, 0.7, '#a6bd89');
    // 一小块菜地
    add(14.15, 17.75, () => { const F = fr(14.15, 17.75); F.top(-0.8, -0.52, 0.8, 0.52, 0.004, '#cbbd98'); for (let i = 0; i < 5; i++) F.front(-0.72, 0, 0.72, 0.07, -0.36 + i * 0.2, i % 2 ? '#9db580' : '#8fa974', 1); }, -1);
    [[10.35, 17.05, 0.9], [10.05, 17.65, 0.72], [17.85, 17.7, 0.9], [17.45, 18.15, 0.72], [14.8, 14.78, 0.75], [18.0, 14.6, 0.8], [17.75, 15.05, 0.62], [10.75, 11.55, 0.78], [10.35, 11.85, 0.62], [13.4, 6.95, 0.7], [13.95, 6.95, 0.58], [10.15, 7.05, 0.62], [14.95, 19.0, 0.8], [15.35, 18.75, 1], [15.8, 18.6, 0.78], [16.05, 19.0, 0.9], [15.6, 19.3, 0.7], [12.35, 19.75, 0.95], [12.8, 19.5, 0.75], [11.95, 20.1, 0.72], [10.5, 19.55, 0.85], [10.95, 19.4, 0.68]].forEach(([x, y, k], n) => add(x, y, () => tree(x, y, k, n)));
    [[18.1, 8.75, 0.9], [14.95, 14.4, 0.9], [15.25, 17.25, 0.85], [11.25, 11.6, 0.8], [18.1, 15.4, 0.8], [14.36, 6.85, 0.7]].forEach(([x, y, k]) => add(x, y, () => bush(x, y, k)));
  }
