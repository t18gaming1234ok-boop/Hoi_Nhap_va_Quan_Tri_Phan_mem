
# ================= CÔNG VIÊN, HỒ, KHU VUI CHƠI =================
def path_(P,w=2.6):
    for a_,c_ in zip(P,P[1:]): wallseg(a_,c_,.1,pave,w,.04)
ring_=lambda P,k: [((x-sum(p[0] for p in P)/len(P))*k+sum(p[0] for p in P)/len(P),(y-sum(p[1] for p in P)/len(P))*k+sum(p[1] for p in P)/len(P)) for x,y in P]
r1=ring_(LAKE,1.17);path_(r1+r1[:1]);path_([(2,34),(30,31),(52,25),(78,19),(92,24),(104,46),(115,72),(122,98),(122,130)]);path_([(78,19),(82,48),(84,70),(90,92)])
# cầu đỏ
A0,A1=Vector((22,54)),Vector((74,60))
def bpt(t,off):
    d_=A1-A0;n=Vector((-d_.y,d_.x)).normalized();q=A0+d_*t+n*(off+math.sin(t*PI)*3.0);return Vector((q.x,q.y,.5+math.sin(t*PI)*3.6))
N=30
for i in range(N):
    for off,h_,th,m in [(0,0,None,deck),(-1.9,1.25,.13,red),(1.9,1.25,.13,red),(-1.9,.6,.08,red),(1.9,.6,.08,red),(-1.9,-.1,.2,red),(1.9,-.1,.2,red)]:
        u=bpt(i/N,off);v=bpt((i+1)/N,off);u.z+=h_;v.z+=h_
        if th: rod(tuple(u),tuple(v),th,m)
        else:
            d_=v-u;o=b((u.x+v.x)/2,(u.y+v.y)/2,(u.z+v.z)/2,d_.length+.08,3.9,.22,m,math.atan2(d_.y,d_.x));o.rotation_euler.y=-math.asin(d_.z/d_.length)
    for off in (-1.9,1.9):
        u=bpt(i/N,off);rod((u.x,u.y,u.z-.1),(u.x,u.y,u.z+1.45),.12,red)
        if i%4==2: rod((u.x,u.y,.05),(u.x,u.y,u.z),.24,red)
def pavilion(x,y,r=4):
    cyl((x,y,.4),r+1,.7,stone,seg=8);cyl((x,y,.82),r+.4,.16,deck,seg=8)
    for i in range(8):
        a_=i*PI/4+PI/8;px,py=x+math.cos(a_)*r*.86,y+math.sin(a_)*r*.86;cyl((px,py,2.5),.17,3.4,red,seg=8)
    cyl((x,y,4.45),r*1.35,.9,tile[1],r2=r*.6,seg=8);cyl((x,y,5.2),r*.68,.9,red,seg=8);cyl((x,y,6.0),r*.95,.8,tile[0],r2=r*.28,seg=8);cyl((x,y,6.9),r*.3,1.1,tile[1],r2=.05,seg=8);ball((x,y,7.6),.3,gold)
    for i in range(8): a_=i*PI/4+PI/8;rod((x+math.cos(a_)*r*1.3,y+math.sin(a_)*r*1.3,4.05),(x+math.cos(a_)*r*1.55,y+math.sin(a_)*r*1.55,4.7),.13,tile[2])
pavilion(79,61,4.2);pavilion(18,101,3)
for i in range(420):
    x,y=U(44,77),U(34,59)
    if not inpoly(x,y,POND): continue
    cyl((x,y,.24+U(0,.06)),U(.35,.95),.04,leafL,seg=9)
    if R()<.16: cyl((x+.2,y,.55),.04,.5,leafL,seg=5);cyl((x+.2,y,.92),.1,.36,pink,r2=.3,seg=7);ball((x+.2,y,1.1),.1,yellow)
# đu quay
FX,FY,FZ,FR=106,95,27,23
cyl((FX,FY,.5),13,.9,stone,seg=32)
for sy in (-3.4,3.4):
    for sx in (-12,12): rod((FX+sx,FY+sy,.9),(FX,FY+sy*.55,FZ),.55,white)
    rod((FX-6,FY+sy*.8,13.8),(FX+6,FY+sy*.8,13.8),.25,white)
rod((FX,FY-3,FZ),(FX,FY+3,FZ),.8,steel)
wheel=dyn('WEB_FERRIS_ROTATOR',(FX,FY,FZ))
for sy in (-1.3,1.3):
    for rr,th,m in ((FR,.28,white),(FR*.86,.16,gold),(2.2,.4,steel)):
        P=[(math.cos(a_)*rr,sy,math.sin(a_)*rr) for a_ in np.linspace(0,2*PI,49)]
        for u,v in zip(P,P[1:]): rod(u,v,th,m,wheel)
    for i in range(24):
        a_=i*PI/12;rod((0,sy,0),(math.cos(a_)*FR,sy,math.sin(a_)*FR),.11,steel,wheel)
        rod((math.cos(a_)*FR*.86,sy,math.sin(a_)*FR*.86),(math.cos(a_+PI/24)*FR,sy,math.sin(a_+PI/24)*FR),.07,white,wheel)
cyl((0,0,0),2.4,3.4,gold,wheel,seg=20,rot=(H,0,0))
for i in range(24):
    a_=i*PI/12;cab=dyn('WEB_FERRIS_CABIN_%02d'%i,(math.cos(a_)*FR,0,math.sin(a_)*FR),0,wheel)
    cm=[pred,white,pblue,yellow][i%4]
    rod((0,-1.4,0),(0,1.4,0),.12,steel,cab);rod((0,0,0),(0,0,-.9),.09,steel,cab)
    bb(0,0,-1.95,2.5,2.2,2.0,cm,0,cab,.55);b(0,0,-1.75,2.54,1.9,.95,winb,0,cab);b(0,0,-1.75,1.9,2.24,.95,winb,0,cab)
    ball((0,-1.15,-2.75),.14,warm,cab)
bb(FX,FY-11,1.7,4,3,2.4,walls[3],0,None,.2);cyl((FX,FY-11,3.5),3,1.2,pred,r2=.2,seg=8)
# tàu lượn
CO=[(88,104),(94,120),(108,126),(118,114),(112,104),(98,112),(90,126),(102,138),(120,134),(123,120),(116,100)]
def cz(t): return 6+5*math.sin(t*PI*6)+3*math.sin(t*PI*2)
def cpt(t):
    n=len(CO);s=int(t*n)%n;f=t*n-int(t*n)
    p0,p1,p2,p3=[Vector(CO[(s+k-1)%n]) for k in range(4)]
    q=.5*((2*p1)+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f**3);return Vector((q.x,q.y,max(1.5,cz(t))))
prev=cpt(0)
for i in range(1,221):
    p=cpt((i%220)/220);d_=p-prev;n=Vector((-d_.y,d_.x,0)).normalized()*.55
    rod(tuple(prev+n),tuple(p+n),.16,red);rod(tuple(prev-n),tuple(p-n),.16,red);rod(tuple(prev+n),tuple(prev-n),.08,yellow)
    if i%6==0: rod((p.x,p.y,0),(p.x,p.y,p.z-.2),.18,white)
    prev=p
for x,y,r,m in [(90,76,5,pred),(122,110,3.6,pblue),(84,93,3.8,yellow),(96,62,3,pred)]:
    cyl((x,y,.4),r,.6,white,seg=16)
    for i in range(10): a_=i*PI/5;px,py=x+math.cos(a_)*r*.8,y+math.sin(a_)*r*.8;cyl((px,py,2),.07,2.8,gold,seg=6);bb(px,py,1.5,.4,1.0,.6,pick([pred,pblue,mint,white]),a_,None,.15)
    cyl((x,y,4.3),r*1.15,1.8,m,r2=.3,seg=16);cyl((x,y,3.3),r*1.17,.35,white,seg=16);ball((x,y,5.4),.35,gold)
for i in range(16):
    x,y=U(80,100),U(64,100)
    if inpoly(x,y,ring_(LAKE,1.2)) or math.hypot(x-FX,y-FY)<15: continue
    bb(x,y,1.2,2.2,1.8,2.2,pick(walls),0,None,.1);box((x,y-1.2,2.5),(2.6,1.2,.1),pick([pred,pblue,yellow]),None,0,0,1,(.3,0,0))
# mảng xanh lấp đất trống
LAWNS=[[(-35,36),(-6,36),(6,46),(2,62),(-12,78),(-34,78)],[(34,-22),(52,-21),(64,-10),(62,3),(50,12),(34,20)],[(64,12),(82,8),(96,22),(104,44),(90,30),(72,16)],[(-35,-20),(-28,-20),(-28,-3),(-35,-3)],[(-36,28),(-30,24),(-22,27),(-30,29)]]
for P in LAWNS:
    poly(P,0,.09,grass);xs=[p[0] for p in P];ys=[p[1] for p in P];k=0;tries=0
    area_=(max(xs)-min(xs))*(max(ys)-min(ys));placed_=[]
    while k<int(area_/26) and tries<900:
        tries+=1;x,y=U(min(xs),max(xs)),U(min(ys),max(ys))
        if not inpoly(x,y,P) or any(math.hypot(x-u,y-v)<3 for u,v in placed_): continue
        placed_.append((x,y));tree(x,y,U(.75,1.3));k+=1
    for i in range(int(area_/14)):
        x,y=U(min(xs),max(xs)),U(min(ys),max(ys))
        if inpoly(x,y,P): put(blobmesh(i%4),pick(leafG+leafR[:1]+leafP[:1]),(x,y,.4),None,U(0,6),sc=(U(.4,.8),)*2+(.45,))
# dãy kiốt & bãi xe phía bắc công viên
for x in range(-34,0,8):
    bb(x,86,1.6,5.4,4,3.0,pick(walls),0,None,.15);box((x,83.6,2.9),(5.6,1.8,.14),pick(awn),None,0,0,1,(.25,0,0));trada(x+1,81.5,True)
# ================= BÃI BIỂN =================
def cabana(x,y):
    cyl((x,y,1.3),.09,2.6,wood,seg=6);cyl((x,y,2.75),1.9,.8,thatch,r2=.08,seg=10)
    for s in (-.8,.8):
        b(x+s,y-.6,.45,.7,1.7,.14,white);b(x+s,y+.28,.75,.7,.12,.7,pick([white,pblue,pred]))
def sandx(y): 
    for (x1,y1),(x2,y2) in zip(COAST,COAST[1:]):
        if y1<=y<=y2: return x1+(x2-x1)*(y-y1)/(y2-y1+1e-6)
    return 135
for y in range(-12,60,6):
    for k in range(2):
        x=sandx(y)-5-k*6+U(-1,1)
        if not (abs(y-8)<4): cabana(x,y+U(-1,1))
for y in range(96,150,7): cabana(sandx(y)-5,y)
for y in range(-20,150,3):
    if R()<.55: person(sandx(y)-U(1,10),y+U(-1,1),.02)
bw=[(56,-28),(68,-19),(80,-6),(91,10),(100,28),(110,48),(122,74),(129,96),(131,122),(128,148)]
for a_,c_ in zip(bw,bw[1:]): wallseg(a_,c_,.25,deck,3.2,.05)
def pier(a_,c_,w=3.6,z=.3,rail=True):
    cx,cy,L,an=(a_[0]+c_[0])/2,(a_[1]+c_[1])/2,math.dist(a_,c_),math.atan2(c_[1]-a_[1],c_[0]-a_[0])
    b(cx,cy,z,L,w,.35,deck,an)
    for i in range(int(L/3)+1):
        t=-L/2+i*3
        for s in (-w/2+.15,w/2-.15):
            x=cx+math.cos(an)*t-math.sin(an)*s;y=cy+math.sin(an)*t+math.cos(an)*s;cyl((x,y,(z-3.4)/2),.18,z+3.4,wood,seg=6)
            if rail: b(x,y,z+.7,.1,.1,1.1,wood)
    if rail:
        for s in (-w/2+.15,w/2-.15): b(cx-math.sin(an)*s,cy+math.cos(an)*s,z+1.2,L,.1,.1,wood,an)
pier((86,4),(130,-6),4);b(131,-6.2,.3,7,9,.35,deck,-.22);cabana(131,-5)
for x,y in [(96,34),(108,62)]:
    sx=sandx(y)-9;b(sx,y,2.6,2.2,2.2,.2,wood)
    for dx in (-.9,.9):
        for dy in (-.9,.9): rod((sx+dx*1.4,y+dy*1.4,0),(sx+dx,y+dy,2.6),.1,wood);rod((sx+dx,y+dy,2.6),(sx+dx,y+dy,4.2),.07,wood)
    cyl((sx,y,4.5),1.9,.7,pred,r2=.2,seg=4)
for s in (-6,6): cyl((74+s*.55,-15+s*.3,1.2),.08,2.4,wood,seg=6)
for i in range(12): b(70.7+i*.6,-16.8+i*.33,1.9,.05,.05,.9,white)
for y in range(-18,150,7):
    x=sandx(y)-U(14,18)
    if y<20 or y>60: palm(x,y+U(-1,1),U(5,7.5))
# ================= BẾN DU THUYỀN =================
def hull(bm):
    prev=None
    for x,w,h in [(-3,.82,0),(-2,1,0),(0,1.05,.02),(1.8,.85,.1),(3,.45,.22),(3.9,.02,.36)]:
        ring=[bm.verts.new((x,y,z)) for y,z in [(-w,.55+h),(-w*.78,-.25),(0,-.45+h),(w*.78,-.25),(w,.55+h)]]
        if prev:
            for k in range(5): bm.faces.new((prev[k],ring[k],ring[(k+1)%5],prev[(k+1)%5]))
        else: bm.faces.new(ring[::-1])
        prev=ring
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
def yacht(x,y,rz,s=1,parent=None,z=-2.2,sail=False):
    e=parent or grp(x,y,rz,z)
    put(mk('hull',hull),white,(0,0,0),e,0,sc=(s,s,s));b(0,0,.57*s,5.4*s,1.75*s,.06*s,deck,0,e);b(-.4*s,0,.2*s,5*s,2.12*s,.12*s,navy,0,e)
    if sail:
        rod((0,0,.5*s),(0,0,8*s),.09*s,steel,e)
        def f(bm): bm.faces.new([bm.verts.new(v) for v in [(.15,0,1.2),(3.0,0,1.2),(.1,0,7.6)]]);bm.faces.new([bm.verts.new(v) for v in [(-.15,0,1.4),(-2.6,0,1.4),(-.1,0,6.8)]])
        put(mk('sail',f),white,(0,0,0),e,0,sc=(s,s,s))
    else:
        bb(-.6*s,0,1.05*s,3.2*s,1.55*s,.85*s,white,0,e,.3*s);b(-.45*s,0,1.15*s,3.0*s,1.6*s,.32*s,wind,0,e)
        bb(-1.0*s,0,1.75*s,1.8*s,1.3*s,.55*s,white,0,e,.2*s);b(-.85*s,0,1.82*s,1.7*s,1.34*s,.22*s,wind,0,e)
        rod((-1.4*s,0,2.0*s),(-1.7*s,0,3.1*s),.06*s,steel,e)
pier((-26,-45),(42,-45),3.2,-1.5,False);pier((-28,-62),(28,-62),3,-1.5,False)
for x in (-16,6,30): pier((x,-34),(x,-45),3,-1.5,False)
pier((6,-45),(6,-62),3,-1.5,False)
for i,x in enumerate(range(-23,42,7)):
    yacht(x,-49.5 if i%2 else -50.5,-H+U(-.05,.05),U(1.0,1.35))
    yacht(x+2,-40,H,U(.6,.9))
for i,x in enumerate(range(-24,28,8)):
    yacht(x,-67,-H,U(.9,1.5),sail=i%2==0)
pier((55,-34),(52,-72),4.5,-.9);b(52,-74,-.9,9,7,.35,deck)
for i in range(8): y=-36-i*5.2;x=55-(3*i*5.2/38);flagpole(x+1.6,y,7,2.2,-.7)
for x in range(-34,40,9): flagpole(x,-32.6,7,2.0)
for x in range(-31,52,7): palm(x+3,-30.6,U(4.5,6))
for x,y,rz,s in [(-50,-92,.3,1.2),(20,-104,2.6,1.6),(70,-96,.9,1.0),(150,8,2.0,1.4),(176,70,-2.2,1.8),(160,120,1.3,1.0),(96,-112,.2,1.5)]:
    yacht(x,y,rz,s,sail=R()<.4)
    for i in range(14): b(x-math.cos(rz)*(4*s+i*1.1),y-math.sin(rz)*(4*s+i*1.1),-2.27,1.0,.2+i*.14,.03,white,rz)
# ================= NGƯỜI, XE, CÂY =================
for i in range(280):
    x,y=pick([(U(-35,55),U(-32.9,-31)),(U(-30,34),U(-23,-19)),(U(-60,-38),U(-100,22)),(U(-30,32),U(-14,-6)),(U(78,122),U(62,92))])
    if -55<x<-43 or math.hypot(x-rx,y-ry)<12.5: continue
    person(x,y,.1)
for x,y,rz in [(-43.6,-90,H),(-43.6,-62,H),(-46.8,-8,H),(-51.2,-20,-H),(-54.4,-74,-H),(-51.2,-100,-H),(-25,-25.5,0),(6,-28.8,PI),(30,-25.5,0),(-90,31.5,0),(-120,28,PI),(-100,73,-.62),(-42,80,H),(28,28,-.1),(58,11,-.9)]:
    car(x,y,rz,bus=R()<.15)
for i in range(70):
    y=U(-110,20);x=pick([-43.2,-46.9,-51.0,-54.6]);scooter(x,y,H if x>-49 else -H)
    person(x,y,.35)
placed=0
while placed<300:
    x,y=U(-28,126),U(20,150)
    if not inpoly(x,y,PARK) or inpoly(x,y,ring_(LAKE,1.24)) or inpoly(x,y,ring_(POND,1.2)) or math.hypot(x-FX,y-FY)<14 or (84<x<126 and 100<y<142) or y>(100+(x*.18 if x>0 else x*.4)) and x<70 or x>sandx(y)-19 or (-24<x<34 and y<34): continue
    tree(x,y,U(.8,1.45));placed+=1
for x in range(-28,36,5): tree(x+U(-1,1),35.5,U(.9,1.2),'r' if x%3 else 'g');tree(x,28.6 if x<-6 else 36+U(4,9),U(.8,1.1))
for y in range(46,190,9): tree(-48,y,1.0);tree(-34,y+3,1.1,'p' if y%2 else 'g')
for x in range(-190,-70,9): tree(x,39+max(0,(-62-x))*.72,1.0);tree(x,18-( -62-x)*.06,.9)
# ================= ĐỐI TƯỢNG CHUYỂN ĐỘNG =================
for i,(x,y,rz) in enumerate([(-45.2,-70,H),(-45.2,-30,H),(-45.2,10,H),(-52.8,0,-H),(-52.8,-55,-H),(-52.8,-90,-H)]):
    e=dyn('WEB_TRAFFIC_EV_%02d'%i,(x,y,.06),rz);car(0,0,0,[metro,white,pred,pblue,white,black][i],e,bus=i==2)
for i in range(3):
    a_=i*2.09;e=dyn('WEB_TRAFFIC_RND_%02d'%i,(-56+math.cos(a_)*11.4,32+math.sin(a_)*11.4,.06),a_+H);car(0,0,0,[white,mint,pred][i],e)
for i,(x,y) in enumerate([(100,-74),(150,-52)]):
    e=dyn('WEB_BAY_BOAT_%02d'%i,(x,y,-2.26),0 if i==0 else PI);yacht(0,0,0,2.1,e)
    for k in range(10): b(-8-k*1.3,0,.0,1.2,.5+k*.3,.04,white,0,e)
def gull(e):
    def f(bm):
        for s in (-1,1):
            bm.faces.new([bm.verts.new(v) for v in [(.35,0,0),(-.25,0,0),(-.2,s*.8,.3),(.1,s*.8,.3)]][::s])
            bm.faces.new([bm.verts.new(v) for v in [(.1,s*.8,.3),(-.2,s*.8,.3),(-.35,s*1.7,.05)]][::s])
    put(mk('gull',f),white,(0,0,0),e,0,sc=(1.3,1.3,1.3));ball((0,0,0),1,white,e,(.6,.16,.16))
for i,(cx_,cy_,z0) in enumerate([(30,-32,22),(52,-18,26),(88,18,28),(-14,4,48),(42,62,20),(112,86,42)]): gull(dyn('WEB_SEAGULL_%02d'%i,(cx_+20,cy_,z0)))
