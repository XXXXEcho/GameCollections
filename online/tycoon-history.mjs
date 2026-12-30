// 在服务器项目目录运行 npm run tycoon:history -- --list 或 --game 局号 --round 2 --player 老陈。
import {readdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {auditDir} from './tycoon-audit.mjs';

const string={type:'string'};
const {values:q}=parseArgs({options:{
  list:{type:'boolean'},game:string,round:string,player:string,room:string,text:string
}});
const files=await readdir(auditDir).catch(err=>{
  if(err.code==='ENOENT')return [];
  throw err;
});
const groups=new Map();
for(const file of files.filter(f=>/^\d{4}-\d\d-\d\d\.jsonl$/.test(f)).sort().reverse()){
  for(const line of (await readFile(join(auditDir,file),'utf8')).split('\n').reverse()){
    if(!line)continue;
    let r;
    try { r=JSON.parse(line); } catch { continue; }
    if(q.room && q.room!==r.room || q.game && q.game!==r.game)continue;
    if(!groups.has(r.game)){
      if(groups.size>=(q.list?20:1))continue;
      groups.set(r.game,new Map());
    }
    // 跨服务重启的重试也只算一笔，保留最早落盘的内容。
    groups.get(r.game).set(r.seq,r);
  }
  if(groups.size >= (q.list?20:1) && [...groups.values()].every(rows=>rows.has(1)))break;
}
if(!groups.size) console.log('没有匹配的对局');
const clean=s=>String(s).replace(/[\x00-\x1f\x7f-\x9f]/g,' ');
for(const [game,bySeq] of groups){
  const rows=[...bySeq.values()];
  const latest=rows[0];
  const mode=latest.mode==='online'?'联机 '+latest.room:latest.mode==='practice'?'练习':'单机';
  console.log(latest.at,game,mode,latest.map==='fuzhou'?'福州':'西藏',rows.length+' 条');
  rows.sort((a,b)=>a.seq-b.seq);
  const missing=rows.at(-1).seq-rows.length;
  if(missing>0) console.warn('缺少 '+missing+' 条流水，余额变化可能不完整');
  if(q.list)continue;
  for(const r of rows){
    if(q.round && r.round!==Number(q.round))continue;
    if(q.player && ![r.name,r.cast,String(r.seat+1)].includes(q.player))continue;
    if(q.text && !r.action.includes(q.text))continue;
    console.log('第'+r.round+'轮', (r.seat+1)+'号',clean(r.name),clean(r.action),
      r.delta>0?'+'+r.delta:r.delta||'—','余额',r.cash);
  }
}
