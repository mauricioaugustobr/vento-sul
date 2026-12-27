"""Arrecifes: a rooster as tall as a building, giant puppets that dance, narrow houses with curved gables, a prison turned into a house of crafts, a tower of baked clay on the reef, an iron crab, streets hung with small umbrellas and a church on top of its hill."""
from comum import *
from mathutils import Matrix
import arch, ouroalto as Oa, feira as Fe, jua
from ouroalto import moldura, rodape, hip_roof
from neblina import interior, MAD, MAD2
from boto import coluna_c
from pantanal import mesa_p, pinha
from lencois import azul, giro, telha, TINTA, PRETO, PANO, VID, placa_d
from guanabela import arcada, FEST, OURO, CR, CO, CO2, ACO

TAU = 2 * math.pi; BR = Mat('f4f1e8', .7); BR2 = Mat('dcd6c6', .85); BARRO = Mat('b5623a', .85); BARRO2 = Mat('8f4a2c', .9); FER = Mat('9a4a2a', .6, .35); FER2 = Mat('6f3420', .7, .3); PELE = [Mat(c, .75) for c in ('c98a5e', '8a5434', 'e0ab82', '6f4028')]


# ------------------------------------------------------------------ the rooster of the carnival
def pena(b, o, d, u, l, w, m, curva=0., L=0):
    """One feather cut from sheet: from o along d, broad side u, bending towards -z."""
    k = 5 if L == 0 else 2; d, u = np.array(d, float), np.array(u, float); d /= np.linalg.norm(d); u /= np.linalg.norm(u); V = []
    for j in range(k + 1): t = j / k; c = np.array(o) + d * l * t - np.array((0, 0, curva * l * t * t)); e = w * math.sin(math.pi * (.16 + .80 * t)) ** .8; V += [tuple(c - u * e), tuple(c + u * e)]
    b.add(V, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(k)] + [(2 * j + 2, 2 * j + 3, 2 * j + 1, 2 * j) for j in range(k)], m)


def galo_g(L):
    """The Rooster of the Early Hours as it stands over the bridge every carnival: golden scales, red wings, a comb like a crown, a white face and a tail of every colour, more than twenty metres from the round stage to the tip of its feathers."""
    import esculturas as Es; P = Prefab(13, 21, 24.6, seed=2); b = P.b; n = (22, 12, 7)[L]; V, A, Z, D = Mat('d8322a', .5), Mat('f2b81c', .45), Mat('1f56b8', .5), Mat('1f8f5a', .5)
    b.revolve([(6.2, 0), (6.2, 1.5), (0, 1.5)], Mat('f4f1e8', .7), n * 2, 'z', (0, 0, 0)); [b.add([(6.24 * math.cos(a0), 6.24 * math.sin(a0), .1), (6.24 * math.cos(a1), 6.24 * math.sin(a1), .1), (6.24 * math.cos(a1), 6.24 * math.sin(a1), 1.42), (6.24 * math.cos(a0), 6.24 * math.sin(a0), 1.42)], [(0, 1, 2, 3)], [V, A, Z, D][i % 4]) for i in range(24) for a0, a1 in ((TAU * i / 24, TAU * (i + 1) / 24),)]
    P.cards = Es.galo(L, 21.5, 1.5); P.solid(0, 0, 0, 11, 11, 1.5); [P.solid(s * 1.16, 0, 1.5, 1.0, 1.4, 7) for s in (-1, 1)]; P.solid(0, 0, 8, 6, 8.4, 6); P.solid(0, -2.6, 13, 3, 3.4, 8); P.solid(0, 9, 11, 7, 7, 11); [P.light((6.6 * math.cos(a), 6.6 * math.sin(a), 2), 'ffe2a8', 20) for a in (-.9, -2.2, .9, 2.2)]; return P


# ------------------------------------------------------------------ giant puppets
def boneco(L, k):
    """A puppet of papier-mâché four metres tall with somebody underneath: the hands swing, the head never stops smiling."""
    P = Prefab(1.9, 1.3, 4.2, seed=5 + k); P.x['air'] = 1; b = P.b; n = (18, 10, 6)[L]; C = [(Mat('1f7a48', .7), Mat('f4f1ea', .7), Mat('17161a', .6)), (Mat('2f7fc8', .8), Mat('f2b81c', .7), Mat('e0762a', .8)), (Mat('2f7fd0', .75), Mat('f4f1ea', .7), Mat('d8322a', .7)), (Mat('f07a1c', .75), Mat('6a2f9a', .7), Mat('f2d25a', .7))][k]; pe = PELE[k]
    for s in (-1, 1): b.tube([(s * .14, 0, .05), (s * .13, .02, .75)], .075, Mat('2f4a78', .85), 7 if L == 0 else 4); b.box((s * .14, -.05, .05), (.12, .30, .10), WHITE, .03 if L == 0 else 0, 1)
    S = lambda z, r, f=.7: [(r * math.cos(a) * (1 + .045 * math.sin(a * 7) * (z < 1.4)), r * f * math.sin(a) * (1 + .045 * math.sin(a * 7) * (z < 1.4)), z) for a in np.linspace(0, TAU, n + 1)]; b.grid(np.array([S(.62, .66), S(1.3, .52), S(1.9, .46), S(2.5, .56), S(2.78, .42), S(2.92, .16)]), C[0], flip=True); b.add([tuple(p) for p in S(.62, .66)[:-1]], [tuple(range(n))[::-1]], C[0])
    if L < 2:
        b.grid(np.array([S(.60, .70), S(.74, .665)]), C[1], flip=True)
        if k == 0: # the Man of Midnight: wide white lapels, a double row of buttons, bow tie
            b.add([(-.27, -.40, 2.66), (.27, -.40, 2.66), (.16, -.445, 2.2), (0, -.43, 1.84), (-.16, -.445, 2.2)], [(0, 1, 2, 3, 4)], C[1]); [b.add([(s * .10, -.425, 2.62), (s * .36, -.385, 2.60), (s * .24, -.450, 2.12), (s * .02, -.445, 1.80)], [(0, 1, 2, 3), (3, 2, 1, 0)], WHITE) for s in (-1, 1)]; [b.revolve([(.062, 0), (.062, .03), (0, .036)], WHITE, 9, 'y', (s * .20, -.40 - .03 * i, 1.72 - .27 * i)) for s in (-1, 1) for i in range(3)]; [b.sphere((s * .10, -.46, 2.68), (.115, .035, .075), C[2], 5, 8) for s in (-1, 1)]; b.sphere((0, -.475, 2.68), (.04, .035, .045), C[2], 5, 7)
        elif k == 2: b.add([(-.16, -.42, 2.62), (.16, -.42, 2.62), (.09, -.41, 1.75), (-.09, -.41, 1.75)], [(0, 1, 2, 3)], C[1]); b.box((0, -.44, 2.60), (.30, .06, .14), C[2], .02 if L == 0 else 0, 1)
        elif k == 1: b.grid(np.array([S(1.62, .485), S(1.80, .478)]), C[2], flip=True); b.add([(-.30, -.40, 2.70), (0, -.45, 2.50), (.30, -.40, 2.70), (.16, -.36, 2.80), (-.16, -.36, 2.80)], [(0, 1, 2, 3, 4)], pe)
        else: [b.sphere((.50 * math.cos(a) * 1.0, .35 * math.sin(a), 1.2 + .5 * (i % 3)), .06, C[1 + i % 2], 4, 6) for i, a in enumerate(np.linspace(math.pi * 1.05, math.pi * 1.95, 13))]
    for s in (-1, 1): b.tube([(s * .44, 0, 2.66), (s * .72, -.05, 2.2), (s * .78, -.08, 1.72)], [.17, .15, .13], C[1] if k == 1 else C[0], 9 if L == 0 else 5); b.sphere((s * .79, -.09, 1.56), (.10, .13, .17), pe, 6, 8)
    z = 3.42; b.tube([(0, 0, 2.85), (0, 0, 3.05)], .17, pe, 8 if L == 0 else 5); b.sphere((0, 0, z), (.40, .38, .52), pe, n // 2 + 2, n); b.sphere((0, -.05, z - .30), (.31, .32, .24), pe, 7 if L == 0 else 4, n)
    if L < 2:
        for s in (-1, 1): b.sphere((s * .15, -.33, z + .08), (.085, .05, .075), WHITE, 6, 9); b.sphere((s * .15, -.378, z + .07), .036, DARK, 5, 7); b.tube([(s * .15 + .10 * math.cos(a), -.335 - .02 * math.sin(a), z + .20 + .055 * math.sin(a)) for a in np.linspace(.25, math.pi - .25, 6)], .022, DARK, 5); b.sphere((s * .39, .02, z), (.05, .09, .12), pe, 5, 7)
        b.sphere((0, -.41, z - .05), (.07, .11, .09), pe, 6, 9); b.tube([(.19 * math.cos(a), -.335 - .05 * abs(math.sin(a)), z - .20 + .115 * math.sin(a)) for a in np.linspace(math.pi * 1.06, math.pi * 1.94, 9)], [.012, .03, .04, .045, .048, .045, .04, .03, .012], Mat('b8322a', .6), 6); b.tube([(.13 * math.cos(a), -.375 - .03 * abs(math.sin(a)), z - .19 + .09 * math.sin(a)) for a in np.linspace(math.pi * 1.12, math.pi * 1.88, 7)], .02, WHITE, 5)
    if k == 0: b.revolve([(.56, 0), (.56, .04), (.36, .05), (.37, .60), (0, .61)], C[2], n, 'z', (0, .02, z + .30)); [b.tube([(s * .01, -.455, z - .125), (s * .11, -.43, z - .15), (s * .19, -.385, z - .115)], [.030, .026, .010], C[2], 5) for s in (-1, 1)]; b.sphere((0, -.385, z - .43), (.055, .05, .085), C[2], 5, 7); b.box((.035, -.44, z - .235), (.035, .012, .035), Mat('e0b040', .25, .9)); b.revolve([(.37, 0), (.37, .07)], WHITE, n, 'z', (0, .02, z + .36))
    elif k == 1: b.sphere((0, .12, z + .12), (.47, .40, .50), DARK, n // 2, n); [b.sphere((.30 * math.cos(a), -.10 + .1 * math.sin(a), z + .50 + .06 * math.sin(a * 2)), .11, [C[1], FEST[0], WHITE][i % 3], 5, 7) for i, a in enumerate(np.linspace(0, math.pi, 6))] if L < 2 else None
    elif k == 2: b.sphere((0, .06, z + .18), (.43, .40, .40), Mat('3a2418', .9), n // 2, n); b.revolve([(.43, 0), (.40, .16), (.2, .28), (0, .30)], C[2], n, 'z', (0, .0, z + .24)); b.box((0, -.46, z + .26), (.42, .30, .04), C[2], .02 if L == 0 else 0, 1)
    else: b.sphere((0, .08, z + .18), (.45, .41, .44), Mat('e8e4da', .9), n // 2, n); [b.tube([(s * .15 + .1 * math.cos(a), -.37, z + .07 + .1 * math.sin(a)) for a in np.linspace(0, TAU, 9)], .014, OURO, 4) for s in (-1, 1)] if L < 2 else None
    return P


# ------------------------------------------------------------------ narrow houses of the old port
def holan(L, k):
    """House of the oldest street: three or four floors on a narrow plot, tall shutters, a gable drawn with one stroke."""
    w, d, pis, nj, tp = ((6.4, 13., 4, 3, 'curva'), (5.6, 13., 3, 2, 'sol'), (7.4, 13.5, 3, 3, 'escada'), (6.0, 13., 4, 2, 'bico'))[k]; H0, H1 = 4.3, 3.5; alt = H0 + H1 * (pis - 1); P = Prefab(w, d, 0, seed=41 + k); b, rg = P.b, P.rg; Fs = faces(b, w, d); F = Fs[0]; u = (w - .7) / nj; ho = [(.35 + u * (i + .5) - .62, .02, .35 + u * (i + .5) + .62, 3.25, .5) for i in range(nj)]; H2 = [(.35 + u * (i + .5) - .50, H0 + H1 * q + .55, .35 + u * (i + .5) + .50, H0 + H1 * q + 2.75, .22) for q in range(pis - 1) for i in range(nj)]
    F.wall(0, 0, w, alt, ho + H2, WALL, L, .24, zs=(.8,)); [moldura(F, h, BR, .13, .07, L, False) for h in ho + H2] if L < 2 else None
    for i, h in enumerate(ho): F.door(*h[:4], TINTA, L, .2, 3, h[4], 2) if (i + k) % 2 == 0 else F.glaze(*h[:4], rg, L, .2, 2, 1, TINTA, .07, h[4], ty='loja')
    for i, h in enumerate(H2):
        F.glaze(*h[:4], rg, L, .16, 2, 3, WHITE, .05, h[4])
        if L == 0: [F.box(x0, h[1], x1, h[3] - .1, .02, .07, TINTA) for x0, x1 in ((h[0] - .47, h[0] - .13), (h[2] + .13, h[2] + .47)) if x0 > .05 and x1 < w - .05 and u > 1.85]
        if L < 2 and i < nj: F.box(h[0] - .22, h[1] - .5, h[2] + .22, h[1] - .38, 0, .5, BR); F.rail(h[0] - .18, h[2] + .18, h[1] - .38, .46, .95, IRON, L, 'ornate')
    if L < 2: [F.box(x, 0, x + .26, alt, 0, .06, BR) for x in (0, w - .26)]; [F.mould(0, w, H0 + H1 * q - .22, BAND, BR, False) for q in range(pis - 1)]; F.mould(0, w, alt - .34, CORN, BR, False)
    e = 2.7; T = jua.contorno(w, e, tp); jua.silhueta(F, T, alt, -.3, 0., WALL, L); L < 2 and jua.silhueta(F, [(w * .5 + (x - w * .5) * .9, z * .86) for x, z in T], alt + .1, 0, .03, BR, L); F.box(-.02, alt - .02, w + .02, alt + .16, -.32, .1, BR, costas=True) if L < 2 else None; (b.revolve([(0, 0), (.32, 0), (.32, .06), (0, .06)], TINTA, 14, 'y', F.p(w / 2, alt + e * .5, .04)), pinha(b, F.p(w / 2, alt + e - .02, -.15), .7, BR, L)) if L == 0 else None
    telha(WALL, b, w - .08, d - .4, alt, w * .30, TILE, 0, .2, .3, L, True)
    for Q in (Fs[1], Fs[3]): Q.rect(0, 0, d, alt, WALL); pipes(Q, alt, L, rg, Q is Fs[1], .3 if Q is Fs[1] else d - .3)
    hb, g = rows(Fs[2], .6, w - .6, 2, 0, pis, H1, .9, 1.4, 1.0, rg, L, sl=BR2); Fs[2].wall(0, 0, w, alt, hb, WALL, L, .12); g(); P.solid(0, 0, 0, w, d, alt + 1); P.sign(F, w * .5 - 1.7, 3.56, w * .5 + 1.7, 3.90, .09); F.box(w * .5 - 1.75, 3.52, w * .5 + 1.75, 3.94, 0, .08, TINTA) if L < 2 else None; P.light(F.p(w / 2, 3.1, 1.1), 'ffd9a0', 8); P.h = alt + e + .6; return P


# ------------------------------------------------------------------ the prison that sells lace
def casa_c(L):
    """House of Culture, open to visitors: a prison in the shape of a cross where every cell is now the shop of somebody who makes things by hand, under galleries of iron and a dome in the middle."""
    A, W, H = 23., 12.4, 12.4; T_ = 2 * A + W; P = Prefab(T_ + .6, T_ + .6, 24, seed=21); b, rg = P.b, P.rg; z = .16; PAR = Mat('e8d9b4', .9); PAR2 = Mat('f4eedc', .85); GRADE = Mat('2a4a5a', .5, .3); PI = [Mat('c9b48a', .6), Mat('8f5a3a', .6)]; c = W / 2; am = c + A / 2; b.box((0, 0, z / 2 - .32), (T_, W, z + .56), CO); [b.box((0, s * am, z / 2 - .32), (W, A, z + .56), CO) for s in (-1, 1)] # the slab ends under the tiles
    nz = 5; pz = A / nz
    for g in range(4): # the four arms, each one in its own frame: x across, y from the middle outwards
        a = g * math.pi / 2; q = Builder(); M_ = Matrix.Rotation(a, 4, 'Z'); fr = g == 0; S = {}
        for s in (-1, 1): # outer long walls with rows of small barred windows
            Q = arch.Face(q, (c, -c, 0) if s > 0 else (-c, -c - A, 0), (0, -1., 0) if s > 0 else (0, 1., 0), L); Q = arch.Face(q, (c, -c - A, 0) if s > 0 else (-c, -c, 0), (0, 1., 0) if s > 0 else (0, -1., 0), L); W2 = [(pz * (i + .5) - .5, 1.9 + 3.7 * r, pz * (i + .5) + .5, 3.2 + 3.7 * r, .3) for i in range(nz) for r in range(3)]; Q.wall(0, 0, A, H, W2, PAR, L, .3, zs=(1.,)); [Q.glaze(*h[:4], rg, L, .24, 2, 1, WHITE, .05, h[4]) for h in W2]; L < 2 and (Q.mould(0, A, H - .5, CORN, PAR2, False), [Q.box(pz * i - .22, 0, pz * i + .22, H - .4, 0, .16, PAR2) for i in range(nz + 1)], Q.box(0, 0, A, .8, 0, .12, CO2)); L == 0 and [q.tube([Q.p(h[0] + .2 * k_, h[1], -.05), Q.p(h[0] + .2 * k_, h[3] - .1, -.05)], .014, IRON, 4) for h in W2 for k_ in (1, 2, 3, 4)]
        E = arch.Face(q, (-c, -c - A, 0), (1., 0, 0), L); po = (c - 1.7, .02, c + 1.7, 4.4, 1.5); j3 = [(c - 4.2, 6.2, c - 2.8, 9.2, .7), (c - .8, 6.2, c + .8, 9.6, .8), (c + 2.8, 6.2, c + 4.2, 9.2, .7)]; hs = ([po] if fr else [(c - 1.2, 1.4, c + 1.2, 4.2, 1.1)]) + j3; E.wall(0, 0, W, H, hs, PAR, L, .34, zs=(1.,)); [E.glaze(*h[:4], rg, L, .26, 2, 3, WHITE, .07, h[4]) for h in (hs[1:] if fr else hs)]; L < 2 and ([moldura(E, h, PAR2, .2, .12, L) for h in hs], E.mould(0, W, H - .5, CORN, PAR2, False)); T2 = [(0, 0), (W * .5, 3.1), (W, 0)]; q.add([E.p(x, H + z_, 0) for x, z_ in T2] + [E.p(x, H + z_, -.4) for x, z_ in T2], [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4)], PAR); fr and (P.sign(E, c - 3., 4.95, c + 3., 5.75, .14), E.box(c - 3.1, 4.85, c + 3.1, 5.85, 0, .12, Mat('2a4a5a', .6)), L and E.rect(*po[:4], DARK, .01))
        q.add([(-c - .5, -c - A - .4, H - .12), (0, -c - A - .4, H + 3.2), (0, c * .2, H + 3.2), (-c - .5, c * .2 - c, H - .12)], [(3, 2, 1, 0)], TILE); q.add([(c + .5, -c - A - .4, H - .12), (0, -c - A - .4, H + 3.2), (0, c * .2, H + 3.2), (c + .5, c * .2 - c, H - .12)], [(0, 1, 2, 3)], TILE)
        if L == 0: # inside: cells below, two galleries, a ceiling of boards with a strip of light
            n_ = int(A / 1.15); [q.add([(-c + .3 + (W - .6) * i / 10, -c - A + .3 + (A - .3) * j / n_, z), (-c + .3 + (W - .6) * (i + 1) / 10, -c - A + .3 + (A - .3) * j / n_, z), (-c + .3 + (W - .6) * (i + 1) / 10, -c - A + .3 + (A - .3) * (j + 1) / n_, z), (-c + .3 + (W - .6) * i / 10, -c - A + .3 + (A - .3) * (j + 1) / n_, z)], [(0, 1, 2, 3)], PI[(i + j) % 2]) for i in range(10) for j in range(n_)]
            for s in (-1, 1):
                x = s * 2.9; I = arch.Face(q, (x, -c - A + .35, z), (0, 1., 0), 0) if s < 0 else arch.Face(q, (x, -c - .0, z), (0, -1., 0), 0); l = A - .35; Hc = [(pz * (i + .5) - .95 - .17, .016 if r == 0 else 3.7 * r + .02, pz * (i + .5) + .95 - .17, 2.75 + 3.7 * r, .5) for i in range(nz) for r in range(3)]; I.wall(0, 0, l, H - .5, Hc, PAR2, 0, .28); [moldura(I, h, BR, .1, .05, 0, False, False) for h in Hc]
                for i, h in enumerate(Hc):
                    r = i % 3
                    if r: I.door(*h[:4], GRADE, 0, .2, 3, h[4], 1)
                    else: # an open cell: shelves of pots, hats, lace, clay people
                        y0 = -c - A + .35 + (h[0] + h[2]) / 2 if s < 0 else -c - (h[0] + h[2]) / 2; q.box((s * 5.75, y0, 1.7), (.3, 2.6, 2.9), MAD, .02, 1); kk = (i // 3 + g * 2 + (s > 0)) % 4
                        for t in range(3):
                            q.box((s * 5.5, y0, .75 + .8 * t), (.45, 2.5, .05), MAD2)
                            for o in range(6): yy = y0 - 1.05 + .42 * o; zt = .78 + .8 * t; [lambda: q.revolve([(0, 0), (.09, 0), (.15, .12), (.12, .24), (.06, .28), (.08, .33)], [BARRO, BARRO2, Mat('d9b38a', .8)][(o + t) % 3], 9, 'z', (s * 5.45, yy, zt)), lambda: (q.revolve([(0, .16), (.09, .14), (.1, .04), (.24, .0)], [Mat('e0c890', .9), Mat('c9a45a', .9)][o % 2], 10, 'z', (s * 5.45, yy, zt)), None), lambda: q.box((s * 5.45, yy, zt + .16), (.04, .34, .32), [WHITE, FEST[(o + t) % 7]][o % 2]), lambda: (q.tube([(s * 5.45, yy, zt), (s * 5.45, yy, zt + .2)], [.07, .045], FEST[(o * 2 + t) % 7], 6), q.sphere((s * 5.45, yy, zt + .26), .055, PELE[(o + t) % 4], 5, 7))][kk]()
                        q.box((s * 4.0, y0 + .85, .6), (1.1, .5, .9), MAD, .02, 1); q.box((s * 4.0, y0 + .85, 1.07), (1.2, .6, .05), MAD2)
                for i in range(nz + 1): yy = -c - A + .35 + pz * i - (.0 if i else 0); q.box((s * 4.55, min(yy, -c), 1.9), (3.2, .22, 3.5), PAR2) # walls between the cells
                q.box((s * 4.4, -c - A / 2, 3.62), (3.4, A, .16), PAR2)
                for r in (1, 2): zz = z + 3.7 * r - .1; q.box((x - s * .62, -c - A / 2 + .1, zz), (1.24, A - .4, .12), CO); I.rail(.05, l - .05, zz - z + .06, 1.2, 1.0, GRADE, 0, 'ornate', side=False); [q.tube([(x, -c - A + .6 + pz * i, zz - .7), (x - s * 1.1, -c - A + .6 + pz * i, zz - .06)], .035, GRADE, 5) for i in range(nz)]
            AZC, AMC = Mat('2f7f9a', .85), Mat('f0c04a', .85)
            for s in (-1, 1):
                x = s * 2.9
                for i in range(nz):
                    y0 = -c - A + .35 + pz * i; e0, e1 = pz / 2 - .95 - .17, pz / 2 + .95 - .17
                    for a0, a1 in ((0, e0 - .12), (e1 + .12, pz - .02)):
                        if a1 - a0 > .1: q.box((x - s * .012, y0 + (a0 + a1) / 2, z + .62), (.02, a1 - a0, 1.24), AZC, 0, 1); q.box((x - s * .02, y0 + (a0 + a1) / 2, z + 1.28), (.04, a1 - a0, .07), AMC, 0, 1)
                    m = FEST[(i * 2 + g + (s > 0)) % 7]; m2 = [WHITE, OURO][i % 2]; ym = y0 + pz / 2 - .17; xr = x - s * 1.27
                    for r in (1, 2):
                        zz = z + 3.7 * r + .98; w_ = 1.5; q.add([(xr, ym - w_ / 2, zz), (xr, ym + w_ / 2, zz), (xr, ym + w_ / 2, zz - 1.25), (xr, ym - w_ / 2, zz - 1.25)], [(0, 1, 2, 3), (3, 2, 1, 0)], [m, FEST[(i + r * 3 + g) % 7]][r - 1]); q.add([(xr - s * .012, ym, zz - .22), (xr - s * .012, ym + .42, zz - .62), (xr - s * .012, ym, zz - 1.02), (xr - s * .012, ym - .42, zz - .62)], [(0, 1, 2, 3), (3, 2, 1, 0)], m2)
                    for o in range(3): yy = y0 + .35 + o * .36; q.revolve([(0, .02), (.15, .03), (.17, .20), (.14, .22), (.12, .06)], [Mat('c9a45a', .9), Mat('b5623a', .85), Mat('e0c890', .9)][(o + i) % 3], 10, 'z', (x - s * .32, yy, z)); o < 2 and q.revolve([(0, .16), (.09, .14), (.1, .04), (.24, .0)], [Mat('e0c890', .9), FEST[(i + o) % 7]][o], 12, 'x', (x - s * .06, y0 + .45 + o * .52, z + 1.95))
            for i in range(9): # pennants and lamps
                y1 = -c - A + 1.6 + 2.45 * i; zt = 7.05 + .2 * (i % 2)
                for k in range(13): u0, u1 = -1.55 + 3.1 * k / 13, -1.55 + 3.1 * (k + 1) / 13; f = lambda u: zt - .42 * (1 - (u / 1.55) ** 2); q.add([(u0 + .02, y1, f(u0)), (u1 - .02, y1, f(u1)), (u1 - .02, y1, f(u1) - .30), ((u0 + u1) / 2, y1, f(u0) - .20), (u0 + .02, y1, f(u0) - .30)], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], FEST[(k + i) % 7])
                if i % 2 == 0: q.tube([(0, y1 + 1.2, H - .5), (0, y1 + 1.2, 5.3)], .012, IRON, 3, caps=False); q.revolve([(.05, .34), (.30, .02), (.28, .0), (.04, .30)], GRADE, 12, 'z', (0, y1 + 1.2, 4.95)); q.sphere((0, y1 + 1.2, 5.0), .10, Mat('fff2d0', .2, 0, 'lamp'), 6, 8)
            q.add([(-2.95, -c - A + .3, H - .4), (2.95, -c - A + .3, H - .4), (2.95, -c, H - .4), (-2.95, -c, H - .4)], [(3, 2, 1, 0)], MAD2); [q.box((0, -c - A + 1.2 + 2.3 * i, H - .5), (5.8, .18, .2), MAD) for i in range(10)]; q.box((0, -c - A / 2, H - .46), (1.3, A - 2, .04), Mat('fff2d0', .2, 0, 'lamp'))
            Ei = arch.Face(q, (c - .35, -c - A + .36, z), (-1., 0, 0), 0); Ei.wall(3.2, 0, W - 3.9, H - .5, [(c - .35 - 1.7, 0, c - .35 + 1.7, 4.3, 1.5)] if fr else [], PAR2, 0, .02)
        b.merge(q, M_)
        # what one bumps into: outer walls, end wall with its door, cells as solid blocks except the counters' side
        R_ = lambda x, y: (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)); sx = lambda x, y, w_, d_, h_, z_=0: P.solid(*R_(x, y), z_, *((w_, d_) if g % 2 == 0 else (d_, w_)), h_)
        for s in (-1, 1): sx(s * (c - .15), -c - A / 2, .4, A, H); sx(s * 5.5, -c - A / 2, .9, A, 3); [sx(s * 4.55, -c - A + .35 + pz * i, 3.2, .24, 3.5) for i in range(nz + 1)]; sx(s * 4.4, -c - A / 2, 3.6, A, H - 3.6, 3.6)
        [sx(s * (c + 1.7) / 2, -c - A + .18, c - 1.7, .4, H) for s in (-1, 1)] if fr else sx(0, -c - A + .18, W, .4, H); fr and sx(0, -c - A + .18, W, .4, H - 4.4, 4.4)
    # the crossing and its dome
    r = 5.6; zt = H + 3.0; n = (24, 12, 8)[L]; b.revolve([(c * 1.02, H - .4), (c * 1.02, zt)], PAR, 4 * (n // 4), 'z', (0, 0, 0)); b.revolve([(c * 1.1, zt), (c * 1.1, zt + .4), (r + .3, zt + .4)], PAR2, n, 'z', (0, 0, 0)); b.revolve([(r, zt + .4), (r * .93, zt + 2.2), (r * .68, zt + 4.2), (r * .3, zt + 5.4), (1.0, zt + 5.6)], Mat('6f8f86', .5, .3), n, 'z', (0, 0, 0)); b.revolve([(1.0, zt + 5.5), (1.0, zt + 7.0), (1.15, zt + 7.1), (0, zt + 8.2)], PAR2, max(6, n // 2), 'z', (0, 0, 0))
    if L == 0:
        [b.add([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], PI[(i + j) % 2]) for i in range(11) for j in range(11) for x0, x1, y0, y1 in ((-c + W * i / 11, -c + W * (i + 1) / 11, -c + W * j / 11, -c + W * (j + 1) / 11),)]; b.revolve([(c * 1.35, H - .42), (r, H - .42), (r, zt + .3), (r * .9, zt + 2.1), (r * .66, zt + 4.0), (0, zt + 5.2)], PAR2, 24, 'z', (0, 0, 0), flip=True); [b.tube([(r * .985 * math.cos(a), r * .985 * math.sin(a), H), (r * .88 * math.cos(a), r * .88 * math.sin(a), zt + 2.0), (r * .64 * math.cos(a), r * .64 * math.sin(a), zt + 3.9), (0, 0, zt + 5.1)], .07, GRADE, 5) for a in np.arange(12) * TAU / 12]
        [coluna_c(b, x, y, z, H - .6, .24, GRADE, 0, 12) for x in (-5.2, 5.2) for y in (-5.2, 5.2)]; b.revolve([(1.9, 0), (1.9, .5), (1.6, .5), (1.5, .2), (0, .2)], BR, 24, 'z', (0, 0, z)); [b.sphere((1.1 * math.cos(a), 1.1 * math.sin(a), .75), .32, [Mat('3f7a3a', .9), FEST[4], Mat('4f8a3f', .9)][i % 3], 6, 8) for i, a in enumerate(np.arange(9) * TAU / 9)]
    P.solid(0, 0, 0, 3.6, 3.6, .7); [P.solid(x, y, 0, .6, .6, H) for x in (-5.2, 5.2) for y in (-5.2, 5.2)]; P.solid(0, 0, H - .3, W * 1.3, W * 1.3, 8); P.olho((0, 0, 3), *[(x, y, 3) for x, y in ((0, -12), (0, -24), (0, 12), (0, 24), (12, 0), (24, 0), (-12, 0), (-24, 0))]); P.x['entra'] = 1; [P.light((x, y, 6), 'ffe8c0', 13) for x, y in ((0, 0), (0, -18), (0, 18), (18, 0), (-18, 0))]; return P


# ------------------------------------------------------------------ sculptures and small things
def torre_b(L):
    """The Crystal Column of the park of sculptures, as it stands on the reef across from the Zero Mark: thirty-two metres, a pedestal of brick, a shaft of glazed clay marbled in white and blue grey, two collars with spikes, and on top the bud of a flower; round its foot a court with a low brick wall and rows of clay creatures on their posts."""
    P = Prefab(15.4, 15.4, 33, seed=23); b = P.b; n = (24, 14, 8)[L]; TIJ, TIJ2 = Mat('a4553a', .85), Mat('8c452f', .88); MB = [Mat(c, .28) for c in ('e4e6e6', 'c4cdd3', '93a3b0', 'd6dadb', '7b8b99')]; BRZ = Mat('6f6250', .45, .3)
    b.box((0, 0, .60), (15.2, 15.2, 1.2), TIJ); b.box((0, 0, 1.22), (15.4, 15.4, .10), CO); W_ = lambda x, y, w, d: b.box((x, y, 1.72), (w, d, .92), TIJ2, .03 if L == 0 else 0, 1); [W_(s * 7.4, 0, .4, 15.2) for s in (-1, 1)]; W_(0, 7.4, 14.4, .4); [W_(s * 4.8, -7.4, 5.2, .4) for s in (-1, 1)]
    b.box((0, 0, 1.5), (5.2, 5.2, .6), CO, .04 if L == 0 else 0, 1); b.box((0, 0, 3.6), (4.2, 4.2, 3.9), TIJ, .06 if L == 0 else 0, 1); [b.box((0, 0, z), (4.6 - .1 * k, 4.6 - .1 * k, .28), TIJ2, .04 if L == 0 else 0, 1) for k, z in enumerate((2.0, 5.55))]; L == 0 and [arch.Face(b, (-2.1 if a == 0 else 2.1, -2.12 if a == 0 else 2.12, 0), (1 if a == 0 else -1, 0, 0), 0).box(1.0, 2.6, 3.2, 4.9, 0, .06, Mat('d9c9a8', .8)) for a in (0, 1)]
    zs = np.linspace(5.7, 26.2, (72, 26, 6)[L]); r = lambda z: 1.02 - .20 * (z - 5.7) / 20.5
    G = np.array([[(r(z) * math.cos(TAU * k / n), r(z) * math.sin(TAU * k / n), z) for k in range(n)] for z in zs]); veia = lambda i, k: MB[int(2.5 + 2.4 * math.sin(k * TAU / n * 2 + zs[i] * 1.15 + 1.3 * math.sin(zs[i] * .8 + k * TAU / n)) * math.cos(zs[i] * .37 + k * .9)) % 5]; b.grid(G, None, flip=True, closed_v=True, matfn=veia)
    for z, R1 in ((6.5, 1.75), (21.6, 1.6)): # collars
        b.revolve([(r(z), -.45), (R1 * .82, -.30), (R1, 0), (R1 * .82, .30), (r(z), .45)], BRZ, n, 'z', (0, 0, z)); L < 2 and [b.tube([(R1 * .9 * math.cos(a), R1 * .9 * math.sin(a), z), ((R1 + .75) * math.cos(a), (R1 + .75) * math.sin(a), z + .06)], [.13, .05], BRZ, 6 if L == 0 else 4) for a in TAU * np.arange(8) / 8]
    BO = Mat('a99c86', .5); bot = [(.82, 26.2), (1.25, 26.7), (1.10, 27.2), (1.62, 28.3), (1.72, 29.2), (1.38, 30.5), (.72, 31.6), (.22, 32.3), (0, 32.5)]; b.revolve(bot, BO, n, 'z', (0, 0, 0)); Rb = lambda z: float(np.interp(z, [p[1] for p in bot], [p[0] for p in bot]))
    if L < 2:
        for q, (z0, h) in enumerate(((27.2, 1.5), (28.4, 1.6), (29.6, 1.6))): # the leaves that close over the bud
            for i in range(9):
                a = TAU * (i + .5 * (q % 2)) / 9; f = lambda da, z, e: ((Rb(z) + e) * math.cos(a + da), (Rb(z) + e) * math.sin(a + da), z); V = [f(-.30, z0, .02), f(.30, z0, .02), f(.27, z0 + h * .55, .13), f(0, z0 + h, .22), f(-.27, z0 + h * .55, .13)]; b.add(V, [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], [Mat('c4b79c', .45), Mat('8d8069', .5), Mat('b3a688', .45)][(i + q) % 3])
        for i in range(20): # posts with eggs, birds and turtles along the wall
            u = -6.6 + 13.2 * (i % 5) / 4; x, y = ((u, 6.6), (6.6, u), (-6.6, u), (u, -6.6))[i // 5]
            if i // 5 == 3 and abs(u) < 2.5: continue
            h = 1.5 + .5 * (i % 3); b.revolve([(.34, 1.27), (.24, 1.5), (.20, 1.27 + h), (.36, 1.45 + h), (0, 1.45 + h)], BARRO2, 9 if L == 0 else 5, 'z', (x, y, 0)); z = 1.45 + h; k = i % 4
            if k == 0: b.sphere((x, y, z + .5), (.34, .34, .52), BARRO, 7, 10)
            elif k == 1: b.sphere((x, y, z + .34), (.34, .26, .32), BARRO, 7, 9); a = math.atan2(-y, -x); b.tube([(x, y, z + .5), (x + .12 * math.cos(a), y + .12 * math.sin(a), z + 1.15), (x + .46 * math.cos(a), y + .46 * math.sin(a), z + 1.25)], [.14, .10, .02], BARRO, 6)
            elif k == 2: b.sphere((x, y, z + .20), (.46, .36, .24), BARRO, 6, 10); b.sphere((x, y - .46, z + .22), .13, BARRO, 5, 7)
            else: b.tube([(x, y, z), (x + .2, y, z + .5), (x - .15, y, z + .9), (x + .1, y, z + 1.4)], [.20, .17, .12, .03], BARRO, 7)
    P.solid(0, 0, 0, 15.2, 15.2, 1.25); P.solid(0, 0, 1.2, 5.2, 5.2, 4.6); P.solid(0, 0, 5.6, 2.2, 2.2, 27); [P.solid(s * 7.4, 0, 1.2, .5, 15.2, 1.) for s in (-1, 1)]; P.solid(0, 7.4, 1.2, 14.4, .5, 1.); [P.solid(s * 4.8, -7.4, 1.2, 5.2, .5, 1.) for s in (-1, 1)]; [P.light((5 * math.cos(a), 5 * math.sin(a), 3.2), 'ffdca0', 12) for a in (.8, 2.4, 3.9, 5.5)]; return P


def carang_g(L):
    """The crab of the Rua da Aurora, the monument to the mangue beat: a tray of rusty iron high on eight thin legs, eyes like antennae, one claw raised to the sky and the other, as long as a car, resting on the ground."""
    P = Prefab(11, 6.4, 6.9, seed=24); b = P.b; FE = [Mat(c, .78, .35) for c in ('3a302a', '453830', '2f2723')]
    def chapa(V, y, e, m): # a plate cut from sheet: outline in x, z
        n = len(V); b.add([(x, y - e / 2, z) for x, z in V] + [(x, y + e / 2, z) for x, z in V], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(k, n + k, n + (k + 1) % n, (k + 1) % n) for k in range(n)], m)
    t, u = [(-1.75, -1.15), (1.75, -1.15), (1.75, 1.15), (-1.75, 1.15)], [(-1.28, -.80), (1.28, -.80), (1.28, .80), (-1.28, .80)]; b.add([(x, y, 4.60) for x, y in t] + [(x, y, 3.72) for x, y in u] + [(x * .94, y * .92, 4.60) for x, y in t] + [(x * .96, y * .9, 4.05) for x, y in u], [(4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3), (7, 6, 5, 4), (0, 1, 9, 8), (1, 2, 10, 9), (2, 3, 11, 10), (3, 0, 8, 11), (8, 9, 13, 12), (9, 10, 14, 13), (10, 11, 15, 14), (11, 8, 12, 15), (12, 13, 14, 15)], FE[0])
    for s in (-1, 1):
        b.tube([(s * .52, -.55, 4.5), (s * .66, -.62, 5.50)], .045, FE[1], 6); b.tube([(s * .655, -.62, 5.38), (s * .675, -.625, 5.62)], .085, FE[2], 7)
        for k in range(4): y = -.78 + .50 * k; q = [(s * 1.45, y, 3.95 + .10 * (k % 2)), (s * (2.95 + .10 * k), y * 1.9, 4.05 - .12 * k), (s * (4.15 - .12 * k), y * 2.9, 1.95), (s * (4.75 - .26 * k), y * 3.3, 0)]; b.tube(q, [.075, .065, .060, .045], FE[k % 3], 5 if L == 0 else 4); P.solid(q[3][0], q[3][1], 0, .3, .3, 2.0)
    b.tube([(1.45, -.75, 4.10), (2.05, -.85, 4.35), (2.50, -.92, 4.95), (2.42, -.95, 5.55)], [.13, .17, .20, .17], FE[1], 7); b.tube([(-1.35, -.80, 3.85), (-1.62, -.95, 3.35), (-1.30, -1.10, 2.85), (-.75, -1.2, 2.55)], [.15, .20, .24, .22], FE[1], 7)
    chapa([(2.16, 5.30), (2.62, 5.35), (2.72, 5.80), (2.68, 6.15), (2.78, 6.45), (2.58, 6.88), (2.50, 6.50), (2.40, 6.18), (2.34, 5.92), (2.22, 6.02), (2.06, 6.30), (2.10, 6.52), (1.86, 6.82), (1.74, 6.42), (1.84, 6.05), (1.98, 5.70)], -.95, .24, FE[0])
    chapa([(-1.08, 2.86), (-.62, 2.90), (.10, 2.72), (.95, 2.52), (1.62, 2.38), (2.35, 2.02), (3.25, 1.22), (2.62, 1.34), (2.36, 1.62), (2.10, 1.48), (1.78, 1.74), (1.45, 1.52), (1.20, 1.76), (.92, 1.50), (1.00, 1.16), (1.30, .98), (1.42, .70), (1.72, .74), (1.86, .48), (2.20, .54), (2.42, .30), (3.12, .16), (2.86, .0), (1.60, .0), (.98, .20), (.52, .72), (.10, 1.32), (-.36, 1.90), (-.80, 2.36)], -1.22, .30, FE[0])
    if L < 2: b.tube([(-.9, -1.40, 2.70), (.6, -1.42, 2.10), (1.9, -1.42, 1.95)], .05, FE[2], 5); b.tube([(-.3, -1.40, 1.95), (.6, -1.42, .95), (1.8, -1.42, .30)], .05, FE[2], 5); [b.sphere((x, -1.38, z), (.05, .04, .05), FE[1], 4, 6) for x, z in ((-.6, 2.6), (0, 2.4), (.6, 2.2), (1.3, 2.1), (.4, 1.3), (.9, .7), (1.4, .35))]
    P.solid(0, 0, 3.7, 3.4, 2.2, .95); P.solid(.95, -1.22, 0, 4.2, .4, 2.6); P.light((0, -3.4, .8), 'ffb070', 10); return P


def sombrinha(b, x, y, z, r, k, L, cabo=True, inv=False):
    """The small umbrella of the frevo: eight panels in four colours."""
    C = [FEST[0], FEST[1], FEST[3], FEST[2]]; h = r * .42 * (-1 if inv else 1); [b.add([(x, y, z + h), (x + r * math.cos(a0), y + r * math.sin(a0), z), (x + r * .96 * math.cos((a0 + a1) / 2), y + r * .96 * math.sin((a0 + a1) / 2), z + h * .02), (x + r * math.cos(a1), y + r * math.sin(a1), z)], [(0, 1, 2, 3), (3, 2, 1, 0)], C[(i + k) % 4]) for i in range(8) for a0, a1 in ((TAU * i / 8, TAU * (i + 1) / 8),)]
    if cabo and L < 2: b.tube([(x, y, z + h * 1.12), (x, y, z - r * 1.15)], r * .035, WHITE, 5 if L == 0 else 3)


def sombr_p(L):
    """The same one, in the hand of a dancer."""
    P = Prefab(.62, .62, .5, seed=31); P.x['air'] = 1; sombrinha(P.b, 0, 0, .27, .30, 0, L); return P


def sombr_l(L):
    """Umbrellas hung over a street from two wires."""
    P = Prefab(12, 3., .3, seed=25); P.x['air'] = 1; b = P.b; Z = lambda x: 6.1 - .55 * (1 - (x / 6) ** 2); [b.tube([(x, s * .6, Z(x)) for x in np.linspace(-6, 6, 9)], .012, IRON, 3, caps=False) for s in (-1, 1)]
    for i in range(9): x = -5.2 + 1.3 * i; y = .6 * (1 if i % 2 else -1); sombrinha(b, x, y, Z(x) - .42, .56, i, L)
    return P


def sombr_g(L):
    """One umbrella of the frevo as large as a tree, to stand under when the sun is high."""
    P = Prefab(7.4, 7.4, 6.6, seed=26); b = P.b; sombrinha(b, 0, 0, 4.5, 3.6, 0, L, False); b.tube([(0, 0, 0), (0, 0, 6.2)], .13, WHITE, 10 if L == 0 else 5); b.revolve([(1.3, 0), (1.3, .5), (0, .5)], BR, 16 if L == 0 else 8, 'z', (0, 0, 0)); L < 2 and [b.tube([(0, 0, 4.0), (3.4 * math.cos(a), 3.4 * math.sin(a), 4.45)], .03, WHITE, 4) for a in np.arange(8) * TAU / 8]; P.solid(0, 0, 0, 2.4, 2.4, .5); P.solid(0, 0, .5, .4, .4, 4); P.light((0, 0, 3.6), 'ffe8b8', 8); return P


def rosa_v(L):
    """The compass of the first stone of the city, laid into the square."""
    P = Prefab(34, 34, .12, seed=27); b = P.b; n = (48, 24, 16)[L]; b.revolve([(0, .03), (17, .03), (17.2, 0)], Mat('d9d2c0', .85), n, 'z', (0, 0, 0)); [b.revolve([(r0, .04), (r1, .04)], m, n, 'z', (0, 0, 0)) for r0, r1, m in ((15.2, 16.4, Mat('b5452f', .8)), (6.4, 6.9, Mat('2f5f8a', .8)), (12.4, 12.7, Mat('2f5f8a', .8)))]
    for r, k, w, m1, m2, z in ((12.2, 8, .20, Mat('3a6f9a', .8), Mat('e8e2d0', .8), .045), (14.8, 4, .30, Mat('b5452f', .8), Mat('f2d28a', .8), .055)):
        for i in range(k): a = TAU * (i + (.5 if k == 8 else 0)) / k; t = (r * math.cos(a), r * math.sin(a), z); [b.add([(0, 0, z), t, (r * w * math.cos(a + s * math.pi / k), r * w * math.sin(a + s * math.pi / k), z)], [(0, 1, 2) if s > 0 else (0, 2, 1)], m1 if s > 0 else m2) for s in (-1, 1)]
    b.revolve([(0, .07), (1.1, .07)], OURO, 18, 'z', (0, 0, 0)); return P


def placa_t(L):
    """The warning of the beach: the shark is not in a good mood either."""
    P = Prefab(1.7, .3, 2.9, seed=28); b = P.b; [b.tube([(s * .62, 0, 0), (s * .62, 0, 2.7)], .045, ACO, 6 if L == 0 else 4) for s in (-1, 1)]; b.box((0, 0, 2.0), (1.6, .05, 1.25), Mat('f2c31c', .5), .02 if L == 0 else 0, 1); F = arch.Face(b, (-.8, -.03, 1.38), (1, 0, 0), L); F.box(.04, .04, 1.56, 1.21, 0, .005, Mat('f2c31c', .5)); P.sign(F, .08, .06, 1.52, .40, .012)
    if L < 2: K = [(.22, .62), (.5, .78), (.72, .82), (.80, 1.06), (.94, .82), (1.2, .74), (1.40, .92), (1.36, .66), (1.42, .5), (1.18, .6), (.9, .55), (.78, .44), (.72, .56), (.42, .54)]; b.add([F.p(x, z, .012) for x, z in K], [tuple(range(len(K)))], DARK)
    P.solid(0, 0, 0, 1.5, .2, 2.7); return P


def catam_b(L):
    """Catamaran of the rivers: two hulls, a deck with benches and an awning."""
    P = Prefab(6.4, 15, 3.2, seed=29); b = P.b; AZ_ = Mat('1f6fb5', .4)
    for s in (-1, 1): V = np.array([[(s * 2.2 + w_ * e, y, z) for e, z in ((-1, .95), (-.8, .1), (0, -.35), (.8, .1), (1, .95))] for y, w_ in ((-7.3, .05), (-6., .5), (-3.5, .75), (3, .75), (6.6, .7), (7.2, .6))]); b.grid(V, BR, flip=True); b.box((s * 2.2, .2, .93), (1.4, 13.4, .08), AZ_)
    b.box((0, .6, 1.02), (6., 11.6, .16), WOODL); [(b.box((x, y, 1.545), (2.2, .42, .08), AZ_), b.box((x, y + .24, 1.86), (2.2, .06, .42), AZ_), [b.box((x + e, y, 1.30), (.08, .36, .46), WHITE) for e in (-.9, .9)] if L == 0 else None) for x in (-1.5, 1.5) for y in (-3.85, -2.35, -.85, .65, 2.15, 3.65)] if L < 2 else None; [b.tube([(sx * 2.8, y, 1.1), (sx * 2.8, y, 3.1)], .05, WHITE, 5 if L == 0 else 3) for sx in (-1, 1) for y in (-5.0, -1.6, 1.4, 4.9)]; b.box((0, .1, 3.14), (6.0, 11.0, .08), Mat('f2f0e8', .8, 0, 'cloth')); b.box((0, -5.05, 1.6), (1.6, .7, 1.0), BR, .06 if L == 0 else 0, 1); L < 2 and [sombrinha(b, x, 5.9, 2.0, .45, i, L) for i, x in enumerate((-2.2, 2.2))]; L == 0 and [b.tube([(sx * 2.9, -5, 1.9), (sx * 2.9, 6.3, 1.9)], .025, ACO, 4) for sx in (-1, 1)]; P.solid(0, 0, -.3, 6, 14, 1.4); return P


REG = dict(galo_g=galo_g, **{f'bonec_{"abcd"[k]}': (lambda k: lambda L: boneco(L, k))(k) for k in range(4)}, **{f'holan_{"abcd"[k]}': (lambda k: lambda L: holan(L, k))(k) for k in range(4)}, casa_c=casa_c, torre_b2=torre_b, carang_g=carang_g, sombr_l=sombr_l, sombr_p=sombr_p, sombr_g=sombr_g, rosa_v=rosa_v, placa_t=placa_t, catam_b=catam_b, igr_se=Oa.igr_b, placa_a=placa_d,
    **{f'olin_{"abcd"[k]}': (lambda k: lambda L: azul(L, 60 + k, (7.6, 9.4, 11.6, 6.8)[k], 11.5, (1, 1, 2, 1)[k], (3, 4, 4, 2)[k], 0, ('platibanda', 'beiral', 'beiral', 'platibanda')[k], 'cada', False, 4.2, 3.7, True))(k) for k in range(4)})
if __name__ == '__main__': arch.run(REG)
