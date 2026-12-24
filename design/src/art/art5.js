const f = (n) => String(+n.toFixed(1));
const rad = (d) => (d * Math.PI) / 180;
const at = (cx, cy, r, d) => [cx + Math.cos(rad(d)) * r, cy + Math.sin(rad(d)) * r];
const p = (cx, cy, r, d) => at(cx, cy, r, d).map(f).join(' ');
const rays = (cx, cy, n, half, off, r = 190) => Array.from({ length: n }, (_, i) => { const a = off + (i * 360) / n; return `M${cx} ${cy}L${p(cx, cy, r, a - half)}L${p(cx, cy, r, a + half)}Z`; }).join('');
const star = (cx, cy, n, R, r, off = -90) => 'M' + Array.from({ length: n * 2 }, (_, i) => p(cx, cy, i % 2 ? r : R, off + (i * 180) / n)).join('L') + 'Z';
const spokes = (cx, cy, n, r1, r2, off) => Array.from({ length: n }, (_, i) => `M${p(cx, cy, r1, off + (i * 360) / n)}L${p(cx, cy, r2, off + (i * 360) / n)}`).join('');
const scallop = (cx, cy, n, r, k, off = 0) => `M${p(cx, cy, r, off)}` + Array.from({ length: n }, (_, i) => `A${k} ${k} 0 0 1 ${p(cx, cy, r, off + ((i + 1) * 360) / n)}`).join('') + 'Z';

// ---- 开席：俯看的圆桌，六副碗筷，转盘上一条整鱼、两碟鱼丸
const feast = `<rect width="200" height="200" fill="C"/><path d="${rays(100, 100, 12, 7.5, 0)}" fill="D"/>
<circle cx="100" cy="100" r="90" fill="P" stroke="K" stroke-width="4"/>
${[0, 60, 120, 180, 240, 300].map((d) => `<g transform="rotate(${d - 5} 100 100)"><circle cx="100" cy="30" r="14.5" fill="D" stroke="K" stroke-width="3"/><circle cx="100" cy="30" r="9" fill="P"/><path d="M96 28h.1M103.5 26.5h.1M101 33.5h.1" stroke="C" stroke-width="3" stroke-linecap="round"/><path d="M121 18L120 47M128 20L126 48.5" stroke="K" stroke-width="3.2" stroke-linecap="round"/><circle cx="75.5" cy="40" r="6" fill="L" stroke="K" stroke-width="2.4"/></g>`).join('')}
<circle cx="100" cy="100" r="51" fill="D" stroke="K" stroke-width="3.4"/>
<path d="M66 73h.1M134 73h.1M66 127h.1M134 127h.1" stroke="L" stroke-width="13" stroke-linecap="round"/>
${[67, 133].map((y) => `<circle cx="100" cy="${y}" r="13.5" fill="P" stroke="K" stroke-width="2.4"/><path d="${[0, 72, 144, 216, 288].map((a) => `M${p(100, y, 6.4, a - 90)}h.1`).join('')}" stroke="C" stroke-width="6" stroke-linecap="round"/>`).join('')}
<ellipse cx="100" cy="100" rx="46" ry="18" fill="P" stroke="K" stroke-width="2.6"/>
<path d="M63 100Q83 82 112 96L129 89Q124 100 129 111L112 104Q83 118 63 100Z" fill="C" stroke="K" stroke-width="2" stroke-linejoin="round"/>
<path d="M79 92.5Q85 100 79 107.5M91 94q4 6 0 12M102 95.5q3 4.5 0 9" fill="none" stroke="P" stroke-width="2.4" stroke-linecap="round"/><circle cx="73" cy="98" r="2" fill="P"/>`;

// ---- 炮仗铺清仓：木箱里冒出大炮仗和一盘鞭炮，箱沿挂两串，中间一块降价牌
const tube = (x, y, d, h) => `<g transform="translate(${x} ${y}) rotate(${d})"><path d="M0 ${-h}q${d < 0 ? 3 : -3}-12 ${d < 0 ? -6 : 6}-15" stroke="P" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="-13" y="${-h}" width="26" height="${h}" rx="3" fill="P" stroke="K" stroke-width="3.4"/><path d="M-11.5 ${9 - h}h23v10h-23z" fill="C"/></g>`;
const string = (x, y, n) => { let a = '', b = '', c = ''; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const Y = y + i * 16.5, q = (t) => `${f(x + s * (3 + t * 0.86))} ${f(Y + t * 0.5)}`; a += `M${q(0)}L${q(21)}`; b += `M${q(2.4)}L${q(18.6)}`; c += `M${q(12.5)}L${q(16)}`; } return `<path d="M${x} ${y - 6}V${f(y + n * 16.5 - 6)}" stroke="K" stroke-width="3" fill="none"/><path d="${a}" stroke="K" stroke-width="12" fill="none"/><path d="${b}" stroke="P" stroke-width="7" fill="none"/><path d="${c}" stroke="C" stroke-width="7" fill="none"/>`; };
const crackers = `<rect width="200" height="200" fill="D"/><path d="${star(100, 96, 16, 135, 78)}" fill="C"/>
${tube(54, 128, -28, 74)}${tube(146, 128, 28, 74)}${tube(70, 128, -10, 94)}${tube(130, 128, 10, 94)}
<path d="${scallop(100, 82, 16, 35, 7, 0)}" fill="P" stroke="K" stroke-width="3.4" stroke-linejoin="round"/><circle cx="100" cy="82" r="30.5" fill="none" stroke="C" stroke-width="5"/><path d="${spokes(100, 82, 16, 20, 35, 0)}" stroke="K" stroke-width="2.2"/><circle cx="100" cy="82" r="20" fill="P" stroke="K" stroke-width="2.8"/><circle cx="100" cy="82" r="14" fill="none" stroke="C" stroke-width="3.4"/><path d="${spokes(100, 82, 10, 7, 20, 18)}" stroke="K" stroke-width="2.2"/><circle cx="100" cy="82" r="6.5" fill="K"/>
<path d="M20 112H180L172 188H28Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M23 137H177M26 163H174" stroke="K" stroke-width="2.6" fill="none"/>
${string(53, 113, 4)}${string(147, 113, 4)}
<path d="M100 120L118 133V176H82V133Z" fill="P" stroke="K" stroke-width="3.4" stroke-linejoin="round"/><path d="M100 114V133" stroke="K" stroke-width="2.6"/><circle cx="100" cy="133" r="3" fill="K"/><path d="M96 142h8v13h8l-12 14-12-14h8Z" fill="C"/>`;

// ---- 拗九粥：粗瓷碗里的黑糖粥，花生、桂圆、红枣，碗前一把瓷勺
const porridge = `<rect width="200" height="200" fill="C"/><circle cx="100" cy="84" r="90" fill="D"/>
<path d="M0 158H200V200H0Z" fill="L"/>
<path d="M70 32q-7-7 0-12.5t0-12.5M100 29q-7-7 0-12.5t0-12.5M130 32q-7-7 0-12.5t0-12.5" fill="none" stroke="P" stroke-width="4" stroke-linecap="round" opacity=".7"/>
<path d="M70 144H130V162H70Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M20 82Q22 138 68 152H132Q178 138 180 82Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M52 136q8-9 16 0t16 0 16 0 16 0 16 0 16 0" fill="none" stroke="C" stroke-width="4" stroke-linecap="round"/>
<ellipse cx="100" cy="82" rx="80" ry="45" fill="P" stroke="K" stroke-width="4"/><ellipse cx="100" cy="83" rx="69" ry="36" fill="K"/>
${[[66, 70, -22], [118, 62, 12], [104, 103, -8]].map(([x, y, d]) => `<g transform="translate(${x} ${y}) rotate(${d})"><path d="M-17 0C-17-10-5-10 0-5.5C5-10 17-10 17 0C17 10 5 10 0 5.5C-5 10-17 10-17 0Z" fill="P"/><path d="M-11-3v6M-6-3v6M11-3v6M6-3v6" stroke="K" stroke-width="1.8" stroke-linecap="round"/></g>`).join('')}
${[[66, 95, 16], [148, 77, -34], [96, 82, -10]].map(([x, y, d]) => `<g transform="translate(${x} ${y}) rotate(${d})"><ellipse rx="13" ry="8.5" fill="C" stroke="L" stroke-width="2.2"/><path d="M-7-1q4 3 7 0t7 0" fill="none" stroke="L" stroke-width="2"/></g>`).join('')}
${[[137, 98], [90, 60], [43, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8.5" fill="L"/><path d="M${x - 4.5} ${y + 0.5}q0.5-4.5 5-5" fill="none" stroke="P" stroke-width="2.4" stroke-linecap="round"/>`).join('')}
<path d="M30 177C30 161 52 158 70 161C86 164 90 171 104 171L154 165Q170 165 170 177T154 189L104 183C90 183 86 190 70 193C52 196 30 193 30 177Z" fill="P" stroke="K" stroke-width="3.4" stroke-linejoin="round"/><ellipse cx="61" cy="177" rx="21" ry="9" fill="L"/><path d="M112 177H156" stroke="K" stroke-width="2.2" stroke-linecap="round"/>`;

// ---- 新规则：狮钮石印，旁边一张告示，末尾盖着刚落下的印样（抽象迷宫，不是字）
const scales = Array.from({ length: 9 }, (_, r) => `M${r % 2 ? -20 : 0} ${r * 24 + 12}` + 'a20 20 0 0 1 40 0'.repeat(r % 2 ? 6 : 5)).join('');
const seal = `<rect width="200" height="200" fill="D"/><path d="${scales}" stroke="C" stroke-width="4" fill="none"/>
<path d="M104 20H192V182H104Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M179 32V84M165 32V84M151 32V70M137 32V84M123 32V58" stroke="C" stroke-width="5.5" stroke-linecap="round"/>
<path d="M111 97H185V175H111Z" fill="C"/>
<g transform="translate(108 96)"><path d="M34 10H10V70H46M58 70H70V10H46M10 34H21V21H48M70 46H59V59H32M21 46V59M59 34V21" fill="none" stroke="P" stroke-width="5"/><path d="M40 32L48 40 40 48 32 40Z" fill="P"/></g>
<path d="M72 74C64 58 72 50 68 42C78 42 78 32 74 22C92 24 100 50 88 78Z" fill="P" stroke="K" stroke-width="3.4" stroke-linejoin="round"/><path d="M82 34Q88 50 80 66" fill="none" stroke="K" stroke-width="2.2" stroke-linecap="round"/>
<path d="M10 110L24 100H90L76 110Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M24 106V72H58Q82 62 88 84Q92 104 84 104H58Q60 92 48 92L46 106Z" fill="P" stroke="K" stroke-width="3.4" stroke-linejoin="round"/><path d="M66 102Q60 82 74 80Q84 82 78 92" fill="none" stroke="K" stroke-width="2.4" stroke-linecap="round"/>
<path d="M10 110H76V182H10Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M76 110L90 100V172L76 182Z" fill="C" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M12 168H74V180H12Z" fill="C"/><path d="M12 132Q30 120 40 134T74 128M24 152Q38 142 52 154" fill="none" stroke="C" stroke-width="3" stroke-linecap="round"/>
<path d="${scallop(37, 58, 11, 26, 8.5, -90)}" fill="P" stroke="K" stroke-width="3.4" stroke-linejoin="round"/><circle cx="37" cy="60" r="18" fill="L" stroke="K" stroke-width="2.4"/>
<path d="M24 52q5-5 10 0M40 52q5-5 10 0" fill="none" stroke="K" stroke-width="3" stroke-linecap="round"/><circle cx="30" cy="57" r="2.8" fill="K"/><circle cx="44" cy="57" r="2.8" fill="K"/><path d="M32 60h10l-5 5Z" fill="K"/><path d="M26 67H48Q46 75 37 75T26 67Z" fill="K"/><path d="M30 68h14" stroke="P" stroke-width="2.4"/>`;
module.exports = { feast, crackers, porridge, seal };
