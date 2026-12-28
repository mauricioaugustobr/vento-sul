"""Delta das Pedras, Piauí: the pierced rock of the Serra da Capivara and the shelter people painted twelve thousand years ago, the red walls of its canyon, the museum rolled up like a snail with a giant sloth inside, the stacked stones of Sete Cidades, tree trunks turned to stone beside a river, the mast of the cable-stayed bridge with its round lookout, the iron bridge, the white palace of Karnak behind its pool, the slab of the Jenipapo, the railway station, the Cabeça de Cuia, and the boat to the islands of the delta."""
import math, os
from comum import *
import arch, feira as Fe, esculturas as Es, flora, sdf as S
from arch import Face, hip_roof
from serra import corpo
from vslib import Baked, KIND

TAU = 2 * math.pi; st = Fe.step
BR = Mat('f5f4ef', .6); BR2 = Mat('e4e2da', .75); CO = Mat('b9b6af', .9); CO2 = Mat('8d8a84', .92); ACO = Mat('9aa2a6', .4, .7); PAU = Mat('6a4a2e', .85); PAU2 = Mat('8a6a44', .88); PRETO = Mat('1d2023', .5); GX = Mat('3b5964', .05, 0, 'glass'); LAMP_ = Mat('fff0c8', .2, 0, 'lamp'); GRAMA = Mat('4f7f3a', .97); TERRA = Mat('b5673c', .97)


# ------------------------------------------------------------------ the sandstone of the Serra da Capivara
def _cor_capivara(p, n, H, mato=1.):
    """Orange where it broke off not long ago, grey and black where the rain has run for ages, bands of pebbles, green on every ledge."""
    y = p[:, 1]; j = .5 + .5 * S.noise(p, .10, 7); k = .5 + .5 * S.noise(p, .42, 11); q = .5 + .5 * S.noise(p * (1, .10, 1), 1.0, 5); f = .5 + .5 * np.sin(y * 3.1 + 1.4 * S.noise(p, .3, 13)); g = .5 + .5 * S.noise(p, 2.6, 17)
    C = Fe.tint('9a5640', (.75 * st(.40, .78, j), 'ab6448'), (.50 * st(.62, .9, k), 'b87258'), (.45 * st(.45, .9, f), '7d4232'), (.30 * st(.6, .9, g), '66382c'), (.66 * st(.56, .86, q) * st(.75, .2, j), '433a38'), (.42 * st(.62, .2, j) * st(.35, .75, k), '7a6056'), (.55 * st(.70, .95, n[:, 1]) * st(H * .4, H, y), '8e5e48'), (mato * .30 * st(.80, .95, n[:, 1]) * st(.35, .7, k), '6a6040'))
    return C, np.full(len(p), .93)


def pedra_furada(L):
    """The arch everybody comes to see: a ridge of layered stone that stands free of the plateau, forty-three metres high, with a window one could fly a small plane through, stepping down to a needle that stands alone. Wooden steps go up to the window."""
    W, H = 96., 43.; P = Prefab(W, 52, H + 3, seed=401); b, rg = P.b, P.rg
    X_ = [-50, -44, -36, -26, -17, -8, 0, 6, 11, 16, 21, 26, 29.5, 32, 34.5, 38, 41, 44, 48]; T_ = [30, 38, 42, 43, 41.5, 40.5, 37, 34.5, 29, 25.5, 24, 17, 12, 9, 17, 23.5, 21, 14, 6]
    def f(p):
        x, y, z = p.T; w = S.noise(p, .16, 3); top = np.interp(x, X_, T_) + 1.1 * np.sin(x * .62 + 2 * w); yw = y + 2.2 * S.noise(p, .085, 31); amp = .07 + .26 * st(.35, .75, .5 + .5 * S.noise(p, .14, 33)); est = amp * np.sin(yw * 1.45 + .8 * S.noise(p, .22, 4)) + .55 * amp * np.sin(yw * 3.7 + S.noise(p, .4, 6)); n = .95 * S.noise(p, .20, 8) + .50 * S.noise(p, .75, 9) + .16 * S.noise(p, 2.4, 10); gr = (.95 * S.noise(p * (1, .09, 1), .40, 35) + .42 * S.noise(p * (1, .13, 1), 1.05, 36)) * st(4, 15, y)
        th = 5.6 + 1.3 * np.sin(x * .13 + 1) - .045 * y + 3.4 * st(16, 2, y) - 1.8 * st(20, 34, x); d = S.smax(np.abs(z + .8 * np.sin(x * .09)) - th, (y - top) * .8, 2.0); d = S.smax(d, np.abs(x) - 47.5, 1.5)
        e = (np.hypot((x + 9.5 + .05 * (y - 22)) / (7.6 - .16 * np.maximum(0, y - 21)), (y - 21.2) / 10.2) - 1) * 7.6; d = S.smax(d, -e, .9); base = S.smin(S.ell(p, (-9, -8, 5), (34., 17.0, 24.)), S.ell(p, (26, -9, 2), (26., 14., 18.)), 5.); return S.smin(d + n + est + gr, base + .5 * n, 3.6) * .86
    corpo(P, f, (-W / 2 - 1, -2.6, -20.), (W / 2 + 1, H + 3., 30.), L, lambda p, n: _pele(p, n, H), (30000, 6200, 1000), 'rocha', (.44, .85), 3.5); P.cards.pbr[:, 3] = .8
    # steps of wood with a rail, up the scree and into the window
    C = Mat('8a6844', .85); C2 = Mat('6f5236', .88); n = 64; z0, z1, h1 = 33.5, 5.5, 11.6; P.d = 72
    for i in range(n):
        t = (i + .5) / n; z = z0 + (z1 - z0) * t; h = h1 * (i + 1) / n; L < 2 and b.box((-9.5, -z, h - .05), (2.6, (z0 - z1) / n + .06, .09), C if i % 2 else C2); P.solid(-9.5, -z, -1, 2.6, (z0 - z1) / n + .04, h + 1)
    for s in (-1, 1):
        L < 2 and b.tube([(-9.5 + s * 1.28, -z0, .95), (-9.5 + s * 1.28, -z1, h1 + .95)], .035, C2, 6 if L == 0 else 3); L == 0 and [b.tube([(-9.5 + s * 1.28, -(z0 + (z1 - z0) * t), h1 * t - .4), (-9.5 + s * 1.28, -(z0 + (z1 - z0) * t), h1 * t + .97)], .04, C2, 5) for t in np.linspace(0, 1, 13)]
        L == 0 and [b.box((-9.5 + s * 1.28, -(z0 + z1) / 2, h1 / 2 - .22), (.08, math.hypot(z0 - z1, h1), .2), C2, 0, 1, _incl(math.atan2(h1, z0 - z1)))]
    P.solid(-9.5, 1.0, -1, 13.5, 13.5, h1 + 1); b.box((-9.5, -1.4, h1 - .08), (6.0, 9.0, .14), C) if L < 2 else None
    for x0, x1, w, h in ((-47, -17.4, 13., 38.), (-2.2, 14, 13., 27.), (14, 27.5, 11., 15.), (33.5, 44.5, 8., 16.)): P.solid((x0 + x1) / 2, 0, -2, x1 - x0, w, h + 2)
    P.solid(-9.5, 0, 33.5, 16, 10, 7); [P.solid(x, -8, -2, 10, 12, h + 2) for x, h in ((-32, 5.5), (-20.5, 7.2), (2, 6.8), (14, 4.6))]; P.solid(28, 0, -2, 38, 20, 5.0)
    [P.light((x, -22, 2.2), 'ff9a4a', 26) for x in (-26, -9.5, 8)]; return P


def _pele(p, n, H):
    x, y, z = p.T; C, R = _cor_capivara(p, n, H); s = st(9., 3., y) * st(8., 12., z + np.abs(x) * .1); D = Fe.tint('9a6248', (.6 * st(.3, .8, .5 + .5 * S.noise(p, .5, 21)), '84523c'), (.6 * st(.45, .7, .5 + .5 * S.noise(p, .33, 23)), '6e6440')); return C * (1 - s)[:, None] + D * s[:, None], R


def _incl(a): c, s = math.cos(a), math.sin(a); return np.array(((1, 0, 0), (0, c, -s), (0, s, c)))


def paredao(L, k):
    """A stretch of the canyon: conglomerate in thick layers, worn into round-shouldered towers with dark clefts between them, hollowed out at the foot."""
    W, H, sd = ((44., 36., 411), (32., 29., 412), (38., 42., 413))[k]; P = Prefab(W + 2, 22, H + 3, seed=sd); rg = np.random.default_rng(sd); q = rg.uniform(0, TAU, 9); m = int(W / 7.5); cx = np.linspace(-W / 2 + 3, W / 2 - 3, m) + rg.uniform(-1.4, 1.4, m); cr = rg.uniform(3.6, 5.8, m); ch = H * rg.uniform(.78, 1.04, m); cz = rg.uniform(-1.6, 1.8, m)
    def f(p):
        x, y, z = p.T; w = p + .8 * np.stack([S.noise(p, .3, 3), S.noise(p, .3, 4), S.noise(p, .3, 6)], 1); X, Y, Z = w.T; yw = y + 2.0 * S.noise(p, .09, 31); amp = .06 + .24 * st(.35, .75, .5 + .5 * S.noise(p, .15, 33)); est = amp * np.sin(yw * 1.5 + .9 * S.noise(p, .2, 5)) + .55 * amp * np.sin(yw * 3.8 + S.noise(p, .4, 7)) + .55 * S.noise(p * (1, .09, 1), .55, 35) + .25 * S.noise(p * (1, .13, 1), 1.3, 36); d = z + 1.2 + .6 * np.sin(x * .21 + q[0])
        for i in range(m): e = np.hypot(X - cx[i], Z - cz[i]) - cr[i] * (1 - .10 * (y / H) ** 2); d = S.smin(d, S.smax(e, y - ch[i] + .04 * (X - cx[i]) ** 2, 3.0), 1.1)
        d = S.smax(d, y - (H * .93 + 1.2 * np.sin(x * .17 + q[1])), 2.0); toca = S.ell(p, (rg0[0], 1.4, 6.5), (rg0[1], 4.2, 4.6)); d = S.smax(d, -toca, 1.0); return S.smax(S.smax(d + est + .45 * S.noise(p, .5, 9) + .16 * S.noise(p, 1.8, 10), -z - 7.5, .6), np.abs(x) - W / 2 - .4 * np.sin(y * .5 + q[4]), .8) * .84
    rg0 = (rg.uniform(-W * .28, W * .28), rg.uniform(5.5, 9)); corpo(P, f, (-W / 2 - 1.4, -3.2, -8.2), (W / 2 + 1.4, H + 2.5, 10.5), L, lambda p, n: _cor_capivara(p, n, H), (15000, 3200, 620), 'rocha', (.40, .72), 2.6)
    for u in np.arange(-W / 2 + 2, W / 2 - 1, 4.): P.solid(u, 1.0, -3, 4., 11., H * .55 + 3); P.solid(u, 1.4, H * .55, 4., 11., H * .34)
    P.cards.pbr[:, 3] = .8; return P


# ------------------------------------------------------------------ what people painted on the rock, traced after photographs of the park: each figure is a list of strokes and filled shapes, head to the left, metres, y up
OC = ('8a2a1a', '7a2216', '9c3520', 'a5442a'); CL = ('ddd2bf', 'cfc2ac')
_el = lambda cx, cy, rx, ry, n=16, g=0.: [(cx + rx * math.cos(a) * math.cos(g) - ry * math.sin(a) * math.sin(g), cy + rx * math.cos(a) * math.sin(g) + ry * math.sin(a) * math.cos(g)) for a in np.arange(n) * TAU / n]


def capivara():
    """The mark of the park: a large animal in outline round a body of solid red, with a young one running below."""
    q = lambda *P: [((x - 250) / 150, (170 - y) / 150) for x, y in P]; S_ = lambda w, *P: ('s', q(*P), w, 0)
    return [S_(.055, (118, 38), (88, 46), (62, 68), (50, 92), (62, 100), (92, 92), (122, 84), (142, 98), (160, 118), (176, 138), (190, 152)), S_(.055, (118, 38), (142, 44), (156, 62), (170, 84), (190, 108), (240, 104), (300, 98), (350, 94), (382, 90), (396, 72), (408, 60), (412, 74), (402, 100), (396, 124)), S_(.05, (190, 152), (160, 166), (128, 180), (100, 190)), S_(.05, (222, 168), (190, 192), (156, 216), (124, 240)), S_(.05, (222, 168), (270, 176), (320, 176), (366, 164)), S_(.05, (366, 164), (380, 200), (396, 246)), S_(.05, (396, 124), (414, 160), (430, 196), (444, 224)), ('f', q(*_el(290, 137, 95, 27, 22)), 1),
            ('f', q(*_el(282, 222, 36, 21, 16)), 0), ('f', q((258, 210), (238, 190), (222, 184), (206, 192), (208, 200), (228, 202), (250, 224)), 0), S_(.05, (222, 186), (226, 174)), S_(.045, (214, 188), (208, 178)), S_(.05, (252, 232), (222, 236), (194, 246)), S_(.05, (250, 226), (218, 228), (188, 230)), S_(.05, (312, 226), (344, 222), (374, 214)), S_(.05, (312, 232), (342, 236), (370, 236)), S_(.055, (314, 212), (324, 192)), ('f', q(*_el(276, 312, 17, 15, 12)), 2), *[S_(.03, (276, 312), (276 + 26 * a, 312 + 22 * c), (276 + 42 * a, 312 + 30 * c)) for a, c in ((-1, -1), (1, -1), (-1, 1.2), (1, 1.1))]]


def gente(pose=0, k=0):
    """People half a metre tall: arms up round a tree, with a spear, running, dancing, face to face."""
    A = {0: (((-.02, .40), (-.13, .47), (-.17, .62)), ((.02, .40), (.13, .47), (.17, .62)), ((0, .17), (-.07, .08), (-.09, 0)), ((0, .17), (.07, .08), (.09, 0))), 1: (((-.02, .40), (-.15, .42), (-.24, .46)), ((.02, .40), (.12, .33), (.16, .24)), ((0, .17), (-.12, .11), (-.15, 0)), ((0, .17), (.09, .10), (.19, .04))), 2: (((0, .40), (-.10, .34), (-.17, .42)), ((0, .40), (.10, .32), (.07, .22)), ((0, .17), (-.14, .13), (-.21, .03)), ((0, .17), (.10, .14), (.22, .16))), 3: (((-.02, .40), (-.12, .50), (-.10, .64)), ((.02, .40), (.14, .36), (.20, .28)), ((0, .17), (-.03, .08), (-.02, 0)), ((0, .17), (.11, .14), (.09, .03)))}[pose]
    o = [('s', P, w, k) for P, w in zip(A, (.030, .030, .038, .038))]; o += [('f', [(-.045, .42), (.045, .42), (.030, .28), (.036, .16), (-.036, .16), (-.030, .28)], k), ('f', _el(0, .50, .042, .050, 12), k)]
    if pose == 1: o.append(('s', [(-.46, .40), (-.24, .46), (.02, .53)], .018, k))
    return o


def ema(k=0):
    B_ = _el(0, .46, .26, .15, 18, .12); return [('f', B_, k), ('s', [(-.20, .52), (-.30, .68), (-.27, .88), (-.32, 1.02)], .042, k), ('s', [(-.32, 1.02), (-.43, 1.0)], .040, k), ('s', [(-.03, .33), (-.08, .17), (-.03, 0), (-.12, -.01)], .032, k), ('s', [(.08, .34), (.14, .18), (.10, .0), (.01, -.01)], .032, k)] + [('s', [(.20, .46 + .05 * i), (.34 + .02 * i, .40 + .07 * i)], .020, k) for i in range(4)]


def galheiro(k=0, n=3):
    """A stag with branching antlers."""
    o = [('f', [(-.34, .66), (-.20, .78), (.12, .77), (.38, .74), (.46, .64), (.38, .54), (.10, .50), (-.22, .53)], k), ('f', [(-.34, .70), (-.46, .94), (-.60, .92), (-.61, .87), (-.50, .84), (-.44, .62), (-.24, .56)], k), ('s', [(.44, .70), (.52, .76)], .035, k)] + [('s', [(x, .56), (x + a, .28), (x + b_, .0)], .038, k) for x, a, b_ in ((-.24, -.10, -.16), (-.15, .02, -.02), (.28, .03, -.02), (.38, .10, .16))]
    for s in (-1, 1): Q = [(-.47 + s * .02, .93), (-.45 + s * .09, 1.10), (-.44 + s * .20, 1.30)]; o.append(('s', Q, .026, k)); o += [('s', [Q[1] if i == 0 else Q[2] if i == 2 else (-.445 + s * .145, 1.20), (-.445 + s * (.02 if i % 2 else .27), 1.22 + .11 * i)], .020, k) for i in range(n)]
    return o


def onca(k=1):
    return [('s', [(-.62, .52), (-.70, .44), (-.62, .36), (-.44, .38), (-.36, .30), (.30, .28), (.44, .38), (.42, .56), (.20, .60), (-.30, .58), (-.44, .64), (-.52, .70), (-.56, .60), (-.62, .52)], .034, k), ('s', [(.43, .52), (.66, .60), (.84, .78), (.80, .94)], .036, k)] + [('s', [(x, .30), (x + a, .14), (x + a - .06, .0)], .042, k) for x, a in ((-.34, -.08), (-.20, .03), (.20, -.03), (.36, .08))] + [('f', _el(x, y, .030, .026, 8), k) for x, y in ((-.28, .48), (-.14, .42), (-.10, .52), (.04, .45), (.16, .51), (.22, .40), (.32, .47), (-.30, .38))]


def tatu(k=0): return [('f', [(-.30, .10), (-.27, .24), (-.12, .34), (.08, .34), (.24, .24), (.30, .10)], k), ('s', [(-.28, .16), (-.42, .10), (-.48, .06)], .05, k), ('s', [(.28, .13), (.46, .06), (.62, .07)], .026, k)] + [('s', [(x, .11), (x + .01, .0)], .040, k) for x in (-.20, -.08, .10, .20)]


def escada(L_=2.4, k=1):
    """The long band of strokes under a row of pale figures."""
    o = [('s', [(-L_ / 2, .0), (0, -.03), (L_ / 2, .01)], .020, 4), ('s', [(-L_ / 2, .20), (0, .18), (L_ / 2, .20)], .020, 4)]; o += [('f', [(x, .025), (x + .045, .025), (x + .045, .165), (x, .165)], k) for x in np.arange(-L_ / 2 + .04, L_ / 2 - .05, .083)]
    for x, h in ((L_ / 2 + .13, .62), (L_ / 2 + .34, .60), (-.55, .78)): o += [('f', [(x - .035, .05), (x - .085, h * .45), (x - .04, h * .9), (x, h), (x + .04, h * .9), (x + .085, h * .45), (x + .035, .05)], 4), ('s', [(x, h * .92), (x + .085, h * .5), (x + .02, .06), (x - .02, .06), (x - .085, h * .5), (x, h * .92)], .016, k), ('s', [(x - .03, .05), (x - .10, -.12)], .022, k), ('s', [(x + .03, .05), (x + .10, -.12)], .022, k)]
    return o


def arvore(k=2):
    """People with raised arms on both sides of a tree."""
    o = [('s', [(0, 0), (.02, .5), (0, 1.12)], .040, k)] + [('s', [(0, y), (s * .16, y + .13), (s * .30, y + .34)], .022, k) for y in (.45, .66, .86) for s in (-1, 1)]
    for i, x in enumerate((-1.12, -.86, -.60, -.36, .36, .60, .86, 1.12)): o += [desloca(q, x, .02 * (i % 3), .95) for q in gente(0 if i % 3 else 3, k)]
    return o


def desloca(q, x, y, e=1., vira=False):
    T_ = lambda p: (x + (-p[0] if vira else p[0]) * e, y + p[1] * e); P_ = [T_(p) for p in q[1]]
    if q[0] == 's': return ('s', P_, q[2] * e, q[3])
    return ('f', P_[::-1] if vira else P_, q[2])


def pinta(P, cenas, z0=4.):
    """Lay the figures on the rock: every point falls on the wall along its depth, a finger's breadth in front of it."""
    from mathutils import Vector; from mathutils.bvhtree import BVHTree; from mathutils.geometry import tessellate_polygon
    K = P.cards; T_ = BVHTree.FromPolygons([tuple(q) for q in K.pos.astype(float)], [tuple(int(k) for k in q) for q in np.asarray(K.idx).reshape(-1, 3)]); rg = np.random.default_rng(5); C = [Mat(c, .95) for c in OC + CL]
    def cai(u, v):
        h, n, _, _ = T_.ray_cast(Vector((u, -z0, v)), Vector((0, 1, 0)))
        if h is None: return None
        n = -n if n.y > 0 else n; return np.array(h) + np.array(n) * .014 + np.array((0, -.022, 0))
    def poe(V, F, m):
        W = [cai(*p) for p in V]; F = [f for f in F if all(W[i] is not None for i in f)]
        if F: P.b.add([w if w is not None else np.zeros(3) for w in W], F, m)
    for q in cenas:
        m = C[(q[3] if q[0] == 's' else q[2]) % len(C)]
        if q[0] == 's':
            A = np.array(q[1], float); l = np.r_[0, np.cumsum(np.hypot(*np.diff(A, axis=0).T))]; n = max(2, int(l[-1] / .055) + 1); s_ = np.linspace(0, l[-1], n + 1); X = np.c_[pchip(l, A[:, 0], s_), pchip(l, A[:, 1], s_)]; D = np.gradient(X, axis=0); D /= np.hypot(*D.T)[:, None] + 1e-9; w = q[2] / 2 * rg.uniform(.78, 1.18, n + 1); N_ = np.c_[-D[:, 1], D[:, 0]]
            V = [tuple(p) for p in X + N_ * w[:, None]] + [tuple(p) for p in X - N_ * w[:, None]]; poe(V, [(n + 1 + i, n + 2 + i, i + 1, i) for i in range(n)], m)
        else:
            V = [tuple(p) for p in q[1]]; F = [tuple(t) for t in tessellate_polygon([[Vector((x, y, 0)) for x, y in V]])]
            for _ in range(8):
                G = []
                for a, b_, c in F:
                    e = [(math.dist(V[i], V[j]), i, j, k_) for i, j, k_ in ((a, b_, c), (b_, c, a), (c, a, b_))]; d, i, j, k_ = max(e)
                    if d < .085: G.append((a, b_, c)); continue
                    V.append(((V[i][0] + V[j][0]) / 2, (V[i][1] + V[j][1]) / 2)); r = len(V) - 1; G += [(i, r, k_), (r, j, k_)]
                if len(G) == len(F): break
                F = G
            F = [f if (V[f[1]][0] - V[f[0]][0]) * (V[f[2]][1] - V[f[0]][1]) - (V[f[1]][1] - V[f[0]][1]) * (V[f[2]][0] - V[f[0]][0]) > 0 else f[::-1] for f in F]; poe(V, F, m)


def pchip(x, y, u):
    from scipy.interpolate import PchipInterpolator; return PchipInterpolator(x, y)(u) if len(x) > 2 else np.interp(u, x, y)


def toca(L):
    """The shelter below the arch: a wall that leans over whoever stands there, painted for thousands of years, with a walkway of planks so that nobody touches it."""
    W, H = 50., 21.; P = Prefab(W, 24, H + 3, seed=420); rg = np.random.default_rng(420); Yp = np.array([-4, 0, .7, 1.1, 1.6, 2.6, 4.2, 5.8, 6.8, 7.8, 9.0, 10.6, 14., 21., 25.]); Zn = np.array([5.2, 3.6, 3.0, 1.0, -.6, -1.25, -1.45, -1.0, .2, 2.6, 5.3, 6.6, 6.2, 4.4, 3.4]); Zf = np.array([7.4, 6.8, 6.5, 6.3, 6.1, 6.0, 5.8, 5.9, 6.2, 6.6, 6.8, 6.9, 6.3, 4.4, 3.4])
    def nicho(x): return st(22.5, 17., np.abs(x + .8 * np.sin(x * .3)))
    def f(p):
        x, y, z = p.T; w = S.noise(p, .16, 3); k = nicho(x); yw = y + 1.4 * S.noise(p, .10, 31) * (1 - .6 * k); fr = pchip(Yp, Zn, np.clip(y, -4, 25)) * k + np.interp(yw, Yp, Zf) * (1 - k); liso = 1 - .80 * k * st(1.2, 1.9, y) * st(7.0, 6.0, y)
        est = (.24 * np.sin(yw * 1.7 + S.noise(p, .22, 4)) + .13 * np.sin(yw * 4.6 + S.noise(p, .4, 6))) * liso + .06 * np.sin(y * 2.2 + x * .22) * (1 - liso); n = (.55 * S.noise(p, .34, 9) + .20 * S.noise(p, 1.5, 10)) * liso + .10 * S.noise(p, .7, 12); gr = .5 * S.noise(p * (1, .10, 1), .5, 35) * liso * st(7.5, 10, y)
        top = y - (H + 1.3 * np.sin(x * .15 + 1) + 1.6 * w); return S.smax(S.smax(S.smax((z - fr) * .72, top * .8, 2.2) + est + n + gr, -z - 8.5, .6), np.abs(x) - W / 2 + 1.2 - .4 * np.sin(y * .5), .9) * .9
    def look(p, n):
        C, R_ = _cor_capivara(p, n, H); x, y, z = p.T; k = nicho(x) * st(1.0, 1.7, y) * st(8.4, 6.6, y) * st(3.2, 1.0, z); a = .5 + .5 * S.noise(p, .30, 41); e = .5 + .5 * S.noise(p * (1, 2.2, 1), .55, 43); g = .5 + .5 * S.noise(p, 3.4, 45)
        D = Fe.tint('a86a50', (.7 * st(.45, .8, a), 'b67a60'), (.55 * st(.55, .2, a), 'a05e44'), (.45 * st(.60, .85, e), 'a07450'), (.40 * st(.66, .92, e) * st(.6, .3, a), 'c8a890'), (.18 * st(.62, .9, g), '6e4632')); s = nicho(x) * st(1.5, .6, y) * st(-2, 1, z); C = C * (1 - k)[:, None] + D * k[:, None]; return C * (1 - .55 * s)[:, None] + np.array((.70, .60, .52)) * (.55 * s)[:, None], R_
    corpo(P, f, (-W / 2 - .6, -3., -9.4), (W / 2 + .6, H + 3., 9.6), L, look, (22000, 4400, 800), 'rocha', (.26, .62), 1.8); P.cards.pbr[:, 3] = .8; b = P.b
    if L == 0:
        cenas = []; ps = lambda fig, x, y, e=1., v=False: cenas.extend(desloca(q, x, 2.35 + (y - 2.2) * 1.18, e * 1.26, v) for q in fig)
        ps(capivara(), -1.2, 3.9, 1.0); ps(escada(2.8), 6.2, 2.35, 1.0); ps(galheiro(1), 5.4, 3.5, 1.05); ps(galheiro(0, 2), 7.6, 3.75, .7, True); ps(arvore(), -8.6, 2.5, 1.15); ps(ema(0), -5.0, 2.3, 1.0); ps(ema(2), -4.0, 2.2, .8); ps(onca(), 10.9, 3.2, 1.15); [ps(gente(q, 0), x, y, e, v) for q, x, y, e, v in ((1, 12.5, 2.6, 1.2, False), (1, 13.2, 3.0, 1.1, False), (2, 13.9, 2.5, 1.2, False), (1, 12.9, 4.0, .95, False), (3, 2.2, 2.3, 1.5, False), (3, 2.95, 2.28, 1.45, True), (0, 3.7, 2.4, 1.2, False))]
        ps(tatu(3), -12.6, 2.3, 1.1); ps(galheiro(2), -13.2, 3.6, .95, True); [ps(gente(int(rg.integers(4)), int(rg.integers(4))), x, y, rg.uniform(.7, 1.1), rg.random() < .5) for x, y in ((-15.6, 2.5), (-15.0, 2.9), (-14.4, 2.45), (-11.2, 4.6), (-10.4, 4.7), (-6.4, 4.4), (-3.4, 3.6), (1.6, 4.4), (3.2, 4.3), (8.9, 2.4), (9.4, 4.5), (14.9, 3.7), (15.5, 2.7))]
        for x, y in ((-7.0, 2.35), (4.6, 4.75), (15.0, 4.6), (-12.0, 3.2)): cenas += [('s', [(x + .17 * i, y + (.22 if i % 2 else 0)) for i in range(7)], .034, int(rg.integers(4)))]
        for x, y in ((-2.6, 5.15), (9.8, 2.35), (-14.2, 4.75)): cenas += [('f', _el(x + .13 * (i % 6), y + .13 * (i // 6), .036, .036, 8), 3) for i in range(12)]
        for x, y in ((.4, 2.35), (11.6, 4.75)): cenas += [('s', [(x + .12 * i, y), (x + .12 * i + .01, y + .34)], .030, 0) for i in range(6)]
        pinta(P, cenas)
    # the walkway, its rail, two boards that explain, steps at both ends
    C1, C2 = Mat('8a6844', .85), Mat('6f5236', .88); zt = 1.25; y0, y1 = -5.6, -3.9; ym, dw = (y0 + y1) / 2, y1 - y0
    if L < 2: [b.box((x, ym, zt - .04), (.27 if L == 0 else 1.1, dw, .07), C1 if i % 2 else C2) for i, x in enumerate(np.arange(-16.3, 16.4, .3 if L == 0 else 1.15))]
    else: b.box((0, ym, zt - .05), (33, dw, .1), C1)
    P.solid(0, ym, 0, 33, dw, zt)
    for y in (y0 + .05, y1 - .05):
        s = (-1 if y < ym else 1); L < 2 and [b.tube([(-16.5, y, zt + h), (16.5, y, zt + h)], .035, C2, 6 if L == 0 else 3) for h in (.95, .5)]; L == 0 and [b.box((x, y, zt / 2 + .5), (.09, .09, zt + 1.0), C2) for x in np.arange(-16.5, 16.6, 1.65)]; P.solid(0, y + s * .06, zt, 33, .1, 1.0)
    for s in (-1, 1):
        for i in range(7): h = zt * (7 - i) / 7.; x = s * (16.65 + .32 * i); b.box((x, ym, h - .05), (.34, dw, .1), C2 if i % 2 else C1); P.solid(x, ym, 0, .33, dw, h)
    for x in (-6., 6.): L < 2 and (b.box((x, y1 - .22, zt + 1.12), (1.5, .05, .55), Mat('4a6a3a', .6), 0, 1, _incl(-.9)), b.box((x, y1 - .1, zt + .5), (.08, .08, 1.0), C2))
    for u in np.arange(-W / 2 + 2, W / 2 - 1, 4.): dentro = abs(u) < 19; P.solid(u, 5.2 if dentro else 1.5, -1, 4., 8.2 if dentro else 14, 9.5); P.solid(u, 1.0, 8.5, 4., 14.5, H - 9); dentro and P.solid(u, -1.2, -1, 4., 4.8, 1.75)
    [P.light((x, -4.6, 3.4), 'ffdcae', 11) for x in (-11, 0, 11)]; return P


# ------------------------------------------------------------------ the bridge of Mestre João Isidoro França
def mastro(L):
    """The one mast of the bridge, which stands astride the deck: legs that sweep in from both edges, a bare concrete shaft with the lift running up its side, and ninety metres up a round lookout with a band of turquoise glass. Zero is the deck; +y runs along it. A door in the glass leads out to a ledge."""
    P = Prefab(23, 9, 80, seed=430); b = P.b; B0 = L == 0; CC = Mat('b8b3a8', .88); CC2 = Mat('a49f94', .9); BRC = Mat('e6e8e8', .42, .1); PR = Mat('aab4b8', .35, .5); TQ = Mat('2fb9a6', .08, .1, 'glass'); PIS = Mat('8f9698', .5)
    Zp = np.array([-26, -2, 3, 8, 13, 18, 22, 26, 30.]); Xc = pchip(Zp, [10.1, 10.1, 9.9, 9.0, 7.2, 4.7, 2.6, 1.3, 1.25], np.linspace(-26, 30, 57)); z_ = np.linspace(-26, 30, 57); Hx = pchip(Zp, [1.3, 1.3, 1.3, 1.4, 1.6, 1.8, 1.75, 1.32, 1.25], z_); Hy = pchip(Zp, [4.3, 3.9, 3.6, 3.3, 3.05, 2.9, 2.8, 2.72, 2.7], z_)
    I = [0, *range(24, 57, 1 if B0 else 3 if L == 1 else 8)]; I = I if I[-1] == 56 else I + [56]; c = .35
    for s in (-1, 1):
        G = np.array([[(s * Xc[i] + u, v, z_[i]) for u, v in ((-Hx[i] + c, -Hy[i]), (Hx[i] - c, -Hy[i]), (Hx[i], -Hy[i] + c), (Hx[i], Hy[i] - c), (Hx[i] - c, Hy[i]), (-Hx[i] + c, Hy[i]), (-Hx[i], Hy[i] - c), (-Hx[i], -Hy[i] + c))] for i in I]); b.grid(G, CC, closed_v=True)
        for a, e in zip((0, 24, 31, 36, 41, 46), (24, 31, 36, 41, 46, 52)): P.casco([(s * Xc[i] + u * Hx[i], v * Hy[i], z_[i]) for i in (a, e) for u in (-1, 1) for v in (-1, 1)])
    zt = 64.4; g = .30; Q = [(-2.15, -2.7), (-.7, -2.7), (-.7, -2.7 + g), (.7, -2.7 + g), (.7, -2.7), (2.15, -2.7), (2.5, -2.35), (2.5, 2.35), (2.15, 2.7), (.7, 2.7), (.7, 2.7 - g), (-.7, 2.7 - g), (-.7, 2.7), (-2.15, 2.7), (-2.5, 2.35), (-2.5, -2.35)] if B0 else [(-2.5, -2.7), (2.5, -2.7), (2.5, 2.7), (-2.5, 2.7)]
    b.grid(np.array([[(x, y, z) for x, y in Q] for z in (28., zt)]), CC, closed_v=True); P.solid(0, 0, 24, 5, 5.4, 41)
    if B0:
        for z in np.arange(30, 64, 4.2): [b.box((x, s * 2.7, z), (1.5, .02, .07), CC2) for s in (-1, 1) for x in (-1.45, 1.45)]; b.box((-2.5, 0, z), (.02, 4.7, .07), CC2)
        for i in range(17): [b.box((x, s * 2.55, 35.2 + i * 1.62), (.42, .5, .55), PR, .05, 1) for s in (-1, 1) for x in (-.36, .36)]
    if L < 2: # the lift runs in a cage of steel against the side
        xa, xb = 2.5, 4.5; [b.tube([(x, y, 23.0), (x, y, 65.)], .08, PR, 5 if B0 else 3) for x in (xb,) for y in (-1.05, 1.05)]; n = 20 if B0 else 7
        for i in range(n + 1):
            z = 23 + 42 * i / n; b.tube([(xa, -1.05, z), (xb, -1.05, z), (xb, 1.05, z), (xa, 1.05, z)], .055, PR, 4 if B0 else 3)
            if B0 and i < n: z2 = 23 + 42 * (i + 1) / n; b.tube([(xb, -1.05, z), (xb, 1.05, z2)], .035, PR, 3); [b.tube([(xa, y, z), (xb, y, z2)], .035, PR, 3) for y in (-1.05, 1.05)]
        b.box(((xa + xb) / 2 - .1, 0, 44.), (1.6, 1.9, 42), Mat('4f8f92', .15, .1, 'glass'))
        b.box((8.62, 0, 1.35), (.14, 1.9, 2.5), PR, .03, 1); b.box((8.54, 0, 1.2), (.04, .03, 2.2), PRETO); b.box((8.5, 0, 2.95), (.16, 2.6, .5), Mat('0b6b3a', .5)); B0 and b.box((8.53, 1.35, 1.25), (.05, .18, .28), PRETO)
    # the lookout
    n = (48, 24, 12)[L]; F0 = 67.05; Rg, Rr = 6.45, 7.9; b.revolve([(2.6, 63.6), (3.4, 64.4), (5.6, 65.4), (7.2, 66.15), (7.8, 66.6), (Rr, 66.8), (Rr, F0)], BRC, n, 'z'); b.revolve([(Rr, F0), (Rg, F0)], PIS, n, 'z'); b.revolve([(Rg + .05, 69.95), (7.2, 70.0), (7.62, 70.45), (7.7, 70.95), (7.45, 71.6), (6.7, 72.1), (5.2, 72.35), (4.4, 72.4), (4.4, 74.1), (4.2, 74.3), (0, 74.4)], BRC, n, 'z'); m = 24; a_ = np.arange(m + 1) * TAU / m; porta = 18 # segment that opens: towards -y, along the deck
    for k in range(m):
        a0, a1 = a_[k], a_[k + 1]; am = (a0 + a1) / 2; p = lambda a, r, z: (r * math.cos(a), r * math.sin(a), z); R_ = np.array(((math.cos(am), -math.sin(am), 0), (math.sin(am), math.cos(am), 0), (0, 0, 1))); w = 2 * Rg * math.sin(TAU / m / 2); abre = k == porta
        if L == 2 and k % 2: continue
        dk = 2 if L == 2 else 1; a1 = a_[k + dk]
        if not abre: b.add([p(a0, Rg, F0), p(a1, Rg, F0), p(a1, Rg, 67.95), p(a0, Rg, 67.95)], [(0, 1, 2, 3)], BRC); b.add([p(a0, Rg, 67.95), p(a1, Rg, 67.95), p(a1, Rg, 69.95), p(a0, Rg, 69.95)], [(0, 1, 2, 3)], TQ)
        if L == 0:
            if not abre: b.add([p(a0, Rg - .10, F0), p(a1, Rg - .10, F0), p(a1, Rg - .10, 67.95), p(a0, Rg - .10, 67.95)], [(3, 2, 1, 0)], BRC); b.add([p(a0, Rg - .10, 67.95), p(a1, Rg - .10, 67.95), p(a1, Rg, 67.95), p(a0, Rg, 67.95)], [(3, 2, 1, 0)], PR)
            b.box(p(a0, Rg - .02, (F0 + 69.95) / 2), (.12, .07, 69.95 - F0), PR, 0, 1, np.array(((math.cos(a0), -math.sin(a0), 0), (math.sin(a0), math.cos(a0), 0), (0, 0, 1))))
        if not abre: P.solid(*p(am, Rg, 0)[:2], F0, .14, w + .06, 2.9, am)
        q = 2 * (Rr - .08) * math.sin(TAU / m / 2); abre or P.solid(*p(am, Rr - .08, 0)[:2], F0, .08, q + .04, 1.05, am)
        if L == 0:
            if not abre: [b.tube([p(a0, Rr - .08, F0 + h), p(a1, Rr - .08, F0 + h)], .022, PR, 5) for h in (1.02, .68, .34)]
            b.tube([p(a0, Rr - .08, F0), p(a0, Rr - .08, F0 + 1.04)], .028, PR, 5)
    P.casco([(r * math.cos(a), r * math.sin(a), z) for a in a_[:-1] for r, z in ((Rr, 66.6), (Rr, F0))]); P.casco([(r * math.cos(a), r * math.sin(a), z) for a in a_[:-1:2] for r, z in ((7.5, 70.0), (7.5, 72.2))]); P.solid(0, 0, 72, 7.6, 7.6, 2.4)
    if L == 0: # inside: floor, ceiling with its lamps, the core with the door of the lift, a bench round it, telescopes
        b.revolve([(Rg - .1, F0 + .004), (0, F0 + .004)], PIS, 36, 'z'); b.revolve([(0, 69.94), (Rg - .02, 69.94)], BRC, 36, 'z'); [b.box((4.3 * math.cos(a), 4.3 * math.sin(a), 69.90), (.5, .5, .06), LAMP_) for a in a_[:-1:3]]
        b.box((0, 0, 68.5), (2.7, 2.7, 2.9), Mat('d8dcdc', .5)); b.box((1.37, 0, 68.15), (.04, 1.5, 2.15), PR); b.box((1.40, 0, 68.15), (.02, .03, 2.15), PRETO); b.box((1.38, 1.0, 68.3), (.04, .14, .26), PRETO); b.box((1.4, 0, 69.45), (.06, 1.2, .24), Mat('0b6b3a', .5))
        for k in range(20): a = a_[0] + (k + 5.) * TAU / 30 + .5; b.box((3.0 * math.cos(a), 3.0 * math.sin(a), F0 + .43), (.55, .6, .08), PAU2, 0, 1, np.array(((math.cos(a), -math.sin(a), 0), (math.sin(a), math.cos(a), 0), (0, 0, 1)))); k % 3 or b.box((3.0 * math.cos(a), 3.0 * math.sin(a), F0 + .2), (.3, .08, .4), PR)
        for a in (.9, 2.6, 4.0, 5.6): x, y = 5.7 * math.cos(a), 5.7 * math.sin(a); b.tube([(x, y, F0), (x, y, F0 + 1.05)], .05, PR, 6); b.tube([(x - .22 * math.cos(a), y - .22 * math.sin(a), F0 + 1.12), (x + .3 * math.cos(a), y + .3 * math.sin(a), F0 + 1.24)], [.07, .10], Mat('27406a', .4, .3), 8)
    P.solid(0, 0, F0, 2.7, 2.7, 2.9); P.olho((4.6, 0, F0 + 1.6), (-4.6, 0, F0 + 1.6), (0, 4.6, F0 + 1.6), (0, -4.6, F0 + 1.6)); P.x['entra'] = 1
    if L < 2: b.tube([(0, 0, 74.3), (0, 0, 79.6)], .05, PR, 4); b.sphere((0, 0, 79.7), .16, Mat('ff3a22', .3, 0, 'lamp'), 5, 7); [b.tube([(x, y, 74.3), (x, y, h)], .035, PR, 3) for x, y, h in ((2.6, 1.4, 77.2), (-2.2, 2.0, 76.4), (1.6, -2.7, 76.8))]
    [P.light((4.2 * math.cos(a), 4.2 * math.sin(a), 69.4), 'eafff8', 9) for a in (0, TAU / 3, 2 * TAU / 3)]; return P


# ------------------------------------------------------------------ the monument of the battle of the Jenipapo, Campo Maior
def jenipapo(L):
    """A slab of concrete thirty metres high and barely a metre and a half thick; at its foot the long low roof of the museum, a pool under it, and a broad stair that climbs like half a pyramid to the terrace."""
    P = Prefab(46, 34, 33, seed=440); b, rg = P.b, P.rg; B0 = L == 0; C = Mat('b9ad9c', .92); C2 = Mat('a89c8b', .93); C3 = Mat('cfc5b4', .9); PISO = Mat('b4705a', .95); ESC = Mat('4a443d', .85); ZT = 4.3
    b.box((0, 0, .05), (45, 33, .3), PISO)
    # the slab, marked by the boards it was cast in
    sx, sy = 9.0, 5.2; b.box((sx, sy, 15.8), (1.6, 6.2, 31.6), C, .06 if B0 else 0, 1); P.solid(sx, sy, 0, 1.6, 6.2, 31.8)
    if B0:
        for z in np.arange(1.6, 31.2, 1.5): [b.box((sx + s * .805, sy, z), (.012, 6.0, .035), C2) for s in (-1, 1)]; [b.box((sx, sy + s * 3.105, z), (1.4, .012, .035), C2) for s in (-1, 1)]
        for k in range(34): s = 1 if k % 2 else -1; z = rg.uniform(3, 30); h = rg.uniform(.6, 2.6); b.box((sx + s * .806, sy + rg.uniform(-2.8, 2.8), z), (.010, rg.uniform(.05, .22), h), C2)
    # the museum: a slab on set-back walls, open between them
    W, D, y0 = 30., 11., 4.5; b.box((-3, y0, ZT - .35), (W, D, .7), C, .04 if B0 else 0, 1); b.box((-3, y0, ZT + .22), (W, D, .44), C3); [b.box((-3 + s * (W / 2 - .1), y0, ZT + .65), (.2, D - .4, .5), C) for s in (-1, 1)]; b.box((-3, y0 + D / 2 - .1, ZT + .65), (W, .2, .5), C)
    [b.box((x, y0 - D / 2 + .1, ZT + .65), (w, .2, .5), C) for x, w in ((-14.6, 6.8), (6.6, 10.8))]
    for x, w in ((-15.6, 2.4), (-1.0, 3.0), (6.4, 4.0)): b.box((x, y0 + 1.2, 1.85), (w, 6.6, 3.7), ESC); P.solid(x, y0 + 1.2, 0, w, 6.6, 4)
    b.box((-3, y0 + D / 2 - .5, 1.85), (W - 1.4, .3, 3.7), ESC); P.solid(-3, y0 + D / 2 - .5, 0, W - 1, .4, 4); [b.add([(x0, y0 + D / 2 - .7, .9), (x1, y0 + D / 2 - .7, .9), (x1, y0 + D / 2 - .7, 3.0), (x0, y0 + D / 2 - .7, 3.0)], [(0, 1, 2, 3)], C3) for x0, x1 in ((-13, -9.4), (-8.6, -5), (1.2, 4))] if B0 else None
    P.solid(-3, y0, ZT - .7, W, D, 1.14); [P.solid(-3 + s * (W / 2 - .1), y0, ZT + .4, .2, D, .6) for s in (-1, 1)]; P.solid(-3, y0 + D / 2 - .1, ZT + .4, W, .2, .6); [P.solid(x, y0 - D / 2 + .1, ZT + .4, w, .2, .6) for x, w in ((-14.6, 6.8), (6.6, 10.8))]
    # the stair: half a pyramid of steps, broad at the foot, between two raking kerbs
    n = 26; yb, yt = -13.6, y0 - D / 2; h = ZT + .44
    for i in range(n):
        t0, z = i / n, h * (i + 1) / n; y = yb + (yt - yb) * t0; w = 13.6 - 4.6 * t0; dp = yt - y
        if L == 2 and i % 4: continue
        b.box((-5.0, y + dp / 2, z - h / n / 2 * (4 if L == 2 else 1)), (w, dp, h / n * (4 if L == 2 else 1)), C3 if i % 2 else C, 0, 1, None, (1, 1), ('bottom', 'back')); P.solid(-5.0, y + dp / 2, z - h / n, w, dp, h / n)
    for s in (-1, 1):
        q = lambda t, z, o=0.: (-5.0 + s * ((13.6 - 4.6 * t) / 2 + o), yb + (yt - yb) * t - .3, z); V = [q(0, .1), q(0, .1, .7), q(1, h + .28, .7), q(1, h + .28), q(0, .55), q(0, .55, .7), q(1, h + .62, .7), q(1, h + .62), q(1, .1, .7), q(1, .1)]; F_ = [(4, 5, 6, 7), (0, 1, 5, 4), (1, 8, 6, 5), (3, 0, 4, 7), (8, 9, 7, 6)]; b.add(V, F_ if s > 0 else [f[::-1] for f in F_], C)
    # the pool, and the plate with the words
    b.box((12.2, -7.8, .3), (15.4, 9.6, .3), C2); b.box((12.2, -7.8, .46), (14.6, 8.8, .06), Mat('3f6d66', .05)); [b.box(q, w, C) for q, w in (((12.2, -12.7, .42), (15.8, .4, .5)), ((12.2, -2.9, .42), (15.8, .4, .5)), ((4.5, -7.8, .42), (.4, 9.4, .5)), ((19.9, -7.8, .42), (.4, 9.4, .5)))]; P.solid(12.2, -7.8, 0, 15.8, 10.2, .66)
    b.box((2.6, -12.6, .75), (1.5, .5, 1.3), C, .03 if B0 else 0, 1); b.box((2.6, -12.87, .95), (1.2, .03, .8), Mat('c9ced0', .35, .6)); B0 and [b.box((2.6 + rg.uniform(-.04, .04), -12.89, 1.24 - .085 * i), (rg.uniform(.7, .98), .012, .028), PRETO) for i in range(8)]; P.solid(2.6, -12.6, 0, 1.5, .5, 1.5)
    [P.light((x, -1.0, 3.3), 'ffe2b0', 9) for x in (-12, 3)]; P.light((9, 0, 2.5), 'fff0d0', 14); return P


def cova(L, k):
    """A grave of the Cemetery of the Battalion: dark stones heaped over somebody whose name nobody wrote down, a wooden cross, ribbons."""
    P = Prefab(2.6, 3.2, 1.4, seed=450 + k); b, rg = P.b, P.rg; C = [Mat(c, .95) for c in ('4a403a', '5a4c43', '3d3531', '6b5a4e')]
    for i in range((34, 12, 5)[L]): a = rg.uniform(0, TAU); r = rg.uniform(0, 1) ** .6; x, y = r * .72 * math.cos(a), r * 1.15 * math.sin(a); s = rg.uniform(.16, .30) * (1 if L < 2 else 1.8); V, F = flora.block(rg, (s, s * .9, s * .7), int(rg.integers(9999)), 7 if L == 0 else 5, 0, 0); b.add(V + (x, y, .10 + .34 * (1 - r) + s * .1), F, [C[int(rg.integers(4))]] * len(F))
    if k: a = rg.uniform(-.09, .09); b.box((a * .3, -1.0, .62), (.075, .06, 1.25), PAU2, 0, 1, _roda(a)); b.box((a * .7, -1.02, .92), (.62, .055, .07), PAU2, 0, 1, _roda(a)); L == 0 and [b.box((x, -1.06, .80 - .05 * abs(x) * 6), (.03, .01, rg.uniform(.16, .34)), Mat(c, .8)) for x, c in ((-.2, 'e8c03a'), (-.1, 'd23a32'), (.08, '2f7fd0'), (.19, 'f2efe6'))]
    P.solid(0, 0, 0, 1.3, 2.1, .4); return P


def _roda(a): c, s = math.cos(a), math.sin(a); return np.array(((c, 0, s), (0, 1, 0), (-s, 0, c)))


# ------------------------------------------------------------------ the palace of Karnak
def coluna(b, x, y, z0, h, r, m, L):
    """A fluted column with a swelling shaft, an attic base and the scrolls of an Ionic capital."""
    n = (20, 10, 6)[L]; b.box((x, y, z0 + .09), (r * 2.9, r * 2.9, .18), m); b.revolve([(r * 1.38, z0 + .18), (r * 1.42, z0 + .26), (r * 1.18, z0 + .33), (r * 1.26, z0 + .41), (r * 1.02, z0 + .47)], m, n, 'z', (x, y, 0))
    if L == 0: a = np.arange(40) * TAU / 40; G = np.array([[(x + r * k * (1 - .055 * (i % 2)) * math.cos(q), y + r * k * (1 - .055 * (i % 2)) * math.sin(q), z) for i, q in enumerate(a)] for z, k in ((z0 + .47, 1.), (z0 + h * .4, .985), (z0 + h * .75, .92), (z0 + h - .52, .845))]); b.grid(G, m, closed_v=True)
    else: b.revolve([(r, z0 + .47), (r * .985, z0 + h * .4), (r * .845, z0 + h - .5)], m, n, 'z', (x, y, 0))
    zc = z0 + h; b.revolve([(r * .86, zc - .52), (r * .98, zc - .44), (r * .90, zc - .38), (r * 1.18, zc - .26)], m, n, 'z', (x, y, 0)); b.box((x, y, zc - .06), (r * 2.7, r * 2.5, .12), m); b.box((x, y, zc - .19), (r * 2.4, r * 2.2, .15), m)
    if L < 2: [b.revolve([(0, -r * 1.12), (r * .42, -r * 1.12), (r * .34, 0), (r * .42, r * 1.12), (0, r * 1.12)], m, 12 if L == 0 else 7, 'y', (x + s * r * 1.12, y, zc - .30)) for s in (-1, 1)]


def karnak(L):
    """The seat of the government, a white country house that took the name of an Egyptian temple: a porch of six Ionic columns under a pediment, three doors with fanlights, windows with little gables and balusters on both sides, lower wings with urns."""
    P = Prefab(60, 25, 13, seed=460); b, rg = P.b, P.rg; B0 = L == 0; W1 = Mat('f3f3f0', .62); W2 = Mat('e2e3e0', .7); JAN = Mat('2a3238', .2, .1); FER = Mat('23282b', .5); PIS = Mat('c9c4ba', .7); Z0 = 1.15; H = 7.4; yc = 3.5; w, d = 33., 15.
    corn = [(0, 0), (.10, .04), (.14, .22), (.30, .32), (.34, .46), (.42, .52), (.42, .62), (0, .70)]; base = [(.16, 0), (.16, .5), (.08, .58), (0, .6)]
    b.box((0, yc, Z0 / 2), (w + .6, d + .6, Z0), W2); P.solid(0, yc, 0, w + .2, d + .2, Z0); P.solid(0, yc, 0, w, d, H + 2.2)
    def jan(F, x, L=L): # a window: frame, little gable on brackets, balusters below
        a, c, z0, z1 = x - .72, x + .72, 1.55, 4.55; F.glaze(a, z0, c, z1, rg, L, .16, 2, 3, FER, .05, .72) if B0 else F.rect(a, z0, c, z1, JAN, .015)
        if L > 1: return
        for s in (a - .30, c): F.box(s, .55, s + .30, z1 + .12, 0, .13, W1)
        F.box(a - .42, z1 + .12, c + .42, z1 + .34, 0, .24, W1); b.add([F.p(a - .5, z1 + .34, .26), F.p(c + .5, z1 + .34, .26), F.p(x, z1 + .92, .26), F.p(a - .5, z1 + .34, 0), F.p(c + .5, z1 + .34, 0), F.p(x, z1 + .92, 0)], [(0, 1, 2), (1, 4, 5, 2), (3, 0, 2, 5)], W1); F.box(a - .36, 1.36, c + .36, 1.55, 0, .30, W1); F.box(a - .30, .55, c + .30, .72, 0, .22, W1)
        [b.revolve([(.05, .72), (.09, .86), (.05, 1.04), (.075, 1.2), (.05, 1.36)], W1, 7 if B0 else 4, 'z', tuple(F.p(a - .1 + i * .236, 0, .13))) for i in range(8 if B0 else 0)]
    for k, F in enumerate(arch.faces(b, w, d, 0, yc, Z0)):
        hs = []; xs = ([4.1, 8.0, w - 8.0, w - 4.1] if k == 0 else list(np.linspace(3, F.L - 3, 4 if k % 2 else 9)))
        hs = [(x - .72, 1.55, x + .72, 4.55, .72) for x in xs]; pt = [(w / 2 + q - .95, 0, w / 2 + q + .95, 4.7, .95) for q in (-3.6, 0, 3.6)] if k == 0 else []
        F.wall(0, 0, F.L, H, hs + pt, W1, L, .18); [jan(F, x) for x in xs]; F.mould(-.02, F.L + .02, 0, base, W2, False) if L < 2 else None; F.mould(0, F.L, H - .75, corn, W1) if L < 2 else F.box(-.3, H - .5, F.L + .3, H, 0, .4, W1); F.rect(0, H, F.L, H + 1.15, W1); L < 2 and F.box(-.06, H + 1.0, F.L + .06, H + 1.18, 0, .10, W1)
        if L < 2: [F.box(x, .6, x + .62, H - .75, 0, .10, W1) for x in ((0, w * .185, w * .815 - .62, F.L - .62) if k == 0 else (0, F.L - .62))]
        for a, z0, c, z1, r in pt:
            if B0: F.door(a, 0, c, z1, Mat('f0efe9', .5), 0, .16, 3, r); b.tube([F.p((a + c) / 2 + (r + .13) * math.cos(t), z1 - r + (r + .13) * math.sin(t), .04) for t in np.linspace(0, math.pi, 13)], .10, W1, 5, caps=False); [F.box(x, 0, x + .2, z1 - r, 0, .10, W1) for x in (a - .23, c + .03)]
            else: F.rect(a, 0, c, z1, JAN if L else W1, .015)
    b.add([(-w / 2, yc - d / 2, Z0 + H + .35), (w / 2, yc - d / 2, Z0 + H + .35), (w / 2, yc + d / 2, Z0 + H + .35), (-w / 2, yc + d / 2, Z0 + H + .35)], [(0, 1, 2, 3)], Mat('8f8d86', .95))
    # the porch: six columns, two and two at the corners, a pediment
    yp = yc - d / 2; pw, pd = 13.2, 4.6; b.box((0, yp - pd / 2, Z0 / 2), (pw + .8, pd, Z0), W2); b.box((0, yp - pd / 2, Z0 + .012), (pw + .6, pd - .1, .024), PIS); P.solid(0, yp - pd / 2, 0, pw + .8, pd, Z0 + .02)
    for i in range(6): y = yp - pd - .36 * (6 - i) + .18; b.box((0, y, Z0 * (i + .5) / 6.5), (pw - 1.6 + .5 * (6 - i), .40, Z0 * (i + .5) / 3.25), W2 if i % 2 else PIS, 0, 1, None, (1, 1), ('bottom',)); P.solid(0, y, 0, pw - 1.6 + .5 * (6 - i), .37, Z0 * (i + 1) / 6.5)
    Hc = 6.05; [coluna(b, x, yp - pd + .62, Z0, Hc, .36, W1, L) for x in (-6.1, -4.95, -1.75, 1.75, 4.95, 6.1)]; [P.solid(x, yp - pd + .62, 0, .8, .8, 9) for x in (-6.1, -4.95, -1.75, 1.75, 4.95, 6.1)]; z = Z0 + Hc; b.box((0, yp - pd / 2 + .1, z + .45), (pw + .1, pd - .2, .9), W1); G = Face(b, (-pw / 2 - .05, yp - pd + .2, z), (1, 0, 0), L); L < 2 and G.mould(0, pw + .1, .55, corn, W1)
    a, e, zt = pw / 2 + .45, yp - pd - .22, z + 1.22; b.add([(-a, e, zt), (a, e, zt), (0, e, zt + 2.35), (-a, yp, zt), (a, yp, zt), (0, yp, zt + 2.35)], [(1, 4, 5, 2), (3, 0, 2, 5), (0, 3, 4, 1)], W1); b.add([(-a + .5, e + .34, zt), (a - .5, e + .34, zt), (0, e + .34, zt + 2.1)], [(0, 1, 2)], W1)
    if L < 2: [b.tube([(s * (a - .1), e + .16, zt + .10), (0, e + .16, zt + 2.32)], .17, W1, 4) for s in (-1, 1)]; b.tube([(-a + .1, e + .16, zt + .10), (a - .1, e + .16, zt + .10)], .15, W1, 4)
    B0 and b.box((0, yp - pd / 2, z - .02), (pw - .4, pd - .5, .05), W2)
    # the low wings with urns on the parapet
    for s in (-1, 1):
        ww, wd = 12., 9.; x = s * (w / 2 + ww / 2); y = yc + 1.6; P.solid(x, y, 0, ww, wd, 6.2)
        for k, F in enumerate(arch.faces(b, ww, wd, x, y, 0)):
            if (k == 1 and s < 0) or (k == 3 and s > 0): continue
            F.rect(0, 0, F.L, 5.4, W1); L < 2 and F.mould(0, F.L, 4.55, corn, W1); F.rect(0, 5.25, F.L, 6.0, W1); xs = np.linspace(2.0, F.L - 2.0, 3 if k % 2 == 0 else 2); [(F.rect(u - .6, 1.7, u + .6, 3.9, JAN, .012), L < 2 and [F.box(*q, 0, .09, W2) for q in ((u - .76, 1.55, u + .76, 1.7), (u - .76, 3.9, u + .76, 4.08), (u - .76, 1.7, u - .6, 3.9), (u + .6, 1.7, u + .76, 3.9))]) for u in xs]
            if B0 and k == 0: [b.revolve([(.0, 6.0), (.20, 6.0), (.12, 6.12), (.10, 6.22), (.26, 6.42), (.30, 6.62), (.20, 6.74), (.24, 6.80), (.05, 6.88), (0, 7.02)], W1, 10, 'z', tuple(F.p(u, 0, -.25))) for u in (.4, F.L / 2, F.L - .4)]
        b.add([(x - ww / 2, y - wd / 2, 5.5), (x + ww / 2, y - wd / 2, 5.5), (x + ww / 2, y + wd / 2, 5.5), (x - ww / 2, y + wd / 2, 5.5)], [(0, 1, 2, 3)], Mat('8f8d86', .95))
    [P.light((x, yp - 1.6, 5.2), 'ffe9c4', 11) for x in (-4, 4)]; [P.light((x, yp - 4, 1.2), 'fff2dc', 9) for x in (-13, 13)]; return P


def lago_karnak(L):
    """The pool in front of the palace that doubles it in the still water: a long basin with a walk along one side and a round island of lawn."""
    P = Prefab(38, 22, .7, seed=461); b = P.b; CB = Mat('d3cec2', .85); n = (36, 20, 12)[L]; b.box((0, 0, .06), (37, 21, .12), Mat('2f4f49', .9)); b.add([(-18.1, -10.1, .32), (18.1, -10.1, .32), (18.1, 10.1, .32), (-18.1, 10.1, .32)], [(0, 1, 2, 3)], Mat('2c4c40', .03, .0, 'glass'))
    for x, y, w, d in ((0, -10.3, 37.4, .5), (0, 10.3, 37.4, .5), (-18.45, 0, .5, 20.2), (18.45, 0, .5, 20.2)): b.box((x, y, .22), (w, d, .44), CB, .03 if L == 0 else 0, 1); P.solid(x, y, 0, w, d, .44)
    x, y, r = 8.6, 1.4, 6.2; b.revolve([(r, 0), (r, .46), (r - .35, .46)], CB, n, 'z', (x, y, 0)); b.revolve([(r - .35, .45), (r * .6, .52), (0, .60)], GRAMA, n, 'z', (x, y, 0)); P.solid(0, 0, 0, 36.6, 20.4, .24)
    if L == 0: rg = P.rg; [b.revolve([(0, .335), (rg.uniform(.16, .34), .335)], Mat('5f8f4a', .7), 9, 'z', (rg.uniform(-16, 0), rg.uniform(-9, 9), 0)) for _ in range(26)]
    return P


# ------------------------------------------------------------------ the railway station of Teresina
def estacao(L):
    """The yellow station of the railway: two storeys in the middle under a tower with a bell-shaped cap, long low wings, a roof on iron brackets all along the street, red shutters."""
    P = Prefab(58, 17, 17.5, seed=470); b, rg = P.b, P.rg; B0 = L == 0; AM = Mat('e3c25a', .85); AM2 = Mat('d8b34a', .86); BC = Mat('f0ece0', .8); VM = Mat('9a3a34', .7); TE = Mat('b5623a', .9); MD = Mat('5a3a28', .85); PIS = Mat('b9a88c', .9); yc = 1.5; d = 9.; H1 = 5.0; H2 = 9.6
    b.box((0, yc - 1.6, .22), (57, 14.5, .44), PIS); P.solid(0, yc - 1.6, 0, 57, 14.5, .44); Z = .44
    def porta(F, x, z0=0., h=3.1, w=1.35, janela=False):
        a, c, z = x - w / 2, x + w / 2, z0 + (1.0 if janela else 0); F.rect(a, z, c, z0 + h, VM, .035)
        if L > 1: return
        [F.box(*q, 0, .10, BC) for q in ((a - .16, z, a, z0 + h), (c, z, c + .16, z0 + h), (a - .16, z0 + h, c + .16, z0 + h + .18))]; janela and F.box(a - .2, z - .12, c + .2, z, 0, .16, BC)
        if B0:
            F.box(x - .025, z, x + .025, z0 + h, .035, .07, MD); [F.box(a + .1 + k * w / 2, u, a + w / 2 - .08 + k * w / 2, u + .045, .035, .06, Mat('b04a40', .7)) for k in (0, 1) for u in np.arange(z + .25, z0 + h - .2, .13)]
    def bloco(x, w, h, frente, alto=False):
        P.solid(x, yc, 0, w, d, h + 1)
        for k, F in enumerate(arch.faces(b, w, d, x, yc, Z)):
            F.rect(0, 0, F.L, h, AM); F.box(0, 0, F.L, .7, 0, .06, BC); L < 2 and [F.box(u, .7, u + .34, h, 0, .07, BC) for u in ((0, F.L - .34) if k % 2 else np.linspace(0, F.L - .34, frente + 1))]
            if k % 2 == 0:
                n = frente
                for i in range(n): u = F.L * (i + .5) / n; porta(F, u, 0, janela=i % 2 == (0 if x else 1)); alto and porta(F, u, 5.0, 3.1, 1.2, True)
                if alto: F.box(-.05, 4.75, F.L + .05, 4.98, 0, .14, BC)
            elif alto: [porta(F, u, 5.0, 3.1, 1.2, True) for u in (F.L * .3, F.L * .7)]
            else: porta(F, F.L / 2, 0, janela=True)
    for s in (-1, 1): bloco(s * 17.5, 21., H1 - Z, 7); hip_roof(b, 21., d, H1, 2.5, TE, s * 17.5, yc, .75, L, gable=False)
    bloco(0, 14., H2 - Z, 5, True); hip_roof(b, 14., d, H2, 2.3, TE, 0, yc, .95, L)
    # the raised front of white in the middle, with the name and a rail on top
    F = Face(b, (-3.6, yc - d / 2 - .25, Z), (1, 0, 0), L); F.box(0, 0, 7.2, H2 - Z + 1.0, 0, .02, BC); b.box((0, yc - d / 2 - .1, (H2 + 1.0 + Z) / 2), (7.2, .32, H2 + 1.0 - Z), BC); [porta(F, u, 0) for u in (1.4, 3.6, 5.8)]; [porta(F, u, 5.0, 3.0, 1.25, True) for u in (1.4, 3.6, 5.8)]
    if L < 2: F.mould(0, 7.2, H2 - Z + .85, [(0, 0), (.16, .1), (.22, .24), (0, .32)], BC); F.box(1.0, 4.15, 6.2, 4.72, .02, .07, Mat('f7f4ea', .7)); P.sign(F, 1.05, 4.18, 6.15, 4.69, .08, 'nome'); F.rail(.1, 7.1, H2 - Z + 1.15, -.15, .8, Mat('4a4a44', .5, .5), L, side=False)
    # the tower: a square storey, a cap like a bell, a lantern
    tx, ty, tw = 0, yc + .2, 3.2; z0, z1 = H2 + .6, H2 + 3.9; b.box((tx, ty, (z0 + z1) / 2), (tw, tw, z1 - z0), AM2)
    for F in arch.faces(b, tw, tw, tx, ty, z0): L < 2 and ([F.box(u, 0, u + .28, z1 - z0, 0, .06, BC) for u in (0, tw - .28)], F.box(-.16, z1 - z0 - .3, tw + .16, z1 - z0, 0, .18, BC), F.box(tw / 2 - .5, 1.1, tw / 2 + .5, 2.5, 0, .05, VM), F.box(-.08, .45, tw + .08, .62, 0, .10, BC))
    k = [(1.78, 0), (1.72, .22), (1.52, .55), (1.42, 1.0), (1.34, 1.5), (1.10, 1.95), (.80, 2.25), (.62, 2.45)]; G = np.array([[(tx + u * r, ty + v * r, z1 + h) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for r, h in (k if B0 else k[::3] + k[-1:])]); b.grid(G, Mat('c9a23e', .6, .2), closed_v=True); b.box((tx, ty, z1 + 2.9), (.95, .95, .9), BC); L < 2 and [b.box((tx + s * .48 * (1 - a), ty + s * .48 * a, z1 + 2.9), (.02 + .5 * a, .02 + .5 * (1 - a), .6), JAN2) for s in (-1, 1) for a in (0, 1)]
    b.add([(tx + u * .72, ty + v * .72, z1 + 3.35) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(tx, ty, z1 + 4.05)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], TE); b.tube([(tx, ty, z1 + 4.0), (tx, ty, z1 + 4.9)], .04, MD, 4)
    # the roof over the pavement, on both sides of the house, hung from brackets of iron
    for s in (-1, 1):
        ya = yc + s * d / 2; yb = ya + s * 3.1; za, zb = 4.35, 3.75
        for x0, x1 in (((-28.2, -3.7), (3.7, 28.2)) if s < 0 else ((-28.2, 28.2),)):
            V = [(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb)]; b.add(V, [(3, 2, 1, 0) if s < 0 else (0, 1, 2, 3)], TE); b.add([(x, y, z - .07) for x, y, z in V], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], MD); L < 2 and b.box(((x0 + x1) / 2, yb, zb - .05), (x1 - x0, .06, .16), MD)
            if L < 2:
                for x in np.arange(x0 + .5, x1, 3.05):
                    b.tube([(x, ya, 2.55), (x, ya + s * 1.0, 2.85), (x, ya + s * 1.9, 3.45), (x, yb - s * .1, zb - .06)], .045, MD, 5 if B0 else 3); b.tube([(x, ya, za - .12), (x, yb, zb - .10)], .045, MD, 4 if B0 else 3); B0 and b.tube([(x, ya + s * .06, 2.5), (x, ya + s * .06, 4.2)], .05, MD, 4)
    if B0: [(b.box((x, yc - d / 2 - 1.1, Z + .45), (1.9, .45, .07), PAU2), [b.box((x + u, yc - d / 2 - 1.1, Z + .22), (.07, .4, .42), MD) for u in (-.8, .8)]) for x in (-24.4, -12.2, 12.2, 24.4)]
    [P.light((x, yc - d / 2 - 1.6, 3.4), 'ffe0a8', 8) for x in (-21, -11, 11, 21)]; return P


JAN2 = Mat('2a3238', .2, .1)


# ------------------------------------------------------------------ the Cabeça de Cuia of the Encontro dos Rios
def cuia(L):
    """Crispim, whose mother cursed him: the giant of grey cement with a head like a gourd under its cap, mouth open, leaning on one arm in his canoe and lifting the long pole with the other, in a basin with a winding kerb. The seven Marias of the legend are in the water round him, wrapped in their hair and wet cloth."""
    P = Prefab(20, 15, 11.5, seed=480); b = P.b; B0 = L == 0; CZ = Mat('8f8d88', .92); MU = Mat('d9d6cc', .85); AG = Mat('38524e', .05)
    def corpo_(p): # one unit is a metre; x left as seen by him, z forward
        x, y, z = p.T; tr = S.tube(p, [(3.0, .80, .52, .50, .10), (3.7, .66, .46, .46, .08), (4.6, .70, .46, .48, .02), (5.4, .90, .46, .52, -.04), (6.0, 1.02, .47, .54, -.08), (6.45, .72, .40, .44, -.10), (6.75, .34, .30, .32, -.08)], 2.2)
        tr = tr + .035 * np.exp(-((x) / .10) ** 2) * st(4.2, 4.8, y) * st(6.2, 5.7, y) * (z > 0) + .016 * np.sin(y * 13) * st(4.2, 4.6, y) * st(5.7, 5.2, y) * st(.15, .5, np.abs(x)) * (z > 0); q = tr; q = S.smin(q, S.cone(p, (0, 6.5, -.08), (0, 7.2, .02), .33, .30), .2)
        q = S.smin(q, S.chain(p, [(.92, 6.12, -.08), (1.52, 6.85, .02), (2.12, 7.55, .10), (2.42, 8.15, .16)], (.34, .25, .20, .15), .12), .16); q = S.smin(q, S.chain(p, [(-.92, 6.08, -.06), (-1.55, 5.50, .12), (-1.98, 4.90, .30), (-2.10, 4.25, .55)], (.34, .27, .22, .16), .12), .16)
        q = S.smin(q, S.ell(p, (2.50, 8.34, .18), (.18, .24, .17)), .08); q = S.smin(q, S.ell(p, (-2.12, 4.02, .62), (.22, .20, .28)), .10)
        sh = S.smin(S.chain(p, [(.42, 3.2, .05), (.62, 2.2, .75), (.66, 1.0, .35)], (.50, .38, .28), .15), S.chain(p, [(-.42, 3.2, .05), (-.62, 2.2, .75), (-.66, 1.0, .35)], (.50, .38, .28), .15), .12); sh = S.smin(sh, S.ell(p, (0, 3.05, .05), (.88, .55, .56)), .15); cal = S.smax(sh - .11 - .02 * np.sin(np.arctan2(x, z) * 7), np.maximum(y - 3.62, 2.02 + .06 * np.sin(x * 5) - y), .05); return S.smin(S.smin(q, sh, .10), cal, .03) + .012 * S.noise(p, 5, 3)
    def cab(p):
        x, y, z = p.T; c = S.ell(p, (0, 7.95, .10), (.86, .84, .82)); c = S.smin(c, S.ell(p, (0, 7.45, .28), (.58, .42, .52)), .28); boca = S.ell(p, (.0, 7.38, .84), (.26, .13, .30)); labio = S.ell(p, (0, 7.38, .74), (.36, .20, .16)); c = S.smin(c, labio, .10); c = S.smax(c, -boca, .05); nz = S.union([S.ell(p, (0, 7.78, .90), (.13, .26, .16)), S.ell(p, (0, 7.64, .98), (.19, .11, .13))], .08); c = S.smin(c, nz, .08)
        for s in (-1, 1): c = S.smin(c, S.ell(p, (s * .33, 7.92, .80), (.20, .12, .12)), .06); c = S.smax(c, -S.ell(p, (s * .33, 7.92, .96), (.13, .055, .10)), .03); c = S.smin(c, S.chain(p, [(s * .12, 8.10, .86), (s * .36, 8.17, .82), (s * .58, 8.06, .64)], (.05, .06, .04), .04), .05); c = S.smin(c, S.ell(p, (s * .86, 7.80, .02), (.10, .22, .16)), .06)
        gorro = np.maximum(S.ell(p, (0, 8.06, .04), (.95, .86, .92)), 8.12 - y + .10 * (z - .1)); return S.smin(c, gorro, .035)
    look = Es.pedra('8f8d88', 'a5a39c', '6d6a64')
    if L < 2 or 1: fig = Es.talha('cuia', dict(corpo=(corpo_, (-3.0, .6, -1.0), (2.7, 8.8, 1.4), .062, (9000, 2200, 420), .02), cabeca=(cab, (-1.2, 6.7, -1.1), (1.2, 9.2, 1.3), .040, (6500, 1500, 260), .012)), L, 1., .15, look, kind='generic', rug=.9)
    # the women in the water: hair and cloth cling to them down to the waves
    def maria(alt, ergue):
        def f(p):
            x, y, z = p.T; v_ = S.tube(p, [(0, .46, .40, .40, .02), (.35, .38, .32, .32, .02), (.75, .27, .22, .24, .0), (1.0, .235, .19, .20, .0), (1.22, .27, .22, .20, .0), (1.40, .25, .18, .19, -.01), (1.50, .10, .09, .10, .0), (1.60, .075, .075, .08, .01)], 2.1) + .018 * np.sin(np.arctan2(x, z) * 9 + y * 3) * st(1.0, .3, y); c = S.ell(p, (0, 1.74, .03), (.115, .155, .135)); h = S.smin(S.ell(p, (0, 1.77, -.03), (.15, .165, .15)), S.chain(p, [(0, 1.66, -.12), (.02, 1.30, -.20), (0, .95, -.22)], (.13, .15, .09), .1), .08); h = S.smax(h, z - .06 + .5 * np.maximum(0, y - 1.80), .04); o = S.smin(S.smin(v_, c, .05), h, .03)
            for s in (-1, 1): o = S.smin(o, S.chain(p, ([(s * .24, 1.40, 0), (s * .36, 1.72, .02), (s * .12, 2.02, .02), (s * .02, 2.24, .02)] if ergue else [(s * .24, 1.40, 0), (s * .33, 1.12, .06), (s * .18, .92, .20), (s * .05, .98, .26)]), (.075, .058, .048, .036), .05), .05)
            return o + .006 * S.noise(p, 9, 2)
        return Es.talha(f'maria{int(ergue)}', dict(c=(f, (-.62, -.05, -.62), (.62, 2.35, .62), .026, (3200, 800, 150), .008)), L, alt, .30, Es.pedra('dcdad2', 'c9c6bb', 'a5a196'), kind='generic', rug=.88)
    M = []
    for x, y, a, e, h in ((-5.6, -1.6, .5, True, 1.35), (-3.0, -3.2, .2, False, 1.2), (3.2, -3.0, -.3, False, 1.2), (5.4, -1.0, -.7, True, 1.3), (5.0, 2.4, -2.2, False, 1.2), (-4.8, 2.6, 2.4, False, 1.2), (.4, 4.0, 3.1, True, 1.25)):
        m = maria(h, e); c, s = math.cos(a), math.sin(a); R_ = np.array(((c, -s, 0), (s, c, 0), (0, 0, 1))); M.append(Baked(m.pos @ R_.T + (x, y, 0), m.nrm @ R_.T, m.col, m.pbr, m.idx))
    P.cards = Es.junta(fig, *M)
    # his canoe, the pole, the basin
    n = (20, 10, 5)[L]; A = [(-1 + 2 * i / n) for i in range(n + 1)]; w = lambda t: 1.12 * max(0., 1 - abs(t) ** 2.6) + .03; zc = lambda t: 1.0 + .75 * abs(t) ** 2.4; ya = lambda t: t * 4.6
    for s in (-1, 1): b.grid(np.array([[(ya(t), -.35 + s * w(t) * k, .28 + (zc(t) - .28) * h) for k, h in ((.05, 0), (.62, .12), (.92, .55), (1., 1.))] for t in A]), CZ, flip=s > 0); b.grid(np.array([[(ya(t), -.35 + s * w(t), zc(t)), (ya(t), -.35 + s * w(t) * .82, zc(t)), (ya(t), -.35 + s * w(t) * .74, .75)] for t in A]), CZ, flip=s > 0)
    b.grid(np.array([[(ya(t), -.35 - w(t) * .76, .76), (ya(t), -.35 + w(t) * .76, .76)] for t in A]), CZ, flip=True); b.tube([(2.98, -.02, 9.9), (2.52, -.24, 8.48), (.02, -1.42, .72)], .055, Mat('6d6a64', .9), 8 if B0 else 4)
    K = [(9.2 * math.cos(t) * (1 + .10 * math.sin(2 * t + .6)), .3 + 5.9 * math.sin(t) * (1 + .16 * math.cos(3 * t))) for t in np.arange((40, 24, 12)[L]) * TAU / (40, 24, 12)[L]]; m = len(K); C_ = np.mean(K, 0); dentro = [tuple(C_ + (np.array(q) - C_) * .955) for q in K]
    b.extrude(K, 0, .55, MU, cap_top=False); b.grid(np.array([[(*K[i % m], .55), (*dentro[i % m], .55), (*dentro[i % m], .1)] for i in range(m + 1)]), MU); b.poly([(*q, .32) for q in dentro], AG)
    for i in range(m): a, c = np.array(K[i]), np.array(K[(i + 1) % m]); q = (a + c) / 2; P.solid(*q, 0, float(np.linalg.norm(c - a)) + .1, .4, .55, math.atan2(c[1] - a[1], c[0] - a[0]))
    P.solid(0, 0, 0, 3.4, 2.2, 8.5); P.solid(0, -.35, 0, 8.4, 2.2, 1.4)
    if L < 2: b.tube([(-9.0, -5.9, 0), (-8.8, -5.6, 1.5)], .05, PRETO, 5); b.tube([(-6.8, -6.5, 0), (-6.6, -6.2, 1.5)], .05, PRETO, 5); b.box((-7.8, -6.2, 1.15), (2.3, .07, .85), Mat('1f7f86', .5), 0, 1, giro_x(-.35)); [b.box((x, y, .78), (.5, .28, .4), Mat('6d7a72', .6)) for x, y in ((-7.6, -3.9), (7.7, -3.6), (0, -6.4))]
    [P.light((x, y, 1.1), 'dff6e8', 9) for x, y in ((-5, -4.4), (5, -4.4), (0, 5))]; return P


def giro_x(a): c, s = math.cos(a), math.sin(a); return np.array(((1, 0, 0), (0, c, -s), (0, s, c)))


# ------------------------------------------------------------------ Sete Cidades, and a forest turned to stone
def _cor_sete(p, n, H):
    """Ochre where it is sheltered, a grey-black skin on everything that looks at the sky."""
    y = p[:, 1]; j = .5 + .5 * S.noise(p, .30, 7); k = .5 + .5 * S.noise(p, 1.1, 11); f = .5 + .5 * np.sin(y * 4.2 + 1.2 * S.noise(p, .5, 13)); C = Fe.tint('a2603c', (.6 * st(.45, .85, j), 'b07048'), (.5 * st(.6, .3, k), '8a4e34'), (.45 * st(.5, .9, f), '74452f'), (.90 * st(.05, .55, n[:, 1] + .35 * (k - .5)), '464140'), (.55 * st(H * .55, H * .95, y), '544c48'), (.5 * st(.72, .95, n[:, 1]) * st(.5, .8, k), '77706a')); return C, np.full(len(p), .94)


def _bx(p, c, hx, hy, hz, r):
    q = np.abs(p - np.array(c)) - np.stack(np.broadcast_arrays(hx, hy, hz, p[:, 0])[:3], 1) + r; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r


def sete_arco(L):
    """The arch of the second city: a slab of rock thrown from one stack to the other, black on top, orange below."""
    P = Prefab(25, 12, 15, seed=490)
    def f(p):
        x, y, z = p.T; est = .17 * np.sin(y * 3.0 + 1.1 * S.noise(p, .3, 4)) + .09 * np.sin(y * 7.1 + S.noise(p, .6, 5)); n = .34 * S.noise(p, .45, 8) + .16 * S.noise(p, 1.5, 9); a = _bx(p, (-7.2, 4.2, 0), 3.6 - .10 * y.clip(0, 9), 9.4, 3.1, 1.2); c = _bx(p, (7.4, 2.4, .2), 3.0 - .16 * y.clip(0, 8), 6.6, 2.7, 1.1); t_ = S.rot(p, (.4, 9.4, 0), 'z', -7); m = _bx(t_, (.2, 9.9, 0), 8.6, 1.65 + .28 * np.cos(x * .4), 2.4, 1.0); topo = S.box(p, (-5.6, 12.4, -.2), (3.4, 1.4, 2.2), .9); r = S.smin(S.smin(a, c, .8), S.smin(m, topo, .9), 1.1); base = S.smin(S.ell(p, (-7, -1.6, 0), (5.6, 3.2, 5.)), S.ell(p, (7.4, -1.6, 0), (4.8, 3.0, 4.6)), 1.); return S.smin(r + est + n, base + n * .7, 1.4) * .88
    corpo(P, f, (-12.6, -1.6, -5.8), (12.6, 14.8, 5.8), L, lambda p, n: _cor_sete(p, n, 14), (12000, 2600, 480), 'rocha', (.20, .42), 1.4); P.cards.pbr[:, 3] = .75
    P.solid(-7.2, 0, -.5, 6.6, 6.0, 9.4); P.solid(7.6, 0, -.5, 5.2, 5.2, 8.0); P.solid(0, 0, 8.4, 17, 4.6, 3.2); return P


def sete_pilhas(L):
    """Stacks that wind and rain have turned on the lathe: a tall one with a heavy head, a thin one like a man in a cap, a low one with a bird on it."""
    P = Prefab(24, 11, 13.5, seed=491)
    def pilha(p, cx, cz, prof, giro=0.):
        q = p.copy(); q[:, 0] -= cx + giro * p[:, 1]; q[:, 2] -= cz; Y, R_ = np.array(prof).T; r = pchip(Y, R_, np.clip(q[:, 1], Y[0], Y[-1])); a = np.arctan2(q[:, 2], q[:, 0]); d = np.hypot(q[:, 0], q[:, 2] * 1.12) - r * (1 + .10 * np.sin(2 * a + cx) + .06 * np.sin(3 * a + 2)); return S.smax(d * .8, np.maximum(Y[0] - q[:, 1], q[:, 1] - Y[-1]), .5)
    def f(p):
        y = p[:, 1]; est = .15 * np.sin(y * 3.6 + S.noise(p, .4, 4)) + .10 * np.sin(y * 8.0 + S.noise(p, .7, 5)); n = .20 * S.noise(p, .7, 8) + .12 * S.noise(p, 2.0, 9)
        r = S.smin(pilha(p, -7.2, 0, [(-1, 3.9), (1.5, 3.2), (4, 2.6), (6, 2.3), (7.4, 2.9), (9.6, 3.2), (11.4, 2.8), (12.6, 1.7)], .03), pilha(p, .9, .8, [(-1, 2.4), (.8, 1.7), (2.4, 1.15), (4.4, 1.55), (6.2, 1.25), (7.4, 1.7), (8.6, 1.35), (9.2, .7)], -.02), .5); r = S.smin(r, pilha(p, 7.6, -.4, [(-1, 4.0), (1, 3.4), (3.4, 2.7), (4.8, 2.9), (5.6, 2.2)]), .5); r = S.smin(r, S.smin(S.ell(p, (8.6, 6.5, -.4), (1.0, 1.0, .9)), S.ell(p, (9.3, 7.3, -.4), (.8, .42, .5)), .3), .35); return S.smin(r + est + n, S.ell(p, (0, -2.5, 0), (12.5, 3.6, 5.6)) + n, 1.3) * .86
    corpo(P, f, (-12.4, -1.5, -6), (12.4, 13.6, 6), L, lambda p, n: _cor_sete(p, n, 12.5), (13000, 2800, 520), 'rocha', (.20, .42), 1.4); P.cards.pbr[:, 3] = .75
    [P.solid(x, 0, -.5, w, d, h) for x, w, d, h in ((-7.1, 5.6, 5.2, 13), (.9, 2.9, 2.6, 9.6), (7.7, 5.6, 5.2, 6.4))]; return P


def sete_tartaruga(L):
    """The Turtle: a dome of rock whose skin has cracked into plates with raised rims, like a shell, with a snout of stone at one end."""
    P = Prefab(17, 13, 5.2, seed=492); rg = np.random.default_rng(492); m = 95; a = np.arange(m) * 2.39996; r = np.sqrt((np.arange(m) + .5) / m); C = np.c_[6.9 * r * np.cos(a), 5.2 * r * np.sin(a)] + rg.normal(0, .16, (m, 2)); from scipy.spatial import cKDTree; T_ = cKDTree(C)
    def f(p):
        x, y, z = p.T; q, _ = T_.query(np.c_[x, z] + .12 * np.c_[S.noise(p, 2., 3), S.noise(p, 2., 4)], k=2); u = q[:, 1] - q[:, 0]; placa = -.16 * st(.02, .22, u) + .07 * st(.55, .95, u); d = S.ell(p, (0, -.9, 0), (7.6, 5.0, 5.9)); c = S.smin(S.ell(p, (-7.4, 1.1, .4), (1.7, 1.05, 1.15)), S.ell(p, (-6.2, .9, .2), (1.7, 1.2, 1.5)), .5); return S.smin(d + placa + .10 * S.noise(p, .8, 8), c + .10 * S.noise(p, 1.4, 9), .5) * .9
    def look(p, n):
        C_, R_ = _cor_sete(p, n, 9); q, _ = T_.query(np.c_[p[:, 0], p[:, 2]], k=2); u = st(.30, .04, q[:, 1] - q[:, 0]) * st(.1, .5, n[:, 1]); return C_ * (1 - .75 * u)[:, None] + np.array((.24, .20, .17)) * (.75 * u)[:, None], R_
    corpo(P, f, (-9.4, -1.2, -6.4), (8., 4.8, 6.4), L, look, (13000, 2600, 420), 'rocha', (.13, .30), .7); P.cards.pbr[:, 3] = .7; [P.solid(0, 0, z, w, d, h) for z, w, d, h in ((-1, 13.6, 10.4, 2.3), (1.3, 11.4, 8.4, 1.2), (2.5, 8.0, 5.6, 1.0))]; P.solid(-7.6, -.4, -.5, 2.6, 2., 2.4); return P


def fossil(L, k):
    """Trunks of tree ferns that turned to stone where they stood, some two hundred and seventy million years ago: stumps with their hollow heart and the ribs of the bark, in the bank of the Poti."""
    P = Prefab(4.6, 3.4, 1.9, seed=495 + k); rg = np.random.default_rng(495 + k); T_ = ([(-1.2, .3, .46, 1.25, .10), (.9, -.3, .62, .85, -.06)] if k == 0 else [(0, 0, .74, .62, .05)])
    def f(p):
        o = S.box(p, (0, -.32, 0), (2.2, .42, 1.6), .3) + .10 * S.noise(p, 1.6, 3) + .05 * np.sin(p[:, 1] * 14)
        for x, z, r, h, g in T_: q = p - np.array((x, 0, z)); q[:, 0] -= g * q[:, 1]; a = np.arctan2(q[:, 2], q[:, 0]); R_ = np.hypot(q[:, 0], q[:, 2]); rr = r * (1 + .10 * np.sin(3 * a + x) + .045 * np.sin(17 * a + 2 * np.sin(q[:, 1] * 3)) + .22 * st(.35, 0, q[:, 1])); t_ = S.smax(R_ - rr, q[:, 1] - h - .10 * np.sin(2 * a + 1) - .05 * S.noise(p, 5, 4), .05); t_ = S.smax(t_, -S.smax(R_ - r * .42, h - .30 - q[:, 1], .05), .04); o = S.smin(o, t_ + .02 * S.noise(p, 7, 6), .10)
        if k: q = S.rot(p, (.3, .28, -1.0), 'y', 24); a = np.arctan2(q[:, 1] - .28, q[:, 2] + 1.0); o = S.smin(o, S.smax(np.hypot(q[:, 1] - .28, q[:, 2] + 1.0) - .30 * (1 + .05 * np.sin(13 * a)), np.abs(q[:, 0] - .3) - 1.35, .05), .05)
        return o
    def look(p, n): y = p[:, 1]; j = .5 + .5 * S.noise(p, 1.6, 7); g = .5 + .5 * S.noise(p * (6, .5, 6), 1.4, 9); C = Fe.tint('8a5f45', (.6 * st(.4, .8, j), 'a8794f'), (.6 * st(.55, .9, g), '5a4236'), (.5 * st(.75, .95, n[:, 1]) * st(.3, .5, y), 'c9a27a'), (.85 * st(.18, .02, y), '9c7a55')); return C, np.full(len(p), .9)
    corpo(P, f, (-2.5, -.6, -1.9), (2.5, 1.7, 1.9), L, look, (5200, 1100, 220), 'generic', (.046, .10), .35); P.cards.pbr[:, 3] = .6; [P.solid(x, -z, 0, r * 1.7, r * 1.7, h) for x, z, r, h, g in T_]; return P


# ------------------------------------------------------------------ the Museum of Nature, rolled up like a snail
def _preguica(p):
    """The giant sloth, reared up on its hind legs and its tail."""
    x, y, z = p.T; u = p.copy(); u[:, 0] = np.abs(u[:, 0]); d = S.smin(S.ell(p, (0, 1.70, -.28), (1.08, 1.12, 1.06)), S.ell(p, (0, 3.0, .10), (.93, 1.05, .86)), .5); d = S.smin(d, S.chain(p, [(0, 3.65, .22), (0, 4.15, .48), (0, 4.46, .72)], (.62, .46, .32), .15), .28)
    cab = S.smin(S.ell(p, (0, 4.62, .84), (.235, .245, .36)), S.chain(p, [(0, 4.60, 1.0), (0, 4.50, 1.42), (0, 4.44, 1.62)], (.205, .165, .125), .05), .10); cab = S.smin(cab, S.ell(p, (0, 4.36, 1.22), (.13, .08, .34)), .05); cab = S.smax(cab, -S.ell(p, (0, 4.385, 1.52), (.15, .016, .26)), .02); d = S.smin(d, cab, .10)
    d = S.smin(d, S.chain(p, [(0, 1.25, -.95), (.05, .62, -1.85), (.12, .30, -2.75), (.15, .22, -3.3)], (.66, .48, .26, .12), .2), .35); d = S.smin(d, S.chain(u, [(.68, 1.55, .15), (1.0, .95, .62), (.94, .34, .40)], (.70, .50, .33), .15), .22); d = S.smin(d, S.chain(u, [(.95, .20, .15), (.84, .17, .75), (.70, .15, 1.18)], (.25, .24, .15), .08), .12)
    d = S.smin(d, S.chain(u, [(.82, 3.45, .22), (1.36, 2.62, .86), (1.02, 3.42, 1.72)], (.43, .33, .21), .12), .2); d = S.smin(d, S.ell(u, (.98, 3.62, 1.88), (.15, .24, .15)), .1); pelo = .030 * S.noise(p * (1, .22, 1), 9, 3) + .022 * S.noise(p * (1, .3, 1), 19, 5); d = d + pelo * st(1.15, .9, z - .2 * (y > 4.2))
    for i, a in enumerate((-.11, .02, .14)): d = S.smin(d, S.chain(u, [(.98 + a, 3.80, 1.94), (.98 + a * 1.3, 3.92, 2.20), (.97 + a * 1.3, 3.74, 2.46), (.96 + a * 1.2, 3.36, 2.52)], (.058, .050, .036, .010), .02), .02); d = S.smin(d, S.chain(u, [(.68 + a, .16, 1.22), (.66 + a, .15, 1.44), (.64 + a, .06, 1.58)], (.05, .038, .012), .02), .02)
    return d


def _cor_preguica(p, n, k):
    x, y, z = p.T; g = .5 + .5 * S.noise(p * (1, .2, 1), 8, 9); j = .5 + .5 * S.noise(p, 1.2, 7); C = Fe.tint('8a6238', (.6 * g, '5e3f24'), (.4 * st(.5, .9, j), 'a87c48'), (.35 * st(.3, .9, n[:, 1]), 'b98f58')); u = np.abs(x)
    garra = np.minimum.reduce([np.linalg.norm(np.c_[u - .97, (y - 3.70) / 1.25, z - 2.32], axis=1) - .34, np.linalg.norm(np.c_[u - .66, y - .1, z - 1.48], axis=1) - .24]); C = C * (1 - st(.04, -.04, garra))[:, None] + np.array((.78, .72, .58)) * st(.04, -.04, garra)[:, None]; foc = st(1.40, 1.60, z) * (y > 4.2); C = C * (1 - .7 * foc)[:, None] + np.array((.20, .14, .11)) * (.7 * foc)[:, None]; ol = st(.075, .045, np.linalg.norm(np.c_[u - .185, y - 4.68, z - 1.08], axis=1)); return C * (1 - ol)[:, None] + np.array((.05, .04, .03)) * ol[:, None]


def _glipto(p):
    """A glyptodont: an armadillo as big as a small car."""
    x, y, z = p.T; u = p.copy(); u[:, 0] = np.abs(u[:, 0]); casco = S.smax(S.ell(p, (0, .55, 0), (.92, .98, 1.28)), .42 - y, .06); a = np.stack([x, z], 1) * 6.4; h = np.minimum.reduce([np.abs(np.mod(a @ np.array((math.cos(t), math.sin(t))) + .5, 1) - .5) for t in (0, TAU / 6, TAU / 3)]); casco = casco - .022 * st(.03, .2, h)
    c = S.smin(S.ell(p, (0, .72, 1.50), (.27, .27, .34)), S.ell(p, (0, .60, 1.76), (.20, .20, .18)), .1); c = S.smin(c, S.ell(p, (0, .94, 1.45), (.22, .07, .22)), .03); r = S.smin(c, S.chain(p, [(0, .55, -1.05), (0, .42, -1.7), (0, .30, -2.35)], (.30, .20, .10), .1) + .020 * np.sin(z * 26), .06); r = S.smin(r, S.chain(u, [(.52, .55, .72), (.55, .08, .82)], (.20, .17), .05), .06); r = S.smin(r, S.chain(u, [(.55, .55, -.70), (.60, .08, -.62)], (.25, .20), .05), .06); return S.smin(casco, r, .04)


def museu(L):
    """The Museum of Nature: a wall of rust-red fins that climbs as it goes round, so that its end stands high over the door it began from. Inside one hall, a gallery against the wall, and in the middle of it all a giant sloth as tall as the first floor."""
    R1, RG = 17.0, 11.2; P = Prefab(38, 42, 13, seed=500); b, rg = P.b, P.rg; B0 = L == 0; Z0 = .30; FE_ = [Mat(c, .78, .1) for c in ('8a4a30', '7a4029', '96553a')]; CR = Mat('efe9dc', .85); PIS = Mat('c8bba4', .55); TETO = Mat('f2ede2', .85); MAD_ = Mat('9a6a42', .7); VI = Mat('5d7f88', .06, 0, 'glass'); MET = Mat('4a4f52', .5, .5)
    di = lambda a, r=1., z=0.: np.array((math.sin(a) * r, -math.cos(a) * r, z)); h = lambda a: 5.2 + 6.9 * a / TAU; AB = .19; rz = lambda a: np.array(((math.cos(a), -math.sin(a), 0), (math.sin(a), math.cos(a), 0), (0, 0, 1)))
    n = (96, 32, 14)[L]; A = np.linspace(AB, TAU - .02, n + 1)
    b.grid(np.array([[di(a, R1, 0), di(a, R1, h(a))] for a in A]), FE_[1], flip=False); B0 and b.grid(np.array([[di(a, R1 - .35, Z0), di(a, R1 - .35, h(a) - .5)] for a in A]), CR, flip=True); b.grid(np.array([[di(a, R1 + .02, h(a)), di(a, R1 - .4, h(a))] for a in A]), FE_[0], flip=False)
    if L < 2:
        m = 250 if B0 else 70
        for i in range(m): a = AB + .02 + (TAU - .06 - AB) * i / m; H = h(a); f = .42 if B0 else .36; b.box(di(a, R1 + f / 2, H / 2 + .12), (.09 if B0 else .16, f, H - .1), FE_[int(rg.integers(3))], 0, 1, rz(a), (1, 1), ('bottom',))
    # the roof follows the wall and rises to a ring of light in the middle
    rr = 5.0; T_ = np.array([[np.r_[di(a, R1 - .3)[:2], h(a) - .5], np.r_[di(a, (R1 + rr) / 2)[:2], (h(a) - .5 + 10.6) / 2 + .55], np.r_[di(a, rr)[:2], 10.6]] for a in np.linspace(0, TAU, n + 1)]); b.grid(T_, Mat('8f8a80', .92), flip=False); L < 2 and b.grid(T_ - (0, 0, .22), TETO, flip=True)
    b.revolve([(rr, 10.4), (rr + .1, 11.3), (rr - .25, 11.45)], FE_[0], 40 if B0 else 14, 'z'); b.revolve([(rr - .2, 11.35), (rr * .5, 11.9), (0, 12.1)], Mat('9fc4cc', .08, 0, 'glass'), 40 if B0 else 14, 'z'); L < 2 and b.revolve([(0, 12.0), (rr * .5, 11.8), (rr - .2, 11.25), (rr, 10.38)], Mat('dcecf2', .3, 0, 'lamp', .55), 24, 'z')
    # the mouth of the spiral: a tall wall of glass where the end of the wall passes the beginning
    F = Face(b, (-.02, -R1 + .1, 0), (0, 1, 0), L); w = R1 - rr; n_ = 6; z = lambda u: 4.9 + (10.6 - 4.9) * u / w
    for i in range(n_ if L < 2 else 2):
        q = n_ if L < 2 else 2; u0, u1 = w * i / q, w * (i + 1) / q; b.add([F.p(u0, z(u0) - .1), F.p(u1, z(u1) - .1), F.p(u1, 11.55 - .95 * u1 / w), F.p(u0, 11.55 - .95 * u0 / w)], [(0, 1, 2, 3), (3, 2, 1, 0)], VI); L < 2 and F.box(u1 - .06, z(u1) - .3, u1 + .06, 11.6 - .95 * u1 / w, -.08, .08, MET, costas=True)
    # the way in: a porch under the high end, glass leaves at both sides, the name
    b.box((0, -R1 - .9, Z0 / 2), (9., 5.4, Z0), Mat('b9ab94', .9)); P.casco([(x, y, z) for x in (-4.5, 4.5) for y, z in ((-R1 - 5.2, -.2), (-R1 - 5.2, 0), (-R1 - 3.6, Z0), (-R1 + 1, Z0), (-R1 + 1, -.2))]); b.add([(-4.5, -R1 - 5.2, 0), (4.5, -R1 - 5.2, 0), (4.5, -R1 - 3.6, Z0), (-4.5, -R1 - 3.6, Z0)], [(0, 1, 2, 3)], Mat('b9ab94', .9))
    G = Face(b, (-3.3, -R1 + .15, Z0), (1, 0, 0), L); G.box(0, 3.3, 6.6, 4.9, -.2, .2, FE_[0], costas=True); [G.rect(u, 0, u + 1.5, 3.3, VI, 0) for u in (0, 5.1)]; [b.add([G.p(u, 0, -.02), G.p(u + 1.5, 0, -.02), G.p(u + 1.5, 3.3, -.02), G.p(u, 3.3, -.02)], [(3, 2, 1, 0)], VI) for u in (0, 5.1)]; [G.box(u - .06, 0, u + .06, 3.3, -.1, .1, MET, costas=True) for u in (.05, 1.5, 5.1, 6.55)]; P.sign(G, .5, 3.62, 6.1, 4.62, .23, 'nome'); [P.solid(s * 2.55, -R1 + .15, 0, 1.5, .3, 4) for s in (-1, 1)]
    # floor and walls to walk against
    nf = 40; P.casco([tuple(di(a, R1 - .1, z)) for a in np.arange(nf) * TAU / nf for z in (-.4, Z0)]); b.revolve([(R1 - .2, Z0), (0, Z0)], PIS, 48 if B0 else 16, 'z') if L < 2 else None
    m = 44
    for i in range(m):
        a = (i + .5) * TAU / m
        if a < AB or a > TAU - AB: continue
        P.solid(*di(a, R1 - .1)[:2], 0, 2 * R1 * math.tan(math.pi / m) + .06, .6, h(a), a)
    if L == 2: return P
    # the gallery on its brackets, the stair that curls up to it
    a0, a1, zg = 2.25, 5.65, 3.75; ng = 36 if B0 else 14; Ag = np.linspace(a0, a1, ng + 1)
    b.grid(np.array([[di(a, RG, zg), di(a, R1 - .36, zg)] for a in Ag]), MAD_, flip=False); b.grid(np.array([[di(a, RG, zg - .3), di(a, R1 - .36, zg - .3)] for a in Ag]), CR, flip=True); b.grid(np.array([[di(a, RG, zg - .3), di(a, RG, zg)] for a in Ag]), FE_[0], flip=True); b.add([di(a0, RG, zg - .3), di(a0, R1 - .36, zg - .3), di(a0, R1 - .36, zg), di(a0, RG, zg)], [(3, 2, 1, 0)], FE_[0]); b.add([di(a1, RG, zg - .3), di(a1, R1 - .36, zg - .3), di(a1, R1 - .36, zg), di(a1, RG, zg)], [(0, 1, 2, 3)], FE_[0])
    q = 20
    for i in range(q): a, e = a0 + (a1 - a0) * i / q, a0 + (a1 - a0) * (i + 1) / q; P.casco([tuple(di(k, r, z)) for k in (a, e) for r in (RG, R1 - .3) for z in (zg - .3, zg)])
    def corrimao(P0, P1, z0, z1, k=3):
        for u in ((1.02, .7, .38) if B0 else (1.02,)): b.tube([tuple(np.r_[P0[:2], z0 + u]), tuple(np.r_[P1[:2], z1 + u])], .03 if u > 1 else .015, MET, 6 if u > 1 and B0 else 3)
        b.tube([tuple(np.r_[P0[:2], z0]), tuple(np.r_[P0[:2], z0 + 1.02])], .028, MET, 4)
    for i in range(ng): corrimao(di(Ag[i], RG + .06), di(Ag[i + 1], RG + .06), zg, zg)
    for i in range(q): a = a0 + (a1 - a0) * (i + .5) / q; P.solid(*di(a, RG + .04)[:2], zg, (a1 - a0) / q * RG + .06, .1, 1.05, a)
    corrimao(di(a1, RG), di(a1, R1 - .4), zg, zg); P.solid(*di(a1, (RG + R1) / 2)[:2], zg, .1, R1 - RG, 1.05, a1); corrimao(di(a0, 13.3), di(a0, R1 - .4), zg, zg); P.solid(*di(a0, (13.3 + R1) / 2)[:2], zg, .1, R1 - 13.3, 1.05, a0)
    ns, s0 = 21, 1.12
    for i in range(ns):
        a, e = s0 + (a0 - s0) * i / ns, s0 + (a0 - s0) * (i + 1) / ns; z = Z0 + (zg - Z0) * (i + 1) / ns; V = [di(k, r, zz) for zz in (z - .30, z) for k, r in ((a, RG), (a, 13.2), (e, 13.2), (e, RG))]; b.add(V, [(4, 5, 6, 7), (3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], MAD_ if i % 2 else Mat('8a5c38', .7)); P.casco([tuple(di(k, r, zz)) for zz in (max(-.1, z - .5), z) for k in (a, e) for r in (RG, 13.2)])
        for r in (RG + .05, 13.15): B0 and i % 2 == 0 and b.tube([tuple(di(a, r, z)), tuple(di(a, r, z + 1.0))], .024, MET, 4)
    for r in (RG + .05, 13.15): b.tube([tuple(di(s0 + (a0 - s0) * i / 12, r, Z0 + (zg - Z0) * (i / 12 + .03) + 1.0)) for i in range(13)], .03, MET, 6 if B0 else 3); [P.solid(*di(s0 + (a0 - s0) * (i + .5) / 7, r + (.12 if r > 12 else -.10))[:2], 0, (a0 - s0) / 7 * r + .05, .1, Z0 + (zg - Z0) * (i + 1) / 7 + 1.0, s0 + (a0 - s0) * (i + .5) / 7) for i in range(7)]
    [b.tube([tuple(di(a, RG + .3, Z0)), tuple(di(a, RG + .3, zg - .3))], .11, MET, 8 if B0 else 4) for a in np.linspace(a0 + .15, a1 - .1, 7)]; [P.solid(*di(a, RG + .3)[:2], 0, .26, .26, 3.7) for a in np.linspace(a0 + .15, a1 - .1, 7)]
    # who lives here
    K = Es.talha('preguica', dict(c=(_preguica, (-2.1, -.1, -3.6), (2.1, 5.2, 2.8), .052, (15000, 3000, 500), .016)), L, 1., Z0 + .55, _cor_preguica, kind='generic', rug=.95, ao_d=.5); G2 = Es.talha('glipto', dict(c=(_glipto, (-1.3, -.12, -2.6), (1.3, 1.75, 2.1), .034, (7000, 1500, 260), .010)), L, 1.15, Z0 + .4, lambda p, n, k: Fe.tint('8f7f66', (.5 * st(.35, .8, .5 + .5 * S.noise(p, 3, 5)), '6e6250'), (.4 * st(.4, .9, n[:, 1]), 'b3a488')), kind='generic', rug=.85, ao_d=.4, at=(-6.6, 3.6), yaw=.9); P.cards = Es.junta(K, G2)
    b.revolve([(3.5, Z0), (3.45, Z0 + .45), (3.2, Z0 + .55), (0, Z0 + .58)], Mat('8a7152', .95), 28 if B0 else 12, 'z'); P.solid(0, 0, 0, 4.9, 4.9, .85, .78); P.solid(0, 0, 0, 4.9, 4.9, .85); P.solid(0, .2, 0, 2.6, 3.4, 5.2); b.box((-6.6, 3.6, Z0 + .2), (3.4, 4.8, .4), CR, .04 if B0 else 0, 1, rz(.9)); P.solid(-6.6, 3.6, 0, 3.4, 4.8, 1.6, .9)
    if B0:
        for i in range(26): a = rg.uniform(0, TAU); r = rg.uniform(1.6, 3.2); s = rg.uniform(.10, .26); V, F_ = flora.block(rg, (s, s * .8, s * .6), int(rg.integers(9999)), 6, 0, 0); b.add(V + (r * math.sin(a), -r * math.cos(a), Z0 + .58), F_, [Mat('8d7a60', .95)] * len(F_))
        b.tube([tuple(di(a, 4.0, Z0 + .8)) for a in np.linspace(0, TAU, 41)], .022, Mat('b9402f', .6), 5); [b.tube([tuple(di(a, 4.0, Z0)), tuple(di(a, 4.0, Z0 + .82))], .03, MET, 5) for a in np.arange(12) * TAU / 12]
        # cases under the gallery: skulls, jars, points of stone, lit from inside
        for j, a in enumerate(np.linspace(a0 + .35, a1 - .3, 7)):
            R_ = rz(a); c = di(a, R1 - 1.25); b.box(np.r_[c[:2], Z0 + .45], (2.5, 1.2, .9), MET, .03, 1, R_); b.box(np.r_[c[:2], Z0 + 2.32], (2.5, 1.2, .16), MET, 0, 1, R_); b.box(np.r_[di(a, R1 - .72)[:2], Z0 + 1.58], (2.4, .06, 1.35), Mat('3a3f44', .8), 0, 1, R_)
            for k in range(3 if j % 3 else 1):
                o = di(a, R1 - 1.25) + R_ @ np.array((((k - 1) * .78 if j % 3 else 0), 0, 0)); o[2] = Z0 + .9
                if j % 3 == 0: b.sphere(tuple(o + (0, 0, .42)), .30, Mat('d9ccb0', .8), 9, 12); b.sphere(tuple(o + R_ @ np.array((0, -.34, .30))), .20, Mat('d9ccb0', .8), 7, 10); [b.sphere(tuple(o + R_ @ np.array((s * .12, -.28, .46))), .07, PRETO, 5, 7) for s in (-1, 1)]
                elif j % 3 == 1: b.revolve([(.10, 0), (.24, .12), (.29, .30), (.22, .48), (.13, .56), (.17, .64)], Mat(('a8623a', '8a4a2c', 'b97a4a')[k], .85), 14, 'z', tuple(o))
                else: b.box(tuple(o + (0, 0, .16)), (.34, .3, .32), CR, .02, 1, R_); b.add([o + R_ @ np.array(v_) for v_ in ((-.10, 0, .32), (.10, 0, .32), (.12, 0, .52), (0, 0, .78), (-.12, 0, .52), (0, .05, .5), (0, -.05, .5))], [(0, 1, 6), (1, 2, 6), (2, 3, 6), (3, 4, 6), (4, 0, 6), (1, 0, 5), (2, 1, 5), (3, 2, 5), (4, 3, 5), (0, 4, 5)], Mat('6d5a4a', .6))
            b.box(np.r_[c[:2], Z0 + 2.22], (2.2, .5, .04), LAMP_, 0, 1, R_); P.solid(*c[:2], 0, 2.6, 1.3, 2.7, a)
        # upstairs: twelve boards round the wall, one for every room of the story
        CP = ['b9402f', 'c97a2c', 'd0a63a', '6f8f3a', '3a7f5a', '2f7f8f', '2f5f8a', '4a4a8a', '7a4a7a', '8f4a4a', '6d5a4a', '3a3f44']
        for i, a in enumerate(np.linspace(a0 + .16, a1 - .16, 12)):
            R_ = rz(a); c = di(a, R1 - .45); b.box(np.r_[c[:2], zg + 1.62], (1.75, .07, 1.7), Mat(CP[i], .8), 0, 1, R_); q = di(a, R1 - .50); b.box(np.r_[(q + R_ @ np.array((-.35, 0, 0)))[:2], zg + 1.85], (.75, .02, .85), CR, 0, 1, R_); b.box(np.r_[(q + R_ @ np.array((-.35, -.012, 0)))[:2], zg + 1.85], (.55, .015, .5), Mat(CP[(i + 5) % 12], .8), 0, 1, R_); [b.box(np.r_[(q + R_ @ np.array((.45, 0, 0)))[:2], zg + 2.2 - .13 * k], (rg.uniform(.45, .62), .015, .05), CR, 0, 1, R_) for k in range(8)]
        # the desk by the door, benches round the sloth
        b.box((6.4, -13.2, Z0 + .55), (3.2, .9, 1.1), FE_[0], .04, 1, rz(.42)); b.box((6.4, -13.2, Z0 + 1.13), (3.4, 1.1, .08), MAD_, 0, 1, rz(.42)); P.solid(6.4, -13.2, 0, 3.4, 1.1, 1.5, .42)
        for a in (1.0, 5.3, 3.14): c = di(a, 6.6); b.box(np.r_[c[:2], Z0 + .42], (2.1, .5, .09), MAD_, .02, 1, rz(a)); [b.box(np.r_[(c + rz(a) @ np.array((s * .8, 0, 0)))[:2], Z0 + .2], (.1, .44, .4), MET, 0, 1, rz(a)) for s in (-1, 1)]; P.solid(*c[:2], 0, 2.1, .5, .77, a)
        [b.box(np.r_[di(a, 9.0)[:2], 8.6], (.5, .5, .08), LAMP_) for a in np.arange(8) * TAU / 8]
    P.olho(*[tuple(di(a, r, z)) for a, r, z in ((0, 13, 1.9), (.8, 8, 1.9), (1.6, 8, 1.9), (2.6, 8, 1.9), (3.6, 8, 1.9), (4.7, 8, 1.9), (5.6, 9, 1.9), (2.6, 14, 5.4), (3.3, 14, 5.4), (4.0, 14, 5.4), (4.7, 14, 5.4), (5.4, 14, 5.4), (3.0, 13, 2.), (4.4, 13, 2.), (1.7, 15, 2.), (0, 6, 9.0), (3.1, 6, 9.0))]); P.x['entra'] = 1; P.x['sombra'] = 1.2
    [P.light(tuple(di(a, r, z)), 'ffe9cc', 11) for a, r, z in ((.3, 13, 3.6), (1.6, 7, 6.5), (3.14, 7, 6.5), (4.7, 7, 6.5), (3.9, 13.6, 6.4))]; return P


# ------------------------------------------------------------------ the old port of the boats at Parnaíba
def lampiao(b, F, x, z, L):
    """An iron lantern that hangs from a bracket over the pavement."""
    PR = Mat('1c1e20', .55, .3)
    if L > 1: return
    b.tube([F.p(x, z, .02), F.p(x, z, 1.0)], .028, PR, 5 if L == 0 else 3); c = F.p(x, z - .62, .92)
    if L == 0: b.tube([F.p(x, z - .45, .02), F.p(x, z - .12, .35), F.p(x, z, .55)], .018, PR, 4); b.tube([F.p(x, z, .92), F.p(x, z - .18, .92)], .012, PR, 3)
    b.revolve([(0, .40), (.07, .38), (.20, .22), (.19, .20)], PR, 6 if L == 0 else 4, 'z', tuple(c)); b.revolve([(.175, .20), (.115, -.14)], LAMP_, 6 if L == 0 else 4, 'z', tuple(c)); L == 0 and (b.revolve([(.125, -.13), (.11, -.18), (0, -.19)], PR, 6, 'z', tuple(c)), [b.tube([tuple(c + (.185 * math.cos(a), .185 * math.sin(a), .20)), tuple(c + (.12 * math.cos(a), .12 * math.sin(a), -.14))], .011, PR, 3) for a in np.arange(6) * TAU / 6])


def barcas(L):
    """A row of warehouses of the Porto das Barcas: one long low house painted blue, ochre and coral, white frames round every door, white pillars at the corners, iron lanterns, a pavement of broken stone with a white kerb."""
    CORES = [('2c4a92', 4), ('cf9f34', 5), ('d95f68', 4)]; bay = 3.15; W = bay * 13 + .8; D, H = 11.5, 5.1; P = Prefab(W + 3, D + 4.4, H + 3.3, seed=520); b, rg = P.b, P.rg; B0 = L == 0; BC = Mat('f4f1ea', .8); TE = Mat('c4693c', .92); PD = Mat('85705c', .95, 0, 'cantaria'); MA = Mat('4a5a66', .75); BR_ = Mat('efece4', .75); P.solid(0, 0, 0, W, D, H + 1)
    b.box((0, 0, .09), (W + 2.8, D + 4.2, .18), PD); P.solid(0, 0, 0, W + 2.8, D + 4.2, .18); L < 2 and [b.box(q, d, BC) for q, d in (((0, -D / 2 - 2.15, .10), (W + 3, .16, .22)), ((0, D / 2 + 2.15, .10), (W + 3, .16, .22)))]
    for k, F in enumerate(arch.faces(b, W, D, 0, 0, .18)):
        if k % 2: # the ends: one colour, two windows
            m = Mat(CORES[2 if k == 1 else 0][0], .85); xs = (F.L * .3, F.L * .7); F.wall(0, 0, F.L, H, [(x - .6, 1.0, x + .6, 3.1) for x in xs], m, L, .28, BC); jan_ = [(x, True) for x in xs]
        else:
            x = .4; jan_ = []; ord_ = CORES if k == 0 else CORES[::-1]
            for c, n in ord_: xs = [x + bay * (i + .5) for i in range(n)]; hs = [(q - .62, 0, q + .62, 3.0) for q in xs]; F.wall(x - (.4 if x < 1 else 0), 0, x + n * bay + (.4 if x + n * bay > F.L - 1 else 0), H, hs, Mat(c, .85), L, .28, BC); jan_ += [(q, False) for q in xs]; x += n * bay; x < F.L - 1 and F.box(x - .16, 0, x + .16, H, 0, .06, BC)
        for i, (x, jn) in enumerate(jan_):
            z0, z1, w2 = (1.0, 3.1, .6) if jn else (0, 3.0, .62); m = (BR_, MA, BR_, Mat('3f6f9a', .75))[(i * 5 + k) % 4]; F.rect(x - w2, z0, x + w2, z1, m, -.24 if B0 else .012)
            if L > 1: continue
            [F.box(*q, 0, .07, BC) for q in ((x - w2 - .27, z0, x - w2, z1 + .30), (x + w2, z0, x + w2 + .27, z1 + .30), (x - w2, z1, x + w2, z1 + .30))]; jn and F.box(x - w2 - .3, z0 - .16, x + w2 + .3, z0, 0, .12, BC)
            if B0: F.box(x - .015, z0, x + .015, z1, -.24, -.20, PRETO); [F.box(x + s * w2 / 2 - .012 + o, z0, x + s * w2 / 2 + .012 + o, z1, -.24, -.225, PRETO) for s in (-1, 1) for o in (-.1, .1)]; [F.box(x - w2, z, x + w2, z + .05, -.24, -.215, m) for z in (z0 + .5, z1 - .5)]
        [F.box(u, 0, u + .62, H, 0, .10, BC) for u in (-.02, F.L - .60)]; L < 2 and [F.box(u - .06, 0, u + .68, 1.3, 0, .18, BC) for u in (-.02, F.L - .60)]
        F.box(-.1, H - .62, F.L + .1, H, 0, .12, BC); L < 2 and F.mould(-.08, F.L + .08, H - .30, [(.12, 0), (.20, .06), (.26, .16), (.34, .22), (.34, .30)], BC)
        if k % 2 == 0: [lampiao(b, F, .4 + bay * i, 4.05, L) for i in range(1, 13, 1 if B0 else 2)]
    hip_roof(b, W, D, H + .18, 2.7, TE, 0, 0, .42, L)
    if B0: # rounded tiles along the eaves
        for s in (-1, 1): [b.box((x, s * (D / 2 + .30), H + .16), (.15, .34, .10), TE, .03, 1) for x in np.arange(-W / 2 - .3, W / 2 + .35, .27)]
    F = Face(b, (0, -D / 2, .18), (1, 0, 0), L); P.sign(F, -3.4, 3.42, 1.1, 4.25, .10, 'nome'); [F.box(-3.45, 3.38, 1.15, 4.29, 0, .085, Mat('f7f4ea', .7))]; P.sign(F, -17.0, 3.45, -13.6, 4.15, .10, 'shop'); F.box(-17.05, 3.41, -13.55, 4.19, 0, .085, Mat('f7f4ea', .7)); P.sign(F, 13.4, 3.45, 16.8, 4.15, .10, 'shop'); F.box(13.35, 3.41, 16.85, 4.19, 0, .085, Mat('f7f4ea', .7))
    [P.light((x, s * (D / 2 + .95), 3.4), 'ffc878', 9) for x in (-15, -5, 5, 15) for s in (-1, 1)]; return P


def casa_arco(L):
    """The tall yellow house at the end of the port, gable to the quay: an arch one can walk under, two windows of blue louvres above it."""
    W, D, H, RS = 9.6, 13., 7.4, 2.5; P = Prefab(W + 1.4, D + 1.4, H + RS + .5, seed=521); b = P.b; B0 = L == 0; AM = Mat('d2a236', .85); BC = Mat('f4f1ea', .8); AZ = Mat('2f4f8a', .7); TE = Mat('b5623a', .92); PR = Mat('1c1e20', .5, .3); ESC = Mat('6d5426', .9)
    for k, F in enumerate(arch.faces(b, W, D, 0, 0, 0)):
        ge = k % 2 == 0; hs = [(W / 2 - 1.45, 0, W / 2 + 1.45, 3.7, 1.45)] if ge else []; js = [(u - .72, 4.6, u + .72, 7.0, .72) for u in ((W / 2 - 1.7, W / 2 + 1.7) if ge else (F.L * .28, F.L * .72))]; F.wall(0, 0, F.L, H, hs + js, AM, 0 if L < 2 else L, .35, BC); L == 2 and ge and F.b.poly([F.p(W / 2 - 1.45, 0, .02), F.p(W / 2 + 1.45, 0, .02)] + [F.p(W / 2 + 1.45 * math.cos(t), 2.25 + 1.45 * math.sin(t), .02) for t in np.linspace(0, math.pi, 6)], ESC)
        for a, z0, c, z1, r in js:
            m = (a + c) / 2; F.b.poly([F.p(a, z0, -.28 if B0 else .012), F.p(c, z0, -.28 if B0 else .012)] + [F.p(m + r * math.cos(t), z1 - r + r * math.sin(t), -.28 if B0 else .012) for t in np.linspace(0, math.pi, 13 if B0 else 7)], AZ)
            if L < 2: b.tube([F.p(a - .1, z0, .05)] + [F.p(m - (r + .1) * math.cos(t), z1 - r + (r + .1) * math.sin(t), .05) for t in np.linspace(0, math.pi, 13 if B0 else 7)] + [F.p(c + .1, z0, .05)], .12, BC, 5 if B0 else 3, caps=False); F.box(a - .25, z0 - .16, c + .25, z0, 0, .14, BC)
            if B0: F.box(m - .03, z0, m + .03, z1 - .1, -.28, -.22, AZ); [F.box(a + .08, z, c - .08, z + .05, -.28, -.235, Mat('3f63a4', .7)) for z in np.arange(z0 + .12, z1 - r, .13)]
        [F.box(u, 0, u + .55, H, 0, .10, BC) for u in (-.02, F.L - .53)]; F.box(0, 3.98, F.L, 4.16, 0, .09, BC) if L < 2 and ge else None
        if ge: b.add([F.p(0, H), F.p(F.L, H), F.p(F.L / 2, H + RS)], [(0, 1, 2)], AM); L < 2 and [b.tube([F.p(0 if s < 0 else F.L, H, .06), F.p(F.L / 2, H + RS, .06)], .12, BC, 4) for s in (-1, 1)]
    # the passage below, side rooms, the floor above
    for s in (-1, 1): b.box((s * (W / 4 + .72), 0, 1.95), (W / 2 - 1.5, D - .3, 3.9), ESC); P.solid(s * (W / 4 + .72), 0, 0, W / 2 - 1.44, D, 4)
    b.box((0, 0, 4.05), (W - .4, D - .4, .3), ESC); P.solid(0, 0, 3.75, W, D, H - 3); o = .6
    for s in (-1, 1):
        V = [(s * (W / 2 + o), -D / 2 - o, H - RS * o * 2 / W), (s * (W / 2 + o), D / 2 + o, H - RS * o * 2 / W), (0, D / 2 + o, H + RS + .12), (0, -D / 2 - o, H + RS + .12)]; b.add(V, [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], TE); b.add([(x, y, z - .12) for x, y, z in V], [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], PAU)
    b.tube([(0, -D / 2 - o, H + RS + .14), (0, D / 2 + o, H + RS + .14)], .14, TE, 6 if B0 else 3); [lampiao(b, Face(b, (-W / 2, -D / 2, 0), (1, 0, 0), L), x, 3.5, L) for x in (1.9, W - 1.9)]; P.olho((0, 0, 1.7), (0, -4, 1.7), (0, 4, 1.7)); P.light((0, 0, 3.2), 'ffc878', 9); P.light((0, -D / 2 - 1, 3.2), 'ffc878', 8); return P


def guindaste(L):
    """The steam crane of the port, rusting on its four wheels: an upright boiler, a big cogwheel, a long jib with a hook over the river."""
    P = Prefab(4., 11.5, 6.6, seed=522); b = P.b; B0 = L == 0; FR = Mat('6b3f2b', .8, .4); FR2 = Mat('54301f', .85, .4); TR = Mat('8a837a', .5, .7); n = (20, 10, 6)[L]
    for s in (-1, 1): b.box((s * .72, 1.0, .10), (.09, 8.4, .16), TR); [b.revolve([(.44, -.06), (.44, .05), (.50, .05), (.50, .10), (0, .10)], FR2, n, 'x', (s * .74, y, .62)) for y in (-.6, 2.4)]; b.box((s * .86, .9, .95), (.16, 4.6, .34), FR)
    B0 and [b.box((0, y, .04), (2.2, .24, .10), Mat('5a4636', .95)) for y in np.arange(-3.0, 5.2, .72)]; b.box((0, .9, 1.18), (2.1, 4.8, .14), FR2); P.solid(0, 1.0, 0, 2.2, 5.0, 1.3)
    b.revolve([(.0, 0), (.62, 0), (.62, 2.1), (.52, 2.35), (.20, 2.42), (.20, 3.0), (.26, 3.05), (0, 3.06)], FR, n, 'z', (0, 2.6, 1.25)); L < 2 and [b.revolve([(.625, z), (.66, z + .02), (.66, z + .08), (.625, z + .10)], FR2, n, 'z', (0, 2.6, 1.25)) for z in (.1, 1.0, 1.95)]; P.solid(0, 2.6, 1.2, 1.3, 1.3, 3.0)
    for s in (-1, 1): b.poly([(s * .62, -.9, 1.25), (s * .62, 1.6, 1.25), (s * .62, 1.2, 2.5), (s * .62, .1, 3.0), (s * .62, -.6, 2.2)], FR, flip=s < 0); b.poly([(s * .56, -.9, 1.25), (s * .56, 1.6, 1.25), (s * .56, 1.2, 2.5), (s * .56, .1, 3.0), (s * .56, -.6, 2.2)], FR2, flip=s > 0)
    for x, y, z, r in ((.80, .55, 2.05, .72), (-.80, -.1, 1.9, .40)):
        b.revolve([(r, -.05), (r, .05), (r - .10, .05), (r - .10, -.05), (r, -.05)], FR2, n, 'x', (x, y, z)); L < 2 and [b.tube([(x, y, z), (x, y + r * .92 * math.cos(a), z + r * .92 * math.sin(a))], .035, FR2, 4) for a in np.arange(6) * TAU / 6]; B0 and [b.box((x, y + (r + .02) * math.cos(a), z + (r + .02) * math.sin(a)), (.09, .06, .06), FR2) for a in np.arange(28) * TAU / 28]
    b.revolve([(.24, -.5), (.24, .5)], TR, n, 'x', (0, .3, 1.95)); b.tube([(-.85, .55, 2.05), (.95, .55, 2.05)], .05, TR, 5); a_, t_ = (0, -.75, 1.45), (0, -6.4, 5.9)
    for s in (-1, 1): b.tube([(s * .55, -.75, 1.45), (s * .12, -6.4, 5.9)], .085, FR, 5 if B0 else 4)
    if L < 2: [b.tube([tuple(np.array((-.55, -.75, 1.45)) * (1 - u) + np.array((-.12, -6.4, 5.9)) * u), tuple(np.array((.55, -.75, 1.45)) * (1 - v) + np.array((.12, -6.4, 5.9)) * v)], .035, FR2, 3) for u, v in ((.1, .22), (.34, .22), (.34, .48), (.6, .48), (.6, .74), (.86, .74))]; b.tube([(0, .1, 3.0), t_], .022, TR, 3); b.revolve([(.20, -.05), (.16, 0), (.20, .05)], TR, 12 if B0 else 7, 'x', t_); b.tube([(0, -6.58, 5.85), (0, -6.6, 3.1)], .016, PRETO, 3); b.tube([(0, -6.6, 3.1), (0, -6.6, 2.85), (.10, -6.6, 2.72), (.02, -6.6, 2.62), (-.08, -6.6, 2.70)], .035, FR2, 5)
    P.solid(0, .3, 1.2, 1.8, 2.4, 1.6); return P


def ruina(L):
    """What stands of the first warehouses: pillars of dark stone and lime, broken at different heights, a piece of wall with an arch."""
    P = Prefab(24, 4, 6.4, seed=523); b, rg = P.b, P.rg; PD = Mat('6d5642', .96, 0, 'cantaria'); PD2 = Mat('7d644c', .96, 0, 'cantaria')
    for i in range(7):
        x = -10.5 + 3.5 * i; h = (5.6, 4.4, 3.2, 5.0, 2.2, 3.9, 5.8)[i]; b.box((x, 0, h / 2), (1.25, 1.25, h), PD if i % 2 else PD2, 0, 1, None, (.93, .93)); P.solid(x, 0, 0, 1.3, 1.3, h)
        if L == 0: [b.add(V + (x + rg.uniform(-.5, .5), rg.uniform(-.5, .5), h + rg.uniform(-.08, .12)), F_, [PD] * len(F_)) for V, F_ in (flora.block(rg, (.36, .34, .26), int(rg.integers(9999)), 6, 0, 0) for _ in range(4))]
        if i in (0, 5): b.box((x + 1.75, 0, 1.1), (2.3, .7, 2.2), PD2); P.solid(x + 1.75, 0, 0, 2.3, .7, 2.2)
    if L < 2: [b.add(V + (rg.uniform(-11, 11), rg.uniform(-1.8, 1.8), .12), F_, [PD] * len(F_)) for V, F_ in (flora.block(rg, (rg.uniform(.2, .45), .34, .26), int(rg.integers(9999)), 6 if L == 0 else 4, 0, 0) for _ in range(16 if L == 0 else 6))]
    return P


# ------------------------------------------------------------------ the boat to the islands, the stall of the cajuína, the sign of the sights
def barco_delta(L):
    """The boat of the delta: benches in rows, a striped roof against the sun."""
    from cajuacu import barco_xi
    P = barco_xi(L); b = P.b; P.h = 3.5; C = [Mat(c, .85) for c in ('f2efe6', '2f9a5a')]; n = (12, 6, 2)[L]; [b.tube([(s * 1.18, y, 1.4), (s * 1.18, y, 3.02)], .028, Mat('d9dcdc', .4, .5), 6 if L == 0 else 3) for s in (-1, 1) for y in (-4.1, -1.2, 1.7, 3.2)]
    q = lambda x, y: (x, y, 3.02 + .26 * (1 - (x / 1.4) ** 2)); X = np.linspace(-1.4, 1.4, 7 if L == 0 else 4)
    for i in range(n): y0, y1 = -4.4 + 7.9 * i / n, -4.4 + 7.9 * (i + 1) / n; G = np.array([[q(x, y0), q(x, y1)] for x in X]); b.grid(G, C[i % 2]); b.grid(G - (0, 0, .02), C[i % 2], flip=True); [b.add([(s * 1.4, y0, 3.02), (s * 1.4, y1, 3.02), (s * 1.4, y1, 2.84), (s * 1.4, (y0 + y1) / 2, 2.78), (s * 1.4, y0, 2.84)], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], C[i % 2]) for s in (-1, 1)]
    return P


def banca_caju(L):
    """The stall of the cajuína: amber bottles in rows, the colour of the afternoon, a crate of cashews, sweets in jars."""
    P = Prefab(3.6, 2.4, 2.8, seed=530); b, rg = P.b, P.rg; B0 = L == 0; AMB = Mat('d98a1e', .08, 0); c1, c2 = Mat('f2b81c', .85), Mat('f6f0e0', .85); b.box((0, .1, .43), (3.3, 1.2, .86), Mat('c8372c', .85), .02 if B0 else 0, 1); b.box((0, .1, .88), (3.4, 1.3, .05), PAU2); P.solid(0, .1, 0, 3.4, 1.4, 1.1); n = 9 if B0 else 3
    for s in (-1, 1): b.tube([(s * 1.66, .8, 0), (s * 1.66, .8, 2.62)], .032, PAU, 5 if B0 else 3); b.tube([(s * 1.66, -.75, 0), (s * 1.66, -.75, 2.32)], .032, PAU, 5 if B0 else 3)
    for i in range(n): a, c = -1.85 + 3.7 * i / n, -1.85 + 3.7 * (i + 1) / n; b.add([(a, 1.05, 2.68), (c, 1.05, 2.68), (c, -1.1, 2.28), (a, -1.1, 2.28), (a, -1.12, 2.06), (c, -1.12, 2.06)], [(0, 3, 2, 1), (1, 2, 3, 0), (3, 4, 5, 2), (2, 5, 4, 3)], c1 if i % 2 == 0 else c2)
    if L < 2: F = Face(b, (-1.45, -.52, .16), (1, 0, 0), L); F.box(0, 0, 2.9, .56, 0, .03, c2); P.sign(F, .03, .03, 2.87, .53, .04, 'feira')
    if B0:
        for j in range(3):
            for i in range(12): x, y, z = -1.5 + .125 * i, .52 - .20 * j, .905 + .13 * (2 - j) * 0; b.revolve([(0, 0), (.040, 0), (.042, .02), (.042, .17), (.030, .215), (.016, .25), (.015, .295), (.018, .30), (.018, .315), (0, .318)], AMB, 9, 'z', (x, y, z)); b.revolve([(.0425, .05), (.0425, .13)], c2, 9, 'z', (x, y, z)); b.revolve([(.019, .295), (.019, .32), (0, .322)], Mat('b9402f', .4, .5), 7, 'z', (x, y, z))
        b.box((.95, .15, .98), (.95, .75, .14), PAU2, 0, 1); [(b.sphere((.62 + .15 * (i % 5), -.08 + .15 * (i // 5), 1.08), .058, Mat(('e0482a', 'f0a82a', 'e8702a')[i % 3], .45), 7, 9), b.box((.62 + .15 * (i % 5), -.08 + .15 * (i // 5) - .03, 1.145), (.035, .05, .035), Mat('8a7a5a', .7), .01, 1)) for i in range(20)]
        [(b.revolve([(0, 0), (.07, 0), (.075, .02), (.075, .15), (.06, .17), (0, .17)], Mat(c, .15), 10, 'z', (-1.4 + .19 * i, -.28, .905)), b.revolve([(.063, .17), (.063, .195), (0, .198)], Mat('b9402f', .6), 10, 'z', (-1.4 + .19 * i, -.28, .905))) for i, c in enumerate(('8a4a1c', 'a8621f', '6d3414', 'c9822c', '8a4a1c', 'a8621f'))]
    return P


def placa(L):
    """The sign of the sights: a board between two trunks of carnaúba, with a deer painted in red."""
    P = Prefab(8.6, 1.6, 4.4, seed=531); b = P.b; B0 = L == 0; TR = Mat('7a6a58', .95); BD = Mat('e6d3b0', .85); [b.tube([(s * 3.9, 0, 0), (s * 3.9, 0, 4.3)], [.17, .13], TR, 10 if B0 else 5) for s in (-1, 1)]; [P.solid(s * 3.9, 0, 0, .4, .4, 4.3) for s in (-1, 1)]
    if B0: [b.revolve([(.19, z), (.15, z + .10)], TR, 10, 'z', (s * 3.9, 0, 0)) for s in (-1, 1) for z in np.arange(.3, 4.1, .36)]
    F = Face(b, (-3.7, -.10, 1.75), (1, 0, 0), L); F.box(0, 0, 7.4, 2.1, -.14, .02, BD, costas=True); F.box(-.05, 2.1, 7.45, 2.24, -.2, .08, PAU, costas=True); F.box(-.05, -.12, 7.45, 0, -.2, .08, PAU, costas=True); P.sign(F, .1, .08, 7.3, 1.28, .035, 'nome')
    if L < 2:
        for q in [desloca(g, x, 1.38, .52) for x, f in ((1.1, galheiro(0)), (2.5, ema(0)), (5.0, galheiro(1, 2)), (6.4, ema(1))) for g in f] + [desloca(g, 3.7, 1.40, 1.05) for g in gente(0, 0)]:
            m = Mat(OC[0], .9)
            if q[0] == 's': X = np.array(q[1]); D = np.gradient(X, axis=0); D /= np.hypot(*D.T)[:, None] + 1e-9; N_ = np.c_[-D[:, 1], D[:, 0]] * q[2] / 2; [b.add([F.p(*(X[i] - N_[i]), .032), F.p(*(X[i + 1] - N_[i + 1]), .032), F.p(*(X[i + 1] + N_[i + 1]), .032), F.p(*(X[i] + N_[i]), .032)], [(0, 1, 2, 3)], m) for i in range(len(X) - 1)]
            else: A = np.array(q[1]); ar = np.sum(A[:, 0] * np.roll(A[:, 1], -1) - np.roll(A[:, 0], -1) * A[:, 1]); c = A.mean(0); m_ = len(A); b.add([F.p(*c, .031)] + [F.p(*a, .031) for a in A], [((0, i + 1, (i + 1) % m_ + 1) if ar > 0 else (0, (i + 1) % m_ + 1, i + 1)) for i in range(m_)], m)
    P.light((0, -1.2, 3.6), 'fff0d0', 6); return P


import lencois as _Lc
from pantanal import pernalta, voando, asa
REG = dict(muse_pi=museu, barca_pa=barcas, barca_pb=casa_arco, guind_pi=guindaste, ruina_pi=ruina, guara_pi=lambda L: voando(L, 'guara'), asag_pe=asa, asag_pd=lambda L: asa(L, -1), barc_pi=barco_delta, banca_pi=banca_caju, placa_pi=placa, estac_pi=estacao, cuia_pi=cuia, sete_pa=sete_arco, sete_pb=sete_pilhas, sete_pc=sete_tartaruga, foss_pa=lambda L: fossil(L, 0), foss_pb=lambda L: fossil(L, 1), jenip_pi=jenipapo, cova_pa=lambda L: cova(L, 0), cova_pb=lambda L: cova(L, 1), karnak_pi=karnak, lagok_pi=lago_karnak, estai_pi=mastro, toca_pi=toca, pfura_pi=pedra_furada, pare_pa=lambda L: paredao(L, 0), pare_pb=lambda L: paredao(L, 1), pare_pc=lambda L: paredao(L, 2))
if __name__ == '__main__': arch.run(REG)
