// 样张：两张牌。画布 200 x 200，满铺。只用 5 个颜色变量，由程序替换成真正的颜色
module.exports = {
  umbrella: `<rect width="200" height="200" fill="C"/><g fill="D">${Array.from({ length: 12 }, (_, i) => { const a = (i * 30 * Math.PI) / 180, b = a + 0.26, r = 190; return `<path d="M100 104L${(100 + Math.cos(a) * r).toFixed(0)} ${(104 + Math.sin(a) * r).toFixed(0)}L${(100 + Math.cos(b) * r).toFixed(0)} ${(104 + Math.sin(b) * r).toFixed(0)}Z"/>`; }).join('')}</g>
<g stroke="P" stroke-width="3" stroke-linecap="round" opacity=".55"><path d="M22 20l-8 22M52 12l-7 20M150 14l-8 22M182 26l-8 22M18 78l-7 19M190 84l-7 19"/></g>
<path d="M100 62V166q0 14 13 14t13-13" fill="none" stroke="K" stroke-width="7" stroke-linecap="round"/>
<path d="M24 112Q30 44 100 34Q170 44 176 112Q162 98 146 110Q130 96 116 109Q100 96 84 109Q70 96 54 110Q38 98 24 112Z" fill="P"/>
<path d="M54 110Q58 58 100 34Q80 60 84 109Q70 96 54 110ZM146 110Q142 58 100 34Q120 60 116 109Q130 96 146 110Z" fill="L"/>
<path d="M24 112Q30 44 100 34Q170 44 176 112Q162 98 146 110Q130 96 116 109Q100 96 84 109Q70 96 54 110Q38 98 24 112Z" fill="none" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M100 34Q80 60 84 109M100 34Q120 60 116 109M100 34Q58 58 54 110M100 34Q142 58 146 110" fill="none" stroke="K" stroke-width="2.4"/>
<path d="M100 22v13" stroke="K" stroke-width="6" stroke-linecap="round"/>
<g fill="C"><circle cx="100" cy="76" r="5"/>${[0, 72, 144, 216, 288].map((d) => `<ellipse cx="100" cy="66" rx="5" ry="7.500" transform="rotate(${d} 100 76)"/>`).join('')}</g>`,
  lamp: `<rect width="200" height="200" fill="D"/><circle cx="100" cy="98" r="78" fill="C"/><circle cx="100" cy="98" r="58" fill="L" opacity=".55"/>
<path d="M100 0V38" stroke="P" stroke-width="3"/><path d="M78 40h44l7 12H71Z" fill="K"/><path d="M71 52h58l14 44-14 44H71L57 96Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M71 52L86 96 71 140M129 52L114 96l15 44M86 96h28M57 96h29M114 96h29" fill="none" stroke="K" stroke-width="2.400"/><path d="M86 96L100 60l14 36-14 34Z" fill="C"/><circle cx="100" cy="95" r="9" fill="P"/>
<path d="M71 140h58l-7 12H78Z" fill="K"/><path d="M84 152v26M100 152v36M116 152v26" stroke="P" stroke-width="4" stroke-linecap="round"/><path d="M57 96v26M143 96v26" stroke="P" stroke-width="3" stroke-linecap="round"/>
<g fill="none" stroke="P" stroke-width="3" stroke-linecap="round" opacity=".6"><path d="M8 168q14-12 28 0t28 0M136 168q14-12 28 0t28 0M0 184q14-12 28 0t28 0M144 184q14-12 28 0t28 0"/></g>`
};
