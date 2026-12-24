  constructor(props) {
    super(props);
    this.state = { phase: 'busy', talks: [], picks: [], items: [], last: 0, over: null };
    this.hold = (el) => { if (el && !this.E) this.boot(el); };
  }
  componentWillUnmount() { if (this.E) this.E.stop(); }
  boot(el) {
    const MODE = '@@MODE@@', E = (this.E = this.iso(el)); this.R = this.route(); this.L = this.layout(MODE); this.V = this.L.V; this.auto = MODE === 'tv'; this.turnNo = 0; this.falls = []; this.hot = []; this.marks = []; this.lit = 1; this.dice = null; this.lens = { m: 1, x: this.L.W / 2, y: this.L.H / 2, on: null, want: 1.3 };
    const { PL, at, H } = this.L; this.seats = at.map(([x, y], k) => { const right = k < 2, under = MODE === 'tv' ? k === 0 || k === 3 : k === 1 || k === 2; return { l: right ? 'auto' : x + 'px', r: right ? this.L.W - x - PL.w + 'px' : 'auto', t: under ? y + PL.h + 8 + 'px' : 'auto', b: under ? 'auto' : H - y + 8 + 'px' }; });
    // 0 冬 蓝，1 夏 绿，2 春 红，3 秋 黄
    this.K4 = ['#3d6c98', '#3f7d5f', '#bb4c64', '#b98326']; const mk = (i, k, name) => ({ i, k, name, ch: name[1], bg: this.K4[k], on: false, say: '', miss: 0 }); this.P4 = [mk(0, 1, '阿敏'), mk(3, 2, '大伟'), mk(2, 3, '小林'), mk(1, 0, '老陈')];
    this.deal([[45, 8, -1, -1], [14, 27, -1, -1], [33, -1, -1, 56], [22, 3, -1, -1]]); E.fix = { s: this.V.S, cx: 0, cy: 0, bx: 0, by: 0 }; E.draw = () => this.paintAir(); E.start(); this.touch(el); this.sync(); this.run();
  }
  deal(at) { this.fleet = this.fleet || []; this.fleet.length = 0; at.forEach((l, k) => l.forEach((s, n) => { const o = { k4: k, k, get home() { return this.done; }, n, s, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, fast: false, idle: s < 0, shield: false, done: s >= 56, dx: 0 }; this.park(o); this.fleet.push(o); })); this.bag = ['wind', 'guard']; this.boost = 0; this.rank = []; this.P4.forEach((p) => { p.miss = 0; p.say = ''; }); }
  park(o) { const p = this.R.at(o.k4, o.done ? -1 : o.s, o.n); o.x = p[0]; o.y = p[1]; o.z = p[2]; o.yaw = this.head(o); o.pitch = o.roll = 0; }
  head(o) { if (o.s < 0 || o.done) return ((o.k4 * 90 + 180) * Math.PI) / 180; if (o.s >= 56) return ((o.k4 * 90 + 90) * Math.PI) / 180; const a = this.R.at(o.k4, o.s), b = this.R.at(o.k4, Math.min(56, o.s + 1)); return Math.atan2(b[1] - a[1], b[0] - a[0]); }
  // 直接点棋盘上的飞机也能选
  touch(el) { const E = this.E; el.addEventListener('pointerup', (e) => { if (this.state.phase !== 'choose') return; const r = el.getBoundingClientRect(), k = el.clientWidth / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; let best = null, q = 34; this.hot.forEach((o) => { const p = this.V.P(o.x + (o.dx || 0), o.y, 0.4), l = Math.min(Math.hypot(p[0] - x, p[1] - y), Math.hypot(p[0] + this.V.S * 0.72 - x, p[1] - this.V.S * 0.7 - y)); if (l < q) { q = l; best = o; } }); if (best) this.answer(best); }); }
  sync(o) {
    const kit = { wind: { name: '顺风', desc: '多走 3 格' }, guard: { name: '护航', desc: '挡一次撞' } };
    this.setState({ talks: this.P4.filter((p) => p.say).map((p) => ({ ...this.seats[p.k], y: this.seats[p.k].t, bg: p.bg, t: p.say })), items: this.bag.map((id, n) => ({ ...kit[id], use: () => this.use(id, n) })), ...(o || {}) });
  }
  async tell(p, t, ms) { p.say = t; this.sync(); if (ms) { await this.E.wait(ms); if (p.say === t) { p.say = ''; this.sync(); } } }
  ask(o) { return new Promise((ok) => { this.reply = ok; this.sync(o); }); }
  answer(v) { const r = this.reply; if (r) { this.reply = null; r(v); } }
  async use(id, n) {
    if (this.state.phase !== 'roll' || (id === 'wind' && this.boost)) return; const me = this.P4[0], out = this.fleet.filter((f) => f.k4 === 1 && f.s >= 0 && f.s < 56), o = out.filter((f) => f.s <= 50 && !f.shield).sort((a, b) => b.s - a.s)[0];
    if (!out.length || (id === 'guard' && !o)) { await this.tell(me, out.length ? '现在没有飞机会被撞' : '还没有飞机在外面', 1000); return; }
    this.bag.splice(n, 1); if (id === 'guard') { o.shield = true; this.shed(o.x, o.y, 0.6, 1, 8, 1); await this.tell(me, (o.n + 1) + ' 号机有护航了', 1100); } else { this.boost = 3; await this.tell(me, '这次多走 3 格', 1100); }
  }
  // 算出走 n 步以后会发生什么，按钮上直接写出来
  plan(o, n) {
    const R = this.R; if (o.s >= 56) return null; if (o.s < 0) return n === 6 ? { t: '起飞', stops: [0], end: 0, hits: [] } : null;
    const s = Math.min(56, o.s + n), stops = [s]; let fly = false; if (s < 50 && s % 4 === 2) { if (s !== 18) stops.push(s + 4); if (s === 18 || s + 4 === 18) { stops.push(30); fly = true; } }
    // 每一处落脚都会撞机，不只是最后一格；撞上护航就弹回原地，后面不走了
    const at = (q) => (q > 0 && q <= 50 ? this.fleet.filter((f) => f.k4 !== o.k4 && f.s > 0 && f.s <= 50 && R.idx(f.k4, f.s) === R.idx(o.k4, q)) : []), hits = []; let wall = false; for (let i = 0; i < stops.length && !wall; i++) { const l = at(stops[i]), g = l.find((f) => f.shield); if (g) { hits.push(g); wall = true; } else hits.push(...l); }
    const sent = [...new Set(hits.filter((f) => !f.shield).map((f) => this.P4.find((p) => p.k === f.k4).name))].join('和');
    if (wall) return { t: (sent ? '撞走' + sent + '，再' : '会') + '撞上护航，弹回来', stops, end: o.s, fly: false, hit: null, hits, wall };
    const end = stops[stops.length - 1], who = [...new Set(hits.map((f) => this.P4.find((p) => p.k === f.k4).name))], go = end === 56 ? '到家' : end > 50 && o.s <= 50 ? '进终点跑道' : fly ? (s === 18 ? '走航线，飞到对面' : '跳进航线，飞到对面') : stops.length > 1 ? '同色，再跳 4 格' : '走 ' + n + ' 格', short = fly ? '飞到对面' : stops.length > 1 ? '再跳 4 格' : '';
    return { t: who.length ? '撞走' + who.join('和') + (short ? '，' + short : '') : go, stops, end, fly, hit: hits[0] || null, hits };
  }
  async run() { const E = this.E; await E.wait(1200); while (!E.dead) { for (let i = 0; i < 4 && !E.dead; i++) { await this.turn(this.P4[i], 0); if (this.rank.length) break; } if (this.rank.length) await this.finish(); } }
  async finish() {
    const E = this.E, far = (p) => this.fleet.filter((f) => f.k4 === p.k).reduce((a, f) => a + Math.max(0, f.s), 0), order = [...this.P4].sort((a, b) => far(b) - far(a)), list = order.map((p, i) => ({ n: i + 1, name: p.name, ch: p.ch, bg: p.bg, t: this.fleet.filter((f) => f.k4 === p.k && f.done).length + ' 架到家' }));
    for (let i = 0; i < 6; i++) { this.shed(3 + i * 2.2, 5 + (i % 2) * 3, 2, order[0].k, 14, 2.4); await E.wait(160); }
    if (this.auto) { this.sync({ over: { who: order[0].name, bg: order[0].bg, list } }); await E.wait(6000); } else await this.ask({ phase: 'over', over: { who: order[0].name, bg: order[0].bg, list } });
    this.deal([0, 1, 2, 3].map(() => [0, -1, -1, -1])); this.sync({ over: null, phase: 'busy' });
  }
  async turn(p, sixes) {
    const E = this.E, mine = p.i === 0 && !this.auto, my = this.fleet.filter((f) => f.k4 === p.k); this.P4.forEach((q) => { q.on = q === p; }); this.turnNo++; this.lit = p.k;
    if (mine) await this.ask({ phase: 'roll', picks: [] }); else { this.sync({ phase: 'busy', picks: [] }); await E.wait(420); }
    let v = 1 + Math.floor(Math.random() * 6); if (this.turnNo === 1) v = 4; if (my.every((f) => f.s < 0 || f.done) && ++p.miss > 3) v = 6; if (v === 6) p.miss = 0; this.sync({ phase: 'busy' });
    this.dice = { k: 0, v }; await E.tween(850, (k) => { this.dice.k = k; }, 'lin'); this.lastV = v; await E.wait(380);
    const off = () => { this.dice = null; };
    if (v === 6 && sixes === 2) { off(); if (mine) this.boost = 0; await this.tell(p, '第三个 6，不算', 1200); return; }
    const n = v + (mine && this.boost ? this.boost : 0); if (mine) this.boost = 0; let opts = my.map((o) => ({ o, w: this.plan(o, o.s < 0 ? v : n) })).filter((q) => q.w); const park = opts.find((q) => q.o.s < 0); opts = opts.filter((q) => q.o.s >= 0 || q === park);
    if (!opts.length) { off(); await this.tell(p, '掷了 ' + v + '，要 6 才能起飞', 1100); return; }
    const score = (q) => (q.w.wall ? -90 : 0) + (q.w.hit ? 60 : 0) + (q.w.fly ? 40 : 0) + (q.w.end === 56 ? 80 : 0) + (q.o.s < 0 ? 30 : 0) + q.w.stops.length * 6 + q.w.end * 0.2; opts.sort((a, b) => score(b) - score(a)); let pick = opts[0];
    if (mine && opts.length > 1) { off(); this.hot = opts.map((q) => q.o); this.marks = opts.map((q) => { const c = q.w.wall ? [q.o.x, q.o.y] : this.R.at(1, q.w.end, 0); return { x: c[0], y: c[1], k: 1 }; }); const o = await this.ask({ phase: 'choose', last: n > v ? v + ' 加 ' + (n - v) : v + ' 点', picks: opts.map((q, i) => ({ t: q.w.t, n: q.o.n + 1, bg: i ? '#fbf8ee' : '#3f7d5f', ink: i ? '#45413c' : '#fffdf4', go: () => this.answer(q.o) })) }); pick = opts.find((q) => q.o === o) || pick; this.hot = []; this.marks = []; } else off();
    p.say = '掷了 ' + v + '，' + pick.w.t; this.sync({ phase: 'busy', picks: [] }); await this.go(pick.o, pick.w, p); p.say = ''; this.sync(); if (my.every((f) => f.done)) { this.rank.push(p); return; } if (v === 6 && !E.dead) { await this.tell(p, '掷到 6，再来一次', 700); await this.turn(p, sixes + 1); }
  }
  turnTo(o, y, k) { let d = y - o.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; o.yaw += d * k; o.roll += (Math.max(-0.5, Math.min(0.5, d * 0.9)) - o.roll) * 0.2; }
  async go(o, w, p) {
    const E = this.E, R = this.R, s0 = o.s; o.idle = false; o.fast = true;
    if (o.s < 0) { const a = [o.x, o.y], b = R.at(o.k4, 0), h = Math.atan2(b[1] - a[1], b[0] - a[0]); await E.tween(1000, (k) => { o.x = a[0] + (b[0] - a[0]) * k; o.y = a[1] + (b[1] - a[1]) * k; o.z = 0.1 + Math.sin(k * Math.PI) * 1.5; o.pitch = Math.cos(k * Math.PI) * 0.4; this.turnTo(o, h, 0.16); }); o.s = 0; this.park(o); this.shed(o.x, o.y, 0.3, o.k4, 9, 1); o.fast = false; return; }
    // 一格一格走，经过的格子亮一下，数得清步数
    const walk = async (to) => { const dir = to >= o.s ? 1 : -1, n = Math.abs(to - o.s); for (let i = 1; i <= n; i++) { const a = R.at(o.k4, o.s), q = o.s + dir, b = R.at(o.k4, q), h = Math.atan2(b[1] - a[1], b[0] - a[0]); await E.tween(i === n ? 210 : 165, (k) => { o.x = a[0] + (b[0] - a[0]) * k; o.y = a[1] + (b[1] - a[1]) * k; o.z = 0.1 + Math.sin(k * Math.PI) * 0.42; this.turnTo(o, h, 0.34); }, 'lin'); o.s = q; o.z = 0.1; const c = q > 0 && q <= 50 ? R.ring[R.idx(o.k4, q)] : q > 50 && q < 56 ? R.lane[o.k4][q - 51] : null; if (c) c.hit = E.t; } o.pitch = o.roll = 0; };
    const arc = async (to, high) => { const a = [o.x, o.y], b = R.at(o.k4, to), h = Math.atan2(b[1] - a[1], b[0] - a[0]); let last = 0; if (high) this.lens.on = o; await E.tween(high ? 2100 : 620, (k) => { const e = k * k * (3 - 2 * k); o.x = a[0] + (b[0] - a[0]) * e; o.y = a[1] + (b[1] - a[1]) * e; o.z = 0.1 + Math.sin(k * Math.PI) * (high ? 2.4 : 1); this.turnTo(o, h, 0.2); o.pitch = Math.cos(k * Math.PI) * (high ? 0.5 : 0.35); if (high) { o.roll = Math.sin(k * Math.PI * 2) * 0.75; if (k - last > 0.07) { last = k; this.shed(o.x, o.y, o.z, o.k4, 1, 0.35); } } }, 'lin'); o.s = to; this.park(o); const c = to > 0 && to <= 50 ? R.ring[R.idx(o.k4, to)] : null; if (c) c.hit = E.t; if (high) { await E.wait(200); this.lens.on = null; } };
    for (let i = 0; i < w.stops.length; i++) {
      const t = w.stops[i]; if (i === 0) await walk(t); else { await E.wait(160); await arc(t, w.fly && i === w.stops.length - 1); }
      const here = t > 0 && t <= 50 ? w.hits.filter((q) => q.s > 0 && q.s <= 50 && R.idx(q.k4, q.s) === R.idx(o.k4, t)) : [], safe = here.find((q) => q.shield); o.yaw = this.head(o); if (safe) { await this.crash(safe, o); await arc(s0, false); break; } for (const q of here) await this.crash(q, o);
    }
    o.yaw = this.head(o); o.fast = false;
    if (o.s >= 56) { p.say = '到家啦！'; this.sync(); this.lens.on = { x: o.x, y: o.y }; this.shed(o.x, o.y, 0.6, o.k4, 26, 2); await E.wait(900); this.lens.on = null; const a = [o.x, o.y], b = R.at(o.k4, -1, o.n); o.fast = true; await E.tween(900, (k) => { o.x = a[0] + (b[0] - a[0]) * k; o.y = a[1] + (b[1] - a[1]) * k; o.z = 0.1 + Math.sin(k * Math.PI) * 1.6; this.turnTo(o, Math.atan2(b[1] - a[1], b[0] - a[0]), 0.2); }); o.done = true; o.since = E.t; o.shield = false; o.fast = false; this.park(o); this.sync(); await E.wait(400); }
    await E.wait(E.still() ? 2400 : 260);
  }
  // 被撞的飞机不炸，像一片叶子晃着飘回自己的停机坪
  async crash(q, by) {
    const E = this.E, own = this.P4.find((p) => p.k === q.k4); if (q.shield) { q.shield = false; this.shed(q.x, q.y, 0.5, q.k4, 8, 1); await this.tell(own, '护航挡住了', 900); return; }
    own.say = '我的飞机！'; this.sync(); this.lens.on = q; this.shed(q.x, q.y, 0.5, q.k4, 9, 1.4); this.shed(q.x, q.y, 0.5, by.k4, 5, 1.2); const a = [q.x, q.y, q.yaw], c = this.R.at(q.k4, -1, q.n), n = Math.max(1700, 1100 + Math.hypot(c[0] - a[0], c[1] - a[1]) * 70), side = Math.atan2(c[1] - a[1], c[0] - a[0]) + Math.PI / 2; q.fast = true;
    await E.tween(n, (k) => { const e = k * k * (3 - 2 * k), sw = Math.sin(k * Math.PI * 5) * (1 - k); q.x = a[0] + (c[0] - a[0]) * e + Math.cos(side) * sw * 0.9; q.y = a[1] + (c[1] - a[1]) * e + Math.sin(side) * sw * 0.9; q.z = 0.1 + Math.sin(Math.min(1, k * 1.25) * Math.PI) * 1.9 * (1 - k * 0.4); q.roll = Math.cos(k * Math.PI * 5) * 0.8 * (1 - k); q.pitch = Math.sin(k * Math.PI * 5) * 0.35 * (1 - k); q.yaw = a[2] + k * 5; if (k > 0.45 && this.lens.on === q) this.lens.on = null; }, 'lin'); this.lens.on = null; q.s = -1; q.idle = true; q.fast = false; this.park(q); await E.wait(E.still() ? 2000 : 220); own.say = ''; this.sync();
  }
  renderVals() { const s = this.state, ph = s.phase, B = this.L ? this.L.BTN : { x: 0, y: 0, rx: 0, ry: 0 }; return { hold: this.hold, talks: s.talks, items: s.items, picks: s.picks, last: s.last, canRoll: ph === 'roll', choosing: ph === 'choose', roll: () => this.answer(true), bl: B.x - B.rx + 'px', bt: B.y - B.ry + 'px', bw: B.rx * 2 + 'px', bh: B.ry * 2 + 'px', isOver: !!s.over, over: s.over || { list: [] }, canAgain: ph === 'over', again: () => this.answer(true) }; }
