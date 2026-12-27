"""03_architecture.py — Stepped 24m x 18m Executive Penthouse shell, floors, glass, infinity pool & walls."""
import math
import bpy
import bmesh
from mathutils import Matrix


def _apply_box_uv(bm, scale=0.22):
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


def _link(col, name, bm, mat, smooth=True, angle_deg=36.0):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    if smooth:
        mod = obj.modifiers.new("EdgeSplit", type='EDGE_SPLIT')
        mod.split_angle = math.radians(angle_deg)
    col.objects.link(obj)
    return obj


def _bevel_box(col, name, cx, cy, z0, sx, sy, sz, mat, bevel=0.012, segs=2, rot_z=0.0, uv_scale=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0.0, 0.0, sz * 0.5), verts=bm.verts)
    bw = min(bevel, min(sx, sy, sz) * 0.22)
    if bw > 0.001:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bw, segments=segs, affect='EDGES', clamp_overlap=True)
    if rot_z != 0.0:
        bmesh.ops.rotate(bm, matrix=Matrix.Rotation(rot_z, 3, 'Z'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(cx, cy, z0), verts=bm.verts)
    if uv_scale is not None:
        _apply_box_uv(bm, scale=uv_scale)
    return _link(col, name, bm, mat)


def _glass_wall(col, prefix, x0, y0, x1, y1, mats, z0=0.0, h=3.22, bays=4):
    dx = x1 - x0
    dy = y1 - y0
    length = math.hypot(dx, dy)
    cx = (x0 + x1) * 0.5
    cy = (y0 + y1) * 0.5
    ang = math.atan2(dy, dx)
    _bevel_box(col, f"{prefix}_bot", cx, cy, z0, length, 0.06, 0.07, mats["mullion"], bevel=0.006, segs=1, rot_z=ang)
    _bevel_box(col, f"{prefix}_top", cx, cy, z0 + h - 0.07, length, 0.06, 0.07, mats["mullion"], bevel=0.006, segs=1, rot_z=ang)
    # Real-thickness architectural glass (0.015m)
    _bevel_box(col, f"{prefix}_gl", cx, cy, z0 + 0.07, length - 0.02, 0.015, h - 0.14, mats["glass"], bevel=0.002, segs=1, rot_z=ang)
    for i in range(bays + 1):
        t = i / bays
        _bevel_box(col, f"{prefix}_m{i}", x0 + dx * t, y0 + dy * t, z0, 0.055, 0.075, h, mats["mullion"], bevel=0.006, segs=1, rot_z=ang)


def _uv_panel(col, name, cx, cy, cz, w, h, mat, normal_axis='-X'):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    vb0 = bm.verts.new((-w * 0.5, 0.0, -h * 0.5))
    vb1 = bm.verts.new((w * 0.5, 0.0, -h * 0.5))
    vt1 = bm.verts.new((w * 0.5, 0.0, h * 0.5))
    vt0 = bm.verts.new((-w * 0.5, 0.0, h * 0.5))
    f = bm.faces.new((vb0, vb1, vt1, vt0))
    for loop, uv in zip(f.loops, [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]):
        loop[uv_layer].uv = uv
    rot_map = {'-Y': 0.0, '+Y': math.pi, '-X': -math.pi * 0.5, '+X': math.pi * 0.5}
    rz = rot_map.get(normal_axis, 0.0)
    if rz != 0.0:
        bmesh.ops.rotate(bm, matrix=Matrix.Rotation(rz, 3, 'Z'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(cx, cy, cz), verts=bm.verts)
    return _link(col, name, bm, mat, smooth=False)


def _add_3d_text(col, name, text, loc, rot_xyz, size, extrude, mat):
    cd = bpy.data.curves.new(name=name, type='FONT')
    cd.body = text
    cd.size = size
    cd.extrude = extrude
    cd.align_x = 'CENTER'
    cd.align_y = 'CENTER'
    fnt = bpy.data.fonts.get("Segoe UI Bold")
    if fnt is None:
        try:
            fnt = bpy.data.fonts.load(r"C:\Windows\Fonts\segoeuib.ttf")
        except Exception:
            fnt = None
    if fnt is not None:
        cd.font = fnt
    ob = bpy.data.objects.new(name, cd)
    ob.location = loc
    ob.rotation_euler = rot_xyz
    ob.data.materials.append(mat)
    col.objects.link(ob)
    return ob


def build_architecture(scene, mats: dict):
    col_shell = bpy.data.collections.new("01_Tower_Shell")
    col_floor = bpy.data.collections.new("02_Floor_CEO_Penthouse")
    scene.collection.children.link(col_shell)
    scene.collection.children.link(col_floor)

    # ------------------------------------------------------------------
    # 01_Tower_Shell — Lower glazed skyscraper skirt & beveled slab edge
    # ------------------------------------------------------------------
    _bevel_box(col_shell, "CEO_SlabEdge", 0.0, 0.0, -0.40, 24.4, 18.4, 0.40, mats["slab"], bevel=0.018, segs=2)
    _bevel_box(col_shell, "CEO_TowerSkirt", 0.0, 0.0, -4.10, 24.0, 18.0, 3.70, mats["tower_glass"], bevel=0.015, segs=2)
    for sx in (-12.0, -4.0, 4.0, 12.0):
        _bevel_box(col_shell, f"CEO_SkColS_{sx}", sx, -9.02, -4.10, 0.32, 0.18, 3.70, mats["slab"], bevel=0.010, segs=2)
        _bevel_box(col_shell, f"CEO_SkColN_{sx}", sx, 9.02, -4.10, 0.32, 0.18, 3.70, mats["slab"], bevel=0.010, segs=2)
    for sy in (-9.0, -3.0, 3.0, 9.0):
        _bevel_box(col_shell, f"CEO_SkColW_{sy}", -12.02, sy, -4.10, 0.18, 0.32, 3.70, mats["slab"], bevel=0.010, segs=2)
        _bevel_box(col_shell, f"CEO_SkColE_{sy}", 12.02, sy, -4.10, 0.18, 0.32, 3.70, mats["slab"], bevel=0.010, segs=2)
    _bevel_box(col_shell, "CEO_SkBand", 0.0, 0.0, -2.18, 24.2, 18.2, 0.16, mats["slab"], bevel=0.012, segs=2)

    # ------------------------------------------------------------------
    # 02_Floor_CEO_Penthouse — Distinct non-overlapping zone floors (ZERO Z-fighting!)
    # ------------------------------------------------------------------
    _bevel_box(col_floor, "Flr_TerraceW", -10.25, 0.0, -0.025, 3.7, 18.0, 0.025, mats["terrace"], bevel=0.005, segs=1)
    _bevel_box(col_floor, "Flr_TerraceS", 1.8, -7.8, -0.025, 20.6, 2.6, 0.025, mats["terrace"], bevel=0.005, segs=1)
    _bevel_box(col_floor, "Flr_Atrium", -1.4, -1.75, -0.015, 14.0, 9.4, 0.020, mats["marquina"], bevel=0.003, segs=1, uv_scale=0.18)
    _bevel_box(col_floor, "Flr_Board", 2.0, 5.9, -0.015, 6.8, 5.8, 0.020, mats["marquina"], bevel=0.003, segs=1, uv_scale=0.20)
    _bevel_box(col_floor, "Flr_CEO", -5.0, 5.9, -0.015, 6.8, 5.8, 0.020, mats["walnut"], bevel=0.003, segs=1)
    _bevel_box(col_floor, "Flr_Bed", 8.7, 6.1, -0.015, 6.2, 5.4, 0.020, mats["walnut"], bevel=0.003, segs=1)
    _bevel_box(col_floor, "Flr_Bath", 8.7, -1.52, -0.015, 6.2, 9.75, 0.020, mats["calacatta"], bevel=0.003, segs=1, uv_scale=0.24)

    # Perimeter cutaway walls (ceiling height 3.45m; East split cleanly around panoramic Spa Bath glass!)
    _bevel_box(col_floor, "Wall_North", 0.0, 8.92, 0.0, 24.0, 0.24, 3.45, mats["wall"], bevel=0.016, segs=2)
    _bevel_box(col_floor, "Wall_EastN", 11.92, 6.2, 0.0, 0.24, 5.6, 3.45, mats["wall"], bevel=0.016, segs=2)
    _bevel_box(col_floor, "Wall_EastS", 11.92, -6.2, 0.0, 0.24, 5.6, 3.45, mats["wall"], bevel=0.016, segs=2)

    # Structural white columns
    for cx, cy in [(-8.4, -6.4), (-2.2, -6.4), (5.5, -6.4), (11.75, -6.4),
                   (-8.4, 2.9), (-1.5, 2.9), (5.5, 2.9), (-8.4, 8.7), (-1.5, 8.7), (5.5, 8.7)]:
        _bevel_box(col_floor, f"CEO_Col_{cx}_{cy}", cx, cy, 0.0, 0.42, 0.42, 3.48, mats["wall"], bevel=0.016, segs=2)

    # Interior divider walls (tuned sightlines for hero isometric view)
    _bevel_box(col_floor, "CEO_DivE", -1.52, 5.9, 0.0, 0.18, 5.8, 3.10, mats["walnut"], bevel=0.012, segs=2)
    _bevel_box(col_floor, "CEO_DivS", -5.0, 2.95, 0.0, 6.8, 0.18, 2.48, mats["walnut"], bevel=0.012, segs=2)
    _bevel_box(col_floor, "Board_DivE", 5.46, 5.9, 0.0, 0.18, 5.8, 3.25, mats["walnut"], bevel=0.012, segs=2)
    _bevel_box(col_floor, "Board_DivS", 2.0, 2.95, 0.0, 6.9, 0.18, 3.25, mats["wall"], bevel=0.012, segs=2)
    _bevel_box(col_floor, "Suite_DivBath", 8.65, 3.35, 0.0, 6.2, 0.18, 3.22, mats["wall"], bevel=0.012, segs=2)
    _bevel_box(col_floor, "Bar_BackWall", 5.42, -0.5, 0.0, 0.18, 5.8, 2.65, mats["walnut"], bevel=0.012, segs=2)

    # Reception Calacatta Marble Feature Wall + vertical walnut slats + LED + 3D brushed-gold TT GROUP
    _bevel_box(col_floor, "Rec_FeatWall", 1.0, 2.74, 0.0, 4.2, 0.20, 3.32, mats["calacatta"], bevel=0.014, segs=2, uv_scale=0.32)
    _bevel_box(col_floor, "Rec_LED_L", -1.12, 2.62, 0.12, 0.04, 0.04, 3.08, mats["led_warm"], bevel=0.004, segs=1)
    _bevel_box(col_floor, "Rec_LED_R", 3.12, 2.62, 0.12, 0.04, 0.04, 3.08, mats["led_warm"], bevel=0.004, segs=1)
    for sx in [-1.52, -1.38, -1.24, 3.24, 3.38, 3.52]:
        _bevel_box(col_floor, f"Rec_Slat_{sx}", sx, 2.68, 0.0, 0.06, 0.10, 3.28, mats["walnut"], bevel=0.006, segs=1)
    _add_3d_text(col_floor, "Rec_Logo", "TT GROUP", (1.0, 2.60, 2.12), (math.pi * 0.5, 0.0, 0.0), 0.50, 0.042, mats["brass"])
    _add_3d_text(col_floor, "Rec_Sub", "CEO & FOUNDER PENTHOUSE", (1.0, 2.60, 1.58), (math.pi * 0.5, 0.0, 0.0), 0.155, 0.020, mats["walnut_dk"])

    # VIP Boardroom dark Nero Marquina presentation wall + walnut slats + Strategy Screen
    _bevel_box(col_floor, "Board_MarbWall", 5.30, 5.9, 0.0, 0.10, 3.8, 3.15, mats["marquina"], bevel=0.010, segs=2, uv_scale=0.32)
    for sy in [3.30, 3.46, 3.62, 3.78, 8.02, 8.18, 8.34, 8.50]:
        _bevel_box(col_floor, f"Board_Slat_{sy}", 5.32, sy, 0.0, 0.06, 0.07, 3.15, mats["walnut"], bevel=0.005, segs=1)
    _bevel_box(col_floor, "Board_ScrFrm", 5.22, 5.9, 1.08, 0.06, 2.95, 1.62, mats["charcoal"], bevel=0.008, segs=2)
    _uv_panel(col_floor, "Board_Scr", 5.18, 5.9, 1.89, 2.82, 1.50, mats["strategy"], normal_axis='-X')

    # Private Dining nook framed gold gallery art + credenza + sconces
    _bevel_box(col_floor, "Din_ArtFrm", -5.2, 2.82, 1.05, 2.15, 0.06, 1.25, mats["brass"], bevel=0.008, segs=2)
    _uv_panel(col_floor, "Din_Art", -5.2, 2.78, 1.68, 2.02, 1.12, mats["art"], normal_axis='-Y')
    _bevel_box(col_floor, "Din_Cred", -5.2, 2.48, 0.0, 2.25, 0.46, 0.62, mats["walnut"], bevel=0.012, segs=2)

    # Spa Bathroom Calacatta feature wall + floating vanity + glowing mirror + rain shower glass
    _bevel_box(col_floor, "Bath_WallN", 8.65, 3.16, 0.0, 6.0, 0.14, 3.15, mats["calacatta"], bevel=0.010, segs=2, uv_scale=0.35)
    _bevel_box(col_floor, "Bath_Vanity", 8.55, 2.78, 0.38, 1.75, 0.56, 0.42, mats["walnut"], bevel=0.012, segs=2)
    _bevel_box(col_floor, "Bath_VanTop", 8.55, 2.78, 0.80, 1.80, 0.58, 0.05, mats["calacatta"], bevel=0.010, segs=2, uv_scale=0.5)
    _bevel_box(col_floor, "Bath_MirrorLED", 8.55, 3.06, 1.08, 1.48, 0.04, 1.05, mats["led_cool"], bevel=0.004, segs=1)
    _bevel_box(col_floor, "Bath_Mirror", 8.55, 3.03, 1.12, 1.38, 0.04, 0.96, mats["chrome"], bevel=0.006, segs=2)
    _glass_wall(col_floor, "Bath_Shower", 6.9, 0.2, 6.9, 3.1, mats, h=2.45, bays=2)

    # Private Bedroom walnut wardrobe
    _bevel_box(col_floor, "Bed_Wardrobe", 6.12, 7.25, 0.0, 0.64, 2.55, 2.85, mats["walnut_dk"], bevel=0.012, segs=2)

    # Architectural Curtain Walls (real-thickness 0.015m glass)
    _glass_wall(col_floor, "GW_CEOWest", -8.4, 2.9, -8.4, 8.8, mats, h=3.22, bays=4)
    _glass_wall(col_floor, "GW_WestLounge", -8.4, -6.4, -8.4, 2.9, mats, h=3.22, bays=6)
    _glass_wall(col_floor, "GW_SouthMain", -8.4, -6.4, 5.5, -6.4, mats, h=3.22, bays=8)
    _glass_wall(col_floor, "GW_SouthEast", 5.5, -6.4, 11.8, -6.4, mats, h=3.22, bays=4)
    _glass_wall(col_floor, "GW_EastBath", 11.78, -3.4, 11.78, 3.4, mats, h=3.22, bays=4)

    # Wrap-around frameless terrace balustrades
    _glass_wall(col_floor, "Balc_W1", -11.95, 2.9, -11.95, 8.95, mats, h=1.08, bays=4)
    _glass_wall(col_floor, "Balc_W2", -11.95, -8.95, -11.95, -3.1, mats, h=1.08, bays=4)
    _glass_wall(col_floor, "Balc_S", -11.95, -8.95, 11.95, -8.95, mats, h=1.08, bays=12)
    _glass_wall(col_floor, "Balc_E", 11.95, -8.95, 11.95, -6.4, mats, h=1.08, bays=2)

    # Cantilevered Glass-Edge Infinity Pool basin (West edge: X=-12.2..-8.9, Y=-3.0..+2.8)
    _bevel_box(col_floor, "Pool_Deck", -9.2, 0.0, -0.02, 1.4, 6.4, 0.08, mats["teak"], bevel=0.010, segs=2)
    _bevel_box(col_floor, "Pool_Floor", -10.65, -0.1, -0.35, 3.1, 5.8, 0.14, mats["pool_tile"], bevel=0.008, segs=1)
    _bevel_box(col_floor, "Pool_WallN", -10.65, 2.82, -0.35, 3.1, 0.18, 0.72, mats["slab"], bevel=0.012, segs=2)
    _bevel_box(col_floor, "Pool_WallS", -10.65, -3.02, -0.35, 3.1, 0.18, 0.72, mats["slab"], bevel=0.012, segs=2)
    _bevel_box(col_floor, "Pool_WallE", -9.15, -0.1, -0.35, 0.18, 5.8, 0.72, mats["slab"], bevel=0.012, segs=2)
    _bevel_box(col_floor, "Pool_EdgeW", -12.16, -0.1, -0.35, 0.04, 5.7, 0.68, mats["vitrine"], bevel=0.004, segs=1)
    _bevel_box(col_floor, "Pool_Water", -10.65, -0.1, 0.24, 2.95, 5.58, 0.04, mats["pool_water"], bevel=0.004, segs=1)
    # Stainless pool ladder
    for ly in (-2.0, -2.5):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=12, radius1=0.024, radius2=0.024, depth=0.62)
        bmesh.ops.translate(bm, vec=(-9.35, ly, 0.36), verts=bm.verts)
        _link(col_floor, f"Pool_Lad_{ly}", bm, mats["chrome"])
        _bevel_box(col_floor, f"Pool_LTop_{ly}", -9.52, ly, 0.65, 0.34, 0.04, 0.04, mats["chrome"], bevel=0.008, segs=2)

    return col_shell, col_floor
