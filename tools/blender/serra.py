"""The highlands above Blumenópolis: the pierced rock at the end of its ledge, the parish church of Urubici with its four pink vaults and the sun in its front, the lookout over the road in bends, parapets, dry stone walls of the drovers, houses of araucaria boards, the stall of hot pine nuts and the fire of dry branches they are roasted in, apple trees and crates, sheep, azure jays and the cone that falls from the pine."""
import math
from comum import *
import arch, feira as Fe, flora, sdf as S
from vslib import Baked
from lencois import giro, PRETO
from neblina import MAD, MAD2, hexc

TAU = 2 * math.pi; BR = Mat('f4f3ee', .6); CO = Mat('b9b6af', .9); CO2 = Mat('8d8a84', .92); ACO = Mat('9aa2a6', .4, .7); PAU = Mat('6a4a2e', .85); PAU2 = Mat('8a6a44', .88); GX = Mat('2f4c57', .07, .2, 'glass'); LAMP_ = Mat('fff0c8', .2, 0, 'lamp'); CANT = Mat('9a938a', .92, 0, 'cantaria'); TEL = Mat('b0646c', .62, .15); TEL2 = Mat('9c555e', .62, .15); PINHO = [Mat(c, .85) for c in ('a4703c', '96642f', 'b17d48', '8a5a2c')]; MACA = [Mat(c, .35) for c in ('c4202a', 'b01824', 'd8362c', 'c83a24', 'a81420')]


def corpo(P, f, lo, hi, L, look, tris, kind='generic', passo=(.0075, .014), ao=.5):
    """A solid out of a distance field in game axes, thinned, with its own colours; kind: what the surface is made of."""
    import fast_simplification as FS; from mathutils.bvhtree import BVHTree; from vslib import ambient, KIND
    V, F = S.mesh(f, lo, hi, passo[0] if L < 2 else passo[1]); V, F = FS.simplify(V.astype(np.float32), F.astype(np.int32), target_count=tris[L], agg=4); V = V.astype(float); N_ = S.grad(f, V, passo[0] * .6); C_, B_ = look(V, N_); X = np.c_[V[:, 0], -V[:, 2], V[:, 1]]; M_ = np.c_[N_[:, 0], -N_[:, 2], N_[:, 1]]
    a = ambient(X, M_, BVHTree.FromPolygons([tuple(q) for q in X], [tuple(int(k) for k in q) for q in F]), 26, ao, 0.) if L < 2 else np.full(len(X), .9); P.cards = Baked(X, M_, np.c_[np.clip(C_, 0, 1), a], np.c_[B_, np.zeros(len(B_)), np.full(len(B_), KIND[kind] / 255), np.zeros(len(B_))], F.ravel().astype(np.uint32)); return P


# ------------------------------------------------------------------ rock
def pedra_furada(L):
    """The window of rock below the Morro da Igreja: a pale block at the end of a ledge, thirteen metres high, with a round hole one can see the plain through."""
    P = Prefab(30, 14, 17, seed=231)
    def f(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]; n = S.noise(p, .55, 3) * .55 + S.noise(p, 1.7, 5) * .20; est = .22 * np.sin(y * 2.3 + .5 * S.noise(p, .3, 9)); top = 12.6 + .9 * np.sin(x * .32 + 1.) - .035 * np.maximum(0, x) ** 2
        lado = np.maximum(-10.2 + .16 * y - x, x - (10.4 - .30 * y)); d = S.smax(S.smax(lado, np.abs(z) - (3.5 - .10 * y), 1.4), y - top, 1.2); e = (np.hypot((x + 2.4) / 3.0, (y - 6.9) / 4.5) - 1) * 3.3; d = S.smax(d, -e, .7)
        base = S.ell(p, (1.5, -5.2, .4), (15., 6.8, 7.2)); return S.smin(d + n + est, base + n * 1.2, 1.6)
    def look(p, n_):
        y = p[:, 1]; j = S.noise(p, .8, 7); k = S.noise(p, 2.6, 11); C = Fe.tint('b3aca2', (.5 + .5 * j, '8f877d'), (np.clip(k, 0, 1) * .6, 'd6d0c5'), (Fe.step(.2, .9, np.sin(y * 2.3 + j)) * .30, '6f675e'), (Fe.step(.5, .85, n_[:, 1]) * Fe.step(9., 1., y) * .9, '5f7a34'), (Fe.step(.62, .9, n_[:, 1]) * Fe.step(9., 12., y) * .7, '6f8440')); return C, np.full(len(p), .92)
    corpo(P, f, (-15.5, -2.0, -8.), (17., 14.6, 8.), L, look, (5200, 1100, 240), 'rocha', (.22, .42), .55); [P.solid(x, 0, z, w, 5.6, h) for x, z, w, h in ((-8.0, -1, 4.6, 12.5), (4.6, -1, 7.0, 10.5), (-2.4, -1, 8.0, 2.6), (-2.4, 11.2, 7.0, 1.6))]; return P


def taipa(L):
    """Four metres of the dry stone walls that the drovers left all over the highlands, two hundred years old and still holding cattle."""
    P = Prefab(4.1, 1.0, 1.35, seed=232); b, rg = P.b, P.rg; C = [Mat(c, .95, 0, 'generic', .3) for c in ('8d867b', '7d766c', '9c958a', '6f6960', '887f70')]; b.box((0, 0, .58), (4.0, .50 if L == 0 else .70, 1.16), CANT, 0, 1, None, (1, .74)); P.solid(0, 0, -.3, 4.0, .72, 1.5)
    if L == 0:
        for lado in (-1, 1):
            for c in range(3):
                x = -2.0 + rg.uniform(0, .2)
                while x < 1.85: w = rg.uniform(.40, .74); h = .40; V, F = flora.block(rg, (w * .56, .18, h * .56), int(rg.integers(9999)), 7, 0, 0); b.add(V + ((x + w / 2), lado * (.27 - .045 * c), .20 + c * .375 + rg.uniform(-.02, .02)), F, [C[int(rg.integers(5))]] * len(F)); x += w * .96
        x = -2.0
        while x < 1.8: w = rg.uniform(.38, .66); V, F = flora.block(rg, (w * .56, .33, .13), int(rg.integers(9999)), 7, 0, 0); b.add(V + (x + w / 2, rg.uniform(-.03, .03), 1.22), F, [C[int(rg.integers(5))]] * len(F)); x += w * .97
    else: b.box((0, 0, 1.2), (4.0, .62, .14), C[2])
    return P


# ------------------------------------------------------------------ the road and the lookout
def mureta(L):
    """Parapet of the road in bends: whitewashed concrete with a gap for the water, reflectors in both directions."""
    P = Prefab(4.05, .5, .85, seed=233); b = P.b; e = .03 if L == 0 else 0; [b.box((x, 0, .34), (1.72, .30, .92), BR, e, 1, None, (1, .8)) for x in (-1.08, 1.08)]; b.box((0, 0, .70), (.50, .22, .20), BR, e, 1); L < 2 and [b.box((x, s * .135, .62), (.10, .03, .10), Mat('d8261c' if s > 0 else 'f4c430', .3)) for x in (-1.08, 1.08) for s in (-1, 1)]; P.solid(0, 0, -.4, 4.0, .34, 1.25); return P


def mirante(L):
    """The lookout: a low wall of stone in a shallow bow over the edge, two telescopes for coins, and a frame of trunks to have one's picture taken in with the whole road behind."""
    P = Prefab(33, 9, 5.2, seed=234); b = P.b; B0 = L == 0; n = 12; q = lambda x: -3.0 * (1 - (x / 15.5) ** 2) - .2; X = np.linspace(-15.5, 15.5, n + 1)
    for x0, x1 in zip(X, X[1:]):
        y0, y1 = q(x0), q(x1); a = math.atan2(y1 - y0, x1 - x0); l = math.hypot(x1 - x0, y1 - y0); c = ((x0 + x1) / 2, (y0 + y1) / 2); b.box((*c, .20), (l + .10, .46, 1.5), CANT, 0, 1, giro(0, 0, a)); b.box((*c, 1.0), (l + .12, .62, .12), CO, .02 if B0 else 0, 1, giro(0, 0, a)); P.solid(*c, -.6, l + .05, .5, 1.66, a)
    for x in (-10.2, -4.4): y = q(x) + 1.0; b.revolve([(.24, 0), (.20, .08), (.07, .12), (.06, 1.12), (.0, 1.14)], ACO, (12, 7, 4)[L], 'z', (x, y, 0)); b.box((x, y, 1.30), (.34, .46, .26), Mat('2f6fb0', .4, .3), .05 if B0 else 0, 2); L < 2 and [b.tube([(x + s * .09, y - .20, 1.32), (x + s * .09, y - .38, 1.31)], .05, PRETO, 8 if B0 else 4) for s in (-1, 1)]; P.solid(x, y, 0, .4, .5, 1.4)
    xm = 6.6; ym = q(xm) + 1.5; [b.tube([(xm + s * 2.05, ym, -.3), (xm + s * 2.02, ym, 1.6), (xm + s * 2.05, ym, 3.55)], .15, PAU, 9 if B0 else 4) for s in (-1, 1)]; [b.tube([(xm - 2.35, ym, z), (xm + 2.35, ym, z)], .13, PAU, 8 if B0 else 4) for z in (.62, 3.45)]; b.box((xm, ym, 4.02), (4.7, .10, .92), Mat('4a321e', .85), .03 if B0 else 0, 1); P.sign(Face(b, (xm + 2.35, ym + .05, 0), (-1, 0, 0), L), .12, 3.64, 4.58, 4.40, .02, 'nome'); [P.solid(xm + s * 2.05, ym, 0, .32, .32, 3.6) for s in (-1, 1)]; P.solid(xm, ym, 0, 4.2, .26, .74); P.light((xm, ym + 1.2, 3.2), 'ffe2b0', 9); return P


def placa(L):
    """Sign of the highlands: a board between two trunks with a little araucaria cut out on top."""
    P = Prefab(7.2, 1.2, 4.6, seed=235); b = P.b; e = .05 if L == 0 else 0; [b.tube([(x, 0, -.4), (x, 0, 3.3)], .17, PAU, 9 if L == 0 else 4) for x in (-2.95, 2.95)]; b.box((0, 0, 2.05), (5.9, .18, 1.9), Mat('5a3c22', .85), e, 1); P.sign(Face(b, (-2.95, -.09, 0), (1, 0, 0), L), .12, 1.18, 5.78, 2.92, .02, 'nome'); V = Mat('4a6a2c', .85)
    b.box((0, 0, 3.35), (.12, .10, .80), PAU2); [b.sphere((x, 0, z), (r, .10, .15), V, 4 if L else 6, 6 if L else 10) for x, z, r in ((0, 3.95, .30), (-.42, 3.82, .22), (.42, 3.82, .22), (-.62, 3.62, .16), (.62, 3.62, .16))]; L < 2 and [b.tube([(0, 0, 3.5), (s * .3, 0, 3.55), (s * .6, 0, 3.62 + .1)], .025, PAU2, 4) for s in (-1, 1)]; [P.solid(x, 0, 0, .36, .36, 3.4) for x in (-2.95, 2.95)]; P.solid(0, 0, 1.1, 5.9, .2, 1.9); P.light((0, -1.3, 2.8), 'ffe2b0', 6); return P


# ------------------------------------------------------------------ the church of Urubici
def igreja(L):
    """Four parabolic vaults of rose-coloured sheets that meet under a lantern, standing on fins of white concrete; in the front a wall of white mosaic with the sun of stained glass whose rays fall towards the door."""
    P = Prefab(32, 37, 23, seed=236); b, rg = P.b, P.rg; B0 = L == 0; Z0, W, H = 1.2, 8.6, 17.6; zb = Z0 + 2.7; m = (22, 12, 6)[L]; MOS = Mat('ece9e0', .9); ESC = Mat('5c5653', .9); PAR = Mat('d9d4ca', .85); cur = lambda t: (W * t, zb + (H - zb) * (1 - abs(t) ** 1.62)); T = np.linspace(-1, 1, m + 1)
    b.box((0, 1.0, Z0 / 2 - .3), (30, 33, Z0 + .6), CANT); P.solid(0, 1.0, -.6, 30, 33, Z0 + .6); b.add([(-15, -15.5, Z0 + .005), (15, -15.5, Z0 + .005), (15, 17.5, Z0 + .005), (-15, 17.5, Z0 + .005)], [(0, 1, 2, 3)], CO)
    for k in range(5): b.box((0, -15.5 - .36 * (k + .5), (Z0 - .24 * (k + 1)) / 2 - .2 + .1), (9.0, .36, Z0 - .24 * (k + 1) + .6), CO); P.solid(0, -15.5 - .36 * (k + .5), -.5, 9, .36, Z0 - .24 * (k + 1) + .5 + .2)
    def braco(a, r0, r1, vidro): # one arm: a: where it points; from r0 to r1 from the middle
        c, s = math.cos(a), math.sin(a); w = lambda x, d, z: (d * c - x * s, 1.5 + d * s + x * c, z); G = np.array([[w(*[cur(t)[0], d][:2], cur(t)[1]) for t in T] for d in (r0, r1)]); b.grid(G, TEL, matfn=lambda i, j: TEL if (j // 2) % 2 else TEL2); I = np.array([[w(cur(t)[0] * .965, d, cur(t)[1] - .34) for t in T] for d in (r0, r1)]); b.grid(I, ESC, flip=True); b.grid(np.array([[tuple(v) for v in G[1]], [tuple(v) for v in I[1]]]), BR)
        for t in (-1, 1): b.add([w(W * t, r0, zb), w(W * t, r1, zb), w(W * t * .965, r1, zb - .34), w(W * t * .965, r0, zb - .34)], [(0, 1, 2, 3) if t > 0 else (3, 2, 1, 0)], BR)
        if B0: # seams of the sheets
            for d in np.arange(r0 + .6, r1 - .2, 1.08): b.tube([w(cur(t)[0] * 1.004, d, cur(t)[1] + .05) for t in T], .045, TEL2, 3, caps=False)
        for lado in (-1, 1): # low wall behind the fins
            x = lado * (W - 1.5); V = [w(x, r0, Z0 - .1), w(x, r1 - 1.6, Z0 - .1), w(x, r1 - 1.6, zb + 1.2), w(x, r0, zb + 1.2)]; b.add(V, [(0, 1, 2, 3) if lado > 0 else (3, 2, 1, 0)], ESC)
            if L < 2:
                for d in np.arange(r0 + 4.4, r1 - .4, 2.1): # the fins
                    F_ = [w(lado * (W - 1.5), d - .15, Z0 - .1), w(lado * (W + .2), d - .15, Z0 - .1), w(lado * (W - .05), d - .15, zb + .1), w(lado * (W - 1.5), d - .15, zb + 1.2)]; K = [w(lado * (W - 1.5), d + .15, Z0 - .1), w(lado * (W + .2), d + .15, Z0 - .1), w(lado * (W - .05), d + .15, zb + .1), w(lado * (W - 1.5), d + .15, zb + 1.2)]; o = lado > 0; b.add(F_ + K, [(3, 2, 1, 0) if o else (0, 1, 2, 3), (4, 5, 6, 7) if o else (7, 6, 5, 4), (1, 2, 6, 5) if o else (5, 6, 2, 1)], BR)
        # the front of the arm, drawn back under the vault
        d = r1 - (2.8 if vidro else 1.3); pt = lambda x, z, o=0.: w(x, d + o, z); k = .965; pr = [pt(cur(t)[0] * k, cur(t)[1] - .34) for t in T[::-1]]; b.poly([pt(-W * k, Z0)] + pr[::-1] + [pt(W * k, Z0)], MOS, flip=True)
        q = lambda x0, z0, x1, z1, o, mt: b.add([pt(x0, z0, o), pt(x1, z0, o), pt(x1, z1, o), pt(x0, z1, o)], [(3, 2, 1, 0)], mt)
        def caixa(x0, z0, x1, z1, o, mt): q(x0, z0, x1, z1, o, mt); L < 2 and b.add([pt(x0, z0, 0), pt(x1, z0, 0), pt(x1, z1, 0), pt(x0, z1, 0), pt(x0, z0, o), pt(x1, z0, o), pt(x1, z1, o), pt(x0, z1, o)], [(0, 1, 5, 4)[::-1], (1, 2, 6, 5)[::-1], (2, 3, 7, 6)[::-1], (3, 0, 4, 7)[::-1]], mt)
        q(-W * .88, Z0 + .1, W * .88, zb + 2.2, .03, GX); caixa(-W * .92, zb + 1.0, W * .92, zb + 1.28, .22, BR); caixa(-W * .86, zb + 2.2, W * .86, zb + 2.55, .26, BR); [caixa(x - .09, Z0, x + .09, zb + 2.3, .16, BR) for x in np.linspace(-W * .86, W * .86, (13, 9, 3)[L])]
        if vidro: caixa(-2.1, Z0, 2.1, Z0 + 3.3, .20, Mat('7a3a26', .6)); B0 and [caixa(x0, Z0 + .3 + i * 1.45, x0 + .72, Z0 + 1.55 + i * 1.45, .26, Mat('8c4630', .6)) for x0 in (-1.95, -1.0, .28, 1.23) for i in (0, 1)]
        if vidro and L < 2: # the sun: rings and rays of coloured glass
            cx, cz = 0., H - 4.7; CV = [Mat(c, .12, .1, 'glass') if 0 else Mat(c, .25) for c in ('2f6fc0', 'f4f0e2', 'e8b820', '2f9a5a', 'c8322b', '6fb4e0', 'f4f0e2', 'e8b820')]; na = 13
            for r0_, r1_, g in ((.25, 1.0, 0), (1.12, 1.9, 1), (2.05, 3.6, 2), (3.75, 5.2, 3)):
                for i in range(na):
                    a0, a1 = math.pi + math.pi * (i + .10) / na, math.pi + math.pi * (i + .90) / na; lim = lambda r, i: r * (1 - .27 * (abs(i - (na - 1) / 2) / (na / 2)) ** 1.6 * (r > 2)); r1q = lim(r1_, i); r0_q = lim(r0_, i); b.add([pt(cx + r * math.cos(t), cz + r * math.sin(t), .06) for r, t in ((r0_q, a0), (r1q, a0), (r1q, a1), (r0_q, a1))], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat('e8b820', .3) if g == 1 else CV[(i * 3 + g) % 8])
            B0 and [b.tube([pt(cx + .2 * math.cos(t), cz + .2 * math.sin(t), .08), pt(cx + lim(5.2, i - .5) * math.cos(t), cz + lim(5.2, i - .5) * math.sin(t), .08)], .05, PAR, 4, caps=False) for i, t in enumerate(math.pi + math.pi * np.arange(na + 1) / na)]; B0 and [b.tube([pt(cx + lim(r, (t - math.pi) / math.pi * na - .5) * math.cos(t), cz + lim(r, (t - math.pi) / math.pi * na - .5) * math.sin(t), .08) for t in np.linspace(math.pi, TAU, 21)], .05, PAR, 4, caps=False) for r in (1.06, 1.98, 3.68)]
    braco(-math.pi / 2, 0, 16.4, True); braco(0, 0, 14.2, False); braco(math.pi, 0, 14.2, False); braco(math.pi / 2, 0, 14.2, False)
    # the lantern over the crossing, turned by an eighth: grids of glass between concrete frames
    c0 = np.array((0, 1.5, 0)); Q = lambda r, z, i: tuple(c0 + (r * math.cos(math.pi / 2 * i), r * math.sin(math.pi / 2 * i), z)); R0, z1, z2 = 9.2, 16.6, 20.4
    for i in range(4):
        A, B = Q(R0, Z0, i), Q(R0, Z0, i + 1); A2, B2 = Q(R0 * .93, z1, i), Q(R0 * .93, z1, i + 1); b.add([A, B, B2, A2], [(0, 1, 2, 3)], PAR); f = lambda u, v, o=0.: tuple((np.array(A) * (1 - u) + np.array(B) * u) * (1 - v) + (np.array(A2) * (1 - u) + np.array(B2) * u) * v + np.array((math.cos(math.pi / 2 * i + math.pi / 4), math.sin(math.pi / 2 * i + math.pi / 4), 0)) * o)
        nu, nv = ((4, 9), (2, 4), (1, 1))[L]; [b.add([f(.27 + .46 * (u + .08) / nu, .30 + .66 * (v + .10) / nv, .04), f(.27 + .46 * (u + .92) / nu, .30 + .66 * (v + .10) / nv, .04), f(.27 + .46 * (u + .92) / nu, .30 + .66 * (v + .90) / nv, .04), f(.27 + .46 * (u + .08) / nu, .30 + .66 * (v + .90) / nv, .04)], [(0, 1, 2, 3)], GX) for u in range(nu) for v in range(nv)]
        E = [Q(R0 * 1.02, z1 - .1, i), Q(R0 * 1.02, z1 - .1, i + 1), Q(R0 * .80, z1 + 1.9, i + 1), Q(R0 * .80, z1 + 1.9, i), Q(R0 * .28, z2, i + 1), Q(R0 * .28, z2, i)]; b.add(E, [(0, 1, 2, 3)], TEL); b.add(E, [(3, 2, 4, 5)], TEL2); B0 and [b.tube([tuple(np.array(E[0]) * (1 - u) + np.array(E[1]) * u), tuple(np.array(E[3]) * (1 - u) + np.array(E[2]) * u), tuple(np.array(E[5]) * (1 - u) + np.array(E[4]) * u)], .05, TEL2, 3, caps=False) for u in np.arange(.1, 1, .1)]
    b.add([Q(R0 * .28, z2, i) for i in range(4)], [(0, 1, 2, 3)], TEL2); L < 2 and [b.tube([tuple(c0 + (1.7 * math.cos(a), 1.7 * math.sin(a), z2 - .1)), tuple(c0 + (2.0 * math.cos(a), 2.0 * math.sin(a), z2 + 1.3))], .09, PAR, 5 if B0 else 3) for a in np.arange(12) * TAU / 12 + .1]; b.tube([tuple(c0 + (0, 0, z2)), tuple(c0 + (0, 0, z2 + 3.0))], .08, PAR, 6 if B0 else 3); b.box((0, 1.5, z2 + 2.3), (1.1, .12, .14), PAR)
    for x, y, w_, d_, h_ in ((0, -5.6, 13.6, 15.4, 9), (0, 1.5, 25.6, 13.6, 9), (0, 9.4, 13.6, 11.4, 9), (0, 1.5, 11, 11, 20)): P.solid(x, y, Z0, w_, d_, h_ - Z0)
    P.sign(Face(b, (-3.4, -15.52, 0), (1, 0, 0), L), 0, .30, 0, .30, 0, 'nome') if 0 else None; [P.light((x, -14.6, 3.6), 'ffe2b0', 12) for x in (-5, 5)]; P.light((0, -12.6, 9), 'ffd890', 10); return P


# ------------------------------------------------------------------ houses, stall, fire
def casa(L, v=0):
    """A house of the highlands: araucaria boards with battens over the joints, painted long ago, fretwork along the eaves, a porch, a stone footing and a chimney that never rests in July."""
    w, d, h = (8.6, 7.4, 3.0) if v == 0 else (6.8, 6.4, 2.9); P = Prefab(w + 1.6, d + 3.4, 7.2, seed=237 + v); b, rg = P.b, P.rg; B0 = L == 0; TA = Mat('ffffff', .88, 0, 'wall'); TR = Mat('ffffff', .7, 0, 'wall2'); ZN = Mat('8f5a48', .75) if v == 0 else Mat('7f8486', .5, .5); z0 = .55; b.box((0, 0, z0 / 2 - .2), (w + .12, d + .12, z0 + .4), CANT); P.solid(0, 0, -.4, w, d, h + z0 + .4)
    ab = [[(w * .5 - .5, 0, w * .5 + .5, 2.15), (w * .13, .85, w * .13 + 1.15, 2.05), (w * .72, .85, w * .72 + 1.15, 2.05)], [(d * .22, .85, d * .22 + 1.1, 2.05), (d * .62, .85, d * .62 + 1.1, 2.05)], [(w * .3, .85, w * .3 + 1.1, 2.05)], [(d * .42, .85, d * .42 + 1.1, 2.05)]]
    for k, F in enumerate(arch.faces(b, w, d, 0, 0, z0)):
        F.wall(0, 0, F.L, h, ab[k], TA, L, .12); [F.box(x - .025, 0, x + .025, h, 0, .025, TA, ('top', 'bottom')) for x in np.arange(.15, F.L, .30) if B0 and not any(q[0] - .1 < x < q[2] + .1 for q in ab[k])]
        for i, q in enumerate(ab[k]):
            if k == 0 and i == 0: F.door(*q, Mat('5a3a22', .7), L, .1, 2, 0., 1)
            else: F.glaze(*q, rg, L, .10, 2, 2, TR, .07, 0., bar=.04); L < 2 and [F.box(x0, q[1] - .02, x0 + .52, q[3] + .02, 0, .05, TR) for x0 in (q[0] - .56, q[2] + .04)]
        F.box(0, h - .16, F.L, h, 0, .05, TR)
    zt = z0 + h; r = 2.7; o = .55; b.add([(-w / 2 - o, -d / 2 - o, zt - .22), (w / 2 + o, -d / 2 - o, zt - .22), (w / 2 + o, 0, zt + r), (-w / 2 - o, 0, zt + r)], [(0, 1, 2, 3), (3, 2, 1, 0)], ZN); b.add([(w / 2 + o, d / 2 + o, zt - .22), (-w / 2 - o, d / 2 + o, zt - .22), (-w / 2 - o, 0, zt + r), (w / 2 + o, 0, zt + r)], [(0, 1, 2, 3), (3, 2, 1, 0)], ZN); b.box((0, 0, zt + r), (w + 2 * o, .24, .10), ZN)
    for s in (-1, 1): b.add([(s * w / 2, -d / 2, zt - .02), (s * w / 2, d / 2, zt - .02), (s * w / 2, 0, zt + r - .22)], [(0, 1, 2) if s > 0 else (2, 1, 0)], TA); L < 2 and (b.box((s * (w / 2 + .03), 0, zt + 1.05), (.06, .8, .9), TR), b.box((s * (w / 2 + .07), 0, zt + 1.05), (.04, .6, .7), GX))
    if L < 2: # fretwork
        n = int((w + 2 * o) / (.22 if B0 else .66)); p = (w + 2 * o) / n
        for s in (-1, 1): [b.add([(-w / 2 - o + p * i, s * (d / 2 + o), zt - .22), (-w / 2 - o + p * (i + 1), s * (d / 2 + o), zt - .22), (-w / 2 - o + p * (i + .82), s * (d / 2 + o), zt - .36), (-w / 2 - o + p * (i + .5), s * (d / 2 + o), zt - .47), (-w / 2 - o + p * (i + .18), s * (d / 2 + o), zt - .36)], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], TR) for i in range(n)]
        ne = 12 if B0 else 4
        for sx in (-1, 1):
            for sy in (-1, 1): E = [np.array((sx * (w / 2 + o), sy * (d / 2 + o) * (1 - t), zt - .22 + (r + .22) * t)) for t in np.linspace(0, 1, ne + 1)]; [b.add([tuple(E[i]), tuple(E[i + 1]), tuple((E[i] + E[i + 1]) / 2 - (0, 0, .26))], [(0, 1, 2), (2, 1, 0)], TR) for i in range(ne)]
    # the porch
    yv = -d / 2 - 1.9; b.box((0, (yv - d / 2) / 2 - .0, z0 - .07), (w * .78, 1.9, .14), PINHO[0]); P.solid(0, (yv - d / 2) / 2, 0, w * .78, 1.9, z0); b.box((0, (yv - d / 2) / 2 + .1, z0 / 2 - .22), (w * .74, 1.6, z0 + .1), CANT); b.add([(-w * .43, yv - .3, zt - .75), (w * .43, yv - .3, zt - .75), (w * .43, -d / 2, zt - .12), (-w * .43, -d / 2, zt - .12)], [(0, 1, 2, 3), (3, 2, 1, 0)], ZN); L < 2 and [b.box((x, yv + .08, (z0 + zt - .72) / 2), (.13, .13, zt - .72 - z0), TR) for x in np.linspace(-w * .38, w * .38, 4)]
    if B0:
        for x0, x1 in ((-w * .38, -w * .127), (w * .127, w * .38)): b.box(((x0 + x1) / 2, yv + .08, z0 + .85), (x1 - x0, .08, .07), TR); [b.box((x, yv + .08, z0 + .45), (.05, .04, .78), TR) for x in np.arange(x0 + .16, x1 - .08, .2)]
    for x in (-w * .25, w * .25): P.solid(x, yv + .08, z0, w * .25, .1, .9)
    b.box((0, yv - .25, z0 / 2 - .15), (1.4, .5, z0 * .55 + .3), CANT); P.solid(0, yv - .25, -.2, 1.4, .5, z0 * .55 + .2); b.box((w * .30, d * .22, zt + 1.7), (.62, .62, 3.4), CANT); b.box((w * .30, d * .22, zt + 3.45), (.78, .78, .14), CO); L < 2 and b.box((-w * .27, yv + .75, z0 + .42), (1.5, .40, .07), PINHO[1]); P.light((0, yv + .5, zt - 1.0), 'ffd08a', 9); return P


def pinha_m(b, c, r, L, abre=0.):
    """A cone of the araucaria: a ball of close scales, each with a hooked tip."""
    G = [Mat(x, .8) for x in ('6f6a34', '7f7638', '8a6a34', '5f5c2e')]; b.sphere(c, (r * .93, r * .93, r * .96), G[3], (7, 5, 3)[L], (10, 7, 5)[L])
    if L == 0:
        for i in range(74): z = 1 - 2 * (i + .5) / 74; q = math.sqrt(1 - z * z); a = i * 2.39996; d = np.array((q * math.cos(a), q * math.sin(a), z)); u = np.cross(d, (0, 0, 1.) if abs(z) < .9 else (1., 0, 0)); u /= np.linalg.norm(u); w = np.cross(d, u); s = r * .19; p = np.array(c) + d * r * .92; b.add([tuple(p + u * s), tuple(p + w * s), tuple(p - u * s), tuple(p - w * s), tuple(p + d * r * .17 + w * s * .55)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], G[i % 3])


def barraca(L):
    """The stall of hot pine nuts by the road: counter and roof of araucaria boards, an iron pot over the coals, baskets full, cones hung up like lanterns, honey, cheese and jam."""
    P = Prefab(5.0, 3.6, 3.5, seed=239); b, rg = P.b, P.rg; B0 = L == 0; [b.tube([(x, y, 0), (x, y, 2.75 if y < 0 else 2.35)], .08, PAU, 8 if B0 else 4) for x in (-2.2, 2.2) for y in (-1.1, 1.1)]; b.add([(-2.6, -1.75, 2.92), (2.6, -1.75, 2.92), (2.6, 1.5, 2.30), (-2.6, 1.5, 2.30)], [(0, 1, 2, 3), (3, 2, 1, 0)], PINHO[1])
    if L < 2: # shingles
        n = (9, 4)[L]; m = (17, 6)[L]; [b.box((-2.6 + 5.2 * (j + .5) / m, -1.75 + 3.25 * (i + .5) / n, 2.95 - .62 * (i + .5) / n + .02), (5.2 / m - .02, 3.25 / n + .10, .035), PINHO[(i * 3 + j * 5) % 4], 0, 1, giro(-.19, 0, 0)) for i in range(n) for j in range(m)]
    b.box((0, -1.05, .96), (4.5, .66, .07), PINHO[2]); [b.box((-2.1 + .30 * i, -1.33, .47), (.27, .04, .90), PINHO[i % 4]) for i in range(15)] if B0 else b.box((0, -1.33, .47), (4.5, .04, .9), PINHO[0]); P.solid(0, -1.05, 0, 4.5, .7, 1.0); b.box((0, 1.12, 1.25), (4.4, .05, 2.2), PINHO[3]); P.solid(0, 1.12, 0, 4.4, .12, 2.3); b.box((0, -1.80, 2.62), (4.9, .07, .56), Mat('5a3c22', .85), .02 if B0 else 0, 1); P.sign(Face(b, (-2.45, -1.835, 0), (1, 0, 0), L), .08, 2.37, 4.82, 2.87, .02, 'nome')
    if L < 2:
        PI = 'a4602c'; [(Fe.basket(b, x, -1.05, 1.0, .74, .50, .16, Mat('a8854c', .9), L), Fe.heap(b, rg, x, -1.05, 1.13, .66, .44, PI, .040, 26, L, (.7, 1.5, .7))) for x in (-1.75, -.85)]; b.revolve([(.0, .0), (.27, .02), (.33, .16), (.30, .30), (.33, .33), (.27, .33), (.25, .22)], Mat('25272a', .5, .6), 16 if B0 else 8, 'z', (.35, -1.05, 1.0)); Fe.heap(b, rg, .35, -1.05, 1.24, .44, .44, '8f4a20', .040, 14, L, (.7, 1.5, .7))
        [b.revolve([(.055, 0), (.055, .12), (.035, .15), (0, .15)], Mat(c, .2), 9 if B0 else 5, 'z', (1.05 + .15 * (i % 4), -1.18 + .17 * (i // 4), 1.0)) for i, c in enumerate(('e0a020', 'b01828', 'e0a020', 'b01828', '7a2a40', 'e0a020', 'b01828', '7a2a40'))]; [b.revolve([(.15, 0), (.16, .04), (.15, .08), (0, .08)], Mat('f0d890', .5), 14 if B0 else 7, 'z', (1.92, -1.05 + .02 * i, 1.0 + .085 * i)) for i in range(3)]
        for x, z in ((-2.0, 2.05), (-1.3, 1.98), (-.6, 2.06), (.7, 1.98), (1.4, 2.06), (2.0, 1.99)): b.tube([(x, -1.62, 2.6), (x, -1.62, z + .1)], .008, PAU2, 3); pinha_m(b, (x, -1.62, z), .11, max(L, 1 if x in (-1.3, .7) else L))
        [b.box((x, .75, .35), (.62, .5, .7), Mat('c8b088', .95), .12 if B0 else 0, 2) for x in (-1.7, -.9, 1.5)]
    P.light((0, -.9, 2.2), 'ffce8a', 8); return P


def sapecada(L):
    """The oldest way to eat them: dry branches of the pine heaped over the nuts and set on fire on the ground, stumps all round to sit on."""
    P = Prefab(5.2, 5.2, 1.5, seed=240); b, rg = P.b, P.rg; B0 = L == 0; n = (13, 9, 6)[L]; CZ = Mat('3a3634', .97); b.revolve([(.95, .02), (.5, .07), (0, .09)], CZ, (20, 12, 8)[L], 'z')
    for i in range(n): a = TAU * i / n; s = rg.uniform(.13, .2); V, F = flora.block(rg, (s, s * .8, s * .7), int(rg.integers(9999)), 7, 0, 0); b.add(V + (.98 * math.cos(a), .98 * math.sin(a), s * .3), F, [Mat('7f786e', .95)] * len(F))
    for i in range((26, 12, 5)[L]): a = rg.uniform(0, TAU); d = rg.uniform(.1, .7); p = np.array((d * math.cos(a), d * math.sin(a), .08)); q = p + (rg.uniform(-.5, .5), rg.uniform(-.5, .5), rg.uniform(.05, .34)); b.tube([p, (p + q) / 2 + (0, 0, .06), q], (.035, .03, .012), Mat(('5a3a22', '4a2c1a', '6a4428')[i % 3], .95), 5 if B0 else 3)
    FL = Mat('ff9a2c', .5, 0, 'flame'); FL2 = Mat('ffd24a', .5, 0, 'flame')
    for i in range((9, 6, 3)[L]): a = i * 2.4; d = .10 + .05 * i; h = (.95, .7, .8, .5, .6, .45, .5, .35, .4)[i]; c, s = math.cos(a), math.sin(a); w = .16; x, y = d * c, d * s; b.add([(x - w * s, y + w * c, .10), (x + w * s, y - w * c, .10), (x + .06 * c, y + .06 * s, .10 + h)], [(0, 1, 2), (2, 1, 0)], FL if i % 2 else FL2)
    L == 0 and Fe.heap(b, rg, .62, -.62, .04, .5, .4, '7a3c1a', .034, 26, L, (.7, 1.5, .7), layers=1)
    for i, a in enumerate((.5, 1.7, 2.9, 4.0, 5.3)): x, y = 2.0 * math.cos(a), 2.0 * math.sin(a); b.revolve([(.21, 0), (.20, .42), (0, .43)], Mat('6f5a44', .95), (12, 8, 5)[L], 'z', (x, y, 0)); b.revolve([(.185, .432), (0, .434)], Mat('c49a62', .9), (12, 8, 5)[L], 'z', (x, y, 0)); P.solid(x, y, 0, .38, .38, .43)
    P.solid(0, 0, 0, 1.5, 1.5, .5); P.light((0, 0, .8), 'ff9a3c', 11); return P


def caixas(L):
    """Bins of apples at the edge of the orchard, one of them still being filled, a ladder against nothing."""
    P = Prefab(3.8, 2.4, 1.7, seed=241); b, rg = P.b, P.rg
    for x, y, z, ch in ((-1.1, .2, 0, 1.), (.2, .1, 0, 1.), (-.45, .15, .76, 1.), (1.35, -.35, 0, .6)):
        for q in range(4): a = q * math.pi / 2; [b.box((x + .54 * math.sin(a), y - .54 * math.cos(a), z + .14 + .19 * i), (1.12, .035, .15), PINHO[(q + i) % 4], 0, 1, giro(0, 0, a)) for i in range(4 if L < 2 else 1)] if L < 2 else b.box((x + .54 * math.sin(a), y - .54 * math.cos(a), z + .4), (1.12, .035, .66), PINHO[1], 0, 1, giro(0, 0, a))
        L < 2 and [b.box((x + i * .5, y + j * .5, z + .36), (.08, .08, .72), PINHO[3]) for i in (-1, 1) for j in (-1, 1)]; b.box((x, y, z + .1), (1.05, 1.05, .04), PINHO[0]); h = z + .12 + .55 * ch; b.box((x, y, h - .06), (1.02, 1.02, .10), Mat('8a141c', .9)); L < 2 and Fe.heap(b, rg, x, y, h, .95, .95, 'c4202a', .062, 22, L, (1, 1, .92), layers=2); P.solid(x, y, z, 1.12, 1.12, .74)
    return P


# ------------------------------------------------------------------ plants
def macieira(L):
    """Apple tree of the highlands (Malus domestica), pruned low, serrated ovate/obovate leaves, red with fruit."""
    P = flora.tree(L, .85, .085, .80, 2, .62, 11, .46, '497832', None, 0, 243, .95, .2, .8, tile='obovate'); b, rg = P.b, P.rg; n = (44, 18, 0)[L]; r = (.056, .088, .16)[L]
    for i in range(n): z = 1 - 1.7 * (i + .5) / n; q = math.sqrt(max(0, 1 - z * z)); a = i * 2.39996; k = rg.uniform(.78, .98); b.sphere((1.12 * q * math.cos(a) * k, 1.12 * q * math.sin(a) * k, 1.95 + .72 * z * k), (r, r, r * .92), MACA[i % 5], (3, 2, 2)[L] + 1, (6, 5, 4)[L])
    return P


def grimpa(L):
    """What lies under the pines: dry branches with their needles still on, a cone that has come apart, nuts that the jay has not found yet."""
    P = Prefab(1.6, 1.6, .2, seed=244); b, rg = P.b, P.rg; C = [Mat(c, .97) for c in ('7a4c2a', '8c5a32', '6a4024', '9a6a3c')]
    for i in range((7, 4, 2)[L]):
        a = rg.uniform(0, TAU); p = np.array((rg.uniform(-.5, .5), rg.uniform(-.5, .5), .03)); d = np.array((math.cos(a), math.sin(a), 0)); l = rg.uniform(.45, .8); n = np.array((-d[1], d[0], 0)); b.tube([p - d * l / 2, p + (0, 0, .03), p + d * l / 2], .012, C[i % 4], 3)
        if L < 2: [b.add([tuple(p + d * t * l), tuple(p + d * (t + .05) * l), tuple(p + d * (t + .10) * l + n * s * .07 + (0, 0, .03))], [(0, 1, 2), (2, 1, 0)], C[(i + k) % 4]) for k, t in enumerate(np.arange(-.46, .42, .07 if L == 0 else .18)) for s in (-1, 1)]
    L == 0 and Fe.heap(b, rg, .25, -.2, .02, .5, .4, 'a4602c', .03, 14, L, (.7, 1.5, .6), layers=1); return P


def pinha(L): P = Prefab(.24, .24, .26, seed=245); P.x['air'] = 1; pinha_m(P.b, (0, 0, .11), .115, L); return P


# ------------------------------------------------------------------ animals
def ovelha(L, come=False):
    """Sheep of the highlands under a whole winter of wool."""
    P = Prefab(.7, 1.35, 1.0, seed=246); P.solid(0, 0, 0, .42, .95, .8); B = (0, .60, .40) if not come else (0, .46, .44); H_ = (0, .84, .56) if not come else (0, .20, .72); F_ = (0, .74, .76) if not come else (0, .05, .84)
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; la = S.union([S.ell(p, (0, .60, -.02), (.255, .245, .44)), S.ell(p, (0, .62, -.30), (.22, .21, .20)), S.ell(p, (0, .63, .26), (.21, .21, .20)), S.cone(p, B, H_, .165, .115)], .08) + S.noise(p, 26, 5) * .012 + S.noise(p, 52, 7) * .006; cab = S.union([S.ell(p, H_, (.075, .080, .10)), S.cone(p, H_, F_, .068, .036)], .03); or_ = S.ell(ax, (.115, H_[1] + .02, H_[2] - .04), (.062, .018, .032))
        pf = S.chain(ax, [(.11, .42, .26), (.105, .22, .27), (.105, .03, .27)], [.055, .028, .026], .01); pt = S.chain(ax, [(.12, .42, -.30), (.115, .24, -.34), (.11, .03, -.31)], [.065, .030, .026], .01); return S.union([la, S.union([cab, or_], .015), pf, pt], .02)
    def look(p, n):
        y, z = p[:, 1], p[:, 2]; d = np.linalg.norm(p - np.array(F_), axis=1); cara = Fe.step(.21, .15, d) if come else Fe.step(.56, .62, z) * Fe.step(.60, .66, y); per = Fe.step(.32, .26, y) * (1 if not come else Fe.step(.55, .45, z)); j = S.noise(p, 12, 4); olho = np.exp(-(((y - H_[1] - .015) / .014) ** 2 + ((z - H_[2] - .06) / .014) ** 2)) * Fe.step(.045, .055, np.abs(p[:, 0])); return Fe.tint('e6dfcf', (.5 + .5 * j, 'd0c6b0'), (Fe.step(-.3, -.9, n[:, 1]) * .6, 'a89c86'), (np.maximum(cara, per), '4a3f36'), (olho, '0c0a08'), (Fe.step(.05, .03, y), '1c1714')), np.full(len(p), .96)
    return Fe.fur(P, f, (-.32, -.004, -.56), (.32, .98, .96), L, look, (4600, 1000, 240))


def gralha(L, voa):
    """The azure jay, which hides the nuts of the araucaria and forgets half of them: brilliant blue, head and breast black."""
    P = Prefab(.3, .6, .36, seed=247); P.x['air'] = 1
    def f(p):
        if voa: return S.union([S.ell(p, (0, 0, 0), (.062, .058, .135)), S.ell(p, (0, .012, .165), (.042, .043, .050)), S.cone(p, (0, .008, .20), (0, -.004, .262), .017, .005), S.chain(p, [(0, 0, -.10), (0, .002, -.22), (0, .002, -.40)], [.040, .030, .022], .02)], .035)
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; return S.union([S.union([S.ell(S.rot(p, (0, .165, 0), 'x', 38), (0, .165, 0), (.060, .060, .120)), S.ell(p, (0, .285, .085), (.041, .043, .047)), S.cone(p, (0, .280, .12), (0, .268, .178), .016, .005), S.chain(p, [(0, .10, -.075), (0, .04, -.17), (0, -.02, -.29)], [.038, .026, .018], .02), S.ell(ax, (.052, .165, -.02), (.016, .050, .10))], .025), S.chain(ax, [(.024, .09, .02), (.024, .045, .015), (.024, .006, .02), (.024, .006, .05)], [.010, .006, .006, .005], .006)], .008)
    def look(p, n):
        z, y = p[:, 2], p[:, 1]; k = Fe.step(.075, .115, z) if voa else np.maximum(Fe.step(.215, .245, y + .25 * z), Fe.step(.05, .075, z) * Fe.step(.11, .15, y)); asa = np.sin(z * 70) * .5 + .5; pe = 0 * y if voa else Fe.step(.085, .07, y) * Fe.step(-.05, -.03, z); ey = np.exp(-(((y - (.022 if voa else .295)) / .009) ** 2 + ((z - (.180 if voa else .100)) / .009) ** 2)); return Fe.tint('2a62d8', (asa * .30, '1c46a8'), (Fe.step(-.2, -.8, n[:, 1]) * .5, '3a7ae8'), (k, '0e0e14'), (pe, '1a1a1c'), (ey * .8, 'e8d8a0')), np.full(len(p), .62)
    return Fe.fur(P, f, (-.12, -.07 if voa else -.05, -.46), (.12, .36, .30), L, look, (1600, 420, 110), -9.)


def _quati(L): import foz; return foz.quati(L)
def _asa(L, s): import pantanal; return pantanal.asa(L, s)
def _hort(L, k): from mato import PLANTAS; return PLANTAS[k](L)


REG = dict(pedra_fu=pedra_furada, taipa_p=taipa, muret_sr=mureta, mira_sr=mirante, placa_sr=placa, igr_sr=igreja, casa_sa=lambda L: casa(L, 0), casa_sb=lambda L: casa(L, 1), pinh_sr=barraca, sapec_s=sapecada, caixa_mc=caixas, macieira=macieira, grimpa_s=grimpa, pinha_a=pinha, ovelha_a=lambda L: ovelha(L), ovelha_b=lambda L: ovelha(L, True), gralha_v=lambda L: gralha(L, True), gralha_p=lambda L: gralha(L, False), asa_ze=lambda L: _asa(L, 1), asa_zd=lambda L: _asa(L, -1), quati_s=_quati, hort_sa=lambda L: _hort(L, 'hort_a'), hort_sb=lambda L: _hort(L, 'hort_b'))
if __name__ == '__main__': arch.run(REG)
