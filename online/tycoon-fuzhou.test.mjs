import {test} from 'node:test';
import assert from 'node:assert/strict';
import {headless,rules} from './tycoon.mjs';

function game(n=4, seed=54321) {
  const g=headless(rules().Component);
  g.party=['amin','chen','lin','wei'].slice(0,n);
  g.luck=g.sprout(seed);
  g.chart('fuzhou');
  g.span(1);
  g.open(1);
  g.items={};
  return g;
}

test('牌谱、价格、抽牌与开局牌按地图和人数区分，随机数可重演',()=>{
  const g=game(),K=g.kit();
  assert.equal(g.deck().length,24);
  assert.equal(new Set(Object.values(K).map(k=>k.name)).size,24);
  for(const id of g.deck()) {
    assert.ok(K[id].desc && K[id].counter && g.cardArt()[id] && (g.prices()[id]||K[id].price),id);
  }
  assert.equal(game(2).deck().includes('half'),false);
  assert.deepEqual(g.P4.map(p=>p.hand),game().P4.map(p=>p.hand));
  const seen=new Set();
  for(let i=0;i<30;i++) {
    g.open(1);
    assert.equal(new Set(g.P4.map(p=>p.hand[1])).size,4);
    for(const p of g.P4) {
      assert.equal(p.hand[0],'walk');
      assert.ok(g.goods(p,'shop').some(q=>q.card==='sweep'));
      assert.ok(!p.hand.includes('stall'));
    }
    seen.add(g.P4[1].hand[1]);
  }
  assert.equal(seen.size,6);
  g.chart('tibet');g.open(1);
  assert.equal(g.deck().length,17);
  assert.ok(!g.goods(g.P4[0],'shop').some(q=>q.card==='sweep'));
});

test('摆摊拦截并全价付租，游船通行、扫街拆摊，预览与实走一致',async()=>{
  for(const counter of ['','sweep','sail']) {
    const g=game(), [owner,p]=g.P4,c=g.C[1];
    Object.assign(c,{own:0,lv:2});
    assert.ok(await g.cast(owner,'stall'));
    assert.equal(g.ready(owner,'stall'),false);
    assert.equal(g.trace(p,3).i,1);
    if(counter) assert.ok(await g.cast(p,counter));
    const at=g.trace(p,3).i;
    await g.move(p,3);
    assert.equal(p.pos,at);
    assert.equal(at,counter?3:1);
    assert.equal(g.stalls[0],counter==='sail'?1:undefined);
    if(!counter){
      p.hand=[];
      const before=p.money, due=g.rent(c,p);
      await g.visit(p,c);
      assert.equal(p.money,before-due);
      assert.equal(owner.got,due);
    }
  }
});

test('清扫两条岔路，不清距离十二格之外的障碍，转让、住院撤摊',async()=>{
  const g=game(),[p,q]=g.P4;
  p.pos=16;
  g.blocks[17]={by:1,id:'peel'};g.blocks[62]={by:2,id:'stage'};
  g.nails[18]=3;g.nails[31]=1;
  await g.cast(p,'sweep');
  assert.deepEqual(g.blocks,{});
  assert.deepEqual(g.nails,{31:1});
  g.C[1].own=1;g.stalls[1]=1;
  g.vacate(g.C[1]);assert.equal(g.stalls[1],undefined);
  g.stalls[1]=2;await g.haul(q,'clinic');assert.equal(g.stalls[1],undefined);
});

test('戏台、橘皮拦一次，自己经过不触发，花茶一次解一个状态',async()=>{
  for(const id of ['stage','peel']) {
    const g=game(),[p,q]=g.P4;
    g.locationPick=async()=>0;
    await g.cast(p,id);
    assert.equal(g.trace(p,5).i,5);
    assert.equal(g.trace(q,5).i,2);
    await g.move(q,5);
    assert.equal(q.pos,2);
    assert.equal(q.money,id==='peel'?1420:1500);
    assert.deepEqual(g.blocks,{});
    g.fire={who:q.i,n:3}; q.flat=2;
    await g.cast(q,'jasmineTea');
    assert.equal(g.fire,null);assert.equal(q.flat,2);
    await g.cast(q,'jasmineTea');assert.equal(q.flat,0);
    assert.equal(g.ready(q,'jasmineTea'),false);
  }
});

test('护厝优先于伞，挡一次台风；回渡沿原桥返回，过起点不重复领钱',async()=>{
  const g=game(), [p,q]=g.P4, c=g.C[1];
  Object.assign(c,{own:0,lv:2});
  await g.cast(p,'wall');
  await g.cast(q,'storm');assert.equal(c.wall,false);assert.equal(c.lv,2);
  assert.equal(p.guard,true);
  await g.rainOn(c); assert.equal(c.lv,1);
  p.pos=46;p.viaBridge=true;
  await g.cast(p,'ferry');assert.equal(g.trace(p,1).i,70);
  await g.move(p,1);assert.equal(p.pos,70);
  p.pos=1;await g.move(p,2);
  assert.equal(p.pos,61); assert.equal(p.money,1500);
});

test('免租、熟人价、代付互斥，主动照付也保留锦囊次数',async()=>{
  for(const choice of ['calm','toll','half','none']) {
    const g=game(),[p,q,r]=g.P4;
    p.hand=['calm','half']; p.bag='toll';p.bagN=2;
    r.money=2500;r.hand=[];
    g.choose=async(_,title,opts)=>opts.findIndex(o=>o.id===choice);
    const due=await g.soften(p,q,800,'东街口');
    assert.equal(due,{calm:0,toll:400,half:400,none:800}[choice]);
    assert.equal(p.bagN,choice==='toll'?1:2);
    assert.equal(p.hand.length,['calm','half'].includes(choice)?1:2);
    assert.equal(q.money,choice==='half'?1900:1500);
  }
});

test('退铺不超实付，负债只转实际到账金额，首次破产保两次行动',async()=>{
  const g=game(),[p,q]=g.P4,c=g.C[1];
  Object.assign(c,{own:0,lv:2,invested:[180,0]});
  assert.equal(g.refund(c,2),0);assert.equal(g.refund(c,1),180);
  p.money=100;p.hand=[];
  await g.pay(p,q,800);
  assert.equal(q.money,1780);assert.equal(p.paid,280);assert.equal(q.got,280);
  assert.equal(p.protection,2);assert.equal(p.money,500);assert.deepEqual(p.hand,['walk']);
  assert.equal(c.own,-1);
  g.move=async()=>{};g.land=async()=>{};g.think=async()=>0;g.dabble=()=>{};
  await g.turn(p);await g.turn(p);
  assert.equal(p.protection,0);
  p.money=-1;await g.settle();assert.equal(p.money,200);assert.equal(p.bust,2);
});

test('变卖方案按层校验，不能跳层、重复卖或收够后再售',async()=>{
  const g=game(),p=g.P4[0];
  Object.assign(g.C[1],{own:0,lv:2});
  const rows=g.assets(p);
  assert.equal(g.salePlan(rows,100,[1]),null);
  assert.equal(g.salePlan(rows,300,[0,0]),null);
  assert.equal(g.salePlan(rows,100,[0,1]),null);
  assert.equal(g.salePlan(rows,300,[0,1]).total,378);
  p.money=-100;
  g.me=0;
  g.ask=async o=>{assert.equal(o.phase,'sale');assert.equal(o.sale.rows.length,1);return [0];};
  await g.settle();
  assert.equal(p.money,26);assert.equal(g.C[1].lv,1);
});

test('同身家依次比较整街、净租金、破产次数，完全相同并列',()=>{
  const g=game(),[a,b,c,d]=g.P4;
  assert.ok(g.sameRank(a,d));
  b.bust=1;c.got=200;
  assert.deepEqual(g.ranking(),[c,a,d,b]);
  const street=g.street('A');
  for(const plot of street) Object.assign(plot,{own:3,lv:1});
  d.money-=g.worth(d)-1500;
  assert.equal(g.ranking()[0],d);
  assert.match(g.tieNote(g.ranking()),/整街/);
});
