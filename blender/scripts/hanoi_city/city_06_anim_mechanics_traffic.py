"""city_06_anim_mechanics_traffic.py — Ferris wheel rig, Metro dwell loop, EV/scooter traffic, marine bobbing & waving VN flags."""
import math
import random
import bpy
from mathutils import Vector
from city_01_materials import (
    ensure_collection,
    make_beveled_box,
    make_cylinder,
    make_sphere,
    make_torus,
    make_beam,
)

LOOP_FRAMES = 240
TAU = math.tau


def iter_action_fcurves(action):
    """Blender 4.x / 5.x safe iterator over all F-Curves in an Action."""
    if action is None:
        return []
    fcs = []
    if hasattr(action, "fcurves") and len(action.fcurves) > 0:
        fcs.extend(list(action.fcurves))
    elif hasattr(action, "layers"):
        for layer in action.layers:
            for strip in layer.strips:
                if hasattr(strip, "channelbags"):
                    for bag in strip.channelbags:
                        if hasattr(bag, "fcurves"):
                            fcs.extend(list(bag.fcurves))
    return fcs


def set_action_interpolation(action, interp="BEZIER"):
    for fc in iter_action_fcurves(action):
        for kp in fc.keyframe_points:
            kp.interpolation = interp
            if interp == "BEZIER":
                kp.handle_left_type = "AUTO_CLAMPED"
                kp.handle_right_type = "AUTO_CLAMPED"


def push_action_to_nla(obj, action_name: str, interp="BEZIER"):
    ad = obj.animation_data
    if ad is None or ad.action is None:
        return None
    act = ad.action
    act.name = action_name
    set_action_interpolation(act, interp)
    track = ad.nla_tracks.new()
    track.name = action_name
    strip = track.strips.new(action_name, int(act.frame_range[0]) if act.frame_range else 1, act)
    strip.blend_type = "REPLACE"
    ad.action = None
    return track


def add_driver(id_data, data_path: str, expr: str, index: int = -1):
    try:
        if index >= 0:
            fc = id_data.driver_add(data_path, index)
        else:
            fc = id_data.driver_add(data_path)
    except Exception:
        return None
    drv = fc.driver
    drv.type = "SCRIPTED"
    drv.expression = expr
    return fc


def _create_path_curve(name, col, pts_xyz, cyclic=False, resolution=24):
    old = bpy.data.objects.get(name)
    if old is not None:
        bpy.data.objects.remove(old, do_unlink=True)
    cd = bpy.data.curves.new(f"{name}_Data", type="CURVE")
    cd.dimensions = "3D"
    cd.resolution_u = resolution
    cd.use_path = True
    cd.path_duration = LOOP_FRAMES
    sp = cd.splines.new("NURBS")
    sp.points.add(len(pts_xyz) - 1)
    for i, (x, y, z) in enumerate(pts_xyz):
        sp.points[i].co = (x, y, z, 1.0)
    sp.use_cyclic_u = cyclic
    sp.use_endpoint_u = not cyclic
    ob = bpy.data.objects.new(name, cd)
    col.objects.link(ob)
    return ob


def _catmull_pt(pts, t):
    n = len(pts) - 1
    s = max(0.0, min(float(n), t * n))
    i = min(n - 1, int(s))
    u = s - i
    p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(n, i + 2)]
    u2, u3 = u * u, u * u * u
    x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3)
    y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)
    return (x, y)


def _parent_keep_local(child, parent):
    child.parent = parent
    child.matrix_parent_inverse.identity()


def rig_and_animate_ferris_wheel(sc):
    """Replace static Giant_Ferris_Wheel_Hero instance with an articulated rotating wheel + 24 gravity-upright cabins."""
    c_park = bpy.data.collections.get("11_City_Park_FerrisWheel") or sc.collection
    old_hero = bpy.data.objects.get("Giant_Ferris_Wheel_Hero")
    loc = (106.0, 92.0, 0.08)
    rot_z = -0.55
    if old_hero is not None:
        loc = tuple(old_hero.location)
        rot_z = old_hero.rotation_euler[2]
        bpy.data.objects.remove(old_hero, do_unlink=True)

    # Remove previous rigged wheel if re-run
    for ob in list(c_park.objects):
        if ob.name.startswith("FWRig_"):
            me = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if me and me.users == 0 and isinstance(me, bpy.types.Mesh):
                bpy.data.meshes.remove(me)

    m = {
        "granite_light": bpy.data.materials["HC_Granite_Light"],
        "granite_dark": bpy.data.materials["HC_Granite_Dark"],
        "white": bpy.data.materials["HC_Ferris_WhiteSteel"],
        "gold": bpy.data.materials["HC_Ferris_GoldTrim"],
        "led": bpy.data.materials["HC_Ferris_LED"],
        "led_cyan": bpy.data.materials["HC_Ferris_LEDCyan"],
        "glass": bpy.data.materials["HC_Glass_Arch"],
    }

    root = bpy.data.objects.new("FWRig_Root", None)
    root.location = loc
    root.rotation_euler = (0.0, 0.0, rot_z)
    c_park.objects.link(root)

    hub_z = 30.0
    R = 23.0

    # Static base & A-frame support legs
    for nm, ob in [
        ("b0", make_cylinder("FWRig_Base0", c_park, 15.5, 15.0, 0.6, (0, 0, 0.3), m["granite_light"], 36)),
        ("b1", make_cylinder("FWRig_Base1", c_park, 12.2, 11.8, 0.5, (0, 0, 0.85), m["granite_dark"], 36)),
        ("dk", make_beveled_box("FWRig_Deck", c_park, (13.0, 8.5, 1.4), (0, 0, 1.4), m["white"], 0.06)),
        ("dt", make_beveled_box("FWRig_DeckTrim", c_park, (13.2, 8.7, 0.25), (0, 0, 2.15), m["gold"], 0.03)),
        ("ax", make_cylinder("FWRig_HubAxle", c_park, 1.4, 1.4, 10.6, (0, 0, hub_z), m["gold"], 24, (math.pi / 2, 0, 0))),
    ]:
        _parent_keep_local(ob, root)
    for sy in (-4.4, 4.4):
        for sx in (-1, 1):
            leg = make_beam(f"FWRig_Leg_{sy}_{sx}", c_park, (sx * 11.5, sy * 1.45, 0.9), (sx * 0.4, sy, hub_z), 0.72, m["white"], 12)
            st = make_beam(f"FWRig_Strut_{sy}_{sx}", c_park, (sx * 7.2, sy * 1.25, 11.0), (sx * 0.2, sy, 18.0), 0.32, m["gold"], 8)
            _parent_keep_local(leg, root)
            _parent_keep_local(st, root)
        cr = make_beam(f"FWRig_Cross_{sy}", c_park, (-7.8, sy * 1.28, 10.5), (7.8, sy * 1.28, 10.5), 0.34, m["white"], 8)
        _parent_keep_local(cr, root)

    # Rotating wheel hub Empty (local origin at hub (0, 0, 30.0))
    hub = bpy.data.objects.new("FWRig_Wheel_Rotator", None)
    hub.location = (0.0, 0.0, hub_z)
    _parent_keep_local(hub, root)
    c_park.objects.link(hub)
    add_driver(hub, "rotation_euler", f"-((frame - 1) * {TAU:.6f} / {LOOP_FRAMES}.0)", index=1)

    rot_x = (math.pi / 2, 0.0, 0.0)
    for nm, ob in [
        ("rf", make_torus("FWRig_RimOF", c_park, R, 0.42, (0, -1.7, 0), m["white"], 48, 10, rot_x)),
        ("rb", make_torus("FWRig_RimOB", c_park, R, 0.42, (0, 1.7, 0), m["white"], 48, 10, rot_x)),
        ("if", make_torus("FWRig_RimIF", c_park, R - 2.1, 0.28, (0, -1.7, 0), m["gold"], 48, 8, rot_x)),
        ("ib", make_torus("FWRig_RimIB", c_park, R - 2.1, 0.28, (0, 1.7, 0), m["gold"], 48, 8, rot_x)),
        ("l1", make_torus("FWRig_LED1", c_park, R + 0.35, 0.14, (0, -1.95, 0), m["led"], 48, 8, rot_x)),
        ("l2", make_torus("FWRig_LED2", c_park, R - 2.1, 0.12, (0, 1.95, 0), m["led_cyan"], 48, 8, rot_x)),
    ]:
        _parent_keep_local(ob, hub)

    cabin_pivots = []
    n_cab = 24
    for i in range(n_cab):
        ang = (i / n_cab) * TAU
        px, pz = math.cos(ang) * R, math.sin(ang) * R
        ix, iz = math.cos(ang) * (R - 2.1), math.sin(ang) * (R - 2.1)
        for nm, ob in [
            ("sf", make_beam(f"FWRig_SpkF_{i:02d}", c_park, (0, -1.7, 0), (px, -1.7, pz), 0.14, m["white"], 6)),
            ("sb", make_beam(f"FWRig_SpkB_{i:02d}", c_park, (0, 1.7, 0), (px, 1.7, pz), 0.14, m["white"], 6)),
            ("ti", make_beam(f"FWRig_Tie_{i:02d}", c_park, (px, -1.7, pz), (px, 1.7, pz), 0.14, m["gold"], 6)),
            ("tr", make_beam(f"FWRig_Trs_{i:02d}", c_park, (ix, -1.7, iz), (px, -1.7, pz), 0.10, m["gold"], 6)),
        ]:
            _parent_keep_local(ob, hub)

        piv = bpy.data.objects.new(f"FWRig_CabinPivot_{i:02d}", None)
        piv.location = (px, 0.0, pz)
        _parent_keep_local(piv, hub)
        c_park.objects.link(piv)
        # Exact inverse rotation keeps every gondola 100% upright under gravity!
        add_driver(piv, "rotation_euler", f"+((frame - 1) * {TAU:.6f} / {LOOP_FRAMES}.0)", index=1)
        cabin_pivots.append(piv)

        g_cab = make_sphere(f"FWRig_CabGlass_{i:02d}", c_park, 1.25, (0, 0, -1.3), m["glass"], 12, 8, (1.0, 0.92, 0.95))
        g_cap = make_cylinder(f"FWRig_CabCap_{i:02d}", c_park, 0.92, 0.45, 0.35, (0, 0, -0.35), m["gold"], 12)
        g_bas = make_cylinder(f"FWRig_CabBase_{i:02d}", c_park, 0.78, 0.95, 0.48, (0, 0, -2.15), m["white"], 12)
        for p in (g_cab, g_cap, g_bas):
            _parent_keep_local(p, piv)

    # Animated LED pulsing rings on Ferris Wheel materials
    for m_key, base, amp, ph in [("led", 3.4, 1.6, 0.0), ("led_cyan", 2.8, 1.4, 1.57)]:
        nt = m[m_key].node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf and "Emission Strength" in bsdf.inputs:
            add_driver(bsdf.inputs["Emission Strength"], "default_value", f"{base} + {amp} * sin(2 * {TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {ph})")

    return root, hub, cabin_pivots


def animate_metro_train(sc):
    """Animate 3-car Hanoi Metro train smoothly along viaduct curve with a 45-frame station dwell."""
    c_metro = bpy.data.collections.get("10_City_Hanoi_Metro") or sc.collection
    ctrl_pts = [(-138.0, 12.0), (-94.0, 44.0), (-50.0, 78.0), (2.0, 102.0), (68.0, 114.0), (146.0, 120.0)]
    path_pts = []
    n_samples = 24
    for i in range(n_samples + 1):
        t = i / n_samples
        p = _catmull_pt(ctrl_pts, t)
        pn = _catmull_pt(ctrl_pts, min(1.0, t + 0.015))
        pp = _catmull_pt(ctrl_pts, max(0.0, t - 0.015))
        ang = math.atan2(pn[1] - pp[1], pn[0] - pp[0])
        ox, oy = math.sin(ang) * 2.0, -math.cos(ang) * 2.0
        path_pts.append((p[0] + ox, p[1] + oy, 9.92))

    curve_ob = _create_path_curve("Metro_Track_Path", c_metro, path_pts, cyclic=False, resolution=32)
    train = bpy.data.objects.get("Hanoi_Metro_Train_01")
    if train is None:
        return None

    train.location = (0.0, 0.0, 0.0)
    train.rotation_euler = (0.0, 0.0, 0.0)
    for c in list(train.constraints):
        train.constraints.remove(c)
    fp = train.constraints.new("FOLLOW_PATH")
    fp.name = "Follow_Metro_Track"
    fp.target = curve_ob
    fp.use_curve_follow = True
    fp.use_fixed_location = True
    fp.forward_axis = "FORWARD_X"
    fp.up_axis = "UP_Z"

    # Keyframe smooth arrival -> 45-frame station dwell (75..120) -> acceleration departure
    keys = [(1, 0.08), (75, 0.34), (120, 0.34), (240, 0.92)]
    for fr, val in keys:
        fp.offset_factor = val
        fp.keyframe_insert(data_path="offset_factor", frame=fr)
    push_action_to_nla(train, "ACT_Metro_Run", interp="BEZIER")
    return train


def _build_anim_scooter(name, col, body_mat):
    root = bpy.data.objects.new(name, None)
    col.objects.link(root)
    iron = bpy.data.materials["HC_Hanoi_WroughtIron"]
    steel = bpy.data.materials["HC_Stainless_Steel"]
    wood = bpy.data.materials["HC_Hanoi_DarkWood"]
    bulb = bpy.data.materials["HC_Warm_Bulb"]
    for nm, ob in [
        ("fl", make_beveled_box(f"{name}_Fl", col, (0.72, 0.42, 0.10), (0.02, 0, 0.28), iron, 0.02)),
        ("rr", make_beveled_box(f"{name}_Rr", col, (0.88, 0.46, 0.44), (-0.34, 0, 0.56), body_mat, 0.10)),
        ("st", make_beveled_box(f"{name}_St", col, (0.76, 0.38, 0.14), (-0.26, 0, 0.82), wood, 0.05)),
        ("ap", make_beveled_box(f"{name}_Ap", col, (0.34, 0.42, 0.78), (0.44, 0, 0.66), body_mat, 0.09, 2, (0, 0.22, 0))),
        ("br", make_beveled_box(f"{name}_Br", col, (0.10, 0.72, 0.08), (0.38, 0, 1.12), iron, 0.02)),
        ("lt", make_sphere(f"{name}_Lt", col, 0.09, (0.52, 0, 1.05), bulb, 10, 8)),
    ]:
        _parent_keep_local(ob, root)
    for wx in (-0.62, 0.62):
        whl = make_cylinder(f"{name}_Whl_{wx}", col, 0.24, 0.24, 0.11, (wx, 0, 0.24), iron, 14, (math.pi / 2, 0, 0))
        hub = make_cylinder(f"{name}_Hub_{wx}", col, 0.11, 0.11, 0.13, (wx, 0, 0.24), steel, 12, (math.pi / 2, 0, 0))
        _parent_keep_local(whl, root)
        _parent_keep_local(hub, root)
        # Spinning wheel driver proportional to frame cycle (radius=0.24m)
        add_driver(whl, "rotation_euler", f"(frame - 1) * {TAU * 12:.4f} / {LOOP_FRAMES}.0", index=1)
    return root


def animate_road_traffic(sc):
    """3 closed Bezier/NURBS traffic loops: West Boulevard EVs, NW Roundabout EVs & Old Quarter electric scooters."""
    c_traf = bpy.data.collections.get("15_City_Animated_Traffic")
    if c_traf is not None:
        for ob in list(c_traf.objects):
            me = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if me and me.users == 0 and isinstance(me, bpy.types.Mesh):
                bpy.data.meshes.remove(me)
    else:
        c_traf = ensure_collection("15_City_Animated_Traffic", sc.collection)

    # Seamlessly close NE viaduct spacing where spline control points widen
    c_metro = bpy.data.collections.get("10_City_Hanoi_Metro")
    if c_metro is not None:
        for ob in c_metro.objects:
            if ob.name.startswith("Metro_Viaduct_"):
                idx_s = ob.name.rsplit("_", 1)[-1]
                if idx_s.isdigit() and int(idx_s) >= 13:
                    ob.scale = (1.42, 1.0, 1.0)

    # Loop 1: West Main Boulevard 2-way elongated loop
    blvd_pts = [
        (-45.2, -84.0, 0.06), (-45.2, -40.0, 0.06), (-45.2, 6.0, 0.06), (-45.2, 24.0, 0.06),
        (-50.0, 42.0, 0.06), (-56.0, 40.0, 0.06), (-52.8, 18.0, 0.06), (-52.8, -32.0, 0.06),
        (-52.8, -84.0, 0.06), (-49.0, -90.0, 0.06),
    ]
    p_blvd = _create_path_curve("Road_Path_WestBlvd", c_traf, blvd_pts, cyclic=True, resolution=24)

    ev_assets = ["01_CEO_Luxury_Sedan", "02_VIP_Executive_SUV", "05_Staff_EV_Compact", "06_Campus_Shuttle_EV"]
    for idx, aname in enumerate(ev_assets):
        acol = bpy.data.collections.get(aname)
        if acol is None:
            continue
        emp = bpy.data.objects.new(f"Traffic_EV_{idx:02d}", None)
        emp.instance_type = "COLLECTION"
        emp.instance_collection = acol
        c_traf.objects.link(emp)
        fp = emp.constraints.new("FOLLOW_PATH")
        fp.target = p_blvd
        fp.use_curve_follow = True
        fp.use_fixed_location = True
        fp.forward_axis = "FORWARD_X"
        fp.up_axis = "UP_Z"
        phase = idx * 0.25
        add_driver(fp, "offset_factor", f"((frame - 1) / {LOOP_FRAMES}.0 + {phase:.4f}) % 1.0")

    # Loop 2: NW Roundabout circular cruise
    r_pts = [(-56.0 + math.cos(i * TAU / 16) * 11.4, 32.0 + math.sin(i * TAU / 16) * 11.4, 0.06) for i in range(16)]
    p_rnd = _create_path_curve("Road_Path_Roundabout", c_traf, r_pts, cyclic=True, resolution=16)
    for idx, aname in enumerate(["05_Staff_EV_Compact", "01_CEO_Luxury_Sedan"]):
        acol = bpy.data.collections.get(aname)
        if acol is None:
            continue
        emp = bpy.data.objects.new(f"Traffic_RndEV_{idx:02d}", None)
        emp.instance_type = "COLLECTION"
        emp.instance_collection = acol
        c_traf.objects.link(emp)
        fp = emp.constraints.new("FOLLOW_PATH")
        fp.target = p_rnd
        fp.use_curve_follow = True
        fp.use_fixed_location = True
        fp.forward_axis = "FORWARD_X"
        fp.up_axis = "UP_Z"
        phase = idx * 0.5
        add_driver(fp, "offset_factor", f"((frame - 1) / {LOOP_FRAMES}.0 + {phase:.4f}) % 1.0")

    # Loop 3: Hanoi Old Quarter scooters with spinning wheel drivers
    oq_pts = [
        (-94.0, -78.0, 0.06), (-94.0, -46.0, 0.06), (-74.0, -42.0, 0.06),
        (-98.0, -42.0, 0.06), (-126.0, -42.0, 0.06), (-126.0, -46.0, 0.06),
        (-98.0, -46.0, 0.06), (-98.0, -78.0, 0.06),
    ]
    p_oq = _create_path_curve("Road_Path_OldQuarter", c_traf, oq_pts, cyclic=True, resolution=16)
    sc_mats = [bpy.data.materials["HC_Scooter_White"], bpy.data.materials["HC_Scooter_Mint"], bpy.data.materials["HC_Scooter_Navy"]]
    for idx, smat in enumerate(sc_mats):
        sc_ob = _build_anim_scooter(f"Traffic_Scooter_{idx:02d}", c_traf, smat)
        fp = sc_ob.constraints.new("FOLLOW_PATH")
        fp.target = p_oq
        fp.use_curve_follow = True
        fp.use_fixed_location = True
        fp.forward_axis = "FORWARD_X"
        fp.up_axis = "UP_Z"
        phase = idx * 0.333
        add_driver(fp, "offset_factor", f"((frame - 1) / {LOOP_FRAMES}.0 + {phase:.4f}) % 1.0")

    return c_traf


def animate_marine_fleet(sc):
    """Add gentle ocean heave/pitch/roll to moored Marina boats + 2 cruising boats in the South-East open bay."""
    c_mar = bpy.data.collections.get("07_Vehicles_Marine")
    if c_mar is not None:
        for idx, ob in enumerate(c_mar.objects):
            if ob.instance_type == "COLLECTION" and ob.instance_collection:
                cname = ob.instance_collection.name
                if any(k in cname for k in ("Yacht", "Cruiser", "Water_Taxi", "Tender", "Patrol", "JetSki")):
                    bz = ob.location.z
                    brx, bry = ob.rotation_euler.x, ob.rotation_euler.y
                    ph = idx * 1.15
                    add_driver(ob, "location", f"{bz:.4f} + 0.075 * sin({TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {ph:.2f})", 2)
                    add_driver(ob, "rotation_euler", f"{brx:.4f} + 0.014 * sin({TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {ph + 0.8:.2f})", 0)
                    add_driver(ob, "rotation_euler", f"{bry:.4f} + 0.025 * cos({TAU:.6f} * (frame - 1) / {LOOP_FRAMES}.0 + {ph + 1.4:.2f})", 1)

    c_traf = bpy.data.collections.get("15_City_Animated_Traffic") or ensure_collection("15_City_Animated_Traffic", sc.collection)
    bay_pts = [
        (78.0, -68.0, -2.26), (118.0, -82.0, -2.26), (160.0, -64.0, -2.26),
        (166.0, -40.0, -2.26), (124.0, -34.0, -2.26), (82.0, -46.0, -2.26),
    ]
    p_bay = _create_path_curve("Bay_Cruise_Path", c_traf, bay_pts, cyclic=True, resolution=24)
    for idx, aname in enumerate(["02_VIP_Sport_Cruiser", "03_Electric_Water_Taxi"]):
        acol = bpy.data.collections.get(aname)
        if acol is None:
            continue
        emp = bpy.data.objects.new(f"Bay_Cruiser_{idx:02d}", None)
        emp.instance_type = "COLLECTION"
        emp.instance_collection = acol
        c_traf.objects.link(emp)
        fp = emp.constraints.new("FOLLOW_PATH")
        fp.target = p_bay
        fp.use_curve_follow = True
        fp.use_fixed_location = True
        fp.forward_axis = "FORWARD_X"
        fp.up_axis = "UP_Z"
        phase = idx * 0.48
        add_driver(fp, "offset_factor", f"((frame - 1) / {LOOP_FRAMES}.0 + {phase:.4f}) % 1.0")


def animate_vn_flags(sc):
    """Attach pinned Wave modifiers to every Vietnamese flag mesh across _Asset_Library_City and 14_City_VN_Flags."""
    rng = random.Random(2026)
    count = 0
    seen = set()
    for cname in ("_Asset_Library_City", "14_City_VN_Flags"):
        col = bpy.data.collections.get(cname)
        if col is None:
            continue
        for ob in col.all_objects:
            if ob.name in seen or ob.type != "MESH":
                continue
            if "Flag" not in ob.name or "Pole" in ob.name or "Fin" in ob.name or "Arm" in ob.name:
                continue
            if "Pin_Pole" not in ob.vertex_groups:
                continue
            seen.add(ob.name)
            old_mod = ob.modifiers.get("VN_Flag_Wave")
            if old_mod:
                ob.modifiers.remove(old_mod)
            wm = ob.modifiers.new("VN_Flag_Wave", "WAVE")
            wm.use_x = True
            wm.use_y = False
            wm.use_normal = True
            wm.use_cyclic = True
            wm.vertex_group = "Pin_Pole"
            wm.invert_vertex_group = True
            wm.height = 0.085
            wm.width = 1.4
            wm.narrowness = 1.75
            wm.speed = 0.25
            wm.time_offset = rng.uniform(0.0, 20.0)
            count += 1
    print(f"[ANIM] Attached Wave wind modifiers to {count} Vietnamese flags (Pin_Pole locked).", flush=True)
    return count


def run_mechanics_traffic(sc):
    _, hub, cabin_pivots = rig_and_animate_ferris_wheel(sc)
    train = animate_metro_train(sc)
    animate_road_traffic(sc)
    animate_marine_fleet(sc)
    flag_count = animate_vn_flags(sc)
    return {"ferris_hub": hub, "cabin_pivots": cabin_pivots, "metro_train": train, "flag_count": flag_count}
