  constructor(props) {
    super(props);
    this.state = { phase: 'busy', people: [], cards: [], sheet: null, toast: '', title: '', opts: [], skip: '', ms: 0, look: null, book: null, bid: null, over: null, show: null, hud: true, tab: 'street', shelf: null, quest: null };
    this.hold = (el) => { if (el && !this.E) this.boot(el); };
  }
  componentWillUnmount() { if (this.E) this.E.stop(); }
  // 出声的地方都叫它。画板里没有声音，网页版换成真的
  boot(el) {
    const MODE = '@@MODE@@', E = (this.E = this.iso(el)); this.auto = MODE === 'tv'; this.me = this.auto ? -1 : 0; this.turnNo = 0;
    // 高机位跟着当前角色走，缩放固定。小地图在角落看全局
    const V = { land: { s: 43, at: [422, 214], map: [642, 10, 190, 150], safe: [150, 62, 476, 196] }, port: { s: 40, at: [195, 372], map: [226, 10, 154, 130], safe: [44, 240, 302, 330] }, tv: { s: 62, at: [640, 372], map: [1010, 22, 246, 196], safe: [430, 130, 520, 480] } }[MODE];
    E.sharp = 4; E.view(40, 45); E.face = false; E.follow(V.s, V.at[0], V.at[1]); this.zoom = this.ZOOM = V.s; this.mapAt = V.map; this.safe = V.safe;
    this.chart((/[?&]map=(\w+)/.exec(location.search) || [])[1]); if (!this.auto) this.span(1);
    this.open(1); E.draw = () => { this.painting = true; try { this.paintCity(); } finally { this.painting = false; } }; E.start(); this.touch(el); this.noise();
    const query = new URLSearchParams(location.search);
    const demo = !this.auto && this.M.id === 'fuzhou' && this.asked() && !query.has('room');
    if (demo && query.get('practice') === 'stall') this.practiceStall();
    else if (demo && query.get('practice') === 'sale') this.practiceSale();
    else if (this.snd && query.has('sounds')) this.audition();
    else if (demo && query.get('cards') === '1') {
      this.deckIntro=true;
      this.setState({guide:'stall'});
    } else if (window.tycoonGate && !this.auto && !this.asked()) {
      window.tycoonGate(this).then(w => { if (w) this.join(w); this.run(); });
    } else this.run();
  }
  // 换地图。西藏那份叠在福州上面（tibet/ 里的 Tibet 类），没重写的画法和规则都照旧
  // 名字、一句话、一天打几轮
  maps() { return { fuzhou: ['福州', '一个大圈', 10], tibet: ['西藏', '大一倍，四条环线', 12] }; }
  mapPic(id) { return this.auto || this.city3d ? '' : (id === 'tibet' ? Tibet : Component).prototype.icon.call(this, id === 'tibet' ? 'potala' : 'street'); }
  chart(id) {
    id = this.maps()[id] ? id : 'fuzhou'; if (this.M && this.M.id === id) return; Object.setPrototypeOf(this, (id === 'tibet' ? Tibet : Component).prototype);
    // 上一张图攒下的小图和算好的位置都不能接着用
    ['snaps', 'perches', 'spots', 'pools', 'course', 'side', 'warmed', 'hinted', 'ART', 'icons'].forEach((k) => { this[k] = undefined; }); this.lamps = []; if (this.E.wash) this.E.wash(); const days = this.DAYS; this.tables(); if (days) this.span(days);
  }
  // 街道和规矩这些不变的表
  tables() {
    this.G = { A: ['三坊', 'card', '状元楼'], B: ['北巷', 'cheap', '千伞廊'], C: ['南巷', 'toll', '漆光阁'], D: ['南街', 'safe', '鼓楼'], E: ['双杭', 'cheap', '望潮楼'], F: ['台江', 'card', '灯山'], G: ['船政', 'safe', '罗星塔'], H: ['马江', 'toll', '观海亭'], I: ['仓前', 'cheap', '钟楼'], J: ['烟台山', 'card', '梅花坞'], K: ['金山', 'safe', '荔香阁'], L: ['中洲岛', 'toll', '不夜城'] }; this.SPAN = 10; this.span(3);
    this.PERK = { card: '每轮多拿一张牌', cheap: '加盖打七折', toll: '收租再多五成', safe: '台风吹不动' };
    this.ACT = [{ n: '第一天', m: 1, t: '1' }, { n: '第二天', m: 1.3, t: '1.3' }, { n: '第三天', m: 1.6, t: '1.6' }];
    this.RULES = [['half', '强买八折', '想抢铺的趁现在'], ['street', '整街三倍', '集齐一条街，租金变三倍'], ['lamp', '花灯快走', '花灯队每轮走两条街'], ['boom', '串炮翻倍', '炸到的人请客翻倍'], ['go', '起点双份', '路过起点领双份']];
    // 每张图自己的东西都在这两张表里：M 是路口、小地图、起始位置，W 是说法。规则共用一份，换图只换表和画法
    this.LV = ['空地', '平房', '木楼', '洋楼', '地标'];
    this.M = { id: 'fuzhou', end: [18, 12], chart: { w: 17.4, h: 11.4, x: 8, y: 5, line: 1.9, water: [[-3, 5.5], [0, 5.5], [5, 5.1], [8, 5], [11, 5.1], [16, 5.5], [20, 5.6]] }, npc: [20, 33, 56, 64], loot: 9, para: 'D', tour: 'ABCDLEFGHIJK', cash: 150, river: (c) => c.i === 65, games: ['lanterns', 'dragon', 'fishball', 'jasmine', 'lightup'], forks: { 16: { ask: '到桥头了：绕大圈，还是抄近路？', or: '，或过江', ways: [['走台江', 'junk'], ['过江心', 'bridge']] } } };
    this.W = {
      show: '花灯队', extra: ['花灯加场', '再来一支花灯队，由', '第二支花灯队去哪条街？'], where: '花灯队去哪条街？', mark: '灯', lamps: 'lamps', dark: ['天黑了，华灯初上', '天亮了，开门做生意'], news: '街闻', whole: '整条街的红利', tea: '茶亭', forkStop: '歇在桥头', forkPic: 'bridge', riverPic: 'bridge', shut: '石板路在翻修，不收租', fix: ['翻修哪条街？', '开始翻修，不收租'],
      storm: ['台风要来了', '台风要来了，你怎么办？', '台风真的来了', '台风拐弯了，虚惊一场', '台风吹谁家？'], goods: [['漆器', 'lacquer'], ['纸伞', 'parasol'], ['茉莉花茶', 'tea']], blackout: '全街熄灯', feast: ['太平燕开席', '多吃一碗'], elder: ['拗九粥', '推一位长辈，每人孝敬 30，街坊再添 100', '推谁当长辈？'], check: '街上设卡', spa: '泡汤',
      race: ['龙舟过江', '狂点“划”，先到先赢', '狂点“划”，用时最短的赢', '划', '等大家划完'], count: ['数灯笼', '看仔细，一共飘过几盏', '刚才一共几盏灯笼？', ' 盏'], scoop: ['捞鱼丸', '浮上来就点，九秒里捞得多的赢', '捞得最多', '等大家捞完', ' 个']
    };
  }
  // 打几天，一天十轮
  // 开局谁都没有铺，全靠自己走到了买
  // RENT 是一层到四层的租金，STEP 是加盖第二、三、四层的造价，都按地价的倍数：越盖越狠，也越盖越贵；天数越少碰上得越少，所以收得越重。只有两个人时再多三成
  // BET 是最后三轮每轮能押多少，按全桌平均身家算
  // CAP 是一次租金最多收走身家的几成，再低就没人会破产；AID 是破产后重新开始的本钱；EDGE 是每晚走一位开局多带的钱，好铺先走的人先买，不补的话先手赢面是末手的三倍
  span(days) { this.DAYS = days; this.ROUNDS = this.SPAN * days; this.RENT = [[0.1, 0.8, 1.8, 3.2, 4.8], [0.1, 0.65, 1.5, 2.8, 4.2], [0.1, 0.5, 1.2, 2.2, 3.4]][days - 1]; this.STEP = [0.5, 0.8, 1.2]; this.EDGE = 200; this.AID = 500; this.CAP = 0.65; this.BET = [0.1, 0.15, 0.2]; }
  // 摆开一局。常规开局：四家都从南门兜出发，钱一样多，手里没有铺。day 大于 1 时摆一个半局盘面，只给截图用
  open(day) {
    const E = this.E; if (E.wash) E.wash(); this.C = this.city(); this.lamps = []; this.S0 = this.scenery(E); this.items = {}; this.veil = 0; this.pops = []; this.rain = 0; this.dice = null; this.hot = -1; this.pins = []; this.round = day; this.act = 0; this.rule = ''; this.fire = null; this.nails = {}; this.blocks = {}; this.used = this.grown = -1;
    this.backRoad = this.C.map(() => []);
    for (const c of this.C) for (const i of c.next) this.backRoad[i].push(c.i);
    this.sky = null; this.pot = null; this.owed3 = []; this.lineup = null; this.toy = this.fame = null; this.day = { id: 'fine', n: '晴' }; this.mkt = {}; Object.keys(this.board()).forEach((k) => { this.mkt[k] = { p: 100, h: [100], push: 0 }; }); for (let i = 1; i < day * 3; i++) this.tradeDay(); this.npc = Object.keys(this.pals()).map((kind, i) => { const c = this.C[this.M.npc[i]]; return { kind, i: 4 + i, pos: c.i, x: c.x, y: c.y, dir: 0, step: 0, going: 0, mv: 0, host: -1, left: 0, rest: 0 }; }); this.stalls = {}; this.shut = {}; this.race = null; this.para = this.M.para; this.para2 = ''; this.pr = this.march(this.mid(this.para), this.mid(this.para)); E.night = 0.04;
    const rich = day > 1; this.drill=false; this.fresh = !rich; this.first = 0; const R = this.roster(), party = this.party || (this.party = this.gather()); if (!rich) this.first = Math.floor(this.rnd() * party.length);
    // 最多四个座位：开局的钱、位置、同格时站哪、手牌、车；坐谁看 party
    const seats = [[1380, 10, [0.16, 0.14], ['walk', 'fire', 'tow', 'calm'], 'foot'], [1120, 7, [-0.18, 0.16], ['umbrella', 'stall'], 'bike'], [860, 41, [0.18, -0.16], ['mom', 'nail'], 'scooter'], [1650, 15, [-0.16, -0.16], ['storm', 'half'], 'car']];
    this.big = null;
    this.P4 = party.map((id, i) => { const [money, at, off, hand, ride] = seats[i], pos = rich ? at : 0, me = i === this.me; return { i, cast: id, ...R[id], ch: me ? '你' : R[id].ch, name: me ? '你' : this.wire ? this.wire.seats[i].name : R[id].name, money: rich ? money : 1500, pos, x: this.C[pos].x, y: this.C[pos].y, z: 0, sq: 0, off, hand: rich ? hand : [], protection: 0, reverse: false, sail: false, ride: rich ? ride : 'foot', flat: 0, cap: 4, safe: 0, tank: false, stk: { tea: 0, boat: 0, lamp: 0, ride: 0 }, quest: null, did: 0, dir: 0, step: 0, going: 0, mv: 0, mood: '', on: false, say: '', free: false, small: false, guard: true, held: '', hit: -9, nudge: 0, got: 0, paid: 0, took: 0, miles: 0, bag: '', bagN: undefined }; });
    if (!rich) this.dealOpening();
    if (party.length < 3) this.P4.forEach((p) => { p.hand = p.hand.filter((id) => id !== 'half'); }); (rich ? [[17, 0, 2], [1, 0, 1], [21, 0, 1], [36, 0, 2], [5, 1, 3], [6, 1, 2], [33, 1, 2], [51, 1, 1], [40, 2, 2], [43, 2, 1], [11, 2, 1], [65, 2, 1], [26, 3, 3], [28, 3, 1], [56, 3, 2], [3, 3, 1]] : []).forEach(([i, o, l]) => { if (this.C[i].type !== 'land') return; this.C[i].own = o; this.C[i].lv = l || 1; }); this.strew(); this.P4.forEach((p) => { const a = this.C[p.pos], b = this.C[a.next[0]]; p.dir = Math.atan2(b.y - a.y, b.x - a.x); this.errand(p); }); if (rich) this.P4[0].quest = { id: 'ride', n: 0 }; const me = this.self(); E.look(me.x, me.y); E.cut();
    if (this.beginAudit) this.startJournal(); this.sync({ over: null }); if (!this.auto && !this.city3d) this.party.forEach((id) => this.inked(id).then(() => this.sync()));
  }
  mid(g) { const l = this.street(g); return l[1].i; }
  // 花灯队从 a 走到 b：前后各多留两格，好让五盏灯排开
  march(a, b) { const way = this.road(a, b), side = (n, not) => [...this.C[n].next, ...this.C.filter((c) => c.next.includes(n)).map((c) => c.i)].find((m) => m !== not), h1 = side(a, way[1]), h2 = side(h1, a), t1 = side(b, way.length > 1 ? way[way.length - 2] : h1), t2 = side(t1, b), l = [h2, h1, ...way, t1, t2]; return { pts: l.map((i) => [this.C[i].x, this.C[i].y]), at: 2, end: 2 + this.road(a, b).length - 1 }; }
  // 每轮往空路上撒几样能捡的
  strew() { const free = this.C.filter((c) => !this.items[c.i] && c.type !== 'go' && !this.P4.some((p) => p.pos === c.i)); while (Object.keys(this.items).length < this.M.loot && free.length) { const c = free.splice(Math.floor(this.rnd() * free.length), 1)[0], q = this.rnd(); this.items[c.i] = q < 0.66 ? 'coin' : 'card'; } }
  // 以画面上一点为中心缩放。玩家定的大小一直留着，镜头跟人时也用它
  scale(at, k, to = at) {
    const E = this.E, c = E.cam, F = E.fix, s = Math.max(this.ZOOM * 0.55, Math.min(this.ZOOM * 2.2, c.s * k)), q = E.flat(c.x, c.y), w = E.back(q[0] + (at[0] - F.bx) / c.s - (to[0] - F.bx) / s, q[1] + (at[1] - F.by) / c.s - (to[1] - F.by) / s);
    c.x = E.aim.x = Math.max(-2, Math.min(this.M.end[0], w[0])); c.y = E.aim.y = Math.max(-2, Math.min(this.M.end[1], w[1])); c.s = E.aim.s = s; c.vx = c.vy = c.vs = 0; E.settle(); const ph = this.state.phase; if (ph !== 'choose' && ph !== 'pick') this.zoom = s;
  }
  // 放大停手后，房子和树按新的大小重画一遍，不糊
  crisp() { const E = this.E, b = Math.max(this.ZOOM, this.zoom); if (Math.abs(b / E.base - 1) > 0.015) { E.base = b; E.wash(); } this.setState({}); }
  magnify() { const E = this.E, on = this.zoom > this.ZOOM * 1.08 || this.zoom < this.ZOOM * 0.92; this.zoom = this.ZOOM * (on ? 1 : 1.6); this.near(this.P4.find((q) => q.on) || this.self()); this.crisp(); }
  // 放大以后人比上半截画面还高，就让他站低一点，头不顶到名单后面
  near(p) { const E = this.E, s = (E.aim.s = this.zoom), low = this.auto || this.city3d ? 0 : Math.max(0, 2.65 - (E.fix.by - 56) / s); if (!low) { E.look(p.x, p.y + 0.2, 0.5); return; } const q = E.flat(p.x, p.y + 0.2), w = E.back(q[0], q[1] - low); E.look(w[0], w[1], 0.5); }
  // 选东西时取景：把能选的格子（和自己）装进没被面板挡住的那块画面，离得远就拉高一点
  frame4(list, p) {
    const E = this.E, T = E.H > E.W, six = list.length > 5 && !this.auto && !this.city3d, [sx, sy, sw, sh] = six && T ? [this.safe[0], this.safe[1], this.safe[2], this.safe[3] - 75] : this.safe, z0 = this.auto || this.city3d ? this.zoom : this.ZOOM, q = [...list, ...(p ? [p] : [])].map((c) => E.flat(c.x, c.y)), us = q.map((a) => a[0]), vs = q.map((a) => a[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs) - (this.auto || this.city3d || E.H >= 380 ? 1.15 : list.some((c) => this.P4.some((o) => o.pos === c.i)) ? 2.1 : 0.3), v1 = Math.max(...vs), s = Math.max(z0 * (E.H > E.W || E.H < 380 ? 0.36 : 0.44), Math.min(z0, sw / Math.max(0.1, u1 - u0 + 0.6), sh / Math.max(0.1, v1 - v0 + 0.8))), F = E.fix, c = E.back((u0 + u1) / 2 - (sx + sw / 2 - F.bx) / s, (v0 + v1) / 2 - (sy + sh / 2 - F.by) / s); E.aim.s = s; E.look(c[0], c[1], 0.5);
  }
  touch(el) {
    const E = this.E; let d = null; const at = (e) => { const r = el.getBoundingClientRect(), k = el.clientWidth / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    const on = new Map(), two = () => { const [a, b] = [...on.values()]; return { m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])) }; }; let pin = null, rest = 0;
    // 两根手指捏合缩放，电脑上用滚轮。抬起时不算点击
    const lift = (e) => { on.delete(e.pointerId); if (!pin) return false; if (on.size < 2) { pin = null; d = on.size ? { id: [...on.keys()][0], p: [...on.values()][0], far: 99 } : null; this.crisp(); } return true; };
    if (!this.auto) el.addEventListener('wheel', (e) => { e.preventDefault(); if (this.pot || this.race || this.toy || this.state.cast) return; this.scale(at(e), Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))); clearTimeout(rest); rest = setTimeout(() => this.crisp(), 220); }, { passive: false });
    el.addEventListener('pointercancel', (e) => { if (!lift(e)) d = null; }); el.addEventListener('pointerdown', (e) => { if (this.pot) { const q = at(e); this.scoop(q[0], q[1]); return; } if (this.toy) { d = null; this.toyOn = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch (_) {} const q = at(e); if (this.toy.T.down) this.toy.T.down(this.toy, q[0], q[1]); return; } if (!this.auto) { if (e.isPrimary) on.clear(); on.set(e.pointerId, at(e)); if (on.size === 2) { pin = two(); d = null; try { el.setPointerCapture(e.pointerId); } catch (_) {} return; } if (on.size > 2) return; } if (d && !e.isPrimary) return; d = { id: e.pointerId, p: at(e), far: 0 }; try { el.setPointerCapture(e.pointerId); } catch (_) {} });
    el.addEventListener('pointermove', (e) => { if (this.toy) { const q = at(e); if (this.toy.T.move) this.toy.T.move(this.toy, q[0], q[1], this.toyOn === e.pointerId); return; } if (on.has(e.pointerId)) on.set(e.pointerId, at(e)); if (pin) { const q = two(); this.scale(pin.m, q.n / pin.n, q.m); pin = q; return; } if (!d || d.id !== e.pointerId) return; const p = at(e), a = E.unproject(d.p[0], d.p[1]), b = E.unproject(p[0], p[1]); d.far += Math.abs(p[0] - d.p[0]) + Math.abs(p[1] - d.p[1]); d.p = p; if (d.far > 8) { E.aim.x = Math.max(-2, Math.min(this.M.end[0], E.aim.x + a[0] - b[0])); E.aim.y = Math.max(-2, Math.min(this.M.end[1], E.aim.y + a[1] - b[1])); E.cam.x += a[0] - b[0]; E.cam.y += a[1] - b[1]; } });
    el.addEventListener('pointerup', (e) => {
      if (this.toy) { const q = at(e); if (this.toyOn === e.pointerId && this.toy.T.up) this.toy.T.up(this.toy, q[0], q[1]); this.toyOn = null; on.clear(); d = null; return; }
      if (lift(e)) return; if (d && d.id !== e.pointerId) return; const f = d; d = null; if (!f || f.far > 8) return; const ph = this.state.phase;
      const [mx, my, mw, mh] = this.mapAt; if (f.p[0] > mx && f.p[0] < mx + mw && f.p[1] > my && f.p[1] < my + mh) { if (ph === 'race' || ph === 'over') return; const cap = this.auto ? 60 : 43, T = this.M.chart, k = Math.min((mw - 14) / T.w, (mh - cap - 8) / T.h); E.look((f.p[0] - mx - mw / 2) / k + T.x, (f.p[1] - my - (mh - cap) / 2 - 3) / k + T.y, 0.5); return; }
      if (ph === 'choose' || ph === 'pick') { let best = -1, q = 40; this.pins.forEach((n) => { const c = this.C[n.tile], p = E.P(c.x, c.y, 0.3), l = Math.min(Math.hypot(p[0] - f.p[0], p[1] - f.p[1]), Math.hypot(p[0] - f.p[0], p[1] - Math.max(30, E.S * 0.95) - f.p[1])); if (l < q) { q = l; best = n.i; } }); if (best >= 0 && ph === 'pick') { this.renderVals().dots[best].go(); return; } if (best >= 0) { const n = this.pins.find((x) => x.i === best); if (n.pay && this.pre !== best) { this.pre = best; this.sync({ title: '再点一下就成交：' + n.name }); } else this.answer(best); } return; }
      if ((ph !== 'roll' && ph !== 'busy') || this.auto) return; const pal = this.npc.map((n) => { const o = n.off || [0, 0], b = E.P(n.x + o[0], n.y + o[1], 0.8); return { n, d: Math.abs(b[0] - f.p[0]) < Math.max(22, E.S * 0.42) && Math.abs(b[1] - f.p[1]) < Math.max(30, E.S * 0.95) ? Math.hypot(b[0] - f.p[0], (b[1] - f.p[1]) * 0.6) : 1e9 }; }).sort((a, b) => a.d - b.d)[0]; if (pal.d < 1e9) { this.fx('tap'); this.setState({ look: null, peep: { pal: pal.n.kind } }); return; }
      const w = E.unproject(f.p[0], f.p[1] + E.S * 0.2), high = this.C.filter((q) => q.lv > 0 && q.plot).sort((a, b) => E.depth(b.plot[0], b.plot[1]) - E.depth(a.plot[0], a.plot[1])).find((q) => { const b = E.P(q.plot[0], q.plot[1], 0); return Math.abs(b[0] - f.p[0]) < E.S * 0.5 && f.p[1] < b[1] + E.S * 0.3 && f.p[1] > b[1] - E.S * [0, 0.9, 1.4, 1.8, 2.3][q.lv]; }), c = high || this.C.find((q) => q.type === 'land' && ((Math.round(w[0]) === q.x && Math.round(w[1]) === q.y) || (Math.round(w[0]) === q.plot[0] && Math.round(w[1]) === q.plot[1])));
      const spot = c ? null : this.C.find((q) => q.type !== 'land' && q.type !== 'road' && ((Math.round(w[0]) === q.x && Math.round(w[1]) === q.y) || (q.site && (() => { const b = E.P(q.site[0], q.site[1], 0); return Math.abs(b[0] - f.p[0]) < E.S * 0.5 && f.p[1] < b[1] + E.S * 0.3 && f.p[1] > b[1] - E.S * 1.7; })()))); if (spot) { this.fx('tap'); this.setState({ look: null, peep: { spot: spot.i } }); return; } if (c) { this.fx('tap'); this.setState({ look: null, peep: { lot: c.i } }); } else if (ph === 'roll') { this.hot = -1; this.setState({ look: null }); }
    });
  }
  // ---- 算账 ----
  street(g) { return this.C.filter((q) => q.g === g); }
  full(c) { return c.own >= 0 && c.type === 'land' && this.street(c.g).every((q) => q.own === c.own); }
  has(p, perk) { return Object.keys(this.G).some((g) => this.G[g][1] === perk && this.street(g).every((q) => q.own === p.i)); }
  closed(g) { return Object.values(this.shut).includes(g); }
  stallAt(i, p) { return Object.keys(this.stalls).find((k) => +k !== p.i && this.stalls[k] === i); }
  rentAt(c, lv) { return this.closed(c.g) || this.away(c) ? 0 : this.fare(c, lv); }
  // 租金的行情：一天比一天高，收市大集（最后三轮）加五成
  finale() { return this.round > this.ROUNDS - 3; }
  heat() { return Math.round(this.ACT[this.act].m * (this.finale() ? 1.5 : 1)*100)/100; }
  // ---- 翻盘：第二天、第三天开头和街闻，首富请客给最后一名。钱一半是首富掏，一半街坊添，追得上又不太疼；同一个人五轮内只请一次 ----
  levied(kind) {
    const z = [...this.P4].sort((a, b) => this.worth(b) - this.worth(a)), a = z[0], b = z[z.length - 1], k = { day: [0, 0.06, 0.1], news: [0, 0.08, 0.12] }[kind][this.act], half = Math.min(Math.floor(Math.max(0, a.money) / 10) * 10, Math.round((this.worth(a) * k) / 20) * 10);
    return half < 30 || this.round - a.hit < 5 || this.worth(a) === this.worth(b) ? null : { a, b, n: half };
  }
  async levy(kind, who) {
    const L = this.levied(kind); if (!L) return false; const { a, b, n } = L; a.hit = this.round;
    await this.event('level', who || '树大招风', { day: '首富请客', news: '劫富济贫' }[kind], a.name + '掏 ' + n + '，街坊再添 ' + n + '，都给最后一名的' + b.name, 2300); await this.pay(a, b, n, b.name + '拿到 ' + n * 2 + '，一半是' + a.name + '掏的', 'level'); this.gain(b, n,'街坊补助'); return true;
  }
  // ---- 压轴一搏：最后三轮每轮开头，想搏的掷骰，一半赢一半赔，赢多少赔多少。不搏就没钱拿。注不超过手里的现钱，一轮比一轮大 ----
  stake(p) { const k = this.BET[Math.max(0, Math.min(2, this.round - this.ROUNDS + 2))], u = Math.max(60, Math.round((this.P4.reduce((a, q) => a + this.worth(q), 0) / this.P4.length) * k / 10) * 10); return Math.min(u, Math.max(0, Math.floor(p.money / 10) * 10)); }
  async wager() {
    const E = this.E, P4 = this.P4, z = [...P4].sort((a, b) => this.worth(b) - this.worth(a)), top = this.worth(z[0]), bet = P4.map((p) => this.stake(p)), who = P4.filter((p) => bet[p.i] >= 30), go = P4.map(() => false); if (!who.length) return;
    // 电脑：领先的守，落后的拼。真人没来得及选就算不搏
    const bold = (p) => { const r = z.indexOf(p); return this.human(p) ? 0 : r === 0 ? (top - this.worth(z[1]) < bet[p.i] ? 0.3 : 0.05) : top - this.worth(p) > bet[p.i] ? 0.8 : 0.45; };
    (await this.poll(who, 'pick', { ui: (q) => this.show('压轴一搏，' + this.behind(q), [{ k: '不搏', art: 'purse', t: '', s: '守住手里的钱', v: 0, tile: -1, tone: 'good' }, { k: '搏一把', art: 'dice', t: '押 ' + bet[q.i], s: '掷到 4、5、6 赢 ' + bet[q.i] + '，掷到 1、2、3 赔 ' + bet[q.i], v: 0, tile: -1 }]), ok: this.within(2), bot: (q) => (this.rnd() < bold(q) ? 1 : 0) })).forEach((v, k) => { go[who[k].i] = v === 1; });
    for(const p of who) if(!go[p.i]) this.notePlay(p,'压轴一搏 · 不参与');
    if (!go.some(Boolean)) { await this.say('这一轮没人搏', 900); return; } await E.wait(300);
    // 落后的先掷，你压轴
    for (const p of [...z].reverse().sort((a, b) => (this.wire ? 0 : (a.i === this.me) - (b.i === this.me)))) {
      if (!go[p.i]) continue; const v = 1 + Math.floor(this.rnd() * 6), ok = v > 3; this.near(p); this.sync({ toast: p.name + '搏一把，要 4 以上' }); this.dice = { k: 0, v: [v], a: 1 }; this.fx('dice'); await E.tween(900, (k) => { this.dice.k = k; }, 'lin'); await E.wait(260); this.dice = null;
      p.mood = ok ? 'happy' : 'sad'; this.speak(p, ok ? 'win' : 'lose', true, 0.1); if (ok) E.burst(E.P(p.x, p.y, 1), 30, ['#f7c842', '#fff', p.bg], 1); this.gain(p, ok ? bet[p.i] : -bet[p.i], '压轴一搏 · 掷出 '+v+' 点', null, p.name + (ok ? '搏中了，赢 ' : '没搏中，赔 ') + bet[p.i]); if (ok) this.mark(bet[p.i], p.name + '搏中 ' + bet[p.i].toLocaleString('en-US')); await E.wait(1000); p.say = p.mood = ''; this.sync({ toast: '' });
    }
  }
  mark(n, t) { if (this.round > this.SPAN && !(this.big && this.big.n >= n)) this.big = { n, t: '第 ' + Math.min(this.round, this.ROUNDS) + ' 轮，' + t }; }
  // 离第一差多少。第一名看领先多少
  behind(p) { const z = this.P4.map((q) => this.worth(q)).sort((a, b) => b - a), w = this.worth(p); return w >= z[0] ? '你领先 ' + (z[0] - z[1]).toLocaleString('en-US') : '你离第一差 ' + (z[0] - w).toLocaleString('en-US'); }
  // 主人在医院或警局：铺子歇业，不收租，也不收过路钱
  where(c) { return this.P4[c.own].held === 'jail' ? '还在警局' : '还在住院'; }
  away(c) { return c.own >= 0 && !!this.P4[c.own].held; }
  // 不管翻修没翻修，这个楼层本来该收多少
  fare(c, lv, plain) { return Math.round((c.price * this.RENT[lv] * (this.P4.length < 3 ? 1.3 : 1) * (this.full(c) ? (this.rule === 'street' ? 3 : 2) * (this.G[c.g][1] === 'toll' ? 1.5 : 1) : 1) * this.heat() * (!plain && (this.para === c.g || this.para2 === c.g) ? 2 : 1) * (!plain && c.sweet ? 2 : 1)) / 10) * 10; }
  rent(c, p, more, pal) { const r = Math.round((this.rentAt(c, c.lv) * (p && (pal === undefined ? this.pal(p) : pal) === 'debt' ? 1.5 : 1) * (c.own >= 0 ? this.humble(this.P4[c.own]) * (this.round <= 10 && this.P4[c.own].bag === 'rent' ? 1.5 : 1) : 1)) / 10) * 10; return p && r ? this.limitRent(p,r,more) : r; }
  // k 是再走几步到起点，福州用不上；西藏按走过的路算
  bonus(p, k) { return 200 * (this.rule === 'go' ? 2 : 1) + (p.role === '摆渡依伯' ? 50 : 0); }
  value(c) { return c.type === 'biz' ? (c.price + (c.lv - 1) * (c.price / 2)) : c.price * this.STEP.slice(0, Math.max(0, c.lv - 1)).reduce((a, k) => a + k, 1); }
  worth(p) { return p.money + this.stock(p) + this.trade2(p) + this.C.filter((c) => c.own === p.i).reduce((a, c) => a + this.value(c), 0) + Object.keys(this.G).filter((g) => this.street(g).every((q) => q.own === p.i)).length * 300; }
  cost(p, c) { return Math.round(c.price * (c.type === 'biz' ? 0.5 : this.STEP[c.lv - 1] || 1) * (this.pal(p) === 'mason' ? 0.5 : 1) * (this.day.id === 'build' ? 0.5 : 1) * (this.has(p, 'cheap') ? 0.7 : 1) * (this.has2(p, 'build') ? 0.5 : 1) * (p.role === '漆器匠人' ? 0.9 : 1) / 10) * 10; }
  // 掷骰前能给自己任意一间铺加盖一层，一回合一次
  canGrow(p, c) { return p.on && c.type === 'land' && this.canUp(p, c) && this.grown !== this.turnNo && p.money >= this.cost(p, c); }
  async grow(p, c) { this.grown = this.turnNo; await this.build(p, c, this.cost(p, c), '掷骰前加盖'); this.near(p); }
  // 电脑：留够付租的钱，把钱花在租金涨得最划算的那间
  async invest(p) { if (this.rnd() > 0.8) return; const up = (c) => (this.fare(c, c.lv + 1, true) - this.fare(c, c.lv, true)) / Math.max(10, this.cost(p, c)), l = this.C.filter((c) => c.own === p.i && this.canGrow(p, c) && p.money > this.cost(p, c) + 350).sort((a, b) => up(b) - up(a) || a.i - b.i); if (l[0]) await this.grow(p, l[0]); }
  canUp(p, c) { return c.own === p.i && (c.type === 'biz' ? c.lv < 2 : c.lv < (this.full(c) ? 4 : 3)); }
  last() { return [...this.P4].sort((a, b) => this.worth(a) - this.worth(b))[0]; }
  // ---- 界面 ----
  sync(o) {
    if (o && (o.phase==='sale'||o.phase==='choose'||o.phase==='shop'||o.phase==='over'||o.phase==='roll'||o.phase==='sheet')) o.guide=null;
    if (this.E.rush) { Object.assign(this.state, o || {}); return; }
    const top = Math.max(...this.P4.map((p) => this.worth(p)));
    this.setState({
      people: this.around().map((p) => ({ pic: this.face4(p), peek: () => { if (!this.auto) this.setState({ peep: { who: p.i } }); }, cls: (p.on ? 'on ' : '') + (p.i === this.me ? 'mine' : ''), bg: p.bg, soft: p.soft, ch: p.ch, name: p.name, money: p.money < 0 ? '欠 ' + (-p.money).toLocaleString('en-US') : p.money.toLocaleString('en-US'), small: !this.auto && !this.city3d && Math.abs(p.money) > 9999 ? '11.5px' : p.money < 0 && !this.auto && !this.city3d ? '12px' : '', tag: p.i === this.me ? (p.on ? '轮到你' : '你') : p.name + (p.on ? '走' : ''), debt: p.money < 0 ? 'debt' : '', coinPic: this.auto || p.money < 0 ? '' : this.gem('coin'), homePic: this.auto || this.finale() ? '' : this.gem('home'), shops: this.finale() && !this.auto ? (this.worth(p) === top ? '第一' : '差 ' + (top - this.worth(p)).toLocaleString('en-US')) : this.C.filter((c) => c.own === p.i).length + ' 间', box: p.on ? p.bg : 'rgba(250,244,229,.82)', ink: p.on ? '#fff' : '#3b2a1e', coin: p.on ? '#fff' : this.mix(p.bg, '#a99c84', 0.38), coinInk: p.on ? p.bg : '#fff', ...((yes) => ({ first: yes && !this.auto, crownTv: yes && this.auto }))(this.worth(p) === top && this.P4.filter((q) => this.worth(q) === top).length === 1), sum: '身家 ' + this.worth(p).toLocaleString('en-US'), pal: p.protection ? '免租 '+p.protection : p.sail ? '游船' : p.reverse ? '回渡' : p.held ? (p.held === 'jail' ? '关在警局' : '住院中') : this.pal(p) ? this.pals()[this.pal(p)].name + ' ' + this.npc.find((q) => q.host === p.i).left  : p.flat > 0 ? '走路 ' + p.flat : (this.wire && this.wire.status && this.wire.status[p.i]) || '', pink: p.held ? '#a3302a' : this.pal(p) ? (this.pals()[this.pal(p)].good ? '#87601a' : '#5b4a72') : '#6d6470', kit: this.rides()[p.ride].name + '，' + this.C.filter((c) => c.own === p.i).length + ' 间铺', go: this.mode(p) })),
      quest: this.me < 0 || !this.self().quest ? null : { pic: this.gem('quest'), w: Math.round((Math.min(this.self().quest.n, this.quests()[this.self().quest.id][1]) / this.quests()[this.self().quest.id][1]) * 100) + '%', t: this.quests()[this.self().quest.id][0], n: Math.min(this.self().quest.n, this.quests()[this.self().quest.id][1]) + '/' + this.quests()[this.self().quest.id][1] },
      cards: this.self().hand.map((id, n, all) => ({ ...this.face(id), compact: this.kit()[id].name.length>=5?'long-name':'', turn: 'rotate(' + (n - (all.length - 1) / 2) * 5 + 'deg)', drop: Math.abs(n - (all.length - 1) / 2) * 5 + 'px', see: () => this.setState({ look: { ...this.face(id), id, n, can: this.kit()[id].now, ok: this.ready(this.self(), id) }, phase: 'roll', sheet: null }) })),
      ...(o || {})
    });
  }
  // 能抽到的牌。只有两个人时，“算他的”拉不到第三个人，不发
  deck() { return Object.keys(this.kit()).filter((id) => id !== 'half' || this.P4.length > 2); }
  kit() {
    const K = {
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
      mom: { name: '喊你吃饭', desc: '他下回合掷几颗都只走小的那颗', now: true },
      sweet: { name: '茉莉飘香', desc: '自己一间铺租金翻倍，到你下回合', now: true },
      nail: { name: '撒钉子', desc: '扎在前面路上，骑车开车的压上就爆胎', now: true },
      tow: { name: '拖车', desc: '把一个人的车拖走两回合', now: true },
      insure: { name: '保险单', desc: '车坏了或受伤住院，自动赔一次', auto: true },
      storm: { name: '台风警报', desc: '吹掉别人一间铺的一层', now: true }
    };
    return this.M.id === 'fuzhou' ? this.localKit(K) : K;
  }
  // 一张牌的样子：四类四种油墨，走位青、整人朱、护身蓝、生财金，街闻是墨绿
  face(id, o) {
    const K = this.kit()[id] || {}, A = (this.ART = this.ART || this.cardArt()), kind = K.kind ?? { walk: 0, lamp: 0, swap: 0, umbrella: 1, calm: 1, half: 1, work: 2, pool: 2, sweet: 2, stall: 3, fire: 3, fix: 3, mom: 3, storm: 3, nail: 3, tow: 3, insure: 1, bike: 0, scooter: 0, car: 0 }[id], T = [['走位', '#1f6f78'], ['护身', '#33508a'], ['生财', '#87601a'], ['整人', '#a63822'], ['街闻', '#3f6b52']][kind == null ? 4 : kind];
    return { name: K.name, desc: K.desc, counter:K.counter, kind: kind == null ? '' : T[0], ink: T[1], art: (A[id] || (id === 'jasmine' && A.sweet) || A.seal).map((p) => ({ d: p[0], f: p[1], s: p[2], w: p[3], o: p[4], t: p[5] || 'translate(0 0)', c: p[6] ? 'round' : 'butt', r: p[7] ? 'evenodd' : 'nonzero' })), ...o };
  }
  // 亮一张牌给全桌看：翻出来，停一下，收走
  // 卡片停多久看字数，一个字约 0.13 秒；同一张看过了就短一些。点一下能跳过，刚翻出来那一下不算，免得掷骰时顺手点掉
  linger(id, o, ms) { const f = { ...(this.kit()[id] || {}), ...o }, n = [...[f.by, f.name, f.desc].join('')].length; return Math.max(ms || 1700, Math.min(7500, 1100 + 130 * n)); }
  brief(t, ms) { return Math.max(ms || 1100, Math.min(4000, 500 + 100 * [...String(t || '')].length)); }
  async reveal(id, o, ms) { const f = this.face(id, o), key = f.name + f.desc, knew = (this.knew = this.knew || {}), stay = Math.max(ms || 1700, this.linger(id, o, ms) * (knew[key] ? 0.6 : 1)); knew[key] = 1; this.fastCard = false; this.cardAt = performance.now(); this.fx('flip'); this.omen(id); this.sync({ show: f, toast: '' }); for (let t = 0; t < stay && !this.fastCard && !this.E.dead; t += 100) await this.E.wait(100); this.sync({ show: null }); await this.E.wait(120); }
  deed(c, mode) {
    const p = this.self(), own = c.own >= 0 ? this.P4[c.own] : null, names = this.LV, up = mode === 'up', next = mode === 'buy' ? 1 : up ? c.lv + 1 : c.lv, G = this.G[c.g];
    return {
      ...this.beside(c), tile: c, next, name: c.name, c: c.c, who: own ? own.name + '的' + (c.lv === 4 ? G[2] : names[c.lv]) : '卖 ' + this.ask1(p, c), rows: names.slice(1).map((n, i) => ({ n, v: this.fare(c, i + 1), ink: i + 1 === next ? '#a63822' : '#8a7460', w: i + 1 === next ? 900 : 500 })),
      note: up ? '你走到了自己的铺，可以加盖一层：' + names[c.lv] + '变' + (next === 4 ? G[2] : names[next]) + '，租金 ' + this.fare(c, c.lv) + ' 涨到 ' + this.fare(c, next, true) + '。' : mode === 'buy' && this.street(c.g).every((q) => q === c || q.own === p.i) ? '买下就集齐' + G[0] + '：租金翻倍，' + this.PERK[G[1]] + '，还能盖' + G[2] + '。' : '集齐' + G[0] + '（' + this.street(c.g).map((q) => q.name).join('、') + '）：租金翻倍，' + this.PERK[G[1]] + '。',
      price: c.price, ask: (mode === 'buy' || up) && !this.auto, yes: up ? '花 ' + this.cost(this.P4[c.own], c) + ' 加盖' : '花 ' + this.ask1(p, c) + ' 买下', no: up ? '不盖' : '不买'
    };
  }
  // 面板放在格子的另一侧，不盖住正在说的那间铺
  beside(c) {
    const E = this.E, key = c.i + '/' + this.turnNo; if (this.side && this.side.key === key) return this.side; const A = E.aim, a = E.P(A.x, A.y, 0), p = E.P(c.x, c.y, 0), x = E.W && E.fix ? E.fix.bx + ((p[0] - a[0]) * A.s) / (E.cam.s || 1) : 0, tall = E.W < E.H, right = !tall && x > E.W * 0.56;
    return (this.side = { key, ...(right ? { l: this.auto ? '344px' : 'calc(12px + var(--sl, 0px))', r: 'auto' } : { l: tall ? '12px' : 'auto', r: tall ? '12px' : this.auto ? '26px' : 'calc(12px + var(--sr, 0px))' }) });
  }
  // 地契上画出这间铺从平房到地标的四个样子，直接用街上的房子
  drawDeed() {
    const el = this.deedCv, d = this.state.sheet; if (!el || !d || !d.tile) return; const D = this.iso(el), c = d.tile, k = el.clientWidth / 4; D.view(40, 34); D.face = false; D.night = 0; D.follow(k * 0.47, el.clientWidth / 2, el.clientHeight * 0.83); D.settle();
    D.draw = () => { [0, 1, 2, 3].forEach((n) => { const u = (n - 1.5) * k / (D.S * 1.74), x = u * 0.94, y = -u * 0.79; D.g.globalAlpha = n + 1 === d.next ? 1 : 0.42; this.house(D, { ...c, plot: [x, y], lv: n + 1, own: -1, grow: 1, sweet: 0 }, 0); }); D.g.globalAlpha = 1; }; D.paint();
  }
  ledger() {
    const P = this.self(), can = this.state.phase === 'roll', B = this.board();
    return {
      tea: Object.keys(B).map((k) => { const m = this.mkt[k], h = m.h, lo = Math.min(...h), hi = Math.max(...h), up = h.length > 1 ? Math.round((m.p / h[h.length - 2] - 1) * 100) : 0; return { pic: this.gem(this.W.board ? this.W.board[k] : { tea: 'tea', boat: 'junk', lamp: 'lantern', ride: 'bike' }[k]), n: B[k], p: m.p, up: (up > 0 ? '涨 ' : up < 0 ? '跌 ' : '平 ') + Math.abs(up) + '%', ink: up > 0 ? '#b8412c' : up < 0 ? '#2f7a56' : '#7a6048', own: P.stk[k] + ' 手', line: h.map((v, i) => (4 + (i * 92) / Math.max(1, h.length - 1)).toFixed(1) + ',' + (25 - ((v - lo) / Math.max(1, hi - lo)) * 20).toFixed(1)).join(' '), hint: this.hints()[k], op1: can && P.money >= m.p ? 1 : 0.4, op2: can && P.stk[k] > 0 ? 1 : 0.4, buy: () => { if (can && P.money >= m.p) this.answer(['deal', k, 1]); }, sell: () => { if (can && P.stk[k] > 0) this.answer(['deal', k, -1]); } }; }), cash: can ? '现钱 ' + P.money.toLocaleString('en-US') : '轮到你才能买卖',
      ...this.atlas()
    };
  }
  answer(v) { const r = this.reply; if (r) { this.reply = null; r(v); } }
  ask(o) { return new Promise((ok) => { this.reply = ok; this.sync(o); }); }
  // 摆出最多三张选项卡，棋盘上同时立起对应的号码牌
  async show(title, opts, skip, ms, more) {
    // 几块牌子写的字一样，就改写 1、2、3，卡片上写同一个号
    const same = opts.length > 1 && opts.some((q, i) => q.tile >= 0 && opts.some((z, j) => j !== i && z.pin === q.pin && z.tile >= 0)); this.pre = -1;
    this.pins = opts.map((q, i) => ({ i, tile: q.tile, k: same ? i + 1 : q.pin, t: q.t, tone: q.tone, pay: q.pay, name: q.k })).filter((q) => q.tile >= 0); if (!this.auto && !this.city3d && opts.some((q) => q.q && opts.some((z) => z !== q && z.tile === q.tile))) this.pins = []; // 几个人挤一格，标记会叠成一串，看下面的头像就行
    opts.forEach((q, i) => { if (q.also) this.pins.push({ i, tile: q.also.tile, k: q.also.k, t: '', tone: 'good', pay: q.pay, name: q.k }); }); const E = this.E, now = this.P4.find((p) => p.on); if (this.pins.length && now) this.frame4(this.pins.map((q) => this.C[q.tile]), opts[0].n != null ? now : null);
    const v = await new Promise((ok) => { this.reply = ok; this.sync({ book: null, peep: null, phase: 'choose', title, pics: this.picture && opts.some((q) => this.picture(q)) ? 'pics' : '', mug: this.face4(this.self()), skip: skip || '', more: more || '', ms: ms || 0, sheet: null, solo: opts.length === 1 ? 'solo' : '', opts: opts.map((q, i) => ({ k: (same ? i + 1 + ' ' : '') + q.k, pic: this.picture ? this.picture(q) : '', soft: this.tint(q), fit: /^print/.test(q.art || '') ? 'full' : '', t: q.t, s: q.s, ink: q.tone === 'bad' ? '#c5302a' : q.tone === 'good' ? '#17784a' : '#3b1705', go: () => this.answer(i) })) }); if (ms) (async () => { for (let t = 0; t < ms && this.reply === ok; t += 100) await E.wait(100 * (E.rate || 1) * (E.still() ? 2 : 1)); if (this.reply === ok) this.answer(-1); })(); });
    this.pins = []; if (now) this.near(now); this.sync({ phase: 'busy', opts: [], title: '', skip: '', more: '', ms: 0 }); return v;
  }
  // 自己就弹选项，电脑就挑分最高的
  async choose(p, title, opts, skip, min) {
    const mine = p.i === this.me; if (!opts.length) { if (mine) await this.say('现在没有可以选的', 1000); return -1; }
    const i = await this.decide(p, 'pick', { ui: () => this.show(title, opts, skip), ok: this.within(opts.length, skip), bot: () => { const b = opts.map((q, i) => [q.v + this.rnd() * 14, i]).sort((a, z) => z[0] - a[0])[0]; return skip && b[0] < (min || 0) ? -1 : b[1]; } });
    if (mine) { if (i >= 0 && this.playing) this.speak(p, 'act', false); this.playing = false; } return i;
  }
  async say(t, ms) { this.sync({ toast: t }); await this.E.wait(this.brief(t, ms)); if (this.state.toast === t) this.sync({ toast: '' }); }
  pop(p, s, c) { const now = this.E.now || 0, x = p.x + p.off[0], y = p.y + p.off[1], used = this.pops.filter((q) => now - q.t < 1.6 && Math.hypot(q.x - x, q.y - y) < 1.1).map((q) => q.slot); let slot = 0; while (used.includes(slot)) slot++; this.pops.push({ x, y, s, c, t: now, slot, who: p }); }
  gain(p, n, reason, plot, why) { this.postCash(p,n,reason,plot); if (p.i === this.me && n) this.fx(n > 0 ? 'coin' : 'pay', Math.abs(n)); this.pop(p, (n > 0 ? '+' : '-') + Math.abs(n), n > 0 ? '#1f8a5b' : '#c5302a'); this.sync(why ? { toast: why } : null); }
  async deal(p, n, why) {
    const before=p.hand.length, all = this.deck(), k = n + (p.role === '茶行掌柜' ? 1 : 0); let got = ''; for (let i = 0; i < k && p.hand.length < p.cap; i++) { const id = all[Math.floor(this.rnd() * all.length)]; p.hand.push(id); got = id; }
    this.notePlay(p,why+' · '+(got?'拿到 '+(p.hand.length-before)+' 张牌':'手牌已满')); this.sync({ toast: '' }); if (!got) { await this.say(why + '，可是手牌满了', 800); return; } if (p.i === this.me) await this.reveal(got, { by: why }, 1150); else { this.cue('draw'); this.pop(p, '+1 张牌', '#1f6f78'); await this.E.wait(500); } if (got && k > n) this.cue('chen_prop', { level: 0.6 });
  }
  async event(id, who, t, s, ms, pic) { await this.reveal(id, { name: t, desc: s, by: who, big: true, pic: pic || '' }, ms || 1900); }
  // ---- 一天三幕 ----
  async run() {
    const E = this.E; await E.wait(900);
    while (!E.dead) {
      if (this.fresh) { this.fresh = false; await this.outset(); }
      for (let i = 0, n = this.P4.length; i < n && !E.dead; i++) await this.turn(this.P4[(this.first + i) % n]);
      await this.takings(); await this.bagDay(); this.tradeDay(); await this.dividend(); this.push('lamp', this.ACT[this.act].m * 0.01);
      await Promise.all([this.parade(), this.stroll()]); await this.settle(); this.round++; this.strew(); this.sync(); if (this.round <= this.ROUNDS) this.dusk(); if (this.round === this.ROUNDS - 2) { this.fx('tense'); await this.event('fair', '最后三轮', '收市大集', '当日租金再乘 1.5，每轮开头还能搏一把，收市就比身家', 2500); }
      if (this.round > this.ROUNDS) { await this.close(); continue; }
      if (this.round % this.SPAN === 6) await this.playGame();
      if (this.round % this.SPAN === 1) await this.nextAct(); await this.today(); if (this.finale()) await this.wager();
    }
  }
  // 花灯队下一站：只去有人开了铺的街，都没人开就挨着走
  tour(from) { const L = this.M.tour, n = L.length; let i = L.indexOf(from), left = this.rule === 'lamp' ? 2 : 1; for (let k = 0; k < n && left > 0; k++) { i = (i + 1) % n; if (this.street(L[i]).some((c) => c.own >= 0)) left--; } return left > 0 ? L[(L.indexOf(from) + 1) % n] : L[i]; }
  async parade(to) {
    const E = this.E, from = this.para || 'A', g = to || this.tour(from), a = this.mid(from), b = this.mid(g); this.pr = this.march(a, b); const n = this.pr.end - 2; this.para = ''; this.cue('parade'); this.sync({ toast: this.W.show + '往' + this.G[g][0] + '去了' });
    await E.tween(Math.min(1500, 700 + n * 60), (k) => { this.pr.at = 2 + n * k; const p = this.along(this.pr.at); E.look(p[0], p[1], 0.4); }); this.para = g; this.pr = this.march(b, b); this.street(g).forEach((c) => E.burst(E.P(c.x, c.y, 0.5), 8, ['#ffd257', '#ff8a5c', '#fff'], 0.5)); await this.say(this.W.show + '到了' + this.G[g][0] + '，租金翻倍', 700);
  }
  async nextAct() {
    const E = this.E; this.act++; const A = this.ACT[this.act]; this.rule = ''; this.P4.forEach((p) => { p.guard = true; p.nudge = 0; }); this.C.forEach((c) => { c.sold = false; });
    await this.event(this.act === 2 ? 'night' : 'tea', '天亮了', A.n, '租金 ' + A.t + ' 倍。' + (this.act === this.DAYS - 1 ? '最后一天，收市比身家' : '街上更热闹了'), 2100); await this.levy('day');
    // 身家最低的人给全桌挑一条规则
    const p = this.last(), pool = this.shuffle(this.RULES).slice(0, 3), r = await this.choose(p, '你身家最低，给今天挑条规则', pool.map((q) => ({ k: q[1], t: '', s: q[2], v: 10, tile: -1, art: { half: 'half', street: 'triple', lamp: this.W.lamps, boom: 'boom', go: 'gate2' }[q[0]] }))); this.rule = pool[r][0]; this.notePlay(p,'选定规则 · '+pool[r][1]); await this.event('seal', p.name + '挑的新规则', pool[r][1], pool[r][2]); await this.market(); await this.reward(); await this.errands();
  }
  // 一局三天，每天前半是白天，后半是夜里。换的那一刻慢慢过渡，不停下来等
  isNight(round) { return (round - 1) % this.SPAN >= this.SPAN / 2; }
  dusk() { const E = this.E, a = E.night, b = this.isNight(this.round) ? 1 : 0.04; if (Math.abs(a - b) < 0.01) return; E.tween(3400, (k) => { E.night = a + (b - a) * k; }); this.fx('bell'); this.say(this.W.dark[b > 0.5 ? 0 : 1], 1500); }
  // 集市：找一组能让双方都更接近整条街的换铺
  async market() {
    const lack = (p, g) => this.street(g).filter((c) => c.own !== p.i), near = (p) => Object.keys(this.G).filter((g) => this.street(g).some((c) => c.own === p.i) && lack(p, g).length === 1).map((g) => lack(p, g)[0]).filter((c) => c.own >= 0);
    for (const a of this.P4) for (const want of near(a)) {
      const b = this.P4[want.own], give = this.C.filter((c) => c.type === 'land' && c.own === a.i && c.g !== want.g && !this.full(c)).sort((x, y) => Math.abs(this.value(x) - this.value(want)) - Math.abs(this.value(y) - this.value(want)))[0]; if (!give) continue; const gap = Math.round((this.value(want) - this.value(give)) / 10) * 10 + 200, asked = [a, b].filter((q) => this.human(q)); if (gap > 0 ? a.money < gap : b.money < -gap) continue; let ok = this.rnd() < 0.6;
      const look = (x) => { const mine = x === b, cash = gap > 0 ? (mine ? '你收 ' : '你补 ') + gap : gap < 0 ? (mine ? '你补 ' : '你收 ') + -gap : '不用补钱', lost = mine ? want : give, got = mine ? give : want; return this.show('集市：' + (mine ? a.name + '想要你的' + want.name : '拿' + give.name + '换' + b.name + '的' + want.name), [{ k: '给' + lost.name + '，得' + got.name, t: cash, s: '租 ' + this.fare(lost, lost.lv) + ' 换租 ' + this.fare(got, got.lv) + '。' + a.name + '会集齐' + this.G[want.g][0] + '，租金翻倍', v: 0, tile: lost.i, pin: '给', pay: true, tone: mine ? 'bad' : 'good', also: { tile: got.i, k: '得' } }], '不换'); };
      if (asked.length) ok = (await this.poll(asked, 'pick', { ui: look, ok: this.within(1, true), bot: () => -1 })).every((v) => v === 0); else if (!ok) continue;
      if (ok) { this.resetPlot(want); this.resetPlot(give); want.own = a.i; give.own = b.i; this.postCash(a,-gap,'换铺 · '+give.name+' 换 '+want.name+'（'+b.name+'）',want,give); this.postCash(b,gap,'换铺 · '+want.name+' 换 '+give.name+'（'+a.name+'）',give,want); [want, give].forEach((c) => this.E.burst(this.E.P(c.plot[0], c.plot[1], 0.8), 26, ['#f7c842', '#fff', c.c])); await this.say(a.name + '和' + b.name + '换了铺', 1300); await this.whole(want); await this.whole(give); } return;
    }
  }
  async close() {
    const E = this.E, rank = this.ranking(), winners = rank.filter(p=>this.sameRank(p,rank[0])), won = winners.some(p=>p.i===this.me), most = (k) => [...this.P4].sort((a, b) => b[k] - a[k])[0], tag = new Map(); [['got', '收租大王'], ['paid', '全街恩人'], ['took', '强买专家']].forEach(([k, t]) => { const p = most(k); if (p[k] > 0 && !tag.has(p)) tag.set(p, t); }); this.fx(!this.auto && !won ? 'lose' : 'win'); if(winners.length===1) this.speak(rank[0], 'champ', false, 1.7); if (!won) this.speak(this.self(), 'last', false, 4);
    for (let i = 0; i < 6; i++) { E.burst([E.W * (0.2 + i * 0.12), E.H * 0.35], 34, ['#f7c842', '#fff', rank[0].bg], 1.2); await E.wait(150); }
    const gap = rank[0].i !== this.me && !this.auto ? this.worth(rank[0]) - this.worth(this.self()) : this.worth(rank[0]) - this.worth(rank[1]), tight = gap < this.worth(rank[0]) * 0.1;
    const over = { gap: this.auto ? '' : this.tieNote(rank) || (rank[0].i !== this.me ? '你离第一' + (tight ? '只差 ' : '差 ') : tight ? '你险胜 ' : '你赢了 ') + gap.toLocaleString('en-US'), turn: this.big && !this.auto ? '转折点：' + this.big.t : '', pic: winners.length===1 && this.star ? this.star(rank[0].i, 'happy') : '', who: winners.length>1?'并列第一':rank[0].name+'夺冠', bg: winners.length>1?'#925320':rank[0].bg, list: rank.map((p, i) => ({ pic: this.face4(p), n: rank.findIndex(q=>this.sameRank(p,q))+1, ch: p.ch, name: p.name, bg: p.bg, sum: this.worth(p).toLocaleString('en-US'), t: (tag.has(p) ? tag.get(p) + '，' : '') + this.C.filter((c) => c.own === p.i).length + ' 间铺' })) };
    if (this.wire) { if (this.wire.oncaught) this.wire.oncaught(); this.sync({ over, book: null, phase: 'over' }); return new Promise(() => {}); } if (this.auto) { this.sync({ over }); await E.wait(6500); } else await this.ask({ over, book: null, phase: 'over' }); this.open(1); this.sync({ phase: 'busy', over: null }); 
  }
  // ---- 一个回合 ----
  // 从现在的位置走 n 步会到哪。way 是在桥头选的方向：1 走江心近路
  // 走 n 步会停在哪、路上发生什么。钉子按手里的保险单一张抵一处；pal 是到站时跟着谁
  trace(p, n, way) {
    const m = this.mode(p), wheels = m !== 'foot'; let got = '', shield = (p.safe || 0) + p.hand.filter((id) => id === 'insure').length, nail = false, k = 0, i = p.pos, over = 0, job = 0, fork = false, pal = this.pal(p); const seen = [];
    while (k < n) {
      const c = this.C[i]; i=this.stepTo(p,i,way && !fork); if(!p.reverse && c.next.length>1) fork=fork||c; k++; seen.push(i); const b = this.C[i]; if (!p.reverse && i === 0) over += this.bonus(p, k); if (!p.reverse && b.type === 'gate') over += 100; if (m === 'car' && b.type === 'ride') job += 50; if (m === 'scooter' && b.type === 'shop') job += 30;
      const x = this.npc.find((q) => q.host < 0 && q.pos === i && q.rest !== this.turnNo); if (x && k === n) pal = got = x.kind; const near = k === n && this.P4.find((q) => q !== p && q.pos === i); if (near && pal && !this.pals()[pal].good && !this.pal(near)) pal = '';
      if (p.sail) continue; if (wheels && this.nails[i] !== undefined && this.nails[i] !== p.i && shield-- < 1) { nail = true; break; } if (this.stallAt(i, p) || (this.blocks[i] && this.blocks[i].by !== p.i)) break;
    }
    const h = this.obstacle(i);
    const block = !p.sail && h && h.by !== p.i && h.id !== 'nail' ? h.id : '';
    return { i, k, over, fork, seen, nail, job, pal, got, block };
  }
  peek(p, n, way) {
    const T = this.trace(p, n, way), i = T.i, k = T.k, over = T.over > 0;
    const c = this.C[i], go = this.bonus(p, k), F = this.fire && this.fire.who === p.i ? this.fire : null, gap = (q) => T.seen.indexOf(q.pos) + 1, met = F ? this.P4.filter((q) => q !== p && gap(q) > 0 && gap(q) < F.n).sort((a, b) => gap(a) - gap(b))[0] : null, bang = F && !met && F.n <= k, ride = this.mode(p), more = T.over + T.job - (T.block==='peel'?80:0) + 50 * (this.day.id === 'harvest' ? 2 : 1) * (ride === 'foot' ? 2 : 1) * (this.has2(p, 'loot') ? 2 : 1) * T.seen.filter((q) => this.items[q] === 'coin' && (ride !== 'car' || q === i)).length - (bang ? this.share(p) * (this.P4.length - 1) : 0); let t = '', v = 0, tone = '';
    if (c.type === 'land') { if (c.own < 0) { const f = this.street(c.g).filter((q) => q.own === p.i).length; const cost = this.ask1(p, c); t = p.money + more < cost ? '钱不够 ' + cost : f === this.street(c.g).length - 1 ? '集齐 ' + cost : '可买 ' + cost; v = p.money + more >= cost ? 55 + f * 30 : 5; tone = 'good'; } else if (c.own === p.i) { const up = this.canUp(p, c) && p.money + more >= this.cost(p, c); t = up ? '加盖 ' + this.cost(p, c) : '自己的铺'; v = up ? 60 : 8; tone = 'good'; } else { const r = p.free || p.protection ? 0 : this.rent(c, p, more, T.pal); t = r ? '付 ' + r : '免租'; v = -r * 0.4; tone = r ? 'bad' : 'good'; } } else { t = { event: '翻' + this.W.news, card: '拿一张牌', ride: '搭车换站', spa: this.W.spa + '拿牌', shop: '进店看看', garage: p.ride === 'car' ? (p.flat ? '修车' : '加油买保险') : '买车修车', stage: '上台划拳', clinic: '拿保险单', jail: '关一回合', go: '领 ' + go, gate: '领 100', fork: this.W.forkStop, road: '歇在桥上' }[c.type]; v = { event: 28, card: 34, ride: 24, spa: 30, shop: 12 + this.itch(p), garage: 6 + this.itch(p) + (p.flat ? 30 : 0), stage: 22, clinic: 26, jail: -60, go: 60, gate: 30, fork: 6, road: 4 }[c.type]; if (c.type === 'go') tone = 'good'; if (c.type === 'jail') tone = 'bad'; }
    if (c.type === 'biz') { if (c.own < 0) { const ok = p.money + more >= c.price; t = ok ? '可买 ' + c.price : '钱不够 ' + c.price; v = p.money > c.price + 150 ? 90 : 6; tone = ok ? 'good' : ''; } else if (c.own === p.i) { const up = this.canUp(p, c) && p.money + more >= this.cost(p, c); t = up ? '扩建 ' + this.cost(p, c) : '自己的店'; v = up ? 70 : 10; tone = 'good'; } else { const m = this.heat() * c.lv; t = this.away(c) ? '歇业不收钱' : p.free || p.protection ? '免租' : c.biz === 'inn' ? '住店 ' + Math.round(8 * m) * 10 + ' 起' : '付 ' + (this.bill(p, this.ask4(c), more, T.pal)); v = this.away(c) ? 0 : -this.ask4(c) * 0.4; tone = p.free || p.protection || this.away(c) ? 'good' : 'bad'; } }
    if (this.para && this.para === c.g) v += 20; if (over && c.type !== 'go') v += 40; v += T.seen.filter((q) => this.items[q]).length * 16; const says = []; let where = c.biz ? this.trades()[c.biz].name : c.name; if (T.block) { says.push(this.kit()[T.block].name+(T.block==='peel'?' −80':'停步')); if(T.block==='peel') v-=80; } if (T.nail) { says.push('压到钉子停下'); v -= 40; tone = 'bad'; } if (T.got) { const g = this.pals()[T.got]; says.push(g.name + '会跟上'); v += g.good ? 30 : -26; if (tone !== 'bad') tone = g.good ? 'good' : 'bad'; } if (met) { says.push('炮甩给' + met.name); v += 60; if (tone !== 'bad') tone = 'good'; } if (bang) { says.push('炮会炸'); v -= 80; tone = 'bad'; } if (says.length) where += '，' + says.join('，'); if (T.fork && way == null) where += this.M.forks[T.fork.i].or; return { fork: !!T.fork, name: c.biz ? this.trades()[c.biz].name : c.name, met: !!met, bang: !!bang, k: k + ' 步', pin: k, t, s: where, v, tone, tile: i, n };
  }
  async turn(p) {
    const E = this.E, mine = p.i === this.me; this.P4.forEach((q) => { q.on = q === p; }); this.turnNo++; p.free = p.protection > 0; if(this.M.id==='fuzhou') delete this.stalls[p.i]; p.way = 0; this.near(p); this.C.forEach((c) => { if (c.sweet === p.i + 1) c.sweet = 0; }); delete this.shut[p.i]; if (this.para2 && this.turnNo > this.para2End) this.para2 = '';
    if (p.held && !(await this.serve(p, mine))) {this.notePlay(p,(p.held==='jail'?'关在警局':'住院')+' · 暂停一回合');p.free=false; return this.finish(p);}
    if (this.has(p, 'card') && p.hand.length < p.cap) await this.deal(p, 1, this.W.whole); await this.dues(p);
    let want = 0; if (mine) this.fx('turn'); else this.sync({ phase: 'busy', sheet: null, look: null }); if (this.human(p)) want = await this.play(p); else { await E.wait(560); this.dabble(p); want = await this.think(p); } this.hot = -1; this.sync({ phase: 'busy', sheet: null, look: null });
    let n = want;
    if (!want) {
      const v = Array.from({ length: this.count(p) }, () => 1 + Math.floor(this.rnd() * 6)); this.dice = { k: 0, v, a: 1 }; this.fx('dice'); await E.tween(850, (k) => { this.dice.k = k; }, 'lin'); await E.wait(300); E.tween(240, (k) => { if (this.dice) this.dice.a = 1 - k; }).then(() => { this.dice = null; });
      // 掷到几就走几。只有被人“喊你吃饭”时改走小的那颗
      this.notePlay(p,'掷骰 '+v.join(' + ')+' 点'+(v.length>1?' · 合计 '+v.reduce((a,b)=>a+b,0)+' 点':''));
      const hungry = p.small && v.length > 1; p.small = false; n = hungry ? Math.min(...v) : v.reduce((a, b) => a + b, 0); if(hungry) this.notePlay(p,'只走小骰 · '+n+' 步'); if (hungry) await this.say(p.name + (this.M.id==='fuzhou'?'遇上堵车，走小的':'要回家吃饭，走小的'), 900); n = await this.nudged(p, n);
      this.near(p); await this.move(p, n); this.sync({ toast: '' }); await this.land(p, mine); if (v.length > 1 && v.every((x) => x === v[0])) { if (this.mode(p) === 'car') { this.gain(p, -100,'撞车赔付'); if (await this.wreck(p, (v.length > 3 ? '四' : '三') + '颗一样，开太快撞了')) await this.haul(p, 'clinic'); } else await this.deal(p, 1, '掷出对子'); }
    } else { this.notePlay(p,'使用'+this.kit().walk.name+' · 指定 '+n+' 步'); p.small = false; this.near(p); await this.move(p, n); await this.land(p, mine); }
    p.reverse=p.sail=false; if(p.protection>0 && p.rescuedAt!==this.turnNo) p.protection--; p.free=false;
    await this.finish(p);
  }
  // 回合收尾：结账、领赏、车修好一点、路人走一轮
  async finish(p) {
    await this.settle(); await this.reward();
    if (p.flat > 0) p.flat--; const pal = this.npc.find((q) => q.host === p.i); if (pal && --pal.left <= 0) { this.leave(pal, p); await this.say(this.pals()[pal.kind].name + '走了', 700); } if (this.wire) this.wire.sum(this.turnNo, this.tally()); this.sync({ phase: 'busy', toast: '' });
  }
  // 每回合开头的固定花销：油钱、车马行的份子、扒手
  async dues(p) {
    const r=this.mode(p), fees=[];
    if(r==='car' && !p.tank) fees.push('油钱 '+await this.collect(p,10,'油钱'));
    if(r==='car'||r==='scooter') {
      for(const c of this.C.filter(c=>c.biz==='yard' && c.own!==p.i && !this.away(c))) {
        const v=await this.collect(p,10*c.lv,'车马行 · 付给'+this.P4[c.own].name,c);
        fees.push(this.P4[c.own].name+'的车马行 '+v);
        this.gain(this.P4[c.own],v,'车马行 · 收到'+p.name+'的车费',c);
      }
    }
    if(this.pal(p)==='thief' && p.money>0) {
      const v=Math.min(40,p.money); fees.push('扒手偷走 '+v); this.gain(p,-v,'扒手偷钱');
    }
    if(fees.length && fees.join()!=='油钱 10') await this.say(p.name+'：'+fees.join('，'),1300);
  }
  // 走到自己的铺或店，可以加盖一层，一次只盖一层
  async raise(p, c, mine) {
    const E = this.E, cost = this.cost(p, c), biz = c.type === 'biz', name = biz ? this.trades()[c.biz].name : c.name; if (!this.canUp(p, c)) { await this.say(name + (c.lv > 3 || biz ? '已经盖到顶了' : '盖到' + this.LV[3] + '了，集齐' + this.G[c.g][0] + '才能盖' + this.G[c.g][2]), 1000); return; }
    if (p.money < cost) { await this.say('加盖' + name + '要 ' + cost + '，' + p.name + '钱不够', 1000); return; }
    this.hot = c.i; let yes; if (biz) yes = (await this.choose(p, '回到自己的' + name + '，扩建吗？', [{ k: '扩建', art: 'site:' + c.biz, t: '花 ' + cost, s: '进账翻倍', v: p.money > cost + 150 ? 60 : -60, tile: c.i, pin: '+', pay: true, tone: 'good' }], '不扩建', 0)) === 0; else { yes = await this.deedOk(p, c, 'up', p.money > cost + 150); if (this.human(p)); else if (this.auto && yes) { this.sync({ sheet: this.deed(c, 'up') }); await E.wait(1100); } else await E.wait(300); }
    this.hot = -1; this.sync({ sheet: null, phase: 'busy' }); if (yes) await this.build(p, c, cost,'到店加盖'); else this.notePlay(p,'放弃加盖 · '+name,0,c);
  }
  // 签不签地契：买下或加盖
  async deedOk(p, c, mode, keen) { return (await this.decide(p, 'pick', { ui: () => this.ask({ book: null, peep: null, phase: 'sheet', sheet: this.deed(c, mode) }).then((r) => (r && r.ok ? 1 : 0)), ok: this.within(2), bot: () => (keen ? 1 : 0) })) === 1; }
  async move(p, n) { const start=this.C[p.pos]; let steps=0; for (let s = 0; s < n && !this.E.dead; s++) { if (!p.reverse && this.C[p.pos].next.length > 1) await this.fork(p, n - s); steps++; if (await this.hop(p, s === n - 1)) break; }
    const end=this.C[p.pos];
    this.notePlay(p,start.name+' → '+end.name+' · '+(p.reverse?'倒走':p.sail?'乘船':'走')+steps+' 步',0,end);
    p.way = 0; p.going = 0; }
  // 走到路口：每张图的路口写在 this.M.forks 里，两条路各是什么。lure 是电脑多看几步，福州用不上
  lure() { return 0; }
  async fork(p, left) { const F = this.M.forks[p.pos]; p.way = await this.choose(p, F.ask, F.ways.map(([k, art, note], w) => { const q = this.peek(p, left, w); return { ...q, k, art, pin: k[0], v: q.v + this.lure(p, this.C[p.pos].next[w]), s: note ? note + '，先停' + q.s : q.s }; })); if (p.way < 0) p.way = 0; this.notePlay(p,'岔路 · '+F.ways[p.way][0]); this.near(p); }
  async hop(p, end) {
    const E = this.E, a = this.C[p.pos], b = this.C[this.stepTo(p,a.i,p.way)], r = this.mode(p); this.fx('hop', b.i % 4); await this.stride(p, a, b, this.rides()[r].ms * (end ? 1.15 : 1) * (r === 'foot' ? this.figures()[p.cast].ms : 1));
    if(this.M.id==='fuzhou' && !p.reverse && b.i===46) p.viaBridge=a.i===70; p.pos = b.i; p.miles++; if (end) E.tween(200, (k) => { b.dip = k < 1 ? Math.sin(k * Math.PI) : 0; }); if (this.M.river(b)) this.tick(p, 'river');
    if (!p.reverse && b.i === 0) { this.cue('lap'); if (p.cast === 'wei') this.cue('wei_prop', { wait: 0.3 }); this.speak(p, 'lap', false, 0.3); this.gain(p, this.bonus(p),'经过'+b.name,b); p.miles = 0; this.tick(p, 'lap'); E.burst(E.P(p.x, p.y, 1), 22, ['#f7c842', '#fff', '#e2483d'], 0.8); } if (!p.reverse && b.type === 'gate') { this.cue('gate'); this.gain(p, 100,'经过'+b.name,b); } const job = r === 'car' && b.type === 'ride' ? ['捎客', 50] : r === 'scooter' && b.type === 'shop' ? ['送外卖', 30] : null; if (job) { this.postCash(p,job[1],b.name+' · '+job[0],b); this.pop(p, job[0] + ' +' + job[1], '#1f8a5b'); this.sync(); }
    const it = this.items[b.i], twice = (this.day.id === 'harvest' ? 2 : 1) * (r === 'foot' ? 2 : 1) * (this.has2(p, 'loot') ? 2 : 1); if (it && (r !== 'car' || end) && !(it === 'card' && p.hand.length >= p.cap)) { delete this.items[b.i]; this.tick(p, 'pick'); E.burst(E.P(b.x + 0.2, b.y, 0.6), 10, ['#eec257', '#fff'], 0.5); if (it === 'coin') this.gain(p, 50 * twice,b.name+' · 捡到零钱',b); else { const prior=p.hand.length, all = this.deck(); for (let i = 0; i < twice && p.hand.length < p.cap; i++) p.hand.push(all[Math.floor(this.rnd() * all.length)]); this.notePlay(p,b.name+' · 捡到 '+(p.hand.length-prior)+' 张牌',0,b); this.cue('draw'); this.pop(p, '+' + twice + ' 张牌', '#1f6f78'); this.sync(); } }
    if (end) { await this.meet(p); const near = this.P4.find((q) => q !== p && q.pos === p.pos); if (near) await this.shove(p, near); }
    if (this.fire && this.fire.who === p.i) { const F = this.fire, q = this.P4.find((x) => x !== p && x.pos === p.pos); F.n--; if (F.n <= 0) { await this.boom(); if (p.held) { p.going = 0; return true; } } else if (q) { F.who = q.i; this.notePlay(p,'串炮传给'+q.name,0,b); this.notePlay(q,'接到'+p.name+'的串炮',0,b); this.speak(q, 'pass'); q.mood = 'shock'; E.wait(900).then(() => { q.say = q.mood = ''; }); } if (this.fire) this.cue('fuse'); }
    if (p.sail) {
      const h=this.obstacle(b.i);
      if(h && h.by!==p.i) this.notePlay(p,b.name+' · 绕过'+this.kit()[h.id].name,0,b);
      return false;
    }
    if (await this.roadStop(p,b)) return true;
    if (this.nails[b.i] !== undefined && this.nails[b.i] !== p.i && r !== 'foot') { const by = this.P4[this.nails[b.i]]; delete this.nails[b.i]; this.notePlay(p,b.name+' · 压到'+by.name+'的钉子',0,b); if (await this.wreck(p, '压到钉子，爆胎了')) { p.going = 0; await this.prank(by); return true; } } const cart = this.stallAt(b.i, p); if (cart!==undefined) { delete this.stalls[cart]; this.notePlay(p,b.name+' · 被'+this.P4[cart].name+'的鱼丸摊拦下',0,b); this.speak(p, 'ball'); await E.wait(700); p.say = ''; await this.prank(this.P4[cart]); return true; } return false;
  }
  // 串炮炸了请客：一共掏身家的一成，其余的人平分
  share(p) { return Math.max(10, Math.round((this.worth(p) * 0.1 * (this.rule === 'boom' ? 2 : 1)) / (this.P4.length - 1) / 10) * 10); }
  async boom() {
    const E = this.E, p = this.P4[this.fire.who], each = this.share(p); this.fire = null; this.speak(p, 'boom', true, 0.35); p.mood = 'shock'; this.fx('hit'); for (let i = 0; i < 4; i++) { E.burst(E.P(p.x, p.y, 0.9), 34, ['#e2382d', '#ffcf3f', '#ff7a63', '#fff'], 1.1); await E.wait(150); }
    const others=this.P4.filter(q=>q!==p);
    const sum=await this.collect(p,each*others.length,'串炮爆炸 · 请全桌吃饭'), safe=await this.covered(p);
    others.forEach((q,i)=>this.gain(q,Math.floor(sum/others.length)+(i<sum%others.length?1:0),p.name+'的串炮赔款')); await E.wait(700); p.say = p.mood = ''; await this.event('crackers', '串炮炸了', p.name + '被炸了', '掏 ' + sum + ' 请全桌吃饭，' + (safe ? '用掉一次保险，不用住院' : '送医院歇一回合，出院前铺子关门，收不到租'), 1900); if (!safe) await this.haul(p, 'clinic');
  }
  async build(p, c, cost, source) {
    const E = this.E, at = c.plot || c.site; const entry=(source || (c.lv?'加盖':'落地买铺'))+' · '+this.nameOf(c)+' '+(c.lv+1)+' 层';
    if (cost) this.gain(p, -cost, entry, c); else this.notePlay(p,entry+'（免费）',0,c);
    if (cost && c.lv > 0) this.spend(p, 'build'); if(!c.invested)c.invested=[]; c.invested[c.lv]=cost; c.own = p.i; c.lv++; c.grow = 0; if (Math.hypot(at[0] - E.cam.x, at[1] - E.cam.y) > 2.6) { E.look(at[0], at[1], 0.5); await E.wait(620); } this.sync({ phase: 'busy', sheet: null }); if (cost) this.sync({ toast: p.name + '花 ' + cost + (c.lv > 1 ? ' 加盖' : ' 买下') + (c.biz ? this.trades()[c.biz].name : c.name) }); this.fx('build', c.lv); if (p.cast === 'lin' && c.lv > 1) this.cue('lin_prop', { level: 0.8 }); p.mood = 'happy'; this.speak(p, c.lv > 1 ? 'up' : 'buy', false, 0.45); await E.tween(640, (k) => { c.grow = Math.max(0, k); }, 'back'); c.grow = 1; E.burst(E.P(at[0], at[1], 0.5), 34, ['#f7c842', '#fff', p.bg, '#e2483d', '#3fa9d6'], 0.85); if (c.lv === 4 && c.g) this.fx('gold'); if (c.lv === 4 && c.g) await this.say(this.G[c.g][2] + '落成', 1300); else { await E.wait(this.auto ? 900 : 520); this.sync({ toast: '' }); } p.mood = ''; this.tick(p, 'build'); if (cost && c.lv === 1 && c.type === 'land') await this.bought(p, c); await this.whole(c);
  }
  async whole(c) { if (c.type !== 'land') return; if (!this.full(c)) { let cut = false; this.street(c.g).forEach((q) => { q.told = false; if (q.lv > 3) { this.notePlay(this.P4[q.own],q.name+' · 整街拆散，降至三层',0,q); q.lv = 3; if(q.invested) q.invested.length=3; cut = true; } }); if (cut) await this.say(this.G[c.g][0] + '散了，' + this.G[c.g][2] + '拆回' + this.LV[3], 1300); return; } if (c.told) return; this.street(c.g).forEach((q) => { q.told = true; this.E.burst(this.E.P(q.plot[0], q.plot[1], 1), 26, ['#f7c842', '#fff', c.c]); }); this.notePlay(this.P4[c.own],'集齐'+this.G[c.g][0],0,c); this.tick(this.P4[c.own], 'whole'); this.fx('home'); this.speak(this.P4[c.own], 'whole', false, 0.5); await this.say(this.P4[c.own].name + '集齐' + this.G[c.g][0] + '，' + this.PERK[this.G[c.g][1]], 1700); }
  // 付钱。why 是提示里的话，kind：rent 收租，其余（强买、划拳）不算收租，也没有送财依伯的加成
  async pay(a, b, n, why, kind, plot, detail) {
    const E = this.E, k = kind || 'rent', edge = (q) => () => { const p = E.P(q.x + q.off[0], q.y + q.off[1], 0.7); return [Math.max(24, Math.min(E.W - 24, p[0])), Math.max(30, Math.min(E.H - 24, p[1]))]; }, met = (a.met = a.met || {}), T = { duel: ['lose', 'win'], take: ['take', 'taken'], share: ['share', 'earn'], level: ['share', 'win'] }[k] || [met[b.i] ? 'again' : 'rent', 'earn'], grab = k === 'take'; if (k === 'rent') met[b.i] = 1; a.mood = grab ? 'happy' : 'sad'; b.mood = grab ? 'sad' : 'happy'; this.speak(a, T[0], true, 0.1); this.speak(b, T[1]);
    const due=n;
    const cause = detail || ({take:'强买',share:'代付租金',level:'首富请客',duel:'划拳',rent:'租金'}[k]);
    const memo = (plot ? this.nameOf(plot)+' · ' : '')+cause;
    n=await this.collect(a,due,memo+'付给'+b.name,plot);
    if(n<due) why=a.name+'欠 '+due+'，实付 '+n;
    this.sync({ toast: why || a.name + '付给' + b.name + ' ' + n }); this.cue('spill', { wait: 0.1 }); await E.coins(edge(a), edge(b), Math.min(16, 6 + Math.round(n / 40))); this.gain(b,n,memo+'收自'+a.name,plot); this.mark(n, a.name + '付给' + b.name + ' ' + n.toLocaleString('en-US')); if (k === 'rent' || k === 'share') { if (this.pal(b) === 'luck') this.gain(b, Math.round(n / 20) * 10,'财神加成',plot); a.paid += n; b.got += n; if(n) this.tick(b, 'earn', n); } E.burst(edge(b)(), 12, ['#f7c842', '#ffe68f'], 0.5); await E.wait(720); a.say = b.say = a.mood = b.mood = ''; this.sync({ toast: '' });
  }
  // 铺子退回去，变回空地，谁都能再买
  vacate(c) { const E = this.E, at = c.plot || c.site; this.resetPlot(c); c.invested=[]; c.own = -1; c.lv = c.sweet = 0; c.sold = c.told = false; if (c.biz) c.biz = ''; E.burst(E.P(at[0], at[1], 0.6), 20, ['#c98147', '#fdf6e6', '#6d6470']); }
  async rainOn(c) { const E = this.E; this.fx('fly'); if(c && c.wall && c.lv>1){ c.wall=false; this.notePlay(this.P4[c.own],c.name+' · 马鞍墙抵挡台风',0,c); await this.say(c.name+'的马鞍墙挡住了台风',1300); return; } if (c) { E.look(c.plot[0], c.plot[1], 0.5); await E.wait(560); } await E.tween(420, (k) => { this.rain = k; }); await E.wait(420); if (c && c.lv > 1) { this.cue('down'); E.burst(E.P(c.plot[0], c.plot[1], 0.9), 34, ['#c98147', '#fdf6e6', '#6d6470', '#cf5a3f']); c.lv--; this.notePlay(this.P4[c.own],c.name+' · 台风吹至 '+c.lv+' 层',0,c); if(c.invested) c.invested.length=c.lv; c.grow = 0.6; await E.tween(480, (k) => { c.grow = 0.6 + 0.4 * k; }, 'back'); c.grow = 1; } await E.wait(300); await E.tween(480, (k) => { this.rain = 1 - k; }); this.rain = 0; }
  tall(not) { return this.C.filter((c) => c.type === 'land' && c.own >= 0 && c.own !== not && c.lv > 1 && c.lv < 4 && !(this.G[c.g][1] === 'safe' && this.full(c))).sort((a, b) => b.lv - a.lv || b.price - a.price); }
  async land(p, mine) {
    if (p.held) return;
    const E = this.E, W = (ms) => E.wait(ms), c = this.C[p.pos];
    if (c.type === 'land') {
      if (this.para === c.g || this.para2 === c.g) await this.deal(p, 1, '赶上' + this.W.show);
      if (c.own < 0) {
        const ask = this.ask1(p, c); this.hot = c.i; let yes = p.money >= ask; if (!yes) await this.say(c.name + '要 ' + ask + '，' + p.name + '钱不够', 900); if (yes) yes = await this.deedOk(p, c, 'buy', p.money > ask + 100); if (!this.human(p)) { if (this.auto && yes) { this.sync({ sheet: this.deed(c, 'buy') }); await W(1100); } else await W(260); } this.hot = -1; this.sync({ sheet: null, phase: 'busy' }); if (yes) { this.spend(p, 'deal'); await this.build(p, c, ask,ask<c.price?'半价买铺':'落地买铺'); } else this.notePlay(p,c.name+(p.money<ask?' · 买铺资金不足':' · 放弃购买'),0,c);
      } else if (c.own === p.i) await this.raise(p, c, mine); else await this.visit(p, c);
    } else if (c.type === 'shop' || c.type === 'garage') await this.shop(p, c.type); else if (c.type === 'biz') await this.plaza(p, c, mine); else if (c.type === 'stage') await this.duel(p); else if (c.type === 'clinic') await this.checkup(p); else if (c.type === 'jail') { await this.say('正好停在警局门口，' + p.name + '被请进去问话', 1300); await this.haul(p, 'jail'); } else if (c.type === 'event') await this.news(p); else if (c.type === 'card') { if (c.name === this.W.tea) this.push('tea', 0.04); await this.deal(p, 1, c.name); } else if (c.type === 'spa') { this.cue('spa'); this.push('tea', 0.04); if (this.fire && this.fire.who === p.i) this.fire = null; p.small = false; await this.deal(p, 1, this.W.spa + '解乏'); } else if (c.type === 'ride') {
      const to = this.stops(c), i = await this.choose(p, '搭去哪一站？', to.map((q) => ({ k: q.name, art: this.coach(q), pin: '去', t: '', s: this.ahead(q), v: 10, tile: -1 })), '不搭', 6); if (i >= 0) { const a = [p.x, p.y], q = to[i]; this.speak(p, 'ride'); this.cue(c.name.includes('站') ? 'bus' : 'boat'); this.push('boat', 0.06); await E.tween(1000, (k) => { p.x = a[0] + (q.x - a[0]) * k; p.y = a[1] + (q.y - a[1]) * k; p.z = Math.sin(k * Math.PI) * 1.5; E.look(p.x, p.y, 0.35); }); p.pos = q.i; this.notePlay(p,c.name+'换乘 → '+q.name,0,q); p.z = 0; p.say = ''; await W(200); await this.meet(p); }
    } else await W(250);
  }
  ahead(q) { let i = q.i; const l = [1, 2, 3, 4].map(() => this.C[(i = this.C[i].next[0])]).filter((c) => c.own < 0 && c.type === 'land').length; return l ? '前面 ' + l + ' 间空铺' : '前面没空铺'; }
  async visit(p, c) {
    const o = this.P4[c.own]; this.tick(p, 'visit'); let n = p.free || p.protection ? 0 : this.rent(c, p); if (!n) { this.notePlay(p,c.name+' · '+(this.closed(c.g)?'翻修免租':this.away(c)?'歇业免租':p.protection?'破产保护免租':'免租'),0,c); await this.say(this.closed(c.g) ? this.W.shut : this.away(c) ? this.P4[c.own].name + this.where(c) + '，铺子歇业，不收租' : p.name + '这回合免租', 1000); return; }
    n = await this.soften(p, o, n, c.name,c); if (!n) return; await this.pay(p, o, n, p.name + '在' + c.name + '付给' + o.name + ' ' + n,'rent',c); await this.settle();
    // 只有买下这间就凑齐整条街才问强买，平时不打断
    const cost = Math.round((this.value(c) * (c.lv > 2 ? 2 : 1.5) * (this.rule === 'half' ? 0.8 : 1)) / 10) * 10; if (p.rescuedAt !== this.turnNo && c.lv < 4 && !c.sold && p.money >= cost && this.street(c.g).every((q) => q === c || q.own === p.i)) { const r = await this.choose(p, '付完可以强买' + c.name, [{ k: '强买', t: '花 ' + cost, s: '凑齐' + this.G[c.g][0] + '，' + this.PERK[this.G[c.g][1]], v: 90, tile: c.i, pin: '抢', pay: true, tone: '' }], '算了', 30); if (r === 0) { this.cue('grab'); c.sold = true; p.took++; await this.pay(p, o, cost, p.name + '花 ' + cost + ' 强买' + c.name, 'take',c); this.resetPlot(c); c.own = p.i; this.E.burst(this.E.P(c.plot[0], c.plot[1], 0.9), 34, ['#fff', p.bg, '#f7c842']); await this.say(p.name + '强买了' + c.name, 1200); this.street(c.g).forEach((q) => { q.told = false; }); await this.whole(c); } }
  }
  // 全桌竞价：只在翻到街闻“空铺急招”时出现。价高者得，三次没人加就落槌
  async auction(c, k) {
    if (this.wire) return this.auction2(c, k); const E = this.E, base = Math.round((c.price * k) / 10) * 10, me = !this.auto, cap = this.P4.map((p) => Math.min(p.money * 0.7, c.price * (0.6 + this.rnd() * 0.7) * (this.street(c.g).every((q) => q === c || q.own === p.i) ? 1.5 : 1))); if (!this.P4.some((p) => p.money >= base)) return; let high = base - 20, who = -1, quiet = 0; const bids = [0, 0, 0, 0]; this.hot = c.i; if (Math.hypot(c.x - E.cam.x, c.y - E.cam.y) > 1.6) { E.look(c.x, c.y + 0.2, 0.5); await E.wait(700); }
    const tall = E.H > E.W ? 78 : E.H < 380 ? 72 : 122, show = () => this.sync({ book: null, phase: 'bid', bid: { hh: tall + 'px', ...this.beside(c), name: c.name, c: c.c, call: quiet ? ['', '第一次', '第二次', '成交'][quiet] : who < 0 ? '起拍 ' + base : this.P4[who].name + '出 ' + high, bars: this.P4.map((p, i) => ({ pic: this.face4(p), ch: p.ch, bg: p.bg, v: bids[i] || '', h: Math.round(8 + Math.min(1, bids[i] / (c.price * 1.6)) * (tall - 34)) + 'px', op: who === i ? 1 : 0.5 })), can: me && who !== 0 && this.P4[0].money >= high + 20, a: '出 ' + (high + 20), b: '出 ' + (high + 60), canB: me && who !== 0 && this.P4[0].money >= high + 60 } });
    this.offer = (n) => { if (who === 0 || quiet > 2 || this.P4[0].money < high + n) return; high += n; who = 0; this.notePlay(this.P4[0],c.name+' · 出价 '+high,0,c); bids[0] = high; quiet = 0; show(); }; show();
    while (quiet < 3 && !E.dead) { const wait = me && who !== 0 && this.P4[0].money >= high + 20; await E.wait(wait ? 1400 * (E.rate || 1) : quiet ? 720 : 560); const l = this.P4.filter((p) => (p.i !== 0 || this.auto) && p.i !== who && cap[p.i] >= high + 20); if (l.length && this.rnd() < 0.8) { const p = l[Math.floor(this.rnd() * l.length)]; high += 20; this.notePlay(p,c.name+' · 出价 '+high,0,c); who = p.i; bids[p.i] = high; quiet = 0; } else quiet++; show(); }
    this.offer = null; this.hot = -1; await E.wait(260); this.sync({ phase: 'busy', bid: null }); if (who >= 0) { await this.say(this.P4[who].name + '花 ' + high + ' 拍下' + c.name, 900); await this.build(this.P4[who], c, high,'竞拍购入'); } else await this.say(c.name + '没人要，先空着', 900);
  }
  // ---- 街闻 ----
  async news(p) {
    const E = this.E, P4 = this.P4, poor = this.last(), n = (this.evN = ((this.evN == null ? Math.floor(this.rnd() * 9) : this.evN) + 1) % 9), who = p.name + '翻到' + this.W.news, all = (title, opts) => this.poll(P4, 'pick', { ui: () => this.show(title, opts), ok: this.within(opts.length), bot: () => Math.floor(this.rnd() * opts.length) });
    this.cue('news'); if (this.act > 0 && this.rnd() < 0.3 && (await this.levy('news', who))) return; this.notePlay(p,this.W.news+' · '+[this.W.storm[0],'客商收货',this.W.extra[0],'空铺急招',this.W.blackout,this.W.feast[0],'串炮',this.W.elder[0],this.W.check][n]);
    if (n === 0) { await this.event('typhoon', who, this.W.storm[0], '加固，还是赌一把？'); const a = await all(this.W.storm[1], [{ k: '加固', art: 'plank', t: '花 80', s: '一定没事', v: 0, tile: -1 }, { k: '赌一把', art: 'dice', t: '不花钱', s: '一半机会掉一层', v: 0, tile: -1 }]); P4.forEach((q, i) => { if (a[i] === 0) this.gain(q, -80,'台风前加固'); }); const hit = this.rnd() < 0.5; await E.wait(600); if (hit) { const l = P4.filter((q, i) => a[i] === 1).map((q) => this.tall(-1).find((c) => c.own === q.i)).filter(Boolean); this.sync({ toast: this.W.storm[2] }); for (const c of l) await this.rainOn(c); if (!l.length) await this.rainOn(null); this.sync({ toast: '' }); } else await this.say(this.W.storm[3], 1300); }
    if (n === 1) { await this.event('trader', who, '客商来收货', '三样货各有 300，选同一样的人平分'); const G = this.W.goods.map((g) => g[0]), a = await all('备哪样货？越冷门越赚', G.map((g, i) => ({ k: g, art: this.W.goods[i][1], t: '', s: '一共 300', v: 0, tile: -1 }))); P4.forEach((q, i) => this.gain(q, Math.round(300 / a.filter((x) => x === a[i]).length / 10) * 10,'客商收货 · '+G[a[i]][0])); await this.say(G.map((g, i) => g + ' ' + a.filter((x) => x === i).length + ' 人').join('，'), 1700); }
    if (n === 2) { await this.event('lamps', who, this.W.extra[0], this.W.extra[1] + p.name + '定去哪'); const own = this.lots(p), l = own.length ? own : this.shuffle(Object.keys(this.G).filter((g) => g !== this.para)).slice(0, 3).map((g) => ({ g, k: this.G[g][0], pin: this.W.mark, t: '', s: '你在这没铺', v: 1, tile: this.street(g)[0].i })), i = await this.choose(p, this.W.extra[2], l); if (i >= 0) { this.para2 = l[i].g; this.para2End = this.turnNo + P4.length; await this.say(this.G[l[i].g][0] + '租金翻倍，持续一圈', 1200); } }
    if (n === 3) { const free = this.C.filter((c) => c.type === 'land' && c.own < 0); if (free.length) { const c = free[Math.floor(this.rnd() * free.length)]; this.notePlay(p,'街闻发起竞拍 · '+c.name,0,c); await this.event('vacant', who, '空铺急招', c.name + '马上竞价，三折起拍'); await this.auction(c, 0.3); } else { await this.event('feast', who, '街坊分红', '每人得 80'); P4.forEach((q) => this.gain(q, 80,'街坊分红')); await E.wait(700); } }
    if (n === 4) { const c = this.C.filter((q) => q.type === 'land' && q.own >= 0), t = c[Math.floor(this.rnd() * c.length)]; if (!t) { await this.event('feast', who, '街坊分红', '每人得 80'); P4.forEach((q) => this.gain(q, 80,'街坊分红')); await E.wait(700); return; } await this.event('dark', who, this.W.blackout, '还记得谁家在哪吗？'); this.dark = true; const r = await this.poll(P4, 'pick', { ui: async (x) => { const l = P4.length < 4 ? P4 : P4.filter((q) => q.i === t.own || q !== x).filter((q, i, z) => q.i === t.own || z.filter((y) => y.i !== t.own).indexOf(q) < 2), i = await this.show(t.name + '是谁的？', l.map((q) => ({ k: q.name, q, t: '', s: '', v: 0, tile: -1 }))); return i >= 0 ? l[i].i : -1; }, ok: this.within(4, true), bot: () => (this.rnd() < 0.5 ? t.own : -1) }); this.dark = false; P4.forEach((q, i) => { if (r[i] === t.own) this.gain(q, 60,'停电猜铺答对 · '+t.name,t); }); await this.say(t.name + '是' + P4[t.own].name + '的，答对得 60', 1400); }
    if (n === 5) { await this.event('feast', who, this.W.feast[0], '每人 60，身家最低的 150'); P4.forEach((q) => this.gain(q, q === poor ? 150 : 60,this.W.feast[0])); await E.wait(700); await this.deal(poor, 1, this.W.feast[1]); }
    if (n === 6) { const q = P4.filter((x) => x !== p).sort((a, b) => this.far[p.pos][b.pos] - this.far[p.pos][a.pos])[0]; await this.event('crackers', who, '炮仗铺清仓', this.fire ? '炮仗卖完了，送' + q.name + '一张牌' : '一挂串炮落到' + q.name + '身上'); if (!this.fire) this.fire = { who: q.i, n: 15 }; await this.deal(q, 1, '赔礼'); }
    if (n === 8) { await this.event('jail', who, this.W.check, p.name + '说不清去哪，请去警局坐坐'); await this.haul(p, 'jail'); }
    if (n === 7) { await this.event('porridge', who, this.W.elder[0], this.W.elder[1]); const l = P4.map((q) => ({ k: q.name, t: '', s: q.role, v: q === p ? 60 : 0, tile: -1, q })), pick = P4.length < 4 ? l : l.filter((x) => x.q === p || x.q !== P4[(p.i + 1) % 4]).slice(0, 3), i = await this.choose(p, this.W.elder[2], pick), q = pick[i].q; let n=100; for(const x of P4) if(x!==q) n+=await this.collect(x,30,'孝敬长辈 · '+q.name); this.gain(q, n, '当选长辈',null,q.name + '当了长辈，得 ' + n); await E.wait(1300); this.sync({ toast: '' }); }
  }
  lots(p) { return Object.keys(this.G).filter((g) => g !== this.para && this.street(g).some((c) => c.own === p.i)).map((g) => { const l = this.street(g).filter((c) => c.own === p.i), r = l.reduce((a, c) => a + this.rentAt(c, c.lv), 0); return { g, k: this.G[g][0], pin: this.W.mark, t: '租金翻倍', s: '你有 ' + l.length + ' 间', v: r, tile: l[0].i, tone: 'good' }; }).sort((a, b) => b.v - a.v).slice(0, 3); }
  // ---- 手牌 ----
  // 被牌指定的人：先看油纸伞，再看撑伞姑娘的本领
  async shielded(q) { const i = q.hand.indexOf('umbrella'); if (i < 0 && !(q.role === '撑伞姑娘' && q.guard)) { this.struck = true; return false; } this.notePlay(q,i>=0?'油纸伞挡下攻击':'角色技能挡下攻击'); if (i >= 0) q.hand.splice(i, 1); else q.guard = false; this.speak(q, 'guard', true, 0.2); this.cue('c_umbrella'); this.E.burst(this.E.P(q.x, q.y, 1), 20, ['#fff', '#ff8a72', q.bg]); await this.say(q.name + '撑开伞，挡掉了', 1200); q.say = ''; return true; }
  // 这张牌现在用出去有没有效果
  ready(p, id) { if (!this.extraReady(p,id)) return false; return { nail: this.count(p) > 0, work: this.C.some((c) => c.type === 'land' && c.own === p.i && c.lv < 3), lamp: this.lots(p).length > 0, stall: this.C.some((c) => c.type === 'land' && c.own === p.i), fire: !this.fire, fix: this.C.some((c) => c.type === 'land' && c.own >= 0 && c.own !== p.i && this.rentAt(c, c.lv) > 0), sweet: this.C.some((c) => c.type === 'land' && c.own === p.i && !c.sweet), tow: this.P4.some((q) => q !== p && this.mode(q) !== 'foot'), mom: this.P4.some((q) => q !== p && this.count(q) > 1), storm: this.tall(p.i).length > 0 }[id] !== false; }
  foes(p) { return this.P4.filter((q) => q !== p).map((q) => ({ q, k: q.name, pin: q.ch, t: '', s: '身家 ' + this.worth(q).toLocaleString('en-US'), v: this.worth(q) / 60, tile: q.pos })); }
  // 用一张牌。返回 false 表示取消，牌留着
  async cast(p, id) {
    const E = this.E, P = (q) => E.P(q.x, q.y, 0.9), K = this.kit()[id], mine = p.i === this.me; this.struck = false; const target = async (t) => { const l = this.foes(p), i = await this.choose(p, t, l, '收回'); return i < 0 ? null : l[i].q; }; this.playing = mine && id !== 'pool'; if (!this.playing) this.speak(p, 'act', false, 0.25); if (!mine) await this.reveal(id, { by: p.name + '打出' }, 1300); if (id === 'lamp') this.push('lamp', 0.06);
    if (!this.ready(p,id)) return false;
    if (K.local || id === 'stall' || id === 'nail') {
      if (!(await this.castLocal(p,id))) return false;
    }
    if (id === 'work') { const l = this.C.filter((c) => c.type === 'land' && c.own === p.i && c.lv < 3).map((c) => ({ c, lv: c.lv + 1, k: c.name, pin: '+', t: '免费一层', s: '租金涨到 ' + this.fare(c, c.lv + 1), v: this.fare(c, c.lv + 1), tile: c.i, tone: 'good' })).sort((a, b) => b.v - a.v).slice(0, 3), i = await this.choose(p, '给哪间加盖？', l, '收回'); if (i < 0) return false; await this.build(p, l[i].c, 0,K.name+'加盖'); }
    if (id === 'lamp') { const l = this.lots(p), i = await this.choose(p, this.W.where, l, '收回'); if (i < 0) return false; this.notePlay(p,K.name+' · '+this.G[l[i].g][0]); await this.parade(l[i].g); }
    if (id === 'swap') { const q = await target('和谁换位置？'); if (!q) return false; this.notePlay(p,K.name+' → '+q.name); if (!(await this.shielded(q))) { this.cue('c_swap'); const a = [p.x, p.y, p.pos], b = [q.x, q.y, q.pos]; await E.tween(900, (k) => { p.x = a[0] + (b[0] - a[0]) * k; p.y = a[1] + (b[1] - a[1]) * k; q.x = b[0] + (a[0] - b[0]) * k; q.y = b[1] + (a[1] - b[1]) * k; p.z = q.z = Math.sin(k * Math.PI) * 1.2; E.look(p.x, p.y, 0.4); }); p.pos = b[2]; q.pos = a[2]; this.notePlay(p,'换至'+this.C[p.pos].name,0,this.C[p.pos]); this.notePlay(q,'与'+p.name+'换位至'+this.C[q.pos].name,0,this.C[q.pos]); p.z = q.z = 0; } }

    if (id === 'fire') { const q = await target('串炮挂给谁？'); if (!q) return false; this.notePlay(p,K.name+' → '+q.name); if (!(await this.shielded(q))) { this.cue('c_fire'); this.fire = { who: q.i, n: 15 }; E.burst(P(q), 24, ['#e2382d', '#ffcf3f']); this.speak(q, 'fire', true, 0.25); q.mood = 'shock'; await E.wait(1100); q.say = q.mood = ''; } }
    if (id === 'fix') { const l = Object.keys(this.G).map((g) => { const z = this.street(g).filter((c) => c.own >= 0 && c.own !== p.i), r = z.reduce((a, c) => a + this.rentAt(c, c.lv), 0); return { g, k: this.G[g][0], pin: '修', t: '停收 ' + r, s: '到你下回合', v: r, tile: this.street(g)[0].i }; }).filter((q) => q.v > 0).sort((a, b) => b.v - a.v).slice(0, 3), i = await this.choose(p, this.W.fix[0], l, '收回'); if (i < 0) return false; this.notePlay(p,K.name+' · '+this.G[l[i].g][0]); this.shut[p.i] = l[i].g; this.struck = true; this.cue('c_fix'); await this.say(this.G[l[i].g][0] + this.W.fix[1], 1100); }
    if (id === 'pool') { this.cue('c_pool'); const r = [...this.P4].sort((a, b) => this.worth(b) - this.worth(a))[0]; let n = 0; for(const q of this.P4) if(q!==p) n+=await this.collect(q,q===r?120:40,'给'+p.name+'凑份子'); this.gain(p, n,K.name); await E.wait(900); await this.settle(); }
    if (id === 'mom') { const l = this.foes(p).filter((x) => this.count(x.q) > 1), i = await this.choose(p, this.M.id==='fuzhou'?'让谁遇上堵车？':'喊谁回家吃饭？', l, '收回'); if (i < 0) return false; const q = l[i].q; this.notePlay(p,K.name+' → '+q.name); if (!(await this.shielded(q))) { this.cue('c_mom'); q.small = true; this.speak(q, 'mom', true, 0.5); await E.wait(900); q.say = ''; } }
    if (id === 'sweet') { const l = this.C.filter((c) => c.type === 'land' && c.own === p.i && !c.sweet).map((c) => ({ c, k: c.name, pin: '香', t: '租 ' + this.fare(c, c.lv) * 2, s: '到你下回合', v: this.fare(c, c.lv), tile: c.i, tone: 'good' })).sort((a, b) => b.v - a.v).slice(0, 3), i = await this.choose(p, '哪间铺飘香？', l, '收回'); if (i < 0) return false; this.notePlay(p,K.name+' · '+l[i].c.name,0,l[i].c); l[i].c.sweet = p.i + 1; this.cue('c_sweet'); E.burst(E.P(l[i].c.plot[0], l[i].c.plot[1], 0.9), 26, ['#fff', '#d5f1dc', '#ffe08a'], 0.8); await E.wait(500); }
    if (id === 'storm') { const l = this.tall(p.i).slice(0, 3).map((c) => ({ c, k: c.name, pin: '吹', t: this.P4[c.own].name + '的', s: c.wall?'马鞍墙会抵挡':'掉一层', v: c.wall?10:this.value(c), tile: c.i })), i = await this.choose(p, this.W.storm[4], l, '收回'); if (i < 0) return false; this.notePlay(p,K.name+' → '+l[i].c.name,0,l[i].c); if (l[i].c.wall || !(await this.shielded(this.P4[l[i].c.own]))) await this.rainOn(l[i].c); }

    if (id === 'tow') { const l = this.foes(p).filter((x) => this.mode(x.q) !== 'foot').map((x) => ({ ...x, s: '开着' + this.rides()[x.q.ride].name, v: { bike: 20, scooter: 40, car: 60 }[x.q.ride] })), i = await this.choose(p, '拖走谁的车？', l, '收回'); if (i < 0) return false; const q = l[i].q; this.notePlay(p,K.name+' → '+q.name); if (!(await this.shielded(q))) { this.near(q); this.cue('c_tow'); await E.wait(500); await this.wreck(q, q.name + '的车被拖走了'); } }
    if (this.struck && id !== 'swap') await this.prank(p); this.tick(p, 'cards'); this.sync({ toast: '' }); return true;
  }
  // 电脑玩家：六成机会用一张牌
  async think(p) { await this.invest(p); const l = p.hand.filter((id) => this.kit()[id].now && this.ready(p, id)); const id = this.used === this.turnNo ? '' : this.cardBot(p,l); if (!id) return 0; const drop = () => p.hand.splice(p.hand.indexOf(id), 1); if (id === 'walk') { drop(); this.cue('c_walk', { wait: 0.3 }); this.speak(p, 'act', false, 0.25); this.tick(p, 'cards'); await this.reveal('walk', { by: p.name + '打出' }, 1000); return [1, 2, 3, 4, 5, 6].map((n) => [this.peek(p, n).v, n]).sort((a, b) => b[0] - a[0])[0][1]; } if (await this.cast(p, id)) drop(); this.sync(); return 0; }
  use(L) {
    if (this.state.phase !== 'roll' || this.used === this.turnNo) return; const p = this.self(); if (L.id === 'walk') { this.pre = -1; this.pins = [1, 2, 3, 4, 5, 6].map((n) => { const q = this.peek(p, n); return { i: n - 1, tile: q.tile, k: n, t: q.t, tone: q.tone, name: q.name }; }); this.frame4(this.pins.map((q) => this.C[q.tile]), p); this.setState({ phase: 'pick', look: null }); return; }
    this.answer(['use', L.id]);
  }
  // ---- 全员小戏：龙舟赛 ----
  async dragon() {
    if (this.wire || !this.auto) return this.dragon2(); const E = this.E, speed = E.rate; E.rate = 1; const R = (this.race = { pos: [0, 0, 0, 0], see: [0, 0, 0, 0], beat: [0, 0, 0, 0], end: [], cd: '', in: 0 }), sp = [0, 1, 2, 3].map(() => 0.0112 + this.rnd() * 0.0036); await this.event('dragon', '全员小戏', this.W.race[0], this.auto ? '拿起手机一起玩' : this.W.race[1]); E.tween(400, (k) => { R.in = k; }); this.sync({ phase: this.auto ? 'busy' : 'race', hud: false, book: null }); for (const t of ['3', '2', '1', this.W.race[3] + '！']) { R.cd = t; this.fx(t.length > 1 ? 'home' : 'tap'); await E.wait(520); } R.cd = ''; R.go = true;
    for (let i = 0; i < 130 && R.end.length < 4 && !E.dead; i++) { await E.wait(100); [0, 1, 2, 3].forEach((k) => { if (R.end.includes(k)) return; if (k || this.auto) { R.pos[k] += sp[k] * (0.6 + this.rnd() * 0.8); if (i % 3 === k % 3) R.beat[k] = E.t; } if (R.pos[k] >= 1) { R.pos[k] = 1; R.end.push(k); } }); }
    R.go = false; E.rate = speed; [0, 1, 2, 3].filter((k) => !R.end.includes(k)).sort((a, b) => R.pos[b] - R.pos[a]).forEach((k) => R.end.push(k)); this.sync({ phase: 'busy' }); E.burst([E.W * 0.5, E.H * 0.35], 60, ['#f7c842', '#fff', this.P4[R.end[0]].bg], 1.4); R.cd = this.P4[R.end[0]].name + '赢了'; this.fx(R.end[0] || this.auto ? 'bell' : 'win'); await E.wait(1500); await E.tween(350, (k) => { R.in = 1 - k; }); this.race = null; this.sync({ hud: true }); [150, 80, 40, 0].forEach((n, i) => { if (n) this.gain(this.P4[R.end[i]], n,this.W.race[0]+' · 第 '+(i+1)+' 名'); }); await this.deal(this.P4[R.end[3]], 1, '最后一名安慰奖');
  }
  row() { const R = this.race, k = this.me; if (!R || !R.go || R.end.includes(k)) return; R.pos[k] = Math.min(1, R.pos[k] + 0.026); R.beat[k] = this.E.t; this.fx('hop', Math.floor(R.pos[k] * 8)); this.buzz(8); if (R.at) this.E.burst([R.at[0] + (Math.random() - 0.5) * 16, R.at[1]], 5, this.W.dust || ['#fff', '#bfeaf0'], 0.45); }
  // 只用于单机示范，不写入正常开局、联机种子或存档。
  async practiceSale() {
    this.first=0; this.fresh=false; this.items={}; this.para='D';
    const [p,owner]=this.P4, target=this.C[1];
    Object.assign(target,{own:owner.i,lv:2});
    Object.assign(p,{pos:target.i,x:target.x,y:target.y,hand:['walk'],money:150});
    p.stk.tea=2;
    for(const i of [2,3,5]) Object.assign(this.C[i],{own:p.i,lv:i===2?2:1});
    this.startJournal(true); this.near(p); this.sync();
    await this.visit(p,target);
    this.run();
  }
  practiceStall() {
    this.first=0; this.fresh=false; this.items={}; this.para='D';
    const target=this.C.find(c=>c.name==='光禄坊');
    Object.assign(target,{own:1,lv:2}); this.stalls[1]=target.i;
    this.self().hand=['sweep','sail','calm','walk'];
    this.P4.slice(1).forEach((p,i)=>{
      const c=this.C[8+i*3]; Object.assign(p,{pos:c.i,x:c.x,y:c.y});
    });
    this.startJournal(true); this.drill=true;
    this.sync(); this.run();
  }
  deckView() {
    const s=this.state, reading=!!s.guide && this.M?.id==='fuzhou';
    if(!reading) return {reading:false,tabs:[],folio:[],sample:{}};
    const ids=['stall','sweep','stage','sail','peel','ferry','walk','jasmineTea','wall','storm','calm','umbrella','lamp','fix','sweet','work','fire','nail','tow','insure','mom','swap','pool','half'];
    const cards=this.catalog ||= ids.map(id=>{const f=this.face(id);return {id,name:f.name,ink:f.ink,kind:f.kind,desc:f.desc,counter:f.counter,pic:this.print(id)};});
    const filter=s.category||'全部', visible=cards.filter(c=>filter==='全部'||c.kind===filter);
    const sample=visible.find(c=>c.id===s.guide)||visible[0];
    return {reading:true,sample,exitLabel:this.deckIntro?'进入对局':'收起',
      exitDeck:()=>{this.setState({guide:null}); if(this.deckIntro){this.deckIntro=false;this.run();}},
      tabs:['全部','走位','护身','生财','整人'].map(name=>({name,active:String(name===filter),tap:()=>this.setState({category:name,guide:'first'})})),
      folio:visible.map(c=>({...c,active:String(c===sample),tap:()=>this.setState({guide:c.id})}))};
  }
  renderVals() {
    const s = this.state, ph = s.phase, E = this.E, L = s.look, canBook = ph !== 'race' && ph !== 'over' && ph !== 'catch' && ph !== 'toy' && ph !== 'shop' && ph !== 'sale', openBook = !!s.book && canBook;
    return {
      drill:this.drill && ph==='roll' && !L && !openBook && this.turnNo===1 && this.used!==1, ...this.deckView(), canStudy:this.M?.id==='fuzhou',openDeck:()=>this.setState({guide:'stall',category:'全部'}), selling:ph==='sale', sale:s.sale||{rows:[]},
      walkLabel:this.M?.id==='fuzhou'?'坊巷抄近路':'抄近道', ...this.castView(s), gem: { book: this.gem('book'), fast: this.gem(E && E.rate === 2 ? 'play' : 'fast'), zoom: this.gem('zoom'), full: this.gem('full'), home: this.gem('home'), ear: this.gem(this.snd && this.snd.off ? 'hush' : 'sound'), coin: this.gem('coin') }, mug: s.mug || '', hold: this.hold, people: s.people, cards: s.cards, show: s.show || { art: [] }, showCard: !!s.show && !openBook && !s.peep, showPic: !!(s.show && s.show.pic), showArt: !(s.show && s.show.pic), overPic: !!(s.over && s.over.pic), hud: s.hud, sheet: s.sheet || { rows: [] }, toast: s.toast, title: s.title, opts: s.opts, skip: s.skip, drain: s.ms + 'ms', bid: s.bid || { bars: [] }, book: openBook ? this.ledger() : { many: '', streets: [], folk: [], tea: [] }, ...this.peepView(openBook || (s.hud && !s.over && !this.auto) ? s.peep : null), over: s.over || { list: [], gap: '', turn: '' }, overGap: !!(s.over && s.over.gap), overTurn: !!(s.over && s.over.turn), look: L || { art: [] }, deedAt: (el) => { this.deedCv = el; if (el) this.drawDeed(); }, fast: E && E.rate === 2 ? '1×' : '2×',
      canRoll: ph === 'roll' && !L, showHand: ph === 'roll' && !L, showLook: ph === 'roll' && !!L, showSheet: !!s.sheet, showToast: !!s.toast && ph !== 'choose' && ph !== 'bid', picking: ph === 'pick', choosing: ph === 'choose', timed: s.ms > 0, canSkip: !!s.skip, canMore: !!s.more, solo: s.solo || '', pics: s.pics || '', hasMap: !!this.city3d, hush: String(!!this.quiet && this.quiet()), loud: !!this.snd, quietly: () => this.quietly(), still: String(!!this.snd && this.snd.off), ear: this.snd && this.snd.off ? '静音' : '声音', mute: () => this.mute && this.mute(), mapOn: String(!!this.mapOpen), seeMap: () => { this.mapOpen = !this.mapOpen; this.setState({}); }, today: this.ACT ? this.ACT[this.act].n + (this.isNight(this.round) ? ' 夜里' : ' 白天') + '，' + Math.min(this.ROUNDS, this.round) + '/' + this.ROUNDS + ' 轮' : '', more: s.more, next3: () => this.answer(-2), hurry: () => { if (performance.now() - this.cardAt > 450) this.fastCard = true; }, tapOn: !this.auto, toastAt: ph === 'roll' && !L && !this.auto ? 'up' : 'low', showBid: ph === 'bid' && !!s.bid, racing: ph === 'race', rowT: this.W ? this.W.race[3] : '', showBook: openBook && s.tab !== 'tea', showTea: openBook && s.tab === 'tea', tabA: () => this.setState({ tab: 'street' }), tabB: () => this.setState({ tab: 'tea' }), shelf: s.shelf || { goods: [] }, showShelf: ph === 'shop' && !!s.shelf, leave: () => this.answer(-1), quest: s.quest || {}, showQuest: !!s.quest && s.hud, side: (this.facing || '@@MODE@@') + (this.roomy ? ' roomy' : '') + (ph === 'choose' || ph === 'pick' ? ' asking' : ''), canFull: !this.auto && !!document.fullscreenEnabled, big: this.zoom && Math.abs(this.zoom / this.ZOOM - 1) > 0.08 ? '还原' : '放大', magnify: () => this.magnify(), full: () => { const f = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (f && f.catch) f.catch(() => {}); }, showOver: !!s.over, canAgain: ph === 'over',
      canUse: !!(L && L.can && L.ok && this.used !== this.turnNo), cannot: !!L && !(L.can && L.ok && this.used !== this.turnNo), why: !L ? '' : L.id === 'umbrella' || L.id === 'insure' ? '会自动生效，不用点' : !L.can ? '付租时会问你用不用' : this.used === this.turnNo ? '每回合只能用一张' : L.id === 'fire' ? '街上已经有一挂了' : '现在没有能用的地方',
      roll: () => { this.setState({ sheet: null }); this.answer(['roll']); }, yes: () => this.answer({ ok: true }), no: () => this.answer({ ok: false }), pass: () => this.answer(-1), again: () => (this.wire ? this.wire.again() : this.answer(true)), againT: this.wire ? '回房间' : '再来一局', row: () => this.row(),
      use: () => this.use(L), unlook: () => this.setState({ look: null }), bidA: () => this.offer && this.offer(20), bidB: () => this.offer && this.offer(60), bidC: () => this.offer && this.offer(0), clock: s.clock || '', showClock: !!s.clock, canFast: !this.wire, outBook: (e) => { if (e.target === e.currentTarget) this.setState({ book: null, peep: null }); }, openBook: () => { if (s.book || canBook) this.setState({ book: s.book ? null : true, peep: null }); }, rate: () => { E.rate = E.rate === 2 ? 1 : 2; this.setState({}); },
      dots: [1, 2, 3, 4, 5, 6].map((n) => { const k = this.P4 ? this.peek(this.self(), n) : {}; return { n, pic: ph === 'pick' && k.tile >= 0 && this.picture ? this.picture({ tile: k.tile }) : '', soft: ph === 'pick' ? this.tint(k) : '', s: (k.s || '').replace(/炮甩给.+/, '甩炮'), t: k.t, ink: k.tone === 'bad' ? '#c5302a' : k.tone === 'good' ? '#17784a' : '#3b1705', go: () => { this.pins = []; this.answer(['pick', n]); } }; }), back: () => { this.pins = []; this.near(this.self()); this.setState({ phase: 'roll' }); }
    };
  }
