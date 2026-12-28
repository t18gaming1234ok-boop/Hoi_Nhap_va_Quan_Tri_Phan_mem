
def finish():
    SC.render.filepath=os.path.join(OUT,SC.name+'.png');print('BUILT',SC.name,len(col.objects),flush=True)
    bpy.ops.render.render(write_still=True,scene=SC.name);print('RENDERED',SC.name,flush=True)
JOBS={'TT_WebStudio':('s7_web','build_web','web-studio'),'TT_CEO_Thanh':('s7_ceo','build_ceo','ceo-thanh')}
want=sys.argv[sys.argv.index('--')+1]
mod,fn,slug=JOBS[want]
exec(open(os.path.join(OUT,mod+'.py'),encoding='utf-8').read())
globals()[fn]();finish()
try: old=json.load(open(os.path.join(OUT,'anchors.json'),encoding='utf-8'))
except Exception: old={}
old.update(ANCH);json.dump(old,open(os.path.join(OUT,'anchors.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
bpy.ops.wm.save_mainfile();print('SAVED',flush=True)
spec=importlib.util.spec_from_file_location('ex',os.path.join(WS,'blender','scripts','ecosystem','06_export_all_cli.py'));ex=importlib.util.module_from_spec(spec);spec.loader.exec_module(ex)
g=bpy.data.objects[SC['ground']];g.hide_render=True
ex.export_scene_fast(want,os.path.join(WS,'public','models',slug+'.glb'),skip_big_water=True);print('ALLDONE',flush=True)
