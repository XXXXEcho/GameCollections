import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { readFileSync, readdirSync } from 'node:fs';
import { Server } from 'socket.io';
import { connectRooms } from './rooms.mjs';

const port = Number(process.env.PORT || 8767);
const interfaces = Object.entries(networkInterfaces()).filter(([name]) =>
  !/virtual|vmware|vethernet/i.test(name));
const addresses = interfaces.flatMap(([name, items]) => items
  .filter(i => i.family === 'IPv4' && !i.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))
  .map(i => ({ name, origin: 'http://' + i.address + ':' + port })));
if (!addresses.length) addresses.push({ name: '本机', origin: 'http://127.0.0.1:' + port });

const file = path => new URL(path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const pages = new Set(readdirSync(file('../design/canvas/project/')).filter(n => n.endsWith('.dc.html')));
const publicFiles = new Map([
  ['/table', ['text/html', 'table.html']],
  ['/table.css', ['text/css', 'table.css']],
  ['/table.js', ['text/javascript', 'table.js']],
  ['/fit.js', ['text/javascript', 'fit.js']],
  ['/board.js', ['text/javascript', 'board.js']],
  ['/city.css', ['text/css', 'city.css']],
  ['/city3d.js', ['text/javascript', 'city3d.js']],
  ['/cities.js', ['text/javascript', 'cities.js']],
  ['/play', ['text/html', 'play.html']],
  ['/play.css', ['text/css', 'play.css']],
  ['/play.js', ['text/javascript', 'play.js']],
  ['/faces.js', ['text/javascript', 'faces.js']],
  ['/table3d.js', ['text/javascript', 'table3d.js']],
  ['/scenes.js', ['text/javascript', 'scenes.js']],
  ['/minis.js', ['text/javascript', 'minis.js']],
  ['/sculpt.js', ['text/javascript', 'sculpt.js']],
  ['/rides.js', ['text/javascript', 'rides.js']],
  ['/folk.js', ['text/javascript', 'folk.js']],
  ['/sound.js', ['text/javascript', 'sound.js']],
  ['/toy.js', ['text/javascript', 'toy.js']],
  ['/maps.mjs', ['text/javascript', 'maps.mjs']],
  ['/sheet.html', ['text/html', '../design/preview/sheet.html']]
]);

// 网络字体改成后台加载，连不上时先用系统字体，不让整页白着等。
// 三款牌类的规则写在 design/src/，拼成模块给牌桌页面用。
function logic() {
  const body = (...names) => names.map(name => read('../design/src/' + name + '.js')).join('\n');
  return 'class Logic {\n  constructor(props) { this.props = props; this.state = {}; }\n' +
    "  setState(next) { this.state = { ...this.state, ...(typeof next === 'function' ? next(this.state) : next) }; this.changed?.(); }\n}\n" +
    'export class Mahjong extends Logic {\n' + body('face', 'mj') + '\n}\n' +
    'export class Guandan extends Logic {\n' + body('cards', 'gd') + '\n}\n' +
    'export class Bluff extends Logic {\n' + body('cards', 'bluff') + '\n}\n';
}

const solo = /^(Mahjong|Guandan|Tycoon|Flying(?!Glass|Scroll)|Bluff)/;
function readPage(name) {
  let page = read('../design/canvas/project/' + name);
  if (solo.test(name)) {
    page = page.replace('<script src="./support.js">',
      '<meta name="viewport" content="width=device-width,initial-scale=1,minimum-scale=1">\n<script src="/fit.js"></script>\n$&');
  }
  // 单机对局沿用画板的手绘场景，只有电视演示页加载 3D 渲染器。
  if (name === 'TvTycoon.dc.html') {
    page = page.replace('</head>', '<link rel="stylesheet" href="/city.css">\n' +
      '<script type="importmap">{"imports":{"three":"/three/build/three.module.min.js","three/addons/":"/three/examples/jsm/"}}</script>\n' +
      '<script type="module" src="/city3d.js"></script>\n</head>');
  }
  return page.replace(
    /<link rel="stylesheet" (href="https:\/\/fonts\.googleapis\.com[^"]*")>/g,
    '<link rel="stylesheet" media="print" onload="this.media=\'all\'" $1>');
}

const server = createServer((req, res) => {
  const send = (mime, body, status = 200, cache = 'no-store') => {
    const contentType = mime.startsWith('text/') ? mime + '; charset=utf-8' : mime;
    res.writeHead(status, { 'Content-Type': contentType, 'Cache-Control': cache });
    res.end(body);
  };
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/tycoon.html') return send('text/html', readPage('Tycoon.dc.html'));
    if (pathname === '/logic.js') return send('text/javascript', logic());
    const vendor = /^\/three\/(build|examples\/jsm)\/([\w./-]+\.js)$/.exec(pathname);
    if (vendor && !pathname.includes('..')) {
      return send('text/javascript', readFileSync(file('../node_modules' + pathname)), 200, 'public, max-age=604800');
    }
    const picture = /^\/maps\/(\w+)\.webp$/.exec(pathname);
    if (picture) return send('image/webp', readFileSync(file('./maps/' + picture[1] + '.webp')));
    if (pathname === '/support.js') {
      return send('text/javascript', 'window.onlineTables = true;\n' + read('../design/preview/support.js'));
    }
    const page = pathname === '/' ? 'Main.dc.html' : pathname.slice(1);
    if (pages.has(page)) return send('text/html', readPage(page));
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
connectRooms(io, addresses);
server.listen(port, '0.0.0.0', () => {
  console.log('凑一桌 http://127.0.0.1:' + port);
  addresses.forEach(a => console.log(a.name, a.origin));
});
