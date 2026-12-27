"""run_stage1_stage2.py — Execute Chặng 1 (Assets) + Chặng 2 (Terrain, Assembly & 4 QA Renders) non-destructively."""
import os
import sys
import time
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from city_01_materials import build_city_materials, ensure_collection
from city_02_assets_landmarks import build_all_landmarks
from city_03_assets_hanoi_street import build_all_hanoi_street
from city_04_terrain_roads_water import build_terrain_roads_water
from city_05_city_assembly import assemble_city

OUT_BLEND = r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\blender\Master_TTGroup_HanoiTechCity_Stage2.blend"
QA_DIR = os.path.join(SCRIPT_DIR, "qa_stage2")


def main():
    t0 = time.time()
    os.makedirs(QA_DIR, exist_ok=True)

    sc = bpy.data.scenes.get("TT_Campus")
    if sc is None:
        raise RuntimeError("Scene TT_Campus not found!")

    win = bpy.context.window_manager.windows[0] if bpy.context.window_manager.windows else None
    if win is not None:
        win.scene = sc

    # Record preserved core object count before expansion
    core_col = bpy.data.collections.get("TT_Campus_Main")
    core_count_before = len(core_col.objects) if core_col else 0

    print("=== CHẶNG 1: MATERIALS, VN FLAG & 18 CITY ASSETS ===", flush=True)
    mats = build_city_materials()
    lib_col = ensure_collection("_Asset_Library_City", sc.collection)
    lib_col.hide_viewport = True
    lib_col.hide_render = True

    c1 = build_all_landmarks(lib_col, mats)
    c2 = build_all_hanoi_street(lib_col, mats)
    print(f"[OK] Built {len(c1)} landmark assets + {len(c2)} street/tree collections in _Asset_Library_City", flush=True)

    print("=== CHẶNG 2: TERRAIN, ROADS, LAKE, BEACH & 5 CITY ZONES ===", flush=True)
    build_terrain_roads_water(sc, mats)
    cams = assemble_city(sc, mats)

    # Disable old campus-only sun lights if they double-expose, or keep low
    # (Non-destructive: leave existing objects intact, adjust render engine & exposure cleanly)
    # Hide old floating black 3D label boards from render only (non-destructive)
    lbl_col = bpy.data.collections.get("TT_Campus_Labels")
    if lbl_col:
        lbl_col.hide_render = True

    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 720
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"
    if hasattr(sc.view_settings, "exposure"):
        sc.view_settings.exposure = -0.35

    sc.view_layers[0].update()

    # Safety verification: core campus untouched!
    core_count_after = len(core_col.objects) if core_col else 0
    assert core_count_after == core_count_before, f"Core count changed! {core_count_before} -> {core_count_after}"
    print(f"[SAFE] Core TT_Campus_Main strictly preserved: {core_count_after} objects unchanged.", flush=True)

    # Save NEW file (original TT_GROUP_Master.blend remains untouched!)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print(f"[SAVE] Saved {OUT_BLEND}", flush=True)

    # Render all 4 QA views
    render_jobs = [
        ("CAM_QA_Top_Ortho", os.path.join(QA_DIR, "qa_01_top_ortho.png")),
        ("CAM_QA_Master_Aerial", os.path.join(QA_DIR, "qa_02_master_aerial.png")),
        ("CAM_QA_Hanoi_Street", os.path.join(QA_DIR, "qa_03_hanoi_street.png")),
        ("CAM_QA_Park_Beach", os.path.join(QA_DIR, "qa_04_park_beach.png")),
    ]
    for cam_name, out_png in render_jobs:
        sc.camera = bpy.data.objects[cam_name]
        sc.render.filepath = out_png
        t_r = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"[RENDER] {cam_name:22s} -> {os.path.basename(out_png)} ({time.time() - t_r:.1f}s)", flush=True)

    sc.camera = cams["master_aerial"]
    print(f"=== CHẶNG 1 + 2 DONE in {time.time() - t0:.1f}s ===", flush=True)


if __name__ == "__main__":
    main()
