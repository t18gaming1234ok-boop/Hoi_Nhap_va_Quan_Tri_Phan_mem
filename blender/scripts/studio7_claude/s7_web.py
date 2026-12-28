
# ======== 18 ASSET WEB STUDIO (người ngồi ở -Y, nhìn +Y) ========
def stand_legs(e,w,d,m=None):
    m=m or white
    for s in (-1,1):
        box((s*(w/2-.14),.05,.37),(.09,.06,.72),m,e);box((s*(w/2-.14),.05,.02),(.08,d*.95,.035),m,e,bev=.012);box((s*(w/2-.14),.05,.7),(.07,d*.8,.04),m,e)
    box((0,d/2-.12,.66),(w-.3,.05,.07),m,e)
def sit(e,dy,rz,m):
    p=e.matrix_basis@Vector((0,dy,0));chair(p.x,p.y,rz,m)
def b01_ba(px,py,rz=0,m=None,top=None):
    e=grp(X(px),Y(py),rz);box((0,0,.75),(1.55,.72,.04),top or ash,e);stand_legs(e,1.55,.72)
    mon(e,-.34,.18,.772,'gantt',.15,.62);mon(e,.34,.18,.772,'flow',-.15,.62);keys(e,-.08,-.13,.78);mug(.6,.05,.772,e);box((-.56,-.14,.778),(.2,.26,.02),black,e)
    sit(e,-.62,rz,m or white)
def b03_figma(px,py,rz=0):
    e=grp(X(px),Y(py),rz);box((0,0,.75),(1.5,.72,.04),ash,e);stand_legs(e,1.5,.72)
    box((0,.2,1.17),(.78,.035,.5),steel,e,bev=.014);quad((0,.18,1.2),.73,.4,S['figma'],e);box((0,.22,.85),(.07,.03,.18),steel,e);box((0,.2,.778),(.26,.2,.012),steel,e)
    keys(e,-.06,-.14,.778);box((-.5,-.12,.775),(.28,.2,.01),black,e)
    rod((.62,.2,.77),(.62,.2,1.1),.012,white,e);rod((.62,.2,1.1),(.45,.08,1.22),.012,white,e);cyl((.43,.06,1.18),.07,.1,white,e,r2=.035)
    cyl((-.66,.18,.84),.04,.13,potw,e);[rod((-.66,.18,.86),(-.66+U(-.04,.04),.18+U(-.04,.04),1.02),.004,black,e) for i in range(4)]
    sit(e,-.62,rz,white)
def board_frame(e,w,h,z,m,legm):
    box((0,0,z),(w,.045,h),m,e)
    for s in (-w/2-.03,w/2+.03):
        box((s,0,(z+h/2)/2),(.05,.06,z+h/2),legm,e);box((s,0,.06),(.07,.6,.05),legm,e)
        for y in (-.27,.27): ball((s,y,.035),.035,black,e)
def b02_flowwall(px,py,rz=0,w=1.9):
    e=grp(X(px),Y(py),rz);board_frame(e,w,1.15,1.4,steel,ash);quad((0,-.026,1.4),w-.08,1.07,S['flow'],e);box((0,-.06,.8),(w,.09,.035),ash,e)
    for i in range(6): box((-w/2+.2+i*.22,-.07,.835),(.12,.02,.02),random.choice([black,red_,blue_]),e)
def b04_dsboard(px,py,rz=0,w=1.7):
    e=grp(X(px),Y(py),rz);board_frame(e,w,1.15,1.35,ash,ash)
    for i,k in enumerate(('swatch','figma','swatch','board','figma','swatch')): quad((-w/2+w/3*(i%3+.5),-.026,1.63-(i//3)*.55),w/3-.07,.48,S[k],e)
def b05_kiosk(px,py,rz=0):
    e=grp(X(px),Y(py),rz)
    box((0,0,.03),(.66,.5,.05),steel,e,bev=.02);rod((0,.08,.05),(0,-.08,.55),.08,steel,e,14);rod((0,-.08,.55),(0,.06,1.0),.075,steel,e,14)
    s_=grp(0,-.02,0,1.1,e);s_.rotation_euler=(-.75,0,0);box((0,0,0),(1.0,.06,.66),white,s_,bev=.025);quad((0,-.034,0),.92,.58,S['ux'],s_)
def curved_mon(e,x,y,z,kind,w=.95,h=.4,yaw=0):
    g=grp(x,y,yaw,z,e);n=7
    for i in range(n):
        a=(i-3)*.085;u=math.sin(a)*w/.6;v=-(1-math.cos(a))*w/.6*1.2
        box((u,v+.018,.33),(w/n+.012,.03,h+.03),black,g,rz=-a,bev=0)
        def f(bm,i=i):
            uv=bm.loops.layers.uv.new('UVMap');fc=bm.faces.new([bm.verts.new((p*w/n/2,0,q*h/2)) for p,q in [(-1,-1),(1,-1),(1,1),(-1,1)]])
            for l,c in zip(fc.loops,[(i/n,0),((i+1)/n,0),((i+1)/n,1),(i/n,1)]): l[uv].uv=c
        put(mk(('cm',i,round(w,2),round(h,2)),f),S[kind],(u,v,.33),g,-a)
    rod((0,.06,0),(0,.05,.2),.02,black,g);box((0,.04,.008),(.3,.2,.014),black,g)
def b06_webgl(px,py,rz=0):
    e=grp(X(px),Y(py),rz);box((0,0,.75),(1.85,.78,.06),walnut,e)
    box((0,-.392,.75),(1.83,.012,.022),teal_led,e,bev=0)
    for s in (-.86,.86): box((s,0,.36),(.08,.72,.72),walnut,e)
    curved_mon(e,-.2,.2,.785,random.choice(['web3d','code']),.95,.42);mon(e,.66,.16,.785,'code',-.3,.3)
    g=grp(.66,.16,-.3,1.0,e);box((0,0,.2),(.34,.03,.56),black,g);quad((0,-.018,.2),.31,.52,S['code'],g)
    keys(e,-.15,-.16,.79);speaker(e,-.8,.2,.785,.65);box((-.1,-.16,.783),(1.0,.42,.006),carpet,e)
    sit(e,-.66,rz,black)
def b07_demo(px,py,rz=0,w=2.6):
    e=grp(X(px),Y(py),rz)
    box((0,0,.3),(w*.8,.5,.44),ash,e,bev=.02)
    for i in range(int(w*.8/.09)): box((-w*.4+.06+i*.09,-.262,.3),(.045,.02,.38),oak,e,bev=.004)
    curved_mon(e,0,.06,.52,'web3d',w,w*.46)
    speaker(e,-w*.48,0,.02,1.5);speaker(e,w*.48,0,.02,1.5)
def b08_backend(px,py,rz=0,back=True):
    e=grp(X(px),Y(py),rz);box((0,0,.75),(1.8,.76,.05),walnut,e);box((.67,-.62,.75),(.46,.5,.05),walnut,e)
    for x,y in [(-.8,0),(.8,0),(.67,-.8)]: box((x,y,.37),(.14,.6 if y==0 else .1,.74),navy,e)
    for i,x in enumerate((-.52,0,.52)):
        for j,z in enumerate((.775,1.17)):
            g=grp(x,.24-abs(x)*.14,-x*.5,z,e);box((0,0,.2),(.5,.025,.31),black,g);quad((0,-.015,.2),.47,.28,S[['code','data','code'][(i+j)%3]],g)
    box((0,.3,1.2),(.06,.05,.85),black,e);keys(e,-.1,-.14,.782);box((.67,-.62,.785),(.3,.22,.014),steel,e);quad((.67,-.51,.89),.3,.2,S['code'],e)
    box((-.62,.05,.34),(.3,.5,.62),black,e);[box((-.62,-.205,.12+k*.07),(.22,.008,.02),random.choice([teal_led,ledg]),e,bev=0) for k in range(8)]
    sit(e,-.64,rz,black)
def b09_glassboard(px,py,rz=0,w=1.9):
    e=grp(X(px),Y(py),rz);box((0,0,1.35),(w,.02,1.1),glassf,e,bev=0);quad((0,-.014,1.35),w-.2,.95,S['flow'],e)
    for s in (-w/2,w/2):
        box((s,0,.95),(.045,.05,1.9),steel,e);box((s,0,.07),(.05,.55,.04),steel,e)
        for y in (-.25,.25): ball((s,y,.04),.04,black,e)
    box((0,0,.72),(w,.06,.04),steel,e)
def b10_rack(px,py,rz=0): a11_rack(px,py,rz)
def b11_noc(px,py0,py1):
    x=X(px);y0,y1=Y(py1),Y(py0);L=y1-y0;e=grp(x,(y0+y1)/2,-H)
    for i in range(3):
        for j in range(2):
            u=-L/2+L/3*(i+.5);z=1.3+j*.62
            box((u,.0,z),(L/3-.02,.06,.6),black,e);quad((u,-.033,z),L/3-.07,.55,S[['data','world','data','world','data','cctv'][i*2+j] if 'cctv' in S else ['data','world','data','world','data','code'][i*2+j]],e)
    for i in range(4):
        u=-L/2+.06+i*(L-.12)/3;box((u,.09,.95),(.07,.07,1.9),frame,e)
def b12_soc(px,py,rz,r=1.7,n=5):
    cx,cy=X(px),Y(py)
    for i in range(n):
        a=rz+(i-(n-1)/2)*.36;x=cx+math.cos(a)*r;y=cy+math.sin(a)*r;e=grp(x,y,a-H)
        box((0,0,.76),(r*.38,.6,.05),black,e);box((0,.22,.37),(r*.36,.1,.74),mesh_bk,e);box((0,.3,.8),(r*.37,.025,.03),teal_led,e,bev=0)
        mon(e,0,.14,.785,random.choice(['data','world','code']),0,r*.34);keys(e,0,-.14,.79,.3)
    for a in (rz-.3,rz+.3): chair(cx+math.cos(a)*(r-.7),cy+math.sin(a)*(r-.7),a-H,black)
def b13_qa(px,py,rz=0):
    e=grp(X(px),Y(py),rz);box((0,0,.75),(1.45,.7,.04),white,e);stand_legs(e,1.45,.7)
    box((0,.37,.98),(1.45,.04,.42),felt,e)
    mon(e,-.3,.17,.772,'code',.14,.58);mon(e,.3,.17,.772,random.choice(['code','web']),-.14,.58);keys(e,0,-.14,.778)
    for x in (-.6,-.48): box((x,-.02,.86),(.08,.02,.17),black,e,rot=(-.25,0,0));quad((x,-.033,.86),.065,.145,S['ux'],e,rot=(-.25,0,0))
    sit(e,-.6,rz,white)
def b14_matrix(px,py,rz=0): a21_mobile_rack(px,py,rz)
def b15_seo(px,py,rz=0):
    e=grp(X(px),Y(py),rz);box((0,0,.75),(1.55,.72,.045),ash,e);stand_legs(e,1.55,.72,steel)
    mon(e,-.33,.18,.775,'data',.14,.6);mon(e,.33,.18,.775,'funnel',-.14,.6);keys(e,0,-.13,.782)
    box((-1.02,0,.36),(.4,.72,.72),ash,e,bev=.02)
    for i in range(14): box((-1.02+U(-.12,.12),U(-.28,.28),.95),(.025,.05,U(.35,.55)),leafs[i%3],e,rot=(U(-.3,.3),U(-.3,.3),U(0,3)),bev=.01)
    sit(e,-.62,rz,terra_s)
def b16_round(px,py,r=1.05):
    x,y=X(px),Y(py);cyl((x,y,.74),r,.07,ash,seg=48);cyl((x,y,.36),.36,.72,ash,seg=28);cyl((x,y,.02),.48,.04,ash,seg=32)
    for i in range(6):
        a=i*PI/3;armchair_t(x+math.cos(a)*(r+.45),y+math.sin(a)*(r+.45),a+H)
        lx,ly=x+math.cos(a)*r*.62,y+math.sin(a)*r*.62
        e=grp(lx,ly,a-H,.778);box((0,0,.008),(.34,.24,.014),steel,e);box((0,.13,.12),(.34,.014,.22),steel,e,rot=(-.2,0,0));quad((0,.12,.12),.31,.19,S[random.choice(['data','funnel','web'])],e,rot=(-.2,0,0))
    cyl((x,y,.84),.06,.14,black)
def armchair_t(x,y,rz,m=None):
    m=m or terra_s;e=grp(x,y,rz)
    for sx in (-.22,.22):
        for sy in (-.2,.2): rod((sx*1.2,sy*1.2,0),(sx,sy,.4),.018,walnut,e)
    box((0,0,.46),(.56,.54,.14),m,e,bev=.06,seg=3)
    for i in range(6):
        a=PI+PI*(i+.5)/6;box((math.cos(a)*.29,math.sin(a)*.27,.68),(.17,.1,.4),m,e,rz=a+H,bev=.045,seg=3)
def b17_lounge():
    sofa(862,640,2.6,-H,terra_s);sofa(897,672,2.3,0,sofam);sofa(905,612,1.7,PI,sofam)
    armchair_t(X(948),Y(645),H,terra_s)
    for px,py,r,h in [(898,642,.6,.4),(930,676,.26,.5),(870,605,.24,.5)]:
        x,y=X(px),Y(py);cyl((x,y,h),r,.06,ash,seg=32);cyl((x,y,h/2),r*.45,h,ash,seg=20);mug(x+.1,y,h+.03)
    x,y=X(985),Y(620);cyl((x,y,.03),.22,.05,black);rod((x,y,.03),(x,y,1.55),.018,black);rod((x,y,1.55),(x-.5,y,1.85),.014,black);cyl((x-.55,y,1.8),.17,.18,black,r2=.08);ball((x-.55,y,1.72),.05,warm)
def greenpanel(a,b,h=2.6,n=600):
    cx,cy,L,an=seg_of(a,b);wallseg(a,b,h,ash,.2);nx,ny=math.sin(an),-math.cos(an)
    for i in range(n):
        u=U(-L/2+.12,L/2-.12);z=U(.35,h-.12);s=random.choice([-1,1])
        leaf((cx+math.cos(an)*u+nx*s*.14,cy+math.sin(an)*u+ny*s*.14,z),U(.14,.26),U(-.3,.7),an+(-H if s>0 else H)+U(-1.3,1.3),m=leafs[(int(u*2.3+z*2)+random.randint(0,1))%4])
    wallseg(a,b,.3,walnut,.42)
def pendant(px,py,z=2.3,r=.16,m=None):
    x,y=X(px),Y(py);rod((x,y,z),(x,y,3.2),.006,black);ball((x,y,z-.05),r,m or warm)
# ======== TẦNG WEB STUDIO 28 x 22 ========
def build_web():
    global red_,blue_
    red_=mat('paint_red',0xc7362f,.4);blue_=mat('paint_blue',0x2556b8,.45)
    begin('TT_WebStudio',23.9,23.65,671.5,430,'_L12')
    poly([(337,170),(1006,170),(1006,690),(337,690)],-.55,-.02,mat('slab_stone',0xcfccc6,.6))
    for r_,m in [((340,172,532,304),parq),((340,306,490,430),parq),((532,172,752,304),parq),((752,172,1003,304),conc),((340,432,630,688),navyf),((708,306,1003,500),cdark),((634,542,840,688),terrazzo),((842,502,1003,600),cream_w),((842,600,1003,688),terra_f),((490,304,708,542),dfloor),((340,430,490,432),dfloor),((630,500,842,542),dfloor),((752,304,800,345),dfloor)]:
        fl(*r_,m)
    # tường bao: bắc + tây cao có cửa sổ, đông + nam thấp
    W_((337,170),(752,170),3.0,wall,.22);W_((752,170),(1006,170),3.0,navy,.22)
    for a,b in [((370,170),(440,170)),((470,170),(525,170)),((560,170),(600,170)),((690,170),(745,170))]: windows(a,b,1.0,2.5,2)
    W_((337,170),(337,430),3.0,wall,.22);W_((337,430),(337,690),3.0,navy,.22)
    for a,b in [((337,295),(337,190)),((337,420),(337,320)),((337,560),(337,450)),((337,675),(337,575))]: windows(a,b,.9,2.5,3)
    W_((1006,170),(1006,500),1.3,wall,.22);W_((1006,500),(1006,690),1.5,terra_c,.22);W_((337,690),(1006,690),.35,wall,.22)
    for px in (340,532,672,752,842,1003):
        for py in (173,303,687): area(px-4,py-4,px+4,py+4,0,.9 if py==687 else 3.05,frame,.01)
    # vách ngăn
    W_((532,172),(532,285),2.5,cream_w);glazing((532,285),(532,304),2.5)
    W_((672,172),(672,285),2.5,wall);W_((752,172),(752,304),2.6,navy)
    glazing((340,304),(500,304),2.5,1.0);glazing((524,304),(532,304),2.5);glazing((540,304),(640,304),2.5,1.0);glazing((664,304),(672,304),2.5)
    glazing((756,304),(792,304),2.5,door=True);glazing((792,304),(1003,304),1.4,1.2)
    W_((488,306),(488,335),2.4);glazing((488,335),(488,540),2.5,1.0);glazing((525,345),(525,430),1.0)
    glazing((340,430),(462,430),2.4,1.0);glazing((500,540),(522,540),2.4,door=True);glazing((540,540),(626,540),2.4,1.0)
    W_((630,542),(630,688),1.6,wall,.14);W_((660,542),(840,542),2.5,wall);glazing((634,542),(660,542),2.4,door=True)
    W_((708,345),(708,498),2.5,black);glazing((708,306),(708,345),2.5,door=True);glazing((708,500),(838,500),2.5,1.0);glazing((862,500),(1003,500),2.5,1.0,door=True)
    W_((840,542),(840,688),1.5,wall,.14);W_((708,306),(790,306),.3,black)
    glazing((672,258),(752,258),2.4,.9,door=True);glazing((672,172),(752,172),2.4)
    # ---- 1. PRODUCT & BA ----
    area(392,224,490,252,.73,.06,walnut,.03);[area(a,232,a+6,244,0,.73,black) for a in (410,466)]
    for i in range(5):
        px=401+i*20;mchair(px,207,PI);mchair(px,269,0)
        for py in (229,247): box(P(px,py,.798),(.34,.23,.012),steel)
    mchair(376,238,-H);mchair(507,238,H)
    for px in (415,465): pendant(px,238,2.2,.17,white);ball(P(px,238,2.08),.07,warm)
    panel(438,174,1.7,2.0,.95,'gantt');panel(527,238,1.6,1.5,.9,'flow',-H)
    area(345,205,357,265,0,.8,walnut,.02);plant(515,190,1.1);plant(358,286,1.0)
    b01_ba(372,395,H);b01_ba(445,398,0);b02_flowwall(407,330,0,2.3)
    for i in range(4): area(362+i*26,310,385+i*26,318,0,1.0,ash,.02)
    plant(476,418,.9)
    # ---- 2. UI/UX & BRAND ----
    for px in (562,606): b03_figma(px,204,0);b03_figma(px,262,PI) if False else None
    for px in (566,610): b03_figma(px,268,0)
    b03_figma(650,250,-H)
    panel(640,174,1.75,1.9,1.05,'swatch');panel(560,174,1.8,.9,.9,'figma')
    b04_dsboard(652,207,-.55);b05_kiosk(652,336,-.4);plant(540,180,1.1)
    # phone booth
    fl(676,176,748,255,parq,.004);b01_like=grp(X(728),Y(205),-H);box((0,0,.75),(1.1,.55,.04),ash,b01_like);mon(b01_like,0,.1,.775,'web',0,.55);chair(X(708),Y(205),-H,black)
    for a,b in [((676,176),(748,176)),((748,176),(748,255)),((676,255),(748,255))]: wallseg(a,b,.08,ash,.2,2.45)
    # ---- 3. FRONTEND & INTERACTIVE WEB ----
    for px,py,rz in [(785,208,H),(790,262,H*.75),(850,268,0),(905,272,0),(968,218,-H),(960,266,-H*.6)]: b06_webgl(px,py,rz)
    b07_demo(875,188,0,3.4)
    for a,b in [((756,174),(1002,174))]: wallseg(a,b,.05,teal_led,.04,2.85);wallseg((756,174),(756,300),.05,teal_led,.04,2.55);wallseg((1001,174),(1001,300),.05,teal_led,.04,1.35)
    for i in range(4):
        e=grp(X(988),Y(232+i*18),-H);box((0,0,.75),(.75,.45,.04),walnut,e);box((0,0,.37),(.6,.06,.72),navy,e);box((0,-.04,.78),(.32,.22,.012),steel,e);quad((0,.09,.88),.3,.19,S['web3d'],e,rot=(-.2,0,0))
    plant(768,185,1.0)
    # ---- 4. BACKEND & DATABASE ----
    for px,py,rz in [(373,478,0),(422,478,0),(373,520,PI),(422,520,PI),(372,618,0),(372,652,PI)]:
        b08_backend(px,py,rz) if py not in (520,) else b08_backend(px,py+4,rz)
    for px,rz in [(476,H),(506,-H),(560,H),(590,-H)]:
        for py in (592,650): b08_backend(px,py,rz)
    b09_glassboard(590,452,0,2.2);area(345,436,462,446,0,.95,walnut,.02)
    for i in range(8): area(348+i*14,437,358+i*14,445,.95,.2,random.choice([black,steel,white]))
    wallseg((342,560),(342,640),.001,navy);panel(342,548,1.9,1.6,.95,'flow',H)
    for px,py in [(358,674),(470,438),(612,556),(520,560)]: plant(px,py,1.05)
    # ---- COFFEE CORE (18) ----
    greenpanel((527,434),(527,500),2.3,550);greenpanel((652,352),(702,352),2.7,500);greenpanel((702,352),(702,398),2.7,400)
    area(540,350,640,366,0,.9,walnut,.02);area(538,348,642,368,.9,.05,marble);area(540,368,556,470,0,.9,walnut,.02);area(538,366,558,472,.9,.05,marble)
    for z in (1.6,2.0): area(548,348,636,356,z,.035,ash);area(548,354,636,356,z-.03,.012,warm)
    wallseg((538,346),(642,346),2.5,walnut,.12)
    for i in range(26): cyl(P(550+i*3.3,352,random.choice([1.72,2.12])),.05,U(.13,.22),random.choice([potw,ash,leafs[2],black]),seg=10)
    area(566,350,590,364,.95,.36,steel,.05);area(569,352,587,366,1.05,.06,black);area(596,351,606,362,.95,.42,black,.03);area(542,440,554,458,.95,.02,black)
    area(590,412,612,494,0,.98,marble,.02);area(586,408,616,498,.98,.07,marble,.02);area(612,412,614,494,.1,.02,warm)
    area(595,430,607,448,1.05,.008,steel);rod(P(597,440,1.05),P(597,440,1.33),.015,steel);rod(P(597,440,1.33),P(606,440,1.3),.015,steel)
    for py in (420,437,454,471,488):
        cyl(P(627,py,.74),.18,.08,walnut);rod(P(627,py,0),P(627,py,.73),.035,black);cyl(P(627,py,.02),.2,.03,black)
    for py in (425,455,485): pendant(602,py,2.15,.17)
    for py in (430,478):
        rtable(X(668),Y(py),.52,.74,marble);mug(X(668),Y(py),.77)
        for dx,rz in [(-17,-H),(17,H),(0,PI)]: seatchair(X(668+dx),Y(py-16 if dx==0 else py),rz,walnut)
    planter(690,470,702,500,.55);planter(520,346,532,372,.55)
    # ---- 5. DEVOPS, CLOUD & SECURITY ----
    for px in (826,848,870,892):
        for py in (322,348): b10_rack(px,py,0)
    for px in (762,784,826,848,870,892):
        for py in (415,445): b10_rack(px,py,H*0)
    for a,b in [((820,335),(900,335)),((758,430),(900,430))]: cable_tray(a,b,2.3)
    cable_tray((862,335),(862,430),2.3)
    for py in (375,478): area(755,py,905,py+3,.014,.004,teal_led)
    b11_noc(996,335,492);b12_soc(912,412,0,1.9,5)
    wallseg((925,345),(925,375),1.0,black,.1);plant(722,488,.8)
    # ---- 6. WEB QA & AUTOMATION ----
    for py in (568,612,655): b14_matrix(649,py,H)
    for px in (688,725,762):
        b13_qa(px,612,0);b13_qa(px,656,PI) if False else b13_qa(px,662,0)
    b13_qa(822,590,-H);b13_qa(822,640,-H)
    for i,k in enumerate(('data','data','code','web','data','world')): panel(736+(i%3)*34,545,1.5+(i//3)*.66,1.32,.6,k)
    for i,px in enumerate((706,724,748)): e=grp(X(px),Y(562),0);box((0,0,.75),(.7,.45,.04),white,e);box((0,0,.37),(.6,.3,.72),white,e);box((0,0,.9),(.34,.04,.24),black,e,rot=(-.2,0,0));quad((0,-.025,.9),.3,.2,S['web'],e,rot=(-.2,0,0))
    plant(826,672,1.05);area(806,548,818,562,0,.55,black,.03)
    # ---- 7. CONTENT, SEO & GROWTH ----
    b16_round(925,556,1.1)
    wallseg((880,502),(960,502),2.2,terra_c,.14);panel(900,505,1.55,.95,1.0,'funnel');panel(940,505,1.55,.95,1.0,'heat')
    area(955,505,1000,515,0,.72,ash,.02);b15_seo(866,532,0)
    for i,(px,py) in enumerate([(850,515),(866,512),(860,520)]): area(px,py,px+10,py+4,1.4+i*.2,.5,random.choice([terra_c,cream_w,terra_s]))
    b17_lounge()
    for px,py in [(988,515),(852,585),(988,672),(850,672)]: plant(px,py,1.05)
    # hành lang
    for px,py in [(500,318),(690,318),(496,525),(692,525),(775,525)]: plant(px,py,.85)
    for px,py,z in [(620,324,0),(740,520,0),(505,460,0)]: area(px-1,py-10,px+1,py+10,.015,.004,warm)
    A='TT_WebStudio'
    anchor(A,'ws-ba','1. PRODUCT & BA','Phân tích nghiệp vụ & sản phẩm',438,240,1.6)
    anchor(A,'ws-ux','2. UI/UX & BRAND','Thiết kế giao diện & trải nghiệm',600,235,1.8)
    anchor(A,'ws-fe','3. FRONTEND & WEB 3D','Lập trình giao diện',875,215,2.2)
    anchor(A,'ws-be','4. BACKEND & DATABASE','Hệ thống & dữ liệu',460,590,1.6)
    anchor(A,'ws-ops','5. DEVOPS & SECURITY','Hạ tầng cloud & bảo mật',860,385,2.4)
    anchor(A,'ws-qa','6. WEB QA & AUTOMATION','Kiểm thử chất lượng web',735,620,1.5)
    anchor(A,'ws-seo','7. CONTENT, SEO & GROWTH','Nội dung & tăng trưởng',920,590,1.7)
    anchor(A,'ws-core','COFFEE CORE','Pantry & vườn đứng',610,430,2.0)
    studio((0,-.3,0),(.34,-.73,.60),82)
