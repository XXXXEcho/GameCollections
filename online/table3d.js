// 立体牌桌：桌面、灯光，还有桌上的每一张牌。
// 用法：place([{ id, face, x, z, ... }])。同一个 id 会从旧位置滑到新位置，新来的从 from 飞进来，没提到的收走。
import { T, box, put, paint, bake, canvasTexture, makeRenderer, environment } from './toy.js';
import * as faces from './faces.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const looks = {
  mahjong: { sky: ['#eaf3f0', '#c4dcd6'], felt: ['#4d8f84', '#396f67'], rim: '#e7c08c', edge: '#b98452', sun: '#fff6e6' },
  guandan: { sky: ['#edf0f6', '#c6cfe0'], felt: ['#5a76a3', '#435c86'], rim: '#dfb27c', edge: '#a8743f', sun: '#fff4e4' },
  bluff: { sky: ['#f7efe9', '#e2cdc4'], felt: ['#8a6485', '#684a66'], rim: '#e6b887', edge: '#a96f45', sun: '#fff0de' }
};
export const size = { mahjong: [.74, .98, .46], card: [.98, 1.37, .035] };

export class Table {
  constructor(canvas, frame, kind) {
    this.kind = kind;
    this.canvas = canvas;
    this.frame = frame;
    this.items = new Map();
    this.materials = new Map();
    this.shape = [10.6, 10.6];
    const look = looks[kind];
    const renderer = this.renderer = makeRenderer(canvas);
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const scene = this.scene = new T.Scene();
    scene.environment = environment(renderer);
    scene.environmentIntensity = .62;
    scene.background = canvasTexture(4, 256, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h);
      look.sky.forEach((c, i) => sky.addColorStop(i, c));
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
    });
    const sun = this.sun = new T.DirectionalLight(look.sun, 1.9);
    sun.position.set(-6, 15, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    sun.shadow.normalBias = .02;
    sun.shadow.radius = 4;
    scene.add(sun);
    this.camera = new T.PerspectiveCamera(26, 1, 1, 200);
    this.cloth = canvasTexture(512, 512, (g, w) => {
      const wash = g.createRadialGradient(w / 2, w / 2, 40, w / 2, w / 2, w * .72);
      look.felt.forEach((c, i) => wash.addColorStop(i, c));
      g.fillStyle = wash;
      g.fillRect(0, 0, w, w);
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = i % 2 ? '#ffffff0d' : '#0000000d';
        g.fillRect(Math.random() * w, Math.random() * w, 2, 1);
      }
    });
    this.body = paint(kind === 'mahjong' ? '#fdf7e6' : '#ffffff', { roughness: .35 });
    this.under = paint('#23906a', { roughness: .4 });
    this.gold = paint('#ffd44f', { roughness: .35 });
    this.build();
    this.resize = () => this.fit();
    new ResizeObserver(this.resize).observe(frame);
    addEventListener('resize', this.resize);
    const loop = now => {
      requestAnimationFrame(loop);
      const dt = Math.min(50, now - (this.last || now));
      this.last = now;
      this.step(dt, now);
    };
    requestAnimationFrame(loop);
  }

  build() {
    const [w, d] = this.shape, look = looks[this.kind];
    this.scene.remove(this.furniture);
    const group = new T.Group();
    put(group, box(w + 1.3, .8, d + 1.3, paint(look.edge, { roughness: .6 }), .38), 0, -.62, 0);
    put(group, box(w + 1.1, .4, d + 1.1, paint(look.rim, { roughness: .45 }), .19), 0, -.14, 0);
    put(group, box(w + .1, .1, d + .1, paint('#ffffff', { map: this.cloth, roughness: .95 }), .04), 0, .03, 0);
    this.furniture = bake(group);
    this.scene.add(this.furniture);
    this.top = .08;
    this.dirty = this.shadows = true;
  }

  setShape(w, d) {
    if (w === this.shape[0] && d === this.shape[1]) return;
    this.shape = [w, d];
    this.build();
    this.fit();
  }

  fit() {
    const W = innerWidth, H = innerHeight, rect = this.frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.renderer.setSize(W, H, false);
    const { camera } = this, [w, d] = this.shape;
    camera.aspect = W / H;
    camera.clearViewOffset();
    const direction = new T.Vector3(0, 1, .5).normalize();
    const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, z]) => new T.Vector3(x * (w / 2 + .35), 0, z * (d / 2 + .35)));
    const bounds = distance => {
      camera.position.copy(direction).multiplyScalar(distance);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      const at = corners.map(p => p.clone().project(camera));
      const xs = at.map(p => (p.x + 1) / 2 * W), ys = at.map(p => (1 - p.y) / 2 * H);
      return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    };
    let near = 6, far = 160;
    for (let i = 0; i < 22; i++) {
      const middle = (near + far) / 2, [l, r, t, b] = bounds(middle);
      if (r - l > rect.width || b - t > rect.height) near = middle;
      else far = middle;
    }
    const [l, r, t, b] = bounds(far);
    camera.setViewOffset(W, H, (l + r) / 2 - rect.left - rect.width / 2, (t + b) / 2 - rect.top - rect.height / 2, W, H);
    camera.updateProjectionMatrix();
    this.dirty = this.shadows = true;
    this.onfit?.();
  }

  project(x, z, y = this.top) {
    const p = new T.Vector3(x, y, z).project(this.camera);
    return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight];
  }

  material(canvas) {
    if (!this.materials.has(canvas)) {
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      this.materials.set(canvas, new T.MeshStandardMaterial({ map, roughness: .42, envMapIntensity: .35 }));
    }
    return this.materials.get(canvas);
  }

  make(item) {
    const node = new T.Group();
    if (this.kind === 'mahjong') {
      const [w, h, t] = size.mahjong;
      put(node, box(w, t * .64, h, item.gold ? this.gold : this.body, .07), 0, t * .2, 0);
      put(node, box(w, t * .42, h, this.under, .07), 0, -t * .27, 0);
      const face = put(node, new T.Mesh(this.faceShape ||= new T.PlaneGeometry(w * .86, h * .86).rotateX(-Math.PI / 2), this.material(item.face)), 0, t * .525, 0);
      face.receiveShadow = true;
    } else {
      const [w, h, t] = size.card;
      put(node, box(w, t, h, this.body, .017));
      this.faceShape ||= new T.PlaneGeometry(w * .97, h * .975).rotateX(-Math.PI / 2);
      this.backShape ||= new T.PlaneGeometry(w * .97, h * .975).rotateX(Math.PI / 2);
      put(node, new T.Mesh(this.faceShape, this.material(item.face)), 0, t * .56, 0).receiveShadow = true;
      put(node, new T.Mesh(this.backShape, this.material(faces.back(this.kind))), 0, -t * .56, 0).receiveShadow = true;
    }
    this.scene.add(node);
    return node;
  }

  // stand：牌竖着立，背朝桌心。
  // away：收走的牌滑向哪里（比如唬牌输的那家），不给就直接拿掉。单张牌可以用 home 指定自己的去处。
  place(list, away) {
    const keep = new Set();
    for (const item of list) {
      keep.add(item.id);
      const target = {
        x: item.x, z: item.z, y: this.top + (item.y || 0) + (this.kind === 'mahjong' ? size.mahjong[item.stand ? 1 : 2] * .5 * (item.scale || 1) : .03),
        tilt: item.stand ? -Math.PI / 2 : 0, turn: item.turn || 0, flip: item.down ? Math.PI : 0, scale: item.scale || 1
      };
      let entry = this.items.get(item.id);
      if (entry && entry.face !== item.face) {
        this.scene.remove(entry.node);
        entry.node = this.make(item);
        entry.face = item.face;
        this.pose(entry, entry.now);
      }
      if (entry) entry.leaving = false;
      else {
        entry = { node: this.make(item), face: item.face };
        const from = item.from || [item.x, item.z];
        entry.now = { ...target, x: from[0], z: from[1], y: target.y + .6 };
        this.items.set(item.id, entry);
        this.pose(entry, entry.now);
      }
      const old = entry.to;
      if (!old || Object.keys(target).some(k => Math.abs(old[k] - target[k]) > .001)) {
        entry.from = { ...entry.now };
        entry.to = target;
        entry.age = -(item.wait || 0);
        entry.hop = Math.hypot(target.x - entry.now.x, target.z - entry.now.z) > 1.4 || old && old.flip !== target.flip ? .9 : .15;
      }
      entry.glow = item.glow;
      entry.home = item.home;
    }
    for (const [id, entry] of this.items) {
      if (keep.has(id) || entry.leaving) continue;
      const home = entry.home || away;
      if (home) {
        entry.leaving = true;
        entry.glow = false;
        entry.from = { ...entry.now };
        entry.to = { ...entry.now, x: home[0], z: home[1], scale: .4 };
        entry.age = 0;
        entry.hop = .6;
        continue;
      }
      this.scene.remove(entry.node);
      this.items.delete(id);
    }
    this.dirty = this.shadows = true;
  }

  pose({ node }, now) {
    node.position.set(now.x, now.y, now.z);
    node.rotation.set(now.tilt, now.turn, now.flip, 'YXZ');
    node.scale.setScalar(now.scale);
  }

  step(dt, now) {
    for (const [id, entry] of this.items) {
      if (entry.age >= 1 || entry.age === undefined) {
        if (entry.glow && !reduced.matches) {
          entry.node.position.y = entry.now.y + .1 + Math.sin(now / 220) * .08;
          this.dirty = this.shadows = true;
        }
        continue;
      }
      entry.age = reduced.matches ? 1 : Math.min(1, entry.age + dt / 380);
      if (entry.age < 0) continue;
      const t = entry.age, e = 1 - (1 - t) ** 3;
      for (const k of Object.keys(entry.to)) entry.now[k] = entry.from[k] + (entry.to[k] - entry.from[k]) * e;
      const lift = entry.now.y;
      entry.now.y += Math.sin(t * Math.PI) * entry.hop;
      this.pose(entry, entry.now);
      entry.now.y = lift;
      if (t === 1) this.pose(entry, entry.now);
      if (t === 1 && entry.leaving) {
        this.scene.remove(entry.node);
        this.items.delete(id);
      }
      this.dirty = this.shadows = true;
    }
    if (!this.dirty) return;
    this.dirty = false;
    this.renderer.shadowMap.needsUpdate = this.shadows;
    this.shadows = false;
    this.renderer.render(this.scene, this.camera);
  }
}
