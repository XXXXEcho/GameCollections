import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { readFileSync, readdirSync } from 'node:fs';
import { Server } from 'socket.io';
import { connectRooms } from './rooms.mjs';
import { connectTables } from './tables.mjs';
import { connectTycoon, versionOf } from './tycoon.mjs';
import { tycoonAudit } from './tycoon-audit.mjs';
import { source } from './rules.mjs';
import { send as deliver } from './send.mjs';

const port = Number(process.env.PORT || 8767);
const audit = tycoonAudit();
const interfaces = Object.entries(networkInterfaces()).filter(([name]) =>
  !/virtual|vmware|vethernet/i.test(name));
const addresses = interfaces.flatMap(([name, items]) => items
  .filter(i => i.family === 'IPv4' && !i.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))
  .map(i => ({ name, origin: 'http://' + i.address + ':' + port })));
// 放在公网服务器上时用 PUBLIC_ORIGIN 指定网址，不然开桌页显示的网址和邀请链接是内网地址，外面的人打不开
if (process.env.PUBLIC_ORIGIN) addresses.splice(0, Infinity, { name: '公网', origin: process.env.PUBLIC_ORIGIN });
if (!addresses.length) addresses.push({ name: '本机', origin: 'http://127.0.0.1:' + port });

const file = path => new URL(path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const pages = new Set(readdirSync(file('../design/canvas/project/')).filter(n => n.endsWith('.dc.html')));
const publicFiles = new Map([
  ['/table.css', ['text/css', 'table.css']],
  ['/table.js', ['text/javascript', 'table.js']],
  ['/fit.js', ['text/javascript', 'fit.js']],
  ['/board.js', ['text/javascript', 'board.js']],
  ['/city.css', ['text/css', 'city.css']],
  ['/city3d.js', ['text/javascript', 'city3d.js']],
  ['/cities.js', ['text/javascript', 'cities.js']],
  ['/play.css', ['text/css', 'play.css']],
  ['/play.js', ['text/javascript', 'play.js']],
  ['/effects.js', ['text/javascript', 'effects.js']],
  ['/together.js', ['text/javascript', 'together.js']],
  ['/zoom.js', ['text/javascript', 'zoom.js']],
  ['/chat.js', ['text/javascript', 'chat.js']],
  ['/banter.js', ['text/javascript', 'banter.js']],
  ['/portraits.js', ['text/javascript', 'portraits.js']],
  ['/faces.js', ['text/javascript', 'faces.js']],
  ['/table3d.js', ['text/javascript', 'table3d.js']],
  ['/scenes.js', ['text/javascript', 'scenes.js']],
  ['/minis.js', ['text/javascript', 'minis.js']],
  ['/sculpt.js', ['text/javascript', 'sculpt.js']],
  ['/rides.js', ['text/javascript', 'rides.js']],
  ['/folk.js', ['text/javascript', 'folk.js']],
  ['/sound.js', ['text/javascript', 'sound.js']],
  ['/foley.js', ['text/javascript', 'foley.js']],
  ['/sounds', ['text/html', 'sounds.html']],
  ['/voices/lines.json', ['application/json', 'voices/lines.json']],
  ['/voices/bluff/lines.json', ['application/json', 'voices/bluff/lines.json']],
  ['/voices/mahjong/lines.json', ['application/json', 'voices/mahjong/lines.json']],
  ['/voices/tycoon/lines.json', ['application/json', 'voices/tycoon/lines.json']],
  ['/tycoon.js', ['text/javascript', 'tycoon.js']],
  ['/tycoon-report.js', ['text/javascript', 'tycoon-report.js']],
  ['/tycoon.css', ['text/css', 'tycoon.css']],
  ['/wire.mjs', ['text/javascript', 'wire.mjs']],
  ['/toy.js', ['text/javascript', 'toy.js']],
  ['/maps.mjs', ['text/javascript', 'maps.mjs']],
  ['/sheet.html', ['text/html', '../design/preview/sheet.html']]
]);

// 加载画面放在页面最前头，脚本还没到就先动起来
const withLoading = page => page.replace('<body>', () => '<body>\n' + read('loading.html'));

// 网络字体改成后台加载，连不上时先用系统字体，不让整页白着等。
const solo = /^(Mahjong|Guandan|Tycoon|Flying(?!Glass|Scroll)|Bluff)/;
function readPage(name) {
  let page = read('../design/canvas/project/' + name);
  if (solo.test(name)) {
    page = page.replace('<script src="./support.js">',
      '<meta name="viewport" content="width=device-width,initial-scale=1,minimum-scale=1">\n<script src="/fit.js"></script>\n$&');
  }
  // 大富翁进门先问开房还是自己练。版本号和服务器上当裁判的那份规则对得上才能同桌
  if (/^Tycoon/.test(name)) {
    page = page.replace('<script src="./support.js">', '<script src="/tycoon-report.js"></script>\n<script>window.tycoonVersion = "' + versionOf(page) + '"; window.tycoonGate = game => import("/tycoon.js").then(m => m.gate(game));</script>\n$&');
  }
  // 单机对局沿用画板的手绘场景，只有电视演示页加载 3D 渲染器。
  if (name === 'TvTycoon.dc.html') {
    page = page.replace('</head>', '<link rel="stylesheet" href="/city.css">\n' +
      '<script type="importmap">{"imports":{"three":"/three/build/three.module.min.js","three/addons/":"/three/examples/jsm/"}}</script>\n' +
      '<script type="module" src="/city3d.js"></script>\n</head>');
  }
  // 从主屏幕图标打开时没有地址栏
  page = page.replace('</head>', '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="凑一桌"><link rel="apple-touch-icon" href="/icon.png"></head>');
  return page.replace(
    /<link rel="stylesheet" (href="https:\/\/fonts\.googleapis\.com[^"]*")>/g,
    '<link rel="stylesheet" media="print" onload="this.media=\'all\'" $1>');
}

const server = createServer((req, res) => {
  const send = (mime, body, status, cache) => deliver(req, res, { mime, body, status, cache });
  try {
    const { pathname, searchParams } = new URL(req.url, 'http://localhost');
    if (pathname === '/tycoon-events') return audit.report(req, res);
    // 大厅输房号：是牌桌就去牌桌，不然按飞行棋的房号进
    if (pathname === '/join') {
      const code = /^[0-9]{4}$/.exec(searchParams.get('join') || '')?.[0] || '', kind = cards.kindOf(code);
      const rich = tycoon.has(code) && '/TycoonPortrait.dc.html?room=' + code;
      res.writeHead(302, { Location: rich || (kind ? '/play?game=' + kind + '&room=' + code : '/table?join=' + code), 'Cache-Control': 'no-store' });
      return res.end();
    }
    if (pathname === '/tycoon.html') return send('text/html', withLoading(readPage('Tycoon.dc.html')));
    if (pathname === '/logic.js') return send('text/javascript', source());
    const vendor = /^\/three\/(build|examples\/jsm)\/([\w./-]+\.js)$/.exec(pathname);
    if (vendor && !pathname.includes('..')) {
      return send('text/javascript', readFileSync(file('../node_modules' + pathname)), 200, 'public, max-age=604800');
    }
    if (pathname === '/icon.png') return send('image/png', readFileSync(file('./icon.png')), 200, 'public, max-age=86400');
    const voice = /^\/voices\/((?:(?:mahjong|bluff)\/)?[0-4]|tycoon\/[a-z]+)\.mp3$/.exec(pathname);
    if (voice) return send('audio/mpeg', readFileSync(file('./voices/' + voice[1] + '.mp3')));
    const picture = /^\/maps\/(\w+)\.webp$/.exec(pathname);
    if (picture) return send('image/webp', readFileSync(file('./maps/' + picture[1] + '.webp')));
    if (pathname === '/support.js') {
      return send('text/javascript', 'window.onlineTables = true;\n' + read('../design/preview/support.js'));
    }
    const page = pathname === '/' ? 'Main.dc.html' : pathname.slice(1);
    if (pages.has(page)) return send('text/html', /^Tycoon/.test(page) ? withLoading(readPage(page)) : readPage(page));
    if (pathname === '/play' || pathname === '/table') return send('text/html', withLoading(read(pathname.slice(1) + '.html')));
    const entry = publicFiles.get(pathname);
    if (entry) return send(entry[0], readFileSync(file(entry[1])));
    send('text/plain', '找不到页面', 404);
  } catch {
    send('text/plain', '加载失败', 500);
  }
});
const io = new Server(server, {
  pingInterval: 10000, pingTimeout: 10000, maxHttpBufferSize: 8192,
  allowRequest: (req, done) => done(null, !req.headers.origin || req.headers.origin === 'http://' + req.headers.host)
});
// 房号三边不重
const rooms = connectRooms(io, addresses, { taken: code => cards.has(code) || tycoon.has(code) });
const cards = connectTables(io, addresses, { taken: code => rooms.has(code) || tycoon.has(code) });
const tycoon = connectTycoon(io, addresses, { audit: audit.online, taken: code => rooms.has(code) || cards.has(code) });
server.listen(port, '0.0.0.0', () => {
  console.log('凑一桌 http://127.0.0.1:' + port);
  addresses.forEach(a => console.log(a.name, a.origin));
});
