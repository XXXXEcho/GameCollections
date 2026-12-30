  // 沿用原来的 200 × 200 矢量牌面格式，棋盘上的路障也使用同一套图形。
  cardArt() {
    const A=this.art();
    if(this.M.id!=='fuzhou') return A;
    const ink='#40241f',red='#cf4031',gold='#ffbf36',milk='#fff5d4',jade='#23877b',blue='#315681';
    const p=(d,f,s=ink,w=4)=>[d,f,s,w,1,'',1], line=(d,s=ink,w=4)=>p(d,'none',s,w);
    const dot=(x,y,r,f,s=ink,w=3)=>p('M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+(2*r)+' 0a'+r+' '+r+' 0 1 0 -'+(2*r)+' 0',f,s,w);
    const base=p('M20 160q78-14 160 0q-72 21-160 0','#edd4ab','none');
    const leaves=[p('M110 59Q122 21 169 31Q155 75 110 59',jade),line('M110 59l39-20',milk,3)];
    const waves=[line('M22 151q18 10 36 0t36 0t36 0t36 0',jade,6),line('M60 167q16 7 32 0t32 0',jade,4)];
    A.stage=[base,p('M40 73H160V141H40Z',red),p('M53 80H147V139H53Z','#792743'),
      p('M57 82H142Q110 91 142 134L118 138Q99 110 114 93H85Q104 115 81 138L57 134Q86 96 57 82',gold),
      p('M22 54Q58 70 77 38H123Q143 70 178 54L162 77H38Z',jade),
      p('M64 55H136V82H64Z',gold),line('M76 65H124',red,6),p('M27 137H173V152H27Z',red),line('M43 145H157',gold,4),
      ...[34,166].map(x=>dot(x,91,10,red)),line('M34 101v11M166 101v11',gold,5)];
    A.sweep=[base,p('M77 104L149 28Q158 24 161 36L91 120Z','#b96d34'),
      p('M75 89Q49 112 19 123Q33 159 88 164Q107 145 111 116Z',gold),
      line('M40 141L72 111M60 153L85 122M78 157L98 130','#ac592b',4),
      p('M66 96L78 81L118 113L109 128Z',red),line('M125 122q36-6 44-24M117 142q36 1 57-18',jade,5),
      p('M35 89Q32 57 61 64Q60 87 35 89',jade),dot(149,77,6,gold)];
    A.ferry=[base,...waves,p('M31 109Q74 124 169 104Q157 144 130 143H60Z','#c57742'),
      p('M68 113Q74 73 114 75Q139 77 142 111Z',gold),p('M68 113Q72 77 92 89L102 113Z',ink),
      line('M113 80L124 109M100 81L111 108','#ae613c',4),
      p('M26 66L60 29V49Q121 16 166 69Q114 41 63 70L67 90Z',red),line('M44 99L24 144',ink,6)];
    A.peel=[base,dot(110,97,46,'#ed7426'),...leaves,
      p('M96 90Q107 72 127 86Q151 106 140 129Q116 151 94 133Q78 118 96 90',gold),
      p('M105 87Q76 102 36 83Q17 105 37 122Q65 144 104 104Q78 148 51 146Q94 179 128 125Q161 150 178 117Q145 124 133 99Z','#ff9822'),
      line('M42 96Q55 110 79 102M78 151Q103 146 115 121M147 126L162 129',milk,6),
      line('M50 52l-14-9M39 64l-16 1M63 47l-6-14',red,5)];
    A.sail=[base,...waves,p('M22 112L177 108L148 142H51Z',jade),p('M45 67H152V114H45Z',milk),
      ...[57,91,125].map(x=>p('M'+x+' 78h17v24h-17Z',blue)),
      p('M26 53Q68 68 80 39H119Q131 65 171 53L153 72H45Z',red),line('M40 121H159',gold,6),
      ...[35,161].map(x=>dot(x,87,9,gold)),dot(106,127,12,milk),dot(106,127,6,red)];
    A.wall=[base,p('M28 142V65Q55 83 66 50Q80 64 99 33Q119 64 134 50Q149 82 172 65V142Z',milk),
      line('M25 62Q55 80 66 48Q80 62 99 31Q119 62 134 48Q149 80 175 62',blue,10),
      line('M30 127H169M51 87V119M148 87V119','#ae6241',6),
      p('M64 91Q89 88 100 73Q115 87 136 91Q136 142 100 159Q64 142 64 91',jade),
      line('M84 114l12 12 21-27',milk,8)];
    A.jasmineTea=[base,p('M23 116Q100 152 177 116Q157 158 99 158Q43 158 23 116',jade),
      p('M40 86H159Q150 142 100 143Q49 141 40 86',milk),p('M40 87Q94 37 159 87Q108 108 40 87',jade),
      dot(101,61,10,gold),line('M65 61q-13-10 0-24M80 54q-10-7-2-19','#c98c45',4),...leaves,
      ...[0,1,2,3,4].map(i=>dot(104+Math.cos(i*1.257)*13,115+Math.sin(i*1.257)*13,10,milk,jade,2)),dot(104,115,6,gold)];
    // 与旧牌相同的四色放射纹。棋盘贴图不画底纸。
    for(const [id,baseColor,shade] of [
      ['stage','#a63822','#8a2a1c'],['peel','#ae3926','#8a2a1c'],['sweep','#33508a','#243a68'],
      ['sail','#216f77','#15545c'],['ferry','#216f77','#15545c'],['wall','#33508a','#243a68'],['jasmineTea','#33508a','#243a68']
    ]) A[id]=[p('M0 0h200v200H0Z',baseColor,'none'),p(A.umbrella[1][0],shade,'none'),...A[id]];
    return A;
  }
  marker(E,id,x,y,z,size) {
    const art=(this.ART ||= this.cardArt())[id], ctx=E.g, pos=E.P(x,y,z);
    if(!art)return;
    const paths=this.signPaths ||= {};
    paths[id] ||= art.map(q=>new Path2D(q[0]));
    ctx.save(); ctx.translate(pos[0],pos[1]); ctx.scale(size/200,size/200); ctx.translate(-100,-100);
    ctx.lineJoin='round';ctx.lineCap='round';
    art.forEach(([d,f,s,w],i)=>{
      if(i<2)return; const path=paths[id][i];
      if(f!=='none'){ctx.fillStyle=f;ctx.fill(path);}
      if(s!=='none'){ctx.strokeStyle=s;ctx.lineWidth=w;ctx.stroke(path);}
    });
    ctx.restore();
  }
