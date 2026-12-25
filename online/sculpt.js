// 捏人和捏车用的泥：软管、旋转体、圆团，全部带顶点颜色，最后按关节合成一块，手机上才跑得动。
import { T } from './toy.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// 细腻程度：近景头像用 1，棋盘上的小人用小一点，省面数。
export const quality = { k: 1 };
const fine = (n, least = 5) => Math.max(least, Math.round(n * quality.k));
const V = (x, y, z) => new T.Vector3(x, y, z);
const ease = t => t * t * (3 - 2 * t);
// 沿一串数值平滑取值
function along(list, u) {
  const at = Math.min(list.length - 1.0001, u * (list.length - 1)), i = Math.floor(at);
  return list.length < 2 ? list[0] : list[i] + (list[i + 1] - list[i]) * ease(at - i);
}

// 一圈一圈的点连成面
function skin(rings, open = false) {
  const sides = rings[0].length, points = [], faces = [];
  rings.forEach(ring => ring.forEach(p => points.push(p.x, p.y, p.z)));
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < sides - (open ? 1 : 0); j++) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides;
      faces.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

// 软管：沿曲线走，粗细逐点变，两头收圆。flat 把截面压扁，up 是压扁的方向。
export function limb(points, radii, { flat = 1, sides = 12, rings = 14, up = [0, 0, 1] } = {}) {
  const curve = new T.CatmullRomCurve3(points.map(p => V(...p)));
  sides = fine(sides);
  rings = fine(rings, 2);
  const upward = V(...up), list = [];
  const ring = (center, tangent, r) => {
    let side = tangent.clone().cross(upward);
    if (side.lengthSq() < 1e-4) side = tangent.clone().cross(V(1, 0, 0));
    side.normalize();
    const normal = side.clone().cross(tangent).normalize();
    return Array.from({ length: sides }, (_, j) => {
      const a = j / sides * Math.PI * 2;
      return center.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(normal, Math.sin(a) * r * flat);
    });
  };
  const cap = (center, tangent, r, sign) => [0, .3, .6, .85].map(k => {
    const a = k * Math.PI / 2;
    return ring(center.clone().addScaledVector(tangent, sign * r * Math.cos(a) * Math.min(1, flat * 1.2)), tangent, r * Math.sin(a) + 1e-4);
  });
  const first = curve.getPoint(0), last = curve.getPoint(1);
  list.push(...cap(first, curve.getTangent(0), radii[0], -1));
  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    list.push(ring(curve.getPoint(u), curve.getTangent(u), along(radii, u)));
  }
  list.push(...cap(last, curve.getTangent(1), radii.at(-1), 1).reverse());
  return skin(list);
}

// 旋转体：衣服、帽子、壶。轮廓 [半径, 高]，从下往上。folds 是褶子数，depth 褶深，越靠下越深。
// cloth 为真时带贴图坐标，接缝放在背后，用来印花纹。
export function turned(profile, { sides = 28, squash = 1, folds = 0, depth = 0, steps = 20, sharp = false, cloth = false } = {}) {
  sides = Math.max(fine(sides, 10), folds * 3);
  steps = fine(steps, 6);
  const outline = sharp ? profile.map(([r, y]) => V(r, y, 0))
    : new T.CatmullRomCurve3(profile.map(([r, y]) => V(r, y, 0)), false, 'catmullrom', .4).getPoints(steps);
  const start = cloth ? -Math.PI / 2 : 0, count = cloth ? sides + 1 : sides, marks = [];
  const geometry = skin(outline.map((p, i) => {
    const rise = i / (outline.length - 1);
    return Array.from({ length: count }, (_, j) => {
      const a = start + j / sides * Math.PI * 2, r = Math.max(1e-4, p.x) * (1 + depth * (1 - rise) * Math.cos((a - start) * folds));
      marks.push(1 - j / sides, rise);
      return V(Math.cos(a) * r, p.y, Math.sin(a) * r * squash);
    });
  }), cloth);
  if (cloth) {
    geometry.setAttribute('uv', new T.Float32BufferAttribute(marks, 2));
    // 接缝两侧的法线取平均，背后看不出缝
    const n = geometry.attributes.normal;
    for (let i = 0; i < outline.length; i++) {
      const l = i * count, r = l + sides, sum = V(n.getX(l) + n.getX(r), n.getY(l) + n.getY(r), n.getZ(l) + n.getZ(r)).normalize();
      n.setXYZ(l, sum.x, sum.y, sum.z);
      n.setXYZ(r, sum.x, sum.y, sum.z);
    }
  }
  return geometry;
}

// 贴着头皮的头发：从发旋往四周梳到发际线，带一缕缕的沟。edge(角度) 给出发际线离发旋多远，角度 0 是正前方。
export function scalp(edge, { shape, thick = .08, grooves = 46, depth = .016, crown = -.32, rows = 20, sides = 120, puff } = {}) {
  sides = Math.max(fine(sides, 36), Math.ceil(grooves * 1.6));
  rows = fine(rows, 9);
  const pole = V(0, Math.cos(crown), Math.sin(crown)), front = V(0, -Math.sin(crown), Math.cos(crown)), left = V(1, 0, 0);
  return skin(Array.from({ length: rows + 1 }, (_, i) => {
    const v = i / rows;
    return Array.from({ length: sides }, (_, j) => {
      const a = j / sides * Math.PI * 2, reach = Math.max(1e-3, v * edge(a > Math.PI ? a - Math.PI * 2 : a));
      const p = pole.clone().multiplyScalar(Math.cos(reach)).addScaledVector(front, Math.sin(reach) * Math.cos(a)).addScaledVector(left, Math.sin(reach) * Math.sin(a));
      shape(p);
      const body = thick * (1 - v ** 7) + (puff ? puff(a > Math.PI ? a - Math.PI * 2 : a, v) : 0) - .012 * v ** 7;
      return p.multiplyScalar(1 + body + depth * Math.sin(a * grooves + Math.sin(a * 5) * 1.4) * Math.min(1, v * 2.2) * (1 - v ** 10 * .6));
    });
  }));
}

export function blob(x, y = x, z = x, shape, detail = 22) {
  detail = fine(detail, 7);
  const geometry = new T.SphereGeometry(1, detail, Math.round(detail * .72));
  if (shape) bend(geometry, shape);
  geometry.scale(x, y, z);
  return geometry;
}
export function bend(geometry, shape) {
  const at = geometry.attributes.position, p = V(0, 0, 0);
  for (let i = 0; i < at.count; i++) {
    shape(p.fromBufferAttribute(at, i));
    at.setXYZ(i, p.x, p.y, p.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}
export const block = (w, h, d, r = .04) => new RoundedBoxGeometry(w, h, d, quality.k < 1 ? 1 : 2, Math.min(r, w / 2.05, h / 2.05, d / 2.05));
export const hoop = (r, thick, arc = Math.PI * 2, sides = 30) => new T.TorusGeometry(r, thick, fine(8), fine(sides, 10), arc);
export const disc = (r, thick, sides = 24) => new T.CylinderGeometry(r, r, thick, fine(sides, 10));

// 车身：沿 z 一节一节放样，截面是圆角方。每节 [z, 半宽, 底, 顶]
export function hull(sections, power = 3.2, sides = 32) {
  const curve = k => new T.CatmullRomCurve3(sections.map(s => V(s[0], s[k], 0)), false, 'catmullrom', .35).getPoints(26);
  const wide = curve(1), low = curve(2), high = curve(3), round = v => Math.sign(v) * Math.abs(v) ** (2 / power);
  const rings = wide.map((p, i) => {
    const middle = (low[i].y + high[i].y) / 2, half = (high[i].y - low[i].y) / 2;
    return Array.from({ length: sides }, (_, j) => {
      const a = j / sides * Math.PI * 2;
      return V(-round(Math.cos(a)) * p.y, middle + round(Math.sin(a)) * half, p.x);
    });
  });
  const shut = ring => {
    const middle = ring.reduce((sum, p) => sum.add(p), V(0, 0, 0)).divideScalar(ring.length);
    return ring.map(() => middle.clone());
  };
  return skin([shut(rings[0]), ...rings, shut(rings.at(-1))]);
}

// lamp 是自己带的一点亮，夜里调高，人才看得清。
export const lamp = { value: .05 };
// 五种质感。皮肤暗面透红、不发灰；头发有一圈顺着发丝的高光；布有细密的织纹；另有漆面和金属。
const touch = {
  skin: `
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .9, .84) * (lamp + .15);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .34, .22) * pow(1. - facing, 2.) * .34;`,
  hair: `
    #if NUM_DIR_LIGHTS > 0
      float strand = atan(vBody.x, vBody.z) * 34. + vBody.y * 4.;
      vec3 combed = normalize(normal + vec3(0., .1 * sin(strand) + .05 * sin(strand * 2.7), 0.));
      float shine = dot(combed, normalize(directionalLights[0].direction + normalize(vViewPosition)));
      float halo = smoothstep(.66, .84, shine) * (1. - smoothstep(.9, .985, shine));
      float pale = dot(diffuseColor.rgb, vec3(.33));
      totalEmissiveRadiance += (diffuseColor.rgb * mix(2.4, .15, smoothstep(.012, .12, pale)) + vec3(.045, .022, .012)) * halo * .8;
    #endif
    totalEmissiveRadiance += diffuseColor.rgb * (pow(1. - facing, 3.) * .3 + lamp + .03);`,
  cloth: `
    totalEmissiveRadiance += diffuseColor.rgb * (pow(1. - facing, 2.5) * .34 + lamp + .03);`,
  shiny: `
    totalEmissiveRadiance += diffuseColor.rgb * (pow(1. - facing, 3.) * .25 + lamp);`
};
const weave = `
    vec2 thread = vec2(vBody.x + vBody.z, vBody.y) * 190.;
    float close = clamp(1.6 - max(fwidth(thread.x), fwidth(thread.y)), 0., 1.);
    diffuseColor.rgb *= 1. + .07 * close * sin(thread.x) * sin(thread.y);`;
export function material(kind, options) {
  const made = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.BackSide, ...options });
  made.onBeforeCompile = shader => {
    shader.uniforms.lamp = lamp;
    shader.vertexShader = 'varying vec3 vBody;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vBody = position;');
    shader.fragmentShader = 'uniform float lamp;\nvarying vec3 vBody;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>' + (kind === 'cloth' ? weave : ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n    float facing = abs(dot(normalize(vViewPosition), normal));' + touch[kind]);
  };
  made.customProgramCacheKey = () => 'toy-' + kind;
  return made;
}
export const stuff = {
  skin: material('skin', { roughness: .52, envMapIntensity: .4 }),
  hair: material('hair', { roughness: .62, envMapIntensity: .16 }),
  soft: material('cloth', { roughness: .82, envMapIntensity: .5 }),
  gloss: material('shiny', { roughness: .2, envMapIntensity: .85 }),
  metal: material('shiny', { roughness: .26, metalness: .6, envMapIntensity: 1.15 })
};
const prints = new Map();
const printed = texture => {
  if (!prints.has(texture)) prints.set(texture, material('cloth', { roughness: .7, envMapIntensity: .55, map: texture }));
  return prints.get(texture);
};

// 收集零件，按质感合成。shade 让整块从上到下暗一点，显体积。
// 影子球 occluders：[x, y, z, 半径]，离得近又正对着的地方压暗，领口、腋下、裙底才有层次。
export class Clay {
  constructor() { this.parts = { skin: [], hair: [], soft: [], gloss: [], metal: [] }; this.printed = []; }
  shape(source, { at = [0, 0, 0], turn = [0, 0, 0], size = 1 }, keep) {
    const geometry = source.index ? source.toNonIndexed() : source.clone();
    for (const name of Object.keys(geometry.attributes)) if (!keep.includes(name)) geometry.deleteAttribute(name);
    return geometry.applyMatrix4(new T.Matrix4().compose(V(...at), new T.Quaternion().setFromEuler(new T.Euler(...turn)),
      Array.isArray(size) ? V(...size) : V(size, size, size)));
  }
  add(source, color, options = {}) {
    const { kind = 'soft', fade } = options, geometry = this.shape(source, options, ['position', 'normal']);
    const top = new T.Color(color), low = fade ? new T.Color(fade) : top, mix = new T.Color();
    const place = geometry.attributes.position, colors = new Float32Array(place.count * 3);
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox, tall = max.y - min.y || 1;
    for (let i = 0; i < place.count; i++) {
      mix.copy(low).lerp(top, fade ? Math.min(1, (place.getY(i) - min.y) / tall * 1.3) : 1).toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    this.parts[kind].push(geometry);
    return this;
  }
  // 印花布：花纹来自贴图
  print(source, texture, options = {}) {
    const geometry = this.shape(source, options, ['position', 'normal', 'uv']);
    geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(1), 3));
    this.printed.push([geometry, texture]);
    return this;
  }
  // 左右各来一份
  pair(source, color, options) {
    const { at = [0, 0, 0], turn = [0, 0, 0] } = options;
    this.add(source, color, options);
    return this.add(source, color, { ...options, at: [-at[0], at[1], at[2]], turn: [turn[0], -turn[1], -turn[2]] });
  }
  done(occluders = []) {
    const group = new T.Group(), p = V(0, 0, 0), n = V(0, 0, 0), to = V(0, 0, 0);
    const finish = (geometry, look) => {
      if (occluders.length) {
        const { position, normal, color } = geometry.attributes;
        for (let i = 0; i < position.count; i++) {
          p.fromBufferAttribute(position, i);
          n.fromBufferAttribute(normal, i);
          let shut = 0;
          for (const [x, y, z, r] of occluders) {
            to.set(x, y, z).sub(p);
            const far = Math.max(r * .7, to.length());
            shut += Math.max(0, n.dot(to) / far + .25) * (r / far) ** 2;
          }
          const k = Math.min(.62, shut * .55);
          // 压暗时偏暖，不发灰
          color.setXYZ(i, color.getX(i) * (1 - k * .82), color.getY(i) * (1 - k), color.getZ(i) * (1 - k * .94));
        }
      }
      const mesh = new T.Mesh(geometry, look);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    };
    for (const [kind, list] of Object.entries(this.parts)) if (list.length) finish(mergeGeometries(list), stuff[kind]);
    for (const [geometry, texture] of this.printed) finish(geometry, printed(texture));
    return group;
  }
}
