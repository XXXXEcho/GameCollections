// 四张牌：抄近巷 / 借过借过 / 太平燕 / 这顿算他的。只用 C D L P K 五个颜色变量
const n1 = (v) => +v.toFixed(1);
const rays = (cx, cy, n, w, off = 0, r = 200) => `<path fill="D" d="${Array.from({ length: n }, (_, i) => { const a = off + (i * 2 * Math.PI) / n, b = a + w; return `M${cx} ${cy}L${n1(cx + Math.cos(a) * r)} ${n1(cy + Math.sin(a) * r)}L${n1(cx + Math.cos(b) * r)} ${n1(cy + Math.sin(b) * r)}Z`; }).join('')}"/>`;
const flip = (s) => `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`;

// ---------- walk：左墙画一遍，右墙镜像 ----------
const far = 'M44 86C52 86 51 69 58 68C67 67 66 87 77 85', near = 'M-12 58C2 58 -2 30 14 28C38 26 31 65 50 62Q56 61 59 56';
const coping = (d, w) => `<path d="${d}" fill="none" stroke="K" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="L" stroke-width="${n1(w * 0.46)}"/><path d="${d}" fill="none" stroke="K" stroke-width="${n1(w * 0.5)}" stroke-dasharray="${n1(w * 0.17)} ${n1(w * 0.42)}"/>`;
const wall = `<path d="${far}L72 86V136L46 158Z" fill="L" stroke="K" stroke-width="3"/>${coping(far, 8)}
<path d="${near}L50 62V155L-10 200Z" fill="P" stroke="K" stroke-width="3.5"/><path d="M-10 172L50 134V155L-10 200Z" fill="L" stroke="K" stroke-width="2.4"/>${coping(near, 13)}`;

const leaf = [[183, 62, 1], [182, 68, -1], [179, 80, 1], [175, 86, -1], [173, 95, 1], [178, 104, -1], [193, 70, -1], [190, 84, 1], [177, 106, 1]].map(([x, y, s]) => `M${x} ${y}q${7 * s}-4 ${11 * s} 4q${-8 * s} 4${-11 * s < 0 ? '' : ' '}${-11 * s}-4Z`);

// ---------- swap：半身人像，转 180 度就是另一个人 ----------
const basket = (x, y, r) => `<path d="M${x - 19} ${y + r}h38q-1 20-11 20h-16q-10 0-11-20Z" fill="P" stroke="K" stroke-width="3" stroke-linejoin="round"/><path d="M${x - 15} ${y + r}L${x} ${y}l15 ${r}M${x - 17} ${y + r + 8}h34M${x - 6} ${y + r}l1 19M${x + 6} ${y + r}l-1 19" fill="none" stroke="K" stroke-width="2.300"/>`;
const porter = (c, t) => `<path d="M12 22H44M4 36H36M14 50H48" stroke="${t}" stroke-width="4" stroke-linecap="round"/>${basket(24, 80, 12)}${basket(175, 49, 11)}
<path d="M54 113Q56 74 80 66L120 60Q136 64 140 90Z" fill="${c}" stroke="K" stroke-width="3.5"/><path d="M76 86Q72 96 72 108M105 82L108 98" fill="none" stroke="${c === 'L' ? 'K' : 'L'}" stroke-width="2.6" stroke-linecap="round"/>
<path d="M90 64L105 82L114 60Z" fill="P" stroke="K" stroke-width="2.4"/>
<path d="M80 28V44Q83 62 101 62Q119 60 121 47L127 43L121 37V28Z" fill="P" stroke="K" stroke-width="3" stroke-linejoin="round"/><path d="M79 34H92Q91 46 84 50Q79 44 79 34Z" fill="K"/><path d="M98 45q4-4 8 0M112 44q3-3 6 0M103 52q6 5 11-1" fill="none" stroke="K" stroke-width="2.4" stroke-linecap="round"/>
<path d="M14 84Q100 75 186 50" fill="none" stroke="K" stroke-width="8.500" stroke-linecap="round"/><path d="M16 83.500Q100 74.500 184 50.500" fill="none" stroke="P" stroke-width="3"/>
<path d="M121 73L141 83L149 62" fill="none" stroke="K" stroke-width="17" stroke-linejoin="round"/><path d="M117 71L141 83L149 62" fill="none" stroke="${c}" stroke-width="10.500" stroke-linejoin="round"/><circle cx="150" cy="58" r="8.500" fill="P" stroke="K" stroke-width="3"/>
<path d="M50 37Q88 25 99 5Q114 21 152 29Q102 42 50 37Z" fill="P" stroke="K" stroke-width="3.5" stroke-linejoin="round"/><path d="M99 6Q92 24 78 36M99 6Q104 24 106 36M99 6Q114 22 130 32" fill="none" stroke="K" stroke-width="2"/>`;

// ---------- calm：扁肉燕，碗边的水纹左右对称 ----------
const yan = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-17 4Q-15 -7 -5 -8L-10 -17L-2 -14L3 -18L5 -13L12 -15L6 -8Q16 -6 17 4Q14 13 0 13T-17 4Z" fill="P" stroke="K" stroke-width="2.8" stroke-linejoin="round"/><path d="M-5 -8Q0 -5 6 -8M-3 -4L-7 3M4 -4L8 3" fill="none" stroke="K" stroke-width="2" stroke-linecap="round"/></g>`;
const by = (x) => n1(169 - ((x - 100) / 63) ** 2 * 11), wave = 'M37 ' + by(37) + Array.from({ length: 7 }, (_, i) => `Q${46 + i * 18} ${n1(by(46 + i * 18) + (i % 2 ? -10 : 10))} ${55 + i * 18} ${by(55 + i * 18)}`).join('');

// ---------- half：握筷子的手 ----------
const stick = 'M-24 -35L85 35.500M-30 -20L85 48';
const hand = (c, cuff) => `<g transform="translate(40 49) rotate(25) scale(.88)"><path d="M-90 -24L-24 -19V20L-90 26Z" fill="${c}" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M-24 -13C-14 -18 -6 -26 8 -25C22 -24 34 -14 41 -2Q43 6 35 6Q41 13 32 15Q32 23 22 21Q18 28 8 24C-4 24 -14 18 -24 15Z" fill="P" stroke="K" stroke-width="3.6" stroke-linejoin="round"/>
<path d="M35 6Q26 -8 12 -11M22 21Q14 18 5 18" fill="none" stroke="K" stroke-width="2.6" stroke-linecap="round"/><path d="M-36 -21L-22 -20V21L-36 22Z" fill="${cuff}" stroke="K" stroke-width="3" stroke-linejoin="round"/>
<path d="${stick}" fill="none" stroke="K" stroke-width="8" stroke-linecap="round"/><path d="${stick}" fill="none" stroke="P" stroke-width="3" stroke-linecap="round"/>
<path d="M-16 -4C-4 -10 14 -8 28 -2Q35 4 27 8C16 8 4 13 -14 10" fill="P" stroke="K" stroke-width="3" stroke-linejoin="round"/></g>`;

module.exports = {
  walk: `<rect width="200" height="200" fill="C"/>${rays(100, 50, 14, 0.2, 0.1)}<circle cx="100" cy="50" r="31" fill="L"/>
<path d="M66 136H134L210 200H-10Z" fill="D"/><path d="M84 136H116L142 200H58Z" fill="L" opacity=".6"/>
<rect x="68" y="88" width="64" height="50" fill="D" stroke="K" stroke-width="3"/><path d="M84 138V113Q84 98 100 98Q116 98 116 113V138Z" fill="P" stroke="K" stroke-width="3"/>${coping('M66 87H134', 9)}
<path d="M92 84Q88 70 98 62L96 50L101 54H106L111 50L110 62Q112 66 109 72V84ZM94 83Q80 86 80 73" fill="K" stroke="K" stroke-width="2.4" stroke-linejoin="round"/>
${wall}${flip(wall)}
<path d="M14 96L36 94V122L14 130Z" fill="D" stroke="K" stroke-width="3" stroke-linejoin="round"/><path d="M21 96V127M29 95V124M14 107L36 103M14 118L36 112" stroke="P" stroke-width="2" fill="none"/>
<path d="M176 48Q188 66 176 84T178 106M190 58Q196 72 190 86" fill="none" stroke="C" stroke-width="2.600"/><path d="${leaf.join('')}" fill="C"/>
<ellipse cx="100" cy="150" rx="10" ry="4" fill="P" stroke="K" stroke-width="2.4"/><ellipse cx="90" cy="165" rx="15" ry="6" fill="P" stroke="K" stroke-width="3"/><ellipse cx="112" cy="185" rx="22" ry="8" fill="P" stroke="K" stroke-width="3.500"/>`,

  swap: `<rect width="200" height="200" fill="C"/><path d="M0 126L200 74V200H0Z" fill="L"/>
${porter('L', 'D')}<g transform="rotate(180 100 100)">${porter('D', 'C')}</g><path d="M-4 127L204 73" stroke="K" stroke-width="4"/>`,

  calm: `<rect width="200" height="200" fill="C"/>${rays(100, 116, 16, 0.2, 0.1)}<circle cx="100" cy="62" r="58" fill="D"/>
<g transform="translate(112 45) rotate(38) scale(.92)"><path d="M0 -38L4 -30Q10 -25 9 -13Q40 -28 74 14Q38 -4 8 8Q9 24 22 46Q6 34 0 20Q-6 34 -22 46Q-9 24 -8 8Q-38 -4 -74 14Q-40 -28 -9 -13Q-10 -25 -4 -30Z" fill="P" stroke="K" stroke-width="3.800" stroke-linejoin="round"/><path d="M8 7Q38 -5 70 11Q40 -18 7 -4ZM-8 7Q-38 -5 -70 11Q-40 -18 -7 -4Z" fill="L"/><path d="M8 -3Q38 -17 60 2M-8 -3Q-38 -17 -60 2" fill="none" stroke="K" stroke-width="2.2"/><path d="M-7 -17Q0 -7 7 -17Q0 -21 -7 -17Z" fill="C"/><circle cx="2" cy="-26" r="2.200" fill="K"/></g>
<path d="M77 61L69 65.500Q48 78 62 91Q74 102 64 118M103.500 82L102 90Q100 98 110 104Q120 110 114 124" fill="none" stroke="P" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<ellipse cx="100" cy="130" rx="76" ry="22" fill="P" stroke="K" stroke-width="4"/><ellipse cx="100" cy="131" rx="67" ry="16" fill="L" stroke="K" stroke-width="2.4"/>
${yan(49, 125, -14)}${yan(151, 124, 12)}<ellipse cx="90" cy="122" rx="24" ry="18" fill="P" stroke="K" stroke-width="3"/><path d="M75 117Q80 109 90 109" fill="none" stroke="L" stroke-width="3" stroke-linecap="round"/>${yan(120, 134, 4)}
<path d="M24 130Q28 172 72 184H128Q172 172 176 130Q168 152 100 152Q32 152 24 130Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M72 184H128L124 193H76Z" fill="L" stroke="K" stroke-width="3" stroke-linejoin="round"/>
<path d="${wave}" fill="none" stroke="C" stroke-width="4" stroke-linecap="round"/>`,

  half: `<rect width="200" height="200" fill="C"/>${rays(100, 116, 16, 0.2, 0.1)}<path d="M0 158H200V200H0Z" fill="D"/><path d="M0 158H200" stroke="L" stroke-width="3"/>
<ellipse cx="96" cy="132" rx="52" ry="13" fill="L" stroke="K" stroke-width="4"/>
${hand('L', 'D')}${flip(hand('P', 'C'))}<circle cx="100" cy="117" r="15" fill="P" stroke="K" stroke-width="3.500"/><path d="M91 113q3-6 9-6" fill="none" stroke="L" stroke-width="3" stroke-linecap="round"/>
<path d="M44 132Q48 174 76 184H116Q144 174 148 132Q140 146 96 146Q52 146 44 132Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M56 157Q96 170 136 157" fill="none" stroke="C" stroke-width="4"/>
<path d="M124 183H152M116 192H156" stroke="L" stroke-width="3" stroke-linecap="round"/>
<path d="M156 150L188 143L197 184L190 182L187 188L180 185L177 191L170 187L165 192Z" fill="P" stroke="K" stroke-width="3" stroke-linejoin="round"/><path d="M164 157L184 152.500M166 166L186 161.500" stroke="L" stroke-width="3"/>`,
};
