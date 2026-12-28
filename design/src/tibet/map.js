  // 西藏大地图。不是一个圈，是一张公路网：拉萨在正中，三个路口，四条环线都回到拉萨。x 向东，y 向南
  //   城里（拉萨）→ 路口一：往北 青藏线到那曲，或往西南 过江到日喀则
  //   那曲路口：嘉黎近道回拉萨，或川藏大环（昌都、波密、林芝）回拉萨
  //   日喀则路口：后藏小环（江孜、羊湖、山南）回拉萨，或阿里大环（珠峰、阿里、羌塘）绕到那曲
  // 每段路：走法（H 横着走到第几列，V 竖着走到第几行）和一格一格是什么
  roads() {
    return {
      城里: ['22,10 H15', 'go:拉萨 A北京路:380 A宇拓路:380 A八廓街:400 B仙足岛:340 B太阳岛:330 B柳梧:320 fork:路口'],
      青藏线: ['15,9 V8 H14 V6 H15 V3', 'C堆龙:240 event:见闻 spa:羊八井 C当雄:200 C纳木湖:220 card:甜茶馆 event:见闻 ride:那曲站 fork:路口'],
      嘉黎道: ['16,3 H19 V4 H21 V5 H22 V9', 'D色尼:140 biz:大地皮 D嘉黎:120 D安多:120 clinic:医院 E林周:180 E墨竹:200 event:见闻 garage:车行 card:甜茶馆 spa:温泉 E达孜:240 event:见闻'],
      川藏环: ['15,2 V0 H24 V2 H30 V5 H27 V8 H30 V11 H28 V12 H26 V13 H24 V10 H23', 'card:牌摊 event:见闻 F聂荣:100 F比如:120 card:甜茶馆 F索县:120 event:见闻 G巴青:140 G丁青:160 event:见闻 G类乌齐:160 card:牌摊 event:见闻 stage:藏戏台 H卡若:220 H江达:180 ride:邦达机场 H察雅:180 event:见闻 card:甜茶馆 gate:垭口 event:见闻 card:牌摊 I左贡:160 I邦达:160 biz:大地皮 I八宿:180 event:见闻 spa:温泉 J然乌:180 J察隅:160 event:见闻 J波密:220 J通麦:200 gate:垭口 card:甜茶馆 K鲁朗:300 event:见闻 K巴宜:320 ride:林芝站 event:见闻 K米林:280 card:牌摊 event:见闻 spa:温泉 shop:百货行 card:甜茶馆'],
      过江: ['14,10 V13 H11', 'ride:拉萨站 road:雅江桥 road:雅江桥 L曲水:210 L尼木:200 L仁布:200 fork:路口'],
      后藏环: ['11,14 V16 H17 V15 H20 V14 H22 V11', 'M桑珠孜:280 event:见闻 card:甜茶馆 M白朗:200 M江孜:220 biz:大地皮 event:见闻 N浪卡子:180 gate:垭口 card:牌摊 N白地:160 N打隆:160 O琼结:210 O泽当:260 O扎囊:220 ride:贡嘎机场 jail:警局 road:雅江桥 road:雅江桥'],
      阿里环: ['10,13 H9 V14 H6 V13 H4 V12 H3 V11 H1 V10 H0 V5 H1 V3 H4 V4 H6 V5 H9 V4 H12 V3 H14', 'ride:日喀则站 P拉孜:200 card:牌摊 P定日:180 P扎西宗:200 gate:垭口 event:见闻 Q萨嘎:140 event:见闻 Q仲巴:120 card:甜茶馆 spa:温泉 R普兰:140 event:见闻 card:牌摊 R札达:140 event:见闻 R门士:120 event:见闻 S噶尔:160 event:见闻 card:甜茶馆 S日土:120 event:见闻 T革吉:100 T盐湖:100 card:牌摊 event:见闻 T改则:110 garage:车行 card:甜茶馆 U尼玛:100 U双湖:100 event:见闻 biz:大地皮 U申扎:120 U班戈:130 card:牌摊 event:见闻 spa:温泉 shop:百货行'],
    };
  }
  city() {
    const G = { A: '#d8483c', B: '#eda02c', C: '#3f8f98', D: '#7a9a3a', E: '#c65f8a', F: '#a3a03a', G: '#8a6fc0', H: '#b5552f', I: '#5f7fa8', J: '#2f8a5b', K: '#e0709c', L: '#5f5ac8', M: '#4478cf', N: '#1f9eae', O: '#c98f1e', P: '#6f86a8', Q: '#b98a4a', R: '#a8563f', S: '#d08a3a', T: '#8f8a5a', U: '#6f9a5a' };
    const xy = [], raw = [], at = {};
    Object.entries(this.roads()).forEach(([k, [way, list]]) => {
      const [head, ...turn] = way.split(' '), l = [head.split(',').map(Number)], names = list.split(' '); turn.forEach((t) => { let [x, y] = l[l.length - 1]; const to = +t.slice(1); while ((t[0] === 'H' ? x : y) !== to) { if (t[0] === 'H') x += Math.sign(to - x); else y += Math.sign(to - y); l.push([x, y]); } });
      if (l.length !== names.length) throw new Error(k + ' 格子对不上：路 ' + l.length + '，名字 ' + names.length); at[k] = [xy.length, xy.length + l.length - 1]; xy.push(...l); raw.push(...names);
    });
    // 地价：拉萨城里最贵，八廓街居首；再到林芝、日喀则、山南这些地市驻地；边远牧区最便宜
    const used = new Set(xy.map((p) => p.join())), front = [], spot = ([x, y], name) => { const l = [[0, -1], [-1, 0], [1, 0], [0, 1]], n = l.findIndex(([a, b]) => !used.has([x + a, y + b].join())), p = [x + l[n][0], y + l[n][1]]; if (n > 1) front.push(name); used.add(p.join()); return p; };
    const C = raw.map((s, i) => {
      const [a, b] = s.split(':'), land = /^[A-Z]/.test(a), type = land ? 'land' : a, q = xy[i], own = land ? spot(q, a) : null, site = ['shop', 'garage', 'stage', 'clinic', 'jail', 'biz'].includes(type) ? spot(q, b + i) : null;
      return { i, name: land ? a.slice(1) : b, x: q[0], y: q[1], type, c: land ? G[a[0]] : '', g: land ? a[0] : '', price: type === 'biz' ? 500 : land ? +b : 0, plot: own, site, biz: '', lv: 0, own: -1, grow: 1, dip: 0, next: [i + 1] };
    });
    const link = (a, ...to) => { C[at[a][1]].next = to.map((k) => at[k][0]); }; link('城里', '青藏线', '过江'); link('青藏线', '嘉黎道', '川藏环'); link('过江', '后藏环', '阿里环'); ['嘉黎道', '川藏环', '后藏环'].forEach((k) => link(k, '城里')); C[at.阿里环[1]].next = [at.青藏线[1]];
    this.taken = used; this.map0 = { at, front };
    // 三个路口：问什么，两条路各叫什么、配什么图、一句话说清远近
    const out = (k) => at[k][1]; this.M.forks = {
      [out('城里')]: { name: '拉萨路口', ask: '出拉萨，走哪边？', or: '，或过江', ways: [['北上那曲', 'yak', ''], ['过江西行', 'raft', '']] },
      [out('青藏线')]: { name: '那曲路口', ask: '到那曲了，走哪边？', or: '，或去昌都', ways: [['回拉萨', 'potala', '近路'], ['去昌都', 'peach', '远路']] },
      [out('过江')]: { name: '日喀则路口', ask: '到日喀则了，走哪边？', or: '，或去阿里', ways: [['走江孜', 'potala', '近路'], ['去阿里', 'everest', '远路']] }
    };
    // 四位路人各守一条环线
    this.M.npc = [at.嘉黎道[0] + 4, at.后藏环[0] + 9, at.川藏环[0] + 22, at.阿里环[0] + 14];
    this.far = C.map((_, a) => { const d = Array(C.length).fill(999), q = [a]; d[a] = 0; while (q.length) { const n = q.shift(); C[n].next.forEach((k) => { if (d[k] > d[n] + 1) { d[k] = d[n] + 1; q.push(k); } }); } return d; });
    return C;
  }
  near2(E, x, y, m) { const p = E.P(x, y, 0.4), k = Math.max(m || 1.6, m > 3 ? 5.5 : 0) * E.S; return p[0] > -k && p[0] < E.W + k && p[1] > -k && p[1] < E.H + k * 1.8; }

  // ---- 地面 ----
  // 雅鲁藏布江：自西向东，绕过南迦巴瓦拐个大弯，再往南走。每个点是 [x, y, 半宽]
  yarlung() { return [[3.9, 9.5, 0.05], [4.8, 9.9, 0.2], [6.2, 10.6, 0.36], [8, 10.5, 0.42], [9.6, 11, 0.46], [11.4, 10.9, 0.5], [12.6, 11.3, 0.52], [14, 11.5, 0.54], [15.6, 11.75, 0.5], [17.4, 11.4, 0.48], [19.4, 11.3, 0.46], [21, 11.2, 0.48], [22, 11.5, 0.56], [22.9, 12.9, 0.56], [23.8, 14.6, 0.58], [25.6, 15.1, 0.58], [27.4, 14.6, 0.56], [29.2, 13.6, 0.54], [30.7, 13.5, 0.54], [31.5, 14.8, 0.56], [30.9, 16.7, 0.6], [30.4, 18.6, 0.66], [30.8, 21, 0.75], [30.5, 40, 0.9]]; }
  smooth(K, n) { const o = []; for (let i = 0; i < K.length - 1; i++) { const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n; o.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } } o.push(K[K.length - 1]); return o; }
  // 一条中线撑成一片，grow 是两边各多出多少
  strip(l, grow) { const A = [], B = []; l.forEach((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = p[2] + grow, u = (-(b[1] - a[1]) / d) * w, v = ((b[0] - a[0]) / d) * w; A.push([p[0] + u, p[1] + v]); B.push([p[0] - u, p[1] - v]); }); return A.concat(B.reverse()); }
  lakes() {
    const blob = (cx, cy, rx, ry, sd) => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, r = 1 + 0.09 * Math.sin(2 * a + sd) + 0.07 * Math.sin(3 * a + sd * 2.3); return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]; });
    return this.pools || (this.pools = [
      { p: blob(10.5, 7.5, 1.95, 1.1, 0.6), c: '#2f86c0' }, // 纳木错
      { p: blob(6.5, 7.9, 1.35, 0.85, 2.2), c: '#3a93c4' }, // 色林错
      { p: blob(2.7, 8.6, 0.85, 0.62, 1.1), c: '#2f86c0' }, // 玛旁雍错
      { p: this.strip(this.smooth([[-4.6, 1.6, 0.2], [-3.4, 1.9, 0.42], [-2.2, 1.6, 0.36], [-1.2, 2.3, 0.4], [-0.3, 2.1, 0.2]], 5), 0), c: '#2f8fb8' }, // 班公湖，细长一条
      { p: this.strip(this.smooth([[17.0, 17.7, 0.25], [17.9, 17.4, 0.45], [18.9, 17.8, 0.48], [19.9, 17.4, 0.4], [20.8, 17.8, 0.42], [20.5, 18.7, 0.4], [19.5, 18.9, 0.38], [18.8, 19.3, 0.22]], 5), 0), c: '#27a5b4' }, // 羊湖
      { p: blob(24.9, 7.1, 0.75, 1.15, 1.2), c: '#3ba08f' }, // 巴松措
    ]);
  }
  wet(x, y) { const c = this.course || (this.course = this.smooth(this.yarlung(), 6)); if (c.some((p) => Math.hypot(p[0] - x, p[1] - y) < p[2] + 0.1)) return true; return this.lakes().some(({ p }) => { let s = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) s = !s; return s; }); }
  ground(E) {
    const g = E.g, W = E.W, H = E.H, S = E.S, rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }; g.fillStyle = '#b7bd74'; g.fillRect(0, 0, W, H);
    // 各地底色慢慢过渡：西边土黄，北边草黄，东南翠绿
    const wash = (x, y, r, c) => { const p = E.P(x, y, 0); if (p[0] < -r * S * 1.5 || p[0] > W + r * S * 1.5 || p[1] < -r * S * 1.2 || p[1] > H + r * S * 1.2) return; g.save(); g.translate(p[0], p[1]); g.scale(1.35, 0.95); const h = g.createRadialGradient(0, 0, 0, 0, 0, r * S); h.addColorStop(0, 'rgba(' + c + ',1)'); h.addColorStop(0.55, 'rgba(' + c + ',.75)'); h.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = h; g.fillRect(-r * S, -r * S, r * S * 2, r * S * 2); g.restore(); };
    [[-2, 7, 9, '214,180,122'], [3, 11, 6, '212,182,126'], [4, 2, 8, '209,186,120'], [11, 1, 8, '202,190,114'], [8, 8, 6, '196,190,114'], [18, -2, 9, '190,190,106'], [6, 17, 9, '206,186,126'], [14, 16, 8, '200,190,112'], [18.6, 8, 6, '160,192,106'], [18, 12.5, 6, '178,192,106'], [26, 4, 7, '150,182,94'], [31, 5, 8, '138,176,90'], [30, 12, 9, '128,178,84'], [25, 17, 8, '134,182,88']].forEach((a) => wash(...a));
    // 江和湖
    const c = this.course || (this.course = this.smooth(this.yarlung(), 6)), beds = [[c, '#5ba6b6']], brook = this.smooth([[24.9, 8.2, 0.12], [25.4, 9.3, 0.14], [25.1, 10.4, 0.02]], 5);
    const face = (pts, col) => { g.beginPath(); pts.forEach((p, i) => { const q = E.P(p[0], p[1], 0); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = col; g.fill(); };
    face(this.strip(brook, 0.13), '#dcc48c'); face(this.strip(c, 0.24), '#dcc48c'); face(this.strip(c, 0.1), '#8cc6cc'); face(this.strip(brook, 0.02), '#5ba6b6'); face(this.strip(c, 0), '#4f9fb2');
    this.lakes().forEach((l) => { this.shape(E, l.p, null, '#e2cf9c', 0.34); this.shape(E, l.p, l.c, '#9ad4dc', 0.13); });
    // 草、碎石和水纹
    const k4 = [E.unproject(0, 0), E.unproject(W, 0), E.unproject(W, H), E.unproject(0, H)], x0 = Math.floor(Math.min(...k4.map((p) => p[0]))), x1 = Math.ceil(Math.max(...k4.map((p) => p[0]))), y0 = Math.floor(Math.min(...k4.map((p) => p[1]))), y1 = Math.ceil(Math.max(...k4.map((p) => p[1])));
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let n = 0; n < 2; n++) { const r = rnd(x + n * 41, y), u = x + r - 0.5, v = y + rnd(y, x + n * 17) - 0.5, p = E.P(u, v, 0); if (p[0] < -40 || p[0] > W + 40 || p[1] < -20 || p[1] > H + 20) continue; if (this.wet(u, v)) { g.globalAlpha = 0.24 + Math.sin(E.t * 0.6 + r * 9) * 0.1; E.line([E.P(u, v, 0), E.P(u + 0.26 + r * 0.26, v, 0)], '#ffffff', S * 0.03); g.globalAlpha = 1; } else if (r > 0.35 && !this.taken.has(Math.round(u) + ',' + Math.round(v))) { if (r > 0.86 && u < 23) { E.oval([p[0], p[1] + S * 0.02], S * 0.07, S * 0.045, '#9c8a66'); E.oval(p, S * 0.06, S * 0.04, '#cdbd98'); } else { g.globalAlpha = 0.5; const t = S * (0.05 + r * 0.05); E.line([[p[0] - t, p[1] - t], p, [p[0], p[1] - t * 1.5]], u > 23 ? '#5f8f3f' : '#90903f', S * 0.022); E.line([p, [p[0] + t, p[1] - t]], u > 23 ? '#5f8f3f' : '#90903f', S * 0.022); g.globalAlpha = 1; } } }
    // 路基和桥
    this.C.forEach((t) => { if (!this.near2(E, t.x, t.y)) return; const F = E.frame(t.x, t.y, 0, false, 1); if (t.type === 'road') { F.box(-0.62, -0.62, -0.3, 0.62, 0.62, 0.02, '#8b7a68', '#8a7565'); } else F.top(-0.6, -0.6, 0.6, 0.6, 0.004, '#8a7565'); });
  }
