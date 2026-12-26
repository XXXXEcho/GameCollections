// 麻将、掼蛋、唬牌怎么开局：匹配对手、和朋友一桌、自己练。联机时局面由服务器算，这里收局面、发操作。
import { portrait } from './portraits.js';
import { sound } from './sound.js';

const el = id => document.getElementById(id);
const tag = (name, className = '', text = '') => {
  const node = document.createElement(name);
  node.className = className;
  node.textContent = text;
  return node;
};
const button = (look, text, go) => Object.assign(tag('button', look, text), { type: 'button', onclick: go });
const face = (person, look) => {
  const node = tag('div', 'pic');
  node.innerHTML = portrait(person, look);
  return node;
};
const store = {
  get: name => { try { return localStorage.getItem('gamecollections.' + name) || ''; } catch { return ''; } },
  set: (name, value) => { try { localStorage.setItem('gamecollections.' + name, value); } catch {} }
};
function token() {
  let id = store.get('seat');
  if (!/^[a-f0-9]{32}$/.test(id)) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    store.set('seat', id);
  }
  return id;
}
// 不管服务器给你哪张脸，自己看自己总是小熊
const swapFace = mine => person => person === mine ? 0 : person === 0 ? mine : person;

// 内容没变的部分沿用旧对象，牌桌才知道哪些真的变了
function reuse(old, next) {
  if (old === next || typeof old !== 'object' || typeof next !== 'object' || !old || !next || Array.isArray(old) !== Array.isArray(next)) return next;
  const keys = Object.keys(next);
  let same = keys.length === Object.keys(old).length;
  const out = Array.isArray(next) ? [] : {};
  for (const key of keys) {
    out[key] = reuse(old[key], next[key]);
    if (out[key] !== old[key]) same = false;
  }
  return same ? old : out;
}

export class Session {
  constructor(kind) {
    this.kind = kind;
    this.view = null;
  }
  async open() {
    const { io } = await import('/socket.io/socket.io.esm.min.js');
    this.socket = io('/cards', { autoConnect: false, transports: ['websocket', 'polling'] });
    this.socket.on('view', view => {
      this.view = view;
      this.onview?.(view);
    });
    this.socket.on('chat', message => this.onchat?.(message));
    this.socket.on('connect', () => { if (this.code) this.enter({ how: 'code', code: this.code }).then(({ error }) => error && this.lost(error)); });
    this.socket.on('disconnect', reason => {
      if (this.left) return;
      if (reason === 'io server disconnect') this.lost('你在别的页面打开了这桌');
      else strip('断线了，正在接回座位…');
    });
    this.socket.connect();
    await new Promise((ok, no) => {
      this.socket.once('connect', ok);
      setTimeout(() => no(new Error('连不上服务器，检查一下网络')), 8000);
    });
  }
  async enter(where) {
    const reply = await this.socket.timeout(8000).emitWithAck('enter', { kind: this.kind, token: token(), name: store.get('nickname'), ...where }).catch(() => ({ error: '服务器没回应，再试一次' }));
    if (reply.ok) {
      this.code = reply.code;
      this.addresses = reply.addresses;
      strip('');
    }
    return reply;
  }
  async do(type, data) {
    const reply = await this.socket.timeout(8000).emitWithAck('do', type, data).catch(() => ({ error: '网络慢，再点一次' }));
    if (reply.error) this.onerror?.(reply.error);
    return reply;
  }
  lost(text) {
    this.left = true;
    this.socket.disconnect();
    strip(text, ['回大厅', () => location.replace('/')], ['重新进', () => location.reload()]);
  }
  async leave() {
    this.left = true;
    await this.do('leave');
    this.socket.disconnect();
    location.replace('/');
  }
  // 倒计时还剩几秒；没有限时就返回空
  secondsFor(seat) {
    const { view } = this;
    return view?.waiting?.includes(seat) && this.deadline ? Math.max(0, Math.ceil((this.deadline - performance.now()) / 1000)) : null;
  }
  // 座位上那位的状态，写在名字旁边
  mark(seat) {
    const p = this.view?.seats[seat];
    return !p || p.face < 0 ? '' : p.bot ? '人机' : !p.online ? '掉线' : p.away ? '托管' : '';
  }

  // 让规则那一套只当“看局面、想主意”用，真正走牌都发给服务器
  drive(game) {
    this.game = game;
    game.online = this;
    game.order = (kind, data) => {
      if (this.sent) return false;
      this.sent = true;
      this.do('order', { kind, data }).then(() => { this.sent = false; });
      return true;
    };
    game.standUp = () => this.do('stand');
    game.sitDown = () => this.do('sit');
    game.watch = k => this.do('watch', k);
    game.again = game.deal = () => this.do('next');
    this.onview = view => this.take(view);
    this.take(this.view);
    addEventListener('pointerdown', () => { if (this.view.seats[this.view.seat]?.away) this.do('back'); }, true);
    return game;
  }
  take(view) {
    const { game } = this, was = game.state, moved = game.me !== view.eye, show = swapFace(view.face);
    this.deadline = view.left ? performance.now() + view.left : 0;
    this.sent = false;
    Object.assign(game, view.meta);
    game.me = view.eye;
    game.auto = view.seat < 0;
    game.folk = view.seats.map(p => p.face < 0 ? -1 : show(p.face));
    game.NAME = view.seats.map(p => p.you ? '你' : p.name);
    game.guest = game.auto ? 0 : -1;
    game.vacant = view.home;
    game.own = view.home >= 0;
    game.queued = view.queued;
    game.paid = view.meta.paid ? { [view.eye]: true } : {};
    if (this.deals !== view.meta.deals) {
      this.deals = view.meta.deals;
      game.locks = [];
    }
    const next = reuse(was, { ...view.state, sel: was.sel, fresh: '' }), mine = next.hands[view.eye], same = !moved && mine === was.hands[view.eye];
    const state = { ...next };
    if (this.kind === 'mahjong') {
      state.fresh = view.state.fresh;
      state.sel = same && !game.auto && view.state.phase === 'discard' ? was.sel : -1;
      state.chi = !!was.chi && view.state.phase === 'claim' && !!view.state.can?.chi.length;
    } else if (this.kind === 'bluff') {
      const ready = same && !game.auto && next.phase === 'play' && was.phase === 'play';
      state.sel = ready ? was.sel : [];
      state.claim = ready ? was.claim : '';
    } else {
      // 桌上的牌变了，上一次的提示就作废；自己刚走完一手，选着的也放下
      const acted = was.turn === view.eye && next.turn !== view.eye;
      state.sel = same && !acted && !game.auto ? was.sel : [];
      if (!same || was.trick !== next.trick || was.turn !== next.turn) game.tip = -1;
      // 进贡还贡收到的那张标个“新”
      const old = [...(was.hands[view.eye] || [])], gained = moved ? [] : mine.filter(code => { const i = old.indexOf(code); return i < 0 || !old.splice(i, 1); });
      state.fresh = gained.length === 1 ? gained[0] : same ? was.fresh : '';
      game.state = state;
      const owed = game.choices();
      if (owed && !state.sel.length) state.sel = [mine.indexOf(state.tribute.step === 'give' ? owed[0] : game.spare(view.eye))];
    }
    game.setState(state);
    const away = view.seats[view.seat]?.away;
    strip(away ? '托管中，人机在替你打。点一下屏幕，自己接着打' : '');
  }
}

// 贴着顶上的一条提示
function strip(text, ...choices) {
  el('strip')?.remove();
  if (!text) return;
  const node = tag('div', '', text);
  node.id = 'strip';
  node.setAttribute('role', 'status');
  node.append(...choices.map(([words, go]) => button('', words, go)));
  document.body.append(node);
}

// 进游戏先问怎么玩。返回空就是自己练，否则返回一桌已经开打的牌局
export async function together(kind, title) {
  const params = new URLSearchParams(location.search), home = '/play?game=' + kind;
  if (params.has('solo')) return null;
  const gate = tag('section');
  gate.id = 'gate';
  document.body.append(gate);
  const session = new Session(kind);
  let busy = false;

  return new Promise(done => {
    const close = result => {
      gate.remove();
      done(result);
    };
    const complain = text => {
      const node = gate.querySelector('.trouble');
      if (node) node.textContent = text;
    };
    async function go(where) {
      const input = gate.querySelector('#nick'), name = (input ? input.value : store.get('nickname')).trim();
      if (!name) {
        complain('先起个昵称，别人好认你');
        return input?.focus();
      }
      if (busy) return;
      busy = true;
      sound('tap');
      store.set('nickname', name);
      gate.classList.add('busy');
      try {
        if (!session.socket) await session.open();
        const reply = await session.enter(where);
        if (reply.error) throw new Error(reply.error);
        if (reply.kind !== kind) return location.replace('/play?game=' + reply.kind + '&room=' + reply.code);
        history.replaceState(null, '', home + '&room=' + reply.code);
        began = performance.now();
        session.onview = waiting;
        if (session.view) waiting(session.view);
      } catch (error) {
        if (!session.code) session.socket?.connected || (session.socket = null);
        if (where.how === 'code') menu();
        complain(error.message);
      } finally {
        busy = false;
        gate.classList.remove('busy');
      }
    }

    // ---- 第一屏：三种玩法 ----
    function menu() {
      const box = tag('div', 'menu'), nick = tag('label', 'nick'), input = Object.assign(tag('input'), { id: 'nick', maxLength: 12, placeholder: '你的昵称', value: store.get('nickname'), autocomplete: 'nickname' });
      input.setAttribute('aria-label', '你的昵称');
      nick.append(face(0), input);
      const option = (look, people, name, note, act) => {
        const node = button('way ' + look, '', act), faces = tag('span', 'faces'), text = tag('span', 'words');
        faces.append(...people.map(p => face(p, 'glad')));
        text.append(tag('b', '', name), tag('small', '', note));
        node.append(faces, text);
        return node;
      };
      const form = tag('form', 'code'), code = Object.assign(tag('input'), { inputMode: 'numeric', pattern: '[0-9]{4}', maxLength: 4, placeholder: '四位房号', required: true, autocomplete: 'off' });
      code.setAttribute('aria-label', '四位房号');
      form.append(code, Object.assign(tag('button', '', '进桌'), { type: 'submit' }));
      form.onsubmit = event => {
        event.preventDefault();
        go({ how: 'code', code: code.value });
      };
      const trouble = tag('p', 'trouble');
      trouble.setAttribute('role', 'alert');
      box.append(tag('h1', '', title), nick, trouble,
        option('match', [1, 2, 3], '匹配对手', '凑够四个真人就开，人不够可以补人机', () => go({ how: 'match' })),
        option('room', [4, 0], '和朋友一桌', '开一桌，把房号发给他们，空位可以加人机', () => go({ how: 'new' })),
        option('solo', [0], '自己练', '三家都是人机，马上开', () => {
          history.replaceState(null, '', home + '&solo=1');
          session.socket?.disconnect();
          close(null);
        }), form);
      // iPhone 的浏览器收不起地址栏，横屏会少一截；从主屏幕打开就没有
      const ua = navigator.userAgent;
      if (/iPhone/.test(ua) && !navigator.standalone && !/MicroMessenger/i.test(ua)) box.append(tag('p', 'tip', '想要全屏：点浏览器的“分享”，选“添加到主屏幕”，以后从桌面图标打开'));
      gate.replaceChildren(box);
    }

    // ---- 第二屏：等人 ----
    let began = 0;
    setInterval(() => {
      const node = gate.querySelector('.since');
      if (!node) return;
      const s = Math.floor((performance.now() - began) / 1000);
      node.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    }, 250);
    function waiting(view) {
      if (view.state) return close(session);
      const { seats, open, host, seat } = view, people = seats.filter(p => p && !p.bot), box = tag('div', 'waiting'), show = swapFace(view.face);
      const ring = tag('div', 'ring4'), base = Math.max(0, seat);
      for (let d = 0; d < 4; d++) {
        const k = (base + d) % 4, p = seats[k], node = tag('div', 'spot s' + d + (kind === 'guandan' ? d % 2 ? ' them' : ' us' : '') + (p ? '' : ' none'));
        node.append(face(p ? show(p.face) : -1, p && (p.agree || p.bot) ? 'glad' : 'calm'), tag('b', '', p ? p.you ? '你' : p.name : open ? '等人来' : '空位'));
        if (p) node.append(tag('small', '', !p.online ? '掉线' : p.bot ? '人机' : p.agree ? '同意补人机' : p.host && !open ? '桌主' : kind === 'guandan' && d === 2 ? '你的队友' : ''));
        const tools = tag('div', 'tools');
        if (!p && !open) tools.append(button('', '坐这', () => session.do('move', k)));
        if (!p && !open && host) tools.append(button('', '加人机', () => session.do('addBot', k)));
        if (p?.bot && host) tools.append(button('', '请走', () => session.do('removeBot', k)));
        if (tools.childNodes.length) node.append(tools);
        ring.append(node);
      }
      const middle = tag('div', 'middle');
      if (open) middle.append(tag('small', '', people.length === 4 ? '人齐了' : '正在找人'), tag('strong', people.length === 4 ? '' : 'since', people.length === 4 ? '马上开' : '0:00'));
      else middle.append(tag('small', '', '房号'), tag('strong', '', view.code), button('copy', '复制链接', event => copy(event.currentTarget)));
      ring.append(middle);
      const acts = tag('div', 'acts'), note = tag('p', 'note'), empty = seats.filter(p => !p).length;
      if (open) {
        const mine = seats[seat]?.agree, yes = people.filter(p => p.agree).length;
        note.textContent = people.length === 4 ? '四个真人到齐' : people.length === 1 ? '现在就你一个人。不想等，点一下马上开' : mine ? '等别人也同意，' + yes + ' / ' + people.length : '在场的都点了，就用人机补齐开局' + (yes ? '，已有 ' + yes + ' 人点了' : '');
        if (people.length < 4) acts.append(button(mine ? 'plain' : 'main', mine ? '还是再等等' : '不等了，人机补齐', () => session.do('agree', !mine)));
      } else if (host) {
        note.textContent = empty ? '还空 ' + empty + ' 个位子，开局时由人机补上' : '四家齐了';
        acts.append(button('main', empty ? '开局，人机补齐' : '开局', () => session.do('start')));
      } else note.textContent = seat < 0 ? '四个位子都有人，你在观战席' : '等桌主开局';
      const trouble = tag('p', 'trouble');
      trouble.setAttribute('role', 'alert');
      session.onerror = complain;
      acts.append(button('plain', '离开', async () => {
        session.left = true;
        await session.do('leave');
        session.socket.disconnect();
        location.replace(home);
      }));
      box.append(tag('h1', '', title), ring, note, trouble, acts);
      gate.replaceChildren(box);
    }
    async function copy(node) {
      const local = /^(localhost|127\.|\[::1)/.test(location.hostname), link = (local && session.addresses?.[0]?.origin || location.origin) + home + '&room=' + session.code;
      let copied = false;
      try {
        await navigator.clipboard.writeText(link);
        copied = true;
      } catch {
        const field = Object.assign(tag('textarea'), { value: link });
        field.style.cssText = 'position:fixed;opacity:0';
        document.body.append(field);
        field.select();
        copied = document.execCommand('copy');
        field.remove();
      }
      node.textContent = copied ? '已复制' : link;
      if (copied) setTimeout(() => { node.textContent = '复制链接'; }, 2000);
    }

    const room = params.get('room');
    menu();
    if (/^[0-9]{4}$/.test(room)) {
      if (store.get('nickname')) go({ how: 'code', code: room });
      else {
        gate.querySelector('.code input').value = room;
        complain('起个昵称，再点“进桌”');
      }
    }
  });
}
