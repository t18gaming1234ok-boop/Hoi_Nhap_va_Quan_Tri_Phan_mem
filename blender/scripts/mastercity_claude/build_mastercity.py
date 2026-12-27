import os
_d=r'd:\VAN_PHONG_AI_3D-STUDIO_GAME\blender\scripts\mastercity_claude'
for _f in ('mc_a','mc_b','mc_c','mc_e','mc_r'):
    exec(compile(open(os.path.join(_d,_f+'.py'),encoding='utf-8').read(),_f,'exec'))
