  // ---- 老城：两座古塔、三坊七巷的白墙马鞍脊、榕树、荷塘。颜色都收着，只当背景 ----
  zoneOldTown(E, add) {
    const g = E.pen, P = E.P, sh = E.shade, TAU = E.TAU, W = '#efe6d2', T = '#9c9597', CAP = '#867e82', D = '#a98a68', K = '#b7ab9a', G1 = '#7a9466', G2 = '#8fa876', G3 = '#a5bb89';
    const dark = () => E.night > 0.5, tint = (a) => 'rgba(60,20,50,' + a + ')';
    // 同色的东西并成一笔画完，省笔数
    const blobs = (l, c) => { g.fillStyle = c; g.beginPath(); l.forEach((b) => { g.moveTo(b[0] + b[2], b[1]); g.ellipse(b[0], b[1], b[2], b[3], 0, 0, TAU); }); g.fill(); };
    const lines = (l, c, w) => { g.strokeStyle = c; g.lineWidth = Math.max(0.5, w * E.S); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); l.forEach((s) => s.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))); g.stroke(); };
    const quads = (l, c) => { g.fillStyle = c; g.beginPath(); l.forEach((s) => { s.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); }); g.fill(); };
    // 直边圆角的地块，和街道平行，看着才齐整
    const plot = (x, y, c, pts, r) => add(x, y, () => { const l = pts.map((p) => P(p[0], p[1], 0)), n = l.length; g.fillStyle = c; g.beginPath(); g.moveTo((l[0][0] + l[n - 1][0]) / 2, (l[0][1] + l[n - 1][1]) / 2); l.forEach((p, i) => { const q = l[(i + 1) % n]; g.arcTo(p[0], p[1], q[0], q[1], r * E.S); }); g.closePath(); g.fill(); }, -58);
    const lane = (x, y, l) => add(x, y, () => quads(l.map(([a, b, c, d]) => [P(a, b, 0), P(c, b, 0), P(c, d, 0), P(a, d, 0)]), '#ebe1ca'), -56);
    // ---- 树 ----
    const crown = (p, s, B) => {
      blobs(B.map((b) => [p[0] + b[0] * s, p[1] - b[1] * s, b[2] * s, b[2] * s * 0.84]), G1);
      blobs(B.map((b) => [p[0] + (b[0] - 0.05) * s, p[1] - (b[1] + 0.07) * s, b[2] * s * 0.84, b[2] * s * 0.68]), G2);
      blobs(B.filter((b, i) => i % 2 === 0).map((b) => [p[0] + (b[0] - 0.11) * s, p[1] - (b[1] + 0.15) * s, b[2] * s * 0.46, b[2] * s * 0.32]), G3);
    };
    const KINDS = [[[-0.2, 0.4, 0.27], [0.2, 0.38, 0.26], [0, 0.66, 0.3]], [[0.08, 0.38, 0.31], [-0.17, 0.54, 0.24], [0.1, 0.74, 0.24]], [[-0.25, 0.36, 0.23], [0.02, 0.52, 0.34], [0.28, 0.38, 0.22]]];
    const tree1 = (x, y, k, n) => { const p = P(x, y, 0), s = E.S * k; E.shadow(x + 0.08, y - 0.02, 0.2 * k, 0.1); quads([[[p[0] - s * 0.05, p[1]], [p[0] - s * 0.035, p[1] - s * 0.4], [p[0] + s * 0.035, p[1] - s * 0.4], [p[0] + s * 0.05, p[1]]]], '#8f7558'); crown(p, s, KINDS[n % 3]); };
    // 一小片树：一处一件，里头从后往前画
    const grove = (x, y, l) => add(x, y, () => l.forEach((t, i) => tree1(x + t[0], y + t[1], t[2], i + (t[3] || 0))));
    const banyan = (x, y, k) => add(x, y, () => {
      const p = P(x, y, 0), s = E.S * k; E.shadow(x + 0.1, y - 0.06, 0.34 * k, 0.1);
      const B = [[-0.72, 0.8, 0.27], [0.72, 0.78, 0.27], [-0.4, 0.92, 0.36], [0.4, 0.9, 0.36], [0, 0.98, 0.42], [-0.24, 1.2, 0.3], [0.26, 1.18, 0.28]];
      g.fillStyle = '#87694e'; g.beginPath(); g.moveTo(p[0] - s * 0.22, p[1] + s * 0.03); g.quadraticCurveTo(p[0] - s * 0.08, p[1] - s * 0.3, p[0] - s * 0.34, p[1] - s * 0.82); g.lineTo(p[0] + s * 0.34, p[1] - s * 0.82); g.quadraticCurveTo(p[0] + s * 0.09, p[1] - s * 0.3, p[0] + s * 0.24, p[1] + s * 0.03); g.quadraticCurveTo(p[0], p[1] - s * 0.03, p[0] - s * 0.22, p[1] + s * 0.03); g.fill();
      lines([-0.62, -0.5, -0.36, 0.38, 0.5, 0.64].map((u, i) => [[p[0] + u * s, p[1] - s * 0.7], [p[0] + u * s * 0.98, p[1] - s * [0.34, 0.05, 0.26, 0.02, 0.36, 0.22][i]]]), '#9a7c5e', 0.024 * k);
      crown(p, s, B);
    });
    const bush = (x, y, l) => add(x, y, () => { const S = E.S, B = l.map((t) => { const p = P(x + t[0], y + t[1], 0); return [p[0], p[1] - t[2] * S * 0.5, t[2] * S, t[2] * S * 0.74]; }); blobs(B.map((b) => [b[0] + S * 0.03, b[1] + b[3] * 0.75, b[2] * 1.05, b[3] * 0.5]), tint(0.12)); blobs(B, G1); blobs(B.map((b) => [b[0] - b[2] * 0.08, b[1] - b[3] * 0.14, b[2] * 0.84, b[3] * 0.78]), G2); blobs(B.map((b) => [b[0] - b[2] * 0.2, b[1] - b[3] * 0.34, b[2] * 0.42, b[3] * 0.34]), G3); });
    // ---- 院落：一进一进往里走，两侧是起伏的马鞍墙。bays 从后往前：[进深, 檐高, 屋面高] 是屋，[进深] 是天井 ----
    const yard = (x, y, w, bays, o) => {
      o = o || {}; const len = bays.reduce((s, b) => s + b[0], 0), th = 0.09, low = 0.44, top = []; let v = 0;
      bays.forEach((b) => { const n = b[1] ? 14 : 1; for (let i = 0; i <= n; i++) { const t = Math.abs(i / n - 0.5) * 2, k = Math.max(0, Math.min(1, (t - 0.26) / 0.56)); top.push([v + (b[0] * i) / n, b[1] ? b[1] + 0.03 + (b[2] + 0.05) * (1 - k * k * (3 - 2 * k)) + (t > 0.8 ? (t - 0.8) * 0.2 : 0) : low]); } v += b[0]; });
      add(x, y + len / 2, () => {
        const S = E.S, F = E.frame(x, y, 0, false, 1), q = F.q, on = dark(), glow = '#ffd58a';
        quads([[q(w, 0.1, 0), q(w + 0.34, 0.26, 0), q(w + 0.34, len + 0.16, 0), q(-w + 0.14, len + 0.16, 0), q(-w, len, 0), q(w, len, 0)]], tint(0.12));
        const wall = (u, inner) => { const a = top.map((p) => q(u - th, p[0], p[1])), b = top.map((p) => q(u, p[0], p[1])); E.poly([q(u, 0, 0), ...b, q(u, len, 0)], sh(W, inner ? 0.78 : 0.83)); E.poly([...a, ...b.slice().reverse()], CAP); lines([b], sh(CAP, 0.84), 0.04); F.front(u - th, 0, u, top[top.length - 1][1], len, W); if (!inner) F.side(0, 0, len, 0.08, u + 0.002, K, 0.74); };
        wall(-w + th, true); let c = 0;
        bays.forEach((b, n) => {
          const z = c, e = c + b[0]; c = e;
          if (!b[1]) { F.top(-w + th, z - 0.07, w - th, e, 0.01, on ? '#e8c790' : '#d8cdb6', 1); if (o.tree === n) { const p = q(o.at || 0, z + b[0] / 2, 0), s = S * (o.k || 0.9); quads([[[p[0] - s * 0.05, p[1]], [p[0] - s * 0.04, p[1] - s * 0.5], [p[0] + s * 0.04, p[1] - s * 0.5], [p[0] + s * 0.05, p[1]]]], '#8f7558'); crown([p[0], p[1] - s * 0.16], s, KINDS[n % 3]); } return; }
          const last = n === bays.length - 1, r = b[1];
          F.front(-w + th, 0, w - th, r, e - 0.06, W, last ? 0 : 0.8);
          if (last) {
            F.front(-w + th, 0, w - th, 0.07, e - 0.058, K); F.front(-0.3, 0.05, 0.3, r - 0.08, e - 0.056, on ? glow : D, on ? 1 : 0); lines([-0.3, -0.15, 0, 0.15, 0.3].map((u) => [q(u, e - 0.054, 0.05), q(u, e - 0.054, r - 0.08)]), sh('#86694c', 0.92), 0.02);
            if (w > 0.7) quads([[-0.62, -0.42], [0.42, 0.62]].map(([a, d]) => [q(a, e - 0.056, 0.2), q(d, e - 0.056, 0.2), q(d, e - 0.056, 0.34), q(a, e - 0.056, 0.34)]), on ? glow : '#8b8f8c');
          }
          const m = (z + e) / 2, u0 = -w + th, u1 = w - th, ez = e + 0.04;
          E.poly([q(u0, z, r), q(u1, z, r), q(u1, m, r + b[2]), q(u0, m, r + b[2])], sh(T, 1.1)); E.poly([q(u0, ez, r - 0.02), q(u1, ez, r - 0.02), q(u1, m, r + b[2]), q(u0, m, r + b[2])], sh(T, F.FV + 0.08));
          const rows = [], k = Math.round(w * 13); for (let i = 1; i < k; i++) { const u = u0 + ((u1 - u0) * i) / k; rows.push([q(u, ez, r - 0.02), q(u, m, r + b[2])]); } lines(rows, sh(T, F.FV + 0.01), 0.014);
          lines([[q(u0, m, r + b[2] + 0.02), q(u1, m, r + b[2] + 0.02)]], sh(CAP, 0.86), 0.05); lines([[q(u0, ez, r - 0.02), q(u1, ez, r - 0.02)]], sh(CAP, 0.86), 0.028);
        });
        wall(w, false);
      });
    };
    // ---- 古塔：八角七层，一层一层往里收 ----
    const oct = (x, y, z, r) => Array.from({ length: 8 }, (_, i) => P(x + Math.cos((i + 0.5) * 0.7854) * r, y + Math.sin((i + 0.5) * 0.7854) * r, z)), LIT = [0, 1, 2, 3].map((i) => 0.8 + (Math.sin(i * 0.7854) * 0.643 - Math.cos(i * 0.7854) * 0.766) * 0.15);
    const ring = (a, b, c, up) => [3, 0, 2, 1].forEach((i) => { const m = (i + 7) % 8, n = i % 8; E.poly([a[m], a[n], b[n], b[m]], sh(c, LIT[i] + (up || 0))); });
    const pagoda = (x, y, z0, n, r0, r1, h0, h1, body, eave, out) => {
      let z = z0, S = E.S; const on = dark();
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), r = r0 + (r1 - r0) * t, h = h0 + (h1 - h0) * t, nx = i < n - 1 ? r0 + (r1 - r0) * ((i + 1) / (n - 1)) : 0.03, e = r + out, rise = i < n - 1 ? out * 0.7 : 0.2;
        const lo = oct(x, y, z, r), hi = oct(x, y, z + h, r); ring(lo, hi, body);
        const door = (k) => { const m = (k + 7) % 8, a = lo[m], b = lo[k % 8], w = 0.3, L = (f, zz) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - zz * S]; return [L(w, 0.03), L(1 - w, 0.03), L(1 - w, h * 0.5), L(0.5, h * 0.68), L(w, h * 0.5)]; };
        quads(i % 2 ? [door(0), door(2)] : [door(1)], on ? '#ffd58a' : sh(body, 0.5));
        const a = oct(x, y, z + h - 0.03, e), b = oct(x, y, z + h + rise, nx); quads([a], sh(eave, 1.06)); ring(a, b, eave, 0.1); lines([[a[2], a[1], a[0], a[7]]], sh(eave, 0.7), 0.026);
        z += h + rise - 0.02;
      }
      const p = P(x, y, z), s = S; lines([[p, [p[0], p[1] - s * 0.34]]], '#a08c66', 0.035); blobs([[p[0], p[1] - s * 0.07, s * 0.06, s * 0.045], [p[0], p[1] - s * 0.16, s * 0.045, s * 0.035], [p[0], p[1] - s * 0.24, s * 0.032, s * 0.028]], '#b39e74');
    };
    const mound = (x, y, r, h) => {
      const S = E.S, p = P(x, y, 0), k = r * S * 1.414, e = k * E.el, l = g.createLinearGradient(p[0] - k * 0.5, p[1] - e - h * S, p[0] + k * 0.4, p[1] + e); l.addColorStop(0, '#bccd9e'); l.addColorStop(0.55, '#aac08d'); l.addColorStop(1, '#93ab7a'); E.shadow(x + 0.1, y, r, 0.1);
      g.fillStyle = l; g.beginPath(); g.moveTo(p[0] - k, p[1]); g.bezierCurveTo(p[0] - k * 0.92, p[1] - e * 0.7 - h * S * 0.6, p[0] - k * 0.5, p[1] - e * 0.72 - h * S, p[0], p[1] - e * 0.72 - h * S); g.bezierCurveTo(p[0] + k * 0.5, p[1] - e * 0.72 - h * S, p[0] + k * 0.92, p[1] - e * 0.7 - h * S * 0.6, p[0] + k, p[1]); g.ellipse(p[0], p[1], k, e, 0, 0, Math.PI); g.fill();
    };
    const plinth = (x, y, z, r, h) => { const a = oct(x, y, z, r), b = oct(x, y, z + h, r); ring(a, b, K); E.poly(b, '#d9cfbb'); };
    // ================= 摆放 =================
    // 地面：坊里铺石板，巷子横平竖直，园子是一块草地。长的拆成几段，免得镜头移开时整条消失
    plot(1.7, 2.3, '#c3d0a5', [[0.72, 0.72], [1.42, 0.72], [1.42, 1.62], [2.42, 1.62], [2.42, 2.66], [3.75, 2.66], [3.75, 3.7], [0.72, 3.95]], 0.3);
    plot(-2.8, 1.4, '#e3d8bd', [[-4.75, -1.15], [-0.9, -1.15], [-0.9, 3.95], [-4.75, 3.95]], 0.3); plot(-1.8, -2, '#e3d8bd', [[-3.6, -3.4], [-0.1, -3.4], [-0.1, -0.55], [-3.6, -0.55]], 0.3); plot(1.4, -3.2, '#e3d8bd', [[-0.2, -5], [3, -5], [3, -1.4], [-0.2, -1.4]], 0.3);
    lane(-2.2, 1, [[-2.45, -1.1, -1.95, 3.9]]); lane(-0.4, -3.3, [[-0.75, -6.0, -0.1, -0.6]]); lane(1.5, -1.9, [[-0.75, -2.15, 3.6, -1.68]]); lane(6, -2.2, [[5.0, -2.72, 6.95, -2.3], [5.85, -2.72, 6.25, -1.3]]); lane(-3.3, 3.7, [[-5.3, 3.45, -1.4, 3.95]]); lane(-7.4, 3.7, [[-9.6, 3.45, -5.3, 3.95]]);
    // 石板小径通到塔下
    add(1.5, 3.3, () => quads([0.85, 1.12, 1.39, 1.66, 1.93].map((x, i) => { const y = 3.38 - (i % 2) * 0.05; return [P(x - 0.1, y - 0.13, 0), P(x + 0.1, y - 0.13, 0), P(x + 0.1, y + 0.13, 0), P(x - 0.1, y + 0.13, 0)]; }), '#ddd3bd'), -50);
    // 三坊七巷
    yard(-3.5, -0.75, 0.95, [[0.8, 0.6, 0.34], [0.6], [0.95, 0.66, 0.4], [0.55], [0.7, 0.5, 0.3]], { tree: 1, at: 0.1 });
    yard(-2.3, -3.1, 0.9, [[0.8, 0.54, 0.32], [0.5], [0.7, 0.5, 0.3]]);
    yard(-6.1, -0.6, 0.9, [[0.8, 0.54, 0.32], [0.55], [0.75, 0.5, 0.3]], { tree: 1 });
    yard(1.7, -4.7, 0.95, [[0.8, 0.56, 0.32], [0.6], [0.95, 0.62, 0.38]], { tree: 1, at: 0.3 });
    yard(6.1, -4.8, 0.85, [[0.75, 0.52, 0.3], [0.5], [0.7, 0.5, 0.3]]);
    yard(-5.6, 2.45, 0.72, [[0.75, 0.48, 0.3]]); yard(3.6, -7.0, 0.72, [[0.75, 0.48, 0.3]]); yard(-5.2, -4.0, 0.72, [[0.75, 0.48, 0.3]]);
    // 乌塔在园子里，白塔在荷塘后面
    add(2.53, 3.2, () => { mound(2.53, 3.2, 0.62, 0.24); plinth(2.53, 3.2, 0.24, 0.4, 0.08); pagoda(2.53, 3.2, 0.32, 7, 0.26, 0.15, 0.31, 0.23, '#9a9396', '#787075', 0.075); });
    add(4.7, -2.3, () => { mound(4.7, -2.3, 0.88, 0.32); plinth(4.7, -2.3, 0.32, 0.54, 0.1); pagoda(4.7, -2.3, 0.42, 7, 0.34, 0.2, 0.44, 0.33, '#f1e9d9', '#b59887', 0.07); });
    // 荷塘
    const PX = 4.5, PY = -0.75, pond = [[-1.05, 0.05], [-0.8, -0.42], [-0.1, -0.52], [0.6, -0.46], [0.95, -0.1], [0.7, 0.4], [0.05, 0.5], [-0.7, 0.45]];
    add(PX, PY, () => { this.shape(E, pond.map(([a, b]) => [PX + a, PY + b]), '#93bdbb', '#cfc4ad', 0.15); const S = E.S, pad = [[-0.6, 0.05, 0.13], [-0.42, 0.2, 0.1], [-0.72, -0.12, 0.09], [0.5, -0.18, 0.13], [0.32, -0.3, 0.1], [0.62, 0.04, 0.09], [0.2, 0.28, 0.08]].map(([a, b, r]) => { const p = P(PX + a, PY + b, 0.02); return [p[0], p[1], r * S * 1.3, r * S * 0.86]; }); blobs(pad.map((b) => [b[0] + 1, b[1] + S * 0.02, b[2], b[3]]), 'rgba(50,80,85,.18)'); blobs(pad, G2); blobs(pad.map((b) => [b[0] - b[2] * 0.15, b[1] - b[3] * 0.1, b[2] * 0.6, b[3] * 0.55]), G3); const f = [[-0.55, 0.0], [0.44, -0.22]].map(([a, b]) => P(PX + a, PY + b, 0.1)); blobs(f.flatMap((p) => [[p[0] - S * 0.035, p[1], S * 0.03, S * 0.05], [p[0] + S * 0.035, p[1], S * 0.03, S * 0.05], [p[0], p[1] - S * 0.015, S * 0.035, S * 0.06]]), '#e7cdc4'); }, -40);
    banyan(3.55, -1.45, 1.1); banyan(-2.2, 4.02, 1.2);
    // 巷口的坊门
    add(-0.42, -1.05, () => { const Q = E.frame(-0.42, -1.05, 0, false, 0.88); [-0.45, 0.36].forEach((u) => { Q.box(u - 0.025, -0.08, 0, u + 0.115, 0.08, 0.12, K); Q.box(u, -0.045, 0.12, u + 0.09, 0.045, 0.98, '#a1866e'); }); Q.box(-0.5, -0.045, 0.88, 0.5, 0.045, 1.02, '#a1866e'); Q.box(-0.36, -0.035, 0.7, 0.36, 0.035, 0.78, '#a1866e'); Q.hip(-0.62, -0.18, 1.02, 0.62, 0.18, 1.2, 0.13, T); });
    bush(1.08, 2.3, [[0, -0.14, 0.22], [0.2, 0.05, 0.26], [-0.02, 0.24, 0.2]]); bush(5.0, 2.95, [[0, 0, 0.27], [0.34, -0.1, 0.2]]);
    // 江边的石阶埠头，竹竿上晾着几件衣裳
    add(-3.7, 4.4, () => { const F = E.frame(-3.7, 4.0, 0, false, 1); F.box(-0.3, 0, -0.05, 0.3, 0.42, 0.09, K, '#d6ccb7'); F.box(-0.3, 0.42, -0.1, 0.3, 0.6, 0.03, K, '#cdc2ad'); F.box(-0.3, 0.6, -0.14, 0.3, 0.78, -0.03, K, '#c0b6a2'); }, -30);
    add(-5.0, 4.05, () => { const F = E.frame(-5.0, 4.05, 0, false, 1), q = F.q; lines([[q(-0.42, 0, 0), q(-0.42, 0, 0.62)], [q(0.42, 0, 0), q(0.42, 0, 0.62)], [q(-0.46, 0, 0.58), q(0.46, 0, 0.58)]], '#a08a6c', 0.025); [['#dfe3dc', -0.34, 0.2, 0.3], ['#a9bcc0', -0.08, 0.16, 0.34], ['#dccfc0', 0.14, 0.2, 0.26]].forEach(([c, u, w, h], i) => { const s = Math.sin(E.t * 0.9 + i) * 0.03; E.poly([q(u, 0, 0.57), q(u + w, 0, 0.57), q(u + w + s, s, 0.57 - h), q(u + s, s, 0.57 - h)], c); }); });
    // 一缕炊烟、两只白鹭，都走得很慢
    add(-1.75, -1.42, () => { const F = E.frame(-1.75, -1.42, 0.62, false, 1), p = F.q(0, 0, 0.42), S = E.S; F.box(-0.07, -0.06, 0, 0.07, 0.06, 0.36, '#cbbfa9', CAP); for (let i = 0; i < 7; i++) { const k = (E.t * 0.06 + i / 7) % 1; g.globalAlpha = Math.sin(k * Math.PI) * 0.17; E.oval([p[0] + Math.sin(k * 5) * S * 0.07 + k * S * 0.4, p[1] - k * S * 1.2], S * (0.07 + k * 0.24), S * (0.07 + k * 0.18), '#f3eee2'); } g.globalAlpha = 1; });
    add(-3, 0.2, () => { const S = E.S; lines([0, 1].map((i) => { const a = E.t * 0.11 + i * 0.35, p = P(-3 + Math.cos(a) * 2.4, 0.4 + Math.sin(a) * 2.8, 1.9), f = Math.sin(E.t * 2.2 + i) * 0.05, w = S * 0.13; return [[p[0] - w, p[1] - S * (0.05 + f)], [p[0] - w * 0.4, p[1] - S * (0.05 + f * 0.4)], p, [p[0] + w * 0.4, p[1] - S * (0.05 + f * 0.4)], [p[0] + w, p[1] - S * (0.05 + f)]]; }), '#faf6ea', 0.035); }, 30);
    // 外围：树一簇一簇，往外变稀
    grove(3.5, -4.3, [[-0.35, -0.35, 1.2], [0.25, -0.4, 1.1, 1], [0.05, 0.15, 1.25]]); grove(-4.4, -2.5, [[-0.35, -0.2, 1.2], [0.25, -0.3, 1.1], [0.05, 0.25, 1.2]]); grove(-7.9, 2.1, [[-0.35, -0.2, 1.1], [0.3, -0.2, 1.2], [0, 0.35, 1.1]]); grove(-7.6, -0.4, [[0, 0, 1.2], [0.4, 0.35, 1]]);
    grove(5.1, -6.9, [[-0.35, -0.3, 1.2], [0.35, -0.1, 1.1], [-0.05, 0.3, 1.2]]); grove(-0.4, -5.75, [[-0.4, -0.1, 1.15, 1], [0.3, -0.15, 1.25], [-0.05, 0.3, 1.05, 2]]); grove(1.5, -6.6, [[-0.3, 0, 1.2], [0.25, 0.1, 1.05]]); grove(-2.7, -4.4, [[-0.35, -0.1, 1.1], [0.2, -0.2, 1.2]]);
    // 夜里的灯：坊门、大宅门口、塔下
    this.lamps = this.lamps || []; [[-0.42, -0.9, 0.6, 0.9], [-3.6, 2.95, 0.25, 0.8], [-2.3, -0.9, 0.3, 0.8], [1.7, -2.2, 0.3, 0.9], [-5.6, 3.3, 0.3, 0.7], [2.53, 3.2, 0.5, 0.9], [2.53, 3.2, 1.6, 0.8], [4.7, -2.3, 0.7, 1.1], [4.7, -2.3, 2.2, 1.0], [6.1, -2.9, 0.3, 0.7]].forEach((l) => { if (!this.lamps.some((o) => o.join() === l.join())) this.lamps.push(l); });
    // 三重远山：越远越淡，山脚化进草地
    const hill = (x, y, w, h, c, k) => add(x, y, () => {
      const p = P(x, y, 0), a = w * E.S, b = h * E.S, l = g.createLinearGradient(0, p[1] - b, 0, p[1] + b * 0.12), at = (u, z) => [p[0] + a * u, p[1] - b * z]; l.addColorStop(0, c); l.addColorStop(1, '#bccf9b');
      g.fillStyle = l; g.beginPath(); g.moveTo(...at(-1, 0)); g.bezierCurveTo(...at(-0.66, 0.16), ...at(-0.5 - k, 1), ...at(-k, 1)); g.bezierCurveTo(...at(0.36 - k, 1), ...at(0.6, 0.2), ...at(1, 0)); g.quadraticCurveTo(...at(0, -0.3), ...at(-1, 0)); g.fill();
    }, -30);
    hill(-2.4, -6.9, 3.3, 2.2, '#a7bbb0', -0.12); hill(-3.1, -4.9, 3.3, 1.75, '#a0b89d', 0.14); hill(-0.5, -5.75, 3.0, 1.15, '#9fb78a', 0.04);
  }
