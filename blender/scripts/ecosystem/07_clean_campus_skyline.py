"""07_clean_campus_skyline.py — Remove the 4 distant background skyline clusters (Y > 45m) from TT_Campus and re-export campus.glb."""
import os
import sys
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import importlib.util

OUT_GLB = r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\public\models\campus.glb"
EXPORTER_PATH = os.path.join(SCRIPT_DIR, "06_export_all_cli.py")


def load_exporter():
    spec = importlib.util.spec_from_file_location("export_all_cli", EXPORTER_PATH)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.export_scene_fast


def main():
    sc = bpy.data.scenes.get("TT_Campus")
    if sc is None:
        raise RuntimeError("Scene TT_Campus not found!")

    win = bpy.context.window_manager.windows[0] if bpy.context.window_manager.windows else None
    if win is not None:
        win.scene = sc

    vl = sc.view_layers[0]
    vl.update()

    campus_col = bpy.data.collections.get("TT_Campus_Main")
    if campus_col is None:
        raise RuntimeError("Collection TT_Campus_Main not found!")

    to_remove = []
    for ob in list(campus_col.objects):
        if ob.type != "MESH":
            continue
        if ob.name == "tt.33988":
            continue
        bb = [ob.matrix_world @ Vector(b) for b in ob.bound_box]
        ys = [v.y for v in bb]
        cy = (min(ys) + max(ys)) * 0.5
        if cy > 45.0:
            to_remove.append(ob)

    count = len(to_remove)
    print(f"[CHECK] Found {count} skyline mesh objects with cy > 45.0 in TT_Campus_Main", flush=True)
    assert 900 <= count <= 1150, f"Unexpected object count to remove: {count} (expected 900..1150)"

    for ob in to_remove:
        bpy.data.objects.remove(ob, do_unlink=True)

    bpy.data.orphans_purge(do_recursive=True)
    vl.update()

    # Verify remaining non-ocean bounds via depsgraph
    dg = vl.depsgraph
    xs_all, ys_all, zs_all = [], [], []
    for inst in dg.object_instances:
        ob = inst.object
        if ob.type != "MESH" or ob.name == "tt.33988":
            continue
        mw = inst.matrix_world
        bb = [mw @ Vector(b) for b in ob.bound_box]
        xs_all.extend(v.x for v in bb)
        ys_all.extend(v.y for v in bb)
        zs_all.extend(v.z for v in bb)

    min_x, max_x = min(xs_all), max(xs_all)
    min_y, max_y = min(ys_all), max(ys_all)
    min_z, max_z = min(zs_all), max(zs_all)
    print(
        f"[BOUNDS] Remaining non-ocean TT_Campus: X=[{min_x:.1f}..{max_x:.1f}], "
        f"Y=[{min_y:.1f}..{max_y:.1f}], Z=[{min_z:.1f}..{max_z:.1f}]",
        flush=True,
    )
    assert max_y <= 26.0, f"Unexpected max Y after cleanup: {max_y:.2f} (expected <= 26.0)"

    bpy.ops.wm.save_mainfile()
    print("[SAVE] Saved TT_GROUP_Master.blend", flush=True)

    export_scene_fast = load_exporter()
    size_kb, dc = export_scene_fast("TT_Campus", OUT_GLB, skip_big_water=False)
    print(
        f"[DONE] Removed={count} | max_Y={max_y:.1f}m | campus.glb={size_kb:.1f} KB | draw_calls={dc}",
        flush=True,
    )


if __name__ == "__main__":
    main()
