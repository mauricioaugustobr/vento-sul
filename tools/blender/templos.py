"""Great churches one can walk into: pointed arches, coloured lancets, a rose window, vaults on ribs."""
from comum import *

VITR = [Mat(c, .15, 0, 'lamp', .8) for c in ('1d4fa8', 'c0262c', 'e2a51e', '1f8a55', '6d3aa0', '2f9fd0', 'f0ead6', 'd9622b')]
COBRE = Mat('5f9a86', .6, .25)


def ogiva(w, hs, k=8):
    """Outline of a pointed arch over a width w that springs at hs: from the right foot to the left one."""
    a = [(-w / 2 + w * math.cos(t), hs + w * math.sin(t)) for t in np.linspace(0, math.pi / 3, k)]; return a + [(-x, z) for x, z in a[::-1][1:]]


def lanceta(F, xc, z0, w, h, L, sd=0, d=.03, fr=None, cols=3):
    """Tall coloured window with a pointed head on the wall F; `fr` is the stone of its frame."""
    hs = h - .866 * w; half = lambda z: w / 2 if z <= hs else max(0., -w / 2 + math.sqrt(max(0., w * w - (z - hs) ** 2)))
    if L == 2: return F.b.add([F.p(xc + x, z0 + z, d) for x, z in [(-w / 2, 0), (w / 2, 0)] + ogiva(w, hs, 3)], [tuple(range(7))], VITR[(sd * 3) % 5])
    n = max(4, int(h / (.55 if L == 0 else 1.6))); zz = np.linspace(0, h, n + 1); c = cols if L == 0 else 1
    for j in range(n):
        a, e = half(zz[j]), half(zz[j + 1])
        for i in range(c):
            u0, u1 = -1 + 2 * i / c, -1 + 2 * (i + 1) / c; k = int(abs(math.sin(sd * 7.1 + j * 2.3 + i * 4.7)) * 97); borda = L == 0 and (i in (0, c - 1)); m = VITR[(sd + (j // 2) * 2) % 8] if borda else VITR[k % 8]; q = [F.p(xc + a * u0, z0 + zz[j], d), F.p(xc + a * u1, z0 + zz[j], d), F.p(xc + e * u1, z0 + zz[j + 1], d), F.p(xc + e * u0, z0 + zz[j + 1], d)]
            F.b.add(q if e > 1e-3 else q[:3], [(0, 1, 2, 3) if e > 1e-3 else (0, 1, 2)], m)
        if L == 0 and j and j % 3 == 0: F.box(xc - a, z0 + zz[j] - .03, xc + a, z0 + zz[j] + .03, d, d + .06, DARK, ('left', 'right'))
    if L == 0:
        for i in range(1, c): x = w * (i / c - .5); F.box(xc + x - .035, z0, xc + x + .035, z0 + hs + (.5 * w if c % 2 else .3 * w), d, d + .07, DARK, ('top', 'bottom'))
    if fr is not None:
        o = [(w / 2 + .1, 0)] + ogiva(w + .2, hs, 7 if L == 0 else 4) + [(-w / 2 - .1, 0)]; F.b.tube([F.p(xc + x, z0 + z, d + .02) for x, z in o], .13 if L == 0 else .1, fr, 6 if L == 0 else 3, caps=False); F.box(xc - w / 2 - .25, z0 - .22, xc + w / 2 + .25, z0, 0, d + .2, fr)


def rosacea(F, xc, zc, r, L, fr, d=.05, sd=0):
    """Rose window: petals of coloured glass between stone spokes."""
    n = 12; k = 3 if L == 0 else 1; P = lambda q, a: F.p(xc + q * math.cos(a), zc + q * math.sin(a), d)
    if L == 2: return F.b.add([P(r, i * math.pi / 5) for i in range(10)], [tuple(range(10))], VITR[0])
    for i in range(n):
        a0 = i * 2 * math.pi / n; st = 2 * math.pi / n
        for q0, q1, c in ((0, .26, 2), (.26, .66, 0 if i % 2 else 1), (.66, 1., 4 if i % 2 else 5)):
            for j in range(k): b0, b1 = a0 + st * j / k, a0 + st * (j + 1) / k; F.b.add([P(r * q0, b0), P(r * q1, b0), P(r * q1, b1), P(r * q0, b1)] if q0 else [P(0, 0), P(r * q1, b0), P(r * q1, b1)], [(0, 1, 2, 3) if q0 else (0, 1, 2)], VITR[(c + sd) % 8])
        if L == 0: F.b.tube([P(r * .26, a0), P(r * .9, a0)], .06, fr, 4, caps=False); c = P(r * .8, a0 + st / 2); F.b.tube([c + (P(r * .8 + r * .13 * math.cos(t), a0 + st / 2) - c) + (F.u * -math.sin(a0 + st / 2) + np.array([0, 0, 1.]) * math.cos(a0 + st / 2)) * r * .13 * math.sin(t) for t in np.linspace(0, 2 * math.pi, 9)], .045, fr, 4, caps=False)
    for q, t in ((1.03, .24), (.26, .09), (.66, .08)): F.b.tube([P(r * q, a) for a in np.linspace(0, 2 * math.pi, 33 if L == 0 else 13)], t, fr, 7 if L == 0 else 4, caps=False)


def pinaculo(b, x, y, z, s, h, m, L=0):
    """Small square spire with a knob."""
    b.box((x, y, z + h * .2), (s, s, h * .4), m); q = s * .62; b.add([(x - q, y - q, z + h * .4), (x + q, y - q, z + h * .4), (x + q, y + q, z + h * .4), (x - q, y + q, z + h * .4), (x, y, z + h)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)] + ([(3, 2, 1, 0)] if L == 0 else []), m)
    if L == 0: b.sphere((x, y, z + h), s * .16, m, 4, 6)


def agulha(b, x, y, z, r, h, m, L=0, lados=8, fr=None):
    """Eight-sided spire with crockets along its edges and a cross."""
    A = [(x + r * math.cos((k + .5) * 2 * math.pi / lados), y + r * math.sin((k + .5) * 2 * math.pi / lados), z) for k in range(lados)]; b.add(A + [(x, y, z + h)], [(k, (k + 1) % lados, lados) for k in range(lados)], m)
    if L == 0:
        for k, p in enumerate(A):
            for t in np.linspace(.08, .85, 9): q = np.array(p) * (1 - t) + np.array((x, y, z + h)) * t; d = np.array((q[0] - x, q[1] - y, 0)); d /= np.linalg.norm(d) + 1e-9; b.box(tuple(q + d * .08), (.2, .2, .26), fr or m)
    if L < 2: b.tube([(x, y, z + h - .4), (x, y, z + h + 2.2)], .06, IRON, 5); b.tube([(x - .55, y, z + h + 1.5), (x + .55, y, z + h + 1.5)], .05, IRON, 5)


def arcada(b, x, y0, w, hs, H, wo, m, t=.45, L=0):
    """One bay of the wall between nave and aisle: a pointed opening of width wo that springs at hs, wall above it up to H."""
    A = ogiva(wo, hs, 8 if L == 0 else 4); yc = y0 + w / 2; k = len(A); E = [(w / 2, hs)] + A + [(-w / 2, hs)]
    for s in (-1, 1):
        V = [(x + s * t, yc + a, z) for a, z in E] + [(x + s * t, yc + a, H) for a, z in E]; n = len(E); f = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]; b.add(V, f if s < 0 else [q[::-1] for q in f], m)
    b.add([(x + s * t, yc + a, z) for s in (-1, 1) for a, z in A], [(i, k + i, k + i + 1, i + 1) for i in range(k - 1)], m)


def gotica(L, W=27., C=60., N=12.5, ha=10.5, hn=21., torre=8.6, hb=40., sp=24., torres=2, M=WALL, M2=GRAN, T=TILED, domo=True, seed=1, placa=False):
    """Gothic cathedral with nave and aisles, open to visitors. Front = -y, floor at .9."""
    P = Prefab(W + 7, C + 8, hb + sp, seed=seed); b, rg = P.b, P.rg; y0, y1, z0 = -C / 2, C / 2, .9; nb = 7; bw = (C - torre) / nb; ya = y0 + torre; hw, hh = W / 2, N / 2; ht = ha + 4.2; rid = hn + 8.
    b.box((0, 0, z0 / 2), (W + 1.4, C + 1.4, z0), M2, .05, 1); P.solid(0, 0, 0, W + 1.4, C + 1.4, z0); stairs(b, (0, y0 - 2.9, 0), (0, y0 - .7, z0), 10, M2, 5); [P.solid(0, y0 - .7 - .44 * (i + .5), 0, 10, .44, z0 * (5 - i) / 5 - .02) for i in range(5)]; PISO = Mat('cfc8ba', .35); PISO2 = Mat('8d5a4a', .4)
    if L < 2: b.add([(-hw + .5, y0 + .5, z0 + .01), (hw - .5, y0 + .5, z0 + .01), (hw - .5, y1 - .5, z0 + .01), (-hw + .5, y1 - .5, z0 + .01)], [(0, 1, 2, 3)], PISO); b.add([(-1.3, y0 + .5, z0 + .02), (1.3, y0 + .5, z0 + .02), (1.3, y1 - 12, z0 + .02), (-1.3, y1 - 12, z0 + .02)], [(0, 1, 2, 3)], PISO2)
    for s in (-1, 1):
        # aisle wall outside and inside, with a coloured lancet and a buttress in every bay
        A = Face(b, (hw, ya, z0), (0, 1, 0), L) if s > 0 else Face(b, (-hw, y1, z0), (0, -1, 0), L); I = Face(b, (hw - .7, y1, z0), (0, -1, 0), L) if s > 0 else Face(b, (-hw + .7, ya, z0), (0, 1, 0), L); l = C - torre; A.rect(0, 0, l, ha - z0, M); A.box(0, 0, l, 1.1, 0, .14, M2, ('left', 'right')); A.box(0, ha - z0 - .5, l, ha - z0 + .3, -.3, .22, M2)
        if L < 2: I.rect(0, 0, l, ha - z0 + .1, M)
        for i in range(nb):
            xc = bw * (i + .5); lanceta(A, xc, 2.4, 1.9, 6., L, i + 3, .03, M2)
            if L < 2: lanceta(I, l - xc, 2.4, 1.9, 6., L, i + 3, .03, M2)
        for i in range(nb + 1):
            y = ya + bw * i; x = s * (hw + .75); b.box((x, y, ha * .33), (1.5, 1.0, ha * .66), M2 if L < 2 else M, .05 if L == 0 else 0, 1); b.box((s * (hw + .5), y, ha * .74), (1.0, .85, ha * .30), M, .04 if L == 0 else 0, 1); P.solid(x, y, 0, 1.5, 1., ha * .66)
            if L < 2: pinaculo(b, s * (hw + .45), y, ha * .88, .7, 3.4, M2, L)
        P.solid(s * (hw - .35), ya + l / 2, 0, .75, l, ha)
        # lean-to roof of the aisle, clerestory
        q = [(s * (hw + .1), ya, ha), (s * (hw + .1), y1, ha), (s * hh, y1, ht), (s * hh, ya, ht)]; b.add(q, [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], T); P.solid(s * (hw + hh) / 2, ya + l / 2, ha + 1.2, hw - hh, l, 1.4)
        if L < 2: b.add([(x, y, z - .35) for x, y, z in q], [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], M)
        U = Face(b, (hh, ya, ht), (0, 1, 0), L) if s > 0 else Face(b, (-hh, y1, ht), (0, -1, 0), L); U.rect(0, 0, l, hn - ht, M); U.box(0, hn - ht - .5, l, hn - ht + .25, -.2, .25, M2); P.solid(s * hh, ya + l / 2, ha + 1, .9, l, hn - ha - 1)
        for i in range(nb): [lanceta(U, bw * (i + .5) + e, 1.0, 1.15, 4.2, L, i + 11, .03, M2 if L == 0 else None, 2) for e in ((-.85, .85) if L < 2 else (0,))]
        if L < 2:
            for i in range(nb):
                y = ya + bw * i; arcada(b, s * hh, y, bw, 6.6 + z0, hn - 2.6, bw - 1.5, M, .45, L); Q = Face(b, (hh - .46, y + bw, hn - 7.2), (0, -1, 0), L) if s > 0 else Face(b, (-hh + .46, y, hn - 7.2), (0, 1, 0), L); [lanceta(Q, bw / 2 + e, .2, 1.15, 4.0, L, i + 11, .03, None, 2) for e in (-.85, .85)]
            for i in range(1, nb):
                y = ya + bw * i; n = 14 if L == 0 else 7; b.tube([(s * hh, y, z0), (s * hh, y, 7.4)], .5, M2, n); b.revolve([(.85, 0), (.85, .3), (.62, .5), (.5, .7)], M2, n, 'z', (s * hh, y, z0)); b.revolve([(.5, 0), (.62, .3), (.95, .75), (.95, .95), (0, .95)], M2, n, 'z', (s * hh, y, 6.6)); P.solid(s * hh, y, 0, 1.2, 1.2, 8); b.tube([(s * (hh - .5), y, 7.5), (s * (hh - .5), y, hn - 6.)], .13, M2, 6, caps=False)
            b.box((s * hh, ya + .4, (hn + z0) / 2), (.9, .8, hn - z0), M); b.box((s * hh, y1 - .4, (hn + z0) / 2), (.9, .8, hn - z0), M)
    # vault with its ribs, seen from below; the steep roof above it
    hs = hn - 6.2; O = ogiva(N - .9, hs, 9 if L == 0 else 5)
    if L < 2:
        b.grid(np.array([[(x, y, z) for x, z in O] for y in np.linspace(ya, y1, nb + 1)]), M, flip=False); b.add([(x, ya + .02, z) for x, z in O], [tuple(range(len(O)))], M)
        for i in range(nb + 1): b.tube([(x * .985, ya + bw * i, z - .08) for x, z in O], .16 if L == 0 else .12, M2, 6 if L == 0 else 3, caps=False)
        for i in range(nb): 
            for s in (-1, 1): b.tube([(x * .985, ya + bw * (i + (.5 + s * x / (N - .9))), z - .1) for x, z in O], .09, M2, 5 if L == 0 else 3, caps=False)
    yr = y0 + .9 if torres == 2 else ya - .3; b.add([(-hh - .5, yr, hn), (-hh - .5, y1 + .3, hn), (0, y1 + .3, rid), (0, yr, rid), (hh + .5, yr, hn), (hh + .5, y1 + .3, hn)], [(0, 1, 2, 3)[::-1], (4, 5, 2, 3)], T); P.solid(0, ya + l / 2, hn, N - 2, l, 4); P.solid(0, ya + l / 2, hn + 4, N * .4, l, 3.4); b.tube([(0, ya, rid), (0, y1 + .3, rid)], .16, M2, 5) if L < 2 else None
    # back wall with three tall lancets over the altar
    K = Face(b, (hw, y1, 0), (-1, 0, 0), L); K.b.add([K.p(0, 0), K.p(W, 0), K.p(W, ha), K.p(hw + hh, ht), K.p(hw + hh, hn), K.p(hw, rid), K.p(hw - hh, hn), K.p(hw - hh, ht), K.p(0, ha)], [(0, 1, 2, 3, 7, 8), (7, 3, 4, 5, 6)], M); P.solid(0, y1 - .35, 0, W, .8, hn)
    J = Face(b, (-hw, y1 - .7, z0), (1, 0, 0), L); J.b.add([J.p(.5, 0), J.p(W - .5, 0), J.p(W - .5, ha), J.p(hw + hh, ht), J.p(hw + hh, hn), J.p(hw - hh, hn), J.p(hw - hh, ht), J.p(.5, ha)], [(0, 1, 2, 3, 6, 7), (6, 3, 4, 5)], M) if L < 2 else None
    for x, h in ((-3.1, 9.4), (0, 12.2), (3.1, 9.4)): lanceta(K, hw - x, 4.6, 2.3, h, L, 21, .03, M2); lanceta(J, hw + x, 4.4, 2.3, h, L, 21, .03, M2) if L < 2 else None
    # transept arms with their own gables
    if domo:
        for s in (-1, 1):
            yc = y1 - 15.; x0, x1 = s * hh, s * (hw + 2.4); [b.add([(x1, yc + e * 5.2, ha - .2), (x1, yc + e * 5.2, hn - 3), (x0, yc + e * 5.2, hn - 3), (x0, yc + e * 5.2, ht), (s * hw, yc + e * 5.2, ha - .2)], [(0, 1, 2, 3, 4) if (s > 0) == (e < 0) else (4, 3, 2, 1, 0)], M) for e in (-1, 1)]; b.box((s * (hw + 1.2), yc, (ha) / 2), (2.4, 10.4, ha), M); P.solid(s * (hw + 1.2), yc, 0, 2.4, 10.4, hn - 3); zt = hn - 3; b.add([(x0, yc - 5.6, zt - .4), (x1 + s * .3, yc - 5.6, zt - .4), (x1 + s * .3, yc, zt + 6), (x0, yc, zt + 6), (x0, yc + 5.6, zt - .4), (x1 + s * .3, yc + 5.6, zt - .4)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0), (3, 2, 5, 4) if s > 0 else (4, 5, 2, 3)], T); G = Face(b, (x1, yc - 5.2, 0), (0, 1, 0), L) if s > 0 else Face(b, (x1, yc + 5.2, 0), (0, -1, 0), L); G.rect(0, ha - 1, 10.4, zt, M); G.b.add([G.p(0, zt), G.p(10.4, zt), G.p(5.2, zt + 5.9)], [(0, 1, 2)], M); rosacea(G, 5.2, zt - 2.6, 2.3, L, M2); [lanceta(G, 5.2 + e, 3, 1.3, 7, L, 5, .03, M2) for e in (-2.4, 0, 2.4)]; [pinaculo(b, x1 - s * .3, yc + e * 5.1, zt - .5, .9, 4.4, M2, L) for e in (-1, 1)] if L < 2 else None
        n = 16 if L == 0 else 8; yc = y1 - 15.; R_ = hh * .92; b.extrude([(R_ * math.cos((k + .5) * math.pi / 4), yc + R_ * math.sin((k + .5) * math.pi / 4)) for k in range(8)], hn + 1, hn + 12, M); P.solid(0, yc, hn, R_ * 1.8, R_ * 1.8, 17)
        for k in range(8 if L < 2 else 0): a = k * math.pi / 4 + math.pi / 4; u = (-math.sin(a), math.cos(a), 0); w = R_ * .765; q = R_ * .924; Q = Face(b, (q * math.cos(a) - u[0] * w / 2, yc + q * math.sin(a) - u[1] * w / 2, hn + 5), u, L); lanceta(Q, w / 2, .4, 1.5, 5, L, k, .03, M2, 2)
        pr = [(R_ * 1.03, 0), (R_ * .99, 1.6), (R_ * .86, 3.8), (R_ * .62, 6.2), (R_ * .3, 8.0), (1.0, 8.6), (1.0, 10.6), (1.25, 10.7), (.0, 13.4)]; b.revolve(pr, COBRE, n, 'z', (0, yc, hn + 12)); b.revolve([(R_ * 1.1, -.4), (R_ * 1.1, 0), (R_ * 1.0, .2)], M2, n, 'z', (0, yc, hn + 12)); b.tube([(0, yc, hn + 25), (0, yc, hn + 28)], .07, IRON, 5) if L < 2 else None
        [b.tube([(R_ * 1.02 * r_ * math.cos(a), yc + R_ * 1.02 * r_ * math.sin(a), hn + 12 + z) for r_, z in ((1.0, .1), (.98, 1.6), (.86, 3.85), (.62, 6.25), (.3, 8.05))], .14, COBRE, 5, caps=False) for a in np.arange(8) * math.pi / 4 + math.pi / 8] if L == 0 else None
    # front: portal between the towers, or under the only one
    X = hw - torre / 2 + .4 if torres == 2 else 0; vao = 2 * (X - torre / 2) if torres == 2 else torre; F = Face(b, (-vao / 2, y0 + (.6 if torres == 2 else 0), z0), (1, 0, 0), L); dw, dh = 3.4, 4.9; top = hn + 1.5 if torres == 2 else hb; F.wall(0, 0, vao, top, [(vao / 2 - dw / 2, 0, vao / 2 + dw / 2, dh, 0)], M, L, .9); zt = z0 + dh
    if L: F.rect(vao / 2 - dw / 2, 0, vao / 2 + dw / 2, dh, WOODD, .02)
    P.solid(0, y0 + 1.2, z0 + dh, vao, 1.2, top - dh); [P.solid(s * (vao / 2 + dw / 2) / 2, y0 + 1.2, 0, vao / 2 - dw / 2, 1.2, dh + 1) for s in (-1, 1)]
    for i, (g, d) in enumerate(((0, .05), (.45, .28), (.9, .5))): o = [(dw / 2 + g + .1, 0)] + ogiva(dw + 2 * g + .2, dh - .6, 9 if L == 0 else 4) + [(-dw / 2 - g - .1, 0)]; b.tube([F.p(vao / 2 + x, z, d) for x, z in o], .19, M2, 7 if L == 0 else 4, caps=False)
    lanceta(F, vao / 2, dh, dw - .3, 2.6, L, 2, .04, None, 5) if L < 2 else None; rosacea(F, vao / 2, 13.4, min(2.9, vao * .32), L, M2, .08)
    if torres == 2:
        F.b.add([F.p(-.2, top, 0), F.p(vao + .2, top, 0), F.p(vao / 2, top + 6.8, 0)], [(0, 1, 2)], M); b.tube([F.p(-.2, top, .1), F.p(vao / 2, top + 6.8, .1), F.p(vao + .2, top, .1)], .2, M2, 5); F.box(-.1, 9.1, vao + .1, 9.6, 0, .3, M2); F.box(-.1, top - .5, vao + .1, top, 0, .3, M2)
        if L == 0: [b.box(tuple(F.p(vao * (i + .5) / 9, 17.6, .2)), (.24, .3, 2.0), M2) for i in range(9)]
    if torres == 1: # the front of nave and aisles on both sides of the tower
        for s in (-1, 1):
            t = torre / 2; q = [(s * t, ya, z0), (s * hw, ya, z0), (s * hw, ya, ha), (s * hh, ya, ht), (s * hh, ya, hn), (s * t, ya, hn + (rid - hn) * (1 - t / (hh + .5)))]; b.add(q, [(0, 1, 2, 3, 4, 5) if s > 0 else (5, 4, 3, 2, 1, 0)], M); P.solid(s * (t + hw) / 2, ya + .3, 0, hw - t, .7, hn - 4); Q = Face(b, (min(s * t, s * hw), ya, z0), (1, 0, 0), L); lanceta(Q, (hw - t) / 2 + s * .4, 2.4, 1.9, 6., L, 5, .03, M2)
            if L < 2: b.add([(x, y + .6, z) for x, y, z in q], [(5, 4, 3, 2, 1, 0) if s > 0 else (0, 1, 2, 3, 4, 5)], M); lanceta(Face(b, (max(s * t, s * hw), ya + .6, z0), (-1, 0, 0), L), (hw - t) / 2 - s * .4, 2.4, 1.9, 6., L, 5, .03, M2)
    if L < 2: # the way in: side walls of the porch, its ceiling
        for s in (-1, 1): x = s * (vao / 2 if torres == 2 else torre / 2 - .7); q = [(x, y0 + 1.5, z0), (x, ya, z0), (x, ya, hn), (x, y0 + 1.5, hn)]; b.add(q, [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], M)
        xi = vao / 2 if torres == 2 else torre / 2 - .7; b.add([(-xi, y0 + 1.5, z0), (xi, y0 + 1.5, z0), (xi, y0 + 1.5, hn), (-xi, y0 + 1.5, hn), (-dw / 2, y0 + 1.5, z0), (dw / 2, y0 + 1.5, z0), (dw / 2, y0 + 1.5, z0 + dh), (-dw / 2, y0 + 1.5, z0 + dh)], [(4, 0, 3, 7), (1, 5, 6, 2), (7, 3, 2, 6)], M); b.add([(-xi, y0 + 1.5, hn - .7), (xi, y0 + 1.5, hn - .7), (xi, ya, hn - .7), (-xi, ya, hn - .7)], [(3, 2, 1, 0)], M); b.add([(s_ * xi, ya + .01, z) for s_, z in ((-1, 8), (1, 8), (1, hn), (-1, hn))], [(3, 2, 1, 0)], M)
        for s in (-1, 1): b.box((s * (dw / 2 + .72), y0 + 2.3, z0 + dh / 2 - .1), (.12, 1.6, dh - .2), WOODD, .02, 1); b.box((s * hh, ya + .1, 7), (.1, .1, .1), M2)
    for s in ((-1, 1) if torres == 2 else (0,)):
        tx, ty, h = s * X, y0 + torre / 2, torre; q = faces(b, h, h, tx, ty, 0); P.solid(tx, ty, 0, h, h, hb) if torres == 2 else (P.solid(tx, ty, z0 + 13, h, h, hb - 13), [P.solid(e * (h / 2 - .35), ty, 0, .7, h, 14) for e in (-1, 1)])
        for k, Q in enumerate(q):
            if torres == 1 and k == 0: Z0 = 0
            else: Q.rect(0, 0, h, hb, M)
            for z in (9.6 + z0, hn + 1.2, hb - 10.4, hb - .5): Q.box(-.15, z, h + .15, z + .5, 0, .28, M2, ('left', 'right') if L else ())
            for e in (-1, 1) if L < 2 else (): x = h / 2 + e * (h / 2 - .55); Q.box(x - .55, 0, x + .55, hb - 11, 0, .55, M2); Q.box(x - .45, hb - 11, x + .45, hb - 3, 0, .3, M2)
            if torres == 2 or k: lanceta(Q, h / 2, 3.2, 1.7, 5.8, L, k, .03, M2, 2); lanceta(Q, h / 2, 12.2, 1.9, 7, L, k + 3, .03, M2, 2)
            for e in (-1.35, 1.35) if L < 2 else (0,): lanceta_l(Q, h / 2 + e, hb - 9.2, 1.7 if L < 2 else 3, 7.6, L, M2)
        for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)): pinaculo(b, tx + i * (h / 2 - .5), ty + j * (h / 2 - .5), hb, 1.25, 6.2, M2, L)
        agulha(b, tx, ty, hb, h * .47, sp, T if torres == 1 else M, L, 8, M2); P.solid(tx, ty, hb, h * .6, h * .6, sp * .45)
    if L < 2: # inside: pews, altar, lamps
        for i in range(10 if L == 0 else 5):
            y = ya + 2.2 + i * (2.3 if L == 0 else 4.6)
            for s in (-1, 1):
                b.box((s * 3.5, y, z0 + .48), (3.9, .46, .07), WOOD, .015, 1); b.box((s * 3.5, y + .24, z0 + .78), (3.9, .06, .62), WOOD, .015, 1); [b.box((s * 3.5 + e, y + .05, z0 + .42), (.08, .5, .84), WOODD) for e in (-1.95, 1.95)]
        for i in range(10): [P.solid(s * 3.5, ya + 2.3 + i * 2.3, 0, 4., .6, z0 + .52) for s in (-1, 1)]
        for i in range(3): b.box((0, y1 - 5.6 + i * .35, z0 + .16 * (i + .5)), (N - 1.4 - i * .8, 9.4 - i * .7, .16), PISO, .02, 1); P.solid(0, y1 - 5.6 + i * .35, z0, N - 1.4 - i * .8, 9.4 - i * .7, .16 * (i + 1))
        z = z0 + .48; b.box((0, y1 - 6., z + .5), (3.2, 1.0, 1.), MARMORE, .04, 1); b.box((0, y1 - 6., z + 1.05), (3.7, 1.3, .12), MARMORE, .02, 1); P.solid(0, y1 - 6., 0, 3.7, 1.3, z + 1.1); b.box((0, y1 - 1.3, z + 1.9), (6.4, .7, 3.8), WOODD, .04, 1); [b.box((x, y1 - 1.7, z + 2.1), (1.5, .2, 2.9), OURO, .04, 1) for x in (-2.1, 0, 2.1)]; b.box((0, y1 - 1.75, z + 5.2), (.2, .16, 2.6), OURO); b.box((0, y1 - 1.75, z + 5.6), (1.4, .16, .2), OURO); P.solid(0, y1 - 1.3, 0, 6.4, .9, 5)
        if L == 0: [pinaculo(b, x, y1 - 1.3, z + 3.8, .5, 2.0, OURO) for x in (-2.9, -1.1, 1.1, 2.9)]; [b.tube([(x, y1 - 6., z + 1.1), (x, y1 - 6., z + 1.55)], .03, BRASS, 6) for x in (-1.5, -1.1, 1.1, 1.5)]
        for i in range(1, nb, 2): y = ya + bw * i; b.tube([(0, y, hn - 1.4), (0, y, 8.3)], .02, IRON, 4, caps=False); b.revolve([(.9, 0), (.95, .06), (.9, .12), (.82, .06), (.9, 0)], IRON, 16 if L == 0 else 8, 'z', (0, y, 8.0)); [b.sphere((.9 * math.cos(a), y + .9 * math.sin(a), 8.25), .1, LAMP, 4, 6) for a in np.arange(8) * math.pi / 4] if L == 0 else None; P.light((0, y, 7.6), 'ffdca8', 13)
    P.olho(*[(0, y, z0 + 1.7) for y in (y0 + 3, *np.linspace(ya + 2, y1 - 11, 4))], *[(s * (hw + hh) / 2, y, z0 + 1.7) for s in (-1, 1) for y in np.linspace(ya + 3, y1 - 4, 4)])
    P.light((0, y1 - 7, 6), 'ffe2b8', 12); P.light((0, y0 - 3, 5), 'ffe8c4', 13); P.x['entra'] = 1; return P


MARMORE = Mat('ece6da', .25); OURO = Mat('c79a3a', .35, .9)


def lanceta_l(F, xc, z0, w, h, L, fr):
    """Belfry opening with sloping louvres."""
    hs = h - .866 * w; o = [(-w / 2, 0), (w / 2, 0)] + ogiva(w, hs, 6 if L == 0 else 3); F.b.add([F.p(xc + x, z0 + z, .02) for x, z in o], [tuple(range(len(o)))], DARK)
    if L == 0:
        for z in np.arange(.4, hs + .3, .55): F.b.add([F.p(xc - w / 2, z0 + z, .02), F.p(xc + w / 2, z0 + z, .02), F.p(xc + w / 2, z0 + z - .28, .24), F.p(xc - w / 2, z0 + z - .28, .24)], [(0, 1, 2, 3), (3, 2, 1, 0)], CONCD)
    if L < 2: F.b.tube([F.p(xc + x, z0 + z, .05) for x, z in [(w / 2 + .08, 0)] + ogiva(w + .16, hs, 6 if L == 0 else 3) + [(-w / 2 - .08, 0)]], .12, fr, 6 if L == 0 else 3, caps=False)


AZ, AZB, AZC = Mat('2456a8', .22), Mat('eef0ec', .22), Mat('7da6d6', .25)


def azulejo(F, x0, z0, x1, z1, L, sd=0, d=.03):
    """Panel of blue and white tiles: a scalloped border and a landscape in the middle."""
    F.rect(x0, z0, x1, z1, AZB, d); w, h = x1 - x0, z1 - z0
    if L: return F.rect(x0 + w * .08, z0 + h * .16, x1 - w * .08, z1 - h * .16, AZC, d + .008)
    for a, b, c, e in ((x0, z0, x1, z0 + .13), (x0, z1 - .13, x1, z1), (x0, z0 + .13, x0 + .13, z1 - .13), (x1 - .13, z0 + .13, x1, z1 - .13)): F.rect(a, b, c, e, AZ, d + .006)
    n = max(3, int(w / .3)); k = lambda x, z, r, a0, a1, m, dd: F.b.add([F.p(x, z, dd)] + [F.p(x + r * math.cos(t), z + r * math.sin(t), dd) for t in np.linspace(a0, a1, 7)], [tuple(range(8))], m)
    for i in range(n): x = x0 + .13 + (w - .26) * (i + .5) / n; r = (w - .26) / n * .48; k(x, z0 + .13, r, 0, math.pi, AZC, d + .008); k(x, z1 - .13, r, math.pi, 2 * math.pi, AZC, d + .008)
    rg = R(sd); zc = z0 + h * .34; P = lambda q: [F.p(x0 + w * u, z0 + h * v, d + .01) for u, v in q]; F.b.add(P([(.14, .3), (.86, .3), (.86, .42), (.7, .52), (.52, .44), (.36, .56), (.14, .44)]), [tuple(range(7))], AZC)
    for i in range(3): u = .22 + i * .27 + rg.uniform(-.04, .04); v = .34 + .1 * rg.random(); s_ = rg.uniform(.16, .26); F.b.add(P([(u - .012, v), (u + .012, v), (u + .012, v + s_), (u - .012, v + s_)]), [(0, 1, 2, 3)], AZ); k(x0 + w * u, z0 + h * (v + s_), h * .11, 0, 2 * math.pi, AZ, d + .012)
    u = .5 + rg.uniform(-.1, .1); F.b.add(P([(u, .36), (u + .14, .36), (u + .14, .52), (u + .07, .62), (u, .52)]), [(0, 1, 2, 3, 4)], AZ)


def talha(F, x0, z0, x1, z1, L, m=None, passo=1.5, sd=0):
    """Gilded carving: a field of scrolls and buds between raised frames."""
    m = m or OURO; F.rect(x0, z0, x1, z1, m, .02); w, h = x1 - x0, z1 - z0
    if L: return
    nx, nz = max(1, round(w / passo)), max(1, round(h / passo)); a, c = w / nx, h / nz; r = min(a, c) * .36
    for i in range(nx):
        for j in range(nz):
            xc, zc = x0 + a * (i + .5), z0 + c * (j + .5); F.box(x0 + a * i + .04, z0 + c * j + .04, x0 + a * (i + 1) - .04, z0 + c * j + .11, .02, .08, m, ('left', 'right'))
            for s in (-1, 1): F.b.tube([F.p(xc + s * (r * .15 + r * .92 * t * math.cos(t * 5.2 + .4)), zc + r * (.1 + 1.0 * t * math.sin(t * 5.2 + .4)) - r * .1, .05 + .05 * (1 - t)) for t in np.linspace(.08, 1, 7)], [.035 + .03 * (1 - t) for t in np.linspace(0, 1, 7)], m, 3, caps=False)
            F.b.sphere(F.p(xc, zc + r * .1, .07), r * .19, m, 3, 5)
    for z in (z0, z1): F.box(x0, z - .06, x1, z + .06, .02, .14, m, ('left', 'right'))


def senhora(b, p, h, u=(1, 0, 0), L=0):
    """Our Lady the way the country carves her: a dark face, a wide blue mantle with a golden hem, a crown."""
    p = np.asarray(p, float); u = np.array(u, float); f = np.cross(u, (0, 0, 1.)); n = 14 if L == 0 else 8; MANTO, ROSTO = Mat('1f3f8f', .6), Mat('4a2c1c', .6); prof = [(.0, 0), (.30, 0), (.31, .03), (.24, .3), (.165, .56), (.13, .68), (.105, .76), (.0, .80)]
    def corpo(pr, m, k=1., dz=0.):
        G = [[p + u * r * h * math.cos(a) * k + f * r * h * .62 * math.sin(a) * k + (0, 0, (z + dz) * h) for a in np.linspace(0, 2 * math.pi, n + 1)] for r, z in pr]; b.grid(np.array(G), m)
    corpo(prof[1:], MANTO); corpo([(.305, .0), (.325, .0), (.325, .05), (.305, .05)], OURO)
    b.add([tuple(p + u * x * h + f * (.62 * (.31 - .24 * z) * h + .012 * h) + (0, 0, z * h)) for x, z in ((-.09, .02), (.09, .02), (.045, .62), (-.045, .62))], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat('e9dcc0', .7)); b.sphere(tuple(p + f * .035 * h + (0, 0, .80 * h)), (.058 * h, .058 * h, .072 * h), ROSTO, 6, 9); b.sphere(tuple(p + f * .15 * h + (0, 0, .56 * h)), .03 * h, ROSTO, 4, 6)
    b.revolve([(.062 * h, 0), (.075 * h, .075 * h), (.05 * h, .10 * h), (.012 * h, .13 * h), (0, .15 * h)], OURO, n, 'z', tuple(p + (0, 0, .85 * h))); b.box(tuple(p + (0, 0, 1.03 * h)), (.012 * h, .012 * h, .07 * h), OURO)


def altar_b(b, x, y, z, w, h, L, u=(1, 0, 0), m=None):
    """Baroque altar: twisted columns, an arch over them, a niche with its saint, rays on top. (x, y): middle of its foot against the wall, u: to the right seen from the front."""
    m = m or OURO; F = Face(b, (x - u[0] * w / 2, y - u[1] * w / 2, z), u, L); AZN = Mat('27477f', .6); F.box(0, 0, w, h * .16, 0, w * .30, m); F.box(w * .05, h * .16, w * .95, h * .2, 0, w * .33, MARMORE); F.rect(w * .3, h * .2, w * .7, h * .72, AZN, .06); F.rect(0, h * .2, w, h * .78, m, .03)
    F.b.add([F.p(w / 2 + w * .2 * math.cos(t), h * .52 + w * .2 * math.sin(t), .07) for t in np.linspace(0, math.pi, 9)] + [F.p(w * .3, h * .22, .07), F.p(w * .7, h * .22, .07)], [tuple(range(11))], AZN)
    for e in (.09, .22, .78, .91) if L == 0 else (.14, .86):
        c = np.array(F.p(w * e, h * .2, w * .15)); H = h * .5
        if L == 0: # solomonic column
            n = 17; b.tube([c + np.array((math.cos(t * 19) * .045 * w * .3, math.sin(t * 19) * .045 * w * .3, H * t)) for t in np.linspace(0, 1, n)], [.085 * w * .3 * (1.15 + .18 * math.sin(t * 19 * 2)) for t in np.linspace(0, 1, n)], m, 5)
        else: b.tube([c, c + (0, 0, H)], .03 * w, m, 4)
    F.box(-.02 * w, h * .70, w * 1.02, h * .77, 0, w * .24, m)
    k = 11 if L == 0 else 6; A = [F.p(w / 2 + w * .44 * math.cos(t), h * .77 + h * .15 * math.sin(t), w * .1) for t in np.linspace(0, math.pi, k)]; b.tube(A, .035 * w, m, 6 if L == 0 else 3); F.b.add([F.p(w / 2 + w * .44 * math.cos(t), h * .77 + h * .15 * math.sin(t), .05) for t in np.linspace(0, math.pi, k)], [tuple(range(k))], m)
    if L == 0: [b.tube([F.p(w / 2, h * .86, w * .1), F.p(w / 2 + w * (.2 + .09 * (i % 2)) * math.cos(t), h * .86 + w * (.2 + .09 * (i % 2)) * math.sin(t), w * .1)], [.012 * w, .004 * w], m, 4) for i, t in enumerate(np.linspace(.15, math.pi - .15, 13))]; b.sphere(F.p(w / 2, h * .86, w * .1), .045 * w, m, 6, 8)
    if L < 2: senhora(b, F.p(w / 2, h * .24, w * .1), h * .36, u, L)


def barroca(L, cor=WALL, W=15., C=37., H=12.5, seed=1, torre='bulbo', ouro=True, M2=GRAN, adro=True):
    """Colonial church with two towers. Outside sober stone and lime; inside everything that could be gilded is. Front = -y, floor at .6."""
    P = Prefab(W + 13, C + 6, 29, seed=seed); b, rg = P.b, P.rg; y0, y1, z0 = -C / 2, C / 2, .6; t = 5.6; X = W / 2; CAP = 8.; yc = y1 - CAP; w = W - 1.4; hx = w / 2; PISO = Mat('b89a78', .4)
    b.box((0, 0, z0 / 2), (W + 12, C + 1, z0), M2, .04, 1); P.solid(0, 0, 0, W + 12, C + 1, z0); stairs(b, (0, y0 - 2.0, 0), (0, y0 - .5, z0), 9, M2, 4); [P.solid(0, y0 - .5 - .375 * (i + .5), 0, 9, .375, z0 * (4 - i) / 4 - .02) for i in range(4)]
    # nave: walls outside, roof
    for s in (-1, 1):
        A = Face(b, (X, y0 + 1, z0), (0, 1, 0), L) if s > 0 else Face(b, (-X, y1, z0), (0, -1, 0), L); l = C - 1; A.rect(0, 0, l, H, cor); A.box(0, H - .5, l, H, 0, .3, M2); A.box(0, 0, l, .7, 0, .1, M2)
        for i in range(5): x = l * (i + .5) / 5; A.box(x - .75, 6.2, x + .75, 9.2, 0, .1, M2) if L < 2 else None; A.glass(x - .55, 6.4, x + .55, 9.0, .12, GL, 'casa', 2, 1, 1)
        P.solid(s * (X - .35), .5, 0, .7, C - 1, H)
    hip_roof(b, W, C - 1, H + z0, 4.2, TILE, 0, .5, .45, L, True); P.solid(0, .5, H + z0, W * .7, C - 2, 2.2); Bk = Face(b, (X, y1, z0), (-1, 0, 0), L); Bk.rect(0, 0, W, H, cor); P.solid(0, y1 - .3, 0, W, .6, H)
    # front with its curved gable
    F = Face(b, (-X, y0, z0), (1, 0, 0), L); dw, dh = 2.6, 4.6; F.wall(0, 0, W, H, [(X - dw / 2, 0, X + dw / 2, dh, 0)], cor, L, 1.0)
    if L: F.rect(X - dw / 2, 0, X + dw / 2, dh, WOODD, .02)
    P.solid(0, y0 + .5, z0 + dh, W, 1., H - dh); [P.solid(s * (X + dw / 2) / 2, y0 + .5, 0, X - dw / 2, 1., H) for s in (-1, 1)]
    for x, a, z_, h_ in ((X, dw, 0, dh), (X - 4.6, 1.7, 0, 3.6), (X + 4.6, 1.7, 0, 3.6)):
        if x != X: F.rect(x - a / 2, 0, x + a / 2, h_, GREEN, .03); F.box(x - .03, 0, x + .03, h_, .03, .07, WOODD) if L == 0 else None
        F.box(x - a / 2 - .3, 0, x - a / 2, h_ + .3, 0, .22, M2); F.box(x + a / 2, 0, x + a / 2 + .3, h_ + .3, 0, .22, M2); F.box(x - a / 2 - .45, h_, x + a / 2 + .45, h_ + .42, 0, .34, M2)
        if L == 0: F.b.tube([F.p(x + (a / 2 + .5) * math.cos(q), h_ + .42 + (a * .36) * math.sin(q), .16) for q in np.linspace(0, math.pi, 11)], .11, M2, 6)
    for i in range(3): x = X + (i - 1) * 4.6; F.box(x - 1.0, 6.4, x + 1.0, 9.9, 0, .16, M2) if L < 2 else None; F.glass(x - .75, 6.6, x + .75, 9.5, .18, GL, 'casa', 2, 1, 1); F.box(x - 1.15, 9.8, x + 1.15, 10.1, 0, .32, M2)
    F.box(-.1, H - .55, W + .1, H + .1, 0, .5, M2); F.box(-.05, 5.5, W + .05, 5.8, 0, .26, M2); k = 28 if L == 0 else 12; G = []
    for i in range(k + 1): u = -1 + 2 * i / k; a = abs(u); z = 5.4 * (1 - a) ** .62 + .9 * math.sin(a * math.pi * 2.2) * (a < .92) * a; G.append((X + u * (X - .5), H + .1 + max(0., z)))
    F.b.add([F.p(x, z, .02) for x, z in G] + [F.p(W - .5, H, .02), F.p(.5, H, .02)], [tuple(range(k + 3))], cor); F.b.add([F.p(x, z, -.5) for x, z in G] + [F.p(W - .5, H, -.5), F.p(.5, H, -.5)], [tuple(range(k + 3))[::-1]], cor); F.b.tube([F.p(x, z, -.2) for x, z in G], .3 if L < 2 else .25, M2, 6 if L == 0 else 4); c = F.p(X, H + 5.5, -.2); b.box(tuple(c + (0, 0, .5)), (.9, .7, 1.0), M2); b.box(tuple(c + (0, 0, 1.9)), (.16, .16, 2.0), IRON); b.box(tuple(c + (0, 0, 2.2)), (1.1, .14, .16), IRON); P.solid(0, y0 + .3, H + z0, W * .5, .8, 4)
    if L < 2: F.b.add([F.p(X, H + 2.6, .05)] + [F.p(X + .85 * math.cos(q), H + 2.6 + .85 * math.sin(q), .05) for q in np.linspace(0, 2 * math.pi, 17)], [(0, i + 1, i + 2) for i in range(16)], AZC); F.b.tube([F.p(X + .95 * math.cos(q), H + 2.6 + .95 * math.sin(q), .05) for q in np.linspace(0, 2 * math.pi, 17)], .14, M2, 6 if L == 0 else 3)
    # towers
    ht = H + 7.
    for s in (-1, 1):
        x, y = s * (X + t / 2 - .1), y0 + t / 2 + .3; P.solid(x, y, 0, t, t, ht + 1)
        for q, Q in enumerate(faces(b, t, t, x, y, z0)):
            Q.rect(0, 0, t, ht, cor); [Q.box(e, 0, e + .55, ht, 0, .16, M2) for e in (-.1, t - .45)]; [Q.box(-.15, z, t + .15, z + .4, 0, .34, M2) for z in (H - .4, ht - .4)]
            Q.b.add([Q.p(t / 2 + e, z, .03) for e, z in [(-.85, H + 1.2), (.85, H + 1.2)] + [(.85 * math.cos(a), H + 4.4 + .85 * math.sin(a)) for a in np.linspace(0, math.pi, 9 if L == 0 else 5)]], [tuple(range(11 if L == 0 else 7))], DARK)
            if L == 0: Q.b.tube([Q.p(t / 2 + e, z, .05) for e, z in [(1.0, H + 1.1)] + [(1.0 * math.cos(a), H + 4.4 + 1.0 * math.sin(a)) for a in np.linspace(0, math.pi, 11)] + [(-1.0, H + 1.1)]], .13, M2, 6)
            if L < 2 and q != 3 - 2 * (s < 0) and q != 2: Q.box(t / 2 - .7, 6.6, t / 2 + .7, 8.8, 0, .1, M2); Q.glass(t / 2 - .5, 6.8, t / 2 + .5, 8.6, .12, GL, 'casa', 1, 1, 1)
        if L < 2: b.revolve([(.0, .5), (.12, .45), (.3, .1), (.42, -.25), (.5, -.3), (0, -.3)], BRONZE, 14 if L == 0 else 7, 'z', (x, y, z0 + H + 4.2))
        zt = ht + z0
        if torre == 'bulbo': b.revolve([(t * .56, 0), (t * .5, .5), (t * .52, 1.3), (t * .44, 2.6), (t * .26, 3.7), (t * .13, 4.4), (t * .12, 5.0), (t * .17, 5.2), (0, 6.6)], AZB if ouro else cor, 8 if L else 16, 'z', (x, y, zt))
        else: b.add([(x + a * t * .53, y + c * t * .53, zt) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(x, y, zt + 6.4)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], AZC if ouro else M2)
        if L < 2: [pinaculo(b, x + a * (t / 2 - .3), y + c * (t / 2 - .3), zt - .1, .6, 2.6, M2, L) for a in (-1, 1) for c in (-1, 1)]; b.tube([(x, y, zt + 6.2), (x, y, zt + 7.6)], .05, IRON, 4)
    P.light((0, y0 - 3, 4), 'ffe8c4', 11); P.x['entra'] = 1
    P.olho(*[(0, y, 1.9) for y in (-C / 2 + 5., -C * .15, C * .08, C / 2 - 6., C / 2 - 4.)])
    if L == 2: return P
    # inside
    G_ = OURO if ouro else cor; z = z0; b.add([(-hx, y0 + 1, z + .01), (hx, y0 + 1, z + .01), (hx, y1 - .6, z + .01), (-hx, y1 - .6, z + .01)], [(0, 1, 2, 3)], PISO); hi = H - 1.2
    if L == 0: [b.add([(x0_, y_, z + .016), (x0_ + 1.02, y_, z + .016), (x0_ + 1.02, y_ + 1.02, z + .016), (x0_, y_ + 1.02, z + .016)], [(0, 1, 2, 3)], Mat('7a5236', .4)) for i in range(int(w / 1.05)) for j in range(int((C - 10) / 1.05)) if (i + j) % 2 for x0_, y_ in ((-hx + i * 1.05, y0 + 1.1 + j * 1.05),)]
    ln = yc - (y0 + 1.)
    for s in (-1, 1):
        I = Face(b, (hx, yc, z), (0, -1, 0), L) if s > 0 else Face(b, (-hx, y0 + 1, z), (0, 1, 0), L); I.rect(0, 0, ln, hi, cor); n = 3; q = ln / n
        for i in range(n):
            a = q * i; azulejo(I, a + .4, .25, a + q * .24, 2.3, L, i + 7 * (s > 0)); azulejo(I, a + q * .76, .25, a + q - .4, 2.3, L, i + 3 + 7 * (s > 0)); c = I.p(a + q / 2, 0, 0); altar_b(b, c[0], c[1], z, q * .48, 6.6, L, tuple(I.u), G_); P.solid(c[0] - s * .7, c[1], 0, 1.4, q * .48, 7)
            talha(I, a + .3, 2.5, a + q * .25, hi - 1., L, G_, 1.35); talha(I, a + q * .75, 2.5, a + q - .3, hi - 1., L, G_, 1.35); talha(I, a + q * .26, 7.0, a + q * .74, hi - 1., L, G_, 1.35)
            for x in (a, a + q - .3): I.box(x, 0, x + .3, hi, 0, .28, G_)
        I.box(0, hi - .9, ln, hi - .3, 0, .6, G_)
        for i in range(5): x = X - .35; pass
    # painted ceiling between gilded beams
    b.add([(-hx, y0 + 1, z + hi), (hx, y0 + 1, z + hi), (hx, yc, z + hi), (-hx, yc, z + hi)], [(3, 2, 1, 0)], WOODL if not ouro else Mat('6b3f22', .6)); nx, ny = 4, 7; TX = [Mat(c, .7) for c in ('24457f', '8f2a26', '2f6b4f', 'e2d3ab')]
    for i in range(nx):
        for j in range(ny):
            x, y = -hx + w * (i + .5) / nx, y0 + 1 + ln * (j + .5) / ny; r0 = min(w / nx, ln / ny) * .46; V = lambda r, dz: [(x + r * math.cos(a), y + r * math.sin(a), z + hi - dz) for a in np.arange(8) * math.pi / 4 + math.pi / 8]; b.add(V(r0, .04), [tuple(range(8))[::-1]], TX[(i + j) % 4] if ouro else cor); b.add(V(r0 * .5, .06), [tuple(range(8))[::-1]], TX[(i + j + 2) % 4] if ouro else WOODL)
            if L == 0: b.tube(V(r0, .08) + V(r0, .08)[:1], .09, G_, 5, caps=False); b.tube(V(r0 * .5, .09) + V(r0 * .5, .09)[:1], .05, G_, 4, caps=False)
    # chancel behind its arch
    cw, ch = w * .32, 9.; K = Face(b, (-hx, yc, z), (1, 0, 0), L); ar = [(hx + cw, 0)] + [(hx + cw * math.cos(a), ch - cw + cw * math.sin(a)) for a in np.linspace(0, math.pi, 13 if L == 0 else 7)] + [(hx - cw, 0)]
    for s in (0, 1): q = [p for p in ar if (p[0] >= hx - 1e-6 if s else p[0] <= hx + 1e-6)]; q = q if s == 0 else q[::-1]; e = 0. if s == 0 else w; K.b.add([K.p(e, 0), *[K.p(*p) for p in (q[::-1] if s == 0 else q[::-1])], K.p(hx, hi), K.p(e, hi)], [tuple(range(len(q) + 3)) if s == 0 else tuple(range(len(q) + 3))[::-1]], G_)
    b.tube([K.p(x_, z_, .1) for x_, z_ in ar], .26, G_, 7 if L == 0 else 4, caps=False); [P.solid(s * (hx + cw) / 2, yc + .2, 0, hx - cw, .5, H) for s in (-1, 1)]; [talha(K, a, 2.4, c, hi - 1.2, L, G_, 1.2) for a, c in ((.3, hx - cw - .4), (hx + cw + .4, w - .3))]
    for s in (-1, 1): I = Face(b, (hx, y1 - .6, z), (0, -1, 0), L) if s > 0 else Face(b, (-hx, yc, z), (0, 1, 0), L); I.rect(0, 0, CAP - .6, hi, G_); talha(I, .3, 2.6, CAP - 1., hi - .8, L, G_, 1.4); azulejo(I, .3, .3, CAP - 1., 2.4, L, 20 + s)
    J = Face(b, (-hx, y1 - .6, z), (1, 0, 0), L); J.rect(0, 0, w, hi, G_); talha(J, .2, .4, hx - 2.8, hi - .5, L, G_, 1.4); talha(J, hx + 2.8, .4, w - .2, hi - .5, L, G_, 1.4); b.add([(-hx, yc, z + hi), (hx, yc, z + hi), (hx, y1 - .6, z + hi), (-hx, y1 - .6, z + hi)], [(3, 2, 1, 0)], G_); altar_b(b, 0, y1 - .6, z + .45, 5.4, 9.6, L, (1, 0, 0), G_)
    for i in range(3): b.box((0, yc + 3.9 + i * .3, z + .15 * (i + .5)), (w - 1.6 - i * .6, 7.0 - i * .6, .15), M2, .02, 1); P.solid(0, yc + 3.9 + i * .3, z, w - 1.6 - i * .6, 7.0 - i * .6, .15 * (i + 1))
    P.solid(0, y1 - 1.6, 0, 5.4, 1.8, 9); b.box((0, yc + 3.4, z + .95), (2.8, .9, .95), MARMORE, .03, 1); P.solid(0, yc + 3.4, 0, 2.8, .9, z + 1.4)
    J = Face(b, (hx, y0 + 1., z), (-1, 0, 0), L); J.wall(0, 0, w, hi, [(hx - dw / 2, 0, hx + dw / 2, dh, 0)], cor, 0, .02); b.box((0, y0 + 2.6, z + 5.6), (w, 3.2, .3), WOODD); [b.tube([(x, y0 + 4.0, z), (x, y0 + 4.0, z + 5.5)], .16, WOODD, 8) for x in (-3.4, 3.4)]; [P.solid(x, y0 + 4.0, 0, .4, .4, 6) for x in (-3.4, 3.4)]; J2 = Face(b, (hx, y0 + 4.2, z + 5.75), (-1, 0, 0), L); J2.rail(0, w, 0, 0, 1., WOODD, L, 'bars', .3, False)
    for i in range(7 if L == 0 else 3):
        y = y0 + 6.2 + i * (2.4 if L == 0 else 5.6)
        if y > yc - 2.2: break
        for s in (-1, 1): b.box((s * 2.9, y, z + .46), (3.4, .44, .07), WOODD, .015, 1); b.box((s * 2.9, y - .23, z + .78), (3.4, .06, .62), WOODD, .015, 1); [b.box((s * 2.9 + e, y, z + .42), (.08, .5, .84), WOODD) for e in (-1.7, 1.7)]; P.solid(s * 2.9, y, 0, 3.5, .56, z + .5)
    for y in (y0 + 8, y0 + 17): b.tube([(0, y, z + hi), (0, y, z + 6.2)], .015, IRON, 3); b.revolve([(.7, 0), (.75, .05), (.7, .1), (.62, .05), (.7, 0)], BRASS, 14 if L == 0 else 7, 'z', (0, y, z + 6.0)); [b.sphere((.7 * math.cos(a), y + .7 * math.sin(a), z + 6.22), .08, LAMP, 4, 6) for a in np.arange(8) * math.pi / 4] if L == 0 else None; P.light((0, y, z + 5.8), 'ffd890', 13)
    P.light((0, yc + 2.5, z + 6), 'ffdc98', 11); P.light((0, y0 + 3, z + 4), 'ffe2b0', 8); return P


REG = dict(ouro=lambda L: barroca(L), azul=lambda L: barroca(L, Mat('7fb2dc', .8), 13., 31., 11., 2, 'agulha', False, Mat('eceae0', .7)), sé=lambda L: gotica(L), serra=lambda L: gotica(L, 25., 54., 12., 10., 19., 9.4, 36., 27., 1, GRAN, GRAND, Mat('3f464a', .8), False))
if __name__ == '__main__': run(REG)
