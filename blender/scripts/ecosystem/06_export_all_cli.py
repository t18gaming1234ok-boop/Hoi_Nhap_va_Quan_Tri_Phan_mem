"""06_export_all_cli.py — Fast headless O(N) Draco GLB exporter for all 6 populated TT GROUP scenes."""
import os
import sys
import time
import bpy
import bmesh


def export_scene_fast(scene_name: str, out_glb: str, skip_big_water: bool = True):
    t0 = time.time()
    src_sc = bpy.data.scenes[scene_name]
    win = bpy.context.window_manager.windows[0] if bpy.context.window_manager.windows else None
    if win is not None:
        win.scene = src_sc
    src_vl = src_sc.view_layers[0]
    src_vl.update()

    # Keep all library collections hidden from depsgraph export
    lib_names = set()
    for lname in ("_Asset_Library", "_Eco_Characters", "_Eco_Animals", "_Eco_Vehicles"):
        lc = bpy.data.collections.get(lname)
        if lc:
            lc.hide_viewport = True
            lc.hide_render = True
            for o in lc.all_objects:
                lib_names.add(o.name)

    label_obj_names = set()
    for c in src_sc.collection.children:
        if "Label" in c.name:
            for o in c.all_objects:
                label_obj_names.add(o.name)

    src_vl.update()
    depsgraph = src_vl.depsgraph

    groups = {}
    font_cache = {}
    seen = 0
    for inst in depsgraph.object_instances:
        ob = inst.object
        if ob.type not in ('MESH', 'FONT'):
            continue
        if ob.name == 'Cube' or ob.name.startswith('Cube.'):
            continue
        if ob.hide_render:
            continue
        if not inst.is_instance and (ob.name in lib_names or ob.name in label_obj_names):
            continue
        orig = bpy.data.objects.get(ob.name)
        if orig and not inst.is_instance and orig.hide_render:
            continue
        if skip_big_water and ob.type == 'MESH' and max(ob.dimensions) > 120.0:
            continue
        m = None
        if ob.material_slots and ob.material_slots[0].material:
            m = ob.material_slots[0].material
        elif ob.data.materials and ob.data.materials[0]:
            m = ob.data.materials[0]
        if m is None:
            continue
        has_uv = (ob.type == 'MESH' and bool(ob.data.uv_layers and len(ob.data.uv_layers) > 0))
        groups.setdefault((m.name, has_uv), []).append((ob.name, ob.type, ob.data, inst.matrix_world.copy()))
        seen += 1

    # Convert FONT objects to temporary meshes once
    for key, items in list(groups.items()):
        new_items = []
        for ob_name, ob_type, ob_data, mat_w in items:
            if ob_type == 'FONT':
                if ob_name not in font_cache:
                    orig_ob = bpy.data.objects.get(ob_name)
                    if orig_ob is None:
                        continue
                    ev = orig_ob.evaluated_get(depsgraph)
                    me_tmp = ev.to_mesh()
                    me_copy = me_tmp.copy()
                    ev.to_mesh_clear()
                    font_cache[ob_name] = me_copy
                new_items.append((ob_name, 'MESH', font_cache[ob_name], mat_w))
            else:
                new_items.append((ob_name, 'MESH', ob_data, mat_w))
        groups[key] = new_items

    exp_sc = bpy.data.scenes.new(f"__tmp_exp_{scene_name}")
    exp_col = bpy.data.collections.new(f"__tmp_exp_col_{scene_name}")
    exp_sc.collection.children.link(exp_col)
    temp_objs, temp_meshes = [], []

    for (mat_name, has_uv), items in groups.items():
        bm = bmesh.new()
        uv_dst = bm.loops.layers.uv.new("UVMap") if has_uv else None
        for _, _, mesh_data, mat_w in items:
            if mesh_data is None or len(mesh_data.vertices) == 0:
                continue
            uv_src = mesh_data.uv_layers[0].data if (has_uv and mesh_data.uv_layers and len(mesh_data.uv_layers) > 0) else None
            v_map = [bm.verts.new(mat_w @ v.co) for v in mesh_data.vertices]
            for poly in mesh_data.polygons:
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
        m_merged = bpy.data.meshes.new(f"EXP_{mat_name}_{'UV' if has_uv else 'NOUV'}")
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

    if win is not None:
        win.scene = exp_sc
    exp_vl = exp_sc.view_layers[0]
    exp_vl.update()

    bpy.ops.export_scene.gltf(
        filepath=out_glb,
        export_format='GLB',
        use_active_scene=True,
        use_selection=False,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
    )

    size_kb = os.path.getsize(out_glb) / 1024.0
    dc = len(temp_objs)

    if win is not None:
        win.scene = src_sc
    bpy.data.scenes.remove(exp_sc, do_unlink=True)
    for o in temp_objs:
        bpy.data.objects.remove(o, do_unlink=True)
    for m in temp_meshes:
        bpy.data.meshes.remove(m, do_unlink=True)
    for m in font_cache.values():
        bpy.data.meshes.remove(m, do_unlink=True)

    dt = time.time() - t0
    print(f"[OK] {scene_name:15s} -> {os.path.basename(out_glb):16s} | {size_kb:7.1f} KB | {dc:3d} dc | {seen:5d} items | {dt:.1f}s", flush=True)
    return size_kb, dc


def main():
    targets = [
        ("TT_Campus",     r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\public\models\campus.glb",      False),
        ("TT_WebStudio",  r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\public\models\web-studio.glb",  True),
        ("TT_GameDesign", r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\public\models\game-design.glb", True),
        ("TT_Medical",    r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\public\models\medical.glb",     True),
        ("TT_Recreation", r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\public\models\recreation.glb",  True),
        ("TT_Lobby",      r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\public\models\lobby.glb",       True),
    ]
    total_kb = 0.0
    for sc_name, out_p, skip_w in targets:
        kb, _ = export_scene_fast(sc_name, out_p, skip_big_water=skip_w)
        total_kb += kb
    print(f"=== ALL 6 EXPORTS DONE | TOTAL: {total_kb / 1024.0:.2f} MB ===", flush=True)


if __name__ == "__main__":
    main()
