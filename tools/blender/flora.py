"""Vegetation and rocks. Foliage is made of leaf cards that read the atlas from leaves.py (uv travels in _PBR.xy)."""
from arch import *
import sys, os

BARK = Mat('6e5a45', .95, 0, 'trunk'); BARKD = Mat('4a3c30', .95, 0, 'trunk'); BARKL = Mat('8d8272', .95, 0, 'trunk'); COCO = Mat('6b7a32', .6)
TILES = dict(broad=(0, 0), frond=(.5, 0), bloom=(0, .5), grass=(.5, .5))


class Cards:
    def __init__(s, seed=1): s.P, s.N, s.C, s.Q, s.I = [], [], [], [], []; s.n = 0; s.rg = R(seed)

    def strip(s, L, Rr, NL, NR, tile, col, ao, sway, u=(0, 1)):
        """A ribbon of quads: rows of left/right points running from base (v=1) to tip (v=0)."""
        k = len(L); tx, ty = TILES[tile]; v = np.linspace(1, 0, k); e = .006; P = np.empty((k * 2, 3)); N = np.empty((k * 2, 3)); P[::2] = L; P[1::2] = Rr; N[::2] = NL; N[1::2] = NR
        uv = np.empty((k * 2, 2)); q = lambda a: e + a * (.5 - 2 * e); uv[::2, 0] = tx + q(u[0]); uv[1::2, 0] = tx + q(u[1]); uv[::2, 1] = uv[1::2, 1] = ty + q(v)
        C = np.empty((k * 2, 4)); C[:, :3] = col; C[:, 3] = np.repeat(np.broadcast_to(ao, (k,)), 2); Q = np.empty((k * 2, 4)); Q[:, :2] = uv; Q[:, 2] = KIND['leaf'] / 255; Q[:, 3] = np.repeat(np.broadcast_to(sway, (k,)), 2)
        for i in range(k - 1): o = s.n + i * 2; s.I += [o, o + 1, o + 3, o, o + 3, o + 2]
        s.P.append(P); s.N.append(N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9)); s.C.append(C); s.Q.append(Q); s.n += k * 2

    def card(s, c, x, y, n, tile, col, ao, sway): c, x, y, n = [np.asarray(a, float) for a in (c, x, y, n)]; s.strip([c - x - y, c - x + y], [c + x - y, c + x + y], [n - x * .35 / np.linalg.norm(x)] * 2, [n + x * .35 / np.linalg.norm(x)] * 2, tile, col, ao, sway)

    def blob(s, c, r, n, size, col, centre, Rmax, tile='broad', var=.10, sway=.5, col2=None, p2=0.):
        """Leaf clump: cards on an ellipsoid shell, shaded as one soft volume."""
        c, r = np.asarray(c, float), np.broadcast_to(np.asarray(r, float), (3,)); g = math.pi * (3 - math.sqrt(5)); col = np.array(col); o = s.rg.random() * 6
        for i in range(n):
            z = 1 - 2 * (i + .5) / n; q = math.sqrt(1 - z * z); d = np.array((math.cos(g * i + o) * q, math.sin(g * i + o) * q, z)); p = c + d * r * s.rg.uniform(.72, 1.0); nn = d * .55 + (p - centre) / Rmax * .6 + (0, 0, .25); f = d + s.rg.normal(0, .45, 3); f /= np.linalg.norm(f)
            x = np.cross(f, s.rg.normal(0, 1, 3)); x /= np.linalg.norm(x); y = np.cross(f, x); sz = size * s.rg.uniform(.75, 1.2); rel = np.linalg.norm((p - centre) / Rmax); ao = np.clip(.38 + .55 * rel ** 1.3 + .16 * d[2], .3, 1.); t = tile; cc = col
            if col2 is not None and s.rg.random() < p2: t = 'bloom'; cc = np.array(col2)
            s.card(p, x * sz, y * sz, nn, t, np.clip(cc * s.rg.uniform(1 - var, 1 + var) + s.rg.normal(0, .015, 3), 0, 1), ao, sway)

    def baked(s): return Baked(np.concatenate(s.P), np.concatenate(s.N), np.concatenate(s.C), np.concatenate(s.Q), np.array(s.I, np.uint32))


def palm(L, h=8.5, lean=1.6, seed=1, n=21, fl=4.1, fat=.17, col=('5f8a3a', '86a048'), imperial=False, coco=True, droop=1.):
    P = Prefab(2 * fl, 2 * fl, h + 1.5, seed=seed); b, rg = P.b, P.rg; C = Cards(seed); k = [15, 6, 3][L]; t = np.linspace(0, 1, k); a0 = rg.random() * 6
    px, py = lean * t ** 1.7 * math.cos(a0), lean * t ** 1.7 * math.sin(a0); path = np.c_[px, py, -.4 + (h + .4) * t]; rad = fat * (1.0 - .38 * t + .9 * np.exp(-t * 14)); 
    if imperial: rad = fat * (1.25 + .35 * np.sin(np.clip(t * 1.6, 0, 1) * math.pi) - .55 * t)
    if L == 0: rad = rad * (1 + .07 * (np.arange(k) % 2))
    b.tube(path, rad, BARKL if imperial else BARK, [9, 5, 3][L], caps=False); top = path[-1]
    if imperial: b.tube([top, top + (0, 0, 1.0), top + (0, 0, 1.5)], [fat * .72, fat * .66, .05], Mat('6d8f3c', .6), [8, 5, 3][L], caps=False); top = top + (0, 0, 1.35)
    if coco and L == 0:
        for i in range(6): a = i * 1.05 + .3; b.sphere(top + (math.cos(a) * .27, math.sin(a) * .27, -.22 - .08 * (i % 2)), (.14, .14, .17), COCO, 6, 7)
    N = [n, int(n * .75), 8][L]; m = [6, 4, 3][L]; c1, c2 = np.array(hexc(col[0])), np.array(hexc(col[1]))
    for i in range(N):
        el = 1.20 - 1.40 * ((i * .7549) % 1) ** 1.05; az = i * 2.399 + rg.uniform(-.15, .15); l = fl * rg.uniform(.88, 1.08); s = np.linspace(0, 1, m); dirh = np.array((math.cos(az), math.sin(az), 0)); side = np.array((-math.sin(az), math.cos(az), 0)); pts = [top.copy()]; e = el
        for j in range(1, m): e = el - (1.25 * droop) * (s[j]) ** 1.25; pts.append(pts[-1] + (dirh * math.cos(e) + np.array((0, 0, math.sin(e)))) * l / (m - 1))
        pts = np.array(pts); w = fl * .21 * [1, 1.05, 1.35][L]; T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; up = np.cross(np.broadcast_to(side, T.shape), T) * -1; up *= np.sign(up[:, 2:3] + 1e-6) if L else 1; up = np.where(up[:, 2:3] < -.98, -up, up); fold = [.42, .30, .0][L]
        cc = c1 + (c2 - c1) * rg.random() * (1 if el > 0 else .5) + rg.normal(0, .015, 3); cc = np.clip(cc * (1.05 if el > .3 else .88), 0, 1) if el > -.12 or not coco else np.array(hexc('9c8a50')); ao = np.clip(.45 + .6 * s, 0, 1) * (1 if el > .1 else .86); sw = .15 + .85 * s ** 1.5; g = (0, 0, .35)
        if L < 1: C.strip(pts - side * w - up * w * fold, pts, up - side * .35 + g, up + g, 'frond', cc, ao, sw, (0, .5)); C.strip(pts, pts + side * w - up * w * fold, up + g, up + side * .35 + g, 'frond', cc, ao, sw, (.5, 1))
        else: C.strip(pts - side * w * .94, pts + side * w * .94, up - side * .3 + g, up + side * .3 + g, 'frond', cc, ao, sw)
    P.cards = C.baked(); P.solid(path[len(path) // 3][0], path[len(path) // 3][1], 0, fat * 2.1, fat * 2.1, h * .8); return P


def branch(b, p, d, l, r, depth, rg, L, tips, mat, spread=.75, up=.25):
    p, d = np.asarray(p, float), np.asarray(d, float) / np.linalg.norm(d); k = [5, 3, 2][L]; pts = [p]; q = d.copy()
    for i in range(k - 1): q = q + rg.normal(0, .10, 3) + (0, 0, up * .10); q /= np.linalg.norm(q); pts.append(pts[-1] + q * l / (k - 1))
    b.tube(pts, np.linspace(r, r * .62, k), mat, [7, 5, 3][L] if depth > 1 else [5, 3, 3][L], caps=False)
    if depth == 0: tips.append(pts[-1]); return
    m = 3 if depth > 1 else 2; o = rg.random() * 6
    for i in range(m):
        a = o + i * 2 * math.pi / m + rg.normal(0, .3); x = np.cross(q, (0, 0, 1.) if abs(q[2]) < .9 else (1., 0, 0)); x /= np.linalg.norm(x); y = np.cross(q, x); e = q + (x * math.cos(a) + y * math.sin(a)) * spread + (0, 0, up * .4); branch(b, pts[-1], e, l * rg.uniform(.66, .84), r * .60, depth - 1, rg, L, tips, mat, spread, up)


def tree(L, h=2.6, r=.24, l=2.0, depth=2, blob=1.6, cards=11, size=.95, col='527a35', col2=None, p2=0., seed=1, spread=.8, up=.25, flat=.75, mat=BARK, big=None, buttress=0):
    P = Prefab(9, 9, 8, seed=seed); b, rg = P.b, P.rg; C = Cards(seed + 5); tips = []; b.tube([(0, 0, -.4), (0, 0, .1), (.04, .02, h * .5), (0, .05, h)], [r * 1.9, r * 1.3, r, r * .92], mat, [9, 5, 4][L], caps=False)
    if buttress and L < 2: [b.tube([(math.cos(a) * r * 3.4, math.sin(a) * r * 3.4, -.1), (math.cos(a) * r * 1.5, math.sin(a) * r * 1.5, .5), (math.cos(a) * r * .5, math.sin(a) * r * .5, 1.5)], [r * .3, r * .5, r * .4], mat, 5, caps=False) for a in np.arange(buttress) * 6.283 / buttress]
    o = rg.random() * 6
    for i in range(3 + (depth > 1)): a = o + i * 2 * math.pi / (3 + (depth > 1)); branch(b, (0, .05, h), (math.cos(a) * spread, math.sin(a) * spread, .85), l, r * .66, depth - 1, rg, L, tips, mat, spread, up)
    T = np.array(tips); cen = T.mean(0) - (0, 0, .4); Rm = np.abs(T - cen).max(0) + blob * np.array((1, 1, flat)); c = np.array(hexc(col)); c2 = np.array(hexc(col2)) if col2 else None
    if L == 2:
        for i in range(big or 11): d = rg.normal(0, 1, 3); d[2] = abs(d[2]) * .8 - .15; d /= np.linalg.norm(d); C.blob(cen + d * Rm * .55, Rm * .12, 1, float(np.mean(Rm)) * .62, c, cen, Rm, sway=.4, col2=c2, p2=p2)
    else:
        for t in T: C.blob(t, blob * np.array((1, 1, flat)), cards if L == 0 else max(4, int(cards * .42)), size * (1 if L == 0 else 1.5), c * rg.uniform(.9, 1.1), cen, Rm, sway=.45, col2=c2, p2=p2)
    P.cards = C.baked(); P.w = P.d = float(Rm[0] + Rm[1]); P.h = float(cen[2] + Rm[2]); P.solid(0, 0, 0, r * 2.2, r * 2.2, h); return P


def araucaria(L, h=15, seed=1):
    """Candelabra pine of the southern highlands."""
    P = Prefab(9, 9, h + 1, seed=seed); b, rg = P.b, P.rg; C = Cards(seed); b.tube([(0, 0, -.5), (0, 0, h * .5), (.1, 0, h)], [.42, .30, .16], BARKD, [8, 5, 3][L], caps=False); tiers = [(h * .80, 4.3, 9), (h * .88, 3.6, 8), (h * .95, 2.7, 7), (h * 1.0, 1.4, 5)]; c = np.array(hexc('33552f'))
    for z, r, n in tiers:
        for i in range(n if L < 2 else 4):
            a = i * 2 * math.pi / (n if L < 2 else 4) + z; d = np.array((math.cos(a), math.sin(a), 0)); e = d * r * rg.uniform(.85, 1.1); tip = np.array((0, 0, z)) + e + (0, 0, r * .30)
            if L < 2: b.tube([(0, 0, z), np.array((0, 0, z - .12)) + e * .55, tip], [.09, .07, .04], BARKD, 4 if L == 0 else 3, caps=False)
            cen = np.array((0, 0, h * .9)); C.blob(tip, (.75, .75, .42) if L < 2 else (.9, .9, .5), [7, 3, 1][L], [.62, .9, 1.7][L], c * rg.uniform(.85, 1.15), cen, np.array((5, 5, 3.)), sway=.25)
            if L == 0: C.blob(np.array((0, 0, z)) + e * .62 + (0, 0, r * .05), (.4, .4, .2), 3, .5, c * .9, cen, np.array((5, 5, 3.)), sway=.2)
    P.cards = C.baked(); P.solid(0, 0, 0, .8, .8, h * .8); return P


def bush(L, r=(.9, .8, .7), n=22, size=.55, col='4f7a36', col2=None, p2=0., seed=1):
    P = Prefab(2, 2, 1.4, seed=seed); C = Cards(seed); r = np.array(r); cen = np.array((0, 0, r[2] * .55)); C.blob(cen, r, [n, n // 2, 5][L], size * [1, 1.35, 1.9][L], hexc(col), cen - (0, 0, .2), r * 1.15, sway=.35, col2=hexc(col2) if col2 else None, p2=p2); P.cards = C.baked(); return P


def tuft(L, h=.75, n=5, col='8a9a4a', seed=1, r=.35):
    P = Prefab(1, 1, h, seed=seed); C = Cards(seed); rg = P.rg
    if L < 2:
        for i in range(n if L == 0 else 2): a = i * 2.4 + rg.random(); d = np.array((math.cos(a), math.sin(a), 0)); q = np.array((rg.uniform(-r, r), rg.uniform(-r, r), 0)); w = h * .62; hh = h * rg.uniform(.8, 1.15); up = np.array((0, 0, 1.)); C.strip([q - d * w - up * .04, q - d * w + up * hh], [q + d * w - up * .04, q + d * w + up * hh], [up] * 2, [up] * 2, 'grass', np.clip(np.array(hexc(col)) * rg.uniform(.85, 1.15), 0, 1), [.55, 1], [0, 1])
        P.cards = C.baked()
    return P


def banana(L, seed=1):
    P = palm(L, 2.3, .2, seed, 11, 2.3, .12, ('6b9a3a', '93b34d'), False, False, .8); return P


def mangue(L, seed=1):
    """Mangrove: arching prop roots over the mud."""
    P = tree(L, 1.9, .13, 1.2, 2, 1.0, 10, .62, '4a6b36', None, 0, seed, .8, .3, .7, BARKD); b, rg = P.b, P.rg
    for i in range([11, 6, 4][L]): a = i * 2.399; rr = rg.uniform(.7, 1.4); z = rg.uniform(.7, 1.5); d = np.array((math.cos(a), math.sin(a), 0)); b.tube([d * .06 + (0, 0, z), d * rr * .5 + (0, 0, z * .92), d * rr * .86 + (0, 0, z * .35), d * rr + (0, 0, -1.4)], [.05, .045, .04, .035], BARKD, [5, 3, 3][L], caps=False)
    return P


def block(rg, s, seed, cuts=15, bevel=.07, seg=2, sub=0):
    """One weathered stone: a solid cut by joint planes (mostly bedding and two upright families), edges worn round, faces slightly uneven."""
    import bmesh
    from scipy.spatial import HalfspaceIntersection, ConvexHull
    a = rg.uniform(0, math.pi); H = []
    for i in range(cuts):
        k = i % 5
        if k < 2: t = a + (i // 5) * math.pi + rg.normal(0, .28) + (0 if k == 0 else math.pi * .5) + (math.pi if rg.random() < .5 else 0); n = np.array((math.cos(t), math.sin(t), rg.normal(.12, .2)))
        elif k == 2: n = np.array((rg.normal(0, .22), rg.normal(0, .22), 1.))
        else: n = rg.normal(0, 1, 3); n[2] = abs(n[2]) * .9 + .1
        n /= np.linalg.norm(n); H.append([*n, -rg.uniform(.70, .98)])
    for t in range(6): b = t * math.pi / 3 + a; n = np.array((math.cos(b), math.sin(b), 0.)); H.append([*n, -1.0])
    H += [[0, 0, 1, -.95], [0, 0, -1, -.6]]; pts = HalfspaceIntersection(np.array(H), np.zeros(3)).intersections; pts = np.unique(np.round(pts, 4), axis=0); hull = ConvexHull(pts)
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in pts]; cen = pts.mean(0)
    for tri in hull.simplices:
        p = pts[tri]; q = tri if np.dot(np.cross(p[1] - p[0], p[2] - p[0]), p.mean(0) - cen) > 0 else tri[::-1]; bm.faces.new([vs[v] for v in q])
    bmesh.ops.dissolve_limit(bm, angle_limit=.09, verts=bm.verts[:], edges=bm.edges[:]); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.035)
    if seg: bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=bevel, offset_type='OFFSET', segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    if sub:
        bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .34], cuts=1, use_grid_fill=False); bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.ensure_lookup_table(); V = np.array([v.co[:] for v in bm.verts]); F = [[v.index for v in f.verts] for f in bm.faces]; bm.free()
    if sub: V = V * (1 + .034 * (np.sin(V[:, 0] * 7 + seed) * np.sin(V[:, 1] * 6 + 1.3) + .6 * np.sin(V[:, 2] * 11 + seed * 2)))[:, None]
    return V * np.array(s), F


def rock(L, s=(1.4, 1.1, .9), seed=1, col='8b857a', more=0):
    """Weathered boulder, with `more` smaller broken pieces leaning on it."""
    P = Prefab(s[0] * 2, s[1] * 2, s[2] * 1.4, seed=seed); m = Mat(col, .95, 0, 'generic', .3); c = np.array(s)
    for i in range(1 + more):
        rg = R(seed * 31 + i * 7); V, F = block(rg, c * (1 if i == 0 else rg.uniform(.34, .52)), seed + i, 15 if i == 0 else 10, [.15, .13, 0][L] if i == 0 else [.13, .1, 0][L], [2 if i or s[0] < 2 else 3, 1, 0][L], L == 0 and i == 0 and s[0] > 1.2)
        o = np.array((0, 0, s[2] * .32))
        if i: t = rg.uniform(0, 6.28); r = rg.uniform(-.35, .35); k = np.array((math.cos(t) * s[0] * .92, math.sin(t) * s[1] * .92, s[2] * .12)); x, y = V[:, 0].copy(), V[:, 2].copy(); V[:, 0] = x * math.cos(r) - y * math.sin(r); V[:, 2] = x * math.sin(r) + y * math.cos(r); o = k
        P.b.add(V + o, F, [m] * len(F))
    P.solid(0, 0, -s[2] * .5, s[0] * 1.6, s[1] * 1.6, s[2] * 1.6); P.x['air'] = 0; return P

REG = dict(
    coq_a=lambda L: palm(L, 9.0, 1.5, 1), coq_b=lambda L: palm(L, 7.2, 2.7, 2), coq_c=lambda L: palm(L, 11.0, .8, 4, 23), palm_a=lambda L: palm(L, 13.5, 0., 3, 19, 3.8, .27, ('557f38', '789a48'), True, False), palm_b=lambda L: palm(L, 3.0, .25, 5, 18, 2.4, .13, ('5b8a42', '8aa650'), False, False, .9), banana=banana,
    arv_a=lambda L: tree(L, 2.7, .26, 2.0, 2, 1.55, 11, .92, '55803a', None, 0, 1, .95, .15, .62), arv_b=lambda L: tree(L, 2.4, .24, 2.3, 2, 1.65, 11, .95, '5f8a3e', 'd8432a', .62, 2, 1.15, .05, .45), arv_c=lambda L: tree(L, 3.1, .20, 1.7, 2, 1.35, 10, .85, 'e0b020', 'f3c51f', .80, 3, .75, .35, .8, BARKL), arv_d=lambda L: tree(L, 3.0, .42, 2.6, 2, 2.1, 14, 1.15, '46702f', None, 0, 4, 1.0, .12, .6, BARKL, 13, 6), arv_e=lambda L: tree(L, 3.4, .20, 1.7, 2, 1.4, 10, .85, '4b7534', None, 0, 6, .7, .45, .95), arv_f=lambda L: tree(L, 2.2, .18, 1.5, 2, 1.25, 9, .8, '6a8f45', 'b86fc4', .6, 7, .85, .3, .75),
    arauc=araucaria, mangue=mangue, mato_a=lambda L: bush(L), mato_b=lambda L: bush(L, (1.3, 1.1, .95), 30, .62, '42692f', None, 0, 2), flor_a=lambda L: bush(L, (.75, .7, .6), 20, .45, '55803a', 'e0568a', .45, 3), flor_b=lambda L: bush(L, (.75, .7, .6), 20, .45, '5c8a3f', 'f2a83a', .45, 4), capim=lambda L: tuft(L), capim_b=lambda L: tuft(L, 1.1, 6, '6f8f3f', 2), restinga=lambda L: tuft(L, .5, 5, 'a8a860', 3, .5),
    ped_a=lambda L: rock(L, more=1), ped_b=lambda L: rock(L, (2.6, 2.0, 1.7), 2, '8d8474', 2), ped_c=lambda L: rock(L, (.8, .6, .45), 3, '948d80'), ped_d=lambda L: rock(L, (5.0, 3.8, 3.6), 5, '857d70', 3))

if __name__ == '__main__': run(REG)
