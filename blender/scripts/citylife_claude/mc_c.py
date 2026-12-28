
# ================= METRO =================
MET=[(-138,12),(-94,44),(-48.8,76.2),(2,100.2),(68,112.1),(146,118)]
def frame(t):
    p=catmull(MET,t);q=catmull(MET,min(1,t+.004));o=catmull(MET,max(0,t-.004));d_=(q-o).normalized();return p,d_,Vector((-d_.y,d_.x))
CUR[0]='keep'
def onroad(x,y,m=1.6):
    for a_,c_,w in ROADS:
        ax,ay=a_;dx,dy=c_[0]-ax,c_[1]-ay;L2=dx*dx+dy*dy or 1;t=max(0,min(1,((x-ax)*dx+(y-ay)*dy)/L2))
        if math.hypot(x-ax-dx*t,y-ay-dy*t)<w/2+m: return True
    return math.hypot(x+56,y-32)<17.5
# kéo dài cầu cạn ra mép thành phố, không cụt giữa phố
_d0=(catmull(MET,0)-catmull(MET,.02)).normalized()
for k in range(20):
    a_=catmull(MET,0)+_d0*(k*4.0);c_=a_+_d0*4.1;an=math.atan2(_d0.y,_d0.x);m_=(a_+c_)/2;n=Vector((-_d0.y,_d0.x));o=m_+n*1.8
    b(o.x,o.y,8.8,4.3,9.2,1.2,concrete,an);b(o.x,o.y,7.9,4.3,4.2,.8,concrete,an)
    for sg in (-4.7,4.7): q=o+n*sg;b(q.x,q.y,9.9,4.2,.35,1.1,stone,an)
    for tr in (0,3.6):
        for sg in (-.75,.75): q=m_+n*(tr+sg);b(q.x,q.y,9.65,4.2,.14,.2,dsteel,an)
    if k%4==3 and not onroad(o.x,o.y,2.5): bb(o.x,o.y,3.7,1.7,1.9,7.4,concrete,an,None,.5);bb(o.x,o.y,7.2,2.2,7.6,1.0,concrete,an,None,.35)
pts=samples(MET,4.0)
for a_,c_ in zip(pts,pts[1:]):
    d_=(c_-a_);L=d_.length
    if L<.1: continue
    an=math.atan2(d_.y,d_.x);n=Vector((-d_.y,d_.x))/L;m_=(a_+c_)/2;o=m_-n*1.8
    b(o.x,o.y,8.8,L+.25,9.2,1.2,concrete,an);b(o.x,o.y,7.9,L+.25,4.2,.8,concrete,an)
    for s in (-4.7,4.7): q=o+n*s;b(q.x,q.y,9.9,L+.2,.35,1.1,stone,an)
    for tr in (0,-3.6):
        for s in (-.75,.75): q=m_+n*(tr+s);b(q.x,q.y,9.65,L+.1,.14,.2,dsteel,an)
        for k in range(3): q=a_+d_*(k/3)+n*tr;b(q.x,q.y,9.47,.28,2.3,.12,wood,an)
for i,p in enumerate(samples(MET,17)[:-1]):
    t=min(range(201),key=lambda k:(catmull(MET,k/200)-p).length)/200
    p,d_,n=frame(t);o=p-n*1.8;an=math.atan2(d_.y,d_.x)
    for _sh in (0,.012,-.012,.022,-.022,.032,-.032):
        p,d_,n=frame(max(0,min(1,t+_sh)));o=p-n*1.8;an=math.atan2(d_.y,d_.x)
        if not any(onroad((o+n*k_).x,(o+n*k_).y,1.3) for k_ in (-.6,0,.6)): break
    else: continue
    bb(o.x,o.y,3.7,1.7,1.9,7.4,concrete,an,None,.5);bb(o.x,o.y,7.2,2.2,7.6,1.0,concrete,an,None,.35);bb(o.x,o.y,.3,3,3,.6,stone,an,None,.2)
    for s in (-5,5):
        q=o+n*s*.92;cyl((q.x,q.y,12.4),.09,4.4,dsteel,seg=6)
# nhà ga
ts=min(range(401),key=lambda k:(catmull(MET,k/400)-Vector((-48.8,76.2))).length)/400
p,d_,n=frame(ts);an=math.atan2(d_.y,d_.x);o=p-n*1.8;st=grp(o.x,o.y,an)
for s in (-6.4,6.4):
    b(0,s,9.6,34,3.4,.5,white,0,st);b(0,s+(1.6 if s>0 else -1.6),10.4,34,.12,1.1,glass,0,st)
    for x in range(-16,17,4): cyl((x,s,4.8),.3,9.6,concrete,st,seg=10)
for i in range(18):
    x=-16.15+i*1.9
    arc=[(x,math.cos(t)*8.6,10.0+math.sin(t)*7.2) for t in np.linspace(0,PI,15)]
    for u,v in zip(arc,arc[1:]): rod(u,v,.14,steel,st)
    if i<17:
        for k,(u,v) in enumerate(zip(arc,arc[1:])):
            if 2<=k<=11:
                cy_,cz_=(u[1]+v[1])/2,(u[2]+v[2])/2;L=math.hypot(v[1]-u[1],v[2]-u[2])
                box((x+.95,cy_,cz_),(1.86,L+.05,.06),dglass,st,0,0,1,(math.atan2(v[2]-u[2],v[1]-u[1]),0,0))
b(0,0,17.35,33,.5,.3,white,0,st);txt('GA METRO · TT TECH CITY',(o.x+n.x*-8.9,o.y+n.y*-8.9,11.6),1.3,metro,an)
for i in range(18): b(-19-i*.55,-6.4,9.4-i*.52,.6,3,.35,concrete,0,st);b(-19-i*.55,-7.95,10.3-i*.52,.6,.08,.9,glass,0,st)
for _k in (11,12.5,14,16,18,-11,-13,-15):
    _e=o-n*_k
    if not any(onroad(_e.x+u,_e.y+v,.4) for u in (-2,0,2) for v in (-2,0,2)): break
floors_box(_e.x,_e.y,0,3.6,3.6,4,2.5,towerg,.3,1.2,an)
bridge_((o.x-n.x*8*(1 if _k>0 else -1),o.y-n.y*8*(1 if _k>0 else -1)),(_e.x,_e.y),8.6)
def trainmesh(e):
    for k,x in enumerate((-9.4,0,9.4)):
        bb(x,0,1.9,9,2.9,2.5,white,0,e,.55);b(x,0,1.15,9.02,2.94,.55,metro,0,e);b(x,0,2.25,8.2,2.96,.95,wind,0,e);b(x,0,3.0,8.8,2.94,.16,metro,0,e)
        for dx in (-2.6,0,2.6): b(x+dx,0,1.9,1.0,2.99,1.9,dsteel,0,e);b(x+dx,0,2.3,.8,3.0,.8,winb,0,e)
        bb(x,0,3.35,5,1.8,.35,steel,0,e,.12)
        for dx in (-3,3): b(x+dx,0,.42,2.2,2.2,.6,black,0,e)
    for s in (-1,1): bb(s*14.0,0,1.85,.9,2.6,2.2,metro,0,e,.45);b(s*14.46,0,2.3,.12,2.0,.9,wind,0,e);b(s*14.47,0,1.2,.1,1.6,.2,warm,0,e)
q=catmull(MET,.36);q2=catmull(MET,.37)
train=dyn('WEB_METRO_TRAIN',(q.x,q.y,9.92),math.atan2(q2.y-q.y,q2.x-q.x));trainmesh(train)
CUR[0]=None
# ================= PHỐ CỔ HÀ NỘI =================
def gable(e,w,dp,z,h,m):
    key=('gable',round(w,1),round(dp,1),h)
    def f(bm):
        v=[bm.verts.new(p) for p in [(-w/2,-dp/2,0),(w/2,-dp/2,0),(w/2,dp/2,0),(-w/2,dp/2,0),(-w/2,0,h),(w/2,0,h)]]
        for fc in [(0,1,5,4),(2,3,4,5),(1,2,5),(3,0,4),(0,3,2,1)]: bm.faces.new([v[i] for i in fc])
    put(mk(key,f),m,(0,0,z),e)
def house(x,y,w,dp,n,rz,corner=False):
    e=grp(x,y,rz);wall=pick(walls);FH_=3.1;Ht=n*FH_+.5
    w=round(w,1);bb(0,0,Ht/2,w,dp,Ht,wall,0,e,.08)
    for i in range(1,n+1): b(0,-.05,i*FH_+.25,w+.25,dp+.3,.18,white,0,e)
    b(0,-dp/2-.04,1.5,w*.8,.1,2.6,wind,0,e);b(0,-dp/2-.1,1.5,.14,.08,2.6,wood,0,e)
    box((0,-dp/2-.85,2.95),(w*.96,1.75,.1),pick(awn),e,0,0,1,(.28,0,0))
    if R()<.55: b(0,-dp/2-.12,3.45,w*.6,.08,.55,pick([red,navy,shutter]),0,e)
    bays=2 if w<6 else 3;bw=w/bays
    for i in range(1,n):
        z=i*FH_+1.75
        for k in range(bays):
            cx=-w/2+bw*(k+.5)
            b(cx,-dp/2-.03,z,bw*.42,.1,1.75,winb if R()<.8 else lit,0,e);b(cx,-dp/2-.07,z+.98,bw*.55,.14,.16,white,0,e)
            for s in (-1,1): b(cx+s*bw*.3,-dp/2-.09,z,bw*.17,.08,1.75,shutter,0,e)
        if R()<.6:
            b(0,-dp/2-.5,i*FH_+.4,w*.88,1.0,.14,stone,0,e);b(0,-dp/2-.98,i*FH_+1.4,w*.88,.07,.08,black,0,e)
            for k in range(int(w*.88/.55)+1): b(-w*.44+k*.55,-dp/2-.98,i*FH_+.92,.05,.05,.95,black,0,e)
            for k in range(3): put(blobmesh(k),pick(leafG+leafR[:1]),(U(-w*.4,w*.4),-dp/2-.8,i*FH_+.75),e,sc=(.3,.25,.25))
        for s in (-1,1):
            for yy in (-dp*.22,dp*.22):
                b(s*(w/2+.02),yy,z,.08,1.0,1.6,wind,0,e);b(s*(w/2+.05),yy-.75,z,.07,.4,1.6,shutter,0,e)
        for k in range(bays): b(-w/2+bw*(k+.5),dp/2+.02,z,bw*.4,.08,1.5,wind,0,e)
    if corner or R()<.2:
        for s in (-1,1): b(0,s*(dp/2-.1),Ht+.45,w,.18,.9,wall,0,e);b(s*(w/2-.1),0,Ht+.45,.18,dp,.9,wall,0,e)
        b(0,0,Ht+.95,w+.1,.3,.12,white,0,e) if False else None
        for k in range(int(w/.7)): cyl((-w/2+.35+k*.7,-dp/2+.1,Ht+1.15),.1,.55,white,e,seg=6)
        b(0,-dp/2+.1,Ht+1.48,w,.3,.14,white,0,e);cyl((w*.2,dp*.15,Ht+1.0),.75,1.6,steel,e,seg=10)
    else:
        gable(e,w+.3,dp+.5,Ht,round(U(1.8,2.6),1),pick(tile))
        b(0,0,Ht+2.3,w+.3,.3,.12,white,0,e) if False else None
        if R()<.4: b(w*.22,dp*.2,Ht+1.6,.6,.6,1.4,wall,0,e)
    if R()<.3: rod((w*.3,-dp/2-.1,4.6),(w*.3,-dp/2-1.4,5.5),.04,wood,e);flag(w*.3-.6,-dp/2-1.4,5.45,1.2,e,False)
house=grouped(house)
def row(x0,x1,y,rz,dp=9):
    x=x0
    while x<x1-4:
        w=min(U(4.6,7.4),x1-x)
        end=x+w>=x1-4 or x==x0
        house(x+w/2,y,w-.08,dp+U(-.6,.6),random.randint(2,4),rz,end);x+=w
def col_(y0,y1,x,rz,dp=9):
    y=y0
    while y<y1-4:
        w=min(U(4.6,7.4),y1-y);house(x,y+w/2,w-.08,dp,random.randint(2,4),rz,y==y0 or y+w>=y1-4);y+=w
# 4 dãy phố quanh sân trong
for x0,x1 in [(-138,-104),(-96,-66)]:
    row(x0,x1,13,PI);row(x0,x1,-16,0);row(x0,x1,-36,PI);row(x0,x1,-64,0);row(x0,x1,-84,PI);row(x0,x1,-110,0)
for y,hh in [(-1.5,11),(-50,11),(-97,11)]:
    roadseg([(-160,y-(0)),(-62,y)],6,.04,False,True)
    for x in range(-136,-70,7):
        if R()<.6: trada(x+U(-1,1),y+pick([-6.1,6.1]),R()<.7)
        if R()<.5: tree(x+3,y+pick([-5.0,5.0]),U(.9,1.25))
        for k in range(random.randint(0,3)): scooter(x+k*.8+U(-.2,.2),y+pick([-4.8,4.8]),H+U(-.15,.15))
        pass
for x,y in [(-63,6),(-63,-30),(-63,-72),(-102,8),(-63,19)]: cart(x,y)
for y in (-12,-24,-44,-68,-92): trada(-61.5,y,True)
for y in range(-95,20,6):
    for k in range(3):
        if R()<.45: scooter(-60.6,y+k*.9,U(-.15,.15))
# dây cờ hoa ngang phố
def flagstring(a_,c_,z):
    a_=Vector((*a_,z));c_=Vector((*c_,z));d_=c_-a_;n=int(d_.length/1.0);prev=a_
    an=math.atan2(d_.y,d_.x)
    for i in range(1,n+1):
        t=i/n;p=a_+d_*t;p.z-=math.sin(t*PI)*1.1;rod(tuple(prev),tuple(p),.025,black);flag(p.x,p.y,p.z-.02,.62,None,False,an);prev=p
    for q in (a_,c_): cyl((q.x,q.y,z/2),.16,z,concrete,seg=7)
for y in (-84,-58,-32,-6,14): flagstring((-59.6,y),(-38.6,y),7.2)
for y in range(-104,24,13): lamppost(-38.6,y);lamppost(-59.5,y+6)
for y in range(-108,20,8): tree(-49,y,U(.6,.8),'g' if y%3 else 'r');tree(-38.3,y+4,U(.8,1.0));tree(-59.6,y+1,U(.8,1.0))
# ================= ĐÔ THỊ PHÍA SAU =================
def mety(x):
    best=min((catmull(MET,k/100) for k in range(101)),key=lambda p:abs(p.x-x));return best.y
bm_=[walls[3],walls[4],white,mat('bld_rose',0xd9a58c,.8),mat('bld_grey',0xc9cdd2,.7),walls[1]]
cache={x:mety(x) for x in range(-205,151,5)}
for gx_ in range(-198,136,13):
    for gy_ in range(8,200,13):
        x,y=gx_+U(-1.5,1.5),gy_+U(-1.5,1.5);my=cache[min(cache,key=lambda k:abs(k-x))]
        west=x<-146 and y>33
        if not (west or y>max(my+16,118 if x>-30 else 0)) or (x>-49 and x<-31) or (x>40 and y<136): continue
        if x>118 and y<200: continue
        _N[0]+=1;CUR[0]='bld%d'%_N[0]
        w,dp=U(7,10.5),U(7,10.5);hh=U(7,16)+(U(8,20) if R()<.1 else 0);m=pick(bm_)
        b(x,y,hh/2,w,dp,hh,m);b(x,y,hh+.3,w+.5,dp+.5,.5,pick(tile) if R()<.45 else stone)
        for k in range(1,int(hh/3.1)):
            b(x,y-dp/2-.03,k*3.1,w*.82,.08,1.35,wind if R()<.85 else lit);b(x-w/2-.03,y,k*3.1,.08,dp*.82,1.35,wind)
        for j in range(int(w/2.2)): b(x-w/2+1.3+j*2.2,y-dp/2-.06,hh/2,.16,.1,hh*.86,m)
        if R()<.4: b(x+U(-2,2),y+U(-2,2),hh+1.3,2.2,2.2,1.6,concrete)
        if R()<.5: tree(x+6.4,y+U(-4,4),U(.9,1.2))

CUR[0]=None
