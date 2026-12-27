"""01_materials.py — Shared PBR material & procedural texture library (Blender 5.3.1 safe)."""
import math
import bpy


def _make_rgba_image(name: str, w: int, h: int, draw_fn):
    old = bpy.data.images.get(name)
    if old is not None:
        bpy.data.images.remove(old, do_unlink=True)
    img = bpy.data.images.new(name, width=w, height=h, alpha=True)
    buf = [0.0] * (w * h * 4)
    draw_fn(buf, w, h)
    img.pixels.foreach_set(buf)
    img.pack()
    return img


def _fill_rect(buf, w, h, x0, y0, x1, y1, col):
    xa = max(0, int(x0))
    xb = min(w, int(x1))
    ya = max(0, int(y0))
    yb = min(h, int(y1))
    r, g, b, a = col
    for y in range(ya, yb):
        row = y * w * 4
        for x in range(xa, xb):
            i = row + x * 4
            buf[i] = r
            buf[i + 1] = g
            buf[i + 2] = b
            buf[i + 3] = a


def _draw_marquina(buf, w, h):
    """Deep Nero Marquina black marble with organic diagonal white & champagne-gold veins."""
    for y in range(h):
        ny = y / h
        row = y * w * 4
        for x in range(w):
            nx = x / w
            warp = (
                0.15 * math.sin(nx * 6.283 * 1.4 + ny * 3.9)
                + 0.075 * math.sin(nx * 13.5 - ny * 9.8 + 1.1)
                + 0.035 * math.sin(nx * 28.0 + ny * 22.0)
            )
            p1 = abs(math.sin((nx * 1.7 + ny * 1.2 + warp) * math.pi * 2.0))
            v1 = max(0.0, 1.0 - p1 * 13.0) ** 2.2
            p2 = abs(math.sin((nx * 0.9 - ny * 1.8 + warp * 1.35 + 0.32) * math.pi * 2.0))
            v2 = max(0.0, 1.0 - p2 * 21.0) ** 2.5
            shade = 0.065 + 0.022 * math.sin(nx * 9.0 + ny * 7.0)
            i = row + x * 4
            buf[i] = min(1.0, shade + v1 * 0.62 + v2 * 0.42)
            buf[i + 1] = min(1.0, shade + v1 * 0.60 + v2 * 0.32)
            buf[i + 2] = min(1.0, shade + 0.01 + v1 * 0.56 + v2 * 0.16)
            buf[i + 3] = 1.0


def _draw_calacatta(buf, w, h):
    """Luminous white Calacatta marble with soft grey & champagne-gold veins."""
    for y in range(h):
        ny = y / h
        row = y * w * 4
        for x in range(w):
            nx = x / w
            warp = (
                0.18 * math.sin(nx * 6.283 * 1.2 + ny * 4.2)
                + 0.08 * math.sin(nx * 12.2 - ny * 8.4 + 0.7)
                + 0.03 * math.sin(nx * 25.0 + ny * 18.0)
            )
            p1 = abs(math.sin((nx * 1.4 + ny * 1.1 + warp) * math.pi * 2.0))
            grey = max(0.0, 1.0 - p1 * 7.2) ** 1.8
            p2 = abs(math.sin((nx * 0.8 + ny * 1.6 + warp * 1.25 + 0.44) * math.pi * 2.0))
            gold = max(0.0, 1.0 - p2 * 18.0) ** 2.3
            base = 0.94 + 0.02 * math.sin(nx * 7.0 - ny * 5.0)
            i = row + x * 4
            buf[i] = max(0.0, min(1.0, base - grey * 0.23 - gold * 0.04))
            buf[i + 1] = max(0.0, min(1.0, base - grey * 0.23 - gold * 0.14))
            buf[i + 2] = max(0.0, min(1.0, base - grey * 0.21 - gold * 0.29))
            buf[i + 3] = 1.0


def _draw_command_wall(buf, w, h):
    """Executive 3-pane dark navy Command Center dashboard."""
    _fill_rect(buf, w, h, 0, 0, w, h, (0.03, 0.06, 0.12, 1.0))
    for px0, px1 in [(8, 168), (176, 336), (344, 504)]:
        _fill_rect(buf, w, h, px0, 12, px1, h - 12, (0.05, 0.11, 0.20, 1.0))
        _fill_rect(buf, w, h, px0, h - 38, px1, h - 12, (0.08, 0.17, 0.30, 1.0))
        _fill_rect(buf, w, h, px0 + 10, h - 29, px0 + 82, h - 21, (0.88, 0.69, 0.34, 1.0))
    for k in range(4):
        bx = 18 + k * 34
        bh = 52 + (k * 28) % 90
        col = (0.22, 0.76, 0.94, 1.0) if k % 2 == 0 else (0.90, 0.70, 0.32, 1.0)
        _fill_rect(buf, w, h, bx, 28, bx + 22, 28 + bh, col)
    _fill_rect(buf, w, h, 18, 160, 156, 200, (0.08, 0.16, 0.28, 1.0))
    _fill_rect(buf, w, h, 26, 174, 128, 186, (0.36, 0.86, 0.98, 1.0))
    for i in range(12):
        cx = 188 + i * 11
        cy = 58 + int(68 * (0.4 + 0.55 * math.sin(i * 0.45 + 0.2)) + i * 4.5)
        _fill_rect(buf, w, h, cx, cy - 4, cx + 9, cy + 4, (0.38, 0.88, 1.0, 1.0))
        _fill_rect(buf, w, h, cx + 2, 34, cx + 6, cy - 4, (0.10, 0.36, 0.56, 1.0))
    _fill_rect(buf, w, h, 188, 166, 324, 204, (0.09, 0.18, 0.32, 1.0))
    _fill_rect(buf, w, h, 198, 178, 280, 192, (0.94, 0.74, 0.36, 1.0))
    for r in range(3):
        by = 36 + r * 52
        _fill_rect(buf, w, h, 356, by, 492, by + 38, (0.07, 0.14, 0.26, 1.0))
        bar_col = (0.28, 0.82, 0.76, 1.0) if r == 1 else (0.90, 0.70, 0.34, 1.0)
        _fill_rect(buf, w, h, 366, by + 12, 366 + 44 + r * 26, by + 24, bar_col)


def _draw_strategy(buf, w, h):
    """VIP Boardroom Strategy Presentation screen."""
    _fill_rect(buf, w, h, 0, 0, w, h, (0.04, 0.08, 0.16, 1.0))
    _fill_rect(buf, w, h, 16, h - 46, w - 16, h - 16, (0.07, 0.14, 0.26, 1.0))
    _fill_rect(buf, w, h, 28, h - 36, 224, h - 24, (0.92, 0.74, 0.38, 1.0))
    _fill_rect(buf, w, h, 28, 24, 340, h - 62, (0.06, 0.11, 0.21, 1.0))
    for i in range(14):
        gx = 46 + i * 20
        gy = 44 + i * 8 + int(16 * math.sin(i * 0.7))
        _fill_rect(buf, w, h, gx, 38, gx + 10, gy, (0.14, 0.42, 0.68, 1.0))
        _fill_rect(buf, w, h, gx, gy, gx + 10, gy + 7, (0.42, 0.88, 1.0, 1.0))
    for k in range(3):
        ky = 32 + k * 54
        _fill_rect(buf, w, h, 360, ky, 492, ky + 42, (0.08, 0.16, 0.28, 1.0))
        col = (0.92, 0.72, 0.34, 1.0) if k == 0 else (0.34, 0.80, 0.92, 1.0)
        _fill_rect(buf, w, h, 372, ky + 14, 460 - k * 14, ky + 26, col)


def _draw_gold_art(buf, w, h):
    """Warm abstract brushed-gold, ivory & espresso gallery painting."""
    for y in range(h):
        ny = y / h
        row = y * w * 4
        for x in range(w):
            nx = x / w
            band = math.sin(nx * 4.5 + ny * 2.2) * 0.5 + 0.5
            wave = math.cos(nx * 9.0 - ny * 5.0 + 0.4) * 0.5 + 0.5
            if ny < 0.32 + 0.08 * band:
                r, g, b = 0.20 + 0.14 * wave, 0.14 + 0.09 * wave, 0.10 + 0.05 * wave
            elif ny < 0.58 + 0.08 * wave:
                r, g, b = 0.79 + 0.15 * band, 0.62 + 0.14 * band, 0.34 + 0.10 * band
            else:
                r, g, b = 0.91 - 0.09 * wave, 0.87 - 0.09 * wave, 0.81 - 0.08 * wave
            i = row + x * 4
            buf[i] = min(1.0, r)
            buf[i + 1] = min(1.0, g)
            buf[i + 2] = min(1.0, b)
            buf[i + 3] = 1.0


def _ensure_pbr(
    name: str,
    color,
    roughness: float = 0.45,
    metallic: float = 0.0,
    ior: float = 1.45,
    alpha: float = 1.0,
    transmission: float = 0.0,
    coat: float = 0.0,
    coat_roughness: float = 0.12,
    emission=None,
    emit_strength: float = 0.0,
):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = ior
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Coat Roughness" in bsdf.inputs:
        bsdf.inputs["Coat Roughness"].default_value = coat_roughness
    if emission is not None and emit_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emit_strength
    return m


def _ensure_tex_mat(
    name: str,
    image,
    roughness: float = 0.16,
    coat: float = 0.25,
    emit_strength: float = 0.0,
):
    old = bpy.data.materials.get(name)
    if old is not None:
        bpy.data.materials.remove(old, do_unlink=True)
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emit_strength > 0.0 and "Emission Color" in bsdf.inputs:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    return m


def build_materials() -> dict:
    """Create & return the complete TT_CEO_Thanh PBR material dictionary."""
    img_marquina = _make_rgba_image("TT_ceo_marquina", 512, 512, _draw_marquina)
    img_calacatta = _make_rgba_image("TT_ceo_calacatta", 512, 512, _draw_calacatta)
    img_command = _make_rgba_image("TT_ceo_command", 512, 256, _draw_command_wall)
    img_strategy = _make_rgba_image("TT_ceo_strategy", 512, 256, _draw_strategy)
    img_art = _make_rgba_image("TT_ceo_art", 256, 256, _draw_gold_art)

    mats = {
        # Procedural marble & UI/art displays
        "marquina": _ensure_tex_mat("TT_CEO_Marquina", img_marquina, roughness=0.14, coat=0.42),
        "calacatta": _ensure_tex_mat("TT_CEO_Calacatta", img_calacatta, roughness=0.15, coat=0.35),
        "command": _ensure_tex_mat("TT_CEO_CommandScr", img_command, roughness=0.14, coat=0.15, emit_strength=1.35),
        "strategy": _ensure_tex_mat("TT_CEO_StrategyScr", img_strategy, roughness=0.14, coat=0.15, emit_strength=1.30),
        "art": _ensure_tex_mat("TT_CEO_GoldArt", img_art, roughness=0.36, coat=0.05, emit_strength=0.12),
        # Architecture & Quiet Luxury finishes
        "slab": _ensure_pbr("TT_CEO_Slab", (0.91, 0.90, 0.88), roughness=0.46),
        "wall": _ensure_pbr("TT_CEO_Wall", (0.92, 0.90, 0.87), roughness=0.68),
        "terrace": _ensure_pbr("TT_CEO_TerraceStone", (0.81, 0.79, 0.75), roughness=0.62),
        "walnut": _ensure_pbr("TT_CEO_Walnut", (0.30, 0.18, 0.10), roughness=0.38, coat=0.14),
        "walnut_dk": _ensure_pbr("TT_CEO_WalnutDark", (0.18, 0.11, 0.06), roughness=0.40, coat=0.12),
        "teak": _ensure_pbr("TT_CEO_Teak", (0.48, 0.31, 0.17), roughness=0.52),
        "brass": _ensure_pbr("TT_CEO_Brass", (0.82, 0.64, 0.31), roughness=0.26, metallic=1.0),
        "chrome": _ensure_pbr("TT_CEO_Chrome", (0.88, 0.90, 0.92), roughness=0.12, metallic=1.0),
        "mullion": _ensure_pbr("TT_CEO_Mullion", (0.09, 0.10, 0.13), roughness=0.32, metallic=0.82),
        "glass": _ensure_pbr("TT_CEO_Glass", (0.74, 0.86, 0.95), roughness=0.05, ior=1.52, alpha=0.20, transmission=0.80),
        "vitrine": _ensure_pbr("TT_CEO_VitrineGlass", (0.86, 0.95, 1.0), roughness=0.04, ior=1.52, alpha=0.11, transmission=0.88),
        "tower_glass": _ensure_pbr("TT_CEO_TowerGlass", (0.12, 0.19, 0.28), roughness=0.14, metallic=0.42, alpha=0.90),
        # Furniture textiles & leathers
        "cognac": _ensure_pbr("TT_CEO_Cognac", (0.54, 0.29, 0.14), roughness=0.44, coat=0.18, coat_roughness=0.28),
        "charcoal": _ensure_pbr("TT_CEO_Charcoal", (0.11, 0.12, 0.15), roughness=0.50),
        "cream": _ensure_pbr("TT_CEO_Cream", (0.85, 0.81, 0.75), roughness=0.84),
        "linen": _ensure_pbr("TT_CEO_Linen", (0.93, 0.91, 0.88), roughness=0.88),
        "taupe": _ensure_pbr("TT_CEO_Taupe", (0.56, 0.50, 0.44), roughness=0.86),
        "rug": _ensure_pbr("TT_CEO_Rug", (0.72, 0.67, 0.60), roughness=0.95),
        "tub": _ensure_pbr("TT_CEO_MarbleTub", (0.95, 0.94, 0.92), roughness=0.13, coat=0.45),
        # Pool & Landscape
        "pool_tile": _ensure_pbr("TT_CEO_PoolTile", (0.07, 0.52, 0.64), roughness=0.26),
        "pool_water": _ensure_pbr("TT_CEO_PoolWater", (0.16, 0.73, 0.86), roughness=0.05, ior=1.333, alpha=0.58, transmission=0.65),
        "concrete": _ensure_pbr("TT_CEO_Planter", (0.54, 0.54, 0.53), roughness=0.76),
        "soil": _ensure_pbr("TT_CEO_Soil", (0.16, 0.11, 0.08), roughness=0.95),
        "leaf_d": _ensure_pbr("TT_CEO_LeafDark", (0.07, 0.22, 0.07), roughness=0.62),
        "leaf_m": _ensure_pbr("TT_CEO_LeafMid", (0.14, 0.36, 0.11), roughness=0.58),
        "leaf_l": _ensure_pbr("TT_CEO_LeafLight", (0.26, 0.48, 0.16), roughness=0.54),
        # Lighting accents (3000K warm luxury + subtle cool mirror glow)
        "led_warm": _ensure_pbr("TT_CEO_GlowWarm", (1.0, 0.82, 0.52), roughness=0.18, emission=(1.0, 0.78, 0.42), emit_strength=2.8),
        "led_cool": _ensure_pbr("TT_CEO_GlowCool", (0.76, 0.92, 1.0), roughness=0.18, emission=(0.72, 0.90, 1.0), emit_strength=2.0),
        # Character PBR shaders (warm Vietnamese skin tones tuned for AgX so never chalky)
        "skin": _ensure_pbr("TT_Char_Skin", (0.64, 0.44, 0.33), roughness=0.52, coat=0.04),
        "hair": _ensure_pbr("TT_Char_Hair", (0.035, 0.03, 0.03), roughness=0.38),
        "eye_dark": _ensure_pbr("TT_Char_EyeDark", (0.04, 0.04, 0.05), roughness=0.12),
        "lip": _ensure_pbr("TT_Char_Lip", (0.50, 0.28, 0.24), roughness=0.45),
        "suit_navy": _ensure_pbr("TT_Char_SuitNavy", (0.07, 0.10, 0.17), roughness=0.76),
        "suit_slate": _ensure_pbr("TT_Char_SuitSlate", (0.13, 0.17, 0.24), roughness=0.76),
        "knit_dark": _ensure_pbr("TT_Char_KnitDark", (0.14, 0.15, 0.17), roughness=0.86),
        "shirt_white": _ensure_pbr("TT_Char_ShirtWhite", (0.93, 0.93, 0.92), roughness=0.82),
        "cardigan_cream": _ensure_pbr("TT_Char_CardiganCream", (0.84, 0.79, 0.71), roughness=0.88),
        "top_sage": _ensure_pbr("TT_Char_TopSage", (0.48, 0.56, 0.51), roughness=0.84),
        "trouser_beige": _ensure_pbr("TT_Char_TrouserBeige", (0.76, 0.70, 0.60), roughness=0.86),
        "shoe_black": _ensure_pbr("TT_Char_ShoeBlack", (0.08, 0.08, 0.09), roughness=0.34, coat=0.25),
        "shoe_brown": _ensure_pbr("TT_Char_ShoeBrown", (0.28, 0.15, 0.08), roughness=0.36, coat=0.22),
        "shoe_white": _ensure_pbr("TT_Char_ShoeWhite", (0.92, 0.92, 0.90), roughness=0.42),
    }
    return mats
