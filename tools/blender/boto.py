"""Barra do Boto: opera house with a dome of coloured tiles, iron market, river boats full of hammocks, floating houses, the round straw house, a tower above the forest, the pink dolphin and the two oxen of the festival."""
from comum import *
from ouroalto import balaustrada
from templos import VITR
from props import mv
import feira as Fe

ROSA = Mat('d98b80', .84); ROSA2 = Mat('c9786d', .86); BCO = Mat('f3eee4', .7); BCO2 = Mat('e4dccc', .75); OURO = Mat('d9a63a', .32, .85); VELU = Mat('8c1f2a', .9); VELU2 = Mat('6e1620', .9); MARM = Mat('e6dfd2', .28); PRETO = Mat('1b1c1e', .5)
TV, TA, TZ, TB = Mat('1f8f55', .28), Mat('f0bf2e', .28), Mat('1f5fb0', .28), Mat('f2efe4', .3); FERR = Mat('2f6b57', .5, .35); FERR2 = Mat('244f42', .55, .35); TIJ = Mat('b4634a', .92); PALHA = Mat('a98d55', .97); PALHA2 = Mat('9a7f4a', .97); PALHA3 = Mat('b69a60', .97); TORA = Mat('5b4030', .95)
TAU = 2 * math.pi


def coluna_c(b, x, y, z, h, r, m, L, n=None):
    """Round column with base and capital."""
    n = n or [12, 7, 5][L]; b.revolve([(r * 1.5, 0), (r * 1.5, .15), (r * 1.24, .16), (r * 1.24, .3), (r * 1.02, .31), (r * .87, h - .5), (r * 1.06, h - .49), (r * 1.06, h - .4), (r * .9, h - .39), (r * 1.36, h - .15), (r * 1.55, h - .14), (r * 1.55, h)] if L == 0 and r > .14 else [(r * 1.4, 0), (r, .3), (r * .88, h - .4), (r * 1.5, h - .1), (r * 1.5, h)] if L == 1 else [(r * 1.2, 0), (r * 1.2, h)], m, n, 'z', (x, y, z))


def balaustra(F, x0, x1, z, h, m, L, d0=-.24, d1=0.):
    """Light balustrade for long terraces: wide spacing, few facets."""
    if L: F.box(x0, z, x1, z + h, d0, d1, m, ()); return
    F.box(x0, z, x1, z + .16, d0, d1, m, ()); F.box(x0, z + h - .16, x1, z + h, d0 - .03, d1 + .04, m, ()); n = max(1, int((x1 - x0) / .46)); c = (d0 + d1) / 2; [F.b.revolve([(.07, .16), (.045, .26), (.105, .45), (.05, .72), (.075, h - .16)], m, 5, 'z', F.p(x0 + (x1 - x0) * (i + .5) / n, z, c)) for i in range(n)]


def teatro_o(L):
    """Opera house of the rubber years: pink walls, white columns, a horseshoe of gilded boxes inside and a dome of green, yellow, blue and white tiles. Open to visitors."""
    P = Prefab(46, 74, 37, seed=3); b, rg = P.b, P.rg; z0 = 1.8; z1 = z0 + .1
    # terrace with its balustrade and a wide stair
    X, Yf, Yb = 21., -33., 31.; b.box((0, (Yf + Yb) / 2, z0 / 2), (2 * X, Yb - Yf, z0), GRAN, .05, 1); b.box((0, (Yf + Yb) / 2, z0 + .02), (2 * X + .3, Yb - Yf + .3, .16), GRAND); P.solid(0, (Yf + Yb) / 2, 0, 2 * X, Yb - Yf, z1)
    nd = 10; stairs(b, (0, Yf - 4.4, 0), (0, Yf, z1), 13., GRAN, nd); [P.solid(0, Yf - 4.4 + 4.4 * (i + .5) / nd, 0, 13., 4.4 / nd, z1 * (i + 1) / nd) for i in range(nd)]
    for s in (-1, 1): b.box((s * 7.2, Yf - 2.2, 1.1), (1.2, 4.6, 2.2), GRAN, .06, 1); P.solid(s * 7.2, Yf - 2.2, 0, 1.2, 4.6, 2.2); b.revolve([(.5, 0), (.5, .1), (.2, .25), (.14, .5), (.16, 2.4), (.3, 2.6), (.3, 2.7), (0, 2.7)], FERR2, 10 if L == 0 else 6, 'z', (s * 7.2, Yf - 3.6, 2.2)); b.sphere((s * 7.2, Yf - 3.6, 5.2), .34, LAMP, 6, 8); P.light((s * 7.2, Yf - 3.6, 5.2), 'ffe6b8', 11)
    for Q, a, c in ((Face(b, (-X, Yf, z1), (1, 0, 0), L), 0, X - 7.8), (Face(b, (-X, Yf, z1), (1, 0, 0), L), X + 7.8, 2 * X), (Face(b, (X, Yf, z1), (0, 1, 0), L), 0, Yb - Yf), (Face(b, (X, Yb, z1), (-1, 0, 0), L), 0, 2 * X), (Face(b, (-X, Yb, z1), (0, -1, 0), L), 0, Yb - Yf)): balaustra(Q, a, c, 0, .95, BCO, L); p = Q.p((a + c) / 2, 0, -.12); l = c - a; P.solid(p[0], p[1], z1, abs(Q.u[0]) * l + abs(Q.u[1]) * .3, abs(Q.u[1]) * l + abs(Q.u[0]) * .3, .95)
    # ---- foyer block: arches below, a loggia of columns above, a curved pediment
    w, y0, y1 = 30., -28., -14.; h1, h2 = 6.4, 13.4; F, Rr, Bk, Lf = faces(b, w, y1 - y0, 0, (y0 + y1) / 2, z1); cen = [(15 + (i - 2) * 3.3 - 1.15, 0, 15 + (i - 2) * 3.3 + 1.15, 5.0, 1.15) for i in range(5)]; lat = [(2.0, .9, 3.9, 4.6, .95), (w - 3.9, .9, w - 2.0, 4.6, .95)]
    F.wall(0, 0, w, h1, cen + lat, ROSA, L, .55); up = [(a - .02, h1 + 1.0, c + .02, h1 + 5.0, 1.1) for a, _, c, _, _ in cen]; F.wall(0, h1, w, h2, up + [(a, h1 + 1.0, c, h1 + 4.7, .95) for a, _, c, _, _ in lat], ROSA, L, .4)
    for i, (a, z, c, t, r) in enumerate(cen):
        if i in (1, 2, 3):
            if L: F.rect(a, z, c, t, DARK, .02)
            else: [Face(b, F.p(a if s < 0 else c, 0, -.5), (0, 1, 0) if s < 0 else (0, 1, 0), 0).box(0, 0, 1.05, t - r, -.03, .03, WOODD) for s in (-1, 1)]
        else: F.door(a, z, c, t, WOODD, L, .4, 3, r)
    for a, z, c, t, r in lat + up + [(a, h1 + 1.0, c, h1 + 4.7, .95) for a, _, c, _, _ in lat]: F.glaze(a, z, c, t, rg, L, .3, 2, 3, BCO, .07, r, GL, BCO)
    if L == 0: [F.b.tube([F.p((a + c) / 2 + ((c - a) / 2 + .16) * math.cos(q), t - r + ((c - a) / 2 + .16) * math.sin(q), .05) for q in np.linspace(0, math.pi, 11)], .11, BCO, 5) for a, z, c, t, r in cen + lat + up]
    F.box(0, 0, w, .8, 0, .12, GRAN) if L else [F.box(a, 0, c, .8, 0, .12, GRAN) for a, c in zip([0] + [q[2] for q in cen], [q[0] for q in cen] + [w])]
    xs = [0.5, 5.4] + [15 + (i - 2.5) * 3.3 for i in range(6)] + [w - 5.4, w - .5]
    for x in xs: F.box(x - .42, 0, x + .42, h1 - .5, 0, .28, BCO) if L < 2 else None
    # balcony in front of the loggia: slab, balustrades, columns
    F.box(4.6, h1 - .35, w - 4.6, h1 + .1, 0, 2.3, BCO, ()); P.solid(0, y0 - 1.1, z1 + h1 - .35, w - 9.2, 2.3, .5); balaustrada(F, 5.4, w - 5.4, h1 + .1, .95, BCO, L, 1.95, 2.2) if L < 2 else F.box(5.4, h1, w - 5.4, h1 + 1, 1.9, 2.1, BCO)
    for x in xs[1:-1]: p = F.p(x, 0, 1.75); coluna_c(b, p[0], p[1], z1 + h1 + .1, h2 - h1 - .7, .3, BCO, L); (coluna_c(b, p[0], p[1], z1, h1 - .35, .34, BCO, L), P.solid(p[0], p[1], z1, .8, .8, h1)) if x in (xs[1], xs[2], xs[7], xs[8]) else None
    F.box(3.6, h2 - .6, w - 3.6, h2 + .5, 0, 2.4, BCO, ())
    PROF = [(0, 0), (.25, .05), (.3, .3), (.55, .45), (.62, .8), (.1, .85)]
    for Q in (F, Rr, Lf): Q.mould(0, Q.L, h2 - .4, PROF, BCO) if L < 2 else Q.box(0, h2 - .3, Q.L, h2 + .4, 0, .5, BCO); Q.mould(0, Q.L, h1 - .3, [(0, 0), (.2, .05), (.28, .35), (.05, .4)], BCO) if L < 2 else None
    # pediment: a curve that rises to a bust of music
    n = 24 if L == 0 else 12; T_ = np.linspace(-1, 1, n + 1); crv = [(15 + 11.2 * t, h2 + .5 + 1.3 + 3.6 * max(0, math.cos(t * math.pi * .5)) ** .8 * (1 if abs(t) < .62 else 1) - .9 * (abs(t) > .97)) for t in T_]
    for d, m, fl in ((2.0, ROSA, False), (1.4, ROSA, True)): b.add([F.p(x, h2 + .5, d) for x, _ in crv] + [F.p(x, z, d) for x, z in crv], [(i, i + 1, n + 2 + i, n + 1 + i) if not fl else (n + 1 + i, n + 2 + i, i + 1, i) for i in range(n)], m)
    G = np.array([[F.p(x, z + dz, d) for d, dz in ((1.3, 0), (1.3, .35), (2.35, .35), (2.35, 0), (1.3, 0))] for x, z in crv]); b.grid(G, BCO)
    if L < 2:
        c = F.p(15, h2 + 3.0, 2.0); b.revolve([(1.25, 0), (1.25, .18), (1.05, .22), (0, .1)], BCO, 20 if L == 0 else 10, 'y', (c[0], c[1] - .02, c[2]))
        for s in (-1, 1): # lyre and masks
            b.tube([F.p(15 + s * .12, h2 + 2.35, 2.25), F.p(15 + s * .55, h2 + 2.7, 2.25), F.p(15 + s * .38, h2 + 3.2, 2.25), F.p(15 + s * .62, h2 + 3.75, 2.25)], .07, OURO, 6); b.sphere(F.p(15 + s * 3.6, h2 + 2.1, 2.05), (.5, .16, .62), BCO, 7, 10); b.tube([F.p(15 + s * 3.6 - .24, h2 + (1.95 if s < 0 else 1.8), 2.24), F.p(15 + s * 3.6, h2 + (1.8 if s < 0 else 1.95), 2.26), F.p(15 + s * 3.6 + .24, h2 + (1.95 if s < 0 else 1.8), 2.24)], .04, DARK, 5); [b.sphere(F.p(15 + s * 3.6 + e, h2 + 2.25, 2.22), .07, DARK, 4, 6) for e in (-.17, .17)]
        b.tube([F.p(14.5, h2 + 3.3, 2.25), F.p(15.5, h2 + 3.3, 2.25)], .05, OURO, 5); [b.tube([F.p(15 + e, h2 + 2.45, 2.25), F.p(15 + e, h2 + 3.3, 2.25)], .018, OURO, 4) for e in (-.18, 0, .18)]
        P.cards = __import__('esculturas').junta(*[__import__('esculturas').virtude(k, max(L, 1), 2.6, F.p(x, h2 + .85, 1.2)[2], tuple(F.p(x, h2 + .85, 1.2)[:2])) for k, x in ((2, 2.0), (1, w - 2.0))]) if L < 2 else None
    P.sign(F, 9.5, h1 - 1.12, 20.5, h1 - .42, 2.33, 'nome')
    for Q, l in ((Rr, y1 - y0), (Lf, y1 - y0)):
        ho = [(l * (i + .5) / 3 - .95, .9, l * (i + .5) / 3 + .95, 4.6, .95) for i in range(3)]; hu = [(a, h1 + 1.0, c, h1 + 4.7, r) for a, _, c, _, r in ho]; Q.wall(0, 0, l, h2, ho + hu, ROSA, L, .3, zs=(h1,)); [Q.glaze(*q[:4], rg, L, .22, 2, 3, BCO, .07, q[4], GL, BCO) for q in ho + hu]; [Q.box(l * i / 3 - .4 if i else 0, 0, l * i / 3 + .4 if i < 3 else l, h2 - .4, 0, .24, BCO) for i in range(4)] if L < 2 else None
    flat_roof(b, w, y1 - y0, z1 + h2 + .4, rg, L, 0, (y0 + y1) / 2, .3, BCO, 0); P.solid(0, y0 + .28, z1 + 5.0, w, .56, h2 - 5.0)
    for a, c in zip([0, cen[1][2], cen[2][2], cen[3][2]], [cen[1][0], cen[2][0], cen[3][0], w]): P.solid(-15 + (a + c) / 2, y0 + .28, z1, c - a, .56, 5.2)
    [P.solid(s * 14.75, (y0 + y1) / 2, z1, .5, y1 - y0, h2) for s in (-1, 1)]
    # ---- hall block with its verandas, then the taller stage house
    yh0, yh1, hh = -14., 13., 14.2; yb1, hb = 27., 18.6
    for x, u in ((17., 1), (-17., -1)):
        Q = Face(b, (x, yh0, z1), (0, 1, 0), L) if u > 0 else Face(b, (x, yh1, z1), (0, -1, 0), L); l = yh1 - yh0; ho = [(l * (i + .5) / 6 - 1.2, 0, l * (i + .5) / 6 + 1.2, 5.0, 1.2) for i in range(6)]; hu = [(l * (i + .5) / 6 - .95, h1 + 1, l * (i + .5) / 6 + .95, h1 + 4.7, .95) for i in range(6)]; Q.wall(0, 0, l, hh, ho + hu, ROSA, L, .3, zs=(h1,)); [Q.door(*q[:4], WOODD, L, .24, 3, q[4]) if i in (1, 4) else Q.glaze(*q[:4], rg, L, .22, 2, 4, BCO, .07, q[4], GL) for i, q in enumerate(ho)]; [Q.glaze(*q[:4], rg, L, .22, 2, 3, BCO, .07, q[4], GL, BCO) for q in hu]
        if L < 2: [Q.box(max(0, l * i / 6 - .4), 0, min(l, l * i / 6 + .4), hh - .4, 0, .26, BCO) for i in range(7)]; Q.mould(0, l, hh - .4, PROF, BCO); Q.mould(0, l, h1 - .3, [(0, 0), (.2, .05), (.28, .35), (.05, .4)], BCO); balaustra(Q, 0, l, hh + .4, .95, BCO, L)
        else: Q.box(0, hh - .3, l, hh + 1.2, -.2, .4, BCO)
        if L < 2: I = Face(b, Q.p(l, 0, -.3), -Q.u, L); I.wall(0, 0, l, 12.42, [(l - c, z, l - a, t, r) for a, z, c, t, r in ho + hu], Mat('efe3cb', .8), L, .02); I.box(0, 0, l, .3, 0, .04, WOOD) if L else None; [I.door(l - c, z, l - a, t, WOODD, L, .04, 3, r) for i, (a, z, c, t, r) in enumerate(ho) if i in (1, 4)]
        P.olho(*[(u * 15.2, y, z1 + 1.7) for y in (-11., -5., 1., 7., 11.5)], *[(u * x_, y, z1 + 1.7) for x_, y in ((2., -25.), (11., -21.), (2., -16.), (2., -8.), (7., -1.), (3., 6.), (6., 15.))]); P.solid(u * 16.7, (yh0 + yh1) / 2, z1, .6, l, hh)
        e = Face(b, (15. if u > 0 else -17., yh0, z1), (1, 0, 0), L); e.rect(0, 0, 2, hh, ROSA); e.mould(0, 2, hh - .4, PROF, BCO) if L < 2 else None; Face(b, (17. if u > 0 else -16., yh1, z1), (-1, 0, 0), L).rect(0, 0, 1, hh + .4, ROSA)
    e = Face(b, (-17., yh0, z1), (1, 0, 0), L); e.rect(0, h2 - .6, 34., hh + .4, BCO, .01); e.box(0, hh, 34., hh + 1.35, -.24, .02, BCO, ()) if L < 2 else None # parapet towards the lower roof of the foyer
    b.add([(-16.8, yh0, z1 + hh + .4), (16.8, yh0, z1 + hh + .4), (16.8, yh1, z1 + hh + .4), (-16.8, yh1, z1 + hh + .4)], [(0, 1, 2, 3)], ROOF); P.solid(0, (yh0 + yh1) / 2, z1 + 13.2, 33, yh1 - yh0, 1.6)
    F2, R2, B2, L2 = faces(b, 32., yb1 - yh1, 0, (yh1 + yb1) / 2, z1)
    for Q in (R2, B2, L2):
        l = Q.L; m = max(2, round(l / 4.2)); ho = [(l * (i + .5) / m - .8, z, l * (i + .5) / m + .8, z + 3.2, .8) for i in range(m) for z in (1.2, h1 + 1.2)]; Q.wall(0, 0, l, hb, ho, ROSA, L, .3, zs=(h1,)); [Q.glaze(*q[:4], rg, L, .22, 2, 3, BCO, .07, q[4], GL, BCO) for q in ho]
        if L < 2: [Q.box(max(0, l * i / m - .36), 0, min(l, l * i / m + .36), hb - .4, 0, .24, BCO) for i in range(m + 1)]; Q.mould(0, l, hb - .4, PROF, BCO); Q.mould(0, l, h1 - .3, [(0, 0), (.2, .05), (.28, .35), (.05, .4)], BCO)
    F2.rect(0, hh, 32., hb, ROSA); F2.mould(0, 32., hb - .4, PROF, BCO) if L < 2 else None; flat_roof(b, 32., yb1 - yh1, z1 + hb + .4, rg, L, 0, (yh1 + yb1) / 2, .5, BCO, 0); P.solid(0, yb1 - .3, z1, 32., .6, hb); [P.solid(s * 15.7, (yh1 + yb1) / 2, z1, .6, yb1 - yh1, hb) for s in (-1, 1)]; P.solid(0, (yh1 + yb1) / 2, z1 + hb - 1, 32., yb1 - yh1, 1.4)
    # ---- the dome
    yc, zd = -1.5, z1 + hh + .4; R0 = 10.4; k = [32, 16, 8][L]; b.box((0, yc, zd + .8), (24., 24., 1.6), BCO2 if L else ROSA, .06, 1)
    b.revolve([(R0 + .5, 1.6), (R0 + .5, 2.0), (R0, 2.1), (R0, 4.6), (R0 + .35, 4.8), (R0 + .5, 5.2), (R0 - .1, 5.25)], BCO, k, 'z', (0, yc, zd)); P.solid(0, yc, zd, 20, 20, 5); P.solid(0, yc, zd + 5, 15, 15, 5); P.solid(0, yc, zd + 10, 8, 8, 4)
    for i in range(16 if L < 2 else 0): a = TAU * (i + .5) / 16; u = (-math.sin(a), math.cos(a), 0); c = np.array((R0 * math.cos(a), R0 * math.sin(a) + yc, zd + 2.35)); q = Face(b, c - np.array(u) * .75, u, L); q.glaze(0, 0, 1.5, 2.0, rg, 1, .02, 2, 1, BCO, .06); q.box(-.2, -.15, 1.7, 0, 0, .3, BCO)
    ng, nr = ([96, 96, 24][L], [28, 28, 7][L]); gom = 12; zt = zd + 5.25
    def rz(v): t = v * math.pi / 2 * .93; return (R0 - .1) * math.cos(t) ** .92, 10.2 * math.sin(t) ** .96
    G = np.array([[(rz(i / nr)[0] * math.cos(TAU * j / ng), rz(i / nr)[0] * math.sin(TAU * j / ng) + yc, zt + rz(i / nr)[1]) for j in range(ng)] for i in range(nr + 1)])
    def telha(i, j):
        u = ((j + .5) * gom / ng) % 1 * 2 - 1; v = (i + .5) / nr * 3.5 % 1 * 2 - 1; d = abs(u) + abs(v)
        if L == 0 and (j * gom // ng) % 1 == 0 and abs(u) > .86: return TB
        return TZ if d < .42 else TB if d < .56 and L < 2 else TA if d < .98 else TV
    b.grid(G, None, closed_v=True, matfn=telha)
    if L < 2: [b.tube([(rz(v)[0] * 1.012 * math.cos(TAU * i / gom), rz(v)[0] * 1.012 * math.sin(TAU * i / gom) + yc, zt + rz(v)[1]) for v in np.linspace(0, 1, 12 if L == 0 else 6)], .13, OURO if L else BCO, 6 if L == 0 else 4, caps=False) for i in range(gom)]
    rl, zl = rz(1.)[0], zt + 10.1; b.revolve([(rl + .5, -.2), (rl + .5, .15), (rl + .1, .2), (rl + .1, .5)], BCO, k // 2 + 2, 'z', (0, yc, zl)); [coluna_c(b, 1.35 * math.cos(a), 1.35 * math.sin(a) + yc, zl + .45, 2.4, .16, BCO, max(L, 1)) for a in np.arange(8) * math.pi / 4] if L < 2 else b.revolve([(1.2, .4), (1.2, 2.8)], BCO, 6, 'z', (0, yc, zl)); b.revolve([(1.9, 2.8), (1.9, 3.05), (1.6, 3.2), (1.3, 3.9), (.6, 4.7), (.22, 5.1), (.18, 6.4), (.32, 6.6), (.1, 6.9), (.05, 8.4), (0, 8.4)], OURO, 16 if L == 0 else 8, 'z', (0, yc, zl)); b.sphere((0, yc, zl + 1.6), .5, LAMP, 5, 8); P.light((0, yc, zl + 1.8), 'ffdf9a', 9)
    if L == 2: return P
    # ==== inside: foyer
    zi = z1 + .02; fy0, fy1 = y0 + .56, y1 - .3; fh = 6.0; TAC = [Mat('8a5a34', .4), Mat('5d3820', .4), Mat('b98a55', .4)]; nx, ny = (20, 9) if L == 0 else (10, 4)
    for i in range(nx):
        for j in range(ny): x0_, x1_ = -14.5 + 29. * i / nx, -14.5 + 29. * (i + 1) / nx; ya, yb = fy0 + (fy1 - fy0) * j / ny, fy0 + (fy1 - fy0) * (j + 1) / ny; b.add([(x0_, ya, zi), (x1_, ya, zi), (x1_, yb, zi), (x0_, yb, zi)], [(0, 1, 2, 3)], TAC[(i + j * 2) % 3])
    CR = Mat('efe3cb', .8); I = Face(b, (14.5, fy0, zi), (-1, 0, 0), L); I.wall(0, 0, 29., fh, [(14.5 - (c - 15), 0, 14.5 - (a - 15), t, r) for a, _, c, t, r in cen[1:4]][::-1], CR, L, .02)
    for s in (-1, 1): Face(b, (s * 14.45, fy1 if s < 0 else fy0, zi), (0, -s * 1. if s < 0 else 1., 0), L) if False else None; W = Face(b, (-14.5, fy0, zi), (0, 1, 0), L) if s < 0 else Face(b, (14.5, fy1, zi), (0, -1, 0), L); W.rect(0, 0, fy1 - fy0, fh, CR); W.box(0, 0, fy1 - fy0, 1.1, 0, .05, WOOD)
    B_ = Face(b, (-14.5, fy1, zi), (1, 0, 0), L); B_.wall(0, 0, 29., fh, [(12.6, 0, 16.4, 4.2, 1.2)], CR, L, .3); b.add([(-14.5, fy0, zi + fh), (14.5, fy0, zi + fh), (14.5, fy1, zi + fh), (-14.5, fy1, zi + fh)], [(3, 2, 1, 0)], BCO)
    for x in (-9.6, -4.8, 4.8, 9.6):
        for y in (-24.6, -18.2): coluna_c(b, x, y, zi, fh, .32, MARM, L); P.solid(x, y, zi, .9, .9, fh)
    for x in (-7.2, 7.2): # mirrors in gold frames, busts
        B_.box(14.5 + x - 1.3, 1.5, 14.5 + x + 1.3, 5.0, 0, .12, OURO); B_.rect(14.5 + x - 1.1, 1.7, 14.5 + x + 1.1, 4.8, Mat('c4d2d6', .06, 1.), .13); b.box((x, fy1 - .6, zi + .55), (.8, .7, 1.1), MARM, .03, 1); b.revolve([(.0, 0), (.24, 0), (.14, .12), (.12, .25), (.2, .45), (.17, .62), (0, .78)], BRONZE2, 10, 'z', (x, fy1 - .6, zi + 1.1)); P.solid(x, fy1 - .6, zi, .8, .7, 1.9)
    def lustre(x, y, z, r, q): b.tube([(x, y, z), (x, y, z - 1.0)], .03, OURO, 5); [b.revolve([(R_, -.03), (R_ + .05, 0), (R_, .03)], OURO, 18 if L == 0 else 9, 'z', (x, y, z - 1.0 - dz)) for R_, dz in ((r, .3), (r * .6, -.1))]; [b.sphere((x + r * math.cos(a), y + r * math.sin(a), z - 1.18), .09, LAMP, 4, 6) for a in np.arange(q) * TAU / q]; [b.tube([(x, y, z - .5), (x + r * math.cos(a), y + r * math.sin(a), z - 1.3)], .015, OURO, 3, caps=False) for a in np.arange(6) * TAU / 6]
    lustre(0, -21.4, zi + fh, 1.1, 12); P.light((0, -21.4, zi + 4.3), 'ffe2ac', 15); [P.light((x, -21.4, zi + 4), 'ffe2ac', 9) for x in (-10, 10)]
    P.solid(-8.2, y1, z1, 12.6, .6, 6.2); P.solid(8.2, y1, z1, 12.6, .6, 6.2); P.solid(0, y1, z1 + 4.2, 4, .6, 2.2); P.solid(0, (y0 + y1) / 2, zi + fh, 29.5, y1 - y0, .5)
    # ==== inside: the hall, a horseshoe with three rows of boxes
    a0, b0, ys, yk = 11.4, 9.6, 7.6, -2.6; m = 26 if L == 0 else 13; arc = [(-a0, ys)] + [(-a0 * math.cos(t), yk - b0 * math.sin(t)) for t in np.linspace(0, math.pi, m)] + [(a0, ys)]; arc = arc if L else [(-a0, ys), (-a0, (ys + yk) / 2)] + arc[1:-1] + [(a0, (ys + yk) / 2), (a0, ys)]
    b.add([(x * 1.0, y, zi) for x, y in arc], [tuple(range(len(arc)))], Mat('7a2a2e', .95)); fora = lambda q, d: (q[0] * (1 + d / a0), yk + (q[1] - yk) * (1 + d / b0) if q[1] < yk else q[1]); topo = 12.4
    def faixa(z_a, z_b, d, mt, inv=False):
        A = [(*fora(q, d), z_a) for q in arc]; B1 = [(*fora(q, d), z_b) for q in arc]; k_ = len(arc); b.add(A + B1, [q for i in range(k_ - 1) for q in ((i, i + 1, k_ + i + 1, k_ + i), (k_ + i, k_ + i + 1, i + 1, i))], mt)
    def laje(z_, d0, d1, mt, inv=False): A = [(*fora(q, d0), z_) for q in arc]; B1 = [(*fora(q, d1), z_) for q in arc]; k_ = len(arc); b.add(A + B1, [q for i in range(k_ - 1) for q in ((i, i + 1, k_ + i + 1, k_ + i), (k_ + i, k_ + i + 1, i + 1, i))], mt)
    porta = lambda q: abs(q[0]) < 2.6 and q[1] < yk - b0 * .9
    faixa(3.4 + zi, topo + zi, 2.4, VELU2, True); k_ = len(arc)
    for i in range(k_ - 1): # wall under the boxes, open where the aisle enters
        p, q = fora(arc[i], 2.4), fora(arc[i + 1], 2.4)
        if abs((p[0] + q[0]) / 2) < 1.9 and p[1] < yk - b0: continue
        b.add([(*p, zi), (*q, zi), (*q, zi + 3.4), (*p, zi + 3.4)], [(0, 1, 2, 3), (3, 2, 1, 0)], VELU); u = np.array(q) - p; l = np.linalg.norm(u); c = (np.array(p) + q) / 2; P.solid(c[0], c[1], z1, l + .1, .3, topo, math.atan2(u[1], u[0]))
    laje(zi + .005, 0, 2.4, Mat('7a2a2e', .95))
    for t, z_ in enumerate((3.3, 6.2, 9.1)):
        z_ += zi; laje(z_, 0, 2.4, CR, True); laje(z_ + .22, 0, 2.4, VELU2); faixa(z_ - .02, z_ + .24, 0, OURO); faixa(z_ + .24, z_ + 1.12, -.06, BCO); laje(z_ + 1.12, -.12, .1, VELU)
        if L == 0: # garlands on the front of the boxes
            for i in range(len(arc) - 1): p, q = np.array(arc[i]), np.array(arc[i + 1]); u = q - p; l = np.linalg.norm(u); Q = Face(b, (*(q * .994), z_ + .24), (*(-u / l), 0), 0); Q.box(l * .12, .16, l * .88, .72, 0, .035, OURO, taper=(.05, .05)); Q.rect(l * .2, .24, l * .8, .64, BCO2, .037); b.tube([Q.p(l * x, .60 - .16 * math.sin(math.pi * x), .06) for x in np.linspace(.1, .9, 5)], .022, OURO, 4, caps=False)
        for i in range(0, len(arc), 2 if L == 0 else 3): x, y = fora(arc[i], .18); h_ = 2.65 if t < 2 else topo - 9.3; coluna_c(b, x, y, z_ + .22 if t else z_ + .22, h_, .1, OURO, max(L, 1), 7 if L == 0 else 4)
    for i in range(0, len(arc), 3): x, y = fora(arc[i], .18); (coluna_c(b, x, y, zi, 3.3, .13, MARM, L, 8), P.solid(x, y, zi, .3, .3, 3.3)) if not porta((x, y)) else None
    # ceiling: four painted scenes in a gold frame around the lamp
    n = 32 if L == 0 else 16; zc = zi + topo; CEU = [Mat('6fa3c9', .8), Mat('d9a27a', .8), Mat('7fae8a', .8), Mat('c98a9a', .8)]; E_ = lambda f, a: ((a0 + 2.4) * f * math.cos(a), yk + (ys - yk) * .28 + (b0 + 2.4) * f * math.sin(a), zc)
    b.add([(-16, yh0 + .2, zc + .02), (16, yh0 + .2, zc + .02), (16, yh1, zc + .02), (-16, yh1, zc + .02)], [(3, 2, 1, 0)], BCO2)
    for j, (f0, f1) in enumerate(((.18, .9), (.9, .97), (.14, .18))): b.add([E_(f0, TAU * i / n) for i in range(n)] + [E_(f1, TAU * i / n) for i in range(n)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], [CEU[(i * 4 // n) % 4] if j == 0 else OURO for i in range(n)])
    if L == 0:
        for k4 in range(4): a = TAU * (k4 + .0) / 4; b.tube([E_(.18, a) - np.array((0, 0, .05)), E_(.9, a) - np.array((0, 0, .05))], .12, OURO, 5); c = np.array(E_(.56, a + math.pi / 4)); [b.sphere(c + (rg.uniform(-1.6, 1.6), rg.uniform(-1.2, 1.2), 0), (rg.uniform(.5, 1.1), rg.uniform(.35, .7), .04), Mat('f3ead8', .85), 5, 9) for _ in range(5)]
    lustre(0, float(E_(0, 0)[1]), zc, 2.0, 24); P.light((0, float(E_(0, 0)[1]), zc - 2.2), 'ffdda0', 19); [P.light((s * 9, -3, zi + 5.6), 'ffd08a', 9) for s in (-1, 1)]
    # rows of chairs and the aisle
    for r_ in range(9 if L == 0 else 5):
        y = 5.6 - r_ * (1.25 if L == 0 else 2.4); lim = a0 * math.sqrt(max(.05, 1 - (max(0, yk - y) / b0) ** 2)) - 1.0
        for s in (-1, 1):
            l = lim - 1.1
            if l < 1.2: continue
            x = s * (1.1 + l / 2); P.solid(x, y, z1, l, .75, .85)
            if L: b.box((x, y - .1, zi + .5), (l, .5, 1.0), VELU); continue
            q = max(1, int(l / .64)); [(b.box((s * (1.1 + (i + .5) * l / q), y, zi + .44), (.52, .5, .12), VELU), b.box((s * (1.1 + (i + .5) * l / q), y - .28, zi + .74), (.52, .09, .62), VELU, .04, 1)) for i in range(q)]; b.box((x, y - .3, zi + .2), (l, .1, .4), WOODD)
    # stage: boards, gilded opening, the cloth painted with the meeting of the waters
    zs = zi + 1.15; ysf = 8.2; b.box((0, (ysf + 25.5) / 2, zs - .6), (22.4, 25.5 - ysf, 1.2), WOOD); P.solid(0, (ysf + 26) / 2, z1, 31, 26 - ysf, 1.17); S_ = Face(b, (-16, ysf + 1.6, zi), (1, 0, 0), L); S_.wall(0, 0, 32., topo, [(8.0, 1.15, 24.0, 10.2, 2.2)], CR, L, .6); [P.solid(s * 12, ysf + 1.8, z1, 8.0, .5, topo) for s in (-1, 1)]
    o = [(8.0, 1.15), (8.0, 8.0)] + [(16 - 8 * math.cos(t), 8.0 + 2.2 * math.sin(t)) for t in np.linspace(0, math.pi, 13 if L == 0 else 7)[1:-1]] + [(24.0, 8.0), (24.0, 1.15)]; b.tube([S_.p(x, z, .1) for x, z in o], .3, OURO, 8 if L == 0 else 5, caps=False); b.tube([S_.p(16 + (x - 16) * 1.09, 1.15 + (z - 1.15) * 1.07, .06) for x, z in o], .13, OURO, 6 if L == 0 else 4, caps=False)
    yp = 19.5; PN = Face(b, (-11.2, yp, zs), (1, 0, 0), L); nx, nz = (56, 27) if L == 0 else (20, 10); W_, H_ = 22.4, 10.8; hx = lambda c: np.array(hexc(c)); rp = np.random.default_rng(5)
    def tela(x, z): # sky, forest, black river and brown river, a boat with its light, a dolphin
        mata = 5.2 + .5 * math.sin(x * .9) + .35 * math.sin(x * 2.3 + 1) + .2 * math.sin(x * 5.1); agua = 2.5 + .35 * math.sin(x * .7 + .5) + .18 * math.sin(x * 2.9)
        if math.hypot(x - 5.2, z - 7.4) < 1.25: return hx('ffe9b0')
        if z > mata: t = min(1, (z - 4.6) / 6.2); c = hx('f7c873') * (1 - t) + hx('c4576a') * t; c = c * (1 - .5 * max(0, t - .5)) + hx('5a3a6a') * .5 * max(0, t - .5); return np.clip(c + (.09 if math.hypot(x - 5.2, z - 7.4) < 2.6 else 0), 0, 1)
        if z > 4.1: return hx('1f4a2a') * (.75 + .5 * abs(math.sin(x * 3.7 + z * 2.1)))
        if 12.4 < x < 17.2 and 3.6 < z < 4.1 + 0: return hx('f3ead8') if int(x * 2) % 2 else hx('c8322b')
        if z > agua: k = .5 + .5 * math.sin(z * 5 + x * .6); return hx('191614') * (1 + .5 * k) + (hx('ffcf70') * .25 if abs(x - 5.2) < 1.1 * (k + .3) else 0)
        return hx('b0803f') * (.82 + .3 * abs(math.sin(z * 4.2 + x * .5)))
    CP = {}
    def pinta(i, j): c = np.clip(np.asarray(tela(W_ * (i + .5) / nx, H_ * (j + .5) / nz)) * rp.uniform(.95, 1.05), 0, 1); q = tuple(np.round(c * 24).astype(int)); return CP.setdefault(q, Mat('%02x%02x%02x' % tuple(int(min(255, v * 255 / 24)) for v in q), .92))
    b.grid(np.array([[PN.p(W_ * i / nx, H_ * j / nz) for j in range(nz + 1)] for i in range(nx + 1)]), None, matfn=pinta); b.grid(np.array([[PN.p(W_ * i / 2, H_ * j / 2, -.02) for j in range(3)] for i in range(3)]), PRETO, flip=True)
    if L == 0: # a dolphin of cut cloth leaps in front of the painted water
        T_ = np.linspace(0, 1, 13); C_ = [(3.2 + 3.4 * t, 1.6 + 3.0 * math.sin(math.pi * (.12 + .76 * t))) for t in T_]; lg = [.03, .12, .24, .34, .4, .42, .4, .36, .3, .22, .1, .06, .03]; P1, P2 = [], []
        for q, (x, z) in enumerate(C_): a = C_[min(12, q + 1)]; e = C_[max(0, q - 1)]; u = np.array((a[0] - e[0], a[1] - e[1])); u /= np.linalg.norm(u); P1.append(PN.p(x - u[1] * lg[q], z + u[0] * lg[q], .35)); P2.append(PN.p(x + u[1] * lg[q], z - u[0] * lg[q], .35))
        b.grid(np.array([P1, P2]), Mat('e88c9c', .8)); b.grid(np.array([P1, P2]), Mat('e88c9c', .8), flip=True); [b.add([PN.p(*C_[k], .36), PN.p(C_[k][0] + dx, C_[k][1] + dz, .36), PN.p(C_[k][0] + dx2, C_[k][1] + dz2, .36)], [(0, 1, 2), (2, 1, 0)], Mat('d9788c', .8)) for k, dx, dz, dx2, dz2 in ((0, -.7, .1, -.2, -.6), (7, -.1, -1.0, .45, -.5), (5, -.35, .75, .25, .5))]
    P.solid(0, yp, zs, 21, .2, 9)
    for s in (-1, 1): # red curtain drawn to the sides, gathered folds
        nf = 14 if L == 0 else 6; GG = []
        for i in range(nf * 2 + 1): u = i / (nf * 2); x = s * (9.6 - 3.4 * u); y = ysf + 2.6 + (.16 if i % 2 else -.16); GG.append([(x * (1 - .0) + s * (0 if q > .35 else 1.5 * (.35 - q) * u), y, zs + 9.2 * q) for q in (0, .18, .35, .6, 1)])
        GG = np.array(GG); b.grid(GG, VELU); b.grid(GG + (0, .02, 0), VELU, flip=True); b.tube([(s * 9.7, ysf + 2.3, zs + 3.2), (s * 6.0, ysf + 2.2, zs + 3.2)], .09, OURO, 6)
    b.grid(np.array([[(x, ysf + 2.3 + (.14 if i % 2 else -.14), zs + 9.4), (x, ysf + 2.3 + (.14 if i % 2 else -.14), zs + 7.6 + .5 * abs(math.sin(i * math.pi / 6)))] for i, x in enumerate(np.linspace(-8.6, 8.6, 49 if L == 0 else 19))]), VELU); P.light((0, ysf + 4, zs + 6.5), 'fff0d0', 14); [P.light((s * 6, ysf + 1, zs + 7), 'ffd9a0', 9) for s in (-1, 1)]
    b.add([(-15.6, ysf + 2, zc - .1), (15.6, ysf + 2, zc - .1), (15.6, 26.5, zc - .1), (-15.6, 26.5, zc - .1)], [(3, 2, 1, 0)], DARK); [Face(b, (s * 11.2, 26 if s < 0 else ysf + 2, zs), (0, -1 if s < 0 else 1, 0), L).rect(0, 0, 24 - ysf, 11, DARK) if False else b.add([(s * 11.3, ysf + 2.2, zs), (s * 11.3, 25.5, zs), (s * 11.3, 25.5, zs + 11), (s * 11.3, ysf + 2.2, zs + 11)], [(0, 1, 2, 3), (3, 2, 1, 0)], PRETO) for s in (-1, 1)]; return P



def leque_f(F, xc, z0, r, L, d=.05):
    """Fan of coloured glass between iron rays."""
    n = 14 if L < 2 else 7; k = 4 if L == 0 else 2 if L == 1 else 1; q = lambda f, a: F.p(xc + r * f * math.cos(a), z0 + r * f * math.sin(a), d)
    for i in range(n):
        a, c = math.pi * i / n, math.pi * (i + 1) / n
        for j in range(k): f0, f1 = .22 + .76 * j / k, .22 + .76 * (j + 1) / k; F.b.add([q(f0, a), q(f1, a), q(f1, c), q(f0, c)], [(0, 1, 2, 3), (3, 2, 1, 0)], VITR[(i * 3 + j * 5) % 7])
    F.b.add([F.p(xc, z0, d)] + [q(.22, math.pi * i / 6) for i in range(7)], [(0, i + 1, i + 2) for i in range(6)] + [(0, i + 2, i + 1) for i in range(6)], VITR[2])
    if L == 2: return
    [F.b.tube([q(.2, math.pi * i / n), q(1., math.pi * i / n)], .045, FERR2, 4, caps=False) for i in range(n + 1)]; [F.b.tube([q(f, t) for t in np.linspace(0, math.pi, 25 if L == 0 else 13)], .07 if f < 1 else .14, FERR2, 5 if L == 0 else 3, caps=False) for f in ((.22, .41, .6, .79, 1.) if L == 0 else (.22, .6, 1.))]


def mercado_fe(L):
    """Iron market brought by ship from overseas: brick ends, a hall of columns and trusses, fans of coloured glass. Open to visitors."""
    P = Prefab(30, 54, 15, seed=4); b, rg = P.b, P.rg; X, Y, ha, zc, zt = 12.4, 23., 5.2, 9.3, 12.6; N = 6.2; ZC = Mat('8fa59a', .55, .5)
    b.box((0, 0, .1), (2 * X + 3, 2 * Y + 3, .2), GRAN); P.solid(0, 0, 0, 2 * X + 3, 2 * Y + 3, .2); nx, ny = (12, 24) if L == 0 else (5, 10)
    if L < 2: [b.add([(-X + 2 * X * i / nx, -Y + 2 * Y * j / ny, .21), (-X + 2 * X * (i + 1) / nx, -Y + 2 * Y * j / ny, .21), (-X + 2 * X * (i + 1) / nx, -Y + 2 * Y * (j + 1) / ny, .21), (-X + 2 * X * i / nx, -Y + 2 * Y * (j + 1) / ny, .21)], [(0, 1, 2, 3)], (Mat('c9b48c', .5), Mat('a8472f', .5))[(i + j) % 2]) for i in range(nx) for j in range(ny)]
    ys = np.linspace(-Y + .6, Y - .6, 10)
    # sides: low brick wall, columns, iron arches with louvres
    for s in (-1, 1):
        F = Face(b, (X, -Y, .2), (0, 1, 0), L) if s > 0 else Face(b, (-X, Y, .2), (0, -1, 0), L)
        for i in range(9):
            y0, y1 = ys[i], ys[i + 1]; l = y1 - y0; a = (y0 + Y) if s > 0 else (Y - y1); vao = i in (2, 6)
            if not vao: F.box(a + .15, 0, a + l - .15, 1.15, -.2, .1, TIJ, costas=True); F.box(a + .15, 1.15, a + l - .15, 1.3, -.26, .16, BCO, costas=True); P.solid(s * X, (y0 + y1) / 2, 0, .5, l - .3, 1.5)
            if L < 2:
                q = [F.p(a + l / 2 + (l / 2 - .12) * math.cos(t), 3.4 + 1.3 * math.sin(t), 0) for t in np.linspace(0, math.pi, 11 if L == 0 else 6)]; b.tube(q, .07, FERR, 5 if L == 0 else 3, caps=False); [F.b.add([F.p(a + .2, z, .08), F.p(a + l - .2, z, .08), F.p(a + l - .2, z + .16, -.06), F.p(a + .2, z + .16, -.06)], [(0, 1, 2, 3), (3, 2, 1, 0)], FERR2) for z in ((4.75, 4.93) if L == 0 else (4.75,))]
                if L == 0: [b.tube([F.p(a + l / 2 + e * (l / 2 - .12), 3.4 + 1.3 * math.sqrt(max(0, 1 - e * e)), 0), F.p(a + l / 2 + e * (l / 2 - .12), 4.72, 0)], .025, FERR, 4, caps=False) for e in (-.85, -.65, -.4, .4, .65, .85)]
            else: F.rect(a, 3.6, a + l, ha, FERR2)
        F.box(0, ha - .2, 2 * Y, ha + .12, -.16, .16, FERR, ()); P.solid(s * X, 0, 4.2, .4, 2 * Y, 1.)
    for i, y in enumerate(ys):
        for s in (-1, 1):
            coluna_c(b, s * X, y, .2, ha - .2, .13, FERR, L, 8 if L == 0 else 5); coluna_c(b, s * N, y, .2, 7.2, .16, FERR, L, 10 if L == 0 else 5); P.solid(s * X, y, 0, .35, .35, ha); P.solid(s * N, y, 0, .45, .45, 7.4)
            if L == 0: b.tube([(s * N, y, 5.6), (s * (N - 1.4), y, 7.3)], .05, FERR, 5, caps=False); b.tube([(s * N, y, 5.0), (s * (N + 1.6), y, 6.6)], .05, FERR, 5, caps=False); b.tube([(s * X, y, ha - .1), (s * N, y, 7.2)], .07, FERR, 5, caps=False)
        if L < 2: b.tube([(-N, y, zc - .2), (N, y, zc - .2)], .07, FERR, 5 if L == 0 else 3, caps=False); [b.tube([(s * N, y, zc - .2), (0, y, zt - .25)], .08, FERR, 5 if L == 0 else 3, caps=False) for s in (-1, 1)]
        if L == 0: b.tube([(0, y, zc - .2), (0, y, zt - .3)], .04, FERR, 4, caps=False); [b.tube([(s * N / 2, y, zc - .2), (s * N / 2, y, (zc + zt) / 2 - .25)], .04, FERR, 4, caps=False) for s in (-1, 1)]; [b.tube([(0, y, zc - .2), (s * N / 2, y, (zc + zt) / 2 - .25)], .035, FERR, 4, caps=False) for s in (-1, 1)]
    # roofs with their undersides, clerestory of glass between them
    for s in (-1, 1):
        q = [(s * (X + .9), -Y - .5, ha - .05), (s * (X + .9), Y + .5, ha - .05), (s * N, Y + .5, 7.6), (s * N, -Y - .5, 7.6)]; r = [(s * (N + .8), -Y - .7, zc - .15), (s * (N + .8), Y + .7, zc - .15), (0, Y + .7, zt), (0, -Y - .7, zt)]
        for v in (q, r): b.add(v, [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], ZC); b.add([(x, y, z - .08) for x, y, z in v], [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], Mat('d8d2c2', .8)) if L < 2 else None
        Q = Face(b, (N, -Y, 7.6), (0, 1, 0), L) if s > 0 else Face(b, (-N, Y, 7.6), (0, -1, 0), L); [Q.glass(2 * Y * i / 2, 0, 2 * Y * (i + 1) / 2, zc - 7.7, 0, GLT, 'liso', 16, 0, 1) for i in range(2)]; P.solid(s * (X + N) / 2, 0, 6.2, X - N + 1, 2 * Y, 1.); P.solid(s * N, 0, 7.2, .4, 2 * Y, 2.); P.solid(s * N / 2, 0, zc + .8, N, 2 * Y, 1.8)
        if L == 0: [b.tube([(s * (N + (X + .9 - N) * f), -Y - .5, 7.6 - (7.6 - ha + .05) * f + .03), (s * (N + (X + .9 - N) * f), Y + .5, 7.6 - (7.6 - ha + .05) * f + .03)], .03, FERR2, 3, caps=False) for f in (.33, .66)]
    b.tube([(0, -Y - .7, zt + .03), (0, Y + .7, zt + .03)], .12, FERR2, 6 if L == 0 else 4)
    # ends: brick with white bands, an iron door arch and the great fan above it
    for k in (0, 1):
        F = Face(b, (-X, -Y, .2), (1, 0, 0), L) if k == 0 else Face(b, (X, Y, .2), (-1, 0, 0), L); w = 2 * X; po = [(2.2, 1.2, 4.6, 4.3, 1.2), (w / 2 - 3.2, 0, w / 2 + 3.2, 5.0, 0), (w - 4.6, 1.2, w - 2.2, 4.3, 1.2)]; F.wall(0, 0, w, ha - .1, po, TIJ, L, .4); I = Face(b, F.p(w, 0, -.4), -F.u, L); I.wall(0, 0, w, ha - .1, [(w - c, z, w - a, t, r) for a, z, c, t, r in po[::-1]], BCO, L, .02) if L < 2 else None
        for a, z, c, t, r in (po[0], po[2]): F.glaze(a, z, c, t, rg, L, .25, 3, 3, FERR, .06, r, GL, BCO, ty='loja'); [F.b.tube([F.p((a + c) / 2 + 1.34 * math.cos(q), t - r + 1.34 * math.sin(q), .05) for q in np.linspace(0, math.pi, 11)], .11, BCO, 5) for _ in (0,)] if L == 0 else None
        if L: F.rect(w / 2 - 3.2, 0, w / 2 + 3.2, 5.0, DARK, .02) if L == 2 else None
        for z in ((.9, 2.2, 3.5) if L < 2 else ()): [F.box(a, z, c, z + .16, 0, .05, BCO) for a, c in ((0, 2.0), (4.8, w / 2 - 3.3), (w / 2 + 3.3, w - 4.8), (w - 2.0, w))]
        for x in (.35, 5.6, w - 5.6, w - .35): F.box(x - .35, 0, x + .35, ha + (1.0 if 1 < x < w - 1 else .2), 0, .22, BCO)
        # gable: iron and glass
        F.b.add([F.p(0, ha - .1, 0), F.p(w, ha - .1, 0), F.p(w / 2 + N, 7.4, 0), F.p(w / 2 + N, zc - .2, 0), F.p(w / 2, zt - .3, 0), F.p(w / 2 - N, zc - .2, 0), F.p(w / 2 - N, 7.4, 0)], [tuple(range(7)), tuple(range(7))[::-1]], Mat('dfe7e0', .5)); leque_f(F, w / 2, 5.55, 4.6, L, .1); (leque_f(I, w / 2, 5.55, 4.6, L, -.28) if L == 0 else None); F.box(w / 2 - 5.2, ha - .15, w / 2 + 5.2, 5.6, 0, .5, FERR2, ())
        P.sign(F, w / 2 - 4.4, 4.98, w / 2 + 4.4, 5.6, .53, 'nome') if k == 0 or True else None
        for a, c in ((0, w / 2 - 3.2), (w / 2 + 3.2, w)): q = F.p((a + c) / 2, 0, -.2); P.solid(q[0], q[1], 0, c - a, .5, ha)
        q = F.p(w / 2, 0, -.2); P.solid(q[0], q[1], 5.0, w, .5, 3.5); P.solid(q[0], q[1], 8.2, 2 * N, .5, 3.5)
        if L < 2: [b.tube([F.p(w / 2 + s * 3.2, 0, .1), F.p(w / 2 + s * 3.2, 5.0, .1)], .14, FERR2, 6) for s in (-1, 1)]; b.tube([F.p(w / 2 + 6.4 * u, 9.0 + (zt - zc + .4) * (1 - abs(u)) - .15, .14) for u in np.linspace(-1, 1, 9)], .1, FERR2, 5); b.sphere(F.p(w / 2, zt + .5, .1), .25, OURO, 6, 8)
    P.olho(*[(x, y, 1.9) for x in (-9., 0., 9.) for y in (-18., -6., 6., 18.)])
    for y in (-16, -5, 6, 17):
        P.light((0, y, 6.4), 'ffe9c0', 14)
        if L == 0: b.tube([(0, y, zc - .2), (0, y, 7.0)], .015, IRON, 3); b.revolve([(0, .34), (.12, .3), (.46, 0), (.42, 0), (0, .22)], FERR2, 12, 'z', (0, y, 6.7)); b.sphere((0, y, 6.74), .14, LAMP, 4, 6)
    P.light((0, -Y - 4, 5), 'ffe2ac', 13); return P


def rede_c(b, a, c, m1, m2, L, barriga=.62, larg=.5):
    """Hammock slung between two points: cloth with stripes, cords at both ends."""
    a, c = np.array(a, float), np.array(c, float); u = c - a; l = np.linalg.norm(u[:2]); u = u / l; s = np.array((-u[1], u[0], 0)); n = 8 if L == 0 else 4; k = 4 if L == 0 else 2; G = []
    for i in range(n + 1): t = i / n; f = .16 + .68 * t; q = a + (c - a) * f; e = 1 - (2 * t - 1) ** 2; G.append([q + s * larg * v * (.35 + .65 * e) - (0, 0, barriga * (.45 + .55 * e) - .22 * abs(v) * e) for v in np.linspace(-1, 1, k + 1)])
    G = np.array(G); mf = lambda i, j: m1 if j % 2 == 0 else m2; b.grid(G, None, matfn=mf); b.grid(G - (0, 0, .012), None, matfn=mf, flip=True)
    if L < 2: [b.tube([p, tuple(q)], .012, OFFW, 3, caps=False) for p, g in ((a, G[0]), (c, G[-1])) for q in (g[0], g[k // 2], g[-1])]


def recreio(L, seed=1):
    """River liner of the north: white wooden hull, three open decks, hammocks of every colour, cargo below and a tin roof on top. One can walk aboard."""
    P = Prefab(8, 31, 10.5, seed=seed); b, rg = P.b, P.rg; C1, C2 = [(Mat('1f5fa8', .5), Mat('c8322b', .5)), (Mat('1f8f55', .5), Mat('f0bf2e', .5)), (Mat('c8322b', .5), Mat('1f5fa8', .5))][seed % 3]; CASC = Mat('f1efe8', .5); n = 21 if L == 0 else 11 if L == 1 else 6; hl, w0 = 14.6, 3.3
    def sec(t): # half width, height of the edge and the bottom at t in [-1 bow, 1 stern]
        f = max(0, -t); return w0 * (1 - f ** 2.6 * .97) * (1 - .10 * max(0, t) ** 4), .95 + 1.5 * f ** 2.4 + .12 * max(0, t) ** 2, -.75 + .8 * f ** 5
    T_ = np.linspace(-1, 1, n); H = []
    for t in T_: w, e, q = sec(t); y = t * hl - (1.0 * max(0, -t) ** 4 if True else 0); H.append([(s * w * a_, y - (.9 * max(0, -t) ** 6) * h_, q + (e - q) * h_) for s, a_, h_ in ((-1, 1., 1.), (-1, .985, .72), (-1, .93, .4), (-1, .62, .1), (0, 0, 0), (1, .62, .1), (1, .93, .4), (1, .985, .72), (1, 1., 1.))])
    H = np.array(H); col = {0: CASC, 1: C1, 2: C2, 3: C2, 4: C2, 5: C2, 6: C1, 7: CASC}; b.grid(H, None, matfn=lambda i, j: col[j]); b.add([tuple(p) for p in H[-1]], [tuple(range(9)), tuple(range(9))[::-1]], CASC)
    for s in (0, 8): b.tube([tuple(p + (0, 0, .03)) for p in H[:, s]], .08, C1, 6 if L == 0 else 3, caps=False)
    Dk = np.array([[g[0] + (.06, 0, -.10), g[8] - (.06, 0, .10)] for g in H]); b.grid(Dk, WOODL, flip=True); zd = .86; [P.solid(0, y, -.6, w_ * 2, 2.9, .6 + zd) for y, w_ in ((-12.6, 1.5), (-9.8, 2.7), (-7, 3.1), (-4.2, 3.25), (-1.4, 3.3), (1.4, 3.3), (4.2, 3.3), (7, 3.3), (9.8, 3.2), (12.4, 3.1))]
    if L < 2: b.tube(catmull([(0, -hl - .7, 2.75), (0, -hl - .2, 2.2), (0, -hl + .3, .9)], 3), .14, C1, 6)
    # decks two and three, their posts and rails
    z2, z3 = 3.35, 5.85; y0, y1 = -9.6, 14.0; esc = (1.2, 3.6) # stair well on the port side, y range
    def piso(z, a, c, w, furo):
        if furo: ps = [(-w, a, w, esc[0]), (-w, esc[0], 1.35, esc[1] + 1.2), (2.65, esc[0], w, esc[1] + 1.2), (-w, esc[1] + 1.2, w, c)]
        else: ps = [(-w, a, w, c)]
        for x0_, ya, x1_, yb in ps: b.box(((x0_ + x1_) / 2, (ya + yb) / 2, z - .06), (x1_ - x0_, yb - ya, .12), WOODL, 0, 1, None); P.solid((x0_ + x1_) / 2, (ya + yb) / 2, z - .12, x1_ - x0_, yb - ya, .12)
        for s in (-1, 1): b.box((s * w, (a + c) / 2, z - .08), (.10, c - a, .34), C1 if z < 5 else C2)
        b.box((0, a, z - .08), (2 * w, .10, .34), C1); b.box((0, c, z - .08), (2 * w, .10, .34), C1)
    piso(z2, y0, y1, 3.35, True); piso(z3, y0 + .6, y1 - .4, 3.45, False)
    py = np.linspace(y0 + .4, y1 - .4, 9)
    for s in (-1, 1):
        for y in py: b.tube([(s * 3.2, y, zd), (s * 3.2, y, z3)], .055, CASC, 6 if L == 0 else 4, caps=False)
        for z, e0, e1 in ((zd, y0 + .4, y1 - .4), (z2, y0, y1), (z3, y0 + .6, y1 - .4)):
            if L < 2: [b.tube([(s * 3.28, e0, z + q), (s * 3.28, e1, z + q)], .03 if q == 1. else .018, CASC, 5 if L == 0 else 3, caps=False) for q in ((.35, .68, 1.) if z != zd else (.5, .9))]
            else: b.add([(s * 3.28, e0, z + .3), (s * 3.28, e1, z + .3), (s * 3.28, e1, z + 1.), (s * 3.28, e0, z + 1.)], [(0, 1, 2, 3), (3, 2, 1, 0)], CASC)
            m = int((e1 - e0) / 1.4); [b.tube([(s * 3.28, e0 + (e1 - e0) * i / m, z), (s * 3.28, e0 + (e1 - e0) * i / m, z + 1.)], .018, CASC, 4, caps=False) for i in range(m + 1)] if L == 0 else None
            if z != zd: P.solid(s * 3.28, (e0 + e1) / 2, z, .1, e1 - e0, 1.05)
        P.solid(s * 3.25, 7.8, zd, .12, 12., 1.05); P.solid(s * 3.25, -8.0, zd, .12, 3.2, 1.05) # the gangway is amidships
    for z in (z2, z3): [b.tube([(-3.28, y, z + 1.), (3.28, y, z + 1.)], .03, CASC, 5, caps=False) for y in (y0 if z == z2 else y0 + .6, y1 if z == z2 else y1 - .4)] if L < 2 else None; [P.solid(0, y, z, 6.6, .1, 1.05) for y in (y0 if z == z2 else y0 + .6, y1 if z == z2 else y1 - .4)]
    # stair between the first two decks, ladder to the roof
    n_ = 13; stairs(b, (2.0, esc[1] + 1.1, zd), (2.0, esc[0] + .1, z2), 1.2, WOOD, n_, False) if L < 2 else None; [P.solid(2.0, esc[1] + 1.1 - (esc[1] + 1. - esc[0]) * (i + .5) / n_, zd + (z2 - zd) * (i + 1) / n_ - .2, 1.2, (esc[1] + 1. - esc[0]) / n_, .2) for i in range(n_)]
    if L < 2: [b.tube([(2. + s * .64, esc[1] + 1.1, zd + .95), (2. + s * .64, esc[0] + .1, z2 + .95)], .025, CASC, 4) for s in (-1, 1)]
    P.solid(1.3, (esc[0] + esc[1] + 1.2) / 2, z2, .08, esc[1] + 1.2 - esc[0], 1.0)
    # engine house, galley and wheelhouse
    b.box((0, 12.0, (zd + z2) / 2), (4.6, 3.2, z2 - zd - .1), CASC, .03, 1); P.solid(0, 12.0, zd, 4.6, 3.2, z2 - zd); b.box((0, 12.6, (z2 + z3) / 2), (4.4, 2.4, z3 - z2 - .1), CASC, .03, 1); P.solid(0, 12.6, z2, 4.4, 2.4, z3 - z2)
    if L < 2:
        E1 = Face(b, (-2.3, 10.39, zd), (1, 0, 0), L); E1.rect(.5, 0, 1.3, 1.95, C1, .02); E1.glass(2.2, 1.0, 3.6, 1.8, .02, GL, 'casa', 2, 0, 1); E2 = Face(b, (-2.2, 11.39, z2), (1, 0, 0), L); [E2.rect(a, 0, a + .75, 1.95, C2, .02) for a in (.5, 2.9)]; [E2.rect(a, 2.0, a + .75, 2.25, BCO, .03) for a in (.5, 2.9)]
        for z, l, y in ((zd, 4.6, 13.62), (z2, 4.4, 13.82)): Q = Face(b, (l / 2, y, z), (-1, 0, 0), L); [Q.glass(x, .95, x + .95, 1.75, .01, GL, 'casa', 2, 0, 1) for x in (.4, l - 1.35)]; [Q.box(x - .06, .87, x + 1.01, .95, 0, .07, C1) for x in (.4, l - 1.35)]; Q.rect(l / 2 - .4, .02, l / 2 + .4, 1.95, C2, .015); Q.box(l / 2 - .5, 0, l / 2 + .5, 2.05, 0, .012, C1)
        Q = Face(b, (2.9, 14.61, .18), (-1, 0, 0), L); Q.box(.2, .1, 5.6, .5, 0, .03, C1); P.sign(Q, .9, .13, 4.9, .47, .045, 'nome')
    yw0, yw1 = y0 - .2, y0 + 3.2; W = faces(b, 4.0, yw1 - yw0, 0, (yw0 + yw1) / 2, z2); [Q.wall(0, 0, Q.L, z3 - z2 - .1, [(.35, .95, Q.L / 2 - .1, 1.95, 0), (Q.L / 2 + .1, .95, Q.L - .35, 1.95, 0)], CASC, L, .05) for Q in W]; [Q.glass(.35 + (Q.L / 2 - .25) * i, .95, Q.L / 2 - .1 + (Q.L / 2 - .25) * i, 1.95, -.03 if L == 0 else .01, GL, 'liso', 1, 0, 1) for Q in W for i in (0, 1)]; P.solid(0, (yw0 + yw1) / 2, z2, 4.0, yw1 - yw0, z3 - z2)
    Q = Face(b, (-2.6, y0 - .32, z3 - .35), (1, 0, 0), L); Q.box(0, 0, 5.2, .85, 0, .06, C1); P.sign(Q, .1, .06, 5.1, .79, .08, 'nome')
    # hammocks: the middle deck is a forest of them; bundles and bananas on the cargo deck
    REDES = [Mat(c, .92) for c in ('d9433a', '2f7fc4', 'f0b429', '3f9b57', 'e8e2d0', '8f4fb0', 'e87f2f', '1fa3a0', 'd9568a')]; hy = np.linspace(y0 + 4.1, 10.6, 12 if L < 2 else 5)
    for i, y in enumerate(hy):
        for s in (-1, 1):
            if s > 0 and esc[0] - .7 < y < esc[1] + 1.9: continue
            rede_c(b, (s * 3.1, y, z2 + 2.1), (s * .35, y + .15, z2 + 2.1), REDES[(i * 2 + (s > 0) * 3) % 9], REDES[(i * 2 + (s > 0) * 3 + (4 if i % 3 else 1)) % 9], L, .85 + .1 * (i % 3), .42)
    if L < 2: b.tube([(0, y0 + 3.4, z2 + 2.12), (0, 11.2, z2 + 2.12)], .04, CASC, 5); [b.tube([(s * .35, y0 + 3.4, z2 + 2.12), (s * .35, 11.2, z2 + 2.12)], .02, WOOD, 4) for s in (-1, 1)]
    if L < 2:
        for x, y, dx, dy, dz, c in ((-2.0, 6.4, 1.6, 1.3, 1.1, '9c7a4a'), (-2.1, 8.0, 1.4, 1.2, .8, '7d8f5a'), (2.1, 7.4, 1.3, 1.6, 1.3, 'b08a55'), (-1.9, 4.9, 1.2, .9, .7, 'c9b48c'), (2.2, 9.1, 1.1, 1.0, .8, '6d8fa8')): b.box((x, y, zd + dz / 2), (dx, dy, dz), Mat(c, .85), .05, 1); P.solid(x, y, zd, dx, dy, dz)
        for i in range(5 if L == 0 else 2): # hands of green bananas
            x, y = -2.5 + .5 * (i % 3), -6.6 + .6 * (i // 3); [b.tube([(x + .13 * math.cos(a), y + .13 * math.sin(a), zd + .1 + .16 * q), (x + .26 * math.cos(a), y + .26 * math.sin(a), zd + .2 + .16 * q), (x + .24 * math.cos(a), y + .24 * math.sin(a), zd + .32 + .16 * q)], [.02, .032, .012], Mat('8fb03a' if (i + q) % 3 else 'd9c23a', .55), 5, caps=False) for q in range(4) for a in np.arange(7) * TAU / 7 + q]; b.tube([(x, y, zd), (x, y, zd + .85)], .04, Mat('6d7d3a', .8), 5)
        for i in range(6 if L == 0 else 0): a = i % 2; b.revolve([(.24, -.09), (.36, -.06), (.36, .06), (.24, .09), (.24, -.09)], RUBB, 12, 'x', (3.42 * (1 if a else -1), -6 + 7 * (i // 2), .75))
        for s in (-1, 1): b.revolve([(.30, -.06), (.42, -.05), (.42, .05), (.30, .06), (.30, -.06)], Mat('e8642c', .6), 16 if L == 0 else 8, 'x', (s * 3.38, -3.4, z3 + .55)); b.revolve([(.30, -.06), (.42, -.05), (.42, .05), (.30, .06), (.30, -.06)], Mat('e8642c', .6), 16 if L == 0 else 8, 'x', (s * 3.38, 5.0, z2 + .5))
    # tin awning over the upper deck, mast, lights
    b.add([(-3.2, 1.0, z3 + 2.3), (3.2, 1.0, z3 + 2.3), (3.2, 13.0, z3 + 2.2), (-3.2, 13.0, z3 + 2.2), (0, 1.0, z3 + 2.65), (0, 13.0, z3 + 2.55)], [(0, 4, 5, 3), (4, 1, 2, 5), (3, 5, 4, 0), (5, 2, 1, 4)], ZINC); P.solid(0, 7, z3 + 2.2, 6.4, 12, .3); [b.tube([(s * 3.05, y, z3), (s * 3.05, y, z3 + 2.32)], .04, CASC, 5 if L == 0 else 3, caps=False) for s in (-1, 1) for y in (1.2, 5, 9, 12.8)]
    b.tube([(0, y0 + 1.6, z3), (0, y0 + 1.6, z3 + 3.4)], [.07, .03], CASC, 6); b.sphere((0, y0 + 1.6, z3 + 3.45), .1, LAMP, 4, 6); b.revolve([(0, 0), (.42, .02), (.42, .3), (0, .55)], BCO, 12 if L == 0 else 6, 'z', (1.3, y0 + 2.2, z3 + .3)) if L < 2 else None
    P.light((0, -2, z2 - .4), 'fff0d0', 8); P.light((0, 6, z3 - .5), 'fff0d0', 9); P.light((0, -4, z3 - .5), 'fff0d0', 8); P.x['air'] = 1; return P


def colmo(b, anel, nr, m, L, rg, dentro=True, queda=.2):
    """Thatched roof: rows of straw laid from the eaves to the ridge, each with a ragged edge. anel(t) -> m points of the ring at height t."""
    nr, m = (int(nr * 1.35), m) if L == 0 else (max(3, nr // 2), m) if L == 1 else (2, m); M3 = (PALHA, PALHA2, PALHA3, PALHA)
    for i in range(nr):
        a, c = np.array(anel(i / nr), float), np.array(anel(min(1, (i + 1) / nr + .03)), float); d = a - c; d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; j = rg.uniform(.3, 1.3, len(a)) if L < 2 else np.ones(len(a)); k = len(a); up = np.cross(np.roll(a, -1, 0) - np.roll(a, 1, 0), c - a); up /= np.linalg.norm(up, axis=1)[:, None] + 1e-9; up *= np.where(up[:, 2] < 0, -1, 1)[:, None]; lo = a + d * (queda * j)[:, None] + up * (.07 if L < 2 else 0); b.add([tuple(v) for v in lo] + [tuple(v) for v in c], [(q, (q + 1) % k, k + (q + 1) % k, k + q) for q in range(k)], [M3[int(rg.integers(4))] for _ in range(k)])
    if dentro and L < 2: a, c = np.array(anel(0), float) - (0, 0, .05), np.array(anel(1), float) - (0, 0, .12); k = len(a); h = np.array(anel(.5), float) - (0, 0, .1); b.add([tuple(v) for v in a] + [tuple(v) for v in h] + [tuple(v) for v in c], [(k * r_ + q, k * (r_ + 1) + q, k * (r_ + 1) + (q + 1) % k, k * r_ + (q + 1) % k) for r_ in (0, 1) for q in range(k)], PALHA2)


def anel_ret(w, d, h0, h1, m=9, over=0., cume=None):
    """Rings of a hipped roof over w x d, ridge along the longer side."""
    w, d = w + 2 * over, d + 2 * over; cume = cume if cume is not None else max(0, w - d) / 2
    def f(t):
        W, D = w / 2 + (cume - w / 2) * t, d / 2 * (1 - t) + .02; z = h0 + (h1 - h0) * t ** .94; P_ = []
        for (x0, y0), (x1, y1), q in (((-W, -D), (W, -D), m), ((W, -D), (W, D), max(3, m // 2)), ((W, D), (-W, D), m), ((-W, D), (-W, -D), max(3, m // 2))): P_ += [(x0 + (x1 - x0) * i / q, y0 + (y1 - y0) * i / q, z) for i in range(q)]
        return P_
    return f


def toras(b, w, d, L, z=.0, n=5):
    """Great logs that keep a floating house above the water."""
    for i in range(n): y = -d / 2 + .5 + (d - 1.) * i / (n - 1); b.tube([(-w / 2 - .4, y, z), (0, y, z + .03), (w / 2 + .4, y, z)], [.42, .46, .40], TORA, 10 if L == 0 else 6 if L == 1 else 4)


def flut_a(L, seed=1):
    """House that floats on logs: painted boards, tin roof, a porch with its hammock, flowers in old cans."""
    P = Prefab(9.6, 9.4, 5.2, seed=seed); b, rg = P.b, P.rg; C = [Mat(c, .85) for c in ('2f8fa8', 'e8a23c', '6faf5a', 'd9684a', 'e8d9a0', '9a6fb0')][seed % 6]; C2 = [Mat(c, .8) for c in ('f0ead8', 'c8322b', 'f0ead8', '2f6fa8', '1f8f6a', 'f0d060')][seed % 6]; w, d = 8.6, 8.4; zp = .62; toras(b, w, d, L)
    b.box((0, 0, zp - .06), (w, d, .12), WOOD); P.solid(0, 0, -.4, w, d, zp + .4); [b.box((0, -d / 2 + .1 + i * (d - .2) / 16, zp + .012), (w, .03, .012), WOODD) for i in range(17)] if L == 0 else None
    hw, hd, y = 6.2, 5.2, 1.2; H = 2.6; Fs = faces(b, hw, hd, 0, y, zp)
    for i, F in enumerate(Fs):
        l = F.L; ho = [(.9, .02, 1.8, 2.05, 0), (2.7, .85, 3.7, 1.85, 0), (4.4, .85, 5.4, 1.85, 0)] if i == 0 else [(l / 2 - .6, .85, l / 2 + .6, 1.85, 0)]; F.wall(0, 0, l, H, ho, C, L, .06)
        for a, z0, c, z1, _ in ho:
            if z0 < .1: F.door(a, z0, c, z1, C2, L, .05, 1, 0, 1)
            else: F.glaze(a, z0, c, z1, rg, L, .05, 2, 1, C2, .06); [F.box(a - .5 if s < 0 else c + .02, z0, a - .02 if s < 0 else c + .5, z1, 0, .05, C2) for s in (-1, 1)] if L < 2 else None
        if L == 0: [F.box(0, z, l, z + .02, 0, .018, C, ('left', 'right')) for z in np.arange(.22, H, .22)]
        F.box(0, 0, .1, H, 0, .04, C2); F.box(l - .1, 0, l, H, 0, .04, C2)
    P.solid(0, y, zp, hw, hd, H + .5); rz_, y0, y1 = zp + H + 1.15, -d / 2 + .1, y + hd / 2 + .5; X = hw / 2 + .55; V = [(-X, y0, zp + 2.35), (X, y0, zp + 2.35), (X, y, rz_), (-X, y, rz_), (X, y1, zp + 2.35), (-X, y1, zp + 2.35)]; b.add(V, [(0, 1, 2, 3), (3, 2, 4, 5)], ZINC); b.add([(p[0], p[1], p[2] - .04) for p in V], [(3, 2, 1, 0), (5, 4, 2, 3)], WOODL)
    for s in (-1, 1): b.add([(s * hw / 2, y - hd / 2, zp + H), (s * hw / 2, y + hd / 2, zp + H), (s * hw / 2, y, rz_ - .1)], [(0, 1, 2), (2, 1, 0)], C)
    if L < 2:
        n = 26 if L == 0 else 8; [b.tube([(-X + 2 * X * i / n, y0, zp + 2.37), (-X + 2 * X * i / n, y, rz_ + .02), (-X + 2 * X * i / n, y1, zp + 2.37)], .022, ZINC, 3, caps=False) for i in range(n + 1)]
        for x in (-3.3, 0, 3.3): b.tube([(x, -d / 2 + .3, zp), (x, -d / 2 + .3, zp + 2.4)], .06, C2, 6)
        R_ = Face(b, (-3.3, -d / 2 + .3, zp), (1, 0, 0), L); R_.rail(0, 3.3, 0, 0, .85, C2, L, 'bars', .28, False); rede_c(b, (-3.2, -d / 2 + .5, zp + 2.0), (-.1, -d / 2 + .9, zp + 2.0), Mat(('d9433a', '2f7fc4', 'f0b429')[seed % 3], .9), Mat('f0ead8', .9), L, .95, .5)
        for i in range(5 if L == 0 else 2): x = 1.0 + i * .5; b.revolve([(0, 0), (.13, 0), (.13, .26)], Mat(('c8322b', 'f0bf2e', '9aa0a4')[i % 3], .5), 8, 'z', (x, -d / 2 + .25, zp)); [b.tube([(x, -d / 2 + .25, zp + .2), (x + .16 * math.cos(a), -d / 2 + .25 + .16 * math.sin(a), zp + .55)], [.03, .008], PLANT, 4, caps=False) for a in np.arange(5) * TAU / 5 + i]; b.sphere((x, -d / 2 + .25, zp + .58), .07, Mat(('e8297b', 'f0bf2e', 'e8642c')[i % 3], .7), 4, 6)
        b.revolve([(.42, 0), (.5, .5), (.5, .85), (.2, 1.0), (0, 1.0)], TANK, 12 if L == 0 else 7, 'z', (3.6, 3.4, zp)); b.tube([(-3.7, 3.6, zp), (-3.7, 3.6, zp + 4.4)], .03, METAL, 4); b.revolve([(0, 0), (.36, .1), (.4, .16)], METAL, 10 if L == 0 else 6, 'x', (-3.7, 3.6, zp + 4.4))
        b.tube([(-3.9, -2.2, zp + .9), (-3.9, 2.6, zp + .9)], .008, OFFW, 3); [b.add([(-3.9, y_, zp + .9), (-3.9, y_ + .5, zp + .9), (-3.88, y_ + .48, zp + .25), (-3.88, y_ + .02, zp + .25)], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat(c, .9)) for y_, c in zip((-2, -1.3, -.6, .2, 1.0, 1.8), ('d9433a', 'f0ead8', '2f7fc4', 'f0b429', 'f0ead8', '3f9b57'))]
    P.light((0, -d / 2 + 1., zp + 2.), 'ffd9a0', 7); P.x['air'] = 1; return P


def mesa_b(b, x, y, z, L, C, P=None):
    b.revolve([(.55, .70), (.55, .74), (0, .74)], WOODL, 14 if L == 0 else 7, 'z', (x, y, z)); b.tube([(x, y, z), (x, y, z + .7)], .06, WOODD, 6)
    if P: P.solid(x, y, z, .9, .9, .74)
    if L == 2: return
    for a in np.arange(4) * math.pi / 2 + .5:
        q = np.array((x + 1.0 * math.cos(a), y + 1.0 * math.sin(a), z)); b.revolve([(.2, .42), (.2, .46), (0, .46)], C, 10 if L == 0 else 6, 'z', tuple(q)); [b.tube([q + (.14 * math.cos(e), .14 * math.sin(e), .43), q + (.19 * math.cos(e), .19 * math.sin(e), 0)], .018, WOODD, 4, caps=False) for e in np.arange(4) * math.pi / 2] if L == 0 else None
    if L == 0: Fe.bottle(b, x + .15, y + .1, z + .74, Mat('4a2a12', .15), 1); [Fe.cup(b, x + e, y - .12, z + .74, Mat('e8dcb0', .1), 1) for e in (-.2, .02)]; Fe.bowl(b, x - .16, y + .16, z + .74, .13, Mat('f0ead8', .4), 1, 'e0a43a')


def flut_r(L):
    """Floating restaurant: a deck on logs under a great straw roof, tables, a counter with bottles, strings of lamps, the name over the landing."""
    P = Prefab(19, 14, 8.2, seed=7); b, rg = P.b, P.rg; w, d, zp = 18., 13., .66; toras(b, w, d, L, 0, 7); b.box((0, 0, zp - .06), (w, d, .12), WOOD); P.solid(0, 0, -.4, w, d, zp + .4); [b.box((-w / 2 + .3 + i * (w - .6) / 40, 0, zp + .012), (.03, d, .012), WOODD) for i in range(41)] if L == 0 else None
    colmo(b, anel_ret(w - 2.2, d - 2.2, zp + 2.75, zp + 6.6, 34 if L == 0 else 12, .8), 9, 14, L, rg); P.solid(0, 0, zp + 3.6, 13, 6, 2)
    for x in np.linspace(-w / 2 + 1.1, w / 2 - 1.1, 5):
        for y in (-d / 2 + 1.1, d / 2 - 1.1): b.tube([(x, y, zp), (x, y, zp + 2.95)], .11, TORA, 8 if L == 0 else 4); P.solid(x, y, zp, .28, .28, 2.9)
    if L < 2: [b.tube([(-w / 2 + 1.1, y, zp + 2.75), (w / 2 - 1.1, y, zp + 2.75)], .09, TORA, 6) for y in (-d / 2 + 1.1, d / 2 - 1.1)]; [b.tube([(x, -d / 2 + 1.1, zp + 2.75), (x, d / 2 - 1.1, zp + 2.75)], .08, TORA, 6) for x in np.linspace(-w / 2 + 1.1, w / 2 - 1.1, 5)]
    CB = Mat('1fa3a0', .6)
    for x, y in ((-6.2, -3.4), (-2.4, -3.6), (2.2, -3.4), (6.2, -3.5), (-6.2, .2), (-2.2, .1), (6.3, .2)): mesa_b(b, x, y, zp, L, CB, P)
    # the counter and the kitchen
    b.box((0, 2.9, zp + .55), (9., .6, 1.1), Mat('e8a23c', .8), .03, 1); b.box((0, 2.85, zp + 1.13), (9.3, .85, .07), WOODL, .02, 1); P.solid(0, 2.9, zp, 9.3, .8, 1.16); K = Face(b, (-5., 5.3, zp), (1, 0, 0), L); K.wall(0, 0, 10., 2.7, [(4.4, 0, 5.6, 2.05, 0)], Mat('2f8fa8', .85), L, .1); b.box((0, 5.75, zp + 1.35), (10., .8, 2.7), Mat('2f8fa8', .85)); P.solid(0, 5.6, zp, 10., 1., 2.8)
    if L < 2:
        [K.box(x, z, x + 3.4, z + .05, 0, .3, WOODL) for x in (.6, 6.0) for z in (1.1, 1.6, 2.1)]; n = 9 if L == 0 else 4; [Fe.bottle(b, *K.p(x + .2 + i * 3. / n, z + .05, .16), Mat(('2f6b3a', '7a3a12', 'e0c060', '8a1f2a', 'bfe0e0')[(i + int(z * 10)) % 5], .15), max(L, 1)) for x in (.6, 6.0) for z in (1.1, 1.6, 2.1) for i in range(n)]
        F = Face(b, (-3., 2.58, zp + .1), (1, 0, 0), L); [F.box(-1.4 + i * 1.12, .1, -.4 + i * 1.12, .85, 0, .03, Mat(('d9433a', 'f0ead8', '1fa3a0')[i % 3], .8)) for i in range(8)]; [b.revolve([(.16, .72), (.16, .77), (0, .77)], WOODL, 8, 'z', (x, 2.0, zp)) or b.tube([(x, 2.0, zp), (x, 2.0, zp + .72)], .03, IRON, 5) for x in np.arange(-4, 4.1, 1.1)]
        for y in (-d / 2 + .9, d / 2 - .9): cat = [(-w / 2 + 1 + (w - 2) * i / 24, y, zp + 2.6 - .22 * math.sin(math.pi * (i % 6) / 6)) for i in range(25)]; b.tube(cat, .008, IRON, 3, caps=False); [b.sphere((q[0], q[1], q[2] - .06), .05, Mat(('ffd27a', 'ff9a6a', '9ad8ff', 'b8f0a0')[i % 4], .4, 0, 'lamp'), 4, 5) for i, q in enumerate(cat) if i % (1 if L == 0 else 3) == 0]
        for x in (-7.9, 7.9): b.revolve([(.30, -.06), (.42, -.05), (.42, .05), (.30, .06), (.30, -.06)], Mat('e8642c', .6), 16 if L == 0 else 8, 'y', (x, -d / 2 + .95, zp + 1.5))
    for s in (-1, 1): P.solid(s * (w / 2 - .06), 0, zp, .1, d, .95); R_ = Face(b, (w / 2 - .06, -d / 2, zp), (0, 1, 0), L) if s > 0 else Face(b, (-w / 2 + .06, d / 2, zp), (0, -1, 0), L); R_.rail(0, d, 0, 0, .95, WOODL, L, 'bars', .4, False)
    R_ = Face(b, (-w / 2, -d / 2 + .06, zp), (1, 0, 0), L); [R_.rail(a, c, 0, 0, .95, WOODL, L, 'bars', .4, False) for a, c in ((0, 7.4), (10.6, w))]; [P.solid(-w / 2 + (a + c) / 2, -d / 2 + .06, zp, c - a, .1, .95) for a, c in ((0, 7.4), (10.6, w))]; P.solid(0, d / 2 - .06, zp, w, .1, .95)
    S_ = Face(b, (-3.4, -d / 2 + .6, zp + 2.75), (1, 0, 0), L); S_.box(0, 0, 6.8, 1.15, -.06, .04, WOODD, ()); P.sign(S_, .12, .1, 6.68, 1.05, .06, 'nome'); [P.light((x, y, zp + 2.4), 'ffd9a0', 9) for x in (-6, 0, 6) for y in (-3, 2)]; P.x['air'] = 1; return P


def flut_p(L):
    """Floating filling station: a steel pontoon with one pump, tanks and a canopy."""
    P = Prefab(12, 8, 6, seed=9); b = P.b; w, d, zp = 11., 7., .7; AMR = Mat('f0bf2e', .5); AZ = Mat('1f5fa8', .5); b.box((0, 0, .15), (w, d, 1.1), Mat('b0452f', .7), .08, 1); b.box((0, 0, zp - .02), (w + .2, d + .2, .12), Mat('8d9296', .7, .3)); P.solid(0, 0, -.5, w, d, zp + .54)
    b.box((0, 0, zp + 4.1), (9., 5.4, .5), AMR, .04, 1); b.box((0, 0, zp + 4.36), (9.2, 5.6, .08), AZ); F = Face(b, (-4.5, -2.7, zp + 3.85), (1, 0, 0), L); P.sign(F, 1.2, .03, 7.8, .47, .03, 'nome'); P.solid(0, 0, zp + 3.8, 9, 5.4, .6)
    for s in (-1, 1): b.box((s * 3.4, .6, zp + 2.), (.28, .28, 3.9), AZ, .02, 1); P.solid(s * 3.4, .6, zp, .35, .35, 4)
    for x in (-1.1, 1.1): b.box((x, -.6, zp + .85), (.7, .5, 1.7), OFFW, .05, 1); b.box((x, -.6, zp + 1.5), (.74, .54, .45), AMR, .04, 1); Face(b, (x - .27, -.86, zp + .95), (1, 0, 0), L).rect(0, 0, .54, .3, DARK, .01); P.solid(x, -.6, zp, .75, .55, 1.75); b.tube(catmull([(x + .36, -.6, zp + 1.3), (x + .75, -.6, zp + .5), (x + .5, -.75, zp + 1.1)], 4 if L == 0 else 1), .025, RUBB, 5) if L < 2 else None
    K = faces(b, 2.6, 2.2, 0, 2.2, zp); [Q.wall(0, 0, Q.L, 2.5, [(.4, .9, Q.L - .4, 1.9, 0)], OFFW, L, .05) for Q in K]; [Q.glass(.4, .9, Q.L - .4, 1.9, -.03 if L == 0 else .01, GL, 'loja', 2, 0, 1) for Q in K]; b.box((0, 2.2, zp + 2.56), (2.9, 2.5, .14), AZ); P.solid(0, 2.2, zp, 2.6, 2.2, 2.6)
    if L < 2: [b.revolve([(0, 0), (.3, 0), (.3, .85), (0, .85)], Mat(c, .5), 10 if L == 0 else 6, 'z', (x, 2.8, zp)) for x, c in ((-4.4, 'c8322b'), (-3.7, '1f5fa8'), (4.2, 'c8322b'))]; [b.revolve([(.24, -.09), (.36, -.06), (.36, .06), (.24, .09), (.24, -.09)], RUBB, 10, 'y', (x, -d / 2 - .08, .4)) for x in np.arange(-4.5, 4.6, 1.8)]
    P.light((0, -.5, zp + 3.6), 'eaf4ff', 11); P.x['air'] = 1; return P


def maloca(L):
    """The great round house of the forest peoples: straw from the ridge almost to the ground, woven walls with painted bands, posts, hammocks and the hearth inside. Open to visitors."""
    P = Prefab(23, 23, 13.5, seed=11); b, rg = P.b, P.rg; R0 = 10.6; m = 84 if L == 0 else 26 if L == 1 else 12; ring = lambda r, z: [(r * math.cos(TAU * i / m), r * math.sin(TAU * i / m), z) for i in range(m)]
    colmo(b, lambda t: ring(R0 * (1 - t) ** .88 + 1.1 * t, 2.75 + 8.6 * t ** .92), 13, m, L, rg, True, .2); colmo(b, lambda t: ring(1.9 * (1 - t) + .06 * t, 11.6 + 1.6 * t), 3, m, max(L, 1), rg, False, .15); [b.tube([(1.0 * math.cos(a), 1.0 * math.sin(a), 11.0), (1.3 * math.cos(a), 1.3 * math.sin(a), 12.0)], .05, TORA, 4, caps=False) for a in np.arange(8) * TAU / 8] if L < 2 else None
    n = 40 if L < 2 else 14; rw = 9.5; H = 2.95; VM, PT, CR = Mat('a8321f', .9), Mat('1f1a16', .9), Mat('d9c08a', .95); porta = lambda a: abs(math.sin(a)) > .985
    for i in range(n):
        a0, a1 = TAU * i / n, TAU * (i + 1) / n; am = (a0 + a1) / 2
        if porta(am): continue
        p, q = (rw * math.cos(a0), rw * math.sin(a0)), (rw * math.cos(a1), rw * math.sin(a1)); u = np.array(q) - p; l = np.linalg.norm(u); F = Face(b, (*p, 0), (*(u / l), 0), L); F.rect(0, 0, l, H, CR); I = Face(b, (*q, 0), (*(-u / l), 0), L); I.rect(0, 0, l, H, PALHA2, .08) if L < 2 else None; P.solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0, l + .05, .3, H, math.atan2(u[1], u[0]))
        if L < 2:
            F.box(0, .18, l, .28, 0, .02, PT); F.box(0, 1.62, l, 1.72, 0, .02, PT); k = 2 if L == 0 else 1
            for j in range(k): x0, x1 = l * j / k, l * (j + 1) / k; xm = (x0 + x1) / 2; F.b.add([F.p(x0, .42, .02), F.p(xm, .92, .02), F.p(xm, 1.12, .02), F.p(x0, .62, .02)], [(0, 1, 2, 3), (3, 2, 1, 0)], VM); F.b.add([F.p(xm, .92, .02), F.p(x1, .42, .02), F.p(x1, .62, .02), F.p(xm, 1.12, .02)], [(0, 1, 2, 3), (3, 2, 1, 0)], VM); F.b.add([F.p(xm - .14, 1.32, .02), F.p(xm, 1.18, .02), F.p(xm + .14, 1.32, .02), F.p(xm, 1.46, .02)], [(0, 1, 2, 3), (3, 2, 1, 0)], PT)
    for s in (-1, 1): # door frames of carved logs
        for e in (-1, 1): b.tube([(e * 1.5, s * 9.6, 0), (e * 1.42, s * 9.6, 2.75)], .15, TORA, 8 if L == 0 else 4); P.solid(e * 1.5, s * 9.7, 0, .4, .4, 2.6)
        b.tube([(-1.75, s * 9.6, 2.72), (1.75, s * 9.6, 2.72)], .12, TORA, 8 if L == 0 else 4)
    b.revolve([(rw + .4, .02), (0, .04)], Mat('8a5f40', 1.), m, 'z', (0, 0, 0)); P.solid(0, 0, 2.6 + 3.2, 11, 11, 3.5)
    ps = [(5.4 * math.cos(a), 5.4 * math.sin(a)) for a in np.arange(8) * TAU / 8 + TAU / 16]
    for x, y in ps: b.tube([(x, y, 0), (x, y, 6.6)], .17, TORA, 8 if L == 0 else 4) if L < 2 else None; P.solid(x, y, 0, .4, .4, 6)
    if L < 2:
        [b.tube([(*p, 6.5), (*q, 6.5)], .11, TORA, 6) for p, q in zip(ps, ps[1:] + ps[:1])]; RD = [Mat(c, .9) for c in ('d9c08a', 'a8321f', 'f0ead8', '1f5f6a')]
        [rede_c(b, (*ps[i], 2.3), (*(np.array(ps[i]) * 1.68 * np.array((1, 1))), 2.3), RD[i % 4], RD[(i + 1) % 4], L, .85, .5) for i in (0, 3, 4, 7)]
        for i in range(12 if L == 0 else 6): a = TAU * i / 12; b.sphere((.8 * math.cos(a), .8 * math.sin(a), .08), (.17, .15, .13), GRAND, 5, 7)
        [b.tube([(.55 * math.cos(a), .55 * math.sin(a), .1), (-.15 * math.cos(a), -.15 * math.sin(a), .3)], .07, WOODD, 6) for a in (.3, 1.6, 2.8, 4.2, 5.3)]; b.sphere((0, 0, .2), (.3, .3, .1), Mat('ff7a2a', .5, 0, 'lamp'), 5, 8); Fe.pot(b, 0, 0, .34, .34, .4, PRETO, L); BAR = [Mat(c, .9) for c in ('b0683c', '8a4a2c', 'd9b07a')]
        for i, (x, y) in enumerate(((-7.6, 3.2), (-7.9, 2.3), (-7.2, 4.0), (7.4, 3.6), (7.8, 2.7))): k = (.32, .26, .38, .34, .28)[i]; b.revolve([(0, 0), (k * .6, 0), (k, k * .9), (k * .8, k * 1.6), (k * .45, k * 1.8), (k * .6, k * 2.1)], BAR[i % 3], 14 if L == 0 else 7, 'z', (x, y, .03)); b.revolve([(k * 1.004, k * .8), (k * 1.004, k * 1.0)], PT if i % 2 else VM, 14 if L == 0 else 7, 'z', (x, y, .03))
        for s in (-1, 1): b.tube([(s * 7.4, -4.6, .42), (s * 8.3, -1.0, .42)], .2, TORA, 8 if L == 0 else 5); P.solid(s * 7.85, -2.8, 0, .7, 3.8, .6)
    P.olho((0, 2.5, 1.7), (6.5, 0, 1.7), (-6.5, 0, 1.7), (0, -6.5, 1.7), (0, 6.5, 1.7)); P.light((0, 0, 1.6), 'ff9a4a', 12); P.light((0, -10.8, 2.4), 'ffc98a', 8); return P


def torre_m(L):
    """Lookout above the forest: a steel tower with a stair that winds up along its four sides to a roofed deck."""
    n = 14; dz = 2.; H = n * dz; P = Prefab(9, 9, H + 5, seed=12); b = P.b; AC = Mat('7f8f86', .5, .5); AC2 = Mat('5f6f68', .55, .5); s0 = 3.3; r = .11; C = [(-s0, -s0), (s0, -s0), (s0, s0), (-s0, s0)]; nd = 10
    for x, y in C: b.tube([(x, y, 0), (x, y, H + 3.2)], r, AC, 8 if L == 0 else 4); b.box((x, y, .2), (.9, .9, .4), CONC); P.solid(x, y, 0, .4, .4, H)
    for k in range(n + 1):
        z = k * dz
        if L < 2 or k % 2 == 0:
            for i in range(4): p, q = C[i], C[(i + 1) % 4]; b.tube([(*p, z + .02), (*q, z + .02)], .06, AC, 5 if L == 0 else 3, caps=False); (b.tube([(*p, z), (*q, z + dz)], .035, AC2, 4 if L == 0 else 3, caps=False), b.tube([(*q, z), (*p, z + dz)], .035, AC2, 4 if L == 0 else 3, caps=False)) if k < n and L < 2 else None
    si = 2.35; ci = [(-si, -si), (si, -si), (si, si), (-si, si)]; lw = 1.25; run = 2 * si - lw # flights run between the corner landings
    for k in range(n):
        i = k % 4; p, q = np.array(ci[i]), np.array(ci[(i + 1) % 4]); u = (q - p) / np.linalg.norm(q - p); v = np.array((-u[1], u[0])); a, c = p + u * lw / 2, q - u * lw / 2; z = k * dz; ang = math.atan2(u[1], u[0])
        if L < 2: stairs(b, (*a, z), (*c, z + dz), lw, AC2, nd, False)
        else: b.add([(*(a - v * lw / 2), z), (*(c - v * lw / 2), z + dz), (*(c + v * lw / 2), z + dz), (*(a + v * lw / 2), z)], [(0, 1, 2, 3), (3, 2, 1, 0)], AC2)
        for j in range(nd): m = a + u * run * (j + .5) / nd; P.solid(m[0], m[1], z + dz * (j + 1) / nd - .2, run / nd + .02, lw, .2, ang)
        b.box((q[0], q[1], z + dz - .05), (lw, lw, .1), AC2, 0, 1, None); P.solid(q[0], q[1], z + dz - .12, lw, lw, .12)
        for e in (-1, 1): # rails on both sides of the flight and around the landing
            o = v * (lw / 2 - .03) * e; [b.tube([(*(a + o), z + h_), (*(c + o), z + dz + h_)], .028 if h_ > 1 else .018, AC, 5 if L == 0 else 3, caps=False) for h_ in ((1.02, .55) if L == 0 else (1.02,))] if L < 2 else None
            if L == 0: [b.tube([(*(a + u * run * j / 5 + o), z + dz * j / 5 + .02), (*(a + u * run * j / 5 + o), z + dz * j / 5 + 1.02)], .018, AC, 4, caps=False) for j in range(6)]
            for j in range(4): m = a + u * run * (j + .5) / 4 + v * (lw / 2) * e; P.solid(m[0], m[1], z + dz * j / 4, run / 4, .06, 1.35, ang)
        for w_ in (u, -v): m = q + w_ * lw / 2; t = np.array((-w_[1], w_[0])); P.solid(m[0], m[1], z + dz, .06, lw, 1.05, math.atan2(w_[1], w_[0])); [b.tube([(*(m - t * lw / 2), z + dz + h_), (*(m + t * lw / 2), z + dz + h_)], .028, AC, 5 if L == 0 else 3, caps=False) for h_ in (.55, 1.02)] if L < 2 and k < n - 1 else None
    # the deck at the top leaves the last landing open; the last flight ends at the corner ci[n % 4]
    zt = H; e = ci[n % 4]; W = 4.1
    for x0, x1, y0, y1 in ((-W, W, -W, -si - lw / 2), (-W, W, si + lw / 2, W), (-W, -si - lw / 2, -si - lw / 2, si + lw / 2), (si + lw / 2, W, -si - lw / 2, si + lw / 2), (-si + lw / 2, si - lw / 2, -si + lw / 2, si - lw / 2)): b.box(((x0 + x1) / 2, (y0 + y1) / 2, zt - .06), (x1 - x0, y1 - y0, .12), WOODL); P.solid((x0 + x1) / 2, (y0 + y1) / 2, zt - .12, x1 - x0, y1 - y0, .12)
    # landing and the two sides next to it that carry no flight below
    for i in range(4):
        p, q = np.array(ci[i]), np.array(ci[(i + 1) % 4])
        if i == (n - 1) % 4: continue
        u = (q - p) / np.linalg.norm(q - p); m = (p + q) / 2; l = 2 * si + (lw if i != n % 4 else lw); b.box((m[0], m[1], zt - .06), (l if abs(u[0]) > .5 else lw, lw if abs(u[0]) > .5 else l, .12), WOODL); P.solid(m[0], m[1], zt - .12, l if abs(u[0]) > .5 else lw, lw if abs(u[0]) > .5 else l, .12)
    for i, F in enumerate(faces(b, 2 * W, 2 * W, 0, 0, zt)): F.rail(0, 2 * W, 0, -.05, 1.1, AC, L, 'bars', .16, False); m = F.p(W, 0, -.05); P.solid(m[0], m[1], zt, 2 * W if i % 2 == 0 else .08, .08 if i % 2 == 0 else 2 * W, 1.15)
    hip_roof(b, 7.4, 7.4, zt + 3.2, 1.7, Mat('5f8a5a', .6, .3), 0, 0, .7, L); P.light((0, 0, zt + 2.6), 'fff0d0', 9); P.light((0, -3, 2.4), 'fff0d0', 8); F = Face(b, (-1.6, -s0 - .12, 2.3), (1, 0, 0), L); F.box(0, 0, 3.2, .7, 0, .05, WOODD); P.sign(F, .08, .06, 3.12, .64, .07, 'nome'); P.x['topo'] = [round(float(e[0]), 2), round(zt, 2), round(float(-e[1]), 2)]; return P


def boto_v(L, curva=.0):
    """Pink river dolphin: long beak, round forehead, a low ridge on its back, broad paddles."""
    import sdf as S; P = Prefab(1.1, 3., .8); P.solid(0, 0, -.3, .6, 2.2, .6)
    def f(p):
        p = p.copy(); t = p[:, 2]; p[:, 1] = p[:, 1] + curva * t * t; ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]
        corpo = S.chain(p, [(0, .02, -1.28), (0, .0, -1.0), (0, -.02, -.6), (0, -.02, -.1), (0, .0, .35), (0, .0, .7), (0, .01, .95)], [.045, .085, .175, .26, .265, .21, .15], .1); testa = S.ell(p, (0, .085, .98), (.125, .115, .15)); bico = S.union([S.cone(p, (0, .0, 1.02), (0, -.035, 1.5), .085, .036), S.cone(p, (0, -.045, 1.0), (0, -.065, 1.46), .07, .032)], .012); crista = S.ell(p, (0, .2, -.2), (.035, .13, .42))
        nad = S.ell(S.rot(S.rot(ax, (.2, -.13, .52), 'z', -28), (.2, -.13, .52), 'y', 34), (.42, -.13, .50), (.27, .032, .125)); cauda = S.ell(S.rot(ax, (.0, .02, -1.28), 'y', 24), (.25, .02, -1.36), (.29, .026, .115)); d = S.smin(S.smin(S.smin(corpo, testa, .09), bico, .05), crista, .08); d = S.smin(S.smin(d, nad, .06), cauda, .05); boca = S.ell(ax, (.06, -.03, 1.25), (.05, .004, .30)); resp = S.ell(p, (0, .2, .93), (.022, .018, .012)); return S.smax(S.smax(d, -boca, .008), -resp, .008) + S.noise(p, 60, 3) * .0012
    def look(p, n):
        x, y, z = np.abs(p[:, 0]), p[:, 1] + curva * p[:, 2] ** 2, p[:, 2]; k = S.noise(p, 7, 4); olho = np.exp(-(((z - 1.0) / .02) ** 2 + ((y - .035) / .017) ** 2) ** 2) * Fe.step(.08, .11, x); c = Fe.tint('e88c9c', (.5 + .5 * k, 'dd7f92'), (Fe.step(.1, .26, y + .05 * k) * .62, 'a98692'), (Fe.step(-.02, -.2, y) * .7, 'f4bfc4'), (Fe.step(1.1, 1.4, z) * .4, 'c98a96'), (np.exp(-((y + .03) / .008) ** 2) * Fe.step(1.0, 1.06, z) * .8, '7a4450'), (olho, '120c0c')); return c, np.where(olho > .5, .1, .32)
    P.b = Builder(); return Fe.fur(P, f, (-.62, -.42 - max(0, curva * 2.3), -1.55), (.62, .42, 1.62), L, look, (5200, 1300, 320), ground=-9.)


def gira(q, s, rx=0., rz=0., at=(0, 0, 0)):
    """A baked body scaled, pitched by rx, turned by rz and moved."""
    cx, sx, cz, sz = math.cos(rx), math.sin(rx), math.cos(rz), math.sin(rz); A = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1.]]) @ np.array([[1., 0, 0], [0, cx, -sx], [0, sx, cx]]); return Baked(q.pos @ A.T * s + np.asarray(at, float), q.nrm @ A.T, q.col.copy(), q.pbr.copy(), q.idx.copy())


def boto_e(L):
    """Fountain of the square: two pink dolphins leap out of a wave of blue tiles."""
    P = Prefab(11, 11, 6.4, seed=13); b, rg = P.b, P.rg; n = 32 if L == 0 else 16 if L == 1 else 10; b.revolve([(5.4, 0), (5.4, .5), (5.1, .62), (4.8, .62), (4.8, .2)], MARM, n, 'z', (0, 0, 0)); P.solid(0, 0, 0, 7.6, 7.6, .62); P.solid(0, 0, 0, 10.6, 4, .62); P.solid(0, 0, 0, 4, 10.6, .62); b.revolve([(4.82, .46), (0, .46)], AGUA, n, 'z', (0, 0, 0))
    if L < 2: [Face(b, (5.41 * math.cos(a), 5.41 * math.sin(a), .1), (-math.sin(a), math.cos(a), 0), L).rect(-.2, 0, .2, .32, (TZ, TB, TA, TV)[i % 4], .01) for i, a in enumerate(np.arange(48 if L == 0 else 24) * TAU / (48 if L == 0 else 24))]
    # the wave: a curl of small tiles
    nu, nv = (18, 12) if L == 0 else (10, 7) if L == 1 else (6, 4); G = np.array([[((1.9 - 1.3 * v) * math.cos(u) * (1 + .25 * math.sin(3 * u)), (1.9 - 1.3 * v) * math.sin(u), .3 + 2.3 * v ** .8 + .35 * math.sin(3 * u + 1) * v) for u in np.linspace(0, TAU, nu, endpoint=False)] for v in np.linspace(0, 1, nv)]); b.grid(G, None, closed_v=True, matfn=lambda i, j: (TZ, Mat('2f8fc0', .25), TB, Mat('1f7f9a', .25), TZ)[(i * 2 + j) % 5]); b.add([tuple(v) for v in G[-1]], [tuple(range(nu))], TB)
    q = boto_v(L, .16).cards; P.cards = joinb([gira(q, 1.75, -.92, .5, (.75, -.7, 3.75)), gira(q, 1.5, -.3, .5 + math.pi, (-1.15, 1.0, 3.35))]); [P.solid(x, y, 0, 1.6, 1.6, 4.6) for x, y in ((.5, -.4), (-.8, .6))]
    if L < 2: [b.tube(catmull([(3.4 * math.cos(a), 3.4 * math.sin(a), .5), (2.9 * math.cos(a), 2.9 * math.sin(a), 1.5), (2.1 * math.cos(a), 2.1 * math.sin(a), 1.3), (1.8 * math.cos(a), 1.8 * math.sin(a), .5)], 3), [.03], Mat('d9eef2', .1), 4, caps=False) for a in np.arange(8) * TAU / 8 + .2]
    P.light((0, -3, 1.2), 'bfe6ff', 9); return P


PATINA = Mat('5f8574', .62, .15)
def mon_p(L):
    """The monument to the opening of the ports, on the square of the waves in Manaus: round steps and a basin, four bows of bronze ships for four continents, green columns at the corners of the pier and on top a woman with a torch, Mercury sitting on the globe at her side."""
    import esculturas as Es; from props import text; from carkit import M4
    P = Prefab(13.2, 13.2, 15.0, seed=14); b = P.b; n = (32, 18, 10)[L]; PD, PD2 = Mat('c4af99', .82), Mat('a28d78', .86); VC = Mat('5d7c6b', .3); BZ = Mat('75634c', .48, .25); oc = lambda m, c: [(m, -c), (m, c), (c, m), (-c, m), (-m, c), (-m, -c), (-c, -m), (c, -m)]; z = degraus(b, 6.6, 5, .17, MARM, n, 0., t=.36); [P.solid(0, 0, 0, 12.2 - .72 * i, 5.4 - .3 * i, .17 * (i + 1), a) for i in range(5) for a in np.arange(4) * math.pi / 4]
    b.revolve([(5.0, 0), (5.0, .82), (5.12, .86), (5.12, .98), (4.5, .98), (4.5, .10)], PD, n, 'z', (0, 0, z)); b.revolve([(4.52, .66), (0, .66)], AGUA, n, 'z', (0, 0, z)); [P.solid(0, 0, z, 10.1, 4.2, .98, a) for a in np.arange(4) * math.pi / 4]
    for m, c, z0, z1, q in ((2.15, 1.40, 0, .35, PD2), (1.95, 1.25, .35, 3.6, PD), (2.12, 1.38, 3.6, 3.78, PD2), (2.28, 1.48, 3.78, 3.95, PD), (1.62, 1.12, 3.95, 4.80, PD), (1.72, 1.2, 4.68, 4.82, PD2), (1.62, 1.18, 7.70, 7.98, PD), (1.86, 1.36, 7.98, 8.12, PD2), (2.06, 1.50, 8.12, 8.32, PD), (1.62, 1.18, 8.32, 8.55, PD2)): b.extrude(oc(m, c), z + z0, z + z1, q)
    P.solid(0, 0, z, 4.0, 4.0, 3.95); P.solid(0, 0, z, 3.4, 3.4, 9.9); b.box((0, 0, z + 6.25), (2.1, 2.1, 2.9), PD, .04 if L == 0 else 0, 1); C_ = []
    for k in range(4):
        a = k * math.pi / 2; u, s = np.array((math.sin(a), -math.cos(a), 0)), np.array((math.cos(a), math.sin(a), 0)); up = np.array((0, 0, 1.)); C_.append(Es.proa(L, 1.22, z + 1.72, tuple((u * 2.15)[:2]), a)); W = np.c_[s, up, -u] * (1, 1, -1)
        if L < 2:
            text(b, ('EUROPA', 'AFRICA', 'AMERICA', 'ASIA')[k], .20, BZ, M4(np.c_[s, up, u], tuple(u * 1.965 + up * (z + 2.95)))); d = (u + s) / math.sqrt(2); t = (s - u) / math.sqrt(2); c = d * 2.29 + up * (z + 1.95)  # an anchor on the slanting face
            b.tube([tuple(c + up * .85), tuple(c - up * .75)], .06, BZ, 6); b.tube([tuple(c + up * .62 - t * .34), tuple(c + up * .62 + t * .34)], .05, BZ, 6); b.tube([tuple(c + t * .58 * math.sin(w) - up * (.30 + .45 * math.cos(w) - .0)) for w in np.linspace(-1.35, 1.35, 9)], [.03, .05, .06, .07, .075, .07, .06, .05, .03], BZ, 6); b.tube([tuple(c + up * (.97 + .11 * math.cos(w)) + t * .11 * math.sin(w)) for w in np.linspace(0, TAU, 9)], .03, BZ, 5); b.tube([tuple(c + t * (.22 * math.sin(w * 2.2)) + up * (.55 - .30 * w) + d * .04) for w in np.linspace(0, 3.6, 12)], .032, BZ, 5)
            c = u * 1.66 + up * (z + 4.32); [b.tube([tuple(c - up * .28 + u * .05), tuple(c + s * .46 * math.sin(w) + up * (.36 * math.cos(w) - .02) + u * .10)], [.03, .10], BZ, 6) for w in np.linspace(-1.35, 1.35, 7)]; b.sphere(tuple(c - up * .16 + u * .10), (.20, .20, .20), BZ, 6, 9); c = d * 1.98 + up * (z + 4.22); b.sphere(tuple(c), (.30, .30, .24), PD2, 6, 9); b.sphere(tuple(c + up * .22), (.17, .17, .20), PD2, 5, 8)
            c = u * 1.07 + up * (z + 6.62)  # shield with the eagle, or the plate with its lines
            if k % 2 == 0: b.sphere(tuple(c), tuple(np.abs(s) * .40 + np.abs(u) * .09 + up * .52), BZ, 9, 14); b.sphere(tuple(c + u * .05), tuple(np.abs(s) * .26 + np.abs(u) * .09 + up * .36), BZ, 8, 12); b.sphere(tuple(c + up * .62 + u * .05), (.11, .11, .14), BZ, 5, 8); [b.tube([tuple(c + up * .50 + s * e * .08), tuple(c + up * (.80 - .10 * i) + s * e * (.34 + .07 * i))], [.05, .02], BZ, 5) for e in (-1, 1) for i in range(4)]
            if L == 0: [b.box(tuple(u * 1.06 + up * (z + 5.75 - .13 * i)), tuple(np.abs(s) * (.95 - .16 * (i % 3)) + np.abs(u) * .02 + up * .045), BZ) for i in range(6 if k % 2 == 0 else 0)]
        for e in (-1, 1): coluna_c(b, *(u * 1.42 + s * e * .98)[:2], z + 4.82, 2.88, .165, VC, L)
    b.revolve([(1.50, 0), (1.44, .14), (1.22, .30), (1.16, .95), (1.34, 1.08), (1.38, 1.30), (0, 1.32)], PD, n, 'z', (0, 0, z + 8.55)); L < 2 and [b.tube([(1.24 * math.cos(q0 + w * .70), 1.24 * math.sin(q0 + w * .70), z + 9.38 - .34 * math.sin(math.pi * w)) for w in np.linspace(0, 1, 7)], [.035, .06, .085, .095, .085, .06, .035], BZ, 6) for q0 in np.arange(8) * TAU / 8]
    C_.append(Es.portos(L, 3.3, z + 9.90)); C_[-1].pos[:, 0] -= .34; P.cards = Es.junta(*C_); [P.light((x, y, 1.6), 'ffe6bf', 13) for x, y in ((-5.4, -5.4), (5.4, -5.4), (0, 6.6))]; P.light((.02, -.2, z + 13.6), 'ffcf80', 7); return P


def banca_x(L):
    """Fishmonger of the river: tiled counter with ice, tambaqui, pirarucu and little jaraqui, a scale and a knife block."""
    P = Prefab(3.8, 2.2, 2.7, seed=15); b, rg = P.b, P.rg; P.solid(0, .1, 0, 3.5, 1.4, 1.); F = Face(b, (-1.75, -.55, 0), (1, 0, 0), L); b.box((0, .15, .44), (3.5, 1.4, .88), OFFW, .02, 1); nx = 14 if L == 0 else 0
    [F.rect(i * .25 + .01, j * .25 + .05, i * .25 + .24, j * .25 + .28, (TB, TZ)[(i + j) % 2], .012) for i in range(nx) for j in range(3)]; b.box((0, .1, .92), (3.6, 1.5, .08), MARM, .02, 1); b.box((0, .1, .99), (3.3, 1.2, .08), Mat('dfeef2', .2), .03, 1); z = 1.04
    if L < 2:
        [Fe.fish(b, -1.25 + .62 * (i % 3), -.22 + .34 * (i // 3), z, .52, '6a6f4a', L, .15 * (-1) ** i) for i in range(6 if L == 0 else 3)]; Fe.fish(b, 1.0, .32, z + .02, 1.25, '8a5a4a', L, .06); [Fe.fish(b, .72 + .24 * (i % 4), -.36 + .15 * (i // 4), z, .24, 'a9a48a', L, 1.45) for i in range(8 if L == 0 else 4)]
        b.box((1.45, .55, 1.16), (.36, .3, .3), METAL, .03, 1); b.revolve([(0, 0), (.2, .02), (.2, .04)], METAL, 12 if L == 0 else 6, 'z', (1.45, .5, 1.33)); b.box((-1.5, .62, 1.12), (.22, .16, .24), WOODL); [b.box((-1.56 + i * .06, .62, 1.3), (.025, .09, .14), PRETO) for i in range(3)]
        for s in (-1, 1): b.tube([(s * 1.72, .75, 0), (s * 1.72, .75, 2.6)], .03, METAL, 5); b.tube([(s * 1.72, -.7, .95), (s * 1.72, -.7, 2.35)], .025, METAL, 5)
        for i in range(3): x = -1.0 + i * .95; b.tube([(x, -.68, 2.3), (x, -.68, 2.08)], .006, IRON, 3); Fe.fish(b, 0, 0, 0, .01, '6a6f4a', 1) if False else b.box((x, -.68, 1.92), (.42, .02, .28), WHITE)
    k = 9 if L == 0 else 1; [b.add([(-1.9 + 3.8 * i / k, .95, 2.66), (-1.9 + 3.8 * (i + 1) / k, .95, 2.66), (-1.9 + 3.8 * (i + 1) / k, -1.0, 2.32), (-1.9 + 3.8 * i / k, -1.0, 2.32)], [(0, 3, 2, 1), (1, 2, 3, 0)], (Mat('1f5fa8', .85), Mat('f0ead8', .85))[i % 2]) for i in range(k)]; P.light((0, -.4, 2.1), 'f4faff', 5); return P


def banca_e(L):
    """Herbs, roots and bottled cures, gourds, heaps of manioc flour and red pepper paste."""
    P = Prefab(3.8, 2.2, 2.8, seed=16); b, rg = P.b, P.rg; P.solid(0, .1, 0, 3.5, 1.4, 1.); b.box((0, .15, .45), (3.4, 1.3, .9), WOODL, .02, 1); [b.box((-1.7 + i * .34, -.505, .45), (.02, .02, .88), WOODD) for i in range(11)] if L == 0 else None; VID = [Mat(c, .12) for c in ('7a4a1a', '3f6b2a', 'b0641f', 'c9a23a', '5a2a1a')]
    if L < 2:
        for j, (y, z) in enumerate(((.55, 1.25), (.3, 1.05))): b.box((0, y, z - .16), (3.3, .24, .05), WOOD); n = 17 if L == 0 else 7; [Fe.bottle(b, -1.55 + 3.1 * i / (n - 1), y, z - .13, VID[(i * 3 + j) % 5], max(L, 1) if L else 0 if i % 4 == 0 else 1, .3, .045, Mat(('c8322b', 'f0ead8', '1f1a16')[i % 3], .6)) for i in range(n)]
        for i, c in enumerate(('e8c84a', 'f0e6c0', 'c8401f', 'd98a2a', '8a5a2a')): x = -1.35 + i * .66; Fe.bowl(b, x, -.18, .9, .26, Mat('b98a4a', .9), L, c, .75)
        for i in range(9 if L == 0 else 4): x = -1.6 + 3.2 * i / (8 if L == 0 else 3); [b.tube([(x + rg.uniform(-.03, .03), -.62, 2.3), (x + rg.uniform(-.12, .12), -.62 + rg.uniform(-.07, .07), 1.82 + rg.uniform(-.08, .08))], [.012, .035], Mat(('5f7f3a', '7a8f4a', '8a6a3a', '4f6f3f')[(i + q) % 4], .95), 4, caps=False) for q in range(5 if L == 0 else 2)]
        for i in range(5 if L == 0 else 2): b.revolve([(0, 0), (.1, .03), (.15, .12), (.14, .15)], Mat('6a3a1c', .5), 10, 'z', (1.2 + .1 * (i % 2), .05 + .02 * i, .92 + .04 * i))
        for s in (-1, 1): b.tube([(s * 1.72, .75, 0), (s * 1.72, .75, 2.62)], .03, WOODD, 5); b.tube([(s * 1.72, -.65, .9), (s * 1.72, -.65, 2.36)], .025, WOODD, 5)
        b.tube([(-1.72, -.62, 2.32), (1.72, -.62, 2.32)], .015, IRON, 3)
    colmo(b, anel_ret(3.7, 1.9, 2.3, 2.95, 7, .15), 3, 7, L, rg, True, .1); P.light((0, -.4, 2.0), 'ffe6b8', 5); return P


def copas(L, seed=1, S=124.):
    """A piece of the roof of the forest as seen from afar: hundreds of crowns side by side, a few giants above them."""
    P = Prefab(S, S, 40, seed=seed); rg = P.rg; n = [46, 32, 21][L]; q = 11; c = S / q; K = np.array([(-S / 2 + c * (i + .5) + rg.uniform(-3, 3), -S / 2 + c * (j + .5) + rg.uniform(-3, 3), rg.uniform(6.4, 9.6), rg.uniform(12, 20)) for i in range(q) for j in range(q)] + [(rg.uniform(-.42, .42) * S, rg.uniform(-.42, .42) * S, rg.uniform(8, 12), rg.uniform(25, 31)) for _ in range(5)]); TOM_ = np.array([hexc(h) for h in ('2f5a22', '3a6a28', '27501f', '48752f', '335f2a', '5a7f34', '3f6f3a')]); cor = TOM_[rg.integers(0, 7, len(K))] * rg.uniform(.85, 1.15, (len(K), 1))
    def alt(x, y): d2 = (K[:, 0] - x[..., None]) ** 2 + (K[:, 1] - y[..., None]) ** 2; z = np.where(d2 < K[:, 2] ** 2, K[:, 3] + K[:, 2] * .8 * np.sqrt(np.maximum(0, 1 - d2 / K[:, 2] ** 2)), 8.); return z.max(-1), z.argmax(-1)
    X = np.linspace(-S / 2, S / 2, n + 1); gx, gy = np.meshgrid(X, X, indexing='ij'); bx, by = gx + rg.uniform(-.6, .6, gx.shape), gy + rg.uniform(-.6, .6, gx.shape); z, k = alt(bx, by); z = z + rg.uniform(-.8, .8, z.shape); e = 1.6; dx, dy = (alt(bx + e, by)[0] - alt(bx - e, by)[0]) / (2 * e), (alt(bx, by + e)[0] - alt(bx, by - e)[0]) / (2 * e); N_ = np.stack([-np.clip(dx, -1.6, 1.6), -np.clip(dy, -1.6, 1.6), np.ones_like(dx)], -1); N_ /= np.linalg.norm(N_, axis=-1, keepdims=True)
    ao = np.clip((z - 6) / 17, .28, 1) * np.clip(.55 + .45 * N_[..., 2], 0, 1); C_ = cor[k] * rg.uniform(.9, 1.1, z.shape + (1,)); pos = [np.stack([bx, by, z], -1).reshape(-1, 3)]; nrm = [N_.reshape(-1, 3)]; col = [np.c_[np.clip(C_.reshape(-1, 3), 0, 1), ao.reshape(-1)]]; m = n + 1; idx = [np.array([(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(n) for j in range(n)]).ravel()]; o = m * m
    for lin, nn in ((np.arange(m) * m, (0, -1, 0)), (np.arange(m)[::-1] * m + n, (0, 1, 0)), (np.arange(m)[::-1], (-1, 0, 0)), (n * m + np.arange(m), (1, 0, 0))): # the wall of trunks and leaves at each edge
        t = pos[0][lin]; f = t.copy(); f[:, 2] = -6; pos += [f, t]; nrm += [np.tile(nn, (m, 1)).astype(float)] * 2; cc = col[0][lin].copy(); cc[:, :3] *= .8; cf = cc.copy(); cf[:, :3] *= .45; cf[:, 3] = .5; col += [cf, cc]; idx.append(np.array([(o + i, o + i + 1, o + m + i + 1, o + i, o + m + i + 1, o + m + i) for i in range(n)]).ravel()); o += 2 * m
    p, q_ = np.concatenate(pos), np.concatenate(col); P.cards = Baked(p, np.concatenate(nrm), q_, np.c_[np.full(len(p), .96), np.zeros(len(p)), np.full(len(p), KIND['generic'] / 255), np.zeros(len(p))], np.concatenate(idx).astype(np.uint32)); P.solid(0, 0, -6, S, S, 20); P.x['air'] = 1; return P


from mato import PLANTAS
REG = dict(teatro_o=teatro_o, mercado_fe=mercado_fe, recreio=lambda L: recreio(L, 1), recreio_b=lambda L: recreio(L, 2), flut_a=lambda L: flut_a(L, 1), flut_b=lambda L: flut_a(L, 2), flut_c=lambda L: flut_a(L, 3), flut_d=lambda L: flut_a(L, 4), flut_r=flut_r, flut_p=flut_p, maloca=maloca, torre_m=torre_m, boto_v=lambda L: boto_v(L, .1), boto_e=boto_e, mon_p=mon_p, banca_x=banca_x, banca_e=banca_e, copa_a=lambda L: copas(L, 1), copa_b=lambda L: copas(L, 2), copa_c=lambda L: copas(L, 3))
REG |= {k: PLANTAS[k] for k in ('sama', 'mata_a', 'acai', 'regia')}
if __name__ == '__main__': run(REG)
