"""Três Reis: a fort in the shape of a star on the reef, the largest cashew tree in the world with room for a town under its branches, dromedaries that came to the dunes by ship, heaps and pans of salt, a rocket on its rail with the radar that follows it, a tower for the ride on a rope into the lagoon, the board on which one slides down the sand and a cashew as tall as a house."""
import math
from comum import *
import arch, feira as Fe
from flora import Cards
from carkit import M4
from props import text
from neblina import MAD, MAD2, PED, PED2, OURO, hexc
from pantanal import escala
from lencois import giro, PRETO

TAU = 2 * math.pi; CAL = Mat('f0ece0', .92); CAL2 = Mat('e2dccb', .92); PDR = Mat('a99a80', .92); PDR2 = Mat('8f826c', .94); CO = Mat('b9b6af', .9); CO2 = Mat('8d8a84', .92); BR = Mat('f4f3ee', .5); ACO = Mat('9aa2a6', .4, .7); TUBO = Mat('2c3034', .5, .4); FERRO = Mat('2a2a2c', .5, .5); LAMP_ = Mat('fff0c8', .2, 0, 'lamp'); VM = Mat('c8322b', .5); LAR = Mat('e8741c', .5); AMA = Mat('f2c31c', .45); VDE = Mat('1f7a45', .5); SAL = [Mat(c, .85) for c in ('f6f6f4', 'ecedee', 'fdfdfb')]; PAU = Mat('7a5a3a', .88); CASCA = Mat('6a5a4a', .95); GX = Mat('3b5964', .05, 0, 'glass')


# ------------------------------------------------------------------ the fort
RO, RI = 36., 23.
def _p(r, g): return (r * math.cos(math.radians(g)), r * math.sin(math.radians(g)))
ESTRELA = [(-4., -RI), (4., -RI), _p(RO, -54), _p(RI, -18), _p(RO, 18), _p(RI, 54), _p(RO, 90), _p(RI, 126), _p(RO, 162), _p(RI, 198), _p(RO, 234)]
def _dentro(P_, x, y):
    c = False; n = len(P_)
    for i in range(n):
        (x0, y0), (x1, y1) = P_[i], P_[(i + 1) % n]
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0: c = not c
    return c


def forte(L):
    """Five points of whitewashed stone on the reef, begun on the day of the Three Kings: a gate, a yard with its chapel and its well, steps up to the walls, cannons at every point."""
    H, z0 = 6.0, .30; P = Prefab(2 * RO + 2, 2 * RO + 2, 12.5, seed=120); b, rg = P.b, P.rg; S = ESTRELA; n = len(S); k = .63; D = [(x * k, y * k) for x, y in S]
    for i in (2, 4, 6, 8, 10): a, c = D[i - 1], D[(i + 1) % n]; D[i] = ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2)
    base = [(x * 1.055, y * 1.055) for x, y in S]; gx = 1.7
    for i in range(n): # outer walls lean back; a string course of stone under the parapet
        j = (i + 1) % n; A, B_, a, c = base[i], base[j], S[i], S[j]
        if i == 0: # the wall with the gate
            for x0, x1, zz0, zz1 in ((-4, -gx, -3, H), (gx, 4, -3, H), (-gx, gx, 3.5, H)): f = lambda x, z: (x * (1.055 - .055 * max(0, z) / H), -RI * (1.055 - .055 * max(0, z) / H), z); b.add([f(x0, zz0), f(x1, zz0), f(x1, zz1), f(x0, zz1)], [(0, 1, 2, 3)], CAL)
        else: b.add([(*A, -3), (*B_, -3), (*c, H), (*a, H)], [(0, 1, 2, 3)], CAL)
        l = math.hypot(c[0] - a[0], c[1] - a[1]); an = math.atan2(c[1] - a[1], c[0] - a[0]); mx, my = (a[0] + c[0]) / 2, (a[1] + c[1]) / 2; nx, ny = math.sin(an), -math.cos(an); b.box((mx + nx * .05, my + ny * .05, H - .18), (l + .2, .5, .30), PDR, 0, 1, giro(0, 0, an)); P.solid(mx - nx * .4, my - ny * .4, H, l, .9, 1.15, an)
        g = max(2, int(l / 3.4)) # parapet with the gaps for the guns
        for q in range(g): t0, t1 = (q + .08) / g, (q + .92) / g; tm = (t0 + t1) / 2; b.box((a[0] + (c[0] - a[0]) * tm - nx * .4, a[1] + (c[1] - a[1]) * tm - ny * .4, H + .58), (l * (t1 - t0), .84, 1.16), CAL, .03 if L == 0 else 0, 1, giro(0, 0, an))
        b.box((mx - nx * .4, my - ny * .4, H + .2), (l, .8, .4), CAL2, 0, 1, giro(0, 0, an))
        b.add([(*D[i], H), (*a, H), (*c, H), (*D[j], H)], [(0, 1, 2, 3)], PDR) # the way round on the walls
        if i != 0: b.add([(*D[j], z0), (*D[i], z0), (*D[i], H), (*D[j], H)], [(0, 1, 2, 3)], CAL2)
    y0, y1 = -RI, -RI * k # the vaulted passage behind the gate
    for s in (-1, 1): b.add([(s * gx, y0 * 1.056, z0 - .3), (s * gx, y1, z0 - .3), (s * gx, y1, 3.5), (s * gx, y0 * 1.024, 3.5)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], CAL2); b.add([(s * gx, y1, z0), (s * 4 * k, y1, z0), (s * 4 * k, y1, H), (s * gx, y1, H)], [(3, 2, 1, 0) if s < 0 else (0, 1, 2, 3)], CAL2)
    b.add([(-gx, y0 * 1.024, 3.5), (gx, y0 * 1.024, 3.5), (gx, y1, 3.5), (-gx, y1, 3.5)], [(3, 2, 1, 0)], PDR2); b.add([(gx, y1, 3.5), (-gx, y1, 3.5), (-gx, y1, H), (gx, y1, H)], [(0, 1, 2, 3)], CAL2)
    F = Face(b, (-4, -RI * 1.03, 0), (1, 0, 0), L); F.box(1.75, 0, 2.3, 3.9, -.2, .25, PDR); F.box(5.7, 0, 6.25, 3.9, -.2, .25, PDR); F.box(1.75, 3.5, 6.25, 4.1, -.2, .30, PDR); P.sign(F, .8, 4.35, 7.2, 5.25, .10, 'nome'); [b.box((s * (gx - .12), y0 + .9, 1.75), (.12, 1.5, 3.3), MAD) for s in (-1, 1)]
    # what one can stand on, cut into strips
    def faixa(yc, t, dentro, fora, z, h, buraco=None):
        X = np.arange(-RO, RO + .01, .5); run = None
        for x in [*X, None]:
            ok = x is not None and _dentro(dentro, x, yc) and not (fora and _dentro(fora, x, yc)) and not (buraco and abs(x) < buraco[0] and buraco[1] < yc < buraco[2])
            if ok and run is None: run = x
            elif not ok and run is not None: e = (x - .5) if x is not None else RO; e - run > .4 and P.solid((run + e) / 2, yc, z, e - run + .5, t, h); run = None
    for yc in np.arange(-RO + .6, RO, 1.2): faixa(yc, 1.2, S, D, -3, H + 3, (gx + .1, -RI - 1, y1 + .5))
    for i in range(1, n): (x0, y0_), (x1, y1_) = base[i], base[(i + 1) % n]; l = math.hypot(x1 - x0, y1_ - y0_); an = math.atan2(y1_ - y0_, x1 - x0); P.solid((x0 + x1) / 2 - math.sin(an) * .75, (y0_ + y1_) / 2 + math.cos(an) * .75, -3, l, 1.5, 5.4, an) # the foot of the walls
    P.solid(0, (y0 + y1) / 2, 3.5, 2 * gx + .4, abs(y1 - y0) + .4, H - 3.5); P.solid(0, 0, -3, 30, 30, 3 + z0); P.solid(0, -20, -3, 3.4, 14, 3 + z0); b.add([(x * 1.01, y * 1.01, z0) for x, y in D], [tuple(range(n))], Mat('c4b28c', .96)); b.add([(-gx, y0 * 1.1, z0), (gx, y0 * 1.1, z0), (gx, y1, z0), (-gx, y1, z0)], [(0, 1, 2, 3)], PDR)
    # steps up to the walls along the back of the yard
    ys = D[5][1] - .85; ns = 24
    for q in range(ns): x = -6.4 + .30 * q; h = (H - z0) * (q + 1) / ns; b.box((x, ys, z0 + h / 2), (.30, 1.6, h), PDR if q % 2 else PDR2); P.solid(x, ys, z0, .30, 1.6, h)
    b.box((1.5, ys, (H + z0) / 2), (1.5, 1.6, H - z0), CAL2); P.solid(1.5, ys, z0, 1.5, 1.6, H - z0)
    # chapel, well, cells round the yard
    cx, cy, w, d, h = 0, -1.0, 7.4, 6.6, 5.2
    for i, F in enumerate(faces(b, w, d, cx, cy, z0)): ho = [(w / 2 - .7, 0, w / 2 + .7, 2.6, .7)] if i == 0 else [(F.L / 2 - .4, 2.2, F.L / 2 + .4, 3.4, .4)]; F.wall(0, 0, F.L, h, ho, CAL, L, .3); F.box(*ho[0][:4], -.32, -.26, Mat('2f5f7a', .7)); F.box(0, h - .25, F.L, h, 0, .16, PDR); [F.box(a, 0, a + .4, h, 0, .10, PDR) for a in (0, F.L - .4)]
    b.revolve([(3.4, 0), (3.3, .6), (2.9, 1.5), (2.1, 2.3), (1.0, 2.8), (.35, 2.95), (.35, 3.3), (0, 3.6)], CAL, (20, 12, 8)[L], 'z', (cx, cy, z0 + h)); L < 2 and (b.box((cx, cy, z0 + h + 4.2), (.09, .09, 1.3), FERRO), b.box((cx, cy, z0 + h + 4.4), (.6, .09, .09), FERRO)); P.solid(cx, cy, z0, w, d, h + 1.6); P.solid(cx, cy, z0 + h, 4, 4, 2.6)
    b.revolve([(1.0, 0), (1.0, .9), (.74, .9), (.74, .1)], PDR, (16, 10, 6)[L], 'z', (7.4, 2.8, z0)); P.solid(7.4, 2.8, z0, 2, 2, .9); L < 2 and [b.tube([(7.4 + s * .9, 2.8, z0 + .9), (7.4 + s * .9, 2.8, z0 + 2.5)], .06, MAD, 5) for s in (-1, 1)]; L < 2 and b.tube([(6.4, 2.8, z0 + 2.5), (8.4, 2.8, z0 + 2.5)], .08, MAD, 5)
    for i in (3, 4, 7, 8): # doors of the cells
        a, c = np.array(D[i]), np.array(D[(i + 1) % n]); l = np.linalg.norm(c - a); u = (a - c) / l; G = Face(b, (c[0], c[1], z0), (u[0], u[1], 0), L); [(G.box(q, 0, q + 1.1, 2.2, 0, .05, Mat('6a3a2a', .8)), L < 2 and G.box(q - .15, 2.2, q + 1.25, 2.4, 0, .10, PDR)) for q in np.arange(1.2, l - 1.6, 2.9)]
    # sentry boxes on the points, guns on their carriages
    for i in (2, 4, 6, 8, 10): x, y = S[i][0] * .955, S[i][1] * .955; m = (12, 8, 6)[L]; b.revolve([(.95, -.6), (1.05, 0), (1.05, 2.3), (1.2, 2.4), (1.05, 2.6), (.7, 3.2), (.2, 3.6), (0, 4.0)], CAL, m, 'z', (x, y, H)); L < 2 and [b.box((x + .98 * math.cos(a), y + .98 * math.sin(a), H + 1.5), (.24, .24, .7), PRETO, 0, 1, giro(0, 0, a)) for a in (math.atan2(y, x) + q for q in (-.9, 0, .9))]; P.solid(x, y, H, 2.1, 2.1, 3.6)
    for i in (1, 3, 4, 5, 6, 7, 8, 9) if L < 2 else (): # guns
        a, c = np.array(S[i]), np.array(S[(i + 1) % n]); an = math.atan2(c[1] - a[1], c[0] - a[0]) - math.pi / 2; m = (a + c) / 2 - np.array((math.cos(an), math.sin(an))) * 2.3; f = np.array((math.cos(an), math.sin(an))); q = lambda t, z: (m[0] + f[0] * t, m[1] + f[1] * t, H + z); b.tube([q(-.9, .72), q(-.8, .72), q(1.5, .86)], [.10, .20, .13], FERRO, 9 if L == 0 else 5); b.box(q(-.2, .42), (1.7, .7, .34), MAD, .03 if L == 0 else 0, 1, giro(0, 0, an)); [b.revolve([(0, -.07), (.26, -.07), (.26, .07), (0, .07)], MAD2, 10 if L == 0 else 6, 'y' if abs(math.sin(an)) < .7 else 'x', (*(np.array(q(t, .26))[:2] + np.array((-f[1], f[0])) * s * .42), H + .26)) for t in (-.8, .5) for s in (-1, 1)] if L == 0 else None; P.solid(*m, H, 1.6, 1.0, .9, an)
    L < 2 and (b.tube([(0, 21.5, H), (0, 21.5, H + 6.3)], .07, BR, 6), b.add([(0, 21.5, H + 6.2), (2.4, 21.3, H + 6.0), (2.5, 21.6, H + 4.7), (0, 21.5, H + 4.8)], [(0, 1, 2, 3), (3, 2, 1, 0)], VDE), b.add([(.3, 21.47, H + 5.5), (1.2, 21.35, H + 5.95), (2.2, 21.4, H + 5.4), (1.25, 21.5, H + 4.95)], [(0, 1, 2, 3)], AMA)); [P.light(p, 'ffd9a0', 11) for p in ((0, -26, 3.2), (0, -7, 3.2), (-9, 6, 3), (9, 6, 3))]; P.olho = [(x, y, 2.0) for x, y in ((0, -11), (-8, -4), (8, -4), (0, 6.4), (-6, 6))] + [(0, 17, H + 1.7), (18, 0, H + 1.7), (-18, 0, H + 1.7)]; P.x['entra'] = 1; return P


# ------------------------------------------------------------------ one tree
def cajueiro(L):
    """The cashew tree that is a wood: limbs that come down to the ground, take root and go on, leaves over eight and a half thousand square metres of the real one; here one walks below them along a path of planks."""
    A, B_ = 33., 25.; P = Prefab(2 * A + 6, 2 * B_ + 6, 9.5, seed=121); b, rg = P.b, P.rg; C = Cards(121); VD, VD2, FR = hexc('4c7a30'), hexc('6f9a3c'), hexc('e0582a'); n = (10, 6, 4)[L]; b.tube([(0, 0, -.4), (.2, .1, .6), (.1, .3, 1.7), (.3, .2, 2.6)], [1.9, 1.35, 1.25, 1.1], CASCA, (14, 9, 6)[L]); P.solid(0, 0, 0, 2.4, 2.4, 3); cen = np.array((0, 0, 0.))
    folha = lambda x, y, z, r, q=1.: C.blob((x, y, z), (r, r, r * .55), max(3, int((13, 8, 5)[L] * q)), (.62, .85, 1.35)[L], np.array(VD) * (1 - (u := rg.random())) + np.array(VD2) * u, np.array((x * .9, y * .9, z - 2.2)), np.array((r + 1.6, r + 1.6, 3.2)), tile='obovate', sway=.35, col2=np.array(FR), p2=.10 if L == 0 else .05, tile2='obovate', var=.14, bend=.20 if L == 0 else 0.)
    M = 15
    for k in range(M): # a limb: up from the trunk, down to the sand, up again
        a = TAU * k / M + rg.uniform(-.12, .12); R_ = rg.uniform(.82, 1.0); X, Y = A * R_ * math.cos(a), B_ * R_ * math.sin(a); cur = rg.uniform(-.22, .22); pt = []
        for t, z in ((0, 2.2), (.12, 4.3 + rg.uniform(-.3, .5)), (.28, 3.4), (.42, 1.2), (.50, .15), (.60, 1.0), (.74, 3.4), (.9, 4.4), (1.0, 4.0)): s = t + 0; q = cur * math.sin(math.pi * t) * 1.2; pt.append((X * s - Y * q * .4, Y * s + X * q * .4, z))
        ra = [.62, .50, .40, .34, .36, .30, .22, .13, .05]; b.tube(pt, ra, CASCA, n); P.solid(*pt[4][:2], 0, .9, .9, 1.6)
        for i in (1, 2, 5, 6, 7) if L < 2 else (6,): # side shoots
            for s in (-1, 1): p = np.array(pt[i]); h = a + s * rg.uniform(.7, 1.2); l = rg.uniform(3.0, 5.4); e = p + (l * math.cos(h), l * math.sin(h), rg.uniform(1.2, 2.4)); b.tube([tuple(p), tuple((p + e) / 2 + (0, 0, .5)), tuple(e)], [ra[i] * .6, ra[i] * .4, .05], CASCA, max(3, n - 4)); folha(e[0], e[1], max(3.9, e[2] + .5), rg.uniform(1.9, 2.7))
        for t in ((.10, .2, .3, .56, .68, .8, .92, 1.0) if L < 2 else (.2, .7, .95)): x, y = X * t * 1.02, Y * t * 1.02; folha(x + rg.uniform(-1, 1), y + rg.uniform(-1, 1), 4.6 + 1.6 * math.sin(math.pi * min(1, t * 1.05)) + rg.uniform(-.2, .7), rg.uniform(2.2, 3.1) * (1.4 if L == 2 else 1))
    for k in range((46, 24, 10)[L]): a, t = rg.uniform(0, TAU), math.sqrt(rg.uniform(.02, 1)); folha(A * t * math.cos(a), B_ * t * math.sin(a), 5.6 + 1.7 * (1 - t) + rg.uniform(-.3, .7), rg.uniform(2.2, 3.2) * (1.4 if L == 2 else 1))
    for k in range((40, 22, 9)[L]): a = TAU * k / (40, 22, 9)[L]; folha(A * 1.03 * math.cos(a), B_ * 1.03 * math.sin(a), rg.uniform(1.9, 3.6), rg.uniform(1.6, 2.3) * (1.6 if L == 2 else 1)) if abs(math.sin(a) + 1) > .06 else None # the skirt of leaves, open where one goes in
    # the path of planks: in at the front, round the trunk
    MD = [MAD, MAD2, Mat('7a5c3e', .9)]; pas = [(0, -B_ - 2.5), (0, -20), (.5, -15), (0, -9.5)]
    for (x0, y0), (x1, y1) in zip(pas, pas[1:]): l = math.hypot(x1 - x0, y1 - y0); m = int(l / (.26 if L == 0 else 1.2)); an = math.atan2(y1 - y0, x1 - x0); [b.box((x0 + (x1 - x0) * (i + .5) / m, y0 + (y1 - y0) * (i + .5) / m, .10), (l / m * .93, 2.0, .06), MD[i % 3], 0, 1, giro(0, 0, an)) for i in range(m)]
    m = (90, 24, 12)[L]; [b.box((9.2 * math.cos(TAU * i / m), 7.2 * math.sin(TAU * i / m), .10), (1.9, 2 * math.pi * 8.2 / m * .95, .06), MD[i % 3], 0, 1, giro(0, 0, TAU * i / m)) for i in range(m)] if L < 2 else None
    L < 2 and [b.tube([(x, y, 0), (x, y, 1.0)], .05, PAU, 5) for y in np.arange(-B_ - 2, -10, 2.4) for x in (-1.15, 1.15)]; L < 2 and [b.tube([(x, -B_ - 2.2, .95), (x, -10.4, .95)], .03, Mat('b8a070', .9), 4) for x in (-1.15, 1.15)]; F = Face(b, (-3.4, -B_ - 3.0, 0), (1, 0, 0), L); [b.box((x, -B_ - 2.9, 1.9), (.26, .26, 3.8), PAU) for x in (-3.3, 3.3)]; b.box((0, -B_ - 2.9, 3.4), (7.0, .18, 1.0), MAD2); P.sign(F, .1, 2.98, 6.7, 3.82, .02, 'nome'); [P.solid(x, -B_ - 2.9, 0, .3, .3, 4) for x in (-3.3, 3.3)]; [P.light(p, 'ffdca0', 9) for p in ((0, -12, 2.6), (-9, 3, 2.6), (9, 3, 2.6))]
    P.cards = C.baked(); P.olho = [(x, y, 1.7) for x, y in ((0, -17), (-9, 0), (9, 0), (0, 7))]; return P


def caju(L):
    """The fruit that is not a fruit, five metres high, with its nut hanging below."""
    P = Prefab(4.4, 4.4, 6.6, seed=122); b = P.b; n = (24, 14, 8)[L]; b.box((0, 0, .35), (3.8, 3.0, .7), PDR, .05 if L == 0 else 0, 1); P.solid(0, 0, 0, 3.8, 3.0, .7); P.solid(0, 0, .7, 2.6, 2.4, 5); COR = [Mat(c, .28) for c in ('f0b52a', 'ee9a26', 'e67a24', 'da5422', 'cc3a22')]; pr = [(0, 1.9), (.55, 1.92), (.95, 2.15), (1.22, 2.7), (1.30, 3.4), (1.28, 4.2), (1.12, 5.0), (.8, 5.55), (.35, 5.72), (0, 5.62)]; V = np.array([[(r * math.cos(TAU * j / n) + .12 * math.sin(z), r * math.sin(TAU * j / n), z) for j in range(n)] for r, z in pr]); b.grid(V, COR[0], closed_v=True, matfn=lambda i, j: COR[min(4, i // 2)]); b.tube([(.05, 0, 5.6), (.2, .1, 6.3)], .10, CASCA, 7); CAS = Mat('6a6248', .6); m = 13 if L == 0 else 7; b.tube([(1.0 * math.cos(t) - .1, 0, 1.98 + .85 * math.sin(t)) for t in np.linspace(math.radians(170), math.radians(372), m)], [.18 + .30 * math.sin(math.pi * q) ** .6 for q in np.linspace(.04, .96, m)], CAS, 12 if L == 0 else 7); F = Face(b, (-1.9, -1.5, 0), (1, 0, 0), L); P.sign(F, .08, .12, 3.72, .62, .03, 'nome'); P.light((0, -2.6, 1.6), 'ffe0b0', 9); return P


# ------------------------------------------------------------------ dromedaries
def dromedario(L, deita=False):
    """One hump, a curved neck, a look of contempt; a saddle cloth of many colours and a padded seat for two."""
    import sdf as S; e = 2.62; dy = -.40 if deita else 0.; P = Prefab(.46 * e, 1.25 * e, (.94 + dy) * e, seed=123); b = P.b; P.solid(0, .0, 0, .30 * e, .82 * e, (.80 + dy) * e); Q = lambda x, y, z: (x, y + dy, z)
    c0 = np.array(Q(0, .845, .605))
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; corpo = S.union([S.ell(p, Q(0, .625, -.03), (.118, .118, .29)), S.ell(p, Q(0, .630, .17), (.104, .128, .13)), S.ell(p, Q(0, .620, -.26), (.106, .116, .12))], .06); corc = S.ell(p, Q(0, .765, -.035), (.074, .118, .115)); pesc = S.chain(p, [Q(0, .625, .26), Q(0, .535, .385), Q(0, .575, .490), Q(0, .715, .548), Q(0, .825, .575)], [.088, .064, .054, .046, .044], .04)
        cab = S.union([S.ell(p, tuple(c0), (.040, .044, .062)), S.cone(p, tuple(c0 + (0, -.008, .03)), tuple(c0 + (0, -.040, .135)), .036, .028), S.ell(p, tuple(c0 + (0, -.052, .145)), (.029, .024, .026)), S.ell(ax, tuple(c0 + (.022, .026, .020)), (.014, .014, .022))], .025); orel = S.cone(ax, tuple(c0 + (.026, .036, -.030)), tuple(c0 + (.040, .066, -.044)), .012, .005); rabo = S.chain(p, [Q(0, .650, -.350), Q(0, .52, -.392), Q(0, .40, -.390), Q(0, .33, -.385)], [.018, .010, .010, .018], .02)
        d = S.union([S.union([corpo, corc], .055), pesc], .05); d = S.union([d, cab], .03)
        if deita: d = S.union([d, S.ell(ax, (.070, .075, .20), (.036, .050, .115)), S.ell(ax, (.092, .100, -.20), (.044, .072, .135)), S.ell(ax, (.105, .028, -.06), (.026, .026, .10))], .03)
        else: d = S.union([d, S.chain(ax, [(.064, .54, .165), (.062, .30, .172), (.059, .285, .172), (.058, .055, .165), (.058, .018, .182)], [.050, .028, .027, .017, .032], .015), S.chain(ax, [(.072, .56, -.265), (.074, .355, -.215), (.069, .265, -.300), (.064, .055, -.282), (.064, .018, -.262)], [.074, .038, .025, .018, .032], .015)], .03)
        return S.union([d, orel, rabo], .012) + S.noise(p, 34, 3) * .0018
    def look(p, n):
        x, y, z = np.abs(p[:, 0]), p[:, 1] - dy, p[:, 2]; j = S.noise(p, 7, 4); foc = Fe.step(.735, .755, z); olho = np.exp(-((np.hypot(p[:, 1] - c0[1] - .012, z - c0[2] - .022) / .011) ** 2)) * Fe.step(.030, .036, x); casco = Fe.step(.030, .018, p[:, 1]) * (0 if deita else 1); la = Fe.step(.80, .87, y) * Fe.step(.12, .06, np.abs(z + .035)); juba = Fe.step(.02, .012, x) * Fe.step(.30, .40, z) * Fe.step(.2, .7, n[:, 1])
        return Fe.tint('c79f68', (.5 + .5 * j, 'b88c54'), (Fe.step(-.2, -.85, n[:, 1]) * .5, 'dcc096'), (la * .8, '96703e'), (juba * .6, '8a6638'), (foc * .7, '8a6a4a'), (casco, '4a3a2a'), (Fe.step(.42, .36, y) * Fe.step(-.36, -.38, z), '6a4a2a'), (olho, '120c08')), np.full(len(p), .92)
    Fe.fur(P, f, (-.26, -.006, -.50), (.26, .98 + dy, .84), L, look, (9000, 1900, 380)); escala(P, e)
    PN = [Mat(c, .95) for c in ('b8322a', '2f6b8a', 'e0a82a', '2f7a4a')]; zc = (.600 + dy) * e # cloth over the back, open for the hump; seat around it
    for y0, y1 in ((-.215 * e, -.098 * e), (.168 * e, .285 * e)): A_ = np.array([[(.132 * e * math.sin(a), y, zc + .158 * e * math.cos(a)) for a in np.linspace(-1.55, 1.55, 13 if L == 0 else 6)] for y in np.linspace(y0, y1, 5 if L == 0 else 3)]); b.grid(A_, PN[0], flip=True, matfn=lambda i, j: PN[(i + j // 3) % 4])
    for y in (-.165 * e, .225 * e): b.box((0, y, zc + .180 * e), (.58, .40, .14), PN[0], .05 if L == 0 else 0, 2); b.box((0, y + (.22 if y > 0 else -.0) , zc + .235 * e), (.52, .06, .26), PN[1], .02 if L == 0 else 0, 1) if y > 0 else None
    L < 2 and [b.tube([(s * .30, y, zc + .22 * e), (s * .34, y - .02, zc + .10 * e)], .022, MAD, 5) for s in (-1, 1) for y in (-.27 * e, .1 * e)]; L < 2 and b.tube([(.10, -.71 * e, (.79 + dy) * e), (.05, -.60 * e, (.62 + dy) * e), (.0, -.30 * e, (.70 + dy) * e)], .012, PN[2], 4); P.x['air'] = 1; return P


# ------------------------------------------------------------------ salt
def monte_sal(L):
    """A heap of salt as high as a house, whiter than anything around it, with the belt that feeds it."""
    P = Prefab(36, 34, 13.6, seed=124); b, rg = P.b, P.rg; n, m = ((12, 40), (6, 20), (3, 10))[L]; q = rg.uniform(0, 6.28, 5); r = lambda t, a: 16.5 * (1 - t) ** .96 * (1 + .05 * math.sin(3 * a + q[0]) + .03 * math.sin(7 * a + q[1] + 3 * t)); G = np.array([[(r(i / n, TAU * j / m) * math.cos(TAU * j / m), r(i / n, TAU * j / m) * math.sin(TAU * j / m), 11.2 * (i / n) ** 1.02 - .1) for j in range(m)] for i in range(n + 1)]); b.grid(G, SAL[0], closed_v=True, matfn=lambda i, j: SAL[(i * 2 + j) % 3] if L == 0 else SAL[0]); [P.solid(0, 0, z, 2 * s, 2 * s, 1.9) for z, s in ((0, 12.6), (1.9, 10.4), (3.8, 8.0), (5.7, 5.6), (7.6, 3.4))]
    p0, p1 = np.array((17.0, -11, .8)), np.array((.6, -.6, 12.4)); L < 2 and [b.tube([tuple(p0 + (0, s * .5, 0)), tuple(p1 + (0, s * .5, 0))], .10, AMA, 5) for s in (-1, 1)]; b.add([tuple(p0 + (0, -.45, .1)), tuple(p1 + (0, -.45, .1)), tuple(p1 + (0, .45, .1)), tuple(p0 + (0, .45, .1))], [(0, 1, 2, 3), (3, 2, 1, 0)], TUBO); L < 2 and [b.tube([tuple(p0 + (p1 - p0) * t + (0, s * .5, 0)), (*(p0 + (p1 - p0) * t)[:2], 0)], .08, AMA, 5) for t in (.3, .62) for s in (-1, 1)]; L == 0 and [b.box(tuple(p0 + (p1 - p0) * t + (0, 0, .2)), (.5, .6, .2), SAL[k % 3], .06, 1) for k, t in enumerate(np.linspace(.05, .95, 12))]; P.solid(17, -11, 0, 1.6, 1.6, 1.4); return P


def tanque(L):
    """A pan of sea water drying in the sun: low walls of clay, a crust at the edges, rows of little heaps raked together."""
    w, d = 26., 18.; P = Prefab(w, d, .8, seed=125); b, rg = P.b, P.rg; BA = Mat('9a8468', .95); AG = [Mat('cfe0e4', .06), Mat('e6cfd2', .06), Mat('bcd6dc', .06)]; [b.box((0, s * (d / 2 - .5), .12), (w, 1.0, .5), BA, .10 if L == 0 else 0, 1) for s in (-1, 1)]; [b.box((s * (w / 2 - .5), 0, .12), (1.0, d, .5), BA, .10 if L == 0 else 0, 1) for s in (-1, 1)]; b.add([(-w / 2 + .9, -d / 2 + .9, .16), (w / 2 - .9, -d / 2 + .9, .16), (w / 2 - .9, d / 2 - .9, .16), (-w / 2 + .9, d / 2 - .9, .16)], [(0, 1, 2, 3)], AG[0])
    if L < 2: # crust and heaps
        for s in (-1, 1): X = np.linspace(-w / 2 + .9, w / 2 - .9, 22 if L == 0 else 9); V = [(x, s * (d / 2 - .95), .20) for x in X] + [(x, s * (d / 2 - 1.8 - rg.uniform(0, 1.1)), .175) for x in X[::-1]]; m = len(X); [b.add([V[i], V[i + 1], V[2 * m - 2 - i], V[2 * m - 1 - i]], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], SAL[i % 3]) for i in range(m - 1)]
        for i in range(6): [b.revolve([(.9, 0), (.55, .34), (.2, .62), (0, .70)], SAL[(i + j) % 3], 10 if L == 0 else 5, 'z', (-w / 2 + 3.8 + i * 3.7, -3.6 + 3.6 * j + rg.uniform(-.3, .3), .15)) for j in range(3)]
    P.solid(0, 0, -.3, w, d, .46); P.x['air'] = 1; return P


def cata(L):
    """The wind pump of the salt works."""
    P = Prefab(5, 5, 12, seed=126); b = P.b; H = 9.6; pe = lambda s, t, z: (s * (1.5 - 1.2 * z / H), t * (1.5 - 1.2 * z / H), z); [b.tube([pe(s, t, 0), pe(s, t, H)], .08, PAU, 5) for s in (-1, 1) for t in (-1, 1)]; L < 2 and [[b.tube([pe(-1, t, z), pe(1, t, z + 2.2)], .04, PAU, 4), b.tube([pe(t, -1, z), pe(t, 1, z + 2.2)], .04, PAU, 4), b.tube([pe(-1, t, z), pe(1, t, z)], .05, PAU, 4), b.tube([pe(t, -1, z), pe(t, 1, z)], .05, PAU, 4)] for t in (-1, 1) for z in (.3, 2.5, 4.7, 6.9)]; b.tube([(0, .9, H + .2), (0, -.9, H + .2)], .12, FERRO, 6); m = (12, 8, 6)[L]
    for i in range(m): a = TAU * i / m; c, s = math.cos(a), math.sin(a); q = lambda r, o, y: (r * c - o * s, y, H + .2 + r * s + o * c); b.add([q(.5, -.10, -.86), q(2.1, -.32, -.80), q(2.1, .32, -.96), q(.5, .10, -.92)], [(0, 1, 2, 3), (3, 2, 1, 0)], BR if i % 2 else Mat('cfd4d6', .5, .3))
    b.add([(0, .9, H + .2), (0, 2.6, H + .9), (0, 2.6, H - .5)], [(0, 1, 2), (2, 1, 0)], VM); P.solid(0, 0, 0, 2.6, 2.6, 3); return P


# ------------------------------------------------------------------ the rocket range
def foguete(L):
    """A sounding rocket of two stages, thirteen metres, white with a green and a yellow band. Its foot at z 0."""
    P = Prefab(2.2, 2.2, 13.2, seed=127); b = P.b; n = (22, 12, 7)[L]; b.revolve([(0, .5), (.28, 0), (.36, .05), (.30, .5), (.46, .52), (.46, 5.4), (.40, 5.7), (.40, 10.2), (.36, 10.8), (.26, 11.7), (.13, 12.6), (0, 13.1)], BR, n, 'z'); [b.revolve([(r, z), (r, z + h)], m, n, 'z') for r, z, h, m in ((.465, 1.6, .5, VDE), (.465, 2.15, .3, AMA), (.405, 6.2, .4, Mat('1f4f9a', .5)), (.405, 9.6, .5, VM), (.465, 5.0, .3, TUBO))]
    for k in range(4): a = TAU * k / 4 + .785; c, s = math.cos(a), math.sin(a); [b.add([(r * c, r * s, z) for r, z in pf], [(0, 1, 2, 3), (3, 2, 1, 0)], m) for pf, m in (([(.44, .5), (1.05, .15), (1.05, .8), (.44, 1.9)], VM), ([(.40, 5.75), (.82, 5.6), (.82, 6.0), (.40, 6.6)], BR))]
    L < 2 and [text(b, c, .36, Mat('1f4f9a', .5), M4(np.c_[[1, 0, 0], [0, 0, 1], [0, -1, 0]], (0, -.475, 4.55 - .40 * i))) for i, c in enumerate('BRASIL')]; P.x['air'] = 1; return P


def rampa(L):
    """The rail on its concrete pad: a mast of girders with platforms, the arm that holds the rocket, the pit for the fire, lightning masts."""
    P = Prefab(22, 22, 21, seed=128); b = P.b; b.box((0, 0, .15), (20, 20, .7), CO, .04 if L == 0 else 0, 1); P.solid(0, 0, -.5, 20, 20, 1.0); b.box((0, 0, .53), (4.2, 4.2, .06), Mat('3a3836', .95)); L < 2 and [b.box((s * 9.6, 0, .54), (.5, 19.4, .04), AMA) for s in (-1, 1)]; L < 2 and [b.box((0, s * 9.6, .54), (19.4, .5, .04), AMA) for s in (-1, 1)]; X, Y, H = 2.6, 1.3, 16.5
    [b.tube([(X + s * .9, t * Y, .5), (X + s * .9, t * Y, H)], .11, VM, 6 if L == 0 else 4) for s in (-1, 1) for t in (-1, 1)]; hs = np.arange(.5, H + .1, 2.0)
    for i, z in enumerate(hs): c = VM if i % 2 else BR; [b.tube([(X + s * .9, -Y, z), (X + s * .9, Y, z)], .06, c, 4) for s in (-1, 1)]; [b.tube([(X - .9, t * Y, z), (X + .9, t * Y, z)], .06, c, 4) for t in (-1, 1)]; z + 2 <= H + .1 and L < 2 and [b.tube([(X - .9, t * Y, z), (X + .9, t * Y, z + 2)], .045, c, 4) for t in (-1, 1)]; z + 2 <= H + .1 and L == 0 and [b.tube([(X + s * .9, -Y, z), (X + s * .9, Y, z + 2)], .045, c, 4) for s in (-1, 1)]
    for z in (4.5, 8.5, 12.5): b.box((X, 0, z), (2.4, 3.2, .10), ACO); L < 2 and [b.tube([(X + s * 1.2, -1.6, z + 1), (X + s * 1.2, 1.6, z + 1)], .03, AMA, 4) for s in (-1, 1)]; b.box((1.15, 0, z + .2), (1.3, .30, .24), ACO); L < 2 and b.revolve([(.52, 0), (.62, 0), (.62, .2), (.52, .2)], ACO, 14 if L == 0 else 8, 'z', (0, 0, z + .1))
    P.solid(X, 0, .5, 2.2, 3.0, H); [b.tube([(s * 9.2, t * 9.2, .5), (s * 9.2, t * 9.2, 20)], [.16, .06], ACO, 6 if L == 0 else 4) for s, t in ((-1, -1), (1, 1))]; [P.solid(s * 9.2, t * 9.2, 0, .5, .5, 12) for s, t in ((-1, -1), (1, 1))]; L < 2 and [(b.box((s * 7.5, t * 7.5, 1.9), (.9, .5, .7), TUBO), b.tube([(s * 7.5, t * 7.5, .5), (s * 7.5, t * 7.5, 1.6)], .08, TUBO, 5)) for s, t in ((-1, 1), (1, -1))]; [P.light((s * 6.5, t * 6.5, 2.6), 'eef4ff', 18) for s, t in ((-1, 1), (1, -1))]; P.light((0, -1.4, 6), 'eef4ff', 14); return P


def controle(L):
    """The block-house of the range with its windows towards the pad, a dish of nine metres on the roof, the name in tall letters."""
    w, d, h = 24., 11., 4.6; P = Prefab(w + 1, d + 6, 17, seed=129); b, rg = P.b, P.rg; Fs = faces(b, w, d)
    for k, F in enumerate(Fs): l = F.L; ja = [(1.0, 1.3, l - 5.0, 3.0)] if k == 0 else [(l * (i + .5) / 3 - 1, 1.4, l * (i + .5) / 3 + 1, 2.8) for i in range(3)]; po = (l - 3.6, 0, l - 1.8, 2.5) if k == 0 else None; F.wall(0, 0, l, h, [(*q, 0) for q in ja] + ([(*po, 0)] if po else []), BR, L, .35); [F.glaze(*q, rg, L, .22, 7 if k == 0 else 2, 1, TUBO, .08, 0, arch.GL, CO) for q in ja]; po and F.glaze(*po, rg, L, .22, 2, 1, TUBO, .09, 0, arch.GL, CO, ty='loja'); F.box(0, h - .5, l, h + .3, 0, .20, Mat('1f4f9a', .5)); F.box(0, 0, l, .4, 0, .06, CO2) if k else [F.box(a, 0, c, .4, 0, .06, CO2) for a, c in ((0, po[0]), (po[2], l))]
    b.box((0, 0, h - .05), (w - .3, d - .3, .2), CO2); P.solid(0, 0, 0, w, d, h + .3); F = Face(b, (-w / 2, -d / 2 - .1, 0), (1, 0, 0), L); b.box((-2.5, -d / 2 + .1, h + 1.25), (17, .24, 1.8), Mat('1f4f9a', .5)); P.sign(F, 1.2, h + .45, 17.8, h + 2.05, -.16, 'nome')
    c = np.array((7.2, 1.0, h + 4.4)); b.revolve([(1.5, 0), (1.3, 1.2), (.7, 2.4), (.6, 3.6)], BR, 14 if L == 0 else 8, 'z', (c[0], c[1], h)); M_ = giro(.95, 0, .5); m, k = ((28, 7), (16, 4), (9, 2))[L]; G = np.array([[tuple(c + M_ @ np.array((r * math.cos(TAU * j / m), r * math.sin(TAU * j / m), .085 * r * r))) for j in range(m)] for r in np.linspace(.05, 4.5, k + 1)]); b.grid(G, BR, closed_v=True, flip=True); b.grid(G, Mat('cfd4d6', .6), closed_v=True); L < 2 and [b.tube([tuple(c + M_ @ np.array((4.3 * math.cos(a), 4.3 * math.sin(a), 1.6))), tuple(c + M_ @ np.array((0, 0, 3.3)))], .05, ACO, 4) for a in (0, 2.09, 4.19)]; b.sphere(tuple(c + M_ @ np.array((0, 0, 3.3))), (.3, .3, .3), VM, 5, 8); P.solid(7.2, 1, h, 3, 3, 6); L < 2 and [(b.tube([(x, 3.6, h), (x, 3.6, h + 7)], .05, ACO, 4), b.box((x, 3.6, h + 5), (1.2, .04, .04), ACO)) for x in (-9, -6)]; [P.light((x, -d / 2 - 1.6, 3.2), 'eef4ff', 9) for x in (-6, 8)]; return P


def torre_corda(L):
    """The scaffold on top of the dune from which one sits down on a strap and lets go."""
    P = Prefab(5, 5, 7.4, seed=130); b = P.b; EU = Mat('8a6a48', .88); [b.tube([(s * 1.7, t * 1.7, -1.4), (s * 1.4, t * 1.4, 6.2)], .13, EU, 7 if L == 0 else 4) for s in (-1, 1) for t in (-1, 1)]; [P.solid(s * 1.55, t * 1.55, 0, .3, .3, 6.2) for s in (-1, 1) for t in (-1, 1)]; [b.box((-1.5 + .43 * i, 0, 2.9), (.38, 3.4, .07), MAD2) for i in range(8)]; P.solid(0, 0, 2.8, 3.4, 3.4, .14); L < 2 and [[b.tube([(-1.5, t * 1.5, z), (1.5, t * 1.5, z + 1.6)], .06, EU, 5) for t in (-1, 1)] for z in (.3, 4.2)]; [b.tube([(-1.5, t * 1.45, 6.0), (1.5, t * 1.45, 6.0)], .10, EU, 6) for t in (-1, 1)]; b.tube([(0, -1.5, 6.0), (0, 1.5, 6.0)], .10, EU, 6); L < 2 and [b.tube([(s * 1.45, 1.45, 3.9), (s * 1.45, -1.3, 3.9)], .05, EU, 5) for s in (-1, 1)]
    for q in range(12): b.box((0, 1.8 + .24 * (11 - q), .24 * q + .1), (1.3, .26, .10), MAD); P.solid(0, 1.8 + .24 * (11 - q), 0, 1.3, .26, .24 * (q + 1))
    T_ = [(-2.2, -2.2, 6.2), (2.2, -2.2, 6.2), (2.2, 2.2, 6.2), (-2.2, 2.2, 6.2)]; [b.add([T_[i], T_[(i + 1) % 4], (0, 0, 7.4)], [(0, 1, 2), (2, 1, 0)], (VM, AMA)[i % 2]) for i in range(4)]; return P


def prancha(L):
    P = Prefab(.4, 1.1, .12, seed=131); b = P.b; pf = [(-.17, -.42), (.17, -.42), (.17, .40), (.12, .5), (-.12, .5), (-.17, .40)]; b.add([(x, y, .05) for x, y in pf], [tuple(range(6))], MAD2); b.add([(x, y, .02) for x, y in pf], [tuple(range(6))[::-1]], MAD); b.add([(-.17, -.42, .05), (.17, -.42, .05), (.15, -.56, .13), (-.15, -.56, .13)], [(3, 2, 1, 0), (0, 1, 2, 3)], VM); P.x['air'] = 1; return P


def placa_rn(L):
    P = Prefab(9.4, 2, 5.4, seed=132); b = P.b; e = .08 if L == 0 else 0; [b.box((x, 0, h / 2), (1.3, 1.1, h), PDR, e, 1) for x, h in ((-3.9, 3.4), (3.9, 3.4))]; b.box((0, 0, 2.6), (6.9, .42, 2.2), CAL, .05 if L == 0 else 0, 1); F = Face(b, (-3.45, -.21, 0), (1, 0, 0), L); P.sign(F, .25, 1.7, 6.65, 3.5, .04, 'nome'); [b.revolve([(.0, 3.4), (.34, 3.5), (.42, 3.9), (.36, 4.4), (.14, 4.62), (0, 4.6)], LAR, 12 if L == 0 else 6, 'z', (x, 0, 0)) for x in (-3.9, 3.9)]; [b.sphere((x + .1, 0, 4.72), (.20, .11, .14), Mat('6a6248', .6), 5, 8) for x in (-3.9, 3.9)]; [P.solid(x, 0, 0, 1.3, 1.1, 3.6) for x in (-3.9, 3.9)]; P.solid(0, 0, 1.4, 6.9, .42, 2.3); P.light((0, -1.6, 3.2), 'ffe2b0', 7); return P


REG = dict(fort_e=forte, caju_g=cajueiro, caju_e=caju, drom_a=dromedario, drom_b=lambda L: dromedario(L, True), sal_m=monte_sal, salin_q=tanque, cata_s=cata, fogu_r=foguete, rampa_f=rampa, contr_b=controle, torre_z=torre_corda, pranch_e=prancha, placa_rn=placa_rn)
if __name__ == '__main__': arch.run(REG, ('caju_g',))
