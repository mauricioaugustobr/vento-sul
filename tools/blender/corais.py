"""Barra dos Corais: the banded lighthouse that stands in the sea on its reef, the raft that goes out to the natural pools, the Statue of Liberty in front of the white museum with pink windows, the clock tower of a town on the São Francisco, the thatched houses, the palisade and the lookout of the memorial of Palmares, Zumbi cut out of steel plates as at the airport of Maceió, coloured cliffs, the bent palm that was the emblem of a city, a chair for giants, lace of a hundred colours and the hat shaped like a church."""
import math
from comum import *
import arch, feira as Fe, esculturas as Es, flora, sdf as S
from carkit import M4
from neblina import MAD, MAD2, PED, PED2, OURO, hexc
from pantanal import escala
from lencois import giro, PRETO
from mercado import relevo
from vslib import Baked, KIND

TAU = 2 * math.pi; CLO1 = Mat('ffffff', .85, 0, 'cloth'); BR = Mat('f4f3ee', .55); CAL = Mat('f2efe6', .85); CO = Mat('b9b6af', .9); CO2 = Mat('8d8a84', .92); ACO = Mat('9aa2a6', .4, .7); VM = Mat('c4362c', .5); LAMP_ = Mat('fff0c8', .2, 0, 'lamp'); GX = Mat('3b5964', .05, 0, 'glass'); PALHA = [Mat(c, .97) for c in ('a8915a', '98824e', 'b8a268')]; PAU = Mat('6a4a2e', .85); PAU2 = Mat('8a6a44', .88); GRAMA = Mat('5f7a34', .95); FESTA = [Mat(c, .8) for c in ('d9362a', 'f2c01c', '2f7fd0', '2f9a4a', 'e8408a', 'f0762a', '8a4ab0')]


def farol(L):
    """The lighthouse of Ponta Verde: a round tower with red and white bands on concrete legs, out on the reef, thirteen metres over the sea. Steps lead from the coral to its floor."""
    P = Prefab(8, 13, 16.5, seed=201); b = P.b; n = (28, 16, 9)[L]; B0 = L == 0
    for x, y in ((-2.2, -2.2), (2.2, -2.2), (2.2, 2.2), (-2.2, 2.2), (0, 0)): b.revolve([(.46, -2.6), (.38, 2.1)], CO2, (12, 7, 4)[L], 'z', (x, y, 0)); P.solid(x, y, -2.6, .8, .8, 4.6)
    L < 2 and [b.box(c, s, CO2) for c, s in (((0, -2.2, .7), (4.4, .3, .4)), ((0, 2.2, .7), (4.4, .3, .4)), ((-2.2, 0, .7), (.3, 4.4, .4)), ((2.2, 0, .7), (.3, 4.4, .4)))]
    b.box((0, 0, 2.2), (6.6, 6.6, .36), CO, .05 if B0 else 0, 1); P.solid(0, 0, 2.02, 6.6, 6.6, .36); Z = [2.38, 4.1, 5.8, 7.5, 9.2, 10.9]; r = lambda z: 1.62 - .052 * (z - 2.38)
    for i in range(5): b.revolve([(r(Z[i]), Z[i]), (r(Z[i + 1]), Z[i + 1])], VM if i % 2 == 0 else BR, n, 'z')
    b.revolve([(1.18, 10.8), (1.95, 11.0), (1.95, 11.22), (0, 11.22)], BR, n, 'z'); P.solid(0, 0, 2.38, 2.7, 2.7, 9.0); P.solid(0, 0, 11.0, 3.4, 3.4, .22)
    if L < 2:
        for h in (.5, 1.0): b.tube([(1.86 * math.cos(a), 1.86 * math.sin(a), 11.22 + h) for a in np.linspace(0, TAU, 21 if B0 else 11)], .026, ACO, 5 if B0 else 3, caps=False)
        for a in np.arange(10) * TAU / 10: b.tube([(1.86 * math.cos(a), 1.86 * math.sin(a), 11.22), (1.86 * math.cos(a), 1.86 * math.sin(a), 12.22)], .022, ACO, 4)
    b.revolve([(.86, 11.22), (.86, 11.62)], VM, n, 'z'); b.revolve([(.80, 11.62), (.80, 13.0)], GX, (12, 8, 6)[L], 'z'); B0 and [b.tube([(.82 * math.cos(a), .82 * math.sin(a), 11.6), (.82 * math.cos(a), .82 * math.sin(a), 13.0)], .03, VM, 4) for a in np.arange(8) * TAU / 8]; b.sphere((0, 0, 12.3), (.36, .36, .5), LAMP_, 5, 8); b.revolve([(1.02, 12.98), (.92, 13.2), (.52, 13.62), (.12, 13.86), (.12, 14.1), (0, 14.2)], VM, n, 'z'); L < 2 and b.tube([(0, 0, 14.1), (0, 0, 15.6)], .025, ACO, 4)
    F = Face(b, (-1.0, -r(3.3) - .02, 0), (1, 0, 0), L); b.box((0, -1.52, 3.45), (1.0, .34, 2.1), BR); b.box((0, -1.70, 3.4), (.78, .05, 1.9), Mat('5a4630', .8)); P.sign(F, -.35, 4.62, 2.35, 5.2, .16, 'nome')
    for k in range(9): z = 2.38 - .28 * (k + 1); y = -3.3 - .36 * (k + .5); b.box((0, y, (z - 1.0) / 2 - .2), (1.7, .38, z + 1.4), CO, 0, 1); P.solid(0, y, -1.2, 1.7, .38, z + 1.2)
    if L < 2:
        for (x0, y0), (x1, y1) in (((-3.2, -3.2), (-.95, -3.2)), ((.95, -3.2), (3.2, -3.2)), ((3.2, -3.2), (3.2, 3.2)), ((3.2, 3.2), (-3.2, 3.2)), ((-3.2, 3.2), (-3.2, -3.2))):
            for h in (.5, 1.0): b.tube([(x0, y0, 2.38 + h), (x1, y1, 2.38 + h)], .028, ACO, 5 if B0 else 3)
            m = max(1, round(math.hypot(x1 - x0, y1 - y0) / 1.3)); [b.tube([(x0 + (x1 - x0) * i / m, y0 + (y1 - y0) * i / m, 2.38), (x0 + (x1 - x0) * i / m, y0 + (y1 - y0) * i / m, 3.38)], .025, ACO, 4) for i in range(m + 1)]
    for x0, y0, w, d in ((-2.1, -3.2, 2.2, .1), (2.1, -3.2, 2.2, .1), (0, 3.2, 6.4, .1), (-3.2, 0, .1, 6.4), (3.2, 0, .1, 6.4)): P.solid(x0, y0, 2.38, w, d, 1.0)
    P.light((0, 0, 12.3), 'ffe2a0', 26); return P


def recife(L, k):
    """A head of the reef: flat on top where the tide leaves it bare, pitted and patched with algae and coral, dark and wet at the waterline, undercut below."""
    R_ = (5.6, 3.5)[k]; h = .62 if k == 0 else .52; P = Prefab(2.3 * R_, 2.3 * R_, h + 1.2, seed=203 + k); rg = P.rg; q = rg.uniform(0, TAU, 12); m, n = ((64, 13), (28, 7), (13, 4))[L]; u = np.linspace(0, TAU, m, endpoint=False); s = np.linspace(0, 1, n)
    raio = R_ * (1 + .16 * np.sin(2 * u + q[0]) + .10 * np.sin(3 * u + q[1]) + .07 * np.sin(5 * u + q[2]) + .035 * np.sin(9 * u + q[3])) * (1 if k else .94); X = []
    alt = lambda x, y: h + .11 * np.sin(1.3 * x + q[4]) * np.sin(1.1 * y + q[5]) + .07 * np.sin(2.9 * x + 1.3 * y + q[6]) + .045 * np.sin(5.3 * y - 2.2 * x + q[7]) + .03 * np.sin(8.1 * x + 6 * y + q[8]) - .30 * np.exp(-((x - .28 * R_ * math.cos(q[9])) ** 2 + (y - .28 * R_ * math.sin(q[9])) ** 2) / (.045 * R_ * R_)) - .22 * np.exp(-((x + .42 * R_ * math.cos(q[10])) ** 2 + (y + .42 * R_ * math.sin(q[10])) ** 2) / (.02 * R_ * R_))
    for t in s[1:]: x, y = raio * .93 * t * np.cos(u), raio * .93 * t * np.sin(u); X.append(np.c_[x, y, alt(x, y) * (1 - .30 * t ** 6)])
    for f, z in ((1.0, .30), (1.03, .02), (.97, -.35), (.90, -1.0)): X.append(np.c_[raio * f * np.cos(u), raio * f * np.sin(u), np.full(m, z) + .06 * np.sin(4 * u + q[11] + z * 5)])
    X = np.concatenate([np.array([[0, 0, float(alt(np.zeros(1), np.zeros(1))[0])]]), *X]); nr = (len(X) - 1) // m; F = [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)]
    for a in range(nr - 1): o = 1 + a * m; F += [(o + i, o + m + i, o + m + (i + 1) % m) for i in range(m)] + [(o + i, o + m + (i + 1) % m, o + (i + 1) % m) for i in range(m)]
    F = np.array(F); N = np.zeros_like(X); fn = np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]); [np.add.at(N, F[:, i], fn) for i in range(3)]; N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; p = X.copy(); g = .5 + .5 * S.noise(p, 1.5, 3 + k); g2 = .5 + .5 * S.noise(p, 3.6, 7 + k); g3 = .5 + .5 * S.noise(p, 7.5, 9); topo = Fe.step(.35, .8, N[:, 2]) * Fe.step(.10, .28, X[:, 2])
    C = Fe.tint('6a5236', (.75 * Fe.step(.35, .75, g), '8a7146'), (.55 * Fe.step(.55, .85, g2), '4a3a28'), (.70 * Fe.step(.60, .82, g) * topo, '6f7a3a'), (.65 * Fe.step(.70, .90, g2) * topo, 'a86a62'), (.45 * Fe.step(.72, .92, g3) * topo, 'c9b488'), (.80 * Fe.step(.22, .02, X[:, 2]), '2f2a20')); ao = np.clip(.62 + .55 * (X[:, 2] - h * .55), .35, 1); K = len(X)
    P.cards = Baked(X, N, np.c_[C, ao], np.c_[np.where(X[:, 2] < .18, .42, .92), np.zeros(K), np.full(K, KIND['generic'] / 255), np.zeros(K)], F.ravel().astype(np.uint32)); b = P.b
    if L == 0:
        for _ in range(12):
            a, d = rg.uniform(0, TAU), R_ * rg.uniform(.12, .78); x, y = d * math.cos(a), d * math.sin(a); z = float(alt(np.array([x]), np.array([y]))[0]); c = Mat(('b8604e', 'a85a78', 'c89a58', '8a6a9a')[_ % 4], .85)
            if _ % 2: [b.tube([(x, y, z - .06), (x + .11 * math.cos(e), y + .11 * math.sin(e), z + .14), (x + .19 * math.cos(e + .5), y + .19 * math.sin(e + .5), z + .27)], [.045, .034, .016], c, 5) for e in np.arange(5) * TAU / 5 + a]
            else: b.sphere((x, y, z - .02), (rg.uniform(.16, .34), rg.uniform(.16, .30), rg.uniform(.10, .20)), c, 5, 8)
    P.solid(0, 0, -.6, 1.55 * R_, 1.55 * R_, h + .52); return P


def jangada(L):
    """The raft of Pajuçara: planks painted white and blue, four rows of benches, a crooked mast and one great sail (its colour is the first of the instance). The benches stand where the ride looks for them."""
    P = Prefab(3.4, 10.4, 9.4, seed=206); b = P.b; B0 = L == 0; AZ = Mat('2b6cb0', .6); MADJ = Mat('b98f5e', .85); Z = 1.10; n = (15, 8, 4)[L]
    def bordo(t): y = -5.6 + 8.4 * t; w = 1.36 * (1 - max(0, (.30 - t) / .30) ** 2.2 * .72); return y, w, .42 * max(0, (.30 - t) / .30) ** 1.8
    A = [bordo(i / n) for i in range(n + 1)]; G = np.array([[(-w, y, Z + e), (w, y, Z + e)] for y, w, e in A]); b.grid(G, MADJ); D = np.array([[(-w * .9, y + .1, .10 + e * 1.7), (w * .9, y + .1, .10 + e * 1.7)] for y, w, e in A]); b.grid(D, AZ, flip=True)
    for s in (-1, 1): E = np.array([[(s * w * .9, y + .1, .10 + e * 1.7), (s * w, y, .72 + e), (s * w, y, Z + e + .10)] for y, w, e in A]); b.grid(E, BR, flip=s < 0, matfn=lambda i, j: AZ if j == 0 else BR); L < 2 and b.tube([(s * w, y, Z + e + .10) for y, w, e in A], .05, AZ, 5 if B0 else 3)
    for G_, fl in ((A[0], 0), (A[-1], 1)): y, w, e = G_; V = [(-w * .9, y + .1, .10 + e * 1.7), (w * .9, y + .1, .10 + e * 1.7), (w, y, Z + e + .1), (-w, y, Z + e + .1)]; b.add(V, [(3, 2, 1, 0) if fl else (0, 1, 2, 3)], BR)
    B0 and [b.box((0, y, Z + .004), (2 * 1.33, .012, .012), Mat('6f5232', .9)) for y in np.arange(-2.9, 2.7, .28)]
    for y in (-3.85, -2.35, -.85, .65):
        for s in (-1, 1): b.box((s * .72, y, 1.555), (.98, .40, .06), AZ, .02 if B0 else 0, 1); b.box((s * .72, y + .23, 1.86), (.98, .05, .30), BR, .02 if B0 else 0, 1, giro(-.12, 0, 0)); L < 2 and [b.box((s * .72 + e * .40, y + .02, 1.32), (.06, .34, .44), MADJ) for e in (-1, 1)]; B0 and [b.tube([(s * .72 + e * .40, y + .20, 1.5), (s * .72 + e * .40, y + .27, 1.98)], .025, MADJ, 5) for e in (-1, 1)]
    M_ = catmull([(0, 1.55, Z), (0, 1.50, 3.4), (0, 1.25, 6.0), (0, .70, 8.0), (0, .30, 8.9)], [7, 4, 1][L]); b.tube(M_, list(np.linspace(.085, .035, len(M_))), PAU2, 9 if B0 else 4); B0_, B1 = np.array((0, 1.52, 3.2)), np.array((0, -3.9, 3.5)); b.tube([B0_, B1], [.05, .035], PAU2, 7 if B0 else 4); r, c = ((16, 12), (6, 5), (3, 3))[L]; T_ = np.array(M_); G = []
    for i in range(r + 1): v = i / r; q = np.array([np.interp(.30 + .68 * v, np.linspace(0, 1, len(T_)), T_[:, k]) for k in range(3)]); e = B1 * (1 - v) + T_[-1] * v; G.append([q * (1 - u) + e * u + np.array((.62 * math.sin(math.pi * u) * math.sin(math.pi * (v * .85 + .10)), 0, 0)) for u in np.linspace(0, 1, c + 1)])
    G = np.array(G); b.grid(G, CLO1); b.grid(G - (.008, 0, 0), CLO1, flip=True); B0 and [b.tube(G[:, k], .014, BR, 4, caps=False) for k in (0, c)]; B0 and b.tube(G[0], .014, BR, 4, caps=False)
    if L < 2: b.tube([(0, .3, 8.9), (0, -5.1, 1.7)], .012, BR, 3); [b.tube([(0, .6, 8.2), (s * 1.3, 2.4, 1.2)], .012, BR, 3) for s in (-1, 1)]; b.box((.72, 2.1, 1.40), (.72, .50, .56), Mat('f4f3ee', .5), .05 if B0 else 0, 1); b.box((.72, 2.1, 1.70), (.76, .54, .06), AZ, .02 if B0 else 0, 1); b.tube([(-.4, 2.5, 1.0), (-.5, 3.6, .8), (-.5, 4.3, .1)], .045, PAU2, 5)
    B0 and [b.revolve([(.27, 0), (.33, .06), (.27, .12), (.21, .06), (.27, 0)], Mat('e8641c', .6), 14, 'x', (s * 1.28, 1.6, 1.45)) for s in (-1, 1)]
    P.solid(0, -1.4, .1, 2.6, 8.2, 1.0); return P


def misa(L):
    """The house of the sounds and pictures at the old harbour: two floors of cream plaster with white pilasters, pink window frames, a balcony under the great arch and a round pediment between balustrades; a low wing on each side."""
    W, D, H = 15.2, 13., 10.4; P = Prefab(29.4, D + 3, 14.6, seed=207); b, rg = P.b, P.rg; CR = Mat('f1e4d8', .85); ST = Mat('f8f6f0', .8); RS = Mat('cf5a80', .6); RSS = Mat('e6d3c6', .88); B0 = L == 0; b.box((0, 0, .25), (W + .5, D + .5, .9), CO, .03 if B0 else 0, 1); z0 = .7; Fs = faces_(b, W, D, z0); P.solid(0, 0, 0, W, D, H + 1.5)
    for k, F in enumerate(Fs):
        w = F.L; nb = 3; u = w / nb; ho = []; J = []
        for i in range(nb):
            c = u * (i + .5); meio = k == 0 and i == 1; J.append((c - .85, 1.0, c + .85, 3.7, 0., meio)); a = (c - (.98 if meio else .78), 5.2 if meio else 5.6, c + (.98 if meio else .78), 8.7 if meio else 8.2, .98 if meio else .78, meio); J.append(a)
        F.wall(0, 0, w, H - z0, [j[:5] for j in J], CR, L, .22, ST)
        for x0, a0, x1, a1, ar, meio in J:
            F.glaze(x0, a0, x1, a1, rg, L, .18, 2, 3, RS, .10, ar, bar=.06)
            if L < 2 and k != 2: F.box(x0 - .22, a0 - .14, x0, a1 - ar, 0, .08, ST); F.box(x1, a0 - .14, x1 + .22, a1 - ar, 0, .08, ST); F.box(x0 - .3, a0 - .26, x1 + .3, a0 - .12, 0, .16, ST)
            if L < 2 and k != 2 and ar <= 0: F.box(x0 - .3, a1, x1 + .3, a1 + .24, 0, .14, ST)
            if B0 and ar > 0: b.tube([F.p((x0 + x1) / 2 + (ar + .11) * math.cos(t), a1 - ar + (ar + .11) * math.sin(t), .05) for t in np.linspace(0, math.pi, 13)], .11, ST, 6, caps=False)
        for x in [0] + [u * i for i in range(1, nb)] + [w]: x0 = min(max(x - .28, 0), w - .56); F.box(x0, 0, x0 + .56, H - z0, 0, .10, ST); L < 2 and F.box(x0 - .06, H - z0 - .5, x0 + .62, H - z0 - .28, 0, .18, ST)
        for z in (4.35, H - z0 - .10): F.mould(-.02, w + .02, z, [(0, 0), (.14, .06), (.20, .22), (.30, .30), (.30, .40), (0, .46)], ST)
        B0 and k != 2 and [F.box(0, z, w, z + .03, 0, .012, RSS) for z in np.arange(.5, 4.2, .52)]
        for x in np.arange(.35, w, .62 if B0 else 1.4) if L < 2 else (): F.box(x, H - z0 + .52, x + .22, H - z0 + 1.10, -.24, -.06, ST, costas=True)
        F.box(0, H - z0 + .36, w, H - z0 + .52, -.32, .04, ST, costas=True); F.box(0, H - z0 + 1.10, w, H - z0 + 1.26, -.32, .04, ST, costas=True)
        for x in (0, w - .5): F.box(x, H - z0 + .36, x + .5, H - z0 + 1.42, -.46, .06, ST, costas=True)
    F = Fs[0]; c = W / 2; V = [F.p(c - 2.3, H - z0 + .4, .06), F.p(c + 2.3, H - z0 + .4, .06), F.p(c + 2.3, H - z0 + 1.35, .06)] + [F.p(c + 1.35 * math.cos(t), H - z0 + 1.55 + 1.25 * math.sin(t), .06) for t in np.linspace(.05, math.pi - .05, (15, 9, 5)[L])] + [F.p(c - 2.3, H - z0 + 1.35, .06)]; b.poly(V, ST); W_ = [v - F.n * .42 for v in V]; b.poly(W_, ST, flip=True); m = len(V); b.add([*V, *W_], [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)], ST)
    if L < 2: q = F.p(c, H - z0 + 1.70, .10); b.revolve([(.74, 0), (.74, .06), (.58, .10), (.56, .05), (0, .05)], ST, 20 if B0 else 10, 'y', q, 0) if 0 else b.add([F.p(c, H - z0 + 1.7, .10)] + [F.p(c + .66 * math.cos(t), H - z0 + 1.7 + .66 * math.sin(t), .08) for t in np.linspace(0, TAU, 17)], [(0, i + 1, i + 2) for i in range(16)], RSS); b.tube([F.p(c + .70 * math.cos(t), H - z0 + 1.7 + .70 * math.sin(t), .10) for t in np.linspace(0, TAU, 19)], .07, ST, 5, caps=False); B0 and [b.sphere(F.p(c + .26 * math.cos(t), H - z0 + 1.7 + .26 * math.sin(t), .10), (.14, .05, .14), ST, 4, 6) for t in np.arange(5) * TAU / 5 + .3]
    for x in (.25, W / 2 - 2.9, W / 2 + 2.9, W - .25): L < 2 and (b.revolve([(.22, 0), (.10, .10), (.08, .2)], ST, 8, 'z', F.p(x, H - z0 + 1.26 + (.16 if x < 1 or x > W - 1 else 0), -.16)), b.sphere(F.p(x, H - z0 + 1.68 + (.16 if x < 1 or x > W - 1 else 0), -.16), (.27, .27, .27), CO, 7, 10))
    F.box(c - 2.2, 4.80, c + 2.2, 5.02, 0, 1.05, ST); L < 2 and [F.box(x - .12, 4.3, x + .12, 4.8, 0, .7, ST) for x in (c - 1.7, c + 1.7)]; L < 2 and (F.box(c - 2.2, 5.85, c + 2.2, 6.02, .86, 1.05, ST, costas=True), [F.box(x, 5.02, x + .13, 5.85, .90, 1.02, ST, costas=True) for x in np.arange(c - 2.15, c + 2.1, .27 if B0 else .7)])
    P.sign(F, c - 2.5, 3.98, c + 2.5, 4.34, .14, 'nome')
    for s in (-1, 1): # the wings
        x = s * (W / 2 + 3.15); w, d, h = 6.3, 10.2, 5.9; b.box((x, .8, .2), (w + .2, d + .3, .8), CO); fs = arch.faces(b, w, d, x, .8, .6); P.solid(x, .8, 0, w, d, h + .5)
        for k, G in enumerate(fs):
            hs = [(G.L / 2 - .8, 1.0, G.L / 2 + .8, 3.6)] if k == 0 else [(G.L * (i + .5) / 3 - .7, 1.2, G.L * (i + .5) / 3 + .7, 3.4) for i in range(3)] if k % 2 else []; G.wall(0, 0, G.L, h - .6, hs, ST, L, .2); [G.glaze(*q, rg, L, .16, 2, 3, RS, .09, bar=.05) for q in hs]; G.mould(-.02, G.L + .02, h - 1.05, [(0, 0), (.16, .08), (.24, .24), (0, .3)], ST); G.box(0, h - .72, G.L, h - .1, -.25, .04, ST, costas=True)
        b.box((x, .8, h - .45), (w - .4, d - .4, .1), CO2)
    b.box((0, 0, H + .05), (W - .5, D - .5, .1), CO2); b.box((0, -D / 2 - .7, .22), (5.2, 1.2, .3), CO); P.light((0, -D / 2 - 3, 4.2), 'ffe2b0', 16); return P
def faces_(b, w, d, z): F = arch.faces(b, w, d, 0, 0, z); return F


def liberdade_m(L):
    """The Statue of Liberty of Jaraguá, of 1908, on its pedestal: two blocks with pink panels, a shaft with cut corners that carries the arms of the state between scrolls, a wide capital, and a round bed of shrubs with a white kerb."""
    P = Prefab(12, 12, 11, seed=208); b, rg = P.b, P.rg; CI = Mat('a5a196', .92); CI2 = Mat('8b877b', .93); RO = Mat('e4bcc2', .88); B0 = L == 0; n = (44, 24, 12)[L]; b.revolve([(5.3, -.3), (5.3, .34), (5.0, .38), (5.0, .20)], BR, n, 'z'); b.revolve([(5.0, .24), (0, .30)], Mat('4a3a28', .97), n, 'z'); VE = [Mat(c, .9) for c in ('3f6a2c', '4f7a34', '5f8a3c', '34602a')]
    for i in range((46, 18, 9)[L]): a = i * 2.399; d = 2.5 + 2.1 * ((i * .618) % 1); r = rg.uniform(.42, .72) * (1, 1.35, 1.8)[L]; b.sphere((d * math.cos(a), d * math.sin(a), .28 + r * .5), (r, r, r * .8), VE[i % 4], (6, 4, 3)[L], (9, 6, 4)[L]); B0 and i % 2 == 0 and [b.sphere((d * math.cos(a) + rg.uniform(-.4, .4), d * math.sin(a) + rg.uniform(-.4, .4), .32 + r * 1.2), (.07, .07, .06), Mat(('e87aa0', 'f4d0d8')[j % 2], .7), 3, 5) for j in range(3)]
    e = .04 if B0 else 0; b.box((0, 0, .62), (3.7, 3.7, 1.0), CI2, e, 1); b.box((0, 0, 1.62), (3.3, 3.3, 1.1), RO, e, 1); [b.box((x, y, 1.62), (.42, .42, 1.12), CI, e, 1) for x in (-1.46, 1.46) for y in (-1.46, 1.46)]; b.box((0, 0, 2.30), (3.8, 3.8, .28), CI2, e, 1); b.box((0, 0, 2.55), (3.0, 3.0, .30), CI, e, 1)
    pr = lambda r, z: [(r * math.cos(a), r * math.sin(a), z) for a in np.array((-.34, .34, 1.23, 1.91, 2.80, 3.48, 4.37, 5.05))]; G = np.array([pr(r, z) for r, z in ((1.30, 2.7), (1.30, 3.0), (1.18, 3.15), (1.16, 6.15), (1.24, 6.3), (1.42, 6.42), (1.42, 6.62), (1.66, 6.86), (1.76, 6.95), (1.76, 7.15), (1.30, 7.32), (1.12, 7.46))]); b.grid(G, CI, closed_v=True, matfn=lambda i, j: CI if i != 3 or j % 2 else RO); b.add([tuple(v) for v in G[-1]], [tuple(range(8))], CI2)
    if L < 2:
        for k in range(4):
            a = k * math.pi / 2 - math.pi / 2; c, s = math.cos(a), math.sin(a); q = lambda u, d, z: ((1.11 + d) * c - u * s, (1.11 + d) * s + u * c, z); V = [q(-.30, .03, 5.45), q(.30, .03, 5.45), q(.30, .03, 4.95), q(0, .03, 4.55), q(-.30, .03, 4.95)]; b.poly(V[::-1] if 0 else [V[0], V[4], V[3], V[2], V[1]], BR); b.sphere(q(0, .05, 5.78), (.12, .12, .16), VM, 4, 6); [b.tube([q(e_ * .06, .05, 5.72), q(e_ * .26, .06, 5.86), q(e_ * .44, .04, 5.70)], [.07, .06, .02], VM, 5) for e_ in (-1, 1)]
            if B0: [b.tube([q(e_ * .34, .03, 4.6), q(e_ * .46, .04, 5.0), q(e_ * .36, .05, 5.5)], [.03, .045, .02], CI2, 5) for e_ in (-1, 1)]; [b.sphere(q(.22 * math.cos(t), .03, 3.75 + .30 * math.sin(t)), (.09, .09, .12), CI2, 4, 6) for t in np.arange(8) * TAU / 8]; b.sphere(q(0, .04, 3.75), (.14, .14, .18), BR, 4, 7)
    P.cards = Es.liberdade(L, 3.05, 7.44); P.sign(Face(b, (-.95, -1.67, 0), (1, 0, 0), L), .05, 1.24, 1.85, 1.98, .02, 'nome'); P.solid(0, 0, 0, 3.7, 3.7, 2.6); P.solid(0, 0, 0, 2.4, 2.4, 7.4); P.solid(0, 0, 0, 7.2, 7.2, .5); P.light((0, -5.6, .6), 'fff4d8', 24); return P


def relogio(L):
    """The clock tower of Piranhas, of 1879, beside the railway that carried boats round the waterfalls: three floors, a clock on every side, a roof like a hat."""
    P = Prefab(7, 7, 17.6, seed=209); b, rg = P.b, P.rg; CR = Mat('efdcae', .88); OC = Mat('c98a3a', .85); B0 = L == 0; b.box((0, 0, .2), (6.2, 6.2, .8), CO, .04 if B0 else 0, 1); P.solid(0, 0, -.2, 6.2, 6.2, .8); P.solid(0, 0, 0, 4.7, 4.7, 15)
    for z0, z1, w, tipo in ((.6, 5.0, 4.7, 'porta'), (5.0, 9.3, 4.5, 'janela'), (9.3, 12.9, 4.3, 'relogio')):
        for k, F in enumerate(arch.faces(b, w, w, 0, 0, z0)):
            h = z1 - z0; c = w / 2; hs = [(c - .72, 0 if k == 0 else 1.1, c + .72, 3.0, .72)] if tipo == 'porta' else [(c - .62, .9, c + .62, 3.3, .62)] if tipo == 'janela' else []; F.wall(0, 0, w, h, hs, CR, L, .24, OC)
            for q in hs: F.door(*q[:4], Mat('3f6a4a', .7), L, .2, 3, q[4]) if tipo == 'porta' and k == 0 else F.glaze(*q[:4], rg, L, .2, 2, 3, Mat('3f6a4a', .7), .08, q[4], bar=.05)
            if B0: [b.tube([F.p((q[0] + q[2]) / 2 + (q[4] + .10) * math.cos(t), q[3] - q[4] + (q[4] + .10) * math.sin(t), .04) for t in np.linspace(0, math.pi, 11)], .09, OC, 5, caps=False) for q in hs]
            for x in (0, w - .5): F.box(x, 0, x + .5, h, 0, .10, OC)
            F.mould(-.02, w + .02, h - .34, [(0, 0), (.14, .06), (.22, .22), (.30, .30), (.30, .36), (0, .42)], OC)
            if tipo == 'relogio':
                m = (24, 14, 8)[L]; cz = 1.75; b.add([F.p(c, cz, .07)] + [F.p(c + 1.05 * math.cos(t), cz + 1.05 * math.sin(t), .07) for t in np.linspace(0, TAU, m + 1)], [(0, i + 1, i + 2) for i in range(m)], BR); L < 2 and b.tube([F.p(c + 1.08 * math.cos(t), cz + 1.08 * math.sin(t), .07) for t in np.linspace(0, TAU, m + 1)], .08, PRETO, 5 if B0 else 3, caps=False)
                if L < 2: [F.box(c + .86 * math.cos(t) - .04, cz + .86 * math.sin(t) - .04, c + .86 * math.cos(t) + .04, cz + .86 * math.sin(t) + .04, .07, .10, PRETO) for t in np.arange(12) * TAU / 12]; [b.tube([F.p(c, cz, .12), F.p(c + l * math.sin(t), cz + l * math.cos(t), .12)], w_, PRETO, 4) for t, l, w_ in ((-1.02, .52, .045), (1.05, .80, .032))]
    z = 12.9; b.box((0, 0, z + .3), (4.6, 4.6, .16), OC); [b.box((x, y, z + .75), (.5, .5, .9), CR, .03 if B0 else 0, 1) for x in (-2, 2) for y in (-2, 2)]; [b.sphere((x, y, z + 1.38), (.22, .22, .26), OC, 5, 7) for x in (-2, 2) for y in (-2, 2)]; TE = Mat('b5583a', .85); V = [(-1.9, -1.9, z + .38), (1.9, -1.9, z + .38), (1.9, 1.9, z + .38), (-1.9, 1.9, z + .38), (0, 0, z + 2.7)]; b.add(V, [(i, (i + 1) % 4, 4) for i in range(4)], TE); b.sphere((0, 0, z + 2.8), (.16, .16, .2), OC, 5, 7); L < 2 and (b.tube([(0, 0, z + 2.8), (0, 0, z + 4.2)], .03, PRETO, 4), b.tube([(-.4, 0, z + 3.6), (.45, 0, z + 3.6)], .025, PRETO, 4), b.add([(.45, 0, z + 3.78), (.45, 0, z + 3.42), (.75, 0, z + 3.6)], [(0, 1, 2), (2, 1, 0)], PRETO))
    P.sign(Face(b, (-1.3, -2.47, 0), (1, 0, 0), L), .1, 3.95, 2.5, 4.45, .02, 'nome'); P.light((0, -4, 3.2), 'ffe2b0', 12); return P


# ------------------------------------------------------------------ Palmares
def palhoca(P, b, L, a_, c_, ra, z0, h, abas=1.15):
    """A roof of straw with round ends over an oval: eaves a_ x c_, ridge half as long as 2 ra, seen from below as well, in layers."""
    n, m = ((9, 44), (5, 22), (3, 12))[L]; se = lambda v, e: math.copysign(abs(v) ** e, v)
    def v(t, a, k=0.): c, s = math.cos(a), math.sin(a); r = 1 - t; return (ra * t * se(c, .25 if t > .9 else .6) + a_ * r * se(c, .7) if 0 else (a_ * r + ra * t) * se(c, .72), (c_ * r + .05 * t) * se(s, .72), z0 + h * t ** .94 - k)
    A = [TAU * j / m for j in range(m)]; T = np.linspace(0, 1, n + 1)
    for k, fl in ((0, False), (.22, True)): G = np.array([[v(t, a, k) for a in A] for t in T]); b.grid(G, PALHA[0], flip=fl, closed_v=True, matfn=lambda i, j: PALHA[(i * 5 + j * 3) % 3])
    E = np.array([[v(0, a, .22) for a in A], [v(0, a) for a in A]]); b.grid(E, PALHA[1], closed_v=True)
    if L == 0:
        for i in range(n):
            for j in range(m): p, q = np.array(v(T[i] + .02, A[j])), np.array(v(T[i] + .02, A[(j + 1) % m])); o = np.array(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0)); o = o / (np.linalg.norm(o) + 1e-6); b.add([tuple(p + (0, 0, .13)), tuple(q + (0, 0, .13)), tuple((p + q) / 2 + o * .16 - (0, 0, .34 if i else .52))], [(0, 2, 1), (0, 1, 2)], PALHA[(i + j) % 3])
    b.tube([(-ra - .2, 0, z0 + h + .02), (ra + .2, 0, z0 + h + .02)], .20, PALHA[1], (8, 5, 4)[L])


def galpao(L):
    """The great open house of the memorial: straw down to a man's shoulder all round, posts of whole trunks, drums and benches, the floor beaten hard by feet."""
    P = Prefab(24, 13.4, 8.6, seed=210); b, rg = P.b, P.rg; z = .14; b.revolve([(1, -.4), (1, 0)], Mat('9a6a44', .97), (40, 22, 12)[L], 'z') if 0 else None; n = (36, 20, 12)[L]; b.add([(0, 0, z)] + [(10.4 * math.cos(a), 5.4 * math.sin(a), z) for a in np.linspace(0, TAU, n + 1)], [(0, i + 1, i + 2) for i in range(n)], Mat('9a6a44', .97)); b.grid(np.array([[(10.7 * math.cos(a), 5.7 * math.sin(a), -.4) for a in np.linspace(0, TAU, n + 1)], [(10.4 * math.cos(a), 5.4 * math.sin(a), z) for a in np.linspace(0, TAU, n + 1)]]), Mat('8a5f3e', .97)); P.solid(0, 0, -.6, 18.6, 9.2, .6 + z); palhoca(P, b, L, 11.6, 6.4, 5.2, 2.35, 5.0)
    for i in range(14): a = TAU * (i + .5) / 14; x, y = 9.7 * math.copysign(abs(math.cos(a)) ** .72, math.cos(a)), 4.9 * math.copysign(abs(math.sin(a)) ** .72, math.sin(a)); b.tube([(x, y, 0), (x + .04, y, 1.6), (x, y, 3.25)], .13, PAU, 8 if L == 0 else 4); P.solid(x, y, 0, .3, .3, 3.2)
    for x in (-4.6, 4.6): b.tube([(x, 0, 0), (x, 0, 7.2)], .19, PAU, 9 if L == 0 else 4); P.solid(x, 0, 0, .42, .42, 7)
    b.tube([(-5.2, 0, 7.0), (5.2, 0, 7.0)], .13, PAU, 6); L < 2 and [b.tube([(x, s * 5.6, 2.75), (x * .5, 0, 7.0)], .07, PAU2, 5) for x in (-8, -5, -2, 2, 5, 8) for s in (-1, 1)]
    if L < 2:
        for x, h, r in ((-1.2, 1.05, .24), (0, 1.25, .27), (1.2, .95, .22)): b.revolve([(r * .72, 0), (r * 1.08, h * .6), (r, h)], Mat('8a4f2c', .6), 14 if L == 0 else 7, 'z', (x, 2.9, z)); b.revolve([(r, h), (0, h + .02)], Mat('efe2c4', .8), 14 if L == 0 else 7, 'z', (x, 2.9, z)); L == 0 and [b.tube([(x + r * 1.06 * math.cos(t), 2.9 + r * 1.06 * math.sin(t), z + h * .58), (x + r * math.cos(t + .3), 2.9 + r * math.sin(t + .3), z + h)], .010, BR, 3) for t in np.arange(8) * TAU / 8]; P.solid(x, 2.9, 0, .5, .5, h)
        for x, y, w, a in ((-7.2, 0, 3.4, 1.571), (7.2, 0, 3.4, 1.571), (-3.4, -3.6, 3.2, 0), (3.4, -3.6, 3.2, 0)): b.box((x, y, z + .42), (w, .38, .08), PAU2, 0, 1, giro(0, 0, a)); [b.box((x + e * (w / 2 - .3) * math.cos(a), y + e * (w / 2 - .3) * math.sin(a), z + .2), (.14, .3, .4), PAU, 0, 1, giro(0, 0, a)) for e in (-1, 1)]; P.solid(x, y, 0, w, .42, z + .46, a)
        [b.revolve([(.10, 0), (.24, .14), (.28, .30), (.18, .46), (.20, .52)], Mat('a8553a', .9), 12 if L == 0 else 6, 'z', (x, y, z)) for x, y in ((-6.2, 3.2), (-5.5, 3.5), (5.9, 3.3))]
    P.light((0, 0, 3.4), 'ffce8a', 15); P.olho = [(0, -1, 1.7), (5, 0, 1.7)]; P.x['entra'] = 1; return P


def taipa(L):
    """A round house of mud and sticks under a cone of straw."""
    R_ = 3.3; P = Prefab(10, 10, 6.6, seed=211); b, rg = P.b, P.rg; n = (30, 16, 9)[L]; BA = [Mat(c, .97) for c in ('a8623c', '9c5936', 'b06c46')]; G = np.array([[(R_ * (1 + .02 * math.sin(5 * TAU * j / n + i)) * math.cos(TAU * j / n), R_ * math.sin(TAU * j / n), z) for j in range(n)] for i, z in enumerate((-.4, .5, 1.3, 2.5))]); b.grid(G, BA[0], closed_v=True, matfn=lambda i, j: BA[(i + j * 2) % 3]); palhoca(P, b, L, 4.5, 4.5, .15, 1.95, 3.6)
    L == 0 and [b.tube([(R_ * 1.015 * math.cos(a), R_ * 1.015 * math.sin(a), 0), (R_ * 1.015 * math.cos(a), R_ * 1.015 * math.sin(a), 2.3)], .045, PAU, 5) for a in np.arange(18) * TAU / 18 + .1 if abs((a + 1.571 + math.pi) % TAU - math.pi) > .3]; L == 0 and [b.tube([(R_ * 1.02 * math.cos(a), R_ * 1.02 * math.sin(a), z) for a in np.linspace(-1.571 + .3, 4.712 - .3, 25)], .03, PAU, 4, caps=False) for z in (.7, 1.4)]
    b.box((0, -R_ + .05, .95), (1.05, .5, 1.95), PRETO); L < 2 and ([b.tube([(e * .56, -R_ - .16, 0), (e * .56, -R_ - .16, 2.0)], .08, PAU, 6) for e in (-1, 1)], b.tube([(-.7, -R_ - .16, 1.98), (.7, -R_ - .16, 1.98)], .08, PAU, 6)); P.solid(0, 0, -.4, 5.6, 5.6, 3.0); P.solid(0, 0, 0, 6.6, 3.6, 2.4); P.solid(0, 0, 0, 3.6, 6.6, 2.4); P.solid(0, 0, 2.4, 5.4, 5.4, 1.2); P.solid(0, 0, 3.6, 2.8, 2.8, 1.4); return P


def atalaia(L):
    """The lookout: four trunks, a floor of poles seven metres up, a hat of straw, as on the old engraving of the captaincy."""
    P = Prefab(5.6, 5.6, 12, seed=212); b = P.b; B0 = L == 0; h = 7.0; q = lambda x, y, t: (x * (2.0 - .75 * t), y * (2.0 - .75 * t), (h + 2.7) * t - .4)
    for x in (-1, 1):
        for y in (-1, 1): b.tube([q(x, y, 0), q(x, y, .5), q(x, y, 1)], [.17, .15, .12], PAU, 8 if B0 else 4); P.solid(x * 1.7, y * 1.7, 0, .4, .4, h)
    if L < 2:
        for t in (.16, .40, .62): P1 = [q(x, y, t) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; [b.tube([P1[i], P1[(i + 1) % 4]], .07, PAU2, 5) for i in range(4)]
        [b.tube([q(x0, y0, t0), q(x1, y1, t0 + .24)], .05, PAU2, 4) for t0 in (.16, .40) for (x0, y0), (x1, y1) in (((-1, -1), (1, -1)), ((1, 1), (-1, 1)), ((1, -1), (1, 1)), ((-1, 1), (-1, -1)))]
    b.box((0, 0, h - .06), (3.4, 3.4, .16), PAU2); P.solid(0, 0, h - .14, 3.4, 3.4, .16); B0 and [b.tube([(-1.7, y, h + .05), (1.7, y, h + .05)], .06, PAU, 5) for y in np.arange(-1.6, 1.7, .2)]
    for z in (.5, 1.0): [b.tube([(x0, y0, h + z), (x1, y1, h + z)], .05, PAU, 5 if B0 else 3) for (x0, y0), (x1, y1) in (((-1.6, -1.6), (-.5, -1.6)), ((.5, -1.6), (1.6, -1.6)), ((1.6, -1.6), (1.6, 1.6)), ((1.6, 1.6), (-1.6, 1.6)), ((-1.6, 1.6), (-1.6, -1.6)))]
    for x, y, w, d in ((-1.05, -1.65, 1.2, .1), (1.05, -1.65, 1.2, .1), (0, 1.65, 3.3, .1), (-1.65, 0, .1, 3.3), (1.65, 0, .1, 3.3)): P.solid(x, y, h, w, d, 1.05)
    palhoca(P, b, L, 2.35, 2.35, .1, h + 2.1, 1.7); [b.tube([(s * .30, -2.5, -.2), (s * .30, -1.75, h + .9)], .055, PAU, 5 if B0 else 3) for s in (-1, 1)]; L < 2 and [b.tube([(-.3, -2.5 + .75 * t, -.2 + (h + 1.1) * t), (.3, -2.5 + .75 * t, -.2 + (h + 1.1) * t)], .035, PAU2, 4) for t in np.linspace(.05, .95, 20)]; return P


def palicada(L):
    """Eight metres of the palisade: trunks side by side with their ends cut to points."""
    P = Prefab(8.4, 1.2, 3.9, seed=213); b, rg = P.b, P.rg; n = 32 if L == 0 else 16 if L == 1 else 8; w = 8. / n
    for i in range(n): x = -4 + w * (i + .5); h = 2.75 + rg.uniform(-.22, .3); r = w * .56; m = PAU if i % 3 else PAU2; b.revolve([(r, -.7), (r * .94, h), (0, h + .42)], m, (7, 5, 4)[L], 'z', (x, rg.uniform(-.05, .05), 0))
    [b.tube([(-4, .16, z), (4, .16, z)], .08, PAU2, 6 if L == 0 else 3) for z in (.9, 2.1)]; P.solid(0, 0, -.5, 8, .45, 3.4); return P


def zumbi(L):
    """Zumbi dos Palmares as he stands before the airport of Maceió: plates of black steel cut to the shape of a warrior, his arms two crescents round a tall bow that goes from green to red."""
    P = Prefab(5, 2.4, 7.4, seed=214); b = P.b; k = 1 / 206.; pt = lambda Q: [((x - 480) * k, (1410 - y) * k) for x, y in Q]; AC = Mat('23262b', .5, .35)
    def chapa(Q, y0, y1, cor=None):
        V = pt(Q); a = sum(V[i][0] * V[(i + 1) % len(V)][1] - V[(i + 1) % len(V)][0] * V[i][1] for i in range(len(V))); V = V if a > 0 else V[::-1]; n = len(V); V = V if L < 2 or n < 9 else V[::2]; n = len(V); tri = _orelha(V)
        b.add([(x, y0, z) for x, z in V], tri, cor or AC); b.add([(x, y1, z) for x, z in V], [(c, b_, a_) for a_, b_, c in tri], cor or AC); b.add([(x, y0, z) for x, z in V] + [(x, y1, z) for x, z in V], [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], cor or AC)
    e = [(380, 1405), (300, 1290), (235, 1180), (180, 1050), (150, 900), (142, 760), (150, 620), (172, 510), (210, 400), (245, 330), (290, 255), (340, 190), (400, 125), (440, 95)]; d = [(430, 1400), (365, 1290), (310, 1170), (262, 1050), (225, 920), (205, 780), (200, 640), (212, 520), (235, 420), (262, 345), (300, 275), (345, 215), (400, 150), (450, 104)]; CORES = ['23262b', '26302c', '2b4334', '2f5138', '355a38', '4a6034', '6f6a30', 'a8682c', 'a84a2c', '9c3428', '2c2628', '23262b', '23262b']
    for i in range(13): chapa([e[i], e[i + 1], d[i + 1], d[i]], -.045, .045, Mat(CORES[i], .5, .3))
    chapa([(130, 200), (170, 240), (230, 275), (310, 295), (400, 308), (500, 312), (470, 355), (420, 390), (380, 392), (310, 372), (240, 335), (180, 285), (145, 232)], -.16, -.08); chapa([(62, 425), (110, 450), (190, 462), (290, 452), (390, 420), (450, 385), (520, 325), (640, 322), (600, 380), (540, 430), (470, 470), (390, 495), (280, 508), (180, 500), (110, 475), (72, 442)], .08, .16)
    chapa([(430, 497), (480, 480), (545, 442), (585, 405), (570, 470), (520, 520), (470, 560), (415, 575)], -.04, .04); chapa([(412, 588), (480, 567), (540, 527), (572, 490), (570, 590), (530, 630), (480, 665), (430, 688), (352, 692), (395, 610)], -.07, .01); chapa([(370, 705), (440, 698), (500, 668), (555, 620), (590, 690), (600, 780), (590, 870), (562, 960), (572, 1100), (595, 1250), (603, 1415), (440, 1415), (445, 1250), (438, 1080), (430, 960), (410, 850), (385, 760)], -.03, .05)
    chapa([(425, 302), (430, 255), (395, 245), (390, 205), (412, 190), (388, 165), (400, 120), (418, 118), (440, 92), (450, 100), (465, 70), (470, 98), (482, 92), (490, 116), (502, 122), (490, 145), (470, 185), (490, 190), (510, 220), (495, 242), (470, 265), (480, 306)], -.05, .03); b.box((0, 0, -.08), (3.2, 1.6, .3), CO, .03 if L == 0 else 0, 1); b.box((1.5, -1.1, .22), (1.1, .5, .4), CO, .02 if L == 0 else 0, 1); P.sign(Face(b, (.98, -1.36, 0), (1, 0, 0), L), .02, .06, 1.02, .38, .01, 'nome'); P.solid(-.2, 0, 0, 1.6, .4, 5.6); P.solid(0, 0, -.2, 3.2, 1.6, .28); P.light((0, -2.4, .4), 'fff4d8', 14); return P
def _orelha(V):
    """Triangles of a simple polygon that runs counter-clockwise (ear clipping)."""
    I = list(range(len(V))); T = []; cr = lambda a, b_, c: (V[b_][0] - V[a][0]) * (V[c][1] - V[a][1]) - (V[b_][1] - V[a][1]) * (V[c][0] - V[a][0])
    while len(I) > 3:
        for q in range(len(I)):
            a, b_, c = I[q - 1], I[q], I[(q + 1) % len(I)]
            if cr(a, b_, c) > 1e-9 and not any(p not in (a, b_, c) and cr(a, b_, p) >= -1e-12 and cr(b_, c, p) >= -1e-12 and cr(c, a, p) >= -1e-12 for p in I): T.append((a, b_, c)); I.pop(q); break
        else: break
    return T + [tuple(I[:3])]


# ------------------------------------------------------------------ the beach
def falesia(L, k):
    """A stretch of the coloured cliffs: white, pink, orange and red clay in beds that wander, cut by the rain into gullies, coconut grass on the rim."""
    W, H = ((34., 15.), (24., 13.))[k]; P = Prefab(W + 2, 15, H + 2.5, seed=215 + k); b, rg = P.b, P.rg; n, m = ((44, 120), (18, 44), (6, 14))[L]; q = rg.uniform(0, 6.28, 10)
    def fundo(u, t): x = u * W / 2; g = 1.5 * np.abs(np.sin(x * .52 + q[0] + .5 * np.sin(3 * t + q[5]))) + .8 * np.abs(np.sin(x * 1.31 + q[1])) + .35 * np.sin(x * 2.9 + q[2] + 5 * t); pe = 5.4 * (1 - t) ** 1.7; lado = 1 - np.abs(u) ** 7; return (2.2 + pe + g * (.35 + .65 * (1 - t)) + 1.1 * np.sin(x * .19 + q[3])) * lado - 1.2 * (1 - lado)
    U, T = np.meshgrid(np.linspace(-1, 1, m + 1), np.linspace(0, 1, n + 1)); X = np.stack([U * W / 2, -fundo(U, T), -1.5 + (H + 1.5) * T + .5 * np.sin(U * 7 + q[4]) * Fe.step(.9, 1., T)], -1); e = .004; A = (fundo(U + e, T) - fundo(U - e, T)) / (e * W); B = (fundo(U, T + e) - fundo(U, T - e)) / (2 * e * (H + 1.5)); N = np.stack([-A, -np.ones_like(A), -B], -1); N /= np.linalg.norm(N, axis=2)[..., None]
    x = U * W / 2; g = np.abs(np.sin(x * .52 + q[0] + .5 * np.sin(3 * T + q[5]))) * .6 + np.abs(np.sin(x * 1.31 + q[1])) * .4; ru = .5 * np.sin(x * 5.1 + 9 * T + q[8]) + .5 * np.sin(x * 11.7 - 6 * T + q[9]); t = np.clip(T + .05 * np.sin(x * .31 + q[6]) + .025 * np.sin(x * .9 + q[7]) + .010 * ru, 0, 1); FX = [(0, '8f3a2c'), (.12, 'a8472e'), (.23, 'c05c34'), (.31, 'e9c89a'), (.35, 'b9788a'), (.42, 'd9a0a0'), (.47, 'f0e4cf'), (.52, 'd37a40'), (.63, 'dd9a5a'), (.72, 'f0e4cf'), (.80, 'e6b9ae'), (.88, 'd08a7c'), (.95, 'a8574a')]; C = np.tile(np.array(hexc(FX[0][1])), (*t.shape, 1))
    for a, c in FX[1:]: w = Fe.step(a - .012, a + .012, t)[..., None]; C = C * (1 - w) + np.array(hexc(c)) * w
    esc = Fe.step(.2, .95, .5 + .5 * np.sin(x * 7.3 + 1.4 * np.sin(4 * T) + q[2])) * Fe.step(1., .4, T) * .16; C = C * (1 - esc)[..., None]; ao = np.clip((.52 + .48 * g) * (.80 + .20 * T), .3, 1); K = len(C.reshape(-1, 3)); I = np.arange(K).reshape(n + 1, m + 1); a, b1, c, d = I[:-1, :-1].ravel(), I[:-1, 1:].ravel(), I[1:, 1:].ravel(), I[1:, :-1].ravel(); F = np.r_[np.c_[a, b1, c], np.c_[a, c, d]]
    P.cards = Baked(X.reshape(-1, 3), N.reshape(-1, 3), np.c_[C.reshape(-1, 3), ao.ravel()], np.c_[np.full(K, .96), np.zeros(K), np.full(K, KIND['generic'] / 255), np.zeros(K)], F.ravel().astype(np.uint32)); T_ = X[-1][::(2, 1, 1)[L]]; b.grid(np.array([[tuple(v) for v in T_], [(v[0], 2.6, v[2] + .1) for v in T_]]), GRAMA, flip=True); L < 2 and [b.sphere((v[0] + rg.uniform(-.4, .4), v[1] + .25, v[2] + .12), (rg.uniform(.5, .95), .5, .34), Mat(('5f7a34', '6f8a3c', '4f6a2c')[i % 3], .95), 4, 6) for i, v in enumerate(T_[1:-1:2 if L == 0 else 3])]
    for u in np.arange(-W / 2 + 2, W / 2 - 1, 3.4): d = float(fundo(u / (W / 2), .15)); P.solid(u, -d / 2 + 1, -1.5, 3.4, d + 1.4, H * .42); d2 = float(fundo(u / (W / 2), .7)); P.solid(u, -d2 / 2 + 1, 0, 3.4, d2 + 1.6, H - .3)
    return P


def gogo(L):
    """Gogó da Ema, the coconut palm with a neck like an emu's that was the emblem of Maceió until the sea took it in 1955. A new one, with its plate."""
    K = [(0, 0, -.4), (0, 0, .9), (.25, 0, 1.9), (1.05, 0, 2.62), (2.05, 0, 2.62), (2.75, 0, 2.70), (3.15, 0, 3.4), (3.20, 0, 4.7), (3.05, 0, 6.3), (3.15, 0, 7.9), (3.2, 0, 8.6)]
    def tr(k): P_ = np.array(catmull(K, 6)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P_, axis=0), axis=1))]; return np.c_[[np.interp(np.linspace(0, s[-1], k), s, P_[:, i]) for i in range(3)]].T
    P = flora.palm(L, 8.6, 0, seed=217, n=23, fl=3.9, fat=.21, trilho=tr); b = P.b; b.revolve([(1.7, -.2), (1.7, .22), (1.45, .24), (1.45, .12), (0, .16)], CAL, (22, 12, 7)[L], 'z'); b.box((-1.9, -1.6, .55), (1.5, .30, 1.1), CO, .04 if L == 0 else 0, 1, giro(-.18, 0, 0)); P.sign(Face(b, (-2.6, -1.80, 0), (1, 0, 0), L), .05, .34, 1.35, .94, .02, 'nome'); P.solid(0, 0, 0, .7, .7, 2.6); P.solid(3.1, 0, 2.6, .6, .6, 5); P.solid(-1.9, -1.6, 0, 1.5, .4, 1.1); return P


def cadeira_g(L):
    """A beach chair for somebody twelve metres tall, with a step for everybody else."""
    P = Prefab(5.4, 5.6, 6.2, seed=218); b = P.b; e = .05 if L == 0 else 0; AZ = Mat('1f9ac0', .6); AM = Mat('f4c430', .6); [b.box((x, y, .9), (.34, .34, 1.8), AZ, e, 1) for x in (-1.95, 1.95) for y in (-1.5, 1.4)]
    for i in range(6): b.box((0, -1.6 + .62 * i, 1.86 - .03 * i), (3.6, .54, .16), AM if i % 2 else BR, e, 1)
    R_ = giro(.26, 0, 0)
    for i in range(7): x = -1.62 + .54 * i; h = 3.4 + .5 * (1 - (abs(i - 3) / 3) ** 2); c = np.array((x, 2.35, 1.7 + h / 2 * .97)); b.box(c, (.48, .14, h), AM if i % 2 else BR, e, 1, giro(-.26, 0, 0))
    b.box((0, 2.42, 2.7), (3.9, .2, .3), AZ, e, 1); b.box((0, 2.95, 4.5), (3.7, .2, .3), AZ, e, 1); [b.box((s * 2.1, -.1, 3.0), (.62, 3.7, .16), AZ, e, 1) for s in (-1, 1)]; [b.box((s * 2.1, -1.6, 2.4), (.26, .26, 1.2), AZ, e, 1) for s in (-1, 1)]
    for k in range(3): b.box((0, -2.1 - .5 * k, .72 - .24 * k + .24), (1.6, .5, 1.44 - .48 * k), CAL, e, 1); P.solid(0, -2.1 - .5 * k, 0, 1.6, .5, 1.68 - .48 * k)
    P.solid(0, 0, 1.7, 3.8, 3.6, .24); P.solid(0, 2.7, 1.8, 3.8, .7, 3.6); [P.solid(s * 2.1, 0, 0, .5, 3.6, 3.1) for s in (-1, 1)]; return P


def letreiro(L):
    """The name everybody is photographed with, one colour a letter."""
    P = Prefab(13.6, 2, 2.9, seed=219); b = P.b; T_ = 'CORAIS'; b.box((0, .1, .14), (13.0, 1.5, .5), CAL, .04 if L == 0 else 0, 1); P.solid(0, .1, -.1, 13.0, 1.5, .5); F = Face(b, (0, -.30, 0), (1, 0, 0), L); x = -5.25
    for i, c in enumerate(T_): w = 1.0 if c == 'I' else 2.15; relevo(b, c, 'bungee', F, x + w / 2, 1.38, 2.0, FESTA[(0, 5, 1, 3, 2, 4)[i]], BR, 0 if L < 2 else .0, .5 if L < 2 else .001, w * .96, res=(3, 1, 0)[L]); b.box((x + w / 2, .02, 1.36), (w * .5, .06, 1.7), BR) if L == 0 and 0 else None; P.solid(x + w / 2, -.05, .3, w * .9, .5, 2.1); x += w + .13
    P.light((0, -2.6, .5), 'fff4d8', 16); return P


def renda(L):
    """Filé, the lace of the lagoon, hung out for sale: nets filled with diamonds, stars and flowers in every colour there is."""
    P = Prefab(4.6, 1.8, 2.7, seed=220); b, rg = P.b, P.rg; [b.tube([(x, 0, 0), (x, 0, 2.45)], .05, PAU, 6 if L == 0 else 4) for x in (-2.1, 0, 2.1)]; b.tube([(-2.2, 0, 2.4), (2.2, 0, 2.4)], .045, PAU, 6 if L == 0 else 4); C = [Mat(c, .9) for c in ('e23a3a', 'f59a1c', 'f7d11e', '2fa65a', '1f8fd0', '6a4ac0', 'e84a9a', 'f4f1ea', '14b5b0')]
    for s, x0 in ((0, -2.0), (1, .1)):
        n = (12, 6, 3)[L]; u = 1.9 / n; pal = [C[i] for i in rg.permutation(9)[:6]]
        for i in range(n):
            for j in range(n): d = max(abs(i - (n - 1) / 2), abs(j - (n - 1) / 2)); e = abs(i - (n - 1) / 2) + abs(j - (n - 1) / 2); m = pal[int(d + (e % 2) * 2 + s) % 6]; x, z = x0 + u * i, 2.32 - u * (j + 1); y = -.03 - .05 * math.sin((x + z) * 2.2); g = u * .06; V = [(x + g, y, z + u / 2), (x + u / 2, y, z + g), (x + u - g, y, z + u / 2), (x + u / 2, y, z + u - g)] if (i + j) % 2 else [(x + g, y, z + g), (x + u - g, y, z + g), (x + u - g, y, z + u - g), (x + g, y, z + u - g)]; b.add(V, [(0, 1, 2, 3), (3, 2, 1, 0)], m)
        L == 0 and [b.tube([(x0 + 1.9 * t, -.03, 2.32 - 1.9), (x0 + 1.9 * t + .02, -.05, 2.32 - 2.12)], .012, pal[int(t * 30) % 6], 3) for t in np.linspace(.02, .98, 22)]
    b.box((0, -.55, .42), (3.6, .6, .08), PAU2); [b.box((x, -.55, .2), (.1, .5, .4), PAU) for x in (-1.6, 1.6)]; L < 2 and [b.box((-1.4 + .56 * i, -.55, .50 + .02 * (i % 2)), (.46, .42, .10), C[(i * 4) % 9], .02 if L == 0 else 0, 1) for i in range(6)]; P.solid(0, -.3, 0, 4.3, 1.0, 1.0); P.solid(0, 0, 0, 4.3, .2, 2.4); return P


def chapeu(L):
    """The hat of the master of the Guerreiro: a church with two towers, covered with little mirrors, beads and ribbons. It sits on the crown of a head."""
    P = Prefab(.5, .5, 1.3, seed=221); b = P.b; VMH = Mat('c8242c', .6); AZH = Mat('2450b0', .6); DO = Mat('e0b040', .35, .7); ES = Mat('dfe8ee', .08, .9); B0 = L == 0; b.revolve([(.118, -.055), (.128, .02), (.128, .05), (0, .06)], VMH, (18, 10, 6)[L], 'z'); b.box((0, 0, .13), (.24, .19, .18), VMH, .006 if B0 else 0, 1); b.add([(-.12, -.095, .22), (.12, -.095, .22), (0, -.095, .33), (-.12, .095, .22), (.12, .095, .22), (0, .095, .33)], [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2)], AZH)
    for s in (-1, 1): b.box((s * .145, -.055, .19), (.075, .075, .34), AZH, .005 if B0 else 0, 1); b.revolve([(.052, .36), (0, .50)], DO, (8, 6, 4)[L], 'z', (s * .145, -.055, 0)); B0 and b.sphere((s * .145, -.055, .505), (.012, .012, .012), DO, 4, 5)
    b.box((0, -.07, .39), (.012, .012, .13), DO); b.box((0, -.07, .405), (.06, .012, .012), DO)
    if L < 2: [b.add([(x + r * math.cos(t), y, z + r * math.sin(t)) for t in np.arange(8) * TAU / 8], [tuple(range(8))], ES) for x, y, z, r in ((0, -.0965, .15, .040), (-.075, -.0965, .10, .022), (.075, -.0965, .10, .022), (-.075, -.0965, .19, .022), (.075, -.0965, .19, .022), (-.145, -.0945, .14, .024), (.145, -.0945, .14, .024), (-.145, -.0945, .25, .024), (.145, -.0945, .25, .024), (0, -.0965, .26, .024))]; b.tube([(.13 * math.cos(t), .13 * math.sin(t), .045) for t in np.linspace(0, TAU, 17)], .010, DO, 4, caps=False)
    for i in range((13, 7, 4)[L]): a = .35 + (math.pi - .7) * i / (12, 6, 3)[L]; x, y = .13 * math.cos(a), .13 * math.sin(a); w = .019 if L == 0 else .034; t = np.array((-math.sin(a), math.cos(a))) * w; z = [.0, -.18, -.36, -.52 - .04 * (i % 3)]; o = [1.0, 1.22, 1.30, 1.42]; G = np.array([[(x * o_ - t[0], y * o_ - t[1], z_), (x * o_ + t[0], y * o_ + t[1], z_)] for z_, o_ in zip(z, o)]); b.grid(G, FESTA[i % 7]); b.grid(G, FESTA[i % 7], flip=True)
    return P


def placa(L):
    P = Prefab(8.6, 1.6, 4.2, seed=222); b = P.b; e = .06 if L == 0 else 0; [b.tube([(x, 0, -.3), (x + .05, 0, 1.8), (x, 0, 3.7)], .17, PAU, 8 if L == 0 else 4) for x in (-3.6, 3.6)]; b.box((0, 0, 2.35), (7.0, .22, 1.9), Mat('1f7fa8', .7), e, 1); P.sign(Face(b, (-3.5, -.11, 0), (1, 0, 0), L), .15, 1.52, 6.85, 3.18, .02, 'nome'); [b.sphere((x + dx, -.05, 3.75 + dz), (.16, .16, .18), Mat('6f8a3c', .7), 6, 8) for x in (-3.6, 3.6) for dx, dz in ((0, .1), (.22, -.02), (-.2, 0))] if L < 2 else None; [P.solid(x, 0, 0, .4, .4, 3.7) for x in (-3.6, 3.6)]; P.solid(0, 0, 1.4, 7, .24, 1.9); P.light((0, -1.4, 3), 'ffe2b0', 7); return P


REG = dict(farol_pv=farol, recif_a=lambda L: recife(L, 0), recif_b=lambda L: recife(L, 1), jang_al=jangada, misa_al=misa, liber_m=liberdade_m, relog_al=relogio, galp_al=galpao, taipa_al=taipa, atal_al=atalaia, pali_al=palicada, zumbi_al=zumbi, fales_a=lambda L: falesia(L, 0), fales_b=lambda L: falesia(L, 1), gogo_al=gogo, cadei_g=cadeira_g, letr_al=letreiro, renda_al=renda, chap_gu=chapeu, placa_al=placa)
if __name__ == '__main__': arch.run(REG, ('gogo_al',))
