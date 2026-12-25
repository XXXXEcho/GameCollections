// 大富翁的两场全员小戏：龙舟过江、数灯笼。东西先用 3D 拍成小图，再摆到 2D 画布上动。
import { T, box, ball, tube, slab, put, paint, shoot } from './toy.js';
import { Figure } from './folk.js';

function dragonBoat(color, soft, who) {
  const g = new T.Group(), hull = paint(color), trim = paint(soft), gold = paint('#ffc42e', { metalness: .3, roughness: .35 }), dark = paint('#2b2f38'), white = paint('#ffffff');
  const side = [[-2.3, .95], [-2, .3], [-1.3, 0], [1.4, 0], [2, .28], [2.3, .8], [1.7, .55], [-1.7, .55]];
  put(g, slab(side, .74, hull), 0, 0, -.37);
  put(g, box(3.5, .1, .8, trim, .04), 0, .5, 0);
  for (let i = 0; i < 9; i++) put(g, ball(.09, gold, 1, 1, .4, 10), -1.6 + i * .4, .26, .38);
  // 尾巴、脖子和龙头
  const curl = new T.CatmullRomCurve3([[-2.1, .7], [-2.6, 1.15], [-2.5, 1.65], [-2.15, 1.6]].map(([x, y]) => new T.Vector3(x, y, 0)));
  g.add(new T.Mesh(new T.TubeGeometry(curl, 18, .14, 10), hull));
  const neck = new T.CatmullRomCurve3([[2, .5], [2.35, .95], [2.4, 1.4]].map(([x, y]) => new T.Vector3(x, y, 0)));
  g.add(new T.Mesh(new T.TubeGeometry(neck, 12, .24, 12), hull));
  put(g, ball(.42, hull, 1.1, .95, .9), 2.5, 1.62, 0);
  put(g, ball(.3, trim, 1.35, .7, .95), 2.92, 1.5, 0);
  for (const s of [1, -1]) {
    put(g, ball(.13, white), 2.62, 1.84, s * .28);
    put(g, ball(.07, dark), 2.7, 1.86, s * .36);
    put(g, new T.Mesh(new T.ConeGeometry(.09, .55, 8), gold), 2.3, 2.1, s * .2).rotation.z = .5;
    put(g, ball(.05, dark), 3.26, 1.6, s * .12);
  }
  // 本人坐在船中间划，两手握桨
  const figure = new Figure(who, color), wood = paint('#a8683c'), oar = new T.Group(), hands = [new T.Object3D(), new T.Object3D()];
  put(oar, tube(.05, .05, 2.5, wood, 9));
  put(oar, box(.34, .72, .08, paint('#c98a4a'), .04), 0, -1.45, 0);
  put(oar, hands[0], 0, .95, 0);
  put(oar, hands[1], 0, .35, 0);
  put(g, oar, .42, 1, .62).rotation.set(.3, 0, .5);
  figure.legs.forEach(leg => { leg.hip.visible = false; });
  figure.skirt.visible = false;
  const seat = put(g, new T.Group(), -.35, .42 - figure.seat * figure.size * 1.18, 0);
  seat.scale.setScalar(1.18);
  seat.rotation.y = .95;
  seat.add(figure.node);
  g.updateMatrixWorld(true);
  for (let i = 0; i < 40; i++) figure.update({ t: 1.1, ride: 'car', grips: hands, mood: '' });
  figure.prop.visible = false;
  return g;
}
function skyLantern(color) {
  const g = new T.Group(), gold = paint('#ffc42e', { emissive: '#ffb020', emissiveIntensity: .35 });
  put(g, ball(1, paint(color, { emissive: color, emissiveIntensity: .75 }), 1, .96, 1, 26), 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    const rib = put(g, new T.Mesh(new T.TorusGeometry(1, .022, 6, 30, Math.PI), gold));
    rib.scale.y = .97;
    rib.rotation.set(0, i * Math.PI / 4, Math.PI / 2);
  }
  for (const y of [.93, -.93]) put(g, tube(.42, .42, .16, gold, 22), 0, y, 0);
  for (const x of [-.18, 0, .18]) put(g, tube(.03, .03, .6, gold, 5), x, -1.25, 0);
  return g;
}

export function minis(game, city) {
  const boats = shoot(game.P4.map((p, i) => dragonBoat(p.bg, p.soft, i)), { w: 420, h: 300, eye: [1.1, 2.3, 9.4], at: [.35, 1.28, 0], fov: 33 });
  const lamps = shoot(['#ff5a45', '#ffab33', '#ff6f9c', '#4ccbb0', '#ff8a3c'].map(skyLantern), { w: 180, h: 220, eye: [0, .6, 7], at: [0, -.18, 0], fov: 25 });
  const houses = shoot([0, 1, 2, 3, 2, 1].map(level => {
    const g = new T.Group();
    city.levels[level](g);
    return g;
  }), { w: 220, h: 340, eye: [1.1, 1.7, 5.2], at: [0, .92, 0], fov: 25 });
  const night = (g, W, H, from, to) => {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, from);
    sky.addColorStop(1, to);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
  };
  // 岸上一排房子，尺寸按屏高来，宽了就多摆几间
  const street = (g, W, base, tall, shade) => {
    const wide = tall * 220 / 340, step = wide * .74;
    for (let i = -1; i * step < W + wide; i++) {
      const big = [.86, 1, .92, 1.12, 1.04, .95][(i + 6) % 6];
      g.drawImage(houses[(i * 5 + 11) % 6], i * step, base - tall * big + tall * .1, wide * big, tall * big);
    }
    if (shade) {
      const dim = g.createLinearGradient(0, base - tall * 1.5, 0, base - tall * .5);
      dim.addColorStop(0, 'rgba(18,22,74,0)');
      dim.addColorStop(1, shade);
      g.fillStyle = dim;
      g.fillRect(0, base - tall * 1.5, W, tall * 1.5);
    }
  };
  const shout = (g, text, x, y, size) => {
    g.font = '900 ' + size + 'px "Microsoft YaHei",sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = size * .22;
    g.strokeStyle = '#17304d';
    g.strokeText(text, x, y);
    g.fillStyle = '#ffd84a';
    g.fillText(text, x, y);
  };

  // 四条水道。手机竖屏按钮在下面，横屏按钮在右边，水道都不压到它。
  game.paintRace = E => {
    const R = game.race, { g, W, H } = E, tall = H > W;
    if (R.in <= 0) return;
    g.save();
    g.globalAlpha = Math.min(1, R.in * 1.3);
    const top = H * (tall ? .2 : .25), low = tall ? H - 250 : H * .97, right = tall ? W - 26 : W - 200;
    night(g, W, H, '#8fd6ee', '#fbe7c0');
    street(g, W, top + 4, H * (tall ? .16 : .27));
    const water = g.createLinearGradient(0, top, 0, H);
    water.addColorStop(0, '#43bcd8');
    water.addColorStop(1, '#176fa6');
    g.fillStyle = water;
    g.fillRect(0, top, W, H - top);
    g.fillStyle = '#e8ddc6';
    g.fillRect(0, top - 4, W, 9);
    const lane = (low - top - 10) / 4, size = Math.min(lane * 1.6, W * (tall ? .42 : .24)), from = 6, to = right - size;
    g.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const x = ((i * 137 - E.t * 80) % (W + 80) + W + 80) % (W + 80) - 40, y = top + 16 + (i * 53) % Math.max(1, H - top - 20);
      g.strokeStyle = 'rgba(255,255,255,.28)';
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 13, y - 5, x + 26, y);
      g.stroke();
    }
    for (let n = 1; n < 4; n++) {
      for (let x = 8; x < right; x += 22) {
        g.fillStyle = Math.round(x / 22) % 2 ? '#ffffff' : '#ff6a5a';
        g.beginPath();
        g.arc(x, top + 10 + lane * n + Math.sin(E.t * 2 + x) * 1.5, 3.2, 0, 7);
        g.fill();
      }
    }
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 24; i++) {
        g.fillStyle = (i + r) % 2 ? '#fff' : '#ef3f33';
        g.fillRect(right + r * 9 - 9, top + 6 + i * (low - top) / 24, 9, (low - top) / 24 + 1);
      }
    }
    game.P4.forEach((p, n) => {
      R.see[n] += (R.pos[n] - R.see[n]) * .16;
      const pull = Math.max(0, 1 - (E.t - R.beat[n]) * 5), x = from + (to - from) * R.see[n] + pull * 4, y = top + 10 + lane * (n + .86) + Math.sin(E.t * 3 + n) * 2;
      g.fillStyle = 'rgba(255,255,255,.5)';
      for (const [dx, w] of [[.42, .47], [.05, .16 + pull * .14]]) {
        g.beginPath();
        g.ellipse(x + size * dx, y - size * .03, size * w, size * .045, 0, 0, 7);
        g.fill();
      }
      g.save();
      g.translate(x + size / 2, y);
      g.rotate(-pull * .035);
      g.drawImage(boats[n], -size / 2, -size * .655, size, size * 300 / 420);
      g.restore();
      const text = n ? p.name : '你', wide = 14 * text.length + 18;
      const lx = Math.min(x + size * .02, right - wide - 14), ly = y - size * .07;
      g.fillStyle = p.bg;
      g.beginPath();
      g.roundRect(lx, ly - 11, wide, 22, 11);
      g.fill();
      g.fillStyle = '#fff';
      g.font = '800 13.5px "Microsoft YaHei",sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, lx + wide / 2, ly + .5);
    });
    if (R.cd) shout(g, R.cd, (tall ? W : right) / 2, (top + low) / 2, Math.min(W, H) * (R.cd.length > 2 ? .13 : .26));
    g.restore();
  };

  game.paintSkyGame = E => {
    const G = game.sky, { g, W, H } = E;
    g.save();
    g.globalAlpha = G.in;
    night(g, W, H, '#0f1a4a', '#5a4a9a');
    g.fillStyle = '#ffffffa0';
    for (let i = 0; i < 40; i++) g.fillRect(i * 97 % 100 / 100 * W, i * 53 % 70 / 100 * H, 2, 2);
    street(g, W, H + 6, Math.min(150, H * .24), 'rgba(18,22,74,.42)');
    const unit = Math.min(W, H) * .052, t = E.now || 0;
    G.l.forEach((l, i) => {
      const x = (l.x + Math.sin(t * l.v + i) * .025) * W * .92 + W * .04, y = H * (.12 + l.y * .62) + Math.cos(t * l.v * 1.3 + i) * unit * .8, r = unit * l.s * 1.15;
      const halo = g.createRadialGradient(x, y, 0, x, y, r * 3.2);
      halo.addColorStop(0, 'rgba(255,190,96,.6)');
      halo.addColorStop(1, 'rgba(255,190,96,0)');
      g.fillStyle = halo;
      g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
      g.save();
      g.translate(x, y);
      g.rotate(Math.sin(t * l.v * 1.7 + i) * .1);
      g.drawImage(lamps[l.c], -r * 1.36, -r * 1.55, r * 2.72, r * 3.32);
      g.restore();
    });
    g.restore();
  };
}
