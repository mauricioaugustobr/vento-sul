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
        if L < 2: I.rect(0, 0, l, ha + 3, M)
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
    P.light((0, y1 - 7, 6), 'ffe2b8', 12); P.light((0, y0 - 3, 5), 'ffe8c4', 13); P.x['entra'] = 1; return P


MARMORE = Mat('ece6da', .25); OURO = Mat('c79a3a', .35, .9)


def lanceta_l(F, xc, z0, w, h, L, fr):
    """Belfry opening with sloping louvres."""
    hs = h - .866 * w; o = [(-w / 2, 0), (w / 2, 0)] + ogiva(w, hs, 6 if L == 0 else 3); F.b.add([F.p(xc + x, z0 + z, .02) for x, z in o], [tuple(range(len(o)))], DARK)
    if L == 0:
        for z in np.arange(.4, hs + .3, .55): F.b.add([F.p(xc - w / 2, z0 + z, .02), F.p(xc + w / 2, z0 + z, .02), F.p(xc + w / 2, z0 + z - .28, .24), F.p(xc - w / 2, z0 + z - .28, .24)], [(0, 1, 2, 3), (3, 2, 1, 0)], CONCD)
    if L < 2: F.b.tube([F.p(xc + x, z0 + z, .05) for x, z in [(w / 2 + .08, 0)] + ogiva(w + .16, hs, 6 if L == 0 else 3) + [(-w / 2 - .08, 0)]], .12, fr, 6 if L == 0 else 3, caps=False)


REG = dict(sé=lambda L: gotica(L), serra=lambda L: gotica(L, 25., 54., 12., 10., 19., 9.4, 36., 27., 1, GRAN, GRAND, Mat('3f464a', .8), False))
if __name__ == '__main__': run(REG)
