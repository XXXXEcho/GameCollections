  // 福州麻将单机：你对三家电脑。电脑手里是真牌，会理牌、吃、碰、胡；吃、碰、听、胡按福州规则判。
  // 座位逆时针：0 你，1 下家小林（右），2 对家大伟（上），3 上家老陈（左）
  constructor(props) {
    super(props);
    const list = (s) => s.split(' ');
    this.GOLD = '5t';
    this.KIND = ['w', 't', 's'].flatMap((s) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => n + s));
    this.NAME = ['你', '小林', '大伟', '老陈'];
    const hand = list('5t 2w 3w 4w 7w 8w 3t 4t 5s 6s 6s 7s 8s'), pools = [list('1w 9t 2s 9s 5w 7t 9s'), list('2t 8t 3s 4s 6w 1t'), list('1t 9t 1w 2t 8t 9s 4s'), list('9t 1w 7t 2s 5w 8t')];
    this.state = { phase: 'claim', hand, melds: [list('9w 9w 9w')], pools, last: '6s', from: 3, turn: 3, sel: -1, drawn: false, chi: false, goldOut: false, over: null, wall: this.wallFor([...hand, '9w', '9w', '9w', '6s', this.GOLD, ...pools.flat()], 44) };
  }
  componentWillUnmount() { clearTimeout(this.timer); }
  later(ms, fn) { clearTimeout(this.timer); this.timer = setTimeout(fn, ms); }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  wallFor(seen, size) {
    const left = this.KIND.flatMap((k) => [k, k, k, k]);
    seen.forEach((c) => { const i = left.indexOf(c); if (i >= 0) left.splice(i, 1); });
    return this.shuffle(left).slice(0, size);
  }
  deal() {
    clearTimeout(this.timer); const deck = this.wallFor([this.GOLD = this.KIND[Math.floor(Math.random() * 27)]], 107), hands = [0, 1, 2, 3].map(() => deck.splice(0, 16)), first = this.dealer == null ? Math.floor(Math.random() * 4) : this.dealer;
    this.setState({ phase: 'wait', hand: this.sorted(hands[0]), rivals: [null, ...hands.slice(1)], sets: [[], [], [], []], melds: [], pools: [[], [], [], []], last: '', from: -1, turn: first, sel: -1, drawn: false, chi: false, goldOut: false, over: null, wall: deck }); this.later(900, () => this.next(first));
  }
  sorted(hand) { const o = (c) => (c === this.GOLD ? -1 : this.KIND.indexOf(c)); return [...hand].sort((a, b) => o(a) - o(b)); }
  // 胡牌：若干组面子加一对将，金可以当任意一张
  wins(hand) {
    if (hand.length % 3 !== 2) return false;
    const c = Array(27).fill(0); let gold = 0;
    hand.forEach((t) => { if (t === this.GOLD) gold++; else c[this.KIND.indexOf(t)]++; });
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
    if (gold >= 2 && sets(gold - 2)) return true;
    for (let i = 0; i < 27; i++) { const n = Math.min(2, c[i]); if (!n || 2 - n > gold) continue; c[i] -= n; const ok = sets(gold - 2 + n); c[i] += n; if (ok) return true; }
    return false;
  }
  waits(hand) { return this.KIND.filter((k) => this.wins([...hand, k])); }
  // 吃只能吃上家；金不参与吃碰，也不能被吃碰
  claims(s = this.state) {
    const { hand, last, from } = s, has = (c) => c !== this.GOLD && hand.includes(c), n = +last[0], k = last[1], gold = last === this.GOLD;
    const chi = from === 3 && !gold ? [[n - 2, n - 1], [n - 1, n + 1], [n + 1, n + 2]].filter((p) => p.every((v) => v > 0 && v < 10 && has(v + k))).map((p) => p.map((v) => v + k)) : [];
    return { chi, peng: !gold && hand.filter((c) => c === last).length >= 2, hu: !gold && !s.goldOut && this.wins([...hand, last]) };
  }
  take(tiles) {
    const s = this.state, hand = [...s.hand], pools = s.pools.map((p) => [...p]); tiles.forEach((c) => hand.splice(hand.indexOf(c), 1));
    const order = (c) => this.KIND.indexOf(c);
    this.setState({ hand, pools, melds: [...s.melds, [...tiles, s.last].sort((a, b) => order(a) - order(b))], phase: 'discard', turn: 0, chi: false, sel: -1, drawn: false });
  }
  pass() {
    const s = this.state; this.setState({ chi: false, phase: 'wait' }); if (this.grab()) return;
    this.setState({ pools: s.pools.map((p, i) => (i === s.from ? [...p, s.last] : p)) }); this.next((s.from + 1) % 4);
  }
  next(who) {
    if (!this.state.wall.length) return this.finish('流局', '牌摸完了，谁也没胡');
    if (who === 0) {
      const wall = [...this.state.wall], tile = wall.pop();
      this.setState({ wall, hand: [...this.sorted(this.state.hand), tile], drawn: true, phase: 'discard', turn: 0, sel: -1 }); return this.afterDraw();
    }
    this.setState({ turn: who, phase: 'wait' });
    this.later(750, () => {
      const wall = [...this.state.wall], tile = wall.pop(); this.setState({ wall });
      if (!this.state.rivals) return this.show2(who, tile);
      const hand = [...this.state.rivals[who], tile]; if (this.wins(hand)) return this.win(who, hand, '自摸' + this.face(tile).name);
      this.drop(who, hand);
    });
  }
  // 电脑打出一张，再看谁要
  drop(who, hand) { const i = this.worst(hand), tile = hand.splice(i, 1)[0]; this.setRival(who, hand); this.show2(who, tile); }
  setRival(who, hand) { this.setState({ rivals: this.state.rivals.map((h, k) => (k === who ? hand : h)) }); }
  show2(who, last) {
    const s = { ...this.state, last, from: who }, can = this.claims(s); this.setState({ last, from: who, turn: who });
    if (can.hu || can.peng || can.chi.length) this.setState({ phase: 'claim' }); else this.later(700, () => this.pass());
  }
  // 最没用的那张：先看打掉哪张能听得最多，否则打最孤的。金不打
  worst(hand) {
    let best = -1, most = 0; const seen = new Set();
    hand.forEach((c, i) => { if (c === this.GOLD || seen.has(c)) return; seen.add(c); const n = this.waits(hand.filter((_, k) => k !== i)).length; if (n > most) { most = n; best = i; } }); if (best >= 0) return best;
    const near = (c, d) => hand.filter((x) => x[1] === c[1] && +x[0] === +c[0] + d).length, use = hand.map((c, i) => (c === this.GOLD ? 99 : (near(c, 0) - 1) * 3 + (near(c, 1) + near(c, -1)) * 2 + near(c, 2) + near(c, -2) - (+c[0] === 1 || +c[0] === 9 ? 0.6 : 0) + Math.random() * 0.5));
    return use.indexOf(Math.min(...use));
  }
  // 我不要（或轮不到我）之后，电脑按 胡、碰、吃 的次序抢这张
  grab() {
    const { rivals, last, from } = this.state; if (!rivals || last === this.GOLD) return false; const order = [1, 2, 3].map((d) => (from + d) % 4).filter((k) => k);
    for (const k of order) if (this.wins([...rivals[k], last])) { this.win(k, [...rivals[k], last], '胡了' + (from ? this.NAME[from] : '你') + '打的' + this.face(last).name); return true; }
    const pull = (k, tiles) => { const hand = [...rivals[k]]; tiles.forEach((c) => hand.splice(hand.indexOf(c), 1)); const pools = this.state.pools.map((p) => [...p]); if (from === 0) pools[0].pop(); this.setState({ pools, sets: this.state.sets.map((l, q) => (q === k ? [...l, this.sorted([...tiles, last])] : l)), turn: k, phase: 'wait', note: this.NAME[k] + (tiles[0] === tiles[1] ? '碰' : '吃') + this.face(last).name, last: '' }); this.setRival(k, hand); this.later(1000, () => { this.setState({ note: '' }); this.drop(k, [...this.state.rivals[k]]); }); return true; };
    for (const k of order) if (rivals[k].filter((c) => c === last).length > 1 && Math.random() < 0.8) return pull(k, [last, last]);
    const k = (from + 1) % 4, n = +last[0], q = last[1]; if (k) for (const [a, b] of [[n - 2, n - 1], [n - 1, n + 1], [n + 1, n + 2]]) { const pair = [a + q, b + q]; if (a > 0 && b < 10 && pair.every((c) => c !== this.GOLD && rivals[k].includes(c)) && Math.random() < 0.55) return pull(k, pair); }
    return false;
  }
  win(who, hand, how) { this.dealer = who; this.setState({ shown: this.sorted(hand) }); this.finish(who ? this.NAME[who] + '胡了' : '胡', how, who); }
  afterDraw() { if (this.wins(this.state.hand)) this.setState({ phase: 'zimo' }); }
  throwOut(i) {
    const s = this.state, hand = [...s.hand], tile = hand.splice(i, 1)[0], pools = s.pools.map((p, k) => (k === 0 ? [...p, tile] : p));
    this.setState({ hand: this.sorted(hand), pools, last: tile, from: 0, sel: -1, drawn: false, phase: 'wait', goldOut: s.goldOut || tile === this.GOLD }); this.later(650, () => { if (!this.grab()) this.next(1); });
  }
  finish(big, text, who) { clearTimeout(this.timer); if (who != null) this.tally = (this.tally || [0, 0, 0, 0]).map((n, k) => n + (k === who ? 1 : 0)); this.setState({ phase: 'over', over: { big, text, who } }); }
  tap(i) {
    const s = this.state; if (s.phase !== 'discard' && s.phase !== 'zimo') return;
    if (s.sel === i) this.throwOut(i); else this.setState({ sel: i, phase: 'discard' });
  }
  names(list) { return list.map((c) => this.face(c).name).join('、'); }
  view(o) {
    const s = this.state, act = (t, go, kind) => ({ t, go, ...{ main: { bg: '#fdf8e8', ink: '#7a1224', edge: '#c4b487' }, dim: { bg: '#7d2233', ink: '#fbe6cb', edge: '#3f0712' }, win: { bg: '#f4c95a', ink: '#55101a', edge: '#a87417' } }[kind || 'main'] });
    const said = this.NAME[s.from] + '打出' + (s.last ? this.face(s.last).name : ''); let acts = [], ask = '', up = [];
    if (s.phase === 'claim') {
      const can = this.claims(); ask = said;
      if (s.chi) { ask = '用哪两张吃？'; acts = [act('返回', () => this.setState({ chi: false }), 'dim'), ...can.chi.map((p) => act([...p, s.last].map((c) => c[0]).sort().map((n) => '一二三四五六七八九'[n - 1]).join(''), () => this.take(p)))]; }
      else {
        acts = [act('过', () => this.pass(), 'dim')];
        if (can.chi.length) acts.push(act('吃', () => (can.chi.length > 1 ? this.setState({ chi: true }) : this.take(can.chi[0]))));
        if (can.peng) acts.push(act('碰', () => this.take([s.last, s.last])));
        if (can.hu) acts.push(act('胡', () => this.win(0, [...s.hand, s.last], said + '，你胡了'), 'win'));
      }
      up = s.hand.map((c, i) => (s.chi ? can.chi.some((p) => p.includes(c)) : can.peng ? c === s.last : can.chi.some((p) => p.includes(c))) ? i : -1);
    } else if (s.phase === 'zimo') { ask = '摸到' + this.face(s.hand[s.hand.length - 1]).name + '，可以胡'; acts = [act('不胡', () => this.setState({ phase: 'discard' }), 'dim'), act('胡', () => this.win(0, s.hand, '自摸' + this.face(s.hand[s.hand.length - 1]).name), 'win')]; }
    else if (s.phase === 'discard') {
      if (s.sel < 0) ask = '点一张牌，打出去';
      else {
        const c = s.hand[s.sel], rest = s.hand.filter((_, i) => i !== s.sel), waits = this.waits(rest); acts = [act('打出', () => this.throwOut(s.sel))];
        ask = c === this.GOLD ? '金能当任何牌，打出后只能自摸' : waits.length > 8 ? '打这张，听 ' + waits.length + ' 种牌' : waits.length ? '打这张，听' + this.names(waits) : '再点一次也能打出';
      }
    } else if (s.phase === 'wait') ask = s.note ? s.note : s.turn ? '等' + this.NAME[s.turn] + '出牌' : '';
    else acts = [act('再来一局', () => this.deal(), 'win')];
    const own = (c, i) => {
      const g = c === this.GOLD, on = s.sel === i;
      return Object.assign(this.face(c), { tap: () => this.tap(i), bg: g ? '#f4c95a' : on ? '#fff' : '#fdf8e8', edge: g ? '0 5px 0 #c98d24, 0 9px 0 #7a4c0a' : '0 5px 0 #d3c598, 0 9px 0 #1f6b4e', up: on ? '-16px' : up.includes(i) ? '-10px' : '0px', cb: g ? '#6e1020' : '#1d3c78', cr: g ? '#6e1020' : '#b3202c', cg: g ? '#6e1020' : '#1f6b4e' });
    };
    const list = s.hand.map((c, i) => ({ c, i })), order = s.drawn ? list : list.sort((a, b) => { const k = (c) => (c === this.GOLD ? -1 : this.KIND.indexOf(c)); return k(a.c) - k(b.c); });
    const group = (part) => { const out = []; let was = ''; part.forEach(({ c, i }) => { const key = s.drawn && i === s.hand.length - 1 ? 'new' : c === this.GOLD ? 'gold' : c[1]; if (key !== was) out.push({ tiles: [] }); was = key; out[out.length - 1].tiles.push(own(c, i)); }); return out; };
    const half = Math.floor(order.length / 2), wide = order.length > 16 ? 40 : order.length > 13 ? 42 : 45, tall = Math.min(46, Math.floor(344 / Math.ceil(order.length / 2)) - 2), calm = { bg: '#4a0a17', rim: '#8d4a49', ink: '#f0cdbd' }, lit = { bg: '#f4c95a', rim: '#f4c95a', ink: '#55101a' };
    const pool = (k, n) => { const all = n ? s.pools[k] : [], from = Math.max(0, all.length - n); return all.slice(from).map((c, i) => ({ ...this.face(c), bg: s.phase !== 'claim' && s.from === k && from + i === all.length - 1 ? '#a03a4c' : '#4a0a17' })); };
    const seat = (k, ch, flower, n) => ({ ch, name: this.NAME[k], flower, label: this.NAME[k] + '打出的牌', tiles: pool(k, n), ...(s.turn === k && s.phase !== 'over' ? lit : calm) });
    return {
      groups: group(order), rows: [{ groups: group(order.slice(0, half)) }, { groups: group(order.slice(half)) }], tw: wide + 'px', th: Math.round(wide * 1.38) + 'px', pw: tall + 'px', ph: Math.round(tall * 1.38) + 'px',
      gold: this.face(this.GOLD), left: s.wall.length, hasLast: !!s.last && s.phase !== 'over', last: this.face(s.last || '6s'), said, ask, acts, melds: s.melds.map((m) => ({ label: '已亮出' + this.names(m), tiles: m.map((c) => this.face(c)) })),
      isOver: s.phase === 'over', over: s.over || {}, me: seat(0, '敏', 2, s.chi && o.clear ? 0 : o.mine), size: s.chi ? '22px' : '28px', pad: s.chi ? '9px' : '12px', lin: seat(1, '林', 2, o.side), wei: seat(2, '伟', 1, o.top), chen: seat(3, '陈', 3, o.side)
    };
  }
