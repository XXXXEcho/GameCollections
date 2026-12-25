  // 掼蛋单机：你和对家一伙。从 2 打起，赢的一方升级，先打过 A 赢整场；红桃级牌是逢人配。第二副起先进贡、还贡再出牌。
  // 座位逆时针：0 你，1 下家小林（右），2 对家大伟（上），3 上家老陈（左）
  constructor(props) {
    super(props);
    const list = (s) => s.split(' ');
    this.lv = '8'; this.ORDER = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']; this.NAME = ['你', '小林', '大伟', '老陈'];
    const mine = list('BJ SJ 8s 8h As Ad Kh Ks Kc Qd Js Jh 10s 10h 10c 10d 9c 9d 7h 7s 7d 6c 5s 5h 4d 4c 3s'), played = list('9h 9s 9c 4s 4h'), rest = this.deck(); [...mine, ...played].forEach((c) => rest.splice(rest.indexOf(c), 1));
    this.state = { hands: [mine, rest.splice(0, 9), rest.splice(0, 11), rest.splice(0, 14)], trick: { by: 1, cards: played, ...this.kinds(played)[0] }, turn: 0, passes: 2, says: ['', '三带二', '不要', '不要'], out: [], sel: [], over: null, tribute: null, fresh: '' };
    this.tip = -1;
  }
  componentWillUnmount() { clearTimeout(this.timer); }
  get wild() { return this.lv + 'h'; }
  // 新的一场：两边都从 2 打起
  match() { this.levels = [0, 0]; this.lead = 0; this.before = null; this.again(); }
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
    wild.forEach((_, w) => sets.push(wild.slice(0, w + 1)));
    ranks.filter((t) => !joker(t)).forEach((t) => ranks.filter((p) => p !== t).forEach((p) => { const a = Math.max(0, 3 - num(t)), b = Math.max(0, 2 - num(p)); if (a + b <= wild.length && !(b && joker(p))) sets.push([...pick(t, 3), ...wild.slice(0, a), ...pick(p, 2), ...wild.slice(a, a + b)]); }));
    // 连着的几种，缺的用逢人配补；同花顺每门花色单独找
    const run = (len, each, from) => { for (let a = 1; a <= 15 - len; a++) { const got = Array.from({ length: len }, (_, i) => from(a + i === 1 ? 'A' : this.ORDER[a + i - 2]).slice(0, each)), lack = len * each - got.flat().length; if (lack <= wild.length) sets.push([...got.flat(), ...wild.slice(0, lack)]); } };
    [[5, 1], [3, 2], [2, 3]].forEach(([len, each]) => run(len, each, (r) => by.get(r) || []));
    'shcd'.split('').forEach((q) => run(5, 1, (r) => (by.get(r) || []).filter((c) => c.slice(-1) === q)));
    ranks.filter((r) => num(r) > 4 && !joker(r)).forEach((r) => wild.forEach((_, w) => sets.push([...pick(r, 4), ...wild.slice(0, w + 1)])));
    if (num('BJ') === 2 && num('SJ') === 2) sets.push([...by.get('BJ'), ...by.get('SJ')]);
    return sets.map((cards) => {
      const as = this.kinds(cards).find((k) => this.beats(k, target)); if (!as) return null;
      let cost = as.key + (as.tier ? 200 + as.tier * 20 : 0); this.tally(cards.filter((c) => c !== this.wild)).forEach((n, r) => { const more = num(r) - n; if (more) cost += num(r) > 3 ? 60 : 9; }); cost += cards.filter((c) => c === this.wild).length * 40; if (as.kind === '三带二') cost += this.val(this.rank(cards.filter((c) => c !== this.wild).at(-1))) * 0.6; return { cards, ...as, cost };
    }).filter(Boolean).sort((a, b) => (target ? a.cost - b.cost : a.cost - a.cards.length * 4 - (b.cost - b.cards.length * 4)));
  }
  alive(k, s = this.state) { return !s.out.includes(k); }
  play(who, move) {
    const s = this.state, left = [...s.hands[who]]; move.cards.forEach((c) => left.splice(left.indexOf(c), 1));
    const hands = s.hands.map((h, k) => (k === who ? left : h)), out = left.length ? s.out : [...s.out, who], says = s.says.map((t, k) => (k === who ? move.kind : s.trick && k !== s.trick.by ? '' : t));
    this.tip = -1; if (!this.bot(who)) this.unlock(move.cards);
    this.setState({ hands, out, says: says.map((t, k) => (k === who ? t : '')), ...(who !== this.me ? {} : { sel: [] }), fresh: who !== this.me ? s.fresh : '', passes: 0, trick: { by: who, cards: move.cards, kind: move.kind, key: move.key, tier: move.tier } });
    const both = (a) => out.includes(a) && out.includes(a + 2); if (both(0) || both(1) || out.length > 2) return this.finish(out);
    this.next(who);
  }
  pass(who) { this.setState({ says: this.state.says.map((t, k) => (k === who ? '不要' : t)), ...(who !== this.me ? {} : { sel: [] }), passes: this.state.passes + 1 }); this.tip = -1; this.next(who); }
  next(from) {
    const s = this.state, live = [0, 1, 2, 3].filter((k) => this.alive(k)), after = (k) => { do k = (k + 1) % 4; while (!this.alive(k)); return k; }; let turn = after(from), trick = s.trick;
    // 一圈没人要就重新领出；出完的人由对家接风
    if (trick && s.passes >= live.filter((k) => k !== trick.by).length) { const by = trick.by, mate = (by + 2) % 4; turn = this.alive(by) ? by : this.alive(mate) ? mate : after(by); trick = null; this.setState({ says: ['', '', '', ''] }); }
    this.setState({ turn, trick, passes: trick ? s.passes : 0 }); clearTimeout(this.timer); if (this.bot(turn)) this.timer = setTimeout(() => this.think(turn), (this.alive(this.me) ? 800 + Math.random() * 400 : 600) + (trick && trick.tier && !s.passes ? 650 : 0));
    // 一张都压不过就不用点了，看一眼自动过
    else this.stuck();
  }
  stuck() { const { trick, hands, turn } = this.state; if (trick && !this.plays(hands[turn], trick).length) this.timer = setTimeout(() => this.pass(turn), 1500); }
  // ---- 理牌 ----
  // 一手牌值几分：越小的牌越想早点脱手（接近 1），能拿回出牌权的大牌接近 0，炸弹是负的
  worth(kind, key, tier) {
    if (tier) return tier > 90 ? -2.2 : -0.5 - (tier - 4) * 0.25 - key * 0.01;
    const top = kind === '单张' ? { 14: 0.25, 15: 0.45, 16: 0.65, 17: 0.95 } : { 13: 0.15, 14: 0.35, 15: 0.6, 16: 0.9, 17: 1 };
    return 1 - (['顺子', '三连对', '钢板'].includes(kind) ? (key / 13) ** 3 * 0.5 : top[key] || key * 0.008);
  }
  // 把一手牌拆成最少几手出完：试各种顺子、连对、钢板、同花顺的组合，剩下的按点数归堆
  arrange(hand) {
    const name = [...hand].sort().join(), old = (this.memo ||= new Map()).get(this.lv + name); if (old) return old;
    const O = this.ORDER, wild = hand.filter((c) => c === this.wild), left = O.map(() => [0, 0, 0, 0]), n = O.map(() => 0), at = (k) => (k === 1 ? 12 : k - 2), jokers = { BJ: 0, SJ: 0 };
    hand.forEach((c) => { if (c === this.wild) return; if (c in jokers) return jokers[c]++; const r = O.indexOf(c.slice(0, -1)); n[r]++; left[r]['shcd'.indexOf(c.slice(-1))]++; });
    const list = []; for (let a = 1; a <= 10; a++) for (let q = 0; q < 4; q++) list.push({ kind: '同花顺', a, q, len: 5, each: 1, tier: 6 });
    [['顺子', 5, 1], ['三连对', 3, 2], ['钢板', 2, 3]].forEach(([kind, len, each]) => { for (let a = 1; a <= 15 - len; a++) list.push({ kind, a, len, each, tier: 0 }); });
    list.forEach((g) => { g.cost = this.worth(g.kind, g.a, g.tier); g.at = Array.from({ length: g.len }, (_, i) => at(g.a + i)); });
    const vals = O.map((r) => this.val(r)), cost = (v, m) => (m > 3 ? this.worth('', v, m > 5 ? m + 1 : m) : m ? this.worth(m === 1 ? '单张' : '对子', v, 0) : 0), table = vals.map((v) => Array.from({ length: 11 }, (_, m) => cost(v, m)));
    const joke = jokers.BJ === 2 && jokers.SJ === 2 ? this.worth('', 0, 99) : cost(17, jokers.BJ) + cost(16, jokers.SJ);
    let best = null, tries = 0;
    const settle = (runs, sum, spare) => {
      // 逢人配补给最划算的那堆，再让三张带走最小的对子
      const m = [...n], put = []; let total = sum + joke;
      for (let w = 0; w < spare; w++) { let to = -1, gain = 1 - 0.45 - 1e-9; for (let r = 0; r < 13; r++) if (m[r]) { const d = table[r][m[r] + 1] - table[r][m[r]]; if (d < gain) { gain = d; to = r; } } if (to < 0) total += this.worth('单张', 15, 0); else { m[to]++; put.push(to); } }
      const pairs = []; let triples = 0; for (let r = 0; r < 13; r++) { total += table[r][m[r]]; if (m[r] === 3) triples++; if (m[r] === 2) pairs.push(table[r][2]); }
      pairs.sort((x, y) => y - x).slice(0, triples).forEach((x) => { total -= x; });
      if (!best || total < best.total - 1e-9) best = { total, runs: [...runs], put };
    };
    const search = (from, runs, sum, spare) => {
      settle(runs, sum, spare); if (runs.length === 4) return;
      for (let i = from; i < list.length && tries < 4000; i++) {
        const g = list[i], flush = g.q !== undefined; let lack = 0, ok = true;
        for (const r of g.at) { const have = flush ? left[r][g.q] : n[r]; if (have < g.each) { lack += g.each - have; if (!flush || lack > spare) { ok = false; break; } } }
        if (!ok) continue; tries++;
        const took = g.at.map((r) => { const used = Math.min(g.each, flush ? left[r][g.q] : n[r]); n[r] -= used; if (flush) left[r][g.q] -= used; return used; });
        search(i, [...runs, g], sum + g.cost, spare - lack);
        g.at.forEach((r, k) => { n[r] += took[k]; if (flush) left[r][g.q] += took[k]; });
      }
    };
    search(0, [], 0, wild.length);
    // 按选好的分法把真牌一张张分进去；同花顺先挑，免得花色被顺子抢走
    const pool = [...hand], pull = (test) => { const i = pool.findIndex(test); return i < 0 ? null : pool.splice(i, 1)[0]; }, groups = [], rankOf = (r) => (c) => c !== this.wild && c.length > 1 && c.slice(0, -1) === O[r] && !(c in jokers);
    best.runs.forEach((g) => groups.push(g.at.flatMap((r) => Array.from({ length: g.each }, () => pull(g.q === undefined ? rankOf(r) : (c) => c === O[r] + 'shcd'[g.q] && c !== this.wild) || pull((c) => c === this.wild)))));
    O.forEach((_, r) => { const set = pool.filter(rankOf(r)); set.forEach((c) => pool.splice(pool.indexOf(c), 1)); best.put.filter((x) => x === r).forEach(() => set.push(pull((c) => c === this.wild))); if (set.length) groups.push(set); });
    const J = pool.filter((c) => c in jokers); if (J.length === 4) groups.push(J); else ['BJ', 'SJ'].forEach((r) => { const set = J.filter((c) => c === r); if (set.length) groups.push(set); }); pool.filter((c) => c === this.wild).forEach((c) => groups.push([c]));
    const out = groups.map((cards) => ({ cards, ...this.kinds(cards)[0] }));
    const plan = { cost: best.total, groups: out }; if (this.memo.size > 400) this.memo.clear(); this.memo.set(this.lv + name, plan); return plan;
  }
  // 拆好的牌合成一手一手能出的：三张带上最小的对子
  hands(hand) {
    const all = this.arrange(hand).groups.map((g) => ({ ...g })), pairs = all.filter((g) => g.kind === '对子').sort((a, b) => a.key - b.key);
    all.filter((g) => g.kind === '三张').sort((a, b) => a.key - b.key).forEach((t) => { const p = pairs.shift(); if (!p || p.key > 14) return; t.cards = [...t.cards, ...p.cards]; t.kind = '三带二'; p.gone = true; });
    return all.filter((g) => !g.gone);
  }
  after(hand, cards) { const rest = [...hand]; cards.forEach((c) => rest.splice(rest.indexOf(c), 1)); return rest; }
  // 领出的先后：小牌、张数多的先走；快出完时先出大的抢住，最后一手跟着走掉
  leads(who) {
    const s = this.state, all = this.hands(s.hands[who]), plain = all.filter((g) => !g.tier), foes = [(who + 1) % 4, (who + 3) % 4].map((k) => s.hands[k].length), mate = s.hands[(who + 2) % 4].length;
    if (plain.length <= 1 && all.length > 1) return all.sort((a, b) => !!b.tier - !!a.tier || a.tier - b.tier || a.key - b.key);
    if (plain.length === 2) plain.sort((a, b) => this.worth(a.kind, a.key, 0) - this.worth(b.kind, b.key, 0));
    else {
      const score = (g) => { const n = g.cards.length, w = this.worth(g.kind, g.key, 0); return w * 1.6 - g.key * 0.05 + n * 0.09 - (foes.includes(n) && w > 0.4 ? (n < 3 ? 1.2 : 0.4) : 0) + (mate === n && n < 3 ? 0.9 - g.key * 0.05 : 0); };
      plain.sort((a, b) => score(b) - score(a));
    }
    return [...plain, ...all.filter((g) => g.tier).sort((a, b) => a.tier - b.tier || a.key - b.key)];
  }
  // 跟牌：每种出法都看看剩下的牌还顺不顺。loss 越小越划算，负数是白白脱手一组
  follows(who, limit = 16) {
    const hand = this.state.hands[who], base = this.arrange(hand).cost, all = this.plays(hand, this.state.trick), rate = (q) => ({ ...q, loss: this.arrange(this.after(hand, q.cards)).cost - base });
    const sort = (list) => list.map(rate).sort((a, b) => a.loss - b.loss || a.key - b.key); return { plain: sort(all.filter((q) => !q.tier).slice(0, limit)), bombs: sort(all.filter((q) => q.tier).slice(0, 8)) };
  }
  think(who) { if (!this.bot(who)) return; if (this.vacant === who) return this.wait(300, () => this.think(who)); const move = this.choose(who); if (move) this.play(who, move); else this.pass(who); }
  choose(who) {
    const s = this.state, t = s.trick, hand = s.hands[who], last = this.kinds(hand).find((k) => this.beats(k, t)); if (last) return { cards: hand, ...last };
    if (!t) return this.leads(who)[0];
    const { plain, bombs } = this.follows(who), best = plain[0], owner = s.hands[t.by].length;
    if ((t.by + 2) % 4 === who) return best && best.loss < -0.75 && owner > 5 && t.key < 10 && best.key < 14 ? best : null;
    const near = owner > 0 && owner < 7, limit = near ? 0.35 : owner < 11 ? 0 : -0.3; if (best && best.loss < limit) return best;
    // 炸弹留着：对手快出完，或者炸完自己只剩一手，才舍得
    const b = bombs[0]; if (!b) return null;
    const rest = this.hands(this.after(hand, b.cards)), plainLeft = rest.filter((g) => !g.tier).length, more = rest.length - plainLeft;
    return plainLeft <= 1 || near || (owner < 11 && more) || (more > 1 && t.key > 9 && Math.random() < 0.4) || (t.tier && more && hand.length < 15) ? b : null;
  }
  // ---- 提示 ----
  // 没露面的牌：自己手里和打过的都看得见，剩下的只知道在别人手里，不知道在谁手里
  unknown(who) { const cards = this.state.hands.filter((_, k) => k !== who).flat(), m = this.tally(cards); return { count: (r) => m.get(r) || 0, size: cards.length || 1 }; }
  // 这一手收得住的机会：两个对手都压不过
  holds(who, g, seen) {
    const size = g.cards.length, foes = [1, 3].map((d) => this.state.hands[(who + d) % 4].length).filter(Boolean); if (foes.every((n) => n < size)) return 1;
    // 手里 n 张的人，有某个点数至少 need 张的机会
    const has = (n, r, need) => { const p = Math.min(1, n / seen.size), c = seen.count(r); let less = 0, ways = 1; for (let i = 0; i < need && i <= c; i++) { less += ways * p ** i * (1 - p) ** (c - i); ways = ways * (c - i) / (i + 1); } return Math.max(0, 1 - less); };
    const bomb = (n, over) => 1 - this.ORDER.reduce((none, r) => (this.val(r) > over ? none * (1 - has(n, r, 4)) : none), 1), need = { 单张: 1, 对子: 2, 三张: 3, 三带二: 3 }[g.kind], [len, each] = { 顺子: [5, 1], 三连对: [3, 2], 钢板: [2, 3] }[g.kind] || [];
    return foes.reduce((keep, n) => {
      if (g.tier) return keep * (1 - (g.tier > 5 ? 0.25 : 0.6) * bomb(n, g.tier === 4 ? g.key : -1));
      let none = 1 - 0.3 * bomb(n, -1);
      if (n >= size && need) [...this.ORDER, ...(need < 3 ? ['SJ', 'BJ'] : [])].forEach((r) => { if (this.val(r) > g.key) none *= 1 - has(n, r, need); });
      if (n >= size && !need) for (let a = g.key + 1; a <= 15 - len; a++) none *= 1 - Array.from({ length: len }, (_, i) => has(n, a + i === 1 ? 'A' : this.ORDER[a + i - 2], each)).reduce((x, y) => x * y, 1);
      return keep * none;
    }, 1);
  }
  // 每种出法打个分，好的在前。看四样：剩下的牌顺不顺、收不收得住、能不能一路走完、会不会喂了快出完的对手。不要也算一种
  advise(who = this.me) {
    const s = this.state, t = s.trick, hand = s.hands[who], n = [0, 1, 2, 3].map((d) => s.hands[(who + d) % 4].length), foes = [n[1], n[3]].filter(Boolean), low = Math.min(...foes), last = this.kinds(hand).find((k) => this.beats(k, t));
    if (last) return [{ cards: hand, ...last, score: 99, why: '一手走完' }];
    // 同花顺、顺子里的牌排到后面，凑别的牌时不先拿它们
    const seen = this.unknown(who), plan = this.arrange(hand), tied = plan.groups.filter((g) => g.tier || g.cards.length > 4).flatMap((g) => g.cards), order = [...this.after(hand, tied), ...tied], all = this.plays(order, t), plain = all.filter((q) => !q.tier);
    const list = [...(t ? [] : this.hands(hand)), ...plain.slice(0, t ? 30 : 20), ...(t ? all.filter((q) => q.tier).slice(0, 10) : [])], had = new Set(), out = [];
    list.forEach((q) => {
      const name = q.kind + q.key + q.cards.map((c) => (c === this.wild ? '*' : this.rank(c))).sort().join(); if (had.has(name)) return; had.add(name);
      const size = q.cards.length, left = this.after(hand, q.cards), loss = this.arrange(left).cost - plan.cost, hold = this.holds(who, q, seen), rest = this.hands(left), way = rest.map((g) => this.holds(who, g, seen)).sort((a, b) => a - b).slice(1).reduce((a, b) => a * b, hold);
      let score = 0.4 * hold + 0.8 * way - loss;
      foes.forEach((k) => { if (k < 7 && k === size && !q.tier) score -= 0.8 * (1 - hold); });
      if (!t) score += size * 0.09 - (q.tier ? 0 : q.key * 0.05) + (n[2] === size && size < 3 ? 0.6 - q.key * 0.035 : 0);
      if (q.tier) score -= low < 7 ? 0.18 : low < 11 ? 0.42 : 0.6;
      // 三张别带走 A、级牌这样的大对子
      if (q.kind === '三带二') this.tally(q.cards).forEach((k, r) => { if (k < 3 && this.val(r) !== q.key && this.val(r) > 13) score -= 0.4; });
      out.push({ ...q, loss, hold, sure: rest.length < 4 && way > 0.7, score });
    });
    if (t) {
      const own = (t.by + 2) % 4 === who, keep = this.holds(who, t, seen), k = s.hands[t.by].length, only = !plain.length;
      out.push({ pass: true, cards: [], score: own ? 0.5 + 0.5 * keep + (k < 7 ? 0.5 : 0) : -(k < 7 ? 0.8 : k < 11 ? 0.3 : 0) * keep, why: own ? '对家的牌，让他走' : only ? '只有炸弹能压，先留着' : '压得过但要拆牌，不如不要' });
    }
    out.forEach((q) => {
      if (q.why) return; const size = q.cards.length;
      q.why = q.sure ? '出了它，后面一路能走完' : q.tier ? (low < 7 ? '对手快出完了，炸他' : '炸了抢出牌权') : q.loss > 0.3 ? (low < 7 ? '要拆牌，但得拦住对手' : '要拆开别的牌') : !t && low < 3 && size !== low ? '对手只剩 ' + low + ' 张，别出' + (low < 2 ? '单张' : '对子') : q.hold > 0.7 ? '多半没人压得过' : size > 4 ? '一次走 ' + size + ' 张' : t ? '顺手走一手小的' : '小牌先走';
    });
    return out.sort((a, b) => b.score - a.score);
  }
  // 点一下选最好的，再点换下一种；该不要的时候就劝你不要
  hint() {
    const s = this.state; if (this.bot(s.turn)) return; if (s.trick && !this.plays(s.hands[this.me], s.trick).length) return this.order('pass');
    if (this.tip < 0) { const all = this.advise(), top = all[0]; this.tips = all.filter((q) => q === top || !q.pass).slice(0, 12); }
    this.tip = (this.tip + 1) % this.tips.length; this.pick(this.tips[this.tip].cards);
  }
  // 正在提示的那一种；自己动过牌就没有了
  get advice() { return this.tip < 0 || !this.tips ? null : this.tips[this.tip]; }
  finish(out) {
    clearTimeout(this.timer); const mate = (out[0] + 2) % 4, order = [...out, ...[0, 1, 2, 3].filter((k) => !out.includes(k))], place = out.length === 2 ? 2 : order.indexOf(mate) + 1, up = 5 - place, us = out[0] % 2 === this.me % 2;
    // 过 A：这副打的就是自己这边的 A，拿到头游，搭档不是末游
    const team = out[0] % 2, side = us ? '我们' : '他们'; let won = false, text = side + '升 ' + up + ' 级';
    const from = this.levels && [...this.levels]; if (this.levels) { const was = this.levels[team]; won = was === 12 && this.lead === team && place < 4; this.levels[team] = Math.min(12, was + up); this.lead = team; if (was === 12) text = won ? '打过 A 了' : place === 4 ? '搭档末游，A 没过，下副再打 A' : side + '下副打 A'; }
    this.before = won ? null : { order, both: out.length === 2 }; this.rising();
    this.setState({ over: { won, us, from, to: this.levels && [...this.levels], place, up, order, big: won ? (us ? '打过 A，赢了整场' : '他们打过 A 了') : us ? '赢了' : '输了', text: this.NAME[out[0]] + '头游，' + text } });
  }
  again() {
    clearTimeout(this.timer); if (this.levels) { if (this.state.over && this.state.over.won) { this.levels = [0, 0]; this.lead = 0; } this.lv = this.ORDER[this.levels[this.lead]]; }
    const d = this.deck(), hands = [0, 1, 2, 3].map(() => d.splice(0, 27)); this.tip = -1; this.locks = []; this.deals = (this.deals || 0) + 1; this.newRound();
    this.setState({ hands, trick: null, turn: -1, passes: 0, says: ['', '', '', ''], out: [], sel: [], over: null, tribute: null, fresh: '' });
    if (this.before) this.wait(900, () => this.tribute()); else this.start(Math.floor(Math.random() * 4));
  }
  wait(ms, fn) { clearTimeout(this.timer); this.timer = setTimeout(fn, ms); }
  start(turn) { this.setState({ turn, tribute: null, sel: [], says: ['', '', '', ''] }); if (this.bot(turn)) this.wait(900, () => this.think(turn)); }
  // 站起来时，轮到你的那一步由替你的人接着走
  handOver(who = this.me) {
    const { tribute: t, turn, over } = this.state, owed = this.choices(who); if (over) return;
    if (owed) this.wait(900, () => this.seated(who, () => this.gather(0), (ms, fn) => this.wait(ms, fn))); else if (!t && turn === who) this.wait(900, () => this.think(turn));
  }
  // 又坐回来：还等着的那一步交还给你
  takeOver() {
    const { tribute: t, turn, over } = this.state, owed = this.choices(); if (over) return;
    if (owed) { clearTimeout(this.timer); this.setState({ sel: [this.state.hands[this.me].indexOf(t.step === 'give' ? owed[0] : this.spare(this.me))] }); } else if (!t && turn === this.me) { clearTimeout(this.timer); this.stuck(); }
  }
  look(k) { this.me = k; this.tip = -1; this.locks = []; this.setState({ sel: [], fresh: '' }); }

  // ---- 进贡、还贡、抗贡 ----
  // 上副末游把最大的牌给头游；两人都没跑掉（双下）就各给一张，大的归头游，小的归二游
  tribute() {
    const { order, both } = this.before, givers = both ? [order[2], order[3]] : [order[3]], { hands } = this.state;
    // 进贡的一方凑齐两张大王就不用进贡，头游先出
    if (givers.reduce((n, k) => n + hands[k].filter((c) => c === 'BJ').length, 0) === 2) {
      this.setState({ tribute: { step: 'refuse', gifts: [], givers }, says: this.NAME.map((_, k) => (givers.includes(k) && hands[k].includes('BJ') ? '抗贡' : '')) }); return this.wait(2200, () => this.start(order[0]));
    }
    this.paid = {}; this.setState({ tribute: { step: 'give', givers, gifts: [] } });
    if (this.choices()) this.setState({ sel: [hands[this.me].indexOf(this.dues(this.me)[0])] }); this.gather(500);
  }
  // 能进贡的：红桃级牌除外最大的点数，花色随便挑
  dues(who) { const list = this.state.hands[who].filter((c) => c !== this.wild), top = Math.max(...list.map((c) => this.val(this.rank(c)))); return [...new Set(list.filter((c) => this.val(this.rank(c)) === top))]; }
  // 能还的：10 以下（含 10）、不是级牌；一张都没有就还最小的
  returns(who) {
    const hand = this.state.hands[who], low = hand.filter((c) => { const v = this.val(this.rank(c)); return v <= 10; }); if (low.length) return [...new Set(low)];
    const least = Math.min(...hand.map((c) => this.val(this.rank(c)))); return [...new Set(hand.filter((c) => this.val(this.rank(c)) === least))];
  }
  // 要交牌的真人都选好了才往下走；人机的由它自己挑
  gather(ms = 300) {
    const t = this.state.tribute, give = t?.step === 'give'; if (!give && t?.step !== 'back') return;
    if ((give ? t.givers : t.gifts.map((g) => g.to)).every((k) => this.bot(k) || this.paid[k])) this.wait(ms, () => (give ? this.give() : this.back()));
  }
  // 真人的每一步都走这里，联机时由服务器调用。不该他走、走法不成立就不理，返回假
  order(kind, data, who = this.me) {
    const s = this.state, hand = s.hands[who]; if (s.over || !hand) return false;
    if (kind === 'pay') { const list = this.choices(who); if (!list || !list.includes(data)) return false; this.paid[who] = data; this.setState({}); this.gather(0); return true; }
    if (s.tribute || s.turn !== who) return false;
    if (kind === 'pass') { if (!s.trick) return false; clearTimeout(this.timer); this.pass(who); return true; }
    if (kind !== 'play' || !Array.isArray(data) || !data.length || data.length > hand.length) return false;
    const left = [...hand]; if (!data.every((c) => { const i = left.indexOf(c); return i >= 0 && left.splice(i, 1); })) return false;
    const as = this.kinds(data).find((k) => this.beats(k, s.trick)); if (!as) return false; clearTimeout(this.timer); this.play(who, { cards: data, ...as }); return true;
  }
  give() {
    const { order, both } = this.before, { givers } = this.state.tribute, gifts = givers.map((from) => ({ from, card: this.paid[from] || this.dues(from)[0] })), worth = (g) => this.val(this.rank(g.card));
    if (both) {
      // 两张一样大：头游的下家给头游，另一家给二游
      const [a, b] = worth(gifts[0]) === worth(gifts[1]) ? [...gifts].sort((x) => (x.from === (order[0] + 1) % 4 ? -1 : 1)) : [...gifts].sort((x, y) => worth(y) - worth(x)); a.to = order[0]; b.to = order[1];
    } else gifts[0].to = order[0];
    this.leader = gifts.find((g) => g.to === order[0]).from;
    this.setState({ sel: [], hands: this.move(gifts.map((g) => [g.from, g.card])), says: this.NAME.map((_, k) => (givers.includes(k) ? '进贡' : '')), tribute: { step: 'gave', givers, gifts } });
    this.wait(1500, () => this.reach());
  }
  // 从几家手里拿走牌，再加到几家手里
  move(out, add = []) { return this.state.hands.map((h, k) => { const left = [...h]; out.forEach(([who, c]) => { if (who === k) left.splice(left.indexOf(c), 1); }); add.forEach(([who, c]) => { if (who === k) left.push(c); }); return left; }); }
  reach() {
    const t = this.state.tribute, me = t.gifts.find((g) => g.to === this.me);
    this.paid = {}; this.setState({ hands: this.move([], t.gifts.map((g) => [g.to, g.card])), says: ['', '', '', ''], fresh: me ? me.card : '', tribute: { ...t, step: 'back' } });
    if (me && !this.auto) this.setState({ sel: [this.state.hands[this.me].indexOf(this.spare(this.me))] }); this.gather(1100);
  }
  // 电脑还最用不上的：先挑单张、小的
  spare(who) { const m = this.tally(this.state.hands[who]); return this.returns(who).map((c) => [c, m.get(this.rank(c)) * 20 + this.val(this.rank(c))]).sort((a, b) => a[1] - b[1])[0][0]; }
  back() {
    const t = this.state.tribute, gifts = t.gifts.map((g) => ({ ...g, back: this.paid[g.to] || this.spare(g.to) }));
    this.setState({ sel: [], hands: this.move(gifts.map((g) => [g.to, g.back])), says: this.NAME.map((_, k) => (gifts.some((g) => g.to === k) ? '还贡' : '')), tribute: { ...t, step: 'returned', gifts } });
    this.wait(1500, () => { const got = gifts.find((g) => g.from === this.me); this.setState({ hands: this.move([], gifts.map((g) => [g.from, g.back])), ...(got ? { fresh: got.back } : {}) }); this.start(this.leader); });
  }
  // 轮到你进贡或还贡时，能选哪些牌
  choices(who = this.me) { const { tribute: t } = this.state; if (!t || this.auto || this.paid?.[who]) return null; return t.step === 'give' && t.givers.includes(who) ? this.dues(who) : t.step === 'back' && t.gifts.some((g) => g.to === who) ? this.returns(who) : null; }
  story() {
    const t = this.state.tribute, name = (k) => this.NAME[k], card = (c) => this.card(c).name.replace('逢人配，', ''); if (!t) return '';
    if (t.step === 'refuse') return '两张大王在手，抗贡！' + name(this.before.order[0]) + '先出';
    if (t.step === 'give') return t.givers.some((k) => !this.bot(k)) ? '上副没跑掉，把最大的牌进贡出去' : '等' + t.givers.map(name).join('、') + '进贡';
    if (t.step === 'gave') return t.gifts.map((g) => name(g.from) + '进贡' + card(g.card) + '给' + name(g.to)).join('，');
    if (t.step === 'back') { const g = t.gifts.find((x) => !this.bot(x.to)); return g ? '收到' + name(g.from) + '的' + card(g.card) + '，还一张 10 以下的' : '等' + t.gifts.map((x) => name(x.to)).join('、') + '还贡'; }
    return t.gifts.map((g) => name(g.to) + '还' + card(g.back) + '给' + name(g.from)).join('，') + '。' + name(this.leader) + '先出';
  }
  pick(cards) { const sel = []; cards.forEach((c) => { sel.push(this.state.hands[this.me].findIndex((h, i) => h === c && !sel.includes(i))); }); this.setState({ sel }); }
  // 松手时把选中的补成一手：点一张够跟对子、三张就补齐，滑过几列就凑成最接近的牌型。没什么可补就返回空
  fill(before, swept) {
    const s = this.state, hand = s.hands[this.me], t = s.trick && s.trick.by !== this.me ? s.trick : null, sel = s.sel, added = sel.filter((i) => !before.includes(i));
    // 滑出来的：先算上原来选着的一起凑；凑不成，但刚滑的这几张自己就是五张以上的一手，就换成它
    if (swept) { const all = this.snap(sel, t); if (all) return all; const own = before.length ? this.snap(added, t) : null; return own && own.length > 4 ? own : null; }
    const cards = sel.map((i) => hand[i]); if (cards.includes(this.wild) || !t || t.tier || added.length !== 1 || this.kinds(cards).some((k) => this.beats(k, t))) return null;
    const want = this.tally(cards), r = this.rank(hand[added[0]]), have = hand.filter((c) => c !== this.wild && this.rank(c) === r).length, n = { 对子: 2, 三张: 3, 三带二: 3 }[t.kind];
    if (!before.length) return n && have >= n && this.val(r) > t.key ? this.take(sel, new Map([[r, n]])) : null;
    // 三张已经选好，再点一张就带上那一对
    return t.kind === '三带二' && before.length === 3 && want.size === 2 && want.get(r) === 1 && have > 1 ? this.take(sel, new Map([...want].map(([q, k]) => [q, q === r ? 2 : k]))) : null;
  }
  // 每个点数各要几张：先留已经选的，不够再从手里补
  take(sel, need) { const hand = this.state.hands[this.me], out = sel.filter((i) => hand[i] === this.wild); need.forEach((n, r) => { const same = (i) => hand[i] !== this.wild && this.rank(hand[i]) === r; out.push(...[...sel.filter(same), ...hand.map((_, i) => i).filter((i) => same(i) && !sel.includes(i))].slice(0, n)); }); return out; }
  // 就用这几个点数，凑成张数最接近的一手；能压过桌上的优先，压不过或还没轮到也先凑成牌型
  snap(sel, t) {
    const hand = this.state.hands[this.me], cards = sel.map((i) => hand[i]), plain = cards.filter((c) => c !== this.wild), want = this.tally(plain), wilds = cards.length - plain.length; if (this.kinds(cards).length) return sel; if (want.size < 2) return null;
    for (const on of t ? [t, null] : [null]) {
      let best = null, least = 1e9;
      this.plays(hand, on).forEach((q) => { if (q.tier) return; const rest = q.cards.filter((c) => c !== this.wild), need = this.tally(rest); if (q.cards.length - rest.length !== wilds || need.size !== want.size || [...want.keys()].some((r) => !need.has(r))) return; let d = q.cost / 1e4; need.forEach((k, r) => { d += Math.abs(k - want.get(r)); }); if (d < least) { least = d; best = need; } });
      if (best) return this.take(sel, best);
    }
    return null;
  }
  // 手里某门花色能凑的同花顺，大的在前
  flushes(suit) {
    const hand = this.state.hands[this.me], wild = hand.filter((c) => c === this.wild), out = [];
    for (let a = 10; a > 0; a--) { const got = Array.from({ length: 5 }, (_, i) => (a + i === 1 ? 'A' : this.ORDER[a + i - 2]) + suit).filter((c) => c !== this.wild && hand.includes(c)); if (got.length + wild.length > 4) out.push([...got, ...wild.slice(0, 5 - got.length)]); }
    return out.sort((x, y) => x.filter((c) => c === this.wild).length - y.filter((c) => c === this.wild).length);
  }
  // 一键理牌：炸弹、同花顺、顺子、连对、钢板各锁成一列；再点一次放回去
  tidy(on = !this.locks?.length) { this.locks = on && !this.auto && this.state.hands[this.me].length ? this.arrange(this.state.hands[this.me]).groups.filter((g) => g.tier || g.cards.length > 4).map((g) => g.cards) : []; this.setState({}); }
  // 把选中的几张锁成一列
  lock() { const s = this.state, cards = s.sel.map((i) => s.hands[this.me][i]); this.unlock(cards); this.locks = [...(this.locks || []), cards]; this.setState({ sel: [] }); }
  unlock(cards) { if (!this.locks) return; const left = [...cards]; this.locks = this.locks.filter((g) => { const hit = g.filter((c) => { const i = left.indexOf(c); return i >= 0 && left.splice(i, 1); }); return !hit.length; }); }
  // 手牌怎么摆：锁好的炸弹在左，散牌按点数居中，锁好的顺子一类在右
  columns(cards = this.state.hands[this.me], locks = this.locks || []) {
    const used = new Set(), sorted = [], big = (a, b) => this.val(this.rank(b.code)) - this.val(this.rank(a.code)) || (a.code === this.wild) - (b.code === this.wild);
    locks.forEach((g) => { const at = []; g.forEach((c) => { const i = cards.findIndex((h, k) => h === c && !used.has(k)); if (i >= 0) { used.add(i); at.push({ code: c, i }); } }); if (at.length !== g.length) return at.forEach((q) => used.delete(q.i)); const as = this.kinds(g)[0]; sorted.push({ cards: as && as.tier && as.kind !== '同花顺' ? at.sort(big) : [...at].reverse(), kind: as ? as.kind : '', tier: as ? as.tier : 0, key: as ? as.key : 0, locked: true }); });
    const loose = new Map(); cards.map((code, i) => ({ code, i })).filter((q) => !used.has(q.i)).sort(big).forEach((q) => { const r = this.rank(q.code); loose.set(r, [...(loose.get(r) || []), q]); });
    return [...sorted.filter((g) => g.tier).sort((a, b) => b.tier - a.tier || b.key - a.key), ...[...loose.values()].map((l) => ({ cards: l })), ...sorted.filter((g) => !g.tier)];
  }
  // 记牌：每个点数还有几张没露面
  unseen() { const m = this.tally(this.state.hands.filter((_, k) => k !== this.me).flat()); return ['BJ', 'SJ', this.lv, ...[...this.ORDER].reverse().filter((r) => r !== this.lv)].map((r) => [r, m.get(r) || 0]); }
  view(tuck, half) {
    const s = this.state, mine = !this.bot(s.turn) && !s.over && this.alive(this.me), hand = s.hands[this.me], picked = s.sel.map((i) => hand[i]), can = this.kinds(picked), move = can.find((k) => this.beats(k, s.trick)), choices = this.choices();
    const act = (t, go, k) => ({ t, go, grow: k === 'main' || k === 'off' ? '1' : '0', ...{ main: { bg: '#c8232c', ink: '#fff', edge: '#74101a' }, dim: { bg: '#2c5099', ink: '#eaf0fd', edge: '#0f2450' }, off: { bg: '#24488d', ink: '#a9bee8', edge: '#16305f' } }[k] }), none = mine && s.trick && !this.plays(hand, s.trick).length;
    let acts = [];
    if (s.over) acts = [act('再来一副', () => this.again(), 'main')];
    else if (choices) {
      const ok = picked.length === 1 && choices.includes(picked[0]), give = s.tribute.step === 'give', name = ok ? this.card(picked[0]).name : '';
      acts = [ok ? act((give ? '进贡' : '还') + name, () => this.order('pay', picked[0]), 'main') : act('选一张' + (give ? '最大的' : '10 以下的'), () => {}, 'off')];
    } else if (mine) {
      if (s.trick) acts.push(act(none ? '要不起' : '不要', () => this.order('pass'), none ? 'main' : 'dim')); if (!none) acts.push(act('提示', () => this.hint(), 'dim'));
      if (!none) acts.push(move ? act('出' + move.kind, () => this.order('play', picked), 'main') : act(!picked.length ? '点牌来选' : can.length ? can[0].kind + '压不过' : '不成牌型', () => {}, 'off'));
    }
    const groups = new Map(); hand.map((c, i) => ({ c, i })).sort((a, b) => this.val(this.rank(b.c)) - this.val(this.rank(a.c)) || (a.c === this.wild) - (b.c === this.wild)).forEach((q) => { const r = this.rank(q.c); groups.set(r, [...(groups.get(r) || []), q]); });
    const cols = [...groups.values()].map((l) => ({ up: l.some((q) => s.sel.includes(q.i)) ? '-12px' : '0px', cards: l.map((q, n) => { const o = this.card(q.c), on = s.sel.includes(q.i); return { ...o, foot: o.mark ? '' : o.suit, bg: on && !(q.c === this.wild) ? '#ffe9a8' : o.bg, ring: on ? '#f0a500' : '#b9c7e4', on: String(on), tuck: n < l.length - 1 ? (l.length > 4 ? -Math.round(72 - (72 + tuck) * 3 / (l.length - 1)) : tuck) + 'px' : '0px', tap: () => { if (choices) return choices.includes(q.c) && this.setState({ sel: [q.i] }); this.tip = -1; this.setState({ sel: on ? s.sel.filter((i) => i !== q.i) : [...s.sel, q.i] }); } }; }) }));
    const seat = (k) => { const lit = s.turn === k && !s.over, place = s.out.indexOf(k); return { a: place >= 0 ? ['头游', '二游', '三游'][place] : s.says[k] || (k === 2 ? '对家' : ''), b: '剩 ' + s.hands[k].length + ' 张', bg: lit ? '#fff' : '#122a5c', rim: lit || k === 2 ? '#fff' : '#5f80c4', ink: lit ? '#1b3b7a' : '#dbe5fa' }; }, cut = Math.ceil(cols.length / 2);
    const said = s.over ? '' : mine && this.advice && this.advice.pass ? '建议不要：' + this.advice.why : s.tribute ? this.story() : s.turn < 0 ? '发牌' : s.trick ? this.NAME[s.trick.by] + '出' + s.trick.kind : this.bot(s.turn) ? '等' + this.NAME[s.turn] + '先出' : '你先出，出什么都行';
    return { cols, cw: cut > 7 ? '45px' : '50px', rows: half ? [{ cols: cols.slice(0, cut) }, { cols: cols.slice(cut) }] : [], played: (s.trick ? s.trick.cards : []).map((c) => ({ ...this.card(c), mark2: c === this.wild || c.length === 2 && c[1] === 'J' ? this.card(c).mark : '' })), pw: s.trick && s.trick.cards.length > 5 ? 'small' : 'big', said, acts, lin: seat(1), wei: seat(2), chen: seat(3), isOver: !!s.over, over: s.over || {} };
  }
