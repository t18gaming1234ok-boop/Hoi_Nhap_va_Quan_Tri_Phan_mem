"""02_assets_kit.py — All 9 beveled PBR luxury assets + 4 sculpted 1:1 metric characters in _Asset_Library."""
import math
import random
import bpy
import bmesh
from mathutils import Vector, Matrix


# ==============================================================================
# Geometry Utilities (Zero-Boxy Rule: real bmesh Bevel + EdgeSplit, no use_auto_smooth)
# ==============================================================================
def _apply_box_uv(bm, scale=0.32):
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                loop[uv_layer].uv = (co.x * scale, co.y * scale)
            elif ax >= ay:
                loop[uv_layer].uv = (co.y * scale, co.z * scale)
            else:
                loop[uv_layer].uv = (co.x * scale, co.z * scale)


def _link(col, name, bm, mat, smooth=False, edge_angle_deg=38.0):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    if smooth and edge_angle_deg is not None:
        mod = obj.modifiers.new("EdgeSplit", type='EDGE_SPLIT')
        mod.split_angle = math.radians(edge_angle_deg)
    col.objects.link(obj)
    return obj


def _bevel_box(col, name, cx, cy, z0, sx, sy, sz, mat, bevel=0.010, segs=2, rot_z=0.0, uv_scale=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0.0, 0.0, sz * 0.5), verts=bm.verts)
    bw = min(bevel, min(sx, sy, sz) * 0.22)
    if bw > 0.001 and segs > 0:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=bw,
            segments=segs,
            profile=0.5,
            affect='EDGES',
            clamp_overlap=True,
        )
    if rot_z != 0.0:
        bmesh.ops.rotate(bm, matrix=Matrix.Rotation(rot_z, 3, 'Z'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(cx, cy, z0), verts=bm.verts)
    if uv_scale is not None:
        _apply_box_uv(bm, scale=uv_scale)
    return _link(col, name, bm, mat, smooth=smooth)


def _cyl(col, name, cx, cy, z0, r, h, mat, segs=20, r_top=None, bevel=0.006, uv_scale=None):
    bm = bmesh.new()
    rt = r if r_top is None else r_top
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r, radius2=rt, depth=h)
    bmesh.ops.translate(bm, vec=(0.0, 0.0, h * 0.5), verts=bm.verts)
    if bevel > 0.001:
        cap_edges = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 0.002]
        if cap_edges:
            bmesh.ops.bevel(bm, geom=cap_edges, offset=min(bevel, min(r, rt, h) * 0.2), segments=2, affect='EDGES', clamp_overlap=True)
    bmesh.ops.translate(bm, vec=(cx, cy, z0), verts=bm.verts)
    if uv_scale is not None:
        _apply_box_uv(bm, scale=uv_scale)
    return _link(col, name, bm, mat, smooth=True)


def _uv_panel(col, name, cx, cy, cz, w, h, mat, normal_axis='-Y', curve_depth=0.0, segs=16):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    cols = segs if curve_depth != 0.0 else 1
    vb_list, vt_list = [], []
    for i in range(cols + 1):
        u = i / cols
        t = (u - 0.5) * w
        d = -abs(curve_depth) * ((2.0 * u - 1.0) ** 2) if curve_depth else 0.0
        vb_list.append((bm.verts.new((t, d, -h * 0.5)), u))
        vt_list.append((bm.verts.new((t, d, h * 0.5)), u))
    for i in range(cols):
        vb0, u0 = vb_list[i]
        vb1, u1 = vb_list[i + 1]
        vt1, _ = vt_list[i + 1]
        vt0, _ = vt_list[i]
        f = bm.faces.new((vb0, vb1, vt1, vt0))
        for loop, uv in zip(f.loops, [(u0, 0.0), (u1, 0.0), (u1, 1.0), (u0, 1.0)]):
            loop[uv_layer].uv = uv
    rot_map = {'-Y': 0.0, '+Y': math.pi, '-X': -math.pi * 0.5, '+X': math.pi * 0.5}
    rz = rot_map.get(normal_axis, 0.0)
    if rz != 0.0:
        bmesh.ops.rotate(bm, matrix=Matrix.Rotation(rz, 3, 'Z'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(cx, cy, cz), verts=bm.verts)
    return _link(col, name, bm, mat, smooth=(curve_depth != 0.0), edge_angle_deg=None)


def _ellipsoid(col, name, cx, cy, cz, rx, ry, rz, mat, segs=18, rot_x=0.0, rot_y=0.0, rot_z=0.0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=max(10, segs // 2), radius=1.0)
    bmesh.ops.scale(bm, vec=(rx, ry, rz), verts=bm.verts)
    if rot_x or rot_y or rot_z:
        m = Matrix.Rotation(rot_z, 3, 'Z') @ Matrix.Rotation(rot_y, 3, 'Y') @ Matrix.Rotation(rot_x, 3, 'X')
        bmesh.ops.rotate(bm, matrix=m, verts=bm.verts)
    bmesh.ops.translate(bm, vec=(cx, cy, cz), verts=bm.verts)
    return _link(col, name, bm, mat, smooth=True, edge_angle_deg=None)


def _taper_limb(col, name, p0, p1, r0, r1, mat, segs=14):
    v0 = Vector(p0)
    v1 = Vector(p1)
    dv = v1 - v0
    length = dv.length
    if length < 1e-4:
        return None
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r0, radius2=r1, depth=length)
    rot_q = Vector((0.0, 0.0, 1.0)).rotation_difference(dv.normalized())
    bmesh.ops.rotate(bm, matrix=rot_q.to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(v0 + v1) * 0.5, verts=bm.verts)
    return _link(col, name, bm, mat, smooth=True, edge_angle_deg=None)


def _leaf_clump(col, prefix, cx, cy, z0, mats, radius=0.35, height=0.55, count=10):
    leaf_m = [mats["leaf_d"], mats["leaf_m"], mats["leaf_l"]]
    for i in range(count):
        bm = bmesh.new()
        r = random.uniform(radius * 0.24, radius * 0.50)
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
        bmesh.ops.scale(bm, vec=(random.uniform(0.8, 1.25), random.uniform(0.8, 1.25), random.uniform(0.65, 1.3)), verts=bm.verts)
        ang = random.uniform(0.0, math.tau)
        dist = random.uniform(0.0, radius * 0.5)
        bmesh.ops.translate(bm, vec=(cx + math.cos(ang) * dist, cy + math.sin(ang) * dist, z0 + random.uniform(r * 0.4, height)), verts=bm.verts)
        _link(col, f"{prefix}_{i}", bm, leaf_m[i % 3], smooth=True, edge_angle_deg=None)


def _subcol(parent, name):
    c = bpy.data.collections.new(name)
    parent.children.link(c)
    return c


def _add_cognac_chair(col, prefix, x, y, mats, rot_z=0.0, tall=False):
    # 5-star chrome base + casters
    _cyl(col, f"{prefix}_hub", x, y, 0.04, 0.045, 0.08, mats["chrome"], segs=12)
    for k in range(5):
        ang = rot_z + k * (math.tau / 5.0)
        lx = x + math.cos(ang) * 0.26
        ly = y + math.sin(ang) * 0.26
        _taper_limb(col, f"{prefix}_leg{k}", (x, y, 0.09), (lx, ly, 0.045), 0.018, 0.014, mats["chrome"], segs=8)
        _cyl(col, f"{prefix}_whl{k}", lx, ly, 0.0, 0.024, 0.04, mats["charcoal"], segs=8, bevel=0.004)
    _cyl(col, f"{prefix}_stem", x, y, 0.11, 0.032, 0.31, mats["chrome"], segs=12)
    _bevel_box(col, f"{prefix}_seat", x, y, 0.41, 0.52, 0.48, 0.085, mats["cognac"], bevel=0.018, segs=2, rot_z=rot_z)
    bh = 0.68 if tall else 0.50
    bx = x - math.sin(rot_z) * 0.21
    by = y - math.cos(rot_z) * 0.21
    _bevel_box(col, f"{prefix}_back", bx, by, 0.48, 0.48, 0.085, bh, mats["cognac"], bevel=0.018, segs=2, rot_z=rot_z)
    for side in (-1, 1):
        ax = x + side * math.cos(rot_z) * 0.25
        ay = y - side * math.sin(rot_z) * 0.25
        _bevel_box(col, f"{prefix}_arm{side}", ax, ay, 0.52, 0.055, 0.36, 0.14, mats["cognac"], bevel=0.012, segs=2, rot_z=rot_z)


def _add_bar_stool(col, prefix, x, y, mats, rot_z=0.0):
    h = 0.68
    for dx in (-0.15, 0.15):
        for dy in (-0.15, 0.15):
            lx = x + dx * math.cos(rot_z) - dy * math.sin(rot_z)
            ly = y + dx * math.sin(rot_z) + dy * math.cos(rot_z)
            _cyl(col, f"{prefix}_lg", lx, ly, 0.0, 0.015, h, mats["brass"], segs=10, bevel=0.002)
    # Footrest bar
    _cyl(col, f"{prefix}_ring", x, y, 0.24, 0.18, 0.02, mats["brass"], segs=16, bevel=0.003)
    _bevel_box(col, f"{prefix}_seat", x, y, h, 0.40, 0.37, 0.065, mats["cognac"], bevel=0.015, segs=2, rot_z=rot_z)
    bx = x - math.sin(rot_z) * 0.16
    by = y - math.cos(rot_z) * 0.16
    _bevel_box(col, f"{prefix}_back", bx, by, h + 0.06, 0.38, 0.055, 0.24, mats["cognac"], bevel=0.014, segs=2, rot_z=rot_z)


def _add_potted_tree(col, prefix, x, y, mats, scale=1.0):
    rp, hp = 0.24 * scale, 0.48 * scale
    _cyl(col, f"{prefix}_pot", x, y, 0.0, rp * 0.88, hp, mats["concrete"], segs=16, r_top=rp, bevel=0.012)
    _cyl(col, f"{prefix}_soil", x, y, hp - 0.04, rp * 0.85, 0.04, mats["soil"], segs=12, bevel=0.0)
    _cyl(col, f"{prefix}_tr", x, y, hp, 0.032 * scale, 0.72 * scale, mats["walnut"], segs=10, r_top=0.020 * scale, bevel=0.0)
    _leaf_clump(col, f"{prefix}_lf", x, y, hp + 0.56 * scale, mats, radius=0.44 * scale, height=0.72 * scale, count=11)


# ==============================================================================
# Build All 9 Modular Assets (Pivot strictly at bottom-center (0, 0, Z_min))
# ==============================================================================
def build_asset_library(scene, mats: dict):
    random.seed(108)
    lib = _subcol(scene.collection, "_Asset_Library")

    # ------------------------------------------------------------------
    # 01_CEO_Walnut_Desk (2.35 x 1.02 x 0.78m + CEO & guest chairs)
    # ------------------------------------------------------------------
    c01 = _subcol(lib, "01_CEO_Walnut_Desk")
    _bevel_box(c01, "CEO_DeskTop", 0.0, 0.0, 0.74, 2.35, 1.02, 0.065, mats["walnut"], bevel=0.012, segs=3)
    _bevel_box(c01, "CEO_DeskBrassTrim", 0.0, -0.505, 0.69, 2.36, 0.028, 0.055, mats["brass"], bevel=0.005, segs=2)
    _bevel_box(c01, "CEO_DeskPedL", -0.88, 0.0, 0.0, 0.52, 0.94, 0.74, mats["walnut_dk"], bevel=0.012, segs=2)
    _bevel_box(c01, "CEO_DeskPedR", 0.88, 0.0, 0.0, 0.52, 0.94, 0.74, mats["walnut_dk"], bevel=0.012, segs=2)
    # Fluted walnut modesty panel facing guests (-Y)
    _bevel_box(c01, "CEO_Modesty", 0.0, -0.32, 0.14, 1.28, 0.05, 0.58, mats["walnut"], bevel=0.006, segs=2)
    for sx in [-0.56 + i * 0.08 for i in range(15)]:
        _bevel_box(c01, "CEO_Flute", sx, -0.355, 0.16, 0.032, 0.022, 0.54, mats["walnut_dk"], bevel=0.005, segs=1)
    # Leather desk mat + monitor + brass lamp
    _bevel_box(c01, "CEO_DeskMat", 0.0, -0.04, 0.805, 0.96, 0.46, 0.012, mats["charcoal"], bevel=0.004, segs=2)
    _bevel_box(c01, "CEO_MonStand", 0.0, 0.28, 0.805, 0.18, 0.14, 0.02, mats["brass"], bevel=0.004, segs=2)
    _bevel_box(c01, "CEO_MonArm", 0.0, 0.30, 0.82, 0.04, 0.04, 0.20, mats["charcoal"], bevel=0.004, segs=1)
    _bevel_box(c01, "CEO_MonBody", 0.0, 0.26, 0.96, 0.80, 0.038, 0.43, mats["charcoal"], bevel=0.008, segs=2)
    _uv_panel(c01, "CEO_MonScr", 0.0, 0.236, 1.175, 0.74, 0.37, mats["command"], normal_axis='-Y')
    _cyl(c01, "CEO_LampBase", 0.82, 0.20, 0.805, 0.085, 0.028, mats["brass"], segs=16, bevel=0.005)
    _cyl(c01, "CEO_LampStem", 0.82, 0.20, 0.83, 0.014, 0.36, mats["brass"], segs=10, bevel=0.0)
    _cyl(c01, "CEO_LampShade", 0.82, 0.20, 1.17, 0.14, 0.095, mats["brass"], segs=16, r_top=0.055, bevel=0.004)
    _add_cognac_chair(c01, "CEO_Chair", 0.0, 0.88, mats, rot_z=math.pi, tall=True)
    _add_cognac_chair(c01, "CEO_GuestCh", 0.0, -0.96, mats, rot_z=0.0, tall=False)

    # ------------------------------------------------------------------
    # 02_Command_Wall (Local facing -Y: Calacatta cove + concave 3-screen + credenza + twin bookcases)
    # ------------------------------------------------------------------
    c02 = _subcol(lib, "02_Command_Wall")
    _bevel_box(c02, "Cmd_MarbleBack", 0.0, 0.24, 0.0, 3.55, 0.14, 3.15, mats["calacatta"], bevel=0.010, segs=2, uv_scale=0.35)
    _bevel_box(c02, "Cmd_LED_L", -1.72, 0.16, 0.20, 0.04, 0.04, 2.75, mats["led_warm"], bevel=0.004, segs=1)
    _bevel_box(c02, "Cmd_LED_R", 1.72, 0.16, 0.20, 0.04, 0.04, 2.75, mats["led_warm"], bevel=0.004, segs=1)
    _bevel_box(c02, "Cmd_Credenza", 0.0, -0.06, 0.08, 3.20, 0.56, 0.62, mats["walnut"], bevel=0.012, segs=2)
    _bevel_box(c02, "Cmd_CredTop", 0.0, -0.06, 0.70, 3.26, 0.58, 0.04, mats["brass"], bevel=0.006, segs=2)
    # Concave triple-screen cleanly floating forward off marble backing
    _uv_panel(c02, "Cmd_Back", 0.0, 0.07, 1.72, 3.12, 1.24, mats["charcoal"], normal_axis='-Y', curve_depth=0.28, segs=16)
    _uv_panel(c02, "Cmd_Scr", 0.0, 0.02, 1.72, 3.00, 1.14, mats["command"], normal_axis='-Y', curve_depth=0.28, segs=16)
    # Hollow open backlit walnut bookcases so shelves, 3000K LEDs, gold trophies & books gleam cleanly!
    for bx in (-2.30, 2.30):
        _bevel_box(c02, f"Bk_Back_{bx}", bx, 0.29, 0.0, 0.96, 0.05, 3.10, mats["walnut_dk"], bevel=0.008, segs=1)
        _bevel_box(c02, f"Bk_SideL_{bx}", bx - 0.46, 0.09, 0.0, 0.045, 0.42, 3.10, mats["walnut_dk"], bevel=0.008, segs=1)
        _bevel_box(c02, f"Bk_SideR_{bx}", bx + 0.46, 0.09, 0.0, 0.045, 0.42, 3.10, mats["walnut_dk"], bevel=0.008, segs=1)
        _bevel_box(c02, f"Bk_Top_{bx}", bx, 0.09, 3.05, 0.96, 0.42, 0.05, mats["walnut_dk"], bevel=0.008, segs=1)
        _bevel_box(c02, f"Bk_Base_{bx}", bx, 0.09, 0.0, 0.96, 0.42, 0.14, mats["walnut_dk"], bevel=0.008, segs=1)
        for shz in (0.65, 1.25, 1.85, 2.45):
            _bevel_box(c02, f"Bk_Sh_{bx}_{shz}", bx, 0.09, shz, 0.90, 0.38, 0.04, mats["walnut"], bevel=0.006, segs=2)
            _bevel_box(c02, f"Bk_LED_{bx}_{shz}", bx, 0.23, shz - 0.02, 0.84, 0.025, 0.02, mats["led_warm"], bevel=0.002, segs=1)
            _cyl(c02, f"Bk_Trophy_{bx}_{shz}", bx - 0.20, 0.08, shz + 0.04, 0.06, 0.26, mats["brass"], segs=14, r_top=0.044, bevel=0.004)
            _bevel_box(c02, f"Bk_BookA_{bx}_{shz}", bx + 0.12, 0.08, shz + 0.04, 0.07, 0.22, 0.29, mats["cream"], bevel=0.005, segs=1)
            _bevel_box(c02, f"Bk_BookB_{bx}_{shz}", bx + 0.21, 0.08, shz + 0.04, 0.065, 0.21, 0.25, mats["charcoal"], bevel=0.005, segs=1)
            _bevel_box(c02, f"Bk_BookC_{bx}_{shz}", bx + 0.29, 0.08, shz + 0.04, 0.06, 0.20, 0.27, mats["cognac"], bevel=0.005, segs=1)

    # ------------------------------------------------------------------
    # 03_VIP_Boardroom_Table (4.50 x 1.60 x 0.78m Calacatta + twin gold pedestals + 12 cognac chairs)
    # ------------------------------------------------------------------
    c03 = _subcol(lib, "03_VIP_Boardroom_Table")
    _bevel_box(c03, "Board_TblTop", 0.0, 0.0, 0.72, 4.48, 1.56, 0.07, mats["calacatta"], bevel=0.020, segs=3, uv_scale=0.28)
    _bevel_box(c03, "Board_TblEdge", 0.0, 0.0, 0.70, 4.42, 1.50, 0.025, mats["brass"], bevel=0.006, segs=2)
    _cyl(c03, "Board_Ped1", -1.25, 0.0, 0.0, 0.34, 0.70, mats["brass"], segs=24, bevel=0.010)
    _cyl(c03, "Board_Ped2", 1.25, 0.0, 0.0, 0.34, 0.70, mats["brass"], segs=24, bevel=0.010)
    for i in range(5):
        cx = -1.80 + i * 0.90
        _add_cognac_chair(c03, f"Board_CS{i}", cx, -1.06, mats, rot_z=0.0)
        _add_cognac_chair(c03, f"Board_CN{i}", cx, 1.06, mats, rot_z=math.pi)
    _add_cognac_chair(c03, "Board_CW", -2.56, 0.0, mats, rot_z=-math.pi * 0.5)
    _add_cognac_chair(c03, "Board_CE", 2.56, 0.0, mats, rot_z=math.pi * 0.5)

    # ------------------------------------------------------------------
    # 04_Reception_Counter (3.15 x 0.88 x 1.12m Calacatta + brass plinth + 3000K glow + chair + orchid)
    # ------------------------------------------------------------------
    c04 = _subcol(lib, "04_Reception_Counter")
    _bevel_box(c04, "Rec_Plinth", 0.0, 0.0, 0.0, 2.98, 0.78, 0.10, mats["brass"], bevel=0.008, segs=2)
    _bevel_box(c04, "Rec_Glow", 0.0, 0.0, 0.10, 3.00, 0.80, 0.03, mats["led_warm"], bevel=0.004, segs=1)
    _bevel_box(c04, "Rec_Body", 0.0, 0.0, 0.13, 3.10, 0.84, 0.92, mats["calacatta"], bevel=0.018, segs=3, uv_scale=0.45)
    _bevel_box(c04, "Rec_Top", 0.0, 0.0, 1.05, 3.16, 0.89, 0.06, mats["calacatta"], bevel=0.014, segs=3, uv_scale=0.45)
    _bevel_box(c04, "Rec_BrassStrip", 0.0, -0.43, 0.62, 3.08, 0.02, 0.03, mats["brass"], bevel=0.004, segs=1)
    # Dual sleek reception display & orchid vase
    _bevel_box(c04, "Rec_Mon", -0.45, 0.18, 0.92, 0.54, 0.03, 0.32, mats["charcoal"], bevel=0.006, segs=2)
    _cyl(c04, "Rec_Vase", 1.15, -0.05, 1.11, 0.09, 0.18, mats["brass"], segs=14, r_top=0.06, bevel=0.005)
    _leaf_clump(c04, "Rec_Orchid", 1.15, -0.05, 1.28, mats, radius=0.14, height=0.26, count=5)
    _add_cognac_chair(c04, "Rec_Chair", 0.0, 0.82, mats, rot_z=math.pi)

    # ------------------------------------------------------------------
    # 05_Tower_Model_Case (1.56 x 1.14 x 2.44m Nero Marquina pedestal + illuminated TT Tower vitrine)
    # ------------------------------------------------------------------
    c05 = _subcol(lib, "05_Tower_Model_Case")
    _bevel_box(c05, "Vit_Plinth", 0.0, 0.0, 0.0, 1.56, 1.14, 0.10, mats["brass"], bevel=0.008, segs=2)
    _bevel_box(c05, "Vit_Base", 0.0, 0.0, 0.10, 1.48, 1.08, 0.78, mats["marquina"], bevel=0.016, segs=3, uv_scale=0.6)
    _bevel_box(c05, "Vit_Trim", 0.0, 0.0, 0.88, 1.52, 1.12, 0.05, mats["brass"], bevel=0.008, segs=2)
    _bevel_box(c05, "Vit_GlowPad", 0.0, 0.0, 0.93, 1.38, 0.98, 0.03, mats["led_cool"], bevel=0.004, segs=1)
    # Miniature illuminated TT GROUP skyscraper campus
    _bevel_box(c05, "Vit_Podium", -0.10, 0.0, 0.96, 0.82, 0.56, 0.14, mats["slab"], bevel=0.008, segs=2)
    _bevel_box(c05, "Vit_Twr1", -0.22, 0.0, 1.10, 0.34, 0.26, 0.96, mats["tower_glass"], bevel=0.008, segs=2)
    for fl in range(6):
        _bevel_box(c05, f"Vit_Fl1_{fl}", -0.22, 0.0, 1.18 + fl * 0.15, 0.38, 0.30, 0.022, mats["led_warm"], bevel=0.002, segs=1)
    _bevel_box(c05, "Vit_Crown", -0.22, 0.0, 2.06, 0.42, 0.34, 0.04, mats["brass"], bevel=0.005, segs=2)
    _cyl(c05, "Vit_Spire", -0.22, 0.0, 2.10, 0.012, 0.22, mats["brass"], segs=8, bevel=0.0)
    _bevel_box(c05, "Vit_Twr2", 0.22, 0.05, 1.10, 0.24, 0.22, 0.58, mats["tower_glass"], bevel=0.006, segs=2)
    # Real-thickness (0.015m) glass vitrine panels + chrome top rim
    for gx, gy, sx, sy in [
        (0.0, -0.51, 1.44, 0.015), (0.0, 0.51, 1.44, 0.015),
        (-0.71, 0.0, 0.015, 1.02), (0.71, 0.0, 0.015, 1.02),
    ]:
        _bevel_box(c05, f"Vit_Gl_{gx}_{gy}", gx, gy, 0.96, sx, sy, 1.45, mats["vitrine"], bevel=0.002, segs=1)
    _bevel_box(c05, "Vit_TopGl", 0.0, 0.0, 2.41, 1.44, 1.04, 0.015, mats["vitrine"], bevel=0.002, segs=1)
    _bevel_box(c05, "Vit_RimTop", 0.0, 0.0, 2.42, 1.46, 1.06, 0.025, mats["chrome"], bevel=0.004, segs=2)

    # ------------------------------------------------------------------
    # 06_Wine_Coffee_Island (Calacatta waterfall island + 4 stools + backlit wine chiller + espresso pantry)
    # ------------------------------------------------------------------
    c06 = _subcol(lib, "06_Wine_Coffee_Island")
    # Back counter & amber wine chiller on +X side
    _bevel_box(c06, "Bar_WineCab", 1.10, 2.00, 0.0, 0.56, 1.12, 2.38, mats["charcoal"], bevel=0.012, segs=2)
    _bevel_box(c06, "Bar_WineGlow", 0.79, 2.00, 0.22, 0.04, 0.96, 1.94, mats["led_warm"], bevel=0.004, segs=1)
    for wy_sh in (0.55, 0.95, 1.35, 1.75):
        _bevel_box(c06, f"Bar_WSh_{wy_sh}", 0.76, 2.00, wy_sh, 0.08, 0.98, 0.038, mats["charcoal"], bevel=0.004, segs=1)
    _bevel_box(c06, "Bar_WineGlass", 0.71, 2.00, 0.18, 0.015, 1.00, 2.02, mats["vitrine"], bevel=0.002, segs=1)
    _bevel_box(c06, "Bar_BotCab", 1.10, -0.55, 0.0, 0.64, 3.80, 0.88, mats["walnut_dk"], bevel=0.012, segs=2)
    _bevel_box(c06, "Bar_Counter", 1.10, -0.55, 0.88, 0.68, 3.86, 0.06, mats["marquina"], bevel=0.010, segs=2, uv_scale=0.5)
    _bevel_box(c06, "Bar_Espresso", 1.06, 0.10, 0.94, 0.42, 0.62, 0.44, mats["chrome"], bevel=0.012, segs=2)
    _bevel_box(c06, "Bar_Shelf1", 1.26, -0.55, 1.65, 0.30, 3.40, 0.04, mats["walnut"], bevel=0.006, segs=2)
    _bevel_box(c06, "Bar_Shelf2", 1.26, -0.55, 2.22, 0.30, 3.40, 0.04, mats["walnut"], bevel=0.006, segs=2)
    _bevel_box(c06, "Bar_ShelfLED", 1.26, -0.55, 1.62, 0.06, 3.20, 0.025, mats["led_warm"], bevel=0.002, segs=1)
    for i in range(6):
        _cyl(c06, f"Bar_Btl{i}", 1.24, -1.75 + i * 0.46, 1.69, 0.052, 0.28, mats["brass"] if i % 2 == 0 else mats["charcoal"], segs=10, r_top=0.024, bevel=0.003)
    # Parallel Calacatta waterfall island
    _bevel_box(c06, "Isl_Plinth", -0.55, -0.95, 0.0, 0.92, 3.12, 0.07, mats["brass"], bevel=0.006, segs=2)
    _bevel_box(c06, "Isl_Core", -0.55, -0.95, 0.07, 0.88, 3.25, 0.89, mats["calacatta"], bevel=0.016, segs=3, uv_scale=0.45)
    _bevel_box(c06, "Isl_Top", -0.55, -0.95, 0.96, 1.04, 3.44, 0.07, mats["calacatta"], bevel=0.016, segs=3, uv_scale=0.45)
    _bevel_box(c06, "Isl_FallN", -0.55, 0.73, 0.0, 1.04, 0.07, 1.03, mats["calacatta"], bevel=0.014, segs=2, uv_scale=0.45)
    _bevel_box(c06, "Isl_FallS", -0.55, -2.63, 0.0, 1.04, 0.07, 1.03, mats["calacatta"], bevel=0.014, segs=2, uv_scale=0.45)
    _cyl(c06, "Isl_Faucet", -0.55, -0.95, 1.03, 0.020, 0.34, mats["brass"], segs=10, bevel=0.002)
    for i in range(4):
        _add_bar_stool(c06, f"Isl_Stool{i}", -1.32, -2.05 + i * 0.72, mats, rot_z=-math.pi * 0.5)

    # ------------------------------------------------------------------
    # 07_Executive_Lounge (Rug + twin oatmeal sofas + cognac armchair + Nero coffee table)
    # ------------------------------------------------------------------
    c07 = _subcol(lib, "07_Executive_Lounge")
    _bevel_box(c07, "Lng_Rug", 0.0, 0.0, 0.01, 3.85, 2.55, 0.022, mats["rug"], bevel=0.006, segs=2)
    for sy, flip in ((-0.95, 1), (0.95, -1)):
        _bevel_box(c07, f"Lng_SfBase_{sy}", 0.0, sy, 0.08, 2.25, 0.80, 0.34, mats["cream"], bevel=0.020, segs=3)
        _bevel_box(c07, f"Lng_SfBack_{sy}", 0.0, sy - flip * 0.31, 0.42, 2.25, 0.21, 0.42, mats["cream"], bevel=0.020, segs=3)
        _bevel_box(c07, f"Lng_SfArmL_{sy}", -1.02, sy, 0.42, 0.22, 0.80, 0.26, mats["cream"], bevel=0.018, segs=2)
        _bevel_box(c07, f"Lng_SfArmR_{sy}", 1.02, sy, 0.42, 0.22, 0.80, 0.26, mats["cream"], bevel=0.018, segs=2)
    _bevel_box(c07, "Lng_Coffee", 0.0, 0.0, 0.06, 1.30, 0.78, 0.34, mats["marquina"], bevel=0.018, segs=3, uv_scale=0.6)
    _bevel_box(c07, "Lng_CoffeeRim", 0.0, 0.0, 0.40, 1.32, 0.80, 0.028, mats["brass"], bevel=0.006, segs=2)
    _add_cognac_chair(c07, "Lng_Accent", -1.65, 0.0, mats, rot_z=-math.pi * 0.5)

    # ------------------------------------------------------------------
    # 08_Private_Suite_Set (Bedroom king bed + nightstands; plus separate Spa Oval Tub asset)
    # ------------------------------------------------------------------
    c08 = _subcol(lib, "08_Private_Suite_Set")
    _bevel_box(c08, "Bed_HeadWall", 0.0, 1.35, 0.0, 3.20, 0.16, 3.15, mats["walnut"], bevel=0.012, segs=2)
    _bevel_box(c08, "Bed_LED_L", -1.56, 1.24, 0.22, 0.04, 0.04, 2.75, mats["led_warm"], bevel=0.004, segs=1)
    _bevel_box(c08, "Bed_LED_R", 1.56, 1.24, 0.22, 0.04, 0.04, 2.75, mats["led_warm"], bevel=0.004, segs=1)
    _bevel_box(c08, "Bed_Frame", 0.0, 0.0, 0.08, 2.15, 2.25, 0.32, mats["walnut"], bevel=0.016, segs=2)
    _bevel_box(c08, "Bed_Mattress", 0.0, -0.02, 0.40, 2.02, 2.12, 0.26, mats["linen"], bevel=0.025, segs=3)
    _bevel_box(c08, "Bed_Throw", 0.0, -0.68, 0.66, 2.04, 0.78, 0.04, mats["taupe"], bevel=0.012, segs=2)
    _bevel_box(c08, "Bed_Headboard", 0.0, 1.08, 0.40, 2.28, 0.18, 1.04, mats["cream"], bevel=0.022, segs=3)
    for px in (-0.52, 0.52):
        _bevel_box(c08, f"Bed_Pil_{px}", px, 0.76, 0.66, 0.68, 0.38, 0.18, mats["cream"], bevel=0.028, segs=3)
    for nx in (-1.52, 1.52):
        _bevel_box(c08, f"NS_{nx}", nx, 0.90, 0.0, 0.56, 0.48, 0.52, mats["walnut"], bevel=0.012, segs=2)
        _cyl(c08, f"NS_LampB_{nx}", nx, 0.90, 0.52, 0.08, 0.20, mats["brass"], segs=14, bevel=0.005)
        _cyl(c08, f"NS_LampS_{nx}", nx, 0.90, 0.72, 0.16, 0.22, mats["led_warm"], segs=16, r_top=0.12, bevel=0.005)

    c08b = _subcol(lib, "08b_Spa_Oval_Tub")
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32, radius1=1.0, radius2=1.08, depth=0.62)
    bmesh.ops.scale(bm, vec=(0.46, 0.85, 1.0), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0.0, 0.0, 0.31), verts=bm.verts)
    _link(c08b, "Spa_TubOuter", bm, mats["tub"], smooth=True, edge_angle_deg=42.0)
    bm2 = bmesh.new()
    bmesh.ops.create_cone(bm2, cap_ends=True, cap_tris=False, segments=28, radius1=1.0, radius2=1.02, depth=0.09)
    bmesh.ops.scale(bm2, vec=(0.37, 0.69, 1.0), verts=bm2.verts)
    bmesh.ops.translate(bm2, vec=(0.0, 0.0, 0.58), verts=bm2.verts)
    _link(c08b, "Spa_TubWater", bm2, mats["pool_water"], smooth=True, edge_angle_deg=42.0)
    _cyl(c08b, "Spa_Faucet", 0.0, 1.04, 0.0, 0.032, 0.92, mats["chrome"], segs=14, bevel=0.004)
    _bevel_box(c08b, "Spa_Spout", 0.0, 0.90, 0.88, 0.04, 0.26, 0.04, mats["chrome"], bevel=0.006, segs=2)

    # ------------------------------------------------------------------
    # 09_Infinity_Pool_Deck (Sun loungers + teak table + concrete planter)
    # ------------------------------------------------------------------
    c09 = _subcol(lib, "09_Infinity_Pool_Deck")
    for sy in (-0.65, 0.65):
        _bevel_box(c09, f"Pool_LgBase_{sy}", 0.0, sy, 0.0, 1.92, 0.78, 0.18, mats["teak"], bevel=0.014, segs=2)
        _bevel_box(c09, f"Pool_LgPad_{sy}", 0.0, sy, 0.18, 1.84, 0.72, 0.09, mats["linen"], bevel=0.018, segs=2)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(0.56, 0.72, 0.09), verts=bm.verts)
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.016, segments=2, affect='EDGES', clamp_overlap=True)
        bmesh.ops.rotate(bm, matrix=Matrix.Rotation(-0.46, 3, 'Y'), verts=bm.verts)
        bmesh.ops.translate(bm, vec=(-0.64, sy, 0.36), verts=bm.verts)
        _link(c09, f"Pool_LgHead_{sy}", bm, mats["linen"], smooth=True)
    _cyl(c09, "Pool_SideTbl", 0.0, 0.0, 0.0, 0.22, 0.38, mats["teak"], segs=16, bevel=0.008)

    # ------------------------------------------------------------------
    # Reusable Potted Tree & Planter Sub-collections
    # ------------------------------------------------------------------
    c_tree = _subcol(lib, "Prop_Potted_Tree")
    _add_potted_tree(c_tree, "PottedTree", 0.0, 0.0, mats, scale=0.92)

    c_plt = _subcol(lib, "Prop_Planter_Long")
    _bevel_box(c_plt, "Plt_Box", 0.0, 0.0, 0.0, 2.60, 0.54, 0.52, mats["concrete"], bevel=0.012, segs=2)
    _bevel_box(c_plt, "Plt_Soil", 0.0, 0.0, 0.47, 2.46, 0.40, 0.05, mats["soil"], bevel=0.002, segs=1)
    for i in range(5):
        _leaf_clump(c_plt, f"Plt_L{i}", -0.96 + i * 0.48, 0.0, 0.49, mats, radius=0.26, height=0.52, count=5)

    # ------------------------------------------------------------------
    # 1:1 Metric Sculpted Characters (Turnaround Sheets: CEO Thành 1.78m + Staff!)
    # ------------------------------------------------------------------
    def _build_char(col_name, h_total, skin_m, hair_m, top_m, inner_m, bottom_m, shoe_m, has_watch=False, long_hair=False):
        cc = _subcol(lib, col_name)
        s = h_total / 1.78
        # Shoes grounded precisely at Z = 0.0
        for side in (-1, 1):
            fx = side * 0.105 * s
            _bevel_box(cc, f"{col_name}_shoe{side}", fx, -0.025 * s, 0.0, 0.095 * s, 0.255 * s, 0.072 * s, shoe_m, bevel=0.018 * s, segs=2)
            # Lower leg & upper leg
            _taper_limb(cc, f"{col_name}_shin{side}", (fx, 0.0, 0.068 * s), (fx, 0.0, 0.46 * s), 0.052 * s, 0.066 * s, bottom_m)
            _taper_limb(cc, f"{col_name}_thigh{side}", (fx, 0.0, 0.46 * s), (side * 0.098 * s, 0.0, 0.87 * s), 0.070 * s, 0.092 * s, bottom_m)
        # Pelvis / hips
        _ellipsoid(cc, f"{col_name}_hip", 0.0, 0.0, 0.90 * s, 0.165 * s, 0.112 * s, 0.11 * s, bottom_m)
        # Sculpted torso / tailored jacket + inner shirt/knit + crisp lapels
        _bevel_box(cc, f"{col_name}_torso", 0.0, 0.0, 0.86 * s, 0.37 * s, 0.205 * s, 0.56 * s, top_m, bevel=0.055 * s, segs=3)
        _bevel_box(cc, f"{col_name}_inner", 0.0, -0.088 * s, 0.97 * s, 0.12 * s, 0.048 * s, 0.42 * s, inner_m, bevel=0.012 * s, segs=2)
        for side in (-1, 1):
            _bevel_box(cc, f"{col_name}_lapel{side}", side * 0.072 * s, -0.100 * s, 1.15 * s, 0.052 * s, 0.024 * s, 0.24 * s, top_m, bevel=0.006 * s, segs=2, rot_z=side * 0.08)
        # Integrated smooth tailored shoulders & natural hanging arms + hands
        for side in (-1, 1):
            sh = (side * 0.178 * s, 0.0, 1.365 * s)
            el = (side * 0.238 * s, -0.012 * s, 1.12 * s)
            wr = (side * 0.268 * s, -0.036 * s, 0.88 * s)
            _ellipsoid(cc, f"{col_name}_sh{side}", sh[0], sh[1], sh[2], 0.062 * s, 0.082 * s, 0.060 * s, top_m)
            _taper_limb(cc, f"{col_name}_uarm{side}", sh, el, 0.054 * s, 0.047 * s, top_m)
            _taper_limb(cc, f"{col_name}_farm{side}", el, wr, 0.046 * s, 0.037 * s, top_m)
            _ellipsoid(cc, f"{col_name}_hand{side}", wr[0], wr[1] - 0.006 * s, wr[2] - 0.040 * s, 0.026 * s, 0.038 * s, 0.052 * s, skin_m)
            if has_watch and side == -1:
                _cyl(cc, f"{col_name}_watch", wr[0], wr[1], wr[2] - 0.01 * s, 0.040 * s, 0.022 * s, mats["brass"], segs=14, bevel=0.003)
        # Neck + Head + ears + subtle facial features + layered swept hair
        _cyl(cc, f"{col_name}_neck", 0.0, 0.0, 1.39 * s, 0.054 * s, 0.115 * s, skin_m, segs=16, r_top=0.050 * s, bevel=0.0)
        _ellipsoid(cc, f"{col_name}_head", 0.0, -0.008 * s, 1.605 * s, 0.094 * s, 0.112 * s, 0.130 * s, skin_m, segs=22)
        for side in (-1, 1):
            _ellipsoid(cc, f"{col_name}_ear{side}", side * 0.094 * s, 0.006 * s, 1.60 * s, 0.016 * s, 0.024 * s, 0.030 * s, skin_m, segs=10)
            # Subtle eyes & eyebrows facing -Y
            _ellipsoid(cc, f"{col_name}_eye{side}", side * 0.036 * s, -0.106 * s, 1.618 * s, 0.012 * s, 0.008 * s, 0.009 * s, mats["eye_dark"], segs=10)
            _bevel_box(cc, f"{col_name}_brow{side}", side * 0.036 * s, -0.108 * s, 1.638 * s, 0.028 * s, 0.010 * s, 0.008 * s, hair_m, bevel=0.002 * s, segs=1)
        _bevel_box(cc, f"{col_name}_nose", 0.0, -0.118 * s, 1.578 * s, 0.018 * s, 0.026 * s, 0.036 * s, skin_m, bevel=0.006 * s, segs=2)
        _bevel_box(cc, f"{col_name}_lip", 0.0, -0.108 * s, 1.550 * s, 0.034 * s, 0.012 * s, 0.011 * s, mats["lip"], bevel=0.004 * s, segs=1)
        if long_hair:
            _ellipsoid(cc, f"{col_name}_hairTop", 0.0, 0.016 * s, 1.640 * s, 0.108 * s, 0.124 * s, 0.132 * s, hair_m, segs=20)
            _ellipsoid(cc, f"{col_name}_hairBack", 0.0, 0.068 * s, 1.505 * s, 0.104 * s, 0.070 * s, 0.145 * s, hair_m, segs=16)
        else:
            _ellipsoid(cc, f"{col_name}_hair", 0.0, 0.014 * s, 1.662 * s, 0.100 * s, 0.116 * s, 0.094 * s, hair_m, segs=20)
            _ellipsoid(cc, f"{col_name}_hairSide", 0.0, 0.026 * s, 1.635 * s, 0.102 * s, 0.102 * s, 0.062 * s, hair_m, segs=18)

    _build_char("Char_CEO_Thanh", 1.78, mats["skin"], mats["hair"], mats["suit_navy"], mats["knit_dark"], mats["suit_navy"], mats["shoe_black"], has_watch=True)
    _build_char("Char_05_Product_BA", 1.80, mats["skin"], mats["hair"], mats["shirt_white"], mats["shirt_white"], mats["suit_navy"], mats["shoe_brown"], has_watch=True)
    _build_char("Char_06_UIUX_Designer", 1.65, mats["skin"], mats["hair"], mats["cardigan_cream"], mats["top_sage"], mats["trouser_beige"], mats["shoe_white"], long_hair=True)
    _build_char("Char_01_Game_Director", 1.79, mats["skin"], mats["hair"], mats["suit_slate"], mats["shirt_white"], mats["charcoal"], mats["shoe_white"])

    # Hide _Asset_Library from viewport & render so only instanced objects render
    lib.hide_viewport = True
    lib.hide_render = True
    return lib
