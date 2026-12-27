"""Candangopolis, the planned capital: parliament on its white slab with a dome and a bowl, crown-shaped cathedral with stained glass, ministries in a row, television tower, palace of sail columns, museum dome, blocks of flats on stilts with tiled ends, two bronze pioneers."""
from comum import *
from mato import PLANTAS

W_ = Mat('f4f2ec', .55); W2 = Mat('dedbd2', .7); MARB = Mat('e9e6de', .25); DK = Mat('23282b', .4); GRAM = Mat('5a7d33', .95); AZ1, AZ2, AZ3 = Mat('1f4fa0', .25), Mat('f2f1ea', .25), Mat('6fa3d8', .25); CONCR = Mat('b5b0a5', .85)


def cupula(b, r, h, m, c, n, inv=False, borda=.6, k=9):
    """Shallow dome, or the same upside down as a bowl with a thick rim."""
    p = [(r * math.cos(t), h * math.sin(t)) for t in np.linspace(0, math.pi / 2, k)]
    if not inv: b.revolve([(r, -.3)] + p[:-1] + [(0, h)], m, n, 'z', c)
    else: b.revolve([(0, 0)] + [(q, h - z) for q, z in p[::-1][1:]] + [(r + .05, h + borda), (r - .7, h + borda)] + [(q * .94, h + borda - z * .8) for q, z in p[1:-1]] + [(0, borda + h * .2 + .2)], m, n, 'z', c)


def congresso(L):
    """The house of the two plates."""
    P = Prefab(124, 66, 19, seed=2); b, rg = P.b, P.rg; w, d, h = 116., 44., 8.4; y = 6.; n = 48 if L == 0 else 24 if L == 1 else 12
    b.box((0, y, h - .55), (w, d, 1.1), W_, .06, 1); b.box((0, y, h + .02), (w - .8, d - .8, .06), MARB); q = faces(b, w - 9, d - 9, 0, y, 0)
    for Q in q:
        m = int(Q.L / 6); Q.rect(0, 0, Q.L, .3, DK); Q.glass(0, .3, Q.L, h - 1.1, 0, GLT, 'saguao', min(31, 4 * m), 0, 3)
        if L < 2: [Q.box(Q.L * i / m - .05, .3, Q.L * i / m + .05, h - 1.1, 0, .12, DK, ('top', 'bottom')) for i in range(0, m + 1, 1 if L == 0 else 3)]
    for x in np.linspace(-w / 2 + 3, w / 2 - 3, 13):
        for yy in (y - d / 2 + 2, y + d / 2 - 2): b.box((x, yy, (h - 1.1) / 2), (.5, 1.1, h - 1.1), W_, .08, 1); P.solid(x, yy, 0, .5, 1.1, h - 1)
    P.solid(0, y, 0, w - 9, d - 9, h - 1); P.solid(0, y, h - 1.1, w, d, 1.13)
    # ramp up to the roof
    y0 = y - d / 2; b.add([(-7, y0 - 22, .0), (7, y0 - 22, .0), (7, y0 + .3, h), (-7, y0 + .3, h), (-7, y0 - 22, -.5), (7, y0 - 22, -.5), (7, y0 + .3, h - .7), (-7, y0 + .3, h - .7)], [(0, 1, 2, 3), (7, 6, 5, 4), (4, 0, 3, 7), (1, 5, 6, 2), (4, 5, 1, 0)], MARB); m = 24
    for i in range(m): P.solid(0, y0 - 22 + (i + .5) * 22.3 / m, 0, 14, 22.3 / m, (i + .75) * h / m)
    if L < 2:
        for s in (-1, 1): b.tube([(s * 6.8, y0 - 21.5, 1.0), (s * 6.8, y0 + .3, h + .95)], .04, METAL, 6); [b.tube([(s * 6.8, y0 - 22 + t * 22.3, t * h), (s * 6.8, y0 - 22 + t * 22.3, t * h + 1.)], .03, METAL, 4, caps=False) for t in np.linspace(.03, .97, 16 if L == 0 else 6)]
    c1, c2 = (-31, y + 1, h), (30, y + 1, h); cupula(b, 13.5, 6.8, W_, c1, n); cupula(b, 19., 7.6, W_, c2, n, True)
    for c, pf in ((c1, [(13.5 * math.cos(t), 6.8 * math.sin(t)) for t in np.linspace(0, math.pi / 2, 7)]), (c2, [(19. * math.cos(t), 7.6 * (1 - math.sin(t))) for t in np.linspace(0, math.pi / 2, 7)] + [(19.05, 8.2)])): P.casco([(c[0] + q * math.cos(a), c[1] + q * math.sin(a), h + z) for q, z in pf for a in (np.arange(20) * 2 * math.pi / 20 if q > .01 else (0,))])
    if L == 0:
        for s in range(0, 11): b.box((-w / 2 + 6 + s * (w - 12) / 10, y0 + .4, h + .12), (.5, .5, .16), LAMP); P.light((-w / 2 + 6 + s * (w - 12) / 10, y0 + 1, h + .8), 'fff2d8', 9) if s % 3 == 0 else None
    P.light((0, y0 - 2, 5), 'fff2d8', 16); return P


VIT = [Mat(c, .12, 0, 'lamp', .8) for c in ('1e5fae', '2f9fb8', 'e8eef2', '1c7f68', '86c5d8', '2a3f9a', 'f2f5ee', '59b08a')]


def catedral(L):
    """Sixteen curved ribs that lean together like a crown; coloured glass between them. One can walk in."""
    P = Prefab(58, 66, 40, seed=6); b, rg = P.b, P.rg; N = 16; R0, zc = 25., 0.; prof = [(25.0, 0), (22.5, 2.6), (18.6, 6.6), (14.6, 11.4), (11.2, 16.8), (9.0, 22.0), (8.4, 26.0), (9.2, 30.0), (11.2, 33.6), (14.2, 37.0)]; pp = catmull(np.array([(r, 0, z) for r, z in prof]), 4 if L == 0 else 2 if L == 1 else 1); door = 12                       # the opening faces the front (-y)
    for k in range(N):
        a = 2 * math.pi * (k + .5) / N; c, s = math.cos(a), math.sin(a); path = [np.array([r * c, r * s, z]) for r, _, z in pp]; tx = np.array([-s, c, 0.]); n = len(path)
        # a rib: thin at the foot and at the tip, deep in the middle
        V = []
        for i, q in enumerate(path): u = i / (n - 1); wd = .32 + .55 * math.sin(math.pi * min(1, u * 1.15)); dp = .4 + 1.5 * math.sin(math.pi * u) ** 1.0; o = np.array([c, s, 0.]); V += [q - tx * wd, q + tx * wd, q + tx * wd * .7 - o * dp, q - tx * wd * .7 - o * dp]
        F = []; [F.extend([(4 * i + j, 4 * i + (j + 1) % 4, 4 * i + 4 + (j + 1) % 4, 4 * i + 4 + j) for j in range(4)]) for i in range(n - 1)]; b.add(V, F + [(3, 2, 1, 0), (4 * n - 4, 4 * n - 3, 4 * n - 2, 4 * n - 1)], W_); P.solid(23.4 * c, 23.4 * s, 0, 2.6, 1.2, 4.5, a); P.solid(17.5 * c, 17.5 * s, 0, 1.6, 1.0, 9, a)
        # stained glass up to the waist, in waves of colour
        k2 = (k + 1) % N; a1 = 2 * math.pi * (k + 1.5) / N; rows_ = [i for i, (r, _, z) in enumerate(pp) if z <= 26.5]; m = 4 if L == 0 else 1
        for i, i2 in zip(rows_, rows_[1:]):
            r0, z0, r1, z1 = pp[i][0] - .5, pp[i][2], pp[i2][0] - .5, pp[i2][2]
            if k + .5 == door - .5 or (k == door - 1 and z1 < 4.3): continue
            if (k == door - 1) and z0 < 4.3: continue
            for j in range(m):
                t0, t1 = a + (a1 - a) * j / m, a + (a1 - a) * (j + 1) / m; col = VIT[int(3.2 + 2.6 * math.sin(k * .8 + z0 * .23 + j * .5) + 1.6 * math.sin(z0 * .5 - k * .4)) % 8]; q = [(r0 * math.cos(t0), r0 * math.sin(t0), z0), (r0 * math.cos(t1), r0 * math.sin(t1), z0), (r1 * math.cos(t1), r1 * math.sin(t1), z1), (r1 * math.cos(t0), r1 * math.sin(t0), z1)]; b.add(q, [(0, 1, 2, 3)], col); b.add([(x * .994, y * .994, z) for x, y, z in q], [(3, 2, 1, 0)], col)  # the inside has skins of its own
        if k != door - 1: aa = (a + a1) / 2; P.solid(22.8 * math.cos(aa), 22.8 * math.sin(aa), 0, .5, 9.0, 3.2, aa); P.solid(18.6 * math.cos(aa), 18.6 * math.sin(aa), 2.4, .5, 7.4, 5, aa)
    b.revolve([(9.6, 25.4), (9.9, 25.8), (9.6, 26.3), (8.0, 26.3), (8.0, 25.4)], W_, 32 if L == 0 else 16, 'z', (0, 0, 0)); b.revolve([(0, 26.4), (8.2, 26.35)], W2, 24 if L == 0 else 12, 'z', (0, 0, 0)); b.tube([(0, 0, 26), (0, 0, 38.5)], [.16, .07], METAL, 8); b.box((0, 0, 36.6), (2.2, .16, .18), METAL)
    b.revolve([(27.5, 0), (27.5, .12), (0, .12)], MARB, 40 if L == 0 else 16, 'z', (0, 0, 0)); b.add([(-3.2, -33, .13), (3.2, -33, .13), (3.2, -20, .13), (-3.2, -20, .13)], [(0, 1, 2, 3)], DK)
    if L < 2:
        # altar, pews, three angels on their cables
        b.box((0, 9, .35), (12, 7, .5), MARB, .04, 1); b.box((0, 9.5, 1.1), (4.2, 1.2, 1.0), MARB, .05, 1); b.box((0, 9.5, 1.66), (4.8, 1.5, .14), W_, .03, 1); b.box((0, 12.4, 3.2), (.22, .22, 5.8), WOOD); b.box((0, 12.4, 4.7), (2.4, .2, .22), WOOD); P.solid(0, 9, 0, 12, 7, .6); P.solid(0, 9.5, 0, 4.8, 1.5, 1.7)
        for i in range(6):
            for s in (-1, 1): b.box((s * 5.2, 3.6 - i * 2.1, .56), (6.4, .5, .08), WOOD, .02, 1); b.box((s * 5.2, 3.35 - i * 2.1, .92), (6.4, .07, .66), WOOD, .02, 1); [b.box((s * 5.2 + e, 3.5 - i * 2.1, .32), (.1, .5, .44), WOOD) for e in (-3, 0, 3)]; P.solid(s * 5.2, 3.5 - i * 2.1, 0, 6.4, .55, .62)
        import esculturas as Es; from lencois import giro; C_ = []
        for x, yy, z, h, r in ((-1.6, 1.2, 11.6, 4.25, (.30, .16, .5)), (1.5, 2.4, 16.2, 3.40, (.62, -.40, -.7)), (.3, .2, 20.4, 2.22, (1.25, .1, 1.3))): # the largest hangs lowest and almost upright, the smallest flies near the top
            C_.append(Es.anjo(L, h, z, (x, yy), giro(*r))); b.tube([(x, yy, z + h * .62), (x * .3, yy * .3, 26)], .018, METAL, 4)
        for k, (x, yy) in enumerate(((-6.6, -28.0), (-6.6, -32.4), (-6.6, -36.8), (6.6, -32.4))): b.box((x, yy, .16), (1.5, 1.5, .32), CONCR, .03, 1); C_.append(Es.evangelista(k, L, 3.0, .30, (x, yy), (.5 if x < 0 else -.5))); P.solid(x, yy, 0, 1.3, 1.3, 3.3)
        P.cards = Es.junta(*C_)
    P.olho((0, 0, 1.7), (4., -10., 1.7), (-9., 2., 1.7), (9., 2., 1.7), (0, 10., 1.7)); P.light((0, 3, 9), 'cfe6ff', 24); P.light((0, -30, 4), 'fff0d0', 12); return P


def minist(L, seed=1):
    """One of the ministries: a long glass slab on stilts with blank ends."""
    P = Prefab(92, 18, 37, seed=seed); b, rg = P.b, P.rg; w, d, h0, fh, n = 90., 16., 4.4, 3.5, 9; H = h0 + n * fh; F, Rr, Bk, Lf = faces(b, w, d, 0, 0, h0)
    b.box((0, 0, h0 - .25), (w, d, .5), W_); g = faces(b, w * .62, d * .6)
    for Q in g: Q.glass(0, .05, Q.L, h0 - .5, 0, GLT, 'saguao', min(31, int(Q.L / 1.6)), 0, 2)
    for x in np.linspace(-w / 2 + 2, w / 2 - 2, 12):
        for y in (-d / 2 + 1, d / 2 - 1): b.box((x, y, (h0 - .5) / 2), (.5, 1.0, h0 - .5), W_, .06, 1) if L < 2 else b.box((x, y, (h0 - .5) / 2), (.5, 1.0, h0 - .5), W_); P.solid(x, y, 0, .5, 1, h0)
    P.solid(0, 0, 0, w * .62, d * .6, h0); P.solid(0, 0, h0 - .5, w, d, n * fh + 1.4)
    for Q in (F, Bk):
        if L == 2: Q.glass(0, 0, w, n * fh, 0, GLT, 'fachada', floors=n, sp=.3, spc=1); continue
        for f in range(n):
            z = f * fh; Q.rect(0, z, w, z + .8, W2); Q.glass(0, z + .8, w, z + fh - .3, -.12 if L == 0 else 0, GLT, 'escritorio', 31, 0, 2); Q.rect(0, z + fh - .3, w, z + fh, W2)
            if L == 0: Q.box(0, z + fh - .34, w, z + fh - .24, 0, .5, W_, ('left', 'right'))
        k = 60 if L == 0 else 20; [Q.box(w * i / k - .05, 0, w * i / k + .05, n * fh, 0, .42, W_, ('top', 'bottom')) for i in range(k + 1)]
    for Q in (Rr, Lf): Q.rect(0, 0, d, n * fh + 1.2, W_); Q.box(-.3, -.5, .25, n * fh + 1.2, 0, .3, W_); Q.box(d - .25, -.5, d + .3, n * fh + 1.2, 0, .3, W_)
    flat_roof(b, w, d, H, rg, L, par=1.2, pm=W_, clutter=0); [b.box((x, 0, H + 1.5), (12, 6, 3), W2) for x in (-24, 20)]; P.sign(Rr, 3.2, n * fh - 3.2, d - 3.2, n * fh - 1.2, .06, 'nome'); P.h = H + 3; return P


def torre_tv(L):
    """Television tower: three concrete legs, a gallery one can stand on, and a lattice mast."""
    P = Prefab(30, 30, 124, seed=3); b = P.b; zg = 24.; n = 3
    for k in range(3):
        a = 2 * math.pi * k / 3 + math.pi / 2; c, s = math.cos(a), math.sin(a); u = np.array([c, s, 0]); t = np.array([-s, c, 0]); V = []
        for r, z, w1, dp in ((13.2, 0, 2.6, 1.5), (9.6, 9, 2.2, 1.7), (7.2, 17, 2.0, 2.0), (6.6, zg, 2.6, 2.4)): V += [u * (r + dp / 2) - t * w1 + (0, 0, z), u * (r + dp / 2) + t * w1 + (0, 0, z), u * (r - dp / 2) + t * w1 * .8 + (0, 0, z), u * (r - dp / 2) - t * w1 * .8 + (0, 0, z)]
        F = [(4 * i + j, 4 * i + (j + 1) % 4, 4 * i + 4 + (j + 1) % 4, 4 * i + 4 + j) for i in range(3) for j in range(4)]; b.add(V, F, CONCR); P.solid(12 * c, 12 * s, 0, 3, 4.6, 8, a); P.solid(8.4 * c, 8.4 * s, 8, 3.4, 4.4, 16, a)
    tri = lambda r, z: [(r * math.cos(2 * math.pi * k / 3 + math.pi / 2 + e), r * math.sin(2 * math.pi * k / 3 + math.pi / 2 + e)) for k in range(3) for e in (-.32, .32)]
    b.extrude(tri(13.5, 0), zg, zg + 1.0, CONCR, True, True); P.solid(0, 0, zg, 17, 17, 1.0); P.solid(0, 6, zg, 12, 9, 1.0); b.extrude(tri(8.4, 0), zg + 1, zg + 5.2, W2); b.extrude(tri(9.2, 0), zg + 5.2, zg + 5.6, CONCR, True, True); P.solid(0, 0, zg + 1, 8.6, 8.6, 4.4)
    ps = tri(13.2, 0)
    for p, q in zip(ps, ps[1:] + ps[:1]):
        p, q = np.array([*p, zg + 1.0]), np.array([*q, zg + 1.0]); l = np.linalg.norm(q - p); m = max(2, int(l / (.5 if L == 0 else 2)))
        if L < 2: b.tube([p + (0, 0, 1.15), q + (0, 0, 1.15)], .04, METAL, 6); b.tube([p + (0, 0, .6), q + (0, 0, .6)], .025, METAL, 4); [b.tube([p + (q - p) * i / m, p + (q - p) * i / m + (0, 0, 1.15)], .02, METAL, 4, caps=False) for i in range(m)]
        mid, e = (p + q) / 2, (q - p) / l; P.solid(mid[0], mid[1], zg + 1, l, .15, 1.2, math.atan2(e[1], e[0]))
    for k, Q in enumerate([Face(b, (*p, zg + 1), ((np.array(q) - p) / np.linalg.norm(np.array(q) - p)).tolist() + [0], 0) for p, q in ((np.array(ps_[0]), np.array(ps_[1])) for ps_ in zip(tri(8.45, 0), tri(8.45, 0)[1:] + tri(8.45, 0)[:1]))]): Q.glass(.4, .5, (10.2 if k % 2 else 4.9), 3.6, .02, GLT, 'saguao', 5, 0, 2)
    # lift shaft between the legs and the mast above
    b.box((0, 0, zg / 2), (3.4, 3.4, zg), CONCR, .06, 1); P.solid(0, 0, 0, 3.4, 3.4, zg); Face(b, (-1.7, -1.7, 0), (1, 0, 0)).rect(.9, .05, 2.5, 2.3, METAL, .02); z = zg + 5.6; rr = [(3.6, 0), (3.0, 18), (2.3, 36), (1.6, 54), (1.0, 70), (.35, 84)]; RED_, WT = Mat('d8412f', .5), Mat('f2efe8', .5); seg = 18 if L == 0 else 9 if L == 1 else 5
    rad = lambda h: float(np.interp(h, [q[1] for q in rr], [q[0] for q in rr]))
    for i in range(seg):
        h0, h1 = 84 * i / seg, 84 * (i + 1) / seg; m = RED_ if (i * 9 // seg) % 2 == 0 else WT; A = [np.array([rad(h0) * math.cos(a), rad(h0) * math.sin(a), z + h0]) for a in np.arange(4) * math.pi / 2 + math.pi / 4]; B_ = [np.array([rad(h1) * math.cos(a), rad(h1) * math.sin(a), z + h1]) for a in np.arange(4) * math.pi / 2 + math.pi / 4]; t = .13 if L < 2 else .22
        for k in range(4):
            k1 = (k + 1) % 4; b.tube([A[k], B_[k]], t, m, 5 if L == 0 else 4, caps=False)
            if L < 2: b.tube([A[k], B_[k1]], t * .5, m, 4, caps=False); b.tube([A[k1], B_[k]], t * .5, m, 4, caps=False); b.tube([B_[k], B_[k1]], t * .5, m, 4, caps=False)
    for h in (30, 58): b.box((0, 0, z + h), (4.6, 4.6, .2), METAL); P.light((0, 0, z + h + 1), 'ff4030', 5)
    b.sphere((0, 0, z + 84.5), .4, Mat('ff3020', .3, 0, 'lamp'), 6, 8); P.light((0, -14, 5), 'fff0d0', 14); return P


def palacio(L):
    """Palace: a glass box behind a row of white columns shaped like sails, mirrored in a pool."""
    P = Prefab(72, 40, 11.5, seed=4); b = P.b; w, d, h = 66., 26., 9.6; y = 4.; b.box((0, y, h + .35), (w, d, .7), W_, .05, 1); b.box((0, y, .6), (w, d, .3), MARB); Q = faces(b, w - 9, d - 9, 0, y, .75); n = 9; P.solid(0, y, 0, w - 9, d - 9, h); P.solid(0, y, 0, w, d, .75); P.solid(0, y, h, w, d, .8)
    for q in Q: q.glass(0, 0, q.L, h - .75, 0, GLT, 'saguao', min(31, int(q.L / 2)), 0, 3); [q.box(q.L * i / int(q.L / 4) - .05, 0, q.L * i / int(q.L / 4) + .05, h - .75, 0, .1, DK, ('top', 'bottom')) for i in range(int(q.L / 4) + 1)] if L < 2 else None
    for s in (-1, 1):
        yy = y + s * (d / 2 - .3)
        for i in range(n):
            x = -w / 2 + w * (i + .5) / n; hw = w / n / 2; m = 14 if L == 0 else 7 if L == 1 else 4; z = np.linspace(0, 1, m + 1); wd = hw * (1 - (np.abs(z - .36) / np.where(z < .36, .36, .64)) ** 1.7) * .97 + .05
            Lp = [(x - q, yy, .1 + t * (h - .1)) for q, t in zip(wd, z)]; Rp = [(x + q, yy, .1 + t * (h - .1)) for q, t in zip(wd, z)]; t_ = .22
            for e in (-1, 1): V = [(p[0], p[1] + e * t_ * (1 if 0 < k < m else .5), p[2]) for k, p in enumerate(Lp)] + [(p[0], p[1] + e * t_ * (1 if 0 < k < m else .5), p[2]) for k, p in enumerate(Rp)]; fs = [(k, m + 1 + k, m + 2 + k, k + 1) for k in range(m)]; b.add(V, fs if e < 0 else [f[::-1] for f in fs], W_)
            for A, fl in ((Lp, 1), (Rp, 0)): V = [(p[0], p[1] - t_, p[2]) for p in A] + [(p[0], p[1] + t_, p[2]) for p in A]; fs = [(k, k + 1, m + 2 + k, m + 1 + k) for k in range(m)]; b.add(V, [f[::-1] for f in fs] if fl == 0 else fs, W_)
            P.solid(x, yy, 0, 2.2, .5, h)
    for x0, x1 in ((-34, -7), (7, 34)): b.box(((x0 + x1) / 2, -14.4, .12), (x1 - x0, 9, .24), MARB); b.box(((x0 + x1) / 2, -14.4, .22), (x1 - x0 - .6, 8.4, .06), AGUA); P.solid((x0 + x1) / 2, -14.4, 0, x1 - x0, 9, .25)
    stairs(b, (0, y - d / 2 - 1.9, 0), (0, y - d / 2 - .1, .75), 11, MARB); P.solid(0, y - d / 2 - 1.0, 0, 11, 1.7, .4); P.light((0, -12, 5), 'fff2d8', 14); [P.light((x, y, 5), 'ffe8c0', 14) for x in (-22, 22)]; return P


def museu_c(L):
    """White dome of the museum with its ramp that comes out and goes back in."""
    P = Prefab(62, 62, 22, seed=5); b = P.b; n = 56 if L == 0 else 28 if L == 1 else 14; R = 25.; b.revolve([(R * math.cos(t), 20.5 * math.sin(t)) for t in np.linspace(0, math.pi / 2, 14 if L == 0 else 8 if L == 1 else 5)], W_, n, 'z', (0, 0, 0)); b.revolve([(30, 0), (30, .14), (0, .14)], MARB, n, 'z', (0, 0, 0))
    roda = np.arange(24) * 2 * math.pi / 24; P.casco([(R * math.cos(t) * math.cos(a), R * math.cos(t) * math.sin(a), 20.5 * math.sin(t)) for t in np.linspace(0, math.pi / 2, 7)[:-1] for a in roda] + [(0, 0, 20.5)]); P.casco([(30 * math.cos(a), 30 * math.sin(a), z) for z in (-1., .14) for a in roda])
    A = [(28.6 * math.cos(t), 28.6 * math.sin(t), 8.6 + 2.4 * math.sin((t + math.pi * .85) * 2)) for t in np.linspace(-math.pi * .86, -math.pi * .30, 26 if L == 0 else 10)]; A = [(20 * math.cos(-math.pi * .92), 20 * math.sin(-math.pi * .92), 8.0)] + A + [(20 * math.cos(-math.pi * .24), 20 * math.sin(-math.pi * .24), 9.)]
    c = np.array(A); 
    for i in range(len(c) - 1):
        p, q = c[i], c[i + 1]; o = lambda v: np.array([v[0], v[1], 0]) / np.linalg.norm(v[:2]); V = [p - o(p) * 1.8, p + o(p) * 1.8, q + o(q) * 1.8, q - o(q) * 1.8]; V = V + [v - (0, 0, .5) for v in V]; b.add(V, [(0, 1, 2, 3), (7, 6, 5, 4), (1, 5, 6, 2), (4, 0, 3, 7)], W_); P.casco(V)
        if L < 2: b.add([p + o(p) * 1.75, q + o(q) * 1.75, q + o(q) * 1.75 + (0, 0, 1.05), p + o(p) * 1.75 + (0, 0, 1.05)], [(0, 1, 2, 3), (3, 2, 1, 0)], W_)
    F = Face(b, (-4.5, -24.8, .14), (1, 0, 0)); F.box(0, 0, 9, 4.6, -3, 1.4, W_); F.glass(.5, .1, 8.5, 4.1, 1.42, GLB, 'saguao', 6, 0, 3); P.sign(F, 1.2, 4.12, 7.8, 4.56, 1.43, 'nome'); P.solid(0, -24, 0, 9, 5, 4.8); P.light((0, -28, 4), 'fff0d0', 12); return P


def athos(F, x0, z0, x1, z1, L, sd):
    """Wall of blue and white tiles that were laid at random: quarter discs, halves and bars."""
    F.rect(x0, z0, x1, z1, AZ2, .02); rg = R(sd); t = 1.0 if L == 0 else 2.; nx, nz = int((x1 - x0) / t), int((z1 - z0) / t); sx, sz = (x1 - x0) / nx, (z1 - z0) / nz
    if L == 2: return F.rect(x0 + 1, z0 + 1, x1 - 1, z1 - 1, AZ3, .03)
    for i in range(nx):
        for j in range(nz):
            k = int(rg.integers(6)); a, c = x0 + i * sx, z0 + j * sz; m = AZ1 if rg.random() < .72 else AZ3; q = int(rg.integers(4))
            if k == 0: continue
            if k < 4: cx, cz, a0 = ((a, c, 0), (a + sx, c, math.pi / 2), (a + sx, c + sz, math.pi), (a, c + sz, -math.pi / 2))[q]; F.b.add([F.p(cx, cz, .03)] + [F.p(cx + sx * .98 * math.cos(a0 + u), cz + sz * .98 * math.sin(a0 + u), .03) for u in np.linspace(0, math.pi / 2, 7 if L == 0 else 4)], [tuple(range(8 if L == 0 else 5))], m)
            elif k == 4: F.rect(a, c + sz * .25, a + sx, c + sz * .75, m, .03) if q % 2 else F.rect(a + sx * .25, c, a + sx * .75, c + sz, m, .03)
            else: F.b.add([F.p(a, c, .03), F.p(a + sx, c, .03), F.p(a, c + sz, .03)], [(0, 1, 2)], m)


def sqs(L, seed=1, w=64.):
    """Block of flats of a superblock: six storeys on stilts, one side of glass and brise, the other of cobogo, tiled ends."""
    P = Prefab(w + 1, 13, 24, seed=seed); b, rg = P.b, P.rg; d, h0, fh, n = 12., 3.6, 3.0, 6; H = h0 + n * fh; F, Rr, Bk, Lf = faces(b, w, d, 0, 0, h0); b.box((0, 0, h0 - .2), (w, d, .4), W_); m = round(w / 4)
    for x in np.linspace(-w / 2 + 1.4, w / 2 - 1.4, m // 2 + 1):
        for y in (-3.6, 3.6): b.box((x, y, (h0 - .4) / 2), (.35, 1.3, h0 - .4), W_, .05, 1) if L < 2 else b.box((x, y, (h0 - .4) / 2), (.35, 1.3, h0 - .4), W_); P.solid(x, y, 0, .4, 1.3, h0)
    for x in (-w * .3, w * .02, w * .32): b.box((x, 0, (h0 - .4) / 2), (5.2, 4.6, h0 - .4), WALL); P.solid(x, 0, 0, 5.2, 4.6, h0); Face(b, (x - 2.6, -2.3, 0), (1, 0, 0)).glass(1.4, .05, 3.8, 2.5, .02, GLT, 'saguao', 2, 0, 2)
    P.solid(0, 0, h0 - .4, w, d, n * fh + 1)
    for f in range(n):
        z = f * fh
        if L == 2: continue
        F.rect(0, z, w, z + .9, WALL); F.glass(0, z + .9, w, z + fh - .25, -.12 if L == 0 else 0, GL, 'casa', 31, 0, 2); F.rect(0, z + fh - .25, w, z + fh, W_); F.box(0, z - .1, w, z + .08, 0, .5, W_, ('left', 'right'))
        Bk.rect(0, z, w, z + fh, W2); Bk.box(0, z - .1, w, z + .08, 0, .35, W_, ('left', 'right'))
        for i in range(m):
            a = w * i / m
            if L == 0:
                if (i + f * seed) % 3 == 0: F.box(a + .1, z + .95, a + 1.9, z + fh - .3, .18, .24, WALL2)
                for u in range(5):
                    for v in range(4): Bk.rect(a + .5 + u * .62, z + .45 + v * .6, a + .98 + u * .62, z + .9 + v * .6, DARK, .012) if i % 4 != 3 else None
                if i % 4 == 3: Bk.glass(a + .7, z + 1.0, a + 3.3, z + 2.2, .012, GL, 'casa', 2, 0, 2)
            else: Bk.rect(a + .5, z + .5, a + 3.5, z + 2.6, CONCD, .012) if i % 4 != 3 else None
    if L == 2: F.glass(0, 0, w, n * fh, 0, GL, 'fachada', floors=n, sp=.4, spc=1); Bk.rect(0, 0, w, n * fh, CONCR)
    for k, Q in enumerate((Rr, Lf)): Q.rect(0, 0, d, n * fh + 1, W_); athos(Q, 1.5, 0, d - 1.5, n * fh, L, seed * 10 + k)
    flat_roof(b, w, d, H, rg, L, par=1.0, pm=W_, clutter=0); [b.box((x, 0, H + 1.3), (5, 4, 2.6), W2) for x in (-w * .3, w * .32)]; P.h = H + 2.6; return P


def candangos(L):
    """The Warriors of Bruno Giorgi, whom everybody calls the Candangos: two flat figures of dark bronze joined at the breast, eight metres tall, elbows like points, a spear in the hand each of them lifts."""
    import esculturas as Es; P = Prefab(5.6, 1.6, 8.4, seed=6); b = P.b; BZ = Mat('2f2922', .5, .7); b.box((0, 0, .03), (5.3, .95, .06), BZ, 0, 1); P.solid(0, 0, 0, 5.3, .95, .07)
    for x, y in ((-1.9, -1.9), (1.9, -1.9), (-1.9, 1.9), (1.9, 1.9)): b.box((x, y, .13), (.72, .72, .26), Mat('9a7a62', .85), .02 if L == 0 else 0, 1, None, (.62, .62)); P.solid(x, y, 0, .7, .7, .26)
    P.cards = Es.candangos(L, 8.3, .05); [P.solid(s * x, 0, z0, w, .5, h) for s in (-1, 1) for x, z0, w, h in ((1.55, .05, .9, 2.4), (.30, .05, .5, 3.6), (.85, 2.4, .8, 2.4), (.95, 5.9, 2.0, 2.2))]; [P.light((x, y, .5), 'ffe2b0', 12) for x, y in ((-1.9, -1.9), (1.9, -1.9), (0, 1.9))]; return P


def teatro_p(L):
    """National theatre: a cut pyramid, its sloping sides covered with concrete cubes that catch the light."""
    P = Prefab(74, 62, 25, seed=7); b, rg = P.b, P.rg; B = [(-36, -30), (36, -30), (36, 30), (-36, 30)]; T = [(-22, -9), (22, -9), (22, 17), (-22, 17)]; h = 24.
    fora = []
    for k in range(4):
        p, q = np.array([*B[k], 0.]), np.array([*B[(k + 1) % 4], 0.]); r, s = np.array([*T[(k + 1) % 4], h]), np.array([*T[k], h]); b.add([p, q, r, s], [(0, 1, 2, 3)], CONCR); n = np.cross(q - p, s - p); n /= np.linalg.norm(n); fora += [v + np.array((n[0], n[1], 0.)) * (1. if k % 2 else .35) / (n[0] ** 2 + n[1] ** 2) for v in (p, q, r, s)]
        if k % 2 == 0: # front and back are glass between ribs
            m = 24 if L == 0 else 12
            for i in range(m): a, c = (i + .08) / m, (i + .92) / m; f = lambda u, v, d=0.: (p + (q - p) * u) * (1 - v) + (s + (r - s) * u) * v + n * d; b.add([f(a, .06, .06), f(c, .06, .06), f(c, .93, .06), f(a, .93, .06)], [(0, 1, 2, 3)], pane(f(a, .06), (q - p) / np.linalg.norm(q - p), 2.6, 25., GLB, 'fachada', floors=6, sp=.14, spc=4)); b.add([f(c, 0), f((i + 1.08) / m, 0), f((i + 1.08) / m, 1), f(c, 1), f(c, 0, .7), f((i + 1.08) / m, 0, .7), f((i + 1.08) / m, 1, .7), f(c, 1, .7)], [(4, 5, 6, 7), (0, 4, 7, 3), (5, 1, 2, 6)], CONCR) if L < 2 and i < m - 1 else None
        elif L < 2:
            nu, nv = (13, 9) if L == 0 else (7, 5)
            for i in range(nu):
                for j in range(nv):
                    u, v = (i + .5 + rg.uniform(-.16, .16)) / nu, (j + .5 + rg.uniform(-.16, .16)) / nv; o = (p + (q - p) * u) * (1 - v) + (s + (r - s) * u) * v; e = (q - p) / np.linalg.norm(q - p); w = rg.uniform(.7, 1.5) * (1 if L == 0 else 1.7); d = rg.uniform(.5, 1.6); up = np.cross(n, e); V = [o + e * a * w + up * c * w + n * t for t in (0, d) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; b.add(V, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], W2)
    b.add([(*t, h) for t in T], [(0, 1, 2, 3)], ROOF); b.box((0, 6, h + 1.4), (22, 12, 2.8), CONCR); F = Face(b, (-7, -31.4, 0), (1, 0, 0)); F.box(0, 0, 14, 4.4, -5, 1.6, W_); F.glass(.6, .1, 13.4, 3.6, 1.62, GLT, 'saguao', 9, 0, 3); P.sign(F, 2.5, 3.65, 11.5, 4.3, 1.63, 'nome')
    P.casco(fora); P.solid(0, 6, h, 22, 12, 2.8)
    P.solid(0, -30, 0, 14, 6.1, 4.5); P.light((0, -36, 5), 'fff0d0', 14); return P


def coreto_passarela(L):
    """Bridge between the twin towers."""
    P = Prefab(13, 6, 9.4, air=1); b = P.b; F = faces(b, 13, 5.4, 0, 0, 0)
    for Q in (F[0], F[2]): Q.rect(0, 0, 13, .8, W_); Q.glass(0, .8, 13, 3.0, 0, GLT, 'escritorio', 8, 0, 2); Q.rect(0, 3.0, 13, 3.8, W_); Q.glass(0, 3.8, 13, 6.2, 0, GLT, 'escritorio', 8, 0, 2); Q.rect(0, 6.2, 13, 7.2, W_)
    b.box((0, 0, 7.2), (13, 5.4, .2), W_); b.box((0, 0, 0), (13, 5.4, .2), W_); P.solid(0, 0, 0, 13, 5.4, 7.3); return P


REG = dict(congresso=congresso, catedral=catedral, minist=minist, torre_tv=torre_tv, palacio=palacio, museu_c=museu_c, sqs_a=lambda L: sqs(L, 1, 64.), sqs_b=lambda L: sqs(L, 2, 48.), candangos=candangos, teatro_p=teatro_p, passarela_g=coreto_passarela, tor_g=lambda L: torre(L, 'vidro', 22, 30, 27, 7))
def justi_c(L):
    """Justice, as Alfredo Ceschiatti carved her in 1961 for the square of the three powers: a woman of granite, seated, blindfolded, the sword across her knees; three metres and thirty of a single block on a low sloping base."""
    import esculturas as Es; P = Prefab(3.2, 3.4, 4.2, seed=7); b = P.b; b.box((0, 0, .29), (2.7, 2.9, .58), CONCR, .03 if L == 0 else 0, 1, None, (.84, .86)); P.cards = Es.justica(L, 3.3, .57); P.solid(0, 0, 0, 2.7, 2.9, .58); P.solid(0, .1, .5, 1.7, 1.9, 1.7); P.solid(0, .5, 2.0, 1.0, .7, 1.9); [P.light((x, -1.9, .4), 'fff0d4', 8) for x in (-1.1, 1.1)]; return P


REG['justi_c'] = justi_c
REG |= {k: PLANTAS[k] for k in ('cer_a', 'cer_b', 'cer_c', 'buriti')}
if __name__ == '__main__': run(REG)
