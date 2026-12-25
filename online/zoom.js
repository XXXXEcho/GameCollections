// 手机上的缩放。没放大时，双指和双击不放大页面，免得打牌时误触；
// 已经放大了（浏览器自己放的、转屏带出来的），就放开所有手势，在哪儿捏都能缩回来。
const view = window.visualViewport;
const zoomed = () => !!view && view.scale > 1.02;
const mark = () => document.documentElement.classList.toggle('zoomed', zoomed());
view?.addEventListener('resize', mark);
view?.addEventListener('scroll', mark);
// iPhone 不理会网页禁止缩放的设置，只能拦手势
for (const name of ['gesturestart', 'gesturechange']) {
  document.addEventListener(name, event => { if (!zoomed() && event.scale >= 1) event.preventDefault(); }, { passive: false });
}
// 转屏后页面有时会停在放大的样子，重写一遍视口让它回到原大小
const meta = document.querySelector('meta[name=viewport]'), size = meta?.content;
addEventListener('orientationchange', () => setTimeout(() => {
  if (!meta || !zoomed()) return;
  meta.content = size + ',maximum-scale=1.001';
  setTimeout(() => { meta.content = size; mark(); }, 60);
}, 350));
mark();
