import bpy,bmesh,math,random,os,sys,importlib.util
import numpy as np
from mathutils import Vector
WS=r'd:\VAN_PHONG_AI_3D-STUDIO_GAME'
random.seed(27);U=random.uniform;R=random.random;PI=math.pi;H=PI/2
old=bpy.data.scenes.get('TT_GameStudio')
if old:
    bpy.data.batch_remove(list(old.collection.all_objects))
    for c in list(old.collection.children): bpy.data.collections.remove(c)
    bpy.data.scenes.remove(old)
SC=bpy.data.scenes.new('TT_GameStudio');col=bpy.data.collections.new('GS_Level10');SC.collection.children.link(col)
# ---- nạp thư viện từ script Web Studio, đổi tiền tố vật liệu WS_ -> GS_ ----
lib=open(os.path.join(WS,'blender','scripts','webstudio_claude','build_webstudio.py'),encoding='utf-8').read()
lib=lib[lib.index('# ---------- textures & materials'):lib.index('# ==================== VỎ TẦNG')]
lib=lib.replace("'WS_'","'GS_'").replace("img(name+'_img',tex)","img('GS_'+name,tex)")
exec(lib)
def X(px): return (px-671.5)/25.82
def Y(py): return (379-py)/27.18
# ---- màn hình bổ sung ----
def tex2(kind):
    W,Hh=384,216;a=np.zeros((Hh,W,3));a[:]=rgb(0x0e1626)
    def rc(x,y,w,h,c): a[max(0,y):max(0,y+h),max(0,x):x+w]=rgb(c)
    cols=[0x4fc3f7,0xffca57,0xf06292,0x81e6a9,0xb39ddb]
    yy,xx=np.mgrid[0:Hh,0:W]
    if kind=='game':
        t=(yy/Hh)[...,None];a[:]=rgb(0x3a2a20)*(1-t)+rgb(0xf2a65a)*t
        for base,amp,c,f in ((95,38,0x2e4a57,47),(62,28,0x1f3a2a,29),(30,14,0x3b2f22,18)):
            m=yy<base+amp*np.sin(xx/f+base);a[m]=rgb(c)
        rc(180,30,24,40,0x10141c);rc(12,192,90,8,0x3ddc84);rc(300,12,70,44,0x0d1320)
    elif kind=='daw':
        for j,c in enumerate(cols+cols[:3]):
            y=12+j*24;rc(0,y,56,20,0x1c2740)
            x=60
            while x<370:
                w=random.randint(30,90);rc(x,y,min(w,378-x),20,0x1b3552)
                for k in range(x,min(x+w,378),3):
                    h=random.randint(2,16);rc(k,y+10-h//2,2,h,c)
                x+=w+6
    elif kind=='grade':
        rc(8,92,230,116,0x6b4a33);rc(8,92,230,40,0x243a30);rc(248,92,128,116,0x14203a)
        for i,c in enumerate((0x4fc3f7,0x81e6a9,0xf06292)):
            cx=60+i*130;r2=(xx-cx)**2+(yy-45)**2;m=(r2<38**2)&(r2>27**2)
            ang=np.arctan2(yy-45,xx-cx)
            for k,cc in enumerate(cols): a[m&(((ang+PI)/(2*PI)*5).astype(int)%5==k)]=rgb(cc)
            rc(cx-3,42,7,7,0xffffff)
    elif kind=='rig':
        rc(0,0,70,Hh,0x1a2236);[rc(8,y,random.randint(25,55),4,0x52617e) for y in range(12,200,11)]
        for x in range(80,384,24): rc(x,0,1,Hh,0x1e2b45)
        for y in range(0,216,24): rc(70,y,314,1,0x1e2b45)
        def ln(p,q):
            for t in np.linspace(0,1,80): rc(int(p[0]+(q[0]-p[0])*t),int(p[1]+(q[1]-p[1])*t),3,3,0x81e6a9)
        J=[(220,170),(220,130),(220,95),(185,135),(160,110),(255,135),(285,160),(195,45),(245,45),(200,70),(240,70)]
        for i,j in [(0,1),(1,2),(1,3),(3,4),(1,5),(5,6),(2,9),(9,7),(2,10),(10,8)]: ln(J[i],J[j])
        for p in J: rc(p[0]-3,p[1]-3,8,8,0xffca57)
        rc(208,178,26,24,0x4fc3f7)
    elif kind=='vfx':
        for c,cx,cy in ((0x4fc3f7,150,110),(0xb06cff,250,90),(0xffa23a,200,130)):
            for i in range(420):
                an=U(0,2*PI);d=abs(random.gauss(0,46));s=1 if d>30 else 3
                rc(int(cx+math.cos(an)*d*1.5),int(cy+math.sin(an)*d),s,s,c)
    elif kind=='world':
        for i in range(520):
            cx,cy=random.choice([(90,140),(120,80),(200,150),(215,95),(290,140),(320,70)])
            rc(int(random.gauss(cx,22)),int(random.gauss(cy,14)),3,3,0x3f7fc4)
        for i in range(14): rc(random.randint(60,340),random.randint(70,170),7,7,random.choice(cols))
        for x in range(12,370,5): rc(x,8,3,int(12+22*abs(math.sin(x/31))+R()*9),0x4fc3f7)
        for i in range(4): rc(12+i*94,188,80,20,0x1c2a48);rc(18+i*94,194,44,8,cols[i])
    return a
for k in ('game','daw','grade','rig','vfx','world'): S[k]=mat('scr_'+k,rough=.2,emit=.85,tex=tex2(k),scale=0)
dwood=mat('dark_wood',rough=.34,tex=tex_wood(0x4f3121),scale=1.3);mwood=mat('mid_wood',rough=.4,tex=tex_wood(0x8a5c3a),scale=1.6)
carpet=mat('carpet_dark',rough=1,tex=tex_fabric(0x41434a),scale=1.0);carpetp=mat('carpet_audio',rough=1,tex=tex_fabric(0x55414a),scale=1.0)
greym=mat('tile_grey',0x74787f,.5);tdk=mat('tile_dark',0x44474e,.45);tqa=mat('tile_qa',0x9a9da3,.55);terra=floorm
green=mat('chroma_green',0x22b24c,.8);alu=mat('truss_alu',0xb9bfc7,.3,1);leather=mat('leather_tan',0x8a4a26,.45);dsofa=mat('sofa_dark',rough=.95,tex=tex_fabric(0x3c3f47),scale=.7)
led=mat('led_cyan',0x35d0ff,.4,0,1,3.5);ledg=mat('led_green',0x55ff9c,.4,0,1,3.0);ledr=mat('led_red',0xff4a4a,.4,0,1,3.0)
holo=mat('holo_blue',0x3fc4ff,.2,0,.32,1.6);water=mat('table_water',0x1c6f9e,.08,0,1,.35);grass=mat('terr_grass',0x4f8a3c,.9);sand=mat('terr_sand',0xcBB07a,.9);rock=mat('terr_rock',0x7c7168,.9);snow=mat('terr_snow',0xeef2f6,.6)
orange=mat('resin_orange',0xff8a1e,.2,0,.55);clay=mat('clay_grey',0x9b9da3,.6);stoneg=mat('pebble',0x8d877d,.9)
# ==================== HELPERS ====================
def M2(a,b,h=2.4,m=None,t=.18):
    wallseg(a,b,h,m or wall,t);wallseg(a,b,.045,frame,t+.03,h)
def floor_px(x0,y0,x1,y1,m,z=0,h=.012): area(x0,y0,x1,y1,z,h,m,.002)
def mon(e,x,y,z,kind,yaw=0,w=.62): monitor(e,x,y,z,kind,yaw,w)
def keys(e,x,y,z,w=.43):
    box((x,y,z),(w,.14,.018),black,e,bev=.005)
    for r in range(3):
        for c in range(int(w/.042)): box((x-w/2+.028+c*.041,y-.04+r*.04,z+.013),(.032,.03,.008),mesh_bk,e,bev=0)
    ball((x+w/2+.12,y,z+.008),1,black,e,(.032,.05,.02))
def speaker(e,x,y,z,s=1):
    box((x,y,z+.17*s),(.22*s,.22*s,.34*s),black,e,bev=.015)
    for dz,r in ((.12,.075),(.26,.035)): cyl((x,y-.112*s,z+dz*s),r*s,.012,mesh_bk,e,rot=(H,0,0))
def headset(e,x,y,z):
    pts=[(x+math.cos(a)*.1,y,z+.1+math.sin(a)*.11) for a in np.linspace(0,PI,9)]
    for a,b in zip(pts,pts[1:]): rod(a,b,.014,black,e)
    for s in (-.1,.1): box((x+s,y,z+.08),(.05,.09,.11),black,e,bev=.022)
def pad(e,x,y,z):
    box((x,y,z),(.15,.09,.035),black,e,bev=.016)
    for s in (-.062,.062): box((x+s,y-.045,z-.004),(.042,.08,.032),black,e,bev=.014)
    cyl((x-.035,y,z+.024),.014,.012,mesh_bk,e);cyl((x+.038,y,z+.024),.014,.012,led,e)
def desklegs(e,w,d,h,m,y=0):
    for s in (-1,1):
        box((s*(w/2-.1),y,h/2),(.07,.1,h),m,e);box((s*(w/2-.1),y,.025),(.08,d*.85,.05),m,e)
def figure(e,x,y,z,s=1,m=None):
    m=m or clay;cyl((x,y,z+.02*s),.085*s,.04*s,black,e)
    for sx in (-.035,.035): rod((x+sx*s,y,z+.04*s),(x+sx*.7*s,y,z+.2*s),.022*s,m,e)
    box((x,y,z+.28*s),(.11*s,.07*s,.17*s),m,e,bev=.03*s);ball((x,y,z+.415*s),.045*s,m,e)
    a=U(-.5,1.2)
    rod((x-.055*s,y,z+.34*s),(x-.14*s,y-.02,z+(.22+a*.14)*s),.017*s,m,e);rod((x+.055*s,y,z+.34*s),(x+.13*s,y-.05,z+.24*s),.017*s,m,e)
    if R()<.6: rod((x+.13*s,y-.05,z+.14*s),(x+.15*s,y-.05,z+.48*s),.008*s,alu,e)
def tstand(px,py,h=2.0,z=0):
    x,y=X(px),Y(py)
    for i in range(3): rod((x,y,z+.55),(x+math.cos(i*2.1)*.3,y+math.sin(i*2.1)*.3,z+.02),.014,black)
    rod((x,y,z+.5),(x,y,z+h),.017,black)
    return x,y
def arc_wall(cx,cy,r,a0,a1,n,h,m,t=.12):
    for i in range(n):
        a=a0+(a1-a0)*(i+.5)/n;w=abs(a1-a0)/n*r
        box((cx+math.cos(a)*r,cy+math.sin(a)*r,h/2),(t,w+.02,h),m,rz=a,bev=.004)
def cabinet(e,x,y,w=.42,d=.55,h=.62,m=None):
    box((x,y,h/2),(w,d,h),m or dwood,e,bev=.015)
    for k in range(3): box((x,y-d/2-.008,.12+k*.19),(w*.5,.014,.022),gold,e,bev=.004)
# ==================== 27 ASSET (người ngồi ở -Y nhìn về +Y) ====================
def a01_level_table(px,py):
    e=grp(X(px),Y(py))
    box((0,0,.06),(2.9,2.0,.12),gold,e,bev=.05);box((0,0,.45),(2.8,1.9,.7),steel,e,bev=.28,seg=4)
    for i in range(26):
        x=-1.05+i*.084
        for sy in (-.96,.96): box((x,sy,.45),(.05,.04,.62),dwood,e,bev=.012)
    box((0,0,.88),(3.3,2.35,.16),black,e,bev=.12,seg=3);box((0,0,.875),(3.34,2.39,.03),led,e,bev=.01)
    for x in (-.95,0,.95):
        box((x,-1.185,.88),(.62,.015,.1),black,e);quad((x,-1.197,.88),.56,.085,S['data'],e)
    box((0,0,.975),(2.95,2.0,.04),water,e,bev=0)
    def hgt(x,y):
        v=-.05
        for cx,cy,a,r in [(-.85,.35,.52,.42),(-.5,.55,.3,.3),(.75,.45,.3,.4),(.85,-.45,.2,.45),(-.55,-.5,.14,.5),(.1,0,.09,.45)]:
            v=max(v,(a+.05)*math.exp(-((x-cx)**2+(y-cy)**2)/(r*r)*1.8)-.05)
        return v+.025*math.sin(x*9.1)*math.cos(y*11.3)*(v+.1)*4
    nx,ny=84,58;bm=bmesh.new()
    vs=[[bm.verts.new((-1.4+2.8*i/(nx-1),-.94+1.88*j/(ny-1),hgt(-1.4+2.8*i/(nx-1),-.94+1.88*j/(ny-1)))) for j in range(ny)] for i in range(nx)]
    for i in range(nx-1):
        for j in range(ny-1):
            f=bm.faces.new((vs[i][j],vs[i+1][j],vs[i+1][j+1],vs[i][j+1]));z=f.calc_center_median().z
            f.material_index=0 if z<.025 else 1 if z<.16 else 2 if z<.34 else 3
    for m_i in range(4):
        b2=bm.copy();bmesh.ops.delete(b2,geom=[f for f in b2.faces if f.material_index!=m_i],context='FACES')
        me=bpy.data.meshes.new('terr');b2.to_mesh(me);b2.free();me.materials.append(None);put(me,[sand,grass,rock,snow][m_i],(0,0,1.0),e)
    bm.free()
    n=0
    while n<130:
        x,y=U(-1.35,1.35),U(-.9,.9);h=hgt(x,y)
        if .04<h<.15: cyl((x,y,1.0+h+.045),.022,.09,leafs[2],e,r2=.001,seg=6);n+=1
    for i in range(8):
        x,y=.75+U(-.25,.3),-.4+U(-.18,.2);box((x,y,1.05+max(hgt(x,y),0)),(.09,.09,.1),sand,e);cyl((x,y,1.14+max(hgt(x,y),0)),.07,.08,leather,e,r2=.001,seg=4)
    for x in (-1.0,-.3,.4,1.1): box((x,0,1.42),(.004,1.95,.004),holo,e,bev=0)
    for y in (-.65,0,.65): box((0,y,1.42),(2.9,.004,.004),holo,e,bev=0)
def a02_story_wall(cx,cy,r,a0,a1):
    arc_wall(cx,cy,r,a0,a1,22,2.35,dwood,.14)
    for i in range(46):
        a=a0+(a1-a0)*i/45;box((cx+math.cos(a)*(r-.09),cy+math.sin(a)*(r-.09),1.175),(.05,.035,2.3),mwood,rz=a,bev=.008)
    am=(a0+a1)/2
    for k in range(-2,3):
        a=am+k*(a1-a0)*.13;bx,by=cx+math.cos(a)*(r-.15),cy+math.sin(a)*(r-.15);rz=a-H
        box((bx,by,1.45),(abs(a1-a0)*.13*r+.03,.03,1.3),white,rz=rz,bev=.002)
        for i in range(5):
            u=U(-.2,.2);z=U(.95,1.9);p=(bx-math.cos(a)*.022+math.cos(rz)*u,by-math.sin(a)*.022+math.sin(rz)*u,z)
            box(p,(U(.16,.28),.008,U(.11,.18)),random.choice([sand,teal,felt,warm,rope]),rz=rz,bev=0)
            if i: rod(p,(bx-math.cos(a)*.03,by-math.sin(a)*.03,1.5),.003,ledr)
    for a in (a0+.04,a1-.04):
        for z in (.7,1.25,1.8):
            bx,by=cx+math.cos(a)*(r-.2),cy+math.sin(a)*(r-.2);box((bx,by,z),(.24,.5,.03),mwood,rz=a)
            for k in range(5): box((bx+math.cos(a-H)*(-.16+k*.07),by+math.sin(a-H)*(-.16+k*.07),z+.14),(.16,.05,U(.18,.26)),random.choice([teal,leather,sofam,felt]),rz=a,bev=.005)
def a03_cintiq(px,py,rz=0,sit=True):
    e=grp(X(px),Y(py),rz)
    box((0,0,.74),(1.35,.7,.045),dwood,e);box((-.61,0,.36),(.05,.62,.72),dwood,e);cabinet(e,.47,0,.36,.6,.72)
    g=grp(-.08,.02,0,.77,e)
    s=grp(0,0,0,.2,g);s.rotation_euler=(-1.0,0,0);box((0,0,0),(.66,.045,.42),black,s,bev=.012);quad((0,-.025,0),.6,.36,S[random.choice(['ux','game','rig','vfx'])],s)
    rod((.22,.05,.1),(.31,-.02,.33),.008,black,g);box((0,.12,.06),(.2,.16,.12),black,g)
    mon(e,.42,.22,.762,'grade',-.3,.36);box((-.45,-.17,.77),(.24,.17,.012),black,e)
    if R()<.5: mug(.55,-.2,.762,e)
    if sit: p=e.matrix_basis@Vector((0,-.6,0));chair(p.x,p.y,rz)
def a04_maquette(px,py,rz=0):
    e=grp(X(px),Y(py),rz)
    box((0,0,.34),(1.5,.5,.68),dwood,e,bev=.02)
    for x in (-.36,.36):
        for z in (.2,.46): box((x,-.258,z),(.3,.012,.022),gold,e)
    for x in (-.74,.74):
        for y in (-.24,.24): box((x,y,1.3),(.035,.035,1.24),dwood,e)
    box((0,0,1.95),(1.55,.54,.07),dwood,e,bev=.015)
    for z in (.69,1.3): box((0,0,z),(1.45,.46,.012),glass,e,bev=0)
    box((0,0,1.905),(1.4,.05,.012),warm,e,bev=0);box((0,.245,1.3),(1.46,.012,1.22),mwood,e)
    box((0,-.25,1.3),(1.45,.008,1.2),glass,e,bev=0)
    for z in (.7,1.31):
        for i in range(4): figure(e,-.52+i*.35,U(-.03,.06),z,.95)
def truss(a,b,s=.2):
    a=Vector(a);b=Vector(b);d=b-a;L=d.length;ax=d.normalized()
    u=ax.orthogonal().normalized();v=ax.cross(u)
    c=[(u*i+v*j)*s/2 for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    for o in c: rod(a+o,b+o,.016,alu,seg=6)
    n=max(1,int(L/.3))
    for k in range(n):
        p=a+ax*(L*k/n);q=a+ax*(L*(k+1)/n)
        for i in range(4): rod(p+c[i],q+c[(i+1)%4],.007,alu,seg=5)
def a05_mocap(px0,py0,px1,py1):
    x0,x1,y0,y1=X(px0),X(px1),Y(py1),Y(py0);h=2.7
    for x in (x0,x1):
        for y in (y0,y1):
            truss((x,y,0),(x,y,h));box((x,y,.02),(.4,.4,.04),black)
    for a,b in [((x0,y0),(x1,y0)),((x1,y0),(x1,y1)),((x1,y1),(x0,y1)),((x0,y1),(x0,y0))]:
        truss((*a,h),(*b,h))
        for t in (.25,.5,.75):
            x=a[0]+(b[0]-a[0])*t;y=a[1]+(b[1]-a[1])*t;box((x,y,h-.2),(.16,.16,.15),black,bev=.04);ball((x,y,h-.29),.035,ledr)
    for i in range(1,4):
        box((x0+(x1-x0)*i/4,(y0+y1)/2,.016),(.02,y1-y0,.004),white,bev=0);box(((x0+x1)/2,y0+(y1-y0)*i/4,.016),(x1-x0,.02,.004),white,bev=0)
def actor(px,py,rz=0):
    """nhân vật mặc đồ mocap"""
    e=grp(X(px),Y(py),rz)
    for s in (-.1,.1):
        rod((s,0,.95),(s*1.2,0,.5),.07,black,e);rod((s*1.2,0,.5),(s*1.3,0,.08),.055,black,e);box((s*1.3,-.05,.05),(.12,.24,.08),black,e,bev=.03)
    box((0,0,1.22),(.36,.22,.55),black,e,bev=.1,seg=3);ball((0,0,1.67),.13,black,e,(1,1,1.15))
    for s in (-1,1):
        rod((s*.2,0,1.42),(s*.45,-.05,1.2),.055,black,e);rod((s*.45,-.05,1.2),(s*.6,-.22,1.3),.045,black,e)
        for p in [(s*.2,-.1,1.42),(s*.45,-.11,1.2),(s*.62,-.24,1.31),(s*.12,-.08,.5),(s*.13,-.1,.12)]: ball(p,.024,ledg,e)
    for p in [(0,-.12,1.35),(0,-.12,1.1),(0,-.13,1.74)]: ball(p,.024,ledg,e)
def a06_vfx_pod(px,py,rz,kinds=('rig','vfx')):
    e=grp(X(px),Y(py),rz)
    box((0,0,.73),(1.7,.78,.045),black,e);desklegs(e,1.7,.78,.72,mesh_bk,.08)
    for x,k,a in ((-.34,kinds[0],.2),(.34,kinds[1],-.2)): mon(e,x,.2,.755,k,a,.68)
    speaker(e,-.72,.22,.755,.75);speaker(e,.72,.22,.755,.75);box((0,-.12,.757),(1.1,.42,.006),carpet,e);keys(e,-.08,-.12,.77)
    box((.62,.05,.26),(.2,.44,.46),black,e);box((.62,-.175,.3),(.012,.006,.24),led,e,bev=0)
    p=e.matrix_basis@Vector((0,-.65,0));chair(p.x,p.y,rz)
def a07_grading(px,py,rz):
    e=grp(X(px),Y(py),rz)
    for i in range(-2,3):
        a=i*.25;x=math.sin(a)*2.1;y=math.cos(a)*2.1-1.9
        box((x,y,.76),(.55,.8,.06),dwood,e,rz=-a,bev=.02)
        if abs(i)==2: box((x,y,.37),(.5,.7,.74),mesh_bk,e,rz=-a,bev=.03)
    for i,k in enumerate(('grade','game','grade')):
        a=(i-1)*.36;mon(e,math.sin(a)*2.0,math.cos(a)*2.0-1.68,.79,k,-a,.72)
    for i in range(3):
        x=(i-1)*.34;box((x,-.02,.8),(.3,.2,.025),black,e)
        for k in range(3): cyl((x-.09+k*.09,.02,.83),.033,.025,steel,e)
        for k in range(6): box((x-.11+k*.044,-.07,.822),(.03,.025,.01),random.choice([led,warm,steel]),e,bev=0)
    speaker(e,-.95,.05,.79);speaker(e,.95,.05,.79)
    p=e.matrix_basis@Vector((0,-.62,0));chair(p.x,p.y,rz)
def a08_director(px,py,rz):
    e=grp(X(px),Y(py),rz)
    box((0,0,.76),(2.0,.9,.07),dwood,e,bev=.02);box((0,0,.722),(2.02,.92,.012),gold,e)
    for s in (-.72,.72):
        box((s,0,.36),(.5,.78,.72),dwood,e,bev=.02)
        for k in range(8): box((s-.21+k*.06,.4,.36),(.035,.02,.68),mwood,e,bev=.006)
    box((1.25,-.38,.33),(.5,.9,.64),dwood,e,bev=.02)
    for x,k,a in ((-.3,'rig',.18),(.38,'board',-.18)): mon(e,x,.22,.8,k,a,.66)
    keys(e,0,-.14,.805);box((0,-.14,.799),(.95,.45,.006),black,e)
    rod((-.82,.15,.8),(-.82,.15,1.2),.012,gold,e);rod((-.82,.15,1.2),(-.68,0,1.28),.012,gold,e);cyl((-.67,-.02,1.22),.1,.1,gold,e,r2=.045);ball((-.67,-.02,1.17),.03,warm,e)
    p=e.matrix_basis@Vector((0,-.75,0));g=grp(p.x,p.y,rz)
    for i in range(5):
        a=i*1.256;rod((0,0,.12),(math.cos(a)*.3,math.sin(a)*.3,.06),.022,black,g)
    cyl((0,0,.3),.035,.34,steel,g);box((0,0,.52),(.6,.58,.14),leather,g,bev=.065,seg=3);box((0,-.3,.95),(.56,.15,.78),leather,g,bev=.07,seg=3,rot=(.1,0,0))
    for s in (-.34,.34): box((s,-.02,.72),(.09,.46,.07),leather,g,bev=.03)
def a09_print_bench(px,py,rz):
    e=grp(X(px),Y(py),rz)
    box((0,0,.82),(1.9,.75,.06),mwood,e);desklegs(e,1.9,.75,.8,black);box((0,0,.2),(1.75,.6,.035),black,e)
    box((-.62,.05,1.0),(.38,.38,.3),steel,e,bev=.04);box((-.62,.05,1.32),(.34,.34,.34),orange,e,bev=.05);box((-.62,-.145,1.02),(.16,.012,.09),led,e)
    box((-.15,.08,1.02),(.34,.34,.34),white,e,bev=.04);box((-.15,.08,1.22),(.28,.28,.06),glass,e)
    for z in (1.18,1.55):
        box((.55,.24,z),(.75,.22,.025),mwood,e)
        for s in (.19,.91): rod((s,.24,.84),(s,.24,z),.012,black,e)
    for i in range(3):
        x=.3+i*.25;cyl((x,.24,1.63),.05,.1,clay,e,r2=.035);ball((x,.24,1.75),.075,white,e,(1,1,1.2))
        cyl((x,.24,1.26),.045,.13,random.choice([black,orange,white]),e)
    for i in range(14): box((U(.05,.85),U(-.28,.0),.858),(U(.03,.16),.018,.012),random.choice([steel,black,leather]),e,rz=U(0,3),bev=0)
    for k in range(3): box((.62,-.385,.3+k*.17),(.42,.016,.14),black,e);box((.62,-.4,.33+k*.17),(.2,.012,.018),alu,e)
def a10_dev_pod(px,py,rz):
    e=grp(X(px),Y(py),rz)
    box((0,.1,.74),(1.6,.68,.045),dwood,e);box((.58,-.45,.74),(.45,.5,.045),dwood,e)
    for x,y in [(-.76,-.2),(-.76,.4),(.76,.4),(.76,-.65),(.4,-.65)]: box((x,y,.36),(.045,.045,.72),black,e)
    for x,k,a in ((-.54,'game',.38),(0,'code',0),(.54,'code',-.38)): mon(e,x,.29-abs(x)*.14,.762,k,a,.54)
    keys(e,-.05,-.08,.774);box((-.56,.06,.33),(.34,.5,.6),dwood,e);box((.68,.22,1.0),(.17,.36,.46),black,e);box((.59,.22,1.0),(.006,.2,.3),led,e,bev=0)
    p=e.matrix_basis@Vector((-.02,-.56,0));chair(p.x,p.y,rz)
def a11_rack(px,py,rz=0):
    e=grp(X(px),Y(py),rz)
    box((0,0,1.02),(.78,.62,2.0),black,e,bev=.02)
    box((0,-.312,1.02),(.66,.008,1.84),mesh_bk,e)
    for i in range(14):
        z=.2+i*.125;box((0,-.322,z),(.6,.012,.1),frame,e,bev=.003)
        for k in range(5): box((-.24+k*.05+U(0,.01),-.331,z),(.022,.006,.022),random.choice([led,led,ledg,black,black]),e,bev=0)
    box((0,-.338,1.02),(.7,.006,1.88),glass,e,bev=0);box((.3,-.35,1.05),(.025,.02,.2),steel,e)
def cable_tray(a,b,z=2.25):
    a=Vector((X(a[0]),Y(a[1]),z));b=Vector((X(b[0]),Y(b[1]),z));d=(b-a).normalized();s=Vector((-d.y,d.x,0))*.13
    rod(a+s,b+s,.016,alu);rod(a-s,b-s,.016,alu)
    for i in range(int((b-a).length/.22)+1): p=a+d*i*.22;rod(p+s,p-s,.009,alu,seg=5)
def a12_scrum_pod(px0,py0,px1,py1):
    for a,b in [((px0,py0),(px1,py0)),((px1,py0),(px1,py1)),((px1,py1),(px0,py1))]: glazing(a,b,2.2,.9)
    glazing((px0,py1),(px0,py0),2.2,1.2,door=True)
    cx,cy=(px0+px1)/2,(py0+py1)/2
    for a,b in [((px0,py0),(px1,py0)),((px0,py1),(px1,py1))]: wallseg(a,b,.09,black,.14,2.2)
    area(cx-10,cy-25,cx+10,cy+25,.72,.045,dwood);area(cx-3,cy-18,cx+3,cy+18,0,.72,black)
    for dy in (-14,14):
        seatchair(X(cx-17),Y(cy+dy),-H,felt);seatchair(X(cx+17),Y(cy+dy),H,felt)
    board(cx,py0+5,0,1.2)
def a13_console(px,py,rz):
    e=grp(X(px),Y(py),rz)
    box((0,.05,.72),(2.5,.85,.16),black,e,bev=.03);s=grp(0,.02,0,.84,e);s.rotation_euler=(.17,0,0);box((0,0,0),(2.3,.72,.05),frame,s,bev=.01)
    for i in range(30):
        x=-1.08+i*.0745;box((x,-.16,.032),(.012,.24,.006),mesh_bk,s,bev=0);box((x,-.22+U(0,.13),.047),(.036,.045,.03),alu,s,bev=.008)
        for k in range(4): cyl((x,.03+k*.065,.04),.017,.028,random.choice([led,warm,steel,ledr,steel]),s,seg=8)
    box((0,.45,1.02),(2.35,.14,.2),black,e,bev=.02)
    for i in range(14): box((-1.0+i*.154,.376,1.04),(.11,.008,.07),warm,e,bev=0)
    for x in (-1.3,1.3): box((x,.05,.62),(.08,.95,.5),dwood,e,bev=.03)
    for x in (-.9,.9): box((x,.1,.32),(.12,.6,.64),black,e)
    for x,k in ((-.34,'daw'),(.34,'daw')): mon(e,x,.52,1.12,k,0,.64)
    for x in (-1.55,1.55): box((x,.25,.55),(.07,.07,1.1),black,e);box((x,.25,.02),(.35,.35,.04),black,e);speaker(e,x,.25,1.1,1.15)
    p=e.matrix_basis@Vector((0,-.72,0));chair(p.x,p.y,rz)
def a14_acoustic(px0,px1,py,h=2.35):
    x0,x1,y=X(px0),X(px1),Y(py);w=x1-x0;cx=(x0+x1)/2
    box((cx,y+.05,h/2),(w,.07,h),dwood)
    for i in range(int(w/.09)):
        x=x0+.05+i*.09
        if abs(x-cx)>w*.22: box((x,y-.02,h/2),(.05,.08+.03*(i%3),h-.08),mwood,bev=.008)
    for s in (-1,1): box((cx+s*w*.22,y-.02,h/2),(.035,.04,h-.15),warm,bev=0)
    n=int(w*.42/.11)
    for i in range(n):
        for k in range(12):
            d=.04+.09*R();box((cx-w*.2+i*.11,y-d/2,.55+k*.11),(.1,d,.1),mwood if (i+k)%3 else mesh_bk,bev=.006)
def mic(px,py,h=1.55,z=0):
    x,y=tstand(px,py,h,z);rod((x,y,z+h),(x+.3,y,z+h+.1),.012,black);rod((x+.26,y,z+h+.09),(x+.45,y,z+h+.14),.032,black)
def a15_booth(px0,py0,px1,py1):
    for a,b in [((px0,py0),(px1,py0)),((px1,py0),(px1,py1))]: glazing(a,b,2.25,.8,door=True)
    for a,b in [((px0,py0),(px0,py1)),((px0,py1),(px1,py1))]:
        wallseg(a,b,2.25,black,.12)
        cx,cy,L,an=seg_of(a,b)
        for i in range(int(L/.13)):
            t=(i+.5)*.13-L/2;box((cx+math.cos(an)*t,cy+math.sin(an)*t,1.15),(.07,.2,2.0),carpet,rz=an,bev=.03)
    mic((px0+px1)/2-6,(py0+py1)/2,1.5);x,y=tstand((px0+px1)/2+10,(py0+py1)/2+6,1.1);box((x,y,1.16),(.36,.24,.02),black,rot=(.5,0,0))
    headset(None,X(px0+10),Y(py1-10),1.1)
def a16_foley(px0,py0,px1,py1):
    cx,cy=(px0+px1)/2,(py0+py1)/2
    for a in [(px0,py0,px1,py0+2),(px0,py1-2,px1,py1),(px0,py0,px0+2,py1),(px1-2,py0,px1,py1),(cx-1,py0,cx+1,py1),(px0,cy-1,px1,cy+1)]: area(*a,0,.16,dwood)
    def stones(x0,y0,x1,y1,n,r,m):
        for i in range(n): ball((U(X(x0),X(x1)),U(Y(y1),Y(y0)),.04+U(0,.03)),U(r*.7,r*1.3),m,sc=(1,.8,.6))
    stones(px0+4,py0+4,cx-4,cy-4,35,.085,stoneg);stones(px0+4,cy+4,cx-4,py1-4,260,.033,sand)
    area(cx+2,py0+2,px1-2,cy-2,0,.07,greym)
    for i in range(6): area(cx+3+i*(px1-cx-6)/6,cy+3,cx+2+(i+1)*(px1-cx-6)/6,py1-3,0,.09,mwood)
    mic(px0+3,cy,1.35)
def a17_composer(px,py,rz):
    e=grp(X(px),Y(py),rz)
    for s in (-.82,.82): box((s,0,.4),(.07,.7,.8),dwood,e,bev=.02)
    box((0,.12,.82),(1.7,.45,.05),dwood,e);box((0,-.2,.68),(1.6,.28,.05),black,e)
    for i in range(32): box((-.77+i*.05,-.22,.715),(.044,.22,.02),white,e,bev=.002)
    for i in range(31):
        if i%7 not in (2,6): box((-.745+i*.05,-.17,.735),(.026,.12,.022),black,e,bev=.002)
    box((0,.2,.93),(1.0,.24,.13),mesh_bk,e,bev=.02)
    for i in range(22): cyl((-.45+i*.043,.1,1.0),.013,.022,random.choice([steel,led,warm]),e,seg=8)
    mon(e,-.28,.28,1.0,'daw',.1,.52);mon(e,.3,.28,1.0,'code',-.1,.52);speaker(e,-.73,.2,.845);speaker(e,.73,.2,.845)
    p=e.matrix_basis@Vector((0,-.62,0));chair(p.x,p.y,rz)
def a18_sfx(px,py,rz):
    e=grp(X(px),Y(py),rz)
    box((0,0,.74),(1.5,.72,.045),dwood,e);desklegs(e,1.5,.72,.72,black);box((0,.16,.82),(1.0,.3,.035),dwood,e)
    for s in (-.45,.45): box((s,.16,.79),(.05,.25,.05),black,e)
    mon(e,-.23,.2,.84,'daw',.14,.46);mon(e,.25,.2,.84,'vfx',-.14,.46);speaker(e,-.62,.18,.762,.8);speaker(e,.62,.18,.762,.8)
    keys(e,-.05,-.12,.775);box((.48,-.12,.775),(.24,.18,.03),mesh_bk,e)
    for k in range(8): cyl((.4+(k%4)*.055,-.15+(k//4)*.07,.805),.015,.025,led,e,seg=8)
    headset(e,-.56,-.1,.762)
    p=e.matrix_basis@Vector((0,-.6,0));chair(p.x,p.y,rz)
def beanbag(px,py,m):
    x,y=X(px),Y(py);ball((x,y,.22),1,m,sc=(.46,.46,.28));ball((x-.08,y+.08,.42),1,m,sc=(.3,.3,.26))
def a19_console_lounge(px,py,pys):
    e=grp(X(px),Y(py),H)
    box((0,.12,.3),(2.3,.45,.5),dwood,e,bev=.02)
    for x in (-.75,0,.75): box((x,-.11,.3),(.68,.012,.38),mesh_bk,e)
    mon(e,0,.14,.56,'game',0,1.55);speaker(e,-1.0,.1,.55);box((1.0,.08,.77),(.11,.22,.44),white,e,bev=.04)
    sofa(pys,py,2.3,H,dsofa)
    mx=(px+pys)/2;area(mx-10,py-18,mx+10,py+18,.36,.05,dwood,.02);[area(mx+a,py+b,mx+a+2,py+b+2,0,.36,black) for a in (-9,7) for b in (-17,15)]
    for dy in (-7,6): pad(None,X(mx),Y(py+dy),.43)
    beanbag(px+34,py-48,carpet);beanbag(px+34,py+50,dsofa)
def a20_vr_bay(px0,py0,px1,py1):
    area(px0,py0,px1,py1,.012,.03,greym,.004)
    for i in range(1,5):
        area(px0+(px1-px0)*i/5,py0,px0+(px1-px0)*i/5+1,py1,.042,.003,white);area(px0,py0+(py1-py0)*i/5,px1,py0+(py1-py0)*i/5+1,.042,.003,white)
    for px in (px0,px1):
        for py in (py0,py1):
            x,y=tstand(px,py,2.1);box((x,y,2.18),(.16,.16,.16),black,bev=.04);ball((x,y-.09,2.18),.025,led)
def a21_mobile_rack(px,py,rz=0):
    e=grp(X(px),Y(py),rz)
    for x in (-.62,.62):
        for y in (-.24,.24): box((x,y,.8),(.035,.035,1.5),alu,e);ball((x,y,.045),.045,black,e)
    for k,z in enumerate((.22,.62,1.02,1.42)):
        box((0,0,z),(1.3,.52,.025),alu,e)
        if k==0:
            for x in (-.4,0,.4): box((x,0,z+.08),(.32,.34,.13),black,e);box((x,-.175,z+.08),(.1,.006,.02),ledg,e,bev=0)
            continue
        for row,y in enumerate((-.13,.11)):
            n=8 if k>1 else 4
            for i in range(n):
                x=-.56+1.12*(i+.5)/n;w=.085 if k>1 else .2;h=.17 if k>1 else .14
                box((x,y+row*.02,z+h/2+.03),(w,.012,h),black,e,rot=(-.25,0,0),bev=.008)
                quad((x,y+row*.02-.012,z+h/2+.03),w-.012,h-.018,S[random.choice(['game','web','ux','data'])],e,rot=(-.25,0,0))
def a22_qa_desk(px,py,rz):
    e=grp(X(px),Y(py),rz)
    box((0,0,.73),(1.5,.72,.045),dwood,e);desklegs(e,1.5,.72,.72,black,.08)
    mon(e,-.3,.2,.755,random.choice(['data','game']),.16,.62);mon(e,.36,.2,.755,'code',-.16,.62)
    keys(e,-.08,-.14,.77);pad(e,-.55,-.15,.775);pad(e,.5,-.2,.775);box((-.66,.2,.92),(.09,.26,.33),black,e);headset(e,.62,.16,.755)
    p=e.matrix_basis@Vector((0,-.6,0));chair(p.x,p.y,rz)
def a23_sim(px,py,rz):
    e=grp(X(px),Y(py),rz)
    for s in (-.3,.3): box((s,0,.07),(.07,1.5,.09),black,e)
    for y in (-.6,0,.6): box((0,y,.07),(.66,.07,.07),black,e)
    box((0,-.42,.3),(.5,.5,.12),mesh_bk,e,bev=.05);box((0,-.72,.72),(.48,.14,.85),mesh_bk,e,rot=(.22,0,0),bev=.07)
    for s in (-.27,.27): box((s,-.4,.42),(.1,.5,.2),black,e,bev=.05);box((s,-.7,.85),(.09,.2,.5),black,e,rot=(.22,0,0),bev=.04)
    for s in (-.26,.26): box((s,.32,.4),(.06,.06,.65),black,e)
    box((0,.3,.72),(.6,.14,.08),black,e)
    g=grp(0,.13,0,.82,e);g.rotation_euler=(.3,0,0)
    for i in range(16):
        a=i*PI/8;b=(i+1)*PI/8;rod((math.cos(a)*.17,0,math.sin(a)*.17),(math.cos(b)*.17,0,math.sin(b)*.17),.022,black,g)
    for a in (0,PI,-H): rod((0,0,0),(math.cos(a)*.17,0,math.sin(a)*.17),.014,steel,g)
    for x in (-.13,.02,.16): box((x,.55,.2),(.09,.05,.18),steel,e,rot=(-.5,0,0))
    box((0,.68,.7),(.08,.08,1.2),black,e)
    for i,a in enumerate((.45,0,-.45)): 
        x=math.sin(a)*.88;y=math.cos(a)*.88-.24;box((x,y,1.3),(.45,.035,.42),black,e,rz=-a);quad((x-math.sin(a)*.022,y-math.cos(a)*.022,1.3),.43,.38,S['game'],e,-a)
def a24_analytics(px,py0,py1):
    x=X(px);y0,y1=Y(py1),Y(py0);L=y1-y0;cy=(y0+y1)/2;e=grp(x,cy,H)
    for i in range(4):
        for j in range(2):
            u=-L/2+L/4*(i+.5);z=1.02+j*.72
            box((u,0,z),(L/4-.015,.06,.69),black,e,bev=.006);quad((u,-.033,z),L/4-.06,.645,S[['world','data','data','world','data','code','world','data'][i*2+j]],e)
    for i in range(5):
        u=-L/2+.08+i*(L-.16)/4;box((u,.09,.95),(.07,.07,1.9),black,e);box((u,.02,.03),(.1,.5,.06),black,e)
def a25_war_table(px0,py0,px1,py1):
    cx,cy=(px0+px1)/2,(py0+py1)/2
    area(px0,py0,px1,py1,.73,.06,dwood,.025);area(px0+6,cy-5,px1-6,cy+5,.791,.008,black)
    for px in (px0+18,px1-24): area(px,cy-9,px+6,cy+9,0,.73,black,.02)
    for i in range(6):
        px=px0+10+i*(px1-px0-20)/5
        chair(X(px),Y(py0-13),PI+U(-.08,.08));chair(X(px),Y(py1+13),U(-.08,.08))
        for py in (py0+7,py1-7):
            box(P(px,py,.797),(.32,.22,.012),steel);quad(P(px,py+(3 if py<cy else -3),.9),.3,.2,S[random.choice(['data','board','world'])],rz=PI if py<cy else 0)
    chair(X(px0-13),Y(cy),-H);chair(X(px1+13),Y(cy),H)
    cyl(P(cx,cy,.83),.12,.05,black)
def board(px,py,rz=0,w=1.6):
    e=grp(X(px),Y(py),rz)
    box((0,0,1.35),(w,.04,1.05),alu,e);quad((0,-.023,1.35),w-.09,.96,S['board'],e)
    for i in range(int(w*14)): box((U(-w/2+.12,w/2-.12),-.03,U(.98,1.72)),(.08,.004,.07),random.choice([warm,sand,teal,led,ledg]),e,bev=0)
    for s in (-w/2+.04,w/2-.04):
        box((s,0,.95),(.04,.05,1.75),alu,e);box((s,0,.06),(.05,.55,.04),alu,e)
        for y in (-.25,.25): ball((s,y,.035),.035,black,e)
def a27_break_bar(px,py):
    area(px,py,px+38,py+17,0,.88,dwood,.025);area(px-1,py-1,px+39,py+18,.88,.045,black)
    area(px+4,py+2,px+19,py+12,.925,.34,steel,.05);area(px+6,py+9,px+17,py+14,1.02,.06,black)
    x,y=X(px+28),Y(py+7);cyl((x,y,1.06),.07,.26,black);cyl((x,y,1.25),.09,.13,mwood,r2=.11)
    area(px+48,py+3,px+82,py+16,1.0,.05,black);area(px+50,py+6,px+54,py+13,0,1.0,dwood);area(px+76,py+6,px+80,py+13,0,1.0,dwood)
    for dx in (56,70): cyl(P(px+dx,py+27,.72),.17,.06,black);rod(P(px+dx,py+27,0),P(px+dx,py+27,.71),.025,steel);mug(X(px+dx),Y(py+9),1.052)
def arcade(px,py,rz=0):
    e=grp(X(px),Y(py),rz)
    box((0,.05,.55),(.72,.65,1.1),mesh_bk,e,bev=.03);box((0,.2,1.5),(.72,.36,.85),mesh_bk,e,bev=.03)
    s=grp(0,0,0,1.38,e);s.rotation_euler=(-.2,0,0);quad((0,0,0),.6,.46,S['game'],s)
    box((0,-.3,1.06),(.72,.34,.07),black,e,rot=(.2,0,0));rod((-.18,-.31,1.09),(-.18,-.33,1.19),.014,steel,e);ball((-.18,-.33,1.2),.035,ledr,e)
    for i in range(4): cyl((.04+i*.08,-.3,1.11),.025,.025,random.choice([led,ledg,warm,ledr]),e)
    box((0,.0,1.94),(.68,.04,.18),warm,e)
    for x in (-.37,.37): box((x,.06,1.0),(.025,.6,1.9),teal,e,bev=.01)
def art_figures(px,py):
    e=grp(X(px),Y(py));box((0,0,.45),(.6,.6,.9),white,e,bev=.02);box((0,0,1.35),(.52,.52,.9),glass,e,bev=0)
    for s in (-.26,.26):
        for t in (-.26,.26): box((s,t,1.35),(.018,.018,.9),frame,e)
    box((0,0,1.81),(.56,.56,.035),frame,e);figure(e,0,0,.9,1.8,gold if R()<.3 else clay)
# ==================== VỎ TẦNG ====================
ol=[(302,76),(1042,76),(1042,682),(302,682)]
poly(ol,-.5,-.02,slabm);area(304,78,1040,680,-.02,.02,terra,.001)
wallseg((302,682),(1042,682),.05,warm,.04,-.2);wallseg((1042,76),(1042,682),.05,warm,.04,-.2)
for r_,m in [((308,82,553,281),mwood),((558,82,772,238),greym),((778,82,1037,478),tdk),((308,287,553,473),tdk),((441,478,775,678),tqa),((606,285,778,472),carpetp),((780,478,1037,678),carpet),((308,478,437,678),frame)]: floor_px(*r_,m)
# kính ngoại thất
for a,b,h in [((302,682),(1042,682),2.5),((1042,682),(1042,76),2.5),((302,76),(302,682),2.6),((302,76),(555,76),2.6),((555,76),(780,76),2.6),((780,76),(1042,76),2.6)]:
    glazing(a,b,h,1.05)
for px in (302,557,776,1042):
    for py in (76,283,475,682): area(px-7,py-7,px+7,py+7,0,2.75,wall,.03);area(px-8,py-8,px+8,py+8,2.75,.06,frame)
# vách ngăn phòng
M2((556,80),(556,240),2.4,dwood);M2((556,262),(556,283),2.4,dwood)
M2((308,283),(430,283),2.4,wall);M2((470,283),(556,283),2.4,dwood)
glazing((558,240),(690,240),2.3,1.1);glazing((722,240),(774,240),2.3,door=True)
M2((776,80),(776,250),2.6,wall);glazing((776,276),(776,475),2.3,door=True)
M2((308,475),(362,475),2.3,wall);glazing((394,475),(553,475),2.2,1.0)
glazing((556,290),(556,370),2.3,door=True);glazing((556,398),(556,475),2.3)
M2((604,285),(778,285),2.4,dwood);M2((778,285),(778,472),2.4,dwood);M2((605,285),(605,370),2.4,dwood);glazing((605,372),(605,400),2.3,door=True);M2((605,402),(605,472),1.1,dwood)
M2((606,473),(778,473),1.2,dwood)
M2((440,478),(440,612),2.0,wall);glazing((440,615),(440,678),2.2,door=True)
glazing((441,478),(564,478),2.2,1.0);glazing((594,478),(605,478),2.2)
M2((778,500),(778,678),2.3,dwood);M2((816,476),(1040,476),2.3,dwood);glazing((780,476),(812,476),2.3,door=True)
# ==================== 1. GAME DESIGN ====================
a01_level_table(438,184)
a22_qa_desk(357,97,0);a22_qa_desk(410,97,0);a08_director(505,111,0)
for py in (160,208): a10_dev_pod(336,py,H)
a02_story_wall(X(490),Y(178),2.3,-.55,.55)
for px in (452,485): area(px-15,266,px+15,279,0,1.5,dwood,.02);[area(px-12+i*5,268,px-9+i*5,277,1.5,U(.18,.3),random.choice([teal,leather,sofam,felt])) for i in range(5)]
area(455,86,483,100,0,1.9,dwood,.02)
rtable(X(378),Y(250),.62,.72,mwood)
for a in range(4): seatchair(X(378)+math.cos(a*H+.7)*.95,Y(250)+math.sin(a*H+.7)*.95,a*H+.7+H,sofam)
plant(320,266,1.05);plant(540,97,1.0)
# ==================== 2. GAME ART & 3D ====================
for px in (600,625,669,694,739,764):
    for py in (112,153,194): a03_cintiq(px,py,-H if px in (600,669,739) else H,False);chair(X(px+(-17 if px in (600,669,739) else 17)),Y(py),-H if px in (600,669,739) else H)
panel(648,80,1.6,2.4,1.0,'ux');panel(720,80,1.6,1.3,1.0,'board')
a09_print_bench(588,262,0) if False else a09_print_bench(748,226,0)
area(560,214,572,238,0,1.6,dwood);a04_maquette(590,229,0);a04_maquette(645,229,0)
for px,py in [(792,110),(792,150),(792,200)]: art_figures(px,py)
a27_break_bar(582,246);arcade(713,262,0);plant(760,262,.9);plant(540,262,.9)
# ==================== 3. ANIMATION, RIGGING & VFX ====================
area(840,84,1006,88,0,2.6,green,.004);area(1027,108,1031,252,0,2.6,green,.004)
for i in range(8):
    a=H-i*H/8;b=H-(i+1)*H/8;wallseg((1006+math.cos(a)*22,108-math.sin(a)*22),(1006+math.cos(b)*22,108-math.sin(b)*22),2.6,green,.05)
floor_px(838,88,1026,250,green,.012,.008)
a05_mocap(852,132,952,238);actor(885,178,.4);actor(925,200,-.7)
glazing((820,268),(1038,268),1.1,1.4,g=glassf)
for px in (894,916):
    x,y=X(px),Y(268);rod((x-.3,y-.45,0),(x-.3,y-.45,1.8),.02,alu);rod((x+.3,y-.45,0),(x+.3,y-.45,1.8),.02,alu);rod((x-.3,y-.45,1.8),(x+.3,y-.45,1.8),.02,alu)
    actor(px,276,0)
e=grp(X(1012),Y(272));box((0,0,.45),(.6,.5,.7),black,e,bev=.02);mon(e,0,0,.8,'rig',0,.5);[ball((s,t,.05),.05,black,e) for s in (-.27,.27) for t in (-.2,.2)]
for py in (342,388,434):
    a06_vfx_pod(897,py,-H,('rig','rig'));a06_vfx_pod(933,py,H,('rig','vfx'))
a07_grading(1008,350,-H);a06_vfx_pod(1012,398,-H,('vfx','vfx'));a06_vfx_pod(1012,444,-H,('grade','vfx'))
for px,py in [(800,300),(800,450)]: plant(px,py,1.1)
panel(795,100,1.6,.001,.001,'rig')
# ==================== 4. GAME ENGINEERING + SERVER ====================
for px0 in (357,460):
    for py in (370,418): a10_dev_pod(px0-14,py,-H);a10_dev_pod(px0+25,py,H)
area(385,289,490,305,0,.9,dwood,.02)
for i in range(7):
    px=392+i*14;area(px,292,px+9,301,.9,U(.08,.2),random.choice([black,steel,white,mesh_bk]),.02);area(px,304,px+9,305,.5,.02,led)
area(322,289,372,303,0,1.7,dwood,.02)
a12_scrum_pod(510,362,551,462)
for py in (505,527,549,571,593): a11_rack(329,py,H);a11_rack(418,py,-H)
for px in (329,418): cable_tray((px,490),(px,610))
cable_tray((329,490),(418,490))
for py in (515,560): area(372,py,376,py+28,.012,.006,led)
a22_qa_desk(364,648,PI);a22_qa_desk(408,648,PI)
area(312,486,350,494,0,1.0,white,.02);plant(322,664,.9)
# ==================== 5. AUDIO & SOUND ====================
a14_acoustic(615,770,292)
for py in range(302,440,11): area(766,py,773,py+6,.1,2.0,mwood if py%2 else dwood)
a13_console(712,352,-.62)
a17_composer(636,330,H*.85)
a15_booth(612,420,660,468)
a16_foley(668,416,728,468)
a18_sfx(752,440,0)
for i,px in enumerate((748,764)): area(px,296,px+13,312,0,1.5-i*.2,black,.02);[area(px+2,312,px+11,313,.3+k*.2,.03,ledg) for k in range(5)]
area(645,372,730,410,.012,.006,rugm);mic(668,362,1.6);plant(620,300,.85)
# ==================== 6. QA & PLAYTEST ====================
a19_console_lounge(455,576,522)
a20_vr_bay(590,538,692,640)
for px in (638,678,718): a22_qa_desk(px,495,0)
for py in (562,602): a22_qa_desk(760,py,-H)
a21_mobile_rack(742,662,0);a23_sim(560,650,-.5)
for px,py in [(625,658),(657,658)]: ball(P(px,py,.2),1,carpet,sc=(.38,.38,.24))
plant(605,492,1.1);plant(456,664,1.0);plant(534,664,.9)
e=grp(X(484),Y(668),0);sofa(492,664,1.6,0,dsofa)
# ==================== 7. PRODUCTION & LIVEOPS ====================
a24_analytics(786,505,660)
a25_war_table(840,562,968,598)
area(850,481,950,492,0,.7,dwood,.02);panel(900,480,1.6,1.9,1.05,'world')
a22_qa_desk(981,496,0)
board(1000,645,-.5,1.7);board(1031,540,-H,1.5)
area(1022,585,1034,640,0,.7,dwood,.02);plant(1018,664,1.2);plant(804,664,1.1)
# ==================== HÀNH LANG ====================
for px,py in [(568,300),(568,455),(592,265),(820,460),(590,482)]: planter(px,py,px+10,py+26,.55,s=.22) if py<470 else planter(px,py-4,px+26,py+6,.5,s=.2)
for px in (585,650,715): area(px,261,px+22,262,.012,.004,warm)
for py in (300,350,400,450): area(580,py,581,py+25,.012,.004,warm);area(808,py,809,py+25,.012,.004,warm)
# ==================== ÁNH SÁNG, CAMERA ====================
w=bpy.data.worlds.new('GS_World');SC.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.66,.7,.76,1);bg.inputs[1].default_value=.55
def light(kind,p,e,color,rot=(0,0,0),size=1):
    l=bpy.data.lights.new('GS_L',kind);l.energy=e;l.color=color
    if kind=='AREA': l.size=size
    if kind=='SUN': l.angle=math.radians(4)
    o=bpy.data.objects.new('GS_L',l);col.objects.link(o);o.location=p;o.rotation_euler=rot
light('SUN',(0,0,20),2.4,(1,.93,.84),(math.radians(44),0,math.radians(-32)))
light('AREA',(10,-12,15),700,(.85,.9,1),(math.radians(40),math.radians(28),0),11)
for px,py,e_ in [(430,170,60),(665,160,60),(900,190,50),(430,380,35),(690,370,55),(600,580,50),(910,580,70),(910,390,30),(660,260,20)]: light('AREA',(X(px),Y(py),3.4),e_,(1,.86,.68),size=2.2)
cd=bpy.data.cameras.new('GS_Cam');cd.lens=78;cam=bpy.data.objects.new('GS_Cam',cd);col.objects.link(cam);SC.camera=cam
tg=Vector((0,-.2,0));cam.location=tg+Vector((-.30,-.73,.62)).normalized()*84;cam.rotation_euler=(tg-cam.location).to_track_quat('-Z','Y').to_euler()
gm=bpy.data.meshes.new('gs_bg');bm=bmesh.new();bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=200);bm.to_mesh(gm);bm.free();gm.materials.append(None)
ground=put(gm,mat('backdrop',0xe4e8ed,.9),(0,0,-.52))
SC.render.engine='BLENDER_EEVEE';SC.render.resolution_x=1920;SC.render.resolution_y=1080
for k,v in [('taa_render_samples',64),('use_raytracing',True)]:
    if hasattr(SC.eevee,k): setattr(SC.eevee,k,v)
SC.view_settings.view_transform='AgX';SC.view_settings.look='AgX - Medium High Contrast';SC.view_settings.exposure=.42
out=os.path.join(WS,'blender','scripts','gamestudio_claude')
SC.render.filepath=os.path.join(out,'preview.png');print('BUILT objects',len(col.objects),flush=True)
bpy.ops.render.render(write_still=True,scene=SC.name);print('RENDERED',flush=True)
bpy.ops.wm.save_mainfile();print('SAVED',flush=True)
spec=importlib.util.spec_from_file_location('ex',os.path.join(WS,'blender','scripts','ecosystem','06_export_all_cli.py'));ex=importlib.util.module_from_spec(spec);spec.loader.exec_module(ex)
ground.hide_render=True
ex.export_scene_fast('TT_GameStudio',os.path.join(WS,'public','models','game-studio.glb'),skip_big_water=True)
print('ALLDONE',flush=True)
