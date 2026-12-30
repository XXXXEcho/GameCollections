import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { Server } from 'socket.io';
import { io as connect } from 'socket.io-client';
import { connectTycoon, headless, rules } from './tycoon.mjs';
import { Wire } from './wire.mjs';

const sleep = ms => new Promise(ok => setTimeout(ok, ms));
// 六件事互不相干，一起跑
const quick = { awayMs: 5, lateMs: 400, lostMs: 60, limits: { turn: 150, pick: 150, shop: 150, quick: 150, bid: 150, race: 1500, scoop: 1500, toy: 1500 } };
async function until(check, what, ms = 20000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(4)) if (await check()) return;
  assert.fail('等不到：' + what);
}

async function setup(t, options = {}) {
  const http = createServer(), io = new Server(http), service = connectTycoon(io, [], { ...quick, ...options });
  await new Promise(ok => http.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + http.address().port + '/tycoon', sockets = [];
  t.after(() => { sockets.forEach(s => s.disconnect()); io.close(); http.close(); });
  // 一台“手机”。pace 是演动画有多慢，idle 是人不动
  return { service, phone: (name, { pace = 0, idle = false, token = randomBytes(16).toString('hex') } = {}) => {
    const me = { name, token, idle, redo: 0, said: 0, sums: new Map(), clocks: [] };
    me.connect = async where => {
      const socket = me.socket = connect(url, { transports: ['websocket'], forceNew: true, reconnection: false });
      sockets.push(socket);
      socket.on('view', v => { me.view = v; });
      socket.on('redo', () => { me.redo++; });
      socket.on('oops', text => { me.oops = text; });
      socket.on('clock', c => me.clocks.push(c));
      socket.on('step', (n, e) => me.wire?.step(n, e));
      socket.on('game', g => { me.start(g); });
      await new Promise(ok => socket.on('connect', ok));
      const reply = await socket.emitWithAck('enter', { token, name, ...where });
      me.code = reply.code;
      return reply;
    };
    me.do = (type, data) => me.socket.emitWithAck('do', type, data);
    me.start = info => {
      me.over = false;
      const { socket } = me, wire = me.wire = new Wire(info, (...m) => { if (m[0] === 'sum') me.sums.set(m[1], m[2]); if (m[0] === 'give') me.said++; if (m[0] !== 'live') socket.emit(...m); });
      const g = me.game = headless(rules().Component), { E } = g, any = n => Math.floor(Math.random() * n);
      const real = async ms => { E.now += ms / 1000; if (pace && !wire.log[wire.n]) await sleep(ms * pace * Math.random()); };
      const hold = async v => { if (me.idle) await new Promise(ok => { me.cancel = ok; }); return v; };
      Object.assign(E, { wait: real, tween: async (ms, step) => { step(.5); await real(ms); step(1); }, coins: () => real(900) });
      Object.assign(g, {
        auto: false, answer: () => me.cancel?.(),
        say: (_, ms) => real(ms || 1100), reveal: (id, o, ms) => real(ms || 1700),
        show: (title, opts, skip) => hold(skip && Math.random() < .3 ? -1 : any(opts.length)),
        ask(o) {
          if (o.phase === 'sale') return hold(-1);
          if (o.phase === 'sheet') return hold({ ok: Math.random() < .8 });
          if (o.phase === 'shop') { const l = o.shelf.goods.map((q, i) => q.op === 1 ? i : -1).filter(i => i >= 0); return hold(l.length && Math.random() < .6 ? l[any(l.length)] : -1); }
          const p = g.self(), l = [['roll'], ['roll'], ['roll'], ...p.hand.map(id => ['use', id]), ...p.hand.map(id => ['use', id]), ['pick', 1 + any(6)], ...g.C.filter(c => c.own === p.i).slice(0, 6).map(c => ['up', c.i]), ...['tea', 'boat', 'lamp', 'ride'].flatMap(k => [['deal', k, 1], ['deal', k, -1]])].filter(v => g.legal(p, v));
          return hold(l[any(l.length)]);
        },
        sync(o) { if (o?.phase === 'bid' && o.bid?.canC) setImmediate(() => { if (!me.idle) g.offer?.([0, 20, o.bid.canB ? 60 : 20][any(3)]); }); if (o?.over) me.over = true; }
      });
      g.join(wire);
      g.run().catch(error => { me.error = error; });
    };
    return me;
  } };
}
// 开一桌，后面的人跟着进
async function table(env, people, days = 1, map = 'fuzhou') {
  const [host, ...others] = people;
  assert.equal((await host.connect({ how: 'new' })).error, undefined);
  for (const p of others) assert.equal((await p.connect({ how: 'code', code: host.code })).error, undefined);
  assert.equal((await host.do('days', days)).error, undefined);
  assert.equal((await host.do('map', map)).error, undefined);
}
const same = people => {
  const [a, ...rest] = people;
  assert.ok(a.sums.size > 30, '一局至少三十几个回合，实际 ' + a.sums.size);
  for (const p of rest) for (const [turn, sum] of p.sums) assert.equal(sum, a.sums.get(turn), p.name + ' 第 ' + turn + ' 回合对不上');
  for (const p of people) { assert.equal(p.redo, 0); assert.equal(p.error, undefined); assert.equal(p.oops, undefined); }
};

describe('大富翁开房', { concurrency: true }, () => {
  test('开房、选人、天数', async t => {
    const env = await setup(t), a = env.phone('甲'), b = env.phone('甲'), c = env.phone('丙'), d = env.phone('丁'), e = env.phone('戊');
    assert.match((await a.connect({ how: 'code', code: '0000' })).error, /散了/);
    a.socket.disconnect();
    await table(env, [a, b], 3);
    await until(() => b.view.days === 3, '天数传到');
    assert.deepEqual(b.view.seats.slice(0, 2).map(p => p.name), ['甲', '甲2']);
    assert.match((await b.do('days', 1)).error, /房主/);
    assert.match((await a.do('days', 4)).error, /一到三天/);
    assert.match((await b.do('map', 'tibet')).error, /房主/);
    assert.match((await a.do('map', '__proto__')).error, /没有这张地图/);
    assert.equal((await a.do('map', 'tibet')).error, undefined);
    await until(() => b.view.map === 'tibet', '地图传到');
    assert.equal((await b.do('cast', 'tang')).error, undefined);
    assert.equal((await a.do('cast', 'pao')).error, undefined);
    assert.match((await b.do('cast', 'pao')).error, /被选走/);
    assert.match((await b.do('cast', 'lin')).error, /颜色太像/);
    // 电脑坐着的角色，真人想要就让出来
    assert.equal((await a.do('addBot', 2)).error, undefined);
    await sleep(20);
    const bot = a.view.seats[2].cast;
    assert.equal((await b.do('cast', bot)).error, undefined);
    await sleep(20);
    assert.equal(a.view.seats[1].cast, bot);
    assert.notEqual(a.view.seats[2].cast, bot);
    // 满座时新来的人顶掉电脑；四个真人就进不来了
    assert.equal((await a.do('addBot', 3)).error, undefined);
    for (const p of [c, d]) assert.equal((await p.connect({ how: 'code', code: a.code })).error, undefined);
    assert.match((await e.connect({ how: 'code', code: a.code })).error, /坐满/);
    const casts = d.view.seats.map(p => p.cast);
    assert.equal(new Set(casts).size, 4);
    assert.ok(!(casts.includes('pao') && casts.includes('lin')));
    // 房主走了，换下一个人当
    await a.do('leave').catch(() => {});
    await until(() => b.view.host, '换房主');
  });

  test('四个真人乱点一整局，快慢不同，局面始终一样', async t => {
    const rows = [];
    const env = await setup(t,{audit: meta => row => rows.push({meta,row})}), people = [0, .002, .004, .008].map((pace, i) => env.phone('人' + i, { pace }));
    await table(env, people);
    assert.equal((await people[0].do('start')).error, undefined);
    await until(() => people.every(p => p.over), '打完');
    same(people);
    assert.ok(people.every(p => p.said > 15));
    assert.ok(people[0].wire.log.every(e => Number.isInteger(e.seed)));
    assert.equal(rows.filter(e => e.row.action.startsWith('开局 ·')).length,4);
    assert.ok(rows.every(e => e.meta.room === people[0].code));
    assert.ok(people.every(p => !p.game.entries && !p.game.auditSink));
    for (const p of people[0].game.P4) {
      const moves = rows.filter(e => e.row.seat === p.i);
      assert.equal(moves.at(-1).row.cash,p.money);
    }
  });

  test('三天局：两个真人两个电脑', async t => {
    const env = await setup(t), people = [0, .001].map((pace, i) => env.phone('人' + i, { pace }));
    await table(env, people, 3);
    await people[0].do('start', 'fill');
    await until(() => people.every(p => p.over), '打完');
    same(people);
    assert.equal(people[0].game.round, 31);
  });

  test('西藏地图：两人和四人都能打完，局面一致', async t => {
    const env = await setup(t);
    await Promise.all([2, 4].map(async n => {
      const people = Array.from({ length: n }, (_, i) => env.phone('藏' + i, { pace: .001 * i }));
      await table(env, people, n === 2 ? 2 : 1, 'tibet');
      assert.equal((await people[0].do('start', 'as is')).error, undefined);
      await until(() => people.every(p => p.over), n + ' 人西藏局打完', 40000);
      const { game } = people[0];
      assert.equal(game.M.id, 'tibet');
      assert.equal(game.C.length, 144);
      for (const p of people.slice(1)) for (const [turn, sum] of p.sums) assert.equal(sum, people[0].sums.get(turn), n + ' 人第 ' + turn + ' 回合对不上');
      for (const p of people) assert.deepEqual([p.redo, p.error, p.oops], [0, undefined, undefined]);
    }));
  });

  // 开局锦囊不再送载具，每人抽三张，抽到的不重样，每一张都能兑现
  test('开局锦囊', async () => {
    for (const map of ['fuzhou', 'tibet']) {
      const g = headless(rules().Component);
      g.party = ['amin', 'chen', 'lin', 'wei'];
      g.chart(map);
      const ids = Object.keys(g.bags()), dealt = new Set();
      assert.equal(ids.length, 19);
      assert.ok(!ids.includes('ride'));
      for (const id of ids) {
        g.open(1);
        const p = g.P4[0], bag = g.bags()[id];
        Object.assign(p, { bag: id, bagN: bag.uses });
        await bag.now?.(p);
        assert.equal(p.ride, 'foot', map + ' ' + id);
        assert.ok(Number.isInteger(p.money) && p.hand.length <= p.cap, id);
      }
      g.me = 0;
      g.show = async (title, opts) => { assert.equal(new Set(opts.map(q => q.k)).size, 3); opts.forEach(q => dealt.add(q.k)); return 2; };
      for (let k = 0; k < 60; k++) { g.open(1); await g.pickBags(); }
      assert.ok(dealt.size > 17, '六十局见过 ' + dealt.size + ' 种');
      // 头一间半价、熟人价、工匠朋友用完就没了
      g.open(1);
      const p = g.P4[0], c = g.C.find(q => q.type === 'land');
      Object.assign(p, { bag: 'deal', bagN: 1 });
      assert.ok(g.ask1(p, c) <= c.price * .52);
      g.spend(p, 'deal');
      assert.equal(g.ask1(p, c), c.price);
    }
  });

  test('福州、西藏全员步行，买车才扣钱加骰，再开一局恢复步行', async () => {
    for (const map of ['fuzhou', 'tibet']) {
      const seats = ['amin', 'chen', 'lin', 'wei'].map((cast,i) => ({ cast, name: cast, human: i === 0 }));
      const g = headless(rules().Component, { me: -1, seats, map, days: 1, seed: 61, n: 0, log: [], need: async () => ({ v: [0], seed: 70 }) });
      await g.outset();
      for (const p of g.P4) {
        assert.equal(p.ride, 'foot');
        assert.equal(g.count(p), 1);
        const before = p.money;
        const bike = g.goods(p, 'garage').find(item => item.ride === 'bike');
        assert.equal(bike.price, 100);
        await g.buy(p, bike);
        assert.equal(p.money, before - 100);
        assert.equal(g.count(p), 2);
      }
      g.open(1);
      assert.ok(g.P4.every(p => p.ride === 'foot' && g.count(p) === 1));
    }
  });

  // 开局谁都没有铺，全靠自己买；没人有铺时翻到停电也不会卡住；买铺返现、起手两层只在买的时候兑现
  test('开局不送铺', async () => {
    for (const map of ['fuzhou', 'tibet']) for (const n of [2, 3, 4]) {
      const g = headless(rules().Component);
      g.party = ['amin', 'chen', 'lin', 'wei'].slice(0, n);
      g.chart(map);
      g.span(1);
      g.open(1);
      await g.outset();
      const land = g.C.filter(q => q.type === 'land'), p = g.P4[0];
      assert.ok(land.every(q => q.own < 0), map + n);
      g.evN = 3;
      await g.news(p);
      assert.ok(land.every(q => q.own < 0));
      const [a, b] = land;
      Object.assign(p, { bag: 'floor', bagN: 1 });
      await g.build(p, a, a.price);
      await g.build(p, b, b.price);
      assert.deepEqual([a.lv, b.lv], [2, 1]);
      const c = land[2], had = p.money, pay = g.bags().back.pay;
      Object.assign(p, { bag: 'back', bagN: 1 });
      await g.build(p, c, c.price);
      assert.equal(p.money, had - c.price + pay);
    }
  });

  // 欠钱：先拆楼，再按变现顺序退铺，够了就停；全退光还不够才破产，领本钱留在桌上
  test('退铺和破产', async () => {
    for (const map of ['fuzhou', 'tibet']) {
      const g = headless(rules().Component);
      g.party = ['amin', 'chen', 'lin', 'wei'];
      g.chart(map);
      g.span(1);
      g.open(1);
      const p = g.P4[0], mine = () => g.C.filter(q => q.own === p.i), land = g.C.filter(q => q.type === 'land').slice(0, 3), shop = g.C.find(q => q.type === 'biz');
      const own = () => { land.forEach(q => Object.assign(q, { own: 0, lv: 1 })); Object.assign(shop, { own: 0, lv: 1, biz: 'yard' }); };
      own();
      const firstSale=g.assets(p)[0].key;
      p.money = -30;
      await g.settle();
      const low = g.C[Number(firstSale.split('-')[0])];
      assert.equal(low.own, -1);
      if(map==='fuzhou') assert.equal(shop.own,-1,'先保住三坊整街');
      assert.equal(mine().length, 3);
      assert.ok(p.money >= 0 && !p.bust);
      own();
      land[0].lv = 3;
      p.money = -99999;
      await g.settle();
      assert.equal(mine().length, 0);
      assert.ok(land.every(q => q.lv === 0) && shop.biz === '' && shop.lv === 0);
      assert.deepEqual([p.money, p.bust, g.P4.length], [500, 1, 4]);
      for (const q of g.P4) { q.ride = 'car'; await g.dues(q); }
    }
  });

  // 串炮炸了：几个人打都是掏多少、别人就一共得多少；没保险送医院，有保险用掉一次
  test('串炮炸了有后果', async () => {
    for (const n of [2, 3, 4]) for (const safe of [0, 1]) {
      const g = headless(rules().Component);
      g.party = ['amin', 'chen', 'lin', 'wei'].slice(0, n);
      g.chart('fuzhou');
      g.span(1);
      g.open(1);
      const p = g.P4[0], sum = () => g.P4.reduce((a, q) => a + q.money, 0), had = sum(), mine = p.money;
      p.hand = [];
      p.safe = safe;
      g.fire = { who: 0, n: 0 };
      await g.boom();
      assert.equal(sum(), had);
      assert.ok(mine - p.money > mine * .07, n + '人掏了 ' + (mine - p.money));
      assert.equal(p.held, safe ? '' : 'clinic');
      assert.equal(p.safe, 0);
    }
  });

  // 住院、关警局：从进去到真正走出来，铺子和店面一分钱都收不到
  test('住院不收租', async () => {
    const g = headless(rules().Component);
    g.party = ['amin', 'chen', 'lin', 'wei'];
    g.chart('fuzhou');
    g.span(1);
    g.open(1);
    const [p, q] = g.P4, c = g.C.find(x => x.type === 'land'), shops = g.C.filter(x => x.type === 'biz'), earn = async () => {
      const had = p.money;
      q.ride = 'car';
      await g.visit(q, c);
      await g.takings();
      await g.dues(q);
      return p.money - had;
    };
    Object.assign(c, { own: 0, lv: 2 });
    ['inn', 'yard', 'opera'].forEach((biz, k) => { if (shops[k]) Object.assign(shops[k], { own: 0, lv: 1, biz }); });
    assert.ok(await earn() > 0);
    await g.haul(p, 'clinic');
    assert.equal(await earn(), 0);
    assert.equal(await g.serve(p), false);
    assert.equal(await earn(), 0, '歇的那一圈也不收');
    assert.equal(await g.serve(p), true);
    assert.equal(p.held, '');
    assert.ok(await earn() > 0, '出院就开张');
    // 花灯队只去有人开铺的街
    assert.equal(g.tour('A'), c.g);
  });

  // 压轴一搏：不搏一分不动，搏了赢多少赔多少，不会把人押成欠钱
  test('压轴一搏不白送钱', async () => {
    const g = headless(rules().Component);
    g.party = ['amin', 'chen', 'lin', 'wei'];
    g.chart('fuzhou');
    g.span(1);
    g.open(1);
    g.round = g.ROUNDS - 2;
    const P = g.P4, poll = g.poll, seen = new Set();
    P[3].money = 20;
    for (let k = 0; k < 40; k++) {
      P.slice(0, 3).forEach((p, i) => { p.money = [3000, 1500, 100][i]; });
      const bet = P.map(p => g.stake(p)), had = P.map(p => p.money);
      let asked;
      g.poll = async who => { asked = who; return who.map(p => p.i === 0 ? 0 : 1); };
      await g.wager();
      assert.deepEqual(asked.map(p => p.i), [0, 1, 2], '没钱的不问');
      assert.equal(P[0].money, had[0]);
      assert.equal(P[3].money, 20);
      assert.equal(bet[2], 100);
      for (const i of [1, 2]) { const x = P[i].money - had[i]; assert.equal(Math.abs(x), bet[i]); assert.ok(P[i].money >= 0); seen.add(Math.sign(x)); }
    }
    assert.equal(seen.size, 2);
    g.poll = poll;
  });

  // 路网：每一格都走得到，也都能回拉萨；路口两边各通一条环线；换回福州什么都不留
  test('西藏路网和换图', () => {
    const g = headless(rules().Component);
    g.party = ['amin', 'chen', 'lin', 'wei'];
    g.chart('tibet');
    g.open(1);
    assert.ok(g.far.every(row => row.every(d => d < 200)));
    const forks = g.C.filter(c => c.next.length > 1).map(c => c.i);
    assert.deepEqual(forks.sort((a, b) => a - b), Object.keys(g.M.forks).map(Number).sort((a, b) => a - b));
    assert.ok(Object.keys(g.G).every(k => g.street(k).length > 1 && g.G[k].length === 3));
    assert.equal(new Set(g.C.flatMap(c => [[c.x, c.y], c.plot, c.site].filter(Boolean).map(String))).size, g.C.length + g.C.filter(c => c.plot || c.site).length);
    // 走得越远，回拉萨领得越多
    const p = g.P4[0];
    p.miles = 30; const near = g.bonus(p);
    p.miles = 70; assert.ok(g.bonus(p) > near + 100);
    g.chart('fuzhou');
    g.open(1);
    assert.equal(g.C.length, 71);
    assert.equal(g.C[0].name, '南门兜');
    assert.equal(g.kit().walk.name, '坊巷抄近路');
    assert.equal(g.rides().foot.dice, 1);
  });

  test('两三个人直接开打，不补电脑；打完回房间空位还在', async t => {
    const env = await setup(t);
    await Promise.all([2, 3].map(async n => {
      const people = Array.from({ length: n }, (_, i) => env.phone('人' + i, { pace: .001 * i }));
      await table(env, people, n - 1);
      // 中间空一个位子，开局时也不能算错谁是谁
      if (n === 2) { await people[0].do('addBot', 2); await people[0].do('addBot', 3); await people[0].do('removeBot', 2); await people[0].do('removeBot', 3); }
      assert.equal((await people[0].do('start', 'as is')).error, undefined);
      await until(() => people.every(p => p.over), n + ' 个人打完', 40000);
      assert.equal(people[0].game.P4.length, n);
      assert.ok(people[0].game.P4.every(p => p.name === '你' || /^人/.test(p.name)));
      for (const p of people.slice(1)) for (const [turn, sum] of p.sums) assert.equal(sum, people[0].sums.get(turn), n + ' 人局第 ' + turn + ' 回合对不上');
      for (const p of people) assert.deepEqual([p.redo, p.error, p.oops], [0, undefined, undefined]);
      await people[0].do('again');
      await until(() => people[0].view.phase === 'wait' && people[0].view.seats.length === 4, '回房间');
    }));
  });

  test('不动就托管，点一下接回来；掉线电脑代打，重连补齐', async t => {
    const audits = [];
    const env = await setup(t, {audit: meta => {
      const entries = [];
      audits.push({meta, entries});
      return row => entries.push(row);
    }}), a = env.phone('甲', { pace: .004 }), b = env.phone('乙', { pace: .004 });
    await table(env, [a, b], 2);
    b.idle = true;
    await a.do('start');
    await until(() => a.view.seats[1].away, '乙被托管');
    b.idle = false;
    await b.do('back');
    await until(() => !a.view.seats[1].away, '乙接回来');
    const said = b.said;
    await until(() => b.said > said, '乙自己又在打');
    b.socket.disconnect();
    await until(() => !a.view.seats[1].online, '乙掉线');
    const steps = a.wire.log.length;
    await until(() => a.wire.log.length > steps + 6, '没停下来');
    const again = env.phone('乙', { token: b.token });
    assert.equal((await again.connect({ how: 'code', code: a.code })).error, undefined);
    assert.ok(again.wire.log.length > steps);
    await until(() => a.over && again.over, '打完');
    same([a, again]);
    assert.equal(audits.length,1);
    assert.equal(audits[0].entries.filter(e=>e.action.startsWith('开局 ·')).length,2);
    for(const p of a.game.P4){
      const moves=audits[0].entries.filter(e=>e.seat===p.i);
      assert.equal(moves.reduce((n,e)=>n+e.delta,1500),p.money);
      assert.equal(moves.at(-1).cash,p.money);
    }
    // 回房间再开
    await a.do('again');
    await until(() => a.view.phase === 'wait' && !a.view.seats[1].back, '甲先回房间');
    await again.do('again');
    await until(() => a.view.seats[1].back, '乙也回来');
    const old = a.view.game;
    await a.do('start');
    await until(() => a.view.game && a.view.game !== old, '再开一局');
    assert.equal(audits.length,2);
    assert.notEqual(audits[0].meta.game,audits[1].meta.game);
  });

  test('换了浏览器也能认回自己的位子，在线的顶不掉', async t => {
    const env = await setup(t, { limits: { ...quick.limits, pick: 3000, turn: 3000 } }), a = env.phone('甲'), b = env.phone('乙');
    await table(env, [a, b]);
    a.idle = b.idle = true;
    await a.do('start');
    await until(() => a.wire?.wait && b.wire, '开打');
    const enter = (name, more) => { const p = env.phone(name); return p.connect({ how: 'code', code: a.code, ...more }).then(r => [p, r]); };
    // 两个人都在线：昵称一样也进不来，给出名单
    const [, full] = await enter('乙');
    assert.match(full.error, /开打/);
    assert.deepEqual(full.seats.map(q => [q.k, q.name, q.online]), [[0, '甲', true], [1, '乙', true]]);
    assert.ok((await enter('丙', { seat: 1 }))[1].seats);
    b.socket.disconnect();
    await until(() => !a.view.seats[1].online, '乙掉线');
    // 生人不点位子不会顶进来；昵称一样直接接回
    assert.ok((await enter('丙'))[1].seats);
    const [c, same] = await enter('乙');
    assert.equal(same.error, undefined);
    await until(() => c.wire && a.view.seats[1].online, '乙换手机接回来');
    assert.equal(c.wire.me, 1);
    // 昵称也忘了，点自己那位
    c.socket.disconnect();
    await until(() => !a.view.seats[1].online, '又掉线');
    const [d, pick] = await enter('小乙', { seat: 1 });
    assert.equal(pick.error, undefined);
    await until(() => d.wire, '点位子接回来');
    assert.equal(a.view.seats[1].name, '乙');
    // 原来那台回来，也还认得
    d.socket.disconnect();
    await until(() => !a.view.seats[1].online, '第三次掉线');
    assert.equal((await env.phone('谁', { token: b.token }).connect({ how: 'code', code: a.code })).error, undefined);
  });

  test('不合规的主意不算数，也骗不了别人的回合', async t => {
    const env = await setup(t, { limits: { ...quick.limits, pick: 3000, turn: 3000 } }), a = env.phone('甲'), b = env.phone('乙');
    await table(env, [a, b]);
    a.idle = b.idle = true;
    await a.do('start');
    await until(() => a.wire?.wait, '问到第一件事');
    const { n } = a.wire.wait;
    for (const bad of [99, -1, 'bot', null, { v: 1 }, [0]]) a.socket.emit('give', n, bad);
    a.socket.emit('give', n + 5, 0);
    await until(() => a.redo >= 6, '退回来');
    assert.equal(a.wire.log.length, n);
  });

  test('有人中途走了，电脑接着打；都走了就散', async t => {
    const env = await setup(t, { goneMs: 80 }), a = env.phone('甲'), b = env.phone('乙');
    await table(env, [a, b]);
    await a.do('start');
    await until(() => a.wire?.log.length > 3, '开打');
    await b.do('leave').catch(() => {});
    await until(() => a.over, '甲一个人打完');
    assert.equal(a.redo, 0);
    a.socket.disconnect();
    await until(() => !env.service.has(a.code), '散了');
  });
});
