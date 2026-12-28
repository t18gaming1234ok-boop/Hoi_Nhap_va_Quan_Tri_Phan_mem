import bpy,bmesh,math,random,os,sys,time,importlib.util
import numpy as np
from mathutils import Vector,Matrix
WS=r'd:\VAN_PHONG_AI_3D-STUDIO_GAME';OUT=os.path.join(WS,'blender','scripts','citylife_claude')
random.seed(2026);U=random.uniform;R=random.random;PI=math.pi;H=PI/2;pick=random.choice
lib=open(os.path.join(WS,'blender','scripts','webstudio_claude','build_webstudio.py'),encoding='utf-8').read()
lib=lib[lib.index('# ---------- textures & materials'):lib.index('# ==================== VỎ TẦNG')].replace("'WS_'","'HT_'").replace("img(name+'_img',tex)","img('HT_'+name,tex)")
old=bpy.data.scenes.get('TT_Campus')
if old and not old.get('claude'): old.name='TT_Campus_AG'
elif old:
    bpy.data.batch_remove(list(old.collection.all_objects))
    for c in list(old.collection.children): bpy.data.collections.remove(c)
    bpy.data.scenes.remove(old)
SC=bpy.data.scenes.new('TT_Campus');SC['claude']=1;col=bpy.data.collections.new('HT_City');SC.collection.children.link(col)
exec(lib)
X=lambda v:v;Y=lambda v:v
for o in list(bpy.data.objects):
    if o.name.startswith('WEB_'): o.name='old_'+o.name
def b(x,y,z,w,dp,h,m,rz=0,p=None): return box((x,y,z),(w,dp,h),m,p,rz,0)
def bb(x,y,z,w,dp,h,m,rz=0,p=None,bv=.25): return box((x,y,z),(w,dp,h),m,p,rz,bv,1)
def dyn(name,loc=(0,0,0),rz=0,parent=None):
    e=bpy.data.objects.new(name,None);col.objects.link(e);e.location=loc;e.rotation_euler=(0,0,rz);e.parent=parent;e['web']=name;return e
def txt(s,p,size,m,rz=0,parent=None):
    c=bpy.data.curves.new('t','FONT');c.body=s;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=size*.04
    try: c.font=bpy.data.fonts.load(r'C:\Windows\Fonts\segoeuib.ttf',check_existing=True)
    except Exception: pass
    o=bpy.data.objects.new('t',c);col.objects.link(o)
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o)
    return put(me if me.materials else (me.materials.append(None) or me),m,p,parent,0,(H,0,rz))
def inpoly(x,y,P):
    c=False
    for (x1,y1),(x2,y2) in zip(P,P[1:]+P[:1]):
        if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: c=not c
    return c
def smooth(P,n=6):
    out=[];L=len(P)
    for i in range(L):
        p0,p1,p2,p3=[Vector(P[(i+k-1)%L]) for k in range(4)]
        for j in range(n):
            t=j/n;q=.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3);out.append((round(q.x,2),round(q.y,2)))
    return out
def catmull(P,t):
    n=len(P)-1;s=min(int(t*n),n-1);f=t*n-s
    p0,p1,p2,p3=[Vector(P[max(0,min(n,s+k-1))]) for k in range(4)]
    return .5*((2*p1)+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f**3)
def samples(P,step):
    pts=[catmull(P,i/600) for i in range(601)];out=[pts[0]];acc=0
    for a_,c in zip(pts,pts[1:]):
        acc+=(c-a_).length
        if acc>=step: out.append(c);acc=0
    out.append(pts[-1]);return out
# ---------- vật liệu ----------
sea=mat('sea_deep',0x1d7f93,.08);shallow=mat('sea_shallow',0x55c2bd,.12);lake=mat('lotus_water',0x3f7d6d,.06)
ground=mat('ground',0xbdb6a8,.9);pave=mat('pave',0xd8d2c5,.8);road=mat('asphalt',0x3c4046,.88);paint=mat('road_paint',0xf1efe8,.6);yellow=mat('yellow_paint',0xf2b324,.5)
sand=mat('sand',0xf0dcae,.95);grass=mat('grass',0x5f9a45,.95);grass2=mat('grass_dark',0x477d36,.95);stone=mat('stone',0xcfc9bc,.75);white=mat('white',0xf4f2ec,.45);concrete=mat('concrete',0xbab6ae,.8)
towerg=mat('towerglass',0x4a86a8,.05,.75);towerg2=mat('towerglass_dark',0x2b5878,.06,.75);lit=mat('window_lit',0xffd79a,.4,0,1,.9);winb=mat('window_blue',0x4d6f8c,.1,.6);wind=mat('window_dark',0x2c3a48,.15,.4)
glass=mat('glass_rail',0xcfeaf5,.03,0,.22);dglass=mat('glass_dome',0xbfe4f5,.04,.1,.38)
steel=mat('steel',0xd0d5da,.25,.9);dsteel=mat('steel_dark',0x5b626a,.35,.8);black=mat('black',0x17181b,.5,.2);red=mat('vermilion',0xc4291c,.45);flagm=None
tile=[mat('roof_tile%d'%i,c,.7) for i,c in enumerate([0xb4502f,0x9c4128,0xc46236])]
walls=[mat('hn_wall%d'%i,c,.8) for i,c in enumerate([0xe8b94a,0xf0cd6a,0xddA63c,0xf3e2b0,0xe9d3a1])]
shutter=mat('shutter_green',0x2e6b4f,.6);wood=mat('wood',0x7a4f30,.6);deck=mat('wood_deck',0xa87a4f,.65);thatch=mat('thatch',0xc9a25a,.95)
awn=[mat('awning%d'%i,c,.8) for i,c in enumerate([0x2f6f5a,0xb8462f,0x2f5d8a,0xd8c9a3])]
pblue=mat('plastic_blue',0x2463c4,.4);pred=mat('plastic_red',0xd4352b,.4);mint=mat('mint',0x8fd3bd,.35,.3);navy=mat('navy',0x223a66,.3,.4);metro=mat('metro_green',0x1f9d5b,.3,.3)
trunk=mat('trunk',0x6b4a32,.95);leafG=[mat('leaf_g%d'%i,c,.85) for i,c in enumerate([0x3f7d32,0x56953d,0x2f6b2c,0x6ea847])];leafR=[mat('leaf_red%d'%i,c,.8) for i,c in enumerate([0xd9401f,0xee6a22])];leafP=[mat('leaf_purple%d'%i,c,.8) for i,c in enumerate([0x9a5fc4,0xb884d8])];leafL=mat('leaf_lotus',0x3f8f4a,.6);pink=mat('lotus_pink',0xf08bb4,.6)
warm=mat('lamp_warm',0xffd591,.4,0,1,2.2);gold=mat('gold',0xd8b056,.25,1)
def flagtex():
    a=np.zeros((128,192,3));a[:]=rgb(0xda251d);yy,xx=np.mgrid[0:128,0:192]
    pts=[(96+(40 if i%2==0 else 15.3)*math.sin(i*PI/5),64+(40 if i%2==0 else 15.3)*math.cos(i*PI/5)) for i in range(10)]
    m=np.zeros(xx.shape,bool)
    for (x1,y1),(x2,y2) in zip(pts,pts[1:]+pts[:1]):
        cond=((y1>yy)!=(y2>yy))&(xx<(x2-x1)*(yy-y1)/(y2-y1+1e-9)+x1);m^=cond
    a[m]=rgb(0xffdf00);return a
flagm=mat('flag_vn',rough=.7,tex=flagtex(),scale=0)
def flag(x,y,z,w,p=None,wave=True,rz=0):
    n=6 if wave else 1;h=w*.66;key=('flag',round(w,2),n)
    def f(bm):
        uv=bm.loops.layers.uv.new('UVMap')
        V=[[bm.verts.new((w*i/n,math.sin(i*1.4)*w*.07*(i>0),-h*j)) for j in (1,0)] for i in range(n+1)]
        for i in range(n):
            fc=bm.faces.new((V[i][0],V[i+1][0],V[i+1][1],V[i][1]))
            for l,c in zip(fc.loops,[(i/n,0),((i+1)/n,0),((i+1)/n,1),(i/n,1)]): l[uv].uv=c
    return put(mk(key,f),flagm,(x,y,z),p,rz)
# ---------- cây ----------
def blobmesh(k):
    def f(bm):
        bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)
        r=random.Random(k)
        for v in bm.verts: v.co*=r.uniform(.72,1.25)
    return mk(('blob',k),f)
def tree(x,y,s=1,kind=None,z=0):
    kind=kind or ('g' if R()<.86 else pick('rp'))
    ms=leafG if kind=='g' else leafR if kind=='r' else leafP
    cyl((x,y,z+1.1*s),.18*s,2.2*s,trunk,r2=.11*s,seg=6)
    for i in range(7):
        a_=i*.9+R();r=(0 if i==0 else U(.5,1.1))*s;q=(3.0 if i==0 else U(2.3,3.1))*s
        put(blobmesh(i%4),pick(ms) if i%3 else ms[0],(x+math.cos(a_)*r,y+math.sin(a_)*r,z+q),None,U(0,6),sc=(U(.75,1.1)*s,)*2+(U(.55,.8)*s,))
    for i in range(14):
        a_=R()*6.28;r=U(.3,1.45)*s;put(blobmesh(i%4),pick(ms),(x+math.cos(a_)*r,y+math.sin(a_)*r,z+U(2.1,3.7)*s),None,U(0,6),sc=(U(.22,.38)*s,)*3)
def palmfr(bm):
    prev=None
    for i in range(9):
        t=i/8;xx=t*2.6;zz=.9*math.sin(t*2.4)-.8*t*t;w=.42*math.sin(PI*min(.96,t+.07))*(1 if i%2 else .5)
        row=[bm.verts.new((xx,-w,zz-.1*w)),bm.verts.new((xx,0,zz)),bm.verts.new((xx,w,zz-.1*w))]
        if prev:
            for k in (0,1): bm.faces.new((prev[k],row[k],row[k+1],prev[k+1]))
        prev=row
def palm(x,y,h=6,z=0):
    for i in range(5): cyl((x+.04*i*i,y,z+h*(i+.5)/5),.24-.02*i,h/5+.05,trunk,r2=.22-.02*i,seg=7)
    for i in range(9): put(mk('palmfr',palmfr),leafG[i%4],(x+.64,y,z+h),None,rot=(U(-.2,.2),U(-.3,.2),i*.7+U(-.2,.2)))
def person(x,y,z=0,m=None,p=None):
    cyl((x,y,z+.45),.13,.9,dsteel,p,seg=6);cyl((x,y,z+1.2),.21,.66,m or pick([pred,pblue,white,mint,black,yellow]),p,r2=.16,seg=7);ball((x,y,z+1.7),.17,walls[4],p)
def scooter(x,y,rz,m=None):
    e=grp(x,y,rz);m=m or pick([mint,navy,white,pred])
    for sx in (-.6,.6): cyl((sx,0,.27),.27,.14,black,e,seg=12,rot=(H,0,0))
    b(.05,0,.42,.9,.34,.22,m,0,e);bb(-.35,0,.7,.62,.34,.34,m,0,e,.1);b(-.3,0,.92,.6,.28,.1,black,0,e)
    b(.55,0,.75,.16,.38,.75,m,0,e);b(.58,0,1.18,.1,.62,.08,black,0,e)
def car(x,y,rz,m=None,p=None,bus=False):
    e=p or grp(x,y,rz)
    L=9 if bus else 4.3;m=m or pick([white,black,pred,pblue,steel,navy])
    for sx in (-L*.32,L*.32):
        for sy in (-1,1): cyl((sx,sy*(1.0 if not bus else 1.15),.4),.4,.28,black,e,seg=12,rot=(H,0,0))
    if bus: bb(0,0,1.75,L,2.5,2.3,metro,0,e,.35);b(0,0,2.15,L*.96,2.54,.9,wind,0,e);b(0,0,2.95,L*.8,2.0,.2,white,0,e)
    else:
        bb(0,0,.7,L,1.95,.65,m,0,e,.28);bb(-.25,0,1.2,L*.55,1.8,.55,wind,0,e,.22);bb(-.3,0,1.52,L*.42,1.7,.14,m,0,e,.07)
        for sy in (-.65,.65): b(L/2,sy,.75,.06,.36,.16,warm,0,e);b(-L/2,sy,.75,.06,.36,.14,pred,0,e)
def lamppost(x,y,flags=True):
    cyl((x,y,2.6),.1,5.2,shutter,seg=8);cyl((x,y,.3),.22,.6,shutter,seg=8);cyl((x,y,5.45),.3,.5,warm,r2=.2,seg=8);cyl((x,y,5.8),.34,.2,shutter,r2=.05,seg=8)
    if flags:
        for s in (-1,1):
            rod((x,y,4.2),(x+s*.9,y,4.9),.035,shutter);flag(x+(0 if s>0 else -1.1),y,4.85,1.1,None,False)
def flagpole(x,y,h=12,w=3.2,z=0):
    cyl((x,y,z+h/2),.12,h,steel,r2=.07,seg=8);ball((x,y,z+h+.15),.2,gold);flag(x+.08,y,z+h-.1,w)
def stool(x,y,m,z=0):
    b(x,y,z+.44,.36,.36,.08,m)
    for sx in (-.14,.14):
        for sy in (-.14,.14): rod((x+sx*1.3,y+sy*1.3,z),(x+sx,y+sy,z+.42),.035,m)
def trada(x,y,umb=True):
    b(x,y,.7,.95,.7,.08,pblue)
    for sx in (-.36,.36):
        for sy in (-.25,.25): rod((x+sx,y+sy,0),(x+sx,y+sy,.68),.04,pblue)
    for i in range(3): cyl((x+U(-.3,.3),y+U(-.2,.2),.84),.06,.18,glass,seg=6)
    cyl((x+.2,y,.92),.11,.34,yellow,seg=8)
    for dx,dy in [(-.95,0),(.95,0),(0,-.85),(0,.85),(-.8,.75)]:
        m=pick([pblue,pred]);stool(x+dx,y+dy,m)
        if R()<.6: person(x+dx,y+dy,-.3)
    if umb: cyl((x+.55,y+.55,1.5),.05,3,steel,seg=6);cyl((x+.55,y+.55,2.9),2.0,.55,walls[4],r2=.08,seg=10)
def cart(x,y):
    bb(x,y,.75,2.2,1.0,.9,steel,bv=.08);b(x,y,1.75,2.1,.9,1.0,glass);b(x,y,2.45,2.4,1.15,.45,white);txt('BÁNH MÌ · PHỞ',(x,y-.6,2.45),.3,pred)
    for sx in (-1.0,1.0):
        cyl((x+sx*.8,y,.3),.3,.14,black,seg=10,rot=(H,0,0))
        for sy in (-.4,.4): b(x+sx,y+sy,1.75,.07,.07,1.1,steel)
    for i in range(12): b(x-.8+i*.14,y+U(-.25,.25),1.38,.1,.4,.1,pick([thatch,grass,pred]))
    person(x+.4,y+.85)

# ---- ghi đè: tên duy nhất (nhanh), gom nhóm, chuyển mô hình người/xe/thuyền sang thư viện riêng ----
_N=[0];CUR=[None];PROPS=[];ROADS=[]
def put(me,m,p=(0,0,0),parent=None,rz=0,rot=None,sc=(1,1,1)):
    _N[0]+=1;o=bpy.data.objects.new('c%d'%_N[0],me);col.objects.link(o);o.location=p;o.rotation_euler=rot or (0,0,rz);o.scale=sc;o.parent=parent
    o.material_slots[0].link='OBJECT';o.material_slots[0].material=m
    if CUR[0]: o['g']=CUR[0]
    return o
def grouped(fn):
    def w(*a,**k):
        prev=CUR[0]
        if prev is None: _N[0]+=1;CUR[0]='g%d'%_N[0]
        try: return fn(*a,**k)
        finally: CUR[0]=prev
    return w
def prop(model,x,y,z,rz): PROPS.append({'m':model,'x':round(x,2),'y':round(y,2),'z':round(z,2),'r':round(rz,3),'g':CUR[0]})
def person(x,y,z=0,m=None,p=None):
    if p is None: prop('p%d_idle'%random.randrange(7),x,y,max(0,z)+.1,U(0,6.28))
def sitter(x,y,rz): prop('p%d_sit'%random.randrange(7),x,y,.02,rz)
def scooter(x,y,rz,m=None): prop('scoot_'+pick(['mint','red','navy','white']),x,y,.1,rz)
def car(x,y,rz,m=None,p=None,bus=False):
    if p is None: prop(pick(['sedan_white','sedan_red','sedan_blue','suv_black','suv_white','van']),x,y,.08,rz)
tree=grouped(tree);palm=grouped(palm);lamppost=grouped(lamppost);flagpole=grouped(flagpole);cart=grouped(cart)
def trada(x,y,umb=True):
    b(x,y,.7,.95,.7,.08,pblue)
    for sx in (-.36,.36):
        for sy in (-.25,.25): rod((x+sx,y+sy,0),(x+sx,y+sy,.68),.04,pblue)
    for i in range(3): cyl((x+U(-.3,.3),y+U(-.2,.2),.84),.06,.18,glass,seg=6)
    cyl((x+.2,y,.92),.11,.34,yellow,seg=8)
    for dx,dy in [(-.95,0),(.95,0),(0,-.85),(0,.85),(-.8,.75)]:
        stool(x+dx,y+dy,pick([pblue,pred]))
        if R()<.6: sitter(x+dx,y+dy,math.atan2(-dy,-dx))
    if umb: cyl((x+.55,y+.55,1.5),.05,3,steel,seg=6);cyl((x+.55,y+.55,2.9),2.0,.55,walls[4],r2=.08,seg=10)
trada=grouped(trada)
