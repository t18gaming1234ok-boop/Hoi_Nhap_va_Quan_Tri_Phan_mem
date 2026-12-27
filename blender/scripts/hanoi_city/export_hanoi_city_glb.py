"""export_hanoi_city_glb.py — Export Master_TTGroup_HanoiTechCity_Animated.blend (TT_Campus) to public/models/campus.glb
with O(N) static batching + named dynamic WEB_* nodes for real-time 60 FPS Three.js animation."""
import os
import time
import bpy
import bmesh
from mathutils import Matrix

OUT_GLB = r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\public\models\campus.glb"


def collect_descendants(root_ob):
    out = set()
    stack = [root_ob]
    while stack:
        cur = stack.pop()
        if cur.name in out:
            continue
        out.add(cur.name)
        for ch in cur.children:
            stack.append(ch)
    return out


def merge_items_by_mat(items, prefix, target_col, parent_ob=None, temp_objs=None, temp_meshes=None):
    """Merge list of (mesh_data, local_matrix) grouped by (mat_name, has_uv) into target_col."""
    groups = {}
    for md, mat_l in items:
        if md is None or len(md.vertices) == 0:
            continue
        m = md.materials[0] if (md.materials and md.materials[0]) else None
        if m is None:
            continue
        has_uv = bool(md.uv_layers and len(md.uv_layers) > 0)
        groups.setdefault((m.name, has_uv), []).append((md, mat_l))

    created = []
    for (mat_name, has_uv), g_items in groups.items():
        bm = bmesh.new()
        uv_dst = bm.loops.layers.uv.new("UVMap") if has_uv else None
        for md, mat_l in g_items:
            uv_src = md.uv_layers[0].data if (has_uv and md.uv_layers and len(md.uv_layers) > 0) else None
            v_map = [bm.verts.new(mat_l @ v.co) for v in md.vertices]
            for poly in md.polygons:
                verts = [v_map[vi] for vi in poly.vertices]
                try:
                    f = bm.faces.new(verts)
                except ValueError:
                    continue
                if uv_dst is not None and uv_src is not None:
                    for loop, li in zip(f.loops, poly.loop_indices):
                        loop[uv_dst].uv = uv_src[li].uv
        if len(bm.verts) == 0:
            bm.free()
            continue
        m_out = bpy.data.meshes.new(f"{prefix}_{mat_name}_{'UV' if has_uv else 'N'}")
        bm.normal_update()
        bm.to_mesh(m_out)
        bm.free()
        mat = bpy.data.materials.get(mat_name)
        if mat:
            m_out.materials.append(mat)
        ob_out = bpy.data.objects.new(m_out.name, m_out)
        target_col.objects.link(ob_out)
        if parent_ob is not None:
            ob_out.parent = parent_ob
            ob_out.matrix_parent_inverse.identity()
        created.append(ob_out)
        if temp_objs is not None:
            temp_objs.append(ob_out)
        if temp_meshes is not None:
            temp_meshes.append(m_out)
    return created


def merge_collection_local(col_name: str, obj_name: str, target_col, temp_objs, temp_meshes):
    """Build a single parent Empty containing an asset sub-collection's meshes in local origin space."""
    col = bpy.data.collections.get(col_name)
    if col is None:
        return None
    root = bpy.data.objects.new(obj_name, None)
    target_col.objects.link(root)
    temp_objs.append(root)
    items = []
    for ob in col.all_objects:
        if ob.type == "MESH" and ob.data is not None:
            items.append((ob.data, ob.matrix_world.copy()))
    merge_items_by_mat(items, obj_name, target_col, parent_ob=root, temp_objs=temp_objs, temp_meshes=temp_meshes)
    return root


def flatten_procedural_materials_for_gltf():
    """Unlink procedural Mix/Noise/Wave chains feeding Base Color on HC_* mats so glTF exports their exact PBR colors.
    Leaves TEX_IMAGE materials (VN Flag, TT GROUP logos, etc.) 100% untouched."""
    flattened = 0
    for mat in bpy.data.materials:
        if not mat.name.startswith("HC_") or not mat.node_tree:
            continue
        bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf is None:
            continue
        bc = bsdf.inputs.get("Base Color")
        if bc and bc.is_linked:
            src_node = bc.links[0].from_node
            if src_node.type != "TEX_IMAGE":
                # Disconnect procedural chain so glTF exports the exact linear Base Color default_value!
                for lnk in list(bc.links):
                    mat.node_tree.links.remove(lnk)
                flattened += 1
    print(f"[GLTF-COLOR] Flattened {flattened} procedural HC_* materials to exact PBR Base Color.", flush=True)


def main():
    t0 = time.time()
    sc = bpy.data.scenes.get("TT_Campus")
    if sc is None:
        raise RuntimeError("Scene TT_Campus not found!")
    win = bpy.context.window_manager.windows[0] if bpy.context.window_manager.windows else None
    if win is not None:
        win.scene = sc

    # Pin exact frame 1 so animated wheel / flags / curves export cleanly in rest pose
    sc.frame_set(1)
    vl = sc.view_layers[0]
    vl.update()

    # Hidden library & label sets
    lib_names = set()
    for lname in ("_Asset_Library", "_Asset_Library_City", "_Eco_Characters", "_Eco_Animals", "_Eco_Vehicles"):
        lc = bpy.data.collections.get(lname)
        if lc:
            lc.hide_viewport = True
            lc.hide_render = True
            for o in lc.all_objects:
                lib_names.add(o.name)

    label_names = set()
    for c in sc.collection.children:
        if "Label" in c.name:
            for o in c.all_objects:
                label_names.add(o.name)

    # Dynamic animated objects excluded from static batch (exported separately as WEB_* nodes)
    dyn_skip = set()
    fw_rot_src = bpy.data.objects.get("FWRig_Wheel_Rotator")
    if fw_rot_src is not None:
        dyn_skip |= collect_descendants(fw_rot_src)

    for ob in sc.objects:
        n = ob.name
        if (
            n == "Hanoi_Metro_Train_01"
            or n.startswith("Traffic_EV_")
            or n.startswith("Traffic_RndEV_")
            or n.startswith("Traffic_Scooter_")
            or n.startswith("Bay_Cruiser_")
            or n.startswith("FX_Seagull_")
            or n.startswith("FX_Gull")
            or n.startswith("FX_PhoSteam_")
        ):
            dyn_skip |= collect_descendants(ob)

    # Also skip raw instanced children inside dynamic instances during depsgraph iteration
    depsgraph = vl.depsgraph
    groups = {}
    font_cache = {}
    static_count = 0

    for inst in depsgraph.object_instances:
        ob = inst.object
        if ob.type not in ("MESH", "FONT"):
            continue
        if ob.name == "Cube" or ob.name.startswith("Cube."):
            continue
        if ob.hide_render:
            continue
        if ob.name in dyn_skip:
            continue
        if inst.parent is not None and inst.parent.name in dyn_skip:
            continue
        # Extra safeguard: skip any evaluated object originating from dynamic instance collections inside Traffic/Bay
        if inst.is_instance and inst.parent is not None:
            pname = inst.parent.name
            if any(pname.startswith(p) for p in ("Traffic_EV_", "Traffic_RndEV_", "Traffic_Scooter_", "Bay_Cruiser_", "Hanoi_Metro_Train_01")):
                continue
        if not inst.is_instance and (ob.name in lib_names or ob.name in label_names):
            continue
        orig = bpy.data.objects.get(ob.name)
        if orig and not inst.is_instance and orig.hide_render:
            continue
        m = None
        if ob.material_slots and ob.material_slots[0].material:
            m = ob.material_slots[0].material
        elif ob.data.materials and ob.data.materials[0]:
            m = ob.data.materials[0]
        if m is None:
            continue
        has_uv = (ob.type == "MESH" and bool(ob.data.uv_layers and len(ob.data.uv_layers) > 0))
        groups.setdefault((m.name, has_uv), []).append((ob.name, ob.type, ob.data, inst.matrix_world.copy()))
        static_count += 1

    # Convert FONT objects once
    for key, items in list(groups.items()):
        new_items = []
        for ob_name, ob_type, ob_data, mat_w in items:
            if ob_type == "FONT":
                if ob_name not in font_cache:
                    orig_ob = bpy.data.objects.get(ob_name)
                    if orig_ob is None:
                        continue
                    ev = orig_ob.evaluated_get(depsgraph)
                    me_tmp = ev.to_mesh()
                    me_copy = me_tmp.copy()
                    ev.to_mesh_clear()
                    font_cache[ob_name] = me_copy
                new_items.append((font_cache[ob_name], mat_w))
            else:
                new_items.append((ob_data, mat_w))
        groups[key] = new_items

    # Create clean export scene
    exp_sc = bpy.data.scenes.new("__tmp_hanoi_city_exp")
    exp_col = bpy.data.collections.new("__tmp_hanoi_city_col")
    exp_sc.collection.children.link(exp_col)
    temp_objs, temp_meshes = [], []

    # 1. Static batched meshes
    for (mat_name, has_uv), items in groups.items():
        bm = bmesh.new()
        uv_dst = bm.loops.layers.uv.new("UVMap") if has_uv else None
        for md, mat_w in items:
            if md is None or len(md.vertices) == 0:
                continue
            uv_src = md.uv_layers[0].data if (has_uv and md.uv_layers and len(md.uv_layers) > 0) else None
            v_map = [bm.verts.new(mat_w @ v.co) for v in md.vertices]
            for poly in md.polygons:
                verts = [v_map[vi] for vi in poly.vertices]
                try:
                    f = bm.faces.new(verts)
                except ValueError:
                    continue
                if uv_dst is not None and uv_src is not None:
                    for loop, li in zip(f.loops, poly.loop_indices):
                        loop[uv_dst].uv = uv_src[li].uv
        if len(bm.verts) == 0:
            bm.free()
            continue
        m_merged = bpy.data.meshes.new(f"EXP_{mat_name}_{'UV' if has_uv else 'N'}")
        bm.normal_update()
        bm.to_mesh(m_merged)
        bm.free()
        mat = bpy.data.materials.get(mat_name)
        if mat:
            m_merged.materials.append(mat)
        ob_out = bpy.data.objects.new(m_merged.name, m_merged)
        exp_col.objects.link(ob_out)
        temp_objs.append(ob_out)
        temp_meshes.append(m_merged)

    # 2. Dynamic Ferris Wheel Rig (exact local hierarchy for upright cabins in Three.js!)
    fw_root_src = bpy.data.objects.get("FWRig_Root")
    if fw_root_src is not None and fw_rot_src is not None:
        w_root = bpy.data.objects.new("WEB_FERRIS_ROOT", None)
        w_root.location = fw_root_src.location.copy()
        w_root.rotation_euler = fw_root_src.rotation_euler.copy()
        exp_col.objects.link(w_root)
        temp_objs.append(w_root)

        w_rot = bpy.data.objects.new("WEB_FERRIS_ROTATOR", None)
        w_rot.location = fw_rot_src.location.copy()
        exp_col.objects.link(w_rot)
        w_rot.parent = w_root
        w_rot.matrix_parent_inverse.identity()
        temp_objs.append(w_rot)

        wheel_items = []
        cab_pivs = []
        for ch in fw_rot_src.children:
            if ch.name.startswith("FWRig_CabinPivot_"):
                cab_pivs.append(ch)
            elif ch.type == "MESH" and ch.data is not None:
                wheel_items.append((ch.data, ch.matrix_local.copy()))
        merge_items_by_mat(wheel_items, "WEB_FW_Wheel", exp_col, parent_ob=w_rot, temp_objs=temp_objs, temp_meshes=temp_meshes)

        for idx, piv in enumerate(sorted(cab_pivs, key=lambda o: o.name)):
            c_emp = bpy.data.objects.new(f"WEB_FERRIS_CABIN_{idx:02d}", None)
            c_emp.location = piv.location.copy()
            exp_col.objects.link(c_emp)
            c_emp.parent = w_rot
            c_emp.matrix_parent_inverse.identity()
            temp_objs.append(c_emp)
            c_items = [(cc.data, cc.matrix_local.copy()) for cc in piv.children if cc.type == "MESH" and cc.data is not None]
            merge_items_by_mat(c_items, f"WEB_FW_Cab_{idx:02d}", exp_col, parent_ob=c_emp, temp_objs=temp_objs, temp_meshes=temp_meshes)

    # 3. Dynamic Hanoi Metro Train
    merge_collection_local("03_Elevated_Metro_Train", "WEB_METRO_TRAIN", exp_col, temp_objs, temp_meshes)

    # 4. Dynamic Road EVs (4 West Blvd + 2 Roundabout)
    for idx, cname in enumerate(["01_CEO_Luxury_Sedan", "02_VIP_Executive_SUV", "05_Staff_EV_Compact", "06_Campus_Shuttle_EV"]):
        merge_collection_local(cname, f"WEB_TRAFFIC_EV_{idx}", exp_col, temp_objs, temp_meshes)
    for idx, cname in enumerate(["05_Staff_EV_Compact", "01_CEO_Luxury_Sedan"]):
        merge_collection_local(cname, f"WEB_TRAFFIC_RND_{idx}", exp_col, temp_objs, temp_meshes)

    # 5. Dynamic Bay Cruisers
    for idx, cname in enumerate(["02_VIP_Sport_Cruiser", "03_Electric_Water_Taxi"]):
        merge_collection_local(cname, f"WEB_BAY_BOAT_{idx}", exp_col, temp_objs, temp_meshes)

    # 6. Dynamic Seagulls
    gull_mat = bpy.data.materials.get("HC_Gull_White") or bpy.data.materials.get("HC_Ferris_WhiteSteel")
    for idx in range(6):
        bm = bmesh.new()
        # Sleek swept seagull silhouette (+X forward)
        v_nose = bm.verts.new((0.72, 0.0, 0.0))
        v_tail = bm.verts.new((-0.68, 0.0, 0.02))
        v_l = bm.verts.new((-0.12, 1.15, 0.24))
        v_r = bm.verts.new((-0.12, -1.15, 0.24))
        v_mid = bm.verts.new((0.08, 0.0, -0.10))
        bm.faces.new((v_nose, v_l, v_mid))
        bm.faces.new((v_mid, v_l, v_tail))
        bm.faces.new((v_nose, v_mid, v_r))
        bm.faces.new((v_mid, v_tail, v_r))
        bm.normal_update()
        me = bpy.data.meshes.new(f"WEB_SEAGULL_{idx}_Mesh")
        bm.to_mesh(me)
        bm.free()
        if gull_mat:
            me.materials.append(gull_mat)
        ob = bpy.data.objects.new(f"WEB_SEAGULL_{idx}", me)
        exp_col.objects.link(ob)
        temp_objs.append(ob)
        temp_meshes.append(me)

    # Flatten procedural Noise/Mix/Wave chains on HC_* mats (keeps VN Flag & TT GROUP logos 100% textured!)
    flatten_procedural_materials_for_gltf()

    if win is not None:
        win.scene = exp_sc
    exp_sc.view_layers[0].update()

    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        use_active_scene=True,
        use_selection=False,
        export_yup=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
    )

    size_kb = os.path.getsize(OUT_GLB) / 1024.0
    print(
        f"[OK] HANOI TECH CITY -> campus.glb | {size_kb:.1f} KB | "
        f"static_items={static_count} | temp_nodes={len(temp_objs)} | {time.time() - t0:.1f}s",
        flush=True,
    )

    if win is not None:
        win.scene = sc
    bpy.data.scenes.remove(exp_sc, do_unlink=True)
    for o in temp_objs:
        if o.name in bpy.data.objects:
            bpy.data.objects.remove(o, do_unlink=True)
    for m in temp_meshes:
        if m.name in bpy.data.meshes:
            bpy.data.meshes.remove(m, do_unlink=True)
    for m in font_cache.values():
        if m.name in bpy.data.meshes:
            bpy.data.meshes.remove(m, do_unlink=True)


if __name__ == "__main__":
    main()
