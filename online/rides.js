// 大富翁的三种车。和人物同一把尺子：人高约 3.1，车头朝 +z。
// ride(种类, 颜色) 返回 { node, seat 屁股的高低前后, grips 两个把手, roll(步数) 转轮子 }
import { T } from './toy.js';
import { Clay, limb, turned, blob, block, hoop, disc, hull } from './sculpt.js';

const rubber = '#2e3038', steel = '#c9d1da', cream = '#fff3dc';
const side = [0, Math.PI / 2, 0], flat = [0, 0, Math.PI / 2];

function wheel(parent, at, r, { tire = .05, spokes = 0, hub = steel, wide = 0, wall }) {
  const k = new Clay();
  if (wide) {
    k.add(turned([[r * .6, -wide / 2], [r * .93, -wide / 2], [r, -wide * .28], [r, wide * .28], [r * .93, wide / 2], [r * .6, wide / 2]], { sharp: true, sides: 30 }), rubber, { turn: flat });
    if (wall) k.add(hoop(r * .74, r * .05, Math.PI * 2, 30), wall, { at: [wide * .5, 0, 0], turn: side }).add(hoop(r * .74, r * .05, Math.PI * 2, 30), wall, { at: [-wide * .5, 0, 0], turn: side });
    k.add(disc(r * .62, wide * .96), hub, { turn: flat, kind: 'metal' });
    k.add(blob(wide * .56, r * .2, r * .2), steel, { kind: 'metal' });
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      k.add(blob(wide * .5, r * .09, r * .09, null, 8), '#6b7480', { at: [0, Math.cos(a) * r * .42, Math.sin(a) * r * .42] });
    }
  } else {
    k.add(hoop(r, tire, Math.PI * 2, 36), rubber, { turn: side });
    k.add(hoop(r - tire * 1.1, tire * .42, Math.PI * 2, 36), steel, { turn: side, kind: 'metal' });
    for (let i = 0; i < spokes; i++) {
      const a = i / spokes * Math.PI * 2;
      k.add(limb([[0, 0, 0], [0, Math.cos(a) * (r - tire), Math.sin(a) * (r - tire)]], [.012, .012], { sides: 4, rings: 1 }), steel);
    }
    k.add(blob(.1, .055, .055), hub, { kind: 'metal' });
  }
  const node = k.done();
  node.position.set(...at);
  parent.add(node);
  return node;
}
function anchor(parent, at) {
  const node = new T.Object3D();
  node.position.set(...at);
  parent.add(node);
  return node;
}

const kinds = {
  // 自行车：弯把、藤筐、铃铛，后座绑一卷布
  bike(node, color) {
    const k = new Clay(), pipe = (points, r = .038, c = color) => k.add(limb(points, points.map(() => r), { sides: 9, rings: 10 }), c, { kind: 'gloss' });
    pipe([[0, .4, -.72], [0, .4, 0]]);
    pipe([[0, .4, 0], [0, .62, -.14], [0, .84, -.27]]);
    pipe([[0, .4, 0], [0, .62, .22], [0, .92, .46]]);
    pipe([[0, .56, -.1], [0, .7, .2], [0, .98, .44]]);
    pipe([[0, .4, -.72], [0, .74, -.24]], .028);
    pipe([[0, 1.16, .4], [0, .92, .5], [0, .62, .62], [0, .42, .76]], .04);
    pipe([[-.42, 1.14, .16], [-.36, 1.2, .3], [-.14, 1.18, .4], [.14, 1.18, .4], [.36, 1.2, .3], [.42, 1.14, .16]], .028, steel);
    k.pair(limb([[.4, 1.155, .22], [.43, 1.12, .08]], [.048, .048], { sides: 9, rings: 3 }), '#7a4424', {});
    k.add(blob(.15, .07, .22, p => { if (p.z > 0) p.x *= 1 - p.z * .55; }), '#7a4424', { at: [0, .88, -.3] });
    // 藤筐，口上一圈粗边
    k.add(turned([[0, .74], [.18, .74], [.2, .78], [.235, 1.02], [.25, 1.04]], { sides: 40, folds: 20, depth: .05, squash: .8, steps: 10 }), '#d9a35b', { at: [0, .02, .74], fade: '#b77f3c' });
    k.add(hoop(.24, .03), '#b77f3c', { at: [0, 1.06, .74], turn: [Math.PI / 2, 0, 0], size: [1, .8, 1] });
    k.add(blob(.1, .09, .1), '#ff8a3d', { at: [-.07, 1.05, .75] }).add(blob(.09, .085, .09), '#ffb14a', { at: [.09, 1.04, .7] }).add(blob(.05, .02, .09), '#4f9f4e', { at: [-.05, 1.14, .75] });
    k.add(blob(.05, .035, .05), '#ffd34d', { at: [.2, 1.22, .36], kind: 'metal' });
    // 挡泥板、后架、链盘
    k.add(hoop(.47, .03, Math.PI * .8, 24), color, { at: [0, .42, -.72], turn: [0, -Math.PI / 2, 0], size: [1, 1, 1.9], kind: 'gloss' });
    k.add(hoop(.47, .03, Math.PI * .55, 20), color, { at: [0, .42, .76], turn: [0, -Math.PI / 2, 0], size: [1, 1, 1.9], kind: 'gloss' });
    k.add(block(.26, .035, .46, .015), steel, { at: [0, .92, -.74], kind: 'metal' });
    k.add(limb([[-.2, 1.03, -.74], [.2, 1.03, -.74]], [.1, .1], { sides: 14, rings: 3 }), cream).add(hoop(.1, .022), '#e2483d', { at: [-.1, 1.03, -.74], turn: side }).add(hoop(.1, .022), '#e2483d', { at: [.1, 1.03, -.74], turn: side });
    k.add(disc(.12, .03), steel, { at: [.07, .4, 0], turn: flat, kind: 'metal' });
    node.add(k.done());
    const wheels = [wheel(node, [0, .42, -.72], .42, { spokes: 12 }), wheel(node, [0, .42, .76], .42, { spokes: 12 })];
    const crank = new Clay();
    crank.add(limb([[.1, 0, 0], [.12, .16, 0]], [.02, .02], { sides: 6, rings: 2 }), steel).add(limb([[-.1, 0, 0], [-.12, -.16, 0]], [.02, .02], { sides: 6, rings: 2 }), steel);
    crank.add(block(.13, .03, .09, .01), rubber, { at: [.19, .16, 0] }).add(block(.13, .03, .09, .01), rubber, { at: [-.19, -.16, 0] });
    const pedals = crank.done();
    pedals.position.set(0, .4, 0);
    node.add(pedals);
    return { height: 1, back: -.3, wheels, pedals, grips: [anchor(node, [-.42, 1.13, .13]), anchor(node, [.42, 1.13, .13])] };
  },
  // 小电驴：圆头大灯、踏板、后备箱印个鱼丸碗
  scooter(node, color) {
    const k = new Clay();
    k.add(turned([[.02, 0], [.3, .02], [.36, .25], [.33, .6], [.2, .82], [.08, .88]], { squash: .34, steps: 18 }), color, { at: [0, .3, .52], turn: [-.2, 0, 0], kind: 'gloss' });
    k.add(turned([[.02, .1], [.2, .12], [.24, .3], [.2, .55], [.05, .62]], { squash: .3, steps: 12 }), cream, { at: [0, .34, .6], turn: [-.2, 0, 0], kind: 'gloss' });
    k.add(block(.5, .1, .74, .05), '#3c414d', { at: [0, .3, .1] });
    k.add(block(.42, .03, .5, .01), '#6b7480', { at: [0, .36, .14] });
    k.add(blob(.3, .3, .52, p => { if (p.y < 0) p.y *= .8; }), color, { at: [0, .52, -.46], kind: 'gloss' });
    k.add(blob(.285, .12, .42), '#5a3a28', { at: [0, .8, -.4] });
    k.add(limb([[0, .4, .7], [0, .8, .58], [0, 1.16, .44]], [.05, .05, .05], { sides: 10 }), steel, { kind: 'metal' });
    k.add(blob(.2, .16, .17), color, { at: [0, 1.17, .47], kind: 'gloss' });
    k.add(blob(.115, .115, .06), '#fff6c8', { at: [0, 1.17, .62], kind: 'gloss' }).add(hoop(.115, .025), steel, { at: [0, 1.17, .63], kind: 'metal' });
    k.add(limb([[-.44, 1.2, .3], [-.2, 1.24, .43], [.2, 1.24, .43], [.44, 1.2, .3]], [.03, .035, .035, .03], { sides: 9 }), steel, { kind: 'metal' });
    k.pair(limb([[.36, 1.215, .35], [.48, 1.19, .27]], [.05, .05], { sides: 10, rings: 3 }), rubber, {});
    k.pair(limb([[.28, 1.24, .42], [.36, 1.42, .45]], [.014, .014], { sides: 5, rings: 3 }), steel, {}).pair(blob(.085, .06, .02), '#dbe9f3', { at: [.39, 1.45, .45], kind: 'gloss' });
    k.pair(blob(.05, .035, .03), '#ff9d2e', { at: [.29, .82, .6], kind: 'gloss' });
    // 前后挡泥板
    k.add(blob(.13, .16, .3, p => { if (p.y < 0) p.y *= .1; }), color, { at: [0, .32, .76], kind: 'gloss' });
    // 后备箱
    k.add(block(.56, .44, .44, .07), cream, { at: [0, 1.08, -.92], kind: 'gloss' }).add(block(.6, .09, .48, .04), color, { at: [0, 1.31, -.92], kind: 'gloss' });
    k.add(block(.36, .05, .3, .02), steel, { at: [0, .84, -.86], kind: 'metal' });
    k.add(blob(.13, .1, .02, p => { if (p.y > 0) p.y *= .1; }), '#2f6fc4', { at: [0, 1.06, -1.145] });
    for (const x of [-.07, 0, .07]) k.add(blob(.042, .042, .02), '#ffffff', { at: [x, 1.085 + (x ? 0 : .03), -1.15] });
    k.add(blob(.12, .05, .03), '#ff4a3d', { at: [0, .62, -.96], kind: 'gloss' });
    node.add(k.done());
    const wheels = [wheel(node, [0, .25, -.66], .25, { wide: .17, hub: steel }), wheel(node, [0, .25, .78], .25, { wide: .15, hub: steel })];
    return { height: .92, back: -.36, wheels, grips: [anchor(node, [-.43, 1.2, .3]), anchor(node, [.43, 1.2, .3])] };
  },
  // 小汽车：敞篷老爷车，圆灯、白胎壁、备胎挂在车尾
  car(node, color) {
    const k = new Clay(), wash = new T.Color(color).lerp(new T.Color('#000'), .22).getStyle();
    k.add(hull([[-1.42, .4, .4, .66], [-1.32, .58, .28, .82], [-.95, .7, .22, .92], [-.3, .73, .2, .86], [.3, .72, .2, .84], [.72, .66, .22, .84], [1.14, .54, .26, .78], [1.4, .4, .34, .64]]), color, { kind: 'gloss', fade: wash });
    // 腰线
    k.pair(limb([[.6, .62, -1.24], [.735, .62, -.6], [.74, .6, .2], [.66, .58, .8], [.5, .56, 1.22]], [.03, .035, .035, .035, .03], { sides: 8, rings: 18 }), cream, { kind: 'gloss' });
    // 座舱：深色软边一圈，里面两只座椅
    k.add(turned([[.5, -.02], [.56, .02], [.55, .08], [.49, .09]], { sides: 36, squash: 1.18, steps: 10 }), '#6b3a26', { at: [0, .82, -.28] });
    k.add(turned([[0, 0], [.52, 0], [.53, .02]], { sides: 36, squash: 1.18, sharp: true }), '#3a221a', { at: [0, .85, -.28] });
    k.add(blob(.46, .32, .13), '#8a4c30', { at: [0, .98, -.8], turn: [-.2, 0, 0] });
    for (const x of [-.2, 0, .2]) k.add(limb([[x, 1.22, -.77], [x, .98, -.68], [x, .84, -.62]], [.018, .02, .018], { sides: 5, rings: 5 }), '#6b3a26');
    // 挡风玻璃
    k.add(limb([[-.5, .82, .3], [-.47, 1.18, .19], [-.36, 1.28, .16], [.36, 1.28, .16], [.47, 1.18, .19], [.5, .82, .3]], [.032, .032, .032, .032, .032, .032], { sides: 8, rings: 24 }), steel, { kind: 'metal' });
    // 引擎盖中线、车头格栅
    k.add(limb([[0, .85, .42], [0, .83, .9], [0, .72, 1.3]], [.03, .035, .025], { sides: 8 }), steel, { kind: 'metal' });
    k.add(blob(.23, .2, .08), steel, { at: [0, .53, 1.37], turn: [-.12, 0, 0], kind: 'metal' });
    for (const x of [-.12, -.04, .04, .12]) k.add(block(.03, .26, .05, .01), '#3c414d', { at: [x, .53, 1.43], turn: [-.12, 0, 0] });
    // 前后翼子板
    for (const [z, l] of [[.92, .46], [-.92, .48]]) k.pair(blob(.2, .36, l, p => { if (p.y < 0) p.y *= .25; }, 24), color, { at: [.66, .34, z], kind: 'gloss' });
    k.pair(limb([[.72, .3, -.62], [.74, .27, 0], [.72, .3, .6]], [.075, .075, .075], { flat: .45, up: [0, 1, 0] }), wash, {});
    // 大圆灯
    k.pair(blob(.165, .165, .16), steel, { at: [.43, .74, 1.12], kind: 'metal' }).pair(blob(.14, .14, .06), '#fff6c8', { at: [.43, .74, 1.24], kind: 'gloss' });
    k.pair(blob(.07, .06, .04), '#ff4a3d', { at: [.5, .62, -1.38], kind: 'gloss' });
    // 保险杠、车牌
    k.add(limb([[-.56, .33, 1.28], [-.4, .33, 1.47], [.4, .33, 1.47], [.56, .33, 1.28]], [.05, .055, .055, .05], { sides: 9 }), steel, { kind: 'metal' });
    k.add(limb([[-.56, .36, -1.3], [-.4, .36, -1.48], [.4, .36, -1.48], [.56, .36, -1.3]], [.05, .055, .055, .05], { sides: 9 }), steel, { kind: 'metal' });
    k.add(block(.3, .13, .03, .02), '#2f6fc4', { at: [0, .36, 1.54] });
    for (const x of [-.09, -.03, .03, .09]) k.add(block(.035, .06, .01, .004), '#ffffff', { at: [x, .36, 1.56] });
    // 备胎
    k.add(turned([[.14, -.06], [.27, -.06], [.3, 0], [.27, .06], [.14, .06]], { sharp: true, sides: 28 }), rubber, { at: [0, .72, -1.5], turn: [Math.PI / 2 - .12, 0, 0] });
    k.add(blob(.19, .19, .08), cream, { at: [0, .72, -1.52], turn: [.12, 0, 0], kind: 'gloss' });
    node.add(k.done());
    // 方向盘
    const helm = new Clay();
    helm.add(hoop(.21, .028), '#4a2a1c').add(limb([[-.19, 0, 0], [0, 0, 0], [.19, 0, 0]], [.02, .03, .02], { sides: 6, rings: 4 }), steel, { kind: 'metal' }).add(limb([[0, 0, 0], [0, -.19, 0]], [.025, .02], { sides: 6, rings: 3 }), steel, { kind: 'metal' }).add(blob(.06, .06, .035), color);
    const wheelNode = helm.done();
    wheelNode.position.set(0, 1.03, .15);
    wheelNode.rotation.x = -.62;
    node.add(wheelNode);
    const wheels = [[-.68, -.92], [.68, -.92], [-.68, .92], [.68, .92]].map(([x, z]) => wheel(node, [x, .32, z], .32, { wide: .2, wall: '#ffffff' }));
    return { height: .86, back: -.42, wheels, helm: wheelNode, grips: [anchor(node, [-.2, 1.06, .13]), anchor(node, [.2, 1.06, .13])] };
  }
};
const radius = { bike: .42, scooter: .25, car: .32 };

export function ride(kind, color) {
  const node = new T.Group(), made = kinds[kind](node, color);
  return {
    node, kind, grips: made.grips,
    // 坐上去时，人的脚底原点该放在哪
    seat: figure => [0, made.height + .02 - figure.seat * figure.size, made.back],
    roll(step) {
      // 一个 step 走 1.1 格，1 格是 1/0.3 个单位
      const turn = step * 1.1 / .3 / radius[kind];
      made.wheels.forEach(w => { w.rotation.x = turn; });
      if (made.pedals) made.pedals.rotation.x = step * Math.PI;
      if (made.helm) made.helm.rotation.z = Math.sin(step * 6) * .12;
    }
  };
}
