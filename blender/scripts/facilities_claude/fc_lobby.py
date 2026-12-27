
# ============ 1. SẢNH LỄ TÂN 24 x 18 ============
def build_lobby():
    begin('TT_Lobby',16.8,15.1,366,222)
    ol=[(165,86),(568,86),(568,182),(556,250),(530,320),(502,358),(262,358),(262,290),(165,290)]
    poly(ol,-.5,0,slabm);poly(ol,0,.012,ivory);poly([(103,178),(165,178),(165,262),(103,262)],-.5,.012,ivory)
    for a,b in [((270,182),(386,182)),((386,182),(386,278)),((386,278),(270,278)),((270,278),(270,182))]: wallseg(a,b,.006,gold,.07,.014)
    for a,b in [((270,182),(328,150)),((386,182),(328,150))]: wallseg(a,b,.006,gold,.04,.014)
    # tường & kính
    glazing((165,178),(165,86),4.6,1.0);glazing((165,86),(262,86),4.6,1.0);glazing((165,290),(165,262),4.6,1.0)
    for a,b in [((103,178),(165,178)),((103,262),(165,262)),((103,178),(103,262))]: glazing(a,b,3.0,.6,door=a==(103,178) and b==(103,262))
    for a,b in [((103,178),(165,178)),((103,262),(165,262)),((103,178),(103,262))]: wallseg(a,b,.12,bronze,.16,3.0)
    for py in (205,235):
        for dx in (-3,3): area(103+dx,py-12,104+dx,py+12,.1,2.6,gold)
    A((262,86),(568,86),4.6);A((568,86),(568,182),3.4)
    for a,b in [((262,290),(262,358)),((262,358),(502,358)),((165,290),(262,290))]: wallseg(a,b,.75,plaster,.2);wallseg(a,b,.05,gold,.22,.75)
    for px,py in [(165,86),(262,86),(392,86),(476,86),(568,86),(165,178),(165,290),(262,358),(568,182)]:
        area(px-6,py-6,px+6,py+6,0,4.75,ivory,.04)
    # vách gỗ điểm nhấn sau quầy
    area(270,89,372,96,0,4.3,dwood,.02)
    for i in range(46):
        px=272+i*2.15;area(px,96,px+1,98,.1,4.1,mwood,.004)
    for a,b,z0,z1 in [(292,312,.6,1.8),(312,296,1.8,2.9),(296,322,2.9,4.1),(346,330,1.0,2.4),(330,350,2.4,3.6)]:
        rod(P(a,99,z0),P(b,99,z1),.035,warm)
    e=grp(X(321),Y(92));
    panel(321,100,3.75,.001,.001,'web')
    # tường xanh
    area(392,89,470,94,0,4.5,frame)
    for i in range(1500):
        x=U(X(394),X(468));z=U(.25,4.4);leaf((x,Y(95)-U(0,.12),z),U(.14,.28),U(-.35,.7),-H+U(-1.3,1.3),m=leafs[(int(x*1.7+z*2)+random.randint(0,1))%4])
    # thang máy + WC
    A((476,86),(476,152),3.2);A((515,86),(515,152),3.2);A((476,152),(486,152),3.2);A((520,152),(568,152),2.2);A((520,152),(520,182),2.2)
    area(480,90,512,96,0,2.7,gold,.02);area(482,95,495,98,0,2.55,steel,.008);area(497,95,510,98,0,2.55,steel,.008);area(491,97,501,99,2.72,.14,led)
    area(532,96,548,112,0,.45,potw,.05);area(550,130,566,148,0,.85,marble,.02)
    # 01 quầy lễ tân đá cong
    pts=[(283,143),(296,154),(312,160),(328,161),(344,157),(356,147)]
    for a,b in zip(pts,pts[1:]):
        wallseg(a,b,1.02,marble,.62);wallseg(a,b,.06,gold,.66,.02);wallseg(a,b,.03,warm,.64,.1);wallseg(a,b,.07,marble,.74,1.02)
    wallseg((283,143),(300,157),.6,mwood,.66,.2)
    for px,py in [(298,142),(322,147),(344,139)]:
        e=grp(X(px),Y(py+6),PI);mon(e,0,0,1.09,'web',0,.55);chair(X(px),Y(py-12),PI)
    person(313,128,PI,black,True);person(336,126,PI,teal,True)
    # 02 đài phun + mô hình tháp trong vòm kính
    x,y=X(328),Y(218)
    for r,z,h,m in [(2.05,.08,.16,ivory),(1.85,.2,.28,marble),(1.72,.36,.05,water2),(1.05,.45,.5,marble),(1.09,.72,.05,gold)]: cyl((x,y,z),r,h,m,seg=72)
    cyl((x,y,.19),2.1,.04,warm,seg=72)
    for i in range(44):
        a=i*PI/22;leaf((x+math.cos(a)*.8,y+math.sin(a)*.8,.8),.12,U(-1,-.3),a,m=leafs[i%4])
    cyl((x,y,.86),.55,.22,marble,seg=40)
    for k,(r,z,h) in enumerate([(.42,1.05,.18),(.3,1.22,.16)]): cyl((x,y,z),r,h,towerg,seg=24);cyl((x,y,z+h/2),r+.02,.02,ivory,seg=24)
    for i in range(22):
        z=1.34+i*.085;r=.19-.003*i;box((x,y,z),(r*2,r*1.6,.075),towerg,rz=i*.035,bev=.03);box((x,y,z+.04),(r*2+.03,r*1.6+.03,.014),ivory,rz=i*.035)
    cyl((x,y,3.3),.012,.35,steel)
    for i in range(70):
        a=i*.9;t=(i%14)/14;ball((x+math.cos(a)*(1.25+.4*t),y+math.sin(a)*(1.25+.4*t),.42+math.sin(t*PI)*.45),.018,water2)
    for i in range(5):
        ring=[(x+math.cos(a)*1.0*math.cos(i*.3),y+math.sin(a)*1.0*math.cos(i*.3),.9+1.0*math.sin(i*.3)*1.6) for a in np.linspace(0,2*PI,33)]
        for p,q in zip(ring,ring[1:]): rod(p,q,.006,dome)
    # 03 speed gates sinh trắc
    for px in (402,419,436,453):
        area(px-3,192,px+3,226,0,1.02,steel,.05);area(px-3.3,192,px+3.3,226,1.02,.05,blk_g,.02);area(px-1,194,px+1,200,1.072,.006,ledg)
        if px<453: area(px+4,206,px+13,208,.25,.9,glass)
    # 04 kiosk khách
    for px,py in [(470,232),(486,240),(502,248)]:
        e=grp(X(px),Y(py),-.5);box((0,0,.04),(.55,.45,.08),bronze,e,bev=.02);box((0,.04,.55),(.36,.16,1.0),bronze,e,bev=.04)
        s=grp(0,-.03,0,1.25,e);s.rotation_euler=(-.35,0,0);box((0,0,0),(.48,.07,.62),bronze,s,bev=.02);quad((0,-.04,0),.4,.52,S['ux'],s);box((-.17,-.05,.5),(.015,.02,1.0),warm,e,bev=0)
    # 05 LED showcase cong
    pts=[(536,184),(548,200),(554,222),(552,248),(543,274),(528,300),(510,325)]
    n=len(pts)-1
    for i,(a,b) in enumerate(zip(pts,pts[1:])):
        wallseg(a,b,.7,dwood,.3);wallseg(a,b,2.75,blk_g,.14,.7);wallseg(a,b,.12,dwood,.34,3.45);wallseg(a,b,.04,warm,.33,.68)
        cx,cy,L,an=seg_of(a,b)
        for k in range(int(L/.13)):
            t=(k+.5)*.13-L/2;box((cx+math.cos(an)*t+math.sin(an)*.17,cy+math.sin(an)*t-math.cos(an)*.17,.34),(.06,.05,.66),mwood,rz=an)
        def f(bm,i=i,L=L):
            uv=bm.loops.layers.uv.new('UVMap');fc=bm.faces.new([bm.verts.new((u*L/2,0,v*1.25)) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]])
            for l,c in zip(fc.loops,[(i/n,0),((i+1)/n,0),((i+1)/n,1),(i/n,1)]): l[uv].uv=c
        put(mk(('led',i),f),S['burst'],(cx+math.sin(an)*.08,cy-math.cos(an)*.08,2.08),None,an)
    # thang chờ VIP, lounge, cafe
    area(175,96,300,168,.012,.012,rugm,.004)
    sofa(222,104,2.7,PI);sofa(362,108,1.9,PI);sofa(183,143,2.0,-H)
    armchair(X(214),Y(152),0);armchair(X(248),Y(152),0);armchair(X(398),Y(112),H)
    for px,py in [(224,128),(369,128)]: rtable(X(px),Y(py),.55,.42,marble);shrub(X(px),Y(py),.5,.1,12,.12)
    for px,py,s in [(180,100,1.7),(262,104,1.3),(384,98,1.4),(180,170,1.3)]: plant(px,py,s)
    planter(168,268,256,288,.55,260,.34)
    for px in (185,215,245): plant(px,272,1.15)
    for px,py in [(182,240),(196,318)]:
        if px==182: rtable(X(px),Y(py),.45,.65,marble);armchair(X(px-0),Y(py+22),0);armchair(X(px+24),Y(py),H)
    sofa(505,210,1.8,H,beige) if False else None
    area(470,192,535,262,.012,.012,rugm,.004);sofa(524,226,2.6,H,beige);armchair(X(489),Y(206),-H-.5);armchair(X(489),Y(246),-H+.5);rtable(X(505),Y(226),.6,.4,marble)
    area(423,306,503,322,0,1.05,dwood,.03);area(420,304,506,324,1.05,.07,marble,.02);area(423,322,503,323,.1,.03,warm)
    for px in (433,455): area(px,308,px+15,320,1.12,.34,steel,.05);area(px+2,310,px+13,318,1.46,.07,black)
    for px in (478,486,494): cyl(P(px,313,1.2),.07,.16,potw)
    for px in (432,452,472,492):
        cyl(P(px,296,.75),.18,.06,brownl);rod(P(px,296,0),P(px,296,.74),.028,gold);cyl(P(px,296,.02),.2,.03,gold)
    for px,py in [(442,342),(482,338)]:
        rtable(X(px),Y(py),.45,.72,marble);mug(X(px),Y(py),.74)
        for dx,rz in ((-15,-H),(15,H)): seatchair(X(px+dx),Y(py),rz,brownl)
    e=grp(X(300),Y(332));box((0,0,.55),(3.2,.7,1.05),mwood,e,bev=.05);box((0,0,1.11),(3.4,.85,.07),marble,e,bev=.02);mon(e,-.6,.1,1.15,'data',PI,.5);mon(e,.6,.1,1.15,'web',PI,.5)
    person(300,345,PI,black);plant(380,340,1.2);plant(272,342,1.1);plant(515,300,1.2)
    for px,py in [(372,70+160),(395,256),(300,272),(455,170),(234,200)]: person(px,py,U(0,6.28))
    # đèn chùm & đèn tường
    for px,py,z,r in [(225,128,3.5,1.0),(328,218,4.4,1.25)]:
        for k,(rr,dz) in enumerate([(r,0),(r*.68,.28),(r*.4,.52)]):
            ring=[(X(px)+math.cos(a)*rr,Y(py)+math.sin(a)*rr,z+dz) for a in np.linspace(0,2*PI,37)]
            for p,q in zip(ring,ring[1:]): rod(p,q,.022,gold)
            for p in ring[::3]: ball((p[0],p[1],p[2]-.09),.035,warm)
    for px in (266,382): area(px-2,94,px+2,97,2.0,.7,gold);area(px-1.5,97,px+1.5,98,2.1,.5,warm)
    anchor('TT_Lobby','lb-desk','QUẦY LỄ TÂN','Đá cẩm thạch & vách gỗ',318,155,2.0)
    anchor('TT_Lobby','lb-tower','MÔ HÌNH THÁP 3D','Vòm kính & đài phun',328,218,3.6)
    anchor('TT_Lobby','lb-gates','CỔNG SINH TRẮC','Speed gates',428,208,1.6)
    anchor('TT_Lobby','lb-led','MÀN LED CONG','Showcase TT GROUP',548,245,3.0)
    anchor('TT_Lobby','lb-vip','VIP LOUNGE','Khu chờ cao cấp',224,128,1.4)
    anchor('TT_Lobby','lb-cafe','WELCOME CAFE','Cà phê đón tiếp',463,318,1.8)
    anchor('TT_Lobby','lb-vest','SẢNH ĐỆM','Lối vào chính',125,220,2.6)
    studio((-1.0,-.2,1),(-.48,-.68,.55),80,exposure=.05)
