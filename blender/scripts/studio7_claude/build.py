import os
_d=r'd:\VAN_PHONG_AI_3D-STUDIO_GAME\blender\scripts\studio7_claude'
for _f in ('s7_head','s7_run'):
    exec(compile(open(os.path.join(_d,_f+'.py'),encoding='utf-8').read(),_f,'exec'))
