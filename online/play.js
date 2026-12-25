// 麻将、掼蛋、唬牌的牌桌页面。规则在 design/src/，这里只管把局面摆上桌、接收操作。
import { pictures } from './toy.js';
import { Table } from './table3d.js';
import * as faces from './faces.js';
import { Mahjong, Guandan, Bluff } from './logic.js';

const kind = new URLSearchParams(location.search).get('game');
const el = id => document.getElementById(id);
const animals = ['bear', 'panda', 'rabbit', 'fox'];
const tag = (name, className = '', text = '') => {
  const node = document.createElement(name);
  node.className = className;
  node.textContent = text;
  return node;
};
const isTall = () => innerHeight > innerWidth;
let table, game;

// 四家在桌边的位置：0 自己，1 右手下家，2 对家，3 左手上家
function seatAt(k) {
  const [w, d] = table.shape;
  return [[0, d / 2 + 2], [w / 2 + 1.5, 0], [0, -d / 2 - 1.5], [-w / 2 - 1.5, 0]][k];
}
// 名牌是网页元素，大小固定；换算成桌上占多大一块，给它留出空位，不压牌。
function labelSize() {
  const [x0, y0] = table.project(0, 0), [x1] = table.project(1, 0), [, y1] = table.project(0, 1);
  return [124 / (x1 - x0), 50 / (y1 - y0)];
}
const labels = [];
function label(k, x, z, { name, note, count, active, speech, warn }) {
  let node = labels[k];
  if (!node) {
    node = labels[k] = tag('div', 'seat');
    const face = tag('img');
    face.src = pictures().faces[animals[k]];
    face.alt = '';
    node.append(face, tag('b'), tag('span'), tag('em'));
    el('labels').append(node);
  }
  node.children[1].textContent = name;
  node.children[2].textContent = [count, note].filter(Boolean).join(' · ');
  node.children[3].textContent = speech || '';
  node.classList.toggle('active', !!active);
  node.classList.toggle('warn', !!warn);
  const half = node.offsetWidth / 2 + 6;
  const [px, py] = table.project(x, z);
  node.style.left = Math.max(half, Math.min(innerWidth - half, px)) + 'px';
  node.style.top = py + 'px';
}
function buttons(list) {
  el('acts').replaceChildren(...list.map(({ text, go, look = '' }) => {
    const node = tag('button', look, text);
    node.type = 'button';
    node.disabled = !go;
    if (go) node.onclick = go;
    return node;
  }));
}
function finish(over, again) {
  const panel = el('over');
  panel.hidden = !over;
  if (!over) return;
  const card = tag('div', 'card ' + (over.good ? 'good' : ''));
  card.append(tag('h1', '', over.title), tag('p', '', over.text));
  if (over.cards) {
    const row = tag('div', 'row');
    row.append(...over.cards.map(face => {
      const image = tag('img', kind === 'mahjong' ? 'tile' : 'poker');
      image.src = faces.url(face);
      image.alt = '';
      return image;
    }));
    card.append(row);
  }
  if (over.tally) {
    const list = tag('ul');
    over.tally.forEach(([k, name, value]) => {
      const row = tag('li'), face = tag('img');
      face.src = pictures().faces[animals[k]];
      face.alt = '';
      row.append(face, tag('b', '', name), tag('span', '', value));
      list.append(row);
    });
    card.append(list);
  }
  const next = tag('button', 'main', over.next || '再来一局');
  next.onclick = again;
  card.append(next);
  panel.replaceChildren(card);
}

// ============ 麻将 ============
const mahjong = {
  title: '福州麻将',
  rules: ['先凑齐 5 组（三张连着或三张一样）加一对的人胡。', '每局翻一张金，金能当任何牌，但不能拿来吃碰。',
    '上家打的可以吃，谁打的都可以碰。', '点一下手牌抬起，再点一下或往上划就打出。', '带“听”字的牌，打掉它就差一张胡。', '还没做的：杠、补花、抢金和算分。'],
  create() {
    const g = new Mahjong({});
    g.deal();
    return g;
  },
  shape(aspect) { return isTall() ? [8, Math.max(8.9, Math.min(10.6, 8.9 * aspect))] : [Math.max(11.4, Math.min(15, 8.6 / aspect / 1.05)), 8.6]; },
  waitsOf(rest) {
    const key = rest.join();
    if (this.memo?.key !== key) this.memo = { key, list: game.waits(rest) };
    return this.memo.list;
  },
  ready(s) {
    const key = s.hand.join() + s.phase;
    if (this.readyKey !== key) {
      this.readyKey = key;
      this.readySet = new Set();
      if (s.phase === 'discard') {
        for (const code of new Set(s.hand)) {
          const i = s.hand.indexOf(code);
          if (code !== game.GOLD && game.waits(s.hand.filter((_, k) => k !== i)).length) this.readySet.add(code);
        }
      }
    }
    return this.readySet;
  },
  render(s) {
    const [w, d] = table.shape, [tw, th] = [.77, 1.03], gold = game.GOLD;
    const tile = code => faces.mahjong(code, code === gold);
    const list = [], picked = s.sel >= 0 ? s.hand[s.sel] : '';
    const [labelW, labelH] = labelSize();
    // 对家的名牌在他那排牌的左边；左右两家的名牌在各自牌的上方。
    const wide = Math.min(9, Math.floor((w - .8) / tw)), upper = Math.min(9, Math.floor((w - labelW - .7) / tw));
    const left = -(upper * tw + labelW + .2) / 2, top = -d / 2 + .75, names = top + th * 1.5 + labelH / 2 + .05;
    const middle = names + labelH / 2 + th / 2, bottom = d / 2 - th * 1.5 - .1;
    // 每家打出的牌都正着摆，不用歪头看；刚打出的那张放大、跳动。
    // 左右两家地方窄，打得多了就整片缩小一点。
    const river = (k, x0, z0, columns, room) => {
      const tiles = s.last && s.from === k ? [...s.pools[k], s.last] : s.pools[k];
      let zoom = 1;
      if (room) {
        columns = Math.floor(room / tw);
        if (tiles.length > columns * 2) [zoom, columns] = [.74, Math.floor(room / tw / .74)];
      }
      tiles.forEach((code, i) => {
        const fresh = s.last && s.from === k && i === tiles.length - 1;
        list.push({
          id: k + '-' + i, face: tile(code), gold: code === gold, x: x0 + (i % columns) * tw * zoom, z: z0 + Math.floor(i / columns) * th * zoom,
          from: seatAt(k), glow: fresh && s.phase !== 'over' || code === picked, scale: (fresh ? 1.3 : 1) * zoom, y: fresh ? .25 : 0
        });
      });
    };
    river(2, left + labelW + .2 + tw / 2, top, upper);
    river(3, -w / 2 + .6, middle, 0, w / 2 - .6);
    river(1, .55, middle, 0, w / 2 - .6);
    river(0, -(wide - 1) * tw / 2, bottom, wide);
    // 别人吃碰的牌缩小摆在名字旁边
    const melds = (k, x, z) => (s.sets?.[k] || []).flat().slice(0, 15).forEach((code, i) => list.push({
      id: 'm' + k + '-' + i, face: tile(code), x: x + (i % 6) * .43 + Math.floor(i % 6 / 3) * .12, z: z + Math.floor(i / 6) * .58, scale: .55, from: seatAt(k)
    }));
    melds(2, left + .3, top + labelH / 2 + .2);
    melds(3, -w / 2 + .5, middle + th * 2 - .12);
    melds(1, .5, middle + th * 2 - .12);
    table.place(list);

    const tally = game.tally || [0, 0, 0, 0];
    const who = (k, x, z) => label(k, x, z, {
      name: game.NAME[k], count: s.rivals ? s.rivals[k].length + ' 张' : '', note: tally[k] ? '胜 ' + tally[k] : '',
      active: s.turn === k && s.phase !== 'over', speech: s.note?.startsWith(game.NAME[k]) ? s.note.slice(game.NAME[k].length) : ''
    });
    who(2, left + labelW / 2, top - .05);
    who(3, -w / 2 + labelW / 2 + .2, names);
    who(1, .2 + labelW / 2, names);

    const status = el('status');
    status.replaceChildren('金');
    const mark = tag('img', 'tile');
    mark.src = faces.url(faces.mahjong(gold, true));
    mark.alt = game.face(gold).name;
    status.append(mark, '剩 ' + s.wall.length + ' 张');

    const view = game.view({ mine: 0, side: 0, top: 0 });
    const claiming = s.phase === 'claim';
    el('say').textContent = s.phase === 'wait' && s.from >= 0 && s.last && !s.note ? game.NAME[s.from] + '打出' + game.face(s.last).name : view.ask === '再点一次也能打出' ? '打出' + game.face(s.hand[s.sel]).name + '？' : view.ask;
    el('say').classList.toggle('call', claiming || s.phase === 'zimo');
    buttons(s.phase === 'over' ? [] : view.acts.map((a, i, all) => ({ text: a.t, go: a.go, look: i === all.length - 1 || a.t === '胡' ? 'main' : a.t === '过' ? '' : 'second' })));

    const extra = el('extra');
    extra.replaceChildren();
    if (s.melds.length) {
      const mine = tag('div', 'melds');
      mine.append(...s.melds.map(set => {
        const group = tag('span');
        group.append(...set.map(code => {
          const image = tag('img', 'tile');
          image.src = faces.url(tile(code));
          image.alt = game.face(code).name;
          return image;
        }));
        return group;
      }));
      extra.append(mine);
    }
    if (s.phase === 'discard' && s.sel >= 0) {
      const waits = this.waitsOf(s.hand.filter((_, i) => i !== s.sel));
      if (waits.length) {
        const seen = [...s.hand, ...s.melds.flat(), ...(s.sets || []).flat(2), ...s.pools.flat()];
        const row = tag('div', 'waits');
        row.append(tag('b', '', '听'));
        waits.slice(0, 9).forEach(code => {
          const one = tag('span'), image = tag('img', 'tile');
          image.src = faces.url(tile(code));
          image.alt = game.face(code).name;
          one.append(image, tag('i', '', String(Math.max(0, 4 - seen.filter(c => c === code).length))));
          row.append(one);
        });
        if (waits.length > 9) row.append(tag('b', '', '等 ' + waits.length + ' 种'));
        extra.append(row);
      }
    }

    // 手牌
    const order = s.hand.map((code, i) => ({ code, i }));
    const rank = code => code === gold ? -1 : game.KIND.indexOf(code);
    const fresh = s.drawn ? order.pop() : null;
    order.sort((a, b) => rank(a.code) - rank(b.code));
    if (fresh) order.push(fresh);
    const rows = isTall() && order.length > 9 ? 2 : 1, per = Math.ceil(order.length / rows);
    const claims = claiming ? game.claims() : null;
    const useful = code => claims && (claims.peng && !s.chi ? code === s.last : claims.chi.some(p => p.includes(code)));
    const ready = this.ready(s);
    const hand = el('hand');
    hand.className = 'tiles';
    hand.style.setProperty('--w', Math.min(rows === 2 ? 56 : 62, (Math.min(innerWidth, 1100) - 20 - (fresh ? 10 : 0)) / per - 3) + 'px');
    hand.replaceChildren(...Array.from({ length: rows }, (_, r) => {
      const row = tag('div');
      row.append(...order.slice(r * per, (r + 1) * per).map(({ code, i }) => {
        const node = tag('button', 'tile' + (code === gold ? ' gold' : '') + (s.sel === i ? ' up' : '') + (useful(code) ? ' use' : '') + (fresh?.i === i ? ' fresh' : ''));
        node.type = 'button';
        node.style.backgroundImage = 'url(' + faces.url(tile(code)) + ')';
        node.setAttribute('aria-label', game.face(code).name + (ready.has(code) ? '，打出后听牌' : ''));
        if (ready.has(code)) node.append(tag('i', '', '听'));
        let start;
        node.onpointerdown = event => { start = event.clientY; };
        node.onpointerup = event => {
          if (!['discard', 'zimo'].includes(game.state.phase)) return;
          if (start - event.clientY > 36) game.throwOut(i);
          else game.tap(i);
          start = undefined;
        };
        node.onclick = event => { if (!event.detail) game.tap(i); };
        return node;
      }));
      return row;
    }));

    finish(s.phase === 'over' && {
      good: s.over.who === 0, title: s.over.big, text: s.over.text,
      cards: s.over.who == null ? null : [...(s.over.who ? s.sets[s.over.who] : s.melds).flat(), ...s.shown].map(tile),
      tally: [0, 1, 2, 3].map(k => [k, game.NAME[k], '胜 ' + tally[k]])
    }, () => game.deal());
  }
};

// ============ 掼蛋 ============
const guandan = {
  title: '掼蛋',
  rules: ['你和对家一伙，先出完牌的是头游。', '出牌要和上一手同类型、更大；炸弹能压任何普通牌。', '四张以上同点是炸弹，张数多的大。',
    '红桃级牌是逢人配，能当除王以外的任何牌。', '头游的一方升级：对家二游升 3 级，三游升 2 级，末游升 1 级。打过 A 赢整场。', '点牌或按住滑过去选牌，不会出就点“提示”。', '还没做的：进贡和还贡。'],
  create() {
    const g = new Guandan({});
    g.match();
    this.laid = {};
    return g;
  },
  shape(aspect) { return isTall() ? [8.2, Math.max(8.6, Math.min(10.4, 8.8 * aspect))] : [Math.max(10.6, Math.min(15, 8.2 / aspect / 1.05)), 8.2]; },
  render(s) {
    const [w, d] = table.shape, [, labelH] = labelSize(), names = -d / 2 + labelH * 1.5 + 2.05;
    // 记住这一圈每家出了什么，直到有人重新领出。
    if (!s.trick) this.laid = {};
    else if (this.laid.key !== s.trick.cards.join() + s.trick.by) {
      if (!this.laid.key) this.laid = {};
      this.laid.key = s.trick.cards.join() + s.trick.by;
      this.laid[s.trick.by] = s.trick.cards;
    }
    s.says.forEach((text, k) => { if (text === '不要') delete this.laid[k]; });
    const spots = [[0, d / 2 - 1, w - 1], [w / 4, names + labelH / 2 + .9, w / 2 - .35], [0, -d / 2 + labelH + 1.05, w - 1], [-w / 4, names + labelH / 2 + .9, w / 2 - .35]];
    const list = [];
    for (let k = 0; k < 4; k++) {
      const cards = this.laid[k];
      if (!cards) continue;
      const [x, z, room] = spots[k], best = s.trick?.by === k;
      const scale = best ? 1.32 : 1.1, step = Math.min(.8, (room - scale) / Math.max(1, cards.length - 1));
      const sorted = [...cards].sort((a, b) => game.val(game.rank(b)) - game.val(game.rank(a)));
      sorted.forEach((code, i) => list.push({
        id: k + '-' + i + this.laid[k].join(), face: faces.poker(code, game.wild), x: x + (i - (cards.length - 1) / 2) * step, z,
        y: i * .012, from: seatAt(k), wait: i * .12, scale, turn: (i % 3 - 1) * .02
      }));
    }
    table.place(list, s.trick ? null : seatAt(this.leader || 0));
    if (s.trick) this.leader = s.trick.by;

    const speech = k => s.out.includes(k) ? ['头游', '二游', '三游'][s.out.indexOf(k)] : s.says[k];
    const who = (k, x, z) => label(k, x, z, {
      name: game.NAME[k], count: s.out.includes(k) ? '' : '剩 ' + s.hands[k].length + ' 张', note: k === 2 ? '对家' : '',
      active: s.turn === k && !s.over, speech: speech(k), warn: s.hands[k].length > 0 && s.hands[k].length < 7
    });
    who(2, 0, -d / 2 + labelH / 2 + .1);
    who(3, -w / 4, names);
    who(1, w / 4, names);

    const level = i => game.ORDER[game.levels[i]];
    el('status').textContent = '打 ' + game.lv + '　我们 ' + level(0) + '　他们 ' + level(1);
    const view = game.view(0, false);
    el('say').textContent = view.said.replace(/出(?=\d)/, '出 ');
    el('say').classList.toggle('call', s.turn === 0 && !s.over);
    buttons(s.over ? [] : view.acts.map(a => a.bg === '#24488d' ? { text: a.t } : { text: a.t.replace(/^出/, '出 '), go: a.go, look: a.bg === '#c8232c' ? 'main' : 'second' }));
    el('extra').replaceChildren();

    const groups = new Map();
    s.hands[0].map((code, i) => ({ code, i }))
      .sort((a, b) => game.val(game.rank(b.code)) - game.val(game.rank(a.code)) || (a.code === game.wild) - (b.code === game.wild))
      .forEach(card => {
        const rank = game.rank(card.code);
        if (!groups.has(rank)) groups.set(rank, []);
        groups.get(rank).push(card);
      });
    const columns = [...groups.values()];
    // 屏幕矮就收成一行、左右叠着放，把高度让给牌桌。
    const short = isTall() && innerHeight < 740;
    const rows = isTall() && !short && columns.length > 8 ? 2 : 1, per = Math.ceil(columns.length / rows);
    const hand = el('hand');
    hand.className = 'cards';
    const span = Math.min(innerWidth, 1180) - 18;
    const width = short ? 54 : Math.min(rows === 2 ? 58 : 66, span / Math.max(7, per) - 4);
    hand.style.setProperty('--w', width + 'px');
    hand.style.setProperty('--lap', Math.min(4, (span - width) / Math.max(1, per - 1) - width) + 'px');
    hand.replaceChildren(...Array.from({ length: rows }, (_, r) => {
      const row = tag('div');
      row.append(...columns.slice(r * per, (r + 1) * per).map(cards => {
        const column = tag('div', 'column');
        column.style.setProperty('--n', cards.length);
        column.append(...cards.map(({ code, i }) => {
          const node = tag('button', 'poker' + (s.sel.includes(i) ? ' up' : ''));
          node.type = 'button';
          node.dataset.i = i;
          node.style.backgroundImage = 'url(' + faces.url(faces.poker(code, game.wild)) + ')';
          node.setAttribute('aria-label', game.card(code).name);
          node.setAttribute('aria-pressed', String(s.sel.includes(i)));
          return node;
        }));
        return column;
      }));
      return row;
    }));
    finish(s.over && {
      good: s.over.us, title: s.over.big, text: s.over.text, next: s.over.won ? '再打一场' : '下一副',
      tally: [...s.out, ...[0, 1, 2, 3].filter(k => !s.out.includes(k))].map((k, i) => [k, game.NAME[k], ['头游', '二游', '三游', '末游'][i]])
    }, () => game.again());
  }
};

// ============ 唬牌 ============
const bluff = {
  title: '唬牌',
  rules: ['轮流扣牌报点数，一圈里大家都得报同一个点数。', '可以说真话，也可以掺假；手里没有也能硬说有。', '不信就掀开：有假，出牌的人收走整堆；全真，掀的人收走整堆。', '先出完手牌的人赢。'],
  create() {
    const g = new Bluff({});
    g.again();
    return g;
  },
  shape(aspect) { return isTall() ? [7.8, Math.max(7, Math.min(9.6, 8.2 * aspect))] : [Math.max(10.4, Math.min(15, 7.6 / aspect / 1.05)), 7.6]; },
  render(s) {
    const [w, d] = table.shape, [, labelH] = labelSize(), list = [];
    const hash = text => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) / 997;
    const claimed = s.laid.length, open = s.phase === 'open';
    // 真的有几张就堆几张；刚扣下的单独摆在牌堆前面。
    s.pile.forEach((code, i) => {
      const fresh = i >= s.pile.length - claimed, n = i - (s.pile.length - claimed);
      list.push(fresh ? {
        id: code, face: faces.poker(code), down: !open, x: (n - (claimed - 1) / 2) * 1.32, z: d / 2 - 1.15, scale: 1.3,
        y: .02, from: seatAt(s.by), wait: n * .15, glow: open && game.rk(code) !== s.rank
      } : {
        id: code, face: faces.poker(code), down: true, x: (hash(code) - .5) * 1.7, z: -.15 + (hash(code + 'z') - .5) * .9, y: i * .036, scale: 1.1,
        turn: (hash(code + 't') - .5) * 2.4
      });
    });
    // 对手手里还有几张，就在他面前排几张。
    const fan = (k, x, z, room) => {
      const n = s.hands[k].length, step = Math.min(.32, room / Math.max(1, n - 1));
      s.hands[k].forEach((code, i) => list.push({ id: code, face: faces.poker(code), down: true, x: x + (i - (n - 1) / 2) * step, z, y: i * .008, scale: .56, from: [0, 0] }));
    };
    fan(2, 0, -d / 2 + labelH + .55, w - 2.4);
    fan(3, -w / 2 + 1.35, -.2, 1.5);
    fan(1, w / 2 - 1.35, -.2, 1.5);
    table.place(list, s.loser >= 0 ? seatAt(s.loser) : [0, 0]);

    const view = game.renderVals();
    const speaking = s.phase === 'play' ? 0 : s.by >= 0 && !s.note ? s.by : s.turn;
    const who = (k, x, z) => label(k, x, z, {
      name: game.NAME[k], count: s.hands[k].length + ' 张', active: speaking === k && s.phase !== 'over',
      speech: s.by === k && claimed ? game.CN[claimed] + '张 ' + s.rank : s.note === game.NAME[k] + '不跟' ? '不跟' : '', warn: s.hands[k].length < 4
    });
    who(2, 0, -d / 2 + labelH / 2 + .1);
    who(3, -w / 2 + 1.35, -.65 - labelH / 2);
    who(1, w / 2 - 1.35, -.65 - labelH / 2);
    const count = el('pile') || el('labels').appendChild(Object.assign(tag('div'), { id: 'pile' }));
    count.hidden = !s.pile.length;
    count.textContent = '桌上 ' + s.pile.length + ' 张';
    const [px, py] = table.project(0, -.15, table.top + s.pile.length * .036);
    count.style.left = px + 'px';
    count.style.top = py + 'px';

    el('status').textContent = s.rank ? '这一圈都报 ' + s.rank : '新的一圈';
    const mine = s.hands[0].filter(code => game.rk(code) === s.rank).length;
    el('say').textContent = {
      ask: game.NAME[s.by] + '说这是' + game.CN[claimed] + '张 ' + s.rank + '，你信吗？你手里有 ' + mine + ' 张',
      open: view.said + '，' + (s.fake ? '有假' : '全是真的') + '！' + s.pile.length + ' 张全归' + game.NAME[s.loser],
      play: s.by < 0 ? (s.sel.length ? '报哪个点数？' : '你起头：选一到四张扣下') : '跟着报 ' + s.rank + '，选几张扣下，真假随你',
      wait: s.note || (s.by === 0 ? '你说是' + game.CN[claimed] + '张 ' + s.rank + '，看有没有人掀' : s.by < 0 ? '等' + game.NAME[s.turn] + '起头' : '等' + game.NAME[s.turn])
    }[s.phase] || '';
    el('say').classList.toggle('call', ['ask', 'play', 'open'].includes(s.phase));
    buttons(s.phase === 'over' ? [] : view.acts.map(a => a.bg === '#3d1a59' ? { text: a.t } : { text: a.t, go: a.go, look: a.bg === '#512a6d' ? 'second' : 'main' }));

    const extra = el('extra');
    extra.replaceChildren();
    if (view.choosing) {
      const row = tag('div', 'ranks');
      row.append(...view.ranks.map(({ r, go, bg }) => {
        const node = tag('button', bg === '#ffe0cb' ? 'on' : '', r);
        node.type = 'button';
        node.onclick = go;
        return node;
      }));
      extra.append(row);
    }
    const cards = s.hands[0], rows = isTall() && cards.length > 13 ? 2 : 1, per = Math.ceil(cards.length / rows);
    const hand = el('hand');
    hand.className = 'fan';
    const width = Math.min(rows === 2 ? 58 : 74, innerWidth / 5.4);
    hand.style.setProperty('--w', width + 'px');
    hand.style.setProperty('--step', Math.min(width + 5, (Math.min(innerWidth, 900) - 20 - width) / Math.max(1, per - 1)) + 'px');
    hand.replaceChildren(...Array.from({ length: rows }, (_, r) => {
      const row = tag('div');
      row.append(...cards.slice(r * per, (r + 1) * per).map((code, n) => {
        const i = r * per + n, on = s.sel.includes(i);
        const node = tag('button', 'poker' + (on ? ' up' : '') + (game.rk(code) === s.rank ? ' use' : ''));
        node.type = 'button';
        node.style.backgroundImage = 'url(' + faces.url(faces.poker(code)) + ')';
        node.setAttribute('aria-label', game.card(code === '8h' ? '7h' : code).name.replace('7', code === '8h' ? '8' : '7'));
        node.setAttribute('aria-pressed', String(on));
        node.onclick = () => view.hand[i].tap();
        return node;
      }));
      return row;
    }));
    finish(s.phase === 'over' && {
      good: s.over === 0, title: s.over ? game.NAME[s.over] + '赢了' : '你赢了', text: s.over ? '下局多掀几次试试' : '牌全出完，没被掀翻',
      tally: [0, 1, 2, 3].sort((a, b) => s.hands[a].length - s.hands[b].length).map(k => [k, game.NAME[k], '剩 ' + s.hands[k].length + ' 张'])
    }, () => game.again());
  }
};

// 掼蛋按住滑动连选：滑过的牌都跟第一张一样选上或放下。
function swipe() {
  let mode, seen;
  const hit = event => {
    const node = document.elementFromPoint(event.clientX, event.clientY)?.closest('#hand .poker');
    if (!node || game.state.turn !== 0 || game.state.over) return;
    const i = +node.dataset.i, { sel } = game.state;
    if (mode === undefined) mode = !sel.includes(i);
    if (seen.has(i)) return;
    seen.add(i);
    if (sel.includes(i) === mode) return;
    game.tip = -1;
    game.setState({ sel: mode ? [...sel, i] : sel.filter(k => k !== i) });
  };
  el('hand').addEventListener('pointerdown', event => {
    mode = undefined;
    seen = new Set();
    hit(event);
    el('hand').releasePointerCapture?.(event.pointerId);
  });
  addEventListener('pointermove', event => { if (seen) hit(event); });
  addEventListener('pointerup', () => { seen = null; });
  addEventListener('pointercancel', () => { seen = null; });
  el('hand').addEventListener('click', event => {
    const node = event.target.closest('.poker');
    if (event.detail || !node) return;
    seen = new Set();
    mode = undefined;
    const box = node.getBoundingClientRect();
    hit({ clientX: box.x + box.width / 2, clientY: box.y + 8 });
    seen = null;
  });
}

const screens = { mahjong, guandan, bluff };
const screen = screens[kind];
if (!screen) location.replace('/');
else {
  document.title = screen.title + ' · 凑一桌';
  document.body.dataset.game = kind;
  el('rules').querySelector('h2').textContent = screen.title;
  el('rules').querySelector('ul').replaceChildren(...screen.rules.map(text => tag('li', '', text)));
  el('help').onclick = () => el('rules').showModal();
  await faces.ready();
  table = new Table(el('stage'), el('table'), kind);
  game = screen.create();
  let queued = false, wasMine = false;
  const render = () => {
    queued = false;
    const box = el('table').getBoundingClientRect();
    table.setShape(...screen.shape(box.height / box.width));
    screen.render(game.state);
    const mine = !el('say').classList.contains('call') ? false : true;
    if (mine && !wasMine && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(25);
    wasMine = mine;
  };
  const update = () => {
    if (queued) return;
    queued = true;
    queueMicrotask(render);
  };
  game.changed = update;
  table.onfit = update;
  if (kind === 'guandan') swipe();
  render();
  window.__play = { game, table };
}
