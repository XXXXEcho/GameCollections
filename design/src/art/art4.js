// 时事牌五张。画布 200 x 200，满铺，只用 C D L P K 五色
const n = (v) => String(Math.round(v * 10) / 10);
const seq = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('');
const rays = (x, y, k, w, off = 0) => seq(k, (i) => { const a = off + (i * 2 * Math.PI) / k, b = a + w; return `M${x} ${y}L${n(x + Math.cos(a) * 230)} ${n(y + Math.sin(a) * 230)}L${n(x + Math.cos(b) * 230)} ${n(y + Math.sin(b) * 230)}Z`; });
// 撑条硬帆：桅杆一侧是直边，外侧每格鼓一点
const sail = (x, y0, y1, w, lift, k, dir) => {
  const L = [], R = [];
  for (let i = 0; i <= k; i++) { const t = i / k; L.push([x + dir * (1 - t) * 4, y0 + (y1 - y0) * (0.16 + 0.84 * t)]); R.push([x + dir * w * (0.38 + 0.62 * Math.sin(0.35 + t * 1.75)), y0 + (y1 - y0) * t - lift * (1 - t)]); }
  let d = `M${n(L[0][0])} ${n(L[0][1])}L${n(R[0][0])} ${n(R[0][1])}`, b = '';
  for (let i = 1; i <= k; i++) d += `Q${n((R[i][0] + R[i - 1][0]) / 2 + dir * 7)} ${n((R[i][1] + R[i - 1][1]) / 2)} ${n(R[i][0])} ${n(R[i][1])}`;
  for (let i = 1; i < k; i++) b += `M${n(L[i][0])} ${n(L[i][1])}L${n(R[i][0])} ${n(R[i][1])}`;
  return { d: d + `L${n(L[k][0])} ${n(L[k][1])}Z`, b };
};
const main = sail(86, 14, 90, 82, 4, 6, 1), fore = sail(76, 38, 94, 52, 4, 5, -1);
const arcs = (pts, r) => pts.map(([x, y]) => `A${r} ${r} 0 0 1 ${x} ${y}`).join('');

module.exports = {
  typhoon: `<rect width="200" height="200" fill="D"/>${[56, 88, 120, 152].map((q) => `<circle cx="159" cy="50" r="${q}" fill="none" stroke="C" stroke-width="16"/>`).join('')}
<path d="M12 6l12 24M42 -6l12 24M76 0l11 22M104 -8l11 22M2 48l9 18M98 100l11 22M138 94l13 26M166 96l13 26M192 88l12 24" fill="none" stroke="P" stroke-width="3.4" stroke-linecap="round" opacity=".75"/>
<path d="M120 178L130 14" fill="none" stroke="K" stroke-width="11" stroke-linecap="round"/><path d="M120 178L130 14" fill="none" stroke="P" stroke-width="4" stroke-linecap="round"/>
<path d="M129 22Q148 10 164 21T195 20L189 78Q172 88 157 78T125 80Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<circle cx="159" cy="50" r="9.5" fill="none" stroke="K" stroke-width="6.4"/><path d="M149.5 50Q149 31 171 31M168.5 50Q169 69 147 69" fill="none" stroke="K" stroke-width="5.4" stroke-linecap="round"/>
<path d="M-6 206V104Q6 36 60 30Q106 28 114 66Q114 87 99 87Q87 85 89 73Q74 68 70 84Q68 112 94 136Q122 156 206 150V206Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M4 182Q4 126 24 100M22 196Q20 134 40 90M42 204Q38 140 55 86M66 206Q52 160 58 116" fill="none" stroke="C" stroke-width="6" stroke-linecap="round"/>
<path d="M-6 106Q6 36 60 30Q106 28 114 66Q114 87 99 87Q87 85 89 73${arcs([[76, 68], [62, 65], [48, 67], [35, 74], [24, 85], [13, 97]], 8)}Q4 108 -6 106Z" fill="P" stroke="K" stroke-width="3.4" stroke-linejoin="round"/>
<path d="M89 73Q93 60 101 68M30 58Q44 46 62 46Q78 46 88 54" fill="none" stroke="K" stroke-width="2.4" stroke-linecap="round"/>
<path d="M60 206Q70 160 112 146Q142 138 150 162Q138 156 132 166Q134 184 206 168V206Z" fill="C" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M74 180Q88 150 116 145Q142 140 151 163Q146 172 138 169Q130 170 129 163${arcs([[116, 163], [104, 167], [93, 174]], 7.5)}Q84 184 74 180Z" fill="P" stroke="K" stroke-width="3.4" stroke-linejoin="round"/>
<path d="M88 202Q96 188 112 185M116 204Q122 193 138 192M156 196Q170 196 182 188" fill="none" stroke="L" stroke-width="3.6" stroke-linecap="round"/>
<path d="M164 170Q182 160 204 163" fill="none" stroke="C" stroke-width="5" stroke-linecap="round"/>`,

  trader: `<rect width="200" height="200" fill="C"/><path d="${rays(100, 104, 16, 0.2, 0.1)}" fill="D"/><circle cx="100" cy="84" r="78" fill="L" opacity=".55"/>
<path d="M85 7V120M75 28V120" fill="none" stroke="K" stroke-width="6" stroke-linecap="round"/><path d="M85 8q-12 -5 -24 1q10 6 24 5Z" fill="P" stroke="K" stroke-width="2.6" stroke-linejoin="round"/>
<path d="${main.d}" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="${main.b}" fill="none" stroke="K" stroke-width="2.6"/>
<path d="${fore.d}" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="${fore.b}" fill="none" stroke="K" stroke-width="2.6"/>
<path d="M44 92h32v30h-32ZM120 86h36v36h-36Z" fill="L" stroke="K" stroke-width="3.6" stroke-linejoin="round"/><path d="M44 92l32 30M76 92l-32 30M120 86l36 36M156 86l-36 36" fill="none" stroke="K" stroke-width="2.4"/>
<path d="M85 128Q82 112 98 106L94 97H111L107 106Q122 112 119 128Z" fill="P" stroke="K" stroke-width="3.6" stroke-linejoin="round"/><path d="M97 106H108" fill="none" stroke="K" stroke-width="4" stroke-linecap="round"/>
<path d="M24 104Q60 122 100 122T176 104Q174 152 140 176Q100 190 60 176Q26 152 24 104Z" fill="D" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M24 104Q60 122 100 122T176 104L174 119Q138 135 100 135T26 119Z" fill="P" stroke="K" stroke-width="3" stroke-linejoin="round"/>
<path d="M80 134H120L111 184H89Z" fill="C" stroke="K" stroke-width="3" stroke-linejoin="round"/><path d="M100 135V180" fill="none" stroke="K" stroke-width="2.4"/>
<circle cx="56" cy="147" r="11.5" fill="P" stroke="K" stroke-width="3"/><circle cx="144" cy="147" r="11.5" fill="P" stroke="K" stroke-width="3"/><circle cx="59" cy="148" r="5" fill="K"/><circle cx="141" cy="148" r="5" fill="K"/>
<path d="M-5 206V174${seq(7, (i) => `Q${n(10 + i * 30)} 158 ${n(25 + i * 30)} 174`)}V206Z" fill="L" stroke="K" stroke-width="3.6" stroke-linejoin="round"/>
<path d="${seq(7, (i) => `M${-1 + i * 30} 182q11 -11 22 0`)}${seq(7, (i) => `M${-16 + i * 30} 195q11 -11 22 0`)}" fill="none" stroke="P" stroke-width="3.4" stroke-linecap="round"/>`,

  lamps: `<rect width="200" height="200" fill="D"/><circle cx="65" cy="64" r="62" fill="C"/><circle cx="149" cy="108" r="52" fill="C"/><circle cx="65" cy="64" r="46" fill="L" opacity=".5"/><circle cx="149" cy="106" r="37" fill="L" opacity=".5"/>
<path d="${[[142, 20, 9], [180, 38, 7], [22, 158, 7], [108, 162, 6]].map(([x, y, q]) => `M${x} ${y - q}Q${x} ${y} ${x + q} ${y}Q${x} ${y} ${x} ${y + q}Q${x} ${y} ${x - q} ${y}Q${x} ${y} ${x} ${y - q}Z`).join('')}" fill="P" stroke="P" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M65 98V206M149 136V206" fill="none" stroke="K" stroke-width="11"/><path d="M65 98V206M149 136V206" fill="none" stroke="P" stroke-width="4.4"/>
<path d="M53 104v20M77 104v20M132 146v16M166 146v16" fill="none" stroke="P" stroke-width="4" stroke-linecap="round"/><path d="M53 122v9M77 122v9M132 160v9M166 160v9" fill="none" stroke="L" stroke-width="8" stroke-linecap="round"/>
<path d="M47 90h36l-6 15h-24Z" fill="K"/>
<g transform="translate(65.5 63) rotate(-14) scale(.95) translate(-66 -68)"><path d="M32 68Q20 58 10 36Q0 52 9 68Q0 84 10 100Q20 78 32 68Z" fill="L" stroke="K" stroke-width="3.8" stroke-linejoin="round"/><path d="M44 48Q50 22 86 26Q82 36 90 46Z" fill="L" stroke="K" stroke-width="3.6" stroke-linejoin="round"/><path d="M58 27.5L62 42M71 25.5L73 40" fill="none" stroke="K" stroke-width="2.2"/><path d="M26 68Q46 36 82 38Q112 42 121 63L114 68L120 74Q110 95 82 98Q46 100 26 68Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M90 39Q78 68 90 97M62 42Q54 68 62 94" fill="none" stroke="K" stroke-width="2.6"/><path d="M77 46q-9 7 0 14.5q-9 7 0 14.5q-9 7 0 14.5M51 51q-8 8 0 17q-8 8 0 17" fill="none" stroke="C" stroke-width="4" stroke-linecap="round"/><circle cx="101" cy="60" r="6" fill="K"/></g>
<g transform="translate(3 6)"><path d="M146 54Q120 86 146 126Q172 86 146 54Z" fill="P" stroke="K" stroke-width="3.8" stroke-linejoin="round"/><path d="M146 82Q136 98 146 112Q156 98 146 82Z" fill="C"/>
<path d="M118 70Q110 106 146 130Q142 92 118 70ZM174 70Q182 106 146 130Q150 92 174 70Z" fill="P" stroke="K" stroke-width="3.8" stroke-linejoin="round"/>
<path d="M98 96Q108 128 146 132Q132 102 98 96ZM194 96Q184 128 146 132Q160 102 194 96Z" fill="L" stroke="K" stroke-width="3.8" stroke-linejoin="round"/>
<path d="M122 128h48l-8 14h-32Z" fill="K"/></g>
<path d="M-4 206V182H204V206Z" fill="C" stroke="K" stroke-width="4"/><path d="${seq(9, (i) => `M${2 + i * 24} 184a10 10 0 0 1 -20 0`)}" fill="L" stroke="K" stroke-width="2.6"/>`,

  vacant: `<rect width="200" height="200" fill="C"/><path d="${rays(100, 60, 16, 0.2, 0.1)}" fill="D"/><path d="M0 178H200V200H0Z" fill="D"/>
<path d="M22 56H178V178H22Z" fill="D" stroke="K" stroke-width="4"/><path d="M36 68H164V178H36Z" fill="L" stroke="K" stroke-width="3.6"/><path d="${seq(6, (i) => `M${n(54.3 + i * 18.3)} 68V178`)}" fill="none" stroke="K" stroke-width="2.6"/>
<path d="M12 176H188V190H12Z" fill="P" stroke="K" stroke-width="3.6" stroke-linejoin="round"/>
<path d="M34 18H166L197 44L190 58H10L3 44Z" fill="D" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="${seq(8, (i) => `M${n(47 + i * 15.1)} 24L${n(26.5 + i * 21)} 50`)}" fill="none" stroke="L" stroke-width="3.4" stroke-linecap="round"/><path d="M22 8Q28 16 40 16H160Q172 16 178 8" fill="none" stroke="K" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
${seq(9, (i) => `<circle cx="${n(16 + i * 21)}" cy="57" r="6.5" fill="P" stroke="K" stroke-width="2.6"/>`)}
<g transform="rotate(-5 84 98)"><path d="M54 66V84M110 66V84" fill="none" stroke="K" stroke-width="3.4"/><path d="M38 82H126V120H38Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M45 89H119V113H45Z" fill="none" stroke="C" stroke-width="2.4"/></g>
<path d="M155 64V80M155 124V132" fill="none" stroke="K" stroke-width="4" stroke-linecap="round"/><path d="M151 131h8l3 17h-14Z" fill="P" stroke="K" stroke-width="2.6" stroke-linejoin="round"/><path d="M146 79h18v6h-18ZM146 121h18v6h-18Z" fill="K"/><ellipse cx="155" cy="103" rx="20" ry="18.5" fill="P" stroke="K" stroke-width="3.6"/><path d="M155 85Q139 103 155 121M155 85Q171 103 155 121" fill="none" stroke="K" stroke-width="2.4"/>
<path d="M66 142H134V151H66Z" fill="P" stroke="K" stroke-width="3" stroke-linejoin="round"/><path d="M94 150v-6q0 -7 6.3 -7t6.3 7v6" fill="none" stroke="K" stroke-width="3"/><path d="M89 149h23v17h-23Z" fill="K"/>`,

  dark: `<rect width="200" height="200" fill="D"/><circle cx="100" cy="74" r="88" fill="C"/><circle cx="100" cy="66" r="55" fill="P"/>
<circle cx="122" cy="38" r="12" fill="L"/><circle cx="84" cy="30" r="6" fill="L"/><circle cx="98" cy="54" r="7.5" fill="L"/><circle cx="133" cy="62" r="5" fill="L"/>
<path d="M18 62H70M34 74H84M130 88H186M146 76H172" fill="none" stroke="D" stroke-width="8" stroke-linecap="round"/>
<path d="M-6 206V138L-6 118Q20 116 34 98Q46 116 72 122V206Z" fill="D" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M206 206V118Q180 116 166 98Q154 116 128 122V206Z" fill="D" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M-4 131Q24 126 34 111Q41 121 46 124M204 131Q176 126 166 111Q159 121 154 124" fill="none" stroke="C" stroke-width="3.4" stroke-linecap="round"/><path d="M8 148H34V178H8ZM166 148H192V178H166Z" fill="K"/><path d="M21 148V178M8 163H34M179 148V178M166 163H192" fill="none" stroke="C" stroke-width="2.4"/>
<path d="M46 206V136L34 122Q62 124 72 106Q82 88 100 86Q118 88 128 106Q138 124 166 122L154 136V206Z" fill="K"/>
<path d="M46 131Q70 130 80 112Q88 97 100 96Q112 97 120 112Q130 130 154 131" fill="none" stroke="L" stroke-width="3.4" stroke-linecap="round"/>
<circle cx="100" cy="157" r="35" fill="D"/><path d="M79 134H121V180H79Z" fill="P" stroke="L" stroke-width="4"/>
<circle cx="100" cy="150" r="13" fill="L"/><path d="M95 160H105V174H95Z" fill="C" stroke="K" stroke-width="2.4"/><path d="M100 139Q109 150 100 158Q91 150 100 139Z" fill="P" stroke="K" stroke-width="2.6" stroke-linejoin="round"/><path d="M88 175H112" fill="none" stroke="K" stroke-width="4" stroke-linecap="round"/>`,
};
