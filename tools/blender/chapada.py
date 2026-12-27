"""Chapada do Calorão: the tall fall over a cliff of red sandstone, pillars of the same stone, a World Cup stadium one walks into, the obelisk at the centre of a continent, a trough-viola as tall as a house, the great thatched house of a village, combines in the soya, golden fish of the clear river and a thermometer that never goes below forty."""
import math
from comum import *
import arch, feira as Fe
from flora import Cards
from carkit import M4
from props import text
from neblina import cascata, interior, MAD, MAD2, PED, PED2, OURO, hexc
from pantanal import mesa_p, escala
from lencois import giro, PRETO

TAU = 2 * math.pi; BR = Mat('f4f3ee', .5); CO = Mat('b9b6af', .9); CO2 = Mat('8d8a84', .92); ACO = Mat('9aa2a6', .4, .7); TUBO = Mat('2c3034', .5, .4); LAMP_ = Mat('fff6e0', .2, 0, 'lamp'); VDE = Mat('1f7a45', .5); AMA = Mat('f2c01c', .45); LAR = Mat('e8741c', .45, .1); GRAN = Mat('9c948a', .85); PALHA = [Mat(c, .97) for c in ('b09a62', 'a08a54', 'bfa970')]; PAU = Mat('6a4a2e', .85); URU = Mat('b8432a', .85); ARE = [Mat(c, .92) for c in ('a8644a', 'b5745a', '9c5a44', 'bd8468', 'a25f48', 'b06c52')]; GX = Mat('3b5964', .05, 0, 'glass')
ARENITO = ['98594a', 'ad7058', '9e5e4a', 'b87e64', 'a4654e', 'bd8a6c', '965846', 'ad745a']


# ------------------------------------------------------------------ red stone
def pedra(L, k):
    """A pillar or a wall that the wind has left standing: beds of red and ochre, hard ones that stick out over soft ones."""
    w, d, h = ((4.6, 4.0, 15.), (9.0, 4.4, 10.5), (3.2, 3.0, 8.5))[k]; P = Prefab(2.4 * w, 2.4 * d, h + 1, seed=70 + k); b, rg = P.b, P.rg; n, m = ((34, 30), (18, 16), (8, 9))[L]; q = rg.uniform(0, 6.28, 8); lay = rg.uniform(-1, 1, 16); cam = lambda t: float(np.interp(t * 15, np.arange(16), lay))
    def r(t, a): z = 1 - .28 * t - .55 * max(0, t - .86) ** 1.4 * 6; return max(.05, z * (1 + .13 * cam(t) + .10 * math.sin(2 * a + q[0] + 2 * t) + .07 * math.sin(5 * a + q[1] + 3 * t) + .05 * math.sin(9 * a + q[2])) + (.22 * max(0, .12 - t) / .12))
    G = np.array([[(w * r(i / n, TAU * j / m) * math.cos(TAU * j / m) + .8 * math.sin(q[3] + 2.2 * i / n), d * r(i / n, TAU * j / m) * math.sin(TAU * j / m), -1.2 + (h + 1.2) * i / n) for j in range(m)] for i in range(n + 1)]); b.grid(G, ARE[0], closed_v=True, matfn=lambda i, j: ARE[int(i / n * 13 + .4) % 6]); b.add([tuple(v) for v in G[-1]], [tuple(range(m))], ARE[3]); P.solid(0, 0, -1, 1.7 * w, 1.7 * d, h * .55); P.solid(0, 0, 0, 1.3 * w, 1.3 * d, h); return P


# ------------------------------------------------------------------ the stadium
def arquibancada(L, longa):
    """One of the four stands: twenty-six rows in two tiers with seats of four colours, a roof that hangs out over them, slanting ribs behind. The pitch lies towards -y, the front of the first row at y 0."""
    w = 110. if longa else 70.; P = Prefab(w + 1, 33, 27, seed=80 + longa); b, rg = P.b, P.rg; y, z = 0., 1.5; CAD = [Mat(c, .6) for c in ('1f7a45', '2f9a5a', 'f2c01c', 'eef0ea', '1b5f38')]; m = (int(w / 1.1), int(w / 3.3), int(w / 14))[L]; X = np.linspace(-w / 2, w / 2, m + 1); cor = rg.integers(0, 5, (30, m)); cor[:, :] = np.where(rg.uniform(0, 1, cor.shape) < .55, 0, cor); corr = lambda x: abs(((x + w / 2) % 13.6) - 6.8) < .62
    AIS = [x for x in np.arange(-w / 2 + 6.8, w / 2, 13.6)]; ENT = [x for x in AIS if abs(x) < 8]; ed = [-w / 2] + [v for x in ENT for v in (x - 1.1, x + 1.1)] + [w / 2]
    for a, c in zip(ed[::2], ed[1::2]): b.box(((a + c) / 2, -.10, z / 2), (c - a, .20, z), CO); L < 2 and b.box(((a + c) / 2, -.10, z + .5), (c - a, .06, .06), ACO); P.solid((a + c) / 2, -.1, 0, c - a, .25, z + .55)
    for x in ENT: # steps from the grass to the first row
        for k in range(9): b.box((x, -1.89 + .21 * k + .105, .105 + .1055 * k), (2.2, .21, .211 * (k + 1)), CO); P.solid(x, -1.89 + .21 * k + .105, 0, 2.2, .21, .211 * (k + 1))
        [b.tube([(x + e * 1.12, -1.9, .9), (x + e * 1.12, 0, 2.8)], .03, ACO, 5) for e in (-1, 1)] if L < 2 else None
    for i in range(26):
        if i == 15: y += 2.4; b.add([(-w / 2, y - 2.4, z), (w / 2, y - 2.4, z), (w / 2, y, z), (-w / 2, y, z)], [(0, 1, 2, 3)], CO); P.solid(0, y - 1.2, 0, w, 2.4, z)
        ri = .40 if i < 15 else .46; z += ri; b.add([(-w / 2, y, z - ri), (w / 2, y, z - ri), (w / 2, y, z), (-w / 2, y, z)], [(0, 1, 2, 3)], CO2); b.add([(-w / 2, y, z), (w / 2, y, z), (w / 2, y + .85, z), (-w / 2, y + .85, z)], [(0, 1, 2, 3)], CO); P.solid(0, y + .425, 0, w, .85, z)
        [(b.box((x, y - .21, z - ri + ri / 4), (1.2, .42, ri / 2), CO2), x in ENT and P.solid(x, y - .21, z - ri, 1.2, .42, ri / 2)) for x in AIS] if L < 2 and i else None
        ln = [j for j in range(m) if not (L < 2 and corr((X[j] + X[j + 1]) / 2))]
        for j in ln: # seat and back in one bent strip
            x0, x1 = X[j] + .04, X[j + 1] - .04; b.add([(x0, y + .30, z + .42), (x1, y + .30, z + .42), (x1, y + .66, z + .40), (x0, y + .66, z + .40), (x0, y + .72, z + .82), (x1, y + .72, z + .82)], [(0, 1, 2, 3), (3, 2, 5, 4)], CAD[cor[i, j]])
            if L == 0: b.add([(x0, y + .75, z + .82), (x1, y + .75, z + .82), (x1, y + .69, z + .36), (x0, y + .69, z + .36)], [(3, 2, 1, 0)], CAD[cor[i, j]])
        y += .85
    top, yb = z, y; b.box((0, yb + .15, top + .7), (w, .3, 1.4), CO); P.solid(0, yb + .15, 0, w, .3, top + 1.4)
    for s in (-1, 1): # the ends of the stand
        pf = [(0, 0), (0, 1.5), (15 * .85, 1.5 + 6.0), (15 * .85 + 2.4, 1.5 + 6.0), (yb, top), (yb + .3, top + 1.4), (yb + .3, 0)]; b.add([(s * w / 2, a, c) for a, c in pf], [tuple(range(7))[::-1] if s < 0 else tuple(range(7))], CO); b.add([(s * (w / 2 + .02), a, c) for a, c in pf], [tuple(range(7)) if s < 0 else tuple(range(7))[::-1]], CO)
    H = top + 7.2; nb = max(3, round(w / 9.5)) # ribs, roof, skin
    b.add([(w / 2, yb + .32, 0), (-w / 2, yb + .32, 0), (-w / 2, yb + .32, top + 1.4), (w / 2, yb + .32, top + 1.4)], [(0, 1, 2, 3)], CO); K = Face(b, (w / 2, yb + .32, 0), (-1, 0, 0), L) # the wall one sees from the street: gates, a band of colour, windows of the rooms under the seats
    if L < 2:
        K.box(0, 4.3, w, 5.2, 0, .06, VDE); [(K.box(q, 0, q + 4.4, 3.4, 0, .05, Mat('20282c', .3)), K.box(q - .25, 0, q, 3.65, 0, .22, BR), K.box(q + 4.4, 0, q + 4.65, 3.65, 0, .22, BR), K.box(q - .25, 3.4, q + 4.65, 3.75, 0, .26, BR), [K.box(q + .55 + 1.1 * i - .03, 0, q + .55 + 1.1 * i + .03, 3.4, .05, .10, ACO) for i in range(4)] if L == 0 else None, K.box(q - .2, 7.2, q + 4.6, 9.2, 0, .05, GX), K.box(q - .3, 9.2, q + 4.7, 9.4, 0, .16, BR), K.box(q - .3, 7.0, q + 4.7, 7.2, 0, .16, BR)) for q in (4 + (w - 12.4) * i / max(1, nb - 1) for i in range(nb))]
        vao = [(a, c) for a, c in zip(ed[::2], ed[1::2])]; PAL = ['GUARAVILA', 'COLHETUDO', 'RÁDIO MARESIA', 'PICOLÉ DO XÔ MANO', 'BANCO DO CERRADÃO', 'VENTILADORES & CIA', 'BOCAIUVA GELADA', 'MODAS FRESQUINHAS', 'BAR DO SEU BUGRINHO', 'HOTEL CENTRO DA AMÉRICA', 'FURRUNDU DA BEGA']; COR_ = [('f2c01c', '1d1b18'), ('e8741c', 'ffffff'), ('1f5f9a', 'ffffff'), ('d9362a', 'ffffff'), ('1f7a45', 'fff2a0'), ('f4f3ee', '1f5f9a'), ('7a3fa0', 'ffffff')]; kk = 0
        for a, c in vao:
            m_ = max(1, int((c - a) / 9.2)); la = (c - a - .4) / m_
            for i in range(m_): x0 = a + .2 + la * i; f_, t_ = COR_[kk % 7]; b.box((x0 + la / 2, -.24, 0.98), (la - .1, .08, .92), Mat(f_, .5)); text(b, PAL[kk % 11], .46, Mat(t_, .5), M4(np.c_[[1, 0, 0], [0, 0, 1], [0, -1, 0]], (x0 + la / 2, -.285, .98))); kk += 1
        [b.tube([(-w / 2, a, h), (w / 2, a, h)], .10, BR, 5 if L == 0 else 3) for a, h in ((yb + 6.12, 3.0), (yb + 3.3, 13.0))]
    for i in range(nb + 1):
        x = -w / 2 + .6 + (w - 1.2) * i / nb; b.tube([(x, yb + 6.0, 0), (x, yb + 2.4, H - 1.0), (x, yb - .6, H + 1.0), (x, 1.5, H + .1)], .30 if L == 0 else .4, BR, (8, 5, 3)[L]); L < 2 and b.tube([(x, yb + 2.4, H - 1.0), (x, yb * .55, H - 1.2), (x, 1.5, H - .2)], .14, BR, 5 if L == 0 else 3); L == 0 and [b.tube([(x, 1.5 + (yb - 2) * t, H + .1 + .9 * t), (x, 1.5 + (yb - 2) * (t + .08), H - .3 - .9 * t)], .07, BR, 4) for t in np.arange(.08, .95, .14)]; P.solid(x, yb + 6.0, 0, .8, .8, 6)
    Y = [1.2, yb * .3, yb * .62, yb + .4, yb + 2.6]; Z_ = [H + .35, H + .85, H + 1.25, H + 1.4, H - .5]; b.grid(np.array([[(x, a, c) for a, c in zip(Y, Z_)] for x in (-w / 2 - .3, w / 2 + .3)]), BR); b.grid(np.array([[(x, a, c - .16) for a, c in zip(Y, Z_)] for x in (-w / 2 - .3, w / 2 + .3)]), Mat('d6d8d4', .7), flip=True); b.box((0, 1.15, H + .2), (w + .6, .2, .5), BR); L < 2 and [b.box((x, 1.4, H - .02), (2.6, .5, .16), LAMP_) for x in np.linspace(-w / 2 + 5, w / 2 - 5, 12 if longa else 8)]
    mm = (int(w / 2.6), int(w / 5.2), 4)[L]; xs = np.linspace(-w / 2, w / 2, mm + 1); F_ = [(yb + 6.2, 2.8), (yb + 5.0, 7.5), (yb + 3.4, 13.), (yb + 2.5, H - 1.4)]
    for i in range(mm): # panels of the skin, some of them open
        if L < 2 and i % 5 == 2: continue
        x0, x1 = xs[i] + .1, xs[i + 1] - .1; c = (BR, Mat('dfe8df', .5), VDE)[0 if i % 7 else 2 if i % 2 else 1]; b.grid(np.array([[(x0, a, h) for a, h in F_], [(x1, a, h) for a, h in F_]]), c, flip=True); b.grid(np.array([[(x0, a - .06, h) for a, h in F_], [(x1, a - .06, h) for a, h in F_]]), CO2)
    G = Face(b, (9, yb + 6.4, 0), (-1, 0, 0), L); longa and (G.box(0, 9.0, 18, 12.0, -1.6, .1, VDE), P.sign(G, .6, 9.4, 17.4, 11.6, .14, 'nome')); [P.light((x, 2.2, H - 1.4), 'f4f8ff', 26) for x in ((-34, 0, 34) if longa else (-18, 18))]; return P


def torre_luz(L):
    """A corner tower: stairs in a cage of steel and a screen that looks at the pitch."""
    P = Prefab(9, 6, 31, seed=82); b = P.b; [b.box((x, y, 14), (.5, .5, 28), BR) for x in (-3.4, 3.4) for y in (-1.6, 1.6)]; [b.box((0, 0, z), (7.4, 3.8, .22), CO) for z in np.arange(3.5, 28.1, 3.5)]; L < 2 and [[b.tube([(-3.4, y, z), (3.4, y, z + 3.5)], .09, BR, 5), b.tube([(3.4, y, z), (-3.4, y, z + 3.5)], .09, BR, 5)] for y in (-1.6, 1.6) for z in np.arange(0, 17, 3.5)]; b.box((0, -1.9, 22.2), (9.0, .5, 5.4), TUBO, .08 if L == 0 else 0, 1); b.add([(-4.2, -2.17, 19.8), (4.2, -2.17, 19.8), (4.2, -2.17, 24.6), (-4.2, -2.17, 24.6)], [(0, 1, 2, 3)], Mat('1f7a45', .3, 0, 'lamp')); F = Face(b, (-4.2, -2.17, 0), (1, 0, 0), L); L < 2 and (F.b.add([F.p(4.2 + 1.7 * math.cos(a), 22.2 + 1.7 * math.sin(a), .02) for a in np.arange(20) * TAU / 20], [tuple(range(20))], Mat('f2c01c', .3, 0, 'lamp')), text(b, 'GOL', 1.6, Mat('ffffff', .3, 0, 'lamp'), M4(np.c_[[1, 0, 0], [0, 0, 1], [0, -1, 0]], (0, -2.22, 22.2)))); P.solid(0, 0, 0, 7.4, 3.8, 20); P.light((0, -4, 21), 'f4f8ff', 22); return P


def trave_g(L):
    """A goal of the full size, with its net."""
    P = Prefab(7.6, 2.6, 2.6, seed=83); b = P.b; w, h, r = 3.72, 2.50, .06; b.tube([(-w, 0, 0), (-w, 0, h), (w, 0, h), (w, 0, 0)], r, BR, 10 if L == 0 else 5); N_ = Mat('f0f0ec', .9); f = lambda x, t: (x, .9 * min(1, t * 2.4) + 1.1 * t, h * (1 - t))
    for s in (-1, 1): b.tube([(s * w, 0, h), (s * w, .9, h - .1), (s * w, 2.1, 0)], .03, ACO, 5); P.solid(s * w, 0, 0, .14, .14, h)
    if L < 2: st = .26 if L == 0 else .6; [b.tube([f(x, t) for t in np.linspace(0, 1, 7)], .007, N_, 3, caps=False) for x in np.arange(-w, w + .01, st)]; [b.tube([f(-w, t), f(w, t)], .007, N_, 3, caps=False) for t in np.arange(0, 1.01, .1 if L == 0 else .25)]
    P.solid(0, 0, h - .08, 2 * w, .14, .16); P.solid(0, 1.75, 0, 2 * w, .12, 1.7); return P


# ------------------------------------------------------------------ squares
def obelisco(L):
    """The obelisk that marks the centre of the continent: white stone on a star of eight points, with the outline of South America in bronze."""
    P = Prefab(13, 13, 21, seed=84); b = P.b; e = .04 if L == 0 else 0; MAR = Mat('efece4', .5); st = [(r * math.cos(a), r * math.sin(a)) for i in range(16) for a, r in ((TAU * i / 16 + TAU / 32, 6.2 if i % 2 == 0 else 3.6),)]
    for z, k in ((.36, 1.), (.72, .74)): V = [(x * k, y * k, z) for x, y in st]; b.add(V, [tuple(range(16))], MAR if k == 1 else GRAN); [b.add([(V[i][0], V[i][1], z - .36), (V[(i + 1) % 16][0], V[(i + 1) % 16][1], z - .36), V[(i + 1) % 16], V[i]], [(0, 1, 2, 3)], GRAN) for i in range(16)]
    b.box((0, 0, 1.5), (2.6, 2.6, 1.6), GRAN, e, 1); b.box((0, 0, 2.4), (2.1, 2.1, .24), MAR, e, 1); b.grid(np.array([[(s * x, t * y, z) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for x, y, z in ((.86, .86, 2.5), (.54, .54, 18.4))]), MAR, closed_v=True); b.add([(-.54, -.54, 18.4), (.54, -.54, 18.4), (.54, .54, 18.4), (-.54, .54, 18.4), (0, 0, 19.8)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], OURO)
    AS = [(-.32, 1.02), (-.05, 1.1), (.2, .98), (.42, .86), (.62, .60), (.88, .42), (.80, .16), (.62, -.10), (.52, -.34), (.30, -.46), (.18, -.72), (.02, -.92), (-.06, -1.2), (-.18, -1.42), (-.24, -1.1), (-.20, -.7), (-.22, -.2), (-.42, .10), (-.58, .40), (-.46, .66), (-.44, .9)]; L < 2 and b.add([(x * .74, -1.34, 1.52 + z * .52) for x, z in AS], [tuple(range(len(AS)))[::-1]], Mat('8a6a34', .35, .8)); P.solid(0, 0, 0, 9, 9, .4); P.solid(0, 0, 0, 2.6, 2.6, 2.6); P.solid(0, 0, 0, 1.6, 1.6, 18); [P.light((s * 4.4, -4.4, 1.0), 'fff0c8', 9) for s in (-1, 1)]; return P


def viola(L):
    """The viola of the wetlands, carved from one trunk like a trough: five strings, no round mouth, a head bent back. As tall as a house, on a stand of red stone."""
    P = Prefab(5, 4, 10, seed=85); b = P.b; CED, TAM, ESC = Mat('b8743a', .5), Mat('d9ab6a', .55), Mat('3a2416', .5); n = (72, 36, 16)[L]; b.box((0, 0, .5), (4.4, 3.0, 1.0), ARE[0], .06 if L == 0 else 0, 1); P.solid(0, 0, 0, 4.4, 3.0, 1.0); P.solid(0, 0, 1, 3.2, 1.2, 5)
    def forma(t): a = TAU * t; z = -math.cos(a); r = 1.62 - .34 * max(0, z) - .42 * math.exp(-((z - .22) / .26) ** 2); return r * abs(math.sin(a)) ** .72 * (1 if math.sin(a) >= 0 else -1), 3.55 + 2.35 * z
    V = [forma((i + .5) / n) for i in range(n)]; fr = [(x, -.42, z) for x, z in V]; tr = [(x * .94, .46, z) for x, z in V]; b.add(fr, [tuple(range(n))[::-1]], TAM); b.add(tr, [tuple(range(n))], CED); b.grid(np.array([fr, [(x * 1.02, -.2, z) for x, z in V], [(x * 1.0, .2, z) for x, z in V], tr]), CED, closed_v=True, flip=True)
    b.box((0, -.40, 7.1), (.52, .30, 2.8), CED, .05 if L == 0 else 0, 2); b.box((0, -.57, 7.0), (.44, .06, 3.0), ESC, .02 if L == 0 else 0, 1); b.box((0, -.18, 8.85), (.62, .26, 1.2), CED, .06 if L == 0 else 0, 2, giro(-.42, 0, 0)); L < 2 and [b.tube([(s * .30, -.1 + .12 * k, 8.55 + .32 * k), (s * .62, -.1 + .12 * k, 8.60 + .32 * k)], .06, ESC, 6) for s in (-1, 1) for k in (0, 1, 2) if not (s > 0 and k == 2)]; b.box((0, -.52, 2.25), (1.3, .12, .16), ESC, .03 if L == 0 else 0, 1); L < 2 and [b.tube([(-.24 + .12 * k, -.62, 2.25), (-.16 + .08 * k, -.63, 8.35)], .012, Mat('e8dcc0', .5), 4) for k in range(5)]; L < 2 and b.revolve([(.16, 0), (0, 0)], ESC, 12, 'y', (0, -.425, 4.55)); F = Face(b, (-2.0, -1.5, 0), (1, 0, 0), L); P.sign(F, .1, .25, 3.9, .80, .04, 'nome'); P.light((0, -3.2, 1.4), 'ffe2a8', 9); return P


def termometro(L):
    """The street thermometer: green figures that stopped going down long ago."""
    P = Prefab(1.6, .5, 4.4, seed=86); b = P.b; b.box((0, 0, 1.5), (.22, .16, 3.0), TUBO, .02 if L == 0 else 0, 1); b.box((0, 0, 3.6), (1.5, .28, 1.3), TUBO, .06 if L == 0 else 0, 2); [b.add([(s * -.66, s * -.145, 3.06), (s * .66, s * -.145, 3.06), (s * .66, s * -.145, 4.14), (s * -.66, s * -.145, 4.14)], [(0, 1, 2, 3)], Mat('0d1410', .2)) for s in (1, -1)]; [text(b, '43°C', .62, Mat('ff5a30', .3, 0, 'lamp'), M4(np.c_[[s, 0, 0], [0, 0, 1], [0, -s, 0]], (0, s * -.155, 3.62))) for s in (1, -1)] if L < 2 else None; P.solid(0, 0, 0, .3, .3, 4); return P


# ------------------------------------------------------------------ the village
def oca(L, grande):
    """A great house of the Xingu: an oval vault of poles tied with bark and thatched down to the ground, a low door in the middle of each long side, hammocks and baskets inside. The large one is open to visitors."""
    a_, c_, h = (13.5, 7.2, 9.0) if grande else (8.0, 5.0, 6.4); P = Prefab(2 * a_ + 1, 2 * c_ + 2, h + .8, seed=88 + grande); b, rg = P.b, P.rg; n, m = ((18, 48), (9, 24), (5, 12))[L]; z0 = .06; pw, ph = .85, 2.0
    def v(t, a, k=1.): c, s = math.cos(a), math.sin(a); q = math.cos(t) ** .62 if t < 1.55 else .02; e = .72; return (k * a_ * q * abs(c) ** e * (1 if c >= 0 else -1), k * c_ * q * abs(s) ** e * (1 if s >= 0 else -1), z0 + k * h * math.sin(t) ** .92)
    T_ = np.linspace(0, math.pi / 2, n + 1); A_ = [TAU * j / m for j in range(m)]; porta = lambda p: abs(p[0]) < pw and p[2] < ph + .35
    for k, fl in ((1., False), (.955, True)):
        G = np.array([[v(t, a, k) for a in A_] for t in T_])
        for i in range(n):
            for j in range(m):
                q = [tuple(G[i][j]), tuple(G[i][(j + 1) % m]), tuple(G[i + 1][(j + 1) % m]), tuple(G[i + 1][j])]; ce = np.mean(q, 0)
                if grande and L < 2 and abs(ce[0]) < pw + .5 and ce[2] < ph + .3: continue
                b.add(q, [(0, 1, 2, 3)[::-1] if fl else (0, 1, 2, 3)], PALHA[(i * 5 + j * 3) % 3] if L < 2 else PALHA[0])
    if L == 0: # layers of straw
        for i in range(1, n - 1, 1):
            for j in range(0, m): p, q = np.array(v(T_[i], A_[j], 1.006)), np.array(v(T_[i], A_[(j + 1) % m], 1.006)); (not (grande and abs((p[0] + q[0]) / 2) < pw + .5 and p[2] < ph + .6)) and b.add([tuple(p + (0, 0, .10)), tuple(q + (0, 0, .10)), tuple((p + q) / 2 * (1.018, 1.018, 1) - (0, 0, .34))], [(0, 2, 1), (0, 1, 2)], PALHA[(i + j) % 3])
    b.tube([(-a_ * .45, 0, h + .02), (a_ * .45, 0, h + .02)], .16, PAU, 7 if L == 0 else 4); [b.tube([(s * a_ * .5, 0, h - .5), (s * (a_ * .5 + 1.1), -.3, h + .9)], .07, PAU, 5) for s in (-1, 1)]
    if not grande: [b.box((0, s * (c_ + .02), 1.0), (1.3, .3, 2.0), PRETO) for s in (-1, 1)]; P.solid(0, 0, 0, 2 * a_ * .86, 2 * c_ * .8, h * .8); return P
    b.box((0, 0, z0 - .32), (2 * a_ - .4, 2 * c_ - .3, .62), Mat('a8764a', .97)); P.solid(0, 0, -.5, 2 * a_, 2 * c_, .5 + z0 + .0)
    for s in (-1, 1): # doorways
        yy = s * (c_ * 1.0); [b.box((e * (pw + .3), yy - s * .35, ph / 2 + .05), (.7, 1.0, ph + .1), PALHA[1]) for e in (-1, 1)]; b.box((0, yy - s * .5, ph + .5), (2 * pw + 1.6, 1.3, .9), PALHA[0]); [b.tube([(e * pw, yy + s * .16, 0), (e * pw, yy + s * .16, ph)], .08, PAU, 6) for e in (-1, 1)]; b.tube([(-pw - .1, yy + s * .16, ph), (pw + .1, yy + s * .16, ph)], .08, PAU, 6); P.solid(0, yy - s * .4, ph + .05, 2 * pw + 1.6, 1.2, 1.5)
    N = 26 # the wall in short pieces
    for j in range(N):
        p, q = np.array(v(.10, TAU * j / N, .97)), np.array(v(.10, TAU * (j + 1) / N, .97)); c = (p + q) / 2; d = q - p; l = math.hypot(d[0], d[1])
        if abs(c[0]) > pw + l * .5 + .1 or abs(c[1]) < c_ * .6: P.solid(c[0], c[1], 0, l + .3, .5, 3.6, math.atan2(d[1], d[0]))
        elif abs(c[0]) > pw: x0 = pw + .02; x1 = max(abs(p[0]), abs(q[0])); P.solid(math.copysign((x0 + x1) / 2, c[0]), c[1], 0, x1 - x0, .7, 3.6)
    for x in (-6.4, 6.4): b.tube([(x, 0, 0), (x, 0, h - .5)], .22, PAU, 9 if L == 0 else 5); P.solid(x, 0, 0, .5, .5, h - 1)
    b.tube([(-6.4, 0, h - .6), (6.4, 0, h - .6)], .14, PAU, 6); L < 2 and [b.tube([v(t, a, .94) for t in np.linspace(0, 1.45, 9 if L == 0 else 5)], .055, PAU, 5 if L == 0 else 3) for a in np.arange(.2, TAU, TAU / 20) if abs(v(0, a)[0]) > 1.4]; L == 0 and [b.tube([v(t, a, .93) for a in np.linspace(.12, math.pi - .12, 19)] if s > 0 else [v(t, -a, .93) for a in np.linspace(.12, math.pi - .12, 19)], .04, PAU, 4) for t in (.45, .8, 1.1) for s in (-1, 1)]
    for k, (x, s) in enumerate([(-10.2, 1), (-10.2, -1), (10.2, 1), (10.2, -1), (-8.0, 1), (8.0, -1)]) if L < 2 else (): # hammocks
        p, q = np.array((math.copysign(6.4, x), 0, 1.75)), np.array((x, s * 4.2, 1.75)); r_ = Mat(('c8432a', 'e0b84a', '2f6b5a', 'efe4cc')[k % 4], .95); pr = np.array((-(q - p)[1], (q - p)[0], 0)); pr = pr / np.linalg.norm(pr); G = np.array([[tuple(p + (q - p) * t + pr * e * .38 * math.sin(math.pi * t) + (0, 0, -.95 * math.sin(math.pi * t) + .16 * e * e * math.sin(math.pi * t))) for e in (-1, 0, 1)] for t in np.linspace(.08, .92, 11 if L == 0 else 6)]); b.grid(G, r_); b.grid(G - (0, 0, .015), r_, flip=True); [b.tube([tuple(u), tuple(w_)], .015, r_, 3) for u, w_ in ((p, G[0][1]), (q, G[-1][1]))]
    ces = lambda x, y, r, h_, c: (b.revolve([(0, 0), (r * .8, 0), (r, h_ * .6), (r * .94, h_), (r * .88, h_), (r * .92, h_ * .6), (0, .04)], c, 16 if L == 0 else 7, 'z', (x, y, z0)), L == 0 and [b.revolve([(r * (.8 + .2 * min(1, t / .6)) + .006, h_ * t), (r * (.8 + .2 * min(1, (t + .06) / .6)) + .006, h_ * (t + .06))], URU if q % 2 else PRETO, 16, 'z', (x, y, z0)) for q, t in enumerate((.15, .4, .65))])
    [ces(x, y, r, h_, PALHA[k % 3]) for k, (x, y, r, h_) in enumerate([(-3.4, 5.0, .42, .6), (-2.4, 5.3, .32, .42), (3.4, -5.0, .48, .5), (4.4, -4.6, .34, .7), (3.0, 5.2, .5, .36)])]
    for x, y, a in ((-3.6, -4.8, .3), (3.8, 4.4, -2.7)): # stools shaped like animals
        M_ = giro(0, 0, a); q = lambda u, w_, z: tuple(np.array((x, y, z0)) + np.array(M_) @ np.array((u, w_, z))); b.box(q(0, 0, .34), (.9, .34, .08), PAU, .02 if L == 0 else 0, 1, M_); [b.box(q(e * .28, 0, .16), (.08, .30, .32), PAU, 0, 1, M_) for e in (-1, 1)]; b.box(q(.55, 0, .42), (.26, .14, .16), PAU, .03 if L == 0 else 0, 1, M_)
    b.revolve([(.7, 0), (.7, .12), (.55, .14), (.5, .02), (0, .02)], CO2, 16 if L == 0 else 7, 'z', (0, 0, z0)); L < 2 and [b.tube([(.5 * math.cos(a), .5 * math.sin(a), z0 + .06), (0, 0, z0 + .3)], .05, MAD, 5) for a in np.arange(5) * TAU / 5]; b.sphere((0, 0, z0 + .16), (.2, .2, .12), Mat('ff8a30', .3, 0, 'lamp'), 5, 8); [P.light((x, 0, 2.6), 'ffc98a', 8) for x in (-5, 5)]; P.light((0, 0, .9), 'ff9a50', 7); P.olho = [(x, y, 1.6) for x in (-9, -4.5, 0, 4.5, 9) for y in (-2.6, 2.6)]; P.x['entra'] = 1; return P


# ------------------------------------------------------------------ the fields
def colheitadeira(L):
    """A combine: nine metres of reel in front, a cab of glass, a tank full of beans and the long spout. Front towards -y."""
    P = Prefab(9.4, 11, 4.4, seed=90); b = P.b; e = .08 if L == 0 else 0; LA, PR, CZ = LAR, Mat('24282a', .6), Mat('c9ccc8', .5); b.box((0, 1.2, 2.0), (2.9, 5.6, 2.0), LA, e, 2); b.box((0, 2.4, 3.3), (2.8, 3.2, .8), LA, e, 2); b.box((0, 2.4, 3.74), (2.5, 2.9, .10), Mat('d9c07a', .95)); b.box((0, 4.3, 1.8), (2.5, 1.2, 1.5), PR, e, 1); L < 2 and [b.box((0, 4.94, 1.3 + .22 * i), (2.2, .05, .10), CZ) for i in range(5)]
    b.box((0, -2.2, 2.75), (2.1, 1.7, 2.0), GX, .14 if L == 0 else 0, 2); b.box((0, -2.1, 3.84), (2.3, 2.1, .22), LA, .06 if L == 0 else 0, 2); L < 2 and [b.box((s * 1.02, -3.0, 2.75), (.09, .09, 2.0), PR) for s in (-1, 1)]; L < 2 and [b.box((s * .6, -3.18, 3.86), (.36, .1, .14), LAMP_) for s in (-1, 1)]; b.box((0, -2.9, 1.3), (1.3, 2.6, .9), CZ, e, 1, giro(.28, 0, 0))
    b.box((0, -4.6, .75), (9.2, 1.0, .9), LA, .05 if L == 0 else 0, 1); b.box((0, -5.2, .18), (9.2, .9, .12), PR); [b.add([(s * 4.6, -5.9, .1), (s * 4.6, -4.1, .1), (s * 4.6, -4.1, 1.3), (s * 4.6, -5.2, 1.1)], [(0, 1, 2, 3), (3, 2, 1, 0)], LA) for s in (-1, 1)]; n = 6
    for i in range(n): a = TAU * i / n; b.box((0, -5.3 + .62 * math.cos(a), 1.05 + .62 * math.sin(a)), (9.0, .05, .10), CZ); L == 0 and [b.tube([(x, -5.3, 1.05), (x, -5.3 + .62 * math.cos(a), 1.05 + .62 * math.sin(a))], .022, CZ, 4) for x in (-4.4, -1.5, 1.5, 4.4)]
    roda = lambda x, y, r, w: (b.revolve([(0, -w / 2), (r * .82, -w / 2), (r, -w * .32), (r, w * .32), (r * .82, w / 2), (0, w / 2)], PR, 24 if L == 0 else 10, 'x', (x, y, r)), L < 2 and b.revolve([(0, -w * .54), (r * .52, -w * .54), (r * .56, w * .54), (0, w * .54)], AMA, 14, 'x', (x, y, r)), L == 0 and [b.box((x, y + r * math.cos(t), r + r * math.sin(t)), (w * .96, .09, .16), PR, 0, 1, giro(t, 0, 0)) for t in np.arange(16) * TAU / 16])
    [roda(s * 1.75, -1.4, 1.0, .75) for s in (-1, 1)]; [roda(s * 1.45, 3.4, .62, .42) for s in (-1, 1)]; b.tube([(1.5, 1.2, 3.5), (1.8, 2.6, 3.9), (2.0, 5.2, 3.7)], .20, LA, 9 if L == 0 else 5); L < 2 and [b.tube([(1.2, -3.0 + .1, 2.0 - .3 * k), (1.6, -2.9, 2.0 - .3 * k)], .03, ACO, 4) for k in range(5)]; L == 0 and [text(b, 'COLHETUDO', .42, BR, M4(np.c_[[0, s, 0], [0, 0, 1], [s, 0, 0]], (s * 1.462, 1.2, 2.3))) for s in (-1, 1)]; P.solid(0, 0, .3, 3.2, 9, 3.4); P.x['air'] = 1; return P


def soja(L):
    """Twelve metres by twelve of soya, ten rows, turning from green to gold."""
    P = Prefab(12, 12, .9, seed=91); b, rg = P.b, P.rg; C_ = [Mat(c, .95) for c in ('8a9a3a', 'a8a044', '6f8a34', 'bfae52')]; n = (14, 5, 1)[L]
    if L == 2: b.add([(-6, -6, .55), (6, -6, .55), (6, 6, .55), (-6, 6, .55)], [(0, 1, 2, 3)], C_[1]); [b.add([(s * 6, -s * 6, 0), (s * 6, s * 6, 0), (s * 6, s * 6, .55), (s * 6, -s * 6, .55)], [(0, 1, 2, 3)], C_[0]) for s in (-1, 1)]; P.x['air'] = 1; return P
    C = Cards(91); m = (9, 4)[L]
    for i in range(10):
        x = -5.4 + 1.2 * i; b.grid(np.array([[(x + s * w_, -6 + 12 * j / n, z) for s, w_, z in ((-1, .26, -.05), (-1, .24, .40), (1, .24, .40), (1, .26, -.05))] for j in range(n + 1)]), Mat('5f6a2c', .97), flip=True)
        for j in range(m): y = -6 + 12 * (j + .5) / m; au = float(np.clip(.5 + .5 * math.sin(i * 1.7 + j * .9), 0, 1)); C.blob((x, y, .44), (.36, 6.4 / m, .30), (9, 5)[L], (.26, .42)[L], np.array(hexc('72842c')) * (1 - au) + np.array(hexc('a8923c')) * au, np.array((x, y, .1)), np.array((.6, 7 / m, .6)), sway=.25, var=.14)
    P.cards = C.baked(); P.x['air'] = 1; return P


def peixe(L, k):
    """Fish of the clear river: 0 the golden dourado, 1 the silver piraputanga with its red tail. Front towards -y, centre at z 0."""
    e = (.72, .46)[k]; P = Prefab(.3, e, .3, seed=93 + k); b = P.b; n, m = ((9, 12), (6, 7), (4, 5))[L]; CR, BA, NA = (Mat('d99a2a', .28, .35), Mat('f2dfa0', .35, .2), Mat('c85a1c', .5)) if k == 0 else (Mat('8fa3a8', .25, .4), Mat('e6eceb', .3, .3), Mat('d8432a', .5)); pr = [(-.5, .01, .02), (-.44, .06, .07), (-.30, .10, .15), (-.10, .115, .185), (.10, .10, .165), (.28, .055, .10), (.40, .022, .055)]; Y = np.linspace(-.5, .40, n); q = np.array(pr); G = np.array([[(e * np.interp(y, q[:, 0], q[:, 1]) * math.cos(a), e * y, e * np.interp(y, q[:, 0], q[:, 2]) * math.sin(a)) for a in np.arange(m) * TAU / m] for y in Y]); b.grid(G, CR, closed_v=True, matfn=lambda i, j: BA if math.sin(TAU * (j + .5) / m) < -.3 else CR); fin = lambda V, c: b.add([(0, e * y, e * z) for y, z in V], [tuple(range(len(V))), tuple(range(len(V)))[::-1]], c)
    fin([(.38, .05), (.52, .20), (.47, .0), (.52, -.20), (.38, -.05)], NA); fin([(-.04, .17), (.06, .27), (.12, .16)], NA); fin([(.12, -.15), (.22, -.22), (.26, -.10)], NA); L == 0 and [b.sphere((s * e * .062, -e * .41, e * .025), e * .016, PRETO, 4, 6) for s in (-1, 1)]; L == 0 and [b.add([(s * e * .09, -e * .22, -e * .06), (s * e * .19, -e * .10, -e * .12), (s * e * .10, -e * .14, -e * .08)], [(0, 1, 2), (2, 1, 0)], NA) for s in (-1, 1)]; P.x['air'] = 1; return P


def placa_ch(L):
    P = Prefab(10, 2, 5.6, seed=95); b, rg = P.b, P.rg; e = .12 if L == 0 else 0; [b.box((x, 0, h / 2), (1.5, 1.2, h), ARE[i % 6], e, 1) for i, (x, h) in enumerate(((-4.2, 3.6), (4.2, 4.4)))]; b.box((0, 0, 2.6), (7.4, .5, 2.4), Mat('8a5a34', .8), .06 if L == 0 else 0, 1); L < 2 and [b.box((0, -.27, 1.55 + .42 * i), (7.4, .03, .03), MAD) for i in range(6)]; F = Face(b, (-3.7, -.25, 0), (1, 0, 0), L); P.sign(F, .3, 1.7, 7.1, 3.5, .06, 'nome'); [P.solid(x, 0, 0, 1.5, 1.2, 4) for x in (-4.2, 4.2)]; P.solid(0, 0, 1.2, 7.4, .5, 2.6); P.light((0, -1.6, 3.4), 'ffe2b0', 7); return P


REG = dict(veu_n=lambda L: cascata(L, ARENITO), pedr_a=lambda L: pedra(L, 0), pedr_b=lambda L: pedra(L, 1), pedr_c=lambda L: pedra(L, 2), aren_l=lambda L: arquibancada(L, True), aren_c=lambda L: arquibancada(L, False), aren_t=torre_luz, trav_g=trave_g, geod_m=obelisco, viola_g=viola, termo_c=termometro, oca_g=lambda L: oca(L, True), oca_p=lambda L: oca(L, False), colhe_m=colheitadeira, soja_q=soja, peix_d=lambda L: peixe(L, 0), peix_p=lambda L: peixe(L, 1), placa_ch=placa_ch)
if __name__ == '__main__': arch.run(REG, ('veu_n',))
