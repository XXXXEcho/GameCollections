  // 屋顶上的头像牌：谁的铺挂谁的脸，自己的镶金边、大一号。镜头拉远时只挂自己的，别人的看屋顶颜色。z 是杆子插在多高
  mug(p) {
    const box = this.mugs || (this.mugs = {}), m = box[p.cast]; if (m) return m.ok ? m.cv : null; const src = this.portrait(p.cast, '', true); if (!src) return null; const n = (box[p.cast] = { ok: false, cv: document.createElement('canvas') }), im = new Image(); n.cv.width = n.cv.height = 128;
    im.onload = () => { const g = n.cv.getContext('2d'); g.beginPath(); g.arc(64, 64, 64, 0, 7); g.clip(); g.fillStyle = p.soft; g.fillRect(0, 0, 128, 128); g.drawImage(im, 0, 0, 128, 128); n.ok = true; }; im.src = src; return null;
  }
  // 自己铺子的镶边：金色；小林、阿炮的底色和金太近，用白的
  trim(p) { return p.cast === 'lin' || p.cast === 'pao' ? '#ffffff' : '#ffd21f'; }
  // 牌子挂哪：0 屋顶上，1 屋前墙角，2 墙面上。哪个最不挡附近格子的字就用哪个，算一次记住
  perch(E, c, at, z) {
    const m = this.perches || (this.perches = {}), key = c.i + '|' + z; if (m[key] != null) return m[key]; const S = E.S, u = E.P(0, 0, 0), rel = (x, y, h) => { const p = E.P(x, y, h); return [(p[0] - u[0]) / S, (p[1] - u[1]) / S]; }, F = [[at[0], at[1], z, 0.32], [at[0] + 0.43, at[1] + 0.43, 0.02, 0.36], [at[0], at[1], 0.12, 0.36]], cost = F.map(([x, y, h, up], i) => { const p = rel(x, y, h); let n = [0, 0.03, 0.06][i]; this.C.forEach((t) => { if (t.type === 'road') return; const q = rel(t.x, t.y + 0.1, 0.13), w = 0.29 + 0.44 - Math.abs(p[0] - q[0]), v = 0.29 + 0.26 - Math.abs(p[1] - up - q[1]); if (w > 0 && v > 0) n += w * v; }); return n; });
    return (m[key] = cost.indexOf(Math.min(...cost)));
  }
  crest(E, c, at, z) {
    const pl = c.own >= 0 && !this.dark ? this.P4[c.own] : null; const mine = c.own === this.me; if (!pl || (this.far4 && !mine)) return; const S = E.S, g = E.g, k = c.grow == null ? 1 : Math.max(0.01, c.grow), spot = this.perch(E, c, at, z), a = spot === 1 ? E.frame(at[0], at[1], 0, E.face, 1).q(0.43, 0.43, 0.02) : E.P(at[0], at[1], (spot ? 0.12 : z) * k), r = Math.max(10, S * (mine ? 0.27 : 0.235)) * k, p = [a[0], a[1] - r * (spot ? 1.45 : 1.25)], cv = this.mug(pl);
    E.line([a, p], '#3a2430', S * 0.05); E.oval(p, r * 1.3, r * 1.3, '#3a2430'); if (mine) E.oval(p, r * 1.22, r * 1.22, this.trim(pl)); E.oval(p, r * (mine ? 1.1 : 1.22), r * (mine ? 1.1 : 1.22), pl.bg); if (cv) g.drawImage(cv, p[0] - r, p[1] - r, r * 2, r * 2); else E.oval(p, r, r, pl.soft);
  }
  house(E, c, night) {
    const [px, py] = c.plot, F = E.frame(px, py, 0, E.face, 1), { front, side, box, top, q } = F, S = E.S, lv = c.lv, pl = c.own >= 0 && !this.dark ? this.P4[c.own] : null, roof = pl ? pl.bg : '#6d6470';
    if (lv) box(-0.45, -0.45, 0, 0.45, 0.45, 0.05, pl ? pl.bg : '#b89f78', pl ? pl.rim : '#ecd9ae'); else { box(-0.42, -0.42, 0, 0.42, 0.42, 0.02, '#7f9a4f', '#9dbd68'); const w = 0.33; E.g.setLineDash([S * 0.09, S * 0.09]); E.line([q(-w, w, 0.025), q(w, w, 0.025), q(w, -w, 0.025), q(-w, -w, 0.025), q(-w, w, 0.025)], '#6f8c42', Math.max(1, S * 0.03)); E.g.setLineDash([]); } // 空地是草地，不和路格混
    if (!lv) return;
    const k = c.grow, B = E.frame(px, py, 0.07 + (k < 1 ? (1 - k) * 0.7 : 0), E.face, Math.max(0.02, k)), glow = night > 0.35, win = glow ? '#ffd873' : '#37607a', q2 = B.q;
    const pane = (u0, z0, u1, z1, v) => { B.front(u0 - 0.02, z0 - 0.02, u1 + 0.02, z1 + 0.02, v, '#fff3da', 0.96); B.front(u0, z0, u1, z1, v + 0.002, win, 1); E.line([q2((u0 + u1) / 2, v + 0.002, z0), q2((u0 + u1) / 2, v + 0.002, z1)], '#fff3da', S * 0.014); };
    const paneS = (v0, z0, v1, z1, u) => { B.side(v0 - 0.02, z0 - 0.02, v1 + 0.02, z1 + 0.02, u, '#fff3da', 0.86); B.side(v0, z0, v1, z1, u + 0.002, win, glow ? 1 : 0.9); };
    const hang = (u, v, z, r) => { const p = q2(u, v, z); E.line([[p[0], p[1] - S * r * 2.4], p], '#5b2a18', S * 0.012); E.lantern(p, S * r, null, glow); };
    if (lv === 1) {
      B.saddle(-0.43, 0.07, -0.32, 0.28, 0.42, 0.34, '#fdf6e6', '#4a4048');
      B.front(-0.36, 0, 0.36, 0.46, 0.25, '#fdf6e6'); B.front(-0.36, 0, 0.36, 0.07, 0.252, '#9c9086');
      B.front(-0.1, 0, 0.1, 0.32, 0.254, '#8f6252', 1); E.line([q2(0, 0.256, 0), q2(0, 0.256, 0.32)], '#7a3a2e', S * 0.014);
      pane(-0.3, 0.14, -0.17, 0.3, 0.252); pane(0.17, 0.14, 0.3, 0.3, 0.252);
      B.gable(-0.37, -0.32, 0.37, 0.33, 0.44, 0.26, roof); B.saddle(0.36, 0.07, -0.32, 0.28, 0.42, 0.34, '#fdf6e6', '#4a4048');
      hang(-0.135, 0.33, 0.33, 0.045); hang(0.135, 0.33, 0.33, 0.045);
    } else if (lv === 2) {
      B.saddle(-0.44, 0.07, -0.34, 0.28, 0.86, 0.34, '#fdf6e6', '#4a4048');
      B.front(-0.37, 0, 0.37, 0.92, 0.25, '#bf7c43');
      for (let i = -3; i <= 3; i++) E.line([q2(i * 0.105, 0.252, 0), q2(i * 0.105, 0.252, 0.42)], '#8a5128', S * 0.016);
      B.front(-0.1, 0, 0.1, 0.36, 0.254, '#8a5140', 1); if (glow) { B.front(-0.33, 0.1, -0.14, 0.32, 0.254, '#ffd873', 1); B.front(0.14, 0.1, 0.33, 0.32, 0.254, '#ffd873', 1); }
      E.poly([q2(-0.42, 0.25, 0.54), q2(0.42, 0.25, 0.54), q2(0.42, 0.42, 0.43), q2(-0.42, 0.42, 0.43)], E.shade(roof, B.FV + 0.08)); E.line([q2(-0.42, 0.42, 0.43), q2(0.42, 0.42, 0.43)], '#4a4048', S * 0.03);
      pane(-0.31, 0.62, -0.15, 0.82, 0.252); pane(-0.08, 0.62, 0.08, 0.82, 0.252); pane(0.15, 0.62, 0.31, 0.82, 0.252);
      B.gable(-0.38, -0.34, 0.38, 0.34, 0.9, 0.26, roof); B.saddle(0.37, 0.07, -0.34, 0.28, 0.86, 0.34, '#fdf6e6', '#4a4048');
      hang(-0.3, 0.4, 0.33, 0.05); hang(0.3, 0.4, 0.33, 0.05); hang(0, 0.4, 0.35, 0.04);
    } else if (lv === 3) {
      B.box(-0.38, -0.36, 0, 0.38, 0.28, 1.24, '#c07a62', pl ? pl.bg : '#e9d3b0');
      [0, 0.42, 0.82, 1.18].forEach((z) => { B.front(-0.39, z, 0.39, z + 0.055, 0.29, '#fff3da'); B.side(-0.36, z, 0.29, z + 0.055, 0.39, '#fff3da'); });
      [0.12, 0.53, 0.92].forEach((z, r) => { [-0.25, 0, 0.25].forEach((u) => { if (!r && !u) return; pane(u - 0.06, z, u + 0.06, z + 0.2, 0.284); }); [-0.2, 0.06].forEach((v) => paneS(v - 0.06, z, v + 0.06, z + 0.2, 0.384)); });
      B.front(-0.08, 0, 0.08, 0.32, 0.286, '#23525a', 1);
      B.box(-0.2, 0.28, 0.44, 0.2, 0.4, 0.47, '#fff3da'); E.line([q2(-0.2, 0.4, 0.58), q2(0.2, 0.4, 0.58)], '#3b2b2b', S * 0.02); for (let i = 0; i < 6; i++) E.line([q2(-0.2 + i * 0.08, 0.4, 0.47), q2(-0.2 + i * 0.08, 0.4, 0.58)], '#3b2b2b', S * 0.012);
      const o = c.swap ? [px - 0.04, py] : [px, py - 0.04]; E.drum(o[0], o[1], 0.07 + 1.24 * k, 0.17, 0.2 * k, '#fff3da'); E.drum(o[0], o[1], 0.07 + 1.44 * k, 0.2, 0.18 * k, pl ? pl.bg : '#2f8a83', 0.03);
    } else {
      B.box(-0.44, -0.44, 0, 0.44, 0.4, 0.1, '#d8c3a0', '#efe0bf');
      [[0.36, 0.1, 0.4], [0.28, 0.72, 0.3], [0.2, 1.24, 0.26]].forEach(([r, z, h], n) => {
        B.box(-r, -r, z, r, r, z + h, '#fff3da');
        [-1, -0.34, 0.34, 1].forEach((a) => { B.front(a * (r - 0.02) - 0.02, z, a * (r - 0.02) + 0.02, z + h, r + 0.002, '#c5302a', 0.95); B.side(a * (r - 0.02) - 0.02, z, a * (r - 0.02) + 0.02, z + h, r + 0.002, '#c5302a', 0.82); });
        B.front(-r * 0.24, z + 0.02, r * 0.24, z + h * 0.8, r + 0.004, win, 1); B.side(-r * 0.24, z + 0.02, r * 0.24, z + h * 0.8, r + 0.004, win, glow ? 1 : 0.9);
        const e = r + 0.12, y = z + h; B.hip(-e, -e, y - 0.03, e, e, y + 0.19, e - r * 0.72, pl ? pl.bg : '#17908b');
        E.line([q2(-e, e, y), q2(e, e, y - 0.0), q2(e, -e, y)], '#f4c95a', S * 0.03);
        [[-e, e], [e, e], [e, -e]].forEach(([u, v]) => { const a = q2(u, v, y); E.line([a, [a[0] + (a[0] > q2(0, 0, y)[0] + 2 ? 1 : a[0] < q2(0, 0, y)[0] - 2 ? -1 : 0) * S * 0.05, a[1] - S * 0.09]], '#f4c95a', S * 0.03); if (n < 2) hang(u * 0.96, v * 0.96, y - 0.16, 0.042); });
      });
      const o = c.swap ? [px, py] : [px, py]; E.drum(o[0], o[1], 0.07 + 1.68 * k, 0.05, 0.16 * k, '#f4c95a', 0.02);
      const p = q2(0, 0, 2.05), r = S * (0.16 + Math.sin(E.t * 3) * 0.02); E.g.fillStyle = '#ffe58a'; E.g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * E.TAU - Math.PI / 2, w = i % 2 ? r * 0.42 : r; E.g.lineTo(p[0] + Math.cos(a) * w, p[1] + Math.sin(a) * w); } E.g.fill();
    }
  }
  vehicle(E, c, b, f) {
    const S = E.S;
    if (c.name.includes('机场')) { const Q = E.frame(b[0], b[1], 0.5 + f, E.face, 1); E.shadow(b[0], b[1], 0.16, 0.18, 0.17); Q.box(-0.05, -0.32, 0.05, 0.05, 0.3, 0.08, '#d8402f'); Q.box(-0.36, -0.06, 0, 0.36, 0.07, 0.15, '#fff'); Q.box(-0.36, -0.03, 0.15, -0.25, 0.04, 0.34, '#d8402f'); Q.box(0.2, -0.05, 0.09, 0.3, 0.075, 0.15, '#37607a'); return; }
    if (c.name.includes('站')) { const Q = E.frame(b[0], b[1], 0.17, E.face, 1); Q.box(-0.4, -0.14, 0.05, 0.4, 0.12, 0.36, '#fff', '#eaf4f8'); Q.front(-0.4, 0.08, 0.4, 0.14, 0.122, '#e2483d', 1); Q.side(-0.14, 0.08, 0.12, 0.14, 0.402, '#e2483d', 0.9); for (let i = 0; i < 5; i++) Q.front(-0.35 + i * 0.145, 0.19, -0.25 + i * 0.145, 0.3, 0.123, '#37607a', 1); Q.side(-0.1, 0.19, 0.08, 0.31, 0.403, '#37607a', 0.95); return; }
    this.boat(E, b[0], b[1], 0.2 + f * 0.4, E.face, '#d8402f');
  }
  boat(E, x, y, z, swap, c) {
    const Q = E.frame(x, y, z, swap, 1), q = Q.q;
    E.poly([q(-0.34, 0.1, 0.16), q(0.36, 0.1, 0.18), q(0.24, 0.07, 0), q(-0.24, 0.07, 0)], E.shade(c, Q.FV)); E.poly([q(0.36, 0.1, 0.18), q(0.36, -0.1, 0.18), q(0.24, -0.07, 0), q(0.24, 0.07, 0)], E.shade(c, Q.FU));
    E.poly([q(-0.34, 0.1, 0.16), q(0.36, 0.1, 0.18), q(0.36, -0.1, 0.18), q(-0.34, -0.1, 0.16)], '#e9c48f');
    const n = 7, a = [], b = []; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI, v = Math.cos(t) * 0.1, h = 0.17 + Math.sin(t) * 0.17; a.push(q(-0.16, v, h)); b.push(q(0.14, v, h)); }
    for (let i = 0; i < n; i++) E.poly([a[i], b[i], b[i + 1], a[i + 1]], E.shade('#5a4a42', 0.75 + (i / n) * 0.35)); E.poly(b, '#2c2226');
  }
  hero(E, p, x, y, z, sq) {
    const g = E.g, k = E.S * 0.98, on = p.on; E.shadow(x, y, 0.24, 0.28, 0.175); E.drum(x, y, z, 0.25, 0.07, p.bg); { const b = E.P(x, y, z + 0.07); E.oval(b, k * 0.29, k * 0.29 * E.el, p.rim); E.oval(b, k * 0.25, k * 0.25 * E.el, p.bg); }
    const b = E.P(x, y, z + 0.08), bob = Math.sin(E.t * 3.4 + p.i * 1.7) * 0.012; g.save(); g.translate(b[0], b[1]); g.scale(1 + sq * 0.5, 1 - sq + bob);
    const o = (x_, y_, rx, ry, c, r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x_ * k, y_ * k, rx * k, ry * k, r || 0, 0, E.TAU); g.fill(); }, skin = '#ffd9b5', dark = '#3a2430';
    const wave = on ? Math.sin(E.t * 7) * 0.25 : 0; o(-0.2, -0.27, 0.055, 0.12, p.wear, 0.5 + wave); o(0.2, -0.27, 0.055, 0.12, p.wear, -0.5 - wave); o(-0.25 - wave * 0.06, -0.19 - Math.abs(wave) * 0.2, 0.045, 0.045, skin); o(0.25 + wave * 0.06, -0.19 - Math.abs(wave) * 0.2, 0.045, 0.045, skin);
    g.fillStyle = p.wear; g.beginPath(); g.moveTo(-0.14 * k, -0.42 * k); g.quadraticCurveTo(-0.21 * k, -0.2 * k, -0.2 * k, -0.02 * k); g.quadraticCurveTo(0, 0.07 * k, 0.2 * k, -0.02 * k); g.quadraticCurveTo(0.21 * k, -0.2 * k, 0.14 * k, -0.42 * k); g.closePath(); g.fill();
    g.fillStyle = p.trim; g.fillRect(-0.028 * k, -0.42 * k, 0.056 * k, 0.42 * k); o(0, -0.4, 0.1, 0.045, p.trim);
    if (p.i === 0) { o(0, -0.66, 0.255, 0.25, dark); o(-0.18, -0.9, 0.095, 0.09, dark); o(0.18, -0.9, 0.095, 0.09, dark); }
    if (p.i === 2) { o(0, -0.68, 0.25, 0.23, '#6b3d1f'); } if (p.i === 1 || p.i === 3) o(0, -0.62, 0.235, 0.2, p.i === 1 ? '#8c8791' : dark);
    o(0, -0.61, 0.215, 0.2, skin); o(-0.215, -0.6, 0.035, 0.045, skin); o(0.215, -0.6, 0.035, 0.045, skin);
    const shut = (E.t * 0.6 + p.i * 0.37) % 1 > 0.96; [-0.085, 0.085].forEach((u) => { o(u, -0.605, 0.03, shut ? 0.006 : 0.042, dark); if (!shut) o(u + 0.01, -0.622, 0.011, 0.014, '#fff'); o(u * 1.62, -0.535, 0.035, 0.02, '#ff9f8f'); });
    g.strokeStyle = '#b0483a'; g.lineWidth = k * 0.02; g.lineCap = 'round'; g.beginPath(); g.arc(0, -0.555 * k, 0.045 * k, 0.25, Math.PI - 0.25); g.stroke();
    if (p.i === 0) { g.fillStyle = dark; g.beginPath(); g.ellipse(0, -0.735 * k, 0.2 * k, 0.085 * k, 0, Math.PI, E.TAU); g.fill(); [0, 1, 2, 3, 4].forEach((a) => o(0.17 + Math.cos(a * 1.257) * 0.036, -0.79 + Math.sin(a * 1.257) * 0.036, 0.026, 0.026, '#fff')); o(0.17, -0.79, 0.018, 0.018, '#f4c95a'); }
    if (p.i === 1) { g.strokeStyle = dark; g.lineWidth = k * 0.016; [-0.085, 0.085].forEach((u) => { g.beginPath(); g.ellipse(u * k, -0.605 * k, 0.062 * k, 0.058 * k, 0, 0, E.TAU); g.stroke(); }); o(-0.05, -0.525, 0.055, 0.02, '#8c8791', 0.25); o(0.05, -0.525, 0.055, 0.02, '#8c8791', -0.25); o(0, -0.77, 0.23, 0.075, '#3a4a78'); o(0, -0.815, 0.18, 0.08, '#4b609a'); o(0.05, -0.735, 0.2, 0.03, '#2b385f'); }
    if (p.i === 2) { g.strokeStyle = '#2b2b38'; g.lineWidth = k * 0.045; g.beginPath(); g.arc(0, -0.63 * k, 0.235 * k, Math.PI * 1.06, Math.PI * 1.94); g.stroke(); o(-0.225, -0.6, 0.055, 0.08, '#e2483d'); o(0.225, -0.6, 0.055, 0.08, '#e2483d'); g.fillStyle = '#6b3d1f'; g.beginPath(); g.moveTo(-0.19 * k, -0.68 * k); g.quadraticCurveTo(-0.05 * k, -0.88 * k, 0.19 * k, -0.7 * k); g.quadraticCurveTo(0.05 * k, -0.72 * k, -0.02 * k, -0.68 * k); g.quadraticCurveTo(-0.1 * k, -0.73 * k, -0.19 * k, -0.68 * k); g.fill(); }
    if (p.i === 3) { o(0, -0.73, 0.33, 0.085, '#e8c987'); g.fillStyle = '#f3dba3'; g.beginPath(); g.moveTo(-0.19 * k, -0.74 * k); g.quadraticCurveTo(0, -1.08 * k, 0.19 * k, -0.74 * k); g.closePath(); g.fill(); g.fillStyle = '#d8402f'; g.fillRect(-0.175 * k, -0.79 * k, 0.35 * k, 0.045 * k); }
    g.restore();
  }
  cart(E, x, y) { const F = E.frame(x, y, 0.17, E.face, 1), S = E.S; F.box(-0.3, -0.12, 0.1, 0.3, 0.16, 0.36, '#b8733a', '#e9c48f'); [-0.28, 0.24].forEach((u) => F.box(u, -0.1, 0.36, u + 0.04, -0.06, 0.8, '#8a5128')); F.hip(-0.4, -0.24, 0.76, 0.4, 0.24, 0.94, 0.16, '#e2382d'); const p = F.q(0, 0.02, 0.4); E.oval(p, S * 0.15, S * 0.08, '#fffdf4'); [-0.06, 0.03, 0.08].forEach((u, i) => E.oval([p[0] + u * S, p[1] - S * (0.03 + (i % 2) * 0.02)], S * 0.045, S * 0.04, '#fff')); }
  // 串炮挂在头顶，数字是还剩几步
  crackle(E, p) {
    const g = E.g, n = this.fire.n, S = Math.max(36, E.S), q = E.P(p.x + p.off[0], p.y + p.off[1], 2.2 + p.z), w = S * 0.98, h = S * 0.42, x = q[0] + (n <= 4 ? Math.sin(E.t * 16) * 1.6 : 0), y = q[1], end = [x + w / 2 + S * 0.24, y - S * 0.2];
    g.strokeStyle = '#5a4632'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w / 2, y); g.quadraticCurveTo(x + w / 2 + S * 0.2, y + S * 0.04, end[0], end[1]); g.stroke(); for (let i = 0; i < 5; i++) { const a = E.t * 9 + i * 1.3, d = S * 0.07 + ((E.t * 40 + i * 7) % 7); E.oval([end[0] + Math.cos(a) * d, end[1] + Math.sin(a) * d], 1.7, 1.7, i % 2 ? '#ffd257' : '#ff8a3c'); }
    g.fillStyle = '#fff6e2'; g.beginPath(); g.roundRect(x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, 6); g.fill(); g.fillStyle = '#c5241a'; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 4); g.fill(); g.fillStyle = '#f2c14e'; g.fillRect(x - w / 2 + 3, y - h / 2, 3, h); g.fillRect(x + w / 2 - 6, y - h / 2, 3, h); g.fillStyle = '#fff'; g.font = '900 ' + h * 0.66 + "px 'Noto Sans SC',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n + ' 步', x, y + 0.5);
  }
  // 选落点时立在格子上的号码牌；大屏上直接写后果
  pinAt(E, n) {
    const c = this.C[n.tile], S = E.S, g = E.g, far = S < E.base * 0.82, held = this.P4.some((q) => q.pos === n.tile), p = E.P(c.x, c.y, held ? (this.auto || this.city3d ? 1.95 : 2.4) : 0.18), big = this.auto && n.t, r = big ? Math.max(17, S * 0.36) : Math.max(far && !this.city3d ? 11.5 : 14, S * 0.36), t = big ? n.k + ' 步，' + n.t : String(n.k), font = '900 ' + r * (big ? 0.95 : t.length > 1 ? 1.05 : 1.25) + "px 'Noto Sans SC',sans-serif"; g.font = font; let w = big ? g.measureText(t).width / 2 + r * 0.7 : r, x = p[0], y = p[1] - (held ? r + 8 : Math.max(this.auto || this.city3d ? 30 : far ? 22 : 30, S * 0.95)); const label = far && !big && c.name && this.city3d ? this.nameOf(c) : ''; g.font = "700 12.5px 'Noto Sans SC',sans-serif"; const lw = label ? g.measureText(label).width + 12 : 0, side = x + w + lw > E.W - 8 ? -1 : 1;
    // 大屏上不压小地图；牌子互相让开，碰到已经立好的就往上挪
    const [mx, my, mw, mh] = this.mapAt; if (big && x + w > mx - 10 && y - r < my + mh + 10) x = mx - 12 - w; if (big && x - w < 476 && y - r < 300) x = 478 + w; for (let i = 0; i < 8; i++) { const hit = this.boxes.find((b) => Math.abs(b[0] - x - (side * lw) / 2) < b[2] + w + lw / 2 + 6 && Math.abs(b[1] - y) < b[3] + r + 5); if (!hit) break; y = hit[1] - hit[3] - r - 6; } this.boxes.push([x + (side * lw) / 2, y, w + lw / 2, r]); return { n, p, side, held, x, y: y + Math.sin(E.t * 4 + n.i) * S * 0.04, w, r, t, font, label, lw };
  }
  pin(E, o, step) {
    const { n, p, x, y, w, r } = o, S = E.S, g = E.g, col = n.tone === 'bad' ? '#c5302a' : n.tone === 'good' ? '#17784a' : '#3b1705'; if (!step) { if (!o.held) E.oval(p, S * 0.3, S * 0.3 * E.el, 'rgba(59,23,5,.35)'); E.line([p, [x, y]], '#fff', S * 0.11); E.line([p, [x, y]], col, S * 0.05); return; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.label) { g.fillStyle = 'rgba(250,244,229,.95)'; g.beginPath(); g.roundRect(o.side > 0 ? x : x - w - o.lw - 2, y - 11, w + o.lw + 2, 22, 11); g.fill(); g.fillStyle = '#3b2a1e'; g.font = "700 12.5px 'Noto Sans SC',sans-serif"; g.fillText(o.label, x + o.side * (w + o.lw / 2 - 1), y + 0.5); }
    g.fillStyle = this.pre === n.i ? '#ffd257' : '#fff'; const b = this.pre === n.i ? 5 : 2.5; g.beginPath(); g.roundRect(x - w - b, y - r - b, w * 2 + b * 2, r * 2 + b * 2, r + b); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(x - w, y - r, w * 2, r * 2, r); g.fill(); g.fillStyle = '#fff'; g.font = o.font; g.fillText(o.t, x, y + 0.5);
  }
  // 龙舟赛：一人一条水道横着划，画面盖住棋盘
  paintRace(E) {
    const R = this.race, g = E.g, W = E.W, H = E.H, k = R.in; if (k <= 0) return; g.save(); g.globalAlpha = Math.min(1, k * 1.3); const top = H * (H > W ? 0.2 : 0.24), low = H * (H > W ? 0.66 : 0.94), s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#3a2a6b'); s.addColorStop(1, '#f08a5c'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 15; i++) { const w = W / 13, x = i * w - w * 0.6, h = top * (0.42 + ((i * 37) % 30) / 90); g.fillStyle = i % 3 ? '#fdf6e6' : '#d9694c'; g.fillRect(x, top - h, w * 0.92, h); g.fillStyle = '#4a4048'; g.beginPath(); g.moveTo(x - 3, top - h); g.quadraticCurveTo(x + w * 0.46, top - h - w * 0.5, x + w * 0.92 + 3, top - h); g.fill(); g.fillStyle = '#ffd873'; [0.2, 0.58].forEach((u) => g.fillRect(x + w * u, top - h * 0.62, w * 0.16, h * 0.26)); E.lantern([x + w * 0.95, top - h * 0.75], w * 0.08, null, true); }
    const wt = g.createLinearGradient(0, top, 0, H); wt.addColorStop(0, '#2fa8b8'); wt.addColorStop(1, '#12606e'); g.fillStyle = wt; g.fillRect(0, top, W, H - top); g.fillStyle = '#e8cf96'; g.fillRect(0, top - 3, W, 7); const lane = (low - top) / this.P4.length, bk = Math.min(lane * 0.95, (low - top) * 0.34, W * (H > W ? 0.25 : 0.14)), x0 = W * 0.03 + bk * 0.3, fx = W * 0.95 - 16, x1 = fx - bk * 1.24; for (let r = 0; r < 2; r++) for (let i = 0; i < 24; i++) { g.fillStyle = (i + r) % 2 ? '#fff' : '#c5302a'; g.fillRect(fx + r * 8, top + (i * (low - top)) / 24, 8, (low - top) / 24 + 1); }
    for (let i = 0; i < 26; i++) { const x = (((i * 137 - E.t * 70) % (W + 80)) + W + 80) % (W + 80) - 40, y = top + 10 + ((i * 53) % Math.max(1, H - top - 14)); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y); g.stroke(); }
    for (let n = 0; n < this.P4.length; n++) {
      const p = this.P4[n]; R.see[n] += (R.pos[n] - R.see[n]) * 0.16; const x = x0 + (x1 - x0) * R.see[n], y = top + lane * (n + 0.66) + Math.sin(E.t * 3 + n) * 2, b = Math.max(0, 1 - (E.t - R.beat[n]) * 5), u = bk; if (n === this.me) R.at = [x + u * 0.45, y + u * 0.2]; g.save(); g.translate(x, y);
      E.oval([u * 0.5, u * 0.27], u * 0.7, u * 0.09, 'rgba(8,50,70,.35)'); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(u * 0.5, u * 0.16, u * 0.72, u * 0.07, 0, 0, E.TAU); g.fill(); if (R.go || b > 0) for (let i = 0; i < 4; i++) { const a = (E.t * 1.6 + i / 4) % 1; g.globalAlpha = (1 - a) * 0.6 * Math.min(1, k); E.line([[-u * (0.1 + a * 0.55), u * (0.12 + a * 0.12)], [-u * (0.3 + a * 0.6), u * (0.14 + a * 0.16)]], '#fff', u * 0.035); E.line([[-u * (0.1 + a * 0.55), u * 0.04 - u * a * 0.06], [-u * (0.3 + a * 0.6), u * 0.03 - u * a * 0.09]], '#fff', u * 0.025); } g.globalAlpha = Math.min(1, k * 1.3); g.fillStyle = p.bg; g.beginPath(); g.moveTo(-u * 0.12, -u * 0.12); g.quadraticCurveTo(u * 0.5, u * 0.3, u * 1.06, -u * 0.1); g.lineTo(u * 1, 0.02 * u); g.quadraticCurveTo(u * 0.5, u * 0.36, -u * 0.02, u * 0.04); g.closePath(); g.fill(); g.fillStyle = p.rim; g.beginPath(); g.moveTo(-u * 0.1, -u * 0.1); g.quadraticCurveTo(u * 0.5, u * 0.18, u * 1.04, -u * 0.09); g.quadraticCurveTo(u * 0.5, u * 0.26, -u * 0.1, -u * 0.1); g.fill();
      g.strokeStyle = p.bg; g.lineWidth = u * 0.09; g.lineCap = 'round'; g.beginPath(); g.moveTo(-u * 0.08, -u * 0.08); g.quadraticCurveTo(-u * 0.24, -u * 0.16, -u * 0.2, -u * 0.36); g.stroke(); g.beginPath(); g.moveTo(u * 1.02, -u * 0.06); g.quadraticCurveTo(u * 1.14, -u * 0.14, u * 1.12, -u * 0.3); g.stroke(); E.oval([u * 1.17, -u * 0.35], u * 0.12, u * 0.085, p.bg, 0.15); E.oval([u * 1.14, -u * 0.38], u * 0.026, u * 0.026, '#fff'); E.line([[u * 1.08, -u * 0.42], [u * 1, -u * 0.52]], '#f7c842', u * 0.035); g.fillStyle = '#f7c842'; g.beginPath(); g.arc(u * 1.1, -u * 0.22, u * 0.06, 0, 7); g.fill();
      for (let i = 0; i < 4; i++) { const hx = u * (0.16 + i * 0.18), lean = b * u * 0.05; E.oval([hx + lean, -u * 0.05], u * 0.07, u * 0.1, p.wear); E.oval([hx + lean * 1.5, -u * 0.2], u * 0.062, u * 0.062, '#ffd9b5'); g.fillStyle = p.bg; g.fillRect(hx + lean * 1.5 - u * 0.062, -u * 0.255, u * 0.124, u * 0.03); E.line([[hx + lean, -u * 0.06], [hx - u * (0.02 - b * 0.14), u * 0.24]], '#6b3d1f', u * 0.028); }
      E.oval([u * 0.93, -u * 0.12], u * 0.06, u * 0.075 + b * 2, '#c5302a'); const head = this.auto || this.city3d ? null : this.mug(p); if (head) { const r = u * 0.2, hy = -u * 0.42 - b * u * 0.06, hx = u * 0.43; E.oval([hx, -u * 0.13], u * 0.13, u * 0.16, p.wear); E.line([[hx + u * 0.08, -u * 0.2], [u * 0.86, -u * (0.2 + b * 0.12)]], p.wear, u * 0.05); E.oval([hx, hy], r * 1.13, r * 1.13, '#3a2430'); g.drawImage(head, hx - r, hy - r, r * 2, r * 2); if (n === this.me) { const t = hy - r * 1.75 + Math.sin(E.t * 5) * 2; E.poly([[hx - u * 0.09, t], [hx + u * 0.09, t], [hx, t + u * 0.12]], '#ffd84a'); } } else { g.fillStyle = '#fff'; g.font = '900 ' + Math.max(13, u * 0.2) + "px 'Noto Sans SC',sans-serif"; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(p.name, -u * 0.05, -u * 0.44); } g.restore();
    }
    if (R.cd && (this.auto || this.city3d)) { const z = Math.min(W, H) * 0.2; g.font = '400 ' + z + "px 'WDXL Lubrifont SC','Noto Sans SC',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = z * 0.16; g.strokeStyle = '#c5241a'; g.strokeText(R.cd, W / 2, (top + low) / 2); g.fillStyle = '#fff'; g.fillText(R.cd, W / 2, (top + low) / 2); } g.restore();
  }
