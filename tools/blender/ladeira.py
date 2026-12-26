"""Santa Ladeira: the lift between the upper and the lower town, striped lighthouse on its star fort, round fort in the sea, carnival lorry, craft market, bay schooner, golden church and blue church."""
from comum import *
from templos import barroca

CR = Mat('efe6d2', .7); CR2 = Mat('d9cdb4', .75); PRETO = Mat('1b1c1e', .5); BRANCO = Mat('f3f1ea', .55); PEDRA = Mat('c9bda4', .9); PEDRA2 = Mat('a99c84', .92); OCRE = Mat('e8b53c', .8); AZM = Mat('1f5fa8', .5); VERMB = Mat('c8322b', .5); AM = Mat('f2c028', .5)
DESN = 57.6  # from the lower square to the upper one


def elevador_l(L, ponte=47.):
    """Art deco lift tower: 66 metres of grooved concrete in the lower town and a covered bridge from its top to the upper square (towards +y)."""
    P = Prefab(12, 2 * ponte + 12, 74, seed=3); b = P.b; w, d, H = 9., 8.4, 66.; z = DESN
    P.solid(0, 0, 4.4, w, d, z - 4.4); P.solid(0, 0, z + 4.2, w, d, H - z - 4.2)
    # foot: a hall one walks into, with the ticket window and the doors of the cabins
    for s in (-1, 1): P.solid(s * (w / 2 + .9), 0, 0, 2.6, d + 3, 4.4); b.box((s * (w / 2 + .9), 0, 2.2), (2.6, d + 3, 4.4), CR, .04, 1)
    b.box((0, 0, 4.7), (w + 5., d + 3.6, .7), CR2, .05, 1); P.solid(0, 0, 4.35, w + 5., d + 3.6, .7); b.box((0, d / 2 + 1.2, 2.2), (w - .8, .5, 4.4), CR); P.solid(0, d / 2 + 1.2, 0, w, .6, 4.4); b.box((0, 0, .06), (w + 4.6, d + 5., .12), GRAN); P.solid(0, 0, 0, w + 4.6, d + 5., .12)
    F = Face(b, (-w / 2 + .4, d / 2 + .94, .12), (1, 0, 0), L)
    for i in range(3): x = 1.6 + i * 2.5; F.box(x - .85, 0, x + .85, 2.5, 0, .06, METAL); F.box(x - .02, 0, x + .02, 2.45, .06, .08, DARK); F.box(x - 1.05, 2.5, x + 1.05, 2.75, 0, .12, BRASS); F.rect(x - .25, 2.85, x + .25, 3.05, LAMP, .03)
    T = Face(b, (-(w + 5) / 2, -d / 2 - 1.8, 4.35), (1, 0, 0), L); P.sign(T, 2.2, .06, w + 2.8, .64, .03, 'nome'); P.light((0, -1, 3.8), 'fff0d4', 10); P.light((0, -d / 2 - 4, 4), 'fff0d4', 11)
    # shaft: grooves, bands, tall windows between them
    for q, Q in enumerate(faces(b, w, d, 0, 0, 5.0)):
        l = Q.L; h = H - 5.; Q.rect(0, 0, l, h, CR) if q in (1, 3) or L else None
        if q in (0, 2) or L: 
            for i in range(3): x = l * (i + .5) / 3; Q.glass(x - .62, 1.2, x + .62, z - 7, .02 if L else -.0, GLT, 'fachada', floors=16, sp=.18, spc=1)
        if q in (0, 2) and not L: [Q.rect(a, 0, c, h, CR) for a, c in ((0, l / 6 - .62), (l / 6 + .62, l / 2 - .62), (l / 2 + .62, l * 5 / 6 - .62), (l * 5 / 6 + .62, l))]; [Q.rect(l * (i + .5) / 3 - .62, a, l * (i + .5) / 3 + .62, c, CR) for i in range(3) for a, c in ((0, 1.2), (z - 7, h))]
        if L < 2:
            n = 7 if q % 2 == 0 else 5; [Q.box(l * i / n - .16, 0, l * i / n + .16, h - 1.6, 0, .34, CR2, ('bottom',)) for i in range(n + 1)]; [Q.box(-.3, e, l + .3, e + .45, 0, .5, CR) for e in (z - 6.2, h - 2.4, h - .9)]
        else: Q.box(-.3, h - 1.2, l + .3, h, 0, .5, CR2)
    b.box((0, 0, H + .4), (w - 1.6, d - 1.6, 1.0), CR, .05, 1); b.box((0, 0, H + 1.5), (w - 4, d - 4, 1.4), CR2, .05, 1); b.tube([(0, 0, H + 2), (0, 0, H + 7)], .07, METAL, 6)
    # upper hall inside the shaft and the bridge
    b.box((0, 0, z - .2), (w, d, .4), CR); P.solid(0, 0, z - .4, w, d, .4); y0, y1 = d / 2, ponte; bw = 5.4
    b.box((0, (y0 + y1) / 2, z - .3), (bw, y1 - y0, .6), CR2, .04, 1); P.solid(0, (y0 + y1) / 2 , z - .6, bw, y1 - y0 + .4, .6); b.add([(-bw / 2 + .2, y0 - 7, z + .012), (bw / 2 - .2, y0 - 7, z + .012), (bw / 2 - .2, y1, z + .012), (-bw / 2 + .2, y1, z + .012)], [(0, 1, 2, 3)], Mat('8a5a42', .5)); n = 12
    for s in (-1, 1):
        x = s * (bw / 2 - .1); P.solid(x, (y0 + y1) / 2, z, .25, y1 - y0, 1.15); b.box((x, (y0 + y1) / 2, z + .55), (.2, y1 - y0, 1.1), CR); b.box((x, (y0 + y1) / 2, z + 1.13), (.34, y1 - y0, .08), CR2) if L < 2 else None
        for i in range(n + 1): y = y0 + (y1 - y0) * i / n; b.box((x, y, z + 2.2), (.26, .5, 2.4), CR)
        b.box((x, (y0 + y1) / 2, z + 3.6), (.3, y1 - y0, .5), CR); q = s * bw / 2
        if L == 0: [b.box((x, y0 + (y1 - y0) * (i + .5) / n, z + 3.25), (.2, .1, .4), CR2) for i in range(n)]
        P.solid(s * (w / 2 - .15), 0, z, .3, d, 4); b.box((s * (w / 2 - .15), 0, z + 2), (.28, d - .2, 4.), CR)
    P.solid(0, -d / 2 + .15, z, w, .3, 4); I = Face(b, (w / 2 - .3, -d / 2 + .05, z), (-1, 0, 0), L); I.rect(0, 0, w - .6, 4.1, CR, 0) if L < 2 else None
    if L < 2: # cabin doors upstairs, on the side of the sea
        for i in range(3): x = 1.7 + i * 2.5; I.box(x - .85, 0, x + .85, 2.5, 0, .06, METAL); I.box(x - .02, 0, x + .02, 2.45, .06, .08, DARK); I.rect(x - .25, 2.85, x + .25, 3.05, LAMP, .03)
        for s in (-1, 1): E = Face(b, (-w / 2, d / 2, z), (1, 0, 0), L); E.rect(0 if s < 0 else (w + bw) / 2, 0, (w - bw) / 2 if s < 0 else w, 4.1, CR, .01)
    b.box((0, (y0 + y1) / 2, z + 3.95), (bw + .5, y1 - y0 + .6, .24), CR2, .03, 1); P.solid(0, (y0 + y1) / 2, z + 3.8, bw + .5, y1 - y0, .3); [P.light((0, y, z + 3.4), 'ffecc8', 9) for y in (0, y0 + 10, y0 + 24, y0 + 36)]
    yt = 27.; b.box((0, yt, (z - .6) / 2), (6.6, 6., z - .6), CR); P.solid(0, yt, 0, 6.6, 6., z - .6) # second tower against the cliff
    if L < 2:
        for Q in faces(b, 6.6, 6., 0, yt, 0): [Q.box(Q.L * i / 5 - .14, 8, Q.L * i / 5 + .14, z - 1.4, 0, .28, CR2) for i in range(6)]
    P.d = 2 * ponte; return P


def farol_b(L):
    """Lighthouse in black and white on the terrace of a small star fort. A flight of stairs leads up to a gap in the parapet."""
    P = Prefab(44, 50, 38, seed=4); b = P.b; n = 5; h = 6.4; A = []
    for k in range(n * 2): a = math.pi * (k + .5) / n - math.pi / 2; r = 20.5 if k % 2 else 13.8; A.append((r * math.cos(a), r * math.sin(a)))
    B_ = [(x * .93, y * .93) for x, y in A]; m = len(A); em = lambda a, c, u: (a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u); D_ = [(x * .93, y * .93) for x, y in B_]
    for i in range(m):
        p, q, r, s = A[i], A[(i + 1) % m], B_[(i + 1) % m], B_[i]; b.add([(*p, 0), (*q, 0), (*r, h), (*s, h)], [(0, 1, 2, 3)], BRANCO); b.tube([(*p, .3), (*q, .3)], .25, PEDRA2, 5, caps=False) if L < 2 else None; vao = 1.75 / math.dist(r, s) if i == m - 1 else 0
        P.casco([(0, 0, -2), (0, 0, h), (*p, -2), (*q, -2), (*p, 0), (*q, 0), (*r, h), (*s, h)])
        for u0, u1 in ((0, .5 - vao), (.5 + vao, 1)) if vao else ((0, 1),): # the parapet
            f0, f1, d0, d1 = em(s, r, u0), em(s, r, u1), em(D_[i], D_[(i + 1) % m], u0), em(D_[i], D_[(i + 1) % m], u1); V = [(*f0, h), (*f1, h), (*f1, h + 1.1), (*f0, h + 1.1), (*d1, h + 1.1), (*d0, h + 1.1), (*d0, h), (*d1, h)]; b.add(V, [(0, 1, 2, 3), (3, 2, 4, 5), (6, 5, 4, 7)] + ([(1, 7, 4, 2)] if u1 < 1 else []) + ([(6, 0, 3, 5)] if u0 > 0 else []), BRANCO); P.casco(V); b.tube([(*f0, h - .1), (*f1, h - .1)], .16, PEDRA2, 6 if L == 0 else 4, caps=False)
        if i % 2 and L < 2: # sentry box on every point
            x, y = p[0] * .94, p[1] * .94; b.revolve([(.0, h - 1.6), (.95, h - .2), (.95, h + 2.2), (1.15, h + 2.3), (.0, h + 3.6)], BRANCO, 10 if L == 0 else 6, 'z', (x, y, 0)); b.sphere((x, y, h + 3.7), .16, PEDRA2, 4, 6); P.solid(x, y, h, 1.7, 1.7, 2.4)
    b.add([(x * .93, y * .93, h) for x, y in B_], [tuple(range(m))], PEDRA)
    # the stairs stand outside, square to the wall, and end at the gap
    s, r = np.array(B_[-1]), np.array(B_[0]); u = (r - s) / np.linalg.norm(r - s); o = np.array((u[1], -u[0])); t1 = em(s, r, .5) + o * .15; t0 = t1 + o * 10.4; nd = 37; z0 = -.35; ang = math.atan2(u[1], u[0]); g_ = [em(s, r, .5 - .155), em(s, r, .5 + .155), em(D_[-1], D_[0], .5 + .155), em(D_[-1], D_[0], .5 - .155)]
    stairs(b, (*t0, z0), (*t1, h), 3.2, PEDRA2, nd); b.add([(*g_[0], h + .004), (*g_[1], h + .004), (*g_[2], h + .004), (*g_[3], h + .004)], [(0, 1, 2, 3)], PEDRA)
    for i in range(nd): c = t0 + (t1 - t0) * (i + .5) / nd; P.solid(c[0], c[1], -1.2, 3.2, 10.4 / nd + .01, z0 + (h - z0) * (i + 1) / nd + 1.2, ang)
    for e in (-1, 1): # masonry sides that climb with the steps
        q0, q1 = t0 + u * e * 1.75, t1 + u * e * 1.75; V = [(*(q + u * w), z) for w in (-.15, .15) for q, z in ((q0, -1.), (q1, -1.), (q1, h + .95), (q0 , z0 + 1.05))]; b.add(V, [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (4, 0, 3, 7), (1, 5, 6, 2)], BRANCO); P.casco(V)
        if L < 2: b.tube([(*q0, z0 + 1.08), (*q1, h + .98)], .17, PEDRA2, 6 if L == 0 else 4); b.box((*q0, z0 + .75), (.55, .55, 1.6), PEDRA2, .04, 1, None); b.sphere((*q0, z0 + 1.75), .24, PEDRA2, 5 if L == 0 else 4, 8 if L == 0 else 6)
    # the tower
    H, r0, r1 = 24., 3.5, 2.55; nb = 5; k = 28 if L == 0 else 14 if L == 1 else 8; rr = lambda t: r0 + (r1 - r0) * t; z = h + H; roda = np.arange(20) * math.pi / 10; [P.casco([(q * math.cos(a), q * math.sin(a), zz) for q, zz in pf for a in roda]) for pf in (((r0, h), (r1, z)), ((r1, z), (3.5, z + .5), (3.5, z + .75)), ((1.75, z + .7), (1.75, z + 3.6), (2., z + 3.6), (.3, z + 5.7)))]
    for i in range(nb): b.revolve([(rr(i / nb), h + H * i / nb), (rr((i + 1) / nb), h + H * (i + 1) / nb)], BRANCO if i % 2 else PRETO, k, 'z', (0, 0, 0))
    b.revolve([(r1, 0), (3.5, .5), (3.5, .75), (0, .75)], BRANCO, k, 'z', (0, 0, z)); b.revolve([(1.75, 0), (1.75, .7)], BRANCO, k, 'z', (0, 0, z + .7)); b.revolve([(1.62, 0), (1.62, 2.3)], Mat('bfe3ea', .08), k, 'z', (0, 0, z + 1.4)); b.revolve([(2.0, 0), (1.9, .25), (1.2, 1.1), (.3, 1.6), (.3, 2.0), (0, 2.1)], VERMB, k, 'z', (0, 0, z + 3.6)); b.sphere((0, 0, z + 2.5), .7, Mat('fff2c0', .3, 0, 'lamp'), 6, 10)
    if L < 2: [b.tube([(3.4 * math.cos(a), 3.4 * math.sin(a), z + u) for a in np.linspace(0, 2 * math.pi, 25 if L == 0 else 13)], .03, METAL, 5 if L == 0 else 3, caps=False) for u in (1.2, 1.75)]; [b.tube([(3.4 * math.cos(a), 3.4 * math.sin(a), z + .7), (3.4 * math.cos(a), 3.4 * math.sin(a), z + 1.75)], .022, METAL, 4, caps=False) for a in np.arange(16) * math.pi / 8]; [b.tube([(1.66 * math.cos(a), 1.66 * math.sin(a), z + 1.4), (1.66 * math.cos(a), 1.66 * math.sin(a), z + 3.7)], .05, BRANCO, 4, caps=False) for a in np.arange(10) * math.pi / 5]
    F = Face(b, (-.8, -r0 + .02, h), (1, 0, 0), L); F.box(-.25, 0, 1.85, 2.7, -.3, .25, PEDRA2); F.rect(0, 0, 1.6, 2.35, WOODD, .26); [Face(b, (-.4, -rr(t) + .03, h + H * t), (1, 0, 0), L).glass(0, 0, .8, 1.2, .02, GL, 'liso', 1, 0, 1) for t in (.3, .5, .7)] if L < 2 else None
    P.light((0, 0, z + 2.5), 'fff0c0', 12); P.light((0, -14, h + 3), 'ffe8c4', 12); P.x['farol'] = [0, z + 2.5, 0]; return P


def forte_r(L):
    """Round fort that stands in the sea: ring wall with cannon, inner ring, sentry boxes; one enters by the pier."""
    P = Prefab(76, 76, 17, seed=5); b = P.b; R0, R1, h = 36., 27.5, 9.; n = 64 if L == 0 else 32 if L == 1 else 16; g0 = math.radians(5.2) # half opening of the gate, at the front (-y)
    ang = lambda k: -math.pi / 2 + g0 + (2 * math.pi - 2 * g0) * k / n
    def anel(r0, r1, z0, z1, m, mt, talude=0.):
        P0 = [(math.cos(ang(k)), math.sin(ang(k))) for k in range(n + 1)]; V = [(c * (r0 + talude), s * (r0 + talude), z0) for c, s in P0] + [(c * r0, s * r0, z1) for c, s in P0] + [(c * r1, s * r1, z1) for c, s in P0] + [(c * r1, s * r1, z0) for c, s in P0]; q = n + 1
        b.add(V, [(k, k + 1, q + k + 1, q + k) for k in range(n)], m); b.add(V, [(q + k, q + k + 1, 2 * q + k + 1, 2 * q + k) for k in range(n)], mt); b.add(V, [(2 * q + k, 2 * q + k + 1, 3 * q + k + 1, 3 * q + k) for k in range(n)], m); b.add(V, [(0, q, 2 * q, 3 * q), (3 * q + n, 2 * q + n, q + n, n)], m)
    anel(R0, R1, -2.5, h, BRANCO, PEDRA, 2.2); anel(R0, R0 - 1.4, h, h + 1.5, BRANCO, PEDRA2); b.revolve([(R0 + .25, h - .25), (R0 + .35, h), (R0 + .05, h + .15)], PEDRA2, n, 'z', (0, 0, 0)) if L < 2 else None
    for i in range(28):
        a = -math.pi / 2 + g0 + (2 * math.pi - 2 * g0) * (i + .5) / 28; l = 2 * math.pi * R0 / 28 + .3; P.solid(((R0 + R1) / 2 + .6) * math.cos(a), ((R0 + R1) / 2 + .6) * math.sin(a), -2.5, R0 - R1 + 1.2, l, h + 2.5, a); P.solid((R0 - .7) * math.cos(a), (R0 - .7) * math.sin(a), h, 1.4, l, 1.5, a)
    # the gate: its arch, the passage, the stair up to the walkway
    F = Face(b, (-3.4, -R0 - .9, 0), (1, 0, 0), L); F.box(0, -2, 1.1, 5.2, -8, .4, PEDRA2, ('top',)); F.box(5.7, -2, 6.8, 5.2, -8, .4, PEDRA2, ('top',)); F.box(0, 5.2, 6.8, h + 2.6, -8, .4, PEDRA2); [P.solid(s * 2.85, -R0 + 3.4, 0, 1.1, 9, h) for s in (-1, 1)]; P.solid(0, -R0 + 3.4, 5.2, 6.8, 9, h - 2.6)
    if L < 2: F.b.tube([F.p(3.4 + 2.35 * math.cos(t), 3.0 + 2.2 * math.sin(t), .45) for t in np.linspace(0, math.pi, 11)], .28, PEDRA, 6 if L == 0 else 4); b.add([F.p(1.1 + 4.6 * (.5 + .5 * math.cos(t)), 3.0 + 2.2 * math.sin(t), .3) for t in np.linspace(0, math.pi, 9)] + [F.p(1.1, 5.3, .3), F.p(5.7, 5.3, .3)], [tuple(range(9)) + (9, 10)], PEDRA2) if False else None; P.sign(F, 1.2, 5.6, 5.6, 6.6, .42, 'nome')
    b.revolve([(R1 + .5, .0), (0, .0)], PEDRA, n, 'z', (0, 0, .02)); b.add([(-2.3, -R0 - 1, .02), (2.3, -R0 - 1, .02), (2.3, -R1 + 1, .02), (-2.3, -R1 + 1, .02)], [(0, 1, 2, 3)], PEDRA); P.solid(0, 0, -2.5, 2 * R1 * .72, 2 * R1 * .72, 2.52); P.solid(0, 0, -2.5, 2 * R1 * .98, 2 * R1 * .2, 2.52); P.solid(0, 0, -2.5, 2 * R1 * .2, 2 * R1 * 1.02, 2.52); [P.solid(0, 0, -2.5, 2 * R1 * .9, 2 * R1 * .4, 2.52, a) for a in (.35, -.35, math.pi / 2 + .35, math.pi / 2 - .35)]; P.solid(0, -(R0 + R1) / 2 - .6, -2.5, 4.6, R0 - R1 + 3, 2.52)
    stairs(b, (6.5, -R1 + 1.6, 0), (16.5, -R1 + 6.8, h), 2.4, PEDRA2, 48, True); d = np.array((10., 5.2)) / math.hypot(10, 5.2); l = math.hypot(10, 5.2); [P.solid(6.5 + d[0] * l * (i + .5) / 48, -R1 + 1.6 + d[1] * l * (i + .5) / 48, 0, l / 48 + .02, 2.4, h * (i + 1) / 48, math.atan2(d[1], d[0])) for i in range(48)]; q = np.array((16.5, -R1 + 6.8)) + d * 1.6; b.box((q[0], q[1], h - .2), (4.2, 3.4, .4), PEDRA2, 0, 1, math.atan2(d[1], d[0])) if False else None; P.solid(q[0] + .6, q[1] - .6, h - .5, 5., 4., .5); b.add([(q[0] - 1.9, q[1] - 2.6, h), (q[0] + 3.1, q[1] - 2.6, h), (q[0] + 3.1, q[1] + 1.4, h), (q[0] - 1.9, q[1] + 1.4, h)], [(0, 1, 2, 3)], PEDRA)
    # inner ring: barracks with a roof one looks down on, a well
    k = 40 if L == 0 else 20 if L == 1 else 10; b.revolve([(13.5, 0), (13.5, 5.4), (14.0, 5.6), (14.0, 5.9), (9.5, 7.6), (5.4, 5.9), (5.0, 5.6), (5.4, 5.4), (5.4, 0)], BRANCO, k, 'z', (0, 0, 0)); b.revolve([(14.1, 5.92), (9.5, 7.66), (5.0, 5.92)], TILE, k, 'z', (0, 0, 0)); [P.casco([(r_ * math.cos(a + e), r_ * math.sin(a + e), z_) for e in (-math.pi / 16, 0, math.pi / 16) for r_, z_ in ((5.4, 0), (5.4, 5.5), (9.5, 7.6), (13.5, 5.5), (13.5, 0))]) for a in np.arange(16) * math.pi / 8]
    if L < 2:
        for i in range(12): a = i * math.pi / 6 + math.pi / 12; u = (-math.sin(a), math.cos(a), 0); c = (13.5 * math.cos(a) * .999, 13.5 * math.sin(a) * .999); Q = Face(b, (c[0] - u[0] * .8, c[1] - u[1] * .8, 0), u, L); Q.box(-.2, 0, 1.8, 2.7, -.3, .14, PEDRA2) if i % 3 == 0 else Q.box(.1, 1.1, 1.5, 2.7, -.3, .14, PEDRA2); Q.rect(0, 0, 1.6, 2.5, GREEN, .15) if i % 3 == 0 else Q.glass(.3, 1.3, 1.3, 2.5, .15, GL, 'casa', 2, 1, 1)
        for i in range(10): # cannon in the embrasures
            a = -math.pi / 2 + math.radians(28) + (2 * math.pi - math.radians(56)) * i / 9; c, s = math.cos(a), math.sin(a); r = R0 - 3.0; b.tube([(r * c - c * .9, r * s - s * .9, h + .75), (r * c + c * 1.7, r * s + s * 1.7, h + .95)], [.26, .16], PRETO, 10 if L == 0 else 5); b.box((r * c, r * s, h + .4), (1.7, .7, .45), WOODD, .04, 1, None) if False else [b.revolve([(.0, -.09), (.34, -.09), (.34, .09), (0, .09)], WOODD, 10 if L == 0 else 6, 'x', (r * c - s * e * .42, r * s + c * e * .42, h + .34)) for e in (-1, 1)]; P.solid(r * c, r * s, h, 2.4, 1., 1.1, a)
        for i in range(6): a = i * math.pi / 3 + math.pi / 6; x, y = (R0 - .4) * math.cos(a), (R0 - .4) * math.sin(a); b.revolve([(.0, h - 2.2), (1.15, h - .4), (1.15, h + 2.5), (1.4, h + 2.65), (.0, h + 4.4)], BRANCO, 12 if L == 0 else 7, 'z', (x, y, 0)); b.sphere((x, y, h + 4.5), .2, PEDRA2, 4, 6)
        b.revolve([(1.5, 0), (1.5, .9), (1.2, .9), (1.2, .1), (0, .1)], PEDRA2, 14, 'z', (0, 0, 0)); P.solid(0, 0, 0, 3, 3, .9)
    P.light((0, -R1 + 4, 4), 'ffe2b0', 14); P.light((0, -R0 - 3, 4), 'ffe2b0', 12); return P


def trio(L):
    """Carnival lorry: a wall of loudspeakers on wheels with the band's stage on its roof."""
    P = Prefab(3.4, 17.5, 7.2, seed=6); b, rg = P.b, P.rg; w, l = 3.2, 13.4; y0 = -3.4; COR = [Mat(c, .4) for c in ('e8297b', 'f2c028', '1fa3b8', '7a2fb0', 'f26a21')]; N = 12 if L == 0 else 7
    # cab in front (-y), chassis, wheels
    b.box((0, -6.9, 1.75), (2.5, 2.3, 2.3), COR[4], .18, 2); b.box((0, -7.75, .95), (2.45, .8, .9), COR[4], .12, 2); F = Face(b, (-1.1, -8.07, 1.9), (1, 0, 0), L); F.glass(0, 0, 2.2, .95, .02, GLT, 'liso', 2, 0, 3); [F.rect(e - .22, -.72, e + .22, -.45, LAMP, .08) for e in (.25, 1.95)]; F.box(.5, -.95, 1.7, -.35, 0, .06, METAL); b.box((0, -8.2, .55), (2.5, .18, .34), METAL, .04, 1)
    for s in (-1, 1): Face(b, (s * 1.26, -7.6 if s > 0 else -6.1, 1.9), (0, s, 0), L).glass(0, 0, 1.5, .85, .01, GLT, 'liso', 1, 0, 3); [b.revolve([(.0, -.18), (.5, -.18), (.55, -.1), (.55, .1), (.5, .18), (0, .18)], RUBB, N + 4, 'x', (s * 1.2, y, .55)) for y in (-6.9, .8, 2.1, 7.0, 8.3)]; [b.revolve([(.0, -.2), (.28, -.2), (.28, .2), (0, .2)], METAL, N, 'x', (s * 1.2, y, .55)) for y in (-6.9, .8, 2.1, 7.0, 8.3)]
    P.solid(0, -6.9, 0, 2.6, 3.2, 3.); zc = 3.05; b.box((0, 1.6, .95), (w - .3, l, .4), DARK); b.box((0, 1.6, zc), (w, l, 4.0), DARK, .04, 1); P.solid(0, 1.6, 0, w, l, 5.05)
    # loudspeakers on both sides and at the back
    fl = [(Face(b, (w / 2, 1.6 - l / 2, 1.05), (0, 1, 0), L), l), (Face(b, (-w / 2, 1.6 + l / 2, 1.05), (0, -1, 0), L), l), (Face(b, (w / 2, 1.6 + l / 2, 1.05), (-1, 0, 0), L), w)]
    for F, q in fl:
        nx = round(q / 1.1); F.rect(0, 0, q, .5, COR[0], .02); F.rect(0, 3.5, q, 4.0, COR[1], .02)
        for i in range(nx):
            for j in range(3):
                x, z = q * (i + .5) / nx, 1.0 + j * .99
                if L == 2: continue
                F.box(x - .5, z - .46, x + .5, z + .46, 0, .05, Mat('2a2b2e', .6)); r = .38 if (i + j) % 3 else .2; F.b.add([F.p(x, z, .0 + .02)] + [F.p(x + r * math.cos(a), z + r * math.sin(a), .07) for a in np.linspace(0, 2 * math.pi, N + 1)], [(0, k + 1, k + 2) for k in range(N)], Mat('111214', .5)); F.b.add([F.p(x, z, .1)] + [F.p(x + r * .36 * math.cos(a), z + r * .36 * math.sin(a), .06) for a in np.linspace(0, 2 * math.pi, 9)], [(0, k + 1, k + 2) for k in range(8)], METAL)
                if L == 0: F.b.tube([F.p(x + r * math.cos(a), z + r * math.sin(a), .07) for a in np.linspace(0, 2 * math.pi, N + 1)], .025, METAL, 4, caps=False)
    if L < 2: # painted waves and the name
        for F, q in fl[:2]: P.sign(F, 3.2, 3.52, 10.2, 3.98, .03, 'nome')
        # stage on the roof: rail, amplifiers, lights, drum kit
        z = 5.05; [b.tube([(-w / 2 + .05, 1.6 - l / 2 + .1, z + u), (w / 2 - .05, 1.6 - l / 2 + .1, z + u), (w / 2 - .05, 1.6 + l / 2 - .1, z + u), (-w / 2 + .05, 1.6 + l / 2 - .1, z + u), (-w / 2 + .05, 1.6 - l / 2 + .1, z + u)], .025, METAL, 5, caps=False) for u in (.55, 1.1)]
        for i in range(12): [b.tube([(s * (w / 2 - .05), 1.6 - l / 2 + .1 + (l - .2) * i / 11, z), (s * (w / 2 - .05), 1.6 - l / 2 + .1 + (l - .2) * i / 11, z + 1.1)], .022, METAL, 4, caps=False) for s in (-1, 1)]
        for y in (-4.6, 7.8): [b.tube([(s * 1.45, y, z), (s * 1.45, y, z + 2.6)], .05, METAL, 5) for s in (-1, 1)]; b.tube([(-1.45, y, z + 2.6), (1.45, y, z + 2.6)], .05, METAL, 5); [b.box((x, y, z + 2.45), (.22, .22, .24), Mat(c, .4, 0, 'lamp', .5)) for x, c in ((-1.1, 'ff4d8d'), (-.55, '4de1ff'), (0, 'ffe14d'), (.55, '7dff6a'), (1.1, 'ff8c42'))]
        for x, y, r, h_ in ((-.5, 5.2, .34, .36), (.35, 5.4, .26, .3), (0, 6.1, .42, .5), (-.75, 5.9, .24, .7)): b.revolve([(.0, 0), (r, 0), (r, h_), (0, h_)], COR[3], N, 'z', (x, y, z + .12)); b.revolve([(.0, .01), (r * .96, .01)], BRANCO, N, 'z', (x, y, z + .12 + h_))
        [b.box((x, 6.95, z + .7), (.8, .5, 1.4), DARK, .03, 1) for x in (-1, 0, 1)]; [(b.tube([(x, -3.6, z), (x, -3.6, z + 1.5)], .015, METAL, 4), b.sphere((x, -3.6, z + 1.53), .05, PRETO, 4, 6)) for x in (-.8, .1, .9)]
        n = 22 if L == 0 else 10; [b.add([(s * (w / 2 + .02), 1.6 - l / 2 + l * i / n, 5.05), (s * (w / 2 + .02), 1.6 - l / 2 + l * (i + 1) / n, 5.05), (s * (w / 2 + .02), 1.6 - l / 2 + l * (i + .5) / n, 4.72)], [(0, 1, 2), (2, 1, 0)], COR[i % 5]) for i in range(n) for s in (-1, 1)]
    P.light((0, -4.5, 6.8), 'ff7ab0', 9); P.light((0, 7.8, 6.8), '7ad8ff', 9); P.solid(0, 1.6 - l / 2 + .1, 5.05, w, .15, 1.1); P.solid(0, 1.6 + l / 2 - .1, 5.05, w, .15, 1.1); [P.solid(s * (w / 2 - .05), 1.6, 5.05, .12, l, 1.1) for s in (-1, 1)]; return P


def mercado_b(L):
    """Craft market by the water: ochre walls, two storeys of arches, a round end. The ground floor is open to visitors."""
    P = Prefab(54, 32, 16, seed=7); b, rg = P.b, P.rg; X, Y, h1, H = 21., 14., 5.4, 11.; cx = -4. # rectangle x in [-25, 17], round end at the right
    x0, x1 = cx - X, cx + X; b.box((0, 0, .1), (54, 30, .2), GRAN); P.solid(0, 0, 0, 54, 30, .2); PI = Mat('b98e63', .55); n = 13 if L == 0 else 7; R_ = Y - .2
    arc = [(x1 + (R_ * .72) * math.cos(t), R_ * math.sin(t)) for t in np.linspace(-math.pi / 2, math.pi / 2, n)]
    def parede(F, l, k, lado):
        m = max(1, round(l / 4.6)); ho = []
        for i in range(m): x = l * (i + .5) / m; ho.append((x - 1.35, 0 if (lado in (0, 2) and i % 2 == (m // 2) % 2) or (lado == 3 and i == m // 2) else 1.0, x + 1.35, 4.2, 1.35))
        F.wall(0, 0, l, h1, ho, OCRE, L, .5); F.wall(0, h1, l, H, [(x0_ + .3, h1 + 1.0, x1_ - .3, H - 1.0, 1.05) for x0_, _, x1_, _, _ in ho], OCRE, L, .25)
        for a, z_, c, t, r in ho:
            if L: F.rect(a, z_, c, t, DARK, .02)
            elif z_ > 0: F.glaze(a, z_, c, t, rg, L, .3, 3, 2, BRANCO, .06, r, GL, BRANCO, ty='loja')
            if L == 0: F.b.tube([F.p((a + c) / 2 + 1.5 * math.cos(q), t - r + 1.5 * math.sin(q), .05) for q in np.linspace(0, math.pi, 11)], .12, BRANCO, 5); F.glaze(a + .3, h1 + 1.0, c - .3, H - 1.0, rg, L, .2, 2, 2, BRANCO, .06, 1.05, GL, BRANCO)
        for i in range(m + 1): x = l * i / m; F.box(max(0, x - .35), 0, min(l, x + .35), H - .4, 0, .22, BRANCO) if L < 2 else None
        F.box(0, h1 - .1, l, h1 + .35, 0, .34, BRANCO); F.box(0, H - .5, l, H, 0, .5, BRANCO); F.box(0, H, l, H + .9, -.3, .1, OCRE)
        if L < 2: I = Face(b, F.p(l, 0, -.5), -F.u, L); I.wall(0, 0, l, h1 - .3, [(l - c, z_, l - a, t, r) for a, z_, c, t, r in ho], BRANCO, L, .02)
        ps = sorted((h for h in ho if h[1] == 0), key=lambda h: h[0]); ed = [0.] + [v for h in ps for v in (h[0], h[2])] + [l]
        for a, c in zip(ed[::2], ed[1::2]): q = F.p((a + c) / 2, 0, -.25); P.solid(q[0], q[1], 0, abs(F.u[0]) * (c - a) + abs(F.u[1]) * .6, abs(F.u[1]) * (c - a) + abs(F.u[0]) * .6, h1)
    parede(Face(b, (x0, -Y, .2), (1, 0, 0), L), 2 * X, 0, 0); parede(Face(b, (x1, Y, .2), (-1, 0, 0), L), 2 * X, 0, 2); parede(Face(b, (x0, Y, .2), (0, -1, 0), L), 2 * Y, 0, 3)
    for p, q in zip(arc, arc[1:]): p, q = np.array(p), np.array(q); u = q - p; l = np.linalg.norm(u); Q = Face(b, (*p, .2), (*u / l, 0), L); Q.rect(0, 0, l, H, OCRE); Q.glass(l * .2, .8, l * .8, 3.6, .02, GL, 'loja', 2, 1, 1); Q.glass(l * .25, h1 + 1.2, l * .75, H - 1.2, .02, GL, 'casa', 1, 1, 1); Q.box(0, h1 - .1, l, h1 + .35, 0, .34, BRANCO, ('left', 'right')); Q.box(0, H - .5, l, H, 0, .5, BRANCO, ('left', 'right')); Q.box(0, H, l, H + 1.12, -.3, .1, OCRE, ('left', 'right')); m = (p + q) / 2; P.solid(m[0], m[1], 0, l + .1, .6, H, math.atan2(u[1], u[0])); Face(b, (*q, .2), (*-u / l, 0), L).rect(0, 0, l, h1 - .3, BRANCO, .25) if L < 2 else None
    c = [(x0 - .6, -Y - .6), (x1, -Y - .6), *[(x * 1.03, y * 1.045) for x, y in arc], (x1, Y + .6), (x0 - .6, Y + .6)]; z = H + 1.1; k = len(c); r1, r2 = (x0 + 10, 0, z + 3.6), (x1 - 1, 0, z + 3.6); V = [(*p, z) for p in c] + [r1, r2]; b.add(V, [(0, 1, k + 1, k)] + [(i, i + 1, k + 1) for i in range(1, k - 2)] + [(k - 2, k - 1, k, k + 1), (k - 1, 0, k)], TILE); P.solid(cx, 0, h1, 2 * X, 2 * Y - 1, H - h1 + 1.2); P.solid(cx, 0, H + 1, 2 * X - 8, 14, 3)
    if L < 2:
        b.add([(x0 + .5, -Y + .5, .21), (x1, -Y + .5, .21), *[(x * .985, y * .97, .21) for x, y in arc], (x1, Y - .5, .21), (x0 + .5, Y - .5, .21)], [tuple(range(len(arc) + 4))], PI); b.add([(x0 + .4, -Y + .4, h1 - .05), (x1, -Y + .4, h1 - .05), *[(x * .99, y * .98, h1 - .05) for x, y in arc], (x1, Y - .4, h1 - .05), (x0 + .4, Y - .4, h1 - .05)], [tuple(range(len(arc) + 4))[::-1]], WOODL)
        for x in np.linspace(x0 + 6, x1 - 2, 6):
            for y in (-5, 5): b.box((x, y, h1 / 2), (.6, .6, h1), BRANCO, .03, 1); b.box((x, y, h1 - .4), (1.0, 1.0, .5), OCRE); P.solid(x, y, 0, .6, .6, h1)
            b.box((x, 0, h1 - .3), (.35, 2 * Y - 1, .4), WOOD)
        P.olho(*[(x, y, 1.9) for x in (-20., -4., 12.) for y in (-10., 0., 10.)], (19., 0, 1.9)); [P.light((x, 0, h1 - 1.0), 'ffe6bc', 13) for x in (-19, -8, 3, 14)]
    Q = Face(b, (cx - 6, -Y - .56, H - .3), (1, 0, 0), L); Q.box(0, 0, 12, 1.9, -.3, .1, BRANCO); P.sign(Q, .5, .25, 11.5, 1.6, .12, 'nome'); return P


def saveiro(L):
    """Trading sloop of the bay: broad wooden hull, raked mast, one tall sail."""
    P = Prefab(3.6, 12, 14); b = P.b; n = 15 if L == 0 else 8; T_ = np.linspace(-1, 1, n); AZC_, V_ = Mat('1f6fa8', .5), Mat('f0ead6', .85); G = []
    for t in T_: w = 1.65 * (1 - abs(t) ** 2.6 * (1 if t < 0 else .62)) + .04; y = t * 5.4; k = .55 * t * t + (.5 * max(0, -t) ** 3); G.append([(-w, y, .95 + k), (-w * .86, y, .35 + k * .6), (-w * .45, y, -.35), (0, y, -.6 + .35 * abs(t)), (w * .45, y, -.35), (w * .86, y, .35 + k * .6), (w, y, .95 + k)])
    G = np.array(G); b.grid(G[:, :2], AZC_, flip=False); b.grid(G[:, 1:6], Mat('8a4f2c', .7), flip=False); b.grid(G[:, 5:], AZC_, flip=False); b.add([tuple(p) for p in G[-1]], [tuple(range(7))], WOOD); D = np.array([[g[0] + (.12, 0, -.28), g[6] - (.12, 0, .28)] for g in G]); b.grid(D, WOODL, flip=True); b.tube([tuple(g[0] + (0, 0, .02)) for g in G], .06, BRANCO, 5 if L == 0 else 3, caps=False); b.tube([tuple(g[6] + (0, 0, .02)) for g in G], .06, BRANCO, 5 if L == 0 else 3, caps=False)
    b.tube([(0, -1.4, .3), (0, -.9, 6), (0, -.2, 12.6)], [.13, .1, .05], WOODL, 8 if L == 0 else 4); b.tube([(0, -1.1, 1.9), (0, 5.2, 2.4)], [.07, .05], WOODL, 6 if L == 0 else 3); m = 8 if L == 0 else 4; S = []
    for i in range(m + 1): u = i / m; a = np.array((0, -1.05 + .75 * u, 2.1 + 9.8 * u)); c = np.array((0, 5.0 - 3.6 * u, 2.5 + 8.6 * u)); S.append([tuple(a + (c - a) * v + np.array((.55 * math.sin(v * math.pi) * (1 - .4 * u), 0, 0))) for v in np.linspace(0, 1, m + 1)])
    b.grid(np.array(S), V_, flip=False); b.grid(np.array(S) + (.04, 0, 0), V_, flip=True); b.box((0, 2.9, 1.0), (1.7, 2.0, .9), BRANCO, .06, 1); [b.tube([(s * 1.4, 0, 1.0), (0, -.4, 10)], .015, IRON, 3) for s in (-1, 1)] if L < 2 else None; P.solid(0, 0, -.4, 2.8, 9.6, 1.6); P.x['air'] = 1; return P


def banca_a(L, seed=1):
    """Craft stall: straw hats, clay pots, lace, strings of beads, berimbaus leaning at its side."""
    P = Prefab(3.8, 2.2, 2.7, seed=seed); b, rg = P.b, P.rg; P.solid(0, .1, 0, 3.4, 1.5, 1.1); PALH = Mat('d9bf7a', .9); BAR = Mat('a9573a', .9); b.box((0, .2, .46), (3.4, 1.2, .92), WOODL, .02, 1); b.box((0, .1, .95), (3.5, 1.5, .06), Mat('f0ead8', .9)); F = Face(b, (-1.75, -.66, .3), (1, 0, 0), L); n = 14 if L == 0 else 7
    if L < 2: [F.b.add([F.p(3.5 * i / n, .66, .01), F.p(3.5 * (i + 1) / n, .66, .01), F.p(3.5 * (i + .5) / n, .38, .02)], [(0, 1, 2), (2, 1, 0)], WHITE) for i in range(n)]
    for i in range(5 if L < 2 else 2): x = -1.4 + i * .5; b.revolve([(.0, .16), (.11, .15), (.12, .02), (.24, .0), (.24, -.015), (0, -.015)], PALH, 12 if L == 0 else 7, 'z', (x, -.2 + .3 * (i % 2), 1.0)); b.revolve([(.123, .06), (.123, .02)], Mat(('c8322b', '1f5fa8', '2f8f5b')[i % 3], .8), 12 if L == 0 else 7, 'z', (x, -.2 + .3 * (i % 2), 1.0))
    for i in range(5 if L == 0 else 3 if L == 1 else 0): x = .7 + (i % 3) * .38; y = -.15 + .36 * (i // 3); s = rg.uniform(.75, 1.15); b.revolve([(.0, 0), (.07 * s, 0), (.15 * s, .12 * s), (.12 * s, .26 * s), (.06 * s, .3 * s), (.08 * s, .35 * s), (.05 * s, .35 * s)], BAR if i % 2 else Mat('d98a4a', .9), 12 if L == 0 else 7, 'z', (x, y, .98))
    for s in (-1, 1): b.tube([(s * 1.72, .6, 0), (s * 1.72, .6, 2.5)], .03, WOODD, 5); b.tube([(s * 1.72, -.6, .95), (s * 1.72, -.6, 2.3)], .025, WOODD, 5) if L < 2 else None
    C1, C2 = (Mat('e8297b', .85), Mat('f2c028', .85)) if seed % 2 else (Mat('1f8f8a', .85), Mat('f0ead8', .85)); k = 9 if L == 0 else 1
    for i in range(k): a, c = -1.9 + 3.8 * i / k, -1.9 + 3.8 * (i + 1) / k; b.add([(a, .8, 2.56), (c, .8, 2.56), (c, -.95, 2.26), (a, -.95, 2.26)], [(0, 3, 2, 1), (1, 2, 3, 0)], C1 if i % 2 == 0 else C2)
    if L < 2:
        b.tube([(-1.7, -.6, 2.25), (1.7, -.6, 2.25)], .015, IRON, 3); q = 13 if L == 0 else 6
        for i in range(q): x = -1.6 + 3.2 * i / (q - 1); c = ('c8322b', 'f2c028', '1f5fa8', '2f8f5b', 'f0ead8', 'e8297b')[i % 6]; b.tube([(x - .06, -.6, 2.24), (x - .03, -.6, 1.9 - .06 * (i % 3)), (x + .03, -.6, 1.9 - .06 * (i % 3)), (x + .06, -.6, 2.24)], .014, Mat(c, .4), 4, caps=False)
        for i in range(3): x = 1.95 + i * .09; b.tube([(x, -.5 - i * .15, 0), (x + .16, -.35 - i * .15, .8), (x + .05, -.1 - i * .15, 1.65)], .017, WOODL, 5); b.tube([(x, -.5 - i * .15, .02), (x + .05, -.1 - i * .15, 1.63)], .004, METAL, 3); b.sphere((x + .02, -.52 - i * .15, .32), .1, Mat('8a5a2c', .7), 6, 8)
    P.light((0, -.4, 2.0), 'fff0d0', 5); return P


def cargueiro(L):
    """The ship without a flag: a tired coaster of 64 metres, two holds with boxes on top, deck cranes, bridge aft. Fresh paint covers a name on its bows and its stern, but the letters still stand out."""
    from bebida import letras
    P = Prefab(11.4, 66, 24, seed=9); b, rg = P.b, P.rg; CASCO = Mat('20272f', .55); ZARC = Mat('6f2d22', .8); FAIXA = Mat('b9b3a2', .7); CONV = Mat('5f3a2d', .85); CASA = Mat('d8d2c0', .7); CASA2 = Mat('c6bfab', .75); FERR = Mat('6a3b22', .95); FERR2 = Mat('8a4c28', .95); GUIN = Mat('b98a2c', .6); PRT = Mat('17191c', .5); TINTA = Mat('262f39', .32); LARJ = Mat('d8622a', .5); VID = Mat('16242b', .1); LUZ = Mat('ffdf9a', .4, 0, 'lamp'); n = 40 if L == 0 else 20 if L == 1 else 10
    proa = lambda z: -29.0 - 2.9 * (max(0., z + 2.4) / 8.1) ** 1.3 # the stem leans forward
    def larg(t, z): k = max(0., min(1., (z + 2.55) / 2.0)); e = 1.05 - .42 * max(0., min(1., (z + .3) / 6)); return 5.5 * min(1., (max(0., t) / .27) ** e) * (1 - .2 * max(0., (t - .84) / .16) ** 2) * k ** .42 # half breadth, t from stem to stern
    def meia(y, z): return larg((y - proa(z)) / (32 - proa(z)), z)
    def em(t, z): return (larg(t, z), proa(z) + (32 - proa(z)) * t, z)
    def deck(y): return 5.7 + .6 * max(0., (-28 - y) / 4) if y < -23.5 else 4.5 if y > 15.5 else 3.3
    TT = np.linspace(0, 1, n) ** 1.45; Yd = lambda t: proa(5.7) + (32 - proa(5.7)) * t
    G = np.array([[em(t, z) for z in (deck(Yd(t)), deck(Yd(t)) * .78 + .1, deck(Yd(t)) * .45 + .2, .42)] for t in TT]); W = np.array([[em(t, z) for z in (.42, -.1, -1.0, -1.8)] + [(0, em(t, -1.8)[1], -2.4)] for t in TT]); Y = [em(t, 3.3)[1] for t in TT]
    for s in (-1, 1):
        b.grid(G * (s, 1, 1), CASCO, flip=s < 0); b.grid(W * (s, 1, 1), ZARC, flip=s < 0)
        if L < 2: b.tube([(s * (q[0] + .012), q[1], .46) for q in (em(t, .46) for t in TT)], .05, FAIXA, 4, caps=False); b.tube([(s * q[0][0], q[0][1], q[0][2] + .02) for q in G], .09, CASCO, 5, caps=False)
    D = np.array([[(-max(0., q[0][0] - .06), q[0][1], q[0][2] - .02), (max(0., q[0][0] - .06), q[0][1], q[0][2] - .02)] for q in G]); b.grid(D, CONV, flip=True); b.add([(-meia(32, 4.5), 32, 4.5), (meia(32, 4.5), 32, 4.5), (meia(32, .3), 32, .3), (meia(32, -1), 32, -1), (0, 32, -2.4), (-meia(32, -1), 32, -1), (-meia(32, .3), 32, .3)], [(0, 1, 2, 3, 4, 5, 6)], CASCO)
    for y, h0, h1 in ((-23.5, 3.3, 5.7), (15.5, 3.3, 4.5)): b.box((0, y, (h0 + h1) / 2), (2 * meia(y, 3.4) - .1, .14, h1 - h0), CASA2 if y > 0 else CASCO)
    # bulwark round the bow, rails amidships and aft
    B = [t for t in np.linspace(0, 1, 16 if L == 0 else 8) ** 1.4 * .132]; H = np.array([[em(t, 5.7 + .6 * max(0., 1 - t / .06)), em(t, 6.75 + .6 * max(0., 1 - t / .06))] for t in B])
    for s in (-1, 1): b.grid(H * (s, 1, 1), CASCO, flip=s > 0); b.grid(H * (s, 1, 1) - (s * .05, 0, 0), CASA2, flip=s < 0); b.tube([(s * q[1][0], q[1][1], q[1][2]) for q in H], .06, CASA2, 5 if L == 0 else 3)
    if L < 2:
        for s in (-1, 1):
            for y0, y1 in ((-23.3, 15.3), (15.7, 31.8)):
                R = np.linspace(y0, y1, max(3, int((y1 - y0) / (2.1 if L == 0 else 4.2)))); [b.tube([(s * (meia(y, deck(y0 + 1)) - .14), y, deck(y0 + 1) + z) for y in R], .025 if z < 1 else .035, CASA, 4 if L == 0 else 3, caps=False) for z in ((.35, .68, 1.0) if L == 0 else (.5, 1.0))]; [b.tube([(s * (meia(y, deck(y0 + 1)) - .14), y, deck(y0 + 1)), (s * (meia(y, deck(y0 + 1)) - .14), y, deck(y0 + 1) + 1)], .03, CASA, 4 if L == 0 else 3) for y in R]
    # rust: runs from the scuppers, the anchors and the deck edge
    if L < 2:
        for i in range(46 if L == 0 else 20):
            s = 1 if i % 2 else -1; y = rg.uniform(-28, 31); z1 = rg.choice([deck(y) - .15, 1.6, 2.4]); l = rg.uniform(.5, 1.0) * (z1 - .35); w = rg.uniform(.05, .24); m = FERR if i % 3 else FERR2; q = [(yy, zz) for yy, zz in ((y - w, z1), (y + w, z1), (y + w * .35, z1 - l), (y - w * .3, z1 - l * .92))]; b.add([(s * (meia(yy, zz) + .014), yy, zz) for yy, zz in q], [(0, 3, 2, 1) if s > 0 else (0, 1, 2, 3)], m)
        for s in (-1, 1): y, z = -28.2, 4.0; x = meia(y, z); b.revolve([(.0, .1), (.42, .1), (.5, 0), (.5, -.1)], PRT, 12, 'x', (s * x, y, z)) if L == 0 else None; b.tube([(s * (x + .12), y, z), (s * (meia(y, 2.6) + .16), y, 2.6)], .12, PRT, 6); b.tube([(s * (meia(y, 2.7) + .18), y - .75, 2.95), (s * (meia(y, 2.4) + .2), y - .4, 2.4), (s * (meia(y, 2.4) + .2), y + .4, 2.4), (s * (meia(y, 2.7) + .18), y + .75, 2.95)], .13, PRT, 6)
    # the name under the paint: a fresh patch, and letters that still stand proud
    V, T = letras('OCTÁVIA II', 'archivo', 1 if L else 2); T3 = [tuple(t) for t in T]
    def nome(f, alt, m, eps): b.add([f(x * alt, y * alt, eps) for x, y in V], T3, m)
    for s in (-1, 1):
        f = lambda u, v, e, s=s: (s * (meia(-22.6 + s * u, 2.25 + v) + e), -22.6 + s * u, 2.25 + v); K = np.array([[f(u, v, .018) for u in np.linspace(-3.6, 3.6, 9)] for v in (-.72, 0, .72)]); b.grid(K, TINTA, flip=False); nome(f, .82, CASCO, .035) if L < 2 else None
    g = lambda u, v, e: (-u, 32 + e, 2.75 + v); b.add([g(u, v, .02) for u, v in ((-3.7, -.75), (3.7, -.75), (3.7, .75), (-3.7, .75))], [(0, 1, 2, 3)], TINTA); nome(g, .86, CASCO, .045) if L < 2 else None
    # holds with their covers, and what stands on them
    for y0, y1 in ((-20.5, -7.5), (1.0, 14.0)):
        b.box((0, (y0 + y1) / 2, 3.75), (7.4, y1 - y0, 1.0), CASA2, .05, 1); P.solid(0, (y0 + y1) / 2, 3.2, 7.4, y1 - y0, 1.1); k = 7 if L == 0 else 3 if L == 1 else 0; [b.box((0, y0 + (y1 - y0) * (i + .5) / k, 4.32), (7.5, (y1 - y0) / k - .12, .16), FERR if i % 4 == 2 else Mat('7c4a34', .85), .03 if L == 0 else 0, 1) for i in range(k)]
    CORES = ['7a2f27', '2f5a74', '3f6b4a', '8a7a3a', '5a5f66', '94532a']
    for i, (x, y, z) in enumerate([(-1.35, -17, 4.42), (1.35, -17, 4.42), (-1.35, -17, 7.02), (1.35, -10.7, 4.42), (-1.35, 4.4, 4.42), (1.35, 4.4, 4.42), (1.35, 4.4, 7.02), (-1.35, 10.7, 4.42), (1.35, 10.7, 4.42)]):
        m = Mat(CORES[i % 6], .75); b.box((x, y, z + 1.3), (2.44, 6.06, 2.6), m, .03 if L == 0 else 0, 1); P.solid(x, y, z, 2.44, 6.06, 2.6)
        if L == 0: [b.box((x + s * 1.225, y - 2.75 + j * .5, z + 1.3), (.05, .2, 2.3), m, skip=('bottom', 'top')) for s in (-1, 1) for j in range(12)]; [b.box((x, y + s * 3.035, z + 1.3), (2.3, .04, 2.4), Mat(CORES[(i + 3) % 6], .8)) for s in (-1, 1)]; [b.tube([(x + q, y - 3.08, z + .15), (x + q, y - 3.08, z + 2.45)], .025, METAL, 4) for q in (-.35, .35)]
    # two deck cranes at rest
    for y, d in ((-5.6, -1), (-22.6, 1)):
        z = deck(y) - .05 if y > -23 else 3.3; b.revolve([(.0, z), (.95, z), (.8, z + 1.2), (.62, z + 1.4), (.62, z + 7.6), (0, z + 7.6)], GUIN, 14 if L == 0 else 7, 'z', (0, y, 0)); P.solid(0, y, 3.2, 1.6, 1.6, 8); b.box((0, y, z + 8.4), (2.0, 2.4, 1.7), GUIN, .08, 1); b.box((-.62, y + d * 1.0, z + 8.6), (.9, .9, 1.1), VID, .04, 1)
        E = (0, y + d * (11.4 if d > 0 else 12.6), z + 6.4); q = 7 if L == 0 else 3
        for s in (-1, 1): b.tube([(s * .55, y + d * 1.1, z + 8.0), (s * .16, E[1], E[2])], .1, GUIN, 5); b.tube([(s * .55, y + d * 1.1, z + 8.9), (s * .16, E[1], E[2] + .4)], .08, GUIN, 4)
        if L < 2: [b.tube([(-.55 + .39 * i / q, y + d * 1.1 + (E[1] - y - d * 1.1) * i / q, z + 8.0 - 1.6 * i / q), (.55 - .39 * (i + 1) / q, y + d * 1.1 + (E[1] - y - d * 1.1) * (i + 1) / q, z + 8.9 - (2.1) * (i + 1) / q)], .04, GUIN, 3) for i in range(q)]; b.tube([(0, y, z + 10.4), (0, E[1], E[2] + .4)], .025, PRT, 3); b.tube([(0, y, z + 9.2), (0, y, z + 10.5)], .12, GUIN, 5); b.tube([(0, E[1], E[2]), (0, E[1], E[2] - 1.6)], .02, PRT, 3); b.box((0, E[1], E[2] - 1.8), (.3, .16, .45), PRT, .04, 1)
    # the house aft: three decks, bridge with wings, funnel, boats
    for (x, d, z, h, y) in ((8.6, 11.2, 4.5, 2.7, 22.6), (8.0, 9.4, 7.2, 2.6, 22.9), (7.4, 6.4, 9.8, 2.7, 21.6)):
        b.box((0, y, z + h / 2), (x, d, h), CASA, .06, 1); b.box((0, y, z + h + .06), (x + .9, d + .8, .12), CASA2, .02, 1); P.solid(0, y, z, x, d, h)
        if L < 2 and z < 9.5: [b.revolve([(.0, .03), (.2, .03), (.27, .0), (.27, -.05)], VID if j % 3 else LUZ, 10 if L == 0 else 6, 'x', (s * (x / 2 + .01), y - d / 2 + 1.0 + j * (d - 2) / 5, z + 1.65)) if s > 0 else b.revolve([(.0, -.03), (.2, -.03), (.27, .0), (.27, .05)], VID if j % 4 else LUZ, 10 if L == 0 else 6, 'x', (-(x / 2 + .01), y - d / 2 + 1.0 + j * (d - 2) / 5, z + 1.65)) for s in (-1, 1) for j in range(6)]
    P.solid(0, 21.6, 12.4, 11.4, 3.4, .2); b.box((0, 21.0, 12.62), (11.6, 4.4, .14), CASA2, .02, 1); F = Face(b, (-3.55, 18.36, 11.05), (1, 0, 0), L); [F.box(i * 1.02, 0, i * 1.02 + .9, 1.05, 0, .05, VID if i % 3 else LUZ) for i in range(7)]; [b.box((s * 3.74, 19.4 + j * 1.25, 11.57), (.05, 1.05, 1.0), VID) for s in (-1, 1) for j in range(3)] if L < 2 else None
    for s in (-1, 1): b.box((s * 4.65, 19.6, 10.3), (1.9, 2.6, 1.05), CASA, .04, 1); b.box((s * 5.0, 26.2, 8.35), (1.75, 5.0, 1.15), LARJ, .4, 3 if L == 0 else 1); b.box((s * 5.0, 26.2, 9.05), (1.5, 3.4, .5), LARJ, .22, 2 if L == 0 else 1); [b.tube([(s * 4.2, 24.4 + 3.6 * j, 7.3), (s * 4.5, 24.4 + 3.6 * j, 10.2), (s * 5.2, 24.4 + 3.6 * j, 10.4), (s * 5.2, 24.4 + 3.6 * j, 9.3)], .09, CASA2, 5) for j in (0, 1)] if L < 2 else None
    b.box((0, 26.6, 11.6), (2.7, 3.4, 4.4), PRT, .5, 3 if L == 0 else 1); b.box((0, 26.6, 12.4), (2.76, 3.46, 1.1), TINTA, .5, 3 if L == 0 else 1); P.solid(0, 26.6, 9.6, 2.7, 3.4, 4.4); [b.tube([(x, 26.4 + .7 * j, 13.6), (x, 26.6 + .7 * j, 14.7)], .19, PRT, 7) for x in (-.5, .5) for j in (0, 1)]
    b.tube([(0, 22.6, 12.5), (0, 22.6, 19.8)], [.2, .09], CASA2, 8 if L == 0 else 5)
    if L < 2: b.box((0, 22.4, 16.4), (3.0, .22, .26), CASA, .05, 1); b.box((0, 22.4, 18.1), (1.9, .16, .2), CASA, .05, 1); b.tube([(-1.6, 22.6, 15.4), (1.6, 22.6, 15.4)], .06, CASA2, 5); [b.tube([(x, 22.6, 15.4), (x, 22.6, 17.4)], .015, PRT, 3) for x in (-1.5, 1.5)]; b.sphere((0, 22.6, 19.9), .16, VERMB, 6, 8); [b.tube([(0, 22.6, 19.4), (x, y, z)], .012, PRT, 3) for x, y, z in ((0, -22.6, 13.2), (3.6, 30.8, 5.5), (-3.6, 30.8, 5.5))]
    P.light((0, 17.4, 9.0), 'ffd9a0', 11); P.light((0, -4.0, 9.4), 'ffd9a0', 12); P.light((0, 22.6, 20.0), 'ff5a48', 3.0)
    P.solid(0, 1.5, -2.6, 10.6, 60, 5.9); P.solid(0, -27.6, -2.6, 5.6, 8.4, 8.3); P.solid(0, 24, 3.2, 9.4, 15.6, 1.35); P.x['air'] = 0; return P


REG = dict(cargueiro=cargueiro, elevador_l=elevador_l, igr_o=lambda L: barroca(L), igr_p=lambda L: barroca(L, Mat('7fb2dc', .8), 13., 31., 11., 2, 'agulha', False, Mat('eceae0', .7)), farol_b=farol_b, forte_r=forte_r, trio=trio, mercado_b=mercado_b, saveiro=saveiro, banca_a=banca_a, banca_b=lambda L: banca_a(L, 2))
if __name__ == '__main__': run(REG)
