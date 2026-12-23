"""Fibreglass extension ladder of the power company, in two parts: `escada_b` (base) and `escada_v` (the section that slides).
Both stand upright: foot on the ground, climber on the -Y side (+Z in the game). Rungs every 30 cm, first one at 15 cm, in both parts,
so that the locks of the sliding part always find a rung of the base.
Run: python escada.py all --out ../../assets-src/b/escada.glb"""
from props import *
from cars import UTILITY, MOTTO

LS, STEP, FIRST, N = 5.40, .30, .15, 18                                                 # length of one section, rung spacing, first rung, rungs
XB, XV = .222, .203                                                                      # half width of base and sliding part, over the rails
YB, YV = (.005, .080), (-.077, -.003)                                                    # depth of the rails: base behind, sliding part on the climber's side
FIB, FIB2 = Mat('c02414', .40), Mat('a81e12', .46)                                       # fibreglass: gloss outside, duller inside the channel
ALU, ALUD = Mat('ccd1d4', .24, .95), Mat('a9afb3', .34, .9); PRE = Mat('17181a', .62); BORE = Mat('0c0c0d', .9)
INK, AMA, WHI, AZU = Mat('16171a', .5), Mat('f2c01d', .42), Mat('f4f3ee', .4), Mat('1c3f94', .35); CORDA = Mat('9aa38c', .9)


def rail(b, x, y0, y1, L, z0=0., z1=LS):
    """C-shaped rail: web outside, flanges towards the rungs, rounded edges."""
    w, t, r = .031, .0040, .0055; s = 1 if x > 0 else -1; X = abs(x)
    if L == 0:
        o = [(X - w, y0), (X - r, y0), (X - r * .3, y0 + r * .3), (X, y0 + r), (X, (y0 + y1) / 2), (X, y1 - r), (X - r * .3, y1 - r * .3), (X - r, y1), (X - w, y1), (X - w, y1 - t), (X - t, y1 - t), (X - t, (y0 + y1) / 2), (X - t, y0 + t), (X - w, y0 + t)]
        zs = [z0] + [FIRST + STEP * (i + k) for i in range(N) for k in (0, .5) if z0 + .02 < FIRST + STEP * (i + k) < z1 - .02] + [z1]
        P = np.array([[(s * a, c, z) for a, c in o] for z in zs]); b.grid(P, FIB, closed_v=True, flip=s > 0, matfn=lambda i, j: FIB2 if 9 <= j <= 12 else FIB)
    else:
        o = [(X - w, y0), (X, y0), (X, y1), (X - w, y1)]; P = np.array([[(s * a, c, z) for a, c in o] for z in (z0, z1)]); b.grid(P, FIB, closed_v=True, flip=s > 0, matfn=lambda i, j: FIB2 if j == 3 else FIB)
        if L == 1: b.poly(P[1], PRE, flip=s > 0)


def rungs(b, X, y, L, at):
    """Aluminium rungs: fluted tube, swaged collar inside, open flared end outside."""
    n = [14, 6, 3][L]
    for z in at:
        x = X - .004
        if L: b.revolve([(.0155, -x), (.0155, x)], ALU, n, 'x', (0, y, z)); continue
        a = np.arange(n) * TAU / n; r = .0157 + .0011 * (np.arange(n) % 2); P = np.array([np.c_[np.full(n, q), y + r * np.cos(a), z + r * np.sin(a)] for q in (-x, x)]); b.grid(P, ALU, closed_v=True, flip=True)
        for s in (1, -1):
            b.grid(np.array([[(s * h, y + q * math.cos(t), z + q * math.sin(t)) for t in np.arange(12) * TAU / 12] for q, h in ((.0160, x - .0095), (.0212, x - .0050), (.0175, x))]), ALUD, closed_v=True)
            c = np.arange(14) * TAU / 14; ring = lambda q, h: [(s * h, y + q * math.cos(t), z + q * math.sin(t)) for t in c]
            b.grid(np.array([ring(.0192, X - .0005), ring(.0186, X + .0024), ring(.0146, X + .0026), ring(.0132, X + .0008)]), ALU, closed_v=True); b.poly(ring(.0132, X + .0008), BORE, flip=s < 0)


def cap(b, x, y0, y1, z, L, up=True, h=.050):
    """Black plastic cap over the end of a rail."""
    s = 1 if x > 0 else -1; X = abs(x)
    if L == 2: return
    zc = z - h / 2 + .006 if up else z + h / 2 - .006; b.box((s * (X - .0145), (y0 + y1) / 2, zc), (.040, y1 - y0 + .010, h), PRE, .007 if L == 0 else 0, 3 if L == 0 else 1)
    if L == 0: b.revolve([(.0058, 0), (.0056, s * .0026), (.0034, s * .0032), (.0030, s * .0014), (0, s * .0014)], ALUD, 12, 'x', (s * (X + .0055), (y0 + y1) / 2, zc))


def sideways(b, s, txt, h, m, z, y, X, f='archivo-black-latin-400', w=None):
    """Lettering on the outside of a rail, running along it; s = +1 left rail, -1 right rail."""
    text(b, txt, h, m, np.array([[0, 0, s, s * (X + .0009)], [0, 1. * s, 0, y], [1., 0, 0, z], [0, 0, 0, 1.]]) @ np.diag([1, -1, 1, 1.]) if False else np.array([[0, 0, s, s * (X + .0009)], [0, -s, 0, y], [1., 0, 0, z], [0, 0, 0, 1.]]), f, 2, w)


def patch(b, s, X, y0, y1, z0, z1, m, r=.004, off=.0005, k=4):
    """Sticker on the outside of a rail: rounded rectangle."""
    c = [(y1 - r, z1 - r, 0), (y0 + r, z1 - r, 1), (y0 + r, z0 + r, 2), (y1 - r, z0 + r, 3)]; P = [(s * (X + off), cy + r * math.cos((q + t / k) * math.pi / 2), cz + r * math.sin((q + t / k) * math.pi / 2)) for cy, cz, q in c for t in range(k + 1)]; b.poly(P, m, flip=s < 0)


def escada_b(L):
    P, b = new(.47, .18, LS); ym = sum(YB) / 2
    for s in (1, -1): rail(b, s * XB, *YB, L)
    rungs(b, XB, ym, L, [FIRST + STEP * i for i in range(N)])
    for s in (1, -1):
        cap(b, s * XB, *YB, LS, L)
        if L < 2:                                                                        # rubber boots with a ribbed sole
            b.box((s * (XB - .013), ym - .002, .036), (.050, .098, .078), PRE, .009 if L == 0 else 0, 3 if L == 0 else 1, taper=(.93, .95))
            if L == 0: [b.box((s * (XB - .013), ym - .002 + (i - 3) * .0135, .001), (.052, .0062, .008), PRE, .0015, 1) for i in range(7)]; b.revolve([(.0085, 0), (.0082, s * .004), (.004, s * .005), (0, s * .005)], ALUD, 6, 'x', (s * (XB + .0115), ym - .002, .042))
    if L < 2:                                                                            # aluminium guides that keep the sliding part in place
        for s in (1, -1):
            o = [(XB + .0010, YB[0] + .052), (XB + .0010, YV[0] - .0020), (XV - .0400, YV[0] - .0020), (XV - .0400, YV[0] + .0110), (XV - .0365, YV[0] + .0110), (XV - .0365, YV[0] - .0050 + .0065), (XB - .0020 + .0062, YV[0] + .0015), (XB + .0042, YB[0] + .052)]
            o = [(XB + .0008, YB[0] + .050), (XB + .0008, YV[0] - .0016), (XV - .038, YV[0] - .0016), (XV - .038, YV[0] + .012), (XV - .0416, YV[0] + .012), (XV - .0416, YV[0] - .0052), (XB + .0044, YV[0] - .0052), (XB + .0044, YB[0] + .050)]
            q = Builder(); q.extrude(o, LS - .125, LS - .083, ALUD, True, True); b.merge(q, np.diag([s, 1, 1, 1.]))
            if L == 0: [b.revolve([(.0052, 0), (.0050, s * .0022), (0, s * .0030)], ALU, 10, 'x', (s * (XB + .0044), YB[0] + .012 + i * .026, LS - .104)) for i in (0, 1)]
    if L == 0:
        z = FIRST + STEP * (N - 1); y = ym - .046                                         # pulley hanging from the top rung, rope down the middle
        slab(b, [(ym - .020, z + .022), (ym + .020, z + .022), (ym + .022, z - .010), (y + .020, z - .085), (y - .016, z - .085), (ym - .024, z - .010)], -.024, -.020, ALUD, .0008); slab(b, [(ym - .020, z + .022), (ym + .020, z + .022), (ym + .022, z - .010), (y + .020, z - .085), (y - .016, z - .085), (ym - .024, z - .010)], .020, .024, ALUD, .0008)
        b.revolve([(.010, -.018), (.031, -.018), (.031, -.011), (.024, 0), (.031, .011), (.031, .018), (.010, .018)], PRE, 24, 'x', (0, y, z - .058)); b.revolve([(.006, -.027), (.006, .027)], ALU, 10, 'x', (0, y, z - .058)); [b.revolve([(0, s * .029), (.009, s * .029), (.010, s * .024)], ALU, 6, 'x', (0, y, z - .058)) for s in (1, -1)]
        b.tube([(.004, y + .025, z - .055), (.005, y + .026, z - .40), (.007, y + .030, 2.9), (.004, y + .034, .80), (.0, ym - .018, .62), (.0, ym - .019, .47)], .0052, CORDA, 7); c = FIRST + STEP
        for k, (dx, dz) in enumerate(((-.012, 0), (.0, .002), (.012, -.001))): a = np.linspace(0, TAU, 17); b.tube([(dx + .003 * math.sin(t), ym + .0215 * math.cos(t), c + dz + .0215 * math.sin(t)) for t in a], .0052, CORDA, 6, caps=False)
        b.tube([(.012, ym - .020, c - .008), (.020, ym - .026, c - .07), (.012, ym - .020, c - .16), (.022, ym - .024, c - .22)], .0050, CORDA, 6); b.tube([(-.010, ym - .022, c - .006), (-.018, ym - .028, c - .05), (-.006, ym - .024, c - .10)], .0050, CORDA, 6)
        for s in (1, -1):
            sideways(b, s, '960', .046, INK, .305, ym, XB); patch(b, s, XB, ym - .024, ym + .024, 1.985, 2.215, WHI, .022, .0004, 6); patch(b, s, XB, ym - .020, ym + .020, 1.990, 2.210, AZU, .019, .0008, 6); sideways(b, s, 'SobeBem', .021, WHI, 2.10, ym, XB + .0004, 'pacifico-latin-400', .185)
            patch(b, s, XB, ym - .025, ym + .025, 1.705, 1.815, WHI, .003, .0004); patch(b, s, XB, ym - .025, ym + .025, 1.785, 1.815, AMA, .003, .0008); [patch(b, s, XB, ym - .019, ym + (.019 if i % 3 else .008), 1.773 - i * .0095, 1.7765 - i * .0095, INK, .0008, .0009, 1) for i in range(6)]; text(b, '!', .018, INK, np.array([[0, 0, s, s * (XB + .0012)], [s, 0, 0, ym], [0, 1, 0, 1.800], [0, 0, 0, 1.]]), 'archivo-black-latin-400', 1)
    if L < 2:                                                                            # yellow plate between the feet
        q = Builder(); y = YB[1] + .0015; q.box((0, y, .300), (.382, .0030, .262), AMA, .0010 if L == 0 else 0, 1); b.merge(q)
        if L == 0:
            M = lambda x, z: np.array([[1, 0, 0, x], [0, 0, -1, y - .0021], [0, 1, 0, z], [0, 0, 0, 1.]]); text(b, UTILITY, .072, INK, M(0, .352), 'archivo-black-latin-400', 2, .33); text(b, 'patrimônio nº 0960', .020, INK, M(0, .284), 'barlow-condensed-latin-700', 1); text(b, 'favor devolver', .024, Mat('b7261c', .45), M(0, .243), 'barlow-condensed-latin-700', 1); text(b, MOTTO, .015, INK, M(0, .204), 'barlow-condensed-latin-700', 1)
            [b.revolve([(.0055, 0), (.0052, -.0018), (0, -.0026)], ALUD, 10, 'y', (x, y - .0018, z)) for x in (-.176, .176) for z in (.186, .414)]
    return P


def escada_v(L):
    P, b = new(.43, .18, LS); ym = sum(YV) / 2
    for s in (1, -1): rail(b, s * XV, *YV, L); cap(b, s * XV, *YV, LS, L); cap(b, s * XV, *YV, 0, L, False)
    rungs(b, XV, ym, L, [FIRST + STEP * i for i in range(N) if FIRST + STEP * i < LS - .12]); yb = sum(YB) / 2
    if L < 2:                                                                            # rubber strap at the top that holds on to a pole or a gutter
        x = np.linspace(-XV + .006, XV - .006, 13 if L == 0 else 5); y = ym + .004 + .020 * (1 - (x / XV) ** 2); z = LS - .078; loft(b, [[(a, c - .0055, z - .022), (a, c + .0055, z - .022), (a, c + .0055, z + .022), (a, c - .0055, z + .022)] for a, c in zip(x, y)], PRE)
        if L == 0: [b.revolve([(.0062, 0), (.0060, s * .0024), (0, s * .0034)], ALU, 10, 'x', (s * XV, ym + .003 + o, LS - .078 + o * .9)) for s in (1, -1) for o in (-.012, .012)]
        zt = FIRST + STEP                                                                # rung locks: cast hooks on the second rung, reaching back over the rung of the base
        for s in (1, -1):
            o = [(ym - .020, zt - .010), (ym - .006, zt - .052), (ym + .014, zt - .058), (ym + .030, zt - .040), (yb - .012, zt - .034), (yb + .022, zt - .032), (yb + .030, zt - .018), (yb + .030, zt + .008), (yb + .020, zt + .014), (yb + .0185, zt - .010), (yb + .006, zt - .0185), (yb - .010, zt - .018), (yb - .022, zt - .006), (yb - .030, zt + .040), (yb - .022, zt + .086), (yb - .034, zt + .092), (yb - .046, zt + .050), (ym + .022, zt + .018), (ym + .006, zt + .024), (ym - .016, zt + .016)]
            slab(b, chaikin(o, 1) if L == 0 else o, s * (XV - .052), s * (XV - .038), ALUD, .0018 if L == 0 else 0)
            if L == 0: b.revolve([(.0245, s * (XV - .060)), (.0250, s * (XV - .034)), (.018, s * (XV - .032))], ALUD, 18, 'x', (0, ym, zt)); b.tube([(s * (XV - .034), ym + .006 + .010 * math.cos(t), zt + .055 + .010 * math.sin(t) - t * .0022) for t in np.linspace(0, TAU * 4, 49)], .0016, ALU, 5)
    if L == 0:                                                                           # the rope is tied to the two lowest rungs
        for i, z in enumerate((FIRST, FIRST + STEP)):
            for k, dx in enumerate((-.012, .0, .012)): a = np.linspace(0, TAU, 17); b.tube([(dx + .003 * math.sin(t), ym + .0215 * math.cos(t), z + .0215 * math.sin(t)) for t in a], .0052, CORDA, 6, caps=False)
            b.tube([(-.006, ym + .020, z + .010), (.010, ym + .027, z + .024), (.016, ym + .022, z + .002), (.0, ym + .026, z - .010), (-.014, ym + .020, z + .004)], .0055, CORDA, 6)
        b.tube([(.004, ym + .022, FIRST + .015), (.012, ym + .016, FIRST + .15), (.002, ym + .024, FIRST + STEP - .02)], .0052, CORDA, 6); b.tube([(-.002, ym + .022, FIRST + STEP + .02), (.006, ym + .036, FIRST + STEP + .40), (.004, ym + .037, LS - .55)], .0052, CORDA, 7); b.tube([(-.012, ym - .018, FIRST - .010), (-.020, ym - .024, FIRST - .06), (-.012, ym - .020, FIRST - .11)], .0050, CORDA, 6)
        for s in (1, -1): sideways(b, s, UTILITY, .036, WHI, 3.15, ym, XV, 'archivo-black-latin-400')
    return P


ESCADA = dict(escada_b=escada_b, escada_v=escada_v)
if __name__ == '__main__':
    if '--foto' in sys.argv:                                                             # both parts together, as in use: python escada.py --foto out.png [extension in rungs]
        from arch import bake_prefab
        i = sys.argv.index('--foto'); k = int(sys.argv[i + 2]) if len(sys.argv) > i + 2 else 0; bs = [bake_prefab(ESCADA, n, int(os.environ.get('L', 0)), 10)[1] for n in ESCADA]; print('tris', [q.tris for q in bs]); reset()
        for j, q in enumerate(bs): show(q, loc=(0, 0, .30 + .30 * k if j else 0))
        stage(True, .085, (.42, .42, .43)); v = os.environ.get('VIEW', 'all'); H = 5.7 + .3 * k
        cam = dict(all=((-2.6, -6.4, 3.4), (0, 0, H * .48), 38), pe=((-.75, -1.45, .85), (0, 0, .42), 40), topo=((-.85, -1.5, 5.75), (0, 0, 5.35), 40), meio=((-1.25, -1.1, 2.3), (0, 0, 2.05), 45), tras=((.9, 1.5, .9), (0, 0, .45), 40))[v]
        render(sys.argv[i + 1], cam[0], cam[1], cam[2], (520, 900) if v == 'all' else (760, 760), int(os.environ.get('SPP', 10)))
    else: run(ESCADA)
