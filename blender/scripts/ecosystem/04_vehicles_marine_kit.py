"""04_vehicles_marine_kit.py — 6 Marine Vessels, 6 Ground Vehicles, Security Gatehouse & Marina Pier in _Eco_Vehicles."""
import math
import bpy
import bmesh
from mathutils import Matrix


def _link(col, name, bm, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    ob.data.materials.append(mat)
    if smooth:
        mod = ob.modifiers.new("EdgeSplit", type='EDGE_SPLIT')
        mod.split_angle = math.radians(38.0)
    col.objects.link(ob)
    return ob


def _bbox(col, name, cx, cy, z0, sx, sy, sz, mat, bevel=0.04, segs=2, rot_z=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0.0, 0.0, sz * 0.5), verts=bm.verts)
    bw = min(bevel, min(sx, sy, sz) * 0.24)
    if bw > 0.002:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bw, segments=segs, affect='EDGES', clamp_overlap=True)
    if rot_z:
        bmesh.ops.rotate(bm, matrix=Matrix.Rotation(rot_z, 3, 'Z'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(cx, cy, z0), verts=bm.verts)
    return _link(col, name, bm, mat)


def _hull(col, name, length, beam, height, z0, mat, bow_sharp=0.82, shear=0.25):
    """Sculpted tapered boat hull along +X (bow at +X/2, stern at -X/2)."""
    bm = bmesh.new()
    hx, hy = length * 0.5, beam * 0.5
    # Bottom ring (slightly narrower) & top gunwale ring
    pts_bot = [
        (-hx, -hy * 0.72, z0),
        (hx * 0.28, -hy * 0.78, z0),
        (hx * bow_sharp, -hy * 0.16, z0 + height * 0.18),
        (hx, 0.0, z0 + height * 0.35),
        (hx * bow_sharp, hy * 0.16, z0 + height * 0.18),
        (hx * 0.28, hy * 0.78, z0),
        (-hx, hy * 0.72, z0),
    ]
    pts_top = [
        (-hx, -hy * 0.92, z0 + height),
        (hx * 0.32, -hy, z0 + height + shear * 0.4),
        (hx * 0.80, -hy * 0.34, z0 + height + shear * 0.8),
        (hx * 1.04, 0.0, z0 + height + shear),
        (hx * 0.80, hy * 0.34, z0 + height + shear * 0.8),
        (hx * 0.32, hy, z0 + height + shear * 0.4),
        (-hx, hy * 0.92, z0 + height),
    ]
    vb = [bm.verts.new(p) for p in pts_bot]
    vt = [bm.verts.new(p) for p in pts_top]
    n = len(vb)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((vb[i], vb[j], vt[j], vt[i]))
    bm.faces.new(vb[::-1])
    bm.faces.new(vt)
    return _link(col, name, bm, mat)


def _wheel(col, prefix, x, y, r, width, mats):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=18, radius1=r, radius2=r, depth=width)
    bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.pi * 0.5, 3, 'X'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(x, y, r), verts=bm.verts)
    _link(col, f"{prefix}_tire", bm, mats["rubber"])
    bm2 = bmesh.new()
    bmesh.ops.create_cone(bm2, cap_ends=True, cap_tris=False, segments=14, radius1=r * 0.64, radius2=r * 0.64, depth=width + 0.03)
    bmesh.ops.rotate(bm2, matrix=Matrix.Rotation(math.pi * 0.5, 3, 'X'), verts=bm2.verts)
    bmesh.ops.translate(bm2, vec=(x, y, r), verts=bm2.verts)
    _link(col, f"{prefix}_rim", bm2, mats["alloy"])


def _cyl(col, name, cx, cy, z0, r0, h, mat, segs=12):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r0, radius2=r0, depth=h)
    bmesh.ops.translate(bm, vec=(cx, cy, z0 + h * 0.5), verts=bm.verts)
    return _link(col, name, bm, mat)


def build_vehicles_marine_library(scene, mats: dict):
    lib = bpy.data.collections.get("_Eco_Vehicles")
    if lib:
        for c in list(lib.children):
            for o in list(c.objects):
                bpy.data.objects.remove(o, do_unlink=True)
            bpy.data.collections.remove(c, do_unlink=True)
        bpy.data.collections.remove(lib, do_unlink=True)
    lib = bpy.data.collections.new("_Eco_Vehicles")
    scene.collection.children.link(lib)

    # ==================================================================
    # 6 MARINE VESSELS (Pivot at waterline Z = 0.0!)
    # ==================================================================
    # 01_CEO_Superyacht (15.5m tri-deck navy/white/teak + radar mast)
    m1 = bpy.data.collections.new("01_CEO_Superyacht")
    lib.children.link(m1)
    _hull(m1, "SY_Hull", 15.5, 4.1, 1.45, -0.30, mats["hull_navy"], shear=0.35)
    _hull(m1, "SY_Deck1", 14.4, 3.85, 0.20, 1.12, mats["teak"], shear=0.10)
    _bbox(m1, "SY_Cabin1", -0.8, 0.0, 1.28, 9.2, 3.35, 1.25, mats["hull_white"], bevel=0.16, segs=2)
    _bbox(m1, "SY_Win1", -0.5, 0.0, 1.52, 8.2, 3.42, 0.65, mats["glass_tint"], bevel=0.06, segs=1)
    _bbox(m1, "SY_Cabin2", -1.4, 0.0, 2.52, 6.2, 2.65, 1.08, mats["hull_white"], bevel=0.14, segs=2)
    _bbox(m1, "SY_Win2", -1.1, 0.0, 2.74, 5.4, 2.72, 0.56, mats["glass_tint"], bevel=0.05, segs=1)
    _bbox(m1, "SY_Fly", -1.8, 0.0, 3.60, 4.8, 2.15, 0.14, mats["hull_white"], bevel=0.04, segs=2)
    _cyl(m1, "SY_Mast", -1.9, 0.0, 3.74, 0.09, 1.65, mats["hull_white"], segs=10)
    _bbox(m1, "SY_Radar", -1.9, 0.0, 5.05, 0.35, 1.25, 0.14, mats["hull_white"], bevel=0.03, segs=1)
    _bbox(m1, "SY_BowPad", 4.6, 0.0, 1.32, 2.4, 1.8, 0.18, mats["hull_white"], bevel=0.06, segs=2)
    _bbox(m1, "SY_Glow", -0.6, 0.0, 1.26, 9.6, 3.45, 0.04, mats["light_warm"], bevel=0.01, segs=1)

    # 02_VIP_Sport_Cruiser (11.8m champagne/white express cruiser)
    m2 = bpy.data.collections.new("02_VIP_Sport_Cruiser")
    lib.children.link(m2)
    _hull(m2, "SC_Hull", 11.8, 3.3, 1.15, -0.25, mats["hull_champ"], shear=0.22)
    _hull(m2, "SC_Deck", 11.2, 3.1, 0.16, 0.88, mats["teak"], shear=0.08)
    _bbox(m2, "SC_Cab", -0.6, 0.0, 1.02, 6.2, 2.65, 0.92, mats["hull_white"], bevel=0.18, segs=2)
    _bbox(m2, "SC_Wind", 0.9, 0.0, 1.18, 3.2, 2.72, 0.62, mats["glass_tint"], bevel=0.08, segs=2)
    _bbox(m2, "SC_Roof", -1.0, 0.0, 1.94, 4.4, 2.30, 0.12, mats["hull_white"], bevel=0.04, segs=2)
    _bbox(m2, "SC_SunPad", 3.6, 0.0, 1.04, 2.1, 1.55, 0.16, mats["cognac"], bevel=0.05, segs=2)

    # 03_Electric_Water_Taxi (10.5m solar catamaran)
    m3 = bpy.data.collections.new("03_Electric_Water_Taxi")
    lib.children.link(m3)
    for sy in (-1.35, 1.35):
        _hull(m3, f"WT_Hull{sy}", 10.5, 0.95, 0.95, -0.22, mats["hull_navy"], bow_sharp=0.90, shear=0.10)
    _bbox(m3, "WT_Deck", 0.0, 0.0, 0.72, 9.6, 3.75, 0.22, mats["hull_white"], bevel=0.08, segs=2)
    _bbox(m3, "WT_Cab", 0.0, 0.0, 0.94, 8.2, 3.35, 1.72, mats["hull_white"], bevel=0.22, segs=2)
    _bbox(m3, "WT_Glass", 0.3, 0.0, 1.16, 7.2, 3.42, 1.18, mats["glass_tint"], bevel=0.10, segs=2)
    _bbox(m3, "WT_Solar", -0.2, 0.0, 2.66, 6.4, 2.95, 0.08, mats["solar_panel"], bevel=0.02, segs=1)

    # 04_Luxury_Tender_Boat (7.2m Riva teak runabout)
    m4 = bpy.data.collections.new("04_Luxury_Tender_Boat")
    lib.children.link(m4)
    _hull(m4, "TD_Hull", 7.2, 2.35, 0.92, -0.20, mats["hull_white"], shear=0.18)
    _hull(m4, "TD_Teak", 6.8, 2.15, 0.14, 0.70, mats["teak"], shear=0.06)
    _bbox(m4, "TD_Seats", -0.8, 0.0, 0.68, 3.2, 1.65, 0.42, mats["cognac"], bevel=0.08, segs=2)
    _bbox(m4, "TD_Wind", 0.85, 0.0, 0.84, 0.95, 1.92, 0.50, mats["glass_tint"], bevel=0.05, segs=2)

    # 05_Marina_Patrol_Boat (6.8m RIB with T-top & lightbar)
    m5 = bpy.data.collections.new("05_Marina_Patrol_Boat")
    lib.children.link(m5)
    _hull(m5, "PB_Hull", 6.8, 2.55, 0.78, -0.18, mats["hull_rib"], bow_sharp=0.84, shear=0.14)
    _bbox(m5, "PB_Deck", -0.2, 0.0, 0.56, 5.2, 1.75, 0.14, mats["hull_white"], bevel=0.04, segs=1)
    _bbox(m5, "PB_Con", 0.1, 0.0, 0.70, 1.3, 1.05, 1.05, mats["hull_white"], bevel=0.08, segs=2)
    _bbox(m5, "PB_TTop", -0.2, 0.0, 2.35, 2.3, 1.75, 0.10, mats["mullion"], bevel=0.04, segs=2)
    for px in (-0.95, 0.55):
        for py in (-0.72, 0.72):
            _cyl(m5, f"PB_Post{px}_{py}", px, py, 0.70, 0.035, 1.65, mats["mullion"], segs=8)
    _bbox(m5, "PB_LightB", 0.1, -0.35, 2.46, 0.28, 0.52, 0.14, mats["light_blue"], bevel=0.03, segs=1)
    _bbox(m5, "PB_LightR", 0.1, 0.35, 2.46, 0.28, 0.52, 0.14, mats["light_red"], bevel=0.03, segs=1)
    for oy in (-0.42, 0.42):
        _bbox(m5, f"PB_Eng{oy}", -3.55, oy, 0.38, 0.55, 0.36, 0.82, mats["mullion"], bevel=0.06, segs=2)

    # 06_JetSki_And_Buoy
    m6 = bpy.data.collections.new("06_JetSki_And_Buoy")
    lib.children.link(m6)
    _hull(m6, "JS_Hull", 3.1, 1.12, 0.48, -0.08, mats["hull_teal"], bow_sharp=0.80, shear=0.14)
    _bbox(m6, "JS_Top", -0.1, 0.0, 0.38, 2.2, 0.82, 0.34, mats["hull_white"], bevel=0.10, segs=2)
    _bbox(m6, "JS_Seat", -0.35, 0.0, 0.68, 1.25, 0.42, 0.22, mats["rubber"], bevel=0.06, segs=2)
    _bbox(m6, "JS_Dock", -0.4, -1.85, 0.0, 3.8, 1.45, 0.24, mats["teak"], bevel=0.04, segs=1)
    _cyl(m6, "JS_BuoyBase", 2.2, 1.35, -0.12, 0.36, 0.36, mats["buoy_orange"], segs=14)
    bm_b = bmesh.new()
    bmesh.ops.create_cone(bm_b, cap_ends=True, cap_tris=False, segments=14, radius1=0.32, radius2=0.08, depth=0.62)
    bmesh.ops.translate(bm_b, vec=(2.2, 1.35, 0.52), verts=bm_b.verts)
    _link(m6, "JS_BuoyTop", bm_b, mats["buoy_orange"])

    # ==================================================================
    # 6 GROUND VEHICLES (Tires grounded strictly at Z = 0.0!)
    # ==================================================================
    def _add_wheels(col, prefix, wx, wy, r, w):
        for sx in (-wx, wx):
            for sy in (-wy, wy):
                _wheel(col, f"{prefix}_{sx}_{sy}", sx, sy, r, w, mats)

    # 01_CEO_Luxury_Sedan (midnight navy fastback)
    v1 = bpy.data.collections.new("01_CEO_Luxury_Sedan")
    lib.children.link(v1)
    _add_wheels(v1, "Sed", 1.46, 0.88, 0.34, 0.24)
    _bbox(v1, "Sed_Body", 0.0, 0.0, 0.26, 4.88, 1.92, 0.62, mats["car_navy"], bevel=0.14, segs=2)
    _bbox(v1, "Sed_Cab", -0.25, 0.0, 0.84, 2.55, 1.66, 0.56, mats["glass_tint"], bevel=0.18, segs=2)
    _bbox(v1, "Sed_Roof", -0.25, 0.0, 1.34, 1.95, 1.54, 0.08, mats["car_navy"], bevel=0.03, segs=1)
    _bbox(v1, "Sed_HL", 2.43, 0.0, 0.58, 0.08, 1.56, 0.12, mats["light_white"], bevel=0.02, segs=1)
    _bbox(v1, "Sed_TL", -2.43, 0.0, 0.64, 0.08, 1.62, 0.10, mats["light_red"], bevel=0.02, segs=1)

    # 02_VIP_Executive_SUV (liquid silver)
    v2 = bpy.data.collections.new("02_VIP_Executive_SUV")
    lib.children.link(v2)
    _add_wheels(v2, "SUV", 1.48, 0.94, 0.40, 0.27)
    _bbox(v2, "SUV_Body", 0.0, 0.0, 0.32, 4.95, 2.02, 0.78, mats["car_silver"], bevel=0.14, segs=2)
    _bbox(v2, "SUV_Cab", -0.45, 0.0, 1.06, 3.05, 1.78, 0.72, mats["glass_tint"], bevel=0.14, segs=2)
    _bbox(v2, "SUV_Roof", -0.45, 0.0, 1.72, 2.85, 1.70, 0.09, mats["car_silver"], bevel=0.03, segs=1)
    _bbox(v2, "SUV_HL", 2.47, 0.0, 0.74, 0.08, 1.68, 0.14, mats["light_white"], bevel=0.02, segs=1)
    _bbox(v2, "SUV_TL", -2.47, 0.0, 0.84, 0.08, 1.74, 0.12, mats["light_red"], bevel=0.02, segs=1)

    # 03_Security_Patrol_Cart (white/navy electric cart + blue roof lightbar)
    v3 = bpy.data.collections.new("03_Security_Patrol_Cart")
    lib.children.link(v3)
    _add_wheels(v3, "Cart", 0.92, 0.62, 0.24, 0.18)
    _bbox(v3, "Cart_Base", 0.0, 0.0, 0.22, 2.75, 1.32, 0.48, mats["car_navy"], bevel=0.08, segs=2)
    _bbox(v3, "Cart_Hood", 0.95, 0.0, 0.68, 0.82, 1.24, 0.34, mats["car_white"], bevel=0.08, segs=2)
    _bbox(v3, "Cart_Seat", -0.15, 0.0, 0.70, 1.12, 1.16, 0.32, mats["rubber"], bevel=0.06, segs=2)
    _bbox(v3, "Cart_Roof", -0.15, 0.0, 1.88, 2.05, 1.30, 0.09, mats["car_white"], bevel=0.04, segs=2)
    for px in (-1.02, 0.72):
        for py in (-0.56, 0.56):
            _cyl(v3, f"Cart_P{px}_{py}", px, py, 0.70, 0.032, 1.18, mats["mullion"], segs=8)
    _bbox(v3, "Cart_Light", 0.1, 0.0, 1.98, 0.24, 0.78, 0.12, mats["light_blue"], bevel=0.03, segs=1)

    # 04_Campus_Ambulance (white Sprinter van + teal stripe + glowing medical cross!)
    v4 = bpy.data.collections.new("04_Campus_Ambulance")
    lib.children.link(v4)
    _add_wheels(v4, "Amb", 1.82, 0.96, 0.40, 0.26)
    _bbox(v4, "Amb_Box", -0.65, 0.0, 0.34, 4.35, 2.12, 2.28, mats["car_white"], bevel=0.14, segs=2)
    _bbox(v4, "Amb_Cab", 2.08, 0.0, 0.34, 1.48, 2.02, 1.65, mats["car_white"], bevel=0.18, segs=2)
    _bbox(v4, "Amb_Wind", 2.28, 0.0, 1.24, 0.92, 1.86, 0.66, mats["glass_tint"], bevel=0.08, segs=2)
    # Teal medical stripe & glowing cross on both sides
    _bbox(v4, "Amb_Stripe", -0.65, 0.0, 1.02, 4.40, 2.16, 0.22, mats["amb_teal"], bevel=0.01, segs=1)
    for side in (-1, 1):
        _bbox(v4, f"Amb_CrH{side}", -0.75, side * 1.08, 1.72, 0.72, 0.04, 0.22, mats["amb_glow"], bevel=0.01, segs=1)
        _bbox(v4, f"Amb_CrV{side}", -0.75, side * 1.08, 1.47, 0.22, 0.04, 0.72, mats["amb_glow"], bevel=0.01, segs=1)
    _bbox(v4, "Amb_BarF", 1.65, 0.0, 2.64, 0.28, 1.38, 0.14, mats["light_blue"], bevel=0.03, segs=1)
    _bbox(v4, "Amb_BarR", -2.55, 0.0, 2.64, 0.24, 1.18, 0.14, mats["light_blue"], bevel=0.03, segs=1)
    _bbox(v4, "Amb_HL", 2.82, 0.0, 0.74, 0.08, 1.68, 0.14, mats["light_white"], bevel=0.02, segs=1)

    # 05_Staff_EV_Compact (pearl white compact hatch)
    v5 = bpy.data.collections.new("05_Staff_EV_Compact")
    lib.children.link(v5)
    _add_wheels(v5, "EV", 1.28, 0.84, 0.33, 0.22)
    _bbox(v5, "EV_Body", 0.0, 0.0, 0.26, 4.18, 1.82, 0.62, mats["car_white"], bevel=0.14, segs=2)
    _bbox(v5, "EV_Cab", -0.25, 0.0, 0.84, 2.45, 1.60, 0.62, mats["glass_tint"], bevel=0.16, segs=2)
    _bbox(v5, "EV_Roof", -0.25, 0.0, 1.40, 2.10, 1.50, 0.08, mats["car_white"], bevel=0.04, segs=1)
    _bbox(v5, "EV_HL", 2.08, 0.0, 0.62, 0.07, 1.48, 0.10, mats["light_white"], bevel=0.02, segs=1)

    # 06_Campus_Shuttle_EV (autonomous rounded white/glass pod)
    v6 = bpy.data.collections.new("06_Campus_Shuttle_EV")
    lib.children.link(v6)
    _add_wheels(v6, "Shu", 1.58, 0.94, 0.36, 0.24)
    _bbox(v6, "Shu_Base", 0.0, 0.0, 0.26, 4.75, 2.08, 0.56, mats["car_navy"], bevel=0.16, segs=2)
    _bbox(v6, "Shu_Body", 0.0, 0.0, 0.72, 4.65, 2.06, 1.86, mats["car_white"], bevel=0.34, segs=3)
    _bbox(v6, "Shu_Glass", 0.0, 0.0, 0.94, 4.25, 2.12, 1.32, mats["glass_tint"], bevel=0.18, segs=2)
    _bbox(v6, "Shu_Lidar", 0.0, 0.0, 2.58, 0.52, 0.52, 0.16, mats["car_white"], bevel=0.06, segs=2)
    _bbox(v6, "Shu_HL", 2.34, 0.0, 0.72, 0.08, 1.52, 0.12, mats["light_white"], bevel=0.02, segs=1)

    # ==================================================================
    # Campus Gatehouse Pro & Marina Finger Pier Pro
    # ==================================================================
    gh = bpy.data.collections.new("Gatehouse_Security_Pro")
    lib.children.link(gh)
    _bbox(gh, "GH_Plinth", 0.0, 0.0, 0.0, 4.2, 2.6, 0.14, mats["mullion"], bevel=0.02, segs=1)
    _bbox(gh, "GH_Cabin", -0.5, 0.0, 0.14, 2.6, 2.0, 2.55, mats["glass_gate"], bevel=0.04, segs=1)
    _bbox(gh, "GH_Frame", -0.5, 0.0, 0.14, 2.66, 2.06, 0.85, mats["mullion"], bevel=0.04, segs=2)
    _bbox(gh, "GH_Canopy", 0.0, 0.0, 2.68, 5.2, 3.2, 0.24, mats["mullion"], bevel=0.05, segs=2)
    _bbox(gh, "GH_LED", 0.0, 0.0, 2.64, 4.8, 2.8, 0.04, mats["light_warm"], bevel=0.01, segs=1)
    _bbox(gh, "GH_BarrierPost", 2.2, 0.0, 0.0, 0.34, 0.34, 1.12, mats["brass"], bevel=0.03, segs=2)
    _bbox(gh, "GH_BarrierArm", 2.2, -1.85, 0.96, 0.08, 3.6, 0.10, mats["buoy_orange"], bevel=0.01, segs=1)

    pr = bpy.data.collections.new("Marina_Pier_Pro")
    lib.children.link(pr)
    _bbox(pr, "Pier_Deck", 0.0, 0.0, 0.0, 1.65, 8.2, 0.24, mats["teak"], bevel=0.03, segs=2)
    for py in (-3.6, -1.2, 1.2, 3.6):
        _cyl(pr, f"Pier_PileL{py}", -0.72, py, -1.2, 0.14, 1.55, mats["mullion"], segs=10)
        _cyl(pr, f"Pier_PileR{py}", 0.72, py, -1.2, 0.14, 1.55, mats["mullion"], segs=10)
    for py in (-2.8, 2.8):
        _cyl(pr, f"Pier_Bol{py}", 0.0, py, 0.24, 0.07, 0.72, mats["mullion"], segs=10)
        _cyl(pr, f"Pier_Glow{py}", 0.0, py, 0.88, 0.072, 0.12, mats["light_warm"], segs=10)

    lib.hide_viewport = True
    lib.hide_render = True
    return lib
