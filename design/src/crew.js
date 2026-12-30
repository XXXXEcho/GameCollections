  // 花名册：能上桌的八个人。bg 是玩家颜色，rim、soft 是它的浅色
  roster() {
    return this.crew || (this.crew = {
      amin: { ch: '敏', name: '阿敏', role: '撑伞姑娘', gift: '每天挡掉一张整人的牌', bg: '#17864f', rim: '#a9e3c4', soft: '#d5f1dc', wear: '#2ea36f', trim: '#fff3da', line: '稳稳当当，不怕被整' },
      pao: { ch: '炮', name: '阿炮', role: '鞭炮铺小子', gift: '整人的牌打中了，得 60', bg: '#f07f12', rim: '#ffcf9e', soft: '#ffe6cc', wear: '#f58a1f', trim: '#e4574c', line: '爱捣蛋的选他，整人也能赚' },
      tang: { ch: '汤', name: '阿汤', role: '澡堂老板', gift: '全桌身家最少时，收租多六成', bg: '#8a4a26', rim: '#e5c3a6', soft: '#f0dfd0', wear: '#9a5b34', trim: '#fff3da', line: '越穷越有劲，落后了也能翻身' },
      lun: { ch: '轮', name: '阿轮', role: '船政学生', gift: '每天一次，掷完骰子能多走或少走一步', bg: '#12a5cb', rim: '#a5e3ec', soft: '#d3f0f4', wear: '#19a3b8', trim: '#f2c14a', line: '爱算步数的选他，差一步也能到' },
      chang: { ch: '昌', name: '阿昌', role: '南洋番客', gift: '手里有股票，每三轮分红一次，最多 30', bg: '#8d4fb5', rim: '#dcc3ee', soft: '#efe2f8', wear: '#625c70', trim: '#fffdf5', line: '不光靠买地，炒行情也能赢' },
      chen: { ch: '陈', name: '老陈', role: '茶行掌柜', gift: '拿牌时多拿一张', bg: '#2563c4', rim: '#b4d0f7', soft: '#d9e6fb', wear: '#3a78d8', trim: '#ffe08a', line: '手里牌多，主意也多' },
      lin: { ch: '林', name: '小林', role: '漆器匠人', gift: '加盖打九折', bg: '#e2a800', rim: '#ffe9a6', soft: '#ffefc2', wear: '#f7c23c', trim: '#e2483d', line: '专心盖楼，省下的都是赚的' },
      wei: { ch: '伟', name: '大伟', role: '摆渡依伯', gift: '过起点多领 50', bg: '#d43232', rim: '#ffc2b5', soft: '#ffddd4', wear: '#e8604c', trim: '#fff3da', line: '跑得勤，每转一圈都来钱' },
    });
  }
  // 网址后面加 ?who=pao 这样的，可以跳过选人直接开
  asked() { const id = (/[?&]who=(\w+)/.exec(location.search) || [])[1]; return !this.auto && this.roster()[id] ? id : ''; }
  // 凑一桌：第一个是你，后面三个随机。阿炮的橙和小林的黄太近，不同桌，免得看错铺子是谁的
  gather(me) {
    const all = Object.keys(this.roster()), ask = this.asked(); if (!me && !ask) return ['amin', 'chen', 'lin', 'wei']; me = me || ask;
    const clash = { pao: 'lin', lin: 'pao' }, l = [me]; for (const id of this.shuffle(all.filter((x) => x !== me))) if (l.length < 4 && !l.includes(clash[id])) l.push(id); return l;
  }
  // ---------- 画像：选人、开场、收市都用 ----------
  // 在任意一块画布上画一个人。用自己的一份状态，不打扰棋盘上正在走的那个
  pose(g, id, S, x, y, t, o = {}, mem = {}) {
    const E = Object.create(this.E), P = (a, b, c) => [x + (a * 1.083 - b * 0.909) * S, y + (a * 0.643 + b * 0.766) * S - (c || 0) * S]; Object.assign(E, { g, S, t, P, shadow: (a, b, r, k) => { const q = P(a, b, 0); g.fillStyle = 'rgba(60,20,50,' + (k || 0.22) + ')'; g.beginPath(); g.ellipse(q[0], q[1], r * S * 1.41, r * S, 0, 0, 7); g.fill(); } });
    const live = this.actors && this.actors[id]; if (live && !live.wait) { if (!mem.cv) Object.assign(mem, live, { cv: document.createElement('canvas'), side: 1, to: 1, rear: false, mood: '', big: 1, goal: 1, from: 1, at: -9, since: -9, up: 0, t }); this.actors[id] = mem; }
    this.figure(E, 0, { cast: id, x: 0, y: 0, z: 0, dir: 0, step: 0, move: 0, dim: 0, t, ...o }); if (live) this.actors[id] = live; return !this.figures()[id] || (live && !live.wait);
  }
  // 等某个人的图读完
  async inked(id) { if (!this.figures()[id]) return; const g = document.createElement('canvas').getContext('2d'); for (let i = 0; i < 200 && !this.pose(g, id, 10, 0, 0, 0); i++) await new Promise((ok) => setTimeout(ok, 40)); }
  // 一张画像。head 只要头
  portrait(id, mood = '', head = false) {
    const key = id + mood + head, box = this.shots || (this.shots = {}); if (box[key]) return box[key]; const c = document.createElement('canvas'), n = 288; c.width = c.height = n; const g = c.getContext('2d'), F = this.figures()[id], S = head ? (F ? 172 / F.k : 235) : F ? 128 : 160;
    if (!this.pose(g, id, S, head ? n * 0.49 : n * 0.54, head ? (F ? n * 0.76 + S * 0.98 * F.k : n * 0.74 + S * 0.86 * ({ chen: 0.94, lin: 1.03, wei: 1.36 }[id] || 1)) : n * 0.93, 1, { mood })) return ''; return (box[key] = c.toDataURL('image/png'));
  }
  star(i, mood) { return this.portrait(this.P4[i].cast, { calm: '' }[mood] == null ? mood : ''); }
  // ---------- 开局选人 ----------
  async casting() {
    const E = this.E, all = Object.keys(this.roster()), draw = E.draw; let last = ''; try { last = localStorage.getItem('tycoon-who') || ''; } catch (e) { /* 存不了就每次从头选 */ }
    this.mine = all.includes(last) ? last : 'amin'; this.since = E.t; this.mem = {}; const show = () => this.setState({ hud: false, cast: { me: this.mine, n: Object.keys(this.shots || {}).length } });
    E.draw = () => this.preview(); show(); all.forEach((id) => this.inked(id).then(() => { this.portrait(id, '', true); if (this.state.cast) show(); }));
    let days = 0, map = ''; try { map = localStorage.getItem('tycoon-map') || ''; } catch (e) { /* 同上 */ } const lay = (id) => { if (this.M.id === id) return; this.chart(id); this.open(1); }; if (this.maps()[map]) lay(map); try { days = +localStorage.getItem('tycoon-days'); } catch (e) { /* 同上 */ } if (days > 0 && days < 4) this.span(days);
    const me = await new Promise((ok) => { this.picker = { map: (id) => { lay(id); this.fx('tap'); try { localStorage.setItem('tycoon-map', id); } catch (e) { /* 同上 */ } show(); }, span: (n) => { this.span(n); this.fx('tap'); try { localStorage.setItem('tycoon-days', n); } catch (e) { /* 同上 */ } show(); }, pick: (id) => { if (id === this.mine) return; this.mine = id; this.since = E.t; this.mem = {}; this.fx('flip'); show(); }, go: () => ok(this.mine) }; });
    try { localStorage.setItem('tycoon-who', me); } catch (e) { /* 同上 */ }
    this.fx('gold'); this.party = this.gather(me); await Promise.all(this.party.map((id) => this.inked(id))); this.party.forEach((id) => ['', 'happy', 'sad', 'shock'].forEach((m) => this.portrait(id, m, true))); this.open(1); this.fresh = false; E.draw = draw; this.setState({ hud: true, cast: null }); this.warm();
  }
  // 选中的人先放大乐一下，再原地走给你看
  preview() {
    this.arrange();
    const el = this.castCv, E = this.E; if (!el || !el.clientWidth) return; const r = Math.min(3, window.devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight; if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r); }
    const g = el.getContext('2d'), t = E.t - this.since, F = this.figures()[this.mine], S = Math.min(h / 3.3, w / 3.1) * (F ? 1 : 1.22), joy = t < 1.5, go = Math.max(0, Math.min(1, (t - 1.8) * 4)); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    this.pose(g, this.mine, S, w / 2, h * 0.93, E.t, { mood: joy ? 'happy' : '', feel: joy && t > 0.05, move: go, step: E.still() ? 0 : (Math.max(0, t - 1.8) * 0.95) % 1 }, this.mem);
  }
  castView(s) {
    const R = this.roster(), me = s.cast ? s.cast.me : 'amin';
    return { casting: !!s.cast, me: R[me], crew: s.cast ? Object.keys(R).map((id) => ({ ...R[id], on: String(id === me), pic: (this.shots || {})[id + '' + true] || '', pick: () => this.picker && this.picker.pick(id) })) : [], spans: ['一天', '两天', '三天'].map((t, i) => ({ t, n: '约 ' + Math.round((i + 1) * this.maps()[this.M ? this.M.id : 'fuzhou'][2] * 0.82) + ' 分钟', on: String(this.DAYS === i + 1), go: () => this.picker && this.picker.span(i + 1) })), grounds: s.cast ? Object.entries(this.maps()).map(([id, [t, n]]) => ({ t, n, pic: this.mapPic(id), on: String(this.M.id === id), go: () => this.picker && this.picker.map(id) })) : [], castAt: (el) => { this.castCv = el; }, castGo: () => this.picker && this.picker.go() };
  }
  // ---------- 四个新人的本事 ----------
  // 阿炮：整人的牌真整到了，自己得 60
  async prank(p) { if (p.role !== '鞭炮铺小子') return; this.speak(p, 'prank'); p.mood = 'happy'; this.cue('pao_prop', { wait: 0.3 }); this.gain(p, 60,'整人成功 · 阿炮奖励'); await this.E.wait(850); p.say = p.mood = ''; }
  // 阿汤：全桌身家最少的时候，收租多六成。画面每帧都会问，记住半拍；算账一律现算
  humble(o) { if (o.role !== '澡堂老板') return 1; const n = this.E.now || 0, L = this.low; if (!this.painting || !L || L.who !== o || Math.abs(n - L.at) > 0.3) { const w = this.worth(o); this.low = { who: o, at: n, yes: this.P4.every((q) => q === o || this.worth(q) > w) }; } return this.low.yes ? 1.6 : 1; }
  // 阿轮：每天一次，掷完骰子可以多走或少走一步
  async nudged(p, n) {
    if (p.role !== '船政学生' || p.nudge > 0) return n; const l = [n - 1, n, n + 1].filter((k) => k > 0).map((k) => ({ n: k, ...this.peek(p, k) })), now = l.find((q) => q.n === n); let to = n;
    const o = l.filter((q) => q !== now), i = await this.decide(p, 'pick', { ui: () => this.show('掷到 ' + n + '：' + now.name + '。要改一步吗？', o.map((q) => ({ k: q.n < n ? '少走一步' : '多走一步', pin: q.n, t: q.t, s: q.name, v: 0, tile: q.tile, tone: q.tone, n: q.n })), '照走 ' + n + ' 步'), ok: this.within(o.length, true), bot: () => { const b = [...l].sort((a, z) => z.v - a.v)[0]; return b.v > now.v + 14 ? o.indexOf(b) : -1; } }); if (i >= 0) to = o[i].n;
    if (to === n) return n; this.notePlay(p,'改步 · '+n+' → '+to+' 步'); p.nudge = 1; this.cue('lun_prop'); this.speak(p, to > n ? 'more' : 'less'); await this.E.wait(700); p.say = ''; return to;
  }
  // 阿昌：每三轮按手里股票市价的一成分红，最多 30。不封顶会利滚利，电脑对打胜率到过七成半
  async dividend() { const p = this.P4.find((q) => q.role === '南洋番客'), n = p && this.round % 3 === 0 ? Math.min(30, Math.round((this.stock(p) * 0.1) / 10) * 10) : 0; if (n > 0) { this.cue('chang_prop'); this.gain(p, n,'股票分红'); await this.say(p.name + '收到股票分红 ' + n, 900); } }
