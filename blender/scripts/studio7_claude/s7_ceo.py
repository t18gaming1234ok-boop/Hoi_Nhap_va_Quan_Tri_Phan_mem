
# ======== PHÒNG GIÁM ĐỐC THÀNH 28 x 22 ========
def exec_chair(px,py,rz,m=None):
    """ghế da cognac lưng cao; mặt hướng +Y cục bộ"""
    m=m or cognac;e=grp(X(px),Y(py),rz)
    for i in range(5):
        a=i*2*PI/5;rod((0,0,.12),(math.cos(a)*.34,math.sin(a)*.34,.06),.022,gold,e);ball((math.cos(a)*.34,math.sin(a)*.34,.035),.034,black,e)
    cyl((0,0,.28),.035,.34,gold,e);box((0,0,.5),(.6,.56,.13),m,e,bev=.06,seg=3)
    box((0,-.29,.94),(.54,.13,.78),m,e,rot=(.11,0,0),bev=.065,seg=3);box((0,-.34,1.38),(.38,.12,.22),m,e,rot=(.11,0,0),bev=.055,seg=3)
    for k in range(3): box((0,-.215-k*.02,.72+k*.2),(.5,.012,.012),brownl,e,bev=0)
    for s in (-.34,.34): rod((s,-.16,.55),(s,-.16,.72),.02,gold,e);box((s,0,.74),(.08,.42,.05),m,e,bev=.022)
def dining_chair(x,y,rz,m=None):
    m=m or cognac;e=grp(x,y,rz)
    for sx in (-.2,.2):
        for sy in (-.19,.19): rod((sx*1.15,sy*1.15,0),(sx,sy,.44),.015,gold,e)
    box((0,0,.49),(.5,.48,.11),m,e,bev=.05,seg=3)
    for i in range(6):
        a=PI+PI*(i+.5)/6;box((math.cos(a)*.26,math.sin(a)*.25,.76),(.16,.08,.46),m,e,rz=a+H,bev=.038,seg=3)
def chain(pts,h,m,t=.16,z=0):
    for a,b_ in zip(pts,pts[1:]): wallseg(a,b_,h,m,t,z)
def slat_chain(pts,h,depth=.1):
    chain(pts,h,walnut,.2)
    for a,b_ in zip(pts,pts[1:]):
        cx,cy,L,an=seg_of(a,b_);nx,ny=math.sin(an),-math.cos(an)
        for i in range(int(L/.14)):
            u=-L/2+.07+i*.14;box((cx+math.cos(an)*u+nx*depth,cy+math.sin(an)*u+ny*depth,h/2),(.07,.09,h-.12),dwood,rz=an,bev=.01)
        wallseg((a[0]+nx*4,a[1]-ny*4),(b_[0]+nx*4,b_[1]-ny*4),.04,warm,.04,h-.09)
def arc_px(cx,cy,r,a0,a1,n=12):
    return [(cx+math.cos(a0+(a1-a0)*i/n)*r*X_S,cy-math.sin(a0+(a1-a0)*i/n)*r*Y_S) for i in range(n+1)]
def curved_sofa(cx,cy,r,a0,a1,m=None,n=9):
    m=m or sofam;x,y=X(cx),Y(cy)
    for i in range(n):
        a=a0+(a1-a0)*(i+.5)/n;w=abs(a1-a0)/n*(r+.2)
        def at(rr,z): return (x+math.cos(a)*rr,y+math.sin(a)*rr,z)
        box(at(r,.26),(.92,w+.06,.3),m,rz=a,bev=.1,seg=3);box(at(r+.38,.68),(.25,w+.1,.56),m,rz=a,bev=.11,seg=4);box(at(r-.05,.45),(.72,w-.02,.14),m,rz=a,bev=.065,seg=3)
        if i in (1,n-2): box(at(r+.2,.72),(.14,.42,.34),cognac,rz=a+U(-.15,.15),bev=.07,seg=3)
        if i%3==0: cyl((*at(r,.06)[:2],.06),.04,.12,gold)
def pendant(px,py,z=2.3,r=.16):
    x,y=X(px),Y(py);rod((x,y,z),(x,y,3.2),.006,black);ball((x,y,z-.05),r,warm)
def deck_(pts):
    poly(pts,-.55,-.03,mat('slab_stone',0xcfccc6,.6));poly(pts,-.03,.006,teak)
def lounger(px,py,rz):
    e=grp(X(px),Y(py),rz)
    for s in (-.34,.34):
        box((s,0,.26),(.07,1.9,.09),teak,e)
        for yy in (-.75,.65): box((s,yy,.12),(.07,.09,.24),teak,e)
    box((0,-.2,.35),(.7,1.35,.12),sofam,e,bev=.055,seg=3);box((0,.7,.55),(.7,.72,.12),sofam,e,rot=(.6,0,0),bev=.055,seg=3);box((0,.92,.73),(.5,.2,.1),white,e,rot=(.6,0,0),bev=.045)
def glass_rail(a,b_,h=1.05):
    cx,cy,L,an=seg_of(a,b_);e=grp(cx,cy,an)
    box((0,0,h/2),(L-.04,.022,h-.06),glass,e,bev=0);box((0,0,h),(L,.05,.035),steel,e)
    for i in range(int(L/1.5)+2):
        u=-L/2+i*L/(int(L/1.5)+1);box((u,0,h/2),(.035,.05,h),steel,e,bev=.006)
    box((0,0,.03),(L,.09,.07),white,e)
def drapes(a,b_,h=2.8):
    cx,cy,L,an=seg_of(a,b_)
    for i in range(int(L/.1)):
        u=-L/2+.05+i*.1;o=.05*(i%2)
        box((cx+math.cos(an)*u-math.sin(an)*o,cy+math.sin(an)*u+math.cos(an)*o,h/2),(.12,.05,h),sofam,rz=an,bev=.02)
def towel(px,py,z): box(P(px,py,z),(.04,.42,.55),white,bev=.015)
def bottle(x,y,z,m): cyl((x,y,z+.11),.045,.22,m,seg=8);cyl((x,y,z+.27),.016,.1,gold,seg=6)
def build_ceo():
    global brownl,X_S,Y_S
    X_S,Y_S=24.4,23.2
    brownl=mat('leather_brown',0x4b2c20,.4)
    begin('TT_CEO_Thanh',24.4,23.2,670,408,'_AG')
    # ---- sàn ----
    main=[(325,155),(1012,155),(1012,662),(775,662),(775,550),(478,550),(478,375),(325,375)]
    poly(main,-.55,-.02,mat('slab_stone',0xcfccc6,.6));poly(main,-.02,0,calac)
    deck_([(325,375),(478,375),(478,550),(571,550),(571,578),(325,578)])
    deck_([(571,550),(775,550),(775,662),(571,662)])
    fl(778,165,928,305,dfloor,.002);fl(575,165,772,303,calac,.002)
    # ---- tường bao ----
    A=lambda a,b_,h=3.0,m=None,t=.22: W_(a,b_,h,m or wall,t)
    for a,b_,m in [((465,160),(575,160),wall),((575,160),(775,160),wall),((775,160),(928,160),wall),((928,160),(1012,160),marble)]: A(a,b_,3.1,m)
    A((325,240),(325,375),3.1);A((1012,160),(1012,420),1.6,marble);A((1012,420),(1012,662),1.1);A((775,662),(1012,662),.5);A((775,578),(775,662),.6,None,.12)
    wallseg((465,160),(1012,160),.07,frame,.27,3.1);wallseg((325,240),(325,375),.07,frame,.27,3.1)
    windows((595,160),(765,160),.15,2.8,6);drapes((578,166),(598,166));drapes((752,166),(772,166))
    # ---- 1. PHÒNG GIÁM ĐỐC + 02 AI COMMAND WALL ----
    curve=[(325,268),(331,238),(345,212),(366,192),(395,176),(428,166),(465,162)]
    slat_chain(curve,3.0)
    for i,(a,b_) in enumerate(zip(curve[1:-1],curve[2:])):
        cx,cy,L,an=seg_of(a,b_);nx,ny=math.sin(an),-math.cos(an)
        for j,z in enumerate((1.2,1.95)):
            box((cx+nx*.21,cy+ny*.21,z),(L-.03,.04,.7),black,rz=an,bev=.006)
            quad((cx+nx*.235,cy+ny*.235,z),L-.1,.62,S[['data','world','gantt','funnel','data','world','code','data'][(i*2+j)%8]],rz=an)
    slat_chain([(465,162),(570,162)],3.0)
    for z in (.55,1.05,1.55,2.05,2.55):
        area(478,166,556,176,z,.04,walnut);area(478,166,556,168,z-.02,.012,warm)
        if z<2.5:
            for i in range(14):
                px=481+i*5.3
                if R()<.62: box(P(px,171,z+.2),(.1,.2,U(.24,.36)),random.choice([sofam,cognac,felt,walnut,teal]),bev=.008)
                elif R()<.4: cyl(P(px,171,z+.12),.06,.16,gold)
    W_((572,165),(572,300),3.0,walnut,.2)
    for k in (0,1): chain([(572,300),(528,335)],2.7,wall,.18) if k==0 else None
    area(362,228,548,340,.006,.012,rugm,.004)
    # bàn giám đốc cong ốp lam
    desk=[(416,292),(432,296),(452,291),(470,279),(482,262),(486,248)]
    for a,b_ in zip(desk,desk[1:]):
        wallseg(a,b_,.7,walnut,.66,.02);wallseg(a,b_,.06,walnut,.9,.74);wallseg(a,b_,.022,gold,.92,.72);wallseg(a,b_,.04,gold,.68,.02)
        cx,cy,L,an=seg_of(a,b_);nx,ny=math.sin(an),-math.cos(an)
        for i in range(int(L/.09)):
            u=-L/2+.05+i*.09
            for sg in (-1,1): box((cx+math.cos(an)*u+nx*.34*sg,cy+math.sin(an)*u+ny*.34*sg,.38),(.05,.035,.66),dwood,rz=an,bev=.006)
    e=grp(X(450),Y(282),.62+PI);box((0,0,.808),(.66,.42,.008),black,e);box((-.05,.1,.93),(.42,.02,.27),black,e,rot=(-.2,0,0));quad((-.05,.085,.93),.38,.23,S['data'],e,rot=(-.2,0,0));box((.45,-.05,.82),(.2,.28,.02),brownl,e)
    rod(P(478,258,.8),P(478,258,1.2),.012,gold);rod(P(478,258,1.2),P(470,264,1.28),.012,gold);cyl(P(469,265,1.23),.09,.1,gold,r2=.04)
    exec_chair(432,258,PI+.66)
    exec_chair(500,283,-H-PI*.04+PI) if False else None
    for px,py,rz in [(500,290,.95),(470,330,.45),(440,332,.15)]: armchair(X(px),Y(py),rz,cognac)
    rtable(X(478),Y(304),.26,.45,nero)
    plant(346,350,1.45);drapes((332,262),(332,330))
    # kính ra ban công + cửa
    glazing((327,375),(368,375),2.3,1.0);glazing((368,375),(452,375),1.1,1.0);glazing((452,375),(478,375),2.3)
    chain([(478,378),(512,345)],.9,wall,.16)
    # ---- 03 PHÒNG HỌP VIP ----
    W_((775,165),(775,305),2.9,walnut,.2)
    for a,b_ in [((575,305),(628,305)),((628,305),(672,305)),((706,305),(752,305))]: glazing(a,b_,2.6,.9)
    glazing((752,305),(772,305),2.6);glazing((572,300),(575,305),2.6) if False else None
    area(590,195,756,285,.006,.012,rugm,.004)
    area(612,222,736,258,.72,.07,calac,.035);area(640,232,708,248,0,.72,gold,.06);area(656,237,692,243,.795,.008,black)
    for i in range(4):
        px=627+i*31;exec_chair(px,206,PI);exec_chair(px,275,0)
    exec_chair(596,240,-H);exec_chair(752,240,H)
    cyl(P(674,240,.88),.09,.16,potw);shrub(X(674),Y(240),.96,.12,16,.1)
    area(626,166,722,178,.15,.6,walnut,.02);panel(674,164,1.85,2.3,1.1,'world')
    for px in (634,712): cyl(P(px,172,.95),.07,.3,gold,r2=.03)
    plant(590,180,1.4)
    # ---- 08 PHÒNG NGHỈ RIÊNG ----
    for i in range(5):
        y0=172+i*25
        area(779,y0,781,y0+24,0,2.7,dwood);area(781,y0,800,y0+2,0,2.7,walnut)
        area(781,y0,798,y0+24,2.68,.06,walnut);area(798,y0,800,y0+1,0,2.7,gold);area(800,y0,800.6,y0+24,0,2.7,frame) if False else None
        rod(P(790,y0+2,1.95),P(790,y0+23,1.95),.012,gold)
        for k in range(4): box(P(790,y0+5+k*5,1.45),(.55,.06,.9),random.choice([sofam,felt,navy,cognac,white]),bev=.02)
        area(782,y0+1,797,y0+23,.45,.03,walnut);area(782,y0+2,796,y0+3,2.62,.012,warm)
    area(812,160,916,166,0,2.9,sofam,.02)
    for px in range(826,906,16): area(px,166,px+1,168,.6,2.0,gold)
    area(806,190,920,268,.006,.012,rugm,.004)
    area(828,167,900,178,0,1.15,walnut,.04)
    area(832,178,896,240,.12,.3,walnut,.05);area(835,180,893,237,.42,.2,white,.1);area(835,204,893,238,.6,.07,sofam,.03);area(835,222,893,232,.66,.035,cognac,.015)
    for px in (850,878): area(px-10,183,px+10,197,.62,.14,white,.07);area(px-7,193,px+7,203,.66,.12,sofam,.055)
    for px in (814,912):
        area(px-9,172,px+9,190,0,.5,walnut,.03);cyl(P(px,181,.62),.04,.2,gold);cyl(P(px,181,.82),.13,.2,warm,r2=.09)
    area(830,290,890,302,0,.45,walnut,.02)
    W_((840,305),(905,305),.001,wall)
    for a,b_ in [((778,305),(808,305)),((842,305),(898,305))]: W_(a,b_,1.2,walnut,.16)
    plant(918,292,1.0)
    # ---- 08b PHÒNG TẮM SPA ----
    W_((928,165),(928,238),2.4,marble,.14);W_((928,268),(928,315),2.4,marble,.14);W_((928,315),(928,362),1.3,marble,.12);W_((928,362),(1012,362),2.0,marble,.14)
    e=grp(X(970),Y(183))
    cyl((0,0,.34),1,.62,white,e,r2=1.12,seg=40).scale=(.9,.42,1);cyl((0,0,.655),1,.02,poolt,e,seg=40).scale=(.86,.37,1)
    rim=[(math.cos(a)*.99,math.sin(a)*.47,.665) for a in np.linspace(0,2*PI,37)]
    for p,q in zip(rim,rim[1:]): rod(p,q,.045,white,e)
    rod((1.12,0,0),(1.12,0,.95),.025,gold,e);rod((1.12,0,.95),(.85,0,.95),.022,gold,e)
    area(993,206,1009,272,.55,.14,walnut,.02);area(992,204,1010,274,.82,.07,marble,.02);area(995,208,1008,270,.3,.03,walnut)
    for py in (222,254):
        cyl(P(999,py,.95),.17,.12,white,r2=.23,seg=28);rod(P(1006,py,.89),P(1006,py,1.15),.014,gold);rod(P(1006,py,1.15),P(1000,py,1.15),.014,gold)
        for k in range(3): towel(1001,py-8+k*8,.4) if False else None
    area(1006,208,1008,270,1.2,.9,warm);area(1005,211,1007,267,1.24,.82,mat('mirror',0xcfd8dc,.02,1))
    area(989,286,1004,300,0,.42,white,.1);area(1004,284,1009,302,.42,.4,white,.03)
    glazing((968,322),(968,360),2.1,1.0);rod(P(1002,345,0),P(1002,345,2.2),.015,gold);rod(P(1002,345,2.2),P(990,345,2.2),.015,gold);cyl(P(988,345,2.17),.13,.03,gold)
    towel(933,215,1.2);towel(933,285,1.2);plant(940,345,.8)
    # ---- tủ rượu (vách) ----
    W_((898,366),(898,425),2.6,walnut,.18);area(900,366,1008,374,0,2.7,dwood)
    for i in range(6):
        x0=902+i*13
        area(x0,374,x0+1,398,0,2.6,frame)
        for k,z in enumerate(np.arange(.28,2.4,.3)):
            area(x0+1,374,x0+13,396,z,.02,walnut);area(x0+2,375,x0+12,376,z+.03,.012,warm)
            for j in range(3): bottle(X(x0+3+j*3.6),Y(388),z+.02,random.choice([black,mat('wine_red',0x5a0f18,.2),mat('wine_green',0x1d3b25,.2)]))
        area(x0+1,397,x0+1.5,398,.1,2.45,gold);area(x0+12.5,397,x0+13,398,.1,2.45,gold)
    for k,z in enumerate((.5,1.0,1.5,2.0)):
        area(982,374,1008,394,z,.03,walnut);area(983,375,1007,376,z+.04,.012,warm)
        for j in range(5): bottle(X(985+j*5),Y(386),z+.03,random.choice([gold,crystal,potw]))
    area(900,372,1010,398,2.68,.08,walnut,.02)
    # ---- 06 ĐẢO BAR & PHÒNG ĂN ----
    area(992,425,1009,548,0,.9,nero,.02);area(905,425,992,437,0,.9,nero,.02)
    area(996,470,1006,500,.9,.02,black);area(940,427,965,436,.9,.4,steel,.05);area(946,429,958,440,1.02,.06,black)
    area(886,470,964,496,.96,.08,nero,.025);area(886,470,892,496,0,.96,nero);area(958,470,964,496,0,.96,nero);area(892,474,958,478,0,.96,walnut);area(892,496,958,497,.08,.02,warm)
    for px in (900,921,942): 
        x,y=X(px),Y(511);dining_chair(x,y,0) if False else None
        cyl((x,y,.76),.2,.1,cognac);box((x,y-.17,.98),(.38,.07,.3),cognac,bev=.035);rod((x,y,0),(x,y,.72),.028,gold);cyl((x,y,.02),.22,.03,gold)
    rod(P(940,478,1.04),P(940,478,1.34),.016,gold);rod(P(940,478,1.34),P(940,488,1.3),.016,gold);area(905,478,925,490,1.04,.01,steel)
    for px in (975,): area(px-10,525,px+10,545,0,.8,steel,.04);area(px-7,528,px+7,540,.8,.35,black,.03)
    area(876,565,968,636,.006,.012,rugm,.004)
    area(892,586,952,612,.72,.06,calac,.14);area(914,595,930,603,0,.72,gold,.08)
    for px in (902,922,942): dining_chair(X(px),Y(574),PI);dining_chair(X(px),Y(625),0)
    dining_chair(X(878),Y(599),-H);dining_chair(X(966),Y(599),H)
    cyl(P(922,599,.84),.07,.14,potw);shrub(X(922),Y(599),.9,.13,14,.1)
    pendant(905,599,2.35,.14);pendant(940,599,2.35,.14)
    W_((868,420),(898,420),.001,wall)
    for a,b_ in [((780,662),(850,662)),((865,662),(945,662)),((955,662),(1010,662))]: glazing(a,b_,.5,1.2)
    plant(792,642,1.5)
    # ---- 04 QUẦY LỄ TÂN ĐÁ ----
    W_((786,318),(866,318),2.8,marble,.16)
    for px in (790,862): area(px-1,320,px+1,322,0,2.75,warm)
    W_((866,318),(893,318),2.8,walnut,.2);W_((760,318),(786,318),2.8,walnut,.2)
    for k in range(8): area(761+k*3.2,320,762+k*3.2,323,.05,2.7,dwood);area(867+k*3.2,320,868+k*3.2,323,.05,2.7,dwood)
    rec=[(738,350),(748,372),(768,388),(794,396),(818,392),(830,380)]
    for a,b_ in zip(rec,rec[1:]):
        wallseg(a,b_,.96,calac,.55,.1);wallseg(a,b_,.08,warm,.5,.02);wallseg(a,b_,.07,calac,.68,1.06);wallseg(a,b_,.016,gold,.7,1.05)
    for px,py,rz in [(772,370,PI+.45),(803,376,PI)]:
        e=grp(X(px),Y(py),rz);mon(e,0,0,.9,'web',0,.55);exec_chair(px+(-6 if rz!=PI else 0),py-22,rz)
    cyl(P(826,372,1.25),.07,.24,potw);shrub(X(826),Y(372),1.36,.11,14,.1);plant(752,338,1.25);plant(872,345,1.3)
    # ---- 05 MÔ HÌNH THÁP TT ----
    area(610,420,790,545,.006,.012,rugm,.004)
    cx_,cy_=673,468
    area(cx_-27,cy_-25,cx_+27,cy_+25,0,.5,walnut,.03);area(cx_-29,cy_-27,cx_+29,cy_+27,.5,.07,gold,.015);area(cx_-25,cy_-23,cx_+25,cy_+23,.57,.03,calac,.01)
    area(cx_-20,cy_-18,cx_+20,cy_+18,.6,.02,hedge if 'hedge' in globals() else leafs[0]);area(cx_-13,cy_-11,cx_+13,cy_+11,.62,.12,calac,.02)
    x,y=X(cx_),Y(cy_)
    towerm=mat('tower_blue',0x1d4f86,.06,.75)
    for i in range(20):
        z=.76+i*.072;r=.2-.0035*i;box((x,y,z),(r*2,r*1.7,.062),towerm,bev=.025);box((x,y,z+.035),(r*2+.022,r*1.7+.022,.008),steel)
    box((x,y,2.24),(.18,.15,.08),gold,bev=.02);cyl((x,y,2.34),.008,.16,steel)
    for dx in (-25,25):
        for dy in (-23,23): area(cx_+dx-.6,cy_+dy-.6,cx_+dx+.6,cy_+dy+.6,.6,1.9,gold)
    pass
    for a,b_ in [((cx_-25,cy_-23),(cx_+25,cy_-23)),((cx_+25,cy_-23),(cx_+25,cy_+23)),((cx_+25,cy_+23),(cx_-25,cy_+23)),((cx_-25,cy_+23),(cx_-25,cy_-23))]: wallseg(a,b_,.02,gold,.03,2.48);wallseg(a,b_,.02,gold,.03,.6)
    # ---- 07 LOUNGE ----
    curved_sofa(592,430,1.9,math.radians(100),math.radians(236))
    curved_sofa(752,458,1.85,math.radians(-92),math.radians(16),cognac,8)
    for px,py,r,h,m in [(584,422,.55,.36,calac),(603,407,.33,.46,nero),(766,456,.4,.38,calac),(782,470,.27,.46,nero)]:
        x,y=X(px),Y(py);cyl((x,y,h),r,.06,m,seg=40);cyl((x,y,h/2),r*.55,h,gold,seg=28)
        box((x-.08,y,h+.045),(.26,.19,.03),random.choice([walnut,felt,cognac]),rz=U(0,3))
    cyl(P(551,470,.2),.4,.4,cognac,seg=28);cyl(P(614,378,.22),.28,.44,gold,seg=24);cyl(P(731,505,.24),.22,.48,gold,seg=24)
    # vách kính & cột ra sân
    glazing((478,380),(478,452),2.5,1.0);glazing((478,478),(478,546),2.5,1.0,door=True)
    glazing((484,550),(560,550),2.5,1.0);glazing((600,550),(648,550),1.1,1.0);glazing((706,550),(772,550),2.5,1.0)
    glazing((775,552),(775,578),2.3)
    for px,py in [(478,378),(478,465),(478,550),(580,550),(775,550),(575,305),(775,305),(775,160),(575,160),(928,160),(1012,662),(1012,420)]: area(px-7,py-7,px+7,py+7,0,1.3 if py>=540 else 2.9,white,.03)
    for px,py in [(498,532),(592,532),(760,532),(497,392)]: plant(px,py,1.15)
    # ---- 09 SÂN THƯỢNG & BỂ VÔ CỰC ----
    area(331,580,566,658,-.75,.14,poolt,.01)
    for a,b_,m_ in [((329,578),(568,578),marble),((329,660),(568,660),crystal),((329,578),(329,660),crystal),((568,578),(568,660),marble)]: wallseg(a,b_,.82,m_,.2 if m_==marble else .07,-.74)
    wallseg((329,660),(568,660),.04,steel,.11,.08);wallseg((329,578),(329,660),.04,steel,.11,.08)
    area(332,581,565,657,-.08,.05,poolw,.004);area(332,581,565,657,-.62,.02,poolt)
    for i in range(4): area(530+i*9,582,539+i*9,656,-.62,.48-i*.12 if i<4 else .1,white,.01)
    for px,py,rz in [(398,442,H+.3),(404,486,H+.3),(652,610,.42),(692,614,.42)]: lounger(px,py,rz)
    for px,py in [(418,462),(674,592)]: rtable(X(px),Y(py),.22,.4,teak);cyl(P(px,py,.5),.04,.16,crystal)
    for r_ in [(328,385,345,455),(328,500,345,570),(580,640,612,660),(628,642,730,660),(742,640,772,660),(452,382,474,395)]:
        planter(*r_,h=.5,s=.26)
    for px,py in [(336,393),(336,560),(760,648)]: plant(px,py,1.35)
    glass_rail((325,377),(325,576));glass_rail((571,662),(773,662));glass_rail((571,578),(571,660))
    # đèn hắt trần tường sau
    wallseg((470,164),(1010,164),.03,warm,.05,2.96);wallseg((327,240),(327,370),.03,warm,.05,2.96)
    C='TT_CEO_Thanh'
    anchor(C,'ceo-office','PHÒNG GIÁM ĐỐC','Bàn óc chó & kệ trưng bày',450,275,1.8)
    anchor(C,'ceo-ai','TƯỜNG ĐIỀU HÀNH AI','Màn hình cong 2 tầng',360,205,2.6)
    anchor(C,'ceo-vip','PHÒNG HỌP VIP','Bàn đá 10 ghế da',672,240,1.8)
    anchor(C,'ceo-suite','PHÒNG NGHỈ RIÊNG','Giường king & tủ kính',862,215,1.6)
    anchor(C,'ceo-spa','PHÒNG TẮM SPA','Bồn tắm đá độc lập',970,200,1.6)
    anchor(C,'ceo-tower','MÔ HÌNH THÁP TT','Tủ kính trung tâm',673,468,2.8)
    anchor(C,'ceo-bar','BAR & PHÒNG ĂN','Đảo đá đen & tủ rượu',925,485,1.8)
    anchor(C,'ceo-pool','BỂ BƠI VÔ CỰC','Sân thượng gỗ teak',448,618,1.0)
    studio((-.6,-.8,0),(.34,-.70,.66),92,exposure=-.2)
