  // 福州麻将单机：你对三家电脑。规则出处见 docs/research/福州麻将规则.md。
  // 座位逆时针：0 你，1 下家小林（右），2 对家大伟（上），3 上家老陈（左）
  // 牌：1w 万、1t 筒、1s 索；花牌 1z–7z 东南西北中发白各四张，1h–8h 春夏秋冬梅兰竹菊各一张
  constructor(props) {
    super(props);
    const list = (s) => s.split(' ');
    this.KIND = ['w', 't', 's'].flatMap((s) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => n + s));
    this.FLOWER = [...[1, 2, 3, 4, 5, 6, 7].map((n) => n + 'z'), ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => n + 'h')];
    this.NAME = ['你', '小林', '大伟', '老陈'];
    this.GOLD = '5t'; this.dealer = null; this.streak = 0; this.points = [0, 0, 0, 0]; this.rest = [];
    // 样稿的开场：正好有吃、碰、胡可选
    const hand = list('5t 2w 3w 4w 7w 8w 3t 4t 5s 6s 6s 7s 8s'), pools = [list('1w 9t 2s 9s 5w 7t 9s'), list('2t 8t 3s 4s 6w 1t'), list('1t 9t 1w 2t 8t 9s 4s'), list('9t 1w 7t 2s 5w 8t 6s')];
    const flowers = [list('1z 3h'), list('2z 5z'), list('5h'), list('6z 1h 7h')], deck = this.deck();
    [...hand, '9w', '9w', '9w', this.GOLD, ...pools.flat(), ...flowers.flat()].forEach((c) => { const i = deck.indexOf(c); if (i >= 0) deck.splice(i, 1); });
    const plain = deck.filter((c) => !this.isFlower(c)).splice(0, 48); plain.forEach((c) => deck.splice(deck.indexOf(c), 1));
    this.state = {
      ...this.blank(), phase: 'claim', asked: 0, turn: 3, last: '6s', from: 3, hands: [hand, plain.slice(0, 16), plain.slice(16, 32), plain.slice(32)], pools, flowers, wall: deck.slice(0, 62),
      sets: [[{ kind: 'peng', tiles: list('9w 9w 9w') }], [], [], []], can: { hu: false, peng: true, kong: false, chi: [['5s', '7s'], ['7s', '8s']] }
    };
  }
  componentWillUnmount() { clearTimeout(this.timer); }
  later(ms, fn) { clearTimeout(this.timer); this.timer = setTimeout(fn, ms); }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  isFlower(c) { return c[1] === 'z' || c[1] === 'h'; }
  deck() { return this.shuffle([...this.KIND, ...this.FLOWER.slice(0, 7)].flatMap((k) => [k, k, k, k]).concat(this.FLOWER.slice(7))); }
  blank() {
    const four = () => [[], [], [], []];
    return { phase: 'wait', hands: four(), sets: four(), flowers: four(), pools: four(), calls: ['', '', '', ''], goldOut: [false, false, false, false], passed: four(), asked: -1, can: null, offer: null, last: '', from: -1, rob: false, sel: -1, chi: false, drawn: false, fresh: false, final: false, over: null };
  }
  sorted(hand) { const all = [...this.KIND, ...this.FLOWER], o = (c) => (c === this.GOLD ? -1 : all.indexOf(c)); return [...hand].sort((a, b) => o(a) - o(b)); }
  swap(list, k, value) { return list.map((x, i) => (i === k ? value : x)); }
  call(who, text) { return this.swap(['', '', '', ''], who, text); }
  without(hand, tiles) { const left = [...hand]; tiles.forEach((c) => left.splice(left.indexOf(c), 1)); return left; }
  count(hand, c) { return hand.filter((x) => x === c).length; }

  // ---- 开局：发牌、分轮补花、开金、问谁抢金 ----
  deal() {
    clearTimeout(this.timer); if (this.dealer == null) this.dealer = Math.floor(Math.random() * 4);
    // 牌墙末尾是牌头，正常摸牌从这里拿；开头是牌尾，补花、补杠和开金从这里拿
    const wall = this.deck(), hands = [0, 1, 2, 3].map((k) => wall.splice(0, k === this.dealer ? 17 : 16)); this.GOLD = '';
    this.newRound(); this.setState({ ...this.blank(), wall, turn: this.dealer, hands: hands.map((h) => this.sorted(h)) }); this.later(900, () => this.bloom());
  }
  bloom() {
    const s = this.state; if (!s.hands.flat().some((c) => this.isFlower(c))) return this.open();
    const wall = [...s.wall], hands = [...s.hands], flowers = [...s.flowers], calls = ['', '', '', ''];
    [0, 1, 2, 3].map((d) => (this.dealer + d) % 4).forEach((k) => {
      const out = hands[k].filter((c) => this.isFlower(c)); if (!out.length) return;
      flowers[k] = [...flowers[k], ...out]; hands[k] = this.sorted([...hands[k].filter((c) => !this.isFlower(c)), ...wall.splice(0, out.length)]); calls[k] = '补花 ' + out.length + ' 张';
    });
    this.setState({ wall, hands, flowers, calls }); this.later(950, () => this.bloom());
  }
  open() {
    const wall = [...this.state.wall], mine = [...this.state.flowers[this.dealer]]; let tile = wall.shift();
    while (this.isFlower(tile)) { mine.push(tile); tile = wall.shift(); }
    this.GOLD = tile; this.setState({ wall, flowers: this.swap(this.state.flowers, this.dealer, mine), hands: this.state.hands.map((h) => this.sorted(h)), calls: ['', '', '', ''], opening: true });
    this.later(1300, () => { this.setState({ opening: false }); this.rush(); });
  }
  // 次序：天胡、起手三金倒、闲家抢金（庄家下家先）、庄家抢金
  rush() {
    const { hands } = this.state, D = this.dealer, order = [1, 2, 3].map((d) => (D + d) % 4), list = [];
    if (this.shape(hands[D])) list.push({ who: D, as: '天胡', hand: hands[D] });
    [D, ...order].forEach((k) => { if (this.count(hands[k], this.GOLD) === 3) list.push({ who: k, as: '三金倒', hand: hands[k] }); });
    order.forEach((k) => { if (this.shape([...hands[k], this.GOLD])) list.push({ who: k, as: '抢金', hand: [...hands[k], this.GOLD] }); });
    const drop = hands[D].find((c) => c !== this.GOLD && this.shape([...this.without(hands[D], [c]), this.GOLD])); if (drop) list.push({ who: D, as: '抢金', drop, hand: [...this.without(hands[D], [drop]), this.GOLD] });
    this.rushNext(list);
  }
  rushNext(list) {
    const one = list[0]; if (!one) { this.setState({ phase: 'wait', offer: null, drawn: true, fresh: true }); return this.act(this.dealer); }
    const go = () => { if (one.drop) this.setState({ pools: this.swap(this.state.pools, one.who, [one.drop]) }); this.win(one.who, one.hand, { as: one.as }); };
    if (this.vacant === one.who) return this.later(300, () => this.rushNext(list)); if (this.bot(one.who)) return go();
    this.setState({ phase: 'offer', asked: one.who, offer: { ask: { 天胡: '起手就成牌了', 三金倒: '起手三张金，不用成牌也能胡', 抢金: '加上翻出来的金，你就成牌了' }[one.as], yes: one.as, go, no: () => this.rushNext(list.filter((x) => x.who !== one.who)) } });
  }

  // ---- 胡牌判定 ----
  // tiles 里没有金，g 是能当百搭的金有几张；pair 表示还要不要一对将
  split(tiles, g, pair) {
    const c = Array(27).fill(0); tiles.forEach((t) => c[this.KIND.indexOf(t)]++);
    const sets = (g) => {
      const i = c.findIndex((n) => n > 0); if (i < 0) return g % 3 === 0;
      const n = Math.min(3, c[i]);
      if (3 - n <= g) { c[i] -= n; const ok = sets(g - 3 + n); c[i] += n; if (ok) return true; }
      const suit = Math.floor(i / 9) * 9;
      for (let a = Math.max(suit, i - 2); a <= Math.min(i, suit + 6); a++) {
        const run = [a, a + 1, a + 2], own = run.filter((k) => c[k] > 0), lack = 3 - own.length; if (lack > g) continue;
        own.forEach((k) => c[k]--); const ok = sets(g - lack); own.forEach((k) => c[k]++); if (ok) return true;
      }
      return false;
    };
    if (!pair) return sets(g);
    if (g >= 2 && sets(g - 2)) return true;
    for (let i = 0; i < 27; i++) { const n = Math.min(2, c[i]); if (!n || 2 - n > g) continue; c[i] -= n; const ok = sets(g - 2 + n); c[i] += n; if (ok) return true; }
    return false;
  }
  // 能胡就返回最值钱的牌型：金龙（三张金自成一组）、金雀（两张金做将）、胡
  shape(hand) {
    if (hand.length % 3 !== 2) return '';
    const rest = hand.filter((c) => c !== this.GOLD), g = hand.length - rest.length;
    if (g === 3 && this.split(rest, 0, true)) return '金龙';
    if (g >= 2 && this.split(rest, g - 2, false)) return '金雀';
    return this.split(rest, g, true) ? '胡' : '';
  }
  wins(hand) { return !!this.shape(hand); }
  // 结算时把胡的牌一组一组摆开：每组几张牌，金补在它顶替的位置上。不成牌（三金倒）就原样一排
  lay(hand) {
    const c = Array(27).fill(0), rest = hand.filter((x) => x !== this.GOLD), total = hand.length - rest.length, G = this.GOLD, shape = this.shape(hand); rest.forEach((t) => c[this.KIND.indexOf(t)]++);
    const same = (i, n, size) => [...Array(n).fill(this.KIND[i]), ...Array(size - n).fill(G)];
    const sets = (g) => {
      const i = c.findIndex((n) => n > 0); if (i < 0) return g % 3 ? null : Array.from({ length: g / 3 }, () => [G, G, G]);
      const n = Math.min(3, c[i]); if (3 - n <= g) { c[i] -= n; const more = sets(g - 3 + n); c[i] += n; if (more) return [same(i, n, 3), ...more]; }
      const suit = Math.floor(i / 9) * 9;
      for (let a = Math.max(suit, i - 2); a <= Math.min(i, suit + 6); a++) {
        const run = [a, a + 1, a + 2], own = run.filter((k) => c[k] > 0), lack = 3 - own.length; if (lack > g) continue;
        own.forEach((k) => c[k]--); const more = sets(g - lack); own.forEach((k) => c[k]++); if (more) return [run.map((k) => (own.includes(k) ? this.KIND[k] : G)), ...more];
      }
      return null;
    };
    if (!shape) return [this.sorted(hand)];
    if (shape === '金雀') return [...sets(total - 2), [G, G]];
    const spare = shape === '金龙' ? 0 : total, dragon = shape === '金龙' ? [[G, G, G]] : [];
    for (let i = 0; i < 27; i++) { const n = Math.min(2, c[i]); if (!n || 2 - n > spare) continue; c[i] -= n; const more = sets(spare - 2 + n); c[i] += n; if (more) return [...more, ...dragon, same(i, n, 2)]; }
    return [this.sorted(hand)];
  }
  waits(hand) { return this.KIND.filter((k) => this.wins([...hand, k])); }
  // 闲金：拿开一张金剩下的已经成组，摸什么都能胡，所以别人打的不能胡
  idle(hand) { const rest = hand.filter((c) => c !== this.GOLD), g = hand.length - rest.length; return g > 0 && this.split(rest, g - 1, false); }
  // 别人打出（或补杠）这张，这家能不能胡：0 不能，1 能，2 能胡成金雀、金龙，优先
  canHu(who, tile) {
    const s = this.state, hand = s.hands[who]; if (tile === this.GOLD || s.goldOut[who] || s.passed[who].includes(tile)) return 0;
    const got = this.shape([...hand, tile]); if (!got) return 0;
    return got !== '胡' ? 2 : this.idle(hand) ? 0 : 1;
  }
  selfWin(who) { const hand = this.state.hands[who]; return this.state.drawn ? (this.wins(hand) ? '胡' : this.count(hand, this.GOLD) === 3 ? '三金倒' : '') : ''; }
  chis(who, tile) {
    const hand = this.state.hands[who], n = +tile[0], q = tile[1]; if (tile === this.GOLD) return [];
    return [[n - 2, n - 1], [n - 1, n + 1], [n + 1, n + 2]].filter(([a, b]) => a > 0 && b < 10).map((p) => p.map((v) => v + q)).filter((p) => p.every((c) => c !== this.GOLD && hand.includes(c)));
  }
  // 自己回合能开的杠：手里四张（暗杠），或碰过的又摸到第四张（补杠）
  kongs(who) {
    const s = this.state, hand = s.hands[who]; if (!s.drawn || s.final || this.left() < 1) return [];
    return [...new Set(hand)].filter((c) => c !== this.GOLD && this.count(hand, c) === 4).map((tile) => ({ kind: 'hidden', tile })).concat(s.sets[who].filter((m) => m.kind === 'peng' && hand.includes(m.tiles[0])).map((m) => ({ kind: 'add', tile: m.tiles[0] })));
  }

  // ---- 牌墙 ----
  // 凑齐四张一样的字牌、春夏秋冬、梅兰竹菊，各算一套
  suites(flowers) { return [1, 2, 3, 4, 5, 6, 7].filter((n) => this.count(flowers, n + 'z') === 4).length + ['1234', '5678'].filter((q) => [...q].every((n) => flowers.includes(n + 'h'))).length; }
  // 还能摸几张：牌尾留 18 张（连同翻出的金），每个明杠多留 1，暗杠和成套的花多留 2
  left(s = this.state) {
    const kongs = s.sets.flat().reduce((n, m) => n + ({ open: 1, add: 1, hidden: 2 }[m.kind] || 0), 0);
    return Math.max(0, s.wall.length - 17 - kongs - 2 * s.flowers.reduce((n, f) => n + this.suites(f), 0));
  }
  next(who) {
    const n = this.left(); if (!n) return this.draw(); if (n <= 4) return this.finale(who, n);
    this.setState({ turn: who, phase: 'wait', rob: false, calls: ['', '', '', ''] }); this.pull(who, false);
  }
  // 摸一张；是花就亮出来，从牌尾再补
  pull(who, tail) {
    const s = this.state, wall = [...s.wall], tile = tail ? wall.shift() : wall.pop(), flower = this.isFlower(tile), hand = [...this.sorted(s.hands[who]), tile];
    this.setState({ wall, turn: who, phase: 'wait', hands: this.swap(s.hands, who, hand), drawn: true, passed: this.swap(s.passed, who, []), calls: this.call(who, flower ? '补花 ' + this.face(tile).name : '') });
    if (!flower) return this.act(who);
    this.later(800, () => { const q = this.state; this.setState({ hands: this.swap(q.hands, who, hand.slice(0, -1)), flowers: this.swap(q.flowers, who, [...q.flowers[who], tile]) }); this.pull(who, true); });
  }
  act(who) { if (this.bot(who)) this.later(750, () => this.think(who)); else this.setState({ phase: 'discard', turn: who, sel: -1, can: null, chi: false }); }
  // 站起来时，正等你拿主意的那一步由替你的人接着走
  handOver(who = this.me) {
    const s = this.state; if ((s.phase === 'discard' ? s.turn : s.asked) !== who) return; const { phase, offer, can, chi } = s, go = { discard: () => this.think(who), offer: () => offer.go(), claim: () => (can.hu ? this.win(who, [...s.hands[who], s.last], { from: s.from, rob: s.rob }) : this.settle(this.rest)) }[phase]; if (!go) return;
    this.held = { phase, offer, can, chi }; this.setState({ phase: 'wait', offer: null, can: null, chi: false, sel: -1 });
    this.later(800, () => this.seated(who, () => { this.held = null; go(); }, (ms, fn) => this.later(ms, fn)));
  }
  // 又坐回来：还等着的那一步原样交还给你
  takeOver() { if (!this.held) return; clearTimeout(this.timer); this.setState(this.held); this.held = null; }
  look(k) { this.me = k; this.setState({ sel: -1 }); }
  // 最后几张：每人摸一张，不出牌、不吃碰杠，能胡就算自摸
  finale(who, n, i = 0) {
    if (i === n) return this.draw();
    const k = (who + i) % 4, wall = [...this.state.wall], tile = wall.pop(), flower = this.isFlower(tile);
    this.setState({ wall, final: true, phase: 'wait', turn: k, last: '', rob: false, drawn: true, calls: this.call(k, '摸到' + (k !== this.me && !flower ? '一张' : this.face(tile).name)), ...(flower ? { flowers: this.swap(this.state.flowers, k, [...this.state.flowers[k], tile]) } : { hands: this.swap(this.state.hands, k, [...this.sorted(this.state.hands[k]), tile]) }) });
    const on = () => this.finale(who, n, i + 1), got = !flower && this.selfWin(k), go = () => this.win(k, this.state.hands[k]);
    if (got && !this.bot(k)) return this.setState({ phase: 'offer', asked: k, offer: { ask: '最后一张摸到' + this.face(tile).name, yes: got, go, no: on } });
    this.later(1000, got ? go : on);
  }

  // ---- 电脑 ----
  think(who) {
    if (!this.bot(who)) return this.act(who); if (this.vacant === who) return this.later(300, () => this.think(who)); const s = this.state, hand = s.hands[who]; if (this.selfWin(who)) return this.win(who, hand);
    const kong = this.kongs(who).find((q) => { const rest = hand.filter((c) => c !== q.tile); return q.kind === 'add' || !this.waits(this.without(hand, [q.tile])).length || this.waits(rest).length; });
    if (kong && Math.random() < 0.9) return this.kong(who, kong);
    this.drop(who, this.worst(hand));
  }
  // 最没用的那张：先看打掉哪张能听得最多，否则打最孤的。金不打
  worst(hand) {
    let best = -1, most = 0; const seen = new Set();
    hand.forEach((c, i) => { if (c === this.GOLD || seen.has(c)) return; seen.add(c); const n = this.waits(hand.filter((_, k) => k !== i)).length; if (n > most) { most = n; best = i; } }); if (best >= 0) return best;
    const near = (c, d) => hand.filter((x) => x[1] === c[1] && +x[0] === +c[0] + d).length, use = hand.map((c, i) => (c === this.GOLD ? 99 : (near(c, 0) - 1) * 3 + (near(c, 1) + near(c, -1)) * 2 + near(c, 2) + near(c, -2) - (+c[0] === 1 || +c[0] === 9 ? 0.6 : 0) + Math.random() * 0.5));
    return use.indexOf(Math.min(...use));
  }

  // ---- 出牌，问其他三家要不要 ----
  drop(who, i) {
    const s = this.state, hand = [...s.hands[who]], tile = hand.splice(i, 1)[0];
    this.setState({ hands: this.swap(s.hands, who, this.sorted(hand)), pools: this.swap(s.pools, who, [...s.pools[who], tile]), last: tile, from: who, turn: who, phase: 'wait', sel: -1, drawn: false, fresh: false, rob: false, calls: ['', '', '', ''], goldOut: tile === this.GOLD ? this.swap(s.goldOut, who, true) : s.goldOut });
    this.later(700, () => this.ask(who, tile));
  }
  throwOut(i) { this.order('drop', this.state.hands[this.me][i]); }
  // 真人的每一步都走这里，联机时由服务器调用。不该他走、走法不成立就不理，返回假
  order(kind, data, who = this.me) {
    const s = this.state, hand = s.hands[who], { can } = s; if ((s.phase === 'discard' ? s.turn : s.asked) !== who || !['discard', 'claim', 'offer'].includes(s.phase)) return false;
    const kong = s.phase === 'discard' && kind === 'kong' && this.kongs(who).find((q) => q.tile === data), go = {
      discard: { drop: hand.includes(data) && (() => this.drop(who, hand.lastIndexOf(data))), hu: kind === 'hu' && this.selfWin(who) && (() => this.win(who, hand)), kong: kong && (() => this.kong(who, kong)) },
      claim: can && { pass: () => this.pass(), hu: can.hu && (() => this.win(who, [...hand, s.last], { from: s.from, rob: s.rob })), peng: can.peng && (() => this.claim(who, 'peng', [s.last, s.last])), open: can.kong && (() => this.claim(who, 'open', [s.last, s.last, s.last])), chi: Number.isInteger(data) && can.chi[data] && (() => this.claim(who, 'chi', can.chi[data])) },
      offer: { yes: () => s.offer.go(), no: () => s.offer.no() }
    }[s.phase][kind];
    if (!go) return false; go(); return true;
  }
  // 先胡（金雀、金龙优先，再按座次），再碰杠，最后下家吃
  ask(from, tile) {
    const { hands } = this.state, order = [1, 2, 3].map((d) => (from + d) % 4), steps = this.hus(order, tile);
    if (tile !== this.GOLD) {
      const pair = order.find((k) => this.count(hands[k], tile) > 1); if (pair !== undefined && (!this.bot(pair) || this.vacant === pair) || (pair !== undefined && Math.random() < 0.6)) steps.push({ who: pair, act: 'peng' });
      if (this.chis(order[0], tile).length && (!this.bot(order[0]) || this.vacant === order[0] || Math.random() < 0.35)) steps.push({ who: order[0], act: 'chi' });
    }
    this.after = () => this.next((from + 1) % 4); this.settle(steps);
  }
  hus(order, tile) { return order.map((who) => ({ who, act: 'hu', worth: this.canHu(who, tile) })).filter((x) => x.worth).sort((a, b) => b.worth - a.worth); }
  settle(steps) {
    const step = steps[0], { last, from, hands, rob } = this.state; if (!step) return this.after();
    const { who } = step; if (this.vacant === who) return this.later(300, () => this.settle(steps));
    if (!this.bot(who)) {
      const have = (act) => steps.some((x) => x.who === who && x.act === act), peng = have('peng'), taken = steps.some((x) => x.who !== who && x.act === 'peng');
      this.rest = steps.filter((x) => x.who !== who); return this.setState({ phase: 'claim', asked: who, chi: false, can: { hu: have('hu'), peng, kong: peng && this.count(hands[who], last) === 3, chi: have('chi') && !taken ? this.chis(who, last) : [] } });
    }
    if (step.act === 'hu') return this.win(who, [...hands[who], last], { from, rob });
    if (step.act === 'chi') return this.claim(who, 'chi', this.chis(who, last)[0]);
    const three = this.count(hands[who], last) === 3; this.claim(who, three ? 'open' : 'peng', three ? [last, last, last] : [last, last]);
  }
  pass() { const s = this.state; if (s.can && s.can.hu) this.setState({ passed: this.swap(s.passed, s.asked, [...s.passed[s.asked], s.last]) }); this.setState({ phase: 'wait', chi: false, can: null }); this.settle(this.rest); }
  // 吃 chi、碰 peng、明杠 open
  claim(who, kind, tiles) {
    const s = this.state, set = { kind, tiles: this.sorted([...tiles, s.last]) };
    this.setState({ hands: this.swap(s.hands, who, this.without(s.hands[who], tiles)), pools: this.swap(s.pools, s.from, s.pools[s.from].slice(0, -1)), sets: this.swap(s.sets, who, [...s.sets[who], set]), last: '', turn: who, phase: 'wait', chi: false, can: null, sel: -1, drawn: false, calls: this.call(who, { chi: '吃', peng: '碰', open: '杠' }[kind] + this.face(s.last).name) });
    if (kind === 'open') return this.later(900, () => this.pull(who, true));
    if (this.bot(who)) this.later(1000, () => (this.bot(who) ? this.drop(who, this.worst(this.state.hands[who])) : this.act(who))); else this.act(who);
  }
  kong(who, { kind, tile }) {
    const s = this.state, hidden = kind === 'hidden', sets = hidden ? [...s.sets[who], { kind, tiles: [tile, tile, tile, tile] }] : s.sets[who].map((m) => (m.kind === 'peng' && m.tiles[0] === tile ? { kind, tiles: [tile, tile, tile, tile] } : m));
    this.setState({ hands: this.swap(s.hands, who, this.sorted(this.without(s.hands[who], hidden ? [tile, tile, tile, tile] : [tile]))), sets: this.swap(s.sets, who, sets), phase: 'wait', turn: who, sel: -1, drawn: false, fresh: false, calls: this.call(who, hidden ? '暗杠' : '补杠' + this.face(tile).name) });
    this.after = () => { this.setState({ last: '', rob: false }); this.pull(who, true); }; if (hidden) return this.later(1000, this.after);
    // 补杠可以被抢，暗杠不行
    this.setState({ last: tile, from: who, rob: true }); this.later(1000, () => this.settle(this.hus([1, 2, 3].map((d) => (who + d) % 4), tile)));
  }

  // ---- 结算 ----
  // 每家付（底 5 + 花 + 杠 + 金 + 连庄）× 倍数 + 奖分；同时有几项奖分只取最高的
  score(who, hand, { as = '', self = true } = {}) {
    const s = this.state, flowers = s.flowers[who], kong = s.sets[who].reduce((n, m) => n + ({ open: 1, add: 1, hidden: 2 }[m.kind] || 0), 0), gold = this.count(hand, this.GOLD), shape = this.shape(hand), extra = [];
    if (!kong && flowers.length < 2) extra.push(flowers.length ? ['一张花', 15] : ['无花无杠', 30]);
    if (as === '天胡' || as === '抢金') extra.push([as, 30]);
    if (self && as !== '抢金' && gold === 3) extra.push(['三金倒', 40]);
    if (shape === '金雀') extra.push([shape, 60]); if (shape === '金龙') extra.push([shape, 120]);
    const [title, bonus] = extra.sort((a, b) => b[1] - a[1])[0] || ['', 0], flower = flowers.length + 2 * this.suites(flowers), base = 5 + flower + kong + gold, times = self || bonus ? 2 : 1;
    const pays = [0, 1, 2, 3].map((k) => (k === who ? 0 : -((base + (k === this.dealer || who === this.dealer ? this.streak : 0)) * times + bonus))); pays[who] = -pays.reduce((a, b) => a + b, 0);
    return { flower, flowers: flowers.length, kong, gold, base, times, title, bonus, pays };
  }
  win(who, hand, { from = -1, rob = false, as = '' } = {}) {
    clearTimeout(this.timer); let s = this.state; const self = from < 0, tile = hand[hand.length - 1], name = this.face(tile).name; if (!as && self && s.fresh) as = '天胡';
    // 被抢的杠不算数，退回碰；胡走的牌从河里拿掉
    if (rob) this.setState({ sets: this.swap(s.sets, from, s.sets[from].map((m) => (m.kind === 'add' && m.tiles[0] === tile ? { kind: 'peng', tiles: m.tiles.slice(1) } : m))) }); else if (!self) this.setState({ pools: this.swap(s.pools, from, s.pools[from].slice(0, -1)) });
    const sum = this.score(who, hand, { as, self }), how = as || (!self ? (rob ? '抢' + this.NAME[from] + '的杠，胡' : '胡了' + this.NAME[from] + '打的') + name : this.wins(hand) ? '自摸' + name : '拿齐三张金');
    this.end({ who, from, tile: as === '天胡' || how === '拿齐三张金' ? '' : tile, big: this.NAME[who] + '胡了', text: how + (sum.title && sum.title !== as ? '，' + sum.title : ''), hand: this.sorted(hand), dealer: this.dealer, streak: this.streak, ...sum });
  }
  draw() { this.end({ who: null, big: '流局', text: '能摸的牌摸完了，不算分', dealer: this.dealer, streak: this.streak, pays: [0, 0, 0, 0] }); }
  // 庄家胡了或流局就接着坐庄，否则轮到下家
  end(over) {
    clearTimeout(this.timer); this.held = null; this.points = this.points.map((n, k) => n + over.pays[k]);
    if (this.dealer != null) { if (over.who == null || over.who === this.dealer) this.streak++; else { this.dealer = (this.dealer + 1) % 4; this.streak = 0; } }
    this.rising(); this.setState({ phase: 'over', over, last: '', offer: null, can: null, sel: -1, calls: ['', '', '', ''], hands: over.who == null ? this.state.hands : this.swap(this.state.hands, over.who, over.hand) });
  }

  // ---- 你的操作 ----
  tap(i) {
    const s = this.state; if (s.phase !== 'discard') return;
    if (s.sel === i) this.throwOut(i); else this.setState({ sel: i });
  }
  names(list) { return list.map((c) => this.face(c).name).join('、'); }
  // 现在该说什么、能按什么。main 是主按钮，win 是胡
  prompt() {
    const s = this.state, hand = s.hands[this.me], last = s.last ? this.face(s.last).name : '', b = (t, go, kind = '') => ({ t, go, kind }), mine = !this.auto && (s.phase === 'discard' ? s.turn : s.asked) === this.me;
    if (mine && s.phase === 'offer') return { ask: s.offer.ask, acts: [b('过', () => this.order('no'), 'dim'), b(s.offer.yes, () => this.order('yes'), 'win')] };
    if (mine && s.phase === 'claim') {
      const { can } = s; if (s.chi) return { ask: '用哪两张吃？', acts: [b('返回', () => this.setState({ chi: false }), 'dim'), ...can.chi.map((p, i) => b([...p, s.last].map((c) => c[0]).sort().map((n) => '一二三四五六七八九'[n - 1]).join(''), () => this.order('chi', i)))] };
      const acts = [b('过', () => this.order('pass'), 'dim')];
      if (can.chi.length) acts.push(b('吃', () => (can.chi.length > 1 ? this.setState({ chi: true }) : this.order('chi', 0))));
      if (can.peng) acts.push(b('碰', () => this.order('peng'))); if (can.kong) acts.push(b('杠', () => this.order('open')));
      if (can.hu) acts.push(b(s.rob ? '抢杠胡' : '胡', () => this.order('hu'), 'win'));
      return { ask: this.NAME[s.from] + (s.rob ? '补杠' : '打出') + last, acts };
    }
    if (mine && s.phase === 'discard') {
      const got = this.selfWin(this.me), kongs = this.kongs(this.me), acts = kongs.map((q) => b(kongs.length > 1 ? '杠' + this.face(q.tile).name : '杠', () => this.order('kong', q.tile))); let ask = '点一张牌，打出去';
      if (s.sel >= 0) {
        const c = hand[s.sel], rest = hand.filter((_, i) => i !== s.sel), waits = this.waits(rest); acts.push(b('打出', () => this.throwOut(s.sel)));
        ask = c === this.GOLD ? '金能当任何牌，打出后只能自摸' : waits.length > 8 ? '打这张，听 ' + waits.length + ' 种牌' : waits.length ? '打这张，听' + this.names(waits) : '再点一次也能打出';
      } else if (got) ask = got === '胡' ? '成牌了，可以胡' : '三张金到手，可以直接胡'; else if (kongs.length) ask = '可以杠' + this.names(kongs.map((q) => q.tile)) + '，也可以不杠直接出牌';
      if (got) acts.push(b(got, () => this.order('hu'), 'win')); return { ask, acts };
    }
    if (s.phase === 'over') return { ask: '', acts: [b('再来一局', () => this.deal(), 'win')] };
    const k = s.calls.findIndex((t) => t); let ask = !this.GOLD ? '补花，摸到花牌就亮出来换一张' : s.opening ? '开金：' + this.face(this.GOLD).name + '，能当任何牌' : k >= 0 ? this.NAME[k] + s.calls[k] : last ? this.NAME[s.from] + '打出' + last : this.vacant === s.turn ? '位子空着，等人坐下' : this.bot(s.turn) ? '等' + this.NAME[s.turn] + '出牌' : '';
    if (s.final) ask = '最后几张，摸到就算，不出牌。' + ask; return { ask, acts: [] };
  }
  view(o) {
    const s = this.state, hand = s.hands[this.me], { ask, acts } = this.prompt(), claiming = s.phase === 'claim', can = s.can || { chi: [] };
    const up = claiming ? hand.map((c, i) => ((s.chi || !can.peng ? can.chi.some((p) => p.includes(c)) : c === s.last) ? i : -1)) : [];
    const own = (c, i) => {
      const g = c === this.GOLD, on = s.sel === i;
      return Object.assign(this.face(c), { tap: () => this.tap(i), bg: g ? '#f4c95a' : on ? '#fff' : '#fdf8e8', edge: g ? '0 5px 0 #c98d24, 0 9px 0 #7a4c0a' : '0 5px 0 #d3c598, 0 9px 0 #1f6b4e', up: on ? '-16px' : up.includes(i) ? '-10px' : '0px', cb: g ? '#6e1020' : '#1d3c78', cr: g ? '#6e1020' : '#b3202c', cg: g ? '#6e1020' : '#1f6b4e' });
    };
    const order = hand.map((c, i) => ({ c, i }));
    const group = (part) => { const out = []; let was = ''; part.forEach(({ c, i }) => { const key = s.drawn && i === hand.length - 1 ? 'new' : c === this.GOLD ? 'gold' : c[1]; if (key !== was) out.push({ tiles: [] }); was = key; out[out.length - 1].tiles.push(own(c, i)); }); return out; };
    const half = Math.floor(order.length / 2), wide = order.length > 16 ? 40 : order.length > 13 ? 42 : 45, tall = Math.min(46, Math.floor(344 / Math.ceil(order.length / 2)) - 2), calm = { bg: '#4a0a17', rim: '#8d4a49', ink: '#f0cdbd' }, lit = { bg: '#f4c95a', rim: '#f4c95a', ink: '#55101a' };
    const pool = (k, n) => { const list = claiming && !s.rob && s.from === k ? s.pools[k].slice(0, -1) : s.pools[k], all = n ? list : [], from = Math.max(0, all.length - n); return all.slice(from).map((c, i) => ({ ...this.face(c), bg: !claiming && s.last && s.from === k && from + i === all.length - 1 ? '#a03a4c' : '#4a0a17' })); };
    const seat = (k, ch, n) => ({ ch, name: this.NAME[k], flower: s.flowers[k].length, label: this.NAME[k] + '打出的牌', tiles: pool(k, n), ...(s.turn === k && s.phase !== 'over' ? lit : calm) });
    const look = { '': { bg: '#fdf8e8', ink: '#7a1224', edge: '#c4b487' }, dim: { bg: '#7d2233', ink: '#fbe6cb', edge: '#3f0712' }, win: { bg: '#f4c95a', ink: '#55101a', edge: '#a87417' } };
    return {
      groups: group(order), rows: [{ groups: group(order.slice(0, half)) }, { groups: group(order.slice(half)) }], tw: wide + 'px', th: Math.round(wide * 1.38) + 'px', pw: tall + 'px', ph: Math.round(tall * 1.38) + 'px',
      gold: this.face(this.GOLD), left: this.left(), hasLast: !!s.last && s.phase !== 'over', last: this.face(s.last || '6s'), said: s.last ? this.NAME[s.from] + '打出' + this.face(s.last).name : '', ask, acts: acts.map((a) => ({ ...a, ...look[a.kind] })), melds: s.sets[this.me].map((m) => ({ label: '已亮出' + this.names(m.tiles), tiles: m.tiles.map((c) => this.face(c)) })),
      isOver: s.phase === 'over', over: s.over || {}, me: seat(0, '敏', s.chi && o.clear ? 0 : o.mine), size: s.chi ? '22px' : '28px', pad: s.chi ? '9px' : '12px', lin: seat(1, '林', o.side), wei: seat(2, '伟', o.top), chen: seat(3, '陈', o.side)
    };
  }
