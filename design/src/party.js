  // ---------- 拿主意 ----------
  // 所有要人选的地方都走 poll：单机自己点，电脑自己算；联机时真人的主意由服务器编好号发给全桌，各家照同一份往下演。
  // me 是你坐第几位，大屏和服务器上没有“你”，是 -1。wire 是联机的那根线，单机没有
  human(p) { return this.wire ? this.wire.seats[p.i].human : p.i === this.me; }
  self() { return this.P4[Math.max(0, this.me)]; }
  // 界面上的先后：自己排第一，后面按座位接着转
  around() { const k = Math.max(0, this.me); return this.P4.map((_, n) => this.P4[(k + n) % this.P4.length]); }
  // 影响输赢的随机数只从这里拿。联机时每拿一次主意换一颗新种子，谁也没法提前知道
  rnd() { return this.luck ? this.luck() : Math.random(); }
  sprout(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // 同时问几个人，返回每个人的主意。ui 自己怎么点，ok 合不合规，bot 电脑怎么选
  async poll(who, kind, o) {
    const ask = who.filter((p) => this.human(p)), got = !ask.length ? [] : this.wire ? await this.relay(ask, kind, o) : [await o.ui(ask[0])];
    return who.map((p) => { const k = ask.indexOf(p); return k < 0 || got[k] === 'bot' ? o.bot(p) : got[k]; });
  }
  async decide(p, kind, o) { return (await this.poll([p], kind, o))[0]; }
  async relay(ask, kind, o) {
    const W = this.wire, n = W.n++, me = ask.find((p) => p.i === this.me), wait = W.need(n, { seats: ask.map((p) => p.i), kind, ok: (k, v) => !!o.ok(ask[k], v) }); let open = !!me && !W.log[n], shut = null;
    if (open) shut = Promise.resolve(o.ui(me)).then((v) => { if (open) { open = false; W.give(n, v); } });
    const e = await wait; if (open) { open = false; this.answer(null); } await shut; this.luck = this.sprout(e.seed); return e.v;
  }
  // 接上联机的线，摆开这一局。各家种子一样，摆出来的就一样
  join(w) { this.wire = w; this.me = w.me; this.chart(w.map); this.span(w.days); this.luck = this.sprout(w.seed); this.party = w.seats.map((q) => q.cast); this.open(1); }
  // 选一张卡：-1 是不选
  within(n, skip) { return (_, v) => Number.isInteger(v) && v < n && v >= (skip ? -1 : 0); }
  // ---------- 真人的回合 ----------
  // 掷骰前能买卖股份、给一间铺加盖、出一张牌、抄近巷。做完一样再问下一样，直到掷骰
  async play(p) {
    const mine = p.i === this.me;
    // 每局头一次能加盖时提醒一句，之后不再打扰
    if (mine && this.hinted !== this.C && this.C.some((c) => c.own === p.i && this.canGrow(p, c))) { this.hinted = this.C; this.say('点自己的铺，可以加盖一层', 3200); }
    for (let first = true; ; first = false) {
      const v = await this.decide(p, 'turn', { ui: () => this.ask({ phase: 'roll', ...(first ? { sheet: null, look: null } : {}) }).then((r) => { if (r && r[0] !== 'deal') this.sync({ phase: 'busy', sheet: null, look: null }); return r; }), ok: (q, r) => this.legal(q, r), bot: () => null });
      if (!v) { this.sync({ phase: 'busy', sheet: null, look: null }); this.dabble(p); return this.think(p); }
      const [act, a, b] = v; if (act === 'deal') { this.deal2(p, a, b); this.sync(); continue; }
      if (act === 'use') { if (await this.cast(p, a)) { p.hand.splice(p.hand.indexOf(a), 1); this.used = this.turnNo; } this.near(p); this.sync({ toast: '' }); continue; }
      if (act === 'up') { await this.grow(p, this.C[a]); continue; }
      if (act !== 'pick') return 0; p.hand.splice(p.hand.indexOf('walk'), 1); this.used = this.turnNo; this.cue('c_walk'); this.tick(p, 'cards'); if (!mine) await this.reveal('walk', { by: p.name + '打出' }, 1000); return a;
    }
  }
  legal(p, v) {
    if (!Array.isArray(v) || v.length > 3) return false; const [act, a, b] = v, card = (id) => p.hand.includes(id) && this.used !== this.turnNo;
    if (act === 'roll') return v.length === 1; if (act === 'pick') return v.length === 2 && Number.isInteger(a) && a > 0 && a < 7 && card('walk');
    if (act === 'use') return v.length === 2 && a !== 'walk' && card(a) && !!this.kit()[a].now && this.ready(p, a);
    if (act === 'up') return v.length === 2 && Number.isInteger(a) && !!this.C[a] && this.C[a].own === p.i && this.canGrow(p, this.C[a]);
    return act === 'deal' && Object.keys(this.board()).includes(a) && (b === 1 ? p.money >= this.mkt[a].p : b === -1 && p.stk[a] > 0);
  }
  // 洗牌
  shuffle(l) { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // 一回合完了各家对一次账：钱、地、牌、行情拼起来压成一个数
  tally() {
    const s = JSON.stringify([this.round, this.act, this.rule, this.para, this.para2, this.day.id, this.fire, this.nails, this.blocks, this.stalls, this.shut, this.items, this.P4.map((p) => [p.money, p.pos, p.hand, p.ride, p.flat, p.cap, p.safe, p.tank, p.stk, p.quest, p.held, p.hit, p.small, p.guard, p.nudge, p.free, p.bust, !!p.rest, p.miles, p.bag, p.bagN,p.protection,p.rescuedAt,p.viaBridge,p.got,p.paid]), this.C.map((c) => [c.own, c.lv, c.biz, c.sweet,c.wall,c.invested]), this.npc.map((n) => [n.pos, n.host, n.left]), Object.values(this.mkt).map((m) => [m.p, m.push])]);
    let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h;
  }
  // ---------- 竞价和要手快的两个小戏 ----------
  // 竞价：全桌一起出，亮出来最高的领先，没人再加就成交
  async auction2(c, k) {
    const E = this.E, P4 = this.P4, ten = (n) => Math.round(n / 10) * 10, base = ten(c.price * k), up = Math.max(20, ten(c.price * 0.1)), big = up * 3; if (!P4.some((p) => p.money >= base)) return;
    const cap = P4.map((p) => Math.min(p.money * 0.7, c.price * (0.6 + this.rnd() * 0.7) * (this.street(c.g).every((q) => q === c || q.own === p.i) ? 1.5 : 1))), bids = [0, 0, 0, 0]; let high = base - up, who = -1, open = false, call = '起拍 ' + base; this.hot = c.i; if (Math.hypot(c.x - E.cam.x, c.y - E.cam.y) > 1.6) { E.look(c.x, c.y + 0.2, 0.5); await E.wait(700); }
    const tall = E.H > E.W ? 78 : E.H < 380 ? 72 : 122, show = () => { if (this.me < 0) return; const can = open && who !== this.me, m = this.self().money; this.sync({ book: null, phase: 'bid', bid: { hh: tall + 'px', ...this.beside(c), name: c.name, c: c.c, call, bars: this.around().map((p) => ({ pic: this.face4(p), ch: p.ch, bg: p.bg, v: bids[p.i] || '', h: Math.round(8 + Math.min(1, bids[p.i] / (c.price * 1.6)) * (tall - 34)) + 'px', op: who === p.i ? 1 : 0.5 })), can: can && m >= high + up, a: '出 ' + (high + up), b: '出 ' + (high + big), canB: can && m >= high + big, canC: can } }); };
    for (let n = 0; n < 12; n++) {
      const l = P4.filter((p) => p.i !== who && p.money >= high + up); if (!l.length) break; show();
      const got = await this.poll(l, 'bid', { ui: () => new Promise((ok) => { const done = (v) => { open = false; this.offer = null; show(); ok(v); }; open = true; this.reply = done; this.offer = (v) => { this.reply = null; done(v ? (v > 20 ? 2 : 1) : 0); }; show(); }), ok: (p, v) => v === 0 || v === 1 || (v === 2 && p.money >= high + big), bot: (p) => (cap[p.i] >= high + up && this.rnd() < 0.85 ? (cap[p.i] >= high + big * 1.5 && this.rnd() < 0.3 ? 2 : 1) : 0) });
      const top = Math.max(...got.map((v) => v || 0)); if (!top) break; const best = l.filter((_, i) => got[i] === top); who = best[Math.floor(this.rnd() * best.length)].i; high += top > 1 ? big : up; got.forEach((v, i) => { if (v) { bids[l[i].i] = high - (top > 1 && v < 2 ? big - up : 0); this.notePlay(l[i],c.name+' · 出价 '+bids[l[i].i],0,c); } }); call = P4[who].name + '出 ' + high; show(); this.fx('coin', 20); await E.wait(900);
    }
    this.offer = null; if (who >= 0) { call = '成交'; show(); this.cue('gavel'); } this.hot = -1; await E.wait(500); this.sync({ phase: 'busy', bid: null }); if (who >= 0) { await this.say(P4[who].name + '花 ' + high + ' 拍下' + c.name, 900); await this.build(P4[who], c, high,'竞拍购入'); } else await this.say(c.name + '没人要，先空着', 900);
  }
  // 龙舟、牦牛：各跑各的，比谁用的时间短。路上看到别人的位置是他们实时报的，名次以交上来的时间为准
  async dragon2() {
    const E = this.E, W = this.W.race, live = (v) => { if (this.wire) this.wire.live(v); }, R = (this.race = { pos: [0, 0, 0, 0], see: [0, 0, 0, 0], beat: [0, 0, 0, 0], end: [], cd: '', in: 0, words: [] }), bot = this.P4.map(() => 6600 + Math.floor(this.rnd() * 3000)), speed = E.rate; await this.event('dragon', '全员小戏', W[0], W[2], 2300); this.sync({ hud: false, book: null, peep: null }); E.rate = 1; E.tween(400, (k) => { R.in = k; });
    const t = await this.poll(this.P4, 'race', { ok: (_, v) => Number.isInteger(v) && v >= 2500 && v <= 40000, bot: (p) => bot[p.i], ui: async (p) => {
      this.sync({ phase: 'race', hud: false, book: null }); this.reply = () => { R.quit = true; }; await this.countdown(R, W[3] + '！'); R.go = true; const at = performance.now(); let ms = 0;
      for (let i = 0; i < 125 && R.pos[p.i] < 1 && !R.quit && !E.dead; i++) { await E.wait(100); ms = performance.now() - at; this.P4.forEach((q) => { if (!this.human(q)) { R.pos[q.i] = Math.min(1, ms / bot[q.i]); if (i % 3 === q.i % 3) R.beat[q.i] = E.t; } }); if (i % 2 === 0) live(Math.round(R.pos[p.i] * 100)); }
      this.reply = null; live(Math.round(R.pos[p.i] * 100)); R.go = false; if (this.P4.filter((q) => this.human(q)).length > 1) R.hold = W[4]; return Math.max(2500, Math.round(R.pos[p.i] < 1 ? 20000 + (1 - R.pos[p.i]) * 10000 : ms));
    } }), rank = this.P4.map((p) => p.i).sort((a, b) => t[a] - t[b] || a - b);
    R.stop = true; R.go = false; R.hold = ''; R.end = rank; this.sync({ phase: 'busy', hud: false }); await E.tween(700, (k) => { rank.forEach((i) => { const to = t[i] < 20000 ? 1 : 1 - (t[i] - 20000) / 10000; R.pos[i] += (to - R.pos[i]) * k; }); }); const tail = await this.award(t, { title: W[0], low: true, say: (v) => (v < 20000 ? (v / 1000).toFixed(1) + ' 秒' : '没到终点') }); await E.tween(300, (k) => { R.in = 1 - k; }); this.race = null; E.rate = speed; this.sync({ hud: true }); await this.comfort(tail);
  }
  // 捞鱼丸、打酥油茶：一人一份，时间到了把个数交上来
  async fishball2() {
    const E = this.E, W = this.W.scoop, live = (v) => { if (this.wire) this.wire.live(v); }, G = (this.pot = { in: 0, balls: [], got: [0, 0, 0, 0], left: 9, go: false, words: [] }), bot = this.P4.map(() => 10 + Math.floor(this.rnd() * 9)), speed = E.rate; await this.event('fishball', '全员小戏', W[0], W[1], 2300); this.bump = null; this.sync({ hud: false, book: null, peep: null }); E.rate = 1; await E.tween(300, (k) => { G.in = k; });
    const got = await this.poll(this.P4, 'scoop', { ok: (_, v) => Number.isInteger(v) && v >= 0 && v <= 80, bot: (p) => bot[p.i], ui: async (p) => {
      this.sync({ phase: 'catch', hud: false, book: null }); this.reply = () => { G.quit = true; }; await this.countdown(G, '开始'); G.go = true;
      for (let i = 0; i < 90 && !G.quit && !E.dead; i++) { await E.wait(100); G.left = 9 - i / 10; const now = E.now || 0; if (i % 4 === 0 && G.balls.filter((b) => !b.hit).length < 7) { const r = Math.sqrt(Math.random()) * 0.68, a = Math.random() * 6.283; G.balls.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, a: now, gold: Math.random() < 0.14, hit: false }); } G.balls = G.balls.filter((b) => now - b.a < 1.9 && !(b.hit && now - b.hit > 0.4)); this.P4.forEach((q) => { if (!this.human(q)) G.got[q.i] = Math.floor((bot[q.i] * i) / 89); }); if (i % 3 === 0) live(G.got[p.i]); }
      this.reply = null; G.go = false; G.left = 0; if (this.P4.filter((q) => this.human(q)).length > 1) G.hold = W[3]; return Math.min(80, G.got[p.i]);
    } });
    G.stop = true; G.go = false; G.hold = ''; G.got = got; this.sync({ phase: 'busy', hud: false }); const tail = await this.award(got, { title: W[0], say: (v) => v + W[4] }); await E.tween(300, (k) => { G.in = 1 - k; }); this.pot = null; E.rate = speed; this.sync({ hud: true }); await this.comfort(tail);
  }
  // 别人划到哪、捞了几个，只给画面看，不算数
  hint(k, v) { const R = this.race, G = this.pot; if (k === this.me) return; if (R && !R.end.length) { R.pos[k] = Math.max(R.pos[k], Math.min(1, v / 100)); R.beat[k] = this.E.t; } else if (G && !G.stop) G.got[k] = v; else if (this.toy && !this.fame) this.toy.got[k] = v; }
