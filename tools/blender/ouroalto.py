"""Ouro Alto: town hall with its clock tower, church with round towers, chapel, colonial grand hotel, wall fountain, railway station, steam engine and wagon, mouth of the gold mine, column of the square."""
from comum import *

SAB = Mat('9c8a72', .85); SABD = Mat('7c6b57', .9); BLUE_ = Mat('27507e', .6); OXB = Mat('7a2a22', .6); IRONB = Mat('16181a', .5, .6); COAL = Mat('0d0d0e', .95); VERD = Mat('29483c', .55)


def voluta(F, x, z, r, sg, m, d=.12, t=.075, voltas=1.35, L=0):
    """Scroll of carved stone on a wall."""
    if L > 1: return
    n = 20 if L == 0 else 9; P = []
    for i in range(n + 1): a = i / n * voltas * 2 * math.pi; q = r * (1 - .78 * i / n); P.append(F.p(x + sg * (q * math.cos(a) - r), z + q * math.sin(a), d))
    F.b.tube(P, [t * (1 - .45 * i / n) for i in range(n + 1)], m, 7 if L == 0 else 4)


def moldura(F, h, m, t=.2, d=.1, L=0, verga=True, peitoril=True):
    """Stone frame of an opening (x0, z0, x1, z1[, arch])."""
    a, z0, c, z1 = h[:4]; r = h[4] if len(h) > 4 else 0.; F.box(a - t, z0, a, z1 - r, 0, d, m); F.box(c, z0, c + t, z1 - r, 0, d, m)
    if r > 0 and L < 2:
        n = 12 if L == 0 else 6; cx, hw = (a + c) / 2, (c - a) / 2; q = lambda u, e, o: F.p(cx + (hw + e) * math.cos(u), z1 - r + (r + e) * math.sin(u), o)
        for k in range(n): u, v = math.pi * k / n, math.pi * (k + 1) / n; F.b.add([q(u, 0, d), q(u, t, d), q(v, t, d), q(v, 0, d), q(u, t, 0), q(v, t, 0), q(u, 0, 0), q(v, 0, 0)], [(0, 1, 2, 3), (1, 4, 5, 2), (6, 0, 3, 7)], m)
    else: F.box(a - t, z1 - r, c + t, z1 - r + t, 0, d, m)
    if verga and L < 2: F.mould(a - t - .06, c + t + .06, z1 + t + .02, [(0, 0), (.10, .05), (.20, .13), (.20, .20), (0, .24)], m)
    if peitoril and z0 > 1: F.box(a - t - .08, z0 - .18, c + t + .08, z0, 0, d + .1, m)


def rodape(F, h, m, d=.08, portas=()):
    """Skirting along the foot of a wall that leaves the doors free."""
    x = 0
    for a, c in [*sorted(portas), (F.L, F.L)]: F.box(x, 0, a, h, 0, d, m) if a - x > .02 else None; x = c


def balaustrada(F, x0, x1, z, h, m, L, d0=-.24, d1=0.):
    """Stone balustrade along the top of a wall."""
    F.box(x0, z, x1, z + .16, d0, d1, m, ()); F.box(x0, z + h - .16, x1, z + h, d0 - .03, d1 + .04, m, ()); F.b.add([F.p(x0, z, d0), F.p(x1, z, d0), F.p(x1, z + h, d0), F.p(x0, z + h, d0)], [(3, 2, 1, 0)], m)
    if L: F.box(x0, z, x1, z + h, d0, d1 - .05, m); return
    n = max(1, int((x1 - x0) / .30)); c = (d0 + d1) / 2
    for i in range(n): F.b.revolve([(.07, .16), (.045, .24), (.10, .42), (.06, .62), (.05, .70), (.075, h - .16)], m, 6, 'z', F.p(x0 + (x1 - x0) * (i + .5) / n, z, c))


def camara(L):
    """Town hall and jail of the gold years: stone ground floor, double stairs, statues on the balustrade and a clock tower."""
    P = Prefab(36, 24, 31, seed=8); b, rg = P.b, P.rg; w, d, y = 34., 14., 3.; h0, h1 = 5.6, 7.0; H = h0 + h1; F, Rr, Bk, Lf = faces(b, w, d, 0, y)
    n = 9; bay = w / n; lo = [(bay * (i + .5) - .75, .9, bay * (i + .5) + .75, 3.9, .28) for i in range(n) if i != 4]; up = [(bay * (i + .5) - .8, h0 + .2, bay * (i + .5) + .8, h0 + 4.3, .36) for i in range(n) if i != 4]; pt = (w / 2 - 1.15, h0 + .1, w / 2 + 1.15, h0 + 4.6, 1.1); jail = (w / 2 - .9, .05, w / 2 + .9, 3.1, .5)
    F.wall(0, 0, w, h0, lo + [jail], STONE, L, .5, WHITE); F.wall(0, h0, w, H, up + [pt], WALL, L, .32)
    for h in lo:
        F.glaze(*h[:4], rg, L, .42, 2, 3, WHITE, .06, h[4], ty='liso'); moldura(F, h, SAB, .24, .10, L, False)
        if L == 0: [b.tube([F.p(x, h[1], -.12), F.p(x, h[3] - .05, -.12)], .022, IRON, 5, caps=False) for x in np.linspace(h[0] + .18, h[2] - .18, 7)]; [b.tube([F.p(h[0], z, -.12), F.p(h[2], z, -.12)], .02, IRON, 5, caps=False) for z in (1.7, 2.6, 3.4)]
    F.door(*jail[:4], WOODD, L, .4, 3, jail[4], 2, 'liso'); moldura(F, jail, SAB, .26, .12, L, False)
    for h in up: F.glaze(*h[:4], rg, L, .26, 2, 5, WHITE, .07, h[4], ty='saguao'); moldura(F, h, SAB, .24, .12, L)
    F.door(*pt[:4], BLUE_, L, .28, 4, pt[4], 2, 'saguao'); moldura(F, pt, SAB, .3, .16, L)
    for h in up:
        if L < 2: F.box(h[0] - .45, h0 + .0, h[2] + .45, h0 + .2, 0, .72, SAB); F.rail(h[0] - .4, h[2] + .4, h0 + .2, .66, 1.0, IRON, L, 'ornate', .14)
    # string course, pilasters, cornice
    if L < 2:
        for Q in (F, Rr, Bk, Lf): Q.mould(0, Q.L, h0 - .35, BAND, SAB, Q is F); Q.mould(0, Q.L, H - .7, [(0, 0), (.12, .08), (.12, .2), (.34, .36), (.34, .5), (.5, .62), (.5, .72), (0, .76)], SAB, True)
        for x in (0, bay * 3 - .35, bay * 6 - .35, w - .7): F.box(x, h0, x + .7, H - .7, 0, .18, SAB); F.box(x - .07, H - 1.15, x + .77, H - .7, 0, .28, SAB); F.box(x - .07, h0, x + .77, h0 + .45, 0, .26, SAB)
        for Q in (Rr, Bk, Lf): [Q.box(x, 0, x + .6, H - .7, 0, .14, SAB) for x in (0, Q.L - .6)]
    # frontispiece with its pediment
    c = w / 2; t = [F.p(c - 5.9, H, .30), F.p(c + 5.9, H, .30), F.p(c, H + 2.5, .30)]; b.add(t + [F.p(c - 5.9, H, -.5), F.p(c + 5.9, H, -.5), F.p(c, H + 2.5, -.5)], [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (2, 1, 4, 5)], WALL)
    if L < 2:
        for s in (-1, 1): A, B_ = np.array(F.p(c + s * 6.2, H + .02, .42)), np.array(F.p(c, H + 2.72, .42)); b.tube([A, B_], .16, SAB, 6); b.tube([A + (0, .9, 0), B_ + (0, .9, 0)], .1, SAB, 4)
        b.revolve([(.78, 0), (.78, .14), (.6, .14), (.6, .05), (0, .05)], SAB, 20 if L == 0 else 10, 'y', F.p(c, H + 1.05, .32), flip=True)
        for s in (-1, 1): voluta(F, c + s * 1.2, H + .7, .36, s, SAB, .36, .08, 1.3, L)
    for Q in (Rr, Lf):
        H1, g1 = rows(Q, 1.2, d - 1.2, 4, 0, 1, h0, 1.3, 2.5, 1.2, rg, L, arch=.25, nz=3, ty='liso'); H2, g2 = rows(Q, 1.2, d - 1.2, 4, h0, 1, h1, 1.4, 3.6, .7, rg, L, arch=.3, nz=4, ty='saguao'); Q.wall(0, 0, d, h0, H1, STONE, L, .3); Q.wall(0, h0, d, H, H2, WALL, L, .26); g1(); g2(); [moldura(Q, h, SAB, .2, .1, L, h[1] > h0) for h in H1 + H2] if L < 2 else None
    H1, g1 = rows(Bk, 1, w - 1, 8, 0, 1, h0, 1.3, 2.3, 1.3, rg, L, nz=3, ty='liso'); H2, g2 = rows(Bk, 1, w - 1, 8, h0, 1, h1, 1.4, 3.4, .8, rg, L, arch=.3, nz=4); Bk.wall(0, 0, w, h0, H1, STONE, L, .3); Bk.wall(0, h0, w, H, H2, WALL, L, .24); g1(); g2(); [moldura(Bk, h, SAB, .18, .08, L, False) for h in H1 + H2] if L == 0 else None
    b.add([(-w / 2 + .3, y - d / 2 + .3, H), (w / 2 - .3, y - d / 2 + .3, H), (w / 2 - .3, y + d / 2 - .3, H), (-w / 2 + .3, y + d / 2 - .3, H)], [(0, 1, 2, 3)], ROOF); hip_roof(b, w - 5, d - 4, H + .1, 2.2, TILE, 0, y, .3, max(1, L))
    for x0, x1 in ((.2, c - 6.1), (c + 6.1, w - .2)): balaustrada(F, x0, x1, H + .05, 1.15, SAB, L)
    for Q in (Rr, Lf, Bk): balaustrada(Q, .2, Q.L - .2, H + .05, 1.15, SAB, max(L, 1 if Q is Bk else 0))
    import esculturas as Es; V_ = []  # the four virtues stand at the corners of the roof, as on the museum of the Inconfidência
    for x in (bay * 3, bay * 6): b.box(F.p(x, H, -.12) + (0, 0, .62), (.8, .8, 1.24), SAB, .04, 1)
    for k, (Q, x) in enumerate(((F, .55), (F, w - .55), (Bk, .55), (Bk, w - .55))): q = Q.p(x, H, -.12); b.box(q + (0, 0, .8), (1.0, 1.0, 1.6), SAB, .04, 1); V_.append(Es.virtude(k, L, 2.45, q[2] + 1.58, (q[0], q[1]), 0. if Q is F else math.pi))
    P.cards = Es.junta(*V_)
    # clock tower
    ty = y - 1.2; tw = 5.2; T = faces(b, tw, tw, 0, ty, H); zt = 9.6
    for k, Q in enumerate(T):
        bell = (tw / 2 - .8, 6.1, tw / 2 + .8, 8.9, .8); Q.wall(0, 0, tw, zt, [bell], WALL, L, .45); Q.rect(bell[0], bell[1], bell[2], bell[3], DARK, -.46 if L == 0 else .01)
        if L < 2:
            [Q.box(x, 0, x + .5, zt - .4, 0, .12, SAB) for x in (0, tw - .5)]; Q.mould(0, tw, 5.4, BAND, SAB); Q.mould(0, tw, zt - .55, CORN, SAB); moldura(Q, bell, SAB, .18, .1, L, False); co = Q.p(tw / 2, 3.55, .04); ax = 'y' if k % 2 == 0 else 'x'
            for r, dd, m in ((1.35, .12, SAB), (1.12, .15, WHITE)): b.add([co + Q.n * dd] + [co + Q.n * dd + (Q.u * math.cos(a) + np.array([0, 0, 1.]) * math.sin(a)) * r for a in np.arange(24) * math.pi / 12], [(0, i + 1, (i + 1) % 24 + 1) for i in range(24)], m); b.add([v for a in np.arange(24) * math.pi / 12 for v in (co + (Q.u * math.cos(a) + np.array([0, 0, 1.]) * math.sin(a)) * r, co + Q.n * dd + (Q.u * math.cos(a) + np.array([0, 0, 1.]) * math.sin(a)) * r)], [(2 * i, 2 * ((i + 1) % 24), 2 * ((i + 1) % 24) + 1, 2 * i + 1) for i in range(24)], m)
            for a in np.arange(12) * math.pi / 6: e = Q.u * math.sin(a) + np.array([0, 0, 1.]) * math.cos(a); b.tube([co + Q.n * .165 + e * .86, co + Q.n * .165 + e * 1.02], .028, IRON, 4)
            for a, r, t_ in ((-.95, .62, .045), (.62, .9, .03)): e = Q.u * math.sin(a) + np.array([0, 0, 1.]) * math.cos(a); b.tube([co + Q.n * .19 - e * .12, co + Q.n * .19 + e * r], [t_, t_ * .4], IRON, 5)
    b.revolve([(3.3, 0), (3.35, .2), (3.05, .5), (2.7, 1.5), (1.9, 2.6), (1.0, 3.2), (.72, 3.5), (.72, 4.1), (.86, 4.2), (.5, 4.7), (.12, 5.1), (.08, 6.4), (0, 6.4)], TILED, 16 if L == 0 else 8, 'z', (0, ty, H + zt)); b.tube([(-.55, ty, H + zt + 6.0), (.55, ty, H + zt + 6.0)], .05, IRON, 4)
    if L == 0: b.revolve([(.14, .9), (.3, .75), (.42, .2), (.58, 0)], BRASS, 14, 'z', (0, ty, H + 7.4))
    # double stairs up to the main door, meeting on a landing
    yb = y - d / 2; b.box((0, yb - 1.7, h0 / 2), (4.6, 3.4, h0), STONE); b.box((0, yb - 1.7, h0 + .02), (4.9, 3.7, .2), SAB, .03, 1); P.solid(0, yb - 1.7, 0, 4.6, 3.4, h0 + .1)
    for s in (-1, 1):
        stairs(b, (s * 11.0, yb - 1.75, 0), (s * 2.3, yb - 1.75, h0 + .1), 3.0, SAB, None if L == 0 else 12 if L == 1 else 5)
        m = 12
        for i in range(m): x0 = 11.0 - (i + .5) * 8.7 / m; P.solid(s * x0, yb - 1.75, 0, 8.7 / m, 3.0, (i + .5) * (h0 + .1) / m)
        if L < 2: b.tube([(s * 11.0, yb - 3.15, 1.05), (s * 2.3, yb - 3.15, h0 + 1.15)], .06, IRON, 6); [b.tube([(s * (11.0 - q * 8.7), yb - 3.15, q * h0), (s * (11.0 - q * 8.7), yb - 3.15, q * (h0 + .1) + 1.05)], .025, IRON, 4, caps=False) for q in np.linspace(.03, .98, 24 if L == 0 else 7)]
    if L < 2: Face(b, (-2.45, yb - 3.55, h0 + .1), (1, 0, 0)).rail(0, 4.9, 0, 0, 1.0, IRON, L, 'ornate', .14, False)
    b.box((0, yb - 1.7, .06), (26, 5.4, .12), STONE); P.sign(F, c - 3.6, H - .62 - .42, c + 3.6, H - .72, .06, 'nome'); P.solid(0, y, 0, w, d, H + 1.2); P.solid(0, ty, H, tw, tw, zt + 3); P.light(F.p(c, h0 + 4.9, 1.0), 'ffd59a', 12); P.light(F.p(c - 9, 4.4, 1.6), 'ffd59a', 9); P.light(F.p(c + 9, 4.4, 1.6), 'ffd59a', 9); return P


def segs(b, pts, z=0.):
    """Faces along a line of points, seen from the right-hand side of the walk."""
    o = []
    for p, q in zip(pts, pts[1:]): p, q = np.array([*p, z], float), np.array([*q, z], float); l = np.linalg.norm(q - p); o.append(Face(b, p, (q - p) / l, l))
    return o


def igr_b(L):
    """Church with a swelling front, round towers set back and a portal of carved soapstone."""
    P = Prefab(19, 40, 27, seed=4); b, rg = P.b, P.rg; H = 12.2; y0 = -13.6; T = SAB
    front = [(-5.4, y0 + 1.5), (-2.9, y0 + .35), (2.9, y0 + .35), (5.4, y0 + 1.5)]; Fs = segs(b, front); por = (Fs[1].L / 2 - 1.35, .45, Fs[1].L / 2 + 1.35, 5.2, 1.35); C = Fs[1]
    C.wall(0, 0, C.L, H, [por], WALL, L, .5); C.door(*por[:4], VERD, L, .42, 4, por[4], 2, 'liso')
    for k in (0, 2): q = Fs[k]; h = (q.L / 2 - .65, 6.6, q.L / 2 + .65, 9.8, .65); q.wall(0, 0, q.L, H, [h], WALL, L, .35); q.glaze(*h[:4], rg, L, .28, 2, 5, WHITE, .06, h[4], ty='liso'); moldura(q, h, T, .22, .13, L)
    # gable drawn by two counter-curves, a cross on top
    n = 30 if L == 0 else 14; W = 5.8; g = lambda x: H + .35 + 4.9 * max(0., 1 - (abs(x) / W) ** 1.7) ** 1.35 + (.55 if abs(x) < 1.3 else 0); xs = np.linspace(-5.4, 5.4, n + 1); yy = lambda x: y0 + .35 + max(0, abs(x) - 2.9) * .46
    for a, c in zip(xs, xs[1:]):
        A = [(a, yy(a), H), (c, yy(c), H), (c, yy(c), g(c)), (a, yy(a), g(a))]; b.add(A + [(x, yv + .7, z) for x, yv, z in A], [(0, 1, 2, 3), (7, 6, 5, 4)], WALL); o = .2; b.add([(a, yy(a) - o, g(a)), (c, yy(c) - o, g(c)), (c, yy(c) - o, g(c) + .34), (a, yy(a) - o, g(a) + .34), (c, yy(c) + .85, g(c) + .34), (a, yy(a) + .85, g(a) + .34), (a, yy(a) + .1, g(a)), (c, yy(c) + .1, g(c))], [(0, 1, 2, 3), (3, 2, 4, 5), (6, 7, 1, 0)], T)
    b.box((0, y0 + .6, g(0) + .8), (.6, .6, 1.2), T, .05, 1); b.box((0, y0 + .6, g(0) + 2.4), (.17, .17, 2.2), T); b.box((0, y0 + .6, g(0) + 2.7), (1.15, .16, .17), T)
    if L < 2:
        for q in Fs: q.mould(0, q.L, H - .62, [(0, 0), (.1, .06), (.1, .16), (.3, .3), (.3, .44), (.42, .56), (.42, .66), (0, .7)], T, False); q.box(0, 0, q.L, .45, 0, .1, SABD)
        for k, x in ((0, 0), (1, 0), (1, C.L - .55), (2, Fs[2].L - .55)): Fs[k].box(x, .45, x + .55, H - .6, 0, .2, T); Fs[k].box(x - .06, H - 1.1, x + .61, H - .6, 0, .3, T)
        # portal: columns, entablature, scrolls, the round relief
        m = C.L / 2; moldura(C, por, T, .34, .22, L, False, False)
        for s in (-1, 1):
            x = m + s * 2.25; C.box(x - .42, .45, x + .42, 1.5, 0, .75, T); q = C.p(x, 1.5, .42); b.revolve([(.33, 0), (.33, .12), (.25, .2), (.27, 1.2), (.23, 3.4), (.24, 3.55), (.36, 3.8), (.36, 3.95)], T, 14 if L == 0 else 7, 'z', q); C.box(x - .46, 5.45, x + .46, 5.95, 0, .82, T)
            voluta(C, m + s * 1.95, 6.55, .52, s, T, .34, .13, 1.5, L); voluta(C, m + s * .75, 7.35, .34, -s, T, .34, .09, 1.3, L)
            if L == 0: b.sphere(C.p(m + s * 1.0, 6.35, .3), (.26, .2, .26), T, 6, 9); b.sphere(C.p(m + s * 1.32, 6.42, .24), (.34, .1, .14), T, 5, 8); b.sphere(C.p(m + s * 1.5, 6.75, .2), (.3, .08, .12), T, 5, 8) # cherub with its wings
        C.mould(m - 2.75, m + 2.75, 5.5, [(.0, 0), (.55, .05), (.55, .2), (.8, .34), (.8, .46), (0, .5)], T); co = C.p(m, 9.05, .02)
        for r, r1, dd in ((1.62, 1.36, .3), (1.3, 1.16, .2)): b.revolve([(r1, 0), (r1, dd), (r, dd), (r, 0)], T, 26 if L == 0 else 12, 'y', co, flip=True)
        b.revolve([(0, .06), (1.36, .06)], SABD, 26 if L == 0 else 12, 'y', co)
        if L == 0:
            for a in np.arange(14) * math.pi / 7: e = np.array([math.cos(a), 0, math.sin(a)]); b.tube([co + e * .52 + (0, -.1, .1), co + e * 1.08 + (0, -.08, .1)], [.055, .012], T, 5)
            import esculturas as Es; P.cards = Es.junta(getattr(P, 'cards', None), Es.evangelista(3, 1, 1.25, co[2] - .74, (co[0], co[1] + .04)))
    # towers
    for s in (-1, 1):
        R_, zt, cy = 2.35, 16.4, y0 + 3.9; cx = s * 7.1; n = 14 if L == 0 else 8; ps = [(cx + R_ * math.cos(a), cy + R_ * math.sin(a)) for a in [2 * math.pi * k / n for k in range(n + 1)]]; Q = segs(b, ps)
        for k, q in enumerate(Q):
            op = k % (n // 2 if L else 7) in ((0, 3) if L == 0 else (1,)) and L < 2; h = [(q.L / 2 - .42, 12.4, q.L / 2 + .42, 15.0, .42)] if op else []; q.wall(0, 0, q.L, zt, h, WALL, L, .4)
            if h: q.rect(*h[0][:4], DARK, -.42 if L == 0 else .01); moldura(q, h[0], T, .12, .08, L, False)
        for z, pr in ((0, [(.12, 0), (.12, .45), (0, .5)]), (11.4, [(0, 0), (.12, .06), (.12, .18), (0, .24)]), (zt - .6, [(0, 0), (.12, .08), (.12, .2), (.34, .36), (.34, .5), (0, .6)])): b.revolve([(R_ + e, z + h) for e, h in pr], T, n * 2 if L == 0 else n, 'z', (cx, cy, 0)) if L < 2 else None
        b.revolve([(2.7, 0), (2.72, .16), (2.5, .5), (2.35, 1.3), (1.9, 2.1), (1.25, 2.6), (.8, 3.0), (.62, 3.5), (.62, 3.9), (.8, 4.0), (.55, 4.5), (.2, 4.9), (.1, 5.4), (0, 5.4)], T, 20 if L == 0 else 8, 'z', (cx, cy, zt)); b.box((cx, cy, zt + 5.9), (.1, .1, 1.1), IRON); b.box((cx, cy, zt + 6.1), (.6, .09, .09), IRON); [P.casco([(cx + q * math.cos(a), cy + q * math.sin(a), z) for q, z in pf for a in np.arange(16) * math.pi / 8]) for pf in (((2.5, 0), (2.4, zt)), ((2.7, zt), (2.35, zt + 1.3), (.8, zt + 3.)))]
        if L == 0: b.revolve([(.12, .8), (.28, .62), (.38, .15), (.52, 0)], BRASS, 12, 'z', (cx, cy, 13.1))
    # nave, transept-like sacristies, roofs
    w, d = 11.6, 27.; yc = y0 + 1.5 + d / 2; N = faces(b, w, d, 0, yc)
    for Q in (N[1], N[3]):
        H2, g2 = rows(Q, 6.5, d - 3, 4, 0, 1, H, 1.25, 3.0, 6.4, rg, L, arch=.6, nz=4, ty='liso'); Q.wall(0, 0, d, H, H2, WALL, L, .3); g2(); [moldura(Q, h, T, .2, .1, L) for h in H2] if L < 2 else None
        if L < 2: Q.mould(0, d, H - .5, CORN, T, False); [Q.box(x - .3, 0, x + .3, H - .5, 0, .16, T) for x in np.linspace(6.6, d - .3, 5)]; Q.box(0, 0, d, .5, 0, .08, SABD)
    hb = [(1.6, 6.6, 2.9, 9.4, .6), (w - 2.9, 6.6, w - 1.6, 9.4, .6)]; N[2].wall(0, 0, w, H, hb, WALL, L, .3); [N[2].glaze(*h[:4], rg, L, .22, 2, 4, WHITE, .06, h[4], ty='liso') for h in hb]
    if L < 2: N[2].mould(0, w, H - .5, CORN, T, False); [N[2].box(x, 0, x + .5, H - .5, 0, .16, T) for x in (0, w - .5)]
    hip_roof(b, w, d - 1.4, H, 3.7, TILE, 0, yc + .7, .5, L, gable=True); q = faces(b, 14.6, 8.4, 0, yc + d / 2 + 1.2)
    for k, Q in enumerate(q): H2, g2 = rows(Q, .8, Q.L - .8, max(2, round(Q.L / 3.6)), 0, 1, 6, 1.2, 2.2, 1.6, rg, L, arch=.3, nz=3, ty='liso'); Q.wall(0, 0, Q.L, 6.6, H2, WALL, L, .25); g2(); Q.mould(0, Q.L, 6.15, CORN, T, True) if L < 2 else None; [Q.box(x, 0, x + .45, 6.2, 0, .12, T) for x in (0, Q.L - .45)] if L < 2 else None
    hip_roof(b, 14.6, 8.4, 6.6, 2.3, TILE, 0, yc + d / 2 + 1.2, .45, L)
    for k, r in enumerate((7.4, 6.6, 5.8)): b.extrude([(-r, y0 - 3.4 + k * .4), (r, y0 - 3.4 + k * .4), (r, y0 + 2.4), (-r, y0 + 2.4)], k * .15, (k + 1) * .15, STONE)
    P.solid(0, yc, 0, w, d, H + 2.4); P.solid(0, yc + d / 2 + 1.2, 0, 14.6, 8.4, 7); P.casco([(x, y, z) for x, y in front + [(5.4, y0 + 2.6), (-5.4, y0 + 2.6)] for z in (0, H + 3)]); [P.solid(s * 2.25, y0 - .02, 0, .84, .76, 5.9) for s in (-1, 1)]; [P.solid(0, y0 - .5 + k * .2, 0, 2 * r, 5.8 - k * .4, (k + 1) * .15) for k, r in enumerate((7.4, 6.6, 5.8))]; P.light(C.p(C.L / 2, 6.0, 2.2), 'ffd59a', 13); return P


def capela(L):
    """Hilltop chapel: one door, two windows, a bell in the gable."""
    P = Prefab(9, 17, 11.5, seed=6); b, rg = P.b, P.rg; w, d, H = 7.6, 13.5, 6.4; y = 1.2; F, Rr, Bk, Lf = faces(b, w, d, 0, y); T = WALL2; dr = (w / 2 - .95, .3, w / 2 + .95, 3.7, .7); ws = [(1.0, 4.1, 1.95, 5.6, .3), (w - 1.95, 4.1, w - 1.0, 5.6, .3)]; F.wall(0, 0, w, H, [dr, *ws], WALL, L, .35); F.door(*dr[:4], BLUE_, L, .3, 3, .7, 2, 'liso'); [F.glaze(*q[:4], rg, L, .25, 2, 3, WHITE, .05, q[4], ty='liso') for q in ws]
    top = [(0, H), (0, H + .5), (w * .2, H + 1.0), (w * .32, H + 1.9), (w * .38, H + 3.6), (w * .62, H + 3.6), (w * .68, H + 1.9), (w * .8, H + 1.0), (w, H + .5), (w, H)]; bell = [(w / 2 + .5 * math.cos(a), H + 2.2 + .5 * math.sin(a)) for a in np.linspace(0, math.pi, 9)]
    b.add([F.p(x, z, 0) for x, z in top], [tuple(range(len(top)))], WALL); b.add([F.p(x, z, -.5) for x, z in top], [tuple(range(len(top)))[::-1]], WALL); [b.add([F.p(*p, .1), F.p(*q, .1), F.p(*q, -.6), F.p(*p, -.6)], [(0, 1, 2, 3)[::-1]], T) for p, q in zip(top[1:-1], top[2:-1])]; F.b.poly([F.p(w / 2 - .5, H + 1.4, .02), F.p(w / 2 + .5, H + 1.4, .02)] + [F.p(x, z, .02) for x, z in bell], DARK)
    if L < 2:
        [F.box(x, 0, x + .4, H, 0, .1, T) for x in (0, w - .4)]; F.mould(0, w, H - .3, BAND, T); moldura(F, dr, T, .2, .1, L, True, False); [moldura(F, q, T, .14, .08, L, False) for q in ws]; F.box(0, 0, w, .6, 0, .06, T); b.revolve([(.1, .55), (.22, .42), (.28, .1), (.38, 0)], BRASS, 10, 'z', F.p(w / 2, H + 1.55, .12))
        for q, a in ((F.p(w * .2, H + 1.0, -.25), 1), (F.p(w * .8, H + 1.0, -.25), 1)): b.revolve([(.2, 0), (.12, .15), (.24, .4), (.1, .8), (0, 1.0)], T, 8, 'z', q)
    b.box(F.p(w / 2, H + 4.3, -.25), (.13, .13, 1.5), IRON); b.box(F.p(w / 2, H + 4.55, -.25), (.8, .12, .12), IRON)
    for Q in (Rr, Lf): H2, g2 = rows(Q, 3, d - 1.5, 3, 0, 1, H, .95, 1.5, 3.4, rg, L, arch=.3, nz=3, ty='liso'); Q.wall(0, 0, d, H, H2, WALL, L, .25); g2(); Q.box(0, 0, d, .6, 0, .05, T); [moldura(Q, h, T, .13, .07, L, False) for h in H2] if L < 2 else None
    Bk.rect(0, 0, w, H, WALL); hip_roof(b, w, d - .5, H, 2.7, TILE, 0, y + .25, .45, L, gable=True); b.extrude([(-3, -d / 2 + y - 1.8), (3, -d / 2 + y - 1.8), (3, -d / 2 + y), (-3, -d / 2 + y)], 0, .15, STONE); b.extrude([(-2.2, -d / 2 + y - 1.1), (2.2, -d / 2 + y - 1.1), (2.2, -d / 2 + y), (-2.2, -d / 2 + y)], .15, .3, STONE); P.solid(0, y, 0, w, d, H + 1.2); P.light(F.p(w / 2, 4.1, .7), 'ffd59a', 8); return P


def solar(L):
    """The grand hotel: three storeys of balconies over a stone ground floor, tiled eaves that hide the terrace, a lookout over the lift. Its measures are those of PREDIOS.sol_a."""
    w, d, floors = 32., 15., 3; P = Prefab(w, d + 3, 0, seed=12); b, rg = P.b, P.rg; h0, fh = 5.0, 3.15; H = h0 + floors * fh; y0 = 1.2; F, Rr, Bk, Lf = faces(b, w, d, 0, y0, h0); G = faces(b, w, d, 0, y0); n = round(w / 3.8); bay = w / n; k = 7; T = WALL2
    ho = [(w * i / k + .4, .05, w * (i + 1) / k - .4, 3.9, 0) if i == 3 else (w * (i + .5) / k - 1.15, .9, w * (i + .5) / k + 1.15, 3.7, 1.0) for i in range(k)]; G[0].wall(0, 0, w, h0, ho, WALL, L, .3)
    for i, h in enumerate(ho): G[0].glaze(*h[:4], rg, L, .25, 4 if i == 3 else 2, 1 if i == 3 else 3, WOOD if i == 3 else WHITE, .07, h[4], ty='saguao'); moldura(G[0], h, SAB, .24, .12, L, False)
    for Q in G[1:]:
        H1, g1 = rows(Q, 1, Q.L - 1, 3 if Q is not G[2] else 7, 0, 1, h0, 1.2, 1.9, 1.3, rg, L, arch=.3, nz=3, ty='liso'); Q.wall(0, 0, Q.L, h0, H1, WALL, L, .2); g1(); [moldura(Q, h, SAB, .16, .08, L, False) for h in H1] if L < 2 else None
    for Q in G: rodape(Q, .8, SABD, .08, [(ho[3][0] - .24, ho[3][2] + .24)] if Q is G[0] else ())
    H1, g1 = rows(F, 0, w, n, 0, floors, fh, 1.5, 2.44, .08, rg, L, nx=2, nz=4, fm=WHITE, sl=None); F.wall(0, 0, w, floors * fh, H1, WALL, L, .15); g1(); sh = Mat('2c5b4c', .6)
    for (a, z0, c, z1, _) in H1:
        if L < 2:
            F.box(a - .16, z0, a, z1, 0, .08, T); F.box(c, z0, c + .16, z1, 0, .08, T); F.box(a - .24, z1, c + .24, z1 + .2, 0, .14, T); F.box(a - .27, z0 - .24, c + .27, z0 - .06, 0, .64, SAB); F.rail(a - .22, c + .22, z0 - .06, .58, 1.0, IRON, L, 'ornate', .14)
            if L == 0:
                for e in (-1, 1):
                    x0, x1 = (a - .78, a - .18) if e < 0 else (c + .18, c + .78); F.box(x0, z0, x1, z1 - .05, .02, .07, sh); [F.box(x0 + .06, z0 + .1 + q * .225, x1 - .06, z0 + .22 + q * .225, .07, .085, sh, ('left', 'right')) for q in range(10)]
                [F.box(x - .07, z0 - .56, x + .07, z0 - .24, 0, .44, SAB, taper=(0, .1)) for x in (a - .05, c + .05)]
    for Q in (Rr, Lf): H2, g2 = rows(Q, 1, d - 1, 3, 0, floors, fh, 1.1, 1.3, 1.0, rg, L, nz=3, fm=WHITE, sl=None); Q.wall(0, 0, d, floors * fh, H2, WALL, L, .12); g2(); [moldura(Q, h, T, .14, .07, L, False) for h in H2] if L == 0 else None
    H2, g2 = rows(Bk, 0, w, n, 0, floors, fh, 1.3, 1.3, 1.0, rg, L, nz=2, fm=WHITE, sl=None); Bk.wall(0, 0, w, floors * fh, H2, WALL, L, .1); g2()
    if L < 2:
        for Q in (F, Rr, Bk, Lf):
            [Q.mould(0, Q.L, f * fh - .2, BAND, T, False) for f in range(floors)]; [Q.box(x, -h0, x + .55, floors * fh - .4, 0, .1, SAB) for x in (0, Q.L - .55)]; Q.mould(0, Q.L, floors * fh - .5, [(0, 0), (.1, .08), (.1, .2), (.5, .38), (.5, .48), (0, .5)], T, True)
    flat_roof(b, w, d, H, rg, L, 0, y0, clutter=0)                                       # the tiled slope outside hides the parapet
    for Q in faces(b, w, d, 0, y0, H):
        b.add([Q.p(-.85, -.12, .85), Q.p(Q.L + .85, -.12, .85), Q.p(Q.L, .96, 0), Q.p(0, .96, 0)], [(0, 1, 2, 3)], TILE); b.add([Q.p(-.85, -.14, .85), Q.p(Q.L + .85, -.14, .85), Q.p(Q.L, -.14, 0), Q.p(0, -.14, 0)], [(3, 2, 1, 0)], WOODD)
        if L == 0: nt = int(Q.L / .26); [b.tube([Q.p((i + .5) * Q.L / nt, -.10, .87), Q.p((i + .5) * Q.L / nt, .97, .0)], .085, TILE, 5, squash=.8) for i in range(nt)]
    xk, zk = -2.29, -2.2; b.box((xk, -zk + 1.7, H + 1.35), (4, 3.4, 2.7), WALL); b.box((xk, -zk + 1.7, H + 2.78), (4.3, 3.7, .16), T); hip_roof(b, 4, 3.4, H + 2.9, 1.3, TILE, xk, -zk + 1.7, .5, L)
    if L < 2:
        for e in (-1, 1): Face(b, (xk + e * 2 if e > 0 else xk - 2, -zk + (0 if e > 0 else 3.4), H), (0, e, 0)).glass(1.1, .9, 2.3, 2.1, .02, GL, 'casa', 2, 1, 1)
    G[0].box(w / 2 - 2.6, 4.02, w / 2 + 2.6, 4.72, 0, .16, WOODD); P.sign(G[0], w / 2 - 2.5, 4.08, w / 2 + 2.5, 4.66, .17, 'nome')
    if L == 0:
        for s in (-1, 1): q = G[0].p(w / 2 + s * 2.5, 2.9, 0); b.tube([q + (0, 0, .3), q + (0, -.5, .45), q + (0, -.62, .2)], .02, IRON, 6); b.box(q + (0, -.62, .0), (.24, .24, .4), LAMP, .03, 1); b.box(q + (0, -.62, .23), (.32, .32, .06), IRON); P.light(q + (0, -.8, 0), 'ffcf8a', 7)
        P.light(G[0].p(w / 2, 3.6, 1.5), 'ffe2b0', 9)
    P.solid(0, y0, 0, w, d, H + 1); P.h = H + 4.4; return P


def chafariz(L):
    """Public fountain of 1761: a stone wall with scrolls and masks that spout into a long basin."""
    P = Prefab(8.6, 4.2, 6.2); b = P.b; F = Face(b, (-3.9, .5, 0), (1, 0, 0), L); w = 7.8; F.box(0, 0, w, 3.7, -.9, 0, STONE, ()); b.add([F.p(0, 0, -.9), F.p(w, 0, -.9), F.p(w, 3.7, -.9), F.p(0, 3.7, -.9)], [(3, 2, 1, 0)], STONE); F.box(0, 0, w, .5, 0, .12, SABD)
    for x in (0, w / 2 - 1.5, w / 2 + 1.05, w - .55): F.box(x, .5, x + .5, 3.5, 0, .2, SAB); F.box(x - .08, 3.1, x + .58, 3.5, 0, .28, SAB)
    F.mould(0, w, 3.5, [(0, 0), (.16, .08), (.16, .2), (.38, .34), (.38, .46), (0, .5)], SAB); n = 24 if L == 0 else 10; g = lambda x: 4.0 + 1.7 * max(0., 1 - (abs(x - w / 2) / 2.7) ** 2) ** .8; xs = np.linspace(w / 2 - 2.7, w / 2 + 2.7, n + 1)
    for a, c in zip(xs, xs[1:]): b.add([F.p(a, 3.95, .05), F.p(c, 3.95, .05), F.p(c, g(c), .05), F.p(a, g(a), .05), F.p(a, 3.95, -.5), F.p(c, 3.95, -.5), F.p(c, g(c), -.5), F.p(a, g(a), -.5)], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7)], STONE); b.tube([F.p(a, g(a), .08), F.p(c, g(c), .08)], .09, SAB, 5, caps=False)
    for s in (-1, 1): voluta(F, w / 2 + s * 3.55, 4.45, .5, s, SAB, .1, .12, 1.4, L); q = F.p(w / 2 + s * 3.6, 3.96, -.3); b.revolve([(.26, 0), (.16, .15), (.3, .5), (.14, .95), (0, 1.2)], SAB, 10, 'z', q) if L < 2 else None
    b.box(F.p(w / 2, 6.3, -.2), (.14, .14, 1.3), SAB); b.box(F.p(w / 2, 6.5, -.2), (.75, .13, .13), SAB); co = F.p(w / 2, 4.75, .05)
    if L < 2: b.revolve([(.5, 0), (.5, .12), (.38, .12), (.38, .04), (0, .04)], SAB, 18, 'y', co, flip=True)
    # basin and water
    for q in ((0, 0, w, .85, 1.75, 2.05), (0, 0, .3, .85, 0, 1.9), (w - .3, 0, w, .85, 0, 1.9)): F.box(*q, SAB, ())
    F.box(-.06, .85, w + .06, .97, 1.68, 2.14, SAB, ()); b.add([F.p(.3, 0, 1.75), F.p(w - .3, 0, 1.75), F.p(w - .3, .85, 1.75), F.p(.3, .85, 1.75)], [(3, 2, 1, 0)], SABD); b.add([F.p(.3, .68, 0), F.p(w - .3, .68, 0), F.p(w - .3, .68, 1.75), F.p(.3, .68, 1.75)], [(3, 2, 1, 0)], AGUA)
    for x in (w / 2 - 2.6, w / 2 - .02, w / 2 + 2.56):
        q = F.p(x, 1.95, .1)
        if L < 2: b.revolve([(.42, 0), (.42, .1), (.3, .12), (0, .12)], SAB, 14, 'y', F.p(x, 1.95, .0), flip=True); b.sphere(q + (0, -.1, 0), (.24, .2, .29), SABD, 8, 10); [b.sphere(q + (e * .1, -.28, .08), .045, SAB, 4, 6) for e in (-1, 1)]; b.sphere(q + (0, -.32, .0), (.05, .07, .06), SAB, 4, 6)
        b.tube([q + (0, -.28, -.12), q + (0, -.5, -.16), q + (0, -.78, -.55), q + (0, -.92, -1.25)], [.03, .035, .045, .06], Mat('b9dce2', .08), 7 if L == 0 else 4)
    P.solid(0, .95, 0, 7.8, .9, 4.4); P.solid(0, -.45, 0, 7.9, 2.1, .95); b.box((0, -.6, .04), (8.6, 3.2, .08), STONE); return P


def est_trem(L):
    """Railway station: a two-storey middle, low wings, and an iron canopy over the platform (at the back)."""
    P = Prefab(42, 17, 12, seed=9); b, rg = P.b, P.rg; T = OXB; y = -2.4
    def corpo(w, d, H, x, n, porta):
        Q = faces(b, w, d, x, y)
        for k, q in enumerate(Q):
            m = n if k % 2 == 0 else 2; ho = [(q.L * (i + .5) / m - (.95 if porta and i == m // 2 else .7), .06, q.L * (i + .5) / m + (.95 if porta and i == m // 2 else .7), 3.3, .55) if k % 2 == 0 else (q.L * (i + .5) / m - .6, 1.1, q.L * (i + .5) / m + .6, 3.1, .4) for i in range(m)]
            if H > 6: up, g = rows(q, .4, q.L - .4, m, 4.6, 1, 4, 1.1, 2.1, .9, rg, L, arch=.35, nz=3); ho += up
            q.wall(0, 0, q.L, H, ho, WALL, L, .25)
            for i, h in enumerate(ho): (q.door(*h[:4], T, L, .2, 3, h[4], 2, 'saguao') if h[1] < .1 else q.glaze(*h[:4], rg, L, .2, 2, 3, WHITE, .05, h[4])); moldura(q, h, BRICK, .2, .06, L, False) if L < 2 else None
            rodape(q, .7, STONED, .06, [(h[0] - .2, h[2] + .2) for h in ho if h[1] < .1])
            if L < 2: [q.box(e, 0, e + .4, H - .2, 0, .07, BRICK) for e in (0, q.L - .4)]; q.mould(0, q.L, H - .35, BAND, WALL2)
        P.solid(x, y, 0, w, d, H + .4); return Q
    M = corpo(11, 8.4, 9.2, 0, 3, True); [corpo(13.6, 7.2, 4.8, s * 12.3, 4, False) for s in (-1, 1)]; hip_roof(b, 11, 8.4, 9.2, 2.5, TILE, 0, y, .8, L); [hip_roof(b, 13.6, 7.2, 4.8, 1.9, TILE, s * 12.3, y, .7, L) for s in (-1, 1)]
    # platform and canopy on the side of the track
    b.box((0, 5.4, .45), (42, 6.6, .9), STONE); b.box((0, 8.55, .92), (42, .5, .06), Mat('d9b23a', .8)); P.solid(0, 5.4, 0, 42, 6.6, .92)
    for x in np.linspace(-19, 19, 9):
        b.tube([(x, 6.6, .9), (x, 6.6, 4.5)], [.12, .08], VERD, 8 if L == 0 else 4); P.solid(x, 6.6, 0, .3, .3, 4.5)
        if L < 2:
            for s in (-1, 1): b.tube([(x, 6.6, 3.3), (x + s * .5, 6.6, 4.1), (x + s * 1.2, 6.6, 4.45)], .035, VERD, 5, caps=False); b.tube([(x, 6.6, 3.3), (x, 6.6 + s * .5, 4.1), (x, 6.6 + s * 1.5, 4.5)], .035, VERD, 5, caps=False)
    b.add([(-20.5, 1.9, 5.0), (20.5, 1.9, 5.0), (20.5, 8.7, 4.5), (-20.5, 8.7, 4.5), (-20.5, 1.9, 4.9), (20.5, 1.9, 4.9), (20.5, 8.7, 4.4), (-20.5, 8.7, 4.4)], [(3, 2, 1, 0)[::-1], (7, 6, 5, 4), (3, 7, 6, 2)[::-1], (0, 4, 7, 3), (1, 2, 6, 5)], Mat('8d3a2c', .6, .2))
    if L == 0:
        for i in range(103): x = -20.5 + i * .4; b.add([(x, 8.72, 4.5), (x + .4, 8.72, 4.5), (x + .4, 8.72, 4.28), (x + .2, 8.72, 4.12), (x, 8.72, 4.28)], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], WHITE)
        for x in (-15, -8, 8, 15): b.box((x, 3.0, 1.35), (2.2, .5, .07), WOOD, .02, 1); b.box((x, 2.75, 1.68), (2.2, .06, .4), WOOD, .02, 1); [b.box((x + e, 2.95, 1.12), (.07, .5, .42), IRON) for e in (-.9, .9)]
        for x in (-12, 0, 12): P.light((x, 5.6, 4.2), 'ffd9a0', 9)
    K = Face(b, (-3.4, 8.78, 4.55), (-1, 0, 0)); F0 = Face(b, (3.4, 8.76, 4.62), (-1, 0, 0)); F0.box(0, 0, 6.8, .8, 0, .06, WOODD); P.sign(F0, .1, .06, 6.7, .74, .07, 'nome'); P.sign(M[0], 2.2, 3.55, 8.8, 4.3, .08, 'nome'); P.light(M[0].p(5.5, 4.4, 1.4), 'ffd59a', 9); return P


def roda(b, x, y, r, L, m=REDP, raios=10):
    """Spoked wheel of the engine, axle along x."""
    s = 1 if x > 0 else -1; c = np.array([x, y, r]); n = 24 if L == 0 else 12; b.revolve([(r - .07, -.055), (r + .05, -.055), (r, .045), (r - .07, .045), (r - .07, -.055)], METAL, n, 'x', c); b.revolve([(0, -.09), (.12, -.09), (.12, .09), (0, .09)], m, 10, 'x', c)
    if L == 0: [b.tube([c + (0, .1 * math.cos(a), .1 * math.sin(a)), c + (0, (r - .06) * math.cos(a), (r - .06) * math.sin(a))], .024, m, 5, caps=False) for a in np.arange(raios) * 2 * math.pi / raios]
    else: b.revolve([(0, 0), (r - .07, 0)], m, n, 'x', c + (s * .02, 0, 0)); b.revolve([(0, 0), (r - .07, 0)], m, n, 'x', c - (s * .02, 0, 0), flip=True)


def maria_f(L):
    """Steam engine with its tender, front towards -y."""
    P = Prefab(2.8, 13.2, 4.1, tol=.003); b = P.b; K = IRONB; n = 24 if L == 0 else 10; z = 1.95; y0 = -6.2
    b.revolve([(0, 0), (.62, .0), (.70, .06), (.70, 1.0), (.66, 1.02), (.66, 4.3), (.78, 4.32), (.78, 5.3), (0, 5.3)], K, n, 'y', (0, y0 + .5, z)); b.revolve([(0, -.03), (.5, -.02), (.55, .01)], Mat('2a2c2f', .4, .6), n, 'y', (0, y0 + .5, z)) if L < 2 else None
    if L < 2:
        for q in (1.0, 1.9, 2.8, 3.7, 4.3): b.revolve([(.67, 0), (.685, 0), (.685, .06), (.67, .06)], BRASS, n, 'y', (0, y0 + .5 + q, z))
        [b.sphere((.56 * math.cos(a), y0 + .49, z + .56 * math.sin(a)), .025, BRASS, 4, 6) for a in np.arange(14) * math.pi / 7] if L == 0 else None; b.box((.1, y0 + .44, z), (.5, .05, .06), BRASS)
    # chimney, domes, whistle, headlamp, bell
    b.revolve([(.2, 0), (.19, .3), (.17, .7), (.2, 1.0), (.34, 1.24), (.36, 1.34), (.26, 1.4), (.24, 1.3)], K, 16 if L == 0 else 8, 'z', (0, y0 + 1.05, z + .62)); b.revolve([(.37, 1.22), (.385, 1.28), (.36, 1.36)], BRASS, 16 if L == 0 else 8, 'z', (0, y0 + 1.05, z + .62))
    for yy, r in ((2.3, .30), (3.6, .34)): b.revolve([(r + .06, 0), (r, .1), (r, .35), (r * .8, .58), (r * .35, .7), (0, .72)], BRASS if yy < 3 else K, 14 if L == 0 else 7, 'z', (0, y0 + .5 + yy, z + .58))
    b.box((0, y0 + .28, z + .72), (.46, .4, .5), K, .04, 1); b.revolve([(0, -.02), (.18, -.02), (.2, .02)], LAMP, 12, 'y', (0, y0 + .07, z + .74)); b.revolve([(.2, -.05), (.23, -.05), (.23, .1), (.2, .1)], BRASS, 12, 'y', (0, y0 + .1, z + .74))
    if L < 2: b.tube([(-.16, y0 + 2.2, z + .72), (-.16, y0 + 2.2, z + 1.05), (.16, y0 + 2.2, z + 1.05), (.16, y0 + 2.2, z + .72)], .025, BRASS, 6); b.revolve([(.05, .22), (.12, .16), (.15, .04), (.19, 0)], BRASS, 10, 'z', (0, y0 + 2.2, z + .78)); b.tube([(.3, y0 + 4.55, z + .62), (.3, y0 + 4.55, z + 1.0)], .035, BRASS, 6)
    # frame, cylinders, cowcatcher, running boards
    b.box((0, y0 + 3.4, .98), (1.0, 6.6, .32), REDP); b.box((0, y0 + .05, 1.0), (2.2, .18, .34), REDP, .03, 1); [b.box((s * 1.12, y0 + 2.6, 1.42), (.42, 4.6, .05), K) for s in (-1, 1)]
    for s in (-1, 1):
        b.revolve([(0, 0), (.25, 0), (.27, .04), (.27, .96), (.25, 1.0), (0, 1.0)], K, 14 if L == 0 else 7, 'y', (s * 1.02, y0 + .7, .86)); b.revolve([(.275, .1), (.285, .1), (.285, .16), (.275, .16)], BRASS, 14, 'y', (s * 1.02, y0 + .7, .86)) if L == 0 else None
        if L < 2: b.box((s * .95, y0 - .12, 1.0), (.16, .22, .16), IRON); b.revolve([(0, -.03), (.17, -.02), (.17, .03), (0, .04)], IRON, 12, 'y', (s * .8, y0 - .22, 1.02)); b.tube([(s * 1.13, y0 + 1.7, .86), (s * 1.13, y0 + 3.15, .66)], .035, METAL, 6); b.box((s * 1.2, y0 + 3.55, .62), (.06, 2.7, .13), METAL, .02, 1); b.tube([(s * .76, y0 + .8, z + .42), (s * .76, y0 + 4.7, z + .42)], .022, BRASS, 6)
    for i in range(9 if L == 0 else 5): u = (i / (8 if L == 0 else 4) - .5) * 2; b.tube([(u * .95, y0 - .02, .88), (u * .72, y0 - .72 + .3 * abs(u), .16)], .035, REDP, 5)
    b.tube([(-.78, y0 - .42, .16), (0, y0 - .74, .15), (.78, y0 - .42, .16)], .045, REDP, 6)
    for s in (-1, 1): [roda(b, s * .62, y0 + 2.5 + 1.2 * i, .55, L) for i in range(3)]; roda(b, s * .62, y0 + 1.25, .36, L, raios=8)
    # cab
    yc = y0 + 6.35; b.box((0, yc, 1.32), (2.5, 2.0, .1), IRON)
    for s in (-1, 1): Q = Face(b, (s * 1.2, yc + (-.95 if s > 0 else .95), 1.35), (0, s, 0)); Q.box(0, 0, 1.9, .95, -.05, 0, VERD, ()); Q.box(0, .95, .22, 1.85, -.05, 0, VERD, ()); Q.box(1.68, .95, 1.9, 1.85, -.05, 0, VERD, ()); Q.box(0, 1.72, 1.9, 1.85, -.05, 0, VERD, ()); b.tube([Q.p(.1, .3, .02), Q.p(1.8, .3, .02), Q.p(1.8, .8, .02), Q.p(.1, .8, .02), Q.p(.1, .3, .02)], .012, BRASS, 4, caps=False) if L == 0 else None; b.add([Q.p(0, 0, -.05), Q.p(1.9, 0, -.05), Q.p(1.9, .95, -.05), Q.p(0, .95, -.05)], [(3, 2, 1, 0)], VERD)
    for s in (-1, 1): b.box((s * .97, yc - .97, 2.25), (.5, .05, 1.8), VERD); b.box((s * 1.0, yc - .95, 2.75), (.32, .07, .5), DARK) if L == 0 else None
    A = np.array([[(x, yc + e, 3.2 + .34 * (1 - (x / 1.42) ** 2)) for x in np.linspace(-1.42, 1.42, 11 if L == 0 else 5)] for e in (-1.15, 1.25)]); b.grid(A, K); b.grid(A - (0, 0, .05), K, flip=True); [b.tube([(s * 1.42, yc - 1.15, 3.18), (s * 1.42, yc + 1.25, 3.18)], .03, BRASS, 5) for s in (-1, 1)]
    if L == 0: b.revolve([(0, 0), (.5, 0), (.5, .04), (0, .04)], Mat('3a3c40', .5, .5), 16, 'y', (0, yc - .62, 2.0)); [b.revolve([(0, 0), (.09, 0), (.09, .03), (0, .03)], WHITE if i % 2 else BRASS, 10, 'y', (-.25 + .25 * i, yc - .58, 2.45)) for i in range(3)]; b.tube([(-.3, yc - .5, 1.9), (.3, yc - .5, 2.1)], .02, REDP, 5)
    # tender full of coal
    yt = y0 + 9.6; b.box((0, yt, 1.12), (2.0, 3.8, .3), REDP); b.box((0, yt, 1.95), (2.3, 3.6, 1.35), VERD, .05, 2); b.box((0, yt, 2.64), (2.42, 3.72, .08), K); P.sign(Face(b, (1.16, yt - 1.5, 1.4), (0, 1, 0)), .2, .25, 2.8, .85, .012, 'trem'); P.sign(Face(b, (-1.16, yt + 1.5, 1.4), (0, -1, 0)), .2, .25, 2.8, .85, .012, 'trem')
    rg = P.rg; [b.sphere((rg.uniform(-.85, .85), yt + rg.uniform(-1.4, 1.4), 2.66 + rg.uniform(0, .2)), rg.uniform(.14, .27), COAL, 4, 6) for _ in range(46 if L == 0 else 14 if L == 1 else 5)]
    for s in (-1, 1): [roda(b, s * .62, yt + e, .4, L, raios=8) for e in (-1.25, -.35, .9)]
    b.box((0, yt + 2.0, .95), (.22, .5, .16), IRON); P.solid(0, y0 + 3.3, 0, 2.3, 6.8, 2.7); P.solid(0, yc + .1, 0, 2.5, 2.1, 3.4); P.solid(0, yt, 0, 2.4, 3.8, 2.8); return P


def vagao(L):
    """Open wooden carriage for sightseers: benches under a curved roof."""
    P = Prefab(2.9, 10.6, 3.9, tol=.003); b = P.b; W = 1.3; D = 4.6; b.box((0, 0, 1.02), (2.5, 10.2, .16), WOOD); b.box((0, 0, .86), (.5, 10.2, .18), REDP); [b.box((s * 1.0, 0, .84), (.14, 9.8, .24), REDP) for s in (-1, 1)]
    for s in (-1, 1):
        Q = Face(b, (s * W, -D if s > 0 else D, 1.1), (0, s, 0)); Q.box(0, 0, 2 * D, .82, -.05, 0, OXB, ()); b.add([Q.p(0, 0, -.05), Q.p(2 * D, 0, -.05), Q.p(2 * D, .82, -.05), Q.p(0, .82, -.05)], [(3, 2, 1, 0)], WOODL); Q.box(-.04, .82, 2 * D + .04, .9, -.09, .04, WOODL, ())
        n = 7
        for i in range(n): x = 2 * D * i / (n - 1); Q.box(max(0, x - .06), .8, min(2 * D, x + .06), 2.12, -.08, .02, WOODL, ()); Q.box(max(0, x - .05), .02, min(2 * D, x + .05), .82, 0, .03, WOODL) if L < 2 else None
        if L == 0:
            for i in range(n - 1): x0 = 2 * D * i / (n - 1) + .16; x1 = 2 * D * (i + 1) / (n - 1) - .16; [b.tube([Q.p(x0, z0, .012), Q.p(x1, z0, .012)], .012, BRASS, 4, caps=False) for z0 in (.14, .68)]; [b.tube([Q.p(x, .14, .012), Q.p(x, .68, .012)], .012, BRASS, 4, caps=False) for x in (x0, x1)]
        P.sign(Q, 2 * D * .3, .26, 2 * D * .7, .58, .018, 'trem')
    m = 11 if L == 0 else 5; A = np.array([[(x, e, 3.32 + .34 * (1 - (x / 1.52) ** 2)) for x in np.linspace(-1.52, 1.52, m)] for e in (-5.25, 5.25)]); b.grid(A, Mat('d8cfb8', .8)); b.grid(A - (0, 0, .07), WOODL, flip=True); [b.tube([(s * 1.52, -5.25, 3.3), (s * 1.52, 5.25, 3.3)], .045, OXB, 5) for s in (-1, 1)]; [b.tube([(x, e, 3.3 + .34 * (1 - (x / 1.52) ** 2)) for x in np.linspace(-1.52, 1.52, m)], .045, OXB, 5) for e in (-5.25, 5.25)]
    for i in range(6): # benches across, leaving the aisle free
        yy = -3.85 + i * 1.5
        for s in (-1, 1): b.box((s * .72, yy, 1.55), (.92, .42, .05), WOODL, .015, 1); b.box((s * .72, yy + .2, 1.84), (.92, .05, .5), WOODL, .015, 1); b.box((s * .72, yy, 1.32), (.06, .36, .42), IRON) if L < 2 else None
    for e in (-1, 1):
        for s in (-1, 1): b.box((s * .95, e * D, 1.55), (.66, .06, .9), OXB); b.box((s * 1.25, e * 5.05, 2.2), (.07, .07, 2.2), WOODL)
        if L < 2: b.tube([(-1.2, e * 5.07, 2.0), (1.2, e * 5.07, 2.0)], .025, BRASS, 6); b.box((0, e * 5.32, .9), (.2, .4, .16), IRON); [b.box((s * 1.1, e * 4.85, .5), (.45, .35, .05), IRON) for s in (-1, 1)]
        for s in (-1, 1): [roda(b, s * .62, e * 3.3 + q, .38, L, IRON, 8) for q in (-.65, .65)]
        if L < 2: [b.box((s * .8, e * 3.3, .5), (.12, 1.9, .3), IRON, .03, 1) for s in (-1, 1)]
    P.solid(0, 0, .9, 2.6, 10.2, .22); [P.solid(s * W, 0, 1.1, .1, 2 * D, .9) for s in (-1, 1)]; P.solid(0, 0, 3.3, 3.0, 10.4, .3); P.light((0, 0, 3.0), 'ffcf8a', 7); return P


def mina(L):
    """Mouth of the gold mine: stone arch in the hillside, timber props, a gate, rails and an ore cart."""
    P = Prefab(13, 9, 7.4, seed=3); b, rg = P.b, P.rg; F = Face(b, (-6, 0, 0), (1, 0, 0), L); a = (4.4, .02, 7.6, 3.9, 1.6); F.wall(0, 0, 12, 5.4, [a], STONE, L, 1.0); moldura(F, a, SAB, .45, .16, L, False); F.mould(0, 12, 5.0, CORN, SAB); F.box(5.55, 3.95, 6.45, 4.7, 0, .28, SAB); P.sign(F, 3.4, 4.72, 8.6, 5.2, .32, 'nome'); F.box(3.3, 4.68, 8.7, 5.25, 0, .3, WOODD)
    # vault behind the mouth
    n = 10; A = lambda q, r=1.6: [(-r, q, .0), (-r, q, 2.3)] + [(-r * math.cos(t), q, 2.3 + r * math.sin(t)) for t in np.linspace(0, math.pi, n + 1)[1:-1]] + [(r, q, 2.3), (r, q, .0)]
    G = np.array([A(0.), A(3.), A(6.5)]); b.grid(G, SABD, flip=False); b.add([(-1.6, 0, .02), (1.6, 0, .02), (1.6, 6.5, .02), (-1.6, 6.5, .02)], [(0, 1, 2, 3)], SOIL); b.add([(x, 6.5, z) for x, _, z in A(0.)], [tuple(range(n + 3))], Mat('050505', 1.))
    if L < 2:
        for q in (.9, 3.1, 5.3): [b.tube([(s * 1.42, q, 0), (s * 1.3, q, 2.6)], .13, WOODD, 7) for s in (-1, 1)]; b.tube([(-1.55, q, 2.66), (1.55, q, 2.66)], .14, WOODD, 7)
        b.tube([(0, 2.0, 3.0), (0, 2.0, 2.45)], .012, IRON, 4); b.box((0, 2.0, 2.32), (.16, .16, .24), LAMP, .03, 1); P.light((0, 1.2, 2.4), 'ffb765', 8)
        for x in (-.32, .32): b.box((x, 0, .1), (.06, 13, .09), Mat('6d6a68', .5, .7)); 
        [b.box((0, -5.6 + i * .8, .05), (1.1, .16, .08), WOODD) for i in range(15)]
        # ore cart
        c = (0, -3.4, 0); b.box((0, -3.4, .78), (.95, 1.4, .62), RUST, .04, 1, None, (1.22, 1.12)); b.box((0, -3.4, .42), (.6, 1.3, .1), IRON); [b.revolve([(0, -.04), (.19, -.04), (.19, .04), (0, .04)], IRON, 12, 'x', (s * .34, -3.4 + e, .29)) for s in (-1, 1) for e in (-.42, .42)]
        [b.sphere((rg.uniform(-.38, .38), -3.4 + rg.uniform(-.5, .5), 1.08 + rg.uniform(0, .1)), rg.uniform(.1, .2), Mat('c9a03a', .35, .7) if i % 5 == 0 else STONED, 4, 6) for i in range(26 if L == 0 else 9)]; P.solid(0, -3.4, 0, 1.1, 1.6, 1.2)
        # gate folded back
        for s in (-1, 1): [b.tube([(s * 1.75 + s * .02, -.1 - q, .1), (s * 1.75 + s * .02, -.1 - q, 2.6)], .02, IRON, 5) for q in np.linspace(.05, 1.4, 8)]; [b.tube([(s * 1.77, -.12, z), (s * 1.77, -1.52, z)], .025, IRON, 5) for z in (.2, 1.3, 2.5)]
    for x0, x1 in ((0, 4.4), (7.6, 12)): P.solid(-6 + (x0 + x1) / 2, .5, 0, x1 - x0, 1.0, 5.4)
    P.olho((0, 1., 1.7), (0, 4.2, 1.7), (.8, 2.6, 1.7)); P.solid(0, .5, 3.9, 3.4, 1.0, 1.5); [P.solid(s * 1.75, 3.5, 0, .3, 6.5, 4) for s in (-1, 1)]; P.solid(0, 6.6, 0, 3.6, .3, 4); P.solid(0, 3.6, 3.95, 12, 6.4, 1.4); [P.solid(s * 4, 3.6, 0, 4.4, 6.2, 5.3) for s in (-1, 1)]; b.box((0, 3.6, 4.6), (12, 6.4, 1.5), STONED, .3, 1); b.box((-4, 3.6, 2), (4.4, 6.2, 4), STONED); b.box((4, 3.6, 2), (4.4, 6.2, 4), STONED); return P


def coluna(L):
    """The monument to Tiradentes on the square of Ouro Preto: a tall tapering pier of stone with bands of wreaths and palms, a heavy cornice, and on top the martyr in bronze, in the robe of the condemned, the rope round his neck and his hands tied behind his back."""
    import esculturas as Es; P = Prefab(6.8, 6.8, 17.6, seed=9); b = P.b; e = .05 if L == 0 else 0; PE, PE2, BZ = Mat('c2a878', .86), Mat('9c8258', .88), Mat('4a4034', .5, .5); z = degraus(b, 4.7, 3, .2, GRAN); [P.solid(0, 0, 0, 6.6 - .45 * i, 6.6 - .45 * i, .2 * (i + 1)) for i in range(3)]
    def tronco(w0, w1, z0, z1, m): c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; b.add([(x * w0 / 2, y * w0 / 2, z + z0) for x, y in c] + [(x * w1 / 2, y * w1 / 2, z + z1) for x, y in c], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], m)
    for w, z0, z1, m in ((4.1, 0, .5, GRAND), (3.75, .5, 2.7, PE), (4.0, 2.7, 2.85, PE2), (4.5, 2.85, 3.0, PE2), (4.75, 3.0, 3.18, PE2)): b.box((0, 0, z + (z0 + z1) / 2), (w, w, z1 - z0), m, e, 1)
    tronco(3.3, 2.5, 3.18, 4.0, PE); b.box((0, 0, z + 4.1), (2.6, 2.6, .2), PE2, e, 1); tronco(2.3, 1.95, 4.2, 5.2, PE); b.box((0, 0, z + 5.28), (2.05, 2.05, .16), PE2, e, 1); tronco(1.72, 1.66, 5.36, 6.9, BZ); tronco(1.62, 1.36, 6.9, 9.7, PE); tronco(1.44, 1.40, 9.7, 10.2, BZ); tronco(1.34, 1.33, 10.2, 10.45, PE); tronco(1.44, 1.42, 10.45, 10.95, BZ); b.box((0, 0, z + 11.02), (1.62, 1.62, .14), PE2, e, 1); tronco(1.40, 1.40, 11.09, 11.8, PE); b.box((0, 0, z + 11.88), (1.6, 1.6, .16), PE2, e, 1); tronco(1.62, 2.35, 11.96, 12.45, PE2); b.box((0, 0, z + 12.55), (2.7, 2.7, .22), GRAND, e, 1)
    b.revolve([(.62, 0), (.60, .16), (.50, .30), (.46, .62), (0, .62)], PE, (20, 12, 8)[L], 'z', (0, 0, z + 12.66)); P.solid(0, 0, 0, 4.2, 4.2, z + 3.2); P.solid(0, 0, z, 1.9, 1.9, 12.6); P.solid(0, 0, z + 12.3, 2.5, 2.5, .4)
    if L < 2:
        for k, Q in enumerate(faces(b, 1.70, 1.70, 0, 0, z + 5.36)): # palms on the dark band, wreaths above, dentils under the cornice, the plate below
            [b.tube([tuple(Q.p(.85, .10, .02)), tuple(Q.p(.85 + .62 * math.sin(w), .15 + 1.15 * math.cos(w * .85), .05))], [.05, .02], BRONZE2, 5) for w in np.linspace(-1.1, 1.1, 7 if L == 0 else 5)]
        for Q in faces(b, 1.42, 1.42, 0, 0, z + 9.95): b.tube([tuple(Q.p(.71 + .17 * math.cos(w), .17 * math.sin(w), .02)) for w in np.linspace(0, 2 * math.pi, 11)], .045, BRONZE2, 5)
        for Q in faces(b, 1.44, 1.44, 0, 0, z + 10.70): b.tube([tuple(Q.p(.72 + .17 * math.cos(w), .17 * math.sin(w), .02)) for w in np.linspace(0, 2 * math.pi, 11)], .045, BRONZE2, 5)
        if L == 0: [Q.box(.10 + .30 * i, 0, .27 + .30 * i, .15, .0, .13, PE) for Q in faces(b, 2.36, 2.36, 0, 0, z + 12.28) for i in range(8)]
        for k, Q in enumerate(faces(b, 3.75, 3.75, 0, 0, z + .5)): Q.box(.85, .55, 2.9, 1.75, 0, .05, BRONZE2); [Q.box(1.02, .72 + i * .22, 2.73 - .3 * (i % 2), .78 + i * .22, .05, .065, BRASS) for i in range(4)] if L == 0 else None
    P.cards = Es.tiradentes(L, 3.0, z + 13.26); P.solid(0, 0, z + 13.2, .8, .8, 3); [P.light((x, y, 1.2), 'ffe6bf', 12) for x, y in ((-3, -3.4), (3, -3.4), (0, 4))]; return P


REG = dict(camara=camara, igr_b=igr_b, capela=capela, sol_a=solar, chafariz=chafariz, est_trem=est_trem, maria_f=maria_f, vagao=vagao, mina=mina, coluna=coluna)
if __name__ == '__main__': run(REG)
