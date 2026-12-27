"""city_03_assets_hanoi_street.py — Kit 02: 9 Hanoi Indochine Street, Trà Đá & Foliage assets in _Asset_Library_City."""
import math
import bpy
import bmesh
from city_01_materials import (
    ensure_collection,
    make_beveled_box,
    make_cylinder,
    make_sphere,
    make_beam,
    make_flag_cloth,
    _finish_mesh,
)


def _fresh_asset_col(lib_col, name: str):
    old = bpy.data.collections.get(name)
    if old is not None:
        for ob in list(old.objects):
            me = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if me and me.users == 0 and isinstance(me, bpy.types.Mesh):
                bpy.data.meshes.remove(me)
        bpy.data.collections.remove(old)
    return ensure_collection(name, lib_col)


def build_10_hanoi_shophouse_a(lib_col, m):
    col = _fresh_asset_col(lib_col, "10_Hanoi_Shophouse_A")
    w, d, h = 6.4, 10.6, 10.8
    # Main ochre-yellow Indochine mass
    make_beveled_box("SHA_Body", col, (w, d, h), (0, 0, h * 0.5), m["hanoi_yellow"], bevel=0.06)
    # Cream horizontal cornice bands & front pilasters
    for cz in (3.85, 7.35, 10.72):
        make_beveled_box(f"SHA_Cornice_{cz}", col, (w + 0.34, d + 0.24, 0.26), (0, 0, cz), m["hanoi_cream"], bevel=0.03)
    for px in (-w * 0.46, w * 0.46):
        make_beveled_box(f"SHA_Pilaster_{px}", col, (0.36, 0.24, h), (px, -d * 0.5 - 0.06, h * 0.5), m["hanoi_cream"], bevel=0.02)
    # Ground shopfront dark wood doors + warm interior glow + striped awning
    make_beveled_box("SHA_ShopGlow", col, (w - 1.2, 0.16, 2.85), (0, -d * 0.5 - 0.02, 1.48), m["window_warm"], bevel=0.02)
    make_beveled_box("SHA_ShopDoorF", col, (w - 0.8, 0.22, 3.05), (0, -d * 0.5 - 0.08, 1.56), m["hanoi_wood"], bevel=0.02)
    make_beveled_box("SHA_Awning", col, (w - 0.3, 1.65, 0.14), (0, -d * 0.5 - 0.82, 3.32), m["awning_stripe"], bevel=0.02, rot_xyz=(0.34, 0, 0))
    # Upper floors French louvered green shutters + wrought iron balconies
    for fz in (5.35, 8.85):
        for wx in (-1.55, 1.55):
            make_beveled_box(f"SHA_WinFrame_{fz}_{wx}", col, (1.42, 0.18, 2.05), (wx, -d * 0.5 - 0.05, fz), m["hanoi_cream"], bevel=0.02)
            make_beveled_box(f"SHA_Shutter_{fz}_{wx}", col, (1.18, 0.12, 1.82), (wx, -d * 0.5 - 0.10, fz), m["hanoi_shutter"], bevel=0.015)
        make_beveled_box(f"SHA_BalcSlab_{fz}", col, (w - 0.6, 0.92, 0.18), (0, -d * 0.5 - 0.46, fz - 1.05), m["hanoi_cream"], bevel=0.02)
        make_beveled_box(f"SHA_BalcRail_{fz}", col, (w - 0.68, 0.08, 0.88), (0, -d * 0.5 - 0.88, fz - 0.52), m["iron"], bevel=0.01)
    # Pitched terracotta tile roof
    bm = bmesh.new()
    hw, hd = w * 0.52, d * 0.51
    z0, z1 = h, h + 2.45
    v = [
        bm.verts.new((-hw, -hd, z0)), bm.verts.new((hw, -hd, z0)),
        bm.verts.new((hw, hd, z0)), bm.verts.new((-hw, hd, z0)),
        bm.verts.new((-hw, 0.0, z1)), bm.verts.new((hw, 0.0, z1)),
    ]
    bm.faces.new((v[0], v[1], v[5], v[4]))
    bm.faces.new((v[2], v[3], v[4], v[5]))
    bm.faces.new((v[3], v[0], v[4]))
    bm.faces.new((v[1], v[2], v[5]))
    _finish_mesh(bm, "SHA_Roof", col, m["hanoi_terracotta"], smooth=False)
    # Front angled Vietnamese flag
    make_beam("SHA_FlagPole", col, (w * 0.34, -d * 0.5 - 0.08, 4.9), (w * 0.34, -d * 0.5 - 1.45, 6.2), 0.035, m["steel"])
    make_flag_cloth("SHA_VNFlag", col, (w * 0.34, -d * 0.5 - 1.05, 5.75), 1.2, 0.8, m["flag"], rot_z=-math.pi * 0.5)
    return col


def build_11_hanoi_cafe_corner_b(lib_col, m):
    col = _fresh_asset_col(lib_col, "11_Hanoi_Cafe_Corner_B")
    w, d, h = 10.6, 10.6, 10.2
    make_beveled_box("CCB_Body", col, (w, d, h), (0, 0, h * 0.5), m["hanoi_gold_alt"], bevel=0.35, segments=3)
    for cz in (3.8, 7.1, 10.1):
        make_beveled_box(f"CCB_Cornice_{cz}", col, (w + 0.4, d + 0.4, 0.32), (0, 0, cz), m["hanoi_cream"], bevel=0.04)
    # Rooftop parapet balustrade
    make_beveled_box("CCB_Parapet", col, (w + 0.15, d + 0.15, 0.95), (0, 0, h + 0.48), m["hanoi_cream"], bevel=0.05)
    make_beveled_box("CCB_InnerRoof", col, (w - 0.9, d - 0.9, 0.28), (0, 0, h + 0.15), m["hanoi_terracotta"], bevel=0.04)
    # Ground-floor arched cafe windows + red/cream awnings on BOTH visible facades (-Y and +X)
    for wx in (-2.9, 0.0, 2.9):
        make_beveled_box(f"CCB_GlowY_{wx}", col, (1.85, 0.20, 2.75), (wx, -d * 0.5 - 0.04, 1.48), m["window_warm"], bevel=0.04)
        make_beveled_box(f"CCB_Win2Y_{wx}", col, (1.55, 0.16, 1.95), (wx, -d * 0.5 - 0.06, 5.45), m["hanoi_shutter"], bevel=0.03)
        make_beveled_box(f"CCB_Win3Y_{wx}", col, (1.55, 0.16, 1.95), (wx, -d * 0.5 - 0.06, 8.65), m["hanoi_shutter"], bevel=0.03)
    for wy in (-2.9, 0.0, 2.9):
        make_beveled_box(f"CCB_GlowX_{wy}", col, (0.20, 1.85, 2.75), (w * 0.5 + 0.04, wy, 1.48), m["window_warm"], bevel=0.04)
        make_beveled_box(f"CCB_Win2X_{wy}", col, (0.16, 1.55, 1.95), (w * 0.5 + 0.06, wy, 5.45), m["hanoi_shutter"], bevel=0.03)
        make_beveled_box(f"CCB_Win3X_{wy}", col, (0.16, 1.55, 1.95), (w * 0.5 + 0.06, wy, 8.65), m["hanoi_shutter"], bevel=0.03)
    make_beveled_box("CCB_AwningY", col, (w - 0.6, 1.85, 0.14), (0, -d * 0.5 - 0.90, 3.28), m["awning_red"], bevel=0.02, rot_xyz=(0.35, 0, 0))
    make_beveled_box("CCB_AwningX", col, (1.85, d - 0.6, 0.14), (w * 0.5 + 0.90, 0, 3.28), m["awning_stripe"], bevel=0.02, rot_xyz=(0, 0.35, 0))
    # Prominent corner VN flag
    make_beam("CCB_FlagPole", col, (w * 0.42, -d * 0.42, 6.2), (w * 0.58, -d * 0.58, 7.6), 0.04, m["steel"])
    make_flag_cloth("CCB_VNFlag", col, (w * 0.52, -d * 0.52, 7.15), 1.5, 1.0, m["flag"], rot_z=-math.pi * 0.25)
    return col


def build_12_trada_viahe_set(lib_col, m):
    col = _fresh_asset_col(lib_col, "12_TraDa_ViaHe_Set")
    # Market umbrella
    make_cylinder("TD_Pole", col, 0.035, 0.032, 2.45, (0, 0, 1.22), m["steel"], segs=8)
    make_cylinder("TD_Umbrella", col, 1.58, 0.08, 0.52, (0, 0, 2.38), m["fabric_cream"], segs=12)
    # Low Hanoi blue plastic table
    make_beveled_box("TD_TableTop", col, (0.76, 0.54, 0.05), (0, 0, 0.52), m["plastic_blue"], bevel=0.015)
    for tx in (-0.32, 0.32):
        for ty in (-0.22, 0.22):
            make_beveled_box(f"TD_TLeg_{tx}_{ty}", col, (0.045, 0.045, 0.50), (tx, ty, 0.25), m["plastic_blue"], bevel=0.008)
    # Iced tea pitcher, glasses & thermos
    make_cylinder("TD_Pitcher", col, 0.075, 0.065, 0.20, (-0.12, 0.02, 0.65), m["tea_amber"], segs=12)
    for gx, gy in ((0.14, 0.10), (0.18, -0.09), (-0.02, -0.14)):
        make_cylinder(f"TD_Glass_{gx}", col, 0.032, 0.028, 0.09, (gx, gy, 0.59), m["tea_amber"], segs=10)
    make_cylinder("TD_Thermos", col, 0.09, 0.08, 0.36, (0.48, 0.36, 0.18), m["hanoi_shutter"], segs=12)
    # 4 iconic low red & blue plastic stools
    for idx, (sx, sy, smat) in enumerate([
        (-0.68, -0.45, m["plastic_blue"]),
        (0.68, -0.42, m["plastic_red"]),
        (-0.62, 0.48, m["plastic_red"]),
        (0.64, 0.46, m["plastic_blue"]),
    ]):
        make_beveled_box(f"TD_Stool_{idx}", col, (0.30, 0.30, 0.045), (sx, sy, 0.28), smat, bevel=0.012)
        for lx in (-0.11, 0.11):
            for ly in (-0.11, 0.11):
                make_beveled_box(f"TD_SLeg_{idx}_{lx}_{ly}", col, (0.035, 0.035, 0.27), (sx + lx, sy + ly, 0.135), smat, bevel=0.005)
    return col


def build_13_banhmi_pho_cart(lib_col, m):
    col = _fresh_asset_col(lib_col, "13_BanhMi_Pho_Cart")
    # Caster wheels
    for wx in (-0.82, 0.82):
        for wy in (-0.36, 0.36):
            make_cylinder(f"PC_Whl_{wx}_{wy}", col, 0.11, 0.11, 0.08, (wx, wy, 0.11), m["iron"], segs=12, rot_xyz=(math.pi / 2, 0, 0))
    # Stainless steel body + glass display cabinet
    make_beveled_box("PC_Body", col, (1.95, 0.88, 0.82), (0, 0, 0.62), m["steel"], bevel=0.03)
    make_beveled_box("PC_Case", col, (1.12, 0.78, 0.72), (-0.35, 0, 1.38), m["glass_arch"], bevel=0.015)
    # Broth pot ("Nồi phở")
    make_cylinder("PC_PhoPot", col, 0.26, 0.26, 0.42, (0.56, 0, 1.24), m["steel"], segs=16)
    make_cylinder("PC_PhoBroth", col, 0.23, 0.23, 0.04, (0.56, 0, 1.44), m["tea_amber"], segs=14)
    # Canopy posts & warm illuminated signboard
    for px in (-0.90, 0.90):
        for py in (-0.40, 0.40):
            make_cylinder(f"PC_Post_{px}_{py}", col, 0.025, 0.025, 1.05, (px, py, 1.56), m["steel"], segs=8)
    make_beveled_box("PC_SignBox", col, (2.05, 0.92, 0.38), (0, 0, 2.15), m["pho_glow"], bevel=0.03)
    make_beveled_box("PC_Roof", col, (2.18, 1.06, 0.08), (0, 0, 2.38), m["vermilion"], bevel=0.02)
    return col


def build_14_vn_flag_lamppost(lib_col, m):
    col = _fresh_asset_col(lib_col, "14_VN_Flag_LampPost")
    make_cylinder("FL_Base", col, 0.28, 0.18, 0.65, (0, 0, 0.32), m["lamp_green"], segs=12)
    make_cylinder("FL_Pole", col, 0.11, 0.065, 5.4, (0, 0, 3.25), m["lamp_green"], segs=12)
    make_cylinder("FL_Head", col, 0.36, 0.12, 0.48, (0, 0, 6.22), m["lamp_green"], segs=8)
    make_sphere("FL_Bulb", col, 0.18, (0, 0, 5.98), m["warm_bulb"], segs=10, rings=8)
    # Twin V-angled Vietnamese flags
    for sx in (-1, 1):
        make_beam(f"FL_Arm_{sx}", col, (0, 0, 3.55), (sx * 0.85, 0, 4.65), 0.028, m["steel"])
        rot_z = 0.0 if sx > 0 else math.pi
        make_flag_cloth(f"FL_Flag_{sx}", col, (sx * 0.16, 0.0, 4.02), 1.14, 0.76, m["flag"], rot_z=rot_z, rot_y=-0.22 if sx > 0 else 0.22)
    return col


def build_15_festive_flag_string(lib_col, m):
    col = _fresh_asset_col(lib_col, "15_Festive_Flag_String")
    span = 16.0
    for sx in (-1, 1):
        make_cylinder(f"FS_Pole_{sx}", col, 0.11, 0.08, 6.2, (sx * span * 0.5, 0, 3.1), m["concrete_dark"], segs=10)
    n = 11
    for i in range(n):
        t0 = i / n
        t1 = (i + 1) / n
        x0 = -span * 0.5 + t0 * span
        x1 = -span * 0.5 + t1 * span
        z0 = 5.95 - 0.95 * math.sin(t0 * math.pi)
        z1 = 5.95 - 0.95 * math.sin(t1 * math.pi)
        make_beam(f"FS_Wire_{i}", col, (x0, 0, z0), (x1, 0, z1), 0.018, m["iron"])
        tm = (t0 + t1) * 0.5
        xm = (x0 + x1) * 0.5
        zm = 5.95 - 0.95 * math.sin(tm * math.pi)
        make_flag_cloth(f"FS_MiniFlag_{i}", col, (xm - 0.27, 0, zm - 0.22), 0.54, 0.36, m["flag"])
        make_sphere(f"FS_Bulb_{i}", col, 0.085, (xm, 0, zm - 0.52), m["warm_bulb"], segs=8, rings=6)
    return col


def build_16_vn_scooter_fleet(lib_col, m):
    col = _fresh_asset_col(lib_col, "16_VN_Scooter_Fleet")
    specs = [(-1.05, m["scooter_white"]), (0.0, m["scooter_navy"]), (1.05, m["scooter_mint"])]
    for idx, (ox, body_mat) in enumerate(specs):
        # Twin wheels
        for wy in (-0.62, 0.62):
            make_cylinder(f"SC_Whl_{idx}_{wy}", col, 0.24, 0.24, 0.11, (ox, wy, 0.24), m["iron"], segs=14, rot_xyz=(0, math.pi / 2, 0))
            make_cylinder(f"SC_Hub_{idx}_{wy}", col, 0.11, 0.11, 0.13, (ox, wy, 0.24), m["steel"], segs=12, rot_xyz=(0, math.pi / 2, 0))
        # Floorboard + rear body + curved front apron + seat + handlebar
        make_beveled_box(f"SC_Floor_{idx}", col, (0.42, 0.72, 0.10), (ox, 0.02, 0.28), m["iron"], bevel=0.02)
        make_beveled_box(f"SC_Rear_{idx}", col, (0.46, 0.88, 0.44), (ox, -0.34, 0.56), body_mat, bevel=0.10, segments=2)
        make_beveled_box(f"SC_Seat_{idx}", col, (0.38, 0.76, 0.14), (ox, -0.26, 0.82), m["hanoi_wood"], bevel=0.05)
        make_beveled_box(f"SC_Apron_{idx}", col, (0.42, 0.34, 0.78), (ox, 0.44, 0.66), body_mat, bevel=0.09, rot_xyz=(-0.22, 0, 0))
        make_beveled_box(f"SC_Bar_{idx}", col, (0.72, 0.10, 0.08), (ox, 0.38, 1.12), m["iron"], bevel=0.02)
        make_sphere(f"SC_Light_{idx}", col, 0.09, (ox, 0.52, 1.05), m["warm_bulb"], segs=10, rings=8)
    return col


def _build_single_tree(lib_col, name: str, leaf_mat, m, height=8.2, crown_r=3.4):
    col = _fresh_asset_col(lib_col, name)
    make_beveled_box(f"{name}_Pit", col, (1.85, 1.85, 0.22), (0, 0, 0.11), m["granite_light"], bevel=0.04)
    make_cylinder(f"{name}_Trunk", col, 0.28, 0.16, height * 0.52, (0, 0, height * 0.26), m["bark"], segs=10)
    # Multi-cluster lush organic crown
    offsets = [
        (0.0, 0.0, height * 0.66, crown_r * 0.92, 0.72),
        (-crown_r * 0.42, -crown_r * 0.24, height * 0.58, crown_r * 0.68, 0.64),
        (crown_r * 0.44, -crown_r * 0.20, height * 0.60, crown_r * 0.70, 0.65),
        (-crown_r * 0.18, crown_r * 0.42, height * 0.62, crown_r * 0.66, 0.62),
        (crown_r * 0.25, crown_r * 0.38, height * 0.72, crown_r * 0.58, 0.68),
    ]
    for i, (ox, oy, oz, r, sz) in enumerate(offsets):
        make_sphere(f"{name}_Leaf_{i}", col, r, (ox, oy, oz), leaf_mat, segs=12, rings=8, scale_xyz=(1.05, 1.0, sz))
    return col


def build_17_hanoi_street_trees(lib_col, m):
    t1 = _build_single_tree(lib_col, "17a_Tree_Xacu", m["leaf_xacu"], m, height=9.2, crown_r=3.6)
    t2 = _build_single_tree(lib_col, "17b_Tree_Phuong", m["leaf_phuong"], m, height=8.2, crown_r=3.3)
    t3 = _build_single_tree(lib_col, "17c_Tree_BangLang", m["leaf_banglang"], m, height=7.6, crown_r=2.9)
    # Combined catalog showcase sub-collection `17_Hanoi_Street_Trees`
    combo = _fresh_asset_col(lib_col, "17_Hanoi_Street_Trees")
    for name, src, ox in [("Xacu", t1, -4.5), ("Phuong", t2, 0.0), ("BangLang", t3, 4.5)]:
        emp = bpy.data.objects.new(f"Combo_{name}", None)
        emp.instance_type = "COLLECTION"
        emp.instance_collection = src
        emp.location = (ox, 0, 0)
        combo.objects.link(emp)
    return [combo, t1, t2, t3]


def build_18_sidewalk_kiosk_props(lib_col, m):
    col = _fresh_asset_col(lib_col, "18_Sidewalk_Kiosk_Props")
    # Green recycling bin
    make_beveled_box("SK_Bin", col, (0.52, 0.48, 0.92), (-1.75, 0, 0.46), m["bin_green"], bevel=0.05)
    # 2 ceramic planters
    for px, r in ((-1.02, 0.34), (-0.42, 0.28)):
        make_cylinder(f"SK_Pot_{px}", col, r * 0.72, r, 0.62, (px, 0, 0.31), m["ceramic_teal"], segs=12)
        make_sphere(f"SK_Plant_{px}", col, r * 1.15, (px, 0, 0.88), m["leaf_xacu"], segs=10, rings=7, scale_xyz=(1, 1, 0.9))
    # Park bench
    make_beveled_box("SK_BenchSeat", col, (1.75, 0.52, 0.08), (0.65, 0, 0.48), m["timber"], bevel=0.02)
    make_beveled_box("SK_BenchBack", col, (1.75, 0.08, 0.44), (0.65, 0.24, 0.76), m["timber"], bevel=0.02)
    for lx in (-0.08, 1.38):
        make_beveled_box(f"SK_BLeg_{lx}", col, (0.10, 0.48, 0.46), (lx, 0, 0.23), m["concrete_dark"], bevel=0.01)
    # Modern EV charging station
    make_beveled_box("SK_EVBody", col, (0.48, 0.34, 1.58), (1.92, 0, 0.79), m["ferris_white"], bevel=0.06)
    make_beveled_box("SK_EVStrip", col, (0.16, 0.36, 0.95), (1.92, 0, 0.98), m["ev_green"], bevel=0.02)
    return col


def build_all_hanoi_street(lib_col, m):
    out = [
        build_10_hanoi_shophouse_a(lib_col, m),
        build_11_hanoi_cafe_corner_b(lib_col, m),
        build_12_trada_viahe_set(lib_col, m),
        build_13_banhmi_pho_cart(lib_col, m),
        build_14_vn_flag_lamppost(lib_col, m),
        build_15_festive_flag_string(lib_col, m),
        build_16_vn_scooter_fleet(lib_col, m),
    ]
    out.extend(build_17_hanoi_street_trees(lib_col, m))
    out.append(build_18_sidewalk_kiosk_props(lib_col, m))
    return out
