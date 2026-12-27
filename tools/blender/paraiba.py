"""Ponta do Seixo: the three-sided lighthouse where the sun of a continent comes up, a hotel like a ring laid on the beach, the square of the largest São João in the world with its pyramid, its bonfire and its flags, boulders like helmets on a floor of granite, a river stone covered with signs nobody can read, two dinosaurs and the tracks they left, a goat with a crown and the letters of a dream factory in the backlands."""
import math
from comum import *
import arch, feira as Fe
from flora import Cards
from carkit import M4
from props import text
from neblina import MAD, MAD2, PED, PED2, OURO, hexc
from pantanal import escala
from lencois import giro, PRETO

TAU = 2 * math.pi; BR = Mat('f4f3ee', .55); CO = Mat('b9b6af', .9); CO2 = Mat('8d8a84', .92); GRA = [Mat(c, .92) for c in ('9a938a', '8b847c', 'a89f94', '7f7871')]; ACO = Mat('9aa2a6', .4, .7); TUBO = Mat('2c3034', .5, .4); LAMP_ = Mat('fff0c8', .2, 0, 'lamp'); VM = Mat('c8322b', .5); PALHA = [Mat(c, .97) for c in ('a8915a', '98824e', 'b8a268')]; PAU = Mat('6a4a2e', .85); GX = Mat('3b5964', .05, 0, 'glass'); VID = Mat('2f4c57', .07, .3); FESTA = [Mat(c, .85) for c in ('d9362a', 'f2c01c', '2f7fd0', '2f9a4a', 'e8408a', 'f0762a', 'f4f3ee')]; GRAMA = Mat('5f7a34', .95)


def farol(L):
    """The lighthouse on the easternmost cliff: a mast of three edges out of which three blades open like the leaves of a sisal plant."""
    P = Prefab(13, 13, 24, seed=140); b = P.b; T3 = [TAU * k / 3 + math.pi / 2 for k in range(3)]; b.revolve([(6.2, 0), (6.2, .5), (5.2, .52), (5.2, .9), (0, .9)], CO, (24, 14, 8)[L], 'z'); P.solid(0, 0, 0, 9.4, 9.4, .9)
    tri = lambda r, z, g=0.: [(r * math.cos(a + g), r * math.sin(a + g), z) for a in T3]
    G = np.array([tri(r, z) for r, z in ((2.1, .9), (1.5, 8), (1.15, 15), (1.05, 19.4))]); b.grid(G, BR, closed_v=True); b.add([tuple(v) for v in G[-1]], [(0, 1, 2)], BR)
    for a in T3: # a blade: a thin vane that swings out from the shaft and ends in a point
        c, s = math.cos(a), math.sin(a); n = (13, 7, 4)[L]; q = lambda r, z, t: (r * c - t * s, r * s + t * c, z); E = []; I = []
        for i in range(n): t = i / (n - 1); z = 3.0 + 13.6 * t; r0 = 1.0; r1 = 1.6 + 4.9 * math.sin(math.pi * min(1, t * 1.06)) ** .9 * (1 - .10 * t); w = .32 * (1 - t) + .10; E.append([q(r0, z, -w), q(r1, z + .8 * math.sin(math.pi * t), -.05)]); I.append([q(r0, z, w), q(r1, z + .8 * math.sin(math.pi * t), .05)])
        b.grid(np.array(E), BR); b.grid(np.array(I), BR, flip=True); b.grid(np.array([[E[i][1], I[i][1]] for i in range(n)]), BR); b.grid(np.array([[E[i][1], I[i][1]] for i in range(n)]), BR, flip=True)
    b.box((0, 0, 19.6), (3.0, 3.0, .3), BR, .05 if L == 0 else 0, 1); b.revolve([(.95, 0), (.95, 1.9), (0, 1.9)], GX, (12, 8, 5)[L], 'z', (0, 0, 19.75)); b.sphere((0, 0, 20.6), (.4, .4, .6), LAMP_, 5, 8); b.revolve([(1.15, 0), (.8, .5), (0, 1.0)], VM, (12, 8, 5)[L], 'z', (0, 0, 21.65)); L < 2 and [b.tube([(1.4 * math.cos(a), 1.4 * math.sin(a), 19.75), (1.4 * math.cos(a), 1.4 * math.sin(a), 20.6)], .03, ACO, 4) for a in np.arange(9) * TAU / 9]; P.solid(0, 0, .9, 2.8, 2.8, 20); F = Face(b, (-2.0, -5.25, 0), (1, 0, 0), L); b.box((0, -5.5, 1.3), (4.2, .3, 1.5), CO2, .03 if L == 0 else 0, 1); P.sign(Face(b, (-2.0, -5.65, 0), (1, 0, 0), L), .08, .66, 3.92, 1.94, .02, 'nome'); P.solid(0, -5.5, 0, 4.2, .4, 2.1); P.light((0, 0, 20.6), 'fff4d0', 60); P.light((0, -7, 2), 'ffe8c0', 9); return P


def hotel(L):
    """A ring of rooms half sunk into the beach, a bank of grass and stone round it, a garden with palms and pools in the middle that belongs to everybody who finds the way in."""
    Ro, Ri, h = 46., 31., 8.0; P = Prefab(2 * Ro + 14, 2 * Ro + 14, 11, seed=141); b, rg = P.b, P.rg; n = (60, 36, 20)[L]; gate = lambda a: abs((a - 1.5 * math.pi + math.pi) % TAU - math.pi) < .115
    A_ = [TAU * i / n + TAU / n / 2 - math.pi / 2 for i in range(n + 1)]; q = lambda r, a, z: (r * math.cos(a), r * math.sin(a), z)
    for i in range(n):
        a0, a1 = A_[i], A_[i + 1]; am = (a0 + a1) / 2; g = gate(am)
        b.add([q(Ro + 6.5, a0, -1.0), q(Ro + 6.5, a1, -1.0), q(Ro + .2, a1, 3.0), q(Ro + .2, a0, 3.0)], [(0, 1, 2, 3)], GRAMA) if not g else None # the bank
        for r, fl in ((Ro, False), (Ri, True)): # the two fronts: slab edges, windows drawn back between the walls of the balconies
            f = (0, 1, 2, 3) if not fl else (3, 2, 1, 0); s_ = -1 if not fl else 1
            for z0, z1 in ((0 if fl else 2.2, 4.0), (4.0, 8.0)):
                if g and z0 < 4: continue
                b.add([q(r + s_ * 1.3, a0, z0), q(r + s_ * 1.3, a1, z0), q(r + s_ * 1.3, a1, z1), q(r + s_ * 1.3, a0, z1)], [f], VID if L < 2 or i % 2 else BR); b.add([q(r, a0, z1 - .5), q(r, a1, z1 - .5), q(r, a1, z1 + .55), q(r, a0, z1 + .55)], [f], BR); r_ = r + s_ * .14; b.add([q(r_, a0, z1 - .5), q(r_, a1, z1 - .5), q(r_, a1, z1 + .55), q(r_, a0, z1 + .55)], [f[::-1]], BR); b.add([q(r, a0, z1 + .55), q(r, a1, z1 + .55), q(r_, a1, z1 + .55), q(r_, a0, z1 + .55)], [f[::-1] if not fl else f, f if not fl else f[::-1]], BR); b.add([q(r, a0, z1 - .5), q(r, a1, z1 - .5), q(r + s_ * 1.3, a1, z1 - .5), q(r + s_ * 1.3, a0, z1 - .5)], [(3, 2, 1, 0) if not fl else (0, 1, 2, 3)], BR); b.add([q(r, a0, z0 + .02), q(r, a1, z0 + .02), q(r + s_ * 1.3, a1, z0 + .02), q(r + s_ * 1.3, a0, z0 + .02)], [(0, 1, 2, 3) if not fl else (3, 2, 1, 0)], CO)
                if L < 2: c, s = math.cos(a0), math.sin(a0); b.box((c * (r + s_ * .65), s * (r + s_ * .65), (z0 + z1) / 2), (1.3, .22, z1 - z0), BR, 0, 1, giro(0, 0, a0)); L == 0 and (i % 2 == 0) and [b.box((c1 * (r + s_ * .06), s1 * (r + s_ * .06), z0 + .95), (.05, .05, .8), ACO, 0, 1, giro(0, 0, a1_)) for a1_ in np.linspace(a0, a1, 4) for c1, s1 in ((math.cos(a1_), math.sin(a1_)),)] if z0 > 3 else None
                if g: b.add([q(r, a0, 3.9), q(r, a1, 3.9), q(r, a1, 4.6), q(r, a0, 4.6)], [f], BR)
        b.add([q(Ri, a0, h + .3), q(Ro, a0, h + .3), q(Ro, a1, h + .3), q(Ri, a1, h + .3)], [(0, 1, 2, 3)], CO2)
        if g: b.add([q(Ri, a0, 3.9), q(Ro, a0, 3.9), q(Ro, a1, 3.9), q(Ri, a1, 3.9)], [(3, 2, 1, 0)], BR); b.add([q(Ri - .5, a0, .06), q(Ro + 7, a0, .06), q(Ro + 7, a1, .06), q(Ri - .5, a1, .06)], [(0, 1, 2, 3)], CO)
        m = am; r = (Ro + Ri) / 2; w = 2 * Ro * math.sin(TAU / n / 2) + .3; P.solid(r * math.cos(m), r * math.sin(m), 4.0 if g else -1, Ro - Ri - 1.6, w, h + .6 - (4.0 if g else -1), m); not g and P.solid((Ro + 2.6) * math.cos(m), (Ro + 2.6) * math.sin(m), -1, 5.2, w * 1.1, 2.6, m)
    ends = [i for i in range(n) if gate((A_[i] + A_[i + 1]) / 2) != gate((A_[(i + 1) % n] + A_[(i + 1) % n + 1]) / 2 if (i + 1) % n + 1 <= n else 0)] # the walls of the passage
    for i in ends: a = A_[i + 1]; g0 = gate((A_[i] + A_[i + 1]) / 2); V = [q(Ri, a, -.5), q(Ro + 6.5, a, -1.0), q(Ro + .2, a, 3.0), q(Ro + .2, a, 4.0), q(Ri, a, 4.0)]; b.add(V, [(0, 1, 2, 3, 4) if g0 else (4, 3, 2, 1, 0)], BR)
    # the garden
    ag = Mat('3fb0c8', .06); [(b.revolve([(r + .5, 0), (r + .5, .22), (r, .24), (r, .10)], CO, (26, 14, 8)[L], 'z', (x, y, .02)), b.revolve([(r, .14), (0, .16)], ag, (26, 14, 8)[L], 'z', (x, y, .02)), P.solid(x, y, 0, 1.4 * r, 1.4 * r, .22)) for x, y, r in ((-9, 7, 7.5), (8, 9, 5.0))]; b.revolve([(29.6, .02), (0, .03)], Mat('6f8a40', .95), (36, 20, 10)[L], 'z'); m = (24, 10, 0)[L]; [b.box((0, -30 + 1.25 * i, .06), (3.0, 1.1, .05), CO) for i in range(m)]; F = Face(b, (-7.5, -Ro - .1, 0), (1, 0, 0), L); b.box((0, -Ro + .2, h + 1.4), (15.4, .3, 1.9), Mat('1f6f8f', .5)); P.sign(Face(b, (-7.5, -Ro + .03, 0), (1, 0, 0), L), .2, h + .6, 14.8, h + 2.2, .02, 'nome')
    [P.light((x, y, 3.2), 'ffe2b0', 14) for x, y in ((0, -50, ), (0, -20), (-14, 14), (14, 14))]; P.olho = [(x, y, 1.7) for x, y in ((0, -38), (0, -20), (12, -6), (-18, -8))]; P.x['entra'] = 1; return P


# ------------------------------------------------------------------ the feast of June
def bandeiras(b, p, q, L, k=0, flecha=.8, passo=.42):
    """A string of paper flags from p to q."""
    p, q = np.array(p, float), np.array(q, float); l = np.linalg.norm(q - p); m = max(2, int(l / (passo if L == 0 else passo * 2.6))); u = (q - p) / l; f = lambda t: p + (q - p) * t - (0, 0, flecha * 4 * t * (1 - t)); L < 2 and b.tube([tuple(f(t)) for t in np.linspace(0, 1, 9)], .012, Mat('d8d0c0', .9), 3, caps=False)
    for i in range(m): a = f((i + .5) / m); w, h = (.17, .36) if L == 0 else (.42, .40); u2 = np.array((u[0], u[1], 0)) / max(1e-6, math.hypot(u[0], u[1])); V = [tuple(a - u2 * w), tuple(a + u2 * w), tuple(a + u2 * w - (0, 0, h)), tuple(a - (0, 0, h * .62)), tuple(a - u2 * w - (0, 0, h))]; b.add(V, [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], FESTA[(i + k) % 7])


def piramide(L):
    """The pyramid of the feast: four slopes on tall pillars over a floor for a thousand couples, strings of flags, a stage at the back, paper balloons."""
    w, h, H = 40., 6.2, 17.; P = Prefab(w + 6, w + 6, H + 2, seed=142); b, rg = P.b, P.rg; e = w / 2; b.box((0, 0, .02), (w + 3, w + 3, .32), CO); P.solid(0, 0, -.5, w + 3, w + 3, .68); T_ = [(-e - 2, -e - 2, h), (e + 2, -e - 2, h), (e + 2, e + 2, h), (-e - 2, e + 2, h)]; top = (0, 0, H); COR = [Mat(c, .7) for c in ('f4f3ee', 'e9e5da')]
    for i in range(4): # ribbed slopes, white above and below
        A, B_ = np.array(T_[i]), np.array(T_[(i + 1) % 4]); m = (14, 6, 1)[L]; [b.add([tuple(A + (B_ - A) * j / m), tuple(A + (B_ - A) * (j + 1) / m), top], [(0, 1, 2)], COR[j % 2]) for j in range(m)]; b.add([tuple(A - (0, 0, .3)), tuple(B_ - (0, 0, .3)), (0, 0, H - .5)], [(2, 1, 0)], COR[1]); b.add([tuple(A - (0, 0, .5)), tuple(B_ - (0, 0, .5)), tuple(B_ + (0, 0, .1)), tuple(A + (0, 0, .1))], [(0, 1, 2, 3)], FESTA[i]); L < 2 and b.tube([tuple(A), top], .22, FESTA[1], 5); L < 2 and [b.tube([tuple(A * (1 - t) + np.array(top) * t - (0, 0, .4)), tuple(B_ * (1 - t) + np.array(top) * t - (0, 0, .4))], .10, ACO, 4) for t in (.25, .5, .75)]
    for x in (-e, -e / 3, e / 3, e):
        for y in (-e, -e / 3, e / 3, e):
            if max(abs(x), abs(y)) < e - .1: continue
            b.box((x, y, h / 2 + .1), (.6, .6, h), CO, .04 if L == 0 else 0, 1); P.solid(x, y, 0, .7, .7, h); L < 2 and b.box((x, y, 1.6), (.66, .66, 1.1), FESTA[int(abs(x * 3 + y)) % 6])
    k = 0
    for x in (-15, -7.5, 0, 7.5, 15): bandeiras(b, (x, -e + .6, h - .2), (x * .5, e - 5, h + 1.8), L, k, 1.0); k += 2
    for y in (-14, -6, 2, 10): bandeiras(b, (-e + .6, y, h - .1), (e - .6, y, h - .1), L, k, 1.3); k += 3
    b.box((0, e - 4, .75), (18, 7.4, 1.2), MAD, .03 if L == 0 else 0, 1); P.solid(0, e - 4, 0, 18, 7.4, 1.35); b.add([(-9.6, e - .5, 1.3), (9.6, e - .5, 1.3), (9.6, e - .5, 5.6), (-9.6, e - .5, 5.6)], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat('2a2f6a', .9)); F = Face(b, (-9, e - .6, 0), (1, 0, 0), L); P.sign(F, .6, 3.2, 17.4, 5.2, .04, 'nome'); P.solid(0, e - .5, 0, 19, .4, 5.6); L < 2 and [(b.box((s * 8, e - 5.4, 2.6), (1.3, 1.1, 2.6), PRETO), P.solid(s * 8, e - 5.4, 1.3, 1.3, 1.1, 2.6)) for s in (-1, 1)]; [P.solid(-7 + .0, e - 8.0 - .32 * i, 0, 2.2, .32, 1.35 - .22 * (i + 1)) for i in range(5)]; [b.box((-7, e - 8.0 - .32 * i, (1.35 - .22 * (i + 1)) / 2), (2.2, .32, 1.35 - .22 * (i + 1)), MAD2) for i in range(5)]
    for i, (x, y, z) in enumerate(((-9, -4, 8.0), (9, -4, 8.0), (0, -10, 7.6), (-5, 6, 9.6), (6, 5, 9.4))): r = 1.05; n = (12, 8, 6)[L]; b.revolve([(0, 1.5), (.35, 1.4), (r, .35), (r * .92, -.25), (.32, -1.15), (.26, -1.15)], FESTA[i], n, 'z', (x, y, z)); L < 2 and b.revolve([(r * 1.01, .36), (r * .99, .10)], FESTA[(i + 1) % 6], n, 'z', (x, y, z)); L < 2 and b.tube([(x, y, z + 1.4), (x, y, H - 1.2 - (abs(x) + abs(y)) * .45)], .012, TUBO, 3)
    [P.light((x, y, 5.6), ('ffd9a0', 'ffb8a0', 'ffe8b0')[i % 3], 17) for i, (x, y) in enumerate(((-10, -10), (10, -10), (-10, 6), (10, 6), (0, -2)))]; P.light((0, e - 8, 5), 'ffffff', 14); P.olho = [(x, y, 1.8) for x in (-12, 0, 12) for y in (-14, -4, 6)]; P.x['entra'] = 1; return P


def fogueira_sj(L):
    """The bonfire of Saint John: logs crossed in a tower, corn roasting at its foot, flames taller than a man."""
    P = Prefab(5.4, 5.4, 7.4, seed=143); b, rg = P.b, P.rg; b.revolve([(2.6, 0), (2.1, .10), (0, .14)], Mat('2a2624', .98), (18, 10, 6)[L], 'z'); LE = [Mat(c, .92) for c in ('6a4628', '7c5432', '54361e')]
    for k in range((14, 14, 7)[L]): z = .22 + (.30 if L < 2 else .60) * k; s = 1.55 * (1 - .035 * k); [b.tube([(-s if k % 2 else x * s * .82, x * s * .82 if k % 2 else -s, z), (s if k % 2 else x * s * .82, x * s * .82 if k % 2 else s, z)], .15 if L < 2 else .26, LE[(k + i) % 3], (7, 5, 4)[L]) for i, x in enumerate((-1, 0, 1) if L == 0 else (-1, 1))]
    FO = [Mat(c, .3, 0, 'lamp') for c in ('ffb040', 'ff8426', 'ffd070', 'ff6a1c')]
    for k in range((34, 16, 6)[L]): a = rg.uniform(0, TAU); r_ = 1.35 * math.sqrt(rg.uniform(0, 1)); z = rg.uniform(.2, 4.2); s = rg.uniform(.8, 1.7) * (1.2 - r_ * .3); x, y = r_ * math.cos(a), r_ * math.sin(a); t = rg.uniform(-.25, .25, 2); b.revolve([(0, 0), (.20 * s, .2 * s), (.24 * s, .5 * s), (.12 * s, 1.1 * s), (0, 1.7 * s)], FO[k % 4], (6, 5, 4)[L], 'z', (x + t[0], y + t[1], z))
    b.sphere((0, 0, .3), (1.5, 1.5, .25), FO[3], 5, 12); L == 0 and [b.tube([(2.3 * math.cos(a), 2.3 * math.sin(a), .35), (1.9 * math.cos(a), 1.9 * math.sin(a), .5)], .045, Mat('e8c040', .6), 6) for a in np.arange(9) * TAU / 9]; P.solid(0, 0, 0, 3.6, 3.6, 4.2); P.light((0, 0, 3.0), 'ff9a4a', 30); P.light((0, 0, 5.6), 'ffb060', 18); return P


def mastro_sj(L):
    """A mast of the feast with eight strings of flags running out to little posts."""
    P = Prefab(30, 30, 10, seed=144); b = P.b; b.tube([(0, 0, 0), (0, 0, 9)], [.16, .10], MAD2, 7 if L == 0 else 4); b.add([(0, 0, 9), (1.2, 0, 8.9), (1.2, 0, 7.9), (0, 0, 8.0)], [(0, 1, 2, 3), (3, 2, 1, 0)], FESTA[2]); P.solid(0, 0, 0, .4, .4, 9)
    for i in range(8): a = TAU * i / 8 + .39; x, y = 14 * math.cos(a), 14 * math.sin(a); b.tube([(x, y, 0), (x, y, 4.0)], .07, MAD2, 5 if L == 0 else 3); P.solid(x, y, 0, .2, .2, 4); bandeiras(b, (0, 0, 7.8), (x, y, 3.9), L, i * 2, 1.0)
    P.x['air'] = 0; P.x.pop('air'); return P


# ------------------------------------------------------------------ the dry country
def bloco(b, rg, L, x, y, z, a, c, h, k, seedq):
    """A boulder that the weather has rounded: an egg with a flat foot and a weathered hollow."""
    n, m = ((16, 26), (9, 14), (5, 8))[L]; q = seedq; f = lambda v, t: 1 + .07 * math.sin(2 * t + q[0]) + .05 * math.sin(3 * t + q[1] + 2 * v) + .035 * math.sin(5 * t + q[2] + 4 * v); G = []
    for i in range(n + 1): v = -1.18 + (1.5708 + 1.18) * i / n; G.append([(x + a * math.cos(v) ** .82 * f(v, TAU * j / m) * math.cos(TAU * j / m), y + c * math.cos(v) ** .82 * f(v, TAU * j / m) * math.sin(TAU * j / m), z + h * .5 * (1 + math.sin(v) / math.sin(1.5708)) - .10 * h * (1 - math.sin(v)) * 0) for j in range(m)])
    b.grid(np.array(G), GRA[k % 4], closed_v=True, matfn=lambda i, j: GRA[(k + (1 if i > n * .62 else 0)) % 4])


def matacao(L, k):
    a, c, h = ((3.4, 2.9, 4.8), (5.2, 4.2, 6.8), (2.1, 1.9, 2.6))[k]; P = Prefab(2.3 * a, 2.3 * c, h, seed=145 + k); bloco(P.b, P.rg, L, 0, 0, -.15 * h, a, c, h * 1.12, k, P.rg.uniform(0, 6.28, 4)); P.solid(0, 0, 0, 1.45 * a, 1.45 * c, h * .92); P.solid(0, 0, h * .15, 1.8 * a, 1.1 * c, h * .55); P.solid(0, 0, h * .15, 1.1 * a, 1.8 * c, h * .55); return P


def capacete(L):
    """The helmet: a boulder hollowed out from below, under which a hermit once lived."""
    P = Prefab(12, 10, 6.6, seed=149); b, rg = P.b, P.rg; n, m = ((18, 40), (9, 20), (5, 12))[L]; R = lambda t: (5.2 * math.cos(t) * (1 + .05 * math.sin(2 * t + 1)), 4.4 * math.sin(t) * (1 + .05 * math.sin(3 * t)))
    def g(i, t, k): # outer shell, then the hollow inside, open to the front
        v = i / n; x, y = R(t); beira = 1.0 + 1.9 * max(0, math.cos(t + math.pi / 2)) ** 2.2; z0 = beira if k else beira; h = 5.9 if not k else 4.6; s = 1.0 if not k else .82; e = math.cos(v * 1.5708) ** (.62 if not k else .7); return (x * s * e, y * s * e + (.15 if k else 0), z0 - .9 + (h - z0 + .9) * math.sin(v * 1.5708) ** 1.05)
    O = np.array([[g(i, TAU * j / m, 0) for j in range(m)] for i in range(n + 1)]); I = np.array([[g(i, TAU * j / m, 1) for j in range(m)] for i in range(n + 1)]); b.grid(O, GRA[0], closed_v=True, matfn=lambda i, j: GRA[(i > n * .55) * 2]); b.grid(I, GRA[1], closed_v=True, flip=True); b.grid(np.array([O[0], I[0]]), GRA[1], closed_v=True, flip=True); [P.solid(4.4 * math.cos(a), 3.7 * math.sin(a), 0, 1.4, 1.6, 3.6, a) for a in np.arange(0, 12) * TAU / 12 if math.sin(a) > -.55]; P.solid(0, 0, 4.0, 7.5, 6.4, 1.8); L < 2 and [b.add([(x + .05 * math.cos(t), 3.35, z + .07 * math.sin(t)) for t in np.arange(8) * TAU / 8], [tuple(range(8))[::-1]], Mat('9a3a24', .95)) for x, z in ((-.9, 1.6), (-.5, 1.9), (0, 1.7), (.4, 2.1), (.9, 1.5))]; return P


def laje(L):
    """The floor of granite on which the boulders lie: a shallow dome with a worn edge that goes on below the ground."""
    P = Prefab(118, 76, 5, seed=150); b, rg = P.b, P.rg; n, m = ((13, 60), (8, 32), (5, 18))[L]; q = rg.uniform(0, 6.28, 5); beira = lambda a: 1 + .055 * math.sin(3 * a + q[0]) + .035 * math.sin(7 * a + q[1]) + .02 * math.sin(13 * a + q[2]); R_ = list(np.linspace(0, 1.0, n)) + [1.035, 1.05]; G = []
    for i, r in enumerate(R_): G.append([(52 * r * (1 + (beira(a) - 1) * min(1, r * r)) * math.cos(a), 32 * r * (1 + (beira(a) - 1) * min(1, r * r)) * math.sin(a), (4.2 * max(0, 1 - r * r) + .10 + .05 * math.sin(9 * r + 3 * a) * r) if i < n else (-.5 if i == n else -5.0)) for a in np.arange(m) * TAU / m])
    b.grid(np.array(G), GRA[0], closed_v=True, matfn=lambda i, j: GRA[(0, 0, 1, 0, 0, 2, 0)[j * 7 // m]]); P.x['air'] = 1; return P


def inga(L):
    """The stone of the river: a wall twenty-four metres long, covered with cups, spirals, stars and men that nobody has read yet."""
    P = Prefab(26, 7, 4.6, seed=151); b, rg = P.b, P.rg; n, m = ((60, 14), (24, 7), (10, 4))[L]; q = rg.uniform(0, 6.28, 6); topo = lambda x: 3.5 * (1 - (abs(x) / 13.2) ** 4) ** .5 * (1 + .08 * math.sin(x * .7 + q[0]) + .05 * math.sin(x * 1.9 + q[1])) if abs(x) < 13.2 else 0; frente = lambda x, v: -1.7 + .9 * v ** 1.6 + .16 * math.sin(x * .8 + q[2]) + .08 * math.sin(x * 2.1 + 3 * v)
    X = np.linspace(-12.9, 12.9, n + 1); G = np.array([[(x, frente(x, v), topo(x) * v - .25 * (1 - v)) for v in np.linspace(0, 1, m + 1)] for x in X]); b.grid(G, GRA[3], flip=True, matfn=lambda i, j: GRA[(3, 1)[(i // 5 + j // 4) % 2]]); T_ = np.array([[(x, frente(x, 1) + 4.2 * v, topo(x) * (1 - .9 * v ** 1.6) - .1) for v in np.linspace(0, 1, 6 if L == 0 else 3)] for x in X]); b.grid(T_, GRA[1], flip=True); P.solid(0, .4, -.3, 24, 3.6, 3.3)
    SU = Mat('cdbfa8', .9); at = lambda x, v, d=.035: np.array((x, frente(x, v) - d, topo(x) * v - .25 * (1 - v)))
    def risco(p, r=.045): L < 2 and b.tube([tuple(at(x, v)) for x, v in p], r, SU, 5 if L == 0 else 3)
    if L < 2:
        for k in range(110 if L == 0 else 40): x, v = rg.uniform(-11.5, 11.5), .90 + .05 * math.sin(k) ; x = -11.6 + 23.2 * k / (110 if L == 0 else 40); c = at(x, .92 + .03 * math.sin(x * 2), .02); b.sphere(tuple(c), (.055, .04, .055), SU, 3, 6)
        for x0 in (-10, -6.4, -2.6, 1.0, 4.6, 8.4): risco([(x0 + .42 * t / 14 * math.cos(t) * .9, .55 + .13 * t / 14 * math.sin(t)) for t in np.linspace(.6, 14, 34 if L == 0 else 16)])
        for x0 in (-8.2, -.8, 6.6): risco([(x0, .30), (x0, .66)]); risco([(x0 - .5, .44), (x0 + .5, .58)]); risco([(x0 - .5, .58), (x0 + .5, .44)]); risco([(x0 - .35, .28), (x0, .36), (x0 + .35, .28)])
        for x0 in (-4.6, 2.8, 10.2): risco([(x0 + .34 * math.cos(t), .52 + .10 * math.sin(t)) for t in np.linspace(0, TAU, 15)]); [risco([(x0 + .42 * math.cos(t), .52 + .125 * math.sin(t)), (x0 + .66 * math.cos(t), .52 + .19 * math.sin(t))]) for t in np.arange(9) * TAU / 9]
    return P


def pegadas(L):
    """A bed of dried mud a hundred million years old: two animals went this way, one after the other."""
    P = Prefab(19, 8, .5, seed=152); b, rg = P.b, P.rg; BA, FU = Mat('a4785a', .95), Mat('6f4c38', .96); nx, ny = (38, 14) if L == 0 else (12, 5); f = lambda x, y: .16 + .03 * math.sin(x * 1.3) * math.sin(y * 1.7); X, Y = np.linspace(-9, 9, nx + 1), np.linspace(-3.6, 3.6, ny + 1); b.grid(np.array([[(x, y, f(x, y)) for y in Y] for x in X]), BA, matfn=lambda i, j: (BA, Mat('9c7054', .95))[(i // 3 + j // 3) % 2]); [b.add([(x0, y0, -.3), (x1, y1, -.3), (x1, y1, f(x1, y1)), (x0, y0, f(x0, y0))], [(0, 1, 2, 3)], FU) for (x0, y0), (x1, y1) in (((-9, -3.6), (9, -3.6)), ((9, -3.6), (9, 3.6)), ((9, 3.6), (-9, 3.6)), ((-9, 3.6), (-9, -3.6)))]; P.solid(0, 0, -.3, 18, 7.2, .46)
    def pe(x, y, a, s, dedos): c, n = math.cos(a), math.sin(a); q = lambda u, v: (x + u * c - v * n, y + u * n + v * c); V = []; [V.extend([q(s * r * math.cos(t + d), s * r * math.sin(t + d)) for r, d in ((.42, -.32), (1.0 if abs(t) < .1 else .86, -.10), (1.0 if abs(t) < .1 else .86, .10), (.42, .32))]) for t in dedos]; V += [q(-.30 * s, .26 * s), q(-.42 * s, 0), q(-.30 * s, -.26 * s)]; b.add([(u, v, f(u, v) + .012) for u, v in V], [tuple(range(len(V)))], FU)
    if L < 2: [pe(-7.6 + 1.75 * i, -.9 + .55 * (-1) ** i, .06, .62, (-.72, 0, .72)) for i in range(9)]; [pe(-7.9 + 1.25 * i, 1.6 + .34 * (-1) ** i, -.05, .40, (-.60, 0, .60)) for i in range(13)]
    return P


def dino(L, k):
    """0: a plant eater with a thumb like a spike, on four legs; 1: the one that followed it. Painted concrete, as at the gates of every valley of dinosaurs."""
    import sdf as S; e = (9.0, 8.4)[k]; P = Prefab(.34 * e, 1.2 * e, (.52, .58)[k] * e, seed=153 + k); b = P.b; P.solid(0, 0, 0, .20 * e, .62 * e, .42 * e)
    if k == 0: c0 = np.array((0, .400, .430)); N_ = [(0, .330, .20), (0, .385, .31), (0, .400, .40)]; rn = [.082, .052, .040]; TR = [(0, .315, -.12), (0, .280, -.30), (0, .235, -.46), (0, .220, -.60)]; rt = [.085, .060, .032, .010]
    else: c0 = np.array((0, .505, .335)); N_ = [(0, .355, .10), (0, .440, .20), (0, .500, .29)]; rn = [.080, .056, .046]; TR = [(0, .335, -.12), (0, .330, -.30), (0, .335, -.46), (0, .350, -.62)]; rt = [.080, .055, .030, .008]
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; corpo = S.union([S.ell(p, (0, .315, .02), (.092, .105, .205)) if k == 0 else S.ell(p, (0, .345, .0), (.078, .092, .165)), S.ell(p, (0, .310, -.10), (.086, .095, .12)) if k == 0 else S.ell(p, (0, .335, -.08), (.074, .085, .11))], .06); d = S.union([corpo, S.chain(p, N_, rn, .05), S.chain(p, TR, rt, .05)], .05)
        if k == 0: cab = S.union([S.ell(p, tuple(c0), (.036, .042, .052)), S.cone(p, tuple(c0 + (0, -.006, .02)), tuple(c0 + (0, -.030, .098)), .033, .024)], .03); pf = [(.070, .275, .150), (.075, .150, .175), (.072, .030, .165), (.072, .012, .185)]; rf = [.042, .026, .020, .026]; ptr = [(.066, .270, -.10), (.074, .170, -.050), (.070, .080, -.125), (.070, .016, -.090)]; rr = [.066, .042, .026, .034]; ex = S.cone(ax, (.080, .036, .175), (.108, .052, .185), .009, .003)
        else: cab = S.union([S.ell(p, tuple(c0), (.040, .046, .055)), S.cone(p, tuple(c0 + (0, .004, .03)), tuple(c0 + (0, -.004, .130)), .036, .022), S.cone(p, tuple(c0 + (0, -.036, .02)), tuple(c0 + (0, -.052, .110)), .022, .013)], .012); pf = [(.056, .325, .135), (.068, .270, .165), (.058, .255, .205), (.056, .240, .218)]; rf = [.022, .014, .011, .012]; ptr = [(.062, .300, -.075), (.070, .185, -.015), (.064, .085, -.105), (.064, .016, -.060)]; rr = [.068, .042, .024, .034]; ex = S.cone(ax, (.064, .012, -.035), (.070, .010, .020), .013, .006)
        d = S.union([d, cab], .03); d = S.union([d, S.chain(ax, pf, rf, .02), S.chain(ax, ptr, rr, .02)], .03); return S.union([d, ex], .008) + S.noise(p, 26, 3) * .0022
    def look(p, n):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; j = S.noise(p, 9, 4); lis = np.clip(.5 + .5 * np.sin(z * 58 + 3 * S.noise(p, 6, 2)), 0, 1) ** 3 * Fe.step(-.1, .5, n[:, 1]); q = np.c_[y - c0[0 + 1], z - c0[2]]; olho = np.exp(-((np.hypot(q[:, 0] - .016, q[:, 1] - .012) / .0075) ** 2)) * Fe.step(.026, .033, x); boca = np.exp(-((y - (c0[1] - .020 - (0 if k else .006) - .10 * np.clip(z - c0[2], 0, 1) * (0 if k else 1))) / .004) ** 2) * Fe.step(.02, .05, z - c0[2]) * (1 if k == 0 else .9); unha = Fe.step(.016, .008, y)
        return Fe.tint('7a8a4a' if k == 0 else '8a5a34', (.5 + .5 * j, '66763c' if k == 0 else '74482a'), (Fe.step(-.1, -.8, n[:, 1]) * .8, 'd0c890' if k == 0 else 'd8b888'), (lis * .75, '3f5230' if k == 0 else '3e2418'), (boca, '2a1a14'), (unha, '3a3228'), (olho, 'f0c020')), np.full(len(p), .75)
    Fe.fur(P, f, (-.17, -.006, -.64), (.17, .60, .58), L, look, (9000, 1900, 380)); escala(P, e)
    return P


def bode(L):
    """The king of the backlands on his pedestal, with his crown."""
    import sdf as S; e = 3.4; P = Prefab(3.0, 4.2, 5.4, seed=155); b = P.b; b.box((0, 0, .75), (2.4, 3.4, 1.5), PED2, .05 if L == 0 else 0, 1); b.box((0, 0, 1.55), (2.7, 3.7, .16), PED); P.solid(0, 0, 0, 2.7, 3.7, 1.63); P.solid(0, 0, 1.6, 1.2, 2.6, 3); c0 = np.array((0, .700, .330))
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; d = S.union([S.ell(p, (0, .430, -.03), (.115, .125, .25)), S.ell(p, (0, .450, .14), (.100, .125, .12)), S.chain(p, [(0, .50, .17), (0, .60, .25), (0, .69, .31)], [.085, .062, .052], .04)], .05); cab = S.union([S.ell(p, tuple(c0), (.048, .054, .064)), S.cone(p, tuple(c0 + (0, -.01, .03)), tuple(c0 + (0, -.055, .130)), .040, .026), S.cone(p, tuple(c0 + (0, -.075, .10)), tuple(c0 + (0, -.170, .085)), .018, .004)], .02); d = S.union([d, cab], .03); ch = S.chain(ax, [tuple(c0 + (.022, .045, -.01)), tuple(c0 + (.045, .120, -.060)), tuple(c0 + (.085, .150, -.140)), tuple(c0 + (.120, .120, -.210))], [.020, .018, .013, .004], .01); or_ = S.cone(ax, tuple(c0 + (.040, .010, -.01)), tuple(c0 + (.135, -.030, .010)), .020, .010); rabo = S.cone(p, (0, .53, -.26), (0, .60, -.315), .022, .010); pf = [(.062, .40, .15), (.062, .20, .155), (.060, .05, .15), (.060, .014, .16)]; pt = [(.066, .40, -.20), (.070, .24, -.16), (.064, .15, -.225), (.062, .014, -.205)]; return S.union([S.union([d, S.chain(ax, pf, [.042, .025, .017, .023], .015), S.chain(ax, pt, [.060, .032, .019, .024], .015)], .03), ch, or_, rabo], .012) + S.noise(p, 30, 3) * .0024
    def look(p, n): j = S.noise(p, 8, 4); return Fe.tint('b08a4a', (.5 + .5 * j, '96723a'), (Fe.step(-.2, -.8, n[:, 1]) * .5, '7a5a2c')), np.full(len(p), .42)
    Fe.fur(P, f, (-.17, -.004, -.36), (.17, .90, .50), L, look, (8000, 1700, 360)); escala(P, e); P.cards.pos[:, 2] += 1.62; m = (18, 10, 6)[L]; cz = 1.62 + (c0[1] + .055) * e; cy = -(c0[2] - .005) * e; V = [[(.20 * math.cos(TAU * j / m) * r, cy + .20 * math.sin(TAU * j / m) * r, cz + z + (.13 if i == 1 and j % 2 == 0 else 0)) for j in range(m)] for i, (r, z) in enumerate(((1.0, 0), (1.14, .17)))]; b.grid(np.array(V), OURO, closed_v=True); b.grid(np.array(V), OURO, closed_v=True, flip=True); P.sign(Face(b, (-1.2, -1.71, 0), (1, 0, 0), L), .1, .35, 2.3, 1.15, .02, 'nome'); P.light((0, -2.6, 1.6), 'ffe2b0', 9); return P


def roliude(L):
    """White letters on a dry hill, each one as tall as a house and none of them quite upright."""
    P = Prefab(48, 4, 6.4, seed=156); b, rg = P.b, P.rg; T_ = 'ROLIÚDE'; x = -21.5
    for i, c in enumerate(T_): w = 2.6 if c == 'I' else 6.6; a = rg.uniform(-.045, .045); z = rg.uniform(-.25, .2); cx = x + w / 2; B_ = np.array(giro(0, a, 0)); [text(b, c, 6.4, m, M4(B_ @ np.c_[[1, 0, 0], [0, 0, 1], [0, -1, 0]], (cx, y, 2.9 + z))) for y, m in ((-.32, BR), (-.10, CO))]; L < 2 and [b.tube([(cx + s * w * .28, .05, 4.6), (cx + s * w * .28, 2.6, -.6)], .10, ACO, 4) for s in (-1, 1)]; P.solid(cx, 0, 0, w - .6, .6, 5.6); x += w + .15
    P.light((0, -6, 1), 'fff4d8', 26); return P


def placa_pb(L):
    P = Prefab(9.4, 2, 5.0, seed=157); b = P.b; e = .08 if L == 0 else 0; [b.box((x, 0, h / 2), (1.3, 1.1, h), GRA[i], e, 1) for i, (x, h) in enumerate(((-3.9, 3.6), (3.9, 3.0)))]; b.box((0, 0, 2.6), (6.9, .42, 2.2), Mat('f0e2bc', .9), .05 if L == 0 else 0, 1); F = Face(b, (-3.45, -.21, 0), (1, 0, 0), L); P.sign(F, .25, 1.7, 6.65, 3.5, .04, 'nome'); bandeiras(b, (-3.9, -.4, 4.2), (3.9, -.4, 4.0), L, 1, .3); [P.solid(x, 0, 0, 1.3, 1.1, 3.6) for x in (-3.9, 3.9)]; P.solid(0, 0, 1.4, 6.9, .42, 2.3); P.light((0, -1.6, 3.2), 'ffe2b0', 7); return P


REG = dict(farol_pb=farol, hotel_tb=hotel, piram_pb=piramide, fogue_sj=fogueira_sj, mast_sj=mastro_sj, matac_a=lambda L: matacao(L, 0), matac_b=lambda L: matacao(L, 1), matac_c=lambda L: matacao(L, 2), capac_p=capacete, laje_pb=laje, inga_p=inga, pegad_p=pegadas, dino_a=lambda L: dino(L, 0), dino_b=lambda L: dino(L, 1), bode_r=bode, rolid_p=roliude, placa_pb=placa_pb)
if __name__ == '__main__': arch.run(REG)
