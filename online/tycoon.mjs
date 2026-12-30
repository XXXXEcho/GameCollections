// 大富翁开房。每台手机跑同一份规则，服务器只做三件事：发随机种子、收每个人的主意、自己也跑一份当裁判。
// 规则直接从做好的页面里取，网页和服务器永远是同一份。
import { createHash, randomInt } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';

const pageFile = new URL('../design/canvas/project/TycoonPortrait.dc.html', import.meta.url);
const scriptOf = html => /data-dc-script[^>]*>([\s\S]*?)<\/script>/.exec(html)[1];
// 横竖两页只差一个“默认朝哪边”，规则一样，版本号也一样
export const versionOf = html => createHash('sha1').update(scriptOf(html).replace(/'(land|port)'/g, "''")).digest('hex').slice(0, 12);

let cache = null;
export function rules() {
  const { mtimeMs } = statSync(pageFile);
  if (cache?.mtimeMs === mtimeMs) return cache;
  const html = readFileSync(pageFile, 'utf8');
  class DCLogic {
    constructor(props) { this.props = props; this.state = {}; }
    setState(next) { Object.assign(this.state, typeof next === 'function' ? next(this.state) : next); }
  }
  const Component = new Function('DCLogic', 'location', scriptOf(html) + '\nreturn Component;')(DCLogic, { search: '' });
  return (cache = { mtimeMs, version: versionOf(html), Component });
}

// 没有画面、没有声音的一局，时间不用真的等。E.now 记着正常速度该演到第几秒
export function headless(Component, wire, beginAudit) {
  const game = new Component({}), nothing = () => {}, still = async () => {};
  const E = {
    now: 0, t: 0, rate: 1, night: 0, W: 390, H: 700, S: 40, base: 40, dead: false, cam: { x: 0, y: 0, s: 40 }, aim: { x: 0, y: 0, s: 40 }, fix: { bx: 0, by: 0 },
    P: () => [0, 0], still: () => false, wait: async ms => { E.now += ms / 1000; }, tween: async (ms, step) => { E.now += ms / 1000; step(1); }, coins: () => E.wait(900)
  };
  for (const name of ['burst', 'look', 'cut', 'wash', 'follow', 'view', 'settle', 'start', 'stop']) E[name] = nothing;
  for (const name of ['sync', 'speak', 'cue', 'fx', 'near', 'frame4', 'warm']) game[name] = nothing;
  Object.assign(game, {
    beginAudit, E, me: -1, auto: true, turnNo: 0, inked: still, scenery: () => [], face: () => ({}), face4: () => '', gem: () => '', star: () => '', hands: () => [], picture: () => '',
    figures: () => new Proxy({}, { get: () => ({ ms: 1, gait: 1 }) }), say: (t, ms) => E.wait(game.brief(t, ms)), reveal: (id, o, ms) => E.wait(game.linger(id, o, ms) + 120)
  });
  game.tables();
  if (wire) game.join(wire);
  return game;
}

const clash = { pao: 'lin', lin: 'pao' };
const short = name => [...name].length > 5 ? [...name].slice(0, 4).join('') + '…' : name;

export function connectTycoon(io, addresses, {
  audit,
  taken = () => false, awayMs = 900, lateMs = 6000, lostMs = 6000, goneMs = 600000, seatMs = 30000,
  limits = { turn: 20000, pick: 15000, shop: 25000, quick: 9000, bid: 7000, race: 26000, scoop: 20000, toy: 36000 }
} = {}) {
  const rooms = new Map(), sample = new (rules().Component)({}), roster = sample.roster(), maps = Object.keys(sample.maps()), casts = Object.keys(roster);
  const human = seat => !!seat && !seat.bot, people = room => room.seats.filter(human);
  const online = room => people(room).filter(p => p.socket);

  // ---- 选人 ----
  // 先选先得，阿炮和小林颜色太近不同桌。电脑会给真人让
  const free = (room, id, me, all) => !room.seats.some(p => p && p !== me && (all || !p.bot) && (p.cast === id || p.cast === clash[id]));
  function dress(room, seat, want) {
    const open = casts.filter(id => free(room, id, seat, seat.bot));
    seat.cast = open.includes(want) ? want : open[seat.bot ? randomInt(open.length) : 0];
    if (seat.bot) seat.name = roster[seat.cast].name;
    else for (const bot of room.seats.filter(p => p?.bot && (p.cast === seat.cast || p.cast === clash[seat.cast]))) dress(room, bot);
  }
  function addBot(room, k) {
    room.seats[k] = { bot: true };
    dress(room, room.seats[k]);
  }
  function rename(room, name) {
    let out = name, n = 2;
    while (people(room).some(p => p.name === out)) out = name + n++;
    return out;
  }

  // ---- 发给大家 ----
  function view(room, me) {
    return {
      code: room.code, phase: room.phase, map: room.map, days: room.days, host: room.host === me, game: room.game?.id || 0,
      seats: room.seats.map(p => p && { name: p.name, cast: p.cast, bot: !!p.bot, host: p === room.host, you: p === me, online: !!p.bot || !!p.socket, away: !!p.away, back: !!p.bot || p.back })
    };
  }
  const tell = (room, ...message) => { for (const p of online(room)) p.socket.emit(...message); };
  const show = room => { for (const p of online(room)) p.socket.emit('view', view(room, p)); };
  function deal(room, p) {
    const { id, seats, map, days, seed, log, version, ask } = room.game;
    p.socket.emit('game', { id, me: room.seats.indexOf(p), seats, map, days, seed, log, version });
    if (ask?.start) p.socket.emit('clock', face(ask));
  }

  // ---- 一局 ----
  // 两到四个人都能开。一个人开、或者桌主要求补满，空位才坐电脑；其余空位收起来，回房间时再摆出来
  function begin(room, fill) {
    if (fill === 'fill' || room.seats.filter(Boolean).length < 2) room.seats.forEach((p, k) => { if (!p) addBot(room, k); });
    room.seats = room.seats.filter(Boolean);
    const { version, Component } = rules(), seed = randomInt(2 ** 32), log = [], sums = new Map();
    const seats = room.seats.map(p => ({ name: p.bot ? p.name : short(p.name), cast: p.cast, human: !p.bot }));
    const game = room.game = { id: randomInt(2 ** 40), version, seats, map: room.map, days: room.days, seed, log, sums, ask: null, seen: 0 };
    room.phase = 'play';
    for (const p of people(room)) Object.assign(p, { away: false, misses: 0, back: false });
    const judge = game.judge = headless(Component, { me: -1, seats, map: room.map, days: room.days, seed, log, n: 0, need: (n, ask) => question(room, game, n, ask), sum: (turn, hash) => sums.set(turn, hash), live() {}, give() {}, again() {} }, audit && (() => audit({game: game.id, room: room.code, map: game.map})));
    judge.close = async () => {
      judge.E.dead = true;
      if (room.game === game) room.phase = 'over';
      show(room);
      return new Promise(() => {});
    };
    show(room);
    for (const p of online(room)) deal(room, p);
    judge.run().catch(error => {
      console.error('大富翁这局出错', error);
      if (room.game !== game || room.closed) return;
      clearTimeout(game.timer);
      lobby(room);
      tell(room, 'oops', '这局出了点问题，回房间重新开吧');
    });
  }
  function lobby(room) {
    clearTimeout(room.game?.timer);
    room.game = null;
    room.phase = 'wait';
    while (room.seats.length < 4) room.seats.push(null);
    room.seats.forEach((p, k) => { if (human(p) && !p.socket) vacate(room, k); });
  }

  // ---- 问一个主意 ----
  // 等该拿主意的人都演到这里才开始计时；不在的人由电脑替他拿
  function question(room, game, n, { seats, kind, ok }) {
    const est = (game.judge.E.now - game.seen) * 1000, last = game.last;
    game.seen = game.judge.E.now;
    // 买一手股份、买一样东西不重新计时，不然可以一直拖着
    const more = last && last.kind === kind && (kind === 'turn' && last.v?.[0]?.[0] === 'deal' || kind === 'shop' && last.v?.[0] >= 0) && last.seats[0] === seats[0];
    return new Promise(done => {
      game.ask = { n, seats, kind, ok, done, got: Array(seats.length).fill(undefined), at: new Set(), since: Date.now(), late: est + lateMs, start: 0, end: more ? last.end : 0 };
      queueMicrotask(() => tick(room));
    });
  }
  const open = ask => ask.seats.filter((_, k) => ask.got[k] === undefined);
  const face = ask => ({ n: ask.n, who: open(ask), kind: ask.kind, left: Math.max(0, ask.end - Date.now()) });
  function tick(room) {
    const { game } = room, ask = game?.ask;
    if (!ask || room.closed) return;
    clearTimeout(game.timer);
    // 一个人都不在线，先停在这里等
    if (!online(room).length) return;
    const now = Date.now(), left = open(ask), here = left.filter(k => room.seats[k].socket && !room.seats[k].away), again = ms => { game.timer = setTimeout(() => tick(room), Math.max(10, ms)); game.timer.unref?.(); };
    if (!ask.start) {
      const ready = here.length ? here.every(k => ask.at.has(k)) : ask.at.size > 0;
      if (!ready && now < ask.since + ask.late) return again(ask.since + ask.late - now);
      ask.start = now;
      ask.end = Math.max(ask.end, ask.end ? now + 5000 : now + limits[ask.kind]);
      if (left.length) tell(room, 'clock', face(ask));
    }
    const due = k => here.includes(k) ? ask.end : Math.max(ask.start + awayMs, room.seats[k].away || !room.seats[k].lost ? 0 : room.seats[k].lost + lostMs);
    for (const k of left) {
      if (now < due(k)) continue;
      const p = room.seats[k];
      // 第一次没动只替他掷骰；连着两次没动，或者人掉线了，就一直替他打，直到他回来点一下
      if (!p.away && (!p.socket || ++p.misses > 1)) { p.away = true; show(room); }
      ask.got[ask.seats.indexOf(k)] = p.away || ask.kind !== 'turn' ? 'bot' : ['roll'];
    }
    if (!settle(room)) again(Math.min(...open(ask).map(due)) - now);
  }
  function settle(room) {
    const { game } = room, ask = game.ask;
    if (open(ask).length) return false;
    const entry = { v: ask.got, seed: randomInt(2 ** 32) };
    clearTimeout(game.timer);
    game.ask = null;
    game.last = { kind: ask.kind, seats: ask.seats, v: ask.got, end: ask.end };
    game.log.push(entry);
    tell(room, 'step', ask.n, entry);
    ask.done(entry);
    return true;
  }

  // ---- 进出 ----
  function close(room) {
    room.closed = true;
    clearTimeout(room.gone);
    clearTimeout(room.game?.timer);
    room.seats.forEach(p => clearTimeout(p?.release));
    rooms.delete(room.code);
  }
  function vacate(room, k) {
    const p = room.seats[k];
    clearTimeout(p.release);
    room.seats[k] = null;
    p.room = null;
    if (room.host === p) room.host = online(room)[0] || people(room)[0] || null;
  }
  function enter(socket, { how, code, token, name, cast, seat: want }) {
    name = typeof name === 'string' ? name.trim() : '';
    if (typeof token !== 'string' || !/^[a-f0-9]{32}$/.test(token)) throw new Error('请刷新页面再试');
    if (!name || [...name].length > 12) throw new Error('昵称要 1 到 12 个字');
    let room;
    if (how === 'new') {
      if (rooms.size > 500) throw new Error('房间满了，请稍后再试');
      do { code = String(randomInt(10000)).padStart(4, '0'); } while (rooms.has(code) || taken(code));
      room = { code, seats: [null, null, null, null], host: null, map: maps[0], days: 1, phase: 'wait', game: null };
      rooms.set(code, room);
    } else room = typeof code === 'string' && rooms.get(code);
    if (!room) throw new Error('这个房间已经散了，或者房号不对');
    let p = people(room).find(q => q.token === token || q.olds?.includes(token));
    // 换了浏览器、清过缓存，记号就对不上了：昵称和掉线的那位一样就直接接回去，不一样就让他自己认。在线上的位子谁也不能顶
    if (!p && room.phase !== 'wait') {
      p = people(room).find(q => !q.socket && (Number.isInteger(want) ? room.seats[want] === q : q.name === name));
      if (!p) throw Object.assign(new Error('这局已经开打了'), { seats: room.seats.flatMap((q, k) => human(q) ? [{ k, name: q.name, cast: q.cast, online: !!q.socket }] : []) });
      p.olds = [...(p.olds || []), p.token].filter(Boolean).slice(-4);
      p.token = token;
    }
    if (!p) {
      let k = room.seats.indexOf(null);
      if (k < 0) k = room.seats.findIndex(q => q.bot);
      if (k < 0) throw new Error('这个房间坐满了');
      p = { token, name: rename(room, name), misses: 0, room, back: true };
      room.seats[k] = p;
      dress(room, p, cast);
      room.host ||= p;
    }
    clearTimeout(p.release);
    clearTimeout(room.gone);
    const old = p.socket;
    Object.assign(p, { socket, lost: 0, room });
    if (room.phase === 'wait') p.back = true;
    if (old && old !== socket) old.disconnect(true);
    return p;
  }
  function drop(p) {
    const { room } = p;
    if (!room || room.closed) return;
    p.socket = null;
    p.lost = Date.now();
    if (room.phase === 'wait') {
      p.release = setTimeout(() => { if (!p.socket && room.phase === 'wait') { vacate(room, room.seats.indexOf(p)); show(room); } }, seatMs);
      p.release.unref?.();
    }
    if (!online(room).length) {
      room.gone = setTimeout(() => close(room), goneMs);
      room.gone.unref?.();
    }
    show(room);
    tick(room);
  }

  const waiting = room => { if (room.phase !== 'wait') throw new Error('已经开打了'); };
  const boss = (room, p) => { waiting(room); if (room.host !== p) throw new Error('由房主来定'); };
  const seat = k => { if (!Number.isInteger(k) || k < 0 || k > 3) throw new Error('没有这个位子'); return k; };
  const actions = {
    days(room, p, n) { boss(room, p); if (![1, 2, 3].includes(n)) throw new Error('只能选一到三天'); room.days = n; },
    map(room, p, id) { boss(room, p); if (!maps.includes(id)) throw new Error('没有这张地图'); room.map = id; },
    cast(room, p, id) {
      waiting(room);
      if (!casts.includes(id)) throw new Error('没有这个人');
      if (!free(room, id, p)) throw new Error(room.seats.some(q => q !== p && human(q) && q.cast === id) ? roster[id].name + '被选走了' : roster[id].name + '和' + roster[clash[id]].name + '颜色太像，不能同桌');
      dress(room, p, id);
    },
    addBot(room, p, k) { boss(room, p); if (room.seats[seat(k)]) throw new Error('这个位子有人了'); addBot(room, k); },
    removeBot(room, p, k) { boss(room, p); if (!room.seats[seat(k)]?.bot) throw new Error('这里不是电脑'); room.seats[k] = null; },
    start(room, p, fill) { boss(room, p); begin(room, fill); },
    back(room, p) { p.away = false; p.misses = 0; tick(room); },
    // 看完成绩回房间：第一个回来的人把房间翻回等人的样子
    again(room, p) { if (room.phase === 'play') return; if (room.phase === 'over') lobby(room); p.back = true; },
    leave(room, p) {
      const k = room.seats.indexOf(p), { socket } = p;
      p.socket = null;
      if (room.phase === 'wait') vacate(room, k);
      else Object.assign(p, { away: true, token: '', olds: [], room: null });
      if (room.host === p) room.host = online(room)[0] || null;
      if (!people(room).some(q => q.token)) close(room);
      else if (!online(room).length) { clearTimeout(room.gone); room.gone = setTimeout(() => close(room), goneMs); room.gone.unref?.(); }
      tick(room);
      setImmediate(() => socket?.disconnect(true));
    }
  };

  io.of('/tycoon').on('connection', socket => {
    let p = null;
    const mine = () => p?.room && !p.room.closed && p.socket === socket ? p.room : null;
    const reply = (done, work) => {
      if (typeof done !== 'function') return;
      try { done({ ok: true, ...work() }); } catch (error) { done({ error: error.message, seats: error.seats }); }
    };
    socket.on('enter', (data, done) => reply(done, () => {
      if (mine() || !data) throw new Error('已经在房间里了');
      p = enter(socket, data);
      const { room } = p;
      show(room);
      if (room.game) { deal(room, p); tick(room); }
      return { code: room.code, addresses };
    }));
    socket.on('do', (type, data, done) => reply(done, () => {
      const room = mine();
      if (!room) throw new Error('你已经不在这个房间了');
      if (!Object.hasOwn(actions, type)) throw new Error('没有这个操作');
      actions[type](room, p, data);
      if (!room.closed) show(room);
    }));
    // 打的时候用的几条短消息，不用回话
    socket.on('at', n => {
      const room = mine(), ask = room?.game?.ask;
      if (!ask || ask.n !== n) return;
      ask.at.add(room.seats.indexOf(p));
      tick(room);
    });
    socket.on('give', (n, v) => {
      const room = mine(), ask = room?.game?.ask, k = ask ? ask.seats.indexOf(room.seats.indexOf(p)) : -1;
      if (!ask || ask.n !== n || k < 0 || ask.got[k] !== undefined) return;
      let fine = false;
      try { fine = v !== 'bot' && v !== null && v !== undefined && ask.ok(k, v); } catch { fine = false; }
      // 局面对不上才会点出不合规的，让他重新接一次
      if (!fine) return socket.emit('redo');
      ask.got[k] = v;
      const was = p.away;
      p.misses = 0;
      p.away = false;
      if (was) show(room);
      if (!settle(room)) { if (ask.start) tell(room, 'clock', face(ask)); tick(room); }
    });
    socket.on('sum', (turn, hash) => {
      const room = mine(), right = room?.game?.sums.get(turn);
      if (right === undefined || right === hash) return;
      console.warn('大富翁对账不一致', room.code, '第', turn, '回合');
      socket.emit('redo');
    });
    socket.on('live', v => {
      const room = mine();
      if (!room || room.phase !== 'play' || !Number.isInteger(v) || v < 0 || v > 100) return;
      const k = room.seats.indexOf(p);
      for (const q of online(room)) if (q !== p) q.socket.volatile.emit('live', k, v);
    });
    socket.on('disconnect', () => { if (mine()) drop(p); });
  });
  return { has: code => rooms.has(code), rooms };
}
