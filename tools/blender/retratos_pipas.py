"""Front portraits of the thirty kites of the collection. Run: python retratos_pipas.py outdir [first] [step]     reads src/game/pipas.json"""
import sys, math, json, os
saida = sys.argv[1]; de = int(sys.argv[2]) if len(sys.argv) > 2 else 0; passo = int(sys.argv[3]) if len(sys.argv) > 3 else 1; sys.argv = ['x', 'x', '--list']
import bpy
from mathutils import Vector
from arch import *
import addon_utils; addon_utils.enable('cycles')
import pipas as M
L = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/game/pipas.json'), encoding='utf8')); lin = lambda h: tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4))
for i in range(de, len(L), passo):
    q = L[i]; reset(); b = bake_prefab(M.REG, q['m'], 0, 10)[1]; reset(); show(b, rotz=.0, paint=lin(q['c1']), paint2=lin(q['c2'])); s = bpy.context.scene; stage(False, .17); s.render.film_transparent = True
    for p, e, t in (((-1.2, -2.2, 1.6), 17, 1.6), ((1.6, -1.6, .3), 7, 1.5)): d = bpy.data.lights.new('l', 'AREA'); d.energy = e; d.size = t; o = bpy.data.objects.new('l', d); o.location = p; o.rotation_euler = (-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 20; s.cycles.use_denoising = True; s.view_settings.view_transform = 'Standard'; cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = 1.12; co = bpy.data.objects.new('c', cd); s.collection.objects.link(co); co.location = (-.35, -3, .25); co.rotation_euler = (Vector((0, 0, 0)) - Vector((-.35, -3, .25))).to_track_quat('-Z', 'Y').to_euler(); s.camera = co
    s.render.resolution_x = s.render.resolution_y = 200; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = f'{saida}/{i:02d}.png'; bpy.ops.render.render(write_still=True); print('ok', i, flush=True)
