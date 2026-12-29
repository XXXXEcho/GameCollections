  // ==== 开局锦囊 ====
  // 一副二十张，每人随机抽三张，挑一张带上。钱的多少跟着地图走：M.cash 是“现钱”那张给多少，别的照它折算
  // now 是挑完马上兑现的；其余的在算账的地方看 p.bag，还剩几次看 p.bagN
  bags() {
    const u = this.M.cash, ten = (n) => Math.round(n / 10) * 10, R = this.rides()[this.M.first], give = (...l) => (p) => l.forEach((id) => { if (p.hand.length < p.cap) p.hand.push(id); }), any = (p) => { const D = this.deck(); if (p.hand.length < p.cap) p.hand.push(D[Math.floor(this.rnd() * D.length)]); }, K = this.kit(), debt = Math.round((u * 8) / 150) * 50;
    return {
      ride: { k: R.name, s: '一次掷' + ['', '一', '两', '三', '四'][R.dice] + '颗', art: this.M.first, now: (p) => { p.ride = this.M.first; } },
      cards: { k: '两张牌', s: '随机两张', art: 'cards', now: (p) => { any(p); any(p); } },
      cash: { k: u + ' 块', s: '早点买铺', art: 'purse', now: (p) => { p.money += u; } },
      luck: { k: '碰运气', s: '掷一颗骰子，点数乘 ' + ten(u / 3) + ' 就是钱', art: 'dice', now: (p) => { p.money += (1 + Math.floor(this.rnd() * 6)) * ten(u / 3); } },
      loan: { k: '先借后还', s: '现在拿 ' + debt + '，第 8 轮只还 ' + ten(debt * 0.75), art: 'coins', back: ten(debt * 0.75), now: (p) => { p.money += debt; } },
      back: { k: '买铺返现', s: '头三间铺，每买一间返 ' + ten(u * 0.4), art: 'home', uses: 3, pay: ten(u * 0.4) },
      floor: { k: '起手两层', s: '买的第一间铺直接就是两层', art: 'build', uses: 1 },
      pack: { k: '大口袋', s: '能拿 6 张牌，先送一张', art: 'print:shop', now: (p) => { p.cap = 6; any(p); } },
      peace: { k: '平安包', s: K.umbrella.name + '和' + K.calm.name + '各一张', art: 'print:umbrella', now: give('umbrella', 'calm') },
      prank: { k: '捣蛋包', s: K.fire.name + '和' + K.storm.name + '各一张', art: 'print:fire', now: give('fire', 'storm') },
      route: { k: '认得路', s: '两张' + K.walk.name, art: 'print:walk', now: give('walk', 'walk') },
      insure: { k: '双保险', s: '出意外赔两次，再给 ' + ten(u / 2) + ' 块', art: 'print:insure', now: (p) => { p.safe += 2; p.money += ten(u / 2); } },
      stock: { k: '两手股份', s: '随机两手，涨了再卖', art: 'print:stock', now: (p) => { const l = Object.keys(this.mkt); for (let i = 0; i < 2; i++) p.stk[l[Math.floor(this.rnd() * l.length)]]++; } },
      wage: { k: '每轮工钱', s: '前 10 轮，每轮领 ' + ten(u * 0.13), art: 'coin', pay: ten(u * 0.13) },
      rent: { k: '开门红', s: '前 10 轮收租多五成', art: 'triple' },
      deal: { k: '头一间半价', s: '买第一间铺只要一半的钱', art: 'half', uses: 1 },
      build: { k: '工匠朋友', s: '头两次加盖半价', art: 'print:work', uses: 2 },
      toll: { k: '熟人价', s: '头两次付租打对折', art: 'print:calm', uses: 2 },
      loot: { k: '眼尖', s: '路上捡的东西都是双份', art: 'print:harvest' },
      quest: { k: '跑腿能手', s: '委托的赏钱翻倍', art: 'quest' }
    };
  }
  // 手里的锦囊还管不管用
  has2(p, id) { return p.bag === id && (p.bagN === undefined || p.bagN > 0); }
  spend(p, id) { if (p.bag === id && p.bagN > 0) p.bagN--; }
  // 买空铺要多少
  ask1(p, c) { return this.has2(p, 'deal') ? Math.round(c.price / 20) * 10 : c.price; }
  // 每人三张，各抽各的
  async pickBags() {
    const B = this.bags(), ids = Object.keys(B), hand = this.P4.map(() => this.shuffle(ids).slice(0, 3)), got = await this.poll(this.P4, 'pick', { ui: (p) => this.show('开局锦囊，三选一', hand[p.i].map((id) => ({ k: B[id].k, t: '', s: B[id].s, v: 0, tile: -1, art: B[id].art }))), ok: this.within(3), bot: () => Math.floor(this.rnd() * 3) });
    for (const p of this.P4) { p.bag = hand[p.i][got[p.i]]; p.bagN = B[p.bag].uses; if (B[p.bag].now) B[p.bag].now(p); } this.sync(); const rest = this.around().filter((p) => p.i !== this.me).map((p) => p.name + '带了' + B[p.bag].k); await this.say(rest.join('，'), 1900);
  }
  // 刚买下一间铺：返现、白盖一层
  async bought(p, c) { if (this.has2(p, 'back')) { this.spend(p, 'back'); this.gain(p, this.bags().back.pay); } if (this.has2(p, 'floor')) { this.spend(p, 'floor'); await this.build(p, c, 0); } }
  // 每轮末尾：领工钱、还借款
  async bagDay() { const B = this.bags(); for (const p of this.P4) { if (p.bag === 'wage' && this.round <= 10) this.gain(p, B.wage.pay); if (p.bag === 'loan' && this.round === 8) { this.gain(p, -B.loan.back); await this.say(p.name + '还了借款 ' + B.loan.back, 1100); } } }
