"""Blender pass over the game's rigged cast. See rostos.mjs.

Sculpt in millimetres, with the origin between the eyes. World coordinates
remain Y-up throughout. UV seams get identical displacements on both sides.
"""
import json
import math
import os
import sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
import herois

CACHE = Path(__file__).resolve().parent / '.cache' / 'rostos'
FIELDS = dict(pos=3, nor=3, uv=2, col=4, pbr=4, weights=4, joints=4, idx=3)


def unit(v):
    return v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))


def smooth(a, b, x):
    t = np.clip((x-a)/(b-a), 0., 1.)
    return t*t*(3-2*t)


# Strengths in mm. The last two columns raise the left and right corners
# independently. Asymmetry belongs to the resting face, not the animation.
#               cheek  hollow   jaw  chin  bridge  tip  brow   lip   L    R
PROFILES = {
    'teo':       (3.5,   1.2,  -3.8,  2.2,  -.9,  -2.3,  1.4,  1.4, 1.9,  .8),
    'nando':     (2.9,   2.6,   3.6,  3.1,  1.5,   -.8,  2.7,   .9,  .7, 1.7),
    'binho':     (2.5,   1.8,  -1.2,  1.6,   .3,    .6,  1.3,  1.3, 1.8, 2.5),
    'zefa':      (3.8,   -.9,    .7,  1.0,  -.6,    .4,   .9,  1.0, 2.1, 1.4),
    'kenji':     (2.7,   1.5,    .8,  2.9,   .8,   1.5,  1.6,   .9,  .5, 1.1),
    'iara':      (3.7,   2.0,  -2.4,  2.4,  1.0,   -.5,  1.9,  1.1,  .7,  .1),
    'valadares': (1.8,   2.9,   2.1,  2.6,  1.8,  -1.3,  2.5,   .5, -.6,  .2),
    'brito':     (2.2,   1.7,   3.7,  3.0,  1.1,   1.2,  3.2,   .6, -.8, -.4),
    'dico':      (2.3,   2.2,   1.3,  2.0,   .6,    .4,  2.1,  1.0, 2.3,  .4),
}


def landmarks(doc, origin):
    """Locate the lip seal and nose tip once, before simplification. Use the
    same brushes for every LOD, including the one used on mobile."""
    mesh = next(g for g in doc['meshes'] if g['lod'] == 0)
    p = (np.array(mesh['pos']).reshape(-1, 3) - origin) * 1000
    pb = np.array(mesh['pbr']).reshape(-1, 4)
    j = np.array(mesh['joints']).reshape(-1, 4)
    w = np.array(mesh['weights']).reshape(-1, 4)
    face = (pb[:, 2] == 10) & (pb[:, 3] >= 15)
    lip = doc['extras']['bones'].index('lipU')
    seal = face & (np.abs(p[:, 0]) < 7) & ((w * (j == lip)).sum(1) > 20)
    nose = p[face & (np.abs(p[:, 0]) < 10) & (p[:, 1] < -15)]
    return p[seal, 1].min(), nose[nose[:, 2].argmax(), 1]


def sculpt(p, name, marks):
    """Deform skin, brows and lashes together. Leave the globe and the
    eyelid rim in place, and move both sides of the lip seal as one."""
    cheek, hollow, jaw, chin, bridge, tip, brow, lip, left, right = PROFILES[name]
    mouth, nose = marks
    x, y, z = p.T
    u = np.abs(x)
    def g(cx, cy, sx, sy):
        return np.exp(-((u-cx)/sx)**2-((y-cy)/sy)**2)

    # The cheek turns from a high plane under the orbit down to the masseter.
    # Wider at the jaw for Brito, tapering below the cheekbone for Téo.
    mask = smooth(-45, 5, z) * smooth(-137, -108, y)
    ridge = g(38, -23 + .24*(u-38), 23, 15)
    dx = .48*cheek*ridge + jaw*g(57, mouth-4, 17, 27)
    dx -= .6*hollow*g(56, mouth+19, 16, 17)
    dz = cheek*ridge - hollow*g(45, mouth+20, 18, 18)
    dz += chin*g(0, mouth-29, 21, 14) - 1.2*g(0, mouth-16, 16, 5)
    if name in ('nando', 'valadares'):
        dz -= 1.25*g(0, mouth-30, 4, 8)

    # The outer arch sweeps towards the temple. Protect the lid edge during
    # blinks while rounding the lower lid into the cheek.
    orbit = smooth(5, 11, np.hypot((u-30)*.37, y))
    arch = 18 + 3*g(41, 18, 13, 24)
    dz += orbit*(brow*g(27, arch, 23, 9) - 1.25*g(30, 10, 18, 5)
                 + .95*g(30, -10, 16, 4) - .7*g(25, -14, 13, 4))
    dy = (1.6 if name in ('teo', 'iara') else .8)*g(42, 19, 14, 8)
    dy += .65*np.tanh(x/12)*g(30, 20, 23, 10)

    # Separate the bridge, rounded tip and wings. Keep the cartilage visible
    # in profile under the tip instead of narrowing the whole nose.
    dz += bridge*g(0, nose*.45, 8, 15) + tip*g(0, nose, 11, 10)
    dz += .95*g(12, nose-3, 5, 6) - 1.05*g(18, nose-2, 4, 8)
    dx -= 1.15*g(10, nose*.48, 6, 16)
    dy += (1.45 if name == 'teo' else .55)*g(0, nose, 9, 8)

    # Philtrum, cupid's bow, lower lip and a small indentation at each corner.
    dz += .82*g(4.5, mouth+13, 3, 6) - .35*g(0, mouth+13, 2.6, 6)
    dz += lip*(g(0, mouth-5, 16, 4.7) + .8*g(6, mouth+5, 10, 4))
    corners = g(24, mouth+1, 11, 9)
    dy += corners*np.where(x > 0, left, right)
    dz -= 1.1*g(26, mouth+1, 5, 6)
    return np.column_stack((dx*np.tanh(x/4), dy, dz)) * mask[:, None]


def normals_after_sculpt(p, n, name, marks):
    # Transform each split normal with the inverse transpose of the brush field.
    J = np.stack([sculpt(p+d, name, marks)-sculpt(p-d, name, marks) for d in np.eye(3)*.5], axis=-1)
    return unit(np.linalg.solve((np.eye(3)+J).transpose(0,2,1), n[...,None])[...,0])


def complexion(p, n, col, pb, face, marks):
    """Vertex tints in the existing skin material. Transitions follow the
    individual features, even on faces sharing a sheet or wearing a beard."""
    mouth, nose = marks
    x, y, z = p[face].T
    u = np.abs(x)
    def g(cx, cy, sx, sy):
        return np.exp(-((u-cx)/sx)**2-((y-cy)/sy)**2) * smooth(-4, 12, z)

    lip = g(0, mouth, 21, 8)
    wing = g(10, nose-6, 6, 4) * smooth(.1, -.7, n[face, 1])
    orbit = g(29, 6, 17, 6)
    corner = g(24, mouth+1, 5, 4)
    tint = np.ones((len(x), 3))
    tint -= wing[:, None]*[.40, .47, .48] + orbit[:, None]*[.12, .16, .16]
    tint -= lip[:, None]*[.015, .105, .085] + corner[:, None]*[.12, .17, .16]
    col[face, :3] *= tint
    # Keep highlights broad over the forehead and nose, with a narrower
    # crescent of moisture on the lower lip.
    pb[face, 0] = np.maximum(pb[face, 0], 111 - 15*g(0, mouth-5, 17, 4))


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


def refine(data, face, lead):
    """Resolve the curved outline in the close mesh. Interpolate all rig data
    and leave the open boundary edges and tiny eyelid triangles alone."""
    f, p, n = (data[k] for k in ('idx','pos','nor'))
    edges = np.sort(np.stack((f,np.roll(f,-1,1)),axis=-1).reshape(-1,2),axis=1)
    unique, inv, counts = np.unique(edges,axis=0,return_inverse=True,return_counts=True)
    a,b = unique.T
    d = p[b]-p[a]
    # Preserve the silhouettes on the leads. Concentrate the extra samples
    # of the supporting cast around small, curved features.
    mid = (p[a]+p[b])*.5
    detail = (abs(mid[:,0]) < 26) & (mid[:,1] < -18) & (mid[:,1] > -91)
    size = np.where(detail, 4.4, 5.7 if lead else 8.5)
    split = face[a] & face[b] & (counts == 2) & (np.linalg.norm(d,axis=1)>size) & ((n[a]*n[b]).sum(1)>.63)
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


def finish(mesh, origin, label, marks, slot):
    data = {k:np.asarray(mesh[k],dtype=int if k in ('idx','weights','joints') else float).reshape(-1,n) for k,n in FIELDS.items()}
    p = data['pos'] = (data['pos']-origin)*1000
    n = data['nor'] = unit(data['nor'])
    lead = label in ('teo', 'nando')
    if mesh['lod']==0:
        pb = data['pbr']
        refine(data, (pb[:,2]==10) & (pb[:,3]>=15) & (p[:,1]>-140), lead)
        p, n = data['pos'], data['nor']
    faces, pb, col = data['idx'], data['pbr'], data['col']
    skin = (pb[:,2]==10)&(p[:,1]>-140)
    face = skin & (pb[:,3]>=15)
    select = skin | (pb[:,2]==31) | ((pb[:,2]==11)&(pb[:,0]>155))
    n[select] = normals_after_sculpt(p[select], n[select], label, marks)
    p[select] += sculpt(p[select], label, marks)
    # Keep the inside of the cheek behind the skin at the moustache.
    throat = skin & (col[:,0] < 100)
    p[throat,2] -= 4*smooth(6, 15, p[throat,1]-marks[0])
    complexion(p, n, col, pb, face, marks)
    # The sparse cornea triangles can have opposing normals on the same iris.
    # Use the fitted eyeball centre so highlights travel smoothly with the gaze.
    for side in (-1,1):
        eye = (pb[:,2]==16)&(p[:,0]*side>0)
        ball = p[eye]
        if len(ball)<6: continue
        center = np.linalg.lstsq(np.column_stack((2*ball,np.ones(len(ball)))),
                                 (ball*ball).sum(1),rcond=None)[0][:3]
        normal = unit(ball-center)
        # The cornea bulges in front of the iris. Locate its optical axis
        # from the shared atlas (CI and RI in glsl.ts), even on narrow lids.
        q = ((np.array([.0864,.4034])-data['uv'][eye])[:,::-1])/.0345
        radius = np.linalg.norm(q,axis=1)
        inside = radius < 1.1
        if inside.sum() >= 5:
            basis = np.column_stack((q[inside], np.ones(inside.sum())))
            iris = np.linalg.lstsq(basis, ball[inside], rcond=None)[0][2]
            cornea = iris - np.array([0.,0.,10.5])
            k = smooth(1.42,.65,radius)[:,None]
            normal = unit(normal*(1-k)+unit(ball-cornea)*k)
        n[eye] = normal
    # Use a single high resolution mesh for the baked contact shadows.
    hair = (pb[:,2]==11)&(pb[:,0]<155)
    if mesh['lod']==0:
        occ = occlusion(p,n,faces[(skin|hair|(pb[:,2]==16))[faces].all(axis=1)],face|((pb[:,2]==10)&(p[:,1]>-110)&(np.abs(p[:,0])>65)))
        col[skin,3] *= (.48 + .52*occ[skin])
        if lead: groom(data, label=='teo')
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
        obj.location.x = (slot-4)*.85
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


def finish_hero(mesh, origin, label, marks, slot, bones):
    data = {k: np.asarray(mesh[k], dtype=int if k in ('idx', 'weights', 'joints') else float).reshape(-1, n) for k, n in FIELDS.items()}
    data['pos'] = (data['pos'] - origin) * 1000.0
    data['nor'] = unit(data['nor'])

    if mesh['lod'] == 0:
        herois.refine_hero(data, label, marks)

    p, n, pb, col = data['pos'], data['nor'], data['pbr'], data['col']
    skin = (pb[:, 2] == 10) & (p[:, 1] > -140.0)
    # Only deform brow cards (r in 156..194), never afro hair (r ~ 205)!
    brow_cards = (pb[:, 2] == 11) & (pb[:, 0] > 155) & (pb[:, 0] < 195)
    select = skin | (pb[:, 2] == 31) | brow_cards
    n[select] = herois.normals_after_sculpt(p[select], n[select], label, marks)
    p[select] += herois.sculpt_hero(p[select], label, marks)

    # Keep the inside of the cheek/mouth bag behind the skin at both moustache and lower lip!
    throat = skin & (col[:, 0] < 100)
    p[throat, 2] -= 4.0 * smooth(6.0, 15.0, p[throat, 1] - marks[0])
    if label == 'kenji':
        p[throat, 2] -= 3.8 * smooth(-1.5, -6.0, p[throat, 1] - marks[0])

    # Seamless split normals & AO along face <-> skull seam (eliminates diagonal cheek seam!)
    herois.weld_face_skull_seam(data, label)

    if mesh['lod'] == 0:
        herois.build_eyes_hero(data, label, bones)
        herois.build_mouth_hero(data, label, bones, marks)
        herois.groom_hero(data, label, bones, marks)
    else:
        # Match gentle upper-lid resting drape & cornea normals on LOD 1/2
        lid_bone = bones.index('lids')
        lid_w = (data['weights'] * (data['joints'] == lid_bone)).sum(1) / 255.0
        drape_amt = herois.LID_DRAPE[label]
        eye_cx = herois.EYE_CX[label]
        in_lid = ((pb[:, 2] == 10) | (pb[:, 2] == 31)) & (lid_w > 0.08) & (p[:, 1] > -4.0) & (p[:, 1] < 12.0)
        if in_lid.any():
            ux = np.abs(p[in_lid, 0]) - eye_cx
            span = np.clip(1.0 - (ux / 11.5) ** 2, 0.0, 1.0) ** 0.8
            p[in_lid, 1] -= drape_amt * lid_w[in_lid] * span
        for side in (-1, 1):
            eye = (pb[:, 2] == 16) & (p[:, 0] * side > 0)
            ball = p[eye]
            if len(ball) < 6:
                continue
            center = np.linalg.lstsq(np.column_stack((2.0 * ball, np.ones(len(ball)))), (ball * ball).sum(1), rcond=None)[0][:3]
            normal = unit(ball - center)
            q = ((np.array([0.0864, 0.4034]) - data['uv'][eye])[:, ::-1]) / 0.0345
            radius = np.linalg.norm(q, axis=1)
            inside = radius < 1.1
            if inside.sum() >= 5:
                basis = np.column_stack((q[inside], np.ones(inside.sum())))
                iris = np.linalg.lstsq(basis, ball[inside], rcond=None)[0][2]
                cornea = iris - np.array([0.0, 0.0, 9.5])
                k = smooth(1.40, 0.65, radius)[:, None]
                normal = unit(normal * (1.0 - k) + unit(ball - cornea) * k)
            n[eye] = normal

    p, n, pb, col, faces = data['pos'], data['nor'], data['pbr'], data['col'], data['idx']
    head_skin = herois.face_mask_of(data, label) | herois.skull_mask_of(data, label)
    # Include both regular hair (<155) and afro hair (>195) as AO occluders, excluding brow cards (~180)
    hair = (pb[:, 2] == 11) & ((pb[:, 0] < 155) | (pb[:, 0] > 195))

    # Remap face + skull/ears onto dedicated 1024x1024 cast sheet (23..31)
    herois.remap_hero_uvs(data, label)

    if mesh['lod'] == 0:
        # High-resolution raytraced AO across the full head (baked into strip 2!)
        occluders = (pb[:, 2] == 10) | hair | (pb[:, 2] == 16)
        occ = occlusion(p, n, faces[occluders[faces].all(axis=1)], head_skin)
        col[head_skin, 3] = np.clip(255.0 * (0.88 + 0.12 * occ[head_skin]), 180.0, 255.0)
        herois.export_bake_packet(data, label, marks, occ, CACHE / f'{label}-bake.npz')
    else:
        col[head_skin, 3] = 240.0

    herois.apply_hero_vertex_complexion(p, n, col, pb, label, marks)

    data['pos'] = data['pos'] * 0.001 + origin
    if mesh['lod'] == 0:
        model = bpy.data.meshes.new(label)
        model.from_pydata(data['pos'].tolist(), [], data['idx'].tolist())
        model.update()
        model.normals_split_custom_set_from_vertices(data['nor'].tolist())
        obj = bpy.data.objects.new(label, model)
        bpy.context.collection.objects.link(obj)
        obj.rotation_euler.x = math.pi / 2
        obj.location.x = (slot - 4) * 0.85
    for k, v in data.items():
        if k in ('col', 'pbr'):
            v = np.clip(np.rint(v), 0, 255).astype(int)
        mesh[k] = v.ravel().tolist()
    print('HERO', label, mesh['lod'], len(data['pos']), len(data['idx']))


bpy.ops.wm.read_factory_settings(use_empty=True)
only = set(os.environ.get('ONLY', '').split(',')) - {''}
for slot, name in enumerate(json.loads((CACHE / 'cast.json').read_text('utf-8'))):
    if only and name not in only:
        continue
    doc = json.loads((CACHE / (name + '.json')).read_text('utf-8'))
    origin = np.array(doc['extras']['joints']['lids'])
    marks = landmarks(doc, origin)
    bones = doc['extras']['bones']
    for mesh in doc['meshes']:
        if name in herois.HERO_LAYER:
            finish_hero(mesh, origin, name, marks, slot, bones)
        else:
            finish(mesh, origin, name, marks, slot)
    (CACHE / (name + '-final.json')).write_text(json.dumps(doc, separators=(',', ':'), allow_nan=False), 'utf-8')
bpy.ops.wm.save_as_mainfile(filepath=str(CACHE / 'Rostos.blend'), compress=True)
