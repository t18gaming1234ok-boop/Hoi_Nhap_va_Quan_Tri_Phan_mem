import os
_d=r'd:\VAN_PHONG_AI_3D-STUDIO_GAME\blender\scripts\facilities_claude'
for _f in ('fc_head','fc_lobby','fc_security','fc_medical','fc_recreation','fc_run'):
    exec(compile(open(os.path.join(_d,_f+'.py'),encoding='utf-8').read(),_f,'exec'))
