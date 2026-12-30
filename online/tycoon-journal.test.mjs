import {test} from 'node:test';
import assert from 'node:assert/strict';
import {headless, rules} from './tycoon.mjs';
import {tycoonAudit} from './tycoon-audit.mjs';
import {mkdtemp,readFile,readdir,rm,writeFile,unlink} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';

function match(map='fuzhou', days=1, n=4, seed=765) {
  const seats=['amin','chen','lun','chang'].slice(0,n).map(cast=>({cast,name:cast,human:false}));
  const entries = [];
  const g = headless(rules().Component,{map,days,seed,seats,me:-1,sum(){}}, () => {
    entries.length = 0;
    return row => entries.push(row);
  });
  g.entries = entries;
  g.journalRows = ({seat, round, lot, money}) => entries.filter(e =>
    (seat == null || e.seat === seat) && (!round || e.round === round) &&
    (lot == null || e.lot === lot || e.other === lot) && (!money || e.delta !== 0));
  return g;
}

test('后台流水只写，网页不能读，单机上报不能冒充裁判',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'tycoon-log-'));
  const sink=tycoonAudit(dir), server=createServer(sink.report);
  t.after(async()=>{server.close();await rm(dir,{recursive:true,force:true});});
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url='http://127.0.0.1:'+server.address().port+'/tycoon-events';
  const row={name:'老陈',cast:'chen',seq:1,round:1,seat:1,cash:1240,delta:-260,action:'买下江心里'};
  const data={game:'a'.repeat(32),mode:'online',room:'0000',map:'fuzhou',practice:false,rows:[{...row,token:'ignored'}]};
  const send=body=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await fetch(url)).status,405);
  assert.equal((await send({...data,game:'../bad'})).status,400);
  const sent=await Promise.all([send(data),send(data),send({...data,rows:[row,row]})]);
  assert.deepEqual(sent.map(r=>r.status),[204,204,204]);
  await sink.online({game:42,room:'1234',map:'fuzhou'})(row);
  const records=[];
  for(const file of await readdir(dir)) records.push(...(await readFile(join(dir,file),'utf8')).trim().split('\n').map(JSON.parse));
  assert.equal(records.length,2);
  const solo=records.find(r=>r.mode==='solo');
  assert.equal(solo.room,undefined);
  assert.equal(solo.token,undefined);
  assert.equal(records.find(r=>r.mode==='online').room,'1234');
});

test('磁盘写入失败返回 503，恢复后可补交，乱序或部分重叠的批次不丢不重',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'tycoon-write-'));
  const dest=join(dir,'archive');
  await writeFile(dest,'暂时占用日志目录');
  const sink=tycoonAudit(dest),server=createServer(sink.report);
  t.after(async()=>{server.close();await rm(dir,{recursive:true,force:true});});
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url='http://127.0.0.1:'+server.address().port;
  const send=seqs=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    game:'b'.repeat(32),map:'tibet',practice:true,
    rows:seqs.map(seq=>({seq,name:'你',cast:'amin',round:1,seat:0,action:'掷骰',delta:0,cash:1500}))
  })});
  assert.equal((await send([1,2])).status,503);
  await unlink(dest);
  assert.equal((await send([2,3])).status,204);
  assert.equal((await send([1,2])).status,204);
  const rows=[];
  for(const file of await readdir(dest)) rows.push(...(await readFile(join(dest,file),'utf8')).trim().split('\n').map(JSON.parse));
  assert.deepEqual(rows.map(r=>r.seq).sort(),[1,2,3]);
});

test('单机上报只重试临时故障，新开局后旧批次仍用原局号',async()=>{
  const timers=[],sent=[],window={addEventListener(){}};
  const script=await readFile(new URL('./tycoon-report.js',import.meta.url),'utf8');
  runInNewContext(script,{window,crypto,setTimeout:f=>timers.push(f),clearTimeout(){},
    fetch:async(_,opts)=>{
      sent.push(JSON.parse(opts.body));
      if(sent.length===1)throw Error('断网');
      return {status:sent.length===2?503:204,ok:sent.length>2};
    }});
  const push=window.tycoonReporter({map:'fuzhou',practice:false});
  push({cash:1500});
  await timers.shift()();
  window.tycoonReporter({map:'tibet',practice:false});
  while(timers.length)await timers.shift()();
  assert.equal(sent.length,3);
  assert.deepEqual(sent[0],sent[1]);
  assert.deepEqual(sent[0],sent[2]);
});

test('从江心里地契追溯竞拍、免费加盖、租金和付款双方',async()=>{
  const g=match(),[a,b]=g.P4,lot=g.C.find(c=>c.name==='江心里');
  g.round=2;
  g.poll=async who=>who.map(p=>p===b?1:0);
  await g.auction2(lot,.3);
  assert.equal(lot.own,1);
  g.round=3;
  await g.build(b,lot,0,'漆匠赶工加盖');
  a.hand=[];
  await g.visit(a,lot);
  const rows=g.journalRows({lot:lot.i});
  assert.match(rows.find(e=>e.delta<0).action,/竞拍购入.*江心里/);
  const building=g.journalRows({seat:1,round:3,lot:lot.i});
  assert.match(building[0].action,/漆匠赶工加盖.*免费/);
  assert.equal(building[0].delta,0);
  const paid=g.journalRows({money:true,round:3,lot:lot.i});
  assert.equal(paid.length,2);
  assert.equal(paid[0].delta,-paid[1].delta);
  assert.equal(paid[1].cash,b.money);
  assert.equal(paid[0].cash,a.money);
  g.open(1);
  assert.equal(g.journalRows({lot:lot.i}).length,0);
});

test('清算后逐笔记录资产回收、实付和救济，欠款不算房东收入',async()=>{
  const g=match(),[payer,owner]=g.P4;
  payer.money=40;
  const plot=g.C[2];
  Object.assign(plot,{own:0,lv:1,invested:[100]});
  g.startJournal();
  await g.pay(payer,owner,500,'租金','rent',g.C[1]);
  const charges=g.journalRows({seat:0,money:true});
  assert.deepEqual(charges.map(r=>[r.delta,r.cash]),[[100,140],[-140,0],[500,500]]);
  assert.match(charges[0].action,/退铺/);
  assert.match(charges[1].action,/应付 500/);
  assert.match(charges[2].action,/救济/);
  assert.deepEqual(g.journalRows({seat:1,money:true}).map(e=>e.delta),[140]);
});

test('全局对账，两个地图的每轮、每座都有记录，快进重演也一致', async()=>{
  for(const map of ['fuzhou','tibet']) for(const n of [2,3,4]) {
    const run=async rush=>{
      const g=match(map,n-1,n,12345+n);
      g.E.rush=rush;
      g.close=async()=>{g.E.dead=true;};
      await g.run();
      return g;
    };
    const g=await run(false);
    for(const p of g.P4) {
      const entries=g.journalRows({seat:p.i});
      assert.equal(new Set(entries.map(r=>r.round)).size,g.ROUNDS);
      let cash=1500;
      for(const row of entries) {
        assert.ok(row.action);
        assert.doesNotMatch(row.action,/undefined|NaN/);
        cash+=row.delta;
        assert.equal(row.cash,cash,row.action);
      }
      assert.equal(cash,p.money);
    }
    assert.deepEqual((await run(true)).entries,g.entries);
  }
});
