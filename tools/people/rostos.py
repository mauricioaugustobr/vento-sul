"""Blender pass over the game's rigged cast. See rostos.mjs.

Sculpt in millimetres, with the origin between the eyes. World coordinates
remain Y-up throughout. UV seams get identical displacements on both sides.
"""
import json
import math
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

CACHE = Path(__file__).resolve().parent / '.cache' / 'rostos'
FIELDS = dict(pos=3, nor=3, uv=2, col=4, pbr=4, weights=4, joints=4, idx=3)


def unit(v):
    return v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))


def smooth(a, b, x):
    t = np.clip((x-a)/(b-a), 0., 1.)
    return t*t*(3-2*t)


def sculpt(p, female):
    """Broad planes of the face, then the smaller folds. No change to the
    eyeballs, socket margins, lip closure, or the back of the head."""
    x, y, z = p.T
    u = np.abs(x)
    def g(cx, cy, sx, sy):
        return np.exp(-((u-cx)/sx)**2-((y-cy)/sy)**2)
    mask = smooth(-32, 8, z)
    dx = -1.8*g(59,-60,16,28) if female else 1.7*g(54,-68,16,24)
    dz = (2.4 if female else 1.9)*g(39,-21,20,14) - 1.05*g(46,-48,17,15)
    dz += 1.15*g(29,18,21,8) - .85*g(26,10,18,4) + .72*g(30,-10,17,4)
    dz += .80*g(10,-21,6,12) - .72*g(16,-38,4,8)
    dz -= (1.7 if female else .9)*g(0,-34,10,13)*smooth(22,36,z)
    dz += .72*g(4,-52,3,7) - .33*g(0,-53,2,8)
    dz += 1.60*g(0,-93,19,12) - 1.*g(0,-78,16,5)
    if not female:
        dz -= .75*g(0,-97,4,7)
    # Slight lift at the mouth corners and the outer brow.
    dy = 1.12*g(23,-65,10,9) + .85*g(44,18,13,8)
    return np.column_stack((dx*np.sign(x),dy,dz)) * mask[:,None]


def normals_after_sculpt(p, n, female):
    # Transform each split normal with the inverse transpose of the brush field.
    J = np.stack([(sculpt(p+d,female)-sculpt(p-d,female)) for d in np.eye(3)*.5], axis=-1)
    return unit(np.linalg.solve((np.eye(3)+J).transpose(0,2,1), n[...,None])[...,0])


def occlusion(p, n, f, skin):
    """Cosine-weighted short rays on the Blender mesh. The street shadow map
    cannot resolve the edges of nostrils, lids, ears or the lower lip."""
    tree = BVHTree.FromPolygons(p.tolist(), f.tolist(), all_triangles=True)
    i = (np.arange(48)+.5)/48
    samples = np.stack((np.sqrt(i)*np.cos(i*48*2.39996), np.sqrt(i)*np.sin(i*48*2.39996), np.sqrt(1-i)),axis=1)
    v = np.flatnonzero(skin)
    normals = n[v]
    tangent = unit(np.cross(normals, np.where((np.abs(normals[:,1])>.9)[:,None], [1.,0,0],[0.,1,0])))
    rays = samples @ np.stack((tangent, np.cross(normals,tangent), normals),axis=1)
    ao = np.ones(len(p))
    for a, q in zip(v,rays):
        origin = Vector(p[a]+n[a]*.25)
        hits = (tree.ray_cast(origin, Vector(ray), 23.)[3] for ray in q)
        ao[a] = 1-sum((1-d/23.)**1.5 for d in hits if d is not None)/len(q)
    return ao


def refine(data, face):
    """Resolve the curved outline in the close mesh. Interpolate all rig data
    and leave the open boundary edges and tiny eyelid triangles alone."""
    f, p, n = (data[k] for k in ('idx','pos','nor'))
    edges = np.sort(np.stack((f,np.roll(f,-1,1)),axis=-1).reshape(-1,2),axis=1)
    unique, inv, counts = np.unique(edges,axis=0,return_inverse=True,return_counts=True)
    a,b = unique.T
    d = p[b]-p[a]
    split = face[a] & face[b] & (counts == 2) & (np.linalg.norm(d,axis=1)>5.7) & ((n[a]*n[b]).sum(1)>.63)
    mids = np.full(len(a),-1)
    mids[split] = len(p)+np.arange(split.sum())
    a,b = unique[split].T
    d = p[b]-p[a]
    disp = ((n[b]*d).sum(1)[:,None]*n[b]-(n[a]*d).sum(1)[:,None]*n[a])/8
    for k in ['pos','nor','uv','col','pbr']:
        attr = data[k]
        new = (attr[a]+attr[b])*.5
        if k=='pos': new += disp
        if k=='nor': new = unit(new)
        data[k] = np.concatenate((attr,new))
    joints = np.zeros((len(a),4),dtype=int)
    weights = np.zeros_like(joints)
    for t,(i,j) in enumerate(zip(a,b)):
        influence = {}
        for v in (i,j):
            for key,w in zip(data['joints'][v],data['weights'][v]):
                if w: influence[key] = influence.get(key,0)+w
        keys = sorted(influence,key=influence.get,reverse=True)[:4]
        joints[t,:len(keys)] = keys
        weights[t,:len(keys)] = np.rint(np.array([influence[k] for k in keys])*255/sum(influence[k] for k in keys))
        weights[t,0] += 255-weights[t].sum()
    for k,extra in [('joints',joints),('weights',weights)]: data[k] = np.concatenate((data[k],extra))
    tris = []
    for tri,mid in zip(f,mids[inv].reshape(-1,3)):
        a,b,c = tri
        x,y,z = mid
        if x+y+z == -3: tris.append(tri); continue
        if min(mid)>=0:
            tris.extend(((a,x,z),(b,y,x),(c,z,y),(x,y,z)))
            continue
        # Rotate until AB has a midpoint and CA does not.
        while x<0 or z>=0:
            a,b,c = b,c,a
            x,y,z = y,z,x
        tris.append((a,x,c))
        if y<0: tris.append((x,b,c))
        else: tris.extend(((b,y,x),(c,x,y)))
    data['idx'] = np.array(tris,dtype=int)


def finish(mesh, origin, female, label):
    data = {k:np.asarray(mesh[k],dtype=int if k in ('idx','weights','joints') else float).reshape(-1,n) for k,n in FIELDS.items()}
    p = data['pos'] = (data['pos']-origin)*1000
    n = data['nor'] = unit(data['nor'])
    faces, pb, col = data['idx'], data['pbr'], data['col']
    skin = (pb[:,2]==10)&(p[:,1]>-140)
    face = skin & (pb[:,3]==15)
    select = skin | (pb[:,2]==31) | ((pb[:,2]==11)&(pb[:,0]>155))
    n[select] = normals_after_sculpt(p[select],n[select],female)
    p[select] += sculpt(p[select], female)
    # The sparse cornea triangles can have opposing normals on the same iris.
    # Use the fitted eyeball centre so highlights travel smoothly with the gaze.
    for side in (-1,1):
        eye = (pb[:,2]==16)&(p[:,0]*side>0)
        ball = p[eye]
        if len(ball)<6: continue
        center = np.linalg.lstsq(np.column_stack((2*ball,np.ones(len(ball)))),
                                 (ball*ball).sum(1),rcond=None)[0][:3]
        n[eye] = unit(ball-center)
    # Use a single high resolution mesh for the baked contact shadows.
    hair = (pb[:,2]==11)&(pb[:,0]<155)
    if mesh['lod']==0:
        occ = occlusion(p,n,faces[(skin|hair|(pb[:,2]==16))[faces].all(axis=1)],face|((pb[:,2]==10)&(p[:,1]>-110)&(np.abs(p[:,0])>65)))
        col[skin,3] *= (.48 + .52*occ[skin])
        refine(data,face)
        groom(data, female)
    # Inspectable Blender object with the final in-game topology and skin weights.
    data['pos'] = data['pos']*.001+origin
    if mesh['lod']==0:
        model = bpy.data.meshes.new(label)
        model.from_pydata(data['pos'].tolist(),[],data['idx'].tolist())
        model.update()
        model.normals_split_custom_set_from_vertices(data['nor'].tolist())
        obj = bpy.data.objects.new(label,model)
        bpy.context.collection.objects.link(obj)
        obj.rotation_euler.x = math.pi/2
        obj.location.x = -.18 if female else .18
        uv = model.uv_layers.new(name='Atlas')
        ids = np.empty(len(model.loops),dtype=np.int32)
        model.loops.foreach_get('vertex_index', ids)
        uv.data.foreach_set('uv',data['uv'][ids].astype(np.float32).ravel())
        for name,channel in [('Occlusion',data['col'][:,3]/255),('Roughness',data['pbr'][:,0]/255)]:
            model.attributes.new(name,'FLOAT','POINT').data.foreach_set('value',channel.astype(np.float32))
        for j in np.unique(data['joints']):
            group = obj.vertex_groups.new(name=label+'_'+str(j))
            for i,b in zip(*np.nonzero((data['joints']==j)&(data['weights']>0))):
                group.add([int(i)],float(data['weights'][i,b])/255,'REPLACE')
    for k,v in data.items():
        if k in ('col','pbr'): v = np.clip(np.rint(v),0,255).astype(int)
        mesh[k] = v.ravel().tolist()
    print(label,mesh['lod'],len(data['pos']),len(data['idx']))


def groom(data, female):
    """Groom tapered locks on the cut itself, not the skull. Cast guides from
    outside the scalp onto the outer hair cards to follow the original part."""
    p, pb = data['pos'], data['pbr']
    f = data['idx']
    hair = (pb[:,2]==11)&(pb[:,0]<155)&(data['joints'][:,0]==4)
    tree = BVHTree.FromPolygons(p.tolist(),f[hair[f].all(1)].tolist(),all_triangles=True)
    rng = np.random.default_rng(504 if female else 903)
    extra = {k:[] for k in FIELDS}
    center = np.array([0.,17.,-73.])
    def tuft(directions, width, rise, shade):
        faces, pts, radial = extra['idx'], [], unit(directions)
        for vec in radial:
            hit = tree.ray_cast(Vector(center+vec*162), Vector(-vec), 104)[0]
            if hit is None: continue
            if pts and np.linalg.norm(pts[-1]-hit)>27: break
            pts.append(np.array(hit))
        if len(pts)<5: return
        curve = np.asarray(pts)
        for _ in range(2):
            curve[1:-1] = (curve[2:]+curve[:-2]+curve[1:-1]*2)/4
        radial = unit(curve-center)
        t = np.linspace(0,1,len(curve))
        arch = np.sin(np.pi*t)
        curve += radial * ((rise+1.5)*arch**.65 - 1.5)[:,None]
        tangent = unit(np.gradient(curve,axis=0))
        side = unit(np.cross(radial,tangent))
        normal = unit(np.cross(tangent,side))
        wave = rng.uniform(-1.0,1.0)
        # Existing strand maps, sampled in the opaque interior of each cut.
        u = rng.uniform(.113,.163)
        v = rng.uniform(.105,.195)
        layer = 1 if female else 4
        for a,point in enumerate(curve):
            index = len(p)+len(extra['pos'])
            if a:
                faces.extend(((index-2,index,index-1),(index-1,index,index+1)))
            for sign in (-1,1):
                strand = width*max(.075,arch[a]**.52)*(1.22-.45*t[a])
                extra['pos'].append(point+side[a]*(sign*strand*.5+wave*math.sin(6*t[a])))
                extra['nor'].append(unit(normal[a]+side[a]*.23*sign))
                extra['uv'].append([u+.139*t[a], v+.102*t[a]+.0016*sign])
                extra['pbr'].append([129,0,11,layer])
                extra['col'].append([shade,shade*.98,shade*.95,169+64*arch[a]])
                extra['joints'].append([4,0,0,0])
                extra['weights'].append([255,0,0,0])
    # The ponytail is brushed back. The short cut lifts and sweeps across the forehead.
    for a in range(94):
        x = rng.uniform(-.78,.78)
        wide = a<25
        sweep = (.07 if female else .24)*rng.uniform(.5,1.4)
        t = np.linspace(0,1,12)
        angle = rng.uniform(.38,.7)+t*rng.uniform(.92,1.71)
        across = x*(1-t*(.43 if female else .13)) + np.sin(t*np.pi)*sweep
        height = rng.uniform(1.0,3.6) if female else rng.uniform(2.5,6.5)
        width = rng.uniform(.72,1.45) if wide else rng.uniform(.24,.68)
        tuft(np.column_stack((across,np.sin(angle),np.cos(angle))),width,height,rng.uniform(198,254))
    for sign in (-1,1):
        for a in range(45):
            t = np.linspace(0,1,11)
            angle = rng.uniform(.67,1.12)+t*rng.uniform(1.12,1.74)
            y = rng.uniform(-.11,.73) + (.18 if female else .31)*np.sin(t*math.pi)
            tuft(np.column_stack((sign*np.sin(angle),y,np.cos(angle))),rng.uniform(.24,.89),rng.uniform(.7,2.35),rng.uniform(195,254))
    for k in extra:
        if len(extra[k]): data[k] = np.concatenate((data[k],np.array(extra[k])))


bpy.ops.wm.read_factory_settings(use_empty=True)
for name in ['teo','nando']:
    doc = json.loads((CACHE / (name+'.json')).read_text('utf-8'))
    origin = np.array(doc['extras']['joints']['lids'])
    for mesh in doc['meshes']:
        finish(mesh, origin, name=='teo',name)
    (CACHE / (name+'-final.json')).write_text(json.dumps(doc,separators=(',',':'),allow_nan=False),'utf-8')
bpy.ops.wm.save_as_mainfile(filepath=str(CACHE / 'Rostos.blend'), compress=True)
