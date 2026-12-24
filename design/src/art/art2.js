// 第二组：漆匠赶工 / 凑份子 / 茉莉飘香 / 鱼丸摊。画布 200 x 200，只用 C D L P K
const n = (v) => String(+v.toFixed(1));
const pt = (cx, cy, r, a) => `${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`;
const seq = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('');
const rays = (cx, cy, k, w, c, off = 0) => `<path d="${seq(k, (i) => { const a = off + (i * 2 * Math.PI) / k; return `M${cx} ${cy}L${pt(cx, cy, 200, a)}L${pt(cx, cy, 200, a + w)}Z`; })}" fill="${c}"/>`;
const coin = (x, y, r, d, f = 'L') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="K" stroke-width="3.6"/><path d="M${n(x - r * 0.34)} ${n(y - r * 0.34)}h${n(r * 0.68)}v${n(r * 0.68)}h-${n(r * 0.68)}Z" fill="K" transform="rotate(${d} ${x} ${y})"/>`;
// 一层花瓣：一条闭合外形 + 花瓣之间的分线
const bloom = (cx, cy, k, rn, R, rot, w, sw, f) => { const s = Math.PI / k; let d = `M${pt(cx, cy, rn, rot - s)}`, l = ''; for (let i = 0; i < k; i++) { const a = rot + i * 2 * s; d += `Q${pt(cx, cy, R * 1.02, a - s * w)} ${pt(cx, cy, R, a)}Q${pt(cx, cy, R * 1.02, a + s * w)} ${pt(cx, cy, rn, a + s)}`; l += `M${pt(cx, cy, rn, a + s)}L${pt(cx, cy, rn * 0.4, a + s)}`; } return `<path d="${d}Z" fill="${f}" stroke="K" stroke-width="${sw}" stroke-linejoin="round"/><path d="${l}" fill="none" stroke="K" stroke-width="2.2"/>`; };

const bud = (x, y, d) => `<g transform="translate(${x} ${y}) rotate(${d})"><path d="M0 0Q-15 -16 0 -38 15 -16 0 0Z" fill="P" stroke="K" stroke-width="3.6" stroke-linejoin="round"/><path d="M0 5Q-13 0 -11 -14L0 -6 11 -14Q13 0 0 5Z" fill="L" stroke="K" stroke-width="2.6" stroke-linejoin="round"/></g>`;

module.exports = {
  work: `<rect width="200" height="200" fill="C"/>${rays(84, 96, 14, 0.22, 'D')}<circle cx="84" cy="96" r="78" fill="L"/>
<path d="M0 182H200V200H0Z" fill="D"/><path d="M0 182H200" fill="none" stroke="K" stroke-width="4"/>
<path d="M58 12H110C108 24 98 28 97 42 96 68 133 72 133 108 133 142 108 152 107 182H61C60 152 35 142 35 108 35 72 72 68 71 42 70 28 60 24 58 12Z" fill="K"/>
<path d="M41 92Q82 116 122 100L118 134Q82 146 45 126 40 110 41 92Z" fill="C"/><path d="M41 98Q82 122 121 106L120 115Q82 130 41 108Z" fill="P"/>
<path d="M68 20H100M77 46Q84 49 91 46M63 162Q84 168 105 162M61 171Q84 177 107 171" fill="none" stroke="L" stroke-width="3" stroke-linecap="round"/>
<path d="M66 70Q51 76 45 87" fill="none" stroke="P" stroke-width="5" stroke-linecap="round"/>
<path d="M30 32Q32 46 44 48 32 50 30 64 28 50 16 48 28 46 30 32Z" fill="P" stroke="K" stroke-width="2.4" stroke-linejoin="round"/>
<g transform="translate(118 122) rotate(42)"><path d="M-8 -48Q-5 -68 -8 -88 -7 -106 0 -106 7 -106 8 -88 5 -68 8 -48Z" fill="P" stroke="K" stroke-width="3.6"/><path d="M-13 -34H13Q20 -12 11 5 0 11 -11 5 -20 -12 -13 -34Z" fill="C" stroke="K" stroke-width="3.6"/><path d="M-6 -28Q-9 -13 -5 0M6 -28Q9 -13 5 0" fill="none" stroke="K" stroke-width="2.4"/><path d="M-14 -50H14V-34H-14Z" fill="D" stroke="K" stroke-width="3.6"/></g>
<path d="M134 156H188Q186 182 170 187H152Q136 182 134 156Z" fill="P" stroke="K" stroke-width="4"/><path d="M137 168Q161 178 185 168" fill="none" stroke="C" stroke-width="4"/><ellipse cx="161" cy="156" rx="27" ry="6.5" fill="C" stroke="K" stroke-width="3.6"/>`,

  pool: `<rect width="200" height="200" fill="D"/>${rays(100, 104, 14, 0.22, 'C', 0.115)}
<path d="M10 40L19 49M4 54L13 61M44 4L50 15M58 0L63 10M156 4L150 15M142 0L137 10M190 40L181 49M196 54L187 61" fill="none" stroke="P" stroke-width="3" stroke-linecap="round" opacity=".8"/>
<path d="M50 104Q58 88 74 92 86 82 100 88 114 82 126 92 142 88 150 104L130 126H70Z" fill="K" stroke="K" stroke-width="4" stroke-linejoin="round"/>
${coin(76, 100, 15, 10)}${coin(126, 101, 15, -20)}${coin(101, 92, 17, 8)}
<path d="M50 104Q62 116 74 108 87 120 100 110 113 120 126 108 138 116 150 104 146 122 132 132C156 142 168 158 164 174Q158 192 100 192T36 174C32 158 44 142 68 132Q54 122 50 104Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M79 121L84 131M100 123V134M121 121L116 131M82 143L76 151M66 146Q54 156 51 170" fill="none" stroke="K" stroke-width="2.4" stroke-linecap="round"/>
<path d="M68 132Q100 142 132 132M130 133Q136 146 128 158M130 133Q148 136 150 152" fill="none" stroke="K" stroke-width="11" stroke-linecap="round"/><path d="M68 132Q100 142 132 132M130 133Q136 146 128 158M130 133Q148 136 150 152" fill="none" stroke="C" stroke-width="5" stroke-linecap="round"/>
${bloom(100, 166, 5, 11, 19, -Math.PI / 2, 0.95, 2.6, "C")}<circle cx="100" cy="166" r="5.5" fill="P" stroke="K" stroke-width="2.4"/>
${coin(30, 74, 17, 15)}${coin(60, 36, 17, -10)}${coin(140, 36, 17, 24)}${coin(170, 74, 17, -20)}`,

  sweet: `<rect width="200" height="200" fill="C"/><circle cx="100" cy="100" r="90" fill="D"/>
<path d="M30 190Q68 164 94 124T124 48M112 82Q90 58 80 44M100 122Q124 142 152 141" fill="none" stroke="K" stroke-width="5.5" stroke-linecap="round"/>
<path d="M66 160Q28 174 8 134 48 116 66 160Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M86 146Q116 130 154 168 114 194 86 146Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M66 160Q28 174 8 134 38 146 66 160ZM86 146Q118 160 154 168 114 194 86 146Z" fill="C" stroke="K" stroke-width="2.4" stroke-linejoin="round"/>
${bud(124, 46, 8)}${bud(80, 44, -24)}${bud(150, 141, 98)}
${bloom(144, 82, 6, 16, 38, 0.2, 0.82, 3.6, 'P')}${bloom(144, 82, 5, 9, 17, 0.5, 0.9, 2.2, 'P')}<circle cx="144" cy="82" r="4" fill="C" stroke="K" stroke-width="2"/>
${bloom(72, 100, 7, 23, 50, -0.3, 0.82, 4, 'P')}${bloom(72, 100, 5, 13, 27, 0.1, 0.88, 2.4, 'P')}<circle cx="72" cy="100" r="5.5" fill="C" stroke="K" stroke-width="2.2"/>
<path d="M18 68q-12-12 0-24t0-24M34 44q-10-9 0-18t0-18M184 60q12-10 0-20t0-20M167 38q9-7 0-14t0-14" fill="none" stroke="P" stroke-width="4.4" stroke-linecap="round"/>`,

  stall: `<rect width="200" height="200" fill="D"/><circle cx="100" cy="96" r="88" fill="C"/>
<path d="M22 56V146M178 56V146" fill="none" stroke="K" stroke-width="7"/>
<path d="M58 85q-7-6 0-12t0-11M81 79q-7-5 0-9t0-8M104 85q-7-6 0-12t0-11" fill="none" stroke="P" stroke-width="4" stroke-linecap="round" opacity=".9"/>
${seq(7, (i) => { const a = 30 + i * 20, b = a + 20, c = 12 + (i * 176) / 7, e = c + 176 / 7; return `<path d="M${n(a)} 14H${n(b)}L${n(e)} 44Q${n(e - 1)} 59 ${n((c + e) / 2)} 59T${n(c)} 44Z" fill="${i % 2 ? 'C' : 'P'}" stroke="K" stroke-width="3" stroke-linejoin="round"/>`; })}
<path d="M30 14H170" fill="none" stroke="K" stroke-width="6" stroke-linecap="round"/>
<circle cx="59" cy="99" r="12" fill="P" stroke="K" stroke-width="3"/><circle cx="103" cy="99" r="12" fill="P" stroke="K" stroke-width="3"/><circle cx="81" cy="95" r="14" fill="P" stroke="K" stroke-width="3"/>
<path d="M44 117Q33 114 34 122T46 128M118 117Q129 114 128 122T116 128" fill="none" stroke="K" stroke-width="5" stroke-linecap="round"/><path d="M37 103H125V113H120Q120 148 102 148H60Q42 148 42 113H37Z" fill="K"/><path d="M44 108H118M52 119Q52 128 57 134" fill="none" stroke="L" stroke-width="3.2" stroke-linecap="round"/>
<g transform="translate(6 2) rotate(6 146 108)"><path d="M132 108V76Q132 67 141 69" fill="none" stroke="K" stroke-width="5" stroke-linecap="round"/><circle cx="146" cy="105" r="10.5" fill="P" stroke="K" stroke-width="3"/><path d="M130 108H162Q160 127 146 127T130 108Z" fill="L" stroke="K" stroke-width="3.6" stroke-linejoin="round"/></g>
<path d="M22 148H178V192H22Z" fill="P" stroke="K" stroke-width="4"/><path d="M12 142H188V153H12Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M60 172Q90 153 121 170L142 159V185L121 174Q90 191 60 172Z" fill="C" stroke="K" stroke-width="3" stroke-linejoin="round"/><path d="M85 164Q91 172 85 180" fill="none" stroke="K" stroke-width="2.4"/><circle cx="75" cy="170" r="2.8" fill="P"/>`,
};
