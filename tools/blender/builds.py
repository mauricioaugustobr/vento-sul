"""Buildings of Sao Telmo. Each function returns an arch.Prefab for level of detail L (0 near, 1 mid, 2 far)."""
from arch import *
import sys, os

SHUT = [Mat(c, .7) for c in ('2f5d50', '274b73', '7a2f24', '5b4a32', '3f6b3a', '8a5a22')]
CORN = [(0, 0), (.06, .04), (.06, .10), (.16, .18), (.16, .24), (.30, .32), (.30, .40), (0, .42)]
BAND = [(0, 0), (.05, .02), (.05, .14), (0, .17)]
STEEL_ = Mat('b9bec2', .3, .9)


def rows(F, x0, x1, n, z0, floors, fh, ww, wh, sill, rg, L, arch=0., nx=2, nz=1, fm=WHITE, g=GL, depth=.13, sl=CONC, dec=None, skip=(), ty='casa', far='faixa'):
    """Regular windows; returns the holes and queues the glass."""
    H = []; q = []; bay = (x1 - x0) / n
    for f in range(floors):
        for i in range(n):
            if (f, i) in skip: continue
            c = x0 + bay * (i + .5); a = z0 + f * fh + sill; h = (c - ww / 2, a, c + ww / 2, a + wh, arch); H.append(h); q.append((h, f, i))
    def glaze():
        if L == 2 and len(q) > 24 and far:
            for f in range(floors): F.glass(x0, z0 + f * fh + sill, x1, z0 + f * fh + sill + wh, .02, g, far, n, gap=ww / bay)
            return
        for (a, b, c, d, r), f, i in q:
            F.glaze(a, b, c, d, rg, L, depth, nx, nz, fm, .045, r, g, sl, ty=ty)
            if dec and L == 0: dec(a, b, c, d, f, i)
    return H, glaze


def sobrado(L, w=8, floors=2, seed=1, roof='tile', bal='each', arch=.45, shop=True, d=11.5):
    P = Prefab(w, d, 0, seed=seed); b, rg = P.b, P.rg; h0, fh = 4.0, 3.5; H = h0 + fh * (floors - 1) + .25; F, Rr, Bk, Lf = faces(b, w, d); sh = SHUT[seed % 6]; n = max(2, round(w / 2.35)); bay = (w - .7) / n
    ho = []; ga = []
    for i in range(n):                                                             # ground floor doors
        c = .35 + bay * (i + .5); ow = min(1.5, bay * .68) if not shop or i != n // 2 else min(1.9, bay * .8); ho.append((c - ow / 2, .02, c + ow / 2, 3.15, arch * ow))
    H2, gl = rows(F, .35, w - .35, n, h0, floors - 1, fh, 1.02, 2.45, .12, rg, L, arch=.30 if arch else 0., nz=3, sl=None)
    F.wall(0, 0, w, H, ho + H2, WALL, L, .18, zs=(.75,)); gl()
    for i, (a, z0, c, z1, r) in enumerate(ho):
        if shop and i == n // 2: F.glaze(a, z0, c, z1, rg, L, .16, 2, 1, sh, .07, r, ty='loja'); F.rect(a, z0, c, .55, sh, -.10) if L == 0 else None
        else: F.door(a, z0, c, z1, sh, L, .15, 3, r, 2)
        if L == 0:
            F.box(a - .14, 0, a, z1 - r, 0, .05, WALL2); F.box(c, 0, c + .14, z1 - r, 0, .05, WALL2); m = 16; cx, hw = (a + c) / 2, (c - a) / 2
            for k in range(m):
                t0, t1 = math.pi * k / m, math.pi * (k + 1) / m; q = lambda t, e, o: F.p(cx + (hw + e) * math.cos(t), z1 - r + (r + e) * math.sin(t), o)
                b.add([q(t0, 0, .05), q(t0, .14, .05), q(t1, .14, .05), q(t1, 0, .05), q(t0, .14, 0), q(t1, .14, 0)], [(0, 1, 2, 3), (1, 4, 5, 2)], WALL2)
    for (a, z0, c, z1, r) in H2:                                                    # shutters, trim, balconies
        if L == 0:
            for x0, x1 in ((a - .50, a - .02), (c + .02, c + .50)):
                F.box(x0, z0, x1, z1 - .18, .02, .07, sh)
                for k in range(9): F.box(x0 + .06, z0 + .12 + k * .24, x1 - .06, z0 + .26 + k * .24, .07, .085, sh, ('left', 'right'))
            F.box(a - .1, z1 + .02, c + .1, z1 + .16, 0, .10, WALL2)
        if bal == 'each' and L < 2:
            F.box(a - .34, z0 - .20, c + .34, z0 - .04, 0, .62, WALL2, ()); F.rail(a - .30, c + .30, z0 - .04, .57, .98, IRON, L, 'ornate')
            if L == 0:
                for x in (a - .2, c + .2): F.box(x - .06, z0 - .46, x + .06, z0 - .20, 0, .42, WALL2, taper=(0, .10))
    if bal == 'long' and L < 2:
        for f in range(1, floors): z = h0 + (f - 1) * fh + .02; F.box(.2, z - .16, w - .2, z, 0, .85, WALL2); F.rail(.25, w - .25, z, .80, .98, IRON, L, 'ornate', .14)
    if L < 2:
        for x in (0, w - .32): F.box(x, .0, x + .32, H - .3, 0, .09, WALL2); F.box(x - .03, 0, x + .35, .7, 0, .14, WALL2)
        for f in range(1, floors): F.mould(0, w, h0 + (f - 1) * fh - .22, BAND, WALL2, False)
        F.mould(0, w, H - .42, CORN, WALL2, False)
    F.box(0, 0, w, .45, 0, .04, STONED)
    H3, g3 = rows(Bk, .6, w - .6, max(2, n - 1), 0, floors, fh + .1, .95, 1.25, 1.0, rg, L, sl=CONC); Bk.wall(0, 0, w, H, H3, WALL, L, .12); g3()
    for S_ in (Rr, Lf): S_.rect(0, 0, d, .8, WALL); S_.rect(0, .8, d, H, WALL); pipes(S_, H, L, rg, S_ is Rr, .25 if S_ is Rr else d - .25)
    if roof == 'tile':
        if L < 2: F.mould(0, w, H, [(0, 0), (.42, .02), (.42, .10), (0, .30)], WALL2, False)
        r = 1.7; b.add([(-w / 2, -d / 2 - .45, H + .08), (w / 2, -d / 2 - .45, H + .08), (w / 2, 0, H + r), (-w / 2, 0, H + r), (w / 2, d / 2 + .3, H + .08), (-w / 2, d / 2 + .3, H + .08)], [(0, 1, 2, 3), (3, 2, 4, 5)], TILE)
        for sx in (1, -1): b.add([(sx * w / 2, -d / 2, H), (sx * w / 2, d / 2, H), (sx * w / 2, 0, H + r)], [(0, 1, 2) if sx > 0 else (2, 1, 0)], WALL)
        b.add([(-w / 2, d / 2 + .3, H + .06), (w / 2, d / 2 + .3, H + .06), (w / 2, d / 2, H), (-w / 2, d / 2, H)], [(0, 1, 2, 3)], WHITE)
        if L == 0:
            nt = int(w / .24)
            for i in range(nt): x = -w / 2 + (i + .5) * w / nt; b.tube([(x, -d / 2 - .47, H + .075), (x, -d / 2 + .3, H + .075 + .77 * (r - .08) / (d / 2 + .45))], .085, TILE, 5, squash=.8)
            b.tube([(-w / 2, 0, H + r + .02), (w / 2, 0, H + r + .02)], .12, TILE, 6)
        P.h = H + r
    else:
        par = 1.15; flat_roof(b, w, d, H, rg, L, par=par, clutter=0)
        if L < 2:
            F.mould(0, w, H + par - .12, [(0, 0), (.10, .03), (.10, .12), (0, .16)], WALL2, False)
            for x in np.linspace(.16, w - .16, n + 1): F.box(x - .16, H, x + .16, H + par + .12, 0, .07, WALL2)
            if L == 0:
                for x in (.16, w - .16): b.revolve([(0, 0), (.13, 0), (.07, .10), (.17, .30), (.20, .45), (.14, .58), (.05, .66), (0, .74)], WALL2, 10, 'z', F.p(x, H + par + .12, -.08))
        P.h = H + par
    P.solid(0, 0, 0, w, d, H + .6); P.sign(F, w * .2, 3.36, w * .8, 3.82, .10); 
    if L == 0: P.light(F.p(w / 2, 3.2, .8))
    return P


def barraco(L, seed=1, lv=2):
    P = Prefab(6.4, 7.6, 0, seed=seed); b, rg = P.b, P.rg; z = 0; W, D = rg.uniform(5.2, 6.4), rg.uniform(6.2, 7.6); X = Y = 0.; mats = [WALL, WALL, BRICK, WALL2, BRICK]; b.box((0, 0, -1.6), (W + .1, D + .1, 3.2), CONCD, skip=('top', 'bottom'))
    for f in range(lv):
        w = W * (1 if f == 0 else rg.uniform(.86, 1.06)); d = D * (1 if f == 0 else rg.uniform(.80, 1.02)); x, y = X + rg.uniform(-.25, .25) * (f > 0), Y + rg.uniform(-.1, .4) * (f > 0); h = 2.75; m = mats[int(rg.integers(5))] if f else WALL
        for k, F in enumerate(faces(b, w, d, x, y, z)):
            ho = []; Wn = F.L
            if k == 0 and f == 0: ho = [(Wn * .12, .02, Wn * .12 + .9, 2.1, 0), (Wn * .5, .9, Wn * .5 + 1.5, 2.05, 0)]
            elif k == 0: ho = [(Wn * .15, .9, Wn * .15 + 1.2, 2.05, 0), (Wn * .58, .9 if rg.random() < .5 else .03, Wn * .58 + 1.0, 2.1, 0)]
            elif rg.random() < .75: a = rg.uniform(.8, Wn - 2); ho = [(a, 1.0, a + 1.0, 2.05, 0)]
            F.wall(0, 0, Wn, h, ho, m, L, .1)
            for i, (a, z0, c, z1, _) in enumerate(ho):
                if z0 < .1: F.door(a, z0, c, z1, SHUT[int(rg.integers(6))], L, .08, 1, 0, 1)
                else:
                    F.glaze(a, z0, c, z1, rg, L, .08, 2, 1, ALU, .04, 0, GL, CONC)
                    if L == 0 and rg.random() < .5:
                        for q in np.arange(a + .12, c, .14): b.tube([F.p(q, z0, .03), F.p(q, z1, .03)], .008, IRON, 3, caps=False)
            if L == 0 and rg.random() < .35 and k: ac(F, min(Wn - 1, .4 + rg.random() * 2), 1.5)
        b.box((x, y, z + h + .08), (w + .5, d + .5, .16), SLAB if L < 2 else CONC); P.solid(x, y, z - (3 if f == 0 else 0), w, d, h + .16 + (3 if f == 0 else 0)); z += h + .16; top = (x, y, w, d)
    x, y, w, d = top; k = seed % 4
    if L < 2:
        wt(b, (x + w * .28, y + d * .28, z + .9), .55)
        for sx in (-.35, .35):
            for sy in (-.35, .35): b.box((x + w * .28 + sx, y + d * .28 + sy, z + .45), (.12, .12, .9), CONC)
        b.box((x + w * .28, y + d * .28, z + .9), (1.2, 1.2, .08), CONC)
        if k in (0, 2):
            for F in faces(b, w, d, x, y, z)[1:]: F.box(0, 0, F.L, .85, -.12, 0, BRICK); b.add([F.p(0, 0, -.12), F.p(F.L, 0, -.12), F.p(F.L, .85, -.12), F.p(0, .85, -.12)], [(3, 2, 1, 0)], BRICK)
        if k in (1, 2):                                                             # zinc shade
            z1 = z + 2.3; b.add([(x - w / 2, y - d * .5, z1), (x + w * .1, y - d * .5, z1), (x + w * .1, y + d * .1, z1 + .35), (x - w / 2, y + d * .1, z1 + .35)], [(0, 1, 2, 3), (3, 2, 1, 0)], ZINC)
            for px, py in ((-.48, -.48), (.08, -.48), (-.48, .08), (.08, .08)): b.box((x + w * px, y + d * py, z + 1.2), (.09, .09, 2.4), WOOD)
    if L == 0:
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            for q in range(3): b.tube([(x + sx * (w / 2 - .15) + q * .04, y + sy * (d / 2 - .15), z), (x + sx * (w / 2 - .15) + q * .06, y + sy * (d / 2 - .15) + .02 * q, z + rg.uniform(.35, .75))], .007, RUST, 3)
        c = np.array((x - w * .1, y + d * .3, z + .2)); b.tube([c, c + (0, 0, .5)], .025, METAL, 5); b.revolve([(0, .0), (.16, .02), (.30, .09), (.38, .17)], OFFW, 12, 'y', c + (0, -.12, .62)); b.revolve([(.38, .17), (.30, .10), (.16, .03), (0, .01)], OFFW, 12, 'y', c + (0, -.12, .62), flip=False)
        ya = y + d * .18; b.tube([(x - w * .45, ya, z + 1.7), (x + w * .15, ya, z + 1.62)], .006, OFFW, 3, caps=False); cs = ('c0392b', '2e86c1', 'f4d03f', 'ecf0f1', '27ae60', 'e67e22')
        for i in range(6): a = x - w * .42 + i * w * .09; hh = rg.uniform(.45, .8); b.add([(a, ya, z + 1.66), (a + .42, ya, z + 1.65), (a + .40, ya + .06, z + 1.65 - hh), (a + .03, ya - .04, z + 1.64 - hh)], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat(cs[int(rg.integers(6))], .9, 0, 'cloth'))
        for px in (-.42, .42): b.tube([(x + w * px * (1 if px < 0 else .4), ya, z), (x + w * px * (1 if px < 0 else .4), ya, z + 1.75)], .025, WOOD, 5)
    if lv > 1:                                                                     # outside stair
        x0 = W / 2 + .55; stairs(b, (x0, -D / 2 + .3, 0), (x0, D / 2 - 1.0, 2.75), .9, CONC, None if L == 0 else 4); b.box((W / 2 + .5, D / 2 - .5, 2.80), (1.1, 1.0, .16), CONC); P.casco([(x0 + e, y_, z_) for e in (-.45, .45) for y_, z_ in ((-D / 2 + .3, -1), (D / 2 - 1.0, -1), (-D / 2 + .3, .1), (D / 2 - 1.0, 2.75))]); P.solid(W / 2 + .5, D / 2 - .5, 2.6, 1.1, 1.0, .28)
    P.h = z + 1.8; P.w = W + 1.2; P.d = D; return P


def predio(L, w=16, d=14, floors=9, style='sacada', seed=1):
    P = Prefab(w, d, 0, seed=seed); b, rg = P.b, P.rg; h0, fh = 4.2, 3.05; H = h0 + fh * floors; n = max(3, round(w / 3.4)); bay = w / n; F, Rr, Bk, Lf = faces(b, w, d, 0, 0, h0); G = faces(b, w, d); ns = max(2, round(d / 3.6))
    if style == 'pilotis':
        ix, iy = w * .52, d * .55; g = faces(b, ix, iy, 0, d * .08); b.box((0, 0, h0 - .2), (w, d, .4), OFFW)
        for k, Q in enumerate(g): Q.rect(0, 0, Q.L, h0 - .4, WALL2); Q.glaze(Q.L * .15, .1, Q.L * .85, 3.2, rg, L, .0, 6, 1, ALU, .06, ty='saguao')
        for x in np.linspace(-w / 2 + 1, w / 2 - 1, n):
            for y in (-d / 2 + .9, d / 2 - .9):
                if L < 2:
                    for s in (-1, 1): b.tube([(x + s * .10, y, 0), (x + s * .85, y, h0 - .4)], [.17, .27], OFFW, 8 if L == 0 else 4, caps=False)
                P.casco([(x + s * e, y + q, z) for e, z in ((.27, 0), (1.12, h0 - .4)) for s in (-1, 1) for q in (-.24, .24)])
        P.solid(0, d * .08, 0, ix, iy, h0); P.solid(0, 0, h0 - .4, w, d, H - h0 + 1)
    else:
        Q = G[0]; ho = []; k = max(2, round(w / 4.2)); s = w / k
        for i in range(k): ho.append((s * i + .35, .03 if i % 2 == 0 else .5, s * (i + 1) - .35, 3.0, 0))
        Q.wall(0, 0, w, h0, ho, STONE, L, .25)
        for i, (a, z0, c, z1, _) in enumerate(ho): Q.glaze(a, z0, c, z1, rg, L, .2, 3, 1, ALU, .06, 0, ty='saguao' if i == k // 2 else 'loja')
        for Q in G[1:]: Q.rect(0, 0, Q.L, h0, STONE)
        if L < 2: G[0].box(-.05, h0 - .55, w + .05, h0 - .15, 0, 1.3, OFFW); P.sign(G[0], w * .5 - 2.2, 3.12, w * .5 + 2.2, 3.58, 1.32)
        P.solid(0, 0, 0, w, d, H + 1)
    if style in ('sacada', 'curvo'):
        H1, g1 = rows(F, 0, w, n, 0, floors, fh, bay * .74, 2.25, .10, rg, L, nx=3, fm=ALU, sl=None); F.wall(0, 0, w, fh * floors, H1, WALL, L, .15); g1()
        for f in range(floors):
            z = f * fh
            if L == 2: F.box(.3, z - .12, w - .3, z + .95, .0, 1.2, WALL2, ('left', 'right')); continue
            for i in range(0, n):
                if style == 'sacada' and n > 3 and i % 3 == 1: continue
                a, c = bay * i + .15, bay * (i + 1) - .15; F.box(a, z - .16, c, z + .02, 0, 1.35, WALL2); F.rail(a + .05, c - .05, z + .02, 1.30, 1.0, None, L, 'glass')
                if L == 0 and rg.random() < .4: b.box(F.p(a + .4, z + .22, 1.0), (.4, .4, .4), SOIL); b.sphere(F.p(a + .4, z + .65, 1.0), (.32, .32, .38), PLANT, 5, 7)
    elif style == 'brise':
        for f in range(floors):
            z = f * fh; F.rect(0, z, w, z + .95, WALL); F.glass(0, z + .95, w, z + fh, -.05 if L == 0 else 0, GL, 'escritorio', 2 * round(w / 3), 0, 2)
            if L < 2: F.box(-.05, z - .08, w + .05, z + .14, 0, .75, OFFW)
        if L < 2:
            nn = int(w / (.75 if L == 0 else 1.6))
            for i in range(nn + 1): x = w * i / nn; F.box(x - .04, .14, x + .04, fh * floors, .05, .68, WALL2 if (i // 4) % 2 else OFFW, ('top', 'bottom'))
    elif style == 'pilotis':
        for f in range(floors):
            z = f * fh; F.rect(0, z, w, z + .9, WALL); F.glass(0, z + .9, w, z + 2.5, -.10 if L == 0 else 0, GL, 'casa', 2 * round(w / 3), 0, 2 if L else 0); F.rect(0, z + 2.5, w, z + fh, WALL)
            if L == 0:
                for i in range(2 * round(w / 3) + 1): x = min(w - .06, w * i / (2 * round(w / 3))); F.box(x, z + .9, x + .06, z + 2.5, -.1, .02, ALU, ('top', 'bottom'))
                F.b.add([F.p(0, z + .9, 0), F.p(w, z + .9, 0), F.p(w, z + .9, -.1), F.p(0, z + .9, -.1)], [(0, 1, 2, 3)], CONC)
        if L < 2:                                                                   # cobogo strip
            x0 = w * .42; x1 = w * .58; F.box(x0, 0, x1, fh * floors, 0, .22, WALL2)
            if L == 0:
                for f in range(floors * 4):
                    for i in range(5): a = x0 + .12 + i * (x1 - x0 - .2) / 5; F.rect(a, f * fh / 4 + .1, a + .28, f * fh / 4 + .5, DARK, .225)
    else:                                                                          # tijolinho
        H1, g1 = rows(F, 0, w, n, 0, floors, fh, 1.7, 1.45, .9, rg, L, nx=3, fm=WHITE, far='faixa_tijolo'); F.wall(0, 0, w, fh * floors, H1, BRICK, L, .18); g1()
        if L < 2:
            for f in range(floors + 1): F.box(0, f * fh - .12, w, f * fh + .10, 0, .06, OFFW)
            for i in range(n + 1): x = min(w - .35, max(0, bay * i - .17)); F.box(x, 0, x + .35, fh * floors, 0, .05, BRICK)
    for Q in (Rr, Lf):
        H2, g2 = rows(Q, .8, d - .8, ns, 0, floors, fh, 1.3, 1.25, 1.0, rg, L, nx=2, fm=ALU, sl=CONC if L == 0 else None, far='faixa' if style != 'tijolinho' else 'faixa_tijolo'); Q.wall(0, 0, d, fh * floors, H2, WALL if style != 'tijolinho' else BRICK, L, .12); g2()
        if L == 0:
            for f in range(0, floors, 2): ac(Q, .15 + d / ns * int(rg.integers(ns)), f * fh + .3)
    H2, g2 = rows(Bk, 0, w, n, 0, floors, fh, 1.25, 1.2, 1.0, rg, L, nx=2, fm=ALU, sl=None); Bk.wall(0, 0, w, fh * floors, H2, WALL, L, .1); g2()
    flat_roof(b, w, d, H, rg, L); P.h = H + 3; return P


def rrect(w, d, r, n=5):
    """Rounded rectangle, counter-clockwise."""
    o = []
    for sx, sy, a0 in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)):
        for k in range(n + 1): a = math.radians(a0 + 90 * k / n); o.append((sx * (w / 2 - r) + r * math.cos(a), sy * (d / 2 - r) + r * math.sin(a)))
    return o


def curtain(b, poly, z0, floors, fh, L, rg, g=GLT, sp=ALU, mull=1.5, mm=ALU, sph=.75, fin=.10, ty='escritorio', spc=0):
    """Glass skin around a convex plan."""
    p = np.asarray(poly, float); n = len(p)
    for i in range(n):
        a, c = p[i], p[(i + 1) % n]; ln = np.linalg.norm(c - a); F = Face(b, (*a, z0), (*((c - a) / ln), 0)); H = floors * fh
        k = max(1, int(round(ln / (mull or 1.5)))); k = 2 * max(2, round(k / 2)) if ln > 8 else k
        if L == 2: F.glass(0, 0, ln, H, 0, g, 'fachada', floors=floors, sp=sph / fh, spc=spc)
        for f in range(floors if L < 2 else 0):
            z = f * fh; F.rect(0, z, ln, z + sph, sp, .03 if L == 0 else 0); F.glass(0, z + sph, ln, z + fh, 0, g, ty, k, 0, 2 if L else 0)
            if L == 0: b.add([F.p(0, z + sph, .03), F.p(ln, z + sph, .03), F.p(ln, z + sph, 0), F.p(0, z + sph, 0)], [(0, 1, 2, 3)], sp)
        if mull and L < 2 and ln > mull * .6:
            for j in range(0, k, 1 if L == 0 else 2): x = ln * j / k; F.box(x - .035, 0, x + .035, H, 0, fin, mm, ('top', 'bottom'))


def cap(b, poly, z, m): b.add([(x, y, z) for x, y in poly], [tuple(range(len(poly)))], m)


def torre(L, style='vidro', w=26, d=26, floors=26, seed=1):
    P = Prefab(w, d, 0, seed=seed); b, rg = P.b, P.rg; fh = 3.7; g = [GLT, GLM, GLB][seed % 3]; ph = 9.0; pod = rrect(w + 3, d + 3, .6, 1)
    curtain(b, pod, 0, 2, ph / 2, L, rg, GL, STONE, 3.2, STONE, .6, .25, 'saguao', 1); cap(b, pod, ph, ROOF); P.solid(0, 0, 0, w + 3, d + 3, ph)
    F0 = Face(b, (-w / 2 - 1.5, -d / 2 - 1.5, 0), (1, 0, 0), w + 3)
    if L < 2: F0.box(w * .30, 3.6, w * .70 + 3, 4.0, 0, 3.2, METAL); [b.tube([F0.p(x, 0, 2.8), F0.p(x, 3.6, 2.8)], .12, METAL, 8) for x in (w * .34, w * .66 + 3)]
    P.sign(F0, w * .5 - 2.5, 4.15, w * .5 + 5.5, 5.35, .32); z = ph
    if style == 'vidro':
        pl = rrect(w, d, 1.2, 3); curtain(b, pl, z, floors, fh, L, rg, g, ALU if seed % 2 else DARK, 1.6, spc=0 if seed % 2 else 3); z += floors * fh; top = pl
        for F in (Face(b, (-w * .22, -d / 2, ph), (1, 0, 0)), Face(b, (w * .22, d / 2, ph), (-1, 0, 0))):
            if L < 2: F.box(0, 0, w * .44, floors * fh + 3.5, 0, .9, OFFW if seed % 2 else STONED, ('bottom',)); [F.glass(w * .06, f * fh + 1, w * .38, f * fh + 3.1, .92, g, 'escritorio', 5, 0, 2) for f in range(floors)]
    elif style == 'degraus':
        k = 3; top = None
        for i in range(k):
            s = 1 - .20 * i; pl = rrect(w * s, d * s, .4, 1); nf = [int(floors * .46), int(floors * .32), floors - int(floors * .46) - int(floors * .32)][i]; curtain(b, pl, z, nf, fh, L, rg, g, STONE, 1.7, STONE, .95, .28, spc=1); P.solid(0, 0, z, w * s, d * s, nf * fh); z += nf * fh; cap(b, pl, z, ROOF); top = pl
            if L < 2:
                for F in faces(b, w * s, d * s, 0, 0, z): F.box(0, -.2, F.L, 1.0, -.25, .18, STONE)
                if L == 0 and i < k - 1:
                    for q in range(10): a = q / 10 * 6.28; b.sphere((math.cos(a) * w * s * .44, math.sin(a) * d * s * .44, z + .5), (.7, .7, .6), PLANT, 5, 7)
    elif style == 'redonda':
        a = np.linspace(0, 2 * math.pi, 33)[:-1]; pl = [(math.cos(t) * w / 2, math.sin(t) * d / 2) for t in a]; curtain(b, pl, z, floors, fh, L, rg, g, WHITE, 1.3, WHITE, 1.05, .06, spc=2)
        if L < 2:
            for f in range(0, floors + 1): zz = z + f * fh; r_ = 1.07; o = [(x * r_, y * r_) for x, y in pl]; b.extrude(o, zz - .10, zz + .14, WHITE, True, True) if L == 0 else b.extrude(o[::2], zz - .1, zz + .14, WHITE)
        z += floors * fh; top = pl
    elif style == 'aletas':
        pl = rrect(w, d, .1, 1); curtain(b, pl, z, floors, fh, L, rg, GLB, CONCD, 0, sph=.9, spc=4); H = floors * fh
        for F in faces(b, w, d, 0, 0, z):
            st = 1.3 if L == 0 else 2.6
            if L < 2:
                for i in range(int(F.L / st) + 1): x = i * F.L / int(F.L / st); F.box(x - .14, 0, x + .14, H + 1.6, 0, .75, OFFW, ('bottom',))
        z += H; top = pl
    cap(b, top, z, ROOFD); P.solid(0, 0, ph, w * (.8 if style == 'degraus' else 1), d * (.8 if style == 'degraus' else 1), z - ph) if style != 'degraus' else None
    t = np.asarray(top); b.box((0, 0, z + 1.8), (np.ptp(t[:, 0]) * .5, np.ptp(t[:, 1]) * .5, 3.6), CONCD)
    if L < 2:
        for i in range(len(top)): a, c = t[i], t[(i + 1) % len(top)]; ln = np.linalg.norm(c - a); Face(b, (*a, z), (*((c - a) / ln), 0)).box(0, 0, ln, 1.1, -.2, .04, ALU, ('left', 'right', 'bottom'))
        b.tube([(2, 1, z + 3.6), (2, 1, z + 13)], [.16, .04], METAL, 6); b.sphere((2, 1, z + 13), .18, Mat('ff3020', .3, 0, 'lamp'), 5, 6)
    P.h = z + 13; return P


def torre_mare(L):
    """Mare Nova headquarters: a leaning sail with a lit crown."""
    P = Prefab(44, 38, 158, seed=7); b, rg = P.b, P.rg; fh = 3.9; N = 36; ph = 11.0
    pod = rrect(44, 38, 6, 5); curtain(b, pod, 0, 2, ph / 2, L, rg, GL, OFFW, 2.4, OFFW, .5, .3, 'saguao', 2); cap(b, pod, ph, ROOF); P.solid(0, 0, 0, 44, 38, ph)
    def plan(t, m=20):
        w = 30 * (1 - .52 * t ** 1.8); d = 24 * (1 - .25 * t); o = []; tw = .30 * t
        for i in range(m):
            a = 2 * math.pi * i / m - math.pi / 2; r = 1 / (abs(math.cos(a)) ** 2.6 + abs(math.sin(a)) ** 2.6) ** (1 / 2.6); x, y = r * math.cos(a) * w / 2, r * math.sin(a) * d / 2; y *= 1 if y > 0 else .78 + .22 * math.cos(x / w * 3); o.append((x * math.cos(tw) - y * math.sin(tw) + 3.4 * t * t, x * math.sin(tw) + y * math.cos(tw)))
        return o
    m = 24 if L < 2 else 12; fl = range(0, N, 1 if L < 2 else 4)
    for f in fl:
        s = 1 if L < 2 else 4; p0, p1 = np.array(plan(f / N, m)), np.array(plan((f + s) / N, m)); z0, z1 = ph + f * fh, ph + (f + s) * fh; zm = z0 + .8
        pm = p0 + (p1 - p0) * (.8 / (fh * s))
        for i in range(m):
            j = (i + 1) % m; ln = np.linalg.norm(pm[j] - pm[i]); u = (*((pm[j] - pm[i]) / ln), 0.)
            if L < 2: b.add([(*p0[i], z0), (*p0[j], z0), (*pm[j], zm), (*pm[i], zm)], [(0, 1, 2, 3)], OFFW); b.add([(*pm[i], zm), (*pm[j], zm), (*p1[j], z1), (*p1[i], z1)], [(0, 1, 2, 3)], pane((*pm[i], zm), u, ln, z1 - zm, GLT, 'escritorio', max(2, round(ln / 1.5)), 0, 2))
            else: b.add([(*p0[i], z0), (*p0[j], z0), (*p1[j], z1), (*p1[i], z1)], [(0, 1, 2, 3)], pane((*p0[i], z0), u, ln, z1 - z0, GLT, 'fachada', floors=s, sp=.2, spc=2))
        if L == 0: q = p0 * 1.025; b.extrude([tuple(a) for a in q], z0 - .12, z0 + .10, WHITE, True, True)
    zt = ph + N * fh; m = 60 if L == 0 else m; top = np.array(plan(1, m)); LG = Mat('7fe0d8', .3, 0, 'lamp'); DK = Mat('4a5258', .85); zd = zt + 3.6; cx = 3.4
    def deck(k=1., n=m, a0=0., a1=2 * math.pi, shut=True):
        o = []
        for i in range(n if shut else n + 1): a = a0 + (a1 - a0) * i / n - (math.pi / 2 if shut else 0); r = 1 / (abs(math.cos(a)) ** 3 + abs(math.sin(a)) ** 3) ** (1 / 3); o.append((cx + r * math.cos(a) * 14.6 * k, r * math.sin(a) * 13 * k))
        return np.array(o)
    dk = deck(); K = 7 if L == 0 else 4 if L == 1 else 2; rows_ = []
    for i in range(K + 1): u = i / K; e = 1 - math.cos(u * math.pi / 2); q = top + (dk * 1. - top) * (.15 * u + .85 * e); rows_.append([(*v, zt + (zd - .75 - zt) * math.sin(u * math.pi / 2) ** .9) for v in q])
    b.grid(np.array(rows_), WHITE, closed_v=True); ed = [tuple(v) for v in dk * 1.]; b.extrude(ed, zd - .75, zd, WHITE, False, False); cap(b, ed, zd, DK)       # flared underside and the flight deck
    if L < 2: o = [tuple(v) for v in deck(1.006)]; b.extrude(o, zd - .5, zd - .22, LG, False, False)
    n = 72 if L == 0 else 24; c = (9.2, -2.6, zd)                                                          # painted touch-down circle
    b.revolve([(6.1, .03), (6.6, .03)], Mat('f3c92e', .6), n, 'z', c); b.revolve([(0, .02), (6.1, .02)], Mat('59636a', .85), n, 'z', c)
    for x, z in ((-1.45, (.62, 4.6, .02)), (1.45, (.62, 4.6, .02)), (0, (2.4, .62, .02))): b.box((c[0] + x, c[1], zd + .045), z, WHITE)
    par = deck(.985, 24 if L < 2 else 12)
    for i in range(len(par)):                                                                               # parapet with a handrail
        a, q = par[i], par[(i + 1) % len(par)]; ln = np.linalg.norm(q - a); F = Face(b, (*a, zd), (*((q - a) / ln), 0)); F.box(-.02, 0, ln + .02, .62, -.24, 0, WHITE, ('bottom', 'left', 'right')) if L < 2 else F.rect(0, 0, ln, .7, WHITE)
        if L == 0: b.tube([F.p(0, .62, -.12), F.p(0, .98, -.12)], .03, METAL, 6)
        md = (a + q) / 2
        if len(par) == 24 and i % 2 == 0: a2, q2 = par[i], par[(i + 2) % 24]; l2 = np.linalg.norm(q2 - a2); m2 = (a2 + q2) / 2 * 1.; P.solid(float(m2[0]), float(m2[1]), zd, float(l2) + .2, .34, .92, math.atan2(*(q2 - a2)[::-1]))
        if L == 0 and i % 3 == 0: v = par[i] * 1.; v = np.array([cx, 0]) + (v - np.array([cx, 0])) * .955; b.sphere((*v, zd + .1), .11, LG, 5, 8)
    if L == 0: b.tube([(*v, zd + .98) for v in par] + [(*par[0], zd + .98)], .035, METAL, 6)
    sn = 20 if L == 0 else 10; ar = (1.45, 3.95); sl = deck(1.0, sn, *ar, shut=False); si = deck(.978, sn, *ar, shut=False); hs = [.62 + 10.4 * math.sin(math.pi * (i / sn) ** .82) ** 1.35 for i in range(sn + 1)]    # the lit sail that shields the plant room
    for i in range(sn):
        a, q, ai, qi = sl[i], sl[i + 1], si[i], si[i + 1]; ha, hq = zd + hs[i], zd + hs[i + 1]; b.add([(*a, zd - .1), (*q, zd - .1), (*q, hq), (*a, ha)], [(0, 1, 2, 3)], WHITE); b.add([(*qi, zd), (*ai, zd), (*ai, ha), (*qi, hq)], [(0, 1, 2, 3)], WHITE); b.add([(*a, ha), (*q, hq), (*qi, hq), (*ai, ha)], [(0, 1, 2, 3)], WHITE)
        if L < 2 and hs[i] > 1.6 and hs[i + 1] > 1.6: k = 1.006; ko, qo = deck(k, sn, *ar, shut=False)[[i, i + 1]]; b.add([(*ko, ha - .75), (*qo, hq - .75), (*qo, hq - .4), (*ko, ha - .4)], [(0, 1, 2, 3)], LG)
        if i % (sn // 5) == 0: q2 = sl[i + sn // 5]; md = (a + q2) / 2; P.solid(float(md[0]), float(md[1]), zd, float(np.linalg.norm(q2 - a)), .5, float(max(hs[i], hs[i + sn // 5])), math.atan2(*(q2 - a)[::-1])) if L == 0 else None
    rx, ry, rw, rd, rh = -5.6, 6.2, 7.2, 5.4, 3.3; b.box((rx, ry, zd + rh / 2), (rw, rd, rh), OFFW, .05); b.box((rx, ry, zd + rh + .1), (rw + .7, rd + .7, .24), WHITE, .06); P.solid(rx, ry, zd, rw, rd, rh + .2)                                   # plant room
    if L < 2:
        F = Face(b, (rx + rw / 2, ry - rd / 2, zd), (0, 1, 0), rd); F.box(1.4, 0, 2.7, 2.25, 0, .06, Mat('2f6f77', .45, .3)); F.box(1.32, 0, 2.78, 2.33, 0, .03, METAL); b.sphere(F.p(2.5, 1.05, .1), .05, METAL, 5, 8); F.box(1.7, 2.6, 2.4, 2.75, 0, .16, LG); G = Face(b, (rx - rw / 2, ry - rd / 2, zd), (1, 0, 0), rw)
        for x in (.8, 3.9): G.box(x - .06, 1.0, x + 2.36, 2.6, 0, .05, METAL); [G.box(x, 1.08 + k * .24, x + 2.3, 1.2 + k * .24, .05, .13, DK) for k in range(6)]
        P.light(F.p(2.05, 2.7, .8), 'cfe9ff', 10); P.light((13.5, 7.5, zd + 2.6), 'cfe9ff', 13); P.light((13.5, -10.5, zd + 2.6), 'cfe9ff', 13)
        for x, y in ((13.5, 7.5), (13.5, -10.5)): b.tube([(x, y, zd), (x, y, zd + 2.5)], .06, METAL, 8); b.box((x - .18, y, zd + 2.55), (.5, .3, .12), LG, .03)
        for x, y in ((6.2, 9.9), (9.4, 9.5)):                                                             # cooling units
            b.box((x, y, zd + .75), (2.4, 1.7, 1.3), OFFW, .06); b.revolve([(.62, 1.4), (.62, 1.5), (.56, 1.5), (.56, 1.42), (0, 1.42)], DK, 16, 'z', (x, y, zd)); P.solid(x, y, zd, 2.4, 1.7, 1.42) if L == 0 else None
            if L == 0: [b.box((x, y - .87, zd + .35 + k * .16), (2.0, .05, .07), DK) for k in range(6)]; [b.box((x + sx, y, zd + .05), (.12, 1.6, .1), METAL) for sx in (-1, 1)]
    mh = 15.; mz = zd + rh + .2; mp = (rx - 1.2, ry + .6)                                                # antenna mast with dishes
    for k in range(3): a = 2 * math.pi * k / 3; b.tube([(mp[0] + math.cos(a) * .55, mp[1] + math.sin(a) * .55, mz), (mp[0] + math.cos(a) * .16, mp[1] + math.sin(a) * .16, mz + mh)], .05, METAL, 6)
    if L == 0:
        for f in range(14):
            for k in range(3): r0, r1 = .55 - .39 * f / 14, .55 - .39 * (f + 1) / 14; a, a2 = 2 * math.pi * k / 3, 2 * math.pi * (k + 1) / 3; b.tube([(mp[0] + math.cos(a) * r0, mp[1] + math.sin(a) * r0, mz + mh * f / 14), (mp[0] + math.cos(a2) * r1, mp[1] + math.sin(a2) * r1, mz + mh * (f + 1) / 14)], .022, METAL, 4)
    if L < 2:
        for k, (h, a) in enumerate(((5.2, -1.2), (7.6, .4), (9.7, 2.6))): d = np.array((math.cos(a), math.sin(a), 0)); r = .85 - .12 * k; o = np.array((*mp, mz + h)) + d * .55; pr = [(0, 0.), (r * .5, .07), (r, .26), (r, .31), (r * .5, .12), (0, .05)]; ub = np.cross((0, 0, 1), d); nu = 18 if L == 0 else 10; b.grid(np.array([[o + d * z + (ub * math.cos(2 * math.pi * i / nu) + np.array((0, 0, 1)) * math.sin(2 * math.pi * i / nu)) * q for i in range(nu)] for q, z in pr]), WHITE, closed_v=True); b.tube([tuple(o), tuple(o + d * .62)], .03, METAL, 5); b.sphere(tuple(o + d * .62), .07, DK, 5, 8)
        for h in (6.4, 9, 11.4): b.box((mp[0], mp[1] + .42, mz + h), (.24, .14, 1.5), WHITE, .03); b.box((mp[0] + .4, mp[1] - .2, mz + h), (.24, .14, 1.5), WHITE, .03, rot=None)
    b.sphere((*mp, mz + mh + .1), .2, Mat('ff3020', .3, 0, 'lamp'), 6, 10)
    for k in range(7): t = (k + .5) / 7; P.solid(3.4 * t * t, 0, ph + N * fh * k / 7, 30 * (1 - .52 * t ** 1.8) * .93, 24 * (1 - .25 * t) * .93, N * fh / 7 + (.0 if k < 6 else 3.), .30 * t)
    for w_, d_ in ((28.6, 15.), (23.4, 21.4), (15., 25.6)): P.solid(cx, 0, zd - 3.2, w_, d_, 3.2)
    F0 = Face(b, (-22, -19, 0), (1, 0, 0), 44); P.sign(F0, 14, 6.6, 30, 9.6, .35, 'mare'); P.h = zd + 24
    if L < 2: F0.box(14, 4.3, 30, 4.8, 0, 6, WHITE); [b.tube([F0.p(x, 0, 5.4), F0.p(x, 4.3, 5.4)], .2, WHITE, 10) for x in (15, 29)]
    return P


def hotel(L, style='onda', w=38, d=15, floors=12, seed=1):
    P = Prefab(w, d + 3, 0, seed=seed); b, rg = P.b, P.rg; h0, fh = 5.0, 3.15; H = h0 + floors * fh; y0 = 1.2; F, Rr, Bk, Lf = faces(b, w, d, 0, y0, h0); G = faces(b, w, d, 0, y0); n = round(w / 3.8); bay = w / n
    k = 7; ho = [(w * i / k + .4, .05, w * (i + 1) / k - .4, 3.9, 0) for i in range(k)]; G[0].wall(0, 0, w, h0, ho, STONE, L, .3); [G[0].glaze(a, z0, c, z1, rg, L, .25, 4, 1, METAL, .07, ty='saguao') for a, z0, c, z1, _ in ho]
    for Q in G[1:]: Q.rect(0, 0, Q.L, h0, STONE)
    if L < 2: G[0].box(w * .28, 4.0, w * .72, 4.45, 0, 4.2, WALL2); [b.tube([G[0].p(x, 0, 3.8), G[0].p(x, 4, 3.8)], .16, WALL2, 8) for x in (w * .30, w * .70)]; G[0].box(-.2, h0 - .3, w + .2, h0, 0, .8, OFFW)
    P.sign(G[0], w * .5 - 4, 4.5, w * .5 + 4, 5.9, 4.0, 'hotel'); P.solid(0, y0, 0, w, d, H + 1); [P.pilar(e * w, y0 - d / 2 - 3.8, 0, .34, .34, 4.) for e in (-.2, .2)]; P.pilar(0, y0 - d / 2 - 2.1, 4., w * .44, 4.2, .45)
    H1, g1 = rows(F, 0, w, n, 0, floors, fh, bay * .80, 2.3, .08, rg, L, nx=2, fm=ALU, sl=None); F.wall(0, 0, w, floors * fh, H1, WALL, L, .15); g1()
    m = {'onda': 36, 'deco': 28, 'reto': 4}[style] if L == 0 else {'onda': 18, 'deco': 14, 'reto': 2}[style] if L == 1 else 0
    for f in range(floors + 1):
        z = f * fh
        if L == 2: F.box(0, z - .1, w, z + .85, 0, 1.6, OFFW, ('left', 'right')) if f < floors else None; continue
        x = np.linspace(0, w, m + 1)
        if style == 'onda': o = 1.45 + .75 * np.sin(x / w * 4 * math.pi + f * .55)
        elif style == 'deco': o = np.where(np.abs(x - w / 2) < w * .14, 2.0, 1.2)
        else: o = np.full(m + 1, 1.5)
        A = np.array([[F.p(q, z - .20, 0), F.p(q, z - .20, e), F.p(q, z + .02, e), F.p(q, z + .02, 0)] for q, e in zip(x, o)]); b.grid(A, WALL2, flip=False); 
        for q, e, fl in ((0, o[0], 1), (w, o[-1], 0)): b.poly([F.p(q, z - .2, 0), F.p(q, z - .2, e), F.p(q, z + .02, e), F.p(q, z + .02, 0)], WALL2, flip=not fl)
        if f == floors: continue
        gm = pane(F.p(0, z + .02, 0), F.u, w, .98, GLT, 'liso', 2 * round(w / 2.8), 0, 2 if L else 0) if style != 'deco' else WALL2
        Bq = np.array([[F.p(q, z + .02, e - .06), F.p(q, z + 1.0, e - .06)] for q, e in zip(x, o)]); b.grid(Bq, gm, flip=False); b.grid(Bq, gm, flip=True)
        if L == 0: b.tube([F.p(q, z + 1.02, e - .06) for q, e in zip(x, o)], .03, ALU, 4, caps=False)
        if L == 0:
            for i in range(n + 1): F.box(min(w - .14, max(0, bay * i - .07)), z + .02, min(w, max(.14, bay * i + .07)), z + fh - .2, 0, 1.0, WALL, ('top', 'bottom'))
    for Q in (Rr, Lf):
        H2, g2 = rows(Q, 1, d - 1, 3, 0, floors, fh, 1.1, 1.3, 1.0, rg, L, fm=ALU, sl=None); Q.wall(0, 0, d, floors * fh, H2, WALL, L, .12); g2()
    H2, g2 = rows(Bk, 0, w, n, 0, floors, fh, 1.3, 1.3, 1.0, rg, L, fm=ALU, sl=None); Bk.wall(0, 0, w, floors * fh, H2, WALL, L, .1); g2()
    flat_roof(b, w, d, H, rg, L, 0, y0)
    if style == 'deco' and L < 2:
        for s, hh, dd in ((.28, 3.2, .5), (.18, 6.0, .7), (.08, 9.2, .9)): b.box((0, -d / 2 + y0 + .4, H + hh / 2), (w * s, 1.6 + dd, hh), WALL2)
        for sx in (-1, 1): F.box(w / 2 + sx * w * .155 - .3, 0, w / 2 + sx * w * .155 + .3, floors * fh + 1.6, 0, 2.3, WALL)
    P.sign(Face(b, (-w / 2, -d / 2 + y0, H), (1, 0, 0)), w * .5 - 6, 1.1, w * .5 + 6, 3.3, .1, 'topo'); P.h = H + 4; return P


def loja(L, w=10, d=12, floors=1, seed=1, corner=False):
    P = Prefab(w, d, 0, seed=seed); b, rg = P.b, P.rg; h0 = 4.4; H = h0 + 3.3 * (floors - 1); Fs = faces(b, w, d); k = max(2, round(w / 3.6)); cc = [('c0392b', 'f3efe4'), ('1f7a5c', 'f3efe4'), ('1f5f99', 'f3efe4'), ('e0a526', 'f3efe4'), ('6b3fa0', 'f3efe4')][seed % 5]; m1, m2 = Mat(cc[0], .8, 0, 'cloth'), Mat(cc[1], .8, 0, 'cloth')
    for qi, F in enumerate(Fs):
        shop = qi == 0 or (corner and qi == 1); ho = []; W = F.L; kk = max(2, round(W / 3.6))
        if shop: ho = [(W * i / kk + .3, .04 if i == kk // 2 else .55, W * (i + 1) / kk - .3, 3.0, 0) for i in range(kk)]
        up = ()
        if floors > 1: H1, g1 = rows(F, 0, W, kk, h0, floors - 1, 3.3, 1.6, 1.4, .9, rg, L, nx=2, fm=WHITE); ho = ho + H1; up = g1
        F.wall(0, 0, W, H, ho, WALL, L, .22, zs=(.8,))
        if shop:
            for a, z0, c, z1, _ in ho[:kk]: F.glaze(a, z0, c, z1, rg, L, .18, 2, 1, ALU, .06, ty='loja'); F.rect(a, .05, c, .55, WALL2, .01) if z0 > .2 and L else None
            F.box(.0, 3.25, W, 4.25, 0, .16, WALL2, ('left', 'right')); P.sign(F, W * .12, 3.36, W * .88, 4.14, .18)
            if seed % 3 != 2 and L < 2: awning(F, .2, W - .2, 3.2, 1.5, .55, m1, m2, L)
            if L == 0: P.light(F.p(W / 2, 3.0, 1.0))
        if up: up()
        if L == 0 and qi: ac(F, W * .3, 2.6); pipes(F, H, L, rg, qi == 3, .2)
    flat_roof(b, w, d, H, rg, L, par=1.0); P.solid(0, 0, 0, w, d, H + 1); P.h = H + 2; return P


def casa(L, seed=1, w=11, d=10, floors=1):
    P = Prefab(w + 3, d + 9, 0, seed=seed); b, rg = P.b, P.rg; fh = 3.0; H = fh * floors + .2; y = 1.6; Fs = faces(b, w, d, 0, y)
    for qi, F in enumerate(Fs):
        W = F.L; ho = [(1.0, .05, 2.0, 2.2, 0), (W * .42, .95, W * .42 + 1.8, 2.2, 0)] if qi == 0 else [(1.2, 1, 2.6, 2.15, 0), (W - 3.0, 1, W - 1.6, 2.15, 0)]
        if floors > 1: ho += [(x, fh + .95, x + 1.5, fh + 2.2, 0) for x in (1.0, W * .5 - .75, W - 2.5)]
        F.wall(0, 0, W, H, ho, WALL, L, .15, zs=(.6,))
        for a, z0, c, z1, _ in ho:
            if z0 < .1: F.door(a, z0, c, z1, WOOD, L, .12, 3, 0, 1)
            else: F.glaze(a, z0, c, z1, rg, L, .12, 2, 1, WHITE, .05, 0, GL, WHITE)
        if L == 0: F.box(0, 0, W, .35, 0, .04, STONED)
    hip_roof(b, w, d, H, 2.1, TILE if seed % 2 else TILED, 0, y, .7, L, gable=seed % 3 == 0)
    F = Fs[0]                                                                      # veranda and garage
    if L < 2:
        z = 2.55; b.add([F.p(.2, z + .35, 0), F.p(w * .62, z + .35, 0), F.p(w * .62, z - .15, 2.4), F.p(.2, z - .15, 2.4)], [(3, 2, 1, 0), (0, 1, 2, 3)], TILE if seed % 2 else TILED); [F.box(x, 0, x + .22, z - .15, 2.05, 2.28, WALL2) for x in (.3, w * .3, w * .62 - .35)]; [P.solid(x + .11 - w / 2, y - d / 2 - 2.165, 0, .24, .24, z - .15) for x in (.3, w * .3, w * .62 - .35)]; F.box(0, 0, w * .64, .14, 0, 2.6, STONE)
    gy = -(d + 9) / 2 + .15; W = w + 3; h = 1.9; X = -W / 2                            # street wall with gate
    G = Face(b, (X, gy, 0), (1, 0, 0), W); gx = W * .62; [G.box(a, 0, c, h, -.18, 0, WALL) for a, c in ((0, 1.2), (2.2, gx), (gx + 3.1, W))]; b.add([G.p(0, 0, -.18), G.p(W, 0, -.18), G.p(W, h, -.18), G.p(0, h, -.18)], [(3, 2, 1, 0)], WALL) if L == 2 else None
    for a, c in ((0, 1.2), (2.2, gx), (gx + 3.1, W)): b.add([G.p(a, 0, -.18), G.p(c, 0, -.18), G.p(c, h, -.18), G.p(a, h, -.18)], [(3, 2, 1, 0)], WALL); G.box(a - .04, h, c + .04, h + .10, -.24, .06, WALL2); P.solid((a + c) / 2 + X, gy + .09, 0, c - a, .2, h)
    if L < 2:
        G.box(1.2, .05, 2.2, h, -.12, -.06, SHUT[seed % 6], costas=True)
        for i in range(12 if L == 0 else 4): x = gx + 3.1 * (i + .5) / (12 if L == 0 else 4); G.box(x - (.10 if L == 0 else .3), .08, x + (.10 if L == 0 else .3), h - .1, -.12, -.08, SHUT[seed % 6], costas=True)
        for sx in (-1, 1): b.box((sx * (W / 2 - .09), 0, h / 2), (.18, d + 8.7, h), WALL)
    P.solid(-W / 2 + .1, 0, 0, .2, d + 9, h); P.solid(W / 2 - .1, 0, 0, .2, d + 9, h); P.solid(0, y, 0, w, d, H + 1); b.box((W * .30, -d / 2 - 1.2, .03), (3.2, 5.2, .06), CONC)
    if L < 2: wt(b, (w * .3, y + d * .3, H + .3), .55)
    if L == 0:
        for i in range(5): a = X + 2.4 + i * .85; b.sphere((a, gy + .7, .35), (.42, .38, .45 + .1 * (i % 2)), PLANT, 5, 7)
    P.h = H + 2.1; return P


def galpao(L, w=28, d=40, seed=1, kind='zinc'):
    P = Prefab(w, d, 0, seed=seed); b, rg = P.b, P.rg; H = 8.0 if kind != 'hangar' else 7.0; Fs = faces(b, w, d); r = 2.4; wm = WALL
    doors = [(w * .5 - 3, .05, w * .5 + 3, 5.4, 0)] if kind != 'hangar' else [(1.2, .05, w - 1.2, 6.2, 0)]
    for qi, F in enumerate(Fs):
        ho = doors if qi == 0 else [(F.L * i / 6 + 1.2, H - 2, F.L * (i + 1) / 6 - 1.2, H - 1, 0) for i in range(6)]
        F.wall(0, 0, F.L, H, ho, wm, L, .3 if qi == 0 else .1); F.box(0, 0, F.L, 1.1, 0, .06, CONCD) if qi and L < 2 else None
        if qi == 0:
            a, z0, c, z1, _ = doors[0]
            if kind == 'hangar':
                F.rect(a, z0, c, z1, DARK, -.5 if L == 0 else .01); n = 6
                for i in (0, 1, 4, 5): q = (c - a) / n; F.box(a + q * i, z0, a + q * (i + 1) - .05, z1, -.45 + .1 * (i % 2), -.35 + .1 * (i % 2), METAL) if L < 2 else None
            else:
                F.rect(a, z0, c, z1, METAL, -.25 if L == 0 else .01)
                if L == 0: [F.box(a, z0 + k * .30, c, z0 + k * .30 + .05, -.25, -.20, ZINC, ('left', 'right')) for k in range(18)]
            P.sign(F, w * .5 - 5, H - 1.7, w * .5 + 5, H - .3, .1, 'ind')
        elif L < 2: [F.glass(a, z0, c, z1, -.08 if L == 0 else .01, GL, 'liso', 5, 0, 3) for a, z0, c, z1, _ in ho]
        if L == 0:
            for i in range(1, int(F.L / 4)): F.box(i * 4 - .1, 0, i * 4 + .1, H, 0, .10, wm, ('top', 'bottom')) if qi else None
    A, B_ = np.array((0, -d / 2 - .3, H + r)), np.array((0, d / 2 + .3, H + r)); W2 = w / 2 + .3; seg = 1 if kind != 'hangar' else (8 if L < 2 else 4)
    if seg == 1: pr = [(-W2, H - .05), (0, H + r), (W2, H - .05)]
    else: pr = [(-W2 * math.cos(math.pi * i / (2 * seg) * 1), H - .05 + r * 1.3 * math.sin(math.pi * i / (2 * seg) * 1)) for i in range(2 * seg + 1)] if 0 else [(-W2 * math.cos(math.pi * i / seg), H - .05 + r * 1.5 * math.sin(math.pi * i / seg)) for i in range(seg + 1)]
    b.grid(np.array([[(x, -d / 2 - .3, z), (x, d / 2 + .3, z)] for x, z in pr]), ZINC, flip=True)
    for y, fl in ((-d / 2, 0), (d / 2, 1)): b.poly([(x * (w / 2) / W2, y, max(H, z)) for x, z in pr], wm, flip=not fl)
    if L == 0:
        for i in range(5): y = -d / 2 + d * (i + .5) / 5; b.revolve([(0, .9), (.34, .8), (.42, .45), (.3, .4), (.3, 0)], ZINC, 10, 'z', (0, y, H + (r if seg == 1 else r * 1.5)))
    if kind == 'hangar': P.solid(0, d / 2 - .3, 0, w, .6, H); P.solid(-w / 2 + .3, 0, 0, .6, d, H); P.solid(w / 2 - .3, 0, 0, .6, d, H); P.solid(0, 0, H, w, d, r)
    P.solid(0, 0, 0, w, d, H + 1); P.h = H + r * 1.5; return P


def hangar(L):
    """Aircraft hangar: open sliding doors, arched steel ribs, workshop along the back wall. A plane fits inside."""
    w, d, H, R_ = 26, 24, 7.0, 3.6; P = Prefab(w, d, 0, seed=3); b, rg = P.b, P.rg; Fs = faces(b, w, d); IN = Mat('c6c4ba', .9); GR = Mat('5f7f86', .7); FL = Mat('8b8a86', .5); YE = Mat('e0a81e', .6); RD = Mat('b8322a', .4); seg = 20 if L == 0 else 10 if L == 1 else 5; a0, a1 = 5.4, w - 5.4
    arch = [(-(w / 2 + .3) * math.cos(math.pi * i / seg), H - .05 + R_ * math.sin(math.pi * i / seg)) for i in range(seg + 1)]
    for qi, F in enumerate(Fs):
        ho = [(1.2, .02, w - 1.2, 6.2, 0)] if qi == 0 else [(F.L * i / 6 + 1.0, H - 2.2, F.L * (i + 1) / 6 - 1.0, H - 1.0, 0) for i in range(6)]
        F.wall(0, 0, F.L, H, ho, WALL, L, .3 if qi == 0 else .12); F.box(0, 0, F.L, 1.1, 0, .06, CONCD) if qi and L < 2 else None
        if qi and L < 2: [F.glass(a, z0, c, z1, -.08 if L == 0 else .01, GL, 'liso', 5, 0, 3) for a, z0, c, z1, _ in ho]
        if qi and L == 0: [F.box(i * 4 - .1, 0, i * 4 + .1, H, 0, .10, WALL, ('top', 'bottom')) for i in range(1, int(F.L / 4))]; pipes(F, H - .2, L, rg, qi == 1)
    F = Fs[0]; P.sign(F, w * .5 - 5, H - .55, w * .5 + 5, H + .85, .12, 'hangar'); b.box((0, -d / 2 - .06, H + .15), (10.3, .08, 1.7), METAL) if L < 2 else None
    for s_ in (0, 1):                                                              # two sliding leaves at each side
        for k in range(2):
            x0 = 1.25 + k * 2.05; x1 = x0 + 2.15; x0, x1 = (x0, x1) if s_ == 0 else (w - x1, w - x0); y = -.42 + .12 * k; F.box(x0, .04, x1, 6.2, y, y + .08, METAL if L else ZINC); b.add([F.p(x1, .04, y), F.p(x0, .04, y), F.p(x0, 6.2, y), F.p(x1, 6.2, y)], [(0, 1, 2, 3)], METAL if L else ZINC) # seen from inside too
            if L == 0: [F.box(x0 + (x1 - x0) * i / 5 - .02, .3, x0 + (x1 - x0) * i / 5 + .02, 6.0, y + .08, y + .11, METAL) for i in range(1, 5)]; F.box(x0 + .02, .04, x1 - .02, .3, y + .08, y + .12, YE)
    if L < 2: F.box(1.2, 6.2, w - 1.2, 6.36, -.5, .04, METAL)
    b.grid(np.array([[(x, -d / 2 - .4, z), (x, d / 2 + .4, z)] for x, z in arch]), ZINC); b.grid(np.array([[(x * .985, -d / 2 - .4, z - .10), (x * .985, d / 2 + .4, z - .10)] for x, z in arch]), Mat('cfd0ca', .8), flip=True); [b.grid(np.array([[(x, y, z), (x * .985, y, z - .10)] for x, z in arch]), METAL, flip=y < 0) for y in (-d / 2 - .4, d / 2 + .4)]
    for y, fl in ((-d / 2, 0), (d / 2, 1)): b.poly([(x * (w / 2) / (w / 2 + .3), y, max(H, z)) for x, z in arch], WALL, flip=not fl)
    b.poly([(x * .97, d / 2 - .14, max(H - .1, z - .1)) for x, z in arch], IN, flip=True); b.poly([(x * .97, -d / 2 + .5, max(H - .8, z - .1)) for x, z in arch], IN)
    if L == 0: [b.revolve([(0, .9), (.34, .8), (.42, .45), (.3, .4), (.3, 0)], ZINC, 16, 'z', (0, -d / 2 + d * (i + .5) / 5, H + R_ - .02)) for i in range(5)]
    P.olho((0, 0, 1.7), (8., -7., 1.7), (-8., -7., 1.7), (0, 8., 1.7)); x0, x1, y0, y1 = -w / 2 + .32, w / 2 - .32, -d / 2 + .5, d / 2 - .32; b.add([(x0, y0 - .52, .02), (x1, y0 - .52, .02), (x1, y1, .02), (x0, y1, .02)], [(0, 1, 2, 3)], FL)
    IW = [Face(b, (x0, y1, 0), (1, 0, 0), x1 - x0), Face(b, (x0, y0, 0), (0, 1, 0), y1 - y0), Face(b, (x1, y1, 0), (0, -1, 0), y1 - y0)]
    for q in IW:                                                                   # inner lining with a light strip of windows
        for a, z0, c, z1, m in ((0, 1.3, q.L, H - 2.2, IN), (0, 0, q.L, 1.3, GR), (0, H - 1.0, q.L, H + .02, IN)): q.rect(a, z0, c, z1, m)
        [q.rect(q.L * i / 6 - .9 if i else 0, H - 2.2, q.L * i / 6 + .9 if i < 6 else q.L, H - 1.0, IN) for i in range(7)]; [q.glass(q.L * i / 6 + .9, H - 2.2, q.L * (i + 1) / 6 - .9, H - 1.0, -.05, GL, 'liso', 4, 0, 2) for i in range(6)] if L < 2 else None
        q.box(0, 1.28, q.L, 1.34, 0, .015, YE) if L < 2 else None
    if L < 2:
        for y in np.linspace(y0 + .3, y1 - .3, 6):                                 # steel ribs under the vault
            c = [(x * .955, y, z - .28) for x, z in arch]; b.tube([(x0 + .12, y, 0), *c[1:-1], (x1 - .12, y, 0)], .10, Mat('b8bcb9', .5), 6 if L == 0 else 4, squash=.6)
            if L == 0: e_ = [(x * .91, y, z - .72) for x, z in arch[2:-2]]; b.tube(e_, .045, Mat('b8bcb9', .5), 5); [b.tube([c[i + 2 + k], e_[i]], .022, Mat('b8bcb9', .5), 4, caps=False) for i in range(len(e_)) for k in (-1, 1)]
        [b.box((x, y, .022), (.10, 5.5, .006), YE) for x in (0,) for y in (-8.2, -1.8, 4.6)]
        for x in (-6.5, 0, 6.5):
            for y in (-6, 2): b.tube([(x, y, H + 2.4), (x, y, 7.2)], .012, IRON, 4); b.revolve([(.05, .34), (.10, .32), (.34, .03), (.33, .02), (.09, .29), (.05, .30)], Mat('3b5f58', .5), 18 if L == 0 else 8, 'z', (x, y, 6.9)); b.revolve([(0, .02), (.10, .04), (.13, .12), (.08, .22), (0, .22)], LAMP, 12, 'z', (x, y, 6.92))
        W0, W1, W2 = IW; bench = Mat('6b4a2e', .6)
        for xa, ln in ((-7.8, 6.6), (6.6, 5.6)): b.box((xa, y1 - .42, .88), (ln, .8, .08), bench, .012); b.box((xa, y1 - .42, .40), (ln - .3, .66, .05), METAL); [b.box((xa + s_ * (ln / 2 - .15), y1 - .42, .42), (.09, .7, .84), IRON) for s_ in (-1, 0, 1)]
        W0.box(1.9, 1.5, 7.6, 2.9, 0, .03, Mat('5a6468', .7)); W1.box(12, 0, 12.06, 2.6, 0, .6, METAL); [W1.box(8.2, z, 14.2, z + .05, 0, .62, METAL) for z in (.35, 1.15, 1.95)]; [W1.box(q, 0, q + .06, 2.5, .56, .62, METAL) for q in (8.2, 11.1, 14.14)]
    if L == 0:
        for i in range(12): q = 2.2 + i * .22; h = .72 - .045 * i; W0.box(q - .012, 2.72 - h, q + .012, 2.72, .03, .045, STEEL_); b.revolve([(.022, 0), (.036, 0), (.036, .014), (.022, .014)], STEEL_, 10, 'y', W0.p(q, 2.70 - h, .045)); b.revolve([(.018, 0), (.032, 0), (.032, .014), (.018, .014)], STEEL_, 10, 'y', W0.p(q, 2.735, .045))
        for i in range(8): W0.box(5.3 + .10 * i, 1.75, 5.325 + .10 * i, 2.0, .03, .045, STEEL_); W0.box(5.29 + .10 * i, 2.0, 5.335 + .10 * i, 2.18, .03, .065, [RD, YE, Mat('2468a8', .4)][i % 3])
        for x, m in ((-10.2, RD), (-9.7, YE), (4.6, Mat('2f4f8a', .45)), (8.6, RD)): b.box((x, y1 - .40, 1.03), (.34, .24, .20), m, .02, 2); b.tube([(x - .12, y1 - .40, 1.13), (x - .10, y1 - .40, 1.20), (x + .10, y1 - .40, 1.20), (x + .12, y1 - .40, 1.13)], .011, METAL, 6)
        for i, c in enumerate(('d8452e', '2a77b8', 'e9b52c', 'ece7da', '20252a')): b.revolve([(0, 0), (.09, 0), (.09, .22), (.095, .22), (.095, .235), (0, .235)], Mat('b9bcbd', .35, .6), 14, 'z', (5.6 + .26 * i, y1 - .32, .92)); b.revolve([(.0915, .03), (.0915, .18)], Mat(c, .5), 14, 'z', (5.6 + .26 * i, y1 - .32, .92))
        for z in (.40, 1.20, 2.0):
            for i in range(6): q = 8.75 + i * .98; W1.box(q - .30, z, q + .30, z + rg.uniform(.28, .5), .06, .56, Mat(('b98d5a', '8f9aa0', 'c9a06a', '6f8a6a')[int(rg.integers(4))], .85))
        pr = W0.p(12.7, 5.0 - .55, .12)                                            # old propeller on the wall
        for s_ in (-1, 1): b.tube([pr + (s_ * t * .98, 0, t * .22) for t in np.linspace(0, 1, 9)], [.07, .10, .115, .12, .12, .11, .095, .07, .03], bench, 10, squash=.35); b.tube([pr + (s_ * t * .98, 0, t * .22) for t in (.86, .93, 1.005)], [.092, .076, .034], YE, 10, squash=.38)
        b.revolve([(0, -.06), (.10, -.05), (.12, 0), (.10, .05), (0, .07)], STEEL_, 18, 'y', pr)
        en = np.array((3.6, y1 - 2.4, .98)); [b.revolve([(0, 0), (.16, 0), (.16, .02), *[q for j in range(6) for q in ((.19, .05 + .05 * j), (.19, .075 + .05 * j), (.155, .075 + .05 * j), (.155, .10 + .05 * j))], (.10, .40), (0, .41)], Mat('8d9296', .4, .7), 14, 'x' if 0 else ('y' if 0 else 'z'), en + (s_ * .0 + .30 * sy, 0, .16)) for s_ in (1,) for sy in (-1, 0, 1)]; b.box(en, (1.15, .55, .36), Mat('5d6468', .4, .6), .05, 2)  # engine on a stand
        for sx in (-.5, .5): b.tube([en + (sx, -.25, -.1), en + (sx * 1.2, -.42, -.94)], .03, RD, 8); b.tube([en + (sx, .25, -.1), en + (sx * 1.2, .42, -.94)], .03, RD, 8); [b.revolve([(0, -.03), (.06, -.03), (.06, .03), (0, .03)], RUBB, 14, 'x', en + (sx * 1.2, sy * .42, -.92)) for sy in (-1, 1)]
        for x, y, c in ((x0 + .5, -4.2, '2f5f9a'), (x0 + .5, -3.5, 'b8322a'), (x0 + 1.15, -3.9, '2f5f9a'), (x1 - .5, 5.6, 'c98a1e')): b.revolve([(0, 0), (.285, 0), (.30, .02), (.29, .29), (.305, .30), (.29, .31), (.29, .58), (.305, .59), (.29, .60), (.30, .87), (.285, .89), (.27, .87), (0, .87)], Mat(c, .45), 22, 'z', (x, y, 0))
        st = np.array((x1 - 1.6, -1.5, 0))                                         # boarding steps
        for k in range(4): b.box(st + (0, k * .28, .26 + k * .26), (.8, .30, .04), ZINC, .006)
        for sx in (-.42, .42): b.tube([st + (sx, -.2, 0), st + (sx, 1.05, 1.16)], .028, YE, 8); b.tube([st + (sx, 1.05, 1.16), st + (sx, 1.05, 0)], .028, YE, 8); b.tube(catmull([st + (sx, -.1, .10), st + (sx, 0, .95), st + (sx, .9, 1.95), st + (sx, 1.05, 1.16)], 5), .02, YE, 8)
        W2.box(3, 1.7, 5.4, 3.2, 0, .02, Mat('d9cfae', .8)); W2.box(3.15, 1.85, 5.25, 3.05, .02, .024, Mat('5f93a8', .8)); [b.tube([W2.p(3.3 + .35 * i, 2.0 + .16 * ((i * 7) % 5), .026), W2.p(3.7 + .30 * i, 2.1 + .17 * ((i * 3) % 5), .026)], .006, RD, 4) for i in range(5)]           # wall chart
    P.solid(0, d / 2 - .16, 0, w, .32, H); P.solid(-w / 2 + .16, 0, 0, .32, d, H); P.solid(w / 2 - .16, 0, 0, .32, d, H); P.solid(0, 0, H + .4, w, d, R_ - .6)
    for s_ in (-1, 1): P.solid(s_ * (w / 2 - 2.75), -d / 2 + .3, 0, 5.5, .5, H)
    P.solid(-7.8, y1 - .42, 0, 6.6, .8, .95); P.solid(6.6, y1 - .42, 0, 5.6, .8, .95); P.solid(x0 + .32, .2, 0, .64, 6.2, 2.5); P.solid(3.6, y1 - 2.4, 0, 1.2, .8, 1.5); P.solid(x0 + .7, -3.9, 0, 1.0, 1.3, .9); P.solid(x1 - .5, 5.6, 0, .6, .6, .9); P.solid(x1 - 1.6, -1.0, 0, .9, 1.3, 1.2)
    P.light((0, 2, 6.5), 'fff0cf', 14); P.light((0, -10, 6), 'fff0cf', 14); P.h = H + R_; return P


def posto(L):
    """Fuel station with a sweeping canopy."""
    P = Prefab(26, 20, 0, seed=3); b, rg = P.b, P.rg; b.box((0, 0, .04), (26, 20, .08), CONC); c1 = Mat('f2b52a', .45); c2 = Mat('1f6e63', .45); LT = Mat('fff6dc', .4, 0, 'lamp')
    o = rrect(16, 10, 1.5, 4); q = [(x - 3, y - 4) for x, y in o]; b.extrude(q, 5.0, 5.9, c1, True, True); q2 = [(x * 1.004 - 3, y * 1.004 - 4) for x, y in o]; b.extrude(q2, 5.2, 5.45, c2, False)
    for x in (-8, 2): b.box((x, -4, 2.5), (.5, .5, 5), OFFW, .06, 1); P.solid(x, -4, 0, .6, .6, 5)
    for x in (-8, 2):
        b.box((x, -4, .14), (1.4, 6.2, .16), CONCD, .08, 1)
        for y in (-5.8, -2.2):
            b.box((x, y, 1.05), (.62, .95, 1.75), WHITE, .06, 1); b.box((x, y, 1.98), (.64, .97, .16), c1); [b.box((x + s * .315, y, 1.45), (.02, .6, .42), DARK) for s in (1, -1)]; P.solid(x, y, 0, .8, 1.1, 2)
            if L == 0: [b.tube([(x + s * .3, y + .3, 1.1), (x + s * .45, y + .42, .7), (x + s * .42, y + .3, .45), (x + s * .33, y + .15, .9)], .022, RUBB, 5) for s in (1, -1)]
    for x in (-8, -3, 2):
        for y in (-6, -2): b.box((x, y, 4.98), (1.2, .5, .05), LT); 
    P.light((-3, -4, 4.6), 'fff2d8', 14); w, d = 11, 6; F = faces(b, w, d, 5, 6)
    for i, f in enumerate(F):
        ho = [(.4, .1, w * .45, 2.7, 0), (w * .5, .1, w * .62, 2.5, 0), (w * .66, .1, w - .4, 2.7, 0)] if i == 0 else []; f.wall(0, 0, f.L, 3.6, ho, WHITE, L, .15); [f.glaze(*h[:4], rg, L, .12, 2, 1, ALU, .05, ty='loja') for h in ho]; f.box(0, 2.95, f.L, 3.65, 0, .12, c2)
    P.sign(F[0], 2, 3.02, 9, 3.58, .14); flat_roof(b, w, d, 3.6, rg, L, 5, 6, .4, WHITE, 1 if L == 0 else 0); P.solid(5, 6, 0, w, d, 4)
    b.box((11.5, -8.6, 3.2), (.35, .35, 6.4), OFFW); b.box((11.5, -8.6, 5.6), (2.4, .3, 2.6), c1, .1, 2); P.sign(Face(b, (10.3, -8.76, 0), (1, 0, 0)), .15, 4.5, 2.25, 6.7, .02, 'posto'); P.solid(11.5, -8.6, 0, .5, .5, 6); P.h = 7; return P


AZ, AZM, AZL = Mat('1d4a94', .22), Mat('5f90cd', .22), Mat('eaf1f5', .22)


def azulejo(F, x0, z0, x1, z1, L, scene, frame):
    """Panel of blue and white tiles with a small painted scene, set in a stone frame."""
    b = F.b; W, H = x1 - x0, z1 - z0
    for q in ((x0 - .16, z0 - .16, x1 + .16, z0), (x0 - .16, z1, x1 + .16, z1 + .16), (x0 - .16, z0, x0, z1), (x1, z0, x1 + .16, z1)): F.box(*q, 0, .10, frame)
    if L > 0: F.rect(x0, z0, x1, z1, AZL if L == 1 else Mat('a9c0dc', .4), .02); return F.rect(x0 + W * .2, z0 + H * .2, x1 - W * .2, z1 - H * .2, AZM, .03) if L == 1 else None
    F.rect(x0, z0, x1, z1, AZL, .02); nx = round(W / .3); nz = round(H / .3); cw, ch = W / nx, H / nz; P = lambda u, v, d=.034: F.p(x0 + W * u, z0 + H * v, d)
    for i in range(nx):
        for j in range(nz):
            if 0 < i < nx - 1 and 0 < j < nz - 1: continue
            cx, cz = x0 + (i + .5) * cw, z0 + (j + .5) * ch; r = .40; b.add([F.p(cx, cz - ch * r, .027), F.p(cx + cw * r, cz, .027), F.p(cx, cz + ch * r, .027), F.p(cx - cw * r, cz, .027)], [(0, 1, 2, 3)], AZ); r = .17; b.add([F.p(cx, cz - ch * r, .031), F.p(cx + cw * r, cz, .031), F.p(cx, cz + ch * r, .031), F.p(cx - cw * r, cz, .031)], [(0, 1, 2, 3)], AZL)
    u0, v0 = 1 / nx, 1 / nz; pol = lambda pts, m, d=.034: b.add([P(*q, d) for q in pts], [tuple(range(len(pts)))], m); bar = lambda a, c, e, f, m, d=.034: pol([(a, c), (e, c), (e, f), (a, f)], m, d)
    bar(u0, v0, 1 - u0, 1 - v0, AZM, .026); bar(u0 + .02, v0 + .015, 1 - u0 - .02, 1 - v0 - .015, AZL, .030); sun = [(.72 + .085 * math.cos(a) * H / W, .74 + .085 * math.sin(a)) for a in np.arange(16) * math.pi / 8]; pol(sun, AZM)
    if scene == 'barco':
        w = lambda y, k, n=14: [(u0 + .02 + (1 - 2 * u0 - .04) * i / n, y + .012 * math.sin(i * 1.6 + k)) for i in range(n + 1)]
        for y, m, d in ((.36, AZM, .034), (.27, AZ, .038), (.19, AZM, .042)):
            t = w(y, y * 20); [pol([(t[i][0], v0 + .015), (t[i + 1][0], v0 + .015), t[i + 1], t[i]], m, d) for i in range(len(t) - 1)]
        pol([(.30, .34), (.36, .275), (.66, .275), (.74, .36), (.60, .335), (.42, .335)], AZ, .046); bar(.505, .33, .52, .74, AZ, .040); pol([(.53, .37), (.69, .39), (.53, .70)], AZM, .044); pol([(.49, .37), (.49, .66), (.35, .39)], AZ, .044)
    else:
        n = 12; hill = [(u0 + .02 + (1 - 2 * u0 - .04) * i / n, .26 + .10 * math.sin(i / n * 3.4 + .3)) for i in range(n + 1)]; [pol([(hill[i][0], v0 + .015), (hill[i + 1][0], v0 + .015), hill[i + 1], hill[i]], AZM) for i in range(n)]
        bar(.52, .30, .72, .46, AZ, .038); pol([(.50, .46), (.74, .46), (.62, .56)], AZ, .038); bar(.60, .56, .635, .63, AZ, .038); bar(.585, .30, .655, .40, AZL, .042); tr = [(.30, .28), (.325, .28), (.315, .62), (.295, .62)]; pol(tr, AZ, .040)
        for a in (-.5, .15, .8, 1.6, 2.4, 3.0, 3.65): c_, s_ = math.cos(a), math.sin(a); k = H / W; pol([(.305, .62), (.305 + .10 * c_ * k - .018 * s_, .62 + .10 * s_ + .03), (.305 + .17 * c_ * k, .62 + .17 * s_ - .03), (.305 + .09 * c_ * k + .018 * s_, .62 + .09 * s_ - .01)], AZ, .040)


def igreja(L):
    """Baroque church facing the old square."""
    P = Prefab(18, 34, 0, seed=2); b, rg = P.b, P.rg; w, d, H = 11, 27, 11.5; y = 2.4; F, Rr, Bk, Lf = faces(b, w, d, 0, y); T = Mat('b9a37a', .9)
    ho = [(4.2, .4, 6.8, 5.0, 1.3), (1.2, 6.4, 2.5, 9.2, .65), (4.7, 6.4, 6.3, 9.4, .8), (8.5, 6.4, 9.8, 9.2, .65)]; F.wall(0, 0, w, H, ho, WALL, L, .35); F.door(*ho[0][:4], WOOD, L, .3, 4, 1.3, 2, 'liso'); [F.glaze(*h[:4], rg, L, .25, 2, 4, WHITE, .06, h[4], ty='liso') for h in ho[1:]]
    n = 28; g = lambda x: H + 4.6 * max(0, math.cos((x / w - .5) * math.pi)) ** 1.4 + .6 * (abs(x / w - .5) < .22) + .0; xs = np.linspace(0, w, n + 1)    # curved gable
    for i in range(n):
        a, c = xs[i], xs[i + 1]; b.add([F.p(a, H, 0), F.p(c, H, 0), F.p(c, g(c), 0), F.p(a, g(a), 0), F.p(a, H, -.6), F.p(c, H, -.6), F.p(c, g(c), -.6), F.p(a, g(a), -.6)], [(0, 1, 2, 3), (7, 6, 5, 4)], WALL); b.add([F.p(a, g(a), .14), F.p(c, g(c), .14), F.p(c, g(c) + .28, .14), F.p(a, g(a) + .28, .14), F.p(c, g(c) + .28, -.7), F.p(a, g(a) + .28, -.7), F.p(a, g(a), 0), F.p(c, g(c), 0), F.p(a, g(a), -.7), F.p(c, g(c), -.7)], [(0, 1, 2, 3), (3, 2, 4, 5), (6, 7, 1, 0), (5, 4, 9, 8)], T)
    c = F.p(w / 2, H + 2.6, .05); 
    if L < 2: b.revolve([(.95, 0), (.95, .12), (.75, .12), (.75, 0)], T, 18, 'y', c + (0, .0, 0)); b.revolve([(0, .01), (.75, .01)], pane(c - (.75, 0, .75), (1, 0, 0), 1.5, 1.5, GL, 'liso', 1), 18, 'y', c, flip=False); F.mould(0, w, H - .5, CORN, T, False); F.mould(0, w, 5.7, BAND, T, False); [F.box(x, 0, x + .5, H - .5, 0, .16, T) for x in (0, 3.3, 7.2, w - .5)]
    b.box((0, -d / 2 + y - .2, H + 5.9), (.16, .16, 1.9), T); b.box((0, -d / 2 + y - .2, H + 6.2), (.95, .15, .16), T)
    for sx in (-1, 1):                                                              # bell towers
        tx = sx * (w / 2 + 1.75); tw = 3.5; Q = faces(b, tw, tw + .6, tx, -d / 2 + y + 1.6); th = 16.5
        for k, f in enumerate(Q):
            h2 = [(f.L / 2 - .75, 12.2, f.L / 2 + .75, 15.4, .75)]; f.wall(0, 0, f.L, th, h2, WALL, L, .4); f.rect(h2[0][0], h2[0][1], h2[0][2], h2[0][3], DARK, -.42 if L == 0 else .01)
            if L < 2: [f.mould(0, f.L, z, CORN if z > 16 else BAND, T) for z in (5.7, 11.0, th - .42)]; [f.box(x, 0, x + .3, th - .4, 0, .08, T) for x in (0, f.L - .3)]
        cx, cy = tx, -d / 2 + y + 1.6; b.revolve([(2.15, 0), (2.2, .3), (2.0, 1.2), (1.4, 2.3), (.75, 2.9), (.35, 3.3), (.30, 3.8), (.42, 4.0), (0, 4.6)], TILED if 0 else T, 12 if L == 0 else 6, 'z', (cx, cy, th)); b.box((cx, cy, th + 5.1), (.09, .09, 1.2), IRON); b.box((cx, cy, th + 5.3), (.6, .09, .09), IRON); P.solid(cx, cy, 0, tw, tw + .6, th + 3)
        if L == 0: b.revolve([(.12, .7), (.25, .55), (.34, .1), (.46, 0)], Mat('8a6a2c', .4, 1.), 12, 'z', (cx, cy, 13.0))
    for Q in (Rr, Lf):
        H2, g2 = rows(Q, 6, d - 1, 5, 0, 1, H, 1.1, 2.8, 5.6, rg, L, arch=.55, nz=3, ty='liso'); Q.wall(0, 0, d, H, H2, WALL, L, .25); g2(); [Q.box(6 + (d - 7) * i / 5 - .3, 0, 6 + (d - 7) * i / 5 + .3, H - .6, 0, .3, T, taper=(0, .0)) for i in range(6)] if L < 2 else None
    # the back looks at the square too: door of the sacristy, tile panels, windows and a round one in the gable
    hb = [(4.65, .3, 6.35, 3.6, .85), (1.7, 6.5, 2.9, 9.3, .6), (8.1, 6.5, 9.3, 9.3, .6)]; Bk.wall(0, 0, w, H, hb, WALL, L, .28); Bk.door(*hb[0][:4], WOOD, L, .22, 3, .85, 2, 'liso'); [Bk.glaze(*h[:4], rg, L, .2, 2, 4, WHITE, .06, h[4], ty='liso') for h in hb[1:]]
    azulejo(Bk, 1.25, 1.55, 3.65, 4.55, L, 'barco', T); azulejo(Bk, 7.35, 1.55, 9.75, 4.55, L, 'igreja', T)
    if L < 2:
        Bk.mould(0, w, H - .5, CORN, T, False); Bk.mould(0, w, 5.5, BAND, T, False); [Bk.box(x, 0, x + .55, H - .5, 0, .16, T) for x in (0, w - .55)]
        for x0_, x1_ in ((.55, 4.35), (6.65, w - .55)): Bk.box(x0_, 0, x1_, .85, 0, .10, T); Bk.box(x0_ + .3, 0, x1_ - .3, .42, .10, .55, STONE); Bk.box(x0_ + .22, .42, x1_ - .22, .52, .10, .62, STONED)
        Bk.box(4.35, 0, 4.65, 2.95, 0, .16, T); Bk.box(6.35, 0, 6.65, 2.95, 0, .16, T); Bk.box(4.25, 3.72, 6.75, 3.98, 0, .30, T, taper=(.04, 0)); b.add([Bk.p(4.35, 3.98, .24), Bk.p(6.65, 3.98, .24), Bk.p(5.5, 4.75, .24), Bk.p(4.35, 3.98, 0), Bk.p(6.65, 3.98, 0), Bk.p(5.5, 4.75, 0)], [(0, 1, 2), (1, 4, 5, 2), (3, 0, 2, 5)], T); Bk.box(4.2, 0, 6.8, .15, 0, 1.1, STONE); Bk.box(4.4, .15, 6.6, .3, 0, .75, STONE)
        for h in hb[1:]: Bk.box(h[0] - .16, h[1] - .22, h[2] + .16, h[1], 0, .16, T); Bk.box(h[0] - .14, h[1], h[0], h[3] - h[4], 0, .08, T); Bk.box(h[2], h[1], h[2] + .14, h[3] - h[4], 0, .08, T)
        co = Bk.p(w / 2, H + 1.15, .47); b.revolve([(.98, 0), (.98, .14), (.76, .14), (.76, 0)], T, 18, 'y', co, flip=True); b.revolve([(0, .02), (.76, .02)], pane(co - (.76, 0, .76), (1, 0, 0), 1.52, 1.52, GL, 'liso', 1), 18, 'y', co)
        for q_, x_ in ((Rr, 0), (Lf, 0)): q_.box(0, 0, d, .85, 0, .10, T)
        yb = y + d / 2 + .25; b.box((0, yb, H + 4.35), (.13, .13, 1.5), IRON); b.box((0, yb, H + 4.6), (.8, .13, .13), IRON); P.solid(-3.05, y + d / 2 + .3, 0, 3.3, .6, .5); P.solid(3.05, y + d / 2 + .3, 0, 3.3, .6, .5)
    hip_roof(b, w, d - .8, H, 3.6, TILE, 0, y + .4, .45, L, gable=True); b.extrude([(-6.5, -d / 2 + y - 3.2), (6.5, -d / 2 + y - 3.2), (6.5, -d / 2 + y), (-6.5, -d / 2 + y)], 0, .2, STONE); b.extrude([(-5.5, -d / 2 + y - 2.3), (5.5, -d / 2 + y - 2.3), (5.5, -d / 2 + y), (-5.5, -d / 2 + y)], .2, .4, STONE)
    P.solid(0, y, 0, w, d, H + 2); P.light(F.p(w / 2, 5.4, 2.), 'ffd59a', 12); P.h = 24; return P


def farol(L):
    """Lighthouse on the headland: red and white bands, gallery, lens."""
    P = Prefab(14, 14, 0, seed=2); b = P.b; n = 40 if L == 0 else 16 if L == 1 else 8; RD = Mat('b8322a', .55); r = lambda z: 3.3 - 1.25 * (z / 30) ** .8; z = 0; 
    [b.extrude([(math.cos(a) * q, math.sin(a) * q) for a in np.arange(n) * 2 * math.pi / n], -2.5, zz, STONE) for q, zz in ((6.6, .24), (6.2, .5))]; roda = np.arange(24) * math.pi / 12; [P.casco([(q * math.cos(a), q * math.sin(a), zz) for q, zz in pf for a in roda]) for pf in (((6.6, -2.5), (6.6, .24)), ((6.2, -2.5), (6.2, .5)), ((3.9, .4), (3.8, 1.4), (3.4, 1.6)), ((3.3, 1.2), (2.05, 31.2)), ((2.05, 31.2), (3.3, 32.), (3.3, 32.3)), ((1.55, 32.3), (1.55, 35.3), (1.85, 35.3), (.25, 37.3)))]; b.revolve([(3.9, .5), (3.8, 1.4), (3.4, 1.6)], STONE, n, 'z')
    for i in range(6): a, c = i * 5, (i + 1) * 5; zz = np.linspace(a, c, 3 if L < 2 else 2); b.revolve([(r(q), q + 1.2) for q in zz], WHITE if i % 2 else RD, n, 'z')
    b.revolve([(2.05, 31.2), (3.3, 32.0), (3.3, 32.3), (2.0, 32.3)], OFFW, n, 'z')
    if L < 2:
        for h in (.5, 1.05): b.revolve([(3.18, 32.3 + h), (3.24, 32.3 + h), (3.24, 32.36 + h), (3.18, 32.36 + h), (3.18, 32.3 + h)], IRON, n, 'z')
        for i in range(n): a = 2 * math.pi * i / n; b.tube([(3.2 * math.cos(a), 3.2 * math.sin(a), 32.3), (3.2 * math.cos(a), 3.2 * math.sin(a), 33.4)], .025, IRON, 4, caps=False)
    b.revolve([(1.55, 32.3), (1.55, 33.0)], WHITE, n, 'z'); b.revolve([(1.5, 33.0), (1.5, 35.3)], pane((-1.5, 0, 33.0), (1, 0, 0), 3, 2.3, GL, 'liso', 4), n, 'z'); b.revolve([(.0, 33.2), (.55, 33.4), (.7, 34.1), (.55, 34.8), (0, 35)], Mat('fff2c4', .1, 0, 'lamp'), 12, 'z'); b.revolve([(1.85, 35.3), (1.5, 36.1), (.5, 36.8), (.25, 37.3), (0, 37.5)], RD, n, 'z')
    F = Face(b, (-1, -3.42, .5), (1, 0, 0)); F.box(.26, 0, .48, 2.35, -.5, .30, STONE); F.box(1.52, 0, 1.74, 2.35, -.5, .30, STONE); F.box(.26, 2.35, 1.74, 2.62, -.5, .30, STONE); F.box(.16, 2.62, 1.84, 2.74, -.5, .40, STONE); F.door(.48, .02, 1.52, 2.35, WOOD, L, -.16 if L == 0 else .01, 3, 0, 1)
    if L == 0:                                                                     # small windows up the shaft
        for i in range(5): z_ = 5.5 + i * 5.2; q = -math.pi / 2 + (i % 2) * .9 - .45; r_ = r(z_ - 1.2); G = Face(b, (math.cos(q) * (r_ - .10) - math.sin(q) * -.30, math.sin(q) * (r_ - .10) + math.cos(q) * -.30, z_), (-math.sin(q), math.cos(q), 0)); G.box(-.08, -.10, .68, 0, -.1, .22, STONE); G.box(-.08, .95, .68, 1.05, -.1, .22, STONE); G.box(-.08, 0, 0, .95, -.1, .19, STONE); G.box(.6, 0, .68, .95, -.1, .19, STONE); G.glass(0, 0, .6, .95, .11, GL, 'casa', 2, 0, 1)
    Fs = faces(b, 8, 6, 0, 8.2)
    for i, f in enumerate(Fs): ho = [(1.2, .9, 2.4, 2.1, 0), (f.L - 2.4, .9, f.L - 1.2, 2.1, 0)]; f.wall(0, -2, f.L, 3.0, ho, WALL, L, .14); [f.glaze(*h[:4], P.rg, L, .1, 2, 1, WHITE, .05) for h in ho]
    hip_roof(b, 8, 6, 3.0, 1.6, TILE, 0, 8.2, .5, L); P.solid(0, 8.2, -2, 8, 6, 5.4); P.h = 37.5; return P


def delegacia(L):
    P = Prefab(26, 18, 0, seed=4); b, rg = P.b, P.rg; w, d, H = 26, 16, 10.8; Fs = faces(b, w, d, 0, 1); BL = Mat('1f3a63', .5)
    for i, F in enumerate(Fs):
        n = round(F.L / 3.2); ho = [(F.L / 2 - 2.6, .05, F.L / 2 + 2.6, 3.2, 0)] if i == 0 else []; H1, g1 = rows(F, .6, F.L - .6, n, 0, 3, 3.6, 1.7, 1.6, 1.0, rg, L, nx=2, fm=ALU, ty='escritorio', skip=[(0, k) for k in range(n)] if i == 0 else ()); F.wall(0, 0, F.L, H, ho + H1, WALL, L, .2); g1()
        for h in ho: F.glaze(*h[:4], rg, L, .18, 4, 1, ALU, .06, ty='saguao')
        F.box(0, 3.35, F.L, 3.75, 0, .10, BL); F.box(0, H - .5, F.L, H, 0, .10, BL)
        if i == 0: [F.glaze(a, .9, a + 3.4, 2.6, rg, 1, 0, 3, 1, ALU, ty='escritorio') for a in (1.4, 5.4, w - 8.8, w - 4.8)]
    F = Fs[0]; F.box(w / 2 - 4, 3.35, w / 2 + 4, 3.85, 0, 3.0, BL); [b.box(F.p(x, 1.7, 2.7), (.35, .35, 3.4), OFFW) for x in (w / 2 - 3.6, w / 2 + 3.6)]; [P.pilar(*F.p(x, 0, 2.7)[:2], 0, .35, .35, 3.4) for x in (w / 2 - 3.6, w / 2 + 3.6)]; P.pilar(*F.p(w / 2, 0, 1.5)[:2], 3.35, 8, 3, .5); P.sign(F, w / 2 - 3.4, 3.90, w / 2 + 3.4, 4.86, 2.9, 'policia'); flat_roof(b, w, d, H, rg, L, 0, 1); b.box((6, 3, H + 7), (.18, .18, 9), METAL); P.solid(0, 1, 0, w, d, H + 1); P.light(F.p(w / 2, 3.2, 2), 'dfeaff', 10); P.h = H + 11; return P


def hospital(L):
    P = Prefab(40, 24, 0, seed=5); b, rg = P.b, P.rg; RD = Mat('1f8a70', .5); w, d = 40, 20; Fs = faces(b, w, d, 0, 2); H = 18.4
    for i, F in enumerate(Fs):
        n = round(F.L / 3.6); H1, g1 = rows(F, .4, F.L - .4, n, 4.4, 4, 3.5, 2.5, 1.7, .95, rg, L, nx=2, fm=ALU, ty='escritorio', far=None); ho = [(F.L * .5 - 4, .05, F.L * .5 + 4, 3.4, 0)] if i == 0 else []; F.wall(0, 0, F.L, H, ho + H1, WHITE, L, .15); g1(); [F.glaze(*h[:4], rg, L, .12, 6, 1, ALU, .06, ty='saguao') for h in ho]
        [F.box(0, 4.3 + 3.5 * f, F.L, 4.5 + 3.5 * f, 0, .25, WALL) for f in range(5)] if L < 2 else None
    F = Fs[0]; F.box(w / 2 - 6, 3.7, w / 2 + 6, 4.4, 0, 5, RD); [b.box(F.p(x, 1.85, 4.6), (.4, .4, 3.7), OFFW) for x in (w / 2 - 5.5, w / 2 + 5.5)]; [P.solid(s * 5.5, -12.6, 0, .4, .4, 3.7) for s in (-1, 1)]; P.solid(0, -10.5, 3.7, 12, 5, .7); q = F.p(w - 4, H - 3.2, .1); b.box(q, (3.0, .25, 1.0), RD); b.box(q, (1.0, .25, 3.0), RD); P.sign(F, w / 2 - 5, 3.78, w / 2 + 5, 4.34, 5.02, 'hospital')
    flat_roof(b, w, d, H, rg, L, 0, 2, 1.0, WHITE); c = (-10, 2, H + .5); b.revolve([(0, .6), (6, .6), (6, 0)], CONCD, 20, 'z', c); b.revolve([(5.2, .62), (5.5, .62)], WHITE, 20, 'z', c); [b.box((c[0] + x, c[1], c[2] + .62), s, WHITE) for x, s in ((-1.3, (.6, 4, .02)), (1.3, (.6, 4, .02)), (0, (2, .6, .02)))]; P.solid(0, 2, 0, w, d, H + 1); P.light(F.p(w / 2, 3.4, 3), 'ffffff', 12); P.h = H + 4; return P


def bar_zefa(L):
    """Dona Zefa's bar with the pirate radio mast on the roof."""
    P = sobrado(L, 9.6, 2, 9, 'flat', 'long', .5, True); b, rg = P.b, P.rg; F = Face(b, (-4.8, -5.75, 0), (1, 0, 0), 9.6); awning(F, .3, 9.3, 3.35, 1.75, .45, Mat('7a3b8f', .85, 0, 'cloth'), Mat('f3d9a0', .85, 0, 'cloth'), L); H = P.h
    if L < 2:
        b.box((1.6, 1.5, H + .6), (4, 3.4, 2.8), WALL2); m = np.array((-2.6, 2.4, H - 1.1)); q = 15.; 
        for k in range(3):
            a = k * 2.094; p0, p1 = m + (.62 * math.cos(a), .62 * math.sin(a), 0), m + (.14 * math.cos(a), .14 * math.sin(a), q); b.tube([p0, p1], .045, RUST, 5)
            if L == 0:
                for i in range(12): t = i / 12; t2 = (i + 1) / 12; a2 = a + 2.094; s = .62 - .48 * t; s2 = .62 - .48 * t2; b.tube([m + (s * math.cos(a), s * math.sin(a), q * t), m + (s2 * math.cos(a2), s2 * math.sin(a2), q * t2)], .018, RUST, 3, caps=False)
        b.tube([m + (0, 0, q), m + (0, 0, q + 2.4)], .03, METAL, 5); b.sphere(m + (0, 0, q + .2), .16, Mat('ff3020', .3, 0, 'lamp'), 5, 6); [b.box(m + (0, 0, q * f), (1.8, .06, .06), METAL) for f in (.6, .72, .84)]
    P.signs = []; P.sign(F, 1.6, 3.46, 8.0, 4.06, .12, 'zefa'); P.light(F.p(4.8, 3.0, 1.5), 'ffcf8a', 11); P.h = H + 15; return P


def oficina(L):
    """Binho's garage. The left bay is open: cars drive in to be repaired and painted."""
    P = Prefab(16, 14, 0, seed=6); b, rg = P.b, P.rg; w, d, H = 16, 13, 5.4; F, *O = faces(b, w, d, 0, .5); ho = [(1, .0, 6.2, 4.0, 0), (6.8, .03, 12, 4.0, 0), (13, .03, 14.2, 2.3, 0)]; F.wall(0, 0, w, H, ho, WALL, L, .3); x0, x1, y0, y1, T = -7.7, -1.5, -5.7, 3.6, 4.4
    IN = Mat('cfcabd', .9); FL = Mat('7b7a76', .55); RD = Mat('b8322a', .4); YE = Mat('e0a81e', .6)
    for a, c, m in (((x0, y0, .02), (x1, y1, .02), FL), ((x0, y0, T), (x1, y1, T), Mat('8d8b86', .9))): b.add([(a[0], a[1], a[2]), (c[0], a[1], a[2]), (c[0], c[1], a[2]), (a[0], c[1], a[2])], [(0, 1, 2, 3) if a[2] < 1 else (3, 2, 1, 0)], m)
    IW = [Face(b, (x0, y1, 0), (1, 0, 0), x1 - x0), Face(b, (x0, y0, 0), (0, 1, 0), y1 - y0), Face(b, (x1, y1, 0), (0, -1, 0), y1 - y0)]                       # inner walls seen from inside
    for q in IW: q.rect(0, 1.2, q.L, T, IN); q.rect(0, 0, q.L, 1.2, Mat('2f5f63', .6)); q.box(0, 1.2, q.L, 1.26, 0, .015, YE) if L < 2 else None
    F.rect(1, .0, 6.2, .02, CONC, 0.); F.rect(0, 0, 1, 4.4, WALL, -.301) if 0 else None
    F.rect(*[ho[1][k] for k in (0, 1, 2, 3)], METAL, -.2 if L == 0 else .01); F.door(*ho[2][:4], SHUT[2], L, .15, 1, 0, 1); [F.box(6.8, .1 + k * .34, 12, .16 + k * .34, -.2, -.14, ZINC, ('left', 'right')) for k in range(12)] if L == 0 else None
    b.box((-4.4, y0 + .16, 4.24), (5.2, .42, .42), METAL) if L < 2 else None                                                                                                    # rolled-up shutter
    if L < 2:
        W0, W1, W2 = IW; bench = Mat('6b4a2e', .6); b.box((-4.6, y1 - .38, .86), (4.6, .72, .07), bench, .01); b.box((-4.6, y1 - .38, .42), (4.4, .6, .06), METAL); [b.box((x, y1 - .38, .42), (.07, .62, .84), IRON) for x in (-6.8, -4.6, -2.4)]
        W0.box(.8, 1.35, 4.4, 2.65, 0, .03, Mat('5a6468', .7))                                                                                                              # tool board
    if L == 0:
        for k, (x, z, n) in enumerate(((1.0, 2.45, 6), (2.6, 2.45, 5))):                                                                                                     # spanners and screwdrivers on hooks
            for i in range(n): q = x + i * .20; h = .62 - .07 * i; W0.box(q - .012, z - h, q + .012, z, .03, .045, STEEL_); b.revolve([(.022, 0), (.034, 0), (.034, .014), (.022, .014)], STEEL_, 10, 'y', W0.p(q, z - h - .02, .045)); b.revolve([(.018, 0), (.030, 0), (.030, .014), (.018, .014)], STEEL_, 10, 'y', W0.p(q, z + .015, .045))
        for i in range(7): W0.box(3.75 + .085 * i, 1.62, 3.77 + .085 * i, 1.80, .03, .045, STEEL_); W0.box(3.74 + .085 * i, 1.80, 3.78 + .085 * i, 1.94, .03, .06, [RD, YE, Mat('2468a8', .4)][i % 3])
        b.box((-6.1, y1 - .42, .99), (.18, .30, .18), Mat('2f4f8a', .45), .02); b.box((-6.1, y1 - .62, 1.02), (.22, .10, .12), STEEL_, .01); b.tube([(-6.25, y1 - .74, 1.0), (-5.95, y1 - .74, 1.0)], .01, STEEL_, 6)                      # vise
        for i, c in enumerate(('d8452e', '2a77b8', 'e9b52c', '3f8f58', 'ece7da', '8c4aa0', '20252a')): b.revolve([(0, 0), (.085, 0), (.085, .20), (.09, .20), (.09, .215), (0, .215)], Mat('b9bcbd', .35, .6), 12, 'z', (-4.9 + .24 * i, y1 - .32, .895)); b.revolve([(.0865, .03), (.0865, .16)], Mat(c, .5), 12, 'z', (-4.9 + .24 * i, y1 - .32, .895))
        for z in (1.5, 2.1, 2.7):                                                                                                                                            # tyre and parts shelves
            W1.box(5.4, z, 8.9, z + .05, 0, .46, METAL)
            for i in range(5): c = W1.p(5.75 + .68 * i, z + .37, .24); b.revolve([(.19, -.10), (.29, -.11), (.315, -.07), (.32, 0), (.315, .07), (.29, .11), (.19, .10)], RUBB, 16, 'y' if 0 else 'x', c) if z != 2.1 else b.box(c - (0, 0, .17), (.38, .5, .36), Mat(('b98d5a', '8f9aa0', 'c9a06a')[i % 3], .8), .015)
        for q in (5.42, 7.15, 8.86): W1.box(q - .03, 0, q + .03, 3.0, .42, .46, METAL); W1.box(q - .03, 0, q + .03, 3.0, 0, .04, METAL)
        b.revolve([(0, -.5), (.18, -.48), (.24, -.38), (.24, .38), (.18, .48), (0, .5)], RD, 18, 'y', (x1 - .38, 1.6, .52)); b.box((x1 - .38, 1.6, .86), (.26, .40, .22), Mat('30343a', .5), .03); [b.revolve([(.0, -.03), (.09, -.03), (.09, .03), (0, .03)], RUBB, 12, 'x', (x1 - .38 + s * .20, 1.35, .10)) for s in (1, -1)]                 # air compressor
        b.tube(catmull([(x1 - .38, 1.3, .8), (x1 - .5, .7, .3), (x1 - .8, .2, .05), (x1 - 1.4, .5, .04), (x1 - 1.7, -.2, .04)], 5), .012, Mat('d8a01e', .6), 6)
        for x in (-7.05, -2.15):                                                                                                                                             # two-post lift
            b.box((x, -.9, 1.75), (.26, .34, 3.5), Mat('2468a8', .45), .02); b.box((x, -.9, .04), (.62, .9, .06), IRON, .01); s = 1 if x < -4 else -1; b.box((x + s * .55, -1.25, .22), (.95, .10, .08), YE, .01); b.box((x + s * .55, -.55, .22), (.95, .10, .08), YE, .01); [b.revolve([(0, 0), (.07, 0), (.07, .05), (0, .05)], RUBB, 12, 'z', (x + s * .98, y, .26)) for y in (-1.25, -.55)]
        b.box((-4.6, -.9, 3.52), (5.1, .22, .16), Mat('2468a8', .45), .02); [b.box((x, y0 + .7, .023), (.10, 1.2, .004), YE) for x in (-6.9, -2.3)]
        [W2.box(1.2 + k * 1.05, 1.7, 2.05 + k * 1.05, 2.7, 0, .012, Mat(c, .7)) for k, c in enumerate(('d9c7a0', '29465b'))]; W2.box(1.32, 1.95, 1.93, 2.58, .012, .016, Mat('b3452f', .7)); W2.box(2.37, 1.8, 2.98, 2.2, .012, .016, Mat('e0b04a', .7))
        for i in range(4): b.revolve([(.2, -.11), (.31, -.115), (.345, -.08), (.35, 0), (.345, .08), (.31, .115), (.2, .11)], RUBB, 18, 'z', (-7.45, -6.45 + .02 * i, .125 + i * .235))
        b.box((7.2, -6.6, .5), (.9, .6, 1.0), RD, .03, 2); [b.box((7.2, -6.91, .2 + k * .2), (.8, .02, .14), METAL, .004) for k in range(4)]; [b.tube([(6.95, -6.94, .24 + k * .2), (7.45, -6.94, .24 + k * .2)], .009, STEEL_, 5) for k in range(4)]
    if L < 2:
        for y in (-3.6, .6): b.box((-4.6, y, T - .10), (1.5, .16, .06), Mat('f4f1e6', .4, 0, 'lamp')); b.box((-4.6, y, T - .05), (1.6, .24, .06), OFFW)
    for q in O: q.rect(0, 0, q.L, H, BRICK if q is O[1] else WALL)
    F.box(0, 4.2, w, 5.2, 0, .15, WALL2); P.sign(F, 1.2, 4.28, 11.8, 5.12, .17, 'oficina'); flat_roof(b, w, d, H, rg, L, 0, .5, .5); pipes(O[0], H, L, rg)
    P.olho((-4.7, -3., 1.7), (-4.7, 1., 1.7), (-2.4, -1., 1.7)); P.solid(3.25, .5, 0, 9.5, d, H); P.solid(-7.85, -1.2, 0, .3, 9.6, H); P.solid(-4.75, 5.3, 0, 6.5, 3.4, H); P.solid(-4.75, .5, T, 6.5, d, H - T); P.solid(-7.5, -5.85, 0, 1.0, .3, H); P.solid(-4.6, 3.2, 0, 4.6, .8, .95); P.light((-4.6, -1.8, 3.9), 'fff2d8', 9); P.light(F.p(3.6, 4, 1.5), 'fff2d8', 10); P.h = H + 2; return P


def palafita(L, seed=1):
    """Stilt house of the mangrove."""
    P = Prefab(8, 9, 0, seed=seed); b, rg = P.b, P.rg; z = 2.0; w, d = 6.4, 6.0; y = 1.0; WM = [Mat(c, .85) for c in ('3f7f8c', 'b5533c', 'd2a24c', '5f8a56')][seed % 4]
    for px in (-3, 0, 3):
        for py in (-3.6, -1.5, 1, 3.6): b.tube([(px, py, -2.2), (px + rg.uniform(-.05, .05), py, z)], .11, WOODD, 6 if L == 0 else 4, caps=False)
    b.box((0, 0, z + .06), (7.6, 8.4, .14), WOOD); Fs = faces(b, w, d, 0, y, z + .13); H = 2.6
    for i, F in enumerate(Fs):
        ho = [(1.0, .02, 1.9, 2.0, 0), (3.4, .9, 4.8, 1.9, 0)] if i == 0 else [(2, .9, 3.2, 1.9, 0)]; F.wall(0, 0, F.L, H, ho, WM, L, .06)
        for a, z0, c, z1, _ in ho: F.door(a, z0, c, z1, WOODD, L, .05, 1, 0, 1) if z0 < .1 else F.glaze(a, z0, c, z1, rg, L, .05, 2, 1, WHITE, .05)
        if L == 0: [F.box(x, 0, x + .03, H, 0, .02, WM, ('top', 'bottom')) for x in np.arange(.3, F.L, .3)]
    b.add([(-3.9, -4.4, z + 2.55), (3.9, -4.4, z + 2.55), (3.9, y, z + 4.0), (-3.9, y, z + 4.0), (3.9, 4.6, z + 2.6), (-3.9, 4.6, z + 2.6)], [(0, 1, 2, 3), (3, 2, 4, 5), (3, 2, 1, 0), (5, 4, 2, 3)], ZINC)
    for sx in (1, -1): b.add([(sx * w / 2, y - d / 2, z + 2.7), (sx * w / 2, y + d / 2, z + 2.7), (sx * w / 2, y, z + 3.95)], [(0, 1, 2) if sx > 0 else (2, 1, 0)], WM)
    [b.tube([(x, -4.0, z), (x, -4.0, z + 2.6)], .07, WOOD, 5) for x in (-3.4, 0, 3.4)]; Face(b, (-3.7, -4.1, z + .13), (1, 0, 0)).rail(0, 5.2, 0, .02, .9, WOOD, L, 'bars', .35, False); P.solid(0, y, z, w, d, 3.4); P.solid(0, 0, z - .1, 7.6, 8.4, .23); P.h = 6; return P


def mansao(L):
    """Valadares' villa: white modernist slabs over the sea."""
    P = Prefab(46, 30, 0, seed=8); b, rg = P.b, P.rg; WH = Mat('f1eee7', .6); W_ = Mat('b58a5a', .6)
    b.box((0, 0, .15), (46, 30, .3), STONE)
    for (x, y, z, w, d, h) in ((-6, 4, .3, 26, 14, 4.0), (6, 2, 4.9, 24, 12, 3.8), (15, 7, .3, 12, 12, 4.0)):
        for i, F in enumerate(faces(b, w, d, x, y, z)):
            if i in (0, 1) or L == 2: kk = 2 * max(2, round(F.L / 6)); F.glass(0, 0, F.L, h, -.3 if L == 0 else 0, GL, 'saguao', kk, 0, 3 if L else 0); [F.box(k, 0, k + .08, h, -.3, -.1, DARK, ('top', 'bottom')) for k in np.arange(kk) * F.L / kk] if L == 0 else None
            else: F.rect(0, 0, F.L, h, W_ if i == 3 else WH)
        b.box((x - (.5 if z > 1 else 0), y - .8, z + h + .3), (w + 3.4, d + 3.4, .6), WH); b.box((x, y, z - .02), (w + 1.6, d + 1.6, .3), WH) if z > 1 else None; P.solid(x, y, z, w, d, h); P.solid(x, y - .8, z + h, w + 3.4, d + 3.4, .6)
    F = Face(b, (-6, -4.0, 5.05), (1, 0, 0)); F.rail(0, 24, 0, .6, 1.0, None, min(L, 1), 'glass'); [b.box((x, -6.2, 2.3), (.4, .4, 4.2), WH) for x in (-17, -9, -1, 7)]
    b.box((-8, -10, .32), (16, 6.4, .06), Mat('2fa8c4', .04)); [b.box(c, s, WHITE) for c, s in (((-8, -13.4, .36), (17, .5, .16)), ((-8, -6.6, .36), (17, .5, .16)), ((-16.3, -10, .36), (.5, 7, .16)), ((.3, -10, .36), (.5, 7, .16)))]
    if L == 0:
        for i in range(5):
            x = 5 + i * 2.6; c = np.array(catmull([(-11.45, .60), (-10.9, .62), (-10.35, .62), (-9.95, .70), (-9.6, .95), (-9.32, 1.20)], 5)); t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; nn = np.c_[-t[:, 1], t[:, 0]]; hh = .05 * np.minimum(1, np.minimum(np.arange(len(c)) + 1.5, len(c) - np.arange(len(c)) + .5) / 4); o_ = np.r_[c + nn * hh[:, None], (c - nn * hh[:, None])[::-1]]; q = len(o_)
            b.add([(x + sx * .33, y, z_) for sx in (-1, 1) for y, z_ in o_], [tuple(range(q)), tuple(range(2 * q - 1, q - 1, -1)), *[(k_, k_ + q, (k_ + 1) % q + q, (k_ + 1) % q) for k_ in range(q)]], WHITE)                       # cushion that follows the back
            for sx in (-1, 1): b.tube(catmull([(x + sx * .36, -11.5, .52), (x + sx * .36, -10.4, .54), (x + sx * .36, -9.95, .60), (x + sx * .36, -9.28, 1.14)], 5), .028, W_, 8); [b.tube([(x + sx * .36, y, .53), (x + sx * .37, y + .04, .30)], .026, W_, 8) for y in (-11.2, -10.1)]
            [b.box((x, y, .53), (.70, .05, .03), W_, .006) for y in (-11.3, -10.9, -10.5, -10.1)]; b.revolve([(0, .74), (.24, .74), (.25, .73), (.24, .71), (.03, .70), (.03, .33), (.16, .31), (.16, .30), (0, .30)], W_, 18, 'z', (x + 1.0, -10.2, 0)) if i % 2 == 0 else None
    P.light((-6, -6, 4), 'ffe0b0', 16); P.light((6, -5, 8), 'ffe0b0', 14); P.h = 11; return P


def torre_controle(L):
    """Control tower: round shaft, six-sided glass cab, annex with door and windows."""
    P = Prefab(10, 10, 0, seed=2); b, rg = P.b, P.rg; n = 6; k = 36 if L == 0 else 14 if L == 1 else 8; o = lambda r: [(r * math.cos(a), r * math.sin(a)) for a in (np.arange(n) + .5) * 2 * math.pi / n]
    b.revolve([(2.5, 0), (2.5, .5), (2.4, .56), (2.4, 16.2), (3.1, 16.9), (4.3, 17.25), (4.3, 17.8), (0, 17.8)], WALL, k, 'z'); [b.revolve([(2.4, z), (2.48, z + .02), (2.48, z + .22), (2.4, z + .24)], WALL2, k, 'z') for z in (4, 8, 12)]
    if L == 0:
        for i in range(4): F = Face(b, (-.35, -2.33, 3 + 3.6 * i), (1, 0, 0)); F.box(-.07, -.08, .77, 0, -.1, .14, WALL2); F.glaze(0, 0, .7, 1.3, rg, 0, .02, 1, 1, WHITE, .05)
        b.revolve([(4.22, 18.75), (4.27, 18.75), (4.27, 18.80), (4.22, 18.80), (4.22, 18.75)], IRON, k, 'z'); [b.tube([(4.245 * math.cos(q), 4.245 * math.sin(q), 17.8), (4.245 * math.cos(q), 4.245 * math.sin(q), 18.77)], .02, IRON, 5, caps=False) for q in np.arange(24) * math.pi / 12]
    A, B_ = np.array(o(3.5)), np.array(o(4.3))
    for i in range(n):
        j = (i + 1) % n; ln = np.linalg.norm(A[j] - A[i]); t = (A[j] - A[i]) / ln; b.add([(*A[i], 18.6), (*A[j], 18.6), (*B_[j], 21), (*B_[i], 21)], [(0, 1, 2, 3)], pane((*A[i], 18.6), (*t, 0), ln, 2.4, GLT, 'liso', 3, 0, 1)); b.add([(*A[i], 17.8), (*A[j], 17.8), (*A[j], 18.6), (*A[i], 18.6)], [(0, 1, 2, 3)], WALL2); b.tube([(*A[i], 17.8), (*A[i], 18.6), (*B_[i], 21)], .07, WHITE, 6)
        if L == 0: [b.tube([(*(A[i] + (A[j] - A[i]) * f), 18.6), (*(B_[i] + (B_[j] - B_[i]) * f), 21)], .035, WHITE, 5) for f in (1 / 3, 2 / 3)]
    b.extrude(o(4.9), 21, 21.35, WHITE, True, True); b.extrude(o(4.4), 21.35, 21.75, WALL2, True, False); b.tube([(1, 0, 21.7), (1, 0, 27)], [.1, .03], METAL, 8); [b.tube([(.45, 0, z), (1.55, 0, z)], .018, METAL, 5) for z in (24, 24.6, 25.2)] if L == 0 else None
    b.revolve([(0, 0), (.9, .15), (1.2, .5), (1.17, .52), (.88, .19), (0, .04)], OFFW, 24 if L == 0 else 10, 'z', (-1.5, 0, 22.2)); b.tube([(-1.5, 0, 21.7), (-1.5, 0, 22.25)], .07, METAL, 8); b.sphere((1, 0, 27), .16, Mat('ff3020', .3, 0, 'lamp'), 8, 10)
    Fs = faces(b, 9, 5, 0, 4.6)
    for i, F in enumerate(Fs): ho = [(1.0, .9, 2.4, 2.2, 0), (F.L - 2.4, .9, F.L - 1.0, 2.2, 0)] if i else []; F.wall(0, 0, F.L, 3.4, ho, WALL, L, .14); [F.glaze(*h[:4], rg, L, .1, 2, 1, WHITE, .05) for h in ho]; F.box(-.08, 3.4, F.L + .08, 3.65, -.2, .08, WALL2)
    b.box((0, 4.6, 3.5), (8.8, 4.8, .14), CONCD); F = Face(b, (-1.0, -2.62, 0), (1, 0, 0)); F.box(-.15, 0, .02, 2.45, -.4, .10, WALL2); F.box(1.98, 0, 2.15, 2.45, -.4, .10, WALL2); F.box(-.15, 2.45, 2.15, 2.65, -.4, .50, WALL2); F.glass(.02, .05, 1.98, 2.45, .02, GL, 'saguao', 2, 0, 2)
    P.solid(0, 0, 0, 4.6, 4.6, 17); P.solid(0, 0, 17, 8.6, 8.6, 5); P.solid(0, 4.6, 0, 9, 5, 3.6); P.h = 27; return P


def terminal(L):
    """Aeroclub terminal with a wing-shaped roof."""
    P = Prefab(48, 18, 0, seed=2); b, rg = P.b, P.rg; w, d, H = 44, 13, 5.6
    for i, F in enumerate(faces(b, w, d, 0, 1)):
        if i in (0, 2): F.glass(0, 0, F.L, H, 0, GLT, 'saguao', 16, 0, 0 if L < 2 else 1); [F.box(x, 0, x + .12, H, 0, .12, WHITE, ('top', 'bottom')) for x in np.arange(0, F.L, 2.75 if L < 2 else 11)]; F.box(0, 2.9, F.L, 3.0, 0, .10, WHITE) if L < 2 else None
        else: F.rect(0, 0, F.L, H + 1, WALL)
    n = 20 if L < 2 else 8; x = np.linspace(-24.5, 24.5, n + 1); z = H + .5 + 1.9 * np.sin((x + 24.5) / 49 * math.pi) ** 1 + .5 * np.sin((x + 24.5) / 49 * 2 * math.pi)
    [P.solid(a, -7.6, 0, .34, .34, 6.) for a in (-18, -9, 0, 9, 18)]
    b.grid(np.array([[(a, -8.4, c), (a, 8.6, c - .7)] for a, c in zip(x, z)]), WHITE, flip=True); b.grid(np.array([[(a, -8.4, c - .4), (a, 8.6, c - 1.1)] for a, c in zip(x, z)]), WOODL); [b.grid(np.array([[(a, y, c - k), (a, y, c - k - .4)] for a, c in zip(x, z)]), WALL2, flip=y > 0) for y, k in ((-8.4, 0), (8.6, .7))]
    [b.tube([(a, -7.6, 0), (a, -7.6, H + .4 + 1.9 * math.sin((a + 24.5) / 49 * math.pi))], .16, WHITE, 8) for a in (-18, -9, 0, 9, 18)]; F = Face(b, (-22, -5.5, 0), (1, 0, 0)); b.box((0, -7.86, 5.55), (18.5, .12, 1.95), WALL2, .02); P.sign(F, 13, 4.70, 31, 6.40, 2.43, 'aero'); b.box((0, 1, H + .11), (w, d, .22), WALL2); [b.revolve([(0, 0), (.13, 0), (.13, .02), (.18, .02), (.18, .05), (0, .05)], LAMP, 14, 'z', (a, -7.0, float(np.interp(a, x, z)) - .52)) for a in np.arange(-20, 21, 4)] if L == 0 else None; P.solid(0, 1, 0, w, d, H + 1.5); P.light((0, -7, 5), 'fff2d8', 14); P.h = 8.5; return P


def torre_sirene(L):
    """Storm siren tower."""
    P = Prefab(4, 4, 0); b = P.b; h = 22; RD = Mat('d9622b', .5)
    for sx in (-1, 1):
        for sy in (-1, 1): b.tube([(sx * 1.3, sy * 1.3, 0), (sx * .55, sy * .55, h)], .09, METAL, 5 if L == 0 else 3)
    if L < 2:
        for i in range(8):
            t, t2 = i / 8, (i + 1) / 8; s, s2 = 1.3 - .75 * t, 1.3 - .75 * t2; c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
            for k in range(4): a, e = c[k], c[(k + 1) % 4]; b.tube([(a[0] * s, a[1] * s, h * t), (e[0] * s2, e[1] * s2, h * t2)], .035, METAL, 3, caps=False); b.tube([(a[0] * s2, a[1] * s2, h * t2), (e[0] * s2, e[1] * s2, h * t2)], .035, METAL, 3, caps=False)
    b.box((0, 0, h + .1), (2, 2, .2), METAL)
    for k in range(4): a = k * math.pi / 2; c, s = math.cos(a), math.sin(a); M = np.array([[c, -s, 0, 0], [s, c, 0, 0], [0, 0, 1, h + 1.1], [0, 0, 0, 1.]]); q = Builder(); q.revolve([(.16, 0), (.2, .5), (.36, .9), (.62, 1.25), (.60, 1.25), (.34, .92), (.12, .5)], RD, 14 if L == 0 else 7, 'x'); b.merge(q, M)
    b.box((0, 0, h + 1.1), (.6, .6, 1.4), DARK); b.sphere((0, 0, h + 2.1), .2, Mat('ff7a20', .3, 0, 'lamp'), 6, 8); P.solid(0, 0, 0, 2.2, 2.2, h); P.h = h + 2.4; return P


def guindaste(L):
    """Ship-to-shore crane."""
    P = Prefab(26, 60, 0); b = P.b; C = Mat('d0402c', .5); C2 = Mat('e9e6df', .6); t = lambda p, q, r=.55, m=C: b.box(((np.array(p) + q) / 2), tuple(np.maximum(np.abs(np.array(q) - p), r)), m)
    for x in (-9, 9):
        for y in (-8, 8): t((x, y, 0), (x, y, 34), 1.3); b.box((x, y, .8), (2.4, 4.6, 1.6), DARK); P.solid(x, y, 0, 2.2, 4.4, 34)
        t((x, -8, 12), (x, 8, 12), 1.1); t((x, -8, 34), (x, 8, 34), 1.2); b.tube([(x, -8, 12.5), (x, 8, 33)], .4, C, 5); t((x, 8, 34), (x, 8, 46), 1.0); b.tube([(x, 8, 46), (x * .4, 4, 52)], .5, C, 5)
    for y in (-8, 8): t((-9, y, 34), (9, y, 34), 1.2); t((-9, y, 12), (9, y, 12), 1.0) if y > 0 else None
    for x in (-3, 3): t((x, -42, 33), (x, 20, 33), 1.3, C2); b.tube([(x, 4, 52), (x, -36, 34)], .16, METAL, 4); b.tube([(x, 4, 52), (x, 19, 34)], .16, METAL, 4)
    if L < 2: [t((-3, y, 33), (3, y, 33), .5, C2) for y in range(-42, 21, 6)]
    b.box((0, 14, 36), (7, 9, 4.6), C2); [(q.glass(0, 0, q.L, 2.6, 0, GLT, 'liso', 2, 1, 3), q.box(-.06, 2.5, q.L + .06, 2.75, 0, .08, C2), q.box(-.06, -.1, q.L + .06, .15, 0, .08, C2)) for q in faces(b, 3, 3.4, 0, -22, 30.1)]; b.box((0, -22, 32.8), (3.1, 3.5, .1), C2); b.box((0, -22, 30.02), (3.1, 3.5, .1), C2); [b.tube([(x, y, 32), (x, y, 17)], .05, DARK, 3) for x in (-1.2, 1.2) for y in (-23, -21)]; b.box((0, -22, 16.6), (2.4, 6.2, .8), Mat('e8b21e', .5)); P.h = 52; return P


def silo(L):
    P = Prefab(20, 10, 0); b = P.b; n = 20 if L == 0 else 10; [(b.revolve([(4.4, 0), (4.4, 17), (3.2, 18.6), (.6, 19.4), (0, 19.4)], OFFW, n, 'z', (x, 0, 0)), [b.revolve([(4.46, z), (4.46, z + .25)], METAL, n, 'z', (x, 0, 0)) for z in (4, 8, 12, 16)] if L < 2 else None, P.casco([(x + q * math.cos(a), q * math.sin(a), z) for q, z in ((4.46, 0), (4.46, 17), (3.2, 18.6), (.6, 19.4)) for a in np.arange(16) * math.pi / 8])) for x in (-4.8, 4.8)]; P.solid(0, 4.6, 0, 1.8, 1.8, 20.5); b.box((0, 0, 20), (15, 1.6, 1.6), ZINC); b.box((0, 4.6, 10), (1.8, 1.8, 21), ZINC); P.h = 21; return P


def estacao(L):
    """Cable car station."""
    P = Prefab(12, 14, 0); b, rg = P.b, P.rg; c = Mat('e8b21e', .5); b.box((0, 0, -1.5), (12, 14, 4.6), CONC); b.box((0, 1, 7.2), (12.6, 15, .7), WALL2, .2, 2); [b.box((x, y, 4), (.6, .6, 6), WHITE) for x in (-5, 5) for y in (-4, 6)]; F = faces(b, 10, 5, 0, 3.4, .8); b.box((0, 3.4, 4.66), (10, 5, .16), WALL2)
    for f in F: f.glass(0, 0, f.L, 3.4, 0, GLT, 'saguao', round(f.L / 1.25), 0, 1); f.box(0, 3.4, f.L, 3.9, 0, .1, c)
    b.revolve([(1.9, -.15), (2.1, -.1), (2.1, .1), (1.9, .15), (1.7, 0)], DARK, 20, 'z', (0, -2, 6.2)); stairs(b, (-4.4, -9.6, -.8), (-4.4, -7, .8), 2.4, CONC); P.sign(Face(b, (-6.3, -6.5, 6.9), (1, 0, 0)), 2, .0, 10.6, .62, .03, 'bonde'); P.solid(0, 0, -4, 12, 14, 4.8); P.solid(0, 3.4, .8, 10, 5, 6); P.h = 8; return P


def kiosk(L):
    """Beach kiosk: open counter, back wall with shelves, fridge, coconuts, straw roof."""
    P = Prefab(7, 6, 0, seed=3); b, rg = P.b, P.rg; k = [6, 3, 1][L]; o = rrect(4.6, 3.4, 1.0, k); i_ = rrect(4.3, 3.1, .88, k); IN = Mat('3f8f92', .8); n = len(o)
    b.extrude(o, 0, 1.05, WALL2, False); b.extrude(i_, .02, 1.05, IN, False, flip=True); b.add([(x, y, .03) for x, y in i_], [tuple(range(n))], CONC)
    q = [(x * 1.10, y * 1.12) for x, y in o]; e = [(x * .90, y * .88) for x, y in o]; b.extrude(q, 1.05, 1.12, WOODL, False); b.extrude(e, 1.05, 1.12, WOODL, False, flip=True); b.grid(np.array([[(*q[a], 1.12), (*e[a], 1.12)] for a in list(range(n)) + [0]]), WOODL); b.grid(np.array([[(*q[a], 1.05), (*e[a], 1.05)] for a in list(range(n)) + [0]]), WOODD, flip=True)
    for x in (-2.0, 2.0):
        for y in (-1.38, 1.38): b.tube([(x, y, 1.1), (x, y, 2.56)], .055, Mat('e9e4d6', .6), 10 if L == 0 else 5); P.solid(x, y, 1, .12, .12, 1.5)
    r = rrect(6.8, 5.6, 1.7, [8, 4, 2][L]); m = len(r); STR = Mat('b98f52', 1.); STD = Mat('8a6a3a', 1.); T = 3.75; ring = lambda f, z: [(x * f, y * f, z) for x, y in r]
    R_ = [ring(f, z) for f, z in ((1.0, 2.46), (1.0, 2.60), (.80, 2.93), (.55, 3.32), (.28, 3.62), (.10, T))] if L < 2 else [ring(1.0, 2.46), ring(1., 2.60), ring(.10, T)]
    b.grid(np.array([[R_[a][c] for a in range(len(R_))] for c in list(range(m)) + [0]]), STR, flip=False); b.revolve([(.34, T - .02), (.30, T + .12), (.10, T + .22), (0, T + .23)], STD, 14 if L == 0 else 6, 'z'); b.add(ring(.995, 2.46) + [(0, 0, 3.2)], [((c + 1) % m, c, m) for c in range(m)], WOODD)
    if L == 0:                                                                     # straw fringe in three layers
        p = np.array(r); s_ = np.linalg.norm(np.roll(p, -1, 0) - p, axis=1); per = s_.sum(); cum = np.r_[0, np.cumsum(s_)]; at = lambda t: p[(c := min(int(np.searchsorted(cum, t % per, 'right')) - 1, m - 1))] + (p[(c + 1) % m] - p[c]) * ((t % per) - cum[c]) / s_[c]
        for f, z, dz in ((1.015, 2.62, .24), (.81, 2.945, .16), (.56, 3.335, .14)):
            N = int(per * f / .16)
            for c in range(N): a, e_ = at(per * c / N), at(per * (c + .92) / N); h = dz * rg.uniform(.75, 1.15); b.add([(*(a * f), z), (*(e_ * f), z), (*(e_ * f * 1.018), z - h), (*((a + e_) / 2 * f * 1.02), z - h * 1.12), (*(a * f * 1.018), z - h)], [(4, 3, 2, 1, 0), (0, 1, 2, 3, 4)], STR if rg.random() < .7 else STD)
    if L < 2:
        W = Face(b, (1.7, 1.42, 1.12), (-1, 0, 0), 3.4); b.box((0, 1.38, 1.80), (3.5, .06, 1.36), IN); In = Face(b, (-1.7, 1.35, 1.12), (1, 0, 0), 3.4); P.solid(0, 1.38, 1, 3.5, .1, 1.5); [In.box(.1, z, 2.3, z + .03, 0, .22, WOODL) for z in (.35, .80)]; b.box((1.15, 1.05, .98), (.66, .58, 1.9), Mat('e8ecee', .35), .04, 2); b.box((1.15, .755, 1.05), (.54, .02, 1.45), Mat('1d3b46', .08), .01); In.box(2.48, 1.02, 3.3, 1.3, 0, .03, Mat('20302a', .8)); In.box(.2, 1.12, 2.0, 1.32, 0, .02, Mat('1f2b2a', .8))
    if L == 0:
        cs = ('2f6b3a', '7a4a1e', 'c9a640', '3a2a1c', 'a8c4b0', '8e2f22')
        for z in (.38, .83):
            for c in range(17): mm = Mat(cs[int(rg.integers(6))], .12); h = rg.uniform(.20, .27); b.revolve([(0, 0), (.032, 0), (.034, .02), (.034, h * .55), (.014, h * .78), (.013, h), (0, h)], mm, 9, 'z', In.p(.2 + .122 * c, z, .11)); b.revolve([(.0345, h * .2), (.0345, h * .45)], Mat(('efe6cf', 'd24a32', 'f0c040')[c % 3], .7), 9, 'z', In.p(.2 + .122 * c, z, .11))
        for z in np.arange(1.17, 1.30, .036): In.box(.3, z, .3 + rg.uniform(.8, 1.2), z + .012, .02, .024, Mat('f0ead8', .7)); In.box(1.7, z, 1.9, z + .012, .02, .024, Mat('f0c040', .7))
        gC = Mat('5f8a3a', .7); gB = Mat('8a6a3c', .95)
        for c, (x, y, z) in enumerate(((-1.55, -1.38, 1.24), (-1.29, -1.42, 1.24), (-1.42, -1.38, 1.44), (-1.03, -1.40, 1.24), (1.62, -1.36, 1.24), (1.36, -1.40, 1.24))): b.sphere((x, y, z), (.125, .12, .13), gC, 9, 12); b.revolve([(.045, 0), (.03, .02), (0, .02)], gB, 8, 'z', (x, y, z + .118))
        b.box((-.2, -1.05, 1.23), (.34, .24, .22), Mat('c8cccf', .3, .7), .02, 2); b.box((.45, -1.25, 1.22), (.26, .20, .20), Mat('23282b', .4), .02, 2); b.box((.45, -1.352, 1.25), (.20, .005, .10), Mat('9fd0dc', .3, 0, 'lamp')); [b.revolve([(0, 0), (.045, 0), (.05, .01), (.05, .10), (.044, .10), (.04, .012), (0, .012)], Mat('dfeaec', .08), 10, 'z', (.85 + .11 * c, -1.42, 1.12)) for c in range(4)]
        for x, y in ((-2.05, -2.55), (-.85, -2.70), (.55, -2.70), (1.95, -2.55)):   # stools
            b.revolve([(0, .70), (.15, .70), (.175, .685), (.175, .655), (.15, .64), (0, .64)], Mat('e07a4f', .5), 16, 'z', (x, y, 0)); b.revolve([(0, 0), (.19, .0), (.19, .015), (.05, .04), (.026, .06), (.026, .64)], METAL, 14, 'z', (x, y, 0)); b.revolve([(.135, .26), (.145, .27), (.135, .28), (.125, .27), (.135, .26)], METAL, 14, 'z', (x, y, 0)); [b.tube([(x, y, .27), (x + .13 * math.cos(a), y + .13 * math.sin(a), .27)], .007, METAL, 5) for a in (0, 2.09, 4.19)]
        for x in (-1.1, .3): b.tube([(x, -.6, 3.0), (x, -.6, 2.42)], .006, IRON, 4); b.revolve([(.02, .16), (.05, .14), (.13, .02), (.125, .02), (.045, .13), (.02, .14)], Mat('2a6f72', .4), 14, 'z', (x, -.6, 2.28)); b.sphere((x, -.6, 2.33), .04, LAMP, 6, 8)
    P.sign(Face(b, (-3.4, -2.86, 2.3), (1, 0, 0)), 1.6, .16, 5.2, .66, .07, 'quiosque'); b.box((0, -2.90, 2.71), (3.72, .05, .58), WOODD, .012); [b.box((x, -2.80, 2.66), (.07, .16, .60), WOODD, .01) for x in (-1.5, 1.5)]; P.solid(0, 0, 0, 4.6, 3.4, 1.1); P.solid(0, 0, 2.5, 6.4, 5.2, 1.0); P.light((0, -1.6, 2.3), 'ffd9a0', 9); P.h = 3.98; return P

REG = dict(
    sob_a=lambda L: sobrado(L, 7.0, 2, 1, 'tile', 'each'), sob_b=lambda L: sobrado(L, 9.0, 2, 2, 'flat', 'long'), sob_c=lambda L: sobrado(L, 7.6, 3, 3, 'tile', 'each'), sob_d=lambda L: sobrado(L, 10.4, 3, 4, 'flat', 'each'), sob_e=lambda L: sobrado(L, 6.0, 2, 5, 'tile', 'none', .0, False), sob_f=lambda L: sobrado(L, 12.0, 2, 6, 'flat', 'each', .5),
    mor_a=lambda L: barraco(L, 1, 1), mor_b=lambda L: barraco(L, 2, 2), mor_c=lambda L: barraco(L, 3, 2), mor_d=lambda L: barraco(L, 4, 3), mor_e=lambda L: barraco(L, 6, 2), mor_f=lambda L: barraco(L, 9, 3),
    pre_a=lambda L: predio(L, 17, 14, 9, 'sacada', 1), pre_b=lambda L: predio(L, 21, 14, 11, 'brise', 2), pre_c=lambda L: predio(L, 24, 13, 8, 'pilotis', 3), pre_d=lambda L: predio(L, 14, 14, 7, 'tijolinho', 4), pre_e=lambda L: predio(L, 15, 15, 14, 'curvo', 5), pre_f=lambda L: predio(L, 18, 13, 5, 'tijolinho', 6),
    tor_a=lambda L: torre(L, 'vidro', 26, 26, 27, 1), tor_b=lambda L: torre(L, 'degraus', 30, 28, 24, 3), tor_c=lambda L: torre(L, 'redonda', 25, 25, 21, 2), tor_d=lambda L: torre(L, 'aletas', 28, 22, 18, 5), tor_e=lambda L: torre(L, 'vidro', 22, 30, 33, 6), mare=torre_mare,
    hot_a=lambda L: hotel(L, 'onda', 38, 15, 12, 1), hot_b=lambda L: hotel(L, 'deco', 32, 15, 9, 2), hot_c=lambda L: hotel(L, 'reto', 28, 14, 15, 3),
    loj_a=lambda L: loja(L, 10, 12, 1, 1), loj_b=lambda L: loja(L, 14, 13, 2, 2, True), loj_c=lambda L: loja(L, 8, 11, 2, 3), loj_d=lambda L: loja(L, 20, 16, 1, 5), loj_e=lambda L: loja(L, 12, 12, 3, 4, True),
    cas_a=lambda L: casa(L, 1), cas_b=lambda L: casa(L, 2, 10, 9, 2), cas_c=lambda L: casa(L, 3, 12, 9, 1), cas_d=lambda L: casa(L, 5, 11, 10, 2),
    gal_a=lambda L: galpao(L, 28, 40, 1), gal_b=lambda L: galpao(L, 20, 30, 2), han_a=hangar,
    posto=posto, igreja=igreja, farol=farol, delegacia=delegacia, hospital=hospital, bar=bar_zefa, oficina=oficina, pal_a=lambda L: palafita(L, 1), pal_b=lambda L: palafita(L, 2), pal_c=lambda L: palafita(L, 3), mansao=mansao, controle=torre_controle, terminal=terminal, sirene=torre_sirene, guindaste=guindaste, silo=silo, estacao=estacao, kiosk=kiosk)


if __name__ == '__main__': run(REG)
