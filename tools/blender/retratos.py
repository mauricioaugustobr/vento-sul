"""Side portraits of the hand-held things on a transparent ground, for the bag and the shops.
Run: python retratos.py armas w_pistola,w_facao outdir      (first word: module that builds them)"""
import sys, math, importlib
mod, nomes, saida = sys.argv[1], sys.argv[2].split(','), sys.argv[3]; sys.argv = ['x', 'x', '--list']
import bpy
from mathutils import Vector
from arch import *
import addon_utils; addon_utils.enable('cycles')
M = importlib.import_module(mod); REG = M.REG
CORES = dict(w_chinelo=((.12, .42, .85), (.95, .95, .92)), w_fumaca=((.85, .20, .15), (1, 1, 1)), w_precisao=((.24, .29, .20), (.45, .36, .22)))
for n in nomes:
    reset(); b = bake_prefab(REG, n, 0, 10)[1]; reset(); c1, c2 = CORES.get(n, ((.115, .12, .13), (.30, .24, .15))); ob = show(b, rotz=-math.pi / 2, paint=c1, paint2=c2); bpy.context.view_layer.update()
    P = np.array([ob.matrix_world @ Vector(p) for p in b.pos]); lo, hi = P.min(0), P.max(0); c = (lo + hi) / 2; s = bpy.context.scene; stage(False, .09); s.render.film_transparent = True
    k = max(hi[0] - lo[0], (hi[2] - lo[2]) * 2.2)
    for p, e, t in (((-k * .7, -k * 1.6, k * 1.2), 5.5 * k * k, k * .8), ((k * 1.1, -k * 1.1, k * .2), 2.4 * k * k, k), ((0, k * .7, k * 1.3), 5 * k * k, k * .6)): d = bpy.data.lights.new('l', 'AREA'); d.energy = e * 1.15; d.size = t; o = bpy.data.objects.new('l', d); o.location = Vector(c) + Vector(p); o.rotation_euler = (-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    f = 1.09; W = 512; H = 224; w = max((hi[0] - lo[0]) * f, (hi[2] - lo[2]) * f * W / H)
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 24; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .05
    cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = w; co = bpy.data.objects.new('c', cd); s.collection.objects.link(co); e = (c[0], c[1] - k * 6, c[2] + k * .8); co.location = e; co.rotation_euler = (Vector(c) - Vector(e)).to_track_quat('-Z', 'Y').to_euler(); s.camera = co; s.render.resolution_x, s.render.resolution_y = W, H; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = f'{saida}/{n}.png'; bpy.ops.render.render(write_still=True); print('ok', n, flush=True)
