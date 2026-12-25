import {
  T, box, ball, tube, put, paint, glow, bake, canvasTexture, makeRenderer, environment, pictures, heroes
} from './toy.js';
import { maps, placer } from './maps.mjs';
import { themes, reseed } from './scenes.js';

export { heroes, pictures };
export const sides = ['蓝', '绿', '红', '黄'];
export const inks = ['#fff', '#fff', '#fff', '#3d2a00'];
export const colorsOf = key => themes[key].colors;

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const smooth = t => t * t * (3 - 2 * t);

export class Board {
  constructor({ canvas, frame, die, seat, map, onPick, onEvent }) {
    this.tell = onEvent;
    this.map = maps[map];
    this.theme = themes[map];
    this.frame = frame;
    this.canvas = canvas;
    this.die = die;
    // 自己永远坐在左下角，大屏保持原方向。
    this.spin = seat < 0 ? 0 : (6 - seat) % 4;
    this.place = placer(this.map, this.spin);
    this.tweens = new Set();
    this.hot = [];
    this.marks = [];
    this.spinners = [];
    this.focused = null;
    this.dead = false;
    this.buildScene();
    this.resize = () => this.fit();
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(frame);
    addEventListener('resize', this.resize);
    this.click = event => {
      if (!this.hot.length || event.target.closest('button, a, dialog')) return;
      let near = Math.max(26, this.cellSize * .8), picked;
      for (const { n, points } of this.hot) {
        for (const point of points) {
          const [x, y] = this.project(point);
          const d = Math.hypot(event.clientX - x, event.clientY - y);
          if (d < near) [near, picked] = [d, n];
        }
      }
      if (picked !== undefined) onPick(picked);
    };
    addEventListener('click', this.click);
    this.fit();
    this.loop = now => {
      if (this.dead) return;
      requestAnimationFrame(this.loop);
      const dt = Math.min(50, now - (this.last || now));
      this.last = now;
      this.step(dt, now);
    };
    requestAnimationFrame(this.loop);
  }

  world([x, y], h = 0) { return new T.Vector3(x - this.map.n / 2, h, y - this.map.n / 2); }
  spot(seat, progress, plane) { return this.world(this.place.at(seat, progress, plane), progress < 0 ? .5 : progress === 0 ? .22 : .29); }

  buildScene() {
    const { map, theme } = this;
    const renderer = this.renderer = makeRenderer(this.canvas);
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    const scene = this.scene = new T.Scene();
    scene.environment = environment(renderer);
    scene.environmentIntensity = theme.ambient;
    scene.background = canvasTexture(4, 256, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h);
      theme.sky.forEach((c, i) => sky.addColorStop(i, c));
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
    });
    const sun = new T.DirectionalLight(...theme.sun);
    const reach = map.n * .85;
    sun.position.set(-map.n * .6, map.n * 1.25, map.n * .5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: map.n * 3 });
    sun.shadow.normalBias = .03;
    sun.shadow.radius = 3;
    sun.layers.enableAll();
    scene.add(sun);
    this.camera = new T.PerspectiveCamera(28, 1, 1, 200);

    reseed();
    this.lines = [];
    const fixed = new T.Group();
    const kit = theme.build(map.n);
    this.colors = theme.colors.map(c => paint(c));
    // 公共跑道的颜色往底色里压，终点道保持鲜艳，棋子才跳得出来。
    const surface = theme.dark ? theme.colors.map(c => glow(c, .5)) : this.colors;
    const soft = theme.colors.map(c => paint(new T.Color(c).lerp(new T.Color(theme.quiet), theme.dark ? .5 : .56), { roughness: .8 }));
    const white = theme.dark ? glow('#ffffff', .8) : paint('#ffffff');
    const plate = paint(theme.dark ? '#20255f' : '#fffaf0');
    const pad = paint(theme.dark ? '#151943' : '#e9dfcd', { roughness: .9 });
    kit.base(fixed);
    const taken = new Set();
    const fill = ([x, y]) => taken.add(Math.floor(x) + ',' + Math.floor(y));
    this.place.ring.forEach((cell, i) => {
      fill(cell);
      const at = this.world(cell);
      kit.tile(fixed, at.x, at.z, soft[i % 4]);
    });
    const turn = seat => -(seat + this.spin) * Math.PI / 2;
    for (let seat = 0; seat < 4; seat++) {
      const color = this.colors[seat];
      for (let step = 1; step <= map.lane + 1; step++) {
        const cell = this.place.at(seat, map.entry + step);
        fill(cell);
        const at = this.world(cell);
        kit.tile(fixed, at.x, at.z, surface[seat]);
        if (step > map.lane) put(fixed, new T.Mesh(this.star(), white), at.x, .3, at.z).rotation.x = -Math.PI / 2;
        else put(fixed, new T.Mesh(new T.ConeGeometry(.2, .05, 3), white), at.x, .31, at.z).rotation.y = turn(seat);
      }
      const [x, y, w, h] = map.yard;
      const corner = this.place.own([x, y], seat), far = this.place.own([x + w, y + h], seat);
      for (let i = Math.floor(Math.min(corner[0], far[0])); i < Math.max(corner[0], far[0]); i++) {
        for (let j = Math.floor(Math.min(corner[1], far[1])); j < Math.max(corner[1], far[1]); j++) taken.add(i + ',' + j);
      }
      const middle = this.world([(corner[0] + far[0]) / 2, (corner[1] + far[1]) / 2]);
      put(fixed, box(w, .62, h, color, .3), middle.x, .12, middle.z);
      put(fixed, box(w - .34, .1, h - .34, plate, .04), middle.x, .42, middle.z);
      map.pads.forEach((_, n) => {
        const at = this.world(this.place.at(seat, -1, n));
        put(fixed, tube(.48, .48, .04, pad, 24), at.x, .47, at.z);
      });
      const start = this.place.at(seat, 0);
      fill(start);
      const at = this.world(start);
      const raised = [x, y].every((v, i) => map.start[i] > v && map.start[i] < v + [w, h][i]);
      put(fixed, tube(.46, .5, .2, soft[seat], 24), at.x, raised ? .44 : .08, at.z);
      this.startHeight = raised ? .57 : .22;
      const lines = new T.Group();
      for (const jump of map.jumps) this.arc(lines, fixed, seat, jump, theme.dark ? glow(theme.colors[seat], 1.2) : color);
      this.lines.push(bake(lines));
      scene.add(this.lines[seat]);
    }
    // 剩下的空地：四个方向各留一块大的给水塘，其余零散种点东西。
    const free = (x, y) => x >= 0 && y >= 0 && x < map.n && y < map.n && !taken.has(x + ',' + y);
    const square = (x, y) => [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]];
    const blocks = [], cells = [];
    for (let k = 0; map.key === 'island' && k < 4; k++) {
      const [u, v] = this.place.own([map.n * .66, map.n * .22], k);
      let best, near = 9;
      for (let y = 0; y < map.n; y++) {
        for (let x = 0; x < map.n; x++) {
          const d = Math.hypot(x + 1 - u, y + 1 - v);
          if (d < near && square(x, y).every(([a, b]) => free(a, b))) [near, best] = [d, [x, y]];
        }
      }
      if (!best) continue;
      square(...best).forEach(cell => taken.add(cell.join()));
      blocks.push([best[0] + 1 - map.n / 2, best[1] + 1 - map.n / 2]);
    }
    for (let y = 0; y < map.n; y++) {
      for (let x = 0; x < map.n; x++) if (free(x, y)) cells.push([x + .5 - map.n / 2, y + .5 - map.n / 2]);
    }
    kit.scenery(fixed, cells, blocks);
    scene.add(bake(fixed));

    // 会动的东西
    this.fleet = [];
    for (let seat = 0; seat < 4; seat++) {
      const model = this.plane(seat);
      for (let n = 0; n < 4; n++) {
        const node = model.clone();
        scene.add(node);
        this.fleet.push({ seat, n, s: -1, node });
      }
    }
    const halo = theme.dark ? glow('#fff06a', 2) : glow('#fff06a', .7);
    this.halos = Array.from({ length: 4 }, () => this.hidden(new T.Mesh(new T.TorusGeometry(.6, .07, 10, 36), halo)));
    this.halos.forEach(h => { h.rotation.x = Math.PI / 2; });
    this.dots = Array.from({ length: 14 }, () => this.hidden(new T.Mesh(new T.SphereGeometry(.15, 10, 8), new T.MeshBasicMaterial())));
    this.tags = Array.from({ length: 8 }, () => this.hidden(new T.Sprite(new T.SpriteMaterial({ depthTest: false }))));
    this.lamp = this.hidden(new T.Mesh(new T.BoxGeometry(1, .08, 1), halo));
    this.shade = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ color: theme.veil, transparent: true, opacity: .34, depthTest: false }));
    this.shadeScene = new T.Scene().add(this.shade);
    this.flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.paper = new T.InstancedMesh(new T.BoxGeometry(.16, .02, .09), new T.MeshBasicMaterial(), 140);
    this.paper.count = 0;
    this.paper.frustumCulled = false;
    this.bits = [];
    scene.add(this.paper);
  }

  hidden(node) {
    node.visible = false;
    this.scene.add(node);
    return node;
  }

  star() {
    const shape = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? .15 : .33, a = i * Math.PI / 5 + Math.PI / 2;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    return new T.ExtrudeGeometry(shape, { depth: .09, bevelEnabled: false });
  }

  // 航线：一串虚线从起点拱过去，尾端带箭头。起点格上常驻一个小圆环，提示这里能起跳。
  arc(group, fixed, seat, [from, to], material) {
    const a = this.spot(seat, from), b = this.spot(seat, to);
    const point = t => a.clone().lerp(b, t).setY(.35 + Math.sin(t * Math.PI) * 1.1);
    const count = Math.round(a.distanceTo(b) * 2);
    for (let i = 1; i < count; i++) {
      const t = i / count, at = point(t);
      const dash = put(group, box(.11, .05, .26, material), at.x, at.y, at.z);
      dash.lookAt(point(t + .01));
      dash.castShadow = false;
    }
    const tip = put(group, new T.Mesh(new T.ConeGeometry(.19, .42, 12), material), b.x, .62, b.z);
    tip.rotation.x = Math.PI;
    const ring = put(fixed, new T.Mesh(new T.TorusGeometry(.24, .05, 8, 24), material), a.x, .31, a.z);
    ring.rotation.x = Math.PI / 2;
  }

  // 棋子：一枚厚圆牌，白边、自家颜色的面、白色飞机。直径正好一格，缩到手机上也认得出。
  plane(seat) {
    const group = new T.Group(), color = this.theme.colors[seat];
    const white = paint('#ffffff', { emissive: '#ffffff', emissiveIntensity: this.theme.dark ? .55 : .12 });
    const face = paint(color, { emissive: color, emissiveIntensity: this.theme.dark ? .55 : .12 });
    const mark = seat === 3 ? paint('#4a3000') : white;
    put(group, tube(.5, .5, .2, white, 32), 0, .1, 0);
    put(group, tube(.42, .42, .06, face, 32), 0, .2, 0);
    const half = [[.36, 0], [.33, .055], [.2, .075], [.09, .075], [-.08, .33], [-.18, .33], [-.08, .075], [-.22, .07], [-.29, .165], [-.36, .165], [-.31, 0]];
    const outline = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])];
    const shape = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(outline.map(p => new T.Vector2(...p))), { depth: .07, bevelEnabled: false }), mark);
    shape.rotation.x = -Math.PI / 2;
    shape.castShadow = true;
    put(group, shape, 0, .22, 0);
    return bake(group);
  }

  tag(sprite, number, color, ink) {
    sprite.material.map?.dispose();
    sprite.material.map = canvasTexture(128, 128, g => {
      g.beginPath();
      g.arc(64, 64, 60, 0, Math.PI * 2);
      g.fillStyle = '#fff';
      g.fill();
      g.beginPath();
      g.arc(64, 64, 50, 0, Math.PI * 2);
      g.fillStyle = color;
      g.fill();
      g.fillStyle = ink;
      g.font = '900 72px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(number, 64, 69);
    });
    sprite.material.needsUpdate = true;
  }

  // 相机按空出来的那块方框取景，其余地方也照常画出风景。
  fit() {
    if (this.dead) return;
    const W = innerWidth, H = innerHeight, rect = this.frame.getBoundingClientRect();
    if (!rect.width) return;
    this.renderer.setSize(W, H, false);
    const { camera } = this, half = this.map.n / 2 + .25;
    camera.aspect = W / H;
    camera.clearViewOffset();
    const direction = new T.Vector3(0, 1, this.theme.tilt).normalize();
    const corners = [[-half, half], [half, half], [half, -half], [-half, -half]].map(([x, z]) => new T.Vector3(x, 0, z));
    const bounds = d => {
      camera.position.copy(direction).multiplyScalar(d);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      const points = corners.map(p => p.clone().project(camera));
      const xs = points.map(p => (p.x + 1) / 2 * W), ys = points.map(p => (1 - p.y) / 2 * H);
      return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
    };
    let near = 8, far = 400;
    for (let i = 0; i < 24; i++) {
      const d = (near + far) / 2, q = bounds(d);
      if (q.r - q.l > rect.width || q.b - q.t > rect.height) near = d;
      else far = d;
    }
    const q = bounds(far);
    camera.far = far + 120;
    camera.setViewOffset(W, H, (q.l + q.r) / 2 - rect.left - rect.width / 2, (q.t + q.b) / 2 - rect.top - rect.height / 2, W, H);
    camera.updateProjectionMatrix();
    this.cellSize = (q.r - q.l) / this.map.n;
    this.dirty = this.shadows = true;
  }

  project(point) {
    const p = point.clone().project(this.camera);
    return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight];
  }

  tween(ms, fn) {
    if (reduced.matches) {
      fn(1);
      this.dirty = this.shadows = true;
      return Promise.resolve();
    }
    return new Promise(done => this.tweens.add({ ms, fn, done, age: 0 }));
  }
  wait(ms) { return new Promise(done => this.tweens.add({ ms, fn() {}, done, age: 0, quiet: true })); }

  step(dt, now) {
    for (const tween of [...this.tweens]) {
      tween.age += dt;
      const t = Math.min(1, tween.age / tween.ms);
      tween.fn(t);
      if (!tween.quiet) this.dirty = this.shadows = true;
      if (t === 1) {
        this.tweens.delete(tween);
        tween.done();
      }
    }
    if (this.hot.length && !reduced.matches) {
      const size = 1 + Math.sin(now / 160) * .09;
      this.halos.forEach(h => h.scale.set(size, size, 1));
      this.dirty = true;
    }
    if (this.bits.length) this.flutter(dt / 1000);
    if (!this.dirty) return;
    this.dirty = false;
    const { renderer, camera } = this;
    renderer.shadowMap.needsUpdate = this.shadows;
    this.shadows = false;
    camera.layers.set(0);
    renderer.clear();
    renderer.render(this.scene, camera);
    if (this.hot.length) {
      // 其余压暗，能走的飞机和落点再画一遍。
      renderer.render(this.shadeScene, this.flat);
      renderer.clearDepth();
      camera.layers.set(1);
      const { background } = this.scene;
      this.scene.background = null;
      renderer.render(this.scene, camera);
      this.scene.background = background;
    }
  }

  flutter(dt) {
    const matrix = new T.Matrix4(), rotation = new T.Quaternion(), one = new T.Vector3(1, 1, 1), color = new T.Color();
    this.bits = this.bits.filter(bit => (bit.life -= dt) > 0);
    this.bits.forEach((bit, i) => {
      bit.speed.y -= 9 * dt;
      bit.at.addScaledVector(bit.speed, dt);
      bit.turn += bit.spin * dt;
      rotation.setFromEuler(new T.Euler(bit.turn, bit.turn * .7, bit.turn * 1.3));
      this.paper.setMatrixAt(i, matrix.compose(bit.at, rotation, one));
      this.paper.setColorAt(i, color.set(bit.color));
    });
    this.paper.count = this.bits.length;
    this.paper.instanceMatrix.needsUpdate = true;
    if (this.paper.instanceColor) this.paper.instanceColor.needsUpdate = true;
    this.dirty = true;
  }
  shed(at, seat, count, power = 1) {
    if (reduced.matches) return;
    for (let i = 0; i < count && this.bits.length < 140; i++) {
      const a = Math.random() * 6.28, v = (.6 + Math.random() * 2) * power;
      this.bits.push({
        at: at.clone(), speed: new T.Vector3(Math.cos(a) * v, 2 + Math.random() * 3 * power, Math.sin(a) * v),
        turn: a, spin: (Math.random() - .5) * 14, life: .7 + Math.random() * .7,
        color: Math.random() < .6 ? this.theme.colors[seat] : '#fff06a'
      });
    }
  }

  heading(seat, progress) {
    if (progress < 0 || progress >= this.map.home) return -Math.PI - (seat + this.spin) * Math.PI / 2;
    const a = this.spot(seat, progress), b = this.spot(seat, progress + 1);
    return -Math.atan2(b.z - a.z, b.x - a.x);
  }
  resting(plane) {
    const { map } = this, home = plane.s >= map.home;
    const at = this.spot(plane.seat, home ? -1 : plane.s, plane.n);
    if (plane.s === 0) at.y = this.startHeight;
    let size = .96;
    if (plane.s >= 0 && !home) {
      const mates = this.fleet.filter(p => p.seat === plane.seat && p.s === plane.s);
      if (mates.length > 1) {
        const i = mates.indexOf(plane);
        size *= .62;
        at.x += i % 2 ? .21 : -.21;
        at.z += mates.length > 2 ? (i > 1 ? .21 : -.21) : (i ? .12 : -.12);
      }
    }
    return { at, size, yaw: this.heading(plane.seat, plane.s) };
  }
  park(plane) {
    const { at, size, yaw } = this.resting(plane);
    plane.node.position.copy(at);
    plane.node.scale.setScalar(size);
    plane.node.rotation.set(0, yaw, 0);
    // 到家的飞机绕圈停好，换成金色光环标记。
    plane.node.visible = true;
  }

  show(game, options = []) {
    for (const plane of this.fleet) plane.s = game.planes[plane.seat][plane.n];
    this.fleet.forEach(plane => this.park(plane));
    this.home(game);
    this.setTurn(game.winner === null ? game.turn : -1);
    const color = this.theme.colors[game.turn], ink = inks[game.turn];
    this.tags.forEach(tag => { tag.visible = false; });
    this.halos.forEach(h => { h.visible = false; });
    this.fleet.forEach(plane => plane.node.traverse(node => node.layers.set(0)));
    this.hot = options.map((move, i) => {
      const plane = this.fleet.find(p => p.seat === game.turn && p.n === move.plane);
      plane.node.traverse(node => node.layers.enable(1));
      const from = plane.node.position.clone();
      const to = this.spot(game.turn, move.end >= this.map.home ? this.map.home : move.end);
      const halo = this.halos[i], a = this.tags[i * 2], b = this.tags[i * 2 + 1];
      halo.position.copy(from).setY(from.y + .06);
      const size = this.map.n === 10 ? .66 : .82;
      for (const [tag, at, lift] of [[a, from, .75], [b, to, .3]]) {
        this.tag(tag, move.plane + 1, color, ink);
        tag.position.copy(at).setY(at.y + lift);
        tag.scale.setScalar(size);
        // 飞机自己的编号挂在右上角，露出棋子的颜色和朝向。
        if (tag === a) {
          tag.position.x += .42;
          tag.position.z -= .42;
          tag.scale.setScalar(size * .66);
        }
      }
      for (const node of [halo, a, b]) {
        node.visible = true;
        node.layers.set(1);
      }
      return { n: move.plane, seat: game.turn, from: plane.s, move, points: [from, to, a.position.clone()] };
    });
    this.focus = null;
    this.dirty = this.shadows = true;
  }

  home(game) {
    this.crowns ||= Array.from({ length: 16 }, (_, i) => {
      const crown = this.hidden(new T.Mesh(this.star(), glow('#ffcf33', .5)));
      crown.rotation.x = -Math.PI / 5;
      const at = this.spot(Math.floor(i / 4), -1, i % 4);
      crown.position.copy(at).setY(1.05);
      crown.scale.setScalar(1.1);
      return crown;
    });
    game.planes.flat().forEach((s, i) => { this.crowns[i].visible = s >= this.map.home; });
  }

  setTurn(seat) {
    this.lamp.visible = seat >= 0;
    this.lines.forEach((line, k) => { line.visible = k === seat; });
    if (seat < 0) return;
    const [x, y, w, h] = this.map.yard;
    const a = this.world(this.place.own([x, y], seat)), b = this.world(this.place.own([x + w, y + h], seat));
    this.lamp.position.copy(a).lerp(b, .5).setY(.04);
    this.lamp.scale.set(w + .3, 1, h + .3);
    this.dirty = true;
  }

  // 指着某个走法时，亮出它一路经过的格子。
  get focus() { return this.focused; }
  set focus(n) {
    this.focused = n;
    this.dots.forEach(dot => { dot.visible = false; });
    const pick = this.hot.find(h => h.n === n);
    if (pick) {
      const path = [];
      for (let step = Math.max(0, pick.from + 1); step < pick.move.stops[0]; step++) path.push(this.spot(pick.seat, step));
      pick.move.stops.slice(0, -1).forEach(stop => path.push(this.spot(pick.seat, stop)));
      path.slice(0, this.dots.length).forEach((at, i) => {
        const dot = this.dots[i];
        dot.position.copy(at).setY(at.y + .12);
        dot.material.color.set(this.theme.colors[pick.seat]).lerp(new T.Color('#fff'), .35);
        dot.visible = true;
        dot.layers.set(1);
      });
    }
    this.hot.forEach((h, i) => {
      const size = this.map.n === 10 ? .66 : .82;
      this.tags[i * 2 + 1].scale.setScalar(h.n === n ? size * 1.35 : size);
    });
    this.dirty = true;
  }

  drawDie(value, progress = 1) {
    const g = this.die.getContext('2d'), { still, rolling } = pictures();
    const left = 1 - progress;
    const face = progress < .82 ? rolling[Math.floor(progress * 16) % 6] : still[value];
    g.clearRect(0, 0, 240, 240);
    g.drawImage(face, 10, 10 - Math.abs(Math.sin(progress * Math.PI * 2.5)) * left * 40, 220, 220);
  }
  async throwDie(value) {
    this.tell('dice');
    await this.tween(560, t => this.drawDie(value, t));
    this.drawDie(value);
  }

  async fly(plane, to, ms, high, spin = 0) {
    const { node } = plane, from = node.position.clone(), yaw = node.rotation.y, size = node.scale.x;
    let turn = -Math.atan2(to.z - from.z, to.x - from.x) - yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    await this.tween(ms, t => {
      const e = high > .6 ? smooth(t) : t;
      node.position.lerpVectors(from, to, e);
      node.position.y += Math.sin(t * Math.PI) * high;
      node.rotation.set(spin * Math.sin(t * Math.PI * 2) * .5, yaw + turn * Math.min(1, t * 2.5) + spin * smooth(t) * 6.28, high > .6 ? Math.cos(t * Math.PI) * .35 : 0);
      node.scale.setScalar(size + (.96 - size) * t + Math.sin(t * Math.PI) * high * .06);
    });
  }

  async animate({ seat, move }) {
    this.hot = [];
    this.halos.forEach(h => { h.visible = false; });
    this.tags.forEach(tag => { tag.visible = false; });
    this.focus = null;
    this.setTurn(seat);
    const { map } = this;
    const plane = this.fleet.find(p => p.seat === seat && p.n === move.plane);
    const hits = move.hits.map(h => this.fleet.find(p => p.seat === h.seat && p.n === h.plane));
    const land = s => {
      const at = this.spot(seat, s);
      if (s === 0) at.y = this.startHeight;
      return at;
    };
    if (plane.s < 0) {
      this.tell('takeoff');
      await this.fly(plane, land(0), 480, 1.4);
      plane.s = 0;
      this.shed(plane.node.position, seat, 10);
    }
    for (const [i, stop] of move.stops.entries()) {
      if (plane.s === stop) continue;
      if (i === 0) {
        let step = 0;
        while (plane.s !== stop) {
          plane.s += Math.sign(stop - plane.s);
          this.tell('hop', step++);
          await this.fly(plane, land(plane.s), 95, .3);
        }
      } else {
        await this.wait(80);
        const line = map.jumps.some(([a, b]) => a === plane.s && b === stop);
        // 退回来的步数一格一格走，其余是跳。
        if (stop < plane.s) {
          let step = 6;
          while (plane.s !== stop) {
            this.tell('hop', step--);
            await this.fly(plane, land(--plane.s), 95, .3);
          }
        } else {
          plane.s = stop;
          this.tell(line ? 'fly' : 'jump');
          await this.fly(plane, land(stop), line ? 850 : 330, line ? 2.4 : 1);
        }
        this.shed(plane.node.position, seat, line ? 12 : 5);
      }
      const here = land(plane.s);
      for (const hit of hits) {
        if (hit.s < 0 || this.spot(hit.seat, hit.s).distanceTo(here) > .1) continue;
        this.tell('hit', hit.seat);
        this.shed(here, hit.seat, 16, 1.5);
        hit.s = -1;
        await this.fly(hit, this.spot(hit.seat, -1, hit.n), 720, 2.6, 1);
        this.park(hit);
      }
    }
    if (plane.s >= map.home) {
      this.tell('home');
      this.shed(plane.node.position, seat, 40, 1.8);
      await this.wait(300);
      await this.fly(plane, this.spot(seat, -1, plane.n), 560, 1.8);
    }
    this.fleet.filter(p => p.seat === seat).forEach(p => this.park(p));
    this.dirty = this.shadows = true;
  }

  async celebrate(seat) {
    const half = this.map.n / 2;
    for (let i = 0; i < 9 && !this.dead; i++) {
      this.shed(new T.Vector3((Math.random() - .5) * half * 1.6, 1, (Math.random() - .5) * half * 1.6), seat, 26, 2.2);
      await this.wait(300);
    }
  }

  stop() {
    this.dead = true;
    this.observer.disconnect();
    removeEventListener('resize', this.resize);
    removeEventListener('click', this.click);
    // 卡在半路的动画直接放行，等它们的人会发现棋盘已经换了。
    this.tweens.forEach(tween => tween.done());
    this.tweens.clear();
    this.scene.traverse(node => { node.geometry?.dispose(); });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
