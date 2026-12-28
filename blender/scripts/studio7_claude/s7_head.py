import bpy,bmesh,math,random,os,sys,json,importlib.util
import numpy as np
from mathutils import Vector
WS=r'd:\VAN_PHONG_AI_3D-STUDIO_GAME';OUT=os.path.join(WS,'blender','scripts','studio7_claude')
random.seed(71);U=random.uniform;R=random.random;PI=math.pi;H=PI/2
col=None;SC=None
exec(open(os.path.join(OUT,'helpers.py'),encoding='utf-8').read())
def tex4(kind):
    W,Hh=384,216;a=np.zeros((Hh,W,3));a[:]=rgb(0xf6f7f9)
    def rc(x,y,w,h,c): a[max(0,y):max(0,y+h),max(0,x):x+w]=rgb(c)
    def ln(x0,y0,x1,y1,c,t=2):
        for s in np.linspace(0,1,140): rc(int(x0+(x1-x0)*s),int(y0+(y1-y0)*s),t,t,c)
    cols=[0x4f7cff,0x2fbf8f,0xffa23a,0xf0567a,0x9b6bff]
    if kind=='gantt':
        for y in range(16,190,18):
            rc(10,y+3,60,5,0x6b778d);x=80+random.randint(0,150);rc(x,y,random.randint(40,130),11,random.choice(cols));rc(76,y-3,300,1,0xdfe3ea)
    elif kind=='flow':
        P=[(30,90),(110,150),(110,40),(200,95),(290,150),(290,45)]
        for i,j in [(0,1),(0,2),(1,3),(2,3),(3,4),(3,5)]: ln(P[i][0]+55,P[i][1]+14,P[j][0],P[j][1]+14,0x42506b)
        for k,(x,y) in enumerate(P): rc(x,y,58,30,cols[k%5]);rc(x+3,y+3,52,24,0xffffff);rc(x+10,y+12,36,5,cols[k%5])
        for i in range(10): rc(random.randint(8,350),random.choice([6,190]),18,16,random.choice([0xffe066,0xffadc0,0x9fe0ff]))
    elif kind=='figma':
        rc(0,0,52,Hh,0x2b2f3a);rc(332,0,52,Hh,0xeceef2)
        for y in range(14,200,14): rc(8,y,random.randint(20,38),4,0x8d97ad);rc(340,y,34,6,random.choice(cols+[0xd5d9e2]))
        for i,x in enumerate((72,160,248)): rc(x,30,70,156,0x1d2230);rc(x+4,34,62,148,0xffffff);rc(x+4,140,62,42,cols[i*2%5]);[rc(x+10,y,random.randint(30,50),7,0xc3c9d6) for y in range(52,130,16)]
    elif kind=='swatch':
        pal=[0x1b2a4a,0x2f6fed,0x57b8ff,0xffa23a,0xf0567a,0xf6e7c1,0x2fbf8f,0x9b6bff]
        for j in range(5):
            for i in range(9): rc(10+i*41,14+j*40,34,32,pal[(i+j*3)%8])
    elif kind=='funnel':
        for i,w in enumerate((320,250,185,125,70)): rc(192-w//2,172-i*36,w,30,cols[i])
    elif kind=='heat':
        yy,xx=np.mgrid[0:Hh,0:W];v=sum(np.exp(-(((xx-random.randint(40,340))/50)**2+((yy-random.randint(30,190))/38)**2)) for i in range(7))
        v=np.clip(v/v.max(),0,1)
        for lo,c in ((0,0x1d3f8f),(.18,0x1fb6c9),(.36,0x7ed957),(.55,0xffd23f),(.74,0xff7a2f),(.9,0xe0302a)): a[v>=lo]=rgb(c)
        rc(0,196,W,20,0xffffff)
    elif kind=='web3d':
        a[:]=rgb(0x0d1a33)
        for i in range(0,384,24): ln(192,110,i,0,0x1f4a78,1)
        for y in (10,34,62): rc(0,y,W,1,0x1f4a78)
        def iso(x,y,s,c):
            P=[(x,y+s),(x+s*1.3,y+s*.45),(x,y-s*.1),(x-s*1.3,y+s*.45)];B=[(p[0],p[1]-s) for p in P]
            for Q_ in (P,B):
                for p,q in zip(Q_,Q_[1:]+Q_[:1]): ln(p[0],p[1],q[0],q[1],c,2)
            for p,q in zip(P,B): ln(p[0],p[1],q[0],q[1],c,2)
        iso(190,100,58,0x4fe3ff);iso(190,128,30,0xb07cff)
        for x in (12,310): [rc(x,y,random.randint(20,60),4,random.choice(cols)) for y in range(20,200,12)]
    return a
for k in ('gantt','flow','figma','swatch','funnel','heat','web3d'): S[k]=mat('scr_'+k,rough=.25,emit=.8,tex=tex4(k),scale=0)
def tex_marble_dark():
    n=512;g=noise(n,6);y,x=np.mgrid[0:n,0:n];v=np.abs(np.sin((x+y*.45)/64+g*9))
    return np.clip(rgb(0x17181c)+(np.clip(1-v*9,0,1)*.6+(noise(n,5)-.5)*.05)[...,None],0,1)
nero=mat('marble_nero',rough=.12,tex=tex_marble_dark(),scale=1.4);calac=mat('marble_white_floor',rough=.08,tex=tex_marble(),scale=3.4)
ash=mat('wood_ash',rough=.35,tex=tex_wood(0xd8b98a),scale=1.4);parq=mat('floor_oak_light',rough=.35,tex=tex_wood(0xc7a172),scale=2.6)
dfloor=mat('floor_walnut',rough=.32,tex=tex_wood(0x6e4a34),scale=2.6);teak=mat('deck_teak',rough=.55,tex=tex_wood(0x9a6b45),scale=1.6)
navy=mat('wall_navy',0x263047,.75);navyf=mat('carpet_navy',rough=1,tex=tex_fabric(0x333d52),scale=1.0);conc=mat('floor_concrete',0x5b5f66,.45);cdark=mat('floor_server',0x44474d,.4)
terra_c=mat('terracotta',0xc4684a,.8);terra_f=mat('carpet_terracotta',rough=1,tex=tex_fabric(0xb9694b),scale=1.0);terra_s=mat('sofa_terracotta',rough=.95,tex=tex_fabric(0xb75a3c),scale=.6)
cream_w=mat('wall_cream',0xefe2cc,.7);terrazzo=mat('floor_terrazzo',rough=.3,tex=tex_stone(),scale=1.5);teal_led=mat('led_teal',0x2fe6d0,.4,0,1,3.0)
cognac=mat('leather_cognac',0x9a4f26,.42);poolw=mat('pool_water',0x2fb6cf,.05,0,.5,.25);poolt=mat('pool_tile',0x7fd6de,.25);crystal=mat('glass_vitrine',0xdff4ff,.02,0,.1)
def begin(name,sx,sy,cx,cy,oldsuffix):
    global SC,col
    old=bpy.data.scenes.get(name)
    if old and old.get('s7'):
        bpy.data.batch_remove(list(old.collection.all_objects))
        for c in list(old.collection.children): bpy.data.collections.remove(c)
        bpy.data.scenes.remove(old)
    elif old: old.name=name+oldsuffix
    SC=bpy.data.scenes.new(name);SC['s7']=1;col=bpy.data.collections.new(name+'_S7');SC.collection.children.link(col)
    globals()['X']=lambda px:(px-cx)/sx;globals()['Y']=lambda py:(cy-py)/sy
ANCH={}
def anchor(sc,aid,title,sub,px,py,z): ANCH.setdefault(sc,[]).append([aid,title,sub,round(X(px),2),z,round(-Y(py),2)])
def fl(x0,y0,x1,y1,m,z=0): area(x0,y0,x1,y1,z,.014,m,.002)
def W_(a,b,h=2.6,m=None,t=.18): wallseg(a,b,h,m or wall,t);wallseg(a,b,.05,frame,t+.02,h)
def mchair(px,py,rz,m=None,z=0):
    """ghế công thái học màu sáng/tối"""
    chair(X(px),Y(py),rz,m or black,z)
def windows(a,b,z0=1.0,z1=2.4,n=2):
    cx,cy,L,an=seg_of(a,b);e=grp(cx,cy,an)
    for i in range(n):
        u=-L/2+L*(i+.5)/n;w=L/n*.72
        box((u,-.1,(z0+z1)/2),(w,.03,z1-z0),mat('window_sky',0xbfe0f5,.1,0,1,.7),e,bev=0)
        for dx in (-w/2,0,w/2): box((u+dx,-.12,(z0+z1)/2),(.05,.04,z1-z0),frame,e)
        for z in (z0,z1): box((u,-.12,z),(w+.05,.05,.05),frame,e)
def studio(tg,direction,dist,exposure=.15):
    w=bpy.data.worlds.new(SC.name+'_W7');SC.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.7,.74,.8,1);bg.inputs[1].default_value=.55
    def light(kind,p,e,color,rot=(0,0,0),size=1):
        l=bpy.data.lights.new('W7_L',kind);l.energy=e;l.color=color
        if kind=='AREA': l.size=size
        if kind=='SUN': l.angle=math.radians(4)
        o=bpy.data.objects.new('W7_L',l);col.objects.link(o);o.location=p;o.rotation_euler=rot
    light('SUN',(0,0,20),2.3,(1,.92,.82),(math.radians(44),0,math.radians(34)))
    light('AREA',(-10,-12,15),750,(.86,.9,1),(math.radians(40),math.radians(-30),0),11)
    for x in (-9,0,9):
        for y in (-6,5): light('AREA',(x,y,3.4),45,(1,.85,.66),size=2.4)
    cd=bpy.data.cameras.new('W7_Cam');cd.lens=78;cam=bpy.data.objects.new('W7_Cam',cd);col.objects.link(cam);SC.camera=cam
    t=Vector(tg);cam.location=t+Vector(direction).normalized()*dist;cam.rotation_euler=(t-cam.location).to_track_quat('-Z','Y').to_euler()
    gm=bpy.data.meshes.new('bgd');bm=bmesh.new();bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=200);bm.to_mesh(gm);bm.free();gm.materials.append(None)
    SC['ground']=put(gm,mat('backdrop',0xe4e8ed,.9),(0,0,-.62)).name
    SC.render.engine='BLENDER_EEVEE';SC.render.resolution_x=1920;SC.render.resolution_y=1080
    for k,v in [('taa_render_samples',64),('use_raytracing',True)]:
        if hasattr(SC.eevee,k): setattr(SC.eevee,k,v)
    SC.view_settings.view_transform='AgX';SC.view_settings.look='AgX - Medium High Contrast';SC.view_settings.exposure=exposure
