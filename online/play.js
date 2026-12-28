// 麻将、掼蛋、唬牌的牌桌页面。规则在 design/src/，这里只管把局面摆上桌、接收操作。
import { Table } from './table3d.js';
import * as faces from './faces.js';
import * as effects from './effects.js';
import { portrait } from './portraits.js';
import { together } from './together.js';
import './zoom.js';
import { makeChat } from './chat.js';
import { sound, soundButton, loadKit, loadVoice, play as cue, say } from './sound.js';
import { Mahjong, Guandan, Bluff } from './logic.js';

const kind = new URLSearchParams(location.search).get('game');
const el = id => document.getElementById(id);
const tag = (name, className = '', text = '') => {
  const node = document.createElement(name);
  node.className = className;
  node.textContent = text;
  return node;
};
const isTall = () => innerHeight > innerWidth;
// 刘海和底部横条占掉的边：--safe 下，--sl 左，--sr 右
const safeArea = (name = '--safe') => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
const sideArea = () => safeArea('--sl') + safeArea('--sr');
let table, game, chat, session = null;

// 画面总把 game.me 那家放在下方。规则里的座位号是固定的，画之前先转成“从下方数第几家”：0 下方，1 右手，2 对面，3 左手
const seatOf = k => ((game.me || 0) + k) % 4;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const placeOf = k => k >= 0 ? (k - (game.me || 0) + 4) % 4 : k;
const ended = () => kind === 'bluff' ? game.state.phase === 'over' : !!game.state.over;
const isEmpty = k => !!game.auto && !ended() && game.vacant === seatOf(k);
const nameOf = k => game.NAME[seatOf(k)];
const personAt = k => game.folk ? game.folk[seatOf(k)] : k;
const watching = () => !!game.auto;
const kept = new WeakMap();
// 同一份数据转一次就记住，没变的部分还是同一个对象，好判断哪里变了
function once(value, make) {
  if (!value) return value;
  const old = kept.get(value);
  const key = game.me + (game.auto ? 'watch' : '');
  if (old?.key === key) return old.out;
  const out = make(value);
  kept.set(value, { key, out });
  return out;
}
const spin = list => once(list, x => x.map((_, k) => x[seatOf(k)]));
function turned(state) {
  if (!game.folk) return state;
  return once(state, s => {
    const out = { ...s, turn: placeOf(s.turn) };
    for (const key of ['hands', 'sets', 'flowers', 'pools', 'calls', 'goldOut', 'says']) if (s[key]) out[key] = spin(s[key]);
    if (s.from !== undefined) out.from = placeOf(s.from);
    if (s.out) out.out = once(s.out, x => x.map(placeOf));
    if (s.trick) out.trick = once(s.trick, x => ({ ...x, by: placeOf(x.by) }));
    if (s.tribute) out.tribute = once(s.tribute, x => ({ ...x, givers: x.givers.map(placeOf), gifts: x.gifts.map(g => ({ ...g, from: placeOf(g.from), to: placeOf(g.to) })) }));
    if (kind === 'bluff') {
      for (const key of ['by', 'passed', 'lifter', 'loser']) if (s[key] >= 0) out[key] = placeOf(s[key]);
      out.doubt = once(s.doubt, x => x.map(placeOf));
      out.over = s.over === null ? null : placeOf(s.over);
      return out;
    }
    if (s.over) out.over = once(s.over, x => kind === 'mahjong' ? { ...x, who: x.who == null ? null : placeOf(x.who), from: placeOf(x.from ?? -1), dealer: placeOf(x.dealer), pays: spin(x.pays) }
      : { ...x, order: x.order.map(placeOf), us: !isRed(placeOf(x.order[0])), from: sides(x.from), to: sides(x.to) });
    return out;
  });
}
// 蓝红两队：坐着时自己这队是蓝的；观战时颜色跟着座位走，换人看也不变
const isRed = k => (watching() ? seatOf(k) : k) % 2 === 1;
const sides = pair => watching() ? pair : [pair[seatOf(0) % 2], pair[seatOf(1) % 2]];
const sideNames = () => watching() ? ['蓝队', '红队'] : ['我们', '他们'];
// 换头像或表情；没变就不动
function showFace(node, person, look = 'calm') {
  if (node.dataset.face === person + '/' + look) return;
  node.dataset.face = person + '/' + look;
  node.dataset.look = look;
  node.innerHTML = portrait(person, look);
}

// 四家在桌边的位置：0 自己，1 右手下家，2 对家，3 左手上家
function seatAt(k) {
  const [w, d] = table.shape;
  return [[0, d / 2 + 2], [w / 2 + 1.5, 0], [0, -d / 2 - 1.5], [-w / 2 - 1.5, 0]][k];
}
// 名牌是网页元素，大小固定；换算成桌上占多大一块，给它留出空位，不压牌。
function labelSize() {
  const [x0, y0] = table.project(0, 0), [x1] = table.project(1, 0), [, y1] = table.project(0, 1);
  return [124 / (x1 - x0), 50 / (y1 - y0), 1 / (x1 - x0), 1 / (y1 - y0)];
}
const labels = [];
function label(k, x, z, { name, note, count, active, speech, warn, badge, points, side, mood, look }) {
  let node = labels[k];
  if (!node) {
    node = labels[k] = tag('div', 'seat');
    const face = tag('div', 'pic');
    // 站着观战时，点谁就看谁的牌
    // 坐着时，点自己说话，点别人送东西
    node.onclick = () => game.auto ? game.watch(seatOf(k)) : chat?.open(k);
    node.tabIndex = 0;
    node.setAttribute('role', 'button');
    node.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); node.onclick(); } };
    node.append(face, tag('b'), tag('span'), tag('em'));
    if (k === 1) node.classList.add('east');
    if (side) node.classList.add('side', side);
    el('labels').append(node);
  }
  if (isEmpty(k)) [name, look] = ['空位', 'calm'];
  node.setAttribute('aria-label', game.auto ? '看' + name + '的牌' : k ? '送东西给' + name : '说点什么');
  if (kind !== 'guandan') showFace(node.firstChild, name === '空位' ? -1 : personAt(k), look);
  node.classList.toggle('mine', !!game.auto && k === 0);
  const mark = game.online?.mark(seatOf(k));
  node.children[1].replaceChildren(tag('bdi', 'who', name), ...(mark ? [tag('i', 'mark', mark)] : []), ...(badge ? [tag('i', '', badge)] : []), ...(points ? [tag('small', '', points)] : []));
  node.children[2].textContent = [count, note].filter(Boolean).join(side ? '\n' : ' · ');
  node.children[3].textContent = speech || '';
  // 表情一变就重新冒一次
  if (node.mood !== (mood || '')) {
    node.mood = mood || '';
    node.querySelector('.mood')?.remove();
    if (mood) node.append(tag('u', 'mood', mood));
  }
  node.classList.toggle('active', !!active);
  node.classList.toggle('warn', !!warn);
  const half = node.offsetWidth / 2 + 6;
  const [px, py] = table.project(x, z);
  node.style.left = Math.max(half, Math.min(innerWidth - half, px)) + 'px';
  node.style.top = py + 'px';
}
function buttons(list) {
  const old = [...el('acts').querySelectorAll('button')], keep = old.length === list.length;
  const nodes = list.map(({ text, go, look = '' }, i) => {
    // 按钮个数没变就沿用原来的，正按着的时候不会被换掉
    const node = keep ? old[i] : tag('button');
    if (node.className !== look) node.className = look;
    if (node.textContent !== text) node.textContent = text;
    node.type = 'button';
    node.disabled = !go;
    node.onclick = go || null;
    return node;
  });
  if (!keep) el('acts').replaceChildren(...nodes);
}
// 桌子中间打一行大字，自己消失。
function flash(text, good, spot) {
  el('flash')?.remove();
  if (!text) return;
  const node = tag('p', good ? 'good' : '', text), box = el('table').getBoundingClientRect();
  node.id = 'flash';
  node.style.left = box.left + box.width / 2 + 'px';
  node.style.top = (spot ?? box.top + box.height / 2) + 'px';
  node.onanimationend = () => node.remove();
  document.body.append(node);
}
// 掼蛋结算：绶带上写输赢，下面两队对阵，各亮名次和打到几。
const ribbon = `<svg viewBox="0 0 400 112" aria-hidden="true"><defs>
  <linearGradient id="band" x2="0" y2="1"><stop class="a"/><stop class="b" offset=".5"/><stop class="c" offset="1"/></linearGradient>
  <linearGradient id="tail" x2="0" y2="1"><stop class="d"/><stop class="e" offset="1"/></linearGradient></defs>
  <path fill="url(#tail)" d="M4 44 Q46 32 92 30 L92 92 Q46 95 4 108 L25 75Z M396 44 Q354 32 308 30 L308 92 Q354 95 396 108 L375 75Z"/>
  <path class="fold" d="M58 82 L92 78 L92 96Z M342 82 L308 78 L308 96Z"/>
  <path fill="url(#band)" d="M58 20 Q200 -4 342 20 L342 82 Q200 58 58 82Z"/>
  <path class="line" d="M62 27 Q200 3 338 27 M62 74 Q200 50 338 74"/></svg>`;
const crown = '<svg class="crown" viewBox="0 0 64 44" aria-hidden="true"><path d="M6 38 L2 12 L18 23 L32 3 L46 23 L62 12 L58 38Z" fill="#ffc933" stroke="#a85c00" stroke-width="3" stroke-linejoin="round"/><path d="M9 32h46" stroke="#fff3b0" stroke-width="3"/><circle cx="32" cy="22" r="4" fill="#ef4b3c"/></svg>';
const star = '<svg viewBox="0 0 48 46" aria-hidden="true"><path d="M24 3l6.4 13.4 14.7 2-10.700 10.200 2.600 14.600L24 36.200 11 43.200l2.600-14.600L2.900 18.400l14.700-2z"/></svg>';
function ending({ us, won, up, order, from, to }) {
  const box = tag('div', 'end ' + (us || watching() ? 'win' : 'lose')), top = tag('div', 'banner'), teams = tag('div', 'teams');
  const [ours, theirs] = sideNames(), title = tag('h1', '', won ? '打过 A' : watching() ? (us ? ours : theirs) + '赢' : us ? '赢了' : '输了');
  title.dataset.text = title.textContent;
  top.innerHTML = '<div class="stars">' + [2, 1, 3].map(n => `<i class="${n <= up ? 'lit' : ''}">${star}</i>`).join('') + '</div>' + ribbon;
  top.append(title);
  const side = us ? ours : theirs, stuck = !won && from[us ? 0 : 1] === 12;
  const why = won ? side + '赢下整场' : stuck ? 'A 没过，下副再打' : (up === 3 ? '双下，' : '') + side + '升 ' + up + ' 级';
  [0, 1].forEach(team => {
    const best = team === (us ? 0 : 1), panel = tag('section', (team ? 'them' : 'us') + (best ? ' best' : '')), pair = tag('div', 'pair');
    order.forEach((k, i) => {
      if (+isRed(k) !== team) return;
      const hero = tag('figure', 'hero place' + i), face = tag('div', 'pic');
      face.innerHTML = portrait(personAt(k), best ? 'glad' : 'sad');
      hero.append(face, tag('b', '', ['头游', '二游', '三游', '末游'][i]), tag('figcaption', '', nameOf(k)));
      if (!i) hero.insertAdjacentHTML('beforeend', crown);
      pair.append(hero);
    });
    const level = tag('div', 'level'), rose = to[team] > from[team];
    if (rose) level.append(tag('i', 'was', game.ORDER[from[team]]), tag('u'));
    else level.append(tag('small', '', won && best ? '打过' : '还打'));
    level.append(tag('i', 'now', game.ORDER[to[team]]));
    const road = tag('div', 'road');
    road.append(...game.ORDER.map((_, i) => tag('i', i > to[team] ? '' : i > from[team] ? 'new' : 'on')));
    road.style.setProperty('--at', to[team] / 12);
    panel.append(tag('h2', '', team ? theirs : ours), pair, level, road);
    teams.append(panel);
  });
  box.append(top, tag('p', 'why', why), teams);
  return box;
}
// 结算下面的按钮。观战时：有人起身才能坐下，没有空位就排队；不点的话过一会儿自己开始
function nexts(look, text, again) {
  const make = (name, words, go) => Object.assign(tag('button', name, words), { type: 'button', onclick: go });
  nexts.update = null;
  if (game.online) {
    const row = tag('div', 'choose'), note = tag('p', 'rise'), go = make(look, text, () => watching() ? game.sitDown() : again()), unit = kind === 'guandan' ? '下一副' : '下一局';
    row.append(note, go);
    nexts.update = () => {
      const { seats, seat, queued, spare } = game.online.view, here = seats.filter(p => p && !p.bot && p.face >= 0 && p.online && !p.away), done = here.filter(p => p.next).length;
      const said = seat >= 0 && seats[seat].next;
      note.textContent = watching() ? (queued ? spare ? unit + '你来换人机' : '四个位子都有真人，你在排队' : spare ? '有人机的位子，坐下就换你打' : '四个位子都有真人')
        : here.length > 1 ? (said ? '等其他人，' : '') + done + ' / ' + here.length + ' 人好了' : '';
      go.textContent = watching() ? (queued ? '不坐了' : spare ? unit + '坐下' : '排队') : said ? '好了' : text;
      go.disabled = said;
    };
    nexts.update();
    return [row];
  }
  if (!watching()) return [make(look, text, again)];
  const row = tag('div', 'choose'), leave = game.NAME[game.vacant], unit = kind === 'guandan' ? '下一副' : '下一局';
  if (leave) {
    row.append(make('stay', '接着看', () => { game.queued = false; again(); }), make(look, '坐下来打', () => { game.queued = true; again(); }));
    row.prepend(tag('p', 'rise', (game.own ? '你的位子还空着' : leave + '起身了，空出一个位子') + (game.queued ? '，' + unit + '轮到你' : '')));
    return [row];
  }
  const line = make('stay', '', () => { game.queued = !game.queued; words(); });
  const words = () => { line.textContent = game.queued ? '不排了' : '排队'; note.textContent = game.queued ? '四个位子都有人，你在排队' : '四个位子都有人'; };
  const note = tag('p', 'rise');
  words();
  row.append(note, line, make(look, '接着看', again));
  return [row];
}
function finish(over, again) {
  const panel = el('over');
  clearTimeout(finish.timer);
  if (!over || !watching() || game.online) {
    clearTimeout(finish.auto);
    finish.auto = 0;
  } else finish.auto ||= setTimeout(() => { finish.auto = 0; again(); }, 9000);
  if (!over) {
    panel.hidden = true;
    finish.shown = finish.made = false;
    effects.behind(null);
    return;
  }
  // 先在桌上看清最后一手，再出结算。
  if (!finish.shown) {
    finish.shown = true;
    finish.due = performance.now() + 1300;
    flash(over.shout, over.good);
    sound(over.good ? 'win' : over.shout ? 'lose' : 'bell', { wait: .35 });
  }
  finish.timer = setTimeout(() => {
    if (panel.hidden) over.reveal?.();
    panel.hidden = false;
  }, Math.max(0, finish.due - performance.now()));
  if (over.build) {
    // 只搭一次，动画不会因为重画又从头来
    if (finish.made) return nexts.update?.();
    finish.made = true;
    const box = over.build();
    box.append(...nexts('next', over.next, again));
    panel.replaceChildren(box);
    return;
  }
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
  if (over.sum) {
    const sum = tag('div', 'sum');
    sum.append(...over.sum.map(([name, value, look]) => {
      const item = tag('span', look, name);
      item.append(tag('b', '', value));
      return item;
    }));
    card.append(sum);
  }
  if (over.tally) {
    const list = tag('ul');
    over.tally.forEach(([k, name, value, total]) => {
      const row = tag('li'), face = tag('div', 'pic');
      showFace(face, personAt(k), value[0] === '+' || value === '剩 0 张' ? 'glad' : 'calm');
      row.append(face, tag('b', '', name), tag('span', value[0] === '+' ? 'win' : '', value));
      if (total) row.append(tag('small', '', total));
      list.append(row);
    });
    card.append(list);
  }
  card.append(...nexts('main', over.next || '再来一局', again));
  panel.replaceChildren(card);
}

// 记在这台设备上的小开关，各玩法分开记
const remember = {
  get: name => localStorage.getItem(kind + '.' + name) === '1',
  set: (name, on) => localStorage.setItem(kind + '.' + name, on ? '1' : '0')
};

// ============ 麻将 ============
const mahjong = {
  title: '福州麻将',
  rules: ['先凑齐 5 组（三张连着、三张一样或一杠）加一对的人胡。', '每局翻一张金，金能当任何牌，但不能拿来吃碰杠。',
    '上家打的可以吃，谁打的都可以碰、杠。暗杠算 2 分，别的杠 1 分，杠完从牌尾补一张。', '东南西北中发白、春夏秋冬梅兰竹菊都是花，摸到就亮出来换一张，每张 1 分，凑齐一套四张算 6 分。',
    '开金后，加上翻出的那张金就成牌，可以抢金。', '手里拿齐三张金，不成牌也能胡，叫三金倒。', '别人碰过又补杠，正好是你要的那张，可以抢杠胡。',
    '手里只差配一张金、摸什么都能胡时，只能自摸；打出过金也只能自摸。',
    '算分：底 5 加花、杠、金和连庄。谁胡了，另外三家都付一份，自摸翻倍。', '奖分只取最高一项，也翻倍：一张花 15，无花无杠、天胡、抢金 30，三金倒 40，金雀（两张金做将）60，金龙（三张金一组）120。',
    '庄家胡了或流局就接着坐庄，否则轮到下家。', '右上角是观战席。点“站起”，位子空五秒，还能坐回来；之后观战席上的人坐下，接着打你的牌。站着时点谁的头像就看谁的牌。想再打就点“排队”，一局打完有人起身，才有位子坐。', '点一下手牌抬起，再点一下或往上推就打出；按住左右滑能换一张。带“听”字的牌，打掉它就差一张胡。', '点自己的头像能说话、发表情，点别人的头像能送花、敬茶、扔鸡蛋。不想看谁的互动，点他的头像选屏蔽。'],
  create() {
    const g = new Mahjong({});
    // 打出去的牌从手里原来的位置飞上桌
    const toss = g.throwOut.bind(g);
    g.throwOut = i => {
      const at = el('hand').querySelector(`[data-i="${i}"]`)?.getBoundingClientRect();
      if (at) this.tossed = table.at(at.x + at.width / 2, at.y + at.height / 2);
      remember.set('threw', true);
      toss(i);
    };
    if (session) return session.drive(g);
    g.deal();
    return g;
  },
  // 桌子铺满屏幕，长边算 17 格
  shape() { return isTall() ? [17 * innerWidth / innerHeight, 17] : [17, 17 * innerHeight / innerWidth]; },
  waitsOf(rest) {
    const key = rest.join();
    if (this.memo?.key !== key) this.memo = { key, list: game.waits(rest) };
    return this.memo.list;
  },
  ready(s) {
    const hand = s.hands[0], key = hand.join() + s.phase;
    if (this.readyKey !== key) {
      this.readyKey = key;
      this.readySet = new Set();
      if (s.phase === 'discard') {
        for (const code of new Set(hand)) {
          const i = hand.indexOf(code);
          if (code !== game.GOLD && game.waits(hand.filter((_, k) => k !== i)).length) this.readySet.add(code);
        }
      }
    }
    return this.readySet;
  },
  // 只留几声：洗牌、牌落桌（吃碰杠重一点）、轮到你、胡和没胡
  hear(s, was) {
    const said = s.calls !== was.calls ? s.calls.findIndex(text => /^(吃|碰|杠|暗杠|补杠)/.test(text)) : -1;
    if (s.wall.length > was.wall.length) sound('shuffle');
    else if (said >= 0) {
      const text = s.calls[said], word = /^(暗杠|补杠)/.test(text) ? '杠' : text[0], [x, y] = this.spot(said);
      sound('tile', { seat: said, level: 1.5, rate: .84 });
      talk(said, text.startsWith('暗杠') ? '暗杠' : word, { wait: .03 });
      effects.shout(word, x, y, { 吃: 'run', 碰: 'gold', 杠: 'fire' }[word], isTall() || innerHeight > 560 ? .95 : .75);
      if (said) chat?.heat(word === '杠' ? 'wow' : 'nice', 'laugh');
      if (word === '杠') chat?.volunteer([1, 2, 3].filter(k => k !== said)[Math.floor(Math.random() * 2)], { type: 'say', what: 'wow' }, 900, .4);
    } else if (s.pools.flat().length > was.pools.flat().length) {
      // 谁打出一张，报牌名
      sound('tile', { seat: s.from });
      talk(s.from, '牌' + s.last, { wait: .08 });
    } else if (game.GOLD && !s.opening && s.calls !== was.calls) {
      const k = s.calls.findIndex(text => text.startsWith('补花'));
      if (k >= 0) talk(k, '补花', { level: .8 });
    }
    if (s.over && !was.over) {
      const { who, from, text, title } = s.over, [x, y] = who == null ? [innerWidth / 2, innerHeight * .42] : this.spot(who);
      effects.shout(who == null ? '流局' : s.over.from < 0 ? '自摸' : '胡', x, y, who == null ? 'steel' : 'fire', who == null ? 1 : 1.3);
      if (who != null) {
        // 先喊怎么胡的，金雀、金龙再补一声；点炮的人叹一句
        const how = /^(天胡|抢金|三金倒)/.exec(text)?.[0] || (text.startsWith('拿齐') ? '三金倒' : text.includes('的杠，胡') ? '抢杠' : from < 0 ? '自摸' : '胡'), long = talk(who, how, { wait: .1 });
        if (/^金[雀龙]$/.test(title)) talk(who, title, { wait: long });
        if (from >= 0) talk(from, '点炮', { wait: long + .35 });
      }
    } else if (!s.over && !watching() && s.phase !== was.phase && ['claim', 'offer', 'discard'].includes(s.phase)) sound('turn', { wait: s.phase === 'discard' ? 0 : .15 });
  },
  // 谁那边的桌面：大字冒在这儿
  spot(k) {
    const L = this.L || this.layout([0, 0, 0, 0]), x = L.W / 2, y = (L.top + L.bottom) / 2;
    return [[x, L.bottom - L.own - 26], [L.W - L.sr - L.side - 54, y], [x, L.top + L.edge + 34], [L.sl + L.side + 54, y]][k];
  },
  // 全按屏幕像素排：四家的名牌、手牌、吃碰杠靠四边，中间一整块放打出的牌，正中是金。
  // 手牌和按钮的地方是固定的，牌多牌少、冒不冒按钮，桌子都不跟着动
  layout(pools) {
    const W = innerWidth, H = innerHeight, tall = isTall(), low = !tall && H <= 560, sl = safeArea('--sl'), sr = safeArea('--sr'), sb = safeArea();
    const free = Math.min(W - sl - sr, 1240) - 22, tile = Math.min(tall ? Math.min(62, H * .072) : low ? clamp(H * .15, 40, 54) : clamp(H * .105, 60, 84), free / (tall ? 9 : 17) - 3);
    const foot = Math.max(5, sb * .6) + 9, hand = H - foot - tile * 4 / 3 * (tall ? 2 : 1) - (tall ? 13 : 0), zone = tall ? 54 : 0;
    const top = tall ? 50 : low ? 5 : 10, bottom = hand - 13 - zone, edge = low ? 44 : tall ? 50 : clamp(H * .1, 72, 84), side = low ? 66 : tall ? 68 : 90;
    // 自己那一条：名牌、吃碰杠，中间是按钮和听的牌。高度固定，打出的牌再多也不占这里
    const own = low ? 48 : tall ? 50 : clamp(H * .14, 106, 134);
    const column = top + edge + (low ? 2 : 5), room = bottom - top - edge - own - 6;
    // 左右两家的吃碰杠：高度正好放得下四组，横屏宽度也留够。地方高就排在名牌下面，手机和矮窗口排在名牌里侧，竖屏窄，跟着手牌走
    const deep = bottom - own - column, flank = low || !tall && deep < 410;
    const meld = tall ? 0 : flank ? Math.min((deep - 2) / 5.52, (W - sl - sr) * (low ? .038 : .042), low ? 34 : 62) : Math.min((deep - 188) / 5.52, W * .045, 62), wing = tall ? 0 : flank ? meld * 3 + 8 : Math.max(0, meld * 3 + 26 - side);
    const inner = W - sl - sr - (side + wing) * 2 - (tall || low ? 12 : 40);
    const hub = low ? [62, 64] : tall ? [70, 88] : [104, 128], counts = pools.map(n => Math.max(8, n)), gap = low ? 6 : 9;
    let p = Math.min(tall ? 44 : low ? 42 : 74, tile * 1.02) + .5, across, beside, lines, core;
    do {
      p -= .5;
      across = Math.min(17, Math.floor(inner / p));
      beside = Math.min(9, Math.floor((inner - hub[0]) / 2 / p));
      lines = [Math.ceil(counts[0] / across), Math.ceil(Math.max(counts[1], counts[3]) / Math.max(1, beside)), Math.ceil(counts[2] / across)];
      core = Math.max(hub[1], lines[1] * p * 1.34);
    } while (p > 13 && (beside < 2 || (lines[0] + lines[2]) * p * 1.34 + core + gap * 2 > room));
    const q = p * 1.34, start = top + edge + 3 + (room - (lines[0] + lines[2]) * q - core - gap * 2) / 2, middle = start + lines[2] * q + gap;
    return { W, H, tall, low, sl, sr, tile, foot, hand, zone, top, bottom, edge, own, side, meld, flank, column, inner, hub, p, q, across, beside, core, rivers: { 2: start, 1: middle, 3: middle, 0: middle + core + gap } };
  },
  render(s) {
    const L = this.L = this.layout(s.pools.map(pool => pool.length)), { W, H, tall, low, sl, sr, top, bottom, edge, own, side, p, q } = L, gold = game.GOLD, unit = labelUnit();
    const tile = code => faces.mahjong(code, code === gold), size = px => px / unit / .77;
    const mine = s.hands[0], list = [];
    const put = (item, x, y, px) => {
      [item.x, item.z] = table.at(x, y);
      list.push({ ...item, scale: size(px) });
    };
    table.ground(H - L.hand - L.tile * (tall ? 1.05 : .5), '');
    document.body.style.setProperty('--bar', H - bottom + 'px');
    const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
    const dealer = s.over ? s.over.dealer : placeOf(game.dealer), streak = s.over ? s.over.streak : game.streak;
    const badge = k => k !== dealer ? '' : streak ? '庄 ' + (streak + 1) : '庄';
    const homes = [table.at(W / 2, H + 40), table.at(W + 40, H * .4), table.at(W / 2, -40), table.at(-40, H * .4)];

    // 打出的牌：各在自己那一侧，全都正着摆。刚打出的那张放大、抬高
    for (const k of [0, 1, 2, 3]) {
      const pool = s.pools[k], flat = k % 2 === 0, columns = flat ? L.across : L.beside, wide = Math.min(columns, Math.max(8, pool.length)) * p;
      const half = L.inner / 2 - L.hub[0] / 2, x0 = flat ? W / 2 + (sl - sr) / 2 - wide / 2 : W / 2 + (sl - sr) / 2 + (k === 1 ? L.hub[0] / 2 + (half - wide) / 2 : -L.hub[0] / 2 - (half + wide) / 2);
      const y0 = L.rivers[k] + (flat ? 0 : Math.max(0, (L.core - Math.ceil(Math.max(8, s.pools[1].length, s.pools[3].length) / columns) * q) / 2));
      pool.forEach((code, i) => {
        const fresh = s.last && !s.rob && s.from === k && i === pool.length - 1;
        put({ id: k + '-' + i, face: tile(code), gold: code === gold, from: k === 0 && this.tossed || homes[k], glow: fresh && s.phase !== 'over', y: fresh ? .35 : 0 },
          x0 + (i % columns + .5) * p, y0 + (Math.floor(i / columns) + .5) * q, p * (fresh ? 1.3 : 1));
      });
    }
    this.tossed = null;

    // 吃碰杠：杠的第四张叠在中间那张上面，暗杠扣着
    const set3 = (k, set, n, x, y, px) => set.tiles.forEach((code, i) => put({
      id: 'm' + k + '-' + n + '-' + i, face: tile(code), down: set.kind === 'hidden' && s.phase !== 'over' && (k > 0 || i !== 3), y: i === 3 ? .48 * size(px) : 0,
      from: homes[k], glow: s.rob && s.from === k && code === s.last && i === 3
    }, x + ((i === 3 ? 1 : i) + .5) * px, y, px));
    const signs = this.names(s, { badge, signed }), row = (k, x, y, room, most) => {
      const px = Math.min(most, room / Math.max(3, s.sets[k].length) / 3.3);
      s.sets[k].forEach((set, n) => set3(k, set, n, x + n * px * 3.3, y, px));
    };
    // 自己：名牌右边是吃碰杠，再右边留够按钮最多时的宽度
    const mark = signs[0].right + 8, mineWide = (tall ? W - 8 : W - sr - (low ? 398 : 660)) - mark, minePx = Math.min((low ? 46 : tall ? 50 : 78) / 1.5, Math.max(low ? 20 : tall ? 0 : 28, mineWide / Math.max(3, s.sets[0].length) / 3.3));
    s.sets[0].forEach((set, n) => set3(0, set, n, mark + n * minePx * 3.3, bottom - own / 2, minePx));
    L.taken = s.sets[0].length ? mark + s.sets[0].length * minePx * 3.3 : signs[0].right;
    // 另外三家：手牌斜着立，看得见牌背和张数，吃碰杠接在后面。少三张手牌空出来的地方正好放一组，所以总放得下
    const lean = .8, thick = 1.36;
    const stand = (k, i, x, y, px) => put({ id: 'h' + k + '-' + i, face: faces.mahjongBack(), stand: true, lean, turn: [0, -1, 0, 1][k] * Math.PI / 2, from: homes[k] }, x, y, px);
    // 对家横着排，横屏要躲开右上角的按钮；竖屏窄，吃碰杠另起一行才看得清
    const far = signs[2].right + (low ? 8 : 12), wide = (tall ? W - 8 : (el('bench')?.getBoundingClientRect().left || W - 280) - 12) - far, open = s.sets[2].length, large = (edge - 4) / 1.38, back = Math.min(wide / 17, tall ? 15 : (edge - 4) / thick * .82, tall || !open ? 99 : Math.max(low ? 11 : 13, (wide - 8 - open * large * 3.16) / (17 - open * 3)));
    s.hands[2].forEach((_, i) => stand(2, i, far + (i + .5) * back, tall ? top + 9 : top + edge / 2 + (low ? 1 : 7), back));
    if (tall) row(2, far, top + 34, wide, 24);
    else {
      const start = far + s.hands[2].length * back + 8, px = Math.min(large, (far + wide - start) / Math.max(1, s.sets[2].length) / 3.16);
      s.sets[2].forEach((set, n) => set3(2, set, n, start + n * px * 3.16, top + edge / 2 + (low ? 1 : 7), px));
    }
    // 左右两家竖着排。横屏地方矮，手牌一行排太小就分两行；吃碰杠排在名牌里侧时，占满了手牌就挪到名牌下面
    for (const k of [1, 3]) {
      const count = s.sets[k].length, most = 17 - count * 3, sign = k === 1 ? -1 : 1, rim = k === 1 ? W - sr : sl;
      const under = signs[k].bottom + (low ? 5 : 7), end = bottom - own - (low ? 0 : 4), from = L.flank ? L.column + 2 : under, inside = L.flank ? side + 4 : tall ? 4 : 18;
      const step = Math.min((end - from) / 17, 19), px = tall ? Math.min((step * 3 - 4) / 1.42, (side - 6) / 3) : L.meld, pitch = px * (tall ? 1.42 : 1.38), melds = count * pitch;
      // 手牌：每张多宽、分几行、从哪儿排起、离边多远
      const fit = (y, room, inset) => [1, 2].map(files => ({ size: Math.min(low ? 18 : 26, room / Math.ceil(most / files)), files, y, inset })).reduce((one, two) => two.size > one.size + 3 ? two : one);
      const { size, files, y, inset } = tall ? { size: step, files: 1, y: from, inset: inside }
        : L.flank ? [fit(from + melds, end - from - melds, inside), fit(under, end - under, 12)].reduce((a, b) => b.size > a.size ? b : a) : fit(from, end - from - melds - 5, inside);
      s.hands[k].forEach((_, i) => stand(k, i, rim + sign * (inset + size * thick * (i % files + .5)), y + (Math.floor(i / files) + .5) * size, size));
      const x = rim + sign * inside - (k === 1 ? px * 3 : 0), start = L.flank ? from : y + Math.ceil(s.hands[k].length / files) * size + 5;
      s.sets[k].forEach((set, n) => set3(k, set, n, x, start + (n + .5) * pitch, px));
    }

    // 正中：翻出来的金，还有几张金没露面，牌还剩几张
    const cx = W / 2 + (sl - sr) / 2, cy = L.rivers[1] + L.core / 2, coin = low ? clamp((L.core - 34) / 1.34, 22, 34) : Math.min(tall ? 34 : 50, p);
    if (gold) put({ id: 'gold', face: tile(gold), gold: true, from: table.at(cx, cy) }, cx, s.opening ? cy : cy - (low ? 17 : coin * .62), s.opening ? 84 : coin);
    table.place(list);
    this.same(s);
    const center = el('center') || el('labels').appendChild(Object.assign(tag('div'), { id: 'center' }));
    center.hidden = !gold || !!s.opening;
    if (gold) {
      const shown = [...mine, ...s.pools.flat()].filter(code => code === gold).length;
      center.replaceChildren(tag('b', '', '金余 ' + Math.max(0, 3 - shown)), tag('span', '', '牌剩 ' + game.left()));
      center.style.left = cx + 'px';
      center.style.top = cy + (low ? coin * .67 : coin * .25 + 20) + 'px';
    }
    el('status').hidden = true;
    this.controls(s);
    this.hand(s);

    const o = s.over;
    finish(o && {
      good: o.who === 0 && !watching(), shout: o.who == null ? '' : '胡', next: '再来一局', build: () => this.ending(s),
      reveal: () => {
        if (o.who !== 0 || watching()) return;
        effects.behind(el('over'));
        effects.confetti(.15);
      }
    }, () => game.deal());
  },
  // 四家的名牌，返回各自占的地方，牌从旁边排起
  names(s, { badge, signed }) {
    const { W, tall, low, sl, sr, top, bottom, edge, own, side, column } = this.L, head = tall ? 6 + sl : sl + 54;
    return [0, 1, 2, 3].map(k => {
      const points = game.points[seatOf(k)];
      label(k, 0, 0, {
        name: nameOf(k), badge: badge(k), points: k % 2 || !points ? '' : signed(points), count: '花 ' + s.flowers[k].length, note: k % 2 && points ? signed(points) : '',
        active: s.turn === k && s.phase !== 'over', speech: /^(补花|摸到)/.test(s.calls[k]) && (k || watching()) ? s.calls[k] : '', side: k === 1 ? 'right' : k === 3 ? 'left' : '', look: this.mood(s, k)
      });
      const node = labels[k], w = node.offsetWidth, h = node.offsetHeight;
      node.classList.add('p' + k);
      const [x, y] = [[(tall ? 6 : 8) + sl + w / 2, bottom - own / 2], [W - sr - 3 - Math.max(w, side - 6) / 2, column + h / 2], [head + w / 2, top + edge / 2], [sl + 3 + Math.max(w, side - 6) / 2, column + h / 2]][k];
      node.style.left = x + 'px';
      node.style.top = y + 'px';
      return { right: x + w / 2, bottom: y + h / 2 };
    });
  },
  mood(s, k) {
    if (isEmpty(k)) return 'calm';
    if (s.over) return s.over.who == null ? 'calm' : s.over.who === k ? 'glad' : 'sad';
    if (this.moods?.[k]) return this.moods[k].look;
    return /^(吃|碰|杠|暗杠|补杠)/.test(s.calls[k]) ? 'glad' : s.last && s.from === k && s.calls.some(text => /^(碰|杠)/.test(text)) ? 'shock' : s.turn === k ? 'think' : 'calm';
  },
  // 互动时换个表情，过一会儿变回来
  look(k, look, time = 2600) {
    this.moods ||= [];
    const show = () => labels[k] && showFace(labels[k].firstChild, isEmpty(k) ? -1 : personAt(k), this.mood(turned(game.state), k));
    clearTimeout(this.moods[k]?.timer);
    this.moods[k] = { look, timer: setTimeout(() => { this.moods[k] = null; show(); }, time) };
    show();
  },
  turn() {
    this.moods?.forEach(mood => clearTimeout(mood?.timer));
    this.moods = [];
  },
  // 要说的话只留看牌看不出来的
  words(s, mine) {
    if (s.over) return '';
    if (!game.GOLD) return '补花，摸到花牌就亮出来换一张';
    if (s.opening) return '开金：' + game.face(game.GOLD).name + '，能当任何牌';
    if (s.phase === 'offer' && mine) return s.offer.ask;
    if (s.phase === 'claim' && mine) return s.chi ? '' : s.rob ? nameOf(s.from) + '补杠，正好是你要的' : '';
    if (s.phase === 'discard' && mine) {
      const got = game.selfWin(game.me);
      if (s.sel >= 0) return s.hands[0][s.sel] === game.GOLD ? '金能当任何牌，打出后只能自摸' : '';
      return got === '胡' ? '' : got ? '三张金到手，可以直接胡' : remember.get('threw') ? '' : '点一张牌抬起，再点一下或往上推，就打出去';
    }
    return s.final ? '最后几张，摸到就算，不出牌' : '';
  },
  // 按钮、提示和听的牌。选牌时只动这些，不重画桌子
  controls(s) {
    const L = this.L, { W, H, tall, low, sl, sr, bottom, own, zone } = L, gold = game.GOLD, tile = code => faces.mahjong(code, code === gold), hand = s.hands[0];
    const picture = (code, name = 'tile') => Object.assign(tag('img', name), { src: faces.url(tile(code)), alt: game.face(code).name });
    const mine = !watching() && (s.phase === 'discard' ? s.turn : placeOf(s.asked)) === 0 && ['claim', 'offer', 'discard'].includes(s.phase), { acts } = game.prompt();
    const list = s.over ? [] : acts, bar = el('acts'), key = [s.phase, s.last, s.chi, ...list.map(a => a.t)].join();
    if (bar.dataset.key !== key) {
      bar.dataset.key = key;
      bar.replaceChildren(...(s.phase === 'claim' && !s.chi && s.last ? [picture(s.last, 'tile what')] : []), ...list.map((a, i) => {
        const node = tag('button', a.kind === 'win' ? 'win' : i && i === list.length - 1 || list.length === 1 ? 'main' : a.kind === 'dim' ? '' : 'second');
        node.type = 'button';
        // 有几种吃法时，按钮上直接画那三张
        const pair = s.chi && i ? s.can.chi[i - 1] : null;
        if (pair) {
          node.classList.add('run');
          node.append(...[...pair, s.last].sort().map(code => picture(code)));
          node.setAttribute('aria-label', '吃成' + a.t);
        } else node.textContent = a.t;
        return node;
      }));
    }
    bar.querySelectorAll('button').forEach((node, i) => { node.onclick = list[i].go; });

    const extra = el('extra'), rest = mine && s.phase === 'discard' && s.sel >= 0 ? hand.filter((_, i) => i !== s.sel) : null, waits = rest ? this.waitsOf(rest) : [];
    extra.replaceChildren(...(watching() ? [tag('p', 'seeing', isEmpty(0) ? '位子空着，还能坐回来' : '正在看' + nameOf(0) + '，点头像换人')] : []));
    if (waits.length) {
      // 别家的暗杠看不到，不算进余张
      const seen = [gold, ...hand, ...s.sets.flat().filter(set => set.kind !== 'hidden' || s.sets[0].includes(set)).flatMap(set => set.tiles), ...s.pools.flat()];
      const picked = hand[s.sel], only = picked === gold || s.goldOut[0] || game.idle(rest);
      // 竖屏窄，放不下就少画两张，写上一共几种
      const row = tag('div', 'waits' + (low ? ' flat' : '')), most = tall ? only ? 4 : 5 : low ? (W < 760 ? 3 : 5) - (only ? 1 : 0) : 9, shown = waits.length > most ? most - 1 : most;
      row.append(tag('b', '', '听'), ...waits.slice(0, shown).map(code => {
        const left = Math.max(0, 4 - seen.filter(c => c === code).length), one = tag('span', left ? '' : 'gone');
        one.append(picture(code), tag('small', '', left ? '剩 ' + left : '没了'));
        return one;
      }));
      if (waits.length > most) row.append(tag('b', '', '共 ' + waits.length + ' 种'));
      if (only) row.append(tag('b', 'only', '只能自摸'));
      extra.append(row);
    }
    const say = el('say'), words = waits.length ? '' : this.words(s, mine), early = !game.GOLD || s.opening;
    if (say.textContent !== words) say.textContent = words;
    say.classList.toggle('call', mine);
    // 按钮在手牌正上方中间。竖屏单独一条；横屏在自己那条里，吃碰杠摆到中间来了就往右让
    const middle = W / 2 + (sl - sr) / 2, y = tall ? bottom + zone / 2 : bottom - own / 2 - (low ? 2 : 0), end = W - sr - 10;
    if (tall) {
      // 这一轮有能听的，按钮就一直靠右，左边留给听的牌
      const aside = s.phase === 'discard' && this.ready(s).size;
      bar.style.cssText = `right:8px;top:${y}px;` + (aside ? '' : 'left:8px;justify-content:center');
      extra.style.cssText = waits.length ? `right:110px;bottom:${H - y - 26}px;translate:0` : `left:50%;top:${y}px;translate:-50% -50%`;
      say.style.cssText = `left:50%;top:${early ? (L.top + bottom) / 2 + 78 : bottom - 4}px;translate:-50% -50%`;
      return;
    }
    const fit = wide => Math.max(sl + 8, Math.min(end - wide, Math.max(middle - wide / 2, (L.taken || 0) + 14)));
    bar.style.cssText = `left:0;right:auto;top:${y}px`;
    const left = fit(bar.offsetWidth), after = left + bar.offsetWidth + (bar.childElementCount ? 12 : 0);
    bar.style.left = left + 'px';
    extra.style.cssText = `left:0;right:auto;top:${y}px`;
    // 按钮多，听的牌放不下，就只写听几种
    if (waits.length && after + extra.offsetWidth > end + 10) extra.firstChild.replaceChildren(tag('b', '', '听 ' + waits.length + ' 种'));
    extra.style.left = (waits.length ? Math.min(after, end - extra.offsetWidth) : fit(extra.offsetWidth)) + 'px';
    // 有按钮时话跟在按钮右边，没有就在中间
    say.style.cssText = `left:0;top:${y}px;translate:0 -50%`;
    say.style.left = (bar.childElementCount ? Math.min(after, end - say.offsetWidth) : fit(say.offsetWidth)) + 'px';
  },
  // 手牌沿用原来的节点，抬起放下才有动画，手指按着时也不会被换掉
  hand(s) {
    const mine = s.hands[0], { tile: wide, tall, foot } = this.L, gold = game.GOLD, tile = code => faces.mahjong(code, code === gold), hand = el('hand');
    const fresh = s.drawn && s.turn === 0 && !s.fresh && !s.over ? mine.length - 1 : -1, rows = tall && mine.length > 9 ? 2 : 1, per = Math.ceil(mine.length / rows), key = mine.length + '/' + rows;
    const claims = s.phase === 'claim' && !watching() ? s.can : null, useful = code => claims && (claims.peng && !s.chi ? code === s.last : claims.chi.some(pair => pair.includes(code)));
    const ready = this.ready(s);
    hand.className = 'tiles';
    hand.style.cssText = `--w:${wide}px;bottom:${foot}px`;
    if (hand.dataset.key !== key) {
      hand.dataset.key = key;
      hand.replaceChildren(...Array.from({ length: rows }, (_, r) => {
        const row = tag('div');
        row.append(...mine.slice(r * per, (r + 1) * per).map((_, n) => {
          const node = tag('button'), i = r * per + n;
          node.type = 'button';
          node.dataset.i = i;
          node.onclick = event => { if (!event.detail) game.tap(i); };
          return node;
        }));
        return row;
      }));
    }
    hand.querySelectorAll('button').forEach((node, i) => {
      const code = mine[i], look = 'tile' + (code === gold ? ' gold' : '') + (s.sel === i ? ' up' : '') + (useful(code) ? ' use' : '') + (fresh === i ? ' fresh' : '');
      if (node.className !== look) node.className = look;
      if (node.dataset.code !== code + gold) {
        node.dataset.code = code + gold;
        node.style.backgroundImage = 'url(' + faces.url(tile(code)) + ')';
      }
      const on = ready.has(code), name = game.face(code).name + (on ? '，打出后听牌' : '');
      if (node.getAttribute('aria-label') !== name) node.setAttribute('aria-label', name);
      if (on !== !!node.firstChild) node.replaceChildren(...(on ? [tag('i', '', '听')] : []));
    });
  },
  // 手指按下牌就抬起，左右滑换一张，往上推跟着手指走，推过大半张牌松手就打出去；抬起的牌再点一下也打出去
  fingers() {
    let drag = null;
    const node = () => el('hand').querySelector(`[data-i="${drag.i}"]`), still = () => game.state.phase === 'discard' && game.state.turn === game.me && !game.auto;
    const drop = () => {
      if (drag) node()?.style.removeProperty('translate');
      drag = null;
    };
    el('hand').addEventListener('pointerdown', event => {
      const hit = event.target.closest('.tile');
      if (!event.isPrimary || event.button || !hit || !still()) return;
      const i = +hit.dataset.i, was = game.state.sel === i;
      drag = { i, was, id: event.pointerId, x: event.clientX, y: event.clientY, up: 0 };
      if (!was) {
        game.setState({ sel: i });
        cue('pick');
      }
    });
    addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return;
      if (!still() || event.pointerType === 'mouse' && !event.buttons) return drop();
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (drag.up || dy < -10 && -dy > Math.abs(dx)) {
        drag.up = Math.max(0, -dy) || .1;
        node().style.translate = dx + 'px ' + Math.min(0, dy) + 'px';
        return;
      }
      const over = document.elementFromPoint(event.clientX, event.clientY)?.closest?.('#hand .tile');
      if (!over || +over.dataset.i === drag.i) return;
      Object.assign(drag, { i: +over.dataset.i, was: false, x: event.clientX, y: event.clientY });
      game.setState({ sel: drag.i });
      cue('pick');
    });
    addEventListener('pointerup', event => {
      if (!drag || event.pointerId !== drag.id) return;
      const { i, was, up } = drag, gold = game.state.hands[game.me][i] === game.GOLD, go = still() && (up ? up > Math.max(44, this.L.tile * .9) && !gold : was);
      // 飞出去的起点按手指松开的地方算，所以先打再放回
      if (go) game.throwOut(i);
      drop();
    });
    addEventListener('pointercancel', drop);
  },
  // 只有选中的牌变了，就不重画桌子
  quick(s, was) {
    if (!this.L || s === was || s.sel === was.sel || Object.keys(s).some(key => key !== 'sel' && s[key] !== was[key])) return false;
    this.controls(s);
    this.hand(s);
    this.same(s);
    return true;
  },
  // 选中一张，桌上打过的同一张也亮一下，好数还剩几张
  same(s) {
    const code = s.phase === 'discard' && s.sel >= 0 ? s.hands[0][s.sel] : '';
    table.light(faces.mahjong(code || '1w', code === game.GOLD), !!code);
  },
  // 结算铺在牌桌上：绶带、胡的牌一组一组摆开、分怎么来的、四家输赢
  ending(s) {
    const o = s.over, us = o.who === 0 && !watching(), draw = o.who == null, box = tag('div', 'end tally ' + (us || watching() && !draw ? 'win' : 'lose')), top = tag('div', 'banner');
    const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n), title = tag('h1', '', draw ? '流局' : us || watching() ? o.from < 0 ? '自摸' : '胡了' : '输了');
    title.dataset.text = title.textContent;
    top.innerHTML = ribbon;
    top.append(title);
    box.append(top, tag('p', 'why', draw ? o.text : us ? o.text : nameOf(o.who) + o.text));
    if (!draw) {
      const shown = tag('div', 'melds'), all = [...s.sets[o.who].map(set => set.tiles), ...game.lay(o.hand)], at = o.tile ? all.findLastIndex((set, n) => n >= s.sets[o.who].length && set.includes(o.tile)) : -1;
      shown.append(...all.map((set, n) => {
        const group = tag('span', set.length > 4 ? 'loose' : '');
        group.append(...set.map((code, i) => {
          const one = tag('i', 'tile' + (n === at && i === set.lastIndexOf(o.tile) ? ' hit' : ''));
          one.style.backgroundImage = 'url(' + faces.url(faces.mahjong(code, code === game.GOLD)) + ')';
          return one;
        }));
        return group;
      }));
      const lost = o.pays.filter((_, k) => k !== o.who), even = lost.every(n => n === lost[0]);
      const parts = [['底', 5], ['花 ' + o.flowers + ' 张', o.flower], ['杠', o.kong], ['金', o.gold], ...(o.streak ? [[o.who === o.dealer ? '连庄' : '庄家多付', o.streak]] : [])].filter(([, n]) => n).map(([name, n], i) => [name, (i ? '+' : '') + n]);
      if (o.times > 1) parts.push(['翻倍', '×2', 'more']);
      if (o.bonus) parts.push([o.title, '+' + o.bonus, 'more']);
      if (even) parts.push(['每家付', String(-lost[0]), 'total']);
      const sum = tag('div', 'sum');
      sum.append(...parts.map(([name, value, look]) => {
        const item = tag('span', look, name);
        item.append(tag('b', '', value));
        return item;
      }));
      box.append(shown, sum);
    }
    const four = tag('div', 'four');
    four.append(...[0, 1, 2, 3].map(k => {
      const one = tag('section', k === o.who ? 'best' : ''), face = tag('div', 'pic');
      face.innerHTML = portrait(personAt(k), draw ? 'calm' : k === o.who ? 'glad' : k === o.from ? 'shock' : 'sad');
      one.append(face, tag('b', 'name', nameOf(k)), tag('strong', o.pays[k] > 0 ? 'up' : '', signed(o.pays[k])), tag('small', '', '累计 ' + signed(game.points[seatOf(k)])));
      if (k === o.who) one.insertAdjacentHTML('beforeend', crown);
      else if (k === o.from && !draw) one.append(tag('em', '', '点炮'));
      return one;
    }));
    box.append(four);
    return box;
  }
};

// ============ 掼蛋 ============
const symbols = { s: '♠', h: '♥', c: '♣', d: '♦' };
const suitNames = { s: '黑桃', h: '红桃', c: '梅花', d: '方块' };
// 下方数第 k 家说一句。话的名字见 voices/lines.json
const talk = (k, words, options) => say(personAt(k), words, { seat: k, ...options });
// 炸弹越大，动静越大
const powerOf = tier => tier > 90 ? 1.9 : tier > 6 ? 1.5 : tier === 6 ? 1.3 : tier === 5 ? 1.15 : 1;
const guandan = {
  title: '掼蛋',
  rules: ['你和对家一伙，先出完牌的是头游。', '出牌要和上一手同类型、更大；炸弹能压任何普通牌。', '四张以上同点是炸弹，张数多的大。同花顺比五张炸大、比六张炸小，四张王最大。',
    '红桃级牌是逢人配，能当除王以外的任何牌。', '头游的一方升级：对家二游升 3 级，三游升 2 级，末游升 1 级。打 A 时拿头游、搭档又不是末游，就赢整场。',
    '第二副起，上副末游把最大的牌进贡给头游（红桃级牌不用给），头游还一张 10 以下的。两人都没跑掉就各进贡一张。', '进贡的一方手里有两张大王就抗贡，不用给。',
    '点牌或按住滑过去选牌，别人出牌时也能先选好。跟对子、三张时点一张就帮你补齐，横着滑过几列会凑成一手，滑多了往回退；点一下空桌子全放下。不会出就点“提示”，会说为什么这么出，该不要时也会劝你不要，再点换一种。', '右下角：哪门花色亮了，就能凑那门的同花顺，点一下帮你挑出来。“理牌”把炸弹、顺子、连对各理成一列，点一下整列选中；自己选几张再点“成组”，也能理成一列。', '闹钟只是提醒，走完不会替你出牌。', '点自己的头像能说话、发表情，点别人的头像能送花、敬茶、扔鸡蛋。不想看谁的互动，点他的头像选屏蔽。', '谁剩 10 张以内会报张数。你先出完，可以看对家的手牌。', '右上角是观战席。点“站起”，位子空五秒，还能坐回来；之后观战席上的人坐下，接着打你的牌。站着时点谁的头像就看谁的牌。想再打就点“排队”，一副打完有人起身，才有位子坐，坐到对手的位子就换了队。'],
  create() {
    const g = new Guandan({});
    if (session) session.drive(g);
    else g.match();
    this.laid = {};
    this.heard = g.deals;
    cue('deal');
    if (remember.get('tidy')) g.tidy(true);
    addEventListener('resize', () => { this.epoch = ''; });
    document.fonts.load('20px "ZCOOL QingKe HuangYou"', '凑一桌不要抗贡进还顺子三连对钢板同花四大天王五六七八九十张炸弹头游二赢了输打过').then(() => this.ready && game.changed(), () => {});
    setInterval(() => this.beat(), 250);
    setTimeout(effects.warm, 500);
    return g;
  },
  shape(aspect) { return isTall() ? [8.2, 8.2 * aspect] : [8.2 / aspect, 8.2]; },
  hear(s, was) {
    // 开着“理牌”时，发完牌、收完贡都重新理一遍
    if (this.heard !== game.deals || (was.tribute && !s.tribute && !s.over)) {
      if (this.heard !== game.deals) cue('deal');
      this.heard = game.deals;
      if (remember.get('tidy') && !s.over) game.tidy(true);
    } else if (s.tribute && s.tribute.step !== was.tribute?.step) {
      const { step, gifts, givers } = s.tribute;
      if (step === 'refuse') givers.forEach((k, i) => s.says[k] && talk(k, '抗贡', { wait: .15 + i * .5 }));
      else if (step === 'gave') gifts.forEach((gift, i) => { cue('land', { seat: gift.from, wait: i * .18 }); talk(gift.from, '进贡', { wait: i * .7 }); });
      else if (step === 'returned') gifts.forEach((gift, i) => { cue('land', { seat: gift.to, wait: i * .18 }); talk(gift.to, '还贡', { wait: i * .7 }); });
      else if (game.choices()) cue('turn');
    } else if (s.trick && s.trick.cards !== was.trick?.cards) this.fresh = { ...s.trick, to: was.trick?.by, on: was.trick?.cards, over: was.trick?.kind };
    // 轮到自己：别人刚出完牌的话，等牌落稳再响
    if (!s.tribute && s.turn === 0 && was.turn !== 0 && !s.over && !s.out.includes(0) && !watching()) cue('turn', { wait: this.fresh ? .55 : .15 });
    const quiet = s.says.findIndex((text, k) => text === '不要' && was.says[k] !== '不要');
    if (quiet >= 0) talk(quiet, '不要', { wait: .05 });
    // 打完一副：头游得意一句，末游叹一句
    if (s.over && !was.over) {
      const { order } = s.over;
      talk(order[0], '赢', { wait: 1.2 });
      talk(order[3], '输', { wait: 2.5 });
    }
    // 谁第一次剩到 10 张以内，亮灯报牌；谁出完了，报名次
    s.hands.forEach((cards, k) => {
      if (this.heard !== game.deals || s.over) return;
      // 剩一张、两张时再喊一次，全桌都得防着
      if ((k || watching()) && cards.length && cards.length < 11 && was.hands[k].length !== cards.length && (was.hands[k].length > 10 || cards.length < 3)) this.warned = { k, n: cards.length };
      if (!cards.length && was.hands[k].length) this.gone = k;
    });
  },
  // 换人看或换座：桌上各家的牌跟着转
  turn(by) {
    const old = this.laid, laid = {};
    for (const k of [0, 1, 2, 3]) if (old[k]) laid[(k - by + 4) % 4] = old[k];
    if (old.key) laid.key = game.state.trick?.cards.join() + placeOf(game.state.trick?.by);
    this.laid = laid;
    this.leader = placeOf(this.leader >= 0 ? (this.leader + this.me) % 4 : 0);
    this.moods?.forEach(mood => clearTimeout(mood?.timer));
    this.moods = [];
    this.fresh = this.warned = null;
    this.gone = undefined;
    this.dealt = 0;
  },
  // 顶上那排东西占到哪里，名牌要让开
  edge: (id, side) => el(id)?.getBoundingClientRect()[side] || 0,
  // 全桌按屏幕像素排：上面对家，两边对手，下面是自己出的牌（轮到自己时这里放按钮），再下面是手牌。
  layout(columns) {
    const W = innerWidth, H = innerHeight, tall = isTall(), low = !tall && H <= 560;
    if (low) return this.lowLayout(columns, W, H);
    const squat = tall && W >= 500 && H < W * 1.2, rows = tall && !squat && columns.length > 8 ? 2 : 1, per = Math.ceil(columns.length / rows), counting = remember.get('count'), small = tall && H < 600;
    const width = squat ? clamp(H * .11, 56, 76) : rows === 2 ? clamp(Math.min(H * (small ? .074 : .085), (W - 10) / Math.max(per, 6) - 2), 38, 76) : tall ? clamp(Math.min(H * .08, (W - 12) / Math.max(per, 6) * 1.07), 44, 76) * 1.1 : clamp(H * .14, 70, 116);
    const most = tall ? 1.85 : 1.9, bar = tall ? 52 + safeArea() : 60;
    const lift = n => n < 2 ? 0 : Math.min(.47, most / (n - 1)) * width;
    const lines = Array.from({ length: rows }, (_, r) => columns.slice(r * per, (r + 1) * per));
    // 竖屏两排：每排插在自己的牌架上，互不遮挡。为了省高度，最前面那张只露上半截，点数花色都在上面
    const front = rows === 2 ? width * .94 : width * 1.4, gap = rows === 2 ? 15 : 0;
    const heaps = lines.map(line => Math.max(0, ...line.map(c => lift(c.cards.length) * (c.cards.length - 1))));
    const natural = heaps.reduce((sum, heap) => sum + front + heap, 12 + gap * (rows - 1) + (rows === 2 ? 5 : 0));
    const hand = H - bar - this.keep([rows, W, H], natural), head = 50 + (counting && tall ? small ? 36 : 46 : 0), room = hand - head;
    const place = (x, y, side, space, size) => ({ x, y, side, space, size });
    let card, seats, spots, cramped = false;
    if (tall) {
      card = clamp((room - 132) / 3, 50, 110);
      // 按钮上面那行字也要让开。两边的牌放头像下面会碰到它，就改放头像旁边
      const line = hand - 102;
      cramped = line - head - 54 - card < 58 + card;
      if (cramped) card = clamp((line - head - 62) / (W > 480 ? 1.6 : 2), small ? 40 : 46, 76);
      const mine = hand - 6 - Math.max(card / 2, 30), top = head + 54 + card;
      // 再矮，对家的牌也放到他头像旁边，不和两边的牌挤在一起
      const beside = cramped && line - head - 70 < card * 2, name = Math.max(W / 2, W < 520 && !counting ? this.edge('status', 'right') + 64 : 0), inline = Math.max(W / 2 - 42, name > W / 2 ? name : 0), middle = cramped ? Math.max(head + (beside ? 58 : 54) + (beside ? card / 2 : 0), line - 14 - card / 2) : (top + line - 58 - card) / 2;
      seats = [, [W, middle + (cramped ? 0 : 25)], [beside ? inline : name, head + 25], [0, middle + (cramped ? 0 : 25)]];
      spots = cramped ? [place(W / 2, mine, 0, W - 20), place(W - 64, middle, 1, W / 2 - 68), beside ? place(inline + 64, head + 25, -1, W - inline - 72, Math.min(card, 46)) : place(W / 2, head + 54 + card / 2, 0, W - 20), place(64, middle, -1, W / 2 - 68)]
        : [place(W / 2, mine, 0, W - 20), place(W - 8, middle + 55 + card / 2, 1, W / 2 - 14), place(W / 2, head + 54 + card / 2, 0, W - 20), place(8, middle + 55 + card / 2, -1, W / 2 - 14)];
    } else {
      card = clamp((room - 78) / 2, 44, 150);
      const mine = hand - 4 - Math.max(card / 2, 30), middle = Math.max(head + room * .45, counting ? 104 + card / 2 : 0);
      seats = [, [W, middle], [W / 2, head + 30], [0, middle]];
      spots = [place(W / 2, mine, 0, W * .4), place(W - 112, middle, 1, W * .3), place(W / 2, head + 64 + card / 2, 0, W * .4), place(112, middle, -1, W * .3)];
    }
    return { W, H, tall, low, cramped, rows, per, lines, width, lift, front, gap, bar, foot: bar, sl: 0, sr: 0, hand, card, seats, spots, me: [32, H - bar / 2], span: Math.min(W - 12, 1320), line: spots[0].y - 46 };
  },
  // 横屏手机很矮，浏览器还占一条。不留底栏：自己的头像和工具放两侧，手牌往下沉一点，中间空出来给出的牌和按钮
  lowLayout(columns, W, H) {
    const sl = safeArea('--sl'), sr = safeArea('--sr'), sb = safeArea(), per = columns.length, strip = 76;
    const span = W - sl - sr - strip * 2, width = Math.min(clamp(H * .17, 50, 76), span / 6);
    const lift = n => n < 2 ? 0 : Math.min(.46, clamp(1.4 + (H - 300) * .009, 1.4, 1.8) / (n - 1)) * width;
    const heap = Math.max(0, ...columns.map(c => lift(c.cards.length) * (c.cards.length - 1)));
    const foot = -width * (sb ? .18 : .3), hand = H - this.keep([W, H, sl, sb], width * 1.4 + foot + heap + 9);
    const place = (x, y, side, space, size) => ({ x, y, side, space, size });
    // 对家：头像和牌排成一行，夹在左右两组按钮中间
    const left = Math.max(sl + 158, this.edge('status', 'right') + 10), right = Math.min(W - sr - 196, (this.edge('bench', 'left') || W) - 10), mate = clamp(H * .145, 42, 62), wide = 96 + mate / 1.4 * 2.9, x = Math.max(left, (left + right - wide) / 2), top = 5 + Math.max(20, mate / 2);
    const card = clamp(hand - 104, 44, 88), upper = 52, middle = upper + Math.max(card, 58) / 2;
    const seats = [, [W, middle], [x + 46, top], [0, middle]];
    const spots = [place(W / 2, hand - 30, 0, W * .45, clamp(hand - 100, 46, 62)), place(W - sr - 76, upper + card / 2, 1, W * .28), place(x + 100, top, -1, right - x - 90, mate), place(sl + 76, upper + card / 2, -1, W * .28)];
    return { W, H, tall: false, low: true, cramped: false, rows: 1, per, lines: [columns], width, lift, front: width * 1.4, gap: 0, bar: 0, foot, sl, sr, hand, card, seats, spots, me: [32, H - 36 - (sb ? 6 : 0)], span, line: hand - 66 };
  },
  // 出牌后手牌变矮，牌桌先不跟着动；屏幕变了、行数变了或重新发牌才重排
  keep(size, natural) {
    const epoch = [...size, game.deals, !!game.locks?.length].join();
    if (this.epoch !== epoch) {
      this.epoch = epoch;
      this.reserve = 0;
    }
    return this.reserve = Math.max(this.reserve, natural);
  },
  render(s) {
    // 自己先出完了，就看对家的手牌
    const mate = !watching() && !s.over && s.out.includes(0) && !s.out.includes(2) && s.hands[2].length > 0;
    const columns = mate ? game.columns(s.hands[2], []) : game.columns();
    const L = this.layout(columns), { W, spots, seats } = L;
    if (!s.trick) this.laid = {};
    else if (this.laid.key !== s.trick.cards.join() + s.trick.by) {
      if (!this.laid.key) this.laid = {};
      this.laid.key = s.trick.cards.join() + s.trick.by;
      this.laid[s.trick.by] = s.trick.cards;
    }
    s.says.forEach((text, k) => { if (text === '不要') delete this.laid[k]; });
    table.ground(L.bar, '打 ' + game.lv);
    document.body.style.setProperty('--bar', L.bar + 'px');
    this.ready = true;
    const choices = game.choices(), mine = s.turn === 0 && !watching() && !s.over && !s.out.includes(0), unit = labelUnit();
    const seat = k => k ? table.at(clamp(seats[k][0], 40, W - 40), seats[k][1]) : table.at(W / 2, L.hand + 90);
    const spotOf = (k, size, n) => {
      const { x, y, side, space } = spots[k], step = n > 1 ? Math.min(size * .46, (space - size) / (n - 1)) : 0, long = size + step * (n - 1);
      return { x: x - (side + 1) / 2 * long + size / 2, y, step };
    };
    const list = [], boxes = [];
    for (let k = 0; k < 4; k++) {
      const cards = this.laid[k];
      if (!cards || (k === s.turn && !s.over)) continue;
      const best = s.trick?.by === k, size = (spots[k].size || L.card) / 1.4 * (best ? 1 : .88), at = spotOf(k, size, cards.length);
      // 顺子按点数从小到大，其余大的在前；三带二先摆三张
      const run = ['顺子', '同花顺', '三连对', '钢板'].includes(game.kinds(cards)[0]?.kind), tally = game.tally(cards);
      const sorted = run ? cards : [...cards].sort((a, b) => tally.get(game.rank(b)) - tally.get(game.rank(a)) || game.val(game.rank(b)) - game.val(game.rank(a)));
      boxes[k] = { x: at.x + at.step * (cards.length - 1) / 2, y: at.y, w: size + at.step * (cards.length - 1), h: size * 1.4 };
      sorted.forEach((code, i) => {
        const [x, z] = table.at(at.x + i * at.step, at.y);
        list.push({ id: k + '-' + i + cards.join(), face: faces.guandan(code, game.wild, true), x, z, y: i * .012, from: seat(k), wait: i * .05, scale: size / unit / .98, start: { scale: size / unit / .98 * 1.25, turn: (i - (cards.length - 1) / 2) * -.05 } });
      });
    }
    // 进贡、还贡的牌从一家飞到另一家面前，再收进手里
    const gifts = s.tribute?.gifts || [], returned = s.tribute?.step === 'returned';
    if (['gave', 'returned'].includes(s.tribute?.step)) gifts.forEach(gift => {
      const from = returned ? gift.to : gift.from, to = returned ? gift.from : gift.to, code = returned ? gift.back : gift.card;
      const size = (spots[to].size || L.card) / 1.4, at = spotOf(to, size, 1), [x, z] = table.at(at.x, at.y);
      list.push({ id: 'gift' + from + to + returned, face: faces.guandan(code, game.wild, true), x, z, scale: size / unit / .98, from: seat(from), home: seat(to) });
    });
    table.place(list, s.trick ? null : seat(this.leader || 0));
    if (s.trick) this.leader = s.trick.by;

    // 头像贴着桌边，10 张以内才报数；自己的在左下角
    for (const k of [0, 1, 2, 3]) {
      const n = s.hands[k].length, place = s.out.indexOf(k), warn = (k > 0 || watching()) && n > 0 && n < 11;
      label(k, ...table.at(...(k ? seats[k] : L.me)), { name: nameOf(k), note: warn ? '剩 ' + n + ' 张' : k === 2 && !watching() ? '队友' : '', active: s.turn === k && !s.over, warn });
      const node = labels[k];
      node.classList.add('p' + k);
      node.classList.toggle('foe', isRed(k));
      node.classList.toggle('upright', (!L.tall || L.cramped) && k % 2 === 1 || L.low && k === 0);
      node.classList.toggle('beside', L.cramped && k % 2 === 1);
      node.dataset.place = ['头游', '二游', '三游'][place] || '';
      this.look(k);
      if (k % 2) node.style.left = (k === 1 ? W - 8 - L.sr - Math.max(L.low ? 30 : 0, node.offsetWidth / 2) : 8 + L.sl + Math.max(L.low ? 30 : 0, node.offsetWidth / 2)) + 'px';
      if (k === 0) {
        node.style.left = L.low ? 8 + L.sl + Math.max(30, node.offsetWidth / 2) + 'px' : 10 + node.offsetWidth / 2 + 'px';
        node.style.top = L.me[1] - (L.low ? 0 : 5) + 'px';
      }
    }
    // 不要、抗贡这些话，打在他出牌的位置；轮到谁，闹钟就在谁面前走
    if (this.turnKey !== game.deals + '/' + s.turn + '/' + s.passes + s.trick?.cards.join()) {
      this.turnKey = game.deals + '/' + s.turn + '/' + s.passes + s.trick?.cards.join();
      this.since = performance.now();
    }
    const clock = this.clock ||= Object.assign(tag('i', 'clock'), { innerHTML: '<b></b>' });
    const waiting = (s.turn > 0 || s.turn === 0 && watching()) && !s.over;
    for (let k = 0; k < 4; k++) {
      const node = this['word' + k] ||= el('labels').appendChild(tag('p', 'word')), text = s.tribute || s.says[k] === '不要' ? s.says[k] : '';
      const show = k === 0 && mine || waiting && k === s.turn ? '' : text;
      if (node.dataset.text !== show) {
        node.dataset.text = node.textContent = show;
        node.style.animation = 'none';
        node.offsetWidth;
        node.style.animation = '';
      }
      const { x, y, side } = spots[k];
      node.style.left = x + 'px';
      node.style.top = y + 'px';
      node.style.translate = (side < 0 ? '4px' : side ? 'calc(-100% - 4px)' : '-50%') + ' -50%';
      if (waiting && k === s.turn) {
        el('labels').append(clock);
        clock.style.cssText = `position:fixed;left:${x - side * 30}px;top:${y}px;translate:-50% -50%`;
      }
    }
    const levels = sides(game.levels), level = i => game.ORDER[levels[i]];
    el('status').className = 'levels';
    el('status').replaceChildren(...sideNames().map((name, i) => {
      const chip = tag('span', (i ? 'them' : 'us') + (game.lead === (watching() ? i : seatOf(i) % 2) ? ' now' : ''), name);
      chip.append(tag('b', '', level(i)));
      return chip;
    }));

    this.scene = { L, watching: mate, spots, waiting, locks: game.locks };
    this.controls(s);
    this.hand(s, L, mate, choices);
    this.show(s, spots, boxes, L);

    finish(s.over && {
      good: s.over.us || watching(), shout: watching() ? sideNames()[s.over.us ? 0 : 1] + '赢' : s.over.us ? '赢了！' : '输了', next: s.over.won ? '再打一场' : '下一副',
      build: () => ending(s.over), reveal: () => {
        if (!s.over.us && !watching()) return;
        // 彩纸撒在人物后面，不挡名次
        effects.behind(el('over'));
        effects.confetti(.15);
        if (s.over.up === 3) effects.confetti(.8);
      }
    }, () => game.again());
  },
  // 按钮、提示语、工具条：选牌时只动这些，不重画整张桌子
  controls(s) {
    const { L, watching: mate, spots, waiting } = this.scene, choices = game.choices(), clock = this.clock;
    const mine = s.turn === 0 && !watching() && !s.over && !s.out.includes(0);
    const view = game.view(0, false), say = el('say'), acts = el('acts'), none = mine && s.trick && view.acts.length === 1;
    // 三个按钮字不变、位置不变；选得不对，原因写在按钮上面那行
    const last = view.acts.at(-1), wrong = mine && !none && s.sel.length && last.bg === '#24488d' ? last.t : '';
    const guess = mine && !wrong && s.sel.some(i => s.hands[0][i] === game.wild) && last?.bg === '#c8232c' ? last.t.replace(/^出/, '当') : '';
    const picked = s.sel.length, right = mine && !wrong && last?.bg === '#c8232c' && picked ? last.t.replace(/^出/, '') : '';
    const advice = mine && game.advice, tip = advice && (advice.pass ? '建议不要：' + advice.why : advice.kind + '：' + advice.why);
    say.textContent = s.over ? '' : s.tribute ? view.said : tip ? tip : wrong ? '选了 ' + picked + ' 张，' + wrong : guess || (right && picked > 1 ? right + (/张/.test(right) ? '' : '，' + picked + ' 张') : '') || (mine && !s.trick && !s.sel.length ? '你先出，出什么都行' : '');
    say.classList.toggle('call', mine || !!choices);
    buttons(s.over ? [] : view.acts.map(a => a.bg === '#24488d' ? { text: choices ? a.t : '出牌', look: 'main' } : { text: choices || none ? a.t : a.t.replace(/^出.*/, '出牌'), go: a.go, look: none ? 'auto' : a.bg === '#c8232c' ? 'main' : advice?.pass && a.t === '不要' ? 'second nudge' : 'second' }));
    if (mine && !none) {
      if (clock.previousSibling !== acts.firstChild) {
        clock.style.cssText = '';
        acts.firstChild.after(clock);
      }
    } else if (!waiting) clock.remove();
    this.beat();
    acts.style.left = say.style.left = L.W / 2 + 'px';
    acts.style.top = spots[0].y + 'px';
    say.style.top = L.line + 'px';
    this.tools(s, L, mate);
  },
  // 头像的表情：平时、轮到他、快出完、出完；炸人和被炸的那几秒另算
  look(k, look, time = 2600) {
    this.moods ||= [];
    if (look) {
      clearTimeout(this.moods[k]?.timer);
      this.moods[k] = { look, timer: setTimeout(() => { this.moods[k] = null; this.look(k); }, time) };
    }
    const s = turned(game.state), n = s.hands[k].length, pic = labels[k].firstChild;
    const now = s.over ? (s.over.order[0] % 2 === k % 2 ? 'glad' : 'sad') : this.moods[k]?.look || (!n ? 'glad' : s.turn === k ? 'think' : n < 6 ? 'smug' : 'calm');
    showFace(pic, isEmpty(k) ? -1 : personAt(k), now);
  },
  // 只有选中的牌变了，就只改手牌的样子和按钮
  quick(s, was) {
    if (!this.scene || s === was || s.sel === was.sel || game.locks !== this.scene.locks) return false;
    if (Object.keys(s).some(key => key !== 'sel' && s[key] !== was[key])) return false;
    if (!this.scene.watching) for (const node of el('hand').querySelectorAll('.poker')) {
      const on = s.sel.includes(+node.dataset.i);
      node.classList.toggle('up', on);
      node.setAttribute('aria-pressed', String(on));
    }
    this.controls(s);
    return true;
  },
  // 闹钟：每家 15 秒，自己 20 秒。走完只是响一声，不会替你出牌。
  beat() {
    const face = this.clock?.firstChild;
    if (!face || !this.clock.isConnected) return;
    const { turn } = turned(game.state), mine = turn === 0 && !watching(), left = game.online?.secondsFor(seatOf(turn)) ?? Math.max(0, Math.ceil((mine ? 20 : 15) - (performance.now() - this.since) / 1000));
    if (face.textContent === String(left)) return;
    // 想太久，有人会催；等别人等久了，“催一下”排到最前
    const since = performance.now() - this.since;
    if (mine && since > 12000 && since < 13200) chat?.volunteer(1 + Math.floor(Math.random() * 3), { type: 'say', what: 'hurry' }, 0, .6);
    if (!mine && since > 7000 && since < 8200) chat?.heat('hurry', 'think');
    face.textContent = left;
    this.clock.classList.toggle('late', mine && left < 6);
    if (mine && left < 6 && left) cue('tick');
    if (mine && !left) cue('turn');
  },
  // 这一手的动静：牌落桌、牌型大字、炸弹、报牌、名次
  show(s, spots, boxes, L) {
    const move = this.fresh, screen = [el('stage'), el('hand')];
    this.fresh = null;
    if (move) {
      const { by, kind, tier, to, on, cards, over } = move, box = boxes[by];
      this.announce(by, kind, cards, over, to);
      // 出一手牌只响一下，牌型听报牌
      cue('land', { seat: by, wait: .17 });
      if (box) setTimeout(() => effects.land(box.x, box.y, box.w, box.h, cards.length > 3), 190);
      const look = { 顺子: ['run', '#7fd8ff'], 三连对: ['pair', '#d9a4ff'], 钢板: ['steel', '#ffffff'], 三带二: ['', '#ffe9a0'] }[kind];
      if (look && box) {
        effects.sweep(box.x, box.y, box.w, box.h, look[1], .22);
        if (look[0]) setTimeout(() => {
          effects.shout(kind, box.x, box.y + box.h * (by === 2 ? .82 : -.78), look[0], L.tall ? .8 : 1);
          if (kind === '钢板') effects.shake(screen, .6);
        }, 230);
      }
      if (tier) {
        const power = powerOf(tier), colors = tier === 6 ? ['#f3fbff', '#8fe3ff', '#4b9dff', '#7a4bff'] : undefined;
        const middle = spot => ({ x: spot.x - spot.side * L.card, y: spot.y }), hit = to === undefined || to === by || !on ? boxes[by] || middle(spots[by]) : middle(spots[to]);
        const own = boxes[by] || middle(spots[by]);
        effects.throwBomb({ x: own.x, y: own.y }, hit, Math.min(1.5, power), colors, () => {
          cue(tier > 5 ? 'boom3' : 'boom1', { seat: to ?? by });
          // 菜单里先放接得上的话；被炸的有时扔个鸡蛋过来
          if (by === 0) chat?.heat('taunt', 'laugh');
          else chat?.heat(...(by === 2 ? ['nice', 'laugh', 'mate'] : to === 0 ? ['wow', 'peace', 'mate'] : ['wow', 'taunt']));
          if (by === 0 && to % 2) chat?.volunteer(to, Math.random() < .5 ? { type: 'gift', what: 'egg', to: 0 } : { type: 'say', what: 'wow' }, 1900, .4);
          else if (by === 0) chat?.volunteer(2, { type: 'gift', what: 'like', to: 0 }, 1900, .4);
          // 被炸的叫一声，或者搭档夸一句
          if (to !== undefined && to !== by && Math.random() < .55) talk(to, '挨炸', { wait: .55 });
          else if (Math.random() < .5) talk((by + 2) % 4, '夸', { wait: .8 });
          this.look(by, 'glad');
          if (to !== undefined && to !== by && on) this.look(to, 'shock');
          navigator.vibrate?.(tier > 6 ? [60, 30, 90] : 50);
          effects.boom(hit.x, hit.y, power * (L.low ? .75 : 1), colors);
          effects.shout(kind.replace('4 张炸', '炸弹').replace(/^(\d+) /, (_, n) => '零一二三四五六七八九十'[n]), hit.x, hit.y, tier === 6 ? 'run' : 'fire', (tier > 4 ? 1.35 : 1.15) * (L.low ? .8 : 1));
          effects.shake(screen, power);
          if (tier > 6) effects.flashScreen();
          // 被炸的牌飞出桌子
          if (on && to !== by && this.laid[to] === on) {
            table.fling(to + '-', ...table.at(hit.x, hit.y));
            delete this.laid[to];
          }
        });
      }
    }
    if (this.warned) {
      const { k, n } = this.warned, node = labels[k];
      this.warned = null;
      setTimeout(() => {
        talk(k, '剩' + n, { wait: .1 });
        node.classList.remove('alarm');
        node.offsetWidth;
        node.classList.add('alarm');
      }, 650);
    }
    if (this.gone !== undefined) {
      const k = this.gone, place = ['头游', '二游', '三游'][s.out.indexOf(k)];
      this.gone = undefined;
      if (place && !s.over) setTimeout(() => {
        effects.shout(place, spots[k].x - spots[k].side * 60, spots[k].y, 'gold', .95);
        if (place === '头游') cue('first', { seat: k });
        chat?.heat(...(k % 2 ? ['mate', 'wow'] : ['nice', 'laugh', 'mate']));
        talk(k, place, { wait: .12 });
        if (k === 0 && place === '头游' && !watching()) effects.confetti();
      }, 750);
    }
  },
  // 报牌：单张、对子、三张报点数，别的报牌型；同牌型压过去，有时喊一声“大你”
  announce(by, kind, cards, over, to) {
    const rank = game.rank(cards[0]), head = { 单张: '单', 对子: '对', 三张: '三' }[kind];
    if (head) return talk(by, head + rank);
    const bomb = /^(\d+) 张炸/.exec(kind);
    if (over === kind && to !== by && !bomb && kind !== '同花顺' && Math.random() < .4 && talk(by, '大你')) return;
    talk(by, bomb ? '炸' + (bomb[1] > 6 ? 4 : bomb[1]) : kind);
  },
  // 工具条：四门同花顺、理牌、记牌
  tools(s, L, mate) {
    const bar = el('extra'), live = !s.over && !mate && !watching() && s.hands[0].length > 0 && !s.tribute;
    const found = live ? ['s', 'h', 'c', 'd'].flatMap(suit => game.flushes(suit).map(cards => ({ suit, cards }))) : [];
    const make = (text, on, go) => {
      const node = tag('button', on ? 'on' : '', text);
      node.type = 'button';
      node.disabled = !go;
      if (go) node.onclick = go;
      return node;
    };
    // 哪门能凑同花顺，哪门的花色就亮
    const flush = tag('div', 'flush' + (found.length ? '' : ' none'));
    flush.append(tag('span', '', '同花顺'), ...['s', 'h', 'c', 'd'].map(suit => {
      const sets = found.filter(f => f.suit === suit);
      const node = make(symbols[suit], false, sets.length ? () => {
        const now = s.sel.map(i => s.hands[0][i]).sort().join(), at = sets.findIndex(f => [...f.cards].sort().join() === now);
        game.tip = -1;
        sound('tap');
        game.pick(sets[(at + 1) % sets.length].cards);
      } : null);
      node.className = 'suit' + ('hd'.includes(suit) ? ' red' : '');
      node.setAttribute('aria-label', suitNames[suit] + '同花顺');
      return node;
    }));
    const picked = s.sel.map(i => s.hands[0][i]), locks = game.locks || [], whole = locks.some(g => g.length === picked.length && [...g].sort().join() === [...picked].sort().join());
    const tidy = !live ? make('理牌') : picked.length > 1 && !whole && game.kinds(picked).length ? make('成组', false, () => { sound('tap'); game.lock(); })
      : make(locks.length ? '恢复' : '理牌', !!locks.length, () => { const on = !locks.length; sound('tap'); remember.set('tidy', on); game.tidy(on); });
    const counting = remember.get('count');
    bar.replaceChildren(...(watching() ? [tag('p', 'seeing', isEmpty(0) ? '位子空着，还能坐回来' : '正在看' + nameOf(0) + '，点头像换人')] : [flush, tidy]), make('记牌', counting, () => { remember.set('count', !counting); this.epoch = ''; game.changed(); }));
    const strip = this.strip ||= el('labels').appendChild(tag('div', 'seen'));
    strip.hidden = !counting || s.turn < 0;
    if (!strip.hidden) strip.replaceChildren(...game.unseen().map(([rank, n]) => {
      const cell = tag('span', n ? (n > 3 && rank.length < 3 ? 'many' : '') : 'none', { BJ: '大', SJ: '小' }[rank] || rank);
      cell.append(tag('b', '', String(n)));
      return cell;
    }));
  },
  hand(s, L, watching, choices) {
    const hand = el('hand'), old = new Map(), cards = watching ? s.hands[2] : s.hands[0], fresh = watching ? -1 : cards.lastIndexOf(s.fresh);
    if (this.dealt === game.deals && !!this.watched === watching) for (const node of hand.querySelectorAll('.poker')) old.set(node.dataset.key, node.getBoundingClientRect());
    const dealing = this.dealt !== game.deals;
    this.dealt = game.deals;
    this.watched = watching;
    hand.className = 'cards' + (watching ? ' watching' : '');
    hand.dataset.note = watching ? '你是' + ['头游', '二游'][s.out.indexOf(0)] + '，看' + nameOf(2) + '的牌' : '';
    hand.classList.toggle('racks', L.rows === 2);
    hand.style.bottom = L.foot + 'px';
    hand.style.setProperty('--w', L.width + 'px');
    const span = L.span, seen = {};
    const lap = Math.min(L.rows === 2 ? 3 : -L.width * .07, (span - L.width) / Math.max(1, L.per - 1) - L.width);
    hand.style.setProperty('--lap', lap + 'px');
    hand.style.setProperty('--gap', L.gap + 'px');
    hand.style.setProperty('--front', L.front + 'px');
    hand.replaceChildren(...L.lines.map(line => {
      const row = tag('div');
      row.append(...line.map(group => {
        const column = tag('div', 'column' + (group.locked ? ' locked' : ''));
        column.style.setProperty('--lift', L.lift(group.cards.length) + 'px');
        column.append(...group.cards.map(({ code, i }, n, all) => {
          const node = tag('button', 'poker' + (n === all.length - 1 ? ' front' : '') + (!watching && s.sel.includes(i) ? ' up' : '') + (choices && !choices.includes(code) ? ' off' : '') + (i === fresh ? ' new' : ''));
          node.type = 'button';
          node.dataset.i = i;
          node.dataset.key = code + (seen[code] = (seen[code] || 0) + 1);
          if (group.locked) node.dataset.all = group.cards.map(q => q.i).join();
          node.style.backgroundImage = 'url(' + faces.url(faces.guandan(code, game.wild)) + ')';
          node.setAttribute('aria-label', game.card(code).name);
          node.setAttribute('aria-pressed', String(!watching && s.sel.includes(i)));
          return node;
        }));
        if (group.kind) column.append(tag('em', group.tier ? 'bomb' : '', group.kind.replace(/^(\d+) 张炸/, (_, n) => '零一二三四五六七八九十'[n] + '炸')));
        return column;
      }));
      return row;
    }));
    // 牌挪位置时滑过去，不要一下跳走；新发的牌从下面冒上来
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let n = 0;
    for (const node of hand.querySelectorAll('.poker')) {
      const was = old.get(node.dataset.key), now = node.getBoundingClientRect();
      if (was) {
        const dx = was.x - now.x, dy = was.y - now.y;
        if (Math.abs(dx) + Math.abs(dy) > 1) node.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: Math.abs(dx) + Math.abs(dy) < 14 ? 90 : 200, easing: 'ease-out' });
      } else if (dealing || +node.dataset.i === fresh) node.animate([{ transform: 'translateY(-46vh) rotate(-24deg) scale(.5)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: dealing ? n++ * 30 : 0, easing: 'ease-out', fill: 'backwards' });
    }
  }
};
// 桌面上一个单位等于屏幕多少像素
const labelUnit = () => table.project(.5, 0)[0] - table.project(-.5, 0)[0];

// ============ 唬牌 ============
// 联机时别人的牌只收到暗号（问号开头），反正是背面朝上，画哪张都一样
const faceOf = code => faces.rounded(faces.poker(code[0] === '?' ? 'As' : code));
// 扣牌时的小动作：脸上什么表情，冒不冒汗
const tells = { '😅': ['shock', 'sweat'], '😏': ['smug', ''], '😌': ['glad', ''] };
const drops = '<svg class="drops" viewBox="0 0 40 40" aria-hidden="true"><path d="M12 6Q22 20 12 25Q2 20 12 6Z M29 14Q36 25 29 29Q22 25 29 14Z" fill="#7fd6ff" stroke="#1d6fa5" stroke-width="2"/></svg>';
const bluff = {
  title: '唬牌',
  rules: ['轮流扣牌报点数，一圈里大家都得报同一个点数。', '可以说真话，也可以掺假；手里没有也能硬说有。', '不信就掀开：有假，出牌的人收走整堆；全真，掀的人收走整堆。', '最后一手也经得起掀，才算出完。先出完的人赢。人机见谁剩最后一手都会掀，记得留真的。', '看脸：三家脾气不一样，扣牌时会露出小表情。有人一说假话就冒汗，有人专门演给你看。多掀几次就摸得出来。', '人机会记牌也会记人：掀开的牌归了谁、你爱不爱唬、爱不爱掀，他们都拿来对付你。名牌上写着各家被抓过几回。', '点一下选牌，按住滑过去能连着选，一次最多四张。绿点的牌就是这一圈要报的点数。', '点自己的头像能说话、发表情，点别人的头像能送花、敬茶、扔鸡蛋。不想看谁的互动，点他的头像选屏蔽。'],
  create() {
    const g = new Bluff({});
    g.again();
    return session ? session.drive(g) : g;
  },
  shape: () => isTall() ? [17 * innerWidth / innerHeight, 17] : [17, 17 * innerHeight / innerWidth],
  hear(s, was) {
    if (s.phase === 'open' && was.phase !== 'open') {
      // 一张一张翻完，才说真假
      const count = s.laid.length;
      this.told = false;
      talk(s.lifter, '不信', { wait: .05 });
      s.laid.forEach((_, i) => setTimeout(() => sound('tile', { rate: .8, level: .7 }), 780 + i * 420));
      setTimeout(() => {
        if (game.state.phase !== 'open' || game.state.laid !== s.laid) return;
        this.told = true;
        const { laid } = this.L, won = s.fake ? s.lifter : s.by;
        effects.shout(s.fake ? '唬人的' : '是真的', laid.x + (count - 1) / 2 * laid.w * 1.06, laid.y, s.fake ? 'fire' : 'steel', isTall() || innerHeight > 560 ? 1.05 : .85);
        cue(s.fake ? 'bonk' : 'petal');
        if (s.loser === 0) navigator.vibrate?.([60, 40, 90]);
        chat?.heat(...(s.loser === 0 ? ['sorry', 'wow', 'peace'] : won === 0 ? ['laugh', 'taunt'] : ['nice', 'wow']));
        // 输的先叹一句，赢的有时再接一句
        const long = talk(s.loser, s.fake ? '被抓' : '掀错', { wait: .35 });
        if (Math.random() < .5) talk(won, s.fake ? '抓到' : '冤枉', { wait: long + .15 });
        game.changed();
        // 看清了自己往下走，不用每次都点
        if (!game.online) game.later(2800, () => game.state.phase === 'open' && game.state.laid === s.laid && game.settle());
      }, count * 420 + 920);
    } else if (s.laid !== was.laid && s.laid.length) {
      const n = s.laid.length, head = ['', '一', '两', '三', '四'][n], left = s.hands[s.by].length;
      sound('land', { seat: s.by });
      const long = talk(s.by, head + s.rank, { wait: .1 });
      // 手里只剩一两张，自己得意地提一声
      if (left && left < 3) talk(s.by, '剩' + left, { wait: long });
      if (s.by) chat?.heat('think', 'taunt', 'wow');
    } else if (s.passed >= 0 && s.passed !== was.passed) talk(s.passed, '不跟');
    else if (was.phase === 'open' && s.phase !== 'open' && s.phase !== 'over') cue('deal', { level: .7 });
    if (s.phase === 'over' && was.phase !== 'over') talk(s.over, '出完', { wait: .3, now: true });
    if (s.phase === 'play' && was.phase !== 'play') s.hands[0].length > was.hands[0].length + 1 && was.phase === 'over' ? cue('deal') : sound('turn', { wait: was.phase === 'open' ? .5 : 0 });
  },
  // 全按屏幕像素排。正中是“对质”的位置：说话人的脸、他报的话、扣着的牌；牌堆在旁边。手牌和按钮的地方固定
  layout() {
    const W = innerWidth, H = innerHeight, tall = isTall(), low = !tall && H <= 560, sl = safeArea('--sl'), sr = safeArea('--sr'), sb = safeArea();
    const card = tall ? clamp(H * .092, 56, 74) : low ? clamp(H * .2, 60, 80) : clamp(H * .135, 90, 128), peek = card * .64, high = card * 1.4;
    const foot = low ? -high * .17 : Math.max(8, sb * .7) + (tall ? 0 : 4), hand = H - foot - high - (tall ? peek : 0), rise = card * (low ? .2 : .26);
    const zone = low ? 44 : tall ? 52 : 66, acts = hand - rise - 4 - zone / 2, floor = acts - zone / 2, top = tall ? 50 : low ? 4 : 12, bar = tall ? 50 : low ? 46 : 76;
    const at = { W, H, tall, low, sl, sr, card, peek, foot, hand, zone, acts, floor, top, bar, middle: W / 2 + (sl - sr) / 2 };
    if (tall) {
      const from = top + bar + 6, room = floor - from - 28, size = clamp(room * .23, 62, 104), w = Math.min((W - 30) / 4.2, 100), h = w * 1.4, spare = Math.max(0, room - 86 - size - h - 16);
      const pile = from + 44 + spare * .2, claim = pile + 48 + spare * .25 + size / 2, laid = claim + size / 2 + 12 + spare * .2 + h / 2;
      return { ...at, size, pile: { x: W / 2, y: pile, w: 42 + Math.min(18, spare * .1) }, claim: { x: W / 2, y: claim }, laid: { x: W / 2, y: laid, w, center: true }, say: { x: W / 2, y: floor - 11 }, side: 62, column: from };
    }
    const from = top + bar, room = floor - from;
    // 牌堆是大家的，摆在桌子正中，不靠着谁。横屏手机矮：左边是说话人，中间牌堆，右边扣着的牌
    if (low) {
      const size = Math.min(room * .54, 82, W * .102), w = Math.min((room - 14) / 1.4, 82, (W / 2 - sl - 62 - 74) / 4.25), y = from + room / 2, x = at.middle - 58 - size * 1.24;
      return { ...at, size, pile: { x: at.middle, y, w: 44 }, claim: { x, y: y - 13, right: at.middle - 64 }, laid: { x: at.middle + 66 + w / 2, y, w }, say: { x, y: y + size / 2 + 5 }, side: 62, column: from + 4 };
    }
    // 电脑：上面牌堆，下面一排是说话人和扣着的牌，整排居中
    const h = clamp(room * .4, 120, 250), w = h / 1.4, size = Math.min(h * .72, 160), stack = clamp(room * .13, 54, 84), pile = from + room * .2, y = pile + stack * .9 + 24 + (floor - pile - stack * .9 - 24) * .44, x = at.middle - size * 1.24 - 26;
    return { ...at, size, pile: { x: at.middle, y: pile, w: stack }, claim: { x, y: y - 18, right: at.middle - 26 }, laid: { x: at.middle + w / 2 + 22, y, w }, say: { x, y: y + size / 2 + 12 }, side: 104, column: from + room * .24 };
  },
  render(s) {
    const L = this.L = this.layout(), { W, H, tall, low, sl, sr, side } = L, list = [], unit = labelUnit(), size = px => px / unit / .98;
    const hash = text => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) / 997;
    // 轮到自己出，上一手就算过了，收进牌堆
    const count = s.phase === 'play' ? 0 : s.laid.length, open = s.phase === 'open', told = open && this.told, homes = [[W / 2, H + 60], [W + 50, H * .4], [W / 2, -60], [-50, H * .4]].map(at => table.at(...at));
    const put = (item, x, y, px) => {
      [item.x, item.z] = table.at(x, y);
      list.push({ scale: size(px), ...item });
    };
    table.ground(H - L.hand - L.card * (tall ? .95 : .5), '');
    document.body.style.setProperty('--bar', H - L.floor + 'px');
    // 真的有几张就堆几张；刚扣下的摆在说话人旁边
    const { pile, laid } = L, first = laid.x - (laid.center ? (count - 1) / 2 * laid.w * 1.06 : 0);
    s.pile.forEach((code, i) => {
      const n = i - (s.pile.length - count), face = faceOf(code), id = game.tags?.[code] || code;
      if (n >= 0) put({ id, face, down: !open, from: homes[s.by], wait: open ? 2.4 + n * 1.4 : n * .15, y: .3 + n * .01 }, first + n * laid.w * 1.06, laid.y, laid.w);
      else put({ id, face, down: true, y: i * .012, turn: (hash(code + 't') - .5) * 2.4 }, pile.x + (hash(code) - .5) * pile.w * 1.1, pile.y + (hash(code + 'z') - .5) * pile.w * .55, pile.w);
    });
    // 四家的名牌；对手手里还有几张，就在他旁边排几张
    const speaking = s.phase === 'play' ? 0 : this.waits(s) ? s.turn : s.by >= 0 && s.passed < 0 ? s.by : s.turn;
    const places = [[(tall ? 6 : 8) + sl, L.acts], [W - sr, L.column], [tall ? 6 + sl : L.middle - (low ? 120 : 190), L.top + L.bar / 2], [sl, L.column]];
    for (const k of [0, 1, 2, 3]) {
      const passed = s.passed === k && !(s.phase === 'play' && !k), caught = game.caught[seatOf(k)];
      label(k, 0, 0, { name: nameOf(k), count: s.hands[k].length + ' 张', note: caught && (k || !tall) ? '被抓 ' + caught : '', active: speaking === k && s.phase !== 'over', side: k === 1 ? 'right' : k === 3 ? 'left' : '', look: this.mood(s, k), warn: s.hands[k].length < 4, speech: passed ? '不跟' : '' });
      const node = labels[k], w = node.offsetWidth, h = node.offsetHeight, [x, y] = places[k], upright = k % 2;
      node.classList.add('p' + k);
      const left = k === 1 ? x - 3 - Math.max(w, side - 6) / 2 : k === 3 ? x + 3 + Math.max(w, side - 6) / 2 : x + w / 2, middle = upright ? y + h / 2 : y;
      node.style.left = left + 'px';
      node.style.top = middle + 'px';
      if (!k) continue;
      const n = s.hands[k].length, px = low ? 24 : tall ? 27 : upright ? 46 : 52, space = k === 2 ? (tall ? W - left - w / 2 - 24 : Math.min(low ? 150 : 300, (el('bench')?.getBoundingClientRect().left || W) - left - w / 2 - 20)) : side - 6, step = Math.min(px * .55, (space - px) / Math.max(1, n - 1)), long = px + step * (n - 1);
      const from = k === 2 ? left + w / 2 + 10 : left - long / 2, line = k === 2 ? y : middle + h / 2 + 6 + px * .7;
      s.hands[k].forEach((code, i) => put({ id: code, face: faceOf(code), down: true, y: i * .008 }, from + px / 2 + i * step, line, px));
    }
    table.place(list, s.loser >= 0 ? homes[s.loser] : table.at(pile.x, pile.y));

    // 掀完，每张盖上真假；收牌的那家头上冒出收了几张
    const marks = el('marks') || el('labels').appendChild(Object.assign(tag('div'), { id: 'marks' }));
    marks.replaceChildren(...(told ? s.laid.map((code, n) => {
      const fake = game.rk(code) !== s.rank, one = tag('i', fake ? 'fake' : 'true', fake ? '假' : '真');
      one.style.left = first + n * laid.w * 1.06 + 'px';
      one.style.top = laid.y + laid.w * .7 + 'px';
      one.style.animationDelay = n * 70 + 'ms';
      return one;
    }) : []));
    const total = el('pile') || el('labels').appendChild(Object.assign(tag('div'), { id: 'pile' }));
    total.hidden = !s.pile.length && !s.rank;
    total.replaceChildren(...(s.rank ? [tag('span', '', '这圈报'), tag('b', '', s.rank)] : []), tag('span', '', '桌上 ' + s.pile.length + ' 张'));
    total.style.left = pile.x + 'px';
    total.style.top = pile.y + 'px';
    el('status').hidden = true;
    this.speak(s);
    this.controls(s);
    this.hand(s);
    finish(s.phase === 'over' && {
      good: s.over === 0, shout: '出完了', next: '再来一局', build: () => this.ending(s),
      reveal: () => {
        if (s.over) return;
        effects.behind(el('over'));
        effects.confetti(.15);
      }
    }, () => game.again());
  },
  // 联机时轮到别的真人出牌，正等他
  waits: s => !!game.online && s.phase === 'wait' && !s.doubt.length && s.turn !== s.passed && s.turn !== s.by,
  // 刚扣下，大家还在掂量信不信
  weighed: s => s.phase === 'ask' || s.phase === 'wait' && s.doubt.length > 0,
  // 眼下是什么神色。扣牌时露出来的小动作最要紧，互动的表情不能盖住它
  mood(s, k) {
    const told = s.phase === 'open' && this.told;
    if (s.phase === 'over') return s.over === k ? 'glad' : 'sad';
    if (told && (k === s.loser || k === (s.fake ? s.lifter : s.by))) return k === s.loser ? 'sad' : 'glad';
    if (s.by === k && s.tell && this.weighed(s)) return tells[s.tell][0];
    if (this.moods?.[k]) return this.moods[k].look;
    return s.phase === 'open' && k === s.by ? 'shock' : s.phase === 'wait' && s.turn === k && s.by !== k ? 'think' : 'calm';
  },
  look(k, look, time = 2600) {
    this.moods ||= [];
    const show = () => {
      if (labels[k]) showFace(labels[k].firstChild, personAt(k), this.mood(game.state, k));
      this.speak(game.state);
    };
    clearTimeout(this.moods[k]?.timer);
    this.moods[k] = { look, timer: setTimeout(() => { this.moods[k] = null; show(); }, time) };
    show();
  },
  // 对质：大头像、报的话。没人说话时写该报什么
  speak(s) {
    const L = this.L;
    if (!L) return;
    const node = el('claim') || el('labels').appendChild(Object.assign(tag('div'), { id: 'claim' }));
    if (!node.firstChild) node.append(tag('div', 'pic'), tag('p'));
    const [face, words] = node.children, talking = s.by >= 0 && s.laid.length && s.phase !== 'play', lead = s.phase === 'play' && s.by < 0;
    node.hidden = s.phase === 'over' || lead || !talking && s.phase !== 'play';
    if (node.hidden) return;
    node.className = talking ? 'said' + (s.by ? '' : ' mine') : 'turn';
    face.hidden = !talking;
    // 点数是 10 时字宽，往左长，不碰右边的牌
    const edge = !L.tall && (talking || L.low);
    node.style.cssText = `left:${edge ? L.claim.right : L.middle}px;top:${L.claim.y}px;--s:${L.size}px;` + (edge ? 'translate:-100% -50%' : '');
    if (talking) showFace(face, personAt(s.by), this.mood(s, s.by));
    const sweat = talking && this.weighed(s) && tells[s.tell]?.[1];
    if (sweat && !face.querySelector('.drops')) face.insertAdjacentHTML('beforeend', drops);
    else if (!sweat) face.querySelector('.drops')?.remove();
    const key = talking ? s.by + s.laid.join() : 'turn' + s.rank;
    if (node.dataset.key === key) return;
    node.dataset.key = key;
    words.replaceChildren(tag('small', '', talking ? (s.by ? nameOf(s.by) + '说这是' : '你说这是') : '轮到你，扣几张都得说是'), tag('b', '', talking ? game.CN[s.laid.length] + '张 ' + s.rank : s.rank));
    node.style.animation = 'none';
    node.offsetWidth;
    node.style.animation = '';
  },
  // 按钮、提示、选点数。选牌时只动这些
  controls(s) {
    const L = this.L, view = game.renderVals(), told = s.phase === 'open' && this.told, mine = s.hands[0].filter(code => game.rk(code) === s.rank).length;
    const list = s.phase === 'over' || watching() || s.phase === 'open' && (!told || game.online) ? [] : view.acts.filter(a => a.bg !== '#3d1a59');
    buttons(list.map(a => ({ text: a.t, go: a.go, look: a.bg === '#512a6d' ? '' : told ? 'main auto' : a.t === '我不信！' || a.t === '唬他们' ? 'win' : 'main' })));
    const acts = el('acts'), say = el('say'), picked = s.sel.length;
    // 竖屏左边是自己的名牌，按钮在剩下的地方居中
    acts.style.cssText = `left:${L.tall ? (124 + L.W) / 2 : L.middle}px;right:auto;top:${L.acts}px;translate:-50% -50%`;
    const words = {
      ask: '你手里' + (mine ? '有 ' + mine + ' 张 ' : '没有 ') + s.rank,
      open: told ? s.pile.length + ' 张全归' + nameOf(s.loser) : nameOf(s.lifter) + '不信，掀开看看',
      play: picked ? (s.by < 0 ? '说它们是什么？点一个' : view.note) : s.by < 0 ? '你起头：选一到四张扣下' : '选牌扣下，真假随你' + (mine ? '。你有 ' + mine + ' 张 ' + s.rank : ''),
      wait: this.waits(s) && nameOf(s.turn) === '空位' ? '位子空着，等人坐下' : this.waits(s) && s.by >= 0 ? '等' + nameOf(s.turn) + '出牌' : s.passed >= 0 ? nameOf(s.passed) + '不跟' : s.by === 0 ? '看有没有人掀你' : s.by < 0 ? '等' + nameOf(s.turn) + '起头' : s.doubt.length ? '等' + s.doubt.map(nameOf).join('、') + '拿主意' : ''
    }[s.phase] || '';
    if (say.textContent !== words) say.textContent = words;
    const lead = s.phase === 'play' && s.by < 0;
    say.classList.toggle('call', ['ask', 'play'].includes(s.phase));
    const early = s.phase === 'wait' && s.by < 0;
    say.style.cssText = `left:${lead || early || s.phase === 'play' && !L.low ? L.middle : L.say.x}px;top:${lead && !L.tall ? L.claim.y - L.size / 2 - (L.low ? 2 : 6) : early ? L.claim.y : L.say.y}px;translate:-50% -50%`;
    // 起头时在正中挑点数，一直摆着，选了牌才亮
    const extra = el('extra'), key = lead ? (picked ? view.ranks.find(r => r.bg === '#ffe0cb')?.r : '-') : '';
    extra.style.cssText = `left:${L.middle}px;top:${L.tall ? (L.claim.y + L.laid.y) / 2 : L.claim.y + L.size * .1 + (L.low ? 14 : 30)}px;translate:-50% -50%`;
    if (extra.dataset.key === key) return;
    extra.dataset.key = key;
    if (!key) return extra.replaceChildren();
    const row = tag('div', 'ranks' + (picked ? '' : ' idle'));
    row.append(...game.RANKS.map(rank => {
      const node = tag('button', rank === key ? 'on' : '', rank);
      node.type = 'button';
      node.disabled = !picked;
      node.onclick = () => { game.setState({ claim: rank }); cue('pick'); };
      return node;
    }));
    extra.replaceChildren(row);
  },
  hand(s) {
    const cards = s.hands[0], { W, sl, sr, tall, low, card, peek, foot } = this.L, rows = tall && cards.length > 8 ? 2 : 1, per = Math.ceil(cards.length / rows), hand = el('hand'), key = cards.join() + rows;
    const wide = Math.min(W - sl - sr - (tall ? 16 : low ? 150 : 300), low ? 760 : 1240);
    hand.className = 'fan';
    hand.style.cssText = `--w:${card}px;--step:${Math.min(card + 5, (wide - card) / Math.max(1, per - 1))}px;--peek:${peek}px;bottom:${foot}px`;
    if (hand.dataset.key !== key) {
      hand.dataset.key = key;
      hand.replaceChildren(...Array.from({ length: rows }, (_, r) => {
        const row = tag('div');
        row.append(...cards.slice(r * per, (r + 1) * per).map((code, n) => {
          const node = tag('button', 'poker'), i = r * per + n;
          node.type = 'button';
          node.dataset.i = i;
          node.style.zIndex = i + 1;
          node.style.backgroundImage = 'url(' + faces.url(faces.poker(code)) + ')';
          node.setAttribute('aria-label', game.card(code === '8h' ? '7h' : code).name.replace('7', code === '8h' ? '8' : '7'));
          node.onclick = event => { if (!event.detail) this.pick(i); };
          return node;
        }));
        return row;
      }));
    }
    hand.querySelectorAll('.poker').forEach((node, i) => {
      const on = s.sel.includes(i), look = 'poker' + (on ? ' up' : '') + (s.phase !== 'over' && game.rk(cards[i]) === s.rank ? ' use' : '');
      if (node.className !== look) node.className = look;
      node.setAttribute('aria-pressed', String(on));
    });
  },
  // 选或放下一张。on 不给就反过来
  pick(i, on) {
    const { phase, sel } = game.state;
    if (phase !== 'play' || on === sel.includes(i)) return;
    if (!sel.includes(i) && sel.length > 3) return notice('一次最多扣四张'), cue('nope');
    cue('pick', { rate: sel.includes(i) ? .75 : 1 });
    game.renderVals().hand[i].tap();
  },
  // 点一下选一张，按住滑过去，经过的都跟着选上或放下
  fingers() {
    let drag = null;
    const under = event => document.elementFromPoint(event.clientX, event.clientY)?.closest?.('#hand .poker');
    el('hand').addEventListener('pointerdown', event => {
      const hit = event.target.closest('.poker');
      if (!event.isPrimary || event.button || !hit || game.state.phase !== 'play') return;
      const i = +hit.dataset.i;
      drag = { id: event.pointerId, on: !game.state.sel.includes(i), last: i };
      this.pick(i, drag.on);
    });
    addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return;
      if (event.pointerType === 'mouse' && !event.buttons) return drag = null;
      const hit = under(event), i = hit ? +hit.dataset.i : -1;
      if (i < 0 || i === drag.last) return;
      drag.last = i;
      this.pick(i, drag.on);
    });
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { drag = null; });
  },
  quick(s, was) {
    if (!this.L || s === was || Object.keys(s).some(key => !['sel', 'claim'].includes(key) && s[key] !== was[key])) return false;
    this.controls(s);
    this.hand(s);
    return true;
  },
  // 结算铺在牌桌上，按剩几张排
  ending(s) {
    const won = s.over === 0, caught = k => game.caught[seatOf(k)], box = tag('div', 'end tally ' + (won || watching() ? 'win' : 'lose')), top = tag('div', 'banner'), title = tag('h1', '', watching() ? '打完了' : won ? '赢了' : '输了');
    title.dataset.text = title.textContent;
    top.innerHTML = ribbon;
    top.append(title);
    const four = tag('div', 'four');
    four.append(...[0, 1, 2, 3].sort((a, b) => (b === s.over) - (a === s.over) || s.hands[a].length - s.hands[b].length).map(k => {
      const one = tag('section', k === s.over ? 'best' : ''), face = tag('div', 'pic'), left = s.hands[k].length;
      face.innerHTML = portrait(personAt(k), k === s.over ? 'glad' : 'sad');
      one.append(face, tag('b', 'name', nameOf(k)), tag('strong', k === s.over ? 'up' : '', k === s.over ? '出完' : '剩 ' + left), tag('small', '', '抓到 ' + game.right[seatOf(k)] + ' · 被抓 ' + caught(k)));
      if (k === s.over) one.insertAdjacentHTML('beforeend', crown);
      return one;
    }));
    const best = [1, 2, 3].reduce((a, b) => caught(b) > caught(a) ? b : a);
    box.append(top, tag('p', 'why', won && !watching() ? '你先把牌出完了' : nameOf(s.over) + '先出完了' + (caught(best) > 1 ? '。这局最爱唬人的是' + nameOf(best) : '')), four);
    return box;
  }
};

// 掼蛋选牌。按下时记住每张牌的位置，整个手势都按这个算：牌抬起来也不会让手指底下换了一张。
// 横着滑按列算：从按下的那列到手指所在的那列都选上，滑到矮列上方的空处也算，往回滑就退掉。
// 竖着滑按张算：从按下的那张到手指所在的那张。
function swipe() {
  let drag = null;
  const read = () => {
    el('hand').getAnimations({ subtree: true }).forEach(move => move.finish());
    return [...el('hand').children].map(row => [...row.children].map(column => [...column.querySelectorAll('.poker')].map(node => {
      const { left, right, top, bottom } = node.getBoundingClientRect(), i = +node.dataset.i;
      return { left, right, top, bottom, i, all: node.dataset.all ? node.dataset.all.split(',').map(Number) : [i] };
    })));
  };
  // 按下的是哪张：后画的盖在上面，所以倒着找；差几个像素没点准，算最近的那张
  const find = (rows, x, y) => {
    const list = rows.flatMap((row, r) => row.flatMap((column, c) => column.map((card, n) => ({ card, r, c, n })))).reverse();
    const far = ({ card }) => Math.hypot(Math.max(card.left - x, 0, x - card.right), Math.max(card.top - y, 0, y - card.bottom));
    const near = list.reduce((a, z) => !a || far(z) < far(a) ? z : a, null);
    return near && far(near) <= 12 ? near : null;
  };
  const spotOf = (rows, i) => {
    for (const [r, row] of rows.entries()) for (const [c, column] of row.entries()) for (const [n, card] of column.entries()) if (card.i === i) return { card, r, c, n };
    return null;
  };
  const last = (list, test) => Math.max(0, list.findLastIndex(test));
  const move = (x, y) => {
    const { row, from, path } = drag, c = last(row, column => column[0].left <= x), n = last(row[c], card => card.top <= y);
    const low = Math.min(from, c), high = Math.max(from, c);
    for (const key of path.keys()) if (key < low || key > high) path.delete(key);
    if (path.has(c)) path.get(c)[1] = n;
    else path.set(c, [n, n]);
  };
  const apply = () => {
    const { row, base, path } = drag, { sel } = game.state;
    // 滑过三列以上，每列只要一张，手歪一点不会多带
    const swept = [...path].flatMap(([c, [a, b]]) => path.size > 2 ? row[c][a].all : row[c].slice(Math.min(a, b), Math.max(a, b) + 1).flatMap(card => card.all));
    // 有一张没选就全选上，本来都选着才全放下
    drag.drop = swept.every(i => base.includes(i));
    const next = drag.drop ? base.filter(i => !swept.includes(i)) : [...new Set([...base, ...swept])];
    if (next.length === sel.length && next.every(i => sel.includes(i))) return;
    game.tip = -1;
    game.setState({ sel: next });
    // 先让牌亮起来，再出声；放下低一点
    setTimeout(() => cue('pick', { rate: next.length > sel.length ? 1 : .75 }));
  };
  const begin = card => {
    const { state } = game, choices = game.choices();
    if (choices) {
      if (choices.includes(state.hands[game.me][card.i]) && !state.sel.includes(card.i)) game.setState({ sel: [card.i] });
      return false;
    }
    return !(game.auto || state.tribute || state.over || state.out.includes(game.me));
  };
  const press = (rows, { r, c, n }, more) => {
    drag = { row: rows[r], from: c, path: new Map([[c, [n, n]]]), hand: game.state.hands[game.me], base: game.state.sel, ...more };
    apply();
  };
  addEventListener('pointerdown', event => {
    // 第二根手指按下来是要缩放，不是选牌
    if (!event.isPrimary) drag = null;
    if (!event.isPrimary || event.button) return;
    drag = null;
    if (game.auto) return;
    if (!el('over').hidden || event.target.closest?.('header, .seat, #chat, #acts button, #extra button, dialog')) return;
    // 牌还在滑动归位时，认画面上手指底下的那张
    const rows = read(), { clientX: x, clientY: y } = event, seen = event.target.closest?.('#hand .poker'), spot = seen && spotOf(rows, +seen.dataset.i) || find(rows, x, y);
    if (!spot) {
      // 点上面空桌子，选中的牌全放下
      if (game.state.sel.length && !game.state.tribute && rows.length && y < el('acts').getBoundingClientRect().top - 24) {
        cue('pick', { rate: .75 });
        game.tip = -1;
        game.setState({ sel: [] });
      }
      return;
    }
    if (begin(spot.card)) press(rows, spot, { id: event.pointerId, x, y, moved: false });
  });
  addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    if (game.state.hands[game.me] !== drag.hand || event.pointerType === 'mouse' && !event.buttons) {
      drag = null;
      return;
    }
    const points = event.getCoalescedEvents?.() || [];
    for (const { clientX: x, clientY: y } of points.length ? points : [event]) {
      const far = Math.hypot(x - drag.x, y - drag.y);
      // 手指抖一下不算滑
      if (!drag.moved && far < 9) continue;
      if (!drag.moved) el('hand').setPointerCapture?.(drag.id);
      drag.moved = true;
      const steps = Math.ceil(far / 4);
      for (let i = 1; i <= steps; i++) move(drag.x + (x - drag.x) * i / steps, drag.y + (y - drag.y) * i / steps);
      drag.x = x;
      drag.y = y;
    }
    if (drag.moved) apply();
  });
  addEventListener('pointerup', event => {
    if (!drag || event.pointerId !== drag.id) return;
    // 松手时补成一手完整的牌
    if (game.state.hands[game.me] === drag.hand && !drag.drop) {
      const next = game.fill(drag.base, drag.path.size > 1);
      if (next) game.setState({ sel: next });
    }
    drag = null;
  });
  addEventListener('pointercancel', () => { drag = null; });
  // 键盘：回车或空格选一张
  el('hand').addEventListener('click', event => {
    const node = event.target.closest('.poker');
    if (event.detail || !node) return;
    const rows = read(), spot = spotOf(rows, +node.dataset.i);
    if (spot && begin(spot.card)) press(rows, spot);
    drag = null;
  });
}

// 观战席：右上角那一位。坐着时点它站起来；站着时有空位就坐下，没有就排队。返回这次有没有变
function bench() {
  if (!game.folk) return false;
  let node = el('bench');
  if (!node) {
    node = tag('button');
    node.id = 'bench';
    node.type = 'button';
    node.append(tag('div', 'pic'), tag('small', '', '观战席'), tag('b'));
    node.onclick = () => {
      const stood = game.auto, open = stood && game.vacant >= 0, spare = game.online?.view.spare;
      sound('tap');
      if (game.online) {
        notice(!stood ? '五秒里还能坐回来，过后人机接着打你的牌' : open ? '你坐回来了，接着打' : game.queued ? '不坐了' : spare ? '下一' + (kind === 'guandan' ? '副' : '局') + '你来换人机' : '排上了，有空位就轮到你');
        return stood ? game.sitDown() : game.standUp();
      }
      if (stood) game.sitDown();
      else game.standUp();
      if (!stood) notice(nameOf(0) + '马上来坐，反悔就快点坐下');
      else if (open) {
        notice('你坐回来了，接着打');
        if (kind === 'guandan' && remember.get('tidy')) game.tidy(true);
      } else notice(game.queued ? (game.vacant >= 0 ? '有空位，下一局你来打' : '排上了，有人起身就轮到你') : '不排队了');
    };
    document.querySelector('.sound').before(node);
  }
  const free = game.auto && game.vacant >= 0 && !ended();
  // 刚空出来的位子被人坐了，或者排队排到了，说一声
  if (bench.free && !free && game.auto && !ended()) notice(game.NAME[bench.free - 1] + '坐下了。想再打，要等有空位');
  if (bench.queued && !game.auto) notice(game.online ? '轮到你了，坐下打' : bench.own ? '你坐回来了' : '轮到你了，坐在' + game.PEOPLE[game.guest] + '的位子上');
  bench.free = free ? game.vacant + 1 : 0;
  bench.queued = game.queued;
  bench.own = game.own;
  const others = game.online?.view.watchers || 0, spare = game.online?.view.spare;
  const words = !game.auto ? '站起' : free ? '坐下' : game.queued ? (spare ? '下局坐' : '排队中') : spare ? '坐下' : '排队', key = words + game.guest + '/' + others;
  if (node.dataset.key === key) return false;
  node.dataset.key = key;
  node.lastChild.textContent = words;
  node.children[1].textContent = '观战席' + (others ? ' ' + others + ' 人' : '');
  node.classList.toggle('due', game.queued);
  node.setAttribute('aria-label', { 站起: '站起来，去观战席', 坐下: '坐下打牌', 下局坐: '下一局坐下，再点取消', 排队: '没有空位，点一下排队', 排队中: '正在排队，再点取消' }[words]);
  showFace(node.firstChild, game.guest);
  document.body.classList.toggle('standing', game.auto);
  return true;
}
// 顶上冒一句话，两秒多自己收
function notice(text) {
  el('notice')?.remove();
  if (!text) return;
  const node = tag('p', '', text);
  node.id = 'notice';
  node.setAttribute('role', 'status');
  node.onanimationend = () => node.remove();
  document.body.append(node);
}

const screens = { mahjong, guandan, bluff };
const screen = screens[kind];
if (!screen) location.replace('/');
else {
  document.title = screen.title + ' · 凑一桌';
  document.body.dataset.game = kind;
  el('rules').querySelector('h2').textContent = screen.title;
  const showRules = () => el('rules').querySelector('ul').replaceChildren(...screen.rules.map(text => tag('li', '', session && text.startsWith('右上角是观战席') ?
    '右上角是观战席。点“站起”，位子空五秒，还能坐回来，过后人机接着打你的牌。站着时点谁的头像就看谁的牌。有人机的位子，下一局就能坐；四家都是真人，就排队等空位。' :
    session && text.startsWith('看脸：') ? '看脸：人机扣牌时会露出小表情，有的一说假话就冒汗，有的专门演给你看。真人的脸看不出来，得靠自己猜。' :
    session && text.startsWith('名牌上写着') ? '名牌上写着他被抓过几回。有人扣牌后，每人有十秒决定信不信，没点就当信了；轮到自己出牌有 25 秒。连着两次没出，就转成托管，点一下屏幕接着自己打。' :
    session && text.startsWith('闹钟只是提醒') ? '每步限时 25 秒，到点替你走一手；连着两次没动就转成托管，点一下屏幕就能接着自己打。' : text)));
  showRules();
  el('help').onclick = () => el('rules').showModal();
  el('help').before(soundButton());
  // 安卓能直接全屏；iPhone 不让网页这么做，走“添加到主屏幕”
  if (document.fullscreenEnabled && matchMedia('(pointer: coarse)').matches && !matchMedia('(display-mode: standalone)').matches) {
    const full = tag('button', 'sound full', '⛶');
    full.type = 'button';
    full.setAttribute('aria-label', '全屏');
    full.onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    el('help').before(full);
  }
  // 声音一进门就开始备，选好玩法时第一手就能报
  loadKit();
  // 唬牌只有四个人
  (kind === 'bluff' ? [0, 1, 2, 3] : [0, 1, 2, 3, 4]).forEach(person => loadVoice(person, kind === 'guandan' ? '' : kind + '/'));
  await faces.ready();
  table = new Table(el('stage'), el('table'), kind);
  // 先选怎么玩：匹配、和朋友一桌，或者自己练
  const choice = together(kind, screen.title);
  if (el('gate')) window.loading?.done();
  session = await choice;
  showRules();
  game = screen.create();
  let queued = false, wasMine = false, heard = turned(game.state), sat = game.me;
  const render = () => {
    queued = false;
    const was = heard, moved = sat !== game.me;
    heard = turned(game.state);
    if (moved) {
      screen.me = sat;
      screen.turn?.((game.me - sat + 4) % 4);
      sat = game.me;
    } else if (!bench() && screen.quick?.(heard, was)) return;
    else if (heard !== was) screen.hear(heard, was);
    bench();
    const box = el('table').getBoundingClientRect();
    table.setShape(...screen.shape(box.height / box.width));
    screen.render(turned(game.state));
    window.loading?.done();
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
  chat = makeChat({
    skip: kind === 'guandan' ? [] : ['mate'],
    // 麻将、唬牌对家的名牌在左上角，话往右边冒
    side: kind !== 'guandan' ? k => k === 2 ? 'right' : '' : null,
    seat: k => labels[k], person: personAt, name: nameOf, empty: isEmpty, sitting: () => !game.auto && !ended(),
    look: (k, look, time) => screen.look(k, look, time), voice: talk, cue, tell: notice,
    send: session && (message => session.do('chat', message.type === 'gift' ? { ...message, to: seatOf(message.to) } : message))
  });
  if (session) session.onchat = message => labels.length && chat.show({ ...message, from: placeOf(message.from), to: placeOf(message.to) });
  setTimeout(() => chat.volunteer(1 + Math.floor(Math.random() * 3), { type: 'say', what: 'hello' }, 0, .7, 0), 2200);
  // 第一次来，说一声怎么用
  if (!remember.get('chatted')) setTimeout(() => {
    remember.set('chatted', true);
    notice('点自己的头像说话，点别人的头像送东西');
  }, 5000);
  if (kind === 'guandan') swipe();
  else {
    screen.fingers();
    // 自己想太久，有人会催；等别人等久了，“催一下”排到最前
    let turn, since = 0;
    setInterval(() => {
      const s = game.state, now = [s.phase, s.turn, s.asked, (s.pools || s.hands).flat().length].join(), mine = kind === 'bluff' ? ['ask', 'play'].includes(s.phase) : (s.phase === 'discard' ? s.turn : s.asked) === game.me && s.phase !== 'wait';
      if (turn !== now) [turn, since] = [now, 0];
      else if (++since === 12 && mine) chat.volunteer(1 + Math.floor(Math.random() * 3), { type: 'say', what: 'hurry' }, 0, .6);
      else if (since === 7 && !mine) chat.heat('hurry', 'think');
    }, 1000);
  }
  // 点按钮轻轻一声；选得不对时按“出牌”，闷闷两下
  addEventListener('click', ({ target }) => {
    const node = target.closest?.('button');
    if (!node || node.disabled) return;
    if (node.closest('#acts')) return node.textContent === '提示' && sound('tap');
    if (node.id === 'help' || node.closest('#over, dialog') || node.textContent === '记牌') sound('tap');
  }, true);
  addEventListener('pointerdown', ({ target }) => {
    const node = target.closest?.('#acts button');
    if (kind === 'guandan' && node?.disabled && game.state.turn === game.me && game.state.sel.length) cue('nope');
  }, true);
  render();
  if (session) {
    session.onerror = notice;
    // 联机时离桌要问一声，走了由人机接手
    el('home').onclick = event => {
      event.preventDefault();
      el('leave').showModal();
    };
    el('leave').querySelector('.go').onclick = () => session.leave();
    if (kind !== 'guandan') setInterval(() => {
      const left = watching() ? null : session.secondsFor(game.me), text = left == null || left > (kind === 'bluff' ? 5 : 10) ? '' : (el('say').textContent ? ' · ' : '') + '还剩 ' + left + ' 秒';
      if (el('say').dataset.left !== text) {
        el('say').dataset.left = text;
        if (left && left < 6) sound('tick');
      }
    }, 250);
  }
  window.__play = { game, table, session };
}
