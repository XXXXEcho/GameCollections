import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { Server } from 'socket.io';
import { io } from 'socket.io-client';
import { connectTables } from './tables.mjs';
import { load } from './rules.mjs';

const rules = load(() => 0);
const wait = ms => new Promise(ok => setTimeout(ok, ms));
async function until(check, ms = 8000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (check()) return true;
    await wait(5);
  }
  return false;
}
// 牌局里的停顿缩到四十分之一，整局几秒打完
async function setup(t, config = {}) {
  const server = new Server();
  const hall = connectTables(server, [], { timer: (fn, ms, ...more) => setTimeout(fn, ms / 40, ...more), graceMs: 150, nextMs: 400, fullMs: 20, awayMs: 10, ...config });
  server.listen(0);
  await once(server.httpServer, 'listening');
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/cards', sockets = [];
  t.after(async () => {
    sockets.forEach(s => s.close());
    for (const table of hall.tables.values()) clearTimeout(table.game?.timer);
    await server.close();
  });
  async function join(id, enter) {
    const socket = io(url, { transports: ['websocket'], forceNew: true }), me = { socket, views: 0 };
    sockets.push(socket);
    socket.on('view', view => { me.view = view; me.views++; me.onview?.(view); });
    await once(socket, 'connect');
    me.enter = await socket.timeout(2000).emitWithAck('enter', { name: '玩家' + id, token: String(id).padStart(32, '0'), ...enter });
    me.do = (type, data) => socket.timeout(2000).emitWithAck('do', type, data).catch(() => ({ error: '现在不能，已经收摊' }));
    if (me.enter.ok) await until(() => me.view);
    return me;
  }
  return { join, hall, table: code => hall.tables.get(code) };
}
// 照着自己收到的那份局面，按规则挑一手
function pick(view) {
  const game = new rules[{ mahjong: 'Mahjong', guandan: 'Guandan', bluff: 'Bluff' }[view.kind]]({}), k = view.seat, s = view.state;
  Object.assign(game, view.meta, { me: k, state: s, paid: {} });
  if (view.kind === 'mahjong') {
    if (s.phase === 'offer' && s.offer) return ['yes'];
    if (s.phase === 'claim' && s.can) return s.can.hu ? ['hu'] : s.can.peng ? ['peng'] : s.can.chi.length ? ['chi', 0] : ['pass'];
    if (s.phase === 'discard' && s.turn === k) return game.selfWin(k) ? ['hu'] : ['drop', s.hands[k][game.worst(s.hands[k])]];
    return null;
  }
  if (view.over) return null;
  if (view.kind === 'bluff') {
    if (s.phase === 'ask') return [game.amount(k, s.rank) + s.laid.length > 4 || Math.random() < .2 ? 'doubt' : 'trust'];
    const move = s.phase === 'play' && game.choose(k);
    return s.phase !== 'play' ? null : move ? ['play', move] : ['pass'];
  }
  if (s.tribute) {
    const list = !view.meta.paid && game.choices(k);
    return list ? ['pay', list[0]] : null;
  }
  if (s.turn !== k) return null;
  const move = game.choose(k);
  return move ? ['play', move.cards] : s.trick ? ['pass'] : null;
}
function autoplay(player, errors) {
  const act = async view => {
    if (view.seat < 0 || !view.state) return;
    if (view.over) return void player.do('next');
    const move = pick(view);
    if (!move) return;
    const { error } = await player.do('order', { kind: move[0], data: move[1] });
    if (error) errors.push(error);
  };
  player.onview = act;
  if (player.view) act(player.view);
}
const total = view => view.state.hands.map(hand => hand.length).join();

test('匹配：四个真人凑到一桌自动开局，谁也收不到别人的牌', async t => {
  const { join, table } = await setup(t), players = [];
  for (const id of [1, 2, 3, 4]) players.push(await join(id, { how: 'match', kind: 'guandan' }));
  assert.equal(new Set(players.map(p => p.enter.code)).size, 1);
  assert(await until(() => players.every(p => p.view.state)));
  const real = table(players[0].enter.code).game.state.hands;
  for (const { view } of players) {
    assert.deepEqual(view.state.hands[view.seat], real[view.seat]);
    [0, 1, 2, 3].filter(k => k !== view.seat).forEach(k => assert.notDeepEqual([...view.state.hands[k]].sort(), [...real[k]].sort()));
    assert.deepEqual(view.state.hands.flat().sort(), real.flat().sort());
  }
  const late = await join(5, { how: 'match', kind: 'guandan' });
  assert.notEqual(late.enter.code, players[0].enter.code);
  assert.match((await join(6, { how: 'code', code: players[0].enter.code })).enter.error, /匹配桌/);
});

test('匹配：人不够，在场的都同意才补人机开局', async t => {
  const { join } = await setup(t), a = await join(1, { how: 'match', kind: 'mahjong' }), b = await join(2, { how: 'match', kind: 'mahjong' });
  await a.do('agree', true);
  await wait(60);
  assert.equal(a.view.state, undefined);
  assert.equal(a.view.seats.filter(p => p?.agree).length, 1);
  await b.do('agree', true);
  assert(await until(() => a.view.state && b.view.state));
  assert.equal(a.view.seats.filter(p => p.bot).length, 2);
  const others = a.view.state.hands.filter((_, k) => k !== a.view.seat).flat();
  assert(others.every(code => code === '1w'));
  assert(a.view.state.wall.every(code => code === ''));
});

test('开房：桌主加减人机、朋友换座，只有桌主能开局', async t => {
  const { join } = await setup(t), host = await join(1, { how: 'new', kind: 'guandan' }), friend = await join(2, { how: 'code', code: host.enter.code });
  assert.equal((await join(3, { how: 'code', code: '9999x' })).enter.ok, undefined);
  assert.match((await friend.do('start')).error, /桌主/);
  await friend.do('move', 2);
  await until(() => friend.view.seat === 2);
  await host.do('addBot', 1);
  assert.match((await host.do('addBot', 2)).error, /有人/);
  await host.do('removeBot', 1);
  await host.do('addBot', 3);
  await until(() => host.view.seats[3]?.bot && !host.view.seats[1]);
  await host.do('start');
  assert(await until(() => host.view.state));
  assert.deepEqual(host.view.seats.map(p => !!p.bot), [false, true, false, true]);
  assert.equal(friend.view.seat, 2);
});

for (const kind of ['guandan', 'mahjong', 'bluff']) test('真人加人机能一局接一局打完：' + kind, { timeout: 60000 }, async t => {
  const { join, table } = await setup(t), errors = [], host = await join(1, { how: 'new', kind }), code = host.enter.code;
  const all = [host, await join(2, { how: 'code', code }), await join(3, { how: 'code', code })];
  let rounds = 0;
  await host.do('start');
  await until(() => all.every(p => p.view.state));
  let over = false;
  const { game } = table(code), end = game.changed;
  game.changed = () => {
    const now = kind === 'bluff' ? game.state.phase === 'over' : !!game.state.over;
    if (now && !over) rounds++;
    over = now;
    end();
  };
  all.forEach(p => autoplay(p, errors));
  assert(await until(() => rounds >= 3, 45000), '没打完三局，' + JSON.stringify([game.state.phase, game.state.turn, game.state.tribute, table(code)?.wait?.who]));
  assert.deepEqual(errors.filter(e => !/慢了一步|现在不能/.test(e)), []);
  if (kind === 'mahjong') assert.equal(game.points.reduce((a, b) => a + b, 0), 0);
});

test('不该你走、走法不成立，服务器都不认', async t => {
  const { join, table } = await setup(t), host = await join(1, { how: 'new', kind: 'guandan' });
  await host.do('start');
  await until(() => host.view.state && host.view.state.turn >= 0);
  const { game } = table(host.enter.code);
  clearTimeout(game.timer);
  game.setState({ turn: 1, trick: null });
  const mine = game.state.hands[0], other = game.state.hands[1];
  assert((await host.do('order', { kind: 'play', data: [mine[0]] })).error);
  clearTimeout(game.timer);
  game.setState({ turn: 0, trick: null, tribute: null });
  for (const data of [[], null, 'x', [mine[0], mine[0], mine[0]], [other.find(c => !mine.includes(c))], [mine.find(c => c[0] === '3') || mine[0], 'BJ', 'SJ', '4h']]) {
    assert((await host.do('order', { kind: 'play', data })).error, JSON.stringify(data));
  }
  assert((await host.do('order', { kind: 'constructor' })).error);
  assert((await host.do('__proto__')).error);
  assert.equal(game.state.hands[0].length, 27);
  assert((await host.do('order', { kind: 'play', data: [mine[0]] })).ok);
  assert.equal(game.state.hands[0].length, 26);
});

test('站起来五秒内能坐回，过了就由人机接手，下一局再给真人让位', async t => {
  const { join, table } = await setup(t, { limits: { play: 60000, pay: 60000 } }), host = await join(1, { how: 'new', kind: 'guandan' }), code = host.enter.code;
  await host.do('start');
  await until(() => host.view.state);
  await host.do('stand');
  await until(() => host.view.seat < 0);
  assert.equal(host.view.home, 0);
  assert.equal(host.view.seats[0].name, '空位');
  await host.do('sit');
  await until(() => host.view.seat === 0);
  await host.do('stand');
  assert(await until(() => host.view.home < 0 && host.view.seats[0].bot));
  const mate = await join(2, { how: 'code', code });
  assert.equal(mate.view.seat, -1);
  assert.equal(mate.view.queued, true);
  await mate.do('watch', 1);
  await until(() => mate.view.eye === 1);
  const { game } = table(code);
  assert.deepEqual(mate.view.state.hands[1].length, game.state.hands[1].length);
  assert(await until(() => mate.view.seat >= 0 && !mate.view.over, 20000), '排队没坐上');
  assert.equal(host.view.seat, -1);
  assert.equal(total(mate.view), game.state.hands.map(h => h.length).join());
});

test('超时先代走一手，连着两次改托管；掉线后用原来的浏览器能接回座位', async t => {
  const { join, table } = await setup(t, { limits: { play: 60, pay: 60, discard: 60, claim: 60, offer: 60 } }), host = await join(1, { how: 'new', kind: 'guandan' }), code = host.enter.code;
  await host.do('start');
  await until(() => host.view.state);
  assert(await until(() => host.view.seats[0].away, 15000), '没有托管');
  await host.do('back');
  await until(() => !host.view.seats[0].away);
  host.socket.close();
  await wait(50);
  assert(table(code));
  const again = await join(1, { how: 'code', code });
  assert.equal(again.view.seat, 0);
  assert.equal(again.view.seats[0].online, true);
});

test('大家都走了，桌子自己散', async t => {
  const { join, table } = await setup(t, { goneMs: 60 }), host = await join(1, { how: 'new', kind: 'mahjong' });
  await host.do('leave');
  assert.equal(table(host.enter.code), undefined);
  const next = await join(2, { how: 'new', kind: 'mahjong' });
  await next.do('start');
  next.socket.close();
  assert(await until(() => !table(next.enter.code), 2000));
});

test('看谁的牌就发谁的真牌：观战时、自己先出完看对家时，手里的牌只会变少，不会乱变', { timeout: 40000 }, async t => {
  const { join, table } = await setup(t), host = await join(1, { how: 'new', kind: 'guandan' }), code = host.enter.code;
  await host.do('start');
  await until(() => host.view.state);
  const guest = await join(2, { how: 'code', code }), { game } = table(code), wrong = [];
  let eye = 0, mate = 0, seen = 0;
  const same = (a, b) => [...a].sort().join() === [...b].sort().join();
  // 收到的那份和同一刻服务器上的对比：已经又走了一步的不算
  const check = (view, k, who) => {
    const real = game.state.hands[k], got = view.state.hands[k];
    if (real.length !== got.length || view.meta.deals !== game.deals || game.state.tribute) return;
    seen++;
    if (!same(real, got)) wrong.push(who + k);
  };
  autoplay(host, []);
  const play = host.onview;
  host.onview = view => {
    if (view.state && view.state.out.includes(view.seat) && !view.over && view.state.hands[(view.seat + 2) % 4].length) {
      mate++;
      check(view, (view.seat + 2) % 4, '对家');
    }
    play(view);
  };
  guest.onview = view => {
    if (view.seat < 0 && view.state && !view.over) check(view, view.eye, '观战');
  };
  await guest.do('sit');
  const end = Date.now() + 20000;
  while (Date.now() < end && !(mate > 5 && seen > 60)) {
    await guest.do('watch', eye = (eye + 1) % 4);
    await wait(40);
  }
  assert(seen > 20 && mate > 0, '没看到几回 ' + [seen, mate]);
  assert.deepEqual([...new Set(wrong)], []);
});

test('互动：全桌都收到，人机会回，乱发和刷屏挡掉，旁观的不能发', async t => {
  const { join } = await setup(t), host = await join(1, { how: 'open', kind: 'guandan' });
  const mate = await join(2, { how: 'code', code: host.enter.code }), got = { host: [], mate: [] };
  host.socket.on('chat', m => got.host.push(m));
  mate.socket.on('chat', m => got.mate.push(m));
  assert(await host.do('chat', { type: 'say', what: 'hello' }).then(r => r.error), '没开局不能发');
  await host.do('start');
  await until(() => host.view.state && mate.view.state);
  const bot = host.view.seats.findIndex(p => p.bot);
  assert((await host.do('chat', { type: 'say', what: 'hello' })).ok);
  assert.match((await host.do('chat', { type: 'say', what: 'nice' })).error, /歇一下/);
  assert((await host.do('chat', { type: 'gift', what: 'egg', to: bot })).ok);
  assert(await until(() => got.mate.some(m => m.from === bot && m.what === 'egg' && m.type === 'say')), '人机没回话');
  assert.deepEqual(got.mate[0], { from: host.view.seat, type: 'say', what: 'hello' });
  assert.deepEqual(got.mate[1], { from: host.view.seat, type: 'gift', what: 'egg', to: bot });
  assert.deepEqual(got.host.slice(0, 2), got.mate.slice(0, 2));
  // 不认识的话、反应专用的话、自己送自己、没有的座位、原型上的名字
  for (const bad of [{ type: 'say', what: '炸他' }, { type: 'say', what: 'flower' }, { type: 'gift', what: 'egg', to: mate.view.seat }, { type: 'gift', what: 'egg', to: 9 }, { type: 'say', what: 'constructor' }, { type: 'toString', what: 'x' }, undefined])
    assert((await mate.do('chat', bad)).error, JSON.stringify(bad));
  await mate.do('stand');
  assert.match((await mate.do('chat', { type: 'say', what: 'hello' })).error, /坐下来/);
});

// 唬牌
async function bluffTable(t, config) {
  const { join, table } = await setup(t, config), host = await join(1, { how: 'new', kind: 'bluff' }), code = host.enter.code;
  const all = [host, await join(2, { how: 'code', code }), await join(3, { how: 'code', code }), await join(4, { how: 'code', code })];
  await host.do('start');
  await until(() => all.every(p => p.view.state));
  const { game } = table(code), lead = game.state.turn;
  clearTimeout(game.timer);
  return { all, game, lead, join, code, table: table(code), at: k => all.find(p => p.view.seat === (lead + k) % 4) };
}
const card = /^(\d+|[AJQK])[shcd]$/;

test('唬牌：匹配四个真人开局，只看得见自己的牌，扣下的牌掀开才亮', async t => {
  const { join, table } = await setup(t), players = [];
  for (const id of [1, 2, 3, 4]) players.push(await join(id, { how: 'match', kind: 'bluff' }));
  assert.equal(new Set(players.map(p => p.enter.code)).size, 1);
  assert(await until(() => players.every(p => p.view.state)));
  assert.deepEqual(players.map(p => p.view.face).sort(), [0, 1, 2, 3]);
  const { game } = table(players[0].enter.code), lead = game.state.turn, me = players.find(p => p.view.seat === lead), rest = players.filter(p => p !== me);
  const honest = view => [0, 1, 2, 3].forEach(k => {
    assert.equal(view.state.hands[k].length, game.state.hands[k].length);
    assert(view.state.hands[k].every(c => card.test(c) === (k === view.seat)));
  });
  players.forEach(p => honest(p.view));
  assert(rest.every(p => p.view.state.phase === 'wait'));
  assert((await rest[0].do('order', { kind: 'play', data: { cards: [rest[0].view.state.hands[rest[0].view.seat][0]], rank: 'K' } })).error);
  const mine = me.view.state.hands[lead], cards = [mine[0], mine[12]], rank = '7';
  assert((await me.do('order', { kind: 'play', data: { cards, rank } })).ok);
  await until(() => rest.every(p => p.view.state.phase === 'ask'));
  for (const p of players) {
    assert.equal(p.view.state.laid.length, 2);
    assert(!JSON.stringify([p.view.state.pile, p.view.state.laid, p.view.meta]).match(/"(\d+|[AJQK])[shcd]"/), '扣着的牌漏出去了');
  }
  assert.equal(me.view.state.phase, 'wait');
  assert((await me.do('order', { kind: 'doubt' })).error, '不能掀自己');
  const before = rest[0].view.state.hands[lead];
  assert((await rest[0].do('order', { kind: 'trust' })).ok);
  await until(() => rest[0].view.state.phase === 'wait');
  assert.equal(rest[1].view.state.phase, 'ask');
  assert((await rest[1].do('order', { kind: 'doubt' })).ok);
  assert((await rest[2].do('order', { kind: 'doubt' })).error, '慢一步的不算');
  await until(() => players.every(p => p.view.state.phase === 'open'));
  for (const p of players) assert.deepEqual(p.view.state.laid, cards);
  // 收回去以后又认不出来
  const tags = cards.map(c => rest[0].view.meta.tags[c]);
  await until(() => players.every(p => p.view.state.phase !== 'open'));
  players.forEach(p => honest(p.view));
  const back = rest[0].view.state.hands[lead];
  assert.equal(back.length, 13);
  assert.deepEqual([...back].sort(), [...before, ...tags].sort());
  assert.deepEqual(rest[0].view.meta.tags, {});
  assert.equal(game.state.turn, rest[1].view.seat);
  assert.equal(game.caught[lead], 1);
});

test('唬牌：不合规矩的牌不认；有人先表态，剩下的人接着原来的钟', async t => {
  const { at, game, lead, table } = await bluffTable(t), first = at(0), hand = first.view.state.hands[lead], other = game.state.hands[(lead + 1) % 4][0];
  for (const data of [null, 'x', {}, { cards: [] }, { cards: 'As', rank: 'A' }, { cards: [hand[0], hand[0]], rank: '7' }, { cards: [other], rank: '7' }, { cards: hand.slice(0, 5), rank: '7' }, { cards: [hand[0]], rank: '1' }, { cards: [hand[0]] }])
    assert((await first.do('order', { kind: 'play', data })).error, JSON.stringify(data));
  assert((await first.do('order', { kind: 'pass' })).error, '起头不能不跟');
  assert.equal(game.state.hands[lead].length, 13);
  await first.do('order', { kind: 'play', data: { cards: [hand[0]], rank: 'K' } });
  await until(() => at(1).view.state.phase === 'ask');
  const { deadline } = table.wait;
  await wait(80);
  await at(1).do('order', { kind: 'trust' });
  await until(() => at(1).view.state.phase === 'wait');
  assert(Math.abs(table.wait.deadline - deadline) < 5, '钟又从头走了');
  await at(2).do('order', { kind: 'trust' });
  await at(3).do('order', { kind: 'trust' });
  await until(() => at(1).view.state.phase === 'play');
  // 跟的人报什么都算这一圈的点数
  await at(1).do('order', { kind: 'play', data: { cards: [at(1).view.state.hands[(lead + 1) % 4][0]], rank: 'A' } });
  assert.equal(game.state.rank, 'K');
});

test('唬牌：没表态当信了，不出牌才算没动；走了人由人机接着拿主意', async t => {
  const { at, game, lead, table, all } = await bluffTable(t, { limits: { play: 60000, doubt: 60 } }), hand = at(0).view.state.hands[lead];
  await at(0).do('order', { kind: 'play', data: { cards: [hand[0]], rank: 'K' } });
  assert(await until(() => game.state.phase === 'play' && game.state.turn === (lead + 1) % 4));
  assert(table.seats.every(p => !p.away && !p.misses));
  await at(1).do('leave');
  assert(await until(() => table.seats[(lead + 1) % 4].bot && (game.state.turn !== (lead + 1) % 4 || game.state.phase !== 'play')));
  assert.deepEqual(table.seats.map(p => p.face).sort(), [0, 1, 2, 3], '唬牌只有四个人的配音');
  assert(await until(() => !['wait'].includes(game.state.phase)));
  // 站起来的人看得见自己那家的牌，不能替他拿主意
  const away = at(3);
  await away.do('stand');
  await until(() => away.view.seat < 0);
  assert.equal(away.view.face, 0);
  assert(['wait', 'open'].includes(away.view.state.phase));
  assert(away.view.state.hands[(lead + 3) % 4].every(c => card.test(c)));
  assert((await away.do('order', { kind: 'doubt' })).error);
  assert(all.length);
});

// 人机：只能用坐在那儿看得到的
function botGame(steps) {
  let job;
  const { Bluff } = load(fn => { job = fn; return 0; }), g = new Bluff({});
  g.me = -1;
  g.again();
  while (steps-- > 0 && g.state.phase !== 'over') job();
  return g;
}
test('唬牌人机不偷看：别人的牌和牌堆换几张，他的主意不变', () => {
  const real = Math.random;
  let moves = 0, calls = 0, swapped = 0;
  for (let i = 0; i < 160; i++) {
    const g = botGame(5 + i % 60), s = g.state, laid = s.laid.length && s.phase === 'wait' && s.by === s.turn;
    if (s.phase === 'over' || s.phase === 'open') continue;
    for (const k of [0, 1, 2, 3]) {
      if (laid ? k === s.by : k !== s.turn) continue;
      const ask = () => { Math.random = () => .37; try { return JSON.stringify(laid ? g.doubts(k) : g.choose(k)); } finally { Math.random = real; } };
      const before = ask(), pool = [], hidden = list => list.forEach((c, j) => !(c in g.know[k]) && pool.push([list, j]));
      const hands = s.hands.map(h => [...h]), pile = [...s.pile];
      hands.forEach((h, j) => j !== k && hidden(h));
      hidden(pile);
      pool.map(([list, j]) => list[j]).sort(() => real() - .5).forEach((c, n) => { const [list, j] = pool[n]; swapped += list[j] !== c; list[j] = c; });
      g.state = { ...s, hands, pile, laid: s.laid.length ? pile.slice(-s.laid.length) : [] };
      assert.equal(ask(), before);
      g.state = s;
      laid ? calls++ : moves++;
    }
  }
  assert(moves > 30 && calls > 30 && swapped > 1000, [moves, calls, swapped].join());
});
test('唬牌人机：最后一手必掀，对不上数必掀，记得住自己扣过的牌', () => {
  const g = botGame(0), deal = (...hands) => { g.fresh(); g.state = { ...g.state, hands, pile: [], laid: [], by: -1, rank: '', phase: 'wait', turn: 0, passes: 0 }; };
  deal(['5s'], ['2s', '3s'], ['4s', '6s'], ['7s', '8s']);
  g.lay(0, ['5s'], '5');
  assert([1, 2, 3].every(k => g.doubts(k)));
  // 1 扣过三张 9，后面有人再报两张 9，1 一定知道是假的，2 不一定
  deal(['As', '2s', '3s'], ['9s', '9h', '9c', 'Ks'], ['4s', '6s', '6h'], ['7s', '8s', 'Js']);
  g.lay(1, ['9s', '9h', '9c'], '9');
  g.lay(3, ['7s', '8s'], '9');
  assert.equal(g.guess[1], 1);
  assert(g.guess[2] < 1);
  g.lift(1);
  g.settle();
  // 掀开的牌归了谁，大家都记得
  assert.equal(g.know[2]['7s'], 3);
  assert.equal(g.know[1]['9s'], 3);
  assert(!('9s' in g.know[2]));
  // 老掀的人，唬他要小心
  const calm = g.wary(2, .2);
  g.asked[2] = g.calls[2] = 8;
  assert(g.wary(2, .2) > calm + .3);
});
