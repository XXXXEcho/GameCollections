# 画阿敏：在本目录运行 python amin.py，再到 design 目录运行 build.py。需要 Pillow 和 Edge。
# 正面朝画面右下，背面朝画面右上；朝左的由游戏翻转。画布 1024，两脚中点 x=512，鞋底 y=960。
# 每个朝向拆成几个零件（伞、裙、左臂、身子、伞柄、右臂、头、鞋），写进 src/amin.js，由 src/sprite.js 按关节摆动作；腿在游戏里画。
from math import *
INK='#3A2430';G,GD,GL='#1F8A5B','#146B45','#35A873';CR,CRD='#FFF1D2','#E8CFA0';CO,COD='#E4574C','#B83A34';H,HD,HL='#3B2832','#241820','#6A4A58';SK,SKD='#FFDFC4','#F2BC9C'
out=[];defs=[];n=0
def a(s):out.append(s)
def shape(d,fill,shade=(),w=6,ink=INK):
    """填色 + 裁在形状里的暗面/亮面 + 描边"""
    global n;n+=1
    defs.append(f'<clipPath id="c{n}"><path d="{d}"/></clipPath>')
    a(f'<path d="{d}" fill="{fill}"/>')
    if shade:
        a(f'<g clip-path="url(#c{n})">');[a(s) for s in shade];a('</g>')
    if w:a(f'<path d="{d}" fill="none" stroke="{ink}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>')
P=lambda d,f,**k:f'<path d="{d}" fill="{f}"'+''.join(f' {q.replace("_","-")}="{v}"' for q,v in k.items())+'/>'
def line(d,c,w,cap='round'):return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="{cap}" stroke-linejoin="round"/>'
def ell(x,y,rx,ry,r=0):
    t=radians(r);ux,uy=rx*cos(t),rx*sin(t)
    return f'M{x-ux:.1f} {y-uy:.1f}A{rx} {ry} {r} 1 1 {x+ux:.1f} {y+uy:.1f}A{rx} {ry} {r} 1 1 {x-ux:.1f} {y-uy:.1f}Z'
def tube(d,c,w,shade=None):
    a(line(d,INK,w+12));a(line(d,c,w))
    if shade:a(shade)

def draw(view,mood=''):
    """返回一个朝向的零件，按从后到前的顺序"""
    global out,n;out=[];m=1 if view=='front' else -1;parts={}
    def cut(name):
        global out
        parts[name]=''.join(out);out=[]
    # ---- 伞：靠在肩后，伞顶朝左上 ----
    ax=(-.52*m,-.854);pr=(.854,-.52*m);C=(262,372) if m>0 else (800,372);R,r,hh=226,112,118;N=10
    def pt(k,t):  # k 0 顶 1 边
        s=sin(t);c=cos(t);lift=hh*(1-k**1.9)
        return C[0]+pr[0]*R*k*c+ax[0]*(r*k*s+lift),C[1]+pr[1]*R*k*c+ax[1]*(r*k*s+lift)
    tilt=.31
    f=lambda p:f'{p[0]:.1f} {p[1]:.1f}'
    def panel(i,k0,k1):
        t0,t1=tilt+i*tau/N,tilt+(i+1)*tau/N;ks=[k0+(k1-k0)*j/8 for j in range(9)]
        L=[pt(k,t0) for k in ks];M=[pt(k,t1) for k in ks][::-1]
        def edge(k,ta,tb,dip):
            m=pt(k*dip,(ta+tb)/2);return m
        o=edge(k1,t0,t1,.965 if k1>.99 else 1.0);q=edge(k0,t0,t1,1.0) if k0>0 else None
        def ctl(m,p,s):return 2*m[0]-(p[0]+s[0])/2,2*m[1]-(p[1]+s[1])/2
        d='M'+'L'.join(map(f,L))+'Q'+f(ctl(o,L[-1],M[0]))+' '+f(M[0])+'L'+'L'.join(map(f,M[1:]))
        if q:d+='Q'+f(ctl(q,M[-1],L[0]))+' '+f(L[0])
        return d+'Z'
    order=sorted(range(N),key=lambda i:sin(tilt+(i+.5)*tau/N),reverse=True)
    def tone(i,cols):
        t=tilt+(i+.5)*tau/N;b=-cos(t)*.8+m*sin(t)*.45  # 左上受光
        return cols[0] if b>.45 else cols[1] if b>-.35 else cols[2]
    def face_(i):
        q=[pt(0,0),pt(1,tilt+i*tau/N),pt(1,tilt+(i+1)*tau/N)];return (q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0])
    sign=max(range(N),key=lambda i:abs(face_(i)));sg=1 if face_(sign)>0 else -1
    order=[i for i in order if face_(i)*sg>2500]
    back=[pt(1,tilt+i*tau/N) for i in range(N)]

    for i in order:
        a(P(panel(i,0,1),tone(i,(GL,G,GD)),stroke=INK,stroke_width=5,stroke_linejoin='round'))
    for i in order:
        a(P(panel(i,.52,.74),tone(i,('#FFF8E4',CR,CRD))))
        a(line('M'+f(pt(.955,tilt+i*tau/N))+'Q'+f(pt(.935,tilt+(i+.5)*tau/N))+' '+f(pt(.955,tilt+(i+1)*tau/N)),CR,6))
    for i in sorted({j%N for q in order for j in(q,q+1)}):
        a(line('M'+'L'.join(f(pt(k/10,tilt+i*tau/N)) for k in range(11)),INK,4))
    top=pt(0,0);a(line(f'M{f(top)}L{top[0]+ax[0]*20:.1f} {top[1]+ax[1]*20:.1f}',INK,26));a(line(f'M{f(top)}L{top[0]+ax[0]*20:.1f} {top[1]+ax[1]*20:.1f}','#C98B4B',14))

    cut('umb')
    # ---- 鞋：画在 x=512 ----
    x=512
    if view=='front':
        d=f'M{x-38} 926C{x-40} 892 {x-6} 884 {x+16} 894C{x+34} 902 {x+62} 912 {x+66} 936C{x+68} 954 {x+50} 960 {x+20} 960L{x-20} 960C{x-36} 960 {x-38} 946 {x-38} 926Z'
        shape(d,CO,[P(f'M{x-50} 940C{x} 952 {x+40} 946 {x+80} 922V980H{x-50}Z',COD),line(f'M{x-44} 956H{x+72}',CR,12,'butt'),P(ell(x+40,916,12,5,24),'#F58F80')])
    else:
        # 背面看到鞋跟，鞋尖朝右上
        d=f'M{x-36} 928C{x-38} 900 {x-18} 888 {x+4} 888C{x+26} 886 {x+50} 890 {x+58} 906C{x+64} 924 {x+50} 944 {x+30} 954C{x+12} 962 {x-12} 962 {x-24} 956C{x-34} 950 {x-36} 940 {x-36} 928Z'
        shape(d,CO,[P(f'M{x-50} 934C{x-10} 952 {x+30} 944 {x+80} 906V980H{x-50}Z',COD),line(f'M{x-40} 948C{x-10} 962 {x+26} 958 {x+66} 922',CR,10,'butt'),line(f'M{x-12} 896C{x-10} 910 {x-10} 920 {x-12} 934',COD,6)])
    cut('shoe')
    # ---- 裙 ----
    sk='M424 716C402 760 388 800 376 838C420 866 604 868 650 834C640 796 624 756 606 716Z'
    shape(sk,CR,[P('M560 700C584 760 588 810 580 870H670V700Z',CRD),P('M370 720H640V748C560 768 470 768 380 752Z',CRD,opacity=.75)]+[line(f'M{x0} 742Q{x1} 800 {x2} 860','#CFAE79',5) for x0,x1,x2 in((456,444,434),(506,504,502),(556,564,568),(596,612,620))]+[line('M372 826C430 852 600 852 654 822',G,9)])
    cut('skirt')
    # ---- 垂着的左手（在身体后一点） ----
    flip=view=='back';M0='<g transform="translate(1040 0) scale(-1 1)">'
    def free():
        A,B=(GD,GL) if not flip else (GL,GD)
        if flip:a(M0)
        a(P(ell(676,706,28,29,-12),SK,stroke=INK,stroke_width=6));a(line('M668 704C672 714 680 718 688 715',SKD,5))
        arm='M598 574C634 594 652 624 660 644'
        a(line(arm,INK,86));a(line(arm,G,74));a(line('M622 566C658 594 676 624 684 648',A if not flip else G,26,'butt'))
        if flip:a(line('M626 560C664 590 684 620 690 642',GL,10))
        a(line('M626 682L700 664',INK,34,'butt'));a(line('M630 681L696 665',CR,22,'butt'))
        if flip:a('</g>')
    free();cut('armL')
    # ---- 短褂 ----
    jk='M446 540C424 580 412 660 404 726C450 752 582 754 628 726C622 660 616 584 600 540Z'
    shape(jk,G,[P('M572 530C594 600 598 680 588 760H650V530Z',GD),P('M430 530H620V562C560 588 490 588 430 566Z',GD),P('M452 590C438 640 430 680 428 716C440 720 446 720 452 718C452 680 456 640 466 596Z',GL),line('M398 722C450 748 584 748 634 720',CR,20)]+([line('M556 556C570 620 574 690 568 742',CR,15)] if not flip else []),6)
    if not flip:
        a(line('M556 562C570 620 574 690 568 730','#C9A56A',3))
        for y,x in((598,565),(642,570),(686,571)):
            a(line(f'M{x-24} {y+2}H{x+24}',INK,15));a(line(f'M{x-24} {y+2}H{x+24}',CR,8));a(f'<circle cx="{x}" cy="{y+2}" r="8.5" fill="{CO}" stroke="{INK}" stroke-width="4"/>')
        shape('M492 528C494 552 508 568 550 569C586 566 596 552 596 528Z',G,[line('M491 542C506 561 588 561 598 541',CR,12)])
    else:
        a(line('M530 560C536 620 536 680 532 730',GD,6))
    cut('body')
    # ---- 伞柄 + 右手 ----
    h0=(430,742) if m>0 else (626,742);h1=(C[0]+22*m,C[1]+34)
    a(line(f'M{h0[0]} {h0[1]}L{h1[0]} {h1[1]}',INK,26));a(line(f'M{h0[0]} {h0[1]}L{h1[0]} {h1[1]}','#C98B4B',15));a(line(f'M{h0[0]-4} {h0[1]}L{h1[0]-4} {h1[1]}','#E8B477',5))
    cut('pole')
    if flip:a('<g transform="translate(1056 0) scale(-1 1)">')
    arm='M454 578C430 604 412 626 408 642'
    hand_=lambda:(shape(ell(396,702,31,27,12),SK,[P(ell(406,722,30,16,12),SKD)]),a(line('M378 700C388 706 398 706 408 702M382 712C392 717 400 716 408 713',INK,4)) if not flip else None)
    if flip:hand_()
    a(line(arm,INK,82));a(line(arm,G,70));a(line('M440 566C410 594 392 620 386 640',GL if not flip else GD,12 if not flip else 20));a(line('M480 600C452 628 440 640 436 652',GD if not flip else GL,18 if not flip else 9,'butt'))
    a(line('M364 664L446 678',INK,34,'butt'));a(line('M368 665L442 677',CR,22,'butt'))
    if not flip:hand_()
    if flip:a('</g>')
    cut('armR')
    # ---- 头 ----
    # 发髻
    for x,y,s in((388,186,-1),(662,180,1)):
        shape(ell(x,y,66,63,0),H,[P(ell(x+18,y+22,62,54),HD),line(f'M{x-42} {y-8}C{x-36} {y-36} {x-10} {y-46} {x+8} {y-42}',HL,12),line(f'M{x-26} {y+26}C{x-6} {y-10} {x+26} {y-6} {x+30} {y+18}',HL,5)])
    if not flip:
        back='M526 186C652 182 738 262 738 368C738 432 724 478 690 500C650 522 420 524 384 506C336 482 316 436 318 368C320 262 402 188 526 186Z'
        shape(back,HD)
        face='M362 340C352 420 374 486 432 520C486 550 590 550 644 520C702 486 722 420 712 336C690 246 392 240 362 340Z'
        shape(face,SK,[P('M360 250H720V352C640 384 430 384 356 356Z',SKD),P('M700 380C700 450 672 506 616 536L700 560L740 400Z',SKD)])
        # 五官
        # 表情只改这一段（受惊时发带也飞起来），画得夸张些，缩到手机上才看得出
        blush=lambda k,o:a(f'<g fill="#F58A7C" opacity="{o}"><path d="{ell(428,476,33*k,19*k)}"/><path d="{ell(686,472,22*k,17*k)}"/></g>')
        drop=lambda x,y,k:(a(P(f'M{x} {y-26*k}C{x+8*k} {y-10*k} {x+19*k} {y} {x+19*k} {y+12*k}C{x+19*k} {y+34*k} {x-19*k} {y+34*k} {x-19*k} {y+12*k}C{x-19*k} {y} {x-8*k} {y-10*k} {x} {y-26*k}Z','#8FD3F0',stroke=INK,stroke_width=5,stroke_linejoin='round')),a(P(ell(x-7*k,y+12*k,4.5*k,8*k),'#fff')))
        if mood=='happy':
            blush(1.15,.9)
            for x,w in((484,40),(642,34)):a(line(f'M{x-w} 440C{x-w+8} 388 {x+w-8} 388 {x+w} 440',INK,17))
            a(line('M450 368C464 352 490 350 508 360M622 356C638 346 660 352 672 366','#5A3A48',10))
            shape('M526 470C550 482 606 482 630 468C630 510 606 534 578 534C550 534 526 510 526 470Z','#8E2B33',[P('M516 456H640V484C606 497 550 497 516 486Z','#fff'),P(ell(580,532,32,20),'#F0796F')],7)
        elif mood=='sad':
            blush(1,.4)
            for x,rx,s in((486,34,-1),(640,29,1)):
                a(P(ell(x,440,rx,40),'#2A1A24'));a(P(ell(x,462,rx*.76,17),'#8A5646'));a(P(ell(x-8,424,13,14),'#fff'));a(P(ell(x+10,456,9,9),'#fff'));a(P(ell(x-12,466,6,5),'#fff',opacity=.9))
                a(line(f'M{x-s*(rx+4)} 402C{x-s*10} 398 {x+s*18} 408 {x+s*(rx+8)} 428',INK,11))       # 眼皮往外耷拉
                a(line(f'M{x-s*24} 360C{x} 362 {x+s*24} 374 {x+s*42} 394','#5A3A48',12))                 # 八字眉
            a(line('M546 516C558 492 598 490 612 512',INK,11));a(line('M566 529C574 533 584 533 592 529','#D98F74',6));drop(446,492,1.05)
        elif mood=='shock':
            a(P('M356 330H724V372C640 402 440 402 356 376Z','#C9AECB',opacity=.32))                     # 脸上半截吓白了
            for x,rx in((482,46),(644,39)):
                a(P(ell(x,424,rx,54),'#fff',stroke=INK,stroke_width=9));a(P(ell(x+3,428,21,25),'#2A1A24'));a(P(ell(x+3,438,13,11),'#7A4A3A'));a(P(ell(x-3,418,8,10),'#fff'))
            blush(1,.45)
            shape(ell(578,508,25,29),'#8E2B33',[P(ell(578,534,20,16),'#F0796F')],8)
        else:
            a(f'<g fill="#F58A7C" opacity=".62"><path d="{ell(428,476,33,19)}"/><path d="{ell(686,472,22,17)}"/></g>')
            for x,rx in((484,35),(642,30)):
                a(P(ell(x,424,rx,47),'#2A1A24'));a(P(ell(x,450,rx*.7,19),'#7A4A3A'));a(P(ell(x-9,402,13,16),'#fff'));a(P(ell(x+11,446,6.5,7.5),'#fff',opacity=.9))
                a(line(f'M{x-rx-5} {400}C{x-rx+8} {371} {x+rx-8} {369} {x+rx+5} {396}',INK,9))
            a(line('M452 361C464 348 490 344 506 352M624 348C638 340 660 344 670 356','#5A3A48',9))
            a(line('M576 458C580 462 585 462 588 458','#D98F74',6))
            a(P('M548 484C562 491 596 491 610 482C607 506 592 517 578 517C564 517 551 506 548 484Z','#8E2B33',stroke=INK,stroke_width=6,stroke_linejoin='round'));a(P('M562 507C570 498 588 498 596 505C591 513 585 514 578 514C571 514 566 512 562 507Z','#F0796F'))
        # 刘海和鬓发
        bang='M330 366C326 256 408 184 526 182C648 180 730 256 726 362C716 356 706 348 698 334C690 344 676 350 662 346C654 340 650 334 646 326C632 346 604 354 580 346C572 340 568 334 564 326C546 348 516 354 490 344C482 338 478 332 474 326C458 346 434 352 412 344C404 340 400 336 396 330C378 352 354 366 330 366Z'
        shape(bang,H,[P('M600 170C690 220 700 300 700 380H760V170Z',HD),P('M372 268C420 224 490 208 556 214C500 226 430 250 392 296C380 306 364 286 372 268Z',HL),P(ell(610,238,34,9,22),HL)],6)
        for d,sh in(('M330 352C320 410 326 462 352 500C372 474 380 420 374 350Z','M352 340C362 400 360 460 350 510H390V340Z'),('M726 350C734 404 728 452 706 488C688 462 684 410 690 346Z','M712 340C722 400 716 450 704 500H750V340Z')):
            shape(d,H,[P(sh,HD)])
        # 发带：发髻根部一圈，外侧两条飘带
        for x,y,m in((372,238,-1),(686,232,1)):
            for q,(dx,dy) in enumerate(((52,58),(24,76))):
                if mood=='shock':
                    ex,ey,tx,ty=((92,-46,96,-10),(88,14,72,44))[q]   # 往外飘的两条
                    shape(f'M{x} {y-12}C{x+m*30} {y-14+ey*.1:.0f} {x+m*56} {y+ey*.9:.0f} {x+m*ex} {y+ey}L{x+m*(ex-14)} {y+(ey+ty)/2:.0f}L{x+m*tx} {y+ty}C{x+m*58} {y+ty*.8+8:.0f} {x+m*30} {y+16} {x} {y+14}Z',CO if q else COD,[]);continue
                shape(f'M{x} {y}C{x+m*20} {y+8} {x+m*(dx-6)} {y+dy*.45:.0f} {x+m*dx} {y+dy}L{x+m*(dx-24)} {y+dy+4}C{x+m*(dx-30)} {y+dy*.6:.0f} {x+m*2} {y+34} {x-m*10} {y+14}Z',CO if q else COD,[])
            shape(f'M{x-m*44} {y-2}C{x-m*20} {y+16} {x+m*14} {y+4} {x+m*26} {y-22}C{x+m*32} {y-10} {x+m*30} {y+4} {x+m*22} {y+14}C{x} {y+34} {x-m*30} {y+30} {x-m*46} {y+20}Z',CO,[P(ell(x,y+24,46,10,-m*18),COD)])
        if mood=='shock':drop(346,318,1.25)
        # 茉莉
        fx,fy=452,214
        for i in range(5):
            t=-pi/2+i*tau/5;a(P(ell(fx+cos(t)*21,fy+sin(t)*21,19,14,degrees(t)),'#FFFFFF',stroke=INK,stroke_width=5))
        for i in range(5):
            t=-pi/2+i*tau/5;a(P(ell(fx+cos(t)*19,fy+sin(t)*19,16,11,degrees(t)),'#FFFDF5'))
        a(f'<circle cx="{fx}" cy="{fy}" r="9" fill="#F5B92E"/>')
    else:
        # 后脑勺：一整片头发，右边露一点脸颊
        shape('M640 330C706 340 742 392 734 442C726 486 696 512 652 520Z',SK,[P('M700 330C726 400 716 470 660 530L760 520V330Z',SKD)])
        a(P(ell(712,458,14,17),'#F58A7C',opacity='.55'))
        skull='M520 182C648 180 716 258 716 356C716 420 704 462 690 494C676 508 664 500 656 512C644 526 630 516 618 526C600 538 584 526 566 532C546 540 526 530 506 534C486 538 468 526 448 526C430 526 418 514 402 512C384 510 372 498 356 482C330 452 318 410 318 362C320 258 400 184 520 182Z'
        shape(skull,H,[P('M612 170C700 220 690 420 600 560H780V170Z',HD),P('M366 280C408 226 474 206 536 212C486 226 424 254 392 312C378 322 358 300 366 280Z',HL),P(ell(596,232,30,9,18),HL),line('M520 190C530 300 530 420 512 528',HD,7),line('M420 300C404 370 410 440 440 510',HD,5),line('M470 290C462 370 466 450 482 522',HD,4)],6)
        # 发带在后面打结，两条飘带垂下来
        for x,y,q in((404,238,-1),(646,234,1)):
            sw=0
            for k,(dx,dy) in enumerate(((-22,84),(16,96))):
                shape(f'M{x-8} {y}C{x+dx-14-sw} {y+dy*.4:.0f} {x+dx-10-sw} {y+dy*.7:.0f} {x+dx-12-sw*1.6:.0f} {y+dy}L{x+dx+14-sw*1.6:.0f} {y+dy+4}C{x+dx+16-sw} {y+dy*.7:.0f} {x+dx+12-sw} {y+dy*.4:.0f} {x+10} {y}Z',CO if k else COD,[])
            for k in(-1,1):
                shape(f'M{x} {y}C{x+k*14} {y-28} {x+k*50} {y-30} {x+k*48} {y-2}C{x+k*48} {y+24} {x+k*16} {y+20} {x} {y}Z',CO,[P(ell(x+k*28,y+16,30,12),COD)])
            shape(ell(x,y,12,13),CO,[])
    cut('head')
    return parts

RIM=f'''<filter id="o" x="-5%" y="-5%" width="110%" height="110%"><feFlood flood-color="{INK}" result="k"/><feMorphology in="SourceAlpha" operator="dilate" radius="7" result="m"/><feGaussianBlur in="m" stdDeviation="1.4" result="b"/><feComponentTransfer in="b" result="e"><feFuncA type="linear" slope="3" intercept="-1"/></feComponentTransfer><feComposite in="k" in2="e" operator="in" result="rim"/><feMerge><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'''
def leg(x):return line(f'M{x} 812V912',INK,54)+line(f'M{x} 812V912',SK,42)+line(f'M{x+14} 818V905',SKD,16,'butt')
def standing(p):
    """两脚站好的整个人，给文档看样子用"""
    feet=''.join(leg(x)+f'<g transform="translate({x-512} 0)">{p["shoe"]}</g>' for x in(566,462))
    return p['umb']+feet+''.join(p[k] for k in('skirt','armL','body','pole','armR','head'))

def shot(svg,w,h):
    """在当前目录借 Edge 把 svg 截成透明底的图"""
    import os,subprocess
    from PIL import Image
    here=os.getcwd().replace(os.sep,'/');open('tmp.svg','w',encoding='utf-8').write(svg)
    subprocess.run(['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000',f'--window-size={w},{h}',f'--screenshot={here}/tmp.png',f'file:///{here}/tmp.svg'],check=True,capture_output=True)
    i=Image.open('tmp.png').convert('RGBA');i.load();assert i.size==(w,h);os.remove('tmp.svg');os.remove('tmp.png');return i

if __name__=='__main__':
    import base64,io,json,os
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    views={v:draw(v) for v in('front','back')}
    for k in('happy','sad','shock'):views['front'][k]=draw('front',k)['head']
    D=f'<defs>{"".join(defs)}{RIM}</defs>'
    cells=[(v,k,g) for v in views for k,g in views[v].items()]
    # 全部零件排进一张 4 列的大图，一次截完再切开；每格 512，是画布的一半
    rows=-(-len(cells)//4);sheet=''.join(f'<svg x="{i%4*512}" y="{i//4*512}" width="512" height="512" viewBox="0 0 1024 1024">{g}</svg>' for i,(_,_,g) in enumerate(cells))
    big=shot(f'<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="{rows*512}">{D}{sheet}</svg>',2048,rows*512);res={v:{} for v in views}
    for i,(v,k,_) in enumerate(cells):
        c=big.crop((i%4*512,i//4*512,i%4*512+512,i//4*512+512));x0,y0,x1,y1=c.getbbox();b=io.BytesIO();c.crop((x0,y0,x1,y1)).save(b,'WEBP',quality=92,method=6)
        res[v][k]=[x0*2,y0*2,(x1-x0)*2,(y1-y0)*2,'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()]
    for v in views:
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">{D}<g filter="url(#o)">{standing(views[v])}</g></svg>'
        open(f'amin-{v}-stand.svg','w',encoding='utf-8').write(svg);shot(svg,1024,1024).save(f'amin-{v}-stand.png')
    js='  // 阿敏的零件，每个是 [左, 上, 宽, 高, 图]，坐标在 1024 画布里。由 art-in/amin/amin.py 生成，不要手改\n  aminParts() { return '+json.dumps(res)+'; }\n'
    open('../../src/amin.js','w',encoding='utf-8',newline='\n').write(js);print('src/amin.js',len(js)//1024,'KB')
