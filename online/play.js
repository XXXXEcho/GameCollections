// 麻将、掼蛋、唬牌的牌桌页面。规则在 design/src/，这里只管把局面摆上桌、接收操作。
import { pictures } from './toy.js';
import { Table } from './table3d.js';
import * as faces from './faces.js';
import { sound, soundButton } from './sound.js';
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
  return [124 / (x1 - x0), 50 / (y1 - y0), 1 / (x1 - x0), 1 / (y1 - y0)];
}
const labels = [];
function label(k, x, z, { name, note, count, active, speech, warn, badge, points, side, mood }) {
  let node = labels[k];
  if (!node) {
    node = labels[k] = tag('div', 'seat');
    const face = tag('img');
    face.src = pictures().faces[animals[k]];
    face.alt = '';
    node.append(face, tag('b'), tag('span'), tag('em'));
    if (k === 1) node.classList.add('east');
    if (side) node.classList.add('side', side);
    el('labels').append(node);
  }
  node.children[1].replaceChildren(name, ...(badge ? [tag('i', '', badge)] : []), ...(points ? [tag('small', '', points)] : []));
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
  el('acts').replaceChildren(...list.map(({ text, go, look = '' }) => {
    const node = tag('button', look, text);
    node.type = 'button';
    node.disabled = !go;
    if (go) node.onclick = go;
    return node;
  }));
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
function finish(over, again) {
  const panel = el('over');
  clearTimeout(finish.timer);
  if (!over) {
    panel.hidden = true;
    finish.shown = false;
    return;
  }
  // 先在桌上看清最后一手，再出结算。
  if (!finish.shown) {
    finish.shown = true;
    finish.due = performance.now() + 1300;
    flash(over.shout, over.good);
    sound(over.good ? 'win' : over.shout ? 'lose' : 'bell');
  }
  finish.timer = setTimeout(() => { panel.hidden = false; }, Math.max(0, finish.due - performance.now()));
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
      const row = tag('li'), face = tag('img');
      face.src = pictures().faces[animals[k]];
      face.alt = '';
      row.append(face, tag('b', '', name), tag('span', value[0] === '+' ? 'win' : '', value));
      if (total) row.append(tag('small', '', total));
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
  rules: ['先凑齐 5 组（三张连着、三张一样或一杠）加一对的人胡。', '每局翻一张金，金能当任何牌，但不能拿来吃碰杠。',
    '上家打的可以吃，谁打的都可以碰、杠。暗杠算 2 分，别的杠 1 分，杠完从牌尾补一张。', '东南西北中发白、春夏秋冬梅兰竹菊都是花，摸到就亮出来换一张，每张 1 分，凑齐一套四张算 6 分。',
    '开金后，加上翻出的那张金就成牌，可以抢金。', '手里拿齐三张金，不成牌也能胡，叫三金倒。', '别人碰过又补杠，正好是你要的那张，可以抢杠胡。',
    '手里只差配一张金、摸什么都能胡时，只能自摸；打出过金也只能自摸。',
    '算分：底 5 加花、杠、金和连庄。谁胡了，另外三家都付一份，自摸翻倍。', '奖分只取最高一项，也翻倍：一张花 15，无花无杠、天胡、抢金 30，三金倒 40，金雀（两张金做将）60，金龙（三张金一组）120。',
    '庄家胡了或流局就接着坐庄，否则轮到下家。', '点一下手牌抬起，再点一下或往上划就打出。带“听”字的牌，打掉它就差一张胡。'],
  create() {
    const g = new Mahjong({});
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
    const dealer = s.over ? s.over.dealer : game.dealer, streak = s.over ? s.over.streak : game.streak;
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
      name: game.NAME[k], badge: badge(k), points: signed(game.points[k]), count: k ? s.hands[k].length + ' 张' : '', note: '花 ' + s.flowers[k].length,
      active: s.turn === k && s.phase !== 'over', speech: k ? s.calls[k] : '', side
    });
    who(2, -w / 2 + plate / 2 + .1, -d / 2 + edge / 2 - .02);
    who(0, -w / 2 + plate / 2 + .1, d / 2 - edge / 2 - .02);
    who(3, -w / 2 + side / 2 + .02, -d / 2 + edge + tallPlate / 2, 'left');
    who(1, w / 2 - side / 2 - .02, -d / 2 + edge + tallPlate / 2, 'right');
    el('status').hidden = true;

    const { ask, acts } = game.prompt(), claiming = s.phase === 'claim';
    el('say').textContent = ask === '再点一次也能打出' ? '打出' + game.face(mine[s.sel]).name + '？' : ask;
    el('say').classList.toggle('call', ['claim', 'offer', 'discard'].includes(s.phase));
    buttons(s.phase === 'over' ? [] : acts.map((a, i, all) => ({ text: a.t, go: a.go, look: a.kind === 'dim' ? '' : i === all.length - 1 ? 'main' : 'second' })));

    const extra = el('extra');
    extra.replaceChildren();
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
    const order = mine.map((code, i) => ({ code, i })), fresh = s.drawn && !s.fresh ? order.at(-1) : null;
    const rows = isTall() && order.length > 9 ? 2 : 1, per = Math.ceil(order.length / rows);
    const claims = claiming ? s.can : null;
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
      good: o.who === 0, shout: o.who == null ? '' : o.who ? game.NAME[o.who] + '胡了' : '胡！', title: o.big, text: o.text, cards: o.who == null ? null : [...s.sets[o.who].flatMap(set => set.tiles), ...o.hand].map(tile),
      sum: o.who == null ? null : [['底', 5], ['花 ' + o.flowers + ' 张', o.flower], ['杠', o.kong], ['金', o.gold], ...(o.streak ? [[o.who === o.dealer ? '连庄' : '庄家多付', o.streak]] : [])]
        .filter(([, value]) => value).map(([name, value], i) => [name, (i ? '+' : '') + value]).concat(o.times > 1 ? [['翻倍', '×2', 'more']] : [], o.bonus ? [[o.title, '+' + o.bonus, 'more']] : []),
      tally: [0, 1, 2, 3].map(k => [k, game.NAME[k], signed(o.pays[k]) || '0', '累计 ' + (signed(game.points[k]) || '0')])
    }, () => game.deal());
  }
};

// ============ 掼蛋 ============
const guandan = {
  title: '掼蛋',
  rules: ['你和对家一伙，先出完牌的是头游。', '出牌要和上一手同类型、更大；炸弹能压任何普通牌。', '四张以上同点是炸弹，张数多的大。',
    '红桃级牌是逢人配，能当除王以外的任何牌。', '头游的一方升级：对家二游升 3 级，三游升 2 级，末游升 1 级。打 A 时拿头游、搭档又不是末游，就赢整场。',
    '第二副起，上副末游把最大的牌进贡给头游（红桃级牌不用给），头游还一张 10 以下的。两人都没跑掉就各进贡一张。', '进贡的一方手里有两张大王就抗贡，不用给。', '点牌或按住滑过去选牌，不会出就点“提示”。'],
  create() {
    const g = new Guandan({});
    g.match();
    this.laid = {};
    return g;
  },
  shape(aspect) { return isTall() ? [8.2, Math.max(8.6, Math.min(10.4, 8.8 * aspect))] : [Math.max(10.6, Math.min(15, 8.2 / aspect / 1.05)), 8.2]; },
  hear(s, was) {
    if (s.turn === -1 && was.turn !== -1) sound('deal');
    else if (s.tribute && s.tribute.step !== was.tribute?.step) sound({ gave: 'fly', returned: 'fly', refuse: 'home' }[s.tribute.step] || 'turn');
    else if (s.trick && s.trick.cards !== was.trick?.cards) {
      sound(s.trick.tier ? 'hit' : 'card');
      if (s.trick.tier && !s.over) flash(s.trick.kind + '！', s.trick.by % 2 === 0);
    } else if (s.turn === 0 && was.turn !== 0 && !s.over) sound('turn');
  },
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
    // 进贡、还贡的牌从一家飞到另一家面前，再收进手里
    const gifts = s.tribute?.gifts || [], returned = s.tribute?.step === 'returned';
    if (['gave', 'returned'].includes(s.tribute?.step)) gifts.forEach(gift => {
      const from = returned ? gift.to : gift.from, to = returned ? gift.from : gift.to, code = returned ? gift.back : gift.card;
      list.push({ id: 'gift' + from + to + returned, face: faces.poker(code, game.wild), x: spots[to][0], z: spots[to][1], scale: 1.4, from: seatAt(from), home: seatAt(to) });
    });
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
    const view = game.view(0, false), choices = game.choices();
    el('say').textContent = view.said.replace(/出(?=\d)/, '出 ');
    el('say').classList.toggle('call', (s.turn === 0 && !s.over) || !!choices);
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
    const columns = [...groups.values()], fresh = s.hands[0].lastIndexOf(s.fresh);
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
          const node = tag('button', 'poker' + (s.sel.includes(i) ? ' up' : '') + (choices && !choices.includes(code) ? ' off' : '') + (i === fresh ? ' new' : ''));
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
      good: s.over.us, shout: s.over.us ? '赢了！' : '输了', title: s.over.big, text: s.over.text, next: s.over.won ? '再打一场' : '下一副',
      tally: [...s.out, ...[0, 1, 2, 3].filter(k => !s.out.includes(k))].map((k, i) => [k, game.NAME[k], ['头游', '二游', '三游', '末游'][i]])
    }, () => game.again());
  }
};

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
      good: s.over === 0, shout: s.over ? game.NAME[s.over] + '出完了' : '出完了！', title: s.over ? game.NAME[s.over] + '赢了' : '你赢了', text: s.over ? '下局多掀几次试试' : '牌全出完，没被掀翻',
      tally: [0, 1, 2, 3].sort((a, b) => s.hands[a].length - s.hands[b].length).map(k => [k, game.NAME[k], '剩 ' + s.hands[k].length + ' 张'])
    }, () => game.again());
  }
};

// 掼蛋按住滑动连选：滑过的牌都跟第一张一样选上或放下。
function swipe() {
  let mode, seen;
  const hit = event => {
    const node = document.elementFromPoint(event.clientX, event.clientY)?.closest('#hand .poker');
    if (!node) return;
    const i = +node.dataset.i, { sel } = game.state, choices = game.choices();
    if (choices) {
      if (choices.includes(game.state.hands[0][i]) && !sel.includes(i)) game.setState({ sel: [i] });
      return;
    }
    if (game.state.turn !== 0 || game.state.over) return;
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
  el('help').before(soundButton());
  await faces.ready();
  table = new Table(el('stage'), el('table'), kind);
  game = screen.create();
  let queued = false, wasMine = false, heard = game.state;
  const render = () => {
    queued = false;
    if (heard !== game.state) screen.hear(game.state, heard);
    heard = game.state;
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
