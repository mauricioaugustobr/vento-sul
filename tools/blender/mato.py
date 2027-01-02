"""Plants of the other biomes: twisted trees of the cerrado, fan palms, cacti of the caatinga, giants of the rainforest, water lilies. Every city takes the ones that grow there into its own group."""
from flora import *
from flora import _bark_palette, _norm_v, _rgb, _wood_branch

CORTICA = Mat('5d4b3b', .97, 0, 'trunk'); CINZA = Mat('8f8a80', .95, 0, 'trunk'); CLARA = Mat('b3aa9a', .95, 0, 'trunk')
CACTO = Mat('4f7343', .85); CACTO2 = Mat('6d8f57', .85); TALO = Mat('7f9a4a', .7); PALHA_ = Mat('9a8356', .95)
CORTICA_PAL = ('5e4c3c', '524234', '695645', '4b3c2f')
CINZA_PAL = ('928d83', '868178', '9d988e', '7c776e')
CLARA_PAL = ('b8af9e', 'aba291', 'c2baa9', '9e9685')


def corta(p, L): return p[[slice(None), slice(0, None, 2), slice(0, None, 4)][L]]


def torta(L, seed=1, h=2.1, l=1.5, r=.19, copa=.75, cards=12, size=.62, col='5f6c39', col2=None, p2=0.,
          mat=CORTICA, torce=.5, sobe=.12, nivel=2, flat=.75, nu=False, tile='palmate', tile2='bloom', frutos=0):
    """Crooked tree of the savanna/caatinga (Pequizeiro, Juazeiro, Cajueiro, Jurema):
    thick corky twisted smooth-normal limbs with tufted terminal botanical foliage."""
    P = Prefab(6, 6, 5, seed=seed)
    b, rg = P.b, P.rg
    C = Cards(seed + 3)
    bcols = _bark_palette(mat, CORTICA_PAL if mat is CORTICA else CINZA_PAL if mat is CINZA else None)
    tips = []

    def galho(p, d, l_, r_, n, ao0=.64, sw=.02):
        pts = [np.array(p, float)]; q = _norm_v(d)
        for i in range(4):
            a = rg.normal(0, torce, 3); a[2] = a[2] * .5 + sobe
            q = _norm_v(q + a)
            pts.append(pts[-1] + q * l_ / 4)
        pts = np.array(pts)
        C.wood(corta(pts, L), corta(np.linspace(r_, r_ * .60, 5), L), bcols,
               [9, 5, 3][L] if n else [6, 4, 3][L], (ao0, min(.92, ao0 + .12)), None, (sw, sw + .04), rg if L == 0 else None)
        if n == 0:
            tips.append(pts[-1])
            if L == 0 and not nu:
                # Fine crooked terminal twig inside the leaf tuft
                td = _norm_v(q + rg.normal(0, .35, 3) + (0, 0, .25))
                C.wood([pts[-1], pts[-1] + td * l_ * .45], [r_ * .5, max(.012, r_ * .16)], bcols, 4, (.78, .9), None, (sw + .04, sw + .09))
            return
        m = 2 + int(rg.random() < .55); o = rg.random() * 6.283
        for i in range(m):
            a = o + i * 6.283 / m + rg.normal(0, .35)
            galho(pts[-1], (math.cos(a), math.sin(a), rg.uniform(.15, .75)),
                  l_ * rg.uniform(.62, .92), r_ * .60, n - 1, min(.85, ao0 + .08), sw + .03)

    a = rg.random() * 6.283
    C.wood([(0, 0, -.38), (0, 0, -.05), (.02 * math.cos(a), .02 * math.sin(a), .16)],
           [r * 1.75, r * 1.32, r * 1.12], bcols, [10, 5, 4][L], (.50, .70), None, 0., rg if L == 0 else None)
    galho((0, 0, .12), (.35 * math.cos(a), .35 * math.sin(a), 1.), h, r, nivel)

    T = np.array(tips); cen = T.mean(0) - (0, 0, .35); Rm = np.abs(T - cen).max(0) + copa
    c = _rgb(col); c2 = _rgb(col2) if col2 else None; cr = np.random.default_rng(seed + 9)
    for i, t in enumerate(T):
        k = cr.uniform(.86, 1.14)
        if not nu or i % 3 == 0:
            C.blob(t + (0, 0, .10), np.array((copa, copa, copa * flat)) * (1 if not nu else .65),
                   [cards, max(4, int(cards * .45)), 1][L] if not nu else [5, 2, 1][L],
                   size * [.88, 1.42, 2.45][L] * (1 if not nu else .75), c * k, cen, Rm,
                   tile=tile, sway=.30, col2=c2, p2=p2, tile2=tile2, bend=.24 if L == 0 else 0.)
    # Hanging colorful cashew apples + grey nuts on Cajueiro at LOD 0!
    if frutos and L == 0:
        CF = [Mat('e89c24', .38), Mat('dc4a24', .38), Mat('f0b828', .38)]
        CN = Mat('6b624c', .65)
        for i in range(min(frutos, len(T) * 2)):
            tp = T[i % len(T)] + (rg.uniform(-.55, .55), rg.uniform(-.55, .55), rg.uniform(-.25, .10))
            b.sphere(tp, (.042, .042, .062), CF[i % 3], 4, 6)
            b.sphere(tp - (0, 0, .068), (.022, .022, .026), CN, 3, 5)
    if C.P:
        P.cards = C.baked()
    P.w = P.d = float(Rm[0] + Rm[1]); P.h = float(cen[2] + Rm[2])
    P.solid(0, 0, 0, r * 2.2, r * 2.2, h)
    return P


def leque(L, h=14., r=.2, n=22, folha=1.2, talo=1.5, col=('55813f', '86a35a'), seed=1,
          saia=0, lean=.5, mat=CINZA, cachos=True):
    """Fan palm (Mauritia flexuosa Buriti, Copernicia prunifera Carnauba, Copernicia alba Caranda):
    sculpted ringed trunk, spiral leaf-stub skirt (saia), curved petioles, and true 3D cupped circular costapalmate fans!"""
    P = Prefab(2 * (talo + folha), 2 * (talo + folha), h + talo + folha * .5, seed=seed)
    b, rg = P.b, P.rg
    C = Cards(seed)
    bcols = _bark_palette(mat, CINZA_PAL if mat is CINZA else None)
    k = [14, 7, 3][L]
    t = np.linspace(0., 1., k)
    a0 = 1.3 * seed
    path = np.c_[lean * (t ** 1.7) * math.cos(a0), lean * (t ** 1.7) * math.sin(a0), -.42 + (h + .42) * t]
    rad = r * (1.14 - .28 * t + .58 * np.exp(-t * 14))
    if L == 0:
        rad = rad * (1. + .032 * np.sin(np.arange(k) * math.pi))
    sides = [11, 6, 4][L]
    C.wood(path, rad, bcols, sides, np.interp(t, (0., .15, .8, 1.), (.55, .92, .94, .70)), None, (0., .06), rg if L == 0 else None)
    top = path[-1]
    c1, c2 = _rgb(col[0]), _rgb(col[1])

    # Persistent spiral leaf-base stubs ("saia" / quandu) on Carnauba & Caranda
    if saia and L == 0:
        for i in range(int(h * saia * 3.2)):
            z = .5 + i * .31; a = i * 2.4; q = z / h
            x0, y0 = lean * (q ** 1.7) * math.cos(a0), lean * (q ** 1.7) * math.sin(a0)
            d = np.array((math.cos(a), math.sin(a), 0.))
            C.wood([d * r * .82 + (x0, y0, z), d * (r + .18) + (x0, y0, z + .17)], [.055, .032], ('9a8458', '87734b'), 4, (.62, .78), None, 0.)

    # Crown of true 3D circular pleated fanpalm discs on curved petioles!
    N = [n + 4, int(n * .75), 11][L]
    for i in range(N):
        u = (i * .7549) % 1
        el = 1.44 - 2.02 * u
        az = i * 2.39996 + rg.uniform(-.15, .15)
        D = np.array((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
        S = np.array((-math.sin(az), math.cos(az), 0.))
        up = np.cross(D, S); up *= 1. if up[2] > 0 else -1.
        tl = talo * rg.uniform(.86, 1.14)
        mid = top + D * tl * .54 + np.array((0., 0., .06 * tl))
        e = top + D * tl - np.array((0., 0., .20 * tl * math.cos(el)))
        velha = u > .88
        if L < 2:
            pcol = ('9e8652', '8c7444') if velha else ('7b9444', '6c843a')
            C.wood([top, mid, e], [.038, .028, .018], pcol, 5 if L == 0 else 3, (.58, .85), None, (.06, .30), None, kind='generic', rough=.55)
        # Fan disc faces outward/upward along the petiole tip with natural cup!
        f_rad = folha * rg.uniform(.88, 1.10) * (.90 if velha else 1.) * [1.05, 1.12, 1.28][L]
        cc = np.clip((_rgb('a48c52') if velha else c1 + (c2 - c1) * rg.random()) + rg.normal(0, .014, 3), 0., 1.)
        ao = float(np.clip(.56 + .48 * (1. - u), .38, 1.))
        fan_fwd = _norm_v(D * .85 - np.array((0., 0., .38 if not velha else .85)))
        fan_up = _norm_v(np.cross(S, fan_fwd))
        if fan_up[2] < 0:
            fan_up = -fan_up
        C.fan(e + fan_fwd * (f_rad * .32), fan_fwd, S, fan_up, f_rad, 'fanpalm', cc, ao, .58, cup=.26 if L == 0 else .14, L=L)

    # Hanging rusty-red scaly buriti fruit clusters (cachos)
    if cachos and L == 0:
        for i in range(3):
            a = i * 2.1 + .7; d = np.array((math.cos(a), math.sin(a), 0.))
            C.wood([top - (0, 0, .1), top + d * .7 + (0, 0, -.35), top + d * .95 + (0, 0, -1.55)],
                   [.032, .025, .014], ('9c8454', '887248'), 4, (.6, .75), None, .08)
            for q in range(8):
                b.sphere(top + d * (.72 + .22 * rg.random()) + (rg.normal(0, .07), rg.normal(0, .07), -.48 - q * .14),
                         (.072, .072, .084), Mat('8c3d20', .45), 4, 6)

    P.cards = C.baked()
    q = path[k // 3]
    P.solid(q[0], q[1], 0, r * 2.3, r * 2.3, h * .8)
    return P


def touceira(L, hs=(8.5, 7.2, 9.4, 6.0), fat=.075, fl=2.45, n=11, seed=1, col=('4b7e35', '7aa046'), fruto='2b1932'):
    """Euterpe oleracea (Acaizeiro / Jucara): caespitose clump of slender curving ringed stems,
    glossy olive-green crownshafts, dark purple berry panicles, and arching fronds with pendulous curtain leaflets!"""
    P = Prefab(3.6, 3.6, max(hs) + 1.6, seed=seed)
    b, rg = P.b, P.rg
    C = Cards(seed)
    c1, c2 = _rgb(col[0]), _rgb(col[1])
    for q, h in enumerate(hs if L < 2 else hs[:3]):
        a = q * 2.1 + .4
        B = np.array((math.cos(a), math.sin(a), 0.)) * .32
        O = np.array((math.cos(a), math.sin(a), 0.)) * rg.uniform(.65, 1.35)
        k = [10, 5, 3][L]
        t = np.linspace(0., 1., k)[:, None]
        path = B + O * (t ** 1.75) + np.array((0., 0., 1.)) * (-.35 + (h + .35) * t)
        C.wood(path, fat * (1.28 - .36 * t[:, 0]), CINZA_PAL, [8, 5, 3][L], (.58, .90), None, (0., .10), rg if L == 0 else None)
        top = path[-1]
        # Prominent smooth glossy green crownshaft (bainha verde of Euterpe oleracea)
        C.wood([top - (0, 0, .05), top + (0, 0, .55), top + (0, 0, 1.02)],
               [fat * .96, fat * .88, fat * .64], ('6e943a', '7ea344'), [8, 5, 3][L], (.72, .90), None, (.10, .14), None, kind='generic', rough=.42)
        top = top + (0., 0., .96)
        if L == 0:
            for e in (a, a + 2.6):
                for kf, f in enumerate((-.5, -.28, -.08, .12, .32, .52)):
                    C.wood([top - (0, 0, 1.05), top + (math.cos(e + f) * .28, math.sin(e + f) * .28, -1.08),
                            top + (math.cos(e + f) * (.40 + .04 * kf), math.sin(e + f) * (.40 + .04 * kf), -1.24 - .09 * kf),
                            top + (math.cos(e + f) * (.43 + .04 * kf), math.sin(e + f) * (.43 + .04 * kf), -1.72 - .06 * kf)],
                           [.012, .022, .034, .024], (fruto, '382140'), 4, (.55, .75), None, .14, None, kind='generic', rough=.45)
        m = [6, 4, 3][L]
        for i in range([n, n - 2, 6][L]):
            el = 1.18 - 1.12 * ((i * .7549) % 1)
            az = i * 2.39996 + q
            l = fl * rg.uniform(.88, 1.08)
            s = np.linspace(0., 1., m)
            dh = np.array((math.cos(az), math.sin(az), 0.))
            side = np.array((-math.sin(az), math.cos(az), 0.))
            pts = [top.copy()]
            for j in range(1, m):
                e = el - 1.48 * (s[j] ** 1.22)
                pts.append(pts[-1] + (dh * math.cos(e) + np.array((0., 0., math.sin(e)))) * l / (m - 1))
            pts = np.array(pts)
            w = fl * .23 * [1.0, 1.1, 1.45][L]
            T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12
            up = -np.cross(np.broadcast_to(side, T.shape), T)
            up = np.where(up[:, 2:3] < -.98, -up, up)
            cc = np.clip(c1 + (c2 - c1) * rg.random() + rg.normal(0, .014, 3), 0., 1.)
            ao = np.clip(.48 + .56 * s, 0., 1.)
            sw = .16 + .84 * (s ** 1.45)
            g = np.array((0., 0., .32))
            if L == 0:
                # Strong downward curtain fold (authentic pendulous leaflets of Euterpe oleracea!)
                C.strip(pts - side * w - up * (w * .58), pts, up - side * .4 + g, up + g, 'droopfrond', cc, ao, sw, (0., .5))
                C.strip(pts, pts + side * w - up * (w * .58), up + g, up + side * .4 + g, 'droopfrond', cc, ao, sw, (.5, 1.))
            else:
                C.strip(pts - side * w, pts + side * w, up - side * .35 + g, up + side * .35 + g, 'droopfrond', cc, ao, sw)
    P.cards = C.baked()
    P.solid(0, 0, 0, 1., 1., 5.)
    return P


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


def cipreste(L, h=9., r=1.15, seed=1, col='375c2f', n=10):
    """Cupressus sempervirens (Cipreste-italiano): tall fastigiate flame silhouette built from
    dense vertical ascending conifer scale-leaf plumes tapering cleanly to a spire tip."""
    P = Prefab(2 * r, 2 * r, h, seed=seed)
    rg = P.rg
    C = Cards(seed)
    C.wood([(0, 0, -.4), (0, 0, h * .35), (0, 0, h * .78)], [.18, .12, .05], BARK_PAL, [8, 5, 3][L], (.45, .65), None, (0., .04))
    c = _rgb(col)
    # Crossed core spire + ascending ringed vertical scale-leaf plumes (using dedicated cypress tile!)
    tiers = [n, 6, 3][L]
    for i in range(tiers):
        t = i / max(1, tiers - 1)
        z = .85 + t * (h - 1.90)
        # Classic Italian cypress flame profile: swells quickly near base, tapers sleekly to fine spire!
        env = r * (math.sin(math.pi * min(1., t * .84 + .16)) ** .58) * (1.06 - .58 * t)
        m = [8, 4, 2][L] if t < .82 else [5, 3, 2][L]
        o = i * 1.15 + rg.random()
        for j in range(m):
            a = o + j * 2 * math.pi / m + rg.normal(0, .12)
            d = np.array((math.cos(a), math.sin(a), 0.))
            s = np.array((-d[1], d[0], 0.))
            pos = d * (env * rg.uniform(.35, .72)) + np.array((0., 0., z))
            pw = max(.26, env * [.78, 1.0, 1.38][L]) * rg.uniform(.86, 1.12)
            ph = (h / tiers) * [1.38, 1.55, 1.95][L] * (.75 + .35 * (1. - t))
            tilt_y = _norm_v(np.array((-d[0] * .24, -d[1] * .24, 1.)))
            nrm = _norm_v(d * .85 + np.array((0., 0., .42 + .3 * t)))
            ao = float(np.clip(.40 + .46 * (env / max(.2, r)) + .24 * t, .38, 1.))
            tint = np.clip(c * rg.uniform(.86, 1.14), 0., 1.)
            C.card(pos, s * pw, tilt_y * ph, nrm, 'cypress', tint, (ao * .85, min(1., ao * 1.08)),
                   .12 + .22 * t, bend=.28 if L == 0 else 0.)
    # Sharp pointed terminal conifer spire at top
    for a in (0., math.pi * .5):
        s = np.array((math.cos(a), math.sin(a), 0.))
        C.card((0., 0., h - .85), s * .42, np.array((0., 0., 1.05)), np.array((0., 0., 1.)),
               'cypress', np.clip(c * 1.10, 0., 1.), (.78, 1.), .34, bend=.14 if L == 0 else 0.)
    P.cards = C.baked()
    P.solid(0, 0, 0, .5, .5, h * .6)
    return P


def gigante(L, h=17., r=.75, seed=1, col='3c682a', copa=3.4, espalha=1.0, mat=CLARA, l=5.2):
    """Ceiba pentandra (Samauma) & emergent rainforest giant: colossal curved tabular buttress walls (sapopemas),
    tall smooth pale grey trunk, broad spreading umbrella limbs, and tiered 5-7-foliolate palmate canopy!"""
    P = Prefab(16, 16, h + 8, seed=seed)
    b, rg = P.b, P.rg
    C = Cards(seed + 5)
    bcols = _bark_palette(mat, CLARA_PAL if mat is CLARA else None)
    tips = []

    # Towering smooth-normal sculpted pale trunk
    nk = [11, 6, 3][L]
    ts = np.linspace(0., 1., nk)
    tpts = np.c_[.18 * np.sin(ts * 2.5), .15 * np.sin(ts * 1.9 + .5), -.55 + (h + .55) * ts]
    trad = r * (1.42 * np.exp(-ts * 8.) + 1.04 - .34 * ts)
    C.wood(tpts, trad, bcols, [13, 7, 4][L], np.interp(ts, (0., .18, .75, 1.), (.54, .92, .92, .68)),
           None, (0., .03), rg if L == 0 else None)

    # Massive curved tabular sapopema buttress walls (classic Ceiba pentandra)
    for i in range([7, 5, 3][L]):
        a = i * 6.28318 / [7, 5, 3][L] + .2
        d = np.array((math.cos(a), math.sin(a), 0.))
        s = np.array((-math.sin(a), math.cos(a), 0.)) * .10
        q = [d * r * .55 + (0, 0, -.45), d * r * 3.5 + (0, 0, -.45), d * r * 3.15 + (0, 0, .18),
             d * r * 1.75 + (0, 0, 1.45), d * r * .95 + (0, 0, 4.4), d * r * .48 + (0, 0, 4.6)]
        V = [p + s * k for k in (-1, 1) for p in q]
        b.add(V, [(5, 4, 3, 2, 1, 0), (6, 7, 8, 9, 10, 11)] + [(j, j + 1, j + 7, j + 6) for j in range(5)], mat)

    top = tpts[-1]
    o = rg.random() * 6.283
    for i in range(5):
        a = o + i * 1.2566 + rg.uniform(-.15, .15)
        _wood_branch(C, top - (0, 0, .3), (math.cos(a) * espalha, math.sin(a) * espalha, .60),
                     l * rg.uniform(.86, 1.12), r * .48, 1, rg, L, tips, bcols, .72, .16, .66, .04)

    T = np.array(tips); cen = T.mean(0) - (0, 0, 1.4); Rm = np.abs(T - cen).max(0) + copa * np.array((1, 1, .55))
    c = _rgb(col)
    if L == 2:
        for i in range(12):
            d = rg.normal(0, 1, 3); d[2] = abs(d[2]) * .8 - .1; d /= np.linalg.norm(d) + 1e-9
            C.blob(cen + d * Rm * .6, Rm * .12, 1, float(np.mean(Rm)) * .62, c, cen, Rm, tile='palmate', sway=.3, bend=0.)
    else:
        per_t = 10 if L == 0 else 8
        for t_pt in T:
            C.blob(t_pt, copa * np.array((1, 1, .50)), per_t, [1.45, 2.25][L],
                   c * rg.uniform(.88, 1.12), cen, Rm, tile='palmate', sway=.36, bend=.24 if L == 0 else 0.)
    P.cards = C.baked()
    P.w = P.d = float(Rm[0] + Rm[1]); P.h = float(cen[2] + Rm[2])
    P.solid(0, 0, 0, r * 3.4, r * 3.4, h)
    return P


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
    # Cerrado: Pequizeiro (Caryocar brasiliense) & gnarled corky-bark trees (palmate/trifoliolate & obovate serrated leaves)
    cer_a=lambda L: torta(L, 3, tile='palmate'),
    cer_b=lambda L: torta(L, 8, 1.6, 1.25, .16, .62, 12, .56, '6c7438', tile='obovate'),
    cer_c=lambda L: torta(L, 14, 2.6, 1.7, .22, .85, 14, .68, '4b6832', tile='palmate'),
    # Buriti (Mauritia flexuosa), Carnauba (Copernicia prunifera), Caranda (Copernicia alba), Acai (Euterpe oleracea)
    buriti=lambda L: leque(L, 13., .17, 26, 1.75, 2.0, ('52803c', '82a452'), 1),
    carnauba=lambda L: leque(L, 10.5, .12, 26, 1.05, 1.15, ('6e9058', 'a2b886'), 2, .45, .3, CINZA, False),
    caranda=lambda L: leque(L, 7.5, .11, 20, .82, .85, ('5d8648', '94ae6a'), 3, .2, .4, CINZA, False),
    acai=touceira,
    # Caatinga: Mandacaru, Xique-xique, Jurema-preta (seca_a), Juazeiro (Sarcomphalus joazeiro), Cajueiro (Anacardium occidentale)
    cacto_a=lambda L: cacto(L, 2), cacto_b=lambda L: cacto(L, 5, 3.0, 4, .13), xique=xique,
    seca_a=lambda L: torta(L, 21, 1.4, 1.3, .09, .42, 6, .42, '8e9456', None, 0, CINZA, .45, .25, 2, .8, True, tile='bipinnate'),
    juazeiro=lambda L: torta(L, 31, 1.7, 1.9, .24, 1.35, 18, .80, '447830', None, 0, CINZA, .35, .10, 2, .70, tile='obovate'),
    caju=lambda L: torta(L, 37, 1.7, 1.9, .22, 1.15, 16, .80, '568636', 'c97236', .14, BARK, .45, .02, 2, .60, tile='obovate', tile2='obovate', frutos=18),
    # Serra Gaucha: Cipreste (Cupressus sempervirens), Platano (Platanus x acerifolia), Hortensia (Hydrangea)
    cipreste=cipreste,
    platano=lambda L: tree(L, 2.9, .22, 1.95, 2, 1.55, 13, .88, 'c86826', 'e8a82e', .42, 9, .80, .30, .80,
                           CLARA, tile='maple', tile2='maple', bark_cols=BARK_MOTTLE),
    hort_a=lambda L: bush(L, (.85, .8, .66), 24, .44, '4c7b38', '6b92e0', .64, 5, tile='obovate', tile2='bloom'),
    hort_b=lambda L: bush(L, (.85, .8, .66), 24, .44, '4c7b38', 'b486dc', .64, 6, tile='obovate', tile2='bloom'),
    # Amazonia: Samauma (Ceiba pentandra), emergent rainforest tree, Vitoria-regia
    sama=gigante,
    mata_a=lambda L: gigante(L, 9., .38, 4, '42722e', 2.4, 1., BARKL, 3.2),
    regia=regia,
)
REG = PLANTAS
if __name__ == '__main__': run(REG)
