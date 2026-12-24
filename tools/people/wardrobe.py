"""Everything a character can be made of: skins, faces, clothes, hair and small parts, with the texture treatment of each."""
import os
import numpy as np
from scipy import ndimage as ndi
import mh, atlas
from atlas import Piece, lin, enc, load, lum, comps, raster, tris, hexc, resize

SKIN, HAIR, TOP, BOTTOM, SHOES, ACC, EYE, PROP, LASH = 10, 11, 12, 13, 14, 15, 16, 17, 31
Vm = mh.morph(gender=1, age=30); Vf = mh.morph(gender=0, age=30)
A = atlas.Atlas(); PARTS = {}

def blur(a, s): return ndi.gaussian_filter(a, (s, s) + (0,) * (a.ndim - 2), mode='nearest')
def mblur(a, m, s):
    """Blur that ignores what lies outside the mask."""
    w = blur(m.astype(np.float32), s); b = blur(a * (m if a.ndim == 2 else m[..., None]), s); return b / np.maximum(w if a.ndim == 2 else w[..., None], 1e-4)
def bump(h, k): gx = ndi.sobel(h, 1) / 8; gy = ndi.sobel(h, 0) / 8; n = np.stack([-gx * k, gy * k], -1); return n / np.sqrt(1 + (n ** 2).sum(-1, keepdims=True)) # x right, y up
def nmap(path, k=1., size=2048): n = load(path, size) * 2 - 1; l = np.sqrt((n ** 2).sum(-1, keepdims=True)); return (n / np.maximum(l, .2))[..., :2] * k
def rnd(seed): return np.random.default_rng(seed)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Part:
    """One mesh piece bound to the base body: which faces, how they are shaded, which body vertices they cover."""
    def __init__(s, name, g, f, piece, kind, rough=.8, group='cloth', metal=0., T=None, hide=True, tint=(1, 1, 1), trim=None): s.trim = trim; s.name = name; s.g = g; s.f = f; s.piece = piece; s.kind = kind; s.rough = rough; s.group = group; s.metal = metal; s.T = g['T'] if T is None else T; s.hide = hide; s.tint = tint
def geo_parts(g):
    """Face lists of the connected parts of a garment, largest first."""
    c = comps(g['F'], g['F'].max() + 1); cf = c[g['F'][:, 0]]; u, n = np.unique(cf, return_counts=True); return [np.nonzero(cf == u[i])[0] for i in np.argsort(-n, kind='stable')]
def covers(g, f, V):
    """Body vertices hidden by these faces only: the garment's own list, split by the nearest part."""
    from scipy.spatial import cKDTree
    P = mh.fit(g, V); mine = np.unique(g['F'][f]); rest = np.setdiff1d(np.unique(g['F']), mine); H = g['hide'][g['hide'] < mh.NBODY]
    if not len(rest) or not len(H): return H
    return H[cKDTree(P[mine]).query(V[H])[0] <= cKDTree(P[rest]).query(V[H])[0]]
def wear(name, path, pick, dens, make, kind, V=None, rough=.8, src=2048, piece=None, group='cloth', mirror=(), T=None, hide=True, metal=0., tint=(1, 1, 1), whole=False, fine=False, trim=None, islands=None):
    """Registers a garment part and its texture piece. `pick` selects connected parts by index (largest first)."""
    g = mh.refine(path) if fine else mh.garment(path); G = geo_parts(g); f = np.concatenate([G[i] for i in pick]) if pick is not None else np.arange(len(g['F'])); t = g['T'] if T is None else T
    if islands is not None: c = comps(g['FT'], len(t)); q = c[g['FT'][f, 0]]; u = np.unique(q); f = f[np.isin(q, u[np.asarray(islands)])] if not callable(islands) else f[islands(q)]
    q = mh.fit(g, Vm if V is None else V); d = trim(q, Vm if V is None else V)[0] if trim else None
    if trim: f = f[(d[g['F'][f]] > -.014).any(1)] # a little more than needed: every body is cut at its own line
    if piece is None: piece = name; A.add(Piece(name, g['F'][f], g['FT'][f], t, q, dens, make, src, mirror, whole)); A.p[name].cutd = d
    PARTS[name] = Part(name, g, f, piece, kind, rough, group, metal, t, hide, tint, trim); return PARTS[name]

# ---------------------------------------------------------------- cloth
def cloth(path, tint=True, flat=1., ao=.85, relief=1., sat=1., gain=1., skip=(), post=None, src=2048):
    """Cloth from a photographed suit. Tinted cloth is stored relative to its mean colour, so one garment serves every dye."""
    d = f'clothes/{path}/{path}'
    def make(p):
        a = lin(load(d + '_diffuse.png', src)); I = p.ids(); m = I >= 0
        for i in skip: m &= I != i
        c = a / np.maximum(np.median(a[m], 0), 1e-4) if tint else a
        if flat != 1 or sat != 1: l = lum(c)[..., None]; c = l ** flat + (c - l) * sat * flat
        r = dict(rgb=c * (.5 * gain if tint else 1), mask=np.full(I.shape, float(tint), np.float32)); q = d + '_normal.png'
        if os.path.exists(os.path.join(mh.D2, q)): r['n'] = nmap(q, relief, src)
        q = d + '_ao.png'
        if os.path.exists(os.path.join(mh.D2, q)): o = lum(load(q, src)); r['ao'] = np.clip(o / np.percentile(o[m], 90), 0, 1) ** ao
        if post: post(p, r, I)
        r['rgb'] = enc(r['rgb']); return r
    return make

# ---------------------------------------------------------------- skin
FB, TB = mh.FBODY, mh.TBODY; _u = mh.B['T']; _c = comps(TB, len(_u)); _cf = _c[TB[:, 0]]
def _where(x0, x1, y0, y1): c = _u[TB].mean(1); o = [k for k in np.unique(_cf) if (lambda q: q[0] >= x0 and q[1] <= x1 and q[2] >= y0 and q[3] <= y1)((*(lambda t: (t[:, 0].min(), t[:, 0].max()))(_u[TB[_cf == k]].reshape(-1, 2)), *(lambda t: (t[:, 1].min(), t[:, 1].max()))(_u[TB[_cf == k]].reshape(-1, 2))))]; return np.nonzero(np.isin(_cf, o))[0]
BODYF = dict(head=_where(.63, 1, .14, .83), body=_where(0, .76, .13, .98), hand=_where(.35, .77, 0, .2), foot=_where(0, .37, 0, .18), mouth=_where(.75, .93, 0, .14)); _eye = _where(0, .16, .54, .64); BODYF['body'] = np.setdiff1d(BODYF['body'], _eye); BODYF['socket'] = _eye
_seam = np.intersect1d(np.unique(FB[BODYF['head']]), np.unique(FB[BODYF['body']]))
def seam_dist(V=Vm):
    from scipy.spatial import cKDTree
    return cKDTree(V[_seam]).query(V[:mh.NBODY])[0]
SDIST = seam_dist()
def _sample(img, vals=None):
    """Mean texture value at every body vertex (vertices on a seam have several texture positions)."""
    S = img.shape[0]; uv = _u * [S, -S] + [-.5, S - .5]; c = np.stack([ndi.map_coordinates(img[..., k], [uv[:, 1], uv[:, 0]], order=1, mode='nearest') for k in range(3)], 1); o = np.zeros((mh.NBODY, 3)); n = np.zeros(mh.NBODY); np.add.at(o, FB.ravel(), c[TB.ravel()]); np.add.at(n, FB.ravel(), 1); return o / np.maximum(n, 1)[:, None]
_near = None
def _smooth(v, r=.06):
    """Average over the surface around every vertex, independent of how dense the mesh is there."""
    global _near
    P = Vf[:mh.NBODY]
    if _near is None:
        from scipy.spatial import cKDTree
        out = np.setdiff1d(np.unique(np.concatenate([FB[BODYF[q]].ravel() for q in ('head', 'body', 'hand', 'foot')])), np.unique(np.concatenate([FB[BODYF[q]].ravel() for q in ('mouth', 'socket')]))) # not the inside of the mouth
        k = np.unique(np.floor(P[out] / .01).astype(int), axis=0, return_inverse=True)[1].ravel(); n = np.bincount(k); c = np.stack([np.bincount(k, P[out, i]) / n for i in range(3)], 1); d, i = cKDTree(c).query(P, 260, workers=-1); w = np.exp(-(d / r) ** 2); _near = out, k, n, i, w / w.sum(1, keepdims=True)
    out, k, n, i, w = _near; c = np.stack([np.bincount(k, v[out, j]) / n for j in range(v.shape[1])], 1); return (c[i] * w[..., None]).sum(1)
_ref = {}
def skin_ref(src):
    """Tone of a skin and its slow changes of light over the body, which come from the photographs and not from the person."""
    if src not in _ref:
        a = lin(load(f'skins/textures/{src}.png')); v = _sample(blur(a, 3)); on = np.unique(np.concatenate([FB[BODYF[k]].ravel() for k in ('head', 'body')])); ref = np.median(v[on], 0); low = _smooth(np.log(np.maximum(v, .004) / ref)); k = low.mean(1, keepdims=True); _ref[src] = ref, np.exp(-(np.clip(k, -.45, .6) * .8 + (low - k) * .75))
    return _ref[src]
def skin_rel(src, p):
    """Skin colour relative to its tone on the texels of a piece."""
    ref, fix = skin_ref(src); return lin(load(f'skins/textures/{src}.png')) / ref * p.pos(fix)[1]
def pores(L, m, k): h = atlas.spread(np.clip(L - mblur(L, m, 7), -.25, .25), m); return bump(h, k)
def skin(src, base=None, paint=None, relief=2.2, even=0.):
    """Skin relative to its own tone. `paint(ctx)` may add stubble, make-up or hair; `base` is the body skin the neck must match."""
    def make(p):
        c = skin_rel(src, p); I = p.ids(); m = I >= 0; L = lum(c); acc = np.zeros(I.shape, np.float32); gloss = None
        if base and base != src: k = p.pos(np.stack([SDIST[:, None]] * 1, 1)[:, :, 0])[1][..., 0]; w = step(.012, .055, k)[..., None]; b = skin_rel(base, p); c = b + (c - b) * w
        c = np.where(m[..., None], np.nan_to_num(c, nan=1., posinf=1.), 1.); n = pores(lum(c), m, relief)
        if even: # blotches lose their colour, lips and lids keep theirs
            L = np.maximum(lum(c), 1e-3)[..., None]; q = c / L; s = np.stack([mblur(q[..., i], m, 30) for i in range(3)], -1); red = q[..., 0] / np.maximum(q[..., 1], .05) / np.maximum(s[..., 0] / np.maximum(s[..., 1], .05), .05); k = blur(even * step(1.42, 1.16, blur(red, 2)), 3)[..., None]; c = L * (q * (1 - k) + s * k)
        r = dict(rgb=np.clip(c, 0, 2.1), acc=acc, n=n, p=p, m=m)
        if paint: paint(r)
        r['rgb'] = enc(np.clip(r['rgb'], 0, 2) * .5); return r
    return make
def under_hair(name, V):
    """How much every body vertex is covered by strands: hair seen from the scalp along the normal."""
    import bpy; from mathutils import Vector; from mathutils.bvhtree import BVHTree
    import build
    p = PARTS[name]; g = p.g; P = mh.fit(g, V); T = tris(g['F'][p.f]); t = tris(g['FT'][p.f]); m = A.p[p.piece].make(A.p[p.piece])['mask']; S = m.shape[0]; B = V[:mh.NBODY]; N = build.normals(B, FB); tree = BVHTree.FromPolygons(P.tolist(), T.tolist()); o = np.zeros(mh.NBODY); hv = np.unique(FB[BODYF['head']])
    for i in hv:
        for k in (1, -1):
            h = tree.ray_cast(Vector(B[i]), Vector(N[i] * k), .03 if k > 0 else .006)
            if h[0] is None: continue
            q = T[h[2]]; a, b, c = P[q]; n = np.cross(b - a, c - a); A2 = n @ n; x = np.array(h[0]); w = np.array([np.cross(b - x, c - x) @ n, np.cross(c - x, a - x) @ n, np.cross(a - x, b - x) @ n]) / max(A2, 1e-18); u, v = w @ p.T[t[h[2]]]; o[i] = max(o[i], m[int(np.clip((1 - v) * S, 0, S - 1)), int(np.clip(u * S, 0, S - 1))])
    # a lone vertex under a stray strand would show as a spot on the forehead: keep only what its neighbours share
    f = FB[BODYF['head']]; E = np.concatenate([np.stack([f, np.roll(f, -1, 1)], -1).reshape(-1, 2), np.stack([np.roll(f, -1, 1), f], -1).reshape(-1, 2)]); a = o.copy(); np.minimum.at(a, E[:, 0], o[E[:, 1]]); b = a.copy(); np.maximum.at(b, E[:, 0], a[E[:, 1]]); return np.minimum(o, b)
def scalp(name, V, dark=.55, soft=(.12, .8)):
    """Paints the head under a hairstyle in the colour of the hair. The edge is made of single short hairs that run back from the face, so the hairline is never a cut."""
    def paint(r):
        from paint import strokes, _lay
        p = r['p']; I, k = p.pos(under_hair(name, V)[:, None]); k = mblur(k[..., 0], I >= 0, 6); s = ndi.gaussian_filter(rnd(5).random(k.shape).astype(np.float32), (5., .8)); s = (s - s.mean()) / s.std(); full = step(.50, .92, k + s * .06); e = (mh.cube(V, 'l-eye') + mh.cube(V, 'r-eye')) / 2
        al, t = strokes(p, step(.03, .55, k) * (1 - .8 * full), lambda X: np.stack([np.sign(X[:, 0]) * .25, .35 + 6 * np.clip(X[:, 1] - e[1], 0, .09), -np.ones(len(X))], 1), 170, .0060, .7, 41, .30, 3)
        a = np.clip(1 - (1 - al * step(.0, .5, k) ** .6 * .8) * (1 - step(.15, .75, k) * .45), 0, 1) * step(.01, .08, k); _lay(r, a, dark * 1.25 * t, .05); q = dark * (1 + .12 * s); r['rgb'] = r['rgb'] * (1 - full[..., None]) + (q * full)[..., None]; r['acc'] = np.maximum(r['acc'], full)
    return paint
JERSEY = 18
def molde(n):
    """Where every texture vertex of a shirt lies on its panel, as cloth is cut: (across, down, panel) in 0..1 for front, back and the two sleeves. The game paints the panels and reads them back through the vertex colour."""
    p = PARTS[n]; q = A.p[p.piece]; F, FT, T = q.F, q.FT, q.T; c = comps(FT, len(T)); at = np.zeros((len(T), 3)); at[FT.ravel()] = q.P[F.ravel()]; out = np.zeros((len(T), 3)); m = q.src / q.den; top = q.P[np.unique(F), 1].max(); used = np.unique(FT); mid = np.median(q.P[np.unique(F), 2])
    for k in np.unique(c[used]):
        v = used[c[used] == k]; x, y = T[v, 0], T[v, 1]; X = at[v]
        if np.median(np.abs(X[:, 0])) > .19: painel = 2 if np.median(X[:, 0]) > 0 else 3; s = (x - (x.min() + x.max()) / 2) * m; t = (y.max() - y) * m / .30
        else: painel = 0 if X[:, 2].mean() > mid else 1; near = np.abs(X[:, 0]) < .03; s = (x - np.interp(0, *zip(*sorted(zip(X[near, 0], x[near]))))) * m; low = near & (X[:, 1] < top - .15); a, b = np.polyfit(X[low, 1], y[low], 1); t = ((a * top + b - y) * m + .075) / .76 # the cloth over the shoulder is longer than it is high
        flip = -1 if painel == 1 and np.corrcoef(X[:, 0], s)[0, 1] > 0 or painel == 0 and np.corrcoef(X[:, 0], s)[0, 1] < 0 else 1; out[v] = np.stack([np.clip(.5 + flip * s / .64, 0, 1), np.clip(t, 0, 1), np.full(len(v), painel * 64 / 255)], 1)
    return out
def chain(*f): return lambda r: [q(r) for q in f if q] and None
def _split():
    """The front of the head gets its own, sharper texture; ears, scalp and nape share a coarser one."""
    f = BODYF['head']; e = (mh.cube(Vf, 'l-eye') + mh.cube(Vf, 'r-eye')) / 2; c = Vf[FB[f]].mean(1) - e; on = (c[:, 2] > -.052 + .25 * np.clip(-c[:, 1] - .06, 0, 1)) & (c[:, 1] > -.112) & (c[:, 1] < .088); BODYF['face'], BODYF['skull'] = f[on], f[~on]
_split()
def body_piece(name, part, src, dens, base=None, paint=None, V=Vm, mirror=(), relief=2.2, even=0.): f = BODYF[part]; A.add(Piece(name, FB[f], TB[f], _u, V[:mh.NBODY], dens, skin(src, base, paint, relief, even), 2048, mirror))
SKF, SKM = 'young_lightskinned_female_diffuse2', 'young_lightskinned_male_diffuse2'
for s, src, V in (('F', SKF, Vf), ('M', SKM, Vm)): body_piece('body' + s, 'body', src, .42, V=V); body_piece('hand' + s, 'hand', src, .8, V=V, mirror=[(0, 1)]); body_piece('foot' + s, 'foot', src, .4, V=V, mirror=[(0, 1)])
body_piece('mouth', 'mouth', SKM, .3, relief=2.); body_piece('socket', 'socket', SKM, .3, relief=2.)

# ---------------------------------------------------------------- small parts: eyes, lashes, brows, teeth
def alpha_tex(path, size, tone=None):
    """Strands with opacity: colour relative to its mean where tinted."""
    def make(p):
        a = load(path, size, 'RGBA'); al = a[..., 3] * ndi.binary_dilation(p.ids() >= 0, iterations=2); c = lin(a[..., :3]); w = al > .3; c = lum(c)[..., None] * np.ones(3)
        if tone is None: k = np.median(lum(c)[w]); c = np.clip(c / max(k, 1e-4), .25, 2) * .5
        else: c = np.ones_like(c) * lin(hexc(tone))
        far = ndi.distance_transform_edt(~w, return_distances=False, return_indices=True); c = c[far[0], far[1]]; return dict(rgb=enc(c), mask=al, acc=np.ones_like(al), cut=True)
    return make
def _eye_make(p):
    a = lin(load('eyes/materials/grey_eye.png', 1024)); S = 1024; y, x = np.mgrid[0:S, 0:S] + .5; r = np.hypot(x - .7075 * S, y - (1 - .7030) * S) / S; iris = step(.1165, .1135, r); L = lum(a); k = np.median(L[(r > .05) & (r < .1)]); c = a * (1 - iris[..., None]) * 1.16 + iris[..., None] * np.clip(L / k, 0, 2)[..., None] * .5; c *= (1 - .55 * np.exp(-((r - .1145) / .006) ** 2))[..., None]; c[r < .031] = .004
    return dict(rgb=enc(c), mask=iris.astype(np.float32))
def _eyes():
    g = mh.garment('eyes/high-poly/high-poly'); G = geo_parts(g); big = [f for f in G if len(f) == 265]; T = g['T'].copy(); i = [np.unique(g['FT'][f]) for f in big]; lo = [T[k].min(0) for k in i]; left = i[0] if lo[0][0] < lo[1][0] else i[1]; T[left] += [.4157, .4129]; f = np.concatenate(big); A.add(Piece('eye', g['F'][f], g['FT'][f], T, mh.fit(g, Vm), .3, _eye_make, 1024, whole=True)); PARTS['eye'] = Part('eye', g, f, 'eye', EYE, .06, 'eye', 0, T)
_eyes()
wear('lash', 'eyelashes/eyelashes02/eyelashes02', None, 1., alpha_tex('eyelashes/eyelashes02/eyelashes02.png', 512, 0x140d0a), LASH, rough=.7, src=512, group='lash'); wear('lashm', 'eyelashes/eyelashes01/eyelashes01', None, 1., alpha_tex('eyelashes/eyelashes01/eyelashes01.png', 512, 0x140d0a), LASH, rough=.7, src=512, group='lash')
for i in range(1, 13): wear(f'brow{i}', f'eyebrows/eyebrow{i:03d}/eyebrow{i:03d}', None, 1., alpha_tex(f'eyebrows/eyebrow{i:03d}/eyebrow{i:03d}.png', 512), HAIR, rough=.7, src=512, group='lash')

# ---------------------------------------------------------------- hair
def hair(name, path, dens, src=2048, rough=.46, contrast=1., strands=0.): f = os.path.basename(path); q = 'afro' if f == 'afro01' else f; wear(name, f'hair/{f}/{f}', None, dens, hair_tex(f'hair/{f}/{q}_diffuse.png', src, contrast, strands), HAIR, rough=rough, src=src, group='hair', hide=False, whole=True)
def hair_tex(path, size, contrast, strands=0.):
    def make(p):
        a = load(path, size, 'RGBA'); on = p.ids() >= 0; al = a[..., 3] * ndi.binary_dilation(on, iterations=2); L = lum(lin(a[..., :3])); m = (al > .35) & on; L = np.log(np.maximum(L, 1e-4) + (.004 if strands else 0)); lo = mblur(L, m, size / 40); h = L - lo; s = ndi.gaussian_filter(rnd(7).random(L.shape).astype(np.float32), (size / 14, .8)) if strands else None; h = h * .8 + strands * (s - s.mean()) / s.std() if strands else h; v = np.exp((h * contrast + (lo - np.median(lo[m])) * .5)); v = np.clip(v, .12, 2.); d = ndi.distance_transform_edt(~m, return_distances=False, return_indices=True); v = v[d[0], d[1]]; g = blur(np.where(m, h, 0), 1.); gx, gy = ndi.sobel(g, 1), ndi.sobel(g, 0); w = blur(m.astype(np.float32), 9) + 1e-4; q = lambda a: blur(a * m, 9) / w; xx, yy, xy = q(gx * gx), q(gy * gy), q(gx * gy); t = np.arctan2(2 * xy, xx - yy) + np.pi; rgb = np.stack([v * .5, .5 + .46 * np.cos(t), .5 + .46 * np.sin(t)], -1); rgb = rgb[d[0], d[1]]; return dict(rgb=enc(rgb), mask=al, n=bump(np.clip(h, -1, 1), 1.1), acc=np.full(L.shape, .25, np.float32), cut=True, strand=True)
    return make
for n, d in (('ponytail01', .40), ('short01', .34), ('short02', .40), ('short03', .34), ('short04', .34), ('bob01', .34), ('bob02', .34)): hair(n, n, d)
hair('long01', 'long01', .32, strands=.26)
def _updo():
    """The combed-back hair of the ponytail without its tail: goes with a bun."""
    g = mh.garment('hair/ponytail01/ponytail01'); P = mh.fit(g, Vf); e = mh.cube(Vf, 'l-eye'); keep = []
    for i, f in enumerate(geo_parts(g)):
        q = P[np.unique(g['F'][f])] - [0, e[1], 0]
        if q[:, 1].min() > -.115 and q[:, 2].max() > -.02: keep.append(i)
    wear('coque', 'hair/ponytail01/ponytail01', keep, 0, None, HAIR, rough=.46, piece='ponytail01', group='hair', hide=False)
_updo()
