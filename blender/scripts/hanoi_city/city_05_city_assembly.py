"""city_05_city_assembly.py — Populate 5 new city collections with Collection Instances + Golden Hour lighting + 4 QA cameras."""
import math
import bpy
from mathutils import Vector
from city_01_materials import (
    ensure_collection,
    instance_asset,
    make_beveled_box,
    make_cylinder,
    make_torus,
    make_sphere,
    make_beam,
    make_flag_cloth,
)


def _fresh_col(name: str, parent):
    old = bpy.data.collections.get(name)
    if old is not None:
        for ob in list(old.objects):
            me = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if me and me.users == 0 and isinstance(me, bpy.types.Mesh):
                bpy.data.meshes.remove(me)
        bpy.data.collections.remove(old)
    return ensure_collection(name, parent)


def _catmull_point(pts, t):
    """Smooth cubic interpolation along list of (x, y) control points."""
    n = len(pts) - 1
    scaled = max(0.0, min(float(n), t * n))
    i = min(n - 1, int(scaled))
    u = scaled - i
    p0 = pts[max(0, i - 1)]
    p1 = pts[i]
    p2 = pts[i + 1]
    p3 = pts[min(n, i + 2)]
    u2, u3 = u * u, u * u * u
    x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3)
    y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)
    return (x, y)


def _aim_camera(cam_obj, target_xyz):
    direction = Vector(target_xyz) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def _create_qa_cam(col, name, loc_xyz, target_xyz, lens=32.0, ortho_scale=None):
    cam_data = bpy.data.cameras.new(f"{name}_Data")
    if ortho_scale is not None:
        cam_data.type = "ORTHO"
        cam_data.ortho_scale = ortho_scale
    else:
        cam_data.lens = lens
    cam_data.clip_start = 0.2
    cam_data.clip_end = 1500.0
    cam_obj = bpy.data.objects.new(name, cam_data)
    cam_obj.location = loc_xyz
    _aim_camera(cam_obj, target_xyz)
    col.objects.link(cam_obj)
    return cam_obj


def assemble_city(sc, m):
    root = sc.collection

    # ---------- 10_City_Hanoi_Metro ----------
    c_metro = _fresh_col("10_City_Hanoi_Metro", root)
    ctrl_pts = [(-138.0, 12.0), (-94.0, 44.0), (-50.0, 78.0), (2.0, 102.0), (68.0, 114.0), (146.0, 120.0)]
    n_spans = 20
    for i in range(n_spans + 1):
        t = i / n_spans
        # Skip viaduct modules where the Metro Station sits (centered around t ≈ 0.34)
        if 0.29 <= t <= 0.39:
            continue
        p = _catmull_point(ctrl_pts, t)
        p_next = _catmull_point(ctrl_pts, min(1.0, t + 0.02))
        p_prev = _catmull_point(ctrl_pts, max(0.0, t - 0.02))
        ang = math.atan2(p_next[1] - p_prev[1], p_next[0] - p_prev[0])
        instance_asset("08_Metro_Viaduct_Pillar", f"Metro_Viaduct_{i:02d}", c_metro, (p[0], p[1], 0.0), rot_z=ang)

    # Hanoi Metro Station at t = 0.34
    ps = _catmull_point(ctrl_pts, 0.34)
    ps_n = _catmull_point(ctrl_pts, 0.36)
    ps_p = _catmull_point(ctrl_pts, 0.32)
    ang_s = math.atan2(ps_n[1] - ps_p[1], ps_n[0] - ps_p[0])
    instance_asset("02_Hanoi_Metro_Station", "Hanoi_Metro_Station_Main", c_metro, (ps[0], ps[1], 0.0), rot_z=ang_s)

    # Elevated Metro Train entering station (aligned neatly on the track deck at Z = 9.95)
    pt = _catmull_point(ctrl_pts, 0.30)
    pt_n = _catmull_point(ctrl_pts, 0.32)
    pt_p = _catmull_point(ctrl_pts, 0.28)
    ang_t = math.atan2(pt_n[1] - pt_p[1], pt_n[0] - pt_p[0])
    off_x = math.sin(ang_t) * 2.0
    off_y = -math.cos(ang_t) * 2.0
    instance_asset("03_Elevated_Metro_Train", "Hanoi_Metro_Train_01", c_metro, (pt[0] + off_x, pt[1] + off_y, 9.92), rot_z=ang_t)

    # ---------- 11_City_Park_FerrisWheel ----------
    c_park = _fresh_col("11_City_Park_FerrisWheel", root)
    instance_asset("01_Giant_Ferris_Wheel", "Giant_Ferris_Wheel_Hero", c_park, (106.0, 92.0, 0.08), rot_z=-0.55)
    instance_asset("05_Red_Lotus_Bridge", "Red_Lotus_Bridge_Main", c_park, (38.0, 62.0, 0.0), rot_z=0.38)
    instance_asset("07_Lakeside_Pavilion", "Lakeside_Pavilion_East", c_park, (74.0, 68.0, 0.05), rot_z=0.25)

    # Compact colorful amusement plaza beside Ferris Wheel (carousel + decorative coaster loop)
    make_cylinder("Park_Carousel_Base", c_park, 6.2, 6.0, 0.55, (124.0, 68.0, 0.35), m["granite_light"], segs=24)
    make_cylinder("Park_Carousel_Roof", c_park, 6.5, 0.45, 2.6, (124.0, 68.0, 4.9), m["awning_red"], segs=24)
    make_cylinder("Park_Carousel_Pole", c_park, 0.55, 0.55, 4.2, (124.0, 68.0, 2.4), m["ferris_gold"], segs=12)
    make_torus("Park_Coaster_Loop1", c_park, 9.5, 0.32, (132.0, 90.0, 9.8), m["roller_pink"], 32, 8, rot_xyz=(math.pi / 2, 0.25, 0.5))
    make_torus("Park_Coaster_Loop2", c_park, 6.8, 0.26, (139.0, 82.0, 7.2), m["roller_teal"], 28, 8, rot_xyz=(math.pi / 2, -0.35, 0.9))

    # Abundant floating lotus pad clusters across South bay of the lake (above lake water Z=+0.04)
    lotus_spots = [
        (16, 48), (22, 44), (29, 46), (34, 42), (41, 45), (48, 43), (55, 48), (62, 52),
        (24, 54), (32, 52), (46, 51), (58, 44), (66, 48), (20, 64), (15, 72), (64, 80),
    ]
    for idx, (lx, ly) in enumerate(lotus_spots):
        make_cylinder(f"Lake_LotusPad_{idx:02d}", c_park, 1.35 + (idx % 3) * 0.35, 1.35 + (idx % 3) * 0.35, 0.06, (lx, ly, 0.08), m["lotus_leaf"], segs=14)
        make_cylinder(f"Lake_LotusPadB_{idx:02d}", c_park, 0.95, 0.95, 0.06, (lx + 1.4, ly - 0.9, 0.08), m["lotus_leaf"], segs=12)
        if idx % 2 == 0:
            make_sphere(f"Lake_LotusBloom_{idx:02d}", c_park, 0.34, (lx + 0.2, ly + 0.15, 0.24), m["lotus_pink"], segs=10, rings=6, scale_xyz=(1, 1, 0.65))

    # Park trees framing lake & Ferris promenade
    park_trees = [
        (-28, 46, "17a_Tree_Xacu"), (-16, 54, "17b_Tree_Phuong"), (-6, 44, "17c_Tree_BangLang"),
        (-22, 68, "17a_Tree_Xacu"), (-10, 74, "17b_Tree_Phuong"), (-4, 86, "17a_Tree_Xacu"),
        (4, 34, "17c_Tree_BangLang"), (18, 29, "17a_Tree_Xacu"), (34, 28, "17b_Tree_Phuong"),
        (52, 29, "17a_Tree_Xacu"), (68, 30, "17c_Tree_BangLang"), (84, 34, "17a_Tree_Xacu"),
        (84, 52, "17b_Tree_Phuong"), (92, 62, "17a_Tree_Xacu"), (94, 42, "17c_Tree_BangLang"),
        (26, 96, "17a_Tree_Xacu"), (48, 102, "17b_Tree_Phuong"), (74, 100, "17a_Tree_Xacu"),
    ]
    for idx, (tx, ty, asset) in enumerate(park_trees):
        instance_asset(asset, f"Park_Tree_{idx:02d}", c_park, (tx, ty, 0.0), rot_z=idx * 0.7)

    # ---------- 12_City_Urban_Beach ----------
    c_beach = _fresh_col("12_City_Urban_Beach", root)
    # Move boardwalk & cabanas neatly along the newly continuous East beach crescent!
    bw_spots = [
        (68, -24, 0.15), (76, -22, 0.25), (84, -18, 0.45), (90, -10, 0.72),
        (88, 16, 1.38), (94, 24, 1.25), (100, 32, 1.15), (108, 40, 1.05),
        (116, 48, 0.98), (124, 56, 0.95),
    ]
    for idx, (bx, by, rot) in enumerate(bw_spots):
        instance_asset("09_Waterfront_Boardwalk", f"Beach_Boardwalk_{idx:02d}", c_beach, (bx, by, -0.14), rot_z=rot)

    # Beach cabana sets on dry white sand
    cab_spots = [
        (86, -28, -0.4), (96, -22, -0.25), (102, -12, -0.15),
        (106, 26, 0.12), (114, 34, 0.18), (124, 42, 0.25),
    ]
    for idx, (cx, cy, rot) in enumerate(cab_spots):
        instance_asset("06_Beach_Cabana_Set", f"Beach_Cabana_{idx:02d}", c_beach, (cx, cy, -0.28), rot_z=rot)

    # Extra coastal palms framing the beach & volleyball court
    for idx, (px, py) in enumerate([(58, -12), (62, -26), (56, 18), (74, 18), (88, 28), (106, -34)]):
        make_beam(f"Beach_PalmT_{idx}", c_beach, (px, py, -0.12), (px + 0.6, py + 0.4, 5.4), 0.20, m["bark"], segs=10)
        for k in range(6):
            a = k * (math.tau / 6)
            make_sphere(f"Beach_PalmF_{idx}_{k}", c_beach, 0.95, (px + 0.6 + math.cos(a) * 1.6, py + 0.4 + math.sin(a) * 1.6, 5.35), m["leaf_palm"], segs=8, rings=6, scale_xyz=(1.35, 0.42, 0.25))

    # ---------- 13_City_Hanoi_Street ----------
    c_street = _fresh_col("13_City_Hanoi_Street", root)
    # Block 1 (SW East frontage facing West Main Boulevard X=-57, fronts facing +X -> rot_z = +pi/2)
    b1_ys = [-84, -77, -70, -63, -56, -32, -25, -18, -11, -4, 3]
    for idx, sy in enumerate(b1_ys):
        if sy in (-56, -32):
            instance_asset("11_Hanoi_Cafe_Corner_B", f"HQ_CafeCorner_{idx:02d}", c_street, (-68.5, sy, 0.0), rot_z=0.0 if sy == -56 else math.pi * 0.5)
        else:
            instance_asset("10_Hanoi_Shophouse_A", f"HQ_Shop_{idx:02d}", c_street, (-68.0, sy, 0.0), rot_z=math.pi * 0.5)

    # Block 2 (Further West along inner street X=-106 facing +X)
    for idx, sy in enumerate((-82, -74, -66, -58, -32, -24, -16, -8, 0, 8)):
        instance_asset("10_Hanoi_Shophouse_A", f"HQ_ShopW_{idx:02d}", c_street, (-109.0, sy, 0.0), rot_z=math.pi * 0.5)

    # Block 3 (Low-rise Hanoi context blocks behind NW Metro line X∈[-128..-84], Y∈[68..112])
    for idx, (bx, by, rot) in enumerate([
        (-118, 72, 0.12), (-108, 78, 0.12), (-96, 84, 0.12),
        (-120, 96, -0.1), (-106, 102, -0.1), (-90, 104, -0.1), (-76, 108, -0.1),
    ]):
        asset = "11_Hanoi_Cafe_Corner_B" if idx % 3 == 0 else "10_Hanoi_Shophouse_A"
        instance_asset(asset, f"HQ_NWContext_{idx:02d}", c_street, (bx, by, 0.0), rot_z=rot)

    # Iconic Trà đá vỉa hè clusters along the wide sunny sidewalk facing TT GROUP
    trada_spots = [
        (-59.8, -68.0, 0.1), (-59.5, -60.5, 0.4), (-59.8, -24.5, -0.2),
        (-59.5, -16.5, 0.3), (-59.8, -7.5, 0.15), (-59.6, 2.0, -0.35),
    ]
    for idx, (tx, ty, rot) in enumerate(trada_spots):
        instance_asset("12_TraDa_ViaHe_Set", f"Hanoi_TraDa_{idx:02d}", c_street, (tx, ty, 0.0), rot_z=rot)

    # Warm glowing Bánh Mì • Phở street carts
    pho_spots = [(-58.8, -51.0, math.pi * 0.5), (-58.8, -36.5, math.pi * 0.5), (-58.8, -12.0, math.pi * 0.5), (-90.0, -37.0, 0.0)]
    for idx, (px, py, rot) in enumerate(pho_spots):
        instance_asset("13_BanhMi_Pho_Cart", f"Hanoi_PhoCart_{idx:02d}", c_street, (px, py, 0.0), rot_z=rot)

    # Electric scooter fleets parked neatly along sidewalk
    scooter_spots = [(-60.2, -74.0, 0.0), (-60.2, -30.0, 0.0), (-60.2, -2.0, 0.0), (-82.0, -51.0, math.pi * 0.5), (-82.0, -37.0, math.pi * 0.5), (-39.5, -14.0, 0.0)]
    for idx, (sx, sy, rot) in enumerate(scooter_spots):
        instance_asset("16_VN_Scooter_Fleet", f"Hanoi_Scooters_{idx:02d}", c_street, (sx, sy, 0.0), rot_z=rot)

    # Sidewalk civic kiosk props (bins, benches, planters, EV chargers)
    for idx, (kx, ky, rot) in enumerate([
        (-39.6, -4.0, math.pi * 0.5), (-39.6, 12.0, math.pi * 0.5), (-58.5, -79.0, math.pi * 0.5),
        (-58.5, 10.0, math.pi * 0.5), (-40.0, -36.0, math.pi * 0.5), (36.5, -28.0, 0.0),
    ]):
        instance_asset("18_Sidewalk_Kiosk_Props", f"Street_Props_{idx:02d}", c_street, (kx, ky, 0.0), rot_z=rot)

    # Hanoi Street Trees lining West Main Boulevard & Shophouse corners
    tree_assets = ["17a_Tree_Xacu", "17b_Tree_Phuong", "17c_Tree_BangLang"]
    for idx, sy in enumerate(range(-82, 20, 14)):
        instance_asset(tree_assets[idx % 3], f"Blvd_TreeW_{idx:02d}", c_street, (-58.5, sy + 2.0, 0.0), rot_z=idx * 0.5)
        if sy > -42 or sy < -22:
            instance_asset(tree_assets[(idx + 1) % 3], f"Blvd_TreeE_{idx:02d}", c_street, (-39.8, sy + 1.0, 0.0), rot_z=idx * 0.8)

    # ---------- 14_City_VN_Flags ----------
    c_flags = _fresh_col("14_City_VN_Flags", root)
    # Hero Trio Flagpole Plaza on the Marina East Point
    instance_asset("04_VN_Flagpole_Plaza", "VN_Flagpole_Plaza_Hero", c_flags, (44.0, -30.0, 0.05), rot_z=-0.35)

    # Ceremonial row of Vietnamese flags along the West Marina Quay
    for idx, fy in enumerate((-26, -34, -42, -50, -58, -66)):
        make_cylinder(f"Marina_FlagPole_{idx}", c_flags, 0.10, 0.06, 9.2, (-38.2, fy, 4.6), m["steel"], segs=12)
        make_sphere(f"Marina_FlagFin_{idx}", c_flags, 0.12, (-38.2, fy, 9.28), m["brass"], segs=10, rings=8)
        make_flag_cloth(f"Marina_Flag_{idx}", c_flags, (-38.12, fy, 8.2), 2.1, 1.4, m["flag"])

    # Classic Hanoi moss-green Flag LampPosts lining West Boulevard & Marina promenade
    for idx, ly in enumerate((-78, -58, -36, -16, 4, 22)):
        instance_asset("14_VN_Flag_LampPost", f"VN_LampW_{idx:02d}", c_flags, (-57.6, ly, 0.0), rot_z=0.0)
        if ly <= 22:
            instance_asset("14_VN_Flag_LampPost", f"VN_LampE_{idx:02d}", c_flags, (-40.4, ly, 0.0), rot_z=0.0)

    # Festive VN flag strings spanning overhead across the West Main Boulevard!
    for idx, fy in enumerate((-70, -52, -24, -6, 10)):
        instance_asset("15_Festive_Flag_String", f"VN_FlagString_{idx:02d}", c_flags, (-49.0, fy, 0.0), rot_z=0.0)

    # ---------- 99_City_Cameras_Lights (Golden Hour Lighting + 4 QA Cameras) ----------
    c_cam = _fresh_col("99_City_Cameras_Lights", root)

    # Golden Hour Hanoi Sun (low warm afternoon sun from SW-W casting rich golden shadows across beach & lake!)
    sun_data = bpy.data.lights.new("City_GoldenSun_Data", type="SUN")
    sun_data.energy = 3.6
    sun_data.color = (1.0, 0.80, 0.56)
    sun_data.angle = math.radians(1.6)
    sun_ob = bpy.data.objects.new("City_GoldenSun", sun_data)
    sun_ob.location = (-80, -90, 90)
    _aim_camera(sun_ob, (20, 20, 0))
    c_cam.objects.link(sun_ob)

    # World sky (warm sunset horizon gradient)
    world = sc.world or bpy.data.worlds.new("HanoiTechCity_World")
    sc.world = world
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    out.location = (480, 0)
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.location = (220, 0)
    bg.inputs["Strength"].default_value = 0.85
    sky = nt.nodes.new("ShaderNodeTexSky")
    sky.location = (-120, 0)
    if hasattr(sky, "sky_type"):
        sky.sky_type = "NISHITA" if "NISHITA" in [e.identifier for e in sky.bl_rna.properties["sky_type"].enum_items] else "PREETHAM"
    if "sun_elevation" in sky.inputs:
        sky.inputs["sun_elevation"].default_value = math.radians(16.0)
    if "sun_rotation" in sky.inputs:
        sky.inputs["sun_rotation"].default_value = math.radians(235.0)
    if "Sun Disc" in sky.bl_rna.properties:
        sky.sun_disc = False
    nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # 4 Required Static QA Cameras
    cams = {
        "top_ortho": _create_qa_cam(c_cam, "CAM_QA_Top_Ortho", (26.0, 15.0, 290.0), (26.0, 15.0, 0.0), ortho_scale=336.0),
        "master_aerial": _create_qa_cam(c_cam, "CAM_QA_Master_Aerial", (-128.0, -148.0, 96.0), (14.0, 20.0, 8.0), lens=29.0),
        "hanoi_street": _create_qa_cam(c_cam, "CAM_QA_Hanoi_Street", (-52.0, -82.0, 12.5), (-48.0, 28.0, 7.5), lens=28.0),
        "park_beach": _create_qa_cam(c_cam, "CAM_QA_Park_Beach", (162.0, -48.0, 46.0), (34.0, 42.0, 9.0), lens=28.0),
    }
    sc.camera = cams["master_aerial"]
    return cams
