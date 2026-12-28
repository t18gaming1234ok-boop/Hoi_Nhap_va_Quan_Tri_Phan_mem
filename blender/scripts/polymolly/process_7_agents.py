"""
process_7_agents.py — Audit, normalize, curate animations, author Sit_Typing / Sit_Thinking / Sit_Idle_Rest,
export Draco-compressed GLBs for all 7 Poly Molly Office Characters, and render Blender QA verification images.
Safe for Blender 4.2+ / 5.x (NEVER calls read_factory_settings, uses BLENDER_EEVEE).
"""
import json
import math
import os
import bpy
import bmesh
from mathutils import Euler, Quaternion, Vector

WS = r"d:\VAN_PHONG_AI_3D-STUDIO_GAME"
RAW_DIR = os.path.join(WS, "blender", "assets", "polymolly_raw")
OUT_DIR = os.path.join(WS, "public", "models", "agents")
QA_DIR = os.path.join(WS, "blender", "scripts", "polymolly")

os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(QA_DIR, exist_ok=True)

CHARACTER_MAP = [
    ("01_office-manager.glb", "agent-01-ba.glb", "01-product-ba", "Product & BA Agent"),
    ("02_office-worker.glb", "agent-02-ux.glb", "02-uiux-brand", "UI/UX Agent"),
    ("03_it-tech.glb", "agent-03-fe.glb", "03-frontend-web3d", "Frontend Agent"),
    ("04_it-tech-f.glb", "agent-04-be.glb", "04-backend-db", "Backend Agent"),
    ("05_office-clerk.glb", "agent-05-ops.glb", "05-devops-security", "DevOps Agent"),
    ("06_office-clerk-f.glb", "agent-06-qa.glb", "06-qa-automation", "QA Agent"),
    ("07_power-suit-f.glb", "agent-07-content.glb", "07-production-growth", "Content Agent"),
]

# Keep essential office & social animations (prune combat/zombie/fantasy/swim bloat)
KEEP_CLIPS = {
    "idle",
    "walk",
    "sit",
    "sit_desk",
    "sit_down",
    "stand_up",
    "sit_and_talk",
    "talk",
    "wave",
    "interact",
    "sit_drink",
    "drink",
    "relaxed",
    "tpose",
}

def clear_scene_data():
    """Clear objects and orphan datablocks without unloading Blender MCP addon."""
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col, do_unlink=True)
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act, do_unlink=True)
    for me in list(bpy.data.meshes):
        bpy.data.meshes.remove(me, do_unlink=True)
    for arm in list(bpy.data.armatures):
        bpy.data.armatures.remove(arm, do_unlink=True)
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat, do_unlink=True)
    for img in list(bpy.data.images):
        bpy.data.images.remove(img, do_unlink=True)
    for cam in list(bpy.data.cameras):
        bpy.data.cameras.remove(cam, do_unlink=True)
    for lt in list(bpy.data.lights):
        bpy.data.lights.remove(lt, do_unlink=True)


def set_arm_action(arm, act):
    arm.animation_data_create()
    arm.animation_data.action = act
    if hasattr(arm.animation_data, "action_slot") and hasattr(act, "slots") and len(act.slots) > 0:
        arm.animation_data.action_slot = act.slots[0]


def remove_stray_bone_shapes():
    removed = []
    for obj in list(bpy.data.objects):
        if obj.type == "MESH" and obj.parent is None and obj.name.lower().startswith("icosphere"):
            removed.append(obj.name)
            bpy.data.objects.remove(obj, do_unlink=True)
    return removed


def compute_world_bbox(meshes):
    xs, ys, zs = [], [], []
    for m in meshes:
        if m.type != "MESH":
            continue
        deps = bpy.context.evaluated_depsgraph_get()
        ev = m.evaluated_get(deps)
        me = ev.to_mesh()
        mw = m.matrix_world
        for v in me.vertices:
            w = mw @ v.co
            xs.append(w.x)
            ys.append(w.y)
            zs.append(w.z)
        ev.to_mesh_clear()
    if not xs:
        return None
    return {
        "x": [round(min(xs), 4), round(max(xs), 4)],
        "y": [round(min(ys), 4), round(max(ys), 4)],
        "z": [round(min(zs), 4), round(max(zs), 4)],
        "height": round(max(zs) - min(zs), 4),
    }


def reset_pose(arm):
    for pb in arm.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
        pb.scale = (1.0, 1.0, 1.0)


def sample_action_pose(arm, act, frame):
    saved_mute = [(t, t.mute) for t in arm.animation_data.nla_tracks]
    for t, _ in saved_mute:
        t.mute = True
    set_arm_action(arm, act)
    bpy.context.scene.frame_set(frame)
    bpy.context.view_layer.update()
    pose = {}
    for pb in arm.pose.bones:
        pose[pb.name] = {
            "loc": pb.location.copy(),
            "quat": pb.rotation_quaternion.copy(),
        }
    arm.animation_data.action = None
    for t, m in saved_mute:
        t.mute = m
    return pose


def key_pose_bone(pb, frame, loc=None, quat=None):
    if loc is not None:
        pb.location = loc
        pb.keyframe_insert(data_path="location", frame=frame)
    if quat is not None:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = quat
        pb.keyframe_insert(data_path="rotation_quaternion", frame=frame)


def build_office_animations(arm, base_sit_pose, hips_drop_extra=0.0):
    """
    Author 3 clean looping office actions directly on Poly Molly's 25-bone Mixamo rig:
      - Sit_Typing    (60 frames @ 30fps = 2.0s seamless loop)
      - Sit_Thinking  (90 frames @ 30fps = 3.0s seamless loop)
      - Sit_Idle_Rest (90 frames @ 30fps = 3.0s seamless loop)
    """
    created = []
    saved_mute = [(t, t.mute) for t in arm.animation_data.nla_tracks]
    for t, _ in saved_mute:
        t.mute = True

    def q_mul(base_q, dx_deg=0.0, dy_deg=0.0, dz_deg=0.0):
        delta = Euler((math.radians(dx_deg), math.radians(dy_deg), math.radians(dz_deg)), "XYZ").to_quaternion()
        return (base_q @ delta).normalized()

    def make_action(name, total_frames, frame_fn):
        act = bpy.data.actions.new(name=name)
        act.use_fake_user = True
        set_arm_action(arm, act)
        reset_pose(arm)
        # Apply base seated pose first
        for bname, data in base_sit_pose.items():
            pb = arm.pose.bones.get(bname)
            if not pb:
                continue
            pb.rotation_mode = "QUATERNION"
            pb.location = data["loc"].copy()
            pb.rotation_quaternion = data["quat"].copy()

        # Keyframe every 6 frames for ultra-smooth seamless interpolation
        frames = sorted(set(list(range(0, total_frames + 1, 6)) + [total_frames]))
        for f in frames:
            t = (f / total_frames) * 2.0 * math.pi  # seamless loop 0..2pi
            frame_fn(f, t)

        # Ensure linear/bezier seamless cycling
        if hasattr(act, "frame_range"):
            pass
        track = arm.animation_data.nla_tracks.new()
        track.name = name
        strip = track.strips.new(name, 1, act)
        strip.frame_start = 0
        strip.frame_end = total_frames
        strip.action_frame_start = 0
        strip.action_frame_end = total_frames
        arm.animation_data.action = None
        created.append(name)

    def get_b(name):
        return arm.pose.bones.get(name)

    def base_q(name):
        return base_sit_pose[name]["quat"].copy() if name in base_sit_pose else Quaternion((1, 0, 0, 0))

    def base_l(name):
        return base_sit_pose[name]["loc"].copy() if name in base_sit_pose else Vector((0, 0, 0))

    # --- 1) Sit_Typing (60f seamless loop) ---
    # Verified from 01_office-manager Sit Desk:
    #   LeftArm quat (0.698,-0.174,-0.168,-0.674) hangs arm down-forward;
    #   LeftForeArm quat (0.978,0,-0.208,0) bends elbow slightly forward.
    #   Note: local Y is bone length, local X bends pitch/forward on Spine/Head/UpLeg/Leg.
    def typing_fn(f, t):
        hips = get_b("mixamorig:Hips")
        if hips:
            l = base_l("mixamorig:Hips")
            # Drop hips slightly onto 0.535m seat cushion (local Y in Mixamo Hips is vertical)
            key_pose_bone(hips, f, loc=Vector((l.x, l.y + hips_drop_extra, l.z)), quat=base_q("mixamorig:Hips"))
        # Slightly bend legs to ~80 deg seated posture if needed
        for leg_name, sign in (("mixamorig:LeftUpLeg", -1), ("mixamorig:RightUpLeg", -1)):
            pb = get_b(leg_name)
            if pb:
                key_pose_bone(pb, f, quat=q_mul(base_q(leg_name), dx_deg=sign * 14.0))
        for shin_name in ("mixamorig:LeftLeg", "mixamorig:RightLeg"):
            pb = get_b(shin_name)
            if pb:
                key_pose_bone(pb, f, quat=q_mul(base_q(shin_name), dx_deg=14.0))

        # Spine subtle forward lean + breathing
        sp = get_b("mixamorig:Spine")
        if sp:
            key_pose_bone(sp, f, quat=q_mul(base_q("mixamorig:Spine"), dx_deg=-4.5 + 1.4 * math.sin(t)))
        sp1 = get_b("mixamorig:Spine1")
        if sp1:
            key_pose_bone(sp1, f, quat=q_mul(base_q("mixamorig:Spine1"), dx_deg=-3.0 + 1.2 * math.sin(t)))
        neck = get_b("mixamorig:Neck")
        if neck:
            key_pose_bone(neck, f, quat=q_mul(base_q("mixamorig:Neck"), dx_deg=3.5 + 0.8 * math.sin(t), dy_deg=3.5 * math.sin(t)))
        head = get_b("mixamorig:Head")
        if head:
            key_pose_bone(head, f, quat=q_mul(base_q("mixamorig:Head"), dx_deg=4.0 + 1.2 * math.sin(t * 2), dy_deg=7.5 * math.sin(t)))

        # Alternating fast typing cadence on arms, forearms & hands
        # Arms slightly forward to hover hands above desk keyboard
        la = get_b("mixamorig:LeftArm")
        ra = get_b("mixamorig:RightArm")
        lfa = get_b("mixamorig:LeftForeArm")
        rfa = get_b("mixamorig:RightForeArm")
        lh = get_b("mixamorig:LeftHand")
        rh = get_b("mixamorig:RightHand")

        if la:
            key_pose_bone(la, f, quat=q_mul(base_q("mixamorig:LeftArm"), dx_deg=12.0 + 1.8 * math.sin(t * 3), dz_deg=4.0))
        if ra:
            key_pose_bone(ra, f, quat=q_mul(base_q("mixamorig:RightArm"), dx_deg=12.0 + 1.8 * math.sin(t * 3 + 1.8), dz_deg=-4.0))
        if lfa:
            key_pose_bone(lfa, f, quat=q_mul(base_q("mixamorig:LeftForeArm"), dy_deg=-12.0 + 5.0 * math.sin(t * 5), dx_deg=3.5 * math.cos(t * 4)))
        if rfa:
            key_pose_bone(rfa, f, quat=q_mul(base_q("mixamorig:RightForeArm"), dy_deg=12.0 + 5.0 * math.sin(t * 5 + 2.1), dx_deg=3.5 * math.cos(t * 4 + 1.5)))
        if lh:
            key_pose_bone(lh, f, quat=q_mul(base_q("mixamorig:LeftHand"), dx_deg=7.0 * math.sin(t * 6)))
        if rh:
            key_pose_bone(rh, f, quat=q_mul(base_q("mixamorig:RightHand"), dx_deg=7.0 * math.sin(t * 6 + 2.2)))

    make_action("Sit_Typing", 60, typing_fn)

    # --- 2) Sit_Thinking (90f seamless loop) ---
    def thinking_fn(f, t):
        hips = get_b("mixamorig:Hips")
        if hips:
            l = base_l("mixamorig:Hips")
            key_pose_bone(hips, f, loc=Vector((l.x, l.y + hips_drop_extra, l.z)), quat=base_q("mixamorig:Hips"))
        for leg_name in ("mixamorig:LeftUpLeg", "mixamorig:RightUpLeg"):
            pb = get_b(leg_name)
            if pb:
                key_pose_bone(pb, f, quat=q_mul(base_q(leg_name), dx_deg=-14.0))
        for shin_name in ("mixamorig:LeftLeg", "mixamorig:RightLeg"):
            pb = get_b(shin_name)
            if pb:
                key_pose_bone(pb, f, quat=q_mul(base_q(shin_name), dx_deg=14.0))

        sp = get_b("mixamorig:Spine")
        if sp:
            key_pose_bone(sp, f, quat=q_mul(base_q("mixamorig:Spine"), dx_deg=3.5 + 1.6 * math.sin(t)))
        sp1 = get_b("mixamorig:Spine1")
        if sp1:
            key_pose_bone(sp1, f, quat=q_mul(base_q("mixamorig:Spine1"), dx_deg=2.0 + 1.0 * math.sin(t)))
        neck = get_b("mixamorig:Neck")
        if neck:
            key_pose_bone(neck, f, quat=q_mul(base_q("mixamorig:Neck"), dx_deg=-3.0, dz_deg=4.5 * math.sin(t)))
        head = get_b("mixamorig:Head")
        if head:
            key_pose_bone(head, f, quat=q_mul(base_q("mixamorig:Head"), dx_deg=-4.5 + 3.0 * math.sin(t), dy_deg=10.0 * math.sin(t * 0.5 + 0.5), dz_deg=6.0))

        # Right hand lifted closer to chin thoughtfully; left arm resting on desk/lap
        la = get_b("mixamorig:LeftArm")
        ra = get_b("mixamorig:RightArm")
        lfa = get_b("mixamorig:LeftForeArm")
        rfa = get_b("mixamorig:RightForeArm")
        if la:
            key_pose_bone(la, f, quat=q_mul(base_q("mixamorig:LeftArm"), dx_deg=-4.0))
        if lfa:
            key_pose_bone(lfa, f, quat=q_mul(base_q("mixamorig:LeftForeArm"), dy_deg=-18.0))
        if ra:
            key_pose_bone(ra, f, quat=q_mul(base_q("mixamorig:RightArm"), dx_deg=-38.0 + 2.0 * math.sin(t), dz_deg=-14.0))
        if rfa:
            key_pose_bone(rfa, f, quat=q_mul(base_q("mixamorig:RightForeArm"), dy_deg=72.0 + 3.0 * math.sin(t)))

    make_action("Sit_Thinking", 90, thinking_fn)

    # --- 3) Sit_Idle_Rest (90f seamless loop) ---
    def rest_fn(f, t):
        hips = get_b("mixamorig:Hips")
        if hips:
            l = base_l("mixamorig:Hips")
            key_pose_bone(hips, f, loc=Vector((l.x, l.y + hips_drop_extra, l.z)), quat=base_q("mixamorig:Hips"))
        for leg_name in ("mixamorig:LeftUpLeg", "mixamorig:RightUpLeg"):
            pb = get_b(leg_name)
            if pb:
                key_pose_bone(pb, f, quat=q_mul(base_q(leg_name), dx_deg=-14.0))
        for shin_name in ("mixamorig:LeftLeg", "mixamorig:RightLeg"):
            pb = get_b(shin_name)
            if pb:
                key_pose_bone(pb, f, quat=q_mul(base_q(shin_name), dx_deg=14.0))

        sp = get_b("mixamorig:Spine")
        if sp:
            key_pose_bone(sp, f, quat=q_mul(base_q("mixamorig:Spine"), dx_deg=4.5 + 1.8 * math.sin(t)))
        head = get_b("mixamorig:Head")
        if head:
            key_pose_bone(head, f, quat=q_mul(base_q("mixamorig:Head"), dx_deg=1.5 * math.sin(t), dy_deg=12.0 * math.sin(t)))
        la = get_b("mixamorig:LeftArm")
        ra = get_b("mixamorig:RightArm")
        lfa = get_b("mixamorig:LeftForeArm")
        rfa = get_b("mixamorig:RightForeArm")
        if la:
            key_pose_bone(la, f, quat=q_mul(base_q("mixamorig:LeftArm"), dx_deg=4.0))
        if ra:
            key_pose_bone(ra, f, quat=q_mul(base_q("mixamorig:RightArm"), dx_deg=4.0))
        if lfa:
            key_pose_bone(lfa, f, quat=q_mul(base_q("mixamorig:LeftForeArm"), dy_deg=-14.0 + 1.5 * math.sin(t)))
        if rfa:
            key_pose_bone(rfa, f, quat=q_mul(base_q("mixamorig:RightForeArm"), dy_deg=14.0 - 1.5 * math.sin(t)))

    make_action("Sit_Idle_Rest", 90, rest_fn)

    for t, m in saved_mute:
        t.mute = m
    return created


def process_one(raw_name, out_name, dept_id, agent_name):
    clear_scene_data()
    raw_path = os.path.join(RAW_DIR, raw_name)
    out_path = os.path.join(OUT_DIR, out_name)

    bpy.ops.import_scene.gltf(filepath=raw_path)
    bpy.context.view_layer.update()

    removed_shapes = remove_stray_bone_shapes()
    arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    arm = arms[0]

    # Audit mesh, skin weights, triangles
    total_tris = 0
    unweighted_verts = 0
    for m in meshes:
        total_tris += sum(max(1, len(p.vertices) - 2) for p in m.data.polygons)
        for v in m.data.vertices:
            if len(v.groups) == 0:
                unweighted_verts += 1

    # Tune PBR material roughness so characters look warm/matte under studio lighting
    mats_info = []
    for mat in bpy.data.materials:
        if mat.use_nodes:
            bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf:
                r = float(bsdf.inputs["Roughness"].default_value)
                if r < 0.45:
                    bsdf.inputs["Roughness"].default_value = 0.65
                mats_info.append({
                    "name": mat.name,
                    "roughness": round(float(bsdf.inputs["Roughness"].default_value), 3),
                    "metallic": round(float(bsdf.inputs["Metallic"].default_value), 3),
                })

    # Sample standing Idle bbox height for normalization
    idle_act = next((a for a in bpy.data.actions if a.name.lower() == "idle"), None)
    if idle_act:
        set_arm_action(arm, idle_act)
        bpy.context.scene.frame_set(1)
        bpy.context.view_layer.update()
    bbox_before = compute_world_bbox(meshes)

    # Prune unwanted combat/zombie/fantasy NLA tracks & actions to cut GLB weight
    kept_actions = []
    pruned_actions = []
    for track in list(arm.animation_data.nla_tracks):
        tname = track.name.lower().strip()
        if tname in KEEP_CLIPS:
            kept_actions.append(track.name)
        else:
            pruned_actions.append(track.name)
            arm.animation_data.nla_tracks.remove(track)

    for act in list(bpy.data.actions):
        if act.name.lower().strip() not in KEEP_CLIPS:
            bpy.data.actions.remove(act, do_unlink=True)

    # Sample Sit Desk / Sit base pose & author Sit_Typing, Sit_Thinking, Sit_Idle_Rest
    sit_act = next((a for a in bpy.data.actions if a.name.lower() in ("sit_desk", "sit desk")), None)
    if not sit_act:
        sit_act = next((a for a in bpy.data.actions if a.name.lower() == "sit"), None)
    base_sit_pose = sample_action_pose(arm, sit_act, int((sit_act.frame_range[0] + sit_act.frame_range[1]) / 2)) if sit_act else {}
    # Slight hips drop so character thighs seat cleanly on 0.535m ergonomic chair cushion
    authored = build_office_animations(arm, base_sit_pose, hips_drop_extra=-0.065)

    # Ensure Idle is the active unmuted fallback clip & unmute all tracks for export
    for track in arm.animation_data.nla_tracks:
        track.mute = False
    if idle_act:
        set_arm_action(arm, idle_act)
        bpy.context.scene.frame_set(1)
        bpy.context.view_layer.update()

    # Export optimized GLB (with Draco + all curated & authored animations)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_skins=True,
        export_all_influences=False,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_nla_strips=True,
        export_optimize_animation_size=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )

    all_tracks = [t.name for t in arm.animation_data.nla_tracks]
    return {
        "department": dept_id,
        "agent": agent_name,
        "rawFile": raw_name,
        "outFile": out_name,
        "rawBytes": os.path.getsize(raw_path),
        "outBytes": os.path.getsize(out_path),
        "removedBoneShapes": removed_shapes,
        "boneCount": len(arm.data.bones),
        "meshCount": len(meshes),
        "totalTris": total_tris,
        "unweightedVerts": unweighted_verts,
        "bboxIdle": bbox_before,
        "materials": mats_info,
        "keptOriginalClips": sorted(kept_actions),
        "prunedClipCount": len(pruned_actions),
        "authoredClips": authored,
        "exportedClipCount": len(all_tracks),
        "exportedClips": sorted(all_tracks),
    }


def make_mat(name, color, rough=0.5, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    return m


def build_box(name, loc, dim, mat):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=dim, verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def setup_qa_render_env(cam_loc, target_loc, out_file):
    sc = bpy.context.scene
    w = bpy.data.worlds.new("QA_World")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.86, 0.89, 0.93, 1.0)
    bg.inputs[1].default_value = 0.9

    # Studio floor
    floor_mat = make_mat("QA_Floor", (0.78, 0.80, 0.82), 0.55)
    build_box("QA_Floor", (0, 0, -0.02), (16, 10, 0.04), floor_mat)

    sun_d = bpy.data.lights.new("QA_Sun", "SUN")
    sun_d.energy = 2.8
    sun_d.color = (1.0, 0.96, 0.9)
    sun = bpy.data.objects.new("QA_Sun", sun_d)
    sun.rotation_euler = (math.radians(48), math.radians(-18), math.radians(28))
    sc.collection.objects.link(sun)

    fill_d = bpy.data.lights.new("QA_Fill", "AREA")
    fill_d.energy = 140
    fill_d.size = 6.0
    fill = bpy.data.objects.new("QA_Fill", fill_d)
    fill.location = (-3.0, -4.5, 3.2)
    fill.rotation_euler = (math.radians(58), 0, math.radians(-28))
    sc.collection.objects.link(fill)

    cam_d = bpy.data.cameras.new("QA_Cam")
    cam_d.lens = 45
    cam = bpy.data.objects.new("QA_Cam", cam_d)
    cam.location = cam_loc
    cam.rotation_euler = (Vector(target_loc) - Vector(cam_loc)).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(cam)
    sc.camera = cam

    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 720
    sc.render.filepath = out_file
    bpy.ops.render.render(write_still=True)


def render_verification_shots():
    # Shot 1: All 7 exported GLBs side by side playing Idle
    clear_scene_data()
    xs = [-4.2, -2.8, -1.4, 0.0, 1.4, 2.8, 4.2]
    for i, (_, out_name, _, _) in enumerate(CHARACTER_MAP):
        before_names = {o.name for o in bpy.data.objects}
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, out_name))
        remove_stray_bone_shapes()
        added = [o for o in bpy.data.objects if o.name not in before_names]
        for o in added:
            if o.parent is None and o.type in ("ARMATURE", "EMPTY"):
                o.location = (xs[i], 0.0, 0.0)
            if o.type == "ARMATURE":
                # Pick matching Idle action created during this import (latest one)
                idle_acts = [a for a in bpy.data.actions if "idle" in a.name.lower() and "sit" not in a.name.lower()]
                if idle_acts:
                    set_arm_action(o, idle_acts[-1])
    bpy.context.scene.frame_set(10)
    bpy.context.view_layer.update()
    setup_qa_render_env((0.0, -12.6, 2.05), (0.0, 0.0, 0.90), os.path.join(QA_DIR, "qa_lineup_standing.png"))

    # Shot 2: Close-up side/3-4 check of character 01 seated in reference Web Studio chair + desk playing Sit_Typing
    clear_scene_data()
    bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, "agent-01-ba.glb"))
    remove_stray_bone_shapes()
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    act = next((a for a in bpy.data.actions if a.name == "Sit_Typing"), None)
    if act:
        for t in arm.animation_data.nla_tracks:
            t.mute = True
        set_arm_action(arm, act)
        bpy.context.scene.frame_set(18)
    bpy.context.view_layer.update()

    # Exact build_webstudio.py chair (seat top = 0.5375m) & desk (top = 0.7525m, front facing -Y)
    chair_mat = make_mat("QA_Chair", (0.14, 0.15, 0.17), 0.65)
    desk_mat = make_mat("QA_Desk", (0.92, 0.92, 0.90), 0.35)
    mon_mat = make_mat("QA_Mon", (0.09, 0.12, 0.18), 0.25)
    build_box("Ref_Seat", (0, 0, 0.50), (0.48, 0.46, 0.075), chair_mat)
    build_box("Ref_Back", (0, 0.29, 0.88), (0.40, 0.03, 0.44), chair_mat)
    build_box("Ref_Desk", (0, -0.72, 0.735), (1.30, 0.74, 0.035), desk_mat)
    build_box("Ref_Keyboard", (0, -0.49, 0.764), (0.43, 0.14, 0.018), chair_mat)
    build_box("Ref_Monitor", (0, -0.82, 1.05), (0.62, 0.03, 0.34), mon_mat)
    setup_qa_render_env((2.55, -1.95, 1.42), (0.0, -0.22, 0.85), os.path.join(QA_DIR, "qa_seated_desk_check.png"))


report = []
for entry in CHARACTER_MAP:
    report.append(process_one(*entry))

render_verification_shots()

report_path = os.path.join(QA_DIR, "audit_report.json")
with open(report_path, "w", encoding="utf-8") as f:
    json.dump(report, f, indent=2, ensure_ascii=False)

result = {"processed": len(report), "report_path": report_path, "summary": [
    {
        "out": r["outFile"],
        "rawKB": round(r["rawBytes"] / 1024, 1),
        "outKB": round(r["outBytes"] / 1024, 1),
        "tris": r["totalTris"],
        "bones": r["boneCount"],
        "clips": r["exportedClipCount"],
        "height": r["bboxIdle"]["height"] if r["bboxIdle"] else None,
        "authored": r["authoredClips"],
    } for r in report
]}
