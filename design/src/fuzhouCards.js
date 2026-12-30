  // 名称、类别、规则和牌谱放在一起。共用牌仍沿用原 id，避免影响西藏的牌面、声音和锦囊。
  localKit(K) {
    const extra = {
      stage: ['闽剧开台', '前方搭戏台，下一个路过的对手停下，照常结算。', 3, '内河游船可绕行，坊巷扫街可撤台。', 60],
      sweep: ['坊巷扫街', '清走前方十二格的摊、戏台、橘皮和钉子。', 1, '连岔路一起扫，所有人都能走。百货行常备。', 50],
      sail: ['内河游船', '本回合绕开沿途所有路障，落点照常结算。', 0, '避开鱼丸摊、戏台、橘皮和钉子，不拆掉它们。', 60],
      ferry: ['闽江回渡', '本回合倒着走，下一回合恢复原方向。', 0, '逆行可避开前方的陷阱，经过起点不领钱。', 60],
      peel: ['福橘皮', '前方丢块橘皮，下个对手滑倒停步，掉 80 块。', 3, '扫街可清走，游船可绕过，步行也会踩中。', 40],
      wall: ['马鞍墙护厝', '为一间铺加固，抵挡一次台风拆层。', 1, '能抵挡街闻和对手的台风，不能防退铺。', 50],
      jasmineTea: ['茉莉花茶', '解掉串炮、堵车、爆胎或坏路人中的一种。', 1, '优先解串炮，其次堵车、爆胎、坏路人。', 50]
    };
    const explain = {
      walk: '掷骰前选落点，路上的鱼丸摊仍会拦下你。', umbrella: '挡串炮、拖车、换位等指定攻击，挡不住路上的摊。',
      calm: '遇到高租金再用，不会同时扣掉熟人价。', half: '现金最多的第三人替你分担。对方有伞时你仍要全付。',
      work: '可免费加盖到三层。当心台风，记得护厝。', lamp: '花灯经过的街租金翻倍，翻修期间停收。',
      swap: '换位后继续掷骰，油纸伞能挡住这次换位。', stall: '坊巷扫街能撤摊，内河游船可绕行，太平燕能免租。',
      fire: '油纸伞挡挂炮，茉莉花茶解炮，路过对手还能传炮。', fix: '翻修期间整街停租，连花灯和飘香的加成都停。',
      pool: '全桌一起凑份子，油纸伞挡不了。', mom: '仅对多骰对手生效，油纸伞能挡，花茶能解。',
      sweet: '加成持续至下个回合，太平燕能免租。', storm: '油纸伞挡指定攻击，马鞍墙能护住一间铺。',
      nail: '步行不怕，扫街能清、游船能绕、保险能赔。', tow: '油纸伞能挡，保险能赔，茉莉花茶能恢复。',
      insure: '抵挡受伤或车损，不能免除串炮的赔款。'
    };
    const names = { walk: '坊巷抄近路', swap: '坊巷借过', half: '依伯买单', pool: '街坊凑份子', mom: '榕城堵车', storm: '台风过境', nail: '巷口撒钉', tow: '榕城拖车', insure: '平安保单' };
    for (const id of Object.keys(K)) Object.assign(K[id], { name: names[id] || K[id].name, counter: explain[id] });
    K.stall.desc = '自己铺前摆摊，下一位对手停下付租，到你下轮撤摊。';
    K.mom.desc = '让多骰对手下次只走最小的一颗。';
    for (const [id, [name, desc, kind, counter, price]] of Object.entries(extra))
      K[id] = { name, desc, kind, counter, price, now: true, local: true };
    return K;
  }
  dealOpening() {
    const pool = this.shuffle(['umbrella', 'fire', 'work', 'swap', 'calm', 'pool']);
    this.P4.forEach((p,i) => { p.hand = ['walk', pool[i]]; });
  }
  // 预览、真人移动和电脑评估共享路障判断。倒走经过岔路时优先沿来路返回。
  stepTo(p, i, way) {
    if (p.reverse) return this.backRoad[i][i === 46 && p.viaBridge ? 1 : 0];
    return this.C[i].next[way && this.C[i].next.length > 1 ? 1 : 0];
  }
  obstacle(i) {
    const owner = Object.keys(this.stalls).find(k => this.stalls[k] === i);
    if (owner !== undefined) return { id:'stall', by:+owner };
    if (this.nails[i] !== undefined) return { id:'nail', by:this.nails[i] };
    return this.blocks[i];
  }
  clearAt(i) {
    const h = this.obstacle(i);
    if (!h) return;
    if (h.id === 'stall') delete this.stalls[h.by];
    else if (h.id === 'nail') delete this.nails[i];
    else delete this.blocks[i];
  }
  trapsAhead(p) {
    return this.C.filter(c => this.far[p.pos][c.i] > 0 && this.far[p.pos][c.i] <= 12 && this.obstacle(c.i));
  }
  trapsFor(p) {
    return this.trapsAhead(p).filter(c => {
      const h = this.obstacle(c.i);
      return h.by !== p.i && (h.id !== 'nail' || this.mode(p) !== 'foot');
    });
  }
  sitesFor(p, id) {
    if (id === 'wall') return this.C.filter(c => c.type === 'land' && c.own === p.i && !c.wall)
      .sort((a,b) => this.value(b)-this.value(a));
    if (id === 'stall') return this.C.filter(c => c.type === 'land' && c.own === p.i && !this.obstacle(c.i) && !this.closed(c.g));
    return this.C.filter(c => this.far[p.pos][c.i] >= 2 && this.far[p.pos][c.i] <= 8 && !this.obstacle(c.i))
      .sort((a,b) => this.far[p.pos][a.i]-this.far[p.pos][b.i]);
  }
  affliction(p) {
    const n = this.npc.find(x => x.host === p.i && !this.pals()[x.kind].good);
    if (this.fire && this.fire.who === p.i) return '串炮';
    if (p.small) return '堵车';
    if (p.flat > 0) return '车损';
    return n && this.pals()[n.kind].name;
  }
  extraReady(p,id) {
    if (id === 'stage' || id === 'peel' || id === 'wall' || id === 'nail') return this.sitesFor(p,id).length > 0;
    if (id === 'stall') return this.stalls[p.i] === undefined && this.sitesFor(p,id).length > 0;
    if (id === 'jasmineTea') return !!this.affliction(p);
    if (id === 'sweep') return this.trapsAhead(p).length > 0;
    return true;
  }
  async locationPick(p,title,opts) {
    // 限制每一页的号码牌数量，真人可以翻页选所有目标，电脑看全部。
    if (!this.human(p) || opts.length <= 3) return this.choose(p,title,opts,'收回');
    return this.decide(p,'pick',{
      ok: this.within(opts.length,true), bot: () => -1,
      ui: async () => {
        let at = 0;
        for (;;) {
          const v = await this.show(title,opts.slice(at,at+3),'收回',0, at+3 < opts.length ? '下一页' : '回首页');
          if (v !== -2) return v == null || v < 0 ? -1 : at+v;
          at = at+3 < opts.length ? at+3 : 0;
        }
      }
    });
  }
  async castLocal(p,id) {
    const E=this.E, K=this.kit()[id];
    if (id === 'sweep') {
      const list=this.trapsAhead(p);
      if (!list.length) return false;
      const names=[...new Set(list.map(c=>this.kit()[this.obstacle(c.i).id].name))];
      this.frame4(list,p);
      if (this.human(p)) {
        const choice=await this.decide(p,'pick',{ok:this.within(1,true),bot:()=>0,ui:()=>this.show('扫清前方十二格，共 '+list.length+' 处',[{k:'全部清走',s:names.join('、'),t:'',tile:-1,art:'print:sweep'}],'收回')});
        if (choice!==0) return false;
      }
      for(const c of list) {this.notePlay(p,c.name+' · 扫走'+this.kit()[this.obstacle(c.i).id].name,0,c); this.clearAt(c.i); E.burst(E.P(c.x,c.y,.3),14,['#fff5c9','#f9b139'],.6);}
      await this.say('坊巷扫街，清走 '+list.length+' 处路障',1200);
    } else if (id === 'ferry' || id === 'sail') {
      this.notePlay(p,'使用'+K.name); if(id==='ferry') p.reverse=true; else p.sail=true;
      await this.say(p.name+(p.reverse?'乘渡船回头走':'坐游船绕过路障'),1050);
    } else if (id === 'jasmineTea') {
      const bad=this.affliction(p); if(!bad) return false;
      if(this.fire && this.fire.who===p.i) this.fire=null;
      else if(p.small) p.small=false;
      else if(p.flat>0) p.flat=0;
      else this.leave(this.npc.find(n=>n.host===p.i),p);
      this.notePlay(p,K.name+' · 解除'+bad); await this.say('一杯茉莉花茶，解了'+bad,1200);
    } else {
      const opts=this.sitesFor(p,id).map(c=>{
        const mine=c.own===p.i, dist=this.far[p.pos][c.i];
        const t=id==='wall'?'挡一次台风':id==='stall'?'租 '+this.fare(c,c.lv):'前方 '+dist+' 格';
        const threat=this.P4.some(q=>q!==p && this.far[q.pos][c.i]>0 && this.far[q.pos][c.i]<=8);
        return {k:c.name,t,s:mine?'自己的铺':c.own>=0?this.P4[c.own].name+'的铺':'',tile:c.i,pin:K.name[0],
          v:id==='wall'?this.value(c): (mine?this.fare(c,c.lv):c.own>=0?-100:10)*(threat?2:0.4)};
      });
      const i=await this.locationPick(p,K.name+'放在哪？',opts);
      if(i<0) return false;
      const c=this.C[opts[i].tile]; this.notePlay(p,'布置'+K.name+' · '+c.name,0,c);
      if(id==='wall') c.wall=true;
      else if(id==='stall') this.stalls[p.i]=c.i;
      else if(id==='nail') this.nails[c.i]=p.i;
      else this.blocks[c.i]={id,by:p.i};
      E.burst(E.P(c.x,c.y,.3),14,['#ffe58a','#c44335'],.7);
      await this.say(c.name+' · '+K.name,900);
    }
    return true;
  }
  async roadStop(p,c) {
    const h=this.blocks[c.i];
    if (!h || h.by===p.i || p.sail) return false;
    this.clearAt(c.i); p.going=0;
    if(h.id==='peel') this.gain(p,-80,c.name+' · 踩到福橘皮',c); else this.notePlay(p,c.name+' · 停下看闽剧',0,c);
    await this.say(p.name+(h.id==='stage'?'停下看闽剧':'踩到福橘皮，掉了 80 块'),1100);
    await this.prank(this.P4[h.by]);
    return true;
  }
  cardBot(p,l) {
    if(l.includes('jasmineTea')) return 'jasmineTea';
    if(this.trapsFor(p).length) {
      if(l.includes('sweep')) return 'sweep';
      if(l.includes('sail')) return 'sail';
    }
    const useful=l.filter(id=>!['sweep','sail'].includes(id));
    return useful.length && this.rnd()<.6 ? useful[Math.floor(this.rnd()*useful.length)] : '';
  }
