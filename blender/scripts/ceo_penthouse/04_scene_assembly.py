"""04_scene_assembly.py — Linked Collection Instances from _Asset_Library (>=1.2m walkways, Z=0.0)."""
import math
import bpy
import bmesh


def _instance(parent_col, name, lib_col_name, loc, rot_z=0.0, scale=(1.0, 1.0, 1.0)):
    src = bpy.data.collections.get(lib_col_name)
    if src is None:
        raise RuntimeError(f"Missing asset collection in _Asset_Library: {lib_col_name}")
    inst = bpy.data.objects.new(name, None)
    inst.instance_type = 'COLLECTION'
    inst.instance_collection = src
    inst.location = loc
    inst.rotation_euler = (0.0, 0.0, rot_z)
    inst.scale = scale
    parent_col.objects.link(inst)
    return inst


def _bevel_box(col, name, cx, cy, z0, sx, sy, sz, mat, bevel=0.012, segs=2, rot_z=0.0, uv_scale=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0.0, 0.0, sz * 0.5), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(sx, sy, sz) * 0.2), segments=segs, affect='EDGES', clamp_overlap=True)
    if uv_scale is not None:
        uv_layer = bm.loops.layers.uv.verify()
        for f in bm.faces:
            n = f.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for loop in f.loops:
                co = loop.vert.co
                if az >= ax and az >= ay:
                    loop[uv_layer].uv = (co.x * uv_scale, co.y * uv_scale)
                elif ax >= ay:
                    loop[uv_layer].uv = (co.y * uv_scale, co.z * uv_scale)
                else:
                    loop[uv_layer].uv = (co.x * uv_scale, co.z * uv_scale)
    if rot_z != 0.0:
        from mathutils import Matrix
        bmesh.ops.rotate(bm, matrix=Matrix.Rotation(rot_z, 3, 'Z'), verts=bm.verts)
    from mathutils import Vector
    bmesh.ops.translate(bm, vec=Vector((cx, cy, z0)), verts=bm.verts)
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    mod = obj.modifiers.new("EdgeSplit", type='EDGE_SPLIT')
    mod.split_angle = math.radians(36.0)
    col.objects.link(obj)
    return obj


def assemble_scene(scene, mats: dict):
    col_floor = bpy.data.collections.get("02_Floor_CEO_Penthouse")
    col_chars = bpy.data.collections.new("06_Characters_NPC")
    scene.collection.children.link(col_chars)

    # All 9 Modular Asset Kit Instances (grounded strictly at Z = 0.0)
    _instance(col_floor, "Inst_01_CEO_Walnut_Desk", "01_CEO_Walnut_Desk", (-4.8, 6.1, 0.0), rot_z=0.0)
    _instance(col_floor, "Inst_02_Command_Wall", "02_Command_Wall", (-1.86, 5.9, 0.0), rot_z=-math.pi * 0.5)
    _instance(col_floor, "Inst_03_VIP_Boardroom_Table", "03_VIP_Boardroom_Table", (1.8, 5.9, 0.0), rot_z=0.0)
    _instance(col_floor, "Inst_04_Reception_Counter", "04_Reception_Counter", (0.9, 0.72, 0.0), rot_z=0.0)
    _instance(col_floor, "Inst_05_Tower_Model_Case", "05_Tower_Model_Case", (-4.2, -2.5, 0.0), rot_z=0.0)
    _instance(col_floor, "Inst_06_Wine_Coffee_Island", "06_Wine_Coffee_Island", (3.92, -0.45, 0.0), rot_z=0.0)
    _instance(col_floor, "Inst_07_Executive_Lounge", "07_Executive_Lounge", (-4.6, -4.8, 0.0), rot_z=0.0)
    _instance(col_floor, "Inst_08_Private_Suite_Set", "08_Private_Suite_Set", (8.65, 7.25, 0.0), rot_z=0.0)
    _instance(col_floor, "Inst_08b_Spa_Oval_Tub", "08b_Spa_Oval_Tub", (10.45, -1.25, 0.0), rot_z=0.0)

    # 09_Infinity_Pool_Deck sun-loungers (North & South decks)
    _instance(col_floor, "Inst_09_PoolDeck_N", "09_Infinity_Pool_Deck", (-10.3, 5.55, 0.0), rot_z=0.0)
    _instance(col_floor, "Inst_09_PoolDeck_S", "09_Infinity_Pool_Deck", (-10.3, -5.85, 0.0), rot_z=0.0)

    # Reusable Potted Trees & Planter Boxes (Linked Instances!)
    for idx, (tx, ty) in enumerate([
        (-7.8, 8.1), (-0.85, 8.15), (3.55, 2.15), (-7.7, 2.2),
        (11.15, 2.45), (11.1, -7.8), (-9.1, 3.4)
    ]):
        _instance(col_floor, f"Inst_Tree_{idx}", "Prop_Potted_Tree", (tx, ty, 0.0), rot_z=idx * 0.7)

    for idx, (px, py, rz) in enumerate([
        (-10.4, 3.25, 0.0), (-10.4, -3.45, 0.0), (-10.5, 8.2, 0.0), (-10.5, -8.3, 0.0)
    ]):
        _instance(col_floor, f"Inst_Planter_{idx}", "Prop_Planter_Long", (px, py, 0.0), rot_z=rz)

    # Supporting luxury zone props (Mid-West private dining table, CEO rug, outdoor terrace desk)
    _bevel_box(col_floor, "CEO_Rug", -5.2, 5.8, 0.006, 4.2, 3.6, 0.018, mats["rug"], bevel=0.005, segs=1)
    _bevel_box(col_floor, "Din_Rug", -5.2, 0.85, 0.006, 3.6, 2.4, 0.018, mats["rug"], bevel=0.005, segs=1)
    _bevel_box(col_floor, "Din_TblTop", -5.2, 0.85, 0.72, 2.35, 1.05, 0.06, mats["calacatta"], bevel=0.016, segs=2, uv_scale=0.35)
    _bevel_box(col_floor, "Din_Ped1", -5.9, 0.85, 0.0, 0.24, 0.42, 0.72, mats["brass"], bevel=0.016, segs=2)
    _bevel_box(col_floor, "Din_Ped2", -4.5, 0.85, 0.0, 0.24, 0.42, 0.72, mats["brass"], bevel=0.016, segs=2)
    # Outdoor Secretariat Desk & Al-Fresco Tables on South Sky Terrace
    _bevel_box(col_floor, "Sec_DeskTop", -6.2, -7.8, 0.72, 1.55, 0.72, 0.05, mats["walnut"], bevel=0.012, segs=2)
    _bevel_box(col_floor, "Sec_LegL", -6.88, -7.8, 0.0, 0.08, 0.66, 0.72, mats["walnut_dk"], bevel=0.008, segs=1)
    _bevel_box(col_floor, "Sec_LegR", -5.52, -7.8, 0.0, 0.08, 0.66, 0.72, mats["walnut_dk"], bevel=0.008, segs=1)
    for idx, tx in enumerate((-1.2, 2.8)):
        _bevel_box(col_floor, f"TerrTbl_{idx}", tx, -7.8, 0.72, 1.45, 0.82, 0.045, mats["calacatta"], bevel=0.012, segs=2, uv_scale=0.5)
        _bevel_box(col_floor, f"TerrLeg_{idx}", tx, -7.8, 0.0, 0.20, 0.20, 0.72, mats["mullion"], bevel=0.012, segs=2)

    # 1:1 Metric Characters Instanced from Turnaround Catalog (grounded at Z = 0.0!)
    _instance(col_chars, "NPC_CEO_Thanh", "Char_CEO_Thanh", (-5.9, 5.2, 0.0), rot_z=-0.55)
    _instance(col_chars, "NPC_Reception_UIUX", "Char_06_UIUX_Designer", (0.9, 1.72, 0.0), rot_z=0.0)
    _instance(col_chars, "NPC_Product_BA", "Char_05_Product_BA", (-2.85, -2.55, 0.0), rot_z=1.35)
    _instance(col_chars, "NPC_Game_Director", "Char_01_Game_Director", (-3.15, -3.55, 0.0), rot_z=0.45)

    return col_chars
