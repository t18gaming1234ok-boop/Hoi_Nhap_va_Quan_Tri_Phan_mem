"""city_01_materials.py — Mathematical VN Flag texture, PBR material library & Blender 5.x-safe geometry helpers."""
import math
import os
import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Euler

TEX_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "textures")
VN_FLAG_PATH = os.path.join(TEX_DIR, "VN_Flag_2048x1365.png")


def generate_vn_flag_texture(out_path: str = VN_FLAG_PATH, width: int = 2048, height: int = 1365):
    """Generate exact 2:3 Vietnamese National Flag (#DA251D red, #FFFF00 upright 5-pointed star)."""
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    # 10 vertices of the upright 5-pointed star centered at (0, 0)
    # Top tip points straight up (+Y in image coords where we handle Y-up cleanly)
    cx = width * 0.5
    cy = height * 0.5
    r_outer = height * 0.30
    r_inner = r_outer * (math.sin(math.radians(18.0)) / math.sin(math.radians(54.0)))

    star_pts = []
    for k in range(10):
        ang = math.radians(90.0 + k * 36.0)
        rad = r_outer if (k % 2 == 0) else r_inner
        star_pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
    pts_x = np.array([p[0] for p in star_pts], dtype=np.float32)
    pts_y = np.array([p[1] for p in star_pts], dtype=np.float32)

    # Vectorized point-in-polygon with smooth anti-aliased edge
    xs = np.arange(width, dtype=np.float32)[None, :] + 0.5
    ys = np.arange(height, dtype=np.float32)[:, None] + 0.5

    # Signed distance via winding / raycast parity + edge distance
    inside = np.zeros((height, width), dtype=bool)
    min_dist2 = np.full((height, width), 1e12, dtype=np.float32)
    n = len(star_pts)
    for i in range(n):
        j = (i + 1) % n
        x1, y1 = pts_x[i], pts_y[i]
        x2, y2 = pts_x[j], pts_y[j]
        # Raycast crossing check
        cond = ((y1 > ys) != (y2 > ys)) & (xs < (x2 - x1) * (ys - y1) / ((y2 - y1) + 1e-9) + x1)
        inside ^= cond
        # Distance squared to segment
        dx, dy = x2 - x1, y2 - y1
        seg_l2 = dx * dx + dy * dy + 1e-9
        t = np.clip(((xs - x1) * dx + (ys - y1) * dy) / seg_l2, 0.0, 1.0)
        px = x1 + t * dx
        py = y1 + t * dy
        d2 = (xs - px) ** 2 + (ys - py) ** 2
        min_dist2 = np.minimum(min_dist2, d2)

    dist = np.sqrt(min_dist2)
    signed = np.where(inside, dist, -dist)
    # 1.5px anti-aliased edge transition
    mask = np.clip((signed + 0.75) / 1.5, 0.0, 1.0)

    # sRGB exact colors: #DA251D -> (218,37,29)/255, #FFFF00 -> (255,255,0)/255
    red = np.array([218.0 / 255.0, 37.0 / 255.0, 29.0 / 255.0], dtype=np.float32)
    yel = np.array([1.0, 1.0, 0.0], dtype=np.float32)

    rgba = np.ones((height, width, 4), dtype=np.float32)
    rgba[..., 0] = red[0] * (1.0 - mask) + yel[0] * mask
    rgba[..., 1] = red[1] * (1.0 - mask) + yel[1] * mask
    rgba[..., 2] = red[2] * (1.0 - mask) + yel[2] * mask

    img_name = "VN_Flag_2048x1365.png"
    old = bpy.data.images.get(img_name)
    if old:
        bpy.data.images.remove(old)
    img = bpy.data.images.new(img_name, width=width, height=height, alpha=False)
    # Blender image.pixels is bottom-to-top, matching our Y-up coordinates!
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = out_path
    img.file_format = "PNG"
    img.save()
    img.pack()
    return img


def _make_mat(name, base_color, roughness=0.5, metallic=0.0, ior=1.45,
              transmission=0.0, coat=0.0, emission_color=None, emission_strength=0.0,
              alpha=1.0, noise_scale=0.0, noise_var=0.0, bump_strength=0.0,
              noise_4d=False, stripe_color=None, stripe_scale=12.0):
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (560, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (220, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = ior
    if "Transmission Weight" in bsdf.inputs and transmission > 0.0:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if "Coat Weight" in bsdf.inputs and coat > 0.0:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Alpha" in bsdf.inputs and alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    if emission_color is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission_color, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength

    if stripe_color is not None:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        tc.location = (-680, 120)
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.location = (-440, 120)
        wave.wave_type = "BANDS"
        wave.bands_direction = "X"
        wave.inputs["Scale"].default_value = stripe_scale
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.location = (-120, 120)
        mix.inputs[6].default_value = (*base_color, 1.0)
        mix.inputs[7].default_value = (*stripe_color, 1.0)
        nt.links.new(tc.outputs["Generated"], wave.inputs["Vector"])
        nt.links.new(wave.outputs["Fac"], mix.inputs[0])
        nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    elif noise_scale > 0.0:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        tc.location = (-740, 0)
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.location = (-480, 0)
        if noise_4d:
            noise.noise_dimensions = "4D"
            noise.inputs["W"].default_value = 0.0
        noise.inputs["Scale"].default_value = noise_scale
        noise.inputs["Detail"].default_value = 6.0
        noise.inputs["Roughness"].default_value = 0.62
        nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
        if noise_var > 0.0:
            c1 = tuple(max(0.0, c * (1.0 - noise_var)) for c in base_color)
            c2 = tuple(min(1.0, c * (1.0 + noise_var)) for c in base_color)
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.location = (-140, 120)
            mix.inputs[6].default_value = (*c1, 1.0)
            mix.inputs[7].default_value = (*c2, 1.0)
            nt.links.new(noise.outputs["Fac"], mix.inputs[0])
            nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
        if bump_strength > 0.0:
            bump = nt.nodes.new("ShaderNodeBump")
            bump.location = (-100, -140)
            bump.inputs["Strength"].default_value = bump_strength
            bump.inputs["Distance"].default_value = 0.05
            nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
            nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def _hex(h: str):
    """Convert #RRGGBB sRGB hex to linear RGB tuple for Blender."""
    h = h.lstrip("#")
    srgb = [int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
    def s2l(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (s2l(srgb[0]), s2l(srgb[1]), s2l(srgb[2]))


def build_city_materials():
    """Create and return dictionary of all Hanoi Tech City PBR materials."""
    flag_img = generate_vn_flag_texture()
    mats = {}

    # Exact Vietnamese Flag material (UV-mapped 2:3)
    flag_mat = bpy.data.materials.get("HC_VN_Flag")
    if flag_mat is None:
        flag_mat = bpy.data.materials.new("HC_VN_Flag")
    nt = flag_mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (440, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (120, 0)
    bsdf.inputs["Roughness"].default_value = 0.62
    if "Emission Strength" in bsdf.inputs:
        bsdf.inputs["Emission Strength"].default_value = 0.16
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.location = (-240, 0)
    tex.image = flag_img
    tex.extension = "EXTEND"
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if "Emission Color" in bsdf.inputs:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    mats["flag"] = flag_mat

    # Indochine & Hanoi Street Architecture
    mats["hanoi_yellow"] = _make_mat("HC_Hanoi_YellowWall", _hex("#DFB967"), roughness=0.78, noise_scale=2.2, noise_var=0.14, bump_strength=0.12)
    mats["hanoi_gold_alt"] = _make_mat("HC_Hanoi_GoldWallAlt", _hex("#E7CE8A"), roughness=0.76, noise_scale=2.5, noise_var=0.12, bump_strength=0.10)
    mats["hanoi_cream"] = _make_mat("HC_Hanoi_CreamWall", _hex("#E9DEC4"), roughness=0.72, noise_scale=2.8, noise_var=0.08, bump_strength=0.08)
    mats["hanoi_terracotta"] = _make_mat("HC_Hanoi_Terracotta", _hex("#B94A2C"), roughness=0.72, noise_scale=4.5, noise_var=0.16, bump_strength=0.18)
    mats["hanoi_shutter"] = _make_mat("HC_Hanoi_ShutterGreen", _hex("#245946"), roughness=0.52)
    mats["hanoi_wood"] = _make_mat("HC_Hanoi_DarkWood", _hex("#4A2F1D"), roughness=0.58, noise_scale=5.0, noise_var=0.12)
    mats["iron"] = _make_mat("HC_Hanoi_WroughtIron", _hex("#1D2226"), roughness=0.38, metallic=0.82)
    mats["awning_stripe"] = _make_mat("HC_Hanoi_AwningStripe", _hex("#2A664F"), roughness=0.82, stripe_color=_hex("#F4EFE2"), stripe_scale=10.0)
    mats["awning_red"] = _make_mat("HC_Hanoi_AwningRed", _hex("#B83B2A"), roughness=0.82, stripe_color=_hex("#F4EFE2"), stripe_scale=10.0)
    mats["window_warm"] = _make_mat("HC_Window_WarmGlow", _hex("#FFDCA2"), roughness=0.18, emission_color=_hex("#FFD085"), emission_strength=1.35)

    # Landmarks & Metro
    mats["ferris_white"] = _make_mat("HC_Ferris_WhiteSteel", _hex("#F2F4F7"), roughness=0.28, metallic=0.45, coat=0.35)
    mats["ferris_gold"] = _make_mat("HC_Ferris_GoldTrim", _hex("#E0B65A"), roughness=0.26, metallic=0.88)
    mats["ferris_led"] = _make_mat("HC_Ferris_LED", _hex("#FFE6B3"), roughness=0.2, emission_color=_hex("#FFD98A"), emission_strength=3.6)
    mats["ferris_led_cyan"] = _make_mat("HC_Ferris_LEDCyan", _hex("#A8F0FF"), roughness=0.2, emission_color=_hex("#75E2FF"), emission_strength=2.8)
    mats["glass_arch"] = _make_mat("HC_Glass_Arch", _hex("#CFE5F2"), roughness=0.08, ior=1.50, transmission=0.68, alpha=0.58)
    mats["concrete"] = _make_mat("HC_Metro_Concrete", _hex("#C4C6C8"), roughness=0.80, noise_scale=1.6, noise_var=0.10, bump_strength=0.10)
    mats["concrete_dark"] = _make_mat("HC_Concrete_Dark", _hex("#7E8287"), roughness=0.82, noise_scale=2.0, noise_var=0.12)
    mats["rail_steel"] = _make_mat("HC_Metro_RailSteel", _hex("#5B6168"), roughness=0.35, metallic=0.88)
    mats["metro_silver"] = _make_mat("HC_Metro_BodySilver", _hex("#DCE2E8"), roughness=0.24, metallic=0.72, coat=0.45)
    mats["metro_emerald"] = _make_mat("HC_Metro_Emerald", _hex("#179C68"), roughness=0.26, metallic=0.35, coat=0.45)
    mats["metro_dark"] = _make_mat("HC_Metro_CabDark", _hex("#141E2B"), roughness=0.16, metallic=0.25, coat=0.65)
    mats["vermilion"] = _make_mat("HC_Vermilion_Red", _hex("#C9281D"), roughness=0.34, coat=0.38)
    mats["granite_light"] = _make_mat("HC_Granite_Light", _hex("#DCD9D0"), roughness=0.65, noise_scale=6.0, noise_var=0.08, bump_strength=0.06)
    mats["granite_dark"] = _make_mat("HC_Granite_Dark", _hex("#52565B"), roughness=0.60, noise_scale=6.0, noise_var=0.10)
    mats["steel"] = _make_mat("HC_Stainless_Steel", _hex("#CFD5DC"), roughness=0.24, metallic=0.92)
    mats["brass"] = _make_mat("HC_Brass_Gold", _hex("#D8AC4C"), roughness=0.26, metallic=0.92)

    # Terrain, Roads & Water
    mats["asphalt"] = _make_mat("HC_Asphalt_Road", _hex("#363A40"), roughness=0.86, noise_scale=10.0, noise_var=0.10, bump_strength=0.12)
    mats["road_mark"] = _make_mat("HC_Road_MarkingWhite", _hex("#EAECEE"), roughness=0.65)
    mats["sidewalk"] = _make_mat("HC_Sidewalk_Stone", _hex("#CAC6BC"), roughness=0.78, noise_scale=3.8, noise_var=0.10, bump_strength=0.08)
    mats["grass"] = _make_mat("HC_Park_Grass", _hex("#4F8A47"), roughness=0.92, noise_scale=1.1, noise_var=0.22, bump_strength=0.16)
    mats["sand"] = _make_mat("HC_Beach_Sand", _hex("#EDE1C7"), roughness=0.94, noise_scale=4.5, noise_var=0.09, bump_strength=0.14)
    mats["timber"] = _make_mat("HC_Timber_Deck", _hex("#9D6C43"), roughness=0.68, noise_scale=6.0, noise_var=0.16, bump_strength=0.12)
    mats["thatch"] = _make_mat("HC_Thatch_Roof", _hex("#C4A56B"), roughness=0.95, noise_scale=9.0, noise_var=0.20, bump_strength=0.28)
    mats["lotus_water"] = _make_mat("HC_Lotus_Water", _hex("#2A7878"), roughness=0.09, ior=1.333, transmission=0.22, coat=0.6, noise_scale=0.55, bump_strength=0.14, noise_4d=True)
    mats["lake_bed"] = _make_mat("HC_Lake_Bed", _hex("#1E3B35"), roughness=0.95)
    mats["ocean_shallow"] = _make_mat("HC_Ocean_Shallow", _hex("#3C99A8"), roughness=0.12, ior=1.333, alpha=0.55, noise_scale=0.35, bump_strength=0.16, noise_4d=True)

    # Street Props, Scooters, Food Cart & Foliage
    mats["plastic_blue"] = _make_mat("HC_Plastic_Blue", _hex("#1E73D1"), roughness=0.34)
    mats["plastic_red"] = _make_mat("HC_Plastic_Red", _hex("#D93B32"), roughness=0.34)
    mats["fabric_cream"] = _make_mat("HC_Fabric_Cream", _hex("#F2ECE0"), roughness=0.86)
    mats["pho_glow"] = _make_mat("HC_Pho_SignGlow", _hex("#FFE5B0"), roughness=0.30, emission_color=_hex("#FFD685"), emission_strength=2.2)
    mats["tea_amber"] = _make_mat("HC_Tea_Amber", _hex("#D99B29"), roughness=0.12, transmission=0.55)
    mats["scooter_white"] = _make_mat("HC_Scooter_White", _hex("#F2F5F8"), roughness=0.22, coat=0.65)
    mats["scooter_navy"] = _make_mat("HC_Scooter_Navy", _hex("#1C345E"), roughness=0.22, coat=0.65)
    mats["scooter_mint"] = _make_mat("HC_Scooter_Mint", _hex("#5AC4A8"), roughness=0.22, coat=0.65)
    mats["bark"] = _make_mat("HC_Tree_Bark", _hex("#594332"), roughness=0.92, noise_scale=5.0, noise_var=0.18, bump_strength=0.22)
    mats["leaf_xacu"] = _make_mat("HC_Leaf_Xacu", _hex("#3E7B39"), roughness=0.72, noise_scale=2.5, noise_var=0.22)
    mats["leaf_phuong"] = _make_mat("HC_Leaf_Phuong", _hex("#DC3E26"), roughness=0.68, noise_scale=3.0, noise_var=0.24)
    mats["leaf_banglang"] = _make_mat("HC_Leaf_BangLang", _hex("#8F62C9"), roughness=0.70, noise_scale=3.0, noise_var=0.22)
    mats["leaf_palm"] = _make_mat("HC_Leaf_Palm", _hex("#4A8F3E"), roughness=0.65)
    mats["lotus_leaf"] = _make_mat("HC_Lotus_Leaf", _hex("#4F8F42"), roughness=0.62)
    mats["lotus_pink"] = _make_mat("HC_Lotus_Pink", _hex("#F288B0"), roughness=0.55, emission_color=_hex("#FF9DC2"), emission_strength=0.12)
    mats["lamp_green"] = _make_mat("HC_Lamp_MossGreen", _hex("#264436"), roughness=0.38, metallic=0.65)
    mats["warm_bulb"] = _make_mat("HC_Warm_Bulb", _hex("#FFE6B3"), roughness=0.20, emission_color=_hex("#FFCB73"), emission_strength=5.0)
    mats["bin_green"] = _make_mat("HC_Bin_Green", _hex("#2C8A56"), roughness=0.45)
    mats["ceramic_teal"] = _make_mat("HC_Ceramic_Teal", _hex("#2D767F"), roughness=0.24, coat=0.55)
    mats["ev_green"] = _make_mat("HC_EV_Emerald", _hex("#22C47F"), roughness=0.28, emission_color=_hex("#22E896"), emission_strength=1.2)
    mats["surf_coral"] = _make_mat("HC_Surf_Coral", _hex("#E86A50"), roughness=0.25, coat=0.65)
    mats["roller_pink"] = _make_mat("HC_Coaster_Red", _hex("#D84A3A"), roughness=0.32, metallic=0.45)
    mats["roller_teal"] = _make_mat("HC_Coaster_Teal", _hex("#2399A8"), roughness=0.32, metallic=0.45)

    return mats


# ---------- Shared Blender 5.x Safe Geometry Helpers ----------

def ensure_collection(name: str, parent=None):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
    if parent is not None and col.name not in parent.children:
        parent.children.link(col)
    return col


def _finish_mesh(bm, name, col, mat, smooth=True, loc=(0, 0, 0), rot=(0, 0, 0)):
    bm.normal_update()
    me = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(me)
    bm.free()
    if smooth and len(me.polygons) > 0:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if mat is not None:
        me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = rot
    col.objects.link(ob)
    return ob


def make_beveled_box(name, col, size_xyz, loc_xyz, mat, bevel=0.02, segments=2, rot_xyz=(0, 0, 0)):
    sx, sy, sz = size_xyz
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts[:])
    bw = min(bevel, min(sx, sy, sz) * 0.22)
    if bw > 0.001:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bw, segments=segments, affect="EDGES", clamp_overlap=True)
    return _finish_mesh(bm, name, col, mat, smooth=True, loc=loc_xyz, rot=rot_xyz)


def make_cylinder(name, col, r1, r2, depth, loc_xyz, mat, segs=16, rot_xyz=(0, 0, 0), smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
    return _finish_mesh(bm, name, col, mat, smooth=smooth, loc=loc_xyz, rot=rot_xyz)


def make_sphere(name, col, radius, loc_xyz, mat, segs=16, rings=10, scale_xyz=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    if scale_xyz != (1, 1, 1):
        bmesh.ops.scale(bm, vec=scale_xyz, verts=bm.verts[:])
    return _finish_mesh(bm, name, col, mat, smooth=True, loc=loc_xyz)


def make_torus(name, col, major_r, minor_r, loc_xyz, mat, major_seg=48, minor_seg=10, rot_xyz=(0, 0, 0)):
    bm = bmesh.new()
    verts_ring = []
    for i in range(major_seg):
        a = (i / major_seg) * math.tau
        ca, sa = math.cos(a), math.sin(a)
        ring = []
        for j in range(minor_seg):
            b = (j / minor_seg) * math.tau
            cb, sb = math.cos(b), math.sin(b)
            rr = major_r + minor_r * cb
            ring.append(bm.verts.new((rr * ca, rr * sa, minor_r * sb)))
        verts_ring.append(ring)
    for i in range(major_seg):
        ni = (i + 1) % major_seg
        for j in range(minor_seg):
            nj = (j + 1) % minor_seg
            bm.faces.new((verts_ring[i][j], verts_ring[ni][j], verts_ring[ni][nj], verts_ring[i][nj]))
    return _finish_mesh(bm, name, col, mat, smooth=True, loc=loc_xyz, rot=rot_xyz)


def make_beam(name, col, p1, p2, radius, mat, segs=8):
    """Create a strut/beam connecting 3D points p1 and p2."""
    from mathutils import Vector
    v1, v2 = Vector(p1), Vector(p2)
    diff = v2 - v1
    length = diff.length
    if length < 1e-4:
        return None
    mid = (v1 + v2) * 0.5
    quat = diff.normalized().to_track_quat("Z", "Y")
    ob = make_cylinder(name, col, radius, radius, length, mid, mat, segs=segs)
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = quat
    ob.rotation_mode = "XYZ"
    return ob


def make_flag_cloth(name, col, pole_edge_xyz, width, height, mat, rot_z=0.0, rot_y=0.0, nx=24, ny=16):
    """Create 24x16 quad VN flag extending along +X from pole_edge_xyz with clean 0..1 UVs & Pin_Pole vgroup."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    grid = []
    for j in range(ny + 1):
        v = j / ny
        row = []
        for i in range(nx + 1):
            u = i / nx
            # Subtle static ripple so flags already feel alive in Stage 2 stills
            wave_y = math.sin(u * math.tau * 1.15) * (width * 0.045 * u)
            row.append(bm.verts.new((u * width, wave_y, (v - 0.5) * height)))
        grid.append(row)
    for j in range(ny):
        for i in range(nx):
            f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            uvs = [
                (i / nx, j / ny),
                ((i + 1) / nx, j / ny),
                ((i + 1) / nx, (j + 1) / ny),
                (i / nx, (j + 1) / ny),
            ]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv

    ob = _finish_mesh(bm, name, col, mat, smooth=True, loc=pole_edge_xyz, rot=(0.0, rot_y, rot_z))
    vg = ob.vertex_groups.new(name="Pin_Pole")
    for vert in ob.data.vertices:
        u = vert.co.x / max(width, 1e-4)
        if u <= 0.16:
            w = max(0.0, 1.0 - (u / 0.16))
            vg.add([vert.index], w, "REPLACE")
    return ob


def instance_asset(asset_col_name: str, inst_name: str, target_col, loc_xyz, rot_z: float = 0.0, scale=(1.0, 1.0, 1.0)):
    asset_col = bpy.data.collections.get(asset_col_name)
    if asset_col is None:
        raise RuntimeError(f"Asset collection missing: {asset_col_name}")
    emp = bpy.data.objects.new(inst_name, None)
    emp.instance_type = "COLLECTION"
    emp.instance_collection = asset_col
    emp.location = loc_xyz
    emp.rotation_euler = (0.0, 0.0, rot_z)
    emp.scale = scale
    target_col.objects.link(emp)
    return emp
