"""city_07_anim_living_city_fx.py — Animated Trà Đá locals, strolling pedestrians, flapping seagulls, Koi fish, Phở steam & 4D water."""
import math
import random
import bpy
from city_01_materials import (
    ensure_collection,
    make_beveled_box,
    make_cylinder,
    make_sphere,
    _hex,
    _make_mat,
)
from city_06_anim_mechanics_traffic import (
    LOOP_FRAMES,
    TAU,
    add_driver,
    push_action_to_nla,
    _create_path_curve,
    _parent_keep_local,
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


def animate_trada_locals(c_fx):
    """8 lively seated locals sipping iced tea & chatting on Hanoi sidewalk stools."""
    skin = _make_mat("HC_NPC_Skin", _hex("#E8C2A2"), roughness=0.58)
    hair = _make_mat("HC_NPC_Hair", _hex("#231E1C"), roughness=0.68)
    shirts = [
        _make_mat("HC_NPC_Shirt1", _hex("#3A6EA5"), roughness=0.76),
        _make_mat("HC_NPC_Shirt2", _hex("#EAE4D8"), roughness=0.78),
        _make_mat("HC_NPC_Shirt3", _hex("#D96B4C"), roughness=0.74),
        _make_mat("HC_NPC_Shirt4", _hex("#3C8D73"), roughness=0.75),
    ]
    pants = _make_mat("HC_NPC_Pants", _hex("#2B3440"), roughness=0.80)

    trada_spots = [
        (-59.8, -68.0), (-59.5, -60.5), (-59.8, -24.5), (-59.5, -16.5),
        (-59.8, -7.5), (-59.6, 2.0), (-60.3, -68.6), (-60.1, -15.8),
    ]
    for i, (tx, ty) in enumerate(trada_spots):
        side = 1 if i % 2 == 0 else -1
        px, py = tx + side * 0.62, ty - 0.35 * side
        root = bpy.data.objects.new(f"NPC_TraDa_{i:02d}", None)
        root.location = (px, py, 0.0)
        root.rotation_euler = (0.0, 0.0, math.atan2(ty - py, tx - px))
        c_fx.objects.link(root)

        legs = make_beveled_box(f"NPC_TD_Legs_{i}", c_fx, (0.38, 0.32, 0.34), (0.08, 0, 0.30), pants, 0.05)
        torso = make_beveled_box(f"NPC_TD_Torso_{i}", c_fx, (0.24, 0.34, 0.48), (-0.04, 0, 0.66), shirts[i % len(shirts)], 0.06)
        head = make_sphere(f"NPC_TD_Head_{i}", c_fx, 0.125, (-0.02, 0, 1.04), skin, 12, 8)
        cap = make_sphere(f"NPC_TD_Hair_{i}", c_fx, 0.132, (-0.04, 0, 1.08), hair, 10, 6, (1, 1, 0.72))
        arm_r = make_beveled_box(f"NPC_TD_ArmR_{i}", c_fx, (0.34, 0.10, 0.10), (0.12, -0.18, 0.72), shirts[i % len(shirts)], 0.03)
        for p in (legs, torso, head, cap, arm_r):
            _parent_keep_local(p, root)

        # Gentle breathing + chatting head nod + iced-tea sip Bezier loop
        ph = (i * 31) % LOOP_FRAMES
        torso.rotation_euler = (0, 0, 0)
        for fr, rx, ry in [(1, 0.0, 0.0), (60, 0.04, 0.05), (120, -0.02, -0.02), (180, 0.03, 0.04), (240, 0.0, 0.0)]:
            torso.rotation_euler = (rx, ry, 0.0)
            torso.keyframe_insert("rotation_euler", frame=fr)
        push_action_to_nla(torso, f"ACT_NPC_TraDa_Idle_{i:02d}", "BEZIER")

        add_driver(head, "rotation_euler", f"0.18 * sin({TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {ph * 0.1:.2f})", 2)
        add_driver(head, "rotation_euler", f"0.07 * sin(2 * {TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {ph * 0.07:.2f})", 1)
        add_driver(arm_r, "rotation_euler", f"-0.35 * max(0.0, sin({TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {i * 0.9:.2f}))", 1)


def animate_pedestrians(c_fx):
    """8 strolling NPCs along Hanoi sidewalk, Red Lotus Bridge arch, and East Beach boardwalk."""
    # Path 1: Hanoi West Sidewalk
    p_sw = _create_path_curve("Walk_Hanoi_Sidewalk", c_fx, [
        (-61.5, -80.0, 0.0), (-61.5, -44.0, 0.0), (-61.5, -10.0, 0.0), (-61.5, 10.0, 0.0),
        (-63.2, 10.0, 0.0), (-63.2, -20.0, 0.0), (-63.2, -55.0, 0.0), (-63.2, -80.0, 0.0),
    ], cyclic=True, resolution=20)

    # Path 2: Red Lotus Bridge exact parabolic arch (centered at (38, 62), rot_z=0.38, length=34, peak=2.6)
    br_pts = []
    rot = 0.38
    ca, sa = math.cos(rot), math.sin(rot)
    for k in range(13):
        lx = -17.0 + (k / 12.0) * 34.0
        t = lx / 17.0
        lz = 2.6 * max(0.0, 1.0 - t * t) + 0.38
        br_pts.append((38.0 + lx * ca, 62.0 + lx * sa, lz))
    p_br = _create_path_curve("Walk_RedLotus_Bridge", c_fx, br_pts, cyclic=False, resolution=20)

    # Path 3: East Beach promenade
    p_bh = _create_path_curve("Walk_Beach_Boardwalk", c_fx, [
        (70.0, -24.0, -0.02), (82.0, -18.0, -0.02), (94.0, -8.0, -0.02),
        (98.0, 22.0, -0.02), (108.0, 38.0, -0.02), (120.0, 52.0, -0.02),
    ], cyclic=False, resolution=20)

    char_names = [
        "08_CAMPUS_VISITOR", "06_UIUX_Designer", "07_Web_Frontend", "05_VIP_CLIENT_M",
        "06_VIP_CLIENT_F", "02_3D_Artist", "07_CAFE_BARISTA", "01_Game_Director",
    ]
    specs = [
        (p_sw, 0.05, True), (p_sw, 0.32, True), (p_sw, 0.62, True), (p_sw, 0.85, True),
        (p_br, 0.15, False), (p_br, 0.72, False),
        (p_bh, 0.12, False), (p_bh, 0.68, False),
    ]
    for idx, (path, phase, cyclic) in enumerate(specs):
        cname = char_names[idx % len(char_names)]
        acol = bpy.data.collections.get(cname)
        if acol is None:
            continue
        emp = bpy.data.objects.new(f"NPC_Walker_{idx:02d}", None)
        emp.instance_type = "COLLECTION"
        emp.instance_collection = acol
        c_fx.objects.link(emp)
        fp = emp.constraints.new("FOLLOW_PATH")
        fp.target = path
        fp.use_curve_follow = True
        fp.use_fixed_location = True
        fp.forward_axis = "FORWARD_Y"
        fp.up_axis = "UP_Z"
        if cyclic:
            add_driver(fp, "offset_factor", f"((frame - 1) / {LOOP_FRAMES}.0 + {phase:.3f}) % 1.0")
        else:
            # Smooth ping-pong walk across bridge & beach with exact seamless loop
            add_driver(fp, "offset_factor", f"0.5 + 0.42 * sin({TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {phase * TAU:.3f})")
        # Natural stride bounce
        add_driver(emp, "delta_location", f"0.045 * abs(sin(12 * {TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {idx:.1f}))", 2)


def animate_seagulls_and_koi(c_fx):
    """6 articulated flapping seagulls orbiting sky + 10 swimming Koi fish inside Lotus Lake."""
    white = _make_mat("HC_Gull_White", _hex("#F6F8FA"), roughness=0.45)
    wing_tip = _make_mat("HC_Gull_Slate", _hex("#6E7B8B"), roughness=0.48)
    koi_or = _make_mat("HC_Koi_Orange", _hex("#F06224"), roughness=0.28)
    koi_gd = _make_mat("HC_Koi_Gold", _hex("#F4BD34"), roughness=0.28)

    # 6 Flapping Seagulls
    orbits = [
        (30.0, -32.0, 22.0, 26.0, 0.0),
        (52.0, -18.0, 26.0, 32.0, 1.1),
        (88.0, 18.0, 28.0, 24.0, 2.2),
        (-14.0, 4.0, 48.0, 22.0, 3.3),
        (42.0, 62.0, 20.0, 28.0, 4.4),
        (112.0, 86.0, 42.0, 26.0, 5.5),
    ]
    for i, (cx, cy, z0, rad, ph) in enumerate(orbits):
        pts = [(cx + math.cos(k * TAU / 12) * rad, cy + math.sin(k * TAU / 12) * rad * 0.78, z0 + math.sin(k * TAU / 6) * 2.2) for k in range(12)]
        path = _create_path_curve(f"Seagull_Path_{i}", c_fx, pts, cyclic=True, resolution=16)

        root = bpy.data.objects.new(f"FX_Seagull_{i:02d}", None)
        c_fx.objects.link(root)
        body = make_sphere(f"FX_GullBody_{i}", c_fx, 0.28, (0, 0, 0), white, 10, 6, (2.2, 0.72, 0.62))
        _parent_keep_local(body, root)

        for sx in (-1, 1):
            piv = bpy.data.objects.new(f"FX_GullWingPiv_{i}_{sx}", None)
            piv.location = (0.0, sx * 0.14, 0.05)
            _parent_keep_local(piv, root)
            c_fx.objects.link(piv)
            wing = make_beveled_box(f"FX_GullWing_{i}_{sx}", c_fx, (0.48, 1.05, 0.06), (0.0, sx * 0.52, 0.0), wing_tip if sx > 0 else white, 0.02)
            _parent_keep_local(wing, piv)
            add_driver(piv, "rotation_euler", f"{sx * 0.52:.3f} * sin(8 * {TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {ph:.2f})", 0)

        fp = root.constraints.new("FOLLOW_PATH")
        fp.target = path
        fp.use_curve_follow = True
        fp.use_fixed_location = True
        fp.forward_axis = "FORWARD_X"
        fp.up_axis = "UP_Z"
        add_driver(fp, "offset_factor", f"((frame - 1) / {LOOP_FRAMES}.0 + {i / 6.0:.3f}) % 1.0")
        root.rotation_euler[0] = 0.22  # gentle inward bank

    # 10 Swimming Koi Fish just beneath Lotus Lake surface (Z = +0.02)
    for k in range(10):
        kx = 24.0 + (k % 5) * 9.5
        ky = 46.0 + (k // 5) * 14.0
        kr = 3.2 + (k % 3) * 1.4
        pts = [(kx + math.cos(j * TAU / 10) * kr, ky + math.sin(j * TAU / 10) * kr * 0.85, 0.02) for j in range(10)]
        path = _create_path_curve(f"Koi_Path_{k}", c_fx, pts, cyclic=True, resolution=12)
        fish = make_sphere(f"FX_Koi_{k:02d}", c_fx, 0.22, (0, 0, 0), koi_or if k % 2 == 0 else koi_gd, 10, 6, (2.4, 0.72, 0.48))
        fp = fish.constraints.new("FOLLOW_PATH")
        fp.target = path
        fp.use_curve_follow = True
        fp.use_fixed_location = True
        fp.forward_axis = "FORWARD_X"
        fp.up_axis = "UP_Z"
        add_driver(fp, "offset_factor", f"((frame - 1) / {LOOP_FRAMES}.0 + {k * 0.1:.2f}) % 1.0")
        add_driver(fish, "delta_rotation_euler", f"0.22 * sin(10 * {TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {k:.1f})", 2)


def animate_steam_breeze_and_water(sc, c_fx):
    """Phở cart steam puffs, gentle sea breeze on palms/trees, 4D water shimmer & bobbing lotus pads."""
    steam_mat = _make_mat("HC_Pho_Steam", _hex("#F8F6F2"), roughness=0.95, alpha=0.22)
    # 4 Phở carts
    pho_spots = [(-58.8, -51.0), (-58.8, -36.5), (-58.8, -12.0), (-90.0, -37.0)]
    for i, (px, py) in enumerate(pho_spots):
        for p in range(3):
            puff = make_sphere(f"FX_PhoSteam_{i}_{p}", c_fx, 0.24, (px + 0.3, py, 1.55), steam_mat, 10, 8)
            phase = p / 3.0
            add_driver(puff, "location", f"1.55 + 1.45 * (((frame - 1) / {LOOP_FRAMES}.0 * 2.0 + {phase:.3f}) % 1.0)", 2)
            s_expr = f"0.55 + 1.15 * (((frame - 1) / {LOOP_FRAMES}.0 * 2.0 + {phase:.3f}) % 1.0)"
            add_driver(puff, "scale", s_expr, 0)
            add_driver(puff, "scale", s_expr, 1)
            add_driver(puff, "scale", s_expr, 2)

    # Gentle sea breeze sway on trees & beach palms
    for cname in ("11_City_Park_FerrisWheel", "12_City_Urban_Beach", "13_City_Hanoi_Street"):
        col = bpy.data.collections.get(cname)
        if col is None:
            continue
        for idx, ob in enumerate(col.objects):
            if any(k in ob.name for k in ("Park_Tree_", "Blvd_Tree", "Beach_PalmF_")):
                ph = idx * 0.73
                add_driver(ob, "delta_rotation_euler", f"0.018 * sin(2 * {TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {ph:.2f})", 0)
                add_driver(ob, "delta_rotation_euler", f"0.014 * cos(2 * {TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {ph + 0.9:.2f})", 1)

    # Animate 4D Noise W socket on Lotus Lake water shader for continuous sunset shimmer!
    water_mat = bpy.data.materials.get("HC_Lotus_Water")
    if water_mat and water_mat.node_tree:
        for node in water_mat.node_tree.nodes:
            if node.type == "TEX_NOISE" and node.noise_dimensions == "4D":
                add_driver(node.inputs["W"], "default_value", f"0.85 * sin({TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0)")

    # Gently bob floating lotus pads & blooms on the lake surface
    c_park = bpy.data.collections.get("11_City_Park_FerrisWheel")
    if c_park is not None:
        for idx, ob in enumerate(c_park.objects):
            if ob.name.startswith("Lake_Lotus"):
                bz = ob.location.z
                add_driver(ob, "location", f"{bz:.4f} + 0.022 * sin(2 * {TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {idx * 0.6:.2f})", 2)


def run_living_city_fx(sc):
    c_fx = _fresh_col("16_City_Living_FX", sc.collection)
    animate_trada_locals(c_fx)
    animate_pedestrians(c_fx)
    animate_seagulls_and_koi(c_fx)
    animate_steam_breeze_and_water(sc, c_fx)
    print("[ANIM] Populated 16_City_Living_FX (Trà đá locals, pedestrians, seagulls, Koi, Phở steam, breeze & 4D water).", flush=True)
    return c_fx
