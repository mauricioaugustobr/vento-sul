"""Plants of the other biomes: twisted trees of the cerrado, fan palms, cacti of the caatinga, giants of the rainforest, water lilies. Every city takes the ones that grow there into its own group."""
from flora import *

CORTICA = Mat('5d4b3b', .97, 0, 'trunk'); CINZA = Mat('8f8a80', .95, 0, 'trunk'); CLARA = Mat('b3aa9a', .95, 0, 'trunk'); CACTO = Mat('4f7343', .85); CACTO2 = Mat('6d8f57', .85); TALO = Mat('7f9a4a', .7); PALHA_ = Mat('9a8356', .95)


def corta(p, L): return p[[slice(None), slice(0, None, 2), slice(0, None, 4)][L]]


def torta(L, seed=1, h=2.1, l=1.5, r=.19, copa=.75, cards=12, size=.62, col='5f6c39', col2=None, p2=0., mat=CORTICA, torce=.5, sobe=.12, nivel=2, flat=.75, nu=False):
    """Crooked tree of the savanna: every branch changes its mind three times; leaves only in tufts at the ends."""
    P = Prefab(6, 6, 5, seed=seed); b, rg = P.b, P.rg; C = Cards(seed + 3); tips = []
    def galho(p, d, l, r, n):
        pts = [np.array(p, float)]; q = np.array(d, float) / np.linalg.norm(d)
        for i in range(4): a = rg.normal(0, torce, 3); a[2] = a[2] * .5 + sobe; q = q + a; q /= np.linalg.norm(q); pts.append(pts[-1] + q * l / 4)
        pts = np.array(pts); b.tube(corta(pts, L), corta(np.linspace(r, r * .62, 5), L), mat, [7, 5, 3][L] if n else [5, 3, 3][L], caps=False); m = 2 + int(rg.random() < .55); o = rg.random() * 6
        if n == 0: tips.append(pts[-1]); return
        for i in range(m): a = o + i * 6.283 / m + rg.normal(0, .35); galho(pts[-1], (math.cos(a), math.sin(a), rg.uniform(.15, .75)), l * rg.uniform(.62, .92), r * .60, n - 1)
    a = rg.random() * 6; b.tube([(0, 0, -.35), (0, 0, .12)], [r * 1.7, r * 1.15], mat, [7, 5, 3][L], caps=False); galho((0, 0, .1), (.35 * math.cos(a), .35 * math.sin(a), 1), h, r, nivel)
    T = np.array(tips); cen = T.mean(0) - (0, 0, .35); Rm = np.abs(T - cen).max(0) + copa; c = np.array(hexc(col)); c2 = np.array(hexc(col2)) if col2 else None; cr = np.random.default_rng(seed + 9)
    for i, t in enumerate(T):
        k = cr.uniform(.86, 1.14)
        if not nu or i % 3 == 0: C.blob(t + (0, 0, .1), np.array((copa, copa, copa * flat)) * (1 if not nu else .6), [cards, max(4, int(cards * .45)), 1][L] if not nu else [4, 2, 1][L], size * [1, 1.5, 2.6][L] * (1 if not nu else .7), c * k, cen, Rm, sway=.3, col2=c2, p2=p2)
    if C.P: P.cards = C.baked()
    P.w = P.d = float(Rm[0] + Rm[1]); P.h = float(cen[2] + Rm[2]); P.solid(0, 0, 0, r * 2.2, r * 2.2, h); return P


def leque(L, h=14., r=.2, n=22, folha=1.2, talo=1.5, col=('55813f', '86a35a'), seed=1, saia=0, lean=.5, mat=CINZA, cachos=True):
    """Fan palm: round leaves at the end of long stalks (buriti, carnauba, caranda). `saia`: spiral of old leaf stubs on the lower trunk."""
    P = Prefab(2 * (talo + folha), 2 * (talo + folha), h + talo + folha * .5, seed=seed); b, rg = P.b, P.rg; C = Cards(seed); k = [9, 5, 3][L]; t = np.linspace(0, 1, k); a0 = 1.3 * seed; path = np.c_[lean * t ** 1.7 * math.cos(a0), lean * t ** 1.7 * math.sin(a0), -.4 + (h + .4) * t]; b.tube(path, r * (1.12 - .28 * t + .55 * np.exp(-t * 14)), mat, [9, 6, 3][L], caps=False); top = path[-1]; c1, c2 = np.array(hexc(col[0])), np.array(hexc(col[1])); zs = (0, 0, 1.)
    if saia and L == 0:
        for i in range(int(h * saia * 3.2)): z = .5 + i * .31; a = i * 2.4; q = z / h; x0, y0 = lean * q ** 1.7 * math.cos(a0), lean * q ** 1.7 * math.sin(a0); d = np.array((math.cos(a), math.sin(a), 0)); b.tube([d * r * .85 + (x0, y0, z), d * (r + .16) + (x0, y0, z + .16)], [.055, .035], PALHA_, 4)
    N = [n, int(n * .7), 9][L]
    for i in range(N):
        u = (i * .7549) % 1; el = 1.42 - 1.95 * u; az = i * 2.399 + rg.uniform(-.15, .15); D = np.array((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el))); S = np.array((-math.sin(az), math.cos(az), 0)); up = np.cross(D, S); up *= 1 if up[2] > 0 else -1; tl = talo * rg.uniform(.85, 1.12); e = top + D * tl - np.array(zs) * .16 * tl * math.cos(el); velha = u > .9
        if L < 2: b.tube([top, top + D * tl * .55, e], [.035, .026, .018], TALO if not velha else PALHA_, 4 if L == 0 else 3, caps=False)
        m = [7, 5, 2][L]; cc = np.clip((c1 + (c2 - c1) * rg.random() if not velha else np.array(hexc('a08a55'))) + rg.normal(0, .015, 3), 0, 1); ao = np.clip(.62 + .5 * (1 - u), 0, 1)
        for j in range(m):
            g = (j / (m - 1) - .5) * [2.7, 2.6, 1.4][L]; d = D * math.cos(g) + S * math.sin(g); s = -D * math.sin(g) + S * math.cos(g); f = folha * rg.uniform(.9, 1.08); w = f * [.27, .36, .62][L]; q = [e, e + d * f * .55 + up * .07 * f, e + d * f - np.array(zs) * f * .24] if L < 2 else [e, e + d * f - np.array(zs) * f * .1]; q = np.array(q); nn = np.broadcast_to(up + np.array((0, 0, .4)) + d * .25, q.shape); C.strip(q - s * w, q + s * w, nn - s * .3, nn + s * .3, 'frond', cc * rg.uniform(.93, 1.05), np.linspace(ao * .75, ao, len(q)), np.linspace(.2, .8, len(q)))
    if cachos and L == 0:
        for i in range(3): a = i * 2.1 + .7; d = np.array((math.cos(a), math.sin(a), 0)); b.tube([top - (0, 0, .1), top + d * .7 + (0, 0, -.35), top + d * .95 + (0, 0, -1.5)], [.03, .025, .015], PALHA_, 4); [b.sphere(top + d * (.72 + .22 * rg.random()) + (rg.normal(0, .07), rg.normal(0, .07), -.5 - q * .14), (.075, .075, .085), Mat('8a3f22', .5), 4, 6) for q in range(7)]
    P.cards = C.baked(); q = path[k // 3]; P.solid(q[0], q[1], 0, r * 2.3, r * 2.3, h * .8); return P


def touceira(L, hs=(8.5, 7.2, 9.4, 6.0), fat=.075, fl=2.3, n=9, seed=1, col=('4f8038', '7fa24a'), fruto='2e1d33'):
    """Clump of slender palms (acai): green crown shaft, arching feathers, dark bunches."""
    P = Prefab(3.4, 3.4, max(hs) + 1.5, seed=seed); b, rg = P.b, P.rg; C = Cards(seed); c1, c2 = np.array(hexc(col[0])), np.array(hexc(col[1]))
    for q, h in enumerate(hs if L < 2 else hs[:3]):
        a = q * 2.1 + .4; B = np.array((math.cos(a), math.sin(a), 0)) * .32; O = np.array((math.cos(a), math.sin(a), 0)) * rg.uniform(.6, 1.3); k = [7, 4, 2][L]; t = np.linspace(0, 1, k)[:, None]; path = B + O * t ** 1.8 + np.array((0, 0, 1.)) * (-.3 + (h + .3) * t); b.tube(path, fat * (1.25 - .35 * t[:, 0]), CINZA, [6, 4, 3][L], caps=False); top = path[-1]; b.tube([top, top + (0, 0, .85)], [fat * .95, fat * .7], Mat('7c9a3f', .55), [6, 4, 3][L], caps=False); top = top + (0, 0, .8); m = [5, 3, 3][L]
        if L == 0: [b.tube([top - (0, 0, .95), top + (math.cos(e + f) * .3, math.sin(e + f) * .3, -.98), top + (math.cos(e + f) * (.42 + .05 * k), math.sin(e + f) * (.42 + .05 * k), -1.15 - .1 * k), top + (math.cos(e + f) * (.44 + .05 * k), math.sin(e + f) * (.44 + .05 * k), -1.62 - .06 * k)], [.012, .02, .032, .024], Mat(fruto, .6), 4) for e in (a, a + 2.6) for k, f in enumerate((-.5, -.3, -.1, .1, .3, .5))]
        for i in range([n, n - 2, 6][L]):
            el = 1.15 - 1.05 * ((i * .7549) % 1); az = i * 2.399 + q; l = fl * rg.uniform(.88, 1.08); s = np.linspace(0, 1, m); dh = np.array((math.cos(az), math.sin(az), 0)); side = np.array((-math.sin(az), math.cos(az), 0)); pts = [top.copy()]
            for j in range(1, m): e = el - 1.35 * s[j] ** 1.2; pts.append(pts[-1] + (dh * math.cos(e) + np.array((0, 0, math.sin(e)))) * l / (m - 1))
            pts = np.array(pts); w = fl * .2 * [1, 1.1, 1.5][L]; up = np.broadcast_to(np.array((0, 0, 1.)) + dh * .3, pts.shape); C.strip(pts - side * w, pts + side * w, up - side * .35, up + side * .35, 'frond', np.clip(c1 + (c2 - c1) * rg.random() + rg.normal(0, .015, 3), 0, 1), np.clip(.5 + .55 * s, 0, 1), .15 + .85 * s ** 1.5)
    P.cards = C.baked(); P.solid(0, 0, 0, 1., 1., 5); return P


def gomo(b, path, r, mat, n=7, L=0, ponta=True):
    """Ribbed cactus column along a path, with a domed tip."""
    p = np.asarray(path, float); T = np.gradient(p, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; m = n * 2 if L == 0 else n; k = len(p); ref = np.array((1., 0, 0)) if abs(T[0][0]) < .8 else np.array((0, 1., 0)); G = []; rr = np.broadcast_to(np.asarray(r, float), (k,)).copy()
    for i in range(k):
        x = ref - T[i] * np.dot(ref, T[i]); x /= np.linalg.norm(x); y = np.cross(T[i], x); ref = x; a = np.arange(m) * 2 * math.pi / m; q = rr[i] * (np.where(np.arange(m) % 2 == 0, 1.0, .74) if L == 0 else np.full(m, .9)); G.append(p[i] + x * (np.cos(a) * q)[:, None] + y * (np.sin(a) * q)[:, None])
    if ponta: G.append(p[-1] + T[-1] * rr[-1] * .55 + (G[-1] - p[-1]) * .62); G.append(p[-1] + T[-1] * rr[-1] * .85 + (G[-2] - p[-1]) * .04)
    b.grid(np.array(G), mat, closed_v=True)


def cacto(L, seed=1, h=4.4, bracos=6, r=.15):
    """Mandacaru: a short trunk and a candelabrum of ribbed columns, white flowers at the tips."""
    P = Prefab(2.6, 2.6, h + .3, seed=seed); b, rg = P.b, P.rg; z0 = h * .32; gomo(b, [(0, 0, -.3), (.02, 0, z0 * .6), (0, .02, z0), (.03, 0, h * .7), (0, 0, h)] if L < 2 else [(0, 0, -.3), (0, 0, h)], [r * 1.35, r * 1.2, r * 1.1, r, r * .85] if L < 2 else [r * 1.2, r * .85], CACTO, 6, L); pontas = [(0, 0, h)]
    for i in range(bracos if L < 2 else 3):
        a = i * 2.399 + rg.uniform(-.3, .3); d = np.array((math.cos(a), math.sin(a), 0)); z = z0 * rg.uniform(.85, 1.7); f = rg.uniform(.42, .85); t = h * rg.uniform(.62, .98); Q = [d * .05 + (0, 0, z), d * f * .7 + (0, 0, z + .1), d * f + (0, 0, z + .42), d * f * 1.05 + (0, 0, t)]; gomo(b, Q if L < 2 else [Q[0], Q[2], Q[3]], [r * .8, r * .9, r * .95, r * .75] if L < 2 else [r * .8, r * .9, r * .75], CACTO if i % 3 else CACTO2, 6, L); pontas.append(Q[3])
    if L == 0:
        for i, p in enumerate(pontas):
            if i % 2 == 0: p = np.array(p) + (0, 0, r * .7); [b.add([p, p + (math.cos(a) * .10 - math.sin(a) * .035, math.sin(a) * .10 + math.cos(a) * .035, .11), p + (math.cos(a) * .16, math.sin(a) * .16, .13), p + (math.cos(a) * .10 + math.sin(a) * .035, math.sin(a) * .10 - math.cos(a) * .035, .11)], [(0, 3, 2, 1), (0, 1, 2, 3)], Mat('f6f0e0', .7)) for a in np.arange(7) * .8976]
    P.solid(0, 0, 0, .7, .7, h * .7); return P


def xique(L, seed=1, n=9):
    """Low creeping cactus with its arms on the ground and their tips in the air."""
    P = Prefab(2, 2, 1.1, seed=seed); b, rg = P.b, P.rg
    for i in range(n if L < 2 else 4): a = i * 2.399; d = np.array((math.cos(a), math.sin(a), 0)); f = rg.uniform(.35, .9); t = rg.uniform(.45, 1.05); gomo(b, [d * .08 + (0, 0, -.1), d * f * .7 + (0, 0, .12), d * f + (0, 0, t * .5), d * f * 1.02 + (0, 0, t)] if L < 2 else [d * .08 + (0, 0, -.1), d * f + (0, 0, t)], [.06, .075, .08, .06] if L < 2 else [.07, .06], CACTO2 if i % 2 else CACTO, 6, min(L, 1) if n > 7 else L)
    return P


def cipreste(L, h=9., r=1.15, seed=1, col='37552f', n=9):
    """Slim conifer: a column of dense foliage that narrows to a point."""
    P = Prefab(2 * r, 2 * r, h, seed=seed); b, rg = P.b, P.rg; C = Cards(seed); b.tube([(0, 0, -.4), (0, 0, h * .7)], [.17, .07], BARK, [6, 4, 3][L], caps=False); c = np.array(hexc(col)); cen = np.array((0, 0, h * .5)); N = [n, 6, 3][L]
    for i in range(N): t = (i + .5) / N; q = r * (1 - t) ** .62 * (1 if t > .12 else .85) + .12; C.blob((rg.normal(0, .05), rg.normal(0, .05), .5 + t * (h - .7)), (q, q, h / N * .72), [15, 7, 3][L], [.62, .95, 1.5][L] * (.65 + .5 * (1 - t)), c * rg.uniform(.9, 1.12), cen, np.array((r * 1.1, r * 1.1, h * .55)), sway=.16)
    P.cards = C.baked(); P.solid(0, 0, 0, .5, .5, h * .6); return P


def gigante(L, h=17., r=.75, seed=1, col='3f6a2c', copa=3.4, espalha=1.0, mat=CLARA, l=5.2):
    """Emergent tree of the rainforest: buttress walls at the foot, a clean pale trunk, an umbrella for a crown."""
    P = Prefab(16, 16, h + 8, seed=seed); b, rg = P.b, P.rg; C = Cards(seed + 5); tips = []; b.tube([(0, 0, -.5), (0, 0, 1.5), (.15, .1, h * .5), (0, .2, h)], [r * 1.5, r * 1.1, r * .85, r * .72], mat, [11, 6, 4][L], caps=False)
    for i in range([7, 5, 3][L]):
        a = i * 6.283 / [7, 5, 3][L] + .2; d = np.array((math.cos(a), math.sin(a), 0)); s = np.array((-math.sin(a), math.cos(a), 0)) * .09; q = [d * r * .6 + (0, 0, -.4), d * r * 3.3 + (0, 0, -.4), d * r * 3. + (0, 0, .15), d * r * 1.7 + (0, 0, 1.3), d * r * .95 + (0, 0, 4.2), d * r * .5 + (0, 0, 4.4)]; V = [p + s * k for k in (-1, 1) for p in q]; b.add(V, [(5, 4, 3, 2, 1, 0), (6, 7, 8, 9, 10, 11)] + [(j, j + 1, j + 7, j + 6) for j in range(5)], mat)
    o = rg.random() * 6
    for i in range(5): a = o + i * 1.2566; branch(b, (0, .2, h - .3), (math.cos(a) * espalha, math.sin(a) * espalha, .62), l * rg.uniform(.85, 1.1), r * .5, 1, rg, L, tips, mat, .7, .15)
    T = np.array(tips); cen = T.mean(0) - (0, 0, 1.4); Rm = np.abs(T - cen).max(0) + copa * np.array((1, 1, .55)); c = np.array(hexc(col))
    if L == 2:
        for i in range(12): d = rg.normal(0, 1, 3); d[2] = abs(d[2]) * .8 - .1; d /= np.linalg.norm(d); C.blob(cen + d * Rm * .6, Rm * .12, 1, float(np.mean(Rm)) * .62, c, cen, Rm, sway=.3)
    else:
        for t in T: C.blob(t, copa * np.array((1, 1, .52)), [16, 8][L], [1.55, 2.2][L], c * rg.uniform(.88, 1.12), cen, Rm, sway=.35)
    P.cards = C.baked(); P.w = P.d = float(Rm[0] + Rm[1]); P.h = float(cen[2] + Rm[2]); P.solid(0, 0, 0, r * 3.4, r * 3.4, h); return P


def regia(L, seed=1, n=6):
    """Giant water lilies: green trays with a raised red rim, one flower."""
    P = Prefab(6, 6, .4, seed=seed); b, rg = P.b, P.rg; F1, F2 = Mat('5f8f3c', .55), Mat('8c4a3c', .7); lugar = [(0, 0)]
    for i in range(n * 9):
        p = (rg.uniform(-2.6, 2.6), rg.uniform(-2.6, 2.6)); [lugar.append(p) for _ in (0,) if len(lugar) < n and all(hypot(p[0] - q[0], p[1] - q[1]) > 1.75 for q in lugar)]
    for i, (x, y) in enumerate(lugar): q = rg.uniform(.62, .9); m = [22, 12, 7][L]; b.revolve([(0, .03), (q * .55, .035), (q * .93, .03), (q, .05)], F1, m, 'z', (x, y, 0)); b.revolve([(q, .05), (q + .015, .15), (q + .035, .15), (q + .03, .0)], F2, m, 'z', (x, y, 0)) if L < 2 else None
    if L == 0: x, y = lugar[1][0] * .5 + .1, lugar[1][1] * .5; [b.add([(x, y, .05), (x + math.cos(a) * .10 - math.sin(a) * .05, y + math.sin(a) * .10 + math.cos(a) * .05, .16), (x + math.cos(a) * .19 * k, y + math.sin(a) * .19 * k, .24 / k), (x + math.cos(a) * .10 + math.sin(a) * .05, y + math.sin(a) * .10 - math.cos(a) * .05, .16)], [(0, 3, 2, 1), (0, 1, 2, 3)], Mat('f3dfe6', .6)) for k in (1, .6) for a in np.arange(9) * .698 + k]
    P.x['air'] = 1; return P


def hypot(a, b): return math.hypot(a, b)


PLANTAS = dict(
    cer_a=lambda L: torta(L, 3), cer_b=lambda L: torta(L, 8, 1.6, 1.25, .16, .62, 11, .55, '6f7538'), cer_c=lambda L: torta(L, 14, 2.6, 1.7, .22, .85, 13, .66, '4d6733'), buriti=lambda L: leque(L, 13., .17, 28, 1.75, 2.0),
    carnauba=lambda L: leque(L, 10.5, .12, 26, 1.0, 1.15, ('6f8f52', '9fb277'), 2, .45, .3, CINZA, False), caranda=lambda L: leque(L, 7.5, .11, 18, .78, .85, ('5f8544', '93aa62'), 3, .2, .4, CINZA, False), acai=touceira,
    cacto_a=lambda L: cacto(L, 2), cacto_b=lambda L: cacto(L, 5, 3.0, 4, .13), xique=xique, seca_a=lambda L: torta(L, 21, 1.4, 1.3, .09, .4, 5, .4, '9a9a5c', None, 0, CINZA, .45, .25, 2, .8, True), juazeiro=lambda L: torta(L, 31, 1.7, 1.9, .24, 1.35, 18, .8, '4e7f35', None, 0, CINZA, .35, .1, 2, .7), caju=lambda L: torta(L, 37, 1.7, 1.9, .22, 1.15, 16, .8, '5d8a3a', 'e2842e', .12, BARK, .45, .02, 2, .6),
    cipreste=cipreste, platano=lambda L: tree(L, 2.9, .22, 1.9, 2, 1.5, 12, .85, 'c96a2a', 'e0a030', .35, 9, .8, .3, .8, CLARA), hort_a=lambda L: bush(L, (.85, .8, .66), 24, .42, '4f7d3a', '6d93dd', .62, 5), hort_b=lambda L: bush(L, (.85, .8, .66), 24, .42, '4f7d3a', 'b489d6', .62, 6), sama=gigante, mata_a=lambda L: gigante(L, 9., .38, 4, '467530', 2.4, 1., BARKL, 3.2), regia=regia)
REG = PLANTAS
if __name__ == '__main__': run(REG)
