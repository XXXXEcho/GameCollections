import { randomInt } from 'node:crypto';
import { newGame, movePlane, roll, autoMove } from './game.mjs';
import { maps, defaultMap } from './maps.mjs';

const isPlaying = room => room.game && room.game.winner === null;
// 桌主点开局就算准备好了，不用先点一次准备。
const canStart = room => room.seats.every(p => p?.bot || (p?.socket && (p.ready || p === room.host)));
const allReady = room => room.seats.every(p => p?.bot || (p?.socket && p.ready));
const botNames = ['小蓝 AI', '小绿 AI', '小红 AI', '小黄 AI'];

function botDelay(game, base) {
  const move = game.last?.move;
  // 没起飞、没得走的一手没什么可看，快点轮下一家。
  if (!move) return Math.round(base * (game.last ? .75 : 1));
  // 让上一架飞机飞完航线、撞机或到家的动画。
  const extra = (move.fly ? 0.7 : 0) + move.hits.length * 0.8 + (move.end === maps[game.map].home ? 0.5 : 0);
  return Math.round(base * (1 + extra));
}

function changeBots(room, type, index) {
  const fill = type === 'fillBots';
  if (!fill && (!Number.isInteger(index) || index < 0 || index >= room.seats.length)) {
    throw new Error('座位无效');
  }
  if (type === 'removeBot') {
    if (!room.seats[index]?.bot) throw new Error('只能移除 AI');
    room.seats[index] = null;
    return;
  }
  if (!fill && room.seats[index]) throw new Error('这个座位已经有人了');
  room.seats.forEach((occupant, i) => {
    if (occupant || (!fill && i !== index)) return;
    let name = botNames[i];
    while (room.seats.some(p => p?.name === name)) name += '号';
    room.seats[i] = { name, bot: true, ready: true };
  });
}

export function connectRooms(io, addresses, { turnMs = 30000, reserveMs = 60000, botMs = 1800, taken = () => false } = {}) {
  const rooms = new Map();

  function broadcast(room) {
    const seats = room.seats.map(p => p && ({
      name: p.name, bot: !!p.bot, online: !!(p.bot || p.socket), ready: p.ready, host: p === room.host
    }));
    io.to(room.code).emit('state', {
      code: room.code, seats, map: room.map, game: room.game, revision: room.revision,
      remaining: Math.max(0, room.deadline - Date.now())
    });
  }

  function cleanup(room) {
    clearTimeout(room.expiry);
    if (!io.sockets.adapter.rooms.has(room.code)) {
      room.expiry = setTimeout(() => {
        rooms.delete(room.code);
        clearTimeout(room.timer);
        room.seats.forEach(p => clearTimeout(p?.release));
      }, 30 * 60 * 1000).unref();
    }
  }

  function advance(room) {
    clearTimeout(room.timer);
    room.revision++;
    room.deadline = 0;
    if (isPlaying(room)) {
      const player = room.seats[room.game.turn];
      const duration = player.bot ? botDelay(room.game, botMs) : player.away ? 2000 : turnMs;
      room.deadline = Date.now() + duration;
      room.timer = setTimeout(() => {
        if (!player.socket && !player.bot) player.away = true;
        autoMove(room.game);
        advance(room);
      }, duration).unref();
    } else {
      room.seats.forEach(p => {
        if (!p || p.bot) return;
        p.ready = false;
        if (!p.socket) reserve(room, p);
      });
    }
    broadcast(room);
  }

  function remove(room, player) {
    clearTimeout(player.release);
    if (room.game) {
      room.game = null;
      room.revision++;
    }
    room.seats[room.seats.indexOf(player)] = null;
    if (player === room.host) {
      room.host = room.seats.find(p => p?.socket) || room.seats.find(p => p && !p.bot);
      if (!room.host) room.seats.fill(null);
    }
    broadcast(room);
  }

  function reserve(room, player) {
    clearTimeout(player.release);
    player.release = setTimeout(() => {
      if (!player.socket && !isPlaying(room)) remove(room, player);
    }, reserveMs).unref();
  }

  function create(code) {
    if (rooms.size >= 9000) throw new Error('房间已满，请稍后再试');
    if (!code) {
      do { code = String(randomInt(10000)).padStart(4, '0'); } while (rooms.has(code) || taken(code));
    }
    const room = { code, seats: Array(4).fill(null), map: defaultMap, game: null, revision: 0, deadline: 0 };
    rooms.set(code, room);
    return room;
  }

  io.on('connection', socket => {
    let room, player;
    socket.on('enter', (data, reply) => {
      if (typeof reply !== 'function') return;
      try {
        if (room || !data || typeof data.code !== 'string') throw new Error('进桌请求无效');
        const name = typeof data.name === 'string' ? data.name.trim() : '';
        if (!data.screen && (!name || name.length > 12 || typeof data.token !== 'string' ||
            !/^[a-f0-9]{32}$/.test(data.token))) throw new Error('请重新填写昵称');
        if (data.code && !/^[0-9]{4}$/.test(data.code)) throw new Error('房号必须是四位数字');
        // 在同一事件内查找并建桌，多人同时提交同一房号只会创建一桌。
        let target = rooms.get(data.code);
        if (!target && (!data.code || data.open === true)) target = create(data.code);
        if (!target) throw new Error('这桌已关闭，请回大厅重新输入房号');
        if (!data.screen) {
          player = target.seats.find(p => p?.token === data.token);
          if (!player) {
            if (target.game) throw new Error('这桌已开局，请等下一局');
            const seat = target.seats.indexOf(null);
            if (seat < 0) throw new Error('四个座位都有人了');
            if (target.seats.some(p => p?.name === name)) {
              return reply({ error: '这桌已经有同名玩家，请换个昵称', rename: true });
            }
            player = { name, token: data.token, ready: false };
            target.seats[seat] = player;
            target.host ||= player;
          }
          clearTimeout(player.release);
          const old = player.socket;
          player.socket = socket;
          player.away = false;
          if (old) old.disconnect(true);
        }
        room = target;
        socket.join(room.code);
        clearTimeout(room.expiry);
        reply({ code: room.code, seat: room.seats.indexOf(player), addresses });
        broadcast(room);
      } catch (e) { reply({ error: e.message }); }
    });

    socket.on('action', (data, reply) => {
      if (typeof reply !== 'function') return;
      try {
        if (!room || !player || player.socket !== socket || !data) throw new Error('请先入座');
        const seat = room.seats.indexOf(player);
        const { type, revision, index } = data;
        if (type === 'leave' && !isPlaying(room)) {
          socket.leave(room.code);
          remove(room, player);
          cleanup(room);
          room = player = null;
        } else if (revision !== room.revision) {
          throw new Error('桌面已更新，请按当前提示操作');
        } else if (type === 'map' && !isPlaying(room)) {
          if (player !== room.host) throw new Error('只有桌主能换地图');
          if (!Object.hasOwn(maps, data.map)) throw new Error('没有这张地图');
          room.map = data.map;
          broadcast(room);
        } else if (!room.game) {
          if (type === 'ready') {
            player.ready = data.ready === true;
            broadcast(room);
          } else if (['addBot', 'removeBot', 'fillBots'].includes(type)) {
            if (player !== room.host) throw new Error('只有桌主能调整 AI 座位');
            changeBots(room, type, index);
            broadcast(room);
          } else if (type === 'start' && player === room.host && canStart(room)) {
            room.game = newGame(room.map);
            advance(room);
          } else throw new Error('请等四人准备好，由桌主开局');
        } else if (!isPlaying(room)) {
          if (type !== 'again') throw new Error('本局已结束');
          player.ready = true;
          if (allReady(room)) {
            room.game = newGame(room.map);
            advance(room);
          } else broadcast(room);
        } else {
          const game = room.game;
          if (game.turn !== seat) throw new Error('还没轮到你');
          if (type === 'roll' && !game.dice) roll(game);
          else if (type === 'move' && game.dice) movePlane(game, index);
          else throw new Error('当前不能这样走');
          advance(room);
        }
        reply({ ok: true });
      } catch (e) { reply({ error: e.message }); }
    });

    // 表情：入座的人才能发，每人每秒最多一个。
    let quiet = 0;
    socket.on('react', face => {
      if (!player || player.socket !== socket || !Number.isInteger(face) || face < 0 || face > 5 || Date.now() < quiet) return;
      quiet = Date.now() + 1000;
      io.to(room.code).emit('react', { seat: room.seats.indexOf(player), face });
    });

    socket.on('disconnect', () => {
      if (!room) return;
      if (player?.socket === socket) {
        player.socket = null;
        if (!isPlaying(room)) {
          player.ready = false;
          reserve(room, player);
        }
        broadcast(room);
      }
      cleanup(room);
    });
  });
  return { has: code => rooms.has(code) };
}
