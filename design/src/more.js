  // ==== 出行 ====
  // 走路 1 颗骰子；自行车 2 颗；小电驴 2 颗，送外卖赚钱；小汽车 3 颗，每回合要油钱，路上的东西捡不着
  rides() { return { foot: { name: '走路', dice: 1, price: 0, ms: 480 }, bike: { name: '自行车', dice: 2, price: 100, ms: 205, desc: '掷两颗骰子' }, scooter: { name: '小电驴', dice: 2, price: 220, ms: 175, desc: '两颗骰子。路过百货行赚 30' }, car: { name: '小汽车', dice: 3, price: 500, ms: 150, desc: '三颗骰子。捎客赚 50，油钱 10' } }; }
  mode(p) { return p.flat > 0 ? 'foot' : p.ride; }
  count(p) { const n = this.rides()[this.mode(p)].dice; return this.day.id === 'rain' && n > 1 ? n - 1 : n; }
  trade2(p) { return p.ride === 'foot' ? 0 : Math.round(this.rides()[p.ride].price / 20) * 10; }
  // 车坏两回合，只能走路。有保险单就赔一次
  async wreck(p, why) { if (this.mode(p) === 'foot') return false; const card = p.hand.indexOf('insure'); if (card >= 0) p.hand.splice(card, 1); if (card >= 0 || p.safe > 0) { if (card < 0) p.safe--; await this.say(why + '，好在' + p.name + '买了保险', 1100); return false; } p.flat = p.on ? 3 : 2; p.mood = 'sad'; this.fx('bad'); this.E.burst(this.E.P(p.x, p.y, 0.4), 16, ['#6d6470', '#cfc2a4'], 0.6); await this.say(why + '，' + p.name + '要走两回合路', 1200); p.mood = ''; return true; }
  // 开局都是走路。出门带什么，三样里挑一样
  async outset() {
    await this.event('morning', this.auto ? '新的一天' : '你是撑伞姑娘阿敏', this.ROUNDS + ' 轮定输赢', '走到空铺可以买，走到自己的铺可以加盖，走到别人的铺要付租。身家最高的赢', 4200, this.star && !this.auto ? this.star(0, 'calm') : '');
    const pick = async (p, i) => { if (i === 0) { p.ride = 'bike'; } else if (i === 1) { for (let k = 0; k < 2 && p.hand.length < p.cap; k++) { const all = Object.keys(this.kit()); p.hand.push(all[Math.floor(Math.random() * all.length)]); } } else p.money += 150; }, roll = () => { const x = Math.random(); return x < 0.6 ? 0 : x < 0.8 ? 1 : 2; };
    let i = roll(); if (!this.auto) i = Math.max(0, await this.show('出门带什么？', [['自行车', '一次掷两颗'], ['两张牌', '随机两张'], ['150 块', '早点买铺']].map((x) => ({ k: x[0], t: '', s: x[1], v: 0, tile: -1 })))); for (const p of this.P4) await pick(p, p.i ? roll() : i); this.sync(); await this.say('抽签：' + this.P4[this.first].name + '先走', 1400);
  }
  // 有多想换车
  itch(p) { const R = this.rides(), back = p.ride === 'foot' ? 0 : R[p.ride].price / 2, l = ['bike', 'scooter', 'car'].filter((r) => R[r].price > R[p.ride].price && p.money > R[r].price - back + 150); return l.length ? { bike: 80, scooter: 60, car: 75 }[l[l.length - 1]] : 0; }
  // 走一格：转身、迈步、镜头跟着
  gait(p) { return [0.68, 0.54, 0.9, 0.81, 0.5, 0.54, 0.62, 0.68][p.i]; }
  async stride(p, a, b, ms) {
    const E = this.E, h = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y); let k0 = 0; p.going = 1; await E.tween(ms, (k) => { p.x = a.x + (b.x - a.x) * k; p.y = a.y + (b.y - a.y) * k; this.face2(p, h, 0.24); p.step = (p.step + ((k - k0) * len) / (this.mode(p) !== 'foot' ? 1.1 : this.gait(p))) % 1; k0 = k; E.look(p.x, p.y + 0.2, 0.42); }, 'lin');
  }
  face2(p, h, k) { let d = h - p.dir; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; p.dir += d * k; }
  // ==== 商店 ====
  prices() { return { walk: 60, umbrella: 50, calm: 80, half: 60, work: 80, lamp: 50, swap: 40, stall: 50, fire: 50, fix: 50, pool: 70, mom: 40, sweet: 60, storm: 70, nail: 40, tow: 50, insure: 40 }; }
  goods(p, kind) {
    const R = this.rides(), half = this.day.id === 'fair' ? 0.5 : 1, cut = (n) => Math.round((n * half) / 10) * 10, back = p.ride === 'foot' ? 0 : Math.round(R[p.ride].price / 20) * 10, l = [];
    if (kind === 'garage') { ['bike', 'scooter', 'car'].filter((r) => r !== p.ride && R[r].price > R[p.ride].price).forEach((r) => l.push({ id: r, price: Math.max(10, cut(R[r].price) - back), ride: r, v: { bike: 60, scooter: 90, car: 120 }[r] })); if (p.flat > 0) l.push({ id: 'garage', price: cut(60), mend: true, v: 95 }); l.push({ id: 'insure', price: cut(50), card: 'insure', v: 20 }); if (p.ride === 'car') { if (!p.tank) l.push({ id: 'tank', price: cut(60), fuel: true, v: 30 }); ['nail', 'tow'].forEach((id) => l.push({ id, price: cut(50), card: id, v: 18 })); } return l.slice(0, 4); }
    const P = this.prices(), pool = Object.keys(P).sort(() => Math.random() - 0.5).slice(0, 3); if (p.ride !== 'car') { const r = ['bike', 'scooter', 'car'].find((x) => R[x].price > R[p.ride].price); l.push({ id: r, price: Math.max(10, cut(R[r].price) - back), ride: r, v: { bike: 80, scooter: 60, car: 75 }[r] }); pool.pop(); } pool.forEach((id) => l.push({ id, price: cut(P[id]), card: id, v: 30 + Math.random() * 30 })); if (p.cap < 6) l.push({ id: 'shop', price: cut(70), bag: true, v: 34 }); return l;
  }
  label(g) { const R = this.rides(); return g.ride ? this.face(g.id, { name: R[g.ride].name, desc: R[g.ride].desc }) : g.mend ? this.face('nail', { name: '补胎修车', desc: '马上能骑能开' }) : g.fuel ? this.face('car', { name: '加满油', desc: '到收市都不用付油钱' }) : g.bag ? this.face('shop', { name: '大口袋', desc: '手牌上限从 4 张加到 6 张' }) : this.face(g.id); }
  async buy(p, g) {
    this.gain(p, -g.price); if (g.ride) { p.ride = g.ride; p.flat = 0; this.push('ride', 0.08); this.tick(p, 'ride'); if (g.ride === 'car' && p.quest && p.quest.id === 'pick' && !p.quest.done) this.errand(p, false); this.E.burst(this.E.P(p.x, p.y, 0.6), 26, [p.bg, '#fff', '#eec257'], 0.9); } else if (g.mend) p.flat = 0; else if (g.fuel) p.tank = true; else if (g.bag) p.cap = 6; else if (g.card === 'insure' && p.hand.length >= p.cap) p.safe++; else p.hand.push(g.card); g.sold = true;
  }
  // 买完以后东西留在原位，只改价钱和能不能买
  restock(p, kind, list) {
    const R = this.rides(), back = this.trade2(p), half = this.day.id === 'fair' ? 0.5 : 1; list.forEach((g) => { if (g.sold) return; if (g.ride) { if (R[g.ride].price <= R[p.ride].price) g.gone = '有更好的了'; else g.price = Math.max(10, Math.round((R[g.ride].price * half) / 10) * 10 - back); } if (g.mend && p.flat < 1) g.gone = '车没坏'; if (g.fuel && p.ride !== 'car') g.gone = '开车才用'; }); return list;
  }
  async shop(p, kind) {
    const name = kind === 'garage' ? '车行' : '百货行'; let list = this.goods(p, kind); if (kind === 'shop') { p.money += 30; this.pop(p, '进店礼 +30', '#1f8a5b'); this.sync(); await this.E.wait(420); }
    if (p.i === 0 && !this.auto) {
      const show = () => this.sync({ phase: 'shop', book: null, shelf: { name, day: this.day.id === 'fair' ? '赶集日，全场半价' : kind === 'garage' && p.ride !== 'foot' && p.ride !== 'car' ? '旧车折价换新' : '', goods: list.map((g) => { const no = g.sold || g.gone || p.money < g.price || (g.card && g.card !== 'insure' && p.hand.length >= p.cap); return { ...this.label(g), price: g.sold ? '买好了' : g.gone ? g.gone : p.money < g.price ? '钱不够 ' + g.price : g.card && g.card !== 'insure' && p.hand.length >= p.cap ? '手牌满了' : '花 ' + g.price, op: no ? 0.5 : 1, go: async () => { const now = performance.now(); if (no || now - (this.tapAt || 0) < 350) return; this.tapAt = now; await this.buy(p, g); list = this.restock(p, kind, list); show(); } }; }) } });
      await new Promise((ok) => { this.reply = ok; show(); }); this.sync({ phase: 'busy', shelf: null }); return;
    }
    const ok = list.filter((g) => p.money > g.price + (g.ride ? 150 : 260) && !(g.card && g.card !== 'insure' && p.hand.length >= p.cap)).sort((a, b) => b.v - a.v)[0]; if (!ok) { await this.say(p.name + '在' + name + '逛了一圈', 800); return; } const f = this.label(ok); await this.buy(p, ok); await this.reveal(ok.ride || ok.card || (ok.bag ? 'shop' : ok.fuel ? 'car' : 'nail'), { name: f.name, desc: f.desc, by: p.name + '在' + name + '买了' }, 1200);
  }
  // ==== 大地皮和行当 ====
  trades() { return { inn: { name: '客栈', s: '每轮赚 20，来客按晚收钱' }, yard: { name: '车马行', s: '有车的人每回合给你 10' }, opera: { name: '戏园', s: '每轮每人给你 8 块' }, tea: { name: '茶楼', s: '每三轮一张牌，来客也给' } }; }
  // 点一下店面，用一句话说清它是谁的、做什么
  nameOf(c) { return c.biz ? this.trades()[c.biz].name : c.name; }
  tell(c) { if (c.type !== 'biz') return { shop: '百货行：卖牌、卖车，停在这里能进', garage: '车行：买车、换车、修车，停在这里能进', stage: '戏台：找一个人划拳，赢的拿钱' }[c.type]; if (c.own < 0) return '大地皮：' + c.price + ' 买下，开客栈、车马行、戏园或茶楼'; return this.P4[c.own].name + '的' + this.trades()[c.biz].name + '：' + (c.biz === 'inn' ? '住一晚 ' + Math.round(40 * this.ACT[this.act].m * c.lv) : '进店付 ' + this.ask4(c)) + '。' + { inn: '每轮另赚 ' + 20 * c.lv, yard: '有车的人每回合给 ' + 10 * c.lv, opera: '每轮每人给 ' + 8 * c.lv, tea: '每三轮得 ' + c.lv + ' 张牌' }[c.biz]; }
  // 每轮末尾：客栈有散客，戏园卖票，茶楼攒牌
  async takings() {
    for (const c of this.C.filter((q) => q.biz && q.own >= 0)) { const o = this.P4[c.own]; if (c.biz === 'inn') this.gain(o, 20 * c.lv); else if (c.biz === 'opera') { const v = 8 * c.lv; this.P4.forEach((q) => { if (q !== o) { q.money -= v; o.money += v; } }); this.pop(o, '+' + v * 3, '#1f8a5b'); await this.say(o.name + '的戏园开演，每人付 ' + v + ' 块戏票', 1200); } else if (c.biz === 'tea' && this.round % 3 === 0 && o.hand.length < o.cap) await this.deal(o, c.lv, '茶楼送来'); }
  }
  ask4(c) { const m = this.ACT[this.act].m * c.lv; return Math.round(({ inn: 140, yard: 80, opera: 100, tea: 90 }[c.biz] * m) / 10) * 10; }
  // 大地皮收多少：讨债先生跟着多五成，封顶是身家的四成
  bill(p, n, more, pal) { return Math.max(10, Math.min(Math.round((n * ((pal === undefined ? this.pal(p) : pal) === 'debt' ? 1.5 : 1)) / 10) * 10, Math.floor(((this.worth(p) + (more || 0)) * 0.4) / 10) * 10)); }
  async plaza(p, c, mine) {
    const E = this.E, T = this.trades();
    if (c.own < 0) {
      if (p.money < c.price) { await this.say('大地皮要 ' + c.price + '，' + p.name + '钱不够', 1000); return; } const l = Object.keys(T).filter((id) => !this.C.some((q) => q.biz === id)).sort(() => Math.random() - 0.5).slice(0, 3).map((id) => ({ id, k: T[id].name, t: '', s: T[id].s, v: (p.money > c.price + 150 ? 40 : -40) + { inn: 9, yard: 8, opera: 10, tea: 8 }[id], tile: -1 })), i = await this.choose(p, '花 ' + c.price + ' 买下大地皮，开什么店？', l, '不买', 0); if (i < 0) return;
      this.gain(p, -c.price); c.own = p.i; c.biz = l[i].id; c.lv = 1; c.grow = 0; this.sync(); await E.tween(620, (k) => { c.grow = k; }, 'back'); c.grow = 1; E.burst(E.P(c.site[0], c.site[1], 0.6), 34, ['#eec257', '#fff', p.bg], 0.9); await this.say(p.name + '花 ' + c.price + ' 开了' + T[c.biz].name, 1300); return;
    }
    if (c.own === p.i) return this.raise(p, c, mine); const o = this.P4[c.own]; if (p.free) { await this.say(p.name + '这回合免租', 900); return; }
    let n = this.ask4(c), v = 0; if (c.biz === 'inn') { v = 1 + Math.floor(Math.random() * 6); this.dice = { k: 0, v: [v], a: 1 }; await E.tween(800, (k) => { this.dice.k = k; }, 'lin'); await E.wait(300); this.dice = null; n = v * 40 * this.ACT[this.act].m * c.lv; }
    this.tick(p, 'visit'); n = await this.soften(p, o, this.bill(p, n), o.name + '的' + T[c.biz].name); if (n) await this.pay(p, o, n, p.name + (v ? '住' + o.name + '的客栈 ' + v + ' 晚，付 ' : '进' + o.name + '的' + T[c.biz].name + '，付 ') + n); if (c.biz === 'tea') { this.push('tea', 0.05); await this.deal(o, 1, '茶楼来客'); }
  }
  // ==== 行情：四家商号 ====
  board() { return { tea: '茶行', boat: '船行', lamp: '灯行', ride: '车行' }; }
  push(k, v) { this.mkt[k].push += v; }
  tradeDay() { Object.values(this.mkt).forEach((m) => { const r = Math.max(-0.3, Math.min(0.35, (Math.random() - 0.46) * 0.24 + m.push)); m.push = 0; m.p = Math.max(30, Math.min(400, Math.round((m.p * (1 + r)) / 2) * 2)); m.h.push(m.p); if (m.h.length > 12) m.h.shift(); }); }
  stock(p) { return Object.keys(this.mkt).reduce((a, k) => a + p.stk[k] * this.mkt[k].p, 0); }
  deal2(p, k, n) { const m = this.mkt[k]; if (n > 0 ? p.money < m.p : p.stk[k] < 1) return false; p.stk[k] += n; p.money -= n * m.p; return true; }
  // 电脑也会顺手买卖
  dabble(p) { if (Math.random() > 0.4) return; const K = Object.keys(this.mkt), up = (k) => { const h = this.mkt[k].h; return h.length > 1 ? h[h.length - 1] / h[h.length - 2] : 1; }, own = K.filter((k) => p.stk[k] > 0).sort((a, b) => this.mkt[b].p - this.mkt[a].p)[0]; if (own && (p.money < 260 || this.mkt[own].p > 170)) { while (p.stk[own] && (p.money < 400 || this.mkt[own].p > 170)) this.deal2(p, own, -1); return; } const k = K.sort((a, b) => up(b) - up(a))[0]; for (let i = 0; i < 2 && p.money > 650; i++) this.deal2(p, k, 1); }
  // ==== 路人 ====
  pals() { return { luck: { name: '送财依伯', t: '收租多五成', good: true }, debt: { name: '讨债先生', t: '付租多五成' }, mason: { name: '包工头', t: '加盖半价', good: true }, thief: { name: '扒手', t: '每回合丢 40' } }; }
  async meet(p) {
    const n = this.npc.find((q) => q.host < 0 && q.pos === p.pos && q.rest !== this.turnNo); if (!n) return; const T = this.pals()[n.kind], old = this.npc.find((q) => q.host === p.i); if (old) this.leave(old, p); n.host = p.i; n.left = 3; const go = p.going; p.going = 0; p.mood = T.good ? 'happy' : 'shock'; await this.say(T.name + '跟上' + (p.i === 0 && !this.auto ? '你' : p.name) + '，三回合里' + T.t, 1700); p.mood = ''; p.going = go;
  }
  leave(n, p) { const b = this.C.find((c) => c.next.includes(p.pos)); n.host = -1; n.pos = b ? b.i : p.pos; n.rest = this.turnNo; }
  pal(p) { const n = this.npc.find((q) => q.host === p.i); return n ? n.kind : ''; }
  // 坏路人会换人跟
  async shove(p, q) { const n = this.npc.find((x) => x.host === p.i); if (!n || this.pals()[n.kind].good || this.npc.some((x) => x.host === q.i)) return; n.host = q.i; n.left = 3; const go = p.going; p.going = 0; await this.say(this.pals()[n.kind].name + '改跟' + q.name + '了', 1200); p.going = go; }
  async stroll() { const E = this.E; await Promise.all(this.npc.filter((n) => n.host < 0).map(async (n) => { const k = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < k; i++) { const a = this.C[n.pos], t = a.next[a.next.length > 1 && Math.random() < 0.5 ? 1 : 0], b = this.C[t], h = Math.atan2(b.y - a.y, b.x - a.x); n.going = 1; let k0 = 0; await E.tween(400, (v) => { n.x = a.x + (b.x - a.x) * v; n.y = a.y + (b.y - a.y) * v; this.face2(n, h, 0.24); n.step = (n.step + (v - k0) / this.gait(n)) % 1; k0 = v; }, 'lin'); n.pos = t; } n.going = 0; })); }
  // ==== 委托 ====
  quests() { return { visit: ['在别人店里停 2 次', 2, 250], build: ['买铺或加盖 3 次', 3, 250], cards: ['打出 2 张牌', 2, 150], pick: ['捡 3 样东西', 3, 200], river: ['过一次江心', 1, 200], lap: ['路过一次南门兜', 1, 150], earn: ['收租满 300', 300, 200], ride: ['换一辆新车', 1, 200], duel: ['划拳赢一次', 1, 200], whole: ['集齐一条街', 1, 400] }; }
  async errand(p, pick) { const Q = this.quests(), l = Object.keys(Q).filter((k) => !p.quest || p.quest.id !== k).filter((k) => !((k === 'ride' || k === 'pick') && p.ride === 'car')).sort(() => Math.random() - 0.5).slice(0, 3); let i = 0; if (pick && p.i === 0 && !this.auto) i = Math.max(0, await this.show('接一个委托，办成有赏', l.map((k) => ({ k: '赏 ' + Q[k][2], t: '', s: Q[k][0], v: 0, tile: -1 })))); p.quest = { id: l[i], n: 0 }; this.sync(); }
  tick(p, id, k) { const q = p.quest; if (!q || q.id !== id || q.done) return; const Q = this.quests()[id]; q.n += k || 1; if (q.n >= Q[1]) { q.done = true; this.owed3 = [...(this.owed3 || []), p]; } this.sync(); }
  // 办成的委托在回合里找空档发赏
  async reward() { while (this.owed3 && this.owed3.length) { const p = this.owed3.shift(), Q = this.quests()[p.quest.id]; p.did++; p.mood = 'happy'; this.E.burst(this.E.P(p.x, p.y, 1), 26, ['#eec257', '#fff', p.bg], 0.9); this.gain(p, Q[2]); if (p.i === 0 && !this.auto) await this.reveal('quest', { name: '委托办成', desc: Q[0] + '，赏 ' + Q[2], by: '好样的' }, 1300); else await this.say(p.name + '办成了委托，得 ' + Q[2], 1000); p.mood = ''; await this.errand(p, false); } }
  // ==== 今天是什么日子 ====
  days() { return { fine: { n: '晴' }, rain: { n: '下雨', t: '车都少一颗骰子' }, fair: { n: '赶集', t: '商店全场半价' }, build: { n: '动土', t: '加盖半价' }, harvest: { n: '好收成', t: '捡的东西双份' } }; }
  async today() { const l = ['fine', 'fine', 'rain', 'fair', 'build', 'harvest'].filter((k) => k === 'fine' || k !== this.day.id), id = l[Math.floor(Math.random() * l.length)], D = this.days()[id]; this.day = { id, ...D }; if (id === 'rain') this.push('ride', -0.08); this.sync(); if (id !== 'fine') await this.event(id, '第 ' + this.round + ' 轮', { rain: '下雨天', fair: '赶集日', build: '动土日', harvest: '好收成' }[id], D.t, 2100); }
  // ==== 戏台划拳 ====
  async duel(p) {
    const E = this.E, H = ['石头', '剪刀', '布'], l = this.foes(p).map((q) => ({ ...q, t: '', s: '赢的拿 ' + 100 * this.ACT[this.act].m, pin: q.q.ch })), i = await this.choose(p, '上台划拳，跟谁划？', l, '不划了', 4); if (i < 0) return; const q = l[i].q, stake = Math.round(100 * this.ACT[this.act].m), mine = !this.auto && (p.i === 0 || q.i === 0);
    for (let r = 0; r < 3; r++) { let a = Math.floor(Math.random() * 3), b = Math.floor(Math.random() * 3); if (mine) { const m = Math.max(0, await this.show('和' + (p.i === 0 ? q : p).name + '划拳，你出什么？', H.map((h, k) => ({ k: h, t: '', s: '赢' + H[(k + 1) % 3], v: 0, tile: -1 })))); if (p.i === 0) a = m; else b = m; } const w = a === b ? null : (a + 1) % 3 === b ? p : q; await this.reveal('duel', { art: this.hands(p, q, a, b, w), name: w ? w.name + '赢了' : '平手，再来', desc: p.name + '出' + H[a] + '，' + q.name + '出' + H[b], by: '戏台划拳' }, 1900); if (w) { const o = w === p ? q : p, real = Math.max(10, Math.min(stake, Math.max(10, o.money + 200))); await this.pay(o, w, real, o.name + '划拳输了，付给' + w.name + ' ' + real, 'duel'); this.tick(w, 'duel'); await this.settle(); return; } }
  }
  // 左边是 p 的手，右边是 q 的手（镜像），输的一边淡下去
  hands(p, q, a, b, w) { const A = this.ART || (this.ART = this.art()), id = ['rock', 'scissors', 'paper'], half = (h, flip, dim) => (A[id[h]] || []).map((s) => ({ d: s[0], f: s[1], s: s[2], w: s[3], o: s[4] * (dim ? 0.38 : 1), t: (flip ? 'translate(200 0) scale(-1 1) ' : '') + (s[5] || 'translate(0 0)'), c: s[6] ? 'round' : 'butt', r: s[7] ? 'evenodd' : 'nonzero' })); return [{ d: 'M0 0H200V200H0Z', f: '#2b4d3a', s: 'none', w: 0, o: 1, t: 'translate(0 0)', c: 'butt', r: 'nonzero' }, ...half(a, false, w === q), ...half(b, true, w === p)]; }
  // ==== 两个新的全员小戏 ====
  async lanterns() {
    const E = this.E, n = 8 + Math.floor(Math.random() * 8), l0 = []; for (let i = 0; i < n; i++) { let b = null; for (let t = 0; t < 40; t++) { const c = { x: 0.06 + Math.random() * 0.88, y: Math.random() }, m = l0.reduce((z, q) => Math.min(z, Math.hypot((q.x - c.x) * E.W, (q.y - c.y) * E.H * 0.62)), 1e9); if (!b || m > b.m) b = { ...c, m }; if (m > Math.min(E.W, E.H) * 0.16) break; } l0.push({ ...b, s: 0.7 + Math.random() * 0.6, v: 0.4 + Math.random() * 0.8, c: i % 5 }); }
    const speed = E.rate, G = (this.sky = { n, in: 0, l: l0 }); await this.event('count', '全员小戏', '数灯笼', '看仔细，一共飘过几盏'); this.sync({ hud: false }); E.rate = 1; await E.tween(300, (k) => { G.in = k; }); await E.wait(3800); await E.tween(350, (k) => { G.in = 1 - k; }); this.sky = null; E.rate = speed; this.sync({ hud: true });
    const at = Math.floor(Math.random() * 3), g1 = 1 + Math.floor(Math.random() * 2), g2 = 1 + Math.floor(Math.random() * 2), o = at === 0 ? [n, n + g1, n + g1 + g2] : at === 1 ? [n - g1, n, n + g2] : [n - g1 - g2, n - g1, n]; let mine = -1; if (!this.auto) mine = await this.show('刚才一共几盏灯笼？', o.map((k) => ({ k: k + ' 盏', t: '', s: '', v: 0, tile: -1 })), '', 6000); const ok = this.P4.filter((p) => (p.i === 0 && !this.auto ? o[mine] === n : Math.random() < 0.5)); ok.forEach((p) => this.gain(p, 120)); await this.say('一共 ' + n + ' 盏，' + (ok.length ? ok.map((p) => p.name).join('、') + '数对了，各得 120' : '没人数对'), 1900);
  }
  async fishball() {
    const E = this.E, G = (this.pot = { in: 0, balls: [], got: [0, 0, 0, 0], left: 9, go: false }); await this.event('fishball', '全员小戏', '捞鱼丸', this.auto ? '拿起手机一起捞' : '浮上来就点，九秒里捞得多的赢'); this.sync({ phase: this.auto ? 'busy' : 'catch', hud: false, book: null }); const speed = E.rate; E.rate = 1; await E.tween(300, (k) => { G.in = k; }); G.go = true;
    for (let i = 0; i < 90 && !E.dead; i++) { await E.wait(100); G.left = 9 - i / 10; if (i % 4 === 0 && G.balls.filter((b) => !b.hit).length < 7) G.balls.push({ ...((r, a) => ({ x: Math.cos(a) * r, y: Math.sin(a) * r }))(Math.sqrt(Math.random()) * 0.68, Math.random() * 6.283), a: E.now || 0, gold: Math.random() < 0.14, hit: false }); G.balls = G.balls.filter((b) => (E.now || 0) - b.a < 1.9 && !(b.hit && (E.now || 0) - b.hit > 0.4)); this.P4.forEach((p) => { if ((p.i || this.auto) && Math.random() < 0.13) G.got[p.i]++; }); if (this.auto && Math.random() < 0.3) { const b = G.balls.find((q) => !q.hit); if (b) b.hit = E.now || 0; } }
    G.go = false; E.rate = speed; const r = [0, 1, 2, 3].sort((a, b) => G.got[b] - G.got[a]); G.done = this.P4[r[0]].name + '捞得最多'; this.sync({ phase: 'busy' }); await E.wait(1500); await E.tween(300, (k) => { G.in = 1 - k; }); this.pot = null; this.sync({ hud: true }); [150, 80, 40, 0].forEach((n, i) => { if (n) this.gain(this.P4[r[i]], n); }); await this.deal(this.P4[r[3]], 1, '最后一名安慰奖');
  }
  // 碗是正圆，放在记分牌下面；鱼丸的位置按碗的半径算
  bowl(E) { const R = Math.min(E.W * 0.44, (E.H - 104) * 0.47); return { x: E.W / 2, y: 92 + (E.H - 104) / 2, R, r: R * 0.17 }; }
  scoop(x, y) { const G = this.pot, E = this.E; if (!G || !G.go) return; const B = this.bowl(E), far = (q) => Math.hypot(B.x + q.x * B.R - x, B.y + q.y * B.R - y), b = G.balls.filter((q) => !q.hit).sort((a, c) => far(a) - far(c))[0]; if (b && far(b) < B.r * 1.7) { b.hit = E.now || 0.01; G.got[0] += b.gold ? 3 : 1; this.fx(b.gold ? 'gold' : 'jump'); E.burst([B.x + b.x * B.R, B.y + b.y * B.R], 8, b.gold ? ['#eec257', '#fff'] : ['#fff', '#bfe0de'], 0.5); } }
  paintSkyGame(E) {
    const G = this.sky, g = E.g, W = E.W, H = E.H, s = g.createLinearGradient(0, 0, 0, H); g.save(); g.globalAlpha = G.in; s.addColorStop(0, '#10163c'); s.addColorStop(1, '#4b3a72'); g.fillStyle = s; g.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) E.oval([((i * 97) % 100) / 100 * W, ((i * 53) % 70) / 100 * H], 1, 1, 'rgba(255,255,255,.5)');
    for (let i = 0; i < 12; i++) { const w = W / 10, x = i * w - w * 0.5, h = H * (0.1 + ((i * 37) % 20) / 200); g.fillStyle = '#1c1b3a'; g.fillRect(x, H - h, w, h); g.beginPath(); g.moveTo(x - 3, H - h); g.quadraticCurveTo(x + w / 2, H - h - w * 0.36, x + w + 3, H - h); g.fill(); }
    const u = Math.min(W, H) * 0.052; G.l.forEach((l, i) => { const t = E.now || 0, x = (l.x + Math.sin(t * l.v + i) * 0.025) * W * 0.92 + W * 0.04, y = H * (0.12 + l.y * 0.62) + Math.cos(t * l.v * 1.3 + i) * u * 0.8, r = u * l.s, h = g.createRadialGradient(x, y, 0, x, y, r * 3.4); h.addColorStop(0, 'rgba(255,190,96,.55)'); h.addColorStop(1, 'rgba(255,190,96,0)'); g.fillStyle = h; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); E.lantern([x, y], r, ['#d8684f', '#e0a24a', '#cf5f7a', '#6fae9f', '#d98a4a'][l.c], false); }); g.restore();
  }
  paintPot(E) {
    const G = this.pot, g = E.g, W = E.W, H = E.H, t = E.now || 0, B = this.bowl(E), R = B.R; g.save(); g.globalAlpha = Math.min(1, G.in);
    const disc = (k, c, dy) => { g.fillStyle = c; g.beginPath(); g.arc(B.x, B.y + (dy || 0) * R, R * k, 0, 7); g.fill(); }, wash = (a, b, dir) => { const s = g.createLinearGradient(B.x - R, B.y - R, B.x + R * (dir || 1), B.y + R); s.addColorStop(0, a); s.addColorStop(1, b); return s; };
    g.fillStyle = '#c98b52'; g.fillRect(0, 0, W, H); for (let i = 0; i * 74 < W; i++) { g.fillStyle = i % 2 ? 'rgba(255,226,178,.1)' : 'rgba(96,48,14,.09)'; g.fillRect(i * 74, 0, 74, H); g.fillStyle = 'rgba(84,42,12,.3)'; g.fillRect(i * 74, 0, 1.5, H); } // 木桌
    g.fillStyle = 'rgba(50,24,6,.32)'; g.beginPath(); g.ellipse(B.x + R * 0.05, B.y + R * 0.12, R * 1.07, R * 1.05, 0, 0, 7); g.fill(); disc(1.06, wash('#ffffff', '#c9d3dd')); disc(1.02, wash('#eef3f7', '#ffffff')); // 青花瓷碗
    g.strokeStyle = '#2f6fc4'; g.lineWidth = R * 0.014; [1, 0.915].forEach((k) => { g.beginPath(); g.arc(B.x, B.y, R * k, 0, 7); g.stroke(); }); for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; g.fillStyle = i % 2 ? '#2f6fc4' : '#6fa3e6'; g.beginPath(); g.ellipse(B.x + Math.cos(a) * R * 0.957, B.y + Math.sin(a) * R * 0.957, R * 0.034, R * 0.017, a + 1.57, 0, 7); g.fill(); }
    disc(0.895, 'rgba(70,44,12,.35)'); disc(0.885, wash('#ffe9b0', '#e2ab58')); disc(0.8, 'rgba(255,240,196,.28)', -0.03);
    for (let i = 0; i < 16; i++) { const a = i * 2.4 + 1, d = 0.1 + Math.sqrt(i / 16) * 0.68, k = (t * 0.5 + i * 0.13) % 1; g.strokeStyle = 'rgba(255,250,232,' + (1 - k) * 0.7 + ')'; g.lineWidth = 1.8; g.beginPath(); g.arc(B.x + Math.cos(a) * R * d, B.y + Math.sin(a) * R * d, B.r * 0.5 * k + 2, 0, 7); g.stroke(); } for (let i = 0; i < 26; i++) { const a = i * 2.4, k = 0.12 + Math.sqrt(i / 26) * 0.68; g.strokeStyle = i % 3 ? '#4f9f4e' : '#8ac45c'; g.lineWidth = R * 0.016; g.beginPath(); g.ellipse(B.x + Math.cos(a) * R * k, B.y + Math.sin(a) * R * k, R * 0.028, R * 0.021, a, 0, 7); g.stroke(); }
    G.balls.forEach((q) => { const a = t - q.a, up = q.hit ? 1 - (t - q.hit) / 0.4 : Math.min(1, a / 0.28) * Math.min(1, (1.9 - a) / 0.35), r = B.r * Math.max(0, up) * (q.gold ? 0.9 : 1), x = B.x + q.x * R, y = B.y + q.y * R - (q.hit ? (t - q.hit) * 160 : 0); if (r < 1) return; E.oval([x + r * 0.14, y + r * 0.22], r * 1.04, r, 'rgba(120,74,14,.35)'); const f = g.createRadialGradient(x - r * 0.36, y - r * 0.42, r * 0.08, x, y, r); f.addColorStop(0, '#fff'); f.addColorStop(0.55, q.gold ? '#ffd84a' : '#fbf5e6'); f.addColorStop(1, q.gold ? '#d98c10' : '#cdbf9e'); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); E.oval([x - r * 0.34, y - r * 0.42], r * 0.2, r * 0.13, 'rgba(255,255,255,.9)'); if (q.hit) { g.fillStyle = '#c5302a'; g.font = '900 ' + B.r * 0.9 + "px 'Noto Sans SC',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.gold ? '+3' : '+1', x, y - r - B.r * 0.4); } });
    const w = W * 0.5; g.fillStyle = 'rgba(38,27,24,.5)'; g.beginPath(); g.roundRect(W / 2 - w / 2, 12, w, 10, 5); g.fill(); g.fillStyle = G.left < 3 ? '#ff6a4c' : '#ffd84a'; g.beginPath(); g.roundRect(W / 2 - w / 2, 12, Math.max(10, (w * Math.max(0, G.left)) / 9), 10, 5); g.fill();
    this.P4.forEach((p, i) => { const s = Math.min(112, W * 0.235), x = W / 2 + (i - 1.5) * s, y = 58, h = this.heads && this.heads[i]; g.fillStyle = i ? 'rgba(255,255,255,.86)' : '#fff3b8'; g.beginPath(); g.roundRect(x - s * 0.46, y - 21, s * 0.92, 42, 21); g.fill(); E.oval([x - s * 0.46 + 21, y], 17, 17, p.bg); g.textBaseline = 'middle'; if (h) g.drawImage(h, x - s * 0.46 + 2, y - 20, 38, 38); else { g.fillStyle = '#fff'; g.font = "900 15px 'Noto Sans SC',sans-serif"; g.textAlign = 'center'; g.fillText(p.ch, x - s * 0.46 + 21, y + 0.5); } g.fillStyle = '#17304d'; g.font = "900 22px 'Noto Sans SC',sans-serif"; g.textAlign = 'center'; g.fillText(G.got[i], x + s * 0.17, y + 1); });
    if (G.done) { const z = Math.min(W, H) * 0.12; g.font = '900 ' + z + "px 'Microsoft YaHei','Noto Sans SC',sans-serif"; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = z * 0.2; g.strokeStyle = '#a63822'; g.strokeText(G.done, W / 2, B.y); g.fillStyle = '#fff'; g.fillText(G.done, W / 2, B.y); } g.restore();
  }
