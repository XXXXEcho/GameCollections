// 把一份内容发给浏览器：没变就只回一句“没变”，变了才重发；文字类的压缩后再传。
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const zipped = new Map(); // 网址 → 最近一次压好的，内容变了再重新压

export function send(req, res, { mime, body, status = 200, cache = 'no-cache' }) {
  const text = /^text\/|json$/.test(mime), data = Buffer.from(body);
  const headers = { 'Content-Type': mime.startsWith('text/') ? mime + '; charset=utf-8' : mime, 'Cache-Control': cache };
  if (text) headers.Vary = 'Accept-Encoding';
  if (status !== 200) {
    res.writeHead(status, headers);
    return res.end(data);
  }
  // no-cache 是“存着，但每次先问一声”，所以改了代码或重录了语音，刷新一次就是新的
  const tag = createHash('sha1').update(data).digest('base64url');
  headers.ETag = 'W/"' + tag + '"';
  if ((req.headers['if-none-match'] || '').includes(tag)) {
    res.writeHead(304, headers);
    return res.end();
  }
  let out = data;
  if (text && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
    const path = req.url.split('?')[0];
    let kept = zipped.get(path);
    if (kept?.tag !== tag) zipped.set(path, kept = { tag, data: gzipSync(data) });
    out = kept.data;
    headers['Content-Encoding'] = 'gzip';
  }
  headers['Content-Length'] = out.length;
  res.writeHead(200, headers);
  res.end(out);
}
