"""Anatomical base for the characters: morphs, skeleton, garment fitting and posing. numpy only.
Reads the CC0 data of MakeHuman and MPFB (see CREDITS.md); units are metres, +X left, +Y up, +Z forward."""
import gzip, json, os, re
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); D1 = os.path.join(HERE, 'data', 'mpfb'); D2 = os.path.join(HERE, 'data', 'mh'); CACHE = os.path.join(HERE, '.cache'); os.makedirs(CACHE, exist_ok=True)

def _store(path, **a):
    """Writes a cache file in one step: several processes may build the same one at the same time."""
    t = f'{path}.{os.getpid()}.npz'; np.savez(t, **a); os.replace(t, path)

# ---------------------------------------------------------------- base mesh
def _load_base():
    p = os.path.join(CACHE, 'base.npz')
    if not os.path.exists(p):
        V, T, F, FT, G, names, g = [], [], [], [], [], [], -1
        for l in open(os.path.join(D1, '3dobjs', 'base.obj')):
            q = l.split()
            if not q: continue
            if q[0] == 'v': V.append([float(x) for x in q[1:4]])
            elif q[0] == 'vt': T.append([float(q[1]), float(q[2])])
            elif q[0] == 'g': n = ' '.join(q[1:]); g = names.index(n) if n in names else (names.append(n) or len(names) - 1)
            elif q[0] == 'f':
                a = [[int(y) if y else 0 for y in (x + '/').split('/')[:2]] for x in q[1:]]; a = a if len(a) == 4 else a + [a[-1]]
                F.append([x[0] - 1 for x in a]); FT.append([x[1] - 1 for x in a]); G.append(g)
        _store(p, V=np.array(V) * .1, T=np.array(T), F=np.array(F), FT=np.array(FT), G=np.array(G), names=np.array(names))
    return dict(np.load(p))
B = _load_base(); NV = len(B['V']); NAMES = [str(n) for n in B['names']]; NBODY = 13380
FBODY = B['F'][B['G'] == NAMES.index('body')]; TBODY = B['FT'][B['G'] == NAMES.index('body')]
GROUPS = json.load(open(os.path.join(D1, 'mesh_metadata', 'basemesh_vertex_groups.json')))
def group(n): return np.concatenate([np.arange(a, b + 1) for a, b in GROUPS[n]])
CUBE = {n[6:]: group(n) for n in GROUPS if n.startswith('joint-')}

# ---------------------------------------------------------------- morphs
_t = {}
def target(path):
    """Sparse offsets (indices, metres) of one morph target."""
    if path in _t: return _t[path]
    c = os.path.join(CACHE, path.replace('/', '__') + '.npz')
    if not os.path.exists(c):
        p = os.path.join(D1, 'targets', path + '.target.gz')
        if not os.path.exists(p): raise KeyError(path)
        a = [l.split() for l in gzip.open(p, 'rt') if l.strip() and l[0] != '#']; _store(c, i=np.array([int(x[0]) for x in a], int), d=np.array([[float(y) for y in x[1:4]] for x in a], float).reshape(-1, 3) * .1)
    z = np.load(c); _t[path] = (z['i'], z['d']); return _t[path]
def exists(path): return os.path.exists(os.path.join(D1, 'targets', path + '.target.gz'))
def _tri(v, lo, mid, hi):
    """Weights of the low, middle and high variants of a 0..1 slider with its neutral at one half."""
    return {k: w for k, w in ((lo, max(0, 1 - 2 * v)), (hi, max(0, 2 * v - 1)), (mid, 1 - abs(2 * v - 1))) if w > 1e-6}
def morph(gender=1., age=30, muscle=.5, weight=.5, height=.5, prop=.7, race=(0, 0, 1), cup=.5, firm=.5, detail={}, **_):
    """Body of a given sex (0 female..1 male), age in years, build and ancestry (african, asian, caucasian). `detail` maps slider names to -1..1."""
    V = B['V'].copy()
    def add(path, w):
        if abs(w) > 1e-6 and exists(path): i, d = target(path); V[i] += d * w
    gs = {k: w for k, w in (('female', 1 - gender), ('male', gender)) if w > 1e-6}; a = .5 + (age - 25) / 130 if age > 25 else (age - 10) / 48 + .1875; ag = {'young': 1 - max(0, 2 * a - 1), 'old': max(0, 2 * a - 1)} if a >= .5 else {'young': min(1, (a - .1875) * 3.2), 'child': 1 - min(1, (a - .1875) * 3.2)}
    mu, we, he, pr = _tri(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle'), _tri(weight, 'minweight', 'averageweight', 'maxweight'), _tri(height, 'minheight', '', 'maxheight'), _tri(prop, 'uncommonproportions', '', 'idealproportions'); cu, fi = _tri(cup, 'mincup', 'averagecup', 'maxcup'), _tri(firm, 'minfirmness', 'averagefirmness', 'maxfirmness'); rs = sum(race)
    for g, w1 in gs.items():
        for y, w2 in ag.items():
            if w2 < 1e-6: continue
            for r, w in zip(('african', 'asian', 'caucasian'), race): add(f'macrodetails/{r}-{g}-{y}', w / rs * w1 * w2)
            for m, w3 in mu.items():
                for q, w4 in we.items():
                    w = w1 * w2 * w3 * w4; add(f'macrodetails/universal-{g}-{y}-{m}-{q}', w)
                    for h, w5 in he.items():
                        if h: add(f'macrodetails/height/{g}-{y}-{m}-{q}-{h}', w * w5)
                    for p, w5 in pr.items():
                        if p: add(f'macrodetails/proportions/{g}-{y}-{m}-{q}-{p}', w * w5)
                    if g == 'female':
                        for c, w5 in cu.items():
                            for f, w6 in fi.items(): add(f'breast/female-{y}-{m}-{q}-{c}-{f}', w * w5 * w6)
    for n, w in detail.items():
        for p, k in resolve(n, w): add(p, k)
    return V
def stature(V): return float(np.ptp(V[:NBODY, 1]))
def person(tall=None, **b):
    """Body with a given height in metres (barefoot): finds the height slider that gives it."""
    if tall is None: return morph(**b)
    x0, x1 = .3, .7; y0, y1 = (stature(morph(height=x, **b)) for x in (x0, x1)); x = .5
    for _ in range(3):
        x = float(np.clip(x0 + (tall - y0) / (y1 - y0) * (x1 - x0), .02, .98)); V = morph(height=x, **b); y = stature(V)
        if abs(y - tall) < .002: break
        if y < tall: x0, y0 = x, y
        else: x1, y1 = x, y
    return V
_PAIR = [('decr', 'incr'), ('down', 'up'), ('in', 'out'), ('backward', 'forward'), ('concave', 'convex'), ('compress', 'uncompress'), ('point-down', 'point-up'), ('l', 'r')]
def resolve(name, w):
    """'nose/nose-hump' with +.4 means the 'incr' target at .4, with -.4 the 'decr' one; 'eyes/eye-scale' moves both sides."""
    d, n = name.split('/'); out = []
    for s in ([''] if exists(f'{d}/{n}') or any(exists(f'{d}/{n}-{q}') for p in _PAIR for q in p) else ['l-', 'r-']):
        if exists(f'{d}/{s}{n}'): out.append((f'{d}/{s}{n}', w)); continue
        for a, b in _PAIR:
            if exists(f'{d}/{s}{n}-{b}') or exists(f'{d}/{s}{n}-{a}'): out.append((f'{d}/{s}{n}-{b if w > 0 else a}', abs(w))); break
        else: raise KeyError(name)
    return out

# ---------------------------------------------------------------- skeleton
BONES = 'hips spine chest neck head jaw lids browL clavL armL foreL handL fingL fin2L thumbL clavR armR foreR handR fingR fin2R thumbR thighL shinL footL toeL thighR shinR footR toeR hair eyeL eyeR lipL lipR lipU browR idxL idx2L idxR idx2R twFL twFR twAL twAR'.split(); BI = {n: i for i, n in enumerate(BONES)}
PARENT = dict(hips=None, spine='hips', chest='spine', neck='chest', head='neck', jaw='head', lids='head', browL='head', browR='head', hair='head', eyeL='head', eyeR='head', lipL='head', lipR='head', lipU='head')
for s in 'LR': PARENT.update({'clav' + s: 'chest', 'arm' + s: 'clav' + s, 'fore' + s: 'arm' + s, 'hand' + s: 'fore' + s, 'fing' + s: 'hand' + s, 'fin2' + s: 'fing' + s, 'thumb' + s: 'hand' + s, 'idx' + s: 'hand' + s, 'idx2' + s: 'idx' + s, 'thigh' + s: 'hips', 'shin' + s: 'thigh' + s, 'foot' + s: 'shin' + s, 'toe' + s: 'foot' + s, 'twF' + s: 'fore' + s, 'twA' + s: 'clav' + s})
def cube(V, n): return V[CUBE[n]].mean(0)
def _mhw():
    """Weights of the 163-bone rig, folded into named segments that this game or the posing step needs."""
    p = os.path.join(CACHE, 'weights.npz')
    if not os.path.exists(p):
        W = json.load(open(os.path.join(D1, 'rigs', 'standard', 'weights.default.json')))['weights']; seg = {}
        def put(n, src):
            a = seg.setdefault(n, np.zeros(NV))
            for i, w in W.get(src, []): a[int(i)] += w
        for b in W:
            s = b[-1] if b[-2:] in ('.L', '.R') else ''; q = b[:-2] if s else b; m = re.match(r'finger(\d)-(\d)', q)
            if m: n = f'f{m[1]}{m[2]}' + s
            else: n = {'root': 'hips', 'pelvis': 'hips', 'spine05': 'hips', 'spine04': 'spine', 'spine03': 'spine', 'spine02': 'chest', 'spine01': 'chest', 'breast': 'chest', 'neck01': 'neck', 'neck02': 'neck', 'neck03': 'head', 'clavicle': 'clav' + s, 'shoulder01': 'clav' + s, 'upperarm01': 'twA' + s, 'upperarm02': 'arm' + s, 'lowerarm01': 'fore' + s, 'lowerarm02': 'twF' + s, 'wrist': 'hand' + s, 'upperleg01': 'thigh' + s, 'upperleg02': 'thigh' + s, 'lowerleg01': 'shin' + s, 'lowerleg02': 'shin' + s, 'foot': 'foot' + s, 'eye': 'eye' + s, 'jaw': 'jaw', 'oris05': 'jaw', 'oris07': 'jaw', 'oris06': 'jaw', 'special04': 'jaw', 'oculi01': 'brow' + s, 'oculi02': 'brow' + s}.get(q) or ('hand' + s if q.startswith('metacarpal') else 'toe' + s if q.startswith('toe') else 'jaw' if q.startswith('tongue') else 'head')
            put(n, b)
        names = sorted(seg); A = np.array([seg[n] for n in names]).T; A /= np.maximum(A.sum(1, keepdims=True), 1e-9); _store(p, names=np.array(names), W=A)
    z = np.load(p); return {str(n): z['W'][:, i] for i, n in enumerate(z['names'])}
MHW = _mhw()

# ---------------------------------------------------------------- rotations
def rot_between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def axis_rot(ax, t):
    ax = np.asarray(ax, float) / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def quat(R):
    w = np.sqrt(max(0, 1 + R[0, 0] + R[1, 1] + R[2, 2])) / 2; x = np.sqrt(max(0, 1 + R[0, 0] - R[1, 1] - R[2, 2])) / 2; y = np.sqrt(max(0, 1 - R[0, 0] + R[1, 1] - R[2, 2])) / 2; z = np.sqrt(max(0, 1 - R[0, 0] - R[1, 1] + R[2, 2])) / 2; return np.array([w, np.copysign(x, R[2, 1] - R[1, 2]), np.copysign(y, R[0, 2] - R[2, 0]), np.copysign(z, R[1, 0] - R[0, 1])])
def qmul(a, b): w, x, y, z = a.T; W, X, Y, Z = b.T; return np.stack([w * W - x * X - y * Y - z * Z, w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W], -1)
def dqs(P, W, M):
    """Dual-quaternion skinning: keeps the volume of elbows and wrists. M is a list of (R, t)."""
    q = np.array([quat(R) for R, _ in M]); d = np.array([.5 * qmul(np.r_[0, t][None], q[i][None])[0] for i, (_, t) in enumerate(M)]); ref = q[np.argmax(W, 1)]; sg = np.sign(np.einsum('ik,jk->ij', ref, q)); sg[sg == 0] = 1; w = W * sg
    r = w @ q; e = w @ d; n = np.linalg.norm(r, axis=1, keepdims=True); r /= n; e /= n; v = r[:, 1:]; c = np.cross(v, np.cross(v, P) + r[:, :1] * P); t = 2 * (r[:, :1] * e[:, 1:] - e[:, :1] * v + np.cross(v, e[:, 1:])); return P + 2 * c + t

# ---------------------------------------------------------------- garments
_c = {}
def garment(path):
    """MakeHuman clothes, hair, lashes...: topology, uv, binding to the base mesh, list of body vertices they hide."""
    if path in _c: return _c[path]
    p = os.path.join(D2, path); z = np.load(p + '.npz', allow_pickle=True); f = z['fvert'].astype(int); ft = z['fuvs'].astype(int); idx, w, off, scale, hide, mode = [], [], [], {}, [], ''
    for l in open(p + '.mhclo'):
        q = l.split()
        if not q or q[0][0] == '#': continue
        if q[0] in ('verts', 'weights', 'delete_verts'): mode = q[0]; continue
        if re.match(r'^[xyz]_scale$', q[0]): scale['xyz'.index(q[0][0])] = (int(q[1]), int(q[2]), float(q[3])); continue
        if mode == 'verts' and re.match(r'^\d+$', q[0]):
            if len(q) == 1: idx.append([int(q[0])] * 3); w.append([1, 0, 0]); off.append([0, 0, 0])
            else: a = [float(x) for x in q[3:9]] + [0, 0, 0]; idx.append([int(x) for x in q[:3]]); w.append(a[:3]); off.append(a[3:6])
        elif mode == 'delete_verts':
            t = [x for x in q]; i = 0
            while i < len(t):
                if i + 2 < len(t) and t[i + 1] == '-': hide += range(int(t[i]), int(t[i + 2]) + 1); i += 3
                else: hide.append(int(t[i])); i += 1
    n = len(z['coord']); idx = np.array(idx[:n]); assert len(idx) == n, (path, len(idx), n)
    nf = z['nfaces'] if 'nfaces' in z.files else None; _c[path] = dict(path=path, F=f, FT=ft, T=z['texco'].astype(float), idx=idx, w=np.array(w[:n]), off=np.array(off[:n]) * .1, scale=scale, hide=np.array(sorted(set(hide)), int), coord=z['coord'] * .1); return _c[path]
def _cc(F, n, smooth=True):
    """Catmull-Clark subdivision of quads as a sparse matrix (new vertices from old ones) and the new faces; open borders stay in place."""
    from scipy.sparse import csr_matrix, diags
    m = len(F); E = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); U, inv, cnt = np.unique(E, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(m, 4); e = len(U); r = np.arange(m).repeat(4); C = csr_matrix((np.full(m * 4, .25), (r, F.ravel())), (m, n)); ends = csr_matrix((np.full(e * 2, .5), (np.arange(e).repeat(2), U.ravel())), (e, n))
    if smooth:
        inner = cnt == 2; EF = csr_matrix((np.ones(m * 4), (inv.ravel(), r)), (e, m)); M = diags(np.where(inner, .5, 1.)) @ ends + diags(np.where(inner, .25, 0.)) @ EF @ C
        val = np.bincount(U.ravel(), minlength=n); bord = cnt == 1; bv = np.bincount(U[bord].ravel(), minlength=n); VE = csr_matrix((np.ones(e * 2), (U.ravel(), np.arange(e).repeat(2))), (n, e)); VF = csr_matrix((np.ones(m * 4), (F.ravel(), r)), (n, m)); k = np.maximum(val, 1).astype(float); nf = np.maximum(np.bincount(F.ravel(), minlength=n), 1); I = diags(np.ones(n)); free = (bv == 0) & (val > 0); edge = (bv == 2) & (val > 2) | (bv == 2) & (val == 2) & False
        S = diags(np.where(free, 1 / k / nf, 0.)) @ VF @ C + diags(np.where(free, 2 / k / k, 0.)) @ VE @ ends + diags(np.where(free, (k - 3) / k, 0.)) @ I + diags(np.where(edge, .75, np.where(free, 0., 1.))) @ I + diags(np.where(edge, .125, 0.)) @ VE @ diags(bord.astype(float)) @ ends * 2 - diags(np.where(edge, .25, 0.)) @ I
    else: M, S = ends, diags(np.ones(n))
    from scipy.sparse import vstack
    a, b, c, d = F.T; x = inv + n; o = np.arange(m) + n + e; G = np.stack([np.stack([a, x[:, 0], o, x[:, 3]], 1), np.stack([x[:, 0], b, x[:, 1], o], 1), np.stack([o, x[:, 1], c, x[:, 2]], 1), np.stack([x[:, 3], o, x[:, 2], d], 1)], 1).reshape(-1, 4); return vstack([S, M, C]).tocsr(), G
def refine(path):
    """The garment with every quad split into four and its creases rounded: outlines stop looking cut with a knife."""
    k = path + '#2'
    if k not in _c: g = garment(path); S, F = _cc(g['F'], len(g['idx'])); Q, FT = _cc(g['FT'], len(g['T']), False); _c[k] = dict(g, F=F, FT=FT, T=Q @ g['T'], S=S, old=g)
    return _c[k]
def fit(g, V):
    if 'S' in g: return g['S'] @ fit(g['old'], V)
    s = np.array([abs(V[g['scale'][k][0], k] - V[g['scale'][k][1], k]) / (g['scale'][k][2] * .1) if k in g['scale'] else 1. for k in range(3)]); return np.einsum('ij,ijk->ik', g['w'], V[g['idx']]) + g['off'] * s
def carry(g, A):
    """Interpolates per-vertex data of the base mesh (weights) onto a garment."""
    if 'S' in g: return g['S'] @ carry(g['old'], A)
    a = np.einsum('ij,ijk->ik', np.maximum(g['w'], 0), A[g['idx']]); return a / np.maximum(a.sum(1, keepdims=True), 1e-9)
