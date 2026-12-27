"""05_lighting_camera.py — BLENDER_EEVEE lighting rig, 3000K accents & 4 audit cameras."""
import math
import bpy
from mathutils import Vector


def _add_area(col, name, loc, target, energy, color, size):
    ld = bpy.data.lights.new(name, type='AREA')
    ld.energy = energy
    ld.color = color
    ld.size = size
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    col.objects.link(ob)
    return ob


def _add_point(col, name, loc, energy, color=(1.0, 0.80, 0.50), radius=0.25):
    ld = bpy.data.lights.new(name, type='POINT')
    ld.energy = energy
    ld.color = color
    ld.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    col.objects.link(ob)
    return ob


def _add_cam(col, name, loc, target, lens=46.0, ortho_scale=None):
    cd = bpy.data.cameras.new(name)
    if ortho_scale is not None:
        cd.type = 'ORTHO'
        cd.ortho_scale = ortho_scale
    else:
        cd.lens = lens
    ob = bpy.data.objects.new(name, cd)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    col.objects.link(ob)
    return ob


def setup_lighting_and_cameras(scene) -> dict:
    col = bpy.data.collections.get("99_Cameras_Lights")
    if col is None:
        col = bpy.data.collections.new("99_Cameras_Lights")
        scene.collection.children.link(col)
    else:
        for o in list(col.objects):
            bpy.data.objects.remove(o, do_unlink=True)

    # Oblique warm daylight sun
    sun_d = bpy.data.lights.new("CEO_Sun", type='SUN')
    sun_d.energy = 4.2
    sun_d.color = (1.0, 0.95, 0.86)
    sun_d.angle = math.radians(2.0)
    sun_o = bpy.data.objects.new("CEO_Sun", sun_d)
    sun_o.location = (-28.0, -26.0, 36.0)
    sun_o.rotation_euler = (Vector((0, 0, 0)) - Vector((-28, -26, 36))).to_track_quat('-Z', 'Y').to_euler()
    col.objects.link(sun_o)

    # Soft cool sky bounce + warm interior fill
    _add_area(col, "CEO_FillCool", (26, 22, 22), (0, 0, 0), 780, (0.86, 0.92, 1.0), 16.0)
    _add_area(col, "CEO_FillWarm", (-4, -14, 14), (2, 0, 0), 650, (1.0, 0.90, 0.78), 12.0)

    # 3000K warm practical accents (soft radius to avoid harsh specular hotspots on marble)
    _add_point(col, "CEO_LED_Rec", (1.0, 2.0, 2.5), 55, (1.0, 0.80, 0.50), 0.95)
    _add_point(col, "CEO_LED_Cmd", (-2.8, 5.9, 2.2), 50, (1.0, 0.82, 0.54), 0.95)
    _add_point(col, "CEO_LED_Wine", (4.5, 1.4, 1.9), 48, (1.0, 0.78, 0.45), 0.85)
    _add_point(col, "CEO_LED_Vit", (-4.2, -2.5, 2.85), 26, (0.78, 0.92, 1.0), 0.35)
    _add_point(col, "CEO_LED_Bed", (8.65, 7.6, 2.0), 48, (1.0, 0.80, 0.50), 0.85)

    # Bright gallery world (Blender 5.3: world already has node_tree)
    world = bpy.data.worlds.get("CEO_Pro_World") or bpy.data.worlds.new("CEO_Pro_World")
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.89, 0.90, 0.92, 1.0)
    bg.inputs["Strength"].default_value = 0.44
    scene.world = world

    # 4 Dedicated Audit Cameras
    cams = {
        "top": _add_cam(col, "Cam_TopOrtho", (0.0, 0.0, 38.0), (0.0, 0.0, 0.0), ortho_scale=28.5),
        "iso": _add_cam(col, "Cam_IsoHero", (-25.5, -29.5, 30.8), (0.3, 0.3, 0.5), lens=46.0),
        "hero_ceo": _add_cam(col, "Cam_HeroZone_CEO", (-8.1, 3.2, 2.65), (-3.2, 6.2, 1.25), lens=28.0),
        "eye_atrium": _add_cam(col, "Cam_EyeLevel_Atrium", (-5.8, -5.0, 1.68), (1.2, 1.8, 1.35), lens=26.0),
    }
    scene.camera = cams["iso"]

    # Blender 5.3.1 safe engine name (BLENDER_EEVEE — NEVER BLENDER_EEVEE_NEXT!)
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    return cams
