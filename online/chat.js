// 牌桌上的互动界面：点自己说话、发大表情，点别人送东西。话和规矩在 banter.js。
import { talks, gifts, faces, pause, answer, wording, kindly } from './banter.js';
import { portrait } from './portraits.js';
import * as effects from './effects.js';

const tag = (name, className = '', text = '') => {
  const node = document.createElement(name);
  node.className = className;
  node.textContent = text;
  return node;
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// 六样小东西，都按 64×64 画，和头像一样的圆润粗边
const art = {
  flower: `<g stroke-linecap="round" stroke-linejoin="round"><path d="M32 60Q30 46 32 34M32 56Q22 52 20 44M32 52Q42 48 45 41" fill="none" stroke="#2f8f4e" stroke-width="4"/><path d="M20 45Q12 43 11 36Q20 35 23 43ZM45 42Q54 40 55 33Q46 32 42 40Z" fill="#4cc06c" stroke="#23713c" stroke-width="2"/><path d="M32 38C17 38 13 25 18 15C22 17 24 14 32 6C40 14 42 17 46 15C51 25 47 38 32 38Z" fill="#ff5d7e" stroke="#b3214a" stroke-width="2.6"/><path d="M32 37C24 33 22 24 25 17Q29 21 32 19Q35 21 39 17C42 24 40 33 32 37Z" fill="#ff8ba3" stroke="#b3214a" stroke-width="2"/><path d="M28 24Q32 29 36 24" fill="none" stroke="#b3214a" stroke-width="2"/></g>`,
  like: `<g stroke="#a85c00" stroke-width="2.8" stroke-linejoin="round"><rect x="7" y="29" width="13" height="27" rx="4" fill="#5b9dff" stroke="#2356a8"/><path d="M22 31Q30 26 31 11Q32 5 37 6Q44 8 42 18L40 26H52Q58 27 57 33Q59 37 55 40Q57 45 52 47Q53 52 48 53Q47 57 42 57H30Q25 56 22 53Z" fill="#ffce3d"/><path d="M44 40H55M43 47H52" fill="none" stroke-width="2.2"/></g><path d="M27 33Q34 27 35 14" fill="none" stroke="#fff3b8" stroke-width="3" stroke-linecap="round"/>`,
  tea: `<g stroke="#1f5e63" stroke-width="2.6" stroke-linejoin="round"><ellipse cx="32" cy="55" rx="22" ry="5" fill="#e7f6f2"/><path d="M13 30H51Q50 48 40 52H24Q14 48 13 30Z" fill="#f7fffc"/><path d="M50 34Q60 33 58 41Q56 47 47 46" fill="none"/><ellipse cx="32" cy="30" rx="19" ry="5.500" fill="#c98a2f"/></g><path d="M20 38Q26 44 34 38T46 38" fill="none" stroke="#3fb6a8" stroke-width="3" stroke-linecap="round"/><path d="M25 22q-4-5 0-9t0-8M35 21q-4-5 0-9t0-8" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>`,
  egg: `<path d="M32 6C44 6 54 26 54 39C54 52 44 59 32 59C20 59 10 52 10 39C10 26 20 6 32 6Z" fill="#ffeed6" stroke="#b98a55" stroke-width="2.8"/><path d="M20 26Q24 15 31 13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><g fill="#e8c79a"><circle cx="40" cy="28" r="2"/><circle cx="45" cy="40" r="2.400"/><circle cx="33" cy="47" r="1.800"/></g>`,
  slipper: `<g stroke-linejoin="round" transform="rotate(-24 32 32)"><path d="M6 33Q6 22 20 23Q30 25 42 22Q59 19 59 32Q59 44 43 43Q31 41 20 43Q6 44 6 33Z" fill="#ffd9a0" stroke="#8a4b1c" stroke-width="2.8"/><path d="M29 22Q46 8 57 27Q60 36 54 41Q50 26 29 43Q24 32 29 22Z" fill="#3e8df0" stroke="#1c4f9c" stroke-width="2.8"/><path d="M36 21Q46 15 52 25" fill="none" stroke="#a9d0ff" stroke-width="3" stroke-linecap="round"/></g>`,
  cracker: `<path d="M34 4Q29 9 32 13" fill="none" stroke="#7a5a2c" stroke-width="3" stroke-linecap="round"/><g stroke="#8f1420" stroke-width="2.2">${[[12, 12, -12], [33, 11, 12], [10, 27, -14], [35, 26, 14], [13, 42, -10], [33, 41, 10]].map(([x, y, a]) => `<g transform="rotate(${a} ${x + 9} ${y + 7})"><rect x="${x}" y="${y}" width="19" height="13" rx="4" fill="#f0392f"/><path d="M${x + 4.5} ${y + .8}v11.400M${x + 14.5} ${y + .8}v11.400" stroke="#ffd34d" stroke-width="3"/></g>`).join('')}</g><path d="M34 3l2.500 3 3.500-.500-2 3 2 3-3.500-.700-2.500 3-1-3.600-3.500-1 3-2z" fill="#ffd34d"/>`
};
const icon = what => `<svg viewBox="0 0 64 64" aria-hidden="true">${art[what]}</svg>`;
const splat = '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 8C50 4 52 15 60 16C72 17 74 28 69 36C78 43 72 54 63 54C62 60 60 72 55 72C50 72 52 60 47 59C44 66 38 66 36 60C32 62 33 70 28 70C23 70 25 59 21 55C10 57 4 47 11 39C3 31 9 20 20 21C24 12 32 6 40 8Z" fill="#fffdf4" stroke="#e3d3ae" stroke-width="2"/><circle cx="40" cy="35" r="13.500" fill="#ffc02e"/><path d="M32 30Q35 25 41 25" fill="none" stroke="#fff2b8" stroke-width="4" stroke-linecap="round"/><path d="M58 47l8 3-5 4zM17 28l-7-3 7-4z" fill="#ffeed6" stroke="#b98a55" stroke-width="1.500"/></svg>';

// skip 是这款玩法用不上的话（麻将没有搭档），side(k) 指定话往哪边冒。host：seat(k) 头像节点，person(k) 坐着谁，name(k)，look(k, 表情, 毫秒)，voice(k, 话)，cue，sitting() 自己坐着没有，empty(k)，tell(字)，send(消息) 联机时发给服务器
export function makeChat(host) {
  const store = { get: () => localStorage.getItem('gamecollections.quiet') === '1', set: on => localStorage.setItem('gamecollections.quiet', on ? '1' : '0') };
  const blocked = new Set(), last = { say: 0, gift: 0 };
  const skip = host.skip || [];
  let quiet = store.get(), hot = ['hello', 'mate'].filter(what => !skip.includes(what)), heated = 0, panel, chatted = 0;

  // ---- 弹出的菜单 ----
  function close() {
    panel?.remove();
    panel = null;
  }
  const choice = (className, html, text, go) => {
    const node = tag('button', className);
    node.type = 'button';
    node.innerHTML = html;
    node.append(tag('span', '', text));
    node.onclick = go;
    return node;
  };
  function open(k) {
    const again = panel?.dataset.k === String(k);
    close();
    if (again || !host.sitting() || host.empty(k)) return;
    host.cue('tap');
    panel = tag('section', k ? 'gifts' : 'talks');
    panel.id = 'chat';
    panel.dataset.k = k;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', k ? '送给' + host.name(k) : '说点什么');
    if (k) {
      const row = tag('div', 'things'), foot = tag('button', 'mute', blocked.has(host.person(k)) ? '已屏蔽，点一下恢复' : '屏蔽' + host.name(k));
      row.append(...Object.entries(gifts).map(([what, name]) => choice('', icon(what), name, () => { close(); send({ type: 'gift', what, to: k }); })));
      foot.type = 'button';
      foot.onclick = () => {
        const who = host.person(k), on = !blocked.delete(who);
        if (on) blocked.add(who);
        host.tell(on ? '不看' + host.name(k) + '的互动了' : '能看到' + host.name(k) + '的互动了');
        close();
      };
      panel.append(tag('h2', '', '给' + host.name(k)), row, foot);
    } else {
      const row = tag('div', 'looks'), list = tag('div', 'words'), foot = tag('button', 'mute', quiet ? '别人的互动已关，点一下打开' : '不看别人的互动');
      row.append(...Object.entries(faces).map(([what, name]) => choice('', portrait(host.person(0), what), name, () => { close(); send({ type: 'face', what }); })));
      const first = performance.now() - heated < 25000 ? hot : [], order = [...first, ...Object.keys(talks).filter(what => !first.includes(what) && !skip.includes(what))];
      list.append(...order.map((what, i) => choice(i < first.length ? 'hot' : '', '', wording(what, host.person(0)), () => { close(); send({ type: 'say', what }); })));
      foot.type = 'button';
      foot.onclick = () => {
        store.set(quiet = !quiet);
        host.tell(quiet ? '别人的互动关掉了' : '能看到别人的互动了');
        close();
      };
      panel.append(row, list, foot);
    }
    document.body.append(panel);
    if (!k) return;
    // 贴着那个人的头像弹出来，不出屏幕
    const at = host.seat(k).getBoundingClientRect(), { offsetWidth: w, offsetHeight: h } = panel, clamp = (n, top) => Math.max(8, Math.min(top - 8, n));
    panel.style.left = clamp(at.x + at.width / 2 - w / 2, innerWidth - w) + 'px';
    panel.style.top = clamp(at.bottom + 8, innerHeight - h) + 'px';
  }
  addEventListener('pointerdown', event => {
    if (panel && !event.target.closest?.('#chat, .seat')) close();
  }, true);
  addEventListener('keydown', event => { if (event.key === 'Escape') close(); });

  // ---- 发出去 ----
  function send(message) {
    const group = message.type === 'gift' ? 'gift' : 'say', now = performance.now();
    if (now - last[group] < pause[message.type]) return host.tell('歇一下再' + (group === 'gift' ? '送' : '说'));
    last[group] = now;
    if (host.send) return host.send(message);
    show({ from: 0, ...message });
    if (message.type === 'gift') answer(host.person(message.to), message.what).forEach(({ wait, ...back }) =>
      setTimeout(() => host.sitting() && !host.empty(message.to) && show({ from: message.to, ...back, ...(back.type === 'gift' ? { to: 0 } : {}) }), wait + 550));
  }

  // ---- 显示出来 ----
  function show({ from, type, what, to }) {
    if (from && (quiet || blocked.has(host.person(from))) || document.hidden) return;
    if (type === 'say') {
      bubble(from, wording(what, host.person(from)));
      host.look(from, moodOf(what), 2400);
      host.voice(from, '聊' + what);
    } else if (type === 'face') emote(from, what);
    else {
      if (to === 0) heat(...(kindly.includes(what) ? ['thanks', 'laugh'] : ['taunt', 'wow', 'peace']));
      fly(from, to, what);
    }
  }
  const moodOf = what => talks[what]?.mood || { flower: 'glad', tea: 'glad', egg: 'sad' }[what] || 'shock';
  function bubble(k, text) {
    const at = host.seat(k).firstChild.getBoundingClientRect(), node = tag('p', 'bubble b' + k, text);
    document.querySelector('.bubble.b' + k)?.remove();
    document.body.append(node);
    const { offsetWidth: w, offsetHeight: h } = node, tall = innerHeight > innerWidth, middle = at.x + at.width / 2;
    // 左右两家和横屏的自己，话冒在头像上方；对家冒在左边；竖屏的自己冒在右边，不压手牌
    const side = host.side?.(k) || (k === 2 ? 'left' : k === 0 && tall ? 'right' : 'up');
    const x = side === 'left' ? at.x - w - 12 : side === 'right' ? at.right + 12 : Math.max(8, Math.min(innerWidth - w - 8, middle - (k === 1 ? w - 24 : 24)));
    node.classList.add(side);
    node.style.left = x + 'px';
    node.style.top = Math.max(6, side === 'up' ? at.y - h - 11 : at.y + at.height / 2 - h / 2) + 'px';
    node.style.setProperty('--tip', middle - x + 'px');
    setTimeout(() => node.remove(), 2500);
  }
  function emote(k, what) {
    const pic = host.seat(k).firstChild;
    host.look(k, what, 2300);
    host.cue('tap', { seat: k });
    pic.classList.remove('emote');
    pic.offsetWidth;
    pic.classList.add('emote');
    setTimeout(() => pic.classList.remove('emote'), 2300);
  }
  const center = k => {
    const { x, y, width, height } = host.seat(k).firstChild.getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2, size: width };
  };
  function fly(from, to, what) {
    const a = center(from), b = center(to), node = tag('i', 'thing');
    node.innerHTML = icon(what);
    document.body.append(node);
    const far = Math.hypot(b.x - a.x, b.y - a.y), high = Math.min(130, far * .3 + 30), time = calm.matches ? 1 : 460 + far * .25, spin = what === 'egg' || what === 'slipper' ? 540 : 20;
    const steps = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      return { transform: `translate(${a.x + (b.x - a.x) * t}px,${a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * high}px) scale(${.6 + Math.sin(t * Math.PI) * .7 + t * .2}) rotate(${spin * t}deg)` };
    });
    node.animate(steps, { duration: time, easing: 'linear', fill: 'forwards' }).finished.then(() => land(node, to, what), () => node.remove());
  }
  function land(node, k, what) {
    const { x, y, size } = center(k), pic = host.seat(k).firstChild, here = `translate(${x}px,${y}px)`;
    const jolt = () => pic.animate([0, -8, 7, -5, 3, 0].map(d => ({ transform: `translate(${d}px,${Math.abs(d) * .5}px) rotate(${d}deg)` })), { duration: 420 });
    const fade = (frames, duration) => node.animate(frames, { duration, fill: 'forwards', easing: 'ease-out' }).finished.then(() => node.remove(), () => node.remove());
    host.cue(kindly.includes(what) ? 'petal' : what === 'cracker' ? 'crackers' : 'bonk', { seat: k });
    host.look(k, { egg: 'sad', slipper: 'shock', cracker: 'shock' }[what] || 'glad', 2300);
    if (what === 'egg') {
      node.className = 'thing splat';
      node.innerHTML = splat;
      node.style.setProperty('--size', size * 1.25 + 'px');
      fade([{ transform: here + ' scale(.3)' }, { transform: here + ' scale(1.12)', offset: .06 }, { transform: here + ' scale(1)', offset: .12 }, { transform: here + ' scale(1)', opacity: 1, offset: .5 }, { transform: `translate(${x}px,${y + size * .5}px) scale(.94,1.12)`, opacity: 0 }], 1900);
      jolt();
      effects.burst(x, y, ['#ffc02e', '#fffdf4', '#ffe39a'], 12);
    } else if (what === 'slipper') {
      const away = k === 1 ? -1 : 1;
      fade([{ transform: here + ' scale(1.05)' }, { transform: `translate(${x + 46 * away}px,${y - 62}px) scale(.9) rotate(${200 * away}deg)`, offset: .4 }, { transform: `translate(${x + 84 * away}px,${y + 26}px) scale(.8) rotate(${380 * away}deg)`, opacity: 1, offset: .8 }, { transform: `translate(${x + 88 * away}px,${y + 30}px) scale(.8) rotate(${380 * away}deg)`, opacity: 0 }], 900);
      jolt();
      effects.burst(x, y - size * .3, ['#ffe27a', '#ffffff'], 14);
    } else if (what === 'cracker') {
      let n = 0;
      fade([{ transform: here + ' scale(1.1)' }, { transform: here + ' scale(1.1) rotate(9deg)', offset: .3 }, { transform: here + ' scale(1) rotate(-9deg)', offset: .6 }, { transform: here + ' scale(.4)', opacity: 0 }], 900);
      const pop = () => {
        effects.burst(x + (Math.random() - .5) * size, y + (Math.random() - .5) * size, ['#ffd34d', '#ff5a3c', '#fff3c4'], 9);
        if (++n < 8) setTimeout(pop, 70 + Math.random() * 60);
      };
      pop();
      jolt();
    } else {
      fade([{ transform: here + ' scale(.8)' }, { transform: `translate(${x}px,${y - 8}px) scale(1.6)`, offset: .2 }, { transform: `translate(${x}px,${y - 12}px) scale(1.4)`, opacity: 1, offset: .7 }, { transform: `translate(${x}px,${y - 34}px) scale(1.2)`, opacity: 0 }], 1500);
      if (what === 'tea') effects.steam(x, y - size * .3);
      else effects.petals(x, y, what === 'like' ? ['#ffd23f', '#fff0a8', '#ffb02e'] : ['#ff8ba3', '#ff5d7e', '#ffd0da']);
    }
  }

  // ---- 眼下说什么合适：排到菜单最前面 ----
  function heat(...list) {
    hot = list.filter(what => !skip.includes(what));
    heated = performance.now();
  }
  // 人机自己开口。大家轮流，隔一阵才说一句，不抢戏
  function volunteer(k, message, wait = 900, chance = 1, every = 16000) {
    const now = performance.now();
    if (host.send || !host.sitting() || now - chatted < every || Math.random() > chance || !k || host.empty(k)) return;
    chatted = now;
    setTimeout(() => host.sitting() && show({ from: k, ...message }), wait);
  }
  return { open, close, show, heat, volunteer };
}
