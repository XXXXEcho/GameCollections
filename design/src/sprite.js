  // 用画好的零件当人物，像皮影一样按关节摆。阿敏：人在 amin.js，车在 aminride.js；其余七个男的：人在 cast.js，车借阿敏的换色。
  // 零件只有朝画面右边的正面和背面，朝左的翻过来用。路人还是 figure.js 里的木偶。
  // 每个人的身材、关节和颜色。坐标是正面零件图里的位置，背面左右对调（x 换成 1040 - x）
  figures() {
    return this.fig || (this.fig = {
      amin: { k: 1, gait: 0.88, ms: 1.12 },
      pao: {
        k: 0.92, gait: 0.8, ms: 1.12, up: 45, skin: ['#FBD0A8', '#E9A97E'], tint: ['#F58A1F', '#C8620F', '#FFB45A'],
        leg: { x: [462, 566], w: 44, merge: 0.72 }, pants: { mid: 513, half: 91, hem: 838, hw: 56, c: '#5A4A63', d: '#40334A', trim: '#F2C14A', tw: 9 },
        arm: { w: 50, r: 26, len: 132, L: { at: [604, 592], to: [[676, 606], [712, 654], [642, 712]], hand: [630, 712] }, ride: [[456, 592], [602, 590]] },
        front: ['raise', 'legs', 'L', 'body', 'beads', 'head', 'tuft'], back: ['raise', 'legs', 'L', 'body', 'beads', 'head', 'tuft'],
      },
      tang: {
        k: 1.06, gait: 1, ms: 1.22, up: -20, roll: 1.7, lean: 0.3, skin: ['#F2B98A', '#D58F60'], tint: ['#B36E42', '#82492A', '#DDA679'],
        leg: { x: [450, 584], w: 58, merge: 0.5 }, pants: { mid: 517, half: 148, hem: 882, hw: 76, c: '#F3E3C2', d: '#D2B98C', trim: '#D2B98C', tw: 13 },
        arm: { w: 60, r: 29, len: 140, sleeve: { k: 0.4, w: 80, c: '#9A5B34', d: '#6F3C20', l: '#C58253', cuff: '#F3E3C2' }, R: { at: [406, 606], to: [[346, 668], [350, 728], [430, 722]], hand: [448, 718] }, L: { at: [622, 600], to: [[688, 622], [726, 668], [712, 724]], hand: [706, 734], hold: 5 }, ride: [[420, 604], [616, 600]] },
        front: ['legs', 'bucket', 'body', 'L', 'R', 'head'], back: ['legs', 'bucket', 'L', 'body', 'R', 'head'], rack: 'bucket',
      },
      lun: {
        k: 1, gait: 0.86, ms: 1.05, up: -10, skin: ['#FFDDBD', '#EFB48E'], tint: ['#19A3B8', '#0E7286', '#5CD0DC'],
        leg: { x: [462, 566], w: 64, merge: 0.85, c: '#2F3A5C', d: '#212A46', long: 1 },
        arm: { w: 44, r: 27, len: 130, sleeve: { k: 0.94, w: 74, c: '#19A3B8', d: '#0E7286', l: '#5CD0DC', cuff: '#F2C14A' }, R: { at: [452, 586], to: [[424, 614], [408, 644], [408, 686]], hand: [404, 716], hold: 4 }, L: { at: [604, 586], to: [[644, 616], [668, 650], [680, 698]], hand: [690, 722], hold: 16 }, ride: [[456, 584], [602, 582]] },
        front: ['wrench', 'legs', 'roll', 'L', 'body', 'R', 'head'], back: ['legs', 'roll', 'L', 'body', 'wrench', 'R', 'head'], sling: 'wrench',
      },
      chang: {
        k: 1.05, gait: 0.92, ms: 1.16, up: 40, lean: -0.3, roll: 0.7, skin: ['#F6CBA0', '#DE9F70'], tint: ['#726B84', '#4C4659', '#A79FB8'],
        leg: { x: [464, 566], w: 62, merge: 0.8, c: '#F4ECDC', d: '#CFC2A8', long: 1 },
        arm: { w: 44, r: 27, len: 158, sleeve: { k: 0.93, w: 72, c: '#625C70', d: '#453F52', l: '#938BA3', cuff: '#FFFDF5' }, R: { at: [452, 586], to: [[414, 628], [398, 668], [408, 724]], hand: [412, 750] }, L: { at: [608, 588], to: [[660, 630], [684, 690], [694, 752]], hand: [700, 772], hold: 7 }, ride: [[456, 584], [602, 582]] },
        front: ['legs', 'body', 'L', 'case', 'R', 'head'], back: ['legs', 'L', 'case', 'body', 'R', 'head'], rack: 'case',
      },
      chen: {
        k: 0.97, gait: 0.72, ms: 1.25, up: -5, roll: 1.5, lean: -0.4, skin: ['#FAD3B0', '#E7AA83'], tint: ['#3A78DC', '#2450A0', '#86B2F4'],
        leg: { x: [462, 566], w: 58, merge: 0.6, c: '#22386F', d: '#152650', long: 1 }, cover: { half: 138, hw: 60, c: '#2F70D8', trim: '#BCD6FF' },
        arm: { w: 44, r: 26, len: 138, sleeve: { k: 0.92, w: 76, c: '#2F70D8', d: '#1E50A8', l: '#7DACF4', cuff: '#FFFDF5' }, R: { at: [444, 590], to: [[392, 634], [384, 690], [424, 712]], hand: [446, 716], hold: 3 }, L: { at: [610, 590], to: [[668, 616], [690, 676], [640, 724]], hand: [624, 730] }, ride: [[448, 588], [606, 586]] },
        front: ['legs', 'robe', 'L', 'body', 'R', 'pot', 'head'], back: ['legs', 'pot', 'R', 'robe', 'L', 'body', 'head'],
      },
      lin: {
        k: 1, gait: 0.9, ms: 0.95, up: -5, lean: 1.4, skin: ['#FFDDB8', '#EFB285'], tint: ['#F0B429', '#BF8412', '#FFE28C'],
        leg: { x: [462, 566], w: 62, merge: 0.85, c: '#F6B92C', d: '#CC8A12', long: 1 },
        arm: { w: 46, r: 27, len: 132, sleeve: { k: 0.86, w: 62, c: '#FFF0C4', d: '#E3C98C', cuff: '#F6B92C' }, R: { at: [452, 588], to: [[426, 620], [412, 654], [410, 692]], hand: [406, 720], hold: 14 }, L: { at: [604, 588], to: [[640, 620], [660, 660], [662, 700]], hand: [664, 726] }, ride: [[456, 584], [602, 582]] },
        front: ['brush', 'legs', 'L', 'body', 'R', 'pail', 'head'], back: ['legs', 'L', 'body', 'brush', 'R', 'pail', 'head'], sling: 'brush',
      },
      wei: {
        k: 1.08, gait: 0.95, ms: 1, up: 20, roll: 1.2, skin: ['#DDA06C', '#B87848'], tint: ['#DB4A3A', '#A32F24', '#F58C7A'],
        leg: { x: [456, 572], w: 56, merge: 0.6 }, pants: { mid: 515, half: 116, hem: 872, hw: 62, c: '#9A3040', d: '#6E1F2D', trim: '#F6C9B0', tw: 14 },
        arm: { w: 64, r: 30, len: 146, L: { at: [622, 594], to: [[676, 626], [690, 690], [684, 744]], hand: [680, 768] }, ride: [[430, 598], [616, 594]] },
        front: ['oar', 'raise', 'legs', 'L', 'body', 'head'], back: ['legs', 'L', 'body', 'oar', 'raise', 'head'], sling: 'oar',
      },
    });
  }
  // 这个座位的画（还没画出来就是空的），头顶的三角和气泡要跟着它的高低
  actor(p) { return p.cast && this.actors ? this.actors[p.cast] : null; }
  // 借来的车换颜色：只动薄荷绿那几档，墨线、奶油色和福橘的叶子都不碰
  repaint(m, w, h, T) {
    const c = document.createElement('canvas'), q = c.getContext('2d', { willReadFrequently: true }); c.width = w / 2; c.height = h / 2; q.drawImage(m, 0, 0, c.width, c.height);
    const D = q.getImageData(0, 0, c.width, c.height), d = D.data, rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), [mid, dark, light] = T.map(rgb), S = [[36, rgb('#3A2430')], [144, dark], [192, mid], [228, light], [255, [255, 255, 255]]];
    for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (d[i + 3] < 8 || g - r < 14 || b > g || (b - r) / (g - r) < 0.4) continue; let j = 0; while (j < 3 && g > S[j + 1][0]) j++; const k = Math.max(0, Math.min(1, (g - S[j][0]) / (S[j + 1][0] - S[j][0]))); for (let n = 0; n < 3; n++) d[i + n] = S[j][1][n] + (S[j + 1][1][n] - S[j][1][n]) * k; }
    q.putImageData(D, 0, 0); return c;
  }
  paintActor(E, o, who) {
    let A = (this.actors = this.actors || {})[who];
    if (!A) {
      A = this.actors[who] = { wait: 0, front: {}, back: {}, side: 1, to: 1, rear: false, t: E.t, ph: o.step || 0, run: 0, up: 0, mood: '', since: -9, big: 1, goal: 1, from: 1, at: -9, cv: document.createElement('canvas') };
      for (const [view, list, car] of [who === 'amin' ? this.aminParts() : this.castParts(who), this.aminRides()].flatMap((v, n) => Object.entries(v).map((e) => [...e, n]))) for (const [k, [x, y, w, h, src]] of Object.entries(list)) {
        const m = new Image(); A.wait++; A[view][k] = { x, y, w, h, m };
        m.onload = () => {
          const m = car && who !== 'amin' ? (A[view][k].m = this.repaint(A[view][k].m, w, h, this.figures()[who].tint)) : A[view][k].m;
          // 每个零件备一份胀大一圈的深色剪影，先铺剪影再铺零件，合起来就是整个人的外描边
          const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = w / 2 + 12; c.height = h / 2 + 12;
          for (let i = 0; i < 24; i++) q.drawImage(m, 6 + Math.cos(i * Math.PI / 12) * 3.6, 6 + Math.sin(i * Math.PI / 12) * 3.6, w / 2, h / 2);
          q.globalCompositeOperation = 'source-in'; q.fillStyle = '#3A2430'; q.fillRect(0, 0, c.width, c.height); A[view][k].rim = c; A.wait--;
        };
        m.src = src;
      }
    }
    if (A.wait) return false;
    const { sin, cos, abs, PI, exp, max, min, sqrt, hypot } = Math, TAU = PI * 2, g = E.g, S = E.S, t = o.t || 0, O = E.P(o.x, o.y, o.z), q = E.P(o.x + cos(o.dir), o.y + sin(o.dir), o.z), vx = q[0] - O[0], vy = q[1] - O[1];
    // 转身：过了正中才换边，翻面时像纸片一样转过去
    if (abs(vx) > S * 0.2) A.to = vx > 0 ? 1 : -1; if (abs(vy) > S * 0.2) A.rear = vy < 0;
    A.side = E.still() ? A.to : A.side + (A.to - A.side) * (1 - exp(-20 * max(0, min(0.1, E.t - A.t)))); A.t = E.t;
    const wide = (A.side < 0 ? -1 : 1) * max(0.16, abs(A.side)), rear = A.rear, K = rear ? A.back : A.front, m = min(1, (o.move || 0) * 1.25), ph = o.step || 0, wave = ph * TAU, calm = 1 - m, ride = o.ride || '', F = this.figures()[who];
    // 表情只换头，背面看不见脸不用换；换的那一下头弹一弹，难过低一点头，受惊往上缩
    const mood = !rear && K[o.mood] ? o.mood : ''; if (mood !== A.mood) { A.mood = mood; A.since = E.t; }
    const pop = E.still() ? 0 : max(0, 1 - (E.t - A.since) / 0.28), face = { id: mood || 'head', tilt: mood === 'sad' ? 5 : 0, dy: mood === 'sad' ? 10 : mood === 'shock' ? -10 : 0, k: 1 + sin(pop * PI) * 0.07 };
    // 真有情绪时（不只是说话）整个人放大演一下，演完缩回来；脚站的地方不动
    const goal = mood && o.feel ? 1.52 : 1; if (goal !== A.goal) { A.goal = goal; A.from = A.big; A.at = E.t; }
    { const x = E.still() ? 1 : min(1, max(0, (E.t - A.at) / (goal > 1 ? 0.32 : 0.26))), z = x - 1; A.big = A.from + (goal - A.from) * (goal > 1 ? 1 + 2.4 * z * z * z + 1.4 * z * z : x * x * (3 - 2 * x)); }
    const big = A.big, act = E.still() ? 0 : min(1, max(0, (big - 1) / 0.5)), age = E.t - A.since;
    // 轮子转了多少圈，一直累加，慢一半的脚踏才不会跳
    let turned = ph - A.ph; if (turned < -0.5) turned++; A.run += turned; A.ph = ph;

    // ---- 走路：一个周期左右脚各一步 ----
    // 脚的一步：前半程踩实，从身前退到身后；后半程抬起来往前送。u 是前后（1 最前），up 是离地，turn 是脚掌角度（负的是脚尖翘起）
    const foot = (p) => {
      p -= Math.floor(p); if (p < 0.5) { const k = p * 2; return { u: 1 - 2 * k, up: 0, turn: k < 0.2 ? -20 * (1 - k / 0.2) : k > 0.72 ? 26 * (k - 0.72) / 0.28 : 0 }; }
      const k = p * 2 - 1; return { u: -cos(PI * k), up: sin(PI * Math.pow(k, 0.8)) * 34, turn: 26 + (38 - 26) * sin(PI * min(1, k * 2)) * 0.6 - 46 * k * k };
    };
    const L = foot(ph), Rt = foot(ph + 0.5), fwd = rear ? [72, -32] : [72, 32];
    const rise = -8 * (1 - cos(wave * 2)) * m, lag = -8 * (1 - cos(wave * 2 - 0.7)) * m, roll = sin(wave) * 1.8 * m * (F.roll || 1), breathe = sin(t * 2.2) * calm;
    const lean = 3.2 * m * (F.lean == null ? 1 : F.lean);

    // ---- 画到自己的小画布上，再整张贴过去，这样夜里半透明也不会透出里面的零件 ----
    const W = ride ? 1500 : 1200, OX = ride ? 238 : 88, OY = ride ? 250 : 120, size = (S * 1.86 * W) / 860, k = min(1280, Math.ceil(size * (big > 1.01 ? 1.52 : 1) * Math.min(3, abs(g.getTransform().a) || 1))), cv = A.cv; if (cv.width !== k) cv.width = cv.height = k;
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, k, k); c.imageSmoothingQuality = 'high'; c.lineCap = c.lineJoin = 'round';
    const base = () => { c.setTransform(k / W, 0, 0, k / W, 0, 0); c.translate(OX, OY); if (F.k !== 1 && !ride) { c.translate(512, 960); c.scale(F.k, F.k); c.translate(-512, -960); } }, turn = (a, x, y) => { c.translate(x, y); c.rotate((a * PI) / 180); c.translate(-x, -y); };
    const part = (id, rim) => { const p = K[id]; rim ? c.drawImage(p.rim, p.x - 12, p.y - 12, p.w + 24, p.h + 24) : c.drawImage(p.m, p.x, p.y, p.w, p.h); };
    const headOn = (f) => { turn(f.tilt, 526, 540); c.translate(526, 540 + f.dy); c.scale(2 - f.k, f.k); c.translate(-526, -540); };
    // 上半身整体：前倾、随重心左右晃、上下起伏
    const torso = (dy) => { base(); turn(lean + roll, 512, 820); c.translate(sin(wave) * 5 * m, dy); };
    // far 是离镜头远的那只脚。站着两脚并排，走起来收到中线上，左右两步才一样宽
    const leg = (f, x0, far, rim, { w: w0 = 42, c: col = '#FFDFC4', d: dk = '#F2BC9C', merge = 0.9, long } = {}, pants) => {
      base(); const x = x0 + (512 + (far ? 1 : -1) * (rear ? -17 : 17) - x0) * m * merge, X = x + fwd[0] * f.u * m, Y = fwd[1] * f.u * m - f.up * m + (far ? -9 : 7) * m, ax = X - 2 - f.turn * 0.35 * m, ay = 908 + Y, hx = x + (x0 - x) * 0.35 - 2 + sin(wave) * 5 * m, hy = 806 + rise, d = hypot(ax - hx, ay - hy), bend = d < 122 ? min(34, sqrt(61 * 61 - (d * d) / 4)) * m : 0, kx = (hx + ax) / 2 + bend, ky = (hy + ay) / 2 - bend * 0.1;
      const line = (w, col, off = 0) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(hx + off, hy - (long ? 40 : 0)); c.lineTo(hx + off, hy); c.quadraticCurveTo(kx + off + bend * 0.5, ky, ax + off, ay); c.stroke(); };
      if (rim) line(w0 + 26, '#3A2430'); else { line(w0 + 12, '#3A2430'); line(w0, col); c.save(); c.lineCap = 'butt'; line(w0 / 3, dk, w0 * 0.31); c.restore(); }
      if (pants) pants([hx, hy], [kx + bend * 0.25, ky], rim, x0);
      c.translate(X - 512, Y); turn(f.turn * m, f.turn < 0 ? 482 : 560, 952); part('shoe', rim);
    };
    const draw = (rim) => {
      const sway = (sin(wave - 0.9) * 2.4 + 1.2) * m + sin(t * 1.3) * 1.1 * calm, grip = rear ? [650, 702] : [396, 702];
      torso(lag); turn(-sway, grip[0], grip[1]); part('umb', rim);
      leg(L, rear ? 462 : 566, true, rim); leg(Rt, rear ? 566 : 462, false, rim);
      base(); turn(lean * 0.4 - sin(wave - 0.5) * 3 * m, 512, 730); c.translate(sin(wave) * 5 * m, rise); part('skirt', rim);
      // 左手跟右脚一起往前
      torso(rise + breathe * 1.5); turn(rear ? -Rt.u * 26 * m - 4 * m : -Rt.u * 30 * m - 4 * m, rear ? 434 : 606, 584); part('armL', rim);
      torso(rise + breathe * 1.5); part('body', rim);
      torso(rise + breathe * 1.5); turn(-sway, grip[0], grip[1]); part('pole', rim);
      torso(rise + breathe * 1.5); turn(sin(wave - 0.4) * 2.2 * m, rear ? 602 : 454, 584); part('armR', rim);
      // 头比身子慢半拍，尽量端平
      torso(lag + breathe * 3); turn(-lean * 0.55 - roll * 1.3, 526, 520); c.translate(6 * m, 0); headOn(face); part(face.id, rim);
    };
    let up = F.up || 0; if (ride) up -= this.aminRiding({ c, rear, ride, F, K, m, calm, t, run: A.run, base, turn, part, face, headOn }); else if (who !== 'amin') this.castWalking({ c, F, K, rear, m, calm, t, wave, L, Rt, rise, lag, breathe, lean, roll, torso, base, turn, part, face, headOn, leg }); else { draw(true); draw(false); }
    A.up += ((up * 1.86) / 860 - A.up) * 0.15; // 头比走路时高多少，头顶的三角和对话框跟着挪
    // 等着的人淡一点，和木偶一致
    if (o.dim > 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(226,218,198,' + o.dim * 0.42 + ')'; c.fillRect(0, 0, k, k); c.globalCompositeOperation = 'source-over'; }
    const glad = o.mood === 'happy' ? abs(sin(t * 5)) * 0.06 * calm : 0, jolt = o.mood === 'shock' ? sin(t * 45) * 0.02 * S : 0;
    // 放大时的表演：开心连蹦带晃、落地一压；难过往下塌、慢慢摇；受惊先蹦起来再发抖
    const beat = abs(sin(age * 6.5)), hop = act * S * (mood === 'happy' ? beat * 0.13 : mood === 'shock' ? sin(min(1, age / 0.34) * PI) * 0.3 : 0), sway = act * (mood === 'happy' ? sin(age * 6.5) * 0.045 : mood === 'sad' ? sin(age * 2.6) * 0.035 : 0), tall = 1 + act * (mood === 'happy' ? beat * 0.05 - 0.03 : mood === 'sad' ? -0.035 : 0);
    if (ride) { const [len, wid] = { bike: [0.46, 0.15], scooter: [0.46, 0.17], car: [0.56, 0.3] }[ride], G = E.P(o.x - sin(o.dir), o.y + cos(o.dir), o.z), n = 44; g.fillStyle = 'rgba(60,20,50,.26)'; g.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, u = cos(a) * len * big, v = sin(a) * wid * big; g.lineTo(O[0] + vx * u + (G[0] - O[0]) * v, O[1] + vy * u + (G[1] - O[1]) * v); } g.fill(); }
    else E.shadow(o.x, o.y, 0.25 * big, 0.26, o.z);
    // 小画布里脚的中点（车底正中）对准站的位置
    g.save(); g.translate(O[0] + jolt, O[1] + S * 0.05 - glad * S * (1 - act) - hop); g.rotate(sway); g.scale(wide * big * (2 - tall), big * tall); g.imageSmoothingQuality = 'high'; g.drawImage(cv, (-size * (OX + 512)) / W, (-size * (OY + 960)) / W, size, size); g.restore();
    return true;
  }
  // 骑车、开车。车上的点用 (前, 右, 上)，投影和 ride.py 一致；轮子、脚踏、腿、裙子、手臂实时画，其余是零件
  aminRiding({ c, rear, ride, F, K, m, calm, t, run, base, turn, part, face, headOn }) {
    const { sin, cos, PI, min, max, hypot, sqrt, atan2 } = Math, TAU = PI * 2, SE = sin(PI / 5), CE = cos(PI / 5), [Fx, Fh, Rx, Rh] = rear ? [0.643, -0.766, 0.766, 0.643] : [0.766, 0.643, -0.643, 0.766], V = (f, r, u) => [512 + Fx * f + Rx * r, 960 + (Fh * f + Rh * r) * SE - u * CE];
    const she = !F.arm, sl = she ? { k: 1, w: 64, c: '#1F8A5B', d: '#146B45', l: '#35A873', cuff: '#FFF1D2' } : F.arm.sleeve, INK = '#3A2430', G = '#1F8A5B', CR = '#FFF1D2', CRD = '#E8CFA0', [SK, SKD] = F.skin || ['#FFDFC4', '#F2BC9C'], z = F.k, hipX = rear ? 520 : 512, paint = F.tint ? F.tint[0] : '#58C096';
    const Q = {
      bike: { hip: [-64, 306], wheels: [[-172, 112, 1], [178, 112, 1]], spin: 1, grip: [52, 102, 408], lean: 5 },
      scooter: { hip: [-104, 300], wheels: [[-196, 66, 0], [204, 66, 0]], spin: 1.75, grip: [56, 100, 436], lean: 4 },
      car: { hip: [-78, 92], wheels: [[-222, 84, 0], [226, 84, 0]], spin: 1.36, grip: [26, 52, 262], lean: 2 },
    }[ride], ang = run * Q.spin * TAU, crank = run * PI, car = ride === 'car';
    // 路面的细颠，人比车慢半拍
    const jog = (sin(run * TAU * 2) * (ride === 'bike' ? 3 : 4)) * m, rock = (sin(run * TAU * 2 - 1) * (ride === 'bike' ? 4 : 6) + (ride === 'bike' ? sin(crank * 2) * 2 : 0)) * m, breathe = sin(t * 2.2) * calm, seat = V(Q.hip[0], 0, Q.hip[1]), dx = seat[0] - (rear ? 520 : 512), dy = seat[1] - 768;
    const line = (pts, w, col, cap = 'round') => { c.lineCap = cap; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.length === 3 ? (c.moveTo(...pts[0]), c.quadraticCurveTo(...pts[1], ...pts[2])) : (c.moveTo(...pts[0]), c.lineTo(...pts[1])); c.stroke(); c.lineCap = 'round'; };
    const body = (lag = 0) => { base(); turn(Q.lean * (0.5 + m * 0.5) + (ride === 'bike' ? sin(crank) * 1.2 * m : 0), 512 + dx, 768 + dy); c.translate(dx, dy + rock + lag); if (z !== 1) { c.translate(hipX, 768); c.scale(z, z); c.translate(-hipX, -768); } }, shell = (id, rim) => { base(); c.translate(0, jog); part(id, rim); };
    // 轮子：在 前-上 这个面里画圆，投影交给变换
    const wheel = ([f, R, thin], rim) => {
      const side = car ? 180 : 0, half = thin ? 0 : 20, disc = (r, fn) => { base(); const p = V(f, side + r, R); c.transform(Fx, Fh * SE, 0, CE, p[0], p[1]); fn(); }, dot = (r, col) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); };
      if (thin) return disc(0, () => { const ring = (r, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }; if (rim) return ring(R - 9, 34, INK); ring(R - 9, 22, INK); ring(R - 9, 11, '#6A5D6C'); ring(R - 22, 6, '#F3EEE3'); c.strokeStyle = 'rgba(243,238,227,.9)'; c.lineWidth = 3.5; c.beginPath(); for (let i = 0; i < 10; i++) { const a = ang + (i * TAU) / 10; c.moveTo(0, 0); c.lineTo(cos(a) * (R - 24), sin(a) * (R - 24)); } c.stroke(); dot(13, INK); dot(8, '#F3EEE3'); });
      for (let r = -half; r <= half; r += 5) disc(r, () => dot(R + (rim ? 9 : 0), INK)); if (rim) return;
      disc(half, () => { dot(R - 5, '#4C424F'); dot(R * 0.68, INK); dot(R * 0.62, CR); c.fillStyle = '#BDB3A6'; for (let i = 0; i < 6; i++) { const a = ang + (i * TAU) / 6; c.beginPath(); c.arc(cos(a) * R * 0.42, sin(a) * R * 0.42, R * 0.09, 0, TAU); c.fill(); } dot(R * 0.24, INK); dot(R * 0.18, paint); });
    };
    // 腿：s 是 1 右（近）、-1 左（远）。大腿小腿按两节骨头算膝盖
    const limb = (s) => {
      const a = crank + (s > 0 ? 0 : PI), wide = 44; let foot = ride === 'bike' ? [cos(a) * 44, s * 48, 100 - sin(a) * 44] : [66, s * 34, 88], tip = ride === 'bike' ? 8 + sin(a + 0.6) * 9 : 0;
      if (s > 0 && !car) { const rest = ride === 'bike' ? [-6, 104, 0] : [-4, 118, 0]; foot = foot.map((v, i) => v + (rest[i] - v) * calm); tip *= m; } // 停下来，近的那只脚撑地
      const H = [Q.hip[0] + 10, Q.hip[1] - 14], T = [foot[0] - 6, foot[2] + 44], L1 = 132, L2 = 134, ux = T[0] - H[0], uy = T[1] - H[1], d = hypot(ux, uy), x = d >= L1 + L2 ? (d * L1) / (L1 + L2) : (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = d >= L1 + L2 ? 0 : sqrt(max(0, L1 * L1 - x * x)), kf = H[0] + (ux * x) / d - (uy * h) / d, ku = H[1] + (uy * x) / d + (ux * h) / d;
      return { foot: V(foot[0], foot[1], foot[2]), ank: V(T[0], foot[1], T[1]), knee: V(kf, s * wide * 0.9, ku), hip: V(H[0], s * wide, H[1]), tip };
    };
    const legs = car ? null : { near: limb(1), far: limb(-1) };
    const leg = (l, rim) => {
      base(); const w = (n, col, o = 0) => { c.strokeStyle = col; c.lineWidth = n; c.beginPath(); c.moveTo(l.hip[0] + o, l.hip[1]); c.lineTo(l.knee[0] + o, l.knee[1]); c.lineTo(l.ank[0] + o, l.ank[1]); c.stroke(); };
      const n = she ? 42 : F.leg.w * 0.94, long = !she && F.leg.long; if (rim) w(n + 26, INK); else { w(n + 12, INK); w(n, long ? F.leg.c : SK); w(n * 0.29, long ? F.leg.d : SKD, n * 0.31); }
      c.translate(l.foot[0] - 512, l.foot[1] - 956); turn(l.tip, 512, 940); part('shoe', rim);
    };
    // 男的坐下来：短裤裹着大腿，胯上再兜一块
    const thigh = (l, rim) => {
      if (she || car || !(F.pants || F.cover)) return; base(); const P = F.pants || F.cover, n = P.hw * 1.62 * z, q = (k) => [l.hip[0] + (l.knee[0] - l.hip[0]) * k, l.hip[1] + (l.knee[1] - l.hip[1]) * k];
      if (rim) return line([q(-0.1), q(1.16)], n + 28, INK, 'butt'); line([q(-0.1), q(1.12)], n + 12, INK, 'butt'); line([q(-0.1), q(1.06)], n, P.c, 'butt'); line([q(0.86), q(0.95)], n, P.trim, 'butt');
    };
    const lap = (rim) => { if (car) return; base(); const P = F.pants || F.cover || F.leg, r = (P.half || 90) * z; c.beginPath(); c.ellipse(514 + dx, 742 + dy + rock, r + (rim ? 14 : 4), 52 * z + (rim ? 12 : 3), 0, 0, TAU); c.fillStyle = INK; c.fill(); if (rim) return; c.beginPath(); c.ellipse(514 + dx, 742 + dy + rock, r - 2, 52 * z - 3, 0, 0, TAU); c.fillStyle = P.c; c.fill(); };
    const pedal = (s, rim) => { if (ride !== 'bike') return; base(); const a = crank + (s > 0 ? 0 : PI), o = V(0, s * 20, 100), p = V(cos(a) * 44, s * 24, 100 - sin(a) * 44), q = V(cos(a) * 44, s * 70, 100 - sin(a) * 44); for (const [w, col] of rim ? [[24, INK]] : [[19, INK], [9, '#D9D2C6']]) { line([o, p], w, col); line([p, q], w + 3, rim ? INK : w > 10 ? INK : '#8A7F8C'); } };
    // 坐下来的裙子：腰、臀、两个膝盖撑起来的一块布，裙边在膝盖那头
    const skirt = (rim) => {
      if (!she) return lap(rim);
      if (car) { base(); c.translate(dx, dy + rock); return part('skirt', rim); }
      base(); const pts = [], add = (x, y, r, ry = r) => { for (let i = 0; i < 20; i++) pts.push([x + cos((i / 20) * TAU) * r, y + sin((i / 20) * TAU) * ry]); }, n = legs.near, f = legs.far, wx = 514 + dx, wy = 722 + dy + rock;
      add(wx, wy, 92, 22); add(wx - (rear ? -6 : 10), wy + 70, 104, 40); add(n.knee[0], n.knee[1] + 10, 46); add(f.knee[0], f.knee[1] + 8, 44);
      pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (q) => { const h = []; for (const p of q) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; }, hull = [...half(pts), ...half(pts.slice().reverse())], path = new Path2D(); hull.forEach((p, i) => (i ? path.lineTo(...p) : path.moveTo(...p))); path.closePath();
      if (rim) { c.strokeStyle = INK; c.lineWidth = 15; c.stroke(path); return; }
      c.fillStyle = CR; c.fill(path); c.save(); c.clip(path); const kx = (n.knee[0] + f.knee[0]) / 2, ky = (n.knee[1] + f.knee[1]) / 2, a = atan2(ky - wy, kx - wx), l = hypot(kx - wx, ky - wy);
      // 折痕从腰散向裙边，暗面在身子底下
      c.fillStyle = CRD; c.beginPath(); c.ellipse(wx, wy + 8, 120, 34, 0, 0, TAU); c.fill(); for (let i = -3; i <= 3; i++) line([[wx + i * 26, wy + 10], rear ? [wx + i * 32 + 2, wy + 70] : [wx + i * 30 + cos(a) * l * 0.3, wy + 30 + sin(a) * l * 0.4], rear ? [wx + i * 38 + 12, wy + 150] : [kx + sin(a) * i * 24 + cos(a) * 34, ky - cos(a) * i * 24 + sin(a) * 34]], 5, '#CFAE79');
      c.translate(wx, wy); c.rotate(a); c.beginPath(); c.rect(l * 0.72, -400, 600, 800); c.clip(); c.rotate(-a); c.translate(-wx, -wy); c.strokeStyle = CR; c.lineWidth = 34; c.stroke(path); c.strokeStyle = G; c.lineWidth = 22; c.stroke(path); c.strokeStyle = CR; c.lineWidth = 9; c.stroke(path);
      c.restore(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(path);
    };
    // 手臂：肩膀跟着身子，手扣在车把上
    const at = (x, y) => { const a = (Q.lean * (0.5 + m * 0.5) * PI) / 180, px = (x - 512) * z, py = (y - 768) * z + rock; return [512 + dx + px * cos(a) - py * sin(a), 768 + dy + px * sin(a) + py * cos(a)]; };
    const arm = (s, rim) => {
      const J = she ? null : F.arm.ride[s > 0 ? 0 : 1], p = at(...(J ? [rear ? 1040 - J[0] : J[0], J[1]] : rear ? (s > 0 ? [600, 582] : [440, 582]) : s > 0 ? [456, 580] : [602, 578])), h = V(Q.grip[0], s * Q.grip[1], Q.grip[2]); h[1] += jog - 4; base();
      const vx = h[0] - p[0], vy = h[1] - p[1], d = hypot(vx, vy) || 1, sag = max(10, 46 - d * 0.1), e = [p[0] + vx * 0.45 + (rear ? s : -s) * sag * 0.8, p[1] + vy * 0.45 + sag * 0.7], qx = h[0] - e[0], qy = h[1] - e[1], n0 = hypot(qx, qy) || 1, w = [h[0] - (qx / n0) * 40, h[1] - (qy / n0) * 40], c1 = [h[0] - (qx / n0) * 44, h[1] - (qy / n0) * 44], c2 = [h[0] - (qx / n0) * 22, h[1] - (qy / n0) * 22];
      const dot = (q, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(q[0], q[1], r, 0, TAU); c.fill(); };
      const n = (sl ? sl.w : F.arm.w) * (she ? 1 : z * 0.88), half = sl && sl.k < 0.9, cut = (k) => { const a = [p[0] + (e[0] - p[0]) * k, p[1] + (e[1] - p[1]) * k], b = [e[0] + (w[0] - e[0]) * k, e[1] + (w[1] - e[1]) * k]; return [p, a, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]]; };
      if (rim) { line([p, e, w], (half ? F.arm.w : n) + 24, INK); if (half) line(cut(0.5), n + 24, INK); if (sl && !half) line([c1, c2], n + 22, INK, 'butt'); dot(h, 37, INK); return; }
      const tube = (P, n, c, d, l, k = 1) => { line(P, n + 12, INK); line(P, n, c); const o = (a, b) => P.map((v, i) => [v[0] + a[i], v[1] + b[i]]); if (l) line(o([-15 * k, -15 * k, -12 * k], [2, -6, -14]), n * 0.17, l); line(o([18 * k, 12 * k, 4 * k], [14 * k, 19 * k, 20 * k]), n * 0.22, d); };
      if (!sl || half) tube([p, e, h], F.arm.w * z * 0.9, SK, SKD, null, 0.7);
      if (sl) tube(half ? cut(0.5) : [p, e, w], n, sl.c, sl.d, sl.l, she ? 1 : 0.95);
      if (half) { const q = cut(0.5), g = [q[2][0] - q[1][0], q[2][1] - q[1][1]], v = hypot(...g) || 1, a = (k) => [q[2][0] + (g[0] / v) * k, q[2][1] + (g[1] / v) * k]; line([a(-6), a(24)], n + 14, INK, 'butt'); line([a(0), a(18)], n + 4, sl.cuff, 'butt'); }
      else if (sl) { line([[h[0] - (qx / n0) * 50, h[1] - (qy / n0) * 50], [h[0] - (qx / n0) * 18, h[1] - (qy / n0) * 18]], n + 16, INK, 'butt'); line([[h[0] - (qx / n0) * 45, h[1] - (qy / n0) * 45], [h[0] - (qx / n0) * 23, h[1] - (qy / n0) * 23]], n + 5, sl.cuff, 'butt'); }
      // 手背和两道指缝
      dot(h, 30, INK); dot(h, 24, SK); if (!rear) for (const i of [-1, 1]) line([[h[0] + i * 7 - 1, h[1] + 8], [h[0] + i * 7, h[1] + 18]], 4, INK);
    };
    // 随身的大件：扳手斜背在身后，木桶和皮箱放在后座架上（小汽车放后厢）
    const load = (rim) => { if (!F.rack) return; const q = K[F.rack], b = car ? V(-262, 0, 224) : ride === 'bike' ? V(-190, 0, 262) : V(-212, 0, 300), k = 0.72; base(); c.translate(b[0], b[1] + jog); c.scale(k, k); c.translate(-(q.x + q.w / 2), -(q.y + q.h - 14)); part(F.rack, rim); };
    const sling = (rim) => { if (!F.sling) return; body(rock * 0.4); turn(-(sin(t * 7) * 1.1 + 2) * m, rear ? 620 : 420, 700); part(F.sling, rim); };
    const umb = (rim) => { if (!she) { if (!rear) { load(rim); sling(rim); } return; } const a = -(sin(t * 7) * 1.1 + 3) * m - sin(t * 1.3) * calm; body(rock * 0.4); turn(a, rear ? 640 : 416, 716); part('umb', rim); if (!rear) part('pole', rim); };
    const torso = (rim) => { body(breathe * 1.5); part('body', rim); if (!she) { if (K.beads) { turn(sin(run * TAU * 2 - 1.4) * 4 * m, 526, 556); part('beads', rim); } if (rear) { sling(rim); if (!car) load(rim); } return; } if (rear) { turn(-(sin(t * 7) * 1.1 + 3) * m, 640, 716); part('pole', rim); } };
    const head = (rim) => { body(breathe * 3 + rock * 0.3); turn(-Q.lean * 0.6 * (0.5 + m * 0.5), 526, 520); c.translate(rear ? 4 : 6, 0); headOn(face); part(face.id, rim); if (K.tuft) { turn(-(12 + sin(run * TAU * 2 - 1.2) * 7) * m + sin(t * 1.9) * 3 * calm, 524, 196); part('tuft', rim); } };
    const glass = (rim) => { if (rim) return; base(); c.translate(0, jog); c.fillStyle = 'rgba(214,240,246,.38)'; c.beginPath(); [[76, -132, 226], [44, -116, 338], [44, 116, 338], [76, 132, 226]].forEach((p) => c.lineTo(...V(...p))); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 9; c.beginPath(); c.moveTo(...V(66, 40, 262)); c.lineTo(...V(52, 74, 312)); c.stroke(); };
    const [w0, w1] = Q.wheels, front = car
      ? [(r) => shell('carA', r), (r) => umb(r), (r) => skirt(r), (r) => torso(r), (r) => shell('wheelS', r), (r) => arm(-1, r), (r) => arm(1, r), (r) => glass(r), (r) => shell('carB', r), (r) => wheel(w0, r), (r) => wheel(w1, r), (r) => head(r)]
      : ride === 'bike'
        ? [(r) => umb(r), (r) => pedal(-1, r), (r) => (leg(legs.far, r), thigh(legs.far, r)), (r) => wheel(w0, r), (r) => wheel(w1, r), (r) => shell('bikeA', r), (r) => pedal(1, r), (r) => (leg(legs.near, r), thigh(legs.near, r)), (r) => skirt(r), (r) => torso(r), (r) => shell('bikeB', r), (r) => arm(-1, r), (r) => arm(1, r), (r) => head(r)]
        : [(r) => umb(r), (r) => wheel(w0, r), (r) => shell('scooterF', r), (r) => shell('scooterA', r), (r) => (leg(legs.far, r), thigh(legs.far, r)), (r) => (leg(legs.near, r), thigh(legs.near, r)), (r) => skirt(r), (r) => torso(r), (r) => wheel(w1, r), (r) => shell('scooterB', r), (r) => arm(-1, r), (r) => arm(1, r), (r) => head(r)];
    const behind = car
      ? [(r) => shell('carA', r), (r) => glass(r), (r) => arm(-1, r), (r) => arm(1, r), (r) => umb(r), (r) => skirt(r), (r) => torso(r), (r) => shell('carB', r), (r) => load(r), (r) => wheel(w1, r), (r) => wheel(w0, r), (r) => head(r)]
      : ride === 'bike'
        ? [(r) => wheel(w1, r), (r) => shell('bikeB', r), (r) => arm(-1, r), (r) => arm(1, r), (r) => umb(r), (r) => pedal(-1, r), (r) => (leg(legs.far, r), thigh(legs.far, r)), (r) => wheel(w0, r), (r) => shell('bikeA', r), (r) => pedal(1, r), (r) => (leg(legs.near, r), thigh(legs.near, r)), (r) => skirt(r), (r) => torso(r), (r) => head(r)]
        : [(r) => wheel(w1, r), (r) => shell('scooterB', r), (r) => shell('scooterF', r), (r) => arm(-1, r), (r) => arm(1, r), (r) => umb(r), (r) => (leg(legs.far, r), thigh(legs.far, r)), (r) => (leg(legs.near, r), thigh(legs.near, r)), (r) => wheel(w0, r), (r) => shell('scooterA', r), (r) => skirt(r), (r) => torso(r), (r) => head(r)];
    for (const rim of [true, false]) for (const f of rear ? behind : front) f(rim);
    return dy * z + 0;
  }
  // 四个男的走路：先后顺序、关节和大小都看 figures() 里那个人的表
  castWalking({ c, F, K, rear, m, calm, t, wave, L, Rt, rise, lag, breathe, lean, roll, torso, base, turn, part, face, headOn, leg }) {
    const { sin, cos, PI, max, min, hypot, atan2, abs } = Math, INK = '#3A2430', [SK, SKD] = F.skin, mix = (a, b, k) => a + (b - a) * k, up = rise + breathe * 1.5, ease = m * m * (3 - 2 * m);
    const stroke = (P, w, col, cap = 'round') => { c.lineCap = cap; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...P[0]); P.length > 2 ? c.bezierCurveTo(...P[1], ...P[2], ...P[3]) : c.lineTo(...P[1]); c.stroke(); c.lineCap = 'round'; };
    const cut = (P, k) => { const l = (a, b) => [mix(a[0], b[0], k), mix(a[1], b[1], k)], a = l(P[0], P[1]), b = l(P[1], P[2]), d = l(P[2], P[3]), e = l(a, b), f = l(b, d); return [P[0], a, e, l(e, f)]; };
    // 短裤：左右各一整片布，上边别在腰上，下边跟着大腿走，裤脚只跟着歪一半；下摆一道边
    const Q = F.pants, waist = sin(wave) * 5 * m, pants = Q && ((h, k, rim, x0) => {
      const s = x0 < 512 ? -1 : 1, d = hypot(k[0] - h[0], k[1] - h[1]) || 1, a = max(-0.5, min(0.5, atan2(h[0] - k[0], k[1] - h[1]) * 0.5)), cx = h[0] + ((k[0] - h[0]) / d) * 36, cy = Q.hem + rise * 0.6 - abs(a) * 14, hem = (q, v = 0) => [cx + cos(a) * q + sin(a) * v, cy + sin(a) * q - cos(a) * v], y0 = Q.hem - 126;
      const o = [Q.mid + s * Q.half + waist, y0 + rise], n = [Q.mid - s * 26 + waist, y0 + rise], A = hem(s * Q.hw), B = hem(-s * (Q.hw - 3)), path = new Path2D(); path.moveTo(...o); path.quadraticCurveTo(o[0] + s * 9, y0 + 60 + rise, ...A); path.lineTo(...B); path.quadraticCurveTo(n[0], y0 + 68 + rise, ...n); path.closePath(); c.lineJoin = 'round';
      if (rim) { c.strokeStyle = INK; c.lineWidth = 26; c.stroke(path); return; }
      c.fillStyle = Q.c; c.fill(path); c.save(); c.clip(path); c.fillStyle = Q.d; c.fillRect(200, y0 - 12 + rise, 640, 44); if (s > 0) { c.beginPath(); c.moveTo(o[0] - Q.half * 0.44, y0 - 12); c.quadraticCurveTo(o[0] - Q.half * 0.3, y0 + 68, ...hem(Q.hw * 0.3)); c.lineTo(900, y0 + 190); c.lineTo(900, y0 - 12); c.fill(); }
      stroke([hem(-120, 13), hem(120, 13)], Q.tw, Q.trim, 'butt'); c.restore(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(path);
    });
    const legs = (rim) => { const [a, b] = F.leg.x, G = { c: SK, d: SKD, ...F.leg }; leg(L, rear ? a : b, true, rim, G, pants); leg(Rt, rear ? b : a, false, rim, G, pants); };
    // 手臂：hold 是手里拿着东西，只小幅晃；别的站着摆个姿势，走起来放下来甩
    const sleeve = F.arm.sleeve, pose = (side) => {
      const J = F.arm[side], f = side === 'L' ? Rt : L, fwd = f.u * (rear ? -1 : 1), a0 = side === 'L' ? 0.2 : -0.2; if (J.hold) return { J, a: -fwd * J.hold * m, P: [J.at, ...J.to], h: J.hand };
      const ln = F.arm.len, s = fwd * 0.62, tip = [J.at[0] + sin(a0 + s) * ln, J.at[1] + cos(a0 + s) * ln], el = [J.at[0] + sin(a0 * 2.5 + s * 0.7) * ln * 0.62, J.at[1] + cos(a0 * 2.5 + s * 0.7) * ln * 0.62], q = (a, b) => [mix(a[0], b[0], ease), mix(a[1], b[1], ease)];
      return { J, a: 0, P: [J.at, q(J.to[0], [J.at[0] + (a0 > 0 ? 16 : -16), J.at[1] + 30]), q(J.to[1], el), q(J.to[2], tip)], h: q(J.hand, [tip[0], tip[1] + 6]) };
    };
    const hang = (o) => { torso(up); if (rear) { c.translate(1040, 0); c.scale(-1, 1); } turn(o.a, ...o.J.at); };
    const arm = (side, rim) => {
      const o = pose(side), P = o.P, w = F.arm.w, r = F.arm.r, S = sleeve && cut(P, sleeve.k), dot = (R, col, x = 0, y = 0) => { c.fillStyle = col; c.beginPath(); c.arc(o.h[0] + x, o.h[1] + y, R, 0, PI * 2); c.fill(); }; hang(o);
      if (rim) { stroke(P, w + 26, INK); if (S) stroke(S, sleeve.w + 26, INK); return dot(r + 15, INK); }
      const tube = (P, w, c1, d, l) => { stroke(P, w + 12, INK); stroke(P, w, c1); c.save(); c.translate(w * 0.24, w * 0.1); stroke(P, w * 0.3, d, 'butt'); c.restore(); if (l) { c.save(); c.translate(-w * 0.25, -w * 0.06); stroke(cut(P, 0.8), w * 0.15, l); c.restore(); } };
      tube(P, w, SK, SKD); if (S) { tube(S, sleeve.w, sleeve.c, sleeve.d, sleeve.l); const g = [S[3][0] - S[2][0], S[3][1] - S[2][1]], v = hypot(...g) || 1, a = (k) => [S[3][0] + (g[0] / v) * k, S[3][1] + (g[1] / v) * k]; stroke([a(-10), a(24)], sleeve.w + 14, INK, 'butt'); stroke([a(-4), a(18)], sleeve.w + 3, sleeve.cuff, 'butt'); }
      dot(r + 6, INK); dot(r, SK); c.save(); c.beginPath(); c.arc(o.h[0], o.h[1], r, 0, PI * 2); c.clip(); dot(r, SKD, 7, r * 0.84); c.restore();
    };
    // 手里的东西跟着手走
    const held = (id, side, rim, sway = 0) => { const o = pose(side); torso(up); const X = (x) => (rear ? 1040 - x : x), at = [X(o.J.at[0]), o.J.at[1]]; turn(rear ? -o.a : o.a, ...at); if (sway) turn(sin(wave - 1) * sway * m, X(o.J.hand[0]), o.J.hand[1]); part(id, rim); };
    const lift = sin(wave * 2 - 0.9) * 5 * m, wag = -sin(wave - 0.6) * 5 * m + sin(t * 1.6) * 2.5 * calm, raised = () => { torso(up + lift); turn(rear ? -wag : wag, rear ? 584 : 456, 594); }, head = () => { torso(lag + breathe * 3); turn(-lean * 0.55 - roll * 1.3, 526, 520); c.translate(6 * m, 0); headOn(face); };
    const G = {
      legs, L: (r) => arm('L', r), R: (r) => arm('R', r), body: (r) => { torso(up); part('body', r); }, head: (r) => { head(); part(face.id, r); },
      raise: (r) => { raised(); part('armR', r); }, bucket: (r) => held('bucket', 'L', r, 2), roll: (r) => held('roll', 'L', r, 3), case: (r) => held('case', 'L', r, 6), wrench: (r) => held('wrench', 'R', r), pail: (r) => held('pail', 'R', r, 6), pot: (r) => held('pot', 'R', r, 2),
      robe: (r) => { base(); turn(lean * 0.4 - sin(wave - 0.5) * 2.4 * m, 518, 720); c.translate(sin(wave) * 5 * m, rise); part('robe', r); },
      brush: (r) => { torso(up); turn(sin(wave - 0.8) * 1.6 * m, 520, 680); part('brush', r); }, oar: (r) => { torso(up); turn(sin(wave - 0.8) * 1.8 * m, 520, 600); part('oar', r); },
      beads: (r) => { torso(mix(rise, lag, 0.6) + breathe * 1.5); turn(sin(wave - 0.9) * 4 * m, 526, 556); c.translate(0, max(0, -sin(wave * 2 - 1)) * -5 * m); part('beads', r); },
      tuft: (r) => { head(); turn(-(5 + sin(wave * 2 - 1.3) * 9) * m + sin(t * 1.9) * 3 * calm, 524, 196); c.translate(0, 196); c.scale(1, 1 - sin(wave * 2 - 1.1) * 0.06 * m); c.translate(0, -196); part('tuft', r); },
    };
    for (const rim of [true, false]) for (const id of rear ? F.back : F.front) G[id](rim);
    // 阿炮的香头一明一暗，三缕烟往后飘；阿汤刚泡完汤，肩上冒热气
    const puff = (x, y, k, i, up = 92, r = 11) => { c.beginPath(); c.arc(x + sin(k * 6 + i * 2) * 9 - k * 46 * m, y - k * up, 6 + k * r, 0, PI * 2); c.fillStyle = 'rgba(255,255,255,' + ((1 - k) * 0.85).toFixed(2) + ')'; c.fill(); c.strokeStyle = 'rgba(150,130,110,' + ((1 - k) * 0.5).toFixed(2) + ')'; c.lineWidth = 3; c.stroke(); };
    if (K.tuft) { raised(); const x = rear ? 787 : 253; c.fillStyle = 'rgba(255,214,110,' + (0.35 + 0.35 * sin(t * 5)).toFixed(2) + ')'; c.beginPath(); c.arc(x, 484, 20, 0, PI * 2); c.fill(); for (let i = 0; i < 3; i++) puff(x, 462, (t * 0.55 + i / 3) % 1, i); }
    if (F.rack === 'bucket') { torso(up); for (let i = 0; i < 4; i++) puff(i % 2 ? 292 : 772, i % 2 ? 540 : 530, (t * 0.4 + i / 4) % 1, i, 120, 13); }
  }
