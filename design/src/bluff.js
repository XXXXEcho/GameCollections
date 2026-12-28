  // 唬牌：一副牌四个人，整轮跟同一个点数，掀错的人收走整堆，先出完的赢。单机和联机的服务器共用。
  // 单机的顺序：0 你，1 小林，2 大伟，3 老陈。me 是屏幕下方那一家；联机时服务器上 me 是 -1，谁是人机由 bot 说了算
  me = 0;
  bot(k) { return k !== this.me; }
  constructor(props) {
    super(props);
    const list = (s) => s.split(' '), hand = list('3s 4h 5d 7h 9c Js Jd Kd Ac'), laid = list('Kh Ks 7c'), rest = this.deck().filter((c) => ![...hand, ...laid].includes(c));
    this.RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']; this.NAME = ['你', '小林', '大伟', '老陈']; this.CN = ['', '一', '两', '三', '四'];
    // 陪练脾气不同，按人排：阿熊（只在联机时上桌）、小林、大伟、老陈、小橘。算法一样，毛病不一样：小林不爱掺假，大伟爱唬人又冲动，老陈最稳。
    // lie 多爱掺假，几乎不影响输赢；call 多爱掀人，差 0.01 难度就差不少；slip 是掂量要不要掀时看走眼的幅度；whim 是出牌时不挑最好那手的随意劲，难度主要靠它调。单位都是赢面
    // tell 是扣牌时的小动作：说假话、说真话时各多大机会露出来
    this.WAYS = [{ lie: 0, call: 0, slip: 0.16, whim: 0.05, tell: ['😅', 0.4, 0.3] }, { lie: -0.04, call: -0.005, slip: 0.16, whim: 0.05, tell: ['😅', 0.62, 0.12] }, { lie: 0.08, call: 0, slip: 0.24, whim: 0.06, tell: ['😏', 0.55, 0.4] }, { lie: 0, call: 0, slip: 0.1, whim: 0.05, tell: ['😌', 0.1, 0.55] }, { lie: 0.06, call: 0, slip: 0.2, whim: 0.055, tell: ['😏', 0.5, 0.3] }];
    // 判断用的数，拿自己对打几千局量出来的
    this.TUNE = { lead: 0.55, rough: 0.38, first: [0, 0.05, 0.5, 0.5, 0.3], follow: [0, 0.5, 0.12, 0.1, 0.05], dare: 0.015, doubt: 0.3, waver: 0.01 };
    this.fresh();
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
  again(first = 0) { const d = this.deck(); if (this.me < 0) this.mark(d); this.caught = [0, 0, 0, 0]; this.right = [0, 0, 0, 0]; this.seen = [0, 0, 0, 0]; this.fresh(); this.setState({ hands: [0, 1, 2, 3].map((k) => { const h = d.splice(0, 13); return this.bot(k) ? h : this.sort(h); }), over: null }); this.lead(first); }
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
    this.watch(who, cards, rank);
    this.setState({ tell: T && Math.random() < T[fake ? 1 : 2] ? T[0] : '', hands, pile: [...s.pile, ...cards], laid: cards, by: who, rank, turn: who, sel: [], passes: 0, note: '', passed: -1, doubt, phase: doubt.length ? 'ask' : 'wait' });
    if (!doubt.length) this.later(1300, () => this.others());
  }
  trust(k) { this.asked[k]++; const doubt = this.state.doubt.filter((i) => i !== k); this.setState({ doubt }); if (!doubt.length) this.others(); }
  way(k) { return this.WAYS[this.faces ? this.faces[k] : k] || this.WAYS[1]; }
  // 真人都信了，人机挨个掂量，从下家开始
  others() {
    const s = this.state, by = s.by; if (by < 0) return this.next();
    for (let i = 1; i < 4; i++) { const k = (by + i) % 4; if (!this.bot(k)) continue; if (this.doubts(k)) return this.lift(k); this.asked[k]++; }
    this.next();
  }
  lift(who) {
    this.asked[who]++; this.calls[who]++;
    const s = this.state, fake = s.laid.some((c) => this.rk(c) !== s.rank), loser = fake ? s.by : who; clearTimeout(this.timer); this.seen[s.by]++; if (fake) { this.caught[s.by]++; this.right[who]++; }
    this.know.forEach((m) => s.laid.forEach((c) => { m[c] = 4; }));
    this.setState({ phase: 'open', turn: s.by, sel: [], doubt: [], lifter: who, fake, loser });
    // 服务器上没人点“接着打”，等大家翻完看清了自己往下走
    if (this.me < 0) this.later(s.laid.length * 420 + 3700, () => this.settle());
  }
  settle() {
    const s = this.state, hands = s.hands.map((h, k) => (k === s.loser ? (this.bot(k) ? [...h, ...s.pile] : this.sort([...h, ...s.pile])) : h)), lead = s.fake ? s.lifter : s.by;
    if (this.me < 0) this.mark(hands[s.loser], hands[s.loser].map((c) => this.tags[c]));
    this.shift(4, s.loser); this.setState({ hands }); if (!hands[s.by].length) return this.finish(s.by);
    this.lead(lead);
  }
  lead(who) { this.shift(4, 5); this.credit = [0, 0, 0, 0]; this.setState({ tell: '', pile: [], laid: [], by: -1, rank: '', passes: 0, note: '', passed: -1, doubt: [], loser: -1, sel: [] }); this.go(who); }
  go(turn) { this.setState({ turn, sel: [], phase: this.bot(turn) ? 'wait' : 'play' }); if (this.bot(turn)) this.later(1000, () => this.think(turn)); }
  finish(k) { clearTimeout(this.timer); this.setState({ phase: 'over', over: k, turn: k }); }
  next() {
    const s = this.state; if (s.by >= 0 && !s.hands[s.by].length) return this.finish(s.by);
    const turn = (s.turn + 1) % 4; if (turn === s.by) return this.lead(s.by);
    this.go(turn);
  }
  pass(who) { this.setState({ note: this.NAME[who] + '不跟', passed: who, turn: who, phase: 'wait', sel: [] }); this.later(who === this.me ? 300 : 850, () => this.next()); }
  // ---- 人机怎么想 ----
  // 只用坐在那个位子上的人看得到、记得住的：自己的手牌、自己扣过什么、掀开过的牌归了谁、各家剩几张、这一圈报了几张。
  // know[k] 是 k 知道的每张牌在哪：0 到 3 在谁手里，4 在牌堆，5 出局了，带半个的是大概在，也许早被他当假牌扔了；credit[k] 是这一圈别人报的里头，k 估摸有几张真的；guess[k] 是 k 觉得刚扣的这手几成是假；asked、calls 是他有几回能掀、掀了几回
  fresh() { this.know = [{}, {}, {}, {}]; this.credit = [0, 0, 0, 0]; this.guess = [0, 0, 0, 0]; this.asked = [0, 0, 0, 0]; this.calls = [0, 0, 0, 0]; }
  shift(from, to) { this.know.forEach((m) => { for (const c in m) if (Math.floor(m[c]) === from) m[c] += to - from; }); }
  // 有人扣牌：他自己记得扣了什么；别人见过他手里有这个点数的，就当扣的是那几张，剩下的按可信几成来算
  watch(who, cards, rank) {
    const s = this.state, held = s.hands[who].length, lead = s.by < 0;
    this.know.forEach((m, k) => {
      if (k === who) return cards.forEach((c) => { m[c] = 4; });
      const p = this.guess[k] = this.fake(k, who, cards.length, rank, held, lead), his = Object.keys(m).filter((c) => Math.floor(m[c]) === who), had = his.filter((c) => this.rk(c) === rank).slice(0, cards.length);
      his.forEach((c) => { m[c] = (had.includes(c) ? 4 : who) + 0.5; }); this.credit[k] += (cards.length - had.length) * (1 - p);
    });
  }
  // u 张里至少有 need 张在他手里的机会，每张有 q 的机会在他手里；u 可以带小数
  atLeast(need, u, q) {
    if (need <= 0) return 1; const lo = Math.floor(u), f = u - lo; if (f > 0.001) return (1 - f) * this.atLeast(need, lo, q) + f * this.atLeast(need, lo + 1, q);
    let sum = 0; for (let i = need, c; i <= u; i++) { c = 1; for (let j = 0; j < i; j++) c = c * (u - j) / (j + 1); sum += c * q ** i * (1 - q) ** (u - i); } return sum;
  }
  // 报 n 张有几成是假的：真有这么多张的机会，对上“没有也硬说”的习惯。起头的人自己挑点数，两张多半真有，四张就难得。base 是起头那家的牌占整副的几成，跟牌时是 0
  odds(n, need, u, q, base, habit) {
    const T = this.TUNE, has = this.atLeast(need, u, q); if (has <= 0) return 1;
    const real = base ? has / Math.max(1 / 13, this.atLeast(n, 4, base)) : has, sham = base ? T.first[n] : T.follow[n] * (1.3 - has); return sham * habit / (sham * habit + real);
  }
  // 在 k 看来，who 拿着 held 张牌时报 n 张 rank，几成是假的
  fake(k, who, n, rank, held, lead) {
    const m = this.know[k], mine = this.state.hands[k]; let known = mine.length, there = 0, his = 0, gone = this.amount(k, rank), sure = gone;
    for (const c in m) { if (mine.includes(c)) continue; known++; const r = this.rk(c) === rank, vague = m[c] % 1 > 0; if (Math.floor(m[c]) === who) { his++; if (r) there++; } else if (r) { gone += vague ? 0.8 : 1; if (!vague) sure++; } }
    if (sure + n > 4) return 1;
    return Math.min(0.97, this.odds(n, n - there, Math.max(0, 4 - gone - there - this.credit[k]), Math.min(1, (held - his) / Math.max(1, 52 - known)), lead ? held / 52 : 0, this.habit(who)));
  }
  // 掀过他几回、几回是假的，慢慢摸出他爱不爱唬人
  habit(who) { return (this.caught[who] + 1.5) / (this.seen[who] - this.caught[who] + 1.5); }
  // 输赢主要看手里还有几种点数，张数多少关系不大：同点数的能一次出完。别人的只能照张数估
  kinds(n) { return 13 * (1 - (1 - n / 52) ** 4); }
  more(kinds, pile) { return 13 - (13 - kinds) * (1 - pile / 52) ** 4; }
  spread(k) { return this.state.hands.map((h, i) => (i === k ? new Set(h.map((c) => this.rk(c))).size : this.kinds(h.length))); }
  // k 的赢面：各家还有几种点数，谁起头
  hope(kinds, lead, k) {
    const T = this.TUNE; if (kinds.includes(0)) return kinds[k] ? 0 : 1;
    let sum = 0, own = 0; kinds.forEach((n, i) => { const w = Math.exp(-T.rough * n + (i === lead ? T.lead : 0)); sum += w; if (i === k) own = w; }); return own / sum;
  }
  // k 掀 by 报的 n 张，赢面多多少：p 是假的机会，kinds 是扣完以后各家还有几种点数。掀错收回来的 n 张是同一个点数，只多一种
  swing(k, by, n, p, kinds, pile) {
    const take = (who, more) => kinds.map((x, i) => (i === who ? this.more(x, more) : x));
    return p * this.hope(take(by, pile), k, k) + (1 - p) * this.hope(take(k, pile - n + 1), by, k) - this.hope(kinds, -1, k);
  }
  doubts(k) {
    const s = this.state, p = this.guess[k];
    // 对不上数的必掀；最后一手没人掀就让他赢了，掀错也不亏
    if (!s.hands[s.by].length || p === 1) return true;
    // 多半是真的就不去碰，哪怕牌堆小、掀错也不疼：乱掀看着像没过脑子，牌堆也攒不起来
    return p > this.TUNE.doubt && this.swing(k, s.by, s.laid.length, p, this.spread(k), s.pile.length) + this.way(k).call + (Math.random() - 0.5) * this.way(k).slip > this.TUNE.dare;
  }
  // 老掀的人，唬他就得小心；从来不掀的，胆子可以大些。p 是照道理他会掀的机会
  wary(k, p) { const rate = (this.calls[k] + 1.2) / (this.asked[k] + 4); return rate > 0.45 ? p + (1 - p) * (rate - 0.45) / 0.55 : p * Math.min(1, rate / 0.15); }
  // who 报 n 张，三家里各有多大机会来掀。掀开过的牌归了谁，他们也都记得
  risk(who, n, rank, kinds, pile, lead) {
    const s = this.state, m = this.know[who], mine = s.hands[who], seen = Object.keys(m).filter((c) => !mine.includes(c)), free = 52 - mine.length - seen.length, u = Math.max(0, 4 - this.amount(who, rank) - seen.filter((c) => this.rk(c) === rank).length - this.credit[who]), held = mine.length, shown = seen.filter((c) => m[c] < 4 && this.rk(c) === rank).length;
    kinds = kinds.map((x, k) => (k === who ? this.kinds(held - n) : x));
    return [1, 2, 3].map((i) => {
      const k = (who + i) % 4, has = seen.filter((c) => Math.floor(m[c]) === k), q = Math.min(1, (s.hands[k].length - has.length) / Math.max(1, free)); let sum = 0;
      for (let x = 0; x <= Math.ceil(u); x++) { const chance = this.atLeast(x, u, q) - this.atLeast(x + 1, u, q); if (chance < 0.001) continue; const left = 4 - shown - x - this.credit[k], p = shown + x + n > 4 ? 1 : this.odds(n, n, Math.max(0, left), held / 39, lead ? held / 52 : 0, this.habit(who)); sum += chance * (p === 1 ? 1 : p < this.TUNE.doubt ? 0 : 1 / (1 + Math.exp((this.TUNE.dare - this.swing(k, who, n, p, kinds, pile)) / this.TUNE.waver))); }
      return this.wary(k, sum);
    });
  }
  // 替他挑一手；没有合适的就返回空，不跟。honest 是只说真话，替托管的真人打时用
  choose(who, honest) {
    const s = this.state, h = s.hands[who], T = this.TUNE, by = {}; h.forEach((c) => (by[this.rk(c)] = by[this.rk(c)] || []).push(c));
    const ranks = Object.keys(by).sort((a, b) => by[b].length - by[a].length);
    if (honest) { const rank = s.rank || ranks[0]; return by[rank] ? { cards: by[rank], rank } : null; }
    // 掺假先扔零碎的，成对成三的留着以后说真话
    const loose = ranks.flatMap((r) => by[r].map((c) => ({ c, r, n: by[r].length + Math.random() * 0.5 }))).sort((a, b) => a.n - b.n), now = this.spread(who), lead = !s.rank, W = this.way(who);
    const list = lead ? [] : [{ v: this.hope(now, -1, who) }];
    for (const rank of lead ? this.RANKS : [s.rank]) {
      const real = by[rank] || [], junk = loose.filter((x) => x.r !== rank);
      for (let n = 1; n <= Math.min(4, h.length); n++) {
        const pile = s.pile.length + n, risk = n < h.length ? this.risk(who, n, rank, now, pile, lead) : [1, 0, 0]; let calm = 1; risk.forEach((p) => { calm *= 1 - p; });
        const total = risk[0] + risk[1] + risk[2] || 1;
        for (let sham = Math.max(0, n - real.length); sham <= Math.min(n, junk.length); sham++) {
          // 明摆着会被掀就别硬唬
          if (sham && calm < 0.15) continue;
          const cards = [...real.slice(0, n - sham), ...junk.slice(0, sham).map((x) => x.c)], left = new Set(h.filter((c) => !cards.includes(c)).map((c) => this.rk(c))).size, then = now.map((x, k) => (k === who ? left : x));
          let bad = 0; risk.forEach((p, i) => { const k = (who + i + 1) % 4, loser = sham ? who : k; if (p) bad += p / total * this.hope(then.map((x, j) => (j !== loser ? x : sham ? this.more(now[who], s.pile.length) : this.more(x, pile - n + 1))), sham ? k : who, who); });
          list.push({ cards, rank, sham: sham > 0, v: calm * this.hope(then, -1, who) + (1 - calm) * bad + (sham ? W.lie * calm : 0) });
        }
      }
    }
    // 差不多好的几手里随手挑，免得被摸出套路。真话、假话各算一份，假话花样多也不占便宜
    const count = { true: 0, false: 0, undefined: 0 }; list.forEach((x) => { count[x.sham]++; });
    const best = Math.max(...list.map((x) => x.v)); let sum = 0; list.forEach((x) => { x.w = Math.exp((x.v - best) / W.whim) / count[x.sham]; sum += x.w; }); let at = Math.random() * sum; const got = list.find((x) => (at -= x.w) < 0) || list[0];
    return got.cards ? { cards: got.cards, rank: got.rank } : null;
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
