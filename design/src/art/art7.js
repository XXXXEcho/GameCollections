// 八张新牌的插画：自行车、电动车、汽车、撒钉子、拖车、保险单、委托、百货行。画布 200 x 200，只用 C D L P K 五个颜色变量
const n = (v) => String(+v.toFixed(1)), rad = (d) => (d * Math.PI) / 180;
const at = (cx, cy, r, d) => `${n(cx + Math.cos(rad(d)) * r)} ${n(cy + Math.sin(rad(d)) * r)}`;
const seq = (c, f) => Array.from({ length: c }, (_, i) => f(i)).join('');
const rays = (cx, cy, c, r, off = 0) => `<path fill="D" d="${seq(c, (i) => `M${cx} ${cy}L${at(cx, cy, r, off + (i * 360) / c)}L${at(cx, cy, r, off + ((i + 0.5) * 360) / c)}Z`)}"/>`;
const star = (cx, cy, c, R, r, off = 0) => 'M' + Array.from({ length: c * 2 }, (_, i) => at(cx, cy, i % 2 ? r : R, off + (i * 180) / c)).join('L') + 'Z';
const spokes = (cx, cy, c, r0, r, off = 0) => seq(c, (i) => `M${at(cx, cy, r0, off + (i * 360) / c)}L${at(cx, cy, r, off + (i * 360) / c)}`);
const bg = (k) => `<rect width="200" height="200" fill="${k}"/>`;
// 空心管子：先描一道粗黑，再压一道细的浅色
const pipe = (d, w, k, o = 7) => `<path d="${d}" fill="none" stroke="K" stroke-width="${w + o}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d, k, w = 4) => `<path d="${d}" fill="${k}" stroke="K" stroke-width="${w}" stroke-linejoin="round"/>`;
const line = (d, k = 'K', w = 2.4, o = '') => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o}/>`;
const dot = (x, y, r, k, w = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}"${w ? ` stroke="K" stroke-width="${w}"` : ''}/>`;

const bikeWheel = (x) => dot(x, 138, 37, 'P', 8) + line(spokes(x, 138, 10, 6, 33, 18), 'K', 2) + dot(x, 138, 7, 'K');
const flower = (x, y, r) => `<path d="${seq(5, (i) => { const [a, b] = at(x, y, r * 0.62, i * 72 - 90).split(' '); return `M${n(a - r / 2)} ${b}a${n(r / 2)} ${n(r / 2)} 0 1 0 ${r} 0a${n(r / 2)} ${n(r / 2)} 0 1 0 ${-r} 0`; })}" fill="P" stroke="K" stroke-width="2.4"/>` + dot(x, y, n(r * 0.6), 'P') + dot(x, y, n(r * 0.28), 'C');

// 钉子：原点在正中，尖朝上，全长 66
const nail = (x, y, d, s = 1) => `<path d="M-5 24V-20L0 -36 5 -20V24ZM-13 24H13V32H-13Z" fill="P" stroke="K" stroke-width="3.6" stroke-linejoin="round" transform="translate(${x} ${y}) rotate(${d})${s === 1 ? '' : ` scale(${s})`}"/>`;
// 火漆：边缘不齐的一滩，点与点之间取中点连成圆滑曲线
const wax = (cx, cy, rs) => { const q = rs.map((v, i) => at(cx, cy, v, (i * 360) / rs.length).split(' ').map(Number)), m = (i) => { const a = q[i % q.length], b = q[(i + 1) % q.length]; return `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`; }; return `M${m(q.length - 1)}` + q.map((v, i) => `Q${v[0]} ${v[1]} ${m(i)}`).join('') + 'Z'; };
const link = (x, y) => pipe(`M${x - 6} ${y}v-9a6 6 0 0 1 12 0v9a6 6 0 0 1 -12 0Z`, 4, 'P', 6);
// 小圆车：汽车牌和拖车牌画的是同一辆
const car = shape('M12 146Q6 108 38 102Q48 56 92 52Q136 50 148 98Q188 100 195 132Q196 148 186 150H20Q13 150 12 146Z', 'P')
  + shape('M54 100Q62 69 90 67V100ZM100 67Q126 67 135 100H100Z', 'D', 3) + line('M65 92L78 76M110 92L122 78', 'L', 4)
  + line('M95 100V146M104 112H114M139 102Q136 122 126 132')
  + shape('M20 150Q20 112 54 112Q88 112 88 150ZM116 150Q116 112 150 112Q184 112 186 150Z', 'L')
  + [54, 150].map((x) => dot(x, 150, 23, 'K') + dot(x, 150, 13, 'P') + dot(x, 150, 5, 'C')).join('');

module.exports = {
  bike: `${bg('C')}${rays(100, 138, 16, 200, 5)}${dot(100, 92, 78, 'L')}<rect y="174" width="200" height="26" fill="D"/>${line('M10 187H52M74 187H128M150 187H192', 'L', 3)}
${bikeWheel(48)}${bikeWheel(152)}
${line('M34 92H74M48 138L62 92', 'K', 5)}
${pipe('M48 138L94 142 136 90M48 138L80 88 134 78M78 78L94 142M130 62L138 92Q142 120 152 138', 5, 'C')}
${pipe('M131 66L128 52Q114 46 100 56', 4, 'P')}${line('M109 51L99 57', 'K', 11)}
${shape('M54 74Q52 64 64 65L98 67Q104 72 96 76L82 82Q62 86 54 74Z', 'K', 2)}
${dot(94, 142, 11, 'P', 4)}${line('M94 142L104 162M96 163H113', 'K', 5)}
${shape('M148 58Q138 40 150 30Q160 40 160 58ZM172 58Q174 38 192 38Q192 54 180 62Z', 'C', 3)}${flower(166, 42, 15)}
${shape('M142 58H190L183 94H149Z', 'P')}${line('M145 70H187M147 82H185M154 59L158 93M166 59V93M178 59L174 93')}
${dot(122, 33, 3, 'K')}${shape('M111 47Q111 34 122 34T133 47Z', 'P', 3.6)}${line('M103 37l-9 -4M109 26l-6 -8M121 20l1 -10', 'P', 3.6)}`,

  scooter: `${bg('D')}${rays(108, 100, 14, 200, 4).replace('"D"', '"C"')}${dot(112, 92, 76, 'L')}<rect y="176" width="200" height="24" fill="C"/>${line('M14 188H70M92 188H120M140 188H190', 'P', 3)}
<g transform="translate(16 12) rotate(-6 100 176) scale(.9)">
${pipe('M20 122Q-14 112 -2 84Q8 66 28 70Q48 72 46 48', 3.5, 'P', 6)}${shape('M41 20V8M53 20V8', 'P', 6)}${shape('M34 20H60V34Q58 46 47 46T34 34Z', 'P')}
${dot(50, 152, 24, 'K')}${dot(50, 152, 12, 'P')}${dot(50, 152, 4, 'K')}${dot(160, 152, 24, 'K')}${dot(160, 152, 12, 'P')}${dot(160, 152, 4, 'K')}
${shape('M140 56L158 60Q164 96 158 124Q152 154 128 160H78V144H114Q128 142 130 120Q132 88 140 56Z', 'P')}
${shape('M134 142Q134 114 162 116Q190 118 192 150L180 146Q174 134 160 134Q148 136 146 154Z', 'L')}
${shape('M14 122Q16 98 44 92H104Q118 128 96 160H80Q80 124 50 124Q28 124 22 146Q12 136 14 122Z', 'P')}
${shape('M26 91Q22 77 38 77H99Q112 78 109 91Z', 'K', 3)}
<path d="M89 97L63 123H80L76 142 105 113H89L99 97Z" fill="C"/>
${pipe('M144 62L139 44 118 41', 4, 'P')}${line('M129 43L116 41', 'K', 11)}${dot(158, 62, 12, 'P', 4)}${line('M139 44L132 26', 'K', 4)}${dot(130, 20, 9, 'P', 3.6)}
</g>`,

  car: `${bg('C')}${rays(104, 128, 18, 230, 5)}<rect y="158" width="200" height="42" fill="D"/>${line('M8 189H58M84 189H118M144 189H192', 'L', 3)}
${line('M0 50H46M0 70H30M0 90H18', 'P', 5)}${shape('M-6 178V158Q0 148 10 153Q13 138 27 144Q40 143 40 157Q54 158 51 170Q50 178 40 178Z', 'L', 3.4)}
<g transform="translate(15 17) rotate(-5 60 160) scale(.9)">
${shape('M58 32H118V52H58Z', 'L')}${line('M72 32V52M104 32V52M80 32V24H96V32', 'K', 3)}
${car}${dot(182, 114, 11, 'P', 4)}${pipe('M180 151H196', 4, 'P')}
</g>`,

  nail: `${bg('C')}${line('M0 134H200M0 162H200M30 134L12 162M84 134L78 162M140 134L148 162M52 162L38 200M112 162V200M172 162L186 200', 'D', 4)}
<path fill="D" d="${star(72, 70, 20, 88, 76)}"/>
<path fill="none" stroke="K" stroke-width="9" d="${spokes(72, 70, 24, 56, 67)}"/>${dot(72, 70, 62, 'K')}${shape('M22 104L8 128Q8 138 22 138H122Q136 138 136 128L122 104Z', 'K', 2)}
<circle cx="72" cy="70" r="48" fill="none" stroke="L" stroke-width="4"/>
${dot(72, 70, 37, 'P')}<path fill="C" d="${seq(5, (i) => `M${at(72, 70, 15, i * 72 - 104)}L${at(72, 70, 30, i * 72 - 108)}A30 30 0 0 1 ${at(72, 70, 30, i * 72 - 72)}L${at(72, 70, 15, i * 72 - 76)}Z`)}"/>${dot(72, 70, 6, 'K')}
<path fill="P" d="${star(132, 84, 9, 28, 13, 10)}"/>${line('M142 58Q152 52 152 40T166 18M156 66Q168 62 170 50T186 34M164 78Q176 76 180 66T196 56', 'P', 5)}
${nail(156, 96, -66)}
${nail(34, 172, -66, 0.9)}${nail(113, 179, 72, 0.9)}${nail(172, 166, 14, 0.9)}`,

  tow: `${bg('C')}${rays(146, 88, 14, 230, 6)}<rect y="176" width="200" height="24" fill="D"/>${line('M8 189H60M84 189H190', 'L', 3)}
${link(158, 12)}${link(158, 32)}
<g transform="translate(54 152) rotate(-33) scale(.8) translate(-54 -150)">${car}${dot(182, 114, 11, 'P', 4)}${pipe('M180 150H206', 6, 'L')}</g>
${pipe('M158 44V58Q184 66 180 90Q174 112 152 108Q138 104 140 90', 7, 'P', 8)}
${shape('M28 38q-12 12 -4 20t14 -8ZM72 14q-12 12 -4 20t14 -8Z', 'P', 3)}
${shape('M164 130H174L183 172H155Z', 'P', 3.6)}${shape('M161 144H177L180 157H158Z', 'C', 3)}${line('M147 174H191', 'K', 7)}`,

  insure: `${bg('D')}${rays(100, 90, 16, 210, 5).replace('"D"', '"C"')}${line('M16 8l-6 16M48 4l-6 16M82 2l-5 14M14 44l-5 14', 'P', 4)}
${shape('M44 72H142V192H44Z', 'P')}${line('M52 80V184H134V80', 'C', 2.4)}${shape('M80 104L106 125H101V147H59V125H54Z', 'L', 3)}${shape('M74 147V132H86V147Z', 'P', 2.6)}${line('M113 126H124M113 140H118M64 160H108M64 173H100', 'K', 3.4)}
${shape('M138 162L128 197 142 189 153 198 160 162Z', 'C', 3.4)}${shape(star(148, 152, 14, 30, 25), 'L')}${dot(148, 152, 17, 'C', 2.4)}${line('M140 152l6 6 11 -12', 'P', 4.5)}
<g transform="rotate(-14 100 60)">
${pipe('M146 78Q130 104 94 101', 13, 'P')}${pipe('M108 33L38 34', 13, 'P')}${pipe('M104 48L22 50', 13, 'P')}${pipe('M104 63L22 67', 13, 'P')}${pipe('M108 77L36 83', 13, 'P')}
<path d="M160 27L108 26.5Q98 52 106 83.5L124 90 140 86 160 80Z" fill="P"/>${line('M160 25H108M103 86.5L113 89.5M153 87L160 84', 'K', 3.6)}${shape('M156 18H230V96H156Z', 'L')}</g>`,

  quest: `${bg('C')}${rays(100, 100, 16, 190, 5)}${dot(100, 88, 82, 'L')}
<g transform="rotate(5 100 80)">${shape('M48 10H152V140H48Z', 'P')}${line('M62 32l7 8 13 -16M62 61l7 8 13 -16M62 90l7 8 13 -16', 'C', 7)}${line('M96 33H138M96 62H138M96 91H126', 'K', 4.5)}</g>
<g transform="rotate(-10 100 150)">${shape('M22 124H178V170H22Z', 'P')}${line('M44 134H78M124 134H156', 'L', 3)}${shape('M22 124q-13 0 -13 23t13 23 13 -23 -13 -23Z', 'L')}${line('M22 134q-6 4 -5 13t6 11q5 -4 4 -12')}${shape('M178 124q-13 0 -13 23t13 23 13 -23 -13 -23Z', 'L')}${line('M178 134q-6 4 -5 13t6 11q5 -4 4 -12')}
${shape('M88 122H112V172H88Z', 'C', 3)}</g>
${shape('M90 160L76 192 89 188 98 196 104 166ZM110 160L126 190 113 187 104 196 98 166Z', 'C', 3)}
${shape(wax(100, 147, [32, 38, 31, 36, 38, 31, 37, 33, 39, 31, 36, 34]), 'D')}<circle cx="100" cy="147" r="23" fill="none" stroke="L" stroke-width="2.4"/>${flower(100, 147, 15)}`,

  shop: `${bg('D')}${line('M66 50V170M132 50V170', 'C', 4)}
${shape('M14 92Q12 78 24 74H50Q62 78 60 92V166H14Z', 'P')}${shape('M26 74V60H48V74Z', 'K')}${pipe('M60 96Q76 94 76 112T60 138', 3.5, 'L', 6.5)}${shape('M14 104H60V148H14Z', 'L', 3)}${flower(37, 126, 15)}
${pipe('M123 130V166', 5, 'P')}${dot(120, 96, 34, 'P', 4)}<circle cx="120" cy="96" r="27" fill="none" stroke="C" stroke-width="2.4"/><path d="M93 87Q102 79 110 85Q114 72 135 67Q125 78 125 89L141 101 126 98 125 110 115 96Q101 99 93 87Z" fill="C"/>${dot(101, 86, 2, 'P')}
${shape('M76 126Q70 134 70 144V168H116V144Q116 134 110 126Z', 'P')}${dot(82, 158, 7, 'C')}${dot(98, 160, 7, 'L')}${dot(107, 150, 7, 'C')}${dot(90, 147, 7, 'L')}${shape('M72 114H114V127H72Z', 'C', 3.4)}
${dot(160, 144, 25, 'L', 4)}${dot(160, 146, 13, 'P', 2.4)}${dot(160, 108, 18, 'P', 4)}${shape('M143 104Q144 88 160 88T177 104Q160 96 143 104Z', 'K', 2)}${dot(160, 85, 5, 'K')}${line('M152 110v2M168 110v2M156 118q4 3 8 0', 'K', 2.6)}
<rect y="176" width="200" height="24" fill="C"/>${line('M100 178V200')}${dot(50, 190, 4, 'P', 2.4)}${dot(150, 190, 4, 'P', 2.4)}${shape('M-4 166H204V178H-4Z', 'P')}
${shape('M-4 -4H204V36Q192 56 179 36 166 56 153 36 140 56 127 36 114 56 101 36 88 56 75 36 62 56 49 36 36 56 23 36 10 56 -4 36Z', 'P')}${shape('M23 -4V36Q36 56 49 36V-4ZM75 -4V36Q88 56 101 36V-4ZM127 -4V36Q140 56 153 36V-4ZM179 -4V36Q192 56 204 36V-4Z', 'C', 3)}`
};
