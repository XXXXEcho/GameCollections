  // 唬牌：一副牌四个人，整轮跟同一个点数，掀错的人收走整堆，先出完的赢。单机和联机的服务器共用。
  // 单机的顺序：0 你，1 小林，2 大伟，3 老陈。me 是屏幕下方那一家；联机时服务器上 me 是 -1，谁是人机由 bot 说了算
  me = 0;
  bot(k) { return k !== this.me; }
  constructor(props) {
    super(props);
    const list = (s) => s.split(' '), hand = list('3s 4h 5d 7h 9c Js Jd Kd Ac'), laid = list('Kh Ks 7c'), rest = this.deck().filter((c) => ![...hand, ...laid].includes(c));
    this.RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']; this.NAME = ['你', '小林', '大伟', '老陈']; this.CN = ['', '一', '两', '三', '四'];
    // 陪练脾气不同，按人排：阿熊（只在联机时上桌）、小林、大伟、老陈、小橘。lie 掺假的胆子，pass 没有就不跟的机会；tell 是扣牌时的小动作：说假话、说真话时各多大机会露出来
    this.WAYS = [{ lie: 0.25, pass: 0.35, tell: ['😅', 0.4, 0.3] }, { lie: 0.18, pass: 0.5, tell: ['😅', 0.62, 0.12] }, { lie: 0.4, pass: 0.25, tell: ['😏', 0.55, 0.4] }, { lie: 0.3, pass: 0.4, tell: ['😌', 0.1, 0.55] }, { lie: 0.5, pass: 0.2, tell: ['😏', 0.5, 0.3] }];
    // caught 唬人被抓几回，right 掀对几回，seen 被掀过几回
    this.caught = [0, 0, 0, 0]; this.right = [0, 0, 0, 0]; this.seen = [0, 0, 0, 0];
    this.state = { tell: '', phase: 'ask', hands: [hand, rest.splice(0, 7), rest.splice(0, 12), rest.splice(0, 13)], pile: [...rest, ...laid], laid, by: 3, rank: 'K', turn: 0, doubt: [0], sel: [], passes: 0, note: '', passed: -1, loser: -1, over: null };
  }
  componentWillUnmount() { clearTimeout(this.timer); }
  later(ms, fn) { clearTimeout(this.timer); this.timer = setTimeout(fn, ms); }
  deck() { const d = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].flatMap((r) => ['s', 'h', 'c', 'd'].map((s) => r + s)); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; }
  rk(c) { return c.slice(0, -1); }
  sort(h) { return [...h].sort((a, b) => this.RANKS.indexOf(this.rk(a)) - this.RANKS.indexOf(this.rk(b))); }
  amount(k, r) { return this.state.hands[k].filter((c) => this.rk(c) === r).length; }
  // 每张牌一个暗号：联机时别人的牌只发暗号。收牌时手里的暗号重新洗一遍，谁也认不出刚掀开的那几张
  mark(cards, tags) { const pool = tags || cards.map(() => '?' + Math.random().toString(36).slice(2, 9)); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } this.tags = { ...this.tags, ...Object.fromEntries(cards.map((c, i) => [c, pool[i]])) }; }
  again(first = 0) { const d = this.deck(); if (this.me < 0) this.mark(d); this.caught = [0, 0, 0, 0]; this.right = [0, 0, 0, 0]; this.seen = [0, 0, 0, 0]; this.setState({ hands: [0, 1, 2, 3].map((k) => { const h = d.splice(0, 13); return this.bot(k) ? h : this.sort(h); }), over: null }); this.lead(first); }
  // 谁做了什么都从这里进：trust 先信了，doubt 我不信，play 扣牌（data 是牌和报的点数），pass 不跟。不该他动或者不合规矩就不认
  order(kind, data, k = this.me) {
    const s = this.state;
    if (kind === 'trust' || kind === 'doubt') { if (s.phase !== 'ask' || !s.doubt.includes(k)) return false; if (kind === 'trust') this.trust(k); else this.lift(k); return true; }
    if (s.phase !== 'play' || s.turn !== k) return false;
    if (kind === 'pass') { if (s.by < 0) return false; this.pass(k); return true; }
    if (kind !== 'play' || !data || !Array.isArray(data.cards)) return false;
    const { cards } = data, rank = s.by < 0 ? data.rank : s.rank;
    if (!cards.length || cards.length > 4 || new Set(cards).size !== cards.length || !cards.every((c) => s.hands[k].includes(c)) || !this.RANKS.includes(rank)) return false;
    this.lay(k, cards, rank); return true;
  }
  // doubt 是还没表态的真人：都信了，才轮到人机掂量
  lay(who, cards, rank) {
    const s = this.state, hands = s.hands.map((h, k) => (k === who ? h.filter((c) => !cards.includes(c)) : h));
    const fake = cards.some((c) => this.rk(c) !== rank), T = this.bot(who) ? this.way(who).tell : null, doubt = [1, 2, 3].map((i) => (who + i) % 4).filter((k) => !this.bot(k));
    this.setState({ tell: T && Math.random() < T[fake ? 1 : 2] ? T[0] : '', hands, pile: [...s.pile, ...cards], laid: cards, by: who, rank, turn: who, sel: [], passes: 0, note: '', passed: -1, doubt, phase: doubt.length ? 'ask' : 'wait' });
    if (!doubt.length) this.later(1300, () => this.others());
  }
  trust(k) { const doubt = this.state.doubt.filter((i) => i !== k); this.setState({ doubt }); if (!doubt.length) this.others(); }
  way(k) { return this.WAYS[this.faces ? this.faces[k] : k] || this.WAYS[1]; }
  // 陪练只看自己的手牌猜：张数对不上必掀，张数越多、手牌越少越可疑；真人被抓得越多，越没人信
  others() {
    const s = this.state, by = s.by; if (by < 0) return this.next();
    for (let i = 1; i < 4; i++) { const k = (by + i) % 4; if (!this.bot(k)) continue; const n = this.amount(k, s.rank); if (n + s.laid.length > 4 || Math.random() < [0, 0.03, 0.08, 0.2, 0.4][s.laid.length] + n * 0.1 + (s.hands[by].length < 3 ? 0.3 : 0) + (this.bot(by) ? 0 : Math.min(0.2, this.caught[by] * 0.07))) return this.lift(k); }
    this.next();
  }
  lift(who) {
    const s = this.state, fake = s.laid.some((c) => this.rk(c) !== s.rank), loser = fake ? s.by : who; clearTimeout(this.timer); this.seen[s.by]++; if (fake) { this.caught[s.by]++; this.right[who]++; }
    this.setState({ phase: 'open', turn: s.by, sel: [], doubt: [], lifter: who, fake, loser });
    // 服务器上没人点“接着打”，等大家翻完看清了自己往下走
    if (this.me < 0) this.later(s.laid.length * 420 + 3700, () => this.settle());
  }
  settle() {
    const s = this.state, hands = s.hands.map((h, k) => (k === s.loser ? (this.bot(k) ? [...h, ...s.pile] : this.sort([...h, ...s.pile])) : h)), lead = s.fake ? s.lifter : s.by;
    if (this.me < 0) this.mark(hands[s.loser], hands[s.loser].map((c) => this.tags[c]));
    this.setState({ hands }); if (!hands[s.by].length) return this.finish(s.by);
    this.lead(lead);
  }
  lead(who) { this.setState({ tell: '', pile: [], laid: [], by: -1, rank: '', passes: 0, note: '', passed: -1, doubt: [], loser: -1, sel: [] }); this.go(who); }
  go(turn) { this.setState({ turn, sel: [], phase: this.bot(turn) ? 'wait' : 'play' }); if (this.bot(turn)) this.later(1000, () => this.think(turn)); }
  finish(k) { clearTimeout(this.timer); this.setState({ phase: 'over', over: k, turn: k }); }
  next() {
    const s = this.state; if (s.by >= 0 && !s.hands[s.by].length) return this.finish(s.by);
    const turn = (s.turn + 1) % 4; if (turn === s.by) return this.lead(s.by);
    this.go(turn);
  }
  pass(who) { this.setState({ note: this.NAME[who] + '不跟', passed: who, turn: who, phase: 'wait', sel: [] }); this.later(who === this.me ? 300 : 850, () => this.next()); }
  // 替他挑一手；没有合适的就返回空，不跟。honest 是只说真话，替托管的真人打时用
  choose(who, honest) {
    const s = this.state, W = this.way(who), h = s.hands[who]; let rank = s.rank;
    if (!rank) { const n = {}; h.forEach((c) => { n[this.rk(c)] = (n[this.rk(c)] || 0) + 1; }); rank = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; }
    const real = h.filter((c) => this.rk(c) === rank), junk = h.filter((c) => this.rk(c) !== rank).sort(() => Math.random() - 0.5); let cards = real.slice(0, 4);
    if (honest) return cards.length ? { cards, rank } : null;
    if (!cards.length) { if (Math.random() < W.pass) return null; cards = junk.slice(0, Math.random() < 0.6 ? 1 : 2); } else if (cards.length < 3 && Math.random() < W.lie) cards = [...cards, ...junk.slice(0, 1)];
    return { cards, rank };
  }
  think(who) { const move = this.choose(who); if (move) this.lay(who, move.cards, move.rank); else this.pass(who); }
  // 座位 k 刚换成人机：正等他拿主意的话，接着办
  handOver(k) { const s = this.state; if (s.phase === 'ask' && s.doubt.includes(k)) this.trust(k); else if (s.phase === 'play' && s.turn === k) this.go(k); }
  renderVals() {
    const s = this.state, me = this.me, hand = s.hands[me], tilt = ['-5deg', '2deg', '-2deg', '4deg'], lead = s.phase === 'play' && s.by < 0, n = s.laid.length, rank = s.rank || (s.claim && s.sel.length ? s.claim : s.sel.length ? this.rk(hand[s.sel[0]]) : ''), mine = this.amount(me, s.rank);
    const act = (t, go, k) => ({ t, go, ...{ hot: { bg: '#e02a52', ink: '#fff', edge: '#861331', flex: '1.8', f: "400 34px/1 'WDXL Lubrifont SC', 'Noto Sans SC', sans-serif" }, dim: { bg: '#512a6d', ink: '#ffe0cb', edge: '#1b0a2b', flex: '1', f: "700 19px 'Noto Sans SC', sans-serif" }, off: { bg: '#3d1a59', ink: '#b99fc6', edge: '#1b0a2b', flex: '1.8', f: "700 18px 'Noto Sans SC', sans-serif" }, go: { bg: '#ffe0cb', ink: '#2d1145', edge: '#b77d74', flex: '1', f: "700 21px 'Noto Sans SC', sans-serif" } }[k] });
    const who = s.phase === 'play' ? me : s.phase === 'ask' ? s.by : s.phase === 'wait' && s.by >= 0 && !s.note ? s.by : s.turn; let said = '', big = '', note = s.note, acts = [];
    const claim = this.CN[n] + '张 ' + s.rank, picks = s.sel.map((i) => hand[i]), liar = picks.some((c) => this.rk(c) !== rank);
    if (s.phase === 'ask') { said = this.NAME[s.by] + '扣下' + this.CN[n] + '张牌，说'; big = claim; note = (mine ? '你手里有' + this.CN[mine] + '张 ' + s.rank : '你手里没有 ' + s.rank) + '，桌上共 ' + s.pile.length + ' 张'; acts = [act('先信了', () => this.order('trust'), 'dim'), act('我不信！', () => this.order('doubt'), 'hot')]; }
    if (s.phase === 'wait') { said = s.by >= 0 ? this.NAME[s.by] + '报的是' : '等' + this.NAME[s.turn] + '起头'; big = s.by >= 0 ? claim : '……'; note = s.note || (s.by === me ? '看有没有人掀你' : ''); }
    if (s.phase === 'open') { said = this.NAME[s.lifter] + '掀了' + this.NAME[s.by] + '的' + claim; big = s.fake ? '唬人的' : '是真的'; note = s.pile.length + ' 张牌，全归' + this.NAME[s.loser]; acts = [act('接着打', () => this.settle(), 'go')]; }
    if (s.phase === 'over') { said = this.NAME[s.over] + '的牌出完了'; big = s.over ? '差一点' : '你赢了'; note = s.over ? '下局多掀他两次' : '一手也没被掀翻'; acts = [act('再来一局', () => this.again(), 'go')]; }
    if (s.phase === 'play') {
      said = lead ? '你起头，扣一到四张，报个点数' : '轮到你，扣几张都得说是'; big = lead ? (rank ? this.CN[s.sel.length] + '张 ' + rank : '你先来') : (this.CN[s.sel.length] || '几') + '张 ' + s.rank; note = !s.sel.length ? '点手牌来选' : liar ? '这手掺了假，别露馅' : '这手全是真的';
      acts = [...(lead ? [] : [act('不跟', () => this.order('pass'), 'dim')]), s.sel.length ? act(liar ? '唬他们' : '扣下去', () => this.order('play', { cards: picks, rank }), 'hot') : act('还没选牌', () => {}, 'off')];
    }
    const rows = hand.length > 13 ? 2 : 1, per = Math.ceil(hand.length / rows);
    return {
      asking: (s.phase === 'ask' || s.phase === 'wait') && n > 0, caught: s.phase === 'open', choosing: lead && s.sel.length > 0, stamp: s.fake ? '假的' : '真的', face: this.NAME[who][who ? 1 : 0], said, big, note, acts, bs: big.length > 4 ? '92px' : '100px',
      left: (390 - n * 76 - (n - 1) * 9) / 2 + 'px', backs: tilt.slice(0, n).map((r) => ({ r })),
      ranks: this.RANKS.map((r) => ({ r, go: () => this.setState({ claim: r }), bg: r === rank ? '#ffe0cb' : '#512a6d', ink: r === rank ? '#2d1145' : '#ffe0cb' })),
      fronts: s.laid.map((c, i) => { const o = this.card(c), fake = this.rk(c) !== s.rank; return { ...o, bg: fake ? '#e02a52' : '#fff', ink: fake ? '#fff' : o.ink, edge: fake ? '#861331' : '#a86a5b', suit: o.small || o.suit, r: tilt[i], wait: i * 0.16 + 's' }; }),
      hand: hand.map((c, i) => {
        const o = this.card(c === '8h' ? '8d' : c), row = rows > 1 && i < per ? 0 : 1, count = rows > 1 ? (row ? hand.length - per : per) : hand.length, t = (rows > 1 && row ? i - per : i) - (count - 1) / 2, gap = Math.min(33, 250 / Math.max(1, count - 1)), on = s.sel.includes(i), f = rows > 1 ? 0.35 : 1;
        return { ...o, name: c === '8h' ? '红桃8' : o.name, suit: c === '8h' ? this.card('7h').suit : o.suit, bg: on ? '#ffd98a' : '#fff3ea', on: String(on), ink: o.ink === '#17233f' ? '#2d1145' : '#c42146', x: (156 + t * gap).toFixed(1) + 'px', y: (18 + t * t * (gap * gap / 33 / 33) * 1.9 * f + (rows > 1 ? (row ? 26 : -34) : 0) - (on ? 22 : 0)).toFixed(1) + 'px', r: (t * 4.2 * (gap / 33) * f).toFixed(1) + 'deg',
          tap: () => { if (s.phase !== 'play') return; if (on) this.setState({ sel: s.sel.filter((k) => k !== i) }); else if (s.sel.length < 4) this.setState({ sel: [...s.sel, i], claim: s.sel.length ? s.claim : lead ? this.rk(c) : '' }); } };
      }),
      others: [1, 2, 3].map((k) => { const lit = who === k; return { ch: this.NAME[k][1], n: s.hands[k].length, bg: lit ? '#ffe0cb' : '#1f0a32', ink: lit ? '#2d1145' : '#ecd0dc', rim: lit ? '#ffe0cb' : '#6d4a86' }; })
    };
  }
