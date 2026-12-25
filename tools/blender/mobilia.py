"""Furniture for big rooms: the ship, restaurants, bars, theatres, shops. Front = -Y, origin on the floor. python tools/blender/mobilia.py names --preview | all --out assets-src/b/mobilia.glb"""
from casa import *

VELV, RED_ = Mat('7d1f2a', .85), Mat('b3262d', .5); CHR = Mat('d6dadd', .16, .95); INX = Mat('bfc5c9', .3, .85); GLS = Mat('dfeef0', .05, 0, 'glass'); LEDW, LEDC = Mat('fff1d2', .4, 0, 'lamp'), Mat('7fe3ff', .4, 0, 'lamp'); LINEN = Mat('f6f3ea', .85); WHTS = Mat('f7f7f3', .4, 0, 'sign'); CERA = Mat('fbfaf6', .16); RUBB = Mat('26282b', .9); ENG, ENG2 = Mat('7fa394', .5, .15), Mat('5d7f72', .5, .2); YEL = Mat('f0b323', .5); MAH = grain('5a2418', 'x', .32); MAHZ = grain('5a2418', 'z', .32)
C6 = ('d94a3a', 'f2b52a', '3fa35c', '2f7fc1', '8e4fb0', 'ef7f2d')


def placa(b, P, x0, x1, m, edge=None):
    """A plate cut along the outline P (y, z), standing between x0 and x1."""
    n = len(P); a = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n)); P = P if a > 0 else P[::-1]
    b.add([(x1, y, z) for y, z in P], [tuple(range(n))], m); b.add([(x0, y, z) for y, z in P], [tuple(range(n))[::-1]], m); V = [(x, y, z) for x in (x0, x1) for y, z in P]; b.add(V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], edge or m)


def garrafa(b, p, L, c, h=.28, r=.036):
    n = N(L, 10, 6, 4); b.revolve([(0, 0), (r, 0), (r, h * .60), (r * .42, h * .78), (r * .38, h * .95), (r * .46, h), (0, h)], Mat(c, .08), n, 'z', p)
    if L == 0: b.revolve([(r + .0012, h * .16), (r + .0012, h * .46)], PAPERW, n, 'z', p)


def copo(b, p, L, h=.12, r=.032, m=None): n = N(L, 10, 6, 4); b.revolve([(0, .002), (r * .8, .002), (r, h), (r * .93, h), (r * .72, .012), (0, .012)], m or GLS, n, 'z', p)
def prato(b, p, L, c, r=.13):
    n = N(L, 18, 9, 6); b.revolve([(0, .004), (r * .62, .004), (r, .020), (r * .97, .024), (r * .6, .010), (0, .010)], CERA, n, 'z', p)
    if c and L < 2: b.revolve([(0, .044), (r * .30, .038), (r * .5, .010)], Mat(c, .8), n, 'z', p)


# ------------------------------------------------------------------ games
def fliper(L):
    P, b = new(.74, .90, 1.82); lado = [(.42, 0), (.42, 1.80), (-.12, 1.82), (-.30, 1.74), (-.31, 1.58), (-.12, 1.52), (.02, 1.06), (-.36, .97), (-.42, .86), (-.34, .78), (-.30, 0)]
    for s in (-1, 1): placa(b, lado, s * .355 - .015, s * .355 + .015, FAB, INKC)
    b.box((0, .06, .40), (.68, .70, .80), INKC); b.box((0, .20, 1.30), (.68, .42, .98), INKC); Q = lambda y0, z0, y1, z1, m, w=.34, o=0: b.add([(-w, y0 - o, z0), (w, y0 - o, z0), (w, y1 - o, z1), (-w, y1 - o, z1)], [(0, 1, 2, 3)], m)
    Q(.02, 1.06, -.12, 1.52, BLKG); Q(.004, 1.10, -.108, 1.48, SCREEN, .28, .010); Q(-.31, 1.58, -.30, 1.74, Mat('ffd257', .4, 0, 'sign'), .335, .004); Q(-.42, .86, -.36, .97, FAB2, .34, .001); Q(-.36, .97, .02, 1.06, FAB2, .34, .0)
    if L < 2:
        n = N(L, 10, 6, 4)
        for x in (-.18, .16): b.tube([(x - .06, -.20, 1.01), (x - .06, -.21, 1.09)], .008, CHR, 5); b.sphere((x - .06, -.212, 1.105), .021, RED_, N(L, 6, 4, 3), n); [b.revolve([(0, 0), (.013, 0), (.013, .012), (0, .014)], Mat(C6[(i + int(x > 0)) % 6], .3), n, 'z', (x + .02 + .035 * (i % 3), -.19 - .04 * (i // 3) + .012 * (i % 3), 1.012)) for i in range(6 if L == 0 else 3)]
        b.box((0, -.302, .44), (.30, .012, .34), INX, B3(L, .006)); [b.box((x, -.311, .50), (.012, .006, .05), Mat('ff8a3a', .4, 0, 'lamp')) for x in (-.06, .06)]; text(b, 'FLIPERAMA', .085, INKC, mv(0, -.3145, 1.627, rx=-3) @ RX) if L == 0 else None
    P.solid(0, .02, 0, .74, .82, 1.8); P.light((0, -.4, 1.4), '9fdcff', 3); return P


def sinuca(L):
    P, b = new(2.7, 1.5, .88); feltro = Mat('1f7a4d', .95); b.box((0, 0, .76), (2.46, 1.30, .05), feltro); b.box((0, 0, .68), (2.56, 1.38, .12), MAH, B3(L, .02), 2)
    for s in (-1, 1): b.box((0, s * .70, .80), (2.70, .14, .09), MAH, B3(L, .02), 2); b.box((s * 1.28, 0, .80), (.14, 1.30, .09), MAH, B3(L, .02), 2); [b.box((s * .92, t * .46, .31), (.17, .17, .62), MAHZ, B3(L, .02), 2) for t in (-1, 1)]
    if L < 2:
        n = N(L, 12, 7, 4); [b.revolve([(0, 0), (.06, 0), (.06, .004), (0, .004)], RUBB, n, 'z', (x * 1.19, y * .61, .845)) for x in (-1, 0, 1) for y in (-1, 1)]; [b.sphere((x, y, .815), .028, Mat(c, .1), N(L, 6, 4, 3), n) for (x, y), c in zip(((-.7, 0), (.62, 0), (.68, .034), (.68, -.034), (.74, .068), (.74, 0), (.74, -.068), (-.1, .3)), ('fbfaf2', 'd94a3a', 'f2b52a', '2f7fc1', '26282b', '3fa35c', 'ef7f2d', '8e4fb0'))]
        b.tube([(-1.1, -.42, .90), (.36, -.22, .845)], .010, WL, 6)
    P.solid(0, 0, 0, 2.7, 1.5, .84); return P


# ------------------------------------------------------------------ eating and drinking
def mesa_red(L):
    """Round restaurant table, laid for four."""
    P, b = new(1.3, 1.3, 1.02); n = N(L, 40, 18, 8); t = np.linspace(0, TAU, n + 1); R = [(.0, .762, 0), (.62, .762, 0), (.628, .752, 0), (.635, .60, .010), (.645, .42, .030), (.655, .26, .045)]
    b.grid(np.array([[((r + w * math.cos(a * 11)) * math.cos(a), (r + w * math.cos(a * 11)) * math.sin(a), z) for a in t] for r, z, w in R]), LINEN, flip=False); b.revolve([(0, 0), (.26, 0), (.26, .02), (.05, .05), (.04, .74), (0, .74)], INKC, N(L, 16, 8, 5), 'z')
    for i in range(4 if L < 2 else 0):
        a = i * TAU / 4; c, s = math.cos(a), math.sin(a); prato(b, (.43 * c, .43 * s, .763), L, ('c8743a', '6b8f3a', 'e0b84a', 'b5462f')[i]); copo(b, (.30 * math.cos(a + .52), .30 * math.sin(a + .52), .763), L, .15)
        if L == 0: [b.box((.43 * c - s * k, .43 * s + c * k, .767), (.018, .19, .004), CHR, 0, 1, rot=mv(rz=math.degrees(a) + 90)[:3, :3]) for k in (-.17, .17)]
    if L < 2: b.revolve([(0, 0), (.04, 0), (.05, .06), (.035, .12), (.030, .12), (.0, .03)], CERA, N(L, 12, 7, 4), 'z', (0, 0, .763)); [leafblade(b, (0, 0, .86), (.10 * math.cos(q), .10 * math.sin(q), 1.0), .022, LEAFM, L, .03) for q in np.arange(5) * TAU / 5]; [b.sphere((.05 * math.cos(q), .05 * math.sin(q), .97), .026, Mat(k, .7), 4, 7) for q, k in zip(np.arange(4) * TAU / 4 + .4, ('f4f1ea', 'ef6f5a', 'f2c230', 'f4f1ea'))]
    P.solid(0, 0, 0, 1.26, 1.26, .77); return P


def bufe(L):
    """Buffet island: hot trays under a glass guard with warm lamps."""
    P, b = new(3.3, 1.2, 1.62, seed=8); rg = P.rg; b.box((0, 0, .42), (3.2, 1.02, .84), WDZ, B3(L, .02), 2); b.box((0, 0, .875), (3.3, 1.2, .07), GRAN, B3(L, .015), 2); b.box((0, -.515, .10), (3.0, .012, .10), GOLD)
    comida = ('f4eedd', '4a2a1a', 'd9a441', '6b9a3a', 'c0392b', 'e8893a', 'efe2b0', '8a4a2a', 'f0c64a', '3f7a3a')
    for i in range(5):
        for s in (-1, 1):
            x, y = -1.28 + .64 * i, s * .27; b.box((x, y, .915), (.56, .44, .02), INX, B3(L, .006)); m = Mat(comida[i * 2 + (s > 0)], .75)
            if L == 2: b.box((x, y, .945), (.48, .36, .05), m); continue
            k = N(L, 9, 5, 3); u = np.linspace(-1, 1, k); G = np.array([[(x + .245 * p, y + .185 * q, .925 + .045 * (1 - p ** 4) * (1 - q ** 4) + float(rg.uniform(0, .018)) * (abs(p) < .9) * (abs(q) < .9)) for p in u] for q in u]); b.grid(G, m); L == 0 and b.tube([(x + .12, y - .06 * s, .97), (x + .21, y - .20 * s, 1.02)], .007, CHR, 5)
    for s in (-1, 1): b.box((0, s * .43, 1.28), (3.1, .008, .30), GLS, 0, 1, rot=mv(rx=-24 * s)[:3, :3]); b.tube([(-1.55, s * .33, .91), (-1.55, s * .33, 1.12), (-1.55, s * .49, 1.42)], .014, CHR, 6); b.tube([(1.55, s * .33, .91), (1.55, s * .33, 1.12), (1.55, s * .49, 1.42)], .014, CHR, 6)
    b.box((0, 0, 1.58), (3.2, .34, .06), INX, B3(L, .01)); [b.tube([(x, 0, .9), (x, 0, 1.56)], .018, CHR, 6) for x in (-1.55, 1.55)]; [b.box((x, 0, 1.547), (.40, .16, .012), LEDW) for x in (-1.28, -.64, 0, .64, 1.28)]; P.solid(0, 0, 0, 3.3, 1.2, .95); P.light((0, 0, 1.5), 'ffd9a0', 4); return P


def balcao_b(L):
    """Two and a half metres of bar with taps, glasses and a foot rail."""
    P, b = new(2.4, .78, 1.46); b.box((0, .04, .53), (2.4, .56, 1.06), WDZ, B3(L, .012)); [b.box((x, -.245, .55), (.52, .012, .70), MAH, B3(L, .004)) for x in (-.88, -.29, .30, .89)]; b.box((0, -.01, 1.09), (2.4, .74, .06), MAH, B3(L, .02), 3); b.box((0, -.248, .965), (2.4, .010, .028), LEDW)
    b.tube([(-1.2, -.38, .17), (1.2, -.38, .17)], .021, GOLD, N(L, 9, 6, 4)); [b.tube([(x, -.38, .17), (x, -.24, .17)], .012, GOLD, 5) for x in (-.8, 0, .8)]
    if L < 2:
        b.box((.55, .16, 1.125), (.62, .24, .01), INX); b.tube([(.36, .16, 1.12), (.36, .16, 1.34), (.74, .16, 1.34), (.74, .16, 1.12)], .030, GOLD, N(L, 9, 6, 4)); [(b.tube([(x, .13, 1.34), (x, .05, 1.33), (x, .04, 1.27)], .010, CHR, 5), b.tube([(x, .13, 1.36), (x, .10, 1.46)], .013, Mat(c, .4), 5)) for x, c in ((.44, 'c0392b'), (.55, 'f2b52a'), (.66, '2f6b3a'))]
        for x, y, c in ((-.92, -.10, 'e8a62e'), (-.62, .02, 'd9653a'), (-.20, -.12, 'f3ecd2')): copo(b, (x, y, 1.12), L, .15, .036); b.revolve([(0, .02), (.024, .02), (.031, .11), (0, .11)], Mat(c, .3), N(L, 9, 6, 4), 'z', (x, y, 1.12))
    P.solid(0, .03, 0, 2.4, .68, 1.12); return P


def prat_bar(L):
    P, b = new(2.4, .42, 2.35, seed=3); rg = P.rg; b.box((0, .02, .46), (2.4, .38, .92), WDZ, B3(L, .012)); b.box((0, -.01, .945), (2.44, .42, .05), GRAN, B3(L, .01)); b.box((0, .19, 1.62), (2.4, .02, 1.34), Mat('8fa3ab', .06, .9)); [b.box((s * 1.18, .06, 1.62), (.05, .28, 1.34), WDZ, B3(L, .006)) for s in (-1, 1)]; b.box((0, .06, 2.31), (2.44, .32, .07), WDZ, B3(L, .01)); [b.box((x, -.176, .46), (.72, .012, .74), MAH, B3(L, .004)) for x in (-.78, 0, .78)]
    Z = (.972, 1.36, 1.74); [(b.box((0, .07, z - .012), (2.3, .24, .018), GLS), b.box((0, .175, z + .004), (2.26, .014, .012), LEDW)) for z in Z[1:]]
    if L < 2:
        for z in Z:
            x = -1.08
            while x < 1.08: garrafa(b, (x, .07 + float(rg.uniform(-.03, .03)), z), L, ('6b3a16', '1f4a2a', 'c98a2e', 'e9e4d2', '7a1f26', '2f6f9a', 'b9d3c2')[int(rg.integers(7))], float(rg.uniform(.23, .33)), float(rg.uniform(.030, .040))); x += float(rg.uniform(.085, .13)) * (1 if L == 0 else 2)
    P.solid(0, 0, 0, 2.4, .42, 2.3); P.light((0, -.3, 1.7), 'ffd9a0', 3.5); return P


def banqueta(L):
    P, b = new(.42, .42, .80); n = N(L, 20, 10, 6); b.revolve([(0, 0), (.20, 0), (.20, .012), (.04, .035), (.028, .06), (.028, .70), (0, .70)], CHR, n, 'z'); b.revolve([(0, .70), (.18, .70), (.195, .725), (.195, .765), (.17, .795), (0, .80)], FAB, n, 'z'); b.revolve([(.150, .28), (.162, .268), (.174, .28), (.162, .292), (.150, .28)], CHR, n, 'z'); L < 2 and [b.tube([(.028 * math.cos(a), .028 * math.sin(a), .28), (.155 * math.cos(a), .155 * math.sin(a), .28)], .008, CHR, 4) for a in np.arange(3) * TAU / 3]; P.solid(0, 0, 0, .34, .34, .78); return P


def fogao_i(L):
    """Professional range under its hood, pans on the fire."""
    P, b = new(2.5, 1.05, 2.35); b.box((0, .05, .45), (2.4, .85, .82), INX, B3(L, .012)); b.box((0, .05, .885), (2.42, .88, .05), INX, B3(L, .008)); b.box((0, .06, .915), (2.2, .72, .012), RUBB)
    if L < 2:
        n = N(L, 16, 9, 5); [b.box((x, -.385, .42), (.66, .02, .50), Mat('9aa1a6', .35, .8), B3(L, .008)) for x in (-.78, 0, .78)]; [b.tube([(x - .24, -.42, .62), (x + .24, -.42, .62)], .012, CHR, 5) for x in (-.78, 0, .78)]; [b.revolve([(0, 0), (.026, 0), (.022, .03), (0, .03)], RED_, 7, 'y', (x, -.40, .79)) for x in np.linspace(-1.05, 1.05, 8)]
        for x, y, r, h, c in ((-.85, .16, .20, .26, None), (-.32, -.08, .16, .10, 'c0532a'), (.22, .20, .22, .30, None), (.80, -.05, .18, .08, 'e0b84a')): b.revolve([(0, 0), (r, 0), (r, h), (r - .008, h), (r - .008, .01), (0, .01)], CHR, n, 'z', (x, y, .93)); c and b.revolve([(0, h * .6), (r - .01, h * .6)], Mat(c, .6), n, 'z', (x, y, .93)); b.tube([(x, y - r, .93 + h * .8), (x, y - r - .18, .95 + h * .8)], .010, INKC, 5)
    b.add([(x, y, z) for z, k, q in ((1.72, 1.24, .52), (2.02, .70, .30), (2.35, .70, .30)) for x, y in ((-k, -q + .06), (k, -q + .06), (k, q), (-k, q))], [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(2) for j in range(4)], INX); b.box((0, .05, 1.735), (2.2, .8, .01), INKC); [b.box((x, .05, 1.725), (.5, .10, .02), LEDW) for x in (-.6, .6)]; P.solid(0, .05, 0, 2.4, .9, .95); P.light((0, 0, 1.6), 'fff0d0', 3.5); return P


def bancada_i(L):
    P, b = new(2.2, .8, 1.12); b.box((0, 0, .88), (2.2, .80, .04), INX, B3(L, .008)); b.box((0, 0, .26), (2.1, .70, .03), INX); [b.box((x, y, .44), (.045, .045, .88), INX) for x in (-1.04, 1.04) for y in (-.35, .35)]
    if L < 2:
        n = N(L, 12, 7, 4); b.box((-.55, -.02, .912), (.52, .34, .024), WL, B3(L, .006)); [b.sphere((-.66 + .09 * i, .02 - .03 * (i % 2), .955), .036, Mat(c, .5), N(L, 6, 4, 3), n) for i, c in enumerate(('d9372a', 'd9372a', '6b9a3a', 'f0e6d2'))]; b.box((-.42, -.10, .930), (.26, .035, .006), CHR); [b.revolve([(0, 0), (.13, 0), (.17, .10), (.16, .10), (.12, .01), (0, .01)], CHR, n, 'z', (x, .08, .90)) for x in (.10, .50)]; [b.revolve([(0, .07), (.15, .07)], Mat(c, .7), n, 'z', (x, .08, .90)) for x, c in ((.10, '6b9a3a'), (.50, 'e8893a'))]; [b.revolve([(0, 0), (.16, 0), (.16, .22), (0, .22)], CHR, n, 'z', (x, 0, .28)) for x in (-.7, -.25, .3, .75)]
    P.solid(0, 0, 0, 2.2, .8, .92); return P


# ------------------------------------------------------------------ show
def poltronas(L, n=5):
    """Row of theatre seats, folded up for nobody."""
    w = .56; P, b = new(w * n + .1, .72, 1.02)
    for i in range(n):
        x = (i - (n - 1) / 2) * w; cushion(b, (x, -.05, .42), (w - .07, .48, .13), FAB, L, .05); b.box((x, .235, .70), (w - .06, .12, .58), FAB, .05 if L == 0 else .02 if L == 1 else 0, 3 if L == 0 else 1, rot=mv(rx=-9)[:3, :3]); L < 2 and b.box((x, .305, .62), (w - .05, .03, .52), WD, B3(L, .01), 1, rot=mv(rx=-9)[:3, :3])
    for i in range(n + 1): x = (i - n / 2) * w; b.box((x, -.01, .60), (.055, .46, .05), WD, B3(L, .012), 2); b.box((x, .06, .29), (.035, .30, .58), INKC)
    P.solid(0, .05, 0, w * n, .6, .98); return P


def piano(L):
    """Grand piano with its lid up."""
    P, b = new(1.56, 2.0, 1.72); n = N(L, 26, 13, 7); t = np.linspace(0, 1, n); reta = [(-.75, -.72), (.75, -.72)]; curva = [(.75 - 1.02 * u ** 1.6, -.72 + 1.72 * (math.sin(u * math.pi * .5) ** .85) + .10 * math.sin(u * math.pi)) for u in t]; O = reta + curva[1:] + [(-.75, .86)]
    b.extrude(O, .62, .96, BLKG, cap_top=False, cap_bottom=True); I = [(x * .95, y * .95 + .02) for x, y in O]; b.extrude(I, .90, .905, Mat('c98a3a', .4, .5), cap_top=True); b.box((0, -.84, .70), (1.50, .26, .07), BLKG, B3(L, .012), 2); b.box((0, -.83, .745), (1.24, .15, .018), CERA)
    if L < 2: [b.box((-.60 + .0245 * i, -.80, .762), (.013, .09, .018), INKC) for i in range(50) if i % 7 not in (2, 6)]; b.box((0, -.66, 1.06), (.72, .02, .24), BLKG, B3(L, .006), 1, rot=mv(rx=-14)[:3, :3]); [b.box((x, -.672, 1.06), (.21, .004, .19), PAPERW, 0, 1, rot=mv(rx=-14)[:3, :3]) for x in (-.12, .12)]
    M = mv(-.75, 0, .965, ry=-34); q = Builder(); q.extrude([(x + .75, y) for x, y in O], 0, .022, BLKG, cap_top=True, cap_bottom=True); b.merge(q, M); b.tube([(.55, .05, .92), (.30, .05, 1.60)], .011, INKC, 5); [b.revolve([(0, 0), (.035, 0), (.045, .08), (.038, .5), (.07, .62), (0, .62)], BLKG, N(L, 12, 7, 5), 'z', p) for p in ((-.62, -.58, 0), (.62, -.58, 0), (-.46, .74, 0))]; b.box((0, -.56, .14), (.22, .05, .28), BLKG); [b.box((x, -.62, .06), (.03, .12, .015), GOLD) for x in (-.06, 0, .06)]
    P.solid(0, -.1, 0, 1.5, 1.6, .98); return P


def banco_p(L): P, b = new(.8, .36, .52); cushion(b, (0, 0, .47), (.78, .34, .10), VELV, L, .035); legs(b, .76, .32, .42, .02, BLKG, L); P.solid(0, 0, 0, .78, .34, .5); return P


def caixa_som(L):
    P, b = new(.62, .56, 1.5); b.box((0, 0, .75), (.60, .54, 1.48), RUBB, B3(L, .02), 2); n = N(L, 22, 11, 6)
    for z, r in ((.42, .23), (.94, .18), (1.28, .07)): b.revolve([(0, .035), (r * .28, .03), (r * .34, .055), (r * .86, .008), (r * .93, 0), (r, -.012), (r, 0)], INKC, n, 'y', (0, -.272, z), flip=None); L == 0 and b.revolve([(r, -.004), (r * 1.06, -.010), (r * 1.06, .01)], INX, n, 'y', (0, -.272, z))
    P.solid(0, 0, 0, .6, .54, 1.48); return P


def microfone(L): P, b = new(.40, .40, 1.62); n = N(L, 14, 8, 5); b.revolve([(0, 0), (.17, 0), (.17, .015), (.02, .03), (.011, .05), (.011, 1.46), (0, 1.46)], INKC, n, 'z'); b.tube([(0, 0, 1.46), (0, -.07, 1.55)], .013, INKC, 6); b.sphere((0, -.085, 1.572), .032, INX, N(L, 7, 5, 3), n); P.solid(0, 0, 0, .12, .12, 1.5); return P


def globo(L):
    """Mirror ball; hangs from the origin."""
    P, b = new(.7, .7, 1.1, air=1); b.tube([(0, 0, 0), (0, 0, -.42)], .008, INKC, 5); r, u, v = .32, N(L, 14, 8, 5), N(L, 28, 14, 8)
    for i in range(u):
        for j in range(v):
            a0, a1, t0, t1 = [math.pi * (i + k) / u for k in (.04, .96)] + [TAU * (j + k) / v for k in (.04, .96)]; g = lambda a, t: (r * math.sin(a) * math.cos(t), r * math.sin(a) * math.sin(t), -.74 + r * math.cos(a)); b.add([g(a1, t0), g(a1, t1), g(a0, t1), g(a0, t0)], [(0, 1, 2, 3)], Mat('eef3f6', .05, .95) if (i * 7 + j * 3) % 5 else Mat('c9d4dc', .12, .95))
    P.light((0, 0, -.74), 'dfe9ff', 6); return P


# ------------------------------------------------------------------ the ship at work
def motor_n(L):
    """Medium-speed diesel engine, nine cylinders, with its walkway. Lies along X."""
    P, b = new(8.6, 3.2, 3.5); n = N(L, 20, 10, 6); b.box((0, 0, .45), (8.0, 1.9, .90), ENG2, B3(L, .05), 2); b.box((-.25, 0, 1.35), (7.3, 1.5, 1.0), ENG, B3(L, .06), 2); b.box((-.25, 0, 2.02), (7.3, 1.1, .40), ENG, B3(L, .05), 2)
    for i in range(9):
        x = -3.45 + .80 * i; b.box((x, 0, 2.42), (.66, .92, .46), ENG, B3(L, .05), 2); L < 2 and [b.revolve([(0, 0), (.055, 0), (.055, .05), (.03, .06), (.03, .10), (0, .10)], INX, N(L, 8, 5, 4), 'z', (x + .2 * a, .28 * c, 2.65)) for a in (-1, 1) for c in (-1, 1)]; b.box((x, -.775, 1.36), (.52, .05, .60), ENG2, B3(L, .02)); L == 0 and [b.revolve([(0, 0), (.022, 0), (.022, .02), (0, .02)], INX, 6, 'y', (x + .22 * a, -.805, 1.36 + .25 * c)) for a in (-1, 1) for c in (-1, 1)]; b.tube([(x, .40, 2.40), (x, .82, 2.46), (x, .95, 2.70)], .085, Mat('8a5a3a', .7, .4), N(L, 9, 6, 4))
    b.tube([(-3.7, .98, 2.86), (3.6, .98, 2.86)], .24, Mat('b9b2a2', .8), n); b.tube([(-3.6, -.86, 2.05), (3.4, -.86, 2.05)], .07, YEL, N(L, 10, 6, 4)); b.tube([(-3.6, -.92, .98), (3.4, -.92, .98)], .055, Mat('2f7fc1', .4), N(L, 10, 6, 4)); b.tube([(-3.6, -.92, .82), (3.4, -.92, .82)], .055, Mat('3fa35c', .4), N(L, 10, 6, 4))
    b.revolve([(0, -.35), (.62, -.35), (.80, -.10), (.80, .30), (.52, .42), (0, .42)], ENG2, n, 'x', (3.95, 0, 1.25)); b.revolve([(0, -.30), (.42, -.30), (.62, .05), (.55, .40), (0, .45)], INX, n, 'x', (-4.0, .30, 2.45)); b.tube([(-4.0, .98, 2.86), (-4.05, .98, 3.45)], .24, Mat('b9b2a2', .8), n)
    if L < 2: [b.box((x, -1.48, .62 if False else 1.02), (.05, .05, 1.06), YEL) for x in np.linspace(-3.9, 3.7, 7)]; [b.tube([(-3.9, -1.48, z), (3.7, -1.48, z)], .02, YEL, 5) for z in (1.05, 1.54)]; b.box((-.1, -1.22, .48), (7.7, .56, .05), INX); [b.revolve([(0, 0), (.07, 0), (.07, .03), (0, .03)], CERA, n, 'y', (x, -.80, 1.86)) for x in (-3.2, -2.0, 1.6, 2.8)]
    P.solid(0, 0, 0, 8.4, 1.9, 2.7); P.solid(-.1, -1.2, 0, 7.8, .6, .5); return P


def painel_c(L):
    """Control desk with screens, switches and a radar."""
    P, b = new(2.4, .95, 1.36); lado = [(.40, 0), (.40, 1.12), (.22, 1.34), (.14, 1.32), (-.02, .98), (-.44, .86), (-.46, .80), (-.30, .74), (-.28, 0)]; placa(b, lado, -1.18, 1.18, Mat('d9dcdc', .5), Mat('e4e6e4', .5)); [placa(b, lado, s * 1.19 - .012, s * 1.19 + .012, INKC) for s in (-1, 1)]
    e = lambda x, u, v, w, h, m, o: b.add([(x + a * w / 2, .14 - (.14 + .02) * (1 - (v + c * h / 2)) - .002 * o - .92 * .012 * o * 0, .98 + .34 * (v + c * h / 2) + .001 * o) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], m)
    for x, m in ((-.82, SCREEN), (-.14, Mat('1c5c46', .2, 0, 'sign')), (.52, SCREEN)): e(x, 0, .52, .58, .82, BLKG, 2); e(x, 0, .52, .53, .72, m, 5)
    if L < 2:
        g = lambda x, y: (x, y, .98 - (-.02 - y) * .2857); [b.box((g(x, y)[0], y, g(x, y)[2] + .008), (.026, .026, .018), Mat(C6[(i * 3 + j) % 6], .4, 0, 'lamp' if (i + j) % 4 == 0 else 'generic')) for i, x in enumerate(np.linspace(-1.05, -.35, 9 if L == 0 else 4)) for j, y in enumerate((-.12, -.20, -.28))]; [(b.box((x, -.22, .935), (.10, .20, .012), INKC), b.tube([(x, -.20, .93), (x, -.24, 1.05)], .010, CHR, 5), b.sphere((x, -.242, 1.06), .024, RED_, 5, 8)) for x in (.05, .22)]; b.revolve([(0, 0), (.05, 0), (.05, .02), (.02, .04), (0, .05)], INKC, N(L, 12, 7, 4), 'z', (.70, -.20, .92)); b.tube(catmull([(.95, -.18, .93), (1.02, -.25, .99), (1.10, -.18, .93)], 5), .018, INKC, 6)
    P.solid(0, .03, 0, 2.4, .78, 1.1); P.light((0, -.4, 1.4), '8fd3ff', 3); return P


def leme(L):
    P, b = new(.78, .60, 1.34); b.box((0, .06, .46), (.40, .34, .92), Mat('e4e6e4', .5), B3(L, .03), 2); b.box((0, .02, .95), (.46, .42, .08), INKC, B3(L, .015)); n = N(L, 26, 13, 8); c = V3(0, -.20, 1.02); R = .33; b.tube([c + V3(R * math.cos(a), 0, R * math.sin(a)) for a in np.linspace(0, TAU, n + 1)], .019, MAH, N(L, 8, 5, 4)); b.tube([(0, -.24, 1.02), (0, .02, 1.02)], .035, GOLD, N(L, 10, 6, 4)); [b.tube([c, c + V3((R + .10) * math.cos(a), 0, (R + .10) * math.sin(a))], .012, MAH, 5) for a in np.arange(8 if L < 2 else 4) * TAU / (8 if L < 2 else 4)]; b.revolve([(0, 0), (.10, 0), (.12, .06), (.07, .12), (0, .13)], GOLD, n, 'z', (0, .08, .99)); P.solid(0, .05, 0, .42, .4, 1.0); return P


# ------------------------------------------------------------------ gym and spa
def esteira(L): P, b = new(.86, 1.9, 1.46); b.box((0, .02, .13), (.80, 1.76, .14), INKC, B3(L, .025), 2); b.box((0, .05, .205), (.52, 1.60, .012), RUBB); [b.tube([(s * .36, -.72, .15), (s * .36, -.62, 1.16), (s * .36, -.30, 1.10)], .026, INX, N(L, 9, 6, 4)) for s in (-1, 1)]; b.box((0, -.66, 1.28), (.78, .07, .34), INKC, B3(L, .02), 2, rot=mv(rx=18)[:3, :3]); b.box((0, -.622, 1.29), (.40, .008, .22), SCREEN, 0, 1, rot=mv(rx=18)[:3, :3]); P.solid(0, .02, 0, .82, 1.8, .22); P.solid(0, -.66, .2, .8, .14, 1.2); return P


def halteres(L):
    P, b = new(1.9, .62, 1.06); [b.tube([(s * .86, .22, 0), (s * .86, .10, 1.02)], .028, INKC, 6) for s in (-1, 1)]; [b.box((0, y, z), (1.84, .26, .03), INKC, 0, 1, rot=mv(rx=16)[:3, :3]) for y, z in ((-.04, .30), (.02, .62), (.08, .94))]; n = N(L, 12, 7, 4)
    if L < 2:
        for j, (y, z) in enumerate(((-.05, .36), (.01, .68), (.07, 1.0))):
            for i in range(7): x = -.78 + .26 * i; r = .058 + .006 * i - .010 * j; [b.revolve([(0, -.035), (r, -.035), (r, .035), (0, .035)], RUBB, n, 'y', (x, y + s * .085, z)) for s in (-1, 1)]; b.tube([(x, y - .08, z), (x, y + .08, z)], .015, CHR, 5)
    P.solid(0, .05, 0, 1.86, .5, 1.0); return P


def maca(L): P, b = new(.80, 2.0, .92); cushion(b, (0, .08, .70), (.74, 1.70, .10), CREAM, L, .035); cushion(b, (0, -.92, .71), (.32, .28, .09), CREAM, L, .04); legs(b, .68, 1.6, .66, .028, WL, L); b.box((0, .1, .22), (.60, 1.4, .03), WL); L < 2 and [b.revolve([(0, -.30), (.065, -.30), (.065, .30), (0, .30)], Mat(c, .95), N(L, 12, 7, 4), 'x', (0, y, .81)) for y, c in ((.72, 'f4f1ea'), (.58, '7fc3b8'))]; P.solid(0, 0, 0, .76, 1.95, .76); return P


# ------------------------------------------------------------------ shops and travel
def vitrine(L):
    P, b = new(1.6, .60, 1.12); b.box((0, 0, .34), (1.56, .56, .68), WDZ, B3(L, .012)); b.box((0, 0, .70), (1.6, .60, .035), GOLD, B3(L, .006)); b.box((0, 0, .722), (1.50, .52, .01), VELV); [b.box(c, s, GLS) for c, s in (((0, -.292, .90), (1.58, .008, .36)), ((0, .292, .90), (1.58, .008, .36)), ((-.792, 0, .90), (.008, .58, .36)), ((.792, 0, .90), (.008, .58, .36)), ((0, 0, 1.084), (1.6, .6, .008)))]; [b.box((sx * .79, sy * .29, .90), (.018, .018, .38), GOLD) for sx in (-1, 1) for sy in (-1, 1)]; b.box((0, .27, 1.07), (1.5, .02, .012), LEDW)
    if L < 2:
        n = N(L, 12, 7, 4)
        for i in range(6): x = -.62 + .25 * i; (b.box((x, 0, .775), (.09, .05, .10), Mat(('d9a0b0', 'a0c4d9', 'd9c48a')[i % 3], .08), B3(L, .01)), b.revolve([(0, 0), (.014, 0), (.014, .03), (0, .03)], GOLD, n, 'z', (x, 0, .825))) if i % 2 else b.tube([(x + .045 * math.cos(a), .045 * math.sin(a) * .5, .80 + .02 * math.sin(a)) for a in np.linspace(0, TAU, n + 1)], .006, GOLD, 5)
    P.solid(0, 0, 0, 1.6, .6, 1.08); P.light((0, 0, 1.0), 'ffe6b8', 2.5); return P


def arara_r(L):
    P, b = new(1.5, .56, 1.62, seed=4); rg = P.rg; [b.tube([(s * .70, 0, .06), (s * .70, 0, 1.58)], .017, CHR, 7) for s in (-1, 1)]; [b.tube([(s * .70, -.25, .04), (s * .70, .25, .04)], .017, CHR, 6) for s in (-1, 1)]; b.tube([(-.72, 0, 1.58), (.72, 0, 1.58)], .015, CHR, 7)
    for i in range(12 if L == 0 else 7 if L == 1 else 3):
        k = 12 if L == 0 else 7 if L == 1 else 3; x = -.60 + 1.2 * i / (k - 1); m = Mat(C6[int(rg.integers(6))] if i % 3 else ('f4f1ea', '26282b')[i % 2], .9); h = float(rg.uniform(.62, .78)); S = [(-.20, 1.44), (-.06, 1.50), (.06, 1.50), (.20, 1.44), (.24, 1.24), (.17, 1.22), (.17, 1.50 - h), (-.17, 1.50 - h), (-.17, 1.22), (-.24, 1.24)]; placa(b, S, x - .022, x + .022, m); L == 0 and b.tube([(x, 0, 1.50), (x, 0, 1.60)], .004, CHR, 4)
    P.solid(0, 0, 0, 1.46, .5, 1.6); return P


def manequim(L):
    """Shop dummy without a face, dressed in the two free colours."""
    P, b = new(.56, .42, 1.84); n, S = N(L, 18, 10, 6), Mat('efe9df', .35); el = lambda Z, m, x=0.: b.grid(np.array([[(x + rx * math.cos(a), y + ry * math.sin(a), z) for a in np.linspace(0, TAU, n + 1)] for z, rx, ry, y in Z]), m); b.revolve([(0, 0), (.19, 0), (.19, .012), (0, .02)], CHR, n, 'z')
    [el([(.02, .045, .10, -.03), (.09, .045, .06, .0), (.45, .062, .068, 0), (.52, .064, .070, 0)], S, s * .09) for s in (-1, 1)]; [el([(.46, .078, .082, 0), (.72, .088, .098, 0), (.92, .10, .115, 0)], FAB2, s * .088) for s in (-1, 1)]; el([(.88, .172, .118, 0), (.98, .175, .122, 0), (1.10, .150, .105, 0), (1.26, .182, .118, 0), (1.42, .195, .105, 0), (1.49, .10, .08, 0)], FAB); el([(1.48, .052, .055, 0), (1.56, .050, .055, 0)], S); b.sphere((0, 0, 1.70), .105, S, N(L, 10, 6, 4), n)
    [(b.tube([(s * .19, 0, 1.42), (s * .25, .0, 1.26), (s * .255, -.02, 1.16)], .052, FAB, N(L, 9, 6, 4)), b.tube([(s * .255, -.02, 1.17), (s * .24, -.09, .92)], .036, S, N(L, 9, 6, 4)), b.sphere((s * .238, -.10, .88), .040, S, 5, 8)) for s in (-1, 1)]; P.solid(0, 0, 0, .4, .3, 1.8); return P


def malas(L):
    P, b = new(1.05, .62, 1.02)
    for x, y, w, d, h, c in ((-.26, .06, .46, .27, .72, '2f6f9a'), (.27, .10, .40, .25, .60, 'd9653a'), (.10, -.18, .34, .22, .48, 'f2b52a')):
        b.box((x, y, h / 2 + .04), (w, d, h), Mat(c, .4), .05 if L == 0 else .02 if L == 1 else 0, 3 if L == 0 else 1)
        if L < 2: [b.box((x + w * k, y - d / 2 - .004, h / 2 + .04), (.012, .01, h * .86), Mat(c, .55)) for k in (-.3, -.1, .1, .3)]; b.tube([(x - w * .22, y + d * .3, h + .03), (x - w * .22, y + d * .3, h + .26), (x + w * .22, y + d * .3, h + .26), (x + w * .22, y + d * .3, h + .03)], .009, CHR, 5); [b.sphere((x + s * w * .38, y, .025), .025, RUBB, 4, 7) for s in (-1, 1)]
    P.solid(0, 0, 0, 1.0, .55, .75); return P


# ------------------------------------------------------------------ pool deck
def espreg(L, deitada=False):
    """Sun lounger; free colour on the mattress. The back is up, or down for somebody to lie on."""
    P, b = new(.70, 1.95, .92); k = N(L, 8, 5, 4)
    for s in (-1, 1): b.tube([(s * .30, -.92, .30), (s * .30, .30, .30), (s * .30, .92, .30 if deitada else .78)], .020, WHT, k); [b.tube([(s * .30, y, .30), (s * .31, y + d, 0)], .018, WHT, k) for y, d in ((-.74, -.05), (.24, .06))]
    b.tube([(-.30, -.92, .30), (.30, -.92, .30)], .020, WHT, k); b.tube([(-.30, .92, .30 if deitada else .78), (.30, .92, .30 if deitada else .78)], .020, WHT, k); z = .30 if deitada else .47; b.tube([(-.30, .52, z), (-.31, .72, 0), (.31, .72, 0), (.30, .52, z)], .016, WHT, k)
    cushion(b, (0, -.30, .355), (.56, 1.20, .075), FAB, L, .03); (b.box((0, .62, .355), (.56, .62, .075), FAB, B3(L, .03), 2), b.box((0, .80, .405), (.42, .22, .07), FAB2, B3(L, .03), 2)) if deitada else (b.box((0, .61, .60), (.56, .74, .075), FAB, B3(L, .03), 2, rot=mv(rx=37.5)[:3, :3]), b.box((0, .80, .79), (.42, .22, .08), FAB2, B3(L, .035), 2, rot=mv(rx=37.5)[:3, :3]))
    if L == 0: [b.box((0, -.86 + .28 * i, .394), (.565, .012, .004), FAB2) for i in range(5)]
    P.solid(0, -.3, 0, .62, 1.25, .38); P.solid(0, .6, 0, .62, .6, .38 if deitada else .8); return P


def bar_deck(L):
    """Poolside bar: tiled counter, stools apart, shelf of bottles, striped awning on four posts."""
    P, b = new(4.2, 3.0, 3.1, seed=9); rg = P.rg; k = N(L, 9, 6, 4)
    b.box((0, -.95, .52), (3.6, .42, 1.04), WHT, B3(L, .02)); b.box((0, -1.0, 1.07), (3.8, .62, .06), WL, B3(L, .02), 2); [b.box((s * 1.66, -.10, .52), (.30, 1.55, 1.04), WHT, B3(L, .02)) for s in (-1, 1)]; [b.box((s * 1.66, -.10, 1.07), (.44, 1.70, .06), WL, B3(L, .02), 2) for s in (-1, 1)]
    if L < 2:
        for i in range(12 if L == 0 else 6): w = 3.6 / (12 if L == 0 else 6); b.box((-1.8 + w * (i + .5), -1.166, .50), (w * .92, .014, .84), Mat(('1f9fb3', 'f2b52a', '2f9e57', 'f4f1ea')[i % 4], .3), B3(L, .004))
    b.box((0, 1.05, .95), (3.0, .40, 1.90), WL, B3(L, .015)); [b.box((0, .84, z), (2.84, .03, .44), Mat('17365c', .7)) for z in (.62, 1.12, 1.62)]
    if L < 2: [garrafa(b, (-1.28 + .215 * i, .92, z + .012), L, ('2f6b3a', 'b5462f', 'c9a24a', '1f5f7a', '7d2f5a')[int(rg.integers(5))], float(rg.uniform(.24, .33)), .034) for z in (.40, .90, 1.40) for i in range(13 if L == 0 else 7)]; [copo(b, (x, -1.05, 1.10), L, .15) for x in (-1.2, -.9, .3, 1.1)]; b.box((.75, -.92, 1.18), (.34, .26, .16), INX, B3(L, .01)); [b.sphere((-.3 + .10 * i, -.98 + .05 * (i % 2), 1.145), .045, Mat(c, .5), 6, 9) for i, c in enumerate(('f2b52a', '7fae3a', 'f2b52a', 'ef7f2d'))]
    [b.tube([(x, y, 0), (x, y, 2.72 if y < 0 else 2.98)], .035, WHT, k) for x in (-1.98, 1.98) for y in (-1.36, 1.32)]; n = 12 if L == 0 else 6 if L == 1 else 2; X = np.linspace(-2.1, 2.1, n + 1)
    for i in range(n):
        m = Mat(('f26a1b', 'f7f4ec')[i % 2], .85); q = [(X[i], -1.5, 2.66), (X[i + 1], -1.5, 2.66), (X[i + 1], 1.42, 3.04), (X[i], 1.42, 3.04)]; b.add(q, [(0, 1, 2, 3)], m); b.add([(x, y, z - .012) for x, y, z in q], [(3, 2, 1, 0)], m); xm = (X[i] + X[i + 1]) / 2; v = [(X[i], -1.5, 2.66), (X[i], -1.5, 2.46), (xm, -1.5, 2.40), (X[i + 1], -1.5, 2.46), (X[i + 1], -1.5, 2.66)]; b.add(v, [(0, 1, 2, 3, 4)], m); b.add([(x, y + .006, z) for x, y, z in v], [(4, 3, 2, 1, 0)], m)
    b.box((0, -1.38, 2.28), (2.3, .05, .34), Mat('17365c', .5), B3(L, .01)); L < 2 and text(b, 'BAR DA PISCINA', .19, Mat('ffd257', .4, 0, 'sign'), mv(0, -1.408, 2.20) @ RX, w=2.0)
    P.solid(0, -.95, 0, 3.7, .5, 1.08); P.solid(-1.66, -.1, 0, .36, 1.6, 1.08); P.solid(1.66, -.1, 0, .36, 1.6, 1.08); P.solid(0, 1.05, 0, 3.0, .42, 1.9); [P.solid(x, y, 0, .08, .08, 2.7) for x in (-1.98, 1.98) for y in (-1.36, 1.32)]; P.light((0, -.2, 2.5), 'ffe0a8', 5); return P


def dj(L):
    """Mixing desk with two decks, striped front and lights."""
    P, b = new(2.1, .85, 1.22); n = N(L, 26, 14, 7); b.box((0, .02, .50), (2.0, .66, 1.0), INKC, B3(L, .02)); b.box((0, 0, 1.02), (2.08, .78, .05), BLKG, B3(L, .01))
    for i in range(8 if L < 2 else 0): b.box((-.84 + .24 * i, -.325, .52), (.10, .012, .78), Mat(('ff5fa8', '5fd4ff', 'ffd257', '7fe3a0')[i % 4], .4, 0, 'lamp'), 0, 1, rot=mv(ry=18)[:3, :3])
    for s in (-1, 1):
        b.box((s * .62, -.02, 1.07), (.46, .40, .05), CHR, B3(L, .008)); b.revolve([(0, 0), (.165, 0), (.165, .016), (.02, .018), (0, .022)], Mat('14161a', .25), n, 'z', (s * .62 - .03, -.03, 1.096)); L < 2 and b.revolve([(0, 0), (.055, 0), (0, .002)], Mat(('f26a1b', '1f9fb3')[s > 0], .5), n, 'z', (s * .62 - .03, -.03, 1.1165)); L == 0 and b.tube([(s * .62 + .18, .12, 1.12), (s * .62 + .17, -.02, 1.13), (s * .62 + .09, -.10, 1.118)], .006, CHR, 5)
    b.box((0, -.01, 1.07), (.34, .44, .05), INKC, B3(L, .008))
    if L == 0: [b.revolve([(0, 0), (.012, 0), (.010, .02), (0, .022)], CHR, 8, 'z', (-.12 + .06 * i, .12 - .07 * j, 1.095)) for i in range(5) for j in range(3)]; [b.box((-.10 + .066 * i, -.14, 1.10), (.02, .05, .014), Mat(C6[i], .4)) for i in range(4)]
    P.solid(0, 0, 0, 2.06, .76, 1.1); P.light((0, -.6, .8), 'ff9ad0', 3); return P


# ------------------------------------------------------------------ gym
def bici_e(L):
    """Exercise bike."""
    P, b = new(.56, 1.16, 1.34); k = N(L, 9, 6, 4); n = N(L, 22, 12, 7); [b.box((0, y, .035), (.52, .07, .05), INKC, B3(L, .015)) for y in (-.50, .48)]; b.tube([(0, -.50, .06), (0, .48, .06)], .030, INKC, k); b.tube([(0, -.10, .10), (0, .22, .62), (0, .25, .80)], .036, INKC, k); b.tube([(0, -.16, .30), (0, -.40, .74), (0, -.46, 1.08)], .036, INKC, k); b.tube([(0, -.42, .30), (0, .10, .34)], .034, RED_, k)
    b.revolve([(0, -.030), (.225, -.030), (.235, -.012), (.235, .012), (.225, .030), (0, .030)], INX, n, 'x', (0, -.42, .34)); [b.revolve([(.0, 0), (.12, 0), (.12, .004), (0, .004)], RED_, n, 'x', (s * .032, -.42, .34)) for s in (-1, 1)]; b.sphere((0, .30, .86), (.105, .14, .045), RUBB, N(L, 7, 5, 3), N(L, 14, 9, 6))
    b.tube([(-.20, -.52, 1.20), (-.21, -.36, 1.12), (0, -.44, 1.10), (.21, -.36, 1.12), (.20, -.52, 1.20)], .016, RUBB, k); b.box((0, -.50, 1.24), (.24, .04, .16), INKC, B3(L, .012), 2, rot=mv(rx=24)[:3, :3]); b.box((0, -.476, 1.248), (.17, .006, .10), SCREEN, 0, 1, rot=mv(rx=24)[:3, :3])
    for s in (-1, 1): b.box((s * .085, .02 + s * .07, .30 - s * .10), (.02, .03, .19), CHR, 0, 1, rot=mv(rx=s * 35)[:3, :3]); b.box((s * .14, .02 + s * .13, .30 - s * .18), (.10, .09, .025), RUBB, B3(L, .008))
    P.solid(0, 0, 0, .5, 1.1, 1.1); return P


def supino(L):
    """Bench press with a loaded bar."""
    P, b = new(1.9, 1.5, 1.28); k = N(L, 8, 5, 4); n = N(L, 26, 14, 7); cushion(b, (0, -.10, .44), (.30, 1.24, .09), RUBB, L, .035); b.box((0, -.10, .36), (.10, 1.10, .07), INKC); [b.tube([(-.26, y, .03), (.26, y, .03)], .028, INKC, k) for y in (-.62, .46)]; [b.tube([(0, y, .03), (0, y, .36)], .030, INKC, k) for y in (-.62, .46)]
    for s in (-1, 1): b.tube([(s * .50, .40, 0), (s * .50, .40, 1.14)], .032, RED_, k); b.tube([(s * .50, .12, .03), (s * .50, .66, .03)], .030, INKC, k); b.tube([(s * .50, .40, 1.02), (s * .50, .28, 1.02), (s * .50, .28, 1.10)], .016, CHR, k)
    b.tube([(-.92, .32, 1.05), (.92, .32, 1.05)], .014, CHR, k)
    for s in (-1, 1): [b.revolve([(0, 0), (r, 0), (r, w), (0, w)], Mat(c, .6), n, 'x', (x if s > 0 else -x - w, .32, 1.05)) for x, r, w, c in ((.62, .205, .045, '26282b'), (.67, .165, .04, 'b3262d'), (.715, .115, .035, 'f2b52a'))]
    P.solid(0, -.1, 0, .32, 1.26, .48); [P.solid(s * .5, .4, 0, .1, .5, 1.2) for s in (-1, 1)]; P.solid(0, .32, .85, 1.8, .4, .4); return P


def puxador(L):
    """Cable tower with a stack of weights, a seat and a wide bar."""
    P, b = new(1.3, 1.7, 2.3); k = N(L, 8, 5, 4); [b.box((s * .40, .56, 1.12), (.07, .09, 2.24), WHT, B3(L, .012)) for s in (-1, 1)]; b.box((0, .56, 2.22), (.88, .10, .08), WHT, B3(L, .012)); b.box((0, .10, 2.22), (.08, .95, .08), WHT, B3(L, .012)); b.box((0, .56, .05), (.95, .30, .08), INKC, B3(L, .012)); b.box((0, -.20, .05), (.10, 1.40, .08), INKC, B3(L, .012))
    m = N(L, 12, 6, 1); [b.box((0, .56, .14 + (i + .5) * 1.02 / m), (.60, .17, 1.02 / m * .86), INKC, B3(L, .006)) for i in range(m)]; [b.tube([(s * .18, .56, .10), (s * .18, .56, 2.18)], .010, CHR, 5) for s in (-1, 1)]; L < 2 and b.box((0, .468, .66), (.05, .02, .03), Mat('f2b52a', .4))
    cushion(b, (0, -.42, .50), (.36, .38, .09), RUBB, L, .035); b.tube([(0, -.42, .08), (0, -.42, .46)], .032, INKC, k); b.tube([(-.26, -.16, .66), (.26, -.16, .66)], .055, RUBB, N(L, 12, 7, 4)); b.tube([(0, -.16, .08), (0, -.16, .66)], .024, INKC, k); b.tube([(0, -.34, 2.18), (0, -.34, 1.74)], .005, INKC, 4); b.tube([(-.56, -.34, 1.62), (-.40, -.34, 1.72), (.40, -.34, 1.72), (.56, -.34, 1.62)], .014, CHR, k)
    P.solid(0, .56, 0, .95, .34, 2.25); P.solid(0, -.3, 0, .42, .5, .6); return P


# ------------------------------------------------------------------ in front of the ship
def jardineira(L):
    """Planter box full of leaves and flowers."""
    P, b = new(2.4, .80, 1.15, seed=5); rg = P.rg; b.box((0, 0, .26), (2.36, .72, .52), WHT, B3(L, .03), 2); b.box((0, 0, .535), (2.20, .56, .02), Mat('4a3526', .95)); [b.box((0, s * .372, .26), (2.10, .012, .10), Mat('1f9fb3', .4)) for s in (-1, 1)]
    for i in range(46 if L == 0 else 20 if L == 1 else 7):
        x, y, a, r = float(rg.uniform(-1.02, 1.02)), float(rg.uniform(-.20, .20)), float(rg.uniform(0, TAU)), float(rg.uniform(.16, .34)); leafblade(b, (x, y, .53), (x + r * math.cos(a), y + r * .8 * math.sin(a), .53 + float(rg.uniform(.28, .56))), .045 if L == 0 else .08, (LEAFM, LEAFL)[i % 2], L, .10)
    if L < 2: [b.sphere((float(rg.uniform(-1.0, 1.0)), float(rg.uniform(-.24, .24)), float(rg.uniform(.80, 1.02))), .042, Mat(('e2452f', 'f2b52a', 'e85fa0')[i % 3], .7), N(L, 5, 3, 3), N(L, 7, 5, 4)) for i in range(14 if L == 0 else 6)]
    P.solid(0, 0, 0, 2.36, .74, .56); return P


def fila(L):
    """Two posts with a belt between them."""
    P, b = new(2.1, .34, 1.0); n = N(L, 18, 10, 6); [b.revolve([(0, 0), (.155, 0), (.155, .02), (.05, .045), (.024, .06), (.024, .93), (.034, .94), (.034, .99), (0, 1.0)], CHR, n, 'z', (s * .92, 0, 0)) for s in (-1, 1)]; X = np.linspace(-.90, .90, N(L, 9, 5, 2)); z = lambda x: .93 - .06 * (1 - (x / .9) ** 2); b.grid(np.array([[(x, 0, z(x) - d) for x in X] for d in (0, .05)]), Mat('17365c', .8)); b.grid(np.array([[(x, .004, z(x) - d) for x in X] for d in (0, .05)]), Mat('17365c', .8), flip=True); P.solid(0, 0, 0, 1.95, .12, .95); return P


def tenda(L):
    """White tension roof of the cruise terminal, 7 m wide."""
    P, b = new(7.0, 7.0, 5.2); n = N(L, 14, 8, 2); t = np.linspace(-1, 1, n + 1); z = lambda u, v: 3.05 + 2.0 * (1 - max(abs(u), abs(v))) ** 1.7 * (1 - .30 * min(abs(u), abs(v))) + .34 * (abs(u) * abs(v)) ** 2 - .22 * (max(abs(u), abs(v)) ** 6) * (1 - min(abs(u), abs(v)) ** 2)
    G = np.array([[(3.4 * u, 3.4 * v, z(u, v)) for u in t] for v in t]); b.grid(G, Mat('f7f5ee', .8)); b.grid(G - [0, 0, .02], Mat('ece8dc', .85), flip=True); k = N(L, 10, 6, 4)
    for sx in (-1, 1):
        for sy in (-1, 1): b.tube([(sx * 3.3, sy * 3.3, 0), (sx * 3.3, sy * 3.3, z(1, 1) + .04)], .055, WHT, k); b.box((sx * 3.3, sy * 3.3, .04), (.34, .34, .08), INKC, B3(L, .01)); L < 2 and b.tube([(sx * 3.3, sy * 3.3, 2.7), (sx * 2.4, sy * 3.3, z(.7, 1) - .02)], .02, WHT, 5); L < 2 and b.tube([(sx * 3.3, sy * 3.3, 2.7), (sx * 3.3, sy * 2.4, z(1, .7) - .02)], .02, WHT, 5)
    b.tube([(0, 0, z(0, 0) - .1), (0, 0, z(0, 0) + .22)], .05, WHT, k); b.sphere((0, 0, z(0, 0) + .26), .08, Mat('f26a1b', .4), N(L, 7, 5, 3), N(L, 10, 7, 4)); [P.solid(sx * 3.3, sy * 3.3, 0, .16, .16, 3.2) for sx in (-1, 1) for sy in (-1, 1)]; P.light((0, 0, 3.0), 'fff0d0', 7); return P


def totem(L):
    """Sign of the cruise terminal: the ship's name and where to go aboard."""
    P, b = new(1.5, .50, 4.0); AZ, MARZ = Mat('17365c', .45), Mat('1f9fb3', .4); b.box((0, 0, 2.0), (1.30, .26, 4.0), AZ, B3(L, .04), 2); b.box((0, 0, .10), (1.46, .46, .20), INKC, B3(L, .02)); t = np.linspace(0, 1, N(L, 14, 7, 3))
    for s in (-1, 1):
        for c, z0, a in ((MARZ, 1.02, .16), (Mat('f2b52a', .4), .82, .12), (Mat('2f9e57', .4), .64, .14)):
            g = np.array([[(s * (-.60 + 1.20 * u), -s * .134, z0 + d + a * math.sin(u * 5.2 + z0 * 4)) for u in t] for d in (0, .13)]); b.grid(g, c)
        if L < 2:
            M = (mv(0, -.1345, 0) if s > 0 else mv(0, .1345, 0, rz=180)); [text(b, w, h, WHTS, M @ mv(0, 0, z) @ RX, w=1.06) for w, h, z in (('RAINHA DO', .17, 3.38), ('ATLÂNTICO', .20, 3.08))]; text(b, 'EMBARQUE', .15, Mat('ffd257', .4, 0, 'sign'), M @ mv(0, 0, 2.52) @ RX, w=.96); b.add([V3(*(M @ np.array([x, 0, z, 1.]))[:3]) for x, z in ((-.30, 2.10), (.12, 2.10), (.12, 1.96), (.36, 2.18), (.12, 2.40), (.12, 2.26), (-.30, 2.26))], [(0, 1, 5, 6), (2, 3, 4)], WHTS)
    P.solid(0, 0, 0, 1.4, .4, 4.0); P.light((0, -.5, 2.6), 'ffe6b8', 4); return P


MOBILIA = dict(fliper=fliper, sinuca=sinuca, mesa_red=mesa_red, bufe=bufe, balcao_b=balcao_b, prat_bar=prat_bar, banqueta=banqueta, fogao_i=fogao_i, bancada_i=bancada_i, poltronas=poltronas, piano=piano, banco_p=banco_p, caixa_som=caixa_som, microfone=microfone, globo=globo, motor_n=motor_n, painel_c=painel_c, leme=leme, esteira=esteira, halteres=halteres, maca=maca, vitrine=vitrine, arara_r=arara_r, manequim=manequim, malas=malas, espreg=espreg, espreg_f=lambda L: espreg(L, True), bar_deck=bar_deck, dj=dj, bici_e=bici_e, supino=supino, puxador=puxador, jardineira=jardineira, fila=fila, tenda=tenda, totem=totem)
if __name__ == '__main__': run(MOBILIA)
