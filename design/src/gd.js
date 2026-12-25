  // 掼蛋单机：你和对家一伙。从 2 打起，赢的一方升级，先打过 A 赢整场；红桃级牌是逢人配。
  // 座位逆时针：0 你，1 下家小林（右），2 对家大伟（上），3 上家老陈（左）
  constructor(props) {
    super(props);
    const list = (s) => s.split(' ');
    this.lv = '8'; this.ORDER = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']; this.NAME = ['你', '小林', '大伟', '老陈'];
    const mine = list('BJ SJ 8s 8h As Ad Kh Ks Kc Qd Js Jh 10s 10h 10c 10d 9c 9d 7h 7s 7d 6c 5s 5h 4d 4c 3s'), played = list('9h 9s 9c 4s 4h'), rest = this.deck(); [...mine, ...played].forEach((c) => rest.splice(rest.indexOf(c), 1));
    this.state = { hands: [mine, rest.splice(0, 9), rest.splice(0, 11), rest.splice(0, 14)], trick: { by: 1, cards: played, ...this.kinds(played)[0] }, turn: 0, passes: 2, says: ['', '三带二', '不要', '不要'], out: [], sel: [], over: null };
    this.tip = -1;
  }
  componentWillUnmount() { clearTimeout(this.timer); }
  get wild() { return this.lv + 'h'; }
  // 新的一场：两边都从 2 打起
  match() { this.levels = [0, 0]; this.lead = 0; this.again(); }
  deck() { const d = []; for (let k = 0; k < 2; k++) { this.ORDER.forEach((r) => 'shcd'.split('').forEach((s) => d.push(r + s))); d.push('BJ', 'SJ'); } for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; }
  rank(c) { return c === 'BJ' || c === 'SJ' ? c : c.slice(0, -1); }
  // 大小：大王 17、小王 16、级牌 15、A 14 …… 2；顺子一类按原来的点数排
  val(r) { return r === 'BJ' ? 17 : r === 'SJ' ? 16 : r === this.lv ? 15 : this.ORDER.indexOf(r) + 2; }
  tally(cards) { const m = new Map(); cards.forEach((c) => { const r = this.rank(c); m.set(r, (m.get(r) || 0) + 1); }); return m; }
  // 一组牌能算成哪些牌型，大的在前。tier 是炸弹等级，0 表示普通牌型
  kinds(cards) {
    const n = cards.length, wild = cards.filter((c) => c === this.wild).length, rest = cards.filter((c) => c !== this.wild), m = this.tally(rest), ranks = [...m.keys()], joker = ranks.some((r) => r.length === 2 && r !== '10'), out = [];
    const add = (kind, key, tier = 0) => out.push({ kind, key, tier }), one = ranks.length <= 1, top = one ? this.val(ranks[0] || this.lv) : 0;
    if (!n) return out;
    if (n === 4 && m.get('BJ') === 2 && m.get('SJ') === 2) add('四大天王', 0, 99);
    if (one && !(joker && wild)) { if (n === 1) add('单张', top); if (n === 2) add('对子', top); if (n === 3 && !joker) add('三张', top); if (n >= 4 && !joker) add(n + ' 张炸', top, n > 5 ? n + 1 : n); }
    if (n === 5) {
      const pair = (r) => 2 - (m.get(r) || 0), pool = ranks.length === 2 ? ranks : ranks.length === 1 ? [ranks[0], '8'] : [];
      if (ranks.length === 2) pool.forEach((t, i) => { const p = pool[1 - i], a = 3 - m.get(t), b = pair(p); if (t.length === 2 && t !== '10') return; if (a >= 0 && b >= 0 && a + b === wild && !(p.length === 2 && p !== '10' && b)) add('三带二', this.val(t)); });
    }
    const run = (len, each, name) => {
      if (n !== len * each || joker) return; const pos = (k) => (k === 1 ? 'A' : this.ORDER[k - 2]);
      for (let a = 15 - len; a >= 1; a--) { const w = Array.from({ length: len }, (_, i) => pos(a + i)); if (ranks.every((r) => w.includes(r) && m.get(r) <= each)) { if (each === 1 && new Set(rest.map((c) => c.slice(-1))).size === 1) add('同花顺', a, 6); else add(name, a); break; } }
    };
    run(5, 1, '顺子'); run(2, 3, '钢板'); run(3, 2, '三连对');
    return out.sort((a, b) => b.tier - a.tier || b.key - a.key);
  }
  beats(a, b) { return !b || (a.tier || b.tier ? a.tier > b.tier || (a.tier === b.tier && a.key > b.key) : a.kind === b.kind && a.key > b.key); }
  // 能出的牌，划算的在前：先出小的，尽量不拆对子和炸弹，逢人配和炸弹留到最后
  plays(hand, target) {
    const by = new Map(); hand.forEach((c) => { if (c === this.wild) return; const r = this.rank(c); by.set(r, [...(by.get(r) || []), c]); });
    const wild = hand.filter((c) => c === this.wild), ranks = [...by.keys()], sets = [], pick = (r, n) => by.get(r).slice(0, n), num = (r) => (by.get(r) || []).length, joker = (r) => r === 'BJ' || r === 'SJ';
    ranks.forEach((r) => { for (let n = 1; n <= num(r); n++) if (!joker(r) || n < 3) sets.push(pick(r, n)); if (!joker(r)) wild.forEach((_, w) => sets.push([...by.get(r), ...wild.slice(0, w + 1)])); });
    if (wild.length) sets.push([wild[0]]);
    ranks.filter((r) => num(r) > 2 && !joker(r)).forEach((t) => ranks.filter((p) => p !== t && num(p) > 1).forEach((p) => sets.push([...pick(t, 3), ...pick(p, 2)])));
    [[5, 1], [3, 2], [2, 3]].forEach(([len, each]) => { for (let a = 1; a <= 15 - len; a++) { const w = Array.from({ length: len }, (_, i) => (a + i === 1 ? 'A' : this.ORDER[a + i - 2])); if (w.every((r) => num(r) >= each)) sets.push(w.flatMap((r) => pick(r, each))); } });
    if (num('BJ') === 2 && num('SJ') === 2) sets.push([...by.get('BJ'), ...by.get('SJ')]);
    return sets.map((cards) => {
      const as = this.kinds(cards).find((k) => this.beats(k, target)); if (!as) return null;
      let cost = as.key + (as.tier ? 200 + as.tier * 20 : 0); this.tally(cards.filter((c) => c !== this.wild)).forEach((n, r) => { const more = num(r) - n; if (more) cost += num(r) > 3 ? 60 : 9; }); cost += cards.filter((c) => c === this.wild).length * 40; if (as.kind === '三带二') cost += this.val(this.rank(cards[4])) * 0.6; return { cards, ...as, cost };
    }).filter(Boolean).sort((a, b) => (target ? a.cost - b.cost : a.cost - a.cards.length * 4 - (b.cost - b.cards.length * 4)));
  }
  alive(k, s = this.state) { return !s.out.includes(k); }
  play(who, move) {
    const s = this.state, left = [...s.hands[who]]; move.cards.forEach((c) => left.splice(left.indexOf(c), 1));
    const hands = s.hands.map((h, k) => (k === who ? left : h)), out = left.length ? s.out : [...s.out, who], says = s.says.map((t, k) => (k === who ? move.kind : s.trick && k !== s.trick.by ? '' : t));
    this.tip = -1; this.setState({ hands, out, says: says.map((t, k) => (k === who ? t : '')), sel: [], passes: 0, trick: { by: who, cards: move.cards, kind: move.kind, key: move.key, tier: move.tier } });
    const both = (a) => out.includes(a) && out.includes(a + 2); if (both(0) || both(1) || out.length > 2) return this.finish(out);
    this.next(who);
  }
  pass(who) { this.setState({ says: this.state.says.map((t, k) => (k === who ? '不要' : t)), sel: [], passes: this.state.passes + 1 }); this.tip = -1; this.next(who); }
  next(from) {
    const s = this.state, live = [0, 1, 2, 3].filter((k) => this.alive(k)), after = (k) => { do k = (k + 1) % 4; while (!this.alive(k)); return k; }; let turn = after(from), trick = s.trick;
    // 一圈没人要就重新领出；出完的人由对家接风
    if (trick && s.passes >= live.filter((k) => k !== trick.by).length) { const by = trick.by, mate = (by + 2) % 4; turn = this.alive(by) ? by : this.alive(mate) ? mate : after(by); trick = null; this.setState({ says: ['', '', '', ''] }); }
    this.setState({ turn, trick, passes: trick ? s.passes : 0 }); clearTimeout(this.timer); if (turn) this.timer = setTimeout(() => this.think(turn), this.alive(0) ? 950 : 450);
  }
  think(who) {
    const s = this.state, t = s.trick, all = this.plays(s.hands[who], t), friend = t && (t.by + 2) % 4 === who, danger = t && s.hands[t.by].length < 9;
    const move = !t ? all.find((q) => !q.tier) || all[0] : all.find((q) => (q.tier ? !friend && (danger || Math.random() < 0.2) : q.cost < (friend ? 11 : 40)));
    if (move) this.play(who, move); else this.pass(who);
  }
  finish(out) {
    clearTimeout(this.timer); const mate = (out[0] + 2) % 4, order = [...out, ...[0, 1, 2, 3].filter((k) => !out.includes(k))], place = out.length === 2 ? 2 : order.indexOf(mate) + 1, up = 5 - place, us = out[0] % 2 === 0;
    const team = out[0] % 2; let won = false; if (this.levels) { won = this.levels[team] === 12; this.levels[team] = Math.min(12, this.levels[team] + up); this.lead = team; } this.setState({ over: { won, us, place, up, big: won ? (us ? '打过 A，赢了整场' : '他们打过 A 了') : us ? '赢了' : '输了', text: this.NAME[out[0]] + '头游，' + (us ? '我们' : '他们') + '升 ' + up + ' 级' } });
  }
  again() { clearTimeout(this.timer); if (this.levels) { if (this.state.over && this.state.over.won) { this.levels = [0, 0]; this.lead = 0; } this.lv = this.ORDER[this.levels[this.lead]]; } const d = this.deck(), turn = Math.floor(Math.random() * 4); this.tip = -1; this.setState({ hands: [0, 1, 2, 3].map(() => d.splice(0, 27)), trick: null, turn, passes: 0, says: ['', '', '', ''], out: [], sel: [], over: null }); if (turn) this.timer = setTimeout(() => this.think(turn), 900); }
  hint() {
    const s = this.state, all = this.plays(s.hands[0], s.trick); if (!all.length) return this.pass(0);
    this.tip = (this.tip + 1) % all.length; const sel = []; all[this.tip].cards.forEach((c) => { sel.push(s.hands[0].findIndex((h, i) => h === c && !sel.includes(i))); }); this.setState({ sel });
  }
  view(tuck, half) {
    const s = this.state, mine = s.turn === 0 && !s.over && this.alive(0), hand = s.hands[0], picked = s.sel.map((i) => hand[i]), can = this.kinds(picked), move = can.find((k) => this.beats(k, s.trick));
    const act = (t, go, k) => ({ t, go, grow: k === 'main' || k === 'off' ? '1' : '0', ...{ main: { bg: '#c8232c', ink: '#fff', edge: '#74101a' }, dim: { bg: '#2c5099', ink: '#eaf0fd', edge: '#0f2450' }, off: { bg: '#24488d', ink: '#a9bee8', edge: '#16305f' } }[k] }), none = mine && s.trick && !this.plays(hand, s.trick).length;
    let acts = [];
    if (s.over) acts = [act('再来一副', () => this.again(), 'main')];
    else if (mine) {
      if (s.trick) acts.push(act(none ? '要不起' : '不要', () => this.pass(0), none ? 'main' : 'dim')); if (!none) acts.push(act('提示', () => this.hint(), 'dim'));
      if (!none) acts.push(move ? act('出' + move.kind, () => this.play(0, { cards: picked, ...move }), 'main') : act(!picked.length ? '点牌来选' : can.length ? can[0].kind + '压不过' : '不成牌型', () => {}, 'off'));
    }
    const groups = new Map(); hand.map((c, i) => ({ c, i })).sort((a, b) => this.val(this.rank(b.c)) - this.val(this.rank(a.c)) || (a.c === this.wild) - (b.c === this.wild)).forEach((q) => { const r = this.rank(q.c); groups.set(r, [...(groups.get(r) || []), q]); });
    const cols = [...groups.values()].map((l) => ({ up: l.some((q) => s.sel.includes(q.i)) ? '-12px' : '0px', cards: l.map((q, n) => { const o = this.card(q.c), on = s.sel.includes(q.i); return { ...o, foot: o.mark ? '' : o.suit, bg: on && !(q.c === this.wild) ? '#ffe9a8' : o.bg, ring: on ? '#f0a500' : '#b9c7e4', on: String(on), tuck: n < l.length - 1 ? (l.length > 4 ? -Math.round(72 - (72 + tuck) * 3 / (l.length - 1)) : tuck) + 'px' : '0px', tap: () => { if (!mine) return; this.tip = -1; this.setState({ sel: on ? s.sel.filter((i) => i !== q.i) : [...s.sel, q.i] }); } }; }) }));
    const seat = (k) => { const lit = s.turn === k && !s.over, place = s.out.indexOf(k); return { a: place >= 0 ? ['头游', '二游', '三游'][place] : s.says[k] || (k === 2 ? '对家' : ''), b: '剩 ' + s.hands[k].length + ' 张', bg: lit ? '#fff' : '#122a5c', rim: lit || k === 2 ? '#fff' : '#5f80c4', ink: lit ? '#1b3b7a' : '#dbe5fa' }; }, cut = Math.ceil(cols.length / 2);
    const said = s.over ? '' : s.trick ? this.NAME[s.trick.by] + '出' + s.trick.kind : s.turn ? '等' + this.NAME[s.turn] + '先出' : '你先出，出什么都行';
    return { cols, cw: cut > 7 ? '45px' : '50px', rows: half ? [{ cols: cols.slice(0, cut) }, { cols: cols.slice(cut) }] : [], played: (s.trick ? s.trick.cards : []).map((c) => ({ ...this.card(c), mark2: c === this.wild || c.length === 2 && c[1] === 'J' ? this.card(c).mark : '' })), pw: s.trick && s.trick.cards.length > 5 ? 'small' : 'big', said, acts, lin: seat(1), wei: seat(2), chen: seat(3), isOver: !!s.over, over: s.over || {} };
  }
