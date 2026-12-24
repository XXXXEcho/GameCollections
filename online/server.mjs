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
  ['/seasons.webp', ['image/webp', 'seasons.webp']],
  ['/table', ['text/html', 'table.html']],
  ['/table.css', ['text/css', 'table.css']],
  ['/table.js', ['text/javascript', 'table.js']],
  ['/board.js', ['text/javascript', 'board.js']],
  ['/flight.mjs', ['text/javascript', '../design/src/flight.mjs']],
  ['/sheet.html', ['text/html', '../design/preview/sheet.html']]
]);

// 与 design/build.py 一样把画板方法拼进类，联机版只调用它的绘制和动画。
function renderer() {
  const parts = ['fly', 'iso', 'air', 'season'].map(name => read('../design/src/' + name + '.js'));
  return "import { flightPath, ringIndex } from './flight.mjs';\n" +
    'export class Flying extends class {} {\n' + parts.join('\n') + '\n}';
}

const server = createServer((req, res) => {
  const send = (mime, body, status = 200) => {
    const contentType = mime.startsWith('text/') ? mime + '; charset=utf-8' : mime;
    res.writeHead(status, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
    res.end(body);
  };
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/renderer.js') return send('text/javascript', renderer());
    if (pathname === '/support.js') {
      return send('text/javascript', 'window.onlineTables = true;\n' + read('../design/preview/support.js'));
    }
    const page = pathname === '/' ? 'Main.dc.html' : pathname.slice(1);
    if (pages.has(page)) return send('text/html', read('../design/canvas/project/' + page));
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
