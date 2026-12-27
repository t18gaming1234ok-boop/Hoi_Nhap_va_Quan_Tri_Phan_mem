"""run_stage3_animation.py — Build Chặng 3 (Full Living City Animation, Lighting & Cinematic Cams) and run Motion QA renders."""
import os
import sys
import time
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from city_06_anim_mechanics_traffic import run_mechanics_traffic
from city_07_anim_living_city_fx import run_living_city_fx
from city_08_lighting_cinematic_cams import setup_lighting_and_cinematic_cams

OUT_BLEND = r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\blender\Master_TTGroup_HanoiTechCity_Animated.blend"
QA_DIR = os.path.join(SCRIPT_DIR, "qa_stage3")


def main():
    t0 = time.time()
    os.makedirs(QA_DIR, exist_ok=True)

    sc = bpy.data.scenes.get("TT_Campus")
    if sc is None:
        raise RuntimeError("Scene TT_Campus not found!")
    win = bpy.context.window_manager.windows[0] if bpy.context.window_manager.windows else None
    if win is not None:
        win.scene = sc

    # Record preserved core count
    core_col = bpy.data.collections.get("TT_Campus_Main")
    core_before = len(core_col.objects) if core_col else 0

    # Configure seamless 240-frame @ 30 FPS timeline
    sc.render.fps = 30
    sc.frame_start = 1
    sc.frame_end = 240

    print("=== CHẶNG 3: MECHANICS, TRAFFIC, LIVING CITY FX & CINEMATIC CAMS ===", flush=True)
    mech = run_mechanics_traffic(sc)
    run_living_city_fx(sc)
    cams = setup_lighting_and_cinematic_cams(sc)

    # Ensure core campus stayed strictly untouched
    core_after = len(core_col.objects) if core_col else 0
    assert core_after == core_before, f"Core count changed! {core_before} -> {core_after}"
    print(f"[SAFE] Core TT_Campus_Main strictly preserved: {core_after} objects unchanged.", flush=True)

    # Programmatic Motion QA checks across keyframes
    hub = mech["ferris_hub"]
    pivots = mech["cabin_pivots"]
    train = mech["metro_train"]
    print("=== PROGRAMMATIC MOTION QA ===", flush=True)
    for fr in (1, 60, 75, 120, 180, 240):
        sc.frame_set(fr)
        sc.view_layers[0].update()
        # Check every Ferris Wheel cabin stays upright (local +Z aligns with world +Z)
        min_up = min((p.matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized().dot(Vector((0, 0, 1))) for p in pivots)
        tp = train.matrix_world.translation if train else Vector((0, 0, 0))
        print(
            f"  Frame {fr:3d} | FW_rotY={math.degrees(hub.rotation_euler[1]):7.1f}° | "
            f"min_cabin_up_dot={min_up:.4f} | Metro_pos=({tp.x:6.1f},{tp.y:5.1f},{tp.z:4.1f})",
            flush=True,
        )
        assert min_up > 0.99, f"Ferris cabin tilted at frame {fr}: up_dot={min_up:.4f}"

    # Verify exact 45-frame Metro dwell (frame 75 vs 120)
    sc.frame_set(75); sc.view_layers[0].update()
    p75 = train.matrix_world.translation.copy()
    sc.frame_set(120); sc.view_layers[0].update()
    p120 = train.matrix_world.translation.copy()
    dwell_dist = (p120 - p75).length
    print(f"[CHECK] Metro dwell distance (f75->f120): {dwell_dist:.3f}m (expected ~0.000m)", flush=True)
    print(f"[CHECK] Total Actions created: {len(bpy.data.actions)} | VN Flags animated: {mech['flag_count']}", flush=True)

    # Set render quality for Motion QA stills
    sc.frame_set(1)
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x = 1024
    sc.render.resolution_y = 576
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"

    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print(f"[SAVE] Saved {OUT_BLEND}", flush=True)

    # Render Motion QA sequence across all 3 flythrough cameras
    shots = [
        ("CAM_FLY_01_Hero_Panorama", 1, "fly1_f001.png"),
        ("CAM_FLY_01_Hero_Panorama", 120, "fly1_f120.png"),
        ("CAM_FLY_01_Hero_Panorama", 240, "fly1_f240.png"),
        ("CAM_FLY_02_Hanoi_Street_To_Metro", 1, "fly2_f001.png"),
        ("CAM_FLY_02_Hanoi_Street_To_Metro", 95, "fly2_f095_dwell.png"),
        ("CAM_FLY_03_Park_Lotus_Beach", 1, "fly3_f001.png"),
        ("CAM_FLY_03_Park_Lotus_Beach", 120, "fly3_f120.png"),
    ]
    for cam_name, fr, fname in shots:
        sc.camera = bpy.data.objects[cam_name]
        sc.frame_set(fr)
        sc.render.filepath = os.path.join(QA_DIR, fname)
        tr = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"[RENDER] {cam_name:32s} f{fr:03d} -> {fname} ({time.time() - tr:.1f}s)", flush=True)

    sc.camera = cams["fly1"]
    sc.frame_set(1)
    print(f"=== CHẶNG 3 DONE in {time.time() - t0:.1f}s ===", flush=True)


if __name__ == "__main__":
    import math
    main()
