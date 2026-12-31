"""Furniture and fittings for the inside of buildings and of the ship: homes, lobbies, offices, lifts. Front = -Y, origin on the floor."""
from props import *
from carkit import M4

WD, WL, WM, WR = grain('4a3020', 'x', .5), grain('b98d5c', 'x', .55), grain('7d5434', 'x', .5), grain('6a3b22', 'z', .5); WLZ = grain('b98d5c', 'z', .55); WDZ = grain('4a3020', 'z', .5)
FAB, FAB2 = CLO1, CLO2; CREAM = Mat('f1ece0', .7); PORC = Mat('f6f6f2', .12); STEELB = Mat('b9bec2', .28, .9); GRAN = Mat('3a3b3d', .18); GRANL = Mat('b7b0a4', .2); BLKG = Mat('0b0d10', .06); GOLD = Mat('c79a3e', .3, .9); CLAY = Mat('b5673c', .85); LEAFM = Mat('3f6f34', .7); LEAFL = Mat('6d9a45', .7); PAPERW = Mat('f3f0e6', .85); SCREEN = Mat('5fa8c4', .15, 0, 'sign'); WARM = Mat('ffdca0', .4, 0, 'lamp'); SHADE = Mat('f6e3bd', .8, 0, 'sign'); WHT = Mat('eef0ee', .4)
B3 = lambda L, a=.02: a if L == 0 else 0
N = lambda L, a, b, c: (a, b, c)[L]


def legs(b, w, d, h, r, m, L, inset=.06, k=8): [b.tube([(sx * (w / 2 - inset), sy * (d / 2 - inset), 0), (sx * (w / 2 - inset), sy * (d / 2 - inset), h)], r, m, N(L, max(12, k), 8, 5)) for sx in (-1, 1) for sy in (-1, 1)]
def cushion(b, c, s, m, L, r=.07, rot=None, pillow=False):
    """Upholstery with a continuous crown. Share vertices across seams so the highlight rolls over the edge."""
    if L == 2:
        b.box(c, s, m, rot=rot)
        return
    n = 8 if L == 0 else 4
    half = np.array(s) * .5
    # The frame stays square. Soft pillows round over earlier than a firm mattress.
    power = 3.7 if pillow else max(5., min(13., .94 * max(s) / r))
    V, F, vertices = [], [], {}
    grid = np.sin(np.linspace(-math.pi / 2, math.pi / 2, n + 1))
    for axis in range(3):
        for side in (0, n):
            face = []
            for j in range(n + 1):
                row = []
                for i in range(n + 1):
                    key = [0, 0, 0]
                    key[axis], key[(axis + 1) % 3], key[(axis + 2) % 3] = side, i, j
                    key = tuple(key)
                    if key not in vertices:
                        p = grid[list(key)]
                        p = p * half / np.sum(np.abs(p) ** power) ** (1 / power)
                        vertices[key] = len(V)
                        V.append(p)
                    row.append(vertices[key])
                face.append(row)
            for j in range(n):
                for i in range(n):
                    q = [face[j][i], face[j][i + 1], face[j + 1][i + 1], face[j + 1][i]]
                    F.append(q if side else q[::-1])
    P = np.array(V)
    if rot is not None: P = P @ rot.T
    b.add(P + np.array(c), F, m)


def leafblade(b, p, q, w, m, L, bend=.12):
    p, q = V3(*p), V3(*q); d = q - p; s = np.cross(d, (0, 0, 1.)); s = s / (np.linalg.norm(s) + 1e-9) if np.linalg.norm(s) > 1e-6 else V3(1, 0, 0); n = N(L, 5, 3, 2); t = np.linspace(0, 1, n + 1); C = [p + d * u + V3(0, 0, -bend * u * u) for u in t]; W_ = w * np.sin(np.pi * np.clip(t * .92 + .08, 0, 1)) ** .7
    G = np.array([[c - s * k, c + V3(0, 0, .15 * k), c + s * k] for c, k in zip(C, W_)]); b.grid(G, m); b.grid(G - [0, 0, .003], m, flip=True)


# ------------------------------------------------------------------ living room
def sofa(L, w=2.1, seats=3):
    P, b = new(w, .92, .84); r = .07; b.box((0, .04, .22), (w - .06, .80, .26), FAB, B3(L, .04), 2)
    for s in (-1, 1): cushion(b, (s * (w / 2 - .10), .02, .34), (.20, .88, .52), FAB, L)
    cushion(b, (0, .36, .50), (w - .36, .20, .66), FAB, L); k = (w - .42) / seats
    for i in range(seats): x = -w / 2 + .21 + k * (i + .5); cushion(b, (x, -.08, .42), (k - .02, .66, .16), FAB, L); cushion(b, (x, .22, .64), (k - .03, .17, .40), FAB, L, .06)
    if L < 2: [b.box((sx * (w / 2 - .12), sy * .34, .045), (.05, .05, .09), WD) for sx in (-1, 1) for sy in (-1, 1)]; cushion(b, (-w / 2 + .42, .02, .62), (.38, .13, .36), FAB2, L, pillow=True, rot=mv(rx=-14, rz=14)[:3, :3]); cushion(b, (w / 2 - .42, .05, .62), (.36, .13, .34), FAB2, L, pillow=True, rot=mv(rx=-16, rz=-20)[:3, :3])
    P.solid(0, 0, 0, w, .9, .5); P.solid(0, .35, 0, w, .25, .84); return P


def mesa_c(L):
    P, b = new(1.1, .6, .55); b.box((0, 0, .38), (1.1, .60, .045), WM, B3(L, .012), 2); b.box((0, 0, .16), (.98, .48, .025), WM, B3(L, .006)); legs(b, 1.1, .6, .36, .02, INKC, L)
    if L < 2: [b.box((-.28 + .012 * i, .05, .412 + .014 * i), (.21, .28, .012), Mat(c, .6), 0, 1, rot=mv(rz=8 * i - 6)[:3, :3]) for i, c in enumerate(('c0392b', 'f1e9d2', '2a6f97'))]; n = N(L, 18, 9, 5); b.revolve([(0, 0), (.058, 0), (.060, .01), (.060, .19), (.045, .215), (.045, .235), (.030, .25), (0, .25)], Mat('b7261c', .35), n, 'z', (.22, .06, .403)); b.tube([(.28, .06, .43), (.325, .06, .46), (.325, .06, .55), (.28, .06, .58)], .009, INKC, 6); [b.revolve([(0, 0), (.026, 0), (.034, .055), (.031, .055), (.024, .006), (0, .006)], PORC, n, 'z', (.36, .16 - .2 * i, .403)) for i in range(2)]
    P.solid(0, 0, 0, 1.1, .6, .4); return P


INKC = Mat('1d1f22', .55, .3)
def rack_tv(L):
    P, b = new(1.9, .45, 1.45); b.box((0, .02, .28), (1.9, .42, .40), WL, B3(L, .012)); L < 2 and [b.box((x, -.195, .28), (.60, .012, .34), WM, B3(L, .004)) for x in (-.62, .62)]; b.box((0, -.18, .28), (.56, .02, .34), INKC); L < 2 and b.box((0, -.196, .20), (.42, .02, .07), BLKG); legs(b, 1.8, .4, .09, .022, INKC, L)
    b.box((0, .06, .94), (1.28, .045, .74), BLKG, B3(L, .008)); b.box((0, .036, .945), (1.24, .004, .70), SCREEN); b.box((0, .06, .53), (.34, .20, .02), INKC); b.box((0, .06, .56), (.06, .04, .08), INKC)
    if L < 2: b.box((-.72, .02, .56), (.12, .20, .16), INKC, B3(L)); b.revolve([(0, 0), (.05, 0), (.075, .05), (.05, .13), (.035, .15), (.045, .17), (0, .17)], CLAY, N(L, 14, 8, 5), 'z', (.74, .02, .48)); [leafblade(b, (.74, .02, .64), (.74 + .15 * math.cos(a), .02 + .15 * math.sin(a), .80), .03, LEAFM, L) for a in np.arange(5) * TAU / 5]
    P.solid(0, 0, 0, 1.9, .45, .5); P.solid(0, .06, .5, 1.28, .1, .9); return P


def estante(L):
    P, b = new(1.2, .34, 2.0, seed=5); rg = P.rg; b.box((0, .15, 1.0), (1.2, .02, 2.0), WL); [b.box((s * .59, 0, 1.0), (.025, .32, 2.0), WLZ) for s in (-1, 1)]; zs = (.05, .45, .85, 1.25, 1.65, 1.985); [b.box((0, 0, z), (1.17, .32, .025), WL) for z in zs]; C = ('8e2f22', '24466e', '2f6b3a', 'c9a640', 'efe6cf', '3a2a4c', 'd8763a', '1f1f22')
    for z in zs[:-1]:
        x = -.55
        while x < .52 and L < 2:
            t, h = rg.uniform(.022, .05) * (1 if L == 0 else 2.4), rg.uniform(.20, .30)
            if rg.random() < (.12 if L == 0 else .2): x += .12; continue
            b.box((x + t / 2, -.02, z + .013 + h / 2), (t - .002, .20, h), Mat(C[int(rg.integers(8))], .7)); x += t
    L == 2 and [b.box((-.1, -.02, z + .14), (.8, .2, .24), Mat(C[i], .7)) for i, z in enumerate(zs[:-1])]; P.solid(0, 0, 0, 1.2, .34, 2.0); return P


def luminaria(L):
    P, b = new(.45, .45, 1.65); n = N(L, 20, 10, 6); b.revolve([(0, 0), (.15, 0), (.15, .02), (.015, .035), (.012, 1.38), (0, 1.38)], GOLD, n, 'z'); b.revolve([(.21, 1.30), (.145, 1.62), (.14, 1.62), (.205, 1.30)], SHADE, n, 'z'); b.sphere((0, 0, 1.42), .05, WARM, N(L, 6, 4, 3), n); P.solid(0, 0, 0, .3, .3, 1.6); P.light((0, 0, 1.45), 'ffd9a0', 5); return P


def quadro(L, k=0):
    P, b = new(.9, .05, .66); b.box((0, 0, .33), (.90, .035, .66), (WD, WL, INKC)[k], B3(L, .008)); b.box((0, -.019, .33), (.80, .004, .56), PAPERW); y = -.0225; poly = lambda pts, c, o=0: b.add([(x, y - .0006 * o, z) for x, z in pts], [tuple(range(len(pts)))], Mat(c, .7)); arc = lambda x, z, r, a0=0, a1=TAU, n=20: [(x + r * math.cos(t), z + r * math.sin(t)) for t in np.linspace(a0, a1, n if L == 0 else 8)[:-1 if a1 - a0 > 6.2 else None]]
    if k == 0: poly([(-.38, .07), (.38, .07), (.38, .59), (-.38, .59)], 'f0b04a'); poly(arc(.12, .36, .11), 'd9432f', 1); poly([(-.38, .07), (.38, .07), (.38, .26), (.10, .34), (-.10, .22), (-.38, .32)], '2a6f5a', 2); poly([(-.38, .07), (.38, .07), (.38, .15), (0, .20), (-.38, .14)], '1f4f7a', 3)
    elif k == 1: poly([(-.38, .07), (.38, .07), (.38, .59), (-.38, .59)], '8fc7d6'); poly([(-.38, .07), (.38, .07), (.38, .24), (-.38, .24)], '1f6f8f', 1); poly([(-.16, .22), (.18, .22), (.12, .14), (-.10, .14)], '7a3b22', 2); poly([(.0, .24), (.0, .52), (-.20, .27)], 'f6efe0', 2); poly([(.02, .24), (.02, .50), (.16, .27)], 'e07a3f', 2)
    else:
        poly([(-.38, .07), (.38, .07), (.38, .59), (-.38, .59)], 'efe6d2')
        for x, z, c in ((-.18, .38, 'd94a7c'), (.02, .44, 'f2c230'), (.18, .36, 'e4572e'), (-.05, .30, '6a4a9a')): poly([(x, .10), (x + .012, .10), (x + .012, z), (x, z)], '3f6f34', 1); [poly(arc(x + .045 * math.cos(t), z + .045 * math.sin(t), .034, n=10), c, 2) for t in np.arange(6) * TAU / 6]; poly(arc(x, z, .026, n=10), '6a4218', 3)
    return P


def espada(L):
    """Sword of Saint George in a clay pot: every Brazilian doorway has one."""
    P, b = new(.45, .45, 1.1, seed=2); n = N(L, 18, 9, 6); b.revolve([(0, 0), (.13, 0), (.17, .30), (.185, .30), (.185, .34), (.155, .34), (.15, .29), (0, .29)], CLAY, n, 'z')
    for i in range(N(L, 13, 8, 4)): a, r = P.rg.uniform(0, TAU), P.rg.uniform(.01, .09); h = P.rg.uniform(.50, .82); q = V3(math.cos(a) * r, math.sin(a) * r, .28); leafblade(b, q, q + V3(math.cos(a) * h * .16, math.sin(a) * h * .16, h), .034, LEAFM if i % 3 else LEAFL, L, 0)
    P.solid(0, 0, 0, .34, .34, .6); return P


def palmeirinha(L):
    P, b = new(1.0, 1.0, 1.7, seed=3); n = N(L, 18, 9, 6); b.revolve([(0, 0), (.16, 0), (.19, .36), (.175, .36), (.165, .32), (0, .32)], WHT, n, 'z')
    for i in range(N(L, 8, 6, 4)):
        a = i * 2.4; h = P.rg.uniform(.75, 1.2); q = [V3(.03 * math.cos(a), .03 * math.sin(a), .32 + h * u) + V3(math.cos(a), math.sin(a), 0) * .42 * u * u for u in np.linspace(0, 1, 6)]; b.tube(q, .008, LEAFL, 4)
        for u in np.linspace(.45, 1, N(L, 7, 4, 2)):
            c = V3(.03 * math.cos(a), .03 * math.sin(a), .32 + h * u) + V3(math.cos(a), math.sin(a), 0) * .42 * u * u
            for s in (-1, 1): leafblade(b, c, c + V3(math.cos(a + s * .9), math.sin(a + s * .9), .10) * .28, .022, LEAFM, max(L, 1), .10)
    P.solid(0, 0, 0, .36, .36, 1.0); return P


def cortina(L):
    """Pair of curtains on a rod, 1.7 m wide."""
    P, b = new(1.8, .14, 2.35); b.tube([(-.92, 0, 2.30), (.92, 0, 2.30)], .012, GOLD, N(L, 8, 5, 4)); n = N(L, 26, 12, 4)
    for s in (-1, 1): x = np.linspace(0, .46, n + 1); G = np.array([[(s * (.42 + a), .035 * math.sin(a * 62 + z), z) for z in (.02, .8, 1.6, 2.29)] for a in x]); b.grid(G, FAB, flip=s < 0); b.grid(G + [0, .004, 0], FAB, flip=s > 0)
    return P


def rede(L):
    """Hammock with its fringe, between two hooks 2.6 m apart."""
    P, b = new(2.7, .9, 1.7); n, m = N(L, 24, 12, 7), N(L, 8, 5, 3); u = np.linspace(-1, 1, n + 1); z = lambda t: .58 + .92 * abs(t) ** 2.3; wd = lambda t: .46 * (1 - abs(t) ** 4) + .02
    G = np.array([[(t * .98, wd(t) * v, z(t * .8) + .16 * v * v * (1 - t * t)) for v in np.linspace(-1, 1, m + 1)] for t in u]); mf = lambda i, j=0: FAB if (i // 2) % 2 else FAB2; [b.grid(G[i:i + 2], FAB if (i // max(1, n // 12)) % 2 else FAB2) for i in range(n)]; [b.grid(G[i:i + 2] - [0, 0, .004], FAB if (i // max(1, n // 12)) % 2 else FAB2, flip=True) for i in range(n)]
    for s in (-1, 1): [b.tube([(s * .98, wd(1) * v * 8, z(.8)), (s * 1.32, 0, 1.62)], .004, CREAM, 3, caps=False) for v in np.linspace(-1, 1, N(L, 9, 5, 2))]; b.revolve([(.02, -.02), (.03, 0), (.02, .02)], STEELB, 8, 'x', (s * 1.33, 0, 1.63))
    if L == 0: [b.add([(t * .98, s * wd(t), z(t * .8) + .16 * (1 - t * t)), ((t + .03) * .98, s * wd(t), z(t * .8) + .16 * (1 - t * t)), ((t + .015) * .98, s * (wd(t) + .02), z(t * .8) + .02 * (1 - t * t))], [(0, 1, 2), (2, 1, 0)], CREAM) for s in (-1, 1) for t in np.arange(-.9, .9, .045)]
    P.solid(0, 0, .35, 1.6, .7, .5); return P


def cadeira(L, m=None):
    P, b = new(.45, .5, .92); m = m or WL; b.box((0, 0, .455), (.43, .43, .035), FAB, B3(L, .012), 2); [b.tube([(sx * .185, -.185, 0), (sx * .185, -.185, .44)], .017, m, N(L, 8, 5, 4)) for sx in (-1, 1)]; [b.tube([(sx * .185, .20, 0), (sx * .185, .19, .44), (sx * .18, .235, .90)], .017, m, N(L, 8, 5, 4)) for sx in (-1, 1)]
    [b.box((0, .222 + .02 * i, .66 + .10 * i), (.37, .016, .06), m, B3(L, .006), 1) for i in range(3)]; P.solid(0, 0, 0, .43, .43, .47); P.solid(0, .21, .4, .4, .08, .5); return P


def mesa_j(L):
    """Dining table laid with a chequered cloth, fruit in a bowl, four chairs."""
    P, b = new(1.9, 1.9, .95); b.box((0, 0, .735), (1.2, .85, .035), WL, B3(L, .01)); legs(b, 1.2, .85, .72, .026, WL, L); k = N(L, 10, 6, 3); G = lambda i, j: (-.55 + 1.1 * i / k, -.38 + .76 * j / k, .7545); [b.add([G(i, j), G(i + 1, j), G(i + 1, j + 1), G(i, j + 1)], [(0, 1, 2, 3)], FAB if (i + j) % 2 else CREAM) for i in range(k) for j in range(k)]
    n = N(L, 20, 10, 6); b.revolve([(0, 0), (.07, 0), (.08, .02), (.16, .08), (.155, .085), (.07, .03), (0, .03)], CLAY, n, 'z', (0, 0, .755)); L < 2 and [b.sphere((.07 * math.cos(a), .07 * math.sin(a), .835), (.04, .04, .038), Mat(c, .4), 6, 9) for a, c in zip(np.arange(5) * TAU / 5, ('e07a1f', 'c0392b', 'e9b92c', '6d9a45', 'e07a1f'))]; L < 2 and [b.tube([(.02, -.05 + .02 * i, .87), (.07, -.06 + .02 * i, .90), (.13, -.05 + .02 * i, .885)], [.012, .018, .008], Mat('e9c92c', .5), 6) for i in range(3)]
    for x, y, r in ((-.32, -.62, 180), (.32, -.60, 176), (-.32, .62, 4), (.32, .66, -7)): q = cadeira(L).b; b.merge(q, mv(x, y, 0, r))
    P.solid(0, 0, 0, 1.2, .85, .75); [P.solid(x, y, 0, .42, .42, .47) for x, y in ((-.32, -.62), (.32, -.6), (-.32, .62), (.32, .66))]; return P


# ------------------------------------------------------------------ kitchen
def cozinha(L):
    """Two and a half metres of kitchen: cupboards, granite top, sink, tiles, wall cupboards, dish rack."""
    P, b = new(2.5, .62, 2.2, seed=7); b.box((0, .02, .45), (2.48, .56, .74), P1, B3(L, .006)); b.box((0, .05, .05), (2.44, .48, .10), INKC); b.box((0, 0, .865), (2.5, .62, .04), GRAN, B3(L, .008), 2); b.box((0, .30, 1.15), (2.5, .015, .55), WHT)
    if L < 2: [b.box((-1.03 + .413 * i, -.268, .45), (.395, .018, .70), P1, B3(L, .005)) for i in range(6)]; [b.box((-1.03 + .413 * i + (.15 if i % 2 else -.15), -.285, .70), (.012, .016, .14), STEELB) for i in range(6)]
    b.box((.0, .15, 1.80), (2.5, .33, .66), P1, B3(L, .006)); L < 2 and [b.box((-1.03 + .413 * i, -.022, 1.80), (.395, .018, .62), P1, B3(L, .005)) for i in range(6)]
    if L == 0: [b.box((x, .291, z), (.004, .004, .55 if 1 else 0), GRANL) for x in np.arange(-1.2, 1.25, .2) for z in (1.15,)]; [b.box((0, .291, z), (2.5, .004, .004), GRANL) for z in (1.0, 1.15, 1.3)]
    s = -.55; b.box((s, 0, .876), (.62, .42, .02), STEELB, B3(L, .006)); b.box((s, 0, .884), (.52, .32, .008), Mat('5d6266', .3, .8)); L < 2 and b.tube(catmull([(s, .22, .885), (s, .22, 1.10), (s, .16, 1.18), (s, .08, 1.14)], 4), .012, STEELB, 8)
    if L < 2: [b.box((.02 + .05 * i, .06, .98), (.006, .20, .20), PORC, 0, 1) for i in range(5)]; b.box((.12, .06, .90), (.36, .30, .03), STEELB); b.revolve([(0, 0), (.05, 0), (.055, .12), (.04, .14), (.04, .16), (0, .16)], Mat('d9432f', .4), 12, 'z', (.62, .14, .885)); [b.revolve([(0, 0), (.035, 0), (.035, .10 + .03 * i), (.037, .10 + .03 * i), (.037, .125 + .03 * i), (0, .125 + .03 * i)], Mat(c, .4), 10, 'z', (.78 + .09 * i, .16, .885)) for i, c in enumerate(('2a6f97', 'f0c040', '2f8f4e'))]
    P.solid(0, 0, 0, 2.5, .62, .9); P.solid(0, .15, 1.45, 2.5, .34, .7); return P


def geladeira(L):
    """Fridge with magnets and, on top, the penguin that no Brazilian fridge goes without."""
    P, b = new(.7, .7, 2.05); b.box((0, .03, .90), (.68, .60, 1.76), WHT, B3(L, .03), 3); b.box((0, -.285, .62), (.67, .05, 1.16), WHT, B3(L, .02), 2); b.box((0, -.285, 1.50), (.67, .05, .54), WHT, B3(L, .02), 2); [b.box((-.28, -.325, z), (.025, .03, h), STEELB, B3(L, .008)) for z, h in ((.95, .40), (1.40, .24))]
    if L < 2:
        [b.box((x, -.313, z), (s, .006, s2), Mat(c, .5)) for x, z, s, s2, c in ((.10, 1.50, .06, .06, 'e4572e'), (.20, 1.42, .05, .05, 'f2c230'), (.02, 1.36, .10, .13, 'f6f2e4'), (.16, .98, .14, .10, 'f6f2e4'), (.20, 1.60, .04, .06, '2f8f4e'))]
        n = 14 if L == 0 else 8; b.revolve([(0, 0), (.055, 0), (.075, .05), (.072, .12), (.050, .19), (.045, .23), (.030, .265), (0, .27)], INKC, n, 'z', (.12, .02, 1.78)); b.sphere((.12, -.035, 1.87), (.052, .035, .075), PORC, 6, 9); b.tube([(.12, -.03, 2.0), (.12, -.075, 1.995)], [.014, .003], Mat('f0a020', .4), 6); [b.sphere((.12 + s * .03, -.045, 1.785), (.022, .035, .010), Mat('f0a020', .4), 4, 7) for s in (-1, 1)]; [b.sphere((.12 + s * .018, -.035, 2.012), .006, PORC, 4, 6) for s in (-1, 1)]
    P.solid(0, 0, 0, .7, .68, 1.8); return P


def fogao(L):
    P, b = new(.62, .62, 1.25); b.box((0, .02, .43), (.60, .56, .86), WHT, B3(L, .012), 2); b.box((0, -.268, .42), (.52, .02, .44), BLKG, B3(L, .008)); b.tube([(-.24, -.30, .67), (.24, -.30, .67)], .010, STEELB, 6); b.box((0, .02, .872), (.60, .56, .02), STEELB); n = N(L, 16, 9, 5)
    L < 2 and [b.revolve([(0, -.012), (.018, -.012), (.018, .012), (0, .012)], INKC, 10, 'y', (-.22 + .11 * i, -.27, .78)) for i in range(5)]; [b.revolve([(.02, 0), (.09, 0), (.09, .012), (.02, .012)], INKC, n, 'z', (x, y, .885)) for x in (-.15, .15) for y in (-.10, .16)]
    b.revolve([(0, 0), (.10, 0), (.105, .13), (.095, .13), (.09, .01), (0, .01)], STEELB, n, 'z', (-.15, -.10, .90)); L < 2 and b.tube([(-.05, -.10, 1.0), (.07, -.12, 1.02)], .010, INKC, 6); b.revolve([(0, 0), (.075, 0), (.08, .10), (.06, .115), (.085, .13), (.09, .21), (.05, .24), (0, .245)], Mat('c9ccd0', .35, .9), n, 'z', (.15, .16, .90)); P.solid(0, 0, 0, .6, .58, .9); return P


def filtro(L):
    """Clay water filter on its stand: cold water without electricity."""
    P, b = new(.4, .4, 1.35); b.box((0, 0, .42), (.36, .36, .03), WM); b.box((0, 0, .74), (.38, .38, .03), WM); legs(b, .36, .36, .74, .018, WM, L, .03); n = N(L, 24, 12, 7); b.revolve([(0, 0), (.125, 0), (.135, .02), (.140, .24), (.150, .25), (.150, .27), (.135, .28), (.135, .47), (.148, .48), (.148, .50), (.10, .53), (.03, .545), (.03, .575), (0, .58)], CLAY, n, 'z', (0, 0, .757)); b.tube([(0, -.13, .82), (0, -.185, .82), (0, -.19, .79)], .010, GOLD if L else Mat('e8e4d8', .4), 7); L < 2 and b.revolve([(0, 0), (.03, 0), (.036, .11), (.033, .11), (.027, .006), (0, .006)], Mat('b9d6dc', .08), 12, 'z', (.10, -.12, .757)); P.solid(0, 0, 0, .36, .36, 1.3); return P


# ------------------------------------------------------------------ bedroom
def cama(L, w=1.5):
    P, b = new(w + .06, 2.06, 1.0); b.box((0, 0, .20), (w, 1.98, .22), WM, B3(L, .01)); legs(b, w, 1.98, .10, .03, WD, L); cushion(b, (0, -.02, .42), (w - .02, 1.92, .24), CREAM, L, .06); b.box((0, 1.0, .60), (w + .06, .05, .82), WM, B3(L, .015), 2); cushion(b, (0, -.28, .455), (w + .05, 1.42, .23), FAB, L, .05); L < 2 and b.box((0, .40, .580), (w + .03, .24, .03), CREAM, B3(L, .01))
    for x in ((-w * .24, w * .24) if w > 1.2 else (0,)): cushion(b, (x, .74, .60), (.62, .40, .15), FAB2, L, pillow=True, rot=mv(rx=12)[:3, :3])
    P.solid(0, 0, 0, w, 2.0, .55); P.solid(0, 1., 0, w, .08, 1.); return P


def guarda(L):
    P, b = new(1.8, .6, 2.2); b.box((0, .01, 1.1), (1.8, .56, 2.2), WLZ, B3(L, .008)); L < 2 and [b.box((-.675 + .45 * i, -.278, 1.12), (.438, .018, 2.10), WLZ if i % 3 else WHT, B3(L, .004)) for i in range(4)]; L < 2 and [b.box((-.675 + .45 * i + (.17 if i % 2 == 0 else -.17), -.296, 1.05), (.014, .018, .30), STEELB) for i in range(4)]; L < 2 and b.box((.225, -.289, 1.12), (.40, .004, 1.9), Mat('aeb9bf', .04, 1.)); L < 2 and b.box((-.4, .05, 2.28), (.7, .36, .16), Mat('3f5f7f', .8), B3(L, .03)); P.solid(0, 0, 0, 1.8, .58, 2.2); return P


def criado(L):
    P, b = new(.45, .4, .95); b.box((0, 0, .28), (.44, .38, .42), WM, B3(L, .01)); L < 2 and [b.box((0, -.195, z), (.40, .012, .17), WL, B3(L, .004)) for z in (.18, .37)]; L < 2 and [b.sphere((0, -.21, z), .012, GOLD, 4, 6) for z in (.18, .37)]; legs(b, .44, .38, .07, .018, WD, L); n = N(L, 16, 9, 6); b.revolve([(0, 0), (.055, 0), (.06, .02), (.02, .05), (.045, .12), (.015, .20), (.01, .26), (0, .26)], PORC, n, 'z', (.06, .05, .49)); b.revolve([(.12, .20), (.08, .36), (.075, .36), (.115, .20)], SHADE, n, 'z', (.06, .05, .49)); L < 2 and b.box((-.11, -.05, .50), (.13, .19, .025), Mat('7a2f3a', .7), 0, 1, rot=mv(rz=12)[:3, :3]); P.solid(0, 0, 0, .44, .38, .5); P.light((.06, .05, .8), 'ffd9a0', 4); return P


def escriv(L, office=False):
    """Desk with a computer and a swivel chair (front of the desk = -Y is where one sits)."""
    P, b = new(1.4, 1.5, 1.25, seed=4); w = 1.4; b.box((0, .3, .73), (w, .66, .03), WHT if office else WL, B3(L, .008)); [b.box((s * (w / 2 - .02), .3, .36), (.03, .62, .72), GREYO if office else WL) for s in (-1, 1)]; b.box((0, .58, .45), (w - .06, .02, .40), GREYO if office else WL); L < 2 and b.box((.42, .30, .52), (.40, .56, .38), GREYO if office else WL, B3(L, .006))
    b.box((0, .46, 1.02), (.56, .025, .34), BLKG, B3(L, .006)); b.box((0, .445, 1.02), (.53, .004, .31), SCREEN); b.box((0, .48, .80), (.04, .03, .14), INKC); b.box((0, .47, .75), (.22, .16, .012), INKC)
    if L < 2: b.box((-.02, .20, .752), (.42, .14, .016), INKC, B3(L, .004)); b.box((.28, .20, .752), (.06, .10, .02), INKC, B3(L, .008)); b.box((-.46, .26, .755), (.22, .30, .02), PAPERW, 0, 1, rot=mv(rz=-9)[:3, :3]); b.revolve([(0, 0), (.036, 0), (.038, .09), (.034, .09), (.032, .006), (0, .006)], Mat('c0392b', .3), 12, 'z', (.50, .40, .746)); office and b.box((-.5, .52, .84), (.16, .03, .20), WM)
    q = Builder(); n = N(L, 10, 5, 5); [q.tube([(0, 0, .09), (.27 * math.cos(a), .27 * math.sin(a), .05)], .018, INKC, N(L, 6, 4, 3)) for a in np.arange(5) * TAU / 5]; L < 2 and [q.sphere((.27 * math.cos(a), .27 * math.sin(a), .03), .028, INKC, 4, 6) for a in np.arange(5) * TAU / 5]; q.tube([(0, 0, .08), (0, 0, .44)], .026, STEELB, n); q.box((0, 0, .47), (.48, .47, .08), FAB, B3(L, .035), 3); q.box((0, .25, .80), (.44, .07, .52), FAB, B3(L, .03), 3); q.tube([(0, .20, .46), (0, .30, .62)], .02, INKC, 6); L < 2 and [q.tube([(s * .25, .10, .48), (s * .28, .06, .66), (s * .28, -.14, .66)], .014, INKC, 6) for s in (-1, 1)]; b.merge(q, mv(.04, -.36, 0, 188)); P.solid(0, .3, 0, w, .66, .76); P.solid(.04, -.36, 0, .45, .45, .5); return P


GREYO = Mat('c5c9cb', .5)
def mesa_r(L):
    """Meeting table for eight."""
    P, b = new(4.0, 2.5, 1.0); o = rrect(3.2, 1.15, .4, N(L, 6, 3, 1)); b.extrude(o, .71, .75, WD, True); [b.box((s * .9, 0, .35), (.5, .6, .70), INKC, B3(L, .02)) for s in (-1, 1)]; ch = lambda x, y, r: b.merge((lambda q: (q.box((0, 0, .46), (.46, .46, .07), FAB, B3(L, .03), 2), q.box((0, .24, .76), (.44, .06, .50), FAB, B3(L, .025), 2), q.tube([(-.2, .2, .45), (-.2, -.18, .45), (-.2, -.2, .0), (-.2, .2, .0)], .014, STEELB, N(L, 6, 4, 3)), q.tube([(.2, .2, .45), (.2, -.18, .45), (.2, -.2, .0), (.2, .2, .0)], .014, STEELB, N(L, 6, 4, 3)), q)[-1])(Builder()), mv(x, y, 0, r))
    [ch(x, -.92, 180) for x in (-1.1, -.37, .37, 1.1)]; [ch(x, .92, 0) for x in (-1.1, -.37, .37, 1.1)]; L < 2 and [b.box((x, y, .757), (.21, .29, .006), PAPERW, 0, 1, rot=mv(rz=r)[:3, :3]) for x, y, r in ((-1.1, -.35, 4), (.37, -.34, -7), (1.1, .36, 176), (-.37, .33, 185))]; L < 2 and b.revolve([(0, 0), (.07, 0), (.075, .14), (.05, .18), (.055, .2), (0, .2)], Mat('b9d6dc', .08), 12, 'z', (0, 0, .75)); P.solid(0, 0, 0, 3.2, 1.15, .75); [P.solid(0, s * .95, 0, 2.8, .45, .5) for s in (-1, 1)]; return P


def bebedouro(L): P, b = new(.36, .36, 1.4); n = N(L, 18, 9, 6); b.box((0, 0, .50), (.32, .32, 1.0), WHT, B3(L, .02), 2); b.revolve([(0, 1.0), (.05, 1.0), (.05, 1.04), (.13, 1.09), (.135, 1.36), (.12, 1.40), (0, 1.40)], Mat('8fc4d8', .1), n, 'z'); b.box((0, -.165, .82), (.24, .02, .18), INKC); L < 2 and [b.tube([(x, -.17, .84), (x, -.21, .82)], .012, Mat(c, .4), 6) for x, c in ((-.05, '2f6fa8'), (.05, 'c0392b'))]; P.solid(0, 0, 0, .34, .34, 1.4); return P


def impressora(L): P, b = new(.7, .65, 1.15); b.box((0, 0, .45), (.62, .58, .9), GREYO, B3(L, .02), 2); b.box((0, .04, .98), (.60, .50, .16), INKC, B3(L, .02), 2); b.box((0, -.20, .88), (.36, .28, .02), PAPERW); L < 2 and [b.box((0, -.292, z), (.54, .01, .20), WHT, B3(L, .004)) for z in (.16, .40, .64)]; L < 2 and b.box((.20, -.22, 1.02), (.14, .10, .01), SCREEN, 0, 1, rot=mv(rx=25)[:3, :3]); P.solid(0, 0, 0, .62, .6, 1.05); return P


def lousa(L):
    P, b = new(1.8, .06, 1.2); b.box((0, 0, .6), (1.8, .03, 1.2), STEELB, B3(L, .006)); b.box((0, -.016, .6), (1.72, .004, 1.12), WHT); y = -.0195
    if L < 2: b.tube([(-.7, y, .25), (-.7, y, .95)], .006, INKC, 4); b.tube([(-.7, y, .25), (.1, y, .25)], .006, INKC, 4); [b.box((-.58 + .15 * i, y, .25 + h / 2), (.09, .003, h), Mat(c, .6)) for i, (h, c) in enumerate(((.18, '2a6f97'), (.30, '2a6f97'), (.24, 'e07a3f'), (.48, '2f8f4e')))]; text(b, 'META: SEXTA-FEIRA', .075, Mat('b7261c', .6), mv(.42, y, .82) @ RX, 'barlow-condensed-latin-700', 1); text(b, 'café: comprar!', .07, Mat('24466e', .6), mv(.42, y, .60) @ RX, 'barlow-condensed-latin-700', 1); text(b, 'quem mexeu no', .06, Mat('1d1f22', .6), mv(.42, y, .42) @ RX, 'barlow-condensed-latin-700', 1); text(b, 'ar-condicionado??', .06, Mat('1d1f22', .6), mv(.42, y, .33) @ RX, 'barlow-condensed-latin-700', 1)
    return P


# ------------------------------------------------------------------ bathroom
def privada(L): P, b = new(.4, .7, .8); n = N(L, 24, 12, 7); o = lambda sx, sy, z, cy=-.08: [(sx * math.cos(t), cy + sy * math.sin(t) * (1.12 if math.sin(t) < 0 else .9), z) for t in np.arange(n) * TAU / n]; loft(b, [o(.13, .20, 0), o(.12, .18, .12), o(.17, .22, .30), o(.185, .235, .39), o(.17, .22, .40)], PORC); loft(b, [o(.185, .24, .402), o(.19, .245, .42), o(.18, .235, .435)], WHT); b.box((0, .24, .58), (.38, .17, .36), PORC, B3(L, .03), 3); L < 2 and b.revolve([(0, 0), (.02, 0), (.02, .012), (0, .012)], STEELB, 10, 'z', (0, .24, .76)); P.solid(0, 0, 0, .38, .62, .5); return P


def pia_b(L):
    P, b = new(.8, .5, 1.95); b.box((0, .06, .42), (.76, .36, .60), WLZ, B3(L, .01)); b.box((0, 0, .80), (.80, .48, .06), PORC, B3(L, .02), 3); n = N(L, 22, 11, 7); b.revolve([(.17, .002), (.15, -.0), (.10, -.035), (0, -.045)], Mat('dfe4e4', .1), n, 'z', (0, -.04, .832)); L < 2 and b.tube(catmull([(0, .16, .83), (0, .16, .97), (0, .11, 1.0), (0, .05, .97)], 4), .012, STEELB, 8); b.box((0, .225, 1.48), (.70, .02, .85), Mat('b7c2c8', .03, 1.), B3(L, .006)); b.box((0, .20, 1.97), (.5, .06, .05), WARM); L < 2 and [b.revolve([(0, 0), (.025, 0), (.025, .12), (.012, .13), (.012, .16), (0, .16)], Mat(c, .4), 10, 'z', (x, .12, .83)) for x, c in ((.27, '2a8f8a'), (-.28, 'f3efe4'))]; P.solid(0, 0, 0, .8, .5, .85); return P


def chuveiro(L): P, b = new(.95, .95, 2.2); b.box((0, 0, .04), (.95, .95, .08), PORC, B3(L, .015)); [b.box(c, s, Mat('a9c4c8', .05), 0) for c, s in (((.0, -.47, 1.05), (.95, .010, 1.95)),)] if L < 0 else None; [b.tube([(x, -.47, .08), (x, -.47, 2.05)], .014, STEELB, 6) for x in (-.46, 0, .46)]; b.tube([(-.46, -.47, 2.05), (.46, -.47, 2.05)], .014, STEELB, 6); b.tube([(0, .46, 2.10), (0, .30, 2.10)], .014, STEELB, 7); b.revolve([(0, 0), (.09, 0), (.095, .02), (.06, .14), (.03, .17), (0, .17)], WHT, N(L, 18, 9, 6), 'z', (0, .22, 1.96)); L < 2 and b.box((0, .455, 1.12), (.10, .04, .10), STEELB, B3(L, .01)); L < 2 and b.box((.28, .43, 1.2), (.24, .10, .02), STEELB); P.solid(0, 0, 0, .95, .95, .09); P.solid(-.47, 0, 0, .03, .95, 2.0); return P


# ------------------------------------------------------------------ lobby and lifts
def balcao(L):
    """Reception desk with monitors, a bell and the visitors' book. The porter stands behind it (+Y)."""
    P, b = new(2.4, .8, 1.35); b.box((0, 0, .52), (2.4, .70, 1.04), WDZ, B3(L, .02), 2); b.box((0, -.06, 1.07), (2.5, .74, .05), GRANL, B3(L, .012), 2); b.box((0, -.36, .52), (2.0, .02, .70), WLZ, B3(L, .004)); b.box((0, .10, .98), (2.3, .5, .03), WL)
    for x in (.45, .88): b.box((x, .10, 1.24), (.40, .025, .26), INKC, B3(L, .006)); b.box((x, .114, 1.24), (.37, .003, .23), SCREEN); b.box((x, .08, 1.10), (.05, .05, .06), INKC)
    if L < 2: n = 14 if L == 0 else 8; b.revolve([(0, 0), (.045, 0), (.045, .006), (.038, .02), (.018, .036), (0, .038)], GOLD, n, 'z', (-.30, -.20, 1.095)); b.box((-.75, -.16, 1.102), (.34, .24, .014), PAPERW, 0, 1, rot=mv(rz=6)[:3, :3]); b.box((-.75, -.16, 1.098), (.37, .27, .01), Mat('6a2a22', .7), 0, 1, rot=mv(rz=6)[:3, :3]); b.revolve([(0, 0), (.05, 0), (.07, .10), (.05, .16), (.045, .16), (.06, .10), (0, .02)], PORC, n, 'z', (-1.05, -.05, 1.095)); [b.tube([(-1.05, -.05, 1.12), (-1.05 + .05 * math.cos(a), -.05 + .05 * math.sin(a), 1.32)], .003, LEAFM, 3) for a in np.arange(5) * TAU / 5]; [b.sphere((-1.05 + .05 * math.cos(a), -.05 + .05 * math.sin(a), 1.33), .022, Mat(c, .7), 4, 7) for a, c in zip(np.arange(5) * TAU / 5, ('d94a7c', 'f2c230', 'e4572e', 'f4f1ea', 'd94a7c'))]
    P.solid(0, 0, 0, 2.4, .72, 1.1); return P


def correio(L):
    P, b = new(1.6, .2, 1.1); b.box((0, 0, .55), (1.6, .18, 1.1), STEELB, B3(L, .008)); nx, nz = (8, 5) if L < 2 else (4, 2)
    for i in range(nx):
        for j in range(nz): b.box((-.70 + 1.4 * i / (nx - 1), -.094, .11 + .88 * j / (nz - 1)), (1.5 / nx - .02, .010, 1.0 / nz - .02), GREYO, B3(L, .003)); L == 0 and b.box((-.70 + 1.4 * i / (nx - 1), -.100, .15 + .88 * j / (nz - 1)), (.09, .006, .012), INKC)
    return P


def aviso(L):
    P, b = new(1.1, .05, .8); b.box((0, 0, .4), (1.1, .035, .8), WM, B3(L, .008)); b.box((0, -.016, .4), (1.02, .006, .72), Mat('b98d5c', .95)); y = -.021
    if L < 2:
        [b.box((x, y, z), (w, .003, h), Mat(c, .85), 0, 1, rot=mv(ry=r)[:3, :3]) for x, z, w, h, c, r in ((-.30, .48, .30, .40, 'f6f2e4', 3), (.05, .52, .22, .30, 'f2dc8a', -4), (.34, .46, .26, .36, 'f6f2e4', 2), (.05, .17, .30, .20, 'bfe0ea', 1), (-.32, .14, .20, .14, 'f4b9a0', -3))]
        T_ = lambda s, h, x, z, c='1d1f22': text(b, s, h, Mat(c, .7), mv(x, y - .003, z) @ RX, 'barlow-condensed-latin-700', 1); T_('CONDOMÍNIO', .036, -.30, .63, 'b7261c'); T_('reunião hoje', .030, -.30, .56); T_('às 20h (vai ter bolo)', .024, -.30, .50); T_('não corra', .034, .05, .57); T_('no corredor', .030, .05, .51); T_('GATO', .05, .34, .57, 'b7261c'); T_('ACHADO', .036, .34, .50); T_('atende por', .024, .34, .43); T_('Presidente', .030, .34, .38); T_('aulas de cavaquinho', .026, .05, .18)
    return P


def catraca(L):
    P, b = new(1.1, 1.3, 1.05); [b.box((s * .48, 0, .50), (.22, 1.25, 1.0), STEELB, B3(L, .04), 3) for s in (-1, 1)]; [b.box((s * .48, 0, 1.01), (.20, 1.2, .02), INKC) for s in (-1, 1)]; [b.tube([(-.37, 0, .86), (-.37 + .36 * math.cos(a) * .3 + .30, .30 * math.sin(a), .86 + .30 * math.cos(a) * -.5)], .018, STEELB, 8) for a in np.arange(3) * TAU / 3]; L < 2 and [b.box((s * .48, -.50, 1.025), (.12, .12, .008), SCREEN) for s in (-1, 1)]; [P.solid(s * .48, 0, 0, .22, 1.25, 1.0) for s in (-1, 1)]; return P


def carrinho_h(L):
    P, b = new(1.15, .65, 1.75); b.box((0, 0, .20), (1.1, .60, .06), Mat('7a1f2a', .9), B3(L, .02)); b.box((0, 0, .165), (1.13, .63, .03), GOLD); n = N(L, 9, 6, 4); [b.tube(catmull([(-.52, s * .28, .18), (-.52, s * .28, 1.35), (-.35, s * .28, 1.66), (.35, s * .28, 1.66), (.52, s * .28, 1.35), (.52, s * .28, .18)], N(L, 5, 3, 1)), .017, GOLD, n) for s in (-1, 1)]; b.tube([(0, -.28, 1.67), (0, .28, 1.67)], .015, GOLD, n); [b.revolve([(0, -.02), (.07, -.02), (.07, .02), (0, .02)], INKC, N(L, 14, 8, 6), 'y', (sx * .42, sy * .24, .07)) for sx in (-1, 1) for sy in (-1, 1)]
    [b.box((x, y, .23 + h / 2), (w, d, h), Mat(c, .6), B3(L, .04), 2) for x, y, w, d, h, c in ((-.28, 0, .42, .28, .62, '24466e'), (.20, .02, .46, .30, .46, '8a2f26'), (.22, 0, .34, .24, .24, '1f1f22'))][:0]; [b.box(p, s, Mat(c, .6), B3(L, .04), 2) for p, s, c in (((-.29, 0, .55), (.42, .28, .62), '24466e'), ((.23, .02, .47), (.46, .30, .46), '8a2f26'), ((.23, 0, .83), (.34, .24, .24), 'c08a2a'))]; P.solid(0, 0, 0, 1.1, .6, 1.0); return P


def plafon(L, r=.24): P, b = new(.5, .5, .1, air=1); n = N(L, 22, 11, 7); b.revolve([(0, 0), (r * .92, .0), (r, .02), (r, .055), (r * 1.06, .06), (r * 1.06, .085), (0, .085)], WARM, n, 'z'); b.revolve([(r * 1.0, .045), (r * 1.08, .045), (r * 1.08, .09), (r, .09)], STEELB, n, 'z'); return P
def painel_led(L): P, b = new(.62, .62, .03, air=1); b.box((0, 0, .015), (.58, .58, .02), Mat('eef4ff', .4, 0, 'lamp')); [b.box((s * .30, 0, .012), (.02, .62, .026), WHT) for s in (-1, 1)]; [b.box((0, s * .30, .012), (.62, .02, .026), WHT) for s in (-1, 1)]; return P


def lustre(L):
    """Hanging lamp of straw rings; hangs 0.9 m below the ceiling (origin = ceiling)."""
    P, b = new(.9, .9, .9, air=1); n = N(L, 28, 14, 8); b.tube([(0, 0, 0), (0, 0, -.45)], .008, INKC, 5); [b.revolve([(r - .012, z - .02), (r + .012, z - .02), (r + .012, z + .02), (r - .012, z + .02), (r - .012, z - .02)], GOLD, n, 'z') for r, z in ((.16, -.46), (.30, -.56), (.42, -.68), (.34, -.80), (.18, -.88))]; b.sphere((0, 0, -.68), .11, WARM, N(L, 9, 6, 4), n); L < 2 and [b.tube([(.16 * math.cos(a), .16 * math.sin(a), -.46), (.30 * math.cos(a), .30 * math.sin(a), -.56), (.42 * math.cos(a), .42 * math.sin(a), -.68), (.34 * math.cos(a), .34 * math.sin(a), -.80), (.18 * math.cos(a), .18 * math.sin(a), -.88)], .005, GOLD, 4) for a in np.arange(N(L, 16, 8, 4)) * TAU / N(L, 16, 8, 4)]; return P


CABW, CABD, CABH = 1.60, 1.50, 2.30
def elev_cab(L):
    """Lift cabin: brushed steel, mirror at the back, handrail, panel with the buttons, light in the ceiling. Door side = -Y. The walls exist only from the inside, so that the camera may stand behind them."""
    P, b = new(CABW + .1, CABD + .1, CABH + .1, air=1); w, d, h = CABW / 2, CABD / 2, CABH; ST = Mat('c2c7ca', .36, .6); STD = Mat('8b9094', .35, .9); GR = Mat('2a2c2f', .6); mid = V3(0, 0, h / 2)
    def face(pts, m):
        q = [V3(*p) for p in pts]; c = sum(q) / 4; n = np.cross(q[1] - q[0], q[2] - q[1]); b.add(q if np.dot(n, mid - c) > 0 else q[::-1], [(0, 1, 2, 3)], m)
    def wall(o, u, W, v0, v1, k, inward, m=ST, g=.007):
        """k plates with dark joints between them."""
        o, u, i_ = V3(*o), V3(*u), V3(*inward); at = lambda a, z, e=0: o + u * a + i_ * e + V3(0, 0, z); face([at(0, v0), at(W, v0), at(W, v1), at(0, v1)], GR)
        for j in range(k): x0, x1 = W * j / k + g, W * (j + 1) / k - g; face([at(x0, v0 + g, .006), at(x1, v0 + g, .006), at(x1, v1 - g, .006), at(x0, v1 - g, .006)], m)
    n = N(L, 10, 6, 4); b.tube([(-w + .1, d - .07, .86), (w - .1, d - .07, .86)], .018, STEELB, n); [b.tube([(s * (w - .06), d - .14, .86), (s * (w - .06), -d + .50, .86)], .018, STEELB, n) for s in (-1, 1)]; [b.tube([(s * (w - .06), y, .86), (s * (w - .003), y, .86)], .011, STEELB, 5) for s in (-1, 1) for y in (d - .25, -d + .60)] if L < 2 else None; [b.tube([(x, d - .07, .86), (x, d - .003, .86)], .011, STEELB, 5) for x in (-.5, .5)] if L < 2 else None
    for x, y in ((-.42, -.35), (.42, -.35), (-.42, .35), (.42, .35)): b.revolve([(.115, .0), (.115, -.012), (.09, -.012), (0, -.010)], WARM, N(L, 18, 8, 6), 'z', (x, y, h))
    pn = Builder(); pn.box((0, 0, 0), (.24, .02, 1.05), STD, B3(L, .006)); L < 2 and [pn.revolve([(0, -.016), (.017, -.014), (.020, -.010), (.020, 0)], Mat('f3ead0', .4, 0, 'sign') if (i + j) % 5 else Mat('ffb04a', .4, 0, 'lamp'), N(L, 10, 6, 4), 'y', (-.055 + .055 * i, -.002, -.34 + .075 * j)) for i in range(3) for j in range(8)]; pn.box((0, -.012, .40), (.17, .006, .10), BLKG); L < 2 and text(pn, 'CAP. 8 PESSOAS', .020, INKC, mv(0, -.0125, -.45) @ RX, 'barlow-condensed-latin-700', 1); b.merge(pn, mv(w - .022, -d + .30, 1.25, -90))
    b.outward(); b.fixed = True  # the pieces above are turned by the usual rule, the walls below are meant to be seen from inside only
    face([(-w, -d, 0), (w, -d, 0), (w, d, 0), (-w, d, 0)], Mat('3d3a39', .45)); face([(-w, -d, h), (w, -d, h), (w, d, h), (-w, d, h)], WHT); k = N(L, 3, 3, 1)
    for s in (-1, 1): wall((s * w, -d, 0), (0, 1, 0), 2 * d, .10, h, k, (-s, 0, 0)); face([(s * (w - .012), -d, 0), (s * (w - .012), d, 0), (s * (w - .012), d, .10), (s * (w - .012), -d, .10)], GR); wall((s * w, -d, 0), (-s, 0, 0), .335, 0, h, 1, (0, 1, 0))
    wall((-w, d, 0), (1, 0, 0), 2 * w, .10, .90, 3, (0, -1, 0)); face([(-w, d - .012, 0), (w, d - .012, 0), (w, d - .012, .10), (-w, d - .012, .10)], GR); [face([(x0, d - .010, z0), (x1, d - .010, z0), (x1, d - .010, z1), (x0, d - .010, z1)], ST) for x0, x1, z0, z1 in ((-w, w, .90, .935), (-w, w, h - .05, h), (-w, -w + .03, .935, h - .05), (w - .03, w, .935, h - .05))];  # the mirror itself is an opening: src/game/predios.ts puts the other side behind it
    wall((-w + .335, -d, 0), (1, 0, 0), 2 * w - .67, 2.12, h, 1, (0, 1, 0))
    return P


def elev_folha(L): P, b = new(.52, .05, 2.12, air=1); b.box((0, 0, 1.06), (.52, .04, 2.12), Mat('c2c7ca', .38, .55), B3(L, .006)); L < 2 and [b.box((x, sy * .021, 1.06), (.006, .004, 2.0), Mat('6d7276', .4, .6)) for x in (-.13, .13) for sy in (-1, 1)]; return P


def mochila(L):
    """Packed parachute with its harness, standing on the floor."""
    P, b = new(.42, .34, .58, air=1); b.box((0, .02, .29), (.36, .20, .52), CLO1, B3(L, .06), 3); b.box((0, -.095, .20), (.28, .07, .26), CLO1, B3(L, .03), 2); b.box((0, .02, .53), (.30, .16, .07), CLO2, B3(L, .025), 2); n = N(L, 7, 5, 3); [b.tube(catmull([(s * .11, .12, .52), (s * .15, .17, .42), (s * .15, .17, .20), (s * .11, .12, .08)], N(L, 5, 3, 1)), .017, INKC, n) for s in (-1, 1)]; b.tube(catmull([(-.05, .02, .56), (0, .02, .61), (.05, .02, .56)], N(L, 5, 3, 1)), .010, INKC, n); L < 2 and b.box((.13, -.10, .40), (.05, .03, .09), Mat('d9231c', .4), .008); L < 2 and b.box((0, -.133, .22), (.16, .006, .10), Mat('f2f2ee', .6)); return P


def enc_caixa(L, w=.34, d=.26, h=.22, frag=False):
    """Parcel: cardboard box, tape and label in the colour of the shop (paint 1)."""
    P, b = new(w, d, h); C1, C2, P1 = Mat('b98a56', .88), Mat('a87a49', .88), Mat('ffffff', .35, 0, 'paint'); q = B3(L, .005); b.box((0, 0, h / 2), (w, d, h), C1, q, 1)
    if L < 2: b.box((0, 0, h / 2), (.058, d + .003, h + .003), P1); b.box((w * .27, -d / 2 - .0015, h * .56), (w * .34, .002, h * .46), WHT); [b.box((w * .27, -d / 2 - .003, h * (.70 - .07 * k)), (w * (.26 - .05 * (k % 3)), .001, .004), INKC) for k in range(4)]; b.box((-w * .26, 0, h + .0015), (w * .30, d * .42, .002), P1)
    if L == 0: [b.box((w * .14 + .0052 * k, -d / 2 - .003, h * .40), (.003 if k % 3 else .0016, .001, .022), INKC) for k in range(11)]; [b.box((0, s * (d / 2 + .0006), h * .5), (w * .9, .0006, .0025), C2) for s in (-1, 1)]
    if frag: R_ = Mat('c3141c', .5); L < 2 and [text(b, 'FRÁGIL', h * .20, R_, M4(np.c_[[-s, 0, 0], [0, 0, 1], [0, s, 0]], (-w * .22, s * (d / 2 + .0025), h * .62)), res=1, w=w * .42) for s in (-1, 1)]; L == 0 and [b.box((-w * .22, s * (d / 2 + .0015), h * .62), (w * .46, .001, h * .30), WHT) for s in (-1, 1)]
    return P


def enc_saco(L):
    """Plastic mailer in the colour of the shop."""
    P, b = new(.34, .26, .10); P1 = Mat('ffffff', .34, 0, 'paint'); n = N(L, 9, 6, 3); u = np.linspace(-1, 1, n); f = lambda s: np.array([[(x * .17, y * .13, .05 + s * .048 * (1 - abs(x) ** 3.2) ** .55 * (1 - abs(y) ** 3.2) ** .55 * (1 + .16 * math.sin(7 * x + 2) * math.cos(6 * y))) for y in u] for x in u]); b.grid(f(1), P1); b.grid(f(-1), P1, flip=True)
    if L < 2: b.box((.05, .01, .1005), (.13, .10, .0016), WHT); [b.box((.05, .035 - .016 * k, .1018), (.10 - .02 * (k % 3), .004, .0006), INKC) for k in range(4)]
    return P


def pilha_enc(L):
    """Parcels waiting in a corner for whoever never comes down to fetch them."""
    P, b = new(1.1, .7, 1.05); r = np.random.default_rng(5)
    for x, y, z, k in ((-.34, .05, 0, 1), (.08, .08, 0, 0), (.40, .02, 0, 0), (-.30, .02, .30, 0), (.10, .06, .22, 1), (-.26, .05, .52, 2), (.12, .04, .52, 0), (.42, .06, .22, 2), (.10, .05, .74, 2)):
        q = [lambda: enc_caixa(L), lambda: enc_caixa(L, .40, .32, .30, True), lambda: enc_saco(L)][k](); a = r.uniform(-.2, .2); b.merge(q.b, M4(np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1.]]), (x, y, z)))
    return P


def porta_i(L, m=None, num=False):
    """Inner door leaf, hinged at the origin, 0.82 wide."""
    P, b = new(.84, .05, 2.1, air=1); m = m or WR; w = .82; b.box((w / 2, 0, 1.05), (w, .038, 2.08), m, B3(L, .004)); L < 2 and [b.box((w / 2, s * .020, z), (w - .24, .008, h), m, B3(L, .004)) for s in (-1, 1) for z, h in ((.52, .74), (1.48, .92))]; [b.tube([(w - .07, s * .02, 1.0), (w - .07, s * .055, 1.0), (w - .19, s * .055, 1.0)], .010, STEELB, N(L, 8, 5, 4)) for s in (-1, 1)]; num and L < 2 and b.revolve([(0, -.004), (.014, -.004), (.014, 0)], GOLD, 10, 'y', (w / 2, -.022, 1.52)); return P


def porta_v(L): P, b = new(1.0, .05, 2.3, air=1); G_ = Mat('9fb8bd', .04); [b.box((x, 0, 1.13), (.06, .045, 2.26), INKC, B3(L, .006)) for x in (-.47, .47)]; [b.box((0, 0, z), (1.0, .045, h), INKC, B3(L, .006)) for z, h in ((.05, .10), (2.22, .08))]; b.tube([(-.36, -.05, .85), (-.36, -.05, 1.45)], .014, STEELB, 8); b.tube([(-.36, .05, .85), (-.36, .05, 1.45)], .014, STEELB, 8); [b.tube([(-.36, -.05, z), (-.36, .05, z)], .009, STEELB, 6) for z in (.9, 1.4)]; return P


CASA = dict(sofa=sofa, poltrona=lambda L: sofa(L, .95, 1), mesa_c=mesa_c, rack_tv=rack_tv, estante=estante, luminaria=luminaria, quadro_a=lambda L: quadro(L, 0), quadro_b=lambda L: quadro(L, 1), quadro_c=lambda L: quadro(L, 2), espada=espada, palmeirinha=palmeirinha, cortina=cortina, rede_v=rede, cadeira_j=cadeira, mesa_j=mesa_j,
            cozinha=cozinha, geladeira=geladeira, fogao=fogao, filtro=filtro, cama_c=cama, cama_s=lambda L: cama(L, .92), guarda=guarda, criado=criado, escriv=escriv, estacao_t=lambda L: escriv(L, True), mesa_r=mesa_r, bebedouro=bebedouro, impressora=impressora, lousa=lousa, privada=privada, pia_b=pia_b, chuveiro=chuveiro,
            balcao=balcao, correio=correio, aviso=aviso, catraca=catraca, carrinho_h=carrinho_h, plafon=plafon, painel_led=painel_led, lustre=lustre, elev_cab=elev_cab, elev_folha=elev_folha, mochila=mochila, enc_caixa=enc_caixa, enc_fragil=lambda L: enc_caixa(L, .42, .34, .30, True), enc_saco=enc_saco, pilha_enc=pilha_enc, porta_i=porta_i, porta_a=lambda L: porta_i(L, WDZ, True), porta_v=porta_v)
def trafo(L):
    """Pole transformer: oil tank with cooling fins, bushings, fuse links on a wooden arm, wires. The pole runs through the origin; the tank hangs on the side of -y."""
    P, b = new(1.9, 1.3, 1.9, air=1); CZ = Mat('7f8a86', .5, .25); CZD = Mat('5d6764', .55, .25); PORC = Mat('6b3b26', .28); MAD = Mat('6f5a45', .92); COB = Mat('2a2b2d', .7); n = N(L, 26, 14, 7); y = -.50; c = (0, y)
    b.revolve([(.0, .06), (.235, .06), (.262, .085), (.262, .80), (.275, .81), (.275, .845), (.255, .86), (.20, .885), (.0, .90)], CZ, n, 'z', (0, y, 0))
    if L < 2:
        for k in range(N(L, 9, 5, 0)): a = math.pi * (1.12 + .76 * k / max(1, N(L, 9, 5, 0) - 1)); M = mv(math.cos(a) * .262, y + math.sin(a) * .262, .43, rz=math.degrees(a)); q = Builder(); q.box((.055, 0, 0), (.11, .014, .56), CZD, .004 if L == 0 else 0); b.merge(q, M)
        for z in (.24, .68): bx(b, -.05, .05, -.27, -.03, z - .03, z + .03, GALV); b.tube([(math.cos(t) * .112, math.sin(t) * .112, z) for t in np.linspace(0, 2 * math.pi, N(L, 15, 9, 5))], .016, GALV, N(L, 6, 4, 3))
        # three bushings on the lid, the low voltage row at the side
        for k, x in enumerate((-.13, 0, .13)):
            pr = [(.0, .0), (.034, .0)]; [pr.extend([(.044, .03 + .038 * i), (.026, .046 + .038 * i)]) for i in range(4)]; pr += [(.018, .19), (.012, .205), (.012, .235), (.0, .235)]; b.revolve(pr, PORC, N(L, 12, 7, 4), 'z', (x, y + .04 * (1 - abs(k - 1)), .872))
        for x in (-.12, -.04, .04, .12): b.revolve([(.0, .0), (.02, .0), (.02, .03), (.013, .05), (.0, .05)], PORC, N(L, 8, 5, 3), 'y', (x, y + .26, .70))
        b.box((0, y - .268, .56), (.20, .004, .13), YEL); [text(b, 'ELEN', .062, Mat('4b1f86', .5), mv(0, y - .2715, .585) @ RX), text(b, 'PERIGO', .026, BLK, mv(0, y - .2715, .525) @ RX)] if L == 0 else None
        if L == 0: b.box((.16, y - .222, .30), (.10, .004, .075), WHT, 0); text(b, '75 kVA', .022, BLK, mv(.16, y - .2255, .30) @ RX)
    # the arm with its insulators and fuse links
    z = 1.42; b.box((0, -.115, z), (1.76, .09, .11), MAD, .006 if L == 0 else 0)
    if L < 2:
        [b.tube([(s * .42, -.115, z - .05), (0, -.075, z - .44)], .012, GALV, N(L, 6, 4, 3)) for s in (-1, 1)]; H = []
        for x in (-.72, -.30, .72):
            b.revolve([(.0, .0), (.012, .0), (.012, .05), (.045, .055), (.052, .075), (.034, .088), (.042, .105), (.026, .125), (.030, .145), (.0, .158)], PORC, N(L, 12, 7, 4), 'z', (x, -.115, z + .055)); H.append((x, -.115, z + .19))
        for k, x in enumerate((-.52, -.10, .52)):
            b.tube([(x, -.17, z - .02), (x, -.24, z - .10)], .010, GALV, N(L, 6, 4, 3)); b.tube([(x, -.235, z + .04), (x, -.315, z - .27)], .017, Mat('d9c7a0', .5), N(L, 8, 5, 3)); b.revolve([(.0, -.15), (.022, -.15), (.034, -.08), (.022, -.05), (.034, .0), (.022, .03), (.034, .08), (.022, .15), (.0, .15)], PORC, N(L, 8, 5, 3), 'z', (x, -.20, z - .10))
            top = [(-.13, 0, .13)[k], y + .04 * (1 - abs(k - 1)), 1.10]; b.tube(catmull([(x, -.31, z - .27), (x * .8, -.40, z - .34), (top[0] * 1.2, y + .02, 1.22), tuple(top)], N(L, 7, 3, 1)), .008, COB, N(L, 6, 4, 3)); a = H[k]; b.tube(catmull([a, ((a[0] + x) / 2, -.20, z + .16), (x, -.225, z + .05)], N(L, 6, 3, 1)), .007, COB, N(L, 5, 4, 3))
        b.tube(catmull([(.08, y + .30, .70), (.10, -.14, .62), (.09, -.10, .20), (.085, -.085, -.55), (.08, -.08, -1.05)], N(L, 6, 3, 1)), .014, COB, N(L, 6, 4, 3))
    return P


def poste_c(L):
    """Pole of concrete, as on every street in Brazil: tapered, with the low voltage rack, the telephone box and a small street light."""
    P, b = new(1.2, 1.2, 10, air=0); CO = Mat('a39d92', .93); COD = Mat('8b857b', .95); PORC = Mat('6b3b26', .28); COB = Mat('2a2b2d', .7); n = N(L, 18, 10, 6); r = lambda z: .172 - .0078 * z
    b.revolve([(.0, -.3), (.176, -.3), (.172, 0), (r(5), 5), (r(9.6), 9.6), (r(9.6) - .012, 9.63), (.0, 9.63)], CO, n, 'z')
    if L < 2:
        [b.revolve([(r(z) + .0015, z), (r(z) + .004, z + .012), (r(z) + .0015, z + .024)], COD, n, 'z') for z in (1.35, 3.0, 4.6, 7.4)]
        for i in range(4): z = 6.35 + .20 * i; b.tube([(0, .06, z), (0, .20, z)], .010, GALV, N(L, 6, 4, 3)); b.revolve([(.0, -.05), (.030, -.05), (.036, -.028), (.026, .0), (.036, .028), (.030, .05), (.0, .05)], PORC, N(L, 10, 6, 4), 'z', (0, .21, z))
        b.tube([(0, .205, 6.24), (0, .205, 7.06)], .012, GALV, N(L, 6, 4, 3)); b.box((0, .19, 5.55), (.17, .10, .24), COB, .01 if L == 0 else 0); b.tube(catmull([(0, .20, 5.68), (.03, .24, 6.0), (.02, .22, 6.35)], N(L, 5, 3, 1)), .012, COB, N(L, 6, 4, 3))
        b.box((0, -.166, 1.72), (.10, .006, .15), CREAMP); [text(b, 'ELEN', .030, Mat('4b1f86', .5), mv(0, -.1705, 1.755) @ RX), text(b, '0874', .034, BLK, mv(0, -.1705, 1.70) @ RX)] if L == 0 else None
        for z in (7.9, 8.1): b.tube([(math.cos(t) * (r(z) + .008), math.sin(t) * (r(z) + .008), z) for t in np.linspace(0, 2 * math.pi, N(L, 13, 9, 5))], .009, GALV, 4)
    b.tube(catmull([(0, 0, 7.95), (0, .5, 8.45), (0, 1.35, 8.72)], N(L, 5, 3, 1)), .026, GALV, N(L, 8, 5, 3)); lum(b, mv(0, 1.30, 8.74, rz=90), L, .62, .24); P.light((0, 1.65, 8.66), 'ffd9a0', 13); P.solid(0, 0, 0, .34, .34, 9.6); return P


CASA['trafo'] = trafo; CASA['poste_c'] = poste_c
if __name__ == '__main__': run(CASA)
