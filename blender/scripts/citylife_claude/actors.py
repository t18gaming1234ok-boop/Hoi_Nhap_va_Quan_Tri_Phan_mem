import bpy,bmesh,math,os,glob,random
import numpy as np
from mathutils import Vector,Matrix
WS=r'd:\VAN_PHONG_AI_3D-STUDIO_GAME';PI=math.pi;H=PI/2
random.seed(5)
SC=bpy.data.scenes.new('CityActors');bpy.context.window_manager
def lin(c): return np.array([((c>>s)&255)/255 for s in (16,8,0)])**2.2
class M:
    """một mô hình = một mesh tô màu theo đỉnh; trục +X là phía trước, gốc ở mặt đất"""
    def __init__(s): s.v=[];s.f=[];s.c=[]
    def add(s,bm,col,mx):
        base=len(s.v);bm.verts.ensure_lookup_table();bm.verts.index_update()
        s.v+=[tuple(mx@v.co) for v in bm.verts]
        for f in bm.faces: s.f.append([base+v.index for v in f.verts]);s.c.append([col]*len(f.verts))
        bm.free()
    def box(s,p,d,col,bev=0.0,rot=(0,0,0),taper=1.0,shift=0.0,seg=2):
        bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=d,verts=bm.verts)
        for v in bm.verts:
            if v.co.z>0: v.co.x=v.co.x*taper+shift;v.co.y*=(1+taper)/2
        if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(bev,min(d)*.45),segments=seg,affect='EDGES',profile=.6)
        s.add(bm,lin(col),Matrix.LocRotScale(Vector(p),__import__('mathutils').Euler(rot),None))
    def cyl(s,p,r,h,col,seg=16,rot=(0,0,0),r2=None):
        bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h)
        s.add(bm,lin(col),Matrix.LocRotScale(Vector(p),__import__('mathutils').Euler(rot),None))
    def ball(s,p,r,col,sc=(1,1,1),sub=2):
        bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r)
        s.add(bm,lin(col),Matrix.LocRotScale(Vector(p),None,Vector(sc)))
    def rod(s,a_,b_,r,col,seg=8):
        a_=Vector(a_);b_=Vector(b_);d_=b_-a_;bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r,depth=d_.length)
        s.add(bm,lin(col),Matrix.LocRotScale((a_+b_)/2,d_.to_track_quat('Z','Y'),None))
    def make(s,name):
        me=bpy.data.meshes.new(name);me.from_pydata(s.v,[],s.f);me.update()
        ca=me.color_attributes.new('Col','FLOAT_COLOR','CORNER')
        flat=np.array([[*c,1] for fc in s.c for c in fc],np.float32).ravel();ca.data.foreach_set('color',flat);me.color_attributes.active_color=ca
        me.materials.append(MAT);o=bpy.data.objects.new(name,me);SC.collection.objects.link(o);return o
MAT=bpy.data.materials.new('actor_vc');MAT.use_nodes=True
nt=MAT.node_tree;at=nt.nodes.new('ShaderNodeVertexColor');at.layer_name='Col';bs=nt.nodes['Principled BSDF'];nt.links.new(at.outputs[0],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.45
TIRE,RIM,GLASS,CHROME,HEAD,TAIL,DARK=0x17181b,0xd8dde2,0x1d2f42,0xc6ccd2,0xfff3c4,0xd8231a,0x2b2e34
def wheel(m,x,y,r=.36,w=.26):
    m.cyl((x,y,r),r,w,TIRE,20,(H,0,0));m.cyl((x,y*1.0+(w*.52 if y>0 else -w*.52),r),r*.62,.02,RIM,16,(H,0,0));m.cyl((x,y+(w*.55 if y>0 else -w*.55),r),r*.2,.03,DARK,10,(H,0,0))
    for i in range(5):
        a_=i*2*PI/5;m.box((x+math.cos(a_)*r*.35,y+(w*.54 if y>0 else -w*.54),r+math.sin(a_)*r*.35),(r*.42,.012,.05),CHROME,rot=(0,-a_,0))
def car(kind,paint,roof=None,taxi=False):
    m=M();suv=kind=='suv';van=kind=='van';L=4.5 if not van else 4.8;W=1.9
    for sx in (-L*.31,L*.31):
        for sy in (-.86,.86): wheel(m,sx,sy,.39 if suv else .36)
    m.box((0,0,.62),(L,W,.52),paint,.2);m.box((0,0,.38),(L*.97,W*1.02,.2),DARK,.06)
    for sx in (-L*.31,L*.31):
        for sy in (-.97,.97): m.box((sx,sy,.72),(1.0,.07,.14),paint,.03)
    if van:
        m.box((-.35,0,1.35),(3.6,W*.96,1.0),paint,.28,taper=.94);m.box((-.3,0,1.46),(3.45,W*.99,.48),GLASS,.1);m.box((1.55,0,1.25),(.5,W*.9,.72),GLASS,.1,taper=.4,shift=-.2)
        for x in (-1.3,-.2,.9): m.box((x,0,1.46),(.09,W*1.0,.5),paint)
    else:
        h=.62 if suv else .52;cl=2.75 if suv else 2.35;off=-.4 if suv else -.25
        m.box((off,0,.88+h/2),(cl,W*.93,h),GLASS,.12,taper=.74 if not suv else .86,shift=-.08)
        m.box((off-.1,0,.9+h),(cl*(.66 if not suv else .82),W*.82,.1),roof or paint,.04)
        for sx,tl in ((off+cl*.34,-.55 if not suv else -.3),(off-.12,0),(off-cl*.37,.45 if not suv else .12)):
            for sy in (-W*.44,W*.44): m.box((sx,sy*.93,.88+h/2),(.09,.06,h),paint,rot=(0,tl,0))
    for sy in (-.62,.62):
        m.box((L/2-.01,sy,.72),(.06,.42,.15),HEAD,.02);m.box((-L/2+.01,sy,.74),(.06,.4,.14),TAIL,.02)
    m.box((L/2,0,.56),(.05,.8,.22),DARK,.02)
    for k in range(3): m.box((L/2+.02,0,.5+k*.07),(.02,.74,.018),CHROME)
    for sx in (L/2+.02,-L/2-.02): m.box((sx,0,.42),(.03,.5,.13),0xf4f4f0,.01)
    for sy in (-W/2-.09,W/2+.09): m.box((L*.17,sy,.98),(.16,.2,.11),paint,.04);m.box((L*.14,sy*1.0,.98),(.04,.17,.09),GLASS)
    for sx in (.25,-.75):
        for sy in (-W/2-.005,W/2+.005): m.box((sx,sy,.74),(.18,.02,.045),CHROME,.008)
    for sy in (-W/2-.004,W/2+.004): m.box((-.25,sy,.6),(.012,.012,.4),DARK)
    if suv:
        for sy in (-.62,.62): m.rod((-1.35,sy,1.68),(.55,sy,1.68),.03,DARK)
    if taxi:
        m.box((off,0,1.6),(.55,.3,.18),0xffd21e,.04);m.box((0,0,.7),(L*.9,W*1.012,.16),0x1f9d5b,.01)
    return m
def bus():
    m=M();L,W=9.2,2.5
    for sx in (-2.9,2.9):
        for sy in (-1.12,1.12): wheel(m,sx,sy,.5,.32)
    m.box((0,0,1.0),(L,W,1.05),0x1f9d5b,.22);m.box((0,0,2.05),(L*.99,W*.97,1.1),GLASS,.12);m.box((0,0,2.75),(L,W,.34),0xf4f4f0,.14)
    for i in range(8):
        x=-L/2+.25+i*(L-.5)/7
        for sy in (-W/2+.01,W/2-.01): m.box((x,sy,2.05),(.11,.05,1.12),0xf4f4f0)
    for sy in (-W/2-.005,W/2+.005):
        m.box((0,sy,1.32),(L*.96,.012,.14),0xf2b324)
    for x in (-1.6,2.0):
        m.box((x,W/2+.008,1.55),(.95,.012,1.95),DARK);m.box((x,W/2+.015,1.75),(.38,.012,1.35),GLASS);m.box((x+.46,W/2+.015,1.75),(.38,.012,1.35),GLASS)
    m.box((L/2-.05,0,2.65),(.1,1.7,.26),DARK);
    for k in range(9): m.box((L/2+.005,-.64+k*.16,2.65),(.01,.09,.1),0xffa41e)
    for sy in (-.9,.9): m.box((L/2,sy,.85),(.05,.4,.18),HEAD,.02);m.box((-L/2,sy,.9),(.05,.3,.3),TAIL,.02);m.box((L/2+.15,sy*1.5,2.1),(.1,.22,.34),DARK,.04);m.rod((L/2-.05,sy*1.3,2.4),(L/2+.15,sy*1.5,2.25),.025,DARK)
    m.box((-.8,0,3.05),(3.2,1.5,.26),0xd5dade,.08);m.box((2.4,0,3.0),(1.2,1.1,.16),0xd5dade,.05)
    return m
def scooter(m,paint):
    for x in (-.62,.66):
        m.cyl((x,0,.25),.25,.12,TIRE,20,(H,0,0));m.cyl((x,0,.25),.14,.135,CHROME,14,(H,0,0))
    m.box((-.03,0,.34),(.66,.34,.09),DARK,.03)
    m.box((-.46,0,.56),(.74,.36,.34),paint,.15);m.box((-.74,0,.72),(.3,.3,.16),paint,.07);m.box((-.4,0,.78),(.62,.28,.1),0x3a2a20,.045)
    m.box((.45,0,.62),(.13,.42,.66),paint,.06,rot=(0,-.2,0));m.box((.63,0,.46),(.34,.17,.13),paint,.06)
    m.rod((.52,0,.9),(.45,0,1.08),.035,CHROME);m.rod((.45,-.33,1.08),(.45,.33,1.08),.022,DARK)
    m.box((.5,0,1.05),(.15,.2,.15),paint,.06);m.ball((.58,0,1.05),.055,HEAD)
    for sy in (-.32,.32): m.rod((.45,sy*.8,1.08),(.4,sy,1.25),.012,CHROME);m.box((.4,sy,1.28),(.03,.11,.07),DARK,.02)
    m.box((-.9,0,.68),(.05,.16,.07),TAIL,.015);m.box((-.93,0,.52),(.02,.16,.12),0xf4f4f0)
def rider(m,shirt,helmet,pants=0x2c3550):
    skin=0xd9a47c
    for sy in (-.13,.13):
        m.rod((-.32,sy,.88),(.05,sy*1.2,.83),.085,pants);m.rod((.05,sy*1.2,.83),(.2,sy*1.2,.42),.065,pants);m.box((.25,sy*1.2,.4),(.22,.11,.08),DARK,.03)
        m.rod((-.18,sy*1.55,1.36),(.08,sy*2.1,1.18),.055,shirt);m.rod((.08,sy*2.1,1.18),(.43,sy*2.2,1.09),.042,skin);m.ball((.45,sy*2.2,1.09),.048,skin)
    m.box((-.27,0,1.14),(.27,.4,.58),shirt,.11,rot=(0,.2,0));m.cyl((-.21,0,1.48),.055,.1,skin,8)
    m.ball((-.19,0,1.62),.135,skin);m.ball((-.21,0,1.66),.168,helmet,(1.05,1,.85));m.box((-.07,0,1.63),(.08,.26,.07),GLASS,.02);m.box((-.34,0,1.57),(.08,.24,.06),helmet,.02)
    m.box((-.06,0,1.56),(.07,.22,.07),0xf1f1ee,.02)
def hull(m,L,W,h,col,keel):
    sec=[(-.5,.82,0),(-.3,1,0),(0,1.04,.02),(.28,.86,.08),(.45,.46,.18),(.58,.03,.3)]
    rings=[]
    for x,w,up in sec:
        rings.append([Vector((x*L,y*W/2,z*h)) for y,z in [(-w,1+up),(-w*.86,.25+up*.5),(0,-.25+up),(w*.86,.25+up*.5),(w,1+up)]])
    bm=bmesh.new();V=[[bm.verts.new(p) for p in r_] for r_ in rings]
    for a_,b_ in zip(V,V[1:]):
        for k in range(5): bm.faces.new((a_[k],b_[k],b_[(k+1)%5],a_[(k+1)%5]))
    bm.faces.new(V[0][::-1]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);m.add(bm,lin(col),Matrix.Translation((0,0,0)))
    for a_,b_ in zip(rings,rings[1:]):
        for k in (0,4): m.rod(a_[k]+Vector((0,0,.02)),b_[k]+Vector((0,0,.02)),.05,keel,6)
def rails(m,x0,x1,w,z):
    for sy in (-w,w):
        m.rod((x0,sy,z+.55),(x1,sy,z+.55),.022,CHROME,6)
        for i in range(7): x=x0+(x1-x0)*i/6;m.rod((x,sy,z),(x,sy,z+.55),.016,CHROME,6)
def yacht():
    m=M();hull(m,9.0,2.9,.95,0xf6f6f3,0x1f3d6b);m.box((-.2,0,.98),(7.6,2.5,.07),0xa87a4f)
    m.box((-.5,0,.55),(6.6,2.93,.16),0x1f3d6b,.05)
    m.box((-.7,0,1.45),(4.6,2.15,.85),0xf6f6f3,.32,taper=.86,shift=-.1);m.box((-.55,0,1.52),(4.4,2.18,.34),GLASS,.1,taper=.93)
    m.box((-1.2,0,2.12),(3.0,1.85,.55),0xf6f6f3,.22,taper=.82,shift=-.15);m.box((-1.05,0,2.18),(2.8,1.88,.24),GLASS,.07,taper=.92)
    m.box((-1.7,0,2.75),(1.7,1.6,.1),0xf6f6f3,.04)
    for sx in (-2.3,-1.2):
        for sy in (-.68,.68): m.rod((sx,sy,2.35),(sx,sy,2.72),.035,CHROME)
    m.rod((-2.0,0,2.8),(-2.35,0,3.6),.045,CHROME);m.ball((-2.35,0,3.62),.09,0xf6f6f3);m.cyl((-1.6,0,2.9),.26,.1,0xf6f6f3)
    rails(m,1.6,4.0,1.0,1.02);rails(m,-4.3,-3.0,1.15,1.0)
    m.box((-4.6,0,.45),(.55,2.2,.1),0xa87a4f,.03)
    for sy in (-.7,0,.7): m.box((2.6,sy,1.1),(.95,.5,.12),0xe8ddc8,.05)
    return m
def speedboat():
    m=M();hull(m,5.6,2.0,.6,0xc7362f,0xf6f6f3);m.box((-.2,0,.6),(4.4,1.7,.08),0xf6f6f3,.02)
    m.box((.7,0,.9),(.12,1.55,.55),GLASS,.04,rot=(0,-.55,0));m.box((-.2,0,.78),(.6,1.3,.25),0xf6f6f3,.08)
    for sy in (-.45,.45): m.box((-1.0,sy,.82),(.6,.6,.3),0xe8ddc8,.1);m.box((-1.3,sy,1.1),(.14,.6,.5),0xe8ddc8,.06)
    m.box((-2.95,0,.62),(.4,.7,.55),DARK,.1);rider(m,0x2463c4,0xf6f6f3) if False else None
    m.cyl((-.55,0,1.15),.11,.55,0x2463c4,10);m.ball((-.55,0,1.55),.14,0xd9a47c)
    return m
def taxi_boat():
    m=M();hull(m,8.0,2.8,.75,0x1f9d5b,0xf6f6f3);m.box((-.2,0,.78),(6.8,2.4,.08),0xa87a4f)
    for x in (-2.8,-1.2,.4,2.0):
        for sy in (-1.05,1.05): m.rod((x,sy,.82),(x,sy,2.15),.045,0xf6f6f3)
    m.box((-.4,0,2.22),(5.6,2.5,.16),0xf6f6f3,.07)
    for i in range(5): m.box((-2.7+i*1.15,0,2.34),(.95,2.0,.04),0x27384f,.01)
    for x in (-2.2,-.9,.4):
        for sy in (-.6,.6): m.box((x,sy,1.05),(.45,.8,.12),0xf2b324,.04);m.box((x-.22,sy,1.35),(.1,.8,.5),0xf2b324,.04)
    m.box((2.3,0,1.2),(.5,1.2,.75),0xf6f6f3,.12)
    return m
def sailboat():
    m=M();hull(m,6.8,2.2,.7,0xf6f6f3,0xc7362f);m.box((-.1,0,.72),(5.6,1.9,.07),0xa87a4f);m.box((-.6,0,1.0),(2.2,1.3,.5),0xf6f6f3,.2);m.box((-.6,0,1.05),(1.9,1.33,.16),GLASS,.05)
    m.rod((.5,0,.7),(.5,0,8.4),.075,CHROME);m.rod((.5,0,1.7),(-2.7,0,1.7),.05,CHROME)
    for pts in ([(.42,0,1.82),(-2.6,0,1.82),(.42,0,8.0)],[(.62,0,1.2),(3.5,0,1.0),(.56,0,7.2)]):
        for order in (pts,pts[::-1]):
            bm=bmesh.new();bm.faces.new([bm.verts.new(p) for p in order]);m.add(bm,lin(0xfbfaf4),Matrix())
    m.box((.3,0,8.45),(.45,.02,.24),0xda251d)
    return m
made=[]
for name,fn in [('sedan_white',lambda:car('sedan',0xf2f2ee)),('sedan_red',lambda:car('sedan',0xc22f28)),('sedan_blue',lambda:car('sedan',0x2b63c2)),
    ('suv_black',lambda:car('suv',0x22252b)),('suv_white',lambda:car('suv',0xeef0f2,0x22252b)),('van',lambda:car('van',0xd9dee3)),('taxi',lambda:car('sedan',0xf4f4f0,None,True)),('bus',bus),
    ('yacht',yacht),('speed',speedboat),('taxi_boat',taxi_boat),('sail',sailboat)]:
    made.append(fn().make(name))
for name,p,s,h in [('mint',0x7fd0b8,0xf0ede6,0x2463c4),('red',0xc7362f,0x2c3e66,0xf6f6f3),('navy',0x22396a,0xd9d2c0,0xf2b324),('white',0xf0eee8,0xc7362f,0x2b2e34)]:
    m=M();scooter(m,p);made.append(m.make('scoot_'+name))
    m=M();scooter(m,p);rider(m,s,h);made.append(m.make('moto_'+name))
# ---------- NHÂN VẬT POLY MOLLY: nướng tư thế thành mesh tô màu ----------
files=sorted(glob.glob(os.path.join(WS,'blender','assets','polymolly_raw','*.glb')))
bpy.context.window.scene=SC
def tex_colors(mat_):
    for n in mat_.node_tree.nodes:
        if n.type=='TEX_IMAGE' and n.image:
            w,h=n.image.size;a=np.empty(w*h*4,np.float32);n.image.pixels.foreach_get(a);return a.reshape(h,w,4)
    return None
for ci,f in enumerate(files[:7]):
    before=set(bpy.data.objects);acts_before=set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=f)
    new=[o for o in bpy.data.objects if o not in before];acts=[a_ for a_ in bpy.data.actions if a_ not in acts_before]
    arm=next(o for o in new if o.type=='ARMATURE');meshes=[o for o in new if o.type=='MESH' and any(md.type=='ARMATURE' for md in o.modifiers)]
    ad=arm.animation_data or arm.animation_data_create()
    for tr in ad.nla_tracks: tr.mute=True
    def use(nm):
        a_=next(x for x in acts if x.name.split('.')[0].lower()==nm or x.name.lower().startswith(nm+'_'))
        ad.action=a_
        if getattr(a_,'slots',None) and len(a_.slots): ad.action_slot=a_.slots[0]
        return a_.frame_range
    cache={}
    def bake(name,fr,seat=False):
        SC.frame_set(int(fr),subframe=fr-int(fr));dg=bpy.context.evaluated_depsgraph_get()
        V=[];F=[];C=[]
        for o in meshes:
            ev=o.evaluated_get(dg);me=ev.to_mesh();mx=ev.matrix_world;base=len(V)
            V+=[mx@v.co for v in me.vertices]
            uv=me.uv_layers.active.data if me.uv_layers.active else None
            mm=me.materials[0] if me.materials else None
            if mm and mm.name not in cache: cache[mm.name]=tex_colors(mm)
            tx=cache.get(mm.name) if mm else None
            for p in me.polygons:
                F.append([base+i for i in p.vertices]);cols=[]
                for li in p.loop_indices:
                    if tx is not None and uv is not None:
                        u,v=uv[li].uv;h_,w_=tx.shape[:2];c=tx[int((v%1)*(h_-1)),int((u%1)*(w_-1)),:3];cols.append(np.power(c,2.2))
                    else: cols.append(lin(0x9aa0a8))
                C.append(cols)
            ev.to_mesh_clear()
        arr=np.array([list(v) for v in V]);return arr,F,C
    # chiều cao & hướng nhìn lấy từ tư thế đứng
    rng_=use('idle');V0,F0,C0=bake('x',rng_[0]);zmin=V0[:,2].min();height=V0[:,2].max()-zmin;sc=1.72/height;cx=V0[:,0].mean();cy=V0[:,1].mean()
    rot=Matrix.Rotation(H,3,'Z')
    def emit(name,V,F,C,zoff):
        m=M();P=(V-np.array([cx,cy,zoff]))*sc;m.v=[tuple(rot@Vector(p)) for p in P];m.f=F;m.c=C;made.append(m.make(name))
    emit(f'p{ci}_idle',V0,F0,C0,zmin)
    r0,r1=use('walk')
    for k in range(12):
        V,F,C=bake('w',r0+(r1-r0)*k/12);emit(f'p{ci}_walk{k:02d}',V,F,C,zmin)
    s0,s1=use('sit');V,F,C=bake('s',(s0+s1)/2);emit(f'p{ci}_sit',V,F,C,zmin)
    bpy.data.batch_remove(new)
    print('CHAR',ci,os.path.basename(f),round(height,2),len(F0),flush=True)
bpy.context.window.scene=SC
bpy.ops.export_scene.gltf(filepath=os.path.join(WS,'public','models','city-actors.glb'),export_format='GLB',use_active_scene=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False,export_skins=False,
    export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,export_draco_color_quantization=10,export_draco_position_quantization=14)
print('ACTORS',len(made),flush=True)
