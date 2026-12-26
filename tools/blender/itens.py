"""Portraits of the drinks on a transparent ground, for the bag and the shops: FONTES=… python itens.py outdir"""
import sys, math; saida = sys.argv[1]; sys.argv = ['x', 'x', '--list']
import bpy
from mathutils import Vector
import bebida as M
from arch import *
for n in ('guaravila', 'jesuino'):
    reset(); b = bake_prefab(M.REG, n, 0, 10)[1]; reset(); show(b, rotz=.0 if n == 'guaravila' else -.12); s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.72, .76, .80, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
    for p, e, t in (((-.40, -.42, .34), 3.2, .18), ((.50, -.22, .22), 1.4, .22), ((0, .45, .5), 1.6, .35)): d = bpy.data.lights.new('l', 'AREA'); d.energy = e; d.size = t; o = bpy.data.objects.new('l', d); s.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, .06)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.render.film_transparent = True
    h = .188 if n == 'guaravila' else .126; c = (0.006 if n == 'guaravila' else 0, 0, h / 2); cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = h * 1.06; co = bpy.data.objects.new('c', cd); s.collection.objects.link(co); e = (0, -.6, h / 2 + .13); co.location = e; co.rotation_euler = (Vector(c) - Vector(e)).to_track_quat('-Z', 'Y').to_euler(); s.camera = co
    s.render.resolution_x = s.render.resolution_y = 288; s.render.image_settings.file_format = 'WEBP'; s.render.image_settings.quality = 88; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = f'{saida}/{n}.webp'; bpy.ops.render.render(write_still=True); print('ok', n)
