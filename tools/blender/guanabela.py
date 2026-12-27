"""Guanabela: the white aqueduct with its yellow tram, the avenue where the samba schools parade and their floats, a museum like the bones of a whale on the quay, a tea room of mirrors, the great stadium, steps of coloured tiles, cable cars, swan boats on the lagoon and, on the highest rock, a street sweeper with open arms."""
from comum import *
from mathutils import Matrix, Vector
import arch, feira as Fe, pantanal as Pa, candango
from ouroalto import moldura, rodape, hip_roof
from neblina import interior, MAD, MAD2
from boto import coluna_c
from pantanal import leva, junta, mesa_p, cadeira
from lencois import azul, giro, AZ, VID, PANO, PRETO, TINTA, placa_d

TAU = 2 * math.pi; CAL = Mat('efe9dc', .92); CAL2 = Mat('d6cdba', .95); BR = Mat('f3f1ea', .5); BR2 = Mat('dcd9cf', .7); ACO = Mat('8f979c', .4, .8); AM = Mat('f2b81c', .4); CR = Mat('f4ead0', .6); VD = Mat('2f5a3f', .6); OURO = Mat('d9a63a', .32, .85); CO = Mat('c9c5ba', .9); CO2 = Mat('a9a59a', .93); SABAO = Mat('c3c8ba', .85); SABAO2 = Mat('a9af9f', .9)
FEST = [Mat(c, .55) for c in ('e0322b', 'f2b81c', '1f9a5a', '2347b8', 'e8408a', 'f27a1c', '6a2f9a', 'f4efe6')]


# ------------------------------------------------------------------ the aqueduct and its tram
def arcada(F, w, z0, z1, V, m, d, n=12, rm=None):
    """Wall pierced by arches one can see and walk through, at every level of detail. V: (x0, x1, sill, springing, rise); d: how deep this side of the tunnel goes."""
    x = 0; q = lambda A, m_: F.b.add([F.p(*p) for p in A], [(0, 1, 2, 3)], m_)
    for x0, x1, zb, zs, r in V:
        F.rect(x, z0, x0, z1, m); x = x1; F.rect(x0, z0, x1, zb, m); A = [(x0 + (x1 - x0) * (1 - math.cos(math.pi * i / n)) / 2, zs + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
        for (a, za), (c, zc) in zip(A, A[1:]): q([(a, za), (c, zc), (c, z1), (a, z1)], m); q([(a, za), (a, za, -d), (c, zc, -d), (c, zc)], rm or m)
        q([(x0, zb), (x0, zb, -d), (x0, zs, -d), (x0, zs)], rm or m); q([(x1, zs), (x1, zs, -d), (x1, zb, -d), (x1, zb)], rm or m)
        if zb > z0: q([(x0, zb), (x1, zb), (x1, zb, -d), (x0, zb, -d)], rm or m)
    F.rect(x, z0, w, z1, m)


def arcos_b(L):
    """Three bays of the old aqueduct: a row of arches on top of another, lime white, with the rails of the tram along the top."""
    W, D, H = 36., 4.8, 17.4; P = Prefab(W, D + .8, H + 1.3, seed=2); b = P.b; n = (16, 8, 4)[L]; u = W / 3; Fs = faces(b, W, D)
    for F in (Fs[0], Fs[2]):
        arcada(F, W, 0, 8.9, [(u * i + 1.45, u * (i + 1) - 1.45, 0, 3.6, 4.3) for i in range(3)], CAL, D / 2, n, CAL2); arcada(F, W, 8.9, H, [(u * i + 2.3, u * (i + 1) - 2.3, 9.6, 12.2, 3.6) for i in range(3)], CAL, D / 2, n, CAL2)
        if L < 2: F.mould(0, W, 8.6, BAND, CAL2, False); F.mould(0, W, H - .46, CORN, CAL2, False); [F.box(max(0, u * i - .7), 0, min(W, u * i + .7), H - .5, 0, .24, CAL) for i in range(4)]
        if L == 0: [(F.box(max(0, u * i - 1.45), 0, min(W, u * i + 1.45), .7, 0, .34, CAL2), F.box(max(0, u * i - 1.45), 3.45, min(W, u * i + 1.45), 3.7, 0, .1, CAL2)) for i in range(4)]
    b.box((0, 0, H - .06), (W, D, .12), CO2); [b.tube([(-W / 2, s * .55, H + .10), (W / 2, s * .55, H + .10)], .05, ACO, 4 if L == 0 else 3, caps=False) for s in (-1, 1)]
    if L < 2:
        for s in (-1, 1):
            for z in ((.45, .8, 1.15) if L == 0 else (1.15,)): b.tube([(-W / 2, s * 2.2, H + z), (W / 2, s * 2.2, H + z)], .025, IRON, 4 if L == 0 else 3, caps=False)
            for x in np.arange(-W / 2 + 1, W / 2, 2.) if L == 0 else np.arange(-W / 2 + 2, W / 2, 4.): b.tube([(x, s * 2.2, H), (x, s * 2.2, H + 1.17)], .03, IRON, 4 if L == 0 else 3)
        [b.box((x, 0, H + .03), (.24, 1.9, .08), WOODD) for x in np.arange(-W / 2 + .5, W / 2, 1.)] if L == 0 else None
    for i in range(4): P.solid(-W / 2 + u * i, 0, 0, 2.9, D, 8.4)
    P.solid(0, 0, 8.3, W, D, H - 8.3); [P.light((x, y, 2.2), 'ffd39a', 15) for x in (-9, 9) for y in (-5.4, 5.4)]; return P


def bonde(L, motor):
    """The yellow tram: open sides, benches from side to side, running boards for whoever is late."""
    w, l = 2.3, 9.4; P = Prefab(w + .7, l + .2, 3.95, seed=3 + motor); b = P.b; c = lambda p, s, m, bv=0.: b.box(p, s, m, bv if L == 0 else 0, 1); n = 14 if L == 0 else 7 if L == 1 else 5
    c((0, 0, .90), (w - .2, l - .5, .26), PRETO); c((0, 0, 1.07), (w, l, .08), WOODD)
    for s in (-1, 1):
        c((s * (w / 2 + .17), 0, .64), (.34, l - 1.3, .06), WOODL, .015); c((s * (w / 2 - .015), 0, .96), (.05, l - .2, .30), AM)
        if L < 2: [b.tube([(s * (w / 2 + .1), y, .9), (s * (w / 2 + .17), y, .64)], .02, IRON, 4) for y in (-3.4, 0, 3.4)]
    for y in (-2.7, 2.7):
        c((0, y, .52), (1.5, 2.1, .22), PRETO)
        for dy in (-.72, .72): [b.revolve([(0, -.05), (.32, -.05), (.37, .03), (.32, .06), (0, .06)], ACO, n, 'x', (s * .55, y + dy, .37)) for s in (-1, 1)]
    for e in (-1, 1): # ends: apron, window, lamp
        c((0, e * (l / 2 - .06), 1.66), (w - .06, .12, 1.12), AM, .04); c((0, e * (l / 2 - .05), 2.26), (w - .02, .16, .07), CR); [c((x, e * (l / 2 - .06), 2.72), (.09, .1, .9), CR) for x in (-w / 2 + .06, -.42, .42, w / 2 - .06)]
        if L < 2: c((0, e * (l / 2 + .02), 1.36), (w - .3, .04, .12), VD); b.revolve([(0, 0), (.17, 0), (.19, .05), (.19, .16), (0, .16)], ACO, n, 'y', (0, e * (l / 2) - (.0 if e > 0 else .1), 1.9)); b.revolve([(0, 0), (.15, 0)], Mat('fff4d0', .2, 0, 'lamp'), n, 'y', (0, e * (l / 2 + .12), 1.9))
    for i in range(7): [b.tube([(s * (w / 2 - .06), -4.52 + 1.5 * i, 1.1), (s * (w / 2 - .06), -4.52 + 1.5 * i, 3.25)], .035, CR, 6 if L == 0 else 3) for s in (-1, 1)] if abs(-4.52 + 1.5 * i) < l / 2 else None
    for i in range(6): # where the passengers sit: see `banco` in trem.ts
        y = -(3.85 - 1.5 * i + .04)
        if motor and i == 0: continue
        c((0, y, 1.555), (w - .26, .46, .05), WOODL, .012); b.box((0, y + .27, 1.98), (w - .26, .045, .44), WOODL, .012 if L == 0 else 0, 1, rot=giro(-.16, 0, 0)); [c((x, y, 1.33), (.06, .34, .42), IRON) for x in (-.95, 0, .95)] if L < 2 else None
    if motor: c((-.35, -l / 2 + .5, 1.62), (.42, .30, 1.02), VD, .03); b.tube([(-.35, -l / 2 + .5, 2.13), (-.35, -l / 2 + .5, 2.22), (-.18, -l / 2 + .5, 2.24)], .025, OURO, 5); b.tube([(0, .4, 3.75), (0, 1.6, 4.5), (0, 3.4, 5.3)], .035, PRETO, 5)
    m = 7 if L == 0 else 4; X = np.linspace(-w / 2 - .22, w / 2 + .22, m); Z = lambda x, e=0: 3.24 + e + .36 * (1 - (x / (w / 2 + .22)) ** 2); y = l / 2 + .28
    b.grid(np.array([[(x, s * y, Z(x, .05)) for s in (-1, 1)] for x in X]), CR); b.grid(np.array([[(x, s * y, Z(x)) for s in (-1, 1)] for x in X]), WOODL, flip=True); [b.add([(X[i], s * y, Z(X[i])), (X[i + 1], s * y, Z(X[i + 1])), (X[i + 1], s * y, Z(X[i + 1], .05)), (X[i], s * y, Z(X[i], .05))], [(0, 1, 2, 3)], VD) for i in range(m - 1) for s in (-1, 1)]; [b.box((s * (w / 2 + .22), 0, 3.24), (.05, 2 * y, .16), AM) for s in (-1, 1)]
    c((0, 0, 3.72), (1.05, l - 1.8, .24), CR, .03); c((0, 0, 3.86), (1.25, l - 1.5, .05), AM); P.solid(0, 0, 0, w + .5, l, 1.1); P.solid(0, 0, 3.2, w, l, .6); [P.solid(0, e * (l / 2 - .06), 1.1, w, .14, 1.2) for e in (-1, 1)]; P.light((0, -l / 2 - .4, 1.9), 'ffe6b0', 9) if motor else None; return P


# ------------------------------------------------------------------ the avenue of the samba
def sambo_a(L):
    """Forty metres of grandstand beside the avenue: boxes at the kerb, concrete steps on raking beams, a roofed row at the top."""
    W, D, H = 40., 15., 13.4; P = Prefab(W, D, H + 5, seed=5); b, rg = P.b, P.rg; n = (13, 6, 1)[L]; y0, y1, z0, z1 = -D / 2 + 3.2, D / 2 - 3.4, 2.1, 9.; pr = [(y0, 0), (y0, z0)]
    for i in range(n): a, c = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n; h = z0 + (z1 - z0) * i / n; h2 = z0 + (z1 - z0) * (i + 1) / n; pr += [(c, h), (c, h2)] if n > 1 else [(c, h2)]
    b.grid(np.array([[(x, y, z) for x in (-W / 2, W / 2)] for y, z in pr]), CO, flip=True); b.add([(-W / 2, y0 + .4, z0 - .5), (W / 2, y0 + .4, z0 - .5), (W / 2, y1, z1 - .6), (-W / 2, y1, z1 - .6)], [(3, 2, 1, 0)], CO2)
    for x in np.arange(-W / 2 + .3, W / 2, (W - .6) / 5): # raking beams and their feet
        b.add([(x + e, y, z) for e in (-.28, .28) for y, z in ((y0 + .4, z0 - .5), (y1, z1 - .6), (y1, z1 - 1.8), (y0 + 2.2, 0), (y0 + .4, 0))], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4), (4, 9, 5, 0)], CO2); b.box((x, y1 + .5, (z1 + 3.4) / 2), (.56, 1., z1 + 3.4), CO)
    if L < 2: # bands of colour along the steps, one colour for each block of seats
        for i in range(0, n, 1 if L == 0 else 2):
            for k in range(5): x = -W / 2 + W * (k + .5) / 5; b.box((x, y0 + (y1 - y0) * (i + .72) / n, z0 + (z1 - z0) * i / n + .09), (W / 5 - 1.3, .34, .18), FEST[(k * 3 + P.x['seed']) % 7])
        for x in (-W / 5, W / 5): b.box((x, (y0 + y1) / 2 + .3, (z0 + z1) / 2 + .2), (.05, (y1 - y0), .05), ACO, rot=giro(math.atan2(z1 - z0, y1 - y0), 0, 0))
    b.box((0, (y1 + D / 2) / 2, z1 + .06), (W, D / 2 - y1, .16), CO); Q = arch.Face(b, (-W / 2, y1 + .9, z1 + .14), (1, 0, 0), L); [Q.glaze(W * k / 8 + .12, 0, W * (k + 1) / 8 - .12, 2.6, rg, L, .06, 3, 1, ACO, .05, ty='loja') for k in range(8)]; [Q.box(W * k / 8 - .1, 0, W * k / 8 + .1, 2.75, -.1, .1, BR, costas=True) for k in range(9)]; b.box((0, (y1 + D / 2) / 2 + .1, z1 + 3.05), (W, D / 2 - y1 + 1.4, .34), BR, .04 if L == 0 else 0, 1); T = arch.Face(b, (W / 2, D / 2, 0), (-1, 0, 0), L); T.rect(0, z1, W, z1 + 2.9, CO2)
    F = arch.Face(b, (-W / 2, y0 - .02, 0), (1, 0, 0), L); G = arch.Face(b, (-W / 2, -D / 2, 0), (1, 0, 0), L); F.box(0, .3, W, z0 + .9, -.12, .02, BR, costas=True); [G.box(W * k / 10 + .06, 0, W * (k + 1) / 10 - .06, 1.05, -.1, .0, FEST[(k + P.x['seed']) % 7], costas=True) for k in range(10)]; b.box((0, -D / 2 + 1.6, .1), (W, 3.2, .2), CO)
    if L == 0: [b.box((-W / 2 + W * k / 10, -D / 2 + 1.6, .62), (.06, 3., .85), BR2) for k in range(11)]; [cadeira(b, -W / 2 + W * (k + .5) / 10 + e, -D / 2 + 1.5 + f, .2, .1 * e, BR2) for k in range(10) for e, f in ((-1., 0), (0, .3), (1., 0))]
    x = -W / 2 + .3; b.tube([(x, y1 + .5, z1 + 3.2), (x, y1 + .5, H + 4)], .16, ACO, 8 if L == 0 else 4); b.box((x, y1 + .2, H + 4), (3.2, .3, 1.5), PRETO, rot=giro(.35, 0, 0)); [b.box((x - 1.2 + .8 * i, y1 + .02, H + 3.65 + .7 * j), (.62, .1, .5), Mat('fff6dc', .2, 0, 'lamp'), rot=giro(.35, 0, 0)) for i in range(4) for j in range(2)] if L < 2 else None; P.light((x, y1 - 2, H + 2), 'fff2d0', 26)
    P.solid(0, -D / 2 + 1.6, 0, W, 3.2, 1.05); P.casco([(e * W / 2, y, z) for e in (-1, 1) for y, z in ((y0, 0), (y0, z0 + .4), (y1, z1), (y1, 0))]); P.solid(0, (y1 + D / 2) / 2, 0, W, D / 2 - y1, z1 + 3.2); return P


def apot_a(L):
    """The sign at the end of the avenue: two parabolas of white concrete that cross high above the ground, and a gold star hanging where they meet."""
    P = Prefab(34, 13, 26, seed=6); b = P.b; n = (30, 14, 8)[L]; H = 24.6
    for s in (-1, 1):
        a = s * .30; C = []
        for t in np.linspace(-1, 1, n + 1):
            x, z = 15.5 * t, H * (1 - t * t); r = 1.25 - .55 * (1 - abs(t)); dz = -2 * H * t / 15.5; l = math.hypot(1, dz); C.append([(x * math.cos(a) + r * .62 * math.sin(q) * -math.sin(a) - r * math.cos(q) * dz / l * math.cos(a), x * math.sin(a) + r * .62 * math.sin(q) * math.cos(a) - r * math.cos(q) * dz / l * math.sin(a), max(-.3, z + r * math.cos(q) / l)) for q in np.arange((12, 8, 5)[L]) * TAU / (12, 8, 5)[L]])
        b.grid(np.array(C), BR, closed_v=True)
        for e in (-1, 1): P.solid(e * 14.4 * math.cos(a), e * 14.4 * math.sin(a), 0, 3.4, 2.2, 6, a)
    b.tube([(0, 0, H - .4), (0, 0, H - 4.6)], .06, ACO, 5); S = [((2.5 if i % 2 == 0 else 1.05) * math.sin(math.pi * i / 5), (2.5 if i % 2 == 0 else 1.05) * math.cos(math.pi * i / 5) + H - 6.9) for i in range(10)]
    for y in (-.32, .32): b.add([(0, y, H - 6.9)] + [(x, y * .1, z) for x, z in S], [(0, 1 + i, 1 + (i + 1) % 10) for i in range(10)], OURO)
    P.light((0, -2, H - 7), 'ffe2a0', 16); return P


def plumas(b, c, n, r0, r1, a0, a1, y, M, L, larg=.34, bola=True):
    """A fan of feathers behind a float."""
    for i in range(n):
        a = a0 + (a1 - a0) * i / (n - 1); d = np.array((math.sin(a), 0, math.cos(a))); t = np.array((math.cos(a), 0, -math.sin(a))); o = np.array((c[0], y, c[1])); m = M[i % len(M)]; k = 5 if L == 0 else 3; R_ = [(r0 + (r1 - r0) * j / k, larg * math.sin(math.pi * (.14 + .80 * j / k)) ** .7) for j in range(k + 1)]
        V = [o + d * r + t * e * w + np.array((0, -.10 * (r - r0), 0)) for r, w in R_ for e in (-1, 1)]; b.add([tuple(v) for v in V], [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(k)] + [(2 * j + 2, 2 * j + 3, 2 * j + 1, 2 * j) for j in range(k)], m); b.sphere(tuple(o + d * r1 + np.array((0, -.10 * (r1 - r0) - .03, 0))), .13, OURO, 5, 7) if L == 0 and bola else None


def carro(L, k):
    """A float of the samba schools: skirts of shells, gold, feathers and one enormous idea on top."""
    W, C = 5.6, 13.; P = Prefab(W + 1.4, C + 1, 9.2, seed=20 + k); b = P.b; M = [(FEST[2], FEST[1]), (FEST[3], FEST[5]), (FEST[0], FEST[7])][k]; rr = lambda w, l, r=1.2, n=6: [(sx * (w / 2 - r) + r * math.cos(a), sy * (l / 2 - r) + r * math.sin(a)) for sx, sy, a0 in ((1, -1, -math.pi / 2), (1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi)) for a in np.linspace(a0, a0 + math.pi / 2, n if L == 0 else 3)]
    b.extrude(rr(W, C), .30, 1.5, M[0]); b.extrude(rr(W + .3, C + .3), 1.44, 1.66, OURO); b.extrude(rr(W - 1.1, C - 1.6), 1.6, 2.5, M[1]); b.extrude(rr(W - .9, C - 1.4), 2.44, 2.6, OURO); E = rr(W + .06, C + .06, 1.2, 6); q = [np.array(p) for p in E]
    if L < 2: # shells all round the skirt
        l = [0]; [l.append(l[-1] + np.linalg.norm(q[(i + 1) % len(q)] - q[i])) for i in range(len(q))]; N = 34 if L == 0 else 16
        for j in range(N):
            s = l[-1] * (j + .5) / N; i = max(0, next(x for x in range(len(l)) if l[x] >= s) - 1); f = (s - l[i]) / (l[i + 1] - l[i]); p = q[i] + (q[(i + 1) % len(q)] - q[i]) * f; d = q[(i + 1) % len(q)] - q[i]; d = d / np.linalg.norm(d); nn = np.array((d[1], -d[0])); g = 7 if L == 0 else 4
            for z0, r, m in ((.42, .52, M[1]), (.42, .30, OURO)): b.add([(p[0] + nn[0] * .05, p[1] + nn[1] * .05, z0)] + [(p[0] + d[0] * r * math.cos(a) + nn[0] * (.05 + (.1 if m is OURO else 0)), p[1] + d[1] * r * math.cos(a) + nn[1] * (.05 + (.1 if m is OURO else 0)), z0 + r * 1.65 * math.sin(a)) for a in np.linspace(0, math.pi, g)], [(0, i_ + 1, i_ + 2) for i_ in range(g - 1)] + [(0, i_ + 2, i_ + 1) for i_ in range(g - 1)], m)
        [b.sphere((p[0] * 1.04, p[1] * 1.02, 1.55), .09, Mat('fff0c0', .2, 0, 'lamp'), 4, 6) for p in E[::1 if L == 0 else 3]]
    y1 = C / 2 - 1.5; plumas(b, (0, 2.6), (21, 13, 9)[L], .6, 6.2, -1.45, 1.45, y1, [M[0], FEST[7], M[1]], L, .42); plumas(b, (0, 2.6), (15, 9, 7)[L], .5, 4.1, -1.3, 1.3, y1 - .5, [OURO, M[1]], L, .36)
    if k == 0: # the jaguar, larger than life, on its rock
        for x, y, r, h in ((0, .4, 2.1, .7), (-.3, -2.6, 1.7, .6), (.4, 2.9, 1.8, .8)): b.revolve([(r, 0), (r * .9, h * .7), (r * .5, h), (0, h)], FEST[2], 9 if L == 0 else 6, 'z', (x, y, 2.55))
        junta(P, leva(Pa.onca(L), (0, -.4, 3.05), 0, 4.3))
    elif k == 1: # the sun with its two bass drums
        z = 5.9; b.sphere((0, 2.2, z), 1.75, OURO, (14, 8, 5)[L], (20, 12, 7)[L]); n = 16
        for i in range(n): a = TAU * i / n; r = 3.4 if i % 2 == 0 else 2.7; d = np.array((math.cos(a), 0, math.sin(a))); t = np.array((-math.sin(a), 0, math.cos(a))); o = np.array((0, 2.2, z)); b.add([tuple(o + d * 1.6 + t * .42), tuple(o + d * 1.6 - t * .42), tuple(o + d * r), tuple(o + d * 1.7 + np.array((0, -.35, 0))), tuple(o + d * 1.7 + np.array((0, .35, 0)))], [(0, 3, 2), (3, 1, 2), (1, 4, 2), (4, 0, 2)], [AM, FEST[5]][i % 2])
        if L < 2: [b.sphere((s * .58, .62, z + .45), .20, DARK, 6, 8) for s in (-1, 1)]; b.tube([(.8 * math.cos(a), .72 + .25 * abs(math.cos(a)), z - .35 + .62 * math.sin(a)) for a in np.linspace(math.pi * 1.12, math.pi * 1.88, 9)], .09, FEST[0], 6); b.sphere((0, .44, z - .02), .22, FEST[5], 6, 8)
        for s in (-1, 1): b.revolve([(1.05, 0), (1.05, 1.7)], M[0], 18 if L == 0 else 8, 'z', (s * 1.35, -2.6, 2.6)); b.revolve([(0, 1.7), (1.05, 1.7), (1.12, 1.62), (1.12, 1.48), (1.05, 1.48)], Mat('f2ead8', .7), 18 if L == 0 else 8, 'z', (s * 1.35, -2.6, 2.6)); [b.tube([(s * 1.35 + 1.08 * math.cos(a), -2.6 + 1.08 * math.sin(a), 2.7), (s * 1.35 + 1.08 * math.cos(a), -2.6 + 1.08 * math.sin(a), 4.2)], .03, ACO, 4) for a in np.arange(8) * TAU / 8] if L == 0 else None
    else: # a ship under full sail over waves of cloth
        Pa.casco_b(b, 4.4, 1.55, 3.9, 1.5, 2.6, [FEST[7], OURO, FEST[0], FEST[0]], L) if L < 2 else b.box((0, 0, 3.3), (2.8, 8, 1.4), FEST[0])
        for y, h, w in ((-1.4, 4.2, 3.4), (1.5, 5.0, 4.0)):
            b.tube([(0, y, 3.), (0, y, 3.6 + h)], .11, WOODD, 7 if L == 0 else 4); b.tube([(-w / 2 - .2, y - .1, 3.5 + h), (w / 2 + .2, y - .1, 3.5 + h)], .07, WOODD, 5); g = 9 if L == 0 else 4
            for i in range(6): V = np.array([[(-w / 2 + w * (i + e) / 6, y - .15 - .75 * math.sin(math.pi * v) * (1 - ((i + e) / 3 - 1) ** 2 * .5), 3.45 + h - (h - .9) * v) for v in np.linspace(0, 1, g)] for e in (0, 1)]); [b.grid(V, FEST[7] if i % 2 else M[0], flip=f) for f in (False, True)]
            b.add([(0, y, 3.7 + h), (0, y + 1.1, 3.95 + h), (0, y, 4.2 + h)], [(0, 1, 2), (2, 1, 0)], OURO)
        if L < 2:
            for s in (-1, 1): V = np.array([[(s * (1.9 + .12 * math.sin(3 * u + v_ * 2)), -5 + 10 * u / 12, 2.55 + v_ * (.8 + .35 * math.sin(u * 1.4))) for v_ in (0, .5, 1)] for u in range(13)]); [b.grid(V, FEST[3], flip=f) for f in (False, True)]
    P.solid(0, 0, 0, W, C, 2.6); P.solid(0, .8, 2.6, 3., 7., 3.5); P.light((0, -3, 4.6), 'ffe0a0', 12); return P


# ------------------------------------------------------------------ the museum on the pier
def museu_d(L):
    """The Museum of the Day After: white ribs along a hall of glass, a beam that reaches out over the water and wings on the roof that follow the sun. Open to visitors."""
    W, D, H = 84., 24., 17.; P = Prefab(W, D + 6, H, seed=8); b, rg = P.b, P.rg; hl = 32.; N = (33, 17, 9)[L]; K = (9, 6, 4)[L]; larg = lambda x: 9.4 * (1 - .32 * (x / hl) ** 2); alto = lambda x: 9.2 + 2.4 * (x / hl) ** 2 + 1.2 * x / hl; sec = lambda x, e=0.: [((larg(x) + e) * math.cos(a) ** .72 if a < math.pi / 2 else -(larg(x) + e) * abs(math.cos(a)) ** .72, .3 + (alto(x) + e) * math.sin(a) ** .8) for a in np.linspace(.0001, math.pi - .0001, 2 * K + 1)]
    b.box((0, 0, .1), (W, D, .5), BR2); b.box((0, 0, .36), (2 * hl + 2, 19.5, .06), Mat('e8e6df', .3)); GV = arch.GL
    X = np.linspace(-hl, hl, N)
    for x0, x1 in zip(X, X[1:]): # glass skin between the ribs, with its inner side
        A, B_ = sec(x0), sec(x1)
        for j in range(2 * K):
            q = [(x0, A[j][0], A[j][1]), (x1, B_[j][0], B_[j][1]), (x1, B_[j + 1][0], B_[j + 1][1]), (x0, A[j + 1][0], A[j + 1][1])]; m = BR if K - 2 <= j < K + 2 else arch.pane(q[0], np.array((1., 0, 0)), x1 - x0, 1.5, GV, 'liso', 1); b.add(q, [(0, 1, 2, 3)], m); L < 2 and b.add([(p[0], p[1] * .985, p[2] - .06) for p in q], [(3, 2, 1, 0)], m)
    for x in X[::1 if L else 1]: # ribs
        S = sec(x, .28); S2 = sec(x, -.12); w = .34; V = np.array([[(x - w / 2, *S[j]), (x + w / 2, *S[j]), (x + w / 2, *S2[j]), (x - w / 2, *S2[j])] for j in range(2 * K + 1)]); b.grid(V, BR, closed_v=True)
    for e in (-1, 1): # end walls of glass with a tall doorway
        x = e * hl; S = sec(x); c = (x, 0, 4.4); F = arch.Face(b, (x, -larg(x) if e > 0 else larg(x), .3), (0, 1. if e > 0 else -1., 0), L); l = 2 * larg(x); [F.box(l / 2 + s * 3.2 - .18, 0, l / 2 + s * 3.2 + .18, 4.6, -.2, .2, BR, costas=True) for s in (-1, 1)]; F.box(l / 2 - 3.4, 4.4, l / 2 + 3.4, 4.8, -.2, .2, BR, costas=True); y = S[0][0]
        for j in range(2 * K): # the wall as a fan above the doorway, and two sides
            p, q = S[j], S[j + 1]; f = lambda v: (min(3.2, max(-3.2, v[0])), 4.7) if v[1] > 4.7 or abs(v[0]) < 3.2 else (math.copysign(3.2, v[0]), v[1]); a_, c_ = f(p), f(q); b.add([(x, p[0], p[1]), (x, q[0], q[1]), (x, c_[0], c_[1]), (x, a_[0], a_[1])], [(0, 1, 2, 3), (3, 2, 1, 0)], arch.pane((x, p[0], p[1]), np.array((0, 1., 0)), 1.5, 1.5, GV, 'liso', 1))
    # the wings: pairs of steel feathers that lean out over both sides
    for i, x in enumerate(np.linspace(-hl + 2, hl - 1, (22, 12, 7)[L])):
        for s in (-1, 1): z = .3 + alto(x); a = .42 + .10 * math.sin(i * .5); b.box((x, s * 4.6, z + 1.55), (1.7 if L == 0 else 2.6, 8.6, .16), ACO if i % 2 else BR2, 0, 1, rot=giro(s * a, 0, 0), taper=(1, 1)); b.tube([(x, s * 1.2, z - .1), (x, s * 3.4, z + 1.0)], .10, BR, 5) if L < 2 else None
    b.box((0, 0, .3 + alto(0) + .5), (2 * hl - 2, 1.3, .8), BR); z = .3 + alto(hl); b.add([(hl - 4, s * 2.4, z - .2) for s in (-1, 1)] + [(hl - 4, s * 2.4, z + 1.2) for s in (-1, 1)] + [(W / 2 + 6, s * .5, z + 1.6) for s in (-1, 1)] + [(W / 2 + 6, s * .5, z + 2.0) for s in (-1, 1)], [(0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5), (4, 5, 7, 6), (0, 2, 3, 1)], BR)
    if L == 0: # a hall with the questions of the place: ring benches, panels, a stage for the globe
        for x in (-20, -8, 8, 20): [b.box((x, s * 6.0, 1.9), (5., .22, 3.1), Mat('10202b', .3), .03, 1) for s in (-1, 1)]; [b.box((x, s * 5.86, 1.95), (4.5, .04, 2.6), Mat(('2b7fb0', '3f9a5a', 'c9622a', '8a4fb0')[(int(x) // 4) % 4], .3, 0, 'lamp')) for s in (-1, 1)]
        b.revolve([(2.6, 0), (2.6, .42), (1.9, .42), (1.9, .0)], BR, 28, 'z', (0, 0, .39)); [b.box((x, 0, .62), (3.2, .7, .46), BR, .06, 2) for x in (-14, 14, 26, -26)]
    for x0, x1 in zip(np.linspace(-hl, hl, 9), np.linspace(-hl, hl, 9)[1:]): xm = (x0 + x1) / 2; [P.solid(xm, s * (larg(xm) - .1), 0, x1 - x0, .5, 6) for s in (-1, 1)]
    for e in (-1, 1): l = larg(hl); [P.solid(e * hl, s * (3.2 + l) / 2, 0, .4, l - 3.2, 6) for s in (-1, 1)]
    P.solid(0, 0, 0, W, D, .35); P.olho((0, 0, 3), (-20, 0, 3), (20, 0, 3)); P.x['entra'] = 1; P.light((-12, 0, 6), 'fff4e0', 16); P.light((12, 0, 6), 'fff4e0', 16); return P


# ------------------------------------------------------------------ the tea room of mirrors
def conf_c(L):
    """Columbina's tea room, open to visitors: tall mirrors in rosewood frames, marble tables, cakes under glass and a skylight of coloured panes."""
    w, d = 16.4, 23.; H0, H1 = 6.4, 4.6; alt = H0 + H1; P = Prefab(w + .4, d + 1.6, alt + 3.2, seed=11); b, rg = P.b, P.rg; Fs = faces(b, w, d); F = Fs[0]; J = Mat('4a2416', .45); u = w / 3; z = .16
    ho = [(u * i + .75, .02, u * (i + 1) - .75, 4.9, 1.1) for i in range(3)]; H2 = [(w * (i + .5) / 5 - .72, H0 + .5, w * (i + .5) / 5 + .72, H0 + 3.7, .72) for i in range(5)]; b.box((0, 0, z / 2 - .22), (w + .3, d + .3, z + .36), LIOZ_)
    F.wall(0, 0, w, alt, ho + H2, CR, L, .34, rm=LIOZ_, zs=(1.,)); [moldura(F, h, LIOZ_, .24, .12, L, True, False) for h in ho + H2] if L < 2 else None
    for i in (0, 2): F.glaze(ho[i][0], .9, ho[i][2], 4.9, rg, L, .2, 2, 1, J, .08, 1.1, ty='loja'); F.box(ho[i][0], .16, ho[i][2], .92, -.24, -.12, J)
    a, _, c, t, r = ho[1]; F.rect(a, .02, c, t - r * .3, DARK, .01) if L else [F.box(x0, .16, x1, 3.6, -.30, -.24, J, costas=True) for x0, x1 in ((a - .02, a + .06), (c - .06, c + .02))]; F.glaze(a, 3.6, c, t, rg, 0, .2, 3, 1, J, .06, 1.1) if L == 0 else None
    for h in H2: F.glaze(*h[:4], rg, L, .2, 2, 3, WHITE, .06, h[4])
    if L < 2: F.box(.5, H0 + .12, w - .5, H0 + .34, 0, .95, LIOZ_); F.rail(.6, w - .6, H0 + .34, .9, 1.0, IRON, L, 'ornate'); F.mould(0, w, H0 - .3, CORN, LIOZ_, False); F.mould(0, w, alt - .4, CORN, LIOZ_, False); [F.box(x - .3, 0, x + .3, alt - .4, 0, .16, LIOZ_) for x in (.3, u, 2 * u, w - .3)]
    [Q.rect(0, 0, d, alt, Mat('d9cfba', .9)) for Q in (Fs[1], Fs[3])]; Fs[2].rect(0, 0, w, alt, Mat('d9cfba', .9)); F.box(0, alt, w, alt + .3, -.3, .1, LIOZ_, costas=True); F.box(w * .5 - 2.6, alt + .3, w * .5 + 2.6, alt + 2.2, -.3, .02, CR, costas=True); F.box(w * .5 - 2.8, alt + 2.15, w * .5 + 2.8, alt + 2.4, -.35, .1, LIOZ_, costas=True); P.sign(F, w * .5 - 2.3, alt + .75, w * .5 + 2.3, alt + 1.75, .05); arch.flat_roof(b, w - .1, d - .1, alt, rg, L, par=.35, clutter=0)
    b.revolve([(3.6, 0), (3.3, 1.0), (2.2, 1.9), (0, 2.4)], Mat('8fb0a8', .3, .2), (16, 10, 6)[L], 'z', (0, 1.5, alt + .1)); hi = H0 + 2.6
    if L == 0:
        interior(b, P, w - .7, d - .7, z, hi, 0, [Mat('e9e2d2', .35), Mat('3a2a24', .35)], CR, Mat('efe6d2', .8), [(2, u * 1 + .4 - .35, u * 2 - .4 - .35 + .0, 4.9)], 0)
        yF = -d / 2 + .36; esp = Mat('b9c6ca', .04, 1.)
        for s in (-1, 1): # eight mirrors, taller than anybody needs
            for k in range(4): y = -d / 2 + 4.2 + k * 4.6; x = s * (w / 2 - .42); b.box((x, y, 3.6), (.14, 3.5, 5.5), J, .04, 2); b.box((x - s * .06, y, 3.7), (.08, 2.8, 4.7), esp); b.revolve([(0, -.05), (.55, -.05), (.62, 0), (.55, .05), (0, .05)], J, 16, 'x', (x, y, 6.5)); b.tube([(x - s * .1, y - 1.95, 4.2), (x - s * .4, y - 1.95, 4.3), (x - s * .4, y - 1.95, 4.6)], .03, OURO, 6); b.sphere((x - s * .4, y - 1.95, 4.75), .14, Mat('fff0c8', .2, 0, 'lamp'), 6, 8)
        for x in (-3.4, 3.4):
            for y in (-5.6, 1.4, 8.0): coluna_c(b, x, y, z, hi, .20, Mat('7a2f2a', .3), 0, 12); b.revolve([(.24, 0), (.42, .5), (.46, .62), (.46, .7)], OURO, 12, 'z', (x, y, z + hi - .75)); P.solid(x, y, 0, .5, .5, hi)
        for x, y in ((-5.6, -8.2), (5.6, -8.2), (-1.6, -4.6), (1.9, -2.6), (-5.6, -2.2), (5.6, -1.4), (-1.7, 1.6), (5.6, 3.8), (-5.6, 3.6)): mesa_p(b, P, x, y, z, 0, True, Mat('eeeae0', .2))
        y = d / 2 - 3.2; b.box((0, y, z + .55), (10.6, .8, 1.1), J, .04, 2); b.box((0, y, z + 1.12), (10.8, .95, .06), Mat('eeeae0', .2), .02, 1); [b.tube([(x, y - .37, z + 1.15), (x, y - .37, z + 1.75), (x, y + .17, z + 1.75), (x, y + .17, z + 1.15)], .014, OURO, 4) for x in np.linspace(-5.1, 5.1, 7)]; [b.tube([(-5.1, y + e, z + 1.75), (5.1, y + e, z + 1.75)], .014, OURO, 4) for e in (-.37, .17)]; P.solid(0, y, 0, 10.8, 1., 1.3); [b.revolve([(0, 0), (.13, 0), (.15, .09), (.09, .15), (0, .17)], Mat(('e8b25a', 'c9622a', 'f2dfb0', '7a3a24', 'e8a0b0')[i % 5], .7), 9, 'z', (-4.9 + .35 * i, y - .1, z + 1.16)) for i in range(29)]
        b.box((0, d / 2 - .7, 2.9), (12.4, .5, 4.4), J, .05, 1); [b.box((0, d / 2 - .98, 1.6 + .75 * q), (11.8, .3, .05), MAD2) for q in range(4)]; [Fe.bottle(b, -5.6 + .42 * i, d / 2 - 1.0, 1.64 + .75 * q, VID[(i * 3 + q) % 4], 1, .34, .05) for i in range(27) for q in range(3)]; P.solid(0, d / 2 - .7, 0, 12.4, .8, 5)
        zt = z + hi - .05; n = 6 # skylight
        for i in range(-n, n):
            for j in range(-n, n): b.add([(i * .62, 1.5 + j * .62, zt), ((i + 1) * .62, 1.5 + j * .62, zt), ((i + 1) * .62, 1.5 + (j + 1) * .62, zt), (i * .62, 1.5 + (j + 1) * .62, zt)], [(3, 2, 1, 0)], [Mat('e0a92a', .2, 0, 'lamp'), Mat('3f8f5a', .2, 0, 'lamp'), Mat('c23a2e', .2, 0, 'lamp'), Mat('2f6fb5', .2, 0, 'lamp'), Mat('f4e6b8', .2, 0, 'lamp')][(abs(2 * i + 1) // 2 * 2 + abs(2 * j + 1) // 2 * 3) % 5])
        [b.tube([(e * 3.72, 1.5 - 3.72, zt - .02), (e * 3.72, 1.5 + 3.72, zt - .02)], .08, OURO, 5) for e in (-1, 1)]; [b.tube([(-3.72, 1.5 + e * 3.72, zt - .02), (3.72, 1.5 + e * 3.72, zt - .02)], .08, OURO, 5) for e in (-1, 1)]
    P.solid(-w / 2 + .2, 0, 0, .4, d, alt); P.solid(w / 2 - .2, 0, 0, .4, d, alt); P.solid(0, d / 2 - .2, 0, w, .4, alt); [P.solid((x0 + x1) / 2 - w / 2, -d / 2 + .2, 0, x1 - x0, .4, alt) for x0, x1 in ((0, a), (c, w))]; P.solid(0, -d / 2 + .2, 4.9, w, .4, alt - 4.9); P.solid(0, 0, alt - .3, w, d, .5); P.olho((0, -4, 2.5), (0, 4, 2.5), (-6, 0, 2.5), (6, 0, 2.5)); P.x['entra'] = 1; P.light((0, -4, 4.5), 'ffe6b0', 12); P.light((0, 5, 4.5), 'ffe6b0', 12); return P
LIOZ_ = Mat('d9d0bd', .8)


# ------------------------------------------------------------------ the great stadium
def estad_m(L):
    """The largest of them all: two rings of stands under a white membrane, and the grass in the middle. One walks in through the tunnels at both ends of the long axis and by the sides."""
    A, B_ = 96., 80.; P = Prefab(2 * A + 6, 2 * B_ + 6, 33, seed=12); b = P.b; N = (96, 48, 24)[L]; T = np.linspace(0, TAU, N, endpoint=False); GR = Mat('35602a', .95); GR2 = Mat('3f6d30', .95); az = [Mat('2f6fc4', .6), Mat('f2c028', .6), Mat('f4f2ea', .6)]; e2 = 2.5  # superellipse
    def an(k, z, t): c, s = math.cos(t), math.sin(t); q = (abs(c) ** e2 + abs(s) ** e2) ** (-1 / e2); return ((A - k) * c * q, (B_ - k) * s * q, z)
    tun = lambda t: min(abs(math.sin(t)) * A, abs(math.cos(t)) * B_) < 4.2   # the four passages
    def anel(pf, m, dentro=False, corta=True):
        for i in range(N):
            t0, t1 = T[i], T[i] + TAU / N; tm = (t0 + t1) / 2
            if corta and tun(tm): continue
            for j, ((k0, z0), (k1, z1)) in enumerate(zip(pf, pf[1:])): q = [an(k0, z0, t0), an(k0, z0, t1), an(k1, z1, t1), an(k1, z1, t0)]; b.add(q, [(3, 2, 1, 0) if dentro else (0, 1, 2, 3)], m(i, j) if callable(m) else m)
    n1, n2 = (14, 5, 1)[L], (16, 6, 1)[L]; step = lambda k0, z0, k1, z1, n: [(k0, z0)] + [p for i in range(n) for p in ((k0 + (k1 - k0) * (i + 1) / n, z0 + (z1 - z0) * i / n), (k0 + (k1 - k0) * (i + 1) / n, z0 + (z1 - z0) * (i + 1) / n))] if n > 1 else [(k0, z0), (k1, z1)]
    azd = [Mat('24559a', .7), Mat('c99a1c', .7), Mat('cfcdc4', .7)]; cor = lambda i, j: CO if i % 4 == 3 else (az if j % 2 else azd)[(i // max(1, N // 24) + (j // 8)) % 3]; baixo = step(39.5, 1.5, 21., 9.6, n1); alto = step(19.5, 13.2, 4.6, 24.6, n2); dois = lambda pf, m, **k: (anel(pf, m, **k), anel([(k_ - .03, z_ - .03) for k_, z_ in pf], m, True, **k)); dois([(39.5, 0), (39.5, 1.5)], az[0]); dois(baixo, cor if L < 2 else az[0]); dois([(21., 9.6), (21., 13.2), (19.5, 13.2)], CO2); dois(alto, cor if L < 2 else az[1], corta=False); anel([(4.6, 24.6), (4.6, 26.4), (3.8, 26.4)], CO, corta=False); anel([(19.5, 13.2), (19.5, 12.4), (3.8, 23.4)], CO2, True, False)
    for i in range(N): # side walls of the passages
        if tun((T[i] + T[i] + TAU / N) / 2) == tun((T[i] + T[i] + TAU / N) / 2 + TAU / N): continue
        t = T[i] + TAU / N; pf = [(39.5, 0)] + baixo + [(21., 12.4), (12., 12.4), (12., 0)]; V = [an(k, z, t) for k, z in pf]; o = len(V); b.add(V, [tuple(range(o)), tuple(range(o))[::-1]], CO)
    # outer face: a rim, a ramp round the building, posts that open like a Y
    anel([(3.8, 26.4), (3.8, 22.6), (2.2, 22.6), (2.2, 24.0), (1.6, 24.0), (1.6, 22.0), (4.4, 21.6)], BR, True, False); anel([(1.2, 9.6), (1.2, 10.8), (.8, 10.8), (.8, 9.2), (9., 9.2)], BR, True); anel([(9., 9.6), (1.2, 9.6)], CO2)
    for i in range(0, 60 if L < 2 else 30):
        t = TAU * i / (60 if L < 2 else 30) + .03
        if tun(t) : continue
        p, q, r = an(.9, 0, t), an(1.6, 21.8, t), an(4.4, 21.8, t); s = np.array((-math.sin(t), math.cos(t), 0)) * 2.1; b.tube([p, tuple(np.array(an(1.2, 13.5, t)))], .55, BR, (8, 5, 3)[L]); [b.tube([an(1.2, 13.3, t), tuple(np.array(q) + s * g)], .36, BR, (6, 4, 3)[L]) for g in (-1, 1)]
    anel([(12., 0), (12., 9.2)], lambda i, j: Mat('2b3338', .5) if i % 3 else BR2, True)
    # the membrane: white cloth between an outer and an inner ring, with its cables
    M_ = Mat('f6f4ec', .7, 0, 'cloth'); R0, R1 = [(2., 27.6), (12., 30.2), (24., 29.2), (33., 27.8)], None; anel(R0 if L < 2 else [R0[0], R0[2], R0[3]], M_, False, False); anel([(k, z - .12) for k, z in (R0 if L < 2 else [R0[0], R0[2], R0[3]])], M_, True, False); [b.tube([an(k, z, t) for t in np.linspace(0, TAU, N + 1)], .32 if k < 9 else .2, BR, (6, 4, 3)[L], caps=False) for k, z in (R0[0], R0[3])]
    if L < 2:
        for i in range(0, N, 2): t = T[i]; b.tube([an(4.2, 25.6, t), an(3., 32.4, t), an(33., 28.0, t)], .09, ACO, 4 if L == 0 else 3); b.tube([an(3., 32.4, t), an(1.6, 26., t)], .09, ACO, 4 if L == 0 else 3)
    # field
    k = (10, 6, 1)[L]; [b.add([(-54 + 108 * i / k, -36, .05), (-54 + 108 * (i + 1) / k, -36, .05), (-54 + 108 * (i + 1) / k, 36, .05), (-54 + 108 * i / k, 36, .05)], [(0, 1, 2, 3)], GR if i % 2 else GR2) for i in range(k)]
    if L < 2:
        li = lambda x0, y0, x1, y1: b.add([(x0, y0, .07), (x1, y0, .07), (x1, y1, .07), (x0, y1, .07)], [(0, 1, 2, 3)], WHITE); w = .07
        for s in (-1, 1): li(-52.5, s * 34 - w, 52.5, s * 34 + w); li(s * 52.5 - w, -34, s * 52.5 + w, 34); x = s * 36.; li(x - w, -20.2, x + w, 20.2); [li(*(sorted((s * 52.5, x))[0], e * 20.2 - w, sorted((s * 52.5, x))[1], e * 20.2 + w)) for e in (-1, 1)]; x = s * 47.; li(x - w, -9.2, x + w, 9.2); [li(*(sorted((s * 52.5, x))[0], e * 9.2 - w, sorted((s * 52.5, x))[1], e * 9.2 + w)) for e in (-1, 1)]
        li(-w, -34, w, 34); C = 40 if L == 0 else 18; [b.add([((9.15 + e) * math.cos(a), (9.15 + e) * math.sin(a), .07) for a in (TAU * i / C, TAU * (i + 1) / C) for e in (-w, w)], [(0, 1, 3, 2)], WHITE) for i in range(C)]
        for s in (-1, 1): b.tube([(s * 52.5, -3.66, 0), (s * 52.5, -3.66, 2.44), (s * 52.5, 3.66, 2.44), (s * 52.5, 3.66, 0)], .06, WHITE, 6 if L == 0 else 4); [b.add([(s * 52.5, -3.66, z0), (s * 52.5, 3.66, z0), (s * 54.4, 3.66, z1), (s * 54.4, -3.66, z1)], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat('e8ecec', .8, 0, 'net')) for z0, z1 in ((2.44, 1.9),)] if False else None
    M2 = 32
    for i in range(M2):
        t = TAU * (i + .5) / M2; dt = TAU / M2
        for k0, z1 in ((36.5, 4.4), (28.5, 9.4), (18.3, 9.5), (16., 20.)):
            p, q = np.array(an(k0, 0, t - dt / 2)), np.array(an(k0, 0, t + dt / 2)); c = (p + q) / 2; l = np.linalg.norm(q - p) + .4; a = math.atan2(q[1] - p[1], q[0] - p[0]); z0 = 0 if k0 > 17 else 9.4
            if z0 == 0 and tun(t): continue
            P.solid(c[0], c[1], z0, l, 7.6 if k0 > 20 else 12.8 if k0 > 17 else 14., z1 - z0, a)
        if not tun(t): p = an(3., 0, t); P.solid(p[0], p[1], 0, 1.6, 1.6, 20, t)
    for t in (0, math.pi / 2, math.pi, math.pi * 1.5): p = an(8., 0, t); P.light((p[0], p[1], 6), 'fff2d8', 18)
    [P.light((x, y, 25), 'f4f6ff', 60) for x in (-34, 34) for y in (-20, 20)]; P.olho((0, 0, 7), (-44, 0, 7), (44, 0, 7), (0, -30, 7), (0, 30, 7), (-40, -26, 9), (40, 26, 9), (-40, 26, 9), (40, -26, 9)); return P


# ------------------------------------------------------------------ the monument on the peak
def monum_a(L):
    """The Sweeper of the Open Arms: thirty metres of a man in soapstone who keeps the city clean and hugs whoever arrives, on a pedestal with a small room inside."""
    P = Prefab(31, 14, 40, seed=13); b = P.b; h = 30.; z0 = 8.2; o = [(5.6 * math.cos(math.pi * (k + .5) / 4), 5.6 * math.sin(math.pi * (k + .5) / 4)) for k in range(8)]; esc = lambda f: [(x * f, y * f) for x, y in o]
    for f0, a, c, m in ((1.12, 0, .5, SABAO2), (1.04, .5, 1.1, SABAO), (.92, 1.1, 7.2, SABAO2), (1.0, 7.2, 7.7, SABAO), (1.06, 7.7, z0, SABAO2)): b.extrude(esc(f0), a, c, m)
    F = arch.Face(b, (-1.4, -5.6 * math.cos(math.pi / 8) * .92, 0), (1, 0, 0), L); F.box(0, .5, 2.8, 4.4, 0, .22, SABAO); F.door(.45, .5, 2.35, 4.0, Mat('5a3a24', .7), 0, .02, 3, .95) if L < 2 else F.rect(.45, .5, 2.35, 3.8, DARK, .24); F.box(-.3, 5.0, 3.1, 6.4, 0, .1, OURO); P.sign(F, -.2, 5.1, 3.0, 6.3, .12)
    estatua(b, 'gari', (0, 0, z0 - .06), h, SABAO, 0., 0 if L < 2 else 2); x = -.783 * h / 1.8; r = .30
    # the broom leans from the edge of the pedestal to his hand
    p0, p1 = np.array((-4.5, -2.3, z0 + .1)), np.array((x, -.45, z0 + .787 * h)); u = (p1 - p0) / np.linalg.norm(p1 - p0); v = np.cross(u, (0, 1., 0)); v /= np.linalg.norm(v); w = np.cross(u, v); n = (16, 9, 6)[L]; b.tube([tuple(p0 + u * 3.4), tuple(p1 + u * 2.4)], r, SABAO2, (12, 8, 5)[L])
    b.grid(np.array([[tuple(p0 + u * s_ + (v * math.cos(a) * 1.0 + w * math.sin(a) * .62) * q) for a in np.arange(n) * TAU / n] for s_, q in ((0, 1.95), (1.3, 1.7), (2.9, 1.0), (3.4, .5), (3.7, .36))]), SABAO, closed_v=True); [b.tube([tuple(p0 + u * .02 + (v * math.cos(a) + w * math.sin(a) * .62) * 1.98), tuple(p0 + u * 2.8 + (v * math.cos(a) + w * math.sin(a) * .62) * 1.06)], .09, SABAO2, 4) for a in np.arange(22) * TAU / 22] if L == 0 else None
    P.solid(0, 0, 0, 10.4, 10.4, z0); P.solid(0, 0, z0, 8, 6, 24); P.solid(0, 0, z0 + 21, 27, 3.4, 4); [P.light((s * 9, -9, 1), 'fff2d8', 30) for s in (-1, 1)]; return P


def mirante_a(L):
    """Round terrace on a rock: paving, a parapet with openings, coin telescopes."""
    r = 17.; P = Prefab(2 * r + .6, 2 * r + .6, 1.4, seed=14); b = P.b; n = (36, 18, 12)[L]; b.revolve([(0, .12), (r, .12), (r + .3, 0), (r + .3, -3.5)], CO, n, 'z', (0, 0, 0)); [b.revolve([(q, .125), (q + .5, .125)], SABAO2, n, 'z', (0, 0, 0)) for q in (5, 9, 13)] if L == 0 else None
    for i in range(n):
        a0, a1 = TAU * i / n, TAU * (i + 1) / n; am = (a0 + a1) / 2
        if abs(math.atan2(math.sin(am + math.pi / 2), math.cos(am + math.pi / 2))) < .17: continue
        q = lambda R_, a, z: (R_ * math.cos(a), R_ * math.sin(a), z); b.add([q(r - .1, a0, .1), q(r - .1, a1, .1), q(r - .1, a1, 1.0), q(r - .1, a0, 1.0), q(r + .2, a0, .1), q(r + .2, a1, .1), q(r + .2, a1, 1.0), q(r + .2, a0, 1.0)], [(1, 0, 3, 2), (4, 5, 6, 7), (3, 7, 6, 2)], CAL); b.add([q(r - .2, a0, 1.0), q(r - .2, a1, 1.0), q(r + .3, a1, 1.0), q(r + .3, a0, 1.0), q(r - .2, a0, 1.14), q(r - .2, a1, 1.14), q(r + .3, a1, 1.14), q(r + .3, a0, 1.14)], [(4, 7, 6, 5), (0, 4, 5, 1), (3, 2, 6, 7)], SABAO2)
    for i in range(24):
        a = TAU * (i + .5) / 24
        if abs(math.atan2(math.sin(a + math.pi / 2), math.cos(a + math.pi / 2))) < .2: continue
        P.solid(r * math.cos(a), r * math.sin(a), 0, .4, 4.6, 1.15, a)
    if L < 2:
        for a in (.4, 1.4, 2.4, 3.3, 5.9): x, y = (r - 1.1) * math.cos(a), (r - 1.1) * math.sin(a); b.tube([(x, y, .1), (x, y, 1.15)], .06, ACO, 7); b.box((x, y, 1.32), (.62, .2, .24), Mat('2f6fb5', .4), .05, 1, rot=giro(0, 0, a))
    P.solid(0, 0, -1.2, 2 * r * .86, 2 * r * .86, 1.32); return P


# ------------------------------------------------------------------ the cable car
def est_b(L):
    """Station of the cable car: a slab like a wing over the great wheel, open towards the cable."""
    P = Prefab(12, 13, 8.4, seed=15); b, rg = P.b, P.rg; b.box((0, 0, .1), (11.6, 12.6, .2), BR2); P.solid(0, 0, 0, 11.6, 12.6, .2); VM = Mat('c8322b', .5)
    b.add([(sx * 5.9, y, z) for sx in (-1, 1) for y, z in ((-6.6, 6.9), (6.4, 5.4), (6.4, 5.0), (-6.6, 6.2))], [(0, 1, 5, 4), (3, 7, 6, 2), (0, 4, 7, 3), (1, 2, 6, 5), (0, 3, 2, 1), (4, 5, 6, 7)], BR); [b.box((sx * 5.93, -.1, 5.95), (.1, 12.8, .34), VM, rot=giro(-.115, 0, 0)) for sx in (-1, 1)]
    for x in (-4.9, 4.9):
        for y in (-3.6, 4.6): b.box((x, y, 3.), (.42, .7, 5.9), BR, .04 if L == 0 else 0, 1); P.solid(x, y, 0, .5, .8, 5.2)
    F = arch.Face(b, (-5.6, 5.6, .2), (1, 0, 0), L); F.box(0, 0, 11.2, 4.8, -.24, 0, BR2, costas=True); [F.glaze(1 + 2.4 * i, 1.2, 3 + 2.4 * i, 3.6, rg, L, -.03, 2, 1, ACO, .06, ty='loja') for i in range(4)]; P.solid(0, 5.7, 0, 11.2, .3, 5)
    b.revolve([(1.75, -.10), (1.9, 0), (1.75, .10), (1.58, .05), (1.58, -.05), (1.75, -.10)], VM, 26 if L == 0 else 10, 'z', (0, 0, 3.1)); [b.tube([(0, 0, 3.1), (1.65 * math.cos(a), 1.65 * math.sin(a), 3.1)], .06, ACO, 5) for a in np.arange(6) * TAU / 6] if L < 2 else None; b.tube([(0, 0, 3.0), (0, 0, 6.1)], .2, ACO, 8 if L == 0 else 4); P.olho((3, 0, 2), (-3, 0, 2)); P.sign(arch.Face(b, (-5.9, -6.6, 0), (1, 0, 0), L), 3.2, 6.28, 8.6, 6.82, .04); P.light((0, -1, 4.6), 'fff2d8', 12); return P


def torre_g(L):
    """Support of the cable on the middle rock: two leaning legs and a saddle. Origin at the cable."""
    P = Prefab(4.4, 2.4, .4, seed=17); b = P.b; [b.tube([(s * 1.9, 0, -11.), (s * .35, 0, -.5)], .26, BR, 8 if L == 0 else 4) for s in (-1, 1)]; b.box((0, 0, -.42), (4.2, .5, .34), ACO); [b.box((s * 1.75, 0, -.12), (.18, 2.2, .24), PRETO) for s in (-1, 1)]; b.tube([(-1.1, 0, -5.6), (1.1, 0, -5.6)], .14, BR, 6 if L == 0 else 3); [P.solid(s * 1.5, 0, -11, .9, .9, 5) for s in (-1, 1)]; return P


def gond_g(L):
    """Cabin of the cable car, all glass and curves: origin at the cable, floor 2.75 below it, the bench where the chairlift has its seat (ASSENTO in teleferico.ts)."""
    P = Prefab(2.2, 2.6, .2, seed=16); b = P.b; VM = Mat('d9382b', .35); n = (20, 12, 8)[L]; s = lambda f, z: [(f * 1.06 * math.copysign(abs(math.cos(a)) ** .62, math.cos(a)), f * 1.26 * math.copysign(abs(math.sin(a)) ** .62, math.sin(a)), z) for a in np.arange(n) * TAU / n]
    b.box((0, 0, .02), (.14, .5, .14), PRETO); b.tube([(0, 0, .0), (0, 0, -.62)], .05, ACO, 6 if L == 0 else 4); R_ = [s(.55, -.60), s(.9, -.66), s(1.0, -.80), s(1.03, -1.0)]; b.grid(np.array(R_), VM, closed_v=True); b.add(s(.55, -.60), [tuple(range(n))], VM)
    G = [s(1.03, -1.0), s(1.06, -1.6), s(1.04, -2.05)]; R2 = [s(1.04, -2.05), s(1.0, -2.5), s(.8, -2.72), s(.5, -2.78)]; b.grid(np.array(R2), VM, closed_v=True); b.add(s(.5, -2.78), [tuple(range(n))[::-1]], VM); b.add(s(.97, -2.72), [tuple(range(n))], BR2); b.grid(np.array([s(.97, -2.72), s(1.0, -2.05)]), BR2, closed_v=True, flip=True); [b.tube([s(1.045, -1.0)[i], s(1.07, -1.6)[i], s(1.05, -2.06)[i]], .025, BR, 5 if L == 0 else 3) for i in range(0, n, 5 if L == 0 else 3)] if L < 2 else None
    b.tube([*s(1.05, -2.05), s(1.05, -2.05)[0]], .03, BR, 5 if L == 0 else 3, caps=False); b.box((0, .06, -2.335), (1.5, .5, .07), WOODL, .02 if L == 0 else 0, 1); b.box((0, .33, -1.98), (1.5, .05, .5), WOODL, .02 if L == 0 else 0, 1); b.box((0, .1, -2.55), (1.3, .4, .36), BR2); return P


# ------------------------------------------------------------------ steps of tiles, boats of the lagoon
def escad_a(L):
    """Five metres of the coloured staircase: every riser of its own tiles, red walls at the sides with baths full of flowers."""
    n = 12; run, h = 4.8, 17.6 / 9; w = 5.6; P = Prefab(w + 1.6, run, h + 1.2, seed=18); b = P.b; VM = Mat('b8261f', .5); C = [Mat(c, .25, 0, 'azulejo', k / 255) for c, k in (('f2c028', 0), ('ffffff', 1), ('2f8f5a', 2), ('ffffff', 0), ('2f6fb5', 3), ('f2b81c', 1), ('d9382b', 0), ('ffffff', 3))]
    for i in range(n):
        y, z = -run / 2 + run * i / n, h * i / n; dz = h / n; b.add([(-w / 2, y, z - .35), (w / 2, y, z - .35), (w / 2, y, z + dz), (-w / 2, y, z + dz)], [(0, 1, 2, 3)], VM); b.add([(-w / 2, y, z + dz), (w / 2, y, z + dz), (w / 2, y + run / n, z + dz), (-w / 2, y + run / n, z + dz)], [(0, 1, 2, 3)], Mat('b9a898', .85))
        m = (14, 5, 1)[L]; [b.add([(-w / 2 + w * j / m + .01, y - .012, z + .012), (-w / 2 + w * (j + 1) / m - .01, y - .012, z + .012), (-w / 2 + w * (j + 1) / m - .01, y - .012, z + dz - .012), (-w / 2 + w * j / m + .01, y - .012, z + dz - .012)], [(0, 1, 2, 3)], C[(i * 5 + j * 3 + (i * j) % 4) % 8]) for j in range(m)]
    for s in (-1, 1): # side walls, rising with the steps
        x0, x1 = s * w / 2, s * (w / 2 + .7); b.add([(x, y, z) for x in (x0, x1) for y, z in ((-run / 2, -.6), (run / 2, h - .6), (run / 2, h + .75), (-run / 2, .75))], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (0, 3, 7, 4), (1, 5, 6, 2)], VM); P.casco([(x, y, z) for x in (x0, x1) for y, z in ((-run / 2, -.6), (run / 2, h - .6), (run / 2, h + .75), (-run / 2, .75))])
        if L < 2: b.box((s * (w / 2 + .35), 0, h / 2 + .95), (.62, 1.5, .42), [WHITE, FEST[1]][(s + 1) // 2], .1 if L == 0 else 0, 3); [b.sphere((s * (w / 2 + .35) + .16 * math.sin(i * 2.1), -.55 + .22 * i, h / 2 + 1.2 + .05 * (i % 2)), .2, [Mat('3f7a3a', .9), FEST[4], Mat('4f8a3f', .9)][i % 3], 5, 7) for i in range(6)] if L == 0 else None
    return P


def pedal_c(L):
    """Pedal boat in the shape of a swan."""
    P = Prefab(1.9, 3., 2.4, seed=19); b = P.b; BC = Mat('f6f4ee', .4); n = (18, 10, 6)[L]; S = [(.98 * math.sin(math.pi * v) ** .6 * (1 - .15 * v), -1.45 + 2.9 * v) for v in np.linspace(.02, .98, n // 2 + 2)]
    for a, c, k in ((-.18, .28, .82), (.28, .62, 1.)): b.grid(np.array([[(s * x * (k if z == a else 1), y, z) for s in (-1, 1)] for z in (a,) for x, y in S]), BC, flip=True); R_ = lambda f, z: [(x * f, y, z) for x, y in S] + [(-x * f, y, z) for x, y in S[::-1]]; b.grid(np.array([R_(k * (.9 if a < 0 else 1.), a), R_(1., c)]), BC, closed_v=True)
    b.add([(x * .98, y, .60) for x, y in S] + [(-x * .98, y, .60) for x, y in S[::-1]], [tuple(range(2 * len(S)))], Mat('dfe8ea', .5)); K = catmull(np.array([(0, -1.2, .5), (0, -1.55, 1.0), (0, -1.42, 1.6), (0, -1.05, 1.95), (0, -1.28, 2.2), (0, -1.56, 2.12)], float), (6, 3, 1)[L]); b.tube([tuple(p) for p in K], .15, BC, (10, 6, 4)[L]); b.sphere((0, -1.5, 2.16), .2, BC, (8, 5, 4)[L], (10, 7, 5)[L]); b.add([(-.08, -1.66, 2.14), (.08, -1.66, 2.14), (0, -1.98, 2.02), (0, -1.68, 2.02)], [(0, 1, 2), (1, 3, 2), (3, 0, 2)], FEST[5])
    if L < 2: [b.sphere((s * .13, -1.62, 2.22), .03, DARK, 4, 6) for s in (-1, 1)]; [b.box((s * .4, .2, .72), (.62, .6, .16), Mat('2f6fb5', .7), .04 if L == 0 else 0, 1) for s in (-1, 1)]; [b.box((s * .4, .52, .98), (.62, .1, .5), Mat('2f6fb5', .7), .04 if L == 0 else 0, 1) for s in (-1, 1)]; [plumas(b, (s * .75, .55), 5, .05, .8, s * .5, s * 1.35, .6, [BC], L, .2, False) for s in (-1, 1)]
    P.solid(0, 0, 0, 1.7, 2.8, .7); return P


def lapa(L, k): return azul(L, 30 + k, (9.4, 12.4, 10.4, 8.2)[k], 12.5, (2, 3, 2, 3)[k], (3, 4, 3, 2)[k], 0, ('platibanda', 'platibanda', 'beiral', 'beiral')[k], ('cada', 'longa', 'longa', 'cada')[k], False, 4.4, 4.0, True)


REG = dict(arcos_b=arcos_b, bonde_a=lambda L: bonde(L, 1), bonde_b=lambda L: bonde(L, 0), sambo_a=sambo_a, apot_a=apot_a, alego_a=lambda L: carro(L, 0), alego_b=lambda L: carro(L, 1), alego_c=lambda L: carro(L, 2), museu_d=museu_d, conf_c=conf_c, estad_m=estad_m, monum_a=monum_a, mirante_a=mirante_a, est_b=est_b, gond_g=gond_g, torre_g=torre_g, escad_a=escad_a, pedal_c=pedal_c, placa_g=placa_d, lapa_a=lambda L: lapa(L, 0), lapa_b=lambda L: lapa(L, 1), lapa_c=lambda L: lapa(L, 2), lapa_d=lambda L: lapa(L, 3))
if __name__ == '__main__': arch.run(REG)
