"""city_02_assets_landmarks.py — Kit 01: 9 Landmark & Coastal assets built inside _Asset_Library_City."""
import math
import bpy
import bmesh
from city_01_materials import (
    ensure_collection,
    make_beveled_box,
    make_cylinder,
    make_sphere,
    make_torus,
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


def build_01_giant_ferris_wheel(lib_col, m):
    col = _fresh_asset_col(lib_col, "01_Giant_Ferris_Wheel")
    hub_z = 30.0
    R = 23.0
    # Stepped circular plaza base
    make_cylinder("FW_Base_0", col, 15.5, 15.0, 0.6, (0, 0, 0.3), m["granite_light"], segs=36)
    make_cylinder("FW_Base_1", col, 12.2, 11.8, 0.5, (0, 0, 0.85), m["granite_dark"], segs=36)
    # Boarding deck pavilion
    make_beveled_box("FW_BoardDeck", col, (13.0, 8.5, 1.4), (0, 0, 1.4), m["ferris_white"], bevel=0.06)
    make_beveled_box("FW_BoardTrim", col, (13.2, 8.7, 0.25), (0, 0, 2.15), m["ferris_gold"], bevel=0.03)
    make_beveled_box("FW_TicketBox", col, (5.2, 3.2, 3.0), (0, -7.8, 2.1), m["ferris_white"], bevel=0.08)
    make_beveled_box("FW_TicketWin", col, (4.4, 0.2, 1.6), (0, -9.4, 2.3), m["glass_arch"], bevel=0.02)

    # Monumental A-frame support legs (front & back pairs)
    for sy in (-4.4, 4.4):
        for sx in (-1, 1):
            make_beam(f"FW_Leg_{sy}_{sx}", col, (sx * 11.5, sy * 1.45, 0.9), (sx * 0.4, sy, hub_z), 0.72, m["ferris_white"], segs=12)
            make_beam(f"FW_LegStrut_{sy}_{sx}", col, (sx * 7.2, sy * 1.25, 11.0), (sx * 0.2, sy, 18.0), 0.32, m["ferris_gold"], segs=8)
        make_beam(f"FW_Cross_{sy}", col, (-7.8, sy * 1.28, 10.5), (7.8, sy * 1.28, 10.5), 0.34, m["ferris_white"], segs=8)
    make_cylinder("FW_HubAxle", col, 1.4, 1.4, 10.6, (0, 0, hub_z), m["ferris_gold"], segs=24, rot_xyz=(math.pi / 2, 0, 0))

    # Rotating rim assembly (tagged FW_Hub for Stage 3 animation)
    rot_x = (math.pi / 2, 0.0, 0.0)
    make_torus("FW_Rim_OuterF", col, R, 0.42, (0, -1.7, hub_z), m["ferris_white"], 48, 10, rot_xyz=rot_x)
    make_torus("FW_Rim_OuterB", col, R, 0.42, (0, 1.7, hub_z), m["ferris_white"], 48, 10, rot_xyz=rot_x)
    make_torus("FW_Rim_InnerF", col, R - 2.1, 0.28, (0, -1.7, hub_z), m["ferris_gold"], 48, 8, rot_xyz=rot_x)
    make_torus("FW_Rim_InnerB", col, R - 2.1, 0.28, (0, 1.7, hub_z), m["ferris_gold"], 48, 8, rot_xyz=rot_x)
    make_torus("FW_Rim_LED", col, R + 0.35, 0.14, (0, -1.95, hub_z), m["ferris_led"], 48, 8, rot_xyz=rot_x)
    make_torus("FW_Rim_LEDCyan", col, R - 2.1, 0.12, (0, 1.95, hub_z), m["ferris_led_cyan"], 48, 8, rot_xyz=rot_x)

    n_cab = 24
    for i in range(n_cab):
        ang = (i / n_cab) * math.tau
        px = math.cos(ang) * R
        pz = hub_z + math.sin(ang) * R
        ix = math.cos(ang) * (R - 2.1)
        iz = hub_z + math.sin(ang) * (R - 2.1)
        # Spokes + rim truss
        make_beam(f"FW_SpokeF_{i:02d}", col, (0, -1.7, hub_z), (px, -1.7, pz), 0.14, m["ferris_white"], segs=6)
        make_beam(f"FW_SpokeB_{i:02d}", col, (0, 1.7, hub_z), (px, 1.7, pz), 0.14, m["ferris_white"], segs=6)
        make_beam(f"FW_Tie_{i:02d}", col, (px, -1.7, pz), (px, 1.7, pz), 0.14, m["ferris_gold"], segs=6)
        make_beam(f"FW_Strut_{i:02d}", col, (ix, -1.7, iz), (px, -1.7, pz), 0.10, m["ferris_gold"], segs=6)
        # Upright panoramic glass gondola cabin hanging below pivot
        make_sphere(f"FW_Cabin_{i:02d}_Glass", col, 1.25, (px, 0.0, pz - 1.3), m["glass_arch"], segs=12, rings=8, scale_xyz=(1.0, 0.92, 0.95))
        make_cylinder(f"FW_Cabin_{i:02d}_Cap", col, 0.92, 0.45, 0.35, (px, 0.0, pz - 0.35), m["ferris_gold"], segs=12)
        make_cylinder(f"FW_Cabin_{i:02d}_Base", col, 0.78, 0.95, 0.48, (px, 0.0, pz - 2.15), m["ferris_white"], segs=12)
    return col


def build_02_hanoi_metro_station(lib_col, m):
    col = _fresh_asset_col(lib_col, "02_Hanoi_Metro_Station")
    plat_z = 9.5
    # Ground concourse plinth
    make_beveled_box("MS_GroundPad", col, (34.0, 18.0, 0.4), (0, 0, 0.2), m["granite_light"], bevel=0.06)
    # Sculpted twin T-piers
    for px in (-10.0, 0.0, 10.0):
        make_beveled_box(f"MS_Pier_{px}", col, (2.4, 3.8, plat_z - 0.9), (px, 0, (plat_z - 0.9) * 0.5), m["concrete"], bevel=0.14)
        make_beveled_box(f"MS_Cap_{px}", col, (2.8, 11.4, 1.1), (px, 0, plat_z - 0.95), m["concrete"], bevel=0.12)
    # Elevated platform deck + dual rails + screen doors
    make_beveled_box("MS_Deck", col, (32.0, 12.0, 0.7), (0, 0, plat_z - 0.15), m["concrete"], bevel=0.08)
    for ry in (-4.4, 4.4):
        make_beveled_box(f"MS_Parapet_{ry}", col, (32.0, 0.35, 1.1), (0, ry * 1.32, plat_z + 0.65), m["concrete"], bevel=0.04)
        make_beveled_box(f"MS_TrackBed_{ry}", col, (32.0, 2.5, 0.28), (0, ry * 0.72, plat_z + 0.22), m["concrete_dark"], bevel=0.03)
        for off in (-0.72, 0.72):
            make_beveled_box(f"MS_Rail_{ry}_{off}", col, (32.0, 0.12, 0.14), (0, ry * 0.72 + off, plat_z + 0.42), m["rail_steel"], bevel=0.01)
    # Center island platform & glass screen doors
    make_beveled_box("MS_Platform", col, (30.0, 4.2, 1.05), (0, 0, plat_z + 0.70), m["granite_light"], bevel=0.05)
    for sy in (-2.0, 2.0):
        make_beveled_box(f"MS_PSD_{sy}", col, (28.0, 0.14, 2.1), (0, sy, plat_z + 2.25), m["glass_arch"], bevel=0.01)
        make_beveled_box(f"MS_PSD_Frame_{sy}", col, (28.2, 0.22, 0.20), (0, sy, plat_z + 3.35), m["metro_emerald"], bevel=0.02)

    # Curved barrel-vault steel & glass roof canopy
    bm = bmesh.new()
    segs = 18
    rx, ry = 16.5, 6.4
    h_arch = 5.4
    grid = []
    for i in range(2):
        x = -rx if i == 0 else rx
        row = []
        for s in range(segs + 1):
            a = math.pi * (s / segs)
            row.append(bm.verts.new((x, math.cos(a) * ry, plat_z + 2.2 + math.sin(a) * h_arch)))
        grid.append(row)
    for s in range(segs):
        bm.faces.new((grid[0][s], grid[1][s], grid[1][s + 1], grid[0][s + 1]))
    canopy = _finish_mesh(bm, "MS_CanopyGlass", col, m["glass_arch"], smooth=True)
    sol = canopy.modifiers.new("Solid", "SOLIDIFY")
    sol.thickness = 0.14

    for ax in (-15.5, -10.5, -5.2, 0.0, 5.2, 10.5, 15.5):
        pts = [(ax, math.cos(math.pi * s / 16) * (ry + 0.12), plat_z + 2.2 + math.sin(math.pi * s / 16) * (h_arch + 0.12)) for s in range(17)]
        for k in range(len(pts) - 1):
            make_beam(f"MS_Arch_{ax}_{k}", col, pts[k], pts[k + 1], 0.18, m["ferris_white"], segs=8)
    # Green station signage band
    make_beveled_box("MS_SignBand", col, (18.0, 0.22, 0.75), (0, -ry - 0.1, plat_z + 2.4), m["metro_emerald"], bevel=0.03)

    # Entrance pavilion + twin covered angled escalators
    for sx in (-1, 1):
        make_beveled_box(f"MS_Esc_{sx}", col, (14.5, 2.8, 1.3), (sx * 8.2, -9.8, 4.9), m["metro_silver"], bevel=0.06, rot_xyz=(0, sx * 0.56, 0))
        make_beveled_box(f"MS_EscGlass_{sx}", col, (14.5, 2.9, 1.6), (sx * 8.2, -9.8, 6.2), m["glass_arch"], bevel=0.03, rot_xyz=(0, sx * 0.56, 0))
    make_beveled_box("MS_Lobby", col, (8.0, 5.2, 4.2), (0, -9.8, 2.1), m["glass_arch"], bevel=0.06)
    make_beveled_box("MS_LobbyRoof", col, (9.0, 6.0, 0.45), (0, -9.8, 4.35), m["ferris_white"], bevel=0.05)
    return col


def build_03_elevated_metro_train(lib_col, m):
    col = _fresh_asset_col(lib_col, "03_Elevated_Metro_Train")
    # 3-car Hanoi Metro train (emerald & silver), bottom at Z=0
    for c_idx, cx in enumerate((-12.2, 0.0, 12.2)):
        clen = 11.4
        make_beveled_box(f"MT_Body_{c_idx}", col, (clen, 2.75, 2.75), (cx, 0, 1.98), m["metro_silver"], bevel=0.22, segments=3)
        make_beveled_box(f"MT_EmeraldStripe_{c_idx}", col, (clen + 0.04, 2.80, 0.56), (cx, 0, 1.36), m["metro_emerald"], bevel=0.04)
        make_beveled_box(f"MT_EmeraldRoof_{c_idx}", col, (clen - 0.3, 2.40, 0.24), (cx, 0, 3.36), m["metro_emerald"], bevel=0.04)
        # Window band
        make_beveled_box(f"MT_WinBand_{c_idx}", col, (clen - 0.6, 2.82, 0.96), (cx, 0, 2.38), m["metro_dark"], bevel=0.03)
        # Roof HVAC pods
        for hx in (-2.8, 2.8):
            make_beveled_box(f"MT_HVAC_{c_idx}_{hx}", col, (2.6, 1.7, 0.34), (cx + hx, 0, 3.55), m["ferris_white"], bevel=0.06)
        # Bogies / wheels
        for bx in (-3.6, 3.6):
            make_beveled_box(f"MT_Bogie_{c_idx}_{bx}", col, (2.2, 1.9, 0.52), (cx + bx, 0, 0.42), m["iron"], bevel=0.04)
            for wx in (-0.7, 0.7):
                make_cylinder(f"MT_Whl_{c_idx}_{bx}_{wx}", col, 0.38, 0.38, 1.75, (cx + bx + wx, 0, 0.38), m["rail_steel"], segs=16, rot_xyz=(math.pi / 2, 0, 0))
    # Flexible accordion gangways between cars
    for gx in (-6.1, 6.1):
        make_beveled_box(f"MT_Gangway_{gx}", col, (1.1, 2.25, 2.35), (gx, 0, 1.92), m["iron"], bevel=0.05)
    # Aerodynamic slanted front/rear noses with headlights
    for sx in (-1, 1):
        nx = sx * 18.2
        make_beveled_box(f"MT_Nose_{sx}", col, (1.6, 2.65, 2.45), (nx, 0, 1.82), m["metro_emerald"], bevel=0.28, segments=3)
        make_beveled_box(f"MT_Windshield_{sx}", col, (0.45, 2.25, 1.15), (nx + sx * 0.62, 0, 2.35), m["metro_dark"], bevel=0.06, rot_xyz=(0, sx * 0.28, 0))
        for hy in (-0.82, 0.82):
            make_sphere(f"MT_Headlight_{sx}_{hy}", col, 0.16, (nx + sx * 0.78, hy, 1.18), m["warm_bulb"], segs=10, rings=8)
    # Pantograph on center car
    make_beam("MT_Panto1", col, (-1.0, 0, 3.6), (0.6, 0, 4.35), 0.05, m["rail_steel"])
    make_beam("MT_Panto2", col, (0.6, 0, 4.35), (-0.8, 0, 4.95), 0.05, m["rail_steel"])
    make_beveled_box("MT_PantoBar", col, (0.18, 1.65, 0.06), (-0.8, 0, 4.98), m["rail_steel"], bevel=0.01)
    return col


def build_04_vn_flagpole_plaza(lib_col, m):
    col = _fresh_asset_col(lib_col, "04_VN_Flagpole_Plaza")
    make_cylinder("FP_Step0", col, 5.8, 5.6, 0.28, (0, 0, 0.14), m["granite_light"], segs=36)
    make_cylinder("FP_Step1", col, 4.7, 4.5, 0.26, (0, 0, 0.41), m["granite_dark"], segs=36)
    make_cylinder("FP_Step2", col, 3.7, 3.5, 0.24, (0, 0, 0.66), m["granite_light"], segs=36)
    # 4 corner planters
    for k in range(4):
        ang = math.radians(45 + k * 90)
        px, py = math.cos(ang) * 4.4, math.sin(ang) * 4.4
        make_beveled_box(f"FP_Planter_{k}", col, (1.2, 1.2, 0.65), (px, py, 0.58), m["granite_light"], bevel=0.04)
        make_sphere(f"FP_Bush_{k}", col, 0.62, (px, py, 1.05), m["leaf_xacu"], segs=10, rings=8, scale_xyz=(1.0, 1.0, 0.72))
    # 3 ceremonial stainless steel flagpoles + exact 2:3 VN flags
    specs = [(0.0, 0.0, 14.5, 3.6, 2.4), (-2.3, 0.0, 12.2, 2.85, 1.9), (2.3, 0.0, 12.2, 2.85, 1.9)]
    for idx, (fx, fy, fh, fw, fht) in enumerate(specs):
        make_cylinder(f"FP_Pole_{idx}", col, 0.14, 0.075, fh, (fx, fy, 0.78 + fh * 0.5), m["steel"], segs=16)
        make_sphere(f"FP_Finial_{idx}", col, 0.16, (fx, fy, 0.78 + fh + 0.12), m["brass"], segs=12, rings=8)
        make_flag_cloth(f"FP_Flag_{idx}", col, (fx + 0.08, fy, 0.78 + fh - fht * 0.55), fw, fht, m["flag"])
    return col


def build_05_red_lotus_bridge(lib_col, m):
    col = _fresh_asset_col(lib_col, "05_Red_Lotus_Bridge")
    length = 34.0
    width = 3.2
    peak_z = 2.6
    segs = 20
    # Stone abutments at both ends
    for sx in (-1, 1):
        make_beveled_box(f"RLB_Abut_{sx}", col, (3.2, 4.4, 1.6), (sx * (length * 0.5 + 1.1), 0, -0.15), m["granite_light"], bevel=0.08)

    def arch_z(x):
        t = x / (length * 0.5)
        return peak_z * max(0.0, 1.0 - t * t) + 0.25

    for i in range(segs):
        x0 = -length * 0.5 + (i / segs) * length
        x1 = -length * 0.5 + ((i + 1) / segs) * length
        xm = (x0 + x1) * 0.5
        z0, z1 = arch_z(x0), arch_z(x1)
        zm = (z0 + z1) * 0.5
        ang_y = -math.atan2(z1 - z0, x1 - x0)
        seg_l = math.hypot(x1 - x0, z1 - z0) + 0.08
        make_beveled_box(f"RLB_Deck_{i}", col, (seg_l, width, 0.26), (xm, 0, zm), m["timber"], bevel=0.02, rot_xyz=(0, ang_y, 0))
        for sy in (-1, 1):
            ry = sy * (width * 0.5 - 0.12)
            make_beveled_box(f"RLB_Beam_{i}_{sy}", col, (seg_l, 0.24, 0.38), (xm, ry, zm - 0.18), m["vermilion"], bevel=0.03, rot_xyz=(0, ang_y, 0))
            make_beam(f"RLB_RailTop_{i}_{sy}", col, (x0, ry, z0 + 1.05), (x1, ry, z1 + 1.05), 0.075, m["vermilion"])
            make_beam(f"RLB_RailX1_{i}_{sy}", col, (x0, ry, z0 + 0.15), (x1, ry, z1 + 1.02), 0.04, m["vermilion"])
            make_beam(f"RLB_RailX2_{i}_{sy}", col, (x0, ry, z0 + 1.02), (x1, ry, z1 + 0.15), 0.04, m["vermilion"])
    # Posts & support stilts
    for i in range(0, segs + 1, 2):
        xp = -length * 0.5 + (i / segs) * length
        zp = arch_z(xp)
        for sy in (-1, 1):
            ry = sy * (width * 0.5 - 0.12)
            make_beveled_box(f"RLB_Post_{i}_{sy}", col, (0.18, 0.18, 1.25), (xp, ry, zp + 0.62), m["vermilion"], bevel=0.02)
            make_sphere(f"RLB_Knob_{i}_{sy}", col, 0.11, (xp, ry, zp + 1.32), m["brass"], segs=10, rings=8)
            if 2 <= i <= segs - 2 and i % 4 == 0:
                make_cylinder(f"RLB_Stilt_{i}_{sy}", col, 0.16, 0.18, zp + 1.5, (xp, ry, (zp - 1.5) * 0.5), m["vermilion"], segs=10)
    # Floating lotus pads & pink flowers around bridge (matching lake water Z=+0.04)
    for idx, (lx, ly) in enumerate([(-10, 3.6), (-8.5, 4.4), (-6, -3.5), (6.2, -3.8), (9.0, 3.4), (11.2, -3.1), (-3.0, 4.1), (2.8, 3.9)]):
        make_cylinder(f"RLB_Pad_{idx}", col, 0.72, 0.72, 0.05, (lx, ly, 0.08), m["lotus_leaf"], segs=14)
        make_cylinder(f"RLB_Pad2_{idx}", col, 0.52, 0.52, 0.05, (lx + 0.85, ly - 0.55, 0.08), m["lotus_leaf"], segs=12)
        make_sphere(f"RLB_Lotus_{idx}", col, 0.24, (lx + 0.15, ly + 0.1, 0.22), m["lotus_pink"], segs=10, rings=6, scale_xyz=(1.0, 1.0, 0.65))
    return col


def build_06_beach_cabana_set(lib_col, m):
    col = _fresh_asset_col(lib_col, "06_Beach_Cabana_Set")
    # Thatched palm-leaf umbrella
    make_cylinder("BC_Pole", col, 0.06, 0.055, 2.7, (-1.2, 0.0, 1.35), m["hanoi_wood"], segs=10)
    make_cylinder("BC_Thatch0", col, 2.05, 0.22, 0.85, (-1.2, 0.0, 2.62), m["thatch"], segs=18)
    make_cylinder("BC_Thatch1", col, 1.45, 0.08, 0.55, (-1.2, 0.0, 2.95), m["thatch"], segs=16)
    # 2 slatted timber sun loungers + cushions
    for ly in (-1.05, 1.05):
        make_beveled_box(f"BC_Frame_{ly}", col, (2.05, 0.78, 0.14), (-1.2, ly, 0.34), m["timber"], bevel=0.02)
        make_beveled_box(f"BC_Cush_{ly}", col, (1.42, 0.72, 0.10), (-1.45, ly, 0.44), m["fabric_cream"], bevel=0.03)
        make_beveled_box(f"BC_Back_{ly}", col, (0.64, 0.72, 0.10), (-0.42, ly, 0.62), m["fabric_cream"], bevel=0.03, rot_xyz=(0, -0.52, 0))
        for lx in (-0.82, 0.82):
            for lyy in (-0.30, 0.30):
                make_beveled_box(f"BC_Leg_{ly}_{lx}_{lyy}", col, (0.08, 0.08, 0.32), (-1.2 + lx, ly + lyy, 0.16), m["hanoi_wood"], bevel=0.01)
    make_cylinder("BC_SideTbl", col, 0.32, 0.30, 0.45, (-1.2, 0.0, 0.22), m["timber"], segs=12)
    # Elevated timber Lifeguard tower
    tx, ty = 2.6, 1.4
    for dx in (-0.75, 0.75):
        for dy in (-0.75, 0.75):
            make_beam(f"BC_TLeg_{dx}_{dy}", col, (tx + dx * 1.15, ty + dy * 1.15, 0.0), (tx + dx, ty + dy, 2.3), 0.08, m["timber"])
    make_beveled_box("BC_TDeck", col, (2.1, 2.1, 0.16), (tx, ty, 2.32), m["timber"], bevel=0.02)
    for sx in (-1, 1):
        make_beveled_box(f"BC_TRailX_{sx}", col, (0.08, 2.0, 0.85), (tx + sx * 0.96, ty, 2.82), m["ferris_white"], bevel=0.01)
        make_beveled_box(f"BC_TPost_{sx}", col, (0.10, 0.10, 1.65), (tx + sx * 0.92, ty - 0.92, 3.2), m["ferris_white"], bevel=0.01)
        make_beveled_box(f"BC_TPostB_{sx}", col, (0.10, 0.10, 1.65), (tx + sx * 0.92, ty + 0.92, 3.2), m["ferris_white"], bevel=0.01)
    make_cylinder("BC_TRoof", col, 1.85, 0.18, 0.88, (tx, ty, 4.22), m["vermilion"], segs=4, rot_xyz=(0, 0, math.pi / 4))
    # Surfboard
    make_sphere("BC_Surf", col, 0.35, (1.25, -1.65, 1.12), m["surf_coral"], segs=12, rings=8, scale_xyz=(0.24, 0.92, 3.1))
    return col


def build_07_lakeside_pavilion(lib_col, m):
    col = _fresh_asset_col(lib_col, "07_Lakeside_Pavilion")
    R = 4.2
    make_cylinder("LP_Base0", col, R + 0.9, R + 0.7, 0.42, (0, 0, 0.21), m["granite_light"], segs=8)
    make_cylinder("LP_Base1", col, R + 0.2, R + 0.1, 0.36, (0, 0, 0.60), m["granite_dark"], segs=8)
    for k in range(8):
        ang = k * (math.tau / 8)
        cx, cy = math.cos(ang) * (R - 0.45), math.sin(ang) * (R - 0.45)
        make_cylinder(f"LP_Col_{k}", col, 0.17, 0.15, 3.4, (cx, cy, 2.48), m["vermilion"], segs=12)
        nang = (k + 1) * (math.tau / 8)
        nx, ny = math.cos(nang) * (R - 0.45), math.sin(nang) * (R - 0.45)
        if k != 0:
            make_beam(f"LP_Rail_{k}", col, (cx, cy, 1.48), (nx, ny, 1.48), 0.06, m["vermilion"])
            make_beam(f"LP_Bench_{k}", col, (cx, cy, 1.02), (nx, ny, 1.02), 0.12, m["hanoi_wood"])
    # Double-tiered curved terracotta pagoda roof
    make_cylinder("LP_RoofLow", col, R + 1.45, R * 0.56, 1.65, (0, 0, 4.75), m["hanoi_terracotta"], segs=8)
    make_cylinder("LP_Neck", col, R * 0.52, R * 0.52, 0.65, (0, 0, 5.55), m["hanoi_wood"], segs=8)
    make_cylinder("LP_RoofTop", col, R * 0.78, 0.25, 1.65, (0, 0, 6.45), m["hanoi_terracotta"], segs=8)
    make_sphere("LP_Finial", col, 0.34, (0, 0, 7.45), m["brass"], segs=12, rings=8, scale_xyz=(1.0, 1.0, 1.45))
    return col


def build_08_metro_viaduct_pillar(lib_col, m):
    col = _fresh_asset_col(lib_col, "08_Metro_Viaduct_Pillar")
    deck_z = 9.5
    span_l = 18.4
    # Concrete T-pier
    make_beveled_box("MV_Footing", col, (3.4, 4.2, 0.65), (0, 0, 0.32), m["concrete_dark"], bevel=0.06)
    make_beveled_box("MV_Col", col, (1.85, 2.55, deck_z - 1.6), (0, 0, (deck_z - 1.6) * 0.5), m["concrete"], bevel=0.14)
    make_beveled_box("MV_Cap", col, (2.2, 8.2, 0.95), (0, 0, deck_z - 1.15), m["concrete"], bevel=0.14)
    # Box girder deck
    make_beveled_box("MV_Girder", col, (span_l, 8.4, 0.95), (0, 0, deck_z - 0.32), m["concrete"], bevel=0.08)
    # Side parapets
    for sy in (-4.02, 4.02):
        make_beveled_box(f"MV_Parapet_{sy}", col, (span_l, 0.34, 1.05), (0, sy, deck_z + 0.64), m["concrete"], bevel=0.04)
    # Dual railway tracks + sleepers
    for ty in (-2.0, 2.0):
        make_beveled_box(f"MV_Ballast_{ty}", col, (span_l, 2.35, 0.18), (0, ty, deck_z + 0.22), m["concrete_dark"], bevel=0.02)
        for off in (-0.72, 0.72):
            make_beveled_box(f"MV_Rail_{ty}_{off}", col, (span_l, 0.12, 0.14), (0, ty + off, deck_z + 0.38), m["rail_steel"], bevel=0.01)
    # Catenary portal mast
    for sy in (-3.6, 3.6):
        make_cylinder(f"MV_Mast_{sy}", col, 0.10, 0.08, 5.2, (0, sy, deck_z + 2.7), m["rail_steel"], segs=8)
    make_beam("MV_CatCross", col, (0, -3.6, deck_z + 5.05), (0, 3.6, deck_z + 5.05), 0.08, m["rail_steel"])
    return col


def build_09_waterfront_boardwalk(lib_col, m):
    col = _fresh_asset_col(lib_col, "09_Waterfront_Boardwalk")
    make_beveled_box("WB_Deck", col, (8.0, 4.6, 0.36), (0, 0, 0.18), m["timber"], bevel=0.03)
    # Seaside glass railing on +Y side
    for px in (-3.8, -1.9, 0.0, 1.9, 3.8):
        make_beveled_box(f"WB_Post_{px}", col, (0.09, 0.09, 1.05), (px, 2.18, 0.88), m["steel"], bevel=0.01)
    make_beveled_box("WB_Glass", col, (7.7, 0.06, 0.90), (0, 2.18, 0.84), m["glass_arch"], bevel=0.008)
    make_beveled_box("WB_Handrail", col, (7.8, 0.12, 0.07), (0, 2.18, 1.42), m["steel"], bevel=0.015)
    # Planter with coconut palm
    make_beveled_box("WB_Planter", col, (1.8, 1.4, 0.58), (-2.6, -1.4, 0.64), m["granite_light"], bevel=0.04)
    make_beam("WB_PalmTrunk", col, (-2.6, -1.4, 0.88), (-2.3, -1.0, 4.6), 0.16, m["bark"], segs=10)
    for k in range(6):
        ang = k * (math.tau / 6)
        fx, fy = -2.3 + math.cos(ang) * 1.45, -1.0 + math.sin(ang) * 1.45
        make_sphere(f"WB_Frond_{k}", col, 0.85, (fx, fy, 4.55), m["leaf_palm"], segs=8, rings=6, scale_xyz=(1.35, 0.42, 0.25))
    # Bench & bollard lamp
    make_beveled_box("WB_BenchSeat", col, (2.2, 0.58, 0.10), (1.4, -1.45, 0.80), m["timber"], bevel=0.02)
    make_beveled_box("WB_BenchBase", col, (1.8, 0.46, 0.44), (1.4, -1.45, 0.54), m["iron"], bevel=0.02)
    make_cylinder("WB_Bollard", col, 0.09, 0.09, 0.95, (3.4, 1.7, 0.82), m["iron"], segs=12)
    make_cylinder("WB_BollardGlow", col, 0.095, 0.095, 0.16, (3.4, 1.7, 1.22), m["warm_bulb"], segs=12)
    return col


def build_all_landmarks(lib_col, m):
    return [
        build_01_giant_ferris_wheel(lib_col, m),
        build_02_hanoi_metro_station(lib_col, m),
        build_03_elevated_metro_train(lib_col, m),
        build_04_vn_flagpole_plaza(lib_col, m),
        build_05_red_lotus_bridge(lib_col, m),
        build_06_beach_cabana_set(lib_col, m),
        build_07_lakeside_pavilion(lib_col, m),
        build_08_metro_viaduct_pillar(lib_col, m),
        build_09_waterfront_boardwalk(lib_col, m),
    ]
