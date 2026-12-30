  // 一笔租金只选一种减免。先封顶，再显示本人的实际付款额。
  async soften(p,owner,n,name,plot) {
    const options=[], half=Math.floor(n/20)*10, discount=Math.floor(n/2);
    const add=(id,k,t,s,v,art)=>options.push({id,k,t,s,v,art,tile:-1,tone:'good'});
    if(p.hand.includes('calm')) add('calm',this.kit().calm.name,'免租','用掉一张',n-90,'print:calm');
    if(this.has2(p,'toll')) add('toll','熟人价','付 '+(n-discount),'还可用 '+p.bagN+' 次',discount-30,'purse');
    const q=this.P4.filter(x=>x!==p&&x!==owner).sort((a,b)=>b.money-a.money)[0];
    if(q && half && p.hand.includes('half'))
      add('half',this.kit().half.name,'付 '+(n-half),q.name+'代付 '+half+'，挡住则你全付',half-60,'print:half');
    if(!options.length) return n;
    const i=await this.choose(p,name+' · 应付 '+n,options,'照付 '+n,0);
    if(i<0) return n;
    const id=options[i].id;
    if(id==='toll') { this.notePlay(p,name+' · 熟人价减免 '+discount,0,plot); this.spend(p,id); return n-discount; }
    p.hand.splice(p.hand.indexOf(id),1);
    if(id==='calm') {
      this.notePlay(p,name+' · '+this.kit().calm.name+'免租 '+n,0,plot); this.cue('c_calm'); this.E.burst(this.E.P(p.x,p.y,.8),20,['#b4d0f7','#fff'],.5);
      await this.say(p.name+'用了'+this.kit().calm.name+'，免租',1000);
      return 0;
    }
    this.notePlay(p,name+' · 请'+q.name+'代付 '+half,0,plot); this.cue('c_half');
    if(await this.shielded(q)) return n;
    await this.pay(q,owner,half,q.name+'替'+p.name+'付 '+half,'share',plot,'替'+p.name+'代付租金');
    return n-half;
  }
  resetPlot(c) {
    if(this.stalls[c.own]===c.i) delete this.stalls[c.own];
    c.wall=false; c.sweet=0;
  }
  // 每层按标准造价七折，最多收回这一层实际花的钱（含免费、折扣和拍卖）。
  refund(c,level) {
    const standard=c.price*(level===1?1:c.type==='biz' ? 0.5 : this.STEP[level-2]);
    return Math.min(c.invested?.[level-1]??Infinity, Math.round(standard*.7));
  }
  assets(p) {
    const rows=[];
    for(const k of Object.keys(p.stk)) if(p.stk[k]>0)
      rows.push({key:'s'+k,label:this.board()[k]+'股份',count:p.stk[k],price:this.mkt[k].p,priority:0});
    if(p.ride!=='foot') rows.push({key:'v',label:this.rides()[p.ride].name,count:1,price:this.trade2(p),priority:1});
    for(const c of this.C) if(c.own===p.i) {
      const keep=this.full(c), name=this.nameOf(c);
      for(let level=c.lv;level>=1;level--) {
        const key=c.i+'-'+level;
        rows.push({key,label:name+(level===1?' · 退铺':' · 拆第'+level+'层'),count:1,price:this.refund(c,level),
          before:level<c.lv?c.i+'-'+(level+1):null,priority:level>1?2:keep?4:3,keep});
      }
    }
    return rows.sort((a,b)=>a.priority-b.priority || a.price-b.price);
  }
  // 每次仅展示各铺的最高层。网络传的是本次快照中的序号，价格和出售顺序由裁判复核。
  salePlan(rows,need,picks) {
    const count=rows.map(()=>0), byKey=new Map(rows.map((r,i)=>[r.key,i]));
    let total=0;
    const can=i=>Number.isInteger(i)&&i>=0&&i<rows.length&&count[i]<rows[i].count&&
      (!rows[i].before||count[byKey.get(rows[i].before)]>0);
    if(!Array.isArray(picks) || picks.length>rows.reduce((n,r)=>n+r.count,0)) return null;
    for(const i of picks) {
      if(total>=need||!can(i)) return null;
      total+=rows[i].price; count[i]++;
    }
    return {total,count,available:rows.map((r,i)=>i).filter(can)};
  }
  async saleDialog(p,rows,need) {
    const picks=[];
    const view=()=>{
      const {total,count,available}=this.salePlan(rows,need,picks);
      const summary=rows.flatMap((r,i)=>count[i]?[r.label+(count[i]>1?' ×'+count[i]:'')]:[]).join('、');
      return {need,total,summary:summary||'先选资产，够数后确认。整街退铺会失去整街奖励。',missing:Math.max(0,need-total),can:total>=need,undo:picks.length>0,
        undoOne:()=>{picks.pop();refresh();},auto:()=>this.answer(-1),
        confirm:()=>{if(total>=need)this.answer([...picks]);},
        rows:available.map(i=>({name:rows[i].label+(rows[i].count>1?' ×'+(rows[i].count-count[i]):''),
          price:rows[i].price,note:rows[i].keep?'整街':'',select:()=>{if(total<need){picks.push(i);refresh();}}}))};
    };
    const refresh=()=>this.setState({sale:view()});
    return this.ask({phase:'sale',book:null,look:null,sheet:null,peep:null,sale:view()});
  }
  async liquidate(p,due) {
    const need=due-p.money;
    if(need<=0) return;
    const rows=this.assets(p);
    const max=rows.reduce((n,r)=>n+r.price*r.count,0);
    let picks=-1;
    if(max>need && this.human(p)) {
      picks=await this.decide(p,'pick',{
        ok:(_,v)=>v===-1||this.salePlan(rows,need,v)?.total>=need,
        bot:()=>-1,ui:()=>this.saleDialog(p,rows,need)
      });
      if(p.i===this.me) this.sync({phase:'busy',sale:null});
    }
    if(picks===-1) {
      picks=[];
      let plan=this.salePlan(rows,need,picks);
      while(plan.total<need && plan.available.length) {
        picks.push(plan.available[0]); plan=this.salePlan(rows,need,picks);
      }
    }
    const lost=[],broken=new Map();
    for(const i of picks) {
      const r=rows[i];
      if(r.key[0]==='s') { this.deal2(p,r.key.slice(1),-1,true); continue; }
      const plot=r.key==='v'?null:this.C[Number(r.key.split('-')[0])];
      this.postCash(p,r.price,'抵债 · '+r.label,plot);
      if(r.key==='v') {p.ride='foot';p.tank=false;p.flat=0;continue;}
      const c=plot;
      if(c.lv===1) {
        lost.push(this.nameOf(c)); this.vacate(c);
        if(c.type==='land') broken.set(c.g,c);
      } else {
        c.lv--;
        if(c.invested)c.invested.length=c.lv;
      }
    }
    for(const c of broken.values()) await this.whole(c);
    if(picks.length) await this.say(p.name+'变卖资产收回 '+(p.money-due+need)+(lost.length?'，退铺 '+lost.length+' 间':''),1400);
    this.sync();
  }
  async rescue(p) {
    const first=!p.bust;
    p.bust=(p.bust||0)+1;
    if(p.money<0) this.postCash(p,-p.money,'破产 · 免除欠款');
    this.postCash(p,(first?this.AID:200)-p.money,first?'首次破产 · 街坊救济、两次免租':'再次破产 · 街坊救济'); p.rescuedAt=this.turnNo;
    if(first) {
      p.protection=2;
      if(p.hand.length>=p.cap) p.hand.pop();
      p.hand.push('walk');
    }
    p.mood='shock'; this.near(p);
    await this.event('vacant','街坊帮衬',p.name+'破产后重新开张','领 '+p.money+' 块'+(first?'、一张'+this.kit().walk.name+'，接下来走两次免租':''),2200);
    p.mood=''; this.sync();
  }
  // 转账与分账共用。救济发生在本笔偿付之后，不归债主。
  async collect(p,due,reason='偿付',plot) {
    if(p.money<due) await this.liquidate(p,due);
    const paid=Math.min(Math.max(0,p.money),due);
    const action=paid===due?reason:reason+'（应付 '+due+'）';
    if(paid) this.gain(p,-paid,action,plot);
    else this.notePlay(p,action+' · 无力偿付',0,plot);
    if(paid<due) await this.rescue(p);
    return paid;
  }
  async settle() {
    for(const p of this.P4) if(p.money<0) {
      await this.liquidate(p,0);
      if(p.money<0) await this.rescue(p);
    }
    this.sync();
  }
  rankKeys(p) {
    const groups=Object.keys(this.G).filter(g=>this.street(g).every(c=>c.own===p.i)).length;
    return [this.worth(p),groups,p.got-p.paid,-(p.bust||0)];
  }
  compareRank(a,b) {
    const x=this.rankKeys(a),y=this.rankKeys(b);
    for(let i=0;i<x.length;i++) if(x[i]!==y[i]) return y[i]-x[i];
    return 0;
  }
  ranking() { return [...this.P4].sort((a,b)=>this.compareRank(a,b)); }
  sameRank(a,b) {return !this.compareRank(a,b);}
  tieNote(rank) {
    const notes=[];
    for(let i=1;i<rank.length;i++) {
      const x=this.rankKeys(rank[i-1]),y=this.rankKeys(rank[i]);
      if(x[0]!==y[0]) continue;
      const k=x.findIndex((v,j)=>v!==y[j]);
      const label=k<0?'并列':k===1?'整街多者优先':k===2?'净租金高者优先':'破产少者优先';
      if(!notes.includes(label))notes.push(label);
    }
    return notes.length?'同身家，'+notes.join('、'):'';
  }
