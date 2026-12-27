"""02_apply_company_logo_3d.py — Mount official TT GROUP brand plaques across all 7 active scenes and re-export GLBs."""
import os
import sys
import importlib.util
import bpy
import bmesh

BRAND_DIR = r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\public\brand"
OUT_MODELS_DIR = r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\public\models"
EXPORTER_PATH = r"d:\VAN_PHONG_AI_3D-STUDIO_GAME\blender\scripts\ecosystem\06_export_all_cli.py"
PREFIX = "TT_BrandLogo_"


def load_exporter():
    spec = importlib.util.spec_from_file_location("export_all_cli", EXPORTER_PATH)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.export_scene_fast


def get_or_create_packed_image(filename: str):
    path = os.path.join(BRAND_DIR, filename)
    if not os.path.isfile(path):
        raise FileNotFoundError(f"Missing brand PNG: {path}")
    img_name = f"TT_BrandImg_{filename}"
    existing = bpy.data.images.get(img_name)
    if existing is not None:
        existing.filepath = path
        existing.reload()
        if not existing.packed_file:
            existing.pack()
        return existing
    img = bpy.data.images.load(path)
    img.name = img_name
    img.pack()
    return img


def get_or_create_logo_material(mat_name: str, img_filename: str, emission_strength: float = 0.28):
    mat = bpy.data.materials.get(mat_name)
    if mat is None:
        mat = bpy.data.materials.new(mat_name)
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (420, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (120, 0)
    bsdf.inputs["Roughness"].default_value = 0.24
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.35
    if "Coat Roughness" in bsdf.inputs:
        bsdf.inputs["Coat Roughness"].default_value = 0.12
    if "Emission Strength" in bsdf.inputs:
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.location = (-240, 0)
    tex.image = get_or_create_packed_image(img_filename)
    tex.extension = "CLIP"

    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if "Emission Color" in bsdf.inputs:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def get_or_create_gold_frame_material():
    name = "TT_BrandMat_GoldFrame"
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (300, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (0, 0)
    bsdf.inputs["Base Color"].default_value = (0.83, 0.64, 0.24, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.92
    bsdf.inputs["Roughness"].default_value = 0.26
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def clear_previous_brand_logos(sc):
    to_del = [ob for ob in list(sc.objects) if ob.name.startswith(PREFIX)]
    for ob in to_del:
        me = ob.data
        bpy.data.objects.remove(ob, do_unlink=True)
        if me and me.users == 0 and isinstance(me, bpy.types.Mesh):
            bpy.data.meshes.remove(me)


def hide_object(sc, obj_name: str):
    ob = sc.objects.get(obj_name) or bpy.data.objects.get(obj_name)
    if ob is not None and ob.name in sc.objects:
        ob.hide_render = True
        ob.hide_viewport = True
        print(f"  [HIDE] {sc.name}: {ob.name}", flush=True)


def add_logo_plaque(
    target_col,
    name: str,
    center_xyz,
    width: float,
    height: float,
    depth: float,
    face_mat,
    frame_mat,
    border: float = 0.035,
):
    """Build a beveled brushed-gold frame backing + crisp -Y-facing UV-mapped front logo card."""
    cx, cy, cz = center_xyz
    hw, hh, hd = width * 0.5, height * 0.5, depth * 0.5

    # 1. Brushed-gold backing slab (slightly wider/taller for crisp perimeter frame)
    bm_f = bmesh.new()
    bmesh.ops.create_cube(bm_f, size=1.0)
    for v in bm_f.verts:
        v.co.x = cx + v.co.x * (width + border * 2.0)
        v.co.y = cy + v.co.y * depth
        v.co.z = cz + v.co.z * (height + border * 2.0)
    bevel_w = min(0.012, depth * 0.25)
    bmesh.ops.bevel(
        bm_f,
        geom=bm_f.edges[:],
        offset=bevel_w,
        segments=2,
        affect="EDGES",
        clamp_overlap=True,
    )
    me_f = bpy.data.meshes.new(f"{PREFIX}{name}_FrameMesh")
    bm_f.normal_update()
    bm_f.to_mesh(me_f)
    bm_f.free()
    me_f.materials.append(frame_mat)
    ob_f = bpy.data.objects.new(f"{PREFIX}{name}_Frame", me_f)
    target_col.objects.link(ob_f)

    # 2. Front logo card quad facing -Y (normal = (0, -1, 0), +X right, +Z up)
    fy = cy - hd - 0.008
    bm_c = bmesh.new()
    uv_layer = bm_c.loops.layers.uv.new("UVMap")
    v_bl = bm_c.verts.new((cx - hw, fy, cz - hh))
    v_br = bm_c.verts.new((cx + hw, fy, cz - hh))
    v_tr = bm_c.verts.new((cx + hw, fy, cz + hh))
    v_tl = bm_c.verts.new((cx - hw, fy, cz + hh))
    face = bm_c.faces.new((v_bl, v_br, v_tr, v_tl))
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv
    me_c = bpy.data.meshes.new(f"{PREFIX}{name}_FaceMesh")
    bm_c.normal_update()
    bm_c.to_mesh(me_c)
    bm_c.free()
    me_c.materials.append(face_mat)
    ob_c = bpy.data.objects.new(f"{PREFIX}{name}_Face", me_c)
    target_col.objects.link(ob_c)
    print(f"  [MOUNT] {name:22s} at ({cx:.2f}, {cy:.2f}, {cz:.2f}) size={width:.2f}x{height:.2f}", flush=True)


def main():
    win = bpy.context.window_manager.windows[0] if bpy.context.window_manager.windows else None

    mat_banner_light = get_or_create_logo_material("TT_BrandMat_BannerLight", "tt-logo-banner-light.png", 0.30)
    mat_plaque_light = get_or_create_logo_material("TT_BrandMat_PlaqueLight", "tt-logo-plaque-light.png", 0.28)
    mat_plaque_dark = get_or_create_logo_material("TT_BrandMat_PlaqueDark", "tt-logo-plaque-dark.png", 0.44)
    mat_gold = get_or_create_gold_frame_material()

    # 1. TT_Campus
    sc = bpy.data.scenes["TT_Campus"]
    if win: win.scene = sc
    clear_previous_brand_logos(sc)
    col = bpy.data.collections.get("TT_Campus_Main") or sc.collection
    hide_object(sc, "TT GROUP.012")
    hide_object(sc, "TT GROUP.013")
    add_logo_plaque(col, "CampusCrown", (-14.00, -0.20, 36.10), 8.60, 2.02, 0.10, mat_banner_light, mat_gold, border=0.06)
    add_logo_plaque(col, "CampusLobbyMark", (-15.55, -8.89, 2.86), 0.72, 0.72, 0.05, mat_plaque_light, mat_gold, border=0.025)
    add_logo_plaque(col, "CampusGate", (-2.00, -16.67, 1.68), 2.15, 0.54, 0.06, mat_banner_light, mat_gold, border=0.03)

    # 2. TT_CEO_Thanh
    sc = bpy.data.scenes["TT_CEO_Thanh"]
    if win: win.scene = sc
    clear_previous_brand_logos(sc)
    hide_object(sc, "Rec_Logo")
    add_logo_plaque(sc.collection, "CEOReception", (1.00, 2.58, 2.42), 1.42, 1.42, 0.05, mat_plaque_light, mat_gold, border=0.035)

    # 3. TT_Lobby
    sc = bpy.data.scenes["TT_Lobby"]
    if win: win.scene = sc
    clear_previous_brand_logos(sc)
    hide_object(sc, "TT GROUP.009")
    add_logo_plaque(sc.collection, "LobbyHero", (0.00, 8.43, 2.85), 2.72, 2.50, 0.07, mat_plaque_dark, mat_gold, border=0.05)
    add_logo_plaque(sc.collection, "LobbyPlinth", (-0.92, -9.38, -0.34), 0.40, 0.40, 0.03, mat_plaque_dark, mat_gold, border=0.015)

    # 4. TT_WebStudio (proudly mounted in front of the biophilic green wall leaves Y=-3.37)
    sc = bpy.data.scenes["TT_WebStudio"]
    if win: win.scene = sc
    clear_previous_brand_logos(sc)
    add_logo_plaque(sc.collection, "WebCore", (0.08, -3.44, 1.88), 1.20, 1.20, 0.06, mat_plaque_dark, mat_gold, border=0.035)

    # 5. TT_GameStudio (proudly mounted in front of the acoustic diffuser tiles Y=3.07)
    sc = bpy.data.scenes["TT_GameStudio"]
    if win: win.scene = sc
    clear_previous_brand_logos(sc)
    add_logo_plaque(sc.collection, "GameCore", (0.81, 2.98, 1.62), 1.20, 1.20, 0.06, mat_plaque_dark, mat_gold, border=0.035)

    # 6. TT_Medical
    sc = bpy.data.scenes["TT_Medical"]
    if win: win.scene = sc
    clear_previous_brand_logos(sc)
    add_logo_plaque(sc.collection, "MedicalWall", (-11.78, 5.62, 2.58), 0.68, 0.68, 0.04, mat_plaque_light, mat_gold, border=0.025)
    add_logo_plaque(sc.collection, "MedicalPlinth", (-0.92, -9.38, -0.34), 0.40, 0.40, 0.03, mat_plaque_dark, mat_gold, border=0.015)

    # 7. TT_Recreation
    sc = bpy.data.scenes["TT_Recreation"]
    if win: win.scene = sc
    clear_previous_brand_logos(sc)
    add_logo_plaque(sc.collection, "RecWall", (-12.55, 8.65, 3.58), 0.72, 0.72, 0.04, mat_plaque_dark, mat_gold, border=0.025)
    add_logo_plaque(sc.collection, "RecPlinth", (-0.92, -9.38, -0.34), 0.40, 0.40, 0.03, mat_plaque_dark, mat_gold, border=0.015)

    bpy.ops.wm.save_mainfile()
    print("[SAVE] Saved TT_GROUP_Master.blend with all official TT GROUP brand plaques!", flush=True)

    # Re-export all 7 active GLBs
    export_scene_fast = load_exporter()
    targets = [
        ("TT_Campus",     os.path.join(OUT_MODELS_DIR, "campus.glb"),      False),
        ("TT_CEO_Thanh",  os.path.join(OUT_MODELS_DIR, "ceo-thanh.glb"),   True),
        ("TT_Lobby",      os.path.join(OUT_MODELS_DIR, "lobby.glb"),       True),
        ("TT_WebStudio",  os.path.join(OUT_MODELS_DIR, "web-studio.glb"),  True),
        ("TT_GameStudio", os.path.join(OUT_MODELS_DIR, "game-studio.glb"), True),
        ("TT_Medical",    os.path.join(OUT_MODELS_DIR, "medical.glb"),     True),
        ("TT_Recreation", os.path.join(OUT_MODELS_DIR, "recreation.glb"),  True),
    ]
    total_kb = 0.0
    for sc_name, out_p, skip_w in targets:
        kb, _ = export_scene_fast(sc_name, out_p, skip_big_water=skip_w)
        total_kb += kb
    print(f"=== ALL 7 BRANDED GLB EXPORTS DONE | TOTAL: {total_kb / 1024.0:.2f} MB ===", flush=True)


if __name__ == "__main__":
    main()
