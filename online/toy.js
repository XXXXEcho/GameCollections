// 两款 3D 游戏共用的积木：材质、基本形、动物头像、骰子、合并网格。
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export { T };

const geometries = new Map();
function cached(key, make) {
  if (!geometries.has(key)) geometries.set(key, make());
  return geometries.get(key);
}

function mesh(geometry, material) {
  const node = new T.Mesh(geometry, material);
  node.castShadow = node.receiveShadow = true;
  return node;
}

export function box(w, h, d, material, r = 0) {
  const round = Math.min(r, w / 2.02, h / 2.02, d / 2.02);
  return mesh(cached(['b', w, h, d, round].join(), () => round > .015
    ? new RoundedBoxGeometry(w, h, d, 2, round) : new T.BoxGeometry(w, h, d)), material);
}
export function ball(r, material, x = 1, y = 1, z = 1, detail = 16) {
  const node = mesh(cached('s' + r + ',' + detail, () => new T.SphereGeometry(r, detail, Math.round(detail * .7))), material);
  node.scale.set(x, y, z);
  return node;
}
export function tube(top, bottom, h, material, sides = 16) {
  return mesh(cached(['c', top, bottom, h, sides].join(), () => new T.CylinderGeometry(top, bottom, h, sides)), material);
}
export function slab(points, depth, material) {
  return mesh(new T.ExtrudeGeometry(new T.Shape(points.map(p => new T.Vector2(...p))),
    { depth, bevelEnabled: false }), material);
}
export function put(parent, node, x = 0, y = 0, z = 0) {
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

export function paint(color, options = {}) {
  return new T.MeshStandardMaterial({ color, roughness: .5, envMapIntensity: .45, ...options });
}
export function glow(color, power = 1) {
  return new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power, roughness: .5 });
}

export function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// 把一堆不动的小零件按材质合成几个大网格，手机上才跑得动。
export function bake(group) {
  group.updateMatrixWorld(true);
  const parts = new Map();
  group.traverse(node => {
    if (!node.isMesh) return;
    const key = node.material.uuid + node.castShadow + node.receiveShadow;
    if (!parts.has(key)) parts.set(key, { material: node.material, cast: node.castShadow, receive: node.receiveShadow, list: [] });
    const source = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    for (const name of Object.keys(source.attributes)) {
      if (!['position', 'normal', 'uv'].includes(name)) source.deleteAttribute(name);
    }
    parts.get(key).list.push(source.applyMatrix4(node.matrixWorld));
  });
  const baked = new T.Group();
  for (const { material, cast, receive, list } of parts.values()) {
    const node = new T.Mesh(mergeGeometries(list), material);
    node.castShadow = cast;
    node.receiveShadow = receive;
    baked.add(node);
    list.forEach(geometry => geometry.dispose());
  }
  return baked;
}

export function makeRenderer(canvas, alpha = false) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  renderer.toneMapping = T.NeutralToneMapping;
  return renderer;
}
export function environment(renderer) {
  const generator = new T.PMREMGenerator(renderer);
  const texture = generator.fromScene(new RoomEnvironment(), .04).texture;
  generator.dispose();
  return texture;
}

const animals = {
  bear: ['#b9733f', '#f2d3ae'], rabbit: ['#ffffff', '#ffe3ea'], fox: ['#ff8a34', '#ffffff'],
  panda: ['#ffffff', '#ffffff'], cat: ['#8f9bb8', '#eef1f8'], frog: ['#58c84d', '#dff7c8'],
  pig: ['#ffb3c1', '#ff8fa5'], chick: ['#ffd84a', '#ff9d2e']
};
export const heroes = ['bear', 'rabbit', 'fox', 'panda'];

export function animalHead(kind) {
  const group = new T.Group();
  const [main, light] = animals[kind];
  const skin = paint(main, { roughness: .7 }), muzzle = paint(light, { roughness: .7 });
  const black = paint('#1c2030', { roughness: .25 }), white = paint('#ffffff');
  put(group, ball(1, skin, 1.08, .96, .95, 22));
  put(group, ball(.42, muzzle, 1.1, .75, .7), 0, -.28, .72);
  put(group, ball(.12, kind === 'chick' ? muzzle : black, 1.2, .8, .8), 0, -.12, 1);
  for (const s of [1, -1]) {
    if (kind === 'panda') put(group, ball(.27, black, .85, 1.15, .5), s * .4, .1, .76);
    put(group, ball(.12, kind === 'panda' ? white : black), s * .38, .12, kind === 'panda' ? .9 : .86);
    if (kind === 'rabbit') {
      put(group, ball(.25, skin, .8, 2.5, .6), s * .42, 1.2, 0).rotation.z = -s * .18;
      put(group, ball(.15, paint('#ff9db4'), .7, 2.6, .4), s * .42, 1.2, .13).rotation.z = -s * .18;
    } else if (kind === 'fox' || kind === 'cat' || kind === 'pig') {
      put(group, mesh(new T.ConeGeometry(.36, .75, 14), skin), s * .62, .9, 0).rotation.z = -s * .35;
    } else if (kind === 'frog') put(group, ball(.32, skin), s * .45, .8, .2);
    else if (kind !== 'chick') put(group, ball(.34, kind === 'panda' ? black : skin), s * .72, .76, 0);
  }
  return group;
}

// 站着的小人：脚下一块圆牌，身体是自家颜色。朝向 +z。
export function animal(kind, color) {
  const group = new T.Group();
  const cloth = paint(color);
  put(group, tube(.72, .8, .18, paint('#ffffff'), 24), 0, .09, 0);
  put(group, ball(.6, cloth, 1, 1.12, .9, 20), 0, .88, 0);
  for (const s of [1, -1]) put(group, ball(.2, cloth, 1, 1.6, 1), s * .66, .95, .12).rotation.z = s * .5;
  put(group, animalHead(kind), 0, 2.05, 0).scale.setScalar(.82);
  return bake(group);
}

const pips = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]],
  5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]
};
// 三个看得见的面：上、前、右。对面两点相加为 7。
const sides = { 1: [2, 3], 2: [3, 1], 3: [1, 2], 4: [1, 5], 5: [6, 4], 6: [4, 5] };
export function dice(top) {
  const group = new T.Group();
  const [front, right] = sides[top];
  const faces = { py: top, ny: 7 - top, pz: front, nz: 7 - front, px: right, nx: 7 - right };
  put(group, box(1, 1, 1, paint('#ffffff', { roughness: .25 }), .2));
  for (const [face, value] of Object.entries(faces)) {
    const color = paint(value === 1 ? '#ff3b45' : '#1c2440', { roughness: .3 });
    const s = face[0] === 'p' ? .5 : -.5;
    for (const [a, b] of pips[value]) {
      const pip = ball(value === 1 ? .13 : .09, color, 1, 1, 1, 10);
      const u = a * .25, v = b * .25;
      if (face[1] === 'y') { put(group, pip, u, s, v); pip.scale.y = .25; }
      else if (face[1] === 'z') { put(group, pip, u, v, s); pip.scale.z = .25; }
      else { put(group, pip, s, u, v); pip.scale.x = .25; }
    }
  }
  return group;
}

export function vehicle(kind, color) {
  const g = new T.Group(), body = paint(color), black = paint('#2b2f38'), glass = paint('#8fd0f0', { roughness: .15 });
  const wheel = (x, y, z, r) => { put(g, tube(r, r, .1, black, 18), x, y, z).rotation.z = Math.PI / 2; };
  if (kind === 'car') {
    put(g, box(.86, .3, 1.5, body, .12), 0, .32, 0);
    put(g, box(.7, .3, .74, glass, .1), 0, .6, -.06);
    put(g, box(.72, .06, .66, body, .03), 0, .77, -.06);
    for (const x of [-.26, .26]) put(g, ball(.08, paint('#fff3b0'), 1, 1, .5, 10), x, .36, .75);
    for (const x of [-.4, .4]) for (const z of [-.46, .46]) wheel(x, .18, z, .18);
  } else {
    wheel(0, .25, .52, .25);
    wheel(0, .25, -.52, .25);
    put(g, box(.16, kind === 'scooter' ? .3 : .08, .8, body, .04), 0, .4, 0);
    put(g, box(.26, .1, .34, black, .04), 0, .7, -.32);
    put(g, tube(.03, .03, .4, black, 6), 0, .52, -.32);
    put(g, box(.62, .06, .06, black), 0, .92, .44);
    put(g, tube(.03, .03, .7, black, 6), 0, .6, .5);
    if (kind === 'scooter') put(g, box(.4, .52, .09, body, .04), 0, .56, .46);
    else put(g, box(.34, .24, .24, paint('#d9a05b'), .03), 0, .74, .66);
  }
  return g;
}

// 选项卡上的小物件。
const objects = {
  bike: () => vehicle('bike', '#22a06b'),
  scooter: () => vehicle('scooter', '#3f86c9'),
  car: () => vehicle('car', '#ef4b3c'),
  cards() {
    const g = new T.Group();
    ['#ef4b3c', '#f5b32e', '#2f7bf0'].forEach((color, i) => {
      const card = put(g, new T.Group(), (i - 1) * .36, .72 - Math.abs(i - 1) * .06, i * .08);
      card.rotation.z = (1 - i) * .3;
      put(card, box(.72, 1.05, .05, paint('#ffffff'), .024));
      put(card, box(.56, .88, .06, paint(color), .02));
      put(card, ball(.15, paint('#fff3c4'), 1, 1, .3, 14), 0, 0, .03);
    });
    return g;
  },
  coins() {
    const g = new T.Group(), gold = paint('#ffc42e', { metalness: .35, roughness: .3 }), rim = paint('#e39a10', { metalness: .3 });
    for (const [x, z, n] of [[-.36, 0, 4], [.36, .1, 6], [0, .5, 2]]) {
      for (let i = 0; i < n; i++) {
        put(g, tube(.34, .34, .1, i % 2 ? rim : gold, 28), x + (i % 3 - 1) * .02, .06 + i * .115, z);
      }
      put(g, box(.14, .03, .14, rim), x, .12 + n * .115 - .1, z).rotation.y = .7;
    }
    return g;
  },
  house() {
    const g = new T.Group(), wall = paint('#fff6e6'), roof = paint('#ef6a4c');
    put(g, box(1.1, .8, .9, wall, .04), 0, .4, 0);
    const top = slab([[-.72, 0], [.72, 0], [0, .62]], 1.06, roof);
    put(g, top, 0, .8, -.53);
    put(g, box(.26, .46, .06, paint('#9b5a33'), .02), 0, .24, .46);
    for (const x of [-.34, .34]) put(g, box(.22, .22, .05, paint('#5fc0f5'), .01), x, .5, .46);
    return g;
  },
  chest() {
    const g = new T.Group(), wood = paint('#b86b3f'), gold = paint('#ffc42e', { metalness: .3, roughness: .3 });
    put(g, box(1.2, .56, .8, wood, .06), 0, .28, 0);
    const lid = put(g, tube(.4, .4, 1.2, wood, 24), 0, .58, 0);
    lid.rotation.z = Math.PI / 2;
    for (const x of [-.42, .42]) {
      put(g, box(.12, .6, .84, gold, .02), x, .29, 0);
      put(g, tube(.42, .42, .12, gold, 24), x, .58, 0).rotation.z = Math.PI / 2;
    }
    put(g, box(.24, .28, .08, gold, .03), 0, .5, .42);
    return g;
  },
  boat() {
    const g = new T.Group();
    put(g, slab([[-.85, .36], [-.6, 0], [.6, 0], [.9, .4]], .5, paint('#a85c36')), 0, .1, -.25);
    put(g, box(1.3, .06, .46, paint('#f3e2c0')), 0, .42, 0);
    put(g, tube(.03, .03, 1.1, paint('#7a4a2c'), 8), .1, .95, 0);
    put(g, slab([[0, 0], [.62, .06], [0, .95]], .03, paint('#ef4b3c')), .12, .5, 0);
    return g;
  },
  train() {
    const g = new T.Group();
    put(g, box(.72, .7, 1.5, paint('#ffffff'), .14), 0, .5, 0);
    put(g, box(.74, .14, 1.52, paint('#ef4b3c'), .05), 0, .36, 0);
    put(g, box(.56, .28, .06, paint('#5fc0f5'), .02), 0, .66, .74);
    for (const z of [-.45, 0, .45]) put(g, box(.75, .22, .26, paint('#5fc0f5'), .02), 0, .66, z);
    return g;
  },
  lantern() {
    const g = new T.Group(), gold = paint('#ffc42e');
    put(g, ball(.55, paint('#ef4030', { emissive: '#ff5130', emissiveIntensity: .25 }), 1, 1.02, 1, 24), 0, .75, 0);
    for (const y of [.22, 1.28]) put(g, tube(.24, .24, .1, gold, 20), 0, y, 0);
    put(g, tube(.03, .03, .34, gold, 6), 0, 1.45, 0);
    for (const x of [-.09, 0, .09]) put(g, tube(.02, .02, .3, gold, 5), x, .05, 0);
    return g;
  }
};

// 给几样东西各拍一张同样大小的透明小图。也可以给函数，轮到它拍时再摆好。
// 几次拍照共用一个画布，着色器和贴图只准备一遍；一阵子不用就收掉。
let studio;
function openStudio() {
  if (!studio) {
    const renderer = makeRenderer(document.createElement('canvas'), true), scene = new T.Scene();
    scene.environment = environment(renderer);
    scene.environmentIntensity = .8;
    const sun = new T.DirectionalLight('#ffffff', 1.7);
    sun.position.set(-3, 5, 5);
    scene.add(sun);
    studio = { renderer, scene };
  }
  clearTimeout(studio.close);
  studio.close = setTimeout(() => {
    studio.renderer.dispose();
    studio.renderer.forceContextLoss();
    studio = null;
  }, 8000);
  return studio;
}
export function shoot(nodes, { w, h, eye, at, fov }) {
  const { renderer, scene } = openStudio();
  renderer.setSize(w, h, false);
  const camera = new T.PerspectiveCamera(fov, w / h, .1, 60);
  camera.position.set(...eye);
  camera.lookAt(...at);
  return nodes.map(item => {
    const node = typeof item === 'function' ? item() : item;
    scene.add(node);
    renderer.render(scene, camera);
    scene.remove(node);
    const copy = document.createElement('canvas');
    copy.width = w;
    copy.height = h;
    copy.getContext('2d').drawImage(renderer.domElement, 0, 0);
    return copy;
  });
}

// 头像和骰子只在开头画一次，存成小图。
function snapshots() {
  const size = 160;
  const renderer = makeRenderer(document.createElement('canvas'), true);
  renderer.setSize(size, size, false);
  const scene = new T.Scene();
  scene.environment = environment(renderer);
  scene.environmentIntensity = .8;
  const sun = new T.DirectionalLight('#ffffff', 1.5);
  sun.position.set(-2, 4, 4);
  scene.add(sun);
  const camera = new T.PerspectiveCamera(26, 1, .1, 50);
  const take = node => {
    scene.add(node);
    renderer.render(scene, camera);
    scene.remove(node);
    const copy = document.createElement('canvas');
    copy.width = copy.height = size;
    copy.getContext('2d').drawImage(renderer.domElement, 0, 0);
    return copy;
  };
  const faces = {};
  for (const kind of [...heroes, 'cat', 'frog', 'pig', 'chick']) {
    camera.position.set(0, .4, kind === 'rabbit' ? 6.6 : 5.4);
    camera.lookAt(0, .15, 0);
    const head = animalHead(kind);
    head.rotation.y = -.25;
    head.position.y = kind === 'rabbit' ? -.35 : -.1;
    faces[kind] = take(head).toDataURL();
  }
  camera.position.set(0, 3.1, 3.1);
  camera.lookAt(0, 0, 0);
  const still = {}, rolling = [];
  for (let value = 1; value <= 6; value++) {
    const die = dice(value);
    die.rotation.y = -.6;
    still[value] = take(die);
    const tumble = dice(value);
    tumble.rotation.set(value * 1.7, value * 2.3, value * .9);
    rolling.push(take(tumble));
  }
  const icons = {};
  camera.position.set(2, 2.3, 3.7);
  camera.lookAt(0, .58, 0);
  for (const [name, build] of Object.entries(objects)) {
    const node = build();
    node.rotation.y = ['bike', 'scooter'].includes(name) ? .9 : ['car', 'train'].includes(name) ? .1 : .45;
    icons[name] = take(node).toDataURL();
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return { faces, still, rolling, icons };
}

let shots;
export const pictures = () => shots ||= snapshots();
