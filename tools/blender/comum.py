"""What several cities of the interior share: highway gantry, the board of endless works, bus station, bandstand, stone cross, and the maker of statues."""
from builds import *
from builds import CORN, BAND

GRN = Mat('0b6b3a', .5); BRONZE = Mat('4f5a48', .42, .7); BRONZE2 = Mat('6a4a2a', .38, .8); GRAN = Mat('a39b90', .85); GRAND = Mat('7d766d', .9); AGUA = Mat('4d98a8', .05); BRASS = Mat('b98b35', .3, 1.); BLACK = Mat('1b1c1e', .45, .4); REDP = Mat('8f1f1b', .4)
HERE = os.path.dirname(os.path.abspath(__file__))


def estatua(b, nome, at, h, m=BRONZE, yaw=0., L=0):
    """A person of the game cast in metal or stone (tools/estatua.ts writes the mesh). at: under the feet, h: height."""
    q = os.path.join(HERE, '..', '..', 'assets-src', 'estatuas', nome + ('.bin' if L == 0 else '.2.bin')); d = open(q, 'rb').read(); n, t = np.frombuffer(d, '<u4', 2); P = np.frombuffer(d, '<f4', n * 3, 8).reshape(-1, 3).astype(float); I = np.frombuffer(d, '<u4', t * 3, 8 + n * 12).reshape(-1, 3); P[:, 2] -= P[:, 2].min(); P *= h / P[:, 2].max(); c, s = math.cos(yaw), math.sin(yaw); V = np.c_[P[:, 0] * c - P[:, 1] * s, P[:, 0] * s + P[:, 1] * c, P[:, 2]] + np.asarray(at, float)
    # the skin is cut along colour borders: joined again so that the metal looks poured
    key, inv = np.unique(np.round(V, 4), axis=0, return_inverse=True); inv = inv.reshape(-1); F = inv[I]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; b.add([tuple(v) for v in key], [tuple(int(k) for k in f) for f in F], m)


def degraus(b, r, n, h, m=GRAN, poly=4, rot=math.pi / 4, z=0., x=0., y=0., t=.32):
    """Steps all around a base: n steps of height h; returns the top."""
    for i in range(n): R_ = r - i * t; b.extrude([(x + R_ * math.cos(rot + 2 * math.pi * k / poly), y + R_ * math.sin(rot + 2 * math.pi * k / poly)) for k in range(poly)], z + i * h, z + (i + 1) * h, m)
    return z + n * h


def portico_br(L):
    """Green gantry over a two-lane road: two boards, lamps, posts with their guard rail."""
    P = Prefab(17.4, 1.2, 9.2); b = P.b; X = 8.2
    for s in (-1, 1):
        b.box((s * X, 0, .35), (1.3, 1.1, .7), CONC, .05, 1); b.tube([(s * X, 0, .6), (s * X, 0, 8.6)], .19, METAL, 12 if L == 0 else 6); P.solid(s * X, 0, 0, .7, .7, 8.8)
        if L < 2: b.box((s * (X - .1), -.62, .62), (2.6, .06, .32), METAL, .02, 1); [b.box((s * (X - .1) + e, -.55, .4), (.1, .1, .8), METAL) for e in (-1., 1.)]
    zz = (6.1, 7.4)
    for z in zz: [b.tube([(-X, y, z), (X, y, z)], .07, METAL, 8 if L == 0 else 4, caps=False) for y in (-.3, .3)]
    if L < 2:
        n = 14 if L == 0 else 7
        for i in range(n):
            x0, x1 = -X + 2 * X * i / n, -X + 2 * X * (i + 1) / n
            for y in (-.3, .3): b.tube([(x0, y, zz[i % 2]), (x1, y, zz[1 - i % 2])], .035, METAL, 5, caps=False)
            b.tube([(x0, -.3, zz[0]), (x0, .3, zz[0])], .03, METAL, 4, caps=False); b.tube([(x0, -.3, zz[1]), (x0, .3, zz[1])], .03, METAL, 4, caps=False)
    for x0, x1, k in ((-7.3, -.5, 'br1'), (.5, 7.3, 'br2')):
        F = Face(b, (x0, -.42, 5.55), (1, 0, 0), L); w = x1 - x0; F.box(0, 0, w, 2.9, 0, .09, GRN); b.add([F.p(0, 0, -.02), F.p(w, 0, -.02), F.p(w, 2.9, -.02), F.p(0, 2.9, -.02)], [(3, 2, 1, 0)], METAL); P.sign(F, .02, .02, w - .02, 2.88, .10, k)
        if L == 0:
            for x in (w * .25, w * .75): b.tube([F.p(x, .1, .05), F.p(x, -.25, .5), F.p(x, -.2, 1.0)], .025, METAL, 6); F.box(x - .35, -.28, x + .35, -.14, .85, 1.12, METAL)
    return P


def placa_obra(L):
    """Board of the works, on two posts."""
    P = Prefab(5.2, .5, 4.6); b = P.b; F = Face(b, (-2.4, -.06, 1.7), (1, 0, 0), L)
    for x in (-1.8, 1.8): b.box((x, .06, 2.1), (.12, .12, 4.2), WOOD); P.solid(x, .06, 0, .2, .2, 4.4)
    F.box(0, 0, 4.8, 2.8, 0, .05, WHITE); b.add([F.p(0, 0, 0), F.p(4.8, 0, 0), F.p(4.8, 2.8, 0), F.p(0, 2.8, 0)], [(3, 2, 1, 0)], WOODL); P.sign(F, .03, .03, 4.77, 2.77, .055, 'obra')
    if L == 0: [b.tube([(x, .1, 3.3), (x, 1.7, .05)], .045, WOOD, 6) for x in (-1.8, 1.8)]
    return P


def rodov(L):
    """Bus station of the seventies: folded concrete roof on Y columns over three bays, a glazed hall behind, ticket windows and benches."""
    P = Prefab(32, 19, 7.6, seed=5); b, rg = P.b, P.rg; w = 30.; T1 = Mat('1f6f78', .5); y1 = 8.6
    F, Rr, Bk, Lf = faces(b, w, 8, 0, y1 - 4); n = 6; ho = [(w * i / n + .35, .05 if i in (1, 4) else .95, w * (i + 1) / n - .35, 3.3, 0) for i in range(n)]
    F.wall(0, 0, w, 4.4, ho, WALL, L, .2); [F.glaze(a, z0, c, z1, rg, L, .16, 3, 1, ALU, .06, ty='saguao' if i in (1, 4) else 'loja') for i, (a, z0, c, z1, _) in enumerate(ho)]; F.box(0, 0, w, .9, 0, .04, T1) if L else [F.box(w * i / n - .3, 0, w * i / n + .3 if i < n else w, .9, 0, .04, T1) for i in range(1, n)]
    for Q in (Rr, Bk, Lf):
        H, g = rows(Q, .8, Q.L - .8, round(Q.L / 3.4), 0, 1, 4.4, 1.6, .7, 2.6, rg, L, fm=ALU, sl=None); Q.wall(0, 0, Q.L, 4.4, H, WALL, L, .12); g(); Q.box(0, 0, Q.L, .9, 0, .03, T1)
    flat_roof(b, w, 8, 4.4, rg, L, 0, y1 - 4, par=.5, clutter=0)
    # butterfly roof: folds that drain into the columns
    m = 5; dw = 32 / m
    for i in range(m):
        x0 = -16 + i * dw; xm = x0 + dw / 2; V = [(x0, -9.4, 6.9), (xm, -9.4, 5.7), (x0 + dw, -9.4, 6.9), (x0, 2.6, 6.9), (xm, 2.6, 5.7), (x0 + dw, 2.6, 6.9)]; up = [(p[0], p[1], p[2] + .16) for p in V]
        b.add(V + up, [(0, 3, 4, 1), (1, 4, 5, 2), (6, 7, 10, 9), (7, 8, 11, 10), (0, 1, 7, 6), (1, 2, 8, 7), (4, 3, 9, 10), (5, 4, 10, 11)] + ([(3, 0, 6, 9)] if i == 0 else []) + ([(2, 5, 11, 8)] if i == m - 1 else []), OFFW)
        for y in (-6.2, .6):
            b.box((xm, y, .3), (.9, .9, .6), CONC, .04, 1) if L == 0 else None; b.tube([(xm, y, 0), (xm, y, 3.6)], .24, OFFW, 10 if L == 0 else 5); P.solid(xm, y, 0, .6, .6, 5)
            for s in (-1, 1): b.tube([(xm, y, 3.4), (xm + s * 1.9, y, 6.15)], [.22, .12], OFFW, 8 if L == 0 else 4, caps=False)
    b.box((0, -3.2, .09), (31, 12, .18), SLAB, .02, 1); P.solid(0, -3.2, 0, 31, 12, .18)
    if L == 0:
        for i in range(m + 1): b.box((-16 + i * dw, -8.6, .19), (.14, 1.6, .03), Mat('e0b72c', .7))
        for x in (-11.5, -6, 6, 11.5):
            for s in (-1, 1): b.box((x, -.9 + s * .28, .62), (3.4, .46, .06), Mat('d9622b', .45), .02, 1); b.box((x, -.9 + s * .06, .95), (3.4, .05, .5), Mat('d9622b', .45), .02, 1)
            [b.box((x + e, -.9, .38), (.07, .8, .42), IRON) for e in (-1.4, 0, 1.4)]; P.solid(x, -.9, 0, 3.4, 1., 1.1)
        for x in (-9, 0, 9): P.light((x, -3.4, 5.4), 'e8f0ff', 11)
    P.sign(F, 9, 3.45, 21, 4.25, .06, 'rodov'); P.sign(Face(b, (-16, -9.42, 6.0), (1, 0, 0)), 9, .08, 23, .92, .02, 'rodov'); Face(b, (-16, -9.4, 5.95), (1, 0, 0)).box(8.6, 0, 23.4, 1.0, -.12, .015, T1); P.solid(0, y1 - 4, 0, w, 8, 5); return P


def coreto(L):
    """Eight-sided bandstand with an iron roof."""
    P = Prefab(9, 9, 8.2); b = P.b; n = 8; pt = lambda r, z: [(r * math.cos((k + .5) * math.pi / 4), r * math.sin((k + .5) * math.pi / 4), z) for k in range(n)]; IR = Mat('2f5d50', .5, .3); b.extrude([p[:2] for p in pt(3.9, 0)], 0, 1.05, GRAN); b.extrude([p[:2] for p in pt(4.1, 0)], 1.05, 1.2, WHITE)
    P.solid(0, 0, 0, 5.6, 7.2, 1.2); P.solid(0, 0, 0, 7.2, 5.6, 1.2); stairs(b, (0, -5.6, 0), (0, -3.7, 1.2), 1.9, GRAN); P.solid(0, -4.0, 0, 1.9, .6, 1.0); P.solid(0, -4.6, 0, 1.9, .6, .65); P.solid(0, -5.2, 0, 1.9, .6, .3)
    A = pt(3.7, 1.2)
    for k, p in enumerate(A):
        b.tube([p, (p[0], p[1], 4.4)], [.075, .055], IR, 8 if L == 0 else 4); q = A[(k + 1) % n]; mid = (np.array(p) + q) / 2; e = np.array(q) - p; e /= np.linalg.norm(e)
        if L < 2 and abs(mid[0]) + 0 > .5 or (L < 2 and mid[1] > 0): [b.tube([np.array(p) + (0, 0, z), np.array(q) + (0, 0, z)], .03, IR, 5, caps=False) for z in (.12, .95)]; [b.tube([np.array(p) + e * t * 2.83 + (0, 0, .12), np.array(p) + e * t * 2.83 + (0, 0, .95)], .016, IR, 4, caps=False) for t in np.linspace(.08, .92, 13 if L == 0 else 5)]
        if L == 0: # iron lace under the eaves
            for s, o in ((1, p), (-1, q)): c = np.array(o) + (0, 0, 3.2); b.tube([c, c + e * s * .25 + (0, 0, -.35), c + e * s * .75 + (0, 0, -.1), c + e * s * 1.1 + (0, 0, .0)], .02, IR, 5, caps=False)
    b.revolve([(4.5, 4.35), (4.3, 4.5), (3.1, 5.3), (1.5, 6.1), (1.15, 6.5), (1.15, 6.95), (1.3, 7.0), (.5, 7.5), (.1, 7.8), (.07, 8.4), (0, 8.4)], Mat('8a3b2a', .55, .2), 8, 'z', (0, 0, 0)); b.revolve([(0, 4.36), (4.5, 4.35)], WOODL, 8, 'z', (0, 0, 0), flip=False); P.light((0, 0, 4.0), 'ffd9a0', 9); return P


def cruzeiro(L):
    """Stone cross on its steps."""
    P = Prefab(4.4, 4.4, 7.4); b = P.b; z = degraus(b, 3.0, 3, .32, GRAN); b.box((0, 0, z + .55), (1.15, 1.15, 1.1), GRAN, .05, 1); b.box((0, 0, z + 1.18), (1.4, 1.4, .16), GRAND, .03, 1); b.box((0, 0, z + 3.7), (.36, .30, 5.0), GRAND, .04, 1); b.box((0, 0, z + 4.75), (2.5, .28, .36), GRAND, .04, 1); P.solid(0, 0, 0, 3.6, 3.6, .7); P.solid(0, 0, 0, 1.3, 1.3, 7)
    if L == 0: [b.box((x, 0, h), (.5, .36, .5), GRAN, .06, 1) for x, h in ((-1.25, z + 4.75), (1.25, z + 4.75), (0, z + 6.2))]; b.box((0, -.6, z + .55), (.6, .04, .6), GRAND)
    return P


# old houses that only the cities of the interior have: tiled roofs on wide fronts, and the ones of a single storey
REG = dict(sob_g=lambda L: sobrado(L, 9.4, 2, 7, 'tile', 'long'), sob_h=lambda L: sobrado(L, 12.2, 2, 8, 'tile', 'each', .5), sob_i=lambda L: sobrado(L, 7.6, 1, 9, 'tile', 'none', .4), sob_j=lambda L: sobrado(L, 10.6, 1, 10, 'tile', 'none', .0),
    portico_br=portico_br, placa_obra=placa_obra, rodov=rodov, coreto=coreto, cruzeiro=cruzeiro)
if __name__ == '__main__': run(REG)
