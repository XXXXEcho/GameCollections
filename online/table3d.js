// 立体牌桌：桌面、灯光，还有桌上的每一张牌。
// 用法：place([{ id, face, x, z, ... }])。同一个 id 会从旧位置滑到新位置，新来的从 from 飞进来，没提到的收走。
import { T, box, put, paint, bake, canvasTexture, makeRenderer, environment } from './toy.js';
import * as faces from './faces.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const looks = {
  mahjong: { sky: ['#0f8d7b', '#064a46'], felt: ['#4d8f84', '#396f67'], sun: '#fff6e6', open: true, tilt: .2, pace: 260 },
  guandan: { sky: ['#edf0f6', '#c6cfe0'], felt: ['#5a76a3', '#435c86'], rim: '#dfb27c', edge: '#a8743f', sun: '#fff4e4', flat: true, pace: 210 },
  bluff: { sky: ['#93455f', '#431a33'], felt: ['#8a6485', '#684a66'], sun: '#fff0de', flat: true, pace: 300, cloth: ['#a2506c', '#883e5c', '#692a48', '#431a33'] }
};
export const size = { mahjong: [.74, .98, .46], card: [.98, 1.37, .035] };

// 掼蛋、麻将的桌面：绿绒布，下沿一圈缝线皮边，中间压印。整张画好当背景，牌的影子另外落上去。
function paintFelt(g, W, H, { bar, mark, colors = ['#19a58f', '#0f8d7b', '#0a6e63', '#064a46'] }) {
  const deep = Math.min(W * .1, H * .13), radius = W * (W > H ? .78 : .95), cx = W / 2, bottom = H - bar - 2;
  // 椭圆桌沿：正中最低，到两边抬高 deep
  const tall = deep / (1 - Math.sqrt(1 - (W / 2 / radius) ** 2)), oval = (inset = 0) => { g.beginPath(); g.ellipse(cx, bottom - tall, radius - inset, tall - inset, 0, 0, Math.PI); };
  const leather = g.createLinearGradient(0, H - bar - deep * 1.3, 0, H);
  ['#8a5f4a', '#5b3a2e', '#2c1b18'].forEach((c, i) => leather.addColorStop(i / 2, c));
  g.fillStyle = leather;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < W * H / 90; i++) {
    g.fillStyle = i % 2 ? '#ffffff0c' : '#00000018';
    g.fillRect(Math.random() * W, H - bar - deep * 1.4 + Math.random() * (bar + deep * 1.4), 1.6, 1.2);
  }
  g.save();
  oval();
  g.rect(0, -10, W, Math.max(0, bottom - tall) + 10);
  g.clip();
  const cloth = g.createRadialGradient(cx, H * .36, 0, cx, H * .36, Math.hypot(W, H) * .62);
  colors.forEach((c, i) => cloth.addColorStop(i / 3, c));
  g.fillStyle = cloth;
  g.fillRect(0, 0, W, H);
  // 斜纹布
  g.lineWidth = 1;
  for (const [step, color] of [[4, '#ffffff0a'], [6, '#00000012']]) {
    g.strokeStyle = color;
    g.beginPath();
    for (let x = -H; x < W; x += step) {
      g.moveTo(x, H);
      g.lineTo(x + H * .8, 0);
    }
    g.stroke();
  }
  // 压线和压印，暗一道、亮一道
  for (const [shift, color] of mark ? [[0, '#04423f66'], [1.6, '#6fe0cc26']] : []) {
    g.save();
    g.translate(0, shift);
    g.strokeStyle = g.fillStyle = color;
    g.lineWidth = 3;
    oval(Math.max(26, deep * .55));
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const size = Math.min(74, W * .11, H * .12);
    g.font = '400 ' + size + 'px "ZCOOL QingKe HuangYou","Microsoft YaHei",sans-serif';
    g.fillText('凑一桌', cx, H * .4);
    g.font = '700 ' + size * .32 + 'px "Microsoft YaHei",sans-serif';
    g.fillText(mark, cx, H * .4 + size * .78);
    g.restore();
  }
  g.restore();
  // 桌沿的厚度和缝线
  g.save();
  oval();
  g.lineWidth = 9;
  g.strokeStyle = '#0003';
  g.stroke();
  g.lineWidth = 2.5;
  g.strokeStyle = '#c79b7d';
  g.stroke();
  oval(-9);
  g.setLineDash([7, 5]);
  g.lineWidth = 1.6;
  g.strokeStyle = '#e8c9ad99';
  g.stroke();
  g.restore();
}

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
    // 牌背用蓝的，和绿桌布分得开
    this.under = paint('#2f69b5', { roughness: .4 });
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

  // 换桌面：底栏多高、压印写什么
  ground(bar, mark) {
    const W = innerWidth, H = innerHeight, key = [W, H, bar, mark, document.fonts.check('20px "ZCOOL QingKe HuangYou"')].join();
    if (this.groundKey === key) return;
    this.groundKey = key;
    const ratio = Math.min(2, devicePixelRatio || 1);
    this.scene.background.dispose();
    this.scene.background = canvasTexture(W * ratio, H * ratio, g => {
      g.scale(ratio, ratio);
      paintFelt(g, W, H, { bar, mark, colors: looks[this.kind].cloth });
    });
    this.dirty = true;
  }

  build() {
    const [w, d] = this.shape, look = looks[this.kind];
    // 掼蛋、麻将的桌子铺满屏幕，桌面画在背景上，这里只接影子
    if (look.flat || look.open) {
      this.top = .08;
      if (!this.furniture) {
        this.furniture = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .34 }));
        this.furniture.receiveShadow = true;
        this.furniture.position.y = .04;
        this.scene.add(this.furniture);
      }
      this.dirty = this.shadows = true;
      return;
    }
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
    camera.up.set(0, looks[this.kind].flat ? 0 : 1, looks[this.kind].flat ? -1 : 0);
    camera.aspect = W / H;
    camera.clearViewOffset();
    const direction = new T.Vector3(0, 1, looks[this.kind].tilt || 0).normalize();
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

  // 屏幕上的一点落在桌面哪里
  at(px, py) {
    const eye = this.camera.position, p = new T.Vector3(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, .5).unproject(this.camera).sub(eye);
    const k = (this.top - eye.y) / p.y;
    return [eye.x + p.x * k, eye.z + p.z * k];
  }

  material(canvas) {
    if (!this.materials.has(canvas)) {
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      this.materials.set(canvas, looks[this.kind].flat ? new T.MeshBasicMaterial({ map, alphaTest: .5, toneMapped: false })
        : new T.MeshStandardMaterial({ map, roughness: .42, envMapIntensity: .35 }));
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
      if (!looks[this.kind].flat) put(node, box(w, t, h, this.body, .017));
      this.faceShape ||= new T.PlaneGeometry(w * (looks[this.kind].flat ? 1 : .97), h * (looks[this.kind].flat ? 1 : .975)).rotateX(-Math.PI / 2);
      this.backShape ||= new T.PlaneGeometry(w * .97, h * .975).rotateX(Math.PI / 2);
      put(node, new T.Mesh(this.faceShape, this.material(item.face)), 0, t * .56, 0).receiveShadow = true;
      put(node, new T.Mesh(this.backShape, this.material(this.kind === 'bluff' ? faces.rounded(faces.back('bluff')) : faces.back(this.kind))), 0, -t * .56, 0).receiveShadow = true;
    }
    this.scene.add(node);
    return node;
  }

  // stand：牌竖着立，背朝桌心；lean 是往下倒多少（弧度），倒一点才看得见牌背。
  // away：收走的牌滑向哪里（比如唬牌输的那家），不给就直接拿掉。单张牌可以用 home 指定自己的去处。
  place(list, away) {
    const keep = new Set();
    for (const item of list) {
      keep.add(item.id);
      const target = {
        x: item.x, z: item.z, y: this.top + (item.y || 0) + (this.kind === 'mahjong' ? (item.stand ? size.mahjong[1] * Math.cos(item.lean || 0) + size.mahjong[2] * Math.sin(item.lean || 0) : size.mahjong[2]) * .5 * (item.scale || 1) : .03),
        tilt: item.stand ? -Math.PI / 2 - (item.lean || 0) : 0, turn: item.turn || 0, flip: item.down ? Math.PI : 0, scale: item.scale || 1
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
        entry.now = { ...target, x: from[0], z: from[1], y: target.y + .6, ...item.start };
        this.items.set(item.id, entry);
        this.pose(entry, entry.now);
      }
      const old = entry.to;
      if (!old || Object.keys(target).some(k => Math.abs(old[k] - target[k]) > .001)) {
        entry.from = { ...entry.now };
        entry.to = target;
        entry.age = -(item.wait || 0);
        entry.hop = Math.hypot(target.x - entry.now.x, target.z - entry.now.z) > 1.4 || old && old.flip !== target.flip ? (looks[this.kind].flat ? .25 : .9) : .15;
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

  // 选中手里一张时，桌上一样的牌跟着亮（麻将）；正亮着的别的牌不管
  light(face, on) {
    for (const entry of this.items.values()) {
      const lit = on && entry.face === face && !entry.leaving && entry.to?.tilt === 0;
      if (entry.lit && !lit) {
        entry.glow = false;
        this.pose(entry, entry.now);
      }
      if (lit && !entry.glow) entry.glow = entry.lit = true;
      else if (!lit) entry.lit = false;
    }
    this.dirty = this.shadows = true;
  }

  // 被炸的牌：打着转飞出桌子
  fling(prefix, x, z) {
    let n = 0;
    for (const [id, entry] of this.items) {
      if (!id.startsWith(prefix) || entry.leaving) continue;
      this.items.delete(id);
      this.items.set(id + 'x' + Math.random(), entry);
      const a = Math.atan2(entry.now.z - z, entry.now.x - x) + (Math.random() - .5) * 1.6;
      entry.leaving = true;
      entry.glow = false;
      entry.from = { ...entry.now };
      entry.to = { ...entry.now, x: entry.now.x + Math.cos(a) * 9, z: entry.now.z + Math.sin(a) * 9, turn: (Math.random() - .5) * 9, y: entry.now.y + 1 + n++ * .05 };
      entry.age = 0;
      entry.hop = 1;
      entry.slow = 700;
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
      entry.age = reduced.matches ? 1 : Math.min(1, entry.age + dt / (entry.slow || looks[this.kind].pace || 380));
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
