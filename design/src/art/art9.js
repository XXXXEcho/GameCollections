// 猜拳结果的三张半幅：石头 / 剪刀 / 布。每张 100 x 200，是左边那家的右手（掌心朝外，拇指在右）；右边那家用镜像。只用 C D L P K
const n1 = (v) => +v.toFixed(1);
// 放射线从 (100,120) 出发，正上、正下各有半条压在接缝上，镜像后拼成整条；端点都落在半幅的边框上，不越界
const edge = (a) => { const x = Math.cos(a), y = Math.sin(a), k = Math.min(x < -1e-9 ? -100 / x : 1e9, y < 0 ? -120 / y : 80 / y); return [n1(100 + x * k), n1(120 + y * k)]; };
const T = Math.PI / 8, W = 0.1, H = Math.PI / 2;
const wedge = (a, b) => { const p = edge(a), q = edge(b), c = p[0] !== q[0] && p[1] !== q[1] ? `L0 ${p[1] > 120 ? 200 : 0}` : ''; return `M100 120L${p.join(' ')}${c}L${q.join(' ')}Z`; };
const bg = `<rect width="100" height="200" fill="D"/><path fill="C" d="${Array.from({ length: 9 }, (_, i) => wedge(Math.max(H, H + i * T - W), Math.min(3 * H, H + i * T + W))).join('')}"/>`;

// 手的坐标：掌心 (0,0)，指尖朝上，手腕朝下。先整影描粗黑，再盖米白，五指连成一个影子
const finger = (x, y, u, v, a, b) => { const l = Math.hypot(u - x, v - y), i = -(v - y) / l / 2, j = (u - x) / l / 2; return `M${n1(x - i * a)} ${n1(y - j * a)}L${n1(u - i * b)} ${n1(v - j * b)}A${b / 2} ${b / 2} 0 0 1 ${n1(u + i * b)} ${n1(v + j * b)}L${n1(x + i * a)} ${n1(y + j * a)}Z`; };
const solid = (d) => `<path d="${d}" fill="K" stroke="K" stroke-width="7.2" stroke-linejoin="round"/><path d="${d}" fill="P"/>`;
const part = (d, f = 'P', w = 3.6) => `<path d="${d}" fill="${f}" stroke="K" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const line = (d, w = 2.6, c = 'K') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const fist = 'M-16 54V40Q-29 32 -29 14V8H28V14Q28 30 16 40V54Z';
const open = 'M-16 54V40Q-30 32 -30 12L-28 -10H25V0Q29 2 32 -4L36 -13A7 7 0 0 1 49 -7L42 12Q34 32 16 40V54Z';
const col = (x, t, b) => `M${x} ${t + 8}Q${x} ${t} ${x + 8} ${t}T${x + 16} ${t + 8}V${b - 7}Q${x + 16} ${b} ${x + 8} ${b}T${x} ${b - 7}Z`;
const thumb = (x) => part(`M10 31Q15 27 14.5 20Q14 14 8 14H${x + 10}Q${x} 14 ${x} 3.5T${x + 10} -7H13Q32.5 -7 32.5 12Q33 31 17.8 41V46`) + line(`M${x + 4} -2Q${x + 13} -2 ${x + 13} 3.5T${x + 4} 9`, 2.2);
const shade = line('M-23 16Q-22 28 -12 35', 3.4, 'L');
const grow = (s) => s.replace(/ d="([^"]*)"/g, (_, d) => ` d="${d.replace(/0 0 1 |-?\d+(\.\d+)?/g, (m) => (m === '0 0 1 ' ? m : n1(m * 1.05)))}"`);
const put = (s) => `${bg}<g transform="translate(39 104) rotate(13)">${grow(part('M-23 46Q0 38 23 46Q0 54 -23 46Z', 'K') + s + part('M-23 46Q0 53 23 46L25 59Q0 66 -25 59Z', 'D'))}</g><path d="M0 161Q22 174 50 172Q46 188 36 200H0Z" fill="L"/>${line('M50 173Q46 188 36 200', 3.6)}${line('M15 173Q12 182 6 189M32 176Q29 187 22 195')}`;

module.exports = {
  rock: put(solid(fist) + shade + part(col(-32, -34, 9) + col(-16, -40, 11) + col(0, -41, 11) + col(16, -36, 9)) + thumb(-6)),
  scissors: put(solid(finger(0, 2, -11, -74, 14, 13) + finger(16, 2, 31, -66, 14, 13) + fist) + shade + part(col(-32, -30, 9) + col(-16, -35, 11)) + thumb(-15)),
  paper: put(solid(finger(-22, -8, -34, -45, 12, 11) + finger(-8, -8, -14, -69, 12, 12) + finger(6, -8, 9, -73, 12, 12) + finger(19, -8, 31, -61, 12, 12) + open) + shade + line('M-23 2Q-1 3 9 -7M-14 12Q4 2 22 3Q3 9 4 34')),
};
