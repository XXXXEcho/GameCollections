  // 一个 step 周期（两步）走多远脚才不打滑：阿敏 0.66、老陈 0.47、小林 0.90、大伟 0.79 个单位；骑车时一个周期轮子转一圈，约 1.1 个单位
  // 木偶立体：每个部件都是身体坐标 [前, 右, 上] 里的真体积，转到 o.dir 后投影，按远近画。who：0 阿敏 1 老陈 2 小林 3 大伟；路人（只走路）：4 送财依伯 5 讨债先生 6 包工头 7 扒手
  figure(E, who, o) {
    // 上桌的八个人都有画。图还没读完时，原来那四个先画木偶顶一下，新来的等一等
    if (o.cast) { if (this.paintActor(E, o, o.cast)) return; who = { amin: 0, chen: 1, lin: 2, wei: 3 }[o.cast]; if (who == null) return; }
    const Z = [1, 1, 1, 1, 0.9, 0.84, 0.89, 0.92][who], g = E.g, S = E.S, K = S * Math.SQRT2 * Z, PI = Math.PI, TAU = PI * 2, { sin, cos, abs, min, max, hypot, atan2, acos, sqrt, floor, round } = Math;
    const mv = o.move || 0, still = 1 - mv, ride = who > 3 ? '' : o.ride || '', mood = o.mood || '', t = o.t || 0, ph = o.step || 0, dim = max(0, min(1, o.dim || 0)), wave = ph * TAU;
    // ---------- 投影 ----------
    const cd = cos(o.dir), sd = sin(o.dir), O = E.P(o.x, o.y, o.z), qf = E.P(o.x + cd * Z, o.y + sd * Z, o.z), qr = E.P(o.x - sd * Z, o.y + cd * Z, o.z), qu = E.P(o.x, o.y, o.z + Z);
    const X = [qf[0] - O[0], qr[0] - O[0]], Y = [qf[1] - O[1], qr[1] - O[1], qu[1] - O[1]], w = E.eye, eh = hypot(w[0], w[1]) || 1, ws = w[0] / eh, wc = w[1] / eh;
    const body = (a, b, c) => [a * cd + b * sd, b * cd - a * sd, c], e = body(w[0], w[1], w[2]), L = body(-0.6 * wc + 0.46 * ws, 0.6 * ws + 0.46 * wc, 0.65);
    const s2 = (p) => [O[0] + p[0] * X[0] + p[1] * X[1], O[1] + p[0] * Y[0] + p[1] * Y[1] + p[2] * Y[2]], v2 = (p) => [p[0] * X[0] + p[1] * X[1], p[0] * Y[0] + p[1] * Y[1] + p[2] * Y[2]];
    // ---------- 向量、骨架 ----------
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mix = (a, b, k) => a + (b - a) * k, lerp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
    const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], unit = (a) => mul(a, 1 / (hypot(a[0], a[1], a[2]) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const at = (f, a, b, c) => [f.o[0] + f.F[0] * a + f.R[0] * b + f.U[0] * c, f.o[1] + f.F[1] * a + f.R[1] * b + f.U[1] * c, f.o[2] + f.F[2] * a + f.R[2] * b + f.U[2] * c];
    // 朝右转 yaw，前倾 pitch，右歪 roll
    const turn = (f, org, yaw, pitch, roll) => { let { F, R, U } = f, a, c, s; if (yaw) { c = cos(yaw); s = sin(yaw); a = add(mul(F, c), R, s); R = add(mul(R, c), F, -s); F = a; } if (pitch) { c = cos(pitch); s = sin(pitch); a = add(mul(U, c), F, s); F = add(mul(F, c), U, -s); U = a; } if (roll) { c = cos(roll); s = sin(roll); a = add(mul(U, c), R, s); R = add(mul(R, c), U, -s); U = a; } return { o: org, F, R, U }; };
    const joint = (a, b, l1, l2, pole) => { const v = add(b, a, -1), d = hypot(v[0], v[1], v[2]) || 1e-6, n = mul(v, 1 / d); if (d >= l1 + l2) return lerp(a, b, l1 / (l1 + l2)); const x = max(-l1, min(l1, (l1 * l1 - l2 * l2 + d * d) / (2 * d))), p = unit(add(pole, n, -dot(pole, n))); return add(add(a, n, x), p, sqrt(max(0, l1 * l1 - x * x))); };
    // ---------- 颜色：暗面偏紫、亮面偏暖；等待中的人整体淡一点 ----------
    const memo = this.woodTone || (this.woodTone = new Map()), dq = round(dim * 20) / 20;
    const C = (h, k = 1) => { const id = h + k + '/' + dq; let v = memo.get(id); if (!v) { const n = parseInt(h.slice(1), 16), m = (q, lo, hi, far) => { q = k <= 1 ? q * k + lo * (1 - k) * 0.5 : q + (hi - q) * (k - 1); return round(mix(q, far, dq * 0.42)); }; v = 'rgb(' + m(n >> 16, 66, 255, 226) + ',' + m((n >> 8) & 255, 24, 250, 218) + ',' + m(n & 255, 104, 226, 198) + ')'; memo.set(id, v); } return v; };
    const veil = (a) => 'rgba(48,14,72,' + (a * (1 - dq * 0.45)).toFixed(3) + ')', glow = (a) => 'rgba(255,248,218,' + a + ')';
    // ---------- 画法 ----------
    const parts = [], put = (d, draw, sil) => parts.push({ d, draw, sil, n: parts.length });
    const fill = (c, rule) => { g.fillStyle = c; rule ? g.fill(rule) : g.fill(); };
    const trace = (q, shut = true) => { for (let i = 0; i < q.length; i++) i ? g.lineTo(q[i][0], q[i][1]) : g.moveTo(q[0][0], q[0][1]); if (shut) g.closePath(); };
    const area = (q, c) => { if (q.length < 3) return; g.beginPath(); trace(q); fill(c); };
    const ink = (q, c, lw) => { if (q.length < 2) return; g.strokeStyle = c; g.lineWidth = max(0.5, lw * K); g.lineCap = g.lineJoin = 'round'; g.beginPath(); trace(q, false); g.stroke(); };
    const oval = (q) => { g.moveTo(q.x + cos(q.a) * q.rx, q.y + sin(q.a) * q.rx); g.ellipse(q.x, q.y, max(0.05, q.rx), max(0.05, q.ry), q.a, 0, TAU); g.closePath(); };
    // 若干半轴向量张成的椭球（或圆片）投影成的椭圆
    const flat = (c, vs) => { let xx = 0, xy = 0, yy = 0; for (const v of vs) { const q = v2(v); xx += q[0] * q[0]; xy += q[0] * q[1]; yy += q[1] * q[1]; } const m = (xx + yy) / 2, d = hypot((xx - yy) / 2, xy), p = s2(c); return { x: p[0], y: p[1], rx: sqrt(m + d), ry: sqrt(max(0, m - d)), a: 0.5 * atan2(2 * xy, xx - yy) }; };
    const pill = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = hypot(dx, dy); if (d <= abs(a[2] - b[2]) + 0.01) { const c = a[2] > b[2] ? a : b; g.moveTo(c[0] + c[2], c[1]); g.arc(c[0], c[1], c[2], 0, TAU); return; } const q = atan2(dy, dx), h = acos((a[2] - b[2]) / d); g.moveTo(a[0] + cos(q + h) * a[2], a[1] + sin(q + h) * a[2]); g.arc(a[0], a[1], a[2], q + h, q - h + TAU); g.arc(b[0], b[1], b[2], q - h, q + h); g.closePath(); };
    const pills = (cs, k = 1, dx = 0, dy = 0) => { for (let i = 0; i < max(1, cs.length - 1); i++) { const f = (c) => [c[0] + dx * c[2], c[1] + dy * c[2], max(0.05, c[2] * k)]; pill(f(cs[i]), f(cs[min(i + 1, cs.length - 1)])); } };
    // 圆头肢体：一串 [点, 半径]
    const limb = (list, col, q = {}) => { const cs = list.map(([p, r]) => [...s2(p), r * K]), mid = list[floor(list.length / 2)][0], d = q.d == null ? dot(lerp(list[0][0], list[list.length - 1][0], 0.5), e) * 0.5 + dot(mid, e) * 0.5 + (q.bias || 0) : q.d; put(d, () => { g.beginPath(); pills(cs); fill(C(col, q.dk || 0.7)); g.beginPath(); pills(cs, 0.77, -0.13, -0.16); fill(C(col)); if (q.hi !== 0) { g.beginPath(); pills(cs, 0.3, -0.34, -0.38); fill(C(col, q.hi || 1.2)); } }, () => pills(cs)); };
    // 椭球：先铺底色，再画花纹，最后统一上明暗
    const ball = (f, c, a, b, h, col, q = {}) => {
      const A = mul(f.F, a), B = mul(f.R, b), H = mul(f.U, h), k = flat(c, [A, B, H]), ev = unit([dot(A, e) / (a * a), dot(B, e) / (b * b), dot(H, e) / (h * h)]);
      const el = { c, A, B, H, k, ev, at: (v) => add(add(add(c, A, v[0]), B, v[1]), H, v[2]) }, lv = [dot(A, L), dot(B, L), dot(H, L)], sh = v2(el.at(unit(lv)).map((v, i) => v - c[i]));
      const off = (s, m) => ({ x: k.x + sh[0] * m, y: k.y + sh[1] * m, rx: k.rx * s, ry: k.ry * s, a: k.a }), n = hypot(sh[0], sh[1]) || 1, z = min(1, (k.ry * 0.9) / n);
      put(q.d == null ? dot(c, e) + (q.bias || 0) : q.d, () => { g.beginPath(); oval(k); fill(C(col)); q.on && q.on(el); g.beginPath(); oval(k); oval(off(0.8, 0.19 * z)); fill(veil(q.sh || 0.26), 'evenodd'); if (q.hi !== 0) { g.beginPath(); oval(off(q.hr || 0.3, 0.52 * z)); fill(glow(q.hi || 0.3)); } q.over && q.over(el); }, () => oval(k));
      return el;
    };
    // 椭球表面上的画：坐标是 [偏右角, 仰角]
    const ang = (a, b) => [cos(b) * cos(a), cos(b) * sin(a), sin(b)];
    const smooth = (p) => { const r = [], n = p.length; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; for (let k = 0; k < 4; k++) { const u = k / 4, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u); r.push([f(0), f(1)]); } } return r; };
    const patch = (el, pts, col, wide) => {
      const id = 'p' + who + pts[0] + pts.length + pts[1]; let q = memo.get(id); if (!q) { q = smooth(pts); q.v = q.map(([a, b]) => ang(a, b)); memo.set(id, q); }
      const rim = []; let seen = 0; const s = q.v.map((v) => { const d = dot(v, el.ev); if (d < 0) v = unit(add(v, el.ev, -d)); else seen++; if (wide) rim.push(d < 0 ? v : null); return s2(el.at(v)); }); if (!seen) return;
      if (wide) for (let i = q.length - 1; i > 0; i--) if (rim[i] && rim[i - 1]) s.splice(i, 0, ...[0.2, 0.4, 0.6, 0.8].map((k) => s2(el.at(unit(lerp(rim[i - 1], rim[i], k)))))); // 大片花纹绕到背面时贴着外沿走
      const m = mul(el.ev, -1), mz = atan2(m[1], m[0]), ma = mz < min(...pts.map((v) => v[0])) ? mz + TAU : mz, mb = Math.asin(m[2]); let inn = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > mb !== q[j][1] > mb && ma < ((q[j][0] - q[i][0]) * (mb - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) inn = !inn;
      g.beginPath(); trace(s); if (inn) oval(el.k); fill(col, 'evenodd');
    };
    const seam = (el, pts, col, lw) => { const q = []; for (const [a, b] of pts) { const v = ang(a, b); if (dot(v, el.ev) > 0.02) q.push(s2(el.at(v))); else if (q.length) break; } ink(q, col, lw); };
    const spot = (el, a, b, ww, hh, col, line) => { const v = ang(a, b); if (dot(v, el.ev) < 0.1) return; const u = (x, y, z) => unit(add(add(mul(el.A, x), el.B, y), el.H, z)), k = flat(el.at(v), [mul(u(-sin(a), cos(a), 0), ww), mul(u(-sin(b) * cos(a), -sin(b) * sin(a), cos(b)), hh)]); g.beginPath(); oval(k); if (line) { g.strokeStyle = col; g.lineWidth = max(0.6, line * K); g.stroke(); } else fill(col); };
    // 旋成体：一摞可以各自倾斜的椭圆圈（pw 小于 1 就是圆角方）
    const ring = (f, u, a, b, x = 0, y = 0) => ({ c: at(f, x, y, u), U: mul(f.F, a), V: mul(f.R, b) });
    const hull = (p) => { p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const h = [], half = (q) => { const s = h.length; for (const c of q) { while (h.length >= s + 2 && (h[h.length - 1][0] - h[h.length - 2][0]) * (c[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (c[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(c); } h.pop(); }; half(p); half(p.slice().reverse()); return h; };
    // 两个圈的外轮廓：朝 20 个方向各取更靠外的那个圈上的支撑点，不用排序
    const lathe = (rs, col, q = {}) => {
      const pw = q.pw || 1, mm = 2 / pw, mc = mm / (mm - 1), top = rs.length - 1, R2 = rs.map((r) => [s2(r.c), v2(r.U), v2(r.V)]), H = [], N = q.n > 20 ? 26 : 20;
      const reach = (r, x, y, out) => { const a = r[1][0] * x + r[1][1] * y, b = r[2][0] * x + r[2][1] * y; let p, k; if (pw === 1) { const h = sqrt(a * a + b * b) || 1; p = a / h; k = b / h; } else { const A = abs(a), Z = abs(b), h = Math.pow(Math.pow(A, mc) + Math.pow(Z, mc), 1 / mm) || 1; p = ((a < 0 ? -1 : 1) * Math.pow(A, mc - 1)) / h; k = ((b < 0 ? -1 : 1) * Math.pow(Z, mc - 1)) / h; } out[0] = r[0][0] + r[1][0] * p + r[2][0] * k; out[1] = r[0][1] + r[1][1] * p + r[2][1] * k; return out[0] * x + out[1] * y; };
      const ra = [0, 0], rb = [0, 0]; for (let i = 0; i < top; i++) { const h = []; for (let j = 0; j < N; j++) { const f = (j / N) * TAU, x = cos(f), y = sin(f), a = reach(R2[i], x, y, ra), b = reach(R2[i + 1], x, y, rb); h.push(a > b ? [ra[0], ra[1]] : [rb[0], rb[1]]); } H.push(h); }
      // 任意圈、任意角的表面点 px.. 和法线 nx..（标量运算，不产生垃圾）
      let px, py, pz, nx, ny, nz, flip = 1, C0, U0, V0, C1, U1, V1, D0, D1, k = 0, row = -1; const slope = rs.map((_, i) => { const a = rs[max(0, i - 1)], b = rs[min(top, i + 1)]; return [add(b.c, a.c, -1), add(b.U, a.U, -1), add(b.V, a.V, -1)]; });
      const ev = (it, f) => { if (it !== row) { row = it; const i = min(top - 1, floor(it)); k = it - i; C0 = rs[i].c; U0 = rs[i].U; V0 = rs[i].V; C1 = rs[i + 1].c; U1 = rs[i + 1].U; V1 = rs[i + 1].V; D0 = slope[i]; D1 = slope[i + 1]; } const c = cos(f), z = sin(f); let x = c, y = z, gx = c, gy = z; if (pw !== 1) { const a = abs(c), b = abs(z), sa = c < 0 ? -1 : 1, sb = z < 0 ? -1 : 1; x = sa * Math.pow(a, pw); y = sb * Math.pow(b, pw); gx = sa * Math.pow(a, 2 - pw); gy = sb * Math.pow(b, 2 - pw); } const h = 1 - k, ux = U0[0] * h + U1[0] * k, uy = U0[1] * h + U1[1] * k, uz = U0[2] * h + U1[2] * k, vx = V0[0] * h + V1[0] * k, vy = V0[1] * h + V1[1] * k, vz = V0[2] * h + V1[2] * k; px = C0[0] * h + C1[0] * k + ux * x + vx * y; py = C0[1] * h + C1[1] * k + uy * x + vy * y; pz = C0[2] * h + C1[2] * k + uz * x + vz * y; const tx = vx * gx - ux * gy, ty = vy * gx - uy * gy, tz = vz * gx - uz * gy, d = (n) => (D0[0][n] + D0[1][n] * x + D0[2][n] * y) * h + (D1[0][n] + D1[1][n] * x + D1[2][n] * y) * k, dx = d(0), dy = d(1), dz = d(2); nx = ty * dz - tz * dy; ny = tz * dx - tx * dz; nz = tx * dy - ty * dx; const l = flip / (sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l; };
      const scr = () => [O[0] + px * X[0] + py * X[1], O[1] + px * Y[0] + py * Y[1] + pz * Y[2]], m0 = max(0, floor(rs.length / 2) - (rs.length > 2 ? 0 : 1)); ev(m0, 0); if (nx * rs[m0].U[0] + ny * rs[m0].U[1] + nz * rs[m0].U[2] < 0) flip = -1; row = -1;
      const l = { rs, mid: lerp(rs[0].c, rs[top].c, 0.5), at: (i, f) => { ev(i, f); return [px, py, pz]; }, nl: (i, f) => { ev(i, f); return [nx, ny, nz]; } };
      // 表面上 [i0..i1] 圈、[f0..f1] 角之间，看得见的一片；dark 时只取背光的
      const vs = new Float64Array(15); l.zone = (i0, i1, f0, f1, dark) => { const A = [], B = [], n = max(4, min(14, round((f0.call ? f1(0.5) - f0(0.5) : f1 - f0) / 0.45))), m = max(f0.call ? 7 : 2, round((i1 - i0) * 1.5) + 1); for (let y = 0; y < m; y++) { const i = mix(i0, i1, y / (m - 1)), lo = f0.call ? f0(y / (m - 1)) : f0, hi = f1.call ? f1(y / (m - 1)) : f1; let bi = 0; for (let x = 0; x <= n; x++) { ev(i, mix(lo, hi, x / n)); let v = nx * e[0] + ny * e[1] + nz * e[2]; if (dark) v = min(v, 0.14 - nx * L[0] - ny * L[1] - nz * L[2]); vs[x] = v; if (v > vs[bi]) bi = x; } let a = bi, b = bi; if (vs[bi] > 0) { while (a > 0 && vs[a - 1] > 0) a--; while (b < n && vs[b + 1] > 0) b++; const a0 = a, b0 = b; if (a > 0) a -= vs[a0] / (vs[a0] - vs[a0 - 1]); if (b < n) b += vs[b0] / (vs[b0] - vs[b0 + 1]); } else if (!dark) continue; const line = [], end = y === 0 || y === m - 1, nr = end ? round(max(2, min(14, (abs(hi - lo) * (b - a)) / n / 0.24))) : 1; for (let x = 0; x <= nr; x++) { ev(i, mix(lo, hi, mix(a, b, x / nr) / n)); line.push(scr()); } A.push(line); } if (A.length < 2) return []; const z = A.length - 1; for (let y = 1; y < z; y++) B.push(A[y][A[y].length - 1]); const out = A[0].concat(B, A[z].reverse()); for (let y = z - 1; y > 0; y--) out.push(A[y][0]); return out; };
      l.line = (i0, i1, f0, f1, col2, lw) => { const p = []; for (let x = 0; x <= 8; x++) { ev(mix(i0, i1, x / 8), mix(f0, f1, x / 8)); if (nx * e[0] + ny * e[1] + nz * e[2] > 0) p.push(scr()); else if (p.length) break; } ink(p, C(col2), lw); };
      const azi = (v) => atan2(dot(rs[m0].V, v) / (dot(rs[m0].V, rs[m0].V) || 1), dot(rs[m0].U, v) / (dot(rs[m0].U, rs[m0].U) || 1)), back = azi(e) + PI, lit = azi(add(L, e, 0.75)); l.back = back;
      l.seen = (i0, i1) => l.zone(i0, i1, back, back + TAU);
      const sil = () => { for (const h of H) trace(h); };
      put(q.d == null ? dot(q.at || l.mid, e) + (q.bias || 0) : q.d, () => { g.beginPath(); sil(); fill(C(col)); q.on && q.on(l); if (q.sh !== 0) area(l.zone(0, top, back, back + TAU, true), veil(q.sh || 0.26)); if (q.hi !== 0) { const hw = q.hw || 0.2, sh = (z) => hw * (q.cone ? 1 : sqrt(max(0, sin(z * PI)))); area(l.zone(q.h0 || 0.25, q.h1 || top - 0.4, (z) => lit - sh(z), (z) => lit + sh(z)), glow(q.hi || 0.22)); } q.over && q.over(l); }, sil);
      return l;
    };
    // 沿一条折线的布筒：裤腿、袖子，末端是平口
    const tube = (ps, rr, col, q = {}) => { const rs = ps.map((p, i) => { const T = unit(add(ps[min(i + 1, ps.length - 1)], ps[max(0, i - 1)], -1)), V = unit(add([0, 1, 0], T, -T[1])); return { c: p, U: mul(cross(V, T), rr[i]), V: mul(V, rr[i]) }; }), z = rs[rs.length - 1]; return lathe(rs, col, { over: () => { if (q.hole > 0) { const k = flat(z.c, [z.U, z.V]); g.beginPath(); oval(k); fill(C(col, 0.5)); } }, ...q }); };
    const rod = (ps, col, lw, d, hi) => { const q = ps.map(s2); put(d == null ? dot(lerp(ps[0], ps[ps.length - 1], 0.5), e) : d, () => { ink(q, C(col, 0.72), lw); if (hi !== 0) ink(q.map((p) => [p[0] - lw * K * 0.14, p[1] - lw * K * 0.16]), C(col, hi || 1.08), lw * 0.5); }); };

    // ---------- 体格与步态 ----------
    const B = [
      { hip: 0.6, tor: 0.36, hw: 0.056, sw: 0.112, arm: 0.19, stride: 0.38, lift: 0.07, bob: 0.018, sway: 0.022, roll: 0.05, lean: 0.03, swing: 0.62, hr: 0.15, neck: 0.028, skin: '#ffdcbd', hair: '#2f2030' },
      { hip: 0.48, tor: 0.465, hw: 0.075, sw: 0.14, arm: 0.19, stride: 0.27, lift: 0.055, bob: 0.012, sway: 0.045, roll: 0.11, lean: -0.05, swing: 0.2, hr: 0.15, neck: 0.012, skin: '#f9cfab', hair: '#f3f0ea' },
      { hip: 0.65, tor: 0.325, hw: 0.045, sw: 0.097, arm: 0.2, stride: 0.52, lift: 0.13, bob: 0.036, sway: 0.012, roll: 0.03, lean: 0.14, swing: 0.95, hr: 0.143, neck: 0.03, skin: '#fdd3a8', hair: '#4a2a22' },
      { hip: 0.77, tor: 0.52, hw: 0.09, sw: 0.215, arm: 0.27, stride: 0.46, lift: 0.075, bob: 0.024, sway: 0.04, roll: 0.075, lean: 0.07, swing: 0.6, hr: 0.143, neck: 0.03, skin: '#dba06c', hair: '#2b2023' },
      { hip: 0.46, tor: 0.44, hw: 0.08, sw: 0.142, arm: 0.19, stride: 0.31, lift: 0.055, bob: 0.02, sway: 0.04, roll: 0.09, lean: -0.03, swing: 0.45, hr: 0.158, neck: 0.012, skin: '#fbcfa6', hair: '#f3f0ea' },
      { hip: 0.73, tor: 0.43, hw: 0.042, sw: 0.108, arm: 0.2, stride: 0.36, lift: 0.045, bob: 0.008, sway: 0.004, roll: 0.0, lean: -0.02, swing: 0.1, hr: 0.138, neck: 0.075, skin: '#e6cba6', hair: '#2c2030' },
      { hip: 0.52, tor: 0.43, hw: 0.082, sw: 0.172, arm: 0.195, stride: 0.4, lift: 0.065, bob: 0.018, sway: 0.04, roll: 0.07, lean: 0.05, swing: 0.5, hr: 0.15, neck: 0.02, skin: '#eab489', hair: '#3a2a26' },
      { hip: 0.44, tor: 0.34, hw: 0.075, sw: 0.112, arm: 0.17, stride: 0.42, lift: 0.13, bob: 0.03, sway: 0.03, roll: 0.05, lean: 0.55, swing: 0.3, hr: 0.148, neck: 0.0, leg: 0.26, tip: 0.25, nod: -0.24, skin: '#d9ad82', hair: '#2b2023' },
    ][who], ID = ['#1f8a5b', '#2563c4', '#d99a00', '#d8402f'][who], leg = B.leg || (B.hip - 0.05) * 0.52;
    const world = { o: [0, 0, 0], F: [1, 0, 0], R: [0, 1, 0], U: [0, 0, 1] }, happy = mood === 'happy', sad = mood === 'sad', shock = mood === 'shock', breath = sin(t * 1.9 + who * 1.7) * still;
    const step = (s) => { // 一只脚：着地那段匀速向后，抬起那段向前
      const p = (((ph + (s > 0 ? 0 : 0.5)) % 1) + 1) % 1, A = 0.58; let f, h, a; if (p < A) { const q = p / A; f = B.stride * (0.5 - q); a = q < 0.16 ? 0.4 * (1 - q / 0.16) : q > 0.66 ? -0.75 * Math.pow((q - 0.66) / 0.34, 1.4) : 0; h = q > 0.66 ? 0.05 * Math.pow((q - 0.66) / 0.34, 1.4) : 0; } else { const q = (p - A) / (1 - A), z = q * q * (3 - 2 * q); f = B.stride * (z - 0.5); h = 0.05 * (1 - z) + B.lift * sin(PI * Math.pow(q, 0.85)); a = mix(-0.75, 0.4, z); }
      return { p: [f * mv + (still * (s > 0 ? 0.02 : -0.015)), s * mix(B.hw + 0.012, B.hw * 0.75, mv), 0.048 + h * mv + (B.tip || 0) * 0.07], a: a * mv - (B.tip || 0) };
    };
    const onFoot = !ride, bobbing = happy ? abs(sin(t * 5)) * 0.03 * still : 0; let feet = [-1, 1].map((s) => ({ s, ...step(s) })), pv, grips = null, sit = 0;
    if (onFoot) pv = turn(world, [0, sin(wave) * B.sway * mv, B.hip + bobbing - cos(wave * 2) * B.bob * mv - (sad ? 0.012 : 0)], -cos(wave) * 0.16 * mv, 0, sin(wave) * -0.05 * mv);
    else {
      sit = 1; const turnP = wave, hover = sin(t * 9 + who) * 0.003 * mv;
      if (ride === 'bike') { pv = turn(world, [-0.15, sin(turnP) * 0.008 * mv, min(0.68, 0.13 + leg * 1.75) + hover], 0, 0, sin(turnP) * 0.03 * mv); feet = feet.map((f) => { const a = turnP + (f.s > 0 ? 0 : PI), p = [-0.02 + sin(a) * 0.075, f.s * 0.062, 0.2 + cos(a) * 0.075 + 0.045], rest = [0.0, f.s * 0.15, 0.048]; return { s: f.s, p: f.s < 0 ? lerp(p, rest, still) : p, a: -0.2 + cos(a + 0.6) * 0.18 }; }); grips = [-1, 1].map((s) => [0.17, s * 0.135, 0.665]); }
      if (ride === 'scooter') { pv = turn(world, [-0.17, 0, 0.5 + hover], 0, 0, sin(t * 2.2) * 0.012 * mv); feet = feet.map((f) => ({ s: f.s, p: f.s < 0 ? lerp([0.09, -0.06, 0.225], [0.0, -0.17, 0.05], still) : [0.09, 0.06, 0.225], a: 0 })); grips = [-1, 1].map((s) => [0.19, s * 0.14, 0.685]); }
      if (ride === 'car') { pv = turn(world, [-0.13, 0, 0.3 + hover], 0, 0, 0); feet = []; grips = [-1, 1].map((s) => [0.09, s * 0.075, 0.5]); }
    }
    const lean = B.lean * mix(who > 3 ? 0.85 : 0.2, 1, mv) + (sad ? 0.12 : 0) + (shock ? -0.13 : 0) + (ride === 'bike' ? 0.1 : 0) - (ride === 'car' ? 0.02 : 0);
    const ch = turn(world, pv.o, cos(wave) * 0.2 * mv * (onFoot ? 1 : 0.15), onFoot ? lean : lean * 0.8, sin(wave) * B.roll * mv * (onFoot ? 1 : 0.2)), T = B.tor * (1 + breath * 0.012) * (sad ? 0.97 : 1);
    // 头：大致摆正，偏向镜头一点；站着时左右看看
    const cam = atan2(e[1], e[0]), face = max(0, 1 - Math.pow(abs(cam) / 2.3, 3)), hd = turn(world, at(ch, 0.012, 0, T + B.neck + B.hr * 0.92), max(-1, min(1, cam)) * 0.42 * face + sin(t * 0.7 + who * 2.1) * 0.22 * still * (onFoot ? 1 : 0.4), (sad ? -0.1 : -0.3) + (happy ? -0.06 : 0) + lean * 0.3 + (B.nod || 0), sin(wave) * B.roll * 0.35 * mv + (happy ? sin(t * 5) * 0.06 : 0));
    // 手：默认前后摆，和腿相反
    const shoulder = (s) => at(ch, 0, s * B.sw, T - 0.045), hang = (s, amp) => { const a = -s * cos(wave) * amp * mv + 0.08 + (sad ? 0.1 : 0) + breath * 0.02, len = B.arm * (1.9 - 0.16 * mv), h = shoulder(s); return add(h, [sin(a) * len, s * (0.045 + 0.02 * mv), -cos(a) * len]); };
    const hands = [-1, 1].map((s) => (grips ? grips[(s + 1) / 2] : hang(s, B.swing * (s > 0 || who > 1 ? 1 : 0.9))));
    if (happy && onFoot) hands[0] = add(shoulder(-1), [0.06, -0.13 + sin(t * 9) * 0.05, B.arm * 1.6]);
    if (shock) { hands[0] = add(shoulder(-1), [0.13, -0.16, 0.06]); if (onFoot) hands[1] = add(shoulder(1), [0.13, 0.16, 0.06]); }
    const armOf = (s, pole) => { const a = shoulder(s), b = hands[(s + 1) / 2], m = joint(a, b, B.arm, B.arm, pole || [-1, s * (sit ? 0.9 : 0.35), -0.25]); return [a, m, b]; };
    const legs = feet.map((f) => { const h = at(pv, 0, f.s * B.hw, 0), a = f.p, k = joint(h, a, leg, leg, [1, f.s * (sit ? 0.18 : 0.05), 0.1]); return { ...f, h, k, a, tilt: f.a, open: dot(unit(add(a, k, -1)), e) }; });
    const rideD = 0.16, legD = (l) => (sit && ride ? rideD + 0.1 + l.s * e[1] * 0.12 : null);
    const shoe = (l, col, sole, len, r) => { const c = cos(l.tilt), s = sin(l.tilt), p = (f, u) => [l.a[0] + f * c - u * s, l.a[1] + l.s * (f > 0 ? 0.012 : 0), l.a[2] + f * s + u * c], d = legD(l); if (sole) limb([[p(-0.03, -0.026), r * 0.86], [p(len, -0.026), r * 0.86]], sole, { hi: 0, d: d == null ? dot(l.a, e) + (l.open > 0 && who !== 1 ? 0.115 : -0.03) : d - 0.02 }); limb([[p(-0.022, -0.008), r], [p(len * 0.96, -0.012), r * 0.92]], col, { d: d == null ? dot(l.a, e) + (l.open > 0 && who !== 1 ? 0.12 : -0.02) : d - 0.015 }); };

    // ---------- 影子 ----------
    const gnd = (len, wid, a, df = 0) => { g.save(); const u = v2([1, 0, 0]), v = v2([0, 1, 0]), dt = u[0] * v[1] - u[1] * v[0], p = s2([df, 0, 0]); const m = (q) => { const a1 = (q[0] * v[1] - q[1] * v[0]) / dt, b1 = (u[0] * q[1] - u[1] * q[0]) / dt; return [a1 * len * Z * u[0] + b1 * wid * Z * v[0], a1 * len * Z * u[1] + b1 * wid * Z * v[1]]; }, i = m([1, 0]), j = m([0, 1]); g.transform(i[0], i[1], j[0], j[1], p[0] - i[0] * p[0] - j[0] * p[1], p[1] - i[1] * p[0] - j[1] * p[1]); E.shadow(o.x + cd * df * Z, o.y + sd * df * Z, 1, a, o.z); g.restore(); };
    if (onFoot) { gnd([0.27, 0.27, 0.23, 0.32, 0.27, 0.22, 0.28, 0.27][who], [0.27, 0.26, 0.2, 0.3, 0.27, 0.2, 0.27, 0.22][who], 0.15); legs.forEach((l) => gnd(0.12, 0.075, 0.22 * (1 - min(0.7, l.a[2] * 4)), l.a[0] + 0.03)); } else gnd(ride === 'car' ? 0.53 : 0.5, ride === 'car' ? 0.33 : 0.17, 0.26);

    // ---------- 头部通用 ----------
    const headAt = hd.o, r = B.hr, dH = dot(headAt, e);
    const eyes = (el, gap, up, size) => { const c = '#33202c', y = up; for (const s of [-1, 1]) { if (happy) seam(el, [-1, -0.5, 0, 0.5, 1].map((k) => [s * gap + k * 0.17, y - 0.05 + (1 - k * k) * 0.14]), C(c), 0.017); else { if (shock) spot(el, s * gap, y, size * 1.5, size * 1.75, C('#fffaf0')); spot(el, s * gap, y, size * (shock ? 0.6 : 1), size * (shock ? 0.75 : 1.4), C(c)); spot(el, s * gap - 0.05, y + 0.08, size * 0.36, size * 0.42, C('#fffaf0')); } } };
    const brows = (el, gap, up, col, lw) => { const k = sad ? 0.13 : 0, y = up + (shock ? 0.12 : 0); for (const s of [-1, 1]) seam(el, [[s * (gap - 0.17), y + k], [s * (gap + 0.02), y + 0.05], [s * (gap + 0.21), y - 0.03 - k * 0.6]], C(col), lw); };
    const mouth = (el, y, col = '#b8443f') => { if (shock) spot(el, 0, y, 0.024, 0.032, C('#7c2b33')); else if (happy) patch(el, [[-0.27, y + 0.08], [0, y + 0.05], [0.27, y + 0.08], [0.15, y - 0.12], [0, y - 0.18], [-0.15, y - 0.12]], C('#8e2f38')); else seam(el, [-1, -0.5, 0, 0.5, 1].map((k) => [k * 0.2, y + (sad ? -0.06 : 0.075) * k * k]), C(col), 0.015); };
    const cheeks = (el, a, b, col) => { for (const s of [-1, 1]) spot(el, s * a, b, 0.034, 0.023, col); };
    const ears = (col, y = 0) => { for (const s of [-1, 1]) limb([[at(hd, -0.005, s * r * 1.0, y + 0.012), 0.024], [at(hd, -0.003, s * r * 0.98, y - 0.018), 0.018]], col, { hi: 0 }); };
    const hand = (p, rr = 0.032, d) => limb([[p, rr]], B.skin, { hi: 0, d });

    // ---------- 0 阿敏 ----------
    const amin = () => {
      const main = ID, deep = '#1b7a56', cream = '#fff1d2';
      legs.forEach((l) => { shoe(l, '#d5594b', '#fff3dc', 0.07, 0.031); const low = lerp(l.k, l.a, 0.84); tube([l.h, lerp(l.h, l.k, 0.5), l.k, lerp(l.k, l.a, 0.45), low], [0.07, 0.072, 0.07, 0.082, 0.098], deep, { hole: l.open, d: legD(l), hi: 0.16, on: (b) => area(b.seen(3.7, 4), C('#8fd3ab')) }); });
      lathe([ring(ch, -0.085, 0.128, 0.145), ring(ch, 0.0, 0.1, 0.116), ring(ch, 0.09, 0.074, 0.086), ring(ch, 0.2, 0.09, 0.104), ring(ch, 0.285, 0.076, 0.112), ring(ch, T - 0.02, 0.05, 0.075), ring(ch, T + 0.02, 0.036, 0.04)], main, { on: (b) => { area(b.seen(0, 0.34), C(cream)); b.line(6, 4.4, 0, 0.75, cream, 0.022); b.line(4.4, 0.2, 0.75, 1.0, cream, 0.022); area(b.seen(5.35, 6), C(cream)); } });
      limb([[at(ch, 0, 0, T), 0.036], [at(hd, 0, 0, -0.06), 0.036]], B.skin, { hi: 0 });
      ball(hd, headAt, r * 0.98, r, r * 1.03, B.hair, { hi: 0.2, sh: 0.17, on: (h) => { patch(h, [[0.05, 0.66], [0.35, 0.5], [0.68, 0.34], [0.95, 0.06], [1.06, -0.35], [0.96, -0.8], [0.5, -1.12], [0, -1.2], [-0.5, -1.12], [-0.96, -0.8], [-1.06, -0.35], [-0.95, 0.06], [-0.62, 0.36], [-0.25, 0.52]], C(B.skin)); cheeks(h, 0.68, -0.27, C('#ff9f8f')); eyes(h, 0.4, 0.02, 0.0195); brows(h, 0.4, 0.33, '#5a3a3a', 0.012); mouth(h, -0.4, '#cc3f3f'); } });
      for (const s of [-1, 1]) { const c = at(hd, -0.02, s * r * 0.8, r * 0.98); limb([[at(hd, -0.015, s * r * 0.64, r * 0.76), 0.042]], '#e4574c', { hi: 0, bias: 0.012 }); ball(hd, c, 0.06, 0.06, 0.06, B.hair, { hi: 0.25, bias: 0.03 }); }
      const L0 = armOf(-1), R0 = armOf(1);
      for (const A of [L0, R0]) { limb([[A[0], 0.05], [A[1], 0.047], [lerp(A[1], A[2], 0.68), 0.057]], main, { hi: 1.14 }); limb([[lerp(A[1], A[2], 0.75), 0.056], [lerp(A[1], A[2], 0.8), 0.055]], cream, { hi: 0, bias: 0.004 }); hand(A[2], 0.032); }
    };
    // 油纸伞
    const umbrella = (grip, ax, len, R, dome) => {
      ax = unit(add(ax, e, max(0, 0.46 - dot(ax, e)))); const V = unit(add([0, 1, 0], ax, -ax[1])), U = cross(V, ax), tip = add(grip, ax, len), n = 12, up = dot(ax, e) > 0, pt = (i, k) => { const a = (i / n) * TAU, rr = R * k; return add(add(add(tip, ax, -dome * Math.pow(k, 1.7)), U, cos(a) * rr), V, sin(a) * rr); };
      const rim = [], KS = [1, 0.8, 0.55, 0.25]; const loop = (k) => Array.from({ length: n * 2 }, (_, i) => s2(pt(i / 2, k * (i % 2 ? 0.975 : 1)))), H = hull([...loop(1), ...loop(0.7), s2(tip)]), d = e[0] > 0 ? dH - 0.06 : dH + 0.25;
      rod([add(grip, ax, -0.1), add(tip, ax, -0.03)], '#8a5a34', 0.022, e[0] > 0 ? dH - 0.05 : dH + 0.2);
      put(d, () => {
        g.beginPath(); trace(H); fill(C(ID, up ? 0.62 : 0.8));
        if (up) { const tone = [[], [], [], []]; for (let i = 0; i < n; i++) { const a = pt(i, 1), b = pt(i + 1, 1), m = pt(i + 0.5, 0.45), nn = unit(cross(add(b, a, -1), add(m, a, -1))), f = dot(nn, L) * (dot(nn, ax) < 0 ? -1 : 1); tone[f > 0.9 ? 0 : f > 0.72 ? 1 : f > 0.5 ? 2 : 3].push(i); } const seg = (list, k0, k1, c) => { if (!list.length) return; g.beginPath(); list.forEach((i) => trace([pt(i, k0), pt(i + 0.5, k0), pt(i + 1, k0), pt(i + 1, (k0 + k1) / 2), pt(i + 1, k1), pt(i, k1), pt(i, (k0 + k1) / 2)].map(s2))); fill(c); }; const ks = [1.2, 1.08, 0.95, 0.8]; tone.forEach((list, j) => seg(list, 1, 0, C(ID, ks[j]))); tone.forEach((list, j) => seg(list, 0.7, 0.5, C('#fff0cf', [1.1, 1, 0.92, 0.84][j]))); g.strokeStyle = C('#0f5a3c'); g.lineWidth = max(0.5, 0.007 * K); g.beginPath(); for (let i = 0; i < n; i++) trace([pt(i, 1), pt(i, 0.5), pt(i, 0)].map(s2), false); g.stroke(); limbNow([[add(tip, ax, -0.01), 0.026], [add(tip, ax, 0.035), 0.012]], '#8a5a34'); }
        else { area(loop(1), C('#ffe9bd')); g.strokeStyle = C('#b98a54'); g.lineWidth = max(0.5, 0.008 * K); g.beginPath(); for (let i = 0; i < n; i++) trace([pt(i, 1), tip].map(s2), false); g.stroke(); }
      }, () => trace(H));
    };
    const limbNow = (list, col) => { const cs = list.map(([p, q]) => [...s2(p), q * K]); g.beginPath(); pills(cs); fill(C(col, 0.75)); g.beginPath(); pills(cs, 0.7, -0.15, -0.18); fill(C(col, 1.1)); };

    // ---------- 1 老陈 ----------
    const chen = () => {
      const main = '#2a6bd0', vest = '#1f3f86', sp = legs.length ? legs[0].a[0] - legs[1].a[0] : 0;
      legs.forEach((l) => { shoe(l, '#2a2536', '#fff6e4', 0.078, 0.038); limb([[lerp(l.k, l.a, 0.5), 0.044], [lerp(l.k, l.a, 0.95), 0.036]], '#fff6e4', { hi: 0, d: legD(l) == null ? null : legD(l) - 0.01 }); if (sit) tube([l.h, lerp(l.h, l.k, 0.5), l.k, lerp(l.k, l.a, 0.4), lerp(l.k, l.a, 0.7)], [0.1, 0.1, 0.095, 0.095, 0.1], main, { d: legD(l) }); else tube([lerp(l.h, l.k, 0.6), l.k, lerp(l.k, l.a, 0.62)], [0.07, 0.07, 0.066], '#1f3f86', { hi: 0 }); });
      const sw = sin(wave) * 0.03 * mv, hu = 0.232 + cos(wave * 2) * 0.008 * mv, hem = { c: [-0.004 - e[0] * 0.04, pv.o[1] * 0.3 - sw * 0.6 - e[1] * 0.04, hu], U: [0.14 + abs(sp) * 0.1, sp * 0.05, e[0] * 0.06], V: [0, 0.16, sw * 0.7 + e[1] * 0.06] };
      lathe([sit ? ring(ch, -0.09, 0.16, 0.18) : hem, sit ? ring(ch, -0.03, 0.19, 0.2) : { c: lerp(hem.c, at(ch, 0.02, 0, 0), 0.5), U: [0.172 + abs(sp) * 0.05, 0, 0], V: [0, 0.188, 0] }, ring(ch, 0.04, 0.198, 0.205, 0.02), ring(ch, 0.19, 0.182, 0.196, 0.018), ring(ch, 0.31, 0.135, 0.17), ring(ch, T - 0.03, 0.08, 0.11), ring(ch, T + 0.02, 0.05, 0.055)], main, { n: 24, h0: 0.12, on: (b) => { if (!sit) { area(b.zone(0, 2.4, 0.02, 0.32), C('#1c4fa6')); area(b.seen(0, 0.13), C('#bcd8ff')); } } });
      lathe([ring(ch, 0.075, 0.212, 0.222, 0.02), ring(ch, 0.13, 0.206, 0.217, 0.018), ring(ch, 0.21, 0.186, 0.204, 0.014), ring(ch, 0.31, 0.146, 0.178), ring(ch, T - 0.035, 0.092, 0.118), ring(ch, T + 0.012, 0.058, 0.064)], vest, { n: 24, bias: 0.02, hi: 0.13, on: (b) => { area(b.seen(0, 0.3), C('#f0c560')); b.line(5, 0.3, 0, 0, '#12275c', 0.014); }, over: (b) => { for (const i of [0.9, 1.9, 2.9, 3.7]) if (dot(b.nl(i, 0), e) > 0) { const p = s2(b.at(i, 0)); g.beginPath(); g.arc(p[0], p[1], 0.018 * K, 0, TAU); fill(C('#f8cf6a')); } } });
      ears(B.skin, -0.01);
      ball(hd, headAt, r, r * 1.04, r, B.hair, { hi: 0, sh: 0.17, on: (h) => { patch(h, [[0, 0.75], [0.5, 0.66], [0.82, 0.3], [0.92, -0.1], [0.92, -0.6], [0.55, -1.05], [0, -1.15], [-0.55, -1.05], [-0.92, -0.6], [-0.92, -0.1], [-0.82, 0.3], [-0.5, 0.66]], C(B.skin)); cheeks(h, 0.66, -0.36, C('#f79b82')); brows(h, 0.42, 0.4, '#ffffff', 0.026); if (shock || happy) mouth(h, -0.66); }, over: (h) => { for (const s of [-1, 1]) spot(h, s * 0.42, 0.02, 0.056, 0.056, C('#fff6e2', 1)); eyes(h, 0.41, 0.0, 0.0165); for (const s of [-1, 1]) spot(h, s * 0.42, 0.02, 0.056, 0.056, C('#3a2c3c'), 0.013); seam(h, [[-0.08, 0.06], [0, 0.08], [0.08, 0.06]], C('#3a2c3c'), 0.013); } });
      const wh = '#fffdf6', n0 = at(hd, r * 1.0, 0, -r * 0.24);
      if (e[0] > -0.25) { limb([[n0, 0.024]], '#f0b48e', { bias: 0.02 }); for (const s of [-1, 1]) limb([[at(hd, r * 0.97, s * 0.012, -r * 0.44), 0.02], [at(hd, r * 0.86, s * 0.06, -r * 0.56), 0.018], [at(hd, r * 0.72, s * 0.095, -r * 0.78), 0.007]], wh, { hi: 0, dk: 0.86, bias: 0.02 }); limb([[at(hd, r * 0.74, 0, -r * 0.86), 0.04], [at(hd, r * 0.78, 0, -r * 1.2), 0.03], [at(hd, r * 0.76, 0, -r * 1.55), 0.006]], wh, { hi: 0, dk: 0.86, bias: 0.05 }); }
      const cap = turn(hd, at(hd, -0.012, 0, r * 0.42), 0, -0.12, 0); lathe([ring(cap, 0.012, r * 0.95, r * 0.99), ring(cap, 0.04, r * 0.94, r * 0.98), ring(cap, 0.08, r * 0.78, r * 0.82), ring(cap, 0.108, r * 0.46, r * 0.48), ring(cap, 0.118, 0.01, 0.01)], '#1d2a55', { n: 22, hi: 0.16, d: dH + 0.06, on: (b) => area(b.seen(0, 1), C(ID)) }); ball(cap, at(cap, 0, 0, 0.13), 0.024, 0.024, 0.024, '#d8402f', { d: dH + 0.09 });
      const L0 = armOf(-1), R0 = armOf(1);
      for (const A of [L0, R0]) { limb([[A[0], 0.062], [A[1], 0.06], [lerp(A[1], A[2], 0.74), 0.064]], main, { bias: 0.02 }); limb([[lerp(A[1], A[2], 0.8), 0.058]], '#fff6e4', { hi: 0, bias: 0.028 }); hand(A[2], 0.034, dot(A[2], e) + 0.035); }
    };
    const teapot = (p, k = 1) => { const c = '#a34f30', f = { ...world, o: p }; limb([[add(p, [0.05 * k, 0.005, 0.0]), 0.018 * k], [add(p, [0.095 * k, 0.005, 0.04 * k]), 0.011 * k]], c, { hi: 0, bias: 0.05 }); ball(f, p, 0.062 * k, 0.062 * k, 0.05 * k, c, { hi: 0.4, bias: 0.055 }); limb([[add(p, [0, 0, 0.052 * k]), 0.026 * k], [add(p, [0, 0, 0.07 * k]), 0.013 * k]], c, { hi: 0, bias: 0.06 }); const h = Array.from({ length: 7 }, (_, i) => add(p, [-0.045 * k - sin((i / 6) * PI) * 0.05 * k, 0, cos((i / 6) * PI) * 0.036 * k])); rod(h, c, 0.016 * k, dot(p, e) + 0.05); };

    // ---------- 2 小林 ----------
    const lin = () => {
      const main = '#e8a80f', shirt = '#ffde8c';
      legs.forEach((l) => { shoe(l, '#3a2c38', '#fff3dc', 0.076, 0.031); tube([l.h, lerp(l.h, l.k, 0.5), l.k, lerp(l.k, l.a, 0.5), lerp(l.k, l.a, 0.8)], [0.062, 0.06, 0.053, 0.052, 0.054], main, { hole: l.open, d: legD(l), on: (b) => area(b.seen(3.45, 4), C('#ffe08a')) }); });
      lathe([ring(ch, -0.06, 0.066, 0.092), ring(ch, 0.02, 0.07, 0.094), ring(ch, 0.12, 0.066, 0.086), ring(ch, 0.21, 0.07, 0.1), ring(ch, T - 0.045, 0.056, 0.092), ring(ch, T - 0.005, 0.034, 0.05), ring(ch, T + 0.02, 0.03, 0.032)], main, { on: (b) => { area(b.zone(3.1, 6, 0.8, 2.35), C(shirt)); area(b.zone(3.1, 6, -2.35, -0.8), C(shirt)); area(b.zone(4.1, 6, -0.45, 0.45), C(shirt)); area(b.zone(3.2, 6, 2.7, 3.6), C(shirt)); area(b.zone(1.7, 2.9, -0.5, 0.5), C('#ffcf4d')); area(b.seen(1.15, 1.5), C('#a3262c')); } });
      limb([[at(ch, 0, 0, T - 0.01), 0.032], [at(hd, 0, 0, -0.06), 0.033]], B.skin, { hi: 0 }); ears(B.skin, -0.012);
      ball(hd, headAt, r * 0.97, r * 0.97, r * 1.03, B.hair, { hi: 0, sh: 0.16, on: (h) => { patch(h, [[0, 0.56], [0.4, 0.56], [0.8, 0.46], [1.03, 0.12], [1.1, -0.4], [0.9, -0.85], [0.42, -1.12], [0, -1.2], [-0.42, -1.12], [-0.9, -0.85], [-1.1, -0.4], [-1.03, 0.12], [-0.8, 0.46], [-0.4, 0.56]], C(B.skin)); cheeks(h, 0.7, -0.3, C('#f7a47c')); eyes(h, 0.41, 0, 0.0195); brows(h, 0.42, 0.29, '#4a2a22', 0.019); mouth(h, -0.42); }, over: (h) => { const a = [], c0 = atan2(h.ev[1], h.ev[0]); for (let i = -12; i <= 12; i++) a.push([c0 + i * 0.13, 0.53]); seam(h, a, C('#ffd35a'), 0.042); } });
      limb([[at(hd, r * 0.98, 0, -r * 0.16), 0.017]], '#f3b689', { hi: 0, bias: 0.01 });
      // 乱发：一束束往外翘
      const flop = sin(wave * 2) * 0.012 * mv; [[0.55, 0.3, 0.9, 0.16], [0.35, -0.5, 1.0, 0.15], [-0.1, 0.75, 0.95, 0.17], [-0.1, -0.05, 1.25, 0.18], [-0.65, 0.45, 0.85, 0.17], [-0.65, -0.5, 0.8, 0.18], [-0.15, -0.85, 0.75, 0.15], [-1, 0, 0.35, 0.15]].forEach((q, i) => { const n = unit([q[0], q[1], q[2]]), a = at(hd, n[0] * r * 0.72, n[1] * r * 0.72, n[2] * r * 0.8), b = at(hd, n[0] * r * 1.1, n[1] * r * 1.1, n[2] * r * 1.12), c = at(hd, n[0] * r * 1.3 + 0.03, n[1] * r * 1.35, n[2] * r * 1.32 + 0.01 - flop); limb([[a, 0.066], [b, 0.043], [c, 0.004]], B.hair, { hi: i % 2 ? 0 : 1.12, dk: 0.8, bias: 0.03 }); });
      const kn = at(hd, -r * 0.94, -0.012, r * 0.36), fl = sin(wave * 2 + 0.8) * 0.03 * mv; for (const s of [0, 1]) limb([[kn, 0.022], [add(kn, [-0.03 - 0.04 * mv, -0.03 * s, -0.075 + fl]), 0.019], [add(kn, [-0.03 - 0.12 * mv, -0.02 - 0.05 * s, -0.17 + 0.03 * s + 0.05 * mv - fl]), 0.015]], '#ffd35a', { hi: 0, dk: 0.8 });
      for (const s of [-1, 1]) { const A = armOf(s); limb([[A[0], 0.041], [lerp(A[0], A[1], 0.9), 0.04]], shirt, { bias: 0.004 }); limb([[A[1], 0.03], [lerp(A[1], A[2], 0.7), 0.025]], B.skin, {}); limb([[lerp(A[1], A[2], 0.8), 0.029]], main, { hi: 0, bias: 0.004 }); hand(A[2], 0.031, dot(A[2], e) + 0.006); }
      // 背上的大漆刷：扁平的宽刷头，斜背着像一把剑
      const a = at(ch, -0.1, -0.12, -0.1), b = at(ch, -0.115, 0.11, T + 0.25), v = unit(add(b, a, -1)), wide = unit(add(ch.R, v, -dot(ch.R, v))), thin = cross(wide, v), q = (k) => add(b, v, k), D = dot(at(ch, -0.12, 0, T * 0.6), e) + (e[0] > 0 ? -0.05 : 0.1), hi = e[0] > 0 ? dot(q(0.1), e) - 0.08 : D + 0.3;
      const fl2 = (k, x, y) => ({ c: q(k), U: mul(thin, x), V: mul(wide, y) }), bc = '#b5322f';
      limb([[a, 0.026], [lerp(a, b, 0.5), 0.02], [q(-0.02), 0.024]], bc, { d: D });
      lathe([fl2(0.09, 0.03, 0.082), fl2(0.16, 0.034, 0.096), fl2(0.25, 0.028, 0.1), fl2(0.285, 0.016, 0.094)], '#f4e2bb', { pw: 0.75, n: 20, d: hi, hi: 0, on: (z) => { area(z.zone(1.35, 3, z.back, z.back + TAU), C('#c9302c')); z.line(0.1, 1.3, 0.75, 0.75, '#c9a877', 0.009); z.line(0.1, 1.3, 2.4, 2.4, '#c9a877', 0.009); } });
      lathe([fl2(-0.03, 0.022, 0.026), fl2(0.02, 0.032, 0.07), fl2(0.1, 0.036, 0.088)], '#e2ab3c', { pw: 0.75, n: 18, d: hi + 0.001 });
    };

    // ---------- 3 大伟 ----------
    const wei = () => {
      const main = ID, pants = '#a02c38', skin = B.skin;
      legs.forEach((l) => { const c = cos(l.tilt), s = sin(l.tilt), p = (f, u) => [l.a[0] + f * c - u * s, l.a[1] + l.s * (f > 0 ? 0.014 : 0), l.a[2] + f * s + u * c], d = legD(l); limb([[p(-0.03, -0.03), 0.037], [p(0.094, -0.032), 0.037]], '#7a4c2e', { hi: 0, d: d == null ? dot(l.a, e) - 0.03 : d - 0.02 }); limb([[p(-0.018, -0.01), 0.035], [p(0.085, -0.016), 0.032]], skin, { hi: 0, d: d == null ? dot(l.a, e) - 0.02 : d - 0.015 }); limb([[l.k, 0.054], [lerp(l.k, l.a, 0.35), 0.06], [l.a, 0.035]], skin, { d: d == null ? dot(lerp(l.k, l.a, 0.6), e) - 0.01 : d - 0.01 }); tube([l.h, lerp(l.h, l.k, 0.5), l.k, lerp(l.k, l.a, 0.22)], [0.104, 0.1, 0.086, 0.09], pants, { d, hi: 0.12, on: (b) => area(b.seen(2.45, 3), C('#ffc9a8')) }); });
      lathe([ring(ch, -0.1, 0.105, 0.15), ring(ch, 0.0, 0.098, 0.138), ring(ch, 0.12, 0.1, 0.146), ring(ch, 0.27, 0.128, 0.196), ring(ch, 0.4, 0.118, 0.218), ring(ch, T - 0.03, 0.08, 0.165), ring(ch, T + 0.02, 0.05, 0.06)], main, { n: 24, on: (b) => { area(b.zone(3.1, 6, (k) => -0.55 * k, (k) => 0.55 * k), C(skin)); b.line(3.1, 6, 0, 0.55, '#ffd9a0', 0.018); b.line(3.1, 6, 0, -0.55, '#ffd9a0', 0.018); b.line(3.1, 1.3, 0, 0, '#8f2230', 0.014); area(b.seen(0.6, 1.3), C('#ffe9c4')); } });
      const kn = at(ch, 0.1, 0.05, 0.0), sw = sin(wave) * 0.02 * mv; limb([[kn, 0.026], [add(kn, [0.02 + sw, 0.03, -0.12]), 0.02]], '#ffe9c4', { hi: 0, dk: 0.84, bias: 0.03 });
      limb([[at(ch, 0, 0, T), 0.055], [at(hd, 0, 0, -0.06), 0.05]], skin, { hi: 0 }); ears(skin, -0.02);
      ball(hd, headAt, r * 0.98, r * 1.0, r * 1.03, B.hair, { hi: 0, sh: 0.18, on: (h) => { patch(h, [[0, 0.62], [0.5, 0.58], [0.9, 0.35], [1.1, 0], [1.12, -0.5], [0.85, -0.95], [0.4, -1.12], [0, -1.18], [-0.4, -1.12], [-0.85, -0.95], [-1.12, -0.5], [-1.1, 0], [-0.9, 0.35], [-0.5, 0.58]], C(skin)); cheeks(h, 0.7, -0.34, C('#d98058')); eyes(h, 0.41, -0.03, 0.017); brows(h, 0.42, 0.24, '#2b2023', 0.03); mouth(h, -0.47, '#7a3328'); } });
      limb([[at(hd, r * 0.98, 0, -r * 0.18), 0.026]], '#cf8c5c', { hi: 0, bias: 0.01 });
      const ht = turn(hd, at(hd, -0.06 * face, 0, r * 0.66), 0, mix(0.22, -0.36, face), 0), R = 0.31; lathe([ring(ht, -0.012, R * 0.97, R * 0.97), ring(ht, 0, R, R), ring(ht, 0.075, R * 0.62, R * 0.62), ring(ht, 0.135, R * 0.3, R * 0.3), ring(ht, 0.185, 0.012, 0.012)], '#e6bf6c', { n: 26, d: dH + 0.12, sh: 0.22, hi: 0.26, cone: 1, h0: 1, h1: 4, hw: 0.24, on: (b) => { area(b.seen(1.42, 2.25), C(main)); area(b.seen(3.1, 4), C(main)); for (const i of [1, 2.7]) { const p = []; for (let x = 0; x <= 20; x++) { const f = b.back + (x / 20) * TAU; if (dot(b.nl(i, f), e) > 0) p.push(s2(b.at(i, f))); } ink(p, C('#c2933f'), 0.008); } } });
      for (const s of [-1, 1]) { const A = armOf(s, s > 0 && onFoot ? [-0.6, 1, -0.6] : null); limb([[A[0], 0.082], [lerp(A[0], A[1], 0.5), 0.07], [A[1], 0.052]], skin, { bias: 0.012 }); limb([[A[1], 0.051], [lerp(A[1], A[2], 0.35), 0.06], [A[2], 0.04]], skin, { bias: 0.004 }); hand(A[2], 0.043, dot(A[2], e) + 0.012); }
    };
    const paddle = (a, v, len) => { const q = (k) => add(a, v, k), D = dot(q(0.2), e), far = e[0] > 0 ? dot(q(len * 0.75), e) - 0.12 : dH + 0.4, wd = '#b5763c', side = unit(cross(v, unit(cross([0, 1, 0], v)))); limb([[q(-0.32), 0.021], [q(len * 0.42), 0.021]], wd, { d: D + 0.06 }); limb([[q(len * 0.4), 0.021], [q(len * 0.7), 0.022]], wd, { d: far - 0.01 }); const n = [0, 0.12, 0.35, 0.75, 0.95, 1].map((k, i) => ({ c: q(len * (0.66 + 0.34 * k)), U: mul(cross(side, v), 0.014), V: mul(side, [0.02, 0.055, 0.082, 0.088, 0.066, 0.02][i]) })); lathe(n, wd, { n: 14, d: far, on: (b) => area(b.seen(3, 5), C(ID)) }); };

    // ---------- 车 ----------
    const wheelAt = (f, rr, r2, col, spokes, d, hubCol) => { const c = [f, r2, rr], ringP = (q, n = 22) => Array.from({ length: n + 1 }, (_, i) => s2([f + sin((i / n) * TAU) * q, r2, rr + cos((i / n) * TAU) * q])); put(d, () => { ink(ringP(rr - 0.016), C('#3b3340'), 0.034); ink(ringP(rr - 0.036), C('#f1ead8'), 0.009); g.strokeStyle = C('#cfc6b8'); g.lineWidth = max(0.5, 0.0065 * K); g.beginPath(); for (let i = 0; i < spokes; i++) { const a = wave + (i / spokes) * TAU; trace([s2(c), s2([f + sin(a) * (rr - 0.036), r2, rr + cos(a) * (rr - 0.036)])], false); } g.stroke(); const k = flat(c, [[0.024, 0, 0], [0, 0, 0.024]]); g.beginPath(); oval(k); fill(C(hubCol || '#d9d2c6')); }, () => { trace(ringP(rr)); }); };
    const fat = (f, side, rr, wid, d) => { const s = side * (e[1] > 0 ? 1 : -1), n = 18, disc = (y, q) => Array.from({ length: n }, (_, i) => s2([f + sin((i / n) * TAU) * q, y, rr + cos((i / n) * TAU) * q])), y1 = side + (e[1] > 0 ? wid : -wid) / 2, y0 = side - (e[1] > 0 ? wid : -wid) / 2, H = hull([...disc(y0, rr), ...disc(y1, rr)]); put(d, () => { g.beginPath(); trace(H); fill(C('#2f2935')); area(disc(y1, rr * 0.94), C('#4a4150')); area(disc(y1, rr * 0.62), C('#f4ecda')); area(disc(y1, rr * 0.26), C(ID)); g.strokeStyle = C('#a59c98'); g.lineWidth = max(0.5, 0.012 * K); g.beginPath(); for (let i = 0; i < 5; i++) { const a = wave + (i / 5) * TAU; trace([s2([f + sin(a) * rr * 0.28, y1, rr + cos(a) * rr * 0.28]), s2([f + sin(a) * rr * 0.56, y1, rr + cos(a) * rr * 0.56])], false); } g.stroke(); }, () => trace(H)); };
    const bike = () => {
      const d = rideD + 0.1, W = 0.172, a = [-0.285, 0, W], b = [0.29, 0, W], bb = [-0.02, 0, 0.2], st = [-0.125, 0, 0.5], hdl = [0.205, 0, 0.5], tp = [0.185, 0, 0.6], dh = dot(tp, e) + (e[0] > 0 ? 0.18 : -0.28), c = ID;
      wheelAt(a[0], W, 0, c, 6, d - 0.06); wheelAt(b[0], W, 0, c, 6, d - 0.06 + e[0] * 0.03);
      const arc = (q, x0, x1) => Array.from({ length: 9 }, (_, i) => { const k = mix(x0, x1, i / 8); return [q[0] + sin(k) * (W + 0.018), 0, q[2] + cos(k) * (W + 0.018)]; });
      rod(arc(a, -1.9, 0.7), c, 0.034, d - 0.05); rod(arc(b, -1.2, 0.9), c, 0.034, d - 0.045 + e[0] * 0.03);
      rod([a, bb], c, 0.02, d - 0.03, 0); rod([a, [-0.1, 0, 0.42]], c, 0.02, d - 0.03, 0); rod([bb, st], c, 0.028, d - 0.02); rod([bb, [0.08, 0, 0.27], [0.17, 0, 0.42], hdl], c, 0.036, d - 0.01); rod([b, [0.235, 0, 0.36], hdl], c, 0.026, d - 0.012); rod([hdl, tp], '#d9d2c6', 0.022, dh - 0.03);
      rod([[-0.36, 0, 0.375], [-0.16, 0, 0.375]], '#6d5a52', 0.05, d - 0.04);
      lathe([ring(world, 0.5, 0.05, 0.04, -0.13), ring(world, 0.53, 0.085, 0.066, -0.14), ring(world, 0.55, 0.07, 0.055, -0.14)], '#5b3a30', { n: 14, d: d + 0.06, hi: 0 });
      rod([[0.13, -0.15, 0.645], [0.185, -0.11, 0.655], [0.19, 0, 0.6], [0.185, 0.11, 0.655], [0.13, 0.15, 0.645]], '#d9d2c6', 0.022, dh);
      for (const l of legs) { const p = [l.p[0] + 0.025, l.s * 0.06, l.p[2] - 0.05], q = [bb[0] + sin(wave + (l.s > 0 ? 0 : PI)) * 0.075, l.s * 0.03, bb[2] + cos(wave + (l.s > 0 ? 0 : PI)) * 0.075]; rod([[bb[0], l.s * 0.028, bb[2]], q, [q[0], l.s * 0.085, q[2]]], '#8d8590', 0.017, d + l.s * e[1] * 0.05, 0); }
      const bk = [0.315, 0, 0.44]; lathe([ring(world, bk[2] - 0.03, 0.055, 0.075, bk[0]), ring(world, bk[2] + 0.09, 0.075, 0.1, bk[0] + 0.01)], '#c79a5b', { n: 16, pw: 0.7, d: dot(bk, e) + (e[0] > 0 ? 0.1 : -0.2), hi: 0, on: (q) => { q.line(0.35, 0.35, q.back, q.back + TAU, '#9c7038', 0.008); area(q.seen(0.82, 1), C('#8a5a34')); }, over: () => { const p = Array.from({ length: 16 }, (_, i) => { const a1 = (i / 16) * TAU, s = (v) => Math.sign(v) * Math.pow(abs(v), 0.7); return s2([bk[0] + 0.01 + s(cos(a1)) * 0.062, s(sin(a1)) * 0.085, bk[2] + 0.09]); }); area(p, C('#6d4a2c')); } });
      if (who === 1) teapot([bk[0] + 0.01, 0, bk[2] + 0.1], 0.95);
    };
    const scooter = () => {
      const d = rideD + 0.06, c = ID, W = 0.105, dh = dot([0.2, 0, 0.6], e) + (e[0] > 0 ? 0.12 : -0.22), dn = '#3b3340', f = e[0] > 0 ? 1 : -1;
      fat(-0.33, 0, W, 0.075, d - 0.1); fat(0.33, 0, W, 0.075, d - 0.1 + f * 0.02);
      lathe([ring(world, 0.11, 0.17, 0.07, 0.06), ring(world, 0.15, 0.2, 0.105, 0.05), ring(world, 0.18, 0.2, 0.108, 0.05)], c, { pw: 0.55, d: d - 0.04, hi: 0, over: (q) => { const p = Array.from({ length: 16 }, (_, i) => { const a1 = (i / 16) * TAU, s = (v) => Math.sign(v) * Math.pow(abs(v), 0.55); return s2([0.05 + s(cos(a1)) * 0.17, s(sin(a1)) * 0.085, 0.18]); }); area(p, C('#5a5060')); } });
      lathe([ring(world, 0.13, 0.14, 0.075, -0.25), ring(world, 0.2, 0.2, 0.105, -0.25), ring(world, 0.31, 0.2, 0.11, -0.25), ring(world, 0.4, 0.17, 0.095, -0.235), ring(world, 0.425, 0.14, 0.08, -0.23)], c, { pw: 0.75, n: 22, d: d - 0.03, on: (q) => { area(q.zone(2.2, 2.75, q.back, q.back + TAU), C('#fff0d2')); } });
      if (e[0] < 0.2) ball(world, [-0.44, 0, 0.3], 0.02, 0.05, 0.028, '#e8443a', { d: d + 0.0, hi: 0.4 });
      lathe([ring(world, 0.415, 0.15, 0.082, -0.225), ring(world, 0.45, 0.17, 0.095, -0.225), ring(world, 0.475, 0.15, 0.08, -0.225)], '#4a2f33', { pw: 0.8, n: 20, d: d + 0.05, hi: 0.18 });
      const sh = (u, a, b, x) => ring(world, u, a, b, x); lathe([sh(0.13, 0.05, 0.075, 0.255), sh(0.22, 0.05, 0.125, 0.25), sh(0.38, 0.045, 0.135, 0.225), sh(0.52, 0.04, 0.1, 0.2), sh(0.585, 0.035, 0.07, 0.19)], c, { pw: 0.8, n: 22, d: e[0] > 0 ? d + 0.2 : d - 0.05, on: (q) => { area(q.zone(0.6, 3.4, -0.28, 0.28), C('#fff0d2')); } });
      lathe([ring(world, 0.17, 0.02, 0.03, 0.44), ring(world, 0.215, 0.075, 0.045, 0.355), ring(world, 0.225, 0.05, 0.035, 0.33)], c, { n: 14, d: d - 0.05 + f * 0.05, hi: 0 });
      rod([[0.185, 0, 0.57], [0.175, 0, 0.66]], dn, 0.045, dh - 0.03, 0); ball(world, [0.205, 0, 0.655], 0.05, 0.075, 0.042, c, { d: dh + 0.01 }); if (e[0] > -0.1) ball(world, [0.248, 0, 0.655], 0.018, 0.04, 0.03, '#fff3b8', { d: dh + 0.02, hi: 0.6 });
      rod([[0.15, -0.165, 0.67], [0.185, -0.07, 0.665], [0.185, 0.07, 0.665], [0.15, 0.165, 0.67]], dn, 0.026, dh);
      for (const s of [-1, 1]) { rod([[0.18, s * 0.11, 0.67], [0.19, s * 0.165, 0.76]], dn, 0.01, dh - 0.005, 0); ball(world, [0.19, s * 0.175, 0.775], 0.012, 0.032, 0.024, s2([0, 1, 0]) && '#dfeaea', { d: dh - 0.004, hi: 0, sh: 0.3 }); }
      if (who === 1) teapot([0.1, 0, 0.24], 0.9);
    };
    const car = () => {
      const c = ID, d0 = 0.1, cream = '#fff0d2', nr = e[1] > 0 ? 1 : -1, ff = e[0] > 0 ? 1 : -1, W = 0.1, bodyD = 0.2;
      for (const f of [-0.28, 0.285]) { fat(f, -nr * 0.2, W, 0.07, 0.02); fat(f, nr * 0.215, W, 0.07, bodyD + 0.03); }
      lathe([ring(world, 0.075, 0.4, 0.17), ring(world, 0.13, 0.455, 0.215), ring(world, 0.22, 0.465, 0.225), ring(world, 0.29, 0.44, 0.215), ring(world, 0.325, 0.4, 0.195)], c, { pw: 0.62, n: 28, d: bodyD, h1: 3.4, on: (q) => { area(q.seen(1.7, 2.1), C(cream)); } });
      // 引擎盖和后厢
      lathe([ring(world, 0.24, 0.02, 0.05, 0.465), ring(world, 0.25, 0.1, 0.12, 0.35), ring(world, 0.27, 0.17, 0.14, 0.27), ring(world, 0.345, 0.15, 0.11, 0.24), ring(world, 0.375, 0.1, 0.06, 0.22)].reverse(), c, { n: 22, d: bodyD + 0.05 + ff * 0.01 });
      ball(world, [-0.33, 0, 0.29], 0.15, 0.18, 0.095, c, { d: bodyD + 0.05 - ff * 0.01, hi: 0.2 });
      for (const f of [-0.28, 0.285]) for (const s of [-1, 1]) ball(world, [f, s * 0.2, 0.17], 0.135, 0.062, 0.105, c, { d: s === nr ? bodyD + 0.04 : bodyD - 0.02, hi: 0.26, over: s === nr ? (el) => { const p = Array.from({ length: 18 }, (_, i) => s2([f + sin((i / 18) * TAU) * 0.1, s * 0.24, 0.1 + cos((i / 18) * TAU) * 0.1])); area(p, C('#2f2935')); } : null });
      parts.filter((p) => p.d === bodyD + 0.03).forEach((p) => { p.d = bodyD + 0.045; });
      // 座舱
      const box = (x0, x1, y, u, m = 20) => Array.from({ length: m }, (_, i) => { const a = (i / m) * TAU, s = (v) => Math.sign(v) * Math.pow(abs(v), 0.6); return s2([(x0 + x1) / 2 + s(cos(a)) * (x1 - x0) / 2, s(sin(a)) * y, u]); });
      put(bodyD + 0.06, () => { area(box(-0.27, 0.12, 0.172, 0.335), C(cream)); area(box(-0.25, 0.1, 0.15, 0.335), C('#5b3a3c')); });
      lathe([ring(world, 0.31, 0.03, 0.15, -0.25), ring(world, 0.4, 0.045, 0.165, -0.265), ring(world, 0.49, 0.045, 0.155, -0.28), ring(world, 0.525, 0.02, 0.11, -0.285)], '#b06a45', { pw: 0.8, n: 22, on: (q) => area(q.seen(2, 2.35), C(cream)), d: e[0] > 0 ? bodyD + 0.065 : dH - 0.03, hi: 0 });
      const wd = dot([0.12, 0, 0.45], e) + (e[0] > 0 ? 0.2 : -0.12), ws2 = [[0.125, -0.16, 0.33], [0.095, -0.145, 0.5], [0.095, 0.145, 0.5], [0.125, 0.16, 0.33]].map(s2);
      put(wd, () => { area(ws2, 'rgba(226,244,248,.34)'); ink([...ws2, ws2[0]], C('#f6efe0'), 0.02); });
      rod(Array.from({ length: 13 }, (_, i) => [0.075 + cos((i / 12) * TAU) * 0.025, sin((i / 12) * TAU) * 0.075, 0.47 + cos((i / 12) * TAU) * 0.05]), '#3b3340', 0.016, wd - 0.01, 0);
      if (e[0] > -0.05) { for (const s of [-1, 1]) { ball(world, [0.42, s * 0.125, 0.275], 0.045, 0.042, 0.042, '#f6efe0', { d: bodyD + 0.075, hi: 0, over: (el) => spot(el, 0, 0.1, 0.03, 0.03, C('#ffe58a')) }); } ball(world, [0.462, 0, 0.2], 0.022, 0.062, 0.05, '#f6efe0', { d: bodyD + 0.07, hi: 0, over: (el) => { for (const k of [-0.5, 0, 0.5]) seam(el, [[k, 0.7], [k, 0.2], [k, -0.3], [k, -0.7]], C('#6d6270'), 0.008); } }); }
      else { ball(world, [-0.475, 0, 0.255], 0.03, 0.085, 0.085, '#4a4150', { d: bodyD + 0.08, hi: 0, over: (el) => spot(el, PI, 0.1, 0.045, 0.045, C(cream)) }); for (const s of [-1, 1]) ball(world, [-0.45, s * 0.16, 0.23], 0.02, 0.026, 0.026, '#ff6a4d', { d: bodyD + 0.078, hi: 0.4 }); }
      const bump = (f) => Array.from({ length: 9 }, (_, i) => { const a = mix(-1.1, 1.1, i / 8); return [f * (0.39 + cos(a) * 0.08), sin(a) * 0.215, 0.12]; }); rod(bump(ff), '#e9e2d4', 0.028, bodyD + 0.085); 
    };

    // ---------- 路人 4..7：只走路，按 Z 整体缩小 ----------
    const dB = dot(at(ch, 0, 0, T * 0.5), e), V1 = e[1] > 0 ? 1 : -1, V0 = e[0] > 0 ? 1 : -1;
    // 方块：看得见的三个面。tone 可单独给 [前后, 左右, 上下] 面的颜色，deco(轴, 面上取点) 画花纹
    const slab = (f, c, a, b, h, col, q = {}) => {
      const V = [mul(f.F, a), mul(f.R, b), mul(f.U, h)], sg = V.map((v) => (dot(v, e) > 0 ? 1 : -1)), nn = V.map((v, i) => mul(unit(v), sg[i])), face = (i) => (u, v) => s2(add(add(add(c, V[i], sg[i]), V[(i + 1) % 3], u), V[(i + 2) % 3], v)), quad = (i) => { const p = face(i); return [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)]; };
      put(q.d == null ? dot(c, e) + (q.bias || 0) : q.d, () => { for (let i = 0; i < 3; i++) { if (dot(nn[i], e) < 0.03) continue; area(quad(i), C((q.tone && q.tone[i]) || col, round((0.86 + 0.28 * dot(nn[i], L)) * 40) / 40)); q.deco && q.deco(i, face(i)); } }, () => { for (let i = 0; i < 3; i++) trace(quad(i)); });
    };
    const strands = (list, col, lw, d) => { const q = list.map((l) => l.map(s2)); put(d, () => { g.strokeStyle = C(col); g.lineWidth = max(0.6, lw * K); g.lineCap = g.lineJoin = 'round'; g.beginPath(); q.forEach((l) => trace(l, false)); g.stroke(); }); };
    const hoop = (b, i, col, lw) => { const p = []; for (let x = 0; x <= 24; x++) { const f = b.back + (x / 24) * TAU; if (dot(b.nl(i, f), e) > 0) p.push(s2(b.at(i, f))); } ink(p, C(col), lw); };
    const scowl = (el, gap, up, col, lw) => { for (const s of [-1, 1]) seam(el, [[s * (gap - 0.24), up - 0.1 + (shock ? 0.2 : 0)], [s * gap, up + 0.04 + (shock ? 0.1 : 0)], [s * (gap + 0.24), up + 0.12]], C(col), lw); };
    const grin = (el, y, k = 1) => { if (shock || sad) return mouth(el, y); patch(el, [[-0.36 * k, y + 0.12], [0, y + 0.04], [0.36 * k, y + 0.12], [0.24 * k, y - 0.13], [0, y - 0.22], [-0.24 * k, y - 0.13]], C('#8e3a3c')); patch(el, [[-0.28 * k, y + 0.08], [0, y + 0.02], [0.28 * k, y + 0.08], [0.2 * k, y - 0.02], [0, y - 0.07], [-0.2 * k, y - 0.02]], C('#fffaf0')); };
    // 元宝：两头翘的船形加一个圆肚；筐是吊着的，长边总差不多横对镜头，剪影才认得出
    const ingot = (p, k, d) => {
      const n = 20, ff = turn(world, p, atan2(e[1], e[0]) + 0.3, 0, 0), ccw = (q) => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - a[1] * b[0]; } return s < 0 ? q.reverse() : q; }, loop = (fn) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; const v = mul(fn(sin(a), cos(a)), k); return s2(at(ff, v[0], v[1], v[2])); });
      const rim = loop((x, y) => [x * 0.075 * (1 - 0.3 * y * y), y * 0.165, 0.0 + 0.105 * y * y]), base = loop((x, y) => [x * 0.045, y * 0.085, -0.06]), shell = () => { trace(ccw(base.slice())); for (let i = 0; i < n; i++) trace(ccw([base[i], base[(i + 1) % n], rim[(i + 1) % n], rim[i]])); };
      put(d, () => { g.beginPath(); shell(); fill(C('#cf9f45')); area(rim, C('#f8de90')); }, () => { shell(); trace(rim); });
      ball(ff, add(p, [0, 0, 0.035 * k]), 0.055 * k, 0.075 * k, 0.055 * k, '#f0c860', { d: d + 0.0005, hi: 0.55 });
    };

    // ---------- 4 送财依伯：圆滚滚的邻家老伯，扁担挑两筐元宝 ----------
    const bo = () => {
      const coat = '#e2c180', cream = '#fff4dc', trim = '#b08a52', skin = B.skin, pole = at(ch, 0, 0.172, T + 0.02), bz = sin(wave * 2 + 0.6) * 0.02 * mv, bar = (k) => add(pole, [k * 0.47, 0, 0.012 - 0.07 * k * k + abs(k) * bz]);
      hands[1] = add(bar(0.42), [0, 0.012, -0.012]);
      legs.forEach((l) => { shoe(l, '#6a5140', '#fff3dc', 0.074, 0.037); limb([[lerp(l.k, l.a, 0.5), 0.04], [lerp(l.k, l.a, 0.95), 0.034]], skin, { hi: 0 }); tube([l.h, lerp(l.h, l.k, 0.6), l.k, lerp(l.k, l.a, 0.62)], [0.09, 0.09, 0.084, 0.09], '#f0e0bd', { hi: 0.12, on: (b) => area(b.seen(2.5, 3), C('#d3bb8c')) }); });
      lathe([ring(ch, -0.1, 0.165, 0.178), ring(ch, 0.0, 0.2, 0.208, 0.012), ring(ch, 0.1, 0.212, 0.216, 0.022), ring(ch, 0.21, 0.19, 0.2, 0.016), ring(ch, 0.32, 0.138, 0.172), ring(ch, T - 0.03, 0.084, 0.114), ring(ch, T + 0.02, 0.052, 0.058)], coat, { n: 24, d: dB, on: (b) => { area(b.zone(0, 6, (k) => -0.5 + 0.3 * k, (k) => 0.5 - 0.3 * k), C(cream)); area(b.seen(0, 0.42), C(trim)); area(b.seen(4.7, 6), C(cream)); for (const s of [-1, 1]) b.line(0, 6, s * 0.5, s * 0.2, trim, 0.018); for (const i of [1.2, 2.2, 3.2, 4.1]) b.line(i, i, -0.11, 0.11, '#d6b985', 0.02); const coin = (n, ri, rf, a0) => Array.from({ length: n }, (_, i) => [3.05 + sin(a0 + (i / n) * TAU) * ri, PI + cos(a0 + (i / n) * TAU) * rf]); if (dot(b.nl(3.05, PI), e) > 0.25) { area(coin(16, 0.8, 0.5, 0).map(([i, f]) => s2(b.at(i, f))), C('#c39a58')); area(coin(16, 0.62, 0.39, 0).map(([i, f]) => s2(b.at(i, f))), C('#f3dfae')); area(coin(4, 0.3, 0.19, PI / 4).map(([i, f]) => s2(b.at(i, f))), C('#c39a58')); } } });
      ears(skin, -0.01);
      ball(hd, headAt, r, r * 1.07, r * 0.98, skin, { hi: 0.42, sh: 0.17, on: (h) => { patch(h, [[1.42, 0.12], [2.0, 0.3], [PI, 0.36], [TAU - 2.0, 0.3], [TAU - 1.42, 0.12], [TAU - 1.5, -0.32], [TAU - 2.2, -0.35], [PI, -0.35], [2.2, -0.35], [1.5, -0.32]], C('#fbf6ea'), true); cheeks(h, 0.72, -0.24, C('#f58f78')); if (shock || sad) eyes(h, 0.4, 0.05, 0.018); else for (const s of [-1, 1]) seam(h, [-1, -0.5, 0, 0.5, 1].map((k) => [s * 0.42 + k * 0.19, 0.0 + (1 - k * k) * 0.16]), C('#33202c'), 0.018); brows(h, 0.42, 0.38, '#fffdf6', 0.03); grin(h, -0.4); } });
      for (const s of [-1, 1]) limb([[at(hd, -0.02, s * r * 0.98, r * 0.3), 0.036], [at(hd, -0.05, s * r * 1.04, r * 0.02), 0.032]], '#fbf6ea', { hi: 0, dk: 0.86, d: dH + s * V1 * 0.03 });
      if (e[0] > -0.3) limb([[at(hd, r * 1.0, 0, -r * 0.12), 0.027]], '#f2ab8c', { hi: 0, bias: 0.02 });
      // 扁担和两只箩筐
      rod([-1, -0.6, -0.2, 0.2, 0.6, 1].map(bar), '#a87a48', 0.036, dH + (e[1] > 0 ? 0.04 : -0.06));
      for (const s of [-1, 1]) { const top = bar(s * 0.95), c = [top[0] + s * 0.005 - cos(wave * 2) * 0.012 * mv, top[1] - 0.02, 0.27 + bz], f = { ...world, o: c }, d = dot(add(c, [0, 0, 0.1]), e) + (s * V0 > 0 ? 0.12 : -0.1), up = (a) => at(f, cos(a) * 0.125, sin(a) * 0.125, 0.14);
        strands([0.8, 2.36, 3.94, 5.5].map((a) => [top, up(a)]), '#8d6b45', 0.011, d - 0.002);
        lathe([ring(f, 0, 0.085, 0.085), ring(f, 0.05, 0.115, 0.115), ring(f, 0.115, 0.13, 0.13), ring(f, 0.145, 0.134, 0.134)], '#bd9560', { n: 20, d, hi: 0, on: (b) => { area(b.seen(2, 3), C('#94703f')); b.line(1, 1, b.back, b.back + TAU, '#94703f', 0.01); }, over: () => area(Array.from({ length: 18 }, (_, i) => s2(at(f, cos((i / 18) * TAU) * 0.118, sin((i / 18) * TAU) * 0.118, 0.146))), C('#7a5a36')) });
        ingot(add(c, [0, 0, 0.175]), 1.0, d + 0.001); }
      for (const s of [-1, 1]) { const A = armOf(s, s > 0 ? [0.2, 1, -0.7] : null); const hq = s > 0 ? dH + (e[1] > 0 ? 0.05 : -0.05) : dot(A[2], e) + 0.03, sd3 = s > 0 ? hq - 0.012 : null; limb([[A[0], 0.062], [A[1], 0.06], [lerp(A[1], A[2], 0.6), 0.064]], coat, { bias: 0.02, d: sd3 }); limb([[lerp(A[1], A[2], 0.64), 0.06], [lerp(A[1], A[2], 0.7), 0.058]], trim, { hi: 0, bias: 0.026, d: sd3 && sd3 + 0.0001 }); hand(A[2], 0.037, hq); }
    };

    // ---------- 5 讨债先生：细高长衫、扁平黑帽，摊着账本、夹着算盘 ----------
    const zhai = () => {
      const gown = '#7b7391', dark = '#4a4360', ink2 = '#2f2a3c', skin = B.skin, sp = legs[0].a[0] - legs[1].a[0], nod = sin(wave * 2) * 0.005 * mv;
      const bk = at(ch, 0.24, -0.035, 0.235 + nod); hands[0] = add(bk, [-0.03, -0.09, -0.03]); hands[1] = at(ch, 0.1, 0.17, 0.1);
      legs.forEach((l) => { shoe(l, '#2a2433', '#e9e0d4', 0.084, 0.032); limb([[lerp(l.k, l.a, 0.6), 0.034], [lerp(l.k, l.a, 0.95), 0.03]], '#e9e0d4', { hi: 0 }); });
      const hem = { c: [-0.002 - e[0] * 0.03, -e[1] * 0.03, 0.135], U: [0.115 + abs(sp) * 0.26, sp * 0.04, e[0] * 0.045], V: [0, 0.125, e[1] * 0.045] };
      lathe([hem, { c: lerp(hem.c, at(ch, 0, 0, 0), 0.5), U: [0.108 + abs(sp) * 0.1, 0, 0], V: [0, 0.118, 0] }, ring(ch, 0.0, 0.096, 0.112), ring(ch, 0.16, 0.08, 0.098), ring(ch, T - 0.13, 0.084, 0.116), ring(ch, T - 0.03, 0.058, 0.094), ring(ch, T + 0.02, 0.043, 0.048), ring(ch, T + 0.06, 0.04, 0.044)], gown, { n: 22, d: dB - 0.02, h0: 0.12, h1: 4, on: (b) => { area(b.zone(0, 1.6, 1.2, 1.5), C(dark)); area(b.zone(0, 1.6, -1.5, -1.2), C(dark)); area(b.seen(0, 0.12), C(dark)); area(b.seen(6, 7), C(dark)); b.line(6, 4.2, 0, 1.0, dark, 0.014); b.line(4.2, 0, 1.0, 1.25, dark, 0.014); } });
      ears(skin, -0.02);
      ball(hd, headAt, r * 0.9, r * 0.86, r * 1.24, B.hair, { hi: 0, sh: 0.2, on: (h) => { patch(h, [[0, 0.7], [0.6, 0.6], [1.0, 0.3], [1.1, -0.2], [1.05, -0.7], [0.6, -1.15], [0, -1.25], [-0.6, -1.15], [-1.05, -0.7], [-1.1, -0.2], [-1.0, 0.3], [-0.6, 0.6]], C(skin)); for (const s of [-1, 1]) { patch(h, [[s * 0.75, -0.2], [s * 0.95, -0.3], [s * 0.8, -0.75], [s * 0.62, -0.6]], C('#c9a886')); if (shock) spot(h, s * 0.4, 0.06, 0.024, 0.024, C('#fffaf0')); spot(h, s * 0.4, 0.05, 0.019, shock ? 0.012 : 0.011, C('#2c2030')); } scowl(h, 0.4, 0.2, '#2c2030', 0.02); if (shock) mouth(h, -0.72); else seam(h, [[-0.24, -0.8], [0, -0.7], [0.24, -0.8]], C('#7c4038'), 0.015); }, over: (h) => { for (const s of [-1, 1]) seam(h, [[s * 0.06, -0.42], [s * 0.32, -0.48], [s * 0.5, -0.72], [s * 0.54, -0.98]], C('#2c2030'), 0.012); } });
      if (e[0] > -0.35) limb([[at(hd, r * 0.88, 0, r * 0.12), 0.013], [at(hd, r * 1.04, 0, -r * 0.24), 0.021]], '#d3af8b', { hi: 0, d: dH + 0.02 });
      const ht = turn(hd, at(hd, -0.02 * face, 0, r * 0.78), 0, mix(0.1, -0.26, face), 0); lathe([ring(ht, -0.008, 0.21, 0.21), ring(ht, 0.006, 0.222, 0.222), ring(ht, 0.016, 0.212, 0.212)], ink2, { n: 26, d: dH + 0.06, sh: 0, hi: 0 }); lathe([ring(ht, 0.012, 0.126, 0.122), ring(ht, 0.075, 0.12, 0.116), ring(ht, 0.092, 0.104, 0.1), ring(ht, 0.094, 0.01, 0.01)], '#3b354b', { n: 22, d: dH + 0.061, hi: 0.2, on: (b) => area(b.seen(0, 0.55), C('#8a7fa0')) });
      // 算盘夹在右臂下
      const af = turn(ch, at(ch, -0.03, 0.128, 0.13), 0.05, 0.16, 0), bd = dB + (e[0] > -0.05 ? 0.2 : -0.12), ad = e[1] > 0 ? dB + 0.06 : min(dB - 0.06, bd - 0.02);
      slab(af, af.o, 0.235, 0.018, 0.082, '#6e4a34', { d: ad, deco: (i, p) => { if (i !== 1) return; const m = (z, x) => p(z, x); area([m(-0.76, -0.9), m(0.76, -0.9), m(0.76, 0.9), m(-0.76, 0.9)], C('#e6d6b4')); g.strokeStyle = C('#6e4a34'); g.lineWidth = max(0.6, 0.012 * K); g.beginPath(); trace([m(0.28, -0.9), m(0.28, 0.9)], false); g.stroke(); g.strokeStyle = C('#3a2a30'); g.lineWidth = 0.036 * K; g.lineCap = 'round'; g.beginPath(); for (let k = -3; k <= 3; k++) for (const z of [0.55, -0.12 - (k & 1) * 0.1, -0.54]) { const a = m(z, k * 0.25 - 0.012), b = m(z, k * 0.25 + 0.012); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke(); } });
      // 摊开的大账本
      const bf = turn(world, bk, 0, -0.2, 0);
      for (const s of [-V1, V1]) { const q = turn(bf, bk, 0, 0, -s * 0.16), c = at(q, 0, s * 0.092, 0); slab(q, c, 0.135, 0.092, 0.009, '#3f3650', { d: bd + s * V1 * 0.001 }); slab(q, at(q, 0, s * 0.088, 0.022), 0.122, 0.084, 0.014, '#fbf1d9', { d: bd + s * V1 * 0.001 + 0.0005, deco: (i, p) => { if (i !== 2) return; g.strokeStyle = C('#8d7f86'); g.lineWidth = max(0.5, 0.009 * K); g.beginPath(); for (const v of [-0.6, -0.2, 0.2, 0.6]) trace([p(-0.72, v), p(v > 0.4 ? 0.1 : 0.72, v)], false); g.stroke(); } }); }
      for (const s of [-1, 1]) { const A = armOf(s, s > 0 ? [-1, 0.7, -0.3] : [-0.5, -0.7, -1]); limb([[A[0], 0.044], [A[1], 0.045], [lerp(A[1], A[2], 0.72), 0.056]], gown, { bias: s > 0 ? 0.05 : 0.01 }); limb([[lerp(A[1], A[2], 0.76), 0.055]], '#e9e0d4', { hi: 0, bias: s > 0 ? 0.052 : 0.012 }); hand(A[2], 0.029, s > 0 ? null : bd - 0.002); }
    };

    // ---------- 6 包工头：矮壮、藤帽、卷袖，肩扛木板、手拿抹刀 ----------
    const gong = () => {
      const work = '#728e8b', deep = '#506966', skin = B.skin, pl = at(ch, -0.03, 0.205, T + 0.05);
      hands[1] = add(pl, [0.18, 0.035, -0.055]);
      legs.forEach((l) => { shoe(l, '#6b5140', '#3f3436', 0.08, 0.041); tube([l.h, lerp(l.h, l.k, 0.5), l.k, lerp(l.k, l.a, 0.45), lerp(l.k, l.a, 0.78)], [0.09, 0.088, 0.08, 0.078, 0.082], deep, { hi: 0.12, on: (b) => area(b.seen(3.35, 4), C('#8ba3a4')) }); });
      lathe([ring(ch, -0.1, 0.14, 0.162), ring(ch, 0.0, 0.152, 0.17, 0.008), ring(ch, 0.12, 0.158, 0.178, 0.014), ring(ch, 0.25, 0.146, 0.19, 0.006), ring(ch, 0.34, 0.116, 0.182), ring(ch, T - 0.03, 0.078, 0.13), ring(ch, T + 0.02, 0.05, 0.058)], work, { n: 24, d: dB, on: (b) => { area(b.zone(4.2, 6, (k) => -0.42 * k, (k) => 0.42 * k), C('#eadfc6')); b.line(4.2, 1.3, 0, 0, '#46595e', 0.014); for (const s of [-1, 1]) area(b.zone(2.7, 3.7, s * 0.62 - 0.2, s * 0.62 + 0.2), C(deep)); area(b.seen(0.7, 1.35), C('#7d5a40')); area(b.zone(0.6, 1.45, -0.14, 0.14), C('#d9cba6')); } });
      lathe([ring(ch, T - 0.06, 0.092, 0.122, 0.006), ring(ch, T - 0.015, 0.09, 0.106, 0.008), ring(ch, T + 0.02, 0.06, 0.068)], '#c9ab7c', { d: dB + 0.02, hi: 0, sh: 0.2 }); if (e[0] > -0.2) limb([[at(ch, 0.1, -0.085, T - 0.07), 0.026], [at(ch, 0.146, -0.095, T - 0.17), 0.029]], '#c9ab7c', { hi: 0, dk: 0.8, d: dB + V0 * 0.03 });
      ears(skin, -0.02);
      ball(hd, headAt, r * 0.99, r * 1.04, r, B.hair, { hi: 0, sh: 0.18, on: (h) => { patch(h, [[0, 0.62], [0.5, 0.58], [0.95, 0.35], [1.12, 0], [1.14, -0.5], [0.85, -0.95], [0.4, -1.15], [0, -1.2], [-0.4, -1.15], [-0.85, -0.95], [-1.14, -0.5], [-1.12, 0], [-0.95, 0.35], [-0.5, 0.58]], C(skin)); cheeks(h, 0.74, -0.26, C('#e08a68')); eyes(h, 0.4, 0.0, 0.0185); brows(h, 0.42, 0.27, '#3a2a26', 0.03); grin(h, -0.44, 0.85); } });
      if (e[0] > -0.3) limb([[at(hd, r * 1.0, 0, -r * 0.14), 0.027]], '#dd9a72', { hi: 0, bias: 0.01 });
      const ht = turn(hd, at(hd, -0.02 * face, 0, r * 0.42), 0, mix(0.1, -0.22, face), 0), R = r * 1.1; lathe([ring(ht, -0.012, R * 1.24, R * 1.2, 0.012), ring(ht, 0.006, R * 1.22, R * 1.18, 0.012), ring(ht, 0.014, R, R), ring(ht, 0.075, R * 0.94, R * 0.94), ring(ht, 0.125, R * 0.68, R * 0.68), ring(ht, 0.15, R * 0.3, R * 0.3), ring(ht, 0.155, 0.01, 0.01)], '#e3d0a4', { n: 24, d: dH + 0.07, hi: 0.34, h0: 2.2, h1: 5, on: (b) => { hoop(b, 2.35, deep, 0.026); hoop(b, 3.5, '#c4ab78', 0.009); for (const f of [0, 1]) b.line(2.6, 6, f * PI, f * PI, '#b79d6c', 0.02); }, sh: 0.2 });
      // 一捆木板扛在右肩
      const pf = turn(world, pl, 0.05, 0.19 + sin(wave * 2) * 0.012 * mv, 0), pd = dH + (e[1] > 0 ? 0.09 : -0.05), cols = ['#d2ad7a', '#c59c66', '#dbb988', '#cda470'];
      [[0, -0.046, 0, 0.5], [0, 0.046, 0, 0.47], [0.03, -0.044, 0.04, 0.47], [-0.02, 0.046, 0.04, 0.5]].forEach(([a, b, u, len], i) => slab(pf, at(pf, a, b, u), len, 0.043, 0.0175, cols[i], { d: pd + (b * V1 > 0 ? 0.002 : 0) + (u ? 0.001 : 0) + i * 1e-5, tone: ['#f0d9ad'] }));
      strands([-0.3, 0.32].map((a) => [[-0.092, -0.02], [-0.092, 0.06], [0.092, 0.06], [0.092, -0.02]].map(([b, u]) => at(pf, a, b, u)).filter((_, i) => (e[1] > 0 ? i > 0 : i < 3))), '#7d5a40', 0.018, pd + 0.004);
      for (const s of [-1, 1]) { const A = armOf(s, s > 0 ? [0.1, 1, -0.6] : null); limb([[A[0], 0.07], [lerp(A[0], A[1], 0.8), 0.066]], work, { bias: 0.014 }); limb([[lerp(A[0], A[1], 0.84), 0.068], [lerp(A[0], A[1], 0.98), 0.066]], '#8ba3a4', { hi: 0, bias: 0.018 }); limb([[A[1], 0.045], [lerp(A[1], A[2], 0.4), 0.05], [A[2], 0.036]], skin, { bias: 0.006 }); hand(A[2], 0.039, s > 0 ? pd - 0.001 : dot(A[2], e) + 0.012); }
      // 抹刀
      const h = hands[0], v = unit([0.8, -0.1, -0.35]), w1 = unit(cross(v, [0, 0, 1])), q = (k, x) => s2(add(add(h, v, k), w1, x)), td = dot(h, e) + 0.02; limb([[add(h, v, -0.05), 0.018], [add(h, v, 0.06), 0.016]], '#8a5a34', { hi: 0, d: td - 0.012 }); const bl = [q(0.07, -0.055), q(0.07, 0.055), q(0.24, 0)]; put(td + 0.001, () => { area(bl, C('#aeb9bd')); area([bl[0], s2(add(h, v, 0.07)), bl[2]], C('#e4eaea')); }, () => trace(bl));
    };

    // ---------- 7 扒手：猫着腰、帽檐压低、蒙着面巾，背小包袱 ----------
    const pa = () => {
      const coat = '#5a4640', dark = '#43373a', skin = B.skin, scarf = '#9d8797', sack = '#c0a981', slink = sin(wave) * 0.03 * mv;
      hands[1] = add(shoulder(1), [0.27 + slink, -0.02, -0.02 + sin(t * 2.3) * 0.012]); hands[0] = at(ch, 0.075, -0.1, T - 0.03);
      legs.forEach((l) => { shoe(l, '#2b2428', '#6d5d58', 0.074, 0.031); tube([l.h, lerp(l.h, l.k, 0.5), l.k, lerp(l.k, l.a, 0.45), lerp(l.k, l.a, 0.84)], [0.072, 0.07, 0.062, 0.056, 0.05], dark, { hi: 0.12 }); });
      lathe([ring(ch, -0.09, 0.112, 0.13), ring(ch, 0.0, 0.112, 0.128), ring(ch, 0.12, 0.112, 0.13), ring(ch, 0.22, 0.105, 0.136), ring(ch, T - 0.03, 0.07, 0.105), ring(ch, T + 0.02, 0.045, 0.05)], coat, { n: 22, d: dB, on: (b) => { for (const i of [0.55, 1.4, 2.25, 3.1]) area(b.seen(i, i + 0.36), C('#8b7a6b')); } });
      ball(hd, headAt, r * 0.98, r, r, B.hair, { hi: 0, sh: 0.2, on: (h) => { patch(h, [[0, 0.6], [0.6, 0.5], [1.05, 0.2], [1.1, -0.4], [0.8, -1.0], [0, -1.2], [-0.8, -1.0], [-1.1, -0.4], [-1.05, 0.2], [-0.6, 0.5]], C(skin)); const lk = sin(t * 1.1) * 0.09; for (const s of [-1, 1]) { spot(h, s * 0.41, 0.04, 0.038, shock ? 0.036 : 0.026, C('#fffaf0')); spot(h, s * 0.4 + lk, 0.035, 0.014, 0.016, C('#241a20')); } patch(h, [[0, -0.12], [0.5, -0.16], [1.0, -0.12], [1.6, -0.02], [1.6, -0.45], [0.9, -1.0], [0, -1.3], [-0.9, -1.0], [-1.6, -0.45], [-1.6, -0.02], [-1.0, -0.12], [-0.5, -0.16]], C(scarf)); scowl(h, 0.4, 0.26, '#241a20', 0.022); } });
      const kn = at(hd, -r * 0.98, 0, -r * 0.1), fl = sin(wave * 2) * 0.015 * mv; for (const s of [-1, 1]) limb([[kn, 0.022], [add(kn, [-0.05, s * 0.05, -0.05 + s * fl]), 0.02], [add(kn, [-0.075, s * 0.075, -0.085 + s * fl]), 0.007]], scarf, { hi: 0 });
      const cp = turn(hd, at(hd, -0.02, 0, r * 0.5), 0, mix(0, -0.06, face), 0); ball(cp, at(cp, r * 0.92, 0, 0.0), 0.075, 0.11, 0.014, '#3b2f30', { d: dH + (e[0] > 0 ? 0.08 : 0.03), hi: 0 }); lathe([ring(cp, -0.01, r * 0.92, r * 0.95), ring(cp, 0.03, r * 1.02, r * 1.06, -0.006), ring(cp, 0.065, r * 0.92, r * 0.95, -0.01), ring(cp, 0.092, r * 0.5, r * 0.5, -0.01), ring(cp, 0.1, 0.01, 0.01)], '#6b5548', { n: 22, d: dH + 0.06, hi: 0.18, on: (b) => hoop(b, 0.3, '#3b2f30', 0.026) });
      // 小包袱
      const sk = at(ch, -0.2, -0.04, T * 0.52), sd2 = dB + (e[0] > 0 ? -0.12 : 0.14); ball(ch, sk, 0.12, 0.135, 0.14, sack, { d: sd2, hi: 0.26, on: (h) => { patch(h, [[PI - 0.35, 0.3], [PI + 0.3, 0.35], [PI + 0.35, -0.25], [PI - 0.3, -0.3]], C('#a48d67')); } }); limb([[at(ch, -0.15, -0.07, T * 0.9), 0.042], [at(ch, -0.04, -0.1, T + 0.01), 0.028], [hands[0], 0.024]], sack, { hi: 0, d: e[0] > 0 ? dB + 0.03 : sd2 + 0.01 });
      for (const s of [-1, 1]) { const A = armOf(s, s > 0 ? [-0.2, 0.6, -1] : [0.2, -0.8, -1]); limb([[A[0], 0.05], [A[1], 0.045], [lerp(A[1], A[2], 0.75), 0.044]], coat, { bias: 0.02 }); hand(A[2], 0.031, dot(A[2], e) + 0.03); if (s > 0) for (const j of [-1, 1]) limb([[A[2], 0.013], [add(A[2], [0.055, j * 0.02, 0.012 * j]), 0.011]], skin, { hi: 0, bias: 0.028 }); }
    };

    // ---------- 组装 ----------
    if (who === 0) { const a = shoulder(1); hands[1] = onFoot ? at(ch, 0.12, B.sw * 0.95, T - 0.13 + sin(wave * 2) * 0.006 * mv) : at(ch, 0.13, B.sw * 0.9, T - 0.13); const ax = unit([-0.5, 0.32 + sin(t * 1.3) * 0.02, 0.8]); umbrella(hands[1], ax, 0.67, 0.36, 0.155); }
    if (who === 1 && onFoot && !shock) { if (!happy) hands[0] = at(ch, -0.21, -0.02, 0.13); hands[1] = at(ch, 0.25, 0.1, 0.2 + sin(wave * 2) * 0.006 * mv); teapot(add(hands[1], [0.055, -0.015, 0.028])); }
    if (who === 3) { if (onFoot) { hands[1] = at(ch, 0.2, B.sw + 0.0, T - 0.1); paddle(hands[1], unit(add(at(ch, -0.13, B.sw + 0.02, T + 0.1), hands[1], -1)), 0.98); } else { const a = at(ch, -0.15, -0.12, 0.05), b = at(ch, -0.16, 0.2, T + 0.05), v = unit(add(b, a, -1)); paddle(add(a, v, ride === 'car' ? 0.36 : 0.2), v, ride === 'car' ? 0.56 : 0.72); } }
    if (ride === 'bike') bike(); if (ride === 'scooter') scooter(); if (ride === 'car') car();
    [amin, chen, lin, wei, bo, zhai, gong, pa][who]();

    parts.sort((a, b) => a.d - b.d || a.n - b.n);
    // 一笔描出整个人的外沿，和小镇分开
    g.beginPath(); parts.forEach((p) => p.sil && p.sil()); g.strokeStyle = C(['#0d3f2c', '#122a5c', '#5a3208', '#5c1420', '#5e4426', '#2a2340', '#2d3b40', '#231a1e'][who]); g.lineWidth = max(1.1, S * 0.036); g.lineJoin = 'round'; g.stroke();
    parts.forEach((p) => p.draw());
  }
