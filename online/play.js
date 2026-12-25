// 麻将、掼蛋、唬牌的牌桌页面。规则在 design/src/，这里只管把局面摆上桌、接收操作。
import { Table } from './table3d.js';
import * as faces from './faces.js';
import * as effects from './effects.js';
import { portrait } from './portraits.js';
import { together } from './together.js';
import './zoom.js';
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
let table, game, session = null;

// 画面总把 game.me 那家放在下方。规则里的座位号是固定的，画之前先转成“从下方数第几家”：0 下方，1 右手，2 对面，3 左手
const seatOf = k => ((game.me || 0) + k) % 4;
const placeOf = k => k >= 0 ? (k - (game.me || 0) + 4) % 4 : k;
const isEmpty = k => !!game.auto && !game.state.over && game.vacant === seatOf(k);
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
    if (s.over) out.over = once(s.over, x => kind === 'mahjong' ? { ...x, who: x.who == null ? null : placeOf(x.who), dealer: placeOf(x.dealer), pays: spin(x.pays) }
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
    node.onclick = () => game.auto && game.watch(seatOf(k));
    node.append(face, tag('b'), tag('span'), tag('em'));
    if (k === 1) node.classList.add('east');
    if (side) node.classList.add('side', side);
    el('labels').append(node);
  }
  if (isEmpty(k)) [name, look] = ['空位', 'calm'];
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

// ============ 麻将 ============
const mahjong = {
  title: '福州麻将',
  rules: ['先凑齐 5 组（三张连着、三张一样或一杠）加一对的人胡。', '每局翻一张金，金能当任何牌，但不能拿来吃碰杠。',
    '上家打的可以吃，谁打的都可以碰、杠。暗杠算 2 分，别的杠 1 分，杠完从牌尾补一张。', '东南西北中发白、春夏秋冬梅兰竹菊都是花，摸到就亮出来换一张，每张 1 分，凑齐一套四张算 6 分。',
    '开金后，加上翻出的那张金就成牌，可以抢金。', '手里拿齐三张金，不成牌也能胡，叫三金倒。', '别人碰过又补杠，正好是你要的那张，可以抢杠胡。',
    '手里只差配一张金、摸什么都能胡时，只能自摸；打出过金也只能自摸。',
    '算分：底 5 加花、杠、金和连庄。谁胡了，另外三家都付一份，自摸翻倍。', '奖分只取最高一项，也翻倍：一张花 15，无花无杠、天胡、抢金 30，三金倒 40，金雀（两张金做将）60，金龙（三张金一组）120。',
    '庄家胡了或流局就接着坐庄，否则轮到下家。', '右上角是观战席。点“站起”，位子空五秒，还能坐回来；之后观战席上的人坐下，接着打你的牌。站着时点谁的头像就看谁的牌。想再打就点“排队”，一局打完有人起身，才有位子坐。', '点一下手牌抬起，再点一下或往上划就打出。带“听”字的牌，打掉它就差一张胡。'],
  create() {
    const g = new Mahjong({});
    if (session) return session.drive(g);
    g.deal();
    return g;
  },
  shape(aspect) { return isTall() ? [8, Math.max(8.9, Math.min(11, 8.6 * aspect))] : [Math.max(11.4, Math.min(15, 8.6 / aspect / 1.05)), 8.6]; },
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
  hear(s, was) {
    if (s.wall.length > was.wall.length) sound('shuffle');
    else if (s.opening && !was.opening) sound('gold');
    else if (s.calls !== was.calls && s.calls.some(Boolean)) {
      const text = s.calls.find(Boolean);
      sound(text[0] === '补' && text[1] === '花' ? 'jump' : text[0] === '摸' ? 'tile' : 'slam');
    } else if (s.pools.flat().length > was.pools.flat().length) sound('tile');
    else if (s.phase !== was.phase && ['claim', 'offer'].includes(s.phase)) sound('turn');
    else if (s.phase === 'discard' && was.phase !== 'discard') sound('tap');
  },
  render(s) {
    const [w, d] = table.shape, [tw, th] = [.77, 1.03], gold = game.GOLD;
    const tile = code => faces.mahjong(code, code === gold);
    const mine = s.hands[0], list = [], picked = s.sel >= 0 ? mine[s.sel] : '';
    const [, , ux, uz] = labelSize();
    // 四家各占一条桌边：名牌、立着的手牌、吃碰杠。中间一整块放打出的牌，正中是金。
    const plate = 128 * ux, edge = Math.max(50 * uz + .22, 1.2), tallPlate = 92 * uz, side = Math.max(58 * ux, isTall() ? 1.28 : 1.75) + .12;
    const inner = w - side * 2 - .2, room = d - edge * 2 - .1;
    const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
    const dealer = s.over ? s.over.dealer : placeOf(game.dealer), streak = s.over ? s.over.streak : game.streak;
    const badge = k => k !== dealer ? '' : streak ? '庄 ' + (streak + 1) : '庄';

    // 打出的牌：各在自己那一侧，全都正着摆。先试大的，摆不下再缩。
    const counts = s.pools.map(pool => Math.max(8, pool.length)), hub = Math.max(1.25, 66 * ux);
    const least = th * .8 + 46 * uz; // 正中的金和两行字至少要这么高
    let zoom = 1.04, across, beside, lines, core;
    do {
      zoom -= .04;
      across = Math.min(8, Math.floor(inner / tw / zoom));
      beside = Math.min(5, Math.floor((inner - hub) / 2 / tw / zoom));
      lines = [Math.ceil(counts[2] / across), Math.max(2, Math.ceil(Math.max(counts[1], counts[3]) / Math.max(1, beside))), Math.ceil(counts[0] / across)];
      core = Math.max(least, lines[1] * th * zoom);
    } while (zoom > .5 && (beside < 2 || (lines[0] + lines[2]) * th * zoom + core + .3 > room));
    const px = tw * zoom, pz = th * zoom, height = (lines[0] + lines[2]) * pz + core + .3;
    const top = -d / 2 + edge + (room + .1 - height) / 2, middle = top + lines[0] * pz + .15, bottom = middle + core + .15;
    const river = (k, x0, z0, columns) => s.pools[k].forEach((code, i) => {
      const fresh = s.last && !s.rob && s.from === k && i === s.pools[k].length - 1;
      list.push({
        id: k + '-' + i, face: tile(code), gold: code === gold, x: x0 + (i % columns + .5) * px, z: z0 + (Math.floor(i / columns) + .5) * pz,
        from: seatAt(k), glow: fresh && s.phase !== 'over' || code === picked, scale: (fresh ? 1.16 : 1) * zoom, y: fresh ? .2 : 0
      });
    });
    river(2, -across * px / 2, top, across);
    river(0, -across * px / 2, bottom, across);
    river(3, -hub / 2 - beside * px, middle, beside);
    river(1, hub / 2, middle, beside);

    // 吃碰杠：杠的第四张叠在中间那张上面，暗杠扣着
    const set3 = (k, set, n, x, z, scale) => set.tiles.forEach((code, i) => list.push({
      id: 'm' + k + '-' + n + '-' + i, face: tile(code), down: set.kind === 'hidden' && s.phase !== 'over' && (k > 0 || i !== 3), x: x + ((i === 3 ? 1 : i) + .5) * tw * scale, z, y: i === 3 ? .48 * scale : 0,
      scale, from: seatAt(k), glow: s.rob && s.from === k && code === s.last && i === 3
    }));
    // 对家和自己：名牌在左，牌往右排
    const start = -w / 2 + plate + .3, long = w / 2 - .2 - start;
    const backs = Math.min(.5, long / 17 / tw);
    s.hands[2].forEach((code, i) => list.push({ id: 'h2-' + i, face: faces.mahjongBack(), stand: true, x: start + (i + .5) * tw * backs, z: -d / 2 + .17, scale: backs, from: [0, 0] }));
    const flat = (k, z, most) => {
      const scale = Math.min(most, long / Math.max(3, s.sets[k].length) / (tw * 3 + .2));
      s.sets[k].forEach((set, n) => set3(k, set, n, start + n * (tw * 3 + .2) * scale, z, scale));
    };
    flat(2, -d / 2 + edge - .4, .56);
    flat(0, d / 2 - edge / 2 - .02, .86);
    // 左右两家：名牌在上，手牌贴着桌边竖着排，吃碰杠在里侧
    const column = -d / 2 + edge + tallPlate + .1, deep = d / 2 - edge - column, narrow = Math.min(.45, deep / 17 / tw), small = Math.min(.62, (side - .36) / tw / 3, deep / 5 / (th + .1));
    for (const [k, sign] of [[3, -1], [1, 1]]) {
      s.hands[k].forEach((code, i) => list.push({ id: 'h' + k + '-' + i, face: faces.mahjongBack(), stand: true, turn: -sign * Math.PI / 2, x: sign * (w / 2 - .16), z: column + (i + .5) * tw * narrow, scale: narrow, from: [0, 0] }));
      s.sets[k].forEach((set, n) => set3(k, set, n, sign < 0 ? -w / 2 + .32 : w / 2 - .32 - tw * 3 * small, column + (n + .5) * (th + .1) * small, small));
    }

    // 正中：翻出来的金，还有几张金没露面，牌还剩几张
    const hubZ = middle + core / 2, textZ = hubZ + th * .4 + .04;
    if (gold) list.push({ id: 'gold', face: tile(gold), gold: true, x: 0, z: s.opening ? hubZ : hubZ - 23 * uz, scale: s.opening ? 2.4 : .8, from: [0, hubZ] });
    table.place(list);
    const center = el('center') || el('labels').appendChild(Object.assign(tag('div'), { id: 'center' }));
    center.hidden = !gold || !!s.opening;
    if (gold) {
      const shown = [...mine, ...s.pools.flat()].filter(code => code === gold).length;
      center.replaceChildren(tag('b', '', '金余 ' + Math.max(0, 3 - shown)), tag('span', '', '牌剩 ' + game.left()));
      const [left, y] = table.project(0, textZ);
      center.style.left = left + 'px';
      center.style.top = y + 'px';
    }

    const who = (k, x, z, side) => label(k, x, z, {
      name: nameOf(k), badge: badge(k), points: signed(game.points[seatOf(k)]), count: k ? s.hands[k].length + ' 张' : '', note: '花 ' + s.flowers[k].length,
      active: s.turn === k && s.phase !== 'over', speech: k || watching() ? s.calls[k] : '', side,
      look: s.over ? (s.over.who == null ? 'calm' : s.over.who === k ? 'glad' : 'sad') : /^(吃|碰|杠|暗杠|补杠)/.test(s.calls[k]) ? 'glad' : s.last && s.from === k && s.calls.some(text => /^(碰|杠)/.test(text)) ? 'shock' : s.turn === k ? 'think' : 'calm'
    });
    who(2, -w / 2 + plate / 2 + .1, -d / 2 + edge / 2 - .02);
    who(0, -w / 2 + plate / 2 + .1, d / 2 - edge / 2 - .02);
    who(3, -w / 2 + side / 2 + .02, -d / 2 + edge + tallPlate / 2, 'left');
    who(1, w / 2 - side / 2 - .02, -d / 2 + edge + tallPlate / 2, 'right');
    el('status').hidden = true;

    const { ask, acts } = game.prompt(), claiming = s.phase === 'claim';
    el('say').textContent = ask === '再点一次也能打出' ? '打出' + game.face(mine[s.sel]).name + '？' : ask;
    el('say').classList.toggle('call', ['claim', 'offer', 'discard'].includes(s.phase) && acts.length + (s.phase === 'discard' && s.turn === 0) > 0);
    buttons(s.phase === 'over' ? [] : acts.map((a, i, all) => ({ text: a.t, go: a.go, look: a.kind === 'dim' ? '' : i === all.length - 1 ? 'main' : 'second' })));

    const extra = el('extra');
    extra.replaceChildren(...(watching() ? [tag('p', 'seeing', isEmpty(0) ? '位子空着，点“坐下”还能回来' : '正在看' + nameOf(0) + '的牌，点头像换人看')] : []));
    if (s.phase === 'discard' && s.sel >= 0) {
      const rest = mine.filter((_, i) => i !== s.sel), waits = this.waitsOf(rest);
      if (waits.length) {
        // 别家的暗杠看不到，不算进余张
        const seen = [gold, ...mine, ...s.sets.flat().filter(set => set.kind !== 'hidden' || s.sets[0].includes(set)).flatMap(set => set.tiles), ...s.pools.flat()];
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
        if (picked === gold || s.goldOut[0] || game.idle(rest)) row.append(tag('b', 'only', '只能自摸'));
        extra.append(row);
      }
    }

    // 手牌
    const order = mine.map((code, i) => ({ code, i })), fresh = s.drawn && s.turn === 0 && !s.fresh ? order.at(-1) : null;
    const rows = isTall() && order.length > 9 ? 2 : 1, per = Math.ceil(order.length / rows);
    const claims = claiming ? s.can : null;
    const useful = code => claims && (claims.peng && !s.chi ? code === s.last : claims.chi.some(p => p.includes(code)));
    const ready = this.ready(s);
    const hand = el('hand');
    hand.className = 'tiles';
    hand.style.setProperty('--w', Math.min(rows === 2 ? 56 : 62, (Math.min(innerWidth - sideArea(), 1100) - 20 - (fresh ? 10 : 0)) / per - 3) + 'px');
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
          if (game.state.phase !== 'discard') return;
          if (start - event.clientY > 36 && code !== gold) game.throwOut(i);
          else game.tap(i);
          start = undefined;
        };
        node.onclick = event => { if (!event.detail) game.tap(i); };
        return node;
      }));
      return row;
    }));

    const o = s.over;
    finish(o && {
      good: o.who === 0 && !watching(), shout: o.who == null ? '' : o.who || watching() ? nameOf(o.who) + '胡了' : '胡！', title: o.who == null ? o.big : nameOf(o.who) + '胡了', text: o.text, cards: o.who == null ? null : [...s.sets[o.who].flatMap(set => set.tiles), ...o.hand].map(tile),
      sum: o.who == null ? null : [['底', 5], ['花 ' + o.flowers + ' 张', o.flower], ['杠', o.kong], ['金', o.gold], ...(o.streak ? [[o.who === o.dealer ? '连庄' : '庄家多付', o.streak]] : [])]
        .filter(([, value]) => value).map(([name, value], i) => [name, (i ? '+' : '') + value]).concat(o.times > 1 ? [['翻倍', '×2', 'more']] : [], o.bonus ? [[o.title, '+' + o.bonus, 'more']] : []),
      tally: [0, 1, 2, 3].map(k => [k, nameOf(k), signed(o.pays[k]) || '0', '累计 ' + (signed(game.points[seatOf(k)]) || '0')])
    }, () => game.deal());
  }
};

// ============ 掼蛋 ============
const remember = {
  get: name => localStorage.getItem('guandan.' + name) === '1',
  set: (name, on) => localStorage.setItem('guandan.' + name, on ? '1' : '0')
};
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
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
    '点牌或按住滑过去选牌，别人出牌时也能先选好。跟对子、三张时点一张就帮你补齐，横着滑过几列会凑成一手，滑多了往回退；点一下空桌子全放下。不会出就点“提示”，会说为什么这么出，该不要时也会劝你不要，再点换一种。', '右下角：哪门花色亮了，就能凑那门的同花顺，点一下帮你挑出来。“理牌”把炸弹、顺子、连对各理成一列，点一下整列选中；自己选几张再点“成组”，也能理成一列。', '闹钟只是提醒，走完不会替你出牌。', '谁剩 10 张以内会报张数。你先出完，可以看对家的手牌。', '右上角是观战席。点“站起”，位子空五秒，还能坐回来；之后观战席上的人坐下，接着打你的牌。站着时点谁的头像就看谁的牌。想再打就点“排队”，一副打完有人起身，才有位子坐，坐到对手的位子就换了队。'],
  create() {
    const g = new Guandan({});
    if (session) session.drive(g);
    else g.match();
    this.laid = {};
    this.heard = g.deals;
    cue('open');
    cue('deal', { wait: .05 });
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
      if (this.heard !== game.deals) {
        cue('open');
        cue('deal');
      } else cue('tidy');
      this.heard = game.deals;
      if (remember.get('tidy') && !s.over) game.tidy(true);
    } else if (s.tribute && s.tribute.step !== was.tribute?.step) {
      const { step, gifts, givers } = s.tribute;
      if (step === 'refuse') {
        cue('refuse');
        givers.forEach((k, i) => s.says[k] && talk(k, '抗贡', { wait: .15 + i * .5 }));
      } else if (step === 'gave') gifts.forEach((gift, i) => { cue('gift', { seat: gift.from, wait: i * .18 }); talk(gift.from, '进贡', { wait: i * .7 }); });
      else if (step === 'returned') gifts.forEach((gift, i) => { cue('gift', { seat: gift.to, wait: i * .18 }); talk(gift.to, '还贡', { wait: i * .7 }); });
      else if (game.choices()) cue('turn');
    } else if (s.trick && s.trick.cards !== was.trick?.cards) this.fresh = { ...s.trick, to: was.trick?.by, on: was.trick?.cards, over: was.trick?.kind };
    // 一轮打完，桌上的牌收走。自己拿下这一轮响一声亮的；出完的人由搭档接风，一阵风过去
    const ended = was.trick && !s.trick && !s.over, mineNow = !s.tribute && s.turn === 0 && was.turn !== 0 && !s.over && !s.out.includes(0) && !watching();
    if (ended) {
      cue('sweep', { wait: .1, seat: was.trick.by });
      if (s.turn !== was.trick.by) cue('breeze', { wait: .15, seat: s.turn });
      else if (mineNow) cue('take', { wait: .2 });
    }
    // 轮到自己：别人刚出完牌的话，等牌落稳再响。对手只剩一两张时，多两下心跳
    if (mineNow) {
      const wait = this.fresh ? .55 : .15;
      if (!ended) cue('turn', { wait });
      if ([1, 3].some(k => s.hands[k].length && s.hands[k].length < 3)) cue('heart', { wait: wait + .3 });
    }
    const quiet = s.says.findIndex((text, k) => text === '不要' && was.says[k] !== '不要');
    if (quiet >= 0) {
      cue('pass', { seat: quiet });
      talk(quiet, '不要', { wait: .05 });
    }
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
        cue('banner');
        if (!s.over.us && !watching()) return;
        // 星星盖上去时一颗一声；彩纸撒在人物后面，不挡名次
        [.52, .67, .82].slice(0, s.over.up).forEach((wait, take) => cue('star', { wait, take }));
        cue('crown', { wait: .95 });
        for (let i = 0; i < s.over.up; i++) cue('step', { wait: 1.15 + i * .13, take: i });
        cue('cheer', { wait: .5 });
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
    face.textContent = left;
    this.clock.classList.toggle('late', mine && left < 6);
    if (mine && left < 6 && left) cue(left < 3 ? 'hurry' : 'tick');
    if (mine && !left) cue('turn');
  },
  // 这一手的动静：牌落桌、牌型大字、炸弹、报牌、名次
  show(s, spots, boxes, L) {
    const move = this.fresh, screen = [el('stage'), el('hand')];
    this.fresh = null;
    if (move) {
      const { by, kind, tier, to, on, cards, over } = move, box = boxes[by];
      this.announce(by, kind, cards, over, to);
      this.foley(by, kind, tier, cards, !s.hands[by].length, over);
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
          cue(tier > 6 ? 'boom3' : tier === 6 ? 'flush' : tier === 5 ? 'boom2' : 'boom1', { seat: to ?? by });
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
            cue('scatter', { seat: to, wait: .1 });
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
        cue('warn', { seat: k, level: n < 3 ? 1.2 : 1 });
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
        cue(place === '头游' ? 'first' : 'place', { seat: k });
        if (place === '头游' && k % 2 === 0) cue('cheer', { wait: .5, level: .7 });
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
    talk(by, bomb ? '炸' + bomb[1] : kind);
  },
  // 出牌的动静：甩出去，一张张落桌。顺子每落一张拨一根弦，点数越大音越高
  foley(by, kind, tier, cards, last, over) {
    const rank = game.rank(cards[0]), high = game.ORDER.indexOf(rank);
    cue('toss', { seat: by });
    if (tier) cue('fuse', { seat: by });
    // 炸弹压炸弹，先滚一通鼓
    if (tier && /炸|天王|同花顺/.test(over || '')) cue('roll', { seat: by });
    const big = last || tier || cards.length === 1 && game.val(game.rank(cards[0])) >= game.val('A');
    cards.forEach((card, i) => {
      const wait = .17 + i * .05;
      cue(big && i === cards.length - 1 ? 'slam' : 'land', { seat: by, wait, level: (i ? .55 : .85) * (big ? 1.1 : 1) });
      if (kind === '顺子') cue('pluck', { seat: by, wait: wait + .02, take: Math.min(5, Math.floor(high / 2)) + i });
    });
    const tail = { 三连对: ['pairs', .28], 钢板: ['steel', .4], 三带二: ['trio', .3] }[kind];
    if (tail) cue(tail[0], { seat: by, wait: tail[1] });
    // 对子、三张按点数定音高；王、尖、级牌各有各的响
    const chime = { 对子: 'duo', 三张: 'triple' }[kind], solo = kind === '单张' && ({ BJ: 'king2', SJ: 'king1', A: 'high', [game.lv]: 'high' }[rank]);
    if (chime) cue(chime, { seat: by, wait: .2, take: high < 0 ? 7 : Math.floor(high / 2) });
    if (solo) cue(solo, { seat: by, wait: .18 });
    // 用了逢人配
    if (cards.length > 1 && cards.includes(game.wild)) cue('wild', { seat: by, wait: .32 });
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
    const tidy = !live ? make('理牌') : picked.length > 1 && !whole && game.kinds(picked).length ? make('成组', false, () => { cue('tidy'); game.lock(); })
      : make(locks.length ? '恢复' : '理牌', !!locks.length, () => { const on = !locks.length; cue('tidy'); remember.set('tidy', on); game.tidy(on); });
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
const bluff = {
  title: '唬牌',
  rules: ['轮流扣牌报点数，一圈里大家都得报同一个点数。', '可以说真话，也可以掺假；手里没有也能硬说有。', '不信就掀开：有假，出牌的人收走整堆；全真，掀的人收走整堆。', '最后一手也经得起掀，才算出完。先出完的人赢。', '三家脾气不一样，扣牌时会露出小表情：有人一说假话就冒汗，有人专门演给你看。多掀几次就摸得出来。', '名牌上写着他被抓过几回；你被抓得多，他们也更爱掀你。'],
  create() {
    const g = new Bluff({});
    g.again();
    return g;
  },
  shape(aspect) { return isTall() ? [7.8, Math.max(7, Math.min(9.6, 8.2 * aspect))] : [Math.max(10.4, Math.min(15, 7.6 / aspect / 1.05)), 7.6]; },
  hear(s, was) {
    if (s.phase === 'open' && was.phase !== 'open') {
      // 一张一张翻完，才盖章说真假
      const flips = s.laid.length * 420, node = el('table').getBoundingClientRect();
      sound('tense');
      this.told = false;
      s.laid.forEach((_, i) => setTimeout(() => sound('flip'), 260 + i * 420));
      setTimeout(() => {
        if (game.state.phase !== 'open') return;
        this.told = true;
        const ours = s.loser !== 0;
        flash(s.fake ? '假的！' : '真的！', ours, node.top + node.height * .56);
        sound(s.loser === 0 ? 'bad' : s.fake ? 'hit' : 'home');
        if (s.loser === 0) navigator.vibrate?.([60, 40, 90]);
        game.changed();
      }, flips + 520);
    } else if (s.laid !== was.laid && s.laid.length) sound('card');
    else if (s.phase === 'play' && was.phase !== 'play') sound(s.hands[0].length > was.hands[0].length + 1 ? 'deal' : 'turn');
    else if (was.phase === 'open' && s.phase !== 'open') sound('fly');
  },
  render(s) {
    const [w, d] = table.shape, [, labelH] = labelSize(), list = [];
    const hash = text => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) / 997;
    const claimed = s.laid.length, open = s.phase === 'open', told = open && this.told;
    // 真的有几张就堆几张；刚扣下的单独摆在牌堆前面。
    s.pile.forEach((code, i) => {
      const fresh = i >= s.pile.length - claimed, n = i - (s.pile.length - claimed);
      list.push(fresh ? {
        id: code, face: faces.poker(code), down: !open, x: (n - (claimed - 1) / 2) * 1.32, z: d / 2 - 1.15, scale: 1.3,
        y: .02, from: seatAt(s.by), wait: open ? .5 + n * 1.1 : n * .15, glow: told && game.rk(code) !== s.rank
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
    fan(2, 0, -d / 2 + labelH + .68, w - 2.4);
    fan(3, -w / 2 + 1.35, -.2, 1.5);
    fan(1, w / 2 - 1.35, -.2, 1.5);
    table.place(list, s.loser >= 0 ? seatAt(s.loser) : [0, 0]);

    const view = game.renderVals();
    const speaking = s.phase === 'play' ? 0 : s.by >= 0 && !s.note ? s.by : s.turn;
    const who = (k, x, z) => label(k, x, z, {
      name: game.NAME[k], count: s.hands[k].length + ' 张', note: game.caught[k] ? '被抓 ' + game.caught[k] + ' 回' : '', active: speaking === k && s.phase !== 'over',
      look: told ? (k === s.loser ? 'sad' : k === (s.fake ? s.lifter : s.by) ? 'glad' : 'calm') : s.phase === 'over' ? (s.over === k ? 'glad' : 'sad') : speaking === k ? 'think' : 'calm',
      mood: told ? (k === s.loser ? '😭' : k === s.lifter && s.fake || k === s.by && !s.fake ? '😎' : '') : !open && s.by === k ? s.tell : '',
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
      ask: game.NAME[s.by] + '说这是' + game.CN[claimed] + '张 ' + s.rank + '，你信吗？' + (mine ? '你手里有 ' + mine + ' 张' : '你手里没有'),
      open: told ? (s.fake ? '有假' : '全是真的') + '！' + s.pile.length + ' 张全归' + game.NAME[s.loser] : view.said + '……',
      play: s.by < 0 ? (s.sel.length ? '报哪个点数？' : '你起头：选一到四张扣下') : '跟着报 ' + s.rank + '，选几张扣下，真假随你',
      wait: s.note || (s.by === 0 ? '你说是' + game.CN[claimed] + '张 ' + s.rank + '，看有没有人掀' : s.by < 0 ? '等' + game.NAME[s.turn] + '起头' : '等' + game.NAME[s.turn])
    }[s.phase] || '';
    el('say').classList.toggle('call', ['ask', 'play', 'open'].includes(s.phase));
    buttons(s.phase === 'over' || open && !told ? [] : view.acts.map(a => a.bg === '#3d1a59' ? { text: a.t } : { text: a.t, go: a.go, look: a.bg === '#512a6d' ? 'second' : 'main' }));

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
    hand.style.setProperty('--step', Math.min(width + 5, (Math.min(innerWidth - sideArea(), 900) - 20 - width) / Math.max(1, per - 1)) + 'px');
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
      good: s.over === 0, shout: s.over ? game.NAME[s.over] + '出完了' : '出完了！', title: s.over ? game.NAME[s.over] + '赢了' : '你赢了', text: s.over ? '下局多掀几次试试' : '牌全出完，没被掀翻',
      tally: [0, 1, 2, 3].sort((a, b) => s.hands[a].length - s.hands[b].length).map(k => [k, game.NAME[k], '剩 ' + s.hands[k].length + ' 张'])
    }, () => game.again());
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
    // 先让牌亮起来，再出声：抬起清脆，放下低一点
    setTimeout(() => cue(next.length > sel.length ? 'pick' : 'drop', { rate: 1 + Math.min(10, next.length) * .025 }));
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
    if (!el('over').hidden || event.target.closest?.('header, #acts button, #extra button, dialog')) return;
    // 牌还在滑动归位时，认画面上手指底下的那张
    const rows = read(), { clientX: x, clientY: y } = event, seen = event.target.closest?.('#hand .poker'), spot = seen && spotOf(rows, +seen.dataset.i) || find(rows, x, y);
    if (!spot) {
      // 点上面空桌子，选中的牌全放下
      if (game.state.sel.length && !game.state.tribute && rows.length && y < el('acts').getBoundingClientRect().top - 24) {
        cue('drop');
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
      if (kind === 'guandan') cue('chair');
      else sound('tap');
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
  const free = game.auto && game.vacant >= 0 && !game.state.over;
  // 刚空出来的位子被人坐了，或者排队排到了，说一声
  if (bench.free && !free && game.auto && !game.state.over) notice(game.NAME[bench.free - 1] + '坐下了。想再打，要等有空位');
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
  if (kind === 'guandan') {
    loadKit();
    [0, 1, 2, 3, 4].forEach(loadVoice);
  }
  await faces.ready();
  table = new Table(el('stage'), el('table'), kind);
  // 麻将、掼蛋先选怎么玩：匹配、和朋友一桌，或者自己练
  if (kind !== 'bluff') session = await together(kind, screen.title);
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
  if (kind === 'guandan') {
    swipe();
    // 按钮的声音：提示、翻规则、别的按钮；选得不对时按“出牌”，闷闷两下
    addEventListener('click', ({ target }) => {
      const node = target.closest?.('button');
      if (!node || node.disabled) return;
      if (node.closest('#acts')) return node.textContent === '提示' && cue('hint');
      if (node.id === 'help') return cue('page');
      if (node.closest('#over, dialog') || node.textContent === '记牌') sound('tap');
    }, true);
    addEventListener('pointerdown', ({ target }) => {
      const node = target.closest?.('#acts button');
      if (node?.disabled && game.state.turn === game.me && game.state.sel.length) cue('nope');
    }, true);
  }
  render();
  if (session) {
    session.onerror = notice;
    // 联机时离桌要问一声，走了由人机接手
    el('home').onclick = event => {
      event.preventDefault();
      el('leave').showModal();
    };
    el('leave').querySelector('.go').onclick = () => session.leave();
    if (kind === 'mahjong') setInterval(() => {
      const left = watching() ? null : session.secondsFor(game.me), text = left == null ? '' : ' · ' + left;
      if (el('say').dataset.left !== text) {
        el('say').dataset.left = text;
        if (left && left < 6) sound('tick');
      }
    }, 250);
  }
  window.__play = { game, table, session };
}
