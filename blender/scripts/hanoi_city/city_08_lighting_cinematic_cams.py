"""city_08_lighting_cinematic_cams.py — Golden Hour lighting, 3000K warm street lights & 3 animated cinematic flythrough cameras."""
import math
import bpy
from mathutils import Vector
from city_01_materials import ensure_collection
from city_06_anim_mechanics_traffic import LOOP_FRAMES, push_action_to_nla


def _add_point_light(col, name, loc_xyz, energy=280.0, color=(1.0, 0.76, 0.44), radius=0.45):
    ld = bpy.data.lights.new(f"{name}_Data", type="POINT")
    ld.energy = energy
    ld.color = color
    ld.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc_xyz
    col.objects.link(ob)
    return ob


def _create_fly_camera(col, name, cam_keys, target_keys, lens=28.0, fstop=4.8):
    for nm in (name, f"{name}_Target"):
        old = bpy.data.objects.get(nm)
        if old is not None:
            bpy.data.objects.remove(old, do_unlink=True)

    tgt = bpy.data.objects.new(f"{name}_Target", None)
    tgt.location = target_keys[0][1]
    col.objects.link(tgt)

    cd = bpy.data.cameras.new(f"{name}_Data")
    cd.lens = lens
    cd.clip_start = 0.25
    cd.clip_end = 1500.0
    cd.dof.use_dof = True
    cd.dof.focus_object = tgt
    cd.dof.aperture_fstop = fstop

    cam = bpy.data.objects.new(name, cd)
    cam.location = cam_keys[0][1]
    col.objects.link(cam)

    tr = cam.constraints.new("TRACK_TO")
    tr.target = tgt
    tr.track_axis = "TRACK_NEGATIVE_Z"
    tr.up_axis = "UP_Y"

    for fr, loc in cam_keys:
        cam.location = loc
        cam.keyframe_insert("location", frame=fr)
    for fr, loc in target_keys:
        tgt.location = loc
        tgt.keyframe_insert("location", frame=fr)

    push_action_to_nla(cam, f"ACT_{name}", "BEZIER")
    push_action_to_nla(tgt, f"ACT_{name}_Target", "BEZIER")
    return cam, tgt


def setup_lighting_and_cinematic_cams(sc):
    c_cam = ensure_collection("99_City_Cameras_Lights", sc.collection)

    # Clear old 3000K accents if re-run
    for ob in list(c_cam.objects):
        if ob.name.startswith("City_Lamp3000K_"):
            bpy.data.objects.remove(ob, do_unlink=True)

    # Refine Golden Hour Hanoi sun
    sun = bpy.data.objects.get("City_GoldenSun")
    if sun and sun.data:
        sun.data.energy = 3.8
        sun.data.color = (1.0, 0.78, 0.52)
        sun.data.angle = math.radians(1.8)
        sun.location = (-85, -95, 78)
        sun.rotation_euler = (Vector((24, 24, 0)) - sun.location).to_track_quat("-Z", "Y").to_euler()

    # 14 Warm 3000K accent point lights (Hanoi boulevard, Trà đá, Red Lotus Bridge, Pavilion, Ferris Wheel, Flag Plaza)
    lamp_spots = [
        (-56.0, -70.0, 5.8, 360.0), (-56.0, -52.0, 5.8, 360.0), (-56.0, -24.0, 5.8, 360.0),
        (-56.0, -6.0, 5.8, 360.0), (-42.0, -34.0, 5.8, 320.0), (-42.0, 12.0, 5.8, 320.0),
        (-59.5, -64.0, 2.8, 220.0), (-59.5, -18.0, 2.8, 220.0),  # Trà đá glow
        (38.0, 62.0, 4.2, 420.0),   # Red Lotus Bridge warm lacquer highlight
        (74.0, 68.0, 4.8, 480.0),   # Lakeside Pavilion
        (106.0, 92.0, 16.0, 950.0), # Giant Ferris Wheel deck glow
        (44.0, -30.0, 6.5, 420.0),  # VN Flagpole Plaza
        (96.0, -18.0, 4.5, 320.0),  # Beach boardwalk
        (-48.0, 78.0, 14.5, 680.0), # Hanoi Metro Station glow
    ]
    for idx, (lx, ly, lz, pwr) in enumerate(lamp_spots):
        _add_point_light(c_cam, f"City_Lamp3000K_{idx:02d}", (lx, ly, lz), energy=pwr)

    # 3 Animated Cinematic Flythrough Cameras (240 frames @ 30 FPS)
    cam1, _ = _create_fly_camera(
        c_cam,
        "CAM_FLY_01_Hero_Panorama",
        cam_keys=[
            (1,   (118.0, -124.0, 58.0)),
            (60,  (24.0, -138.0, 48.0)),
            (120, (-104.0, -122.0, 62.0)),
            (180, (-132.0, -48.0, 78.0)),
            (240, (-118.0, 8.0, 74.0)),
        ],
        target_keys=[
            (1,   (12.0, 16.0, 12.0)),
            (120, (4.0, 20.0, 16.0)),
            (240, (24.0, 42.0, 16.0)),
        ],
        lens=28.0,
        fstop=5.6,
    )

    cam2, _ = _create_fly_camera(
        c_cam,
        "CAM_FLY_02_Hanoi_Street_To_Metro",
        cam_keys=[
            (1,   (-49.2, -76.0, 6.2)),
            (85,  (-49.0, -32.0, 6.8)),
            (165, (-49.5, 6.0, 12.5)),
            (240, (-54.0, 28.0, 18.0)),
        ],
        target_keys=[
            (1,   (-50.0, -24.0, 6.0)),
            (95,  (-49.0, 44.0, 11.5)),
            (180, (-48.0, 78.0, 12.0)),
            (240, (-42.0, 82.0, 13.0)),
        ],
        lens=26.0,
        fstop=4.5,
    )

    cam3, _ = _create_fly_camera(
        c_cam,
        "CAM_FLY_03_Park_Lotus_Beach",
        cam_keys=[
            (1,   (6.0, 48.0, 9.5)),
            (80,  (56.0, 14.0, 26.0)),
            (160, (124.0, -8.0, 36.0)),
            (240, (158.0, -34.0, 42.0)),
        ],
        target_keys=[
            (1,   (46.0, 64.0, 3.0)),
            (120, (98.0, 86.0, 24.0)),
            (240, (32.0, 40.0, 12.0)),
        ],
        lens=25.0,
        fstop=5.0,
    )

    # Set hero flythrough camera active by default
    sc.camera = cam1
    print("[CAM] Created 14 warm 3000K lights + 3 animated flythrough cameras (CAM_FLY_01..03).", flush=True)
    return {"fly1": cam1, "fly2": cam2, "fly3": cam3}
