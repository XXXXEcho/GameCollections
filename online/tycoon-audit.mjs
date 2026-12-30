// 服务器本地流水。只写入固定目录，不注册下载、列表或查询路由。
import {appendFile, mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

export const auditDir = fileURLToPath(new URL('../logs/tycoon/', import.meta.url));

export function tycoonAudit(dir = auditDir) {
  let queue = Promise.resolve(), ready = false;
  // 只缓存最近单机局的序号。新批次可能先于较早批次到达，不能只比最大序号。
  const recent = new Map();
  function append(info, rows) {
    const at = new Date().toISOString();
    queue = queue.then(async () => {
      const seen = info.mode === 'online' ? null : recent.get(info.game) || new Set();
      const pending = new Set();
      const fresh = rows.filter(({seq}) => {
        if (seen?.has(seq) || pending.has(seq)) return false;
        pending.add(seq);
        return true;
      });
      if (!fresh.length) return true;
      const body = fresh.map(row => JSON.stringify({...row, ...info, at}) + '\n').join('');
      if (!ready) {
        await mkdir(dir,{recursive:true, mode:0o700});
        ready = true;
      }
      await appendFile(join(dir,at.slice(0,10)+'.jsonl'),body,{mode:0o600});
      if (seen) {
        for (const seq of pending) seen.add(seq);
        while (seen.size > 1024) seen.delete(seen.values().next().value);
        recent.delete(info.game);
        recent.set(info.game,seen);
        if (recent.size > 256) recent.delete(recent.keys().next().value);
      }
      return true;
    }).catch(err => { ready=false; console.error('大富翁流水写入失败',err.message); return false; });
    return queue;
  }
  function online({game,room,map}) {
    let seq = 0;
    return row => append({mode:'online',game:String(game),room,map},[{...row,seq:++seq}]);
  }

  // 单机报告和联机裁判分开标记。只接收小批次的固定字段，不采集登录信息。
  const integer = (v,min,max) => Number.isSafeInteger(v) && v>=min && v<=max;
  function parseRow({seq,name,cast,seat,round,delta,cash,action,lot,other}) {
    if (!integer(seq,1,100000) || !integer(seat,0,3) || !integer(round,1,36) ||
        !integer(delta,-1e9,1e9) || !integer(cash,-1e9,1e9) ||
        typeof name!=='string' || !name || name.length>24 ||
        typeof cast!=='string' || !/^[a-z]{1,12}$/.test(cast) ||
        typeof action!=='string' || !action || action.length>180 ||
        [lot,other].some(i=>i!==undefined && !integer(i,0,255))) throw Error('无效流水');
    return {seq,name,cast,seat,round,delta,cash,action,lot,other};
  }
  const clients = new Map();
  async function report(req,res) {
    const end = status => {res.writeHead(status,{'Cache-Control':'no-store'});res.end();};
    if(req.method!=='POST') return end(405);
    if(req.headers['content-type']?.split(';')[0]!=='application/json' ||
       (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')) return end(403);
    const now=Date.now(), ip=req.socket.remoteAddress;
    for(const [key,b] of clients) if(b.until<=now) clients.delete(key);
    if(!clients.has(ip)) clients.set(ip,{until:now+60000,count:0});
    if(++clients.get(ip).count>360) return end(429);
    try {
      let size=0;
      const chunks=[];
      for await (const part of req) {
        size+=part.length;
        if(size>16384) return end(413);
        chunks.push(part);
      }
      const {game,map,practice,rows}=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if(typeof game!=='string'||!/^[0-9a-f]{32}$/.test(game)||!['fuzhou','tibet'].includes(map)||
         typeof practice!=='boolean'||!Array.isArray(rows)||!rows.length||rows.length>16) return end(400);
      const ok=await append({mode:practice?'practice':'solo',game,map},rows.map(parseRow));
      end(ok ? 204 : 503);
    } catch { if(!res.destroyed) end(400); }
  }
  return {online, report, flush:()=>queue};
}
