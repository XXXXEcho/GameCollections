  // ---- 出声：什么时候响、多大声、从哪边来。做声音的在 noise.js；大屏和 3D 版另有一套，这里不管 ----
  noise() {
    if (this.auto || this.city3d || this.snd || typeof Worker === 'undefined') return; let off = false; try { off = localStorage.getItem('gamecollections.mute') === '1'; } catch (e) { /* 存不了就默认开着 */ }
    const A = (this.snd = { off, bank: {}, asked: {}, turn: {}, loops: {}, seen: [], cast: {}, said: {}, n: 0, free: 0, tap: -9e9, log: [], bids: [] });
    try { A.w = new Worker(URL.createObjectURL(new Blob(['const S=({' + this.smith.toString() + '}).smith();postMessage({names:S.names});onmessage=({data})=>{const l=S.forge(data);postMessage({name:data,takes:l,rate:S.rate},l?l.map((d)=>d.buffer):[])}'], { type: 'text/javascript' }))); } catch (e) { this.snd = null; return; }
    A.w.onmessage = ({ data }) => {
      // 界面和走路的先做，其余的排在后面
      if (data.names) { A.names = data.names; const soon = /^(tap|flip|page|shut|choose|start|turn|shake|land|hop|stone|.+_step)$/; [...data.names.filter((n) => soon.test(n)), ...data.names.filter((n) => !soon.test(n))].forEach((n) => this.fetchSound(n)); return; }
      if (data.takes) A.bank[data.name] = data.takes.map((d) => { const b = new AudioBuffer({ length: d.length, sampleRate: data.rate }); b.copyToChannel(d, 0); return b; }); if (A.ready) A.ready(data.name);
    };
    this.fetchVoice('hi');
    // 浏览器要等第一次点按才准出声；切出去就停，回来再接上
    const wake = () => { A.tap = performance.now(); if (A.off) return; this.desk(); if (A.ctx.state !== 'running') A.ctx.resume().catch(() => {}); }; ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach((t) => addEventListener(t, wake, { capture: true, passive: true }));
    document.addEventListener('visibilitychange', () => { if (!A.ctx) return; if (document.hidden) A.ctx.suspend(); else if (!A.off) A.ctx.resume().catch(() => {}); });
    // 按钮的响声：看按的是什么
    document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (!b || b.closest('.audition')) return; const t = b.textContent, k = b.className; if (/\b(roll|crewmate|quietly)\b/.test(k) || /掷骰/.test(t)) return; this.cue(/街册|行情/.test(t) ? 'page' : /放大|还原|全屏/.test(t) ? 'zoom' : /^(关上|收回|不|算了|先不用|返回|照)/.test(t.trim()) ? 'shut' : 'tap'); }, true);
  }
  fetchSound(n) { const A = this.snd; if (A.asked[n]) return; A.asked[n] = 1; A.w.postMessage(n); }
  // 声音设备：一条总线，带一点街面回声，最后压住过响的
  desk() {
    const A = this.snd; if (A.ctx) return; const c = (A.ctx = new (window.AudioContext || window.webkitAudioContext)()), lim = new DynamicsCompressorNode(c, { threshold: -8, knee: 6, ratio: 10, attack: 0.002, release: 0.16 }), n = Math.floor(c.sampleRate * 0.5), ir = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; y += ((Math.random() * 2 - 1) * Math.exp(-t / 0.09) - y) * 0.4; d[i] = t < 0.008 ? 0 : y; } }
    A.bus = new GainNode(c, { gain: 1.7 }); A.bed = new GainNode(c, { gain: 1 }); A.lips = new GainNode(c, { gain: 1 }); A.room = new ConvolverNode(c, { buffer: ir }); const wet = new GainNode(c, { gain: 0.22 }); A.bus.connect(lim); A.bus.connect(A.room); A.room.connect(wet).connect(lim); A.bed.connect(lim); A.lips.connect(lim); lim.connect(c.destination);
  }
  // 放一声。take 指定第几个版本，不给就轮着来；wait 晚几秒；pan 左右
  cue(name, { level = 1, rate = 1, wait = 0, pan = 0, take } = {}) {
    const A = this.snd; if (!A || A.off || this.auto || this.city3d || !A.ctx || document.hidden || this.E.rush) return 0; if (A.ctx.state !== 'running' && performance.now() - A.tap > 1500) return 0; if (A.log.length < 4000) A.log.push(name); const l = A.bank[name]; if (!l) { if (A.names && !A.names.includes(name)) console.error('没有这个声音：' + name); return 0; }
    const n = take == null ? (A.turn[name] = (A.turn[name] == null ? Math.floor(Math.random() * l.length) : A.turn[name] + 1) % l.length) : Math.max(0, Math.min(l.length - 1, take)), b = l[n], c = A.ctx, s = new AudioBufferSourceNode(c, { buffer: b, playbackRate: rate * (take == null ? 0.98 + Math.random() * 0.04 : 1) }), g = new GainNode(c, { gain: level });
    s.connect(g); if (pan) g.connect(new StereoPannerNode(c, { pan })).connect(A.bus); else g.connect(A.bus); s.start(c.currentTime + Math.max(0, wait)); return b.duration / rate;
  }
  // 绕着放的：车轮、鸟叫、虫鸣、雨。level 给 0 就慢慢收掉
  drone(name, level, rate = 1) {
    const A = this.snd, c = A.ctx; if (!c || A.off) return; let L = A.loops[name]; if (!L) { if (level < 0.01 || !A.bank[name]) return; L = A.loops[name] = { s: new AudioBufferSourceNode(c, { buffer: A.bank[name][0], loop: true }), g: new GainNode(c, { gain: 0 }), v: 0 }; L.s.connect(L.g).connect(/^a_/.test(name) ? A.bed : A.bus); L.s.start(); }
    if (Math.abs(L.v - level) > 0.01) { L.v = level; L.g.gain.setTargetAtTime(level, c.currentTime, /^a_/.test(name) ? 0.8 : 0.05); } L.s.playbackRate.value = rate; if (!level) { if (!L.end) L.end = c.currentTime + (/^a_/.test(name) ? 5 : 0.5); else if (c.currentTime > L.end) { L.s.stop(); delete A.loops[name]; } } else L.end = 0;
  }
  // 人在画面哪边，声音就从哪边来；画面外的轻一些
  from(p) { const E = this.E, q = E.P(p.x, p.y, 0), u = q[0] / E.W - 0.5; return { pan: Math.max(-0.6, Math.min(0.6, u * 1.3)), level: Math.abs(u) > 0.62 || q[1] < -20 || q[1] > E.H + 80 ? 0.4 : 1 }; }
  // ---- 说话：真人录音，一人一个文件，voices/tycoon/lines.json 记着每句从第几秒起、多长。词在 lines.js ----
  async fetchVoice(id) {
    const A = this.snd; if (!A || A.cast[id]) return; const V = (A.cast[id] = {}); try {
      A.book = A.book || fetch('/voices/tycoon/lines.json').then((r) => (r.ok ? r.json() : null)); const list = (await A.book)[id], raw = await (await fetch('/voices/tycoon/' + id + '.mp3')).arrayBuffer(); while (!A.ctx) await new Promise((ok) => setTimeout(ok, 200));
      const audio = await A.ctx.decodeAudioData(raw); V.shift = Math.max(0, Math.min(0.06, audio.duration - list.total)); V.audio = audio; V.list = list; if (A.ready) A.ready(id);
    } catch (e) { V.none = true; }
  }
  // 让 p 说一句。show 管气泡写不写；wait 晚几秒。一次只有一个人说，排太久就只留气泡。别人的零碎话少说几句，免得吵
  speak(p, key, show = true, wait = 0) {
    const W = this.words()[p.cast || 'amin'], l = W && W[key]; if (!l) return; const A = this.snd, k = p.cast + key, n = A ? (A.said[k] = ((A.said[k] == null ? Math.floor(Math.random() * l.length) : A.said[k] + 1) % l.length)) : 0; if (show) p.say = l[n]; if (this.E.rush) return;
    if (!A || !A.ctx || this.auto || this.city3d || (p.i !== this.me && !show && /^(buy|up|lap|turn)$/.test(key) && Math.random() < 0.4)) return; const now = A.ctx.currentTime, at = Math.max(now + wait, A.free), f = this.from(p); if (at - now - wait > (this.E.rate > 1 ? 0.4 : 1.4)) return; const d = this.utter(p.cast, key, n, { wait: at - now, pan: f.pan, level: (p.i !== this.me ? 0.85 : 1) * Math.max(0.7, f.level) }); if (d) A.free = at + d + 0.05;
  }
  utter(id, key, n, { wait = 0, pan = 0, level = 1 } = {}) {
    const A = this.snd, V = A.cast[id]; if (A.off || !V || !V.audio || document.hidden || (A.ctx.state !== 'running' && performance.now() - A.tap > 1500)) return 0; const l = V.list[key]; if (!l) return 0; const c = A.ctx, [from, long] = l[n % l.length], s = new AudioBufferSourceNode(c, { buffer: V.audio }), g = new GainNode(c, { gain: level }), at = c.currentTime + wait;
    s.connect(g).connect(new StereoPannerNode(c, { pan })).connect(A.lips); s.start(at, from + V.shift, long); if (A.log.length < 4000) A.log.push('说:' + id + '_' + key); A.talk = [s, g];
    // 说话时别的声音让一让
    [A.bus.gain, A.bed.gain].forEach((x, i) => { const v = i ? 1 : 1.7; x.setTargetAtTime(v * 0.5, at, 0.04); x.setTargetAtTime(v, at + long, 0.15); }); return long;
  }
  // 规则代码里喊的老名字，换成这一套
  fx(name, v) {
    const A = this.snd; if (!A || this.auto || this.city3d) return; const r = this.E.rate || 1, me = this.P4 && this.self();
    if (name === 'dice') { this.cue('shake', { rate: r > 1 ? 1.3 : 1 }); (this.dice ? this.dice.v : [1]).forEach((_, i) => this.cue('land', { wait: (0.6 + i * 0.1) / r, level: 1 - i * 0.15 })); }
    else if (name === 'hop') { if (this.race) this.cue('row'); else this.cue('hop', { take: Math.min(9, A.n++) }); }
    else if (name === 'coin') this.cue(v >= 300 ? 'coin3' : v >= 100 ? 'coin2' : 'coin1');
    else if (name === 'flip') { this.cue('flip'); if (this.state.cast) this.hello(this.mine); }
    else if (name === 'gold') { if (this.pot) this.cue('scoopgold'); else if (this.state.cast) { this.cue('start'); } }
    else if (name === 'home') this.cue(this.race ? 'go' : 'whole');
    else if (name === 'bell') this.cue(this.race ? 'good' : this.isNight(this.round) ? 'night' : 'morning');
    else if (name === 'build') { if (v < 2) this.cue('seal'); this.cue('build' + Math.max(1, Math.min(4, v || 1)), { wait: v < 2 ? 0.2 : 0 }); }
    else if (name === 'bad') { if (!v) this.cue('flat'); }
    else if (name === 'turn') { this.cue('turn'); if (me && (A.mine = (A.mine || 0) + 1) % 2) this.speak(me, 'turn', false, 0.35); }
    else { const to = { hit: 'boom', fly: 'c_storm', jump: 'scoop', tap: 'ready' }[name] || name; this.cue(to); }
  }
  // 选人时自报家门。换人就打断上一个
  hello(id) { const A = this.snd; if (!A || !A.ctx) return; const t = A.ctx.currentTime; if (A.talk) { A.talk[1].gain.setTargetAtTime(0, t, 0.02); A.talk[0].stop(t + 0.1); } this.utter('hi', id, 0, { wait: 0.1 }); this.fetchVoice(id); }
  // 街闻和全屏大卡，各有开场的声音
  omen(id) { const to = { morning: 'bell', tea: 'bell', night: 'tense', seal: 'gavel', rain: 'thunder', fair: 'fair', build: 'build1', harvest: 'harvest', typhoon: 'c_storm', trader: 'shop', lamps: 'lamps', vacant: 'gavel', feast: 'feast', dark: 'dark', crackers: 'c_fire', porridge: 'feast', dragon: 'fair', count: 'lamps', fishball: 'c_stall', jasmine: 'harvest', archery: 'parade', guozhuang: 'fair', quest: 'quest', duel: 'stage', jail: 'jail', level: 'grab' }[id]; if (to) this.cue(to, { wait: 0.16 }); }
  // 每一帧看一眼局面，哪里变了就在哪里出声：脚落地、换表情、开口、路人跟上、竞价、天色
  listen() {
    const A = this.snd; if (!A || !A.ctx || this.auto || this.city3d || !this.P4) return; const E = this.E, s = this.state, r = E.rate || 1; let wheel = '';
    this.P4.forEach((p) => {
      const q = A.seen[p.i] || (A.seen[p.i] = {}), foot = this.mode(p) === 'foot', f = p.going ? this.from(p) : null; if (!A.cast[p.cast]) this.fetchVoice(p.cast);
      if (p.on && !q.on) { A.n = 0; if (p.i !== this.me && Math.random() < 0.35) this.speak(p, 'turn', false, 0.1); }
      if (p.going) { if (foot) { const h = Math.floor(p.step * 2); if (h !== q.half) this.cue(p.cast + '_step', { pan: f.pan, level: f.level }); q.half = h; } else wheel = p.ride; } else q.half = -1;
      const dip = this.C[p.pos].dip > 0; if (dip && !q.dip) this.cue('stone'); q.dip = dip; q.on = p.on;
    });
    ['bike', 'scooter', 'car'].forEach((k) => this.drone('r_' + k, wheel === k ? 1 : 0, r > 1 ? 1.25 : 1));
    this.npc.forEach((n, i) => { const q = A.seen['n' + i] || (A.seen['n' + i] = { host: n.host }); if (n.host >= 0 && n.host !== q.host) this.cue('p_' + n.kind); q.host = n.host; });
    if (s.phase !== A.phase) { if (s.phase === 'choose' || s.phase === 'pick') this.cue('choose'); if (s.phase === 'sheet') this.cue('paper'); if (s.phase === 'shop') this.cue(s.shelf && s.shelf.name === '车行' ? 'garage' : 'shop'); A.phase = s.phase; }
    const call = s.phase === 'bid' && s.bid ? s.bid.call : ''; if (call !== A.call) { const k = ['第一次', '第二次', '成交'].indexOf(call); if (k >= 0) this.cue('gavel', { take: k }); else if (/出/.test(call)) { this.cue('bid'); const who = this.P4.find((p) => call.startsWith(p.name)); if (who && !A.bids.includes(who.i)) { A.bids.push(who.i); this.speak(who, 'bid', false, 0.1); } } else if (/起拍/.test(call)) { A.bids = []; this.cue('gavel', { take: 0 }); } else if (call) this.cue('gavel', { take: 0 }); A.call = call; }
    if (this.race) { const b = this.race.beat; [1, 2, 3].forEach((k) => { if (this.race.go && b[k] !== (A.beat || [])[k]) this.cue('rival', { level: 0.8, pan: (k - 2) * 0.3 }); }); A.beat = [...b]; }
    if (this.pot && this.pot.go) { const n = this.pot.balls.filter((b) => !b.hit).length, k = Math.ceil(this.pot.left); if (n > (A.balls || 0)) this.cue('blub'); A.balls = n; if (k !== A.left && k <= 3 && k > 0) this.cue('tick'); A.left = k; }
    // 环境声：白天鸟叫流水，夜里虫鸣，下雨沙沙。演小戏时收掉
    if (E.t - (A.air || -9) > 0.3 || E.t < A.air) { A.air = E.t; const calm = this.race || this.pot || this.sky || this.toy || s.over ? 0 : 1, wet = this.day && this.day.id === 'rain' ? 1 : 0, n = E.night || 0; this.drone('a_day', calm * (n < 0.5 ? 1 - n * 1.6 : 0) * (wet ? 0.3 : 1)); this.drone('a_night', calm * (n > 0.4 ? n : 0) * (wet ? 0.3 : 1)); this.drone('a_rain', calm * Math.max(wet * 0.7, this.rain || 0)); }
  }
  quietly() { const A = this.snd; if (!A) return; A.off = !A.off; try { localStorage.setItem('gamecollections.mute', A.off ? '1' : '0'); } catch (e) { /* 只管这一次 */ } if (A.off) { if (A.ctx) A.ctx.suspend(); } else { this.desk(); A.ctx.resume().catch(() => {}); this.cue('turn'); } this.setState({}); }
  // ---- 试听：网址后面加 ?sounds ----
  score() {
    const R = this.roster(), each = (id) => [...Object.entries(this.words()[id]).flatMap(([k, l]) => l.map((t, n) => ['say ' + id + ' ' + k + ' ' + n, t])), [id + '_walk', '（走六步）'], [id + '_prop', '（随身的东西）']];
    return [...Object.keys(R).map((id) => [R[id].name, R[id].role, each(id), id]),
      ['掷骰走路', '', [['turn', '轮到你'], ['dice1', '掷一颗'], ['dice3', '掷三颗'], ['steps', '一格一格走'], ['stone', '停下'], ['lap', '路过南门兜'], ['gate', '过牌坊']]], ['车', '', [['bikebell', '买自行车'], ['beep', '买小电驴'], ['horn', '买小汽车'], ['r_bike', '骑自行车'], ['r_scooter', '骑小电驴'], ['r_car', '开小汽车'], ['flat', '爆胎'], ['mend', '修车'], ['gas', '加油']]],
      ['钱', '', [['coin1', '收一点'], ['coin2', '收一百多'], ['coin3', '收大钱'], ['spill', '铜钱飞过去'], ['pay', '付钱']]], ['铺子', '', [['buy', '买下，盖平房'], ['build2', '盖木楼'], ['build3', '盖洋楼'], ['build4', '地标落成'], ['whole', '集齐一条街'], ['grab', '强买'], ['down', '拆楼']]], ['竞价', '', [['bid', '加价'], ['gavel0', '第一次'], ['gavel1', '第二次'], ['gavel2', '成交']]],
      ['手牌', '', [['flip', '翻牌'], ['draw', '拿牌'], ['c_walk', '抄近巷'], ['c_umbrella', '油纸伞'], ['c_calm', '太平燕'], ['c_half', '算他的'], ['c_swap', '借过借过'], ['c_stall', '鱼丸摊'], ['c_fire', '串炮'], ['fuse', '引线'], ['boom', '炮炸了'], ['c_fix', '翻修石板'], ['c_pool', '凑份子'], ['c_mom', '喊你吃饭'], ['c_sweet', '茉莉飘香'], ['c_nail', '撒钉子'], ['c_tow', '拖车'], ['c_storm', '台风']]],
      ['地方', '', [['shop', '百货行'], ['garage', '车行'], ['stage', '戏台划拳'], ['opera', '戏园开演'], ['spa', '温泉'], ['sick', '送医院'], ['jail', '进警局'], ['free', '交钱出来'], ['bus', '搭车'], ['boat', '搭船'], ['news', '翻街闻'], ['quest', '委托办成']]], ['路人', '', [['p_luck', '送财依伯'], ['p_debt', '讨债先生'], ['p_mason', '包工头'], ['p_thief', '扒手']]],
      ['天色和日子', '', [['morning', '天亮'], ['night', '天黑打更'], ['thunder', '下雨'], ['fair', '赶集'], ['harvest', '好收成'], ['parade', '花灯队'], ['dark', '全街熄灯'], ['feast', '开席'], ['tense', '最后三轮'], ['a_day', '白天的街'], ['a_night', '夜里的街'], ['a_rain', '雨声']]], ['小戏和收市', '', [['ready', '龙舟倒数'], ['go', '开划'], ['row', '划一桨'], ['lantern', '数灯笼'], ['scoop', '捞到鱼丸'], ['scoopgold', '捞到金的'], ['miss', '没捞到'], ['good', '答对了'], ['petal', '接到茉莉'], ['gem', '接到金花'], ['lampn', '点亮一盏灯'], ['bowup', '拉弓'], ['whist', '响箭飞出去'], ['thunk', '射中'], ['gzd', '锅庄的鼓'], ['gzp', '踩对步子'], ['win', '你赢了'], ['lose', '没赢']]],
      ['按钮', '', [['tap', '按一下'], ['page', '翻街册'], ['shut', '关上'], ['paper', '递地契'], ['choose', '摆出选项'], ['zoom', '放大']]]];
  }
  tryOut(k) {
    const A = this.snd, [who, what] = k.split('_'), R = this.roster(); (A.stop || []).forEach((n) => clearTimeout(n)); A.stop = []; Object.keys(A.loops).forEach((n) => { A.loops[n].s.stop(); delete A.loops[n]; }); const later = (f, s) => A.stop.push(setTimeout(f, s * 1000));
    if (/^say /.test(k)) { const [, id, key, n] = k.split(' '), file = key === 'hi' ? 'hi' : id, go = () => { if (A.talk) { A.talk[1].gain.setTargetAtTime(0, A.ctx.currentTime, 0.02); A.talk[0].stop(A.ctx.currentTime + 0.1); } this.utter(file, key === 'hi' ? id : key, +n); }; this.desk(); this.fetchVoice(file); if (A.cast[file].audio) go(); else A.ready = (x) => { if (x === file) { A.ready = null; go(); } }; return; }
    if (/^[ar]_/.test(k)) { this.drone(k, /^a_/.test(k) ? 2.2 : 1); later(() => { if (A.loops[k]) { A.loops[k].s.stop(); delete A.loops[k]; } }, /^a_/.test(k) ? 9 : 2.5); return; }
    if (R[who] && what === 'walk') { for (let i = 0; i < 6; i++) this.cue(who + '_step', { wait: i * 0.27, level: 1.6 }); return; }
    if (/^dice/.test(k)) { this.cue('shake'); for (let i = 0; i < +k[4]; i++) this.cue('land', { wait: 0.6 + i * 0.1 }); return; } if (k === 'steps') { for (let i = 0; i < 6; i++) this.cue('hop', { take: i, wait: i * 0.3 }); return; } if (k === 'buy') { this.cue('seal'); this.cue('build1', { wait: 0.2 }); return; } if (/^gavel/.test(k)) { this.cue('gavel', { take: +k[5] }); return; } this.cue(k);
  }
  audition() {
    const el = (t, c, x) => Object.assign(document.createElement(t), { className: c || '', textContent: x || '' }), box = el('div', 'audition'), css = el('style'); css.textContent = '.audition{position:fixed;inset:0;z-index:99;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;background:#fff1cf;color:#3a2430;font:700 16px/1.4 "PingFang SC","Microsoft YaHei",sans-serif;padding:14px max(14px,env(safe-area-inset-right)) 60px max(14px,env(safe-area-inset-left))}.audition h1{font-size:24px;margin:0 0 2px}.audition p{margin:0 0 10px;color:#7a5a3c;font-size:14px}.audition h2{display:flex;align-items:center;gap:8px;font-size:19px;margin:18px 0 8px}.audition h2 img{width:52px;height:52px;border-radius:50%;border:2.5px solid #3a2430;background:#fff8e6}.audition h2 small{font-size:13px;color:#7a5a3c}.audition section div{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px}.audition button{min-height:48px;border:2.5px solid #3a2430;border-radius:14px;background:#fff8e6;color:#3a2430;font:inherit;font-size:15px;padding:4px 6px;box-shadow:0 3px 0 rgba(58,36,48,.35)}.audition button.on{background:#ffc93c}.audition button:active{transform:translateY(2px);box-shadow:none}';
    box.append(css, el('h1', '', '大富翁的声音'), el('p', '', '点一下听一个。手机请先关掉静音拨片')); const all = [];
    this.score().forEach(([t, sub, l, id]) => { const s = el('section'), h = el('h2', '', ''), g = el('div'); if (id) { const m = el('img'); m.alt = ''; h.append(m); this.inked(id).then(() => { m.src = this.portrait(id, '', true); }); } h.append(el('span', '', t)); if (sub) h.append(el('small', '', sub)); l.forEach(([k, n]) => { const b = el('button', '', n); b.type = 'button'; b.onclick = () => { all.forEach((x) => x.classList.toggle('on', x === b)); this.tryOut(k); }; all.push(b); g.append(b); }); s.append(h, g); box.append(s); }); document.body.append(box); this.heard = all;
  }
