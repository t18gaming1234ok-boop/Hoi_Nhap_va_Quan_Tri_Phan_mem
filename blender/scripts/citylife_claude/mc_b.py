
# ================= ĐỊA HÌNH =================
COAST=[(55,-34),(62,-30),(74,-25),(88,-13),(101,1),(111,19),(119,40),(131,63),(141,90),(143,118),(139,150),(137,205)]
LAND=[(-205,-125),(-36,-125),(-36,-34)]+COAST+[(-205,205)]
b(0,30,-5.4,900,900,.4,sea)
poly(LAND,-4.8,0,ground)
BEACH=COAST+[(123,205),(125,150),(129,120),(126,95),(116,72),(103,46),(93,24),(81,4),(63,-16),(48,-30),(42,-34)]
poly(BEACH,-.1,.05,sand)
off=[(x+(9 if y>-28 else 3),y-(4 if y<20 else 0)) for x,y in COAST[1:]]
poly(COAST[1:]+off[::-1],-2.6,-2.27,shallow)
# kè đá
for a_,c in zip(LAND[:5],LAND[1:5]): wallseg(a_,c,.5,stone,.9,-.3)
for a_,c in zip(COAST,COAST[1:]): wallseg(a_,c,.12,white,1.4,-2.3)
# công viên
PARK=[(-24,38),(2,34),(40,30),(74,14),(92,22),(104,46),(117,72),(126,96),(128,122),(124,156),(60,104),(10,92),(-20,62)]
poly(PARK,0,.06,grass)
LAKE=smooth([(4,58),(12,46),(28,44),(40,52),(54,66),(66,72),(78,84),(72,96),(54,97),(36,90),(20,86),(8,74)])
POND=smooth([(32,38),(48,32),(66,36),(78,46),(72,58),(58,62),(44,54),(34,48)])
for P in (LAKE,POND):
    cx=sum(p[0] for p in P)/len(P);cy=sum(p[1] for p in P)/len(P)
    poly([(cx+(x-cx)*1.07,cy+(y-cy)*1.07) for x,y in P],0,.14,stone);poly(P,.05,.2,lake)
# ================= ĐƯỜNG =================
def roadseg(P,w,z=.03,center=True,side=True):
    for a_,c in zip(P,P[1:]):
        ROADS.append((a_,c,w))
        cx,cy,L,an=(a_[0]+c[0])/2,(a_[1]+c[1])/2,math.dist(a_,c),math.atan2(c[1]-a_[1],c[0]-a_[0])
        b(cx,cy,z,L+w*.25,w,.08,road,an)
        if side:
            for s in (-1,1): b(cx-math.sin(an)*s*(w/2+1.2),cy+math.cos(an)*s*(w/2+1.2),z+.04,L,2.4,.16,pave,an)
        if center:
            for i in range(int(L/6)):
                t=-L/2+3+i*6;b(cx+math.cos(an)*t,cy+math.sin(an)*t,z+.05,2.6,.18,.02,paint,an)
def zebra(x,y,w,along):
    for i in range(int(w/1.1)):
        t=-w/2+.55+i*1.1
        if along=='x': b(x,y+t,.1,3.2,.55,.02,paint)
        else: b(x+t,y,.1,.55,3.2,.02,paint)
# đại lộ Tây: dải phân cách, hai chiều
roadseg([(-45.2,-118),(-45.2,28)],6.4,side=False);roadseg([(-52.8,-118),(-52.8,24)],6.4,side=False)
b(-49,-47,.14,1.2,140,.22,grass2)
for s in (-39.8,-58.2): b(s,-47,.1,3.4,140,.16,pave)
roadseg([(-50,42),(-50,24)],7,side=False)
# vòng xuyến
for i in range(40):
    a_=i*PI/20;c=(i+1)*PI/20
    roadseg([(-56+math.cos(a_)*12,32+math.sin(a_)*12),(-56+math.cos(c)*12,32+math.sin(c)*12)],7.4,.05,False,False)
cyl((-56,32,.2),7.4,.3,stone,seg=40);cyl((-56,32,.42),6.6,.2,grass,seg=40);cyl((-56,32,.55),3.2,.2,stone,seg=32);cyl((-56,32,.7),2.7,.12,lake,seg=32)
cyl((-56,32,3.2),.45,5,white,r2=.25,seg=10);ball((-56,32,6),.6,gold)
for i in range(16): a_=i*PI/8;tree(-56+math.cos(a_)*5,32+math.sin(a_)*5,.45,'r' if i%2 else 'p')
roadseg([(-66,32),(-105,30),(-150,26),(-200,24)],11);roadseg([(-62,41),(-88,62),(-118,86),(-160,116),(-200,142)],11)
roadseg([(-52,43),(-44,66),(-40,100),(-40,150),(-42,200)],9);roadseg([(-44,33),(-24,31),(2,29),(26,26),(52,18),(66,6),(68,-10),(56,-22)],7)
roadseg([(-45,-27),(-20,-27),(14,-27),(40,-27),(56,-22)],7.4)
for x,y,w,al in [(-49,-27,13,'x'),(-49,-70,13,'x'),(-49,16,13,'x'),(-10,-27,7,'x'),(22,-27,7,'x'),(-71,32,10,'x'),(-50,46,8,'y'),(-41,31,7,'x')]: zebra(x,y,w,al)
# quảng trường ven biển + lan can
b(10,-32.4,.1,93,3.2,.2,pave)
for i in range(62): x=-35+i*1.45;b(x,-33.7,.75,.08,.08,1.1,steel)
b(9.5,-33.7,1.3,90,.1,.08,steel)
# ================= LÕI CAMPUS =================
b(-2,3,.05,70,52,.1,pave)
for x0,y0,w,h in [(-31,20,12,10),(24,17,9,12),(-32,-16,11,9),(30,-14,8,11),(-4,23,12,4)]:
    bb(x0,y0,.25,w,h,.3,stone,bv=.1);bb(x0,y0,.45,w-.6,h-.6,.14,grass,bv=.04)
    for i in range(int(w*h/14)): tree(x0+U(-w/2+1,w/2-1),y0+U(-h/2+1,h/2-1),U(.65,.95),z=.45)
def floors_box(x,y,z,w,dp,n,fh,g,litp=.3,step=1.6,rz=0):
    """khối kính từng tầng: sàn trắng, ô kính sáng ngẫu nhiên, đố đứng"""
    e=grp(x,y,rz,z)
    for i in range(n):
        zz=i*fh
        bb(0,0,zz+fh/2,w-.3,dp-.3,fh-.18,g,0,e,.05);b(0,0,zz+fh,w,dp,.18,white,0,e)
        for ax,ln,off in (('x',w,dp/2-.12),('y',dp,w/2-.12)):
            for sg in (-1,1):
                for k in range(int(ln/step)):
                    a_=-ln/2+step*(k+.5)
                    if R()<litp:
                        if ax=='x': b(a_,sg*off,zz+fh*.48,step*.82,.08,fh*.68,lit,0,e)
                        else: b(sg*off,a_,zz+fh*.48,.08,step*.82,fh*.68,lit,0,e)
    for ax,ln,off in (('x',w,dp/2),('y',dp,w/2)):
        for sg in (-1,1):
            for k in range(int(ln/step)+1):
                a_=-ln/2+min(ln,step*k)
                if ax=='x': b(a_,sg*off,n*fh/2,.09,.12,n*fh,steel,0,e)
                else: b(sg*off,a_,n*fh/2,.12,.09,n*fh,steel,0,e)
    return e
# --- tháp trụ sở: bệ 3 tầng, thân vát góc, vây trắng chéo, vương miện ---
tx,ty=-14,4
floors_box(tx,ty,0,22,17,3,2.0,towerg,.75,1.5);bb(tx,ty,6.25,23,18,.45,white,bv=.18)
for s in (-1,1):
    bb(tx+s*8.6,ty,6.65,4,15,.3,grass,bv=.08)
    for i in range(5): tree(tx+s*8.8,ty-5.6+i*2.8,.4,z=6.7)
def chamf(w,dp,c): return [(-w/2+c,-dp/2),(w/2-c,-dp/2),(w/2,-dp/2+c),(w/2,dp/2-c),(w/2-c,dp/2),(-w/2+c,dp/2),(-w/2,dp/2-c),(-w/2,-dp/2+c)]
def prism(x,y,z0,z1,pts,m): return poly([(x+px,y+py) for px,py in pts],z0,z1,m)
FH=1.32;N=19;base=6.5
for i in range(N):
    z=base+i*FH;k=1-.06*(i/N)
    pts=chamf(13.6*k,11*k,2.3)
    prism(tx,ty,z,z+FH-.14,pts,towerg if i%6 else towerg2);prism(tx,ty,z+FH-.14,z+FH,chamf(13.9*k,11.3*k,2.4),white)
    for (ax,ay),(cx_,cy_) in zip(pts,pts[1:]+pts[:1]):
        L=math.hypot(cx_-ax,cy_-ay);an=math.atan2(cy_-ay,cx_-ax);nm=int(L/1.15)
        for j in range(nm):
            t=(j+.5)/nm;px=ax+(cx_-ax)*t;py=ay+(cy_-ay)*t
            b(tx+px,ty+py,z+FH/2,.07,.07,FH,steel)
            if R()<.16: b(tx+px,ty+py,z+FH*.46,L/nm*.85,.05,FH*.66,lit,an)
top=base+N*FH
for sx in (-1,1):
    for sy in (-1,1):
        rod((tx+sx*7.6,ty+sy*3.4,base),(tx+sx*5.2,ty+sy*5.6,top+2.2),.3,white);rod((tx+sx*4.6,ty+sy*6.0,base),(tx+sx*7.0,ty+sy*3.0,top*.62),.22,white)
prism(tx,ty,top,top+2.4,chamf(12,9.6,2.2),towerg2);prism(tx,ty,top+2.4,top+2.8,chamf(13,10.6,2.4),white)
bb(tx,ty,top+3.5,6,5,1.4,white,bv=.3);bb(tx,ty,top+4.35,4.2,3.4,.3,dsteel,bv=.08);cyl((tx+1,ty,top+6.4),.08,4,steel,seg=6);ball((tx+1,ty,top+8.5),.22,pred)
txt('TT GROUP',(tx,ty-5.0,top+1.15),1.55,gold);txt('TT GROUP',(tx,ty+5.0,top+1.15),1.55,gold,PI)
bb(tx,ty-10.4,2.9,9,4,.35,white,bv=.12);txt('TT GROUP HEADQUARTERS',(tx,ty-12.45,2.95),.55,gold)
for s in (-4,4): cyl((tx+s,ty-12,1.4),.12,2.8,gold,seg=8)
# --- hai khối giữa tầng ---
def midrise(x,y,w,dp,n,name=None):
    floors_box(x,y,0,w,dp,n,1.75,winb,.45,1.5);z=n*1.75
    bb(x,y,z+.25,w+.8,dp+.8,.4,white,bv=.15)
    for s in (-1,1): bb(x,y+s*(dp/2-.7),z+.6,w-1.4,1.0,.45,grass2,bv=.15)
    for i in range(3): bb(x-w/4+i*w/4,y,z+1.0,w/6,dp/3,1.1,concrete,bv=.15)
    for i in range(int(w/1.6)): tree(x-w/2+1+i*1.6,y-dp/2+.8,.22,z=z+.7)
    if name: txt(name,(x,y-dp/2-.45,z+.25),.75,pblue)
midrise(-31,8,11,15,5);midrise(9,16,17,10,6,'TRUNG TÂM Y TẾ')
b(7,10.85,7.2,2.8,.2,2.8,white);b(7,10.72,7.2,2.0,.1,.62,metro);b(7,10.71,7.2,.62,.1,2.0,metro)
# --- tổ hợp giải trí mái vòm kính ---
rx,ry=20,-4
cyl((rx,ry,.4),12.4,.6,stone,seg=56)
for k in range(2):
    z=.7+k*2.5
    cyl((rx,ry,z+1.15),10.2,2.2,towerg,seg=56);cyl((rx,ry,z+2.42),11.2,.36,white,seg=56)
    for i in range(56):
        a_=i*PI/28;b(rx+math.cos(a_)*10.25,ry+math.sin(a_)*10.25,z+1.15,.12,.12,2.2,white)
        if R()<.6: b(rx+math.cos(a_+PI/56)*10.22,ry+math.sin(a_+PI/56)*10.22,z+1.05,.06,1.0,1.8,lit,a_+PI/56)
def domemesh(bm):
    bmesh.ops.create_uvsphere(bm,u_segments=36,v_segments=18,radius=1)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<-.001],context='VERTS')
put(mk('dome',domemesh),dglass,(rx,ry,5.85),sc=(10.3,10.3,6.2))
for i in range(24):
    a_=i*PI/12;pts=[(rx+math.cos(a_)*10.36*math.cos(t),ry+math.sin(a_)*10.36*math.cos(t),5.85+6.25*math.sin(t)) for t in np.linspace(0,PI/2,9)]
    for p,q in zip(pts,pts[1:]): rod(p,q,.07,white)
for t in np.linspace(0,1.3,5):
    pts=[(rx+math.cos(a_)*10.36*math.cos(t),ry+math.sin(a_)*10.36*math.cos(t),5.85+6.25*math.sin(t)) for a_ in np.linspace(0,2*PI,37)]
    for p,q in zip(pts,pts[1:]): rod(p,q,.07,white)
cyl((rx,ry,12.2),1.4,.4,white,seg=20)
txt('PLAY ZONE',(rx,ry-11.3,2.9),1.0,gold)
def bridge_(a_,c,z):
    cx,cy,L,an=(a_[0]+c[0])/2,(a_[1]+c[1])/2,math.dist(a_,c),math.atan2(c[1]-a_[1],c[0]-a_[0])
    b(cx,cy,z,L,2.6,.3,white,an);b(cx,cy,z+1.2,L,2.3,2.0,glass,an);b(cx,cy,z+2.35,L,2.7,.25,white,an)
    for i in range(int(L/1.6)+1):
        t=-L/2+i*1.6
        for s in (-1.2,1.2): b(cx+math.cos(an)*t-math.sin(an)*s,cy+math.sin(an)*t+math.cos(an)*s,z+1.2,.12,.12,2.2,steel,an)
bridge_((-3,0),(10.5,-3),3.4);bridge_((13,11.5),(17,5),5.0)
# --- cổng bảo vệ ---
gx,gy=-2,-16
for s in (-4.6,4.6): bb(gx+s,gy,1.8,.8,1.4,3.6,white,bv=.15)
bb(gx,gy,3.9,12,4,.55,white,bv=.2);b(gx,gy,3.6,11,3.4,.1,warm);txt('TT GROUP · TECH CITY',(gx,gy-2.05,3.9),.55,navy)
floors_box(gx+8,gy+.3,0,4,3.2,1,2.6,towerg,.6,1.2);bb(gx+8,gy+.3,2.9,4.8,4,.3,dsteel,bv=.1)
b(gx-1.8,gy-1.4,1.05,3.8,.14,.14,pred);b(gx+1.8,gy-1.4,1.05,3.8,.14,.14,white)
for s in (-4.1,0,4.1): bb(gx+s,gy-1.4,.55,.45,.45,1.1,dsteel,bv=.1)
for x0,x1 in [(-36,-9),(12,34)]:
    n=int((x1-x0)/1.2)
    for i in range(n+1): b(x0+i*1.2,-20.5,.8,.09,.09,1.5,dsteel)
    b((x0+x1)/2,-20.5,1.45,x1-x0,.08,.08,dsteel);b((x0+x1)/2,-20.5,.25,x1-x0,.5,.5,stone)
    for i in range(int((x1-x0)/2.4)): ball((x0+1+i*2.4,-21.3,.45),.55,leafG[i%4])
for i in range(5): palm(-30+i*4.6,-22.6,5);palm(8+i*5,-22.6,5)
# quảng trường cờ
cyl((46,-27.5,.2),6,.3,stone,seg=32);cyl((46,-27.5,.42),4.4,.2,pave,seg=32)
for dx,hh in ((-2.6,11),(0,13),(2.6,11)): flagpole(46+dx,-27.5,hh,3.4)
for i in range(12): a_=i*PI/6;bb(46+math.cos(a_)*5.2,-27.5+math.sin(a_)*5.2,.6,1.0,.5,.4,grass2,a_+H,None,.1)
for x,y in [(-22,-8),(-8,-9),(4,-12),(-26,16),(27,7)]:
    cyl((x,y,.3),2.1,.4,stone,seg=28);cyl((x,y,.52),1.8,.1,lake,seg=28)
    for i in range(30): a_=i*.83;t=(i%10)/10;ball((x+math.cos(a_)*1.4*(1-t),y+math.sin(a_)*1.4*(1-t),.6+math.sin(t*PI*.8)*1.5),.09,white)
