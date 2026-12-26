  // 立体小引擎，只用 2D 画布。机位用 E.view(朝向, 俯角) 定一次，之后不再自己动
  iso(cv) {
    let g = cv.getContext('2d'); const TAU = Math.PI * 2;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const E = { g, cv, W: 0, H: 0, t: 0, S: 40, fix: { s: 40, cx: 0, cy: 0, bx: 0, by: 0 }, items: [], bits: [], tw: [], dead: false, draw: null, still: () => still.matches };
    let ox = 0, oy = 0, S = 40, dpr = 1, last = 0, raf = 0, seen = true, ax = 1, bx = -1, ay = 0.5, by = 0.5, zk = 1.2, el = 0.5;
    const memo = new Map();
    const shade = (c, f) => {
      const k = c + f; let v = memo.get(k);
      if (!v) {
        const h = c.slice(1), n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16), m = (q, b) => Math.round(f <= 1 ? q * f + b * (1 - f) * 0.45 : q + (255 - q) * (f - 1));
        v = 'rgb(' + m(n >> 16, 70) + ',' + m((n >> 8) & 255, 30) + ',' + m(n & 255, 110) + ')'; memo.set(k, v);
      }
      return v;
    };
    // 布景调色：E.tone 开着时，画出来的颜色更浓、明暗差更大。和贴片无关，动的静的一致
    const tones = new Map(), ink = (c) => {
      if (!E.tone || typeof c !== 'string') return c; let v = tones.get(c); if (v) return v;
      let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c), q, a = 1; if (m) { const n = parseInt(m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1], 16); q = [n >> 16, (n >> 8) & 255, n & 255]; } else if ((m = /^rgba?\(([^)]+)\)$/.exec(c))) { const l = m[1].split(',').map(Number); q = l.slice(0, 3); a = l[3] == null ? 1 : l[3]; }
      if (q && a === 1) { const y = q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11, t = y / 255, up = (t + (t * t * (3 - 2 * t) - t) * 0.75) * 0.97 * 255, r = up / (y || 1); v = 'rgb(' + q.map((p) => Math.max(0, Math.min(255, Math.round(up + (p * r - up) * 1.42)))).join(',') + ')'; } else v = c;
      tones.set(c, v); return v;
    };
    // 朝向 45 度、俯角 30 度就是等距；朝向 0 是坐在桌边正对棋盘
    E.view = (yaw, elev) => {
      const k = Math.SQRT2, a = (yaw * Math.PI) / 180, e = (elev * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); el = Math.sin(e);
      ax = c * k; bx = -s * k; ay = s * el * k; by = c * el * k; zk = Math.cos(e) * k; E.el = el; E.eye = [s * Math.cos(e), c * Math.cos(e), el]; E.depth = (x, y) => (x * s + y * c) * k;
    };
    E.view(45, 30);
    const P = (x, y, z) => [(x * ax + y * bx) * S + ox, (x * ay + y * by) * S - (z || 0) * S * zk + oy];
    const poly = (pts, c) => { c = ink(c);
      g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 0.7; g.beginPath();
      for (let i = 0; i < pts.length; i++) i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]);
      g.closePath(); g.fill(); g.stroke();
    };
    const line = (pts, c, w) => { g.strokeStyle = ink(c); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); };
    const oval = (p, rx, ry, c, r) => { g.fillStyle = ink(c); g.beginPath(); g.ellipse(p[0], p[1], Math.max(0.1, rx), Math.max(0.1, ry), r || 0, 0, TAU); g.fill(); };
    // 圆柱：棋子底座、塔身、灯笼都用它
    const drum = (x, y, z, r, h, c, r2) => {
      const a = P(x, y, z), b = P(x, y, z + h), q = r2 == null ? r : r2, k = S * 1.414;
      const gr = g.createLinearGradient(a[0] - r * k, 0, a[0] + r * k, 0);
      gr.addColorStop(0, ink(shade(c, 0.94))); gr.addColorStop(0.45, ink(shade(c, 0.84))); gr.addColorStop(1, ink(shade(c, 0.6)));
      g.fillStyle = gr; g.beginPath(); g.ellipse(a[0], a[1], r * k, r * k * el, 0, 0, Math.PI); g.lineTo(b[0] - q * k, b[1]); g.ellipse(b[0], b[1], q * k, q * k * el, 0, Math.PI, 0, true); g.closePath(); g.fill();
      oval(b, q * k, q * k * el, c);
    };
    const shadow = (x, y, r, a, z) => oval(P(x, y, z || 0), r * S * 1.414, r * S * 1.414 * el, 'rgba(60,20,50,' + (a == null ? 0.22 : a) + ')');
    const label = (x, y, z, txt, size, c, swap, w) => {
      const p = P(x, y, z), k = S / 100;
      g.save(); swap ? g.transform(-bx * k, -by * k, ax * k, ay * k, p[0], p[1]) : g.transform(ax * k, ay * k, bx * k, by * k, p[0], p[1]);
      g.fillStyle = c; g.font = (w || 700) + ' ' + size * 100 + "px 'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 0); g.restore();
    };
    // 朝街建筑的局部坐标：u 沿街，v 朝街，z 向上。swap 时朝右下
    const frame = (cx, cy, z0, swap, kz) => {
      const K = kz == null ? 1 : kz;
      const q = (u, v, z) => (swap ? P(cx + v, cy + u, z0 + z * K) : P(cx + u, cy + v, z0 + z * K));
      const FV = swap ? 0.7 : 0.88, FU = swap ? 0.88 : 0.7;
      const F = { q, FV, FU, swap };
      F.front = (u0, z0_, u1, z1, v, c, f) => poly([q(u0, v, z0_), q(u1, v, z0_), q(u1, v, z1), q(u0, v, z1)], shade(c, f || FV));
      F.side = (v0, z0_, v1, z1, u, c, f) => poly([q(u, v0, z0_), q(u, v1, z0_), q(u, v1, z1), q(u, v0, z1)], shade(c, f || FU));
      F.top = (u0, v0, u1, v1, z, c, f) => poly([q(u0, v0, z), q(u1, v0, z), q(u1, v1, z), q(u0, v1, z)], shade(c, f || 1));
      F.box = (u0, v0, z0_, u1, v1, z1, c, t) => { F.front(u0, z0_, u1, z1, v1, c); F.side(v0, z0_, v1, z1, u1, c); F.top(u0, v0, u1, v1, z1, t || c); };
      // 收分的四坡顶，用在楼阁上
      F.hip = (u0, v0, z0_, u1, v1, z1, n, c) => {
        const a = [q(u0, v1, z0_), q(u1, v1, z0_), q(u1 - n, v1 - n, z1), q(u0 + n, v1 - n, z1)], b = [q(u1, v1, z0_), q(u1, v0, z0_), q(u1 - n, v0 + n, z1), q(u1 - n, v1 - n, z1)];
        poly(a, shade(c, FV + 0.06)); poly(b, shade(c, FU + 0.04)); F.top(u0 + n, v0 + n, u1 - n, v1 - n, z1, c);
        const m = 6, lw = Math.max(0.5, S * 0.014);
        for (let i = 1; i < m; i++) { const mix = (s, e) => [s[0] + ((e[0] - s[0]) * i) / m, s[1] + ((e[1] - s[1]) * i) / m]; line([mix(a[0], a[1]), mix(a[3], a[2])], shade(c, FV - 0.12), lw); line([mix(b[0], b[1]), mix(b[3], b[2])], shade(c, FU - 0.1), lw); }
      };
      // 两坡瓦顶，屋脊沿街
      F.gable = (u0, v0, u1, v1, h, r, c) => {
        const m = (v0 + v1) / 2, a = [q(u0, v1, h), q(u1, v1, h), q(u1, m, h + r), q(u0, m, h + r)];
        poly([q(u0, v0, h), q(u1, v0, h), q(u1, m, h + r), q(u0, m, h + r)], shade(c, 1.12)); poly(a, shade(c, FV + 0.08));
        const n = Math.round((u1 - u0) * 12), lw = Math.max(0.5, S * 0.014);
        for (let i = 1; i < n; i++) { const u = u0 + ((u1 - u0) * i) / n; line([q(u, v1, h), q(u, m, h + r)], shade(c, FV - 0.1), lw); }
        line([q(u0, m, h + r), q(u1, m, h + r)], shade(c, 0.6), S * 0.05);
      };
      // 福州马鞍墙：两端山墙高出屋面，墙头带黑瓦压顶
      F.saddle = (u, th, v0, v1, h, r, c, cap) => {
        const n = 18, top = [];
        for (let i = 0; i <= n; i++) {
          const v = i / n, t = Math.abs(v - 0.5) * 2, k = Math.max(0, Math.min(1, (t - 0.28) / 0.58));
          top.push([v0 + (v1 - v0) * v, h + r * (1 - k * k * (3 - 2 * k)) + (t > 0.86 ? (t - 0.86) * 0.35 : 0)]);
        }
        for (let i = 0; i < n; i++) poly([q(u, top[i][0], top[i][1]), q(u + th, top[i][0], top[i][1]), q(u + th, top[i + 1][0], top[i + 1][1]), q(u, top[i + 1][0], top[i + 1][1])], cap);
        F.front(u, 0, u + th, top[n][1], v1, c);
        poly([q(u + th, v0, 0), ...top.map((p) => q(u + th, p[0], p[1])), q(u + th, v1, 0)], shade(c, FU));
        line(top.map((p) => q(u + th, p[0], p[1])), cap, S * 0.055);
        const mv = (v0 + v1) / 2, ring = (R) => Array.from({ length: 14 }, (_, i) => q(u + th, mv + Math.cos((i / 14) * TAU) * R, h * 0.98 + Math.sin((i / 14) * TAU) * R));
        poly(ring(0.085), shade(cap, FU + 0.1)); poly(ring(0.055), shade('#9fb7bd', FU + 0.1)); line([q(u + th, mv, h * 0.98 - 0.055), q(u + th, mv, h * 0.98 + 0.055)], cap, S * 0.014); line([q(u + th, mv - 0.055, h * 0.98), q(u + th, mv + 0.055, h * 0.98)], cap, S * 0.014);
        poly([q(u + th, v0, 0), q(u + th, v1, 0), q(u + th, v1, 0.09), q(u + th, v0, 0.09)], shade('#a89c90', FU));
      };
      return F;
    };
    const lantern = (p, r, c, on) => {
      if (on) { const h = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 5); h.addColorStop(0, 'rgba(255,190,90,.55)'); h.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = h; g.fillRect(p[0] - r * 5, p[1] - r * 5, r * 10, r * 10); }
      oval(p, r, r * 1.08, c || '#cf5f4a'); oval([p[0] - r * 0.3, p[1] - r * 0.25], r * 0.4, r * 0.55, 'rgba(255,220,150,.55)');
      g.fillStyle = '#f4c95a'; g.fillRect(p[0] - r * 0.45, p[1] - r * 1.25, r * 0.9, r * 0.3); g.fillRect(p[0] - r * 0.45, p[1] + r * 0.95, r * 0.9, r * 0.3);
    };
    // 榕树：一团团树冠，垂着气根
    const banyan = (x, y, z, k, seed) => {
      const p = P(x, y, z), s = S * k, sway = Math.sin(E.t * 1.1 + seed) * s * 0.03;
      shadow(x, y, 0.36 * k, 0.24, z);
      g.fillStyle = '#7a4a2c'; g.beginPath(); g.moveTo(p[0] - s * 0.13, p[1]); g.quadraticCurveTo(p[0] - s * 0.05, p[1] - s * 0.4, p[0] - s * 0.16, p[1] - s * 0.8); g.lineTo(p[0] + s * 0.18, p[1] - s * 0.8); g.quadraticCurveTo(p[0] + s * 0.05, p[1] - s * 0.4, p[0] + s * 0.15, p[1]); g.fill();
      for (let i = -2; i <= 2; i++) line([[p[0] + i * s * 0.17, p[1] - s * 0.7], [p[0] + i * s * 0.17 + sway, p[1] - s * (0.28 + (i & 1) * 0.12)]], '#8f6038', Math.max(0.6, s * 0.022));
      const B = [[-0.42, 0.78, 0.3], [0.42, 0.8, 0.3], [0, 0.74, 0.36], [-0.24, 1.08, 0.33], [0.26, 1.1, 0.32], [0, 1.3, 0.27]];
      B.forEach((b) => oval([p[0] + b[0] * s + sway, p[1] - b[1] * s + s * 0.05], b[2] * s, b[2] * s * 0.86, '#2f6d3c'));
      B.forEach((b) => oval([p[0] + (b[0] - 0.04) * s + sway * 1.4, p[1] - (b[1] + 0.05) * s], b[2] * s * 0.86, b[2] * s * 0.7, '#4d9449'));
      B.slice(3).forEach((b) => oval([p[0] + (b[0] - 0.1) * s + sway * 1.6, p[1] - (b[1] + 0.13) * s], b[2] * s * 0.45, b[2] * s * 0.32, '#86bd5b'));
    };
    const cloud = (px, py, k, a, c) => { g.globalAlpha = a; [[-0.9, 0, 0.5], [-0.35, -0.28, 0.66], [0.35, -0.2, 0.6], [0.95, 0.02, 0.46], [0, 0.12, 0.7]].forEach((b) => oval([px + b[0] * k, py + b[1] * k], b[2] * k, b[2] * k * 0.62, c || '#fff')); g.globalAlpha = 1; };
    // 骰子：真的在空中翻
    const FACES = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, -1, 0]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, 1]], [[0, 1, 0], [-1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]];
    const ORDER = { 1: [1, 6, 2, 5, 3, 4], 2: [2, 5, 3, 4, 1, 6], 3: [3, 4, 1, 6, 2, 5], 4: [4, 3, 1, 6, 5, 2], 5: [5, 2, 1, 6, 3, 4], 6: [6, 1, 2, 5, 4, 3] };
    const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
    const die = (px, py, size, val, ang, spin) => {
      const c1 = Math.cos(ang), s1 = Math.sin(ang), c2 = Math.cos(ang * 0.73 + spin), s2 = Math.sin(ang * 0.73 + spin), base = Math.cos(spin), bs = Math.sin(spin);
      const rot = (v) => { let [x, y, z] = v; if (ang) { [x, z] = [x * c1 + z * s1, -x * s1 + z * c1]; [y, z] = [y * c2 - z * s2, y * s2 + z * c2]; } return [x * base - y * bs, x * bs + y * base, z]; };
      const pr = (v) => [px + (v[0] - v[1]) * size * 0.5, py + (v[0] + v[1]) * size * 0.25 - v[2] * size * 0.6];
      FACES.map((f, i) => ({ n: rot(f[0]), a: rot(f[1]), b: rot(f[2]), v: ORDER[val][i] })).filter((f) => f.n[0] + f.n[1] + f.n[2] * 0.82 > 0.02).forEach((f) => {
        const at = (u, w) => pr([f.n[0] + f.a[0] * u + f.b[0] * w, f.n[1] + f.a[1] * u + f.b[1] * w, f.n[2] + f.a[2] * u + f.b[2] * w]);
        const lit = Math.max(0.62, Math.min(1, 0.72 + f.n[2] * 0.28 + f.n[1] * 0.12 - f.n[0] * 0.06)), pts = [];
        [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([u, w]) => { const r = 0.24; pts.push(at(u, w - w * r), at(u - u * r * 0.3, w - w * r * 0.3), at(u - u * r, w)); });
        const seq = [pts[0], pts[1], pts[2], pts[5], pts[4], pts[3], pts[6], pts[7], pts[8], pts[11], pts[10], pts[9]];
        poly([at(1, 1), at(-1, 1), at(-1, -1), at(1, -1)].map((p, i, all) => { const m = [(all[0][0] + all[2][0]) / 2, (all[0][1] + all[2][1]) / 2]; return [m[0] + (p[0] - m[0]) * 0.97, m[1] + (p[1] - m[1]) * 0.97]; }), shade('#efe4c8', lit)); poly(seq, shade('#fffdf6', lit));
        const red = f.v === 1 || f.v === 4, r = f.v === 1 ? 0.32 : 0.19;
        PIP[f.v].forEach(([u, w]) => { const o = []; for (let k = 0; k < 12; k++) o.push(at(u * 0.5 + Math.cos((k / 12) * TAU) * r, w * 0.5 + Math.sin((k / 12) * TAU) * r)); poly(o, shade(red ? '#d3302b' : '#26324a', Math.max(0.8, lit))); });
      });
    };
    const ease = { out: (t) => 1 - Math.pow(1 - t, 3), io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), back: (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), lin: (t) => t };
    // 贴片：不动的东西先画进一张小图，之后每帧只贴一次。会动的自动认出来，照常每帧画
    const stamps = new Map(); let fresh = 0, held = 0; const by2 = (c, f) => { const o = g; g = c; E.g = c; try { f(); } finally { g = o; E.g = o; } };
    const probe = () => {
      const r = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, sig: 7, fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1 }; let m = [1, 0, 0, 1, 0, 0]; const st = [], nop = () => {}, stub = () => ({ addColorStop: nop }), mix = (v) => { r.sig = (Math.imul(r.sig, 31) + v) | 0; }, at = (x, y, k) => { const u = m[0] * x + m[2] * y + m[4], v = m[1] * x + m[3] * y + m[5], q = (k || 0) * Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])); r.x0 = Math.min(r.x0, u - q); r.x1 = Math.max(r.x1, u + q); r.y0 = Math.min(r.y0, v - q); r.y1 = Math.max(r.y1, v + q); mix(Math.round(u * 6)); mix(Math.round(v * 6)); }, mul = (a, b, c, d, e, f) => { m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }, ink = (c) => { if (typeof c === 'string') for (let i = 0; i < c.length; i++) mix(c.charCodeAt(i)); mix(Math.round(r.globalAlpha * 90)); };
      return Object.assign(r, { save: () => st.push(m), restore: () => { m = st.pop() || m; }, translate: (x, y) => mul(1, 0, 0, 1, x, y), scale: (x, y) => mul(x, 0, 0, y, 0, 0), rotate: (a) => mul(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0), transform: mul, setTransform: (a, b, c, d, e, f) => { m = [a, b, c, d, e, f]; }, beginPath: nop, closePath: nop, clip: nop, setLineDash: nop, moveTo: at, lineTo: at, quadraticCurveTo: (a, b, c, d) => { at(a, b); at(c, d); }, bezierCurveTo: (a, b, c, d, e, f) => { at(a, b); at(c, d); at(e, f); }, arc: at, arcTo: (a, b, c, d) => { at(a, b); at(c, d); }, ellipse: (x, y, a, b) => at(x, y, Math.max(a, b)), rect: (x, y, w, h) => { at(x, y); at(x + w, y + h); }, roundRect: (x, y, w, h) => { at(x, y); at(x + w, y + h); }, fillRect: (x, y, w, h) => { at(x, y); at(x + w, y + h); ink(r.fillStyle); }, strokeRect: (x, y, w, h) => { at(x, y, 3); at(x + w, y + h, 3); }, fill: () => ink(r.fillStyle), stroke: () => ink(r.strokeStyle), fillText: (t, x, y) => at(x, y, 40), strokeText: (t, x, y) => at(x, y, 40), measureText: (t) => ({ width: String(t).length * 12 }), createLinearGradient: stub, createRadialGradient: stub, drawImage: (c, x, y, w, h) => { at(x, y); at(x + (w || 0), y + (h || 0)); } });
    };
    // 布景函数在开头就存了一支笔；这支笔永远指向当前正在画的那张纸
    E.pen = new Proxy({}, { get: (_, k) => { const v = g[k]; return typeof v === 'function' ? v.bind(g) : v; }, set: (_, k, v) => { g[k] = k === 'fillStyle' || k === 'strokeStyle' ? ink(v) : v; return true; } });
    E.held = () => held; E.wash = () => { stamps.clear(); held = 0; };
    E.stamp = (key, x, y, fn) => {
      let s = stamps.get(key); if (!s) {
        if (fresh >= 6) { fn(); return; } fresh++; const keep = [S, ox, oy]; S = E.S = E.base || S; const t = E.t, a = probe(), b = probe(); by2(a, fn); E.t = t + 1.37; by2(b, fn); E.t = t; const w = a.x1 - a.x0 + 8, h = a.y1 - a.y0 + 8;
        if (a.sig !== b.sig || !(w > 0 && w < 1800 && h < 1800)) s = { live: true }; else { const c = document.createElement('canvas'), k = dpr, p = P(x, y, 0); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const q = c.getContext('2d'), o = [ox, oy]; q.setTransform(k, 0, 0, k, 0, 0); ox -= a.x0 - 4; oy -= a.y0 - 4; by2(q, fn); [ox, oy] = o; s = { c, S, dx: a.x0 - 4 - p[0], dy: a.y0 - 4 - p[1], w: c.width / k, h: c.height / k, n: c.width * c.height }; held += s.n; } [S, ox, oy] = keep; E.S = S;
        stamps.set(key, s); if (held > 2.6e7) for (const [k, v] of stamps) { if (held < 2e7) break; if (v.c && k !== key) { held -= v.n; stamps.delete(k); } }
      }
      if (s.live) { fn(); return; } if (s.c) { stamps.delete(key); stamps.set(key, s); } const p = P(x, y, 0), z = S / s.S; if (E.sharp && Math.abs(z - 1) < 0.002) g.drawImage(s.c, Math.round((p[0] + s.dx) * dpr) / dpr, Math.round((p[1] + s.dy) * dpr) / dpr, s.w, s.h); else g.drawImage(s.c, p[0] + s.dx * z, p[1] + s.dy * z, s.w * z, s.h * z); // 不缩放时对齐屏幕像素，贴出来不虚
    };
    E.tween = (ms, fn, e) => new Promise((ok) => { if (still.matches || E.rush) { fn(1); ok(); return; } E.tw.push({ a: 0, ms, fn, e: ease[e || 'io'], ok }); });
    E.wait = (ms) => new Promise((ok) => E.rush ? ok() : E.tw.push({ a: 0, ms: still.matches ? ms * 0.5 : ms, fn: () => {}, e: ease.lin, ok }));
    // 机位固定：把 pts 这块场景装进画面里的方框 [左, 上, 宽, 高]
    E.stage = (pts, box) => { const f = E.fit(pts, box[2], box[3]); E.fix = { s: f.s, cx: f.cx, cy: f.cy, bx: box[0] + box[2] / 2, by: box[1] + box[3] / 2 }; };
    // 跟随镜头：缩放不变，只平移。用带阻尼的弹簧追目标，棋子一格一格跳，镜头是一条平滑的线
    E.follow = (s, bx, by) => { E.fix = { s, cx: 0, cy: 0, bx, by }; E.cam = { x: 0, y: 0, vx: 0, vy: 0, s, vs: 0 }; E.aim = { x: 0, y: 0, s, slow: 0.42 }; E.base = s; };
    // 世界坐标和画面坐标（不含缩放、平移）互换，算取景用
    E.flat = (x, y) => [x * ax + y * bx, x * ay + y * by]; E.back = (u, v) => { const d = ax * by - bx * ay; return [(u * by - v * bx) / d, (v * ax - u * ay) / d]; };
    E.look = (x, y, slow) => { E.aim.x = x; E.aim.y = y; E.aim.slow = slow || 0.42; };
    E.cut = () => { const c = E.cam, t = E.aim; c.x = t.x; c.y = t.y; c.s = t.s; c.vx = c.vy = c.vs = 0; E.settle(); };
    E.settle = () => { const c = E.cam; E.fix.s = c.s; E.fix.cx = c.x * ax + c.y * bx; E.fix.cy = c.x * ay + c.y * by; };
    const damp = (c, k, v, to, t, dt) => { const o = 2 / t, x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = c[k] - to, q = (c[v] + o * d) * dt; c[v] = (c[v] - o * q) * e; c[k] = to + (d + q) * e; };
    E.burst = (p, n, cols, pow) => { if (still.matches || E.rush) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (0.4 + Math.random()) * (pow || 1); E.bits.push({ x: p[0], y: p[1], vx: Math.cos(a) * v * 130, vy: Math.sin(a) * v * 90 - 170 * (pow || 1), life: 0.8 + Math.random() * 0.7, c: cols[i % cols.length], w: 4 + Math.random() * 5, r: Math.random() * 6 }); } };
    // 金币从一处飞到另一处，from/to 是返回屏幕坐标的函数
    E.coins = (from, to, n) => E.tween(900, (k) => { E.fly = k >= 1 ? null : { k, from, to, n }; }, 'lin');
    const paint = () => {
      const w = cv.clientWidth, h = cv.clientHeight; const real = window.devicePixelRatio || 1; dpr = Math.min(2, real); if (E.sharp) { const near = window.boardRatio || real; dpr = E.sharp > 2 ? Math.min(E.sharp, near, Math.max(2, Math.sqrt(6.5e6 / (w * h || 1)))) : Math.min(2, near); } // 手机屏多是 3 倍，只画 2 倍会糊
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      if (!w) return;
      E.W = w; E.H = h; S = E.S = E.fix.s; fresh = 0;
      ox = E.fix.bx - E.fix.cx * S; oy = E.fix.by - E.fix.cy * S; if (E.sharp) { ox = Math.round(ox * dpr) / dpr; oy = Math.round(oy * dpr) / dpr; }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); E.draw && E.draw();
      if (E.fly) { const { k, from, to, n } = E.fly, a = from(), b = to(); for (let i = 0; i < n; i++) { const t = Math.max(0, Math.min(1, k * 1.7 - (i / n) * 0.7)); if (t <= 0 || t >= 1) continue; const e = ease.io(t), x = a[0] + (b[0] - a[0]) * e + Math.sin(i * 9) * 14 * (1 - e), y = a[1] + (b[1] - a[1]) * e - Math.sin(e * Math.PI) * 74, q = Math.abs(Math.cos(t * 13 + i)); oval([x, y + 1.5], 8 * Math.max(0.25, q), 8, '#a8690f'); oval([x, y], 8 * Math.max(0.25, q), 8, '#f7c842'); oval([x, y], 4.6 * Math.max(0.25, q), 4.6, '#ffe68f'); } }
      E.bits.forEach((b) => { g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.globalAlpha = Math.min(1, b.life * 2); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.w / 3, b.w, b.w * 0.66); g.restore(); });
    };
    const loop = (now) => {
      if (E.dead) return; raf = requestAnimationFrame(loop);
      const dt = Math.min(48, now - last || 16); if (now - last < 14) return; last = now;
      if (document.hidden || !seen) return; if (E.sharp > 2) { E.lag = (E.lag || 16) * 0.98 + dt * 0.02; if (E.lag > 40) { E.sharp = 2; E.wash(); } } // 老机子一直跟不上，才退回 2 倍
      E.t += still.matches ? 0 : dt / 1000; E.now = (E.now || 0) + dt / 1000;
      if (E.cam) { const q = Math.min(0.05, (dt / 1000) * (E.rate || 1)); if (still.matches) { E.cam.x = E.aim.x; E.cam.y = E.aim.y; E.cam.s = E.aim.s; } else { damp(E.cam, 'x', 'vx', E.aim.x, E.aim.slow, q); damp(E.cam, 'y', 'vy', E.aim.y, E.aim.slow, q); damp(E.cam, 's', 'vs', E.aim.s, 0.4, q); } E.settle(); }
      const run = E.tw.slice(); run.forEach((w) => { w.a += E.rush ? 1e6 : dt * (E.rate || 1) * (E.haste || 1); const q = Math.min(1, w.a / w.ms); w.fn(w.e(q)); if (q >= 1) { E.tw.splice(E.tw.indexOf(w), 1); w.ok(); } });
      E.bits.forEach((b) => { b.x += (b.vx * dt) / 1000; b.y += (b.vy * dt) / 1000; b.vy += dt * 0.42; b.r += dt / 90; b.life -= dt / 1000; }); E.bits = E.bits.filter((b) => b.life > 0);
      paint();
    };
    let io = null; if (window.IntersectionObserver) { io = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; }); io.observe(cv); }
    E.stop = () => { E.dead = true; cancelAnimationFrame(raf); io && io.disconnect(); };
    E.paint = paint;
    E.start = () => { raf = requestAnimationFrame(loop); };
    E.unproject = (px, py) => { const a = (px - ox) / S, b = (py - oy) / S, d = ax * by - bx * ay; return [(a * by - b * bx) / d, (b * ax - a * ay) / d]; };
    // 让一块世界坐标范围正好装进画面里的一个方框，返回该用的缩放
    E.fit = (pts, bw, bh) => { const xs = pts.map((p) => p[0] * ax + p[1] * bx), ys = pts.map((p) => p[0] * ay + p[1] * by - (p[2] || 0) * zk), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys); return { s: Math.min(bw / w, bh / h), cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2 }; };
    return Object.assign(E, { P, poly, line, oval, drum, shadow, label, frame, lantern, banyan, cloud, die, shade, ease, TAU });
  }
