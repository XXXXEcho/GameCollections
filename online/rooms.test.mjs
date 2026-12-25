import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { Server } from 'socket.io';
import { io } from 'socket.io-client';
import { connectRooms } from './rooms.mjs';
import { newGame, roll, movePlane, autoMove } from './game.mjs';

test('按骰点跳同色格、飞航线，沿途撞机；只有一个走法时自动执行', () => {
  const game = newGame();
  game.turn = 0;
  game.planes[0][0] = 10;
  game.planes[1][0] = 1;
  game.planes[2][0] = 4;
  roll(game, 4);
  assert.deepEqual(game.last.move.stops, [14, 18, 30]);
  assert.equal(game.planes[0][0], 30);
  assert.equal(game.planes[1][0], -1);
  assert.equal(game.planes[2][0], -1);
  roll(game, 5);
  assert.equal(game.turn, 2);
  assert.equal(game.planes[1][0], -1);
});

test('四架均从机场出发，只能掷 6 起飞，连续第三个 6 结束回合', () => {
  const game = newGame();
  game.turn = 0;
  for (let i = 0; i < 16; i++) roll(game, 5);
  assert.deepEqual(game.planes[0], [-1, -1, -1, -1]);
  roll(game, 6);
  assert.equal(game.planes[0][0], 0);
  roll(game, 6);
  assert.deepEqual(game.options.map(m => m.plane), [0, 1]);
  movePlane(game, 0);
  roll(game, 6);
  assert.equal(game.turn, 1);
  assert.equal(game.planes[0][0], 10);
});

test('越过终点退回多出的步数，四架恰好到家才赢', () => {
  const game = newGame();
  game.turn = 1;
  game.planes[1] = [56, 56, 56, 55];
  roll(game, 4);
  assert.deepEqual(game.last.move.stops, [56, 53]);
  assert.equal(game.winner, null);
  game.turn = 1;
  roll(game, 3);
  assert.equal(game.winner, 1);
});

async function setup(t, config) {
  const server = new Server();
  connectRooms(server, [], config);
  server.listen(0);
  await once(server.httpServer, 'listening');
  const url = 'http://127.0.0.1:' + server.httpServer.address().port;
  const clients = [];
  t.after(async () => {
    clients.forEach(c => c.close());
    await server.close();
  });
  return async function join(id, code = '0012', screen = false) {
    const socket = io(url, { transports: ['websocket'], forceNew: true });
    clients.push(socket);
    const client = { socket };
    socket.on('state', state => { client.state = state; });
    await once(socket, 'connect');
    client.enter = await socket.timeout(2000).emitWithAck('enter', {
      name: '玩家' + id, token: String(id).padStart(32, '0'), code, open: true, screen
    });
    client.action = (type, extra = {}) => socket.timeout(2000).emitWithAck('action', {
      type, revision: client.state.revision, ...extra
    });
    return client;
  };
}

async function start(join) {
  const players = await Promise.all([1, 2, 3, 4].map(id => join(id)));
  players.sort((a, b) => a.enter.seat - b.enter.seat);
  assert.deepEqual(players.map(c => c.enter.seat), [0, 1, 2, 3]);
  assert.ok((await players[0].action('start')).error);
  await Promise.all(players.map(p => p.action('ready', { ready: true })));
  assert.ok((await players[1].action('start')).error);
  assert.ok((await players[0].action('start')).ok);
  return players;
}

test('同号并发入座，越权和重复请求被拒，断线恢复选机，四方结算后再战', { timeout: 15000 }, async t => {
  const join = await setup(t);
  assert.ok((await join(7, '123')).enter.error);
  const players = await start(join);
  const screen = await join(8, '0012', true);
  assert.equal(screen.enter.seat, -1);
  assert.ok((await screen.action('roll')).error);
  assert.ok((await join(5)).enter.error);
  const { turn } = players[0].state.game;
  assert.ok((await players[(turn + 1) % 4].action('roll')).error);
  const current = players[turn];
  const requests = await Promise.all([current.action('roll'), current.action('roll')]);
  assert.equal(requests.filter(r => r.ok).length, 1);
  let state = current.state;
  let rejoined = false;
  for (let i = 0; i < 2500 && state.game.winner === null; i++) {
    const seat = state.game.turn;
    let p = players[seat];
    if (!rejoined && state.game.dice) {
      assert.ok((await p.action('move', { index: 999, revision: state.revision })).error);
      const id = Number(state.seats[seat].name.slice(2));
      p.socket.close();
      players[seat] = p = await join(id);
      assert.equal(p.enter.seat, seat);
      assert.deepEqual(p.state.game, state.game);
      rejoined = true;
    }
    const result = state.game.dice ?
      await p.action('move', { index: 0, revision: state.revision }) :
      await p.action('roll', { revision: state.revision });
    assert.ok(result.ok, result.error);
    state = p.state;
  }
  assert.ok(rejoined);
  assert.notEqual(state.game.winner, null);
  for (const p of [...players, screen]) {
    if (p.state.revision < state.revision) await once(p.socket, 'state');
    assert.deepEqual(p.state.game, state.game);
  }
  for (const p of players) assert.ok((await p.action('again')).ok);
  assert.equal(players[3].state.game.winner, null);
  assert.deepEqual(players[3].state.game.planes[0], [-1, -1, -1, -1]);
});

test('候场离桌后移交桌主，断线保留期满后释放座位', { timeout: 4000 }, async t => {
  const join = await setup(t, { reserveMs: 50 });
  const host = await join(1);
  const next = await join(2);
  const left = once(next.socket, 'state');
  await host.action('leave');
  assert.equal((await left)[0].seats[1].host, true);
  const third = await join(3);
  assert.equal(third.enter.seat, 0);
  const released = new Promise(resolve => next.socket.on('state', state => {
    if (!state.seats[0]) resolve();
  }));
  third.socket.close();
  await released;
});

test('超时按骰点代走', { timeout: 4000 }, async t => {
  const join = await setup(t, { turnMs: 120 });
  const players = await start(join);
  const [state] = await once(players[0].socket, 'state');
  assert.ok(state.game.last);
  assert.equal(!!state.game.last.move, state.game.last.dice === 6);
});

test('每架可飞的棋子只有一个落点，AI 不能把 3 点改为 4 点抢航线', () => {
  const game = newGame();
  game.turn = 0;
  game.planes[0] = [10, 0, -1, -1];
  roll(game, 3);
  assert.deepEqual(game.options.map(m => m.end), [13, 3]);
  autoMove(game);
  assert.equal(game.planes[0][0], 13);
});

test('桌主管理 AI，真人离桌后只向真人移交，清空最后一名真人的 AI', async t => {
  const join = await setup(t);
  const host = await join(1);
  const guest = await join(2);
  assert.ok((await guest.action('fillBots')).error);
  assert.ok((await host.action('addBot', { index: 1 })).error);
  assert.ok((await host.action('removeBot', { index: 1 })).error);
  assert.ok((await host.action('addBot', { index: 3 })).ok);
  assert.equal(host.state.seats[3].bot, true);
  assert.ok((await host.action('removeBot', { index: 3 })).ok);
  assert.equal(host.state.seats[3], null);
  await host.action('fillBots');
  assert.equal(host.state.seats.filter(p => p.bot).length, 2);
  await host.action('leave');
  await guest.action('ready', { ready: true });
  assert.equal(guest.state.seats[1].host, true);
  await guest.action('leave');
  const replacement = await join(3);
  assert.equal(replacement.state.seats.filter(Boolean).length, 1);
  assert.equal(replacement.state.seats[0].host, true);
});

test('一名玩家和三个 AI 完成整局并再战', { timeout: 15000 }, async t => {
  const join = await setup(t, { botMs: 2 });
  const human = await join(1);
  await human.action('ready', { ready: true });
  await human.action('fillBots');
  assert.ok(human.state.seats.every(p => p.online && p.ready));
  assert.ok((await human.action('start')).ok);
  assert.ok((await human.action('removeBot', { index: 2 })).error);
  const played = new Set();
  while (human.state.game.winner === null) {
    const { turn, dice } = human.state.game;
    played.add(turn);
    if (turn !== 0) await once(human.socket, 'state');
    else if (dice) await human.action('move', { index: 0 });
    else await human.action('roll');
  }
  assert.equal(played.size, 4);
  assert.equal(human.state.seats.filter(p => p.ready).length, 3);
  assert.ok((await human.action('again')).ok);
  assert.equal(human.state.game.winner, null);
  assert.equal(human.state.game.last, null);
});

test('没有飞机在外面时，连续三次没掷到 6，第四次必定起飞', () => {
  const game = newGame();
  const seat = game.turn;
  for (let i = 0; i < 3; i++) {
    game.turn = seat;
    roll(game, 1);
  }
  game.turn = seat;
  roll(game);
  assert.equal(game.last.dice, 6);
  assert.ok(game.planes[seat].includes(0));
  assert.equal(game.misses[seat], 0);
});

test('桌主补齐 AI 后可以直接开局', async t => {
  const join = await setup(t);
  const host = await join(1);
  assert.ok((await host.action('start')).error);
  assert.ok((await host.action('fillBots')).ok);
  assert.ok((await host.action('start')).ok);
});

import { maps, flightPath, ringIndex, placer } from './maps.mjs';

for (const map of Object.values(maps)) {
  test(map.name + '地图：路线闭合，格子不重叠，航线都从自己颜色的格子出发', () => {
    const { ring, at } = placer(map);
    const total = map.quarter * 4;
    assert.equal(ring.length, total);
    ring.forEach(([x, y], i) => {
      const [u, v] = ring[(i + 1) % total];
      assert.equal(Math.abs(x - u) + Math.abs(y - v), 1);
    });
    const spots = new Set(ring.map(String));
    assert.equal(spots.size, total);
    for (let seat = 0; seat < 4; seat++) {
      for (let p = map.entry + 1; p <= map.home; p++) spots.add(String(at(seat, p)));
      const [x, y] = at(seat, map.entry), [u, v] = at(seat, map.entry + 1);
      assert.equal(Math.abs(x - u) + Math.abs(y - v), 1);
      for (const point of [at(seat, 0), ...[0, 1, 2, 3].map(n => at(seat, -1, n))]) {
        for (const other of ring) assert.ok(Math.hypot(point[0] - other[0], point[1] - other[1]) > .8);
      }
      for (const end of map.jumps.flat()) assert.equal(ringIndex(map, seat, end) % 4, seat);
    }
    assert.equal(spots.size, total + 4 * (map.lane + 1));
    assert.deepEqual(flightPath(map, map.jumps[0][0] - 5, 5), { stops: map.jumps[0], fly: true });
  });

  test(map.name + '地图能自动打完一局', () => {
    for (let round = 0; round < 20; round++) {
      const game = newGame(map.key);
      let turns = 0;
      while (game.winner === null && turns++ < 5000) autoMove(game);
      assert.notEqual(game.winner, null);
      assert.ok(game.planes[game.winner].every(p => p === map.home));
    }
  });
}

test('只有桌主能换地图，开局按选中的地图走', async t => {
  const join = await setup(t);
  const host = await join(1);
  const guest = await join(2);
  assert.ok((await guest.action('map', { map: 'night' })).error);
  assert.ok((await host.action('map', { map: '__proto__' })).error);
  assert.ok((await host.action('map', { map: 'candy' })).ok);
  await guest.action('ready', { ready: true });
  await host.action('fillBots');
  assert.ok((await host.action('start')).ok);
  assert.equal(host.state.game.map, 'candy');
  assert.ok((await host.action('map', { map: 'night' })).error);
});

test('表情只有入座的人能发，每人每秒最多一个', { timeout: 4000 }, async t => {
  const join = await setup(t);
  const player = await join(1), watcher = await join(2, '0012', true);
  const seen = [];
  watcher.socket.on('react', message => seen.push(message));
  watcher.socket.emit('react', 1);
  for (const face of [9, 'x', 3, 2]) player.socket.emit('react', face);
  // 同一连接按顺序处理，下面这次应答回来时前面的都处理完了。
  await player.action('ready', { ready: true });
  await watcher.socket.timeout(2000).emitWithAck('action', {});
  assert.deepEqual(seen, [{ seat: player.enter.seat, face: 3 }]);
});
