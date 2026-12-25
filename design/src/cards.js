  card(code) {
    const S = {
      h: 'M7 13C1 8.500 0 6 0 3.800A3.600 3.600 0 0 1 7 2.600 3.600 3.600 0 0 1 14 3.800C14 6 13 8.500 7 13z',
      d: 'M7 0l6 7-6 7-6-7z',
      s: 'M7 0C9.500 3.200 14 5.400 14 8.600a3.300 3.300 0 0 1-5.900 2L9.300 14H4.700l1.200-3.400A3.300 3.300 0 0 1 0 8.600C0 5.400 4.500 3.200 7 0z',
      c: 'M7 0a3.200 3.200 0 0 1 2.700 5A3.200 3.200 0 1 1 8.200 10.400L9.300 14H4.700L5.800 10.400A3.200 3.200 0 1 1 4.300 5 3.200 3.200 0 0 1 7 0z'
    };
    const N = { h: '红桃', d: '方块', s: '黑桃', c: '梅花' };
    if (code === 'BJ' || code === 'SJ') {
      const big = code === 'BJ';
      return { rank: big ? '大' : '小', suit: '', small: '', mark: '王', ink: big ? '#c8232c' : '#17233f', bg: '#fff', name: big ? '大王' : '小王' };
    }
    const s = code.slice(-1), r = code.slice(0, -1), wild = code === (this.wild || '8h');
    return { rank: r, suit: S[s], small: wild ? '' : S[s], mark: wild ? '配' : '', ink: wild ? '#fff' : s === 'h' || s === 'd' ? '#c8232c' : '#17233f', bg: wild ? '#c8232c' : '#fff', name: (wild ? '逢人配，' : '') + N[s] + r };
  }
  medal(cx, cy, k) {
    let d = '';
    const e = (x, y, a, b, t) => {
      const c = Math.cos(t), s = Math.sin(t), p = (u, v) => (cx + k * (x + u * c - v * s)).toFixed(1) + ' ' + (cy + k * (y + u * s + v * c)).toFixed(1);
      d += 'M' + p(-a, 0) + 'Q' + p(0, -b) + ' ' + p(a, 0) + 'Q' + p(0, b) + ' ' + p(-a, 0) + 'z';
    };
    [[8, 26, 15, 13], [16, 60, 15, 12], [16, 92, 13, 9], [32, 122, 9, 9], [24, 150, 16, 11]].forEach(([n, r, a, b], i) => {
      for (let j = 0; j < n; j++) {
        const t = ((j + (i % 2) / 2) / n) * Math.PI * 2;
        e(Math.cos(t) * r, Math.sin(t) * r, a, b, i === 4 ? t + Math.PI / 2 : t);
      }
    });
    return d;
  }
