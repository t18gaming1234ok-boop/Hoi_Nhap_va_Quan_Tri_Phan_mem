"""
process_15_facilities.py — Batch audit, prune bloat clips, author Sit_Typing & Sit_Idle_Rest,
Draco-export all 15 Poly Molly characters for TT_Medical, TT_Recreation & TT_Lobby,
and render qa_15_facilities_lineup.png for visual verification.
Safe for Blender 5.3.1 (NEVER calls read_factory_settings, uses BLENDER_EEVEE).
"""
import json
import math
import os
import bpy
import bmesh
from mathutils import Euler, Quaternion, Vector

WS = r"d:\VAN_PHONG_AI_3D-STUDIO_GAME"
RAW_DIR = os.path.join(WS, "blender", "assets", "polymolly_facilities_raw")
OUT_DIR = os.path.join(WS, "public", "models", "npcs")
QA_DIR = os.path.join(WS, "blender", "scripts", "polymolly")

os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(QA_DIR, exist_ok=True)

NPC_MAP = [
    # Medical (5)
    ("med-01-doctor.glb", "med-01-doctor.glb", "TT_Medical", "BS. Minh Quân"),
    ("med-02-doctor-f.glb", "med-02-doctor-f.glb", "TT_Medical", "BS. Lan Anh"),
    ("med-03-nurse.glb", "med-03-nurse.glb", "TT_Medical", "ĐD. Thu Hà"),
    ("med-04-lab.glb", "med-04-lab.glb", "TT_Medical", "KTV. Đức Huy"),
    ("med-05-patient.glb", "med-05-patient.glb", "TT_Medical", "Khách khám"),
    # Recreation (5)
    ("rec-01-gamer.glb", "rec-01-gamer.glb", "TT_Recreation", "Esports Pro"),
    ("rec-02-gamer-f.glb", "rec-02-gamer-f.glb", "TT_Recreation", "Game thủ Linh"),
    ("rec-03-arcade.glb", "rec-03-arcade.glb", "TT_Recreation", "Khang VR"),
    ("rec-04-athlete.glb", "rec-04-athlete.glb", "TT_Recreation", "VĐV Mai Chi"),
    ("rec-05-bartender.glb", "rec-05-bartender.glb", "TT_Recreation", "Bartender Nam"),
    # Lobby (5)
    ("lob-01-reception.glb", "lob-01-reception.glb", "TT_Lobby", "Lễ tân Ngọc"),
    ("lob-02-concierge.glb", "lob-02-concierge.glb", "TT_Lobby", "Concierge Tuấn"),
    ("lob-03-security.glb", "lob-03-security.glb", "TT_Lobby", "An ninh Hải"),
    ("lob-04-barista.glb", "lob-04-barista.glb", "TT_Lobby", "Barista Vy"),
    ("lob-05-vip.glb", "lob-05-vip.glb", "TT_Lobby", "Khách VIP"),
]

# Reuse core helpers from process_7_agents.py cleanly
helper_src = open(os.path.join(QA_DIR, "process_7_agents.py"), encoding="utf-8").read()
helper_prefix = helper_src.split("\nreport = []\n")[0]
ns = {}
exec(helper_prefix, ns)

# Override directories for the 15 facility NPCs
ns["RAW_DIR"] = RAW_DIR
ns["OUT_DIR"] = OUT_DIR

report = []
for raw_name, out_name, scene_key, npc_name in NPC_MAP:
    raw_path = os.path.join(RAW_DIR, raw_name)
    if not os.path.exists(raw_path):
        raise FileNotFoundError(f"Missing raw GLB: {raw_path}")
    info = ns["process_one"](raw_name, out_name, scene_key, npc_name)
    report.append(info)

# Render 3-row lineup verification shot (5 per row: Medical, Recreation, Lobby)
ns["clear_scene_data"]()
rows = [("TT_Medical", 0.0), ("TT_Recreation", 2.0), ("TT_Lobby", 4.0)]
xs = [-3.2, -1.6, 0.0, 1.6, 3.2]
for r_idx, (skey, y_pos) in enumerate(rows):
    group = [e for e in NPC_MAP if e[2] == skey]
    for c_idx, (_, out_name, _, _) in enumerate(group):
        before = {o.name for o in bpy.data.objects}
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, out_name))
        ns["remove_stray_bone_shapes"]()
        added = [o for o in bpy.data.objects if o.name not in before]
        for o in added:
            if o.parent is None and o.type in ("ARMATURE", "EMPTY"):
                o.location = (xs[c_idx], y_pos, 0.0)
            if o.type == "ARMATURE":
                idle_acts = [a for a in bpy.data.actions if "idle" in a.name.lower() and "sit" not in a.name.lower()]
                if idle_acts:
                    ns["set_arm_action"](o, idle_acts[-1])

bpy.context.scene.frame_set(10)
bpy.context.view_layer.update()
out_png = os.path.join(QA_DIR, "qa_15_facilities_lineup.png")
ns["setup_qa_render_env"]((0.0, -9.8, 4.4), (0.0, 2.0, 0.9), out_png)

report_path = os.path.join(QA_DIR, "facilities_audit.json")
with open(report_path, "w", encoding="utf-8") as f:
    json.dump(report, f, indent=2, ensure_ascii=False)

result = {
    "processed": len(report),
    "total_raw_kb": round(sum(r["rawBytes"] for r in report) / 1024, 1),
    "total_out_kb": round(sum(r["outBytes"] for r in report) / 1024, 1),
    "unweighted_total": sum(r["unweightedVerts"] for r in report),
    "lineup_png": out_png,
}
