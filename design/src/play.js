  constructor(props) {
    super(props);
    this.state = { phase: 'busy', people: [], cards: [], sheet: null, toast: '', title: '', opts: [], skip: '', ms: 0, look: null, book: null, bid: null, over: null, show: null, hud: true, tab: 'street', shelf: null, quest: null };
    this.hold = (el) => { if (el && !this.E) this.boot(el); };
  }
  componentWillUnmount() { if (this.E) this.E.stop(); }
  boot(el) {
    const MODE = '@@MODE@@', E = (this.E = this.iso(el)); this.auto = MODE === 'tv'; this.turnNo = 0;
    // 高机位跟着当前角色走，缩放固定。小地图在角落看全局
    const V = { land: { s: 43, at: [422, 214], map: [642, 10, 190, 150], safe: [150, 62, 476, 196] }, port: { s: 40, at: [195, 372], map: [226, 10, 154, 130], safe: [44, 240, 302, 330] }, tv: { s: 62, at: [640, 372], map: [1010, 22, 246, 196], safe: [430, 130, 520, 480] } }[MODE];
    E.view(40, 45); E.face = false; E.follow(V.s, V.at[0], V.at[1]); this.zoom = V.s; this.mapAt = V.map; this.safe = V.safe;
this.G = { A: ['三坊', 'card', '状元楼'], B: ['北巷', 'cheap', '千伞廊'], C: ['南巷', 'toll', '漆光阁'], D: ['南街', 'safe', '鼓楼'], E: ['双杭', 'cheap', '望潮楼'], F: ['台江', 'card', '灯山'], G: ['船政', 'safe', '罗星塔'], H: ['马江', 'toll', '观海亭'], I: ['仓前', 'cheap', '钟楼'], J: ['烟台山', 'card', '梅花坞'], K: ['金山', 'safe', '荔香阁'], L: ['中洲岛', 'toll', '不夜城'] }; this.ROUNDS = 15;
    this.PERK = { card: '每轮多拿一张牌', cheap: '加盖打七折', toll: '路过也收 20', safe: '台风吹不动' };
    this.ACT = [{ n: '早市', m: 1, t: '1', night: 0.04 }, { n: '茶市', m: 1.5, t: '1.5', night: 0.46 }, { n: '夜市', m: 2, t: '2', night: 1 }];
    this.RULES = [['half', '强买八折', '想抢铺的趁现在'], ['street', '整街三倍', '集齐一条街，租金变三倍'], ['lamp', '花灯快走', '花灯队每轮走两条街'], ['boom', '串炮翻倍', '炸到的人请客翻倍'], ['go', '起点双份', '路过起点领双份'], ['guess', '猜中三倍', '猜落点的奖金变三倍']];
    this.open(2); E.draw = () => this.paintCity(); E.start(); this.touch(el); this.run();
  }
  // 摆开一局。day 是从第几轮开始，样稿从第 2 轮的半局盘面开始
  open(day) {
    const E = this.E; if (E.wash) E.wash(); this.C = this.city(); this.lamps = []; this.S0 = this.scenery(E); this.items = {}; this.veil = 0; this.pops = []; this.rain = 0; this.dice = null; this.hot = -1; this.pins = []; this.round = day; this.act = 0; this.rule = ''; this.fire = null; this.nails = {}; this.sky = null; this.pot = null; this.owed3 = []; this.day = { id: 'fine', n: '晴' }; this.mkt = {}; Object.keys(this.board()).forEach((k) => { this.mkt[k] = { p: 100, h: [100], push: 0 }; }); for (let i = 1; i < day * 3; i++) this.tradeDay(); this.npc = Object.keys(this.pals()).map((kind, i) => { const c = this.C[[20, 33, 56, 64][i]]; return { kind, i: 4 + i, pos: c.i, x: c.x, y: c.y, dir: 0, step: 0, going: 0, mv: 0, host: -1, left: 0, rest: 0 }; }); this.stalls = {}; this.shut = {}; this.race = null; this.para = 'D'; this.para2 = ''; this.pr = this.march(this.mid('D'), this.mid('D')); E.night = 0.04;
    const mk = (i, ch, name, role, gift, bg, rim, soft, wear, trim, money, pos, off, hand, ride0) => ({ i, ch, name, role, gift, bg, rim, soft, wear, trim, money, pos, x: this.C[pos].x, y: this.C[pos].y, z: 0, sq: 0, off, hand, ride: ride0, flat: 0, cap: 4, safe: 0, tank: false, stk: { tea: 0, boat: 0, lamp: 0, ride: 0 }, quest: null, did: 0, dir: 0, step: 0, going: 0, mv: 0, mood: '', on: false, say: '', free: false, small: false, guard: true, streak: 0, legs: 1, got: 0, paid: 0, hits: 0, took: 0 });
    const rich = day > 1; this.fresh = !rich; this.P4 = [
      mk(0, this.auto ? '敏' : '你', this.auto ? '阿敏' : '你', '撑伞姑娘', '每幕挡掉一张整人的牌', '#1f8a5b', '#a9e3c4', '#d5f1dc', '#2ea36f', '#fff3da', rich ? 1380 : 1010, rich ? 10 : 0, [0.16, 0.14], rich ? ['walk', 'fire', 'tow', 'calm'] : ['walk', 'fire'], 'foot'), mk(1, '陈', '老陈', '茶行掌柜', '拿牌时多拿一张', '#2563c4', '#b4d0f7', '#d9e6fb', '#3a78d8', '#ffe08a', rich ? 1120 : 640, rich ? 7 : 0, [-0.18, 0.16], ['umbrella', 'stall'], rich ? 'bike' : 'foot'),
      mk(2, '林', '小林', '漆器匠人', '加盖打八折', '#d99a00', '#ffe9a6', '#ffefc2', '#f7c23c', '#e2483d', rich ? 860 : 1120, rich ? 41 : 0, [0.18, -0.16], ['mom', 'nail'], rich ? 'scooter' : 'foot'), mk(3, '伟', '大伟', '摆渡依伯', '过起点多领 50', '#d8402f', '#ffc2b5', '#ffddd4', '#e8604c', '#fff3da', rich ? 1650 : 1310, rich ? 15 : 0, [-0.16, -0.16], ['storm', 'half'], rich ? 'car' : 'foot')];
    (rich ? [[17, 0, 2], [1, 0, 1], [21, 0, 1], [36, 0, 2], [5, 1, 3], [6, 1, 2], [33, 1, 2], [51, 1, 1], [40, 2, 2], [43, 2, 1], [11, 2, 1], [65, 2, 1], [26, 3, 3], [28, 3, 1], [56, 3, 2], [3, 3, 1]] : [[1, 0], [19, 0], [6, 1], [36, 1], [11, 2], [45, 2], [22, 3], [55, 3]]).forEach(([i, o, l]) => { this.C[i].own = o; this.C[i].lv = l || 1; }); this.strew(); this.P4.forEach((p) => { const a = this.C[p.pos], b = this.C[a.next[0]]; p.dir = Math.atan2(b.y - a.y, b.x - a.x); this.full3(p); this.errand(p, false); }); if (rich) this.P4[0].quest = { id: 'ride', n: 0 }; const me = this.P4[0]; E.look(me.x, me.y); E.cut();
    this.sync({ over: null });
  }
  mid(g) { const l = this.street(g); return l[1].i; }
  // 花灯队从 a 走到 b：前后各多留两格，好让五盏灯排开
  march(a, b) { const way = this.road(a, b), side = (n, not) => [...this.C[n].next, ...this.C.filter((c) => c.next.includes(n)).map((c) => c.i)].find((m) => m !== not), h1 = side(a, way[1]), h2 = side(h1, a), t1 = side(b, way.length > 1 ? way[way.length - 2] : h1), t2 = side(t1, b), l = [h2, h1, ...way, t1, t2]; return { pts: l.map((i) => [this.C[i].x, this.C[i].y]), at: 2, end: 2 + this.road(a, b).length - 1 }; }
  // 每轮往空路上撒几样能捡的
  strew() { const free = this.C.filter((c) => !this.items[c.i] && c.type !== 'go' && !this.P4.some((p) => p.pos === c.i)); while (Object.keys(this.items).length < 9 && free.length) { const c = free.splice(Math.floor(Math.random() * free.length), 1)[0], q = Math.random(); this.items[c.i] = q < 0.55 ? 'coin' : q < 0.82 ? 'card' : 'bun'; } }
  near(p) { this.E.aim.s = this.zoom; this.E.look(p.x, p.y + 0.2, 0.5); }
  // 选东西时取景：把能选的格子（和自己）装进没被面板挡住的那块画面，离得远就拉高一点
  frame4(list, p) {
    const E = this.E, [sx, sy, sw, sh] = this.safe, z0 = this.zoom, q = [...list, ...(p ? [p] : [])].map((c) => E.flat(c.x, c.y)), us = q.map((a) => a[0]), vs = q.map((a) => a[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs) - 1.15, v1 = Math.max(...vs), s = Math.max(z0 * (E.H > E.W ? 0.33 : 0.44), Math.min(z0, sw / Math.max(0.1, u1 - u0 + 0.6), sh / Math.max(0.1, v1 - v0 + 0.8))), F = E.fix, c = E.back((u0 + u1) / 2 - (sx + sw / 2 - F.bx) / s, (v0 + v1) / 2 - (sy + sh / 2 - F.by) / s); E.aim.s = s; E.look(c[0], c[1], 0.5);
  }
  touch(el) {
    const E = this.E; let d = null; const at = (e) => { const r = el.getBoundingClientRect(), k = el.clientWidth / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    el.addEventListener('pointercancel', () => { d = null; }); el.addEventListener('pointerdown', (e) => { if (this.pot) { const q = at(e); this.scoop(q[0], q[1]); return; } if (d) return; d = { id: e.pointerId, p: at(e), far: 0 }; try { el.setPointerCapture(e.pointerId); } catch (_) {} });
    el.addEventListener('pointermove', (e) => { if (!d || d.id !== e.pointerId) return; const p = at(e), a = E.unproject(d.p[0], d.p[1]), b = E.unproject(p[0], p[1]); d.far += Math.abs(p[0] - d.p[0]) + Math.abs(p[1] - d.p[1]); d.p = p; if (d.far > 8) { E.aim.x = Math.max(-2, Math.min(18, E.aim.x + a[0] - b[0])); E.aim.y = Math.max(-2, Math.min(12, E.aim.y + a[1] - b[1])); E.cam.x += a[0] - b[0]; E.cam.y += a[1] - b[1]; } });
    el.addEventListener('pointerup', (e) => {
      if (d && d.id !== e.pointerId) return; const f = d; d = null; if (!f || f.far > 8) return; const ph = this.state.phase;
      const [mx, my, mw, mh] = this.mapAt; if (f.p[0] > mx && f.p[0] < mx + mw && f.p[1] > my && f.p[1] < my + mh) { if (ph === 'race' || ph === 'over') return; const cap = this.auto ? 60 : 43, k = Math.min((mw - 14) / 17.4, (mh - cap - 8) / 11.4); E.look((f.p[0] - mx - mw / 2) / k + 8, (f.p[1] - my - (mh - cap) / 2 - 3) / k + 5, 0.5); return; }
      if (ph === 'choose' || ph === 'pick') { let best = -1, q = 40; this.pins.forEach((n) => { const c = this.C[n.tile], p = E.P(c.x, c.y, 0.3), l = Math.min(Math.hypot(p[0] - f.p[0], p[1] - f.p[1]), Math.hypot(p[0] - f.p[0], p[1] - Math.max(30, E.S * 0.95) - f.p[1])); if (l < q) { q = l; best = n.i; } }); if (best >= 0 && ph === 'pick') { this.renderVals().dots[best].go(); return; } if (best >= 0) { const n = this.pins.find((x) => x.i === best); if (n.pay && this.pre !== best) { this.pre = best; this.sync({ title: '再点一下就成交：' + n.name }); } else this.answer(best); } return; }
      if (ph !== 'roll' && ph !== 'info') return; const w = E.unproject(f.p[0], f.p[1] + E.S * 0.2), high = this.C.filter((q) => q.lv > 0 && q.plot).sort((a, b) => E.depth(b.plot[0], b.plot[1]) - E.depth(a.plot[0], a.plot[1])).find((q) => { const b = E.P(q.plot[0], q.plot[1], 0); return Math.abs(b[0] - f.p[0]) < E.S * 0.5 && f.p[1] < b[1] + E.S * 0.3 && f.p[1] > b[1] - E.S * [0, 0.9, 1.4, 1.8, 2.3][q.lv]; }), c = high || this.C.find((q) => q.type === 'land' && ((Math.round(w[0]) === q.x && Math.round(w[1]) === q.y) || (Math.round(w[0]) === q.plot[0] && Math.round(w[1]) === q.plot[1])));
      const spot = c ? null : this.C.find((q) => q.site && ((Math.round(w[0]) === q.x && Math.round(w[1]) === q.y) || (() => { const b = E.P(q.site[0], q.site[1], 0); return Math.abs(b[0] - f.p[0]) < E.S * 0.5 && f.p[1] < b[1] + E.S * 0.3 && f.p[1] > b[1] - E.S * 1.7; })())); if (spot && ph === 'roll') { this.hot = spot.i; const t = this.tell(spot); this.sync({ toast: t }); E.wait(2600 * (E.rate || 1)).then(() => { if (this.state.toast === t) this.sync({ toast: '' }); if (this.hot === spot.i) this.hot = -1; }); return; } if (c) { this.hot = c.i; if (E.H > E.W && E.P(c.x, c.y, 0)[1] > E.H * 0.55) E.look(c.x, c.y + 0.2, 0.5); this.setState({ phase: 'info', look: null, sheet: this.deed(c, 'info') }); } else { this.hot = -1; this.setState({ phase: 'roll', look: null, sheet: null }); }
    });
  }
  // ---- 算账 ----
  street(g) { return this.C.filter((q) => q.g === g); }
  full(c) { return c.own >= 0 && c.type === 'land' && this.street(c.g).every((q) => q.own === c.own); }
  has(p, perk) { return Object.keys(this.G).some((g) => this.G[g][1] === perk && this.street(g).every((q) => q.own === p.i)); }
  closed(g) { return Object.values(this.shut).includes(g); }
  stallAt(i, p) { return Object.keys(this.stalls).find((k) => +k !== p.i && this.stalls[k] === i); }
  rentAt(c, lv) { return this.closed(c.g) ? 0 : this.fare(c, lv); }
  // 不管翻修没翻修，这个楼层本来该收多少
  fare(c, lv, plain) { return Math.round((c.price * [0.1, 0.35, 0.8, 1.5, 2.6][lv] * (this.full(c) ? (this.rule === 'street' ? 3 : 2) : 1) * this.ACT[this.act].m * (!plain && (this.para === c.g || this.para2 === c.g) ? 2 : 1) * (!plain && c.sweet ? 2 : 1)) / 10) * 10; }
  rent(c, p, more, pal) { const r = Math.round((this.rentAt(c, c.lv) * (p && (pal === undefined ? this.pal(p) : pal) === 'debt' ? 1.5 : 1)) / 10) * 10; return p && r ? Math.max(10, Math.min(r, Math.floor(((this.worth(p) + (more || 0)) * 0.4) / 10) * 10)) : r; }
  bonus(p) { return 200 * (this.rule === 'go' ? 2 : 1) + (p.role === '摆渡依伯' ? 50 : 0); }
  // 整条街归别人、又带过路费的街，只在走上第一间铺时收
  toll(c, p) { return c.type === 'land' && c.own >= 0 && c.own !== p.i && this.G[c.g][1] === 'toll' && this.full(c) && c === this.street(c.g)[0] ? 20 : 0; }
  value(c) { return (c.price + (c.lv - 1) * (c.price / 2)) * (c.type === 'biz' ? 0.5 : 1); }
  worth(p) { return p.money + this.stock(p) + this.trade2(p) + this.C.filter((c) => c.own === p.i).reduce((a, c) => a + this.value(c), 0) + Object.keys(this.G).filter((g) => this.street(g).every((q) => q.own === p.i)).length * 300; }
  cost(p, c) { return Math.round((c.price / 2) * (this.pal(p) === 'mason' ? 0.5 : 1) * (this.day.id === 'build' ? 0.5 : 1) * (this.has(p, 'cheap') ? 0.7 : 1) * (p.role === '漆器匠人' ? 0.8 : 1) / 10) * 10; }
  canUp(p, c) { return c.own === p.i && (c.type === 'biz' ? c.lv < 2 : c.lv < (this.full(c) ? 4 : 3)); }
  last() { return [...this.P4].sort((a, b) => this.worth(a) - this.worth(b))[0]; }
  // ---- 界面 ----
  sync(o) {
    const top = Math.max(...this.P4.map((p) => this.worth(p)));
    this.setState({
      people: this.P4.map((p) => ({ ch: p.ch, name: p.name, money: this.rich ? '身家 ' + this.worth(p).toLocaleString('en-US') : p.money < 0 ? '欠 ' + -p.money : p.money.toLocaleString('en-US'), small: this.rich ? '13px' : '', box: p.on ? p.bg : 'rgba(250,244,229,.82)', ink: p.on ? '#fff' : '#3b2a1e', coin: p.on ? '#fff' : this.mix(p.bg, '#a99c84', 0.38), coinInk: p.on ? p.bg : '#fff', crown: this.worth(p) === top, sum: '身家 ' + this.worth(p).toLocaleString('en-US'), pal: this.pal(p) ? this.pals()[this.pal(p)].name + ' ' + this.npc.find((q) => q.host === p.i).left : p.flat > 0 ? '走路 ' + p.flat : '', pink: this.pal(p) ? (this.pals()[this.pal(p)].good ? '#87601a' : '#5b4a72') : '#6d6470', kit: this.rides()[p.ride].name + '，' + this.C.filter((c) => c.own === p.i).length + ' 间铺', go: this.mode(p) })),
      quest: this.auto || !this.P4[0].quest ? null : { t: this.quests()[this.P4[0].quest.id][0], n: Math.min(this.P4[0].quest.n, this.quests()[this.P4[0].quest.id][1]) + '/' + this.quests()[this.P4[0].quest.id][1] },
      cards: this.P4[0].hand.map((id, n, all) => ({ ...this.face(id), turn: 'rotate(' + (n - (all.length - 1) / 2) * 5 + 'deg)', drop: Math.abs(n - (all.length - 1) / 2) * 5 + 'px', see: () => this.setState({ look: { ...this.face(id), id, n, can: this.kit()[id].now, ok: this.ready(this.P4[0], id) }, phase: 'roll', sheet: null }) })),
      ...(o || {})
    });
  }
  kit() {
    return {
      walk: { name: '抄近巷', desc: '不掷骰，自己选走 1 到 6 步', now: true },
      umbrella: { name: '油纸伞', desc: '别人对你用牌时，自动撑开挡掉' },
      calm: { name: '太平燕', desc: '该你付租时打出，这次全免' },
      half: { name: '算他的', desc: '付租时打出，拉一个人替你付一半' },
      work: { name: '漆匠赶工', desc: '免费给自己一间铺加盖一层', now: true },
      lamp: { name: '花灯引路', desc: '让花灯队马上去你指定的街', now: true },
      swap: { name: '借过借过', desc: '和一位玩家互换位置', now: true },
      stall: { name: '鱼丸摊', desc: '摆在自己铺前，下一个路过的人必须停下', now: true },
      fire: { name: '串炮', desc: '挂到别人身上，数 15 步就炸', now: true },
      fix: { name: '翻修石板', desc: '一条街收不了租，到你下回合', now: true },
      pool: { name: '凑份子', desc: '每人给你 40，最有钱的给 120', now: true },
      mom: { name: '喊你吃饭', desc: '他下回合只能走小的那颗骰子', now: true },
      sweet: { name: '茉莉飘香', desc: '自己一间铺租金翻倍，到你下回合', now: true },
      nail: { name: '撒钉子', desc: '扎在前面路上，骑车开车的压上就爆胎', now: true },
      tow: { name: '拖车', desc: '把一个人的车拖走两回合', now: true },
      insure: { name: '保险单', desc: '车坏了自动赔一次', auto: true },
      storm: { name: '台风警报', desc: '吹掉别人一间铺的一层', now: true }
    };
  }
  // 一张牌的样子：四类四种油墨，走位青、整人朱、护身蓝、生财金，街闻是墨绿
  face(id, o) {
    const K = this.kit()[id] || {}, A = (this.ART = this.ART || this.art()), kind = { walk: 0, lamp: 0, swap: 0, umbrella: 1, calm: 1, half: 1, work: 2, pool: 2, sweet: 2, stall: 3, fire: 3, fix: 3, mom: 3, storm: 3, nail: 3, tow: 3, insure: 1, bike: 0, scooter: 0, car: 0 }[id], T = [['走位', '#1f6f78'], ['护身', '#33508a'], ['生财', '#87601a'], ['整人', '#a63822'], ['街闻', '#3f6b52']][kind == null ? 4 : kind];
    return { name: K.name, desc: K.desc, kind: kind == null ? '' : T[0], ink: T[1], art: (A[id] || A.seal).map((p) => ({ d: p[0], f: p[1], s: p[2], w: p[3], o: p[4], t: p[5] || 'translate(0 0)', c: p[6] ? 'round' : 'butt', r: p[7] ? 'evenodd' : 'nonzero' })), ...o };
  }
  // 亮一张牌给全桌看：翻出来，停一下，收走
  async reveal(id, o, ms) { this.fastCard = false; this.sync({ show: this.face(id, o), toast: '', book: null }); for (let t = 0; t < (ms || 1700) && !this.fastCard && !this.E.dead; t += 100) await this.E.wait(100); this.sync({ show: null }); await this.E.wait(120); }
  deed(c, mode) {
    const p = this.P4[0], own = c.own >= 0 ? this.P4[c.own] : null, names = ['空地', '平房', '木楼', '洋楼', '地标'], next = mode === 'buy' ? 1 : c.lv, G = this.G[c.g];
    return {
      ...this.beside(c), tile: c, next, name: c.name, c: c.c, who: own ? own.name + '的' + (c.lv === 4 ? G[2] : names[c.lv]) : '卖 ' + c.price, rows: names.slice(1).map((n, i) => ({ n, v: this.fare(c, i + 1), ink: i + 1 === next ? '#a63822' : '#8a7460', w: i + 1 === next ? 900 : 500 })),
      note: mode === 'buy' && this.street(c.g).every((q) => q === c || q.own === p.i) ? '买下就集齐' + G[0] + '：租金翻倍，' + this.PERK[G[1]] + '，还能盖' + G[2] + '。' : '集齐' + G[0] + '（' + this.street(c.g).map((q) => q.name).join('、') + '）：租金翻倍，' + this.PERK[G[1]] + '。',
      price: c.price, ask: mode === 'buy' && !this.auto, info: mode === 'info', yes: '花 ' + c.price + ' 买下', no: '竞价'
    };
  }
  // 面板放在格子的另一侧，不盖住正在说的那间铺
  beside(c) {
    const E = this.E, key = c.i + '/' + this.turnNo; if (this.side && this.side.key === key) return this.side; const A = E.aim, a = E.P(A.x, A.y, 0), p = E.P(c.x, c.y, 0), x = E.W && E.fix ? E.fix.bx + ((p[0] - a[0]) * A.s) / (E.cam.s || 1) : 0, tall = E.W < E.H, right = !tall && x > E.W * 0.56;
    return (this.side = { key, ...(right ? { l: this.auto ? '344px' : '132px', r: 'auto' } : { l: tall ? '12px' : 'auto', r: tall ? '12px' : this.auto ? '26px' : '12px' }) });
  }
  // 地契上画出这间铺从平房到地标的四个样子，直接用街上的房子
  drawDeed() {
    const el = this.deedCv, d = this.state.sheet; if (!el || !d || !d.tile) return; const D = this.iso(el), c = d.tile, k = el.clientWidth / 4; D.view(40, 34); D.face = false; D.night = 0; D.follow(k * 0.47, el.clientWidth / 2, el.clientHeight * 0.83); D.settle();
    D.draw = () => { [0, 1, 2, 3].forEach((n) => { const u = (n - 1.5) * k / (D.S * 1.74), x = u * 0.94, y = -u * 0.79; D.g.globalAlpha = n + 1 === d.next ? 1 : 0.42; this.house(D, { ...c, plot: [x, y], lv: n + 1, own: -1, grow: 1, sweet: 0 }, 0); }); D.g.globalAlpha = 1; }; D.paint();
  }
  ledger() {
    const P = this.P4[0], can = this.state.phase === 'roll', B = this.board();
    return {
      tea: Object.keys(B).map((k) => { const m = this.mkt[k], h = m.h, lo = Math.min(...h), hi = Math.max(...h), up = h.length > 1 ? Math.round((m.p / h[h.length - 2] - 1) * 100) : 0; return { n: B[k], p: m.p, up: (up > 0 ? '涨 ' : up < 0 ? '跌 ' : '平 ') + Math.abs(up) + '%', ink: up > 0 ? '#b8412c' : up < 0 ? '#2f7a56' : '#7a6048', own: P.stk[k] + ' 手', line: h.map((v, i) => (4 + (i * 92) / Math.max(1, h.length - 1)).toFixed(1) + ',' + (25 - ((v - lo) / Math.max(1, hi - lo)) * 20).toFixed(1)).join(' '), hint: { tea: '有人喝茶、泡汤就涨', boat: '有人搭船、赛龙舟就涨', lamp: '花灯队走动就涨', ride: '买车就涨，下雨就跌' }[k], op1: can && P.money >= m.p ? 1 : 0.4, op2: can && P.stk[k] > 0 ? 1 : 0.4, buy: () => { if (can && this.deal2(P, k, 1)) this.sync(); }, sell: () => { if (can && this.deal2(P, k, -1)) this.sync(); } }; }), cash: '现钱 ' + P.money.toLocaleString('en-US') + (can ? '' : '，轮到你时才能买卖'),
      streets: Object.keys(this.G).map((g) => { const l = this.street(g), G = this.G[g]; return { name: G[0], c: l[0].c, perk: this.closed(g) ? '石板翻修中，暂时不收租' : this.para === g ? '花灯队在这里，租金翻倍' : '集齐后' + this.PERK[G[1]], lots: l.map((c) => ({ n: c.name, bg: this.dark ? '#d8cfe6' : c.own < 0 ? '#f3e4c8' : this.P4[c.own].bg, ink: c.own < 0 || this.dark ? '#5a3318' : '#fff', t: this.dark ? '？' : c.own < 0 ? c.price : '租 ' + this.rentAt(c, c.lv) })) }; }),
      folk: this.P4.map((p) => ({ ch: p.ch, bg: p.bg, role: p.role, gift: p.gift, how: this.rides()[p.ride].name + (p.safe ? '，有保险' : '') + '，办成委托 ' + p.did + ' 个', sum: '身家 ' + this.worth(p).toLocaleString('en-US') }))
    };
  }
  answer(v) { const r = this.reply; if (r) { this.reply = null; r(v); } }
  ask(o) { return new Promise((ok) => { this.reply = ok; this.sync(o); }); }
  // 摆出最多三张选项卡，棋盘上同时立起对应的号码牌
  async show(title, opts, skip, ms, more) {
    // 几块牌子写的字一样，就改写 1、2、3，卡片上写同一个号
    const same = opts.length > 1 && opts.some((q, i) => q.tile >= 0 && opts.some((z, j) => j !== i && z.pin === q.pin && z.tile >= 0)); this.pre = -1;
    this.pins = opts.map((q, i) => ({ i, tile: q.tile, k: same ? i + 1 : q.pin, t: q.t, tone: q.tone, pay: q.pay, name: q.k })).filter((q) => q.tile >= 0); opts.forEach((q, i) => { if (q.also) this.pins.push({ i, tile: q.also.tile, k: q.also.k, t: '', tone: 'good', pay: q.pay, name: q.k }); }); const E = this.E, now = this.P4.find((p) => p.on); if (this.pins.length && now) this.frame4(this.pins.map((q) => this.C[q.tile]), opts[0].n != null ? now : null);
    const v = await new Promise((ok) => { this.reply = ok; this.sync({ book: null, phase: 'choose', title, skip: skip || '', more: more || '', ms: ms || 0, sheet: null, solo: opts.length === 1 ? 'solo' : '', opts: opts.map((q, i) => ({ k: (same ? i + 1 + ' ' : '') + q.k, t: q.t, s: q.s, ink: q.tone === 'bad' ? '#c5302a' : q.tone === 'good' ? '#17784a' : '#3b1705', go: () => this.answer(i) })) }); if (ms) (async () => { for (let t = 0; t < ms && this.reply === ok; t += 100) await E.wait(100 * (E.rate || 1) * (E.still() ? 2 : 1)); if (this.reply === ok) this.answer(-1); })(); });
    this.pins = []; if (now) this.near(now); this.sync({ phase: 'busy', opts: [], title: '', skip: '', more: '', ms: 0 }); return v;
  }
  // 自己就弹选项，电脑就挑分最高的
  async choose(p, title, opts, skip, min) {
    if (!opts.length) { if (p.i === 0 && !this.auto) await this.say('现在没有可以选的', 1000); return -1; } if (p.i === 0 && !this.auto) return this.show(title, opts, skip); const b = opts.map((q, i) => [q.v + Math.random() * 14, i]).sort((a, z) => z[0] - a[0])[0]; return skip && b[0] < (min || 0) ? -1 : b[1];
  }
  async say(t, ms) { this.sync({ toast: t }); await this.E.wait(ms || 1100); if (this.state.toast === t) this.sync({ toast: '' }); }
  pop(p, s, c) { const now = this.E.now || 0, x = p.x + p.off[0], y = p.y + p.off[1], used = this.pops.filter((q) => now - q.t < 1.6 && Math.hypot(q.x - x, q.y - y) < 1.1).map((q) => q.slot); let slot = 0; while (used.includes(slot)) slot++; this.pops.push({ x, y, s, c, t: now, slot, who: p }); }
  gain(p, n, why) { p.money += n; this.pop(p, (n > 0 ? '+' : '-') + Math.abs(n), n > 0 ? '#1f8a5b' : '#c5302a'); this.sync(why ? { toast: why } : null); }
  async deal(p, n, why) {
    const all = Object.keys(this.kit()), k = n + (p.role === '茶行掌柜' ? 1 : 0); let got = ''; for (let i = 0; i < k && p.hand.length < p.cap; i++) { const id = all[Math.floor(Math.random() * all.length)]; p.hand.push(id); got = id; }
    this.sync({ toast: '' }); if (!got) { await this.say(why + '，可是手牌满了', 800); return; } if (p.i === 0 && !this.auto) await this.reveal(got, { by: why }, 1150); else { this.pop(p, '+1 张牌', '#1f6f78'); await this.E.wait(500); }
  }
  async event(id, who, t, s, ms) { await this.reveal(id, { name: t, desc: s, by: who, big: true }, ms || 1900); }
  // ---- 一天三幕 ----
  async run() {
    const E = this.E; await E.wait(900);
    while (!E.dead) {
      if (this.fresh) { this.fresh = false; await this.outset(); }
      for (let i = 0; i < 4 && !E.dead; i++) await this.turn(this.P4[i]);
      await this.takings(); this.tradeDay(); this.push('lamp', this.ACT[this.act].m * 0.01);
      await Promise.all([this.parade(), this.stroll()]); await this.settle(); this.round++; this.strew(); this.sync();
      if (this.round > this.ROUNDS) { await this.close(); continue; }
      if (this.round % 5 === 3) { if (this.act === 0) await this.lanterns(); else if (this.act === 1) { this.push('boat', 0.12); await this.dragon(); } else await this.fishball(); }
      if (this.round % 5 === 1) await this.nextAct(); await this.today();
    }
  }
  async parade(to) {
    const E = this.E, L = 'ABCDLEFGHIJK', from = this.para || 'A', g = to || L[(L.indexOf(from) + (this.rule === 'lamp' ? 2 : 1)) % 12], a = this.mid(from), b = this.mid(g); this.pr = this.march(a, b); const n = this.pr.end - 2; this.para = ''; this.sync({ toast: '花灯队往' + this.G[g][0] + '去了' });
    await E.tween(Math.min(2400, 1000 + n * 90), (k) => { this.pr.at = 2 + n * k; const p = this.along(this.pr.at); E.look(p[0], p[1], 0.4); }); this.para = g; this.pr = this.march(b, b); this.street(g).forEach((c) => E.burst(E.P(c.x, c.y, 0.5), 8, ['#ffd257', '#ff8a5c', '#fff'], 0.5)); await this.say('花灯队到了' + this.G[g][0] + '，租金翻倍', 1000);
  }
  async nextAct() {
    const E = this.E, n0 = E.night; this.act++; const A = this.ACT[this.act]; this.rule = ''; this.P4.forEach((p) => { p.guard = true; this.full3(p); }); this.C.forEach((c) => { c.sold = false; }); E.tween(3000, (k) => { E.night = n0 + (A.night - n0) * k; });
    await this.event(this.act === 2 ? 'night' : 'tea', '第' + (this.act === 2 ? '三' : '二') + '幕', A.n + '开张', '租金 ' + A.t + ' 倍。' + (this.act === 2 ? '最后一幕，收市比身家' : '街上更热闹了'), 2100);
    // 身家最低的人给全桌挑一条规则
    const p = this.last(), pool = [...this.RULES].sort(() => Math.random() - 0.5).slice(0, 3), r = await this.choose(p, '你身家最低，给这一幕挑条规则', pool.map((q) => ({ k: q[1], t: '', s: q[2], v: 10, tile: -1 }))); this.rule = pool[r][0]; await this.event('seal', p.name + '挑的新规则', pool[r][1], pool[r][2]); await this.market(); await this.reward(); for (const q of this.P4) await this.errand(q, true);
  }
  // 集市：找一组能让双方都更接近整条街的换铺
  async market() {
    const lack = (p, g) => this.street(g).filter((c) => c.own !== p.i), near = (p) => Object.keys(this.G).filter((g) => this.street(g).some((c) => c.own === p.i) && lack(p, g).length === 1).map((g) => lack(p, g)[0]).filter((c) => c.own >= 0);
    for (const a of this.P4) for (const want of near(a)) {
      const b = this.P4[want.own], give = this.C.filter((c) => c.type === 'land' && c.own === a.i && c.g !== want.g && !this.full(c)).sort((x, y) => Math.abs(this.value(x) - this.value(want)) - Math.abs(this.value(y) - this.value(want)))[0]; if (!give) continue; const gap = Math.round((this.value(want) - this.value(give)) / 10) * 10 + 200, me = !this.auto && (a.i === 0 || b.i === 0); if (gap > 0 ? a.money < gap : b.money < -gap) continue; let ok = Math.random() < 0.6;
      const mine = b.i === 0, cash = gap > 0 ? (mine ? '你收 ' : '你补 ') + gap : gap < 0 ? (mine ? '你补 ' : '你收 ') + -gap : '不用补钱', lost = mine ? want : give, got = mine ? give : want; if (me) ok = (await this.show('集市：' + (mine ? a.name + '想要你的' + want.name : '拿' + give.name + '换' + b.name + '的' + want.name), [{ k: '给' + lost.name + '，得' + got.name, t: cash, s: '租 ' + this.fare(lost, lost.lv) + ' 换租 ' + this.fare(got, got.lv) + '。' + a.name + '会集齐' + this.G[want.g][0] + '，租金翻倍', v: 0, tile: lost.i, pin: '给', pay: true, tone: mine ? 'bad' : 'good', also: { tile: got.i, k: '得' } }], '不换')) === 0; else if (!ok) continue;
      if (ok) { want.own = a.i; give.own = b.i; a.money -= gap; b.money += gap; [want, give].forEach((c) => this.E.burst(this.E.P(c.plot[0], c.plot[1], 0.8), 26, ['#f7c842', '#fff', c.c])); await this.say(a.name + '和' + b.name + '换了铺', 1300); await this.whole(want); await this.whole(give); } return;
    }
  }
  async close() {
    const E = this.E, rank = [...this.P4].sort((a, b) => this.worth(b) - this.worth(a)), most = (k) => [...this.P4].sort((a, b) => b[k] - a[k])[0], tag = new Map(); [['got', '收租大王'], ['paid', '全街恩人'], ['hits', '神算子'], ['took', '强买专家']].forEach(([k, t]) => { const p = most(k); if (p[k] > 0 && !tag.has(p)) tag.set(p, t); });
    for (let i = 0; i < 6; i++) { E.burst([E.W * (0.2 + i * 0.12), E.H * 0.35], 34, ['#f7c842', '#fff', rank[0].bg], 1.2); await E.wait(150); }
    const over = { who: rank[0].name, bg: rank[0].bg, list: rank.map((p, i) => ({ n: i + 1, ch: p.ch, name: p.name, bg: p.bg, sum: this.worth(p).toLocaleString('en-US'), t: tag.get(p) || '逛街高手' })) };
    if (this.auto) { this.sync({ over }); await E.wait(6500); } else await this.ask({ over, book: null, phase: 'over' }); this.open(1); this.sync({ phase: 'busy', over: null }); 
  }
  // ---- 一个回合 ----
  // 从现在的位置走 n 步会到哪。way 是在桥头选的方向：1 走江心近路
  // 走 n 步会停在哪、路上发生什么。钉子按手里的保险单一张抵一处；pal 是到站时跟着谁
  trace(p, n, way) {
    const m = this.mode(p), wheels = m !== 'foot'; let shield = (p.safe || 0) + p.hand.filter((id) => id === 'insure').length, nail = false, k = 0, i = p.pos, over = 0, fee = 0, job = 0, fork = false, pal = this.pal(p); const seen = [], taken = new Set();
    while (k < n) {
      const c = this.C[i]; if (c.next.length > 1) { fork = true; i = c.next[way ? 1 : 0]; } else i = c.next[0]; k++; seen.push(i); const b = this.C[i]; if (i === 0) over += this.bonus(p); if (b.type === 'gate') over += 100; if (m === 'car' && b.type === 'ride') job += 50; if (m === 'scooter' && b.type === 'shop') job += 30;
      const x = this.npc.find((q) => q.host < 0 && q.pos === i && q.rest !== this.turnNo && !taken.has(q)); if (x) { taken.add(x); pal = x.kind; } const near = this.P4.find((q) => q !== p && q.pos === i); if (near && pal && !this.pals()[pal].good && !this.pal(near)) pal = '';
      fee += this.toll(b, p); if (wheels && this.nails[i] !== undefined && this.nails[i] !== p.i && shield-- < 1) { nail = true; break; } if (this.stallAt(i, p)) break;
    }
    return { i, k, over, fee, fork, seen, nail, job, pal };
  }
  peek(p, n, way) {
    const T = this.trace(p, n, way), i = T.i, k = T.k, over = T.over > 0, fee = T.fee;
    const c = this.C[i], go = this.bonus(p), F = this.fire && this.fire.who === p.i ? this.fire : null, gap = (q) => T.seen.indexOf(q.pos) + 1, met = F ? this.P4.filter((q) => q !== p && gap(q) > 0 && gap(q) < F.n).sort((a, b) => gap(a) - gap(b))[0] : null, bang = F && !met && F.n <= k, ride = this.mode(p), more = T.over + T.job - fee + 50 * (this.day.id === 'harvest' ? 2 : 1) * (ride === 'foot' ? 2 : 1) * T.seen.filter((q) => this.items[q] === 'coin' && (ride !== 'car' || q === i)).length - (bang ? this.share(p) * 3 : 0); let t = '', v = 0, tone = '';
    if (c.type === 'land') { if (c.own < 0) { const f = this.street(c.g).filter((q) => q.own === p.i).length; t = p.money + more < c.price ? '竞价' : f === this.street(c.g).length - 1 ? '集齐 ' + c.price : '可买 ' + c.price; v = p.money + more >= c.price ? 55 + f * 30 : 5; tone = 'good'; } else if (c.own === p.i) { t = '自己的铺'; v = 8; } else { const r = p.free ? 0 : this.rent(c, p, more, T.pal); t = r ? '付 ' + (r + fee) : '免租'; v = -r * 0.4; tone = r ? 'bad' : 'good'; } } else { t = { event: '翻街闻', card: '拿一张牌', ride: '搭车换站', spa: '脚力加 1', shop: '进店看看', garage: p.ride === 'car' ? (p.flat ? '修车' : '加油买保险') : '买车修车', stage: '上台划拳', go: '领 ' + go, gate: '领 100', fork: '歇在桥头', road: '歇在桥上' }[c.type]; v = { event: 28, card: 34, ride: 24, spa: 30, shop: 12 + this.itch(p), garage: 6 + this.itch(p) + (p.flat ? 30 : 0), stage: 22, go: 60, gate: 30, fork: 6, road: 4 }[c.type]; if (c.type === 'go') tone = 'good'; }
    if (c.type === 'biz') { if (c.own < 0) { const ok = p.money + more >= c.price; t = ok ? '可买 ' + c.price : '钱不够 ' + c.price; v = p.money > c.price + 150 ? 90 : 6; tone = ok ? 'good' : ''; } else if (c.own === p.i) { t = '自己的店'; v = 10; } else { const m = this.ACT[this.act].m * c.lv; t = p.free ? '免租' : c.biz === 'inn' ? '住店 ' + 40 * m + ' 起' : '付 ' + (this.bill(p, this.ask4(c), more, T.pal) + fee); v = -this.ask4(c) * 0.4; tone = p.free ? 'good' : 'bad'; } }
    if (this.para && this.para === c.g) v += 20; if (over && c.type !== 'go') v += 40; v += T.seen.filter((q) => this.items[q]).length * 16; const says = []; let where = c.biz ? this.trades()[c.biz].name : c.name; if (T.nail) { says.push('压到钉子停下'); v -= 40; tone = 'bad'; } if (met) { says.push('炮甩给' + met.name); v += 60; if (tone !== 'bad') tone = 'good'; } if (bang) { says.push('炮会炸'); v -= 50; tone = 'bad'; } if (says.length) where += '，' + says.join('，'); if (fee && !t.startsWith('付')) where += '，过路 ' + fee; if (T.fork && way == null) where += '，或过江'; return { fork: T.fork, name: c.biz ? this.trades()[c.biz].name : c.name, met: !!met, bang: !!bang, k: k + ' 步', pin: k, t, s: where, v, tone, tile: i, n };
  }
  async turn(p) {
    const E = this.E, mine = p.i === 0 && !this.auto; this.P4.forEach((q) => { q.on = q === p; }); this.turnNo++; p.free = p.money < 0 || !!p.pass; p.pass = false; p.way = 0; this.near(p); this.C.forEach((c) => { if (c.sweet === p.i + 1) c.sweet = 0; }); delete this.shut[p.i]; if (this.para2 && this.turnNo > this.para2End) this.para2 = '';
    if (this.has(p, 'card') && p.hand.length < p.cap) await this.deal(p, 1, '整条街的红利'); await this.dues(p);
    let want = 0; if (mine) { const r = await this.ask({ phase: 'roll', sheet: null, look: null }); want = r.pick || 0; } else { this.sync({ phase: 'busy', sheet: null, look: null }); await E.wait(560); this.dabble(p); want = await this.think(p); } this.hot = -1; this.sync({ phase: 'busy', sheet: null, look: null });
    let n = want;
    if (!want) {
      const first = this.turnNo === 1 && this.count(p) === 1, v = first ? [this.round > 1 ? 4 : 2] : Array.from({ length: this.count(p) }, () => 1 + Math.floor(Math.random() * 6)); this.dice = { k: 0, v, a: 1 }; await E.tween(850, (k) => { this.dice.k = k; }, 'lin'); await E.wait(300); E.tween(240, (k) => { if (this.dice) this.dice.a = 1 - k; }).then(() => { this.dice = null; });
      const hungry = p.small, steps = this.ways(p, v); if (hungry) await this.say(p.name + '要回家吃饭，走小的', 900);
      const halt = this.halt(p, Math.max(...steps)); if (halt && !steps.includes(halt)) steps.unshift(halt); let opts = steps.map((s) => this.peek(p, s)); opts = opts.filter((q, i) => q.fork || !opts.slice(i + 1).some((z) => z.tile === q.tile));
      while (opts.length > 3) { const x = opts.slice(0, -1).filter((q) => q.n !== halt).sort((a, b) => a.v - b.v)[0]; opts = opts.filter((q) => q !== x); }
      const sum = opts.length - 1, others = this.P4.filter((q) => q !== p), car = v.length === 3, free = (i) => i === sum || car || opts[i].n === halt, only = opts.every((q, i) => i === sum || q.n === halt); let pick = 0;
      const big = 90 * this.ACT[this.act].m, tense = opts.some((q) => q.met || q.bang || /^集齐/.test(q.t) || (/^付/.test(q.t) && +q.t.slice(2) >= big)), fun = opts.length > 1 && !mine && tense && this.asked !== this.round, prize = Math.round((this.rule === 'guess' ? 60 : 20) * this.ACT[this.act].m); if (fun) this.asked = this.round;
      if (opts.length > 1) {
        // 走法要紧的时候，全桌一起猜他选哪个。一轮最多猜一次
        const best = opts.map((q, i) => [q.v + Math.random() * 30 - (free(i) ? 0 : 22), i]).sort((a, b) => b[0] - a[0])[0][1], bets = !fun ? [] : others.map((q) => ({ q, b: Math.random() < 0.3 ? best : Math.floor(Math.random() * opts.length) }));
        if (mine) pick = await this.show(only ? '路过' + opts[0].name + '，要停下吗？' : car ? '小汽车可以丢掉一颗骰子' : p.ride === 'scooter' && !p.flat ? '小电驴能只走一颗，还有 ' + p.legs + ' 格电' : '只走一颗要花 1 点脚力，剩 ' + p.legs, opts); else if (!fun) { pick = best; if (this.auto) await this.E.wait(300); } else if (this.auto) { this.pins = opts.map((q, i) => ({ i, tile: q.tile, k: q.pin, t: q.t, tone: q.tone })); this.frame4(opts.map((q) => this.C[q.tile]), p); await this.say('猜猜' + p.name + (only ? '会不会停下' : '走哪一步'), 1700); this.pins = []; pick = best; } else { pick = best; const g = await this.show('猜' + p.name + '走哪一步，猜中得 ' + prize + (this.P4[0].streak ? '，连中 ' + this.P4[0].streak + ' 次了' : ''), opts, '', 4200); bets.find((x) => x.q.i === 0).b = g; }
        n = opts[pick].n; if (!free(pick)) p.legs--; const ok = bets.filter((x) => x.b === pick); ok.forEach(({ q }) => { q.hits++; q.streak++; this.gain(q, prize); }); bets.filter((x) => x.b !== pick).forEach(({ q }) => { q.streak = 0; }); if (!fun) { } else if (!ok.length) { this.gain(p, 40); this.sync({ toast: mine ? '大家都没猜中你走哪，得 40' : '没人猜中，' + p.name + '得 40' }); } else if (!this.auto && !mine) this.sync({ toast: ok.some((x) => x.q.i === 0) ? '你猜中了' : '这次没猜中' });
        for (const { q } of ok) if (q.streak >= 3) { q.streak = 0; await this.deal(q, 1, q.name + '连中三次'); }
      } else n = opts[0].n;
      this.near(p); await this.move(p, n); this.sync({ toast: '' }); await this.land(p, mine); if (v.length > 1 && v.every((x) => x === v[0])) { if (car) { this.gain(p, -100); await this.wreck(p, '三颗一样，开太快撞了'); } else await this.deal(p, 1, '掷出对子'); }
    } else { p.small = false; this.near(p); await this.move(p, n); await this.land(p, mine); }
    await this.settle(); await this.grow(p, mine); await this.reward();
    if (p.flat > 0) p.flat--; const pal = this.npc.find((q) => q.host === p.i); if (pal && --pal.left <= 0) { this.leave(pal, p); await this.say(this.pals()[pal.kind].name + '走了', 700); } this.sync({ phase: 'busy', toast: '' });
  }
  // 每回合开头的固定花销：油钱、车马行的份子、扒手
  async dues(p) {
    const r = this.mode(p), l = []; let n = 0; if (r === 'car' && !p.tank) { l.push('油钱 10'); n += 10; } if (r === 'car' || r === 'scooter') this.C.filter((c) => c.biz === 'yard' && c.own !== p.i).forEach((c) => { const v = 10 * c.lv; l.push(this.P4[c.own].name + '的车马行 ' + v); n += v; this.gain(this.P4[c.own], v); }); if (this.pal(p) === 'thief' && p.money - n > 0) { const v = Math.min(40, p.money - n); l.push('扒手偷走 ' + v); n += v; } if (!n) return; this.gain(p, -n); if (l.length > 1 || n > 10) await this.say(p.name + '：' + l.join('，'), 1300);
  }
  // 每回合可以给自己任意一间铺加盖一层
  async grow(p, mine) {
    const all = this.C.filter((c) => this.canUp(p, c) && p.money >= this.cost(p, c) + (mine ? 0 : 250)).map((c) => ({ c, k: c.biz ? this.trades()[c.biz].name : c.name, pin: '+', pay: true, t: '花 ' + this.cost(p, c), s: c.type === 'biz' ? '进账翻倍' : '租金涨到 ' + this.fare(c, c.lv + 1, true) + (this.para === c.g ? '，花灯在时翻倍' : ''), v: c.type === 'biz' ? 130 : this.fare(c, c.lv + 1, true) - this.fare(c, c.lv, true), tile: c.i, tone: '' })).sort((a, b) => b.v - a.v); if (!all.length) return;
    for (let at = 0; ; at = at + 3 < all.length ? at + 3 : 0) { const l = all.slice(at, at + 3), i = mine ? await this.show('收工前加盖一间？', l, '不盖', 0, all.length > 3 ? '看别的铺' : '') : await this.choose(p, '', l, '不盖'); if (i === -2) continue; if (i >= 0) await this.build(p, l[i].c, this.cost(p, l[i].c)); return; }
  }
  async move(p, n) { for (let s = 0; s < n && !this.E.dead; s++) { if (this.C[p.pos].next.length > 1) await this.fork(p, n - s); if (await this.hop(p, s === n - 1)) break; } p.way = 0; p.going = 0; }
  // 走到桥头：走江心近路，还是绕台江、马尾的大圈
  async fork(p, left) { const a = this.peek(p, left, 0), b = this.peek(p, left, 1), card = (q, k) => ({ ...q, k, pin: k[0] }); p.way = await this.choose(p, '到桥头了：绕大圈，还是抄近路？', [card(a, '走台江'), card(b, '过江心')]); if (p.way < 0) p.way = 0; this.near(p); }
  async hop(p, end) {
    const E = this.E, a = this.C[p.pos], b = this.C[a.next[a.next.length > 1 && p.way ? 1 : 0]], r = this.mode(p); await this.stride(p, a, b, this.rides()[r].ms * (end ? 1.15 : 1) * (r === 'foot' ? [1, 1.25, 0.95, 1][p.i] : 1));
    p.pos = b.i; if (end) E.tween(200, (k) => { b.dip = k < 1 ? Math.sin(k * Math.PI) : 0; }); if (b.i === 65) this.tick(p, 'river');
    if (b.i === 0) { this.gain(p, this.bonus(p)); this.tick(p, 'lap'); E.burst(E.P(p.x, p.y, 1), 22, ['#f7c842', '#fff', '#e2483d'], 0.8); } if (b.type === 'gate') { this.gain(p, 100); this.full3(p); } const job = r === 'car' && b.type === 'ride' ? ['捎客', 50] : r === 'scooter' && b.type === 'shop' ? ['送外卖', 30] : null; if (job) { p.money += job[1]; this.pop(p, job[0] + ' +' + job[1], '#1f8a5b'); this.sync(); }
    const it = this.items[b.i], twice = (this.day.id === 'harvest' ? 2 : 1) * (r === 'foot' ? 2 : 1); if (it && (r !== 'car' || end) && !(it === 'card' && p.hand.length >= p.cap)) { delete this.items[b.i]; this.tick(p, 'pick'); E.burst(E.P(b.x + 0.2, b.y, 0.6), 10, ['#eec257', '#fff'], 0.5); if (it === 'coin') this.gain(p, 50 * twice); else if (it === 'bun') { p.legs += twice; this.pop(p, '脚力 +' + twice, '#3f6b9a'); } else { const all = Object.keys(this.kit()); for (let i = 0; i < twice && p.hand.length < p.cap; i++) p.hand.push(all[Math.floor(Math.random() * all.length)]); this.pop(p, '+' + twice + ' 张牌', '#1f6f78'); this.sync(); } }
    await this.meet(p); const near = this.P4.find((q) => q !== p && q.pos === p.pos); if (near) await this.shove(p, near);
    if (this.toll(b, p)) { this.gain(p, -20); this.gain(this.P4[b.own], 20); }
    if (this.fire && this.fire.who === p.i) { const F = this.fire, q = this.P4.find((x) => x !== p && x.pos === p.pos); F.n--; if (F.n <= 0) await this.boom(); else if (q) { F.who = q.i; q.say = '别给我！'; E.wait(900).then(() => { q.say = ''; }); } }
    if (this.nails[b.i] !== undefined && this.nails[b.i] !== p.i && r !== 'foot') { delete this.nails[b.i]; if (await this.wreck(p, '压到钉子，爆胎了')) { p.going = 0; return true; } } const cart = this.stallAt(b.i, p); if (cart) { delete this.stalls[cart]; p.say = '来碗鱼丸'; await E.wait(700); p.say = ''; return true; } return false;
  }
  share(p) { return Math.max(10, Math.round((this.worth(p) * 0.1 * (this.rule === 'boom' ? 2 : 1)) / 30) * 10); }
  async boom() {
    const E = this.E, p = this.P4[this.fire.who], each = this.share(p); this.fire = null; p.say = '炸到我了！'; for (let i = 0; i < 4; i++) { E.burst(E.P(p.x, p.y, 0.9), 34, ['#e2382d', '#ffcf3f', '#ff7a63', '#fff'], 1.1); await E.wait(150); }
    this.P4.forEach((q) => { if (q !== p) this.gain(q, each); }); this.gain(p, -each * 3, '串炮响了，' + p.name + '请全桌吃饭'); await E.wait(1100); p.say = ''; this.sync({ toast: '' });
  }
  async build(p, c, cost) {
    const E = this.E, at = c.plot || c.site; if (cost) this.gain(p, -cost); c.own = p.i; c.lv++; c.grow = 0; if (Math.hypot(at[0] - E.cam.x, at[1] - E.cam.y) > 2.6) { E.look(at[0], at[1], 0.5); await E.wait(620); } this.sync({ phase: 'busy', sheet: null }); if (cost) this.sync({ toast: p.name + '花 ' + cost + (c.lv > 1 ? ' 加盖' : ' 买下') + (c.biz ? this.trades()[c.biz].name : c.name) }); await E.tween(640, (k) => { c.grow = Math.max(0, k); }, 'back'); c.grow = 1; E.burst(E.P(at[0], at[1], 0.5), 34, ['#f7c842', '#fff', p.bg, '#e2483d', '#3fa9d6'], 0.85); if (c.lv === 4 && c.g) await this.say(this.G[c.g][2] + '落成', 1300); else { await E.wait(this.auto ? 900 : 520); this.sync({ toast: '' }); } this.tick(p, 'build'); await this.whole(c);
  }
  async whole(c) { if (c.type !== 'land') return; if (!this.full(c)) { let cut = false; this.street(c.g).forEach((q) => { q.told = false; if (q.lv > 3) { q.lv = 3; cut = true; } }); if (cut) await this.say(this.G[c.g][0] + '散了，地标拆回洋楼', 1300); return; } if (c.told) return; this.street(c.g).forEach((q) => { q.told = true; this.E.burst(this.E.P(q.plot[0], q.plot[1], 1), 26, ['#f7c842', '#fff', c.c]); }); this.tick(this.P4[c.own], 'whole'); await this.say(this.P4[c.own].name + '集齐' + this.G[c.g][0] + '，' + this.PERK[this.G[c.g][1]], 1700); }
  // 付钱。why 是提示里的话，kind：rent 收租，其余（强买、划拳）不算收租，也没有送财依伯的加成
  async pay(a, b, n, why, kind) {
    const E = this.E, k = kind || 'rent', edge = (q) => () => { const p = E.P(q.x + q.off[0], q.y + q.off[1], 0.7); return [Math.max(24, Math.min(E.W - 24, p[0])), Math.max(30, Math.min(E.H - 24, p[1]))]; }, met = (a.met = a.met || {}), T = k === 'duel' ? ['愿赌服输', '承让承让'] : k === 'take' ? ['这铺归我了', '舍不得啊'] : k === 'share' ? ['怎么是我付', '多谢惠顾'] : [met[b.i] ? '又是你家！' : '来逛一逛', '多谢惠顾']; if (k === 'rent') met[b.i] = 1; a.say = T[0]; b.say = T[1];
    this.sync({ toast: why || a.name + '付给' + b.name + ' ' + n }); await E.coins(edge(a), edge(b), Math.min(16, 6 + Math.round(n / 40))); this.gain(a, -n); this.gain(b, n); if (k === 'rent' || k === 'share') { if (this.pal(b) === 'luck') this.gain(b, Math.round(n / 20) * 10); a.paid += n; b.got += n; this.tick(b, 'earn', n); } E.burst(edge(b)(), 12, ['#f7c842', '#ffe68f'], 0.5); await E.wait(720); a.say = b.say = ''; this.sync({ toast: '' });
  }
  // 付租前问一句用不用牌。返回还要付多少
  async soften(p, o, n, name) {
    const has = (id) => p.hand.includes(id), drop = (id) => p.hand.splice(p.hand.indexOf(id), 1), l = []; if (has('calm')) l.push({ id: 'calm', k: '太平燕', t: '全免', s: '用掉这张牌', v: n - 90, tone: 'good', tile: -1 }); if (has('half')) l.push({ id: 'half', k: '算他的', t: '付 ' + Math.max(10, n - Math.round(n / 20) * 10), s: '拉一个人付一半', v: n - 130, tone: 'good', tile: -1 }); if (!l.length) return n;
    const i = await this.choose(p, name + '要付 ' + n + '，用牌吗？', l, '照付 ' + n); if (i < 0) return n; drop(l[i].id); if (l[i].id === 'calm') { this.E.burst(this.E.P(p.x, p.y, 0.8), 20, ['#fff', '#b4d0f7']); await this.say('太平燕，' + p.name + '这次免租', 1200); return 0; }
    const q = this.P4.filter((x) => x !== p && x !== o).sort((a, b) => b.money - a.money)[0], h = Math.round(n / 20) * 10; if (await this.shielded(q)) return n; await this.pay(q, o, h, p.name + '说算' + q.name + '的，' + q.name + '付 ' + h, 'share'); return Math.max(10, n - h);
  }
  // 钱不够：先拆楼抵，还不够就挂账。没有人出局，也不停回合
  async settle() {
    for (const q of this.P4) if (q.money < 0) { let sold = 0, hands = 0; Object.keys(this.mkt).forEach((k) => { while (q.money < 0 && q.stk[k] > 0) { this.deal2(q, k, -1); hands++; } }); if (hands) await this.say(q.name + '卖了 ' + hands + ' 手股份抵账', 1200); for (;;) { const c = q.money < 0 && this.C.filter((x) => x.own === q.i && x.lv > 1).sort((a, b) => a.price - b.price)[0]; if (!c) break; c.lv--; q.money += Math.round((c.price * 0.4) / 10) * 10; sold++; } if (q.money < 0) { q.free = true; if (!q.owed) { q.owed = true; q.pass = true; await this.say(q.name + '先挂账，下回合免租', 1200); await this.deal(q, 2, '街坊帮忙'); } } else if (sold) await this.say(q.name + '拆了 ' + sold + ' 层楼抵账', 1200); } else q.owed = false; this.sync();
  }
  async rainOn(c) { const E = this.E; if (c) { E.look(c.plot[0], c.plot[1], 0.5); await E.wait(560); } await E.tween(420, (k) => { this.rain = k; }); await E.wait(420); if (c && c.lv > 1) { E.burst(E.P(c.plot[0], c.plot[1], 0.9), 34, ['#c98147', '#fdf6e6', '#6d6470', '#cf5a3f']); c.lv--; c.grow = 0.6; await E.tween(480, (k) => { c.grow = 0.6 + 0.4 * k; }, 'back'); c.grow = 1; } await E.wait(300); await E.tween(480, (k) => { this.rain = 1 - k; }); this.rain = 0; }
  tall(not) { return this.C.filter((c) => c.type === 'land' && c.own >= 0 && c.own !== not && c.lv > 1 && c.lv < 4 && !(this.G[c.g][1] === 'safe' && this.full(c))).sort((a, b) => b.lv - a.lv || b.price - a.price); }
  async land(p, mine) {
    const E = this.E, W = (ms) => E.wait(ms), c = this.C[p.pos];
    if (c.type === 'land') {
      if (this.para === c.g || this.para2 === c.g) await this.deal(p, 1, '赶上花灯队');
      if (c.own < 0) {
        this.hot = c.i; let yes = p.money >= c.price; if (mine) yes = yes && (await this.ask({ book: null, phase: 'sheet', sheet: this.deed(c, 'buy') })).ok; else { yes = p.money > c.price + 100; if (this.auto) { this.sync({ sheet: this.deed(c, 'buy') }); await W(1100); } else await W(260); } this.hot = -1; this.sync({ sheet: null, phase: 'busy' }); if (yes) await this.build(p, c, c.price); else await this.auction(c, 0.5);
      } else if (c.own === p.i) { p.say = '回家看看'; await W(600); p.say = ''; } else await this.visit(p, c);
    } else if (c.type === 'shop' || c.type === 'garage') await this.shop(p, c.type); else if (c.type === 'biz') await this.plaza(p, c, mine); else if (c.type === 'stage') await this.duel(p); else if (c.type === 'event') await this.news(p); else if (c.type === 'card') { if (c.name === '茶亭') this.push('tea', 0.04); await this.deal(p, 1, c.name); } else if (c.type === 'spa') { this.push('tea', 0.04); if (this.fire && this.fire.who === p.i) this.fire = null; p.small = false; p.legs++; await this.deal(p, 1, '泡汤，脚力加 1'); } else if (c.type === 'ride') {
      const to = this.C.filter((q) => q.type === 'ride' && q !== c), i = await this.choose(p, '搭车去哪一站？', to.map((q) => ({ k: q.name, pin: '去', t: '', s: this.ahead(q), v: 10, tile: -1 })), '不搭', 6); if (i >= 0) { const a = [p.x, p.y], q = to[i]; p.say = '搭一程！'; this.push('boat', 0.06); await E.tween(1000, (k) => { p.x = a[0] + (q.x - a[0]) * k; p.y = a[1] + (q.y - a[1]) * k; p.z = Math.sin(k * Math.PI) * 1.5; E.look(p.x, p.y, 0.35); }); p.pos = q.i; p.z = 0; p.say = ''; await W(200); }
    } else await W(250);
  }
  ahead(q) { let i = q.i; const l = [1, 2, 3, 4].map(() => this.C[(i = this.C[i].next[0])]).filter((c) => c.own < 0 && c.type === 'land').length; return l ? '前面 ' + l + ' 间空铺' : '前面没空铺'; }
  async visit(p, c) {
    const o = this.P4[c.own]; this.tick(p, 'visit'); let n = p.free ? 0 : this.rent(c, p); if (!n) { await this.say(this.closed(c.g) ? '石板路在翻修，不收租' : p.name + '这回合免租', 1000); return; }
    n = await this.soften(p, o, n, c.name); if (!n) return; await this.pay(p, o, n, p.name + '在' + c.name + '付给' + o.name + ' ' + n); await this.settle();
    const cost = Math.round((this.value(c) * (c.lv > 2 ? 2 : 1.5) * (this.rule === 'half' ? 0.8 : 1)) / 10) * 10; if (c.lv < 4 && !c.sold && p.money >= cost) { const f = this.street(c.g).every((q) => q === c || q.own === p.i), r = await this.choose(p, '付完可以强买' + c.name, [{ k: '强买', t: '花 ' + cost, s: '原主人收钱走人', v: f ? 90 : p.money > cost * 2 ? 26 : 0, tile: c.i, pin: '抢', pay: true, tone: '' }], '算了', 30); if (r === 0) { c.sold = true; p.took++; await this.pay(p, o, cost, p.name + '花 ' + cost + ' 强买' + c.name, 'take'); c.own = p.i; this.E.burst(this.E.P(c.plot[0], c.plot[1], 0.9), 34, ['#fff', p.bg, '#f7c842']); await this.say(p.name + '强买了' + c.name, 1200); this.street(c.g).forEach((q) => { q.told = false; }); await this.whole(c); } }
  }
  // 全桌竞价：价高者得，三次没人加就落槌
  async auction(c, k) {
    const E = this.E, base = Math.round((c.price * k) / 10) * 10, me = !this.auto, cap = this.P4.map((p) => Math.min(p.money * 0.7, c.price * (0.6 + Math.random() * 0.7) * (this.street(c.g).every((q) => q === c || q.own === p.i) ? 1.5 : 1))); if (!this.P4.some((p) => p.money >= base)) return; let high = base - 20, who = -1, quiet = 0; const bids = [0, 0, 0, 0]; this.hot = c.i; if (Math.hypot(c.x - E.cam.x, c.y - E.cam.y) > 1.6) { E.look(c.x, c.y + 0.2, 0.5); await E.wait(700); }
    const tall = E.H > E.W ? 78 : 122, show = () => this.sync({ book: null, phase: 'bid', bid: { hh: tall + 'px', ...this.beside(c), name: c.name, c: c.c, call: quiet ? ['', '第一次', '第二次', '成交'][quiet] : who < 0 ? '起拍 ' + base : this.P4[who].name + '出 ' + high, bars: this.P4.map((p, i) => ({ ch: p.ch, bg: p.bg, v: bids[i] || '', h: Math.round(8 + Math.min(1, bids[i] / (c.price * 1.6)) * (tall - 34)) + 'px', op: who === i ? 1 : 0.5 })), can: me && who !== 0 && this.P4[0].money >= high + 20, a: '出 ' + (high + 20), b: '出 ' + (high + 60), canB: me && who !== 0 && this.P4[0].money >= high + 60 } });
    this.offer = (n) => { if (who === 0 || quiet > 2 || this.P4[0].money < high + n) return; high += n; who = 0; bids[0] = high; quiet = 0; show(); }; show();
    while (quiet < 3 && !E.dead) { const wait = me && who !== 0 && this.P4[0].money >= high + 20; await E.wait(wait ? 1400 * (E.rate || 1) : quiet ? 720 : 560); const l = this.P4.filter((p) => (p.i !== 0 || this.auto) && p.i !== who && cap[p.i] >= high + 20); if (l.length && Math.random() < 0.8) { const p = l[Math.floor(Math.random() * l.length)]; high += 20; who = p.i; bids[p.i] = high; quiet = 0; } else quiet++; show(); }
    this.offer = null; this.hot = -1; await E.wait(260); this.sync({ phase: 'busy', bid: null }); if (who >= 0) { await this.say(this.P4[who].name + '花 ' + high + ' 拍下' + c.name, 900); await this.build(this.P4[who], c, high); } else await this.say(c.name + '没人要，先空着', 900);
  }
  // ---- 街闻 ----
  async news(p) {
    const E = this.E, P4 = this.P4, me = !this.auto, poor = this.last(), n = (this.evN = ((this.evN == null ? Math.floor(Math.random() * 8) : this.evN) + 1) % 8), who = p.name + '翻到街闻', all = async (title, opts) => { const pick = P4.map(() => Math.floor(Math.random() * opts.length)); if (me) pick[0] = await this.show(title, opts); return pick; };
    if (n === 0) { await this.event('typhoon', who, '台风要来了', '加固，还是赌一把？'); const a = await all('台风要来了，你怎么办？', [{ k: '加固', t: '花 80', s: '一定没事', v: 0, tile: -1 }, { k: '赌一把', t: '不花钱', s: '一半机会掉一层', v: 0, tile: -1 }]); P4.forEach((q, i) => { if (a[i] === 0) this.gain(q, -80); }); const hit = Math.random() < 0.5; await E.wait(600); if (hit) { const l = P4.filter((q, i) => a[i] === 1).map((q) => this.tall(-1).find((c) => c.own === q.i)).filter(Boolean); this.sync({ toast: '台风真的来了' }); for (const c of l) await this.rainOn(c); if (!l.length) await this.rainOn(null); this.sync({ toast: '' }); } else await this.say('台风拐弯了，虚惊一场', 1300); }
    if (n === 1) { await this.event('trader', who, '客商来收货', '三样货各有 300，选同一样的人平分'); const G = ['漆器', '纸伞', '茉莉花茶'], a = await all('备哪样货？越冷门越赚', G.map((g) => ({ k: g, t: '', s: '一共 300', v: 0, tile: -1 }))); P4.forEach((q, i) => this.gain(q, Math.round(300 / a.filter((x) => x === a[i]).length / 10) * 10)); await this.say(G.map((g, i) => g + ' ' + a.filter((x) => x === i).length + ' 人').join('，'), 1700); }
    if (n === 2) { await this.event('lamps', who, '花灯加场', '再来一支花灯队，由' + p.name + '定去哪'); const own = this.lots(p), l = own.length ? own : Object.keys(this.G).filter((g) => g !== this.para).sort(() => Math.random() - 0.5).slice(0, 3).map((g) => ({ g, k: this.G[g][0], pin: '灯', t: '', s: '你在这没铺', v: 1, tile: this.street(g)[0].i })), i = await this.choose(p, '第二支花灯队去哪条街？', l); if (i >= 0) { this.para2 = l[i].g; this.para2End = this.turnNo + 4; await this.say(this.G[l[i].g][0] + '租金翻倍，持续一圈', 1200); } }
    if (n === 3) { const free = this.C.filter((c) => c.type === 'land' && c.own < 0); if (free.length) { const c = free[Math.floor(Math.random() * free.length)]; await this.event('vacant', who, '空铺急招', c.name + '马上竞价，三折起拍'); await this.auction(c, 0.3); } else { await this.event('feast', who, '街坊分红', '每人得 80'); P4.forEach((q) => this.gain(q, 80)); await E.wait(700); } }
    if (n === 4) { const c = this.C.filter((q) => q.type === 'land' && q.own >= 0), t = c[Math.floor(Math.random() * c.length)]; await this.event('dark', who, '全街熄灯', '还记得谁家在哪吗？'); this.dark = true; const l = P4.filter((q) => q.i === t.own || q.i !== 0).slice(0, 4).filter((q, i, z) => q.i === t.own || z.filter((x) => x.i !== t.own).indexOf(q) < 2), r = me ? await this.show(t.name + '是谁的？', l.map((q) => ({ k: q.name, t: '', s: '', v: 0, tile: -1 }))) : -1; this.dark = false; P4.forEach((q) => { if (q.i === 0 && me ? r >= 0 && l[r].i === t.own : Math.random() < 0.5) this.gain(q, 60); }); await this.say(t.name + '是' + P4[t.own].name + '的，答对得 60', 1400); }
    if (n === 5) { await this.event('feast', who, '太平燕开席', '每人 60，身家最低的 150'); P4.forEach((q) => this.gain(q, q === poor ? 150 : 60)); await E.wait(700); await this.deal(poor, 1, '多吃一碗'); }
    if (n === 6) { const q = P4.filter((x) => x !== p).sort((a, b) => this.far[p.pos][b.pos] - this.far[p.pos][a.pos])[0]; await this.event('crackers', who, '炮仗铺清仓', this.fire ? '炮仗卖完了，送' + q.name + '一张牌' : '一挂串炮落到' + q.name + '身上'); if (!this.fire) this.fire = { who: q.i, n: 15 }; await this.deal(q, 1, '赔礼'); }
    if (n === 7) { await this.event('porridge', who, '拗九粥', '推一位长辈，每人孝敬 30，街坊再添 100'); const l = P4.map((q) => ({ k: q.name, t: '', s: q.role, v: q === p ? 60 : 0, tile: -1, q })), pick = l.filter((x) => x.q === p || x.q !== P4[(p.i + 1) % 4]).slice(0, 3), i = await this.choose(p, '推谁当长辈？', pick), q = pick[i].q; P4.forEach((x) => { if (x !== q) this.gain(x, -30); }); this.gain(q, 190, q.name + '当了长辈，得 190'); await E.wait(1300); this.sync({ toast: '' }); }
  }
  lots(p) { return Object.keys(this.G).filter((g) => g !== this.para && this.street(g).some((c) => c.own === p.i)).map((g) => { const l = this.street(g).filter((c) => c.own === p.i), r = l.reduce((a, c) => a + this.rentAt(c, c.lv), 0); return { g, k: this.G[g][0], pin: '灯', t: '租金翻倍', s: '你有 ' + l.length + ' 间', v: r, tile: l[0].i, tone: 'good' }; }).sort((a, b) => b.v - a.v).slice(0, 3); }
  // ---- 手牌 ----
  // 被牌指定的人：先看油纸伞，再看撑伞姑娘的本领
  async shielded(q) { const i = q.hand.indexOf('umbrella'); if (i < 0 && !(q.role === '撑伞姑娘' && q.guard)) return false; if (i >= 0) q.hand.splice(i, 1); else q.guard = false; q.say = '撑伞！'; this.E.burst(this.E.P(q.x, q.y, 1), 20, ['#fff', '#ff8a72', q.bg]); await this.say(q.name + '撑开伞，挡掉了', 1200); q.say = ''; return true; }
  // 这张牌现在用出去有没有效果
  ready(p, id) { return { nail: this.count(p) > 0, work: this.C.some((c) => c.type === 'land' && c.own === p.i && c.lv < 3), lamp: this.lots(p).length > 0, stall: this.C.some((c) => c.type === 'land' && c.own === p.i), fire: !this.fire, fix: this.C.some((c) => c.type === 'land' && c.own >= 0 && c.own !== p.i && this.rentAt(c, c.lv) > 0), sweet: this.C.some((c) => c.type === 'land' && c.own === p.i && !c.sweet), tow: this.P4.some((q) => q !== p && this.mode(q) !== 'foot'), mom: this.P4.some((q) => q !== p && this.count(q) > 1), storm: this.tall(p.i).length > 0 }[id] !== false; }
  foes(p) { return this.P4.filter((q) => q !== p).map((q) => ({ q, k: q.name, pin: q.ch, t: '', s: '身家 ' + this.worth(q).toLocaleString('en-US'), v: this.worth(q) / 60, tile: q.pos })); }
  // 用一张牌。返回 false 表示取消，牌留着
  async cast(p, id) {
    const E = this.E, P = (q) => E.P(q.x, q.y, 0.9), K = this.kit()[id], mine = p.i === 0 && !this.auto; const target = async (t) => { const l = this.foes(p), i = await this.choose(p, t, l, '收回'); return i < 0 ? null : l[i].q; }; if (!mine) await this.reveal(id, { by: p.name + '打出' }, 1600); if (id === 'lamp') this.push('lamp', 0.06);
    if (id === 'work') { const l = this.C.filter((c) => c.type === 'land' && c.own === p.i && c.lv < 3).map((c) => ({ c, k: c.name, pin: '+', t: '免费一层', s: '租金涨到 ' + this.fare(c, c.lv + 1), v: this.fare(c, c.lv + 1), tile: c.i, tone: 'good' })).sort((a, b) => b.v - a.v).slice(0, 3), i = await this.choose(p, '给哪间加盖？', l, '收回'); if (i < 0) return false; await this.build(p, l[i].c, 0); }
    if (id === 'lamp') { const l = this.lots(p), i = await this.choose(p, '花灯队去哪条街？', l, '收回'); if (i < 0) return false; await this.parade(l[i].g); }
    if (id === 'swap') { const q = await target('和谁换位置？'); if (!q) return false; if (!(await this.shielded(q))) { const a = [p.x, p.y, p.pos], b = [q.x, q.y, q.pos]; await E.tween(900, (k) => { p.x = a[0] + (b[0] - a[0]) * k; p.y = a[1] + (b[1] - a[1]) * k; q.x = b[0] + (a[0] - b[0]) * k; q.y = b[1] + (a[1] - b[1]) * k; p.z = q.z = Math.sin(k * Math.PI) * 1.2; E.look(p.x, p.y, 0.4); }); p.pos = b[2]; q.pos = a[2]; p.z = q.z = 0; } }
    if (id === 'stall') { const l = this.C.filter((c) => c.type === 'land' && c.own === p.i).map((c) => ({ c, q: this.P4.filter((q) => q !== p).map((q) => [this.far[q.pos][c.i], q]).filter((q) => q[0] > 0).sort((a, b) => a[0] - b[0])[0] })).filter((x) => x.q).map(({ c, q }) => ({ c, k: c.name, pin: '摊', t: '收租 ' + this.fare(c, c.lv), s: q[1].name + '离这 ' + q[0] + ' 格', v: this.fare(c, c.lv) * (q[0] < 9 ? 1 : 0.4), tile: c.i, tone: 'good' })).sort((a, b) => b.v - a.v).slice(0, 3), i = await this.choose(p, '鱼丸摊摆哪？', l, '收回'); if (i < 0) return false; this.stalls[p.i] = l[i].c.i; E.burst(E.P(l[i].c.x, l[i].c.y, 0.6), 18, ['#fff', '#3f8f4a', '#ffcf3f'], 0.7); await E.wait(500); }
    if (id === 'fire') { const q = await target('串炮挂给谁？'); if (!q) return false; if (!(await this.shielded(q))) { this.fire = { who: q.i, n: 15 }; E.burst(P(q), 24, ['#e2382d', '#ffcf3f']); q.say = '谁点的！'; await E.wait(900); q.say = ''; } }
    if (id === 'fix') { const l = Object.keys(this.G).map((g) => { const z = this.street(g).filter((c) => c.own >= 0 && c.own !== p.i), r = z.reduce((a, c) => a + this.rentAt(c, c.lv), 0); return { g, k: this.G[g][0], pin: '修', t: '停收 ' + r, s: '到你下回合', v: r, tile: this.street(g)[0].i }; }).filter((q) => q.v > 0).sort((a, b) => b.v - a.v).slice(0, 3), i = await this.choose(p, '翻修哪条街？', l, '收回'); if (i < 0) return false; this.shut[p.i] = l[i].g; await this.say(this.G[l[i].g][0] + '开始翻修，不收租', 1100); }
    if (id === 'pool') { const r = [...this.P4].sort((a, b) => this.worth(b) - this.worth(a))[0]; let n = 0; this.P4.forEach((q) => { if (q === p) return; const v = q === r ? 120 : 40; n += v; this.gain(q, -v); }); this.gain(p, n); await E.wait(900); await this.settle(); }
    if (id === 'mom') { const l = this.foes(p).filter((x) => this.count(x.q) > 1), i = await this.choose(p, '喊谁回家吃饭？', l, '收回'); if (i < 0) return false; const q = l[i].q; if (!(await this.shielded(q))) { q.small = true; q.say = '来了来了'; await E.wait(900); q.say = ''; } }
    if (id === 'sweet') { const l = this.C.filter((c) => c.type === 'land' && c.own === p.i && !c.sweet).map((c) => ({ c, k: c.name, pin: '香', t: '租 ' + this.fare(c, c.lv) * 2, s: '到你下回合', v: this.fare(c, c.lv), tile: c.i, tone: 'good' })).sort((a, b) => b.v - a.v).slice(0, 3), i = await this.choose(p, '哪间铺飘香？', l, '收回'); if (i < 0) return false; l[i].c.sweet = p.i + 1; E.burst(E.P(l[i].c.plot[0], l[i].c.plot[1], 0.9), 26, ['#fff', '#d5f1dc', '#ffe08a'], 0.8); await E.wait(500); }
    if (id === 'storm') { const l = this.tall(p.i).slice(0, 3).map((c) => ({ c, k: c.name, pin: '吹', t: this.P4[c.own].name + '的', s: '掉一层', v: this.value(c), tile: c.i })), i = await this.choose(p, '台风吹谁家？', l, '收回'); if (i < 0) return false; if (!(await this.shielded(this.P4[l[i].c.own]))) await this.rainOn(l[i].c); }
    if (id === 'nail') { const l = [2, 3, 4, 5, 6, 7, 8].map((k) => this.trace(p, k, 0).i).filter((i, n, z) => z.indexOf(i) === n && this.nails[i] === undefined).map((i) => ({ i, c: this.C[i], hit: this.P4.filter((q) => q !== p && this.mode(q) !== 'foot' && this.far[q.pos][i] > 0 && this.far[q.pos][i] < 13) })).sort((a, b) => b.hit.length - a.hit.length || a.i - b.i).slice(0, 3).map((x) => ({ i: x.i, k: x.c.name, pin: '钉', t: '', s: x.hit.length ? x.hit.map((q) => q.name).join('、') + '快到了' : '前面 ' + this.far[p.pos][x.i] + ' 格', v: 20 + x.hit.length * 20, tile: x.i })), i = await this.choose(p, '钉子撒在哪？', l, '收回'); if (i < 0) return false; this.nails[l[i].i] = p.i; await E.wait(400); }
    if (id === 'tow') { const l = this.foes(p).filter((x) => this.mode(x.q) !== 'foot').map((x) => ({ ...x, s: '开着' + this.rides()[x.q.ride].name, v: { bike: 20, scooter: 40, car: 60 }[x.q.ride] })), i = await this.choose(p, '拖走谁的车？', l, '收回'); if (i < 0) return false; const q = l[i].q; if (!(await this.shielded(q))) { this.near(q); await E.wait(500); await this.wreck(q, q.name + '的车被拖走了'); } }
    this.tick(p, 'cards'); this.sync({ toast: '' }); return true;
  }
  // 电脑玩家：六成机会用一张牌
  async think(p) { const l = p.hand.filter((id) => this.kit()[id].now && this.ready(p, id)); if (!l.length || Math.random() > 0.6) return 0; const id = l[Math.floor(Math.random() * l.length)], drop = () => p.hand.splice(p.hand.indexOf(id), 1); if (id === 'walk') { drop(); this.tick(p, 'cards'); await this.reveal('walk', { by: p.name + '打出' }, 1000); return [1, 2, 3, 4, 5, 6].map((n) => [this.peek(p, n).v, n]).sort((a, b) => b[0] - a[0])[0][1]; } if (await this.cast(p, id)) drop(); this.sync(); return 0; }
  async use(L) {
    if (this.state.phase !== 'roll' || this.used === this.turnNo) return; const p = this.P4[0]; if (L.id === 'walk') { this.using = L.n; this.pre = -1; this.pins = [1, 2, 3, 4, 5, 6].map((n) => { const q = this.peek(p, n); return { i: n - 1, tile: q.tile, k: n, t: q.t, tone: q.tone, name: q.name }; }); this.frame4(this.pins.map((q) => this.C[q.tile]), p); this.setState({ phase: 'pick', look: null }); return; }
    const back = this.reply; this.reply = null; this.setState({ look: null, phase: 'busy' }); const ok = await this.cast(p, L.id); if (ok) { p.hand.splice(p.hand.indexOf(L.id), 1); this.used = this.turnNo; } this.reply = back; this.near(p); this.sync({ phase: 'roll', toast: '' });
  }
  // ---- 全员小戏：龙舟赛 ----
  async dragon() {
    const E = this.E, speed = E.rate; E.rate = 1; const R = (this.race = { pos: [0, 0, 0, 0], see: [0, 0, 0, 0], beat: [0, 0, 0, 0], end: [], cd: '', in: 0 }), sp = [0, 1, 2, 3].map(() => 0.0112 + Math.random() * 0.0036); await this.event('dragon', '全员小戏', '龙舟过江', this.auto ? '拿起手机一起划' : '狂点“划”，先到先赢'); E.tween(400, (k) => { R.in = k; }); this.sync({ phase: this.auto ? 'busy' : 'race', hud: false, book: null }); for (const t of ['3', '2', '1', '划！']) { R.cd = t; await E.wait(520); } R.cd = ''; R.go = true;
    for (let i = 0; i < 130 && R.end.length < 4 && !E.dead; i++) { await E.wait(100); [0, 1, 2, 3].forEach((k) => { if (R.end.includes(k)) return; if (k || this.auto) { R.pos[k] += sp[k] * (0.6 + Math.random() * 0.8); if (i % 3 === k % 3) R.beat[k] = E.t; } if (R.pos[k] >= 1) { R.pos[k] = 1; R.end.push(k); } }); }
    R.go = false; E.rate = speed; [0, 1, 2, 3].filter((k) => !R.end.includes(k)).sort((a, b) => R.pos[b] - R.pos[a]).forEach((k) => R.end.push(k)); this.sync({ phase: 'busy' }); E.burst([E.W * 0.5, E.H * 0.35], 60, ['#f7c842', '#fff', this.P4[R.end[0]].bg], 1.4); R.cd = this.P4[R.end[0]].name + '赢了'; await E.wait(1500); await E.tween(350, (k) => { R.in = 1 - k; }); this.race = null; this.sync({ hud: true }); [150, 80, 40, 0].forEach((n, i) => { if (n) this.gain(this.P4[R.end[i]], n); }); await this.deal(this.P4[R.end[3]], 1, '最后一名安慰奖');
  }
  row() { const R = this.race; if (!R || !R.go || R.end.includes(0)) return; R.pos[0] = Math.min(1, R.pos[0] + 0.026); R.beat[0] = this.E.t; }
  renderVals() {
    const s = this.state, ph = s.phase, E = this.E, L = s.look, canBook = ph !== 'race' && ph !== 'over' && ph !== 'catch' && ph !== 'shop', openBook = !!s.book && canBook;
    return {
      hold: this.hold, people: s.people, cards: s.cards, show: s.show || { art: [] }, showCard: !!s.show, hud: s.hud, sheet: s.sheet || { rows: [] }, toast: s.toast, title: s.title, opts: s.opts, skip: s.skip, drain: s.ms + 'ms', bid: s.bid || { bars: [] }, book: openBook ? this.ledger() : { streets: [], folk: [], tea: [] }, over: s.over || { list: [] }, look: L || { art: [] }, deedAt: (el) => { this.deedCv = el; if (el) this.drawDeed(); }, fast: E && E.rate === 2 ? '1×' : '2×',
      canRoll: ph === 'roll' && !L, showHand: ph === 'roll' && !L, showLook: ph === 'roll' && !!L, showSheet: !!s.sheet, showToast: !!s.toast && ph !== 'choose' && ph !== 'bid', picking: ph === 'pick', choosing: ph === 'choose', timed: s.ms > 0, canSkip: !!s.skip, canMore: !!s.more, solo: s.solo || '', more: s.more, next3: () => this.answer(-2), wealth: () => { if (this.auto || this.rich) return; this.rich = true; this.sync(); E.wait(2600 * (E.rate || 1)).then(() => { this.rich = false; this.sync(); }); }, hurry: () => { this.fastCard = true; }, toastAt: ph === 'roll' && !L && !this.auto ? 'up' : 'low', showBid: ph === 'bid' && !!s.bid, racing: ph === 'race', showBook: openBook && s.tab !== 'tea', showTea: openBook && s.tab === 'tea', tabA: () => this.setState({ tab: 'street' }), tabB: () => this.setState({ tab: 'tea' }), shelf: s.shelf || { goods: [] }, showShelf: ph === 'shop' && !!s.shelf, leave: () => this.answer(true), quest: s.quest || {}, showQuest: !!s.quest && s.hud, showOver: !!s.over, canAgain: ph === 'over',
      canUse: !!(L && L.can && L.ok && this.used !== this.turnNo), cannot: !!L && !(L.can && L.ok && this.used !== this.turnNo), why: !L ? '' : L.id === 'umbrella' || L.id === 'insure' ? '会自动生效，不用点' : !L.can ? '付租时会问你用不用' : this.used === this.turnNo ? '每回合只能用一张' : L.id === 'fire' ? '街上已经有一挂了' : '现在没有能用的地方',
      roll: () => { this.setState({ sheet: null }); this.answer({}); }, yes: () => this.answer({ ok: true }), no: () => this.answer({ ok: false }), shut: () => { this.hot = -1; this.setState({ phase: 'roll', sheet: null }); }, pass: () => this.answer(-1), again: () => this.answer(true), row: () => this.row(),
      use: () => this.use(L), unlook: () => this.setState({ look: null }), bidA: () => this.offer && this.offer(20), bidB: () => this.offer && this.offer(60), openBook: () => { if (s.book || canBook) this.setState({ book: s.book ? null : true }); }, rate: () => { E.rate = E.rate === 2 ? 1 : 2; this.setState({}); },
      dots: [1, 2, 3, 4, 5, 6].map((n) => { const k = this.P4 ? this.peek(this.P4[0], n) : {}; return { n, s: (k.s || '').replace(/炮甩给.+/, '甩炮'), t: k.t, ink: k.tone === 'bad' ? '#c5302a' : k.tone === 'good' ? '#17784a' : '#3b1705', go: () => { this.P4[0].hand.splice(this.using, 1); this.tick(this.P4[0], 'cards'); this.used = this.turnNo; this.pins = []; this.answer({ pick: n }); } }; }), back: () => { this.pins = []; this.near(this.P4[0]); this.setState({ phase: 'roll' }); }
    };
  }
