// 城市素材：每座城市自带建筑、树、地标和街景。地图布局不在这里，换城市只换这一份。
// 坐标以格为单位，x 向东、z 向南、y 向上；建筑正面朝 +z，占地不超过一格。
import { T, box, ball, tube, slab, put, canvasTexture } from './toy.js';

function stripes(base, line, count, vertical) {
  return canvasTexture(128, 128, g => {
    g.fillStyle = base;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = line;
    for (let i = 0; i < count; i++) {
      if (vertical) g.fillRect(i * 128 / count, 0, 128 / count * .38, 128);
      else g.fillRect(0, i * 128 / count, 128, 128 / count * .22);
    }
  });
}

// make(颜色, 选项) 造材质；选项 night 是夜里自发光的强度。
function fuzhou(make) {
  const plain = { roughness: .92 };
  const m = {
    roof: make('#ffffff', { map: stripes('#59606c', '#3c424d', 9, true), roughness: .75 }),
    white: make('#fbf6ea'), dark: make('#454a55'), wood: make('#a85c36'),
    plank: make('#ffffff', { map: stripes('#b86b3f', '#8a4a28', 7, true) }),
    red: make('#d63c2c'), brick: make('#ffffff', { map: stripes('#c4694f', '#e4a893', 9) }),
    cream: make('#f3e2c0'), teal: make('#2a8f86'), gold: make('#f1bd3c', { night: .8 }),
    stone: make('#cfc3ab', plain), granite: make('#a79b8b', plain), black: make('#2b2f38'),
    pane: make('#4d88ab', { roughness: .15, night: 1.5, glow: '#ffd486' }),
    lantern: make('#ef4030', { night: 2, glow: '#ff5130' }),
    bark: make('#8a6244', plain), leaf: ['#4f9f4e', '#6bb757', '#3f8c4b'].map(c => make(c, plain))
  };
  const lantern = (g, x, y, z, r = .045) => put(g, ball(r, m.lantern, 1, 1.15, 1, 8), x, y, z);
  const pane = (g, x, y, z, w = .13, h = .17) => {
    put(g, box(w + .045, h + .045, .03, m.cream), x, y, z);
    put(g, box(w, h, .045, m.pane), x, y, z);
  };
  const sidePane = (g, x, y, z, w = .13, h = .17) => {
    put(g, box(.03, h + .045, w + .045, m.cream), x, y, z);
    put(g, box(.045, h, w, m.pane), x, y, z);
  };
  const gable = (g, w, d, y, h, over = .06) => {
    const length = Math.hypot(d / 2 + over, h), angle = Math.atan2(h, d / 2 + over);
    for (const s of [1, -1]) put(g, box(w, .05, length, m.roof), 0, y + h / 2, s * (d / 2 + over) / 2).rotation.x = s * angle;
    put(g, box(w + .02, .07, .08, m.dark), 0, y + h + .02, 0);
  };
  // 马鞍墙：老宅两侧的曲线风火墙，墙头压黑瓦。
  const saddle = (g, x, d, h) => {
    const top = [];
    for (let i = 0; i <= 18; i++) {
      const u = i / 9 - 1;
      top.push([u * d / 2, h + .2 * Math.exp(-u * u * 5.5) + .1 * u ** 6]);
    }
    const wall = slab([[-d / 2, 0], ...top, [d / 2, 0]], .07, m.white);
    wall.rotation.y = Math.PI / 2;
    put(g, wall, x - .035, 0, 0);
    const curve = new T.CatmullRomCurve3(top.map(([u, y]) => new T.Vector3(x, y + .015, -u)));
    const cap = new T.Mesh(new T.TubeGeometry(curve, 18, .05, 6), m.dark);
    cap.castShadow = true;
    g.add(cap);
  };
  const hip = (g, r, y, h, material = m.teal, squash = 1) => {
    const roof = new T.Mesh(new T.CylinderGeometry(r * .52, r * 1.36, h, 4), material);
    roof.rotation.y = Math.PI / 4;
    roof.scale.z = 1;
    roof.castShadow = true;
    const holder = new T.Group();
    holder.scale.z = squash;
    holder.add(roof);
    put(g, holder, 0, y, 0);
  };

  const cottage = g => {
    put(g, box(.74, .46, .56, m.white), 0, .23, 0);
    put(g, box(.76, .1, .58, m.granite), 0, .05, 0);
    put(g, box(.2, .32, .04, m.red), 0, .17, .29);
    for (const x of [-.25, .25]) pane(g, x, .27, .29);
    gable(g, .7, .58, .46, .2);
    for (const x of [-.4, .4]) saddle(g, x, .72, .52);
    for (const x of [-.15, .15]) lantern(g, x, .36, .35);
  };
  const shophouse = g => {
    put(g, box(.76, .9, .56, m.plank), 0, .45, 0);
    put(g, box(.86, .04, .26, m.roof), 0, .47, .38).rotation.x = .42;
    for (const x of [-.38, -.13, .13, .38]) put(g, tube(.022, .022, .42, m.red, 6), x, .21, .45);
    for (const x of [-.24, 0, .24]) pane(g, x, .7, .29, .14, .2);
    put(g, box(.3, .3, .04, m.pane), 0, .17, .29);
    gable(g, .74, .6, .9, .22);
    for (const x of [-.42, .42]) saddle(g, x, .74, .95);
    for (const x of [-.3, -.1, .1, .3]) lantern(g, x, .38, .5);
  };
  const villa = g => {
    put(g, box(.8, 1.3, .66, m.brick), 0, .65, 0);
    for (const y of [.03, .45, .88, 1.28]) put(g, box(.86, .055, .72, m.cream), 0, y, 0);
    for (const [row, y] of [.24, .67, 1.07].entries()) {
      for (const x of [-.25, 0, .25]) if (row || x) pane(g, x, y, .34, .12, .22);
      for (const z of [-.17, .12]) sidePane(g, .41, y, z, .12, .22);
    }
    put(g, box(.18, .34, .05, m.teal), 0, .2, .34);
    put(g, tube(.22, .22, .2, m.cream), 0, 1.4, 0);
    put(g, ball(.24, m.teal, 1, .95, 1, 14), 0, 1.5, 0);
    put(g, tube(.012, .02, .2, m.gold, 6), 0, 1.8, 0);
  };
  const pavilion = g => {
    put(g, box(.94, .12, .94, m.stone), 0, .06, 0);
    for (const [r, y, h] of [[.36, .12, .38], [.28, .68, .32], [.2, 1.18, .28]]) {
      put(g, box(r * 2, h, r * 2, m.cream), 0, y + h / 2, 0);
      for (const a of [-1, -.33, .33, 1]) {
        put(g, tube(.022, .022, h, m.red, 6), a * r, y + h / 2, r + .01);
        put(g, tube(.022, .022, h, m.red, 6), r + .01, y + h / 2, a * r);
      }
      put(g, box(r * .7, h * .62, .03, m.pane), 0, y + h * .45, r + .01);
      put(g, box(.03, h * .62, r * .7, m.pane), r + .01, y + h * .45, 0);
      hip(g, r * 1.19, y + h + .09, .2);
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1]]) lantern(g, a * r * 1.1, y + h - .06, b * r * 1.1, .04);
    }
    put(g, ball(.08, m.gold, 1, 1, 1, 10), 0, 1.72, 0);
    put(g, tube(.012, .03, .2, m.gold, 6), 0, 1.86, 0);
  };

  const pagoda = (g, x, z, size, wall, cap) => {
    put(g, tube(.62 * size, .7 * size, .16 * size, m.stone, 8), x, .06 * size, z);
    let y = .14 * size;
    for (let i = 0; i < 7; i++) {
      const r = (.4 - .026 * i) * size, h = .34 * size;
      put(g, tube(r * .95, r, h, wall, 8), x, y + h / 2, z);
      for (let a = 0; a < 8; a += 2) {
        const t = a * Math.PI / 4 + Math.PI / 8;
        put(g, box(.1 * size, .17 * size, .03, m.pane), x + Math.cos(t) * r * .9, y + h * .5, z + Math.sin(t) * r * .9).rotation.y = Math.PI / 2 - t;
      }
      put(g, tube(r * .95, r * 1.32, .09 * size, cap, 8), x, y + h + .03 * size, z);
      y += h + .07 * size;
    }
    put(g, tube(.02 * size, .09 * size, .42 * size, m.gold, 8), x, y + .2 * size, z);
  };
  const banyan = (g, x, z, size) => {
    put(g, tube(.5 * size, .54 * size, .1, m.stone, 20), x, .03, z);
    put(g, tube(.12 * size, .24 * size, .7 * size, m.bark, 9), x, .35 * size, z);
    for (let i = 0; i < 9; i++) {
      put(g, tube(.008, .012, .45 * size, m.bark, 4), x + Math.cos(i * .7) * .55 * size, .55 * size, z + Math.sin(i * .7) * .55 * size);
    }
    for (let i = 0; i < 13; i++) {
      const r = (.15 + .5 * Math.sqrt(i / 13)) * size;
      put(g, ball((.34 - .006 * i) * size, m.leaf[i % 3], 1.1, .72, 1.1, 12), x + Math.cos(i * 2.4) * r, (1 - .017 * i) * size, z + Math.sin(i * 2.4) * r);
    }
    for (let i = 0; i < 6; i++) lantern(g, x + Math.cos(i * 1.05) * .6 * size, .62 * size, z + Math.sin(i * 1.05) * .6 * size, .04);
  };
  const drumTower = (g, x, z) => {
    const t = put(g, new T.Group(), x, .02, z);
    put(t, box(1.7, .6, .9, m.granite), 0, .3, 0);
    put(t, box(.42, .42, .94, m.dark, .12), 0, .2, 0);
    for (const a of [-.6, -.2, .2, .6]) for (const b of [.3, -.3]) put(t, tube(.035, .035, .5, m.red, 8), a, .85, b);
    put(t, box(1.2, .46, .5, m.cream), 0, .83, 0);
    for (const a of [-.36, 0, .36]) put(t, box(.24, .3, .03, m.pane), a, .83, .26);
    hip(t, .8, 1.18, .24, m.roof, .62);
    put(t, box(.74, .3, .36, m.cream), 0, 1.44, 0);
    hip(t, .46, 1.68, .2, m.roof, .62);
    for (const a of [-.7, -.35, .35, .7]) lantern(t, a, .98, .42, .06);
  };

  return {
    name: '福州',
    ground: { grass: '#9dce78', pave: '#e8ddc6', bank: '#cfc3ab', water: ['#35a3c4', '#1b4a86'] },
    // 一到四层：平房、木楼、洋楼、地标
    levels: [cottage, shophouse, villa, pavilion],
    // 店面和大地皮：底子用哪种房子，招牌什么颜色
    sites: {
      shop: [shophouse, '#e8893a'], garage: [villa, '#3f86c9'], stage: [pavilion, '#c5405a'], clinic: [villa, '#d8392f'], jail: [villa, '#34508a'],
      inn: [shophouse, '#8a5fb5'], opera: [pavilion, '#d0452f'], tea: [cottage, '#4f9a57'], yard: [villa, '#b3742c']
    },
    tree(g, x, z, size) {
      put(g, tube(.035 * size, .055 * size, .34 * size, m.bark, 6), x, .15 * size, z);
      for (const [i, [a, y, b, r]] of [[0, .46, 0, .22], [.12, .4, .07, .16], [-.12, .42, -.05, .16], [.02, .6, -.03, .15]].entries()) {
        put(g, ball(r * size, m.leaf[(i + Math.floor(Math.abs(x * 13 + z * 7))) % 3], 1, 1, 1, 10), x + a * size, y * size, z + b * size);
      }
    },
    // 地标占住的空地 [x, z]，周围不再种树盖房
    reserved: [[1.5, 2.6], [12.1, .05], [12.3, 10.9], [3.4, 3.2], [9.2, 9]],
    landmarks(g) {
      pagoda(g, 1.5, 2.6, .56, m.white, m.roof);
      pagoda(g, 12.3, 10.9, .7, m.granite, m.stone);
      drumTower(g, 12.1, .05);
      banyan(g, 3.4, 3.2, .62);
      banyan(g, 9.2, 9, .6);
      // 江心夜市的灯串
      for (let row = 0; row < 2; row++) {
        const z = 3.85 + row * 2.3;
        for (const x of [6.3, 9]) put(g, tube(.02, .03, 1.2, m.wood, 6), x, .55, z);
        const wire = new T.QuadraticBezierCurve3(new T.Vector3(6.3, 1.15, z), new T.Vector3(7.65, .73, z), new T.Vector3(9, 1.15, z));
        g.add(new T.Mesh(new T.TubeGeometry(wire, 16, .01, 4), m.dark));
        for (let i = 1; i < 10; i++) {
          const at = wire.getPoint(i / 10);
          put(g, ball(.05, i % 3 ? m.lantern : m.gold, 1, 1.15, 1, 8), at.x, at.y, at.z);
        }
      }
    },
    boat(g) {
      put(g, slab([[-.42, .16], [-.3, 0], [.3, 0], [.46, .18]], .22, m.wood), 0, 0, -.11);
      put(g, box(.74, .03, .2, m.cream), 0, .15, 0);
      const cover = new T.Mesh(new T.CylinderGeometry(.11, .11, .32, 12), m.plank);
      cover.rotation.z = Math.PI / 2;
      cover.castShadow = true;
      put(g, cover, -.05, .16, 0);
      lantern(g, .38, .26, 0, .04);
    },
    materials: m
  };
}

export const cities = { fuzhou };
