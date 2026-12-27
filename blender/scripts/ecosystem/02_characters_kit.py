"""02_characters_kit.py — All 16 named 1:1 metric characters (Game/Web Staff + Campus NPCs) in _Eco_Characters."""
import math
import bpy
import bmesh
from mathutils import Vector, Matrix


def _link(col, name, bm, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    ob.data.materials.append(mat)
    col.objects.link(ob)
    return ob


def _bbox(col, name, cx, cy, z0, sx, sy, sz, mat, bevel=0.01, segs=2, rot_z=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0.0, 0.0, sz * 0.5), verts=bm.verts)
    bw = min(bevel, min(sx, sy, sz) * 0.22)
    if bw > 0.001:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bw, segments=segs, affect='EDGES', clamp_overlap=True)
    if rot_z:
        bmesh.ops.rotate(bm, matrix=Matrix.Rotation(rot_z, 3, 'Z'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(cx, cy, z0), verts=bm.verts)
    return _link(col, name, bm, mat)


def _cyl(col, name, cx, cy, z0, r0, h, mat, r1=None, segs=12):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r0, radius2=(r0 if r1 is None else r1), depth=h)
    bmesh.ops.translate(bm, vec=(cx, cy, z0 + h * 0.5), verts=bm.verts)
    return _link(col, name, bm, mat)


def _ell(col, name, cx, cy, cz, rx, ry, rz, mat, segs=14):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=max(8, segs // 2), radius=1.0)
    bmesh.ops.scale(bm, vec=(rx, ry, rz), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(cx, cy, cz), verts=bm.verts)
    return _link(col, name, bm, mat)


def _limb(col, name, p0, p1, r0, r1, mat, segs=10):
    v0, v1 = Vector(p0), Vector(p1)
    dv = v1 - v0
    if dv.length < 1e-4:
        return None
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r0, radius2=r1, depth=dv.length)
    rq = Vector((0, 0, 1)).rotation_difference(dv.normalized())
    bmesh.ops.rotate(bm, matrix=rq.to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(v0 + v1) * 0.5, verts=bm.verts)
    return _link(col, name, bm, mat)


def _build_human(
    parent,
    name: str,
    h_total: float,
    mats: dict,
    skin,
    hair,
    top,
    inner,
    bottom,
    shoe,
    female: bool = False,
    skirt: bool = False,
    long_coat: bool = False,
    apron: bool = False,
    glasses: bool = False,
    headphones: bool = False,
    stethoscope: bool = False,
    badge: bool = False,
    scarf=None,
    long_hair: bool = False,
    shorts: bool = False,
):
    cc = bpy.data.collections.new(name)
    parent.children.link(cc)
    s = h_total / 1.78
    hip_w = 0.145 * s if female else 0.160 * s
    sh_w = 0.158 * s if female else 0.178 * s
    torso_w = 0.315 * s if female else 0.365 * s

    # Feet & legs grounded strictly at Z = 0.0
    for side in (-1, 1):
        fx = side * (0.092 if female else 0.105) * s
        _bbox(cc, f"{name}_sh{side}", fx, -0.024 * s, 0.0, 0.088 * s, 0.24 * s, 0.068 * s, shoe, bevel=0.016 * s, segs=2)
        shin_m = skin if (skirt or shorts) else bottom
        thigh_m = skin if skirt else bottom
        _limb(cc, f"{name}_sn{side}", (fx, 0, 0.065 * s), (fx, 0, 0.45 * s), 0.048 * s, 0.062 * s, shin_m)
        if shorts:
            _limb(cc, f"{name}_tk{side}", (fx, 0, 0.45 * s), (fx, 0, 0.56 * s), 0.063 * s, 0.068 * s, skin)
            _limb(cc, f"{name}_th{side}", (fx, 0, 0.56 * s), (side * 0.09 * s, 0, 0.87 * s), 0.075 * s, 0.088 * s, bottom)
        else:
            _limb(cc, f"{name}_th{side}", (fx, 0, 0.45 * s), (side * (0.085 if female else 0.096) * s, 0, 0.87 * s), 0.066 * s, 0.086 * s, thigh_m)

    if skirt:
        _cyl(cc, f"{name}_skirt", 0.0, 0.0, 0.52 * s, 0.185 * s, 0.40 * s, bottom, r1=0.155 * s, segs=16)
    else:
        _ell(cc, f"{name}_hip", 0.0, 0.0, 0.89 * s, hip_w, 0.105 * s, 0.105 * s, bottom)

    # Torso & jacket / inner shirt / optional long coat / apron
    _bbox(cc, f"{name}_torso", 0.0, 0.0, 0.86 * s, torso_w, 0.195 * s, 0.55 * s, top, bevel=0.050 * s, segs=2)
    _bbox(cc, f"{name}_inner", 0.0, -0.082 * s, 0.96 * s, 0.115 * s, 0.046 * s, 0.42 * s, inner, bevel=0.010 * s, segs=1)
    if long_coat:
        _bbox(cc, f"{name}_coat", 0.0, 0.01 * s, 0.56 * s, torso_w + 0.03 * s, 0.21 * s, 0.36 * s, top, bevel=0.025 * s, segs=2)
    if apron:
        _bbox(cc, f"{name}_apron", 0.0, -0.098 * s, 0.54 * s, torso_w * 0.84, 0.025 * s, 0.68 * s, mats["apron_brown"], bevel=0.008 * s, segs=1)
    if badge:
        _bbox(cc, f"{name}_badge", 0.04 * s, -0.108 * s, 1.07 * s, 0.055 * s, 0.012 * s, 0.075 * s, mats["shirt_white"], bevel=0.002 * s, segs=1)
    if scarf is not None:
        _ell(cc, f"{name}_scarf", 0.0, -0.05 * s, 1.38 * s, 0.075 * s, 0.068 * s, 0.035 * s, scarf, segs=12)

    # Shoulders & hanging arms
    for side in (-1, 1):
        sh = (side * sh_w, 0.0, 1.36 * s)
        el = (side * (sh_w + 0.058 * s), -0.012 * s, 1.11 * s)
        wr = (side * (sh_w + 0.086 * s), -0.034 * s, 0.87 * s)
        _ell(cc, f"{name}_sh{side}", sh[0], sh[1], sh[2], 0.056 * s, 0.076 * s, 0.056 * s, top)
        _limb(cc, f"{name}_ua{side}", sh, el, 0.048 * s, 0.042 * s, top)
        sleeve_m = skin if (stethoscope and not long_coat) else top
        _limb(cc, f"{name}_fa{side}", el, wr, 0.041 * s, 0.034 * s, sleeve_m)
        _ell(cc, f"{name}_hd{side}", wr[0], wr[1] - 0.006 * s, wr[2] - 0.038 * s, 0.025 * s, 0.036 * s, 0.048 * s, skin)

    # Neck, head, face, hair & optional accessories
    _cyl(cc, f"{name}_neck", 0.0, 0.0, 1.38 * s, 0.050 * s, 0.115 * s, skin, r1=0.046 * s, segs=12)
    _ell(cc, f"{name}_head", 0.0, -0.008 * s, 1.595 * s, 0.090 * s, 0.108 * s, 0.125 * s, skin, segs=18)
    for side in (-1, 1):
        _ell(cc, f"{name}_ear{side}", side * 0.088 * s, 0.005 * s, 1.59 * s, 0.014 * s, 0.022 * s, 0.028 * s, skin, segs=8)
        _ell(cc, f"{name}_eye{side}", side * 0.034 * s, -0.104 * s, 1.610 * s, 0.011 * s, 0.008 * s, 0.009 * s, mats["eye_dark"], segs=8)
        if glasses:
            _bbox(cc, f"{name}_gl{side}", side * 0.034 * s, -0.112 * s, 1.598 * s, 0.036 * s, 0.006 * s, 0.026 * s, mats["mullion"], bevel=0.002 * s, segs=1)
    _bbox(cc, f"{name}_nose", 0.0, -0.115 * s, 1.57 * s, 0.016 * s, 0.024 * s, 0.034 * s, skin, bevel=0.005 * s, segs=1)
    _bbox(cc, f"{name}_lip", 0.0, -0.105 * s, 1.542 * s, 0.032 * s, 0.010 * s, 0.010 * s, mats["lip"], bevel=0.003 * s, segs=1)

    if long_hair:
        _ell(cc, f"{name}_ht", 0.0, 0.016 * s, 1.630 * s, 0.104 * s, 0.118 * s, 0.128 * s, hair, segs=16)
        _ell(cc, f"{name}_hb", 0.0, 0.062 * s, 1.500 * s, 0.098 * s, 0.068 * s, 0.138 * s, hair, segs=14)
    else:
        _ell(cc, f"{name}_hr", 0.0, 0.014 * s, 1.652 * s, 0.096 * s, 0.112 * s, 0.088 * s, hair, segs=16)

    if headphones:
        for side in (-1, 1):
            _cyl(cc, f"{name}_hp{side}", side * 0.095 * s, -0.02 * s, 1.40 * s, 0.042 * s, 0.028 * s, mats["cargo_dark"], segs=10)
    if stethoscope:
        _cyl(cc, f"{name}_steth", 0.0, -0.095 * s, 1.32 * s, 0.068 * s, 0.022 * s, mats["alloy"], segs=12)


def build_characters_library(scene, mats: dict):
    lib = bpy.data.collections.get("_Eco_Characters")
    if lib:
        for c in list(lib.children):
            for o in list(c.objects):
                bpy.data.objects.remove(o, do_unlink=True)
            bpy.data.collections.remove(c, do_unlink=True)
        bpy.data.collections.remove(lib, do_unlink=True)
    lib = bpy.data.collections.new("_Eco_Characters")
    scene.collection.children.link(lib)

    # 8 Game & Web Studio Staff (Sheet 1)
    _build_human(lib, "01_Game_Director", 1.79, mats, mats["skin_vn"], mats["hair_black"], mats["suit_navy"], mats["shirt_white"], mats["cargo_dark"], mats["shoe_white"], badge=True)
    _build_human(lib, "02_3D_Artist", 1.66, mats, mats["skin_vn"], mats["hair_brown"], mats["hoodie_char"], mats["hoodie_char"], mats["cargo_dark"], mats["shoe_black"], female=True, long_hair=True)
    _build_human(lib, "03_Game_Engineer", 1.80, mats, mats["skin_vn"], mats["hair_black"], mats["jacket_blue"], mats["hoodie_char"], mats["denim"], mats["shoe_black"], headphones=True)
    _build_human(lib, "04_Audio_Designer", 1.68, mats, mats["skin_vn"], mats["hair_black"], mats["knit_olive"], mats["knit_olive"], mats["cargo_dark"], mats["shoe_black"], female=True, glasses=True, headphones=True, long_hair=True)
    _build_human(lib, "05_Product_BA", 1.80, mats, mats["skin_vn"], mats["hair_black"], mats["shirt_white"], mats["shirt_white"], mats["suit_navy"], mats["shoe_brown"], badge=True)
    _build_human(lib, "06_UIUX_Designer", 1.65, mats, mats["skin_vn"], mats["hair_black"], mats["cardigan_cream"], mats["top_sage"], mats["trouser_beige"], mats["shoe_white"], female=True, glasses=True, long_hair=True)
    _build_human(lib, "07_Web_Frontend", 1.77, mats, mats["skin_vn"], mats["hair_black"], mats["shirt_teal"], mats["trouser_beige"], mats["cargo_dark"], mats["shoe_white"])
    _build_human(lib, "08_DevOps_Security", 1.82, mats, mats["skin_tan"], mats["hair_black"], mats["vest_tact"], mats["shoe_black"], mats["cargo_dark"], mats["shoe_black"], badge=True)

    # 8 Campus Staff & NPCs (Sheet 2)
    _build_human(lib, "01_RECEPTIONIST", 1.67, mats, mats["skin_vn"], mats["hair_black"], mats["suit_navy"], mats["scarf_gold"], mats["suit_navy"], mats["shoe_black"], female=True, skirt=True, scarf=mats["scarf_gold"], badge=True)
    _build_human(lib, "02_SECURITY_OFFICER", 1.78, mats, mats["skin_tan"], mats["hair_black"], mats["suit_sec"], mats["suit_sec"], mats["suit_sec"], mats["shoe_black"], badge=True)
    _build_human(lib, "03_MEDICAL_DOCTOR", 1.80, mats, mats["skin_vn"], mats["hair_black"], mats["coat_doctor"], mats["suit_navy"], mats["suit_navy"], mats["shoe_black"], long_coat=True, stethoscope=True, badge=True)
    _build_human(lib, "04_MEDICAL_NURSE", 1.67, mats, mats["skin_vn"], mats["hair_brown"], mats["scrub_teal"], mats["scrub_teal"], mats["scrub_teal"], mats["shoe_white"], female=True, stethoscope=True, badge=True)
    _build_human(lib, "05_VIP_CLIENT_M", 1.82, mats, mats["skin_vn"], mats["hair_silver"], mats["suit_sand"], mats["shirt_white"], mats["suit_sand"], mats["shoe_brown"])
    _build_human(lib, "06_VIP_CLIENT_F", 1.70, mats, mats["skin_vn"], mats["hair_brown"], mats["suit_cream"], mats["shirt_white"], mats["suit_cream"], mats["shoe_brown"], female=True, skirt=True, long_hair=True)
    _build_human(lib, "07_CAFE_BARISTA", 1.79, mats, mats["skin_vn"], mats["hair_brown"], mats["shirt_white"], mats["shirt_white"], mats["cargo_dark"], mats["shoe_brown"], apron=True)
    _build_human(lib, "08_CAMPUS_VISITOR", 1.78, mats, mats["skin_tan"], mats["hair_brown"], mats["polo_ivory"], mats["polo_ivory"], mats["short_khaki"], mats["shoe_white"], shorts=True, glasses=True)

    lib.hide_viewport = True
    lib.hide_render = True
    return lib
