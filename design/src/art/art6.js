// 时事牌四张：早市 / 茶市 / 夜市 / 龙舟。画布 200 x 200，只用 C D L P K 五色
module.exports = {
  morning: `<rect width="200" height="200" fill="C"/>${Array.from({ length: 16 }, (_, i) => { const a = ((i * 22.5 + 5.6) * Math.PI) / 180, b = a + 0.196, r = 190; return `<path d="M100 96L${(100 + Math.cos(a) * r).toFixed(0)} ${(96 + Math.sin(a) * r).toFixed(0)}L${(100 + Math.cos(b) * r).toFixed(0)} ${(96 + Math.sin(b) * r).toFixed(0)}Z" fill="D"/>`; }).join('')}
<circle cx="100" cy="94" r="72" fill="P" stroke="K" stroke-width="4"/>
<path d="M-4 200V126C14 120 28 126 34 138C40 148 50 154 62 144V200ZM204 200V126C186 120 172 126 166 138C160 148 150 154 138 144V200Z" fill="L" stroke="K" stroke-width="4"/>
<path d="M-4 126C14 120 28 126 34 138C40 148 50 154 62 144M204 126C186 120 172 126 166 138C160 148 150 154 138 144" fill="none" stroke="K" stroke-width="9" stroke-linecap="round"/>
<path d="M36 200V172C50 174 60 166 66 154C76 134 124 134 134 154C140 166 150 174 164 172V200Z" fill="P" stroke="K" stroke-width="4"/>
<path d="M22 160C40 180 58 170 66 154C76 134 124 134 134 154C142 170 160 180 178 160" fill="none" stroke="K" stroke-width="12" stroke-linecap="round"/>
<path d="M-4 126C14 120 28 126 34 138C40 148 50 154 62 144M22 160C40 180 58 170 66 154C76 134 124 134 134 154C142 170 160 180 178 160M204 126C186 120 172 126 166 138C160 148 150 154 138 144" fill="none" stroke="L" stroke-width="2.6" stroke-dasharray="5 4"/>
<path d="M100 160L115 175L100 190L85 175Z" fill="C" stroke="K" stroke-width="2.6"/><circle cx="100" cy="175" r="4.500" fill="P"/>
<path d="M93 112V134L82 137M107 112V134L96 137M107 134L117 137" fill="none" stroke="K" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M62 60C54 66 55 77 62 77C69 76 71 66 68 58Z" fill="C" stroke="K" stroke-width="2.6"/>
<path d="M66 42C54 28 64 20 71 28C72 15 83 15 84 28C93 21 99 31 88 48Z" fill="C" stroke="K" stroke-width="2.6"/>
<path d="M124 88C122 54 142 36 159 52C149 51 143 57 142 66C154 60 165 70 163 85C155 76 146 82 144 93C153 91 159 97 157 107C148 101 139 104 130 108Z" fill="K"/>
<path d="M66 38C78 34 88 40 90 52C93 67 104 76 116 76C126 76 132 72 136 64C146 92 130 119 104 119C78 119 66 100 68 79C69 70 68 64 66 59L45 56L58 47L43 33Z" fill="K" stroke="K" stroke-width="2" stroke-linejoin="round"/>
<circle cx="75" cy="47" r="3.8" fill="P"/>
<path d="M90 88C103 82 120 86 129 81C127 100 114 108 102 106C94 104 90 98 90 88Z" fill="L"/>
<path d="M98 94q11 2 21-3M102 101q9 1 15-4" fill="none" stroke="K" stroke-width="2.4" stroke-linecap="round"/>`,
  tea: `<rect width="200" height="200" fill="D"/><circle cx="100" cy="92" r="88" fill="C"/>
<rect y="168" width="200" height="32" fill="K"/><path d="M0 189H200" stroke="L" stroke-width="3" stroke-dasharray="12 8"/>
<path d="M62 36q-9-7 0-14t0-14M82 36q-9-7 0-14t0-14" fill="none" stroke="P" stroke-width="3" stroke-linecap="round" opacity=".6"/>
<path d="M118 100C104 24 178 24 164 100" fill="none" stroke="K" stroke-width="10"/><path d="M118 100C104 24 178 24 164 100" fill="none" stroke="L" stroke-width="3.4"/>
<path d="M156 146C188 146 182 114 196 93L182 84C173 98 176 114 156 114Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M141 86C162 86 173 102 173 126C173 150 162 168 141 168C120 168 108 150 108 126C108 102 120 86 141 86Z" fill="L" stroke="K" stroke-width="4"/>
<path d="M120 89Q141 68 162 89Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/><circle cx="141" cy="71" r="6" fill="P" stroke="K" stroke-width="3"/>
<ellipse cx="72" cy="170" rx="63" ry="11" fill="P" stroke="K" stroke-width="4"/>
<path d="M53 150H91L95 166H49Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M29 92C34 68 54 61 72 61C90 61 110 68 115 92Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M60 62L55 47H89L84 62Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M43 85Q49 75 61 72" fill="none" stroke="P" stroke-width="4" stroke-linecap="round"/>
<path d="M15 90H129C125 128 111 152 92 154H52C33 152 19 128 15 90Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M21 101H123" stroke="K" stroke-width="2.4"/>
${[0, 72, 144, 216, 288].map((d) => `<ellipse cx="72" cy="115" rx="6" ry="9" fill="C" transform="rotate(${d} 72 126)"/>`).join('')}<circle cx="72" cy="126" r="4" fill="P"/>
<path d="M168 176Q174 154 195 158Q194 178 168 176Z" fill="C" stroke="K" stroke-width="2.6"/>
${[0, 72, 144, 216, 288].map((d) => `<ellipse cx="158" cy="159" rx="8.500" ry="13" fill="P" stroke="K" stroke-width="2.6" transform="rotate(${d} 158 173)"/>`).join('')}<circle cx="158" cy="173" r="5.500" fill="C" stroke="K" stroke-width="2.4"/>`,
  night: `<rect width="200" height="200" fill="D"/><circle cx="96" cy="70" r="82" fill="C"/>
<path d="M132.300 91.500A56 56 0 1 1 97 13.800A44.800 44.800 0 1 0 132.300 91.500Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M107 0V32" stroke="K" stroke-width="3"/>
<path d="M99 84v9M107 84v11M115 84v9" stroke="P" stroke-width="3" stroke-linecap="round"/>
<ellipse cx="107" cy="57" rx="28" ry="22" fill="L" stroke="K" stroke-width="4"/><path d="M107 35Q86 57 107 79Q128 57 107 35" fill="none" stroke="K" stroke-width="2.4"/>
<path d="M95 29h24v7H95ZM95 78h24v7H95Z" fill="K"/>
<path d="M168 34l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="P"/><circle cx="184" cy="78" r="3" fill="P"/><circle cx="16" cy="20" r="3" fill="P"/>
<rect y="150" width="200" height="50" fill="K"/>
${[4, 196, 100].map((x) => { const y = x === 100 ? 12 : 0; return `<path d="M${x - 28} ${112 + y}Q${x} ${120 + y} ${x + 28} ${112 + y}C${x + 30} ${132 + y} ${x + 46} ${142 + y} ${x + 72} ${136 + y}C${x + 62} ${152 + y} ${x + 46} ${152 + y} ${x} ${152 + y}C${x - 46} ${152 + y} ${x - 62} ${152 + y} ${x - 72} ${136 + y}C${x - 46} ${142 + y} ${x - 30} ${132 + y} ${x - 28} ${112 + y}Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M${x - 34} ${106 + y}Q${x - 24} ${116 + y} ${x} ${116 + y}T${x + 34} ${106 + y}" fill="none" stroke="K" stroke-width="7" stroke-linecap="round"/><path d="M${x - 16} ${118 + y}Q${x - 18} ${138 + y} ${x - 32} ${151 + y}M${x} ${118 + y}V${151 + y}M${x + 16} ${118 + y}Q${x + 18} ${138 + y} ${x + 32} ${151 + y}" fill="none" stroke="K" stroke-width="2.6"/>`; }).join('')}
${[16, 50, 83, 117, 150, 184].map((x) => `<path d="M${x} 160V199M${x - 5} 171h10M${x - 5} 190h10" stroke="L" stroke-width="3"/><ellipse cx="${x}" cy="180.500" rx="12" ry="8.500" fill="P"/><path d="M${x - 4} 173q-4 7.500 0 15M${x + 4} 173q4 7.500 0 15" fill="none" stroke="K" stroke-width="2"/>`).join('')}`,
  dragon: `<rect width="200" height="200" fill="C"/><circle cx="110" cy="84" r="80" fill="D"/>
${[4, 24].map((x) => `<path d="M${x + 44} 160L${x + 12} 60" stroke="K" stroke-width="8"/><path d="M${x + 44} 160L${x + 12} 60" stroke="L" stroke-width="3"/><path d="M${x + 11} 78L${x - 1} 38Q${x + 1} 26 ${x + 13} 32L${x + 22} 74Z" fill="P" stroke="K" stroke-width="3.4" stroke-linejoin="round"/>`).join('')}
<path d="M104 40Q80 28 58 38Q70 44 73 52Q54 52 45 72Q58 70 64 76Q48 84 45 106Q57 97 64 102Q50 116 52 138L90 130Z" fill="L" stroke="K" stroke-width="3.6" stroke-linejoin="round"/>
<path d="M104 46C98 30 88 20 70 14M93 28C94 18 100 12 108 10" fill="none" stroke="K" stroke-width="11" stroke-linecap="round"/><path d="M104 46C98 30 88 20 70 14M93 28C94 18 100 12 108 10" fill="none" stroke="P" stroke-width="5" stroke-linecap="round"/>
<path d="M114 100Q134 84 150 92Q160 96 172 86Q170 104 152 106Q136 112 122 112Z" fill="L" stroke="K" stroke-width="2.4"/>
<path d="M136 128Q128 142 138 151Q140 143 146 140Q149 148 159 149Q153 139 158 125Z" fill="L" stroke="K" stroke-width="3" stroke-linejoin="round"/>
<path d="M180 42C194 40 198 28 188 16" fill="none" stroke="K" stroke-width="7" stroke-linecap="round"/><path d="M181 42C194 40 198 28 188 16" fill="none" stroke="P" stroke-width="2.6" stroke-linecap="round"/>
<path d="M-6 146H40C62 144 72 130 72 108C72 74 82 50 104 44C116 42 124 46 130 54C138 56 142 52 146 44C152 32 170 28 180 40C188 52 186 64 178 72C164 70 150 74 138 80C124 86 114 92 112 100C122 114 140 116 152 110C160 106 168 106 173 111C169 129 150 134 136 132C124 132 120 142 122 156L126 200H-6Z" fill="P" stroke="K" stroke-width="4" stroke-linejoin="round"/>
<path d="M-6 159H46C68 158 80 151 86 141L120 151L126 200H-6Z" fill="K"/><path d="M-6 170H56C78 169 90 163 98 155" fill="none" stroke="L" stroke-width="3" stroke-dasharray="10 6"/>
<path d="M172 71L168 88L159 72ZM150 76L146 90L138 80ZM150 111L154 98L161 107Z" fill="P" stroke="K" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M94 62Q108 46 130 64Q113 60 104 73Z" fill="K"/>
<circle cx="116" cy="70" r="8.500" fill="P" stroke="K" stroke-width="3"/><circle cx="118.500" cy="70" r="4" fill="K"/>
<path d="M173 56q-11 2-11-6 2-7 9-3M97 86q-12 0-10 10 4 8 11 3 3-5-3-6" fill="none" stroke="K" stroke-width="3" stroke-linecap="round"/>
<path d="M82 116q6 9 13 0 7 9 14 0M80 128q7 9 14 0 7 9 14 0" fill="none" stroke="K" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M114 200C117 174 138 155 163 156C186 158 197 176 189 192L186 200Z" fill="L" stroke="K" stroke-width="4" stroke-linejoin="round"/><path d="M130 196C133 178 147 168 161 168C176 169 180 181 170 184" fill="none" stroke="K" stroke-width="3" stroke-linecap="round"/><circle cx="184" cy="146" r="4" fill="P"/><circle cx="171" cy="138" r="2.600" fill="P"/>
${[0, 40, 80, 120, 160, 200].map((x) => `<circle cx="${x}" cy="205" r="24" fill="L" stroke="K" stroke-width="4"/><circle cx="${x}" cy="205" r="13" fill="P" stroke="K" stroke-width="2.6"/>`).join('')}`
};
