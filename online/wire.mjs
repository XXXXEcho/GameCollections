// 大富翁联机的那根线。每台手机各演各的，所有人的主意由服务器编好号，按同一份顺序往下演。
// n 是下一个要问的编号，log 是已经定下来的主意。落后几步就加快，落后多了直接追上。
export class Wire {
  constructor({ id, me, seats, map, days, seed, log }, send) {
    Object.assign(this, { id, me, seats, map, days, seed, log: [...log], send, n: 0, wait: null, mine: null, clock: null });
  }
  need(n, ask) {
    if (this.log[n]) return Promise.resolve(this.log[n]);
    this.ask = { n, ...ask };
    this.oncaught?.();
    this.send('at', n);
    return new Promise(ok => { this.wait = { n, ok }; });
  }
  give(n, v) {
    if (this.log[n]) return;
    this.mine = { n, v };
    this.send('give', n, v);
  }
  step(n, entry) {
    this.log[n] = entry;
    if (this.wait?.n === n) {
      const { ok } = this.wait;
      this.wait = this.mine = this.clock = null;
      ok(entry);
    }
    this.onlag?.(this.behind());
  }
  behind() { return Math.max(0, this.log.length - this.n); }
  // 断线接回：补上漏掉的；自己刚点的那一下没送到，就再送一次
  resume(log) {
    log.slice(this.log.length).forEach((entry, i) => this.step(this.log.length, entry));
    if (this.wait) {
      this.send('at', this.wait.n);
      if (this.mine?.n === this.wait.n) this.send('give', this.mine.n, this.mine.v);
    }
  }
  sum(turn, hash) { this.send('sum', turn, hash); }
  live(value) { this.send('live', value); }
  again() { this.send('again'); }
}
