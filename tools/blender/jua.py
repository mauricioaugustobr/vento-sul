"""Juá do Sertão: low houses behind tall painted fronts, the great priest on his hill, house of miracles, white church, stone dam and the rock that looks like a hen, covered market with its stalls of pamphlets, hammocks and clay, the straw dance floor and the bonfire of the June feast, a dinosaur and its footprints, wind pump, cistern, goats and donkeys, plants of the dry lands."""
from comum import *
from templos import barroca
from ouroalto import segs
from mato import PLANTAS
from neblina import interior, MAD, MAD2
from boto import colmo, anel_ret, PALHA2, TORA
import feira as Fe
from flora import Cards

TAU = 2 * math.pi; CAL = Mat('f4efe4', .85); BARRO = Mat('a8552f', .9); BARROD = Mat('7d3f24', .92); CANT = Mat('b3a288', .88, 0, 'cantaria'); CIM = Mat('b9b0a0', .9); VERM = Mat('8f3a26', .7); PAU = Mat('6d5038', .9)
FLAGS = ('d94f3d', 'f0c23c', '3d7fd9', '5fb36a', 'e98a3a', 'f4f0e4', 'c2559a')


# ------------------------------------------------------------------ painted fronts
def contorno(w, e, k):
    """Top of the front from left to right, as (x, height)."""
    c = w / 2; A = lambda x0, r, z, a0=math.pi, a1=0., n=11: [(x0 + r * math.cos(t), z + r * math.sin(t)) for t in np.linspace(a0, a1, n)]
    if k == 'escada': return [(0, e * .34), (w * .15, e * .34), (w * .15, e * .62), (w * .31, e * .62), (w * .31, e), (w * .69, e), (w * .69, e * .62), (w * .85, e * .62), (w * .85, e * .34), (w, e * .34)]
    if k == 'sol': r = min(w * .27, e * .62); return [(0, e * .38), (c - r, e * .38)] + A(c, r, e * .38)[1:-1] + [(c + r, e * .38), (w, e * .38)]
    if k == 'bico': return [(0, e * .52), (w * .09, e * .52), (w * .09, e * .3), (w * .3, e * .3), (c, e), (w * .7, e * .3), (w * .91, e * .3), (w * .91, e * .52), (w, e * .52)]
    if k == 'leque': r = w * .16; R_ = w * .34 / 2 * 1.06; return [(0, e * .3)] + A(r, r * .92, e * .3)[0:] + A(c, R_, e * .46)[0:] + A(w - r, r * .92, e * .3)[0:] + [(w, e * .3)]
    if k == 'curva': return [(0, e * .62)] + [(w * .02 + w * .26 * t, e * (.62 - .34 * math.sin(math.pi * t * .5) ** 1.5)) for t in np.linspace(.12, 1, 7)] + [(c - w * .19 * math.cos(math.pi * t / 2), e * (.34 + .66 * math.sin(math.pi * t / 2))) for t in np.linspace(0, 1, 9)] + [(c + w * .19 * math.sin(math.pi * t / 2), e * (.34 + .66 * math.cos(math.pi * t / 2))) for t in np.linspace(.12, 1, 8)] + [(w * .98 - w * .26 * t, e * (.62 - .34 * math.sin(math.pi * t * .5) ** 1.5)) for t in np.linspace(1, .12, 7)] + [(w, e * .62)]
    return [(0, e), (w * .12, e), (w * .12, e * .78), (w * .88, e * .78), (w * .88, e), (w, e)]


def silhueta(F, T, z0, d0, d1, m, L=0):
    """The parapet itself: a slab with that outline."""
    P_ = [(0, 0), (F_w(T), 0)] + T[::-1]; P_ = [p for i, p in enumerate(P_) if i == 0 or math.dist(p, P_[i - 1]) > 1e-5]; n = len(P_); V = [F.p(x, z0 + z, d) for d in (d1, d0) for x, z in P_]
    F.b.add(V, [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], m)


def F_w(T): return max(x for x, _ in T)


def friso(F, T, z0, l, d, m):
    """Raised band that follows the outline."""
    T = [p for i, p in enumerate(T) if i == 0 or math.dist(p, T[i - 1]) > 1e-4]; n = len(T); N_ = []
    for i in range(n - 1): dx, dz = T[i + 1][0] - T[i][0], T[i + 1][1] - T[i][1]; q = math.hypot(dx, dz); N_.append((dz / q, -dx / q))
    I = []
    for i in range(n): a, c = N_[max(0, i - 1)], N_[min(n - 2, i)]; k = max(.35, 1 + a[0] * c[0] + a[1] * c[1]); I.append((T[i][0] + (a[0] + c[0]) / k * l, T[i][1] + (a[1] + c[1]) / k * l))
    V = [F.p(x, z0 + z + .015, d) for x, z in T] + [F.p(x, z0 + z, d) for x, z in I] + [F.p(x, z0 + z, 0) for x, z in I] + [F.p(x, z0 + z + .015, -.24) for x, z in T]; F.b.add(V, [f for i in range(n - 1) for f in ((n + i, n + i + 1, i + 1, i), (2 * n + i, 2 * n + i + 1, n + i + 1, n + i), (i, i + 1, 3 * n + i + 1, 3 * n + i))], m)


def losango(F, x, z, a, h, m, d=.02, e=.07): F.b.add([F.p(x - a, z, d), F.p(x, z - h, d), F.p(x + a, z, d), F.p(x, z + h, d), F.p(x, z, d + e)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], m)


def disco(F, x, z, r, m, d=.02, e=.05, a0=0., a1=TAU, n=18):
    A = np.linspace(a0, a1, n + 1); V = [F.p(x, z, d + e)] + [F.p(x + r * math.cos(t), z + r * math.sin(t), q) for q in (d + e, d) for t in A]; k = n + 1; F.b.add(V, [f for i in range(n) for f in ((0, 1 + i, 2 + i), (1 + i, 1 + k + i, 2 + k + i, 2 + i))], m)


def raio(F, x, z, r0, r1, a, l0, l1, m, d=.02, e=.045):
    u, v = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a)); Q = [(r0, -l0), (r1, -l1), (r1, l1), (r0, l0)]; V = [F.p(x + u[0] * r + v[0] * s, z + u[1] * r + v[1] * s, q) for q in (d + e, d) for r, s in Q]; F.b.add(V, [(0, 1, 2, 3)] + [(i, 4 + i, 4 + (i + 1) % 4, (i + 1) % 4) for i in range(4)], m)


def dentes(F, x0, x1, z, h, n, m, d=.02, e=.035, inv=False):
    s = (x1 - x0) / n
    for i in range(n): a = x0 + s * i; V = [F.p(a, z + (h if inv else 0), q) for q in (d + e, d)] + [F.p(a + s, z + (h if inv else 0), q) for q in (d + e, d)] + [F.p(a + s / 2, z + (0 if inv else h), q) for q in (d + e, d)]; F.b.add(V, [(0, 2, 4), (0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 1, 0)], m)


def plat(L, seed=1, w=8., d=11., k='escada', vao='jpj', H=3.6, e=1.6, andar=1, loja=False):
    """A house of the backlands: the roof hides behind a front with suns, steps, fans and lozenges in relief."""
    P = Prefab(w, d, 0, seed=seed); b, rg = P.b, P.rg; Fs = faces(b, w, d); F = Fs[0]; sh = SHUT[(seed * 2 + 1) % 6]; alt = H * andar + (.15 if andar > 1 else 0); PESO = dict(p=1.25, j=1.4, l=2.7); u = (w - .9) / sum(PESO[c] for c in vao); x = .45; ho = []
    for c in vao: q = PESO[c] * u; ow = dict(p=1.0, j=1.05, l=min(2.6, q - .4))[c]; ho.append((x + q / 2 - ow / 2, .95 if c == 'j' else .02, x + q / 2 + ow / 2, 2.4 if c == 'j' else 2.6, 0)); x += q
    H2 = [((w - .9) / 3 * (i + .5) + .45 - .5, H + .55, (w - .9) / 3 * (i + .5) + .45 + .5, H + 2.5, 0) for i in range(3)] if andar > 1 else []; F.wall(0, 0, w, alt, ho + H2, WALL, L, .18, zs=(.62,))
    for (a, z, c, t, _), v in zip(ho + H2, vao + 'jjj'):
        if v == 'l': F.glaze(a, z, c, t, rg, L, .16, 3, 1, sh, .07, 0, ty='loja')
        else: F.door(a, z, c, t, sh, L, .12, 3 if v == 'p' else 2, 0, 2)
        if L < 2: F.box(a - .13, z if v != 'j' else z - .1, a, t + .13, 0, .05, WALL2); F.box(c, z if v != 'j' else z - .1, c + .13, t + .13, 0, .05, WALL2); F.box(a - .2, t + .02, c + .2, t + .17, 0, .09, WALL2); (F.box(a - .18, z - .14, c + .18, z, 0, .11, WALL2) if v == 'j' else None)
    if L < 2:
        q = [0] + [v for h in ho if h[1] < .5 for v in (h[0] - .13, h[2] + .13)] + [w]; [F.box(a, 0, c, .62, 0, .035, WALL2) for a, c in zip(q[::2], q[1::2]) if c - a > .05]; [F.box(a, 0, a + .26, alt - .2, 0, .07, WALL2) for a in (0, w - .26)]
        F.mould(0, w, alt - .3, CORN, WALL2, False); F.box(0, H - .08, w, H + .1, 0, .08, WALL2) if andar > 1 else None
    else: F.rect(0, alt - .3, w, alt, WALL2, .03); F.rect(0, 0, w, .6, WALL2, .02)
    T = contorno(w, e, k); silhueta(F, T, alt, -.22, .02, WALL, L); c = w / 2; WH = CAL
    if L < 2:
        friso(F, T, alt, .15, .09, WALL2)
        if k == 'escada': losango(F, c, alt + e * .52, .62, e * .30, WALL2); [losango(F, c + s * w * .235, alt + e * .32, .3, e * .16, WH) for s in (-1, 1)]; dentes(F, w * .04, w * .96, alt + .05, .17, int(w * 2.6), WH)
        elif k == 'sol': r = min(w * .27, e * .62); z = alt + e * .38; disco(F, c, z + .02, r * .3, WALL2, a0=0, a1=math.pi, n=10); [raio(F, c, z + .02, r * .37, r * .8, math.pi * (i + .5) / 9, .02, .055, WH) for i in range(9)]; [disco(F, w * (i + .5) / 9, alt + .06, w / 9 * .42, WALL2 if i % 2 else WH, a0=0, a1=math.pi, n=8) for i in range(9)] if L == 0 else None
        elif k == 'bico': disco(F, c, alt + e * .5, e * .17, WH); [raio(F, c, alt + e * .5, e * .2, e * .28, TAU * i / 8, .03, .03, WALL2) for i in range(8)]; dentes(F, w * .1, w * .9, alt + .04, .2, int(w * 2), WALL2); [losango(F, c + s * w * .2, alt + e * .27, .22, .15, WH) for s in (-1, 1)]
        elif k == 'leque': [[raio(F, x0, alt + z0, r * .14, r * .82, math.pi * (i + .5) / 6, .02, r * .085, WH if i % 2 else WALL2) for i in range(6)] for x0, z0, r in ((w * .16, e * .3, w * .147), (c, e * .46, w * .18), (w * .84, e * .3, w * .147))]; F.box(0, alt + .02, w, alt + .12, 0, .07, WH)
        elif k == 'curva': disco(F, c, alt + e * .56, e * .2, WALL2, n=20); disco(F, c, alt + e * .56, e * .1, WH, .07, .03); [losango(F, c + s * w * .14 * j, alt + e * .2, .2, .13, WH) for s in (-1, 1) for j in (1, 2)]
        else: m = int(w / .62); [losango(F, w * .13 + (w * .74) * (i + .5) / m, alt + e * .4, .24, e * .22, WALL2 if i % 2 else WH) for i in range(m)]; F.box(w * .12, alt + e * .08, w * .88, alt + e * .14, 0, .06, WALL2)
        [b.sphere(F.p(q, alt + z + .16, -.1), .15, WALL2, 5, 8) for q, z in (T[0], T[-1])] if L == 0 else None
    if loja: F.box(w * .17, 2.82, w * .83, 3.3, 0, .06, sh) if L < 2 else None; P.sign(F, w * .18, 2.85, w * .82, 3.27, .07, 'shop')
    # the other sides and the roof behind
    yr, zr, zf, zb = -d * .08, alt + 1.75, alt + .12, alt - .12
    for i, Q in ((1, Fs[1]), (3, Fs[3])): S_ = lambda y: (y + d / 2) if i == 1 else (d / 2 - y); G = [(S_(-d / 2), 0), (S_(d / 2), 0), (S_(d / 2), zb), (S_(yr), zr), (S_(-d / 2), zf)]; G = G if i == 1 else G[::-1]; Q.b.add([Q.p(x, z) for x, z in G], [tuple(range(5))], WALL)
    if andar > 1: # what the bare gable is good for: a painted advertisement, seen where the house stands at a corner
        for Q in (Fs[1], Fs[3]): Q.rect(d * .2, H + .35, d * .8, H + 2.15, sh, .012) if L < 2 else None; P.sign(Q, d * .22, H + .5, d * .78, H + 2., .02, 'shop')
    B_ = Fs[2]; hb = [(w * .2, .95, w * .2 + 1., 2.2, 0), (w * .62, .02, w * .62 + .95, 2.3, 0)]; B_.wall(0, 0, w, zb, hb, WALL, L, .1); [B_.door(a, z, c_, t, sh, L, .08, 2, 0, 1) for a, z, c_, t, _ in hb]
    for (y0, z0), (y1, z1), s in (((-d / 2 - .0, zf + .06), (yr, zr + .06), 0), ((d / 2 + .5, zb - .08), (yr, zr + .06), 1)): q = [(-w / 2 - .02, y0, z0), (w / 2 + .02, y0, z0), (w / 2 + .02, y1, z1), (-w / 2 - .02, y1, z1)]; b.add(q, [(0, 1, 2, 3) if s == 0 else (3, 2, 1, 0)], TILE)
    b.tube([(-w / 2, yr, zr + .1), (w / 2, yr, zr + .1)], .1, TILED, 6 if L == 0 else 4) if L < 2 else None
    P.solid(0, 0, 0, w, d, alt + .9); P.light((0, -d / 2 - 1., 2.7), 'ffd9a0', 6); P.h = alt + e; return P


# ------------------------------------------------------------------ the hill
def batina(b, at, h, m, L=0, tris=(11000, 2600, 520)):
    """An old priest in his cassock: hat, walking stick, a book against his chest. at: under the feet, h: height."""
    import sdf as S; import fast_simplification as FS
    def f(p):
        q = p * (1, 1, 1.32); th = np.arctan2(q[:, 2], q[:, 0]); y = p[:, 1]; dob = .013 * np.cos(th * 9 + 1.2 * np.sin(y * 3.1)) * Fe.step(1.0, .15, y) + .006 * np.cos(th * 21 + 2) * Fe.step(.8, .0, y)
        saia = S.union([S.cone(q, (0, .0, 0), (0, .55, 0), .345, .235), S.cone(q, (0, .5, 0), (0, 1.05, 0), .235, .185)], .07) + dob; tronco = S.union([S.ell(p, (0, 1.20, -.005), (.205, .25, .145)), S.ell(p, (0, 1.36, -.01), (.225, .10, .12))], .07); faixa = S.cone(q, (0, 1.0, 0), (0, 1.075, 0), .200, .198); corpo = S.union([S.union([saia, tronco], .05), faixa], .008)
        bd = S.chain(p, [(-.205, 1.385, -.01), (-.295, 1.12, -.03), (-.262, .96, .17)], [.078, .070, .074], .03); be = S.chain(p, [(.205, 1.385, -.01), (.300, 1.13, .00), (.150, 1.055, .185)], [.078, .070, .072], .03); br = S.union([bd, be], .02)
        md = S.union([S.ell(p, (-.262, .945, .235), (.038, .044, .050)), S.ell(p, (-.262, .925, .262), (.034, .040, .022))], .015); me = S.union([S.ell(p, (.095, 1.075, .222), (.052, .032, .034)), S.ell(p, (.050, 1.090, .232), (.040, .030, .020))], .015); livro = S.box(p, (.045, 1.115, .195), (.062, .085, .016), .006); beng = S.union([S.cone(p, (-.266, .0, .285), (-.262, .97, .250), .0135, .0125), S.chain(p, [(-.262, .97, .250), (-.262, 1.015, .235), (-.262, 1.02, .195), (-.262, .985, .172)], [.013, .013, .013, .013], .006)], .005)
        gola = S.cone(p, (0, 1.42, .0), (0, 1.475, .008), .076, .066); bot = S.union([S.ell(p, (0, 1.36 - i * .095, .137 + .012 * math.sin(i * .5) - .0 * i), (.011, .011, .009)) for i in range(4)], .002); d = S.union([corpo, br], .030); d = S.union([d, md, me, livro], .008); return S.union([d, beng, gola, bot], .006)
    V, F = S.mesh(f, (-.42, -.01, -.33), (.42, 1.52, .36), .0125 if L == 0 else .02); V, F = FS.simplify(V.astype(np.float32), F.astype(np.int32), target_count=tris[L], agg=4); V = V.astype(float); k = h / 1.80; at = np.asarray(at, float); b.add([tuple(at + np.array((x, -z, y)) * k) for x, y, z in V], [tuple(int(i) for i in t) for t in F], m)
    # the head with its hat comes from a person of the game
    q = os.path.join(HERE, '..', '..', 'assets-src', 'estatuas', 'guarda' + ('.bin' if L == 0 else '.2.bin')); d = open(q, 'rb').read(); n, t = np.frombuffer(d, '<u4', 2); Q = np.frombuffer(d, '<f4', n * 3, 8).reshape(-1, 3).astype(float); I = np.frombuffer(d, '<u4', t * 3, 8 + n * 12).reshape(-1, 3); Q[:, 2] -= Q[:, 2].min(); Q *= 1.86 / Q[:, 2].max(); topo = Q[Q[:, 2] > 1.72]; cx, cy = topo[:, 0].mean(), topo[:, 1].mean(); ok = (Q[:, 2] > 1.485) & (np.abs(Q[:, 0] - cx) < .20) & (np.abs(Q[:, 1] - cy) < .22); I = I[ok[I].all(1)]
    X = np.c_[(Q[:, 0] - cx) * 1.0, (Q[:, 1] - cy) - .012, Q[:, 2] - .058]; key, inv = np.unique(np.round(X, 4), axis=0, return_inverse=True); inv = inv.reshape(-1); T = inv[I]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; _, lab = connected_components(coo_matrix((np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), shape=(len(key), len(key))), directed=False); alto = np.zeros(lab.max() + 1); np.maximum.at(alto, lab, key[:, 2]); T = T[alto[lab[T[:, 0]]] > 1.60]   # collar and hands of the other one stay behind
    u, w = np.unique(T.ravel(), return_inverse=True); b.add([tuple(at + key[i] * k) for i in u], [tuple(int(j) for j in r) for r in w.reshape(-1, 3)], m)


def padrinho(L):
    """Father Cícero on the hill of the Horto, twenty-seven metres in all: seventeen of a priest in white concrete, bareheaded, one hand on his stick and the hat in the other, on an eight-sided base with a balcony that two stairs lead up to."""
    import esculturas as Es; from lencois import giro; P = Prefab(26, 26, 27.4, seed=3); b, rg = P.b, P.rg; W_ = Mat('f1f0eb', .7); W2 = Mat('dedbd2', .8); H = 9.9; oc = lambda r: [(r / math.cos(math.pi / 8) * math.cos(math.pi * (k + .5) / 4), r / math.cos(math.pi / 8) * math.sin(math.pi * (k + .5) / 4)) for k in range(8)]
    b.box((0, 0, -1.02), (26, 26, 2.94), CIM, .05, 1); P.solid(0, 0, -2.5, 26, 26, 2.95); stairs(b, (0, -13.9, 0), (0, -13., .45), 7., W2, 3); [P.solid(0, -13.9 + .3 * (i + .5), -.3, 7., .3, .3 + .15 * (i + 1)) for i in range(3)]
    for r, z0, z1, m in ((8.0, .45, 1.0, W2), (7.6, 1.0, H - .75, W_), (7.85, H - .75, H - .45, W2), (8.35, H - .45, H, W_)): b.extrude(oc(r), z0, z1, m)
    [P.solid(0, 0, .45, 15.4, 6.5, H - .45, a) for a in (0, math.pi / 4, math.pi / 2, 3 * math.pi / 4)]
    # railing of the balcony: open where the stairs arrive, at both sides
    if L < 2:
        Q = oc(8.2)
        for k in range(8):
            p, q = np.array(Q[k]), np.array(Q[(k + 1) % 8]); m = (p + q) / 2
            if abs(m[1]) < 1 : continue
            n = max(2, int(np.linalg.norm(q - p) / .62)); [b.box((*(p + (q - p) * t / n), H + .52), (.09, .09, 1.04), W_, 0, 1) for t in range(n)] if L == 0 else None; [b.tube([(*p, H + z), (*q, H + z)], .055, W_, 5, caps=False) for z in (.42, 1.05)]
    for k in range(8): p, q = np.array(oc(8.2)[k]), np.array(oc(8.2)[(k + 1) % 8]); m = (p + q) / 2; abs(m[1]) >= 1 and P.solid(m[0], m[1], H, np.linalg.norm(q - p), .12, 1.05, math.atan2(q[1] - p[1], q[0] - p[0]))
    # two stairs, one on each side: up along the slanting face, a landing, up along the side
    for s in (-1, 1):
        a, c0, c1 = np.array((s * 3.0, -10.2)), np.array((s * 9.6, -3.6)), np.array((s * 9.6, 4.6)); zm = .45 + (H - .45) * .53
        for (p, q, z0, z1) in ((a, c0, .45, zm), (c0 + (0, .9), c1, zm, H)):
            l = np.linalg.norm(q - p); n = int(round((z1 - z0) / .19)); u = (q - p) / l; ang = math.atan2(u[1], u[0]); w = 1.7
            for i in range(n): m = p + u * l * (i + .5) / n; h = z0 + (z1 - z0) * (i + 1) / n; L < 2 and b.box((*m, h - .16), (l / n + .02, w, .32), W2 if i % 2 else W_, 0, 1, giro(0, 0, ang)); P.solid(*m, h - .5, l / n + .02, w, .5, ang)
            v = np.array((-u[1], u[0])); A, B_ = p, q; [b.add([(*(A + v * e * w / 2), z0 - 1.0 * 0 + (-.55)), (*(B_ + v * e * w / 2), z1 - .55), (*(B_ + v * e * w / 2), z1 + .02), (*(A + v * e * w / 2), z0 + .02)], [(0, 1, 2, 3), (3, 2, 1, 0)], W_) for e in (-1, 1)]; L < 2 and [b.tube([(*(A + v * e * w / 2), z0 + 1.0), (*(B_ + v * e * w / 2), z1 + 1.0)], .05, W_, 5) for e in (-1, 1)]; L == 0 and [b.tube([(*(A + (B_ - A) * t + v * e * w / 2), z0 + (z1 - z0) * t), (*(A + (B_ - A) * t + v * e * w / 2), z0 + (z1 - z0) * t + 1.0)], .035, W_, 4) for e in (-1, 1) for t in np.linspace(0, 1, 9)]
        b.box((s * 9.6, -3.4, zm - .16), (2.0, 2.4, .32), W_); P.solid(s * 9.6, -3.4, zm - .5, 2.0, 2.4, .5); [b.box((s * 9.6, y, zm / 2), (.5, .5, zm), W_) for y in (-3.4,)]; b.box((s * 9.0, 5.5, H - .16), (2.9, 2.4, .32), W_); P.solid(s * 9.0, 5.5, H - .5, 2.9, 2.4, .5); [b.box((s * 9.6, y, H / 2 - .1), (.45, .45, H - .2), W_) for y in (5.6,)]; P.solid(s * 9.6, 5.6, 0, .45, .45, H - .6)
        L < 2 and b.tube([(s * 10.4, 4.6, H + 1.0), (s * 10.4, 6.6, H + 1.0), (s * 7.6, 6.6, H + 1.0)], .05, W_, 5); P.solid(s * 10.4, 5.6, H, .12, 2.0, 1.05); P.solid(s * 9.1, 6.65, H, 2.7, .12, 1.05)
    # arched door in the face to the right of the front, plaques, the names the pilgrims leave
    r8 = 7.6; ang = -math.pi / 4; u = (math.cos(ang + math.pi / 2), math.sin(ang + math.pi / 2)); F = Face(b, (r8 * math.cos(ang) - u[0] * 1.1, r8 * math.sin(ang) - u[1] * 1.1, 0), (u[0], u[1], 0), L); F.door(.1, 1.0, 2.1, 5.0, Mat('8c9094', .6), L, .02, 2, 1.0) if L < 2 else F.rect(.1, 1.0, 2.1, 4.6, Mat('8c9094', .6), .03)
    F = Face(b, (-3.1, -7.6, 0), (1, 0, 0), L); F.box(.9, 3.2, 5.3, 4.5, 0, .10, BRONZE2); P.sign(F, 1.05, 3.32, 5.15, 4.38, .12, 'nome')
    if L == 0: [F.rect(a, z, a + rg.uniform(.35, .9), z + .035, Mat(('2a4a8a', '7a2a2a', '333333', '2a6a3a')[int(rg.integers(4))], .9), .012) for a, z in zip(rg.uniform(.1, 5.4, 70), rg.uniform(1.1, 2.9, 70))]
    P.cards = Es.cicero(L, 17.3, H - .02); P.solid(0, 0, H, 5.2, 4.4, 13.6); P.solid(0, .1, H + 13.6, 2.6, 2.6, 3.8); [P.light((x, y, 1.4), 'fff4dc', 22) for x, y in ((-9, -11.5), (9, -11.5), (0, 11.5))]; return P


def milagres(L):
    """House of miracles: a long white room where the walls disappear behind photographs and carved heads, hands and feet hang from the beams. Open to visitors."""
    w, d = 11., 24.; P = Prefab(w + 1.2, d + 4., 0, seed=7); b, rg = P.b, P.rg; H = 4.6; z = .16; AZ = Mat('2f63b0', .7); Fs = faces(b, w, d); b.box((0, 0, z / 2 - .3), (w + .8, d + .8, z + .6), CIM); P.solid(0, 0, -.6, w + .8, d + .8, .6 + z)
    ho = [(w / 2 - 1.3, z, w / 2 + 1.3, 3.5, 1.3), (1., 1.2, 2.3, 3.1, .65), (w - 2.3, 1.2, w - 1., 3.1, .65)]
    for k, F in enumerate(Fs):
        l = F.L; hk = ho if k == 0 else [(l * (i + .5) / 5 - .55, 2.5, l * (i + .5) / 5 + .55, 3.7, .55) for i in range(5)] if k != 2 else []; F.wall(0, 0, l, H, hk, CAL, L, .3)
        for i, (a, q, c, t, r) in enumerate(hk):
            if q > .5: F.glaze(a, q, c, t, rg, L, .2, 2, 2, AZ, .06, r, GL, AZ)
            elif L: F.rect(a, q, c, t, DARK, .01)
            if L < 2: F.box(a - .14, q, a, t - r, 0, .05, AZ); F.box(c, q, c + .14, t - r, 0, .05, AZ); F.b.tube([F.p((a + c) / 2 + ((c - a) / 2 + .07) * math.cos(g), t - r + (r + .07) * math.sin(g), .02) for g in np.linspace(0, math.pi, 9)], .09, AZ, 5)
        F.box(0, 0, l, .7, 0, .03, AZ) if L < 2 and k else None
    F = Fs[0]; T = contorno(w, 2.6, 'curva'); silhueta(F, T, H, -.3, .02, CAL); friso(F, T, H, .2, .12, AZ) if L < 2 else None; (disco(F, w / 2, H + 1.35, .42, AZ), b.box(F.p(w / 2, H + 3.1, -.12), (.14, .14, 1.1), AZ), b.box(F.p(w / 2, H + 3.25, -.12), (.62, .13, .14), AZ)) if L < 2 else None; F.box(w * .2, 3.78, w * .8, 4.4, 0, .06, AZ); P.sign(F, w * .21, 3.82, w * .79, 4.36, .07, 'nome')
    zr = H + 2.6
    for s in (-1, 1): q = [(s * (w / 2 + .45), -d / 2 + .1, H - .25), (s * (w / 2 + .45), d / 2 + .5, H - .25), (0, d / 2 + .5, zr), (0, -d / 2 + .1, zr)]; b.add([(x, y, h + .1) for x, y, h in q], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], TILE); b.add(q, [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], MAD2) if L < 2 else None
    for F in (Fs[0], Fs[2]): F.b.add([F.p(0, H, -.02), F.p(w, H, -.02), F.p(w / 2, zr, -.02)], [(0, 1, 2), (2, 1, 0)], CAL)
    P.olho((0, -9., 1.8), (0, -3., 1.8), (0, 3., 1.8), (0, 9., 1.8), (3.4, 0, 1.8), (-3.4, 0, 1.8))
    for a, c in ((-w / 2, -1.3), (1.3, w / 2)): P.solid((a + c) / 2, -d / 2 + .15, 0, c - a, .3, H)
    P.solid(0, -d / 2 + .15, 3.5, w, .3, H - 3.5); [P.solid(s * (w / 2 - .15), 0, 0, .3, d, H) for s in (-1, 1)]; P.solid(0, d / 2 - .15, 0, w, .3, H); [P.casco([(s * w / 2, y, H - .1), (s * w / 2, y, H + .1), (0, y, zr), (0, y, zr - .3)][0:4] + [(s * w / 2, -y, H - .1), (s * w / 2, -y, H + .1), (0, -y, zr), (0, -y, zr - .3)]) for s in (-1, 1) for y in (d / 2,)]
    if L < 2:
        PI = [Mat('b5522f', .5), Mat('e0c79a', .5)]; n, m = (9, 19) if L == 0 else (4, 8); wi, di = w - .7, d - .7
        for i in range(n):
            for j in range(m): x0, x1, y0, y1 = -wi / 2 + wi * i / n, -wi / 2 + wi * (i + 1) / n, -di / 2 + di * j / m, -di / 2 + di * (j + 1) / m; b.add([(x0, y0, z + .012), (x1, y0, z + .012), (x1, y1, z + .012), (x0, y1, z + .012)], [(0, 1, 2, 3)], PI[(i + j) % 2])
        IN = [(Face(b, (w / 2 - .3, -d / 2 + .3, 0), (-1, 0, 0), L), w - .6, 0), (Face(b, (w / 2 - .3, d / 2 - .3, 0), (0, -1, 0), L), d - .6, 1), (Face(b, (-w / 2 + .3, d / 2 - .3, 0), (1, 0, 0), L), w - .6, 2), (Face(b, (-w / 2 + .3, -d / 2 + .3, 0), (0, 1, 0), L), d - .6, 3)]
        for Q, l, k in IN: hk = [(a - .3, q, c - .3, t, r) for a, q, c, t, r in (ho if k == 0 else [(d * (i + .5) / 5 - .55, 2.5, d * (i + .5) / 5 + .55, 3.7, .55) for i in range(5)] if k != 2 else [])]; Q.wall(0, z, l, H, hk, CAL, L, .02); q_ = [0] + ([hk[0][0], hk[0][2]] if k == 0 else []) + [l]; [Q.box(a, z, c, .75, 0, .02, AZ) for a, c in zip(q_[::2], q_[1::2])]
        for i in range(12 if L == 0 else 0): s = 1 if i % 2 else -1; y = -d / 2 + 2.4 + 1.7 * i; b.tube([(s * (w / 2 - .75), y, z), (s * (w / 2 - .36), y + .1, z + 1.28)], .018, MAD, 5); b.tube([(s * (w / 2 - .40), y - .05, z + 1.25), (s * (w / 2 - .34), y + .25, z + 1.3)], .024, MAD, 5)
        FOTO = [Mat(c, .4) for c in ('8f8a80', 'b9a98a', '6d7a8a', 'a87a5a', '5f6a4a', 'c9b8a0')]; MO = [Mat(c, .5) for c in ('4a2e1e', 'c79a3a', 'e9e2d2')]; PELE = [Mat(c, .7) for c in ('c9945f', 'a8703c', 'd9ae7a')]
        for s in (-1, 1): # photographs from the floor to the beams
            Q = Face(b, (-w / 2 + .3, -d / 2 + .3, z), (0, 1, 0), L) if s < 0 else Face(b, (w / 2 - .3, d / 2 - .3, z), (0, -1, 0), L); x = .3
            while x < d - 1.4:
                g = rg.uniform(.34, .62) * (1 if L == 0 else 1.9); y = .75
                while y < (2.2 if L == 0 else 2.1): h = rg.uniform(.3, .55) * (1 if L == 0 else 1.7); (Q.box(x, y, x + g - .05, y + h - .05, 0, .03, MO[int(rg.integers(3))]), Q.rect(x + .04, y + .04, x + g - .09, y + h - .09, FOTO[int(rg.integers(6))], .032)); y += h
                x += g
        if L == 0: # ex-votos: heads, hands and feet of light wood on strings
            for i in range(46):
                x, y = rg.uniform(-w / 2 + .8, w / 2 - .8), rg.uniform(-d / 2 + 2, d / 2 - 2); h = rg.uniform(2.9, 3.5); m_ = PELE[i % 3]; b.tube([(x, y, h), (x, y, H - .1)], .006, CAL, 3); k = i % 3
                if k == 0: b.sphere((x, y, h - .14), (.09, .1, .13), m_, 6, 8); b.sphere((x, y - .1, h - .15), (.018, .03, .03), m_, 4, 5); b.tube([(x, y, h - .25), (x, y, h - .34)], .045, m_, 6)
                elif k == 1: b.tube([(x, y, h), (x, y, h - .22)], [.03, .036], m_, 6); [b.tube([(x + o, y, h - .22), (x + o * 1.5, y, h - .36 + abs(o) * .8)], .011, m_, 4) for o in (-.03, -.01, .01, .03)]
                else: b.tube([(x, y, h), (x, y, h - .4)], [.05, .032], m_, 6); b.sphere((x, y - .06, h - .42), (.035, .1, .03), m_, 4, 6)
        b.box((0, d / 2 - 1.5, z + .5), (4.4, .9, 1.), CAL, .02, 1); b.box((0, d / 2 - 1.5, z + 1.03), (4.7, 1.1, .08), AZ); P.solid(0, d / 2 - 1.5, 0, 4.7, 1.1, z + 1.1); batina(b, (0, d / 2 - 1.4, z + 1.07), 1.15, CAL, 1, (3600, 3600, 500))
        for i in range(24 if L == 0 else 8): x = -2.1 + 4.2 * (i % 12) / 11 if L == 0 else -2 + .57 * i; y = d / 2 - 1.75 - .22 * (i // 12); (b.tube([(x, y, z + 1.07), (x, y, z + 1.07 + rg.uniform(.1, .22))], .018, CAL, 5), b.sphere((x, y, z + 1.33), (.012, .012, .028), LAMP, 3, 5)) if abs(x) > .4 else None
        for y in (-6., -3., 0., 3., 6.):
            for s in (-1, 1): b.box((s * 2.9, y, z + .42), (3., .36, .06), MAD2, .01, 1); [b.box((s * 2.9 + q, y, z + .2), (.07, .34, .4), MAD) for q in (-1.3, 1.3)]; P.solid(s * 2.9, y, 0, 3., .4, z + .46)
        [b.box((0, y, H - .06), (w - .5, .16, .2), MAD) for y in np.arange(-d / 2 + 1.5, d / 2, 2.6)]
    [P.light((0, y, 3.2), 'ffdca8', 11) for y in (-7, 0, 7)]; P.light((0, -d / 2 - 2.4, 3.2), 'ffe2b0', 9); P.x['entra'] = 1; P.h = zr + 1.5; return P


# ------------------------------------------------------------------ the reservoir
def perfil(H=13.5): return [(-2., 0), (-2., H)], [(2.0 + 5.6 * (1 - t) ** 1.7, H * t) for t in np.linspace(0, 1, 9)]


def barr_s(L, l=16.):
    """Sixteen metres of the old dam: squared stone, steep to the water and curved to the valley, a path on top between iron railings."""
    H = 13.5; P = Prefab(l, 11, H + 1.3, seed=5); b = P.b; A, B_ = perfil(H); x0, x1 = -l / 2 - .02, l / 2 + .02
    b.add([(x1, -2., -3.), (x0, -2., -3.), (x0, -2., H), (x1, -2., H)], [(3, 2, 1, 0)], CANT); G = [(B_[0][0], -3.)] + B_; b.grid(np.array([[(x, y, z) for x in (x0, x1)] for y, z in G]), CANT); n = len(G); [b.add([(x, -2., -3.)] + [(x, y, z) for y, z in G] + [(x, -2., H)], [tuple(range(n + 2)) if x > 0 else tuple(range(n + 2))[::-1]], CANT) for x in (x0, x1)]
    b.box((0, -.05, H + .12), (l + .04, 4.7, .24), GRAND, .02 if L == 0 else 0, 1, skip=()); b.add([(x0, -1.9, H + .25), (x1, -1.9, H + .25), (x1, 1.8, H + .25), (x0, 1.8, H + .25)], [(0, 1, 2, 3)], CIM)
    for s in (-2.1, 2.0):
        for i in range(4): x = -l / 2 + l * (i + .5) / 4; b.box((x, s, H + .74), (.42, .42, 1.), CANT if L == 0 else GRAND); b.box((x, s, H + 1.28), (.54, .54, .12), GRAND) if L < 2 else None
        [b.tube([(x0, s, H + .24 + z), (x1, s, H + .24 + z)], .03, IRON, 5 if L == 0 else 3, caps=False) for z in (.45, .88)] if L < 2 else None; P.solid(0, s, H, l, .3, 1.35)
    P.solid(0, -.0, -3, l, 4., H + 3.24)
    for t0, t1 in ((0, .3), (.3, .65), (.65, 1.)): y0, y1 = 2. + 5.6 * (1 - t0) ** 1.7, 2. + 5.6 * (1 - t1) ** 1.7; P.casco([(x, y, z) for x in (-l / 2, l / 2) for y, z in ((-2., H * t0 - (3 if t0 == 0 else 0)), (y0, H * t0 - (3 if t0 == 0 else 0)), (y1, H * t1), (-2., H * t1))])
    return P


def barr_t(L):
    """The gatehouse in the middle of the dam: a small octagonal pavilion over the sluice."""
    P = Prefab(9, 12, 22, seed=6); b, rg = P.b, P.rg; H = 13.5; b.box((0, -.2, H / 2 - 1.4), (8.4, 6.4, H + 3.2), CANT, .05 if L == 0 else 0, 1); P.solid(0, -.2, -3, 8.4, 6.4, H + 3.24); b.box((0, -.2, H + .3), (9., 7., .3), GRAND, .03 if L == 0 else 0, 1)
    F = Face(b, (4.2, 3.0, 0), (-1, 0, 0), L); [F.b.add([F.p(x + 1.0 * math.cos(t), 6.2 + 1.0 * math.sin(t), .02) for t in np.linspace(0, math.pi, 9)] + [F.p(x - 1., 1.5, .02), F.p(x + 1., 1.5, .02)], [tuple(range(11))], DARK) for x in (2.4, 6.)]; pr = [(2.4 * math.cos(math.pi / 8 + a), -3.4 + 2.4 * math.sin(math.pi / 8 + a)) for a in np.arange(8) * math.pi / 4]
    b.extrude(pr, -3, H + 4.2, CANT); P.casco([(x, y, z) for x, y in pr for z in (-3, H + 4.2)]); Q = segs(b, pr + pr[:1])
    for i, F in enumerate(Q): F.o = np.array((*F.o[:2], H + .4)); (F.glaze(F.L / 2 - .4, .9, F.L / 2 + .4, 2.7, rg, L, .02, 1, 2, GRAND, .06, .4, GL, GRAND) if i % 2 == 0 and L < 2 else None)
    b.revolve([(2.9, 0), (2.9, .2), (2.2, .9), (1.1, 1.7), (.25, 2.1), (.12, 3.), (0, 3.1)], BRONZE2, 8 if L else 16, 'z', (0, -3.4, H + 4.2)); [b.tube([(x, y, H + .4), (x, y, H + 1.4)], .03, IRON, 4) for x, y in ((-4.3, 3.1), (4.3, 3.1), (0, 3.1))] if L < 2 else None; P.light((0, 0, H + 3), 'ffe2b0', 12); return P


def rochedo(P, f, lo, hi, L, esc, cor, tris, passo=.014, var=.12):
    """Bare rock from a distance field: unit size, blown up `esc` times, in the stone of the hills."""
    import sdf as S; import fast_simplification as FS; from mathutils.bvhtree import BVHTree
    V, F = S.mesh(f, lo, hi, passo if L < 2 else passo * 1.7); V, F = FS.simplify(V.astype(np.float32), F.astype(np.int32), target_count=tris[L], agg=5); V = V.astype(float); N_ = S.grad(f, V, .006); X = np.c_[V[:, 0], -V[:, 2], V[:, 1]]; M_ = np.c_[N_[:, 0], -N_[:, 2], N_[:, 1]]
    ao = ambient(X, M_, BVHTree.FromPolygons([tuple(q) for q in X], [tuple(int(k) for k in q) for q in F]), 24, .3, 0.) if L < 2 else np.full(len(X), .85); c = np.array(hexc(cor)) * (1 + var * (S.noise(V, 9, 5) + .5 * S.noise(V * (1, .25, 1), 26, 7)))[:, None]
    P.cards = Baked(X * esc, M_, np.c_[np.clip(c, 0, 1), ao], np.c_[np.full(len(X), .92), np.ones(len(X)), np.full(len(X), KIND['rocha'] / 255), np.zeros(len(X))], F.ravel().astype(np.uint32)); return V * esc


def galinha(L):
    """The sitting hen: a hill of granite with a beak, a comb and a tail, older than any chicken."""
    import sdf as S; e = 46.; P = Prefab(1.2 * e, 1.9 * e, 1.0 * e, seed=4)
    def f(p):
        q = p + np.c_[S.noise(p, 5, 3) * .02, S.noise(p, 5, 11) * .016, S.noise(p, 5, 19) * .02]; body = S.union([S.ell(q, (0, .20, -.05), (.37, .30, .56)), S.ell(q, (0, .28, .16), (.32, .27, .34)), S.ell(q, (.02, .02, -.02), (.52, .16, .78))], .14); neck = S.cone(q, (0, .36, .34), (0, .62, .50), .19, .125); head = S.ell(q, (0, .69, .54), (.125, .115, .145))
        beak = S.cone(q, (0, .675, .62), (0, .645, .82), .066, .016); comb = S.union([S.ell(q, (0, .80 - abs(i) * .012, .54 + i * .062), (.028, .05, .036)) for i in (-1, 0, 1)], .02); tail = S.union([S.cone(q, (0, .34, -.42), (0, .56, -.70), .17, .07), S.cone(q, (.05, .3, -.45), (.06, .46, -.74), .13, .06)], .06); wing = S.ell(np.c_[np.abs(q[:, 0]), q[:, 1:]], (.33, .27, -.06), (.08, .16, .33))
        d = S.union([body, neck], .10); d = S.union([d, head], .06); d = S.union([d, beak, comb], .025); d = S.union([d, tail], .08); d = S.union([d, wing], .035); return d + S.noise(p, 13, 2) * .012 + S.noise(p * (1, .2, 1), 30, 8) * .009 - .012 * np.clip(S.noise(p * (1, .2, 1), 19, 21) - .3, 0, 1)
    V = rochedo(P, f, (-.62, -.06, -.95), (.62, .92, .92), L, e, '646361', (15000, 3200, 620)); [P.casco([(x * e, -z * e, y * e) for x, y, z in Q]) for Q in ([(a, y, z) for a in (-.36, .36) for y, z in ((-.05, -.55), (-.05, .5), (.3, -.45), (.36, .3))] + [(0, .48, 0.0)], [(a, y, z) for a in (-.5, .5) for y, z in ((-.05, -.6), (-.05, .55), (.1, -.4), (.1, .4))] + [(0, y, z) for y, z in ((-.05, -.78), (-.05, .74))], [(a, y, z) for a in (-.13, .13) for y, z in ((.3, .25), (.35, .5), (.78, .45), (.74, .64))], [(a, y, z) for a in (-.08, .08) for y, z in ((.2, -.4), (.6, -.72), (.4, -.76), (.45, -.4))])]; void(V); return P


def void(*a): return None


def espinho(L, seed=1, h=2.6, hastes=3):
    """Tree of the white forest in the dry months: grey twigs, thorns and hardly a leaf."""
    P = Prefab(5, 5, 4, seed=seed); b, rg = P.b, P.rg; C = Cards(seed + 3); tips = []; CZ = Mat('b3a898', .92)
    def galho(p, d, l, r, n):
        pts = [np.array(p, float)]; q = np.array(d, float) / np.linalg.norm(d)
        for i in range(3): a = rg.normal(0, .30, 3); a[2] = a[2] * .5 + .10; q = q + a; q /= np.linalg.norm(q); pts.append(pts[-1] + q * l / 3)
        if n >= [0, 1, 2][L]: b.tube(np.array(pts) if L == 0 else np.array([pts[0], pts[-1]]), [r, r * .84, r * .68, r * .5] if L == 0 else [r, r * .5], CZ, [5, 3, 3][L] if n > 1 else 3, caps=False)
        if n == 0: tips.append(pts[-1]); return
        m = 2 + int(rg.random() < .6); o = rg.random() * 6
        for i in range(m): a = o + i * TAU / m + rg.normal(0, .4); galho(pts[-1 - int(rg.random() < .3)], np.array((math.cos(a), math.sin(a), rg.uniform(.25, .95))) + q * .5, l * rg.uniform(.62, .9), r * .56, n - 1)
    o = rg.random() * 6
    for i in range(hastes): a = o + i * TAU / hastes; galho((.05 * math.cos(a), .05 * math.sin(a), -.2), (math.cos(a) * .55, math.sin(a) * .55, 1), h * rg.uniform(.42, .56), .075 * rg.uniform(.7, 1.1), 3)
    T = np.array(tips); cen = T.mean(0) - (0, 0, .3); Rm = np.abs(T - cen).max(0) + .5; cz, vd = np.array(hexc('a59a86')), np.array(hexc('8f8f55'))
    for i, t in enumerate(T[::[1, 2, 4][L]]):
        u = (t - cen) / Rm + (0, 0, .35)
        for k in range([2, 2, 1][L]): x = u / np.linalg.norm(u) + rg.normal(0, .4, 3); x /= np.linalg.norm(x); y = np.cross(x, rg.normal(0, 1, 3)); y /= np.linalg.norm(y); q = [.36, .55, 1.05][L] * rg.uniform(.75, 1.25); C.card(t + x * q * .7, x * q, y * q * .8, x * .4 + (0, 0, .8), 'grass', np.clip(cz * rg.uniform(.82, 1.18), 0, 1), np.array((.75, 1.)), .2)
        if i % [9, 5, 3][L] == 0: C.blob(t, np.array((.2, .2, .16)) * [1, 1.4, 2.][L], [2, 1, 1][L], [.24, .36, .6][L], vd * rg.uniform(.85, 1.15), cen, Rm, tile='bipinnate', sway=.25, bend=.18 if L == 0 else 0.)
    P.cards = C.baked(); P.w = P.d = float(Rm[0] + Rm[1]); P.h = float(cen[2] + Rm[2]); P.solid(0, 0, 0, .3, .3, h * .8); return P


def monolito(L, seed=1, e=30., s=(.42, .62, .5)):
    """A bald rock that stands alone on the plain."""
    import sdf as S; P = Prefab(2.4 * s[0] * e, 2.4 * s[2] * e, (s[1] + .1) * e, seed=seed); o = np.random.default_rng(seed).uniform(-.16, .16, (4, 3)) * (1, .3, 1)
    def f(p): q = p + np.c_[S.noise(p, 3.2, seed) * .075, S.noise(p, 3.2, seed + 7) * .035, S.noise(p, 3.2, seed + 13) * .075]; d = S.union([S.ell(q, tuple(o[i] * (1.5, 1, 1.5) + (0, .08 - .05 * i, 0)), tuple(np.array(s) * (1, .8, .62, .5)[i])) for i in range(4)] + [S.ell(q, (0, 0, 0), (s[0] * 1.12, .1, s[2] * 1.12))], .06); return d + S.noise(p, 8, seed + 2) * .026 + S.noise(p * (1, .16, 1), 17, seed + 5) * .020 + S.noise(p * (1, .3, 1), 38, seed + 9) * .006
    k = 1.36; V = rochedo(P, f, (-s[0] * k - .05, -.06, -s[2] * k - .05), (s[0] * k + .05, s[1] + .2, s[2] * k + .05), L, e, ('5e5d5c', '686765')[seed % 2], (6500, 1500, 300)); a = np.arange(12) * TAU / 12; P.casco([(r * s[0] * e * math.cos(t), r * s[2] * e * math.sin(t), z * s[1] * e) for r, z in ((1.0, -.1), (.93, .35), (.66, .72), (.3, .9)) for t in a]); void(V); return P


# ------------------------------------------------------------------ dinosaurs
def dino(L):
    """The concrete dinosaur of the square, painted green by somebody who had never seen one either."""
    import sdf as S; e = 10.; P = Prefab(5.4, 15., 7.4, seed=8); b = P.b; b.box((0, 0, .35), (5., 13., .7), CIM, .05, 1); P.solid(0, 0, 0, 5., 13., .7); F = Face(b, (-2.1, -6.5, .08), (1, 0, 0), L); F.box(0, 0, 4.2, .55, 0, .05, BRONZE2); P.sign(F, .1, .05, 4.1, .5, .07, 'nome')
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; tq = catmull(np.array([(0, .36, -.28), (0, .30, -.48), (.02, .20, -.64), (.08, .10, -.74), (.16, .07, -.70)]), 5); nk = catmull(np.array([(0, .40, .22), (0, .50, .36), (0, .64, .43), (0, .74, .44)]), 5)
        corpo = S.union([S.ell(p, (0, .34, -.03), (.145, .15, .27)), S.ell(p, (0, .36, .14), (.12, .13, .16))], .08); pes = S.union([S.cone(ax, (.095, .30, .15), (.105, .02, .16), .058, .044), S.cone(ax, (.10, .28, -.18), (.115, .02, -.17), .068, .048)], .02); d = S.union([corpo, S.chain(p, [tuple(q) for q in tq], list(np.linspace(.095, .014, len(tq)))), S.chain(p, [tuple(q) for q in nk], list(np.linspace(.082, .044, len(nk))))], .05)
        cab = S.union([S.ell(p, (0, .765, .475), (.046, .042, .062)), S.ell(p, (0, .752, .535), (.034, .026, .040))], .03); return S.union([S.union([d, pes], .035), cab], .025) + S.noise(p, 38, 3) * .002
    def look(p, n):
        y = p[:, 1]; k = S.noise(p, 17, 4); olho = np.exp(-(((p[:, 2] - .505) / .008) ** 2 + ((y - .782) / .008) ** 2)) * Fe.step(.028, .036, np.abs(p[:, 0])); boca = np.exp(-((y - .742) / .003) ** 2) * Fe.step(.51, .53, p[:, 2]); return Fe.tint('5f8f4a', (np.clip(k * 1.6, 0, 1) * .55, '3f6f38'), (Fe.step(-.2, -.8, n[:, 1]) * .8, 'c9c27a'), (Fe.step(.07, .02, y) * .6, '4a5a3a'), (olho, '14100c'), (boca, '2a2a1c')), np.full(len(p), .7)
    Fe.fur(P, f, (-.2, -.01, -.82), (.26, .85, .62), L, look, (8200, 1700, 380)); P.cards = Baked(P.cards.pos * e + (0, 0, .69), *[getattr(P.cards, k) for k in ('nrm', 'col', 'pbr', 'idx')]); P.casco([(x * e, -z * e, y * e + .7) for x in (-.14, .14) for y, z in ((0, .2), (0, -.24), (.5, -.2), (.5, .22))]); return P


def pegadas(L):
    """Slab of the river bed with a trail of three-toed footprints and a rope round it."""
    P = Prefab(17, 7, 1.1, seed=9); b, rg = P.b, P.rg; LJ = Mat('9a6a4c', .95); LD = Mat('6d4631', .97); n = 26; Q = [(8. * math.cos(a) * rg.uniform(.92, 1.05), 2.9 * math.sin(a) * rg.uniform(.9, 1.08)) for a in np.arange(n) * TAU / n]; b.extrude(Q, -.6, .16, LJ); P.casco([(x, y, z) for x, y in Q for z in (-.6, .16)])
    if L < 2:
        for i in range(11):
            x = -6.6 + 1.32 * i; y = .3 * math.sin(i * .5) + (.34 if i % 2 else -.34); a = .1 * math.cos(i * .5); c, s = math.cos(a), math.sin(a); R_ = lambda u, v: (x + u * c - v * s, y + u * s + v * c, .166)
            for g, l in ((-.55, .42), (0, .55), (.55, .42)): u, v = math.cos(g), math.sin(g); b.add([R_(-.08 * u + .07 * v, -.08 * v - .07 * u), R_(l * .7 * u + .06 * v, l * .7 * v - .06 * u), R_(l * u, l * v), R_(l * .7 * u - .06 * v, l * .7 * v + .06 * u), R_(-.08 * u - .07 * v, -.08 * v + .07 * u)], [(0, 1, 2, 3, 4)], LD)
            b.add([R_(-.05 + .14 * math.cos(t), .13 * math.sin(t)) for t in np.arange(8) * TAU / 8], [tuple(range(8))], LD)
        K = [(8.3 * math.cos(a), 3.3 * math.sin(a)) for a in np.arange(12) * TAU / 12]; [b.tube([(x, y, -.2), (x, y, .85)], .045, PAU, 5) for x, y in K]; [b.tube([(*K[i], .75), ((K[i][0] + K[(i + 1) % 12][0]) / 2, (K[i][1] + K[(i + 1) % 12][1]) / 2, .58), (*K[(i + 1) % 12], .75)], .015, CAL, 4, caps=False) for i in range(12) if i != 8]
    return P


# ------------------------------------------------------------------ the market
def galp_j(L):
    """Roof of the market: brick pillars, trusses, tiles with a raised ridge that lets the heat out. Open on all sides."""
    w, d = 18., 44.; P = Prefab(w + 2, d + 2, 9, seed=10); b, rg = P.b, P.rg; H = 4.6; T1 = Mat('9c5a3c', .9, 0, 'brick'); b.box((0, 0, -.1), (w + 1., d + 1., .5), CIM); P.solid(0, 0, -.35, w + 1., d + 1., .5); zr = H + 2.6; Y = d / 2 + .6; ys = np.linspace(-d / 2 + 1., d / 2 - 1., 8)
    for y in ys:
        for x in (-w / 2 + .5, -3., 3., w / 2 - .5): h = H if abs(x) > 4 else H + 1.65; b.box((x, y, h / 2 + .15), (.42, .42, h - .3), T1 if abs(x) > 4 else MAD2); P.solid(x, y, 0, .5, .5, h)
        if L < 2: [b.tube([(s * (w / 2 - .4), y, H), (s * 1.6, y, zr - .5)], .08, MAD, 5) for s in (-1, 1)]; b.tube([(-w / 2 + .5, y, H + .02), (w / 2 - .5, y, H + .02)], .09, MAD, 5)
    for s in (-1, 1): q = [(s * (w / 2 + .9), -Y, H - .25), (s * (w / 2 + .9), Y, H - .25), (s * 1.5, Y, zr - .3), (s * 1.5, -Y, zr - .3)]; b.add([(x, y, z + .1) for x, y, z in q], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], TILE); b.add(q, [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], MAD2); q = [(s * 2.1, -Y, zr + .25), (s * 2.1, Y, zr + .25), (0, Y, zr + 1.), (0, -Y, zr + 1.)]; b.add([(x, y, z + .1) for x, y, z in q], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], TILE); b.add(q, [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], MAD2); [b.tube([(s * 1.5, y, zr - .3), (s * 1.5, y, zr + .4)], .06, MAD, 4) for y in ys] if L < 2 else None; P.casco([(s * (w / 2 + .9), y, z) for y in (-Y, Y) for z in (H - .3, H - .1)] + [(0, y, z) for y in (-Y, Y) for z in (zr - .3, zr + 1.)])
    F = Face(b, (-5., -Y - .05, H - .1), (1, 0, 0), L); F.box(0, 0, 10, 1.1, -.1, .08, VERM, costas=True); P.sign(F, .3, .12, 9.7, .98, .1, 'nome'); P.olho(*[(x, y, 1.8) for x in (-5.5, 0, 5.5) for y in (-16., 0, 16.)]); [P.light((x, y, 4.), 'ffdfae', 12) for x in (-5, 5) for y in (-14, 0, 14)]; P.x['entra'] = 1; return P


def banca_j(L, k, seed=1):
    """Stall of the fair: a cloth roof on poles over a table, with what the backlands make."""
    P = Prefab(3.6, 2.4, 2.7, seed=seed); b, rg = P.b, P.rg; c1, c2 = [('c8452f', 'f1ead8'), ('2f6fae', 'f1ead8'), ('d99a2c', 'f1ead8'), ('3f8a5a', 'f1ead8')][seed % 4]; b.box((0, .1, .42), (3.3, 1.2, .84), Mat(c2, .85), .02, 1); b.box((0, .1, .86), (3.4, 1.3, .05), MELJ); P.solid(0, .1, 0, 3.4, 1.4, 1.1); n = 9 if L == 0 else 3
    for s in (-1, 1): b.tube([(s * 1.66, .8, 0), (s * 1.66, .8, 2.6)], .03, PAU, 5 if L == 0 else 3); b.tube([(s * 1.66, -.75, 0), (s * 1.66, -.75, 2.3)], .03, PAU, 5 if L == 0 else 3)
    for i in range(n): a, c = -1.85 + 3.7 * i / n, -1.85 + 3.7 * (i + 1) / n; b.add([(a, 1.05, 2.66), (c, 1.05, 2.66), (c, -1.1, 2.26), (a, -1.1, 2.26), (a, -1.12, 2.06), (c, -1.12, 2.06)], [(0, 3, 2, 1), (1, 2, 3, 0), (3, 4, 5, 2), (2, 5, 4, 3)], Mat(c1 if i % 2 == 0 else c2, .85))
    if L == 2: return P
    if k == 'cordel': # pamphlets on strings, woodcuts on their covers
        PAP = [Mat(c, .85) for c in ('f2e2b0', 'f3c8b0', 'cfe0c8', 'c9d8ea', 'f0ead8')]; TIN = Mat('1c1a18', .9)
        for j, (y, z) in enumerate(((-.7, 2.1), (-.7, 1.72), (.72, 2.2), (.72, 1.78), (.72, 1.36))):
            b.tube([(-1.62, y, z), (1.62, y, z - .02)], .006, CAL, 3); m = 13 if L == 0 else 6
            for i in range(m): x = -1.5 + 3. * (i + .5) / m; w = .085 if L == 0 else .17; F = Face(b, (x - w, y - .012, z - .27), (1, 0, 0), L); F.rect(0, 0, 2 * w, .25, PAP[(i * 3 + j) % 5]); F.b.add([F.p(0, 0, -.004), F.p(2 * w, 0, -.004), F.p(2 * w, .25, -.004), F.p(0, .25, -.004)], [(3, 2, 1, 0)], PAP[(i * 3 + j) % 5]); (F.rect(.02, .04, 2 * w - .02, .16, TIN, .002), F.rect(.03, .19, 2 * w - .03, .205, TIN, .002), [F.b.add([F.p(w + rg.uniform(-.045, .0) + .03 * math.cos(t) * q, .1 + .035 * math.sin(t) * q, .004) for t in np.arange(5) * TAU / 5 + i], [(0, 1, 2, 3, 4)], PAP[(i * 3 + j) % 5]) for q in (1, .7)]) if L == 0 else None
        [b.box((-1.35 + .3 * i, .1 + .28 * (i % 2), .9 + .03), (.17, .24, .05 + .02 * (i % 3)), PAP[i % 5]) for i in range(10)]
    elif k == 'rede':
        CR = [('c8322b', 'f0c23c'), ('2f6fae', 'f1ead8'), ('3f8a5a', 'e9d9a0'), ('d9417a', 'f1ead8'), ('e98a3a', '7a2a22')]
        for j in range(5 if L == 0 else 3):
            y = -.55 + .3 * j if L == 0 else -.5 + .55 * j; c = [Mat(q, .92) for q in CR[j]]; m = 12 if L == 0 else 5; X = np.linspace(-1.5, 1.5, m + 1); sg = lambda x: 2.05 - .10 * j - .62 * (1 - (x / 1.5) ** 2)
            for i in range(m): V = [(X[i], y, sg(X[i])), (X[i + 1], y, sg(X[i + 1])), (X[i + 1], y - .03, sg(X[i + 1]) - .34), (X[i], y - .03, sg(X[i]) - .34)]; b.add(V, [(0, 1, 2, 3), (3, 2, 1, 0)], c[i % 2])
        [b.box((-1.2 + .6 * i, .15, .89 + .09), (.5, .7, .18), Mat(CR[i][0], .92), .04, 1) for i in range(5)]
    elif k == 'barro': # clay: pots, and the bands of little musicians
        for i in range(9 if L == 0 else 5): x = -1.4 + 2.8 * i / (8 if L == 0 else 4); r = rg.uniform(.09, .15); b.revolve([(0, 0), (r * .6, 0), (r, r * .9), (r * .8, r * 1.7), (r * .45, r * 1.95), (r * .6, r * 2.2)], [BARRO, BARROD, Mat('c98a5a', .9)][i % 3], 12 if L == 0 else 7, 'z', (x, .42, .885))
        if L == 0:
            for i in range(11): x = -1.45 + .29 * i; y = -.25 + .12 * (i % 2); c = Mat(('c8322b', '2f6fae', 'f0c23c', '3f8a5a')[i % 4], .8); b.tube([(x, y, .885), (x, y, 1.03)], [.032, .024], c, 6); b.sphere((x, y, 1.065), .026, BARRO, 5, 7); b.revolve([(.05, 0), (.03, .015), (.028, .035), (0, .04)], BARROD, 8, 'z', (x, y, 1.08)); b.tube([(x - .035, y - .02, 1.0), (x + .035, y - .045, .98)], .009, BARRO, 4)
        [b.revolve([(0, 0), (.14, 0), (.22, .24), (.16, .46), (.1, .52), (.13, .6)], BARRO, 12 if L == 0 else 7, 'z', (x, -.9, 0)) for x in (-1.3, -.75, 1.2)]
    else: # brown sugar, curd cheese, cashew nuts, honey and clarified butter in bottles
        [b.box((-1.35 + .19 * i, -.2 + .17 * j, .9 + .05 + .1 * q), (.16, .13, .095), Mat('8a4a22', .5), .008 if L == 0 else 0, 1) for i in range(6 if L == 0 else 3) for j in range(3) for q in range(2)]; [b.revolve([(0, 0), (.17, 0), (.18, .04), (.17, .11), (0, .115)], Mat('f0e4b8', .6), 16 if L == 0 else 8, 'z', (.1 + .4 * (i % 2), -.15 + .36 * (i // 2), .885 + .0)) for i in range(4)]
        [Fe.bottle(b, .95 + .12 * (i % 5), .0 + .17 * (i // 5), .885, Mat(('c98a1e', '7a3a14', 'e0c060')[i % 3], .15), 1, .26, .036, CAL) for i in range(15 if L == 0 else 5)]; [b.revolve([(0, 0), (.16, 0), (.19, .05)], Mat('b98a4a', .9), 10, 'z', (-1.1 + .5 * i, .52, .885)) for i in range(3)]; [b.sphere((-1.1 + .5 * i, .52, .92), (.14, .14, .05), Mat(('d9b07a', 'a8532f', 'c9c08a')[i], .7), 5, 9) for i in range(3)]
    P.light((0, -.4, 2.1), 'ffe8c0', 5); return P


MELJ = Mat('a8703c', .7)


# ------------------------------------------------------------------ the June feast
def palhoca(L):
    """Dance floor under a straw roof: polished cement, a low stage for the trio, benches round it. Open on all sides."""
    w, d = 20., 14.; P = Prefab(w + 3, d + 3, 7.6, seed=12); b, rg = P.b, P.rg; b.box((0, 0, .0), (w, d, .36), VERM, .03, 1); P.solid(0, 0, -.2, w, d, .38); m = 24 if L == 0 else 10; colmo(b, anel_ret(w, d, 2.75, 7.2, m // 2, .9), 11, m, L, rg, True, .22); K = [(x, y) for x in (-9.4, -3.2, 3.2, 9.4) for y in (-6.4, 6.4)] + [(-9.4, 0), (9.4, 0)]
    for x, y in K: b.tube([(x, y, 0), (x, y, 3.5)], .16, TORA, 8 if L == 0 else 4); P.solid(x, y, 0, .4, .4, 3.4)
    for x in (-3.2, 3.2): b.tube([(x, 0, .1), (x, 0, 6.6)], .17, TORA, 8 if L == 0 else 4); P.solid(x, 0, 0, .4, .4, 6.4)
    if L < 2:
        [b.tube([(x, -6.4, 3.4), (x, 6.4, 3.4)], .1, TORA, 5) for x in (-9.4, -3.2, 3.2, 9.4)]; [b.tube([(-9.4, y, 3.45), (9.4, y, 3.45)], .1, TORA, 5) for y in (-6.4, 6.4)]
        b.box((0, 5., .5), (8., 3., .7), MAD2, .02, 1); P.solid(0, 5., 0, 8., 3., .86); z = .85
        b.revolve([(.0, 0), (.3, 0), (.3, .26), (.0, .26)], CAL, 18 if L == 0 else 8, 'y', (-1.6, 5.1, z + .62)); [b.tube([(-1.6 + .3 * math.cos(a), 5.1 - q, z + .62 + .3 * math.sin(a)) for a in np.arange(13) * TAU / 12], .02, VERM, 5) for q in (0, .26)]; b.box((-1.6, 5., z + .15), (.5, .4, .3), MAD)
        S_ = Mat('9a1f24', .25); [b.box((o, 5.1, z + .72), (.16, .24, .42), S_, .02, 1) for o in (-.24, .24)]; [b.box((-.12 + .06 * i, 5.1, z + .72), (.03, .2, .38), CAL if i % 2 else BLACK) for i in range(5)]; b.box((0, 5.3, z + .25), (.5, .45, .5), MAD); b.tube([(1.5, 5.1, z + 1.), (1.36, 5.1, z + .72), (1.64, 5.1, z + .72), (1.52, 5.1, z + .98)], .012, METAL, 5); b.box((1.5, 5.3, z + .25), (.45, .4, .5), MAD)
        for y, s in ((-6.0, 1),): pass
        for x in (-8.6, 8.6): b.box((x, 0, .6), (.4, 8., .08), MAD2, .01, 1); [b.box((x, q, .38), (.34, .08, .4), MAD) for q in (-3.4, 0, 3.4)]; P.solid(x, 0, .18, .45, 8., .48)
        for j in range(4): # little flags under the roof
            y = -5. + 3.1 * j; n = 34 if L == 0 else 12; X = np.linspace(-9., 9., n + 1); sg = lambda x: 3.3 - .28 * (1 - ((x % 6.2) / 3.1 - 1) ** 2)
            [b.add([(x - .1, y, sg(x)), (x + .1, y, sg(x)), (x + .1, y, sg(x) - .28), (x, y, sg(x) - .19), (x - .1, y, sg(x) - .28)], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], Mat(FLAGS[(i + j) % 7], .85)) for i, x in enumerate(X)]
    P.olho(*[(x, y, 1.9) for x in (-6., 0., 6.) for y in (-3., 2.)]); [P.light((x, 0, 2.9), 'ffcf8a', 12) for x in (-6, 6)]; P.light((0, 4, 3.), 'ffb0a0', 9); P.x['entra'] = 1; return P


def barraca_j(L, seed=1):
    """Booth of the feast: straw roof, a counter with corn, sweets and hot drinks."""
    P = Prefab(3.8, 3., 3.3, seed=seed); b, rg = P.b, P.rg; m = 12 if L == 0 else 6; colmo(b, anel_ret(3.2, 2.4, 2.25, 3.25, m // 2, .3), 4, m, L, rg, True, .16)
    for x in (-1.5, 1.5):
        for y in (-1.1, 1.1): b.tube([(x, y, 0), (x, y, 2.4)], .06, TORA, 6 if L == 0 else 3)
    c = Mat(('c8322b', '2f6fae', '3f8a5a', 'd99a2c')[seed % 4], .8); n = 15 if L == 0 else 5; [b.box((-1.5 + 3. * (i + .5) / n, -1.05, .5), (3. / n * .96, .06, 1.), c if i % 2 else CAL) for i in range(n)]; b.box((0, -.95, 1.03), (3.3, .55, .06), MAD2); [b.box((s * 1.5, .0, .5), (.05, 2.1, 1.), PAU) for s in (-1, 1)]; P.solid(0, -1., 0, 3.2, .6, 1.08); [P.solid(s * 1.5, 0, 0, .15, 2.3, 1.) for s in (-1, 1)]
    if L < 2:
        for i in range(16 if L == 0 else 6): x = -1.35 + .1 * (i % 8); b.tube([(x, -1.1 + .13 * (i // 8), 1.08), (x + .02, -.93 + .13 * (i // 8), 1.09)], [.024, .014], Mat('f0c43a', .5), 6 if L == 0 else 4)
        Fe.pot(b, .1, -.93, 1.06, .16, .2, METAL, L, food=('f4ead0', .85)); Fe.pot(b, .6, -.93, 1.06, .16, .2, METAL, L, food=('7a2a1a', .8)); [b.box((1.0 + .16 * (i % 3), -1.05 + .14 * (i // 3), 1.09), (.12, .1, .06), Mat(('a8592a', 'e9d9a0')[i % 2], .6)) for i in range(6)]
        k = 11 if L == 0 else 5; [b.add([(x - .09, -1.42, 2.2), (x + .09, -1.42, 2.2), (x + .09, -1.43, 1.96), (x, -1.43, 2.04), (x - .09, -1.43, 1.96)], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], Mat(FLAGS[i % 7], .85)) for i, x in enumerate(np.linspace(-1.6, 1.6, k))]
    P.light((0, -.6, 2.), 'ffc98a', 6); return P


def estrela(L):
    """A star of little flags: eight lines from the tall pole in the middle to eight posts, bulbs between the paper."""
    P = Prefab(26, 26, 7.6, seed=22); b, rg = P.b, P.rg; H0, H1, R_ = 7.2, 4.3, 12.2; b.tube([(0, 0, -.2), (0, 0, H0 + .4)], [.12, .08], TORA, 8 if L == 0 else 4); P.solid(0, 0, 0, .4, .4, H0); K = [(R_ * math.cos(a), R_ * math.sin(a)) for a in np.arange(8) * TAU / 8 + TAU / 16]; j = 0
    for x, y in K: b.tube([(x, y, -.2), (x, y, H1 + .15)], .055, TORA, 6 if L == 0 else 3); P.solid(x, y, 0, .25, .25, H1)
    def linha(A, B, q, n, sag):
        nonlocal j; A, B = np.array(A, float), np.array(B, float); u = (B - A) / np.linalg.norm(B - A); f = lambda t: A + (B - A) * t - np.array((0, 0, sag * 4 * t * (1 - t))); T_ = np.linspace(0, 1, 9 if L == 0 else 4); [b.tube([tuple(f(t)) for t in T_], .012, CAL, 3, caps=False)] if L < 2 else None
        for i in range(n):
            c = f((i + .5) / n); h = q * 1.55; V = [c - u * q, c + u * q, c + u * q - (0, 0, h), c - (0, 0, h * .68), c - u * q - (0, 0, h)]; b.add([tuple(v) for v in V], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], Mat(FLAGS[j % 7], .85)); j += 1
            if L == 0 and i % 4 == 2: p = f((i + 1) / n) - (0, 0, .07); b.sphere(tuple(p), .055, LAMP, 4, 5)
    q, n = [(.13, 30), (.24, 15), (.5, 6)][L]; [linha((0, 0, H0), (x, y, H1), q, n, .55) for x, y in K]; [linha((*K[i], H1), (*K[(i + 1) % 8], H1), q, max(3, int(n * .72)), .4) for i in range(8)]
    P.light((0, 0, 5.4), 'ffd9a0', 13); [P.light((7.5 * math.cos(a), 7.5 * math.sin(a), 4.2), 'ffcf90', 9) for a in np.arange(4) * TAU / 4]; return P


def fogueira(L):
    """Bonfire of Saint John: logs crossed into a tower, flames inside."""
    P = Prefab(3, 3, 3.4, seed=13); b, rg = P.b, P.rg; FL = [Mat(c, .5, 0, 'lamp') for c in ('ffb03a', 'ff7a2a', 'ffd86a')]
    for i in range(9 if L < 2 else 4): z = .16 + .22 * i * (1 if L < 2 else 2.2); r = 1.0 - .055 * i; [b.tube([(-r - .15, s * r * .72, z), (r + .15, s * r * .72, z)] if i % 2 == 0 else [(s * r * .72, -r - .15, z), (s * r * .72, r + .15, z)], .11, TORA if (i + s) % 3 else PAU, 7 if L == 0 else 4) for s in (-1, 1)]
    for i in range(9 if L == 0 else 4): a = i * 2.4; r = .38 * (i % 3) / 2; h = 1.1 + 1.5 * (1 - r) * rg.uniform(.7, 1.1); q = np.array((r * math.cos(a), r * math.sin(a), .25)); b.tube([tuple(q), tuple(q + (.06 * math.cos(a), .06 * math.sin(a), h * .45)), tuple(q + (.1 * math.sin(a), 0, h * .8)), tuple(q + (0, .05, h))], [.2, .24, .13, .01], FL[i % 3], 7 if L == 0 else 4)
    P.solid(0, 0, 0, 2.2, 2.2, 2.); P.light((0, 0, 1.8), 'ff8a3a', 17); return P


def arco_j(L):
    """Gate of the feast: two posts dressed in cloth, a painted board and paper balloons."""
    P = Prefab(11, 1.4, 6.6, seed=14); b, rg = P.b, P.rg
    for s in (-1, 1): b.box((s * 4.8, 0, 2.2), (.8, .8, 4.4), Mat('f0c23c', .8), .02, 1); [b.box((s * 4.8, 0, .4 + .8 * i), (.84, .84, .22), Mat(('d94f3d', '3d7fd9', '5fb36a')[i % 3], .8)) for i in range(5)] if L < 2 else None; P.solid(s * 4.8, 0, 0, .9, .9, 5.)
    F = Face(b, (-5.2, -.25, 4.3), (1, 0, 0), L); T = [(0, .9)] + [(5.2 - 5.2 * math.cos(math.pi * t), .9 + 1.0 * math.sin(math.pi * t)) for t in np.linspace(.06, .94, 13)] + [(10.4, .9)]; silhueta(F, T, 0, -.4, .02, Mat('2f63b0', .8)); friso(F, T, 0, .16, .08, Mat('f0c23c', .8)) if L < 2 else None; P.sign(F, 1.1, .3, 9.3, 1.35, .06, 'nome')
    if L == 0: [(b.revolve([(0, 0), (.16, .1), (.26, .32), (.2, .5), (.05, .58)], Mat(FLAGS[i % 7], .8), 10, 'z', (x, -.1, 3.35)), b.tube([(x, -.1, 3.9), (x, -.1, 4.35)], .008, CAL, 3)) for i, x in enumerate((-3.4, -1.7, 0, 1.7, 3.4))]
    return P


# ------------------------------------------------------------------ the farm
def catavento(L):
    """Wind pump: a lattice tower, a wheel of blades and its tail, the pipe that goes down to the well."""
    P = Prefab(3, 3, 12, seed=15); b = P.b; H = 9.5; r = lambda z: 1.25 * (1 - z / H) + .12; k = 7 if L == 0 else 4
    for i in range(4): a = math.pi / 4 + i * math.pi / 2; b.tube([(r(z) * math.cos(a) * 1.2, r(z) * math.sin(a) * 1.2, z) for z in (-.2, H)], .04, METAL, 5 if L == 0 else 3)
    if L < 2:
        for j in range(k):
            z0, z1 = H * j / k, H * (j + 1) / k
            for i in range(4): a, c = math.pi / 4 + i * math.pi / 2, math.pi / 4 + (i + 1) * math.pi / 2; A = lambda q, z: (r(z) * math.cos(q) * 1.2, r(z) * math.sin(q) * 1.2, z); b.tube([A(a, z0), A(c, z1)], .018, METAL, 4, caps=False); b.tube([A(a, z1), A(c, z1)], .022, METAL, 4, caps=False)
    n = 16 if L == 0 else 8; C = np.array((0, -.55, H + .45)); b.revolve([(0, -.1), (.13, -.1), (.13, .5), (0, .5)], IRON, 8, 'y', tuple(C)); [b.tube([tuple(C + (q * math.cos(a), 0, q * math.sin(a))) for a in np.arange(n + 1) * TAU / n], .02, METAL, 4) for q in (.62, 1.3)] if L < 2 else None
    for i in range(n): a = i * TAU / n; u, v = np.array((math.cos(a), 0, math.sin(a))), np.array((-math.sin(a), 0, math.cos(a))); V = [C + u * .35 - v * .06 + (0, .03, 0), C + u * .35 + v * .06 - (0, .03, 0), C + u * 1.5 + v * .22 - (0, .09, 0), C + u * 1.5 - v * .22 + (0, .09, 0)]; b.add([tuple(q) for q in V], [(0, 1, 2, 3), (3, 2, 1, 0)], ZINC)
    b.box((0, .9, H + .45), (.05, 1.5, .05), METAL); b.add([(0, 1.3, H + .2), (0, 2.3, H - .02), (0, 2.3, H + .95), (0, 1.3, H + .7)], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat('c8322b', .7)); b.tube([(0, 0, -.2), (0, 0, H)], .04, METAL, 5); P.solid(0, 0, 0, 1.9, 1.9, 3.); P.solid(0, 0, 3, 1.2, 1.2, 5.); return P


def cisterna(L):
    """Round white cistern that keeps the rain of one winter for the whole year."""
    P = Prefab(4, 4, 2.4, seed=16); b = P.b; n = 28 if L == 0 else 14 if L == 1 else 8; b.revolve([(1.75, -.3), (1.75, 1.35), (1.85, 1.38), (1.85, 1.48), (1.6, 1.62), (1.1, 1.92), (.5, 2.1), (0, 2.14)], CAL, n, 'z', (0, 0, 0)); b.revolve([(1.76, 0), (1.77, .35)], Mat('2f63b0', .8), n, 'z', (0, 0, 0)) if L < 2 else None; b.box((0, -1.35, 1.86), (.6, .6, .12), METAL, .01, 1, rot=None); b.tube([(1.5, .6, 1.7), (2.2, 1., 2.1), (3.2, 1.5, 2.6)], .05, CAL, 6) if L < 2 else None; P.casco([(q * math.cos(a), q * math.sin(a), z) for q, z in ((1.8, -.3), (1.8, 1.45), (.6, 2.1)) for a in np.arange(12) * TAU / 12]); return P


def cerca_v(L):
    """Four metres of a fence of sticks."""
    P = Prefab(4, .3, 1.35, seed=17); b, rg = P.b, P.rg; n = 22 if L == 0 else 9; [b.tube([(-2 + 4 * (i + .5) / n, rg.uniform(-.03, .03), -.2), (-2 + 4 * (i + .5) / n + rg.uniform(-.05, .05), rg.uniform(-.03, .03), rg.uniform(1.05, 1.32))], rg.uniform(.022, .038) * (1 if L == 0 else 2.2), PAU if i % 3 else TORA, 5 if L == 0 else 3) for i in range(n)]; [b.tube([(-2, .05, z), (2, .05, z)], .02, PAU, 4) for z in (.4, .95)] if L < 2 else None; P.solid(0, 0, 0, 4, .2, 1.25); return P


def quadrupede(L, bode=True):
    """A goat, or a donkey with its baskets."""
    import sdf as S; k = 1. if bode else 1.72; P = Prefab(.6 * k, 1.35 * k, 1.05 * k, seed=18); b = P.b; P.solid(0, 0, 0, .36 * k, .95 * k, .8 * k)
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; corpo = S.union([S.ell(p, (0, .50, -.05), (.125, .135, .26)), S.ell(p, (0, .53, .16), (.105, .135, .14)), S.ell(p, (0, .52, -.24), (.115, .13, .13))], .06); pe = S.union([S.chain(ax, [(.075, .46, .19), (.075, .25, .20), (.072, .06, .19), (.072, .02, .20)], [.052, .026, .019, .026], .015), S.chain(ax, [(.085, .46, -.27), (.088, .27, -.24), (.085, .20, -.31), (.082, .06, -.29), (.082, .02, -.28)], [.075, .034, .023, .019, .026], .015)], .01)
        if bode: pesc = S.cone(p, (0, .57, .25), (0, .76, .37), .078, .052); cab = S.union([S.ell(p, (0, .80, .40), (.05, .055, .075)), S.cone(p, (0, .79, .43), (0, .73, .54), .038, .026)], .03); or_ = S.ell(S.rot(ax, (.055, .81, .375), 'z', -28), (.115, .80, .375), (.058, .012, .024)); ch = S.chain(ax, [(.022, .85, .385), (.035, .93, .35), (.055, .96, .28), (.075, .95, .23)], [.016, .013, .010, .004], .01); bar = S.cone(p, (0, .715, .49), (0, .64, .49), .016, .005); rabo = S.cone(p, (0, .61, -.35), (0, .67, -.42), .026, .012); ex = S.union([or_, ch, bar], .012)
        else: pesc = S.cone(p, (0, .59, .24), (0, .77, .40), .085, .062); cab = S.union([S.ell(p, (0, .81, .43), (.052, .06, .07)), S.cone(p, (0, .79, .47), (0, .69, .60), .045, .036)], .035); or_ = S.cone(ax, (.035, .85, .40), (.062, 1.0, .385), .020, .012); ch = S.ell(p, (0, .77, .30), (.012, .085, .10)); rabo = S.chain(p, [(0, .58, -.36), (0, .46, -.41), (0, .30, -.40)], [.018, .012, .024], .01); ex = S.union([or_, ch], .012)
        d = S.union([corpo, pesc], .05); d = S.union([d, cab], .03); d = S.union([d, pe], .03); return S.union([d, ex, rabo], .012) + S.noise(p, 52, 3) * .0016
    def look(p, n):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; k_ = S.noise(p, 11, 4); olho = np.exp(-(((z - .425) / .010) ** 2 + ((y - .815) / .009) ** 2)) * Fe.step(.034, .042, x); casco = Fe.step(.045, .03, y)
        if bode: return Fe.tint('d9c8a8', (Fe.step(.05, .22, k_) * .95, '7a4a2a'), (Fe.step(.92, .94, y) * .9, '4a3a2a'), (casco, '2a2018'), (Fe.step(.72, .69, y) * Fe.step(.5, .53, z) * .6, 'e9dcc4'), (olho, '15100a')), np.full(len(p), .9)
        return Fe.tint('8f8478', (.5 + .5 * k_, '7d7267'), (Fe.step(-.2, -.8, n[:, 1]) * .7, 'd9d0c2'), (Fe.step(.545, .565, z) * .85, 'e0d8ca'), (np.exp(-(x / .018) ** 2) * Fe.step(.6, .64, y) * Fe.step(.3, .26, z) * .8, '3a312a'), (Fe.step(.72, .8, y) * Fe.step(.012, .006, x) * Fe.step(.42, .36, z), '3a312a'), (casco, '2a2018'), (olho, '15100a')), np.full(len(p), .92)
    Fe.fur(P, f, (-.24, -.01, -.48), (.24, 1.04, .66), L, look, (6200, 1300, 300))
    if not bode:
        P.cards = Baked(P.cards.pos * k, *[getattr(P.cards, q) for q in ('nrm', 'col', 'pbr', 'idx')]); PA = Mat('b98a4a', .95); PB = Mat('8f6430', .95)
        for s in (-1, 1): # two baskets and the wooden saddle between them
            b.revolve([(.0, 0), (.17, 0), (.23, .2), (.25, .42), (.22, .42), (.2, .2), (0, .06)], PA, 14 if L == 0 else 7, 'z', (s * .42, .05, .62)); [b.tube([(s * .42 + q * math.cos(a), .05 + q * math.sin(a), .62 + z) for a in np.arange(13) * TAU / 12], .012, PB, 4) for q, z in ((.20, .1), (.235, .24), (.25, .4))] if L == 0 else None
            [b.sphere((s * .42 + .11 * math.cos(a), .05 + .11 * math.sin(a), 1.04), .075, Mat(('d9742a', '5f8a3a', 'c8322b')[i % 3], .6), 5, 7) for i, a in enumerate(np.arange(5) * 1.257)] if L < 2 else None
        [b.tube([(-.3, y, 1.0), (0, y, 1.2), (.3, y, 1.0)], .03, MAD, 6 if L == 0 else 4) for y in (-.12, .2)]; b.box((0, .04, 1.115), (.34, .46, .05), Mat('9a3a2a', .95), .01, 1); P.solid(0, 0, 0, 1.3, 1.5, 1.4)
    return P


REG = dict(plat_a=lambda L: plat(L, 1, 7.6, 11., 'escada', 'jp'), plat_b=lambda L: plat(L, 2, 9.4, 11., 'sol', 'jpj', e=1.9), plat_c=lambda L: plat(L, 3, 8.4, 11., 'bico', 'pjj', e=1.8), plat_d=lambda L: plat(L, 4, 9.8, 11., 'leque', 'lpj', loja=True, e=1.7), plat_e=lambda L: plat(L, 5, 9., 11.5, 'curva', 'lp', andar=2, loja=True, e=1.8), plat_f=lambda L: plat(L, 6, 12.6, 12., 'reta', 'llpl', loja=True, e=1.25),
    padrinho=padrinho, milagres=milagres, matriz_j=lambda L: barroca(L, Mat('f6efdd', .85), 13., 31., 11., 6, 'agulha', False, Mat('d9a94e', .85)), barr_s=barr_s, barr_t=barr_t, galinha=galinha, monol_a=lambda L: monolito(L, 2, 34.), monol_b=lambda L: monolito(L, 5, 24., (.36, .8, .40)), dino=dino, pegadas=pegadas,
    galp_j=galp_j, banca_co=lambda L: banca_j(L, 'cordel', 1), banca_re=lambda L: banca_j(L, 'rede', 2), banca_ba=lambda L: banca_j(L, 'barro', 3), banca_ra=lambda L: banca_j(L, 'doce', 4), palhoca=palhoca, barraca_j=lambda L: barraca_j(L, 1), barraca_k=lambda L: barraca_j(L, 2), fogueira=fogueira, arco_j=arco_j, estrela_b=estrela,
    catavento=catavento, cisterna=cisterna, cerca_v=cerca_v, bode=lambda L: quadrupede(L), jegue=lambda L: quadrupede(L, False), seca_a=lambda L: espinho(L, 21, 2.9, 3), seca_b=lambda L: espinho(L, 44, 2.0, 4), **{k: PLANTAS[k] for k in ('carnauba', 'cacto_a', 'cacto_b', 'xique', 'juazeiro', 'caju')})
if __name__ == '__main__': run(REG)
