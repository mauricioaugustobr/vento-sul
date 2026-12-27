"""Pequinópolis: a railway station, a theatre and shops of the art déco years, a clock on the avenue, the house by the bridge where a poet made sweets, a tower with a water slide, riders in blue and red for the mock battle and one behind the mask of an ox, boxes of planks for who watches, rocks worn round by water like the face of the moon, an ox cart and the largest pequi in the world."""
import math
from comum import *
import arch, feira as Fe
from flora import Cards
from carkit import M4
from props import text
from ouroalto import moldura, rodape
from neblina import interior, barra, floreira, MAD, MAD2, PED, PED2, FLOR, OURO, QUEDA, QUEDA2, hexc
from boto import coluna_c
from pantanal import gado, escala, mesa_p, pinha
from lencois import giro, telha, PRETO
from mato import PLANTAS
from guanabela import CO, CO2
import montanha

TAU = 2 * math.pi; BR = Mat('f3efe4', .7); CREME = Mat('efe0bc', .75); OCRE = Mat('d9a45a', .8); TERRA = Mat('a8553a', .85); ACO = Mat('9aa2a6', .4, .7); TUBO = Mat('2c3034', .5, .4); LAMP_ = Mat('fff2d0', .2, 0, 'lamp'); AZ = Mat('2456a8', .5); VM = Mat('c0282c', .5); AMA = Mat('f2c01c', .45); VDE = Mat('2f8a4f', .55); PALHA = Mat('c9a860', .95); GRAN = Mat('9c948a', .85); BRZ = Mat('6f5a34', .4, .75); LUA = [Mat(c, .92) for c in ('a7a39c', '938f8a', 'b8b3aa')]; AGUA_ = Mat('5fb8c4', .05); COURO = Mat('4a2f1e', .7); PELE = Mat('b07a55', .7)


# ------------------------------------------------------------------ art déco
def frisos(F, x0, x1, z, m=BR, k=3, passo=.16, d=.05):
    [F.box(x0, z + passo * i, x1, z + passo * i + .06, 0, d, m) for i in range(k)]


def deco(L, k):
    """A house of the thirties: marquee with three lines, fins that shoot past a stepped parapet, windows in ribbons under little slabs or round like portholes."""
    w, d, n = ((11., 10., 3), (9.2, 10., 2), (13., 11., 4), (10.4, 10., 3))[k]; P = Prefab(w + .3, d + 1.4, 0, seed=30 + k); b, rg = P.b, P.rg; h0, fh = 4.0, 3.1; H = h0 + (n - 1) * fh; Fs = faces(b, w, d); m = (4, 3, 5, 4)[k]; pd = (1, 2, 2, 0)[k]
    for i, F in enumerate(Fs):
        l = F.L
        if i == 0:
            ho = [(l * (j + .5) / m - l / m * .42, 0 if j == pd else .7, l * (j + .5) / m + l / m * .42, 2.9, 0) for j in range(m)]; F.wall(0, 0, l, h0, ho, WALL2, L, .18); [F.glaze(a, max(z, .03), c, t, rg, L, .14, 3 if L == 0 else 2, 2, TUBO, .06, 0, arch.GL, TUBO, ty='loja') for a, z, c, t, _ in ho]; F.box(.25, 3.12, l - .25, 3.36, 0, 1.25, BR, (), None); L < 2 and [F.box(.22, 3.13 + .09 * q, l - .22, 3.165 + .09 * q, 1.2, 1.29, (VDE, TERRA, AZ, OCRE)[k]) for q in range(3)]; P.sign(F, l * .5 - min(2.4, l * .3), 3.42, l * .5 + min(2.4, l * .3), 3.86, .06, 'shop')
        else: F.wall(0, 0, l, h0, [], WALL2, L)
        W_ = []
        for f in range(n - 1):
            z = h0 + f * fh
            if i == 0: W_ += [(l * .07, z + .9, l * .36, z + 2.25), (l * .64, z + .9, l * .93, z + 2.25)] + ([(l * .5 - .62, z + .5, l * .5 - .12, z + 2.6), (l * .5 + .12, z + .5, l * .5 + .62, z + 2.6)] if k != 1 else [])
            elif i % 2: W_ += [(l * (j + .5) / 3 - .6, z + .9, l * (j + .5) / 3 + .6, z + 2.2) for j in range(3)]
        F.wall(0, h0, l, H, [(*q, 0) for q in W_], WALL, L, .12); [F.glaze(*q, rg, L, .1, max(2, round((q[2] - q[0]) / .8)), 2 if L == 0 else 1, TUBO, .05, 0, arch.GL, BR) for q in W_]
        if L < 2 and i == 0: [F.box(a - .12, t + .12, c + .12, t + .24, 0, .42, BR) for a, z, c, t in W_ if c - a > 1]; [frisos(F, a, c, z - .62, BR, 3, .13) for a, z, c, t in W_ if c - a > 1]
        F.box(0, H - .02, l, H + .9, -.25, .02, WALL) if i else None
    F = Fs[0]; F.box(0, H - .02, w, H + .8, -.25, .03, WALL); F.box(w * .22, H + .78, w * .78, H + 1.35, -.25, .06, WALL); F.box(w * .36, H + 1.33, w * .64, H + 2.0, -.25, .10, WALL); [F.box(w * .5 + x - .11, h0 - .2, w * .5 + x + .11, H + 2.7 - abs(x) * .7, 0, .34, BR) for x in (-.78, 0, .78)] if k != 1 else None; L < 2 and frisos(F, .1, w * .21, H + .34, BR, 3); L < 2 and frisos(F, w * .79, w - .1, H + .34, BR, 3)
    if k == 1: # portholes and the bow of a ship
        [b.revolve([(.52, 0), (.52, .10), (.42, .10), (.42, .02), (0, .02)], BR, 20 if L == 0 else 10, 'y', tuple(F.p(w * .5 + x, h0 + 1.6, .11))) for x in (-1.0, 0, 1.0)] if L < 2 else None; [F.box(0, z, w, z + .12, 0, .28, BR) for z in (h0 + .1, h0 + 2.75)]
    b.add([(-w / 2, -d / 2, H), (w / 2, -d / 2, H), (w / 2, d / 2, H), (-w / 2, d / 2, H)], [(0, 1, 2, 3)], LAJE_); P.solid(0, 0, 0, w, d, H + .9); L < 2 and b.box((w * .22, d * .2, H + .7), (1.6, 1.6, 1.4), CO, .04 if L == 0 else 0, 1); P.light((0, -d / 2 - .8, 2.9), 'ffe2b0', 8); P.h = H + 2.8; return P


def estacao(L):
    """The railway station of the new capital: low wings, a stepped body with fins and a clock, a hall with two murals of the road that came up to the high plain. Open to visitors."""
    P = Prefab(58, 17, 19, seed=40); b, rg = P.b, P.rg; w, d, h = 24., 14., 9.; z = .16; b.box((0, 0, .05), (58, 16.4, .1), CO); P.solid(0, 0, 0, 58, 16.4, .13); po = [(6.2, 0, 8.6, 3.6), (10.8, 0, 13.2, 3.6), (15.4, 0, 17.8, 3.6)]
    Fs = faces(b, w, d)
    for i, F in enumerate(Fs):
        l = F.L; al = [(q[0] + .2, 4.5, q[2] - .2, 7.9) for q in po] if i in (0, 2) else []; F.wall(0, 0, l, h, [(*q, 0) for q in al] + ([(*q, 0) for q in po] if i == 0 else []), CREME, L, .3); [F.glaze(*q, rg, L, .24, 2, 4 if L == 0 else 2, TUBO, .06, 0, arch.GL, BR) for q in al]; F.box(0, 0, l, .8, 0, .08, OCRE, ()) if i else [F.box(a, 0, c, .8, 0, .08, OCRE, ()) for a, c in ((0, 6.2), (8.6, 10.8), (13.2, 15.4), (17.8, w))]; F.box(0, h - .05, l, h + 1.0, -.3, .08, CREME); L < 2 and frisos(F, .3, l - .3, h + .25, OCRE, 3, .22, .13)
    F = Fs[0]; F.box(4.6, 3.75, 19.4, 4.05, 0, 2.3, CREME, ()); L < 2 and [F.box(4.55, 3.78 + .09 * q, 19.45, 3.82 + .09 * q, 2.26, 2.34, OCRE) for q in range(3)]; [F.box(x - .28, 4.05, x + .28, 12.6 - abs(x - 12) * .28, 0, .55, CREME) for x in (5.6, 9.7, 14.3, 18.4)]; b.box((0, -d / 2 + 2.6, h + 2.2), (9.4, 5.2, 4.4), CREME); b.box((0, -d / 2 + 2.6, h + 4.7), (7.4, 4.4, .8), CREME); b.box((0, -d / 2 + 2.6, h + 5.4), (5.0, 3.4, .8), CREME); b.box((0, -d / 2 + 2.6, h + 6.0), (2.6, 2.4, .6), OCRE)
    P.sign(F, 7.6, h + .15, 16.4, h + 1.25, .22, 'nome'); c = (0, -d / 2 - .03, h + 2.75); b.revolve([(1.3, 0), (1.3, .16), (1.12, .16), (1.12, .06), (0, .06)], OCRE, 32 if L == 0 else 14, 'y', c) if False else None
    n = 32 if L == 0 else 14; b.revolve([(0, -.10), (1.12, -.10), (1.12, -.20), (1.32, -.20), (1.32, 0), (0, 0)][::-1], BR, n, 'y', c); L < 2 and ([b.box((c[0] + .92 * math.sin(a), c[1] - .13, c[2] + .92 * math.cos(a)), (.07, .05, .20), PRETO, 0, 1, giro(0, a, 0)) for a in np.arange(12) * TAU / 12], b.box((.0, c[1] - .15, c[2] + .30), (.08, .04, .72), PRETO), b.box((.26, c[1] - .15, c[2]), (.56, .04, .09), PRETO))
    for s in (-1, 1): # wings
        x = s * 20.4; G = faces(b, 16.8, 9.6, x, 1.4, 0)
        for i, Q in enumerate(G):
            l = Q.L; W_ = [(l * (j + .5) / (5 if i % 2 == 0 else 3) - 1.1, 1.3, l * (j + .5) / (5 if i % 2 == 0 else 3) + 1.1, 3.3) for j in range(5 if i % 2 == 0 else 3)]; Q.wall(0, 0, l, 5.2, [(*q, 0) for q in W_], CREME, L, .2); [Q.glaze(*q, rg, L, .16, 3 if L == 0 else 2, 2, TUBO, .06, 0, arch.GL, BR) for q in W_]; Q.box(0, 0, l, .8, 0, .07, OCRE, ()); i != (3 if s > 0 else 1) and Q.box(0, 3.6, l, 3.78, 0, .5, CREME); Q.box(0, 5.15, l, 5.9, -.25, .06, CREME); L < 2 and frisos(Q, .2, l - .2, 5.3, OCRE, 2, .2, .1)
        b.add([(x - 8.4, -3.4, 5.2), (x + 8.4, -3.4, 5.2), (x + 8.4, 6.2, 5.2), (x - 8.4, 6.2, 5.2)], [(0, 1, 2, 3)], LAJE_); P.solid(x, 1.4, 0, 16.8, 9.6, 6)
    b.add([(-w / 2, -d / 2, h), (w / 2, -d / 2, h), (w / 2, d / 2, h), (-w / 2, d / 2, h)], [(0, 1, 2, 3)], LAJE_); P.solid(0, 0, h - .2, w, d, 1.2); [P.solid(-w / 2 + (a + c) / 2, -d / 2 + .15, 0, c - a, .35, h) for a, c in ((0, 6.2), (8.6, 10.8), (13.2, 15.4), (17.8, w))]; P.solid(0, -d / 2 + .15, 3.6, 12, .35, h - 3.6); [P.solid(s * (w / 2 - .15), 0, 0, .35, d, h) for s in (-1, 1)]; P.solid(0, d / 2 - .15, 0, w, .35, h)
    interior(b, P, w - .7, d - .7, z, h - .4, L, [Mat('d8cdb4', .35), Mat('8f3a2c', .35)], CREME, BR, [(0, w - .35 - c, w - .35 - a, t) for a, _, c, t in po], 1.3); D2 = d / 2 - .45
    if L < 2: # the murals: the line of rails that comes from the coast, workers, a train with its smoke, the sun of the plain
        for s in (-1, 1):
            M_ = Face(b, (s * (w / 2 - .42), s * 4.6, 0), (0, -s, 0), L); M_.rect(0, 2.2, 9.2, 7.6, Mat('c98a4a', .85), .02); M_.b.add([M_.p(0, 2.2, .03), M_.p(9.2, 2.2, .03), M_.p(9.2, 3.6, .03), M_.p(6, 4.3, .03), M_.p(3, 3.7, .03), M_.p(0, 4.1, .03)], [tuple(range(6))], Mat('7a4a2a', .85)); M_.b.add([M_.p(6.9 + .95 * math.cos(a), 6.2 + .95 * math.sin(a), .035) for a in np.arange(16) * TAU / 16], [tuple(range(16))], Mat('f0c25a', .8)); [M_.b.add([M_.p(x, 2.2, .04), M_.p(x + .12, 2.2, .04), M_.p(5.2 + (x - 4) * .12, 4.0, .04), M_.p(5.14 + (x - 4) * .12, 4.0, .04)], [(0, 1, 2, 3)], Mat('3a2a20', .8)) for x in (2.6, 5.4)]
            M_.rect(1.0, 3.0, 3.6, 4.2, Mat('2a2c30', .7), .05); M_.rect(2.9, 4.1, 3.5, 5.0, Mat('2a2c30', .7), .05); M_.rect(1.2, 4.2, 1.5, 4.8, Mat('2a2c30', .7), .05); [M_.b.add([M_.p(x + .28 * math.cos(a), 2.95 + .28 * math.sin(a), .06) for a in np.arange(12) * TAU / 12], [tuple(range(12))], Mat('8f3a2c', .7)) for x in (1.4, 2.2, 3.0)]; [M_.b.add([M_.p(x + r * math.cos(a), y + r * .7 * math.sin(a), .045) for a in np.arange(12) * TAU / 12], [tuple(range(12))], Mat('e8dcc4', .85)) for x, y, r in ((1.6, 5.4, .45), (2.3, 5.9, .6), (3.3, 6.4, .75))]
            for x, c_ in ((5.0, '2f5f7a'), (5.9, 'a83a2c'), (8.1, '2f6b45')): M_.b.add([M_.p(x - .32, 2.6, .06), M_.p(x + .32, 2.6, .06), M_.p(x + .40, 4.3, .06), M_.p(x, 4.6, .06), M_.p(x - .40, 4.3, .06)], [tuple(range(5))], Mat(c_, .85)); M_.b.add([M_.p(x + .2 * math.cos(a), 4.82 + .24 * math.sin(a), .065) for a in np.arange(12) * TAU / 12], [tuple(range(12))], Mat('6a4028', .85)); M_.b.add([M_.p(x + .3, 4.1, .07), M_.p(x + 1.0, 5.3, .07), M_.p(x + .9, 5.4, .07), M_.p(x + .2, 4.3, .07)], [(0, 1, 2, 3)], Mat('6a4028', .85))
            M_.box(-.12, 2.05, 9.32, 2.2, 0, .1, MAD); M_.box(-.12, 7.6, 9.32, 7.75, 0, .1, MAD)
    b.box((0, D2 - .9, z + .55), (9, 1.0, 1.1), MAD2, .03 if L == 0 else 0, 1); b.box((0, D2 - .9, z + 1.12), (9.2, 1.1, .06), Mat('d8cdb4', .3)); P.solid(0, D2 - .9, z, 9, 1.0, 1.2); L < 2 and [(b.tube([(x, D2 - 1.3, z + 1.15), (x, D2 - 1.3, z + 2.3)], .03, OURO, 5), b.box((x + .75, D2 - 1.3, z + 2.3), (1.5, .04, .05), OURO)) for x in np.arange(-4.5, 4.6, 1.5) if x < 4.4]
    for x in (-7.2, 7.2):
        for y in (-3.0, .2): b.box((x, y, z + .45), (3.4, .5, .08), MAD2, .02 if L == 0 else 0, 1); b.box((x, y + .02, z + .85), (3.4, .07, .55), MAD2, .02 if L == 0 else 0, 1); L < 2 and [b.box((x + s * 1.5, y, z + .22), (.1, .5, .44), TUBO) for s in (-1, 1)]; P.solid(x, y, z, 3.4, .6, .9)
    for x in (-5.4, 5.4): L < 2 and (b.tube([(x, 0, h - .3), (x, 0, 6.4)], .03, OURO, 5), [b.revolve([(r, 0), (r, .16), (r - .12, .16)], LAMP_, 20 if L == 0 else 10, 'z', (x, 0, zz)) for r, zz in ((.9, 6.2), (.6, 5.95), (.3, 5.7))])
    [P.light((x, y, 5.6), 'ffe6bc', 11) for x in (-5.4, 5.4) for y in (0,)]; [P.light((x, -d / 2 - 1.6, 3.5), 'ffe6bc', 9) for x in (-5, 5)]; P.olho = [(x, y, 1.8) for x in (-9, -3, 3, 9) for y in (-4.6, -1.4, 2.2)]; P.x['entra'] = 1; return P


def relogio(L):
    """The clock in the middle of the avenue: a pier with grooves on three steps, four faces under a little crown."""
    P = Prefab(4.4, 4.4, 11, seed=41); b = P.b; e = .03 if L == 0 else 0; [b.box((0, 0, .14 + .28 * i), (4.2 - 1.0 * i, 4.2 - 1.0 * i, .28), GRAN, e, 1) for i in range(3)]; b.box((0, 0, 4.4), (1.3, 1.3, 7.2), CREME, e, 1); [[b.box((s * .66 if k == 0 else x, x if k == 0 else s * .66, 4.0), (.06 if k == 0 else .12, .12 if k == 0 else .06, 6.0), OCRE) for x in (-.35, 0, .35)] for s in (-1, 1) for k in (0, 1)] if L < 2 else None; b.box((0, 0, 8.7), (1.9, 1.9, 1.7), CREME, e, 1); b.box((0, 0, 9.7), (1.5, 1.5, .3), OCRE, e, 1); b.box((0, 0, 10.0), (1.0, 1.0, .3), CREME, e, 1); b.box((0, 0, 10.3), (.5, .5, .3), OCRE, e, 1); P.solid(0, 0, 0, 2.2, 2.2, .85); P.solid(0, 0, 0, 1.4, 1.4, 9)
    for k in range(4):
        a = k * math.pi / 2; R = giro(0, 0, a); f = lambda x, y, z: tuple(np.array(R) @ np.array((x, y, z))); n = 24 if L == 0 else 12; V = [f(.68 * math.cos(t), -.97, 8.7 + .68 * math.sin(t)) for t in np.arange(n) * TAU / n]; b.add(V, [tuple(range(n))], Mat('fff6dc', .3, 0, 'lamp')); L < 2 and (b.tube([*V, V[0]], .05, BRZ, 5, caps=False), b.box(f(0, -1.0, 8.92), (.07, .03, .46) if k % 2 == 0 else (.03, .07, .46), PRETO), b.box(f(.16, -1.0, 8.7), (.34, .03, .07) if k % 2 == 0 else (.03, .34, .07), PRETO))
    P.light((0, -1.8, 8.6), 'fff0c8', 9); return P


def teatro(L):
    """The theatre: a prow of ribbon windows and portholes like a liner, and a pylon with the name from top to bottom."""
    P = Prefab(30, 38, 17, seed=42); b, rg = P.b, P.rg; w, d, h = 26., 26., 9.4; R_ = 8.0; yc = -d / 2 + 4.; n = 20 if L == 0 else 12 if L == 1 else 8; G = faces(b, w, d, 0, 4, 0)
    for i, F in enumerate(G): l = F.L; W_ = [] if i == 0 else [(l * (j + .5) / 5 - 1.1, 5.4, l * (j + .5) / 5 + 1.1, 6.9) for j in range(5)]; F.wall(0, 0, l, h, [(*q, 0) for q in W_], BR, L, .2); [F.glaze(*q, rg, L, .16, 3, 1, TUBO, .06, 0, arch.GL, BR) for q in W_]; F.box(0, h - .05, l, h + .9, -.3, .06, BR); L < 2 and frisos(F, .2, l - .2, h + .2, OCRE, 3, .2, .1); F.box(0, 0, l, .9, 0, .08, OCRE, ())
    b.add([(-w / 2, -d / 2 + 4, h), (w / 2, -d / 2 + 4, h), (w / 2, d / 2 + 4, h), (-w / 2, d / 2 + 4, h)], [(0, 1, 2, 3)], LAJE_); P.solid(0, 4, 0, w, d, h + .8); A = [math.pi + math.pi * i / n for i in range(n + 1)]; V = lambda r, z: [(r * math.cos(a), yc + r * math.sin(a), z) for a in A]
    for i in range(n): # the bow
        p, q = np.array(V(R_, 0)[i]), np.array(V(R_, 0)[i + 1]); u = q - p; lf = np.linalg.norm(u); F = Face(b, tuple(p), tuple(u / lf), L); por = n * .3 < i + .5 < n * .7; F.wall(0, 0, lf, h - 1.2, [(.04, .1 if por else 1.0, lf - .04, 2.9, 0), (.04, 4.6, lf - .04, 6.2, 0)], BR, L, .15); F.glaze(.04, .1 if por else 1.0, lf - .04, 2.9, rg, L, .12, 1, 2, TUBO, .05, 0, arch.GL, TUBO, ty='saguao'); F.glaze(.04, 4.6, lf - .04, 6.2, rg, L, .12, 1, 1, TUBO, .05, 0, arch.GL, BR)
    for r, z0, z1, m in ((R_ + 2.2, 3.35, 3.75, BR), (R_ + .5, 6.4, 6.6, BR), (R_ + .5, 7.0, 7.2, BR), (R_ + .5, 7.6, 7.8, BR)): b.grid(np.array([V(R_ - .1, z1), V(r, z1), V(r, z0), V(R_ - .1, z0)]), m, flip=True)
    b.add([(0, yc, h - 1.2), *V(R_, h - 1.2)], [(0, i + 1, i + 2) for i in range(n)], LAJE_); L < 2 and b.grid(np.array([V(R_ + 2.23, 3.5), V(R_ + 2.23, 3.6)]), OCRE); [P.solid(0, yc - R_ * f / 2, 0, 2 * R_ * g, R_ * f, h - 1.2) for f, g in ((.98, .35), (.8, .62), (.5, .87))]
    for s in (-1, 1): # portholes beside the bow, the pylon on one side
        L < 2 and [b.revolve([(.7, 0), (.7, -.14), (.55, -.14), (.55, -.03), (0, -.03)], OCRE, 20 if L == 0 else 10, 'y', (s * (R_ + 1.6 + 2.0 * k), -d / 2 + 4, 5.4)) for k in (0, 1)]
    b.box((-R_ - .2, yc - .6, 7.6), (1.0, 3.4, 15.2), BR, .05 if L == 0 else 0, 1); b.box((-R_ - .2, yc - .6, 15.5), (.6, 2.2, .8), OCRE); P.solid(-R_ - .2, yc - .6, 0, 1.0, 3.4, 15); L < 2 and [text(b, c, 1.15, VM, M4(np.c_[[0, -s, 0], [0, 0, 1], [-s, 0, 0]] if False else np.c_[[0, s, 0], [0, 0, 1], [s, 0, 0]], (-R_ - .2 + s * .52, yc - .6, 13.9 - 1.42 * i))) for s in (-1, 1) for i, c in enumerate('TEATRO')]
    F = Face(b, (-5, yc - R_ - 2.3, 0), (1, 0, 0), L); F.box(0, 3.78, 10, 4.9, -.5, .0, VM); P.sign(F, .3, 3.9, 9.7, 4.8, .04, 'nome'); [P.light((x, yc - R_ - 1.4, 3.1), 'ffe6bc', 9) for x in (-4, 4)]; return P


# ------------------------------------------------------------------ the house by the bridge
def casa_ponte(L):
    """The old house by the bridge: long, white, windows with green frames over a wall that stands in the river; inside a poet's table and the copper pans of her sweets. Open to visitors."""
    w, d, h = 22., 10., 4.1; P = Prefab(w + 1.6, d + 1.6, 9, seed=43); b, rg = P.b, P.rg; VE = Mat('2f6b4a', .6); C = Cards(43); z = .13; Fs = faces(b, w, d); b.box((0, 0, -1.4), (w + .3, d + .3, 2.94), PED, .0); P.solid(0, 0, -3, w + .3, d + .3, 3.12); po = (9.9, 0, 11.7, 2.8)
    for k, F in enumerate(Fs):
        l = F.L; m = 7 if k % 2 == 0 else 3; ja = [(l * (i + .5) / m - .6, .95, l * (i + .5) / m + .6, 2.75) for i in range(m)]; ja = [q for i, q in enumerate(ja) if not (k == 0 and i == 3)]; F.wall(0, 0, l, h, [(*q, .22) for q in ja] + ([(*po, .22)] if k == 0 else []), Mat('f4f0e6', .9), L, .3)
        for a, q, c, t in ja: F.glaze(a, q, c, t, rg, L, .2, 2, 3 if L == 0 else 2, VE, .08, .22, arch.GL, VE); L < 2 and moldura_s(F, a, q, c, t, VE)
        k == 0 and L < 2 and moldura_s(F, *po, VE); F.box(0, 0, l, .5, 0, .05, Mat('8a5a3a', .9), ()) if k else [F.box(a, 0, c, .5, 0, .05, Mat('8a5a3a', .9), ()) for a, c in ((0, 9.7), (11.9, w))]; F.box(0, h - .25, l, h, 0, .14, BR)
    telha4(b, w + 1.4, d + 1.4, h - .02, 2.9, L); [P.solid(-w / 2 + (a + c) / 2, -d / 2 + .15, 0, c - a, .35, h) for a, c in ((0, 9.9), (11.7, w))]; P.solid(-w / 2 + 10.8, -d / 2 + .15, 2.8, 1.8, .35, h - 2.8); [P.solid(s * (w / 2 - .15), 0, 0, .35, d, h) for s in (-1, 1)]; P.solid(0, d / 2 - .15, 0, w, .35, h); P.solid(0, 0, h - .1, w, d, 1.6)
    interior(b, P, w - .7, d - .7, z, h - .3, L, [Mat('9a6a42', .8), Mat('8a5c38', .8)], Mat('f1ead8', .9), Mat('7a5434', .85), [(0, w - .35 - po[2], w - .35 - po[0], po[3])], 0); W2, D2 = w / 2 - .5, d / 2 - .5
    b.box((3.2, 1.6, z + 1.4), (.16, 6.0, 2.8), Mat('f1ead8', .9)); P.solid(3.2, 1.6, z, .2, 6.0, 2.8); P.solid(-3.6, 1.6, z, .2, 6.0, 2.8); b.box((-3.6, 1.6, z + 1.4), (.16, 6.0, 2.8), Mat('f1ead8', .9))
    # daylight in the windows as seen from inside, with their shutters folded back, lace over them, a vase on some sills
    CEU, REN = Mat('d6e8f0', .4), Mat('fbf8f0', .85)
    def janela(o, u, x): G = Face(b, o, u, L); G.box(x - .55, .95, x + .55, 2.62, 0, .015, CEU); [G.box(*q, 0, .06, VE) for q in ((x - .64, .88, x - .52, 2.72), (x + .52, .88, x + .64, 2.72), (x - .64, 2.60, x + .64, 2.74), (x - .68, .80, x + .68, .92), (x - .03, .92, x + .03, 2.6), (x - .55, 1.74, x + .55, 1.80))]; L < 2 and [G.box(x + e * .92 - .26, .9, x + e * .92 + .26, 2.68, 0, .045, VE) for e in (-1, 1)]; L < 2 and G.b.add([G.p(x - .6, 2.70, .08), G.p(x + .6, 2.70, .08), G.p(x + .6, 2.16, .08), *[G.p(x + .6 - .2 * q, 2.16 - .09 * (q % 2), .08) for q in range(1, 6)], G.p(x - .6, 2.16, .08)], [tuple(range(9))], REN); return G
    for x in (2.2, 6.0, 13.0, 16.4, 19.4): janela((-w / 2 + .36, d / 2 - .37, z), (1, 0, 0), x)
    for x in (2.4, 6.6, 14.2, 18.4): janela((w / 2 - .36, -d / 2 + .37, z), (-1, 0, 0), x)
    TAP = [Mat(c, .97) for c in ('8a2f3a', 'd9a45a', '2f5f6a')]
    for x, y, a, c in ((0, -1.6, 4.6, 2.6), (-7.6, .2, 3.4, 3.8), (6.6, -.6, 4.2, 2.6)): [b.box((x, y, z + .008 + .004 * i), (a - .5 * i, c - .5 * i, .012), TAP[i]) for i in range(3)]
    L < 2 and [(b.box((x, D2 - .02 if y > 0 else -D2 + .02, z + 2.0), (.62, .05, .78), OURO), b.box((x, (D2 - .05) if y > 0 else (-D2 + .05), z + 2.0), (.50, .05, .66), Mat(c, .8))) for x, y, c in ((-1.4, 1, '6a4a3a'), (1.4, 1, '3a5a6a'))]
    b.box((0, 2.9, z + .46), (2.6, .9, .10), MAD2, .02 if L == 0 else 0, 1); b.box((0, 3.32, z + .92), (2.6, .10, .86), MAD2, .02 if L == 0 else 0, 1); [b.box((s_ * 1.3, 2.9, z + .62), (.10, .9, .10), MAD2) for s_ in (-1, 1)]; [b.box((s_ * 1.22, 2.9, z + .23), (.09, .8, .46), MAD2) for s_ in (-1, 1)]; P.solid(0, 2.9, z, 2.6, .9, .95); b.box((0, 1.5, z + .36), (1.2, .7, .06), MAD, .02 if L == 0 else 0, 1); L < 2 and [b.box((s_ * .5, 1.5 + t_ * .28, z + .17), (.06, .06, .34), MAD) for s_ in (-1, 1) for t_ in (-1, 1)]; b.revolve([(0, 0), (.10, 0), (.13, .12), (.07, .26), (.09, .30)], Mat('2f5f8a', .3), 12 if L == 0 else 6, 'z', (0, 1.5, z + .39)); C.blob(np.array((0, 1.5, z + .82)), (.24, .24, .20), (12, 7, 3)[L], (.16, .22, .3)[L], hexc('4f7a36'), np.array((0, 1.5, z + .6)), np.array((.5, .5, .4)), sway=0, col2=np.array(hexc('e8a82c')), p2=.6)
    # the poet: table by the window, chair, typewriter, shelves
    b.box((-8.2, 2.6, z + .76), (1.8, .9, .06), MAD2, .015 if L == 0 else 0, 1); P.solid(-8.2, 2.6, z, 1.8, .9, .8); L < 2 and [b.box((-8.2 + s * .8, 2.6 + t * .36, z + .37), (.07, .07, .74), MAD2) for s in (-1, 1) for t in (-1, 1)]; L < 2 and (b.box((-8.3, 2.6, z + .87), (.36, .32, .16), Mat('24382f', .4), .03 if L == 0 else 0, 1), b.box((-8.3, 2.72, z + 1.05), (.24, .01, .26), BR, 0, 1, giro(-.25, 0, 0)), b.box((-7.7, 2.5, z + .81), (.26, .34, .05), BR), b.box((-8.2, 1.75, z + .46), (.46, .46, .06), PALHA), b.box((-8.2, 1.52, z + .85), (.46, .05, .72), MAD2)); [b.box((-W2 + .2, y, z + 1.1), (.34, 1.6, 2.2), MAD2) for y in (-2.6, .4)]; [P.solid(-W2 + .2, y, z, .34, 1.6, 2.2) for y in (-2.6, .4)]
    L == 0 and [b.box((-W2 + .30, y - .68 + .115 * i, z + .42 + .5 * j + .15), (.2, .09, .3 + .05 * ((i * 7 + j) % 3)), Mat(('8a3a2c', '2f5f7a', 'c9a860', '2f6b45', '5a3a5a')[(i * 3 + j) % 5], .8)) for y in (-2.6, .4) for i in range(12) for j in range(4)]
    # the kitchen: stove with its fire, copper pans, jars of crystallised fruit
    b.box((W2 - 1.0, 3.0, z + .45), (1.9, 2.8, .9), Mat('a8553a', .9), .03 if L == 0 else 0, 1); b.box((W2 - 1.0, 3.0, z + .92), (2.0, 2.9, .06), GRAN); P.solid(W2 - 1.0, 3.0, z, 1.9, 2.8, .95); COB = Mat('b8683a', .25, .85)
    for x, y, r in ((W2 - 1.4, 3.8, .34), (W2 - .7, 3.0, .28), (W2 - 1.4, 2.3, .38)): b.revolve([(0, .02), (r * .55, .02), (r * .95, r * .5), (r, r * .62), (r * .94, r * .62), (r * .88, r * .5), (0, r * .42)], COB, 20 if L == 0 else 10, 'z', (x, y, z + .95)); L < 2 and b.revolve([(r * .86, 0), (0, 0)], Mat(('d9822c', '8a2f3a', '6f8a2c')[int(x * 7) % 3], .35), 14, 'z', (x, y, z + .95 + r * .5))
    b.box((6.4, -.6, z + .78), (2.6, 1.0, .07), MAD, .02 if L == 0 else 0, 1); P.solid(6.4, -.6, z, 2.6, 1.0, .82); L < 2 and [b.box((6.4 + s * 1.15, -.6 + t * .4, z + .38), (.09, .09, .76), MAD) for s in (-1, 1) for t in (-1, 1)]; L == 0 and [(b.revolve([(0, 0), (.09, 0), (.10, .16), (.08, .20), (0, .20)], Mat(('d9822c', 'c0392b', '7a9a3a', 'e8c25a')[i % 4], .25), 10, 'z', (5.4 + .36 * i, -.6 + .18 * (i % 2), z + .82)), b.revolve([(0, 0), (.085, 0), (.085, .04), (0, .04)], OURO, 10, 'z', (5.4 + .36 * i, -.6 + .18 * (i % 2), z + 1.02))) for i in range(6)]
    L < 2 and [(b.box((x, -D2 + .1, z + .47), (1.8, .42, .06), MAD2), b.box((x - .8, -D2 + .1, z + .22), (.07, .4, .44), MAD2), b.box((x + .8, -D2 + .1, z + .22), (.07, .4, .44), MAD2)) for x in (-1.9, 1.9)]; [P.light((x, 0, 2.9), 'ffdca0', 8) for x in (-7, 0, 7)]; P.light((-.2, -d / 2 - 1.2, 2.6), 'ffd9a0', 6); P.olho = [(x, y, 1.7) for x, y in ((-8, -2.6), (-5.5, 0), (0, -2.4), (0, 2.6), (5.4, -2.6), (7.6, .8))]; P.cards = C.baked() if C.P else None; P.x['entra'] = 1; return P


def moldura_s(F, a, q, c, t, m):
    F.box(a - .14, q - .1, a, t + .14, 0, .06, m); F.box(c, q - .1, c + .14, t + .14, 0, .06, m); F.box(a - .14, t + .16, c + .14, t + .34, 0, .08, m); q > .1 and F.box(a - .2, q - .16, c + .2, q - .02, 0, .12, m)


def telha4(b, w, d, z, h, L):
    """Hipped roof of clay tiles, gently bent at the eaves."""
    X, Y = w / 2, d / 2; r = X - Y; e = [(-X, -Y, z), (X, -Y, z), (X, Y, z), (-X, Y, z)]; c = [(-r, 0, z + h), (r, 0, z + h)]; T_ = TILE; b.add([e[0], e[1], c[1], c[0]], [(0, 1, 2, 3)], T_); b.add([e[2], e[3], c[0], c[1]], [(0, 1, 2, 3)], T_); b.add([e[1], e[2], c[1]], [(0, 1, 2)], T_); b.add([e[3], e[0], c[0]], [(0, 1, 2)], T_); b.add([(x, y, z - .07) for x, y, z in e], [(3, 2, 1, 0)], MAD2); L < 2 and [b.tube([p, q], .11, T_, 6 if L == 0 else 4) for p, q in ((c[0], c[1]), (e[0], c[0]), (e[3], c[0]), (e[1], c[1]), (e[2], c[1]))]


# ------------------------------------------------------------------ hot water
def toboga(L):
    """The tower of the water slide and its flume: once and a half round and out into the pool. The way comes from montanha.py."""
    P = Prefab(62, 34, 19, seed=44); b = P.b; X, T, up, ds = montanha.aberto(montanha.TOB); n = len(X); Rr = np.cross(T, up); r = .74; pas = (1, 2, 4)[L]; I = list(range(0, n, pas)); I = I if I[-1] == n - 1 else I + [n - 1]; m = (12, 7, 4)[L]; A = np.linspace(-1.92, 1.92, m + 1); c = X + up * r; CAL = [Mat('2f8fd0', .25), Mat('f2c01c', .25)]
    den = np.array([[c[i] + Rr[i] * r * math.sin(a) - up[i] * r * math.cos(a) for a in A] for i in I]); fo = np.array([[c[i] + Rr[i] * (r + .06) * math.sin(a) - up[i] * (r + .06) * math.cos(a) for a in A] for i in I]); fx = lambda i, j: CAL[(I[min(i, len(I) - 1)] // 9) % 2]
    b.grid(den, CAL[0], matfn=lambda i, j: Mat('e8f4f8', .15)); b.grid(fo, CAL[0], flip=True, matfn=fx); [b.tube([tuple(q[k]) for q in (den + fo) / 2], .065, CAL[1], 6 if L == 0 else 3) for k in (0, -1)]; L < 2 and b.grid(np.array([[X[i] + up[i] * .07 + Rr[i] * s * .30 for s in (-1, 0, 1)] for i in I]), AGUA_)
    for i in range(6, n - 8, 7): # posts
        p = X[i] - up[i] * .95; h = p[2]  # the post ends below the flume, along its own lean, and forks there
        if h < 1 or any(abs(X[k][0] - p[0]) < 1.4 and abs(X[k][1] - p[1]) < 1.4 and X[k][2] < h - 1.4 for k in range(n)): continue
        b.tube([(p[0], p[1], -.6), tuple(p)], .13, BR, 8 if L == 0 else 4); P.solid(p[0], p[1], -.6, .3, .3, min(h, 5)); [b.tube([tuple(p), tuple(c[i] + Rr[i] * e * (r + .07) * .94 - up[i] * (r + .07) * .34)], .07, BR, 5 if L == 0 else 3) for e in (-1, 1)] if L < 2 else None
    cx, cy, H = -4.0, 0., 15.1 # the tower
    [(b.box((cx + s * 2.0, cy + t * 2.0, H / 2 + 1.7), (.26, .26, H + 3.4), BR), P.solid(cx + s * 2.0, cy + t * 2.0, 0, .3, .3, H)) for s in (-1, 1) for t in (-1, 1)]; b.box((cx, cy, H - .1), (4.6, 4.6, .2), PAL_); P.solid(cx, cy, H - .2, 4.6, 4.6, .2)
    b.revolve([(3.7, 0), (2.2, 1.0), (.9, 2.6), (0, 3.6)], CAL[1], 8, 'z', (cx, cy, H + 3.2)); b.add([(cx + 3.7 * math.cos(a), cy + 3.7 * math.sin(a), H + 3.2) for a in np.arange(8) * TAU / 8], [tuple(range(8))[::-1]], CAL[0]); f = 0; z = 0.
    while z < H - .3: # flights of stairs that turn round the four sides
        k = f % 4; a = k * math.pi / 2; R = giro(0, 0, a); z1 = min(H - .2, z + 2.0); q = lambda x, y, zz: tuple(np.array((cx, cy, 0)) + np.array(R) @ np.array((x, y, zz))); s = 10 if L == 0 else 1
        if L == 0: [b.box(q(-1.5 + 3.0 * (i + .5) / s, -2.35, z + (z1 - z) * (i + 1) / s), (.34, .9, .05) if k % 2 == 0 else (.9, .34, .05), PAL_) for i in range(s)]
        else: b.add([q(-1.5, -2.8, z), q(1.5, -2.8, z1), q(1.5, -1.9, z1), q(-1.5, -1.9, z)], [(0, 1, 2, 3), (3, 2, 1, 0)], PAL_)
        L < 2 and (b.tube([q(-1.5, -2.8, z + 1.0), q(1.5, -2.8, z1 + 1.0)], .035, CAL[0], 5 if L == 0 else 3), b.tube([q(-1.5, -2.8, z + .1), q(1.5, -2.8, z1 + .1)], .05, BR, 4 if L == 0 else 3)); b.box(q(2.0, -2.35, z1 - .02), (1.1, 1.0, .08) if k % 2 == 0 else (1.0, 1.1, .08), PAL_); z = z1; f += 1
    P.solid(cx, cy, 0, 5.4, 5.4, 6); L < 2 and [b.tube([(cx + s * 2.2, cy + t * 2.2, H + 1.05), (cx + s * 2.2, cy - t * 2.2, H + 1.05)], .04, CAL[0], 5) for s, t in ((-1, 1),)]; [P.light((cx, cy, H + 2.6), 'ffe2a8', 9)]; P.x['air'] = 1; return P


# ------------------------------------------------------------------ the mock battle
def cavaleiro(L, k):
    """A rider of the cavalhadas on a dressed horse: 0 in blue with a hat and a plume, 1 in red with a turban and a crescent, 2 masked like an ox with paper roses."""
    import sdf as S
    P = gado(L, 'cavalo'); b = P.b; Q_ = Prefab(1, 1, 1, seed=50 + k); E_ = 1.7; cor = ('2456a8', 'c0282c', 'e87a2a')[k]; cor2 = ('e8d9a8', 'f0c84a', '2f9a5a')[k]
    def f(p):
        q = p * E_; ax = np.c_[np.abs(q[:, 0]), q[:, 1:]]; tr = S.union([S.ell(q, (0, 1.52, -.03), (.17, .13, .15)), S.ell(q, (0, 1.78, -.01), (.165, .24, .125)), S.ell(q, (0, 1.97, -.01), (.20, .09, .115))], .08); pe = S.cone(q, (0, 2.03, 0), (0, 2.16, .02), .058, .052); cb = S.union([S.ell(q, (0, 2.275, .03), (.085, .115, .10)), S.ell(q, (0, 2.255, .125), (.016, .028, .022)), S.ell(q, (0, 2.20, .085), (.045, .04, .04))], .02) if k < 2 else S.union([S.ell(q, (0, 2.32, .06), (.19, .19, .20)), S.ell(q, (0, 2.24, .26), (.13, .10, .12)), S.chain(ax, [(.12, 2.44, .04), (.34, 2.54, .05), (.40, 2.74, .10)], [.05, .035, .012], .02), S.ell(ax, (.24, 2.34, .0), (.09, .03, .05))], .04)
        pn = S.chain(ax, [(.10, 1.50, .0), (.30, 1.36, .25), (.33, .95, .13), (.33, .90, .11)], [.098, .078, .054, .052], .03); bt = S.chain(ax, [(.33, .92, .10), (.33, .87, .29)], [.052, .038], .02); a1 = S.chain(q, [(-.21, 1.98, -.01), (-.40, 1.76, .10), (-.36, 1.70, .33)], [.066, .052, .042], .02) if k < 2 else S.chain(q, [(-.21, 1.98, -.01), (-.42, 2.12, .08), (-.46, 2.42, .10)], [.066, .052, .042], .02); a2 = S.chain(q, [(.21, 1.98, -.01), (.35, 1.75, .08), (.10, 1.64, .34)], [.066, .052, .042], .02)
        d = S.union([S.union([tr, S.union([a1, a2], .02)], .03), pn, bt, S.union([pe, cb], .02)], .025)
        if k == 0: d = S.union([d, S.ell(S.rot(q, (0, 2.36, .02), 'x', -8), (0, 2.365, .02), (.27, .022, .27)), S.ell(q, (0, 2.42, .01), (.115, .085, .125)), S.chain(q, [(.10, 2.43, -.06), (.12, 2.62, -.16), (.08, 2.60, -.34)], [.03, .055, .02], .03)], .012)
        if k == 1: d = S.union([d, S.ell(q, (0, 2.38, .01), (.155, .085, .155)), S.ell(q, (0, 2.45, .0), (.10, .075, .10))], .02)
        return d / E_
    def look(p, nn):
        q = p * E_; x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; n = len(p); bota = Fe.step(1.14, 1.12, y) * Fe.step(.2, .22, x); calca = Fe.step(1.50, 1.46, y); cara = Fe.step(2.13, 2.15, y) * Fe.step(2.345, 2.335, y); chap = Fe.step(2.335, 2.345, y); faixa = np.exp(-((y - 1.62) / .035) ** 2) * Fe.step(.24, .22, x); mao = np.minimum(Fe.step(.29, .31, z), Fe.step(.2, .15, np.abs(y - 1.68))); listra = (np.sin(y * 58) > .72) * Fe.step(.16, .14, x) * (y > 1.64) * (y < 2.0) * (z > .04)
        if k == 2: j = S.noise(p, 9, 7); return Fe.tint(cor, ((j > .25) * 1., cor2), ((j < -.35) * 1., '7a3fa0'), ((np.abs(j) < .06) * 1., 'f2d43a'), (calca * .0, cor), (bota, '2a1c14'), (Fe.step(2.10, 2.14, y), 'f4efe2'), (Fe.step(2.10, 2.14, y) * Fe.step(.20, .24, z), 'e0a08a'), (Fe.step(2.47, 2.50, y) * Fe.step(.10, .14, x), 'e8dcc0'), (np.exp(-((np.hypot(x - .095, y - 2.36) / .032) ** 2)) * (z > .16), '15110e'), (np.exp(-((np.hypot(x - .045, y - 2.25) / .018) ** 2)) * (z > .34), '15110e')), np.full(n, .8)
        return Fe.tint(cor, (calca, 'f0ead8'), (bota, '1c1410'), (faixa, cor2), (listra * 1., cor2), (np.exp(-((y - 2.02) / .03) ** 2) * Fe.step(.2, .16, x), cor2), (mao, 'f4efe2'), (cara, 'a8714c'), (cara * np.exp(-((np.hypot(x - .034, y - 2.285) / .011) ** 2)) * (z > .08), '120d0a'), (cara * np.exp(-((y - 2.215) / .014) ** 2) * (z > .10) * Fe.step(.05, .035, x), '2a1810' if k == 1 else '8a4a38'), (chap, '16181c' if k == 0 else 'f4efe2'), (chap * Fe.step(-.04, -.07, z) * (k == 0) * (y > 2.45), 'f4f1ea')), np.full(n, .75)
    Fe.fur(Q_, f, (-.32, .46, -.26), (.32, 1.66, .30), L, look, (7000, 1500, 300)); escala(Q_, E_); P.cards = arch.joinb([P.cards, Q_.cards]); M1, M2 = Mat(cor, .8), Mat(cor2, .4, .5); e = 2.32
    # the cloth over the rump, its fringe, the cape, the plume of the horse
    for y0, y1, r in ((.02 * e, .235 * e, 1.05),): A = np.array([[(.136 * e * r * math.sin(a), y, .465 * e + .158 * e * math.cos(a) - .05 * e * max(0, abs(a) - 1.2)) for a in np.linspace(-1.75, 1.75, 15 if L == 0 else 7)] for y in np.linspace(y0, y1, 5)]); b.grid(A, M1, flip=True); b.grid(A - (0, 0, .015), M1); L < 2 and [b.tube([tuple(q[j]) for q in A], .022, M2, 5 if L == 0 else 3) for j in (0, -1)]; b.tube([tuple(q) for q in A[-1]], .022, M2, 5 if L == 0 else 3)
    if k < 2:
        C_ = np.array([[(s * (.24 + .16 * t + .05 * math.sin(3 * s + 2 * t)), .07 + .62 * t + .05 * math.cos(3.1 * s), 2.02 - .62 * t ** 1.15 - .08 * abs(s) * t) for s in np.linspace(-1, 1, 11 if L == 0 else 5)] for t in np.linspace(0, 1, 9 if L == 0 else 4)]); b.grid(C_, M1, flip=True); b.grid(C_ - (0, 0, .012), M2)
        b.tube([(-.37, -.16, .92), (-.37, -.36, 1.70), (-.37, -.74, 3.35)], .020, MAD2, 6 if L == 0 else 4); b.revolve([(.035, 0), (.05, .05), (0, .30)], ACO, 7, 'z', (-.37, -.75, 3.34)); b.add([(-.37, -.69, 3.15), (-.37, -.14, 3.02), (-.37, -.64, 2.88)], [(0, 1, 2), (2, 1, 0)], M1)
        if k == 1: L < 2 and b.tube([(.05 * math.sin(a) * 1.0, -.165, 2.45 + .05 * math.cos(a)) for a in np.linspace(.6, 5.6, 9)], .010, OURO, 4)
    elif L < 2: # paper roses
        rg = np.random.default_rng(3); [b.sphere((x, y, z), .055, Mat(c, .8), 4, 6) for x, y, z, c in [(s * (.09 + .05 * i), -.02 - .02 * (i % 2), 2.50 + .015 * i, ('f06aa0', 'f2d43a', '4aa0e0', 'e8482c')[(i + (s > 0)) % 4]) for s in (-1, 1) for i in range(4)] + [(0, -.06, 2.53, 'f06aa0'), (-.46, -.12, 2.52, 'f2d43a'), (-.50, -.10, 2.47, 'e8482c'), (-.42, -.14, 2.46, 'f06aa0')]]
    [b.tube([(.02 * s, -.42 * e, .84 * e), (.05 * s, -.40 * e, .92 * e), (.07 * s, -.36 * e, .95 * e)], [.02, .035, .012], (M1, M2)[s % 2], 5 if L == 0 else 3) for s in (-1, 0, 1)]; L < 2 and b.tube([(.100 * e * math.sin(a), -.235 * e - .055 * e * math.cos(a) * .6, .50 * e - .06 * e * math.cos(a)) for a in np.linspace(-2.2, 2.2, 11)], .022, M2, 5); P.x['air'] = 1; return P


def camarote(L):
    """Eight metres of boxes: two storeys of planks and poles, cloths of every colour over the rails, straw on top."""
    P = Prefab(8, 5, 6.6, seed=46); b, rg = P.b, P.rg; PA = Mat('9a744a', .85); [(b.tube([(x, y, 0), (x, y, 5.9 if y < 0 else 5.4)], .09, MAD, 7 if L == 0 else 4), P.solid(x, y, 0, .22, .22, 5)) for x in (-3.9, -1.3, 1.3, 3.9) for y in (-2.1, 2.1)]
    for z in (.5, 3.0): b.box((0, 0, z), (8, 4.4, .10), PA); L == 0 and [b.box((x, 0, z + .056), (.02, 4.4, .008), MAD) for x in np.arange(-3.8, 4, .3)]; P.solid(0, 0, z - .1, 8, 4.4, .15); b.box((0, -2.15, z + 1.0), (8, .09, .10), MAD); P.solid(0, -2.15, z, 8, .12, 1.0); [b.box((0, y, z + .45), (7.6, .32, .05), PA) for y in (-.9, .4, 1.5)]; [P.solid(0, y, z, 7.6, .32, .47) for y in (-.9, .4, 1.5)]
    b.box((0, 0, .23), (7.9, 4.2, .46), MAD2); CS = ('c0282c', '2456a8', 'f2c01c', '2f8a4f', 'f3efe4', 'e86a9a', 'e87a2a'); k = 0
    for z in (.5, 3.0):
        for i in range(4): x0, x1 = -3.9 + 1.95 * i, -3.9 + 1.95 * (i + 1); m = 7 if L == 0 else 3; q = np.array([[(x0 + (x1 - x0) * j / m, -2.23 - .05 * math.sin(j * 2.1) * t, z + 1.04 - .95 * t - .06 * math.sin(math.pi * j / m) * t) for j in range(m + 1)] for t in (0, .5, 1)]); c = Mat(CS[(k * 3 + 1) % 7], .9); b.grid(q, c, flip=True); b.grid(q + (0, .02, 0), c); k += 1
    b.add([(-4.3, -2.7, 5.95), (4.3, -2.7, 5.95), (4.3, 2.7, 5.35), (-4.3, 2.7, 5.35)], [(0, 1, 2, 3)], PALHA); b.add([(-4.3, -2.7, 5.83), (4.3, -2.7, 5.83), (4.3, 2.7, 5.23), (-4.3, 2.7, 5.23)], [(3, 2, 1, 0)], PALHA); L == 0 and [b.tube([(x, -2.7, 5.93), (x + rg.uniform(-.05, .05), -2.95, 5.60)], .012, PALHA, 3) for x in np.arange(-4.2, 4.3, .12)]; L < 2 and [b.add([(x, -2.75, 5.86), (x + .3, -2.75, 5.86), (x + .15, -2.75, 5.45)], [(0, 1, 2), (2, 1, 0)], Mat(CS[i % 7], .8)) for i, x in enumerate(np.arange(-4.2, 4.1, .36))]; P.light((0, -2.4, 2.8), 'ffdca0', 6); return P


# ------------------------------------------------------------------ the valley of the moon, the ox cart, the fruit
def lua(L, k):
    """A rock worn by the river into bowls, ribs and holes, grey like the moon."""
    r_, s = ((7.2, 5.2, 2.6), (4.6, 6.4, 1.9), (3.0, 2.6, 1.5))[k], 60 + k; P = Prefab(2 * r_[0], 2 * r_[1], r_[2] + .6, seed=s); b, rg = P.b, P.rg; n, m = (((40, 60), (20, 30), (9, 14)) if k < 2 else ((26, 40), (14, 22), (7, 12)))[L]; F_ = [(rg.uniform(-.8, .8), rg.uniform(-.8, .8), rg.uniform(.16, .34)) for _ in range(9 - 2 * k)]; q = rg.uniform(0, 6.28, 6)
    def h(u, v): # height over the disc: a low dome with grooves that follow the water and bowls sunk into it
        d = np.hypot(u, v); z = np.sqrt(np.maximum(0, 1 - d ** 2.6)); z = z * (1 + .16 * np.sin(5.2 * u + 2.6 * np.sin(2.1 * v + q[0]) + q[1]) + .08 * np.sin(11 * v + 3 * np.sin(4 * u + q[2])))
        for a, c, r in F_: e = np.hypot(u - a, v - c) / r; z = z - .62 * np.exp(-(e ** 4)) * np.minimum(1, z + .2)
        return z
    U = np.array([[(i / n) ** .8 * math.cos(TAU * j / m) for j in range(m)] for i in range(n + 1)]); V = np.array([[(i / n) ** .8 * math.sin(TAU * j / m) for j in range(m)] for i in range(n + 1)]); Z = h(U, V); w = 1 + .10 * np.sin(3 * np.arctan2(V, U) + q[3]) + .06 * np.sin(7 * np.arctan2(V, U) + q[4]); G = np.stack([U * r_[0] * w, V * r_[1] * w, Z * r_[2] - .35], 2); saia = G[-1] * (1.03, 1.03, 1) - (0, 0, 3.2); G = np.concatenate([G, saia[None]]); n += 1; Z = np.concatenate([Z, Z[-1:]]); b.grid(G[::-1], LUA[k], closed_v=True); P.solid(0, 0, -.4, r_[0] * 1.3, r_[1] * 1.3, r_[2] * .72); P.solid(0, 0, -.4, r_[0] * .7, r_[1] * .7, r_[2] * .95); return P


def queda(L):
    """The small fall at the head of the valley: seven metres of water in three steps between shoulders of the same grey rock."""
    P = Prefab(26, 16, 9, seed=64); b, rg = P.b, P.rg; H = 7.6; n = (22, 12, 6)[L]; prof = [(4.0, H), (.2, H), (-.4, H * .72), (-1.5, H * .66), (-2.0, H * .34), (-3.4, H * .29), (-4.0, .0), (-5.0, -.5)]
    X = np.linspace(-13, 13, n + 1); f = lambda x, y, z: (x, y - .035 * x * x + .5 * math.sin(x * 1.3 + z), z * (1 + .05 * math.sin(x * .9)) + .25 * math.sin(x * 2.1 + y)); b.grid(np.array([[f(x, y, z) for x in X] for y, z in prof]), LUA[0], matfn=lambda i, j: LUA[(i + j) % 3])
    for c, w, m in ((-2.6, 3.4, QUEDA), (2.2, 2.6, QUEDA2)): x = np.linspace(c - w / 2, c + w / 2, 6 if L == 0 else 3); b.grid(np.array([[(lambda q: (q[0], q[1] - .22, q[2] + .12))(f(u, y, z)) for u in x] for y, z in prof[:7]]), m)
    b.grid(np.array([[(x, y, H + .14) for x in np.linspace(-5, 5, 3)] for y in (9., 4., .3)]), AGUA_, flip=True); [P.solid(s * 8.5, 2.5, 0, 9, 9, H) for s in (-1, 1)]; P.solid(0, 4.5, 0, 9, 8, H); [b.sphere((rg.uniform(-9, 9), rg.uniform(-7.5, -5.0), -.1), (rg.uniform(.6, 1.4), rg.uniform(.5, 1.1), rg.uniform(.4, .8)), LUA[i % 3], 7 if L == 0 else 4, 11 if L == 0 else 6) for i in range(9)]; P.x['air'] = 1; return P


def carro_boi(L):
    """The ox cart with its two whole wheels and the long pole; the oxen stand beside it in the map."""
    P = Prefab(2.2, 5.6, 2.2, seed=65); b = P.b; e = .02 if L == 0 else 0; b.box((0, .9, 1.02), (1.5, 3.2, .10), MAD2, e, 1); b.box((0, -1.6, .98), (.14, 3.6, .14), MAD, e, 1); [b.box((s * .72, .9, 1.02), (.12, 3.4, .16), MAD, e, 1) for s in (-1, 1)]; [b.revolve([(0, -.07), (.72, -.07), (.76, -.05), (.76, .05), (.72, .07), (0, .07)], MAD2, 28 if L == 0 else 12, 'x', (s * .92, .9, .76)) for s in (-1, 1)]; L < 2 and [b.revolve([(.73, -.08), (.78, -.08), (.78, .08), (.73, .08)], TUBO, 28 if L == 0 else 12, 'x', (s * .92, .9, .76)) for s in (-1, 1)]; b.tube([(-1.05, .9, .76), (1.05, .9, .76)], .08, MAD, 8 if L == 0 else 4); [b.tube([(s * .70, y, 1.0), (s * .78, y, 2.0)], .035, MAD, 6 if L == 0 else 3) for s in (-1, 1) for y in np.linspace(-.5, 2.3, 6)]; b.box((0, -3.3, 1.2), (1.9, .16, .16), MAD, .05 if L == 0 else 0, 1); q = np.array([[(x, y, 1.12 + .55 * math.cos(x * 1.9) * (1 - ((y - .9) / 1.7) ** 4)) for x in np.linspace(-.68, .68, 7)] for y in np.linspace(-.6, 2.4, 9)]); b.grid(q, PALHA); P.solid(0, .9, 0, 2, 3.4, 1.7); return P


def pequi(L):
    """The largest pequi in the world: the green husk opened on the golden stone, as tall as a house, on a stand of granite."""
    P = Prefab(8, 8, 8.6, seed=66); b, rg = P.b, P.rg; n, m = ((26, 40), (14, 22), (8, 12))[L]; CAS, POL, MIO = Mat('6f8f3a', .7), Mat('f2dfa0', .7), Mat('f2b81c', .45); [b.revolve([(r, 0), (r, .4), (0, .4)], GRAN, 32 if L == 0 else 12, 'z', (0, 0, .4 * i)) for i, r in enumerate((3.8, 3.0))]; zc = 4.4
    esf = lambda r, t0, t1, k_: np.array([[(lambda R: (R * math.sin(t) * math.cos(p) * 1.08, R * math.sin(t) * math.sin(p), zc + R * math.cos(t) * .96))(r * (1 + .025 * math.sin(5 * p + 3 * t) * k_)) for p in np.linspace(0, TAU, m, endpoint=False)] for t in np.linspace(t0, t1, n)]); b.grid(esf(3.5, 1.32, math.pi - .001, 1), CAS, closed_v=True, flip=False); b.grid(esf(3.2, 1.32, math.pi - .001, .3), POL, closed_v=True, flip=True); a, c = esf(3.5, 1.32, 1.33, 1)[0], esf(3.2, 1.32, 1.33, .3)[0]; b.grid(np.array([c, a]), POL, closed_v=True); b.grid(esf(2.55, .001, math.pi - .001, 1.6), MIO, closed_v=True); L < 2 and [b.sphere((rg.uniform(-1.6, 1.6), rg.uniform(-1.6, 1.6), zc + 2.1), .09, POL, 3, 5) for _ in range(10)]; P.solid(0, 0, 0, 6, 6, .8); P.solid(0, 0, 0, 5.4, 5.4, 7); F = Face(b, (-1.6, -3.02, 0), (1, 0, 0), L); F.box(0, .42, 3.2, .78, 0, .06, BRZ); P.sign(F, .1, .46, 3.1, .74, .07, 'nome'); [P.light((s * 3.4, -3.4, 1.4), 'ffe2a0', 7) for s in (-1, 1)]; return P


def placa_go(L):
    P = Prefab(11, 1.4, 6.4, seed=67); b = P.b; e = .05 if L == 0 else 0; [b.box((0, 0, .16 + .3 * i), (10 - 1.2 * i, 1.4 - .25 * i, .3), GRAN, e, 1) for i in range(2)]; b.box((0, 0, 2.2), (8.2, .5, 3.2), CREME, e, 1); b.box((0, 0, 4.0), (5.4, .5, .6), CREME, e, 1); b.box((0, 0, 4.5), (3.0, .5, .5), OCRE, e, 1); [b.box((x, 0, 3.1), (.24, .7, 5.4 - abs(x) * .5), OCRE, e, 1) for x in (-4.1, 4.1)]; F = Face(b, (-4.1, -.25, 0), (1, 0, 0), L); L < 2 and frisos(F, 1.6, 6.6, 3.78, OCRE, 3, .14, .05); P.sign(F, .5, 1.1, 7.7, 3.3, .04, 'nome'); P.solid(0, 0, 0, 9.4, 1.1, 4.2); P.light((0, -1.4, 3.4), 'ffe8b0', 7); return P


LAJE_ = Mat('8f8a82', .95); PAL_ = Mat('b98a52', .8)
REG = dict(est_go=estacao, relog_go=relogio, teat_go=teatro, **{f'deco_{"abcd"[k]}': (lambda k: lambda L: deco(L, k))(k) for k in range(4)}, casa_pt=casa_ponte, toba_a=toboga, **{f'caval_{"abm"[k]}': (lambda k: lambda L: cavaleiro(L, k))(k) for k in range(3)}, camar_c=camarote, **{f'lua_{"abc"[k]}': (lambda k: lambda L: lua(L, k))(k) for k in range(3)}, queda_l=queda, carro_go=carro_boi, pequi_g=pequi, placa_go=placa_go, cer_ga=PLANTAS['cer_a'], cer_gb=PLANTAS['cer_b'], cer_gc=PLANTAS['cer_c'], buri_g=PLANTAS['buriti'])
if __name__ == '__main__': arch.run(REG, ('casa_pt',))
