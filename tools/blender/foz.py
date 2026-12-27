"""Foz do Pinhão: falls half a kilometre wide in modules that stand side by side, a walk over the water, stops like glass tubes with the long red bus, a greenhouse with three domes, an opera house of steel tubes on the lake of a quarry, a museum like an eye, houses of logs and coatis with an eye on your lunch."""
from comum import *
from mathutils import Matrix
import arch, feira as Fe
from flora import Cards
from carkit import M4
from props import text
from ouroalto import moldura, rodape
from neblina import interior, MAD, MAD2, QUEDA, QUEDA2, hexc
from boto import coluna_c
from pantanal import mesa_p, pinha, escala
from lencois import giro, telha, placa_d, PRETO
from guanabela import FEST, OURO, CO, CO2, ACO

TAU = 2 * math.pi; ROC = [Mat(c, .93, 0, 'rocha') for c in ('5b4a40', '6d5848', '4f433c', '7a6350', '64524a')]; ESPUMA = Mat('ffffff', .3, 0, 'queda', .42); TUBO = Mat('2c3034', .4, .5); BR = Mat('f4f1ea', .55); VERM = Mat('c8281c', .35, .1); AMA = Mat('f2c01c', .4); AGUA_ = Mat('4f7a80', .08); LAMP_ = Mat('fff2d0', .2, 0, 'lamp'); TORA_ = [Mat('8a5f3a', .85), Mat('7a5230', .88)]; HEDGE = Mat('2f6a30', .95)


# ------------------------------------------------------------------ the falls
def catar(L, k):
    """Seventy-six metres of the great falls: two steps of basalt, veils of water between tufts of forest, the river on top. k = 2 is the throat, one single curtain."""
    W, H, h2, led = 76., 40., 17., 10.; P = Prefab(W, 64, H + 6, seed=11 + k); b, rg = P.b, P.rg; C = Cards(11 + k); g = k == 2; nx = (30, 14, 6)[L]; rr = np.random.default_rng(5 + k)
    def face(y0, z0, z1, n, amp): # a wall of layered rock that leans a little
        N_ = rr.uniform(-1, 1, (nx + 1, n + 1)); G = np.array([[(-W / 2 + W * i / nx, y0 + amp * N_[i, j] + 1.2 * math.sin(i * .9 + j * 1.7) * (0 < j < n) + (z1 - z0 - (z1 - z0) * j / n) * -.05, z0 + (z1 - z0) * j / n + (.35 * N_[i, j] if 0 < j < n else 0)) for i in range(nx + 1)] for j in range(n + 1)]); b.grid(G, None, matfn=lambda j, i: ROC[(j * 2 + i // 5) % 5])
    if g: face(0, -3., H, (11, 5, 2)[L], .9)
    else: face(0, h2 - .4, H, (7, 3, 1)[L], .9); face(-led, -3., h2, (6, 3, 1)[L], .9); b.add([(-W / 2, -led, h2), (W / 2, -led, h2), (W / 2, 1.5, h2), (-W / 2, 1.5, h2)], [(0, 1, 2, 3)], ROC[3])
    b.add([(-W / 2, -.6, H), (W / 2, -.6, H), (W / 2, 56, H), (-W / 2, 56, H)], [(0, 1, 2, 3)], ROC[1]); b.add([(-W / 2, -1.0, H + .32), (W / 2, -1.0, H + .32), (W / 2, 54, H + .5), (-W / 2, 54, H + .5)], [(0, 1, 2, 3)], AGUA_)
    def veu(x0, x1, yl, z0, z1, fora, mt): # one veil from its lip
        n = (18, 8, 4)[L]; m = max(2, int((x1 - x0) / (1.6 if L == 0 else 4))); Q = []
        for i in range(n + 1): t = i / n; y = yl - .35 - fora - 2.6 * (1 - (1 - min(1, t * 6)) ** 2) - 1.1 * t; ab = .5 * t; Q.append([(x0 - ab + (x1 - x0 + 2 * ab) * j / m + .25 * math.sin(t * 8 + j), y - .35 * math.sin(j * 1.9 + t * 4), z1 + (.5 if i == 0 else 0) - (z1 - z0) * t) for j in range(m + 1)])
        b.grid(np.array(Q), mt)
    V = []; x = -W / 2 + rr.uniform(0, 3)
    while x < W / 2 - 3 and not g: w = rr.uniform(5, 15); V.append((x, min(W / 2, x + w))); x += w + rr.uniform(1.6, 5.5)
    if g: V = [(-W / 2, W / 2)]
    for i, (a, c) in enumerate(V):
        zf = 0. if g else h2 + .2; veu(a, c, 0, zf, H, 0, QUEDA); L < 2 and veu(a + .8, c - .8, 0, zf, H, 1.1, QUEDA2); (g and L == 0) and veu(a + 9, c - 9, 0, zf, H, 2.4, QUEDA)
        b.add([(a - 1, -4.2 if not g else -4.5, zf + 3.2), (c + 1, -4.2 if not g else -4.5, zf + 3.2), (c + 2, -8.5 if not g else -13, zf + .15), (a - 2, -8.5 if not g else -13, zf + .15)], [(0, 1, 2, 3), (3, 2, 1, 0)], ESPUMA) if L < 2 else None
    if not g: # the lower step
        x = -W / 2 + rr.uniform(0, 2); V2 = []
        while x < W / 2 - 3: w = rr.uniform(8, 20); V2.append((x, min(W / 2, x + w))); x += w + rr.uniform(1.4, 4.5)
        for a, c in V2: veu(a, c, -led, 0, h2, 0, QUEDA); L < 2 and (veu(a + .7, c - .7, -led, 0, h2, 1.0, QUEDA2), b.add([(a - 1, -led - 3.8, 3.4), (c + 1, -led - 3.8, 3.4), (c + 2, -led - 9.5, -.1), (a - 2, -led - 9.5, -.1)], [(0, 1, 2, 3), (3, 2, 1, 0)], ESPUMA))
    verde = lambda: np.array(hexc(('3f6a2e', '4a7a34', '5c8a3a', '35592a', '6b8f3c')[int(rg.integers(5))])) * rg.uniform(.85, 1.2); livre = lambda x, VV: all(not (a - .6 < x < c + .6) for a, c in VV); blob = lambda x, y, z, s: C.blob((x, y, z), (2.1 * s, 1.5 * s, 1.5 * s), (6, 4, 3)[L], (1.25, 1.8, 2.4)[L] * s, verde(), np.array((x, y + 1.5, z - 1.6)), np.array((4, 4, 4)), sway=.2)
    for i in range((66, 34, 18)[L]): x = rg.uniform(-W / 2 + 1, W / 2 - 1); (livre(x, V) and [blob(x, rg.uniform(-1.6, .2), H + .5, 1.1), blob(x, -1.2, rg.uniform(h2, H), .8)][0]) if not g else None
    if not g: [blob(x, rg.uniform(-led + .6, -2), h2 + .5, .9) for x in rg.uniform(-W / 2 + 1, W / 2 - 1, (18, 10, 5)[L])]
    for i in range((11, 8, 5)[L]): # islets of forest in the river above
        x, y, s = rg.uniform(-W / 2 + 4, W / 2 - 4), rg.uniform(8, 50), rg.uniform(1.4, 3.2); b.sphere((x, y, H + .1), (s * 1.5, s * 1.1, .7), ROC[i % 5], 5 if L == 0 else 3, 9 if L == 0 else 5); [blob(x + rg.uniform(-s, s), y + rg.uniform(-s, s) * .7, H + 1.4 + .6 * q, s * .62) for q in range(2)]
    [b.sphere((rg.uniform(-W / 2, W / 2), (-led if not g else 0) - rg.uniform(3, 11), -.3), (rg.uniform(.8, 2.4), rg.uniform(.7, 1.8), rg.uniform(.6, 1.5)), ROC[i % 5], 5, 8) for i in range((22, 10, 0)[L])]
    P.cards = C.baked(); P.solid(0, 27.5, -3, W, 57, H + 3.1); (P.solid(0, -led / 2, -3, W, led, h2 + 3) if not g else None); P.x['air'] = 1; return P


def rio_c(L):
    """The wide shallow river above the falls: a sheet of water with islets of forest and stones."""
    W, D = 134., 172.; P = Prefab(W, D, 7, seed=20); b, rg = P.b, P.rg; C = Cards(8); n = (8, 4, 2)[L]; b.grid(np.array([[(-W / 2 + W * i / n, -D / 2 + D * j / n, .0) for i in range(n + 1)] for j in range(n + 1)]), AGUA_)
    for i in range((15, 10, 6)[L]):
        x, y, s = rg.uniform(-W / 2 + 6, W / 2 - 6), rg.uniform(-D / 2 + 8, D / 2 - 8), rg.uniform(1.6, 4.6); b.sphere((x, y, -.25), (s * 1.8, s * 1.2, .7), ROC[i % 5], 5 if L == 0 else 3, 9 if L == 0 else 5)
        for q in range(3): p = np.array((x + rg.uniform(-s, s), y + rg.uniform(-s, s) * .6, 1.2 + 1.1 * q)); C.blob(p, (2.3, 2.1, 1.6), (6, 4, 3)[L], (1.4, 2., 2.7)[L], np.array(hexc(('3f6a2e', '4a7a34', '5c8a3a', '35592a')[int(rg.integers(4))])) * rg.uniform(.9, 1.2), p - (0, 0, 1.4), np.array((4, 4, 4)), sway=.2)
    P.cards = C.baked(); P.x['air'] = 1; return P


def passar(L):
    """Twelve metres of the walk over the river: a steel floor one can see through, rails on both sides."""
    P = Prefab(12, 2.4, 4.4, seed=21); b = P.b; b.box((0, 0, 2.94), (12.04, 1.9, .06), Mat('9aa0a2', .5, .5)); [b.box((0, s * .92, 2.82), (12.04, .10, .22), ACO) for s in (-1, 1)]; L == 0 and [b.box((x, 0, 2.975), (.03, 1.9, .012), TUBO) for x in np.arange(-5.8, 6, .4)]
    for s in (-1, 1): [b.tube([(-6, s * .92, z), (6, s * .92, z)], .028, ACO, 5 if L == 0 else 3, caps=False) for z in ((3.35, 3.7, 4.05) if L < 2 else (4.05,))]; [b.tube([(x, s * .92, 2.8), (x, s * .92, 4.07)], .03, ACO, 5 if L == 0 else 3, caps=False) for x in np.arange(-6, 6, 2 if L < 2 else 6)]; P.solid(0, s * .94, 2.9, 12, .08, 1.2)
    [b.tube([(x, s * .7, -6), (x, s * .7, 2.8)], .13, CO2, 7 if L == 0 else 4) for x in (-4, 4) for s in (-1, 1)]; [b.box((x, 0, 2.66), (.3, 2.1, .3), CO2) for x in (-4, 4)]; P.solid(0, 0, 2.6, 12.02, 1.9, .37); return P


def mirante_c(L):
    """Lookout with a glass front that leans over the edge."""
    P = Prefab(14, 11, 1.4, seed=22); b = P.b; b.box((0, 0, -.12), (14, 11, .24), Mat('a87a4a', .75), 0, 1); L == 0 and [b.box((x, 0, .004), (.02, 11, .008), MAD) for x in np.arange(-6.8, 7, .28)]; P.solid(0, 0, -.6, 14, 11, .6)
    for x0, y0, x1, y1 in ((-7, -5.5, 7, -5.5), (7, -5.5, 7, 2), (-7, 2, -7, -5.5)): n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 1.9)); [b.tube([(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 0), (x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 1.1)], .035, ACO, 6 if L == 0 else 3) for i in range(n + 1)]; b.tube([(x0, y0, 1.12), (x1, y1, 1.12)], .045, MAD2, 6 if L == 0 else 3); Q = Face(b, (min(x0, x1) if y0 == y1 else x0, y0 if y0 == y1 else (y0 if x0 > 0 else y0), .1), ((1, 0, 0) if y0 == y1 else (0, 1, 0) if x0 > 0 else (0, -1, 0)), L); Q.glass(0, 0, math.hypot(x1 - x0, y1 - y0), .95, 0, GLT, 'liso', n, 0, 0); P.solid((x0 + x1) / 2, (y0 + y1) / 2, 0, *((14, .12) if y0 == y1 else (.12, 7.5)), 1.2)
    [b.box((x, y, .45), (1.8, .5, .08), MAD2) for x, y in ((-4, 3.6), (4, 3.6))]; [b.box((x + s * .7, 3.6, .2), (.1, .4, .42), ACO) for x in (-4, 4) for s in (-1, 1)]; L < 2 and [(b.tube([(x, -4.6, 0), (x, -4.6, 1.25)], .06, ACO, 7), b.box((x, -4.7, 1.42), (.34, .5, .26), Mat('2f6fb5', .4, .3), .05, 1)) for x in (-3, 3)]; [P.solid(x, 3.6, 0, 1.8, .5, .5) for x in (-4, 4)]; return P


# ------------------------------------------------------------------ the tube and the long bus
def tubo_c(L):
    """The stop of glass: rings of steel, a turnstile, two doors that open together with those of the bus. One can walk in."""
    W, r = 11., 1.45; P = Prefab(W + 3.6, 3.4, 3.4, seed=23); b = P.b; z0 = .62; b.box((0, 0, z0 - .08), (W, 2.3, .16), CO2); b.box((0, 0, z0 / 2 - .05), (W - .6, 1.7, z0 - .06), CO); n = 14 if L == 0 else 8; zc = z0 + 1.12; ar = lambda a: (r * math.cos(a), zc + r * math.sin(a)); T = np.linspace(-.86, math.pi + .86, n + 1)
    for i in range(n): # curved glass, open where the doors are
        (y0, za), (y1, zb) = ar(T[i]), ar(T[i + 1]); lado = (y0 + y1) / 2 < -.7 and (za + zb) / 2 < zc + .8
        for x0, x1 in (((-W / 2, -3.9), (-2.3, 2.3), (3.9, W / 2)) if lado else ((-W / 2, W / 2),)): b.add([(x0, y0, za), (x1, y0, za), (x1, y1, zb), (x0, y1, zb)], [(0, 1, 2, 3), (3, 2, 1, 0)], arch.pane((x0, y0, za), (1, 0, 0), x1 - x0, .5, GLT, 'liso') if hasattr(arch, 'pane') else GLT)
    for x in np.linspace(-W / 2, W / 2, 8 if L < 2 else 4): b.tube([(x, *ar(a)) for a in np.linspace(-.86, math.pi + .86, 15 if L == 0 else 7)], .055, ACO, 6 if L == 0 else 3, caps=False)
    [b.tube([(-W / 2, *ar(a)), (W / 2, *ar(a))], .035, ACO, 5 if L == 0 else 3, caps=False) for a in ((.4, 1.1, math.pi / 2, 2.05, 2.75) if L < 2 else (math.pi / 2,))]; b.box((0, 0, zc + r + .1), (W + .3, .8, .10), VERM); [b.box((x, -1.25, z0 + 2.1), (1.7, .12, .16), VERM) for x in (-3.1, 3.1)]
    b.add([(W / 2, -.8, z0), (W / 2, .8, z0), (W / 2 + 1.8, .8, .02), (W / 2 + 1.8, -.8, .02)], [(0, 3, 2, 1)], CO2); P.casco([(W / 2 - .1, s * .9, z) for s in (-1, 1) for z in (0, z0)] + [(W / 2 + 1.9, s * .9, 0) for s in (-1, 1)]); L < 2 and [b.tube([(W / 2, s * .85, z0 + .95), (W / 2 + 1.8, s * .85, .95)], .03, ACO, 5) for s in (-1, 1)]
    P.solid(0, 0, 0, W, 2.3, z0); P.solid(0, 1.3, z0, W, .12, 2.2); [P.solid(x, -1.3, z0, w, .12, 2.2) for x, w in ((-4.7, 1.6), (0, 4.6), (4.7, 1.6))]; P.solid(-W / 2, 0, z0, .12, 2.4, 2.2)
    if L == 0: b.box((3.9, .62, z0 + .5), (.5, .8, 1.0), ACO, .05, 1); [b.tube([(3.9, .2, z0 + .82), (3.9 + .4 * math.cos(a), -.18, z0 + .82 + .4 * math.sin(a) * .4)], .02, ACO, 5) for a in (0, 2.1, 4.2)]; [b.box((x, .85, z0 + .45), (1.4, .34, .05), VERM, .015, 1) for x in (-3.4, -1.4, .6)]; [b.box((x, .15, zc + r - .16), (1.4, .2, .05), LAMP_) for x in (-3.4, 0, 3.4)]; F = Face(b, (-1.9, -1.38, z0 + 1.75), (1, 0, 0), 0); F.box(0, 0, 3.8, .42, 0, .03, Mat('23303a', .5)); P.sign(F, .1, .05, 3.7, .37, .04, 'nome')
    P.light((0, 0, z0 + 2), 'e8f4ff', 8); P.x['entra'] = 1; P.olho((-2, 0, z0 + 1.6), (2, 0, z0 + 1.6)); return P


def biart(L, frente):
    """The long red bus in pieces of eleven metres: the front one, and the ones behind the bellows with seats inside. The windows stand open under a strip of glass (window panes with rooms behind them belong to buildings: on what moves they cannot be drawn) and the doors are on the left, where the tubes are."""
    W, l, z0 = 2.5, 10.7, .42; P = Prefab(W, l, 3.2, seed=24); b = P.b; y0, y1 = -l / 2, l / 2; B0 = L == 0; EST = Mat('2f5fa0', .8); GX = Mat('3b5964', .05, 0, 'glass'); K_ = Mat('17191b', .8); CHAO = Mat('5a5f63', .8); BEGE = Mat('d8d4c8', .7); zp, zj, zt = 1.42, 2.47, 2.66; FR = .55 if frente else 0
    b.box((0, 0, .50), (W - .16, l - .1, .18), TUBO); b.box((0, 0, 1.40), (W - .10, l - .06, .05), CHAO); b.box((0, 0, 2.88), (W, l, .40), VERM, .15 if B0 else 0, 3); b.box((0, 0, 2.67), (W - .14, l - .1, .03), BEGE); B0 and [b.box((0, y, 3.10), (1.3, 1.5, .10), BEGE, .04, 1) for y in (-2.4, 2.4)]
    portas = (2.05, 7.35) if not frente else (3.2, 7.9); pw = 1.30
    for s in (-1, 1): # the left side (+x) has the doors
        F = Face(b, (s * W / 2, y0 if s > 0 else y1, 0), (0, s, 0), L); D = [(a, a + pw) for a in portas] if s > 0 else []; livre = []; u = 0.
        for a, c in D + [(l, l)]: a > u + .01 and livre.append((u, a)); u = c
        for a, c in livre: F.box(a, z0, c, zp, -.07, 0, VERM, (), .03 if B0 else 0) if False else b.box((s * (W / 2 - .035), (y0 + (a + c) / 2) if s > 0 else (y1 - (a + c) / 2), (z0 + zp) / 2), (.07, c - a, zp - z0), VERM, .02 if B0 else 0, 1); L < 2 and (F.box(a, 1.06, c, 1.13, 0, .008, AMA), F.box(a, zp - .03, c, zp + .03, -.05, .02, TUBO))
        for a, c in livre:
            m = max(1, round((c - a) / 1.42)); F.box(a, zj + .03, c, zt, -.045, -.03, GX); L < 2 and [F.box(a + (c - a) * k / m - .035, zp, a + (c - a) * k / m + .035, zt + .03, -.07, .012, TUBO) for k in range(m + 1)]; L < 2 and F.box(a, zj - .01, c, zj + .04, -.06, .012, TUBO)
        for a, c in D: # two leaves, glass above and red below
            F.box(a, .50, c, .62, -.06, .014, TUBO); [(F.box(q, .62, q + pw / 2, 1.42, -.04, .010, VERM), F.box(q + .06, 1.46, q + pw / 2 - .06, 2.50, -.03, -.018, GX), L < 2 and [F.box(x, 1.42, x + .06, 2.56, -.04, .012, TUBO) for x in (q, q + pw / 2 - .06)], F.box(q, 2.50, q + pw / 2, zt + .02, -.04, .012, TUBO)) for q in (a, a + pw / 2)]
        for y in ((y0 + 2.35, y1 - 2.2) if frente else (y1 - 2.6,)): # arches and wheels
            if L < 2: A = [(s * (W / 2 + .006), y + .60 * math.cos(t), .46 + .60 * math.sin(t)) for t in np.linspace(-.06, math.pi + .06, 13 if B0 else 7)]; b.add(A, [tuple(range(len(A)))[:: 1 if s > 0 else -1]], K_)
            b.revolve([(0, -.14), (.36, -.14), (.46, -.10), (.46, .10), (.36, .14), (0, .14)], RUBB, 18 if B0 else 8, 'x', (s * (W / 2 - .11), y, .46)); B0 and (b.revolve([(0, .15), (.10, .17), (.12, .15), (.24, .15), (.27, .10)], ACO, 14, 'x', (s * (W / 2 - .11), y, .46)) if s > 0 else b.revolve([(0, -.15), (.10, -.17), (.12, -.15), (.24, -.15), (.27, -.10)], ACO, 14, 'x', (s * (W / 2 - .11), y, .46)))
        if B0: text(b, 'LIGEIRÃO', .30, BR, M4(np.c_[[0, s, 0], [0, 0, 1], [s, 0, 0]], (s * (W / 2 + .010), y0 + 1.15 + .35 if frente else .2, .83)) if False else M4(np.c_[[0, s, 0], [0, 0, 1], [s, 0, 0]], (s * (W / 2 + .010), .55 if frente else 1.35 if s < 0 else -.35, .83)))
    if frente:
        F = Face(b, (-W / 2, y0, 0), (1, 0, 0), L); b.box((0, y0 + .10, .86), (W, .20, .88), VERM, .09 if B0 else 0, 2); F.box(.10, 1.30, W - .10, 2.56, -.05, -.03, GX); L < 2 and ([F.box(x, 1.28, x + .07, 2.62, -.08, .012, TUBO) for x in (.02, W - .09)], F.box(.02, 2.54, W - .02, 2.66, -.08, .012, TUBO), [F.box(x, .66, x + .44, .90, 0, .035, LAMP_, (), .02 if B0 else 0) if False else b.box((-W / 2 + x + .22, y0 - .015, .78), (.44, .05, .22), LAMP_, .02 if B0 else 0, 1) for x in (.14, W - .58)], b.box((0, y0 - .012, .80), (1.0, .04, .10), AMA)); F.box(.34, 2.72, W - .34, 3.00, 0, .03, K_); B0 and (text(b, '203 CATARATAS', .15, AMA, M4(np.c_[[1, 0, 0], [0, 0, 1], [0, -1, 0]], (0, y0 - .036, 2.86))), [b.tube([(s * 1.22, y0 + .05, 2.3), (s * 1.50, y0 - .14, 2.34), (s * 1.50, y0 - .16, 2.0)], .022, K_, 5) for s in (-1, 1)], [b.box((s * 1.50, y0 - .15, 2.02), (.20, .07, .36), K_, .03, 1) for s in (-1, 1)], [b.tube([(-.5 + .9 * k, y0 - .02, 1.34), (-.1 + .9 * k, y0 - .015, 2.0)], .012, K_, 4) for k in (0, 1)])
        b.box((-.62, y0 + 1.25, 1.62), (.52, .50, .42), K_, .05 if B0 else 0, 1); b.box((-.62, y0 + 1.50, 2.05), (.50, .10, .70), K_, .04 if B0 else 0, 1); B0 and (b.box((0, y0 + .42, 1.72), (W - .3, .44, .52), Mat('33383c', .8), .08, 2), b.tube([(-.62 + .24 * math.cos(t), y0 + .80 + .10 * math.sin(t), 2.02 + .20 * math.sin(t)) for t in np.linspace(0, TAU, 17)], .018, K_, 5, caps=False)); L < 2 and [(b.box((s * .72, y, 1.80), (1.0, .42, .08), EST, .03 if B0 else 0, 1), b.box((s * .72, y + .24, 2.12), (1.0, .06, .60), EST, .02 if B0 else 0, 1), b.box((s * .72, y, 1.6), (.7, .3, .34), K_)) for s in (-1, 1) for y in np.arange(-2.2, 4.6, 1.5) if not (s > 0 and any(y0 + a - .2 < y < y0 + a + pw + .2 for a in portas))]
    else:
        [b.box((0, y0 - .02 - .10 * k, 1.75), (W - .22 - .06 * (k % 2), .06, 2.4), RUBB) for k in range(5 if L < 2 else 1)]
        for y in (-3.85, -2.35, -.85, .65, 2.15, 3.65): L < 2 and [(b.box((s * .72, y, 1.545), (1.0, .42, .08), EST, .03 if B0 else 0, 1), b.box((s * .72, y + .24, 1.90), (1.0, .06, .62), EST, .02 if B0 else 0, 1)) for s in (-1, 1)]
        B0 and ([b.tube([(s * .2, y, 1.42), (s * .2, y, 2.67)], .02, AMA, 6) for s in (-1, 1) for y in (-3.1, -.1, 2.9)], [b.tube([(s * .34, y0 + .5, 2.52), (s * .34, y1 - .5, 2.52)], .018, AMA, 5) for s in (-1, 1)])
    [b.box((s * (W / 2 - .28), y1 + .01, .82), (.30, .05, .20), Mat('b01812', .3, 0, 'tail')) for s in (-1, 1)] if L < 2 else None
    P.solid(0, 0, .3, W, l, 2.8); return P


# ------------------------------------------------------------------ the greenhouse and its garden
def estufa_c(L):
    """The greenhouse of the garden: three domes of white iron and glass with the forest inside. Open to visitors."""
    P = Prefab(42, 16, 18.5, seed=25); b, rg = P.b, P.rg; C = Cards(3); FB = Mat('f6f6f2', .4, .2); b.box((0, 0, .1), (42, 15.4, .5), CO); P.solid(0, 0, -.2, 42, 15.4, .55); fl = .36; vid = GLT; N_ = 16 if L == 0 else 10 if L == 1 else 8
    def cup(x, r, h0, h1, lant): # drum and dome
        prof = [(r, fl), (r, fl + h0)] + [(r * math.cos(t), fl + h0 + h1 * math.sin(t)) for t in np.linspace(.12, 1.36, (6, 4, 2)[L])]; A = [TAU * (i + .5) / N_ for i in range(N_)]
        for i in range(N_):
            a0, a1 = A[i], A[(i + 1) % N_]; am = (a0 + a1) / 2; lig = (abs(math.sin(am)) < .5 and ((x == 0) or (math.cos(am) > 0) == (x < 0))); porta = x == 0 and math.sin(am) < -.92
            for j in range(len(prof) - 1):
                if j == 0 and (lig or porta): continue
                (r0, z0), (r1, z1) = prof[j], prof[j + 1]; q = [(x + r0 * math.cos(a0), r0 * math.sin(a0), z0), (x + r0 * math.cos(a1), r0 * math.sin(a1), z0), (x + r1 * math.cos(a1), r1 * math.sin(a1), z1), (x + r1 * math.cos(a0), r1 * math.sin(a0), z1)]; b.add(q, [(0, 1, 2, 3), (3, 2, 1, 0)], arch.pane(q[0], (1, 0, 0), 2, 2, GLT, 'liso'))
            b.tube([(x + p[0] * math.cos(a0), p[0] * math.sin(a0), p[1]) for p in prof], .07 if L == 0 else .09, FB, 5 if L == 0 else 3, caps=False)
            if not (lig or porta): c = (x + r * math.cos(am), r * math.sin(am)); l_ = 2 * r * math.sin(math.pi / N_); P.solid(c[0], c[1], 0, .2, l_, h0 + fl, am)
        for p in ([prof[1]] + prof[2::2] if L == 0 else [prof[1]]): b.tube([(x + p[0] * math.cos(a), p[0] * math.sin(a), p[1]) for a in np.linspace(0, TAU, N_ * 2 + 1)], .06, FB, 4 if L == 0 else 3, caps=False)
        t = prof[-1]; b.revolve([(t[0] + .1, 0), (t[0] + .1, lant), (t[0] + .35, lant), (.2, lant + 1.0), (.08, lant + 1.9), (0, lant + 2.0)], FB, 10 if L == 0 else 6, 'z', (x, 0, t[1] - .1))
    cup(0, 7.2, 5.6, 7.2, 1.0); [cup(s * 13.6, 5.6, 4.4, 5.4, .7) for s in (-1, 1)]
    for s in (-1, 1): # the links
        x0, x1 = s * 6.6, s * 8.6; q = [(0, 1.9, fl), (0, 1.9, 3.0)] + [(0, 1.9 * math.cos(t), 3.0 + 1.9 * math.sin(t)) for t in np.linspace(.3, math.pi - .3, 5)] + [(0, -1.9, 3.0), (0, -1.9, fl)]; [b.add([(x0, q[i][1], q[i][2]), (x1, q[i][1], q[i][2]), (x1, q[i + 1][1], q[i + 1][2]), (x0, q[i + 1][1], q[i + 1][2])], [(0, 1, 2, 3), (3, 2, 1, 0)], arch.pane((x0, q[i][1], q[i][2]), (1, 0, 0), 2, 2, GLT, 'liso')) for i in range(len(q) - 1)]; [b.tube([(x, y, zz) for _, y, zz in q], .06, FB, 4, caps=False) for x in (x0, x1)]; [P.solid((x0 + x1) / 2, e * 1.9, 0, 2.2, .15, 4) for e in (-1, 1)]
    for x, r in ((0, 7.2), (-13.6, 5.6), (13.6, 5.6)): # beds round the walls, palms and ferns
        nb = (18, 10, 5)[L]
        for i in range(nb):
            a = TAU * (i + .5) / nb
            if abs(math.sin(a)) < .42 or (x == 0 and math.sin(a) < -.85): continue
            p = (x + (r - 1.25) * math.cos(a), (r - 1.25) * math.sin(a)); C.blob((p[0], p[1], fl + .9 + .5 * (i % 3)), (.9, .9, .9 + .4 * (i % 3)), (12, 7, 4)[L], (.55, .9, 1.5)[L], np.array(hexc(('3f7a34', '5a8f3a', '2f6a3a', '7a9a3a')[i % 4])), np.array((p[0], p[1], fl)), np.array((2, 2, 3)), sway=.08, col2=np.array(hexc(('d9486a', 'f2c028', 'e87a2a')[i % 3])), p2=.12)
        L == 0 and b.revolve([(r - 2.1, fl), (r - 2.1, fl + .35), (r - 2.3, fl + .35), (r - 2.3, fl)], CO2, 24, 'z', (x, 0, 0))
    if L < 2:
        for x, h, r in ((0, 8.4, 2.4), (-13.6, 6., 1.8), (13.6, 6.4, 1.8)): b.tube([(x + .1, .2, fl), (x + .25, .1, h * .5), (x, 0, h)], [.24, .17, .13], Mat('7a6a52', .9), 8 if L == 0 else 5); [b.tube([(x, 0, h), (x + r * .55 * math.cos(a), r * .55 * math.sin(a), h + .8), (x + r * math.cos(a), r * math.sin(a), h - .1)], [.05, .035, .01], Mat('4a7a30', .8), 4) for a in np.arange(9) * TAU / 9]; [b.add([(x + r * f * math.cos(a) - .28 * math.sin(a) * e, r * f * math.sin(a) + .28 * math.cos(a) * e, h + .8 * math.sin(f * 2.9) - .12 * abs(e)) for f, e in ((.1, 0), (.5, -1), (1.02, 0), (.5, 1))], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat('4f8a34', .85)) for a in np.arange(9) * TAU / 9]; P.solid(x, 0, 0, .7, .7, h)
    P.cards = C.baked(); P.x['entra'] = 1; P.olho((0, -4, 2), (4, 0, 2), (-4, 0, 2), (-13.6, -2.5, 2), (13.6, -2.5, 2)); P.light((0, 0, 6), 'fff2d8', 14); [P.light((s * 13.6, 0, 5), 'fff2d8', 11) for s in (-1, 1)]; return P


def jardim_c(L):
    """A square of the French garden: clipped hedges that curl, beds of flowers, gravel."""
    P = Prefab(30, 30, 1., seed=26); b, rg = P.b, P.rg; b.add([(-15, -15, .03), (15, -15, .03), (15, 15, .03), (-15, 15, .03)], [(0, 1, 2, 3)], Mat('d9cdb0', .95)); n = (26, 12, 6)[L]
    def cerca(pts, w=.42, h=.55, m=HEDGE):
        for p, q in zip(pts, pts[1:]): d = np.subtract(q, p); l = math.hypot(*d); b.box(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, h / 2), (l + w * .7, w, h), m, .06 if L == 0 else 0, 1, rot=giro(0, 0, math.atan2(d[1], d[0])))
    [cerca([(sx * 14, sy * 2.2), (sx * 14, sy * 14), (sx * 2.2, sy * 14)]) for sx in (-1, 1) for sy in (-1, 1)]; FL = [Mat(c, .85) for c in ('d9304a', 'f2c028', 'f4f1ea', 'e8649a', '7a4fb0')]
    for sx in (-1, 1):
        for sy in (-1, 1):
            c = (sx * 8, sy * 8); cerca([(c[0] + (.6 + 4.1 * t) * math.cos(t * 7.5 + sx + sy), c[1] + (.6 + 4.1 * t) * math.sin(t * 7.5 + sx + sy)) for t in np.linspace(0, 1, n)], .34, .42); [b.sphere((c[0] + r * math.cos(a), c[1] + r * math.sin(a), .16), (.42, .42, .20), FL[(i + (sx > 0) * 2 + (sy > 0)) % 5], 4 if L < 2 else 3, 7 if L < 2 else 5) for i, a in enumerate(np.linspace(0, TAU, (22, 12, 6)[L], endpoint=False)) for r in (5.4,)]; L < 2 and b.revolve([(0, 1.9), (.35, 1.2), (.62, .4), (.5, 0)], HEDGE, 10, 'z', (sx * 12.6, sy * 12.6, 0))
    b.revolve([(3.4, 0), (3.4, .5), (3.0, .5), (3.0, .3), (0, .3)], CO, 24 if L == 0 else 12, 'z', (0, 0, 0)); b.revolve([(3.0, .38), (0, .38)], AGUA_, 24 if L == 0 else 12, 'z', (0, 0, 0)); L < 2 and b.revolve([(.5, .3), (.3, 1.0), (.9, 1.3), (.95, 1.4), (.2, 1.4), (.12, 2.0), (0, 2.1)], CO, 14, 'z', (0, 0, 0)); [b.tube([(.1 * math.cos(a), .1 * math.sin(a), 2.0), (.8 * math.cos(a), .8 * math.sin(a), 2.5), (1.7 * math.cos(a), 1.7 * math.sin(a), .4)], .03, Mat('dff0f4', .1), 4) for a in np.arange(8) * TAU / 8] if L == 0 else None; P.solid(0, 0, 0, 6, 6, .5); return P


# ------------------------------------------------------------------ the opera of wire
def opera_c(L):
    """Opera house of steel tubes and clear plastic in the middle of a quarry lake, open to visitors: stalls in a ring, a stage, the water below the floor."""
    R_ = 20.; P = Prefab(42, 42, 15, seed=27); b, rg = P.b, P.rg; z = 2.6; n = (32, 20, 12)[L]; b.revolve([(R_ + .6, z - .3), (R_ + .6, z), (0, z)], Mat('4a4e52', .7, .3), n, 'z', (0, 0, 0)); L < 2 and [b.tube([(r * math.cos(a), r * math.sin(a), -5), (r * math.cos(a), r * math.sin(a), z)], .2, TUBO, 6) for r, k in ((R_ - 1, 16), (R_ * .55, 8)) for a in np.arange(k) * TAU / k]; P.solid(0, 0, z - .6, 2 * R_ * .92, 2 * R_ * .92, .6); [P.solid(s * R_ * .94 * math.cos(a), R_ * .94 * math.sin(a) * 1, z - .6, 7, 7, .6, a) for a in np.arange(-3, 4) * .4 for s in (-1, 1)]
    pr = [(R_, z), (R_, z + 6.6)] + [(R_ * math.cos(t), z + 6.6 + 5.6 * math.sin(t)) for t in np.linspace(.2, math.pi / 2 - .12, (6, 4, 2)[L])]; CL = [arch.pane((0, 0, 0), (1, 0, 0), 2, 2, GLT, 'liso')]
    for i in range(n):
        a0, a1 = TAU * i / n, TAU * (i + 1) / n; am = (a0 + a1) / 2; porta = abs(am - 1.5 * math.pi) < .16 if L == 0 else abs(am - 1.5 * math.pi) < .2
        for j in range(len(pr) - 1):
            if j == 0 and porta: continue
            (r0, z0), (r1, z1) = pr[j], pr[j + 1]; b.add([(r0 * math.cos(a0), r0 * math.sin(a0), z0), (r0 * math.cos(a1), r0 * math.sin(a1), z0), (r1 * math.cos(a1), r1 * math.sin(a1), z1), (r1 * math.cos(a0), r1 * math.sin(a0), z1)], [(0, 1, 2, 3), (3, 2, 1, 0)], CL[0])
            if L == 0 or (L == 1 and i % 2 == 0): b.tube([(r0 * math.cos(a0), r0 * math.sin(a0), z0), (r1 * math.cos(a1), r1 * math.sin(a1), z1)], .05, TUBO, 4, caps=False); L == 0 and b.tube([(r0 * math.cos(a1), r0 * math.sin(a1), z0), (r1 * math.cos(a0), r1 * math.sin(a0), z1)], .05, TUBO, 4, caps=False)
        b.tube([(p[0] * math.cos(a0), p[0] * math.sin(a0), p[1]) for p in pr], .11, TUBO, 6 if L == 0 else 3, caps=False)
        if not porta: c = R_ * math.cos(math.pi / n); P.solid(c * math.cos(am), c * math.sin(am), z, .3, 2 * R_ * math.sin(math.pi / n), 7, am)
    [b.tube([(p[0] * math.cos(a), p[0] * math.sin(a), p[1]) for a in np.linspace(0, TAU, n + 1)], .09, TUBO, 5 if L == 0 else 3, caps=False) for p in (pr[1:] if L < 2 else pr[1:2])]
    G = Face(b, (-3.4, -R_ - 2.2, z), (1, 0, 0), L); L < 2 and ([b.tube([(s * 3.0, -R_ - 2.0, z), (s * 3.0, -R_ - 2.0, z + 4.0), (s * 3.0, -R_ + .2, z + 4.0)], .10, TUBO, 6) for s in (-1, 1)], b.box((0, -R_ - .9, z + 4.05), (6.4, 2.4, .12), TUBO)); G.box(.6, 4.1, 6.2, 4.95, .06, .14, TUBO); P.sign(G, .7, 4.17, 6.1, 4.88, .17, 'nome')
    b.box((0, 13.2, z + .55), (17, 8.4, 1.1), MAD, .03 if L == 0 else 0, 1); P.solid(0, 13.2, z, 17, 8.4, 1.1); L < 2 and [b.add([(s * 9.2, 9.6, z + 1.1), (s * 6.2, 10.4, z + 1.1), (s * 6.2, 10.4, z + 6.8), (s * 9.2, 9.6, z + 6.8)], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat('8a1f2a', .9)) for s in (-1, 1)]; b.box((0, 10.2, z + 7.1), (18.6, .3, .8), Mat('8a1f2a', .9)) if L < 2 else None
    PO = Mat('b5202a', .85)
    for k in range(6 if L == 0 else 3): # rows of seats that face the stage, with an aisle
        r = 6.2 + 2.0 * k * (1 if L == 0 else 2); m = int(r * 1.55); zz = z + .22 * k; k and b.revolve([(r - 1.0, 0), (r - 1.0, .22 * k), (r + 1.0, .22 * k)], Mat('3a3e42', .8, .2), 28, 'z', (0, 7.5, z)) if False else None
        for i in range(m):
            a = math.pi + .32 + (math.pi - .64) * (i + .5) / m
            if abs(a - 1.5 * math.pi) < 1.5 / r: continue
            c = (r * math.cos(a), 7.5 + r * math.sin(a))
            if math.hypot(*c) > R_ - 1.3: continue
            q = giro(0, 0, a + math.pi / 2); b.box((c[0], c[1], z + .42), (.62, .55, .12), PO, .04 if L == 0 else 0, 1, rot=q); b.box((c[0] + .28 * math.cos(a), c[1] + .28 * math.sin(a), z + .78), (.62, .10, .70), PO, .04 if L == 0 else 0, 1, rot=q)
    [P.solid(s * 7.4, -1.5, z, 8.6, 12.5, .85) for s in (-1, 1)]; P.x['entra'] = 1; P.olho((0, -15, z + 2), (0, -6, z + 2), (0, 4, z + 2), (12.5, 2, z + 2), (-12.5, 2, z + 2)); [P.light((x, 11, z + 6), c, 12) for x, c in ((-5, 'ffb0c0'), (5, 'b0d0ff'))]; P.light((0, -4, z + 8), 'ffe8c8', 16); P.light((0, -R_ - 4, z + 3), 'ffe8c8', 10); return P


def ponte_o(L):
    """Ten metres of the footbridge to the opera: tubes above, below and on both sides."""
    P = Prefab(4.4, 10, 6.6, seed=28); b = P.b; z = 2.6; b.box((0, 0, z - .06), (3.4, 10.02, .12), Mat('6a6e72', .6, .4)); P.solid(0, 0, z - .5, 3.4, 10.02, .5); [P.solid(s * 1.75, 0, z, .12, 10, 1.3) for s in (-1, 1)]; ar = [(1.75 * math.cos(t), z + 1.2 + 1.9 * math.sin(t)) for t in np.linspace(0, math.pi, 9 if L == 0 else 5)]
    [b.tube([(1.75, y, z), *[(x, y, zz) for x, zz in ar], (-1.75, y, z)], .06, TUBO, 5 if L == 0 else 3, caps=False) for y in np.linspace(-5, 5, 5 if L < 2 else 2)]; [b.tube([(s * 1.75, -5, z + h), (s * 1.75, 5, z + h)], .04, TUBO, 4 if L == 0 else 3, caps=False) for s in (-1, 1) for h in ((.4, .8, 1.15) if L < 2 else (1.15,))]; [b.tube([(x, -5, zz), (x, 5, zz)], .04, TUBO, 3, caps=False) for x, zz in (ar[2::2] if L == 0 else ar[2:3])]; [b.tube([(s * 1.3, y, -6), (s * 1.3, y, z)], .13, TUBO, 5) for s in (-1, 1) for y in (0,)]; return P


# ------------------------------------------------------------------ the eye
def olho_c(L):
    """The museum everybody calls the Eye: a great lens of dark glass on a yellow pillar, a white ramp that curls up to it over the water."""
    P = Prefab(64, 24, 27, seed=29); b = P.b; n = (40, 20, 10)[L]; a_, c_ = 31., 9.0; zc = 17.; D = 9.; up = lambda x: c_ * (1 - (x / a_) ** 2); lo = lambda x: -c_ * .78 * (1 - (x / a_) ** 2); X = np.linspace(-a_ + 1.1, a_ - 1.1, n + 1); BC = Mat('f7f7f4', .45); GE = Mat('10151b', .06, .3)
    for f, m, e in ((lambda x: up(x), BC, 1), (lambda x: lo(x), BC, -1)): b.grid(np.array([[(x, y, zc + f(x)) for x in X] for y in (-D, D)]), m, flip=e < 0)
    [b.add([(s * (a_ - 1.1), -D, zc + up(a_ - 1.1)), (s * (a_ - 1.1), D, zc + up(a_ - 1.1)), (s * (a_ - 1.1), D, zc + lo(a_ - 1.1)), (s * (a_ - 1.1), -D, zc + lo(a_ - 1.1))], [(0, 1, 2, 3), (3, 2, 1, 0)], BC) for s in (-1, 1)] # blunt corners
    for s in (-1, 1): # the glass, framed by a white rim
        y = s * (D - .8); V = [(x, y, zc + max(up(x) - .5, .02)) for x in X] + [(x, y, zc + min(lo(x) + .4, -.02)) for x in X[::-1]]; m = len(V); b.add(V, [tuple(range(m))[:: 1 if s < 0 else -1]], GE); yo = s * D; L < 2 and [b.tube([(x, y - s * .02 + s * .1, zc + lo(x) + .4), (x, y + s * .1, zc + up(x) - .5)], .05, Mat('3a424a', .3, .6), 3, caps=False) for x in X[2:-2:2]]; [b.grid(np.array([[(x, yy, zc + g(x) - q * h_) for x in X] for yy, h_ in ((yo, 0), (yo, .55), (y, .55))]), BC, flip=(s * q) > 0) for g, q in ((up, 1), (lo, -1))]; [b.grid(np.array([[(x, yy, zc + g(x) - q * h_) for x in X] for yy, h_ in ((yo, 0), (yo, .55), (y, .55))]), BC, flip=(s * q) < 0) for g, q in ((up, 1), (lo, -1))]
    b.box((0, 0, 5.2), (10, 12, 10.4), AMA, .1 if L == 0 else 0, 1); F = Face(b, (-5, -6, 0), (1, 0, 0), L); L < 2 and [F.b.tube([F.p(1.2 + i * .55, 1.5 + 1.1 * math.sin(i * 1.1), .04), F.p(1.5 + i * .55, 4.6 + 1.6 * math.cos(i * .9), .04), F.p(2.0 + i * .5, 7.8 + .8 * math.sin(i), .04)], .06, PRETO, 4) for i in range(11)]; P.solid(0, 0, 0, 10, 12, 10.4); P.solid(0, 0, 10.4, 44, 18, 13); P.solid(0, 0, 13, 58, 18, 8); b.box((0, 0, .12), (52, 34, .24), CO); b.box((0, 0, .26), (48, 30, .04), AGUA_); P.solid(0, 0, 0, 10, 40, .28)
    R0 = [(-24 + 19 * t, -12.5 - 5.5 * math.sin(t * math.pi), .3 + 4.6 * t) for t in np.linspace(0, 1, 17 if L < 2 else 7)]; Q = np.array([[(x + o * .2, y + o * 1.4, zz) for x, y, zz in R0] for o in (-1, 1)]); b.grid(Q, BC, flip=False); b.grid(Q - (0, 0, .28), BC, flip=True); b.grid(np.array([[tuple(p) for p in Q[0]], [tuple(p + (0, 0, .95)) for p in Q[0]]]), BC); b.grid(np.array([[tuple(p) for p in Q[0]], [tuple(p + (0, 0, .95)) for p in Q[0]]]), BC, flip=True); P.light((0, -14, 3), 'fff2d8', 14); return P


# ------------------------------------------------------------------ houses of the immigrants, coati, boat
def polo(L, k):
    """Log house of the Polish settlers, with a lace of wood along the eaves: dovetailed trunks, a porch, painted shutters. k: 0 logs, 1 and 2 painted boards."""
    w, d = ((9.4, 10.), (8.4, 10.5), (10.6, 10.))[k]; H, ris = 3.3, (3.6, 3.4, 3.8)[k]; P = Prefab(w + 1, d + 3, H + ris + .8, seed=41 + k); b, rg = P.b, P.rg; z0 = .35; b.box((0, 0, z0 / 2 - .2), (w, d, z0 + .4), STONED); Fs = faces(b, w, d, 0, 0, z0); M = WALL; CJ = Mat(('2f6f8a', '7a2f2a', '2f6b45')[k], .7)
    for q, F in enumerate(Fs):
        h = [(F.L * .5 - .5, .02, F.L * .5 + .5, 2.2, 0)] if q == 0 else []; jn = [(x - .5, .85, x + .5, 2.15, 0) for x in ((F.L * .2, F.L * .8) if q == 0 else (F.L * .28, F.L * .72))]
        if k: F.wall(0, 0, F.L, H, h + jn, M, L, .12); L == 0 and [F.box(x, .02, x + .05, H - .05, 0, .02, M) for x in np.arange(.3, F.L, .42) if not any(a - .1 < x < c + .1 for a, _, c, _, _ in h + jn)]
        else:
            F.wall(0, 0, F.L, H, h + jn, TORA_[0], L, .16)
            if L < 2:
                nl = 9
                for i in range(nl):
                    zz = H * (i + .5) / nl; x = 0.
                    for a, z_, c, t, _ in sorted(h + jn) + [(F.L, 0, F.L, 9, 0)]:
                        if (z_ < zz < t) or a == F.L: a - x > .1 and b.tube([F.p(x - (.28 if x == 0 else 0), zz, .02), F.p(a + (.28 if a == F.L else 0), zz, .02)], H / nl * .54, TORA_[i % 2], 7 if L == 0 else 4); x = c
        for a in h: F.door(*a[:4], CJ, L, .12, 2, 0, 1)
        for a in jn: F.glaze(*a[:4], rg, L, .12, 2, 2, WHITE, .05); L < 2 and [F.box(x0, a[1] - .02, x0 + .46, a[3] + .02, .02, .07, CJ) for x0 in (a[0] - .5, a[2] + .04)]
        L < 2 and [F.box(a[0] - .08, a[1] - .1, a[2] + .08, a[1], 0, .12, WHITE) for a in jn]
    arch.WALL, w0 = (Mat('f0e2c0', .85) if not k else WALL), arch.WALL; arch.hip_roof(b, w, d, z0 + H, ris, TILE if k != 1 else Mat('5a4a40', .9), 0, 0, .6, L, True, MAD2); arch.WALL = w0; y0 = -d / 2 - 2.0
    b.box((0, -d / 2 - 1.05, z0 / 2 - .2), (w, 2.1, z0 + .4), STONED); P.solid(0, -d / 2 - 1.05, 0, w, 2.1, z0); [b.tube([(x, y0, z0), (x, y0, 2.75)], .07, WHITE if k else TORA_[1], 6 if L == 0 else 4) for x in np.linspace(-w / 2 + .2, w / 2 - .2, 4)]; b.add([(-w / 2 - .4, y0 - .35, 2.72), (w / 2 + .4, y0 - .35, 2.72), (w / 2 + .4, -d / 2 + .1, 3.5), (-w / 2 - .4, -d / 2 + .1, 3.5)], [(0, 1, 2, 3)], TILE if k != 1 else Mat('5a4a40', .9)); b.add([(-w / 2 - .4, y0 - .35, 2.66), (w / 2 + .4, y0 - .35, 2.66), (w / 2 + .4, -d / 2 + .1, 3.44), (-w / 2 - .4, -d / 2 + .1, 3.44)], [(3, 2, 1, 0)], MAD2)
    if L < 2: # the lace
        m = int((w + .8) / (.3 if L == 0 else .6)); R1 = Face(b, (-w / 2 - .4, y0 - .36, 2.72), (1, 0, 0), L); u = (w + .8) / m; [b.add([R1.p(u * i, .04, 0), R1.p(u * i, -.12, 0), R1.p(u * (i + .5), -.34, 0), R1.p(u * (i + 1), -.12, 0), R1.p(u * (i + 1), .04, 0)], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], WHITE) for i in range(m)]; [b.tube([(x, y0, z0 + .85), (x + (w - .4) / 3 * .98, y0, z0 + .85)], .035, WHITE, 4) for x in (-w / 2 + .2, w / 2 - .2 - (w - .4) / 3)]; S0_ = Face(b, (-w / 2, -d / 2 - .62, z0 + H), (1, 0, 0), L)
        for s in (-1, 1): mm = 14 if L == 0 else 7; [b.add([(s * (w / 2 + .6) * (1 - t), -d / 2 - .63, z0 + H - ris * .6 / (w / 2) + (ris + ris * .6 / (w / 2)) * t - q) for t, q in ((i / mm, -.02), ((i + 1) / mm, -.02), ((i + 1) / mm, .16), ((i + .5) / mm, .36), (i / mm, .16))], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], WHITE) for i in range(mm)]
    b.box((w * .26, d * .2, H + ris * .75), (.8, .8, ris * .9), Mat('9a5238', .9)); P.solid(0, 0, 0, w, d, H + 1.6); P.light((0, y0 + .6, 2.4), 'ffd9a0', 6); return P


def quati(L):
    """Coati, tail in the air, counting how many biscuits you carry."""
    import sdf as S; P = Prefab(.4, 1.1, .8, seed=31); P.x['air'] = 1
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; corpo = S.union([S.ell(p, (0, .235, .0), (.085, .095, .20)), S.ell(p, (0, .245, -.14), (.090, .100, .11)), S.ell(p, (0, .245, .14), (.078, .090, .10))], .05); pesc = S.cone(p, (0, .27, .19), (0, .315, .29), .062, .050); cab = S.union([S.ell(p, (0, .325, .315), (.052, .048, .058)), S.cone(p, (0, .312, .34), (0, .278, .455), .036, .015), S.ell(p, (0, .276, .462), (.014, .012, .012))], .025); or_ = S.ell(ax, (.042, .372, .285), (.017, .020, .009)); rabo = S.chain(p, [(0, .30, -.235), (0, .40, -.33), (0, .56, -.36), (0, .70, -.32), (0, .76, -.27)], [.034, .032, .029, .024, .013], .02)
        pf = S.chain(ax, [(.055, .20, .13), (.058, .10, .14), (.056, .022, .145), (.056, .014, .175)], [.034, .022, .016, .018], .015); pt = S.chain(ax, [(.058, .21, -.15), (.066, .13, -.11), (.062, .075, -.175), (.060, .018, -.16), (.060, .013, -.125)], [.046, .028, .018, .016, .018], .015); d = S.union([corpo, pesc], .05); d = S.union([d, cab], .035); d = S.union([d, pf, pt, rabo], .025); return S.union([d, or_], .008) + S.noise(p, 60, 3) * .0012
    def look(p, n):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; j = S.noise(p, 9, 4); rab = Fe.step(-.225, -.255, z); an = rab * Fe.step(-.15, .25, np.sin((y * 1.0 - z * .55) * 58)); foc = Fe.step(.335, .37, z); olho = np.exp(-(((y - .333) / .009) ** 2 + ((z - .352) / .009) ** 2)) * Fe.step(.030, .036, x); masc = np.exp(-(((y - .345) / .016) ** 2 + ((z - .345) / .02) ** 2)) * Fe.step(.02, .03, x); return Fe.tint('8a5a34', (.5 + .5 * j, '6f4527'), (Fe.step(-.2, -.8, n[:, 1]) * .7, 'c99a68'), (an, '2a1d14'), (foc, '3a2a20'), (masc, 'e8dcc6'), (Fe.step(.075, .035, y), '2a1d14'), (Fe.step(.452, .460, z), '0f0b08'), (olho, '0a0806')), np.full(len(p), .85)
    Fe.fur(P, f, (-.16, -.004, -.42), (.16, .82, .50), L, look, (6200, 1300, 260)); escala(P, 1.35); return P


def bote_c(L):
    """The rubber boat that goes under the falls: orange tubes with a grab line, six rows of benches, a console and two engines, ponchos not included."""
    P = Prefab(3.4, 11.2, 2.6, seed=32); b = P.b; LA = Mat('e8641c', .5); PR_ = Mat('23282c', .7); EST = Mat('2f5fa0', .8); B0 = L == 0; n = (12, 8, 5)[L]; m = (46, 22, 12)[L]
    ctl = np.array([(-1.36, 5.3, .56), (-1.38, 2.6, .54), (-1.38, 0, .53), (-1.36, -2.2, .56), (-1.24, -3.7, .66), (-.86, -4.8, .84), (0, -5.32, 1.0), (.86, -4.8, .84), (1.24, -3.7, .66), (1.36, -2.2, .56), (1.38, 0, .53), (1.38, 2.6, .54), (1.36, 5.3, .56)], float)
    def cr(t): # through the points, smooth
        k = min(int(t), len(ctl) - 2); f = t - k; p0, p1, p2, p3 = ctl[max(k - 1, 0)], ctl[k], ctl[k + 1], ctl[min(k + 2, len(ctl) - 1)]; return .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3)
    A = np.array([cr(t) for t in np.linspace(0, len(ctl) - 1, m + 1)]); b.tube(A, .37, LA, n)
    for s in (-1, 1): b.revolve([(.37, 0), (.33, .22), (.2, .42), (0, .52)], LA, n, 'y', (s * 1.36, 5.3, .56))
    c = A[:, :2].mean(0); fora = A.copy(); d = np.stack([np.gradient(A[:, 1]), -np.gradient(A[:, 0])], 1); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; d *= np.sign((d * (A[:, :2] - np.c_[np.zeros(len(A)), np.clip(A[:, 1], -3.6, 9)])).sum(1))[:, None]
    if L < 2: q = A.copy(); q[:, :2] += d * .36; q[:, 2] -= .10; b.tube(q, .045, PR_, 5 if B0 else 3) # rubbing strake
    if B0: # the grab line, held every metre
        q = A.copy(); q[:, :2] += d * .18; q[:, 2] += .345 - .05 * np.abs(np.sin(np.arange(len(q)) * math.pi / 3)); b.tube(q, .012, BR, 4); [b.box(q[k] - (0, 0, .02), (.09, .12, .05), PR_, .01, 1, giro(0, 0, math.atan2(d[k][1], d[k][0]))) for k in range(0, len(q), 3)]
    dn = A.copy(); dn[:, :2] -= d * .20; dn[:, 2] = 1.10; k = len(dn); b.add(dn, [tuple(range(k))], Mat('5a5f63', .85)); b.add([(*p[:2], .30) for p in dn], [tuple(range(k))[::-1]], PR_); b.grid(np.array([[(*p[:2], .30) for p in dn], [(*p[:2], 1.10) for p in dn]]), PR_, flip=True); b.add([(dn[0][0], dn[0][1], .3), (dn[-1][0], dn[-1][1], .3), (dn[-1][0], dn[-1][1], 1.1), (dn[0][0], dn[0][1], 1.1)], [(0, 1, 2, 3), (3, 2, 1, 0)], PR_)
    if B0: [b.box((0, y, 1.104), (2.1, .05, .012), PR_) for y in np.arange(-3.3, 5., .5)]; [text(b, 'CAPETINHA', .20, BR, M4(np.c_[[0, s, 0], [-s * .60, 0, .80], [s * .80, 0, .60]], (s * (1.38 + .385 * .80), 2.0, .54 + .385 * .60))) for s in (-1, 1)]
    for y in (-3.85, -2.35, -.85, .65, 2.15, 3.65): L < 2 and [(b.box((s * .72, y, 1.545), (.95, .40, .08), EST, .03 if B0 else 0, 2), b.box((s * .72, y + .22, 1.84), (.95, .06, .52), EST, .025 if B0 else 0, 2, giro(-.10, 0, 0)), b.box((s * .72, y, 1.31), (.66, .26, .42), PR_, .02 if B0 else 0, 1), B0 and b.tube([(s * .72 - .42, y - .30, 1.12), (s * .72 - .42, y - .30, 1.92), (s * .72 + .42, y - .30, 1.92), (s * .72 + .42, y - .30, 1.12)], .02, ACO, 5) if y > -3.8 else None) for s in (-1, 1)]
    b.box((0, 4.72, 1.62), (1.30, .56, 1.04), BR, .08 if B0 else 0, 2); b.box((0, 4.48, 2.36), (1.24, .04, .52), Mat('3b5964', .05, 0, 'glass'), 0, 1, giro(.28, 0, 0)); L < 2 and [b.tube([(s * 1.02, 5.05, 1.1), (s * 1.02, 5.0, 2.55), (s * .9, 4.95, 2.70), (0, 4.95, 2.74)], .035, ACO, 6 if B0 else 4) for s in (-1, 1)]
    for s in (-1, 1): b.box((s * .48, 5.62, 1.42), (.44, .62, .50), PR_, .12 if B0 else 0, 3); b.box((s * .48, 5.66, .62), (.20, .30, 1.2), PR_, .05 if B0 else 0, 1); B0 and b.box((s * .48, 5.62, 1.50), (.452, .632, .06), LA, .1, 2)
    P.solid(0, 0, .1, 3.2, 10.4, 1.1); return P


REG = dict(catar_a=lambda L: catar(L, 0), catar_b=lambda L: catar(L, 1), catar_g=lambda L: catar(L, 2), rio_c=rio_c, passar_c=passar, mirante_c=mirante_c, tubo_c=tubo_c, biart_a=lambda L: biart(L, True), biart_b=lambda L: biart(L, False), estufa_c=estufa_c, jardim_c=jardim_c, opera_c=opera_c, ponte_o=ponte_o, olho_c=olho_c, **{f'polo_{"abc"[k]}': (lambda k: lambda L: polo(L, k))(k) for k in range(3)}, quati=quati, bote_c=bote_c, placa_c=placa_d)
if __name__ == '__main__': arch.run(REG, ('catar_a', 'catar_b', 'catar_g', 'rio_c', 'estufa_c'))
