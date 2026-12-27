import bpy,bmesh,math,random,os,sys,json,importlib.util
import numpy as np
from mathutils import Vector
WS=r'd:\VAN_PHONG_AI_3D-STUDIO_GAME';OUT=os.path.join(WS,'blender','scripts','facilities_claude')
random.seed(41);U=random.uniform;R=random.random;PI=math.pi;H=PI/2
rd=lambda *p:open(os.path.join(WS,'blender','scripts',*p),encoding='utf-8').read()
lib=rd('webstudio_claude','build_webstudio.py')
lib=lib[lib.index('# ---------- textures & materials'):lib.index('# ==================== VỎ TẦNG')]
lib=lib.replace("'WS_'","'FC_'").replace("img(name+'_img',tex)","img('FC_'+name,tex)")
col=None;SC=None
exec(lib)
g=rd('gamestudio_claude','build_gamestudio.py')
g=g[g.index('# ---- màn hình bổ sung ----'):g.rindex('# ==================== VỎ TẦNG')]
exec(g)
def tex3(kind):
    W,Hh=384,216;a=np.zeros((Hh,W,3));a[:]=rgb(0x07101f)
    def rc(x,y,w,h,c): a[max(0,y):max(0,y+h),max(0,x):x+w]=rgb(c)
    yy,xx=np.mgrid[0:Hh,0:W]
    if kind=='cctv':
        for i in range(3):
            for j in range(2):
                x,y=6+i*126,8+j*104;a[y:y+96,x:x+120]=rgb(0x5a6068)+((noise(384,4)[y:y+96,x:x+120]-.5)*.5)[...,None]
                for k in range(5): rc(x+random.randint(0,90),y+random.randint(0,50),random.randint(10,30),random.randint(14,46),random.choice([0x2b3038,0x80868f,0x3a4048]))
                rc(x+3,y+88,44,4,0xe8ecf0);rc(x+108,y+88,6,6,0xff4444)
    elif kind=='golf':
        t=(yy/Hh)[...,None];a[:]=rgb(0xb7d9f5)*t+rgb(0xdfeefa)*(1-t)
        for base,amp,c,f in ((128,16,0x2f6b3a,33),(108,10,0x3f8a44,57)):
            a[yy<base+amp*np.sin(xx/f+base)]=rgb(c)
        a[(yy<100)&(abs(xx-192-(100-yy)*.3*np.sin(yy/30))<110-yy)]=rgb(0x74b95a)
        rc(214,92,3,52,0xf5f5f5);rc(217,130,18,12,0xe23b3b);rc(12,176,80,30,0x12243c)
    elif kind=='burst':
        an=np.arctan2(yy-108,xx-192);r=np.hypot(xx-192,yy-108)
        v=np.clip(np.sin(an*37+np.sin(an*11)*3)*.5+.5,0,1)**6*np.clip(1-r/230,0,1)+np.exp(-(r/34)**2)
        a[:]=np.clip(rgb(0x06122e)+v[...,None]*rgb(0x6fd8ff)*1.3,0,1)
    elif kind=='neonart':
        v=np.sin(xx/29+np.sin(yy/17)*2)+np.sin((xx+yy)/23)
        for lo,c in ((-9,0x2a1050),(-.7,0x7b2ff7),(.3,0x00c2ff),(1.0,0xff4fa3),(1.6,0xffd23f)): a[v>lo]=rgb(c)
    return a
for k in ('cctv','golf','burst','neonart'): S[k]=mat('scr_'+k,rough=.2,emit=.9,tex=tex3(k),scale=0)
ivory=mat('marble_floor',rough=.1,tex=tex_marble(),scale=3.0);plaster=mat('plaster',0xf1efea,.75);tealw=mat('med_teal_wall',0x7fb2ad,.6)
medteal=mat('med_teal',0x78b8b4,.55);medfloor=mat('med_floor',0xe7e3da,.3);red=mat('paint_red',0xc7362f,.3);blue=mat('paint_blue',0x2556b8,.45)
asphalt=mat('asphalt',0x3b3f45,.9);paver=mat('paver',0xc9c6bf,.7);hedge=mat('leaf_hedge',0x3c6b32,.9);bronze=mat('bronze',0x4a3d30,.35,.8)
nPink=mat('neon_pink',0xff3fa8,.4,0,1,3.2);nBlue=mat('neon_blue',0x2f9bff,.4,0,1,3.2);nPur=mat('neon_purple',0x9b4dff,.4,0,1,3.2);nYel=mat('neon_yellow',0xffc83d,.4,0,1,2.6)
feltg=mat('pool_felt',0x14804b,.95);tblue=mat('tt_blue',0x1b4f9c,.4);turf=mat('turf',0x3f8b3c,1);rockw=mat('climb_wall',0xb9b7b2,.95);purplec=mat('carpet_play',rough=1,tex=tex_fabric(0x34303f),scale=1.0)
brownl=mat('leather_brown',0x4b2c20,.4);beige=mat('leather_beige',0xcbb79c,.5);blk_g=mat('gloss_black',0x101114,.15,.4);water2=mat('fountain_water',0x8fd8f5,.08,0,.55,.5)
dome=mat('glass_dome',0xdff2ff,.02,0,.1);towerg=mat('tower_blue',0x3f7fae,.08,.7);yellow=mat('paint_yellow',0xf2b705,.4);orange2=mat('paint_orange',0xf47b20,.4)
# ================= khung cảnh =================
ANCH={}
def begin(name,sx,sy,cx,cy):
    global SC,col,X,Y
    old=bpy.data.scenes.get(name)
    if old and not old.get('claude'): old.name=name+'_AG'
    elif old:
        bpy.data.batch_remove(list(old.collection.all_objects))
        for c in list(old.collection.children): bpy.data.collections.remove(c)
        bpy.data.scenes.remove(old)
    SC=bpy.data.scenes.new(name);SC['claude']=1;col=bpy.data.collections.new(name+'_FC');SC.collection.children.link(col)
    X=lambda px:(px-cx)/sx;Y=lambda py:(cy-py)/sy;globals()['X']=X;globals()['Y']=Y
def anchor(sc,aid,title,sub,px,py,z): ANCH.setdefault(sc,[]).append([aid,title,sub,round(X(px),2),z,round(-Y(py),2)])
def A(a,b,h=2.6,m=None,t=.18):
    wallseg(a,b,h,m or plaster,t);wallseg(a,b,.05,slabm,t+.04,h)
def fl(x0,y0,x1,y1,m,z=0): area(x0,y0,x1,y1,z,.014,m,.002)
def person(px,py,rz=0,shirt=None,sit=False,z=0):
    e=grp(X(px),Y(py),rz,z);c=shirt or random.choice([felt,teal,dsofa,black,leather]);skin=sofam;h=.52 if sit else .88
    for s in (-.1,.1):
        if sit: rod((s,0,h),(s,.38,h),.07,black,e);rod((s,.38,h),(s,.38,.06),.055,black,e)
        else: rod((s,0,h),(s,0,.06),.068,black,e)
        box((s,.43 if sit else .05,.04),(.11,.24,.08),black,e,bev=.03)
        rod((s*2,0,h+.48),(s*2.5,.05,h+.2),.048,c,e);rod((s*2.5,.05,h+.2),(s*1.7,.26,h+.12),.036,skin,e)
    box((0,0,h+.28),(.38,.23,.55),c,e,bev=.1,seg=3);ball((0,0,h+.71),.125,skin,e,(1,1,1.15));ball((0,-.025,h+.76),.132,dwood,e,(1,1,.85))
def tv(px,py,z,w,h,k,rz=0): panel(px,py,z,w,h,k,rz)
def fence(a,b,h=1.3):
    cx,cy,L,an=seg_of(a,b);e=grp(cx,cy,an)
    box((0,0,.2),(L,.2,.4),plaster,e)
    for z in (.55,h-.08): box((0,0,z),(L,.035,.04),bronze,e)
    for i in range(int(L/.16)+1): box((-L/2+i*.16,0,(h+.4)/2),(.025,.025,h-.4),bronze,e,bev=0)
    for i in range(int(L/2.2)+2):
        x=-L/2+i*L/(int(L/2.2)+1);box((x,0,h/2+.05),(.28,.28,h+.1),plaster,e,bev=.02);box((x,0,h+.13),(.34,.34,.06),slabm,e)
def hedgerow(px0,py0,px1,py1,h=.3):
    area(px0,py0,px1,py1,0,.12,paver,.02);w=abs(X(px1)-X(px0));d=abs(Y(py1)-Y(py0))
    for i in range(int(w*d*70)+10): leaf((U(X(px0),X(px1)),U(Y(py1),Y(py0)),.14+U(0,h)),U(.09,.17),U(-1.1,.1),U(0,6.28),m=hedge if i%3 else leafs[1])
def studio(tg,direction,dist,lens=78,exposure=.2,sun_rot=(45,0,-40)):
    w=bpy.data.worlds.new(SC.name+'_W');SC.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.72,.76,.82,1);bg.inputs[1].default_value=.6
    def light(kind,p,e,color,rot=(0,0,0),size=1):
        l=bpy.data.lights.new('FC_L',kind);l.energy=e;l.color=color
        if kind=='AREA': l.size=size
        if kind=='SUN': l.angle=math.radians(4)
        o=bpy.data.objects.new('FC_L',l);col.objects.link(o);o.location=p;o.rotation_euler=rot
    light('SUN',(0,0,20),2.5,(1,.93,.84),tuple(map(math.radians,sun_rot)))
    light('AREA',(9,-11,13),650,(.86,.9,1),(math.radians(40),math.radians(28),0),10)
    for x in (-7,0,7):
        for y in (-4,4): light('AREA',(x,y,3.8),40,(1,.86,.68),size=2.5)
    cd=bpy.data.cameras.new('FC_Cam');cd.lens=lens;cam=bpy.data.objects.new('FC_Cam',cd);col.objects.link(cam);SC.camera=cam
    t=Vector(tg);cam.location=t+Vector(direction).normalized()*dist;cam.rotation_euler=(t-cam.location).to_track_quat('-Z','Y').to_euler()
    gm=bpy.data.meshes.new('bgd');bm=bmesh.new();bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=200);bm.to_mesh(gm);bm.free();gm.materials.append(None)
    SC['ground']=put(gm,mat('backdrop',0xe4e8ed,.9),(0,0,-.56)).name
    SC.render.engine='BLENDER_EEVEE';SC.render.resolution_x=1600;SC.render.resolution_y=900
    for k,v in [('taa_render_samples',48),('use_raytracing',True)]:
        if hasattr(SC.eevee,k): setattr(SC.eevee,k,v)
    SC.view_settings.view_transform='AgX';SC.view_settings.look='AgX - Medium High Contrast';SC.view_settings.exposure=exposure
