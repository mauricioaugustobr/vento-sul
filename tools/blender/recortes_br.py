"""Recortes de painéis da frota. Manifold usa os índices de material de cada face."""
import numpy as np
import bpy
import manifold3d as m
from vslib import OBJ_MATS, slot, boolean as blender_boolean


def solido(obj, offset):
    me = obj.data
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    p = np.empty(len(me.vertices)*3, float)
    t = np.empty(n*3, np.int32)
    idx = np.empty(n, np.int32)
    me.vertices.foreach_get('co', p)
    me.loop_triangles.foreach_get('vertices', t)
    me.loop_triangles.foreach_get('material_index', idx)
    p = p.reshape(-1, 3)
    inv = np.arange(len(p))
    if 'sizes' in obj:
        # Cada faixa de gapwall tem duas tampas, cada uma com quatro vértices.
        for end, size in zip(np.cumsum(obj['sizes']),obj['sizes']):
            inv[end-8:end-4] = np.arange(end-size,end-size+4)
            inv[end-4:end] = np.arange(end-12,end-8)
    elif offset:
        p, inv = np.unique(p,axis=0,return_inverse=True)
    return m.Manifold(m.Mesh64(p, inv.reshape(-1)[t].reshape(-1, 3).astype(np.uint64),
                                face_id=(idx + offset).astype(np.uint64)))


def recorte(ob, cutter, op='DIFFERENCE', self_cut=False):
    mats = OBJ_MATS[ob.name]
    try:
        base = solido(ob, 0)
        cut = solido(cutter, len(mats))
    except m.ManifoldError:
        print('Recorte Blender', cutter.name, flush=True)
        return blender_boolean(ob, cutter, op, self_cut)
    if base.status() != m.Error.NoError or cut.status() != m.Error.NoError:
        print('Recorte Blender', cutter.name, base.status(), cut.status(), flush=True)
        return blender_boolean(ob, cutter, op, self_cut)
    if self_cut:
        cut = m.Manifold.batch_boolean(cut.decompose(), m.OpType.Add)
    resultado = base - cut
    if resultado.status() != m.Error.NoError or resultado.is_empty():
        return blender_boolean(ob, cutter, op, self_cut)
    geom = resultado.to_mesh64()
    mesh = bpy.data.meshes.new('painel')
    mesh.from_pydata(geom.vert_properties[:, :3].tolist(), [], geom.tri_verts.tolist())
    OBJ_MATS[ob.name] = mats + OBJ_MATS[cutter.name]
    for i in range(len(OBJ_MATS[ob.name])):
        mesh.materials.append(slot(i))
    mesh.polygons.foreach_set('material_index', np.array(geom.face_id, dtype=np.int32))
    mesh.update()
    ob.data = mesh
    bpy.data.objects.remove(cutter)
    return ob
