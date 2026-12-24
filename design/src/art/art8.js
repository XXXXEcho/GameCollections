// 八张牌：下雨天 / 赶集日 / 动土日 / 好收成 / 行情 / 划拳 / 捞鱼丸 / 数灯笼。只用 C D L P K
const n1 = (v) => +v.toFixed(1);
const pol = (cx, cy, r, a) => `${n1(cx + Math.cos(a) * r)} ${n1(cy + Math.sin(a) * r)}`;
const rays = (cx, cy, n, w, off = 0, r = 200) => `<path fill="D" d="${Array.from({ length: n }, (_, i) => { const a = off + (i * 2 * Math.PI) / n; return `M${cx} ${cy}L${pol(cx, cy, r, a)}L${pol(cx, cy, r, a + w)}Z`; }).join('')}"/>`;
const bg = (c = 'C') => `<rect width="200" height="200" fill="${c}"/>`;

// ---------- rain：俯视的油纸伞 ----------
const brolly = (cx, cy, r, ax, ay, a, b, band, bw, off = 0.16, n = 10) => { // 伞面是个朝 (ax, ay) 歪的圆顶，伞骨正好是二次曲线
  const T = (2 * Math.PI) / n, q = (u, k) => pol(cx + ax * (1 - k * k), cy + ay * (1 - k * k), r * k, off + u * T), top = `${cx + ax} ${cy + ay}`;
  const rim = (k, s) => `M${q(0, k)}` + Array.from({ length: n }, (_, i) => `Q${pol(cx + ax * (1 - k * k), cy + ay * (1 - k * k), r * k * s, off + (i + 0.5) * T)} ${q(i + 1, k)}`).join('') + 'Z';
  const mid = (i) => pol(cx + ax, cy + ay, r / 2, off + i * T);
  return `<path d="${rim(1, 0.88)}" fill="${a}"/>${b ? `
<path d="${Array.from({ length: n / 2 }, (_, i) => `M${top}Q${mid(2 * i)} ${q(2 * i, 1)}Q${pol(cx, cy, r * 0.88, off + (2 * i + 0.5) * T)} ${q(2 * i + 1, 1)}Q${mid(2 * i + 1)} ${top}`).join('')}" fill="${b}"/>` : ''}
<path d="${rim(0.72, 1)}" fill="none" stroke="${band}" stroke-width="${bw}"/>
<path d="${Array.from({ length: n }, (_, i) => `M${top}Q${mid(i)} ${q(i, 1)}`).join('')}" fill="none" stroke="K" stroke-width="2.2"/><path d="${rim(1, 0.88)}" fill="none" stroke="K" stroke-width="4.2" stroke-linejoin="round"/>
<circle cx="${cx + ax}" cy="${cy + ay}" r="${n1(r * 0.13)}" fill="P" stroke="K" stroke-width="3"/>`;
};

// ---------- fair：箩筐 ----------
const crate = (x) => `<path d="M${x - 42} 132Q${x - 46} 166 ${x - 26} 190H${x + 26}Q${x + 46} 166 ${x + 42} 132Z" fill="P" stroke="K" stroke-width="3.8" stroke-linejoin="round"/>
<path d="${[[140, 41, 1], [156, 39, -1], [172, 32, 1]].map(([y, w, d]) => (d + y > 172 ? '' : `M${x - w} ${y + 14}H${x + w}`) + [-1, 0, 1].map((i) => `M${n1(x + i * w * 0.34 - 4 * d)} ${y + 1}l${8 * d} 11`).join('')).join('')}" stroke="K" stroke-width="2.2" stroke-linecap="round"/><path d="M${x - 38} 132L${x - 18} 189M${x + 38} 132L${x + 18} 189" stroke="K" stroke-width="7"/><path d="M${x - 38} 132L${x - 18} 189M${x + 38} 132L${x + 18} 189" stroke="L" stroke-width="3"/>
<rect x="${x - 46}" y="127" width="92" height="10" rx="5" fill="L" stroke="K" stroke-width="3.4"/>`;

// ---------- duel：手，先描粗黑再描米白，五指连成一个整影 ----------
const hand = (d, palm, w) => `<path d="M-17 30V130M17 30V130" stroke="K" stroke-width="7"/><path d="${d}" fill="none" stroke="K" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${palm}" fill="P" stroke="K" stroke-width="7" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="P" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${palm}M-16 30H16V60H-16Z" fill="P"/>`;
const sleeve = (c, t) => `<path d="M-27 60L-44 150H44L27 60Z" fill="${c}" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M-26 50H26L29 66H-29Z" fill="${t}" stroke="K" stroke-width="3.4" stroke-linejoin="round"/>`;

// ---------- count：圆灯笼 ----------
const lan = (x, y, r, f, big) => { const w = n1(r * 1.1), c = n1(r * 0.42), h = n1(r * 0.2), t = n1(y - r), b = n1(y + r); return `<path d="M${n1(x - c * 0.5)} ${b}v${n1(r * 0.6)}M${x} ${b}v${n1(r * 0.8)}M${n1(x + c * 0.5)} ${b}v${n1(r * 0.6)}" stroke="P" stroke-width="${n1(r * 0.1 + 1)}" stroke-linecap="round"/>
<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${r}" fill="${f}" stroke="K" stroke-width="3.6"/><path d="M${x} ${t}C${n1(x - w * 0.9)} ${n1(y - r * 0.6)} ${n1(x - w * 0.9)} ${n1(y + r * 0.6)} ${x} ${b}C${n1(x + w * 0.9)} ${n1(y + r * 0.6)} ${n1(x + w * 0.9)} ${n1(y - r * 0.6)} ${x} ${t}Z${big ? '' : `M${x} ${t}V${b}`}" fill="none" stroke="K" stroke-width="2.2"/>
<path d="M${n1(x - c)} ${n1(t - h * 0.4)}h${n1(c * 2)}v${h}h${n1(-c * 2)}ZM${n1(x - c)} ${n1(b - h * 0.6)}h${n1(c * 2)}v${h}h${n1(-c * 2)}Z" fill="K" stroke="K" stroke-width="2" stroke-linejoin="round"/>${big ? [0, 72, 144, 216, 288].map((d) => `<ellipse cx="${x}" cy="${y - 10}" rx="6.5" ry="9" fill="C" transform="rotate(${d} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="4.5" fill="P"/>` : ''}`; };

// ---------- 铜钱、橘子、鱼丸 ----------
const coin = (x, y, r, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})"><circle cx="0" cy="0" r="${r}" fill="L" stroke="K" stroke-width="3"/><circle cx="0" cy="0" r="${n1(r * 0.7)}" fill="P"/><rect x="${n1(-r * 0.32)}" y="${n1(-r * 0.32)}" width="${n1(r * 0.64)}" height="${n1(r * 0.64)}" fill="K"/></g>`;
const orange = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="P" stroke="K" stroke-width="3.4"/><path d="M${x} ${n1(y - r * 0.6)}q${n1(r * 0.1)}-${n1(r * 0.8)} ${n1(r)}-${n1(r * 0.7)}q-${n1(r * 0.1)} ${n1(r * 0.8)}-${n1(r)} ${n1(r * 0.7)}Z" fill="C" stroke="K" stroke-width="2.4" stroke-linejoin="round"/><path d="M${n1(x - r * 0.5)} ${n1(y + r * 0.1)}q${n1(r * 0.1)} ${n1(r * 0.45)} ${n1(r * 0.6)} ${n1(r * 0.5)}" fill="none" stroke="L" stroke-width="3" stroke-linecap="round"/>`;
const ball = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="P" stroke="K" stroke-width="3.2"/><path d="M${n1(x - r * 0.55)} ${n1(y - r * 0.05)}Q${n1(x - r * 0.5)} ${n1(y - r * 0.55)} ${x} ${n1(y - r * 0.58)}" fill="none" stroke="L" stroke-width="3" stroke-linecap="round"/>`;

module.exports = {
  rain: `${bg('D')}<path d="M-6 12H206M-20 58H206M-8 104H206M-22 150H206M-4 196H206" fill="none" stroke="C" stroke-width="19" stroke-linecap="round" stroke-dasharray="11 22.5 3 22.5 17 22.5"/><path d="M-18 35H206M-2 81H206M-24 127H206M-10 173H206" fill="none" stroke="C" stroke-width="19" stroke-linecap="round" stroke-dasharray="6 22.5 15 22.5 9 22.5"/>
<path d="M34 118Q14 134 20 145Q30 152 48 132ZM58 130Q42 148 48 158Q58 164 74 140Z" fill="K" stroke="P" stroke-width="2.6" stroke-linejoin="round"/>
${brolly(144, 142, 46, 10, -13, 'L', '', 'P', 9, 0.3)}${brolly(80, 82, 64, 14, -19, 'P', 'L', 'C', 5)}
<path d="M20 -2L6 28M58 -8L49 12M136 6L122 36M172 -6L154 34M200 12L184 46M178 56L166 82M202 70L192 92M12 48L0 74M16 104L2 134M22 158L8 188M52 166L38 196M86 158L68 196M196 176L186 198M118 188L112 201M150 58L145 70" stroke="P" stroke-width="4.2" stroke-linecap="round"/>`,

  fair: `${bg()}${rays(100, 96, 16, 0.2, 0.1)}<circle cx="100" cy="92" r="30" fill="C"/>
<path d="M8 130L50 32L92 130M108 130L150 32L192 130" fill="none" stroke="P" stroke-width="3"/>
<path d="M4 48Q100 6 196 48" fill="none" stroke="K" stroke-width="12" stroke-linecap="round"/><path d="M6 47.500Q100 6.5 194 47.5" fill="none" stroke="P" stroke-width="5" stroke-linecap="round"/>
<path d="M40 130Q6 112 10 72Q36 76 48 130ZM44 130Q22 88 42 50Q68 82 60 130Z" fill="L" stroke="K" stroke-width="3" stroke-linejoin="round"/><path d="M38 118Q30 96 18 82M50 118Q50 88 43 64" fill="none" stroke="K" stroke-width="2.2" stroke-linecap="round"/>
<path d="M72 80Q58 70 64 54Q73 58 76 68Q76 54 88 48Q94 62 83 74Q92 68 99 76Q90 88 78 86Z" fill="L" stroke="K" stroke-width="3" stroke-linejoin="round"/><path d="M62 134Q58 86 76 80Q96 84 90 134Z" fill="P" stroke="K" stroke-width="3.4" stroke-linejoin="round"/><path d="M67 92H74M91 97H84M92 108H86" stroke="K" stroke-width="2.2" stroke-linecap="round"/>
<path d="M116 134C102 106 112 72 132 54C148 74 154 106 146 134Z" fill="P" stroke="K" stroke-width="3.6" stroke-linejoin="round"/><path d="M111 94Q126 104 146 92" fill="none" stroke="K" stroke-width="2.6"/><circle cx="131" cy="77" r="4.5" fill="K"/>
<path d="M152 134Q154 104 166 90L154 62Q168 62 174 74Q182 60 194 64L182 92Q192 112 186 134Z" fill="L" stroke="K" stroke-width="3.6" stroke-linejoin="round"/><path d="M165 71L171 84M184 71L178 84" stroke="K" stroke-width="2.2" stroke-linecap="round"/>
${crate(50)}${crate(150)}
<circle cx="66" cy="121" r="15" fill="P" stroke="K" stroke-width="3.4"/><path d="M66 114l-9-5 8 0 3-7 2 7 8 1-8 4Z" fill="C" stroke="K" stroke-width="2.2" stroke-linejoin="round"/><circle cx="34" cy="122" r="17" fill="L" stroke="K" stroke-width="3.4"/><path d="M34 139V112M34 128Q24 126 22 116M34 122Q44 120 45 112" fill="none" stroke="K" stroke-width="2.2" stroke-linecap="round"/>
<path d="M102 98L122 112Q148 98 172 118Q184 130 186 146Q152 146 120 126L100 130L109 115Z" fill="P" stroke="K" stroke-width="3.6" stroke-linejoin="round"/><path d="M157 109Q151 124 158 139M130 116q5 5 10 1" fill="none" stroke="K" stroke-width="2.4" stroke-linecap="round"/><circle cx="170" cy="127" r="3.6" fill="K"/>`,

  build: `${bg()}${rays(120, 70, 16, 0.2, 0.05)}
<rect x="-4" y="166" width="208" height="40" fill="P" stroke="K" stroke-width="4"/><path d="M-6 172H40V196H-6ZM46 172H100V196H46ZM106 172H160V196H106ZM166 172H206V196H166Z" fill="L" stroke="K" stroke-width="2.6" stroke-linejoin="round"/>
<rect x="-4" y="134" width="80" height="32" fill="P" stroke="K" stroke-width="4"/><path d="M-6 138H12V162H-6ZM18 138H72V162H18Z" fill="L" stroke="K" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M80 166Q80 154 90 154Q92 138 104 142Q116 140 122 150Q134 144 144 153Q156 148 166 157Q182 154 188 166Z" fill="P" stroke="K" stroke-width="3.4" stroke-linejoin="round"/>
<path d="M32 0V66" stroke="P" stroke-width="3"/><path d="M23 60H41V72L50 80L32 120L14 80L23 72Z" fill="P" stroke="K" stroke-width="3.6" stroke-linejoin="round"/><path d="M14 80H50L32 120Z" fill="L" stroke="K" stroke-width="2.6" stroke-linejoin="round"/>
<g transform="translate(98 156) rotate(-52)"><path d="M82 0H100Q106 0 106 -7V-14" fill="none" stroke="K" stroke-width="9" stroke-linejoin="round"/><path d="M0 0Q34 -40 78 -36Q88 0 78 36Q34 40 0 0Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M0 0H82Q82 20 78 36Q34 40 0 0Z" fill="L" stroke="K" stroke-width="2.6" stroke-linejoin="round"/><rect x="98" y="-26" width="58" height="22" rx="10" fill="P" stroke="K" stroke-width="4"/><path d="M110 -26V-4" stroke="K" stroke-width="4"/></g>`,

  harvest: `${bg()}${rays(80, 84, 16, 0.2, 0.1)}<path d="M0 176H200V200H0Z" fill="D"/>
<g transform="translate(84 80) rotate(-42)"><rect x="-11" y="-98" width="22" height="22" rx="7" fill="P" stroke="K" stroke-width="3.6"/><path d="M-68 0C-66 -50 -36 -84 0 -84S66 -50 68 0Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M-62 -26Q0 0 62 -26M-49 -52Q0 -30 49 -52M-26 -75Q0 -64 26 -75" fill="none" stroke="K" stroke-width="2.2"/><path d="M0 -84V-12M-4 -84Q-34 -56 -36 -8M4 -84Q34 -56 36 -8" fill="none" stroke="K" stroke-width="2.2"/>
<ellipse cx="0" cy="0" rx="70" ry="24" fill="P" stroke="K" stroke-width="4"/><ellipse cx="0" cy="2" rx="59" ry="17" fill="K"/></g>
${orange(114, 74, 19)}${orange(72, 116, 20)}${orange(106, 108, 24)}${coin(148, 100, 19, 20)}${orange(56, 160, 23)}${coin(102, 154, 21, -14)}${orange(148, 145, 25)}${coin(180, 178, 16, 30)}${coin(18, 182, 14, 10)}${coin(132, 181, 15, 35)}`,

  stock: `${bg('D')}<path d="M0 22H200M0 44H200M0 66H200M0 88H200" stroke="C" stroke-width="3"/>
<path d="M14 82L52 48L78 68L120 30L140 47L168 22" fill="none" stroke="K" stroke-width="17" stroke-linejoin="round" stroke-linecap="round"/><path d="M155 12L190 8L184 42Z" fill="P" stroke="K" stroke-width="7" stroke-linejoin="round"/><path d="M14 82L52 48L78 68L120 30L140 47L168 22" fill="none" stroke="P" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><path d="M155 12L190 8L184 42Z" fill="P"/>
<rect x="14" y="98" width="172" height="92" rx="6" fill="L" stroke="K" stroke-width="4"/><path d="M16 122V100H38ZM162 100H184V122ZM184 166V188H162ZM38 188H16V166Z" fill="P" stroke="K" stroke-width="2.4" stroke-linejoin="round"/><rect x="26" y="109" width="148" height="70" fill="D" stroke="K" stroke-width="3"/>
<path d="M44 109V179M72 109V179M100 109V179M128 109V179M156 109V179" stroke="P" stroke-width="3"/><path d="M26 132H174" stroke="K" stroke-width="9"/><path d="M26 132H174" stroke="L" stroke-width="4"/>
${[[44, 1, 1], [72, 0, 2], [100, 1, 2], [128, 0, 3], [156, 1, 3]].map(([x, u, n]) => [u ? 123 : 116, ...[0, 1, 2].map((i) => (i < n ? 143 + i * 12 : 172 - (2 - i) * 12))].map((y) => `<ellipse cx="${x}" cy="${y}" rx="12.5" ry="6" fill="P" stroke="K" stroke-width="2.6"/>`).join('')).join('')}`,

  duel: `${bg()}${rays(101, 158, 24, 0.13, 0.07, 240)}<path d="M0 184H200V200H0Z" fill="K"/><path d="M80 152H122Q121 176 110 182V188H92V182Q81 176 80 152Z" fill="P" stroke="K" stroke-width="3.6" stroke-linejoin="round"/><ellipse cx="101" cy="152" rx="21" ry="6" fill="L" stroke="K" stroke-width="3"/>
<g transform="translate(48 112) rotate(10)">${hand('M-17 -20L-31 -72M0 -20L9 -78', 'M-29 -14Q-26 -24 -18 -26H20Q31 -26 31 -14V18Q28 34 14 38H-14Q-29 30 -29 14Z', 16)}<path d="M8 -20Q14 -30 20 -20V-2Q14 6 8 -2ZM20 -20Q27 -28 31 -18V-4Q26 4 20 -2Z" fill="P" stroke="K" stroke-width="2.6" stroke-linejoin="round"/><path d="M-27 2Q-14 -10 0 -6L14 -3Q20 4 12 9L-2 8Q-10 10 -16 20" fill="P" stroke="K" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>${sleeve('L', 'D')}</g>
<g transform="translate(148 112) rotate(-10)">${hand('M-20 -18L-31 -62M-7 -20L-11 -77M7 -20L11 -75M20 -16L32 -58M20 16L43 -10', 'M-28 -20H28V18Q24 34 14 38H-14Q-28 30 -28 14Z', 13)}<path d="M-18 2Q-2 -8 18 -5M-20 12Q-2 2 6 26" fill="none" stroke="K" stroke-width="2.6" stroke-linecap="round"/>${sleeve('D', 'L')}</g>`,

  fishball: `${bg()}${rays(90, 84, 16, 0.2, 0.1)}
<ellipse cx="100" cy="164" rx="90" ry="20" fill="L" stroke="K" stroke-width="4"/>${ball(38, 162, 12)}${ball(60, 169, 13.5)}${ball(154, 168, 13)}<path d="M96 172h18M108 164h16" stroke="P" stroke-width="3" stroke-linecap="round"/>
<path d="M10 164Q14 176 24 202H176Q186 176 190 164Q176 184 100 184T10 164Z" fill="K" stroke="K" stroke-width="3" stroke-linejoin="round"/><path d="M40 193Q100 201 160 193" fill="none" stroke="L" stroke-width="3" stroke-linecap="round"/>
<path d="M132 98L204 18" stroke="K" stroke-width="16"/><path d="M132 98L204 18" stroke="P" stroke-width="8.5"/><path d="M144 76L154 85M162 56L172 65M180 36L190 45" stroke="K" stroke-width="3"/>
<path d="M18 74Q6 60 18 46T18 16M34 44Q26 34 34 24T34 4" fill="none" stroke="P" stroke-width="4.5" stroke-linecap="round" opacity=".7"/>
<ellipse cx="86" cy="94" rx="58" ry="14" fill="D" stroke="K" stroke-width="3.5"/>${ball(52, 82, 17)}${ball(120, 82, 17)}${ball(70, 58, 17)}${ball(103, 58, 17)}${ball(86, 86, 18)}
<path d="M28 94Q34 138 86 140Q138 138 144 94Q134 108 86 108T28 94Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M44 106L66 138M62 108L92 140M86 108L116 134M108 108L132 124M128 106L106 138M110 108L80 140M86 108L56 134M64 108L40 124" stroke="K" stroke-width="2"/><path d="M66 141q-8 14 0 14t0-14ZM110 141q-8 14 0 14t0-14Z" fill="P" stroke="K" stroke-width="2.4"/>`,

  count: `${bg('D')}<circle cx="70" cy="86" r="66" fill="C"/><circle cx="138" cy="46" r="42" fill="C"/><circle cx="164" cy="128" r="50" fill="C"/><circle cx="32" cy="152" r="36" fill="C"/><circle cx="110" cy="164" r="32" fill="C"/>
<path d="M70 0V50M136 0V40M166 0V120M30 0V150M110 0V160" stroke="L" stroke-width="2.6"/>
${lan(30, 150, 20, 'L')}${lan(110, 162, 16, 'P')}${lan(166, 126, 26, 'P')}${lan(136, 46, 24, 'L')}${lan(70, 84, 43, 'P', 1)}`
};
