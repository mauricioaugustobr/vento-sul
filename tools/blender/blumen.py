"""Blumenópolis: a roller coaster and a great wheel, the gate of the park, a town hall like a small castle, the hall of the beer festival, half-timbered houses, a giant fig tree on crutches, lace on the line, grey dolphins and the net of the fishermen who work with them."""
import json, os
from comum import *
import arch, feira as Fe
from flora import Cards
from carkit import M4
from props import text
from ouroalto import moldura, rodape
from neblina import interior, enx, barra, madeiramento, floreira, MAD, MAD2, PED, PED2, TILED, FLOR, OURO, hexc
from boto import coluna_c
from pantanal import mesa_p, escala
from lencois import giro, telha, PRETO
import montanha

TAU = 2 * math.pi; BR = Mat('efeae0', .72); BR2 = Mat('f6f3ea', .6); VERM = Mat('c8281c', .35, .1); AMA = Mat('f2c01c', .4); AZ = Mat('2456a8', .4); VDE = Mat('2f8a4f', .5); ACO = Mat('9aa2a6', .4, .7); TUBO = Mat('2c3034', .5, .4); LAMP_ = Mat('fff2d0', .2, 0, 'lamp'); ARDO = Mat('3f474d', .75); PINK = Mat('e86a9a', .5); CREME = Mat('f3e6c4', .7); LAJE = Mat('8d8a84', .92); PAL = Mat('b98a52', .75); PAL2 = Mat('8a5f3a', .8)
HERA = Mat('3f6a2e', .9); LUZ = [Mat(c, .3, 0, 'lamp') for c in ('ffd24a', 'ff5a6a', '5ad2ff', '7dff8a')]


# ------------------------------------------------------------------ the roller coaster
def trilho(L):
    """The whole track: two rails on ties that spring from a spine, and the columns under it. The way comes from montanha.py."""
    X, T, up, ds, sk = montanha.caminho(); n = len(X); P = Prefab(176, 84, 40, seed=1); b = P.b; VT, BT = Mat('c8281c', .38, .25), Mat('e8e4da', .45, .2); R = np.cross(T, up); pas = (1, 2, 4)[L]; I = np.arange(0, n, pas); I = np.r_[I, I[0]]
    if L == 0: I = np.array([i for i in range(n) if i % 2 == 0 or np.linalg.norm(T[(i + 2) % n] - T[i - 2]) > .22] + [0])
    for s in (-1, 1): b.tube([tuple(X[i] + R[i] * s * .55) for i in I], .075, BT, (6, 4, 3)[L], caps=False)
    b.tube([tuple(X[i] - up[i] * .62) for i in I], .21, VT, (8, 5, 3)[L], caps=False)
    if L < 2:
        for i in range(0, n, 1 if L == 0 else 3): c = X[i] - up[i] * .55; [b.tube([tuple(c), tuple(X[i] + R[i] * s * .55)], .05, VT, 4 if L == 0 else 3, caps=False) for s in (-1, 1)]
    a, c = int(sk[8] / ds), int(sk[12] / ds)
    if L < 2: b.tube([tuple(X[i] - up[i] * .12) for i in range(a, c, 2 if L == 0 else 5)], .05, TUBO, 4, caps=False)
    if L == 0: # stairs beside the chain
        q = [X[i] + R[i] * 1.15 - up[i] * .25 for i in range(a, c, 1)]; [b.box(tuple(p), (.36, .8, .05), ACO) for p in q[::1]]; b.tube([tuple(p + (0, .42 if False else 0, 1.0) + R[a] * .42) for p in q[::4]], .025, ACO, 4); [b.tube([tuple(p + R[a] * .42), tuple(p + R[a] * .42 + (0, 0, 1.0))], .02, ACO, 4) for p in q[::4]]
    # columns: every ten metres, one or two legs, never through the rails below
    G = X - up * .62; livre = lambda x, y, z: all(not (abs(X[k][0] - x) < 2.3 and abs(X[k][1] - y) < 2.3 and X[k][2] < z - 2.2) for k in range(0, n, 2)); i = 6
    while i < n - 3:
        ok = None
        for q in (0, 1, -1, 2, -2, 3, -3):
            k = (i + q) % n; p = G[k]
            if up[k][2] > .25 and livre(p[0], p[1], p[2]): ok = k; break
        i += 11
        if ok is None: continue
        p = G[ok]; h = p[2]
        if h < .9: b.box((p[0], p[1], h / 2), (.7, .7, max(.2, h)), LAJE); continue
        r = .16 + min(.14, h * .005); b.tube([(p[0], p[1], 0), tuple(p)], r, BT, (10, 6, 4)[L]); L < 2 and b.box((p[0], p[1], .12), (1.3, 1.3, .24), LAJE); P.solid(p[0], p[1], 0, .5, .5, min(h, 6))
        if h > 13: # two slanting legs
            d = np.array((R[ok][0], R[ok][1])); d /= np.linalg.norm(d) + 1e-9
            for s in (-1, 1):
                f = p[:2] + d * s * h * .24
                if livre(f[0], f[1], h * .5): b.tube([(f[0], f[1], 0), (p[0], p[1], h * .86)], .15, BT, (8, 5, 3)[L]); L < 2 and b.box((f[0], f[1], .12), (1.1, 1.1, .24), LAJE); P.solid(f[0], f[1], 0, .5, .5, 3)
    # the loop hangs between two masts
    ia, ib = (int(sk[k] / ds) for k in montanha.LACO); j = ia + int(X[ia:ib, 2].argmax()); t = X[j]
    for s in (-1, 1): b.tube([(t[0], t[1] + s * 6.2, 0), (t[0], t[1] + s * 1.6, t[2] + .4), (t[0], t[1], t[2] + .75)], .24, BT, (10, 6, 4)[L]); P.solid(t[0], t[1] + s * 6.0, 0, .7, .7, 6)
    P.x['air'] = 1; return P


def estacao(L):
    """The station: two platforms, a roof like a circus tent and the name in light bulbs. Origin like the track."""
    P = Prefab(34, 14, 9, seed=2); b = P.b; x0, x1, y = -18., 14., -40.; cx, w = (x0 + x1) / 2, x1 - x0; z = 1.62
    for s, d in ((1, 3.6), (-1, 2.4)): b.box((cx, y + s * (1.05 + d / 2), z / 2), (w, d, z), PAL2, .03 if L == 0 else 0, 1); b.box((cx, y + s * (1.05 + d / 2), z + .01), (w, d, .05), PAL); P.solid(cx, y + s * (1.05 + d / 2), 0, w, d, z + .03); L < 2 and [b.box((cx, y + s * (1.05 + (d if s < 0 else .06)), z + 1.0), (w, .06, .07), ACO) for _ in (0,) if s < 0]; s < 0 and P.solid(cx, y - 1.05 - d, z, w, .15, 1.1)
    for x in np.arange(x0 + 1.4, x1, 2.6) if L < 2 else (): b.tube([(x, y - 3.4, z), (x, y - 3.4, z + 1.0)], .03, ACO, 5)
    n = 6; b.box((x1 + 1.6, y + 2.85, z / 2 - .1), (.01, .01, .01), PAL); [(b.box((x1 + .25 + .42 * i, y + 2.85, (z - .27 * (i + 1)) / 2), (.42, 3.6, max(.05, z - .27 * (i + 1))), PAL2), P.solid(x1 + .25 + .42 * i, y + 2.85, 0, .42, 3.6, z - .27 * (i + 1))) for i in range(5)]
    [(b.box((x0 - .25 - .42 * i, y + 2.85, (z - .27 * (i + 1)) / 2), (.42, 3.6, max(.05, z - .27 * (i + 1))), PAL2), P.solid(x0 - .25 - .42 * i, y + 2.85, 0, .42, 3.6, z - .27 * (i + 1))) for i in range(5)]
    X = np.linspace(x0 + .8, x1 - .8, 6)
    for x in X:
        for yy in (y - 3.2, y + 4.4): b.tube([(x, yy, z), (x, yy, 5.2)], .11, BR2, 10 if L == 0 else 5); L == 0 and b.sphere((x, yy, 5.25), .18, AMA, 6, 10); P.solid(x, yy, z, .25, .25, 3.4)
    m = 24 if L == 0 else 12 if L == 1 else 6
    for i in range(m): # striped canvas
        a, c = x0 - .4 + (w + .8) * i / m, x0 - .4 + (w + .8) * (i + 1) / m; Q = [(-4.6, 5.0), (-1.6, 6.7), (.6, 7.5), (2.8, 6.7), (5.8, 5.0)]; b.grid(np.array([[(a, y + q, h) for q, h in Q], [(c, y + q, h) for q, h in Q]]), VERM if i % 2 else BR2); b.grid(np.array([[(a, y + q, h - .05) for q, h in Q], [(c, y + q, h - .05) for q, h in Q]]), BR, flip=True)
        if L < 2: b.add([(a, y - 4.6, 5.0), (c, y - 4.6, 5.0), ((a + c) / 2, y - 4.6, 4.5)], [(0, 1, 2), (2, 1, 0)], AMA if i % 2 else AZ); b.add([(a, y + 5.8, 5.0), (c, y + 5.8, 5.0), ((a + c) / 2, y + 5.8, 4.5)], [(0, 1, 2), (2, 1, 0)], AMA if i % 2 else AZ)
    F = Face(b, (x1 - 2, y + 6.0, 0), (-1, 0, 0), L); F.box(3, 5.2, w - 7, 7.2, 0, .3, AZ); P.sign(F, 3.4, 5.45, w - 7.4, 6.95, .34, 'nome'); L < 2 and [b.sphere(F.p(u, h, .32), .09, LUZ[k % 4], 3, 5) for k, (u, h) in enumerate([(u, h) for u in np.linspace(3.1, w - 7.1, 22 if L == 0 else 9) for h in (5.28, 7.12)])]
    [P.light((x, y + .6, 6.2), 'ffe2a8', 9) for x in (-10, 6)]; P.x['air'] = 1; return P


def carrinho(L, frente):
    """A car with two rows: rail wheels, a tub of painted steel, bars over the knees. Origin on the rails, front towards -y."""
    P = Prefab(1.7, 2.7, 1.5, seed=3); b = P.b; B0 = L == 0; CO_ = VERM; b.box((0, 0, .17), (1.30, 2.62, .10), TUBO, .02 if B0 else 0, 1); perfil = [(-1.32, .30, .62), (-1.24, .22, .86), (-.95, .20, .95), (-.2, .20, .82), (.25, .20, .92), (.95, .20, .86), (1.28, .24, 1.02), (1.32, .30, .98)]
    if frente: perfil = [(-1.85, .42, .56), (-1.70, .30, .74), (-1.35, .22, .90)] + perfil[2:]
    for s in (-1, 1):
        lw = lambda y: .76 if not frente or y > -1.2 else .76 - (abs(y) - 1.2) * .55; O = np.array([[(s * (lw(y) - .10), y, z0), (s * lw(y), y, z0 + .12), (s * (lw(y) + .02), y, (z0 + z1) / 2), (s * (lw(y) - .02), y, z1 - .05), (s * (lw(y) - .07), y, z1), (s * (lw(y) - .13), y, z1 - .02), (s * (lw(y) - .14), y, .24)] for y, z0, z1 in perfil]); b.grid(O, CO_, flip=s < 0); B0 and b.tube([(s * (lw(y) + .035), y, z0 + (z1 - z0) * .55) for y, z0, z1 in perfil], .022, AMA, 5)
    y, z0, z1 = perfil[0]; w0 = lw(y); b.add([(-w0, y, z0), (w0, y, z0), (w0, y, z1), (-w0, y, z1)], [(0, 1, 2, 3)], CO_); y, z0, z1 = perfil[-1]; b.add([(-.76, y, z0), (.76, y, z0), (.76, y, z1), (-.76, y, z1)], [(3, 2, 1, 0)], CO_)
    if frente: b.grid(np.array([[(-lw(y) + .1, y, z1), (0, y, z1 + .10), (lw(y) - .1, y, z1)] for y, _, z1 in perfil[:4]]), CO_); B0 and [b.sphere((s * .36, -1.84, .60), (.11, .06, .11), LAMP_, 5, 8) for s in (-1, 1)]; B0 and text(b, '*', .5, AMA, M4(np.c_[[1, 0, 0], [0, -.5, .86], [0, -.86, -.5]], (0, -1.46, 1.02)))
    for y in (-.52, .62): # seat, back, bar
        b.box((0, y, .60), (1.24, .46, .15), TUBO, .04 if B0 else 0, 2); b.box((0, y + .26, .98), (1.24, .12, .82), TUBO, .05 if B0 else 0, 2); L < 2 and [b.box((s * .37, y + .19, 1.34), (.30, .10, .22), VERM, .04 if B0 else 0, 2) for s in (-1, 1)]; L < 2 and b.tube([(-.56, y + .14, .66), (-.56, y - .22, .95), (.56, y - .22, .95), (.56, y + .14, .66)], .032, AMA, 7 if B0 else 4)
    for s in (-1, 1): # wheels above and below the rail
        for y in (-.85, .85): b.revolve([(0, -.05), (.12, -.05), (.13, 0), (.12, .05), (0, .05)], TUBO, 12 if B0 else 6, 'x', (s * .55, y, .12)); L < 2 and (b.revolve([(0, -.04), (.08, -.04), (.08, .04), (0, .04)], TUBO, 10 if B0 else 5, 'x', (s * .55, y, -.16)), b.box((s * .70, y, .0), (.05, .16, .46), ACO))
    P.solid(0, 0, .1, 1.5, 2.6, .9); P.x['air'] = 1; return P


# ------------------------------------------------------------------ the great wheel
RG = 27.; RP = 28.4; NG = 24  # rim, pins of the gondolas, how many


def aro(L):
    """The turning part: two rims, spokes like those of a bicycle, a hub and strings of coloured lights. Axis along y, origin in the hub."""
    P = Prefab(2 * RP + 1, 3.4, 2 * RP + 1, seed=4); b = P.b; m = (96, 48, 24)[L]; W = 1.25; C = lambda a, r, y: (r * math.sin(a), y, -r * math.cos(a))
    for s in (-1, 1): [b.tube([C(TAU * i / m, r, s * W) for i in range(m + 1)], t, BR2, (6, 4, 3)[L], caps=False) for r, t in ((RG, .16), (RG - 1.7, .11))]
    for i in range(NG): a = TAU * i / NG; b.tube([C(a, RG, -W), C(a, RG, W)], .10, BR2, (6, 4, 3)[L]); [(b.tube([C(0, 0, s * 1.9), C(a, RG - 1.7, s * W)], .045 if L < 2 else .07, ACO, 4 if L == 0 else 3, caps=False), L < 2 and b.tube([C(a, RG - 1.7, s * W), C(a + TAU / NG, RG, s * W)], .06, BR2, 4 if L == 0 else 3, caps=False)) for s in (-1, 1)]
    for i in range(NG): # arms that hold the pins outside the rim
        a = TAU * i / NG; [b.tube([C(a + e * .045, RG, s * W), C(a, RP, s * 1.18)], .07, BR2, 5 if L == 0 else 3, caps=False) for s in (-1, 1) for e in (-1, 1)]; b.tube([C(a, RP, -1.3), C(a, RP, 1.3)], .07, ACO, 6 if L == 0 else 3)
    b.revolve([(0, -2.5), (.8, -2.5), (1.1, -2.2), (1.1, 2.2), (.8, 2.5), (0, 2.5)], AZ, 20 if L == 0 else 10, 'y', (0, 0, 0)); [b.revolve([(0, s * 1.5), (2.4, s * 1.5), (2.4, s * 1.75), (0, s * 1.75)], VERM, 24 if L == 0 else 12, 'y', (0, 0, 0)) for s in (-1, 1)]
    if L < 2: [[b.box(C(TAU * i / NG, r, s * (W + .1 + (RG - r) * .02)), (.15, .05, .15), LUZ[(i + j) % 4]) for j, r in enumerate(np.linspace(5, RG - 1, 9 if L == 0 else 5))] for i in range(NG) for s in (-1, 1)]
    [[b.box(C(TAU * (i + .5) / 72, RG + .02, s * (W + .14)), (.18, .05, .18), LUZ[(i // 3) % 4]) for i in range(0, 72, 1 if L < 2 else 3)] for s in (-1, 1)]; P.x['air'] = 1; return P


def pes(L):
    """What the wheel stands on: two tall frames like the letter A, a platform with steps, a ticket booth. Origin on the ground under the hub, axis along y."""
    P = Prefab(26, 13, 35, seed=5); b = P.b; H = RP + 3.05
    for s in (-1, 1):
        for k in (-1, 1): b.tube([(k * 11.5, s * 5.2, 0), (k * .5, s * 2.75, H)], .55, BR2, (14, 8, 5)[L]); b.box((k * 11.5, s * 5.2, .25), (2.4, 2.4, .5), LAJE); P.solid(k * 11.5, s * 5.2, 0, 1.6, 1.6, 6)
        [b.tube([(-11 * (1 - t), s * (5.2 - 2.45 * t), H * t), (11 * (1 - t), s * (5.2 - 2.45 * t), H * t)], .22, BR2, (8, 5, 4)[L]) for t in (.34, .66)]; b.revolve([(0, s * 2.4), (1.5, s * 2.4), (1.5, s * 3.1), (0, s * 3.1)], AZ, 20 if L == 0 else 10, 'y', (0, 0, H)); L < 2 and [b.sphere((k * (11.5 - 11 * t), s * (5.2 - 2.45 * t) + s * .55, H * t), .13, LUZ[i % 4], 3, 5) for k in (-1, 1) for i, t in enumerate(np.linspace(.06, .95, 20 if L == 0 else 8))]
    b.box((0, 0, .30), (9, 6.4, .60), PAL2, .04 if L == 0 else 0, 1); b.box((0, 0, .61), (9, 6.4, .04), PAL); P.solid(0, 0, 0, 9, 6.4, .63); [(b.box((0, -3.4 - .36 * i, .24 - .16 * i + .06), (5, .38, .44 - .18 * i), PAL2), P.solid(0, -3.4 - .36 * i, 0, 5, .38, .46 - .18 * i)) for i in range(2)]
    for s in (-1, 1): L < 2 and (b.tube([(s * 4.4, -3.1, .6), (s * 4.4, -3.1, 1.65), (s * 4.4, 3.1, 1.65), (s * 4.4, 3.1, .6)], .04, ACO, 6 if L == 0 else 4), b.tube([(s * 4.4, -3.1, 1.15), (s * 4.4, 3.1, 1.15)], .03, ACO, 5)); P.solid(s * 4.4, 0, .6, .15, 6.3, 1.1)
    b.box((7.2, -4.4, 1.3), (2.2, 2.0, 2.6), AZ, .06 if L == 0 else 0, 1); b.box((7.2, -5.42, 1.55), (1.5, .06, .9), Mat('10151b', .1)); b.revolve([(1.75, 0), (0, 1.5)], VERM, 8 if L < 2 else 4, 'z', (7.2, -4.4, 2.6)); P.solid(7.2, -4.4, 0, 2.2, 2.0, 2.6); F = Face(b, (6.2, -5.4, 0), (1, 0, 0), L); P.sign(F, .1, 2.08, 1.9, 2.5, .06, 'nome'); P.light((0, -3.5, 3.4), 'ffe2a8', 9); return P


def gondola(L):
    """A cabin of the wheel: origin at its pin, floor 2.4 below, two benches face to face, open above the waist."""
    P = Prefab(2.2, 1.9, .2, seed=6); b = P.b; B0 = L == 0; C_ = Mat('f4f1ea', .45); [b.tube([(0, s * 1.10, 0), (k * .50, s * .92, -.46)], .045, ACO, 6 if B0 else 4) for s in (-1, 1) for k in (-1, 1)]; n = 20 if B0 else 10 if L == 1 else 6
    s_ = lambda f, z: [(f * 1.08 * math.copysign(abs(math.cos(a)) ** .5, math.cos(a)), f * .98 * math.copysign(abs(math.sin(a)) ** .5, math.sin(a)), z) for a in np.arange(n) * TAU / n]
    b.grid(np.array([s_(.55, -.28), s_(.96, -.42), s_(1.04, -.56), s_(1.02, -.62)]), VERM, closed_v=True); b.add(s_(.55, -.28), [tuple(range(n))], VERM); b.add(s_(1.02, -.62), [tuple(range(n))[::-1]], C_); b.grid(np.array([s_(1.0, -1.55), s_(1.03, -1.9), s_(.98, -2.3), s_(.8, -2.5)]), C_, closed_v=True); b.add(s_(.8, -2.5), [tuple(range(n))[::-1]], C_); b.grid(np.array([s_(.95, -2.38), s_(.96, -1.55)]), AZ, closed_v=True, flip=True); b.add(s_(.95, -2.38), [tuple(range(n))], PAL); b.tube([*s_(1.0, -1.54), s_(1.0, -1.54)[0]], .035, AMA, 6 if B0 else 3, caps=False); L < 2 and [b.tube([s_(.99, -1.55)[i], s_(1.0, -.6)[i]], .025, C_, 5 if B0 else 3) for i in range(0, n, 5 if B0 else 3)]
    [b.box((0, k * .62, -1.90), (1.7, .42, .07), PAL, .02 if B0 else 0, 1) for k in (-1, 1)]; L < 2 and [b.sphere((x, 0, -.24), .07, LUZ[i % 4], 3, 5) for i, x in enumerate((-.6, 0, .6))]; P.x['air'] = 1; return P


# ------------------------------------------------------------------ the gate of the park
def torre_p(b, P, x, y, r, h, cor, teto, L, f=0.):
    """Round tower with a pointed hat, battlements, arrow slits and a flag."""
    n = (24, 14, 8)[L]; b.revolve([(r * 1.12, 0), (r * 1.12, .7), (r, 1.0), (r, h), (r * 1.18, h + .7), (r * 1.18, h + 1.6), (0, h + 1.6)], cor, n, 'z', (x, y, f)); b.revolve([(r * 1.42, 0), (r * .7, r * 1.7), (0, r * 3.6)], teto, n, 'z', (x, y, f + h + 1.6)); L < 2 and b.revolve([(r * 1.2, 0), (r * 1.42, 0)], cor, n, 'z', (x, y, f + h + 1.58)); L < 2 and [b.box((x + (r + .02) * math.cos(a), y + (r + .02) * math.sin(a), f + z), (.5, .5, 1.5), Mat('2a2f3a', .6), 0, 1, giro(0, 0, a)) for a in (-math.pi / 2, -math.pi / 2 - .9, -math.pi / 2 + .9) for z in (h * .45, h * .78)]
    t = f + h + 1.6 + r * 3.6; b.tube([(x, y, t - .2), (x, y, t + 2.2)], .05, ACO, 5); L < 2 and b.add([(x, y, t + 2.1), (x + 1.5, y, t + 1.75), (x, y, t + 1.3)], [(0, 1, 2), (2, 1, 0)], AMA); P.solid(x, y, f, 2 * r, 2 * r, h + 3)


def portal(L):
    """The gate: a storybook castle one walks under, with the name of the park over the arch."""
    P = Prefab(46, 12, 34, seed=7); b = P.b; ROS, LIL, BGE = Mat('f0b8a8', .8), Mat('d8c4e8', .8), Mat('f2e2c0', .85); AZT, RXT, VMT = Mat('2f6fc0', .55), Mat('7a4fb0', .55), Mat('c83a4a', .55)
    for s in (-1, 1):
        b.box((s * 13.2, 0, 4.6), (14.0, 6.0, 9.2), BGE); P.solid(s * 13.2, 0, 0, 14.0, 6.0, 9.2); F = Face(b, (s * 13.2 - 7.0, -3.0, 0), (1, 0, 0), L); G = Face(b, (s * 13.2 + 7.0, 3.0, 0), (-1, 0, 0), L)
        for Q in (F, G):
            [Q.box(x, 9.2, x + .9, 10.2, -.5, .1, BGE) for x in np.arange(.2, 13.4, 1.6)] if L < 2 else None; Q.box(0, 8.6, 14, 9.0, 0, .16, ROS, ()); Q.box(0, 0, 14, .9, 0, .12, LAJE, ())
            for x in (2.2, 5.6, 9.0, 12.2) if L < 2 else (): Q.arch(x, 3.0, 1.3, 2.6, .12, Mat('3a4a6a', .3), ROS) if hasattr(Q, 'arch') else (Q.box(x - .8, 2.8, x + .8, 6.0, 0, .10, ROS, ()), Q.box(x - .6, 3.0, x + .6, 5.8, .10, .13, Mat('2f4a78', .25), ()))
        torre_p(b, P, s * 21.0, -1.2, 2.5, 12.5, ROS, AZT, L); torre_p(b, P, s * 6.7, -1.0, 2.1, 16.0, BGE, VMT if s > 0 else RXT, L); torre_p(b, P, s * 13.6, 1.2, 1.6, 13.0, LIL, AZT if s > 0 else VMT, L)
    # the arch and the keep above it
    n = 18 if L == 0 else 10 if L == 1 else 6; A = [(5.0 * math.cos(t), 5.2 + 3.4 * math.sin(t)) for t in np.linspace(0, math.pi, n + 1)]
    for y, f in ((-2.6, False), (2.6, True)): b.grid(np.array([[(x, y, z) for x, z in A], [(x * 1.0 if abs(x) > 4.9 else x, y, 13.0) for x, _ in A]]), BGE, flip=f)
    b.grid(np.array([[(x, -2.6, z) for x, z in A], [(x, 2.6, z) for x, z in A]]), CREME); [b.box((s * 5.35, 0, 6.5), (.72, 5.2, 13.0), BGE) for s in (-1, 1)]; [P.solid(s * 5.35, 0, 0, .8, 5.2, 13) for s in (-1, 1)]; P.solid(0, 0, 8.9, 10, 5.2, 4); L < 2 and b.tube([(x * 1.03, -2.72, z + .06) for x, z in A], .28, ROS, 6 if L == 0 else 4)
    b.box((0, .3, 16.6), (8.6, 4.4, 7.2), LIL); b.add([(-5, -2.6, 20.2), (5, -2.6, 20.2), (5, 3.2, 20.2), (-5, 3.2, 20.2), (0, .3, 26.5)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], AZT); K = Face(b, (-4.3, -1.9, 13), (1, 0, 0), L); L < 2 and [(K.box(x - .7, 1.6, x + .7, 5.2, 0, .1, BR2, ()), K.box(x - .5, 1.8, x + .5, 5.0, .1, .13, Mat('2f4a78', .25), ())) for x in (1.8, 4.3, 6.8)]; b.revolve([(1.15, 0), (1.15, .18), (0, .18)], BR2, 24 if L == 0 else 10, 'y', (0, -2.0, 21.4)) if False else None
    F = Face(b, (-7, -3.3, 0), (1, 0, 0), L); F.box(0, 9.6, 14, 12.6, -.4, .2, RXT); P.sign(F, .5, 9.95, 13.5, 12.25, .24, 'nome'); L < 2 and [b.sphere(F.p(u, h, .24), .13, LUZ[i % 4], 3, 6) for i, (u, h) in enumerate([(u, h) for u in np.linspace(.2, 13.8, 26 if L == 0 else 11) for h in (9.75, 12.45)])]
    [P.light((x, -4.6, 5.5), 'ffe2a8', 11) for x in (-14, 0, 14)]; return P


# ------------------------------------------------------------------ the little castle and the houses
def castelinho(L):
    """The small castle of the high street, like the old town halls of the Odenwald: an open hall of stone arches, two timbered storeys, two bay towers with needles of slate, a roof as tall as the house."""
    w, d = 13.4, 10.6; P = Prefab(w + 3.4, d + 3.2, 24, seed=8); b, rg = P.b, P.rg; C = Cards(8); h0 = 4.4; H = h0 + 6.0; PE = Mat('b06a4a', .9); Fs = faces(b, w, d); b.box((0, 0, .05), (w + .4, d + .4, .10), LAJE); P.solid(0, 0, 0, w + .4, d + .4, .1)
    for k, F in enumerate(Fs): # the arches below
        l = F.L; m = 3 if k % 2 == 0 else 2; aw = l / m; n = 12 if L == 0 else 6
        for i in range(m):
            c = aw * (i + .5); r = aw / 2 - .55; A = [(c + r * math.cos(t), 2.1 + r * .92 * math.sin(t)) for t in np.linspace(math.pi, 0, n + 1)]; V = [F.p(x, z, 0) for x, z in A]; top = [F.p(c - aw / 2 + aw * j / n, h0, 0) for j in range(n + 1)]; b.grid(np.array([V, top]), PE, flip=True); b.grid(np.array([V, [F.p(x, z, -.6) for x, z in A]]), PED); L < 2 and b.tube([F.p(x, z, .04) for x, z in A], .10, PED2, 5 if L == 0 else 3)
            for q in (c - aw / 2 + .275, c + aw / 2 - .275) if k % 2 == 0 else [v for v in (c - aw / 2 + .275, c + aw / 2 - .275) if .5 < v < l - .5]: F.box(q - .275, 0, q + .275, 2.1, -.6, 0, PE); p = F.p(q, 0, -.3); P.solid(p[0], p[1], 0, .62, .62, h0)
    b.box((0, 0, h0 - .12), (w - .1, d - .1, .24), MAD2); P.solid(0, 0, h0 - .3, w, d, H - h0 + 3); L < 2 and [b.box((0, y, h0 - .35), (w - .3, .26, .28), MAD) for y in np.arange(-4, 4.1, 2)]
    for f in range(2):
        z0, z1 = h0 + 3.0 * f, h0 + 3.0 * (f + 1)
        for k, F in enumerate(Fs): l = F.L; m = 5 if k % 2 == 0 else 4; W_ = [(l * (i + .5) / m - .55, z0 + .95, l * (i + .5) / m + .55, z0 + 2.35) for i in range(m)]; F.wall(0, z0, l, z1, [(*q, 0) for q in W_], BR2, L, .1); [F.glaze(*q, rg, L, .08, 2, 2, BR, .06, 0, arch.GL, BR) for q in W_]; madeiramento(F, l, z0, z1, W_, L, rg); (k == 0 or f == 1) and L < 2 and [floreira(F, C, a - .1, c + .1, z - .05, L, FLOR[f], rg) for a, z, c, t in W_]
    zr = H + 7.6; X, Y = w / 2 + .5, d / 2 + .5 # the steep roof, gables at the sides
    for s in (-1, 1): q = [(-X, s * Y, H - .3), (X, s * Y, H - .3), (X, 0, zr), (-X, 0, zr)]; b.add(q, [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], ARDO); b.add([(x, y, z - .1) for x, y, z in q], [(3, 2, 1, 0) if s < 0 else (0, 1, 2, 3)], MAD2)
    for F in (Fs[1], Fs[3]): F.b.add([F.p(0, H), F.p(d, H), F.p(d / 2, zr - .3)], [(0, 1, 2)], BR2); L < 2 and [F.box(d * t - .08, H, d * t + .08, H + 7.3 * (1 - abs(2 * t - 1)) - .2, 0, .05, MAD, ('top', 'bottom')) for t in (.12, .24, .36, .5, .64, .76, .88)]; L < 2 and [F.box(d * e, z - .08, d * (1 - e), z + .08, 0, .055, MAD) for z, e in ((H + 2.2, .15), (H + 4.4, .3))]
    for s in (-1, 1): # bay towers at the front corners
        x, y = s * (w / 2 - .5), -d / 2 - .2; R_ = 1.5; n = 8; an = [TAU * (i + .5) / n for i in range(n)]; V = lambda z, r=R_: [(x + r * math.cos(a), y + r * math.sin(a), z) for a in an]; b.grid(np.array([V(h0 - 1.9, .15), V(h0 - .6, 1.1), V(h0 - .1, 1.62), V(h0 + .1, 1.62)]), PED2, closed_v=True)
        for i in range(n):
            p, q = np.array(V(0)[i]), np.array(V(0)[(i + 1) % n]); u = q - p; lf = np.linalg.norm(u); G = Face(b, tuple(p), tuple(u / lf), L); G.rect(0, h0 + .1, lf, H + 1.6, BR2)
            for z in (h0 + 1.0, h0 + 4.0): G.glaze(.22, z, lf - .22, z + 1.4, rg, L, 0, 1, 2, BR, .05, 0, arch.GL, BR)
            L < 2 and ([G.box(e - .06, h0 + .1, e + .06, H + 1.6, 0, .05, MAD) for e in (.03, lf - .03)], [G.box(0, z, lf, z + .14, 0, .05, MAD) for z in (h0 + .1, h0 + .8, h0 + 2.5, h0 + 3.1, h0 + 3.8, h0 + 5.5, H + 1.4)], barra(G, .1, h0 + .25, lf - .1, h0 + .8, .11, .045))
        b.grid(np.array([V(H + 1.5, 1.95), V(H + 3.0, 1.15), V(H + 6.0, .55), V(H + 9.4, .06)]), ARDO, closed_v=True); b.add(V(H + 1.5, 1.95), [tuple(range(n))[::-1]], MAD2); b.tube([(x, y, H + 9.2), (x, y, H + 10.7)], .04, OURO, 5); L < 2 and b.sphere((x, y, H + 10.0), .16, OURO, 5, 8); P.solid(x, y, h0, 2.6, 2.6, 9)
    b.revolve([(.55, 0), (.55, 2.0), (.8, 2.0), (.1, 4.4), (0, 4.6)], ARDO, 8, 'z', (0, 0, zr - .6)); K = Face(b, (-1.3, -d / 2 - .02, H - .2), (1, 0, 0), L); K.rect(0, 0, 2.6, 2.4, BR2, .3); K.b.add([K.p(0, 2.4, .3), K.p(2.6, 2.4, .3), K.p(1.3, 4.4, .3)], [(0, 1, 2)], BR2); b.revolve([(.85, 0), (.85, .1), (0, .1)], BR, 24 if L == 0 else 10, 'y', (0, -d / 2 - .36, H + 1.2)); L < 2 and (b.revolve([(.93, 0), (.93, .06), (.83, .06)], OURO, 24 if L == 0 else 12, 'y', (0, -d / 2 - .40, H + 1.2)), b.box((0, -d / 2 - .50, H + 1.42), (.07, .03, .56), PRETO), b.box((.20, -d / 2 - .50, H + 1.2), (.46, .03, .07), PRETO)); [b.add([(s * 1.7, -d / 2 - .7, H + 1.7), (s * 1.7, -d / 2 + 3.2, H + 1.7), (0, -d / 2 + 4.8, H + 4.6), (0, -d / 2 - .7, H + 4.6)], [(0, 1, 2, 3), (3, 2, 1, 0)], ARDO) for s in (-1, 1)]
    F = Fs[0]; F.box(w / 2 - 3, h0 - .1, w / 2 + 3, h0 + .75, 0, .16, MAD); P.sign(F, w / 2 - 2.85, h0 - .02, w / 2 + 2.85, h0 + .67, .18, 'nome'); P.cards = C.baked() if C.P else None; P.light((0, -d / 2 - 1.5, 3.4), 'ffd9a0', 9); P.light((0, 0, 3.6), 'ffd9a0', 7); return P


def pavilhao(L):
    """Hall of the beer festival: a timbered front with two gables, and inside long tables under garlands of ribbons, a bandstand and a barrel as tall as two people. Open to visitors."""
    w, d = 34., 26.; P = Prefab(w + 1.4, d + 4., 15, seed=9); b, rg = P.b, P.rg; C = Cards(9); h = 6.2; z = .13; Fs = faces(b, w, d); b.box((0, 0, .04), (w + .3, d + .3, .08), LAJE); P.solid(0, 0, 0, w + .3, d + .3, .12); po = [(14.4, 0, 19.6, 3.6)]; pt = [(5.0, 0, 7.6, 3.2), (26.4, 0, 29.0, 3.2)]
    for k, F in enumerate(Fs):
        l = F.L; ja = [(l * (i + .5) / (9 if k % 2 == 0 else 7) - .9, 1.3, l * (i + .5) / (9 if k % 2 == 0 else 7) + .9, 3.5) for i in range(9 if k % 2 == 0 else 7)]; ja = [q for q in ja if k != 0 or all(q[2] < a - .3 or q[0] > c + .3 for a, _, c, _ in po + pt)]; ho = [(*q, 0) for q in ja] + ([(*q, .4) for q in po + pt] if k == 0 else []); F.wall(0, 0, l, h, ho, BR2, L, .25); [F.glaze(*q, rg, L, .2, 3 if L == 0 else 2, 2, BR, .07, 0, arch.GL, BR) for q in ja]; L < 2 and madeiramento(F, l, 0, h, ja + (po + pt if k == 0 else []), L, rg, 1.5); L < 2 and [floreira(F, C, a, c, q - .05, L, FLOR[int(rg.integers(4))], rg) for a, q, c, t in ja] if k == 0 else None
    zr = h + 6.4; X, Y = w / 2 + .7, d / 2 + 1.1
    for s in (-1, 1): q = [(-X, s * Y, h - .5), (X, s * Y, h - .5), (X, 0, zr), (-X, 0, zr)]; b.add(q, [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], TILED); b.add([(x, y, e - .12) for x, y, e in q], [(3, 2, 1, 0) if s < 0 else (0, 1, 2, 3)], MAD2)
    for F in (Fs[1], Fs[3]): F.b.add([F.p(0, h), F.p(d, h), F.p(d / 2, zr - .4)], [(0, 1, 2), (2, 1, 0)], BR2); L < 2 and [F.box(d * t - .09, h, d * t + .09, h + 5.9 * (1 - abs(2 * t - 1)) - .2, 0, .05, MAD, ('top', 'bottom')) for t in np.linspace(.08, .92, 11)]
    for x in (-10.7, 10.7): # gables over the side doors
        G = Face(b, (x - 3.4, -d / 2 - .3, h - .3), (1, 0, 0), L); G.rect(0, 0, 6.8, 1.6, BR2); G.b.add([G.p(0, 1.6), G.p(6.8, 1.6), G.p(3.4, 5.6)], [(0, 1, 2)], BR2); G.glaze(2.4, .9, 4.4, 2.9, rg, L, 0, 3, 2, BR, .07, 0, arch.GL, BR); L < 2 and ([G.box(q - .08, 0, q + .08, 1.6, 0, .05, MAD) for q in (.08, 1.2, 2.2, 4.6, 5.6, 6.72)], G.box(0, 1.5, 6.8, 1.7, 0, .06, MAD), barra(G, .3, 1.7, 3.3, 5.2, .16, .05), barra(G, 6.5, 1.7, 3.5, 5.2, .16, .05)); [b.add([(x + s * 4.0, -d / 2 - 1.0, h + .9), (x + s * 4.0, -d / 2 + 5.5, h + .9), (x, -d / 2 + 8.4, h + 5.7), (x, -d / 2 - 1.0, h + 5.7)], [(0, 1, 2, 3), (3, 2, 1, 0)], TILED) for s in (-1, 1)]
    F = Fs[0]; F.box(11.2, h - 2.3, 22.8, h - .72, 0, .22, AZ); P.sign(F, 11.5, h - 2.16, 22.5, h - .86, .25, 'nome'); P.solid(0, 0, h, w, d, 3); [P.solid(-w / 2 + (a + c) / 2, -d / 2 + .13, 0, c - a, .3, h) for a, c in ((0, 5.0), (7.6, 14.4), (19.6, 26.4), (29.0, w))]; P.solid(0, -d / 2 + .13, 3.6, 5.2, .3, h - 3.6); [P.solid(s * (w / 2 - .13), 0, 0, .3, d, h) for s in (-1, 1)]; P.solid(0, d / 2 - .13, 0, w, .3, h)
    interior(b, P, w - .5, d - .5, z, h - .25, L, [PAL, Mat('a87a46', .75)], CREME, Mat('d8c39a', .85), [(0, w - .25 - c, w - .25 - a, t) for a, _, c, t in po + pt], 1.2); W2, D2 = w / 2 - .4, d / 2 - .4
    # stage, barrel, tables
    b.box((0, D2 - 2.4, z + .5), (12, 4.6, 1.0), MAD2, .04 if L == 0 else 0, 1); P.solid(0, D2 - 2.4, z, 12, 4.6, 1.0); [(b.box((s * 6.5, D2 - 1.6 - .5 * i, z + .16 + .3 * (2 - i)), (1.0, .5, .32 + .6 * (2 - i)) if False else (1.0, .5, .3), MAD2), P.solid(s * 6.5, D2 - 1.6 - .5 * i, z, 1.0, .5, .9 - .3 * i)) for s in (-1, 1) for i in range(3)]; L < 2 and (b.add([(-6, D2 - .05, z + 1.0), (6, D2 - .05, z + 1.0), (6, D2 - .05, z + 5.4), (-6, D2 - .05, z + 5.4)], [(3, 2, 1, 0), (0, 1, 2, 3)], AZ), [b.add([(x, D2 - .10, z + 1.0), (x + .7, D2 - .10, z + 1.0), (x + 1.4, D2 - .10, z + 5.4), (x + .7, D2 - .10, z + 5.4)], [(0, 1, 2, 3), (3, 2, 1, 0)], BR2) for x in np.arange(-6, 5.2, 1.4)])
    x, y = -W2 + 2.6, D2 - 2.6; n = 24 if L == 0 else 12; b.revolve([(0, -1.9), (1.45, -1.9), (1.5, -1.7), (1.85, 0), (1.5, 1.7), (1.45, 1.9), (0, 1.9)], PAL, n, 'y', (x, y, z + 2.3)); L < 2 and [b.revolve([(r + .02, t - .09), (r + .06, t - .09), (r + .06, t + .09), (r + .02, t + .09)], ACO, n, 'y', (x, y, z + 2.3)) for t, r in ((-1.6, 1.53), (-.8, 1.74), (.8, 1.74), (1.6, 1.53))]; [b.box((x, y + s * 1.2, z + .3), (2.6, .4, .6), MAD) for s in (-1, 1)]; b.tube([(x, y - 1.95, z + 1.4), (x, y - 2.35, z + 1.4), (x, y - 2.35, z + 1.2)], .06, OURO, 7); P.solid(x, y, 0, 3.4, 3.9, 4.2)
    CA, CH = Mat('e8a83a', .2), Mat('fbf6e6', .6)
    for x in (-10.4, -4.0, 4.0, 10.4):
        for y in (-6.4, .4): # table and two benches, mugs of draught beer, pretzels
            b.box((x, y, z + .76), (1.0, 5.2, .07), PAL, .015 if L == 0 else 0, 1); P.solid(x, y, z, 1.0, 5.2, .8); [(b.box((x + s * .95, y, z + .45), (.34, 5.2, .06), PAL2, .01 if L == 0 else 0, 1), P.solid(x + s * .95, y, z, .34, 5.2, .48)) for s in (-1, 1)]; L < 2 and [b.box((x + s * a, y + t, z + zz / 2), (.08, .5, zz), TUBO) for t in (-2.1, 0, 2.1) for s, a, zz in ((-1, .3, .74), (1, .3, .74), (-1, .95, .43), (1, .95, .43))]
            if L == 0: [(b.revolve([(.062, 0), (.066, .19), (0, .19)], CA, 9, 'z', (x + s * .28, y + t, z + .80)), b.revolve([(.069, 0), (.072, .03), (.04, .055), (0, .06)], CH, 9, 'z', (x + s * .28, y + t, z + .98)), b.tube([(x + s * .28 + .06, y + t, z + .84), (x + s * .28 + .12, y + t, z + .87), (x + s * .28 + .12, y + t, z + .94), (x + s * .28 + .06, y + t, z + .96)], .012, CA, 4)) for s in (-1, 1) for t in np.arange(-2.2, 2.3, .74)]; [b.revolve([(.0, 0), (.16, 0), (.18, .02)], BR, 10, 'z', (x, y + t, z + .80)) for t in (-1.4, 0, 1.4)]
    if L < 2: # garlands from wall to wall, chandeliers like cart wheels
        for y in (-9, -4.5, 0, 4.5): q = [(-W2 + 2 * W2 * i / 24, y, z + 5.5 - .9 * (1 - (i / 12 - 1) ** 2)) for i in range(25)]; b.tube(q, .015, TUBO, 3); [b.add([(a[0], y, a[2]), (c[0], y, c[2]), ((a[0] + c[0]) / 2, y, (a[2] + c[2]) / 2 - .5)], [(0, 1, 2), (2, 1, 0)], (AZ, BR2)[i % 2]) for i, (a, c) in enumerate(zip(q, q[1:]))]
        for x, y in ((-7.2, -3), (7.2, -3), (0, -3)): b.tube([(x, y, z + 5.9), (x, y, z + 4.4)], .02, TUBO, 4); b.tube([(x + 1.1 * math.cos(a), y + 1.1 * math.sin(a), z + 4.3) for a in np.linspace(0, TAU, 17 if L == 0 else 9)], .07, MAD, 5, caps=False); [b.box((x, y, z + 4.3), (2.2, .08, .08), MAD, 0, 1, giro(0, 0, a)) for a in (0, math.pi / 3, -math.pi / 3)]; [b.sphere((x + 1.1 * math.cos(a), y + 1.1 * math.sin(a), z + 4.46), .10, LAMP_, 4, 6) for a in np.arange(8) * TAU / 8]
    [P.light((x, y, z + 3.9), 'ffdca0', 11) for x, y in ((-9, -4), (9, -4), (0, 2), (0, 9))]; P.light((0, -d / 2 - 1.6, 4.4), 'ffd9a0', 11); P.olho = [(x, y, 1.8) for x in (-13, -7.2, 0, 7.2, 13) for y in (-10, -3, 3.8)]; P.cards = C.baked() if C.P else None; P.x['entra'] = 1; return P


# ------------------------------------------------------------------ trees, lace, the sea
def figueira(L):
    """The hundred-year-old fig tree of the square: a trunk like a wall, branches that go out farther than a house is long and iron crutches that hold them up."""
    P = Prefab(30, 30, 13, seed=10); b, rg = P.b, P.rg; C = Cards(10); CAS, CAS2 = Mat('7d7060', .95), Mat('6c6052', .95); n = (12, 8, 5)[L]
    for k in range(9): a = TAU * k / 9 + rg.uniform(-.2, .2); b.tube([(2.6 * math.cos(a), 2.6 * math.sin(a), -.15), (1.5 * math.cos(a), 1.5 * math.sin(a), .5), (.9 * math.cos(a), .9 * math.sin(a), 1.8), (.55 * math.cos(a), .55 * math.sin(a), 3.4)], [.22, .38, .5, .52], CAS if k % 2 else CAS2, n)
    pontas = []
    for k in range(10):
        a = TAU * k / 10 + rg.uniform(-.18, .18); R_ = rg.uniform(9.5, 13.2); p = [(.4 * math.cos(a), .4 * math.sin(a), 3.0)]; w = rg.uniform(-.25, .25)
        for t in (.25, .5, .75, 1.): q = a + w * t; p.append((R_ * t * math.cos(q), R_ * t * math.sin(q), 3.4 + 3.4 * math.sin(math.pi * (.12 + t * .62)) + rg.uniform(-.2, .2)))
        b.tube(p, [.5, .40, .30, .20, .10], CAS, n - 2 if n > 6 else n); pontas += p[2:]
        for t in (2, 3):
            s = p[t]; b.tube([(s[0], s[1], 0), (s[0], s[1], s[2] - .2)], .07, ACO, 7 if L == 0 else 4); L < 2 and b.box((s[0], s[1], s[2] - .24), (.6, .3, .08), ACO, 0, 1, giro(0, 0, a)); P.solid(s[0], s[1], 0, .25, .25, 2.4) if k % 2 == 0 or t == 2 else None
        for s in (-1, 1): q = a + s * .3; e = p[3]; f = (e[0] + 3.4 * math.cos(q), e[1] + 3.4 * math.sin(q), e[2] + rg.uniform(.2, 1.)); b.tube([e, f], [.16, .06], CAS2, 6 if L == 0 else 4); pontas.append(f)
    for i, p in enumerate(pontas * (1 if L else 2)): o = np.array(p) + (rg.uniform(-1.6, 1.6), rg.uniform(-1.6, 1.6), rg.uniform(.3, 1.6)); C.blob(o, (2.5, 2.5, 1.5), (10, 6, 4)[L], (1.20, 1.75, 2.65)[L], np.array(hexc(('3a662a', '467632', '335d26')[i % 3])) * rg.uniform(.9, 1.15), o - (0, 0, 1.6), np.array((13, 13, 5)), tile='lanceolate' if i % 2 else 'broad', sway=.3, bend=.20 if L == 0 else 0.)
    b.tube([(3.9 * math.cos(a), 3.9 * math.sin(a), .42) for a in np.linspace(0, TAU, 33 if L == 0 else 13)], .18, LAJE, 4, caps=False); L < 2 and b.revolve([(4.1, 0), (4.1, .5), (3.6, .5), (3.6, 0)], LAJE, 32 if L == 0 else 12, 'z', (0, 0, 0)); P.solid(0, 0, 0, 3.2, 3.2, 4); P.cards = C.baked(); return P


def renda(L):
    """Lace hung out to be seen: a line between two posts, squares and round cloths of thread, and the cushion with its bobbins on a stand."""
    P = Prefab(5.4, 1.6, 2.2, seed=11); b = P.b; RE = Mat('fbf8f0', .8); [b.tube([(s * 2.5, 0, 0), (s * 2.5, 0, 2.1)], .05, MAD2, 7 if L == 0 else 4) for s in (-1, 1)]; b.tube([(-2.5, 0, 2.0), (-1.2, 0, 1.93), (0, 0, 1.9), (1.2, 0, 1.93), (2.5, 0, 2.0)], .012, BR, 4)
    for x, r in ((-1.75, .55), (-.55, .5), (.7, .58), (1.85, .46)):
        c = (x, 0, 1.9 - r - .04)
        if L < 2: [b.tube([(c[0] + r * f * math.cos(a), 0, c[2] + r * f * math.sin(a)) for a in np.linspace(0, TAU, 25 if L == 0 else 11)], .010, RE, 3, caps=False) for f in (.25, .5, .75, 1.)]; [b.tube([c, (c[0] + r * math.cos(a), 0, c[2] + r * math.sin(a))], .008, RE, 3, caps=False) for a in np.arange(12 if L == 0 else 6) * TAU / (12 if L == 0 else 6)]; L == 0 and [b.tube([(c[0] + r * 1.0 * math.cos(a) + .06 * math.cos(q), 0, c[2] + r * math.sin(a) + .06 * math.sin(q)) for q in np.linspace(0, TAU, 7)], .008, RE, 3, caps=False) for a in np.arange(20) * TAU / 20]
        else: b.add([(c[0] + r * math.cos(a), 0, c[2] + r * math.sin(a)) for a in np.arange(8) * TAU / 8], [tuple(range(8)), tuple(range(8))[::-1]], RE)
    b.revolve([(0, -.34), (.17, -.34), (.2, -.28), (.2, .28), (.17, .34), (0, .34)], Mat('c84a5a', .85), 14 if L == 0 else 7, 'x', (1.2, -.6, .72)); L < 2 and [b.tube([(1.2 + s * .3, -.6 + t * .22, 0), (1.2 + s * .22, -.6, .56)], .02, MAD2, 4) for s in (-1, 1) for t in (-1, 1)]; L == 0 and [(b.tube([(1.0 + .036 * k, -.80, .74), (1.0 + .036 * k, -.84, .52)], .003, RE, 3), b.revolve([(.004, 0), (.012, .04), (.006, .08)], MAD2, 5, 'z', (1.0 + .036 * k, -.84, .44))) for k in range(12)]; P.solid(1.2, -.6, 0, .7, .5, .9); return P


def golfinho(L):
    """Grey dolphin of the lagoon, two and a half metres long, front towards -y, belly at z 0."""
    P = Prefab(1.1, 2.7, .9, seed=12); b = P.b; CZ, CL = Mat('6f7f8a', .32), Mat('c9d2d6', .35); n = (16, 10, 6)[L]; Y = [(-1.30, .02, .30), (-1.22, .05, .30), (-1.05, .06, .31), (-.98, .13, .36), (-.80, .21, .40), (-.45, .27, .40), (0, .28, .40), (.45, .21, .40), (.85, .11, .39), (1.10, .06, .38), (1.22, .03, .38)]; R_ = np.array([[(r * math.cos(a), y, z + r * 1.06 * math.sin(a)) for a in np.arange(n) * TAU / n] for y, r, z in Y]); b.grid(R_, CZ, closed_v=True, matfn=(lambda i, j: CL if math.sin(TAU * (j + .5) / n) < -.45 and i < 8 else CZ) if L < 2 else None)
    asa = lambda p, m=CZ: b.add([*p, *[(x, y, z - .02) for x, y, z in p]], [tuple(range(len(p))), tuple(range(len(p), 2 * len(p)))[::-1]] + [(i, i + len(p), (i + 1) % len(p) + len(p), (i + 1) % len(p)) for i in range(len(p))], m)
    b.add([(-.015, -.12, .64), (-.01, .20, 1.00), (-.01, .30, .98), (-.015, .26, .62), (.015, -.12, .64), (.01, .20, 1.00), (.01, .30, .98), (.015, .26, .62)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3)], CZ); [asa([(s * .22, -.52, .30), (s * .56, -.20, .12), (s * .52, -.12, .12), (s * .20, -.26, .28)][:: s]) for s in (-1, 1)]; asa([(0, 1.10, .39), (.34, 1.34, .39), (.30, 1.40, .39), (0, 1.28, .39), (-.30, 1.40, .39), (-.34, 1.34, .39)][::-1]); L < 2 and [b.sphere((s * .175, -.90, .40), .022, PRETO, 4, 6) for s in (-1, 1)]; P.x['air'] = 1; return P


def tarrafa(L):
    """The casting net wide open, five metres across, lead weights along its edge."""
    P = Prefab(5, 5, .7, seed=13); b = P.b; FI = Mat('dfe6e2', .8); n = (24, 16, 10)[L]; h = lambda r: .62 * (1 - (r / 2.5) ** 2); [b.tube([(r * math.cos(a), r * math.sin(a), h(r)) for a in np.linspace(0, TAU, n + 1)], .012, FI, 3, caps=False) for r in ((.5, 1., 1.5, 2., 2.5) if L < 2 else (1.2, 2.5))]; [b.tube([(r * math.cos(a), r * math.sin(a), h(r)) for r in (.05, 1.0, 1.8, 2.5)], .010, FI, 3, caps=False) for a in np.arange(n) * TAU / n]; L < 2 and [b.sphere((2.5 * math.cos(a), 2.5 * math.sin(a), 0), .035, TUBO, 3, 5) for a in np.arange(n) * TAU / n]; P.x['air'] = 1; return P


def lampada(L):
    """One bulb of the chains of the bridge."""
    P = Prefab(.5, .5, .5, seed=14); P.b.sphere((0, 0, .1), .24, LAMP_, 5 if L == 0 else 3, 8 if L == 0 else 5); P.b.add([(0, 0, 11), (.004, 0, 11), (0, .004, 11)], [(0, 1, 2)], LAMP_); P.light((0, 0, .1), 'ffd890', 4); P.x['air'] = 1; return P  # the speck above it only makes it large enough to be drawn from the other shore


def maibaum(L):
    """The pole of the feast: striped in blue and white, a wreath under its top, ribbons that come down to a ring and the shields of the trades."""
    P = Prefab(7, 7, 17, seed=16); b = P.b; H = 16.; n = 16 if L == 0 else 8; m = (56, 24, 8)[L]; r = lambda z: .20 - .10 * z / H
    b.grid(np.array([[(r(H * i / m) * math.cos(TAU * j / n), r(H * i / m) * math.sin(TAU * j / n), .4 + H * i / m) for j in range(n)] for i in range(m + 1)]), BR2, closed_v=True, matfn=lambda i, j: AZ if ((i * 8 / m * 1.0 + j / n) % 1) < .5 else BR2); b.revolve([(1.5, 0), (1.5, .3), (.6, .5), (.3, .9), (0, .9)], LAJE, 8, 'z', (0, 0, 0)); P.solid(0, 0, 0, 1.6, 1.6, 1.2); b.sphere((0, 0, H + .6), .26, OURO, 6, 10)
    C = Cards(16); q = [(1.25 * math.cos(a), 1.25 * math.sin(a), H - 1.4) for a in np.linspace(0, TAU, 21 if L == 0 else 9)]; b.tube(q, .16, HERA, 7 if L == 0 else 4, caps=False); [C.blob(np.array(p), (.30, .30, .24), (5, 3, 2)[L], (.22, .3, .45)[L], hexc('3f6a2e'), np.array(p) - (0, 0, .2), np.array((1, 1, 1)), sway=.05) for p in q[:-1]]; [b.tube([(0, 0, H + .2), (1.2 * math.cos(a), 1.2 * math.sin(a), H - 1.3)], .012, BR2, 3) for a in np.arange(4) * TAU / 4]
    CORES = [VERM, AMA, AZ, VDE, PINK, BR2, Mat('7a4fb0', .5), Mat('e87a2a', .5)]
    for k in range(16 if L < 2 else 8): # ribbons
        a = TAU * k / (16 if L < 2 else 8); w = .06; p = [(1.2 * math.cos(a), 1.2 * math.sin(a), H - 1.5), (1.9 * math.cos(a), 1.9 * math.sin(a), H * .55), (3.2 * math.cos(a), 3.2 * math.sin(a), 2.4)]; u = np.array((-math.sin(a), math.cos(a), 0)) * w; b.grid(np.array([[tuple(np.array(c) - u), tuple(np.array(c) + u)] for c in p]), CORES[k % 8]); b.grid(np.array([[tuple(np.array(c) - u), tuple(np.array(c) + u)] for c in p]), CORES[k % 8], flip=True)
    for z in (5.2, 7.4, 9.6) if L < 2 else (7.4,): b.box((0, 0, z), (3.4, .10, .12), MAD2, 0, 1); [b.box((s * 1.25, 0, z + .52), (.8, .06, .9), CORES[(int(z) + s) % 8], .02 if L == 0 else 0, 1) for s in (-1, 1)]
    P.cards = C.baked() if C.P else None; return P


def placa_b(L):
    P = Prefab(9, 1.2, 4.6, seed=15); b = P.b; [(b.box((s * 3.4, 0, 1.5), (.6, .6, 3.0), PED2, .04 if L == 0 else 0, 1), P.solid(s * 3.4, 0, 0, .6, .6, 3)) for s in (-1, 1)]; b.box((0, 0, 2.7), (8.4, .3, 1.7), BR2, .05 if L == 0 else 0, 1); F = Face(b, (-4.2, -.15, 0), (1, 0, 0), L); L < 2 and [F.box(x - .06, 1.85, x + .06, 3.55, 0, .04, MAD) for x in (.08, 8.32)]; [b.add([(-4.6, y, 3.5), (4.6, y, 3.5), (0, y, 4.9)], [(0, 1, 2), (2, 1, 0)], BR2) for y in (-.12, .12)]; [b.add([(s * 4.9, -.7, 3.35), (s * 4.9, .7, 3.35), (0, .7, 5.05), (0, -.7, 5.05)], [(0, 1, 2, 3), (3, 2, 1, 0)], TILED) for s in (-1, 1)]; P.sign(F, .4, 2.0, 8.0, 3.4, .06, 'nome'); P.light((0, -1.2, 3.2), 'ffe8b0', 6); return P


REG = dict(montr_a=trilho, montr_e=estacao, carr_ma=lambda L: carrinho(L, True), carr_mb=lambda L: carrinho(L, False), rodg_a=aro, rodg_b=pes, gond_rg=gondola, port_zc=portal, castl_b=castelinho, pavil_c=pavilhao, blum_a=lambda L: enx(L, 21, 9.6, 10., 2), blum_b=lambda L: enx(L, 22, 11.4, 10., 3), blum_c=lambda L: enx(L, 23, 8.4, 10., 3), blum_d=lambda L: enx(L, 24, 13.2, 11., 2, False, 3), blum_e=lambda L: enx(L, 25, 7.6, 9.4, 2), figu_c=figueira, renda_v=renda, golf_b=golfinho, tarr_b=tarrafa, luz_pt=lampada, maib_c=maibaum, placa_b=placa_b)
from serra import REG as SERRA # the highlands above the town
REG |= SERRA
from desbrava import REG as DESB # O Desbravador on its walls of slate
REG |= DESB
from cristoluz import REG as CLUZ # Cristo Luz and the balustrade of its terrace
REG |= CLUZ
if __name__ == '__main__': arch.run(REG, ('castl_b', 'pavil_c', 'blum_a', 'blum_b', 'blum_c', 'blum_d', 'blum_e', 'figu_c', 'maib_c'))
