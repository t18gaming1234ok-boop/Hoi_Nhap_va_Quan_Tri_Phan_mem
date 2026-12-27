
def finish():
    SC.render.filepath=os.path.join(OUT,SC.name+'.png');print('BUILT',SC.name,len(col.objects),flush=True)
    bpy.ops.render.render(write_still=True,scene=SC.name);print('RENDERED',SC.name,flush=True)
ALL=[('TT_Lobby',build_lobby,'lobby'),('TT_Security',build_security,'security'),('TT_Medical',build_medical,'medical'),('TT_Recreation',build_recreation,'recreation')]
want=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [a[0] for a in ALL]
done=[]
for name,fn,slug in ALL:
    if name in want: fn();finish();done.append((name,slug))
try: old=json.load(open(os.path.join(OUT,'anchors.json'),encoding='utf-8'))
except Exception: old={}
old.update(ANCH);json.dump(old,open(os.path.join(OUT,'anchors.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
bpy.ops.wm.save_mainfile();print('SAVED',flush=True)
spec=importlib.util.spec_from_file_location('ex',os.path.join(WS,'blender','scripts','ecosystem','06_export_all_cli.py'));ex=importlib.util.module_from_spec(spec);spec.loader.exec_module(ex)
for name,slug in done:
    s=bpy.data.scenes[name];g=bpy.data.objects[s['ground']];g.hide_render=True
    ex.export_scene_fast(name,os.path.join(WS,'public','models',slug+'.glb'),skip_big_water=True);print('EXPORTED',name,flush=True)
print('ALLDONE',flush=True)
