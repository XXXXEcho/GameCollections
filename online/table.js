import { Board, colorsOf, heroes, inks, pictures, sides } from './board.js';
import { maps, flightPath, ringIndex } from './maps.mjs';
import { sound, soundButton } from './sound.js';
import './zoom.js';

const turnMs = 30000, maxMisses = 3;

const el = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const screenOnly = params.get('screen') === '1';
const socket = io({ autoConnect: false });
document.body.classList.toggle('screen', screenOnly);
let code = params.get('room') || params.get('join') || '';
let open = params.has('join');
let seat = -1;
let room;
let board;
let animating = false;
let deadline = 0;
let pending = false;

const colors = () => colorsOf(room.game?.map || room.map);

function button(text, onclick, style = 'primary') {
  const node = document.createElement('button');
  node.textContent = text;
  node.className = style;
  node.onclick = onclick;
  return node;
}

function notice(text) {
  // 有话要说或者有东西可看了，加载画面就收起来
  window.loading?.done();
  el('notice').textContent = text;
}

el('rulesButton').onclick = () => el('rules').showModal();
el('tray').onclick = () => action('roll');
el('rulesButton').before(soundButton());
// 电脑上用空格掷骰，数字键选飞机。
addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input, button, a, select, dialog')) return;
  if (event.key === ' ' && !el('match').hidden) {
    event.preventDefault();
    el('tray').click();
  } else if (/^[1-4]$/.test(event.key) && room?.game?.turn === seat && !animating) choose(event.key - 1);
});
el('welcome').textContent = code ? '加入 ' + code + ' 桌' : '开一桌飞行棋';
el('entry').onsubmit = event => {
  event.preventDefault();
  const name = el('name').value.trim();
  if (!name) return notice('请输入昵称');
  localStorage.setItem('gamecollections.nickname', name);
  enter();
};

function enter() {
  if (!socket.connected || pending) return;
  const name = localStorage.getItem('gamecollections.nickname');
  if (!screenOnly && !name) {
    notice('');
    el('entry').hidden = false;
    el('name').focus();
    return;
  }
  let token = localStorage.getItem('gamecollections.seat');
  if (!token && !screenOnly) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    token = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('gamecollections.seat', token);
  }
  pending = true;
  socket.timeout(8000).emit('enter', { code, open, token, name, screen: screenOnly }, (err, result) => {
    pending = false;
    if (err) return reconnect();
    if (result.error) {
      notice(result.error);
      el('entry').hidden = !result.rename;
      if (result.rename) el('name').focus();
      return;
    }
    notice('');
    seat = result.seat;
    code = result.code;
    open = false;
    history.replaceState(null, '', '/table?room=' + code + (screenOnly ? '&screen=1' : ''));
    el('entry').hidden = true;
    el('tableNumber').textContent = '房号 ' + code;
    el('tableNumber').dataset.code = code;
    el('number').setAttribute('aria-label', '房号 ' + code);
    el('number').replaceChildren(...Array.from(code, digit => {
      const tile = document.createElement('span');
      tile.textContent = digit;
      return tile;
    }));
    document.title = code + ' · 飞行棋';
    const network = el('network');
    const addresses = result.addresses;
    network.replaceChildren(...addresses.map(a => new Option('网络 · ' + a.name, a.origin)));
    network.hidden = addresses.length < 2;
    const preferred = localStorage.getItem('gamecollections.network');
    const current = addresses.find(a => a.origin === location.origin) ||
      addresses.find(a => a.origin === preferred) || addresses[0];
    network.value = current.origin;
    network.onchange = () => {
      localStorage.setItem('gamecollections.network', network.value);
      invite(network.value);
    };
    invite(current.origin);
  });
}

function invite(origin) {
  el('address').href = origin;
  el('address').textContent = origin;
  el('hint').textContent = origin.includes('127.0.0.1') ? '未检测到局域网，请先连接网络' :
    /\/\/(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(origin) ? '同一局域网内打开大厅' : '手机打开这个网址，输房号进桌';
}

// 局域网地址不是 https，浏览器不给剪贴板接口，要退回选中复制。
el('copy').onclick = async () => {
  const link = el('address').textContent + '/table?join=' + code;
  let copied = false;
  try {
    await navigator.clipboard.writeText(link);
    copied = true;
  } catch {
    const field = document.createElement('textarea');
    field.value = link;
    field.style.cssText = 'position:fixed;opacity:0';
    document.body.append(field);
    field.select();
    copied = document.execCommand('copy');
    field.remove();
  }
  el('copy').textContent = copied ? '已复制，发给朋友' : '没复制成，请长按上面的地址';
  setTimeout(() => { el('copy').textContent = '复制邀请链接'; }, 2500);
};

function reconnect() {
  if (socket.connected) socket.disconnect().connect();
}

function action(type, extra = {}) {
  if (!room || pending || !socket.connected || animating) return;
  pending = true;
  socket.timeout(8000).emit('action', { type, revision: room.revision, ...extra }, (err, result) => {
    pending = false;
    if (err) return reconnect();
    if (result.error) notice(result.error);
    else if (type === 'leave') location.replace('/');
  });
}

el('leave').onclick = () => screenOnly ? location.replace('/') : action('leave');
socket.on('connect', enter);
socket.on('disconnect', reason => {
  latest = null;
  playback = Promise.resolve();
  pending = false;
  el('waiting').hidden = el('match').hidden = true;
  room = null;
  stopBoard();
  notice(reason === 'io server disconnect' ? '你的座位已在其他页面打开' : '连接中断，正在重新入座…');
});
socket.on('connect_error', () => notice('正在重新连接，请检查网络'));
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });

function seatRow(i, player, label, ready = false) {
  const row = document.createElement('li');
  const mark = document.createElement('b');
  mark.style.background = colors()[i];
  mark.style.color = inks[i];
  if (!player) mark.className = 'empty';
  mark.textContent = sides[i];
  const name = document.createElement('span');
  name.textContent = player ? player.name + (seat === i ? '（你）' : '') : '空位';
  const status = document.createElement('small');
  status.textContent = label;
  if (ready) status.className = 'ready';
  row.append(mark, name, status);
  return row;
}

// 桌主能点，别人只看。对局结束时也用它换下一局的地图。
function mapPicker(area) {
  const host = room.seats[seat]?.host;
  area.replaceChildren(...Object.values(maps).map(map => {
    const card = button('', () => action('map', { map: map.key }), 'map');
    const picture = document.createElement('img');
    picture.src = '/maps/' + map.key + '.webp';
    picture.alt = '';
    const name = document.createElement('strong');
    name.textContent = map.name;
    const note = document.createElement('small');
    note.textContent = map.note;
    card.append(picture, name, note);
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', String(map.key === room.map));
    card.disabled = !host && map.key !== room.map;
    if (!host) card.onclick = null;
    return card;
  }));
}

function waiting() {
  const { seats } = room;
  mapPicker(el('maps'));
  el('mapTitle').textContent = seats[seat]?.host ? '选地图' : '地图由桌主选';
  const count = seats.filter(Boolean).length;
  const ready = seats.filter(p => p?.ready).length;
  const host = seats[seat]?.host;
  el('count').textContent = count < 4 ? '还差 ' + (4 - count) + ' 人' : '已准备 ' + ready + ' / 4';
  el('seats').replaceChildren(...seats.map((p, i) => {
    if (host && (!p || p.bot)) {
      const row = seatRow(i, p, p ? '已准备' : '', !!p);
      const label = p ? '移除' : '加入 AI';
      const edit = button(label, () => action(p ? 'removeBot' : 'addBot', { index: i }), 'seat-action');
      edit.setAttribute('aria-label', sides[i] + '色座位，' + label);
      row.append(edit);
      return row;
    }
    if (!p) return seatRow(i, p, '待入座');
    const status = !p.online ? '离线保留中' : p.ready ? '已准备' : '未准备';
    return seatRow(i, p, (p.host ? '桌主 · ' : '') + status, p.ready);
  }));
  const area = el('waitingActions');
  area.replaceChildren();
  if (screenOnly) {
    area.textContent = '大屏不占座，四人准备后由桌主开局';
    return;
  }
  const me = seats[seat];
  const others = seats.filter((p, i) => p && i !== seat);
  if (me.host && others.every(p => p.ready)) {
    if (count === 4) area.append(button('开始飞行', () => action('start')));
    else area.append(button('AI 补齐，马上开局', startWithBots));
    return;
  }
  if (me.host) area.append(count === 4 ? '等其他玩家准备' : '等入座的朋友准备好');
  else if (me.ready) area.append(ready === 4 ? '等桌主开局' : '等其他玩家', button('取消准备', () => action('ready', { ready: false }), 'text'));
  else area.append(button('准备好了', () => action('ready', { ready: true })));
  if (host && count < 4) area.append(button('AI 补齐空位', () => action('fillBots'), 'text'));
}

// 补位成功后服务端会先推新座位，再用最新版本号开局。
function startWithBots() {
  if (!room || pending || !socket.connected) return;
  pending = true;
  socket.timeout(8000).emit('action', { type: 'fillBots', revision: room.revision }, (err, result) => {
    pending = false;
    if (err) return reconnect();
    if (result.error) return notice(result.error);
    action('start');
  });
}

function choose(plane) {
  const index = room.game.options.findIndex(move => move.plane === plane);
  if (index >= 0) action('move', { index });
}

// 走法卡片：先说最要紧的结果，再说离家多远。
function describe(move) {
  const { game, seats } = room;
  const from = game.planes[game.turn][move.plane];
  const hit = [...new Set(move.hits.map(h => h.seat === seat ? '你' : seats[h.seat].name.replace(/ AI$/, '')))];
  const { entry, home } = maps[game.map];
  const jump = move.fly ? '飞越航线' : move.stops.length > 1 && move.stops[0] !== home ? '同色再跳 4 格' : '';
  let title;
  if (hit.length) title = '撞回' + hit.join('、');
  else if (move.end === 0) title = '起飞';
  else if (move.end === home) title = '到家';
  else if (move.stops[0] === home) title = '冲过头，退 ' + (home - move.end) + ' 格';
  else if (jump) title = jump;
  else if (from <= entry && move.end > entry) title = '进入终点道';
  else title = '前进 ' + game.dice + ' 格';
  const left = move.end === home ? '第 ' + (game.planes[game.turn].filter(p => p === home).length + 1) + ' 架'
    : move.end === 0 ? '上跑道待命' : '离家 ' + (home - move.end) + ' 格';
  return { title, detail: left, strong: hit.length > 0 || move.end === home, risk: chasers(move) };
}

// 停在那里，哪几家下一次掷骰可能正好撞到。
function chasers(move) {
  const { game, seats } = room, map = maps[game.map];
  if (move.end < 1 || move.end > map.entry) return '';
  const cell = ringIndex(map, seat, move.end);
  const names = seats.filter((_, k) => k !== seat && game.planes[k].some((from, n) => {
    if (move.hits.some(hit => hit.seat === k && hit.plane === n)) return false;
    return [1, 2, 3, 4, 5, 6].some(dice => flightPath(map, from, dice)?.stops
      .some(stop => stop > 0 && stop <= map.entry && ringIndex(map, k, stop) === cell));
  })).map(player => player.name.replace(/ AI$/, ''));
  return names.length > 1 ? names.length + ' 家能撞' : names.length ? names[0] + '能撞' : '';
}

function choiceCard(move) {
  const { title, detail, strong, risk } = describe(move);
  const card = document.createElement('button');
  card.className = 'choice' + (strong ? ' strong' : '');
  const mark = document.createElement('b');
  mark.textContent = move.plane + 1;
  const text = document.createElement('span');
  const main = document.createElement('strong');
  main.textContent = title;
  const small = document.createElement('small');
  small.textContent = detail;
  if (risk) {
    const warn = document.createElement('em');
    warn.textContent = risk;
    small.append(warn);
  }
  text.append(main, small);
  card.append(mark, text);
  card.setAttribute('aria-label', (move.plane + 1) + ' 号机，' + title + '，' + detail + (risk ? '，' + risk : ''));
  card.onclick = () => choose(move.plane);
  const focus = on => () => { if (board) board.focus = on ? move.plane : null; };
  card.onpointerenter = card.onpointerdown = card.onfocus = focus(true);
  card.onpointerleave = card.onblur = focus(false);
  return card;
}

// 等别人时告诉你还要等几家，以及起飞保底还差几次。
function waitingHint() {
  const { game } = room;
  if (seat < 0) return '';
  // 播放动画时，轮次已经是下一家了，要按正在走的那家算。
  const now = animating && !game.dice ? game.last.seat : game.turn;
  const away = (seat - now + 4) % 4;
  if (away) return away === 1 ? '下一个就是你' : '再过 ' + away + ' 家轮到你';
  const fleet = game.planes[seat];
  if (game.dice || fleet.some(p => p >= 0 && p < maps[game.map].home)) return '';
  const left = maxMisses - (game.misses?.[seat] || 0);
  return left > 0 ? '掷到 6 起飞，最多再等 ' + left + ' 次' : '这一次必定是 6';
}

function showTurn(player, label) {
  el('dock').style.setProperty('--team', colors()[player]);
  el('dock').style.setProperty('--on', inks[player]);
  el('turn').textContent = label;
}

// 四家坐在四个角，头像和棋盘上的机场对着。
let teams = [];
function seatTeams() {
  const { game, seats } = room;
  const spin = seat < 0 ? 0 : (6 - seat) % 4;
  teams.forEach(team => team.remove());
  teams = seats.map((player, k) => {
    const team = document.createElement('div');
    team.className = 'team ' + ['ne', 'se', 'sw', 'nw'][(k + spin) % 4];
    team.style.setProperty('--team', colorsOf(game.map)[k]);
    if (k === seat) {
      team.classList.add('me');
      team.tabIndex = 0;
      team.setAttribute('role', 'button');
      team.setAttribute('aria-label', '发表情');
      team.onclick = team.onkeydown = event => {
        if (event.key && event.key !== 'Enter') return;
        el('faces').hidden = !el('faces').hidden;
      };
    }
    const face = document.createElement('img');
    face.src = pictures().faces[heroes[k]];
    face.alt = '';
    const name = document.createElement('span');
    name.textContent = k === seat ? '你' : player.name;
    name.title = player.name;
    const progress = document.createElement('small');
    for (let n = 0; n < 4; n++) progress.append(document.createElement('i'));
    team.append(face, name, progress);
    return team;
  });
  el('paper').prepend(...teams);
}
// 表情从头像上冒出来，过一会儿自己消失。
const faces = ['😂', '😎', '😭', '😡', '👍', '🎉'];
function react(k, face) {
  const team = teams[k];
  if (!team) return;
  team.querySelector('.mood')?.remove();
  const mood = document.createElement('b');
  mood.className = 'mood';
  mood.textContent = faces[face];
  mood.onanimationend = () => mood.remove();
  team.append(mood);
}
el('faces').append(...faces.map((face, i) => {
  const node = button(face, () => {
    socket.emit('react', i);
    el('faces').hidden = true;
  }, 'face');
  node.setAttribute('role', 'menuitem');
  return node;
}));
addEventListener('pointerdown', event => {
  if (!event.target.closest('#faces, .team.me')) el('faces').hidden = true;
});
socket.on('react', ({ seat: k, face }) => {
  react(k, face);
  sound('tap');
});

// 棋盘上的大事：出声、在棋盘中间打一行大字，AI 也有脾气。
function flash(text, k) {
  const old = el('flash'), node = old.cloneNode();
  node.textContent = text;
  node.style.setProperty('--team', colors()[k]);
  node.style.setProperty('--on', inks[k]);
  node.className = 'on';
  old.replaceWith(node);
}
function boardEvent(type, detail) {
  const { game, seats } = room, who = game.dice ? game.turn : game.last?.seat;
  const name = k => k === seat ? '你' : seats[k].name.replace(/ AI$/, '');
  sound(type, detail);
  if (type === 'hit') {
    flash(name(who) + '撞回' + name(detail), who);
    if (seats[detail].bot) react(detail, Math.random() < .5 ? 2 : 3);
    if (seats[who].bot) react(who, 1);
    if (detail === seat) navigator.vibrate?.([60, 40, 90]);
  } else if (type === 'fly') flash('飞越航线', who);
  else if (type === 'home') {
    const done = game.planes[who].filter(p => p === maps[game.map].home).length;
    flash(done === 4 ? name(who) + '全部到家' : '到家 ' + done + ' / 4', who);
    if (seats[who].bot) react(who, 5);
  }
}

function showTeams() {
  const { game } = room;
  const { home } = maps[game.map];
  teams.forEach((team, k) => {
    team.classList.toggle('active', k === game.turn && game.winner === null);
    const done = game.planes[k].filter(p => p === home).length;
    const progress = team.querySelector('small');
    progress.setAttribute('aria-label', '已到家 ' + done + ' / 4');
    Array.from(progress.children).forEach((dot, i) => dot.classList.toggle('home', i < done));
  });
}

function controls() {
  const { game, seats } = room;
  const mine = game.turn === seat;
  const options = mine ? game.options : [];
  board.show(game, options);
  showTeams();
  el('choices').replaceChildren();
  if (game.winner === null) el('results').hidden = true;
  el('dock').hidden = game.winner !== null;
  el('tray').disabled = !mine || !!game.dice || game.winner !== null;
  board.drawDie(game.dice || game.last?.dice || 6);
  const myMove = mine && game.winner === null;
  el('dock').classList.toggle('mine', myMove);
  document.title = (myMove ? '轮到你了 · ' : code + ' · ') + '飞行棋';
  if (myMove && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(35);
  if (myMove) sound('turn');
  el('aside').textContent = waitingHint();
  tick();
  if (game.winner !== null) {
    board.celebrate(game.winner);
    sound(game.winner === seat || seat < 0 ? 'win' : 'lose');
    results();
    // 先看一眼礼花，再出结算。
    const active = board;
    active.wait(1500).then(() => { if (active === board && room.game?.winner !== null) el('results').hidden = false; });
    return;
  }

  const name = seats[game.turn].name;
  if (game.dice) {
    el('points').textContent = game.dice + ' 点';
    showTurn(game.turn, mine ? '掷出 ' + game.dice + '，走哪一架？' : name + ' 正在选飞机');
    el('choices').append(...options.map(choiceCard));
  } else {
    el('points').textContent = mine ? '掷骰子' : '';
    const prompt = game.sixes ? '再掷一次' : '轮到你了';
    showTurn(game.turn, mine ? prompt : '轮到' + name);
  }
}

function results() {
  const { game, seats } = room;
  showTurn(game.winner, '本局结束');
  el('winner').textContent = game.winner === seat ? '你赢了！' : seats[game.winner].name + ' 获胜！';
  el('timer').textContent = '';
  const ranking = document.createElement('ol');
  const progress = fleet => fleet.reduce((total, s) => total + Math.max(0, s), 0);
  game.planes.map((fleet, i) => ({ i, score: progress(fleet), home: fleet.filter(p => p === maps[game.map].home).length }))
    .sort((a, b) => b.score - a.score)
    .forEach(({ i, home, score }) => ranking.append(seatRow(i, seats[i], home + ' 架到家 · ' + score + ' 格')));
  const area = el('actions');
  area.replaceChildren(ranking);
  const votes = seats.filter(p => p.ready).length;
  if (seats[seat]?.host) {
    const next = document.createElement('div');
    next.className = 'maps';
    mapPicker(next);
    area.append('下一局的地图', next);
  } else area.append('下一局：' + maps[room.map].name);
  area.append('同意再来 ' + votes + ' / 4');
  if (!screenOnly && !seats[seat].ready) area.append(button('再来一局', () => action('again')));
  area.append(button('离开房间', el('leave').onclick, 'text'));
}

function stopBoard() {
  board?.stop();
  board = null;
  document.body.removeAttribute('data-map');
  animating = false;
}

function tick() {
  const showTime = !animating && room?.game?.winner === null && !room.seats[room.game.turn].bot;
  const left = Math.max(0, deadline - Date.now());
  const fuse = el('fuse');
  fuse.style.setProperty('--left', showTime ? Math.min(1, left / turnMs) : 0);
  fuse.classList.toggle('late', left < 10000);
  // 时间充裕时只看细条，最后十秒才报数。
  el('timer').textContent = showTime && left < 10000 ? Math.ceil(left / 1000) + ' 秒' : '';
}
setInterval(tick, 300);

function moveLabel(move) {
  if (!move.end) return '起飞';
  const { home } = maps[room.game.map];
  if (move.end === home) return '到家';
  if (move.stops[0] === home) return '退回 ' + (home - move.end) + ' 格';
  if (move.hits.length) {
    const names = [...new Set(move.hits.map(h => h.seat === seat ? '你' : room.seats[h.seat].name))];
    return '撞回' + names.join('、');
  }
  if (move.fly) return '飞越航线';
  if (move.stops.length > 1) return '同色跳 4 格';
  return '飞行中';
}

async function present(state, received) {
  const previous = room;
  room = state;
  deadline = received + state.remaining;
  notice('');
  const { game, seats } = state;
  el('waiting').hidden = !!game;
  el('tableNumber').hidden = !game;
  el('match').hidden = !game;
  if (!game) {
    stopBoard();
    return waiting();
  }
  const offline = seats.filter(p => !p.online).map(p => p.name);
  el('offline').textContent = offline.length ? offline.join('、') + ' 离线，超时自动代走' : '';
  const changed = previous?.revision !== state.revision;
  if (!changed && board && game.winner === null) return;
  if (!changed && board) return results();
  if (board && board.map.key !== game.map) stopBoard();
  // 首次入座或重连时显示最新局面，只有实际的新掷骰才播放一次。
  const play = board && changed && Date.now() - received < 1500;
  if (!board) {
    const canvas = el('stage').cloneNode();
    el('stage').replaceWith(canvas);
    document.body.dataset.map = game.map;
    seatTeams();
    board = new Board({ canvas, frame: el('board'), die: el('die'), seat, map: game.map, onPick: choose, onEvent: boardEvent });
  }
  const completed = changed && game.last && !game.dice;
  if (play && (game.dice || completed)) {
    animating = true;
    tick();
    const active = board;
    const who = game.dice ? game.turn : game.last.seat;
    const name = who === seat ? '你' : seats[who].name;
    const dice = game.dice || game.last.dice;
    el('tray').disabled = true;
    el('choices').replaceChildren();
    el('aside').textContent = waitingHint();
    el('dock').classList.remove('mine');
    if (!previous.game.dice) {
      showTurn(who, name + (who === seat ? '正在掷骰' : ' 正在掷骰'));
      el('points').textContent = '';
      await active.throwDie(dice);
      if (active !== board) return;
      el('points').textContent = dice + ' 点';
      showTurn(who, name + ' 掷出 ' + dice + ' 点');
      if (completed) await active.wait(260);
      if (active !== board) return;
    }
    if (completed) {
      if (game.last.move) {
        showTurn(who, name + ' · ' + (game.last.move.plane + 1) + ' 号机' + moveLabel(game.last.move));
        await active.animate(game.last);
      } else {
        showTurn(who, game.last.reason);
        if (dice === 6) {
          flash('三个 6，作废', who);
          sound('bad');
        }
        await active.wait(dice === 6 ? 900 : 420);
      }
      if (active !== board) return;
    }
    animating = false;
  }
  controls();
}

// 其他玩家可能在本机动画结束前就作出选择。按顺序播放，切回前台时追到最新快照。
let latest;
let playback = Promise.resolve();
socket.on('state', state => {
  const received = Date.now();
  latest = { state, received };
  if (document.hidden && state.game) return;
  playback = playback.then(() => present(state, received));
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && latest?.state.game && socket.connected && (animating || latest.state !== room)) {
    stopBoard();
    room = null;
    playback = present(latest.state, latest.received);
  }
});

socket.connect();
