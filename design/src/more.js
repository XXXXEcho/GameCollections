  // ==== 出行 ====
  // 走路 1 颗骰子；自行车 2 颗；小电驴 2 颗，送外卖赚钱；小汽车 3 颗，每回合要油钱，路上的东西捡不着
  rides() { return { foot: { name: '走路', dice: 1, price: 0, ms: 400 }, bike: { name: '自行车', dice: 2, price: 100, ms: 205, desc: '掷两颗骰子' }, scooter: { name: '小电驴', dice: 2, price: 220, ms: 175, desc: '两颗骰子。路过百货行赚 30' }, car: { name: '小汽车', dice: 3, price: 500, ms: 150, desc: '三颗骰子。捎客赚 50，油钱 10' } }; }
  mode(p) { return p.flat > 0 ? 'foot' : p.ride; }
  count(p) { const n = this.rides()[this.mode(p)].dice; return this.day.id === 'rain' && n > 1 ? n - 1 : n; }
  trade2(p) { return p.ride === 'foot' ? 0 : Math.round(this.rides()[p.ride].price / 20) * 10; }
  // ==== 医院和警局：只歇一回合，歇着不收租 ====
  // 保险单或车行的保险能抵一次
  async covered(p, why) { const k = p.hand.indexOf('insure'); if (k < 0 && !(p.safe > 0)) return false; this.notePlay(p,'保险生效 · 免住院'); if (k >= 0) p.hand.splice(k, 1); else p.safe--; this.sync(); if (why) await this.say(why + '，好在' + p.name + '有保险，不用住院', 1200); return true; }
  // 送过去：人从街上飞到那一格
  async haul(p, kind) {
    const E = this.E, c = this.C.find((q) => q.type === kind); if (!c || p.held) return; const a = [p.x, p.y]; this.notePlay(p,kind==='jail'?'被带到警局':'送往医院'); p.held = kind; delete this.stalls[p.i]; p.mood = 'sad'; this.cue(kind === 'jail' ? 'jail' : 'sick'); this.speak(p, kind === 'jail' ? 'jail' : 'sick', true, 0.35); this.sync({ toast: kind === 'jail' ? p.name + '去了警局，歇一回合，出来前铺子关门' : p.name + '进了医院，歇一回合，出院前铺子关门' });
    if (this.C[p.pos] !== c) await E.tween(1000, (k) => { p.x = a[0] + (c.x - a[0]) * k; p.y = a[1] + (c.y - a[1]) * k; p.z = Math.sin(k * Math.PI) * 1.5; E.look(p.x, p.y, 0.35); }); p.pos = c.i; p.x = c.x; p.y = c.y; p.z = 0; await E.wait(1000); p.say = p.mood = ''; this.sync({ toast: '' });
  }
  // 轮到歇着的人。返回 true 是交钱出来了，这回合照常走
  // 歇的那回合铺子也不开，真正走出门的那一回合才重新开张
  async serve(p, mine) {
    if (p.rest) { const jail = p.held === 'jail'; this.notePlay(p,jail?'离开警局':'出院'); p.rest = false; p.held = ''; this.cue('free'); this.sync(); await this.say(p.name + (jail ? '从警局出来了' : '出院了') + (this.C.some((c) => c.own === p.i) ? '，铺子重新开张' : ''), 1100); return true; }
    const jail = p.held === 'jail'; let out = false; if (!mine) this.sync({ phase: 'busy', sheet: null, look: null }); await this.E.wait(mine ? 200 : 500);
    if (jail && p.money >= 100) out = (await this.choose(p, '在警局里，要不要交钱出来？', [{ k: '交钱出来', art: 'purse', t: '付 100', s: '这回合照常走', v: p.money > 500 ? 60 : 6, tile: -1, tone: '' }], '歇一回合', 24)) === 0;
    if (out) { this.gain(p, -100,'缴费离开警局'); this.cue('free'); this.speak(p, 'out', true, 0.2); await this.E.wait(900); p.say = ''; } else await this.say(p.name + (jail ? '在警局关着，歇一回合' : '在医院养伤，歇一回合'), 1300); if (out) p.held = ''; else p.rest = true; this.sync(); return out;
  }
  // 自己走到医院：体检，送一张保险单
  async checkup(p) { if (p.hand.length >= p.cap) { await this.say(p.name + '体检没毛病，可是手牌满了', 1000); return; } p.hand.push('insure'); this.sync(); if (p.i === this.me) await this.reveal('insure', { by: '体检没毛病，送你一张' }, 1300); else { this.cue('draw'); this.pop(p, '+保险单', '#1f6f78'); await this.E.wait(600); } }
  // 车坏两回合，只能走路。有保险单就赔一次
  async wreck(p, why) { if (this.mode(p) === 'foot') return false; const card = p.hand.indexOf('insure'); if (card >= 0) p.hand.splice(card, 1); if (card >= 0 || p.safe > 0) { this.notePlay(p,'保险生效 · 免车损'); if (card < 0) p.safe--; await this.say(why + '，好在' + p.name + '买了保险', 1100); return false; } this.notePlay(p,why+' · 暂停用车'); p.flat = p.on ? 3 : 2; p.mood = 'sad'; this.fx('bad', /拖/.test(why)); if (/爆胎/.test(why)) this.speak(p, 'flat', false, 0.4); this.E.burst(this.E.P(p.x, p.y, 0.4), 16, ['#6d6470', '#cfc2a4'], 0.6); await this.say(why + '，' + p.name + '要走两回合路', 1200); p.mood = ''; return true; }
  async outset() {
    if (!this.auto && !this.asked() && !this.wire) await this.casting(); const R = this.roster()[this.self().cast];
    if (!this.wire && !this.auto) this.startJournal();
    await this.event('morning', this.auto ? '新的一天' : '你是' + R.role + R.name, this.ROUNDS + ' 轮定输赢', '走到空铺可以买，走到别人的铺要付租。轮到你时，点自己的铺能加盖一层。身家最高的赢。钱不够可以变卖资产，首次破产领 500 和两次免租保护', 4200, this.star && !this.auto ? this.star(this.me, 'calm') : '');
    await this.pickBags(); this.P4.forEach((p) => { const order=(p.i-this.first+this.P4.length)%this.P4.length; this.postCash(p,this.EDGE*order,order?'第 '+(order+1)+' 位行动 · 后手补偿':'抽到先手'); }); await this.say('抽签：' + this.P4[this.first].name + '先走' + (this.EDGE ? '，后走的多带点钱' : ''), 1400);
  }
  // 有多想换车
  itch(p) { const R = this.rides(), back = p.ride === 'foot' ? 0 : R[p.ride].price / 2, l = ['bike', 'scooter', 'car'].filter((r) => R[r].price > R[p.ride].price && p.money > R[r].price - back + 150); return l.length ? { bike: 80, scooter: 60, car: 75 }[l[l.length - 1]] : 0; }
  // 走一格：转身、迈步、镜头跟着
  gait(p) { const F = p.cast && this.figures()[p.cast]; return F ? F.gait : [0.88, 0.54, 0.9, 0.81, 0.5, 0.54, 0.62, 0.68][p.i]; }
  async stride(p, a, b, ms) {
    const E = this.E, h = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y); let k0 = 0; p.going = 1; await E.tween(ms, (k) => { p.x = a.x + (b.x - a.x) * k; p.y = a.y + (b.y - a.y) * k; this.face2(p, h, 0.24); p.step = (p.step + ((k - k0) * len) / (this.mode(p) !== 'foot' ? 1.1 : this.gait(p))) % 1; k0 = k; E.look(p.x, p.y + 0.2, this.mode(p) !== 'foot' ? 0.22 : 0.42); }, 'lin');
  }
  face2(p, h, k) { let d = h - p.dir; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; p.dir += d * k; }
  // ==== 商店 ====
  prices() { return { walk: 60, umbrella: 50, calm: 80, half: 60, work: 80, lamp: 50, swap: 40, stall: 50, fire: 50, fix: 50, pool: 70, mom: 40, sweet: 60, storm: 70, nail: 40, tow: 50, insure: 40 }; }
  goods(p, kind) {
    const R = this.rides(), half = this.day.id === 'fair' ? 0.5 : 1, cut = (n) => Math.round((n * half) / 10) * 10, back = p.ride === 'foot' ? 0 : Math.round(R[p.ride].price / 20) * 10, l = [];
    if (kind === 'garage') { ['bike', 'scooter', 'car'].filter((r) => r !== p.ride && R[r].price > R[p.ride].price).forEach((r) => l.push({ id: r, price: Math.max(10, cut(R[r].price) - back), ride: r, v: { bike: 60, scooter: 90, car: 120 }[r] })); if (p.flat > 0) l.push({ id: 'garage', price: cut(60), mend: true, v: 95 }); l.push({ id: 'insure', price: cut(50), card: 'insure', v: 20 }); if (p.ride === 'car') { if (!p.tank) l.push({ id: 'tank', price: cut(60), fuel: true, v: 30 }); ['nail', 'tow'].forEach((id) => l.push({ id, price: cut(50), card: id, v: 18 })); } return l.slice(0, 4); }
    const P = this.prices(), D = this.deck(); for(const [id,c] of Object.entries(this.kit())) if(c.price) P[id]=c.price; const ignored = this.M.id==='fuzhou'?'sweep':'', available = D.filter(x=>x!==ignored), pool = this.shuffle(Object.keys(P).filter((id) => available.includes(id))).slice(0, 3); if (p.ride !== 'car') { const r = ['bike', 'scooter', 'car'].find((x) => R[x].price > R[p.ride].price); l.push({ id: r, price: Math.max(10, cut(R[r].price) - back), ride: r, v: { bike: 80, scooter: 60, car: 75 }[r] }); pool.pop(); } if(ignored) pool[0]=ignored; pool.forEach((id) => l.push({ id, price: cut(P[id]), card: id, v: 30 + this.rnd() * 30 })); if (p.cap < 6) l.push({ id: 'shop', price: cut(70), bag: true, v: 34 }); return l;
  }
  label(g) { const R = this.rides(); return g.ride ? this.face(g.id, { name: R[g.ride].name, desc: R[g.ride].desc }) : g.mend ? this.face('nail', { name: '补胎修车', desc: '马上能骑能开' }) : g.fuel ? this.face('car', { name: '加满油', desc: '到收市都不用付油钱' }) : g.bag ? this.face('shop', { name: '大口袋', desc: '手牌上限从 4 张加到 6 张' }) : this.face(g.id); }
  async buy(p, g) {
    const item = g.ride ? this.rides()[g.ride].name : g.mend ? '补胎修车' : g.fuel ? '加满油' : g.bag ? '大口袋' : this.kit()[g.card].name;
    this.gain(p,-g.price,'购买 · '+item); this.cue(g.ride ? { bike: 'bikebell', scooter: 'beep', car: 'horn' }[g.ride] : g.mend ? 'mend' : g.fuel ? 'gas' : 'draw', { wait: 0.2 }); if (g.ride) { p.ride = g.ride; p.flat = 0; this.push('ride', 0.08); this.tick(p, 'ride'); if (g.ride === 'car' && p.quest && p.quest.id === 'pick' && !p.quest.done) this.errand(p); this.E.burst(this.E.P(p.x, p.y, 0.6), 26, [p.bg, '#fff', '#eec257'], 0.9); } else if (g.mend) p.flat = 0; else if (g.fuel) p.tank = true; else if (g.bag) p.cap = 6; else if (g.card === 'insure' && p.hand.length >= p.cap) p.safe++; else p.hand.push(g.card); g.sold = true;
  }
  // 买完以后东西留在原位，只改价钱和能不能买
  restock(p, kind, list) {
    const R = this.rides(), back = this.trade2(p), half = this.day.id === 'fair' ? 0.5 : 1; list.forEach((g) => { if (g.sold) return; if (g.ride) { if (R[g.ride].price <= R[p.ride].price) g.gone = '有更好的了'; else g.price = Math.max(10, Math.round((R[g.ride].price * half) / 10) * 10 - back); } if (g.mend && p.flat < 1) g.gone = '车没坏'; if (g.fuel && p.ride !== 'car') g.gone = '开车才用'; }); return list;
  }
  async shop(p, kind) {
    const name = kind === 'garage' ? '车行' : '百货行'; let list = this.goods(p, kind); if (kind === 'shop') { this.postCash(p,30,'百货行 · 进店礼'); this.pop(p, '进店礼 +30', '#1f8a5b'); this.sync(); await this.E.wait(420); }
    const mine = p.i === this.me, full = (g) => g.card && g.card !== 'insure' && p.hand.length >= p.cap, no = (g) => !!(g.sold || g.gone || p.money < g.price || full(g)), boast = (g) => { const f = this.label(g); return this.reveal(g.ride || g.card || (g.bag ? 'shop' : g.fuel ? 'car' : 'nail'), { name: f.name, desc: f.desc, by: p.name + '在' + name + '买了' }, 1200); };
    if (this.human(p)) for (let n = 0; ; n++) {
      const v = await this.decide(p, 'shop', { ok: (_, v) => Number.isInteger(v) && v >= -1 && v < list.length && (v < 0 || !no(list[v])), bot: () => (n ? -1 : -2), ui: () => this.ask({ phase: 'shop', book: null, peep: null, shelf: { name, day: this.day.id === 'fair' ? '赶集日，全场半价' : kind === 'garage' && p.ride !== 'foot' && p.ride !== 'car' ? '旧车折价换新' : '', goods: list.map((g, i) => ({ ...this.label(g), price: g.sold ? '买好了' : g.gone ? g.gone : p.money < g.price ? '钱不够 ' + g.price : full(g) ? '手牌满了' : '花 ' + g.price, op: no(g) ? 0.5 : 1, go: () => { const now = performance.now(); if (no(g) || now - (this.tapAt || 0) < 350) return; this.tapAt = now; this.answer(i); } })) } }) });
      if (v >= 0) { const g = list[v]; await this.buy(p, g); if (!mine) await boast(g); list = this.restock(p, kind, list); continue; } if (mine) this.sync({ phase: 'busy', shelf: null }); if (v === -2) break; if (!mine && !n) await this.say(p.name + '在' + name + '逛了一圈', 800); return;
    }
    const ok = list.filter((g) => p.money > g.price + (g.ride ? 150 : 260) && !(g.card && g.card !== 'insure' && p.hand.length >= p.cap)).sort((a, b) => b.v - a.v)[0]; if (!ok) { await this.say(p.name + '在' + name + '逛了一圈', 800); return; } await this.buy(p, ok); await boast(ok);
  }
  // ==== 大地皮和行当 ====
  trades() { return { inn: { name: '客栈', s: '每轮赚 20，来客按晚收钱' }, yard: { name: '车马行', s: '有车的人每回合给你 10' }, opera: { name: '戏园', s: '每轮每人给你 8 块' }, tea: { name: '茶楼', s: '每三轮一张牌，来客也给' } }; }
  // 点一下店面，用一句话说清它是谁的、做什么
  nameOf(c) { return c.biz ? this.trades()[c.biz].name : c.name; }
  tell(c) { if (c.type !== 'biz') return { shop: c.name + '：卖牌、卖车，停在这里能进', garage: c.name + '：买车、换车、修车，停在这里能进', stage: c.name + '：找一个人划拳，赢的拿钱', clinic: c.name + '：被炸、撞车会送来歇一回合，出院前铺子不收租。自己走到，送一张保险单', jail: c.name + '：停在门口或被' + this.W.news + '点名，要关一回合，出来前铺子不收租，付 100 能马上出来', event: c.name + '：停下翻一条，有好有坏，全桌都可能受影响', card: c.name + '：停下拿一张牌', ride: c.name + '：停下可以搭车，直接去别的站', spa: c.name + '：停下拿一张牌，身上挂着的串炮也没了', gate: '牌坊：走过或停下都领 100', go: c.name + '：每次走过领 200', fork: '桥头：前面分两条路，绕大圈铺子多，走江心近路快' }[c.type]; if (c.own < 0) return '大地皮：' + c.price + ' 买下，开客栈、车马行、戏园或茶楼'; return this.P4[c.own].name + '的' + this.trades()[c.biz].name + '：' + (c.biz === 'inn' ? '住一晚 ' + Math.round(8 * this.heat() * c.lv) * 10 : '进店付 ' + this.ask4(c)) + '。' + { inn: '每轮另赚 ' + 20 * c.lv, yard: '有车的人每回合给 ' + 10 * c.lv, opera: '每轮每人给 ' + 8 * c.lv, tea: '每三轮得 ' + c.lv + ' 张牌' }[c.biz]; }
  // 每轮末尾：客栈有散客，戏园卖票，茶楼攒牌
  async takings() {
    for (const c of this.C.filter((q) => q.biz && q.own >= 0 && !this.away(q))) { const o = this.P4[c.own]; if (c.biz === 'inn') this.gain(o, 20 * c.lv,this.nameOf(c)+' · 营业收入',c); else if (c.biz === 'opera') { const v = 8 * c.lv; let sum=0; for(const q of this.P4) if(q!==o) sum+=await this.collect(q,v,this.nameOf(c)+' · 付给'+o.name+'的戏票',c); this.gain(o,sum,this.nameOf(c)+' · 戏票收入',c); this.cue('opera'); await this.say(o.name + '的' + this.trades().opera.name + '开演，收了 ' + sum + ' 块戏票', 1200); } else if (c.biz === 'tea' && this.round % 3 === 0 && o.hand.length < o.cap) await this.deal(o, c.lv, this.trades().tea.name + '送来'); }
  }
  ask4(c) { const m = this.heat() * c.lv; return Math.round(({ inn: 280, yard: 160, opera: 200, tea: 180 }[c.biz] * m) / 10) * 10; }
  // 大地皮收多少：讨债先生跟着多五成，封顶和租金一样，是身家的 CAP
  limitRent(p,n,more=0) {return Math.max(0,Math.min(n,Math.floor((this.worth(p)+more)*this.CAP/10)*10));}
  bill(p,n,more,pal) {return this.limitRent(p,Math.round(n*((pal===undefined?this.pal(p):pal)==='debt'?1.5:1)/10)*10,more);}
  async plaza(p, c, mine) {
    const E = this.E, T = this.trades();
    if (c.own < 0) {
      if (p.money < c.price) { await this.say('大地皮要 ' + c.price + '，' + p.name + '钱不够', 1000); return; } const l = this.shuffle(Object.keys(T).filter((id) => !this.C.some((q) => q.biz === id))).slice(0, 3).map((id) => ({ id, k: T[id].name, art: 'site:' + id, t: '', s: T[id].s, v: (p.money > c.price + 150 ? 40 : -40) + { inn: 9, yard: 8, opera: 10, tea: 8 }[id], tile: -1 })), i = await this.choose(p, '花 ' + c.price + ' 买下大地皮，开什么店？', l, '不买', 0); if (i < 0) return;
      this.gain(p, -c.price,'买下大地皮 · 开'+T[l[i].id].name,c); c.invested=[c.price]; c.own = p.i; c.biz = l[i].id; c.lv = 1; c.grow = 0; this.fx('build', 2); this.cue('shop', { wait: 0.9 }); this.sync(); await E.tween(620, (k) => { c.grow = k; }, 'back'); c.grow = 1; E.burst(E.P(c.site[0], c.site[1], 0.6), 34, ['#eec257', '#fff', p.bg], 0.9); await this.say(p.name + '花 ' + c.price + ' 开了' + T[c.biz].name, 1300); return;
    }
    if (c.own === p.i) return this.raise(p, c, mine); const o = this.P4[c.own]; if (this.away(c)) { this.notePlay(p,this.nameOf(c)+' · 歇业免租',0,c); await this.say(o.name + this.where(c) + '，' + T[c.biz].name + '歇业，不收钱', 1100); return; } if (p.free || p.protection) { this.notePlay(p,this.nameOf(c)+' · 免租',0,c); await this.say(p.name + '这回合免租', 900); return; }
    let n = this.ask4(c), v = 0; if (c.biz === 'inn') { v = 1 + Math.floor(this.rnd() * 6); this.dice = { k: 0, v: [v], a: 1 }; this.fx('dice'); await E.tween(800, (k) => { this.dice.k = k; }, 'lin'); await E.wait(300); this.dice = null; n = v * 80 * this.heat() * c.lv; }
    this.tick(p, 'visit'); const due = this.bill(p, n); n = due && await this.soften(p, o, due, o.name + '的' + T[c.biz].name,c); if (n) await this.pay(p, o, n, p.name + (v ? '住' + o.name + '的' + T[c.biz].name + ' ' + v + ' 晚，付 ' : '进' + o.name + '的' + T[c.biz].name + '，付 ') + n,'rent',c,v?'住 '+v+' 晚，房费':'进店费'); if (c.biz === 'tea') { this.push('tea', 0.05); await this.deal(o, 1, this.trades().tea.name + '来客'); }
  }
  // ==== 行情：四家商号 ====
  hints() { return { tea: '有人喝茶、泡汤就涨', boat: '有人搭船、赛龙舟就涨', lamp: '花灯队走动就涨', ride: '买车就涨，下雨就跌' }; }
  // 搭车：能去哪几站，坐的是什么
  stops(c) { return this.C.filter((q) => q.type === 'ride' && q !== c); }
  coach(c) { return c.name.includes('站') ? 'bus' : 'junk'; }
  board() { return { tea: '茶行', boat: '船行', lamp: '灯行', ride: '车行' }; }
  push(k, v) { this.mkt[k].push += v; }
  tradeDay() { Object.values(this.mkt).forEach((m) => { const r = Math.max(-0.3, Math.min(0.35, (this.rnd() - 0.46) * 0.24 + m.push)); m.push = 0; m.p = Math.max(30, Math.min(400, Math.round((m.p * (1 + r)) / 2) * 2)); m.h.push(m.p); if (m.h.length > 12) m.h.shift(); }); }
  stock(p) { return Object.keys(this.mkt).reduce((a, k) => a + p.stk[k] * this.mkt[k].p, 0); }
  deal2(p, k, n, forced=false) { const m = this.mkt[k]; if (n > 0 ? p.money < m.p : p.stk[k] < 1) return false; p.stk[k] += n; this.postCash(p,-n*m.p,(forced?'抵债卖出':n>0?'买入':'卖出')+this.board()[k]+'股份 × '+Math.abs(n)); return true; }
  // 电脑也会顺手买卖
  dabble(p) { const keen = p.role === '南洋番客'; if (this.rnd() > (keen ? 0.8 : 0.4)) return; const K = Object.keys(this.mkt), up = (k) => { const h = this.mkt[k].h; return h.length > 1 ? h[h.length - 1] / h[h.length - 2] : 1; }, own = K.filter((k) => p.stk[k] > 0).sort((a, b) => this.mkt[b].p - this.mkt[a].p)[0]; if (own && (p.money < 260 || this.mkt[own].p > (keen ? 260 : 170))) { while (p.stk[own] && (p.money < 400 || this.mkt[own].p > (keen ? 260 : 170))) this.deal2(p, own, -1); return; } const k = K.sort((a, b) => up(b) - up(a))[0]; for (let i = 0; i < (keen ? 3 : 2) && p.money > (keen ? 480 : 650); i++) this.deal2(p, k, 1); }
  // ==== 路人 ====
  // t 是跟上时说的，say 是点开看的。平时画面上不写字
  pals() { return { luck: { name: '财神', t: '收租多五成', say: '别人停在你店里付租，你多拿五成', good: true }, debt: { name: '讨债先生', t: '付租多五成', say: '你给别人付租，要多付五成' }, mason: { name: '包工头', t: '加盖半价', say: '给自己的铺子加盖，只花一半的钱', good: true }, thief: { name: '扒手', t: '每回合丢 40', say: '每回合偷走你 40 块' } }; }
  async meet(p) {
    const n = this.npc.find((q) => q.host < 0 && q.pos === p.pos && q.rest !== this.turnNo); if (!n) return; const T = this.pals()[n.kind], old = this.npc.find((q) => q.host === p.i); if (old) this.leave(old, p); this.notePlay(p,T.name+'跟随三回合'); n.host = p.i; n.left = 3; const go = p.going; p.going = 0; p.mood = T.good ? 'happy' : 'shock'; if (!T.good || n.kind === 'luck') this.speak(p, T.good ? 'luck' : 'pest', false, 0.3); await this.say(T.name + '跟上' + p.name + '，三回合里' + T.t, 1700); p.mood = ''; p.going = go;
  }
  leave(n, p) { const b = this.C.find((c) => c.next.includes(p.pos)); n.host = -1; n.pos = b ? b.i : p.pos; n.rest = this.turnNo; }
  pal(p) { const n = this.npc.find((q) => q.host === p.i); return n ? n.kind : ''; }
  // 坏路人会换人跟
  async shove(p, q) { const n = this.npc.find((x) => x.host === p.i); if (!n || this.pals()[n.kind].good || this.npc.some((x) => x.host === q.i)) return; n.host = q.i; n.left = 3; const go = p.going; p.going = 0; await this.say(this.pals()[n.kind].name + '改跟' + q.name + '了', 1200); p.going = go; }
  // 往哪走先都想好，再一起迈步，谁先到不影响结果
  async stroll() {
    const E = this.E, plan = this.npc.filter((n) => n.host < 0).map((n) => { const way = []; let at = n.pos; for (let k = 2 + Math.floor(this.rnd() * 3); k > 0; k--) { const t = this.C[at].next; at = t[t.length > 1 && this.rnd() < 0.5 ? 1 : 0]; way.push(at); } return { n, way }; });
    await Promise.all(plan.map(async ({ n, way }) => { for (const t of way) { const a = this.C[n.pos], b = this.C[t], h = Math.atan2(b.y - a.y, b.x - a.x); n.going = 1; let k0 = 0; await E.tween(280, (v) => { n.x = a.x + (b.x - a.x) * v; n.y = a.y + (b.y - a.y) * v; this.face2(n, h, 0.24); n.step = (n.step + (v - k0) / this.gait(n)) % 1; k0 = v; }, 'lin'); n.pos = t; } n.going = 0; }));
  }
  // ==== 委托 ====
  quests() { return { visit: ['在别人店里停 2 次', 2, 250], build: ['买铺或加盖 4 次', 4, 250], cards: ['打出 2 张牌', 2, 150], pick: ['捡 3 样东西', 3, 200], river: ['过一次江心', 1, 200], lap: ['路过一次南门兜', 1, 150], earn: ['收租满 600', 600, 200], ride: ['换一辆新车', 1, 200], duel: ['划拳赢一次', 1, 200], whole: ['集齐一条街', 1, 400] }; }
  tasks(p) { const Q = this.quests(); return this.shuffle(Object.keys(Q).filter((k) => !p.quest || p.quest.id !== k).filter((k) => !((k === 'ride' || k === 'pick') && p.ride === 'car') && !(k === 'whole' && this.DAYS < 2))).slice(0, 3); }
  errand(p) { p.quest = { id: this.tasks(p)[0], n: 0 }; this.sync(); }
  // 每天开头，三样里自己挑一样
  async errands() { const Q = this.quests(), T = this.P4.map((p) => this.tasks(p)), got = await this.poll(this.P4, 'pick', { ui: (p) => this.show('接一个委托，办成有赏', T[p.i].map((k) => ({ k: '赏 ' + Q[k][2], t: '', s: Q[k][0], v: 0, tile: -1, art: { visit: 'home', build: 'build', cards: 'cards', pick: 'purse', river: this.W.riverPic, lap: 'gate', earn: 'coins', ride: 'scooter', duel: 'rock', whole: 'street' }[k] }))), ok: this.within(3), bot: () => 0 }); this.P4.forEach((p) => { p.quest = { id: T[p.i][got[p.i]], n: 0 }; this.notePlay(p,'接下委托 · '+Q[p.quest.id][0]); }); this.sync(); }
  tick(p, id, k) { const q = p.quest; if (!q || q.id !== id || q.done) return; const Q = this.quests()[id]; q.n += k || 1; if (q.n >= Q[1]) { q.done = true; this.owed3 = [...(this.owed3 || []), p]; } this.sync(); }
  // 办成的委托在回合里找空档发赏
  async reward() { while (this.owed3 && this.owed3.length) { const p = this.owed3.shift(), Q = this.quests()[p.quest.id]; p.did++; p.mood = 'happy'; this.speak(p, 'quest', false, 0.3); this.E.burst(this.E.P(p.x, p.y, 1), 26, ['#eec257', '#fff', p.bg], 0.9); const pay = Q[2] * (this.has2(p, 'quest') ? 2 : 1); this.gain(p, pay,'委托完成 · '+Q[0]); if (p.i === this.me) await this.reveal('quest', { name: '委托办成', desc: Q[0] + '，赏 ' + pay, by: '好样的' }, 1300); else await this.say(p.name + '办成了委托，得 ' + pay, 1000); p.mood = ''; await this.errand(p); } }
  // ==== 今天是什么日子 ====
  days() { return { fine: { n: '晴' }, rain: { n: '下雨', t: '车都少一颗骰子' }, fair: { n: '赶集', t: '商店全场半价' }, build: { n: '动土', t: '加盖半价' }, harvest: { n: '好收成', t: '捡的东西双份' } }; }
  async today() { const l = ['fine', 'fine', 'rain', 'fair', 'build', 'harvest'].filter((k) => k === 'fine' || k !== this.day.id), id = l[Math.floor(this.rnd() * l.length)], D = this.days()[id]; this.day = { id, ...D }; if (id === 'rain') this.push('ride', -0.08); this.sync(); if (id !== 'fine') await this.event(id, '第 ' + this.round + ' 轮', { rain: '下雨天', fair: '赶集日', build: '动土日', harvest: '好收成' }[id], D.t, 1500); }
  // ==== 戏台划拳 ====
  async duel(p) {
    const E = this.E, H = ['石头', '剪刀', '布'], l = this.foes(p).map((q) => ({ ...q, t: '', s: '赢的拿 ' + 100 * this.ACT[this.act].m, pin: q.q.ch })), i = await this.choose(p, '上台划拳，跟谁划？', l, '不划了', 4); if (i < 0) return; const q = l[i].q, stake = Math.round(100 * this.ACT[this.act].m);
    for (let r = 0; r < 3; r++) { const [a, b] = await this.poll([p, q], 'pick', { ui: (x) => this.show('和' + (x === p ? q : p).name + '划拳，你出什么？', H.map((h, k) => ({ k: h, t: '', s: '赢' + H[(k + 1) % 3], v: 0, tile: -1, art: ['rock', 'scissors', 'paper'][k] }))), ok: this.within(3), bot: () => Math.floor(this.rnd() * 3) }); const w = a === b ? null : (a + 1) % 3 === b ? p : q; this.notePlay(p,'对'+q.name+'出'+H[a]); this.notePlay(q,'对'+p.name+'出'+H[b]); await this.reveal('duel', { art: this.hands(p, q, a, b, w), name: w ? w.name + '赢了' : '平手，再来', desc: p.name + '出' + H[a] + '，' + q.name + '出' + H[b], by: '戏台划拳' }, 1900); if (w) { const o = w === p ? q : p, real = Math.max(10, Math.min(stake, Math.max(10, o.money + 200))); await this.pay(o, w, real, o.name + '划拳输了，付给' + w.name + ' ' + real, 'duel'); this.tick(w, 'duel'); await this.settle(); return; } }
  }
  // 左边是 p 的手，右边是 q 的手（镜像），输的一边淡下去
  hands(p, q, a, b, w) { const A = this.ART || (this.ART = this.art()), id = ['rock', 'scissors', 'paper'], half = (h, flip, dim) => (A[id[h]] || []).map((s) => ({ d: s[0], f: s[1], s: s[2], w: s[3], o: s[4] * (dim ? 0.38 : 1), t: (flip ? 'translate(200 0) scale(-1 1) ' : '') + (s[5] || 'translate(0 0)'), c: s[6] ? 'round' : 'butt', r: s[7] ? 'evenodd' : 'nonzero' })); return [{ d: 'M0 0H200V200H0Z', f: '#2b4d3a', s: 'none', w: 0, o: 1, t: 'translate(0 0)', c: 'butt', r: 'nonzero' }, ...half(a, false, w === q), ...half(b, true, w === p)]; }
  // ==== 两个新的全员小戏 ====
  async lanterns() {
    const E = this.E, n = 8 + Math.floor(this.rnd() * 8), l0 = []; for (let i = 0; i < n; i++) { let b = null; for (let t = 0; t < 40; t++) { const c = { x: 0.06 + Math.random() * 0.88, y: Math.random() }, m = l0.reduce((z, q) => Math.min(z, Math.hypot((q.x - c.x) * E.W, (q.y - c.y) * E.H * 0.62)), 1e9); if (!b || m > b.m) b = { ...c, m }; if (m > Math.min(E.W, E.H) * 0.16) break; } l0.push({ ...b, s: 0.7 + Math.random() * 0.6, v: 0.4 + Math.random() * 0.8, c: i % 5 }); }
    const speed = E.rate, G = (this.sky = { n, in: 0, l: l0 }); await this.event('count', '全员小戏', this.W.count[0], this.W.count[1]); this.sync({ hud: false }); E.rate = 1; this.cue('lantern'); await E.tween(300, (k) => { G.in = k; }); await E.wait(3800); await E.tween(350, (k) => { G.in = 1 - k; }); this.sky = null; E.rate = speed; this.sync({ hud: true });
    const at = Math.floor(this.rnd() * 3), g1 = 1 + Math.floor(this.rnd() * 2), g2 = 1 + Math.floor(this.rnd() * 2), o = at === 0 ? [n, n + g1, n + g1 + g2] : at === 1 ? [n - g1, n, n + g2] : [n - g1 - g2, n - g1, n]; const say = await this.poll(this.P4, 'quick', { ui: () => this.show(this.W.count[2], o.map((k) => ({ k: k + this.W.count[3], t: '', s: '', v: 0, tile: -1, art: 'count:' + k })), '', 6000), ok: this.within(3, true), bot: () => (this.rnd() < 0.5 ? at : -1) }), ok = this.P4.filter((p) => say[p.i] === at); if (this.me >= 0 && say[this.me] >= 0) this.cue(say[this.me] === at ? 'good' : 'nope'); ok.forEach((p) => this.gain(p,120,this.W.count[0]+' · 答对')); if (!this.auto || this.wire) { const won = (p) => say[p.i] === at; this.sync({ hud: false }); await this.fameUp('一共 ' + n + this.W.count[3], [...this.P4].sort((a, b) => won(b) - won(a)).map((p) => ({ p, n: won(p) ? 1 : 2, win: won(p), t: won(p) ? '数对了' : say[p.i] >= 0 ? '数错了' : '没答', pay: won(p) ? 120 : 0 }))); this.sync({ hud: true }); } else await this.say('一共 ' + n + this.W.count[3] + '，' + (ok.length ? ok.map((p) => p.name).join('、') + '数对了，各得 120' : '没人数对'), 1900);
  }
  async fishball() {
    if (this.wire || !this.auto) return this.fishball2(); const E = this.E, G = (this.pot = { in: 0, balls: [], got: [0, 0, 0, 0], left: 9, go: false }); await this.event('fishball', '全员小戏', this.W.scoop[0], this.auto ? '拿起手机一起玩' : this.W.scoop[1]); this.sync({ phase: this.auto ? 'busy' : 'catch', hud: false, book: null }); const speed = E.rate; E.rate = 1; await E.tween(300, (k) => { G.in = k; }); G.go = true;
    for (let i = 0; i < 90 && !E.dead; i++) { await E.wait(100); G.left = 9 - i / 10; if (i % 4 === 0 && G.balls.filter((b) => !b.hit).length < 7) G.balls.push({ ...((r, a) => ({ x: Math.cos(a) * r, y: Math.sin(a) * r }))(Math.sqrt(this.rnd()) * 0.68, this.rnd() * 6.283), a: E.now || 0, gold: this.rnd() < 0.14, hit: false }); G.balls = G.balls.filter((b) => (E.now || 0) - b.a < 1.9 && !(b.hit && (E.now || 0) - b.hit > 0.4)); this.P4.forEach((p) => { if ((p.i || this.auto) && this.rnd() < 0.13) G.got[p.i]++; }); if (this.auto && this.rnd() < 0.3) { const b = G.balls.find((q) => !q.hit); if (b) b.hit = E.now || 0; } }
    G.go = false; E.rate = speed; const r = [0, 1, 2, 3].sort((a, b) => G.got[b] - G.got[a]); G.done = this.P4[r[0]].name + this.W.scoop[2]; this.sync({ phase: 'busy' }); await E.wait(1500); await E.tween(300, (k) => { G.in = 1 - k; }); this.pot = null; this.sync({ hud: true }); [150, 80, 40, 0].forEach((n, i) => { if (n) this.gain(this.P4[r[i]],n,this.W.scoop[0]+' · 第 '+(i+1)+' 名'); }); await this.deal(this.P4[r[3]], 1, '最后一名安慰奖');
  }
  // 碗是正圆，放在记分牌下面；鱼丸的位置按碗的半径算
  bowl(E) { const R = Math.min(E.W * 0.44, (E.H - 104) * 0.47); return { x: E.W / 2, y: 92 + (E.H - 104) / 2, R, r: R * 0.17 }; }
  scoop(x, y) { const G = this.pot, E = this.E; if (!G || !G.go) return; const B = this.bowl(E), far = (q) => Math.hypot(B.x + q.x * B.R - x, B.y + q.y * B.R - y), b = G.balls.filter((q) => !q.hit).sort((a, c) => far(a) - far(c))[0]; if (!b || far(b) >= B.r * 1.7) { this.cue('miss'); G.run = 0; } else { b.hit = E.now || 0.01; G.run = (G.run || 0) + 1; const more = G.run % 5 === 0 ? 1 : 0; G.got[this.me] += (b.gold ? 3 : 1) + more; this.buzz(b.gold ? 25 : 8); if (more) this.word(G, G.run + ' 连捞 +1', E.W / 2, B.y, '#ffe27a'); this.fx(b.gold ? 'gold' : 'jump'); E.burst([B.x + b.x * B.R, B.y + b.y * B.R], 8, b.gold ? ['#eec257', '#fff'] : ['#fff', '#bfe0de'], 0.5); } }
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
    if (!this.auto && !this.city3d) { this.points(E, G.got, G.left, 9); g.restore(); return; }
    const w = W * 0.5; g.fillStyle = 'rgba(38,27,24,.5)'; g.beginPath(); g.roundRect(W / 2 - w / 2, 12, w, 10, 5); g.fill(); g.fillStyle = G.left < 3 ? '#ff6a4c' : '#ffd84a'; g.beginPath(); g.roundRect(W / 2 - w / 2, 12, Math.max(10, (w * Math.max(0, G.left)) / 9), 10, 5); g.fill();
    this.around().forEach((p, i) => { const s = Math.min(112, W * 0.235), x = W / 2 + (i - (this.P4.length - 1) / 2) * s, y = 58, h = this.heads && this.heads[p.i]; g.fillStyle = p.i !== this.me ? 'rgba(255,255,255,.86)' : '#fff3b8'; g.beginPath(); g.roundRect(x - s * 0.46, y - 21, s * 0.92, 42, 21); g.fill(); E.oval([x - s * 0.46 + 21, y], 17, 17, p.bg); g.textBaseline = 'middle'; if (h) g.drawImage(h, x - s * 0.46 + 2, y - 20, 38, 38); else { g.fillStyle = '#fff'; g.font = "900 15px 'Noto Sans SC',sans-serif"; g.textAlign = 'center'; g.fillText(p.ch, x - s * 0.46 + 21, y + 0.5); } g.fillStyle = '#17304d'; g.font = "900 22px 'Noto Sans SC',sans-serif"; g.textAlign = 'center'; g.fillText(G.got[p.i], x + s * 0.17, y + 1); });
    if (G.done) { const z = Math.min(W, H) * 0.12; g.font = '900 ' + z + "px 'Microsoft YaHei','Noto Sans SC',sans-serif"; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = z * 0.2; g.strokeStyle = '#a63822'; g.strokeText(G.done, W / 2, B.y); g.fillStyle = '#fff'; g.fillText(G.done, W / 2, B.y); } g.restore();
  }
