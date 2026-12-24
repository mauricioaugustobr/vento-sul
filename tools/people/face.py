"""Faces: what makes a head somebody. `shape` turns a short recipe into morph targets and gives every face its own small asymmetry,
`refine` doubles the mesh of the head, `gloss` says where skin shines, and `features` sculpts and paints what is finer than the mesh:
lip lines, lid margins, creases, wrinkles, brows drawn hair by hair, moles and the uneven colour of living skin."""
import zlib
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
import mh, atlas, wardrobe as W
from wardrobe import FB, BODYF, blur, mblur, bump, rnd, step

GROUPS = ('cheek', 'chin', 'ears', 'eyebrows', 'eyes', 'forehead', 'head', 'mouth', 'neck', 'nose')
ASYM = [f'asym/asym-{n}' for n in ('brown-1', 'brown-2', 'cheek-1', 'cheek-2', 'ear-1', 'ear-2', 'eye-1', 'eye-3', 'eye-5', 'eye-7', 'jaw-1', 'jaw-2', 'jaw-3', 'mouth-1', 'mouth-2', 'nose-1', 'nose-2', 'nose-3', 'nose-4', 'temple-1', 'temple-2', 'top-1', 'top-2')]
def shape(recipe, seed, uneven=1.):
    """'cheek-bones .4 nose-hump .2' -> morph targets, plus the asymmetry that every real face has."""
    q = recipe.split(); out = {}
    for n, v in zip(q[::2], q[1::2]):
        for g in GROUPS:
            try: mh.resolve(f'{g}/{n}', float(v))
            except KeyError: continue
            out[f'{g}/{n}'] = float(v); break
        else: raise KeyError(n)
    r = rnd(zlib.crc32(seed.encode()))
    for n in ASYM:
        k = float(r.normal(0, .30)) * uneven
        if abs(k) > .06: out[n] = float(np.clip(k, -.65, .65))
    return out

# ---------------------------------------------------------------- mesh
def refine(P, N, F, flat=None):
    """Splits every quad in four. New points lie on the curve through the old ones (from their normals), so nothing shrinks; edges between two `flat` vertices stay straight."""
    n = len(P); e = np.stack([F, np.roll(F, -1, 1)], -1); k = np.sort(e.reshape(-1, 2), 1); u, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1, 4); a, b = u[:, 0], u[:, 1]; d = P[b] - P[a]
    M = (P[a] + P[b]) / 2 + (-(d * N[a]).sum(1, keepdims=True) * N[a] + (d * N[b]).sum(1, keepdims=True) * N[b]) / 8
    if flat is not None: s = flat[a] & flat[b]; M[s] = (P[a[s]] + P[b[s]]) / 2
    C = M[inv].sum(1) / 2 - P[F].sum(1) / 4; Q = np.concatenate([P, M, C]); m = inv + n; c = np.arange(len(F)) + n + len(u)
    G = np.concatenate([np.stack([F[:, i], m[:, i], c, m[:, i - 1]], 1) for i in range(4)]); return Q, G, (u, inv, F)
def carry(A, R):
    """Any value of the old vertices on the refined ones."""
    u, inv, F = R; A = np.asarray(A, float); return np.concatenate([A, (A[u[:, 0]] + A[u[:, 1]]) / 2, A[F].mean(1)])
def loop(a, b):
    """Edges that two parts of the body share, as vertex pairs."""
    E = lambda k: {tuple(sorted(q)) for f in FB[BODYF[k]] for q in ((f[0], f[1]), (f[1], f[2]), (f[2], f[3]), (f[3], f[0]))}
    return np.array(sorted(E(a) & E(b)))
_L = {}
def rim(k):
    if k not in _L: _L[k] = loop('head', k)
    return _L[k]
def eyes(V): return (mh.cube(V, 'l-eye') + mh.cube(V, 'r-eye')) / 2
def marks(V):
    """Positions on this head, relative to the middle between the eyes: mouth line, half width of the mouth, wings of the nose."""
    e = eyes(V); q = V[np.unique(rim('mouth'))] - e; i, d = mh.target('nose/nose-flaring-incr'); w = np.linalg.norm(d, axis=1); j = i[(w > w.max() * .5) & (i < mh.NBODY)]; a = V[j] - e; i, d = mh.target('nose/nose-point-up'); w = np.linalg.norm(d, axis=1); t = V[i[(w > w.max() * .5) & (i < mh.NBODY)]] - e
    return dict(e=e, my=q[:, 1].mean(), mw=q[:, 0].max(), ny=a[:, 1].mean(), ax=a[:, 0].max(), tip=t.mean(0), ex=abs(mh.cube(V, 'l-eye')[0]))
def gloss(V, base=.52):
    """Roughness of the skin: oily forehead and nose, damp lips and lids, dry neck."""
    k = marks(V); P = V[:mh.NBODY] - k['e']; g = np.full(len(P), base); G = lambda c, s: np.exp(-(((np.abs(P[:, [0]]) if c[0] else P[:, [0]]) * [1, 0, 0] + P * [0, 1, 1] - c) ** 2 / np.square(s)).sum(1))
    g -= .10 * G([0, .045, .02], [.030, .022, .03]) + .13 * G(k['tip'], [.012, .016, .014]) + .05 * G([.030, .012, .015], [.018, .008, .02]) + .04 * G([.045, -.022, 0], [.014, .012, .03]); g += .07 * step(-.085, -.12, P[:, 1]); d = cKDTree(P[np.unique(rim('mouth'))]).query(P)[0]; return g - .16 * step(.0085, .004, d)

def throat(V, c):
    """Light hardly gets past the lips: the inside of the mouth is dim at the edge and dark behind it."""
    P = V[:mh.NBODY]; d = cKDTree(P[np.unique(rim('mouth'))]).query(P)[0]; k = np.clip(1 - d / .010, 0, 1)[:, None]; return carry(np.array([.07, .035, .035]) + k ** 2 * np.array([.36, .22, .22]), c)
# ---------------------------------------------------------------- texture
def _pts(V, k):
    """Points every fifth of a millimetre along the shared edges of two body parts."""
    E = rim(k); a, b = V[E[:, 0]], V[E[:, 1]]; n = np.maximum(2, (np.linalg.norm(b - a, axis=1) / .0002).astype(int)); return np.concatenate([a[i] + (b[i] - a[i]) * np.linspace(0, 1, n[i])[:, None] for i in range(len(E))])
def _curve(q, n=160):
    from scipy.interpolate import PchipInterpolator
    q = np.array(q, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; t /= t[-1]; return PchipInterpolator(t, q)(np.linspace(0, 1, n))
def noise(shape, s, seed):
    a = ndi.gaussian_filter(rnd(seed).standard_normal(shape).astype(np.float32), s, mode='wrap'); return a / a.std()
def features(V, seed, age=30, brow=None, browk=1., dark=0., red=1., shade=0., moles=3, bag=.3, fold=.0055, lips=None, creases=1.):
    """Paints one face on its texels. V = reference body, dark 0..1 = how much melanin, shade = shaved beard, fold = height of the lid crease, lips = tint."""
    from paint import strokes, _lay
    s0 = zlib.crc32(seed.encode()) % 100000
    def paint(r):
        p = r['p']; I, X = p.pos(); m = I >= 0; K = marks(V); e = K['e']; ys, xs = np.nonzero(m & (X[..., 2] - e[2] > -.115) & (X[..., 1] - e[1] > -.115)); Q = X[ys, xs] - e; n = len(Q); den = p.den; NN = p.nrm()[ys, xs]; out = lambda v: _put(v, ys, xs, m.shape); mir = np.abs(Q[:, 0]); s = np.sign(Q[:, 0]) + (Q[:, 0] == 0); H = np.zeros(n); col = np.ones((n, 3)); front = NN[:, 2] > .15; T2 = cKDTree(Q[front][:, :2]); F3 = Q[front]
        gauss = lambda c, z: np.exp(-(((np.stack([mir if c[0] else Q[:, 0], Q[:, 1], Q[:, 2]], 1) - c) / z) ** 2).sum(1)); my, mw, ny, ax, tip, ex = (K[k] for k in ('my', 'mw', 'ny', 'ax', 'tip', 'ex')); g = rnd(s0)
        def crease(q, depth, width=.0008, both=True, wave=.0004, soft=.12):
            """A furrow with raised edges along a line in the front view."""
            for side in ((1, -1) if both else (1,)):
                c = _curve(q); c = c + ndi.gaussian_filter1d(g.standard_normal((len(c), 2)), 14, axis=0) * wave * 7; c[:, 0] *= side; c3 = F3[T2.query(c)[1]]; d, i = cKDTree(c3).query(Q, distance_upper_bound=.008); ok = np.isfinite(d); t = i[ok] / len(c3); z = np.clip(np.minimum(t, 1 - t) / soft, 0, 1) ** .7 * (1 + .25 * np.sin(t * 23 + s0)); w = width * (1 + .4 * np.sin(t * 9 + 1.7 * s0)); q_ = d[ok] / w; H[ok] += depth * z * (-np.exp(-q_ ** 2) + .32 * np.exp(-((q_ - 2.1) / 1.2) ** 2)); col[ok] *= 1 - (np.exp(-(q_ / 1.1) ** 2) * z * min(.34, depth * 480))[:, None] * np.array([.55, .72, .74])
        old = np.clip((age - 28) / 40, 0, 1.1) * creases
        # --- lids: dark damp margin, crease above, fold below
        lid = _pts(V, 'socket') - e; d, i = cKDTree(lid).query(Q, distance_upper_bound=.02); d = np.minimum(d, .02); up = Q[:, 1] > lid[np.minimum(i, len(lid) - 1)][:, 1] - .0002; rimu = np.exp(-(d / .0011) ** 2) * up; riml = np.exp(-(d / .0009) ** 2) * ~up; col *= 1 - rimu[:, None] * np.array([.62, .74, .76]); col *= 1 - riml[:, None] * np.array([.10, .42, .42]); col *= 1 - (np.exp(-(d / .0045) ** 2) * up)[:, None] * np.array([.16, .24, .24])
        L = lid[lid[:, 0] > 0]; x0, x1 = L[:, 0].min(), L[:, 0].max(); xx = np.linspace(x0 + .001, x1 + .0025, 9); top = np.array([L[np.abs(L[:, 0] - min(x, x1 - .0006)) < .0012][:, 1].max() for x in xx]); bot = np.array([L[np.abs(L[:, 0] - min(x, x1 - .0006)) < .0012][:, 1].min() for x in xx]); u = np.linspace(0, 1, 9)
        crease(np.stack([xx, top + fold * np.sin(np.pi * np.clip(u * .92 + .06, 0, 1)) ** .55], 1), .00055, .0009, wave=.0001, soft=.2); crease(np.stack([xx, bot - .0035 - .0030 * np.sin(np.pi * u) - .001 * u], 1), .00018 + .00030 * bag + .0002 * old, .0010, wave=.0002)
        if bag > .3: crease(np.stack([xx - .002, bot - .0095 - .0050 * np.sin(np.pi * u ** .8)], 1), .00045 * (bag - .2) + .0002 * old, .0016)
        col *= 1 - (gauss([ex - .002, -.0135, .012], [.017, .0075, .03]) * (.35 + .9 * bag))[:, None] * np.array([.10, .16, .11])
        # --- mouth: line between the lips, vermilion with fine lines, raised border, philtrum
        lp = _pts(V, 'mouth') - e; d, i = cKDTree(lp).query(Q, distance_upper_bound=.03); d = np.minimum(d, .03); a = np.clip(mir / mw, 0, 1.2); upl = Q[:, 1] > my + .0018 * a; hU = (.0066 + .0009 * np.exp(-((a - .22) / .12) ** 2) - .0006 * np.exp(-(a / .09) ** 2)) * (1 - a ** 2.6).clip(0) ** .7; hL = .0088 * (1 - a ** 2.4).clip(0) ** .62; h = np.where(upl, hU, hL); lip = step(1.10, .86, d / np.maximum(h, 1e-5)) * (a < 1.02) * (Q[:, 2] > -.004); ln = np.sin((Q[:, 0] + noise((n,), 400, s0 + 3) * .0002) * 2 * np.pi / .00135 + 2.2 * np.sin(Q[:, 0] * 900 + s0)); H += lip * (.00030 + .00011 * ln * step(.0004, .003, d)); H += .00022 * np.exp(-((d - h) / .0008) ** 2) * (a < .95) * (Q[:, 2] > -.004); seam = np.exp(-(d / .0011) ** 2); col *= 1 - seam[:, None] * np.array([.70, .84, .84]); vm = np.array([1.02, .84, .86]) if dark < .5 else np.array([.92, .80, .84]); col *= 1 + (lip * (1 - seam))[:, None] * ((vm if lips is None else vm * lips) * (1 + .10 * ln * .5)[:, None] - 1)
        for q in (1, -1): ridge = np.exp(-((Q[:, 0] - q * .0048) / .0016) ** 2) * step(my + .0075, my + .010, Q[:, 1]) * step(ny - .001, ny - .006, Q[:, 1]) * (Q[:, 2] > .012); H += ridge * .00045
        corner = np.exp(-(((mir - mw - .0008) / .0022) ** 2 + ((Q[:, 1] - my) / .0024) ** 2)) * (Q[:, 2] > -.01); H -= corner * .0005; col *= 1 - corner[:, None] * np.array([.30, .42, .42])
        # --- wings of the nose, nostril shadow, chin
        crease([(ax * .86, ny + .0125), (ax + .0018, ny + .006), (ax + .0012, ny - .003), (ax * .62, ny - .0062)], .00055, .0011, wave=.0001); crease([(0, my - .0172), (.008, my - .0166), (.0165, my - .0140)], .0003 + .0002 * old, .0024, wave=.0002)
        # --- lines that come with the years
        nl = [(ax + .0025, ny + .004), ((ax + mw) / 2 + .0085, (ny + my) / 2 + .001), (mw + .0095, my + .001), (mw + .0085, my - .008)]
        crease(nl, .00016 + .00070 * old, .0017)
        if old > .15:
            for k, (y, w) in enumerate(((.050, .031), (.0595, .036), (.0690, .030))): crease([(-w, y - .004 + g.normal(0, .0008)), (-w * .5, y + .0005), (0, y - .0012), (w * .5, y + .0007), (w, y - .004)], .00075 * old * (1, .85, .6)[k], .0010, both=False)
            crease([(.0052, .019), (.0070, .027), (.0066, .035)], .0007 * old, .0010, soft=.25)
            for q in ((.0575, .010), (.0600, .0005), (.0570, -.0095)): crease([(x1 + .0035, .0004 + q[1] * .25), ((x1 + q[0]) / 2 + .002, q[1] * .7), q], .00065 * old, .0007, soft=.3)
        if old > .5:
            crease([(mw + .0035, my - .003), (mw + .0070, my - .012), (mw + .0065, my - .022)], .0005 * old, .0017, soft=.3); crease([(.044, -.030), (.0515, -.044), (.0495, -.060)], .00022 * old, .0026, soft=.45)
            for k in range(-5, 6): crease([(k * .0036, my + .0085), (k * .0040, my + .0140)], .00035 * old, .0006, both=False, soft=.35)
        # --- colour that blood and sun give
        amt = red * (1 - .55 * dark)
        for c, z, w, a in (([0, tip[1] + .002, tip[2]], [.0105, .010, .014], (1.13, .87, .88), .9), ([.043, -.031, .0], [.019, .016, .03], (1.11, .90, .91), .9), ([0, my - .034, .015], [.014, .010, .02], (1.06, .94, .94), .7), ([.018, ny, .02], [.007, .008, .012], (1.10, .86, .86), .8), ([0, .050, .02], [.040, .020, .04], (1.03, 1.01, .95), .8)): col *= 1 + (gauss(c, z) * amt * a)[:, None] * (np.array(w) - 1)
        if dark: col *= 1 + (gauss([.030, 0, .01], [.021, .016, .03]) * dark)[:, None] * (np.array([.86, .82, .83]) - 1); col *= 1 + (gauss([mw + .002, my, .01], [.013, .013, .02]) * dark)[:, None] * (np.array([.90, .86, .87]) - 1); col *= 1 + (gauss([.036, -.026, .01], [.020, .014, .03]) * dark)[:, None] * (np.array([1.08, 1.05, 1.03]) - 1)
        if shade: col *= 1 - (step(ny + .004, ny - .012, Q[:, 1]) * step(.074, .060, mir) * step(-.112, -.098, Q[:, 1]) * (1 - lip) * shade)[:, None] * np.array([.20, .15, .10])
        C = out(col.astype(np.float32) - 1) + 1; full = m.shape; by, bx = np.nonzero(m.any(1))[0], np.nonzero(m.any(0))[0]; box = np.s_[by[0]:by[-1] + 1, bx[0]:bx[-1] + 1]; small = m[box].shape; f = noise(small, 1.1, s0 + 1) * .022 + noise(small, 3.2, s0 + 2) * .024 + noise(small, 11, s0 + 4) * .020; b = noise(small, 6, s0 + 5) * .018 + noise(small, 24, s0 + 6) * .016; C[box] = C[box] * (1 + f[..., None] * np.array([.8, 1.1, 1.1], np.float32) + b[..., None] * np.array([.7, -1., -1.], np.float32))
        # --- moles
        if moles:
            q = np.nonzero(front & (mir > .012) & (Q[:, 1] > -.095) & (Q[:, 1] < .060) & (lip < .05) & ((mir - ex) ** 2 + Q[:, 1] ** 2 > .021 ** 2))[0]
            for j in g.choice(q, moles): z = g.uniform(.00055, .00115); d = np.linalg.norm(Q - Q[j], axis=1); k = step(1.5, .7, d / z) * g.uniform(.45, .8); C[ys, xs] *= 1 - k[:, None] * np.array([.62, .80, .88]); H += k * z * .22
        r['rgb'] = (r['rgb'] * C).astype(np.float32); hh = out(H.astype(np.float32)); r['n'] = r['n'] + bump(blur(hh, .7) * den, 1.)
        # --- brows, hair by hair under the cards
        if brow:
            q = W.PARTS[brow]; bp = W.A.p[q.piece]; al = bp.make(bp)['mask']; J, Y = cover_of(q, V, al); d, i = cKDTree(Y - e).query(Q, distance_upper_bound=.0022); ok = np.isfinite(d); z = np.zeros(n); z[ok] = J[i[ok]] * step(.0016, .0003, d[ok]); z = blur(out(z.astype(np.float32)), 1.2); lo, hi = .010, .050; flow = lambda x: _brow_flow(x - e, lo, hi); al_, t = strokes(p, np.clip(z * 1.5, 0, 1), flow, 240 * browk, .0040 + .0014 * (browk > .8), .8, s0 + 9, .20, 3); a = np.clip(1 - (1 - al_ * (.62 + .2 * (browk > .8))) * (1 - z * .26 * browk), 0, 1); _lay(r, a, .85 * t, .05)
    return paint
def _put(v, ys, xs, shape): a = np.zeros(shape + v.shape[1:], np.float32); a[ys, xs] = v; return a
def _brow_flow(x, lo, hi): u = np.clip((np.abs(x[:, 0]) - lo) / (hi - lo), 0, 1); return np.stack([np.sign(x[:, 0]) * (.45 + .9 * u), 1.05 - 1.75 * u ** .8, -.35 * u], 1)
def cover_of(part, V, al):
    """Opacity and position of every opaque texel of a card part, fitted to V."""
    g = part.g; P = mh.fit(g, V); F, T = atlas.tris(g['F'][part.f]), atlas.tris(g['FT'][part.f]); S = al.shape[0]; uv = part.T * [S, -S] + [0, S]; I, BC = atlas.cover(uv, T, (S, S)); m = (I >= 0) & (al > .12); X = np.einsum('ij,ijk->ik', BC[m], P[F[I[m]]]); return al[m], X
