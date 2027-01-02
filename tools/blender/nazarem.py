"""Nazarém: an iron market with four pointed towers on the quay, an opera house of the rubber days, a fort, docks of iron and glass with yellow cranes, houses faced with broken tiles, mango trees, river boats with awnings and the water buffaloes of the police."""
from comum import *
from mathutils import Matrix
import arch, flora
from props import text
from carkit import M4
from templos import barroca
from ouroalto import moldura, rodape
from neblina import interior, MAD, MAD2
from boto import coluna_c, balaustra
from pantanal import mesa_p, pinha, casco_b, gado, escala
from lencois import azul, giro, telha, placa_d
from guanabela import FEST, OURO, CR, CO, CO2, ACO
from arrecifes import catam_b
from mato import PLANTAS

TAU = 2 * math.pi; FE = Mat('3f6a78', .5, .4); AZ_ = Mat('a9c3cc', .6, .25); AZ2 = Mat('e2ebec', .55, .15); ESC = [Mat('35556c', .45, .5), Mat('4d7590', .45, .5)]; ACAI = Mat('2e1d33', .5); ROSA = Mat('dc8f78', .85); BR = Mat('f4f0e4', .75); AMA = Mat('f2b81c', .45, .2); CAL_ = Mat('ece6d6', .9); PED = Mat('8a8276', .95); GRAMA = Mat('5a8a38', .98); LAMP_ = Mat('fff2d0', .2, 0, 'lamp'); PALHA = Mat('c9a45a', .92)


def peixe(b, x, y, z, a, s, m):
    """A fish of the night's catch, on its side."""
    c, d = math.cos(a), math.sin(a); q = lambda u, v, w: (x + u * c - v * d, y + u * d + v * c, z + w); b.revolve([(0, -.5 * s), (.10 * s, -.32 * s), (.135 * s, -.05 * s), (.09 * s, .25 * s), (.03 * s, .42 * s)], m, 7, 'x' if abs(d) < .5 else 'y', (x, y, z + .07 * s)); t = q(.40 * s, 0, .07 * s); e1, e2 = q(.56 * s, .15 * s, .07 * s), q(.56 * s, -.15 * s, .07 * s); b.add([t, e1, e2], [(0, 1, 2), (2, 1, 0)], m)


def paneiro(b, x, y, z, r, h, L, cheio=ACAI):
    """Basket of plaited palm full of açaí."""
    n = 14 if L == 0 else 7; b.revolve([(r * .72, 0), (r * .95, h * .5), (r, h), (r * .88, h), (r * .84, h * .8)], PALHA, n, 'z', (x, y, z)); b.revolve([(r * .88, h * .84), (r * .5, h * 1.02), (0, h * 1.10)], cheio, n, 'z', (x, y, z)); L == 0 and [b.revolve([(r * f + .012, h * k - .015), (r * f + .022, h * k), (r * f + .012, h * k + .015)], MAD2, n, 'z', (x, y, z)) for k, f in ((.15, .79), (.5, .95), (.92, .99))]


def anel(b, q, z0, w, z1, m, L, baixo=None):
    """Roof between two rectangles, q outside and below, w inside and above; with an underside."""
    A = lambda r, z: [(-r[0], -r[1], z), (r[0], -r[1], z), (r[0], r[1], z), (-r[0], r[1], z)]; V = A(q, z0) + A(w, z1); b.add(V, [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], m); L < 2 and b.add([(x, y, z - .07) for x, y, z in V], [(4 + i, 4 + (i + 1) % 4, (i + 1) % 4, i) for i in range(4)], baixo or Mat('d8d2c2', .8))


# ------------------------------------------------------------------ the market of the four towers
def mercado_vp(L):
    """The iron market of the quay, open to visitors: four towers with roofs like fish scales, marble counters with the catch of the night, baskets of purple berries."""
    W, D, H = 36., 26., 6.4; P = Prefab(W + 5.4, D + 5.4, 18.4, seed=3); b, rg = P.b, P.rg; z = .18; b.box((0, 0, z / 2 - .32), (W + .8, D + .8, z + .56), CO); Fs = faces(b, W, D, 0, 0, z); GEL = Mat('dfeaf0', .15)
    for k, F in enumerate(Fs):
        n = 7 if k % 2 == 0 else 5; u = F.L / n; mid = n // 2; hs = [(u * i + .4, .02 if i == mid else 1.05, u * (i + 1) - .4, 5.2, (u - .8) / 2) for i in range(n) if (k % 2 == 0 or i != 0) and 0 < i < n - 1]
        F.wall(0, 0, F.L, H, hs, AZ_, L, .28, zs=(1.05,)); L < 2 and [moldura(F, h, AZ2, .16, .09, L, False, h[1] > .5) for h in hs]; [F.glaze(*h[:4], rg, L, .2, 4, 2, FE, .05, h[4], ty='loja') for h in hs if h[1] > .5]; L < 2 and (F.mould(0, F.L, H - .4, CORN, AZ2, False), F.box(0, 0, F.L, .5, 0, .07, CO2) if False else rodape(F, .5, CO2, .07, [(h[0], h[2]) for h in hs if h[1] < .5]), [F.box(u * i - .16, .5, u * i + .16, H - .4, 0, .10, AZ2) for i in range(1, n)])
        for h in hs:
            if h[1] < .5: L and F.rect(h[0], .02, h[2], h[3] - h[4] * .4, DARK, .015); P.sign(F, h[0] - .4, 5.35, h[2] + .4, 5.95, .14, 'nome') if k % 2 == 0 else None; k % 2 == 0 and F.box(h[0] - .5, 5.3, h[2] + .5, 6.0, 0, .11, Mat('2f5f7a', .5))
        if L == 0: I = Face(b, F.p(F.L, 0, -.32), -F.u, 0); I.wall(0, 0, F.L, H - .05, [(F.L - h[2], h[1], F.L - h[0], h[3], h[4]) for h in hs[::-1]], BR, 0, .02)
        d_ = [h for h in hs if h[1] < .5][0]
        for a, c in ((0, d_[0]), (d_[2], F.L)): q = F.p((a + c) / 2, 0, -.15); P.solid(q[0], q[1], 0, *((c - a, .4) if k % 2 == 0 else (.4, c - a)), H)
        q = F.p(F.L / 2, 0, -.15); P.solid(q[0], q[1], 5.2, *((u, .4) if k % 2 == 0 else (.4, u)), 1.4)
    # two tiers of zinc with a band of glass between them
    r1 = (W / 2 - 6.6, D / 2 - 5.2); anel(b, (W / 2 + .8, D / 2 + .8), H - .02, r1, H + 2.6, ESC[0], L); G_ = faces(b, 2 * r1[0], 2 * r1[1], 0, 0, H + 2.5); [Q.glass(Q.L * i / 2, 0, Q.L * (i + 1) / 2, 1.5, 0, GLT, 'liso', 10, 0, 1) for Q in G_ for i in range(2)]; L < 2 and [Q.box(0, 1.45, Q.L, 1.65, -.1, .1, AZ2) for Q in G_]; anel(b, (r1[0] + .8, r1[1] + .8), H + 4.0, (r1[0] - 3.4, .25), H + 6.6, ESC[0], L); P.solid(0, 0, H + .4, W - 3, D - 3, 1.6); P.solid(0, 0, H + 2, 2 * r1[0], 2 * r1[1], 3)
    if L < 2: b.tube([(-r1[0] + 3.4, 0, H + 6.65), (r1[0] - 3.4, 0, H + 6.65)], .12, AZ2, 6)
    for sx in (-1, 1): # the towers
        for sy in (-1, 1):
            c = (sx * W / 2, sy * D / 2, 0); R_ = 2.55; b.revolve([(R_ + .15, -.3), (R_ + .15, .7), (R_, .7), (R_, 9.0), (R_ + .28, 9.15), (R_ + .28, 9.55), (R_ + .55, 9.6), (R_ + .55, 9.8)], AZ_, 8, 'z', c); P.solid(c[0], c[1], 0, 4.7, 4.7, 9.8); P.solid(c[0], c[1], 9.8, 2.6, 2.6, 5)
            m = 11 if L == 0 else 5 if L == 1 else 3; pr = [(3.1 * (1 - t) ** 1.12 + .06, 9.8 + 7.0 * t) for t in np.linspace(0, 1, m + 1)]; [b.revolve([(pr[i][0] + (.10 if L == 0 else 0), pr[i][1]), (pr[i + 1][0], pr[i + 1][1] + .02)], ESC[i % 2], 8, 'z', c) for i in range(m)]; b.sphere((c[0], c[1], 16.95), .24, AZ2, 5, 8) if L < 2 else None; b.tube([(c[0], c[1], 16.8), (c[0], c[1], 18.4)], [.07, .02], FE, 5) if L < 2 else None
            if L < 2:
                for i in range(8): # slender arches with louvres on the outer sides
                    a = TAU * (i + .5) / 8; n_ = np.array((math.cos(a), math.sin(a))); t_ = np.array((-n_[1], n_[0])); r_ = R_ * math.cos(math.pi / 8)
                    if n_[0] * sx < -.3 and n_[1] * sy < -.3: continue
                    Q = Face(b, (c[0] + n_[0] * r_ - t_[0] * .55, c[1] + n_[1] * r_ - t_[1] * .55, 0), (t_[0], t_[1], 0), L); Q.box(0, 5.6, 1.1, 8.3, -.05, .20, AZ2); [Q.box(.12, 5.75 + .3 * j, .98, 5.95 + .3 * j, .15, .25, FE) for j in range(8)] if L == 0 else Q.box(.12, 5.75, .98, 8.15, .15, .22, FE); Q.box(.1, 1.6, 1.0, 4.4, -.05, .20, AZ2); Q.box(.2, 1.7, .9, 4.3, .15, .22, FE)
    for sx in (-1, 1): [(coluna_c(b, sx * r1[0], y, z, H + 2.3, .17, FE, L, 10), P.solid(sx * r1[0], y, 0, .45, .45, H + 2)) for y in (-r1[1], 0, r1[1])]
    for x in (-4.6, 4.6): [(coluna_c(b, x, sy * r1[1], z, H + 2.3, .17, FE, L, 10), P.solid(x, sy * r1[1], 0, .45, .45, H + 2)) for sy in (-1, 1)]
    if L == 0:
        nx, ny = 26, 19; [b.add([(-W / 2 + .3 + (W - .6) * i / nx, -D / 2 + .3 + (D - .6) * j / ny, z), (-W / 2 + .3 + (W - .6) * (i + 1) / nx, -D / 2 + .3 + (D - .6) * j / ny, z), (-W / 2 + .3 + (W - .6) * (i + 1) / nx, -D / 2 + .3 + (D - .6) * (j + 1) / ny, z), (-W / 2 + .3 + (W - .6) * i / nx, -D / 2 + .3 + (D - .6) * (j + 1) / ny, z)], [(0, 1, 2, 3)], (Mat('d9d4c6', .35), Mat('9ab0b4', .35))[(i + j) % 2]) for i in range(nx) for j in range(ny)]
        for x in np.linspace(-r1[0], r1[0], 5): b.tube([(x, -r1[1], H + 2.4), (x, r1[1], H + 2.4)], .06, FE, 5, caps=False); [b.tube([(x, s * r1[1], H + 2.4), (x, 0, H + 4.3)], .05, FE, 5, caps=False) for s in (-1, 1)]; b.tube([(x, -3.6, H + 2.4), (x, -3.6, 5.6)], .012, IRON, 3); b.revolve([(.05, .34), (.42, .02), (.40, 0), (.04, .28)], FE, 12, 'z', (x, -3.6, 5.3)); b.sphere((x, -3.6, 5.34), .12, LAMP_, 5, 8); b.tube([(x, 3.6, H + 2.4), (x, 3.6, 5.6)], .012, IRON, 3); b.revolve([(.05, .34), (.42, .02), (.40, 0), (.04, .28)], FE, 12, 'z', (x, 3.6, 5.3)); b.sphere((x, 3.6, 5.34), .12, LAMP_, 5, 8)
    PX = [Mat(c, .3, .25) for c in ('9fb0b8', 'c98a72', '7f98a4', 'd9c9a0', '5f7a86')]
    for i, x in enumerate((-13.2, -8.2, 8.2, 13.2)): # counters
        for y in (-5.4, 0, 5.4):
            b.box((x, y, z + .44), (3.4, 1.5, .88), BR, .03 if L == 0 else 0, 1); b.box((x, y, z + .93), (3.6, 1.7, .10), Mat('e6e4de', .2), .02 if L == 0 else 0, 1); P.solid(x, y, 0, 3.6, 1.7, 1.15); k = (i + int(y + 6)) % 3
            if L == 0:
                b.box((x, y, z + 1.0), (3.3, 1.4, .06), GEL, .02, 1)
                if k < 2: [peixe(b, x - 1.35 + .42 * q, y + (.32 if q % 2 else -.32), z + 1.03, math.pi / 2 + rg.uniform(-.12, .12), .62 + .3 * rg.random(), PX[(q + i) % 5]) for q in range(7)]
                else: [paneiro(b, x - 1.2 + .8 * (q % 4), y + (.35 if q // 4 else -.35), z + .98, .30, .34, 0, [ACAI, Mat('d9582a', .6), Mat('8fb03a', .6), ACAI][q % 4]) for q in range(8)]
    [paneiro(b, sx * (r1[0] - 6.2 + .75 * (q % 3)), sy * (8.6 + .72 * (q // 3)), z, .34, .46, L) for sx in (-1, 1) for sy in (-1, 1) for q in range(6 if L < 2 else 0)]; P.x['entra'] = 1; P.olho(*[(x, y, 2) for x in (-15, -10.7, -5, 0, 5, 10.7, 15) for y in (-9, 2.7, 9)]); [P.light((x, y, 5.2), 'ffe9c0', 13) for x in (-9, 9) for y in (-3.6, 3.6)]; P.light((0, -D / 2 - 3, 4), 'ffe2ac', 12); return P


# ------------------------------------------------------------------ the opera house
def teatro_nz(L):
    """Theatre of the rubber days, its hall open to visitors: an arcade with a terrace over it, tall columns along both sides, a hall of marble and mirrors behind the doors."""
    W, D = 26., 50.; z = .9; P = Prefab(W + 9, D + 9, 19, seed=5); b, rg = P.b, P.rg; y0 = -D / 2; b.box((0, 0, z / 2 - .2), (W + 7.6, D, z + .4), CO2, .04 if L == 0 else 0, 1); b.box((0, y0 - 2.4, z / 2 - .2), (W - 1, 4.8, z + .4), CO2); P.solid(0, 0, 0, W + 7.6, D, z); P.solid(0, y0 - 2.4, 0, W - 1, 4.8, z); arch.stairs(b, (0, y0 - 4.8 - 5 * .36, 0), (0, y0 - 4.8, z), W - 3, CO, 5); [P.solid(0, y0 - 4.8 - .36 * (i + .5), 0, W - 3, .36, z * (5 - i) / 5 - .02) for i in range(5)]
    H1, H = 7.4, 14.2; yc = y0 + 13; F = Face(b, (-W / 2, y0, z), (1, 0, 0), L); u = W / 7; po = [(u * i + u / 2 - .95, .02 if i in (1, 3, 5) else .9, u * i + u / 2 + .95, 4.9, .95) for i in range(7)]; J2 = [(u * i + u / 2 - .85, H1 + .35, u * i + u / 2 + .85, H1 + 4.6, .85) for i in range(7)]
    F.wall(0, 0, W, H, po + J2, ROSA, L, .34, zs=(H1,)); L < 2 and [moldura(F, h, BR, .2, .12, L, True, h[1] > .5) for h in po + J2]; [F.glaze(*h[:4], rg, L, .26, 2, 3, BR, .07, h[4]) for h in po + J2 if h[1] > .5]; L and [F.rect(h[0], .02, h[2], h[3] - .5, DARK, .01) for h in po if h[1] < .5]
    if L < 2: F.mould(0, W, H1 - .3, BAND, BR, False); F.mould(0, W, H - .5, CORN, BR, False); [F.box(u * i - .24, H1, u * i + .24, H - .5, 0, .14, BR) for i in range(8)]
    balaustra(F, 0, W, H, 1.1, BR, L); L < 2 and [pinha(b, F.p(u * i, H + 1.1, -.12), 1.0, BR, L) for i in (0, 1, 6, 7)]; F.box(W / 2 - 4.4, H, W / 2 + 4.4, H + 2.0, -.4, .06, ROSA, costas=True); F.box(W / 2 - 4.7, H + 1.95, W / 2 + 4.7, H + 2.25, -.45, .16, BR, costas=True); L < 2 and F.box(W / 2 - 3.9, H + .5, W / 2 + 3.9, H + 1.6, .06, .10, BR); P.sign(F, W / 2 - 3.7, H + .6, W / 2 + 3.7, H + 1.5, .13, 'nome')
    # the arcade and its terrace
    Q = Face(b, (-W / 2 + .5, y0 - 4.6, z), (1, 0, 0), L); w = W - 1; v = w / 5; ar = [(v * i + .55, 0, v * (i + 1) - .55, 5.6, (v - 1.1) / 2) for i in range(5)]; Q.wall(0, 0, w, H1 - .2, ar, BR, L, .7, zs=()); L < 2 and Q.mould(0, w, H1 - .6, CORN, BR, False); [P.solid(-W / 2 + .5 + v * i, y0 - 4.25, z, 1.1, .8, 6.4) for i in range(6)]
    if L < 2: B2 = Face(b, (W / 2 - .5, y0 - 3.9, z), (-1, 0, 0), L); B2.wall(0, 0, w, H1 - .2, ar, BR, L, .02); [Q.box(v * i - .3, .4, v * i + .3, 5.9, 0, .16, ROSA) for i in range(1, 5)]
    b.box((0, y0 - 2.3, z + H1 - .3), (W - .6, 5.0, .4), BR); b.add([(-W / 2 + .5, y0 - 3.9, z + H1 - .52), (W / 2 - .5, y0 - 3.9, z + H1 - .52), (W / 2 - .5, y0, z + H1 - .52), (-W / 2 + .5, y0, z + H1 - .52)], [(3, 2, 1, 0)], Mat('e8d9b4', .8)); balaustra(Q, 0, w, H1 - .1, 1.05, BR, L); [balaustra(Face(b, o, d, L), 0, 4.6, 0, 1.05, BR, L) for o, d in (((-W / 2 + .5, y0, z + H1 - .1), (0, -1, 0)), ((W / 2 - .5, y0 - 4.6, z + H1 - .1), (0, 1, 0)))]; P.solid(0, y0 - 2.3, z + H1 - .5, W - .6, 5, .4)
    for s in (-1, 1): S_ = Face(b, (s * (W / 2 - .5), y0 - 4.6 if s > 0 else y0, z), (0, s, 0), L); S_.wall(0, 0, 4.6, H1 - .2, [(.9, 0, 3.7, 5.2, 1.4)], BR, L, .5)
    # side galleries: ten columns each, a flat roof with urns
    for s in (-1, 1):
        x = s * (W / 2 + 2.9); ys = np.linspace(y0 + 3, D / 2 - 2, (10, 10, 6)[L]); G = Face(b, (s * W / 2, y0 if s > 0 else D / 2, z), (0, s, 0), L); nj = 9; gu = D / nj; hh = [(gu * (i + .5) - .7, .9, gu * (i + .5) + .7, 4.4, .7) for i in range(nj)] + [(gu * (i + .5) - .65, 6.0, gu * (i + .5) + .65, 8.6, .2) for i in range(nj)]; G.wall(0, 0, D, H, hh, ROSA, L, .24); [G.glaze(*h[:4], rg, L, .2, 2, 2, BR, .06, h[4]) for h in hh]; L < 2 and ([moldura(G, h, BR, .16, .08, L, False) for h in hh], G.mould(0, D, H - .5, CORN, BR, False)); balaustra(G, 0, D, H, 1.1, BR, L)
        for y in ys: coluna_c(b, x, y, z, 8.6, .42, BR, L, (16, 9, 6)[L]); P.solid(x, y, z, .9, .9, 8.6)
        b.box((s * (W / 2 + 1.7), (ys[0] + ys[-1]) / 2, z + 9.0), (3.8, ys[-1] - ys[0] + 1.6, .8), BR); L < 2 and b.box((s * (W / 2 + 1.75), (ys[0] + ys[-1]) / 2, z + 9.5), (4.2, ys[-1] - ys[0] + 2.0, .2), BR)
    B = Face(b, (W / 2, D / 2, z), (-1, 0, 0), L); B.wall(0, 0, W, H, [(3 + 5 * i, 1.2, 4.6 + 5 * i, 4.2, .2) for i in range(5)], ROSA, L, .2); [B.glaze(3 + 5 * i, 1.2, 4.6 + 5 * i, 4.2, rg, L, .16, 2, 2, BR, .06, .2) for i in range(5)]; balaustra(B, 0, W, H, 1.1, BR, L); telha(ROSA, b, W - 2.6, D - 4, z + H + .3, 3.6, TILE, 0, 1, .3, L, False)
    # the hall: marble, mirrors, a chandelier, a staircase that is roped off
    if L == 0:
        wi, di = W - 1.2, 11.4; yh = y0 + .36 + di / 2; interior(b, P, wi, di, z + .012, H1 - .5, L, [Mat('e8dfc8', .3), Mat('9a4a3a', .3)], Mat('f0dcb8', .85), Mat('f4eedc', .85), [(0, W / 2 - .6 + e * 2 * u - .95, W / 2 - .6 + e * 2 * u + .95, 4.6) for e in (1, 0, -1)], 1.0, yh); I = Face(b, (-wi / 2, yh + di / 2, z), (1, 0, 0), 0)
        for i in (0, 1, 3, 4): x = wi / 5 * (i + .5); I.box(x - 1.15, 1.3, x + 1.15, 5.4, -.01, .10, OURO); I.box(x - 1.0, 1.45, x + 1.0, 5.25, .10, .11, Mat('b9cdd2', .04, .95)); I.box(x - 1.3, .75, x + 1.3, .9, 0, .5, Mat('e6e4de', .2)); b.sphere(I.p(x, 1.15, .28), .16, BR, 8, 12); b.tube([I.p(x, .9, .28), I.p(x, 1.05, .28)], [.14, .08], BR, 8)
        for i in range(12): b.box(I.p(wi / 2, .1 + .2 * i, 2.9 - .24 * i), (4.2, .26, .22 + .02), Mat('e6e4de', .25), .01, 1)
        [b.tube([I.p(wi / 2 + s * 2.1, .2, 3.1), I.p(wi / 2 + s * 2.1, 1.1, 3.1)], .05, OURO, 8) for s in (-1, 1)]; b.tube([I.p(wi / 2 + 2.1 * e, 1.0 - .22 * (1 - e * e), 3.1) for e in np.linspace(-1, 1, 9)], .035, Mat('8a1f2a', .8), 6); I.rect(wi / 2 - 2.1, 2.5, wi / 2 + 2.1, 6.4, Mat('8a1f2a', .85), .03)
        for x in (-7.6, 0, 7.6): c = (x, yh, z + H1 - 2.2); b.tube([(x, yh, z + H1 - .5), c], .025, OURO, 5); [(b.tube([c, (x + r * .6 * math.cos(a), yh + r * .6 * math.sin(a), c[2] - .25), (x + r * math.cos(a), yh + r * math.sin(a), c[2] + .08)], .02, OURO, 4), b.sphere((x + r * math.cos(a), yh + r * math.sin(a), c[2] + .16), .055, LAMP_, 5, 6)) for r in ((.95, .55) if x == 0 else (.75,)) for a in np.arange(8) * TAU / 8]
        for x in (-9.6, -3.9, 3.9, 9.6): coluna_c(b, x, yh - 1.2, z, H1 - .5, .30, Mat('d9b79a', .25), 0, 16)
    [P.solid(x, y0 + .36 + 11.4 / 2 - 1.2, z, .7, .7, 6.5) for x in (-9.6, -3.9, 3.9, 9.6)]; P.solid(0, y0 + 10.6, z, 4.4, 2.8, 5)
    for a, c in ((0, po[1][0]), (po[1][2], po[3][0]), (po[3][2], po[5][0]), (po[5][2], W)): P.solid(-W / 2 + (a + c) / 2, y0 + .18, z, c - a, .4, H)
    P.solid(0, y0 + .18, z + 4.9, W, .4, H - 4.9); [P.solid(s * (W / 2 - .3), y0 + 6, z, .6, 12, H) for s in (-1, 1)]; P.solid(0, y0 + 6, z + H1 - .5, W, 12, H - H1 + .5); P.solid(0, (y0 + 12 + D / 2) / 2, z, W, D - 12, H + 1); P.x['entra'] = 1; P.olho(*[(x, y0 + y, z + 2) for x in (-11, -6.5, 0, 6.5, 11) for y in (2.2, 7.)]); [P.light((x, y0 + 6, z + 5), 'ffe2b0', 12) for x in (-7.6, 0, 7.6)]; P.light((0, y0 - 3, 5), 'ffe2ac', 12); return P


# ------------------------------------------------------------------ the fort
def canhao(b, x, y, z, a, L):
    """Bronze gun on its carriage, muzzle towards a."""
    c, s = math.cos(a), math.sin(a); q = lambda u, v, w: (x + u * c - v * s, y + u * s + v * c, z + w); BZ = Mat('3a4038', .5, .6); n = 12 if L == 0 else 6; b.tube([q(-1.0, 0, .72), q(-.9, 0, .74), q(.3, 0, .84), q(1.45, 0, .94), q(1.6, 0, .955)], [.12, .24, .20, .15, .18], BZ, n); L < 2 and b.sphere(q(-1.12, 0, .72), .09, BZ, 5, 7); [b.box(q(-.25, e * .30, .42), (1.7, .12, .42), MAD, .02 if L == 0 else 0, 1, rot=giro(0, 0, a)) for e in (-1, 1)]; L < 2 and [b.revolve([(0, -.05), (.30, -.05), (.30, .05), (0, .05)], MAD2, 10, 'y' if abs(c) > .7 else 'x', q(u, e * .44, .30)) for u in (-.75, .35) for e in (-1, 1)]


def forte_nz(L):
    """The fort where the city began: thick lime-washed walls with sentry boxes, guns that look at the river, a lawn. The gate is open."""
    W, D, h, t = 46., 38., 4.6, 2.6; P = Prefab(W + 5, D + 5, 9.5, seed=6); b, rg = P.b, P.rg; x1, y1 = W / 2, D / 2; b.add([(-x1, -y1, .05), (x1, -y1, .05), (x1, y1, .05), (-x1, y1, .05)], [(0, 1, 2, 3)], GRAMA); b.add([(-2, -y1, .08), (2, -y1, .08), (2, y1 - 9, .08), (-2, y1 - 9, .08)], [(0, 1, 2, 3)], Mat('c9b48c', .95))
    def muro(x0, y0, xa, ya, n, c0=1.3, c1=1.3): # one curtain: slanting outside, a walk on top, a parapet
        d = np.array((xa - x0, ya - y0)); l = np.linalg.norm(d); F = Face(b, (x0, y0, 0), (d[0] / l, d[1] / l, 0), L); F.b.add([F.p(-c0, -.3, 1.3), F.p(l + c1, -.3, 1.3), F.p(l, h, 0), F.p(0, h, 0)], [(0, 1, 2, 3)], CAL_); F.b.add([F.p(0, h, 0), F.p(l, h, 0), F.p(l, h, -t), F.p(0, h, -t)], [(0, 1, 2, 3)], PED); I = Face(b, F.p(l, 0, -t), -F.u, L); I.rect(0, 0, l, h, CAL_); [Q.rect(0, 0, t, h, CAL_) for Q in (Face(b, F.p(0, 0, -t), F.n, L), Face(b, F.p(l, 0, 0), -F.n, L))]; L < 2 and F.box(0, h - .25, l, h, -.02, .16, PED, ()); m = max(1, int(l / 2.6)); [F.box(l * (i + .5) / m - .82, h, l * (i + .5) / m + .82, h + .95, -.55, 0, CAL_, costas=True) for i in range(m)]; q = F.p(l / 2, 0, -t / 2 + .3); a = abs(F.u[0]) > .5; P.solid(q[0], q[1], 0, *((l, t + .6) if a else (t + .6, l)), h); q = F.p(l / 2, 0, -.27); P.solid(q[0], q[1], h, *((l, .55) if a else (.55, l)), .95)
    muro(-x1, -y1, -2.2, -y1, 0, 1.3, 0); muro(2.2, -y1, x1, -y1, 0, 0, 1.3); muro(x1, -y1, x1, y1, 1); muro(x1, y1, -x1, y1, 2); muro(-x1, y1, -x1, -y1, 3)
    G = Face(b, (-3.4, -y1 - .35, 0), (1, 0, 0), L); G.wall(0, 0, 6.8, 6.4, [(1.4, 0, 5.4, 4.3, 2.0)], CAL_, L, 2.4); G2 = Face(b, (3.4, -y1 + 2.05, 0), (-1, 0, 0), L); G2.wall(0, 0, 6.8, 6.4, [(1.4, 0, 5.4, 4.3, 2.0)], CAL_, L, .02); L < 2 and (moldura(G, (1.4, 0, 5.4, 4.3, 2.0), PED, .4, .16, L, True, False), G.mould(0, 6.8, 5.5, BAND, PED, False)); b.add([G.p(0, 6.4, 0), G.p(6.8, 6.4, 0), G.p(6.8, 6.4, -2.4), G.p(3.4, 7.7, 0), G.p(3.4, 7.7, -2.4), G.p(0, 6.4, -2.4)], [(0, 1, 3), (2, 5, 4), (1, 2, 4, 3), (5, 0, 3, 4)], CAL_); P.sign(G, 1.0, 4.75, 5.8, 5.4, .06, 'nome'); [P.solid(s * 2.7, -y1 + .85, 0, 1.4, 2.5, 6.4) for s in (-1, 1)]; P.solid(0, -y1 + .85, 4.3, 5, 2.5, 2.1)
    for sx in (-1, 1): # sentry boxes on the corners
        for sy in (-1, 1): c = (sx * (x1 - .1), sy * (y1 - .1), 0); n = 14 if L == 0 else 7; b.revolve([(.2, h - 1.6), (1.15, h - .1), (1.15, h + 2.5), (1.32, h + 2.55), (1.32, h + 2.75), (1.0, h + 3.4), (.45, h + 3.9), (0, h + 4.0)], CAL_, n, 'z', c); b.sphere((c[0], c[1], h + 4.15), .2, PED, 5, 8); P.solid(c[0], c[1], h, 2, 2, 3); L < 2 and [b.box((c[0] + 1.13 * math.cos(a), c[1] + 1.13 * math.sin(a), h + 1.5), (.12, .24, .8), DARK, 0, 1, rot=giro(0, 0, a)) for a in np.arange(8) * TAU / 8 + .2]
    # the battery towards the river: a platform with a ramp and six guns
    py = y1 - t - 3.2; b.box((0, py, .8), (W - 2 * t - .1, 6.2, 1.6), PED); P.solid(0, py, 0, W - 2 * t, 6.2, 1.6); b.add([(-3, py - 3.1, 1.6), (3, py - 3.1, 1.6), (3, py - 8.2, .06), (-3, py - 8.2, .06)], [(3, 2, 1, 0)], PED); [b.add([(s * 3, py - 3.1, 1.6), (s * 3, py - 8.2, .06), (s * 3, py - 3.1, .06)], [(0, 1, 2), (2, 1, 0)], PED) for s in (-1, 1)]; P.casco([(s * 3, y, zz) for s in (-1, 1) for y, zz in ((py - 3.1, 1.6), (py - 3.1, 0), (py - 8.3, 0))]); [(canhao(b, x, py + 1.0, 1.6, math.pi / 2, L), P.solid(x, py + .7, 1.6, 1.0, 2.6, 1.0)) for x in (-16.5, -10, -3.6, 3.6, 10, 16.5)]
    # the guard house and the flag
    hx, hy = -13.5, -8.; Fs = faces(b, 11, 6.4, hx, hy, .05); [Q.wall(0, 0, Q.L, 3.6, [(q, .02 if k == 0 and i == 1 else 1.0, q + 1.2, 2.5, 0) for i, q in enumerate(np.linspace(1.2, Q.L - 2.4, 3 if Q.L > 8 else 2))], CAL_, L, .18) for k, Q in enumerate(Fs)]; [(Q.door(q, .02, q + 1.2, 2.5, MAD, L, .14) if k == 0 and i == 1 else Q.glaze(q, 1., q + 1.2, 2.5, rg, L, .14, 2, 2, MAD, .06)) for k, Q in enumerate(Fs) for i, q in enumerate(np.linspace(1.2, Q.L - 2.4, 3 if Q.L > 8 else 2))]; telha(CAL_, b, 11, 6.4, 3.65, 1.9, TILE, hx, hy, .5, L, False); P.solid(hx, hy, 0, 11, 6.4, 4.4); b.tube([(9, -6, 0), (9, -6, 9.2)], [.09, .05], BR, 8 if L == 0 else 4); P.solid(9, -6, 0, .3, .3, 9)
    if L < 2: V = [(9 + .05 + .30 * i, -6 + .10 * math.sin(i * 1.3), zz) for zz in (9.0, 7.7) for i in range(7)]; b.add(V, [(i, i + 1, 8 + i, 7 + i) for i in range(6)] + [(7 + i, 8 + i, i + 1, i) for i in range(6)], Mat('c8322b', .8)); b.add([(9 + .05 + .30 * i, -6.02 + .10 * math.sin(i * 1.3), zz) for zz in (8.55, 8.15) for i in range(7)], [(i, i + 1, 8 + i, 7 + i) for i in range(6)], WHITE); b.add([(9 + .05 + .30 * i, -5.98 + .10 * math.sin(i * 1.3), zz) for zz in (8.55, 8.15) for i in range(7)], [(7 + i, 8 + i, i + 1, i) for i in range(6)], WHITE)
    for x, y in ((-6, -2), (7, 3), (14, -9)): [b.sphere((x + .26 * i - .26, y + .24 * j, .30 + .22 * k), .13, IRON, 5, 7) for k in range(2) for i in range(3 - k) for j in range(3 - k)] if L == 0 else None
    P.x['entra'] = 1; P.olho((0, -4, 2), (0, 3, 2)); P.light((0, -y1 - 3, 4), 'ffd9a0', 12); return P


# ------------------------------------------------------------------ the docks
def doca_nz(L):
    """Warehouse of the old docks, brought from England in pieces: iron columns, walls of glass, now with tables, copper vats and lamps. Open to visitors."""
    W, D, H = 17., 44., 6.2; P = Prefab(W + 2.4, D + 2.4, 11.6, seed=7); b, rg = P.b, P.rg; z = .16; V_ = Mat('e6b84a', .6, .1); TJ = Mat('8a4a34', .85); b.box((0, 0, z / 2 - .32), (W + .6, D + .6, z + .56), CO); Fs = faces(b, W, D, 0, 0, z); COB = Mat('c8743a', .25, .85)
    for k, F in enumerate(Fs):
        n = 3 if k % 2 == 0 else 9; u = F.L / n; ab = (1,) if k % 2 == 0 else (2, 6)
        for i in range(n):
            a, c = u * i, u * (i + 1)
            if i in ab: L and F.rect(a + .2, 0, c - .2, 4.2, DARK, 0)
            else: F.box(a + .15, 0, c - .15, .55, -.14, .06, TJ, costas=True); F.glass(a + .15, .55, c - .15, 4.3, 0, GLT, 'liso', 3, 0, 1); q = F.p((a + c) / 2, 0, -.05); P.solid(q[0], q[1], 0, *((u, .3) if k % 2 == 0 else (.3, u)), 5)
            if L < 2: F.box(a + .15, 4.2, c - .15, 4.36, -.08, .08, V_, costas=True); F.glass(a + .15, 4.36, c - .15, H - .4, 0, GLT, 'liso', 3, 0, 1); (L == 0 and i not in ab) and [F.box(a + .15 + (u - .3) * j / 3 - .03, .55, a + .15 + (u - .3) * j / 3 + .03, 4.2, -.05, .05, V_, costas=True) for j in (1, 2)]
        [F.box(u * i - .15, 0, u * i + .15, H, -.18, .14, V_, costas=True) for i in range(n + 1)]; F.box(0, H - .42, F.L, H, -.18, .16, V_, costas=True); q = F.p(F.L / 2, 0, -.05); P.solid(q[0], q[1], 4.4, *((F.L, .3) if k % 2 == 0 else (.3, F.L)), 2)
        if k % 2 == 0: # gable
            r = 4.0; F.b.add([F.p(0, H, 0), F.p(F.L, H, 0), F.p(F.L / 2, H + r, 0)], [(0, 1, 2), (2, 1, 0)], Mat('dfe7e0', .5)); L < 2 and ([F.b.tube([F.p(F.L / 2 + e * x, H + .1, .06), F.p(F.L / 2 + e * x, H + r * (1 - x / (F.L / 2)) - .05, .06)], .05, V_, 4) for x in (0, 2.6, 5.2) for e in (-1, 1)], F.box(F.L / 2 - 3.6, H + .35, F.L / 2 + 3.6, H + 1.25, .05, .14, Mat('2f5f7a', .5))); P.sign(F, F.L / 2 - 3.4, H + .42, F.L / 2 + 3.4, H + 1.18, .17, 'nome')
    for s in (-1, 1): # two slopes of zinc, seen from both sides
        q = [(s * (W / 2 + .7), -D / 2 - .7, H - .28), (s * (W / 2 + .7), D / 2 + .7, H - .28), (0, D / 2 + .7, H + 4.05), (0, -D / 2 - .7, H + 4.05)]; b.add(q, [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], Mat('8fa0a4', .5, .4)); b.add([(x, y, zz - .08) for x, y, zz in q], [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], MAD2); P.solid(s * W / 4, 0, H + 1.1, W / 2, D, 1.6)
    b.box((0, 0, H + 4.35), (1.8, D - 6, .7), V_); b.box((0, 0, H + 4.85), (2.4, D - 5.4, .14), Mat('8fa0a4', .5, .4))
    if L == 0:
        [b.add([(-W / 2 + .1 + (W - .2) * i / 28, -D / 2 + .1, z), (-W / 2 + .1 + (W - .2) * (i + 1) / 28, -D / 2 + .1, z), (-W / 2 + .1 + (W - .2) * (i + 1) / 28, D / 2 - .1, z), (-W / 2 + .1 + (W - .2) * i / 28, D / 2 - .1, z)], [(0, 1, 2, 3)], (MAD2, Mat('8a5a38', .6))[i % 2]) for i in range(28)]
        for y in np.linspace(-D / 2 + 4.9, D / 2 - 4.9, 8): b.tube([(-W / 2, y, H - .1), (W / 2, y, H - .1)], .07, V_, 5, caps=False); [b.tube([(s * W / 2, y, H - .1), (0, y, H + 3.9)], .07, V_, 5, caps=False) for s in (-1, 1)]; b.tube([(0, y, H - .1), (0, y, H + 3.9)], .04, V_, 4, caps=False); b.tube([(0, y, H - .1), (0, y, 4.4)], .012, IRON, 3); b.revolve([(.05, .40), (.48, .02), (.46, 0), (.04, .34)], COB, 14, 'z', (0, y, 4.0)); b.sphere((0, y, 4.06), .13, LAMP_, 5, 8)
    [mesa_p(b, P, s * 5.4, y, z, L, True, MAD2) for s in (-1, 1) for y in (-17.5, -13.2, -4.4, 0, 4.4)]
    for i in range(3): c = (-5.2 + 5.2 * i, 17.6, z); n = 18 if L == 0 else 8; b.revolve([(1.25, .5), (1.3, .6), (1.3, 2.9), (.9, 3.5), (.22, 3.8), (.2, 4.6), (0, 4.65)], COB, n, 'z', c); [b.tube([(c[0] + .9 * math.cos(a), c[1] + .9 * math.sin(a), z), (c[0] + .9 * math.cos(a), c[1] + .9 * math.sin(a), z + .6)], .06, ACO, 5) for a in np.arange(4) * TAU / 4 + .78] if L < 2 else None; P.solid(c[0], c[1], 0, 2.6, 2.6, 4)
    b.box((0, 13.4, z + .55), (11, .8, 1.1), MAD, .03 if L == 0 else 0, 1); b.box((0, 13.4, z + 1.13), (11.4, 1.0, .07), Mat('2a2420', .3)); P.solid(0, 13.4, 0, 11, .9, 1.3); L == 0 and [(b.tube([(x, 12.5, z), (x, 12.5, z + .72)], .035, ACO, 6), b.revolve([(0, .72), (.2, .72), (.2, .80), (0, .80)], Mat('8a1f2a', .7), 12, 'z', (x, 12.5, z))) for x in np.linspace(-4.6, 4.6, 7)]; P.x['entra'] = 1; P.olho(*[(x, y, 2) for x in (-2.6, 2.6) for y in (-19, -9, 2, 10)]); [P.light((0, y, 4.0), 'ffd9a0', 12) for y in (-15, -4, 7)]; P.light((0, -D / 2 - 3, 4), 'ffd9a0', 10); return P


def guind_nz(L):
    """Yellow crane of the quay, retired: it only watches the sunset now."""
    P = Prefab(6.4, 15, 15.5, seed=8); b = P.b; k = 7 if L == 0 else 4; [b.tube([(sx * 2.3, sy * 2.3, 0), (sx * 1.6, sy * 1.6, 5.4)], .20, AMA, k) for sx in (-1, 1) for sy in (-1, 1)]; [b.box((sx * 2.3, 0, .3), (.7, 5.6, .5), IRON) for sx in (-1, 1)]; L < 2 and [b.tube([(sx * 2.3, -2.3, .5), (sx * 1.6, 1.6, 5.2)], .08, AMA, 4) for sx in (-1, 1)]; b.box((0, 0, 5.6), (4.0, 4.0, .4), AMA); b.revolve([(1.5, 5.8), (1.5, 6.3), (0, 6.3)], IRON, 14 if L == 0 else 7, 'z', (0, 0, 0)); b.box((0, .6, 7.6), (2.6, 3.6, 2.6), AMA, .05 if L == 0 else 0, 1); b.box((0, .6, 9.0), (3.0, 4.0, .2), ACO); F = Face(b, (-1.3, -1.2, 6.3), (1, 0, 0), L); F.glass(.2, 1.0, 2.4, 2.2, .02, GL, 'liso', 2, 0, 1)
    J = [(0, -1., 8.2), (0, -11.8, 14.6)]; [b.tube([(e * .45, J[0][1], J[0][2]), (e * .12, J[1][1], J[1][2])], .09, AMA, k) for e in (-1, 1)]; b.tube([(0, -.6, 9.9), (0, -11.8, 14.7)], .07, AMA, k); L < 2 and [b.tube([(e * .45 * (1 - t), -1 - 10.8 * t, 8.2 + 6.4 * t), (0, -.6 - 11.2 * (t + .06), 9.9 + 4.8 * (t + .06))], .04, AMA, 3, caps=False) for t in np.linspace(.05, .9, 9) for e in (-1, 1)]; b.tube([(0, 1.6, 9.1), (0, .9, 12.4)], .10, AMA, k); b.tube([(0, .9, 12.4), (0, -11.6, 14.6)], .025, IRON, 3); b.tube([(0, -11.8, 14.5), (0, -11.8, 6.4)], .025, IRON, 3); b.box((0, -11.8, 6.2), (.3, .2, .5), IRON); b.box((0, 2.9, 7.4), (2.2, 1.2, 1.6), IRON); [P.solid(sx * 2.2, 0, 0, .8, 5.4, 5.4) for sx in (-1, 1)]; P.solid(0, .6, 5.4, 4, 4, 3.8); return P


# ------------------------------------------------------------------ houses with a lightning bolt
def caco(F, dentro, x0, z0, x1, z1, cs, L, rg, d=.03):
    """Mosaic of broken tiles that fills the shape `dentro`."""
    s = .36 if L == 0 else .8; nx, nz = max(1, int((x1 - x0) / s)), max(1, int((z1 - z0) / s)); j = lambda i, k: (x0 + (x1 - x0) * i / nx + (rg.uniform(-.13, .13) if 0 < i < nx else 0) * s * 2, z0 + (z1 - z0) * k / nz + (rg.uniform(-.13, .13) if 0 < k < nz else 0) * s * 2); G = [[j(i, k) for k in range(nz + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for k in range(nz):
            q = [G[i][k], G[i + 1][k], G[i + 1][k + 1], G[i][k + 1]]
            for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3])) if (i + k) % 2 else ((q[0], q[1], q[3]), (q[1], q[2], q[3])):
                c = np.mean(t, axis=0)
                if dentro(*c): F.b.add([F.p(*p, d) for p in t], [(0, 1, 2)], cs[int(rg.integers(0, len(cs)))])


def raio_nz(L, k):
    """House of the fifties with a butterfly parapet and a thunderbolt of broken tiles across the front."""
    w, d, pis = ((9.6, 12., 1), (11.2, 12., 1), (9.0, 12., 2))[k]; H0, H1 = 4.1, 3.4; alt = H0 + H1 * (pis - 1); P = Prefab(w, d, 0, seed=31 + k); b, rg = P.b, P.rg; Fs = faces(b, w, d); F = Fs[0]; CS = [[Mat(c, .35) for c in q.split()] for q in ('2f6fb5 f2c028 f4efe2 c8322b 1f8f5a', 'c8322b f4efe2 23202c f2b81c f07a1c', '1f8f7a f4efe2 2f6fb5 e8a0b0 f2d25a')][k]; ps = [(.9, .02, 2.1, 2.6, 0), (2.9, 1.0, w - 1.0, 2.6, 0)]; J = [(.9, H0 + 1., w * .45, H0 + 2.6, 0), (w * .55, H0 + 1., w - .9, H0 + 2.6, 0)] if pis > 1 else []
    F.wall(0, 0, w, alt, ps + J, WALL, L, .18); F.door(*ps[0][:4], TINTA_, L, .14, 2); [F.glaze(*h[:4], rg, L, .14, 4, 1, WHITE, .05, 0) for h in ps[1:] + J]; L < 2 and [moldura(F, h, BR, .10, .06, L, False, h[1] > .5) for h in ps + J]; T = [(0, 2.1), (w * .30, .75), (w * .38, .75), (w * .62, 1.5), (w, 2.6)] if k != 1 else [(0, 1.0), (w * .28, 1.0), (w * .36, 2.5), (w * .64, 2.5), (w * .72, 1.0), (w, 1.0)]; sil = lambda x: float(np.interp(x, [q[0] for q in T], [q[1] for q in T])); n = len(T); V = [F.p(x, alt + zz, e) for e in (0, -.22) for x, zz in [(0, 0), (w, 0)] + T[::-1]]; m = n + 2; b.add(V, [tuple(range(m)), tuple(range(m, 2 * m))[::-1]] + [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)], WALL); L < 2 and b.tube([F.p(x, alt + zz + .03, -.11) for x, zz in T], .10, BR, 5)
    # the bolt runs down from the parapet and along the front; a band of colour under the windows
    zg = lambda x: alt + .55 + sil(x) * .45 - .45 * ((x / w * 5) % 1); caco(F, lambda x, zz: abs(zz - zg(x)) < .42 and zz < alt + sil(x) - .15 and zz > alt - .55, .15, alt - .55, w - .15, alt + 2.5, CS, L, rg); caco(F, lambda x, zz: zz < .9 - .25 * ((x * 1.1) % 1) or abs(x - 2.5 - .35 * (((zz * 1.3) % 1) - .5)) < .24, 2.25, .08, w - .1, H0 - .5, CS, L, rg); L < 2 and (F.box(.5, 2.78, 2.5, 2.9, 0, 1.1, BR), [b.tube([F.p(2.35, 0, 1.0), F.p(2.35, 2.8, 1.0)], .04, ACO, 5) for _ in (0,)])
    [Q.rect(0, 0, d, alt, WALL) for Q in (Fs[1], Fs[3])]; hb, g = arch.rows(Fs[2], .6, w - .6, 3, 0, pis, H1, .9, 1.2, 1.1, rg, L) if hasattr(arch, 'rows') else rows(Fs[2], .6, w - .6, 3, 0, pis, H1, .9, 1.2, 1.1, rg, L); Fs[2].wall(0, 0, w, alt, hb, WALL, L, .12); g(); telha(WALL, b, w - .2, d - .5, alt, 1.3, TILE, 0, .2, .3, L, False); P.solid(0, 0, 0, w, d, alt + .6); L == 0 and [F.box(x, 0, x + .10, .9, 1.9, 1.98, BR, costas=True) for x in np.arange(2.6, w - .1, .32)]; P.h = alt + 2.8; return P


TINTA_ = Mat('ffffff', .6, 0, 'paint2') if False else MAD


# ------------------------------------------------------------------ boats, baskets, the shrine, the tree
def popo_nz(L, k=0):
    """Popopô, the little bus of the rivers: narrow hull, a striped awning, a bench on each side and an engine that says its own name."""
    P = Prefab(2.4, 9.6, 2.9, seed=11 + k); b = P.b; C = [(BR, '2f6fb5', 'c8322b'), (Mat('f2d25a', .5), '1f8f5a', 'c8322b'), (Mat('9fd0e0', .5), 'c8322b', 'f2c028')][k]; m1, m2 = Mat(C[1], .5), Mat(C[2], .5); H = casco_b(b, 4.5, 1.05, .52, .62, -.32, [C[0], m1, m2, m2], L); b.add([tuple(p + (0, 0, -.18)) for p in H[:, 0]] + [tuple(p + (0, 0, -.18)) for p in H[:, 8]], [(i, i + 1, len(H) + i + 1, len(H) + i) for i in range(len(H) - 1)] + [(len(H) + i, len(H) + i + 1, i + 1, i) for i in range(len(H) - 1)], MAD2)
    [b.tube([(s * .92, y, .5), (s * .88, y, 2.15)], .035, m1, 5 if L == 0 else 3) for s in (-1, 1) for y in (-2.6, -.6, 1.4, 3.4)]; n = 5; [b.add([(-1.12 + 2.24 * i / n, -3.0, 2.18 + .24 * math.sin(math.pi * i / n)), (-1.12 + 2.24 * (i + 1) / n, -3.0, 2.18 + .24 * math.sin(math.pi * (i + 1) / n)), (-1.12 + 2.24 * (i + 1) / n, 3.8, 2.18 + .24 * math.sin(math.pi * (i + 1) / n)), (-1.12 + 2.24 * i / n, 3.8, 2.18 + .24 * math.sin(math.pi * i / n))], [(0, 1, 2, 3), (3, 2, 1, 0)], (m2, C[0])[i % 2]) for i in range(n)]
    [b.box((s * .72, .2, .72), (.36, 5.0, .06), MAD2) for s in (-1, 1)]; b.box((0, 3.0, .72), (.7, .9, .7), m1, .03 if L == 0 else 0, 1); L < 2 and (b.tube([(0, 3.1, 1.05), (0, 3.1, 2.7)], .05, IRON, 5), b.tube([(0, 4.3, .6), (0, 4.9, .1), (0, 5.2, -.3)], .05, IRON, 5)); L == 0 and [b.revolve([(.16, -.05), (.24, -.04), (.24, .04), (.16, .05), (.16, -.05)], RUBB, 10, 'x', (s * 1.12, y, .32)) for s in (-1, 1) for y in (-1.6, 1.2)]; P.solid(0, .2, -.3, 2, 8.4, .9); return P


def panei_nz(L):
    """Açaí that has just come off the boat."""
    P = Prefab(2.6, 1.8, .9, seed=14); b = P.b; [paneiro(b, x, y, 0, .34, .48, L) for x, y in ((-.8, -.35), (0, -.42), (.8, -.3), (-.45, .36), (.42, .34))]; paneiro(b, 0, -.04, .47, .33, .46, L); P.solid(0, 0, 0, 2.2, 1.4, .8); return P


def berl_nz(L):
    """The glass shrine of the procession, covered with flowers, on its cart; ribbons of every colour hang from it."""
    P = Prefab(2.6, 4.2, 4.2, seed=15); b, rg = P.b, P.rg; b.box((0, 0, .75), (1.9, 3.2, .3), Mat('8a1f2a', .6), .04 if L == 0 else 0, 1); [b.revolve([(0, -.07), (.38, -.07), (.38, .07), (0, .07)], MAD, 14 if L == 0 else 7, 'x', (sx * .98, sy * 1.0, .38)) for sx in (-1, 1) for sy in (-1, 1)]; b.box((0, 0, 1.05), (1.7, 2.6, .3), OURO, .05 if L == 0 else 0, 1)
    [b.tube([(sx * .62, sy * .62, 1.2), (sx * .62, sy * .62, 2.9)], .06, OURO, 8 if L == 0 else 4) for sx in (-1, 1) for sy in (-1, 1)]; [Q.glass(0, 0, 1.24, 1.6, 0, GLT, 'liso', 1, 0, 0) for Q in faces(b, 1.24, 1.24, 0, 0, 1.25)]; b.revolve([(1.0, 2.9), (1.0, 3.02), (.72, 3.2), (.5, 3.55), (.18, 3.75), (0, 3.8)], OURO, 16 if L == 0 else 8, 'z', (0, 0, 0)); b.tube([(0, 0, 3.75), (0, 0, 4.2)], .035, OURO, 5); b.box((0, 0, 4.05), (.24, .05, .05), OURO)
    b.revolve([(.34, 0), (.30, .5), (.14, .82), (.12, .86), (0, .88)], Mat('f4efe2', .7), 14 if L == 0 else 7, 'z', (0, 0, 1.3)); b.revolve([(.36, 0), (.33, .5), (.17, .86), (.13, 1.02), (0, 1.12)], Mat('2f5fb0', .7), 14 if L == 0 else 7, 'z', (0, .05, 1.28)); b.sphere((0, -.06, 2.24), .10, Mat('d9a583', .7), 7, 10); b.revolve([(.12, 0), (.15, .10), (.05, .12), (0, .2)], OURO, 10, 'z', (0, -.02, 2.33))
    FL = [Mat(c, .8) for c in ('f4f1ea', 'e8408a', 'f2d25a', 'f4c0cf', 'c8322b')]
    for i in range(96 if L == 0 else 30 if L == 1 else 12): a = rg.uniform(0, TAU); r = rg.uniform(.95, 1.25); y = r * 1.35 * math.sin(a); x = r * .92 * math.cos(a); b.sphere((x, y, 1.22 + .28 * rg.random()), .10 if L == 0 else .2, FL[i % 5], 4, 6)
    if L < 2: [b.add([(x - .035, y, 2.92), (x + .035, y, 2.92), (x + .035 + .12 * math.sin(i), y - .25, 1.5), (x - .035 + .12 * math.sin(i), y - .25, 1.5)], [(0, 1, 2, 3), (3, 2, 1, 0)], FEST[i % 7]) for i, (x, y) in enumerate([(-.9 + .2 * i, -.95) for i in range(10)])]
    P.solid(0, 0, 0, 2.2, 3.4, 3.4); P.light((0, -1.6, 2.6), 'ffe8b8', 7); return P


def arv_mg(L):
    """Mango tree (Mangifera indica), a hundred years old and loaded: dense lanceolate pendulous leaves with coppery young flushes."""
    P = flora.tree(L, h=3.6, r=.46, l=3.0, depth=2, blob=2.55, cards=16, size=1.05, col='346224', col2='b86834', p2=.10, seed=21, spread=.78, up=.34, flat=.82, buttress=4, tile='lanceolate', tile2='lanceolate'); b, rg = P.b, R(7); MG = [Mat(c, .45) for c in ('e8b83a', 'd9702a', '9fae3a', 'c84a2a')]
    if L < 2:
        for i in range(34 if L == 0 else 12): a = rg.uniform(0, TAU); r = rg.uniform(1.2, 4.6); h = rg.uniform(4.0, 5.2) - .10 * r; x, y = r * math.cos(a), r * math.sin(a); b.tube([(x, y, h + .75), (x, y, h + .12)], .012, MAD, 3, caps=False); b.sphere((x, y, h), (.095, .085, .13), MG[i % 4], 6 if L == 0 else 4, 8 if L == 0 else 5)
    return P


def mangaf_nz(L):
    """One mango."""
    P = Prefab(.2, .2, .26, seed=22); P.x['air'] = 1; P.b.sphere((0, 0, .11), (.075, .068, .105), Mat('e8a83a', .45), 8 if L == 0 else 4, 12 if L == 0 else 6); P.b.sphere((.02, -.02, .14), (.062, .055, .075), Mat('c8502a', .45), 7 if L == 0 else 4, 10 if L == 0 else 5); P.b.tube([(0, 0, .21), (.01, 0, .26)], .007, MAD, 4); return P


def bufalo_s(L):
    """Patrol car of the island: four legs, all-terrain, with the blanket of the police."""
    P = gado(L, 'bufalo'); b = P.b; e = 2.32; AZP = Mat('1f3a6a', .9); A = lambda y0, y1, f, zf=0: np.array([[(.150 * e * math.sin(a) * 1.03 * f, y, .430 * e + .160 * e * math.cos(a) * f + zf) for a in np.linspace(-1.5, 1.5, 13 if L == 0 else 5)] for y in np.linspace(y0, y1, 5 if L == 0 else 3)]); b.grid(A(-.20 * e, .13 * e, 1.02), Mat('f2c028', .85), flip=True); b.grid(A(-.185 * e, .115 * e, 1.045), AZP, flip=True); b.sphere((0, -.03 * e, .605 * e), (.105 * e, .13 * e, .035 * e), Mat('4a2f1f', .7), 6 if L == 0 else 4, 12 if L == 0 else 6); b.tube([(-.10 * e, .10 * e, .62 * e), (0, .115 * e, .665 * e), (.10 * e, .10 * e, .62 * e)], .035, Mat('4a2f1f', .7), 6); [b.tube([(s * .15 * e, -.05, .56 * e), (s * .165 * e, -.05, .34 * e)], .015, Mat('2a1a12', .8), 4) for s in (-1, 1)]
    if L == 0: [text(b, 'PATRULHA 07', .15, WHITE, M4(np.c_[[0, s, 0], [0, 0, 1], [s, 0, 0]], (s * .170 * e, -.06, .452 * e))) for s in (-1, 1)]
    return P


def banca_nz(L):
    """Stall of the herb sellers: baths to bring luck, love and customers, in rows of little bottles."""
    P = Prefab(3.4, 1.9, 2.7, seed=17); b, rg = P.b, P.rg; b.box((0, 0, .45), (3.0, 1.1, .9), Mat('c8322b', .85), .02 if L == 0 else 0, 1); b.box((0, 0, .93), (3.2, 1.3, .06), MAD2); [b.tube([(sx * 1.55, sy * .75, 0), (sx * 1.55, sy * .75, 2.45 + (.2 if sy > 0 else 0))], .035, MAD, 5 if L == 0 else 3) for sx in (-1, 1) for sy in (-1, 1)]; n = 6; [b.add([(-1.75 + 3.5 * i / n, -.98, 2.4), (-1.75 + 3.5 * (i + 1) / n, -.98, 2.4), (-1.75 + 3.5 * (i + 1) / n, .95, 2.72), (-1.75 + 3.5 * i / n, .95, 2.72)], [(0, 1, 2, 3), (3, 2, 1, 0)], (Mat('1f8f5a', .85), WHITE)[i % 2]) for i in range(n)]
    CS = [Mat(c, .15, 0) for c in ('d9402f', 'f0b429', '2f9f5a', '3f8fd0', 'c94fa0', 'e8e2d0', '7a4fb0')]
    if L < 2:
        for r in range(4 if L == 0 else 2): zz = 2.12 - .30 * r; b.tube([(-1.5, .62, zz + .17), (1.5, .62, zz + .17)], .008, MAD, 3); [(b.tube([(x, .62, zz), (x, .62, zz + .11), (x, .62, zz + .13), (x, .62, zz + .18)], [.032, .032, .013, .013], CS[(i * 3 + r * 2) % 7], 6 if L == 0 else 4)) for i, x in enumerate(np.linspace(-1.42, 1.42, 19 if L == 0 else 9))]
        for i, x in enumerate(np.linspace(-1.3, 1.3, 7)): (paneiro(b, x, -.25, .96, .19, .20, L, [Mat('4f8a3a', .9), Mat('8a5a34', .9), ACAI, Mat('d9582a', .7)][i % 4]) if i % 2 == 0 else b.revolve([(0, 0), (.10, 0), (.11, .16), (.05, .2), (.06, .26)], CS[i % 7], 8, 'z', (x, -.2, .96)))
        [b.sphere((x, .35, 1.12), (.16, .14, .18), Mat(('3f7a34', '5f9a44', '7a8a3a')[i % 3], .95), 5, 7) for i, x in enumerate(np.linspace(-1.3, 1.3, 8))]
    P.solid(0, 0, 0, 3.2, 1.4, 2.4); P.sign(Face(b, (-1.5, -.99, 2.02), (1, 0, 0), L), .2, 0, 2.8, .36, .02, 'feira') if False else None; return P


REG = dict(mercado_vp=mercado_vp, teatro_nz=teatro_nz, forte_nz=forte_nz, doca_nz=doca_nz, guind_nz=guind_nz, **{f'raio_{"abc"[k]}': (lambda k: lambda L: raio_nz(L, k))(k) for k in range(3)}, **{f'popo_{"abc"[k]}': (lambda k: lambda L: popo_nz(L, k))(k) for k in range(3)}, panei_nz=panei_nz, berl_nz=berl_nz, arv_mg=arv_mg, mangaf_nz=mangaf_nz, bufalo=lambda L: gado(L, 'bufalo'), bufalo_b=lambda L: gado(L, 'bufalo', True), bufalo_s=bufalo_s, banca_nz=banca_nz, placa_nz=placa_d, barca_nz=catam_b, acai_nz=PLANTAS['acai'], sama_nz=PLANTAS['sama'], basil_nz=lambda L: barroca(L, Mat('f3ebd9', .85), 14., 38., 13., 9, 'agulha', True, Mat('d9b07a', .85)),
    **{f'azn_{"abcd"[k]}': (lambda k: lambda L: azul(L, 71 + k, (9.4, 11.6, 8.2, 10.4)[k], 12.5, (2, 2, 3, 1)[k], (3, 4, 3, 4)[k], (1, 3, 0, 2)[k], ('platibanda', 'beiral', 'platibanda', 'platibanda')[k], ('cada', 'longa', 'cada', 'cada')[k], False, 4.5, 4.0))(k) for k in range(4)})
if __name__ == '__main__': arch.run(REG)
