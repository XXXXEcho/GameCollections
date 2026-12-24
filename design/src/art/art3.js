// 四张「使坏」牌的插画：串炮、翻修石板、喊你吃饭、台风。画布 200 x 200，只用 C D L P K 五个颜色变量
const n = (v) => String(+v.toFixed(1)), rad = (d) => (d * Math.PI) / 180;
const at = (cx, cy, r, d) => `${n(cx + Math.cos(rad(d)) * r)} ${n(cy + Math.sin(rad(d)) * r)}`;
const rays = (cx, cy, count, r, off = 0) => { const s = 360 / count; return Array.from({ length: count }, (_, i) => `M${cx} ${cy}L${at(cx, cy, r, off + i * s)}L${at(cx, cy, r, off + i * s + s / 2)}Z`).join(''); };
const star = (cx, cy, count, R, r, off = 0) => 'M' + Array.from({ length: count * 2 }, (_, i) => at(cx, cy, i % 2 ? r : R, off + (i * 180) / count)).join('L') + 'Z';

// 串炮：一对一对斜挂在引线上
const cracker = (y, s) => `<g transform="translate(100 ${y}) rotate(${s > 0 ? 28 : 152})"><rect x="7" y="-9" width="52" height="18" rx="3" fill="C" stroke="K" stroke-width="3.5"/><path d="M17 -8V8M49 -8V8" stroke="P" stroke-width="4"/></g>`;

// 石板路：横缝越远越密，竖缝朝远处收拢，错缝
const VY = -60, rowsY = [0, 20, 44, 74, 110, 158, 214];
const joints = rowsY.slice(1).map((y1, r) => { const y0 = rowsY[r]; let s = `M0 ${y1}H200`; for (let c = -3; c <= 3; c++) { const k = (c + (r % 2 ? 0 : 0.5)) * 0.4, a = 100 + k * (y0 - VY), b = 100 + k * (y1 - VY); if (Math.min(a, b) < 200 && Math.max(a, b) > 0) s += `M${n(a)} ${y0}L${n(b)} ${y1}`; } return s; }).join('');

// 台风：中间一团，甩出两条越来越细的旋臂。arms 是每条旋臂的 [起始角, 扫过的角度]
const curve = (q, close) => { const m = (a, b) => `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`; return close ? `M${m(q[q.length - 1], q[0])}` + q.map((p, i) => `Q${n(p[0])} ${n(p[1])} ${m(p, q[(i + 1) % q.length])}`).join('') + 'Z' : `M${n(q[0][0])} ${n(q[0][1])}` + q.slice(1, -1).map((p, i) => `Q${n(p[0])} ${n(p[1])} ${m(p, q[i + 2])}`).join(''); };
const CX = 106, CY = 70, SQ = 0.82, ro = (p) => 23 + 0.185 * p, pt = (d, r) => [CX + Math.cos(rad(d)) * r, CY + Math.sin(rad(d)) * r * SQ];
const storm = (arms) => {
  const q = [];
  for (const [base, T] of arms) {
    for (let p = 0; p <= T; p += 30) q.push(pt(base + p, ro(p)));
    for (let p = T - 30; p >= 195; p -= 30) q.push(pt(base + p, ro(p - 180) + Math.min(9, (p - 180) * 0.3) + 24.3 * Math.pow((p - 180) / (T - 180), 2.6)));
  }
  return curve(q, true);
};
const streak = (base, from, to, inset) => { const q = []; for (let p = from; p <= to; p += 30) q.push(pt(base + p, ro(p) - inset)); return curve(q); };
const tile = (x, y, d, k) => `<path d="M-12 -6Q0 -13 12 -6V8Q0 1 -12 8Z" fill="L" stroke="K" stroke-width="3.4" stroke-linejoin="round" transform="translate(${x} ${y}) rotate(${d}) scale(${k})"/>`;

module.exports = {
  fire: `<rect width="200" height="200" fill="C"/><path d="${rays(100, 94, 14, 190, 6)}" fill="D"/>
<path d="${star(100, 93, 18, 92, 74, 0)}" fill="P"/>
<path d="M100 0V150" stroke="K" stroke-width="5"/><path d="M62 9H138" stroke="K" stroke-width="9" stroke-linecap="round"/>
${[28, 55, 82, 109].map((y) => cracker(y, -1) + cracker(y, 1)).join('')}
<path d="${star(100, 158, 9, 40, 20, -90)}" fill="L" stroke="K" stroke-width="3.5" stroke-linejoin="round"/>
<path d="${star(100, 158, 9, 24, 12, -90)}" fill="P"/><circle cx="100" cy="158" r="6" fill="C"/>
<g fill="P"><path d="M12 142l12 -5 4 10 -12 5ZM42 178l11 6 -5 10 -11 -6ZM176 137l12 5 -4 10 -12 -5ZM147 184l11 -6 5 10 -11 6Z"/></g><g fill="L"><path d="M15 168l10 5 -4 9 -10 -5ZM175 173l10 -5 4 9 -10 5ZM10 26l10 -5 4 9 -10 5ZM180 21l10 5 -4 9 -10 -5Z"/></g>`,

  fix: `<rect width="200" height="200" fill="C"/><path d="${joints}" fill="none" stroke="D" stroke-width="4"/>
<path d="M66 110H134L144 158H56Z" fill="K"/>
<g transform="translate(95 97) rotate(-38)"><path d="M0 -50V82" stroke="K" stroke-width="15"/><path d="M0 -50V82" stroke="L" stroke-width="8"/><path d="M-24 -46V-78Q-22 -96 0 -110Q22 -96 24 -78V-46Q12 -42 0 -42T-24 -46Z" fill="P"/><path d="M0 -110Q22 -96 24 -78V-46Q12 -42 0 -42Z" fill="L"/><path d="M-24 -46V-78Q-22 -96 0 -110Q22 -96 24 -78V-46Q12 -42 0 -42T-24 -46Z" fill="none" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M0 -42V-80" stroke="K" stroke-width="2.6" stroke-linecap="round"/></g>
<g transform="translate(105 97) rotate(38)"><path d="M0 -102V82" stroke="K" stroke-width="15"/><path d="M0 -98V82" stroke="L" stroke-width="8"/><path d="M-59 -50Q-35 -91 0 -91T59 -50Q33 -68 0 -68T-59 -50Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M-44 -64Q-23 -79 0 -79T44 -64" fill="none" stroke="K" stroke-width="2.4"/><path d="M-12 -94H12V-64H-12Z" fill="P" stroke="K" stroke-width="3.5" stroke-linejoin="round"/></g>
<path d="M28 156L76 184 172 160V173L76 197 28 169Z" fill="D" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M28 156L122 134 172 160 76 184Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M62 156l14 -3M92 150l14 -3M80 168l14 -3M112 160l14 -3M126 150l10 -2" stroke="K" stroke-width="2.4" stroke-linecap="round"/>`,

  mom: `<rect width="200" height="200" fill="C"/><path d="M0 24H200M0 56H200M0 88H200M0 120H200M0 152H200M0 184H200M30 0V24M170 0V24M12 24V56M188 24V56M30 184V200M100 184V200M170 184V200" fill="none" stroke="D" stroke-width="3"/>
<circle cx="100" cy="86" r="82" fill="L" stroke="K" stroke-width="4"/><circle cx="100" cy="86" r="69" fill="D" stroke="K" stroke-width="3"/>
<path d="M62 30V142M138 30V142M34 62H166M34 112H166" fill="none" stroke="C" stroke-width="4"/>
<path d="M58 160Q60 128 92 122H126Q164 126 170 160Z" fill="K"/><path d="M86 124Q104 138 122 122L126 130Q104 148 82 131Z" fill="P"/>
<g transform="translate(106 80) rotate(-8)"><circle cx="10" cy="-47" r="16" fill="P" stroke="K" stroke-width="3.5"/><path d="M-10 -51L36 -41" stroke="K" stroke-width="4" stroke-linecap="round"/><ellipse cx="0" cy="-6" rx="40" ry="38" fill="P" stroke="K" stroke-width="3.5"/><path d="M-33 -4Q-31 38 -4 41Q28 38 31 -2Q14 -10 -8 -29Q-18 -10 -33 -4Z" fill="L" stroke="K" stroke-width="3"/><path d="M2 -32Q22 -26 31 -12M-16 -30Q-28 -24 -33 -12" fill="none" stroke="K" stroke-width="2.2" stroke-linecap="round"/><circle cx="-15" cy="-46" r="7.5" fill="C" stroke="K" stroke-width="3"/><circle cx="-15" cy="-46" r="2" fill="P"/><path d="M-26 3q6 -8 12 0M0 3q7 -8 13 0" fill="none" stroke="K" stroke-width="3" stroke-linecap="round"/><ellipse cx="-11" cy="23" rx="9" ry="11" fill="K"/><ellipse cx="-11" cy="29" rx="6" ry="4" fill="C"/></g>
<g transform="translate(136 114) rotate(-20)"><path d="M-14 28V-8a3.500 3.500 0 0 1 7 0V-17a3.500 3.500 0 0 1 7 0a3.500 3.500 0 0 1 7 0V-10a3.500 3.500 0 0 1 7 0V28Z" fill="L" stroke="K" stroke-width="3.5" stroke-linejoin="round"/><path d="M-7 -8V8M0 -15V8M7 -10V8" stroke="K" stroke-width="2"/><path d="M-17 28H17V38H-17Z" fill="P" stroke="K" stroke-width="3"/></g>
<path d="M62 68l-15 -11M57 85l-18 -5M56 102h-18" stroke="P" stroke-width="4.5" stroke-linecap="round"/>
<rect x="6" y="158" width="188" height="18" fill="P" stroke="K" stroke-width="4"/>
<path d="M22 132Q24 110 46 110T70 132Z" fill="P" stroke="K" stroke-width="3.5"/><path d="M14 130H78Q76 150 60 155V158H32V155Q16 150 14 130Z" fill="P" stroke="K" stroke-width="3.5" stroke-linejoin="round"/><path d="M20.5 141H71.5" stroke="C" stroke-width="5"/><path d="M34 124l5 -2M46 118l5 2M54 126l5 -2" stroke="L" stroke-width="3" stroke-linecap="round"/>`,

  storm: `<rect width="200" height="200" fill="C"/><circle cx="106" cy="72" r="98" fill="D"/>
<path d="${storm([[170, 405], [350, 375]])}" fill="P" stroke="K" stroke-width="3.5" stroke-linejoin="round"/>
<path d="${streak(170, 90, 330, 8)}${streak(350, 90, 300, 8)}" fill="none" stroke="L" stroke-width="3.4" stroke-linecap="round"/><ellipse cx="106" cy="70" rx="9" ry="7.4" fill="D" stroke="K" stroke-width="3.5"/>
<path d="M0 188H200V200H0Z" fill="K"/><path d="M6 195q8 -5 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0" fill="none" stroke="L" stroke-width="2.4"/>
<g transform="translate(5 0)"><path d="M16 156H76V188H16Z" fill="P" stroke="K" stroke-width="4"/><path d="M39 166H53V188H39Z" fill="K"/><path d="M23 166H32V176H23ZM60 166H69V176H60Z" fill="C" stroke="K" stroke-width="2.4"/>
<path d="M0 154Q15 150 23 124H68Q77 150 92 154V160H0Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M32 126L21 158M43 126L39 158M53 126L56 158" fill="none" stroke="K" stroke-width="2.6"/><path d="M60 124H68Q75 145 88 152L70 157Z" fill="K"/><path d="M66 132L75 128M69 141L80 136M72 150L85 144" stroke="L" stroke-width="2.6"/><path d="M17 123H58" stroke="K" stroke-width="7" stroke-linecap="round"/></g>
${tile(95, 130, -32, 1) + tile(114, 152, 24, 0.95) + tile(126, 122, -12, 0.95) + tile(158, 108, 26, 0.85)}
<path d="M130 190Q128 164 156 152" fill="none" stroke="K" stroke-width="14"/><path d="M130 190Q128 164 156 152" fill="none" stroke="L" stroke-width="7"/><path d="M126 176h9M130 164l8 4M141 155l5 7" stroke="K" stroke-width="2.4"/>
<path d="M154 153Q140 134 154 120Q157 132 163 138Q168 118 192 114Q181 126 176 138Q192 130 206 138Q190 141 181 149Q196 152 203 170Q188 160 174 161Q184 170 181 187Q165 172 154 153Z" fill="L" stroke="K" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M158 150Q168 132 180 122M160 151Q178 140 192 137M161 154Q180 152 194 161M160 156Q172 166 177 177" fill="none" stroke="K" stroke-width="2"/><path d="M153 160a5 5 0 1 0 .1 0ZM163 164a5 5 0 1 0 .1 0Z" fill="K"/>`
};
