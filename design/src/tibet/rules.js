  // 西藏这张图的规矩和说法。规则本身在 play.js、more.js，这里只写不一样的地方
  tables() {
    super.tables(); const P = ['card', 'cheap', 'toll', 'safe'];
    this.G = Object.fromEntries('A八廓 八廓大院,B拉萨河 河畔庄园,C当雄 赛马会馆,D那曲 草原会馆,E拉萨东 林周庄园,F藏北 牧场会馆,G丁青 琼布商号,H昌都 茶马商号,I八宿 怒江客栈,J波密 林海山庄,K林芝 桃花山庄,L雅江 江畔客栈,M后藏 卡垫商号,N羊湖 观湖楼,O山南 雅砻庄园,P珠峰 观峰楼,Q仲巴 江源驿站,R冈底斯 神山驿站,S阿里 土林驿站,T改则 盐湖驿站,U羌塘 牧人大院'.split(',').map((t, i) => [t[0], [t.slice(1).split(' ')[0], P[i % 4], t.split(' ')[1]]]));
    this.PERK = { ...this.PERK, safe: '大风吹不动' }; this.LV = ['空地', '小院', '藏楼', '碉楼', '地标'];
    this.RULES = [['half', '强买八折', '想抢铺的趁现在'], ['street', '整片三倍', '集齐一片地方，租金变三倍'], ['lamp', '藏戏快走', '藏戏队每轮走两站'], ['boom', '串炮翻倍', '炸到的人请客翻倍'], ['go', '路费双份', '回拉萨领双份路费']];
    // 路口和路人的位置要等格子摆好才知道，在 map.js 的 city 里填
    this.M = { id: 'tibet', end: [32, 19], chart: { w: 31.4, h: 18, x: 15, y: 8, line: 1.4, water: [[4.8, 9.9], [8, 10.5], [11.4, 10.9], [14, 11.5], [19.4, 11.3], [22, 11.5], [24.6, 13.6], [28.2, 13], [29.7, 12.2], [31.2, 14], [30.2, 18]] }, npc: [0, 0, 0, 0], loot: 18, para: 'A', tour: 'ABLMNOEKJIHGFDCUTSRQP', start: 'bike', first: 'scooter', cash: 250, river: (c) => c.type === 'gate', games: ['lanterns', 'dragon', 'fishball', 'archery', 'guozhuang'], forks: {} };
    this.W = {
      show: '藏戏队', extra: ['藏戏加演', '再来一支藏戏队，由', '第二支藏戏队去哪里？'], where: '藏戏队去哪里？', mark: '戏', lamps: 'mask', paraPic: 'mask', dark: ['天黑了，星星出来了', '天亮了，桑烟升起来了'], news: '见闻', whole: '集齐一片的红利', gift: '片地方，一片两间铺，再买一间就凑齐', tea: '甜茶馆', forkStop: '歇在路口', forkPic: 'signpost', riverPic: 'pass', shut: '这里在修路，不收租', fix: ['修哪里的路？', '开始修路，不收租'],
      storm: ['大风要来了', '大风要来了，你怎么办？', '大风真的来了', '风转向了，虚惊一场', '大风吹谁家？'], goods: [['藏毯', 'rug'], ['酥油', 'butter'], ['藏香', 'incense']], blackout: '全城停电', feast: ['雪顿节开席', '多喝一碗酸奶'], elder: ['献哈达', '推一位长辈，每人孝敬 30，街坊再添 100', '推谁当长辈？'], check: '路上设卡', spa: '泡汤',
      race: ['赛牦牛', '狂点“跑”，先到先赢', '狂点“跑”，用时最短的赢', '跑', '等大家跑完'], count: ['数羊', '看仔细，一共走过几只', '刚才一共几只羊？', ' 只'], scoop: ['打酥油茶', '木杵走到中间的金线就点', '打得最香', '等大家打完', ' 下'], dust: ['#f1e2b8', '#c9b27a'],
      small: 56, board: { tea: 'tea', boat: 'yak', lamp: 'mask', ride: 'bike' }
    };
  }
  // 地方大，碰上的次数少：一天打十二轮，开场一家送四片地，租金也比福州重一些
  span(days) { this.SPAN = 12; super.span(days); this.LOTS = 32; this.RENT = days > 2 ? [0.12, 0.45, 1.2, 2.3, 3.6] : [0.15, 0.6, 1.6, 3, 4.6]; }
  // 人人先骑一辆自行车进藏。小电驴、小汽车比福州各多一颗骰子
  rides() { const R = super.rides(); R.scooter.dice = 3; R.scooter.desc = '三颗骰子。路过百货行赚 30'; R.car.dice = 4; R.car.ms = 130; R.car.desc = '四颗骰子。捎客赚 50，油钱 10'; return R; }
  // 路费：离开拉萨走了多少步就算多少，绕得越远回来领得越多。坐火车飞机不算步数
  bonus(p, k) { return Math.min(600, 60 + 5 * Math.round((p.miles + (k || 0)) / 2) * 2) * (this.rule === 'go' ? 2 : 1) + (p.role === '摆渡依伯' ? 50 : 0); }
  // 火车只到火车站，飞机只到机场
  coach(c) { return c.name.includes('机场') ? 'plane' : 'train'; }
  stops(c) { return super.stops(c).filter((q) => this.coach(q) === this.coach(c)); }
  // 藏戏队只去有人开了铺的地方
  tour(from) { const L = this.M.tour, n = L.length; let i = L.indexOf(from), left = this.rule === 'lamp' ? 2 : 1; for (let k = 0; k < n && left > 0; k++) { i = (i + 1) % n; if (this.street(L[i]).some((c) => c.own >= 0)) left--; } return left > 0 ? L[(L.indexOf(from) + 1) % n] : L[i]; }
  // 电脑在路口往前多看十几格：能买的、差一间凑齐的、自己能加盖的加分，别人收租的扣分
  lure(p, from) {
    let v = 0, i = from, cash = p.money; for (let k = 0; k < 14; k++) { const c = this.C[i], w = 1 - k / 20; if (c.type === 'land') { if (c.own < 0) { if (cash >= this.ask1(p, c)) { const l = this.street(c.g), mine = l.filter((q) => q.own === p.i).length; v += w * (5 + (mine ? 9 : 0) + (mine === l.length - 1 ? 12 : 0)); } } else if (c.own === p.i) v += w * (this.canUp(p, c) && cash > this.cost(p, c) + 150 ? 6 : 1); else v -= w * Math.min(26, this.rentAt(c, c.lv) * 0.09); } else if (c.type === 'biz' && c.own < 0 && cash > 650) v += 8 * w; i = c.next[0]; }
    return Math.max(-45, Math.min(45, v));
  }
  kit() {
    const K = super.kit(), set = { walk: ['抄近道'], calm: ['甜茶', '该你付租时请人喝一壶，这次全免'], work: ['打阿嘎', '唱着歌夯屋顶，免费给一间铺加盖一层'], lamp: ['藏戏引路', '让藏戏队马上去你指定的地方'], fix: ['修路', '一片地方收不了租，到你下回合'], sweet: ['藏香', '自己一间铺租金翻倍，到你下回合'], storm: ['大风警报', '吹掉别人一间铺的一层'] };
    Object.keys(set).forEach((id) => { K[id].name = set[id][0]; if (set[id][1]) K[id].desc = set[id][1]; }); return K;
  }
  trades() { const T = super.trades(); T.inn.name = '驿站'; T.yard.name = '马帮'; T.opera.name = '藏戏院'; T.tea.name = '大茶园'; return T; }
  quests() { const Q = super.quests(); Q.river = ['翻过一次垭口', 1, 200]; Q.lap = ['回一次拉萨', 1, 150]; Q.whole = ['集齐一片地方', 1, 400]; return Q; }
  board() { return { tea: '茶行', boat: '商队', lamp: '藏戏', ride: '车行' }; }
  hints() { return { tea: '有人喝茶、泡汤就涨', boat: '有人坐车坐飞机、赛牦牛就涨', lamp: '藏戏队走动就涨', ride: '买车就涨，下雨就跌' }; }
  tell(c) {
    const me = this.self(), F = this.M.forks[c.i]; if (c.type === 'go') return '拉萨：每次路过领路费，走得越远领得越多。你走了 ' + me.miles + ' 步，现在能领 ' + this.bonus(me);
    if (F) return F.name + '：往前分两条路。' + (F.ways[0][2] ? F.ways.map((w) => w[0] + '是' + w[2]).join('，') + '，绕得远回拉萨领得多' : F.ways.map((w) => w[0]).join('，或者')); if (c.type === 'gate') return '垭口：走过或停下都领 100'; if (c.type === 'ride') return c.name + '：停下可以' + (this.coach(c) === 'plane' ? '坐飞机' : '坐火车') + '，去' + this.stops(c).map((q) => q.name.replace(/站$/, '')).join('、'); return super.tell(c);
  }
