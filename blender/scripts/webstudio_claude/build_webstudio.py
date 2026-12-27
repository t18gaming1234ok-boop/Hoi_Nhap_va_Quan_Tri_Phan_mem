import bpy,bmesh,math,random,os,sys,time,importlib.util
import numpy as np
from mathutils import Vector,Matrix
WS=r'd:\VAN_PHONG_AI_3D-STUDIO_GAME'
random.seed(12);U=random.uniform;R=random.random;PI=math.pi;H=PI/2
# ---------- scene ----------
old=bpy.data.scenes.get('TT_WebStudio')
if old and not old.get('claude'): old.name='TT_WebStudio_AG'
elif old:
    for o in list(old.collection.all_objects): bpy.data.objects.remove(o)
    for c in list(old.collection.children): bpy.data.collections.remove(c)
    bpy.data.scenes.remove(old)
SC=bpy.data.scenes.new('TT_WebStudio');SC['claude']=1
col=bpy.data.collections.new('WS2_Floor12');SC.collection.children.link(col)
# ---------- textures & materials ----------
def lin(h): return tuple((((h>>s)&255)/255)**2.2 for s in (16,8,0))
def img(name,a):
    old=bpy.data.images.get(name)
    if old: bpy.data.images.remove(old)
    h,w=a.shape[:2];im=bpy.data.images.new(name,w,h,alpha=True)
    im.pixels.foreach_set(np.dstack([a,np.ones((h,w))]).astype(np.float32).ravel());im.pack();return im
rng=np.random.default_rng(3)
def rgb(h): return np.array([((h>>s)&255)/255 for s in (16,8,0)])
def noise(n,oct=5):
    a=np.zeros((n,n))
    for o in range(oct):
        k=4*2**o;g=rng.random((k,k));x=np.linspace(0,k,n,endpoint=False);i=x.astype(int);f=x-i;j=(i+1)%k
        r=g[i][:,i]*(1-f)[None,:]+g[i][:,j]*f[None,:];r2=g[j][:,i]*(1-f)[None,:]+g[j][:,j]*f[None,:]
        a+=(r*(1-f)[:,None]+r2*f[:,None])/2**o
    return a/a.max()
def tex_wood(base):
    n=512;g=noise(n,4);y,x=np.mgrid[0:n,0:n];s=np.sin(y/5.5+g*14)*.035+(g-.5)*.16
    return np.clip(rgb(base)+s[...,None],0,1)
def tex_stone():
    n=512;a=rgb(0xd9d4ca)+((noise(n,6)-.55)*.12)[...,None]
    sp=rng.random((n,n));a[sp>.985]-=.09;a[sp<.008]+=.08;a[::256,:]-=.07;a[:,::256]-=.07;return np.clip(a,0,1)
def tex_marble():
    n=512;g=noise(n,6);y,x=np.mgrid[0:n,0:n];v=np.abs(np.sin((x+y*.45)/70+g*9))
    return np.clip(rgb(0xf0ede8)-(np.clip(1-v*7,0,1)*.28+(noise(n,5)-.5)*.07)[...,None],0,1)
def tex_fabric(base): return np.clip(rgb(base)+((rng.random((256,256))-.5)*.09+(noise(256)-.5)*.08)[...,None],0,1)
def tex_screen(kind):
    W,Hh=384,216;a=np.zeros((Hh,W,3));a[:]=rgb(0x101828)
    def rc(x,y,w,h,c): a[max(0,y):y+h,max(0,x):x+w]=rgb(c)
    cols=[0x4fc3f7,0xffca57,0xf06292,0x81e6a9,0xb39ddb]
    if kind=='code':
        rc(0,0,60,Hh,0x0b1220)
        for y in range(10,Hh-14,9):
            x=70+random.randint(0,4)*14;rc(10,y,random.randint(20,40),3,0x54627a)
            for i in range(random.randint(1,4)):
                w=random.randint(14,62);rc(x,y,min(w,W-x-4),4,random.choice(cols));x+=w+7
    elif kind in ('web','ux'):
        a[:]=rgb(0xf3f5f8);rc(0,Hh-22,W,22,0x1b2a4a);[rc(230+i*38,Hh-14,26,5,0xc8d4ea) for i in range(4)]
        rc(14,104,356,78,0x2f6fed if kind=='web' else 0x6b4fd8);rc(32,154,170,12,0xffffff);rc(32,136,120,6,0xdbe6ff);rc(32,116,66,14,0xffa23a)
        for i in range(3): x=14+i*122;rc(x,14,112,78,0xffffff);rc(x+6,46,100,40,cols[i]);rc(x+6,30,80,6,0x8793a8);rc(x+6,20,56,5,0xb9c2d0)
    elif kind=='data':
        for i in range(16): h=random.randint(20,80);rc(16+i*14,18,9,h,cols[0] if i%4 else cols[1])
        y=150
        for x in range(12,240,3): y=int(np.clip(y+U(-7,7),118,195));rc(x,y,4,3,cols[3])
        pts=[(random.randint(260,370),random.randint(20,196)) for i in range(24)]
        for i,(x,y) in enumerate(pts):
            x2,y2=pts[(i+3)%24]
            for t in np.linspace(0,1,60): rc(int(x+(x2-x)*t),int(y+(y2-y)*t),1,1,0x35557f)
            rc(x-3,y-3,7,7,cols[i%5])
    else:  # board
        a[:]=rgb(0xfbfbf8)
        def ln(x0,y0,x1,y1):
            for t in np.linspace(0,1,200): rc(int(x0+(x1-x0)*t),int(y0+(y1-y0)*t),2,2,0x35415a)
        for x,y in [(30,150),(150,170),(270,140),(90,60),(210,50),(310,45)]:
            ln(x,y,x+70,y);ln(x,y+32,x+70,y+32);ln(x,y,x,y+32);ln(x+70,y,x+70,y+32);rc(x+10,y+14,46,4,random.choice(cols))
        ln(100,165,150,185);ln(220,185,270,160);ln(65,150,120,92);ln(185,170,240,82);ln(305,140,345,77)
    return a
MT={}
def mat(n,h=0xcccccc,rough=.5,metal=0,alpha=1,emit=0,tex=None,scale=1.0):
    name='WS_'+n
    if name in MT: return MT[name]
    m=bpy.data.materials.get(name)
    if m: bpy.data.materials.remove(m)
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];I=b.inputs
    I['Base Color'].default_value=(*lin(h),1);I['Roughness'].default_value=rough;I['Metallic'].default_value=metal
    if alpha<1: I['Alpha'].default_value=alpha;m.surface_render_method='BLENDED'
    if emit and tex is None: I['Emission Color'].default_value=(*lin(h),1);I['Emission Strength'].default_value=emit
    if tex is not None:
        t=nt.nodes.new('ShaderNodeTexImage');t.image=img(name+'_img',tex)
        if emit:
            I['Base Color'].default_value=(0,0,0,1);nt.links.new(t.outputs[0],I['Emission Color']);I['Emission Strength'].default_value=emit
        else: nt.links.new(t.outputs[0],I['Base Color'])
    m['uvs']=scale;MT[name]=m;return m
floorm=mat('floor_stone',rough=.28,tex=tex_stone(),scale=2.4)
oak=mat('oak',rough=.42,tex=tex_wood(0xc09a6c),scale=1.3);walnut=mat('walnut',rough=.38,tex=tex_wood(0x7c5236),scale=1.3)
marble=mat('marble',rough=.14,tex=tex_marble(),scale=1.6)
rugm=mat('rug',rough=1,tex=tex_fabric(0xbdb7ad),scale=1.2);sofam=mat('sofa_cream',rough=.95,tex=tex_fabric(0xd8d0c2),scale=.7)
teal=mat('booth_teal',rough=.9,tex=tex_fabric(0x58857e),scale=.6);felt=mat('felt_grey',rough=1,tex=tex_fabric(0x9aa0a6),scale=.6)
wall=mat('wall_white',0xeeebe5,.7);slabm=mat('slab',0xe2ded6,.6);white=mat('desk_white',0xf4f4f2,.28);black=mat('black_matte',0x17181b,.45,.3)
mesh_bk=mat('chair_mesh',0x25272c,.8);steel=mat('steel',0xc3c8ce,.22,1);dark=mat('core_dark',0x3a3d43,.7);corew=mat('core_wall',0xd9d5cd,.65)
glass=mat('glass_clear',0xcfe6f2,.04,0,.16);glassf=mat('glass_frost',0xe8f2f6,.35,0,.34);frame=mat('mullion',0x2b2e33,.35,.7)
warm=mat('led_warm',0xffd199,.4,0,1,3.0);leafs=[mat('leaf_%d'%i,c,.55) for i,c in enumerate([0x3f7a36,0x5a9645,0x2c5e2e,0x78a84f])]
soil=mat('soil',0x35261b,1);potw=mat('pot_white',0xe9e6e0,.3);rope=mat('rattan',0xb48d62,.7);gold=mat('brass',0xc99a52,.25,1)
S={k:mat('scr_'+k,rough=.2,emit=.85 if k!='board' else .5,tex=tex_screen(k),scale=0) for k in ('code','web','ux','data','board')}
# ---------- geometry ----------
ME={}
def boxuv(bm,s):
    uv=bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        nx,ny,nz=map(abs,f.normal)
        for l in f.loops:
            c=l.vert.co
            l[uv].uv=((c.x/s,c.y/s) if nz>=max(nx,ny) else (c.y/s,c.z/s) if nx>=ny else (c.x/s,c.z/s))
def put(me,m,p=(0,0,0),parent=None,rz=0,rot=None,sc=(1,1,1)):
    o=bpy.data.objects.new('ws',me);col.objects.link(o);o.location=p;o.rotation_euler=rot or (0,0,rz);o.scale=sc;o.parent=parent
    o.material_slots[0].link='OBJECT';o.material_slots[0].material=m;return o
def mk(key,fn,uvs=0,smooth=False):
    if key not in ME:
        bm=bmesh.new();fn(bm);bm.normal_update()
        if uvs: boxuv(bm,uvs)
        me=bpy.data.meshes.new('ws');bm.to_mesh(me);bm.free();me.materials.append(None)
        if smooth: me.shade_smooth()
        ME[key]=me
    return ME[key]
def box(p,d,m,parent=None,rz=0,bev=.012,seg=2,rot=None):
    d=tuple(round(max(v,.002),4) for v in d);bv=round(min(bev,min(d)*.45),4)
    def f(bm):
        bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=d,verts=bm.verts)
        if bv>.004: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bv,segments=seg,affect='EDGES',profile=.5)
    u=m.get('uvs',0)
    return put(mk(('b',d,bv,seg,u),f,u),m,p,parent,rz,rot)
def cyl(p,r,h,m,parent=None,r2=None,seg=20,rot=None):
    r2=r if r2 is None else r2;u=m.get('uvs',0)
    return put(mk(('c',round(r,3),round(r2,3),round(h,3),seg,u),lambda bm:bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r2,depth=h),u),m,p,parent,0,rot)
def ball(p,r,m,parent=None,sc=(1,1,1)):
    return put(mk(('s',),lambda bm:bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1),0,True),m,p,parent,sc=tuple(r*v for v in sc))
def grp(x,y,rz=0,z=0,parent=None):
    e=bpy.data.objects.new('g',None);col.objects.link(e);e.location=(x,y,z);e.rotation_euler=(0,0,rz);e.parent=parent;return e
def quad(p,w,h,m,parent=None,rz=0,rot=None):
    def f(bm):
        uv=bm.loops.layers.uv.new('UVMap')
        fc=bm.faces.new([bm.verts.new((x*w/2,0,z*h/2)) for x,z in [(-1,-1),(1,-1),(1,1),(-1,1)]])
        for l,c in zip(fc.loops,[(0,0),(1,0),(1,1),(0,1)]): l[uv].uv=c
    return put(mk(('q',round(w,3),round(h,3)),f),m,p,parent,rz,rot)
def rod(a,b,r,m,parent=None,seg=8):
    a=Vector(a);b=Vector(b);d=b-a
    o=cyl(tuple((a+b)/2),r,d.length,m,parent,seg=seg);o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return o
# ---------- plan coordinates (pixel trên bản vẽ) ----------
def X(px): return (px-198)/33.42-12
def Y(py): return 9-(py-117)/31.85
def P(px,py,z=0): return (X(px),Y(py),z)
def area(px0,py0,px1,py1,z,h,m,bev=.012):
    return box(((X(px0)+X(px1))/2,(Y(py0)+Y(py1))/2,z+h/2),(abs(X(px1)-X(px0)),abs(Y(py1)-Y(py0)),h),m,bev=bev)
def poly(pts,z0,z1,m):
    def f(bm):
        f_=bm.faces.new([bm.verts.new((X(a),Y(b),z0)) for a,b in pts])
        e=bmesh.ops.extrude_face_region(bm,geom=[f_])
        bmesh.ops.translate(bm,vec=(0,0,z1-z0),verts=[v for v in e['geom'] if isinstance(v,bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    return put(mk(('p',tuple(pts),z0,z1),f,m.get('uvs',0)),m)
def seg_of(a,b):
    ax,ay,bx,by=X(a[0]),Y(a[1]),X(b[0]),Y(b[1])
    return (ax+bx)/2,(ay+by)/2,math.hypot(bx-ax,by-ay),math.atan2(by-ay,bx-ax)
def wallseg(a,b,h=2.8,m=None,t=.14,z=0):
    cx,cy,L,an=seg_of(a,b);box((cx,cy,z+h/2),(L+t*.6,t,h),m or wall,rz=an,bev=.01)
def glazing(a,b,h=2.7,pane=1.05,g=None,door=False):
    cx,cy,L,an=seg_of(a,b);e=grp(cx,cy,an);n=max(1,round(L/pane))
    box((0,0,h/2),(L,.02,h-.08),g or glass,e,bev=0)
    for z in (.04,h-.02): box((0,0,z),(L,.075,.07),frame,e)
    for i in range(n+1): box((-L/2+i*L/n,0,h/2),(.055,.085,h),frame,e,bev=.008)
    if door and n>1: rod((-L/2+L/n-.12,-.07,.85),(-L/2+L/n-.12,-.07,1.35),.018,steel,e)
def panel(px,py,z,w,h,kind,rz=0):
    e=grp(X(px),Y(py),rz,z);box((0,0,0),(w+.07,.05,h+.07),black,e,bev=.01);quad((0,-.028,0),w,h,S[kind],e)
    return e
# ---------- cây ----------
def leafmesh(bm):
    pts=[(0,0,0),(.28,.17,.05),(.62,.2,.07),(1,0,-.03),(.62,-.2,.07),(.28,-.17,.05),(.34,0,0),(.7,0,.0)]
    v=[bm.verts.new(p) for p in pts]
    for f in [(0,1,6),(1,2,7,6),(2,3,7),(3,4,7),(4,5,6,7),(5,0,6)]: bm.faces.new([v[i] for i in f])
def leaf(p,s,pitch,yaw,parent=None,m=None):
    put(mk(('leaf',),leafmesh),m or random.choice(leafs),p,parent,rot=(U(-.3,.3),pitch,yaw),sc=(s,s,s))
def shrub(x,y,z,r,n,s=.2,parent=None):
    for i in range(n):
        a=U(0,2*PI);d=r*math.sqrt(R());leaf((x+math.cos(a)*d,y+math.sin(a)*d,z+U(0,r*.9)),s*U(.7,1.35),U(-1.1,.1),a+U(-.6,.6),parent)
def plant(px,py,s=1,z=0):
    x,y=X(px),Y(py);cyl((x,y,z+.24*s),.19*s,.48*s,potw,r2=.27*s,seg=28);cyl((x,y,z+.485*s),.24*s,.02,soil)
    for i in range(6): rod((x,y,z+.45*s),(x+U(-.17,.17)*s,y+U(-.17,.17)*s,z+U(.9,1.5)*s),.012*s,walnut)
    for i in range(95):
        a=U(0,2*PI);t=R();leaf((x+math.cos(a)*U(0,.2)*s,y+math.sin(a)*U(0,.2)*s,z+(.6+t)*s),U(.2,.36)*s,U(-.9,.25),a)
def planter(px0,py0,px1,py1,h=.55,n=None,s=.24):
    area(px0,py0,px1,py1,0,h,potw,.03);area(px0+2,py0+2,px1-2,py1-2,h,.02,soil)
    w=abs(X(px1)-X(px0));d=abs(Y(py1)-Y(py0))
    for i in range(n or int((w+d)*55)):
        leaf((U(X(px0)+.08,X(px1)-.08),U(Y(py1)+.08,Y(py0)-.08),h+U(0,.34)),s*U(.7,1.3),U(-1.2,.0),U(0,2*PI))
# ---------- nội thất ----------
def chair(x,y,rz,m=None,z=0):
    """ghế công thái học; mặt hướng +Y cục bộ"""
    e=grp(x,y,rz,z);m=m or black
    for i in range(5):
        a=i*2*PI/5+.3;rod((0,0,.11),(math.cos(a)*.3,math.sin(a)*.3,.065),.018,steel,e);ball((math.cos(a)*.3,math.sin(a)*.3,.035),.033,black,e)
    cyl((0,0,.27),.028,.32,steel,e,seg=10);box((0,0,.45),(.2,.22,.05),black,e)
    box((0,0,.5),(.48,.46,.075),m,e,bev=.035,seg=3)
    for sx in (-.21,.21):
        rod((sx,-.2,.52),(sx*1.05,-.27,.82),.014,black,e);rod((sx*1.05,-.27,.82),(sx*.9,-.3,1.12),.014,black,e)
        rod((sx*1.2,-.04,.5),(sx*1.2,-.02,.67),.015,black,e);box((sx*1.2,.02,.69),(.055,.26,.028),black,e,bev=.01)
    box((0,-.29,.88),(.4,.025,.44),mesh_bk,e,rot=(.09,0,0),bev=.01)
    box((0,-.305,1.11),(.4,.04,.035),black,e);box((0,-.27,.76),(.3,.035,.07),black,e)
    box((0,-.31,1.22),(.24,.045,.11),mesh_bk,e,bev=.02);rod((0,-.3,1.1),(0,-.31,1.18),.012,black,e)
def seatchair(x,y,rz,m,z=0,h=.45):
    """ghế gỗ/nệm bốn chân; mặt hướng +Y cục bộ"""
    e=grp(x,y,rz,z)
    for sx in (-.2,.2):
        for sy in (-.19,.19): rod((sx*1.15,sy*1.15,0),(sx,sy,h),.017,walnut,e)
    box((0,0,h+.03),(.5,.48,.09),m,e,bev=.045,seg=3);box((0,-.23,h+.33),(.5,.09,.38),m,e,bev=.045,seg=3,rot=(.1,0,0))
def armchair(x,y,rz,m=None):
    m=m or sofam;e=grp(x,y,rz)
    for sx in (-.27,.27):
        for sy in (-.26,.26): rod((sx,sy,0),(sx*.85,sy*.85,.2),.02,walnut,e)
    box((0,0,.33),(.72,.68,.2),m,e,bev=.09,seg=4);box((0,.04,.47),(.52,.52,.1),m,e,bev=.05,seg=3)
    for i in range(7):
        a=PI+PI*i/6;box((math.cos(a)*.34,math.sin(a)*.3,.58),(.2,.13,.42),m,e,rz=a+H,bev=.06,seg=3)
def sofa(px,py,w,rz,m=None):
    """mặt ngồi hướng +Y cục bộ"""
    m=m or sofam;e=grp(X(px),Y(py),rz)
    for sx in (-w/2+.12,w/2-.12):
        for sy in (-.33,.33): cyl((sx,sy,.06),.025,.12,walnut,e)
    box((0,0,.24),(w,.9,.22),m,e,bev=.08,seg=3);box((0,-.35,.6),(w,.22,.52),m,e,bev=.1,seg=4)
    for s in (-1,1): box((s*(w/2-.1),.02,.47),(.2,.9,.36),m,e,bev=.09,seg=4)
    n=max(1,round((w-.4)/.75));cw=(w-.4)/n
    for i in range(n):
        cx=-(w-.4)/2+cw*(i+.5);box((cx,.08,.42),(cw-.025,.66,.17),m,e,bev=.075,seg=3);box((cx,-.19,.7),(cw-.07,.17,.36),m,e,bev=.08,seg=3,rot=(.2,0,0))
    box((-w/2+.38,-.06,.66),(.34,.14,.32),teal,e,rz=.25,bev=.07,seg=3)
def rtable(x,y,r,h,top,z=0):
    cyl((x,y,z+h),r,.04,top,seg=40);cyl((x,y,z+h/2),.028,h,steel,seg=10);cyl((x,y,z+.012),r*.6,.025,steel,seg=32)
def mug(x,y,z,parent=None):
    cyl((x,y,z+.05),.038,.1,potw,parent,seg=12);cyl((x,y,z+.098),.03,.008,soil,parent,seg=12)
def monitor(e,x,y,z,kind,yaw=0,w=.62):
    g=grp(x,y,yaw,z,e);h=w*.56
    box((0,0,.3),(w,.028,h),black,g,bev=.008);quad((0,-.016,.3),w-.03,h-.035,S[kind],g)
    rod((0,.035,0),(0,.025,.24),.018,black,g);box((0,.02,.006),(.22,.17,.012),black,g,bev=.004)
def seat_set(e,x,sy,kinds):
    """một chỗ ngồi trên bàn đôi; sy=-1 người ngồi phía nam"""
    g=grp(x,sy*.4,0 if sy<0 else PI,0,e)
    monitor(g,-.31,.27,.755,kinds[0],.16,.6);monitor(g,.31,.27,.755,kinds[1],-.16,.6)
    box((-.06,-.09,.764),(.43,.14,.018),black,g,bev=.006)
    for r in range(3):
        for c in range(10): box((-.245+c*.041,-.13+r*.04,.777),(.033,.031,.008),mesh_bk,g,bev=0)
    ball((.27,-.09,.77),1,black,g,(.033,.052,.02));box((.27,-.09,.757),(.2,.2,.004),felt,g,bev=0)
    if R()<.6: mug(-.55,-.05,.755,g)
    if R()<.4: box((.54,.04,.765),(.2,.27,.02),random.choice([teal,walnut,felt]),g,rz=U(-.3,.3),bev=.003)
def bench(px0,px1,py,n):
    """bàn đôi n chỗ mỗi phía"""
    x0,x1=X(px0),X(px1);cx=(x0+x1)/2;W=x1-x0;sw=W/n;e=grp(cx,Y(py))
    for sy in (-1,1):
        for i in range(n):
            x=-W/2+sw*(i+.5);box((x,sy*.38,.735),(sw-.012,.74,.035),white,e,bev=.008)
            seat_set(e,x,sy,random.choice([('code','web'),('code','code'),('code','ux'),('web','code')]))
            c=Vector((cx+x+U(-.05,.05),Y(py)+sy*1.0+U(-.06,.04)*sy));chair(c.x,c.y,(0 if sy<0 else PI)+U(-.14,.14))
    box((0,0,.99),(W,.045,.42),felt,e,bev=.015);box((0,0,.66),(W-.2,.24,.05),steel,e,bev=.006)
    for i in range(n+1):
        x=max(-W/2+.06,min(W/2-.06,-W/2+i*sw))
        box((x,0,.36),(.07,.1,.72),white,e,bev=.01);box((x,0,.025),(.085,1.3,.05),white,e,bev=.012)
    for i in range(n):
        if i%2==0: box((-W/2+sw*(i+1)-.14,.34,.24),(.2,.44,.46),black,e,bev=.015);box((-W/2+sw*(i+1)-.14,.118,.3),(.014,.006,.22),warm,e,bev=0)
# ==================== VỎ TẦNG ====================
outline=[(198,117),(1003,117),(955,310),(940,505),(870,690),(848,690),(198,690)]
deck=[(145,115),(198,115),(198,117),(1003,117),(955,310),(940,505),(868,695),(848,748),(145,748)]
poly(deck,-.55,-.04,slabm);poly(outline,-.04,0,floorm)
area(146,116,197,747,-.04,.035,floorm);area(198,691,846,747,-.04,.035,floorm)
for z in (-.18,):
    for a,b in [((145,748),(848,748)),((145,115),(145,748))]: wallseg(a,b,.06,warm,.03,z)
# tường bắc (kín) + tường đông (thấp, ốp gỗ)
wallseg((445,117),(1003,117),2.9,wall,.18)
glazing((198,117),(445,117),2.9,1.05)
for a,b in [((1003,117),(955,310)),((955,310),(940,505)),((940,505),(870,690)),((870,690),(848,690))]:
    wallseg(a,b,.9,wall,.16);wallseg(a,b,.05,frame,.19,.9)
# kính tây + nam, cột
for a,b in [((200,130),(200,295)),((205,305),(205,485)),((205,495),(205,678))]: glazing(a,b,2.9,1.0,door=True)
for a,b in [((220,690),(408,690)),((432,690),(628,690)),((652,690),(846,690))]: glazing(a,b,2.5,1.1,door=True)
for px,py in [(204,122),(208,300),(208,490),(208,684),(420,684),(638,684)]:
    area(px-9,py-9,px+9,py+9,0,3.0,wall,.03);area(px-11,py-11,px+11,py+11,3.0,.06,frame)
# lan can ban công
def rail(a,b):
    cx,cy,L,an=seg_of(a,b);e=grp(cx,cy,an);n=round(L/1.2)
    box((0,0,.52),(L,.018,.9),glass,e,bev=0);box((0,0,1.02),(L,.06,.045),steel,e)
    for i in range(n+1): box((-L/2+i*L/n,0,.52),(.04,.05,1.02),steel,e,bev=.008)
    box((0,0,.04),(L,.1,.08),slabm,e)
rail((148,118),(148,744));rail((148,744),(846,744));rail((148,118),(196,118))
# ==================== BAN CÔNG ====================
for a in [(150,122,194,178),(150,300,170,345),(150,640,172,696),(150,720,182,742),(404,697,438,742),(622,697,656,742),(800,718,842,742)]: planter(*a,h=.48,s=.34)
for px,py in [(166,150),(420,720),(640,720),(822,722)]: plant(px,py,.95)
sofa(248,722,1.7,0);rtable(X(248),Y(704),.32,.38,oak)
for px,py in [(216,718),(283,718)]: seatchair(X(px),Y(py),-H if px>248 else H,sofam,h=.32)
for cx,cy in [(172,565),(575,716),(742,718)]:
    rtable(X(cx),Y(cy),.34,.62,marble);mug(X(cx)+.1,Y(cy),.64)
    for dx,dy,rz in ([(0,-26,PI),(0,26,0)] if cx==172 else [(-27,0,-H),(27,0,H)]):
        seatchair(X(cx+dx),Y(cy+dy),rz,rope,h=.38)
# ==================== DEV PODS ====================
for py in (381,462,545,622): bench(219,386,py,4)
for py in (558,628): bench(452,575,py,3)
planter(384,520,397,570,.62);planter(384,598,397,650,.62);planter(432,360,443,372,.5)
for px,py in [(400,345),(628,668),(232,672)]: plant(px,py,1.05)
# vách sau dãy dev + màn hình quảng bá
wallseg((214,299),(392,299),2.7,wall,.16);panel(262,303,1.65,1.55,.95,'web');panel(322,303,1.6,.5,1.0,'ux');panel(355,303,1.6,.5,1.0,'code')
area(240,305,318,322,0,.55,oak,.03);area(330,303,386,328,0,.85,white,.03)
for i in range(3): area(334+i*17,307,347+i*17,322,.85,.12,random.choice([black,felt,steel]))
# ==================== UX KIOSK & DEVICE LAB ====================
for i,px in enumerate((277,335,385)): panel(px,122,1.6,1.55,.95,'board')
for py,k in ((200,'ux'),(258,'data')):
    e=grp(X(232),Y(py),H+.12)
    box((0,0,.03),(.6,.45,.05),steel,e,bev=.02);rod((0,.05,.05),(0,-.06,.92),.055,steel,e,12);rod((0,.05,.05),(0,.16,.5),.03,white,e)
    s=grp(0,-.08,0,1.04,e);s.rotation_euler=(-.55,0,0);box((0,0,0),(.98,.05,.62),black,s,bev=.02);quad((0,-.028,0),.92,.56,S[k],s)
# kệ điện thoại 3x3
e=grp(X(304),Y(208))
box((0,.14,.85),(1.3,.05,1.7),white,e);[box((sx,0,.85),(.05,.34,1.7),oak,e) for sx in (-.66,.66)]
for j in range(3):
    z=.42+j*.46;box((0,0,z),(1.3,.32,.035),oak,e)
    for i in range(3):
        x=-.4+i*.4;box((x,-.02,z+.17),(.19,.022,.31),black,e,rot=(-.16,0,0),bev=.02);quad((x,-.04,z+.17),.165,.275,S[random.choice(['ux','web','code'])],e,rot=(-.16,0,0))
    box((0,.1,z+.4),(1.24,.02,.015),warm,e,bev=0)
area(308,244,358,264,.78,.04,oak);[rod(P(a,b,0),P(a,b,.78),.022,black) for a,b in [(311,247),(355,247),(311,261),(355,261)]]
panel(333,254,.85,.001,.001,'ux');box(P(325,253,.83),(.46,.3,.012),black);quad(P(325,253,.838),.43,.27,S['ux'],rot=(-H,0,0))
for px in (318,333,348): cyl(P(px,276,.64),.16,.05,black);rod(P(px,276,0),P(px,276,.63),.024,steel)
rtable(X(383),Y(196),.33,.6,white);mug(X(383),Y(196),.62)
e=grp(X(432),Y(188),-H);box((0,0,.73),(1.9,.62,.035),white,e,bev=.008)
for sx in (-.88,.88): box((sx,0,.36),(.06,.5,.72),white,e)
for sx,k in ((-.45,'web'),(.45,'code')): monitor(e,sx,.12,.75,k);box((sx,-.14,.758),(.4,.13,.015),black,e)
for py in (172,205): chair(X(411),Y(py),-H)
plant(218,135,1.15);plant(245,285,.9);plant(432,135,.85)
# ==================== PHÒNG UI/UX LAB ====================
wallseg((445,117),(445,252),2.5);glazing((445,252),(445,276),2.5);wallseg((626,117),(626,276),2.5)
glazing((448,277),(592,277),2.45,1.2,door=True);glazing((620,277),(626,277),2.45)
area(448,252,592,274,0,.008,glassf)
e=grp(X(532),Y(134));box((0,0,.73),(4.1,.62,.035),oak,e,bev=.008)
for sx in (-1.98,0,1.98): box((sx,0,.36),(.06,.52,.72),white,e)
for sx,k in ((-1.45,'ux'),(-.75,'code'),(.45,'web'),(1.15,'ux')): monitor(e,sx,.1,.75,k,0,.6);box((sx,-.15,.758),(.4,.13,.015),black,e)
for px in (488,517,549,579): chair(X(px),Y(160),0)
e=grp(X(456),Y(165),H);box((0,0,.73),(1.8,.55,.035),white,e);monitor(e,0,.08,.75,'data',0,.75);box((-.85,0,.36),(.06,.45,.72),white,e);box((.85,0,.36),(.06,.45,.72),white,e)
area(522,193,598,234,.72,.045,white,.02);[area(a,207,a+6,220,0,.72,steel) for a in (532,582)]
for px in (540,578): chair(X(px),Y(180),PI);chair(X(px),Y(249),0)
for px in (533,570): box(P(px,212,.776),(.34,.24,.012),steel);quad(P(px,215,.9),.34,.22,S['ux'])
panel(622,190,1.55,1.5,.9,'board',-H);panel(449,215,1.55,1.4,.85,'board',H)
plant(611,135,.95)
# ==================== PHÒNG AI & DATA ====================
glazing((630,277),(732,277),2.45,1.1);glazing((762,277),(803,277),2.45,door=True)
wallseg((804,117),(804,276),2.6);area(690,256,800,274,0,.008,glassf)
panel(722,122,1.55,2.3,1.15,'data');panel(775,122,1.55,.75,1.0,'board')
panel(799,190,1.6,1.7,1.0,'data',-H)
area(630,150,646,250,0,.8,oak,.02)
for py in (165,195,230): shrub(X(638),Y(py),.82,.2,22,.17)
e=grp(X(652),Y(150),.5);box((0,0,1.35),(.62,.04,.85),white,e);quad((0,-.022,1.35),.56,.78,S['board'],e)
for sx in (-.25,.25): rod((sx,0,0),(sx*.6,0,1.0),.018,steel,e)
rod((0,.4,0),(0,.02,1.1),.018,steel,e)
for px,rz,side in ((694,-H,-1),(721,H,1)):
    for py in (195,226):
        area(px-13,py-15,px+13,py+15,.72,.035,white,.008)
        e=grp(X(px),Y(py),rz);monitor(e,0,.2,.755,random.choice(['data','code']),0,.62);box((0,-.12,.763),(.4,.14,.015),black,e)
        chair(X(px+side*31),Y(py),rz)
area(705,180,710,242,.75,.34,felt)
for px,py in [(683,183),(731,183),(683,240),(731,240)]: rod(P(px,py,0),P(px,py,.72),.028,white)
planter(640,258,686,272,.5);plant(790,135,1.0)
# ==================== LEAD OFFICE ====================
area(808,120,996,124,0,2.85,marble);area(940,119,975,127,0,2.85,oak)
panel(886,126,1.6,1.9,1.05,'data');area(852,128,922,142,0,.5,walnut,.02)
glazing((806,271),(905,271),2.4,1.1);glazing((937,271),(958,271),2.4)
area(809,135,826,205,0,.78,walnut,.02)
for py in (150,175,192): cyl(P(817,py,.88),.05,.2,random.choice([potw,gold]))
area(905,178,934,243,.73,.06,walnut,.015);area(908,180,931,193,0,.72,walnut);area(908,228,931,241,0,.72,walnut)
area(911,196,927,226,.79,.006,black)
e=grp(X(912),Y(208),H);monitor(e,0,.03,.795,'web',0,.8);box((0,-.3,.8),(.42,.14,.014),black,e)
chair(X(953),Y(208),H,walnut if False else black)
for py in (193,228): chair(X(880),Y(py),-H)
rtable(X(857),Y(215),.3,.55,marble);armchair(X(842),Y(248),PI+.6)
plant(966,143,1.25);plant(818,255,.85)
# ==================== PHÒNG HỌP KÍNH CONG ====================
area(808,281,822,296,0,.78,walnut);area(810,282,852,300,0,.6,walnut,.02);panel(890,282,1.5,1.5,.85,'data')
wallseg((868,279),(952,279),2.2)
cur=[(806,300),(806,335),(808,362),(815,385),(830,402),(850,413),(872,419),(905,421),(945,418)]
for a,b in zip(cur,cur[1:]):
    if a==(872,419): continue
    glazing(a,b,2.35,2.0,g=glassf if a[1]>385 else glass)
area(852,322,902,397,.73,.05,walnut,.02);area(870,340,884,378,0,.73,black,.02)
for py in (338,360,382):
    chair(X(836),Y(py),-H);chair(X(918),Y(py),H)
    for px,rz in ((863,-H),(891,H)): box(P(px,py,.787),(.24,.32,.012),steel,rz=0)
plant(938,300,.95)
# ==================== BOOTH XANH ====================
def booth(px,py):
    e=grp(X(px),Y(py))
    for s in (-1,1):
        box((s*.72,0,.24),(.5,1.25,.42),oak,e,bev=.03);box((s*.68,0,.48),(.46,1.2,.14),teal,e,bev=.06,seg=3)
        box((s*.93,0,.86),(.13,1.25,.78),oak,e,bev=.02)
        for k in range(6): box((s*.85,-.5+k*.2,.84),(.11,.185,.62),teal,e,bev=.05,seg=3)
    box((0,0,.72),(.6,.9,.04),marble,e,bev=.02);rod((0,0,0),(0,0,.71),.045,steel,e);mug(.05,.15,.74,e)
booth(866,451);booth(848,497)
# ==================== LÕI THANG MÁY ====================
def cw(a,b,h=2.9): wallseg(a,b,h,corew,.16)
cw((446,327),(512,327));cw((512,338),(575,338));cw((575,327),(636,327));cw((446,327),(446,475));cw((636,327),(636,495));cw((446,475),(468,475));cw((497,493),(636,493));cw((508,327),(508,495));cw((575,327),(575,475))
cw((446,378),(508,378));cw((512,475),(575,475))
for a,b in ((381,429),):pass
area(450,330,505,374,0,.02,dark);area(578,330,633,470,0,.02,dark)
for py0 in (333,380,427):
    area(580,py0,630,py0+42,0,1.9,dark,.02);area(631,py0+6,639,py0+36,0,2.2,steel,.008);area(638,py0+21,640,py0+22,0,2.2,black)
    area(637,py0+2,640,py0+8,1.1,.2,warm)
for i in range(12): area(452,466-i*7,478,473-i*7,i*.14,.05,steel)
for i in range(8): area(480,385+i*7,505,392+i*7,1.6-i*.13,.05,steel)
area(478,382,480,470,0,2.0,frame)
area(470,490,496,496,0,2.3,oak);ball(P(491,499,1.1),.03,gold)
for py in (338,388,438): area(433,py,444,py+40,0,2.2,oak,.015);area(431,py+19,433,py+21,.9,.45,gold)
area(512,338,572,341,0,2.9,wall);panel(542,496,1.65,1.3,.75,'web')
# tường xanh mặt nam & đông nam lõi
def greenwall(px0,px1,py,n,z0=.25,z1=2.85):
    area(px0,py-1,px1,py+3,0,z1+.05,dark)
    for i in range(n):
        x=U(X(px0)+.08,X(px1)-.08);z=U(z0,z1)
        leaf((x,Y(py+4)-U(0,.12),z),U(.14,.3),U(-.35,.75),-H+U(-1.3,1.3),m=leafs[(int((x*1.7+z*2.3))+random.randint(0,1))%4])
    area(px0,py,px1,py+12,0,.2,walnut,.02);area(px0,py+10,px1,py+11,.2,.015,warm)
greenwall(499,520,495,300);greenwall(566,636,495,1100)
greenwall(520,566,495,260,.25,1.1);greenwall(520,566,495,180,2.2,2.85)
# ==================== CAFE HUB ====================
area(641,352,664,470,0,.86,oak,.02);area(640,350,666,472,.86,.05,marble,.01)
area(637,352,641,470,.9,1.75,walnut)
for z in (1.62,2.05):
    area(641,352,656,470,z,.035,oak);area(641,352,643,470,z-.02,.012,warm)
    for py in range(358,466,9):
        cyl(P(649,py,z+.035+.09),.045,U(.14,.24),random.choice([potw,walnut,gold,leafs[2],black]),seg=10)
for py in (372,404):
    area(645,py,662,py+20,.91,.34,steel,.04);area(647,py+3,664,py+17,1.0,.05,black);area(646,py+2,660,py+18,1.25,.08,black,.02)
    cyl(P(661,py+6,.96),.03,.07,potw)
area(645,438,662,458,.91,.015,black);rod(P(648,447,.91),P(648,447,1.18),.014,steel);rod(P(648,447,1.18),P(657,447,1.16),.014,steel)
area(641,326,666,350,0,2.0,steel,.03);area(665,330,667,346,.9,.7,black)
planter(642,478,664,492,.5)
area(699,351,736,462,0,.99,oak,.015)
for py in range(354,462,5): area(736,py,738,py+3,.08,.86,walnut,.004)
area(697,347,742,466,.99,.07,marble,.015);area(697,347,742,352,0,1.0,marble);area(697,461,742,466,0,1.0,marble)
area(706,385,720,405,1.06,.008,steel);rod(P(704,395,1.06),P(704,395,1.34),.016,steel);rod(P(704,395,1.34),P(713,395,1.32),.016,steel)
for py in (368,388,408,428,448):
    x,y=X(752),Y(py);cyl((x,y,.73),.19,.07,sofam);box((x+.17,y,.94),(.06,.36,.24),sofam,bev=.025,seg=3)
    for sx in (-.13,.13):
        for sy in (-.13,.13): rod((x+sx*1.3,y+sy*1.3,0),(x+sx,y+sy,.7),.018,walnut)
    cyl((x,y,.28),.17,.018,steel,seg=20)
for py in (375,420):
    rod(P(718,py,2.45),P(718,py,3.0),.006,black);cyl(P(718,py,2.38),.2,.16,gold,r2=.05,seg=28);ball(P(718,py,2.32),.07,warm)
rtable(X(806),Y(450),.45,.66,marble);mug(X(806),Y(450),.68)
armchair(X(786),Y(442),H+PI);armchair(X(828),Y(436),H-.5);armchair(X(806),Y(478),0)
plant(795,345,1.0);plant(790,495,.9)
planter(660,513,725,527,.5);planter(733,508,838,524,.55)
# ==================== DEMO LOUNGE ====================
area(668,545,874,682,.002,.018,rugm,.006)
def curve_wall(pts,h,m,t=.14):
    for a,b in zip(pts,pts[1:]): wallseg(a,b,h,m,t)
curve_wall([(692,524),(672,534),(657,550),(649,570),(646,595)],2.3,oak);wallseg((646,595),(646,668),2.3,oak,.16)
def curved_screen(px,py,z,rz,w,h,kind,bend=.22):
    e=grp(X(px),Y(py),rz,z);n=12;Rr=(w*w/4+bend*bend)/(2*bend);th=math.asin(w/2/Rr)
    for i in range(n):
        a=-th+2*th*(i+.5)/n;x=Rr*math.sin(a);y=-(Rr-Rr*math.cos(a));sw=2*Rr*math.sin(th/n)
        box((x,y+.025,0),(sw+.008,.035,h+.07),black,e,rz=-a,bev=0)
        def f(bm,i=i,sw=sw):
            uv=bm.loops.layers.uv.new('UVMap')
            fc=bm.faces.new([bm.verts.new((u*sw/2,0,v*h/2)) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]])
            for l,c in zip(fc.loops,[(i/n,0),((i+1)/n,0),((i+1)/n,1),(i/n,1)]): l[uv].uv=c
        put(mk(('cs',i,round(w,2),round(h,2),bend),f),S[kind],(x,y,0),e,-a)
curved_screen(655,628,1.5,H,2.1,1.05,'web');area(649,598,668,660,0,.45,walnut,.03);area(668,612,670,646,.47,.09,black)
# vách màn hình phía bắc
area(748,531,850,536,0,2.2,oak,.01);area(748,536,850,537,2.12,.04,warm)
curved_screen(799,541,1.35,0,2.5,1.15,'ux');area(758,538,842,556,.08,.42,walnut,.03)
for px in (778,800,822): area(px,555,px+1,556,.12,.34,black)
area(778,546,822,551,.5,.09,black,.02)
sofa(862,603,2.5,H);sofa(806,658,2.0,0)
armchair(X(729),Y(576),-H-.45);armchair(X(721),Y(618),-H);armchair(X(737),Y(656),-.6-H/2)
for px,py,r,h in [(800,596,.55,.36),(794,622,.38,.42),(720,597,.28,.5),(846,650,.24,.52)]:
    rtable(X(px),Y(py),r,h,marble if r>.3 else oak);shrub(X(px)+.1,Y(py),h+.06,.09,12,.11);cyl(P(px,py,h+.07),.05,.08,potw)
    box((X(px)-.18,Y(py)-.05,h+.035),(.26,.19,.025),random.choice([teal,walnut]),rz=U(-.4,.4))
plant(668,560,1.15);plant(661,674,1.0);plant(866,548,1.1);plant(636,655,1.05);plant(765,668,.8)
# ==================== ÁNH SÁNG, CAMERA ====================
w=bpy.data.worlds.new('WS_World');SC.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.74,.78,.83,1);bg.inputs[1].default_value=.62
def light(kind,p,e,color,rot=(0,0,0),size=1):
    l=bpy.data.lights.new('WS_L',kind);l.energy=e;l.color=color
    if kind=='AREA': l.size=size
    if kind=='SUN': l.angle=math.radians(4)
    o=bpy.data.objects.new('WS_L',l);col.objects.link(o);o.location=p;o.rotation_euler=rot
light('SUN',(0,0,20),2.6,(1,.94,.85),(math.radians(46),0,math.radians(-48)))
light('AREA',(8,-10,14),600,(.85,.9,1),(math.radians(40),math.radians(25),0),10)
for p in [(-7,0,4),(2,6,4),(7,6,4),(5,0,4),(5,-5,4)]: light('AREA',p,45,(1,.86,.68),size=2.5)
cd=bpy.data.cameras.new('WS_Cam');cd.lens=75;cam=bpy.data.objects.new('WS_Cam',cd);col.objects.link(cam);SC.camera=cam
tg=Vector((-.2,-.4,0));cam.location=tg+Vector((.60,-.60,.53)).normalized()*62;cam.rotation_euler=(tg-cam.location).to_track_quat('-Z','Y').to_euler()
# mặt nền studio (chỉ để render, không xuất web)
gm=bpy.data.meshes.new('ws_bg');bm=bmesh.new();bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=200);bm.to_mesh(gm);bm.free();gm.materials.append(None)
ground=put(gm,mat('backdrop',0xe4e8ed,.9),(0,0,-.57))
SC.render.engine='BLENDER_EEVEE';SC.render.resolution_x=1920;SC.render.resolution_y=1080
for k,v in [('taa_render_samples',64),('use_raytracing',True)]:
    if hasattr(SC.eevee,k): setattr(SC.eevee,k,v)
SC.view_settings.view_transform='AgX';SC.view_settings.look='AgX - Medium High Contrast';SC.view_settings.exposure=.15
out=os.path.join(WS,'blender','scripts','webstudio_claude')
SC.render.filepath=os.path.join(out,'preview.png')
print('BUILT objects',len(col.objects),flush=True)
bpy.ops.render.render(write_still=True,scene=SC.name)
print('RENDERED',flush=True)
bpy.ops.wm.save_mainfile()
print('SAVED',flush=True)
# ---------- xuất GLB cho web (dùng đúng exporter của dự án) ----------
spec=importlib.util.spec_from_file_location('ex',os.path.join(WS,'blender','scripts','ecosystem','06_export_all_cli.py'));ex=importlib.util.module_from_spec(spec);spec.loader.exec_module(ex)
ground.hide_render=True
ex.export_scene_fast('TT_WebStudio',os.path.join(WS,'public','models','web-studio.glb'),skip_big_water=True)
print('DONE',flush=True)
