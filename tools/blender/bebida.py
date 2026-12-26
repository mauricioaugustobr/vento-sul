"""Two drinks every Brazilian knows by sight, under names of this game: Guaravila, the sealed white cup with waves of colour that Rio drinks ice cold on the beach, and Guaraná Jesuíno, the pink can of Maranhão with the tiles of São Luís on it. Also what sells them: the vendor's cooler under a parasol and the fridge at the door of a bar.
The letters are cut from the fonts of the page: FONTES names the folder with lobster.ttf, pacifico.ttf, bungee.ttf and archivo.ttf (unpacked from node_modules/@fontsource)."""
from comum import *
import bpy
from props import mv

TAU = 2 * math.pi; FONTES = os.environ.get('FONTES', os.path.join(HERE, '..', '..', 'assets-src', 'fontes'))
AMB = Mat('9c4a14', .12); AMB2 = Mat('c47a34', .2); AM = Mat('f7c51d', .38); VD = Mat('1d8a3d', .4); VM = Mat('d4231b', .38); BR = Mat('fbf7ec', .42); PTO = Mat('18130f', .4); FOIL = Mat('d5d8da', .26, .85); ROSA = Mat('ee4f97', .22, .25); ROSA2 = Mat('c92f78', .25, .2); AZ = Mat('1c4aa6', .28, .1); LATA = Mat('c9ccd0', .24, .9)
_L = {}


def letras(txt, fonte, res=2):
    """Flat letters as (points, triangles), one unit high, centred."""
    k = (txt, fonte, res)
    if k in _L: return _L[k]
    c = bpy.data.curves.new('t', 'FONT'); c.body = txt; c.font = bpy.data.fonts.load(os.path.join(FONTES, fonte + '.ttf'), check_existing=True); c.resolution_u = res; c.fill_mode = 'FRONT'; c.align_x = 'CENTER'; c.align_y = 'CENTER'; o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
    m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m.calc_loop_triangles(); V = np.array([v.co[:2] for v in m.vertices]); T = [tuple(t.vertices) for t in m.loop_triangles]; o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear(); bpy.data.objects.remove(o)
    lo, hi = V.min(0), V.max(0); V = (V - (lo + hi) / 2) / (hi[1] - lo[1]); A = [((V[b] - V[a])[0] * (V[c] - V[a])[1] - (V[b] - V[a])[1] * (V[c] - V[a])[0]) for a, b, c in T]; T = [t if s > 0 else (t[0], t[2], t[1]) for t, s in zip(T, A)]; _L[k] = (V, T); return _L[k]


def volta(b, txt, fonte, raio, z, alt, m, a0=0., eps=.0004, incl=0., at=(0, 0, 0), res=2, larg=None, gordo=0.):
    """Letters round a cup or a can: raio(z) is its radius there. a0: where their middle is, 0 = front."""
    V, T = letras(txt, fonte, res); k = alt if larg is None else min(alt, larg / (V[:, 0].max() - V[:, 0].min())); P_ = []
    if gordo: q = V - V.mean(0); V = V * (1, 1) + 0
    for x, y in V: X, Y = x * k, y * k + x * k * incl; r = raio(z + Y) + eps; a = a0 + X / r; P_.append((at[0] + r * math.sin(a), at[1] - r * math.cos(a), at[2] + z + Y))
    b.add(P_, T, m)


def plano(b, txt, fonte, F, x, z, alt, m, d=.004, larg=None, res=2):
    """Letters on a flat wall."""
    V, T = letras(txt, fonte, res); k = alt if larg is None else min(alt, larg / (V[:, 0].max() - V[:, 0].min())); b.add([F.p(x + q[0] * k, z + q[1] * k, d) for q in V], T, m)


# ------------------------------------------------------------------ the cup
# Opaque white cup of 290 ml with a stepped collar and a sealed lid, beaded with water. Its print is laid out flat, in millimetres:
# X along the surface from the middle of the panel, Z above the table. The stripes are S-curves given as X at a height Z.
RX = Mat('5a14bc', .3); GE1 = Mat('ffd800', .3); GE2 = Mat('fbad08', .3); LJ = Mat('f48a00', .3); VE = Mat('008f26', .3); CR = Mat('e60412', .28); BC = Mat('fafafa', .27); LAC = Mat('d2d5d8', .3, .75)
PERFIL = [(.0, .0225), (.0023, .0249), (.0055, .0265), (.0098, .0283), (.1018, .0322), (.1035, .0333), (.1162, .0342), (.1172, .0375), (.1184, .0375)]
LX, ZB, ZT = 33.8, 8.2, 95.8; rc = lambda z: float(np.interp(z, [p[0] for p in PERFIL], [p[1] for p in PERFIL])); rl_ = lambda z: .0283 + (z - .0098) * .0424
def _curva(L, g=5): L = np.array(L, float); f = np.poly1d(np.polyfit(L[:, 1], L[:, 0], min(g, len(L) - 1))); a, b = L[:, 1].min(), L[:, 1].max(); return lambda z: float(f(min(b, max(a, z))))
C_RX = _curva([(-23.2, 95.6), (-25.3, 90.3), (-27.8, 86.8), (-30.8, 83.6), (-32.9, 81.5)], 3)
C_A0 = _curva([(-21.2, 95.6), (-23.0, 90.3), (-25.2, 86.8), (-28.5, 82.5), (-31.0, 79.7), (-33.8, 77.0)], 3)
C_A1 = _curva([(-3.4, 95.6), (-5.6, 90.3), (-7.4, 86.8), (-10.1, 82.5), (-12.0, 79.7), (-18.2, 72.6), (-21.0, 69.8), (-25.3, 65.6), (-29.2, 62.0), (-33.0, 58.6)])
C_V0 = _curva([(-2.6, 95.6), (-4.8, 90.3), (-6.5, 86.8), (-9.2, 82.5), (-11.0, 79.7), (-17.2, 72.6), (-20.0, 69.8), (-24.2, 65.6), (-28.0, 62.0), (-32.4, 57.8)])
C_V1 = _curva([(15.4, 95.6), (14.1, 90.3), (12.8, 86.8), (10.8, 82.5), (9.3, 79.7), (4.9, 72.6), (2.7, 69.8), (-.7, 65.6), (-5.1, 60.6), (-7.0, 58.5), (-14.1, 51.4), (-17.5, 47.9), (-20.6, 44.4), (-23.9, 40.8), (-26.9, 37.3), (-30.9, 32.4), (-33.0, 28.5)])
C_L0 = _curva([(34.4, 76.2), (33.6, 72.6), (32.1, 69.1), (30.1, 65.6), (27.8, 62.0), (25.2, 58.5), (22.5, 55.0), (19.6, 51.4), (16.4, 47.9), (13.0, 44.4), (6.1, 37.3), (-.6, 30.2), (-6.2, 23.2), (-10.5, 16.1), (-15.1, 8.2)])
C_L1 = _curva([(33.6, 39.0), (32.2, 37.3), (29.0, 33.8), (24.7, 30.2), (20.1, 26.7), (16.2, 23.2), (13.5, 19.6), (11.7, 16.1), (10.5, 12.6), (9.6, 8.2)])
C_R1 = _curva([(33.9, 36.0), (31.9, 34.1), (28.1, 30.2), (23.6, 26.7), (19.8, 23.2), (16.7, 19.6), (14.5, 16.1), (13.0, 12.6), (12.1, 8.2)])
FAIXAS = [(lambda z: -LX, C_RX, 81.0, ZT, RX), (C_A0, C_A1, 58.2, ZT, None), (C_V0, C_V1, 28.0, ZT, VE), (C_L0, C_L1, ZB, 76.0, LJ), (C_R1, lambda z: LX, ZB, 35.9, RX)]


def cor(x, z):
    """What is printed at a point of the panel, for the drops of water on it."""
    if abs(x) > LX or not ZB < z < ZT: return BC
    for e, d, z0, z1, m in FAIXAS:
        if z0 <= z <= z1 and max(-LX, e(z)) < x < min(LX, d(z)): return m or (GE1 if x < -19 + (z - 80) * .5 else GE2)
    return BC


def fatia(V, T, lado):
    """Cuts triangles until no side is longer than lado, without cracks."""
    V = [tuple(v) for v in V]; meio = {}
    def m(a, b):
        k = (min(a, b), max(a, b))
        if k not in meio: meio[k] = len(V); V.append(tuple((np.array(V[a]) + V[b]) / 2))
        return meio[k]
    longo = lambda a, b: math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1]) > lado
    while True:
        N, mudou = [], False
        for a, b, c in T:
            q = [longo(a, b), longo(b, c), longo(c, a)]; n = sum(q)
            if not n: N.append((a, b, c)); continue
            mudou = True
            while not (q[0] and (n < 2 or q[1])) and n < 3: a, b, c = b, c, a; q = q[1:] + q[:1]
            if n == 1: d = m(a, b); N += [(a, d, c), (d, b, c)]
            elif n == 2: d, e = m(a, b), m(b, c); N += [(d, b, e), (a, d, e), (a, e, c)]
            else: d, e, f = m(a, b), m(b, c), m(c, a); N += [(a, d, f), (d, b, e), (f, e, c), (d, e, f)]
        T = N
        if not mudou: return np.array(V), T


def copinho(b, L, at=(0, 0, 0), canudo=True, gira=0., vitrine=False):
    """vitrine: one of many on a shelf, printed in front only and dry."""
    n = 20 if vitrine and L == 0 else [40, 14, 6][L]; at = np.array(at, float); PF = PERFIL if L == 0 else [PERFIL[i] for i in ((0, 3, 4, 5, 6, 7, 8) if L == 1 else (0, 4, 7, 8))]
    b.revolve([(0, 0)] + [(r, z) for z, r in PF] + [(.0358, .1186)], BC, n, 'z', tuple(at)); b.revolve([(.0358, .1186), (.0335, .1192), (.0322, .1184), (0, .1178)], LAC, n, 'z', tuple(at))
    S = lambda x, z, e, g: tuple(at + ((rc(z / 1e3) + e) * math.sin(g + x / 1e3 / rl_(z / 1e3)), -(rc(z / 1e3) + e) * math.cos(g + x / 1e3 / rl_(z / 1e3)), z / 1e3))
    if L == 2: # from afar: a green wave and a red one
        for g in (gira,) if vitrine else (gira, gira + math.pi):
            for e, d, m in ((C_V0, C_V1, VE), (C_L0, C_L1, LJ)): z = (45., 62.) if m is VE else (18., 35.); b.add([S(max(-LX, e(z[0])), z[0], .001, g), S(d(z[0]), z[0], .001, g), S(d(z[1]), z[1], .001, g), S(max(-LX, e(z[1])), z[1], .001, g)], [(0, 1, 2, 3)], m)
        return
    fino = L == 0 and not vitrine; e0 = .0003 if fino else .0006
    for g in (gira,) if vitrine else (gira, gira + math.pi):
        for ei, d, z0, z1, m in FAIXAS:
            k = (24 if fino else 7) if z1 - z0 > 30 else (9 if fino else 3); Z = np.linspace(z0, z1, k + 1); w = max(min(LX, d(z)) - max(-LX, ei(z)) for z in Z); j = max(1, int(math.ceil(w / (4.2 if fino else 9)))); P_ = np.array([[S(max(-LX, ei(z)) + (max(min(LX, d(z)), max(-LX, ei(z))) - max(-LX, ei(z))) * i / j, z, e0, g) for i in range(j + 1)] for z in Z])
            if m: b.grid(P_, m, flip=True)
            else: b.grid(P_, GE1, flip=True, matfn=lambda u, v, j=j: GE1 if v < j * .5 else GE2)
        # the name climbs the white wave
        V, T = letras('Guaravila', 'archivo', 2 if fino else 1); q = 97.5 / (V[:, 0].max() - V[:, 0].min()); V = V * q; V = V - (V[:, 0].min(), 0); LC = np.array([(-26.5, 14.2), (-20.6, 20.6), (-12.3, 30.4), (-3.9, 39.2), (3.2, 46.9), (10.9, 55.6), (17.3, 64.4), (22.1, 73.0), (25.7, 81.3), (28.6, 90.0), (30.0, 95.6)]); s_ = np.r_[0, np.cumsum(np.hypot(*np.diff(LC, axis=0).T))]; s_ *= 97.5 / s_[-1]; X_, Z_ = np.poly1d(np.polyfit(s_, LC[:, 0], 5)), np.poly1d(np.polyfit(s_, LC[:, 1], 5)); dX, dZ = X_.deriv(), Z_.deriv(); V, T = fatia(V, T, 3.2) if fino else (V, T); alto = V[:, 1].max() - V[:, 1].min(); P_ = []
        for x, y in V: tx, tz = dX(x), dZ(x); h = math.hypot(tx, tz); y += alto * .095; P_.append(S(X_(x) - tz / h * y, Z_(x) + tx / h * y, e0 + (.0004 if fino else .0007), g))
        b.add(P_, T, CR)
        if vitrine or L: continue
        Z = np.linspace(9.6, 37.4, 30); q = np.c_[[C_L1(z) - 1.0 for z in Z], Z]; t = np.gradient(q, axis=0); t /= np.hypot(*t.T)[:, None]; q = q + np.c_[-t[:, 1], t[:, 0]] * 2.6; s2 = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; V, T = letras('Bebida de guaraná adoçada', 'archivo', 1); V = V * ((s2[-1] - 1) / (V[:, 0].max() - V[:, 0].min())); V = V - (V[:, 0].min() - .5, 0); P_ = []
        for x, y in V: i = [float(np.interp(x, s2, c)) for c in (q[:, 0], q[:, 1], t[:, 0], t[:, 1])]; P_.append(S(i[0] - i[3] * y, i[1] + i[2] * y, e0 + .0004, g))
        b.add(P_, T, CR)
        for txt, x, z, h in (('290', 24.2, 18.6, 5.2), ('ml', 24.4, 12.4, 4.6)): V, T = letras(txt, 'archivo', 1); b.add([S(x + p[0] * h, z + p[1] * h, e0 + .0004, g) for p in V], T, BC)
        # small print beside the panel
        rg = np.random.default_rng(5); quad = lambda x0, x1, z0, z1, e, m: b.grid(np.array([[S(x0 + (x1 - x0) * i / 4, z, e, g) for i in range(5)] for z in (z0, z1)]), m, flip=True); x0 = LX + 1.3; x1 = x0 + 18.5; quad(x0, x1, 82.5, ZT, e0, RX); quad(x0, x1, ZB, 81.6, e0, CR)
        for i in range(3): quad(x0 + 1.2, x1 - rg.uniform(1.2, 6), 85 + i * 3.6, 86.3 + i * 3.6, e0 + .0002, BC)
        for i in range(17): quad(x0 + 1.2, x1 - (1.2 if i % 5 else rg.uniform(4, 9)), 11 + i * 4.1, 12.2 + i * 4.1 + (.7 if i % 5 == 4 else 0), e0 + .0002, BC)
    if L == 0:
        b.box(tuple(at + (0, .0395, .1183)), (.013, .010, .0007), LAC)
        if not vitrine: # ice cold: beads of water
            rg = np.random.default_rng(29); volta_ = math.pi * 2
            for i in range(210):
                z = rg.uniform(4, 115); a = rg.uniform(0, volta_); r = .0004 + .00135 * rg.uniform() ** 2.7; g = min((gira, gira + math.pi), key=lambda q: abs((a - q + math.pi) % volta_ - math.pi)); x = ((a - g + math.pi) % volta_ - math.pi) * rl_(z / 1e3) * 1e3; m = cor(x, z); R0 = rc(z / 1e3) + (.0003 if m is not BC else 0); u = np.array((math.sin(a), -math.cos(a), 0)); v = np.array((math.cos(a), math.sin(a), 0)); w = np.array((0, 0, 1.)); c = at + u * R0 + w * z / 1e3; al = rg.uniform(1., 1.35); k = 10 if r > .0011 else 7 if r > .0006 else 5; V = [tuple(c + (v * math.cos(t) * f + w * math.sin(t) * f * al * (1.12 if math.sin(t) < 0 else 1)) * r + u * h * r) for f, h in (((1., -.08), (.92, .28), (.58, .52)) if k > 7 else ((1., -.05), (.72, .38)) if k > 5 else ((1., -.05),)) for t in np.arange(k) * volta_ / k] + [tuple(c + u * r * .60)]; an = len(V) // k
                b.add(V, [(q * k + j, q * k + (j + 1) % k, q * k + k + (j + 1) % k, q * k + k + j) for q in range(an - 1) for j in range(k)] + [((an - 1) * k + j, (an - 1) * k + (j + 1) % k, an * k) for j in range(k)], Mat('%02x%02x%02x' % tuple(int(min(255, q * .9 + 22)) for q in bytes.fromhex(HEX[id(m)])), .03))
    if canudo: # the end lies level, so that it goes straight in between the lips
        b.tube([tuple(at + q) for q in ((.008, .003, .116), (.0135, .005, .166), (.0155, .0056, .1745), (.0205, .0066, .1800), (.0270, .0078, .1818), (.052, .012, .1850))], .0027, CR if L == 0 else BC, 8 if L == 0 else 3)


HEX = {id(m): h for m, h in ((RX, '5a14bc'), (GE1, 'ffd800'), (GE2, 'fbad08'), (LJ, 'f48a00'), (VE, '008f26'), (BC, 'f4f7fa'))}


# ------------------------------------------------------------------ the can
def rl(z): return .0332


def lata(b, L, at=(0, 0, 0), gira=0., vitrine=False):
    """Can of 350 ml in pink, a frieze of blue tiles above and below."""
    n = 14 if vitrine and L == 0 else [32, 12, 6][L]; at = np.array(at, float); b.revolve([(0, .0050), (.0210, .0050), (.0238, .0008), (.0262, .0008), (.0332, .0098)], LATA, n, 'z', tuple(at)); b.revolve([(.0332, .0098), (.0332, .1100)], ROSA, n, 'z', tuple(at)); b.revolve([(.0332, .1100), (.0286, .1182)], ROSA2, n, 'z', tuple(at)); b.revolve([(.0286, .1182), (.0290, .1212), (.0282, .1222), (.0268, .1208), (.0264, .1168), (0, .1172)], LATA, n, 'z', tuple(at))
    if L == 2: return
    k = 14 if L == 0 else 7
    for z0 in (.0135, .0930):
        h = .0140; b.revolve([(.0333, z0), (.0333, z0 + h)], BR, n, 'z', tuple(at))
        if L or vitrine: b.revolve([(.0334, z0 + h * .3), (.0334, z0 + h * .7)], AZ, n, 'z', tuple(at)); continue
        Q = lambda i, u, v: tuple(at + (.03345 * math.sin((i + u) * TAU / k), -.03345 * math.cos((i + u) * TAU / k), z0 + h * v))
        for i in range(k): # one tile: a diamond, four petals and a border
            b.add([Q(i, .5, .34), Q(i, .62, .5), Q(i, .5, .66), Q(i, .38, .5)], [(0, 1, 2, 3)], AZ)
            for sx in (-1, 1):
                for sy in (-1, 1): c = lambda u, v: Q(i, .5 + sx * u, .5 + sy * v); V = [c(.13, .17), c(.36, .20), c(.44, .42), c(.18, .36)]; b.add(V, [(0, 1, 2, 3) if sx * sy > 0 else (3, 2, 1, 0)], AZ)
            b.add([Q(i, -.02, 0), Q(i, .02, 0), Q(i, .02, 1), Q(i, -.02, 1)], [(0, 1, 2, 3)], AZ)
        for z in (z0 - .0008, z0 + h): b.revolve([(.03346, z), (.03346, z + .0009)], AZ, n, 'z', tuple(at))
    if vitrine:
        if L == 0: volta(b, 'Jesuíno', 'pacifico', rl, .0560, .0285, BR, gira, .0007, .12, at, 1, .0755)
        return
    if L == 0:
        for a in (gira, gira + math.pi): volta(b, 'Jesuíno', 'pacifico', rl, .0585, .0265, AZ, a + .045, .0003, .12, at, 1, .0735); volta(b, 'Jesuíno', 'pacifico', rl, .0600, .0265, BR, a, .0007, .12, at, 2, .0735); volta(b, 'GUARANÁ', 'bungee', rl, .0818, .0066, BR, a, .0004, 0, at, 1); volta(b, 'O COR-DE-ROSA DO MARANHÃO', 'bungee', rl, .0365, .0037, BR, a, .0004, 0, at, 1)
        b.box(tuple(at + (0, -.006, .1182)), (.011, .021, .0012), LATA, .0005, 1); b.tube([tuple(at + (.0055 * math.cos(w), -.010 + .0075 * math.sin(w), .1192)) for w in np.arange(13) * TAU / 12], .0008, LATA, 4)


def guaravila(L): P = Prefab(.08, .08, .185, seed=1); copinho(P.b, L); P.x['air'] = 0; return P
def jesuino(L): P = Prefab(.07, .07, .123, seed=2); lata(P.b, L); P.x['air'] = 0; return P


# ------------------------------------------------------------------ who sells them
def isopor(L):
    """The vendor's corner: a styrofoam cooler on a crate, open and full of ice, the prices on cardboard, a striped parasol over it."""
    P = Prefab(2.3, 2.3, 2.7, seed=3); b, rg = P.b, P.rg; IS = Mat('eef2f1', .85); IS2 = Mat('d9e0e0', .9); GE = Mat('dff1f8', .12); PAU = Mat('9a6c3e', .85); PAP = Mat('b98f5c', .95); z = .36
    for i in range(3): b.box((0, -.24, .06 + .12 * i), (.74, .02, .085), PAU); b.box((0, .24, .06 + .12 * i), (.74, .02, .085), PAU); [b.box((s * .36, 0, .06 + .12 * i), (.02, .5, .085), PAU) for s in (-1, 1)] if L < 2 else None
    P.solid(0, 0, 0, .78, .54, .80)
    for s in (-1, 1): b.box((0, s * .205, z + .20), (.68, .05, .40), IS, .012 if L == 0 else 0, 1); b.box((s * .315, 0, z + .20), (.05, .36, .40), IS, .012 if L == 0 else 0, 1)
    b.box((0, 0, z + .10), (.60, .38, .2), GE); b.box((-.02, .37, z + .30), (.68, .06, .46), IS2, .014 if L == 0 else 0, 1, rot=np.array([[1, 0, 0], [0, math.cos(.32), -math.sin(.32)], [0, math.sin(.32), math.cos(.32)]]))
    if L < 2:
        if L == 0: [b.box((rg.uniform(-.27, .27), rg.uniform(-.16, .16), z + rg.uniform(.20, .31)), tuple(rg.uniform(.035, .06, 3)), GE, .005, 1, rot=mv(rx=rg.uniform(0, 90), rz=rg.uniform(0, 90))[:3, :3]) for _ in range(46)]
        for i in range(5): copinho(b, L, (-.25 + .115 * i, -.10, z + .235), False, rg.uniform(-.5, .5), True); lata(b, L, (-.22 + .115 * i, .055, z + .235), rg.uniform(-.5, .5), True)
        copinho(b, L, (.24, -.205, z + .40), True, .3, L == 0); lata(b, L, (-.25, -.205, z + .40), -.2, L == 0)
        F = Face(b, (-.33, -.262, .03), (1, 0, 0), L); F.box(0, 0, .66, .30, 0, .008, PAP); d = .0092
        if L == 0: plano(b, 'GELADINHO!', 'bungee', F, .33, .252, .052, VM, d, .60); plano(b, 'Guaravila', 'lobster', F, .19, .165, .072, PTO, d, .30); plano(b, 'R$ 4', 'bungee', F, .52, .165, .050, VM, d, .18); plano(b, 'Jesuíno', 'pacifico', F, .19, .070, .085, ROSA2, d, .30); plano(b, 'R$ 6', 'bungee', F, .52, .070, .050, VM, d, .18)
    # parasol
    x, y = .50, .34; b.tube([(x, y, 0), (x - .04, y - .03, 2.28)], .022, Mat('e8e6df', .5), 8 if L == 0 else 4); b.revolve([(0, 0), (.24, 0), (.24, .05), (.05, .09), (0, .09)], Mat('6b7278', .8), 14 if L == 0 else 6, 'z', (x, y, 0)); P.solid(x, y, 0, .1, .1, 2.2); n = [16, 8, 8][L]; c = np.array((x - .05, y - .05, 2.02)); A = np.arange(n) * TAU / n
    for i in range(n): p, q = A[i], A[(i + 1) % n]; m = (ROSA if (i * 8 // n) % 2 else AM); R_ = lambda w, r, h: tuple(c + (r * math.cos(w), r * math.sin(w), h)); b.add([R_(p, 1.12, 0), R_(q, 1.12, 0), R_(q, .62, .22), R_(p, .62, .22), tuple(c + (0, 0, .34)), R_(p, 1.13, -.13), R_(q, 1.13, -.13)], [(0, 1, 2, 3), (3, 2, 4), (5, 6, 1, 0), (3, 2, 1, 0), (4, 2, 3), (0, 1, 6, 5)], m)
    if L == 0: [b.tube([tuple(c + (0, 0, .30)), tuple(c + (1.1 * math.cos(w), 1.1 * math.sin(w), -.01))], .006, FOIL, 4) for w in A[::2]]
    P.light((0, -.5, 1.9), 'fff0d8', 5); return P


def geladeira_g(L):
    """Upright fridge at the door of a bar: shelves of pink cans and little cups, the brand on top, lit from inside."""
    P = Prefab(.74, .72, 2.06, seed=4); b, rg = P.b, P.rg; COR = Mat('f3f4f2', .4); PR = Mat('2a2d31', .5); W, D, H = .72, .66, 2.02; P.solid(0, 0, 0, W, D, H); y0 = -D / 2
    b.box((0, .02, .10), (W, D - .04, .2), PR); [b.box((s * (W / 2 - .025), 0, 1.0), (.05, D, 1.62), COR, .008 if L == 0 else 0, 1) for s in (-1, 1)]; b.box((0, D / 2 - .02, 1.0), (W, .04, 1.62), COR); b.box((0, 0, 1.90), (W, D, .24), ROSA, .012 if L == 0 else 0, 1); b.box((0, D / 2 - .05, 1.0), (W - .1, .01, 1.58), Mat('dfeef4', .5))
    [b.box((s * (W / 2 - .055), y0 + .05, 1.0), (.012, .02, 1.56), Mat('eaf6ff', .4, 0, 'lamp')) for s in (-1, 1)]; ZS = [.24, .55, .86, 1.17, 1.48]
    for j, z in enumerate(ZS):
        b.box((0, .0, z), (W - .1, D - .12, .012), FOIL)
        if L == 2: b.box((0, -.10, z + .07), (W - .14, .2, .12), ROSA if j % 2 else AM); continue
        for i in range(7):
            x = -.255 + .085 * i
            (lata if j % 2 else copinho)(b, L, (x, -.22, z + .006), *(() if j % 2 else (False,)), gira=rg.uniform(-.35, .35), vitrine=True)
    for s in (-1, 1): b.box((s * (W / 2 - .02), y0 - .012, .99), (.04, .028, 1.60), PR, .006 if L == 0 else 0, 1)
    for z in (.20, 1.77): b.box((0, y0 - .012, z), (W, .028, .04), PR)
    b.box((W / 2 - .045, y0 - .045, 1.05), (.018, .02, .36), FOIL, .006 if L == 0 else 0, 1)
    if L == 0: F = Face(b, (-W / 2, y0, 0), (1, 0, 0), L); plano(b, 'Jesuíno', 'pacifico', F, .19, 1.895, .150, BR, .004, .28); plano(b, 'Guaravila', 'lobster', F, .53, 1.895, .105, AM, .004, .30); b.box((.005, y0 - .003, 1.90), (.004, .006, .13), BR)
    P.light((0, y0 - .3, 1.3), 'f2f8ff', 4); return P


REG = dict(guaravila=guaravila, jesuino=jesuino, isopor=isopor, geladeira_g=geladeira_g)
if __name__ == '__main__': run(REG)
