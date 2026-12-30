  // 联机只由裁判写入。单机在选完角色后才开始上报，选人预览和重连不记。
  startJournal(practice = false) {
    const begin = this.beginAudit || (!this.wire && !this.auto && typeof window !== 'undefined' && window.tycoonReporter);
    if (!begin) return;
    this.auditSink = begin({map:this.M.id, practice});
    if (!this.auditSink) return;
    this.P4.forEach(p => this.notePlay(p, (practice ? '练习开局' : '开局') + ' · ' + this.C[p.pos].name, 0, this.C[p.pos]));
    if (practice) for (const c of this.C) if (c.own >= 0) {
      this.notePlay(this.P4[c.own], '练习预设 · ' + c.name + ' ' + c.lv + ' 层' +
        (this.stalls[c.own] === c.i ? '，已摆鱼丸摊' : ''), 0, c);
    }
  }
  notePlay(p, action, delta = 0, plot, other) {
    if (!this.auditSink) return;
    this.auditSink({
      name: p.name, cast: p.cast,
      round: Math.min(this.round, this.ROUNDS), seat: p.i, action, delta,
      cash: p.money, lot: plot?.i, other: other?.i
    });
  }
  // 不用浮字作账本。进店礼、股市和变卖等没有浮字的操作也从这里过账。
  postCash(p, n, action, plot, other) {
    p.money += n;
    this.notePlay(p, action, n, plot, other);
  }
