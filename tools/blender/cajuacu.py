"""Cajuaçu, Sergipe: the giant crab of the Atalaia seafront, the arches and the aquarium shaped like a turtle, the convent and the cross of a square that belongs to the whole world, the cathedral with two spires, the white church on the hill where the city began, the checkered lighthouse, the red walls of the canyon of Xingó with its cave of green water, the catamaran, the little ferry that says to-to-to, the fire boat that runs along a wire, and the skirts of the Parafusos."""
import math, os
from comum import *
import arch, feira as Fe, esculturas as Es, flora, sdf as S
from carkit import M4
from neblina import MAD, MAD2, PED, PED2, OURO, hexc
from pantanal import escala
from lencois import giro, PRETO
from vslib import Baked, KIND, ambient
from templos import ogiva

TAU = 2 * math.pi; CLO1 = Mat('ffffff', .85, 0, 'cloth'); BR = Mat('f4f3ee', .55); CAL = Mat('f2efe6', .85); CO = Mat('b9b6af', .9); CO2 = Mat('8d8a84', .92); ACO = Mat('9aa2a6', .4, .7); LAMP_ = Mat('fff0c8', .2, 0, 'lamp'); GX = Mat('3b5964', .05, 0, 'glass'); PAU = Mat('6a4a2e', .85); PAU2 = Mat('8a6a44', .88); GRAMA = Mat('3f7a3a', .97); PALHA = [Mat(c, .97) for c in ('a8915a', '98824e', 'b8a268')]; FESTA = [Mat(c, .8) for c in ('d9362a', 'f2c01c', '2f7fd0', '2f9a4a', 'e8408a', 'f0762a', '8a4ab0')]


# ------------------------------------------------------------------ the crab of the seafront: seven metres of painted fibreglass, by Ary Marques Tavares
# legs of the viewer's left side, front to back: hip, knee, wrist, tip
PERNAS = [((-.98, .74, .34), (-1.46, 2.14, .60), (-2.50, 1.08, 1.02), (-2.66, .0, 1.20)), ((-1.12, .80, -.02), (-1.70, 2.16, .04), (-3.02, 1.06, .20), (-3.22, .0, .28)), ((-1.10, .80, -.46), (-1.68, 2.06, -.66), (-2.92, .98, -1.06), (-3.10, .0, -1.24)), ((-.92, .80, -.90), (-1.34, 1.90, -1.36), (-2.12, .92, -2.06), (-2.24, .0, -2.26))]


def _perna(k, lado):
    A, K, J, T = [np.array((lado * -p[0], p[1], p[2])) for p in PERNAS[k]]; n = np.cross(K - A, J - A); n /= np.linalg.norm(n); d = J - K; W = K + d * .16
    def f(P):
        q = P + n * ((P - A) @ n)[:, None] * .75
        m = S.smin(S.chain(q, [A, A + (K - A) * .5, K], (.15, .235, .165), .06), S.ell(q, K + (W - K) * .5, (.20, .20, .20)), .05); p = S.chain(q, [W, W + (J - W) * .4, J], (.165, .175, .105), .05); g = S.cone(q, J, T, .112, .018); o = S.union([m, p, g], .03)
        for c, e in ((K + d * .03, d), (W, d), (J, T - J)): e = e / np.linalg.norm(e); o = o + .020 * np.exp(-(((P - c) @ e) / .026) ** 2) * (np.linalg.norm(P - c, axis=1) < .34)
        return o
    X = np.array((A, K, J, T)); return f, X.min(0) - .32, X.max(0) + .32


def _casco():
    def f(P):
        q = P.copy(); q[:, 0] = np.abs(q[:, 0]); x, y, z = q.T
        c = S.smax(S.box(q, (0, 1.40, -.50), (1.33, .60, 1.06), .30), S.ell(q, (0, 1.12, -.50), (1.86, .94, 1.62)), .10); c = c + .010 * np.sin(q[:, 0] * 5) * np.sin(z * 4) * (y > 1.7)
        aba = S.chain(q, [(0, 1.80, .55), (.34, 1.84, .54), (.72, 1.78, .52), (1.10, 1.70, .36), (1.27, 1.60, .10)], (.050, .055, .062, .058, .035), .05); c = S.smin(c, aba, .10)
        c = S.smax(c, -S.ell(S.rot(q, (.66, 1.58, .56), 'z', -8), (.66, 1.58, .60), (.30, .125, .22)), .035); c = S.smin(c, S.ell(S.rot(q, (.66, 1.40, .50), 'z', -10), (.66, 1.41, .52), (.29, .085, .085)), .035)
        c = S.smin(c, S.box(q, (0, .78, -.40), (.92, .34, .82), .24), .16); m = S.box(q, (0, 1.22, .40), (.36, .44, .22), .14); m = m + .022 * np.exp(-((x - .015) / .016) ** 2) + .018 * np.exp(-((x - .155 - .10 * (y - 1.2) ** 2) / .016) ** 2) + .012 * np.exp(-((y - 1.33 - .22 * x) / .016) ** 2) * (x < .16); c = S.smin(c, m, .045)
        b = S.chain(q, [(.40, 1.18, .56), (.62, 1.08, .52), (.86, 1.02, .42)], (.10, .14, .13), .06); return S.smin(c, b, .06)
    return f, (-1.75, .36, -1.72), (1.75, 2.10, .92)


def _olhos():
    def f(P): q = P.copy(); q[:, 0] = np.abs(q[:, 0]); return S.smin(S.chain(q, [(.40, 1.56, .56), (.385, 1.80, .62), (.38, 2.06, .63)], (.062, .050, .048), .02), S.ell(q, (.38, 2.12, .63), (.066, .098, .066)), .015)
    return f, (-.56, 1.45, .42), (.56, 2.28, .78)


def _dentes(q, pts, r, n, dy):
    """A row of blunt teeth along the inner edge of a finger."""
    P = np.array(pts, float); u = np.linspace(0, .80, n); s = np.linspace(0, 1, len(P)); X = np.c_[[np.interp(u, s, P[:, i]) for i in range(3)]].T; return S.union([S.ell(q, x + (0, dy, 0), (r * (.90 - .4 * t), r * .55 * (1 - .4 * t), r * .9)) for x, t in zip(X, u)], .035)


def _garra(k):
    if k == 0:  # the smaller one, half closed
        def f(P):
            palma = S.smin(S.ell(P, (-.98, .44, 1.36), (.72, .37, .33)), S.ell(P, (-.62, .38, 1.38), (.46, .30, .27)), .12); pulso = S.smin(S.ell(P, (-1.76, .54, 1.26), (.33, .36, .33)), S.ell(P, (-1.55, .60, 1.16), (.30, .30, .30)), .1); fixo = S.chain(P, [(-.50, .32, 1.40), (-.05, .32, 1.44), (.26, .44, 1.46), (.47, .62, 1.47)], (.235, .150, .085, .022), .06); movel = S.chain(P, [(-.92, .76, 1.36), (-.46, .84, 1.41), (.02, .86, 1.45), (.44, .82, 1.47)], (.150, .165, .118, .022), .06)
            o = S.smin(S.smin(palma, fixo, .08), pulso, .03); o = S.smin(o, movel, .022); o = S.smin(o, _dentes(P, ((-.36, .48, 1.42), (.02, .48, 1.45), (.36, .60, 1.47)), .036, 11, .0), .02); o = S.smin(o, _dentes(P, ((-.28, .72, 1.42), (.05, .75, 1.45), (.36, .77, 1.47)), .030, 10, .0), .02); br = S.chain(P, [(-.62, .84, .30), (-1.10, .70, .72), (-1.50, .62, 1.06)], (.19, .23, .21), .06)
            return S.smin(o, br, .03) - .006 * np.clip(S.noise(P, 26, 5), .25, 1) * (P[:, 1] > .55)
        return f, (-2.22, .02, .0), (.62, 1.16, 1.86)
    def f(P):
        palma = S.smin(S.ell(S.rot(P, (2.05, .66, 1.24), 'z', 12), (2.05, .66, 1.24), (.74, .60, .40)), S.ell(P, (2.34, .62, 1.16), (.52, .54, .40)), .14); pulso = S.ell(P, (2.52, .78, .92), (.34, .38, .34)); fixo = S.chain(P, [(1.86, .30, 1.30), (1.42, .19, 1.36), (1.00, .19, 1.40), (.60, .30, 1.42)], (.300, .185, .150, .026), .07); movel = S.chain(P, [(1.90, 1.06, 1.28), (1.48, 1.22, 1.34), (1.00, 1.26, 1.39), (.56, 1.12, 1.42)], (.215, .205, .165, .030), .07)
        o = S.smin(palma, fixo, .10); o = S.smin(o, pulso, .03); o = S.smin(o, movel, .022); o = S.smax(o, -S.ell(P, (1.42, .66, 1.36), (.36, .235, .50)), .06); o = S.smin(o, _dentes(P, ((1.60, .40, 1.34), (1.20, .36, 1.38), (.74, .37, 1.41)), .050, 11, .0), .022); o = S.smin(o, _dentes(P, ((1.62, .97, 1.32), (1.20, 1.07, 1.37), (.72, 1.05, 1.41)), .042, 11, .0), .022); br = S.chain(P, [(.62, .84, .30), (1.36, .74, .58), (2.16, .72, .84)], (.19, .23, .22), .06)
        return S.smin(o, br, .03) - .006 * np.clip(S.noise(P, 26, 8), .25, 1) * (P[:, 1] > .8)
    return f, (.42, .02, .0), (3.02, 1.56, 1.86)


def _cor_carang(V, n, k):
    x, y, z = V.T; ax = np.abs(x); g = .5 + .5 * S.noise(V, 5, 2); g2 = .5 + .5 * S.noise(V, 19, 4); up = np.clip(n[:, 1], 0, 1); st = Fe.step
    if k == 'casco':
        boca = st(.44, .32, ax) * st(1.70, 1.56, y) * st(.30, .44, z); oco = st(1.16, 1.0, np.sqrt(((ax - .66) / .31) ** 2 + ((y - 1.585 + .10 * (ax - .66)) / .135) ** 2)) * (z > .22); palp = st(.13, .07, np.abs(y - 1.405 + .14 * (ax - .66))) * st(.36, .28, np.abs(ax - .66)) * (z > .34); risco = np.maximum(np.maximum(np.exp(-((ax - .015) / .020) ** 2), np.exp(-((ax - .155 - .10 * (y - 1.2) ** 2) / .022) ** 2)), np.exp(-((y - 1.33 - .22 * ax) / .022) ** 2) * (ax < .16))
        return Fe.tint('b5221b', (.45 * st(.45, .85, g), 'c93424'), (.55 * up * st(1.6, 1.95, y), 'd2402c'), (.80 * st(1.12, .72, y), '3a1410'), (.86 * boca, '6e2a1c'), (.45 * boca * st(.5, .8, g), 'a8482c'), (.95 * boca * risco, '120a08'), (np.where(palp > oco, palp, 0) * .92, 'd8c8b0'), (.96 * oco * (1 - palp), '0d0808'), (.5 * st(.62, .8, g2) * st(1.62, 1.75, y) * st(.2, .5, z), '6a1812'), (.55 * np.exp(-((y - 1.70) / .022) ** 2) * (z > .30) * (ax < 1.0), '2a0c0a'))
    if k == 'olhos': return Fe.tint('14100f', (st(2.03, 2.09, y), 'b9b2a8'), (.8 * st(2.15, 2.19, y), '3a3634'))
    if k[0] == 'p':
        i, l = int(k[1]), 1 if k[2] == 'd' else -1; A, K, J, T = [np.array((-l * p[0] * 1., p[1], p[2])) if False else np.array((l * -p[0], p[1], p[2])) for p in PERNAS[i]]; d = J - K; W = K + d * .16; an = lambda c, e: np.exp(-(((V - c) @ (e / np.linalg.norm(e))) / .046) ** 4) * (np.linalg.norm(V - c, axis=1) < .32); t = np.clip((V - A) @ (K - A) / ((K - A) @ (K - A)), 0, 1); e = (K - A) / np.linalg.norm(K - A); lat = np.cross(e, np.array((0, 0, 1.))); lat /= np.linalg.norm(lat); u = (V - A - ((V - A) @ e)[:, None] * e) @ lat; mer = (np.abs(((V - A) @ e)) < np.linalg.norm(K - A) * .92) & (l * (x - (A + (K - A) * t[:, None])[:, 0]) < .30) & (y < 2.0); faixa = mer * st(.10, .055, np.abs(u * l + .03)) * st(.1, .4, n[:, 2]); dac = st(J[1] + .02, J[1] - .10, y) * (np.linalg.norm(V - J, axis=1) < 1.3) * st(.34, .24, np.linalg.norm(np.cross(V - J, (T - J) / np.linalg.norm(T - J)), axis=1))
        return Fe.tint('b3261e', (.5 * st(.45, .85, g), 'cc3a28'), (.45 * up, 'd84a34'), (.85 * faixa, 'd6bd86'), (.55 * dac, '9a1c1a'), (.75 * dac * st(.16, .02, y), 'd8c4a8'), (.96 * np.maximum(np.maximum(an(K + d * .03, d), an(W, d)), an(J, T - J)), '1a0908'), (.35 * st(.66, .85, g2) * (1 - dac), '7a1612'))
    e = k == 'garra0'; w = (V - ((-1.76, .54, 1.26) if e else (2.52, .78, .92))); pul = st(.44, .30, np.linalg.norm(w, axis=1)); pts = st(.66, .76, g2) * st(.40 if e else .62, .7 if e else 1.0, y); bra = st(1.04, .80, z) * (1 - (.0 if e else st(1.75, 2.0, x))); jun = np.exp(-((x + .96 - .30 * (y - .76)) / .036) ** 4) * (y > .60) * (x < -.7) if e else np.exp(-((np.hypot(x - 2.02, y - 1.04) - .33) / .036) ** 4) * (x < 2.05) * (y > .74); pj = np.exp(-((np.linalg.norm(w, axis=1) - .39) / .036) ** 4) * (z > .95)
    alto = st(.50, .86, y) if e else st(.62, 1.24, y); ponta = st(.10, .42, x) if e else st(1.0, .62, x); dentro = st(.05, -.35, n[:, 1]) * (y > .62) * (y < 1.12) if not e else 0 * x
    return Fe.tint('d2b688', (.60 * st(.40, .8, g), 'b8906a'), (.86 * alto * (1 - .75 * ponta), '9c4a32'), (.50 * alto * up * (1 - ponta), 'b03a28'), (.55 * dentro, 'e6d6b6'), (.88 * pul, 'b02a20'), (.75 * pts, '4a1812'), (.95 * np.maximum(jun, pj), '180a08'), (.6 * ponta * st(.5, .1, y * 0 + .3), 'ece0c8'), (.86 * bra, '4a1610'))


def caranguejo(L):
    """The giant crab: carapace, stalked eyes, eight legs with their knees above its back, one claw half closed and the other wide open; a green mound with posts and a chain round it, the plaque of its maker."""
    P = Prefab(9.4, 8.4, 2.5, seed=301); b = P.b; B0 = L == 0; g = lambda *a: tuple(a); G = [6400, 1900, 420], [620, 210, 60], [1050, 330, 84], [6200, 1800, 380]
    R = dict(casco=(*_casco(), .024, G[0], .004), olhos=(*_olhos(), .012, G[1], .002), garra0=(*_garra(0), .020, G[3], .004), garra1=(*_garra(1), .020, G[3], .004))
    for i in range(4):
        for l, s in (('e', -1), ('d', 1)): R['p%d%s' % (i, l)] = (*_perna(i, s), .018, G[2], .004)
    P.cards = Es.talha('carang', R, L, 1., .12, _cor_carang, rug=.26, ao_d=.35); m = (40, 22, 12)[L]
    def ov(rx, ry, z): return [(rx * math.cos(t), ry * math.sin(t) + .15, z) for t in np.arange(m) * TAU / m]
    A, B, C = ov(4.15, 3.55, .10), ov(4.02, 3.42, .15), ov(4.30, 3.70, -.1); b.add(B, [tuple(range(m))], GRAMA); [b.add(q + p, [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)], c) for q, p, c in ((A, B, GRAMA), (C, A, CO))]; P.solid(0, -.15, 0, 5.6, 4.6, .15)
    n = 14; Q = [(4.45 * math.cos(t), 3.86 * math.sin(t) + .15) for t in (np.arange(n) + .5) * TAU / n]
    for i, (x, y) in enumerate(Q):
        b.tube([(x, y, -.1), (x, y, .74)], .055, PAU2, (9, 5, 3)[L], caps=True)
        if L < 2:
            u, w = Q[(i + 1) % n]; N = (9, 5)[L]; F = [(x + (u - x) * t, y + (w - y) * t, .60 - .72 * t * (1 - t)) for t in np.linspace(0, 1, N)]
            for j in range(N - 1): b.tube([F[j], F[j + 1]], .016 if B0 else .02, Mat(('e8c81c', '2a2a2a', 'e8e6de')[(i + j // 2) % 3], .5), 4 if B0 else 3, caps=False)
    for s in (-1, 1): b.box((3.15 + s * .55, 2.72, .62), (.09, .09, 1.3), PAU)
    b.box((3.15, 2.70, 1.02), (1.3, .07, .62), PAU2, .01 if B0 else 0, 1); b.box((3.15, 2.655, 1.02), (.66, .03, .44), Mat('2c4a5a', .35, .3)); [b.box((3.15, 2.638, 1.14 - .09 * i), (.50 - .08 * (i % 2), .006, .022), Mat('d8d4c4', .5)) for i in range(4 if B0 else 0)]
    for x, y in ((3.55, -3.35), (-3.6, -3.2)): b.box((x, y, .16), (.26, .20, .24), PRETO, .02 if B0 else 0, 1); b.box((x, y + .105, .18), (.20, .012, .16), LAMP_)
    for c, w, d, h, r in (((0, .50), 2.7, 2.1, 2.0, 0), ((-.85, -1.36), 2.5, .8, 1.0, 0), ((1.75, -1.24), 2.4, .85, 1.3, 0)): P.solid(c[0], c[1], .1, w, d, h, r)
    for A_, K, J, T in PERNAS:
        for s in (-1, 1): x, y = s * -(J[0] + K[0]) / 2, -(J[2] + K[2]) / 2; P.solid(x, y, .1, .5 + abs(J[0] - K[0]), .5 + abs(J[2] - K[2]) * .5, 1.5)
    P.light((0, -3.0, 1.2), 'fff0d8', 11); return P


# ------------------------------------------------------------------ the seafront: arches with their fountain, the checkered lighthouse
def arcos(L):
    """The arches of the seafront: four hoops of small tiles in a row like an M, two high and two low, and in front of them the dry fountain with its lit jets. By night the light on them changes colour."""
    P = Prefab(16.5, 14, 10.5, seed=302); b, rg = P.b, P.rg; B0 = L == 0; R_, r, D = 1.41, .79, .52; n = (20, 12, 6)[L]; TI = [Mat(c, .42, 0, 'holofote', .8) for c in ('dcd8e4', 'd2cddd', 'e4e1ea', 'cbc6d8')]; k_ = (3, 1, 1)[L]
    for q, (xc, top) in enumerate(((-4.2, 8.0), (-1.4, 10.3), (1.4, 10.3), (4.2, 8.0))):
        zs = top - R_; ret = [(-1, z) for z in np.linspace(0, zs, (18, 5, 2)[L] + 1)[:-1]]; T = [('r', -1, z) for _, z in ret] + [('a', t, 0) for t in np.linspace(math.pi, 0, n + 1)] + [('r', 1, z) for _, z in ret[::-1]]
        pt = lambda t, e, y: (xc + t[1] * e, y, t[2]) if t[0] == 'r' else (xc + e * math.cos(t[1]), y, zs + e * math.sin(t[1])); m = len(T); cor = lambda i, j: TI[(i * 7 + j * 5 + q * 3 + (i * j) % 3) % 4]
        for y, f in ((-D, True), (D, False)): b.grid(np.array([[pt(t, r + (R_ - r) * j / k_, y) for j in range(k_ + 1)] for t in T]), TI[0], flip=f, matfn=cor)
        b.grid(np.array([[pt(t, R_, y) for y in (-D, 0, D)] for t in T]), TI[0], flip=True, matfn=cor); b.grid(np.array([[pt(t, r, y) for y in (-D, 0, D)] for t in T]), TI[1], matfn=cor)
        for s in (-1, 1): P.solid(xc + s * (R_ + r) / 2, 0, 0, R_ - r, 2 * D, zs)
    # the court: a six-sided floor of pale stone, dark basins, water that jumps
    PD = [Mat(c, .85) for c in ('cbb98f', 'c2ae84', 'd3c39c')]; O = [(-7.4, -1.9), (-5.2, -6.6), (5.2, -6.6), (7.4, -1.9), (7.4, 1.4), (-7.4, 1.4)]; b.add([(x, y, .03) for x, y in O], [tuple(range(6))], PD[0]); b.add([(x, y, .03) for x, y in O] + [(x * 1.02, y * 1.02, -.2) for x, y in O], [(i, 6 + i, 6 + (i + 1) % 6, (i + 1) % 6) for i in range(6)], PD[1])
    if B0:
        for i in range(-7, 7):
            for j in range(-6, 1):
                x, y = i + .5, j + .5
                if abs(x) < 5.2 + (y + 6.6) * .468 and rg.uniform() < .6: b.add([(x - .47, y - .47, .034), (x + .47, y - .47, .034), (x + .47, y + .47, .034), (x - .47, y + .47, .034)], [(0, 1, 2, 3)], PD[1 + int(rg.integers(2))])
    AGUA = Mat('eaf7fb', .2, 0, 'queda', .40); VEU = Mat('eaf7fb', .2, 0, 'queda', .56); LZ = Mat('38f0dc', .3, 0, 'lamp', 1.); m = (26, 14, 8)[L]
    for x, y, a, h in ((0, -4.1, 1.45, 3.1), (-2.75, -5.3, 1.15, 1.7), (2.75, -5.3, 1.15, 1.7), (-4.7, -3.7, 1.1, 2.2), (4.7, -3.7, 1.1, 2.6), (-2.0, -2.5, 1.0, 2.4), (2.0, -2.5, 1.0, 2.8)):
        b.revolve([(a + .10, .02), (a + .08, .09), (a, .09), (a - .04, .05), (0, .05)], Mat('26282a', .4, .3), m, 'z', (x, y, 0)); b.revolve([(.24, .05), (.20, .13), (0, .14)], LZ, 8, 'z', (x, y, 0))
        if L < 2:
            b.revolve([(.045, .1), (.030, h * .72), (.055, h * .95)], AGUA, 6 if B0 else 4, 'z', (x, y, 0))
            for q in range(7 if B0 else 4): # veils that open at the top and come down
                t = q * TAU / (7 if B0 else 4) + x; c, e = math.cos(t), math.sin(t); r1 = .30 + .16 * ((q * 3) % 4) / 3; V = [(.02, h * .93, .03), (r1 * .45, h * 1.0, .07), (r1 * .85, h * .88, .10), (r1 * 1.15, h * .60, .11), (r1 * 1.35, h * .28, .09)]; G = np.array([[(x + r * c - s * w * e, y + r * e + s * w * c, z) for s in (-1, 1)] for r, z, w in V]); b.grid(G, VEU); b.grid(G, VEU, flip=True)
        P.light((x, y, .5), '40f0e0', 3.4)
    P.light((0, -1.5, 5.0), 'a08cff', 13); return P


def farol(L):
    """The lighthouse of Sergipe: a square tower in six bands of black and white, a pair of arched windows of openwork on every face at every floor, on a white house of one storey; a small white lantern on top. By night the lamp turns."""
    P = Prefab(9.4, 9.4, 39.4, seed=303); b = P.b; B0 = L == 0; s_, A, Z0 = 2.35, 5.0, 4.3; PR, BA = Mat('17181b', .5), Mat('f1f0ec', .6); RET = Mat('23262a', .35); REB = Mat('eceae4', .6)
    def janela(F, xc, z0, w, h, fundo, fer): # an arched opening filled with a fan of openwork
        n = (11, 7, 4)[L]; zs = z0 + h - w / 2; C = [F.p(xc - w / 2, z0, .02), F.p(xc + w / 2, z0, .02)] + [F.p(xc + w / 2 * math.cos(t), zs + w / 2 * math.sin(t), .02) for t in np.linspace(0, math.pi, n)]; b.poly(C, fundo)
        if L == 2: return
        for t in np.linspace(.12, math.pi - .12, 6 if B0 else 4): b.tube([F.p(xc, z0 + .35 * h, .05), F.p(xc + .47 * w * math.cos(t), min(zs + .47 * w * math.sin(t), z0 + h), .05)], .035, fer, 4 if B0 else 3, caps=False)
        for x in (-.3, 0, .3): b.tube([F.p(xc + x * w, z0 + .04, .05), F.p(xc + x * w * .3, z0 + .36 * h, .05)], .035, fer, 4 if B0 else 3, caps=False)
        B0 and (F.box(xc - w / 2, z0 + .10 * h, xc + w / 2, z0 + .13 * h, .02, .06, fer), b.tube([F.p(xc + (w / 2 + .05) * math.cos(t), zs + (w / 2 + .05) * math.sin(t), .03) for t in np.linspace(0, math.pi, 13)], .05, fer, 5, caps=False))
    b.box((0, 0, .15), (9.0, 9.0, .9), CO); base = arch.faces(b, 7.4, 7.4, 0, 0, .55); P.solid(0, 0, 0, 7.4, 7.4, Z0); b.box((0, 0, 2.3), (7.4, 7.4, 3.6), BA)
    for k, F in enumerate(base):
        F.mould(-.1, 7.5, Z0 - .55 - .45, [(0, 0), (.16, .06), (.22, .22), (.22, .34), (0, .42)], BA)
        for i, x in enumerate((1.5, 5.9)): janela(F, x, .55, 1.05, 2.3, RET, REB)
        if k == 0: F.rect(3.1, 0, 4.3, 2.5, Mat('3a4a55', .5), .03); F.box(2.95, 0, 3.1, 2.6, 0, .08, BA); F.box(4.3, 0, 4.45, 2.6, 0, .08, BA); F.box(2.95, 2.5, 4.45, 2.68, 0, .1, BA)
    for f in range(6):
        cor, z = (BA, PR)[f % 2], Z0 + f * A; b.box((0, 0, z + A / 2), (2 * s_, 2 * s_, A), cor, .03 if B0 else 0, 1, skip=() if f == 5 else ('top',) if 0 else ())
        for F in arch.faces(b, 2 * s_, 2 * s_, 0, 0, z): janela(F, s_, .75, 1.45, 2.35, RET if f % 2 == 0 else REB, REB if f % 2 == 0 else PR)
    z = Z0 + 6 * A; P.solid(0, 0, Z0, 2 * s_, 2 * s_, 6 * A); b.box((0, 0, z + .12), (2 * s_ + .5, 2 * s_ + .5, .24), BA, .03 if B0 else 0, 1); m = (20, 12, 7)[L]
    if L < 2:
        for F in arch.faces(b, 2 * s_ + .3, 2 * s_ + .3, 0, 0, z + .24): F.rail(0, 2 * s_ + .3, 0, 0, 1.0, ACO, L, 'bars', .24 if B0 else .8, False)
    b.revolve([(1.15, z + .24), (1.15, z + 1.4), (1.35, z + 1.46), (1.35, z + 1.62), (.86, z + 1.66)], BA, m, 'z'); b.revolve([(.84, z + 1.6), (.84, z + 3.0)], GX, m, 'z'); b.revolve([(1.02, z + 2.98), (.98, z + 3.18), (.62, z + 3.62), (.2, z + 3.86), (.12, z + 4.1), (0, z + 4.2)], BA, m, 'z'); b.sphere((0, 0, z + 2.3), (.34, .34, .52), LAMP_, 6, 9)
    if L < 2: [b.tube([(.86 * math.cos(a), .86 * math.sin(a), z + 1.6), (.86 * math.cos(a), .86 * math.sin(a), z + 3.0)], .035, BA, 4) for a in np.arange(8) * TAU / 8]; b.tube([(0, 0, z + 4.1), (0, 0, z + 5.0)], .03, ACO, 4)
    P.light((0, 0, z + 2.3), 'ffe2a0', 26); return P


# ------------------------------------------------------------------ pointed windows for the two churches
def ogival(F, xc, z0, w, h, L, vid, fr, t=.08, d=.03, trel=None):
    """A lancet: pane, moulding round it, and slats or a lattice over it."""
    hs = h - .866 * w; O = ogiva(w, hs, (7, 4, 3)[L]); F.b.poly([F.p(xc - w / 2, z0, d), F.p(xc + w / 2, z0, d)] + [F.p(xc + x, z0 + z, d) for x, z in O], vid)
    if L < 2 and t: F.b.tube([F.p(xc + x, z0 + z, d + .02) for x, z in [(w / 2 + t * .5, 0)] + ogiva(w + t, hs, 7 if L == 0 else 4) + [(-w / 2 - t * .5, 0)]], t, fr, 6 if L == 0 else 3, caps=False)
    if L == 0 and trel:
        n = max(3, int(h / .24)); half = lambda z: w / 2 if z <= hs else max(0., -w / 2 + math.sqrt(max(0., w * w - (z - hs) ** 2)))
        for j in range(1, n): z = h * j / n; a = half(z); a > .06 and F.b.add([F.p(xc - a, z0 + z - .05, d + .045), F.p(xc + a, z0 + z - .05, d + .045), F.p(xc + a, z0 + z + .05, d + .008), F.p(xc - a, z0 + z + .05, d + .008)], [(0, 1, 2, 3)], trel)
        F.box(xc - .025, z0, xc + .025, z0 + h * .9, d, d + .05, trel, ('left', 'right', 'top', 'bottom'))


def cruz(b, p, h, m, L, t=.09):
    x, y, z = p; b.box((x, y, z + h / 2), (t * 2, t * 2, h), m); b.box((x, y, z + h * .66), (h * .56, t * 2, t * 2), m)
    if L == 0: [b.sphere((x + a, y, z + c), (t * 1.7, t * 1.5, t * 1.7), m, 5, 7) for a, c in ((-.29 * h, .66 * h), (.29 * h, .66 * h), (0, h))]


def catedral(L):
    """The cathedral of Aracaju: pale blue plaster with white mouldings, two square towers of three floors under dark pointed roofs, three pointed doors with golden suns, a gable with a rose between balustrades, and a long nave under red tiles."""
    P = Prefab(24, 52, 40, seed=304); b, rg = P.b, P.rg; B0 = L == 0; AZ = Mat('b6cbd8', .88); AZ2 = Mat('a4bccb', .9); ST = Mat('f2f5f6', .8); VZ = Mat('6f8797', .6); DK = Mat('1d2024', .8); SP = Mat('3b3f47', .8); OU = Mat('d8a93a', .35, .75); TE = Mat('8f3f30', .92); BS = Mat('8b9298', .92); y0 = -24.; T, X = 6.2, 7.9
    b.box((0, 0, .2), (24.0, 49.6, .9), CO2, .04 if B0 else 0, 1); [b.box((0, y0 - .8 - .38 * k, .30 - .16 * k), (23 - .4 * k, .8, .7 - .32 * k + .25), CO) for k in range(1, 4)]; P.solid(0, 0, 0, 24, 49.6, .65); [P.solid(0, y0 - .8 - .38 * k, 0, 23, .8, .62 - .16 * k) for k in range(1, 4)]
    Z = .65; prof = [(0, 0), (.12, .05), (.18, .20), (.30, .28), (.30, .40), (0, .46)]
    for s in (-1, 1): # towers
        P.solid(s * X, y0 + T / 2, 0, T, T, 25.2); b.box((s * X, y0 + T / 2, 1.2), (T + .16, T + .16, 1.3), BS)
        for k, F in enumerate(arch.faces(b, T, T, s * X, y0 + T / 2, Z)):
            F.rect(0, 0, T, 24.0, AZ); lado = k in (0, 1 if s > 0 else 3, 2)
            for x in (.02, T - .62): F.box(x, 0, x + .6, 23.4, 0, .11, ST if L == 2 else AZ2); L < 2 and [F.box(x + .12, a, x + .48, c, .11, .15, ST) for a, c in ((1.4, 7.6), (9.0, 13.9), (18.6, 22.6))]; L < 2 and [F.box(x - .05, z, x + .65, z + .42, 0, .2, ST) for z in (7.75, 14.1, 22.9)]
            for z in (8.15, 14.6, 23.35): F.mould(-.02, T + .02, z, prof, ST)
            F.box(0, 18.05, T, 18.22, 0, .10, ST); L < 2 and F.box(0, 24.0 - .28, T, 24.0, 0, .22, ST)
            c = T / 2
            if k == 0 or L < 2:
                # a blind arch with a quatrefoil, a pair of lancets, a rose or a clock, the bells
                ogival(F, c, .95, 2.1, 5.7, L, AZ2, ST, .10); L < 2 and (F.box(c - 1.12, 4.55, c + 1.12, 4.68, 0, .10, ST), [F.box(x - .07, .95, x + .07, 4.6, 0, .13, ST) for x in (c - 1.05, c, c + 1.05)]); B0 and [b.tube([F.p(c + .27 * math.cos(q) + .24 * math.cos(t), 5.42 + .27 * math.sin(q) + .24 * math.sin(t), .06) for t in np.linspace(0, TAU, 9)], .035, ST, 4, caps=False) for q in np.arange(4) * TAU / 4]
                F.box(c - 1.45, 8.95, c + 1.45, 9.05, 0, .08, ST); L < 2 and [F.box(c + e - .5, 9.15, c + e + .5, 9.95, 0, .05, ST) for e in (-.62, .62)]
                for e in (-.68, .68): ogival(F, c + e, 10.15, 1.0, 3.2, L, VZ, ST, .08, .03, AZ2); ogival(F, c + e * .82, 19.0, .86, 2.9, L, DK if L else VZ, ST, .07, .03, ST)
                if L < 2: b.tube([F.p(c + x, 10.15 + z, .07) for x, z in ogiva(2.9, 1.75, 6 if B0 else 4)], .09, ST, 5 if B0 else 3, caps=False); b.tube([F.p(c + x, 19.0 + z, .07) for x, z in ogiva(2.35, 1.6, 6 if B0 else 4)], .08, ST, 5 if B0 else 3, caps=False); F.box(c - 1.2, 18.78, c + 1.2, 18.98, 0, .14, ST)
                n = (22, 12, 7)[L]; zc = 16.55; disco = lambda r, d, m: b.poly([F.p(c + r * math.cos(t), zc + r * math.sin(t), d) for t in np.arange(n) * TAU / n], m); disco(.74, .04, ST); disco(.58, .06, AZ2 if s < 0 else Mat('e8ecee', .6))
                if B0: [b.tube([F.p(c + .1 * math.cos(t), zc + .1 * math.sin(t), .08), F.p(c + .52 * math.cos(t), zc + .52 * math.sin(t), .08)], .03 if s < 0 else .018, ST if s < 0 else DK, 4) for t in (np.arange(8) * TAU / 8 if s < 0 else (1.9, .2))]
        z = 24.65; E = [(3.35, z), (3.05, z + .25), (2.45, z + 2.6), (.10, z + 13.9)]; Q = np.array([[(s * X + r * u, y0 + T / 2 + r * v, h) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))] for r, h in E]); b.grid(Q, SP, flip=True) if 0 else b.grid(Q[::-1], SP); b.box((s * X, y0 + T / 2, z - .10), (T + .7, T + .7, .24), ST)
        if L < 2:
            for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)): b.tube([(s * X + r * u, y0 + T / 2 + r * v, h) for r, h in E[1:]], .10 if B0 else .12, ST, 5 if B0 else 3, caps=False)
            for a in range(4): # a white ring on every side of the roof
                t = a * TAU / 4 - math.pi / 2; e, o = np.array((math.cos(t), math.sin(t), 0)), np.array((-math.sin(t), math.cos(t), 0)); q = 4.4; r = 2.45 - (q - 2.6) * 2.35 / 11.3 + .05; C = np.array((s * X, y0 + T / 2, z + q)); b.tube([C + e * (r - .21 * .5 * math.sin(w)) + o * .5 * math.cos(w) + np.array((0, 0, .5 * math.sin(w))) for w in np.linspace(0, TAU, 13 if B0 else 9)], .06, ST, 4, caps=False)
        cruz(b, (s * X, y0 + T / 2, z + 13.6), 1.9, ACO, L, .05)
    # the front between the towers
    w, yf = 2 * X - T, y0 + 1.1; F = Face(b, (-w / 2, yf, Z), (1, 0, 0), L); c = w / 2; F.rect(0, 0, w, 15.4, AZ); F.mould(0, w, 13.95, prof, ST, False); F.box(0, 7.55, w, 7.75, 0, .22, ST); F.box(0, 8.55, w, 8.72, 0, .26, ST)
    if L < 2: [F.box(x, 7.75, x + .12, 8.55, .06, .18, ST) for x in np.arange(.1, w - .1, .27 if B0 else .7)]; [F.box(x, 14.5, x + .14, 15.3, .02, .16, ST) for x in np.arange(.1, w - .1, .30 if B0 else .8)]
    F.box(0, 15.25, w, 15.45, -.1, .26, ST)
    for e, lw in ((-3.15, 2.2), (0, 2.5), (3.15, 2.2)):
        F.rect(c + e - lw / 2 + .12, 0, c + e + lw / 2 - .12, 4.35, DK, .02); ogival(F, c + e, 4.35, lw - .2, 2.15, L, ST, ST, .13, .05); F.box(c + e - lw / 2, 4.25, c + e + lw / 2, 4.45, 0, .2, ST); [F.box(c + e + q * (lw / 2 - .02) - .13, 0, c + e + q * (lw / 2 - .02) + .13, 5.0, 0, .30, ST) for q in (-1, 1)]
        if L < 2:
            b.tube([F.p(c + e + x, 4.4 + z, .16) for x, z in ((-lw / 2, .4), (0, 3.5), (lw / 2, .4))], .10, ST, 5 if B0 else 3); b.sphere(F.p(c + e, 5.25, .08), (.30, .06, .30), OU, 6, 10); [b.add([F.p(c + e + .28 * math.cos(t - .16), 5.25 + .28 * math.sin(t - .16), .10), F.p(c + e + .28 * math.cos(t + .16), 5.25 + .28 * math.sin(t + .16), .10), F.p(c + e + .56 * math.cos(t), 5.25 + .56 * math.sin(t), .10)], [(0, 1, 2)], OU) for t in np.arange(12) * TAU / 12]
        if B0: [b.tube([F.p(c + e + x, 0, .1), F.p(c + e + x, 2.0 + .3 * math.cos(x * 1.4), .1)], .022, Mat('d8dde0', .5, .3), 4) for x in np.arange(-lw / 2 + .25, lw / 2 - .2, .17)]; [F.box(c + e - lw / 2 + .15, h, c + e + lw / 2 - .15, h + .05, .07, .13, Mat('d8dde0', .5, .3)) for h in (.35, 1.55)]
    for e in (-1.55, 1.55): L < 2 and (F.box(c + e - .16, 0, c + e + .16, 6.3, 0, .42, ST), b.add([F.p(c + e + x, 6.3 + z, d) for x, z, d in ((-.2, 0, 0), (.2, 0, 0), (.2, 0, .46), (-.2, 0, .46), (0, 1.5, .23))], [(3, 2, 4), (0, 3, 4), (2, 1, 4), (1, 0, 4)], ST))
    for e, lw in ((-3.3, 1.2), (-.85, 1.15), (.85, 1.15), (3.3, 1.2)): ogival(F, c + e, 9.6, lw, 3.4, L, VZ, ST, .09, .03, AZ2); L < 2 and F.box(c + e - lw / 2 - .15, 9.0, c + e + lw / 2 + .15, 9.5, 0, .12, ST)
    L < 2 and b.tube([F.p(c + x, 9.6 + z, .08) for x, z in ogiva(3.3, 1.7, 6 if B0 else 4)], .09, ST, 5 if B0 else 3, caps=False)
    G = [(c - 4.7, 15.45), (c + 4.7, 15.45), (c, 20.9)]; b.add([F.p(x, z, d) for d in (.02, -.7) for x, z in G], [(0, 1, 2), (5, 4, 3), (1, 4, 5, 2), (0, 2, 5, 3)], AZ); L < 2 and [b.tube([F.p(x, z, .08) for x, z in q], .15, ST, 5 if B0 else 3) for q in (((c - 4.75, 15.5), (c, 21.0)), ((c, 21.0), (c + 4.75, 15.5)))]
    n = (26, 14, 8)[L]; zc = 17.7; [b.poly([F.p(c + r * math.cos(t), zc + r * math.sin(t), d) for t in np.arange(n) * TAU / n], m) for r, d, m in ((1.02, .06, ST), (.84, .08, AZ2))]; B0 and [b.tube([F.p(c + .12 * math.cos(t), zc + .12 * math.sin(t), .10), F.p(c + .8 * math.cos(t), zc + .8 * math.sin(t), .10)], .03, ST, 4) for t in np.arange(16) * TAU / 16]
    if B0:
        for q in (-1, 1): [b.tube([F.p(c + q * (4.4 - 4.1 * t) + .17 * math.cos(w), 15.55 + 5.0 * t + .05 - .17 * abs(math.sin(w)), .05) for w in np.linspace(0, math.pi, 5)], .03, ST, 3, caps=False) for t in np.linspace(.04, .93, 15)]
    cruz(b, tuple(F.p(c, 20.9, -.3)), 2.3, ST, L, .10); P.solid(0, yf + .6, 0, w, 1.4, 16); P.solid(0, yf - .15, 0, 1., .3, 4) if 0 else None
    # the nave
    W, y1, H = 17.2, 24.0, 10.6; l = y1 - (y0 + T); P.solid(0, (y1 + y0 + T) / 2, 0, W, l, H + 1.5); nb = 9
    for s in (-1, 1):
        F = Face(b, (W / 2, y0 + T, Z), (0, 1, 0), L) if s > 0 else Face(b, (-W / 2, y1, Z), (0, -1, 0), L); F.rect(0, 0, l, H, AZ); F.box(0, 0, l, .9, 0, .08, BS); F.mould(0, l, H - .5, prof, ST, False); F.box(0, 7.0, l, 7.15, 0, .1, ST); u = l / nb
        for i in range(nb + 1): x = min(max(u * i - .25, 0), l - .5); F.box(x, 0, x + .5, H - .4, 0, .2, ST); L < 2 and b.add([F.p(x + q[0], H + q[1], q[2]) for q in ((0, 0, -.1), (.5, 0, -.1), (.5, 0, .3), (0, 0, .3), (.25, 1.3, .1))], [(3, 2, 4), (0, 3, 4), (2, 1, 4), (1, 0, 4)], ST)
        for i in range(nb): ogival(F, u * (i + .5), 2.6, 1.7, 3.6, L, VZ, ST, .10, .03, AZ2)
        L < 2 and [F.box(x, H + .02, x + .12, H + .8, 0, .12, ST) for x in np.arange(.2, l - .2, .34 if B0 else .9)]; F.box(0, H + .8, l, H + .95, -.04, .18, ST)
    zr = Z + H; e = W / 2 - .3; V = [(-e, y0 + T, zr), (e, y0 + T, zr), (e, y1 + .3, zr), (-e, y1 + .3, zr), (0, y0 + T - 2.0, zr + 4.9), (0, y1 + .3, zr + 4.9)]; b.add(V, [(1, 2, 5, 4), (3, 0, 4, 5)], TE); b.add([(-W / 2, y1, Z), (W / 2, y1, Z), (W / 2, y1, zr), (0, y1, zr + 4.9), (-W / 2, y1, zr)], [(4, 3, 2, 1, 0)], AZ)
    if B0:
        for s in (-1, 1): [b.tube([(s * .02, y, zr + 4.95), (s * e, y, zr + .06)], .055, TE, 3, caps=False) for y in np.arange(y0 + T + .3, y1, .62)]
    for x, y in ((-9.6, y0 - 2.6), (9.6, y0 - 2.6), (0, y0 - 3.4)): P.light((x, y, 2.2), 'ffe0b0', 13)
    return P


# ------------------------------------------------------------------ the square of São Cristóvão
def _ped(F, V, m, d0, d1): # a flat plate with outline V standing on a wall
    n = len(V); F.b.poly([F.p(x, z, d1) for x, z in V], m); F.b.poly([F.p(x, z, d0) for x, z in V], m, flip=True); F.b.add([F.p(x, z, d) for d in (d1, d0) for x, z in V], [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], m)


def convento(L):
    """The convent of Saint Francis in São Cristóvão: the white front of the church with a porch of three stone arches, three dark windows and a gable that curls into scrolls, a plain square tower beside it, and the long low wings of the friars under orange tiles."""
    P = Prefab(56, 24, 20.5, seed=305); b, rg = P.b, P.rg; B0 = L == 0; ST = Mat('e6d9a8', .88); PE = Mat('a08f78', .93); DK = Mat('1c1a18', .85); JAN = Mat('2c2a28', .6); TE = [Mat(c, .92) for c in ('b8703f', 'a9623a', 'c47f4a')]; y0 = -6.; b.box((0, 4.2, .0), (54.6, 21.4, .5), CO2)
    prof = [(0, 0), (.10, .05), (.16, .20), (.26, .28), (.26, .40), (0, .46)]
    def janela(F, x0, z0, x1, z1, m=PE): F.rect(x0, z0, x1, z1, JAN, .015); L < 2 and [F.box(*q, 0, .09, m) for q in ((x0 - .16, z0 - .16, x1 + .16, z0), (x0 - .16, z1, x1 + .16, z1 + .18), (x0 - .16, z0, x0, z1), (x1, z0, x1 + .16, z1))]; B0 and (F.box((x0 + x1) / 2 - .03, z0, (x0 + x1) / 2 + .03, z1, .015, .05, Mat('4a443c', .7)), [F.box(x0, z, x1, z + .05, .015, .045, Mat('4a443c', .7)) for z in np.arange(z0 + .5, z1 - .2, .55)])
    # the church
    cw, cx, H = 9.6, -4.2, 11.6; F = Face(b, (cx - cw / 2, y0, .2), (1, 0, 0), L); AR = [(.75, 0, 3.05, 4.1, 1.15), (3.6, 0, 6.0, 4.25, 1.2), (6.55, 0, 8.85, 4.1, 1.15)]
    F.wall(0, 0, cw, H, AR, CAL, L, .55, PE)
    if L: [F.b.poly([F.p(a, z, .02), F.p(c, z, .02)] + [F.p((a + c) / 2 + r * math.cos(t), h - r + r * math.sin(t), .02) for t in np.linspace(0, math.pi, 7)], DK) for a, z, c, h, r in AR]
    else: b.box((cx, y0 + 2.3, 2.3), (cw - .6, .1, 4.4), Mat('5f574c', .95)); b.box((cx, y0 + 2.2, 1.7), (1.9, .12, 3.2), Mat('4a3626', .8)); b.add([(cx - cw / 2 + .3, y0 + .5, .21), (cx + cw / 2 - .3, y0 + .5, .21), (cx + cw / 2 - .3, y0 + 2.3, .21), (cx - cw / 2 + .3, y0 + 2.3, .21)], [(0, 1, 2, 3)], CO2); b.add([(cx - cw / 2 + .3, y0 + .5, 4.6), (cx + cw / 2 - .3, y0 + .5, 4.6), (cx + cw / 2 - .3, y0 + 2.3, 4.6), (cx - cw / 2 + .3, y0 + 2.3, 4.6)], [(3, 2, 1, 0)], Mat('8d8676', .95))
    for a, z, c, h, r in AR:
        if L < 2: b.tube([F.p((a + c) / 2 + (r + .1) * math.cos(t), h - r + (r + .1) * math.sin(t), .06) for t in np.linspace(0, math.pi, 13 if B0 else 7)], .17, PE, 6 if B0 else 3, caps=False); [F.box(x - .2, h - r - .25, x + .2, h - r, 0, .16, PE) for x in (a - .1, c + .1)]
    for x0, x1 in ((0, .62), (3.12, 3.53), (6.07, 6.48), (8.98, cw)): F.box(x0, 0, x1, 4.75, 0, .13, PE)
    F.box(0, 4.75, cw, 5.0, 0, .24, PE); F.box(0, 5.0, cw, 5.12, 0, .14, ST); F.box(0, 5.12, .5, H - .5, 0, .10, ST); F.box(cw - .5, 5.12, cw, H - .5, 0, .10, ST); F.mould(-.05, 3.72, H - .5, prof, ST); F.mould(5.88, cw + .05, H - .5, prof, ST)
    for x in (2.55, 4.8, 7.05): janela(F, x - .78, 6.2, x + .78, 9.0)
    b.poly([F.p(4.8 + .24 * math.cos(t), H - .52 + .24 * math.sin(t), .04) for t in np.arange(10) * TAU / 10], DK); b.poly([F.p(4.8 + .92 * math.cos(t), H - .60 + .92 * math.sin(t), .03) for t in np.linspace(0, math.pi, 13)], CAL)
    if L < 2: b.tube([F.p(4.8 + 1.02 * math.cos(t), H - .52 + 1.02 * math.sin(t), .12) for t in np.linspace(0, math.pi, 13 if B0 else 7)], .20, ST, 6 if B0 else 3, caps=False)
    # the gable: scrolls at the foot, a step, two more curves, a pedestal with a cross
    c = cw / 2; arco = lambda x, z, r, a, e, n: [(x + r * math.cos(t), z + r * math.sin(t)) for t in np.linspace(a, e, max(3, n // (1 if B0 else 2 if L == 1 else 4)))]; M_ = [(4.10, H + .06)] + arco(3.52, H + .86, .84, -1.15, 1.9, 10) + arco(2.55, H + 2.30, .74, -.95, 1.75, 8) + arco(1.45, H + 3.40, .70, -.75, 1.6, 8) + [(.95, H + 4.12), (.62, H + 4.36)]; V = [(c + x, z) for x, z in M_] + [(c - x, z) for x, z in M_[::-1]]; _ped(F, V, CAL, -.55, .04)
    if L < 2:
        for q in (-1, 1): b.tube([F.p(c + q * x, z, .06) for x, z in M_], .10, ST, 5 if B0 else 3, caps=False); b.tube([F.p(c + q * (3.52 + r * math.cos(t)), H + .86 + r * math.sin(t), .07) for t, r in zip(np.linspace(-1.15, 7.5, 22 if B0 else 10), np.linspace(.80, .10, 22 if B0 else 10))], .09, ST, 5 if B0 else 3); B0 and b.tube([F.p(c + q * (2.42 + r * math.cos(t)), H + 2.10 + r * math.sin(t), .07) for t, r in zip(np.linspace(.4, 6.4, 13), np.linspace(.42, .08, 13))], .06, ST, 4)
        F.box(c - .85, H + .35, c + .85, H + .55, 0, .14, ST); [F.box(c + q - .12, H + .55, c + q + .12, H + 2.6, 0, .12, ST) for q in (-.68, .68)]; b.poly([F.p(c - .48, H + .6, .05), F.p(c + .48, H + .6, .05)] + [F.p(c + .48 * math.cos(t), H + 1.95 + .48 * math.sin(t), .05) for t in np.linspace(0, math.pi, 9)], Mat('b9b3a4', .95)); b.revolve([(.24, H + .85), (.16, H + 1.4), (.17, H + 1.7), (.09, H + 1.85), (.10, H + 2.05), (0, H + 2.15)], Mat('8a7a66', .9), 7, 'z', tuple(F.p(c, .2, .1))); b.tube([F.p(c + x, H + 2.6 + z, .08) for x, z in ((-.95, 0), (0, .75), (.95, 0))], .09, ST, 4)
    b.box(tuple(F.p(c, H + 4.6, -.25)), (.9, .55, .45), ST); cruz(b, tuple(F.p(c, H + 4.8, -.25)), 1.7, Mat('5a5650', .7, .3), L, .05); P.solid(cx, y0 + 6., 0, cw, 7.4, H + 2); [P.solid(cx - cw / 2 + x, y0 + .3, 0, .6, .6, 4.6) for x in (.31, 3.32, 6.28, 9.3)]
    # the tower
    tw, tx, TH = 6.2, cx + cw / 2 + 3.1, 17.0; P.solid(tx, y0 + tw / 2, 0, tw, tw, TH)
    for k, G in enumerate(arch.faces(b, tw, tw, tx, y0 + tw / 2, .2)):
        G.rect(0, 0, tw, TH, CAL); [G.box(x, 5.12 if 0 else 0, x + .5, TH - .3, 0, .11, ST if 1 else PE) for x in (0, tw - .5)]; G.mould(-.05, tw + .05, H - .5, prof, ST); G.box(-.12, TH - .3, tw + .12, TH, -.1, .2, ST)
        if L < 2: [G.box(x, 0, x + .52, 4.9, 0, .125, PE) for x in (-.01, tw - .51)]
        u = tw / 2; b.poly([G.p(u - .55, 13.0, .02), G.p(u + .55, 13.0, .02)] + [G.p(u + .55 * math.cos(t), 14.55 + .55 * math.sin(t), .02) for t in np.linspace(0, math.pi, (9, 6, 4)[L])], DK); L < 2 and b.tube([G.p(u + .62, 13.0, .04)] + [G.p(u + .62 * math.cos(t), 14.55 + .62 * math.sin(t), .04) for t in np.linspace(0, math.pi, 9)] + [G.p(u - .62, 13.0, .04)], .07, ST, 4, caps=False)
        if k == 0: janela(G, u - .65, 6.3, u + .65, 8.9); G.rect(u - .65, 0, u + .65, 2.6, JAN, .02); L < 2 and [G.box(*q, 0, .09, PE) for q in ((u - .82, 0, u - .65, 2.6), (u + .65, 0, u + .82, 2.6), (u - .82, 2.6, u + .82, 2.8))]
    b.add([(tx + a * (tw / 2 + .1), y0 + tw / 2 + e * (tw / 2 + .1), TH + .2) for a, e in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(tx, y0 + tw / 2, TH + .7)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], CO2)
    # wings: walls, windows, roofs of round tiles
    def ala(x0, x1, y, h, d, cima, baixo, larg=()):
        w = x1 - x0; xm = (x0 + x1) / 2; P.solid(xm, y + d / 2, 0, w, d, h + 1.2); fs = arch.faces(b, w, d, xm, y + d / 2, .2)
        for k, G in enumerate(fs): G.rect(0, 0, G.L, h, CAL); G.box(0, 0, G.L, .5, 0, .06, PE); G.box(0, h - .18, G.L, h, 0, .22, ST)
        G = fs[0]; [janela(G, x - x0 - .5, 3.95, x - x0 + .5, 5.3) for x in cima]; [janela(G, x - x0 - .75, 4.0, x - x0 + .75, 5.9) for x in larg]; [janela(G, x - x0 - .62, 1.2, x - x0 + .62, 2.75) for x in baixo]; n = max(3, int(w / 3.2)); [janela(fs[2], w * (i + .5) / n - .5, z, w * (i + .5) / n + .5, z + 1.4) for i in range(n) for z in (1.3, 4.1)] if L < 2 else None
        z, e = .2 + h, .55; Q = [(x0 - e, y - e, z), (x1 + e, y - e, z), (x1 + e, y + d + e, z), (x0 - e, y + d + e, z), (x0 + d * .45, y + d / 2, z + d * .20), (x1 - d * .45, y + d / 2, z + d * .20)]; b.add(Q, [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], TE[0]); b.add(Q[:4], [(3, 2, 1, 0)], ST)
        if L < 2:
            pas = .30 if B0 else .9
            for i, x in enumerate(np.arange(x0 - e + .1, x1 + e, pas)):
                for s in (-1, 1): lim = min(1, (x - x0 + e) / (d * .45 + e), (x1 + e - x) / (d * .45 + e)); a = (x, y + d / 2 - s * (d / 2 + e), z + .03); f = 1 - (1 - 0) * 0; q = (x, y + d / 2 - s * (d / 2 + e) * (1 - lim), z + .03 + d * .20 * lim); lim > .08 and b.tube([a, q], .085 if B0 else .16, TE[(i * 7 + (s > 0)) % 3], 4 if B0 else 3, caps=B0)
    ala(tx + tw / 2, 27.0, y0 + .5, 6.8, 9.0, [7.8, 9.7, 12.8, 15.9, 19.0, 24.8], [9.4, 13.2, 16.2, 18.2, 21.9, 25.8], [22.1]); ala(-20.6, cx - cw / 2, y0 + .9, 7.6, 10., (), [-18.1, -13.6, -10.6], [-19.2, -16.4, -13.6, -10.7]); ala(-27.0, -20.6, y0 + .3, 6.6, 9., [-25.7, -21.9], [-25.7, -21.9])
    b.add([(cx + a * cw / 2, y, z) for y in (y0 + .3, y0 + 20.5) for a, z in ((-1, H + .1), (0, H + 2.9), (1, H + .1))], [(0, 1, 4, 3), (1, 2, 5, 4), (3, 4, 5)][:2] + [(5, 4, 3)], TE[1]); b.box((cx, y0 + 12., H / 2 + .1), (cw - .1, 17., H), CAL); P.solid(cx, y0 + 15., 0, cw, 11, H + 1); B0 and [b.tube([(cx + s * cw / 2, y, H + .14), (cx, y, H + 2.94)], .085, TE[i % 3], 4, caps=False) for i, y in enumerate(np.arange(y0 + .5, y0 + 20.4, .32)) for s in (-1, 1)]
    for x in (-24, -13, -4.2, 6, 14, 23): P.light((x, y0 - 2.2, 2.6), 'ffdca8', 11)
    return P


def cruzeiro(L):
    """The cross of the friars: a plinth of eight sides, a great cushion of white stone worn by three centuries, rings that grow narrower, and a dark cross eight and a half metres high."""
    P = Prefab(4.4, 4.4, 8.7, seed=306); b = P.b; n = (30, 16, 8)[L]; B0 = L == 0; CA = Mat('dcd8cd', .92); CB = Mat('b9b3a4', .95); PB = Mat('6b665e', .95); PC = Mat('8f897e', .95)
    b.revolve([(1.98, -.3), (1.98, .30), (1.80, .36), (1.80, .66), (1.5, .70)], CB, 8, 'z', (0, 0, 0)); b.revolve([(1.50, .66), (1.72, .82), (1.80, 1.02), (1.76, 1.24), (1.58, 1.46), (1.28, 1.62), (1.10, 1.78), (1.04, 1.98)], CA, n, 'z'); b.revolve([(1.04, 1.96), (1.22, 2.06), (1.24, 2.32), (1.12, 2.44), (.94, 2.52), (.84, 2.70)], CB, n, 'z'); b.revolve([(.84, 2.68), (.94, 2.78), (.94, 2.94), (.80, 3.04), (.68, 3.18), (.62, 3.36), (.68, 3.44), (.66, 3.56), (.50, 3.66), (.40, 3.74), (0, 3.76)], CA, n, 'z'); P.solid(0, 0, 0, 3.4, 3.4, 1.6); P.solid(0, 0, 1.6, 1.7, 1.7, 7.0)
    e = .05 if B0 else 0; b.box((0, 0, 5.55), (.50, .46, 3.8), PC, e, 1); b.box((0, 0, 7.95), (.44, .42, 1.3), PB, e, 1); b.box((0, 0, 7.72), (2.35, .40, .40), PB, e, 1)
    if B0: [b.box((s * 1.2, 0, 7.72), (.10, .48, .48), PC, .02, 1) for s in (-1, 1)]; b.box((0, 0, 8.62), (.52, .50, .10), PC, .02, 1); [b.box((0, 0, z), (.54, .50, .05), PB) for z in (4.2, 5.4, 6.6)]
    P.light((0, -2.6, 1.0), 'fff0d8', 9); return P


def santoantonio(L):
    """The church on the hill of Santo Antônio, where Aracaju began: white with mouldings of pale sea green, one tower in the middle with a pointed roof, a sky blue door."""
    P = Prefab(11.4, 28, 20.6, seed=307); b = P.b; B0 = L == 0; ST = Mat('a5cfcb', .85); WH = Mat('f3f4f1', .85); TR = Mat('cdd8d8', .8); PO = Mat('2b93cf', .55); y0 = -11.; W, D = 9.6, 23.; TW = 3.2; prof = [(0, 0), (.10, .05), (.15, .18), (.24, .25), (.24, .34), (0, .40)]
    [b.box((0, -.3, .10 + .16 * k), (W + 2.6 - .7 * k, D + 3.0 - .7 * k, .17), Mat('a9adb0', .9)) for k in range(4)]; [P.solid(0, -.3, .16 * k, W + 2.6 - .7 * k, D + 3.0 - .7 * k, .18) for k in range(4)]; Z = .66; H = 8.2
    P.solid(0, y0 + D / 2 + .4, 0, W, D, H + 1); P.solid(0, y0 + 1., 0, TW, 2.4, 17)
    fs = arch.faces(b, W, D, 0, y0 + D / 2 + .6, Z)
    for k, F in enumerate(fs):
        w = F.L
        if k == 0: _ped(F, [(0, 0), (w, 0), (w, H + .3), (w / 2 + 1.6, H + 1.55), (w / 2 - 1.6, H + 1.55), (0, H + .3)], WH, -.4, 0.); L < 2 and [b.tube([F.p(x, z, .07) for x, z in q], .16, ST, 5 if B0 else 3) for q in (((0, H + .1), (w / 2 - 1.55, H + 1.35)), ((w / 2 + 1.55, H + 1.35), (w, H + .1)))]
        else: F.rect(0, 0, w, H, WH); F.mould(0, w, H - .3, prof, ST, False); F.box(0, H + .1, w, H + .55, -.2, .05, WH, costas=True)
        for x in (0, w - .55): F.box(x, 0, x + .55, H, 0, .10, WH if k == 0 else TR)
        F.box(0, 0, w, .45, 0, .06, TR); X = [1.55, w - 1.55] if k == 0 else np.linspace(2.4, w - 2.4, 6 if k != 2 else 2)
        for x in X:
            for z, h in ((1.35, 2.6), (5.3, 1.95)):
                for e in (-.36, .36): ogival(F, x + e, z, .56, h * .82, L, Mat('8fa3a8', .7), ST, .05, .03, TR)
                L < 2 and b.tube([F.p(x + a, z + c, .05) for a, c in [(.80, 0)] + ogiva(1.6, h - 1.386, 6 if B0 else 4) + [(-.80, 0)]], .07, ST, 5 if B0 else 3, caps=False)
    # the tower
    yt = y0 - .3; HT = [(0, 11.7), (11.7, 15.7)]; T1 = arch.faces(b, TW, 3.0, 0, yt + 1.5, Z)
    for k, F in enumerate(T1):
        w = F.L; c = w / 2; F.rect(0, 0, w, 15.7, WH); [F.box(x, 0, x + .34, 15.5, 0, .08, TR) for x in (0, w - .34)]; F.mould(-.03, w + .03, 11.45, prof, ST); F.mould(-.05, w + .05, 15.4, prof, ST)
        for e in (-.38, .38): ogival(F, c + e, 12.6, .56, 2.2, L, Mat('7f9298', .7), ST, .05, .03, TR)
        L < 2 and b.tube([F.p(c + a, 12.6 + z, .05) for a, z in ogiva(1.75, 1.35, 6 if B0 else 4)], .06, ST, 5 if B0 else 3, caps=False)
        if k: continue
        ogival(F, c, 0, 1.55, 4.3, L, PO, ST, .13, .05); ogival(F, c, 2.92, 1.36, 1.24, L, GX, WH, .04, .07)
        if L < 2: [F.box(c + e - .27, z, c + e + .27, z + h, .05, .09, Mat('dcecf4', .5)) or F.box(c + e - .21, z + .06, c + e + .21, z + h - .06, .09, .10, PO) for e in (-.36, .36) for z, h in ((.2, .8), (1.12, .8), (2.04, .75))]; F.box(c - .02, 0, c + .02, 2.9, .05, .1, WH)
        for e in (-.42, .42): ogival(F, c + e, 5.5, .60, 1.7, L, Mat('8fa3a8', .7), ST, .05, .03, TR)
        L < 2 and b.tube([F.p(c + a, 5.5 + z, .05) for a, z in ogiva(2.0, 1.15, 6 if B0 else 4)], .07, ST, 5 if B0 else 3, caps=False); n = (18, 10, 6)[L]; [b.poly([F.p(c + r * math.cos(t), 9.9 + r * math.sin(t), d) for t in np.arange(n) * TAU / n], m) for r, d, m in ((.58, .03, ST), (.42, .05, Mat('9fb2b6', .7)))]
    z = Z + 15.75; Q = np.array([[(r * u, yt + 1.5 + r * v * .95, h) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))] for r, h in ((1.72, z), (1.18, z + .35), (.05, z + 3.9))]); b.grid(Q[::-1], WH); L < 2 and [b.tube([(1.18 * u, yt + 1.5 + 1.12 * v, z + .35), (0, yt + 1.5, z + 3.9)], .05, ST, 4) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)): L < 2 and (b.box((1.42 * u, yt + 1.5 + 1.34 * v, z + .35), (.34, .34, .8), WH), b.add([(1.42 * u + a * .2, yt + 1.5 + 1.34 * v + c * .2, z + .75) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(1.42 * u, yt + 1.5 + 1.34 * v, z + 1.5)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], ST))
    cruz(b, (0, yt + 1.5, z + 3.85), 1.0, ACO, L, .04); b.add([(-W / 2 + .1, y0 + .9, Z + H), (W / 2 - .1, y0 + .9, Z + H), (W / 2 - .1, y0 + D + .5, Z + H), (-W / 2 + .1, y0 + D + .5, Z + H), (0, y0 + .9, Z + H + 1.5), (0, y0 + D + .5, Z + H + 1.5)], [(1, 2, 5, 4), (3, 0, 4, 5), (2, 3, 5), (0, 1, 4)], Mat('b06a48', .92))
    for x in (-4.6, 4.6): P.light((x, y0 - 2.2, 1.8), 'ffe6c0', 9)
    return P


# ------------------------------------------------------------------ the canyon of Xingó
def _cor_xingo(p, n_, H, seco=0.):
    y = p[:, 1]; st = Fe.step; j = .5 + .5 * S.noise(p, .16, 7); k = .5 + .5 * S.noise(p, .55, 11); q = .5 + .5 * S.noise(p * (1, .12, 1), 1.3, 5); f = .5 + .5 * S.noise(p * (.4, 1, .4), 2.4, 13)
    C = Fe.tint('7d4433', (.75 * st(.45, .80, j), 'a55c36'), (.65 * st(.62, .86, k), 'c98a55'), (.70 * st(.55, .2, j) * st(.4, .7, k), '56302b'), (.55 * st(.60, .80, q), '33211f'), (.40 * st(.72, .9, q) * st(.3, .6, k), 'd9bd96'), (.30 * st(.65, .85, f), '6a3a3a'), (.5 * st(.75, .95, n_[:, 1]) * st(H - 6, H, y), 'a8804a'), (.85 * st(1.3, .75, y) * st(.1, .45, y), 'cbb9a0'), (.9 * st(.28, .05, y), '2c2a22'))
    return C, np.where(y < .5, .5, .92)


def paredao(L, k):
    """A stretch of the walls of the canyon: red sandstone that breaks off in blocks, ledge over ledge, leaning out over the water, dark where the rain runs down, with a pale line where the lake has stood."""
    from serra import corpo
    W, H, sd = ((38., 31., 320), (28., 26., 321), (34., 35., 322))[k]; P = Prefab(W + 2, 18, H + 3, seed=sd); rg = np.random.default_rng(sd); q = rg.uniform(0, TAU, 9); nl = 15; zl = np.sort(np.r_[rg.uniform(1, H - 2, nl), 0, H]); of = rg.uniform(-.55, .75, nl + 2); wl = rg.uniform(3.2, 7.5, nl + 2); sl = rg.uniform(0, 9, nl + 2); bl = rg.uniform(-.5, .6, (nl + 2, 24)); cv = [(rg.uniform(-W * .36, W * .36), h, a, c) for h, a, c in ((1.6, 5.5, 2.6), (H * .45, 3.6, 2.0), (H * .72, 4.2, 1.6))]
    def f(p):
        x, y, z = p.T; w = p + .5 * np.stack([S.noise(p, .5, 3), S.noise(p, .45, 4), S.noise(p, .5, 6)], 1); i = np.clip(np.searchsorted(zl, w[:, 1]) - 1, 0, nl + 1); b = np.floor((w[:, 0] + sl[i]) / wl[i]).astype(int) % 24
        fr = 2.6 + 1.7 * np.sin(x * .17 + q[0]) + 1.0 * np.sin(x * .41 + q[1]) + of[i] + bl[i, b] + 1.9 * Fe.step(.30, .95, y / H) + .9 * np.sin(y * .23 + q[2]) + .22 * S.noise(p, 1.6, 9) + .10 * S.noise(p, 4.2, 10); d = np.maximum(z - fr, -z - 5.0) * .72
        for a, h, r, e in cv: d = S.smax(d, -S.ell(p, (a, h, 3.6), (r, e, 2.6)), .5)
        top = y - (H + .7 * np.sin(x * .23 + q[3]) + .35 * S.noise(p, .7, 12)); return S.smax(S.smax(d, top, 1.1), np.abs(x) - W / 2 - .3 * np.sin(y * .9 + q[4]), .5)
    corpo(P, f, (-W / 2 - 1.2, -3.2, -5.2), (W / 2 + 1.2, H + 2., 10.), L, lambda p, n: _cor_xingo(p, n, H), (15000, 3200, 620), 'rocha', (.34, .62), 2.2); b = P.b
    for u in np.arange(-W / 2 + 2, W / 2 - 1, 4.): P.solid(u, .6, -3, 4., 9.4, H * .5 + 3); P.solid(u, .2, H * .5, 4., 10.2, H * .5 - .6)
    P.cards.pbr[:, 3] = .8; return P


def gruta(L):
    """The cave of the Talhado: a cleft that the water has polished out of the red rock, wide enough for a boat at the bottom and a crack of sky at the top. The boat goes in at one end and comes out at the other."""
    from serra import corpo
    C, H = 58., 25.; P = Prefab(40, C + 4, H + 3, seed=323); rg = np.random.default_rng(323); q = rg.uniform(0, TAU, 8); nl = 12; zl = np.sort(np.r_[rg.uniform(1, H - 2, nl), 0, H]); of = rg.uniform(-.7, .7, nl + 2); wl = rg.uniform(3.4, 8., nl + 2); sl = rg.uniform(0, 9, nl + 2); bl = rg.uniform(-.6, .6, (nl + 2, 24))
    eixo = lambda y, z: (1.9 * np.sin(z * .105 + q[0]) + 1.5 * np.sin(y * .20 + z * .07 + q[1])) * Fe.step(3.5, 11., y); meia = lambda y, z: np.interp(y, [-4, 0, 2.5, 5, 9, 14, 19, 25], [4.5, 4.7, 5.0, 4.5, 3.1, 1.9, 1.15, 1.7]) + .35 * np.sin(z * .21 + y * .33 + q[2])
    def f(p):
        x, y, z = p.T; est = .20 * np.sin(5.2 * (y * .62 + z * .30 + .10 * x) + 1.6 * S.noise(p, .35, 3)) + .30 * S.noise(p, .7, 5); w = p + .5 * np.stack([S.noise(p, .5, 3), S.noise(p, .45, 4), S.noise(p, .5, 6)], 1); i = np.clip(np.searchsorted(zl, w[:, 1]) - 1, 0, nl + 1); ca = np.where(np.abs(x) / 15.5 > np.abs(z) / 28., w[:, 2] * np.sign(x) + 60, w[:, 0] * np.sign(z)); bk = np.floor((ca + sl[i]) / wl[i]).astype(int) % 24; deg = of[i] + bl[i, bk]; fenda = np.abs(x - eixo(y, z)) - meia(y, z); fora = .5 * S.noise(p, .45, 8) + .25 * S.noise(p, 1.5, 9); boca = 1.6 * Fe.step(C / 2 - 9, C / 2, np.abs(z)) * Fe.step(16, 4, y)
        d = S.smax(S.smax(np.abs(x) - (15.0 + 1.5 * np.sin(z * .17 + q[3]) + 1.1 * Fe.step(.3, .9, y / H) + deg) + fora, np.abs(z) - (C / 2 - 1.4 - 1.1 * np.sin(x * .21 + q[4]) + deg) + fora, 1.0), y - (H + 1.2 * np.sin(x * .19 + z * .11 + q[5]) + fora), 1.4); return S.smax(d, -(fenda - boca) + est, .5) * .80
    def look(p, n):
        C_, R_ = _cor_xingo(p, n, H); x, y, z = p.T; st = Fe.step; den = st(1.5, -.2, np.abs(x - eixo(y, z)) - meia(y, z)) * st(H - 1, H - 5, y) * st(C / 2 + 1, C / 2 - 4, np.abs(z)); lin = .5 + .5 * np.sin(5.2 * (y * .62 + z * .30 + .10 * x) + 1.6 * S.noise(p, .35, 3)); u = .5 + .5 * S.noise(p, .33, 15)
        D = Fe.tint('9a5a34', (.6 * lin, 'c08248'), (.55 * st(.5, .85, u), 'd9a464'), (.5 * st(.5, .15, u), '6a3a28'), (.55 * st(7., 1.0, y), '6f7a48'), (.45 * st(3., .3, y), '3f8a62'), (.45 * st(12, 22, y), 'e8b878'), (.85 * st(.8, .5, y) * st(.1, .3, y), 'cbb9a0'), (.9 * st(.28, .05, y), '26302a')); return C_ * (1 - den)[:, None] + D * den[:, None], np.where(y < .5, .45, np.where(den > .5, .8, .92))
    corpo(P, f, (-19., -3.0, -C / 2 - 1.5), (19., H + 3., C / 2 + 1.5), L, look, (30000, 6400, 900), 'rocha', (.36, .75), 5.); P.cards.pbr[:, 3] = .8
    for z in np.arange(-C / 2 + 2, C / 2, 4.0):
        for s in (-1, 1):
            for y0, y1 in ((-3, 6), (6, 12), (12, H - .5)): m = max(1.2, float(np.min(meia(np.array([y0, (y0 + y1) / 2, y1 - .1]), np.full(3, z)))) - .1); e = float(np.mean(eixo(np.array([y0, (y0 + y1) / 2, y1]), np.full(3, z)))); a, c = e + s * m, s * 15.0; P.solid((a + c) / 2, -z, y0, abs(c - a), 4.0, y1 - y0)
    return P


def barco_xi(L):
    """The blue wooden boat that takes people into the cave: a long hull with white strakes, five rows of benches, orange waistcoats over the backs, an outboard motor. The benches stand where the ride looks for them."""
    P = Prefab(3.2, 11.4, 2.7, seed=309); b = P.b; B0 = L == 0; AZ = Mat('1d56b8', .45); AZ2 = Mat('2f74d8', .5); BC = Mat('f1efe8', .5); MD = Mat('a87c4e', .85); CV = Mat('f0641c', .8); n = (18, 9, 4)[L]; Z = 1.10
    def sec(t): y = -6.0 + 9.7 * t; w = 1.38 * min(1, math.sin(min(1, max(0., t) / .24) * math.pi / 2) ** .8) * (1 - .08 * max(0, (t - .75) / .25)); return y, max(w, .035), .75 * max(0, (.36 - t) / .36) ** 1.7
    A = [sec((i / n) ** 1.35) for i in range(n + 1)]; b.tube([(0, -5.92, .42), (0, -6.0, 1.2), (0, -6.06, 1.95), (0, -6.10, 2.42)], [.07, .075, .075, .06], AZ, 7 if B0 else 4)
    for s in (-1, 1):
        G = np.array([[(0, y + .06, .02 + e * .55), (s * w * .62, y + .04, .08 + e * .6), (s * w * .94, y, .62 + e * .9), (s * w, y, 1.16 + e), (s * w, y, 1.46 + e)] for y, w, e in A]); b.grid(G, AZ, flip=s < 0, matfn=lambda i, j: BC if j == 3 else AZ if j != 2 else AZ2)
        b.grid(np.array([[(s * w * .97, y, 1.46 + e), (s * w * .92, y, Z)] for y, w, e in A]), AZ2, flip=s > 0) if 0 else b.grid(np.array([[(s * w * .97, y, 1.46 + e), (s * w * .90, y, Z - .02)] for y, w, e in A]), AZ2, flip=s < 0) if 0 else None
        I = np.array([[(s * w * .96, y, 1.47 + e), (s * w * .88, y, Z - .02)] for y, w, e in A]); b.grid(I, AZ2, flip=s < 0); L < 2 and b.tube([(s * w * .985, y, 1.49 + e) for y, w, e in A], .05, BC, 6 if B0 else 3)
    b.grid(np.array([[(-w * .9, y, Z), (w * .9, y, Z)] for y, w, e in A]), MD); y, w, e = A[-1]; b.add([(-w * .62, y, .1), (w * .62, y, .1), (w * .94, y, .62), (w, y, 1.46), (-w, y, 1.46), (-w * .94, y, .62)], [tuple(range(6))[::-1]], AZ); b.add([(-w * .62, y, .1), (w * .62, y, .1), (w * .94, y, .62), (w, y, 1.46), (-w, y, 1.46), (-w * .94, y, .62)], [tuple(range(6))], AZ2) if B0 else None
    for i, y in enumerate((-3.85, -2.35, -.85, .65, 2.15)):
        b.box((0, y, 1.555), (2.30, .36, .06), BC, .015 if B0 else 0, 1); L < 2 and [b.box((x, y, 1.32), (.06, .30, .42), MD) for x in (-.92, 0, .92)]
        if B0: [(b.box((s * .72, y + .30, 1.80), (.40, .10, .44), CV, .04, 2, giro(-.10, 0, 0)), b.box((s * .72, y + .245, 1.80), (.05, .02, .40), Mat('f4e24a', .5), 0, 1, giro(-.10, 0, 0))) for s in (-1, 1) if (i * 3 + s) % 4]
    b.box((0, 3.95, 1.52), (.34, .40, .52), Mat('24282c', .4, .2), .06 if B0 else 0, 2); b.box((0, 3.98, .55), (.12, .18, 1.5), Mat('3a4046', .5, .4)); b.tube([(0, 3.8, 1.55), (.1, 3.1, 1.62)], .03, PRETO, 5)
    B0 and [b.revolve([(.27, 0), (.33, .06), (.27, .12), (.21, .06), (.27, 0)], CV, 14, 'x', (s * 1.36, 3.0, 1.3)) for s in (-1, 1)]; F = Face(b, (1.355, -2.9, 0), (0, 1, 0), L); P.sign(F, .2, 1.18, 3.4, 1.45, .012, 'nome'); P.solid(0, -.9, .1, 2.5, 9.2, 1.0); return P


def carranca(L):
    """A figurehead of the boats of the São Francisco, half lion and half man, all teeth: it frightens whatever lives in the river away from the boat. This one keeps watch on a jetty."""
    P = Prefab(1.4, 1.3, 2.7, seed=310); b = P.b
    def f(p):
        u = p.copy(); u[:, 0] = np.abs(u[:, 0]); x, y, z = u.T; o = S.chain(u, [(0, -.05, .0), (0, .55, -.02), (0, 1.0, -.05)], (.37, .29, .25), .1); o = S.smin(o, S.ell(u, (0, 1.42, -.05), (.34, .42, .32)), .10); o = S.smin(o, S.ell(u, (0, 1.68, .06), (.33, .24, .30)), .08)
        o = S.smin(o, S.ell(u, (0, 1.40, .20), (.29, .20, .24)), .05); o = S.smin(o, S.chain(u, [(.05, 1.72, .33), (.16, 1.80, .32), (.29, 1.76, .22)], (.035, .050, .030), .02), .03); o = S.smin(o, S.ell(u, (0, 1.56, .36), (.11, .095, .12)), .04); o = S.smin(o, S.ell(u, (.085, 1.53, .37), (.065, .055, .07)), .02); o = S.smax(o, -S.ell(u, (.062, 1.515, .435), (.028, .022, .05)), .01)
        o = S.smax(o, -S.box(S.rot(u, (0, 1.30, .42), 'x', 6), (0, 1.30, .42), (.245, .125, .26), .06), .02); o = S.smin(o, S.chain(u, [(0, 1.135, .40), (.16, 1.15, .36), (.27, 1.24, .20)], (.055, .055, .05), .03), .02); o = S.smin(o, S.chain(u, [(0, 1.455, .43), (.15, 1.45, .39), (.27, 1.40, .22)], (.045, .045, .04), .03), .02)
        o = S.smin(o, S.ell(S.rot(u, (.42, 1.68, -.04), 'y', 24), (.43, 1.68, -.04), (.17, .24, .07)), .04); o = S.smax(o, -S.ell(S.rot(u, (.45, 1.68, .03), 'y', 24), (.45, 1.67, .05), (.10, .17, .05)), .02); o = S.smax(o, -S.ell(u, (.145, 1.66, .335), (.070, .046, .045)), .012); o = S.smin(o, S.ell(u, (.145, 1.66, .30), (.060, .040, .050)), .006)
        juba = S.chain(u, [(.27, 1.55, -.14), (.31, 1.1, -.12), (.33, .65, -.10), (.31, .42, -.08)], (.09, .085, .08, .05), .05) + .012 * np.sin(y * 34 + x * 9); return S.smin(o, juba, .02)
    def dentes(p):
        u = p.copy(); u[:, 0] = np.abs(u[:, 0]); D = []
        for i in range(4): x = .035 + .068 * i; z = .435 - .9 * x * x; g = i == 3; D += [S.ell(u, (x, 1.40 - (.035 if g else 0), z), (.032, .085 if g else .052, .030)), S.ell(u, (x, 1.195 + (.030 if g else 0), z - .01), (.032, .080 if g else .050, .030))]
        return S.union(D, .004)
    lingua = lambda p: S.smin(S.ell(p, (0, 1.27, .32), (.085, .035, .17)), S.ell(p, (0, 1.235, .45), (.075, .050, .055)), .04)
    def look(V, n, k):
        x, y, z = V.T; ax = np.abs(x); st = Fe.step; g = .5 + .5 * S.noise(V * (1, .2, 1), 22, 3)
        if k == 'dente': return Fe.tint('f2efe2', (.3 * g, 'dcd4bc'))
        if k == 'lingua': return Fe.tint('c4201c', (.3 * g, '9a1614'))
        olho = st(.066, .056, np.hypot((ax - .145) / 1.35, (y - 1.66) * 1.0)) * (z > .28); pup = st(.030, .024, np.hypot(ax - .150, y - 1.655)) * (z > .28); boca = st(.02, -.01, np.maximum(ax - .235, np.abs(y - 1.30) - .115)) * (z > .10) * (z < .46); juba = st(.245, .285, ax) * (y < 1.52) * (y > .36) * (z < .02); narina = st(.05, .035, np.hypot(ax - .062, y - 1.515)) * (z > .40)
        return Fe.tint('a8683a', (.45 * g, '8a4e28'), (.35 * st(.4, .1, y), '7a4424'), (.5 * st(1.5, 1.8, y) * g, 'b87a44'), (.96 * juba, '17130f'), (.8 * st(.030, .012, np.abs(y - 1.80 + .35 * np.abs(ax - .16))) * (ax > .04) * (ax < .30) * (z > .22), '1a120c'), (.95 * boca, '5a100e'), (.97 * olho, 'f4f0e6'), (.98 * pup, '0c0c0c'), (.9 * narina, 'c42a20'), (.7 * st(.055, .040, np.minimum(np.abs(y - 1.45), np.abs(y - 1.14))) * (z > .30) * (ax < .28), '3a1c10'))
    P.cards = Es.talha('carranca', dict(corpo=(f, (-.72, -.12, -.52), (.72, 2.02, .62), .018, (9000, 2200, 420), .003), dente=(dentes, (-.32, 1.08, .20), (.32, 1.50, .52), .010, (900, 260, 60), .002), lingua=(lingua, (-.12, 1.14, .1), (.12, 1.34, .56), .010, (260, 90, 30), .002)), L, 1.12, .34, look, kind='generic', rug=.42, ao_d=.12, liso=0.)
    b.box((0, 0, .17), (.95, .85, .40), PAU, .03 if L == 0 else 0, 1); P.solid(0, 0, 0, .95, .85, 2.4); return P


def doca(L, passa=True):
    """The floating jetty of the canyon: planks on blue drums, a roof of straw over the benches, a gangway to the shore, a ladder for swimmers and lanterns. Without the gangway it is the raft in the basin."""
    P = Prefab(17, 13, 5.2, seed=311); b, rg = P.b, P.rg; B0 = L == 0; MD = [Mat(c, .88) for c in ('9a7550', '8a6844', 'a88460')]; TB = Mat('1f6fb8', .45); Z = .62
    n = (40, 14, 5)[L]; [b.box((-7. + 14. * (i + .5) / n, 0, Z - .04), (14. / n - (.03 if B0 else 0), 6., .08), MD[(i * 5) % 3], 0, 1) for i in range(n)]; [b.box((0, y, Z - .18), (14, .16, .2), PAU) for y in (-2.8, 0, 2.8)]; P.solid(0, 0, .1, 14, 6, Z - .1)
    if L < 2: [b.revolve([(0, -.5), (.29, -.5), (.29, .5), (0, .5)], TB, 10 if B0 else 6, 'x', (x, y, .16)) for x in np.arange(-6.2, 6.3, 1.55 if B0 else 3.1) for y in (-2.5, 2.5)]
    if passa: b.box((0, 5.4, Z + .10), (2.0, 5.0, .12), MD[1], 0, 1, giro(.045, 0, 0)); P.solid(0, 5.4, .1, 2.0, 5.0, Z + .02)
    for x in (-1.0, 1.0) if passa else (): L < 2 and [b.tube([(x, 3.1, Z + h), (x, 7.8, Z + h + .22)], .035, PAU2, 5 if B0 else 3) for h in (.5, 1.0)]; L < 2 and [b.tube([(x, y, Z - .1), (x, y, Z + 1.05 + (y - 3.1) * .045)], .045, PAU2, 5 if B0 else 3) for y in (3.1, 5.4, 7.7)]
    # the shelter
    for x in (-5.6, -1.4): [b.tube([(x, y, Z), (x, y, 3.1)], .085, PAU, 7 if B0 else 4) for y in (-1.6, 2.2)]; [P.solid(x, y, Z, .2, .2, 2.5) for y in (-1.6, 2.2)]
    R0, R1 = [(-6.6, -2.7, 2.75), (-.4, -2.7, 2.75), (-.4, 3.3, 2.75), (-6.6, 3.3, 2.75)], [(-4.9, .3, 4.7), (-2.1, .3, 4.7)]; Q = [(R0[0], R0[1], R1[1], R1[0]), (R0[1], R0[2], R1[1], R1[1]), (R0[2], R0[3], R1[0], R1[1]), (R0[3], R0[0], R1[0], R1[0])]; m, r = ((26, 7), (10, 4), (3, 1))[L]
    for a, c, d, e in Q:
        a, c, d, e = [np.array(q, float) for q in (a, c, d, e)]; G = np.array([[(a * (1 - u) + c * u) * (1 - v) + (e * (1 - u) + d * u) * v + np.array((0, 0, rg.uniform(-.03, .03) if B0 else 0)) for u in np.linspace(0, 1, m + 1)] for v in np.linspace(0, 1, r + 1)]); b.grid(G, PALHA[0], matfn=lambda i, j: PALHA[(i * 5 + j * 3 + (i * j) % 4) % 3], flip=True) if 0 else b.grid(G, PALHA[0], matfn=lambda i, j: PALHA[(i * 5 + j * 3 + (i * j) % 4) % 3]); b.grid(G - (0, 0, .12), PALHA[1], flip=True)
        if B0: [b.tube([a * (1 - u) + c * u + (0, 0, .02), a * (1 - u) + c * u + (rg.uniform(-.05, .05), rg.uniform(-.05, .05), -rg.uniform(.18, .34))], .03, PALHA[i % 3], 3, caps=False) for i, u in enumerate(np.linspace(0, 1, 34))]
    for y in (1.7,): b.box((-3.5, y, Z + .44), (3.8, .42, .06), MD[2]); [b.box((x, y, Z + .2), (.08, .36, .42), PAU) for x in (-5.1, -3.5, -1.9)]; P.solid(-3.5, y, Z, 3.8, .42, .48)
    for x, y in ((6.7, -2.7), (6.7, 2.7), (-6.7, -2.7), (.6, -2.7)): b.tube([(x, y, Z), (x, y, Z + 1.0)], .07, PAU2, 6 if B0 else 4); L < 2 and b.sphere((x, y, Z + 1.12), (.13, .13, .15), LAMP_, 5, 7)
    L < 2 and [b.tube([(x, 2.85, Z + h), (x2, 2.85, Z + h)], .03, PAU2, 4) for x, x2 in (((-6.7, -1.2), (1.2, 6.7)) if passa else ((-6.7, 6.7),)) for h in (.5, .95)]; B0 and [b.tube([(7.02, y, -.5), (7.02, y, Z + .8), (6.7, y, Z + .9)], .03, ACO, 5) for y in (-.35, .35)]; B0 and [b.box((7.02, 0, h), (.05, .7, .04), ACO) for h in (-.3, 0, .3)]
    F = Face(b, (1.2, 2.9, 0), (1, 0, 0), L); b.box((3.6, 2.95, 2.15), (4.4, .10, .95), Mat('1f5f8a', .6), .02 if B0 else 0, 1); [b.tube([(x, 2.98, Z), (x, 2.98, 2.6)], .06, PAU2, 5) for x in (1.8, 5.4)]; P.sign(F, .35, 1.78, 4.45, 2.52, .02, 'nome'); [P.light((x, -1.5, 2.6), 'ffd896', 9) for x in (-3.5, 4)]; P.olho((-3.5, -1.5, 1.9), (0, 0, 1.9), (4., -1.5, 1.9)); return P


# ------------------------------------------------------------------ the aquarium shaped like a turtle, and who lives in it
def _taubilha(Gs, L, sd=5):
    """Roofs of wooden shingles, row over row. Gs: (point at u along the ridge and v down the slope, rows, steps along the ridge)."""
    X, N, C, I, o = [], [], [], [], 0
    for f, l, m in Gs:
        l, m = ((l, m), (max(3, l // 2), max(3, m // 3)), (2, max(2, m // 8)))[L]; v = np.concatenate([[(j + .02) / l, (j + .98) / l] for j in range(l)]); fr = np.tile([0., 1.], l); u = np.linspace(0, 1, m + 1); G = np.array([[f(a, b) for a in u] for b in v]); du, dv = np.gradient(G, axis=1), np.gradient(np.array([[f(a, b) for a in u] for b in np.linspace(0, 1, 2 * l)]), axis=0); n = np.cross(du, dv); n /= np.linalg.norm(n, axis=2)[..., None] + 1e-9; vira = n[..., 2].mean() < 0; n = -n if vira else n
        p = G.reshape(-1, 3); r = S.noise(p, 3.1, sd).reshape(G.shape[:2]); g = .5 + .5 * S.noise(p, .7, sd + 1); q = .5 + .5 * S.noise(p * (1, 1, .3), 9., sd + 2); H = G + n * (.02 + .10 * (1 - fr)[:, None] + (.045 * r if L < 2 else 0))[..., None]; k = len(p); J = np.arange(k).reshape(2 * l, m + 1); a, b, c, d = J[:-1, :-1].ravel(), J[:-1, 1:].ravel(), J[1:, 1:].ravel(), J[1:, :-1].ravel(); F = np.r_[np.c_[a, b, c], np.c_[a, c, d]]; F = F if not vira else F[:, ::-1]
        # the sense of the faces follows the normals
        t = np.cross(H.reshape(-1, 3)[F[0, 1]] - H.reshape(-1, 3)[F[0, 0]], H.reshape(-1, 3)[F[0, 2]] - H.reshape(-1, 3)[F[0, 0]]); F = F[:, ::-1] if t @ n.reshape(-1, 3)[F[0, 0]] < 0 else F
        cor = Fe.tint('6d655b', (.7 * Fe.step(.4, .8, g), '857b6d'), (.6 * Fe.step(.55, .85, q), '514a42'), (.45 * Fe.step(.2, .5, 1 - q) * g, '9a9082'), (.55 * np.repeat(fr, m + 1), '3f3932')); X.append(H.reshape(-1, 3)); N.append(n.reshape(-1, 3)); C.append(np.c_[cor, np.where(np.repeat(fr, m + 1) > .5, .72, 1.)]); I.append(F + o); o += k
        B = (G - n * .16).reshape(-1, 3); X.append(B); N.append(-n.reshape(-1, 3)); C.append(np.c_[np.tile(np.array(hexc('4d4237')), (k, 1)), np.full(k, .6)]); I.append(F[:, ::-1] + o); o += k
        for e in ((slice(None), 0), (slice(None), -1), (-1, slice(None))): # the edges
            a, c = H[e], (G - n * .16)[e]; w = np.concatenate([a, c]); z = len(a); t = np.cross(np.gradient(a, axis=0), a - c); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9; m0 = G.reshape(-1, 3).mean(0); t = t if ((a - m0) * t).sum() > 0 else -t; E = np.array([(j, j + 1, z + j + 1) for j in range(z - 1)] + [(j, z + j + 1, z + j) for j in range(z - 1)]); y = np.cross(w[E[0, 1]] - w[E[0, 0]], w[E[0, 2]] - w[E[0, 0]]); E = E[:, ::-1] if y @ t[0] < 0 else E; X.append(w); N.append(np.concatenate([t, t])); C.append(np.c_[np.tile(np.array(hexc('5a5046')), (2 * z, 1)), np.full(2 * z, .8)]); I.append(E + o); o += 2 * z
    X, N, C, I = map(np.concatenate, (X, N, C, I)); n = len(X); return Baked(X, N, C, np.c_[np.full(n, .95), np.zeros(n), np.full(n, KIND['generic'] / 255), np.zeros(n)], I.ravel().astype(np.uint32))


def _coral(b, x, y, z, e, k, L, seed=0):
    r = np.random.default_rng(seed + int(abs(x) * 31 + abs(y) * 77 + k)); c = Mat(('e0563a', 'e8a23a', 'c85a8a', '8a5ac0', 'e8d05a', '5ab08a')[k % 6], .8)
    if k % 3 == 0: [b.tube([(x, y, z), (x + e * .25 * math.cos(a), y + e * .25 * math.sin(a), z + e * .5), (x + e * .5 * math.cos(a + .5), y + e * .5 * math.sin(a + .5), z + e * r.uniform(.8, 1.1))], [.07 * e, .055 * e, .03 * e], c, 6 if L == 0 else 3) for a in np.arange(6 if L == 0 else 4) * TAU / 6]
    elif k % 3 == 1: b.sphere((x, y, z + e * .2), (e * .5, e * .45, e * .38), c, 8 if L == 0 else 4, 12 if L == 0 else 6)
    else: [b.revolve([(.02, 0), (.07 * e, e * h * .5), (.10 * e, e * h), (.06 * e, e * h), (0, e * h * .9)], c, 8 if L == 0 else 4, 'z', (x + e * .28 * math.cos(a), y + e * .28 * math.sin(a), z)) for a, h in zip(np.arange(5) * TAU / 5, r.uniform(.5, 1.1, 5))]


def oceanario(L):
    """The aquarium of the seafront, a turtle seen from the air: an eight-sided shell of shingles with a skylight, four flippers and a head that rise to points. One walks in: a dark hall, a tank as wide as the room where a nurse shark, rays, a grouper and turtles swim, small tanks in the walls, a pool to touch starfish in."""
    P = Prefab(48, 44, 10.4, seed=312); b, rg = P.b, P.rg; B0 = L == 0; A, Z0, ZT = 10.4, .35, 4.1; PL = [Mat(c, .92) for c in ('7a6c58', '6c5f4e', '887a64')]; AZ = Mat('16324e', .85); AZ2 = Mat('0f2438', .8); PIS = Mat('232c36', .55); lado = 2 * A * math.tan(math.pi / 8)
    di = lambda a: (np.array((math.sin(a), -math.cos(a))), np.array((math.cos(a), math.sin(a))))
    # roofs
    oct_ = lambda t: 1 / math.cos((t + math.pi / 8) % (math.pi / 4) - math.pi / 8)
    def casco(u, v): t = u * TAU; r = (3.5 + 8.9 * v) * oct_(t); return np.array((r * math.sin(t), -r * math.cos(t), 8.75 - 4.75 * v - .45 * math.sin(math.pi * v)))
    G = [(casco, 12, 48)]; ASA = [(0, 18.6, 4.9, 2.9, 7.4), (.95, 21.0, 5.2, 2.0, 7.7), (-.95, 21.0, 5.2, 2.0, 7.7), (2.36, 17.6, 4.4, 2.2, 6.6), (-2.36, 17.6, 4.4, 2.2, 6.6)]
    for a, R1, wl, ze, zr in ASA:
        e, o = di(a)
        for s in (-1, 1):
            def aba(u, v, e=e, o=o, s=s, R1=R1, wl=wl, ze=ze, zr=zr): r0 = 8.2 + 2.7 * v ** .7; r1 = R1 - 2.4 * v; k = lambda r: max(0., (r - 6.4) / (R1 - 2.4 * v - 6.4)); r = r0 + (r1 - r0) * u; w = k(r); q = np.r_[e * r + o * s * (2.7 + (wl - 2.7) * w) * v, (6.0 + (zr - 6.0) * w ** 1.6) * (1 - v) + (4.15 + (ze - 4.15) * w) * v]; return q - (0, 0, .42 * math.sin(math.pi * v))
            G.append((aba, 9, 22))
    P.cards = _taubilha(G, L)
    m = 8; C = [(3.75 * oct_(k * TAU / 8 + math.pi / 8) * math.sin(k * TAU / 8 + math.pi / 8), -3.75 * oct_(k * TAU / 8 + math.pi / 8) * math.cos(k * TAU / 8 + math.pi / 8), 8.95) for k in range(m)]; b.add(C + [(x * .98, y * .98, 8.45) for x, y, z in C], [(k, m + k, m + (k + 1) % m, (k + 1) % m)[::-1] for k in range(m)], PAU); b.add(C + [(0, 0, 9.75)], [(k, (k + 1) % m, m) for k in range(m)], Mat('27406a', .12, .1)); L < 2 and [b.tube([C[k], (0, 0, 9.77)], .06, PAU, 4) for k in range(m)]
    # floor
    b.add([(A * oct_(k * TAU / 8 + math.pi / 8) * math.sin(k * TAU / 8 + math.pi / 8), -A * oct_(k * TAU / 8 + math.pi / 8) * math.cos(k * TAU / 8 + math.pi / 8), Z0) for k in range(8)], [tuple(range(8))], PIS); [P.solid(0, 0, -.3, 2 * A, lado, Z0 + .3, k * math.pi / 4) for k in range(4)]; b.box((0, -13.6, Z0 - .175), (7.2, 6.6, .35), Mat('8a8172', .9)); b.add([(-3.4, -16.6, Z0 + .004), (3.4, -16.6, Z0 + .004), (3.4, -10.2, Z0 + .004), (-3.4, -10.2, Z0 + .004)], [(0, 1, 2, 3)], Mat('5f5648', .8)); P.solid(0, -13.6, -.3, 7.2, 6.6, Z0 + .3); b.box((0, -17.25, .02), (7.6, .75, .34), CO); P.solid(0, -17.25, -.3, 7.6, .75, .49)
    # walls of the hall
    def parede(cx, cy, w, a, z0=0., z1=ZT, dentro=AZ, sol=True):
        c, s_ = math.cos(a), math.sin(a); R = np.array(((c, -s_, 0), (s_, c, 0), (0, 0, 1))); fora = np.array((s_, -c)); h = z1 - z0; b.box((cx + fora[0] * .08, cy + fora[1] * .08, (z0 + z1) / 2), (w, .16, h), PL[0], 0, 1, R); b.box((cx - fora[0] * .08, cy - fora[1] * .08, (z0 + z1) / 2), (w, .16, h), dentro, 0, 1, R)
        if B0 and w > 2: [b.box((cx + fora[0] * .18 + c * x, cy + fora[1] * .18 + s_ * x, (z0 + z1) / 2), (.25, .04, h - .05), PL[int(rg.integers(3))], 0, 1, R) for x in np.arange(-w / 2 + .15, w / 2 - .05, .30)]
        sol and P.solid(cx, cy, z0, w, .34, h, a)
    for k in range(1, 8): e, o = di(k * math.pi / 4); parede(e[0] * A, e[1] * A, lado + .1, k * math.pi / 4)
    for s in (-1, 1): parede(s * 3.25, -A, 2.15, 0); parede(s * 3.5, -13.5, 6.2, s * math.pi / 2, 0, 3.7, Mat('c9b894', .9))
    b.box((0, -A, 3.55), (4.5, .3, 1.1), AZ)
    # the front: glass between timbers, the name, an open door
    F = Face(b, (-3.6, -16.4, Z0), (1, 0, 0), L)
    for x0, x1 in ((.1, 2.2), (5.0, 7.1)): F.rect(x0, .5, x1, 3.0, GX, 0); F.rect(x0, .5, x1, 3.0, GX, -.02) if 0 else None; F.box(x0, 0, x1, .5, -.1, .1, PL[1], costas=True); P.solid((x0 + x1) / 2 - 3.6, -16.4, 0, x1 - x0, .3, 4)
    [F.box(x - .09, 0, x + .09, 3.1, -.12, .12, PAU, costas=True) for x in (.1, 2.2, 5.0, 7.1)]; F.box(0, 3.0, 7.2, 3.25, -.12, .12, PAU, costas=True); b.box((0, -16.45, 4.0), (4.3, .16, .74), Mat('1f7f9a', .6), .02 if B0 else 0, 1); P.sign(Face(b, (-2.15, -16.53, 0), (1, 0, 0), L), .12, 3.70, 4.18, 4.30, .02, 'nome')
    for a, R1, wl, ze, zr in ASA: # trusses in the points of the roofs, planks below them
        e, o = di(a); r = R1 - 2.6; q = lambda x, z, d=0.: np.r_[e * (r + d) + o * x, z]; h = 6.0 + (zr - 6.0) * ((r - 6.4) / (R1 - 6.4)) ** 1.6 - .25; w = wl - .35
        zv = lambda v: h * (1 - v) + (ze + .02) * v - .42 * math.sin(math.pi * v) - .10
        if L < 2: [b.tube([q(s * w * v, zv(v)) for v in np.linspace(1, 0, 6 if B0 else 3)], .09 if B0 else .12, PAU, 5 if B0 else 3, caps=False) for s in (-1, 1)]; [b.tube([q(*u), q(*v)], .09 if B0 else .12, PAU, 5 if B0 else 3) for u, v in (((-w, ze - .05), (w, ze - .05)), ((0, ze), (0, h - .15)), ((-w * .45, ze), (0, zv(.12))), ((w * .45, ze), (0, zv(.12))))]; [b.tube([q(x, 0), q(x, ze + .15)], .13, PAU, 7 if B0 else 4) for x in (-w, w)]
        if a: parede(*(e * (r - .5)), 2 * w - .4, a, 0, ze + .05, PL[1]); [parede(*(e * (10.6 + r) / 2 + o * s * (w - .6)), r - 11.1, a + s * math.pi / 2, 0, ze + .8, PL[1]) for s in (-1, 1)]
    # inside: the ceiling, the great tank
    for k in range(8): t0, t1 = k * TAU / 8 + math.pi / 8, (k + 1) * TAU / 8 + math.pi / 8; c = lambda t, r, z: (r * oct_(t) * math.sin(t), -r * oct_(t) * math.cos(t), z); b.add([c(t0, A, ZT), c(t1, A, ZT), c(t1, 3.4, 8.0), c(t0, 3.4, 8.0)], [(0, 1, 2, 3)], Mat('3a2f26', .9)) if 0 else b.add([c(t0, A, ZT), c(t1, A, ZT), c(t1, 3.4, 8.0), c(t0, 3.4, 8.0)], [(3, 2, 1, 0)], Mat('3a2f26', .9)); L < 2 and b.tube([c(t0, A - .2, ZT - .1), c(t0, 3.4, 7.85)], .11, PAU, 5 if B0 else 3); b.add([c(t0, 3.4, 8.0), c(t1, 3.4, 8.0), (0, 0, 8.0)], [(2, 1, 0)], Mat('bfe6f6', .5, 0, 'lamp', .8))
    yv = 3.0; T = [(-7.6, yv + .1), (-7.6, 6.2), (-4.6, 9.5), (4.6, 9.5), (7.6, 6.2), (7.6, yv + .1)]; zf, zs = 1.0, 3.95; NJ = (12, 6, 4)[L]; CR = [Mat(tuple(np.array(hexc('083e76')) * (1 - q) ** 1.3 + np.array(hexc('6ed0ee')) * q ** 1.5 + np.array(hexc('1a7cc0')) * q * (1 - q) * 1.6), .7, 0, 'lamp', .5 + .45 * q) for q in np.linspace(0, 1, NJ)]
    for j in range(NJ):
        a, c = zf + (zs - zf) * j / NJ, zf + (zs - zf) * (j + 1) / NJ
        for (x0, y0), (x1, y1) in zip(T, T[1:]): b.add([(x0, y0, a), (x1, y1, a), (x1, y1, c), (x0, y0, c)], [(0, 1, 2, 3)], CR[j]); b.add([(x0, y0, a), (x1, y1, a), (x1, y1, c), (x0, y0, c)], [(3, 2, 1, 0)], CR[j]) if 0 else None
    b.add([(x, y, zs) for x, y in T], [tuple(range(6))], Mat('8fdcf0', .4, 0, 'lamp', .55)) if 0 else b.add([(x, y, zs) for x, y in T], [tuple(range(6))[::-1]], Mat('8fdcf0', .4, 0, 'lamp', .55)); b.add([(x, y, zs) for x, y in T], [tuple(range(6))], Mat('c8f2fa', .4, 0, 'lamp', 1.)); n, k_ = ((22, 9), (10, 4), (4, 2))[L]
    def areia(u, v): y = yv + .1 + 6.3 * v; w = np.interp(y, [yv, 6.2, 9.5], [7.6, 7.6, 4.6]); return (-w + 2 * w * u, y, zf + .10 * math.sin(u * 17 + v * 5) + .08 * math.sin(v * 13 + u * 4) + .35 * v)
    Q = np.array([[areia(i / n, j / k_) for i in range(n + 1)] for j in range(k_ + 1)]); b.grid(Q, Mat('d8c494', .95, 0, 'lamp', .28))
    if L < 2:
        for i, (x, y, e) in enumerate(((-6.2, 5.2, .9), (-5.0, 7.6, 1.3), (-2.6, 8.7, 1.0), (.4, 8.9, 1.2), (3.0, 8.5, .9), (5.3, 7.4, 1.4), (6.6, 5.0, .8), (-1.2, 7.0, .6), (2.2, 6.4, .6), (-3.6, 5.4, .5), (4.2, 5.2, .5))): _coral(b, x, y, zf + .2, e, i, L)
        [b.sphere((x, y, zf + .15), (e, e * .8, e * .6), Mat(c, .95), 7 if B0 else 4, 11 if B0 else 6) for x, y, e, c in ((-6.0, 7.0, 1.2, '4a5560'), (-4.0, 8.7, 1.0, '3f4a54'), (1.8, 9.0, 1.1, '46525c'), (4.4, 8.6, 1.3, '3c4751'), (6.8, 6.2, 1.0, '4a5560'), (-.4, 8.2, .7, '55606a'))]
    b.box((0, yv, (Z0 + zf) / 2), (15.6, .34, zf - Z0), AZ2); b.box((0, yv, (zs + ZT) / 2 + .25), (15.6, .34, ZT - zs + .5), AZ2); [b.box((x, yv, (zf + zs) / 2), (.20, .36, zs - zf), AZ2) for x in (-7.6, -3.8, 0, 3.8, 7.6)]; [b.box((s * 9.05, yv, (Z0 + ZT) / 2 + .2), (2.8, .30, ZT - Z0 + .5), AZ) for s in (-1, 1)]; P.solid(0, yv, 0, 2 * A, .5, 5); L < 2 and b.tube([(-7.5, yv - .55, 1.25), (7.5, yv - .55, 1.25)], .035, ACO, 6 if B0 else 3); L < 2 and [b.tube([(x, yv - .55, Z0), (x, yv - .55, 1.25)], .03, ACO, 5 if B0 else 3) for x in np.linspace(-7.5, 7.5, 9)]
    # small tanks in the side walls
    for s in (-1, 1):
        for i, y in enumerate((-2.5, .9)):
            x0, x1 = s * 9.0, s * 10.2; b.box(((x0 + x1) / 2, y, .78), (1.2, 2.9, .86), AZ2); b.box(((x0 + x1) / 2, y, 2.95), (1.2, 2.9, .9), AZ2); [b.box(((x0 + x1) / 2, y + q * 1.35, 1.85), (1.2, .2, 1.3), AZ2) for q in (-1, 1)]; P.solid((x0 + x1) / 2, y, 0, 1.3, 2.9, 3.4); V = [(x1 - s * .1, y - 1.25, 1.2), (x1 - s * .1, y + 1.25, 1.2), (x1 - s * .1, y + 1.25, 2.5), (x1 - s * .1, y - 1.25, 2.5)]; b.add(V, [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], CR[-2 - (i + (s > 0)) % 2]); b.add([(x0, y - 1.25, 1.22), (x1, y - 1.25, 1.22), (x1, y + 1.25, 1.22), (x0, y + 1.25, 1.22)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], Mat('c8b184', .95))
            if L < 2: [_coral(b, x0 + s * (.55 + .25 * (j % 2)), y - .9 + j * .45, 1.22, .36 + .12 * ((i + j) % 3), j + i * 2 + (s > 0), L, 7) for j in range(5)]
            if B0:
                for j in range(5): fx, fy, fz = x0 + s * .35, y - .85 + j * .42, 1.75 + .16 * ((j * 7) % 4); c = Mat(('f0a020', '2f8fe0', 'f05a2a', 'e8e04a')[(i * 2 + j) % 4], .5); b.sphere((fx, fy, fz), (.022, .085, .055), c, 5, 8); b.add([(fx, fy - .07, fz), (fx, fy - .15, fz + .05), (fx, fy - .15, fz - .05)], [(0, 1, 2), (2, 1, 0)], c)
    # the pool where one may touch, a turtle that hangs from the roof, boards to read
    n = (28, 16, 8)[L]; b.revolve([(2.0, Z0), (2.0, 1.02), (1.72, 1.02), (1.72, .85)], Mat('2f7f8a', .6), n, 'z', (0, -4.4, 0)); b.revolve([(1.74, .90), (0, .90)], Mat('3f9fb4', .06), n, 'z', (0, -4.4, 0)); P.solid(0, -4.4, 0, 3.4, 3.4, 1.0)
    if B0:
        for i, (x, y) in enumerate(((-.8, -4.9), (.5, -3.7), (.9, -5.0), (-.4, -3.9))): c = Mat(('d8482a', 'e8a02a', 'c03a6a', 'e07a2a')[i], .8); [b.tube([(x, y, .93), (x + .20 * math.cos(t), y + .20 * math.sin(t), .92)], [.05, .015], c, 5) for t in np.arange(5) * TAU / 5 + i]
    for s in (-1, 1): # information boards on the slanting walls beside the door
        e, o = di(s * math.pi / 4); c = e * (A - .24); R = np.array(((math.cos(s * math.pi / 4), -math.sin(s * math.pi / 4), 0), (math.sin(s * math.pi / 4), math.cos(s * math.pi / 4), 0), (0, 0, 1)))
        for q in (-2.2, 0, 2.2): b.box((*(c + o * q), 1.95), (1.6, .06, 1.2), Mat(('1f8fb0', 'e8a23a', '2f9a6a')[int(q / 2.2) + 1], .6), 0, 1, R); B0 and [b.box((*(c - e * .04 + o * (q - .15 * (i % 2))), 2.32 - .15 * i), (1.2 - .3 * (i % 2), .02, .05), Mat('f4f1e6', .7), 0, 1, R) for i in range(6)]
    if L < 2: T_ = tartaruga(L).cards; R = np.array(((1, 0, 0), (0, .92, -.39), (0, .39, .92))); P.cards = Es.junta(P.cards, Baked(T_.pos @ R.T * 2.1 + (0, -4.4, 5.3), T_.nrm @ R.T, T_.col, T_.pbr, T_.idx)); [b.tube([(x, y, 5.45), (x * .5, y * .6 - 1.6, 7.2)], .012, ACO, 3) for x, y in ((-.5, -4.2), (.5, -4.2), (0, -5.0))]
    for x, y, z, c, r in ((0, -6.5, 3.6, 'a8d4f0', 9), (-6, -1, 3.5, '7fc4e8', 9), (6, -1, 3.5, '7fc4e8', 9), (0, 1.2, 3.2, '4fb4e8', 10), (0, -13.4, 3.2, 'ffe2b0', 8), (0, -18.4, 3.0, 'ffe2b0', 10)): P.light((x, y, z), c, r)
    P.olho((-5.5, -1.5, 1.8), (5.5, -1.5, 1.8), (0, -7.6, 1.8), (0, .6, 1.8), (0, -13.4, 1.8), (6.5, -6.5, 1.8), (-6.5, -6.5, 1.8)); P.x['entra'] = 1; return P


def _bicho(nome, f, lo, hi, v, tris, look, L, W, rug=.5, esc=1.):
    P = Prefab(*W, seed=5); P.cards = Es.talha(nome, dict(corpo=(f, lo, hi, v, tris, v * .4)), L, esc, float(os.environ.get('ALTO', 0)), look, kind='generic', rug=rug, ao_d=.2, liso=0.); return P


def tartaruga(L):
    """A loggerhead turtle that glides with its flippers spread."""
    def f(p):
        u = p.copy(); u[:, 0] = np.abs(u[:, 0]); x, y, z = u.T; c = S.smax(S.ell(u, (0, -.02, -.02), (.37, .19, .47)), -(y + .055), .06); c = c + .007 * np.exp(-((np.abs(x) - .115) / .012) ** 2) * (y > 0) + .006 * np.exp(-(((z + .02) % .165 - .0825) / .010) ** 2) * (y > 0); q = u * (1, 3.4, 1)
        a = S.chain(q, [(.25, -.10, .30), (.50, -.12, .32), (.72, -.08, .12), (.86, -.02, -.12)], (.10, .105, .075, .02), .05) * .5; r = S.chain(q, [(.18, -.14, -.36), (.34, -.16, -.52), (.42, -.14, -.66)], (.085, .085, .035), .04) * .5; h = S.smin(S.ell(u, (0, .0, .60), (.095, .085, .135)), S.cone(u, (0, -.02, .38), (0, -.01, .55), .10, .075), .05); h = S.smax(h, -S.ell(u, (.085, .025, .66), (.018, .02, .025)), .008); return S.union([c, a, r, h], .03)
    def look(V, n, k):
        x, y, z = V.T; ax = np.abs(x); st = Fe.step; g = .5 + .5 * S.noise(V, 14, 3); cas = st(.40, .36, np.hypot(x / .95, (z + .02) / 1.22)) * st(-.05, -.02, y); lin = np.maximum(np.exp(-((ax - .115) / .016) ** 2), np.exp(-(((z + .02) % .165 - .0825) / .014) ** 2)) * cas; esc = st(.60, .72, .5 + .5 * np.sin(x * 74 + z * 31) * np.sin(z * 82 - x * 22)); return Fe.tint('b98e54', (.75 * esc * (1 - cas), '5f4228'), (.95 * cas, '8c4a24'), (.6 * cas * g, 'b06a34'), (.85 * lin, 'dcb46a'), (.9 * st(-.03, -.07, y) * (1 - st(.3, .5, ax)), 'e6d6a4'), (.95 * st(.026, .016, np.hypot(ax - .085, np.hypot(y - .025, z - .66))), '0c0c0c'))
    return _bicho('tartaruga', f, (-.95, -.30, -.80), (.95, .24, .80), .016, (5200, 1300, 260), look, L, (1.9, 1.6, .5))


def tubarao(L):
    """A nurse shark: a broad blunt head with barbels, two round fins far back, a long low tail."""
    def f(p):
        u = p.copy(); u[:, 0] = np.abs(u[:, 0]); x, y, z = u.T; q = u * (1, 1.06, 1); zz = np.linspace(1.14, -1.12, 15); c = S.chain(q, [(0, .02 + .02 * max(0, -t_), t_) for t_ in zz], np.interp(zz, [-1.12, -.8, -.5, -.2, .1, .4, .7, .95, 1.14], [.045, .082, .122, .160, .188, .204, .196, .160, .105]), .16); c = S.smin(c, S.ell(u, (0, -.01, 1.10), (.175, .095, .16)), .05); fin = lambda P, k: S.chain(P * (1, k, 1) if k > 1 else P, *a)
        v = u * (3.6, 1, 1); d1 = S.chain(v, [(0, .12, -.16), (0, .30, -.30), (0, .36, -.40)], (.10, .09, .045), .05) * .4; d2 = S.chain(v, [(0, .08, -.60), (0, .21, -.70), (0, .25, -.78)], (.075, .065, .03), .04) * .4; t = S.chain(v, [(0, .06, -1.02), (0, .16, -1.32), (0, .24, -1.62), (0, .23, -1.72)], (.07, .095, .075, .03), .05) * .4; w = u * (1, 3.4, 1); pe = S.chain(w, [(.14, -.30, .62), (.36, -.34, .50), (.50, -.34, .36)], (.115, .115, .05), .05) * .4; pv = S.chain(w, [(.09, -.26, -.42), (.21, -.28, -.54)], (.075, .045), .03) * .4; ba = S.cone(u, (.045, -.075, 1.22), (.05, -.13, 1.25), .010, .005); o = S.union([c, d1, d2, t, pe, pv], .04); o = S.smax(o, -S.ell(u, (0, -.075, 1.16), (.085, .012, .05)), .01); return S.smin(o, ba, .01)
    def look(V, n, k): x, y, z = V.T; g = .5 + .5 * S.noise(V, 5, 3); st = Fe.step; return Fe.tint('8f7552', (.5 * g, '7a6244'), (.85 * st(-.02, -.14, y) * (n[:, 1] < .3), 'd9caa6'), (.95 * st(.030, .018, np.hypot(np.abs(x) - .155, np.hypot(y - .045, z - 1.02))), '0e0c0a'), (.4 * st(.10, .30, y) * g, '5f4c34'))
    return _bicho('tubarao', f, (-.62, -.32, -1.85), (.62, .46, 1.36), .020, (4600, 1200, 240), look, L, (1.2, 3.2, .8))


def arraia_se(L):
    """A southern stingray: a flat diamond that beats its edges, two eyes on top, a whip for a tail."""
    def f(p):
        u = p.copy(); u[:, 0] = np.abs(u[:, 0]); x, y, z = u.T; lo = (np.abs(x) / .66 + np.abs(z - .02 + .10 * x) / .56); d = (lo ** 1.25 - 1) * .40; esp = .085 * np.clip(1 - lo, 0, 1) ** .62 + .008; on = .10 * np.clip(x / .66, 0, 1) ** 2 * np.sin(z * 5 + 1.2); c = np.maximum(d, np.abs(y - on) - esp) * .55; h = S.ell(u, (0, .045, .26), (.13, .075, .20)); ol = S.ell(u, (.085, .105, .32), (.035, .030, .045)); t = S.chain(u, [(0, .01, -.42), (0, .015, -.95), (0, .05, -1.70)], (.035, .018, .006), .02); return S.smin(S.union([c, h], .06), S.smin(ol, t, .001), .02)
    def look(V, n, k): x, y, z = V.T; g = .5 + .5 * S.noise(V, 8, 3); st = Fe.step; return Fe.tint('6e6a56', (.5 * g, '57533f'), (.95 * st(.1, -.3, n[:, 1]), 'ece6d6'), (.95 * st(.036, .026, np.hypot(np.abs(x) - .115, np.hypot(y - .105, z - .335))), '14120e'), (.5 * st(.75, .95, np.abs(x) / .66 + np.abs(z - .02) / .56), '4a4636'))
    return _bicho('arraia', f, (-.74, -.16, -1.80), (.74, .24, .66), .016, (3800, 1000, 220), look, L, (1.5, 2.5, .4))


def mero(L):
    """A goliath grouper, as heavy as a piano, with small eyes and a mouth that could hold a football."""
    def f(p):
        u = p.copy(); u[:, 0] = np.abs(u[:, 0]); x, y, z = u.T; c = S.smin(S.ell(u, (0, .0, .16), (.235, .345, .62)), S.ell(u, (0, .0, -.35), (.13, .22, .45)), .14); c = S.smin(c, S.ell(u, (0, -.05, .62), (.185, .20, .22)), .10); c = S.smax(c, -S.ell(S.rot(u, (0, -.07, .80), 'x', -14), (0, -.07, .82), (.17, .016, .15)), .02); v = u * (4.2, 1, 1); t = S.ell(v, (0, .0, -.86), (.16, .23, .20)) * .35; d = S.chain(v, [(0, .32, .28), (0, .38, .0), (0, .34, -.32), (0, .27, -.52)], (.07, .085, .10, .06), .05) * .35; a = S.ell(v, (0, -.26, -.42), (.13, .13, .14)) * .35; w = S.rot(u, (.21, -.06, .30), 'y', -34) * (4., 1, 1); pe = S.ell(w, (.21 * 4, -.08, .16), (.14, .15, .19)) * .35; return S.union([c, t, d, a, pe], .05)
    def look(V, n, k): x, y, z = V.T; g = .5 + .5 * S.noise(V, 6, 3); st = Fe.step; p_ = st(.60, .72, .5 + .5 * np.sin(z * 58 + 2 * np.sin(y * 20)) * np.sin(y * 61 + 1.5 * np.sin(z * 17))); fa = st(.45, .9, .5 + .5 * np.sin(z * 9.5 + .8)); return Fe.tint('a08a52', (.5 * g, '7f6c3e'), (.45 * fa * st(.35, -.1, y * 0 + np.abs(y)), '5f5230'), (.8 * p_, '2c2618'), (.75 * st(-.05, -.24, y), 'cdbd8c'), (.95 * st(.034, .024, np.hypot(np.abs(x) - .165, np.hypot(y - .085, z - .62))), 'c8a83a'), (.98 * st(.020, .012, np.hypot(np.abs(x) - .175, np.hypot(y - .085, z - .62))), '0c0c0c'))
    return _bicho('mero', f, (-.42, -.46, -1.12), (.42, .52, .92), .018, (3800, 1000, 220), look, L, (.9, 2.1, 1.))


def sargento(L):
    """A sergeant major: silver and yellow with five dark bars."""
    def f(p): u = p.copy(); u[:, 0] = np.abs(u[:, 0]); v = u * (3.2, 1, 1); c = S.ell(u, (0, 0, .02), (.032, .072, .115)); t = S.smin(S.chain(v, [(0, 0, -.09), (0, .055, -.155)], (.026, .010), .02), S.chain(v, [(0, 0, -.09), (0, -.055, -.155)], (.026, .010), .02), .02) * .4; d = S.chain(v, [(0, .060, .04), (0, .085, -.03), (0, .070, -.075)], (.020, .022, .010), .02) * .4; a = S.chain(v, [(0, -.060, -.01), (0, -.075, -.055)], (.020, .012), .02) * .4; return S.union([c, t, d, a], .015)
    def look(V, n, k): x, y, z = V.T; st = Fe.step; b_ = st(.35, .75, .5 + .5 * np.cos((z - .012) * TAU / .040)) * (np.abs(z - .01) < .095); return Fe.tint('cfd8d4', (.85 * st(.0, .05, y), 'e8d23a'), (.92 * b_, '1c2226'), (.95 * st(.013, .008, np.hypot(np.abs(x) - .022, np.hypot(y - .014, z - .095))), '0a0a0a'))
    return _bicho('sargento', f, (-.06, -.11, -.19), (.06, .12, .16), .0055, (1300, 420, 90), look, L, (.2, .4, .3), rug=.3, esc=1.35)


# ------------------------------------------------------------------ boats, straw roofs, the floating bar
def _palha4(b, rg, x0, y0, x1, y1, z0, z1, ins, L, franja=True):
    """A hipped roof of straw over a rectangle, ridge along the longer side."""
    B0 = L == 0; w, d = x1 - x0, y1 - y0; xm, ym = (x0 + x1) / 2, (y0 + y1) / 2; R0 = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)]; R1 = [(x0 + ins, ym, z1), (x1 - ins, ym, z1)] if w >= d else [(xm, y0 + ins, z1), (xm, y1 - ins, z1)]; m, r = ((26, 7), (10, 4), (3, 1))[L]
    Q = [(R0[0], R0[1], R1[1], R1[0]), (R0[1], R0[2], R1[1], R1[1]), (R0[2], R0[3], R1[0], R1[1]), (R0[3], R0[0], R1[0], R1[0])] if w >= d else [(R0[1], R0[2], R1[1], R1[0]), (R0[2], R0[3], R1[1], R1[1]), (R0[3], R0[0], R1[0], R1[1]), (R0[0], R0[1], R1[0], R1[0])]
    # the poles along the ridge and the hips, which also close the seam between two slopes
    if L < 2: arco = lambda p, q, k: [np.array(p) * (1 - t) + np.array(q) * t - (0, 0, .17 + .16 * k * math.sin(math.pi * t)) for t in np.linspace(0, 1, 6 if B0 else 3)]; [b.tube(arco(R0[i], R1[int(i in ((1, 2) if w >= d else (2, 3)))], 1), .075, PAU, 6 if B0 else 4) for i in range(4)]; b.tube(arco(*R1, 0), .08, PAU, 6 if B0 else 4)
    for a, c, e, f in Q:
        a, c, e, f = [np.array(q, float) for q in (a, c, e, f)]; G = np.array([[(a * (1 - u) + c * u) * (1 - v) + (f * (1 - u) + e * u) * v + np.array((0, 0, -.16 * math.sin(math.pi * v) + (rg.uniform(-.03, .03) if B0 else 0))) for u in np.linspace(0, 1, m + 1)] for v in np.linspace(0, 1, r + 1)]); b.grid(G, PALHA[0], matfn=lambda i, j: PALHA[(i * 5 + j * 3 + (i * j) % 4) % 3]); b.grid(G - (0, 0, .13), PALHA[1], flip=True)
        if B0 and franja: k = max(8, int(np.linalg.norm(c - a) / .17)); [b.tube([a * (1 - u) + c * u + (0, 0, .02), a * (1 - u) + c * u + (rg.uniform(-.05, .05), rg.uniform(-.05, .05), -rg.uniform(.18, .34))], .03, PALHA[i % 3], 3, caps=False) for i, u in enumerate(np.linspace(0, 1, k))]


def tototo(L):
    """The tototó, the little wooden ferry of the river Sergipe that is called after the noise it makes: a painted hull, a flat roof on posts, four benches across, a chimney."""
    P = Prefab(3.2, 11, 3.6, seed=330); b = P.b; B0 = L == 0; Z = 1.10; n = (16, 8, 4)[L]; BC = Mat('f1efe6', .55); AZ = Mat('2a6fb4', .5); VR = Mat('c8302a', .5); MD = Mat('a87c4e', .85); VD = Mat('2f8a5a', .55)
    def sec(t): y = -5.6 + 9.4 * t; w = 1.38 * (1 - max(0, (.30 - t) / .30) ** 2.1 * .80) * (1 - .12 * max(0, (t - .75) / .25)); return y, w, .66 * max(0, (.34 - t) / .34) ** 1.8
    A = [sec(i / n) for i in range(n + 1)]
    for s in (-1, 1):
        b.grid(np.array([[(0, y + .05, .02 + e * .6), (s * w * .7, y + .03, .12 + e * .6), (s * w * .96, y, .66 + e), (s * w, y, 1.02 + e), (s * w, y, 1.22 + e), (s * w, y, 1.50 + e)] for y, w, e in A]), BC, flip=s < 0, matfn=lambda i, j: (Mat('5a2a22', .8), AZ, BC, VR, BC)[min(j, 4)]); b.grid(np.array([[(s * w * .95, y, 1.50 + e), (s * w * .90, y, Z - .02)] for y, w, e in A]), VD, flip=s < 0); L < 2 and b.tube([(s * w * .98, y, 1.52 + e) for y, w, e in A], .05, AZ, 5 if B0 else 3)
    b.grid(np.array([[(-w * .92, y, Z), (w * .92, y, Z)] for y, w, e in A]), MD); y, w, e = A[-1]; V = [(-w * .7, y, .12), (w * .7, y, .12), (w * .96, y, .66), (w, y, 1.5), (-w, y, 1.5), (-w * .96, y, .66)]; b.add(V, [tuple(range(6))[::-1]], AZ); b.add(V, [tuple(range(6))], VD)
    for y in (-3.85, -2.35, -.85, .65): b.box((0, y, 1.555), (2.4, .38, .06), MD, .015 if B0 else 0, 1); b.box((0, y + .24, 1.86), (2.4, .05, .26), BC, .015 if B0 else 0, 1, giro(-.12, 0, 0)); L < 2 and [b.box((x, y + .02, 1.32), (.06, .32, .42), BC) for x in (-1.0, 0, 1.0)]
    for y in (-4.5, -1.6, 1.4): [b.tube([(s * 1.26, y, 1.4), (s * 1.26, y, 3.05)], .035, BC, 6 if B0 else 3) for s in (-1, 1)]
    b.box((0, -1.55, 3.10), (2.95, 6.6, .09), BC, .03 if B0 else 0, 1); b.box((0, -1.55, 3.02), (2.8, 6.4, .06), AZ); L < 2 and [b.box((s * 1.48, -1.55, 2.98), (.03, 6.6, .22), VR) for s in (-1, 1)]; B0 and [b.add([(s * 1.50, y, 2.88), (s * 1.50, y + .24, 2.88), (s * 1.50, y + .12, 2.74)], [(0, 1, 2), (2, 1, 0)], FESTA[i % 7]) for s in (-1, 1) for i, y in enumerate(np.arange(-4.8, 1.6, .26))]
    b.box((0, 2.5, 1.42), (1.0, 1.1, .64), Mat('6a4a30', .8), .04 if B0 else 0, 1); b.tube([(.3, 2.6, 1.7), (.3, 2.6, 2.75), (.3, 2.9, 2.9)], .05, Mat('3a3634', .7, .4), 7 if B0 else 4); b.tube([(-.2, 3.8, 1.75), (-.2, 3.1, 1.95)], .03, MD, 5); B0 and [b.revolve([(.27, 0), (.33, .06), (.27, .12), (.21, .06), (.27, 0)], Mat('e8641c', .6), 14, 'x', (s * 1.36, 2.2, 1.35)) for s in (-1, 1)]
    F = Face(b, (1.40, -3.4, 0), (0, 1, 0), L); P.sign(F, .2, 1.24, 2.7, 1.49, .012, 'nome'); P.solid(0, -.9, .1, 2.6, 8.8, 1.0); P.solid(0, -1.55, 3.0, 2.9, 6.6, .15); P.olho((0, -.9, 2.2), (0, 1.6, 2.2), (0, -3.2, 2.2)); return P


def catamara(L):
    """The catamaran that goes out to the sandbank: two slim hulls, a wide deck with rows of seats under an awning, a small bridge in front."""
    P = Prefab(6.2, 14.6, 4.9, seed=331); b = P.b; B0 = L == 0; BC = Mat('f4f5f3', .35); AZ = Mat('1f6fa8', .4); CZ = Mat('b8bfc2', .7); LO = Mat('2f86b8', .8); AST = Mat('e87a2a', .7); Z = 1.10; n = (14, 7, 3)[L]
    for s in (-1, 1): # hulls
        A = [(-7.1 + 12.6 * (i / n), .62 * min(1, ((i / n) / .30) ** .7 if i else .06), .5 * max(0, (.3 - i / n) / .3) ** 1.6) for i in range(n + 1)]
        for q in (-1, 1): b.grid(np.array([[(s * 2.15, y, -.35 + e), (s * 2.15 + q * w * .7, y, -.1 + e), (s * 2.15 + q * w, y, .45 + e * .8), (s * 2.15 + q * w, y, 1.02 + e * .4)] for y, w, e in A]), BC, flip=q < 0, matfn=lambda i, j: AZ if j < 2 else BC)
        y, w, e = A[-1]; b.add([(s * 2.15 - w, y, 1.02), (s * 2.15 + w, y, 1.02), (s * 2.15 + w, y, .45), (s * 2.15 + w * .7, y, -.1), (s * 2.15, y, -.35), (s * 2.15 - w * .7, y, -.1), (s * 2.15 - w, y, .45)], [tuple(range(7))], BC)
    b.box((0, -.6, 1.02), (5.7, 11.4, .14), BC, .03 if B0 else 0, 1); b.box((0, -.6, 1.095), (5.5, 11.2, .01), CZ); P.solid(0, -.6, .2, 5.7, 11.4, .9)
    for y in (-3.85, -2.35, -.85, .65, 2.15, 3.65):
        for x in (-2.1, -.72, .72, 2.1): b.box((x, y, 1.555), (.98, .42, .07), LO, .02 if B0 else 0, 1); b.box((x, y + .25, 1.92), (.98, .06, .52), LO, .02 if B0 else 0, 1, giro(-.12, 0, 0)); L < 2 and [b.box((x + e * .38, y + .02, 1.31), (.05, .32, .44), CZ) for e in (-1, 1)]
    for x in (-2.7, 2.7): [b.tube([(x, y, 1.1), (x, y, 3.35)], .045, BC, 6 if B0 else 3) for y in (-4.6, -1.9, .8, 3.5, 4.9)]; L < 2 and [b.tube([(x, -6.0, Z + h), (x, 4.9, Z + h)], .03, CZ, 5 if B0 else 3) for h in (.45, .95)]
    G = np.array([[(x, y, 3.42 + .30 * (1 - (x / 2.95) ** 2)) for x in np.linspace(-2.95, 2.95, 9 if B0 else 5)] for y in np.linspace(-5.0, 5.2, 6 if B0 else 2)]); b.grid(G, AST, matfn=lambda i, j: AST if j % 2 else BC, flip=False); b.grid(G - (0, 0, .03), BC, flip=True)
    b.box((0, -5.35, 1.55), (1.9, .7, .9), BC, .06 if B0 else 0, 2); b.box((0, -5.62, 2.2), (1.8, .06, .5), GX, 0, 1, giro(.35, 0, 0)); b.tube([(0, -4.95, 2.05), (0, -4.80, 2.2)], .02, PRETO, 5); L < 2 and b.revolve([(.20, -.015), (.23, 0), (.20, .015), (.18, 0), (.20, -.015)], PRETO, 14 if B0 else 8, 'y', (0, -4.8, 2.2)); [b.box((s * 2.15, 5.6, .9), (.42, .5, .7), Mat('2c3034', .4, .2), .08 if B0 else 0, 2) for s in (-1, 1)]
    for s in (-1, 1): P.sign(Face(b, (s * 2.80, -4.2 if s > 0 else 2.0, 0), (0, s, 0), L), .2, .55, 6.0, .92, .012, 'nome')
    P.olho((0, -2.2, 2.7), (0, .6, 2.7), (0, 3.4, 2.7)); return P


def bar_croa(L):
    """The floating bar of the sandbank: a raft on drums with a counter under straw, stools in the water, a grill, hammocks."""
    P = Prefab(12.5, 10, 5.3, seed=332); b, rg = P.b, P.rg; B0 = L == 0; MD = [Mat(c, .88) for c in ('9a7550', '8a6844', 'a88460')]; Z = .62; n = (30, 10, 4)[L]; [b.box((-5. + 10. * (i + .5) / n, .6, Z - .04), (10. / n - (.03 if B0 else 0), 7., .08), MD[(i * 5) % 3], 0, 1) for i in range(n)]; [b.box((0, y, Z - .18), (10, .16, .2), PAU) for y in (-2.6, .6, 3.8)]; P.solid(0, .6, -.2, 10, 7, Z + .2)
    if L < 2: [b.revolve([(0, -.5), (.29, -.5), (.29, .5), (0, .5)], Mat('1f6fb8', .45), 10 if B0 else 6, 'x', (x, y, .16)) for x in np.arange(-4.4, 4.5, 1.46 if B0 else 2.9) for y in (-2.4, 3.6)]
    [b.tube([(x, y, Z), (x, y, 3.2)], .09, PAU, 7 if B0 else 4) for x in (-4.4, 4.4) for y in (-2.2, 3.4)]; [P.solid(x, y, Z, .2, .2, 2.6) for x in (-4.4, 4.4) for y in (-2.2, 3.4)]; _palha4(b, rg, -5.6, -3.4, 5.6, 4.6, 2.95, 5.1, 3.0, L)
    b.box((-.6, -1.5, Z + .52), (5.6, .7, 1.04), Mat('2f8a7a', .8), .02 if B0 else 0, 1); b.box((-.6, -1.62, Z + 1.08), (6.0, 1.1, .08), MD[2], .02 if B0 else 0, 1); P.solid(-.6, -1.55, Z, 5.8, .9, 1.1); B0 and [b.box((-3.1 + .5 * i, -1.86, Z + .52), (.40, .03, .8), FESTA[i % 7]) for i in range(11)]
    b.box((-.6, 2.9, Z + .9), (5.6, .5, 1.8), MD[1]); P.solid(-.6, 2.9, Z, 5.6, .5, 1.8); L < 2 and [b.revolve([(.04, 0), (.04, .16), (.018, .22), (.018, .30), (0, .30)], Mat(('3a7a3a', '8a5a2a', 'e8e2d0', 'c8302a', '2f6fb4')[i % 5], .15), 7 if B0 else 4, 'z', (-3.1 + .24 * i, 2.75, Z + 1.8)) for i in range(20 if B0 else 9)]; [b.box((x, 2.5, Z + .6), (1.0, .7, 1.1), Mat('f0f2f0', .3), .04 if B0 else 0, 1) for x in (3.2,)]
    if L < 2: [(b.revolve([(.20, Z + .70), (.20, Z + .76), (0, Z + .76)], MD[0], 10 if B0 else 6, 'z', (x, -2.55, 0)), b.tube([(x, -2.55, Z), (x, -2.55, Z + .72)], .04, PAU, 5)) for x in np.arange(-3.0, 2.2, 1.0)]; [b.revolve([(.08, 0), (.10, .10), (.085, .19), (0, .20)], Mat('4f9a3a', .6), 8 if B0 else 5, 'z', (x, -1.55, Z + 1.12)) for x in (-2.6, -2.3, -1.2, .6, 1.5)]
    G = np.array([[(3.9 - .55 * v * (1 - abs(u) * .2), -1.6 + 4.4 * (u + 1) / 2, Z + 1.75 - .95 * (1 - u * u) + .30 * abs(v)) for v in (-1, -.5, 0, .5, 1)] for u in np.linspace(-1, 1, 13 if B0 else 7)]); L < 2 and (b.grid(G, FESTA[2], matfn=lambda i, j: FESTA[(j * 2 + 1) % 7]), b.grid(G - (0, 0, .01), FESTA[1], flip=True))
    F = Face(b, (-3.6, -3.35, 0), (1, 0, 0), L); b.box((0, -3.30, 3.20), (7.0, .08, .72), Mat('f0a828', .7), .02 if B0 else 0, 1); P.sign(F, .3, 2.92, 6.9, 3.48, .02, 'nome'); b.box((5.4, .6, .30), (.9, 1.6, .10), MD[0], 0, 1, giro(0, .42, 0)); P.solid(5.4, .6, -.2, 1.0, 1.6, .55); P.light((0, -.4, 3.0), 'ffd896', 11); P.olho((0, -.6, 2.2), (-3.4, 1.2, 2.2), (3.4, 1.2, 2.2)); return P


# ------------------------------------------------------------------ the feast of Saint John: the fire boat, its posts, the skirts of the Parafusos
def barco_fogo(L):
    """The fire boat of Estância as it hangs from its wire: ribs of bamboo covered with coloured paper, fringes, two little masts, and the swords of gunpowder on its sides."""
    P = Prefab(1.0, 2.2, 1.2, seed=333); b = P.b; B0 = L == 0; n = (14, 8, 4)[L]; CO_ = [Mat(c, .75) for c in ('e0302a', 'f4c81c', '2a6fd0', '2f9a4a', 'f4f0e4')]; BB = Mat('c8a45a', .7); QM = Mat('2a201a', .9)
    A = [(-.92 + 1.84 * i / n, .25 * (1 - abs(2 * i / n - 1) ** 2.6), .15 * abs(2 * i / n - 1) ** 2.2) for i in range(n + 1)]
    for s in (-1, 1): b.grid(np.array([[(0, y * .9, -1.02 + e), (s * w * .72, y * .95, -.94 + e), (s * w, y, -.74 + e), (s * w * 1.04, y, -.60 + e)] for y, w, e in A]), CO_[0], flip=s < 0, matfn=lambda i, j: CO_[(0, 1, 2)[j] if j < 2 else (2 if i % 2 else 4)]); b.grid(np.array([[(s * w * 1.0, y, -.60 + e), (s * w * .6, y, -.70 + e)] for y, w, e in A]), CO_[4], flip=s < 0)
    b.grid(np.array([[(-w * .7, y, -.70 + e), (w * .7, y, -.70 + e)] for y, w, e in A]), CO_[1]); L < 2 and [b.tube([(s * w * 1.04, y, -.60 + e) for y, w, e in A], .014, BB, 4 if B0 else 3) for s in (-1, 1)]
    for y in (-.5, .5): b.tube([(0, y, -.02), (0, y, -.66)], .016, BB, 5 if B0 else 3); b.box((0, y, -.02), (.05, .10, .09), Mat('6a6e72', .5, .7))
    if L < 2:
        [b.tube([(0, s * .5, -.30), (0, s * .92, -.46)], .008, BB, 3) for s in (-1, 1)]; [b.add([(x, y - .10, -.12), (x, y + .10, -.12), (x, y, -.30)], [(0, 1, 2), (2, 1, 0)], CO_[k % 5]) for k, (x, y) in enumerate(((0, -.32), (0, -.12), (0, .08), (0, .28)))]; b.tube([(0, -.5, -.12), (0, .5, -.12)], .005, BB, 3)
        for i in range(24 if B0 else 10): y = -.86 + 1.72 * (i + .5) / (24 if B0 else 10); w = .26 * (1 - abs(y / .92) ** 2.6); e = .15 * abs(y / .92) ** 2.2; [b.add([(s * w, y - .03, -.60 + e), (s * w, y + .03, -.60 + e), (s * (w + .03), y + .02, -.72 + e), (s * (w + .03), y - .02, -.72 + e)], [(0, 1, 2, 3), (3, 2, 1, 0)], CO_[(i + (s > 0)) % 5]) for s in (-1, 1)]
    for s in (-1, 1):
        for k, (z, d) in enumerate(((-.52, 1), (-.64, -1))): b.tube([(s * .33, -.42, z), (s * .33, .42, z)], .036, BB, 7 if B0 else 4); b.tube([(s * .33, d * .42, z), (s * .33, d * .46, z)], .030, QM, 7 if B0 else 4); L < 2 and [b.tube([(s * .33, y, z - .038), (s * .33, y, z + .038)], .01, CO_[0], 3) for y in (-.25, .25)]
        L < 2 and [b.tube([(s * .33, y, -.52), (s * .20, y, -.66)], .010, BB, 3) for y in (-.3, .3)]
    return P


def poste_fogo(L):
    """The post the wire of the fire boat is stretched from: a eucalyptus trunk with rungs, stays, a crown of paper flags."""
    P = Prefab(3.0, 3.0, 6.8, seed=334); b = P.b; B0 = L == 0; b.tube([(0, 0, -.3), (0, 0, 6.3)], [.15, .11], PAU2, 10 if B0 else 5); P.solid(0, 0, 0, .3, .3, 6.2); L < 2 and [b.box((0, -.14, z), (.46, .05, .06), PAU) for z in np.arange(.6, 5.4, .42)]; b.box((0, 0, 5.72), (.34, .34, .14), Mat('6a6e72', .5, .7))
    for a in (0, TAU / 3, 2 * TAU / 3): b.tube([(0, 0, 5.4), (1.4 * math.cos(a + .5), 1.4 * math.sin(a + .5), 0)], .016, Mat('8a8478', .8), 4 if B0 else 3); P.solid(1.4 * math.cos(a + .5), 1.4 * math.sin(a + .5), 0, .12, .12, .5)
    if L < 2:
        for j, z in enumerate((6.25, 6.0)): m = 14 if B0 else 8; [b.add([(r * math.cos(t), r * math.sin(t), h) for t, r, h in ((q, .30 + .1 * j, z), (q + TAU / m * .9, .30 + .1 * j, z), (q + TAU / m * .45, .44 + .1 * j, z - .30))], [(0, 1, 2), (2, 1, 0)], FESTA[(i + j * 3) % 7]) for i, q in enumerate(np.arange(m) * TAU / m)]
    b.sphere((0, 0, 6.42), (.12, .12, .16), LAMP_, 6, 8); P.light((0, 0, 6.2), 'ffce80', 8); return P


def mastro(L, h=5.6, coroa=False):
    """A post for the strings of paper flags; the one in the middle is taller and wears a crown and a lantern."""
    P = Prefab(1.4, 1.4, h + .6, seed=345); b = P.b; B0 = L == 0; b.tube([(0, 0, -.3), (0, 0, h)], [.075, .055] if not coroa else [.12, .08], PAU2, 8 if B0 else 4); P.solid(0, 0, 0, .2, .2, h)
    for i in range(5 if B0 else 3 if L == 1 else 0): b.tube([(0, 0, .4 + i * .9), (.082 * (1.5 if coroa else 1), 0, .85 + i * .9)], .03, FESTA[i % 7], 4, caps=False) if 0 else b.revolve([(.095 if not coroa else .135, .5 + i * .9), (.095 if not coroa else .135, .75 + i * .9)], FESTA[i % 7], 8 if B0 else 5, 'z', (0, 0, 0))
    if coroa: L < 2 and [b.add([(.5 * math.cos(a), .5 * math.sin(a), h - .05), (.5 * math.cos(a + .36), .5 * math.sin(a + .36), h - .05), (.62 * math.cos(a + .18), .62 * math.sin(a + .18), h - .42)], [(0, 1, 2), (2, 1, 0)], FESTA[i % 7]) for i, a in enumerate(np.arange(16) * TAU / 16)]; b.revolve([(.5, h - .03), (.5, h), (.05, h + .12), (0, h + .12)], FESTA[0], 14 if B0 else 7, 'z', (0, 0, 0)); b.sphere((0, 0, h + .34), (.17, .17, .22), LAMP_, 6, 9); P.light((0, 0, h - .5), 'ffd08a', 13)
    return P


def paraf_ve(L):
    """The dress of the Parafusos of Lagarto: five white petticoats one over the other, from the neck to the feet, with ruffles and lace, that open like a screw when the men spin."""
    P = Prefab(1.5, 1.5, 1.55, seed=335); rg = P.rg; m, k = ((84, 7), (34, 4), (14, 3))[L]; X, N, C, I, o = [], [], [], [], 0
    for j, (z0, z1, r0, r1, nb) in enumerate(((1.50, 1.13, .085, .37, 15), (1.22, .86, .22, .45, 17), (.94, .58, .30, .53, 19), (.66, .30, .36, .60, 21), (.38, .04, .42, .67, 23))):
        f = rg.uniform(0, TAU); t = np.linspace(0, 1, k + 1); a = np.linspace(0, TAU, m + 1); T, A = np.meshgrid(t, a, indexing='ij'); om = (.030 + .006 * j) * T ** 1.4; on = np.sin(nb * A + f + 1.1 * np.sin(3 * A + j)); perf = np.sin(T * math.pi / 2) ** .8 if j == 0 else T ** .72; R = r0 + (r1 - r0) * perf + om * on; Z = z0 + (z1 - z0) * T + .012 * T * np.cos(nb * A + f); G = np.stack([R * np.cos(A), R * np.sin(A), Z], -1); dt, da = np.gradient(G, axis=0), np.gradient(G, axis=1); da[:, 0] = da[:, -1] = (G[:, 1] - G[:, -2]) / 2; n = np.cross(da, -dt); n /= np.linalg.norm(n, axis=2)[..., None] + 1e-9; n = np.where((n[..., 0] * np.cos(A) + n[..., 1] * np.sin(A))[..., None] < 0, -n, n)
        ao = np.clip(.62 + .22 * on * T ** .5 + .22 * T, .4, 1); lace = Fe.step(.86, .90, T) * .10 + Fe.step(.70, .72, T) * Fe.step(.78, .76, T) * .16; c = np.array(hexc('f6f3ec'))[None, None] * (1 - lace)[..., None]; q = len(G.reshape(-1, 3)); J = np.arange(q).reshape(k + 1, m + 1); u, v, w, y = J[:-1, :-1].ravel(), J[:-1, 1:].ravel(), J[1:, 1:].ravel(), J[1:, :-1].ravel(); F = np.r_[np.c_[u, w, v], np.c_[u, y, w]]
        for lado in (1, -1): X.append(G.reshape(-1, 3) - (n * .004 if lado < 0 else 0 * n).reshape(-1, 3)); N.append(n.reshape(-1, 3) * lado); C.append(np.c_[c.reshape(-1, 3) * (1 if lado > 0 else .8), ao.ravel() * (1 if lado > 0 else .55)]); I.append((F if lado > 0 else F[:, ::-1]) + o); o += q
            
    X, N, C, I = map(np.concatenate, (X, N, C, I)); t = np.cross(X[I[:, 1]] - X[I[:, 0]], X[I[:, 2]] - X[I[:, 0]]); vira = (t * N[I[:, 0]]).sum(1) < 0; I[vira] = I[vira][:, ::-1]; n = len(X); P.cards = Baked(X, N, C, np.c_[np.full(n, .88), np.zeros(n), np.full(n, KIND['generic'] / 255), np.zeros(n)], I.ravel().astype(np.uint32)); return P


def paraf_ch(L):
    """Their hat: a white cone with a red ribbon."""
    P = Prefab(.42, .42, .55, seed=336); b = P.b; n = (22, 12, 7)[L]; b.revolve([(.185, -.050), (.190, -.040), (.128, -.018), (.122, .06), (.075, .26), (.022, .455), (0, .47)], Mat('f4f1e8', .85), n, 'z'); b.revolve([(.183, -.054), (.12, -.03), (.10, .02)][::-1], Mat('d8d3c6', .9), n, 'z'); b.revolve([(.1285, -.016), (.1255, .052)], Mat('c8242c', .6), n, 'z')
    L < 2 and [b.add([(x - .016, .126, .02), (x + .016, .126, .02), (x + .020 + .02 * s, .155, -.26), (x - .012 + .02 * s, .155, -.26)], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat('c8242c', .6)) for x, s in ((-.02, -1), (.02, 1))]; return P


# ------------------------------------------------------------------ the bar of the crab, letters, lamps, boards, a museum
def _carangueijinho(b, x, y, z, e, L, cor='c8382a', a=0.):
    c, s = math.cos(a), math.sin(a); M = Mat(cor, .45); q = lambda u, v, w: (x + e * (u * c - v * s), y + e * (u * s + v * c), z + e * w); b.sphere(q(0, 0, .28), (e * .42, e * .34, e * .22), M, 5 if L == 0 else 3, 8 if L == 0 else 5)
    if L < 2:
        for l in (-1, 1): [b.tube([q(l * .3, v, .25), q(l * .75, v * 1.5, .42), q(l * 1.0, v * 1.9, .02)], [e * .06, e * .05, e * .02], M, 4 if L == 0 else 3) for v in ((-.22, -.07, .08, .22) if L == 0 else (-.15, .15))]; b.tube([q(l * .3, -.25, .28), q(l * .55, -.62, .30), q(l * .32, -.86, .26)], [e * .08, e * .14, e * .05], M, 5 if L == 0 else 3)
    if L == 0: [b.sphere(q(l * .12, -.34, .46), (e * .05, e * .05, e * .06), PRETO, 4, 6) for l in (-1, 1)]


def bar_caranguejo(L):
    """A bar of the crab walk: straw over tables of planks where crabs are beaten open with little hammers, a counter with a pot that never cools, and on the roof a crab of red light."""
    P = Prefab(19, 14, 8.0, seed=337); b, rg = P.b, P.rg; B0 = L == 0; MD = [Mat(c, .85) for c in ('9a7550', '8a6844', 'a88460')]; NE = Mat('ff3a24', .4, 0, 'lamp', 1.); b.box((0, 0, .04), (18, 13, .24), Mat('b89a78', .9)); P.solid(0, 0, -.3, 18, 13, .46); z = .16
    [b.tube([(x, y, z), (x, y, 3.5)], .13, PAU, 8 if B0 else 4) for x in (-8.2, -2.8, 2.8, 8.2) for y in (-5.6, 5.4)]; [P.solid(x, y, 0, .3, .3, 3.4) for x in (-8.2, -2.8, 2.8, 8.2) for y in (-5.6, 5.4)]; _palha4(b, rg, -9.4, -6.9, 9.4, 6.7, 3.2, 6.2, 5.0, L)
    b.box((0, 5.0, 1.6), (12, .24, 2.9), Mat('e8c46a', .85)); P.solid(0, 5.0, 0, 12, .3, 3.2); b.box((0, 3.3, z + .54), (9.0, .7, 1.08), Mat('b8432f', .8), .02 if B0 else 0, 1); b.box((0, 3.2, z + 1.12), (9.4, 1.0, .08), MD[2], .02 if B0 else 0, 1); P.solid(0, 3.25, 0, 9.2, .9, 1.28)
    # the pot, the menu, bottles
    b.revolve([(.34, 0), (.40, .05), (.40, .44), (.43, .46), (.40, .48), (.36, .46), (.36, .40), (0, .40)], Mat('9aa0a4', .3, .8), (18, 10, 6)[L], 'z', (3.2, 3.2, z + 1.16)); [_carangueijinho(b, 3.2 + dx, 3.2 + dy, z + 1.52, .22, L, 'd84a24', a) for dx, dy, a in ((-.12, .05, .3), (.13, -.08, 2.0), (.02, .16, 4.))] if L < 2 else None; b.box((-3.4, 4.84, 2.3), (3.4, .08, 1.5), Mat('24332c', .9)); B0 and [b.box((-3.5 - .2 * (i % 2), 4.79, 2.85 - .2 * i), (2.4 - .5 * (i % 3), .01, .045), Mat('e8e4d4', .9)) for i in range(6)]
    L < 2 and [b.revolve([(.04, 0), (.04, .16), (.018, .22), (.018, .30), (0, .30)], Mat(('3a7a3a', '8a5a2a', 'e8e2d0', 'c8302a')[i % 4], .15), 7 if B0 else 4, 'z', (.2 + .22 * i, 4.72, 1.95)) for i in range(16 if B0 else 7)]; b.box((1.9, 4.75, 1.92), (3.8, .3, .05), MD[0])
    # tables with the board, the hammers and the crabs
    for i, (x, y) in enumerate(((-6.4, -3.6), (-2.2, -3.6), (2.2, -3.6), (6.4, -3.6), (-6.4, .2), (-2.2, .2), (2.2, .2), (6.4, .2))):
        b.box((x, y, z + .74), (1.7, .95, .06), MD[i % 3], .015 if B0 else 0, 1); [b.box((x + a * .7, y, z + .36), (.09, .7, .72), PAU) for a in (-1, 1)]; P.solid(x, y, 0, 1.7, .95, .95); [b.box((x, y + a * .92, z + .44), (1.7, .30, .05), MD[(i + 1) % 3]) for a in (-1, 1)]; L < 2 and [b.box((x + a * .7, y + e * .92, z + .21), (.07, .26, .42), PAU) for a in (-1, 1) for e in (-1, 1)]; [P.solid(x, y + a * .92, 0, 1.7, .3, .62) for a in (-1, 1)]
        if L < 2:
            [(b.box((x + a, y, z + .785), (.42, .34, .03), MD[2]), _carangueijinho(b, x + a, y, z + .80, .15, L, 'd2452a', a * 3 + i)) for a in (-.42, .42)]
            if B0: [(b.tube([(x + a + .26, y - .24 * e, z + .80), (x + a + .26, y - .02 * e, z + .80)], .012, MD[0], 5), b.tube([(x + a + .22, y - .02 * e, z + .80), (x + a + .30, y - .02 * e, z + .80)], .024, MD[1], 6)) for a, e in ((-.42, 1), (.42, -1))]; b.revolve([(.035, 0), (.035, .17), (.014, .24), (.014, .29), (0, .29)], Mat('6a3a1a', .12), 8, 'z', (x, y + .2, z + .77)); b.revolve([(.030, 0), (.034, .11), (.030, .11), (.027, .01), (0, .01)], Mat('d8e2e2', .1), 8, 'z', (x + .12, y - .22, z + .77))
    # the crab of light
    q = lambda u, v: (u, -7.05, 4.9 + v); L < 2 and b.box((0, -6.9, 4.75), (5.4, .08, 2.6), Mat('1c1a1e', .8)) if 0 else None; T = lambda pts, r=.05: b.tube([q(*p_) for p_ in pts], r, NE, 6 if B0 else 3, caps=True); T([(.95 * math.cos(t), .52 * math.sin(t)) for t in np.linspace(0, TAU, 19 if B0 else 9)])
    for l in (-1, 1):
        [T([(l * .85, -.1 - .16 * i), (l * (1.45 + .1 * i), .18 - .24 * i), (l * (1.75 + .02 * i), -.45 - .18 * i)]) for i in range(3)]; T([(l * .8, .28), (l * 1.45, .62), (l * 1.50, 1.02)]); T([(l * 1.50, 1.02), (l * 1.22, 1.22), (l * 1.10, 1.55), (l * 1.24, 1.90)]); T([(l * 1.50, 1.02), (l * 1.78, 1.24), (l * 1.80, 1.58), (l * 1.52, 1.86)]); T([(l * .3, .5), (l * .34, .86)], .04)
    [b.tube([(x, -6.7, 3.5), (x, -7.0, 4.6)], .05, PAU, 5) for x in (-.7, .7)]; b.box((0, -6.98, 3.42), (8.6, .10, .8), Mat('b8301f', .7), .02 if B0 else 0, 1); P.sign(Face(b, (-4.3, -7.03, 0), (1, 0, 0), L), .3, 3.10, 8.3, 3.74, .02, 'nome'); P.light((0, -7.6, 4.8), 'ff5a3a', 10); [P.light((x, y, 3.0), 'ffd9a0', 8) for x in (-5, 5) for y in (-3, 1.5)]; P.olho((-4.3, -1.7, 1.8), (4.3, -1.7, 1.8), (0, 2.2, 1.8), (-6.6, 1.4, 1.8), (6.6, 1.4, 1.8)); P.x['entra'] = 1; return P


def letreiro(L):
    """The name everybody is photographed with, a colour to a letter, with a cashew and a small crab."""
    from mercado import relevo
    P = Prefab(17.4, 2.2, 2.9, seed=338); b = P.b; T_ = 'CAJUAÇU'; b.box((0, .1, .14), (17.0, 1.6, .5), CAL, .04 if L == 0 else 0, 1); P.solid(0, .1, -.1, 17.0, 1.6, .5); F = Face(b, (0, -.30, 0), (1, 0, 0), L); x = -8.05
    for i, c in enumerate(T_): w = 2.12; relevo(b, c, 'bungee', F, x + w / 2, 1.38, 2.0, FESTA[(0, 5, 1, 3, 2, 4, 6)[i]], BR, 0, .5 if L < 2 else .001, w * .96, res=(3, 1, 0)[L]); P.solid(x + w / 2, -.05, .3, w * .9, .5, 2.1); x += w + .15
    _carangueijinho(b, -6.4, -.35, .40, .34, L, 'd2452a', .4); b.sphere((7.9, -.3, .74), (.24, .20, .34), Mat('e0402a', .45), 7 if L == 0 else 4, 10 if L == 0 else 6); b.tube([(7.9, -.3, 1.06), (8.02, -.3, 1.2), (7.94, -.3, 1.30)], [.07, .10, .05], Mat('6a5236', .7), 6); P.light((0, -2.6, .5), 'fff4d8', 18); return P


def lampiao(L):
    """The lamp of the square of the friars: a white post with a crossbar and a lantern at either end."""
    P = Prefab(2.4, .6, 4.9, seed=339); b = P.b; B0 = L == 0; FE = Mat('d8d4c8', .7); CB = Mat('6f655a', .7); b.tube([(0, 0, -.1), (0, 0, 4.2)], [.075, .05], FE, 9 if B0 else 5); b.box((0, 0, .14), (.24, .24, .28), FE, .02 if B0 else 0, 1); b.tube([(-.98, 0, 4.1), (.98, 0, 4.1)], .035, FE, 7 if B0 else 4); P.solid(0, 0, 0, .2, .2, 4.2)
    for s in (-1, 1):
        x = s * .92; L < 2 and b.tube([(s * .45, 0, 4.1), (x, 0, 3.92)], .02, FE, 4); V = [(x + a * r, c * r, z) for z, r in ((3.98, .115), (4.62, .265)) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; b.add(V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], Mat('fff2d4', .3, 0, 'lamp')); b.add(V[4:] + [(x, 0, 4.80)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], CB); b.add(V[:4], [(3, 2, 1, 0)], CB)
        if L < 2: [b.tube([V[k], V[k + 4]], .018, CB, 4 if B0 else 3) for k in range(4)]; [b.tube([V[4 + k], V[4 + (k + 1) % 4]], .022, CB, 4 if B0 else 3) for k in range(4)]
        P.light((x, 0, 4.3), 'ffdca0', 9)
    return P


def placa(L):
    """A board on two trunks with a cashew at each end."""
    P = Prefab(8.6, 1.6, 4.2, seed=340); b = P.b; e = .06 if L == 0 else 0; [b.tube([(x, 0, -.3), (x + .05, 0, 1.8), (x, 0, 3.7)], .17, PAU, 8 if L == 0 else 4) for x in (-3.6, 3.6)]; b.box((0, 0, 2.35), (7.0, .22, 1.9), Mat('1f7fa8', .7), e, 1); P.sign(Face(b, (-3.5, -.11, 0), (1, 0, 0), L), .15, 1.52, 6.85, 3.18, .02, 'nome')
    for x in (-3.6, 3.6): b.sphere((x, -.03, 3.98), (.21, .19, .30), Mat(('e0402a', 'f0b02a')[x > 0], .45), 7 if L == 0 else 4, 10 if L == 0 else 6); L < 2 and b.tube([(x, -.03, 4.24), (x + .10, -.03, 4.36), (x + .03, -.03, 4.44)], [.06, .09, .04], Mat('6a5236', .7), 6 if L == 0 else 3)
    P.solid(0, 0, 0, 7.6, .5, 3.6); return P


def led(L):
    """Blue light under the parapet of the bridge."""
    P = Prefab(2.6, .4, .4, seed=341); P.b.box((0, 0, .1), (2.4, .10, .16), Mat('3a6cff', .4, 0, 'lamp', 1.)); P.light((0, -.4, -.2), '3a6cff', 10); return P


def laje(L):
    """Paving of the square of the friars: big worn slabs laid in rows, grass in some of the joints. Pieces fit side by side."""
    P = Prefab(24, 18.4, .1, seed=344); b, rg = P.b, np.random.default_rng(344); CP = [Mat(c, .92, 0, 'generic', .3) for c in ('b8ad9a', 'a89e8e', 'c4b9a6', 'aea28f', '978f80', 'c9bca2')]; JU = Mat('5f5a48', .97); b.add([(-12, -9.2, .0), (12, -9.2, .0), (12, 9.2, .0), (-12, 9.2, .0)], [(0, 1, 2, 3)], JU); nf = 23
    if L == 2: b.add([(-12, -9.2, .03), (12, -9.2, .03), (12, 9.2, .03), (-12, 9.2, .03)], [(0, 1, 2, 3)], CP[0]); return P
    for j in range(nf):
        y0, y1 = -9.2 + 18.4 * j / nf, -9.2 + 18.4 * (j + 1) / nf; x = -12.; h0 = rg.uniform(0, .8)
        while x < 12 - 1e-6:
            w = rg.uniform(.9, 1.9) if x > -12 else 1.0 + h0; x1 = x + w if 12 - x - w > .7 else 12.; g = .022 if L == 0 else .03; z = .026 + rg.uniform(0, .016); m = CP[int(rg.integers(6))]; V = [(x + g, y0 + g, z), (x1 - g, y0 + g, z), (x1 - g, y1 - g, z), (x + g, y1 - g, z)]; b.add(V, [(0, 1, 2, 3)], m)
            if L == 0: b.add(V + [(v[0], v[1], 0) for v in V], [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], m)
            x = x1
    return P


def cruz_angico(L):
    """The cross in the ravine of Angico: a plain wooden cross on a heap of stones, a plaque with a date, flowers that somebody keeps bringing."""
    P = Prefab(3.4, 3.0, 2.8, seed=342); b, rg = P.b, P.rg; B0 = L == 0; b.box((0, .2, 1.35), (.15, .13, 2.5), PAU, .015 if B0 else 0, 1, giro(0, .02, 0)); b.box((0, .19, 2.02), (1.15, .12, .14), PAU, .015 if B0 else 0, 1, giro(0, .03, 0)); PD = [Mat(c, .95, 0, 'rocha') for c in ('8a6a58', '9a7a64', '75594a')]
    for i in range((26, 12, 5)[L]): a, d = rg.uniform(0, TAU), rg.uniform(0, 1.15); e = rg.uniform(.16, .34); b.sphere((d * math.cos(a), .2 + d * math.sin(a) * .8, .10 + .32 * (1 - d / 1.15)), (e, e * .85, e * .62), PD[i % 3], 4 if L else 5, 7 if L else 9)
    b.box((.0, -.95, .34), (1.5, .16, .80), CO, .03 if B0 else 0, 1, giro(-.22, 0, 0)); b.box((0, -1.045, .36), (1.3, .02, .62), Mat('2f2a26', .4, .5), 0, 1, giro(-.22, 0, 0)); P.sign(Face(b, (-.62, -1.07, 0), (1, 0, 0), L), .04, .14, 1.20, .58, .02, 'nome'); L < 2 and [b.sphere((x, -.55 + .1 * (i % 2), .36), (.055, .055, .055), Mat(c, .8), 4, 6) for i, (x, c) in enumerate(((-.5, 'e8c02a'), (-.36, 'd8402a'), (-.24, 'f0ece0'), (.3, 'e85a8a'), (.44, 'e8c02a'), (.56, 'f0ece0')))]; P.solid(0, 0, 0, 2.2, 2.0, 1.); return P


def museu(L):
    """The palace that is now a museum of the people of Sergipe: a rusticated ground floor with tall windows, a floor of pilasters above it, arched windows with balustrades at the corners and in the middle, and a parapet crowded with figures. White light climbs its pilasters by night and the arches glow orange."""
    W, D = 31., 25.; P = Prefab(W + 3, D + 5, 17, seed=343); b, rg = P.b, P.rg; B0 = L == 0; CR = Mat('d9d4c6', .85); CR2 = Mat('c9c3b2', .88); ST = Mat('f1eee4', .8, 0, 'holofote', 1.); STN = Mat('efece2', .8); DK = Mat('2a2624', .6); LJ = Mat('ffa030', .4, 0, 'lamp', .10); z0 = 1.5; H1, H2 = 5.2, 10.9
    b.box((0, 0, .6), (W + .5, D + .5, 1.9), CR2, .04 if B0 else 0, 1); P.solid(0, 0, 0, W + .4, D + .4, 13)
    for k in range(6): b.box((0, -D / 2 - .5 - .34 * k, (1.5 - .25 * k) / 2 - .1), (7.4, .36, 1.5 - .25 * k + .2), CO); P.solid(0, -D / 2 - .5 - .34 * k, -.2, 7.4, .36, 1.5 - .25 * k + .2)
    for k, F in enumerate(arch.faces(b, W, D, 0, 0, z0)):
        w = F.L; nl = 9 if k % 2 == 0 else 7; u = (w - .9) / nl; X = [.45 + u * (i + .5) for i in range(nl)]; pav = {0, nl - 1, nl // 2} | ({nl // 2 - 1, nl // 2 + 1}); J = [(x - .72, .25 if not (k == 0 and i == nl // 2) else 0, x + .72, 4.1, 0.) for i, x in enumerate(X)] + [((x - .82, H1 + 1.0, x + .82, H1 + 4.6, .82) if i in pav else (x - .70, H1 + 1.0, x + .70, H1 + 4.2, 0.)) for i, x in enumerate(X)]
        F.wall(0, 0, w, H2, J, CR, L, .26, STN)
        for i, (x0, a0, x1, a1, ar) in enumerate(J):
            q = i % nl; em = i >= nl; F.glaze(x0, a0, x1, a1, rg, L, .22, 2, 3, Mat('5a4634', .7) if not (em and q in pav) else Mat('b86a20', .6), .09, ar, bar=.05, ty='casa')
            if L == 2: continue
            F.box(x0 - .18, a1 - ar, x1 + .18, a1 - ar + .16, 0, .12, STN) if ar <= 0 else b.tube([F.p((x0 + x1) / 2 + (ar + .10) * math.cos(t), a1 - ar + (ar + .10) * math.sin(t), .05) for t in np.linspace(0, math.pi, 13 if B0 else 7)], .11, STN, 6 if B0 else 3, caps=False)
            if em and q in pav: F.box(x0 - .1, a0 - .06, x1 + .1, a0 + .06, 0, .34, STN); F.box(x0 - .1, a0 + .82, x1 + .1, a0 + .95, .20, .34, STN, costas=True); [F.box(x, a0 + .06, x + .09, a0 + .82, .23, .31, STN, costas=True) for x in np.arange(x0 - .05, x1, .20 if B0 else .5)]
            if em and q not in pav and B0: F.box(x0 - .25, a1 + .16, x1 + .25, a1 + .32, 0, .22, STN)
            if not em and B0: F.box(x0 - .12, a0 - .14, x1 + .12, a0, 0, .14, STN)
        for i in range(nl + 1): # pilasters, blocks on the ground floor
            x = min(max(.45 + u * i - .32, 0), w - .64); larg = .64
            if L < 2: [F.box(x, z, x + larg, z + .40, 0, .16, ST) for z in np.arange(.1, H1 - .5, .47)]
            else: F.box(x, 0, x + larg, H1 - .4, 0, .14, ST)
            F.box(x + .04, H1 + .75, x + larg - .04, H2 - .75, 0, .13, ST); L < 2 and (F.box(x - .05, H2 - .95, x + larg + .05, H2 - .62, 0, .21, STN), F.box(x - .04, H1 + .55, x + larg + .04, H1 + .85, 0, .19, STN))
        for z, e in ((H1 - .1, 1.), (H2 - .5, 1.5)): F.mould(-.02, w + .02, z, [(0, 0), (.14 * e, .06), (.20 * e, .22), (.34 * e, .30), (.34 * e, .42), (0, .5)], STN)
        F.box(0, H2 - .02, w, H2 + .30, -.3, .06, STN, costas=True); F.box(0, H2 + 1.02, w, H2 + 1.20, -.3, .10, STN, costas=True); L < 2 and [F.box(x, H2 + .30, x + .13, H2 + 1.02, -.20, -.02, STN, costas=True) for x in np.arange(.3, w - .2, .32 if B0 else .9)]
        for i in range(nl + 1): # figures and urns on the parapet
            x = min(max(.45 + u * i, .35), w - .35); F.box(x - .30, H2 + .28, x + .30, H2 + 1.36, -.36, .12, STN, costas=True); o = F.p(x, H2 + 1.36, -.12)
            if L < 2 and i in (nl // 2 - 1, nl // 2, nl // 2 + 1, nl // 2 + 2): b.revolve([(.24, 0), (.20, .30), (.15, .62), (.19, .92), (.23, 1.10), (.09, 1.24), (.07, 1.30)], STN, 8 if B0 else 5, 'z', tuple(o)); b.sphere((o[0], o[1], o[2] + 1.42), (.12, .12, .15), STN, 5, 7); b.tube([(o[0], o[1], o[2] + 1.05), tuple(o + F.u * (.34 if i % 2 else -.34) + np.array((0, 0, 1.25)))], .055, STN, 5 if B0 else 3)
            elif L < 2: b.revolve([(.10, 0), (.08, .10), (.24, .30), (.26, .46), (.12, .62), (.05, .74), (0, .80)], STN, 9 if B0 else 5, 'z', tuple(o))
        c = w / 2; V = [(c - 3.3, H2 + 1.2), (c + 3.3, H2 + 1.2), (c + 3.3, H2 + 1.7)] + [(c + 2.5 * math.cos(t), H2 + 1.75 + 1.25 * math.sin(t)) for t in np.linspace(0, math.pi, (15, 9, 5)[L])] + [(c - 3.3, H2 + 1.7)]; _ped(F, V, STN, -.35, .04); L < 2 and b.tube([F.p(c + 2.45 * math.cos(t), H2 + 1.75 + 1.22 * math.sin(t), .07) for t in np.linspace(0, math.pi, 13 if B0 else 7)], .08, ST, 5 if B0 else 3); L < 2 and b.poly([F.p(c + .62 * math.cos(t), H2 + 2.05 + .62 * math.sin(t), .07) for t in np.arange(14) * TAU / 14], CR2)
        for x in (1.95, w - 1.95): _ped(F, [(x - 1.7, H2 + 1.2), (x + 1.7, H2 + 1.2), (x + 1.7, H2 + 1.7)] + [(x + 1.2 * math.cos(t), H2 + 1.7 + .8 * math.sin(t)) for t in np.linspace(0, math.pi, (9, 6, 4)[L])] + [(x - 1.7, H2 + 1.7)], STN, -.35, .04)
        if k == 0: P.sign(F, c - 2.7, 4.42, c + 2.7, 4.92, .16, 'nome')
    zt = z0 + H2; b.box((0, 0, zt + .05), (W - .6, D - .6, .3), CO2); b.add([(-W / 2 + 1, -D / 2 + 1, zt + .2), (W / 2 - 1, -D / 2 + 1, zt + .2), (W / 2 - 1, D / 2 - 1, zt + .2), (-W / 2 + 1, D / 2 - 1, zt + .2), (-W / 2 + 9, 0, zt + 2.2), (W / 2 - 9, 0, zt + 2.2)], [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], Mat('a05a3c', .92)); [b.tube([(x, -D / 2 + .6, zt + 2.6), (x, -D / 2 + .6, zt + 7.0)], .045, ACO, 5) for x in (0,)]
    for x, y, c in ((-10, -D / 2 - 2.4, 'fff4e0'), (10, -D / 2 - 2.4, 'fff4e0'), (W / 2 + 2.4, -6, '50ff90'), (W / 2 + 2.4, 6, 'fff4e0'), (-W / 2 - 2.4, 0, 'fff4e0')): P.light((x, y, 1.4), c, 12)
    return P


REG = dict(carang_se=caranguejo, arcos_se=arcos, farol_se=farol, cated_se=catedral, conv_se=convento, cruz_se=cruzeiro, stant_se=santoantonio, pare_xa=lambda L: paredao(L, 0), pare_xb=lambda L: paredao(L, 1), pare_xc=lambda L: paredao(L, 2), grut_xi=gruta, barc_xi=barco_xi, carr_sf=carranca, doca_xi=doca, doca_xj=lambda L: doca(L, False), laje_se=laje, ocea_se=oceanario, tart_se=tartaruga, tuba_se=tubarao, arra_se=arraia_se, mero_se=mero, sarg_se=sargento, totot_se=tototo, cata_se=catamara, barcr_se=bar_croa, barco_fg=barco_fogo, poste_fg=poste_fogo, mast_fa=mastro, mast_fb=lambda L: mastro(L, 6.6, True), paraf_ve=paraf_ve, paraf_ch=paraf_ch, barca_se=bar_caranguejo, letr_se=letreiro, lamp_se=lampiao, placa_se=placa, led_se=led, cruz_an=cruz_angico, museu_se=museu)
if __name__ == '__main__': arch.run(REG)
