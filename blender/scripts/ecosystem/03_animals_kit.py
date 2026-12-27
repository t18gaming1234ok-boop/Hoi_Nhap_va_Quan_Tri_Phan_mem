"""03_animals_kit.py — All 9 real-scale 3D Animals & Wildlife in _Eco_Animals."""
import math
import bpy
import bmesh
from mathutils import Matrix


def _link(col, name, bm, mat):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    ob.data.materials.append(mat)
    col.objects.link(ob)
    return ob


def _ell(col, name, cx, cy, cz, rx, ry, rz, mat, segs=12, rot_x=0.0, rot_y=0.0, rot_z=0.0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=max(8, segs // 2), radius=1.0)
    bmesh.ops.scale(bm, vec=(rx, ry, rz), verts=bm.verts)
    if rot_x or rot_y or rot_z:
        m = Matrix.Rotation(rot_z, 3, 'Z') @ Matrix.Rotation(rot_y, 3, 'Y') @ Matrix.Rotation(rot_x, 3, 'X')
        bmesh.ops.rotate(bm, matrix=m, verts=bm.verts)
    bmesh.ops.translate(bm, vec=(cx, cy, cz), verts=bm.verts)
    return _link(col, name, bm, mat)


def _cone(col, name, cx, cy, z0, r0, r1, h, mat, segs=10, rot_x=0.0, rot_y=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r0, radius2=r1, depth=h)
    if rot_x or rot_y:
        bmesh.ops.rotate(bm, matrix=Matrix.Rotation(rot_y, 3, 'Y') @ Matrix.Rotation(rot_x, 3, 'X'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(cx, cy, z0 + h * 0.5), verts=bm.verts)
    return _link(col, name, bm, mat)


def _build_dog(parent, name, body_m, chest_m, nose_m, scale=1.0, short_legs=False, curly_tail=False):
    cc = bpy.data.collections.new(name)
    parent.children.link(cc)
    leg_h = (0.14 if short_legs else 0.28) * scale
    body_z = leg_h + 0.12 * scale
    body_l = (0.34 if short_legs else 0.36) * scale
    # 4 legs grounded at Z = 0.0
    for sx in (-0.11, 0.11):
        for sy in (-0.20, 0.18):
            _cone(cc, f"{name}_lg{sx}_{sy}", sx * scale, sy * scale, 0.0, 0.036 * scale, 0.044 * scale, leg_h, body_m)
    _ell(cc, f"{name}_body", 0.0, 0.0, body_z, 0.145 * scale, body_l, 0.14 * scale, body_m)
    _ell(cc, f"{name}_chest", 0.0, -body_l * 0.65, body_z - 0.02 * scale, 0.12 * scale, 0.12 * scale, 0.12 * scale, chest_m)
    hz = body_z + 0.16 * scale
    hy = -body_l * 0.85
    _ell(cc, f"{name}_head", 0.0, hy, hz, 0.12 * scale, 0.13 * scale, 0.11 * scale, body_m)
    _ell(cc, f"{name}_snout", 0.0, hy - 0.11 * scale, hz - 0.03 * scale, 0.055 * scale, 0.075 * scale, 0.048 * scale, chest_m)
    _ell(cc, f"{name}_nose", 0.0, hy - 0.175 * scale, hz - 0.02 * scale, 0.022 * scale, 0.018 * scale, 0.018 * scale, nose_m, segs=8)
    for side in (-1, 1):
        _cone(cc, f"{name}_ear{side}", side * 0.085 * scale, hy + 0.02 * scale, hz + 0.07 * scale, 0.042 * scale, 0.008 * scale, 0.10 * scale, body_m, rot_y=side * 0.28)
    if curly_tail:
        _ell(cc, f"{name}_tail", 0.0, body_l * 0.88, body_z + 0.12 * scale, 0.065 * scale, 0.075 * scale, 0.085 * scale, body_m)
    else:
        _ell(cc, f"{name}_tail", 0.0, body_l * 0.98, body_z + 0.04 * scale, 0.045 * scale, 0.14 * scale, 0.045 * scale, body_m, rot_x=0.35)


def build_animals_library(scene, mats: dict):
    lib = bpy.data.collections.get("_Eco_Animals")
    if lib:
        for c in list(lib.children):
            for o in list(c.objects):
                bpy.data.objects.remove(o, do_unlink=True)
            bpy.data.collections.remove(c, do_unlink=True)
        bpy.data.collections.remove(lib, do_unlink=True)
    lib = bpy.data.collections.new("_Eco_Animals")
    scene.collection.children.link(lib)

    # 01_Office_Corgi (short legs, cream chest)
    _build_dog(lib, "01_Office_Corgi", mats["fur_corgi"], mats["fur_cream"], mats["nose_black"], scale=0.88, short_legs=True)
    # 02_Golden_Retriever
    _build_dog(lib, "02_Golden_Retriever", mats["fur_golden"], mats["fur_golden"], mats["nose_black"], scale=1.18)
    # 04_Shiba_Inu (curly tail)
    _build_dog(lib, "04_Shiba_Inu", mats["fur_shiba"], mats["fur_cream"], mats["nose_black"], scale=0.95, curly_tail=True)

    # 03_British_Shorthair (sitting grey cat)
    cc = bpy.data.collections.new("03_British_Shorthair")
    lib.children.link(cc)
    _ell(cc, "Cat_body", 0.0, 0.0, 0.18, 0.11, 0.13, 0.18, mats["fur_grey"])
    _ell(cc, "Cat_head", 0.0, -0.06, 0.36, 0.095, 0.09, 0.088, mats["fur_grey"])
    for side in (-1, 1):
        _cone(cc, f"Cat_ear{side}", side * 0.058, -0.06, 0.42, 0.028, 0.006, 0.055, mats["fur_grey"])
        _ell(cc, f"Cat_paw{side}", side * 0.055, -0.10, 0.05, 0.028, 0.04, 0.05, mats["fur_grey"], segs=8)
    _ell(cc, "Cat_tail", 0.10, 0.08, 0.08, 0.03, 0.12, 0.03, mats["fur_grey"], rot_x=0.35)

    # 05_Seagull_Flying (spread soaring wings)
    c5 = bpy.data.collections.new("05_Seagull_Flying")
    lib.children.link(c5)
    _ell(c5, "GullF_body", 0.0, 0.0, 0.0, 0.075, 0.24, 0.065, mats["bird_white"])
    _ell(c5, "GullF_head", 0.0, -0.22, 0.03, 0.052, 0.068, 0.052, mats["bird_white"])
    _cone(c5, "GullF_beak", 0.0, -0.32, 0.015, 0.018, 0.004, 0.08, mats["bird_beak"], rot_x=math.pi * 0.5)
    for side in (-1, 1):
        _ell(c5, f"GullF_w1_{side}", side * 0.24, -0.02, 0.05, 0.24, 0.09, 0.022, mats["bird_white"], rot_y=-side * 0.22)
        _ell(c5, f"GullF_w2_{side}", side * 0.52, 0.04, 0.09, 0.18, 0.065, 0.018, mats["bird_slate"], rot_y=side * 0.14)

    # 06_Seagull_Idle (standing perched gull)
    c6 = bpy.data.collections.new("06_Seagull_Idle")
    lib.children.link(c6)
    for side in (-1, 1):
        _cone(c6, f"GullI_lg{side}", side * 0.04, 0.0, 0.0, 0.010, 0.012, 0.16, mats["bird_beak"], segs=8)
    _ell(c6, "GullI_body", 0.0, 0.0, 0.22, 0.09, 0.19, 0.09, mats["bird_white"])
    _ell(c6, "GullI_wing", 0.0, 0.04, 0.24, 0.105, 0.17, 0.06, mats["bird_slate"])
    _ell(c6, "GullI_head", 0.0, -0.14, 0.34, 0.056, 0.072, 0.056, mats["bird_white"])
    _cone(c6, "GullI_beak", 0.0, -0.22, 0.32, 0.016, 0.004, 0.07, mats["bird_beak"], rot_x=math.pi * 0.5)

    # 07_Koi_Fish_Set (3 colorful koi swimming in a cluster)
    c7 = bpy.data.collections.new("07_Koi_Fish_Set")
    lib.children.link(c7)
    for idx, (kx, ky, kz, rz, fm) in enumerate([
        (0.0, 0.0, 0.0, 0.2, mats["koi_orange"]),
        (0.55, 0.32, -0.02, -0.6, mats["koi_gold"]),
        (-0.48, 0.42, 0.01, 1.1, mats["bird_white"]),
    ]):
        _ell(c7, f"Koi_{idx}", kx, ky, kz, 0.085, 0.28, 0.07, fm, rot_z=rz)
        _ell(c7, f"KoiSpot_{idx}", kx, ky, kz + 0.03, 0.055, 0.09, 0.05, mats["koi_orange"], rot_z=rz)
        _cone(c7, f"KoiTail_{idx}", kx + math.sin(rz) * 0.30, ky + math.cos(rz) * 0.30, kz, 0.055, 0.01, 0.14, fm, rot_x=math.pi * 0.5)

    # 08_Plaza_Pigeon
    c8 = bpy.data.collections.new("08_Plaza_Pigeon")
    lib.children.link(c8)
    for side in (-1, 1):
        _cone(c8, f"Pig_lg{side}", side * 0.028, 0.0, 0.0, 0.007, 0.009, 0.09, mats["parrot_red"], segs=6)
    _ell(c8, "Pig_body", 0.0, 0.0, 0.14, 0.068, 0.12, 0.075, mats["bird_slate"])
    _ell(c8, "Pig_neck", 0.0, -0.08, 0.20, 0.045, 0.052, 0.062, mats["pigeon_neck"])
    _ell(c8, "Pig_head", 0.0, -0.11, 0.26, 0.038, 0.046, 0.040, mats["bird_slate"])

    # 09_Garden_Parrot (emerald parrot on teak perch)
    c9 = bpy.data.collections.new("09_Garden_Parrot")
    lib.children.link(c9)
    _cone(c9, "Par_post", 0.0, 0.0, 0.0, 0.035, 0.030, 0.95, mats["teak"], segs=10)
    _cone(c9, "Par_bar", 0.0, 0.0, 0.94, 0.018, 0.018, 0.42, mats["teak"], segs=8, rot_y=math.pi * 0.5)
    _ell(c9, "Par_body", 0.0, 0.0, 1.09, 0.075, 0.082, 0.14, mats["parrot_green"])
    _ell(c9, "Par_head", 0.0, -0.03, 1.24, 0.062, 0.068, 0.065, mats["parrot_green"])
    _cone(c9, "Par_beak", 0.0, -0.10, 1.22, 0.025, 0.005, 0.055, mats["parrot_red"], rot_x=math.pi * 0.5)
    _ell(c9, "Par_tail", 0.0, 0.08, 0.94, 0.038, 0.032, 0.16, mats["parrot_red"])

    lib.hide_viewport = True
    lib.hide_render = True
    return lib
