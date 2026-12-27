"""01_ecosystem_materials.py — Shared PBR material palette for Characters, Animals, Marine & Ground Vehicles (Blender 5.3.1 safe)."""
import bpy


def _pbr(
    name: str,
    color,
    roughness: float = 0.45,
    metallic: float = 0.0,
    ior: float = 1.45,
    alpha: float = 1.0,
    coat: float = 0.0,
    coat_roughness: float = 0.12,
    emission=None,
    emit_strength: float = 0.0,
):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = ior
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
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


def build_ecosystem_materials() -> dict:
    return {
        # Characters — skin, hair, face
        "skin_vn": _pbr("Eco_SkinVN", (0.66, 0.46, 0.35), roughness=0.52, coat=0.04),
        "skin_tan": _pbr("Eco_SkinTan", (0.58, 0.40, 0.30), roughness=0.54, coat=0.04),
        "hair_black": _pbr("Eco_HairBlack", (0.04, 0.035, 0.035), roughness=0.40),
        "hair_brown": _pbr("Eco_HairBrown", (0.19, 0.12, 0.08), roughness=0.46),
        "hair_silver": _pbr("Eco_HairSilver", (0.46, 0.46, 0.48), roughness=0.44),
        "eye_dark": _pbr("Eco_EyeDark", (0.04, 0.04, 0.05), roughness=0.14),
        "lip": _pbr("Eco_Lip", (0.52, 0.29, 0.25), roughness=0.44),
        # Character outfits
        "suit_navy": _pbr("Eco_SuitNavy", (0.07, 0.10, 0.19), roughness=0.76),
        "suit_sec": _pbr("Eco_SuitSecurity", (0.06, 0.08, 0.15), roughness=0.72),
        "suit_slate": _pbr("Eco_SuitSlate", (0.16, 0.21, 0.28), roughness=0.78),
        "hoodie_char": _pbr("Eco_HoodieChar", (0.19, 0.20, 0.22), roughness=0.90),
        "jacket_blue": _pbr("Eco_JacketBlue", (0.11, 0.16, 0.26), roughness=0.70),
        "knit_olive": _pbr("Eco_KnitOlive", (0.28, 0.30, 0.15), roughness=0.92),
        "shirt_white": _pbr("Eco_ShirtWhite", (0.93, 0.93, 0.91), roughness=0.82),
        "coat_doctor": _pbr("Eco_CoatDoctor", (0.95, 0.96, 0.97), roughness=0.76),
        "scrub_teal": _pbr("Eco_ScrubTeal", (0.15, 0.50, 0.48), roughness=0.80),
        "cardigan_cream": _pbr("Eco_CardiganCream", (0.85, 0.80, 0.72), roughness=0.88),
        "top_sage": _pbr("Eco_TopSage", (0.48, 0.58, 0.52), roughness=0.84),
        "shirt_teal": _pbr("Eco_ShirtTeal", (0.14, 0.28, 0.34), roughness=0.80),
        "vest_tact": _pbr("Eco_VestTact", (0.14, 0.15, 0.17), roughness=0.78),
        "suit_sand": _pbr("Eco_SuitSand", (0.68, 0.61, 0.51), roughness=0.78),
        "suit_cream": _pbr("Eco_SuitCream", (0.88, 0.84, 0.77), roughness=0.76),
        "apron_brown": _pbr("Eco_ApronBrown", (0.36, 0.22, 0.13), roughness=0.58, coat=0.14),
        "polo_ivory": _pbr("Eco_PoloIvory", (0.88, 0.85, 0.78), roughness=0.86),
        "short_khaki": _pbr("Eco_ShortKhaki", (0.60, 0.54, 0.43), roughness=0.86),
        "denim": _pbr("Eco_Denim", (0.13, 0.19, 0.28), roughness=0.88),
        "cargo_dark": _pbr("Eco_CargoDark", (0.14, 0.15, 0.16), roughness=0.88),
        "trouser_beige": _pbr("Eco_TrouserBeige", (0.76, 0.70, 0.60), roughness=0.86),
        "scarf_gold": _pbr("Eco_ScarfGold", (0.78, 0.65, 0.46), roughness=0.68),
        "shoe_black": _pbr("Eco_ShoeBlack", (0.07, 0.07, 0.08), roughness=0.34, coat=0.22),
        "shoe_brown": _pbr("Eco_ShoeBrown", (0.28, 0.15, 0.08), roughness=0.36, coat=0.20),
        "shoe_white": _pbr("Eco_ShoeWhite", (0.92, 0.92, 0.90), roughness=0.42),
        # Animals & Wildlife
        "fur_corgi": _pbr("Eco_FurCorgi", (0.74, 0.44, 0.20), roughness=0.88),
        "fur_golden": _pbr("Eco_FurGolden", (0.76, 0.58, 0.30), roughness=0.88),
        "fur_shiba": _pbr("Eco_FurShiba", (0.70, 0.38, 0.16), roughness=0.86),
        "fur_cream": _pbr("Eco_FurCream", (0.92, 0.89, 0.82), roughness=0.88),
        "fur_grey": _pbr("Eco_FurGrey", (0.40, 0.42, 0.45), roughness=0.86),
        "bird_white": _pbr("Eco_BirdWhite", (0.94, 0.94, 0.93), roughness=0.72),
        "bird_slate": _pbr("Eco_BirdSlate", (0.42, 0.46, 0.52), roughness=0.70),
        "bird_beak": _pbr("Eco_BirdBeak", (0.92, 0.68, 0.16), roughness=0.38),
        "pigeon_neck": _pbr("Eco_PigeonNeck", (0.24, 0.38, 0.34), roughness=0.38, metallic=0.25),
        "parrot_green": _pbr("Eco_ParrotGreen", (0.12, 0.58, 0.20), roughness=0.58),
        "parrot_red": _pbr("Eco_ParrotRed", (0.82, 0.18, 0.12), roughness=0.48),
        "koi_orange": _pbr("Eco_KoiOrange", (0.92, 0.36, 0.10), roughness=0.28, coat=0.45),
        "koi_gold": _pbr("Eco_KoiGold", (0.94, 0.72, 0.18), roughness=0.26, coat=0.45),
        "nose_black": _pbr("Eco_NoseBlack", (0.06, 0.06, 0.07), roughness=0.25),
        # Automotive & Marine luxury finishes (gloss clearcoat!)
        "hull_white": _pbr("Eco_HullWhite", (0.95, 0.95, 0.94), roughness=0.14, coat=0.78, coat_roughness=0.06),
        "hull_navy": _pbr("Eco_HullNavy", (0.05, 0.09, 0.18), roughness=0.16, metallic=0.25, coat=0.80, coat_roughness=0.06),
        "hull_champ": _pbr("Eco_HullChamp", (0.72, 0.62, 0.46), roughness=0.22, metallic=0.45, coat=0.70),
        "hull_rib": _pbr("Eco_HullRIB", (0.11, 0.16, 0.24), roughness=0.54),
        "hull_teal": _pbr("Eco_HullTeal", (0.12, 0.64, 0.68), roughness=0.18, coat=0.72),
        "car_navy": _pbr("Eco_CarNavy", (0.06, 0.11, 0.22), roughness=0.16, metallic=0.55, coat=0.82, coat_roughness=0.05),
        "car_silver": _pbr("Eco_CarSilver", (0.68, 0.71, 0.75), roughness=0.18, metallic=0.85, coat=0.78, coat_roughness=0.06),
        "car_white": _pbr("Eco_CarWhite", (0.93, 0.94, 0.95), roughness=0.16, metallic=0.12, coat=0.78, coat_roughness=0.06),
        "amb_teal": _pbr("Eco_AmbTeal", (0.10, 0.58, 0.56), roughness=0.24, coat=0.55),
        "amb_glow": _pbr("Eco_AmbCrossGlow", (0.18, 0.86, 0.78), roughness=0.2, emission=(0.18, 0.86, 0.78), emit_strength=1.8),
        "glass_tint": _pbr("Eco_GlassTint", (0.07, 0.11, 0.16), roughness=0.06, ior=1.52, alpha=0.76, coat=0.65),
        "glass_gate": _pbr("Eco_GlassGate", (0.72, 0.86, 0.94), roughness=0.05, ior=1.52, alpha=0.26),
        "solar_panel": _pbr("Eco_SolarPanel", (0.05, 0.08, 0.16), roughness=0.18, metallic=0.45, coat=0.60),
        "teak": _pbr("Eco_Teak", (0.50, 0.33, 0.18), roughness=0.48, coat=0.10),
        "cognac": _pbr("Eco_Cognac", (0.56, 0.31, 0.15), roughness=0.42, coat=0.20),
        "rubber": _pbr("Eco_Rubber", (0.07, 0.07, 0.08), roughness=0.88),
        "alloy": _pbr("Eco_Alloy", (0.80, 0.82, 0.85), roughness=0.18, metallic=1.0),
        "brass": _pbr("Eco_Brass", (0.82, 0.64, 0.30), roughness=0.25, metallic=1.0),
        "mullion": _pbr("Eco_Mullion", (0.10, 0.11, 0.14), roughness=0.32, metallic=0.78),
        "buoy_orange": _pbr("Eco_BuoyOrange", (0.94, 0.34, 0.08), roughness=0.34),
        "light_white": _pbr("Eco_LEDWhite", (1.0, 0.98, 0.94), roughness=0.15, emission=(1.0, 0.96, 0.90), emit_strength=2.6),
        "light_red": _pbr("Eco_LEDRed", (0.95, 0.14, 0.12), roughness=0.15, emission=(0.95, 0.14, 0.12), emit_strength=2.4),
        "light_blue": _pbr("Eco_LEDBlue", (0.16, 0.56, 1.0), roughness=0.15, emission=(0.18, 0.58, 1.0), emit_strength=2.8),
        "light_warm": _pbr("Eco_LEDWarm", (1.0, 0.82, 0.50), roughness=0.18, emission=(1.0, 0.80, 0.45), emit_strength=2.4),
    }
