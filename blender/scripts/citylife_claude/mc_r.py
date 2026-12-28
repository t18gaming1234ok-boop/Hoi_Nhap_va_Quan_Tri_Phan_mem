
# ================= ÁNH SÁNG, RENDER, XUẤT =================
w=bpy.data.worlds.new('HT_World');SC.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.62,.71,.84,1);bg.inputs[1].default_value=.65
su=bpy.data.lights.new('HT_Sun','SUN');su.energy=3.4;su.color=(1,.82,.58);su.angle=math.radians(2)
so=bpy.data.objects.new('HT_Sun',su);col.objects.link(so);so.rotation_euler=(math.radians(55),0,math.radians(68))
cd=bpy.data.cameras.new('HT_Cam');cd.lens=62;cd.clip_end=3000;cam=bpy.data.objects.new('HT_Cam',cd);col.objects.link(cam);SC.camera=cam
tg=Vector((4,24,0));cam.location=tg+Vector((-.24,-.74,.63)).normalized()*430;cam.rotation_euler=(tg-cam.location).to_track_quat('-Z','Y').to_euler()
SC.render.engine='BLENDER_EEVEE';SC.render.resolution_x=1920;SC.render.resolution_y=1080
for k,v in [('taa_render_samples',48),('use_raytracing',False),('shadow_ray_count',2)]:
    if hasattr(SC.eevee,k): setattr(SC.eevee,k,v)
SC.view_settings.view_transform='AgX';SC.view_settings.look='AgX - Medium High Contrast';SC.view_settings.exposure=.12
SC.render.filepath=os.path.join(OUT,'preview.png');print('BUILT',len(col.objects),flush=True)
bpy.ops.render.render(write_still=True,scene=SC.name);print('RENDERED',flush=True)
bpy.ops.wm.save_mainfile();print('SAVED',flush=True)
# xuất: tĩnh gộp theo vật liệu, phần chuyển động giữ tên WEB_*
spec=importlib.util.spec_from_file_location('hx',os.path.join(WS,'blender','scripts','hanoi_city','export_hanoi_city_glb.py'));hx=importlib.util.module_from_spec(spec);spec.loader.exec_module(hx)
SC.view_layers[0].update()
groups={};static=[]
for o in col.objects:
    if o.type!='MESH': continue
    p=o.parent
    while p is not None and not p.get('web'): p=p.parent
    m=o.material_slots[0].material;key=(m.name,o.data.name)
    groups.setdefault(p.name if p else None,[]).append((o,m,p))
ex_sc=bpy.data.scenes.new('HT_Export');ec=bpy.data.collections.new('HT_Export_col');ex_sc.collection.children.link(ec)
mcache={}
def with_mat(me,m):
    k=(me.name,m.name)
    if k not in mcache:
        c=me.copy();c.materials.clear();c.materials.append(m);mcache[k]=c
    return mcache[k]
def merge(items,prefix,parent):
    hx.merge_items_by_mat(items,prefix,ec,parent_ob=parent)
webs=[o for o in col.objects if o.get('web')]
made={}
def depth(o): return 0 if o.parent is None else 1+depth(o.parent)
for o in sorted(webs,key=depth):
    name=o['web'];src_m=o.matrix_world.copy();par=o.parent
    e=bpy.data.objects.new('tmp',None);ec.objects.link(e)
    if par is not None: e.parent=made[par.name];e.matrix_parent_inverse.identity()
    e.matrix_basis=(par.matrix_world.inverted()@src_m) if par else src_m
    made[o.name]=e;e['final']=name
for root,items in groups.items():
    if root is None: merge([(with_mat(o.data,m),o.matrix_world.copy()) for o,m,p in items],'CITY',None)
    else:
        inv=bpy.data.objects[root].matrix_world.inverted()
        merge([(with_mat(o.data,m),inv@o.matrix_world) for o,m,p in items],'dyn_'+root,made[root])
for o in webs: o.name='src_'+o['web']
for e in made.values(): e.name=e['final']
bpy.context.window.scene=ex_sc
print('MERGED',len(ec.objects),flush=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(WS,'public','models','campus.glb'),export_format='GLB',use_active_scene=True,use_selection=False,export_apply=False,export_yup=True,export_cameras=False,export_lights=False,export_animations=False,export_extras=False,
    export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,export_draco_position_quantization=15)
print('ALLDONE',sorted(e.name for e in made.values())[:4],len(made),flush=True)
