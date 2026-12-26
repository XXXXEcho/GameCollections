// 单机练习的画板是固定尺寸，这里按屏幕横竖挑版本，再等比放大到整屏。
// 开发时想看原尺寸，在地址后加 ?fixed。
(() => {
  const boards = {
    Mahjong: 'MahjongPortrait', Guandan: 'GuandanPortrait', Tycoon: 'TycoonPortrait',
    FlyingChess: 'FlyingPortrait', Bluff: null
  };
  if (location.search.includes('fixed')) return;
  const name = location.pathname === '/tycoon.html' ? 'Tycoon' : location.pathname.slice(1).replace('.dc.html', '');
  const wide = name in boards;
  const partner = wide ? boards[name] : Object.keys(boards).find(k => boards[k] === name);
  const landscape = innerWidth > innerHeight;
  // 大富翁由大厅选择入口，直接访问时尊重链接中指定的方向。
  const open = name === 'Tycoon' || name === 'TycoonPortrait';
  if (!open && partner && landscape !== wide) return location.replace(partner + '.dc.html');

  const [width, height] = wide && partner ? [844, 390] : [390, 844];
  const ratio = window.devicePixelRatio || 1;
  // 大富翁的城市铺满窗口，界面跟着窗口走，不按固定画板留边。
  const scale = () => {
    if (!open) return Math.min(innerWidth / width, innerHeight / height);
    // 横竖都在同一页里换布局。手机横屏被地址栏占掉一截，高度常常不到 300，宁可排紧也不缩小字。
    if (innerWidth > innerHeight) return Math.min(1.6, innerWidth / 660, Math.max(innerHeight / 360, Math.min(0.96, innerHeight / 296)));
    return Math.min(1.35, innerWidth / 390, innerHeight / 650);
  };
  // 画布按放大后的实际像素绘制，放大也不糊。
  window.realPixelRatio = ratio;
  Object.defineProperty(window, 'devicePixelRatio', { get: () => ratio * Math.max(1, scale()) });

  // 画板上的一个单位等于屏幕上几个真实像素。大富翁的画布按它来画，和屏幕一比一，不多不少。
  Object.defineProperty(window, 'boardRatio', { get: () => ratio * scale() });

  // 刘海和底部横条占多少，换算成画板里的尺寸交给界面。
  let probe;
  function edges(board, k) {
    if (!probe) {
      probe = document.createElement('i');
      probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
      document.body.append(probe);
    }
    const s = getComputedStyle(probe), at = side => (parseFloat(s['padding' + side]) || 0) / k;
    const inset = window.tableInset = { t: at('Top'), r: at('Right'), b: at('Bottom'), l: at('Left') };
    for (const side of 'trbl') board.style.setProperty('--s' + side, inset[side] + 'px');
  }

  function fit() {
    const board = document.querySelector('x-dc');
    const k = scale();
    const w = open ? innerWidth / k : width, h = open ? innerHeight / k : height;
    board.style.cssText = `display:block;position:fixed;width:${w}px;height:${h}px;` +
      `left:${(innerWidth - w * k) / 2}px;top:${(innerHeight - h * k) / 2}px;` +
      `transform:scale(${k});transform-origin:0 0`;
    if (open) edges(board, k);
    const surface = board.querySelector(':scope > div');
    if (surface) document.documentElement.style.background = getComputedStyle(surface).backgroundColor;
  }
  if (open) {
    // 画面铺到刘海两侧；添加到主屏幕以后打开没有地址栏。
    document.querySelector('meta[name=viewport]').content += ',viewport-fit=cover';
    for (const name of ['apple-mobile-web-app-capable', 'mobile-web-app-capable']) {
      const meta = document.createElement('meta');
      meta.name = name; meta.content = 'yes';
      document.head.append(meta);
    }
  }
  if (open) document.write('<style>html,body{overflow:hidden;overscroll-behavior:none}x-dc{touch-action:pan-x pan-y}x-dc>div{width:100%!important;height:100%!important}x-dc .book,x-dc .shelf{max-width:calc(100% - 24px);overflow:auto}</style>');
  addEventListener('DOMContentLoaded', () => {
    fit();
    addEventListener('resize', fit);
    // iPhone 转屏后尺寸和刘海的数要晚一点才对。
    addEventListener('orientationchange', () => [120, 400, 900].forEach(ms => setTimeout(fit, ms)));
  });
  document.addEventListener('click', event => {
    if (event.target.closest('[aria-label="菜单"]') && confirm('回大厅？这一局不会保存。')) location.href = '/';
  });
})();
