"""Planche de contrôle des pièces : blender --background --factory-startup --python outils/blender/apercu.py -- public/modeles sortie.png"""
import math
import os
import sys

import bpy
from mathutils import Vector

src, out = sys.argv[sys.argv.index("--") + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
ordre = ["pion", "tour", "cavalier", "fou", "dame", "roi"]
for i, t in enumerate(ordre):
    avant = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(src, t + ".glb"))
    for o in set(bpy.data.objects) - avant:
        if o.name.startswith("piece"):
            o.location.x += i * .95
        else:  # fragments : vue éclatée derrière
            o.location = Vector((o.location.x * 1.5 + i * .95, o.location.y * 1.5 + 1.0, o.location.z * 1.25 + 1.55))
sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sc.display.shading.light = "STUDIO"
sc.display.shading.show_cavity = True
sc.display.shading.show_shadows = True
sc.render.resolution_x, sc.render.resolution_y = 1800, 1200
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
sc.collection.objects.link(cam)
sc.camera = cam
cam.data.type = "ORTHO"
cam.data.ortho_scale = 6.0
cam.location = (2.4 + 1.5, -10, 4.2)
cam.rotation_euler = (Vector((2.4, 0, 1.5)) - cam.location).to_track_quat("-Z", "Y").to_euler()
sc.render.filepath = os.path.abspath(out)
bpy.ops.render.render(write_still=True)
