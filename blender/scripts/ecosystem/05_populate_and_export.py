"""05_populate_and_export.py — Populate TT_Campus + 5 interiors via Linked Instances, audit 3 renders & export 6 Draco GLBs."""
import os
import json
import math
import bpy
import bmesh
from mathutils import Vector


def _ensure_col(scene, name):
    col = None
    for c in scene.collection.children:
        if c.name == name:
            col = c
            break
    if col is None:
        col = bpy.data.collections.new(name)
        scene.collection.children.link(col)
    else:
        for o in list(col.objects):
            bpy.data.objects.remove(o, do_unlink=True)
    return col


def _inst(parent_col, name, lib_col_name, loc, rot_z=0.0, scale=(1.0, 1.0, 1.0)):
    src = bpy.data.collections.get(lib_col_name)
    if src is None:
        raise RuntimeError(f"Missing eco collection: {lib_col_name}")
    ob = bpy.data.objects.new(name, None)
    ob.instance_type = 'COLLECTION'
    ob.instance_collection = src
    ob.location = loc
    ob.rotation_euler = (0.0, 0.0, rot_z)
    ob.scale = scale
    parent_col.objects.link(ob)
    return ob


def populate_all_scenes():
    win = bpy.context.window_manager.windows[0]

    # ------------------------------------------------------------------
    # 1. TT_Campus — Marina Fleet, Gatehouse, 6 Ground Vehicles, NPCs & Wildlife
    # ------------------------------------------------------------------
    sc = bpy.data.scenes["TT_Campus"]
    win.scene = sc
    bpy.context.view_layer.update()

    # Hide old crude white placeholder yachts (tt.38958..38978) in marina water
    for o in sc.objects:
        if o.type == 'MESH' and o.name in (
            'tt.38958', 'tt.38959', 'tt.38960', 'tt.38961', 'tt.38962', 'tt.38963',
            'tt.38964', 'tt.38965', 'tt.38966', 'tt.38967', 'tt.38968', 'tt.38969',
            'tt.38970', 'tt.38971', 'tt.38972', 'tt.38973', 'tt.38974', 'tt.38975',
            'tt.38976', 'tt.38977', 'tt.38978', 'tt.38979', 'tt.38980', 'tt.38981',
        ):
            o.hide_viewport = True
            o.hide_render = True

    c_veh = _ensure_col(sc, "07_Vehicles_Marine")
    c_npc = _ensure_col(sc, "06_Characters_NPC")
    c_ani = _ensure_col(sc, "08_Animals")

    WATER_Z = -2.30
    ROAD_Z = 0.06
    DECK_Z = 0.00

    # Upgraded Teak Marina Piers
    for idx, px in enumerate((-26.0, -9.0, 8.0, 22.0)):
        _inst(c_veh, f"PierPro_{idx}", "Marina_Pier_Pro", (px, -25.2, -1.35), rot_z=0.0)

    # All 6 Marine Vessels moored cleanly in open water seaward of teak finger piers (Z = -2.30)
    _inst(c_veh, "Mar_01_Superyacht", "01_CEO_Superyacht", (-17.5, -30.2, WATER_Z), rot_z=0.0)
    _inst(c_veh, "Mar_02_SportCruiser", "02_VIP_Sport_Cruiser", (-0.5, -29.2, WATER_Z), rot_z=0.04)
    _inst(c_veh, "Mar_03_WaterTaxi", "03_Electric_Water_Taxi", (14.8, -29.2, WATER_Z), rot_z=-0.04)
    _inst(c_veh, "Mar_04_Tender", "04_Luxury_Tender_Boat", (27.4, -27.8, WATER_Z), rot_z=0.08)
    _inst(c_veh, "Mar_05_Patrol", "05_Marina_Patrol_Boat", (-31.6, -28.0, WATER_Z), rot_z=-0.10)
    _inst(c_veh, "Mar_06_JetSki", "06_JetSki_And_Buoy", (4.8, -32.2, WATER_Z), rot_z=0.22)

    # Upgraded Security Gatehouse placed cleanly at East Staff/Service Entrance (zero overlap with Main Gatehouse!)
    _inst(c_veh, "Gate_SecurityPro", "Gatehouse_Security_Pro", (28.2, -13.6, DECK_Z), rot_z=0.0)

    # All 6 Ground Vehicles along Campus Road (Y = -8.2 / -10.8) & clean plaza apron
    _inst(c_veh, "Veh_01_CEOSedan", "01_CEO_Luxury_Sedan", (-18.5, -8.3, ROAD_Z), rot_z=0.0)
    _inst(c_veh, "Veh_02_VIPSUV", "02_VIP_Executive_SUV", (-11.2, -10.9, ROAD_Z), rot_z=math.pi)
    _inst(c_veh, "Veh_03_SecCart", "03_Security_Patrol_Cart", (-7.4, -15.6, DECK_Z), rot_z=0.28)
    _inst(c_veh, "Veh_04_Ambulance", "04_Campus_Ambulance", (10.5, -8.1, ROAD_Z), rot_z=0.0)
    _inst(c_veh, "Veh_05_StaffEV", "05_Staff_EV_Compact", (21.5, -10.9, ROAD_Z), rot_z=math.pi)
    _inst(c_veh, "Veh_06_ShuttleEV", "06_Campus_Shuttle_EV", (1.2, -8.2, ROAD_Z), rot_z=0.0)

    # Campus NPCs & Staff
    _inst(c_npc, "Camp_Sec1", "02_SECURITY_OFFICER", (-0.6, -15.9, DECK_Z), rot_z=0.1)
    _inst(c_npc, "Camp_VIPM", "05_VIP_CLIENT_M", (-15.0, -15.8, DECK_Z), rot_z=0.5)
    _inst(c_npc, "Camp_VIPF", "06_VIP_CLIENT_F", (-13.8, -15.6, DECK_Z), rot_z=-0.4)
    _inst(c_npc, "Camp_Doc", "03_MEDICAL_DOCTOR", (10.2, -13.8, DECK_Z), rot_z=-0.2)
    _inst(c_npc, "Camp_Vis1", "08_CAMPUS_VISITOR", (16.5, -17.5, DECK_Z), rot_z=0.8)
    _inst(c_npc, "Camp_Vis2", "08_CAMPUS_VISITOR", (4.5, -19.2, DECK_Z), rot_z=-0.3)

    # Wildlife (Dogs, Seagulls, Pigeons, Parrot, Koi)
    _inst(c_ani, "Ani_Golden", "02_Golden_Retriever", (-8.5, -17.6, DECK_Z), rot_z=0.6)
    _inst(c_ani, "Ani_Shiba", "04_Shiba_Inu", (17.5, -18.0, DECK_Z), rot_z=-0.8)
    _inst(c_ani, "Ani_Pigeon1", "08_Plaza_Pigeon", (1.8, -18.6, DECK_Z), rot_z=0.4)
    _inst(c_ani, "Ani_Pigeon2", "08_Plaza_Pigeon", (2.6, -18.9, DECK_Z), rot_z=-1.1)
    _inst(c_ani, "Ani_Parrot", "09_Garden_Parrot", (-22.5, -16.5, DECK_Z), rot_z=0.4)
    _inst(c_ani, "Ani_Koi", "07_Koi_Fish_Set", (2.0, -2.5, 0.08), rot_z=0.2)
    for idx, (gx, gy, gz, rz) in enumerate([
        (-16.0, -28.0, 5.2, 0.5), (4.0, -29.5, 6.8, -0.4), (20.0, -26.5, 5.9, 1.1)
    ]):
        _inst(c_ani, f"Ani_GullFly_{idx}", "05_Seagull_Flying", (gx, gy, gz), rot_z=rz)
    _inst(c_ani, "Ani_GullIdle1", "06_Seagull_Idle", (-9.0, -29.1, -1.10), rot_z=0.4)
    _inst(c_ani, "Ani_GullIdle2", "06_Seagull_Idle", (22.0, -29.1, -1.10), rot_z=-0.6)

    # ------------------------------------------------------------------
    # 2. TT_WebStudio — Web Staff, Barista, Corgi & British Shorthair
    # ------------------------------------------------------------------
    ws = bpy.data.scenes["TT_WebStudio"]
    win.scene = ws
    bpy.context.view_layer.update()
    ws_npc = _ensure_col(ws, "06_Characters_NPC")
    ws_ani = _ensure_col(ws, "08_Animals")
    _inst(ws_npc, "WS_UIUX", "06_UIUX_Designer", (-0.6, 5.0, 0.0), rot_z=0.3)
    _inst(ws_npc, "WS_FE", "07_Web_Frontend", (-2.75, -0.35, 0.0), rot_z=-0.45)
    _inst(ws_npc, "WS_DevOps", "08_DevOps_Security", (4.6, 5.1, 0.0), rot_z=0.2)
    _inst(ws_npc, "WS_BA", "05_Product_BA", (8.8, 6.2, 0.0), rot_z=-0.8)
    _inst(ws_npc, "WS_Barista", "07_CAFE_BARISTA", (3.55, 0.9, 0.0), rot_z=math.pi * 0.5)
    _inst(ws_ani, "WS_Corgi", "01_Office_Corgi", (0.8, -5.2, 0.0), rot_z=0.6)
    _inst(ws_ani, "WS_Cat", "03_British_Shorthair", (6.2, -1.8, 0.0), rot_z=-0.5)

    # ------------------------------------------------------------------
    # 3. TT_GameDesign — Game Studio Staff & Office Corgi
    # ------------------------------------------------------------------
    gd = bpy.data.scenes["TT_GameDesign"]
    win.scene = gd
    bpy.context.view_layer.update()
    gd_npc = _ensure_col(gd, "06_Characters_NPC")
    gd_ani = _ensure_col(gd, "08_Animals")
    _inst(gd_npc, "GD_Dir", "01_Game_Director", (-6.2, 2.2, 0.0), rot_z=-0.5)
    _inst(gd_npc, "GD_Art", "02_3D_Artist", (-2.1, -1.8, 0.0), rot_z=0.9)
    _inst(gd_npc, "GD_Eng", "03_Game_Engineer", (2.4, 0.6, 0.0), rot_z=-1.4)
    _inst(gd_npc, "GD_Aud", "04_Audio_Designer", (6.0, 2.8, 0.0), rot_z=-0.6)
    _inst(gd_ani, "GD_Corgi", "01_Office_Corgi", (1.2, -3.4, 0.0), rot_z=0.3)

    # ------------------------------------------------------------------
    # 4. TT_Medical — Doctors, Nurses & Visitor
    # ------------------------------------------------------------------
    md = bpy.data.scenes["TT_Medical"]
    win.scene = md
    bpy.context.view_layer.update()
    md_npc = _ensure_col(md, "06_Characters_NPC")
    _inst(md_npc, "Med_Doc1", "03_MEDICAL_DOCTOR", (-4.2, 1.4, 0.0), rot_z=0.3)
    _inst(md_npc, "Med_Doc2", "03_MEDICAL_DOCTOR", (4.5, -1.2, 0.0), rot_z=-0.9)
    _inst(md_npc, "Med_Nur1", "04_MEDICAL_NURSE", (0.2, 3.2, 0.0), rot_z=0.0)
    _inst(md_npc, "Med_Nur2", "04_MEDICAL_NURSE", (-1.8, -2.5, 0.0), rot_z=0.8)
    _inst(md_npc, "Med_Vis", "08_CAMPUS_VISITOR", (1.6, 0.6, 0.0), rot_z=-0.4)

    # ------------------------------------------------------------------
    # 5. TT_Recreation — Barista, Staff, Visitor & Pets
    # ------------------------------------------------------------------
    rc = bpy.data.scenes["TT_Recreation"]
    win.scene = rc
    bpy.context.view_layer.update()
    rc_npc = _ensure_col(rc, "06_Characters_NPC")
    rc_ani = _ensure_col(rc, "08_Animals")
    _inst(rc_npc, "Rec_Bar", "07_CAFE_BARISTA", (6.2, 2.2, 0.0), rot_z=-0.8)
    _inst(rc_npc, "Rec_Art", "02_3D_Artist", (-3.5, -1.5, 0.0), rot_z=0.5)
    _inst(rc_npc, "Rec_FE", "07_Web_Frontend", (-1.8, -2.2, 0.0), rot_z=-0.6)
    _inst(rc_npc, "Rec_Vis", "08_CAMPUS_VISITOR", (2.4, -3.5, 0.0), rot_z=0.4)
    _inst(rc_ani, "Rec_Corgi", "01_Office_Corgi", (0.4, -2.8, 0.0), rot_z=0.7)
    _inst(rc_ani, "Rec_Cat", "03_British_Shorthair", (5.0, -2.2, 0.0), rot_z=-0.3)
    _inst(rc_ani, "Rec_Parrot", "09_Garden_Parrot", (-7.4, -4.8, 0.0), rot_z=0.5)

    # ------------------------------------------------------------------
    # 6. TT_Lobby — Receptionist, Security, Barista & VIP Clients
    # ------------------------------------------------------------------
    lb = bpy.data.scenes["TT_Lobby"]
    win.scene = lb
    bpy.context.view_layer.update()
    lb_npc = _ensure_col(lb, "06_Characters_NPC")
    _inst(lb_npc, "Lob_Rec", "01_RECEPTIONIST", (0.0, 2.9, 0.0), rot_z=0.0)
    _inst(lb_npc, "Lob_Sec", "02_SECURITY_OFFICER", (-4.8, -2.5, 0.0), rot_z=0.3)
    _inst(lb_npc, "Lob_Bar", "07_CAFE_BARISTA", (9.2, 0.2, 0.0), rot_z=-1.2)
    _inst(lb_npc, "Lob_VIPM", "05_VIP_CLIENT_M", (-1.8, -1.2, 0.0), rot_z=0.6)
    _inst(lb_npc, "Lob_VIPF", "06_VIP_CLIENT_F", (-0.8, -1.4, 0.0), rot_z=0.4)


def export_scene_glb(scene_name: str, out_glb: str, skip_big_water: bool = True):
    win = bpy.context.window_manager.windows[0]
    src_sc = bpy.data.scenes[scene_name]
    win.scene = src_sc
    bpy.context.view_layer.update()

    # Keep all library collections hidden from depsgraph export
    lib_names = set()
    for lname in ("_Asset_Library", "_Eco_Characters", "_Eco_Animals", "_Eco_Vehicles"):
        lc = bpy.data.collections.get(lname)
        if lc:
            lc.hide_viewport = True
            lc.hide_render = True
            for o in lc.all_objects:
                lib_names.add(o.name)
    label_col_names = {c.name for c in src_sc.collection.children if "Label" in c.name}
    label_obj_names = set()
    for cn in label_col_names:
        for o in bpy.data.collections[cn].all_objects:
            label_obj_names.add(o.name)
    bpy.context.view_layer.update()

    depsgraph = bpy.context.evaluated_depsgraph_get()
    groups = {}
    font_cache = {}
    seen = 0
    for inst in depsgraph.object_instances:
        ob = inst.object
        if ob.type not in ('MESH', 'FONT'):
            continue
        if ob.name == 'Cube' or ob.name.startswith('Cube.'):
            continue
        if ob.hide_render:
            continue
        if not inst.is_instance and (ob.name in lib_names or ob.name in label_obj_names):
            continue
        if skip_big_water and ob.type == 'MESH' and max(ob.dimensions) > 120.0:
            continue
        # Double-check hidden old placeholder yachts in TT_Campus
        orig = bpy.data.objects.get(ob.name)
        if orig and not inst.is_instance and orig.hide_render:
            continue
        m = None
        if ob.material_slots and ob.material_slots[0].material:
            m = ob.material_slots[0].material
        elif ob.data.materials and ob.data.materials[0]:
            m = ob.data.materials[0]
        if m is None:
            continue
        has_uv = (ob.type == 'MESH' and bool(ob.data.uv_layers and len(ob.data.uv_layers) > 0))
        groups.setdefault((m.name, has_uv), []).append((ob.name, ob.type, ob.data, inst.matrix_world.copy()))
        seen += 1

    # Convert FONT objects to real temp meshes once
    for key, items in list(groups.items()):
        new_items = []
        for ob_name, ob_type, ob_data, mat_w in items:
            if ob_type == 'FONT':
                if ob_name not in font_cache:
                    orig_ob = bpy.data.objects.get(ob_name)
                    if orig_ob is None:
                        continue
                    ev = orig_ob.evaluated_get(depsgraph)
                    me_tmp = ev.to_mesh()
                    me_copy = me_tmp.copy()
                    ev.to_mesh_clear()
                    font_cache[ob_name] = me_copy
                new_items.append((ob_name, 'MESH', font_cache[ob_name], mat_w))
            else:
                new_items.append((ob_name, 'MESH', ob_data, mat_w))
        groups[key] = new_items

    exp_sc = bpy.data.scenes.new(f"__tmp_exp_{scene_name}")
    exp_col = bpy.data.collections.new(f"__tmp_exp_col_{scene_name}")
    exp_sc.collection.children.link(exp_col)
    temp_objs, temp_meshes = [], []

    for (mat_name, has_uv), items in groups.items():
        bm = bmesh.new()
        uv_dst = bm.loops.layers.uv.new("UVMap") if has_uv else None
        for _, _, mesh_data, mat_w in items:
            if mesh_data is None or len(mesh_data.vertices) == 0:
                continue
            uv_src = mesh_data.uv_layers[0].data if (has_uv and mesh_data.uv_layers and len(mesh_data.uv_layers) > 0) else None
            # Direct O(N) copy into master bmesh (ZERO temporary bpy.data.meshes overhead!)
            v_map = [bm.verts.new(mat_w @ v.co) for v in mesh_data.vertices]
            for poly in mesh_data.polygons:
                verts = [v_map[vi] for vi in poly.vertices]
                try:
                    f = bm.faces.new(verts)
                except ValueError:
                    continue
                if uv_dst is not None and uv_src is not None:
                    for loop, li in zip(f.loops, poly.loop_indices):
                        loop[uv_dst].uv = uv_src[li].uv
        if len(bm.verts) == 0:
            bm.free()
            continue
        m_merged = bpy.data.meshes.new(f"EXP_{mat_name}_{'UV' if has_uv else 'NOUV'}")
        bm.normal_update()
        bm.to_mesh(m_merged)
        bm.free()
        mat = bpy.data.materials.get(mat_name)
        if mat:
            m_merged.materials.append(mat)
        ob_out = bpy.data.objects.new(m_merged.name, m_merged)
        exp_col.objects.link(ob_out)
        temp_objs.append(ob_out)
        temp_meshes.append(m_merged)

    win.scene = exp_sc
    bpy.context.view_layer.update()
    for o in exp_sc.objects:
        o.select_set(o in temp_objs)
    bpy.context.view_layer.objects.active = temp_objs[0]

    bpy.ops.export_scene.gltf(
        filepath=out_glb,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
    )

    size_kb = os.path.getsize(out_glb) / 1024.0
    dc = len(temp_objs)

    win.scene = src_sc
    bpy.data.scenes.remove(exp_sc, do_unlink=True)
    for o in temp_objs:
        bpy.data.objects.remove(o, do_unlink=True)
    for m in temp_meshes:
        bpy.data.meshes.remove(m, do_unlink=True)
    for m in font_cache.values():
        bpy.data.meshes.remove(m, do_unlink=True)

    print(f"GLB {os.path.basename(out_glb)}: {size_kb:.1f} KB, {dc} draw calls, {seen} evaluated items")
    return size_kb, dc
