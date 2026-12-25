// 单机练习的画板是固定尺寸，这里按屏幕横竖挑版本，再等比放大到整屏。
// 开发时想看原尺寸，在地址后加 ?fixed。
(() => {
  const boards = {
    Mahjong: 'MahjongPortrait', Guandan: 'GuandanPortrait', Tycoon: 'TycoonPortrait',
    FlyingChess: 'FlyingPortrait', Bluff: null
  };
  if (location.search.includes('fixed')) return;
  const name = location.pathname.slice(1).replace('.dc.html', '');
  const wide = name in boards;
  const partner = wide ? boards[name] : Object.keys(boards).find(k => boards[k] === name);
  const landscape = innerWidth > innerHeight;
  if (partner && landscape !== wide) return location.replace(partner + '.dc.html');

  const [width, height] = wide && partner ? [844, 390] : [390, 844];
  const ratio = window.devicePixelRatio || 1;
  // 大富翁的城市铺满窗口，界面跟着窗口走，不按固定画板留边。
  const open = name.startsWith('Tycoon');
  const scale = () => open
    ? (wide ? Math.min(1.6, innerHeight / 390) : Math.min(1.35, innerWidth / 390))
    : Math.min(innerWidth / width, innerHeight / height);
  // 画布按放大后的实际像素绘制，放大也不糊。
  window.realPixelRatio = ratio;
  Object.defineProperty(window, 'devicePixelRatio', { get: () => ratio * Math.max(1, scale()) });

  function fit() {
    const board = document.querySelector('x-dc');
    const k = scale();
    const w = open ? innerWidth / k : width, h = open ? innerHeight / k : height;
    board.style.cssText = `display:block;position:fixed;width:${w}px;height:${h}px;` +
      `left:${(innerWidth - w * k) / 2}px;top:${(innerHeight - h * k) / 2}px;` +
      `transform:scale(${k});transform-origin:0 0`;
    const surface = board.querySelector(':scope > div');
    if (surface) document.documentElement.style.background = getComputedStyle(surface).backgroundColor;
  }
  if (open) document.write('<style>x-dc>div{width:100%!important;height:100%!important}</style>');
  addEventListener('DOMContentLoaded', () => {
    fit();
    addEventListener('resize', fit);
  });
  document.addEventListener('click', event => {
    if (event.target.closest('[aria-label="菜单"]') && confirm('回大厅？这一局不会保存。')) location.href = '/';
  });
})();
