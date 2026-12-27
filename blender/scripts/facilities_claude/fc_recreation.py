
# ============ 4. KHU VUI CHƠI 26 x 20 ============
def gchair(px,py,rz,c):
    e=grp(X(px),Y(py),rz)
    chair(X(px),Y(py),rz,black)
    box((0,-.3,1.05),(.52,.14,.95),black,e,rot=(.09,0,0),bev=.09,seg=3)
    for s in (-.19,.19): box((s,-.215,1.05),(.07,.03,.82),c,e,rot=(.09,0,0),bev=.012)
def a19_stage(px,py):
    e=grp(X(px),Y(py),.62)
    def octa(r,z,h,m): cyl((0,0,z),r,h,m,e,seg=8,rot=(0,0,PI/8))
    octa(2.75,.04,.02,nPur);octa(2.62,.18,.28,blk_g);octa(2.66,.33,.025,nBlue)
    for k in range(3): box((0,-2.55-k*.2,.24-k*.09),(1.5,.24,.08),blk_g,e);box((0,-2.67-k*.2,.25-k*.09),(1.5,.015,.03),nPur,e,bev=0)
    box((0,.1,1.1),(3.6,.8,.09),blk_g,e,bev=.03);box((0,-.31,1.09),(3.6,.02,.05),nPur,e,bev=0)
    for s in (-1.65,0,1.65): box((s,.15,.7),(.14,.7,.75),mesh_bk,e,bev=.03);box((s,-.21,.7),(.03,.012,.65),nBlue,e,bev=0)
    for s in (-.9,.9):
        mon(e,s,.3,1.145,'game',0,.92);keys(e,s-.08,-.08,1.16);headset(e,s+.55,.1,1.145)
        p=e.matrix_basis@Vector((s,-.6,0));gchair(p.x*17.5+1000,564-p.y*11.5,.62,nPur)
    for s in (-2.2,2.2):
        box((s,.55,1.25),(.55,.1,1.75),black,e,bev=.03);quad((s,.49,1.28),.44,1.6,S['neonart'],e)
        for dx in (-.26,.26): box((s+dx,.49,1.25),(.025,.015,1.72),nBlue if s<0 else nPur,e,bev=0)
def a20_arcade_row(px,py0,n,step):
    for i in range(n):
        e=grp(X(px),Y(py0+i*step),H);nm=[nPink,nBlue,nPur,nYel][i%4];art=[red,blue,purple_,teal][i%4]
        box((0,0,.55),(.76,.68,1.1),blk_g,e,bev=.03);box((0,.18,1.55),(.76,.34,.9),blk_g,e,bev=.03)
        s=grp(0,-.03,0,1.42,e);s.rotation_euler=(-.2,0,0);box((0,.01,0),(.66,.03,.52),black,s);quad((0,-.012,0),.58,.45,S[['game','neonart','vfx','burst'][i%4]],s)
        box((0,-.33,1.08),(.76,.36,.07),art,e,rot=(.2,0,0));rod((-.2,-.35,1.11),(-.2,-.37,1.22),.014,steel,e);ball((-.2,-.37,1.23),.038,red,e)
        for k in range(4): cyl((.04+k*.08,-.34,1.14),.026,.025,random.choice([nBlue,nPink,nYel,ledg]),e)
        box((0,-.02,2.06),(.74,.06,.2),art,e);quad((0,-.052,2.06),.68,.16,S['neonart'],e)
        box((0,-.345,.55),(.3,.01,.36),mesh_bk,e);[box((sx,-.355,.62),(.05,.008,.1),nYel,e,bev=0) for sx in (-.06,.06)]
        for sx in (-.39,.39): box((sx,.02,1.05),(.022,.7,2.0),art,e,bev=.01);box((sx,-.33,1.05),(.028,.02,2.0),nm,e,bev=0)
def a21_vr(px,py):
    x,y=X(px),Y(py)
    cyl((x,y,.1),1.0,.2,blk_g,seg=48);cyl((x,y,.205),.82,.02,mesh_bk,seg=48)
    def ring(r,z,m,t):
        p=[(x+math.cos(a)*r,y+math.sin(a)*r,z) for a in np.linspace(0,2*PI,33)]
        for a,b in zip(p,p[1:]): rod(a,b,t,m)
    ring(1.01,.21,nBlue,.02);ring(.62,1.25,black,.045)
    for a in (PI*.25,PI*.75,PI*1.5):
        rod((x+math.cos(a)*.92,y+math.sin(a)*.92,.15),(x+math.cos(a)*.62,y+math.sin(a)*.62,1.27),.05,black)
    rod((x,y+.95,.1),(x,y+.95,2.6),.05,black);rod((x,y+.95,2.6),(x,y+.1,2.7),.04,black);box((x,y+.05,2.66),(.22,.22,.12),steel)
    if R()<.75:
        person(px,py,U(-.6,.6),random.choice([blue,teal,felt]),False,.2)
        box((x,y-.12,1.79),(.27,.17,.13),white,bev=.05);rod((x,y,1.95),(x,y+.05,2.6),.008,black)
def a22_pool(px,py,rz=0):
    e=grp(X(px),Y(py),rz)
    box((0,0,.68),(2.7,1.5,.26),walnut,e,bev=.06);box((0,0,.82),(2.42,1.22,.03),feltg,e,bev=0)
    for y in (-.69,.69): box((0,y,.85),(2.7,.13,.07),walnut,e,bev=.025);box((0,y*.9,.845),(2.3,.04,.05),feltg,e)
    for x in (-1.29,1.29): box((x,0,.85),(.13,1.4,.07),walnut,e,bev=.025);box((x*.93,0,.845),(.04,1.12,.05),feltg,e)
    for x in (-1.25,0,1.25):
        for y in (-.65,.65): cyl((x,y,.875),.075,.025,black,e);cyl((x,y*1.05,.87),.11,.04,gold,e)
    for x in (-1.1,1.1):
        for y in (-.55,.55): cyl((x,y,.34),.08,.62,walnut,e,r2=.12);cyl((x,y,.03),.1,.06,gold,e)
    k=0
    for i in range(5):
        for j in range(i+1): ball((.5+i*.08,-i*.045+j*.09,.875),.044,[red,yellow,blue,black,orange2,purple_,hedge][k%7],e);k+=1
    ball((-.65,0,.875),.044,white,e);rod((-1.6,-.45,.9),(-.75,-.02,.88),.014,oak,e)
def a23_tt(px,py,rz=0):
    e=grp(X(px),Y(py),rz)
    box((0,0,.76),(1.5,2.6,.05),tblue,e,bev=.01)
    for y in (-1.28,0,1.28): box((0,y,.788),(1.48,.025,.004),white,e,bev=0)
    for x in (-.73,0,.73): box((x,0,.788),(.02,2.58,.004),white,e,bev=0)
    box((0,0,.86),(1.62,.012,.14),mesh_bk,e);box((0,0,.935),(1.62,.025,.018),white,e)
    for x in (-.6,.6):
        for y in (-.95,.95): rod((x,y,.03),(x*.7,y*.9,.74),.028,black,e);ball((x,y,.04),.05,black,e)
    cyl((.35,-.8,.8),.09,.015,red,e);box((.35,-.95,.8),(.04,.13,.015),oak,e);cyl((-.3,.7,.8),.09,.015,black,e);ball((.1,.2,.81),.025,white,e)
def a23_hockey(px,py,rz=0):
    e=grp(X(px),Y(py),rz)
    box((0,0,.65),(2.2,1.2,.32),blk_g,e,bev=.12,seg=3);box((0,0,.815),(1.95,.95,.02),white,e,bev=0);box((0,0,.828),(.02,.95,.003),red,e,bev=0)
    for y in (-.53,.53): box((0,y,.85),(2.05,.1,.09),red if y>0 else blue,e,bev=.03);box((0,y*1.14,.68),(1.9,.02,.05),nBlue,e,bev=0)
    for x in (-1.04,1.04): box((x,0,.85),(.1,1.05,.09),black,e,bev=.03)
    for x in (-.7,.65): cyl((x,U(-.2,.2),.86),.1,.06,red,e);cyl((x,0,.91),.045,.07,red,e)
    cyl((.1,.15,.85),.06,.025,black,e)
    for x in (-.8,.8):
        for y in (-.4,.4): box((x,y,.25),(.18,.18,.5),black,e,bev=.04);cyl((x,y,.02),.1,.04,steel,e)
def a24_golf(px0,py0,px1,py1):
    x0,x1,y0,y1=X(px0),X(px1),Y(py1),Y(py0);cx=(x0+x1)/2;w=x1-x0
    area(px0,py0,px1,py1,.012,.03,turf)
    box((cx,y1-.1,1.55),(w,.2,3.1),black);quad((cx,y1-.215,1.62),w-.45,2.45,S['golf'])
    for x in (x0+.07,x1-.07): box((x,y1-1.5,1.55),(.14,2.8,3.1),black)
    box((cx,y1-1.5,3.14),(w,2.8,.1),black);box((cx,y1-2.89,3.1),(w-.1,.03,.05),ledg,bev=0)
    box((cx,y1-2.4,2.98),(.4,.45,.16),white,bev=.04)
    area((px0+px1)/2-18,py1-24,(px0+px1)/2+18,py1-8,.04,.035,hedge)
    ball((cx+.15,y0+1.35,.11),.035,white)
    for i in range(12): ball((cx+U(-1.2,1.2),y1-U(.5,1.6),.07),.028,white)
    person((px0+px1)/2-8,py1-17,-H,blue);rod((cx-.2,y0+1.3,1.0),(cx+.1,y0+1.35,.1),.014,steel);box((cx+.12,y0+1.35,.09),(.1,.06,.06),steel)
    bx,by=x1-.6,y0+.7;cyl((bx,by,.5),.19,.85,black);[rod((bx,by,.9),(bx+U(-.18,.18),by+U(-.12,.12),1.45),.012,steel) for i in range(6)]
def a25_climb(px0,py0,px1,py1):
    x=X(px1)-.15;y0,y1=Y(py1),Y(py0);L=y1-y0
    box((x+.05,(y0+y1)/2,1.9),(.2,L,3.8),rockw)
    def tri(a,b,c):
        def f(bm):
            vs=[bm.verts.new(v) for v in (a,b,c)];bm.faces.new(vs)
        put(mk(('tri',a,b,c),f),rockw)
    for yy,z in [(y0+L*.3,1.3),(y0+L*.68,2.3),(y0+L*.5,3.1)]:
        ap=(x-.55,yy,z);c=[(x-.05,yy-1.1,z-.8),(x-.05,yy+1.0,z-.6),(x-.05,yy+.9,z+.9),(x-.05,yy-.8,z+.7)]
        for i in range(4): tri(c[(i+1)%4],c[i],ap)
    for i in range(130):
        yy=U(y0+.2,y1-.2);z=U(.35,3.65);ball((x-.1-U(0,.12),yy,z),U(.05,.11),random.choice([red,blue,yellow,hedge,orange2,purple_,white]),sc=(.7,1.2,.8))
    for i in range(3): area(px1-30,py0+4+i*(py1-py0-8)/3,px1-3,py0+2+(i+1)*(py1-py0-8)/3,0,.28,mesh_bk,.06)
    person(px1-10,(py0+py1)/2,-H,orange2,False,.9)
def a26_chair(px,py,rz,m=None):
    m=m or brownl;e=grp(X(px),Y(py),rz)
    box((0,0,.3),(.9,1.0,.42),m,e,bev=.16,seg=4);box((0,.08,.55),(.56,.7,.16),beige,e,bev=.07,seg=3)
    box((0,-.45,1.02),(.66,.3,1.05),m,e,rot=(.35,0,0),bev=.14,seg=4);box((0,-.36,1.0),(.42,.16,.8),beige,e,rot=(.35,0,0),bev=.07,seg=3)
    box((0,-.6,1.52),(.4,.22,.24),m,e,bev=.09,seg=3)
    for s in (-.47,.47): box((s,.0,.62),(.2,.92,.42),m,e,bev=.09,seg=4);box((s*1.2,.0,.55),(.02,.6,.03),warm,e,bev=0)
    box((0,.62,.35),(.62,.42,.5),m,e,rot=(-.45,0,0),bev=.12,seg=3)
def a26_pod(px,py,rz):
    e=grp(X(px),Y(py),rz)
    box((0,0,.12),(1.0,1.3,.2),blk_g,e,bev=.09)
    for i in range(11):
        a=PI*.12+PI*.76*i/10
        for j,(zz,rr) in enumerate([(.62,.66),(1.05,.7),(1.46,.62),(1.78,.4)]):
            box((math.cos(a+PI)*rr,math.sin(a+PI)*rr-.05,zz),(.14,.24,.46),blk_g,e,rz=a+PI,bev=.05)
    box((0,0,.55),(.62,.8,.24),beige,e,bev=.1,seg=3);box((0,-.34,1.02),(.6,.22,.85),beige,e,rot=(.3,0,0),bev=.09,seg=3);box((0,.58,.48),(.56,.5,.16),beige,e,rot=(-.2,0,0),bev=.07)
    pts=[(math.cos(a)*.64,math.sin(a)*.64-.05,1.5+.1*math.sin((a-PI)*1)) for a in np.linspace(PI*1.1,PI*1.9,12)]
    for p,q in zip(pts,pts[1:]): rod(p,q,.022,warm,e)
def build_recreation():
    global purple_
    purple_=mat('paint_purple',0x6a3fb0,.4)
    begin('TT_Recreation',17.5,11.5,1000,564)
    poly([(773,450),(1228,450),(1228,680),(773,680)],-.5,0,slabm)
    fl(775,452,884,678,purplec);fl(884,452,996,578,oak);fl(884,578,996,678,greym);fl(996,452,1088,556,purplec);fl(1088,452,1228,578,greym);fl(1096,578,1226,678,walnut);fl(996,556,1096,678,ivory)
    A((773,450),(1228,450),3.4,plaster,.22);A((1228,450),(1228,680),1.0,plaster,.22);A((773,680),(1228,680),.45,plaster,.22)
    glazing((773,680),(773,450),2.9,1.0);glazing((777,679),(996,679),2.6,1.05)
    for px in (790,850,910,970): glazing((px-12,450),(px+22,450),2.8,.9)
    for px,py in [(773,450),(773,680),(996,450),(1088,450),(1228,450)]: area(px-5,py-4,px+5,py+4,0,3.5,dwood,.03)
    A((886,578),(886,630),1.1);A((996,452),(996,478),2.8);A((1088,452),(1088,520),2.6);A((1096,580),(1096,678),1.6);A((1108,578),(1228,578),1.4);A((1166,452),(1166,575),1.0)
    A((1008,616),(1092,616),1.5);A((1008,616),(1008,678),1.5);A((1050,616),(1050,678),1.5);A((1092,616),(1092,678),1.5)
    for px in (1022,1064): area(px,662,px+10,673,0,.42,white,.1);area(px+18,625,px+27,645,0,.85,white,.02)
    # tường graffiti + lam trần bida
    for i in range(3): quad(P(905+i*30,451.5,1.95),1.6,1.8,S['neonart'])
    for i in range(13): area(887+i*6.6,455,890+i*6.6,510,3.45,.14,mwood)
    for py in (458,506): area(886,py,973,py+1.5,3.6,.08,dwood)
    # đường neon
    wallseg((776,451),(884,451),.07,nPink,.05,2.9);wallseg((776,451),(776,578),.07,nPur,.05,2.9);wallseg((998,451),(1086,451),.07,nBlue,.05,3.1);wallseg((776,578),(776,676),.05,nBlue,.05,2.85)
    a19_stage(827,494);a20_arcade_row(783,540,5,11.5)
    panel(827,453,2.55,2.2,1.05,'neonart')
    # racing sim + ghế lười
    for py in (595,625,655):
        for px,rz in ((800,H),(868,-H)):
            a23_sim(px,py,rz)
    for px,py in [(826,603),(842,640)]: sofa(px,py,1.6,H if px<835 else -H,dsofa)
    for px,py,m in [(884,562,yellow),(868,568,purple_),(855,556,red),(880,548,blue)]: beanbag(px,py,m)
    a22_pool(914,483);a22_pool(914,525);a23_tt(964,500,0);a23_hockey(930,562,0)
    person(893,492,H,felt);person(944,478,-2.5,blue);person(964,462,PI,red);person(964,540,0,teal)
    for i in range(4): rod(P(987,462+i*3,0),P(985,462+i*3,1.5),.014,oak)
    area(984,460,993,476,0,.2,walnut)
    for px,py in [(1020,478),(1063,478),(1020,528),(1063,528)]: a21_vr(px,py)
    for px in (1042,):
        panel(px,453,2.2,2.3,1.3,'burst')
    a24_golf(1093,455,1163,576);a25_climb(1170,455,1226,576)
    # bóng rổ (2 máy)
    for py in (592,):
        pass
    for px in (1006,1040):
        e=grp(X(px),Y(564),0);box((0,.3,1.7),(.95,.06,.65),white,e);box((0,.265,1.62),(.4,.01,.28),orange2,e)
        for s in (-.48,.48): rod((s,.3,0),(s,.3,2.05),.025,black,e);rod((s,-1.0,.6),(s,.25,1.35),.02,black,e)
        box((0,-.45,.75),(.9,1.3,.06),mwood,e,rot=(.22,0,0))
        p=[(math.cos(a)*.18,.06+math.sin(a)*.18,1.48) for a in np.linspace(0,2*PI,17)]
        for a,b in zip(p,p[1:]): rod(a,b,.016,orange2,e)
        ball((-.15,-.8,.85),.12,orange2,e);ball((.2,-.9,.83),.12,orange2,e)
    # khu ăn uống
    for px,py in [(915,605),(955,605),(915,645),(955,645)]:
        area(px-12,py-9,px+12,py+9,.72,.05,oak,.02);rod(P(px,py,0),P(px,py,.72),.045,black);cyl(P(px,py,.02),.3,.03,black)
        for dx in (-7,7):
            seatchair(X(px+dx),Y(py-15),PI,oak);seatchair(X(px+dx),Y(py+15),0,oak)
        mug(X(px),Y(py),.77);box(P(px+6,py,.78),(.28,.28,.02),random.choice([red,blue,yellow]))
    sofa(922,670,2.2,0,orange2);sofa(975,670,1.8,0,blue);sofa(893,625,1.8,-H,brownl)
    person(915,590,PI,yellow,True);person(955,660,0,felt,True)
    # 27 quầy bar board game
    for a,b in [((1010,587),(1084,587)),((1084,587),(1095,575)),((1095,575),(1095,566))]:
        wallseg(a,b,1.0,walnut,.55);wallseg(a,b,.07,marble,.72,1.0);wallseg(a,b,.035,nPur,.62,.12)
    for i in range(6):
        px=1014+i*13;cyl(P(px,601,.76),.19,.09,purple_);box(P(px,604,1.02),(.36,.06,.34),purple_,bev=.03);rod(P(px,601,0),P(px,601,.73),.028,gold);cyl(P(px,601,.02),.2,.03,gold)
    for i in range(5): box(P(1018+i*15,587,1.09),(.3,.3,.04),random.choice([red,yellow,hedge,blue]))
    e=grp(X(1042),Y(566),PI) if False else None
    shelf_x,shelf_y=X(1074),Y(560)
    e=grp(shelf_x,shelf_y,0);box((0,.2,1.2),(2.3,.08,2.4),walnut,e)
    for z in (.5,1.0,1.5,2.0,2.4):
        box((0,0,z),(2.3,.4,.04),walnut,e);box((0,.15,z-.03),(2.2,.02,.015),warm,e,bev=0)
        if z<2.4:
            for i in range(17): box((-1.04+i*.13,0,z+.14),(.1,.2,U(.14,.3)),random.choice([red,blue,yellow,hedge,white,orange2]),e,bev=.01)
    person(1050,576,0,black)
    # 26 massage
    for i,px in enumerate((1118,1140,1162)): a26_chair(px,612,0,brownl if i<2 else black)
    for i,px in enumerate((1128,1165,1202)): a26_pod(px,655,PI)
    sofa(1205,605,1.4,PI,beige)
    for px,py in [(880,460),(992,570),(1222,590),(1102,672),(884,672),(1000,670),(1222,672),(778,672)]: plant(px,py,1.0)
    for px,py in [(850,575),(1000,548),(1090,560)]: person(px,py,U(0,6),random.choice([teal,red,blue]))
    anchor('TT_Recreation','rc-esport','SÂN KHẤU ESPORTS','Arcade & racing sim',827,494,2.6)
    anchor('TT_Recreation','rc-pool','BIDA & BÓNG BÀN','Billiards · Air hockey',930,500,1.8)
    anchor('TT_Recreation','rc-vr','VR ARENA','4 giàn đa hướng',1042,500,2.8)
    anchor('TT_Recreation','rc-golf','GOLF MÔ PHỎNG','Indoor golf bay',1128,500,3.2)
    anchor('TT_Recreation','rc-climb','VÁCH LEO NÚI','Bouldering',1215,515,3.2)
    anchor('TT_Recreation','rc-bar','BAR BOARD GAME','Giải khát & trò chơi bàn',1050,590,1.9)
    anchor('TT_Recreation','rc-dine','KHU ĂN UỐNG','Refreshment bar',935,628,1.4)
    anchor('TT_Recreation','rc-massage','MASSAGE & POD','Thư giãn',1165,640,1.9)
    studio((0,-.4,0),(-.34,-.70,.66),80,exposure=.3)
