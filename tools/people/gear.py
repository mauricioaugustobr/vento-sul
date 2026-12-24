"""Hats, helmets, glasses, vests, skirts, sandals, beards and the other small things people carry. All of them are built around
the head and body they belong to, so that they fit every face and build. Units: metres in the rest pose of the game."""
import numpy as np
from scipy import ndimage as ndi
import mh, pose, atlas, wardrobe as W
from atlas import Piece, enc, lin, hexc, tris
from pose import BI, BONES, unit
from wardrobe import A, BODYF, FB, TB, SKIN, HAIR, TOP, BOTTOM, SHOES, ACC, PROP, step

NB = len(BONES); FRONT = np.array([0, 0, 1.]); UP = np.array([0, 1., 0])
def bvh(P, T):
    import bpy; from mathutils.bvhtree import BVHTree
    return BVHTree.FromPolygons(np.asarray(P).tolist(), (tris(T) if T.shape[1] == 4 else T).tolist())
def cast(tree, o, d, far=2.):
    from mathutils import Vector
    h = tree.ray_cast(Vector(o), Vector(d), far); return (None, None) if h[0] is None else (np.array(h[0]), np.array(h[1]))
def outer(tree, o, d, lim=.26, gap=.07):
    """Outermost layer of clothes seen from the inside: arms and hands beside the body do not count."""
    from mathutils import Vector
    o, d = np.asarray(o, float), np.asarray(d, float); t = 0.; best = (None, None)
    for _ in range(24):
        h = tree.ray_cast(Vector(o + d * t), Vector(d), lim - t if best[0] is None else min(gap, lim - t))
        if h[0] is None: break
        t += h[3] + 1e-4; n = np.array(h[1]); best = (np.array(h[0]), n if n @ d > 0 else -n)
        if t >= lim: break
    return best
def grid(n, m, cu=False, cv=False, flip=False):
    """Quads of an n x m vertex grid; cu/cv close it along the first/second index."""
    i, j = np.meshgrid(np.arange(n if cu else n - 1), np.arange(m if cv else m - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); a, b = (i + 1) % n, (j + 1) % m; F = np.stack([i * m + j, a * m + j, a * m + b, i * m + b], 1); return F[:, ::-1] if flip else F
def outward(P, F, c):
    """Turns the faces so that they look away from a point."""
    q = P[F]; n = np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1]); return F if ((q.mean(1) - c) * n).sum() >= 0 else F[:, ::-1]
def rbox(h, r, n=1):
    """Box with rounded edges, half sizes h, centred on the origin."""
    h = np.asarray(h, float); r = min(r, *(h * .98)); s = [np.r_[-h[k], [-h[k] + r * (i + 1) / n for i in range(n)], [h[k] - r * (n - i) / n for i in range(n)], h[k]] for k in range(3)]; P, F, o = [], [], 0; k = len(s[0])
    for ax in range(3):
        for sg in (-1, 1):
            u, v = (ax + 1) % 3, (ax + 2) % 3; p = np.zeros((k, k, 3)); p[..., ax] = sg * h[ax]; p[..., u] = s[u][:, None]; p[..., v] = s[v][None]; P.append(p.reshape(-1, 3)); F.append(grid(k, k, flip=sg < 0) + o); o += k * k
    P = np.concatenate(P); F = np.concatenate(F); _, i, inv = np.unique(np.round(P, 7), axis=0, return_index=True, return_inverse=True); P = P[i]; F = inv.ravel()[F]; q = np.clip(P, -(h - r), h - r); d = P - q; return q + d / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9) * r, F
def frames(C):
    """Moving frame along a polyline that does not twist."""
    t = np.gradient(C, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); a = np.cross(t[0], UP if abs(t[0][1]) < .9 else FRONT); a = unit(a); N = [a]
    for i in range(1, len(C)): v = N[-1] - t[i] * (N[-1] @ t[i]); N.append(unit(v))
    N = np.array(N); return t, N, np.cross(t, N)
def tube(C, r, seg=6, closed=False, cap=True):
    C = np.asarray(C, float); r = np.broadcast_to(np.asarray(r, float), (len(C),)); t, N, B = frames(np.concatenate([C[-1:], C, C[:1]]) if closed else C); N, B = (N[1:-1], B[1:-1]) if closed else (N, B); a = np.arange(seg) / seg * 2 * np.pi; P = C[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * N[:, None] + np.sin(a)[None, :, None] * B[:, None]); F = grid(len(C), seg, closed, True); P = P.reshape(-1, 3)
    if cap and not closed: n = len(P); P = np.concatenate([P, C[:1], C[-1:]]); e = np.arange(seg); f = (e + 1) % seg; k = (len(C) - 1) * seg; F = np.concatenate([F, np.stack([np.full(seg, n), f, e, e], 1), np.stack([np.full(seg, n + 1), k + e, k + f, k + f], 1)])
    q = P[F]; nn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); c = C[np.minimum(F.min(1) // seg, len(C) - 1)]; return P, F if ((q.mean(1) - c) * nn).sum() > 0 else F[:, ::-1]
def loft(R, cap0=False, cap1=False):
    """Skin over closed rings (k, n, 3)."""
    k, n, _ = R.shape; P = R.reshape(-1, 3); F = grid(k, n, False, True)
    if cap0: P = np.concatenate([P, R[0].mean(0, keepdims=True)]); e = np.arange(n); F = np.concatenate([F, np.stack([np.full(n, len(P) - 1), e, (e + 1) % n, (e + 1) % n], 1)])
    if cap1: P = np.concatenate([P, R[-1].mean(0, keepdims=True)]); e = np.arange(n) + (k - 1) * n; f = np.roll(e, -1); F = np.concatenate([F, np.stack([np.full(n, len(P) - 1), f, e, e], 1)])
    return P, outward(P, F, R.reshape(-1, 3).mean(0))

# ---------------------------------------------------------------- textures: plain swatches and the painted caps and helmets
def _flat(v, mask): return lambda p: dict(rgb=np.full((p.src, p.src, 3), v, np.float32), mask=np.full((p.src, p.src), mask, np.float32))
Q1 = np.array([[0, 1, 2, 3]]); U1 = np.array([[0, 0], [1, 0], [1, 1], [0, 1.]])
def swatch(name, make, src=16): A.add(Piece(name, Q1, Q1, U1, np.c_[U1, np.zeros(4)], 1e4, make, src))
swatch('sw_white', _flat(1., 0.)); swatch('sw_mid', _flat(.5, 1.))
def _strands(p): r = np.random.default_rng(4); S = p.src; from scipy import ndimage as ndi; g = ndi.gaussian_filter(r.random((S, S)), (9, .7), mode='wrap'); g = (g - g.mean()) / g.std(); return dict(rgb=np.repeat(np.clip(enc(.21 * np.exp(g * .34)), 0, 1)[..., None], 3, -1).astype(np.float32), mask=np.ones((S, S), np.float32), n=W.bump(g, .35).astype(np.float32))
swatch('sw_hair', _strands, 96)

class Ctx:
    """What a part needs to know about the person that wears it."""
    def __init__(s, m, V, PV, J, R, sex, used, worn): s.m = m; s.V = V; s.PV = PV; s.J = J; s.R = R; s.sex = sex; s.used = used; s.worn = worn; s.eye = J['eyeL'][1]; s.y0 = PV[:mh.NBODY, 1].min(); s._t = {}; s.ww = {}; s.on = None; s.k = (s.eye - s.y0) / 1.6
    def tree(s, what='head'):
        """Head without ears, or the outermost clothes and skin."""
        if what not in s._t:
            if what == 'head': f = FB[BODYF['head']]; s._t[what] = bvh(s.PV[:mh.NBODY], f[~np.isin(f, EARS).any(1)])
            elif what == 'skull': # without the ears, their holes closed
                from scipy.spatial import ConvexHull
                v = np.setdiff1d(np.unique(FB[BODYF['head']]), EARS); q = s.PV[v]; q = q[(q[:, 1] > s.eye - .035) & (q[:, 2] < s.J['eyeL'][2] + .02)]; h = ConvexHull(q); c = q.mean(0); T = h.simplices; n = np.cross(q[T[:, 1]] - q[T[:, 0]], q[T[:, 2]] - q[T[:, 0]]); T = np.where((((q[T].mean(1) - c) * n).sum(1) > 0)[:, None], T, T[:, ::-1]); s._t[what] = bvh(q, T)
            elif what == 'body': s._t[what] = bvh(s.PV[:mh.NBODY], FB[np.concatenate([BODYF[k] for k in ('body', 'head')])])
            else:
                P, T, o = [s.PV[:mh.NBODY]], [tris(FB[BODYF['body']])], mh.NBODY
                for n in what: p, f = s.worn[n]; P.append(p); T.append(tris(f) + o); o += len(p)
                s._t[what] = bvh(np.concatenate(P), np.concatenate(T))
        return s._t[what]
    def rigid(s, n, bone='head'): w = np.zeros((n, NB)); w[:, BI[bone]] = 1; return w
    def near(s, P, k=6, W0=None):
        """Weights of the closest skin, or of the garments in `on` for things that are fixed to them."""
        from scipy.spatial import cKDTree
        if s.on: Q = np.concatenate([s.worn[n][0] for n in s.on]); q0 = np.concatenate([s.ww[n] for n in s.on])
        else: v = np.unique(FB[BODYF['body']]); Q = s.PV[v]; q0 = (pose.W0 if W0 is None else W0)[v]
        d, i = cKDTree(Q).query(P, k); q = 1 / np.maximum(d, 1e-4) ** 2; q /= q.sum(1, keepdims=True); return (q0[i] * q[..., None]).sum(1)
    def put(s, P, F, w, tint=0xffffff, rough=.6, metal=0., kind=PROP, sw=None, group='gear', blocks=True):
        """Adds a plain coloured mesh. Without a kind the colour is absolute, otherwise it multiplies the colour of the slot."""
        sw = sw or ('sw_white' if kind == PROP else 'sw_mid'); s.used[sw] = 1; uv, lay = A.p[sw].map(Q1, U1); c = uv.mean(0, keepdims=True); t = tint if np.ndim(tint) == 2 else tuple(hexc(tint)); w = np.broadcast_to(w, (len(P), NB)) if np.ndim(w) == 1 else w; s.m.add(P, F, np.zeros_like(F), c, lay[:1], w, kind, rough, group, metal, t, blocks)
    def skinned(s, name, P, F, FT, T, w, kind, rough=.7, group='gear', metal=0., tint=(1, 1, 1)): s.used[name] = 1; uv, lay = A.p[name].map(FT, T); s.m.add(P, F, FT, uv, lay, w, kind, rough, group, metal, tint)
def _ears(th):
    o = []
    for q in 'lr': i, d = mh.target(f'ears/{q}-ear-scale-incr'); l = np.linalg.norm(d, axis=1); o.append(i[l > l.max() * th])
    e = np.concatenate(o); return e[e < mh.NBODY]
EARS, EARC = _ears(.22), _ears(.5) # ears with their surroundings, ears alone

# ---------------------------------------------------------------- hats
AZ = np.arange(40) / 40 * 2 * np.pi # 0 = front, a quarter = left
class Hat:
    """Shape shared by everything worn on the head: the rim, how high it goes and how round it is."""
    def __init__(s, c, front=.060, side=.047, back=.032, ease=.009, top=.017, p=(.80, .90), puff=0., lean=0.):
        t = c.tree('skull'); z0 = c.J['head'][2] + .028; s.c = np.array([0, c.eye + .045, z0]); s.top = c.PV[np.unique(FB[BODYF['head']]), 1].max() + top; k = np.cos(AZ); s.y = c.eye + side + np.where(k > 0, (front - side) * k, (side - back) * k); r = []
        for a, y in zip(AZ, s.y): q = cast(t, [np.sin(a) * .3, y, z0 + np.cos(a) * .3], [-np.sin(a), 0, -np.cos(a)])[0]; r.append(.085 if q is None else np.hypot(q[0], q[2] - z0))
        r = np.array(r); f = np.fft.rfft((r + r[-np.arange(40) % 40]) / 2); f[5:] = 0; s.r = np.fft.irfft(f, 40) + ease; s.p = p; s.puff = puff; s.lean = lean; s.eye = c.eye
    def at(s, a, t, off=0.):
        """Point of the crown: azimuth a, t from the rim (0) to the top (1)."""
        a, t = np.broadcast_arrays(np.asarray(a, float), np.asarray(t, float)); q = np.interp(a % (2 * np.pi), np.r_[AZ, 2 * np.pi], np.r_[s.r, s.r[0]]); y = np.interp(a % (2 * np.pi), np.r_[AZ, 2 * np.pi], np.r_[s.y, s.y[0]]); e = t * np.pi / 2; f = np.maximum(np.cos(e), 0) ** s.p[0]; h = np.sin(e) ** s.p[1]; f = f + s.puff * np.sin(np.pi * np.clip(t * 1.25, 0, 1)); R = (q + off) * f; Y = y + (s.top + off - y) * h; return np.stack([np.sin(a) * R, Y, s.c[2] + np.cos(a) * R + s.lean * h], -1)
    def tuck(s, P, gap=.004):
        """Presses hair that would stick out through the crown back under it."""
        d = P - [0, 0, s.c[2]]; a = np.arctan2(d[:, 0], d[:, 2]) % (2 * np.pi); y = np.interp(a, np.r_[AZ, 2 * np.pi], np.r_[s.y, s.y[0]]); R = np.interp(a, np.r_[AZ, 2 * np.pi], np.r_[s.r, s.r[0]]); h = np.clip((P[:, 1] - y) / (s.top - y), 0, 1); f = np.maximum(np.cos(np.arcsin(h ** (1 / s.p[1]))), 0) ** s.p[0]; r = np.hypot(d[:, 0], d[:, 2]); lim = np.maximum(R * f - gap, .0); k = step(-.010, .004, P[:, 1] - y); q = np.where(r > lim, lim / np.maximum(r, 1e-6), 1.); q = 1 + (q - 1) * k; o = P.copy(); o[:, 0] *= q; o[:, 2] = s.c[2] + d[:, 2] * q; o[:, 1] = np.minimum(P[:, 1], s.top - gap * 1.5); return o
def _crown(h, n=36, m=11):
    a = np.arange(n) / n * 2 * np.pi; t = np.linspace(0, 1, m) ** .92; P = h.at(a[None], t[:, None]); P = P.reshape(-1, 3); F = grid(m, n, False, True); F = outward(P, F, h.c); T = np.stack(np.meshgrid(np.arange(n + 1) / n, t * .6, indexing='xy'), -1).reshape(-1, 2); i, j = np.divmod(F, n); FT = i * (n + 1) + j; w = (FT.reshape(-1, 4) % (n + 1)); wrap = w.max(1) - w.min(1) > n / 2; FT[wrap] += np.where(w[wrap] == 0, n, 0); return P, F, FT, T
def _brim(h, reach=.070, span=61, drop=.012, arch=.020, n=25, m=6, thick=.0028):
    """Curved peak. Its outer edge starts and ends on the rim of the crown, so that it closes at the temples."""
    u = np.linspace(-1, 1, n); I = h.at(np.radians(u * span), np.zeros(n)); v = np.linspace(0, 1, m)[:, None]; g = u * np.pi / 2; xe, ze, zf = I[-1, 0], I[-1, 2], I[n // 2, 2]; O = np.stack([xe * np.sign(g) * np.abs(np.sin(g)) ** .90, I[:, 1], ze + (zf + reach - ze) * np.maximum(np.cos(g), 0) ** .78], 1); L = np.linalg.norm(O - I, axis=1); k = L / L.max(); C = I[None] * (1 - v[..., None]) + O[None] * v[..., None]; C[..., 1] += -drop * v * k - arch * (C[..., 0] / .08) ** 2 * np.sin(v * np.pi / 2) * k ** .75 + .005 * np.sin(np.pi * v) * (1 - u[None] ** 2); C[0] -= I * [.03, 0, 0] + [0, 0, .003]
    top = C.reshape(-1, 3); bot = top - [0, thick, 0]; P = np.concatenate([top, bot]); f = grid(m, n); k = m * n; q = top[f]; f = f if np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])[:, 1].sum() > 0 else f[:, ::-1]; e = np.arange(n - 1) + (m - 1) * n; edge = np.stack([e, e + 1, e + 1 + k, e + k], 1); q = P[edge]; edge = edge if np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])[:, 2].sum() > 0 else edge[:, ::-1]; F = np.concatenate([f, f[:, ::-1] + k, edge]); T = np.stack(np.meshgrid(.03 + np.linspace(0, 1, n) * .42, .64 + v * .34, indexing='xy'), -1).reshape(-1, 2); T = np.concatenate([T, T + [.5, 0]]); FT = np.concatenate([f, f[:, ::-1] + k, np.stack([edge[:, 0] % k] * 4, 1)]); return P, F, FT, T
def _cap_mesh(h, **k): a, b = _crown(h), _brim(h, **k); n, t = len(a[0]), len(a[3]); return np.concatenate([a[0], b[0]]), np.concatenate([a[1], b[1] + n]), np.concatenate([a[2], b[2] + t]), np.concatenate([a[3], b[3]])

def cap(c, crest=None, piece='cap_liso', kind=ACC, rough=.82, **k):
    """Baseball cap with six panels, a button and a curved peak, with a badge sewn on the front."""
    h = c.hat; P, F, FT, T = _cap_mesh(h); c.skinned(piece, P, F, FT, T, c.rigid(len(P)), kind, rough); q, f = rbox([.0065, .003, .0065], .003); c.put(q + h.at(0, 1.) + [0, .001, 0], f, c.rigid(len(q)), 0xffffff, rough, kind=kind)
    if crest: p = h.at(0, .40); t = h.at(0, .55) - h.at(0, .25); y = unit(t); n = unit(np.cross([1., 0, 0], y)); pad(c, bvh(P, F), (p, np.stack([[1., 0, 0], y, n], 1)), piece=crest, size=.78, w=c.rigid(1)[0])
def flatcap(c, kind=ACC):
    """Flat cap: low crown pulled forward over a short peak."""
    h = c.hat; P, F, FT, T = _crown(h, 40, 12); d = P - h.c; r = np.hypot(d[:, 0], d[:, 2]); f = np.maximum(d[:, 2], 0) / np.maximum(r, 1e-6); t = np.clip((P[:, 1] - h.y.min()) / (h.top - h.y.min()), 0, 1); k = np.sin(np.pi * np.clip(t * 1.05, 0, 1)) ** .8; P[:, 2] += .030 * f ** 2 * k; P[:, 1] -= .016 * f ** 2 * step(.35, 1., t) + .004 * np.sin(np.arctan2(d[:, 0], d[:, 2]) * 5) * k * (1 - f); P[:, 0] *= 1 + .05 * k; P[:, 1] += .006 * step(.02, -.08, d[:, 2]) * k; c.skinned('cap_liso', P, F, FT, T, c.rigid(len(P)), kind, .92); q = _brim(h, reach=.042, span=54, drop=.010, arch=.014, thick=.0045); c.skinned('cap_liso', q[0], q[1], q[2], q[3], c.rigid(len(q[0])), kind, .92)
def hardhat(c, kind=ACC):
    """Site helmet: ribbed shell with a rain gutter and a short peak."""
    h = c.hat; n, m = 48, 12; a = np.arange(n) / n * 2 * np.pi; t = np.linspace(0, 1, m); P = h.at(a[None], t[:, None]); x = P[..., 0]; rib = sum(np.exp(-((x - x0) / .0075) ** 2) for x0 in (-.030, 0, .030)) * step(.12, .5, t)[:, None]; P = P + (P - h.c) / np.linalg.norm(P - h.c, axis=-1, keepdims=True) * rib[..., None] * .0055; P = P.reshape(-1, 3); F = outward(P, grid(m, n, False, True), h.c); c.put(P, F, c.rigid(len(P)), 0xffffff, .34, kind=kind)
    rim = P[:n]; out = rim - h.c; out[:, 1] = 0; out /= np.linalg.norm(out, axis=1, keepdims=True); L = .007 + .034 * np.maximum(np.cos(a), 0) ** 2.2; R = np.stack([rim + [0, .003, 0], rim + out * L[:, None] - [0, .004, 0], rim + out * (L[:, None] + .001) - [0, .008, 0], rim - [0, .004, 0] - out * .006]); P, F = loft(R); q = P[F]; c.put(P, F if np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1])[:n, 1].sum() > 0 else F[:, ::-1], c.rigid(len(P)), 0xffffff, .34, kind=kind)
def fedora(c, piece='panama', tint=0xe9d9b4, big=1.07, wide=1.75, lift=-.008):
    """Panama hat: the hat of the asset library, pressed over this person's head and given a wider brim."""
    p = W.PARTS[piece]; g = p.g; P = pose.dqs(mh.fit(g, c.V), mh.carry(g, pose.SW) * 0 + pose.SW[[c.crown]], c.rest); o = np.array([0, c.eye + .045, c.hat.c[2]]); P = o + (P - o) * big + [0, lift, 0]; d = P - o; r = np.hypot(d[:, 0], d[:, 2]); a = np.arctan2(d[:, 0], d[:, 2]) % (2 * np.pi); edge = P[:, 1].min(); R = np.interp(a, np.r_[AZ, 2 * np.pi], np.r_[c.hat.r, c.hat.r[0]]) * big + .004; out = np.maximum(r - R, 0) * step(edge + .055, edge + .030, P[:, 1]); k = 1 + out * (wide - 1) / np.maximum(r, 1e-6); P[:, 0] *= k; P[:, 2] = o[2] + d[:, 2] * k; P[:, 1] -= out * .10; uv, lay = A.p[p.piece].map(g['FT'][p.f], p.T); c.used[p.piece] = 1; c.m.add(P, g['F'][p.f], g['FT'][p.f], uv, lay, c.rigid(len(P)), PROP, p.rough, 'gear', 0., tuple(hexc(tint)))
def helmet(c, kind=ACC, piece='capacete'):
    """Full-face motorcycle helmet with a dark visor."""
    P, F, FT, T, az, el = _helmet(c); vis = helmet_visor(az, el) < 1; c.used[piece] = 1; uv, lay = A.p[piece].map(FT, T); c.m.add(P, F, FT, uv, lay, c.rigid(len(P)), kind, np.where(vis, .06, .20), 'gear')
def helmet_low(a): return -50 - 6 * np.cos(a) - 3 * np.cos(2 * a) # lower edge in degrees below the centre, by azimuth
def helmet_visor(az, el): return (np.abs(az) / 80) ** 5 + (np.abs(el - 3 + .0012 * az ** 2) / (17.5 - 6.5 * (az / 80) ** 2).clip(4)) ** 3 # below 1 = visor
def _helmet(c, n=84, m=40):
    ce = np.array([0, c.eye + .020, c.J['head'][2] + .036]); a = np.arange(n) / n * 2 * np.pi; low = helmet_low(a); t = np.linspace(0, 1, m); el = low[None] + (90 - low[None]) * t[:, None]; az = np.broadcast_to((np.degrees(a) + 180) % 360 - 180, el.shape); x, y = np.radians(az), np.radians(el); d = np.stack([np.sin(x) * np.cos(y), np.sin(y), np.cos(x) * np.cos(y)], -1); g = lambda u, v, su, sv: np.exp(-((az - u) / su) ** 2 - ((el - v) / sv) ** 2)
    R = 1 / np.sqrt((d[..., 0] / .121) ** 2 + (d[..., 1] / .134) ** 2 + (d[..., 2] / .143) ** 2); f = helmet_visor(az, el); back = np.abs(np.abs(az) - 180); chin = np.exp(-(az / 40) ** 4) * step(-9, -24, el) * (1 - .55 * step(-40, -58, el)); R = R + .027 * chin + .010 * np.exp(-(back / 46) ** 4) * step(18, 30, el) * step(52, 36, el) - .0035 * (f < 1) + .0022 * np.exp(-((f - 1.35) / .35) ** 2) + sum(.0040 * g(s * 15, 50, 7, 9) + .0035 * step(1.15, .85, np.hypot((az - s * 90) / 10, (el - 3) / 10)) + .003 * g(s * 24, -33, 9, 5) for s in (1, -1)); P = ce + d * R[..., None]
    q = P[0] - ce; i1 = ce + q * [.93, 1, .93] + [0, .003, 0]; i2 = ce + q * [.88, .82, .88]; Q = np.concatenate([i2[None], i1[None], P]); P = Q.reshape(-1, 3); F = outward(P, grid(m + 2, n, False, True), ce); tv = (np.r_[-.03, -.012, t] + .03) / 1.03; T = np.stack(np.meshgrid(np.arange(n + 1) / n, tv, indexing='xy'), -1).reshape(-1, 2); i, j = np.divmod(F, n); FT = i * (n + 1) + j; w = FT % (n + 1); wrap = w.max(1) - w.min(1) > n / 2; FT[wrap] += np.where(w[wrap] == 0, n, 0); return P, F, FT, T, np.r_[np.full(2 * n, 180.), az.ravel()], np.r_[np.full(2 * n, -90.), el.ravel()]

# ---------------------------------------------------------------- face: glasses, earrings, beard
def _lens(x, w, h, p=3.2, n=30, drop=0.):
    """Outline of one lens; `drop` turns it into the teardrop of a pilot's glasses."""
    a = np.arange(n) / n * 2 * np.pi; ca, sa = np.cos(a), np.sin(a); X, Y = np.sign(ca) * np.abs(ca) ** (2 / p) * w, np.sign(sa) * np.abs(sa) ** (2 / p) * h; s = np.sign(x) if x else 1; low = np.clip(-Y / h, 0, 1); return np.stack([x + X * (1 - .30 * drop * low ** 2) + s * w * .10 * drop * low, Y * (1 + .16 * drop * low) + h * .10 * drop * np.clip(X * s / w, -1, 1) * (1 - low), np.zeros(n)], 1)
def glasses(c, dark=False, w=.0245, h=.0185, p=3.2, tint=0x1a1a1c, r=.0015, gap=.0325, drop=.004, metal=0., tear=0.):
    """Frame and sides that follow the width of the head; dark lenses for sunglasses."""
    J = c.J; t = c.tree('head'); ey = c.eye - drop; zs = []
    for x in (.012, .03, .045):
        for y in (-.014, 0, .014): q = cast(t, [x, ey + y, .5], [0, 0, -1])[0]; zs.append(q[2] if q is not None else 0) if x < .04 else None
    brow = cast(t, [.030, c.eye + .020, .5], [0, 0, -1])[0][2]; cheek = cast(t, [.030, c.eye - .026, .5], [0, 0, -1])[0][2]; z = max(brow + .004, cheek + .003, J['eyeL'][2] + .019); W1 = c.rigid(1)[0]; tilt = np.radians(6); wrap = .30
    def bend(P): P = P.copy(); P[:, 2] = P[:, 2] - wrap * np.maximum(np.abs(P[:, 0]) - .012, 0) ** 2 * 6; y = P[:, 1]; return np.stack([P[:, 0], ey + y * np.cos(tilt), z + P[:, 2] + y * np.sin(tilt)], 1)
    for s in (1, -1):
        L = _lens(s * gap, w, h, p, 30, tear); P, F = tube(bend(L), r, 5, True); c.put(P, F, W1, tint, .25, metal)
        if dark: q = np.concatenate([L * [1, 1, 1], [[s * gap, 0, .0015]]]); n = len(L); P = bend(q); F = np.stack([np.full(n, n), np.arange(n), np.roll(np.arange(n), -1), np.roll(np.arange(n), -1)], 1); k = P[F]; F = F if np.cross(k[:, 1] - k[:, 0], k[:, 2] - k[:, 0])[:, 2].sum() > 0 else F[:, [0, 2, 1, 1]]; c.put(P, F, W1, 0x14181b, .08, .25)
        a = bend(np.array([[s * (gap + w), h * .35, 0]]))[0]; e = c.PV[EARS]; e = e[e[:, 0] * s > 0]; ear = np.array([s * (np.abs(cast(c.tree('skull'), [s * .3, c.eye + .022, J['head'][2] + .035], [-s, 0, 0])[0][0]) + .003), e[:, 1].max() - .013, e[:, 2].min() + .022]); mid = np.array([s * max(abs(a[0]) + .002, abs(ear[0])), a[1] * .7 + ear[1] * .3, a[2] * .62 + ear[2] * .38]); hook = ear + [0, -.022, -.016]; C = [a, a + [s * .003, 0, -.006], mid, ear, hook]; P, F = tube(C, r * 1.05, 5); c.put(P, F, W1, tint, .25, metal)
    b = bend(np.array([[gap - w, h * .30, 0], [.006, h * .52, .0015], [-.006, h * .52, .0015], [-(gap - w), h * .30, 0]])); P, F = tube(b, r, 5); c.put(P, F, W1, tint, .25, metal)
def earrings(c, hoop=.0, size=.004, tint=0xd9b45a):
    for s in (1, -1):
        i, d = mh.target(f"ears/{'l' if s > 0 else 'r'}-ear-lobe-incr"); d = np.linalg.norm(d, axis=1); i = i[(d > d.max() * .5) & (i < mh.NBODY)]; e = c.PV[i]; e = e[e[:, 0] * s > 0]; l = e[e[:, 1] < e[:, 1].min() + .005]; l = l[np.argmax(l[:, 0] * s)] + [s * .0004, .0030, 0]
        if hoop: a = np.arange(16) / 16 * 2 * np.pi; P, F = tube(l + np.stack([np.zeros(16), np.cos(a) * hoop - hoop, np.sin(a) * hoop], 1), .0011, 5, True)
        else: P, F = rbox([size] * 3, size * .98, 2); P = P + l + [s * size * .4, 0, 0]
        c.put(P, F, c.rigid(1)[0], tint, .3, .5)
def _neckring(c, t, n, front, back, lim=.20, gap=.02, lift=0.):
    """Closed curve where a tilted plane through the neck leaves the skin or the clothes: `front` and `back` are slopes."""
    a = np.arange(n) / n * 2 * np.pi; o = np.array([0, c.J['neck'][1] + .016 + lift, c.J['neck'][2] + .006]); C = []
    for q in a: k = np.cos(q); d = unit(np.array([np.sin(q), -(front if k > 0 else back) * abs(k) ** 1.3 - .16 * abs(np.sin(q)), k])); p, m = outer(t, o, d, lim, gap); C.append(p if p is not None else o + d * .06)
    C = np.array(C); r = np.linalg.norm(C - o, axis=1); D = (C - o) / r[:, None]; f = np.fft.rfft(r); f[10:] = 0; r = np.clip(np.fft.irfft(f, n), r - .0005, r + .006); return o + D * (r + .0012)[:, None]
def necklace(c, y=.0, beads=0, r=.0016, tint=0xd9b45a, front=.95, metal=.5, on=(), rough=.35):
    """Chain or string of beads that lies on the skin, under the collar."""
    t = c.tree(tuple(on)); n = 72; C = _neckring(c, t, n, front, -.10, lift=y); w = c.near(C)
    if not beads: P, F = tube(C, r, 5, True); c.put(P, F, np.repeat(w, 5, 0), tint, rough, metal); return C
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.concatenate([C, C[:1]]), axis=0), axis=1))]; m = int(s[-1] / beads); b, f = rbox([beads * .48] * 3, beads * .47, 1); o = np.array([0, c.J['neck'][1], c.J['neck'][2]])
    for i in range(m): u = i / m * s[-1]; p = np.array([np.interp(u, s, np.r_[C[:, k], C[0, k]]) for k in range(3)]); j = int(np.searchsorted(s, u)) % n; c.put(b + p + unit(p - o) * beads * (.75 if on else .35), f, w[j], tint, rough)
def lanyard(c, on, tint=0x2f7f86, drop=.215, half=.0045):
    """Flat ribbon round the neck that meets on the chest. Returns its lowest point."""
    import bpy; from mathutils import Vector
    t = c.tree((on,)); R = _neckring(c, t, 48, .35, -.10); a = np.arange(48) / 48 * 2 * np.pi; back = R[(a > np.radians(72)) & (a < np.radians(288))]; L, E = back[0], back[-1]; low = c.J['neck'][1] - drop; A0 = []
    for S0 in (L, E): A0.append([(lambda q: q if q is not None else np.array([S0[0] * (1 - u), S0[1] * (1 - u) + low * u, S0[2]]))(cast(t, [S0[0] * (1 - u) + np.sign(S0[0]) * .004 * u, S0[1] * (1 - u) + low * u, .6], [0, 0, -1])[0]) + [0, 0, .0012] for u in np.linspace(.10, 1, 14)])
    C = np.concatenate([np.array(A0[0])[::-1], back, np.array(A0[1])]); C = np.stack([np.interp(np.linspace(0, 1, 70), np.linspace(0, 1, len(C)), C[:, k]) for k in range(3)], 1)
    for _ in range(14): C[1:-1] = .5 * C[1:-1] + .25 * (C[:-2] + C[2:])
    for _ in range(2): # back out of the cloth, in one soft curve
        q = [t.find_nearest(Vector(p)) for p in C]; N = np.array([k[1] for k in q]); need = np.array([max(0., .0016 - (Vector(p) - k[0]).dot(k[1])) for p, k in zip(C, q)]); N = ndi.gaussian_filter1d(N, 2, axis=0); C = C + N / np.linalg.norm(N, axis=1, keepdims=True) * ndi.gaussian_filter1d(ndi.maximum_filter1d(need, 7), 2)[:, None]
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); o = np.array([0, 0, c.J['neck'][2] + .01]); up = C - o; up[:, 1] = np.where(np.abs(C[:, 0]) > .03, .06, 0); up -= T * (up * T).sum(1, keepdims=True); up /= np.linalg.norm(up, axis=1, keepdims=True); si = np.cross(T, up); C = C + up * .0012; P = np.concatenate([C + si * half, C + si * half + up * .001, C - si * half + up * .001, C - si * half]); n = len(C); i = np.arange(n - 1); F = np.concatenate([np.stack([i + a0 * n, i + 1 + a0 * n, i + 1 + b0 * n, i + b0 * n], 1) for a0, b0 in ((0, 1), (1, 2), (2, 3), (3, 0))]); q = P[F]; nn = np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1]); F = F if ((q.mean(1) - np.tile(C[:-1], (4, 1))) * nn).sum() > 0 else F[:, ::-1]; c.put(P, F, np.tile(c.near(C), (4, 1)), tint, .8); return low
_BR = {}
def beard_zone(V, kind='cheia'):
    """0..1 on every head vertex: where hair grows below the cheekbones, for a full beard, a goatee or a moustache."""
    P = V[:mh.NBODY]; ey = (mh.cube(V, 'l-eye') + mh.cube(V, 'r-eye'))[1] / 2; lip = V[mh.target('expression/units/caucasian/mouth-elevation')[0]]; mo = mh.cube(V, 'mouth'); q = P[(np.abs(P[:, 0]) < .004) & (P[:, 1] < ey - .03) & (P[:, 1] > ey - .10)]; nose = P[(np.abs(P[:, 0]) < .006) & (P[:, 1] < ey - .015) & (P[:, 1] > ey - .05)]; tip = nose[np.argmax(nose[:, 2])]; front = tip[2] - .012; mouth = ey - (ey - tip[1]) * 1.72; chin = P[(np.abs(P[:, 0]) < .01) & (P[:, 2] > front - .06)]; chin = chin[chin[:, 1] > ey - .16]; x, y, z = np.abs(P[:, 0]), P[:, 1] - ey, P[:, 2] - tip[2]; mo = mouth - ey; ch = -.112
    lipk = 1 - step(.85, 1.25, np.hypot(x / .027, (y - mo) / .0125)); stache = step(1.18, .85, np.hypot(x / .034, (y - mo - .0165) / .0115)) * step(-.055, -.035, z); goat = step(1.25, .9, np.hypot(x / .027, (y - mo + .030) / .024)) * step(-.075, -.04, z); line = -.052 - .30 * np.clip(.062 - x, 0, 1) * step(.02, .06, x); full = step(.004, -.010, y - np.interp(x, [0, .03, .05, .062, .075], [mo + .024, mo + .012, -.052, -.018, .02])) * step(-.135, -.118, y) * step(-.13, -.112, z)
    z1 = dict(cheia=np.maximum(full, stache), cavanhaque=np.maximum(goat, stache), bigode=stache, queixo=goat)[kind]; return np.clip(z1 * (1 - lipk), 0, 1)

# ---------------------------------------------------------------- vests, belts and pouches
ARMS = [BI[b + s] for b in ('arm', 'twA', 'fore') for s in 'LR']
def smooth_open(P, F, it, k=.5):
    """Smooths a mesh with holes; its open edges are only smoothed along themselves."""
    from scipy.sparse import csr_matrix, diags
    n = len(P); e = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); u, c = np.unique(e, axis=0, return_counts=True); u, c = u[u[:, 0] != u[:, 1]], c[u[:, 0] != u[:, 1]]; mat = lambda a: (lambda M: diags(1 / np.maximum(np.asarray(M.sum(1)).ravel(), 1)) @ M)(csr_matrix((np.ones(len(a) * 2), (np.r_[a[:, 0], a[:, 1]], np.r_[a[:, 1], a[:, 0]])), (n, n))); L, B = mat(u), mat(u[c == 1]); rim = np.zeros(n, bool); rim[u[c == 1].ravel()] = True; on = np.unique(u); free = np.zeros(n, bool); free[on] = True
    for _ in range(it): Q = np.where(rim[:, None], B @ P, L @ P); P = np.where(free[:, None], P + (Q - P) * k, P)
    return P
def outline(P, J, cut):
    """Distance (metres, positive inside) to the edge of a sleeveless garment, drawn on the average body in the pose of the game: a plate carrier or a cloth vest."""
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; sh, nk, hip = J['armL'], J['neck'][1], J['hips'][1]; top = P[(x > .07) & (x < .13)]; ridge = top[np.argsort(-top[:, 1])[:12], 2].mean(); fr = z > ridge
    xs, ya, r, w, hem = (.128, sh[1] - .150, .075, .080, hip + .088) if cut == 'placa' else (.152, sh[1] - .165, .085, .086, hip - .035)
    a, b = y - ya, x - xs; d = np.hypot(np.maximum(r - a, 0), np.maximum(r - b, 0)) - np.maximum(r, np.minimum(a, b)) # armhole with a round corner
    def slot(yn, e): # neck hole with an elliptic lower end
        yc = yn + e; u, v = x / w, np.minimum(y - yc, 0) / e; f = np.hypot(u, v); g = np.hypot(u / w, v / e) / np.maximum(f, 1e-6); return np.where(y > yc, x - w, (f - 1) / np.maximum(g, 1e-6))
    back = slot(nk - .088, .030) if cut == 'placa' else slot(nk - .075, .022)
    if cut == 'placa': front = slot(nk - .118, .052)
    else: yb, yt = nk - .245, nk - .062; s = w / (yt - yb); front = np.where(y > yt, x - w, (x - s * np.maximum(y - yb, 0)) / np.hypot(1, s)); front = np.where(y < yb, np.hypot(x, y - yb), front)
    return np.minimum(np.minimum(d, np.where(fr, front, back)), y - hem)
def _loops(e):
    """Closed curves from directed edges."""
    nx = {int(a): int(b) for a, b in e}; left = set(nx); out = []
    while left:
        s0 = min(left); L = [s0]; left.discard(s0); x = nx[s0]
        while x in left: L.append(x); left.discard(x); x = nx[x]
        if len(L) > 10: out.append(L)
    return out
def shell(c, name, under, gap=.006, thick=.015, bevel=.028, smooth=26, edge=.0036, kind=ACC, rough=.82, trim=0x17191c, weight=.18):
    """Sleeveless garment over a shirt: the trunk of a T-shirt, smoothed, pushed outside the shirt, cut along the outline and padded towards a bound edge."""
    import build
    p = W.PARTS[name]; g = p.g; F0 = g['F'][p.trunk]; P = pose.dqs(mh.fit(g, c.V), mh.carry(g, pose.SW), c.rest); w = mh.carry(g, pose.W0); q, f = c.worn[under]; f = f[(c.ww[under][:, ARMS].sum(1)[f] < .4).all(1)]; inner = (q, f)
    P = smooth_open(P, F0, smooth); P = build.over(P, F0, inner, gap, .08); P = smooth_open(P, F0, 5); P = build.over(P, F0, inner, gap * .85, .08); P = smooth_open(P, F0, 1)
    a = w[:, ARMS].sum(1); w = w.copy(); w[:, ARMS] *= weight; w[:, BI['chest']] += a * (1 - weight); F, FT = g['F'][p.f], g['FT'][p.f]; uv, lay = A.p[p.piece].map(FT, p.T); d = A.p[p.piece].cutd; P, F, FT, uv, lay, (w, d), on = build.clip(P, F, FT, uv, lay, (w, d[:, None]), d); d = np.where(on[:, None], 0., d)
    for lv in (bevel * .16, bevel * .46, bevel) if thick > .004 else (bevel * .3,): P, F, FT, uv, lay, (w, d), _ = build.clip(P, F, FT, uv, lay, (w, d), d[:, 0] - lv, eps=.0006, both=True) # rows of vertices along the edge carry the padding
    d = d[:, 0]; N = build.normals(P, F); t = np.clip(d / bevel, 0, 1); P = P + N * (thick * np.sqrt(1 - (1 - t) ** 2))[:, None]; N = build.normals(P, F); e, et = build.rim(F, FT, d < 1e-7); c.used[p.piece] = 1; c.m.add(P, F, FT, uv, lay, w, kind, rough, 'cloth'); c.worn[name] = (P, F); c.ww[name] = w
    v = np.unique(e); k = np.full(len(P), -1); k[v] = np.arange(len(v)); Q = np.concatenate([P[v], P[v] - N[v] * (gap + .010)]); n = len(v); a, b = k[e[:, 0]], k[e[:, 1]]; c.m.add(Q, np.stack([b, a, a + n, b + n], 1), np.stack([et[:, 1], et[:, 0], et[:, 0], et[:, 1]], 1), uv, lay, w[np.r_[v, v]], kind, rough, 'cloth', blocks=False)
    for L in _loops(e):
        q = P[L]; s1 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.concatenate([q, q[:1]]), axis=0), axis=1))]; m = max(20, int(s1[-1] / .012)); u = np.arange(m) / m * s1[-1]; C = np.stack([np.interp(u, s1, np.r_[q[:, i], q[0, i]]) for i in range(3)], 1); C = .5 * C + .25 * (np.roll(C, 1, 0) + np.roll(C, -1, 0)); ww = np.stack([np.interp(u, s1, np.r_[w[L][:, i], w[L][0, i]]) for i in range(NB)], 1); T1, F1 = tube(C, edge, 6, True); c.put(T1, F1, np.repeat(ww, 6, 0), trim, .8, group='cloth')
    return P
BADGES = {} # name: half width, half height, width and height in the texture, outline
def pad(c, tree, at, h=None, thick=.0028, piece=None, size=1., tint=0xffffff, kind=PROP, rough=.78, metal=0., w=None, e=.0022, cell=.012, off=(0, 0), group='gear', sag=0.):
    """Small cushion (badge, name strip, pocket) that follows the surface it is sewn on. h = half width and half height."""
    p, R = at; shape = None
    if piece: hw, hh, fx, fy, shape = BADGES[piece]; h = (hw * size, hh * size)
    if shape is None:
        ax = [np.r_[-q, np.linspace(-q + e, q - e, max(2, int(np.ceil(2 * q / cell)) + 1)), q] for q in h]; n, m = len(ax[0]), len(ax[1]); U, V = (q.ravel() for q in np.meshgrid(*ax, indexing='ij')); F = grid(n, m); i, j = np.divmod(np.arange(n * m), m); edge = (i == 0) | (i == n - 1) | (j == 0) | (j == m - 1); k = ((i == 0) | (i == n - 1)) & ((j == 0) | (j == m - 1)); U = U - np.sign(U) * k * e * .45; V = V - np.sign(V) * k * e * .45
    else:
        S = np.asarray(shape) * h; n = len(S); t = [.34, .66, 1 - e / min(h), 1.]; U, V = np.concatenate([[[0, 0]]] + [S * q for q in t]).T; F = grid(len(t), n, False, True) + 1; a = np.arange(n); F = np.concatenate([F, np.stack([np.zeros(n, int), a + 1, np.roll(a, -1) + 1, np.roll(a, -1) + 1], 1)]); edge = np.arange(len(U)) > n * (len(t) - 1)
    H = np.full(len(U), np.nan)
    for i in range(len(U)):
        q = cast(tree, p + R @ [U[i] + off[0], V[i] + off[1], .06], -R[:, 2], .12)[0]
        if q is not None: H[i] = (q - p) @ R[:, 2]
    ok = np.isfinite(H); from_ = np.c_[np.ones(len(U)), U, V, U * U, V * V, U * V]; m0 = np.nanmedian(H); g = ok & (np.abs(H - m0) < .035); fit = from_ @ np.linalg.lstsq(from_[g], H[g], rcond=None)[0]; r = np.where(ok, H - fit, 0); base = fit + np.clip(np.percentile(r[g], 88), 0, .004)
    if shape is None and min(n, m) > 5: q = np.where(ok, H, fit).reshape(n, m); base = np.maximum(ndi.gaussian_filter(ndi.maximum_filter(q, 5, mode='nearest'), 1.6, mode='nearest'), q).ravel() # large ones bend with the surface
    H = np.where(edge, np.minimum(np.where(ok, H, fit), base) - .0012, base + thick * (1 + sag * np.clip(-V / h[1], -1, 1)) + .0004); P = p + np.stack([U + off[0], V + off[1], H], 1) @ R.T
    q = P[F]; F = F if (np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) @ R[:, 2]).sum() > 0 else F[:, ::-1]; w = c.near(P) if w is None else w
    if not piece: c.put(P, F, w, tint, rough, metal, kind, group=group); return P
    T4 = np.array([[0, 0], [fx, 0], [fx, fy], [0, fy]], float); uv4, lay = A.p[piece].map(Q1, T4); s, t = U / h[0] * .5 + .5, V / h[1] * .5 + .5; uv = uv4[0] + s[:, None] * (uv4[1] - uv4[0]) + t[:, None] * (uv4[3] - uv4[0]); c.used[piece] = 1; w = np.broadcast_to(w, (len(P), NB)); c.m.add(P, F, F, uv, np.full(len(P), lay[0]), w, kind, rough, group, metal); return P
def limbspot(c, on, a, b, t, d, up=1):
    """Point on the outside of an arm or a leg: t along the bone from joint a to joint b, looking towards d. The frame stands upright along the limb."""
    A0, B0 = c.J[a], c.J[b]; y = unit(A0 - B0) * up; o = A0 + (B0 - A0) * t; d = np.asarray(d, float); d = unit(d - y * (d @ y)); tr = c.tree(on); p, _ = outer(tr, o, d, .20, .05); r = unit(np.cross(y, d)); return p, np.stack([r, y, d], 1)
def sleevecrest(c, on, piece, side='L', t=.42, size=1.):
    """Badge on the sleeve, just below the shoulder."""
    s = 1 if side == 'L' else -1; at = limbspot(c, on, 'arm' + side, 'fore' + side, t, [s * .9, .3, .12]); pad(c, c.tree(on), at, piece=piece, size=size)
def cargo(c, on, kind=BOTTOM):
    """Side pockets with flaps on the thighs."""
    for s in (1, -1):
        S = 'L' if s > 0 else 'R'; at = limbspot(c, on, 'thigh' + S, 'shin' + S, .60, [s, 0, -.05]); t = c.tree(on); pad(c, t, at, (.062, .072), .0085, kind=kind, tint=0xf4f4f4, rough=.86, e=.007, sag=.35); pad(c, t, at, (.065, .024), .0125, kind=kind, tint=0xe6e6e6, rough=.86, e=.004, off=(0, .052))
def spot(c, on, a, y, up=0.):
    """Point on the outside of the clothes: a = angle from the front (degrees, left positive), y = height above the hips joint. Returns position and a frame."""
    t = c.tree(on); a = np.radians(a); z0 = c.J['spine'][2] + .03; Y = c.J['hips'][1] + y; d = np.array([np.sin(a), 0, np.cos(a)]); p, n = outer(t, [0, Y, z0], d); ns = []
    for da in (-.10, 0, .10):
        for dy in (-.03, 0, .03): e = np.array([np.sin(a + da), 0, np.cos(a + da)]); q, m = outer(t, [0, Y + dy, z0], e); ns.append(m) if m is not None else None
    n = unit(np.sum(ns, 0)); r = unit(np.cross(UP, n)); return p, np.stack([r, np.cross(n, r), n], 1)
def chestspot(c, on, x, y):
    """The same on the chest or back, seen straight from the front (y above the hips joint)."""
    t = c.tree(on); Y = c.J['hips'][1] + y; ns = []; p, n = cast(t, [x, Y, 1.], [0, 0, -1])
    for dx in (-.02, 0, .02):
        for dy in (-.025, 0, .025): q, m = cast(t, [x + dx, Y + dy, 1.], [0, 0, -1]); ns.append(m) if m is not None else None
    n = unit(np.sum(ns, 0)); r = unit(np.cross(UP, n)); return p, np.stack([r, np.cross(n, r), n], 1)
def box(c, at, h, r=.004, tint=0x17191c, rough=.7, push=None, kind=PROP, n=1, off=(0, 0), metal=0., turn=0.):
    p, R = at; P, F = rbox(h, r, n); q = np.radians(turn); T = np.array([[np.cos(q), -np.sin(q), 0], [np.sin(q), np.cos(q), 0], [0, 0, 1]]); P = (P @ T.T + [off[0], off[1], h[2] * .8 if push is None else push]) @ R.T + p; w = c.near(np.array([p]))[0]; c.put(P, F, w, tint, rough, metal, kind); return p, R, w
def pouch(c, at, w=.035, h=.045, d=.013, tint=0x1b1e22, kind=PROP):
    """Pocket with a flap and a small buckle."""
    box(c, at, [w, h, d], .006, tint, .85, kind=kind); box(c, at, [w * 1.05, h * .36, .0035], .003, tint, .85, push=d * 1.75, off=(0, h * .62), kind=kind); box(c, at, [.006, .008, .002], .0015, 0x0d0e10, .4, push=d * 1.75 + .004, off=(0, h * .34))
def radio(c, at, tint=0x121315):
    box(c, at, [.024, .052, .014], .005, tint, .55, n=2); box(c, at, [.015, .020, .001], .001, 0x2b2f33, .5, push=.0262, off=(0, .008)); p, R = at; a = p + R @ [.014, .05, .013]; P, F = tube([a, a + R @ [0, .05, 0], a + R @ [0, .10, .002]], [.0042, .0036, .0028], 6); c.put(P, F, c.near(np.array([p]))[0], tint, .6); box(c, at, [.005, .004, .004], .002, 0x3a3f45, .5, push=.012, off=(-.012, .055))
def holster(c, at, tint=0x141517):
    box(c, at, [.022, .062, .016], .008, tint, .6, off=(0, -.045), n=2, turn=4); box(c, at, [.012, .030, .012], .005, 0x0c0d0e, .45, off=(.006, .034), turn=-12, n=2)
def belt(c, on, y, h=.020, r=.003, tint=0x17181a, buckle=0x8f9296, rough=.55, ease=.003, kind=PROP):
    """Belt around the hips, outside everything worn there."""
    t = c.tree(on); n = 56; a = np.arange(n) / n * 2 * np.pi; z0 = c.J['spine'][2] + .03; Y = c.J['hips'][1] + y; C = []
    for q in a:
        d = np.array([np.sin(q), 0, np.cos(q)]); k = [outer(t, [0, Y + e, z0], d)[0] for e in (-h * .8, 0, h * .8)]; k = [x for x in k if x is not None]; C.append(max(np.hypot(x[0], x[2] - z0) for x in k))
    f = np.fft.rfft(np.array(C)); f[12:] = 0; rr = np.maximum(np.fft.irfft(f, n), np.array(C) - .001) + ease; c.beltR = (a, rr, z0, Y); ring = lambda e, o: np.stack([np.sin(a) * (rr + o), np.full(n, Y + e), z0 + np.cos(a) * (rr + o)], 1); R = np.stack([ring(-h, 0), ring(-h, r), ring(-h * .9, r * 1.3), ring(h * .9, r * 1.3), ring(h, r), ring(h, 0)]); P, F = loft(R); w = c.near(R[2]); c.put(P, F, np.tile(w, (6, 1)), tint, rough, kind=kind)
    if buckle is not None: p = np.array([0, Y, z0 + rr[0] + r]); c.put(*(lambda q: (q[0] + p, q[1]))(rbox([.026, h * 1.12, .0035], .003)), c.near(p[None])[0], buckle, .3, .9)
def onbelt(c, a, dy=0.):
    A0, rr, z0, Y = c.beltR; a = np.radians(a); r = np.interp(a % (2 * np.pi), np.r_[A0, 2 * np.pi], np.r_[rr, rr[0]]); n = np.array([np.sin(a), 0, np.cos(a)]); x = unit(np.cross(UP, n)); return np.array([n[0] * r, Y + dy, z0 + n[2] * r]), np.stack([x, UP, n], 1)
def collar(c, name, height=.034, lean=.10, flat=.0025, kind=TOP, rough=.75, split=0.):
    """Stand-up collar grown from the neck opening of a garment."""
    P, F = c.worn[name]; e = np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2); u, inv, cnt = np.unique(np.sort(e, 1), axis=0, return_inverse=True, return_counts=True); b = u[cnt == 1]; loops = atlas.comps(np.c_[b, b], len(P)); ids = np.unique(loops[b[:, 0]]); L = max(ids, key=lambda i: P[np.unique(b[loops[b[:, 0]] == i])][:, 1].mean() - 10 * abs(P[np.unique(b[loops[b[:, 0]] == i])][:, 0].mean())); v = np.unique(b[loops[b[:, 0]] == L]); q = P[v]; o = np.array([0, 0, (q[:, 2].min() + q[:, 2].max()) / 2]); a0 = np.arctan2(q[:, 0], q[:, 2] - o[2]) % (2 * np.pi); i = np.argsort(a0); a0 = a0[i]; q = q[i]; n = 44; a = np.arange(n) / n * 2 * np.pi; g = lambda y: np.interp(a, np.r_[a0[-1] - 2 * np.pi, a0, a0[0] + 2 * np.pi], np.r_[y[-1], y, y[0]]); r, y = g(np.hypot(q[:, 0], q[:, 2] - o[2])), g(q[:, 1]); ny = c.J['neck'][1]; rn = .058
    ring = lambda k, off, dy=0.: np.stack([np.sin(a) * (r * (1 - k * lean) + off), y + height * k * (1 - .28 * step(1.2, .3, np.abs((a + np.pi) % (2 * np.pi) - np.pi))) + dy, o[2] + np.cos(a) * (r * (1 - k * lean) + off) + .004 * k], 1); R = np.stack([ring(-.35, .002), ring(0, .004), ring(.5, .005), ring(.95, .004), ring(1.02, .001), ring(.95, -.002), ring(.4, -.0015)]); T, G = loft(R); w = c.near(R[1]); hd = w[:, BI['head']].copy(); w[:, BI['head']] = 0; w[:, BI['neck']] += hd; c.put(T, G, np.tile(w, (7, 1)), 0xffffff, rough, kind=kind); return R

# ---------------------------------------------------------------- skirts and sandals
def _hull(P, z0, n):
    """Radius of the convex outline of points around the axis (0, z0)."""
    a = np.arange(n) / n * 2 * np.pi; d = np.stack([np.sin(a), np.cos(a)], 1); s = (np.stack([P[:, 0], P[:, 2] - z0], 1) @ d.T).max(0); out = np.full(n, 9.) # support function to radius
    for i in range(n): c = np.cos(a - a[i]); k = c > .2; out[i] = (s[k] / c[k]).min()
    return out
def skirt_mesh(PV, J, length, flare, pleats, amp, n=72, m=15, waist=None, top=.012):
    """Rings from the waist to the hem: they follow the hips, then fall and open in folds."""
    B = PV[:mh.NBODY]; body = np.unique(FB[BODYF['body']]); B = B[body]; y0 = B[:, 1].min(); w = J['spine'][1] - .035 if waist is None else waist; hip = J['hips'][1] - .03; hem = w - length; a = np.arange(n) / n * 2 * np.pi; z0 = J['hips'][2] + .012; rings = []; last = None
    for t in np.linspace(0, 1, m) ** .9:
        y = w - length * t; q = B[(np.abs(B[:, 1] - y) < .016) & (np.abs(B[:, 0]) < .24)]; q = q[(q[:, 1] > J['thighL'][1] - .5) & ~((np.abs(q[:, 0]) > .19) & (q[:, 1] > hip))]; r = _hull(q, z0, n) + top if len(q) > 3 else last; fall = step(hip - .03, hem, y); low = max(0., (hip - y) / max(hip - hem, 1e-6)); r = np.maximum(r, last) if last is not None and y < hip + .03 else r; r = r + (flare * low / max(m - 1, 1) * 1.6 if last is not None else 0); last = r; ph = a * pleats + 1.1 * np.sin(2 * a + .4) + .6 * np.cos(3 * a) + .35 * low; f = np.sin(ph); f = np.sign(f) * np.abs(f) ** .8; g = np.sin(ph * 2 + 1.3 + np.sin(a * 4)); R = r + amp * (low ** .9 * (f + .35 * g) + .10 * np.sin(ph * 2) * step(0, .12, t)); rings.append(np.stack([np.sin(a) * R, np.full(n, y) - .006 * low * f * .4, z0 + np.cos(a) * R], 1))
    return np.array(rings)
def _skirt_uv(m, n): T = np.stack(np.meshgrid(np.arange(n + 1) / n, 1 - np.linspace(0, 1, m) * .6, indexing='xy'), -1).reshape(-1, 2); F = grid(m, n, False, True); i, j = np.divmod(F, n); FT = i * (n + 1) + j; w = FT % (n + 1); wrap = w.max(1) - w.min(1) > n / 2; FT[wrap] += np.where(w[wrap] == 0, n, 0); return F, FT, T
def skirt(c, piece, length=.50, flare=.09, pleats=9, amp=.011, kind=BOTTOM, rough=.85, waist=None):
    R = skirt_mesh(c.PV, c.J, length, flare, pleats, amp, waist=waist); m, n, _ = R.shape; F, FT, T = _skirt_uv(m, n); P = R.reshape(-1, 3); G = outward(P, F, R.mean((0, 1))); FT = FT if G is F else FT[:, ::-1]; low = np.clip((c.J['hips'][1] - P[:, 1]) / .34, 0, 1); side = step(-.085, .085, P[:, 0]); w = np.zeros((len(P), NB)); k = .86 * step(0, 1, low); w[:, BI['thighL']] = k * side; w[:, BI['thighR']] = k * (1 - side); up = step(0, .12, P[:, 1] - c.J['hips'][1]); w[:, BI['spine']] = (1 - k) * up * .6; w[:, BI['hips']] = 1 - w.sum(1); c.skinned(piece, P, G, FT, T, w, kind, rough, 'cloth'); c.worn[piece] = (P, G)
    hem = R[-1]; o = hem.mean(0); i1 = o + (hem - o) * [.985, 1, .985] + [0, .001, 0]; i2 = o + (R[-2] - R[-2].mean(0)) * [.965, 1, .965] + [0, R[-2][:, 1].mean() - o[1], 0]; Q = np.concatenate([hem, i1, i2]); F2 = grid(3, n, False, True); q = Q[F2]; nn = np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1]); F2 = F2 if ((q.mean(1) - o)[:, [0, 2]] * nn[:, [0, 2]]).sum() < 0 else F2[:, ::-1]; c.put(Q, F2, np.tile(w[-n:], (3, 1)), 0x8a8a8a, rough, kind=kind)
def _sole(P):
    from scipy.spatial import ConvexHull
    h = P[ConvexHull(P[:, [0, 2]]).vertices][:, [0, 2]]; return h
def sandals(c, tint=0x1c1d1f, strap=0xffffff, kind=SHOES, thick=.017, straps='dedo'):
    """Flip-flops: a sole with the outline of the foot and two straps from between the toes."""
    foot = np.unique(FB[BODYF['foot']])
    for s in 'LR':
        sg = 1 if s == 'L' else -1; P = c.PV[foot]; P = P[P[:, 0] * sg > 0]; y = P[:, 1].min(); low = P[P[:, 1] < y + .028]; H = _sole(low); cen = H.mean(0); n = 44; a = np.arange(n) / n * 2 * np.pi; d = np.stack([np.sin(a), np.cos(a)], 1); r = np.array([max((H - cen) @ (e / 1)) for e in d]); rad = np.array([min(r[k] / max(np.cos(a[k] - a[i]), 1e-3) for k in range(n) if np.cos(a[k] - a[i]) > .3) for i in range(n)]) + .005; out = cen + d * rad[:, None]; toe = np.clip((out[:, 1] - cen[1]) / .12, 0, 1) ** 3 * .004; ring = lambda f, h: np.stack([cen[0] + (out[:, 0] - cen[0]) * f, y + h + toe, cen[1] + (out[:, 1] - cen[1]) * f], 1)
        R = np.stack([ring(.97, -thick), ring(1., -thick + .003), ring(1., -.003), ring(.985, .0002)]); Q, F = loft(R, True, True); k = step(c.J['toe' + s][2] - .02, c.J['toe' + s][2] + .02, Q[:, 2]); w = np.zeros((len(Q), NB)); w[:, BI['toe' + s]] = k; w[:, BI['foot' + s]] = 1 - k; c.put(Q, F, w, 0xffffff, .8, kind=kind)
        t = bvh(c.PV[:mh.NBODY], FB[BODYF['foot']]); g = np.array([c.J['toe' + s][0] - sg * .020, 0, P[:, 2].max() - .038]); top = lambda x, z: (lambda q: q[1] if q is not None else y + .03)(cast(t, [x, y + .3, z], [0, -1, 0])[0]); ends = [(P[np.abs(P[:, 2] - (g[2] - .075)) < .012][:, 0].min() - .001, g[2] - .080), (P[np.abs(P[:, 2] - (g[2] - .075)) < .012][:, 0].max() + .001, g[2] - .080)]
        for ex, ez in ends:
            L = [[g[0], y + .002, g[2]], [g[0], top(g[0], g[2]) + .002, g[2] - .002]]
            for u in (.25, .5, .75, .92): x, z = g[0] + (ex - g[0]) * u ** .8, g[2] + (ez - g[2]) * u; L.append([x, top(x, z) + .0025, z])
            L.append([ex, y + .004, ez]); Q, F = tube(L, [.003, .0035, .005, .0065, .007, .007, .006], 6); w = np.zeros((len(Q), NB)); k = step(c.J['toe' + s][2] - .02, c.J['toe' + s][2] + .02, Q[:, 2]); w[:, BI['toe' + s]] = k; w[:, BI['foot' + s]] = 1 - k; c.put(Q, F, w, 0xffffff, .6, kind=kind if strap is None else PROP) if strap is None else c.put(Q, F, w, strap, .6)
def watch(c, side='L', tint=0x17181a, face=0xe8e4d8):
    t = bvh(c.PV[:mh.NBODY], FB[BODYF['body']]); a, b = c.J['fore' + side], c.J['hand' + side]; d = unit(b - a); o = a + (b - a) * .90; x = unit(np.cross(d, FRONT)); z = np.cross(x, d); n = 20; q = np.arange(n) / n * 2 * np.pi; C = []
    for k in q: e = x * np.cos(k) + z * np.sin(k); p = cast(t, o + e * .12, -e, .12)[0]; C.append(np.linalg.norm(p - o) if p is not None else .028)
    r = np.array(C) + .001; ring = lambda s, off: o + d * s + (np.cos(q)[:, None] * x + np.sin(q)[:, None] * z) * (r + off)[:, None]; w = np.zeros(NB); w[BI['twF' + side]] = .7; w[BI['hand' + side]] = .3; P, F = loft(np.stack([ring(-.010, 0), ring(-.010, .0025), ring(.010, .0025), ring(.010, 0)])); c.put(P, F, w, tint, .5); e = unit(np.array([1. if side == 'L' else -1., .3, 0])); e = unit(e - d * (e @ d)); p = cast(t, o + e * .12, -e, .12)[0]; R = np.stack([unit(np.cross(d, e)), d, e], 1); Q, G = rbox([.017, .017, .004], .0035, 1); c.put(Q @ R.T + p + e * .004, G, w, 0x9a9ea3, .25, .9); Q, G = rbox([.0135, .0135, .001], .0009); c.put(Q @ R.T + p + e * .0083, G, w, face, .15)
def bun(c, at=(0, .045, -.105), r=.036, kind=HAIR):
    """Knot of hair at the back of the head."""
    o = np.array([0, c.eye + at[1], c.J['head'][2] + at[2] + .03]); n, m = 22, 12; a = np.arange(n) / n * 2 * np.pi; e = np.linspace(-np.pi / 2, np.pi / 2, m); sw = a[None] + .5 * np.sin(e)[:, None]; b = r * (1 + .05 * np.sin(5 * sw)); P = np.stack([np.cos(e)[:, None] * np.cos(sw) * b, np.cos(e)[:, None] * np.sin(sw) * b, np.sin(e)[:, None] * b * .72], -1); d = unit(np.array([0, .30, -1.])); X = np.array([1., 0, 0]); Y = np.cross(d, X); P = P @ np.stack([X, Y, d]) + o; F = outward(P.reshape(-1, 3), grid(m, n, False, True), o); T = np.stack(np.meshgrid(np.linspace(0, 4, n), np.linspace(0, .999, m), indexing='xy'), -1).reshape(-1, 2) % 1; c.used['sw_hair'] = 1; uv, lay = A.p['sw_hair'].map(Q1, U1); lo, hi = uv.min(0), uv.max(0); c.m.add(P.reshape(-1, 3), F, F, lo + (hi - lo) * T, np.full(len(T), lay[0]), c.rigid(n * m), kind, .55, 'hair')
def kit(c, on, y=.046, gun=True):
    """Duty belt: holster on the right, two magazine pouches, cuffs, torch and radio."""
    belt(c, on, y, .023, .0035, 0x121315, None); at = lambda a, dy=0.: onbelt(c, a, dy); p = at(0); box(c, p, [.030, .021, .005], .003, 0x1d1f22, .35, n=1); box(c, p, [.020, .013, .0015], .001, 0x33363a, .3, push=.0105)
    if gun: holster(c, at(-92))
    for a in (30, 47): pouch(c, at(a, -.004), .020, .036, .012, 0x141518)
    pouch(c, at(-42, -.004), .026, .026, .012, 0x141518); pouch(c, at(-138, -.006), .034, .038, .015, 0x141518); q = at(72, -.03); P, F = tube([q[0] + q[1] @ [0, -.075, .018], q[0] + q[1] @ [0, .025, .018], q[0] + q[1] @ [0, .032, .018], q[0] + q[1] @ [0, .062, .018]], [.012, .012, .017, .017], 10); c.put(P, F, c.near(q[0][None])[0], 0x101113, .45)
def carrier(c, shirt, front, back, vest='colete_placa', crest=None, tint=0x1b1e22):
    """Plate carrier with name strips, three magazine pouches, a radio and the straps of the shoulders."""
    shell(c, vest, shirt); on = (shirt, vest); c.on = (vest,); t = c.tree(on); J = c.J; nk, hip = J['neck'][1], J['hips'][1]; H = nk - hip
    pad(c, t, chestspot(c, on, 0, H - .165), piece=front); pad(c, t, backspot(c, on, 0, H - .185), piece=back)
    for i in (-1, 0, 1):
        x = i * .078; at = chestspot(c, on, x, .152); pad(c, t, at, (.034, .050), .021, tint=tint, rough=.86, e=.006); pad(c, t, at, (.0355, .021), .0255, tint=tint, rough=.86, e=.004, off=(0, .034)); pad(c, t, at, (.007, .030), .0275, tint=0x0e0f11, rough=.7, e=.002, off=(0, .012))
    radio(c, chestspot(c, on, .088, H - .262)); c.on = None
def safety(c, shirt, back=None, vest='colete_ref', trim=0x3a3c3f, radio_=False):
    """Cloth safety vest with silver bands, with a sign on the back."""
    shell(c, vest, shirt, gap=.0075, thick=.0024, bevel=.010, smooth=12, edge=.0022, rough=.72, trim=trim, weight=.35); on = (shirt, vest); c.on = (vest,); H = c.J['neck'][1] - c.J['hips'][1]
    if back: pad(c, c.tree(on), backspot(c, on, 0, H - .185), piece=back)
    if radio_: radio(c, chestspot(c, on, -.105, H - .205))
    c.on = None
def crested(c, shirt, back, front):
    """Company shirt: a print between the shoulder blades and a small badge on the heart."""
    H = c.J['neck'][1] - c.J['hips'][1]; t = c.tree((shirt,)); pad(c, t, backspot(c, (shirt,), 0, H - .185), piece=back); pad(c, t, chestspot(c, (shirt,), .078, H - .150), piece=front, size=.62)
def pochete(c, on, tint=0x17191c):
    """Bum bag worn across the chest: strap over the left shoulder, soft pouch with two zips in front."""
    t = c.tree((on,)); n = 64; a = np.arange(n) / n * 2 * np.pi; e2 = unit(np.array([.52, .86, 0])); o = np.array([-.012, c.J['chest'][1] - .03, c.J['chest'][2] + .012]); C = []
    for q in a: d = FRONT * np.cos(q) + e2 * np.sin(q); p, m = outer(t, o, d, .42, .05); C.append(np.linalg.norm(p - o))
    r = np.array(C); f = np.fft.rfft(r); f[14:] = 0; r = np.maximum(np.fft.irfft(f, n), r - .002) + .002; D = FRONT * np.cos(a)[:, None] + e2 * np.sin(a)[:, None]; side = unit(np.cross(FRONT, e2)); ring = lambda w, h: o + D * (r + h)[:, None] + side * w; P, F = loft(np.stack([ring(-.014, 0), ring(-.014, .0022), ring(.014, .0022), ring(.014, 0)])); w = c.near(ring(0, 0)); c.put(P, F, np.tile(w, (4, 1)), tint, .75)
    H = c.J['neck'][1] - c.J['hips'][1]; at = chestspot(c, (on,), -.020, H - .235); pad(c, t, at, (.088, .052), .038, tint=tint, rough=.8, e=.016, sag=.004); pad(c, t, at, (.070, .034), .046, tint=0x23262b, rough=.8, e=.010, off=(0, -.008)); pad(c, t, at, (.074, .0022), .0405, tint=0x8f9296, rough=.4, e=.001, off=(0, .032), metal=.6); pad(c, t, at, (.056, .0018), .0485, tint=0x8f9296, rough=.4, e=.001, off=(0, .016), metal=.6)
def curls(c, name='afro01', n=5, thick=.011):
    """Tight curls in depth: copies of the hair surface, each one a little further out and showing only the higher coils."""
    import build
    from scipy.spatial import cKDTree
    p = W.PARTS[name]; g = p.g; f = W.geo_parts(g)[1]; F, FT = g['F'][f], g['FT'][f]; uv, lay = A.p[p.piece].map(FT, p.T); P, _ = c.worn[name]; N = build.normals(P, F); e = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); u, k = np.unique(e, axis=0, return_counts=True); b = P[u[k == 1]]; rim = np.concatenate([b[:, 0] * (1 - q) + b[:, 1] * q for q in (0, .33, .66)]); d = cKDTree(rim).query(P)[0]; soft = .15 + .85 * step(0, .035, d)
    for i in range(1, n + 1): q = i / n; c.m.add(P + N * (thick * q * soft)[:, None], F, FT, uv, lay, c.ww[name], p.kind, p.rough, 'hair', .02 + .44 * q ** 1.15, (.55 + .45 * q,) * 3, blocks=False)
def backspot(c, on, x, y):
    """Like chestspot, seen from behind; x still grows to the left of the person."""
    t = c.tree(on); Y = c.J['hips'][1] + y; ns = []; p, n = cast(t, [x, Y, -1.], [0, 0, 1])
    for dx in (-.03, 0, .03):
        for dy in (-.03, 0, .03): q, m = cast(t, [x + dx, Y + dy, -1.], [0, 0, 1]); ns.append(m) if m is not None else None
    n = unit(np.sum(ns, 0)); r = unit(np.cross(UP, n)); return p, np.stack([r, np.cross(n, r), n], 1)
def badge(c, on, tint=0x2f7f86):
    """Lanyard with an identity card."""
    low = lanyard(c, on, tint); at = chestspot(c, (on,), 0, low - .046 - c.J['hips'][1]); face = lambda h, off, col, z=.0063, ro=.35: box(c, at, [*h, .0002], .0002, col, ro, push=z, off=off, n=1)
    box(c, at, [.027, .042, .0012], .001, 0xf2f1ec, .35, push=.005, n=1); face([.0265, .010], (0, .031), tint); face([.011, .013], (0, .004), 0xc9b8a4); face([.0062, .0062], (0, .0065), 0x7a5640, .0066); face([.0095, .0045], (0, -.0045), 0x3a4a5c, .0066); face([.017, .0020], (0, -.019), 0x55595e); face([.012, .0015], (0, -.027), 0x9a9da1); box(c, at, [.006, .007, .0022], .002, 0x8f9296, .3, push=.004, off=(0, .049), metal=.6, n=1)
def sling(c, on, tint=0x17191c, bag=ACC):
    """Courier's bag: a strap across the chest and a soft box on the back."""
    t = c.tree((on,)); n = 64; a = np.arange(n) / n * 2 * np.pi; e2 = unit(np.array([.60, .80, 0])); o = np.array([-.018, c.J['chest'][1] - .02, c.J['chest'][2] + .015]); C, N = [], []
    for q in a: d = FRONT * np.cos(q) + e2 * np.sin(q); p, m = outer(t, o, d, .42, .05); C.append(np.linalg.norm(p - o)); N.append(m)
    r = np.array(C); f = np.fft.rfft(r); f[14:] = 0; r = np.maximum(np.fft.irfft(f, n), r - .002) + .002; D = FRONT * np.cos(a)[:, None] + e2 * np.sin(a)[:, None]; side = unit(np.cross(FRONT, e2)); ring = lambda w, h: o + D * (r + h)[:, None] + side * w; P, F = loft(np.stack([ring(-.019, 0), ring(-.019, .0022), ring(.019, .0022), ring(.019, 0)])); w = c.near(ring(0, 0)); c.put(P, F, np.tile(w, (4, 1)), tint, .75)
    q = o + np.array([.015, -.01, 0]); p, m = outer(t, q, -FRONT, .42, .05); m = unit(np.array([0, m[1] * .5, m[2]])); R = np.stack([unit(np.cross(UP, m)), np.cross(m, unit(np.cross(UP, m))), m], 1); at = (p, R); box(c, at, [.135, .165, .052], .030, 0xffffff, .62, push=.050, kind=bag, n=3); box(c, at, [.100, .070, .012], .010, 0xd8d8d8, .62, push=.106, off=(0, -.062), kind=bag, n=2); box(c, at, [.126, .003, .050], .003, 0x111214, .5, push=.052, off=(0, .098)); box(c, at, [.070, .010, .002], .0015, 0xe9e4da, .35, push=.1035, off=(0, .056))
def gloves(c, tint, rough=.55, thick=.0014):
    """Hands in tight leather gloves with a cuff."""
    import build
    f = BODYF['hand']; F = FB[f]; N = build.normals(c.PV[:mh.NBODY], FB); P = c.PV[:mh.NBODY] + N * thick; c.put(P, F, pose.W0[:mh.NBODY], tint, rough); return P
