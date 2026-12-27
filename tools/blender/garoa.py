"""Sao Garoa, the metropolis: museum hung from two red beams, block of flats like a wave, stepped tower with a lookout, market hall with coloured windows, red gates of the Japanese quarter, red tongue of the concert hall, obelisk, masts, painted walls and the sea of buildings on the horizon."""
from comum import *
from templos import gotica, lanceta, VITR

VERM = Mat('c21f1b', .42); W_ = Mat('f1eee6', .6); W2 = Mat('d9d4c8', .75); CREME = Mat('e6dcc3', .82); DK = Mat('23282b', .4); PRETO = Mat('191a1c', .5); FERRO = Mat('2f5a49', .5, .4); CONCR = Mat('a7a298', .88)
VITF = dict(ceu=('5fa8d8', 'a9d3ea', 'dfeef2'), campo=('e0a92a', 'c98a1f', 'f0cf6a'), mato=('2f8a4a', '1f6b3c', '7fb24a')); VITF = {k: [Mat(c, .15, 0, 'lamp', .8) for c in v] for k, v in VITF.items()}


def museu_v(L):
    """Glass box hung eight metres above its square from two red beams; the paintings stand on sheets of glass."""
    P = Prefab(76, 32, 17.4, seed=3); b, rg = P.b, P.rg; z0, z1 = 8.2, 14.4; X, Y = 33.4, 13.6; z = z0 + .5
    for sy in (-1, 1):
        for sx in (-1, 1): b.box((sx * 35.6, sy * 10.4, 8.6), (2.5, 4.2, 17.2), VERM, .06, 1); P.solid(sx * 35.6, sy * 10.4, 0, 2.5, 4.2, 17.2)
        b.box((0, sy * 10.4, 15.9), (68.8, 2.7, 2.6), VERM, .06, 1); P.solid(0, sy * 10.4, 14.6, 69, 2.7, 2.6)
    for x0, x1, y0, y1 in ((-X, -22.6, -Y, Y), (-13., X, -Y, Y), (-22.6, -13., -Y, -2.6), (-22.6, -13., 2.6, Y)): b.box(((x0 + x1) / 2, (y0 + y1) / 2, z0 + .25), (x1 - x0, y1 - y0, .5), CONCR); P.solid((x0 + x1) / 2, (y0 + y1) / 2, z0, x1 - x0, y1 - y0, .5)
    b.box((0, 0, z1 + .2), (2 * X, 2 * Y, .4), W2); P.solid(0, 0, z1, 2 * X, 2 * Y, .5); h = z1 - z
    for q, Q in enumerate(faces(b, 2 * X, 2 * Y, 0, 0, z)):
        m = 2 if Q.L > 60 else 1; l = Q.L / m
        for i in range(m): Q.glass(l * i, 0, l * (i + 1), h, 0, GLT, 'saguao', 31 if m > 1 else 24, 0, 3)
        if L < 2: k = int(Q.L / (1.35 if L == 0 else 2.7)); [Q.box(Q.L * i / k - .045, 0, Q.L * i / k + .045, h, 0, .16, DK, ('top', 'bottom')) for i in range(k + 1)]
        c = Q.p(Q.L / 2, 0, -.1); P.solid(c[0], c[1], z, 2 * X if q % 2 == 0 else .2, .2 if q % 2 == 0 else 2 * Y, h)
    n = 24; stairs(b, (-13., -1.3, 0), (-20.2, -1.3, z / 2), 2.2, CONCR, n, False); stairs(b, (-20.2, 1.3, z / 2), (-13., 1.3, z), 2.2, CONCR, n, False); b.box((-21.3, 0, z / 2 - .15), (2.2, 4.8, .3), CONCR); P.solid(-21.3, 0, z / 2 - .3, 2.2, 4.8, .3)
    for i in range(n): x = (i + .5) * 7.2 / n; r = z / 2 / n; P.solid(-13 - x, -1.3, r * (i + 1) - .3 if i else 0, 7.2 / n, 2.2, .3 if i else r); P.solid(-20.2 + x, 1.3, z / 2 + r * (i + 1) - .3, 7.2 / n, 2.2, .3)
    if L < 2:
        for y, s in ((-2.4, -1), (-.2, -1), (.2, 1), (2.4, 1)): p = np.array((-13., y, 0)) if s < 0 else np.array((-20.2, y, z / 2)); q = np.array((-20.2, y, z / 2)) if s < 0 else np.array((-13., y, z)); [b.tube([p + (0, 0, u), q + (0, 0, u)], .025, VERM, 5) for u in (.55, 1.)]; [b.tube([p + (q - p) * t, p + (q - p) * t + (0, 0, 1.)], .018, VERM, 4, caps=False) for t in np.linspace(.02, .98, 9)]
        for (xa, ya), (xb, yb) in (((-22.6, -2.6), (-13, -2.6)), ((-22.6, 2.6), (-13, 2.6)), ((-22.6, -2.6), (-22.6, 2.6)), ((-13, -2.6), (-13, 0))):
            p, q = np.array((xa, ya, z)), np.array((xb, yb, z)); [b.tube([p + (0, 0, u), q + (0, 0, u)], .025, VERM, 5) for u in (.35, .7, 1.05)]; l = np.linalg.norm(q - p); [b.tube([p + (q - p) * t, p + (q - p) * t + (0, 0, 1.05)], .02, VERM, 4, caps=False) for t in np.linspace(0, 1, max(2, int(l / 1.2)))]
    for xa, ya, xb, yb in ((-22.6, -2.6, -13, -2.6), (-22.6, 2.6, -13, 2.6), (-22.6, -2.6, -22.6, 2.6), (-13, -2.6, -13, 0)): P.solid((xa + xb) / 2, (ya + yb) / 2, z, max(.12, abs(xb - xa)), max(.12, abs(yb - ya)), 1.05)
    GLA = Mat('cfe3e2', .06); k = 0
    for i, x in enumerate(np.arange(-7, 31, 5.4)):
        for j, y in enumerate((-9.6, -5.2, -.8, 3.6, 8.0)):
            yy = y + (2.2 if i % 2 else 0); k += 1
            if yy > 11 or (i + j) % 7 == 6: continue
            P.solid(x, yy, z, .4, 1.3, 2.3)
            if L < 2: b.box((x, yy, z + .19), (.42, .42, .38), CONCR, .03, 1); F = Face(b, (x - .045, yy + .75, z + .85), (0, -1, 0), L); F.box(0, 0, 1.5, 1.2, -.04, .02, WOODD); F.b.add([(x + .02, yy - .62, z + .85), (x + .02, yy + .62, z + .85), (x + .02, yy + .62, z + 2.05), (x + .02, yy - .62, z + 2.05)], [(0, 1, 2, 3)], W2); P.sign(F, .07, .07, 1.43, 1.13, .03, 'quadro'); [b.tube([(x, yy + e * .78, z + .3), (x, yy + e * .78, z + 2.35)], .012, ALU, 4) for e in (-1, 1)]; b.tube([(x, yy - .78, z + 2.35), (x, yy + .78, z + 2.35)], .012, ALU, 4)
    if L < 2:
        for x in (-29, -10.4, 31): b.box((x, 6, z + .42), (.6, 2.6, .1), DK, .02, 1); [b.box((x, 6 + e, z + .18), (.5, .08, .36), DK) for e in (-1.1, 1.1)]; P.solid(x, 6, z, .6, 2.6, .46)
        for x in (-24, -8, 8, 24): b.box((x, 0, z1 - .05), (.3, 24, .1), LAMP); P.light((x, -5, z1 - .8), 'fff4e2', 13); P.light((x, 6, z1 - .8), 'fff4e2', 13)
    F = Face(b, (-32, -14.6, 0), (1, 0, 0), L); F.box(0, 0, 11, 1.15, -.5, 0, VERM, costas=True); P.solid(-26.5, -14.4, 0, 11, .6, 1.15); P.sign(F, .6, .15, 10.4, 1.0, .02, 'nome'); [P.light((x, 0, 7.4), 'fff0d8', 14) for x in (-22, 0, 22)]
    if L == 0: [b.box((x, y, z0 - .06), (1.6, .3, .1), LAMP) for x in np.arange(-28, 32, 8) for y in (-9, 0, 9) if not (-24 < x < -11 and y == 0)]
    return P


def onda_s(L):
    """Block of flats in the shape of a wave: thirty storeys behind horizontal concrete blades."""
    n, fh, z0 = 30, 3., 5.2; H = z0 + n * fh; P = Prefab(104, 36, H + 5, seed=4); b, rg = P.b, P.rg; m = [36, 18, 8][L]; T = np.linspace(0, 1, m + 1); C = np.c_[-50 + 100 * T, 9.5 * np.sin(T * 2 * np.pi)]; D = np.gradient(C, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]; N = np.c_[D[:, 1], -D[:, 0]]; f, k = C + N * 6.2, C - N * 6.2
    lin = lambda A, o, z, s: [(*(p + q * o * s), z) for p, q in zip(A, N)]
    for i in range(m):
        for p, q, s in ((f[i], f[i + 1], 1), (k[i + 1], k[i], -1)):
            u = q - p; w = np.linalg.norm(u); Q = Face(b, (*p, z0), (*u / w, 0), L); Q.glass(0, 0, w, n * fh, 0, GLB if s > 0 else GL, 'fachada', floors=n, sp=.32, spc=0 if s > 0 else 1)
        c0, c1 = C[i] + N[i] * 3.4, C[i + 1] + N[i + 1] * 3.4; u = c1 - c0; w = np.linalg.norm(u); Face(b, (*c0, 0), (*u / w, 0), L).glass(0, .05, w, z0 - .7, 0, GL, 'loja', max(1, round(w / 1.4)), 1, 3); c0, c1 = C[i + 1] - N[i + 1] * 5.4, C[i] - N[i] * 5.4; u = c1 - c0; w = np.linalg.norm(u); Face(b, (*c0, 0), (*u / w, 0), L).rect(0, 0, w, z0, CONCR)
    def lamina(A, s, z, d, e, mat): R_ = [lin(A, 0, z, s), lin(A, d, z, s), lin(A, d, z + e, s), lin(A, 0, z + e, s)]; b.grid(np.array(R_), mat, flip=s > 0)
    if L < 2:
        for i in range(n + 1): z = z0 + i * fh; lamina(f, 1, z - .12, 1.35, .24, W_); lamina(k, -1, z - .1, .7, .2, W_) if L == 0 or i % 2 == 0 else None; lamina(f, 1, z + 1.25, 1.15, .14, W2) if i < n and L == 0 else None
    else: [lamina(f, 1, z0 + i * fh - .3, 1.2, .6, W_) for i in range(0, n + 1, 3)]
    for e, s in ((0, -1), (m, 1)): a, c = (k[e], f[e]) if s < 0 else (f[e], k[e]); u = c - a; w = np.linalg.norm(u); Q = Face(b, (*a, 0), (*u / w, 0), L); Q.rect(0, 0, w, H + 1.1, W_)
    b.grid(np.array([lin(f, 0, H, 1), lin(k, 0, H, 1)]), ROOF, flip=False); b.grid(np.array([lin(f, 0, H, 1), lin(f, 0, H + 1.1, 1)]), W_, flip=True); b.grid(np.array([lin(k, 0, H, 1), lin(k, 0, H + 1.1, 1)]), W_, flip=False); b.grid(np.array([lin(f, -.3, H + 1.1, 1), lin(f, -.3, H, 1)]), W2, flip=True); b.grid(np.array([lin(f, 1.4, z0 - .7, 1), lin(f, 1.4, z0, 1)]), W_, flip=True); b.grid(np.array([lin(f, 1.4, z0 - .7, 1), lin(k, 0, z0 - .7, 1)]), W2, flip=True)
    for t in (.2, .5, .8): i = int(t * m); c = C[i]; b.box((*c, H + 2.2), (9, 6, 4.4), W2); [wt(b, (c[0] + e, c[1], H + 4.4), 1.1) for e in (-2, 2)] if L == 0 else None
    for i in range(24): t = (i + .5) / 24; c = np.array((-50 + 100 * t, 9.5 * math.sin(t * 2 * math.pi))); a = math.atan2(9.5 * 2 * math.pi * math.cos(t * 2 * math.pi), 100); P.solid(c[0], c[1], z0 - .7, 100 / 24 / max(.4, math.cos(a)) + .4, 12.6, H - z0 + 1.8, a); d = c + np.array((math.sin(a), -math.cos(a))) * -1.; P.solid(d[0], d[1], 0, 100 / 24 / max(.4, math.cos(a)) + .3, 8.9, z0, a)
    if L < 2:
        for i in range(1, m, 2 if L == 0 else 3): p = f[i] + N[i] * .6; b.tube([(*p, 0), (*p, z0 - .7)], .32, W_, 10 if L == 0 else 5); P.solid(p[0], p[1], 0, .6, .6, z0) if L == 0 else None
    P.olho(*[(*(C[int(t * m)] + N[int(t * m)] * 5.6), 1.7) for t in (0., .06, .2, .4, .6, .8, .94, 1.)])
    i = m // 2; Q = Face(b, (-4.2, C[i][1] - 7.9, 4.42), (1, 0, 0), L); Q.box(0, 0, 8.4, .95, -.3, 0, PRETO); P.sign(Q, .2, .06, 8.2, .9, .02, 'nome'); [P.light((*(C[int(t * m)] + N[int(t * m)] * 5), 3.6), 'ffe9c4', 11) for t in (.08, .3, .5, .7, .92)]; return P


def torre_b(L):
    """White stepped tower of the forties, with a walkway around its crown and a flag on top."""
    P = Prefab(36, 36, 128, seed=5); b, rg = P.b, P.rg; tiers = [(31., 7., 60., 9), (23., 60., 82., 7), (16.4, 82., 100., 5), (9.6, 100., 110., 3)]; b.box((0, 0, 3.6), (34, 34, 7.2), W_, .05, 1); P.solid(0, 0, 0, 34, 34, 7.2); P.pilar(0, 0, 0, 35.3, 35.3, 6.2)
    for w, z0, z1, nb in tiers:
        P.solid(0, 0, z0, w, w, z1 - z0); b.box((0, 0, z1 + .1), (w + .5, w + .5, .3), W_)
        for Q in faces(b, w, w, 0, 0, z0):
            H = z1 - z0; s = w / nb; nf = max(1, round(H / 3.4))
            if L == 2: Q.glass(0, 0, w, H, 0, GL, 'fachada', floors=min(31, nf), sp=.42, spc=0); continue
            Q.rect(0, 0, w, H, W_)
            for i in range(nb): Q.glass(s * (i + .5) - s * .27, 1.2, s * (i + .5) + s * .27, H - 1.6, .02, GL, 'fachada', floors=min(31, nf), sp=.36, spc=0)
            for i in range(nb + 1): x = s * i; q = .42 if 0 < i < nb else .8; Q.box(max(-.1, x - q), 0, min(w + .1, x + q), H + (.9 if 0 < i < nb else 1.6), 0, .5 if 0 < i < nb else .62, W_, ('bottom',)); Q.box(x - q * .6, H + .9, x + q * .6, H + 1.9, 0, .34, W_, ('bottom',)) if L == 0 and 0 < i < nb else None
            if L == 0: [Q.box(s * i + .42, z, s * (i + 1) - .42, z + .5, 0, .16, W2) for i in range(nb) for z in (H - 1.5, .5)]
    z = 100.4 # the walkway around the crown
    for q, Q in enumerate(faces(b, 16.0, 16.0, 0, 0, z)): Q.box(0, 0, 16., 1.1, -.25, 0, W_); c = Q.p(8, 0, -.12); b.add([Q.p(0, 1.1, -.25), Q.p(16, 1.1, -.25), Q.p(16, 0, -.25), Q.p(0, 0, -.25)], [(0, 1, 2, 3)], W_); P.solid(c[0], c[1], z, 16 if q % 2 == 0 else .25, .25 if q % 2 == 0 else 16, 1.15); [Q.box(e, 1.1, e + .5, 1.7, -.3, .05, W_) for e in np.arange(.2, 16, 2.2)] if L == 0 else None
    P.solid(0, 0, 100, 16.4, 16.4, .4); b.box((0, 0, 100.25), (16.4, 16.4, .3), SLAB); n = 8
    b.extrude([(3.7 * math.cos((k + .5) * math.pi / 4), 3.7 * math.sin((k + .5) * math.pi / 4)) for k in range(8)], 110, 115.5, W_); P.solid(0, 0, 110, 6.6, 6.6, 6)
    for k in range(8 if L < 2 else 0): a = k * math.pi / 4; u = (-math.sin(a), math.cos(a), 0); w = 2.83; q = 3.42; Q = Face(b, (q * math.cos(a) - u[0] * w / 2, q * math.sin(a) - u[1] * w / 2, 110.6), u, L); Q.rect(.6, .3, w - .6, 4.2, LAMP, .03); [Q.box(e, 0, e + .3, 5, 0, .25, W_) for e in (.1, w - .4)]
    b.revolve([(3.9, 0), (3.9, .4), (2.8, .5), (2.5, 2.2), (1.2, 2.6), (.9, 4.6), (.25, 5.2), (0, 5.2)], W_, 8 if L else 16, 'z', (0, 0, 115.5)); b.tube([(0, 0, 120), (0, 0, 129)], .1, METAL, 6); P.light((0, 0, 117), 'fff2dc', 10)
    F = Face(b, (-17, -17, 0), (1, 0, 0), L)
    for i in range(5): x = 17 + (i - 2) * 5.6; F.glass(x - 1.7, .1, x + 1.7, 5.4, .03, GLB, 'saguao', 2, 1, 3); F.box(x - 2.4, 0, x - 1.8, 6.4, 0, .5, W_); F.box(x + 1.8, 0, x + 2.4, 6.4, 0, .5, W_); F.box(x - 2.4, 5.6, x + 2.4, 6.4, 0, .42, W_)
    if L < 2: [(Q.box(0, 0, 34, .9, 0, .12, GRAN), [Q.glass(17 + (i - 2.5) * 5.4 - 1.4, 1.6, 17 + (i - 2.5) * 5.4 + 1.4, 5.4, .03, GL, 'escritorio', 2, 1, 3) for i in range(6)]) for Q in faces(b, 34, 34)[1:]]
    F.box(9.5, 6.3, 24.5, 7.4, 0, .66, PRETO); P.sign(F, 9.7, 6.36, 24.3, 7.34, .67, 'nome'); [P.light((x, -19, 4.5), 'fff0d8', 12) for x in (-9, 0, 9)]; return P


def vitral_m(F, x0, z0, x1, h, L, sd, d=.04):
    """Tall round-headed window of the market: a farm in coloured glass (sky, fields, green)."""
    w = x1 - x0; r = w / 2; hs = h - r; n = 12 if L == 0 else 4; c = 5 if L == 0 else 1; half = lambda z: r if z <= hs else math.sqrt(max(0., r * r - (z - hs) ** 2)); rg = R(sd); xm = (x0 + x1) / 2
    for j in range(n):
        a, e = h * j / n, h * (j + 1) / n; p, q = half(a), half(min(e, h - 1e-4)); P_ = VITF['mato'] if j < n * .3 else VITF['campo'] if j < n * .58 else VITF['ceu']
        for i in range(c): u0, u1 = -1 + 2 * i / c, -1 + 2 * (i + 1) / c; F.b.add([F.p(xm + p * u0, z0 + a, d), F.p(xm + p * u1, z0 + a, d), F.p(xm + q * u1, z0 + e, d), F.p(xm + q * u0, z0 + e, d)], [(0, 1, 2, 3)], P_[int(rg.integers(3))])
    if L < 2:
        A = [(r + .1, 0)] + [((r + .1) * math.cos(t), hs + (r + .1) * math.sin(t)) for t in np.linspace(0, math.pi, 13 if L == 0 else 7)] + [(-r - .1, 0)]; F.b.tube([F.p(xm + x, z0 + z, d) for x, z in A], .16, CREME, 6 if L == 0 else 3, caps=False)
        if L == 0: [F.box(xm - r + w * i / 4 - .04, z0, xm - r + w * i / 4 + .04, z0 + hs + (r * .8 if i == 2 else r * .5), d, d + .06, DK) for i in (1, 2, 3)]; [F.box(x0, z0 + z - .05, x1, z0 + z + .05, d, d + .07, DK) for z in np.arange(1.8, hs + .1, 1.8)]


def mercado_m(L):
    """Municipal market: cream walls, corner domes, a high nave on iron columns, coloured windows on every side. Open to visitors."""
    P = Prefab(88, 60, 25, seed=6); b, rg = P.b, P.rg; X, Y, H = 40., 25., 11.; TJ = Mat('b98a55', .85); PI = Mat('c9bfa8', .5)
    b.box((0, 0, .1), (2 * X + 1, 2 * Y + 1, .2), GRAN); P.solid(0, 0, 0, 2 * X + 1, 2 * Y + 1, .2); b.add([(-X, -Y, .21), (X, -Y, .21), (X, Y, .21), (-X, Y, .21)], [(0, 1, 2, 3)], PI) if L < 2 else None
    for k, Q in enumerate(faces(b, 2 * X, 2 * Y, 0, 0, .2)):
        l = Q.L; porta = [(l / 2 + e - 1.9, 0, l / 2 + e + 1.9, 6.6, 1.9) for e in (-5.2, 0, 5.2)] if k % 2 == 0 else [(l / 2 - 1.9, 0, l / 2 + 1.9, 6.6, 1.9)]; Q.wall(0, 0, l, H, porta, CREME, L, .6); Q.box(0, H - .9, l, H, 0, .4, W_); Q.box(0, H, l, H + 1., -.5, .1, CREME); I = Face(b, Q.p(l, 0, -.6), -Q.u, L)
        if L: [Q.rect(a, 0, c, t, DARK, .03) for a, _, c, t, _ in porta]
        if L < 2: I.wall(0, 0, l, H, [(l - c, z, l - a, t, r) for a, z, c, t, r in porta], W_, L, .02)
        g = l / 2 - (9.5 if k % 2 == 0 else 4.); a0 = 6.4; nj = 5 if k % 2 == 0 else 3
        for s in (0, 1):
            for i in range(nj):
                x = a0 + (g - a0) * (i + .5) / nj; x = x if s == 0 else l - x; vitral_m(Q, x - 1.55, 2.6, x + 1.55, 6.6, L, k * 20 + i + s * 9)
                if L < 2: vitral_m(I, l - x - 1.55, 2.6, l - x + 1.55, 6.6, L, k * 20 + i + s * 9)
                if L < 2: Q.box(x - (g - a0) / nj / 2 - .3, 0, x - (g - a0) / nj / 2 + .3, H - .9, 0, .3, TJ if L else CREME)
            if L < 2: Q.box(0 if s == 0 else l / 2 + (7.4 if k % 2 == 0 else 2.2), 0, l / 2 - (7.4 if k % 2 == 0 else 2.2) if s == 0 else l, 1.3, 0, .18, GRAN)
        cs = [(0, porta[0][0])] + [(p[2], q[0]) for p, q in zip(porta, porta[1:])] + [(porta[-1][2], l)]
        for a, c in cs: p = Q.p((a + c) / 2, 0, -.3); P.solid(p[0], p[1], 0, (c - a) if k % 2 == 0 else .7, .7 if k % 2 == 0 else (c - a), H)
        p = Q.p(l / 2, 0, -.3); P.solid(p[0], p[1], 6.4, l if k % 2 == 0 else .7, .7 if k % 2 == 0 else l, H - 6.4)
        if k % 2 == 0: # raised middle with a pediment and the name
            Q.box(l / 2 - 9, H - .4, l / 2 + 9, H + 3.4, -1., .5, CREME); Q.b.add([Q.p(l / 2 - 9.4, H + 3.4, .7), Q.p(l / 2 + 9.4, H + 3.4, .7), Q.p(l / 2, H + 6.6, .7), Q.p(l / 2 - 9.4, H + 3.4, -1), Q.p(l / 2 + 9.4, H + 3.4, -1), Q.p(l / 2, H + 6.6, -1)], [(0, 1, 2), (5, 4, 3), (1, 4, 5, 2), (0, 2, 5, 3), (0, 3, 4, 1)], CREME); P.sign(Q, l / 2 - 7.4, H + .8, l / 2 + 7.4, H + 2.4, .52, 'nome'); [Q.box(l / 2 + e - .45, 0, l / 2 + e + .45, H - .4, 0, .55, W_) for e in (-8.4, -2.6, 2.6, 8.4)] if L < 2 else None; Q.box(l / 2 - 9.2, H + 3.2, l / 2 + 9.2, H + 3.6, 0, .85, W_)
    for sx in (-1, 1): # corner pavilions
        for sy in (-1, 1):
            x, y = sx * (X - 1.5), sy * (Y - 1.5); q = 10.; P.solid(x, y, 0, q, q, 15); b.box((x, y, 7.4), (q, q, 14.8), CREME); b.box((x, y, 14.9), (q + .9, q + .9, .5), W_); n = 24 if L == 0 else 10; b.extrude([(x + 4.3 * math.cos(a), y + 4.3 * math.sin(a)) for a in (np.arange(8) + .5) * math.pi / 4], 15.1, 17.4, CREME); b.revolve([(4.6, 0), (4.6, .3), (4.1, 1.8), (3.1, 3.5), (1.7, 4.8), (.8, 5.2), (.8, 6.8), (1.0, 6.9), (0, 8.2)], Mat('6f8f86', .55, .3), n, 'z', (x, y, 17.4))
            if L < 2: [vitral_m(Q, q / 2 - 1.2, 3.4, q / 2 + 1.2, 6.6, L, i + 40) for i, Q in enumerate(faces(b, q, q, x, y, 0)) if (i == 0 and sy < 0) or (i == 2 and sy > 0) or (i == 1 and sx > 0) or (i == 3 and sx < 0)]; [pin for pin in ()]
    P.olho(*[(x, 0, 1.9) for x in (-31., -10., 10., 31.)], *[(x, y, 1.9) for x in (-27., 0., 27.) for y in (-17., 14.)], (0, 21., 6.1), (-24., 21., 6.1), (24., 21., 6.1), (0, 21., 1.9))
    zc, zr = 15.2, 20.4; N = 10.5 # nave, clerestory, roofs above and their undersides
    for s in (-1, 1):
        q = [(-X + .4, s * (Y - .4), H), (X - .4, s * (Y - .4), H), (X - .4, s * N, H + 1.7), (-X + .4, s * N, H + 1.7)]; b.add(q, [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], ZINC); r = [(-X + .4, s * (N + .7), zc), (X - .4, s * (N + .7), zc), (X - .4, 0, zr), (-X + .4, 0, zr)]; b.add(r, [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], TILED); Q = Face(b, (-X + .4, -N, H + 1.7), (1, 0, 0), L) if s < 0 else Face(b, (X - .4, N, H + 1.7), (-1, 0, 0), L); [Q.glass(39.6 * i, 0, 39.6 * (i + 1), zc - H - 1.7, 0, GLT, 'liso', 24, 0, 1) for i in (0, 1)]
        P.solid(0, s * (Y + N) / 2, H, 2 * X, Y - N, 1.9); P.solid(0, s * N, H + 1.7, 2 * X, .5, zc - H - 1.7); P.solid(0, s * N / 2, zc + 1.2, 2 * X, N, 2.4)
        if L < 2: b.add([(x, y, z - .15) for x, y, z in q], [(3, 2, 1, 0) if s < 0 else (0, 1, 2, 3)], W_); b.add([(x, y, z - .15) for x, y, z in r], [(3, 2, 1, 0) if s < 0 else (0, 1, 2, 3)], WOODL)
    for s in (-1, 1): Q = Face(b, (X - .4, -N, zc), (0, 1, 0), L) if s > 0 else Face(b, (-X + .4, N, zc), (0, -1, 0), L); Y_ = Y - .4 - N; Q.b.add([Q.p(-Y_, H - .3 - zc), Q.p(2 * N + Y_, H - .3 - zc), Q.p(2 * N + Y_, H - zc), Q.p(2 * N, H + 1.7 - zc), Q.p(2 * N, 0), Q.p(N, zr - zc), Q.p(0, 0), Q.p(0, H + 1.7 - zc), Q.p(-Y_, H - zc)], [tuple(range(9)), tuple(range(9))[::-1]], CREME); P.solid(s * (X - .4), 0, H, .5, 2 * N, zc - H)
    cx = np.linspace(-32, 32, 9)
    for x in cx:
        for s in (-1, 1):
            P.solid(x, s * N, 0, .6, .6, H)
            if L < 2: b.tube([(x, s * N, .2), (x, s * N, H + 1.7)], .2, FERRO, 10 if L == 0 else 5); b.revolve([(.45, 0), (.45, .5), (.25, .8)], FERRO, 10 if L == 0 else 5, 'z', (x, s * N, .2)); b.tube([(x, s * N, H - 1.6), (x, s * (N - 1.8), H + 1.2)], .07, FERRO, 5, caps=False)
        if L == 0:
            b.tube([(x, -N, zc - .4), (x, N, zc - .4)], .07, FERRO, 5); b.tube([(x, 0, zc - .4), (x, 0, zr - .2)], .05, FERRO, 5)
            for s in (-1, 1): b.tube([(x, s * N, zc - .4), (x, 0, zr - .25)], .07, FERRO, 5); b.tube([(x, 0, zc - .4), (x, s * N / 2, (zc + zr) / 2 - .3)], .05, FERRO, 5); b.tube([(x, s * N / 2, zc - .4), (x, s * N / 2, (zc + zr) / 2 - .3)], .045, FERRO, 5)
        P.light((x, 0, 9.5), 'fff0d4', 14) if int(round(x)) % 16 == 0 else None
    if L == 0: [(b.tube([(x, y, H + 1.2 if abs(y) > 11 else zc - .5), (x, y, 5.6)], .012, IRON, 3), b.revolve([(.0, .34), (.12, .3), (.42, 0), (.38, 0), (.0, .22)], FERRO, 10, 'z', (x, y, 5.3)), b.sphere((x, y, 5.32), .13, LAMP, 4, 6)) for x in np.linspace(-28, 28, 8) for y in (-17, 0, 17)]
    # gallery with the snack bars along the back wall, reached by a stair on each side
    zg = 4.4; b.box((0, 20.6, zg - .15), (56, 7.4, .3), WOODL); P.solid(0, 20.6, zg - .3, 56, 7.4, .3)
    for x in np.linspace(-26, 26, 9): P.solid(x, 17.4, 0, .4, .4, zg); b.tube([(x, 17.4, .2), (x, 17.4, zg - .3)], .14, FERRO, 8) if L < 2 else None
    P.solid(0, 17., zg, 56, .12, 1.05)
    for s in (-1, 1):
        n = 24; xe, ya, yb, ym = s * 30.05, 10.6, 18.9, 22.4; stairs(b, (xe, ya, .2), (xe, yb, zg), 3.0, WOODL, n, False) if L < 2 else None; [P.solid(xe, ya + (i + .5) * (yb - ya) / n, .2 + (zg - .2) * (i + 1) / n - .3 if i else .2, 3.0, (yb - ya) / n, .3 if i else (zg - .2) / n) for i in range(n)]; P.solid(s * 28, 18.0, zg, .12, 2.0, 1.05); P.solid(s * 28, 23.2, zg, .12, 2.0, 1.05)
        x_ = (s * 28., s * 31.65); b.box(((x_[0] + x_[1]) / 2, (yb + ym) / 2, zg - .15), (3.65, ym - yb, .3), WOODL); P.solid((x_[0] + x_[1]) / 2, (yb + ym) / 2, zg - .3, 3.65, ym - yb, .3); P.solid(x_[1], (yb + ym) / 2, zg, .12, ym - yb, 1.05); P.solid((x_[0] + x_[1]) / 2, ym, zg, 3.65, .12, 1.05); [(b.tube([(x_[1] - s * .15, y_, .2), (x_[1] - s * .15, y_, zg - .3)], .1, FERRO, 6), P.solid(x_[1] - s * .15, y_, 0, .25, .25, zg - .3)) for y_ in (yb + .2, ym - .2)] # landing beside the gallery
        if L < 2:
            [b.tube([(xe + e, ya, 1.2), (xe + e, yb, zg + 1.0)], .03, FERRO, 5) for e in (-1.45, 1.45)]; R_ = [Face(b, (min(x_), ym - .05, zg), (1, 0, 0), L), Face(b, (x_[1] - s * .05, yb, zg), (0, 1, 0), L)]; R_[0].rail(0, 3.65, 0, .05, 1.05, FERRO, L, 'bars', .3, False); R_[1].rail(0, ym - yb, 0, .05, 1.05, FERRO, L, 'bars', .3, False); [Face(b, (s * 28., y0_, zg), (0, 1, 0), L).rail(0, 2., 0, .05, 1.05, FERRO, L, 'bars', .3, False) for y0_ in (17., 22.3)]
    if L < 2:
        Q = Face(b, (-28, 17.05, zg), (1, 0, 0), L); Q.rail(0, 56, 0, .05, 1.05, FERRO, L, 'bars', .3, False)
        for i in range(4): x = -21 + i * 14; b.box((x, 23.3, zg + .55), (9, .8, 1.1), TJ, .02, 1); b.box((x, 23.2, zg + 1.13), (9.3, 1.1, .08), MARB_, .02, 1); P.solid(x, 23.2, zg, 9.3, 1.1, 1.15); Q = Face(b, (x - 4.6, 24.3, zg + 2.3), (1, 0, 0), L); Q.box(0, 0, 9.2, 1.0, 0, .12, PRETO); P.sign(Q, .1, .06, 9.1, .94, .13, 'feira'); P.light((x, 21, zg + 3.2), 'ffe0b0', 9)
    return P


MARB_ = Mat('e6e0d6', .25)


def torii_g(L):
    """Red gate over the street."""
    P = Prefab(17, 1.6, 9.6); b = P.b; n = 14 if L == 0 else 7
    for s in (-1, 1): b.tube([(s * 6.6, 0, 0), (s * 6.15, 0, 8.2)], [.42, .34], VERM, n); b.revolve([(.62, 0), (.62, .7), (.46, .9)], PRETO, n, 'z', (s * 6.6, 0, 0)); P.solid(s * 6.5, 0, 0, 1.0, 1.0, 8.4)
    b.box((0, 0, 6.5), (14.6, .42, .62), VERM, .03, 1); b.box((0, 0, 7.4), (.7, .3, 1.3), VERM); P.solid(0, 0, 6.2, 14.6, .5, .7)
    for z0, h, d, m, w in ((8.1, .5, .62, VERM, 7.6), (8.6, .42, .95, PRETO, 8.1)):
        k = 12 if L == 0 else 6; G = [];
        for i in range(k + 1): u = -1 + 2 * i / k; x, z = u * w, z0 + .7 * abs(u) ** 2.4; G.append([(x, -d / 2, z), (x, d / 2, z), (x, d / 2, z + h), (x, -d / 2, z + h)])
        b.grid(np.array(G), m, closed_v=True); b.add(G[0], [(0, 1, 2, 3)], m); b.add(G[-1], [(3, 2, 1, 0)], m)
    P.solid(0, 0, 8.1, 15, 1, 1.2); return P


def lumin_j(L):
    """Street lamp of the Japanese quarter: three white lanterns like lily of the valley."""
    P = Prefab(1.9, .6, 5.6); b = P.b; n = 10 if L == 0 else 5; b.tube([(0, 0, 0), (0, 0, 5.2)], [.09, .06], VERM, n); b.box((0, 0, .25), (.34, .34, .5), PRETO, .03, 1); P.solid(0, 0, 0, .3, .3, 5); LB = Mat('ffeccb', .5, 0, 'lamp', .8)
    b.tube([(-.72, 0, 4.7), (-.4, 0, 5.05), (0, 0, 5.12), (.4, 0, 5.05), (.72, 0, 4.7)], .035, VERM, 6, caps=False)
    for x, z in ((-.72, 4.3), (.72, 4.3), (0, 4.72)): b.revolve([(0, -.42), (.17, -.38), (.27, -.12), (.27, .12), (.17, .38), (0, .42)], LB, n + 2, 'z', (x, 0, z)); b.revolve([(.0, .5), (.12, .46), (.14, .38)], PRETO, 8, 'z', (x, 0, z)) if L == 0 else None
    P.light((0, 0, 4.4), 'ffeccc', 8); return P


def aud_f(L):
    """Concert hall of the park: a white wedge with a red tongue over its door."""
    P = Prefab(46, 66, 24, seed=7); b = P.b; w0, w1, d, h0, h1 = 44., 24., 62., 3.2, 21.; V = [(-w0 / 2, d / 2, 0), (w0 / 2, d / 2, 0), (w1 / 2, -d / 2, 0), (-w1 / 2, -d / 2, 0), (-w0 / 2, d / 2, h1), (w0 / 2, d / 2, h1), (w1 / 2, -d / 2, h0), (-w1 / 2, -d / 2, h0)]; b.add(V, [(3, 2, 6, 7), (2, 1, 5, 6), (1, 0, 4, 5), (0, 3, 7, 4), (7, 6, 5, 4)], W_)
    P.casco(V + [(x, y, -1.5) for x, y, z in V[:4]])
    Q = Face(b, (w0 / 2 - 2, d / 2, 0), (-1, 0, 0), L); Q.box(9, 0, 31, 12.5, -.1, .25, VERM); Q.glass(10, .2, 30, 1.4, .26, GLT, 'saguao', 8, 0, 3)
    F = Face(b, (-5, -d / 2, 0), (1, 0, 0), L); F.glass(1.2, .05, 8.8, 2.7, .03, GLB, 'saguao', 5, 0, 3); m = 26 if L == 0 else 12 # the red flame: a ribbon that leaps out and curls up
    G = []
    for i in range(m + 1): t = i / m; a = t * 3.6; y = -d / 2 + 1.5 - 13 * math.sin(min(1, t * 1.15) * math.pi / 2) + 5.5 * t * t; z = 2.9 + 2.2 * math.sin(t * math.pi * 1.2) + 8.6 * t ** 2.2; w = 5.2 * (1 - t) ** .55 * (1 + .35 * math.sin(t * 6)) + .25; s = 3.2 * math.sin(t * 4.2) * t; G.append([(s - w, y, z), (s + w, y, z + .5 * math.sin(a)), (s + w, y + .22, z + .32 + .5 * math.sin(a)), (s - w, y + .22, z + .32)])
    b.grid(np.array(G), VERM, closed_v=True); b.add(G[-1], [(3, 2, 1, 0)], VERM); b.add(G[0], [(0, 1, 2, 3)], VERM); P.light((0, -d / 2 - 5, 4.5), 'ffb0a0', 13); P.solid(0, -d / 2 - 3, 3.2, 9, 7, .8); return P


def obelisco(L):
    """The obelisk of the heroes of 1932, beside the park: seventy-two metres of white travertine that hardly narrows, cut flat on top, figures in relief on its lower third, and the two lines everybody knows on the wall at its foot."""
    import esculturas as Es; from props import text; from carkit import M4; P = Prefab(17, 17, 74.6, seed=12); b = P.b; TV, TV2 = Mat('e4dfd2', .7), Mat('cfc8b8', .78); BZ = Mat('6d6552', .5, .4); h = 2.5; b.box((0, 0, h / 2 - .3), (15, 15, h + .6), TV, .05 if L == 0 else 0, 1); b.box((0, 0, h + .02), (15.3, 15.3, .22), TV2); P.solid(0, 0, -.5, 15, 15, h + .62)
    for s_ in (-1, 1): stairs(b, (s_ * 8.6, 3.0, 0), (s_ * 7.5, 3.0, h), 3.0, TV2, 9) if False else None
    n = 10; [(b.box((x, 7.5 + .34 * (n - i - .5), h * (i + 1) / n - .5), (5.0, .36, 1.0), TV2, 0, 1), P.solid(x, 7.5 + .34 * (n - i - .5), h * (i + 1) / n - 1, 5.0, .34, 1.0)) for i in range(n) for x in (0,)]  # stairs at the back
    w0, w1, H = 4.3, 3.3, 72.; c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; k = (14, 6, 1)[L]
    for i in range(k): a0, a1 = w0 + (w1 - w0) * i / k, w0 + (w1 - w0) * (i + 1) / k; z0, z1 = h + H * i / k, h + H * (i + 1) / k; b.add([(x * a0, y * a0, z0) for x, y in c] + [(x * a1, y * a1, z1) for x, y in c], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], TV if i % 2 == 0 else Mat('e0dbcd', .72))
    b.add([(x * w1, y * w1, h + H) for x, y in c], [(0, 1, 2, 3)], TV2); P.solid(0, 0, h, 2 * w0, 2 * w0, 24); P.solid(0, 0, h + 24, 7.4, 7.4, 48)
    for x in np.linspace(-7.1, 7.1, 7): L < 2 and b.box((x, -7.1, h + .62), (.42, .42, 1.0), TV, .03 if L == 0 else 0, 1)
    L < 2 and [b.tube([(-7.1, -7.1, h + z), (7.1, -7.1, h + z)], .055, Mat('4a4a46', .5, .4), 6) for z in (.55, .95)]; P.solid(0, -7.1, h, 14.4, .4, 1.15)
    B_ = np.c_[[1, 0, 0], [0, 0, 1], [0, -1, 0]]; [text(b, t, .62, BZ, M4(B_, (0, -7.54, z))) for t, z in (('VIVERAM POUCO PARA MORRER BEM', 1.62), ('MORRERAM JOVENS PARA VIVER SEMPRE', .72))]
    F = Face(b, (-1.3, -w0 + .03, 0), (1, 0, 0), L); F.box(0, h, 2.6, h + 4.0, -.2, .12, TV2); F.box(.35, h, 2.25, h + 3.6, .1, .14, Mat('3a3530', .6, .3))
    C_ = []; W = lambda z: w0 + (w1 - w0) * (z - h) / H
    for x, z, k_, a in ((-2.5, 9.5, 0, 3.9), (.3, 10.8, 1, 4.2), (2.7, 9.0, 3, 3.6), (-1.7, 16.2, 2, 4.0), (1.7, 17.0, 0, 3.8), (-.1, 22.6, 3, 4.4)): C_.append(Es.relevo(k_, max(L, 1), a, z, (x, -W(z + 2) + .10), 0.)); C_.append(Es.relevo((k_ + 1) % 4, max(L, 1), a, z, (W(z + 2) - .10, x), math.pi / 2)) if L == 0 else None
    P.cards = Es.junta(*C_); [P.light((x, y, 3.6), 'fff2dc', 30) for x, y in ((-6.6, -6.6), (6.6, -6.6), (0, 6.8))]; return P


def mastro_a(L, arcos=False):
    """Mast for the roofs along the avenue: red and white lattice, or a slim one wrapped in rings of light."""
    P = Prefab(5, 5, 46); b = P.b; h = 44.; RW = (Mat('d5392c', .5), Mat('f0ece4', .5)); AZ = Mat('5fb4ff', .4, 0, 'lamp', .3); r = lambda z: 2.0 * (1 - z / h) ** .9 + .22; seg = 14 if L == 0 else 7 if L == 1 else 4; P.solid(0, 0, 0, 3.4, 3.4, 20); P.solid(0, 0, 20, 1.6, 1.6, 22); k = 4
    for i in range(seg):
        a, c = h * i / seg, h * (i + 1) / seg; A = [np.array((r(a) * math.cos(t), r(a) * math.sin(t), a)) for t in np.arange(k) * math.pi / 2 + math.pi / 4]; B_ = [np.array((r(c) * math.cos(t), r(c) * math.sin(t), c)) for t in np.arange(k) * math.pi / 2 + math.pi / 4]; m = W_ if arcos else RW[(i * 7 // seg) % 2]
        for j in range(k):
            b.tube([A[j], B_[j]], .09 if L < 2 else .16, m, 5 if L == 0 else 3, caps=False)
            if L < 2: b.tube([A[j], B_[(j + 1) % k]], .045, m, 4 if L == 0 else 3, caps=False); b.tube([B_[j], B_[(j + 1) % k]], .045, m, 4 if L == 0 else 3, caps=False)
    if arcos and L < 2: [b.revolve([(r(z) + .5, 0), (r(z) + .62, .12), (r(z) + .5, .24), (r(z) + .38, .12), (r(z) + .5, 0)], AZ, 16 if L == 0 else 8, 'z', (0, 0, z)) for z in np.arange(3, 42, 3.2 if L == 0 else 6.4)]
    if L < 2: [b.box((r(z) + .3, 0, z), (.5, .9, 1.4), W2) for z in (16, 24, 31)]; b.revolve([(0, 0), (.6, .18), (.9, .55), (.86, .55), (0, .2)], W2, 12, 'x', (r(12) + .2, 0, 12))
    b.sphere((0, 0, h + .4), .32, Mat('ff3a28', .4, 0, 'lamp'), 5, 7); P.light((0, 0, h), 'ff4433', 6); return P


def muro_g(L, w=13., h=6.4):
    """Wall of the alley, painted from end to end on both sides."""
    P = Prefab(w, .5, h); b = P.b; b.box((0, 0, h / 2), (w, .36, h), CONCR, .02, 1); b.box((0, 0, h + .06), (w + .2, .56, .14), CONCD); P.solid(0, 0, 0, w, .4, h)
    for F in (Face(b, (-w / 2, -.18, 0), (1, 0, 0), L), Face(b, (w / 2, .18, 0), (-1, 0, 0), L)): P.sign(F, .1, .25, w - .1, h - .1, .012, 'mural')
    if L == 0: [b.box((x, .0, h + .5), (.06, .06, .8), IRON) for x in np.linspace(-w / 2 + .3, w / 2 - .3, 6)]; [b.tube([(-w / 2 + .3, 0, h + z), (w / 2 - .3, 0, h + z)], .015, IRON, 4) for z in (.35, .6, .85)]
    return P


def mar_p(L, seed=1, n=15, S=118.):
    """A piece of the sea of buildings that surrounds the city: boxes with lit storeys, seen from far away."""
    P = Prefab(S, S, 78, seed=seed); b, rg = P.b, P.rg; q = 4; c = S / q; i = 0
    for u in range(q):
        for v in range(q):
            if rg.random() < .1: continue
            w, d = rg.uniform(12, 20), rg.uniform(12, 20); h = float(np.clip(rg.lognormal(3.45, .42), 14, 78)); x, y = -S / 2 + c * (u + .5) + rg.uniform(-3, 3), -S / 2 + c * (v + .5) + rg.uniform(-3, 3); nf = min(31, max(4, round(h / 3.1))); g = (GL, GLB, GLT, GL)[int(rg.integers(4))]; sp, cor = rg.uniform(.28, .5), int(rg.integers(0, 6)); tt = Mat(('d8d2c4', 'c9c4ba', 'e6dfd0', 'b9b2a4', 'd9c7ad')[int(rg.integers(5))], .9)
            for k, Q in enumerate(faces(b, w, d, x, y, -6)): Q.glass(0, 0, Q.L, h + 6, 0, g, 'fachada', floors=nf, sp=sp, spc=cor) if k % 2 == int(rg.random() < .8) or L < 2 else Q.rect(0, 0, Q.L, h + 6, tt)
            b.add([(x - w / 2, y - d / 2, h), (x + w / 2, y - d / 2, h), (x + w / 2, y + d / 2, h), (x - w / 2, y + d / 2, h)], [(0, 1, 2, 3)], ROOF); b.box((x, y, h + 1.6), (w * .4, d * .35, 3.2), tt); P.solid(x, y, -6, w, d, h + 6)
    P.x['air'] = 1; return P


def bandeir(L):
    """The Monument to the Flags, by Victor Brecheret, at the edge of the park: two riders, the crowd behind them and the canoe they drag, all of granite, on a long mound of slabs. The head of the march looks to -y."""
    import esculturas as Es; P = Prefab(17, 51, 15.4, seed=31); b = P.b; GR = [Mat(c, .86) for c in ('b0a590', 'aea38e', 'b2a792', 'aca18c', 'b0a58f')]; JU = Mat('7d7362', .9); topo = lambda y: 3.25 - .045 * (y + 18) if y < 24 else 1.36
    # the mound: an eight-sided ring at the ground, one at the top, slabs in rows between them
    def anel(k):
        """k = 0 at the ground … 1 on top"""
        w = 8.2 - 3.9 * k; y0, y1 = -25 + 7.0 * k, 25.5 - 1.6 * k; c = 3.4 - 1.2 * k; Q = [(-w + c, y0), (w - c, y0), (w, y0 + c * 1.3), (w, y1 - c), (w - c, y1), (-w + c, y1), (-w, y1 - c), (-w, y0 + c * 1.3)]; return [(x, y, topo(y) * k ** .92 if k else -.4) for x, y in Q]
    R = [anel(k) for k in ((0, .02, .34, .67, 1) if L < 2 else (0, 1))]; rg = np.random.default_rng(3); lados = (5, 2, 12, 2, 5, 2, 12, 2)
    for j in range(len(R) - 1):
        for i in range(8):
            A, B_, C_, D_ = (np.array(q) for q in (R[j][i], R[j][(i + 1) % 8], R[j + 1][(i + 1) % 8], R[j + 1][i])); n = lados[i] if L == 0 else 1
            for q in range(n): u, v = q / n, (q + 1) / n; V = [A + (B_ - A) * u, A + (B_ - A) * v, D_ + (C_ - D_) * v, D_ + (C_ - D_) * u]; b.add([tuple(p) for p in V], [(0, 1, 2), (0, 2, 3)], GR[int(rg.integers(5))])  # flat triangles: a slab that is a little twisted shades itself in the bake
    T = R[-1]; m = 12 if L == 0 else 4; ys = np.unique(np.r_[np.linspace(T[0][1], T[4][1], m + 1), T[2][1], T[3][1]])  # the corners of the ring too, or a slit stays open
    larg = lambda y: float(np.interp(y, [T[0][1], T[2][1], T[3][1], T[4][1]], [T[1][0], T[2][0], T[3][0], T[4][0]])); [b.add([(-larg(y0), y0, topo(y0)), (larg(y0), y0, topo(y0)), (larg(y1), y1, topo(y1)), (-larg(y1), y1, topo(y1))], [(0, 1, 2, 3)], GR[int(rg.integers(5))]) for y0, y1 in zip(ys[:-1], ys[1:])]
    # the canoe: planks from bow to stern, open above, ropes coiled in the bow
    n, k_ = ((16, 14), (9, 8), (4, 4))[L]; ya, yb = 7.6, 18.6; CA = Mat('b0a48c', .84)
    def casca(t, a, e=0.): w = (1.72 - e) * max(.02, 1 - abs(2 * t - 1) ** 3.4) ** .55; h = 2.55 + .55 * (2 * t - 1) ** 2 + (.5 * (1 - t) ** 6); s_ = math.sin(a); return (w * math.cos(a) * (.62 + .38 * (1 - s_) ** .5 if abs(math.cos(a)) > 1e-6 else 0), ya + e + (yb - ya - 2 * e) * t, topo(ya + (yb - ya) * t) - .05 + e * .8 + (h - e * .8) * (1 - s_ ** .72))
    G = lambda e: [[casca(i / n, math.pi * j / k_, e) for j in range(k_ + 1)] for i in range(n + 1)]; O, I_ = G(0.), G(.20); 
    def pele(G, m, fora):
        """A skin of flat triangles, looking away from the middle of the canoe or towards it."""
        G = np.asarray(G, float); eixo = lambda q: np.array((0, q[1], topo(q[1]) + 2.6))
        for i in range(G.shape[0] - 1):
            for j in range(G.shape[1] - 1):
                for Q in ((G[i, j], G[i + 1, j], G[i + 1, j + 1]), (G[i, j], G[i + 1, j + 1], G[i, j + 1])):
                    c = sum(Q) / 3; nn = np.cross(Q[1] - Q[0], Q[2] - Q[0]); ok = (nn @ (c - eixo(c)) > 0) == fora; b.add([tuple(q) for q in (Q if ok else Q[::-1])], [(0, 1, 2)], m)
    pele(O, CA, True); L < 2 and (pele(I_, Mat('9c917b', .88), False), [b.add([O[i][j], O[i + 1][j], I_[i + 1][j], I_[i][j]], [(0, 1, 2, 3), (3, 2, 1, 0)], CA) for i in range(n) for j in (0, k_)])
    zc = topo(13) + 1.75; L < 2 and b.box((0, 13.2, zc), (2.7, 7.6, .16), Mat('9c917b', .9)); CO = Mat('a3977f', .88)
    if L == 0:
        for q in range(4): r = .92 - .13 * q; b.tube([(r * math.cos(a), 9.7 + r * math.sin(a) * .9, zc + .22 + .20 * q) for a in np.arange(17) * 2 * math.pi / 16], .11, CO, 7, caps=False)
        [b.box((x, y, zc + h / 2), (w, d, h), CA, .06, 1) for x, y, w, d, h in ((-.55, 13.0, 1.3, 1.5, .8), (.65, 14.6, 1.1, 1.4, .6), (-.3, 16.3, 1.5, .9, .7))]; [b.tube([casca(t, math.pi * j / 24, -.03) for j in range(1, 24)], .035, Mat('8f846e', .9), 4, caps=False) for t in np.linspace(.08, .92, 13)]
    # the straps they pull at
    L < 2 and [b.tube([(x * .30, 8.1, topo(8) + 2.75), (x * .7, 5.6, topo(6) + 3.7), (x, 2.0, topo(2) + 4.0), (x, -4.0, topo(-4) + 4.35)], .062, CO, 6 if L == 0 else 4) for x in (-2.15, -.45, 1.25, 2.95)]
    E = Es.bandeiras(L); E.pos = E.pos.copy(); E.pos[:, 2] += np.array([topo(y) for y in E.pos[:, 1]], E.pos.dtype); P.cards = E
    from props import text; from carkit import M4; L < 2 and text(b, 'BANDEIRAS', .62, Mat('6b614f', .8), M4(np.c_[[1, 0, 0], [0, .72, .69], [0, -.69, .72]], (0, -22.35, 1.18)))
    P.solid(0, 0, -.5, 9.5, 46, 2.2); P.solid(0, -1, 0, 8.4, 40, 3.0); P.solid(0, -9.8, 3, 7.4, 10.5, 9); P.solid(0, 1.5, 2.2, 7.0, 11.5, 6.0); P.solid(0, 13, 1.5, 3.5, 11, 3.2); P.solid(.2, 20, 1.4, 3.2, 3, 5); [P.light((x, y, .5), 'fff2d8', 9) for x, y in ((-9.5, -20), (9.5, -20), (-10, -4), (10, -4), (-10, 12), (10, 12))]; return P


REG = dict(bandeir=bandeir, museu_v=museu_v, onda_s=onda_s, torre_b=torre_b, mercado_m=mercado_m, gotica_s=lambda L: gotica(L, M=Mat('cdc6b8', .85), M2=Mat('a59d8e', .88)), torii_g=torii_g, lumin_j=lumin_j, aud_f=aud_f, obelisco=obelisco, mastro_v=mastro_a, mastro_z=lambda L: mastro_a(L, True), muro_g=muro_g, mar_a=lambda L: mar_p(L, 1), mar_b=lambda L: mar_p(L, 2), mar_c=lambda L: mar_p(L, 5))
if __name__ == '__main__': run(REG)
