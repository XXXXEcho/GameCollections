  // 大地图：外圈 62 格，中间一条过江近路 9 格，共 71 格。北岸老城和码头，南岸船厂和洋楼山，江心一座夜市岛
  city() {
    const G = { A: '#e0604c', B: '#eda02c', C: '#4c8f34', D: '#1f9e98', E: '#4478cf', F: '#9058bd', G: '#4b8aa6', H: '#2fa57c', I: '#bd6b35', J: '#d4578f', K: '#5f5ac8', L: '#d9a41c' };
    const seg = 'M0,4 V0 H3 V2 H6 V0 H10 V2 H13 V1 H16 V9 H13 V8 H10 V10 H6 V8 H3 V9 H0 V5', xy = []; let x = 0, y = 0;
    seg.split(' ').forEach((s) => { if (s[0] === 'M') { [x, y] = s.slice(1).split(',').map(Number); xy.push([x, y]); return; } const to = +s.slice(1); while ((s[0] === 'H' ? x : y) !== to) { if (s[0] === 'H') x += Math.sign(to - x); else y += Math.sign(to - y); xy.push([x, y]); } });
    for (let k = 1; k <= 9; k++) xy.push([8, k]);
    const raw = ['南门兜', 'A光禄坊 360', 'A文儒坊 360', 'A衣锦坊 380', '街闻', 'B杨桥巷 320', 'B郎官巷 320', '牌摊', 'B塔巷 300', '茶亭', 'C黄巷 340', 'C安民巷 320', '街闻', 'C宫巷 340', '福州站', 'D南后街 380', '桥头', 'D东街口 400', '街闻', 'D津泰路 380', '温泉', 'E上杭路 260', 'E下杭路 280', '牌摊', '台江码头', 'E隆平路 260', 'F中亭街 300', '街闻', 'F达道路 280', 'F白马路 280', '牌坊', '鼓山桥', '鼓山桥', 'G船政路 140', 'G昭忠路 120', '马尾港', 'G罗星路 120', 'H君竹路 120', '街闻', '牌摊', 'H儒江路 100', 'H亭江路 100', '温泉', 'I仓前路 200', '街闻', 'I公园路 200', '桥头', 'I对湖路 180', '牌摊', 'J麦园路 220', '仓山站', 'J乐群路 220', 'J马厂街 240', '街闻', 'K洪湾路 160', 'K金榕路 180', 'K浦上路 180', '茶亭', '街闻', '牌坊', '洪山桥', '洪山桥', '牌摊', '街闻', '万寿桥', 'L中洲里 240', 'L江心里 260', 'L灯船里 240', '江南桥', '街闻', '牌摊'];
    // 地价按福州真实地段：鼓楼（南街、三坊、南巷、北巷）最贵，东街口居首；再到台江（台江、双杭、中洲岛）、仓山（烟台山、仓前、金山），马尾（船政、马江）最便宜
    // 这些格子改成店面和大地皮，旁边的空地盖它们的房子
    const sites = { 4: ['大地皮', 0, -1], 27: ['大地皮', 0, -1], 38: ['大地皮', -1, 0], 58: ['大地皮', -1, 0], 7: ['百货行', 0, -1], 39: ['百货行', 0, -1], 70: ['百货行', -1, 0], 14: ['车行', 0, -1], 53: ['车行', 0, -1], 42: ['戏台', 0, -1], 48: ['戏台', -1, 0], 18: ['医院', 0, -1], 44: ['警局', 1, 0] }; Object.keys(sites).forEach((i) => { raw[i] = sites[i][0]; }); raw[62] = raw[23] = '街闻'; raw[63] = '牌摊'; raw[12] = '福州站';
    const kind = { 百货行: 'shop', 车行: 'garage', 戏台: 'stage', 医院: 'clinic', 警局: 'jail', 大地皮: 'biz', 南门兜: 'go', 街闻: 'event', 牌摊: 'card', 茶亭: 'card', 温泉: 'spa', 福州站: 'ride', 台江码头: 'ride', 马尾港: 'ride', 仓山站: 'ride', 牌坊: 'gate', 桥头: 'fork' }, used = new Set(xy.map((p) => p.join())); Object.keys(sites).forEach((i) => used.add([xy[i][0] + sites[i][1], xy[i][1] + sites[i][2]].join()));
    const C = raw.map((s, i) => {
      const land = /^[A-L]/.test(s), [name, price] = (land ? s.slice(1) : s).split(' '), [cx, cy] = xy[i]; let plot = null;
      // 铺子盖在格子靠里的一侧，不挡住街面
      if (land) { plot = (i === 43 || i === 34 ? [[1, 0]] : [[0, -1], [-1, 0], [1, 0], [0, 1]]).map(([a, b]) => [cx + a, cy + b]).find((p) => !used.has(p.join())); used.add(plot.join()); }
      return { i, name, x: cx, y: cy, type: land ? 'land' : kind[name] || 'road', c: land ? G[s[0]] : '', g: land ? s[0] : '', price: name === '大地皮' ? 500 : +price || 0, plot, site: sites[i] ? [cx + sites[i][1], cy + sites[i][2]] : null, biz: '', lv: 0, own: -1, grow: 1, dip: 0, next: [i === 61 ? 0 : i === 70 ? 46 : i + 1] };
    });
    C[16].next = [17, 62]; this.taken = used;
    // 任意两格之间往前走最少几步
    this.far = C.map((_, a) => { const d = Array(C.length).fill(99), q = [a]; d[a] = 0; while (q.length) { const n = q.shift(); C[n].next.forEach((m) => { if (d[m] > d[n] + 1) { d[m] = d[n] + 1; q.push(m); } }); } return d; });
    return C;
  }
  // 花灯队从 a 到 b 的最短路，可以倒着走
  road(a, b) { const from = { [a]: -1 }, q = [a]; while (q.length && from[b] === undefined) { const n = q.shift(); [...this.C[n].next, ...this.C.filter((c) => c.next.includes(n)).map((c) => c.i)].forEach((m) => { if (from[m] === undefined) { from[m] = n; q.push(m); } }); } const l = [b]; while (l[0] !== a) l.unshift(from[l[0]]); return l; }
