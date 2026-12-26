// 大富翁的 3D 城市。规则、点选、落点牌、小戏都还是画板原来的代码；
// 这里只替换底下的城市画面。相机与画板的等轴测投影完全对齐，两层叠在一起分毫不差。
import {
  T, box, ball, tube, put, bake, canvasTexture, makeRenderer, environment, pictures
} from './toy.js';
import { cities } from './cities.js';
import { minis } from './minis.js';
import { Figure, headshots, fullshot } from './folk.js';
import { ride as makeRide } from './rides.js';
import { quality, lamp } from './sculpt.js';
import { sound, isMuted, toggle } from './sound.js';

const root2 = Math.SQRT2;
const mixColor = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k);

function start(game) {
  const E = game.E;
  const canvas = document.createElement('canvas');
  canvas.id = 'city';
  document.body.prepend(canvas);
  let renderer;
  try {
    renderer = makeRenderer(canvas);
  } catch {
    // 打不开 3D 的设备继续用原来的平面画法。
    canvas.remove();
    return;
  }
  document.body.classList.add('city3d');
  renderer.setPixelRatio(Math.min(2, window.realPixelRatio || devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene();
  scene.environment = environment(renderer);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 120);
  const sun = new T.DirectionalLight('#fff0d2', 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = .02;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  // 材质：颜色白天用，glow 是夜里自己发的光。
  const nightly = [];
  const make = (color, { night = 0, glow = color, ...rest } = {}) => {
    const material = new T.MeshStandardMaterial({ color, roughness: .5, envMapIntensity: .45, ...rest });
    if (night) {
      material.emissive.set(glow);
      material.emissiveIntensity = 0;
      nightly.push([material, night]);
    }
    return material;
  };
  const city = cities.fuzhou(make);
  const white = make('#fbf6ea'), dark = make('#454a55'), deck = make('#cbb896', { roughness: .9 });
  const water = new T.MeshStandardMaterial({ color: city.ground.water[0], roughness: .16, envMapIntensity: .75 });
  water.bumpMap = canvasTexture(512, 512, g => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, 512, 512);
    g.globalAlpha = .35;
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * 512, y = Math.random() * 512, w = 12 + Math.random() * 34;
      g.strokeStyle = i % 2 ? '#a8a8a8' : '#5c5c5c';
      g.lineWidth = 1 + Math.random() * 2;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + w / 2, y - 5, x + w, y);
      g.stroke();
    }
  });
  water.bumpMap.wrapS = water.bumpMap.wrapT = T.RepeatWrapping;
  water.bumpMap.repeat.set(14, 14);
  water.bumpScale = 1.4;

  let seed = 11;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const lamps = [];
  const taken = game.taken;
  const cells = game.C;

  // ---- 不动的城市 ----
  const north = game.bank(1), south = [...game.bank(0)].reverse();
  const far = 46;
  const northLand = [[-far, -far], [far, -far], [far, 4.3], ...[...north].reverse().filter(p => p[0] > -far)];
  const southLand = [...south.filter(p => p[0] > -far), [far, 6.7], [far, far], [-far, far]];
  const island = [[7.4, 3.35], [8.9, 3.6], [9.3, 5], [8.9, 6.5], [7.5, 6.85], [6.1, 6.4], [5.8, 5], [6.2, 3.7]];
  const levelAt = (line, x) => {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      if (x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1);
    }
    return line.at(-1)[1];
  };
  const onLand = (x, z) => z < levelAt(north, x) - .3 || z > levelAt(south, x) + .3;

  function outline(points) {
    const dense = points.flatMap((a, i) => {
      const b = points[(i + 1) % points.length];
      const count = Math.max(1, Math.min(12, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 3)));
      return Array.from({ length: count }, (_, j) => [a[0] + (b[0] - a[0]) * j / count, a[1] + (b[1] - a[1]) * j / count]);
    });
    const shape = new T.Shape(), n = dense.length, middle = (a, b) => [(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2];
    shape.moveTo(...middle(dense[n - 1], dense[0]));
    dense.forEach((a, i) => shape.quadraticCurveTo(a[0], -a[1], ...middle(a, dense[(i + 1) % n])));
    return shape;
  }
  function plate(points, y, depth, material, bevel = 0) {
    const node = new T.Mesh(new T.ExtrudeGeometry(outline(points), {
      depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 5
    }), material);
    node.rotation.x = -Math.PI / 2;
    node.position.y = y;
    node.castShadow = node.receiveShadow = true;
    scene.add(node);
  }
  const bank = make(city.ground.bank, { roughness: .95 });
  const grass = make(city.ground.grass, { roughness: .95 });
  const pave = make(city.ground.pave, { roughness: .95 });
  for (const land of [northLand, southLand, island]) {
    plate(land, -.76, .5, bank, .1);
    plate(land, -.12, .06, grass);
  }
  [[[-1.7, -1.7], [7, -1.7], [7, 2.5], [3, 3.3], [-1.6, 4]], [[7.3, -1.7], [17.5, -1], [17.5, 3.7], [13, 3.1], [7.6, 2]],
    [[10, 6.9], [17.6, 7], [17.6, 10.6], [9.4, 11.4]], [[-1.5, 7], [6.8, 7.4], [9, 8], [9.2, 11.2], [-1.5, 10.9]],
    [[7, 3.7], [8.7, 3.9], [8.9, 5.2], [8.6, 6.3], [7.2, 6.5], [6.3, 5.8], [6.2, 4.3]]].forEach(l => plate(l, -.055, .03, pave));
  const river = new T.Mesh(new T.PlaneGeometry(far * 2, 24), water);
  river.rotation.x = -Math.PI / 2;
  river.position.set(8, -.42, 5);
  river.receiveShadow = true;
  scene.add(river);

  const fixed = new T.Group();
  const top = make('#fffaf0', { roughness: .65 });
  for (const cell of cells) {
    const { x, y: z } = cell;
    put(fixed, box(.93, .11, .93, top, .04), x, .025, z);
    if (cell.type === 'road') {
      put(fixed, box(1.02, .14, 1.02, deck), x, -.05, z);
      for (const s of [-1, 1]) {
        put(fixed, box(.05, .06, 1.02, white), x + s * .49, .27, z);
        for (let i = -2; i < 3; i++) put(fixed, box(.05, .2, .05, white), x + s * .49, .15, z + i * .22);
        put(fixed, tube(.13, .17, .5, bank, 10), x + s * .3, -.3, z);
      }
    }
    const spot = cell.plot || cell.site;
    if (spot) put(fixed, box(.96, .06, .96, pave), spot[0], .02, spot[1]);
  }
  const lampPost = (x, z) => {
    put(fixed, tube(.012, .018, .5, dark, 5), x, .25, z);
    put(fixed, ball(.05, lampGlow, 1, 1, 1, 8), x, .52, z);
    lamps.push([x, z, .85]);
  };
  const lampGlow = make('#fff6d8', { night: 2.4, glow: '#ffdf9a' });
  cells.forEach((cell, i) => {
    if (i % 5 === 0 && cell.type !== 'road' && onLand(cell.x + .56, cell.y + .52)) lampPost(cell.x + .56, cell.y + .52);
    if (i % 9 === 1 && onLand(cell.x + .66, cell.y + .1) && !taken.has((cell.x + 1) + ',' + cell.y)) city.tree(fixed, cell.x + .66, cell.y + .1, .62);
  });
  city.landmarks(fixed);
  // 地图里的空地零星种几棵树，地图外只留草地和江水，不再盖房。
  for (let x = 0; x <= 16; x++) {
    for (let z = 0; z <= 10; z++) {
      if (taken.has(x + ',' + z) || !onLand(x, z) || city.reserved.some(([a, b]) => Math.hypot(a - x, b - z) < 1.3)) continue;
      if (random() < .3) city.tree(fixed, x, z, .85);
    }
  }
  // 分块合并，画面外的块整块跳过。
  const blocks = new Map();
  fixed.updateMatrixWorld(true);
  for (const node of [...fixed.children]) {
    const key = Math.floor((node.position.x + 8) / 7) + ',' + Math.floor((node.position.z + 8) / 7);
    if (!blocks.has(key)) blocks.set(key, new T.Group());
    blocks.get(key).add(node);
  }
  blocks.forEach(block => scene.add(bake(block)));

  // ---- 成批的房子：同一种只存一份，改位置就行 ----
  function stock(build, limit) {
    const group = new T.Group();
    build(group);
    const parts = bake(group).children.map(({ geometry, material }) => {
      const mesh = new T.InstancedMesh(geometry, material, limit);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      scene.add(mesh);
      return mesh;
    });
    return list => parts.forEach(mesh => {
      mesh.count = Math.min(limit, list.length);
      for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, list[i]);
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
  const matrix = (x, y, z, sx = 1, sy = 1, sz = 1, turn = 0) => new T.Matrix4().compose(
    new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), turn), new T.Vector3(sx, Math.max(.001, sy), sz));
  const lots = city.levels.map(build => stock(build, 40));
  const shops = Object.fromEntries(Object.entries(city.sites).map(([key, [build]]) => [key, stock(build, 4)]));
  const poles = stock(g => put(g, tube(.016, .016, .55, city.materials.wood, 5), 0, .28, 0), 60);

  const colored = (geometry, count, options = {}) => {
    const mesh = new T.InstancedMesh(geometry, new T.MeshStandardMaterial({ roughness: .6, ...options }), count);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    return list => {
      mesh.count = list.length;
      list.forEach(([place, color], i) => {
        mesh.setMatrixAt(i, place);
        mesh.setColorAt(i, new T.Color(color));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
  };
  const cloths = colored(new T.BoxGeometry(.24, .15, .02), 60);
  const rims = colored(new T.BoxGeometry(.97, .1, .97), 71);
  const signs = new Map();
  function sign(text, color) {
    const key = text + color;
    if (!signs.has(key)) {
      const node = new T.Group();
      put(node, box(.66, .19, .05, new T.MeshStandardMaterial({ color, roughness: .6 })));
      const face = new T.Mesh(new T.PlaneGeometry(.62, .17), new T.MeshBasicMaterial({
        transparent: true, map: canvasTexture(256, 70, g => {
          g.fillStyle = '#fff';
          g.font = '900 56px "Microsoft YaHei","PingFang SC",sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(text, 128, 38);
        })
      }));
      put(node, face, 0, 0, .03);
      signs.set(key, node);
    }
    return signs.get(key).clone();
  }

  // ---- 格子上的字：71 格共用一张大图，变了才重画那一格 ----
  const columns = 9, unit = 224;
  const atlas = document.createElement('canvas');
  atlas.width = columns * unit;
  atlas.height = 8 * unit;
  const pen = atlas.getContext('2d');
  const ink = new T.CanvasTexture(atlas);
  ink.colorSpace = T.SRGBColorSpace;
  ink.anisotropy = 8;
  {
    const points = [], uvs = [], faces = [];
    cells.forEach((cell, i) => {
      const u = i % columns / columns, v = 1 - (Math.floor(i / columns) + 1) / 8;
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        points.push(cell.x - .465 + a * .93, .086, cell.y + .465 - b * .93);
        uvs.push(u + a / columns, v + b / 8);
      }
      const o = i * 4;
      faces.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    const material = new T.MeshStandardMaterial({ map: ink, transparent: true, roughness: .7, emissive: '#ffffff', emissiveMap: ink, emissiveIntensity: 0 });
    nightly.push([material, .3]);
    const node = new T.Mesh(geometry, material);
    node.receiveShadow = true;
    scene.add(node);
  }
  const icons = {
    go: ['起', '#e2553f'], event: ['?', '#4b9be0'], card: ['牌', '#d9649a'], ride: ['站', '#ef8a3c'], spa: ['泉', '#2fa8b8'],
    gate: ['坊', '#8a6fc0'], fork: ['桥', '#ef8a3c'], shop: ['购', '#e8893a'], garage: ['车', '#3f86c9'], stage: ['戏', '#c5405a'], clinic: ['医', '#d8392f'], jail: ['警', '#34508a'], biz: ['地', '#38a37f']
  };
  const written = [];
  function write(cell, i) {
    const owner = cell.own >= 0 && !game.dark ? game.P4[cell.own] : null;
    const shut = cell.g && game.closed(cell.g);
    const party = cell.g && (game.para === cell.g || game.para2 === cell.g);
    const price = cell.type === 'land' ? (shut ? '翻修中' : owner ? '租 ' + game.rent(cell) : '¥' + cell.price)
      : cell.type === 'biz' ? (cell.biz ? (cell.biz === 'inn' ? '按晚收钱' : '收 ' + game.ask4(cell)) : '¥' + cell.price) : '';
    const name = cell.biz ? game.trades()[cell.biz].name : cell.name;
    const key = [name, price, owner?.bg, party].join();
    if (written[i] === key) return false;
    written[i] = key;
    const x = i % columns * unit, y = Math.floor(i / columns) * unit;
    pen.clearRect(x, y, unit, unit);
    if (cell.type === 'road') return true;
    pen.save();
    pen.translate(x, y);
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    const font = size => { pen.font = '900 ' + size + 'px "Microsoft YaHei","PingFang SC",sans-serif'; };
    const round = (a, b, w, h, r, color) => {
      pen.fillStyle = color;
      pen.beginPath();
      pen.roundRect(a, b, w, h, r);
      pen.fill();
    };
    if (owner || party) round(8, 8, unit - 16, unit - 16, 18, party ? '#ffe49a' : owner.soft);
    if (cell.type === 'land') {
      round(10, 8, unit - 20, 38, 14, cell.c);
      pen.fillStyle = '#40342b';
      font(name.length > 3 ? 48 : 60);
      pen.fillText(name, unit / 2, 100);
      pen.fillStyle = shut ? '#857a70' : owner ? owner.bg : '#a0522d';
      font(48);
      pen.fillText(price, unit / 2, 170);
    } else {
      const [mark, color] = icons[cell.type];
      pen.fillStyle = color;
      pen.beginPath();
      pen.arc(unit / 2, price ? 66 : 84, price ? 46 : 58, 0, Math.PI * 2);
      pen.fill();
      pen.fillStyle = '#fff';
      font(price ? 54 : 68);
      pen.fillText(cell.type === 'ride' && !name.includes('站') ? '船' : mark, unit / 2, price ? 69 : 88);
      pen.fillStyle = '#40342b';
      font(name.length > 3 ? 42 : 46);
      pen.fillText(name, unit / 2, price ? 142 : 182);
      if (price) {
        pen.fillStyle = owner ? owner.bg : '#a0522d';
        font(40);
        pen.fillText(price, unit / 2, 190);
      }
    }
    pen.restore();
    return true;
  }

  // ---- 夜里的光：灯下和窗前各铺一片暖色 ----
  const pool = new T.MeshBasicMaterial({
    color: '#ffb35c', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending,
    map: canvasTexture(128, 128, g => {
      const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      fade.addColorStop(0, '#ffffff');
      fade.addColorStop(.4, '#7a7a7a');
      fade.addColorStop(1, '#000000');
      g.fillStyle = fade;
      g.fillRect(0, 0, 128, 128);
    })
  });
  const pools = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), pool, 180);
  pools.frustumCulled = false;
  pools.renderOrder = 2;
  scene.add(pools);

  // ---- 会动的 ----
  // 先用细模拍好头像和全身照，再捏棋盘上用的小人。
  const colors = game.P4.map(p => p.bg);
  const url = shot => shot.toDataURL();
  const faces = headshots(colors).map(shots => shots.map(url));
  minis(game, cities.fuzhou((color, { night, glow, ...rest } = {}) => new T.MeshStandardMaterial({ color, roughness: .5, envMapIntensity: .45, ...rest, ...(night ? { emissive: glow || color, emissiveIntensity: night * .5 } : {}) })));
  quality.k = .46;
  // 走一个周期（两步）前进多少格，按各人腿长和步子算，脚才不打滑。
  const strides = [.62, .58, .92, .9, .5, .86, .74, .76];
  game.gait = person => strides[person.i];
  const actors = new Map();
  function actor(person) {
    if (!actors.has(person.i)) {
      const node = new T.Group(), figure = new Figure(person.i, person.bg);
      node.scale.setScalar(person.i > 3 ? .33 : .37);
      node.add(figure.node);
      scene.add(node);
      actors.set(person.i, { node, figure, ride: 'foot', rides: {} });
    }
    return actors.get(person.i);
  }
  function move(person, x, y) {
    // 与平面版的走路逻辑一致：跟着路人、转身、步幅。
    if (person.kind && person.host < 0 && !person.going) {
      const cell = game.C[person.pos];
      person.x += (cell.x - person.x) * .08;
      person.y += (cell.y - person.y) * .08;
    }
    person.mv += ((person.going ? 1 : 0) - person.mv) * .22;
    if (!person.going) {
      const facing = Math.atan2(Math.sin(person.dir), Math.cos(person.dir));
      if (facing < -.05 || facing > 1.62) game.face2(person, facing < -.05 && facing > -2.36 ? 0 : Math.PI / 2, .09);
    }
    const it = actor(person), { node, figure } = it;
    const ride = person.ride ? game.mode(person) : 'foot';
    if (it.ride !== ride) {
      if (it.rides[it.ride]) it.rides[it.ride].node.visible = false;
      it.ride = ride;
      if (ride !== 'foot') {
        it.rides[ride] ||= makeRide(ride, person.bg);
        node.add(it.rides[ride].node);
        it.rides[ride].node.visible = true;
      }
      figure.node.position.set(...(ride === 'foot' ? [0, 0, 0] : it.rides[ride].seat(figure)));
    }
    const wheels = ride === 'foot' ? null : it.rides[ride];
    // 轮子要连着转，step 每满一圈会归零，这里把它接起来。
    it.rolled = (it.rolled || 0) + ((person.step - (it.last ?? person.step) + 1.5) % 1 - .5);
    it.last = person.step;
    wheels?.roll(it.rolled);
    const jolt = wheels ? Math.abs(Math.sin(it.rolled * 9)) * .012 * person.mv : 0;
    node.position.set(x, .085 + (person.z || 0) + jolt, y);
    node.rotation.set(0, Math.PI / 2 - person.dir, 0);
    figure.update({ t: E.t, step: wheels ? it.rolled : person.step, move: person.mv, ride, mood: person.mood || '', talk: !!person.say, gaze: .26, grips: wheels?.grips });
    if (person.i < 4 && it.feeling !== (person.mood || '')) {
      document.body.classList.remove('p' + person.i + it.feeling);
      it.feeling = person.mood || '';
      if (it.feeling) document.body.classList.add('p' + person.i + it.feeling);
    }
  }

  const ring = new T.Mesh(new T.TorusGeometry(.33, .035, 8, 36), make('#fff06a', { night: 1.6 }));
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);
  const treasure = {
    coin: g => { put(g, tube(.13, .13, .05, city.materials.gold, 18)).rotation.x = 1.1; },
    card: g => { put(g, box(.2, .28, .03, make('#5b8f88'), .01)).rotation.x = -.5; put(g, box(.14, .1, .035, white), 0, .04, .01).rotation.x = -.5; },
  };
  const loot = Object.fromEntries(Object.entries(treasure).map(([key, build]) => [key, stock(build, 12)]));
  const nails = stock(g => {
    for (let i = 0; i < 6; i++) put(g, new T.Mesh(new T.ConeGeometry(.03, .14, 5), dark), -.26 + i * 37 % 53 / 100, .07, -.2 + i * 23 % 41 / 100);
  }, 8);
  const carts = stock(g => {
    put(g, box(.6, .26, .3, city.materials.wood), 0, .26, 0);
    for (const x of [-.27, .27]) put(g, tube(.02, .02, .5, city.materials.wood, 5), x, .6, 0);
    put(g, box(.8, .06, .5, city.materials.red, .02), 0, .86, 0);
    put(g, ball(.1, white, 1.4, .5, 1.4, 12), 0, .42, .02);
  }, 4);
  const parade = stock(g => {
    put(g, tube(.015, .015, .8, city.materials.wood, 5), 0, .4, 0);
    put(g, ball(.17, city.materials.gold, 1, 1.15, 1, 14), 0, .9, 0);
    put(g, tube(.08, .08, .05, city.materials.red, 10), 0, 1.1, 0);
  }, 5);
  const fleet = [[3.4, 5.3, .15], [12.4, 5.4, -.2]];
  const boats = stock(city.boat, fleet.length);
  const boards = new T.Group();
  scene.add(boards);

  let built = '', lit = -1, frame = 0, shadowKey = '';
  function sync() {
    const { C } = game;
    let changed = false;
    C.forEach((cell, i) => { changed = write(cell, i) || changed; });
    if (changed) ink.needsUpdate = true;

    const key = C.map(c => [c.lv, c.own, c.biz, c.grow === 1 ? 1 : c.grow.toFixed(3), (c.dim || 0).toFixed(2), game.dark ? 1 : 0].join()).join('|');
    if (key !== built) {
      built = key;
      const rows = city.levels.map(() => []), bySite = Object.fromEntries(Object.keys(shops).map(k => [k, []]));
      const flags = [], flagCloth = [], edges = [], glows = lamps.map(([x, z, r]) => [x, z, r]);
      boards.clear();
      for (const c of C) {
        const owner = c.own >= 0 && !game.dark ? game.P4[c.own] : null;
        const spot = c.plot || c.site;
        // 挡住当前玩家的房子压矮，露出后面的人。
        const tall = Math.max(.02, c.grow) * (1 - (c.dim || 0) * .95);
        if (owner) edges.push([matrix(c.x, .02, c.y), owner.bg]);
        if (c.plot && c.lv) rows[c.lv - 1].push(matrix(spot[0], .05, spot[1], 1, tall, 1));
        const kind = c.site ? (c.type === 'biz' ? c.biz : c.type) : '';
        if (kind) {
          const big = c.type === 'biz' && c.lv > 1 ? 1.14 : 1;
          bySite[kind].push(matrix(spot[0], .05, spot[1], big, tall * big, big));
          const board = put(boards, sign(game.nameOf(c), city.sites[kind][1]), spot[0], .05 + tall * .62, spot[1] + .55);
          board.rotation.x = -.12;
        }
        if (owner && spot) {
          flags.push(matrix(spot[0] + .44, .04, spot[1] + .44));
          flagCloth.push([matrix(spot[0] + .32, .5, spot[1] + .44), owner.bg]);
        }
        if (spot && (c.lv || kind)) glows.push([spot[0], spot[1] + .5, 1.05]);
      }
      rows.forEach((list, i) => lots[i](list));
      for (const [k, list] of Object.entries(bySite)) shops[k](list);
      poles(flags);
      cloths(flagCloth);
      rims(edges);
      pools.count = Math.min(180, glows.length);
      glows.slice(0, 180).forEach(([x, z, r], i) => pools.setMatrixAt(i, matrix(x, .1, z, r, 1, r)));
      pools.instanceMatrix.needsUpdate = true;
      shadowKey = '';
    }

    const items = { coin: [], card: [] };
    for (const [i, kind] of Object.entries(game.items)) {
      items[kind]?.push(matrix(C[i].x + .27, .3 + Math.sin(E.t * 2 + +i) * .03, C[i].y + .05, 1, 1, 1, E.t * 1.3 + +i));
    }
    for (const kind of Object.keys(loot)) loot[kind](items[kind]);
    nails(Object.keys(game.nails).map(i => matrix(C[i].x, .085, C[i].y)));
    carts(Object.values(game.stalls).map(i => matrix(C[i].x, .085, C[i].y)));
    parade(Array.from({ length: 5 }, (_, n) => {
      const [x, y] = game.along(game.pr.at + (n - 2) * .5);
      return matrix(x, .09 + Math.abs(Math.sin(E.t * 3 + n)) * .05, y);
    }));
    boats(fleet.map(([x, z, turn], i) => matrix(x + Math.sin(E.t * .12 + i) * .3, -.42 + Math.sin(E.t * 1.3 + i) * .012, z, 1, 1, 1, turn)));

    // 当前的人走到楼后面，那栋楼变矮。
    const me = game.P4.find(p => p.on);
    const at = me && E.P(me.x + me.off[0], me.y + me.off[1], 0), depth = me && E.depth(me.x, me.y);
    for (const c of C) {
      const spot = c.lv > 0 && c.plot ? c.plot : c.site;
      if (!spot) continue;
      const q = me && E.P(spot[0], spot[1], 0);
      const hides = me && E.depth(spot[0], spot[1]) > depth && Math.abs(q[0] - at[0]) < E.S * .75 && q[1] > at[1] &&
        q[1] - at[1] < E.S * (c.site ? 1.75 : [0, 1, 1.4, 1.9, 2.2][c.lv]);
      const dim = (c.dim || 0) + ((hides ? .7 : 0) - (c.dim || 0)) * .16;
      c.dim = dim < .01 ? 0 : dim > .69 ? .7 : dim;
    }
  }

  function people() {
    lamp.value = .07 + E.night * .3;
    for (const { figure } of actors.values()) figure.face.material.emissiveIntensity = lamp.value;
    const gap = .5;
    for (const p of game.P4) {
      const mates = p.going ? [p] : game.P4.filter(q => !q.going && q.pos === p.pos);
      const i = mates.indexOf(p);
      const spread = [[[0, 0]], [[-gap, 0], [gap, 0]], [[-gap, -.1], [gap, -.1], [0, .22]], [[-.27, -.34], [.3, -.34], [-.68, .14], [.68, .14]]][mates.length - 1][i];
      const [x, y] = E.back(spread[0], spread[1]);
      p.off[0] += (x - p.off[0]) * .16;
      p.off[1] += (y - p.off[1]) * .16;
    }
    for (const n of game.npc) {
      const host = n.host >= 0 ? game.P4[n.host] : null;
      if (host) {
        const u = host.x + host.off[0] - Math.cos(host.dir) * .5, v = host.y + host.off[1] - Math.sin(host.dir) * .5;
        const d = Math.hypot(u - n.x, v - n.y), k = d > 3 ? 1 : .14;
        if (d > .02) game.face2(n, Math.atan2(v - n.y, u - n.x), .2);
        n.x += (u - n.x) * k;
        n.y += (v - n.y) * k;
        n.going = d > .06 ? 1 : 0;
        n.step = (n.step + Math.min(.06, d * k / game.gait(n))) % 1;
      }
      move(n, n.x, n.y);
    }
    for (const p of game.P4) move(p, p.x + p.off[0], p.y + p.off[1]);
    const me = game.P4.find(p => p.on);
    ring.visible = !!me;
    if (me) ring.position.set(me.x + me.off[0], .12, me.y + me.off[1]);
  }

  function sky() {
    const k = Math.round(Math.max(0, Math.min(1, E.night)) * 50) / 50;
    if (k === lit) return;
    lit = k;
    // 黄昏先变暖，再转成蓝色的夜。
    const dusk = Math.sin(Math.min(1, k * 1.15) * Math.PI), night = Math.max(0, k * 1.25 - .25);
    sun.color.copy(mixColor('#fff0d2', '#ff9a52', dusk * .75)).lerp(new T.Color('#5d74ea'), night);
    sun.intensity = 2.4 - dusk * .5 - night * 1.75;
    scene.environmentIntensity = .62 - night * .5;
    scene.background = mixColor('#cdeaf0', '#ffc79a', dusk * .7).lerp(new T.Color('#0c1030'), night);
    water.color.copy(mixColor(...city.ground.water, night));
    nightly.forEach(([material, power]) => { material.emissiveIntensity = power * Math.min(1, k * 1.3); });
    pool.opacity = .62 * night;
    shadowKey = '';
  }

  function look() {
    const { a: scale, e: left, f: up } = frameOf();
    const px = E.S * root2 * scale;
    const w = innerWidth, h = innerHeight;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
    // E.P(0,0) 在屏幕上的位置，就是相机正对的世界原点。
    const [ox, oy] = E.P(E.cam.x, E.cam.y, 0);
    const cx = left + ox * scale, cy = up + oy * scale;
    camera.left = -cx / px;
    camera.right = (w - cx) / px;
    camera.top = cy / px;
    camera.bottom = -(h - cy) / px;
    const [sx, sz, sy] = E.eye;
    camera.position.set(E.cam.x + sx * 50, sy * 50, E.cam.y + sz * 50);
    camera.lookAt(E.cam.x, 0, E.cam.y);
    camera.updateProjectionMatrix();
    // 阴影只管看得见的范围，按格取整，镜头平移时影子边缘不抖。
    const x = Math.round(E.cam.x), z = Math.round(E.cam.y), reach = Math.ceil(Math.hypot(w, h * 1.45) / px / 2) + 2;
    sun.position.set(x - 7, 13, z + 4.5);
    sun.target.position.set(x, 0, z);
    const key = [x, z, reach].join();
    if (key !== shadowKey) {
      shadowKey = key;
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 50 });
      sun.shadow.camera.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate = true;
    }
    if (frame++ % shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
  }
  // 跑不动的手机自动降清晰度，影子也少更新几次。
  let shadowEvery = 2, before = 0, slow = 0;
  function pace(now) {
    const gap = now - before;
    before = now;
    if (gap > 400 || document.hidden) return;
    slow = gap > 34 ? slow + 1 : Math.max(0, slow - .5);
    if (slow < 45) return;
    slow = 0;
    const ratio = renderer.getPixelRatio();
    shadowEvery = 4;
    if (ratio > 1) renderer.setPixelRatio(Math.max(1, ratio - .35));
  }
  // 画布多大就按多大取景；小地图平时收着，点“地图”才出来。
  function arrange() {
    const { W, H } = E;
    if (!W || game.auto) return;
    const tall = H > W;
    E.fix.bx = W / 2;
    E.fix.by = H * (tall ? .47 : .52);
    game.safe = tall ? [36, 150, W - 72, H * .42] : [150, 70, W - 330, H * .52];
    const w = Math.min(tall ? W - 24 : 300, 366);
    game.mapAt = game.mapOpen ? [tall ? (W - w) / 2 : W - w - 12, tall ? 108 : 62, w, w * .74] : [-9999, -9999, 190, 150];
  }
  function frameOf() {
    const board = document.querySelector('x-dc');
    const style = getComputedStyle(board);
    const m = new DOMMatrix(style.transform === 'none' ? undefined : style.transform);
    const box = board.getBoundingClientRect();
    return { a: m.a || 1, e: box.left, f: box.top };
  }

  // ---- 上层：名字、气泡、落点牌、骰子、小地图、小戏，沿用画板的 2D 画布 ----
  function bubble(g, p) {
    const size = E.S;
    const [x, y] = E.P(p.x + p.off[0], p.y + p.off[1], (game.mode(p) === 'foot' ? 1.2 : 1.36) + (p.z || 0));
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (p.say) {
      g.font = '800 ' + Math.max(13, size * .23) + 'px "Microsoft YaHei",sans-serif';
      const w = g.measureText(p.say).width + 22, h = Math.max(28, size * .42);
      g.fillStyle = '#fff';
      g.beginPath();
      g.roundRect(x - w / 2, y - h - 6, w, h, h / 2);
      g.moveTo(x - 6, y - 7);
      g.lineTo(x + 6, y - 7);
      g.lineTo(x, y + 2);
      g.fill();
      g.fillStyle = '#17304d';
      g.fillText(p.say, x, y - h / 2 - 5);
    } else if (p.on) {
      const yy = y + Math.sin(E.t * 4) * size * .04, s = size * .15;
      for (const [r, color] of [[s * 1.5, '#fff'], [s, p.bg]]) {
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(x - r, yy - r * 1.1);
        g.lineTo(x + r, yy - r * 1.1);
        g.lineTo(x, yy + r * .3);
        g.fill();
      }
    }
  }
  function overlay() {
    const g = E.g, { W, H, S } = E, C = game.C;
    g.clearRect(0, 0, W, H);
    const asking = game.pins.length > 0 || ['choose', 'pick'].includes(game.state.phase);
    game.veil += ((asking ? 1 : 0) - game.veil) * .14;
    const me = game.P4.find(p => p.on);
    if (game.veil > .02) {
      g.fillStyle = 'rgba(20,28,56,' + game.veil * .5 + ')';
      g.fillRect(0, 0, W, H);
      if (asking) {
        // 能选的格子和自己从暗幕里透出来。
        g.save();
        g.globalCompositeOperation = 'destination-out';
        for (const i of new Set(game.pins.map(n => n.tile))) {
          const { x, y } = C[i];
          g.beginPath();
          for (const [a, b] of [[-.48, -.48], [.48, -.48], [.48, .48], [-.48, .48]]) g.lineTo(...E.P(x + a, y + b, .09));
          g.fill();
        }
        if (me) {
          const [x, y] = E.P(me.x + me.off[0], me.y + me.off[1], .45);
          g.beginPath();
          g.ellipse(x, y, S * .52, S * .82, 0, 0, 7);
          g.fill();
        }
        g.restore();
      }
    }
    if (game.hot >= 0) {
      const { x, y } = C[game.hot];
      g.strokeStyle = '#fff06a';
      g.lineWidth = 4;
      g.lineJoin = 'round';
      g.globalAlpha = .65 + Math.sin(E.t * 5) * .3;
      g.beginPath();
      for (const [a, b] of [[-.48, -.48], [.48, -.48], [.48, .48], [-.48, .48]]) g.lineTo(...E.P(x + a, y + b, .09));
      g.closePath();
      g.stroke();
      g.globalAlpha = 1;
    }
    game.P4.forEach(p => { if (game.near2(E, p.x, p.y)) bubble(g, p); });
    if (game.fire) game.crackle(E, game.P4[game.fire.who]);
    game.boxes = [];
    const pins = [...game.pins].sort((a, b) => E.P(C[b.tile].x, C[b.tile].y, 0)[1] - E.P(C[a.tile].x, C[a.tile].y, 0)[1]).map(n => game.pinAt(E, n));
    pins.forEach(o => game.pin(E, o, 0));
    pins.forEach(o => game.pin(E, o, 1));

    const wet = Math.max(game.rain, game.day.id === 'rain' ? .3 : 0);
    if (wet > 0) {
      g.fillStyle = 'rgba(40,40,80,' + wet * .3 + ')';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(225,240,255,' + wet * .7 + ')';
      g.lineWidth = 1.6;
      g.beginPath();
      for (let i = 0; i < 150; i++) {
        const x = (i * 97 + E.t * 900) % (W + 200) - 100, y = (i * 53 + E.t * 1300) % (H + 80) - 40;
        g.moveTo(x, y);
        g.lineTo(x - 11, y + 26);
      }
      g.stroke();
    }
    game.pops = game.pops.filter(p => E.now - p.t < 1.6);
    for (const p of game.pops) {
      const a = (E.now - p.t) / 1.6;
      p.lift = Math.max(p.lift || 0, p.who.say ? 1.95 : 1.35);
      const [x, y] = E.P(p.x, p.y, p.lift + a * .3 + p.slot * .42), size = Math.max(18, S * .42) * (a < .12 ? .6 + a * 3.3 : 1);
      g.globalAlpha = a > .7 ? (1 - a) / .3 : 1;
      g.font = '900 ' + size + 'px "Microsoft YaHei",sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.strokeStyle = '#fff';
      g.lineWidth = size * .26;
      g.strokeText(p.s, x, y);
      g.fillStyle = p.c;
      g.fillText(p.s, x, y);
      g.globalAlpha = 1;
    }
    if (game.mapOpen !== false && game.mapAt[0] > -999 && !game.race && !game.sky && !game.pot) game.minimap(E);
    if (game.dice) {
      const { v, k, a } = game.dice, { still, rolling } = pictures();
      const size = Math.min(92, Math.min(W, H) * .22), cx = W / 2, cy = Math.min(H - size, E.fix.by + E.base * (H > W ? 1.75 : 1.5));
      g.globalAlpha = a;
      v.forEach((value, i) => {
        const t = Math.min(1, k * (1 + i * .06)), left = (1 - t) ** 3;
        const x = cx + (i - (v.length - 1) / 2) * size * .92 - left * size * 2;
        const y = cy - Math.abs(Math.sin(t * Math.PI * 2.6)) * (1 - t) * size * 1.2;
        g.fillStyle = 'rgba(20,28,56,.25)';
        g.beginPath();
        g.ellipse(x, cy + size * .36, size * .36, size * .13, 0, 0, 7);
        g.fill();
        g.drawImage(t < .82 ? rolling[(Math.floor(t * 17) + i * 2) % 6] : still[value], x - size / 2, y - size / 2, size, size);
      });
      g.globalAlpha = 1;
    }
    if (game.race) game.paintRace(E);
    if (game.sky) game.paintSkyGame(E);
    if (game.pot) game.paintPot(E);
  }

  // 镜头拉近一点，人和招牌看得清。
  if (!game.auto) {
    game.zoom *= 1.34;
    E.base = E.fix.s = E.cam.s = E.aim.s = game.zoom;
  }
  const skin = (url, bg) => `background:url(${url}) center 40%/104% ${bg}!important`;
  document.head.insertAdjacentHTML('beforeend', '<style>' + colors.map((bg, i) =>
    `.city3d .who:nth-child(${i + 1}) .coin{${skin(faces[i][0], bg)}}` +
    ['happy', 'sad'].map((mood, k) => `.p${i}${mood} .who:nth-child(${i + 1}) .coin{${skin(faces[i][k + 1], bg)}}`).join('') +
    `.p${i}shock .who:nth-child(${i + 1}) .coin{${skin(faces[i][2], bg)}}` +
    `.city3d :is(.over, .folk) .coin[style*="${bg}"]{${skin(faces[i][0], bg)};color:transparent!important}`).join('') + '</style>');
  // 捞鱼丸时记分用的头像
  game.heads = faces.map(([src]) => Object.assign(new Image(), { src }));
  // 开场介绍和收市的赢家，用到时才拍，拍时用细模。
  const stars = new Map();
  game.star = (i, mood) => {
    if (!stars.has(i + mood)) {
      const { k } = quality;
      quality.k = 1;
      stars.set(i + mood, url(fullshot(i, colors[i], mood)));
      quality.k = k;
    }
    return stars.get(i + mood);
  };
  game.fx = sound;
  game.quiet = isMuted;
  game.mute = () => {
    toggle();
    game.setState({});
  };
  // 选项卡配图：先看是不是人，再按字面找物件或牌面插画。
  const drawings = game.art();
  const drawn = new Map();
  const drawing = id => {
    if (!drawn.has(id)) {
      const paths = drawings[id].map(p => `<path d="${p[0]}" fill="${p[1]}" stroke="${p[2]}" stroke-width="${p[3]}" opacity="${p[4]}" ${p[5] ? `transform="${p[5]}"` : ''} stroke-linejoin="round" ${p[6] ? 'stroke-linecap="round"' : ''} ${p[7] ? 'fill-rule="evenodd"' : ''}/>`).join('');
      drawn.set(id, 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">' + paths + '</svg>'));
    }
    return drawn.get(id);
  };
  const models = pictures().icons;
  const pairs = [
    [/自行车/, 'bike'], [/张牌|拿牌/, 'cards'], [/^\d+ 块|强买|不花钱/, 'coins'], [/扩建|加盖/, 'house'], [/赏/, 'chest'], [/码头|港|走台江/, 'boat'],
    [/站$/, 'train'], [/过江心/, 'lantern'], [/石头/, '@rock'], [/剪刀/, '@scissors'], [/^布$/, '@paper'], [/加固/, '@umbrella'],
    [/赌一把/, '@typhoon'], [/漆器/, '@work'], [/纸伞/, '@umbrella'], [/花茶/, '@tea'], [/客栈/, '@night'], [/车马行/, '@bike'], [/戏园/, '@duel'], [/茶楼/, '@tea']
  ];
  game.picture = option => {
    const person = game.P4?.findIndex(p => option.k === p.name || option.k === p.ch);
    if (person >= 0) return faces[person][0];
    const found = pairs.find(([words]) => words.test(option.k));
    return !found ? '' : found[1][0] === '@' ? drawing(found[1].slice(1)) : models[found[1]];
  };
  game.mapOpen = false;
  game.far4 = false;
  game.paintCity = () => {
    pace(performance.now());
    arrange();
    people();
    sync();
    sky();
    look();
    renderer.render(scene, camera);
    overlay();
  };
  game.city3d = { renderer, scene, camera };
  game.sync();
}

// 画板自己启动好之后再接管。
(function wait() {
  if (window.__c?.E?.cam && window.__c.P4) start(window.__c);
  else setTimeout(wait, 60);
})();
