  // ---- 座位与观战席（麻将、掼蛋共用）----
  // 四个座位加一张观战席，一共五个人。me 是屏幕下方那一家：坐着时是你自己，站起来后是你正在看的那家。
  // auto 表示你站着，四家都由电脑打。folk 是每个座位归谁，guest 是观战席上的人；人换了座，分数跟人走。
  // 位子有人就不能坐。vacant 是空着的座位（-1 没有）：你刚站起来的头几秒，或者一局打完有人起身。没人坐，就归 folk 里那个人。
  // queued 表示你在排队，有空位下一局就坐；waited 是站着看完了几局。own 表示空着的是你刚站起来的那个位子。
  me = 0;
  auto = false;
  folk = [0, 1, 2, 3];
  guest = 4;
  purse = 0;
  vacant = -1;
  own = false;
  queued = false;
  waited = 0;
  PEOPLE = ['你', '小林', '大伟', '老陈', '小橘'];
  bot(k) { return k !== this.me || this.auto; }
  // 座位 k 上的人和观战席上的人对换
  exchange(k) {
    [this.folk[k], this.guest] = [this.guest, this.folk[k]]; this.NAME = this.folk.map((p) => this.PEOPLE[p]);
    if (this.points) { const n = this.points[k]; this.points = this.points.map((v, i) => (i === k ? this.purse : v)); this.purse = n; }
  }
  // 站起来：位子先空五秒，还能坐回去；过后观战席上的人坐下，接着打你这手牌
  standUp() {
    if (this.auto) return; this.exchange(this.me); this.handOver(); this.auto = true; this.vacant = this.me; this.own = true; this.queued = false; this.waited = 0; this.look(this.me);
    clearTimeout(this.chair); this.chair = setTimeout(() => this.relieve(), 5000);
  }
  relieve() { clearTimeout(this.chair); if (this.vacant < 0) return; this.vacant = -1; this.own = false; this.setState({}); }
  // 轮到空着的位子，等人坐下再走
  seated(who, go, wait) { const step = () => (this.vacant === who && !this.state.over ? wait(300, step) : go()); step(); }
  // 站着时换一家看。你的位子还空着就去看别人的牌，等于不要这位子了
  watch(k) { if (!this.auto || k === this.me) return; if (!this.state.over) this.relieve(); this.look(k); }
  // 有空位就坐；没有就排队，再点一次取消
  sitDown() {
    if (!this.auto) return; if (this.vacant < 0 || this.state.over) { this.queued = !this.queued; return this.setState({}); }
    this.takeSeat(); this.look(this.me); this.takeOver();
  }
  takeSeat() { clearTimeout(this.chair); this.me = this.vacant; this.exchange(this.me); this.auto = false; this.vacant = -1; this.own = false; this.queued = false; }
  // 一局打完，你在站着看：有时会有人起身。排着队的话，最多等两局
  rising() {
    clearTimeout(this.chair); if (!this.auto) return; this.waited++; if (this.vacant >= 0) return;
    if (this.waited > (this.queued ? 1 : 2) || Math.random() < (this.queued ? 0.7 : 0.5)) this.vacant = Math.floor(Math.random() * 4);
  }
  // 下一局开始：排着队又有空位就坐下，不然起身的人坐回来
  newRound() { if (!this.auto || this.vacant < 0) return; if (this.queued) this.takeSeat(); else { this.vacant = -1; this.own = false; } }
