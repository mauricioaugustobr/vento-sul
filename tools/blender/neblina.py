"""Nova Neblina: half-timbered houses with flower boxes, stone cathedral, waterfall, winery, cinema palace, colonial coffee house, covered street, chairlift, swan boats and rows of vines."""
from comum import *
from flora import Cards
from templos import gotica
from ouroalto import moldura, rodape
import feira as Fe

MAD = Mat('4a2e1e', .8); MAD2 = Mat('5f3d28', .8); BR = Mat('efeae0', .72); PED = Mat('8f867a', .93); PED2 = Mat('a89e90', .93); ARD = Mat('434a50', .75); MEL = Mat('a8703c', .6); MELD = Mat('7d4f28', .65); OURO = Mat('d9a63a', .32, .85); VID = Mat('cfe2e4', .08); QUEDA = Mat('ffffff', .3, 0, 'queda', .34); QUEDA2 = Mat('ffffff', .3, 0, 'queda', .5); TAU = 2 * math.pi
FLOR = [('c8322b', 'e2574a'), ('d9417a', 'f08fb0'), ('f0ead8', 'f3f1ea'), ('b03a8a', 'd97fc0')]


def barra(F, xa, za, xb, zb, w=.15, d=.05, m=MAD):
    """Slanting beam on a wall."""
    u = np.array((xb - xa, zb - za)); u = u / np.linalg.norm(u) * w / 2; n = (-u[1], u[0]); F.b.add([F.p(xa - n[0], za - n[1], d), F.p(xb - n[0], zb - n[1], d), F.p(xb + n[0], zb + n[1], d), F.p(xa + n[0], za + n[1], d)], [(0, 1, 2, 3)], m)


def madeiramento(F, l, z0, z1, jan, L, rg, denso=1.15):
    """The skeleton of a storey: sills, posts beside every window, braces in the fields between them."""
    e = .05 if L == 0 else .02; F.box(0, z0, l, z0 + .17, 0, e, MAD) if L < 2 else F.rect(0, z0, l, z0 + .2, MAD, .02); F.box(0, z1 - .17, l, z1, 0, e, MAD) if L < 2 else None
    ps = sorted({0.09, l - .09, *[round(q, 3) for a, _, c, _ in jan for q in (a - .09, c + .09)]}); x = [ps[0]]
    for p in ps[1:]:
        g = p - x[-1]; k = max(1, round(g / denso)) if not any(abs(x[-1] - (a - .09)) < .02 and abs(p - (c + .09)) < .02 for a, _, c, _ in jan) else 1; x += [x[-1] + g * (i + 1) / k for i in range(k)]
    for p in x: F.box(p - .08, z0, p + .08, z1, 0, e, MAD, ('top', 'bottom')) if L == 0 else F.rect(p - .08, z0, p + .08, z1, MAD, .02)
    for i, (a, c) in enumerate(zip(x, x[1:])):
        w = [q for q in jan if a < (q[0] + q[2]) / 2 < c]
        if w:
            q = w[0]; [F.box(a, z - .06, c, z + .06, 0, e, MAD, ('left', 'right')) if L == 0 else F.rect(a, z - .06, c, z + .06, MAD, .02) for z in (q[1] - .08, q[3] + .08)]
            if L < 2 and q[1] - z0 > .7: barra(F, a + .08, z0 + .17, c - .08, q[1] - .14, .13, e - .008) if i % 2 else barra(F, a + .08, q[1] - .14, c - .08, z0 + .17, .13, e - .008)
        elif L < 2 and c - a > .45:
            k = int(rg.integers(3)); zm = (z0 + z1) / 2
            if k == 0: barra(F, a + .08, z0 + .17, c - .08, z1 - .17, .13, e - .008); barra(F, a + .08, z1 - .17, c - .08, z0 + .17, .13, e - .01)
            elif k == 1: barra(F, a + .08, z0 + .17, c - .08, z1 - .17, .13, e - .008)
            else: F.rect(a, zm - .07, c, zm + .07, MAD, e - .006); barra(F, a + .08, z0 + .17, c - .08, zm, .13, e - .008)


def floreira(F, C, x0, x1, z, L, cor, rg):
    """Box of flowers that hang over its edge."""
    F.box(x0, z - .2, x1, z, 0, .26, MAD2 if L < 2 else MAD2); w = x1 - x0; n = max(4, int(w / .13)) if L == 0 else max(2, int(w / .4)) if L == 1 else max(1, int(w / .9)); c1, c2 = [np.array(hexc(q)) for q in cor]
    for i in range(n): p = F.p(x0 + w * (i + .5) / n, z + rg.uniform(-.04, .08), .15 + rg.uniform(0, .12)); C.blob(p, [(.14, .13, .11), (.24, .16, .13), (.4, .2, .16)][L], [4, 3, 2][L], [.15, .25, .4][L], hexc('4f7a36'), np.array(p) - (0, 0, .1), np.array((.5, .5, .4)), sway=.1, col2=c1 if i % 2 else c2, p2=.72)


def enx(L, seed=1, w=9., d=10., n=2, empena=True, dorm=1, loja=True, hotel=False):
    """Half-timbered house: plaster between dark beams, steep roof, shutters, geraniums, a shop below."""
    P = Prefab(w + .4, d + .4, 0, seed=seed); b, rg = P.b, P.rg; C = Cards(seed); h0, fh = 3.3, 2.8; H = h0 + (n - 1) * fh; cor = FLOR[seed % 4]; over = .75; TL = (TILED, ARD, TILE)[seed % 3]; Fs = faces(b, w, d)
    for k, F in enumerate(Fs):
        l = F.L
        if k == 0: # shop front: stone foot, wide panes, the door between them
            m = max(2, round(l / 2.7)); pd = int(rg.integers(m)); ho = [(l * (i + .5) / m - 1.05, 0 if i == pd else .75, l * (i + .5) / m + 1.05, 2.55, .32 if seed % 2 else 0) for i in range(m)]; F.wall(0, 0, l, h0, ho, BR, L, .16)
            for i, (a, z, c, t, r) in enumerate(ho):
                if i == pd and L < 2: F.glaze(a, .05, c, t, rg, L, .12, 3, 2, MAD, .08, r, GL, ty='loja')
                else: F.glaze(a, max(z, .02), c, t, rg, L, .12, 3 if L == 0 else 2, 2, MAD, .08, r, GL, MAD2, ty='loja')
                if L < 2 and i != pd: F.box(a - .1, .0, c + .1, .68, 0, .06, PED)
            if L < 2: awning(F, .3, l - .3, 2.95, .95, .38, *[(Mat('8f1f1b', .85), Mat('efe6d2', .85)), (Mat('2f6b4f', .85), Mat('efe6d2', .85)), (Mat('1f4f8f', .85), Mat('efe6d2', .85))][seed % 3], L)
            P.sign(F, l * .5 - min(2.1, l * .36), 2.93, l * .5 + min(2.1, l * .36), 3.27, .09, 'shop' if loja else 'shop')
        else: F.wall(0, 0, l, h0, [], BR, L); F.box(0, 0, l, .7, 0, .07, PED) if L < 2 else None
        for f in range(1 if k == 0 else 0, n):
            z0 = 0 if f == 0 else h0 + (f - 1) * fh; z1 = h0 if f == 0 else z0 + fh; m = max(1, round(l / (2.25 if k in (0, 2) else 3.1))); W_ = [] if f == 0 and k == 0 else [(l * (i + .5) / m - .48, z0 + .95, l * (i + .5) / m + .48, z0 + 2.2) for i in range(m)]
            if f: F.wall(0, z0, l, z1, [(*q, 0) for q in W_], WALL, L, .1)
            elif W_: # windows of the ground floor on the sides are only laid on
                pass
            for j, (a, z, c, t) in enumerate(W_):
                F.glaze(a, z, c, t, rg, L, .08 if f else 0, 2, 2, BR, .06, 0, GL, BR)
                if L < 2: [F.box(a - .46 if s < 0 else c + .06, z, a - .06 if s < 0 else c + .46, t, 0, .06, WALL2) for s in (-1, 1)] if (c - a) + 1.0 < l / m else None
                if k == 0 and (L < 2): floreira(F, C, a - .1, c + .1, z - .06, L, cor, rg)
            madeiramento(F, l, max(z0, .7 if f == 0 else 0), z1, W_, L, rg) if f or k else None
    # roof
    if empena:
        rise = w / 2 * 1.12; zr = H + rise
        for s, F in ((0, Fs[0]), (1, Fs[2])):
            F.b.add([F.p(0, H), F.p(w, H), F.p(w / 2, zr)], [(0, 1, 2)], WALL); nj = 2 if w > 9.5 else 1
            for i in range(nj):
                x = w / 2 + (i - (nj - 1) / 2) * 1.9; F.glaze(x - .5, H + .55, x + .5, H + 1.75, rg, L, 0, 2, 2, BR, .06, 0, GL, BR); (floreira(F, C, x - .6, x + .6, H + .5, L, cor, rg) if s == 0 else None) if L < 2 else None
            if L < 2:
                for t in (.18, .34, .66, .82): x = w * t; zt = H + rise * (1 - abs(2 * t - 1)); F.box(x - .07, H, x + .07, zt - .1, 0, .045, MAD, ('top', 'bottom'))
                z = H + 2.05; e = (z - H) / rise * w / 2; F.box(e, z - .08, w - e, z + .08, 0, .05, MAD) if z < zr - .5 else None; [barra(F, w * a, H + .05, w * c, H + 1.3 + .3 * abs(a - .5), .13, .04) for a, c in ((.02, .17), (.98, .83))]; barra(F, w / 2, z, w / 2, zr - .15, .14, .045)
        X = w / 2 + over; ze = H - over * 1.12; Y = d / 2 + over
        for s in (-1, 1): q = [(s * X, -Y, ze), (s * X, Y, ze), (0, Y, zr + .02), (0, -Y, zr + .02)]; b.add([(x, y, z + .1) for x, y, z in q], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], TL); b.add(q, [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], MAD2) if L < 2 else None
        if L < 2: # carved boards along the gable
            for y in (-Y, Y):
                for s in (-1, 1):
                    a, c = np.array((s * X, y, ze)), np.array((0, y, zr)); m = 9 if L == 0 else 1; b.add([tuple(a + (0, 0, .14)), tuple(c + (0, 0, .14)), tuple(c - (0, 0, .2)), tuple(a - (0, 0, .2))], [(0, 1, 2, 3), (3, 2, 1, 0)], BR)
                    if L == 0: [b.add([tuple(a + (c - a) * (i / m) - (0, 0, .2)), tuple(a + (c - a) * ((i + 1) / m) - (0, 0, .2)), tuple(a + (c - a) * ((i + .5) / m) - (0, 0, .42))], [(0, 1, 2), (2, 1, 0)], BR) for i in range(m)]
            b.tube([(0, -Y, zr + .1), (0, Y, zr + .1)], .1, TL, 6 if L == 0 else 4)
        P.solid(0, 0, 0, w, d, H + rise * .4); P.solid(0, 0, H, w * .5, d, rise * .8)
    else:
        rise = d / 2 * 1.02; zr = H + rise; X = w / 2 + over * .7; Y = d / 2 + over; ze = H - over * 1.02
        for s in (-1, 1): q = [(-X, s * Y, ze), (X, s * Y, ze), (X, 0, zr + .02), (-X, 0, zr + .02)]; b.add([(x, y, z + .1) for x, y, z in q], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], TL); b.add(q, [(3, 2, 1, 0) if s < 0 else (0, 1, 2, 3)], MAD2) if L < 2 else None
        for s, F in ((1, Fs[1]), (-1, Fs[3])):
            F.b.add([F.p(0, H), F.p(d, H), F.p(d / 2, zr)], [(0, 1, 2)], WALL); F.glaze(d / 2 - .5, H + .6, d / 2 + .5, H + 1.8, rg, L, 0, 2, 2, BR, .06, 0, GL, BR)
            if L < 2: [F.box(d * t - .07, H, d * t + .07, H + rise * (1 - abs(2 * t - 1)) - .1, 0, .045, MAD, ('top', 'bottom')) for t in (.16, .32, .68, .84)]; F.box(d * .22, H + 2.1, d * .78, H + 2.26, 0, .05, MAD)
        for i in range(dorm): # dormers with their own little gables
            x = w * ((i + .5) / dorm - .5); y0 = -d / 2 + .55; zb = H + .15; hw = .95; G = Face(b, (x - hw, y0, zb), (1, 0, 0), L); G.rect(0, 0, 2 * hw, 1.75, WALL); G.glaze(.45, .35, 2 * hw - .45, 1.6, rg, L, 0, 2, 2, BR, .06, 0, GL, BR); G.b.add([G.p(0, 1.75), G.p(2 * hw, 1.75), G.p(hw, 2.75)], [(0, 1, 2)], WALL); yb = y0 + 2.6
            if L < 2: [G.box(q - .06, 0, q + .06, 1.75, 0, .04, MAD) for q in (.06, .36, 2 * hw - .36, 2 * hw - .06)]; G.box(0, 1.68, 2 * hw, 1.82, 0, .05, MAD); floreira(G, C, .4, 2 * hw - .4, .3, L, cor, rg)
            for s in (-1, 1): b.add([(x + s * hw, y0, zb), (x + s * hw, yb, zb), (x + s * hw, yb, zb + 1.75), (x + s * hw, y0, zb + 1.75)], [(0, 1, 2, 3), (3, 2, 1, 0)], WALL); b.add([(x + s * (hw + .3), y0 - .35, zb + 1.5), (x + s * (hw + .3), yb + .9, zb + 1.5), (x, yb + 1.3, zb + 2.85), (x, y0 - .35, zb + 2.85)], [(0, 1, 2, 3), (3, 2, 1, 0)], TL)
        P.solid(0, 0, 0, w, d, H + rise * .4); P.solid(0, 0, H, w, d * .5, rise * .8)
    if n > 2 or w > 10: # balcony along the first floor
        F = Fs[0]; x0, x1 = .6, w - .6; F.box(x0, h0 - .05, x1, h0 + .1, 0, 1.15, MAD2, ()); F.rail(x0, x1, h0 + .1, 1.1, .95, MAD2, L, 'bars', .16) if L < 2 else F.box(x0, h0, x1, h0 + 1, 1.05, 1.15, MAD2, ()); (floreira(Face(b, F.p(0, h0 + .85, 1.15), F.u, L), C, x0 + .1, x1 - .1, 0, L, cor, rg), [barra(Face(b, F.p(x, 0, 0), -F.n, 0), 0, 2.4, -1.05, h0 - .06, .1, 0) for x in ()]) if L < 2 else None; P.solid(0, -d / 2 - .55, h0 - .1, w - 1.2, 1.15, 1.1)
    if hotel: P.sign(Fs[0], w / 2 - 3, H - .75, w / 2 + 3, H - .1, .12, 'hotel')
    cx, cy = w * (.28 if seed % 2 else -.28), d * .12; zc = H + (rise * (1 - abs(cx) / (w / 2)) if empena else rise * (1 - abs(cy) / (d / 2))); b.box((cx, cy, zc + .5), (.75, .75, 2.2), PED, .03, 1); b.box((cx, cy, zc + 1.66), (.95, .95, .14), PED2) if L < 2 else None
    if C.P: P.cards = C.baked()
    P.light((0, -d / 2 - .9, 2.6), 'ffd9a0', 8); P.h = zr + .6; return P


def colono(L, seed=1, w=9.4, d=8.4):
    """Wooden house of the settlers: upright boards, carved eaves, a veranda, a stone cellar."""
    P = Prefab(w + .4, d + 2.6, 0, seed=seed); b, rg = P.b, P.rg; z0 = .75; H = 3.; y = .9; b.box((0, y, z0 / 2), (w, d, z0), PED, .02, 1); Fs = faces(b, w, d, 0, y, z0); LAM = BR
    for k, F in enumerate(Fs):
        l = F.L; m = 3 if k in (0, 2) else 2; ho = [(l * (i + .5) / m - .5, 0 if k == 0 and i == 1 else .9, l * (i + .5) / m + .5, 2.15, 0) for i in range(m)]; F.wall(0, 0, l, H, ho, WALL, L, .08)
        for i, (a, z, c, t, _) in enumerate(ho):
            if z == 0: F.door(a, z, c, t, WALL2, L, .06, 2, 0, 1)
            else: F.glaze(a, z, c, t, rg, L, .06, 2, 2, BR, .06, 0, GL, BR); [F.box(a - .5 if s < 0 else c + .05, z, a - .05 if s < 0 else c + .5, t, 0, .05, WALL2) for s in (-1, 1)] if L < 2 else None
        if L == 0: [F.box(x - .02, 0, x + .02, H, 0, .022, WALL, ('top', 'bottom')) for x in np.arange(.3, l, .3) if not any(a - .52 < x < c + .52 for a, _, c, _, _ in ho)]
    rise = 3.1; X, Y0, Y1 = w / 2 + .7, y - d / 2 - .5, y + d / 2 + .6; zb = z0 + H; zr = zb + rise
    for s in (-1, 1): q = [(s * X, Y0, zb - .45), (s * X, Y1, zb - .45), (0, Y1, zr), (0, Y0, zr)]; b.add([(a, c, e + .08) for a, c, e in q], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], TILED if seed % 2 else TILE); b.add(q, [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], MAD2) if L < 2 else None
    for F in (Fs[0], Fs[2]): F.b.add([F.p(0, H), F.p(w, H), F.p(w / 2, H + rise - .1)], [(0, 1, 2)], WALL); F.glaze(w / 2 - .45, H + .6, w / 2 + .45, H + 1.6, rg, L, 0, 2, 2, BR, .06, 0, GL, BR)
    if L < 2:
        for yy in (Y0, Y1):
            for s in (-1, 1): a, c = np.array((s * X, yy, zb - .45)), np.array((0, yy, zr)); m = 14 if L == 0 else 1; b.add([tuple(a + (0, 0, .1)), tuple(c + (0, 0, .1)), tuple(c - (0, 0, .12)), tuple(a - (0, 0, .12))], [(0, 1, 2, 3), (3, 2, 1, 0)], LAM); [b.add([tuple(a + (c - a) * (i / m) - (0, 0, .12)), tuple(a + (c - a) * ((i + 1) / m) - (0, 0, .12)), tuple(a + (c - a) * ((i + .5) / m) - (0, 0, .4))], [(0, 1, 2), (2, 1, 0)], LAM) for i in range(m)] if L == 0 else None
    yv = y - d / 2 - 1.5; b.box((0, yv + .75, z0 - .08), (w, 1.6, .16), MAD2); b.add([(-w / 2 - .3, yv - .2, z0 + 2.3), (w / 2 + .3, yv - .2, z0 + 2.3), (w / 2 + .3, yv + 1.55, z0 + 2.95), (-w / 2 - .3, yv + 1.55, z0 + 2.95)], [(0, 1, 2, 3), (3, 2, 1, 0)], TILED if seed % 2 else TILE)
    if L < 2:
        V = Face(b, (-w / 2, yv + .05, z0), (1, 0, 0), L); V.rail(0, w / 2 - .7, 0, 0, .85, BR, L, 'bars', .2, False); V.rail(w / 2 + .7, w, 0, 0, .85, BR, L, 'bars', .2, False); [V.box(x - .06, 0, x + .06, 2.35, -.06, .06, BR, ()) for x in (.06, w / 2 - .7, w / 2 + .7, w - .06)]; [V.b.add([V.p(w * i / 24, 2.3, .02), V.p(w * (i + 1) / 24, 2.3, .02), V.p(w * (i + .5) / 24, 2.05, .02)], [(0, 1, 2), (2, 1, 0)], LAM) for i in range(24)] if L == 0 else None; stairs(b, (0, yv - .9, 0), (0, yv + .05, z0), 1.3, PED, 4)
    P.solid(0, y, 0, w, d, zb + 1); P.solid(0, yv + .7, 0, w, 1.5, z0); b.box((w * .3, y + 1, zb + 2.6), (.6, .6, 2.), PED, .02, 1); P.light((0, yv + .8, z0 + 2.1), 'ffd9a0', 6); P.h = zr + .5; return P


def interior(b, P, w, d, z0, h, L, piso, parede, teto, portas, lam=1.1, y=0.):
    """Shell of a room one can enter: floor, walls seen from inside, ceiling with beams. portas: (side, x0, x1, top) on the wall seen from inside."""
    n, m = (int(w / 1.2), int(d / 1.2)) if L == 0 else (3, 3)
    for i in range(n):
        for j in range(m): x0, x1, ya, yb = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n, y - d / 2 + d * j / m, y - d / 2 + d * (j + 1) / m; b.add([(x0, ya, z0), (x1, ya, z0), (x1, yb, z0), (x0, yb, z0)], [(0, 1, 2, 3)], piso[(i + j) % len(piso)])
    for k, F in enumerate((Face(b, (w / 2, y - d / 2, z0), (-1, 0, 0), L), Face(b, (w / 2, y + d / 2, z0), (0, -1, 0), L), Face(b, (-w / 2, y + d / 2, z0), (1, 0, 0), L), Face(b, (-w / 2, y - d / 2, z0), (0, 1, 0), L))):
        l = w if k % 2 == 0 else d; ho = [(a, 0, c, t, 0) for s, a, c, t in portas if s == k]; F.wall(0, 0, l, h, ho, parede, L, .02); [F.box(a, 0, c, lam, 0, .05, MAD2) for a, c in zip([0] + [q[2] for q in ho], [q[0] for q in ho] + [l])] if lam else None
    b.add([(-w / 2, y - d / 2, z0 + h), (w / 2, y - d / 2, z0 + h), (w / 2, y + d / 2, z0 + h), (-w / 2, y + d / 2, z0 + h)], [(3, 2, 1, 0)], teto); [b.box((x, y, z0 + h - .14), (.22, d, .26), MAD) for x in np.arange(-w / 2 + 1.2, w / 2, 2.2)] if L == 0 else None


def cafe_c(L):
    """Colonial coffee house: timbered walls, a room full of tables, the long counter of cakes, sausages and jams, a stove in the corner. Open to visitors."""
    w, d = 17., 14.; P = Prefab(w + .5, d + 3., 0, seed=8); b, rg = P.b, P.rg; C = Cards(8); h0 = 3.6; H = h0 + 2.8; Fs = faces(b, w, d); ho = [(1.0, .85, 3.6, 2.7, .3), (4.6, .85, 7.0, 2.7, .3), (7.6, 0, 9.4, 2.7, .3), (10.0, .85, 12.4, 2.7, .3), (13.4, .85, 16.0, 2.7, .3)]
    b.box((0, 0, .06), (w + .3, d + .3, .12), PED); P.solid(0, 0, 0, w + .3, d + .3, .12); z = .13
    for k, F in enumerate(Fs):
        l = F.L; hk = ho if k == 0 else [(l * (i + .5) / 3 - 1., .95, l * (i + .5) / 3 + 1., 2.6, 0) for i in range(3)]; F.wall(0, 0, l, h0, hk, WALL, L, .2)
        for a, q, c, t, r in hk: (F.glaze(a, q, c, t, rg, L, .16, 3, 2, BR, .06, r, GL, BR) if q > 0 else (F.rect(a, 0, c, t, DARK, .01) if L else None))
        madeiramento(F, l, .0, h0, [(a, q, c, t) for a, q, c, t, _ in hk], L, rg, 1.3) if L < 2 else F.rect(0, h0 - .2, l, h0, MAD, .02); W_ = [(l * (i + .5) / 6 - .5, h0 + .9, l * (i + .5) / 6 + .5, h0 + 2.15) for i in range(6)]; F.wall(0, h0, l, H, [(*q, 0) for q in W_], WALL, L, .1); [F.glaze(*q, rg, L, .08, 2, 2, BR, .06, 0, GL, BR) for q in W_]; madeiramento(F, l, h0, H, W_, L, rg)
        if k == 0 and L < 2: [floreira(F, C, a - .1, c + .1, q - .05, L, FLOR[1], rg) for a, q, c, t in W_]; [floreira(F, C, a, c, q - .05, L, FLOR[0], rg) for a, q, c, t, _ in ho if q > 0]
    rise = d / 2 * 1.0; X, Y, ze, zr = w / 2 + .7, d / 2 + .9, H - .9, H + rise
    for s in (-1, 1): q = [(-X, s * Y, ze), (X, s * Y, ze), (X, 0, zr), (-X, 0, zr)]; b.add([(x, y, e + .1) for x, y, e in q], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], TILED); b.add(q, [(3, 2, 1, 0) if s < 0 else (0, 1, 2, 3)], MAD2) if L < 2 else None
    for F in (Fs[1], Fs[3]): F.b.add([F.p(0, H), F.p(d, H), F.p(d / 2, zr)], [(0, 1, 2)], WALL); [F.box(d * t - .07, H, d * t + .07, H + rise * (1 - abs(2 * t - 1)) - .1, 0, .045, MAD, ('top', 'bottom')) for t in (.14, .28, .42, .58, .72, .86)] if L < 2 else None
    for x in (-4.6, 0, 4.6): # three gables on the street side
        G = Face(b, (x - 1.5, -d / 2 + .3, H), (1, 0, 0), L); G.rect(0, 0, 3., 1.5, WALL); G.b.add([G.p(0, 1.5), G.p(3., 1.5), G.p(1.5, 3.2)], [(0, 1, 2)], WALL); G.glaze(.8, .4, 2.2, 1.7, rg, L, 0, 3, 2, BR, .06, 0, GL, BR); [b.add([(x + s * 1.9, -d / 2 - .3, H + 1.1), (x + s * 1.9, -d / 2 + 3.4, H + 1.1), (x, -d / 2 + 3.4, H + 3.3), (x, -d / 2 - .3, H + 3.3)], [(0, 1, 2, 3), (3, 2, 1, 0)], TILED) for s in (-1, 1)]; [G.box(q - .07, 0, q + .07, 1.5, 0, .045, MAD) for q in (.07, .7, 2.3, 2.93)] if L < 2 else None
    F = Fs[0]; F.box(4.4, h0 - .55, 12.6, h0 + .25, 0, .14, MAD); P.sign(F, 4.55, h0 - .5, 12.45, h0 + .2, .16, 'nome'); P.solid(0, 0, h0, w, d, H - h0 + rise * .5)
    for a, c in ((0, 7.6), (9.4, w)): P.solid(-w / 2 + (a + c) / 2, -d / 2 + .1, 0, c - a, .3, h0)
    P.solid(0, -d / 2 + .1, 2.7, w, .3, 1.); [P.solid(x, y, 0, a, c, h0) for x, y, a, c in ((w / 2 - .1, 0, .3, d), (-w / 2 + .1, 0, .3, d), (0, d / 2 - .1, w, .3))]
    if L < 2:
        interior(b, P, w - .5, d - .5, z, h0 - .35, L, (Mat('a87446', .5), Mat('96633a', .5)), Mat('efe3cb', .85), MELD, [(0, 7.35, 9.15, 2.6)]); TOA = Mat('c8322b', .85); T2 = Mat('f0ead8', .85)
        for x, y in ((-6, -4.4), (-6, -1.2), (-6, 2.), (-2.6, -2.4), (2.6, -2.4), (6, -4.4), (6, -1.2), (6, 2.), (-2.6, .9), (2.6, .9)):
            b.box((x, y, z + .74), (1.3, 1.3, .05), T2, .01, 1); b.box((x, y, z + .6), (1.36, 1.36, .24), TOA); b.tube([(x, y, z), (x, y, z + .6)], .06, MAD, 6); P.solid(x, y, 0, 1.25, 1.25, .8)
            for a in range(4): q = np.array((math.cos(a * math.pi / 2), math.sin(a * math.pi / 2))); c = np.array((x, y)) + q * 1.05; b.box((c[0], c[1], z + .44), (.44, .44, .05), MEL); b.box((*(c + q * .2), z + .74), (.44 if a % 2 else .05, .05 if a % 2 else .44, .6), MEL) if L == 0 else None; [b.box((c[0] + e, c[1] + f, z + .22), (.05, .05, .44), MELD) for e in (-.18, .18) for f in (-.18, .18)] if L == 0 else None
            if L == 0: b.revolve([(0, 0), (.07, .02), (.09, .1), (.05, .18), (.055, .2)], T2, 10, 'z', (x, y, z + .77)); [Fe.cup(b, x + e, y + f, z + .77, T2, 1) for e, f in ((-.35, .1), (.35, -.1))]; Fe.bowl(b, x + .1, y + .35, z + .77, .14, T2, 1, 'd9a24a'); Fe.bowl(b, x - .15, y - .36, z + .77, .14, T2, 1, '8a3a2a')
        yb = 5.1; b.box((0, yb, z + .45), (13., 1.1, .9), MEL, .03, 1); b.box((0, yb, z + .93), (13.3, 1.3, .06), T2); P.solid(0, yb, 0, 13.3, 1.2, 1.05) # the counter of the coffee house
        for i in range(18 if L == 0 else 7):
            x = -6.2 + 12.4 * i / (17 if L == 0 else 6); k = i % 6; zz = z + .97; y = yb + (.22 if i % 2 else -.22)
            if k == 0: b.revolve([(0, .0), (.26, 0), (.26, .16), (.24, .2), (0, .22)], Mat('5a2f1c', .6), 16, 'z', (x, y, zz)); b.revolve([(.16, .22), (.2, .27), (.24, .22)], Mat('f3ead8', .7), 14, 'z', (x, y, zz))
            elif k == 1: [b.box((x + e, y, zz + .05 + .07 * f), (.18, .34, .06), Mat(('d98a3a', 'e2b25a')[(f + int(e > 0)) % 2], .8), .01, 1) for e in (-.12, .12) for f in range(3)]
            elif k == 2: Fe.basket(b, x, y, zz, .5, .36, .16, MEL, 1); [b.sphere((x + rg.uniform(-.16, .16), y + rg.uniform(-.1, .1), zz + .17), (.08, .06, .05), Mat('c98a4a', .85), 5, 7) for _ in range(6)]
            elif k == 3: b.revolve([(0, 0), (.24, 0), (.24, .12), (0, .13)], Mat('f0d9a0', .7), 16, 'z', (x, y, zz)); [b.sphere((x + .15 * math.cos(a), y + .15 * math.sin(a), zz + .15), .035, Mat('c8322b', .4), 4, 6) for a in np.arange(7) * TAU / 7]
            elif k == 4: [b.tube([(x - .2, y + e, zz + .04), (x + .2, y + e, zz + .04)], .035, Mat('8a3a2a', .5), 6) for e in (-.14, -.05, .04, .13)]
            else: [b.revolve([(0, 0), (.05, 0), (.05, .11), (.04, .12), (0, .12)], Mat(('8f1f1b', 'd98a2a', '4a2a5a')[int(j)], .3), 8, 'z', (x + (j - 1) * .13, y, zz)) for j in range(3)]
        K = Face(b, (-7.4, 6.72, z), (1, 0, 0), L); [K.box(1.2, q, 13.6, q + .05, 0, .28, MELD) for q in (1.4, 1.95, 2.5)]; [K.box(1.5 + i * .62, q + .05, 1.5 + i * .62 + .3, q + .05 + .2 + .1 * ((i * 7) % 3), .05, .24, Mat(('8f5a2c', 'c8322b', 'efe6d2', '2f6b4f', 'd9a24a')[(i * 3 + int(q * 10)) % 5], .6)) for i in range(20 if L == 0 else 6) for q in (1.4, 1.95, 2.5)]
        b.box((-7.2, 5.6, z + 1.1), (1.2, 1.2, 2.2), PED, .04, 1); b.box((-6.62, 5.2, z + .7), (.1, .6, .7), DARK); b.sphere((-6.62, 5.2, z + .5), (.06, .24, .2), Mat('ff8a3a', .5, 0, 'lamp'), 5, 7); P.solid(-7.2, 5.6, 0, 1.2, 1.2, 2.4); [P.light((x, y, z + 2.7), 'ffdca4', 10) for x in (-5, 0, 5) for y in (-3, 3)]; P.light((-6, 4.6, z + .8), 'ff9a4a', 6)
        if L == 0: [(b.tube([(x, y, z + h0 - .4), (x, y, z + 2.55)], .012, IRON, 3), b.revolve([(0, .2), (.1, .18), (.24, 0), (.21, 0), (0, .12)], Mat('8f1f1b', .5), 12, 'z', (x, y, z + 2.36)), b.sphere((x, y, z + 2.38), .08, LAMP, 4, 6)) for x in (-6, -2.6, 2.6, 6) for y in (-3.4, .4)]
    if C.P: P.cards = C.baked()
    P.light((0, -d / 2 - 1.2, 3), 'ffd9a0', 10); P.h = zr + .5; return P


def pipa(b, c, r, l, L, ax='y'):
    """Great wine cask lying on its side."""
    n = [22, 12, 7][L]; b.revolve([(r * .82, -l / 2), (r * .95, -l * .25), (r, 0), (r * .95, l * .25), (r * .82, l / 2)], MEL, n, ax, c); [b.revolve([(0, s * (l / 2 - .06)), (r * .82, s * (l / 2 - .06))], MELD, n, ax, c) for s in (-1, 1)]; [b.revolve([(r * q + .012, t * l - .04), (r * q + .02, t * l), (r * q + .012, t * l + .04)], IRON, n, ax, c) for t, q in ((-.42, .87), (-.2, .965), (.2, .965), (.42, .87))] if L < 2 else None


def cantina(L):
    """Stone winery of the settlers: arched doors, a cellar of casks, tasting tables, a pergola of vines at its side. Open to visitors."""
    w, d = 24., 15.; P = Prefab(w + 9, d + 3., 0, seed=9); b, rg = P.b, P.rg; C = Cards(9); H = 5.2; x0 = -3.5; Fs = faces(b, w, d, x0, 0); b.box((x0, 0, .06), (w + .4, d + .4, .12), PED); P.solid(x0, 0, 0, w + .4, d + .4, .12); z = .13
    ho = [(1.4, .9, 3.6, 3.3, 1.1), (5.6, 0, 8.4, 3.7, 1.4), (10.6, 0, 13.4, 3.7, 1.4), (15.6, 0, 18.4, 3.7, 1.4), (20.4, .9, 22.6, 3.3, 1.1)]
    for k, F in enumerate(Fs):
        l = F.L; hk = ho if k == 0 else [(l * (i + .5) / 4 - .8, 1.4, l * (i + .5) / 4 + .8, 3.3, .8) for i in range(4)]; F.wall(0, 0, l, H, hk, PED2, L, .5)
        for i, (a, q, c, t, r) in enumerate(hk):
            if q > 0: F.glaze(a, q, c, t, rg, L, .3, 2, 3, MAD, .07, r, GL, PED)
            elif i == 2: F.rect(a, 0, c, t, DARK, .01) if L else None
            else: F.door(a, 0, c, t, MAD2, L, .3, 3, r)
            if L == 0: [F.b.add([F.p((a + c) / 2 + math.cos(u) * (r + e), t - r + math.sin(u) * (r + e), .05) for u, e in ((g, 0), (g, .38), (g + .3, .38), (g + .3, 0))], [(0, 1, 2, 3)], PED) for g in np.arange(0, math.pi - .1, math.pi / 9)]
        if L == 0: [F.box(rg.uniform(0, l - .8), q, rg.uniform(0, l - .8) + .01, q + .01, 0, .01, PED) for q in ()]; [F.box(l * s if s == 0 else l - .5, q, .5 if s == 0 else l, q + .38, 0, .06, PED) for s in (0, 1) for q in np.arange(.1, H - .4, .8)]
    P.olho((x0, -2.4, 1.8), (x0 - 7., -3.6, 1.8), (x0 + 7., -3.6, 1.8), (x0, 1.6, 1.8), (x0 - 5.8, 2.2, 1.8), (x0 + 5.8, 2.2, 1.8))
    rise = 4.; X0, X1, Y, ze, zr = x0 - w / 2 - .6, x0 + w / 2 + .6, d / 2 + .8, H - .42, H + rise
    for s in (-1, 1): q = [(X0, s * Y, ze), (X1, s * Y, ze), (X1, 0, zr), (X0, 0, zr)]; b.add([(x, y, e + .1) for x, y, e in q], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], TILE); b.add(q, [(3, 2, 1, 0) if s < 0 else (0, 1, 2, 3)], MAD2) if L < 2 else None
    for F in (Fs[1], Fs[3]): F.b.add([F.p(0, H), F.p(d, H), F.p(d / 2, zr)], [(0, 1, 2), (2, 1, 0)], PED2)
    F = Fs[0]; F.box(8.6, 3.95, 15.4, 4.85, 0, .1, MAD); P.sign(F, 8.75, 4.02, 15.25, 4.78, .12, 'nome'); P.solid(x0, 0, H - .3, w, d, 1.4); P.solid(x0, 0, H, w, d * .5, rise * .8)
    for a, c in ((0, 10.6), (13.4, w)): P.solid(x0 - w / 2 + (a + c) / 2, -d / 2 + .25, 0, c - a, .5, H)
    P.solid(x0, -d / 2 + .25, 3.6, w, .5, 1.6); [P.solid(x, y, 0, a, c, H) for x, y, a, c in ((x0 + w / 2 - .25, 0, .5, d), (x0 - w / 2 + .25, 0, .5, d), (x0, d / 2 - .25, w, .5))]
    if L < 2:
        B2 = Builder(); interior(B2, P, w - 1.0, d - 1.0, z, H - .5, L, (Mat('8f7f6d', .8), Mat('7f705f', .8)), PED2, MELD, [(0, 10.1, 12.9, 3.6)], 0); M_ = np.eye(4); M_[0, 3] = x0; b.merge(B2, M_)
        for i in range(6 if L == 0 else 3): x = x0 - 9.6 + (3.84 if L == 0 else 7.7) * i; pipa(b, (x, 5.0, z + 1.35), 1.25, 2.5, L); b.box((x, 5.0, z + .14), (2., 2.2, .28), MAD); P.solid(x, 5.0, 0, 2.5, 2.6, 2.7)
        for s in (-1, 1):
            for i in range(4 if L == 0 else 2): y = -4.2 + 2.1 * i * (1 if L == 0 else 2); pipa(b, (x0 + s * 10.2, y, z + .72), .62, 1.5, max(L, 0), 'x'); P.solid(x0 + s * 10.2, y, 0, 1.6, 1.4, 1.4)
        for x, y in ((-7.5, -3), (-7.5, .6), (.4, -3), (.4, .6)): b.revolve([(.0, .0), (.36, 0), (.42, .4), (.36, .85), (0, .85)], MEL, [16, 9][L], 'z', (x, y, z)); b.revolve([(.6, .85), (.6, .9), (0, .9)], MELD, [18, 9][L], 'z', (x, y, z)); P.solid(x, y, 0, 1.1, 1.1, .95); ([Fe.bottle(b, x + .15, y + .1, z + .9, Mat('2f3f1f', .15), 1, .3, .04, Mat('6e1620', .5))] + [b.revolve([(.02, 0), (.035, .01), (.008, .02), (.008, .1), (.04, .15), (.035, .22)], Mat('e6eef0', .05), 10, 'z', (x + .25 * math.cos(a), y + .25 * math.sin(a), z + .9)) for a in (.8, 2.6, 4.4)] if L == 0 else None)
        b.box((x0, -.6, z + .52), (5., .8, 1.04), MEL, .03, 1); b.box((x0, -.6, z + 1.07), (5.3, 1., .07), MELD); P.solid(x0, -.6, 0, 5.3, 1., 1.14); [Fe.bottle(b, x0 - 2.2 + i * .34, -.5, z + 1.11, Mat(('2f3f1f', '5a1a22', 'c9b060')[i % 3], .15), 1, .3, .04, Mat(('6e1620', 'd9a63a')[i % 2], .5)) for i in range(14)] if L == 0 else None
        [P.light((x, y, z + 3.4), 'ffc988', 11) for x in (x0 - 7, x0, x0 + 7) for y in (-3.5, 3)]
        # pergola of vines
        px = x0 + w / 2 + 2.6
        for y in np.linspace(-6, 6, 4): [b.box((px + s * 1.9, y, 1.35), (.16, .16, 2.7), MAD) for s in (-1, 1)]; b.box((px, y, 2.75), (4.6, .16, .2), MAD); [P.solid(px + s * 1.9, y, 0, .25, .25, 2.7) for s in (-1, 1)]
        [b.box((px + x, 0, 2.92), (.1, 13., .1), MAD) for x in np.linspace(-2, 2, 6)]; nb = 46 if L == 0 else 14
        for i in range(nb): x, y = px + rg.uniform(-2.1, 2.1), rg.uniform(-6.4, 6.4); C.blob((x, y, 3.0 + rg.uniform(-.08, .16)), (.5, .5, .2), 6 if L == 0 else 3, .34 if L == 0 else .6, hexc('5f8a34'), np.array((px, 0, 2.4)), np.array((3, 7, 1.4)), sway=.2)
        for i in range(34 if L == 0 else 0): x, y = px + rg.uniform(-1.9, 1.9), rg.uniform(-6, 6); cu = Mat(('4a2050', '5a2a5a', '7f8f3a')[i % 3], .4); [b.sphere((x + rg.uniform(-.05, .05) * (1 - q / 6), y + rg.uniform(-.05, .05) * (1 - q / 6), 2.75 - .05 * q), .045, cu, 4, 5) for q in range(6)]
    if C.P: P.cards = C.baked()
    P.light((x0, -d / 2 - 1.5, 3.2), 'ffd9a0', 11); P.h = zr + .3; return P


def cine_p(L):
    """Festival palace: a great timbered gable of glass over a red carpet, golden smiling suns at the door, a hall with a lit screen. Open to visitors."""
    w, d = 28., 40.; P = Prefab(w + 2, d + 8, 0, seed=10); b, rg = P.b, P.rg; H = 6.4; rise = 9.6; z = .5; VEL = Mat('8c1f2a', .9); VEL2 = Mat('5f141d', .92); Fs = faces(b, w, d, 0, 0, z)
    b.box((0, -.6, z / 2), (w + 1.6, d + 3.2, z), PED2, .04, 1); P.solid(0, -.6, 0, w + 1.6, d + 3.2, z); stairs(b, (0, -d / 2 - 3.6, 0), (0, -d / 2 - 2.2, z), 12., PED2, 3); [P.solid(0, -d / 2 - 3.6 + 1.4 * (i + .5) / 3, 0, 12., 1.4 / 3, z * (i + 1) / 3) for i in range(3)]
    b.add([(-1.6, -d / 2 - 2.2, z + .012), (1.6, -d / 2 - 2.2, z + .012), (1.6, -d / 2 + 6, z + .012), (-1.6, -d / 2 + 6, z + .012)], [(0, 1, 2, 3)], VEL)
    for k, F in enumerate(Fs):
        l = F.L; ho = [(l / 2 - 5.1, 0, l / 2 - 1.9, 3.4, 0), (l / 2 - 1.6, 0, l / 2 + 1.6, 3.4, 0), (l / 2 + 1.9, 0, l / 2 + 5.1, 3.4, 0), (1.2, .6, 6.8, 3.6, 0), (l - 6.8, .6, l - 1.2, 3.6, 0)] if k == 0 else [(l * (i + .5) / 6 - 1.1, 1.0, l * (i + .5) / 6 + 1.1, 3.4, 0) for i in range(6)] if k % 2 else []; F.wall(0, 0, l, H, sorted(ho), WALL, L, .3); jan = [(a, q, c, t) for a, q, c, t, _ in sorted(ho)]
        for i, (a, q, c, t, _) in enumerate(ho):
            if k == 0 and i == 1: F.rect(a, 0, c, t, DARK, .01) if L else None
            else: F.glaze(a, max(q, .03), c, t, rg, L, .2, 4 if c - a > 3 else 2, 2, MAD, .08, 0, GL, None, ty='saguao')
        madeiramento(F, l, 0, 4., jan, L, rg, 1.5) if L < 2 else None; F.box(0, 4., l, 4.25, 0, .1, MAD); madeiramento(F, l, 4.25, H, [], L, rg, 1.6) if L < 2 else None
    # the front gable: glass between beams
    F = Fs[0]; zr = H + rise; F.b.add([F.p(0, H), F.p(w, H), F.p(w / 2, zr)], [(0, 1, 2)], WALL); n = 8
    for i in range(1, n):
        x = w * i / n; t = 1 - abs(2 * i / n - 1); x2 = w * (i + 1) / n; F.box(x - .14, H, x + .14, H + rise * t - .3, 0, .22, MAD) if L < 2 else None
        if i < n - 1: a, c = min(t, 1 - abs(2 * (i + 1) / n - 1)), 0; zt = H + rise * a - .7; F.glass(x + .2, H + .4, x2 - .2, zt, .04, GLB, 'saguao', 2, 1, 3) if zt > H + 1. else None
    X, Y0, Y1 = w / 2 + 1.1, -d / 2 - 2.6, d / 2 + 1.; ze = z + H - 1.1 * rise / (w / 2); zT = z + zr
    for s in (-1, 1): q = [(s * X, Y0, ze), (s * X, Y1, ze), (0, Y1, zT + .1), (0, Y0, zT + .1)]; b.add([(x, y, e + .16) for x, y, e in q], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], ARD); b.add(q, [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], MAD2) if L < 2 else None; (b.add([(s * X, Y0, ze + .3), (0, Y0, zT + .4), (0, Y0, zT - .2), (s * X, Y0, ze - .3)], [(0, 1, 2, 3), (3, 2, 1, 0)], MAD), b.tube([(s * (w / 2 + .5), Y0 + .5, z), (s * (w / 2 + .5), Y0 + .5, H + z - .6)], .24, MAD, 8)) if L < 2 else None; P.solid(s * (w / 2 + .5), Y0 + .5, 0, .6, .6, H)
    G = Fs[2]; G.b.add([G.p(0, H), G.p(w, H), G.p(w / 2, zr)], [(0, 1, 2)], WALL); F.box(w / 2 - 6.4, 4.3, w / 2 + 6.4, 5.9, 0, .5, MAD, ()); P.sign(F, w / 2 - 6.2, 4.42, w / 2 + 6.2, 5.78, .53, 'nome'); P.solid(0, 0, z + H, w, d, 1.); P.solid(0, 0, z + H, w * .5, d, rise * .8); P.solid(0, -d / 2 + .15, z + 3.4, w, .4, 3.)
    if L < 2 and True:
        for i in range(26 if L == 0 else 8): t = i / (25 if L == 0 else 7); b.sphere(F.p(w / 2 - 6.3 + 12.6 * t, 5.98, .5), .09, LAMP, 4, 6)
    for s in (-1, 1): # the golden sun that smiles, prize of the festival
        x, y = s * 4.4, -d / 2 - 1.3; b.box((x, y, z + .5), (1.1, 1.1, 1.), PED, .04, 1); P.solid(x, y, z, 1.1, 1.1, 3.); q = np.array((x, y, z + 1.)); b.tube(catmull([q + (0, 0, 0), q + (0, .04, .55), q + (0, 0, 1.15)], 3 if L == 0 else 1), [.2, .26, .24, .22, .2, .16, .12][:7] if L == 0 else .2, OURO, 10 if L == 0 else 5); b.sphere(q + (0, 0, 1.5), (.36, .2, .36), OURO, 10 if L == 0 else 6, 14 if L == 0 else 8)
        if L == 0: [b.tube([q + (.36 * math.cos(a), 0, 1.5 + .36 * math.sin(a)), q + (.62 * math.cos(a), 0, 1.5 + .62 * math.sin(a))], [.07, .01], OURO, 5) for a in np.arange(12) * TAU / 12]; b.tube([q + (.17 * math.cos(a), -.19, 1.48 + .17 * math.sin(a)) for a in np.linspace(math.pi * 1.1, math.pi * 1.9, 7)], .02, MAD, 5); [b.sphere(q + (e, -.18, 1.58), .035, MAD, 4, 6) for e in (-.12, .12)]; [b.tube([q + (e * .2, 0, .85), q + (e * .55, -.05, 1.0), q + (e * .7, -.1, 1.35)], [.08, .07, .05], OURO, 6) for e in (-1, 1)]
    zi = z + .02; y0 = -d / 2 + .3; yf = y0 + 9.; hs = 5.6
    P.solid(-(w / 4 + .8), -d / 2 + .15, z, w / 2 - 1.6, .4, H); P.solid((w / 4 + .8), -d / 2 + .15, z, w / 2 - 1.6, .4, H); [P.solid(s * (w / 2 - .15), 0, z, .4, d, H) for s in (-1, 1)]; P.solid(0, d / 2 - .15, z, w, .4, H); [P.solid(s * (w / 4 + .9), yf, z, w / 2 - 1.8, .3, H) for s in (-1, 1)]
    if L == 2: P.h = z + zr + .6; return P
    A = Builder(); interior(A, P, w - .7, 8.8, zi, hs, L, (Mat('6e4a2e', .35), Mat('5f3d25', .35)), Mat('efe3cb', .85), MELD, [(0, w / 2 - .35 - 1.6, w / 2 - .35 + 1.6, 3.38), (2, w / 2 - .35 - 1.8, w / 2 - .35 + 1.8, 3.)], 1.1, y0 + 4.4); b.merge(A)
    for s in (-1, 1): # popcorn, posters of films that never existed
        b.box((s * 8.6, y0 + 6.6, zi + .55), (6., .9, 1.1), VEL, .03, 1); b.box((s * 8.6, y0 + 6.6, zi + 1.13), (6.2, 1.1, .07), MARM_, .02, 1); P.solid(s * 8.6, y0 + 6.6, z, 6.2, 1.1, 1.2); b.box((s * 8.6, y0 + 6.7, zi + 1.6), (1.1, .7, .9), VID); [b.sphere((s * 8.6 + rg.uniform(-.45, .45), y0 + 6.7 + rg.uniform(-.25, .25), zi + 1.25 + rg.uniform(0, .3)), .06, Mat('f3e6b0', .8), 4, 5) for _ in range(30 if L == 0 else 0)]
        W = Face(b, (-w / 2 + .42, y0 + .4, zi), (0, 1, 0), L) if s < 0 else Face(b, (w / 2 - .42, y0 + 8.4, zi), (0, -1, 0), L)
        for i in range(3): x = .7 + i * 2.5; W.box(x, 1.3, x + 1.7, 3.7, 0, .06, OURO); c = (('1f3f6f', 'e2a51e'), ('6e1620', 'f0ead8'), ('2f6b4f', 'e8642c'), ('3a2a5a', 'f0bf2e'), ('b0452f', '1fa3a0'), ('17181a', 'd9417a'))[i + (3 if s > 0 else 0)]; W.rect(x + .1, 1.4, x + 1.6, 3.6, Mat(c[0], .6), .065); W.b.add([W.p(x + .85 + .5 * math.cos(a) * (1 if j % 2 == 0 or i != 1 else .5), 2.6 + .5 * math.sin(a) * (1 if j % 2 == 0 or i != 1 else .5), .07) for j, a in enumerate(np.arange(10) * TAU / 10)], [tuple(range(10))], Mat(c[1], .6)); W.box(x + .25, 1.6, x + 1.45, 1.78, .065, .07, Mat(c[1], .6))
    P.light((0, y0 + 4.5, zi + 4), 'ffe2ac', 14); [P.light((x, y0 + 4.5, zi + 3.6), 'ffe2ac', 10) for x in (-9, 9)]
    # the hall
    ya, yb = yf + .2, d / 2 - .4; B2 = Builder(); interior(B2, P, w - .7, yb - ya, zi, hs + .6, L, (VEL2, VEL2), VEL2, PRETO_, [(0, w / 2 - .35 - 1.8, w / 2 - .35 + 1.8, 3.)], 0, (ya + yb) / 2); b.merge(B2); S = Face(b, (-9.2, yb - .5, zi + 1.1), (1, 0, 0), L); S.box(-.25, -.2, 18.65, 4.75, -.1, .05, PRETO_); TEL = lambda c: Mat(c, .5, 0, 'lamp', .5); nx, nz = (46, 12) if L == 0 else (16, 5)
    for i in range(nx): # a black-and-white film: hills, a road, the word nobody has to translate
        for j in range(nz): x, q = 18.4 * (i + .5) / nx, 4.5 * (j + .5) / nz; h1 = 1.9 + .8 * math.sin(x * .6) + .3 * math.sin(x * 1.7); g = .82 - .06 * q if q > h1 else .34 + .1 * math.sin(x * 2 + q * 3) if q > .9 + .3 * math.sin(x * .5 + 2) else .16; g = .98 if math.hypot(x - 13.6, q - 3.5) < .55 else g; v = int(max(0, min(1, round(g * 14) / 14)) * 255); S.rect(18.4 * i / nx, 4.5 * j / nz, 18.4 * (i + 1) / nx, 4.5 * (j + 1) / nz, TEL('%02x%02x%02x' % (v, v, int(v * .96))), .06)
    P.solid(0, yb - .5, z, 19, .4, 6); P.light((0, yb - 4, zi + 3.4), 'e8eef4', 15)
    for r_ in range(11 if L == 0 else 5):
        y = yb - 6.2 - r_ * (1.45 if L == 0 else 3.2)
        for s in (-1, 1):
            x0, l = 1.3, 9.6; P.solid(s * (x0 + l / 2), y, z, l, .8, .9)
            if L: b.box((s * (x0 + l / 2), y, zi + .5), (l, .6, 1.), VEL); continue
            q = 15; [(b.box((s * (x0 + (i + .5) * l / q), y + .02, zi + .44), (.54, .52, .13), VEL), b.box((s * (x0 + (i + .5) * l / q), y - .28, zi + .78), (.54, .1, .7), VEL, .04, 1)) for i in range(q)]; b.box((s * (x0 + l / 2), y - .2, zi + .2), (l, .1, .4), MAD)
    P.h = z + zr + .6; return P


MARM_ = Mat('e6dfd2', .28); PRETO_ = Mat('1b1c1e', .7)


def cascata(L, tons=None):
    """Waterfall: an amphitheatre of basalt flows, one step above the other, cut by joints; ferns on the ledges, the river that leaps from the edge, spray at its foot."""
    W, H = 92., 72.; P = Prefab(122, 60, H + 4, seed=11); b, rg = P.b, P.rg; C = Cards(11); nu, nr = [(168, 5), (52, 2), (16, 1)][L]
    h2 = lambda a, c: math.modf(abs(math.sin(a * 127.1 + c * 311.7) * 43758.5453))[0]
    zb = [-3., 7., 13.5, 24., 31., 43., 52., 62.5, 72.]; rec = [2.2, 5.2, 4.2, 1.4, .4, -.6, .5, -.3]; TOM = tons or ['4c4642', '6d5a4c', '574d47', '7a6656', '5d534b', '86705c', '655a50', '776a5c']; de = np.array(catmull([(-60, 24, 0), (-58, 14, 0), (-55, -1, 0), (-47, -11.5, 0), (-38, -6, 0), (-24, 3.4, 0), (-10, 8.2, 0), (0, 9, 0), (10, 8.2, 0), (24, 3.4, 0), (38, -6, 0), (47, -11.5, 0), (55, -1, 0), (58, 14, 0), (60, 24, 0)], 10))[:, :2]; de = np.array([q for k, q in enumerate(de) if k == 0 or np.hypot(*(q - de[k - 1])) > 1e-6]); ds = np.r_[0, np.cumsum(np.hypot(*np.diff(de, axis=0).T))]; ds -= ds[-1] / 2; tg = np.gradient(de, ds, axis=0); tg /= np.linalg.norm(tg, axis=1)[:, None]; ln = ds[-1]
    pe = lambda s: (np.interp(s, ds, de[:, 0]), np.interp(s, ds, de[:, 1]), -np.interp(s, ds, tg[:, 1]), np.interp(s, ds, tg[:, 0])) # place on the outline and the way into the hill
    def pt(x, i, t): # x: metres along the outline; layer i, t up its face
        w = 1 - math.exp(-(x / 9) ** 2); zz = lambda k: zb[k] + (0 if k in (0, 8) else 1.1 * math.sin(x * .085 + k * 1.7) + .5 * math.sin(x * .27 + k * 2.3)) + (1.3 * math.sin(x * .16 + 1) * w if k == 8 else 0)
        z = zz(i) + (zz(i + 1) - zz(i)) * t; pc = 1.9 + .9 * h2(i, 3); q = x / pc + 7 * h2(i, 1) + .25 * math.sin(z * .9); k = math.floor(q); f = q - k; ga = max(0, 1 - min(f, 1 - f) * 7)
        o = rec[i] * (1 - .55 * min(1, abs(x) / 46)) + .075 * z * min(1, abs(x) / 46) ** .6 * 1.2 + 1.5 * h2(k, i) + .55 * ga + .5 * math.sin(x * .21 + i) + .5 * math.sin(t * math.pi) * -.7; X, Y, nx, ny = pe(x); return X + nx * o, Y + ny * o, z, ga, h2(k, i + 9)
    xs = np.linspace(-ln / 2, ln / 2, nu + 1); G, K = [], []
    for i in range(8):
        for t in np.linspace(0, 1, nr + 1): G.append([pt(x, i, t) for x in xs]); K.append((i, t))
    A = np.array(G); X = A[..., :3]; GA, HK = A[..., 3], A[..., 4]; Pq, Nq, Cq, n = [], [], [], 0
    for r in range(len(K) - 1):
        (i, t), (i2, _) = K[r], K[r + 1]; lj = i2 != i; q = np.stack([X[r, :-1], X[r, 1:], X[r + 1, 1:], X[r + 1, :-1]], 1); N = np.cross(q[:, 1] - q[:, 0], q[:, 3] - q[:, 0]); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
        if lj: N = N * np.sign(N[:, 2:3] + 1e-9)
        c0 = np.array(hexc(TOM[i])); x4 = q[..., 0]; z4 = q[..., 2]; var = .86 + .24 * np.sin(x4 * .33 + i * 2.1) * np.sin(z4 * .41 + i) + .22 * (np.stack([HK[r, :-1]] * 4, 1) - .5); wet = np.exp(-(x4 / 10) ** 2) * (.75 + .25 * np.sin(x4 * 2.3 + np.sin(z4 * .3))); col = c0 * var[..., None]; col = col * (1 - .5 * wet[..., None])
        ver = np.clip((.95 if lj else .0) + (.42 * max(0, np.sin(i * 2.2 + 1)) if t < .01 and not lj else 0) + .3 * np.clip(np.sin(x4 * .19 + z4 * .11 + 2), 0, 1) ** 3, 0, 1); col = col * (1 - ver[..., None]) + np.array(hexc('5a6f36')) * ver[..., None]
        ga = np.stack([GA[r, :-1], GA[r, 1:], GA[r + 1, 1:], GA[r + 1, :-1]], 1); ao = np.clip(1 - .5 * ga - (.3 if t < .01 and not lj else 0), .35, 1); Pq.append(q.reshape(-1, 3)); Nq.append(np.repeat(N, 4, 0)); Cq.append(np.concatenate([np.clip(col, 0, 1), ao[..., None]], -1).reshape(-1, 4))
    yl = pt(0, 7, 1)[1]; top = X[-1]; bk = np.c_[np.linspace(-60, 60, nu + 1), np.full(nu + 1, 48.), np.full(nu + 1, H - .5)]; q = np.stack([top[:-1], top[1:], bk[1:], bk[:-1]], 1); Pq.append(q.reshape(-1, 3)); Nq.append(np.tile((0, 0, 1.), (len(q) * 4, 1))); Cq.append(np.tile((*hexc('57702f'), 1.), (len(q) * 4, 1)))
    V, NV, CV = np.concatenate(Pq), np.concatenate(Nq), np.concatenate(Cq); m = len(V) // 4; o = np.arange(m)[:, None] * 4; C.P.append(V); C.N.append(NV); C.C.append(CV); C.Q.append(np.tile((.9, 0, KIND['rocha'] / 255, 0), (len(V), 1))); C.I += np.concatenate([o, o + 1, o + 2, o, o + 2, o + 3], 1).reshape(-1).tolist(); C.n += len(V)
    # the water: three veils one before the other, the river above
    for k, (w0, w1, off, mt) in enumerate(((9.5, 15., .0, QUEDA), (7., 11.5, .9, QUEDA2), (3.6, 7.5, 1.7, QUEDA))[:3 if L == 0 else 2 if L == 1 else 1]):
        n = [26, 12, 5][L]; Q = []
        for i in range(n + 1): t = i / n; w = w0 + (w1 - w0) * t ** 1.3; y = yl - .2 - off - 3.4 * (1 - (1 - min(1, t * 6)) ** 2) - 1.2 * t; Q.append([(w * e / 2 + .35 * math.sin(t * 9 + e * 3 + k), y - .5 * (1 - e * e) - .2 * math.sin(e * 7 + t * 5), H * (1 - t) + (.45 if i == 0 else 0)) for e in np.linspace(-1, 1, 7 if L == 0 else 4)])
        b.grid(np.array(Q), mt); b.grid(np.array(Q), mt, flip=True)
    m = [18, 8, 4][L]; rio = np.array(catmull([(0, yl - .3, H + .45), (0, yl + 9, H + .42), (3, 36, H + .34), (12, 58, H + .3), (20, 84, H + .3), (17, 112, H + .3)], 4 if L == 0 else 2)); b.grid(np.array([[(p[0] - w, p[1] + .3 * w * (k > 0), p[2]), (p[0] + w, p[1] - .3 * w * (k > 0), p[2])] for k, p in enumerate(rio) for w in [3.8 + .9 * math.sin(k * .9)]]), Mat('4f7a80', .08), flip=True); [b.sphere((rio[k % len(rio)][0] + e * rg.uniform(4.4, 6.4), rio[k % len(rio)][1] + rg.uniform(-3, 3), H + .1), (rg.uniform(.5, 1.5), rg.uniform(.5, 1.2), rg.uniform(.4, .9)), Mat(TOM[k % 8], .93, 0, 'generic', .3), 6 if L == 0 else 4, 8 if L == 0 else 5) for k in range([26, 12, 0][L]) for e in (-1, 1)]
    yp = yl - 6
    for i in range([30, 14, 5][L]): a = rg.uniform(0, math.pi); r = rg.uniform(7, 24); x, y = r * math.cos(a), yp - r * .35 * math.sin(a); s = rg.uniform(1., 3.2); b.sphere((x, y, -.6), (s, s * .85, s * .75), Mat(TOM[i % 8], .9, 0, 'rocha'), 7 if L == 0 else 4, 10 if L == 0 else 6)
    verde = lambda: np.array(hexc(('3f6a2e', '4a7a34', '5c8a3a', '35592a', '6b8f3c')[int(rg.integers(5))])) * rg.uniform(.85, 1.2)
    for i in range([96, 60, 30][L]): # the forest leans over the rim, but for the river
        s = -ln / 2 + ln * (i + .5) / [96, 60, 30][L]; X0, Y0, z, _, _ = pt(s, 7, 1); _, _, nx, ny = pe(s)
        if abs(X0) < 7.5: continue
        for q in range(2 if L == 0 else 1): p = np.array((X0 + nx * (q * 1.6 - .6), Y0 + ny * (q * 1.6 - .6), z + .3 + q * .7)); C.blob(p, (1.9, 1.3, 1.1), [9, 5, 3][L], [.95, 1.5, 2.2][L], verde(), p + (0, 2, -1.5), np.array((4, 4, 3.4)), sway=.22)
    for i in range([80, 46, 22][L]): # bushes at the foot
        s = (i + .5) / [80, 46, 22][L] * 2 - 1; s = math.copysign(13 + abs(s) * (ln / 2 - 14), s); X0, Y0, z, _, _ = pt(s, 0, .5); _, _, nx, ny = pe(s); d = rg.uniform(.5, 4.); p = np.array((X0 - nx * d, Y0 - ny * d, rg.uniform(.4, 2.6))); C.blob(p, (2.1, 1.7, 1.6), [9, 5, 3][L], [1., 1.6, 2.4][L], verde(), p + (0, 1.5, -2), np.array((4, 4, 4)), sway=.2)
    for i in range([230, 80, 26][L]): # ferns and bromeliads all along the ledges
        x = rg.uniform(7, 45) * (1 if i % 2 else -1); k = 1 + i % 7; X0, Y0, z, _, _ = pt(x, k, 0); _, _, nx, ny = pe(x); p = np.array((X0 - nx * .5, Y0 - ny * .5, z + .1)); s = rg.uniform(.7, 1.25); C.blob(p, (1.5 * s, .8 * s, .8 * s), [7, 4, 2][L], [.7, 1.2, 2.][L] * s, verde(), p + (0, 3, -2), np.array((4, 5, 4)), sway=.2)
    P.cards = C.baked(); Fo = Mat('ffffff', .3, 0, 'queda', .42); n = 22 if L == 0 else 10; [b.add([(r0 * math.cos(a), yp + r0 * .5 * math.sin(a), h0) for a in np.linspace(math.pi, 2 * math.pi, n)] + [(r1 * math.cos(a), yp + r1 * .5 * math.sin(a), h1) for a in np.linspace(math.pi, 2 * math.pi, n)], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)] + [(n + i, n + i + 1, i + 1, i) for i in range(n - 1)], Fo) for r0, h0, r1, h1 in ((9, -.2, 6.4, 5.5), (12, -.2, 9.6, 2.6))[:2 if L < 2 else 0]]
    for i in range(14): # one block of rock, flat on top
        x = -56 + 112 * (i + .5) / 14; ys = [q[1] for s in np.linspace(-ln / 2, ln / 2, 90) for q in (pt(s, 4, .5),) if abs(q[0] - x) < 4.2] or [16.]; y0 = min(ys) + .5; P.solid(x, (y0 + 48) / 2, -3, 8.2, 48 - y0, H + 3.15)
    P.x['air'] = 1; P.x['labio'] = [0, round(float(H + .7), 2), round(-float(yl) + 1., 2)]; return P


def cisne(L):
    """Pedal boat in the shape of a swan."""
    P = Prefab(1.7, 3.2, 2.2, seed=12); b = P.b; n, m = (18, 9) if L == 0 else (10, 6) if L == 1 else (6, 4); BC = Mat('f6f4ee', .4); G = []
    for t in np.linspace(-1, 1, n): w = .74 * (1 - abs(t) ** 2.6) ** .6 + .01; z1 = .52 + .34 * max(0, t) ** 2 + .12 * max(0, -t) ** 2; G.append([(w * math.sin(a), t * 1.5, z1 - (z1 + .16) * math.cos(a) ** 1.4 if math.cos(a) > 0 else z1) for a in np.linspace(-math.pi / 2, math.pi / 2, m)])
    b.grid(np.array(G), BC); Q = np.array([[(g[0][0] * .9, g[0][1], g[0][2] - .02), (g[-1][0] * .9, g[-1][1], g[-1][2] - .02)] for g in G]); b.grid(Q, Mat('d9d5ca', .5), flip=True)
    nk = catmull([(0, -1.2, .5), (0, -1.52, .95), (0, -1.38, 1.45), (0, -1.1, 1.75), (0, -1.22, 1.98), (0, -1.45, 1.98)], 4 if L == 0 else 2 if L == 1 else 1); b.tube(nk, np.interp(np.linspace(0, 1, len(nk)), [0, .3, .7, 1], [.22, .13, .105, .13]), BC, [10, 6, 4][L]); b.sphere((0, -1.44, 1.99), (.13, .18, .13), BC, 7, 10); b.tube([(0, -1.56, 1.98), (0, -1.86, 1.9)], [.075, .02], Mat('e8842c', .5), 6); [b.sphere((s * .1, -1.52, 2.03), .025, BLK_, 4, 6) for s in (-1, 1)] if L == 0 else None
    for s in (-1, 1): b.sphere((s * .74, .15, .62), (.13, .95, .34), BC, 7 if L < 2 else 4, 12 if L < 2 else 6); [b.tube([(s * .86, -.3 + i * .25, .8 - i * .05), (s * .86, .35 + i * .25, .5)], .02, Mat('dedad0', .5), 4) for i in range(3)] if L == 0 else None
    b.tube([(0, 1.35, .7), (0, 1.75, 1.05)], [.2, .04], BC, 6); [b.box((s * .3, .25, .66), (.46, .5, .1), Mat('1f8f9a', .5), .03, 1) for s in (-1, 1)]; [b.box((s * .3, .5, .95), (.46, .1, .55), Mat('1f8f9a', .5), .03, 1) for s in (-1, 1)] if L < 2 else None; P.solid(0, 0, -.1, 1.3, 2.6, .9); P.x['air'] = 1; return P


BLK_ = Mat('141414', .3)


def videira(L, seed=1, l=8.):
    """Row of vines on posts and wires, with ripe bunches."""
    P = Prefab(l, 1.1, 2., seed=seed); b, rg = P.b, P.rg; C = Cards(seed); n = [17, 9, 4][L]
    for x in (-l / 2 + .1, 0, l / 2 - .1): b.box((x, 0, .95), (.1, .1, 1.9), MAD2) if L < 2 else None
    [b.tube([(-l / 2, 0, z), (l / 2, 0, z)], .01, IRON, 3) for z in (.9, 1.4, 1.8)] if L == 0 else None; [b.tube([(x, 0, 0), (x + .06, .03, .5), (x - .04, 0, .95)], [.05, .04, .03], MAD, 5 if L == 0 else 3) for x in np.arange(-l / 2 + 1, l / 2, 2)] if L < 2 else None
    for i in range(n): x = -l / 2 + l * (i + .5) / n; C.blob((x, rg.uniform(-.08, .08), 1.35), (l / n * .75, .3, .55), [9, 7, 5][L], [.3, .5, .85][L], np.array(hexc(('5f8a34', '6f9a3a', '7f8f34', 'a08a34')[int(rg.integers(4))])), np.array((x, 0, 1.2)), np.array((1.2, .8, .9)), sway=.2)
    for i in range(22 if L == 0 else 0): x, s = rg.uniform(-l / 2 + .3, l / 2 - .3), 1 if i % 2 else -1; z = rg.uniform(.75, 1.1); m = Mat(('4a2050', '5a2a5a')[i % 2], .4); [b.sphere((x + rg.uniform(-.045, .045), s * .27 + rg.uniform(-.04, .04), z - .05 * q), .045, m, 4, 5) for q in range(5)]
    P.cards = C.baked(); P.solid(0, 0, 0, l, .5, 1.7); return P


def rua_cob(L):
    """One bay of the covered street: white arches with glass between them, baskets of flowers, strings of lamps."""
    W, l = 13., 8.; P = Prefab(W, l, 9., seed=14); b, rg = P.b, P.rg; C = Cards(14); X = W / 2 - .3; z0, zt = 4.6, 8.4; n = 14 if L == 0 else 8 if L == 1 else 4; arc = [(X * math.cos(t), z0 + (zt - z0) * math.sin(t)) for t in np.linspace(0, math.pi, n + 1)]
    for y in (-l / 2 + .1, 0) if L == 0 else (-l / 2 + .1,): b.tube([(x, y, z) for x, z in arc], .11, BR, 8 if L == 0 else 4, caps=False); [b.tube([(s * X, y, 0), (s * X, y, z0)], .13, BR, 8 if L == 0 else 4) for s in (-1, 1)]; [P.solid(s * X, y, 0, .35, .35, z0) for s in (-1, 1)]; [b.box((s * X, y, .25), (.5, .5, .5), PED, .03, 1) for s in (-1, 1)] if L < 2 else None
    for (xa, za), (xc, zc) in zip(arc, arc[1:]): b.add([(xa, -l / 2, za + .1), (xa, l / 2, za + .1), (xc, l / 2, zc + .1), (xc, -l / 2, zc + .1)], [(0, 1, 2, 3), (3, 2, 1, 0)], VID); b.tube([(xa, -l / 2, za + .1), (xa, l / 2, za + .1)], .04, BR, 4, caps=False) if L < 2 else None
    if L < 2:
        for s in (-1, 1): q = np.array((s * (X - .75), -l / 2 + .1, 3.3)); b.tube([(s * X, -l / 2 + .1, 3.9), tuple(q + (0, 0, .62)), tuple(q + (0, 0, .2))], .025, IRON, 4); b.sphere(tuple(q), (.26, .26, .17), MAD2, 5, 8); C.blob(tuple(q + (0, 0, .12)), (.42, .42, .3), 12 if L == 0 else 5, .26 if L == 0 else .5, hexc('4f7a36'), q, np.array((.8, .8, .7)), sway=.2, col2=hexc(FLOR[1 if s > 0 else 0][0]), p2=.6)
        cat = [(X * math.cos(t) * .96, 0, 5.4 - .5 * math.sin(math.pi * ((k % 6) / 6))) for k, t in enumerate(np.linspace(0, math.pi, 25))]; b.tube(cat, .008, IRON, 3, caps=False); [b.sphere((x, y, z - .06), .055, LAMP, 4, 6) for k, (x, y, z) in enumerate(cat) if k % (1 if L == 0 else 3) == 0]; P.cards = C.baked()
    P.light((0, 0, 4.8), 'ffe2ac', 11); P.x['air'] = 1; return P


def portico_n(L):
    """Gate of the town: two timbered towers with pointed roofs and a gallery of flowers over the avenue."""
    P = Prefab(27, 5.4, 13, seed=15); b, rg = P.b, P.rg; C = Cards(15); X = 11.2
    for s in (-1, 1):
        for k, F in enumerate(faces(b, 4., 4., s * X, 0)): F.rect(0, 0, 4., 3., PED2); F.wall(0, 3., 4., 7.6, [(1.4, 4.4, 2.6, 6., .4)], WALL, L, .1); F.glaze(1.4, 4.4, 2.6, 6., rg, L, .08, 2, 2, BR, .06, .4, GL, BR); madeiramento(F, 4., 3., 7.6, [(1.4, 4.4, 2.6, 6.)], L, rg); floreira(F, C, 1.2, 2.8, 4.3, L, FLOR[s % 4], rg) if L < 2 else None
        b.revolve([(3.4, 7.3), (2.4, 8.2), (.9, 11.4), (0, 13.)], TILED, 4, 'z', (s * X, 0, 0)) if False else [b.add([(s * X + a[0] * 2.7, a[1] * 2.7, 7.3), (s * X + c[0] * 2.7, c[1] * 2.7, 7.3), (s * X, 0, 12.4)], [(0, 1, 2)], TILED) for a, c in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1)))]; b.add([(s * X - 2.7, -2.7, 7.28), (s * X + 2.7, -2.7, 7.28), (s * X + 2.7, 2.7, 7.28), (s * X - 2.7, 2.7, 7.28)], [(3, 2, 1, 0)], MAD2); b.tube([(s * X, 0, 12.3), (s * X, 0, 13.4)], [.06, .02], OURO, 5); P.solid(s * X, 0, 0, 4., 4., 8.); P.light((s * (X - 2.6), -2.4, 3.4), 'ffd9a0', 8)
    for y in (-1, 1): F = Face(b, (-X + 2 if y < 0 else X - 2, y * 1.5, 5.6), (1 if y < 0 else -1, 0, 0), L); l = 2 * X - 4; F.rect(0, 0, l, 1.7, WALL); madeiramento(F, l, 0, 1.7, [], L, rg, 1.4); F.box(l / 2 - 6.2, .25, l / 2 + 6.2, 1.45, 0, .1, MAD); P.sign(F, l / 2 - 6.05, .32, l / 2 + 6.05, 1.38, .12, 'nome'); floreira(F, C, .3, l - .3, 1.85, L, FLOR[1], rg) if L < 2 else None
    b.add([(-X + 2, -1.5, 5.6), (X - 2, -1.5, 5.6), (X - 2, 1.5, 5.6), (-X + 2, 1.5, 5.6)], [(3, 2, 1, 0)], MAD2); [b.add([(-X + 1.6, y0, 7.3), (X - 1.6, y0, 7.3), (X - 1.6, 0, 9.), (-X + 1.6, 0, 9.)], [(0, 1, 2, 3) if y0 < 0 else (3, 2, 1, 0)], TILED) for y0 in (-2.1, 2.1)]; P.solid(0, 0, 5.5, 2 * X - 4, 3., 3.)
    if C.P: P.cards = C.baked()
    P.h = 13.4; return P


def telef_e(L):
    """Station of the chairlift: a small timbered roof over the great wheel."""
    P = Prefab(7, 7, 6.6, seed=16); b, rg = P.b, P.rg; b.box((0, 0, .1), (6.8, 6.8, .2), PED2); P.solid(0, 0, 0, 6.8, 6.8, .2)
    for x in (-2.9, 2.9):
        for y in (-2.9, 2.9): b.box((x, y, 1.9), (.26, .26, 3.6), MAD); P.solid(x, y, 0, .3, .3, 3.6)
    P.olho((1.5, 1.5, 1.8), (-1.5, -1.5, 1.8)); hip_roof(b, 6.4, 6.4, 3.7, 2.4, TILED, 0, 0, .7, L); b.revolve([(1.75, -.08), (1.85, 0), (1.75, .08), (1.6, .05), (1.6, -.05), (1.75, -.08)], Mat('c8322b', .5), 24 if L == 0 else 10, 'z', (0, 0, 3.1)); [b.tube([(0, 0, 3.1), (1.65 * math.cos(a), 1.65 * math.sin(a), 3.1)], .05, METAL, 5) for a in np.arange(6) * TAU / 6] if L < 2 else None; b.tube([(0, 0, .2), (0, 0, 3.9)], .16, METAL, 8 if L == 0 else 5); P.solid(0, 0, 0, .5, .5, 3.4); F = Face(b, (-2.6, -3.35, 3.05), (1, 0, 0), L); F.box(0, 0, 5.2, .62, 0, .06, MAD); P.sign(F, .1, .05, 5.1, .57, .08, 'nome'); P.light((0, -2, 3), 'ffe2ac', 8); return P


def cad_t(L):
    """Double chair that hangs from the cable: origin at the cable. The seat is at -2.30, the backrest .21 behind the middle, the safety bar .33 in front of it and .25 above the cushion; the pose of the passengers (ASSENTO in teleferico.ts) uses these numbers."""
    P = Prefab(1.6, 1., .2, seed=17); b = P.b; VM = Mat('b8281f', .55); VE = Mat('8f1f1b', .6); PR = Mat('2b2b2e', .5, .4); n = 8 if L == 0 else 4 if L == 1 else 3; T = lambda q, r, m=METAL: b.tube([tuple(v) for v in (catmull(np.array(q, float), 4) if L == 0 and len(q) > 2 else q)], r, m, n)
    T([(0, 0, .06), (0, 0, -.6), (0, .06, -.82), (0, .30, -1.12), (0, .37, -1.34), (0, .37, -1.95)], .034); b.box((0, 0, .02), (.12, .34, .12), PR, .02 if L == 0 else 0, 1)
    # cushion and back, padded, with a seam between the two places
    for s in (-1, 1): b.box((s * .355, .0, -2.335), (.70, .47, .07), VM, .03 if L == 0 else 0, 3 if L == 0 else 1); a = -.10; R_ = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); b.box((s * .355, .262, -1.98), (.70, .06, .56), VM, .028 if L == 0 else 0, 3 if L == 0 else 1, rot=R_)
    if L < 2:
        T([(-.73, .315, -2.24), (.73, .315, -2.24)], .02, PR); T([(-.73, .36, -1.80), (.73, .36, -1.80)], .02, PR); b.box((0, .33, -1.98), (1.36, .03, .5), VE, .01 if L == 0 else 0, 1)
        for s in (-1, 1): # frame, armrest, hinge of the safety bar
            T([(s * .74, .36, -1.72), (s * .74, .33, -2.05), (s * .74, .26, -2.37), (s * .74, -.20, -2.385)], .022); T([(s * .74, .33, -2.0), (s * .74, .0, -2.03), (s * .74, -.19, -2.08), (s * .74, -.21, -2.38)], .02); b.box((s * .74, .08, -2.005), (.055, .30, .035), PR, .012 if L == 0 else 0, 1); b.sphere((s * .775, .30, -1.93), .035, PR, 6, 9)
            T([(s * .775, .30, -1.93), (s * .775, .02, -1.90), (s * .775, -.22, -1.97), (s * .74, -.33, -2.05), (s * .60, -.33, -2.05), (0, -.33, -2.05)], .017)
        T([(-.74, .02, -2.385), (.74, .02, -2.385)], .02, PR)
    else: b.box((0, -.33, -2.05), (1.5, .04, .04), METAL)
    return P


def torre_t(L):
    """Pylon of the chairlift, 34 m of it so that it can stand on a slope: origin at the cables."""
    P = Prefab(4.4, 1., .4, seed=18); b = P.b; b.tube([(0, 0, -34), (0, 0, .1)], [.42, .26], Mat('5f7f6a', .6, .3), 12 if L == 0 else 6); b.box((0, 0, .02), (4.2, .3, .28), Mat('5f7f6a', .6, .3), .03, 1); [b.revolve([(.0, -.05), (.2, -.05), (.2, .05), (0, .05)], METAL, 12 if L == 0 else 6, 'x', (s * 1.75, y, .0)) for s in (-1, 1) for y in (-.35, 0, .35)] if L < 2 else None; P.solid(0, 0, -34, .8, .8, 34); P.x['air'] = 1; return P


def fogo_c(L):
    """Ground fire with ribs on spits around it, a kettle for the mate and logs to sit on."""
    P = Prefab(5.4, 5.4, 1.9, seed=19); b, rg = P.b, P.rg; CAR = [Mat(c, .6) for c in ('7a3a22', '9a5230', '6a2f1c')]
    for i in range(14 if L == 0 else 7): a = TAU * i / (14 if L == 0 else 7); b.sphere((.95 * math.cos(a), .95 * math.sin(a), .08), (.18, .15, .13), PED, 5, 7)
    [b.tube([(.6 * math.cos(a), .6 * math.sin(a), .1), (-.2 * math.cos(a), -.2 * math.sin(a), .34)], .08, MAD, 6) for a in np.arange(6) * TAU / 6 + .3]; b.sphere((0, 0, .24), (.42, .42, .16), Mat('ff7a2a', .5, 0, 'lamp'), 6, 9)
    for i in range(6 if L < 2 else 3):
        a = TAU * i / (6 if L < 2 else 3) + .2; u = np.array((math.cos(a), math.sin(a), 0)); s = np.array((-u[1], u[0], 0)); p0, p1 = u * 1.55, u * .95 + (0, 0, 1.75); b.tube([tuple(p0 - (0, 0, .1)), tuple(p1)], .022, METAL, 5)
        for j in range(6 if L == 0 else 2): t = .3 + .11 * j if L == 0 else .4 + .3 * j; c = p0 + (p1 - p0) * t; b.box(tuple(c), (.5, .06, .13), CAR[j % 3], .02 if L == 0 else 0, 1, rot=np.c_[s, u, (0, 0, 1.)]); (b.tube([tuple(c - s * .27), tuple(c + s * .27)], .018, Mat('efe3cb', .7), 4) if L == 0 else None)
    for a in (.8, 2.9, 5.0): c = np.array((2.35 * math.cos(a), 2.35 * math.sin(a), .22)); s = np.array((-math.sin(a), math.cos(a), 0)); b.tube([tuple(c - s * .9), tuple(c + s * .9)], .2, MAD2, 9 if L == 0 else 5); P.solid(c[0], c[1], 0, 1.8, .5, .45, a + math.pi / 2)
    b.revolve([(0, 0), (.16, 0), (.19, .12), (.13, .24), (.05, .28), (0, .3)], IRON, 12 if L == 0 else 6, 'z', (1.2, -.3, .05)); P.solid(0, 0, 0, 2.2, 2.2, 1.2); P.light((0, 0, .9), 'ff8a3a', 9); return P


def hotel_n(L):
    """The grand hotel of the mountains: four timbered storeys of balconies in flower over arches of stone, gables that hide the terrace, a lookout over the lift. Its measures are those of PREDIOS.hot_n."""
    w, d, floors = 32., 15., 4; P = Prefab(w, d + 3, 0, seed=23); b, rg = P.b, P.rg; C = Cards(23); h0, fh = 5.0, 3.15; H = h0 + floors * fh; y0 = 1.2; F, Rr, Bk, Lf = faces(b, w, d, 0, y0, h0); G = faces(b, w, d, 0, y0); n = round(w / 3.8); k = 7; T = BR
    ho = [(w * i / k + .4, .05, w * (i + 1) / k - .4, 3.9, 0) if i == 3 else (w * (i + .5) / k - 1.15, .9, w * (i + .5) / k + 1.15, 3.7, 1.0) for i in range(k)]; G[0].wall(0, 0, w, h0, ho, PED2, L, .3)
    for i, h in enumerate(ho): G[0].glaze(*h[:4], rg, L, .25, 4 if i == 3 else 2, 1 if i == 3 else 3, MAD, .07, h[4], ty='saguao'); moldura(G[0], h, PED, .28, .12, L, False)
    for Q in G[1:]: H1, g1 = rows(Q, 1, Q.L - 1, 3 if Q is not G[2] else 7, 0, 1, h0, 1.2, 1.9, 1.3, rg, L, arch=.3, nz=3, ty='liso'); Q.wall(0, 0, Q.L, h0, H1, PED2, L, .2); g1(); [moldura(Q, h, PED, .18, .08, L, False) for h in H1] if L < 2 else None
    for Q in G: rodape(Q, .8, PED, .08, [(ho[3][0] - .28, ho[3][2] + .28)] if Q is G[0] else ()); (Q.box(0, h0 - .22, Q.L, h0 + .04, 0, .14, MAD) if L < 2 else None)
    H1, g1 = rows(F, 0, w, n, 0, floors, fh, 1.5, 2.44, .08, rg, L, nx=2, nz=4, fm=T, sl=None); F.wall(0, 0, w, floors * fh, H1, WALL, L, .15); g1()
    for f in range(floors): madeiramento(F, w, f * fh, (f + 1) * fh, [q[:4] for q in H1 if f * fh <= q[1] < (f + 1) * fh], L, rg)
    for q, (a, z0, c, z1, _) in enumerate(H1):
        if L < 2:
            F.box(a - .27, z0 - .24, c + .27, z0 - .06, 0, .64, MAD2); F.rail(a - .22, c + .22, z0 - .06, .58, 1.0, MAD2, L, 'bars', .13); floreira(Face(b, F.p(0, 0, .56), F.u, L), C, a - .2, c + .2, z0 + .84, L, FLOR[(q // n + q) % 4 if q % 2 else 0], rg)
            [F.box(a - .72 if e < 0 else c + .14, z0 + .05, a - .14 if e < 0 else c + .72, z1 - .05, .03, .1, WALL2) for e in (-1, 1)]
    for Q in (Rr, Lf):
        H2, g2 = rows(Q, 1, d - 1, 3, 0, floors, fh, 1.1, 1.3, 1.0, rg, L, nz=3, fm=T, sl=None); Q.wall(0, 0, d, floors * fh, H2, WALL, L, .12); g2(); [madeiramento(Q, d, f * fh, (f + 1) * fh, [q[:4] for q in H2 if f * fh <= q[1] < (f + 1) * fh], L, rg, 1.3) for f in range(floors)]; [floreira(Q, C, a - .1, c + .1, z0 - .08, L, FLOR[1], rg) for a, z0, c, z1, _ in H2] if L < 2 else None
    H2, g2 = rows(Bk, 0, w, n, 0, floors, fh, 1.3, 1.3, 1.0, rg, L, nz=2, fm=T, sl=None); Bk.wall(0, 0, w, floors * fh, H2, WALL, L, .1); g2(); [madeiramento(Bk, w, f * fh, (f + 1) * fh, [q[:4] for q in H2 if f * fh <= q[1] < (f + 1) * fh], max(L, 1), rg, 1.6) for f in range(floors)]
    flat_roof(b, w, d, H, rg, L, 0, y0, clutter=0)
    for i, Q in enumerate(faces(b, w, d, 0, y0, H)): # steep slates outside the terrace, with gables that stand on its edge
        b.add([Q.p(-.95, -.3, .95), Q.p(Q.L + .95, -.3, .95), Q.p(Q.L, 1.02, 0), Q.p(0, 1.02, 0)], [(0, 1, 2, 3)], ARD); b.add([Q.p(-.95, -.32, .95), Q.p(Q.L + .95, -.32, .95), Q.p(Q.L, -.32, 0), Q.p(0, -.32, 0)], [(3, 2, 1, 0)], MAD2)
        for xc, g, hh in ([(w * .17, 7.4, 6.4), (w * .5, 9.2, 8.2), (w * .83, 7.4, 6.4)] if i % 2 == 0 else [(d / 2, 8.6, 7.4)]):
            z = lambda x: hh * (1 - abs(x - xc) / (g / 2)); tri = [Q.p(xc - g / 2, 0, .06), Q.p(xc + g / 2, 0, .06), Q.p(xc, hh, .06)]; b.add(tri, [(0, 1, 2)], WALL); b.add([Q.p(xc - g / 2, 0, -.12), Q.p(xc + g / 2, 0, -.12), Q.p(xc, hh, -.12)], [(2, 1, 0)], WALL)
            for x, z0 in ((xc - 1.3, 1.1), (xc + .3, 1.1), (xc - .5, 3.5)) if g > 8 else ((xc - .5, 1.3),): Face(b, Q.p(0, 0, .075), Q.u, L).glaze(x, z0, x + 1., z0 + 1.35, rg, L, 0, 2, 2, T, .06, 0, GL, T) if L < 2 else Q.rect(x, z0, x + 1, z0 + 1.35, DARK, .08)
            if L < 2:
                [Q.box(x - .08, 0, x + .08, z(x) - .1, .06, .11, MAD, ('top', 'bottom')) for x in (xc - g * .36, xc - g * .2, xc + g * .2, xc + g * .36)]; [Q.box(xc - (g / 2) * (1 - zz / hh), zz - .08, xc + (g / 2) * (1 - zz / hh), zz + .08, .06, .115, MAD) for zz in (.9, 2.95, hh * .68) if zz < hh - .8]
                floreira(Face(b, Q.p(0, 0, .06), Q.u, L), C, xc - (1.5 if g > 8 else .6), xc + (1.5 if g > 8 else .6), 1.0, L, FLOR[i % 4], rg)
            for s in (-1, 1):
                a, c = np.array(Q.p(xc + s * (g / 2 + .6), -.6 * hh / (g / 2), 1.0)), np.array(Q.p(xc, hh + .05, 1.0)); a2, c2 = np.array(Q.p(xc + s * (g / 2 + .6), -.6 * hh / (g / 2), -.3)), np.array(Q.p(xc, hh + .05, -.3)); u = np.array((0, 0, .12)); b.add([tuple(v) for v in (a + u, c + u, c2 + u, a2 + u)], [(0, 1, 2, 3), (3, 2, 1, 0)], ARD); b.add([tuple(v) for v in (a, c, c2, a2)], [(3, 2, 1, 0), (0, 1, 2, 3)], MAD2) if L < 2 else None; b.add([tuple(v) for v in (a + u, c + u, c - u * 1.8, a - u * 1.8)], [(0, 1, 2, 3), (3, 2, 1, 0)], T) if L < 2 else None
    xk, zk = -2.29, -2.2; b.box((xk, -zk + 1.7, H + 1.35), (4, 3.4, 2.7), WALL); b.box((xk, -zk + 1.7, H + 2.78), (4.3, 3.7, .16), MAD); hip_roof(b, 4, 3.4, H + 2.9, 2.6, ARD, xk, -zk + 1.7, .5, L)
    G[0].box(w / 2 - 3.1, 4.02, w / 2 + 3.1, 4.82, 0, .16, MAD); P.sign(G[0], w / 2 - 3., 4.08, w / 2 + 3., 4.76, .17, 'nome')
    if L == 0:
        for s in (-1, 1): q = G[0].p(w / 2 + s * 2.9, 2.9, 0); b.tube([q + (0, 0, .3), q + (0, -.5, .45), q + (0, -.62, .2)], .02, IRON, 6); b.box(q + (0, -.62, .0), (.24, .24, .4), LAMP, .03, 1); b.box(q + (0, -.62, .23), (.32, .32, .06), IRON); P.light(q + (0, -.8, 0), 'ffcf8a', 7)
        P.light(G[0].p(w / 2, 3.6, 1.5), 'ffe2b0', 9)
    if C.P: P.cards = C.baked()
    P.solid(0, y0, 0, w, d, H + 1); P.h = H + 8.6; return P


def cabo_t(L):
    """One metre of steel rope: stretched between two supports."""
    P = Prefab(.1, 1., .05, seed=24); P.b.tube([(0, -.5, 0), (0, .5, 0)], .032, Mat('3a3d40', .5, .6), 5 if L == 0 else 3, caps=False); P.h = .05; P.x['air'] = 1; return P


def fonte_n(L):
    """Fountain of the locks: a stone basin with a railing where couples leave their padlocks."""
    P = Prefab(8.6, 8.6, 3.4, seed=25); b, rg = P.b, P.rg; m = 40 if L == 0 else 18 if L == 1 else 8; b.revolve([(3.6, 0), (3.6, .6), (3.2, .66), (3.2, .5), (0, .45)], PED2, m, 'z', (0, 0, 0)); b.revolve([(3.2, .53), (0, .53)], Mat('5fa0a8', .06), m, 'z', (0, 0, 0)); b.revolve([(.7, .4), (.45, .7), (.3, 1.3), (.34, 1.5), (1.5, 1.72), (1.6, 1.86), (1.4, 1.84), (0, 1.76)], PED2, m // 2 + 4, 'z', (0, 0, 0)); b.revolve([(1.4, 1.86), (0, 1.86)], Mat('5fa0a8', .06), m // 2 + 4, 'z', (0, 0, 0)); b.revolve([(.22, 1.8), (.16, 2.3), (.7, 2.44), (.74, 2.52), (0, 2.5)], PED2, m // 2, 'z', (0, 0, 0)); AG = Mat('ffffff', .3, 0, 'queda', .3); P.solid(0, 0, 0, 5.2, 5.2, 2.4); P.solid(0, 0, 0, 5.2, 5.2, 2.4, math.pi / 4)
    for r0, z0, r1, z1 in ((.74, 2.5, 1.2, 1.87), (1.58, 1.84, 2.4, .54)): n = 28 if L == 0 else 12; Q = np.array([[(r * math.cos(a), r * math.sin(a), z) for r, z in ((r0, z0), (r0 + (r1 - r0) * .6, z0 - (z0 - z1) * .25), (r1, z1))] for a in np.linspace(0, TAU, n + 1)]); b.grid(Q, AG); b.grid(Q, AG, flip=True)
    k = 28 if L == 0 else 12; R1 = 3.95; b.revolve([(R1 - .03, 1.0), (R1 + .03, 1.0), (R1 + .03, 1.06), (R1 - .03, 1.06), (R1 - .03, 1.0)], IRON, m, 'z', (0, 0, 0)) if L < 2 else None; b.revolve([(R1 - .02, .18), (R1 + .02, .18), (R1 + .02, .22), (R1 - .02, .22), (R1 - .02, .18)], IRON, m, 'z', (0, 0, 0)) if L == 0 else None
    for i in range(k if L < 2 else 0): a = TAU * i / k; b.tube([(R1 * math.cos(a), R1 * math.sin(a), 0), (R1 * math.cos(a), R1 * math.sin(a), 1.05)], .018, IRON, 4)
    for i in range(230 if L == 0 else 0): a = rg.uniform(0, TAU); z = rg.uniform(.35, .98); r = R1 + (.045 if i % 2 else -.045); c = Mat(('d9a63a', 'c8322b', 'b8bcc0', '2f6fae', 'd9417a', 'caa24a')[int(rg.integers(6))], .35, .6); t = np.array((-math.sin(a), math.cos(a), 0)); u = np.array((math.cos(a), math.sin(a), 0)); b.box((r * math.cos(a), r * math.sin(a), z), (.07, .028, .06), c, rot=np.c_[t, u, (0, 0, 1.)])
    P.light((0, 0, 1.2), 'bfe8ff', 7); return P


def lacad_n(L):
    """O Laçador, the gaucho of Antônio Caringi at the gates of Porto Alegre: four and a half metres of bronze, the lasso coiled in his right hand, on a tapering block of grey granite with his name."""
    import esculturas as Es; from bebida import plano; import arch as A_; P = Prefab(3.6, 3.4, 6.9, seed=12); b = P.b; GR, GR2 = Mat('9d9a94', .8), Mat('8a8781', .85); b.box((0, 0, .12), (3.4, 3.2, .24), GR2, .03 if L == 0 else 0, 1); b.box((0, 0, 1.18), (2.5, 2.2, 1.90), GR, .04 if L == 0 else 0, 1, None, (.80, .80)); b.box((0, 0, 2.16), (2.12, 1.88, .10), GR2, .02 if L == 0 else 0, 1)
    if L < 2: F = A_.Face(b, (-.6, -1.09, 0), (1, 0, 0), 0); F.box(0, .95, 1.2, 1.45, -.08, .04, Mat('6f5a34', .4, .6)); plano(b, 'O LAÇADOR', 'archivo', F, .6, 1.2, .17, Mat('e8d6a4', .4), .046, 1.05, 1)
    P.cards = Es.lacador(L, 4.45, 2.21); P.solid(0, 0, 0, 3.4, 3.2, .24); P.solid(0, 0, .2, 2.4, 2.1, 2.); P.solid(0, 0, 2.2, 1.2, .9, 4.4); [P.light((x, -1.9, .5), 'ffe6b8', 9) for x in (-1.2, 1.2)]; return P


from mato import PLANTAS
CANT = Mat('9a9488', .86, 0, 'cantaria'); REG = dict(cat_p=lambda L: gotica(L, 25., 54., 12., 10., 19., 9.4, 36., 27., 1, CANT, GRAND, Mat('3f464a', .8), False), enx_a=lambda L: enx(L, 1, 8.2, 10., 2), enx_b=lambda L: enx(L, 2, 10.6, 10., 2, False, 2), enx_c=lambda L: enx(L, 3, 7.2, 10., 3), enx_d=lambda L: enx(L, 4, 12.4, 11., 2), enx_e=lambda L: enx(L, 5, 6.6, 9.4, 2), enx_f=lambda L: enx(L, 6, 15., 11., 3, False, 3, True, True), colono_a=lambda L: colono(L, 1), colono_b=lambda L: colono(L, 2, 8.6, 7.8), cafe_c=cafe_c, cantina=cantina, cine_p=cine_p, cascata=cascata, cisne=cisne, videira=lambda L: videira(L, 1), rua_cob=rua_cob, portico_n=portico_n, telef_e=telef_e, cad_t=cad_t, torre_t=torre_t, fogo_c=fogo_c, hot_n=hotel_n, cabo_t=cabo_t, fonte_n=fonte_n)
REG['lacad_n'] = lacad_n
REG |= {k: PLANTAS[k] for k in ('cipreste', 'platano', 'hort_a', 'hort_b')}
if __name__ == '__main__': run(REG, [k for k in REG if k not in ('cipreste', 'platano', 'hort_a', 'hort_b', 'videira')])
