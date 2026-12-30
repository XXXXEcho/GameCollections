  // ---------- 界面 ----------
  // 窗口宽窄不一，小地图、镜头中心和取景框都跟着窗口算。电视和 3D 页自己管自己的
  arrange() {
    if (this.auto || this.city3d) return; const E = this.E, W = E.W, H = E.H, tall = H > W, I = window.tableInset || { l: 0, r: 0, t: 0, b: 0 }; E.fix.bx = W / 2; E.fix.by = tall ? Math.min(H * 0.48, 400) : H * 0.55; const face = tall ? 'port' : 'land', roomy = !tall && H >= 380;
    // 手机横过来就当场换成横屏布局，这一局接着玩
    if (face !== this.facing || roomy !== this.roomy) { this.facing = face; this.roomy = roomy; this.side = null; Promise.resolve().then(() => { this.setState({}); this.drawDeed(); }); }
    this.mapAt = tall ? [W - 160, 60, 152, 118] : roomy ? [W - I.r - 200, 10, 190, 146] : [W - I.r - 170, 8, 160, 116]; this.safe = tall ? [36, 200, W - 72, Math.max(130, H - 200 - 262)] : [I.l + 30, roomy ? 66 : 90, Math.max(150, W - I.l - I.r - 30 - (roomy ? 230 : 200)), roomy ? H - 66 - 146 : Math.max(80, H - 90 - 138)];
  }
  // 屏幕外画一张小图：draw 拿到一个已经摆好镜头的 E
  snap(key, S, draw, by = 0.8) {
    const box = this.snaps || (this.snaps = {}); if (box[key]) return box[key]; const el = document.createElement('canvas'); el.style.cssText = 'position:fixed;left:-999px;top:0;width:190px;height:150px'; document.body.append(el);
    const D = this.iso(el); D.view(40, 34); D.face = false; D.night = 0; D.follow(S, 95, 150 * by); D.settle(); D.draw = () => draw(D); D.paint(); D.paint(); const u = el.toDataURL('image/png'); D.stop(); el.remove(); return (box[key] = u);
  }
  houseShot(c, lv, own) { return this.snap(['h', c.i, lv, own < 0 ? '' : this.P4[own].bg].join(), [0, 104, 88, 66, 54][lv], (D) => { const q = { ...c, plot: [0, 0], lv, own, grow: 1, sweet: 0 }; this.house(D, q, 0); }); }
  siteShot(kind, lv) { const biz = this.trades()[kind]; return this.snap('s' + kind + lv, biz ? (lv > 1 && this.W.small) || 70 : 64, (D) => { if (biz) { this.trade(D, kind, 0, 0, lv, 'base'); this.trade(D, kind, 0, 0, lv, 'live'); } else this.shopfront(D, kind, 0, 0); }, 0.78); }
  palShot(n) { return this.snap('pal' + n.kind, 80, (D) => this.figure(D, n.i, { x: 0, y: 0, z: 0, dir: 0.75, step: 0, move: 0, dim: 0, t: 0.4 }), 0.95); }
  // 牌面插画也能当图卡用
  print(id) { const A = this.ART || (this.ART = this.cardArt()); return A[id] ? 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 25 180 150">' + A[id].map((q) => `<path d="${q[0]}" fill="${q[1]}" stroke="${q[2]}" stroke-width="${q[3]}" opacity="${q[4]}" transform="${q[5] || ''}" stroke-linecap="${q[6] ? 'round' : 'butt'}" stroke-linejoin="round" fill-rule="${q[7] ? 'evenodd' : 'nonzero'}"/>`).join('') + '</svg>') : ''; }
  // 一格地长什么样：有房子画房子，有店画店，别的给图标
  tileArt(i) {
    const c = this.C[i]; if (c.type === 'land') return this.houseShot(c, Math.max(1, c.lv), this.dark ? -1 : c.own); if (c.biz) return this.siteShot(c.biz, c.lv); if (c.site) return this.siteShot(c.type === 'biz' ? 'lot' : c.type, 1);
    return this.icon({ ride: this.coach(c), card: 'cards', event: 'event', spa: 'spa', go: 'gate', gate: 'gate', fork: this.W.forkPic }[c.type] || 'home');
  }
  // 选项配什么图。art 是指定的，没指定就看它说的是哪个人、哪块地
  picture(q) {
    const [k, v] = String(q.art || '').split(':');
    if (k === 'print') return this.print(v); if (k === 'site') return this.siteShot(v, 1); if (k === 'count') return this.icon('count', v);
    if (k) return this.icon(k); if (q.q && q.q.cast) return this.portrait(q.q.cast, '', true); if (q.c && q.c.type === 'land') return this.houseShot(q.c, q.lv || Math.max(1, q.c.lv), q.c.own); return q.tile >= 0 ? this.tileArt(q.tile) : '';
  }
  // 图后面垫的颜色：人用他的浅色，地用那条街的颜色
  tint(q) { if (q.q && q.q.soft) return q.q.soft; const c = q.c || (q.tile >= 0 ? this.C[q.tile] : null); return c && c.c ? this.mix(c.c, '#fff6df', 0.62) : '#fbe2ad'; }
  face4(p) { return this.auto || this.city3d ? '' : this.portrait(p.cast, p.mood === 'happy' || p.mood === 'sad' || p.mood === 'shock' ? p.mood : '', true); }
  gem(id) { return this.auto || this.city3d ? '' : this.icon(id); }
  // ---------- 街册 ----------
  // 一条街一张卡，三间铺画成三座房子：底色是谁的就归谁，楼有多高就盖了几层，没人要的淡着。字留到点开再看
  atlas() {
    const dark = this.dark, icon = { card: 'cards', cheap: 'build', toll: 'coin', safe: 'parasol' };
    return {
      many: Object.keys(this.G).length > 12 ? 'many' : '', streets: Object.keys(this.G).map((g) => {
        const l = this.street(g), G = this.G[g], whole = !dark && this.full(l[0]);
        return { name: G[0], c: l[0].c, cls: whole ? 'whole' : '', perk: this.icon(icon[G[1]]), tip: this.closed(g) ? '停租' : this.para === g || this.para2 === g ? '×2' : '', sign: this.closed(g) ? this.icon('build') : this.icon(this.W.paraPic || 'lantern'), signed: this.closed(g) || this.para === g || this.para2 === g, lots: l.map((c) => { const o = !dark && c.own >= 0 ? this.P4[c.own] : null; return { say: c.name + (dark ? '' : o ? '，' + o.name + '的，' + c.lv + ' 层，租 ' + this.rentAt(c, c.lv) : '，没人买，卖 ' + c.price), cls: o ? 'own' : '', bg: o ? o.bg : '#d9c9a4', soft: o ? this.mix(o.bg, '#fff8e6', 0.4) : this.mix(l[0].c, '#fffdf4', 0.84), pic: this.houseShot(c, o ? c.lv : 1, c.own), mug: o ? this.face4(o) : '', t: dark ? '？' : o ? (this.away(c) ? '歇业' : this.rentAt(c, c.lv)) : c.price, go: () => this.setState({ peep: { lot: c.i } }) }; }) };
      }),
      folk: this.around().map((p) => ({ pic: this.face4(p), ch: p.ch, bg: p.bg, soft: p.soft, name: p.name, n: dark ? '？' : this.C.filter((c) => c.own === p.i && c.type === 'land').length, go: () => this.setState({ peep: { who: p.i } }) }))
    };
  }
  // 街册里点开的那一张：一间铺的四个样子，或者一个人的家当
  peepView(w) {
    const no = { peepLot: false, peepWho: false, peepTip: false, peep: { lv: [], shops: [], own: {}, why: '', can: '', bag: '', idle: true }, unpeep: () => this.setState({ peep: null }) }; if (!w) return no;
    // 街上的四位路人：管什么用、怎么遇上、怎么甩掉、现在跟着谁
    if (w.pal) {
      const T = this.pals()[w.pal], n = this.npc.find((q) => q.kind === w.pal), h = n.host >= 0 ? this.P4[n.host] : null, far = this.far[this.self().pos][n.pos];
      return { ...no, peepTip: true, peep: { ...no.peep, c: T.good ? '#17784a' : '#a63822', soft: T.good ? '#d5f1dc' : '#ffddd4', name: T.name, side: T.good ? '好帮手' : '麻烦人', pic: this.palShot(n), big: T.say, tips: [T.good ? '停在他那一格，他就跟着你三回合' : '停在他那一格，就会被他跟上三回合', ...(T.good ? [] : ['想甩掉：停到别人站的那一格，他就改跟那个人'])], now: h ? '正跟着' + h.name + '，还剩 ' + n.left + ' 回合' : far > 0 && far < 40 ? '没跟着谁，在你前面 ' + far + ' 步' : '没跟着谁，在街上走' } };
    }
    if (w.spot != null) { const c = this.C[w.spot], [name, say] = this.tell(c).split(/：(.*)/s); return { ...no, peepTip: true, peep: { ...no.peep, c: '#87601a', soft: '#ffe7a6', name: c.own >= 0 ? this.nameOf(c) : name, side: c.own >= 0 ? this.P4[c.own].name + '的' : '', pic: this.tileArt(c.i), big: say, tips: [], now: '' } }; }
    if (w.lot != null) {
      const c = this.C[w.lot], G = this.G[c.g], o = c.own >= 0 && !this.dark ? this.P4[c.own] : null, me = this.self(), mine = c.own === this.me, can = mine && this.state.phase === 'roll' && this.canGrow(me, c), next = ['', this.LV[2], this.LV[3], G[2]][c.lv], n3 = ['', '一', '两', '三', '四'][this.street(c.g).length];
      // 自己的铺盖不了时说清为什么
      const why = !mine || can ? '' : c.lv > 3 ? '已经盖到顶了' : !this.canUp(me, c) ? '集齐' + G[0] + n3 + '间，才能盖' + G[2] : !me.on ? '轮到你时可以加盖' + next + '，要 ' + this.cost(me, c) : this.grown === this.turnNo ? '这回合盖过了，下回合再来' : me.money < this.cost(me, c) ? '加盖' + next + '要 ' + this.cost(me, c) + '，钱不够' : '掷骰前才能加盖';
      return { ...no, peepLot: true, peep: { why, can: can ? '花 ' + this.cost(me, c) + ' 盖' + next : '', idle: !can, grow: () => { this.setState({ peep: null, book: null }); this.answer(['up', c.i]); }, lv: [1, 2, 3, 4].map((n) => ({ pic: this.houseShot(c, n, c.own), n: n > 3 ? G[2] : this.LV[n], v: this.fare(c, n, true), on: o && c.lv === n ? 'now' : '' })), shops: [], c: c.c, name: c.name, street: G[0], perk: this.icon({ card: 'cards', cheap: 'build', toll: 'coin', safe: 'parasol' }[G[1]]), tip: '集齐' + G[0] + n3 + '间：租金翻倍，' + this.PERK[G[1]], mine: !!o, own: o ? { pic: this.face4(o), bg: o.bg, ch: o.ch } : {}, say: this.dark ? '停电了，看不清是谁的' : o ? o.name + '的铺，' + (this.away(c) ? '歇业中，不收租' : this.rentAt(c, c.lv) ? '现在收 ' + this.rentAt(c, c.lv) : '翻修中，不收租') : '还没人买，卖 ' + c.price }, seek: () => { this.hot = c.i; this.setState({ book: null, peep: null }); this.E.look(c.x, c.y + 0.2, 0.5); this.E.wait(2600).then(() => { if (this.hot === c.i && this.state.phase === 'roll') this.hot = -1; }); } };
    }
    const p = this.P4[w.who], l = this.dark ? [] : this.C.filter((c) => c.own === p.i && c.type === 'land').sort((a, b) => b.lv - a.lv || b.price - a.price), biz = this.dark ? [] : this.C.filter((c) => c.own === p.i && c.biz);
    return { ...no, peepWho: true, peep: { lv: [], own: {}, c: p.bg, soft: p.soft, name: p.name, role: p.role, pic: this.star(p.i, 'calm'), gift: p.gift, bag: p.bag ? '锦囊 ' + this.bags()[p.bag].k + '：' + this.bags()[p.bag].s + (p.bagN === undefined ? '' : p.bagN ? '，还剩 ' + p.bagN + ' 次' : '，用完了') : '', pal: this.pal(p) ? this.pals()[this.pal(p)].name + '跟着：' + this.pals()[this.pal(p)].t + '，还剩 ' + this.npc.find((q) => q.host === p.i).left + ' 回合' : '', sum: this.worth(p).toLocaleString('en-US'), cash: p.money < 0 ? '欠 ' + (-p.money).toLocaleString('en-US') : p.money.toLocaleString('en-US'), ride: this.icon(p.ride), rideName: this.rides()[p.ride].name + (p.safe ? '，有保险' : ''), did: p.did, none: !l.length && !biz.length, shops: [...biz.map((c) => ({ pic: this.siteShot(c.biz, c.lv), n: this.trades()[c.biz].name || c.name, go: (e) => { e.stopPropagation(); this.setState({ peep: { spot: c.i } }); } })), ...l.map((c) => ({ pic: this.houseShot(c, c.lv, c.own), n: c.name, go: (e) => { e.stopPropagation(); this.setState({ peep: { lot: c.i } }); } }))] } };
  }
  // 开局后趁空把房子的小图先画好，第一次翻街册不会卡一下
  warm() { if (this.auto || this.city3d || this.warmed) return; this.warmed = true; const l = this.C.filter((c) => c.type === 'land'); const next = () => { const c = l.shift(); if (!c || this.E.dead) return; this.houseShot(c, 1, -1); setTimeout(next, 90); }; setTimeout(next, 2500); }
