
# ============ 2. TOÀ NHÀ BẢO VỆ 14 x 10 + khuôn viên ============
def build_security():
    begin('TT_Security',17.5,17.5,1000,218)
    poly([(735,88),(1268,88),(1268,350),(735,350)],-.6,-.02,slabm)
    fl(735,88,752,350,hedge);fl(752,88,858,350,asphalt,-.01);fl(858,286,1125,350,paver);fl(858,88,882,286,paver);fl(1125,95,1268,290,asphalt,-.005);fl(1125,290,1268,350,paver);fl(882,92,1122,278,ivory)
    for px in (756,852): area(px,88,px+2,350,0,.012,white)
    for py in range(100,345,34): area(804,py,808,py+18,.005,.008,white)
    poly([(795,305),(815,305),(815,318),(822,318),(805,334),(788,318),(795,318)],.004,.012,white)
    # tường nhà
    for a,b,h in [((882,92),(1122,92),3.0),((882,92),(882,185),2.8),((882,245),(882,275),2.8),((1122,92),(1122,278),2.4)]: A(a,b,h,plaster)
    for a,b in [((882,275),(938,275)),((988,275),(1122,275))]: wallseg(a,b,.9,plaster,.2);wallseg(a,b,.06,bronze,.22,.9)
    glazing((960,92),(1050,92),2.9,1.0);glazing((882,245),(882,185),2.7,.8,door=True)
    A((933,92),(933,192),2.6);A((933,192),(945,205),2.6);A((945,205),(968,205),2.6);A((1058,92),(1058,278),2.6);A((1058,128),(1122,128),2.2);A((1058,188),(1122,188),2.4)
    A((990,205),(1030,205),1.0);glazing((990,205),(1030,205),2.3,.7);A((1030,205),(1058,192),2.6)
    for px,py in [(882,92),(933,92),(1058,92),(1122,92),(1122,278),(882,275),(882,185),(882,245)]: area(px-5,py-5,px+5,py+5,0,3.1,bronze,.03)
    for a,b in [((882,92),(1122,92)),((882,92),(882,185))]: wallseg(a,b,.18,bronze,.3,3.0)
    # cổng vào có mái
    for py in (190,240): area(862,py-4,870,py+4,0,3.0,bronze,.03)
    area(856,182,884,248,3.0,.22,bronze,.03);area(857,183,883,247,2.98,.02,warm)
    # turnstiles
    for py in (192,212,232): area(868,py-3,892,py+3,0,1.0,steel,.05);area(870,py-3,876,py+3,1.0,.03,blk_g);area(871,py-1,874,py+1,1.03,.006,ledg)
    # 07 bốt gác
    for a,b in [((942,256),(984,256)),((984,256),(984,300)),((984,300),(942,300)),((942,300),(942,256))]:
        wallseg(a,b,.9,bronze,.12);glazing(a,b,2.3,.8,door=a==(942,300));wallseg(a,b,.09,bronze,.14,2.3)
    for px,py in [(942,256),(984,256),(984,300),(942,300)]: area(px-3,py-3,px+3,py+3,0,2.45,bronze,.02);ball(P(px,py+3,2.3),.1,blk_g)
    area(936,251,990,306,2.45,.22,bronze,.05);area(938,253,988,304,2.42,.035,warm);area(944,258,982,298,2.67,.08,black,.03)
    area(948,266,978,276,0,.82,mwood);mon(grp(X(963),Y(271),PI),0,0,.84,'cctv',0,.55);person(963,286,0,blue,True);chair(X(963),Y(288),0)
    # 08 SOC: tường màn hình cong + bàn console cong
    pts=[(938,118),(958,101),(985,94),(1012,94),(1038,101),(1055,118)]
    for i,(a,b) in enumerate(zip(pts,pts[1:])):
        wallseg(a,b,3.0,blk_g,.14);cx,cy,L,an=seg_of(a,b)
        for z in (1.35,2.2): quad((cx+math.sin(an)*.085,cy-math.cos(an)*.085,z),L-.08,.8,S['cctv' if (i+int(z))%3 else 'world'],rz=an)
    fl(936,95,1056,200,carpet,.004)
    pts=[(950,148),(966,135),(985,128),(1008,128),(1027,135),(1043,148)]
    for i,(a,b) in enumerate(zip(pts,pts[1:])):
        wallseg(a,b,.07,black,.75,.72);wallseg(a,b,.72,mesh_bk,.3);wallseg(a,b,.03,led,.32,.6)
        cx,cy,L,an=seg_of(a,b)
        e=grp(cx,cy,an);mon(e,-.22,.12,.8,'cctv',0,.42);mon(e,.24,.12,.8,random.choice(['data','cctv','world']),0,.42);keys(e,0,-.18,.81,.3)
        if i in (0,2,4):
            c=Vector((cx+math.sin(an)*.85,cy-math.cos(an)*.85));chair(c.x,c.y,an)
            if i!=4: pz=e; person(cx*0+(c.x)*17.5+1000,218-c.y*17.5,an,blue,True)
    # phòng thay đồ
    for i in range(6): area(886+i*7.6,95,893+i*7.6,108,0,2.0,steel,.02);area(891+i*7.6,108,892+i*7.6,109,.9,.25,black)
    area(890,135,925,143,.42,.06,mwood);[area(px,137,px+2,141,0,.42,steel) for px in (894,918)]
    area(886,160,900,188,0,.78,white,.02);mon(grp(X(893),Y(174),H),0,0,.8,'data',0,.5)
    # quầy tiếp nhận
    area(962,216,1024,230,0,1.05,mwood,.03);area(960,214,1026,232,1.05,.06,marble,.02);area(962,230,1024,231,.12,.03,warm)
    for px in (975,1005): mon(grp(X(px),Y(222),PI),0,0,1.11,'cctv',0,.45)
    person(990,207,PI,blue)
    # WC, pantry, họp giao ban
    fl(1060,95,1120,126,greym,.006);area(1100,98,1116,108,0,.45,potw,.08);area(1064,97,1082,106,0,.82,marble,.02)
    sofa(1085,176,1.8,0,dsofa);area(1064,132,1118,142,0,.9,mwood,.02);area(1062,130,1120,144,.9,.05,marble);area(1104,133,1116,142,.95,.4,black,.04)
    area(1076,212,1100,258,.72,.05,dwood,.02);area(1083,225,1093,245,0,.72,black)
    for py in (220,235,250): chair(X(1068),Y(py),-H);chair(X(1110),Y(py),H)
    panel(1118,230,1.6,1.6,1.0,'cctv',-H);board(1090,193,0,1.4)
    area(1008,250,1040,262,0,1.6,dwood,.02);[area(1010+i*6,252,1014+i*6,260,1.6,.22,random.choice([red,black,yellow])) for i in range(5)]
    # 06 barrier
    area(744,262,760,284,0,.14,paver,.03);area(747,266,757,280,.14,1.0,bronze,.05);area(749,270,755,276,1.14,.12,yellow)
    for i in range(14): area(757+i*6.6,271,764+i*6.6,275,.98,.09,red if i%2 else white,.02)
    area(850,266,858,280,0,.95,bronze,.04);area(760,296,848,302,0,.07,black,.02)
    for i in range(7): area(764+i*12,296,769+i*12,302,.07,.006,yellow)
    for px,py in [(742,238),(866,286),(742,310)]:
        area(px-4,py-4,px+4,py+4,0,1.2,bronze,.04);area(px-4.4,py-4.4,px+4.4,py+4.4,1.0,.05,warm);area(px-2,py+4,px+2,py+5,.6,.3,led)
    for px in range(875,1135,26): cyl(P(px,338,.45),.09,.9,steel);cyl(P(px,338,.86),.095,.05,warm)
    # 09 bãi xe tuần tra
    for py in (130,200,270): area(1145,py,1250,py+2,.002,.01,white)
    area(1248,130,1250,272,.002,.01,white)
    for py in (165,235):
        e=grp(X(1200),Y(py),0)
        box((0,0,.42),(2.3,1.15,.28),white,e,bev=.12,seg=3);box((.95,0,.68),(.55,1.1,.34),white,e,bev=.14,seg=3);box((-.95,0,.66),(.45,1.1,.3),white,e,bev=.08)
        for sx in (-.75,.8):
            for sy in (-.58,.58):
                cyl((sx,sy,.28),.28,.2,black,e,seg=24,rot=(H,0,0));cyl((sx,sy*1.03,.28),.13,.2,steel,e,rot=(H,0,0))
        for sx,sy in [(-.75,-.5),(-.75,.5),(.55,-.5),(.55,.5)]: rod((sx,sy,.56),(sx*.93,sy,1.88),.026,black,e)
        box((-.1,0,1.93),(1.75,1.2,.09),white,e,bev=.04);box((-.1,0,2.02),(.16,.8,.09),orange2,e,bev=.03)
        for sx in (.0,-.62): box((sx,0,.72),(.4,.9,.12),beige,e,bev=.05);box((sx-.2,0,1.0),(.1,.9,.5),beige,e,bev=.05)
        rod((.75,.22,.8),(.55,.22,1.05),.02,black,e);ball((.55,.22,1.07),1,black,e,(.04,.15,.15))
        area(1138,py-8,1146,py+8,0,1.35,white,.04);area(1145.5,py-4,1147,py+4,.9,.25,led)
        rod(P(1147,py,.8),P(1166,py+6,.5),.018,black)
    # hàng rào, cây
    fence((1130,92),(1266,92));fence((1266,92),(1266,292));fence((1130,292),(1266,292));fence((735,92),(752,92))
    hedgerow(1132,96,1262,118);hedgerow(1132,276,1262,288);hedgerow(737,95,750,255);hedgerow(1140,300,1262,344,.4);hedgerow(1000,292,1060,308);hedgerow(895,292,925,308)
    fence((1070,318),(1128,318),1.0)
    for px,py,s in [(1180,322,1.2),(1240,322,1.0),(912,300,.8),(1050,300,.8),(868,110,1.2)]: plant(px,py,s)
    person(920,215,-H,black);person(900,320,0,random.choice([teal,felt]))
    anchor('TT_Security','sc-soc','PHÒNG SOC / CCTV','Tường camera cong',996,105,3.2)
    anchor('TT_Security','sc-booth','CHỐT BẢO VỆ','Bốt gác 4 mặt kính',963,280,3.0)
    anchor('TT_Security','sc-barrier','BARIE KIỂM SOÁT','Làn xe ra vào',800,273,1.8)
    anchor('TT_Security','sc-turn','CỔNG NGƯỜI ĐI BỘ','Turnstiles sinh trắc',878,212,1.8)
    anchor('TT_Security','sc-brief','PHÒNG GIAO BAN','Họp đội an ninh',1090,235,1.8)
    anchor('TT_Security','sc-carts','BÃI XE TUẦN TRA','2 trụ sạc xe điện',1200,200,2.4)
    studio((0,-.2,0),(-.36,-.72,.6),90,exposure=-.05)
