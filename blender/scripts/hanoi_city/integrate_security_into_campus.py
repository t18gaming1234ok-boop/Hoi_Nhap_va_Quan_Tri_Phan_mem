"""integrate_security_into_campus.py — Append full TT_Security_FC complex directly into TT_Campus overview
at the East-South gateway (49.5, -11.8, 0.14) with zero overlap, preserving all SOC CCTV textures."""
import os
import bpy
from mathutils import Vector, Matrix

MASTER_SRC = r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\blender\TT_GROUP_Master.blend"
TARGET_COL_NAME = "17_City_Security_Complex"
OFFSET = Vector((49.5, -11.8, 0.14))


def remove_collection_tree(col_name: str):
    old = bpy.data.collections.get(col_name)
    if old is None:
        return
    for ob in list(old.all_objects):
        me = ob.data
        bpy.data.objects.remove(ob, do_unlink=True)
        if me and me.users == 0 and isinstance(me, bpy.types.Mesh):
            bpy.data.meshes.remove(me)
    bpy.data.collections.remove(old)


def main():
    sc = bpy.data.scenes.get("TT_Campus")
    if sc is None:
        raise RuntimeError("Scene TT_Campus not found!")
    win = bpy.context.window_manager.windows[0] if bpy.context.window_manager.windows else None
    if win is not None:
        win.scene = sc

    # 1. Clean any prior integration (idempotent)
    remove_collection_tree(TARGET_COL_NAME)

    # 2. Append TT_Security_FC collection from TT_GROUP_Master.blend
    with bpy.data.libraries.load(MASTER_SRC, link=False) as (data_from, data_to):
        if "TT_Security_FC" not in data_from.collections:
            raise RuntimeError("TT_Security_FC collection not found in TT_GROUP_Master.blend!")
        data_to.collections = ["TT_Security_FC"]

    appended = data_to.collections[0]
    appended.name = TARGET_COL_NAME
    sc.collection.children.link(appended)

    # 3. Remove 400x400m studio backdrop mesh(es) so real campus ground/ocean shows cleanly
    removed_bd = 0
    for ob in list(appended.all_objects):
        if ob.type != "MESH":
            continue
        is_bd = False
        if max(ob.dimensions) > 60.0:
            is_bd = True
        for sl in ob.material_slots:
            if sl.material and "backdrop" in sl.material.name.lower():
                is_bd = True
        if is_bd:
            me = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if me and me.users == 0 and isinstance(me, bpy.types.Mesh):
                bpy.data.meshes.remove(me)
            removed_bd += 1
    print(f"[CLEAN] Removed {removed_bd} studio backdrop mesh(es) from {TARGET_COL_NAME}", flush=True)

    # 4. Also check if any FC_* material has a procedural node we should leave intact or ensure packed images exist
    img_count = 0
    for mat in bpy.data.materials:
        if mat.name.startswith("FC_") and mat.node_tree:
            for n in mat.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image is not None:
                    img_count += 1
                    if not n.image.packed_file and os.path.isfile(bpy.path.abspath(n.image.filepath)):
                        n.image.pack()
    print(f"[TEX] Verified {img_count} FC_* image texture nodes (SOC CCTV / signage)", flush=True)

    # 5. Shift all root objects in 17_City_Security_Complex to exact East-South Campus Gateway
    moved = 0
    for ob in appended.all_objects:
        if ob.parent is None:
            ob.location = ob.location + OFFSET
            moved += 1
    sc.view_layers[0].update()

    xs, ys, zs = [], [], []
    for ob in appended.all_objects:
        if ob.type != "MESH":
            continue
        bb = [ob.matrix_world @ Vector(b) for b in ob.bound_box]
        xs.extend(v.x for v in bb)
        ys.extend(v.y for v in bb)
        zs.extend(v.z for v in bb)
    print(
        f"[PLACED] {TARGET_COL_NAME} (roots={moved}): "
        f"X=[{min(xs):.2f}..{max(xs):.2f}] Y=[{min(ys):.2f}..{max(ys):.2f}] Z=[{min(zs):.2f}..{max(zs):.2f}]",
        flush=True,
    )

    # 6. Hide redundant tiny Gate_SecurityPro placeholder (non-destructive)
    old_gate = bpy.data.objects.get("Gate_SecurityPro")
    if old_gate is not None:
        old_gate.hide_render = True
        old_gate.hide_viewport = True
        print("[HIDE] Hid tiny placeholder Gate_SecurityPro", flush=True)

    # 7. Expand level East-South terrain pad slightly so entire Security Complex + patrol yard sits solidly on ground
    east_s = bpy.data.objects.get("City_Land_EastSouth")
    if east_s is not None:
        # Scale gently from X∈[33..59] -> X∈[33..67]
        east_s.location.x = 50.0
        east_s.scale.x = 34.0 / 26.0
        print("[TERRAIN] Expanded City_Land_EastSouth to cover X=[33..67]", flush=True)

    # 8. Clear overlapping Beach elements inside X < 67.5, Y ∈ [-21.5..-3.0] (move boardwalk/palm slightly east cleanly)
    for ob in list(sc.objects):
        if ob.name.startswith("Beach_Palm") or ob.name.startswith("Beach_Boardwalk_0"):
            loc = ob.matrix_world.translation
            if loc.x < 69.0 and -21.5 <= loc.y <= -2.5:
                ob.location.x += 12.0
                print(f"[SHIFT] Moved {ob.name} +12m East to clear Security Complex", flush=True)

    # Shift volleyball court slightly East (+8m) so it clears Security patrol yard fence cleanly
    for ob in sc.objects:
        if ob.name.startswith("City_Volley_") or ob.name.startswith("City_VPost_") or ob.name == "City_VNet":
            ob.location.x += 9.0
    print("[SHIFT] Shifted Beach Volleyball Court +9m East for clean clearance", flush=True)

    # 9. Add connecting dark-asphalt driveway apron linking Core Campus entrance -> Security barrier lane
    old_apron = bpy.data.objects.get("City_Sec_DrivewayApron")
    if old_apron is not None:
        bpy.data.objects.remove(old_apron, do_unlink=True)
    asphalt = bpy.data.materials.get("HC_Asphalt_Road") or bpy.data.materials.get("FC_asphalt")
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(6.5, 6.2, 0.14), verts=bm.verts[:])
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.02, segments=2, affect="EDGES", clamp_overlap=True)
    me = bpy.data.meshes.new("City_Sec_DrivewayApron_Mesh")
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    if asphalt:
        me.materials.append(asphalt)
    apron = bpy.data.objects.new("City_Sec_DrivewayApron", me)
    apron.location = (35.5, -13.2, 0.04)
    c_inf = bpy.data.collections.get("09_City_Terrain_Infra") or sc.collection
    c_inf.objects.link(apron)

    # Hide tiny old Campus Gate label objects (optional non-destructive)
    lbl_gate = bpy.data.objects.get("Gatehouse")
    if lbl_gate is not None:
        lbl_gate.hide_render = True

    sc.view_layers[0].update()
    bpy.ops.wm.save_mainfile()
    print("[SAVE] Saved Master_TTGroup_HanoiTechCity_Animated.blend with integrated Security Complex!", flush=True)


if __name__ == "__main__":
    main()
