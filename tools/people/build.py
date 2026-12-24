"""Builds the characters: morphed body, clothes, hair and face parts, posed, skinned and shaded.
Usage: python build.py [ids...]   (writes .cache/raw/<id>.json|bin and .cache/atlas/*.png; lod.mjs makes the game files)"""
import json, os, sys, time
from multiprocessing import Pool
import numpy as np
import mh, pose, atlas, wardrobe as W, gear, closet, face as features
from pose import BI, BONES, PARENT, four
from wardrobe import PARTS, BODYF, SKIN, HAIR, step
from cast import CAST, GUARDA, HEROIS, PADRAO, veste
if os.environ.get('CASTX'): exec(compile(open(os.environ['CASTX']).read(), 'castx', 'exec')) # extra recipes while testing clothes

RAW = os.path.join(mh.CACHE, 'raw'); ATLAS = os.path.join(mh.CACHE, 'atlas'); PATCH = os.path.join(mh.CACHE, 'patch'); os.makedirs(PATCH, exist_ok=True)
def normals(P, F):
    T = atlas.tris(F); a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; n = np.cross(b - a, c - a); N = np.zeros_like(P); u = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-12); fn = u(n)
    for i, (p, q, r) in enumerate(((a, b, c), (b, c, a), (c, a, b))): w = np.arccos(np.clip((u(q - p) * u(r - p)).sum(1), -1, 1)); np.add.at(N, T[:, i], fn * w[:, None])
    return u(N)
def rays(n, seed=1): r = np.random.default_rng(seed); u = (np.arange(n) + .5) / n; t = np.pi * (1 + 5 ** .5) * np.arange(n); s = np.sqrt(u); return np.stack([s * np.cos(t), s * np.sin(t), np.sqrt(1 - u)], 1)
def occlusion(P, N, tree, n=44, far=.32):
    """Share of the sky that the body itself hides from every vertex."""
    from mathutils import Vector
    R = rays(n); a = np.where(np.abs(N[:, :1]) > .7, [[0, 1., 0]], [[1., 0, 0]]); t = np.cross(N, a); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); b = np.cross(N, t); out = np.zeros(len(P))
    for i in range(len(P)):
        o = Vector(P[i] + N[i] * .0012); s = 0.
        for d in R @ np.stack([t[i], b[i], N[i]]):
            h = tree.ray_cast(o, Vector(d), far)[3]
            if h is not None: s += 1 - (h / far) ** .7
        out[i] = s / n
    return out

def clip(P, F, FT, uv, lay, ws, d, eps=.0012, both=False):
    """Cuts a mesh along d = 0 and keeps the side where d > 0, or both. New vertices lie exactly on the line, so the edge is clean whatever the mesh looks like."""
    d = np.where(np.abs(d) < eps, 0., d); T, U = atlas.tris(F), atlas.tris(FT); k = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0]); T, U = T[k], U[k]; s = d[T]; keep = (s >= 0).all(1) & (s > 0).any(1) if not both else ~((s > 0).any(1) & (s < 0).any(1)); mix = (s > 0).any(1) & (s < 0).any(1); n, m = len(P), len(uv); kp, ku, ep, eu, ot, ou = {}, {}, [], [], [], []
    def new(store, out, base, i, j, a, b): # point between i and j where the distance is zero
        q = (i, j, a, b) if i < j else (j, i, b, a)
        if q[:2] not in store: store[q[:2]] = base + len(out); out.append((q[0], q[1], q[2] / (q[2] - q[3])))
        return store[q[:2]]
    for t, u, q in zip(T[mix].tolist(), U[mix].tolist(), s[mix].tolist()):
        for g in (1, -1) if both else (1,):
            o = []
            for i in range(3):
                j = (i + 1) % 3
                if q[i] * g >= 0: o.append((t[i], u[i]))
                if q[i] * q[j] < 0: o.append((new(kp, ep, n, t[i], t[j], q[i], q[j]), new(ku, eu, m, u[i], u[j], q[i], q[j])))
            for i in range(1, len(o) - 1): ot.append((o[0][0], o[i][0], o[i + 1][0])); ou.append((o[0][1], o[i][1], o[i + 1][1]))
    T = np.concatenate([T[keep], np.array(ot, int).reshape(-1, 3)]); U = np.concatenate([U[keep], np.array(ou, int).reshape(-1, 3)]); on = np.r_[d == 0, np.ones(len(ep), bool)]
    def add(A, e): e = np.array(e, float).reshape(-1, 3); i, j, a = e[:, 0].astype(int), e[:, 1].astype(int), e[:, 2:]; return np.concatenate([A, A[i] * (1 - a) + A[j] * a])
    P, ws = add(P, ep), [add(w, ep) for w in ws]; uv = add(uv, eu); lay = np.r_[lay, lay[[e[0] for e in eu]]] if eu else lay; v, t = np.unique(T, return_inverse=True); t = t.reshape(-1, 3); return P[v], t[:, [0, 1, 2, 2]], U[:, [0, 1, 2, 2]], uv, lay, [w[v] for w in ws], on[v]
def rim(F, FT, on):
    """Open edges (directed, with their texture vertices) that run along a cut."""
    T, U = F[:, :3], FT[:, :3]; e = np.stack([T, np.roll(T, -1, 1)], -1).reshape(-1, 2); t = np.stack([U, np.roll(U, -1, 1)], -1).reshape(-1, 2); _, i, c = np.unique(np.sort(e, 1), axis=0, return_inverse=True, return_counts=True); k = (c[i.ravel()] == 1) & on[e].all(1); return e[k], t[k]
def hemstrip(P, F, FT, on, up, depth=.013, thick=.0022):
    """Folded edge of a cut garment: its thickness and a strip that runs back inside. Returns points, faces, uv faces and the vertex each point belongs to."""
    e, t = rim(F, FT, on); v = np.unique(e); n = len(v)
    if not n: return np.zeros((0, 3)), np.zeros((0, 4), int), np.zeros((0, 4), int), np.zeros(0, int)
    k = np.full(len(P), -1); k[v] = np.arange(n); a, b = k[e[:, 0]], k[e[:, 1]]; N = normals(P, F)[v]; Q = np.concatenate([P[v], P[v] - N * thick, P[v] - N * thick * 1.4 + up[v] * depth]); return Q, np.concatenate([np.stack([b + i * n, a + i * n, a + i * n + n, b + i * n + n], 1) for i in (0, 1)]), np.tile(np.stack([t[:, 1], t[:, 0], t[:, 0], t[:, 1]], 1), (2, 1)), np.tile(v, 3)
def _tree(P, F):
    import bpy; from mathutils.bvhtree import BVHTree
    return BVHTree.FromPolygons(P.tolist(), atlas.tris(F).tolist())
def _relax(D, F, n, it=6):
    """Averages a displacement with its neighbours on the mesh, so that a correction never leaves a dent."""
    from scipy.sparse import csr_matrix, diags
    e = np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2); A = csr_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)); k = np.maximum(np.asarray(A.sum(1)).ravel(), 1)
    for _ in range(it): D = .5 * D + .5 * (diags(1 / k) @ A @ D)
    return D
def snug(P, F, body, k, least=.004):
    """Pulls a loose garment towards the body: k = share of the slack that is taken in (0..1, or a function of the position)."""
    from mathutils import Vector
    t = _tree(*body); D = np.zeros_like(P); q = k if np.ndim(k) else np.full(len(P), float(k))
    for i in np.nonzero(q > 0)[0]:
        c, n, _, d = t.find_nearest(Vector(P[i]))
        if c is not None and (Vector(P[i]) - c).dot(n) > least: D[i] = (np.array(c) - P[i]) * q[i] * (1 - least / d)
    return P + _relax(D, F, len(P), 10)
def _swell(D, F, n, it=6):
    """Lets a push fade out into the surrounding mesh, so that cloth bulges instead of tearing."""
    from scipy.sparse import csr_matrix, diags
    e = np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2); A = csr_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)); A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; L = lambda q: np.linalg.norm(q, axis=1, keepdims=True); O = D
    for _ in range(it): m = .5 * D + .5 * (A @ D); D = np.where(L(O) >= L(m), O, m)
    return D
def _along(P, D, r=.016):
    """Layers of one garment move together: a lapel is lifted at least as much as the cloth right under it."""
    from scipy.spatial import cKDTree
    l = np.linalg.norm(D, axis=1); on = np.nonzero(l > 1e-5)[0]
    if not len(on): return D
    d, j = cKDTree(P[on]).query(P, 12, distance_upper_bound=r); ok = np.isfinite(d); jj = np.where(ok, j, 0); w = np.where(ok, l[on][jj] * np.clip(1.25 - d / r, 0, 1), 0); k = w.argmax(1); i = np.arange(len(P)); best = w[i, k]; E = D[on][jj[i, k]]; n = np.linalg.norm(E, axis=1, keepdims=True); return np.where((best > l)[:, None], E / np.maximum(n, 1e-9) * best[:, None], D)
def over(P, F, inner, gap, reach=.05):
    """Lifts a garment so that it stays outside the one below it."""
    from mathutils import Vector
    t = _tree(*inner)
    for _ in range(3):
        D = np.zeros_like(P); hit = 0
        for i in range(len(P)):
            c, n, _, d = t.find_nearest(Vector(P[i]), reach)
            if c is None: continue
            h = (Vector(P[i]) - c).dot(n)
            if h < gap: D[i] = np.array(n) * (gap - h); hit += 1
        if not hit: break
        D = _along(P, D); P = P + _swell(D, F, len(P))
    return P

class Mesh:
    """Collects parts: one vertex per (position, uv), with group and material."""
    def __init__(s): s.v = []; s.g = []; s.n = 0; s.occ = []; s.t = []; s.tag = 'corpo'
    def add(s, P, F, FT, uv, lay, w, kind, rough, group, metal=0., tint=(1, 1, 1), blocks=True, N=None):
        N = normals(P, F) if N is None else N; key = F.astype(np.int64) * 1000003 + FT; u, i, inv = np.unique(key.ravel(), return_index=True, return_inverse=True); pv = F.ravel()[i]; tv = FT.ravel()[i]; q = inv.reshape(F.shape); T = atlas.tris(q); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0])]; J, K = four(w[pv]); n = len(pv)
        k = lambda v: np.broadcast_to(np.asarray(v, float), (len(P),))[pv] if np.ndim(v) else np.full(n, float(v))
        kd = kind[1][tv].astype(float) if isinstance(kind, tuple) else k(kind); s.v.append(dict(pos=P[pv], nor=N[pv], uv=uv[tv], lay=lay[tv], j=J, w=K, kind=kd, rough=k(rough), metal=k(metal), tint=tint[1][tv] if isinstance(tint, tuple) and len(tint) == 2 else np.broadcast_to(np.asarray(tint, float), (n, 3)) if np.ndim(tint) == 1 else tint[pv])); s.g.append((group, T + s.n)); s.t.append(s.tag); s.n += n
        if blocks: s.occ.append((P, atlas.tris(F), s.tag))

def ground(id):
    """Height of the ground under a hero: the soles of the shoes that everybody knows them in. Every other shoe is brought to it."""
    b = CAST[id]['body']; V = mh.person(**b); M, _ = pose.rest(V); p = PARTS[GUARDA[id, PADRAO[id]['pe']]['wear'][0]]; return pose.dqs(mh.fit(p.g, V), mh.carry(p.g, pose.SW), M)[np.unique(p.g['F'][p.f]), 1].min()
def person(id, peca=None):
    """One character. The heroes come in parts: `id` alone is head, hair and hands, `id.peca` one garment with the skin that only it leaves in sight."""
    import bpy; from mathutils.bvhtree import BVHTree
    hero = id in HEROIS; R, Q0 = veste(id, peca) if hero else (CAST[id], None); r = Q0['r'] if hero else {}; cam = Q0['camada'] if hero else None; b = dict(R['body']); race = b.get('race', (0, 0, 1)); V = mh.person(**b); y0 = ground(id) if hero else None
    for i, d in R.get('sculpt', lambda V: [])(V): V[i] += d
    M, J = pose.rest(V); face = pose.Face(V, race); X = 'F' if b['gender'] < .5 else 'M'; m = Mesh(); hw = pose.W0; bw = face.weigh(pose.W0, V, lambda D: D); hide = np.zeros(mh.NV, bool); wear = [*R['wear'], *R.get('veste', [])]
    for n in wear: # skin that the clothes hide
        if hero and n in Q0['fantasmas'] or cam and n not in Q0['own'] and Q0['std'].get(n) not in ('calca', 'pe', 'blusa'): continue
        if n in closet.SKIRTS: w = mh.cube(V, 'spine-3')[1]; q = V[:mh.NBODY]; hide[:mh.NBODY] |= (np.abs(q[:, 0]) < .24) & (q[:, 1] < w - .02) & (q[:, 1] > w - closet.SKIRTS[n]['length'] + .17); continue
        p = PARTS[n]
        if p.hide: H = W.covers(p.g, p.f, V); hide[H if not p.trim else H[p.trim(V[H], V)[0] > .018]] = True
    for f in R.get('bare', []): hide[f(V)] = False
    PV = pose.dqs(V, pose.SW, M); used = {}; worn = {}; ctx = gear.Ctx(m, V, PV, J, R, X, used, worn); ctx.rest = M; ctx.crown = int(np.argmax(V[:mh.NBODY, 1])); ctx.hat = gear.Hat(ctx, **R['hat']) if 'hat' in R else None; skinT = (PV[:mh.NBODY], W.FB[np.concatenate([BODYF[q] for q in ('body', 'foot')])]); ctx.y0 = y0 if hero else ctx.y0
    # body: head, trunk, hands and feet share vertices, each with its own texture piece
    N = normals(PV[:mh.NBODY], W.FB); throat = np.zeros(mh.NBODY, bool); throat[np.unique(features.rim('body'))] = True; alive = ~hide[W.FB].all(1); fc = PV[W.FB].mean(1); bf, ff = BODYF['body'], BODYF['foot']; low = (fc[:, 1] < J['hips'][1] + .02) & (closet._ARMS[W.FB].mean(1) < .5)
    if hero: # each layer owns a part of the skin: what the garment itself leaves free, whatever is worn next to it
        own = np.zeros(mh.NV, bool)
        for n in Q0['own']:
            p = PARTS[n]
            if p.hide: H = W.covers(p.g, p.f, V); own[H if not p.trim else H[p.trim(V[H], V)[0] > .018]] = True
        free = ~own[W.FB].all(1); reg = {'blusa': ~low, 'calca': low}; m_ = np.zeros(len(W.FB), bool); part_of = np.zeros(len(W.FB), int); part_of[bf] = 1; part_of[ff] = 2; meu = (part_of == 1) & reg.get(cam, m_) | (part_of == 2) & (cam == 'pe'); mine = free & meu & ((part_of == 1) | ('pele' in r)); alive = np.where(part_of > 0, mine | alive & ~meu, alive)
        folga = {'calca': (part_of == 1) & ~low & (fc[:, 1] < J['hips'][1] + .15) & (np.abs(fc[:, 0]) < .24), 'pe': (part_of == 1) & low & (fc[:, 1] < J['shin' + 'L'][1] - .02)}.get(cam, m_) # skin of the neighbour that may come close to this garment
    bare = np.concatenate([bf, ff]); bare = W.FB[bare[(alive | folga if hero else alive)[bare]]]
    if hero and 'descalco' in r: # the sole of a sandal needs its room: the foot is a little lower in height
        k = np.unique(W.FB[ff]); t = PV[k, 1].max(); lo = PV[k, 1].min(); f = (t - y0 - r['descalco']) / (t - lo); PV[k, 1] = t - (t - PV[k, 1]) * f; N = normals(PV[:mh.NBODY], W.FB); ctx.grosso = r['descalco']
    hf = BODYF['head']; HQ, HF, hc = features.refine(PV[:mh.NBODY], N, W.FB[hf], throat); HN = normals(HQ, HF); HN[np.nonzero(throat)[0]] = N[np.nonzero(throat)[0]]
    for part, piece in (('face', R['skin']), ('skull', R['skin'] + '_b'), ('body', 'body' + X), ('hand', 'hand' + X), ('foot', 'foot' + X), ('mouth', 'mouth'), ('socket', 'socket')):
        if part in ('face', 'skull', 'mouth', 'socket') or not hero: L = [('corpo', BODYF[part])]
        elif part == 'hand': L = [('corpo', BODYF[part])]
        else: q = BODYF[part]; L = [('pe', q)] if part == 'foot' else [('blusa', q[~low[q]]), ('calca', q[low[q]])]
        for tag, f in L:
            f = f[alive[f]]; m.tag = tag
            if not len(f) or part == 'hand' and 'gloves' in R: continue
            uv, lay = A.p[piece].map(W.TB[f], W._u); used[piece] = 1; rough = R.get('gloss', .5) if part != 'mouth' else .3
            if part in ('face', 'skull', 'mouth', 'socket'): # twice as fine as the rest of the body: profile, nose and lips stay round
                _, FT2, t = features.refine(np.c_[W._u, np.zeros(len(W._u))], np.zeros((len(W._u), 3)), W.TB[f]); uv = features.carry(uv, t); lay = np.concatenate([lay, lay[t[0][:, 0]], lay[W.TB[f][:, 0]]]); on = part in ('face', 'skull')
                if on: Q, F2, c, NQ = HQ, HF[np.tile(np.isin(hf, f), 4)], hc, HN
                else: Q, F2, c = features.refine(PV[:mh.NBODY], N, W.FB[f], throat); NQ = features.carry(N, c)
                m.add(Q, F2, FT2, uv, lay, features.carry(bw[:mh.NBODY], c), SKIN, features.carry(features.gloss(V, R.get('gloss', .5)), c) if on else .55 if part == 'mouth' else rough, 'skin', tint=features.throat(V, c) if part == 'mouth' else (1, 1, 1), N=NQ); continue
            m.add(PV[:mh.NBODY], W.FB[f], W.TB[f], uv, lay, bw[:mh.NBODY], SKIN, rough, 'skin', N=N)
    hj = R.get('hairpin'); top = PV[:mh.NBODY, 1].max(); hp = np.array([0, J['head'][1] + .1, J['head'][2] - .09]) if hj is None else J['head'] + hj; J['hair'] = hp
    m.tag = 'corpo'
    if 'gloves' in R: gear.gloves(ctx, R['gloves'])
    for n in wear:
        if n in closet.SKIRTS: gear.skirt(ctx, **closet.SKIRTS[n]); worn[n] = worn.pop(closet.SKIRTS[n]['piece']); continue
        if n not in PARTS: gear.bota(ctx, n.split('_')[0], curto=True, fantasma=True); continue
        m.tag = 'corpo' if not hero or n in R['wear'] else cam if n in Q0['own'] else Q0['std'].get(n, 'corpo'); ghost = hero and n in Q0['fantasmas'] and n not in Q0['std']; layer = Q0['std'].get(n) or (cam if n in Q0['own'] else None) if hero else None
        p = PARTS[n]; g = p.g; F, FT = g['F'][p.f], g['FT'][p.f]; P0 = mh.fit(g, V); sw, w = mh.carry(g, pose.SW), mh.carry(g, hw); uv, lay = (A.p[p.piece].map(FT, p.T) if p.piece in A.p and not ghost else (p.T, np.zeros(len(p.T)))); par = []
        if not ghost: used[p.piece] = 1
        if p.trim: P0, F, FT, uv, lay, (sw, w), on = clip(P0, F, FT, uv, lay, (sw, w), p.trim(P0, V)[0]); Q, G, GT, par = hemstrip(P0, F, FT, on, p.trim(P0, V)[1])
        P = P1 = pose.dqs(P0, sw, M)
        if hero and p.kind == W.SHOES or hero and n == 'meia': # soles on the ground, whatever their thickness
            v = np.unique(F); lo = P[v, 1].min(); t = J['footL'][1] + .02
            if n != 'meia': P = P.copy(); k = P[:, 1] < t; P[k, 1] = t - (t - P[k, 1]) * (t - y0) / (t - lo); P1 = P
        if p.group in ('lash', 'eye', 'hair'): w[:] = 0; w[:, BI['head']] = 1
        if p.group == 'lash': w = face.weigh(w, P0, lambda D: mh.fit(g, V + D) - mh.fit(g, V))
        if p.group == 'eye': w[:] = 0; w[P0[:, 0] > 0, BI['eyeL']] = 1; w[P0[:, 0] <= 0, BI['eyeR']] = 1
        if p.group == 'hair': k = R['sway'](P, J) if 'sway' in R else step(.02, .2, np.linalg.norm(P - hp, axis=1)) * step(hp[1] - .02, hp[1] - .16, P[:, 1]); w[:, BI['hair']] = k; w[:, BI['head']] = 1 - k
        if p.group == 'hair' and ctx.hat: P = ctx.hat.tuck(P)
        if n in R.get('snug', {}): k = R['snug'][n]; P = snug(P, F, skinT, k(P, J) if callable(k) else k)
        if n in R.get('shape', {}): P = R['shape'][n](P, J, F)
        for q, gap in R.get('over', {}).get(n, {}).items():
            if q in worn: P = over(P, F, worn[q], gap)
        if p.group == 'cloth' and len(bare): P = over(P, F, (PV[:mh.NBODY], bare), .0036 if layer == 'pe' else .0026, .03) # skin that is still drawn never comes through the cloth
        if p.group == 'hair' and n != 'afro01' and len(F) < 4200: # rounder caps and locks
            P, F2, c = features.refine(P, normals(P, F), F); _, FT, t = features.refine(np.c_[p.T, np.zeros(len(p.T))], np.zeros((len(p.T), 3)), FT); lay = np.concatenate([lay, lay[t[0][:, 0]], lay[t[2][:, 0]]]); uv = features.carry(uv, t); w = features.carry(w, c); F = F2
        worn[n] = (P, F); ctx.ww[n] = w
        if ghost: continue
        if hero and Q0 and n in Q0['own'] and Q0['r'].get('corta'): k = (P[F, 1] < y0 + Q0['r']['corta']).any(1); F, FT = F[k], FT[k]
        mat = (R.get('kinds', {}).get(n, p.kind), p.rough, p.group, p.metal, R.get('tints', {}).get(n, p.tint))
        if r.get('molde') == n: mat = (W.JERSEY, .72, p.group, p.metal, ('uv', W.molde(n)))
        m.add(P, F, FT, uv, lay, w, *mat, blocks=p.group in ('cloth', 'hair', 'eye') and n != 'afro01')
        if len(par): m.add(pose.dqs(Q, sw[par], M) + (P - P1)[par], G, GT, uv, lay, w[par], *mat, blocks=False)
    m.tag = cam or 'corpo'
    for fn in R.get('extra', []): fn(ctx)
    C = {k: np.concatenate([v[k] for v in m.v]) for k in m.v[0]}; y0 = C['pos'][:, 1].min() if y0 is None else y0; h = (J['eyeL'][1] - y0) / 1.655; fica = [i for i, t in enumerate(m.t) if not hero or t == (cam or 'corpo')]
    if len(fica) < len(m.g): u, inv = np.unique(np.concatenate([m.g[i][1].ravel() for i in fica]), return_inverse=True); C = {k: v[u] for k, v in C.items()}; o = np.cumsum([0] + [m.g[i][1].size for i in fica]); m.g = [(m.g[i][0], inv[a:b].reshape(-1, 3)) for i, a, b in zip(fica, o, o[1:])]
    sombra = lambda L: (lambda o: BVHTree.FromPolygons(np.concatenate([p for p, _, _ in L]).tolist(), np.concatenate([t + k for (_, t, _), k in zip(L, o)]).tolist()))(np.cumsum([0] + [len(p) for p, _, _ in L[:-1]])); occ = [q for q in m.occ if not hero or q[2] not in Q0['claras']]; ao = 1 - np.clip(occlusion(C['pos'], C['nor'], sombra(occ)) * 1.05, 0, .92)
    if hero and not cam: k = np.isin(C['j'][:, 0], [i for i, b in enumerate(BONES) if b[-1] in 'LR' and not b.startswith(('eye', 'brow', 'lip', 'arm', 'twA', 'clav', 'thigh', 'shin', 'foot', 'toe', 'shoulder', 'hip', 'leg', 'knee'))]); ao[k] = 1 - np.clip(occlusion(C['pos'][k], C['nor'][k], sombra([q for q in m.occ if q[2] != 'blusa'])) * 1.05, 0, .92) # hands and wrists: the sleeve may come off
    J['lids'] = (J['eyeL'] + J['eyeR']) / 2; x = lambda s: (J['eye' + s] * [1, 0, 0]) + [0, J['eyeL'][1] + .022, J['eyeL'][2] + .012]
    for s in 'LR': J['brow' + s] = x(s); J['lip' + s] = J['jaw'] + [.025 if s == 'L' else -.025, -.01, .06]
    J['lipU'] = J['jaw'] + [0, 0, .07]; S = lambda p: [round(float(v), 5) for v in ((p - [0, y0, 0]) / h)]; os.makedirs(RAW, exist_ok=True)
    pos = ((C['pos'] - [0, y0, 0]) / h).astype(np.float32); col = np.round(np.concatenate([np.clip(C['tint'], 0, 1), ao[:, None]], 1) * 255).astype(np.uint8); pbr = np.round(np.stack([C['rough'] * 255, C['metal'] * 255, C['kind'], C['lay']], 1)).astype(np.uint8); buf = b''; meta = {}
    for k, a in (('pos', pos), ('nor', C['nor'].astype(np.float32)), ('uv', C['uv'].astype(np.float32)), ('col', col), ('pbr', pbr), ('j', C['j'].astype(np.uint8)), ('w', C['w'].astype(np.uint8)), ('idx', np.concatenate([t for _, t in m.g]).astype(np.uint32))): meta[k] = [len(buf), int(a.size)]; buf += a.tobytes()
    ex = dict(h=round(float(h), 4), f=int(X == 'F'), bones=BONES, joints={n: S(J[n]) for n in BONES}, parent=[BI[PARENT[n]] if PARENT[n] else -1 for n in BONES], slots=R['slots'], top=R.get('top', 'tshirt'), smile=[[round(float(v) * 1000, 2) for v in q] for q in (face.tL, face.tU, face.bL)])
    if peca: id = f'{id}.{peca}'; ex = None
    json.dump(dict(id=id, n=len(pos), buf=meta, groups=[[g, int(len(t))] for g, t in m.g], ex=ex), open(f'{RAW}/{id}.json', 'w')); open(f'{RAW}/{id}.bin', 'wb').write(buf); return id, len(pos), {g: sum(len(t) for q, t in m.g if q == g) for g, _ in m.g}, sorted(used), round(float(h * 1.655 / .935), 3)

A = W.A
def _t(q): return A.patches(*q, PATCH)
def _p(id):
    t = time.time()
    if id == 'cavalo': import cavalo; r = cavalo.build(A, RAW, occlusion)
    else: r = person(*id.split('.'))
    return r + (round(time.time() - t, 1),)
if __name__ == '__main__':
    ids = [a for a in sys.argv[1:] if a.split('.')[0] in CAST or a == 'cavalo'] or [*CAST, 'cavalo', *(f'{i}.{r}' for i, r in GUARDA)]; full = len(ids) > len(CAST); t = time.time()
    need = {'mouth', 'socket', 'sw_white', 'sw_mid', 'sw_hair', *closet.EXTRA}; who = [i for i in ids if i in CAST] if '--fit' in sys.argv else list(CAST) # only pieces that somebody wears
    for i in who: X = 'F' if CAST[i]['body']['gender'] < .5 else 'M'; need |= {CAST[i]['skin'], CAST[i]['skin'] + '_b', 'body' + X, 'hand' + X, 'foot' + X} | {PARTS[n].piece if n in PARTS else closet.SKIRTS[n]['piece'] for n in CAST[i]['wear']}
    so = ({PARTS[n].piece for r in GUARDA.values() for n in r['wear']} | {'texana', 'colete_liso'}) - need; need |= so; A.p = {k: v for k, v in A.p.items() if k in need}
    for k in so: A.p[k].late = 1
    print('layers', *A.pack())
    with Pool(4) as pool:
        if '--nomesh' not in sys.argv:
            for r in pool.imap_unordered(_p, ids): print(*r, flush=True)
            print('mesh', round(time.time() - t, 1), flush=True)
        if '--notex' not in sys.argv: A.paint(pool.imap_unordered(_t, [(n, A.key(n)) for n in sorted(A.p, key=lambda n: -A.p[n].src)])); A.save(ATLAS); print('atlas', round(time.time() - t, 1))
