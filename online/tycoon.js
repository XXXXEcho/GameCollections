// 大富翁进门：和朋友一桌，或者自己练。开房的人选天数、加电脑；进来的人各选各的角色。
// 开打以后这里只管收发和断线，怎么演都在游戏自己那边。
import { Wire } from '/wire.mjs';

const tag = (name, look = '', text = '') => {
  const node = document.createElement(name);
  node.className = look;
  node.textContent = text;
  return node;
};
const button = (look, text, go) => Object.assign(tag('button', look, text), { type: 'button', onclick: go });
// 昵称和座位记号跟掼蛋、麻将用同一份
const store = {
  get: name => { try { return localStorage.getItem('gamecollections.' + name) || ''; } catch { return ''; } },
  set: (name, value) => { try { localStorage.setItem('gamecollections.' + name, value); } catch { /* 存不了就每次填 */ } }
};
// 浏览器不让存东西的话，至少这一页里记住
let kept = '';
function token() {
  let id = store.get('seat') || kept;
  if (!/^[a-f0-9]{32}$/.test(id)) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    store.set('seat', id);
  }
  kept = id;
  return id;
}
function strip(text, ...choices) {
  document.getElementById('strip')?.remove();
  if (!text) return;
  const node = tag('div', '', text);
  node.id = 'strip';
  node.setAttribute('role', 'status');
  node.append(...choices.map(([words, go]) => button('', words, go)));
  document.body.append(node);
}
const spans = [[1, '一天'], [2, '两天'], [3, '三天']];
// 大概要打几分钟：每人每轮演 12 秒，真人再想 8 秒
const minutes = (rounds, seats, people) => Math.round(rounds * (seats * 12 + people * 8) / 60);
const home = location.pathname;

export async function gate(game) {
  const params = new URLSearchParams(location.search);
  if (params.has('solo')) return null;
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/tycoon.css' }));
  const R = game.roster(), casts = Object.keys(R), pics = {}, box = tag('main');
  box.id = 'party';
  document.body.append(box);
  game.setState({ hud: false });
  let socket = null, code = '', wire = null, view = null, addresses = [], left = false, paint = () => {}, done, busy = false, asking = 0;
  const entered = new Promise(ok => { done = ok; });
  casts.forEach(id => game.inked(id).then(() => { pics[id] = game.portrait(id, '', true); paint(); }));

  const pic = (id, look = 'pic') => {
    const node = tag('span', look);
    if (id) { node.style.setProperty('--soft', R[id].soft); node.style.setProperty('--bg', R[id].bg); }
    if (id && pics[id]) node.append(Object.assign(new Image(), { src: pics[id], alt: '' }));
    return node;
  };
  const complain = text => { const node = box.querySelector('.trouble'); if (node) node.textContent = text; };
  const ask = async (...message) => await socket.timeout(8000).emitWithAck(...message).catch(() => ({ error: '服务器没回应，再试一次' }));
  const act = async (type, data) => { const reply = await ask('do', type, data); complain(reply.error || ''); return reply; };
  const quit = () => { left = true; socket?.disconnect(); };

  // ---- 连线 ----
  async function open() {
    const { io } = await import('/socket.io/socket.io.esm.min.js');
    socket = io('/tycoon', { autoConnect: false, transports: ['websocket', 'polling'] });
    socket.on('view', next => { view = next; status(); paint(); });
    socket.on('game', deal);
    socket.on('step', (n, entry) => wire?.step(n, entry));
    socket.on('clock', c => { if (wire) wire.clock = { ...c, end: performance.now() + c.left }; });
    socket.on('live', (k, v) => game.hint(k, v));
    socket.on('redo', () => refresh('redo'));
    socket.on('oops', text => { left = true; strip(text, ['回房间', () => location.replace(link())]); });
    socket.on('connect', () => { if (code) enter({ how: 'code', code }).then(({ error }) => error && lost(error)); });
    socket.on('disconnect', reason => {
      if (left) return;
      if (reason === 'io server disconnect') lost('你在别的页面打开了这个房间');
      else strip('断线了，正在接回座位…');
    });
    socket.connect();
    await new Promise((ok, no) => { socket.once('connect', ok); setTimeout(() => no(new Error('连不上服务器，检查一下网络')), 8000); });
  }
  const link = () => home + '?room=' + code;
  function lost(text) {
    left = true;
    socket.disconnect();
    strip(text, ['重新进', () => location.reload()], ['回大厅', () => location.replace('/')]);
  }
  // 局面对不上，或者页面版本旧了：重新打开，把这局从头快放一遍追上。同一局最多试三次
  function refresh(why) {
    const key = 'tycoon-' + why + '-' + (wire?.id || view?.game), n = +sessionStorage.getItem(key) || 0;
    if (left) return;
    left = true;
    if (n >= 3) return strip('这局接不回来了', ['回大厅', () => location.replace('/')]);
    sessionStorage.setItem(key, n + 1);
    location.replace(link());
  }
  async function enter(where) {
    const reply = await ask('enter', { token: token(), name: store.get('nickname'), cast: localStorage.getItem('tycoon-who'), ...where });
    if (reply.ok) {
      code = reply.code;
      addresses = reply.addresses;
      history.replaceState(null, '', link());
      if (!wire) strip('');
    }
    return reply;
  }
  async function go(where) {
    const input = box.querySelector('#nick'), name = (input ? input.value : store.get('nickname')).trim();
    if (!name) { complain('先起个昵称，朋友好认你'); return input?.focus(); }
    if (busy) return;
    busy = true;
    box.classList.add('busy');
    store.set('nickname', name);
    complain('');
    try {
      if (!socket) await open();
      const reply = await enter(where);
      if (reply.seats) return claim(reply.seats, where.code, where.seat === undefined ? '' : '这个位子有人在线上，再等等');
      if (reply.error) throw new Error(reply.error);
      paint = room;
      paint();
    } catch (error) {
      if (!code && !socket?.connected) { socket?.disconnect(); socket = null; }
      if (paint !== menu) { paint = menu; menu(); }
      complain(error.message);
    } finally {
      busy = false;
      box.classList.remove('busy');
    }
  }

  // ---- 开打 ----
  async function deal(info) {
    if (wire) {
      if (wire.id !== info.id) return location.replace(link());
      strip('');
      return wire.resume(info.log);
    }
    if (window.tycoonVersion && info.version !== window.tycoonVersion) return refresh('version');
    wire = new Wire(info, (...message) => {
      if (message[0] === 'again') ask('do', 'again', null).then(() => { quit(); location.replace(link()); });
      else if (message[0] === 'live') socket.volatile.emit(...message);
      else socket.emit(...message);
    });
    const { E } = game, late = info.log.length > 2;
    paint = () => {};
    if (late) box.replaceChildren(tag('p', 'wait', '正在接回这一局…'));
    // 落后一两步就演快点，落后三步以上直接追上
    wire.onlag = n => { E.haste = 1 + n * .6; if (n > 2) { if (!E.rush) strip('正在追上大家…'); E.rush = true; } };
    wire.oncaught = () => {
      E.haste = 1;
      if (!E.rush) return;
      E.rush = false;
      strip('');
      game.setState({ hud: true, show: null });
      game.sync();
      E.cut();
      status();
    };
    status();
    const mine = info.seats.map(q => q.cast);
    await Promise.all(mine.map(id => game.inked(id)));
    mine.forEach(id => ['', 'happy', 'sad', 'shock'].forEach(mood => game.portrait(id, mood, true)));
    E.rush = late;
    box.remove();
    game.setState({ hud: true });
    game.warm();
    setInterval(tick, 250);
    addEventListener('pointerdown', () => { if (me()?.away) act('back'); }, true);
    done(wire);
  }
  const me = () => view?.seats[wire?.me];
  // 谁掉线了、谁在托管，写在顶上那一格
  function status() {
    if (!wire || !view || view.phase === 'wait') return;
    const was = String(wire.status);
    wire.status = view.seats.map(p => !p || p.bot ? '' : !p.online ? '掉线' : p.away ? '托管' : '');
    if (was !== String(wire.status) && game.wire && !game.E.rush) game.sync();
    const mine = me();
    if (!mine || left) return;
    if (mine.away) strip('托管中，电脑在替你打。点一下屏幕，自己接着打');
    else if (/^托管/.test(document.getElementById('strip')?.textContent)) strip('');
  }
  // 在等谁、还剩几秒。自己只在最后十秒提醒
  function tick() {
    const { clock, wait, mine } = wire;
    let text = '';
    if (wait && clock?.n === wait.n) {
      const s = Math.max(0, Math.ceil((clock.end - performance.now()) / 1000)), others = clock.who.filter(k => k !== wire.me), play = ['race', 'scoop', 'quick', 'toy'].includes(clock.kind);
      if (clock.who.includes(wire.me) && !mine) text = s <= 10 && !play ? '还剩 ' + s + ' 秒' : '';
      else if (others.length && !play) text = '等' + (others.length > 2 ? '其他人' : others.map(k => wire.seats[k].name).join('、')) + (s <= 10 ? '，' + s + ' 秒' : '');
    }
    if (text !== (game.state.clock || '')) game.setState({ clock: text });
  }

  // ---- 第一屏 ----
  function menu() {
    const nick = Object.assign(tag('input'), { id: 'nick', maxLength: 12, placeholder: '你的昵称', autocomplete: 'nickname', value: box.querySelector('#nick')?.value ?? store.get('nickname') });
    nick.setAttribute('aria-label', '你的昵称');
    const way = (look, people, name, note, act) => {
      const node = button('way ' + look, '', act), faces = tag('span', 'faces'), words = tag('span', 'words');
      faces.append(...people.map(id => pic(id)));
      words.append(tag('b', '', name), tag('small', '', note));
      node.append(faces, words);
      return node;
    };
    const form = tag('form', 'code'), number = Object.assign(tag('input'), { inputMode: 'numeric', pattern: '[0-9]{4}', maxLength: 4, placeholder: '四位房号', required: true, autocomplete: 'off', value: box.querySelector('.code input')?.value || params.get('room') || '' });
    number.setAttribute('aria-label', '四位房号');
    form.append(number, Object.assign(tag('button', 'plain', '进房间'), { type: 'submit' }));
    form.onsubmit = event => { event.preventDefault(); go({ how: 'code', code: number.value }); };
    const trouble = tag('p', 'trouble', box.querySelector('.trouble')?.textContent || ''), typing = box.contains(document.activeElement) && document.activeElement.id;
    trouble.setAttribute('role', 'alert');
    const page = tag('div', 'menu');
    page.append(tag('h1', '', '大富翁'), nick,
      way('friends', ['pao', 'chen', 'wei'], '和朋友一桌', '开个房间，福州、西藏随便挑，两个人就能打', () => go({ how: 'new' })),
      way('solo', ['amin'], '自己练', '福州、西藏两张图，马上开', () => { quit(); history.replaceState(null, '', home + '?solo'); box.remove(); game.setState({ hud: true }); done(null); }),
      form, trouble, button('bare', '回大厅', () => location.replace('/')));
    box.replaceChildren(page);
    if (typing === 'nick') nick.focus();
  }

  // ---- 认回自己的位子 ----
  // 换了浏览器再进开打了的房间：点自己那位接着打。原来那页还连着就先等它断开，隔几秒看一次
  function claim(seats, number, note) {
    const draw = () => {
      const page = tag('div', 'menu claim'), row = tag('div', 'who'), trouble = tag('p', 'trouble', note);
      trouble.setAttribute('role', 'alert');
      for (const q of seats) {
        const node = button('mate', '', () => { clearInterval(asking); go({ how: 'code', code: number, seat: q.k }); });
        node.append(pic(q.cast), tag('b', '', q.name), tag('span', '', q.online ? '还在线上' : '掉线了，点我接上'));
        node.disabled = q.online;
        row.append(node);
      }
      page.append(tag('h1', '', '这局已经开打了'), tag('p', 'tip', '你是哪一位？点一下，接着打'), row, tag('p', 'tip', '显示“还在线上”的话，先关掉原来那个页面，等二十秒左右就能点'), trouble, button('bare', '回大厅', () => location.replace('/')));
      box.replaceChildren(page);
    };
    paint = draw;
    draw();
    clearInterval(asking);
    asking = setInterval(async () => {
      if (paint !== draw) return clearInterval(asking);
      if (busy || !socket?.connected) return;
      const reply = await enter({ how: 'code', code: number });
      if (paint !== draw) return;
      if (reply.ok) { clearInterval(asking); paint = room; paint(); }
      else if (!reply.seats) { note = reply.error; draw(); }
      else if (JSON.stringify(reply.seats) !== JSON.stringify(seats)) { seats = reply.seats; note = ''; draw(); }
    }, 3000);
  }

  // ---- 房间 ----
  function room() {
    if (!view || view.phase === 'play') return;
    if (view.phase === 'over') { act('again'); return; }
    const { seats, host, days, map } = view, maps = game.maps(), mine = seats.find(p => p?.you), who = R[mine.cast], page = tag('div', 'room');
    const head = tag('div', 'head'), number = tag('div', 'number');
    number.append(tag('small', '', '房号'), tag('strong', '', view.code));
    head.append(button('bare', '离开', async () => { left = true; await act('leave'); quit(); location.replace(home); }), number, button('plain copy', '复制链接', event => copy(event.currentTarget)));

    const row = tag('div', 'seats');
    seats.forEach((p, k) => {
      const node = tag('div', 'seat' + (p ? p.you ? ' you' : '' : ' none'));
      if (p) {
        node.style.setProperty('--bg', R[p.cast].bg);
        node.append(pic(p.cast), tag('b', '', p.you ? '你' : p.name), tag('small', '', p.bot ? '电脑' : !p.online ? '掉线' : !p.back ? '看成绩中' : p.host ? '房主' : R[p.cast].name));
        if (p.bot && host) { const off = button('off', '×', () => act('removeBot', k)); off.setAttribute('aria-label', '请走' + p.name); node.append(off); }
      } else if (host) node.append(button('add', '+', () => act('addBot', k)), tag('b', '', '空位'), tag('small', '', '点一下加电脑'));
      else node.append(tag('span', 'add', '…'), tag('b', '', '空位'), tag('small', '', '等人来'));
      row.append(node);
    });

    const pick = tag('div', 'crew');
    const clash = { pao: 'lin', lin: 'pao' };
    casts.forEach(id => {
      const owner = seats.find(p => p && !p.you && !p.bot && (p.cast === id || p.cast === clash[id])), node = button('mate', '', () => { try { localStorage.setItem('tycoon-who', id); } catch { /* 存不了就算了 */ } act('cast', id); });
      node.disabled = !!owner;
      node.setAttribute('aria-pressed', id === mine.cast);
      node.style.setProperty('--bg', R[id].bg);
      node.append(pic(id), tag('b', '', R[id].name));
      if (owner) node.append(tag('small', '', owner.cast === id ? owner.name + '选了' : '颜色太像' + R[owner.cast].name));
      pick.append(node);
    });
    const bio = tag('p', 'bio');
    bio.style.setProperty('--bg', who.bg);
    bio.append(tag('b', '', who.role + who.name), tag('span', '', who.gift));

    const sat = seats.filter(Boolean).length, long = tag('div', 'days');
    long.append(...spans.map(([n, name]) => { const node = button('day', '', () => act('days', n)); node.append(tag('b', '', name), tag('small', '', '约 ' + minutes(n * maps[map][2], sat > 1 ? sat : 4, seats.filter(p => p && !p.bot).length) + ' 分钟')); node.setAttribute('aria-pressed', n === days); node.disabled = !host; return node; }));

    const land = tag('div', 'days maps');
    land.append(...Object.entries(maps).map(([id, [name, note]]) => { const node = button('day', '', () => act('map', id)), words = tag('span'); words.append(tag('b', '', name), tag('small', '', note)); node.append(Object.assign(new Image(), { src: game.mapPic(id), alt: '' }), words); node.setAttribute('aria-pressed', id === map); node.disabled = !host; return node; }));

    const trouble = tag('p', 'trouble', box.querySelector('.trouble')?.textContent || ''), empty = seats.filter(p => !p).length;
    trouble.setAttribute('role', 'alert');
    const foot = tag('div', 'foot');
    const go = tag('div', 'start');
    if (!host) go.append(tag('p', 'main off', '等房主开局'));
    else if (sat < 2) go.append(button('main', '开局，电脑补 3 位', () => act('start', 'fill')));
    else {
      go.append(button('main', empty ? (sat === 2 ? '两' : '三') + '家开打' : '开局', () => act('start', 'as is')));
      if (empty) go.append(button('plain', '电脑补满', () => act('start', 'fill')));
    }
    const set = tag('div', 'set');
    set.append(land, long);
    foot.append(set, go);
    const side = tag('div', 'choose');
    side.append(pick, bio);
    page.append(head, row, side, trouble, foot);
    box.replaceChildren(page);
  }
  async function copy(node) {
    const local = /^(localhost|127\.|\[::1)/.test(location.hostname), url = (local && addresses[0]?.origin || location.origin) + link();
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch {
      const field = Object.assign(tag('textarea'), { value: url });
      field.style.cssText = 'position:fixed;opacity:0';
      document.body.append(field);
      field.select();
      ok = document.execCommand('copy');
      field.remove();
    }
    node.textContent = ok ? '已复制' : '复制不了，念房号吧';
    setTimeout(() => { node.textContent = '复制链接'; }, 2000);
  }

  paint = menu;
  menu();
  if (/^[0-9]{4}$/.test(params.get('room'))) {
    if (store.get('nickname')) go({ how: 'code', code: params.get('room') });
    else complain('起个昵称，再点“进房间”');
  }
  return entered;
}
