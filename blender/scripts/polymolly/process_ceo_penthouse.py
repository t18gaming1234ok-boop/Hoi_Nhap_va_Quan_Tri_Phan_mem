"""
process_ceo_penthouse.py — Batch audit, prune bloat clips, author Sit_Typing & Sit_Idle_Rest,
Draco-export all 5 Poly Molly executive characters for TT_CEO_Thanh (Executive Penthouse),
and render qa_ceo_lineup.png for visual verification.
Safe for Blender 5.3.1 (NEVER calls read_factory_settings, uses BLENDER_EEVEE).
"""
import json
import os
import bpy

WS = r"d:\VAN_PHONG_AI_3D-STUDIO_GAME"
RAW_DIR = os.path.join(WS, "blender", "assets", "polymolly_ceo_raw")
OUT_DIR = os.path.join(WS, "public", "models", "npcs")
QA_DIR = os.path.join(WS, "blender", "scripts", "polymolly")

os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(QA_DIR, exist_ok=True)

CEO_MAP = [
    ("ceo-01-thanh.glb", "ceo-01-thanh.glb", "TT_CEO_Thanh", "Giám đốc Thành"),
    ("ceo-02-secretary.glb", "ceo-02-secretary.glb", "TT_CEO_Thanh", "Thư ký Khánh Linh"),
    ("ceo-03-advisor.glb", "ceo-03-advisor.glb", "TT_CEO_Thanh", "Cố vấn Hoàng Nam"),
    ("ceo-04-bartender.glb", "ceo-04-bartender.glb", "TT_CEO_Thanh", "Quản gia Minh Tuấn"),
    ("ceo-05-partner.glb", "ceo-05-partner.glb", "TT_CEO_Thanh", "Đối tác VIP"),
]

# Reuse core helpers from process_7_agents.py cleanly
helper_src = open(os.path.join(QA_DIR, "process_7_agents.py"), encoding="utf-8").read()
helper_prefix = helper_src.split("\nreport = []\n")[0]
ns = {}
exec(helper_prefix, ns)

# Override directories for the 5 CEO Penthouse characters
ns["RAW_DIR"] = RAW_DIR
ns["OUT_DIR"] = OUT_DIR

report = []
for raw_name, out_name, scene_key, npc_name in CEO_MAP:
    raw_path = os.path.join(RAW_DIR, raw_name)
    if not os.path.exists(raw_path):
        raise FileNotFoundError(f"Missing raw GLB: {raw_path}")
    info = ns["process_one"](raw_name, out_name, scene_key, npc_name)
    report.append(info)

# Render single-row executive lineup verification shot
ns["clear_scene_data"]()
xs = [-3.2, -1.6, 0.0, 1.6, 3.2]
for c_idx, (_, out_name, _, _) in enumerate(CEO_MAP):
    before = {o.name for o in bpy.data.objects}
    bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, out_name))
    ns["remove_stray_bone_shapes"]()
    added = [o for o in bpy.data.objects if o.name not in before]
    for o in added:
        if o.parent is None and o.type in ("ARMATURE", "EMPTY"):
            o.location = (xs[c_idx], 0.0, 0.0)
        if o.type == "ARMATURE":
            idle_acts = [a for a in bpy.data.actions if "idle" in a.name.lower() and "sit" not in a.name.lower()]
            if idle_acts:
                ns["set_arm_action"](o, idle_acts[-1])

bpy.context.scene.frame_set(10)
bpy.context.view_layer.update()
out_png = os.path.join(QA_DIR, "qa_ceo_lineup.png")
ns["setup_qa_render_env"]((0.0, -7.8, 2.3), (0.0, 0.0, 0.92), out_png)

report_path = os.path.join(QA_DIR, "ceo_audit.json")
with open(report_path, "w", encoding="utf-8") as f:
    json.dump(report, f, indent=2, ensure_ascii=False)

result = {
    "processed": len(report),
    "total_raw_kb": round(sum(r["rawBytes"] for r in report) / 1024, 1),
    "total_out_kb": round(sum(r["outBytes"] for r in report) / 1024, 1),
    "unweighted_total": sum(r["unweightedVerts"] for r in report),
    "lineup_png": out_png,
}
