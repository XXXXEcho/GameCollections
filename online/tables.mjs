// 麻将、掼蛋、唬牌的联机牌桌。牌局在服务器上跑，每个人只收到自己看得见的那份。
// 进桌三种：匹配（凑够四个真人就开，等不及全桌同意就补人机）、开一桌、输房号。
// 桌上四个座位，坐着真人或人机；其余的人在观战席。人机随时给真人让位，但只在一局开始时换。
import { randomInt } from 'node:crypto';
import { load } from './rules.mjs';
import { answer, pause, valid } from './banter.js';

const names = { mahjong: 'Mahjong', guandan: 'Guandan', bluff: 'Bluff' };
const people = ['阿熊', '小林', '大伟', '老陈', '小橘'];
// 小橘没录唬牌的报牌，唬牌只用前四张脸
const castOf = kind => kind === 'bluff' ? [1, 2, 3, 0] : [1, 2, 3, 4, 0];

export function connectTables(io, addresses, {
  taken = () => false, timer = setTimeout, graceMs = 5000, nextMs = 25000, goneMs = 60000, fullMs = 2500, awayMs = 1200,
  limits = { discard: 25000, claim: 12000, offer: 15000, play: 25000, pay: 25000, doubt: 10000 }
} = {}) {
  const rules = load(timer), tables = new Map();
  const isHuman = p => !!p && !p.bot && !p.hold;
  const seated = table => table.seats.filter(isHuman);
  const everyone = table => [...seated(table), ...table.watchers];

  // ---- 座位 ----
  function freeFace(table) {
    const used = table.seats.map(p => p?.face);
    return castOf(table.kind).sort().find(face => !used.includes(face)) ?? 0;
  }
  // k 是他要坐的位子。五张脸不够分时，接着用这个位子原来的脸
  function newBot(table, k) {
    const cast = castOf(table.kind), used = table.seats.map(p => p?.face), old = table.seats[k]?.face;
    const face = cast.find(face => !used.includes(face)) ?? (cast.includes(old) ? old : 0);
    return { bot: true, face, name: people[face] };
  }
  const roundOver = ({ game, kind }) => !!game && (kind === 'bluff' ? game.state.phase === 'over' : !!game.state.over);
  // 换人时麻将的分数跟人走：走的人记下，来的人接着自己的
  function place(table, k, player) {
    const old = table.seats[k], { game } = table;
    table.seats[k] = null;
    if (!player.bot && !player.hold && table.seats.some(p => p?.face === player.face)) player.face = freeFace(table);
    table.seats[k] = player;
    if (!player.bot && !player.hold) {
      player.seat = player.eye = k;
      player.home = -1;
      player.queued = player.next = false;
      table.watchers.delete(player);
    }
    if (!game) return;
    const owner = p => p?.hold ? p.by : p;
    if (game.points && owner(old) !== owner(player)) {
      if (old) table.purse.set(owner(old), game.points[k]);
      game.points = game.points.map((n, i) => i === k ? table.purse.get(owner(player)) || 0 : n);
    }
    introduce(table);
  }
  function introduce({ game, seats }) {
    game.NAME = seats.map(p => p.name);
    game.faces = seats.map(p => p.face);
  }
  function rename(table, name) {
    let out = name, n = 2;
    while (everyone(table).some(p => p.name === out)) out = name + n++;
    return out;
  }

  // ---- 发给每个人看得见的那份 ----
  function facts(table, { eye, seat }) {
    // 掼蛋里自己先出完了，可以看对家的牌
    const { game, kind } = table, s = game.state, mate = kind === 'guandan' && seat >= 0 && s.out.includes(seat) ? (seat + 2) % 4 : -1, show = k => k === eye || k === mate;
    if (kind === 'mahjong') {
      const { offer, passed, sel, ...rest } = s, asked = (s.phase === 'discard' ? s.turn : s.asked) === eye;
      return {
        meta: { GOLD: game.GOLD, dealer: game.dealer, streak: game.streak, points: game.points },
        state: {
          // 正问着谁要不要，只有他自己知道
          ...rest, ...(asked || !['claim', 'offer'].includes(s.phase) ? {} : { phase: 'wait', asked: -1 }), chi: false, offer: asked && offer ? { ask: offer.ask, yes: offer.yes } : null, can: asked ? s.can : null,
          wall: Array(s.wall.length).fill(''), hands: s.hands.map((hand, k) => show(k) ? hand : Array(hand.length).fill('1w')),
          sets: s.sets.map((sets, k) => show(k) || s.over ? sets : sets.map(set => set.kind === 'hidden' ? { ...set, tiles: Array(4).fill('1w') } : set))
        }
      };
    }
    if (kind === 'bluff') {
      // 别人的牌、扣着的牌都只给暗号，掀开的那几张才亮。暗号按字母排，看不出是从手里哪儿抽的
      const { sel, claim, ...rest } = s, open = s.phase === 'open', hide = code => game.tags[code], n = s.laid.length;
      return {
        meta: { caught: game.caught, right: game.right, seen: game.seen, tags: open ? Object.fromEntries(s.laid.map(code => [code, hide(code)])) : {} },
        state: {
          ...rest, phase: s.phase === 'ask' && !(seat >= 0 && s.doubt.includes(seat)) || s.phase === 'play' && s.turn !== seat ? 'wait' : s.phase,
          hands: s.hands.map((hand, k) => show(k) ? game.sort(hand) : hand.map(hide).sort()),
          pile: open ? [...s.pile.slice(0, -n).map(hide), ...s.laid] : s.pile.map(hide), laid: open ? s.laid : s.laid.map(hide)
        }
      };
    }
    // 别人手里合起来有哪些牌，记牌的人本来就算得出；谁拿着哪张不能说，所以打乱了再分
    const pool = s.hands.flatMap((hand, k) => show(k) ? [] : hand);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const { sel, fresh, ...rest } = s;
    return {
      meta: { lv: game.lv, levels: game.levels, lead: game.lead, deals: game.deals, before: game.before, leader: game.leader, paid: !!game.paid?.[eye] },
      state: { ...rest, hands: s.hands.map((hand, k) => show(k) ? hand : pool.splice(0, hand.length)) }
    };
  }
  function view(table, player) {
    const seats = table.seats.map(p => p && {
      name: p.hold ? '空位' : p.name, face: p.hold ? -1 : p.face, bot: !!p.bot, online: !isHuman(p) || !!p.socket, away: !!p.away,
      host: p === table.host, agree: !!p.agree, next: !!p.next, you: p === player
    });
    const out = {
      code: table.code, kind: table.kind, open: table.open, host: player === table.host, seats, seat: player.seat, eye: player.eye,
      face: table.kind === 'bluff' && player.seat < 0 ? 0 : player.face, name: player.name, home: player.home, queued: player.queued, watchers: table.watchers.size, starting: !!table.starting
    };
    if (table.game) {
      Object.assign(out, facts(table, player), {
        waiting: (table.wait?.who || []).filter(k => k === player.seat || !['claim', 'offer'].includes(table.game.state.phase)), left: table.wait?.deadline ? Math.max(0, table.wait.deadline - Date.now()) : 0,
        spare: table.seats.some(p => p?.bot), over: roundOver(table)
      });
    }
    return out;
  }
  function send(table) {
    for (const player of everyone(table)) player.socket?.emit('view', view(table, player));
  }
  function tell(table, message) {
    for (const player of everyone(table)) player.socket?.emit('chat', message);
  }
  // 一步里会改好几次局面，攒到一起再发
  function touch(table) {
    if (table.busy || table.closed) return;
    table.busy = true;
    queueMicrotask(() => {
      table.busy = false;
      if (table.closed) return;
      if (table.game) clock(table);
      send(table);
    });
  }

  // ---- 限时 ----
  function waited(table) {
    const { game, kind } = table, s = game.state;
    if (roundOver(table)) return ['', []];
    const human = k => isHuman(table.seats[k]);
    if (kind === 'mahjong') {
      const who = s.phase === 'discard' ? s.turn : s.asked, on = ['discard', 'claim', 'offer'].includes(s.phase) && human(who);
      return [on ? s.phase : '', on ? [who] : [], [s.phase, s.wall.length, s.last, s.pools.flat().length, s.sets.flat().length]];
    }
    if (kind === 'bluff') {
      const who = (s.phase === 'ask' ? s.doubt : s.phase === 'play' ? [s.turn] : []).filter(human);
      return [who.length ? s.phase === 'ask' ? 'doubt' : 'play' : '', who, [s.pile.length, s.by, s.turn, s.rank]];
    }
    if (s.tribute) {
      const who = [0, 1, 2, 3].filter(k => human(k) && game.choices(k));
      return ['pay', who, [game.deals, s.tribute.step]];
    }
    return s.turn >= 0 && human(s.turn) ? ['play', [s.turn], [game.deals, s.trick?.cards.join(), s.passes]] : ['', []];
  }
  function clock(table) {
    if (roundOver(table)) return finish(table);
    const [type, who, mark] = waited(table), key = JSON.stringify([type, who, mark, who.map(k => !!table.seats[k].away)]);
    const old = table.wait, away = who.every(k => table.seats[k].away), round = JSON.stringify([type, mark]);
    if (old?.key === key) return;
    clearTimeout(old?.timer);
    table.wait = null;
    if (!who.length) return;
    // 几个人一起等时，有人先答了，剩下的人接着原来的钟走
    const ms = away ? awayMs : old?.round === round && !old.away ? Math.max(0, old.deadline - Date.now()) : limits[type];
    table.wait = { key, who, round, away, deadline: Date.now() + ms, timer: setTimeout(() => expire(table, who), ms) };
    table.wait.timer.unref?.();
  }
  // 到点还没动：先替他走一手；连着两次没动，或者人已经掉线，就一直替他打，直到他回来点一下
  function expire(table, who) {
    table.wait = null;
    for (const k of who) {
      const player = table.seats[k];
      if (!isHuman(player)) continue;
      // 信不信没表态就当信了，不算他没动
      if (!player.socket || table.game.state.phase !== 'ask' && ++player.misses > 1) player.away = true;
      playFor(table, k, player.away);
    }
    touch(table);
  }
  function playFor(table, k, serious) {
    const { game, kind } = table, s = game.state, hand = s.hands[k];
    if (kind === 'mahjong') {
      if (s.phase === 'offer') return game.order('yes', null, k);
      if (s.phase === 'claim') return game.order(s.can?.hu ? 'hu' : 'pass', null, k);
      return s.phase === 'discard' && (game.selfWin(k) ? game.order('hu', null, k) : game.order('drop', hand[game.worst(hand)], k));
    }
    if (kind === 'bluff') {
      if (s.phase === 'ask') return game.order('trust', null, k);
      // 只替他说真话：没有就不跟，轮到起头就出最多的那一门
      const move = serious || s.by < 0 ? game.choose(k, true) : null;
      return move ? game.order('play', move, k) : game.order('pass', null, k);
    }
    if (s.tribute) return game.order('pay', s.tribute.step === 'give' ? game.choices(k)?.[0] : game.spare(k), k);
    const move = s.trick && !serious ? null : game.choose(k);
    return move ? game.order('play', move.cards, k) : game.order('pass', null, k);
  }

  // ---- 一局的开始和结束 ----
  function start(table) {
    clearTimeout(table.starting);
    table.starting = null;
    table.seats.forEach((p, k) => { if (!p) table.seats[k] = newBot(table, k); });
    const game = table.game = new rules[names[table.kind]]({});
    table.purse = new Map();
    game.me = -1;
    game.bot = k => !!table.seats[k]?.bot;
    introduce(table);
    game.changed = () => touch(table);
    seated(table).forEach(p => { p.next = p.agree = p.away = false; p.misses = 0; });
    if (table.kind === 'guandan') game.match();
    else if (table.kind === 'bluff') game.again(randomInt(4));
    else game.deal();
  }
  function finish(table) {
    if (table.ended) return;
    table.ended = true;
    clearTimeout(table.wait?.timer);
    table.wait = null;
    seated(table).forEach(p => { p.next = false; });
    table.nextTimer = setTimeout(() => again(table), seated(table).some(p => p.socket && !p.away) ? nextMs : Math.min(nextMs, 9000));
    table.nextTimer.unref?.();
  }
  function again(table) {
    if (table.closed || !table.ended) return;
    clearTimeout(table.nextTimer);
    table.ended = false;
    table.seats.forEach((p, k) => {
      if (p.hold) release(table, k);
      // 掉线没回来的，位子让出来；他再进来就在观战席上排队
      else if (isHuman(p) && !p.socket) {
        p.seat = -1;
        place(table, k, newBot(table, k));
        if (p === table.host) table.host = everyone(table)[0] || null;
      }
    });
    for (const player of [...table.watchers].filter(p => p.queued && p.socket)) {
      const k = table.seats.findIndex(p => p.bot);
      if (k < 0) break;
      place(table, k, player);
    }
    seated(table).forEach(p => { p.next = false; p.misses = 0; });
    if (table.kind === 'guandan') table.game.again();
    // 唬牌谁先出完，下一局谁起头
    else if (table.kind === 'bluff') table.game.again(table.game.state.over);
    else table.game.deal();
  }
  // 站起来的人五秒里没回来，或者去看别人的牌了：人机坐下接着打
  function release(table, k) {
    const hold = table.seats[k];
    if (!hold?.hold) return;
    clearTimeout(hold.timer);
    hold.by.home = -1;
    place(table, k, newBot(table, k));
    if (!roundOver(table)) table.game.handOver(k);
    touch(table);
  }

  // ---- 进桌、离桌 ----
  function create(kind, open) {
    if (tables.size > 4000) throw new Error('桌子满了，请稍后再试');
    let code;
    do { code = String(randomInt(10000)).padStart(4, '0'); } while (tables.has(code) || taken(code));
    const table = { code, kind, open, seats: Array(4).fill(null), watchers: new Set(), host: null, game: null, purse: new Map() };
    tables.set(code, table);
    return table;
  }
  function close(table) {
    table.closed = true;
    clearTimeout(table.gone);
    clearTimeout(table.starting);
    clearTimeout(table.nextTimer);
    clearTimeout(table.wait?.timer);
    clearTimeout(table.game?.timer);
    table.seats.forEach(p => clearTimeout(p?.timer));
    if (table.game) table.game.changed = null;
    tables.delete(table.code);
  }
  function quit(table, player) {
    clearTimeout(player.release);
    table.watchers.delete(player);
    if (player.home >= 0) release(table, player.home);
    const k = table.seats.indexOf(player);
    if (k >= 0) {
      player.seat = -1;
      if (table.game) {
        place(table, k, newBot(table, k));
        if (!roundOver(table)) table.game.handOver(k);
      } else table.seats[k] = null;
    }
    player.table = null;
    if (!everyone(table).length) return close(table);
    if (table.host === player) table.host = everyone(table).find(p => p.socket) || everyone(table)[0];
    ready(table);
    touch(table);
  }
  // 匹配桌：四个真人到齐就开；没到齐，在场的都同意就补人机开
  function ready(table) {
    clearTimeout(table.starting);
    table.starting = null;
    if (!table.open || table.game) return;
    const here = seated(table);
    if (here.length === 4) {
      table.starting = setTimeout(() => start(table), fullMs);
      table.starting.unref?.();
    } else if (here.length && here.every(p => p.agree && p.socket)) start(table);
  }
  function enter(socket, { how, kind, code, token, name }) {
    name = typeof name === 'string' ? name.trim() : '';
    if (typeof token !== 'string' || !/^[a-f0-9]{32}$/.test(token)) throw new Error('请刷新页面再试');
    if (!name || name.length > 12) throw new Error('昵称要 1 到 12 个字');
    let table;
    if (how === 'code') {
      table = /^[0-9]{4}$/.test(code) && tables.get(code);
      if (!table) throw new Error('这桌已经散了，或者房号不对');
    } else {
      if (!Object.hasOwn(names, kind)) throw new Error('没有这个游戏');
      if (how === 'match') table = [...tables.values()].find(t => t.open && !t.game && t.kind === kind && t.seats.includes(null) && !everyone(t).some(p => p.token === token));
      table ||= create(kind, how === 'match');
    }
    let player = everyone(table).find(p => p.token === token);
    if (!player) {
      if (table.open && table.game) throw new Error('这是匹配桌，已经开打了，不能中途进');
      player = { token, name: rename(table, name), seat: -1, eye: 0, home: -1, face: 0, misses: 0, queued: false };
      const k = table.game ? -1 : table.seats.indexOf(null);
      if (k >= 0) place(table, k, player);
      else {
        // 桌上满了或已经开打：先坐观战席，自动排上队
        table.watchers.add(player);
        player.queued = !!table.game;
        player.eye = Math.max(0, table.seats.findIndex(isHuman));
      }
      table.host ||= player;
    }
    clearTimeout(player.release);
    clearTimeout(table.gone);
    const old = player.socket;
    player.socket = socket;
    player.table = table;
    player.away = false;
    player.misses = 0;
    if (old && old !== socket) old.disconnect(true);
    ready(table);
    return player;
  }

  const actions = {
    // 开打前
    start(table, player) {
      if (table.game || table.open || player !== table.host) throw new Error('由桌主开局');
      start(table);
    },
    agree(table, player, on) {
      if (table.game || !table.open || player.seat < 0) return;
      player.agree = on === true;
      ready(table);
    },
    move(table, player, k) {
      if (table.game || !Number.isInteger(k) || k < 0 || k > 3 || table.seats[k]) throw new Error('这个位子有人了');
      if (player.seat >= 0) table.seats[player.seat] = null;
      place(table, k, player);
    },
    addBot(table, player, k) {
      if (table.game || table.open || player !== table.host) throw new Error('由桌主加人机');
      if (!Number.isInteger(k) || k < 0 || k > 3 || table.seats[k]) throw new Error('这个位子有人了');
      table.seats[k] = newBot(table, k);
    },
    removeBot(table, player, k) {
      if (table.game || table.open || player !== table.host || !table.seats[k]?.bot) throw new Error('由桌主调整人机');
      table.seats[k] = null;
    },
    // 打牌
    order(table, player, { kind, data } = {}) {
      if (!table.game || player.seat < 0 || typeof kind !== 'string') throw new Error('现在不能出牌');
      player.misses = 0;
      player.away = false;
      if (!table.game.order(kind, data, player.seat)) throw new Error('慢了一步，看看现在轮到谁');
    },
    back(table, player) {
      player.misses = 0;
      player.away = false;
    },
    next(table, player) {
      if (!roundOver(table) || player.seat < 0) return;
      player.next = true;
      if (seated(table).every(p => p.next || p.away || !p.socket)) again(table);
    },
    // 观战席
    stand(table, player) {
      const k = player.seat;
      if (!table.game || k < 0) return;
      const hold = { hold: true, by: player, name: '空位', face: player.face };
      table.seats[k] = hold;
      hold.timer = setTimeout(() => release(table, k), graceMs);
      hold.timer.unref?.();
      Object.assign(player, { seat: -1, home: k, eye: k, queued: false, away: false });
      table.watchers.add(player);
      if (roundOver(table) && seated(table).every(p => p.next || p.away || !p.socket) && seated(table).length) again(table);
    },
    sit(table, player) {
      if (!table.game || player.seat >= 0) return;
      const { home } = player;
      if (home < 0) player.queued = !player.queued;
      else {
        clearTimeout(table.seats[home].timer);
        place(table, home, player);
      }
    },
    watch(table, player, k) {
      if (!table.game || player.seat >= 0 || !Number.isInteger(k) || k < 0 || k > 3) return;
      if (player.home >= 0 && k !== player.home) release(table, player.home);
      player.eye = k;
    },
    // 说话、大表情、送东西：只有坐着的人能发，免得看着别人的牌递话
    chat(table, player, { type, what, to } = {}) {
      if (!table.game || player.seat < 0) throw new Error('坐下来才能互动');
      const target = type === 'gift' ? table.seats[to] : null, now = Date.now(), group = type === 'gift' ? 'gifted' : 'talked';
      if (!valid({ type, what }) || type === 'gift' && (!Number.isInteger(to) || !target || target.hold || target === player)) throw new Error('现在不能这样');
      // 网络快慢会差一点，放宽两百毫秒
      if (now - (player[group] || 0) < pause[type] - 200) throw new Error('歇一下再' + (type === 'gift' ? '送' : '说'));
      player[group] = now;
      tell(table, { from: player.seat, type, what, ...(target ? { to } : {}) });
      if (target?.bot) for (const { wait, ...back } of answer(target.face, what)) {
        timer(() => {
          if (!table.closed && table.seats[to] === target && player.seat >= 0) tell(table, { from: to, ...back, ...(back.type === 'gift' ? { to: player.seat } : {}) });
        }, wait + 550).unref?.();
      }
    },
    leave: quit
  };

  io.of('/cards').on('connection', socket => {
    let player;
    const reply = (done, work) => {
      if (typeof done !== 'function') return;
      try { done({ ok: true, ...work() }); } catch (error) { done({ error: error.message }); }
    };
    socket.on('enter', (data, done) => reply(done, () => {
      if (player?.table || !data) throw new Error('已经在桌上了');
      player = enter(socket, data);
      touch(player.table);
      return { code: player.table.code, kind: player.table.kind, addresses };
    }));
    socket.on('do', (type, data, done) => reply(done, () => {
      const table = player?.table;
      if (!table || player.socket !== socket) throw new Error('你已经不在这桌了');
      if (!Object.hasOwn(actions, type)) throw new Error('没有这个操作');
      actions[type](table, player, data);
      if (type !== 'chat') touch(table);
    }));
    socket.on('disconnect', () => {
      const table = player?.table;
      if (!table || player.socket !== socket) return;
      player.socket = null;
      player.agree = false;
      // 开打前掉线，等一会儿就让出位子；开打后位子留着，由人机替他打
      if (!table.game || player.seat < 0) {
        player.release = setTimeout(() => quit(table, player), player.seat < 0 ? 15000 : Math.min(goneMs, 20000));
        player.release.unref?.();
      }
      if (!everyone(table).some(p => p.socket)) {
        table.gone = setTimeout(() => close(table), goneMs);
        table.gone.unref?.();
      }
      ready(table);
      touch(table);
    });
  });
  return { has: code => tables.has(code), kindOf: code => tables.get(code)?.kind, tables };
}
