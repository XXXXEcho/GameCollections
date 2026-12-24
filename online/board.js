import { Flying } from './renderer.js';

export const seasons = ['冬', '夏', '春', '秋'];
export const colors = ['#164f97', '#096049', '#af233e', '#a74908'];
const wing = ['#4599ed', '#16bf8d', '#fb5a72', '#ffb523'];
const tile = ['#9dc6e4', '#93d2ba', '#efa5a6', '#f4c675'];

export class Board extends Flying {
  constructor(canvas, names, onPick, die, seat) {
    super();
    this.E = this.iso(canvas);
    this.R = this.route();
    this.L = this.layout('port');
    this.P4 = names.map((name, k) => ({ k, name }));
    this.teams = names.map((name, k) => {
      const label = document.createElement('div');
      label.className = 'team';
      label.style.setProperty('--team', colors[k]);
      label.style.setProperty('--wing', wing[k]);
      const badge = document.createElement('b');
      badge.textContent = seasons[k];
      const title = document.createElement('span');
      title.textContent = k === seat ? '你' : name;
      title.title = name;
      const progress = document.createElement('small');
      for (let n = 0; n < 4; n++) progress.append(document.createElement('i'));
      label.append(badge, title, progress);
      return label;
    });
    document.getElementById('north').replaceChildren(this.teams[3], this.teams[0]);
    document.getElementById('south').replaceChildren(this.teams[2], this.teams[1]);
    this.hot = [];
    this.marks = [];
    this.lens = { on: null };
    this.E.rate = 2.6;
    this.E.draw = () => this.paint();
    this.die = die;
    this.tray = die.parentElement;
    canvas.addEventListener('click', event => {
      const { left, top } = canvas.getBoundingClientRect();
      const x = event.clientX - left, y = event.clientY - top;
      let distance = Math.max(24, this.unit * 1.3);
      let picked;
      for (const plane of this.hot) {
        const d = Math.min(Math.hypot(x - plane.px, y - plane.py),
          Math.hypot(x - plane.labelX, y - plane.labelY));
        if (d < distance) {
          picked = plane;
          distance = d;
        }
      }
      if (picked) onPick(picked.n);
    });
    this.E.start();
  }

  // 横纵格距分开计算，飞机、标记和触摸范围仍用屏幕像素。
  makeTrack() {
    const { cv, W, H } = this.E;
    const sheet = document.createElement('canvas');
    sheet.width = cv.width;
    sheet.height = cv.height;
    const g = sheet.getContext('2d');
    g.scale(sheet.width / W, sheet.height / H);
    this.track = sheet;
    this.stepX = W / 18.2;
    this.stepY = H / 18.2;
    this.unit = Math.min(this.stepX, this.stepY);
    const u = this.unit;
    const gap = Math.max(1.6, u * .105);
    const mix = this.A.mix;
    const paper = g.createLinearGradient(0, 0, W * .4, H);
    paper.addColorStop(0, '#fffdf0');
    paper.addColorStop(.5, '#f9f1de');
    paper.addColorStop(1, '#efe1c3');
    g.fillStyle = paper;
    g.fillRect(0, 0, W, H);
    const inset = Math.max(3, u * .2);
    g.beginPath();
    g.roundRect(inset, inset, W - inset * 2, H - inset * 2, u * .44);
    g.strokeStyle = '#b9914d99';
    g.lineWidth = 1;
    g.stroke();

    // 每格共用一层薄纸边，色面上沿受光，下沿压暗。
    const cell = (points, fill, radius = .14) => {
      const [x0, y0] = points[0];
      const [x1, y1] = points[2];
      const y = this.y(Math.min(...points.map(p => p[1])));
      const bottom = this.y(Math.max(...points.map(p => p[1])));
      const face = g.createLinearGradient(0, y, 0, bottom);
      face.addColorStop(0, mix(fill, '#fffdeb', .4));
      face.addColorStop(.18, mix(fill, '#fffdeb', .17));
      face.addColorStop(.9, fill);
      face.addColorStop(1, mix(fill, '#442b16', .2));
      g.beginPath();
      if (points.length === 4) {
        g.roundRect(this.x(Math.min(x0, x1)), y,
          Math.abs(x0 - x1) * this.stepX, bottom - y, u * radius);
      } else {
        for (const [x, y] of points) g.lineTo(this.x(x), this.y(y));
      }
      g.closePath();
      g.fillStyle = face;
      g.fill();
      g.strokeStyle = '#fcf5e5';
      g.lineWidth = gap;
      g.lineJoin = 'round';
      g.stroke();
    };
    for (const square of this.R.ring) cell(square.p, tile[square.k]);
    for (let k = 0; k < 4; k++) {
      cell(this.R.bay[k].p, mix(tile[k], colors[k], .17), .52);
      for (const [x, y] of this.R.pads[k]) {
        const px = this.x(x), py = this.y(y);
        const well = g.createLinearGradient(px, py - u, px, py + u);
        well.addColorStop(0, mix(tile[k], colors[k], .5));
        well.addColorStop(.32, mix(tile[k], '#fffdf1', .65));
        well.addColorStop(1, '#fffff8');
        g.beginPath();
        g.arc(px, py, u * .84, 0, Math.PI * 2);
        g.fillStyle = well;
        g.fill();
        g.strokeStyle = '#fffcdfc9';
        g.lineWidth = Math.max(1, u * .05);
        g.stroke();
      }
      this.R.lane[k].forEach((square, index) => {
        cell(square.p, mix(tile[k], colors[k], .15 + index * .095));
        if (index % 2) return;
        g.save();
        g.translate(this.x(square.c[0]), this.y(square.c[1]));
        g.rotate(k * Math.PI / 2);
        g.beginPath();
        g.moveTo(-u * .2, -u * .1);
        g.lineTo(0, u * .09);
        g.lineTo(u * .2, -u * .1);
        g.lineWidth = Math.max(1.2, u * .08);
        g.strokeStyle = '#fffdf2b3';
        g.stroke();
        g.restore();
      });
      cell(this.R.core[k].p, mix(wing[k], colors[k], .43));
      const [cx, cy] = this.R.core[k].c;
      g.save();
      g.translate(this.x(cx), this.y(cy));
      this.A.motif(g, k, u * .32, '#fff6d9', colors[k]);
      g.restore();

      // 只标出可跨越的航线，沿途格子留给棋子。
      const [sx, sy] = this.R.at(k, 18);
      const [ex, ey] = this.R.at(k, 30);
      const dx = this.x(ex) - this.x(sx), dy = this.y(ey) - this.y(sy);
      const length = Math.hypot(dx, dy);
      g.save();
      g.translate(this.x(sx), this.y(sy));
      g.rotate(Math.atan2(dy, dx));
      g.lineWidth = Math.max(1.2, this.unit * .055);
      g.strokeStyle = colors[k];
      g.globalAlpha = .52;
      g.setLineDash([this.unit * .22, this.unit * .21]);
      g.beginPath();
      g.moveTo(this.unit * .4, 0);
      g.lineTo(length - this.unit * .65, 0);
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.moveTo(length - this.unit, -this.unit * .24);
      g.lineTo(length - this.unit * .65, 0);
      g.lineTo(length - this.unit, this.unit * .24);
      g.stroke();
      g.restore();
    }
    // 中心的黄铜铆钉和纸纹只绘制一次，飞行中的棋子保持清晰。
    g.save();
    g.translate(W / 2, H / 2);
    const brass = g.createLinearGradient(-u * .25, -u * .3, u * .25, u * .3);
    brass.addColorStop(0, '#fff7bd');
    brass.addColorStop(.45, '#e8b654');
    brass.addColorStop(1, '#986124');
    g.beginPath();
    g.arc(0, 0, u * .31, 0, Math.PI * 2);
    g.fillStyle = brass;
    g.fill();
    g.strokeStyle = '#ffefbd';
    g.lineWidth = Math.max(1, u * .07);
    g.stroke();
    g.restore();
    this.A.grainOver(g, .42);
  }

  x(value) { return (value + .6) * this.stepX; }
  y(value) { return (value + .6) * this.stepY; }

  drawPlane(g, plane) {
    const { k, yaw, fast, roll, pitch } = plane;
    const hot = this.hot.includes(plane);
    const lift = Math.max(0, plane.z - .1);
    const { size, px: x, py: y } = plane;
    g.save();
    g.translate(x, y);
    if (plane.done) {
      g.beginPath();
      g.arc(0, 0, size, 0, Math.PI * 2);
      g.fillStyle = colors[k];
      g.fill();
      g.beginPath();
      g.moveTo(-size * .48, 0);
      g.lineTo(-size * .12, size * .36);
      g.lineTo(size * .5, -size * .34);
      g.lineWidth = size * .22;
      g.strokeStyle = '#fff';
      g.stroke();
      g.restore();
      return;
    }
    if (hot) {
      g.beginPath();
      g.arc(0, 0, size * 1.09, 0, 2 * Math.PI);
      g.lineWidth = Math.max(2, size * .08);
      g.strokeStyle = colors[k];
      g.fillStyle = '#ffffffd9';
      g.fill();
      g.stroke();
    }
    g.rotate(Math.atan2(Math.sin(yaw) * this.stepY, Math.cos(yaw) * this.stepX));
    g.scale(size * Math.cos(pitch), size * Math.cos(roll));
    g.lineJoin = 'round';
    // 两翼、背光面和折脊用同一组顶点，机身始终朝向下一格。
    const tip = [1.12, 0], left = [-.9, -.81], right = [-.9, .81];
    const fold = [-.46, .05], keel = [-.71, .22], edge = [-.55, -.16];
    const polygon = (...vertices) => {
      g.beginPath();
      for (const [a, b] of vertices) g.lineTo(a, b);
      g.closePath();
    };
    polygon(tip, left, edge, keel, fold, right);
    g.save();
    g.shadowColor = '#3b241c80';
    g.shadowBlur = size * .21;
    g.shadowOffsetX = size * .07;
    g.shadowOffsetY = size * (fast ? .2 + lift * .22 : .13);
    g.lineWidth = .105;
    g.strokeStyle = '#fffef0';
    g.stroke();
    g.fillStyle = colors[k];
    g.fill();
    g.restore();

    const facet = (a, b, light, shade) => {
      const wash = g.createLinearGradient(...a, ...b);
      wash.addColorStop(0, light);
      wash.addColorStop(1, shade);
      polygon(tip, a, b);
      g.fillStyle = wash;
      g.fill();
    };
    facet(left, edge, this.A.mix(wing[k], '#fffce1', .54), wing[k]);
    facet(edge, keel, colors[k], this.A.mix(colors[k], '#182236', .64));
    facet(keel, fold, this.A.mix(wing[k], '#fffce1', .4), colors[k]);
    facet(fold, right, colors[k], wing[k]);
    g.beginPath();
    g.moveTo(...edge);
    g.lineTo(...tip);
    g.lineTo(...fold);
    g.lineWidth = .033;
    g.strokeStyle = '#fff9dbce';
    g.stroke();
    g.restore();
  }

  drawNumber(g, plane) {
    const radius = Math.max(8, this.unit * .43);
    const offset = plane.stacked ? 0 : plane.size * .78;
    plane.labelX = Math.min(this.E.W - radius - 2, plane.px + offset);
    plane.labelY = Math.max(radius + 2, plane.py - plane.size * .78);
    g.beginPath();
    g.arc(plane.labelX, plane.labelY, radius, 0, Math.PI * 2);
    g.strokeStyle = '#fff';
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = colors[plane.k];
    g.fill();
    g.fillStyle = '#fff';
    g.font = 'bold ' + radius * 1.46 + 'px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(plane.n + 1, plane.labelX, plane.labelY);
  }

  arrangePlanes() {
    const stacks = new Map();
    const unit = this.unit;
    const clamp = (value, margin, limit) => Math.max(margin, Math.min(value, limit - margin));
    for (const plane of this.fleet) {
      plane.stacked = false;
      plane.size = unit * (plane.done ? .62 : plane.s < 0 ? .88 : 1.08);
      const margin = plane.size * 1.29;
      const lift = Math.max(0, plane.z - .1);
      plane.px = clamp(this.x(plane.x), margin, this.E.W);
      plane.py = clamp(this.y(plane.y) - lift * unit * .55, margin, this.E.H);
      if (plane.fast || plane.s < 0 || plane.done) continue;
      const key = plane.k + ':' + plane.s;
      if (!stacks.has(key)) stacks.set(key, []);
      stacks.get(key).push(plane);
    }
    // 同格和相邻格只在拥挤时收小，给每架可选飞机留出独立编号。
    const groups = [...stacks.values()];
    for (const stack of groups) {
      const first = stack[0];
      const crowded = groups.some(([other]) => other !== first &&
        Math.hypot(first.px - other.px, first.py - other.py) < unit * 1.75);
      if (stack.length === 1) {
        if (crowded) first.size = unit * .76;
        continue;
      }
      const spacing = Math.max(unit * 1.16, 19);
      const half = (stack.length - 1) * spacing / 2;
      const center = clamp(first.px, half + unit, this.E.W);
      stack.forEach((plane, i) => {
        plane.stacked = true;
        plane.size = unit * .73;
        plane.px = center - half + i * spacing;
      });
    }
  }

  paint() {
    const { cv, g, W, H, t } = this.E;
    if (!this.A || !this.fleet) return;
    if (this.track?.width !== cv.width || this.track?.height !== cv.height) this.makeTrack();
    g.clearRect(0, 0, W, H);
    g.drawImage(this.track, 0, 0, W, H);
    for (const square of [...this.R.ring, ...this.R.lane.flat()]) {
      if (t - square.hit > .4 || square.hit <= 0) continue;
      g.fillStyle = 'rgba(255,255,255,' + (.8 - (t - square.hit) * 2) + ')';
      g.beginPath();
      for (const [x, y] of square.p) g.lineTo(this.x(x), this.y(y));
      g.fill();
    }
    for (const mark of this.marks) {
      g.beginPath();
      g.arc(this.x(mark.x), this.y(mark.y), this.unit * .47, 0, Math.PI * 2);
      g.lineWidth = Math.max(2, this.unit * .09);
      g.strokeStyle = colors[mark.k];
      g.fillStyle = '#ffffffdc';
      g.fill();
      g.stroke();
    }
    this.arrangePlanes();
    const priority = plane => plane.fast ? 3 : this.hot.includes(plane) ? 2 : Number(plane.k === this.lit);
    const ordered = [...this.fleet].sort((a, b) => priority(a) - priority(b));
    for (const plane of ordered) this.drawPlane(g, plane);
    for (const plane of this.hot) this.drawNumber(g, plane);
  }

  // 联机对局的文字和时序由房间状态驱动。
  sync() {}
  shed() {}

  // 骰子随当前玩家移动，投掷和落定使用同一画布。
  drawDie(season, value, progress = 1) {
    if (!this.A) this.A = this.season({ ...this.L, R: this.R, planes: [], D: 2 });
    const art = this.A;
    const team = this.teams[season];
    if (this.tray.parentElement !== team) team.append(this.tray);
    const g = this.die.getContext('2d');
    g.clearRect(0, 0, this.die.width, this.die.height);
    g.save();
    art.flat(g);
    const remaining = 1 - progress;
    const bounce = Math.abs(Math.sin(progress * Math.PI * 2.5)) * remaining;
    const x = 60 - 10 * remaining * remaining;
    const y = 73 - bounce * 18;
    const face = progress < .82 ? (value + Math.floor(progress * 14)) % 6 + 1 : value;
    art.dieArt(g, x, y, 54, face, .54 + 8 * remaining * remaining);
    g.restore();
  }

  async throwDie(season, value) {
    // 让掷骰和棋子移动使用同一动画时钟，落稳后留时间读点数。
    await this.E.tween(610 * this.E.rate, t => this.drawDie(season, value, t), 'lin');
  }

  stop() {
    document.getElementById('match').append(this.tray);
    this.E.stop();
  }

  show(game, options = []) {
    this.lit = game.turn;
    this.deal(game.planes);
    this.teams.forEach((team, k) => {
      team.classList.toggle('active', k === game.turn);
      const home = game.planes[k].filter(p => p === 56).length;
      const progress = team.querySelector('small');
      progress.title = '已到家 ' + home + ' / 4';
      progress.setAttribute('aria-label', progress.title);
      Array.from(progress.children).forEach((dot, i) => dot.classList.toggle('home', i < home));
    });
    this.state.phase = options.length ? 'choose' : 'busy';
    this.hot = options.map(m => this.fleet.find(o => o.k === game.turn && o.n === m.plane));
    this.marks = options.map(m => {
      const [x, y] = this.R.at(game.turn, m.end);
      return { x, y, k: game.turn };
    });
  }

  async animate({ seat, move }) {
    this.state.phase = 'busy';
    this.hot = [];
    this.marks = [];
    const plane = this.fleet.find(o => o.k === seat && o.n === move.plane);
    const hits = move.hits.map(h => this.fleet.find(o => o.k === h.seat && o.n === h.plane));
    await this.go(plane, { ...move, hits }, this.P4[seat]);
  }
}
