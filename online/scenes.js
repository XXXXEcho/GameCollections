// 飞行棋四张地图的画风：颜色、灯光、底座、格子和空地上的小景。
import { T, box, ball, tube, put, paint, glow, canvasTexture } from './toy.js';

let seed = 1;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const matte = { roughness: .95 };

function woodGrain(base, grain, lines = 70) {
  return canvasTexture(512, 512, g => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = grain;
    for (let i = 0; i < lines; i++) {
      const y = random() * 512, bend = random() * 18;
      g.globalAlpha = .05 + random() * .16;
      g.lineWidth = 1 + random() * 5;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(170, y + bend, 340, y - bend, 512, y);
      g.stroke();
    }
  });
}

function tree(group, x, z, size, trunk, leaves) {
  put(group, tube(.08, .11, .42, trunk, 8), x, .2 * size, z).scale.setScalar(size);
  const leaf = leaves[Math.floor(random() * leaves.length)];
  put(group, ball(.42 * size, leaf), x, .78 * size, z);
  put(group, ball(.29 * size, leaf), x + .2 * size, 1.08 * size, z + .05);
}
function palm(group, x, z, size, trunk, leaf) {
  const node = new T.Group();
  for (let i = 0; i < 5; i++) put(node, tube(.07, .09, .3, trunk, 8), i * i * .018, .14 + i * .26, 0);
  for (let i = 0; i < 7; i++) {
    const a = i * .9;
    const blade = put(node, ball(.42, leaf, 1, .14, .34, 10), .29 + Math.cos(a) * .34, 1.42, -Math.sin(a) * .34);
    blade.rotation.set(0, a, -.32);
  }
  node.scale.setScalar(size);
  put(group, node, x, 0, z);
}
function puff(group, x, y, z, size, material) {
  for (const [a, b, r] of [[0, 0, .62], [.6, .06, .44], [-.6, .05, .46]]) {
    put(group, ball(r * size, material, 1, .68, .85), x + a * size, y + b * size, z);
  }
}

// 每个主题给出：四家颜色（蓝绿红黄）、天色、灯光，以及怎么摆底座、格子、小景。
export const themes = {
  island: {
    colors: ['#1e8bff', '#23b574', '#ff5a4f', '#ffc21a'], sky: ['#19b7d8', '#0d8fc0'],
    sun: ['#fff0d2', 2.5], ambient: .6, tilt: .34, veil: '#0a3a55', quiet: '#f4ead2',
    build(n) {
      const cream = paint('#fff7e6');
      const water = paint('#3cc6e4', { roughness: .12 }), trunk = paint('#8d5a35'), sail = this.colors.map(c => paint(c));
      const leaves = ['#3fae62', '#67c46a', '#2f9a5c'].map(c => paint(c, matte));
      const half = n / 2;
      return {
        base(group) {
          put(group, box(90, .4, 90, paint('#16aecf', { roughness: .15 })), 0, -1.5, 0);
          put(group, tube(half * 1.8, half * 1.88, .5, paint('#5fd6de', { roughness: .25 }), 60), 0, -1.42, 0);
          put(group, box(n + 2.2, 1, n + 2.2, paint('#f7e0ae', matte), .5), 0, -.95, 0);
          put(group, box(n + .8, .6, n + .8, paint('#a5dc6e', matte), .3), 0, -.36, 0);
          for (const [x, z] of [[-1.24, -1.5], [1.27, -1.42], [1.3, 1.5], [-1.28, 1.56]]) {
            put(group, tube(1.5, 1.9, .5, paint('#f7e0ae', matte), 24), x * half, -1.15, z * half);
            palm(group, x * half, z * half, 1.25, trunk, leaves[0]);
          }
        },
        tile(group, x, z, color) {
          put(group, box(.95, .3, .95, cream, .08), x, .1, z);
          put(group, box(.77, .07, .77, color, .03), x, .265, z);
        },
        scenery(group, cells, blocks) {
          blocks.forEach(([x, z], i) => {
            const pond = put(group, tube(.95, 1, .12, water, 28), x, -.02, z);
            pond.scale.set(1, 1, .85);
            put(group, ball(.24, cream, 1.5, .5, .75), x, .08, z);
            put(group, new T.Mesh(new T.ConeGeometry(.26, .62, 3), sail[i % 4]), x, .5, z).castShadow = true;
          });
          cells.forEach(([x, z], i) => {
            if (i % 13 === 2) palm(group, x, z, .72, trunk, leaves[i % 2]);
            else if (i % 9 === 1) tree(group, x, z, .6, trunk, leaves);
          });
        }
      };
    }
  },
  night: {
    colors: ['#3aa0ff', '#2fe09a', '#ff4f6d', '#ffc53d'], sky: ['#1c1f4d', '#0b0d2a'],
    sun: ['#8ea4ff', 1.3], ambient: .32, tilt: .2, dark: true, quiet: '#232860', veil: '#05061a',
    build(n) {
      const slate = paint('#2f3680'), tower = paint('#39418f'), half = n / 2;
      const lit = [glow('#ffd98a', 1.5), glow('#8fd0ff', 1.4)];
      return {
        base(group) {
          put(group, box(90, .4, 90, paint('#10133a', matte)), 0, -1.2, 0);
          put(group, box(n + 1.6, .9, n + 1.6, paint('#252a68'), .4), 0, -.62, 0);
          put(group, box(n + .8, .4, n + .8, paint('#171a45', matte), .15), 0, -.24, 0);
          const lamps = ['#ffd27a', '#7ab8ff', '#ff9ec0'].map(c => glow(c, 2));
          for (let i = 0; i < 130; i++) {
            const a = random() * 6.28, r = half * (1.5 + random() * 1.9);
            put(group, ball(.06 + random() * .05, lamps[i % 3], 1, 1, 1, 6), Math.cos(a) * r, -.9, Math.sin(a) * r);
          }
          const strip = glow('#7fd0ff', 2);
          for (const side of [1, -1]) {
            for (let i = -12; i < 13; i++) {
              for (const row of [0, 1.6]) put(group, ball(.09, strip, 1, 1, 1, 6), i * .9, -.9, side * (half + 2.4 + row));
            }
          }
        },
        tile(group, x, z, color) {
          put(group, box(.94, .3, .94, slate, .08), x, .1, z);
          put(group, box(.76, .06, .76, color), x, .26, z);
        },
        scenery(group, cells) {
          cells.forEach(([x, z], i) => {
            if (i % 9 !== 4) return;
            const h = .5 + random() * .9;
            put(group, box(.5, h, .5, tower), x, h / 2, z);
            for (let floor = 0; floor < h / .3 - 1; floor++) {
              for (const a of [-.12, .12]) put(group, box(.11, .13, .03, lit[(floor + i) % 3 ? 0 : 1]), x + a, .25 + floor * .28, z + .255);
            }
          });
        }
      };
    }
  },
  candy: {
    colors: ['#64a8fb', '#62c78d', '#fb7a78', '#ffc24a'], sky: ['#ffe9dc', '#ffd9cf'],
    sun: ['#fff3e6', 1.75], ambient: .85, tilt: .26, quiet: '#fff4ea', veil: '#7d7394',
    build(n) {
      const white = paint('#ffffff', { roughness: .85 }), half = n / 2;
      const sweets = this.colors.map(c => paint(c, { roughness: .8 })), stick = paint('#d9a98a');
      return {
        base(group) {
          put(group, box(90, .4, 90, paint('#ffe1d3', matte)), 0, -1.3, 0);
          put(group, box(n + 1.4, 1.1, n + 1.4, white, .5), 0, -.62, 0);
          put(group, box(n + .7, .4, n + .7, paint('#fdeede', matte), .15), 0, -.24, 0);
          for (const [x, z] of [[-1, -1.6], [.95, -1.8], [1.05, 1.65], [-.95, 1.8]]) puff(group, x * half, -.7, z * half, 1.5, white);
        },
        tile(group, x, z, color) { put(group, box(.95, .36, .95, color, .16), x, .1, z); },
        scenery(group, cells) {
          cells.forEach(([x, z], i) => {
            if (i % 6 === 0) puff(group, x, .16, z, .55, white);
            if (i % 6 === 3) {
              put(group, tube(.035, .035, .6, stick, 8), x, .3, z);
              put(group, ball(.27, sweets[i % 4]), x, .74, z);
            }
          });
        }
      };
    }
  },
  wood: {
    colors: ['#2872b8', '#3b9150', '#d8412f', '#f0ac22'], sky: ['#8a5a34', '#6d4325'],
    sun: ['#ffe2b8', 2.5], ambient: .42, tilt: .34, veil: '#2a1408', quiet: '#e6c594',
    build(n) {
      const light = paint('#ffffff', { map: woodGrain('#e9c78f', '#a86c33') });
      const table = woodGrain('#7b4a2a', '#3d2010', 120);
      table.wrapS = table.wrapT = T.RepeatWrapping;
      table.repeat.set(3, 3);
      const trunk = paint('#8d5a35'), half = n / 2;
      const pines = ['#4a8f4a', '#6aa84f', '#3d7a44'].map(c => paint(c, matte));
      return {
        base(group) {
          put(group, box(90, .4, 90, paint('#ffffff', { map: table })), 0, -1.4, 0);
          put(group, box(n + 1.8, 1.2, n + 1.8, paint('#ffffff', { map: woodGrain('#c58a50', '#7a4520') }), .3), 0, -.72, 0);
          put(group, box(n + .8, .4, n + .8, paint('#2f6b57', matte)), 0, -.22, 0);
          for (const [i, x] of [-.55, .5].entries()) {
            const peg = put(group, tube(.5, .7, 1.6, paint(this.colors?.[i] || '#d8412f'), 20), x * half, -.4, half * 1.62);
            put(group, ball(.5, peg.material), x * half, .7, half * 1.62);
          }
        },
        tile(group, x, z, color) {
          put(group, box(.95, .3, .95, light, .06), x, .1, z);
          put(group, box(.77, .07, .77, color, .02), x, .265, z);
        },
        scenery(group, cells) {
          cells.forEach(([x, z], i) => {
            if (i % 5) return;
            const size = .6 + random() * .35;
            put(group, tube(.08, .1, .3, trunk, 8), x, .12, z);
            put(group, new T.Mesh(new T.ConeGeometry(.42 * size, 1.1 * size, 14), pines[i / 5 % 3]), x, .25 + .55 * size, z).castShadow = true;
          });
        }
      };
    }
  }
};
export function reseed() { seed = 11; }
