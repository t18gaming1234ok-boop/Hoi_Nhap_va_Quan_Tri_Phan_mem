import bpy,math
from mathutils import Vector
sc=bpy.data.scenes['TT_Campus'];c=sc.camera;t=Vector((6,34,8))
c.location=t+Vector((-.24,-.76,.58)).normalized()*480;c.rotation_euler=(t-c.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=r'd:\VAN_PHONG_AI_3D-STUDIO_GAME\blender\scripts\mastercity_claude\preview.png';bpy.ops.render.render(write_still=True,scene=sc.name);bpy.ops.wm.save_mainfile()
