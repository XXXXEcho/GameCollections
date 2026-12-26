# 画阿敏的车：在本目录运行 python ride.py，再到 design 目录运行 build.py。需要 Pillow 和 Edge。
# 坐标用 (前, 右, 上)，原点是车底正中，投影后落在和 amin.py 同一张画布上（原点 = 两脚中点 512,960）。
# 正面朝画面右下，背面朝画面右上，都看得见车的右侧；朝左的由游戏翻转。轮子、脚踏、腿、裙子、手臂在 src/sprite.js 里实时画。
# 每辆车分几层：A 在人后面，B 盖在人前面（正面看是车头，背面看只有小汽车的后厢是），F 是电瓶车踏板。
from math import *
import amin as M
from amin import INK,CR,CRD,CO,COD,P,line,ell,a
MT,MTD,MTL='#58C096','#36906C','#96E4C2';CH,CHD='#F3EEE3','#BDB3A6';BR,BRD,BRL='#B4714A','#874D32','#D79A6E';TY='#3B3340'
SE,CE=sin(radians(36)),cos(radians(36))
def look(view):
    global Fx,Fh,Rx,Rh,eye,sun,back;back=view=='back'
    Fx,Fh,Rx,Rh=(.643,-.766,.766,.643) if back else (.766,.643,-.643,.766);eye=(Fh*CE,Rh*CE,SE)
    up=(-Fh*SE,-Rh*SE,CE);v=[-.55*x+.75*y+.42*z for x,y,z in zip((Fx,Rx,0),up,eye)];n=hypot(*v);sun=[x/n for x in v]
def V(f,r=0,u=0):return 512+Fx*f+Rx*r,960+(Fh*f+Rh*r)*SE-u*CE
xy=lambda p:V(*p) if len(p)==3 else p
def sm(pts,shut=True,corner=()):
    """过这些点的光滑曲线；corner 里的点是尖角"""
    q=[xy(p) for p in pts];n=len(q);d=f'M{q[0][0]:.1f} {q[0][1]:.1f}'
    for i in range(n if shut else n-1):
        g=lambda j:q[j%n] if shut else q[max(0,min(n-1,j))]
        A,B,C,D=g(i-1),g(i),g(i+1),g(i+2);i1=(i+1)%n
        c1=[B[k]+((C[k]-A[k])/6 if i not in corner else (C[k]-B[k])/3) for k in(0,1)];c2=[C[k]-((D[k]-B[k])/6 if i1 not in corner else (C[k]-B[k])/3) for k in(0,1)]
        d+=f'C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {C[0]:.1f} {C[1]:.1f}'
    return d+('Z' if shut else '')
def fill(pts,c,w=0,shut=True,corner=(),**k):a(P(sm(pts,shut,corner),c,**({'stroke':INK,'stroke_width':w,'stroke_linejoin':'round'} if w else {}),**k))
def bar(pts,c,w,hi=None,ink=5,corner=(),shut=False,cap='round'):
    d=sm(pts,shut,corner);a(line(d,INK,w+ink*2,cap));a(line(d,c,w,cap))
    if hi:a(f'<g transform="translate({-w*.16:.1f} {-w*.2:.1f})">{line(d,hi,w*.3)}</g>')
def mixc(p,q,k):
    x,y=[[int(c[i:i+2],16) for i in(1,3,5)] for c in(p,q)];return '#'+''.join(f'{round(u+(v-u)*k):02x}' for u,v in zip(x,y))
def solid(rings,cols,ink=9):
    """一圈圈截面蒙成的面：三档明暗、边界稍微揉一下，外沿描边。cols 是 中 暗 亮"""
    n=len(rings[0]);mid=[[sum(p[k] for p in R)/n for k in range(3)] for R in rings];Q=[]
    def put(pts,c):
        nx=[0,0,0]
        for i in range(len(pts)):
            p,q=pts[i],pts[(i+1)%len(pts)]
            for k in range(3):nx[k]+=(p[(k+1)%3]-q[(k+1)%3])*(p[(k+2)%3]+q[(k+2)%3])
        l=hypot(*nx)
        if l<1e-6:return
        m=[sum(p[k] for p in pts)/len(pts) for k in range(3)];s=1 if sum(x*(y-z) for x,y,z in zip(nx,m,c))>0 else -1;nx=[x*s/l for x in nx]
        if sum(x*y for x,y in zip(nx,eye))<=.005:return
        t=sum(x*y for x,y in zip(nx,sun));e=lambda v,o:max(0,min(1,(v-o)/.1+.5))
        col=mixc(cols[1],cols[0],e(t,.33)) if t<.6 else mixc(cols[0],cols[2],e(t,.88))
        Q.append((sum(x*y for x,y in zip(m,eye)),'M'+'L'.join('%.1f %.1f'%V(*p) for p in pts)+'Z',col))
    for i in range(len(rings)-1):
        c=[(x+y)/2 for x,y in zip(mid[i],mid[i+1])]
        for j in range(n):put([rings[i][j],rings[i][(j+1)%n],rings[i+1][(j+1)%n],rings[i+1][j]],c)
    tot=[sum(m[k] for m in mid)/len(mid) for k in range(3)];put(rings[0],tot);put(rings[-1],tot);Q.sort(key=lambda q:q[0])
    a(f'<path d="{"".join(q[1] for q in Q)}" fill="{INK}" stroke="{INK}" stroke-width="{ink}" stroke-linejoin="round"/>')
    for _,d,c in Q:a(f'<path d="{d}" fill="{c}" stroke="{c}" stroke-width="1.4"/>')
pw=lambda v,e:copysign(abs(v)**e,v)
def keys(K,m=34):
    """关键截面之间补成光滑的一串"""
    out=[];n=len(K)
    for i in range(m+1):
        t=i/m*(n-1);j=min(n-2,int(t));k=t-j;g=lambda q:K[max(0,min(n-1,q))]
        out.append([.5*(2*B+(C-A)*k+(2*A-5*B+4*C-D)*k*k+(3*B-A-3*C+D)*k**3) for A,B,C,D in zip(g(j-1),g(j),g(j+1),g(j+2))])
    return out
def alongF(K,e=.6,r0=0,N=56,m=34):return [[(f,r0+w*pw(cos(i*tau/N),e),(b+t)/2+(t-b)/2*pw(sin(i*tau/N),e)) for i in range(N)] for f,w,b,t in keys(K,m)]
def alongU(K,e=.7,N=48,m=26):return [[(f+h*pw(sin(i*tau/N),e),w*pw(cos(i*tau/N),e),u) for i in range(N)] for u,f,h,w in keys(K,m)]
def ball(f,r,u,a1,b1,c1,cols,e=1,N=40):return solid([[(f+a1*cos(q)*sin(i*tau/N),r+b1*sin(q),u+c1*cos(q)*cos(i*tau/N)) for i in range(N)] for q in [(-.49+.98*j/22)*pi for j in range(23)]],cols)
def lamp(p,r,glow='#FFE9A8'):
    x,y=xy(p);a(P(ell(x,y,r,r),CH,stroke=INK,stroke_width=5));a(P(ell(x+r*.06,y+r*.06,r*.72,r*.72),glow,stroke=CHD,stroke_width=3));a(P(ell(x-r*.22,y-r*.26,r*.26,r*.2,-30),'#fff'))
def jasmine(x,y,k=1):
    for i in range(5):t=-pi/2+i*tau/5;a(P(ell(x+cos(t)*13*k,y+sin(t)*14*k,12*k,9*k,degrees(t)),'#fff',stroke=INK,stroke_width=3.5))
    a(P(ell(x,y,6*k,6*k),'#F5B92E'))
arc=lambda f0,u0,R,g0,g1,r=0,n=12:[(f0+sin(radians(g0+(g1-g0)*i/n))*R,r,u0+cos(radians(g0+(g1-g0)*i/n))*R) for i in range(n+1)]

# ---------- 自行车：弯梁女式车，前面一个藤篮装福橘 ----------
WB=112;BK=(-172,178)
def bikeA():
    hub=(BK[0],0,WB);bb=(0,0,100);seat=(-66,0,282)
    bar([hub,(-90,0,106),bb],MTD,9);bar([hub,(-120,0,205),(-52,0,246)],MTD,9)      # 后叉
    bar([(BK[0]+0,0,WB),(-205,0,180),(-232,0,250)],CHD,6,ink=4)
    bar([(-262,0,250),(-160,0,252),(-74,0,250)],BR,20,BRL)                          # 后座架
    bar(arc(BK[0],WB,WB+17,-112,38),MT,19,MTL)                                     # 后挡泥板
    x,y=V(BK[0]-(WB+20)*sin(radians(96)),0,WB-(WB+20)*cos(radians(84)));a(P(ell(x,y,9,12),'#E8443A',stroke=INK,stroke_width=4))
    bar([(BK[1],0,WB),(148,0,205),(116,0,300)],MT,15,MTL)                           # 前叉
    bar(arc(BK[1],WB,WB+17,-52,72),MT,19,MTL)
    bar([bb,(-34,0,190),seat],MT,17,MTL)                                             # 立管
    bar([(112,0,312),(84,0,205),(40,0,135),bb],MT,24,MTL)                            # 弯梁
    fill([(18,14,128),(-60,14,136),(-172,14,136),(-196,14,113),(-172,14,92),(-60,14,82),(20,14,76),(44,14,102)],CR,5)      # 链罩
    a(line(sm([(14,14,96),(-60,14,98),(-168,14,108)],False),CRD,8))
    solid(alongF([(-120,26,282,302),(-112,46,276,316),(-78,50,276,318),(-36,30,280,312),(-8,13,286,304),(0,6,290,300)],.9),(BR,BRD,BRL))
def basket(f0,f1,w,u0,u1,k=.8):
    m=(f0+f1)/2;at=lambda f,r,u:(m+(f-m)*(k+(1-k)*(u-u0)/(u1-u0)),r*(k+(1-k)*(u-u0)/(u1-u0)),u)
    c4=[at(f0,-w,u1),at(f1,-w,u1),at(f1,w,u1),at(f0,w,u1)];q=lambda s:'M'+'L'.join('%.1f %.1f'%xy(p) for p in s)+'Z';W,WD,WL='#E2B878','#B9874C','#F4D8A2'
    a(P(q(c4),'#7A4E30',stroke=INK,stroke_width=12,stroke_linejoin='round'))
    for r,f in((-26,m-14),(24,m-18),(4,m+22)):   # 福橘
        x,y=V(f,r,u1+6);a(P(ell(x,y,27,26),'#F28C28',stroke=INK,stroke_width=5));a(P(ell(x-8,y-9,8,6,-30),'#FFC27A'))
        a(P(f'M{x+2:.0f} {y-20:.0f}q14 -20 30 -10q-10 16 -30 10Z','#3F9A56',stroke=INK,stroke_width=4))
    for c,(p,s) in((WL if back else W,(((f0,-w),(f0,w)) if back else ((f1,-w),(f1,w)))),(W if back else WD,((f0,w),(f1,w)))):
        e=lambda k1,u:(at(p[0]+(s[0]-p[0])*k1,p[1]+(s[1]-p[1])*k1,u))
        a(P(q([e(0,u0),e(1,u0),e(1,u1),e(0,u1)]),c,stroke=INK,stroke_width=6,stroke_linejoin='round'))
        for k1 in(.2,.4,.6,.8):a(line(sm([e(k1,u0+5),e(k1,u1-8)],False),'#9A6A38',4))
        for z in(.28,.56):a(line(sm([e(.02,u0+(u1-u0)*z),e(.98,u0+(u1-u0)*z)],False),'#9A6A38',5,'butt'))
    near=[c4[1],c4[2],c4[3]] if not back else [c4[0],c4[3],c4[2]]
    d='M'+'L'.join('%.1f %.1f'%xy(p) for p in near);a(line(d,INK,22));a(line(d,WL,12))
def bikeB():
    hb=lambda:(bar([(44,-108,404),(76,-92,422),(98,-44,428),(100,0,416),(98,44,428),(76,92,422),(44,108,404)],CH,12,'#fff'),[bar([(34,s*110,398),(70,s*96,418)],BR,21,BRL) for s in(-1,1)])
    stem=lambda:bar([(114,0,296),(100,0,416)],CH,14,'#fff')
    if back:basket(138,240,66,286,372);stem();hb()
    else:
        stem();hb();x,y=V(92,-46,442);a(P(ell(x,y,13,12),'#F2C14A',stroke=INK,stroke_width=4))
        basket(138,240,66,286,372);lamp((206,0,262),21)

# ---------- 小电驴：圆屁股、奶油色护板 ----------
WS=66;SC=(-196,204)
def scooterA():
    cow=[(-292,14,150,186),(-276,46,112,226),(-226,72,78,250),(-140,78,68,256),(-70,68,70,254),(-40,50,74,244),(-30,34,82,232)]
    solid(alongF(cow,.72),(MT,MTD,MTL))
    fill([(-262,60,190),(-214,76,204),(-140,82,202),(-78,72,176),(-108,79,150),(-180,80,146),(-240,66,160)],CR,4)
    a(line(sm([(-236,70,176),(-160,82,176),(-104,78,172)],False),MTD,7))
    if back:
        x,y=V(-290,0,196);a(P(ell(x,y,31,17,24),'#E8443A',stroke=INK,stroke_width=5));a(P(ell(x-9,y-6,10,5,24),'#FFB3A4'))
        a(P(sm([(-291,-34,146),(-291,34,146),(-287,34,108),(-287,-34,108)],True,(0,1,2,3)),CR,stroke=INK,stroke_width=5));x,y=V(-291,0,127);jasmine(x,y,.8)
    bar([(-296,-34,250),(-306,0,252),(-296,34,250),(-236,52,256)],CH,9,ink=4)
    solid(alongF([(-252,18,262,280),(-240,46,250,298),(-190,62,246,304),(-120,62,246,296),(-60,48,246,294),(-34,22,250,284)],.8),(BR,BRD,BRL))
def scooterF():
    solid(alongF([(-60,56,56,84),(-30,62,54,86),(60,62,54,86),(140,56,56,88),(160,44,60,86)],.45),(MT,MTD,MTL))
    fill([(-40,-44,88),(130,-44,90),(130,44,90),(-40,44,88)],'#5D5460',4,True,(0,1,2,3))
    for f in(-10,30,70,110):a(line(sm([(f,-34,90),(f,34,90)],False),'#8A7F8C',6))
def scooterB():
    def fend():
        solid(alongF([(112,16,96,118),(136,32,96,144),(196,38,100,162),(256,32,86,142),(288,14,62,98)],.8),(MT,MTD,MTL))
    def shield():
        solid(alongU([(70,158,20,54),(120,162,20,80),(200,154,18,98),(280,136,18,94),(345,116,18,66),(392,102,17,26)],.8),(MT,MTD,MTL))
        if not back:
            fill([(184,-26,96),(184,26,96),(176,34,190),(156,31,290),(131,16,356),(131,-16,356),(156,-31,290),(176,-34,190)],CR,4,True,(0,1))
            jasmine(*V(172,0,214))
        else:bar([(136,-70,300),(130,0,322),(136,70,300)],MTD,6,ink=0)
    def head():
        for s in(-1,1):
            bar([(92,s*56,440),(100,s*104,528)],CHD,6,ink=4);x,y=V(100,s*112,540);a(P(ell(x,y,26,21,12),CH if not back else '#CFE8EE',stroke=INK,stroke_width=5))
            if back:a(line(f'M{x-10:.0f} {y+6:.0f}L{x+4:.0f} {y-9:.0f}','#fff',5))
            bar([(90,s*48,428),(74,s*84,436),(44,s*114,432)],TY,21,'#7B7080')
        ball(94,0,424,38,66,34,(MT,MTD,MTL))
        if not back:lamp((132,0,424),29)
    if back:head();shield();fend()
    else:fend();shield();head()

# ---------- 小汽车：敞篷，双色，车头圆灯 ----------
WC=84;CA=(-222,226)
CAR=[(-352,84,96,150),(-338,132,68,190),(-290,164,50,216),(-170,178,44,222),(-40,180,42,220),(90,178,42,220),(200,172,44,220),(290,152,50,206),(338,118,64,182),(354,78,88,150)];CE1=.56
def girth(f):
    for p,q in zip(CAR,CAR[1:]):
        if p[0]<=f<=q[0]:
            k=(f-p[0])/(q[0]-p[0]);return [x+(y-x)*k for x,y in zip(p,q)]
    return CAR[0] if f<0 else CAR[-1]
def side(f,u,s=1):
    _,w,b,t=girth(f);k=min(1,abs(u-(b+t)/2)/((t-b)/2));return (f,s*w*(1-k**(2/CE1))**(CE1/2),u)
RIMC=[(-168,-112),(-176,0),(-168,112),(-140,138),(30,140),(64,118),(74,0),(64,-118),(30,-140),(-140,-138)]
def shell():
    solid(alongF(CAR,CE1,N=128,m=96),(MT,MTD,MTL))
    # 下半截奶油色
    top=[side(f,116) for f in range(-330,331,30)];low=[side(f,60) for f in range(320,-321,-32)];fill(top+low,CR,0);a(line(sm(top,False),INK,4));a(line(sm([side(f,72) for f in range(-315,316,30)],False),CRD,14,'butt'))
    if back:
        e=[(-350+0*abs(r),r,116) for r in(80,0,-80)];fill([side(-334,116),(-353,60,116),(-355,0,116),(-353,-60,116),side(-334,116,-1),side(-334,74,-1),(-352,0,82),side(-334,74)],CR,0)
        a(line(sm([side(-326,116),(-348,84,116),(-356,0,116),(-348,-84,116),side(-334,116,-1)],False),INK,4))
    else:
        fill([side(326,116),(350,60,114),(356,0,114),(350,-60,114),side(330,116,-1),side(330,74,-1),(354,0,80),side(326,74)],CR,0)
        a(line(sm([side(320,116),(346,82,115),(356,0,114),(348,-80,115),side(334,116,-1)],False),INK,4))
    # 发动机盖鼓起来一块
    solid(alongF([(84,96,196,226),(110,104,190,246),(200,92,184,246),(290,66,168,222),(338,34,150,186)],.8,N=96,m=60),(MT,MTD,MTL),7)
    # 门缝、把手、轮拱
    a(line(sm([side(-128,214),side(-126,160),side(-122,122)],False),MTD,6));a(line(sm([side(62,214),side(64,160),side(62,122)],False),MTD,6));bar([(-104,182,176),(-66,182,177)],CH,9,ink=4)
    for f in CA:
        fill([(f+sin(t)*103,176,WC+cos(t)*103) for t in [radians(-112+224*i/16) for i in range(17)]],INK,0,True,(0,16));bar([(f+sin(t)*110,180,WC+cos(t)*110) for t in [radians(-88+176*i/16) for i in range(17)]],MT,15,MTL,ink=4)
    if back:
        for s in(-1,1):x,y=V(-346,s*104,160);a(P(ell(x,y,17,21),'#E8443A',stroke=INK,stroke_width=5));a(P(ell(x-5,y-7,5,6),'#FFB3A4'))
        bar([side(-250,58),(-338,140,58),(-368,60,60),(-372,0,60),(-368,-60,60),(-338,-140,58)],CH,17,'#fff')
        a(P(sm([(-364,-46,142),(-364,46,142),(-364,46,98),(-364,-46,98)],True,(0,1,2,3)),'#FFFDF5',stroke=INK,stroke_width=5));x,y=V(-364,0,120);jasmine(x,y,.8)
        fill([(-190,-104,0),(-190,104,0)],'none')
        a(line(sm([(-196,120,221),(-290,112,212),(-330,70,192),(-340,0,186),(-330,-70,192),(-290,-112,212),(-196,-120,221)],False),MTD,5))
    else:
        fill([(362,-46,176),(362,46,176),(364,58,140),(362,40,108),(362,-40,108),(364,-58,140)],CH,5)
        for r in(-30,-10,10,30):a(line(sm([(364,r,168),(364,r,114)],False),'#8D8590',6))
        for s in(-1,1):lamp((338,s*96,186),36)
        bar([side(250,58),(330,140,58),(368,60,60),(374,0,60),(368,-60,60),(330,-140,58)],CH,17,'#fff')
def hole():fill([(f,r,222) for f,r in RIMC],'#5B3A3C',0)
def rimline():bar([(f,r,223) for f,r in RIMC],CR,13,'#fff',shut=True)
def frame():
    q=[(76,-132,226),(44,-116,338),(44,116,338),(76,132,226)];d=sm(q,False,(0,1,2,3));a(line(d,INK,22));a(line(d,CH,12))
def chair():
    solid(alongF([(-172,84,120,262),(-166,104,110,286),(-146,110,110,292),(-126,102,112,284),(-120,86,120,266)],.62),(BR,BRD,BRL))
    if not back:
        for r in(-54,-18,18,54):a(line(sm([(-119,r,262),(-118,r,150)],False),BRD,5))
def wheelS():
    pts=[(26+cos(t)*22,sin(t)*62,252+cos(t)*46) for t in [i*tau/20 for i in range(20)]];bar([(60,0,228),(26,0,252)],TY,12,ink=4);bar(pts,TY,13,'#8A7F8C',shut=True,ink=4);bar([pts[5],(26,0,252),pts[15]],TY,8,ink=2)
def carA():
    shell();hole()
    # 靠里那边的内壁
    if back:pass
    else:chair()
    rimline()
    if back:frame();wheelS()
def carB():
    if back:chair()
    # 开口靠近镜头这一侧以下的车身，再盖一遍，人就坐进去了
    e=[V(f,r,223) for f,r in RIMC];q=[]
    n=len(e)
    for i in range(n):
        A,B,C,D=e[i-1],e[i],e[(i+1)%n],e[(i+2)%n]
        for j in range(10):
            t=j/10;q.append(tuple(.5*(2*B[k]+(C[k]-A[k])*t+(2*A[k]-5*B[k]+4*C[k]-D[k])*t*t+(3*B[k]-A[k]-3*C[k]+D[k])*t**3) for k in(0,1)))
    i0,i1=min(range(len(q)),key=lambda i:q[i][0]),max(range(len(q)),key=lambda i:q[i][0]);walk=lambda s:[q[(i0+s*k)%len(q)] for k in range((s*(i1-i0))%len(q)+1)];c=max((walk(1),walk(-1)),key=lambda w:sum(p[1] for p in w)/len(w))
    M.n+=1;M.defs.append(f'<mask id="c{M.n}" maskUnits="userSpaceOnUse" x="-300" y="-100" width="1700" height="1600"><path fill="#fff" d="M-300 {c[0][1]-10:.1f}L'+'L'.join(f'{x:.1f} {y-10:.1f}' for x,y in c)+f'L1400 {c[-1][1]-10:.1f}V1500H-300Z"/></mask>')
    k=M.n;a(f'<g mask="url(#c{k})">');shell();hole();rimline();a('</g>')
    if not back:frame()

LAY=dict(bikeA=bikeA,bikeB=bikeB,scooterA=scooterA,scooterF=scooterF,scooterB=scooterB,carA=carA,carB=carB,wheelS=wheelS)
def draw(view):
    look(view);out={}
    for k,f in LAY.items():
        if k=='wheelS' and view=='back':continue
        M.out=[];f();out[k]=''.join(M.out)
    return out
if __name__=='__main__':
    import base64,io,json,os
    os.chdir(os.path.dirname(os.path.abspath(__file__)));M.defs.clear();views={v:draw(v) for v in('front','back')}
    cells=[(v,k,g) for v in views for k,g in views[v].items()];C=640;OX,OY=-128,40   # 每格 1280 见方，半尺寸出图
    rows=-(-len(cells)//4);sheet=''.join(f'<svg x="{i%4*C}" y="{i//4*C}" width="{C}" height="{C}" viewBox="{OX} {OY} 1280 1280">{g}</svg>' for i,(_,_,g) in enumerate(cells))
    big=M.shot(f'<svg xmlns="http://www.w3.org/2000/svg" width="{4*C}" height="{rows*C}"><defs>{"".join(M.defs)}</defs>{sheet}</svg>',4*C,rows*C);res={v:{} for v in views}
    for i,(v,k,_) in enumerate(cells):
        c=big.crop((i%4*C,i//4*C,i%4*C+C,i//4*C+C));x0,y0,x1,y1=c.getbbox();b=io.BytesIO();c.crop((x0,y0,x1,y1)).save(b,'WEBP',quality=90,method=6)
        res[v][k]=[x0*2+OX,y0*2+OY,(x1-x0)*2,(y1-y0)*2,'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()]
    js='  // 阿敏的车，格式同 aminParts。由 art-in/amin/ride.py 生成，不要手改\n  aminRides() { return '+json.dumps(res)+'; }\n'
    open('../../src/aminride.js','w',encoding='utf-8',newline='\n').write(js);print('src/aminride.js',len(js)//1024,'KB')
    if os.environ.get('SHEET'):from PIL import Image;bg=Image.new('RGBA',big.size,'#EFE3C8');bg.alpha_composite(big);bg.convert('RGB').save(os.environ['SHEET'])
