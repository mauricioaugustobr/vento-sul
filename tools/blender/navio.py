"""Cruise ship Rainha do Atlântico, 186 m: hull, decks, balconies, lifeboats, pool deck, funnel, bridge and mast. The rooms inside are built by the game (src/world/navio.ts), which uses the same numbers.
Ship axes: x to port, z to the bow, y up, all in metres from the middle of the ship at sea level. python tools/blender/navio.py names --preview | all --out assets-src/b/navio.glb"""
from props import *
from carkit import M4

D = [4.2, 7.5, 10.8, 14.1, 17.4, 20.9]           # floors of decks 1 to 6
HALF, PASS, ROOF6 = 13., 11., 24.3               # half beam, inner wall of the promenade, roof of the bridge
AFT, FORE = (-32., -26.), (24., 30.)             # stair halls
WHT = Mat('f7f7f3', .6); WH = Mat('f3f2ec', .42); WH2 = Mat('e6e5de', .5); NAVY = Mat('17365c', .34); SEA = Mat('1f9fb3', .36); SUN = Mat('f2b52a', .4); LEAF_ = Mat('2f9e57', .4); BOOT = Mat('8c2a22', .55); TEAK = Mat('a87a4a', .72, 0, 31, 15 * 16 / 255); DECKG = Mat('3f6f73', .85); GREY = Mat('8c9296', .5, .3); OR = Mat('f26a1b', .42); BLK_ = Mat('16181a', .5); STEEL_ = Mat('b8bdc1', .3, .85); GLW = Mat('dff4ff', .3, 0, 'lamp'); POOL = Mat('39c0d6', .06, 0); TILEP = Mat('d8eef2', .3)
V3 = lambda x, z, y: (x, -z, y)


def hb(z, y):
    """Half breadth of the hull at station z and height y: fine at the waterline, flared above, a rounded stern."""
    if z > 36:
        k = min(1, max(0, (y + 1) / 11.8)); zt = 81 + 12 * k ** 1.15; t = (z - 36) / (zt - 36); return 0. if t >= 1 else HALF * (1 - t ** (1.75 + .85 * k))
    if z < -76: t = (-76 - z) / 17; lo = min(1, max(0, (y + 3.5) / 5.)); return HALF * (1 - (.17 + .4 * (1 - lo)) * t ** 2.2)
    return HALF * (1 if y > -1.4 else math.sqrt(max(0, 1 - ((-1.4 - y) / 2.4) ** 2)) * .35 + .65)


def ze(z, y):
    """Station of a plate at height y: forward of the promenade the plates end at the raking stem, not at one upright line."""
    return z if z <= 58 else 58 + (z - 58) * (81 + 12 * min(1, max(0, (y + 1) / 11.8)) ** 1.15 - 58) / 34.9


def lado(b, s, L, x, z0, z1, y=0.):
    """Face of a side wall at half breadth x from z0 to z1, and the function that turns a station z into its coordinate."""
    F = Face(b, V3(s * x, z1 if s > 0 else z0, y), (0, 1, 0) if s > 0 else (0, -1, 0), L); return F, (lambda z: z1 - z) if s > 0 else (lambda z: z - z0)


def janelas(F, at, z0, z1, y0, y1, n, L, ty='casa', nx=1, g=GLT, fr=1, w=None, d=.02):
    """Row of n windows between two stations."""
    if L == 2: a, c = sorted((at(z0), at(z1))); F.glass(a, y0, c, y1, d, ty='faixa', nx=min(31, n), gap=.5); return
    for i in range(n):
        c = z0 + (z1 - z0) * (i + .5) / n; h = (w or (z1 - z0) / n * .7) / 2; a, e = sorted((at(c - h), at(c + h))); F.glass(a, y0, e, y1, d, g, ty, nx, 0, fr)
        if L == 0: F.box(a - .05, y0 - .05, e + .05, y0, 0, .06, WH2); F.box(a - .05, y1, e + .05, y1 + .05, 0, .06, WH2)


def casco(b, L):
    """The hull as rows of plates; the gangway door on the port side is left open."""
    ys = [-3.6, -1.4, 0, 1.0, 2.4, 4.2, 6.9, 7.5] if L < 2 else [-2, 1.0, 7.5]; zs = sorted({*np.linspace(-93, -76, [9, 6, 3][L]), *np.linspace(-76, 36, [15, 8, 2][L]), 2.6, 5.4, 58., *np.linspace(36, 92.9, [30, 16, 6][L])})
    mat = lambda i: BOOT if ys[i + 1] <= 1.01 else NAVY if ys[i + 1] <= 2.41 else WH
    for s in (1, -1):
        for i in range(len(ys) - 1):
            V, F = [], []
            for z in zs: V += [V3(s * hb(e, y), e, y) for y in ys[i:i + 2] for e in (ze(z, y),)]
            for j in range(len(zs) - 1):
                if s > 0 and L < 2 and ys[i] == 4.2 and abs(zs[j] - 2.6) < 1e-6: continue
                q = (2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1); F.append(q if s < 0 else q[::-1])
            b.add(V, F, mat(i))
        # the bow goes one deck higher, with a bulwark
        top = [7.5, 9.2, 10.8, 12.0] if L < 2 else [7.5, 12.]; zz = [z for z in zs if z >= 58] if L < 2 else [58, 74, 92.9]
        for i in range(len(top) - 1):
            V, F = [], []
            for z in zz: V += [V3(s * hb(e, y), e, y) for y in top[i:i + 2] for e in (ze(z, y),)]
            for j in range(len(zz) - 1): q = (2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1); F.append(q if s < 0 else q[::-1])
            b.add(V, F, WH)
        q = [V3(s * PASS, 58, 7.5)] + [V3(s * hb(58, y), 58, y) for y in (7.5, 9.2, 10.8)] + [V3(s * PASS, 58, 10.8)]; b.add(q, [tuple(range(5))], WH); b.add([v + V3(0, .02, 0) for v in q], [tuple(range(5))[::-1]], WH) # end wall of the promenade
        if L < 2: b.grid(np.array([[V3(s * (hb(z, 12.) - d), z, y) for z in zz] for d, y in ((0, 12.), (.16, 12.), (.22, 10.8))]), WH, flip=s > 0)
        # ribbons of sea, sun and forest along the bow
        if L < 2:
            for m, y0, y1, ph, z0, fora in ((SEA, 4.6, 6.2, .0, 14, .035), (SUN, 5.6, 6.5, .5, 26, .085), (LEAF_, 3.0, 4.2, 1.1, 22, .06)): # each a finger's breadth in front of the other, all of them below the anchor and the name
                S = np.array(sorted({z0, *np.linspace(z0, 84, [40, 18][L]), *[z for z in zs if z0 < z < 84]})); u = (S - z0) / (84 - z0); lo = y0 + 1.1 * np.sin(u * 7 + ph) * (.4 + .6 * u); hi = lo + (y1 - y0) * np.sin(np.pi * np.clip(u * 1.02, 0, 1)) ** .6 + .02; G = np.array([[V3(s * (hb(z, y) + fora), z, y) for z, y in zip(S, lo + (hi - lo) * k)] for k in (0, .5, 1)]); b.grid(G, m, flip=s > 0)
    # transom
    ST = [(s * hb(-93, y), y) for s in (1,) for y in ys]; V = [V3(x, -93, y) for x, y in ST] + [V3(-x, -93, y) for x, y in ST]; n = len(ST); b.add(V, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], WH); b.add([V3(hb(-93, 2.4), -93.02, 1.), V3(hb(-93, 2.4), -93.02, 2.4), V3(-hb(-93, 2.4), -93.02, 2.4), V3(-hb(-93, 2.4), -93.02, 1.)], [(0, 1, 2, 3)], NAVY)
    if L == 0:
        for s in (1, -1): # anchor in its pocket, thruster marks, fenders of the quay side
            z = 78.; x = hb(z, 7.6); M = M4(np.c_[[0, -1, 0], [0, 0, 1], [-1, 0, 0]] if s < 0 else np.c_[[0, 1, 0], [0, 0, 1], [1, 0, 0]], V3(s * (x + .02), z, 7.6)); q = Builder(); q.box((0, 0, 0), (1.5, 1.9, .10), NAVY, .1, 2); q.box((0, .1, .14), (.22, 1.5, .18), GREY, .03, 1); q.box((0, -.6, .16), (1.15, .24, .2), GREY, .05, 2); [q.box((e * .5, -.38, .16), (.2, .5, .16), GREY, .04, 1) for e in (1, -1)]; b.merge(q, M)


def janelas_casco(b, L):
    """Windows of deck 1 and the outside of the gangway door."""
    for s in (1, -1):
        F, at = lado(b, s, L, HALF, -76, 36)
        for z0, z1, n, y0, y1, ty in ((-50, -34, 5, 5.35, 6.3, 'escritorio'), (-24.5, -5.5, 6, 5.2, 6.4, 'casa'), (-2.4, 1.6, 1, 5.0, 6.7, 'saguao'), (6.8, 22, 4, 5.0, 6.7, 'saguao')): janelas(F, at, z0, z1, y0, y1, n, L, ty, 1, GLT, 3, None)
    if L < 2:
        F, at = lado(b, 1, L, HALF, -76, 36); a, c = at(5.4), at(2.6); [F.box(*q, 0, .10, NAVY) for q in ((a - .16, 4.1, a, 7.02), (c, 4.1, c + .16, 7.02), (a - .16, 6.9, c + .16, 7.06))]; F.box(c + .2, 4.35, c + 1.75, 6.9, .02, .14, WH2); text(b, 'EMBARQUE', .22, NAVY, M4(np.c_[F.u, [0, 0, 1], F.n], F.p((a + c) / 2, 7.27, .03))) if L == 0 else None


def passeio(b, L):
    """Deck 2: the promenade under the boats, all the way round; terrace of the restaurant at the stern."""
    o = [(-HALF, -80.), (-HALF, 58.), (-PASS, 58.), (-PASS, -84.), (PASS, -84.), (PASS, 58.), (HALF, 58.), (HALF, -80.)]
    for s in (1, -1):
        F, at = lado(b, s, L, PASS, -84, 58); holes = [(9.2, 10.8), (-39.8, -38.2)]; zz = sorted({-84., 58., *[q for h in holes for q in h]})
        for z0, z1 in zip(zz[:-1], zz[1:]):
            a, c = sorted((at(z0), at(z1)))
            if any(abs(z0 - h[0]) < 1e-6 for h in holes) and L < 2: F.rect(a, D[1] + 2.35, c, D[2], WH); [F.box(*q, 0, .05, STEEL_) for q in ((a - .07, D[1], a, D[1] + 2.42), (c, D[1], c + .07, D[1] + 2.42), (a, D[1] + 2.35, c, D[1] + 2.42))] if L == 0 else None
            else: F.rect(a, D[1], c, D[2], WH)
        for z0, z1, n, ty in ((-82, -53, 9, 'loja'), (-51, -41, 3, 'saguao'), (-37, -33, 1, 'saguao'), (-24, -5, 6, 'loja'), (-2, 8.4, 3, 'saguao'), (11.6, 22, 3, 'saguao')): janelas(F, at, z0, z1, D[1] + .55, D[1] + 2.45, n, L, ty, 2 if n < 9 else 1, GLT, 3, None)
        # floor, edge and rail, posts under the boats
        x0, x1 = sorted((s * PASS, s * (HALF - .02))); b.grid(np.array([[V3(x, z, D[1]) for z in np.linspace(-84, 58, [40, 12, 2][L])] for x in (x0, x1)]), TEAK, flip=False); b.grid(np.array([[V3(x, z, D[2] - .22) for z in (-84, 58)] for x in (x0, x1)]), WH2, flip=True)
        G, ag = lado(b, s, L, HALF, -84, 58); G.rect(0, D[2] - .26, 142, D[2] + .10, WH); L < 2 and G.rail(0, 142, D[1], 0.0, 1.08, WH if L else STEEL_, max(L, 1), side=False)
        if L < 2: [G.box(at(z) - .13, D[1], at(z) + .13, D[2] - .2, -.24, 0, WH) for z in np.arange(-82, 58, 7.0)]
    L < 2 and [b.box(V3(s * (hb(-84, 7.5) + HALF) / 2, -84.04, D[1] + .55), (HALF - hb(-84, 7.5) + .1, .07, 1.08), WH, .01 if L == 0 else 0, 1) for s in (1, -1)] # between the promenade and the terrace
    F = Face(b, V3(PASS, -84, 0), (-1, 0, 0), L); [F.rect(*q, WH) for q in ((0, D[1], 9.9, D[2]), (12.1, D[1], 22, D[2]), (9.9, D[1] + 2.4, 12.1, D[2]))]; [F.glass(a, D[1] + .5, a + 2.6, D[1] + 2.5, .02, GLT, 'loja', 2, 0, 3) for a in (.5, 3.5, 6.6, 12.8, 15.9, 18.9)]
    n = [14, 8, 3][L]; Z = np.linspace(-84, -93, n); b.grid(np.array([[V3(-hb(z, 7.5) + .02, z, D[1]) for z in Z], [V3(hb(z, 7.5) - .02, z, D[1]) for z in Z]]), TEAK, flip=True)
    if L < 2: P = [V3(hb(z, 7.5) - .06, z, D[1]) for z in Z] + [V3(-hb(z, 7.5) + .06, z, D[1]) for z in Z[::-1]]; [b.tube([(x, y, h + dz) for x, y, h in P], r, STEEL_, 5 if L == 0 else 3) for dz, r in ((1.08, .028), (.72, .014), (.36, .014))[:3 if L == 0 else 1]]; [b.tube([p, (p[0], p[1], p[2] + 1.08)], .018, STEEL_, 4) for p in (P if L == 0 else P[::2])]


def bote(b, M, L, k=0):
    """Covered lifeboat, orange above and white below, on its two arms."""
    q = Builder(); n = [15, 8, 3][L]; T = np.linspace(-1, 1, n); w = lambda t: 1.30 * (1 - abs(t) ** 2.6) ** .6 + .05; R = [6, 4, 2][L]
    low = np.array([[(x * w(t), t * 4.5, .15 + 1.25 * abs(x) ** 2.4 + .35 * abs(t) ** 3) for t in T] for x in np.linspace(-1, 1, 2 * R + 1)]); q.grid(low, WH, flip=True)
    up = np.array([[(math.cos(a) * w(t) * 1.02, t * 4.5 * (1 - .06 * math.sin(a)), 1.40 + .35 * abs(t) ** 3 + math.sin(a) * (1.15 - .55 * abs(t) ** 2.4)) for t in T] for a in np.linspace(math.pi, 0, 2 * R + 1)]); q.grid(up, OR, flip=True)
    if L == 0: q.tube([(x * 1.0, t * 4.5, 1.42 + .35 * abs(t) ** 3) for x, t in [(w(t) * 1.03, t) for t in T]], .05, BLK_, 5); q.tube([(-w(t) * 1.03, t * 4.5, 1.42 + .35 * abs(t) ** 3) for t in T], .05, BLK_, 5); [q.box((s * 1.02, y, 2.05), (.06, .62, .34), BLK_, .02, 1) for s in (1, -1) for y in (-2.2, -.8, .8, 2.2)]; q.box((0, 2.5, 2.62), (.9, 1.1, .42), OR, .1, 2); text(q, f'{k:02d}', .34, BLK_, M4(np.c_[[0, 1, 0], [0, 0, 1], [1, 0, 0]], (1.31, 3.1, 1.05)))
    if L < 2:
        for y in (-3.1, 3.1): q.tube(catmull([(-1.7, y, -.3), (-1.75, y, 2.4), (-1.2, y, 3.05), (.1, y, 3.05)], 3), .11, WH, 6 if L == 0 else 4); q.tube([(0, y, 2.9), (0, y, 2.2)], .03, GREY, 4)
    b.merge(q, M)


MINHA = 15 # balcony of the couple's cabin, counted from the bow on the port side (the same number as in src/world/navio.ts)


def cabines(b, L):
    """Decks 3 and 4: windows behind the boats, then balconies one beside the other."""
    for s in (1, -1):
        F, at = lado(b, s, L, 10.4, -84, 58); F.rect(0, D[2], 142, D[3], WH2); janelas(F, at, -82.5, -34, D[2] + .9, D[2] + 2.1, 15, L, 'casa', 1, GLT, 3, 1.5); janelas(F, at, -24.5, -5, D[2] + .9, D[2] + 2.1, 6, L, 'casa', 1, GLT, 3, 1.5); janelas(F, at, 0, 22, D[2] + .5, D[2] + 2.4, 5, L, 'saguao', 2, GLT, 3, 3.4); janelas(F, at, 32, 57, D[2] + .9, D[2] + 2.1, 8, L, 'casa', 1, GLT, 3, 1.5)
        x0, x1 = sorted((s * 10.4, s * HALF)); b.grid(np.array([[V3(x, z, D[2] + .10) for z in (-84, 58)] for x in (x0, x1)]), DECKG); b.grid(np.array([[V3(x, z, D[3] - .16) for z in (-84, 58)] for x in (x0, x1)]), WH2, flip=True)
        for i in range(9): z = -74 + i * 15.2; bote(b, M4(np.c_[[s, 0, 0], [0, s, 0], [0, 0, 1]], V3(s * 11.95, z, D[2] + .45)), L, 2 * i + (1 if s > 0 else 2))
        # deck 4: 45 balconies on each side
        G, ag = lado(b, s, L, HALF, -84, 58); G.rect(0, D[3] - .2, 142, D[3] + .06, WH); W, aw = lado(b, s, L, 11.4, -84, 58); meu = s > 0 and L < 2; v0, v1 = MINHA * 142 / 45 + .45, (MINHA + 1) * 142 / 45 - .55; [W.rect(*q, WH2) for q in (((0, D[3], v0, D[4] - .2), (v1, D[3], 142, D[4] - .2), (v0, D[3] + 2.45, v1, D[4] - .2)) if meu else ((0, D[3], 142, D[4] - .2),))]; G.rect(0, D[4] - .26, 142, D[4] + .02, WH); b.grid(np.array([[V3(x, z, D[3]) for z in (-84, 58)] for x in sorted((s * 11.4, s * HALF))]), TEAK); b.grid(np.array([[V3(x, z, D[4] - .22) for z in (-84, 58)] for x in sorted((s * 11.4, s * HALF))]), WH, flip=True); n = 45; p = 142 / n
        if L == 2: G.glass(0, D[3] + .1, 142, D[3] + 1.1, 0, GLB, 'liso', 1); W.glass(0, D[3] + .1, 142, D[4] - .5, .01, ty='faixa', nx=31, gap=.4)
        else:
            for i in range(n):
                a = i * p
                if meu and i == MINHA: [W.glass(v0 + 1.02, D[3] + .04, v1, D[3] + 2.42, d, GLT, 'liso', 1, 0, 2) for d in (.02, .06)] # the sliding door of the couple's cabin stands open
                else: W.glass(a + .45, D[3] + .04, a + p - .55, D[3] + 2.45, .02, GLT, 'casa', 2, 0, 2)
                G.glass(a + .06, D[3] + .12, a + p - .06, D[3] + 1.06, -.02, GLT, 'liso', 1, 0, 2 if L == 0 else 0); G.box(a - .04, D[3], a + .04, D[4] - .2, -1.6, -.02, WH)
                if L == 0: b.tube([G.p(a, D[3] + 1.1, -.02), G.p(a + p, D[3] + 1.1, -.02)], .025, STEEL_, 5)
    for d in (2, 3): # the ends of the block
        for sg, z in ((1, 58), (-1, -84)): x = 10.4 if d == 2 else 11.4; F = Face(b, V3(-x if sg > 0 else x, z, 0), (sg, 0, 0), L); F.rect(0, D[d], 2 * x, D[d + 1], WH); [F.glass(1 + i * (2 * x - 2) / 6 + .4, D[d] + .7, 1 + (i + 1) * (2 * x - 2) / 6 - .4, D[d] + 2.3, .02, GLT, 'casa', 2, 0, 3) for i in range(6)] if L < 2 else F.glass(1, D[d] + .7, 2 * x - 1, D[d] + 2.3, .02, ty='faixa', nx=6)


def furo(b, x0, x1, z0, z1, y, m, H, passo=6.):
    """Deck between four edges with rectangular holes (x0, x1, z0, z1)."""
    xs = sorted({x0, x1, *[q for h in H for q in h[:2]]}); zs = sorted({z0, z1, *[q for h in H for q in h[2:]], *np.arange(z0, z1, passo)})
    for i in range(len(xs) - 1):
        for j in range(len(zs) - 1):
            cx, cz = (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2
            if any(h[0] < cx < h[1] and h[2] < cz < h[3] for h in H): continue
            b.add([V3(xs[i], zs[j], y), V3(xs[i], zs[j + 1], y), V3(xs[i + 1], zs[j + 1], y), V3(xs[i + 1], zs[j], y)], [(0, 1, 2, 3)], m)


PISCINA = (-3.65, 3.65, -9., 9.); # no wider: the corridors of the cabins run on both sides of the basin, one deck below
OFURO = ((7.4, -14.), (-7.4, -14.))
def lido(b, L):
    """Deck 5: pool, whirlpools, bar, stage; buffet aft and gym forward behind glass."""
    P = PISCINA; furo(b, -HALF, HALF, -26, 24, D[4], TEAK, [P], 5 if L == 0 else 25); [b.grid(np.array([[V3(x, z, D[4]) for z in (z0, z1)] for x in (-HALF, HALF)]), DECKG) for z0, z1 in ((-84, -26), (24, 58))]
    # the basin, its coping and the water
    for F, w in ((Face(b, V3(P[0], P[3], D[4] - 1.6), (0, 1, 0), L), P[3] - P[2]), (Face(b, V3(P[1], P[2], D[4] - 1.6), (0, -1, 0), L), P[3] - P[2]), (Face(b, V3(P[1], P[3], D[4] - 1.6), (-1, 0, 0), L), P[1] - P[0]), (Face(b, V3(P[0], P[2], D[4] - 1.6), (1, 0, 0), L), P[1] - P[0])): F.rect(0, 0, w, 1.6, TILEP)
    b.add([V3(P[0], P[2], D[4] - 1.6), V3(P[0], P[3], D[4] - 1.6), V3(P[1], P[3], D[4] - 1.6), V3(P[1], P[2], D[4] - 1.6)], [(0, 1, 2, 3)], TILEP); b.add([V3(P[0], P[2], D[4] - .22), V3(P[0], P[3], D[4] - .22), V3(P[1], P[3], D[4] - .22), V3(P[1], P[2], D[4] - .22)], [(0, 1, 2, 3)], POOL)
    if L < 2: # broad steps at the stern end to walk in and out
        for k in range(5): z0, top = P[2] + .32 * k, D[4] - .28 - .32 * k; b.box((0, -(z0 + .16), (top + D[4] - 1.6) / 2), (3.0, .32, max(.02, top - D[4] + 1.6)), TILEP, .015 if L == 0 else 0, 1)
    if L < 2:
        for x0, x1, z0, z1 in ((P[0] - .5, P[0], P[2] - .5, P[3] + .5), (P[1], P[1] + .5, P[2] - .5, P[3] + .5), (P[0], P[1], P[2] - .5, P[2]), (P[0], P[1], P[3], P[3] + .5)): b.box(((x0 + x1) / 2, -(z0 + z1) / 2, D[4] + .05), (x1 - x0, z1 - z0, .12), TILEP, .02 if L == 0 else 0, 1)
        for x, z in OFURO: R_ = [(1.0, .0), (1.62, .0), (1.62, .62), (1.50, .70), (1.30, .70), (1.22, .60), (1.18, .30), (.0, .28)]; b.revolve([(1.62, 0), (1.62, .62), (1.52, .70), (1.30, .70), (1.22, .62), (1.20, .45)], TILEP, [28, 14][L], 'z', V3(x, z, D[4])); b.revolve([(1.21, .52), (.0, .52)], POOL, [28, 14][L], 'z', V3(x, z, D[4]))
        if L == 0: # ladders of the pool and stripes on its floor
            for s in (1, -1):
                for z in (-6.4, 7.4): [b.tube(catmull([V3(s * (P[1] - .28), z + e, D[4] - 1.0), V3(s * (P[1] - .28), z + e, D[4] + .55), V3(s * (P[1] + .10), z + e, D[4] + .78), V3(s * (P[1] + .38), z + e, D[4] + .5), V3(s * (P[1] + .38), z + e, D[4] + .1)], 3), .024, STEEL_, 6) for e in (-.25, .25)]
            [b.box((x, 0, D[4] - 1.592), (.22, 15.5, .006), SEA) for x in (-1.85, 0, 1.85)]
    # glass wind screens at the sides, posts, the gallery of deck 6 above
    for s in (1, -1):
        F, at = lado(b, s, L, HALF - .04, -26, 24); n = 20
        if L < 2: [F.glass(i * 2.5 + .05, D[4] + .12, i * 2.5 + 2.45, D[4] + 2.1, -.03, GLT, 'liso', 1, 0, 2 if L == 0 else 0) for i in range(n)]; [F.box(i * 2.5 - .04, D[4], i * 2.5 + .04, D[4] + 2.15, -.10, 0, WH) for i in range(n + 1)]
        x0, x1 = sorted((s * 9.4, s * HALF)); b.grid(np.array([[V3(x, z, D[5]) for z in (-26, 24)] for x in (x0, x1)]), DECKG); b.grid(np.array([[V3(x, z, D[5] - .3) for z in (-26, 24)] for x in (x0, x1)]), WH, flip=True); O, _ = lado(b, s, L, HALF, -26, 24); O.rect(0, D[5] - .3, 50, D[5] + .04, WH); I_, _ = lado(b, -s, L, -9.4, -26, 24); I_.rect(0, D[5] - .3, 50, D[5] + .04, WH)
        if L < 2: O.rail(0, 50, D[5], -.06, 1.08, STEEL_ if L == 0 else WH, max(L, 0), 'glass' if L == 0 else 'bars', side=False); I_.rail(0, 50, D[5], -.06, 1.08, STEEL_ if L == 0 else WH, 1, side=False); [b.tube([V3(s * 9.6, z, D[4]), V3(s * 9.6, z, D[5] - .3)], .09, WH, [10, 6][L]) for z in np.arange(-22, 24, 7.3)]
    # panels that close the ends of the pool deck beside the houses
    for s in (1, -1):
        for z in (-26., 24.): b.box(V3(s * 12.6, z, D[4] + 1.07), (.84, .08, 2.14), WH, .02 if L == 0 else 0, 1); L == 0 and b.tube([V3(s * 12.22, z, D[4] + 2.16), V3(s * 12.98, z, D[4] + 2.16)], .03, STEEL_, 6)
    # houses fore and aft
    for z0, z1, end, ty, n in ((-84, -26, 1, 'loja', 14), (24, 58, -1, 'casa', 9)):
        for s in (1, -1): F, at = lado(b, s, L, 12.2, z0, z1); F.rect(0, D[4], z1 - z0, D[5], WH); janelas(F, at, z0 + 1, z1 - 1, D[4] + .5, D[4] + 2.7, n, L, ty, 2, GLT, 3, 3.0)
        F = Face(b, V3(-12.2 if end > 0 else 12.2, z1 if end > 0 else z0, 0), (end, 0, 0), L); holes = ((3.2, 5.4), (18.6, 20.8)) if end > 0 else ((3.6, 5.8), (18.6, 20.8))
        if L == 2: F.rect(0, D[4], 24.4, D[5], WH); F.glass(1, D[4] + .3, 23.4, D[4] + 2.7, .02, GLT, ty, 6)
        else:
            xs = [0, *[q for h in holes for q in h], 24.4]
            for i in range(5):
                if i in (1, 3): F.rect(xs[i], D[4] + 2.35, xs[i + 1], D[5], WH); continue
                F.rect(xs[i], D[4], xs[i + 1], D[5], WH); m = max(1, round((xs[i + 1] - xs[i]) / 3)); [F.glass(xs[i] + (xs[i + 1] - xs[i]) * k / m + .2, D[4] + .35, xs[i] + (xs[i + 1] - xs[i]) * (k + 1) / m - .2, D[4] + 2.6, .02, GLT, ty, 2, 0, 3) for k in range(m)]
        G = Face(b, V3(12.2 if end > 0 else -12.2, z0 if end > 0 else z1, 0), (-end, 0, 0), L); G.rect(0, D[4], 24.4, D[5], WH); [G.glass(.6 + i * 3.9, D[4] + .4, 4.1 + i * 3.9, D[4] + 2.8, .02, GLT, ty, 2, 0, 3) for i in range(6)]


def topo(b, L):
    """Deck 6: roofs, sports court, funnel, bridge, mast, satellite domes."""
    for z0, z1, H in ((-84, -26, [(6., 9.2, -31.6, -26.4)]), (24, 40, [(6., 9.2, 24.4, 29.6)]), (40, 58, [])): furo(b, -12.4, 12.4, z0, z1, D[5], DECKG, H, 8 if L == 0 else 60)
    for s in (1, -1):
        for z0, z1 in ((-84, -26), (24, 40)): F, _ = lado(b, s, L, 12.4, z0, z1); F.rect(0, D[5] - .3, z1 - z0, D[5] + .1, WH); L < 2 and F.rail(0, z1 - z0, D[5], -.06, 1.08, STEEL_ if L == 0 else WH, max(L, 1), side=False)
    for sg, z in ((-1, -84),): F = Face(b, V3(12.4, z, 0), (-1, 0, 0), L); F.rect(0, D[5] - .3, 24.8, D[5] + .1, WH); L < 2 and F.rail(0, 24.8, D[5], -.06, 1.08, STEEL_ if L == 0 else WH, max(L, 1), side=False)
    # rails where the roofs end above the pool, and their return at the ship's side
    if L < 2:
        for x0, x1, z, u in ((-9.4, 5.4, -26., 1), (5.4, -9.4, 24., -1)): Face(b, V3(x0, z, 0), (u, 0, 0), L).rail(0, abs(x1 - x0), D[5], -.03, 1.08, STEEL_ if L == 0 else WH, max(L, 1), side=False)
        for s in (1, -1):
            for z in (-26., 24.): [b.tube([V3(s * 12.34, z, D[5] + h), V3(s * 12.94, z, D[5] + h)], r, STEEL_ if L == 0 else WH, 5 if L == 0 else 3) for h, r in ((1.08, .028), (.72, .014), (.36, .014))]; b.tube([V3(s * 12.94, z, D[5]), V3(s * 12.94, z, D[5] + 1.08)], .022, STEEL_ if L == 0 else WH, 5 if L == 0 else 3)
    # court with lines and nets
    b.add([V3(-7, -62, D[5] + .012), V3(-7, -40, D[5] + .012), V3(7, -40, D[5] + .012), V3(7, -62, D[5] + .012)], [(0, 1, 2, 3)], Mat('2f7f95', .9))
    if L < 2:
        ln = lambda x0, x1, z0, z1: b.add([V3(x0, z0, D[5] + .02), V3(x0, z1, D[5] + .02), V3(x1, z1, D[5] + .02), V3(x1, z0, D[5] + .02)], [(0, 1, 2, 3)], WHT)
        for q in ((-6.5, -6.42, -61.5, -40.5), (6.42, 6.5, -61.5, -40.5), (-6.5, 6.5, -61.5, -61.42), (-6.5, 6.5, -40.58, -40.5), (-6.5, 6.5, -51.04, -50.96)): ln(*q)
        for z in (-62.4, -39.6): [b.tube([V3(x, z, D[5]), V3(x, z, D[5] + 4)], .05, WH, 6) for x in (-7.2, -2.4, 2.4, 7.2)]; [b.tube([V3(-7.2, z, D[5] + h), V3(7.2, z, D[5] + h)], .02, STEEL_, 4) for h in ((.1, 1, 2, 3, 4) if L == 0 else (4,))]
    # funnel, leaning aft like a fin, with the wave of the company
    n = [26, 16, 8][L]; A = np.linspace(0, 2 * math.pi, n, endpoint=False); ring = lambda y, w, l, dz: [V3(math.copysign(abs(math.cos(a)) ** .8, math.cos(a)) * w, -72 + dz + math.copysign(abs(math.sin(a)) ** .8, math.sin(a)) * l, y) for a in A]
    H = [(D[5], 4.2, 6.4, 0), (24.5, 3.9, 6.0, -.4), (28.5, 3.4, 5.2, -1.2), (31.6, 3.0, 4.6, -2.0), (33.4, 2.8, 4.3, -2.5), (34.2, 2.4, 3.8, -2.7)]; b.grid(np.array([ring(*h) for h in H]), NAVY, closed_v=True, flip=True); b.poly(ring(34.15, 2.4, 3.8, -2.7), BLK_)
    if L < 2:
        [b.revolve([(.5, 33.9), (.5, 35.3), (.42, 35.3), (.42, 34.)], BLK_, 12, 'z', V3(x, z, 0)) for x in (-1.1, 1.1) for z in (-76.2, -73.2)]
        for s in (1, -1):
            for m, y0, h, ph in ((SEA, 26.2, 1.1, 0.), (SUN, 27.7, .7, .7), (WH, 25.1, .5, 1.6)):
                S = np.linspace(-1, 1, [22, 10][L]); wd = lambda y: np.interp(y, [q[0] for q in H], [q[1] for q in H]); lg = lambda y: np.interp(y, [q[0] for q in H], [q[2] for q in H]); dz = lambda y: np.interp(y, [q[0] for q in H], [q[3] for q in H]); G = []
                for k in (0, 1): G.append([V3(s * (wd(y) * (1 - abs(t * .9) ** 2.5) ** .4 + .05), -72 + dz(y) + t * .9 * lg(y), y) for t in S for y in (y0 + k * h * math.cos(t * 1.3) + .5 * math.sin(t * 2.6 + ph),)])
                b.grid(np.array(G), m, flip=s < 0)
    # stair houses
    for z0, z1 in ((-32, -26), (24, 30)):
        for F, w, door in ((Face(b, V3(9.8, z1, 0), (0, 1, 0), L), z1 - z0, 0), (Face(b, V3(5.4, z0, 0), (0, -1, 0), L), z1 - z0, 1), (Face(b, V3(5.4, z1, 0), (1, 0, 0), L), 4.4, 0), (Face(b, V3(9.8, z0, 0), (-1, 0, 0), L), 4.4, 0)):
            if door and L < 2: F.rect(0, D[5], .4, D[5] + 2.7, WH); F.rect(1.6, D[5], w, D[5] + 2.7, WH); F.rect(.4, D[5] + 2.1, 1.6, D[5] + 2.7, WH)
            else: F.rect(0, D[5], w, D[5] + 2.7, WH); L < 2 and F.glass(.6, D[5] + 1.0, w - .6, D[5] + 2.1, .02, GLT, 'liso', 2, 0, 3)
        b.box((7.6, -(z0 + z1) / 2, D[5] + 2.78), (4.8, z1 - z0 + .4, .16), WH, .04 if L == 0 else 0, 1)
    # bridge: slanted glass from wing to wing
    y0, y1 = D[5], ROOF6; front = [(-14.6, 47.), (-13.4, 52.), (-7., 57.2), (7., 57.2), (13.4, 52.), (14.6, 47.)]; back = [(14.6, 43.), (12.4, 43.), (12.4, 40.), (-12.4, 40.), (-12.4, 43.), (-14.6, 43.)]
    for (xa, za), (xb, zb) in zip(front[:-1], front[1:]):
        a, c = np.array(V3(xa, za, 0)), np.array(V3(xb, zb, 0)); ln = np.linalg.norm(c - a); F = Face(b, a, (c - a) / ln, L); F.rect(0, y0, ln, y0 + 1.05, WH); F.rect(0, y1 - .55, ln, y1, WH); m = max(1, round(ln / 1.6)); [F.glass(ln * i / m + .05, y0 + 1.05, ln * (i + 1) / m - .05, y1 - .55, .0, GLT, 'escritorio', 1, 0, 0) for i in range(m)]; L < 2 and [F.box(ln * i / m - .05, y0 + 1.05, ln * i / m + .05, y1 - .55, -.02, .05, WH) for i in range(m + 1)]
    for i, ((xa, za), (xb, zb)) in enumerate(zip([front[-1], *back], [*back, front[0]])):
        a, c = np.array(V3(xa, za, 0)), np.array(V3(xb, zb, 0)); ln = np.linalg.norm(c - a); F = Face(b, a, (c - a) / ln, L)
        if i == 3 and L < 2: F.rect(0, y0, 11.8, y1, WH); F.rect(13., y0, ln, y1, WH); F.rect(11.8, y0 + 2.1, 13., y1, WH); [F.glass(x, y0 + 1, x + 2.2, y0 + 2.2, .02, GLT, 'escritorio', 2, 0, 3) for x in (2, 5, 8, 14.5, 17.5, 20.5)]
        else: F.rect(0, y0, ln, y1, WH); ln > 3.5 and F.glass(.5, y0 + 1.05, ln - .5, y1 - .55, .02, GLT, 'escritorio', 2)
    O = [V3(x, z, 0) for x, z in front + back]; [b.poly([(x, y, h) for x, y, _ in O], m, flip=fl) for h, m, fl in ((y1, DECKG, True), (y1 + .24, WH, True))]; n = len(O); b.add([(x, y, h) for h in (y1 - .02, y1 + .24) for x, y, _ in O], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], WH)
    for s in (1, -1): b.poly([V3(x, z, y0 - .02) for x, z in ((s * 12.4, 43.), (s * 14.6, 43.), (s * 14.6, 47.), (s * 13.4, 52.), (s * 12.4, 52.8))], WH, flip=s > 0)
    # mast and domes
    if L < 2: b.box((0, -49, 25.6), (2.2, 3.0, 2.6), WH, .2 if L == 0 else 0, 2); b.tube([V3(0, 49, 26.6), V3(0, 48.2, 31.5)], [.42, .16], WH, 10); [b.box(V3(0, 48.6 + .1 * k, 28.4 + 1.5 * k), (5.2 - 1.5 * k, .16, .12), WH) for k in range(2)]; [b.box(V3(x, 49.3, y), (w, .22, .26), GREY, .04, 1) for x, y, w in ((0, 28.9, 3.4), (0, 30.4, 2.2))]; b.sphere(V3(0, 48.2, 31.7), .14, Mat('ff3b2f', .4, 0, 'lamp'), 6, 8)
    [b.sphere(V3(x, z, y), r, WH, [14, 8, 5][L], [20, 12, 8][L]) for x, z, y, r in ((-6.2, 45.5, 25.6, 1.35), (6.2, 45.5, 25.6, 1.35), (-9.8, 46.8, 25.2, .8))]; L < 2 and [b.revolve([(r * .7, y0_), (r * .5, y0_ + .9)], WH, 12, 'z', V3(x, z, 0)) for x, z, y0_, r in ((-6.2, 45.5, 24.4, 1.35), (6.2, 45.5, 24.4, 1.35), (-9.8, 46.8, 24.4, .8))]


def proa(b, L):
    """Mooring deck at the bow with the landing circle."""
    n = [22, 10, 4][L]; Z = np.linspace(58, 92.4, n); b.grid(np.array([[V3(-max(0, hb(z, 10.8) - .2), z, D[2]) for z in Z], [V3(max(0, hb(z, 10.8) - .2), z, D[2]) for z in Z]]), DECKG)
    if L < 2: # gates of the lifeboat deck, beside the block of cabins
        for s in (1, -1):
            b.box(V3(s * 11.12, 58.05, D[2] + .6), (1.62, .08, 1.14), WH, .01 if L == 0 else 0, 1); b.tube([V3(s * 10.32, 58.06, D[2] + 1.2), V3(s * 11.9, 58.06, D[2] + 1.2)], .03, STEEL_, 6 if L == 0 else 4)
            if L == 0: F = Face(b, V3(s * 11.12 - .7, 58.1, D[2] + .5), (1, 0, 0), L) if np.dot(np.cross((1., 0, 0), (0, 0, 1.)), V3(0, 1, 0)) > 0 else Face(b, V3(s * 11.12 + .7, 58.1, D[2] + .5), (-1, 0, 0), L); F.box(.02, 0, 1.38, .34, 0, .012, NAVY); text(b, 'SÓ TRIPULAÇÃO', .16, WHT, M4(np.c_[F.u, [0, 0, 1], F.n], F.p(.7, .17, .024)))
    c = V3(0, 69, D[2] + .015); k = [40, 20, 10][L]; ring = lambda r0, r1, m, dz=0: b.grid(np.array([[(c[0] + math.cos(a) * r, c[1] + math.sin(a) * r, c[2] + dz) for a in np.linspace(0, 2 * math.pi, k + 1)] for r in (r0, r1)]), m, flip=True); ring(0.001, 7.2, Mat('2f4f58', .9)); ring(6.4, 6.75, WHT, .012); [b.box((c[0] + x, c[1] + y, c[2] + .012), s, WHT) for x, y, s in ((-1.1, 0, (.5, 4, .006)), (1.1, 0, (.5, 4, .006)), (0, 0, (1.8, .5, .006)))]
    if L == 0:
        for s in (1, -1): b.revolve([(.0, .0), (.55, .0), (.55, .12), (.34, .18), (.30, .80), (.50, .92), (.50, 1.02), (.0, 1.04)], GREY, 16, 'z', V3(s * 2.6, 82.5, D[2])); b.box(V3(s * 2.6, 80.6, D[2] + .5), (1.5, 1.2, 1.), GREY, .1, 2); b.tube([V3(s * 2.6, 81.4, D[2] + .5), V3(s * 1.7, 86, D[2] + .25), V3(s * 1.2, 88.5, D[2] + .1)], .09, BLK_, 6)
        b.tube([V3(0, 91.2, D[2]), V3(0, 92.6, D[2] + 4.2)], .05, WH, 6)


def nome(b, L):
    if L > 1: return
    f = 'lilita-one-latin-400'
    for s in (1, -1):
        z = 47.; x = hb(z, 9.6); t = np.array(V3(s * hb(z + 9, 9.6), z + 9, 0)) - np.array(V3(s * hb(z - 9, 9.6), z - 9, 0)); t /= np.linalg.norm(t); u = -t if s > 0 else t; F, at = lado(b, s, L, HALF, -84, 58)
        text(b, 'Rainha do Atlântico', 1.05, NAVY, M4(np.c_[F.u, [0, 0, 1], F.n], F.p(at(-60), 5.1, .04)), f='barlow-condensed-latin-700')
        # on the bow, letter by letter along the curve of the plates
        W_ = 'RAINHA DO ATLÂNTICO'; q = 69.6; step = 1.02 # all of it on the high plates of the bow, above the anchor
        for i, c in enumerate(W_):
            if c == ' ': continue
            zc = q + (len(W_) / 2 - i) * step * (1 if s > 0 else -1); y = 9.65 + max(0., zc - 68.) * .05; e = .3; a, d = np.array(V3(s * hb(zc + e, y), zc + e, y)), np.array(V3(s * hb(zc - e, y), zc - e, y)); u = (d - a) if s > 0 else (a - d); u /= np.linalg.norm(u); up = np.array(V3(s * hb(zc, y + .5), zc, y + .5)) - np.array(V3(s * hb(zc, y - .5), zc, y - .5)); up /= np.linalg.norm(up); nn = np.cross(u, up); nn /= np.linalg.norm(nn); text(b, c, 1.0, NAVY, M4(np.c_[u, np.cross(nn, u), nn], (a + d) / 2 + nn * .05), res=1)
    F = Face(b, V3(12, -93.03, 0), (-1, 0, 0), L); text(b, 'Rainha do Atlântico', .85, NAVY, M4(np.c_[F.u, [0, 0, 1], F.n], F.p(12, 5.6, .03))); text(b, 'SÃO TELMO', .42, NAVY, M4(np.c_[F.u, [0, 0, 1], F.n], F.p(12, 4.5, .03)))


def prancha(b, L):
    """Gangway from the quay to the door of deck 1, with its canopy."""
    x0, x1, y0, y1 = 12.96, 16.1, D[0], 3.44; at = lambda t, z, h=0.: V3(x0 + (x1 - x0) * t, z, y0 + (y1 - y0) * t + h); n = [9, 4, 1][L]
    b.grid(np.array([[at(t, z) for t in np.linspace(0, 1, n + 1)] for z in (2.8, 5.2)]), DECKG); b.grid(np.array([[at(t, z, -.14) for t in (0, 1)] for z in (2.8, 5.2)]), NAVY, flip=True); [b.box((V3(*[(p + q) / 2 for p, q in zip(at(0, z, -.06), at(1, z, -.06))])), (3.24, .07, .20), NAVY, 0, 1, rot=mv(ry=math.degrees(math.atan2(y0 - y1, x1 - x0)))[:3, :3]) for z in (2.8, 5.2)]
    if L == 2: return
    [b.box(at((i + .5) / 9, 4., .012), (.05, 2.3, .022), WH2) for i in range(9)] if L == 0 else None
    for z in (2.82, 5.18): [b.tube([at(t, z), at(t, z, 1.02)], .022, STEEL_, 6 if L == 0 else 4) for t in (.04, .35, .66, .97)]; [b.tube([at(.02, z, h), at(.99, z, h)], r, STEEL_, 7 if L == 0 else 4) for h, r in ((1.02, .026), (.55, .014))]
    k = [10, 5][L]; A = np.linspace(0, math.pi, k + 1); b.grid(np.array([[V3(x, 4. - 1.42 * math.cos(a), y0 + 2.25 + .42 * math.sin(a)) for a in A] for x in (12.98, 14.6)]), SEA); b.grid(np.array([[V3(x, 4. - 1.40 * math.cos(a), y0 + 2.24 + .41 * math.sin(a)) for a in A] for x in (12.98, 14.6)]), WH, flip=True); [b.tube([V3(14.55, z, y1 + .45), V3(14.55, z, y0 + 2.26)], .03, WH, 6) for z in (2.6, 5.4)]


def navio(L):
    P, b = new(28, 188, 36); casco(b, L); janelas_casco(b, L); passeio(b, L); cabines(b, L); lido(b, L); topo(b, L); proa(b, L); nome(b, L); prancha(b, L); P.solid(0, 0, -4, 26, 150, 21.4); return P


NAVIO = dict(navio=navio)
if __name__ == '__main__': run(NAVIO)
