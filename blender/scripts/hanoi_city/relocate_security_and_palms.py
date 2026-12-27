import bpy
from mathutils import Matrix, Vector


def get_mat_name(obj):
    if obj.material_slots and obj.material_slots[0].material:
        return obj.material_slots[0].material.name
    if obj.type == 'MESH' and obj.data and obj.data.materials and obj.data.materials[0]:
        return obj.data.materials[0].name
    return 'NONE'


def world_bbox(obj):
    pts = [obj.matrix_world @ Vector(v) for v in obj.bound_box]
    xs = [p.x for p in pts]
    ys = [p.y for p in pts]
    zs = [p.z for p in pts]
    return min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)


def bbox_center(obj):
    minx, maxx, miny, maxy, minz, maxz = world_bbox(obj)
    return (minx + maxx) * 0.5, (miny + maxy) * 0.5, (minz + maxz) * 0.5


def combined_bbox(objs):
    mins = [1e9, 1e9, 1e9]
    maxs = [-1e9, -1e9, -1e9]
    mesh_count = 0
    for o in objs:
        if o.type != 'MESH':
            continue
        mesh_count += 1
        minx, maxx, miny, maxy, minz, maxz = world_bbox(o)
        mins[0] = min(mins[0], minx)
        mins[1] = min(mins[1], miny)
        mins[2] = min(mins[2], minz)
        maxs[0] = max(maxs[0], maxx)
        maxs[1] = max(maxs[1], maxy)
        maxs[2] = max(maxs[2], maxz)
    return mesh_count, mins, maxs


def main():
    sc = bpy.data.scenes.get('TT_Campus')
    if sc is None:
        raise RuntimeError("Scene 'TT_Campus' not found.")
    bpy.context.window.scene = sc
    bpy.context.view_layer.update()

    col_sec = bpy.data.collections.get('17_City_Security_Complex')
    if col_sec is None:
        raise RuntimeError("Collection '17_City_Security_Complex' not found.")
    sec_objs = list(col_sec.all_objects)
    sec_set = set(sec_objs)

    # 1. Remove old East-side driveway apron if present
    apron = bpy.data.objects.get('City_Sec_DrivewayApron')
    if apron is not None:
        print(f"REMOVING_APRON: {apron.name}")
        apron_data = apron.data
        bpy.data.objects.remove(apron, do_unlink=True)
        if apron_data and apron_data.users == 0:
            bpy.data.meshes.remove(apron_data)

    # 2. Collect SW Palm/Bush Grove + Lawn + Front Bollards to relocate to East Beachfront
    veg_mats = {'TT_Oak', 'TT_Leaf0', 'TT_Leaf1', 'TT_Leaf2'}
    bollard_mats = {'TT_GlowWarm', 'TT_BlackMetal'}
    grove_candidates = []
    lawn_moved = 0
    veg_moved = 0
    bollard_moved = 0

    for o in sc.objects:
        if o.type != 'MESH' or o in sec_set:
            continue
        mat = get_mat_name(o)
        cx, cy, cz = bbox_center(o)

        if o.name == 'tt.33990':
            grove_candidates.append(o)
            lawn_moved += 1
        elif mat in veg_mats and (-36.0 <= cx <= -9.5) and (-21.8 <= cy <= -10.5) and (cz < 6.0):
            grove_candidates.append(o)
            veg_moved += 1
        elif mat in bollard_mats and (-33.8 <= cx <= -10.5) and (-20.3 <= cy <= -19.2) and (cz < 1.8):
            grove_candidates.append(o)
            bollard_moved += 1

    grove_set = set(grove_candidates)
    grove_roots = [o for o in grove_candidates if o.parent is None or o.parent not in grove_set]

    delta_east = Vector((74.0, 2.0, 0.0))
    for o in grove_roots:
        mw = o.matrix_world.copy()
        mw.translation += delta_east
        o.matrix_world = mw

    bpy.context.view_layer.update()
    g_count, g_min, g_max = combined_bbox(grove_candidates)
    print(
        f"GROVE_MOVED: total_objs={len(grove_candidates)} roots={len(grove_roots)} "
        f"(lawn={lawn_moved}, veg={veg_moved}, bollards={bollard_moved}) "
        f"new_bbox X=[{g_min[0]:.2f}..{g_max[0]:.2f}] "
        f"Y=[{g_min[1]:.2f}..{g_max[1]:.2f}] Z=[{g_min[2]:.2f}..{g_max[2]:.2f}]"
    )

    # 3. Shift overlapping static NPCs (tt.38*) out of the new SW Security Complex footprint
    npc_candidates = []
    for o in sc.objects:
        if o.type != 'MESH' or o in sec_set or o in grove_set:
            continue
        if not o.name.startswith('tt.38'):
            continue
        cx, cy, cz = bbox_center(o)
        if (-33.5 <= cx <= -11.0) and (-21.8 <= cy <= -10.6) and (cz < 3.0):
            npc_candidates.append(o)

    npc_set = set(npc_candidates)
    npc_roots = [o for o in npc_candidates if o.parent is None or o.parent not in npc_set]
    delta_npc = Vector((9.0, 0.0, 0.0))
    for o in npc_roots:
        mw = o.matrix_world.copy()
        mw.translation += delta_npc
        o.matrix_world = mw

    bpy.context.view_layer.update()
    if npc_candidates:
        n_count, n_min, n_max = combined_bbox(npc_candidates)
        print(
            f"NPC_SHIFTED: total_objs={len(npc_candidates)} roots={len(npc_roots)} "
            f"new_bbox X=[{n_min[0]:.2f}..{n_max[0]:.2f}] Y=[{n_min[1]:.2f}..{n_max[1]:.2f}]"
        )
    else:
        print("NPC_SHIFTED: total_objs=0")

    # 4. Relocate & uniformly scale 17_City_Security_Complex to SW TT GROUP Main Entrance
    sec_objs = [o for o in col_sec.all_objects]
    sec_set = set(sec_objs)
    s_count, s_min, s_max = combined_bbox(sec_objs)
    curr_w = s_max[0] - s_min[0]
    curr_h = s_max[2] - s_min[2]
    cx = (s_min[0] + s_max[0]) * 0.5
    cy = (s_min[1] + s_max[1]) * 0.5
    z_floor = s_min[2] + 0.60 * (curr_h / 3.82)

    target_scale_ratio = 21.48 / curr_w
    target_cx = -22.2
    target_cy = -16.2
    target_z_floor = 0.12

    print(
        f"SEC_BEFORE: meshes={s_count} X=[{s_min[0]:.2f}..{s_max[0]:.2f}] "
        f"Y=[{s_min[1]:.2f}..{s_max[1]:.2f}] Z=[{s_min[2]:.2f}..{s_max[2]:.2f}] "
        f"w={curr_w:.2f} z_floor={z_floor:.3f} scale_ratio={target_scale_ratio:.4f}"
    )

    M = (
        Matrix.Translation((target_cx, target_cy, target_z_floor))
        @ Matrix.Scale(target_scale_ratio, 4)
        @ Matrix.Translation((-cx, -cy, -z_floor))
    )

    sec_roots = [o for o in sec_objs if o.parent is None or o.parent not in sec_set]
    for o in sec_roots:
        o.matrix_world = M @ o.matrix_world

    bpy.context.view_layer.update()
    f_count, f_min, f_max = combined_bbox(sec_objs)
    print(
        f"SEC_AFTER: meshes={f_count} roots={len(sec_roots)} "
        f"X=[{f_min[0]:.2f}..{f_max[0]:.2f}] Y=[{f_min[1]:.2f}..{f_max[1]:.2f}] "
        f"Z=[{f_min[2]:.2f}..{f_max[2]:.2f}] "
        f"size=({f_max[0]-f_min[0]:.2f}, {f_max[1]-f_min[1]:.2f}, {f_max[2]-f_min[2]:.2f})"
    )

    # Verify no vegetation left inside new SW Security Complex footprint
    leftover_veg = []
    for o in sc.objects:
        if o.type != 'MESH' or o in sec_set:
            continue
        mat = get_mat_name(o)
        if mat in veg_mats:
            vcx, vcy, vcz = bbox_center(o)
            if (f_min[0] - 0.5 <= vcx <= f_max[0] + 0.5) and (f_min[1] - 0.5 <= vcy <= f_max[1] + 0.5):
                leftover_veg.append((o.name, mat, round(vcx, 2), round(vcy, 2)))
    print(f"LEFTOVER_VEG_IN_SEC={len(leftover_veg)} sample={leftover_veg[:10]}")

    bpy.ops.wm.save_mainfile()
    print("SAVED_MAINFILE_OK")


if __name__ == '__main__':
    main()
