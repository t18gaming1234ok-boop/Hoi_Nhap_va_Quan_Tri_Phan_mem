
# ============ 3. TOÀ Y TẾ 22 x 16 ============
def mchair(px,py,rz): chair(X(px),Y(py),rz,medteal)
def bedm(px,py,rz=0,icu=False):
    e=grp(X(px),Y(py),rz)
    box((0,0,.3),(.8,1.7,.14),steel,e,bev=.04)
    for sx in (-.38,.38):
        for sy in (-.85,.85): cyl((sx,sy,.09),.09,.06,black,e,rot=(0,H,0));rod((sx,sy,.1),(sx,sy*.9,.3),.028,white,e)
    box((0,0,.45),(.95,2.05,.18),white,e,bev=.07,seg=3);box((0,-.28,.6),(.88,1.4,.13),plaster,e,bev=.05,seg=3)
    box((0,-.5,.68),(.91,.95,.035),medteal,e,bev=.015);box((0,.62,.66),(.88,.66,.13),plaster,e,bev=.05,seg=3,rot=(.22,0,0));box((0,.82,.8),(.55,.34,.11),white,e,bev=.05,seg=3)
    for sy in (-1.06,1.06): box((0,sy,.66),(.98,.07,.55 if sy>0 else .42),white,e,bev=.04);box((0,sy*1.04,.7),(.5,.012,.16),medteal,e)
    for sx in (-.5,.5):
        for a,b in [(-.35,-.05),(.2,.55)]: rod((sx,a,.82),(sx,b,.82),.02,white,e);rod((sx,a,.5),(sx,a,.82),.016,steel,e);rod((sx,b,.5),(sx,b,.82),.016,steel,e)
def iv(px,py):
    x,y=tstand(px,py,1.85)
    for s in (-.1,.1): rod((x,y,1.85),(x+s,y,1.85),.01,steel);box((x+s,y,1.66),(.11,.05,.24),glassf,bev=.04)
def cart(px,py,rz=0,crash=False):
    e=grp(X(px),Y(py),rz)
    if crash:
        box((0,0,.55),(.7,.5,.82),red,e,bev=.04)
        for k in range(5): box((0,-.255,.26+k*.145),(.6,.012,.11),red,e);box((0,-.268,.29+k*.145),(.34,.012,.018),steel,e)
        box((0,0,1.08),(.42,.3,.2),white,e,bev=.05);quad((0,-.152,1.1),.2,.13,S['wave'] if 'wave' in S else S['data'],e)
    else:
        box((0,0,.2),(.55,.5,.1),steel,e,bev=.04);rod((0,0,.22),(0,0,.95),.07,white,e);box((0,-.05,.95),(.62,.48,.1),white,e,bev=.04,rot=(.15,0,0))
        for i in range(24): box((-.2+(i%8)*.057,-.2+(i//8)*.05,1.02),(.035,.03,.02),dsofa,e,bev=0)
        rod((0,.15,1.0),(0,.18,1.32),.03,white,e);box((0,.18,1.52),(.6,.06,.42),white,e,bev=.02);quad((0,.145,1.52),.54,.36,S['rig'],e)
    for sx in (-.24,.24):
        for sy in (-.2,.2): ball((sx,sy,.055),.055,black,e)
def curtain(px0,py0,px1,py1):
    cx,cy,L,an=seg_of((px0,py0),(px1,py1))
    for i in range(int(L/.11)):
        t=(i+.5)*.11-L/2;off=.04*(i%2)
        box((cx+math.cos(an)*t-math.sin(an)*off,cy+math.sin(an)*t+math.cos(an)*off,1.2),(.12,.025,1.85),medteal,rz=an,bev=.008)
    wallseg((px0,py0),(px1,py1),.035,steel,.035,2.15)
def waiting(px,py,n,rz,step=(0,15)):
    for i in range(n):
        e=grp(X(px+step[0]*i),Y(py+step[1]*i),rz)
        box((0,0,.43),(.55,.5,.09),medteal,e,bev=.04,seg=3);box((0,-.25,.75),(.55,.08,.46),medteal,e,bev=.04,seg=3)
        for sx in (-.27,.27): rod((sx,-.2,0),(sx,-.2,.45),.02,oak,e);rod((sx,.2,0),(sx,.2,.62),.02,oak,e);box((sx,0,.64),(.05,.46,.04),oak,e)
def cabinet_glass(px,py,w,rz=0,tall=2.1):
    e=grp(X(px),Y(py),rz)
    box((0,0,.45),(w,.45,.9),oak,e,bev=.015);box((0,0,.915),(w+.04,.49,.035),white,e);box((0,.2,(tall+.9)/2),(w,.05,tall-.9),white,e)
    for sx in (-w/2,0,w/2): box((sx,0,(tall+.9)/2),(.035,.42,tall-.9),white,e)
    for z in (1.0,1.36,1.72,tall):
        box((0,0,z),(w,.42,.025),white,e)
        if z<tall:
            for i in range(int(w/.11)): 
                if R()<.85: box((-w/2+.08+i*.11,U(-.05,.08),z+.1),(.075,.1,U(.1,.18)),random.choice([white,medteal,blue,potw,orange2,red]),e,bev=.012)
    box((0,-.215,(tall+.95)/2),(w,.008,tall-.95),glass,e,bev=0)
    for i in range(int(w/.5)): box((-w/2+.3+i*.5,-.232,.5),(.02,.014,.22),steel,e)
def curved_desk(cx,cy,r,a0,a1,h=1.05,base=None):
    n=14
    for i in range(n):
        a=a0+(a1-a0)*i/n;b=a0+(a1-a0)*(i+1)/n
        p=(cx+math.cos(a)*r*17.7,cy-math.sin(a)*r*16);q=(cx+math.cos(b)*r*17.7,cy-math.sin(b)*r*16)
        wallseg(p,q,h,base or oak,.4);wallseg(p,q,.06,white,.52,h);wallseg(p,q,.07,steel,.42);wallseg(p,q,.1,medteal,.42,h-.22)
def build_medical():
    begin('TT_Medical',17.7,16,350,578)
    poly([(155,450),(545,450),(545,706),(155,706)],-.5,0,slabm);fl(157,452,543,704,mat('med_floor2',0xd9d0bd,.4))
    for a,b,h in [((155,450),(545,450),2.9),((545,450),(545,706),1.0),((155,450),(155,706),2.6),((155,706),(182,706),1.0),((228,706),(545,706),.9)]:
        A(a,b,h,plaster,.2)
    glazing((182,706),(228,706),2.3,.8,door=True)
    for px in (205,330,470): glazing((px-22,450),(px+22,450),2.4,.8)
    # vách ngăn
    def W(a,b,h=2.3,m=None): wallseg(a,b,h,m or plaster,.13);wallseg(a,b,.04,slabm,.16,h)
    W((272,450),(272,528));W((418,450),(418,528));W((155,528),(200,528));W((228,528),(272,528));W((272,528),(292,528),1.1);glazing((292,528),(380,528),2.0,1.1);W((380,528),(392,528),1.1);W((414,528),(418,528));W((466,528),(545,528),1.6)
    W((230,528),(230,562));W((155,562),(206,562));W((424,558),(545,558),1.3);W((424,558),(424,590));W((424,612),(424,628),1.3);W((424,628),(545,628),1.6);W((424,640),(424,706),1.6)
    W((328,645),(352,645),1.6);W((374,645),(420,645),1.6);W((328,645),(328,706),1.6);W((376,645),(376,706),1.6);W((300,645),(300,706),.0001)
    # --- phòng khám ---
    fl(159,454,270,526,medfloor,.004);area(159,452,230,456,0,2.7,tealw)
    a22_like=grp(X(208),Y(482),0);box((0,0,.74),(1.4,.7,.05),oak,a22_like);box((-.62,0,.36),(.05,.62,.72),white,a22_like);box((.5,0,.36),(.34,.6,.7),oak,a22_like);mon(a22_like,-.2,.12,.77,'web',0,.5);keys(a22_like,-.1,-.16,.785,.36)
    mchair(208,467,PI);mchair(196,502,0);person(208,468,PI,white,True)
    e=grp(X(252),Y(494),0);box((0,0,.2),(.5,1.3,.36),white,e,bev=.06);box((0,0,.62),(.68,1.25,.16),medteal,e,bev=.07,seg=3);box((0,.82,.78),(.66,.55,.14),medteal,e,bev=.06,seg=3,rot=(.45,0,0));box((0,-.82,.56),(.6,.4,.12),medteal,e,bev=.05)
    cyl(P(232,500,.5),.2,.1,medteal);rod(P(232,500,0),P(232,500,.45),.03,steel)
    x,y=tstand(262,470,1.7);ring=[(x-.25+math.cos(a)*.17,y+math.sin(a)*.17,1.72) for a in np.linspace(0,2*PI,17)]
    for p,q in zip(ring,ring[1:]): rod(p,q,.028,white)
    cabinet_glass(177,458,1.0,0)
    # --- cấp cứu ---
    fl(274,452,416,526,medfloor,.004);area(274,452,416,456,0,2.9,tealw);bedm(343,483,0,True);iv(318,468);iv(372,468);cart(385,500,-.3,True);cart(303,492,.4,False)
    rod(P(352,466,2.9),P(348,488,2.5),.03,white);cyl(P(345,492,2.38),.32,.09,white,seg=32)
    for i in range(6): cyl(P(345+math.cos(i)*3.4,492+math.sin(i)*3,2.33),.06,.02,warm)
    for px in (281,393): area(px,456,px+22,466,1.7,.6,white,.03);area(px,456,px+22,470,0,.9,white,.02)
    area(322,455,366,457,1.25,.22,white);[area(px,457,px+4,458,1.3,.1,random.choice([ledg,led,red])) for px in range(326,362,8)]
    person(318,500,.5,medteal);person(400,478,1.9,white)
    # --- lưu bệnh 3 giường ---
    area(420,452,543,456,0,2.9,plaster);area(420,456,543,458,1.15,.26,white)
    for i,px in enumerate((442,483,524)):
        bedm(px,490,0);area(px-6,458,px+6,459,1.2,.14,medteal);x0=px-20
        area(px+11,462,px+18,476,0,.62,oak,.02);iv(px-16,472)
        curtain(px+20,456,px+20,515)
    curtain(422,456,422,515)
    e=grp(X(462),Y(514));box((0,0,.8),(.6,.45,.035),oak,e);rod((-.2,0,.03),(-.2,0,.8),.025,steel,e);box((0,0,.03),(.55,.4,.04),steel,e)
    # --- WC ---
    fl(157,530,228,560,greym,.006)
    for px in (168,188): area(px,532,px+9,542,0,.42,white,.1);area(px,530,px+9,534,.42,.4,white,.03)
    area(204,532,226,540,0,.85,white,.02);panel(215,529,1.6,.8,.7,'board')
    # --- 10 quầy tiếp đón & sảnh chờ ---
    area(155,575,160,660,0,2.7,tealw);box(P(162,612,1.8),(.04,.9,.26),white);box(P(162,612,1.8),(.04,.26,.9),white)
    for i in range(26): area(158,664+i*1.5,162,665+i*1.5,0,2.4,oak,.004)
    curved_desk(228,612,1.65,PI*1.12,PI*1.88)
    e=grp(X(228),Y(619),PI);box((0,0,.74),(1.5,.5,.05),white,e);mon(e,-.3,0,.77,'web',0,.45);mon(e,.3,0,.77,'ux',0,.45)
    mchair(218,603,PI);mchair(246,603,PI);person(218,604,PI,white,True)
    waiting(169,568,4,0,(14,0));waiting(170,668,3,H,(0,11)) if False else None;waiting(282,652,4,H,(0,13));waiting(311,652,4,-H,(0,13))
    person(282,665,H,dsofa,True);person(205,646,0,teal)
    x,y=tstand(268,588,1.0);box((x,y,1.15),(.42,.1,.55),white,bev=.03);quad((x,y-.055,1.17),.34,.42,S['ux'])
    # --- 15 trạm điều dưỡng ---
    curved_desk(355,590,2.35,PI*.08,PI*.92);curved_desk(355,592,2.35,PI*1.2,PI*1.8)
    for px,py,rz in [(327,575,.5),(355,566,0),(383,575,-.5)]:
        e=grp(X(px),Y(py),rz);box((0,0,.76),(.95,.55,.045),white,e);mon(e,0,.1,.78,random.choice(['web','data']),0,.5);keys(e,0,-.14,.795,.3)
        mchair(px,py+18,0);
    person(327,593,0,medteal,True);person(383,593,0,white,True);person(355,628,PI,medteal)
    panel(355,529,1.95,1.1,.6,'data')
    # --- 18 quầy xét nghiệm ---
    area(478,531,543,546,0,.86,white,.02);area(477,530,543,548,.86,.045,slabm)
    for i in range(4): area(481+i*15,547,492+i*15,548,.45,.03,steel)
    cabinet_glass(510,534,2.6,0,2.0)
    e=grp(X(490),Y(541));box((0,0,.94),(.22,.3,.06),white,e,bev=.02);rod((0,.08,.95),(0,.05,1.28),.04,white,e);rod((0,.05,1.28),(0,-.08,1.34),.03,black,e);box((0,-.03,1.05),(.14,.14,.02),black,e)
    cyl(P(522,541,1.0),.16,.18,white,seg=32);cyl(P(522,541,1.1),.13,.04,glassf,seg=32)
    for i in range(7): cyl(P(500+i*2.4,542,1.0),.018,.14,random.choice([red,blue,medteal]))
    area(535,536,541,545,.9,.28,yellow,.04);cyl(P(505,553,.55),.2,.09,white);rod(P(505,553,0),P(505,553,.5),.03,steel)
    # --- 16 nhà thuốc ---
    cabinet_glass(470,566,2.3,0);cabinet_glass(538,596,2.0,-H)
    area(432,564,445,578,0,1.45,white,.04);area(433,577,444,579,.25,1.05,glassf)
    area(448,598,506,610,0,1.0,oak,.02);area(446,596,508,612,1.0,.05,white);person(478,590,0,white);mon(grp(X(465),Y(603),0),0,0,1.06,'data',0,.42)
    # --- 17 vật lý trị liệu ---
    for py in (655,684):
        e=grp(X(462),Y(py),H)
        box((0,0,.62),(.68,1.6,.14),medteal,e,bev=.07,seg=3);box((0,.96,.72),(.66,.45,.12),medteal,e,bev=.06,seg=3,rot=(.35,0,0))
        for sx in (-.28,.28):
            for sy in (-.7,.7): box((sx,sy,.3),(.09,.09,.58),oak,e)
        box((0,0,.2),(.6,1.45,.04),oak,e)
    e=grp(X(505),Y(668),0);box((0,0,.14),(.75,1.7,.16),black,e,bev=.04);box((0,-.05,.23),(.55,1.4,.02),mesh_bk,e)
    for sx in (-.36,.36): rod((sx,.7,.2),(sx,.85,1.25),.035,steel,e);rod((sx,.82,1.1),(sx,.3,1.02),.025,black,e)
    box((0,.86,1.35),(.55,.1,.3),black,e,bev=.03,rot=(-.3,0,0));quad((0,.795,1.36),.4,.2,S['data'],e)
    e=grp(X(532),Y(668),0);box((0,0,.05),(.3,1.0,.08),steel,e,bev=.03);cyl((0,.28,.36),.27,.14,white,e,seg=32,rot=(0,H,0));rod((0,.28,.36),(0,.42,1.15),.04,white,e);rod((-.25,.42,1.15),(.25,.42,1.15),.022,black,e);rod((0,-.3,.1),(0,-.35,.85),.035,steel,e);box((0,-.35,.9),(.22,.3,.08),black,e,bev=.04)
    for i in range(4): ball(P(432+i*6,698,.3),.28,[medteal,blue,red,yellow][i])
    curtain(486,640,486,672) if False else None
    person(445,668,-H,medteal);person(336,690,0,plaster) if False else None
    # chất thải y tế + WC
    for px,py,m in [(388,655,yellow),(400,655,red),(412,655,medteal)]: area(px-4,py-5,px+4,py+5,0,.8,m,.05)
    for px in (340,362): area(px-5,692,px+5,702,0,.42,white,.1)
    for px,py in [(166,580),(166,694),(262,540),(415,640),(534,698),(296,455)]: plant(px,py,.9)
    anchor('TT_Medical','md-triage','TIẾP ĐÓN & PHÂN LOẠI','Sảnh chờ bệnh nhân',225,612,1.9)
    anchor('TT_Medical','md-exam','PHÒNG KHÁM','Bác sĩ tư vấn',215,488,1.8)
    anchor('TT_Medical','md-er','CẤP CỨU','Giường ICU & xe cấp cứu',343,485,2.4)
    anchor('TT_Medical','md-ward','LƯU TRÚ HỒI SỨC','3 giường có rèm',483,490,2.0)
    anchor('TT_Medical','md-nurse','TRẠM Y TÁ','Trung tâm điều phối',355,578,1.9)
    anchor('TT_Medical','md-pharm','NHÀ THUỐC & XÉT NGHIỆM','Dược phẩm & lab',495,575,2.2)
    anchor('TT_Medical','md-physio','VẬT LÝ TRỊ LIỆU','Phục hồi chức năng',485,670,1.5)
    studio((0,-.2,0),(-.40,-.70,.66),66,exposure=-.45)
