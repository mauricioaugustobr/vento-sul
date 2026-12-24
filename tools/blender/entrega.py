"""Apressado, the delivery truck: the lorry of heavy.py with a cargo box that is open towards the pavement, full of parcels, in two liveries.
MERCADO LISO and XEPEE are inventions of this game; names, emblems and slogans are parodies drawn here."""
import sys
from craft import *
import heavy
from heavy import AMBER, REFL

DOOR = (2.62, 3.94, 1.02, 2.90)                                                         # the opening on the right side: from and to (metres behind the nose), floor and lintel
AL = Mat('b4b9bd', .34, .85); LINER = Mat('d9d6cc', .7); DECK = Mat('5a4a3a', .85); STEEL_ = Mat('8d9499', .4, .8); SLAT = Mat('c7ccd0', .4, .5)
YE, NV, WH, GRN, OR = Mat('ffe01b', .38), Mat('28316e', .4), Mat('fbfaf5', .42), Mat('0f9d58', .4), Mat('f04e23', .38)
CARD, CARD2, TAPE, TAG = Mat('b98a56', .85), Mat('a97a48', .85), Mat('ffe01b', .35), Mat('f6f4ee', .6)


def apressado(lod=0): return heavy.lorry(lod, sys.modules[__name__])


def hollow(c, Y):
    """Takes the inside out of the closed box and opens the door in its right wall."""
    q0, q1, z0, z1 = DOOR; L = c.L; q = Builder(); q.box((0, Y((2.10 + L - .08) / 2), (z0 + 3.08) / 2), (2.24, L - .08 - 2.10, 3.08 - z0), LINER); c.cuts.append(q); q = Builder(); q.box((-1.16, Y((q0 + q1) / 2), (z0 + z1) / 2), (.24, q1 - q0, z1 - z0), AL); c.cuts.append(q)


def parcel(b, x, y, z, w, d, h, kind, lod, r, yaw=0.):
    """Cardboard box with tape and label, or a plastic mailer; (x, y, z) is the middle of its underside."""
    q = Builder(); e = .007 if lod == 0 else 0; m = CARD if r.random() < .6 else CARD2; f0 = lod == 0
    if kind == 'saco':
        c0 = OR if r.random() < .75 else Mat('26272b', .5); U = np.linspace(-1, 1, 6 if f0 else 3); V = U; g = lambda s: np.array([[(u * w / 2, v * d / 2, h / 2 + s * h / 2 * (1 - abs(u) ** 3) ** .6 * (1 - abs(v) ** 3) ** .6 * (1 + .12 * math.sin(5 * u + 3 * v))) for v in V] for u in U]); q.grid(g(1), c0); f0 or q.grid(g(-1), c0, flip=True); f0 and r.random() < .5 and text(q, 'X', min(w, d) * .30, WH, M4(None, (0, 0, h * 1.02)), 'righteous-latin-400', 1)
    else:
        q.box((0, 0, h / 2), (w, d, h), m, e, 1)
        if lod < 2: q.box((0, 0, h / 2), (.055, d + .004, h + .004), TAPE if kind == 'liso' else WH)
        if f0: q.box((w * .26, -d / 2 - .0015, h * .55), (min(.13, w * .34), .002, min(.09, h * .4)), TAG); q.box((w * .26, -d / 2 - .003, h * .58), (min(.09, w * .24), .002, .018), Mat('17181a', .6)); q.box((-w * .24, 0, h + .0015), (min(.14, w * .34), min(.10, d * .34), .002), TAG)
        if f0 and r.random() < .3: text(q, 'FRÁGIL', min(.06, h * .22), Mat('c3141c', .5), facing((-w * .22, -d / 2 - .002, h * .5), (0, -1, 0)), res=1, w=w * .4)
    b.merge(q, M4(Rz(yaw), (x, y, z)))


def Rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]])


def cargo(b, Y, L, kind, lod, seed):
    """Shelves along the left wall and, further back, a heap that nobody bothered to stack."""
    r = np.random.default_rng(seed); K = lambda: 'saco' if kind == 'xepee' and r.random() < .6 else kind; top = 1.03
    for z, h in ((top, .52), (1.70, .48), (2.36, .52)):
        q = 2.22
        while q < L - .35:
            d = r.uniform(.20, .46)
            if q + d > L - .15: break
            k = K(); w = r.uniform(.26, .42); hh = r.uniform(.12, h - .06) * (.45 if k == 'saco' else 1); parcel(b, 1.08 - w / 2 - .02, Y(q + d / 2), z, w, d - .02, hh, k, lod, r, r.uniform(-.06, .06))
            if k != 'saco' and hh < h * .5 and lod < 2: parcel(b, 1.06 - w * .45, Y(q + d / 2), z + hh, w * .8, d * .8, h - hh - .08, K(), lod, r, r.uniform(-.2, .2))
            q += d
    for lay in range(2 if lod == 2 else 4):                                                                                             # the heap: lower towards the door
        q = 4.12 + lay * .30; end = L - .30 if lay == (1 if lod == 2 else 3) else q + .60                          # only what the door lets one see
        while q < end:
            x = -1.02
            while x < .50:
                w, d, h = r.uniform(.26, .48), r.uniform(.28, .44), r.uniform(.26, .40); k = K(); parcel(b, x + w / 2, Y(min(q + d / 2, L - .36)), top + lay * .36 + r.uniform(0, .02), w, d, h * (.6 if k == 'saco' else 1), k, lod, r, r.uniform(-.28, .28)); x += w + .02
            q += .46


def purse(q, k=1.):
    """Emblem of MERCADO LISO: an empty wallet with a moth flying out of it, in an oval."""
    O = lambda a, b, z, m, n=40: q.poly(np.c_[np.cos(np.arange(n) * TAU / n) * a * k, np.sin(np.arange(n) * TAU / n) * b * k, np.full(n, z)], m); P = lambda pts, z, m: q.poly(np.c_[np.asarray(pts, float) * k, np.full(len(pts), z)], m)
    O(.66, .45, 0, NV); O(.615, .405, .002, WH); BR, BK, W2 = Mat('8a5a33', .5), Mat('5d3a1f', .6), Mat('cfd6ea', .5)
    P(fillet([(-.36, -.24), (.22, -.24), (.22, .08), (-.36, .08)], .05, 4), .004, BK); P(fillet([(-.36, -.27), (.24, -.27), (.24, .00), (-.36, .00)], .05, 4), .006, BR); P(fillet([(.10, -.19), (.28, -.19), (.28, -.08), (.10, -.08)], .04, 4), .008, BK); O(.022, .022, .010, YE) if 0 else P([(.17 + .022 * math.cos(t), -.135 + .022 * math.sin(t)) for t in np.arange(14) * TAU / 14], .010, YE)
    [P([(a, -.255), (a + .035, -.255), (a + .035, -.247), (a, -.247)], .008, YE) for a in np.arange(-.31, .18, .07)]
    for sd in (1, -1): P(chaikin([(.12, .17), (.12 + sd * .05, .30), (.12 + sd * .20, .32), (.12 + sd * .17, .20), (.12 + sd * .10, .15)], 2)[::sd], .008, W2); P(chaikin([(.12, .16), (.12 + sd * .11, .15), (.12 + sd * .10, .06), (.12 + sd * .02, .08)], 2)[::sd], .008, NV)
    P(chaikin([(.105, .08), (.135, .08), (.14, .20), (.12, .235), (.10, .20)], 2), .010, BK); [P([(.02 - i * .055 + dx, .05 + .045 * i + dy) for dx, dy in ((-.010, -.010), (.010, -.010), (.010, .010), (-.010, .010))], .008, NV) for i in range(4)]


def bag(q, k=1.):
    """Emblem of XEPEE: a shopping bag with an X and the last greens of the street market sticking out."""
    P = lambda pts, z, m: q.poly(np.c_[np.asarray(pts, float) * k, np.full(len(pts), z)], m); G1, G2, BN = Mat('2f8f3e', .5), Mat('5cb848', .5), Mat('f6c92c', .45)
    for a, l, m in ((-.55, .34, G1), (-.25, .42, G2), (.05, .46, G1), (.38, .36, G2)):
        d, n_ = np.array([math.sin(a), math.cos(a)]), np.array([math.cos(a), -math.sin(a)]); o = np.array([a * .28 - .04, .22]); P(chaikin([o - n_ * .03, o + d * l * .4 - n_ * .10, o + d * l * .85 - n_ * .09, o + d * l, o + d * l * .85 + n_ * .09, o + d * l * .4 + n_ * .10, o + n_ * .03], 2)[::-1], .0, m)
    for i in range(3): t = np.linspace(0, 1, 8); C = np.c_[.10 + i * .055 + .12 * t, .22 + .30 * np.sin(t * 1.5) - .02 * i]; N = np.c_[-np.gradient(C[:, 1]), np.gradient(C[:, 0])]; N /= np.linalg.norm(N, axis=1)[:, None]; w = .030 * np.sin(np.pi * (.12 + .82 * t)); P(np.r_[C - N * w[:, None], (C + N * w[:, None])[::-1]], .002 + i * .0008, BN)
    P(fillet([(-.33, -.40), (.33, -.40), (.36, .24), (-.36, .24)], [.07, .07, .03, .03], 4), .006, WH); t = np.linspace(math.pi, 0, 15); P(np.r_[np.c_[.17 * np.cos(t), .24 + .19 * np.sin(t)], np.c_[.125 * np.cos(t), .24 + .145 * np.sin(t)][::-1]][::-1], .005, WH)
    [P(np.array([(-.19, -.24), (-.11, -.24), (.19, .12), (.11, .12)]) * [s, 1][:2] if s > 0 else (np.array([(-.19, -.24), (-.11, -.24), (.19, .12), (.11, .12)]) * [-1, 1])[::-1], .008 + (s < 0) * .001, OR) for s in (1, -1)]


def bolt(q, x, z, k, m): q.poly(np.c_[np.array([(-.02, -.5), (.24, .10), (.04, .10), (.16, .5), (-.22, -.06), (-.02, -.06)]) * k + [x, z], np.full(6, .001)], m)


def dress(c, Y, L, HB):
    lod, D, n = c.lod, c.D, c.pick; f0 = lod == 0; xb = c.hw; q0, q1, z0, z1 = DOOR; mid = (q0 + q1) / 2; A, Bk, T_ = 'archivo-black-latin-400', 'barlow-latin-800', 'barlow-condensed-latin-700'
    # frame of the opening, rolled-up shutter, floor, shelves, lamp, grab handles and the step
    for q in (q0, q1): D.box((-xb - .004, Y(q), (z0 + z1) / 2), (.022, .050, z1 - z0 + .05), AL, .005 if f0 else 0, 2)
    D.box((-xb - .004, Y(mid), z1), (.022, q1 - q0 + .05, .050), AL, .005 if f0 else 0, 2); D.box((-xb + .02, Y(mid), z0 - .012), (.10, q1 - q0 + .05, .030), STEEL_, .005 if f0 else 0, 2)
    D.box((0, Y((2.10 + L - .08) / 2), 1.024), (2.22, L - 2.20, .010), DECK)
    if lod < 2:
        D.revolve([(0, -.62), (.105, -.62), (.105, .62), (0, .62)], SLAT, n(18, 8), 'y', (-1.0, Y(mid), 2.975)); [D.box((-1.085, Y(mid), z1 - .02 - i * .052), (.012, q1 - q0 - .04, .046), SLAT, .004 if f0 else 0, 1) for i in range(3)]; D.box((-1.085, Y(mid), z1 - .185), (.030, q1 - q0 - .04, .034), GUN, .006 if f0 else 0, 2); pipe(D, [(-1.095, Y(mid - .10), z1 - .20), (-1.12, Y(mid - .09), z1 - .215), (-1.12, Y(mid + .09), z1 - .215), (-1.095, Y(mid + .10), z1 - .20)], .008, GUN, 6, 2)
        for z in (1.68, 2.34): D.box((.89, Y((2.16 + L - .12) / 2), z), (.44, L - 2.30, .022), STEEL_, .003 if f0 else 0, 1); D.box((.675, Y((2.16 + L - .12) / 2), z + .025), (.012, L - 2.30, .050), STEEL_)
        for q in np.arange(2.18, L - .1, 1.04): D.box((.675, Y(q), 2.02), (.034, .034, 2.0), STEEL_, .004 if f0 else 0, 1)
        D.box((-.1, Y(mid), 3.068), (.10, 1.1, .018), Mat('fff6dc', .3, 0, 'lamp')); [pipe(D, [(-xb - .010, Y(q), 1.30), (-xb - .060, Y(q), 1.34), (-xb - .060, Y(q), 1.92), (-xb - .010, Y(q), 1.96)], .013, heavy.YEL, n(8, 5), 3) for q in (q0 - .10, q1 + .10)]
        for z, d in ((.44, .30), (.72, .22)): D.box((-1.06, Y(mid), z), (d, .72, .026), GUN, .006 if f0 else 0, 2); f0 and [D.box((-1.06 + k * d * .28, Y(mid), z + .015), (.012, .66, .006), STEEL_) for k in (-1, 0, 1)]
        [D.box((-1.0, Y(mid + s * .34), .68), (.030, .030, .56), GUN) for s in (1, -1)]
    for key in ('liso', 'xepee'):
        b = Builder(); keep = c.D; c.D = b; c.lod = 0; li = key == 'liso'; INKM, SUB, BAND = (NV, NV, NV) if li else (WH, WH, WH); off = .0065; F = lambda sd, q, z, e=0.: facing((sd * (xb + off + e), Y(q), z), (sd, 0, 0)); R = n(3, 2, 1)
        cargo(b, Y, L, key, lod, 7 if li else 11)
        for sd in (1, -1):
            u = lambda q: q                                                                # left side: the whole wall; right side: behind the door
            a, z = (2.12, L - .10) if sd > 0 else (q1 + .13, L - .10); w = z - a; cx = (a + z) / 2
            c.patch('x', [(Y(a), 1.10), (Y(z), 1.10), (Y(z), 1.36), (Y(a), 1.36)], BAND, off=.004, thick=.002, sgn=sd, nu=3, nv=2)
            if li:
                k = .86 if sd > 0 else .62; o = Builder(); purse(o, k); b.merge(o, F(sd, cx - sd * 1.28 if sd > 0 else cx, 2.24 if sd > 0 else 2.66)); lx = cx + sd * .62 if sd > 0 else cx
                text(b, 'mercado', .40 if sd > 0 else .27, INKM, F(sd, lx, 2.47 if sd > 0 else 2.12), Bk, R, 2.35 if sd > 0 else 1.9); text(b, 'liso', .40 if sd > 0 else .27, INKM, F(sd, lx - sd * .52 if sd > 0 else lx, 1.93 if sd > 0 else 1.74), Bk, R)
                text(b, 'chega hoje. ou não.', .115, YE, F(sd, cx, 1.23), Bk, R, w * .86)
                if sd > 0: o = Builder(); bolt(o, 0, 0, .34, GRN); b.merge(o, F(sd, lx + .42, 1.90)); text(b, 'FUI', .25, GRN, F(sd, lx + .84, 1.90), A, R)
                elif lod < 2: text(b, 'frete grátis: já tá no preço', .055, NV, F(sd, cx, 1.47), T_, 2)
            else:
                k = 1.18 if sd > 0 else .74; o = Builder(); bag(o, k); b.merge(o, F(sd, cx - sd * 1.42 if sd > 0 else cx, 2.14 if sd > 0 else 2.52)); lx = cx + sd * .55 if sd > 0 else cx
                text(b, 'Xepee', .56 if sd > 0 else .34, WH, F(sd, lx, 2.38 if sd > 0 else 1.90), 'fira-sans-latin-600', R, 2.3 if sd > 0 else 1.9); lod < 2 and text(b, 'tudo pela metade do dobro', .135 if sd > 0 else .085, WH, F(sd, lx, 1.78 if sd > 0 else 1.55), Bk, R, 2.4 if sd > 0 else 2.0)
                text(b, 'frete grátis acima de R$ 9.999', .115, OR, F(sd, cx, 1.23), Bk, R, w * .90)
            # cab door and the panel over the opening
            s_ = 'mercado liso' if li else 'Xepee'; c.lettering if 0 else kit.lettering(c, s_, Y(.86), 1.30, sd, .070 if li else .095, INKM, .004, Bk if li else 'fira-sans-latin-600', .86, axis='x', wrap=True, res=n(2, 1, 1))
            if sd < 0 and lod < 2: text(b, 'NÃO BATA NA PORTA: ELA NEM FECHA', .070, INKM, F(sd, mid, 3.02), T_, 1, 1.25)
        # back doors
        yb = Y(L) + .0235; Q = lambda x, z: facing((x, yb, z), (0, 1, 0)); o = Builder(); (purse if li else bag)(o, .50 if li else .62); b.merge(o, Q(-.44, 2.62)); text(b, 'mercado' if li else 'Xepee', .125 if li else .19, INKM, Q(.44, 2.70 if li else 2.66), Bk if li else 'fira-sans-latin-600', R, .46); li and text(b, 'liso', .105, INKM, Q(.44, 2.52), Bk, R)
        if lod < 2:
            L1, L2 = (('COMO ESTOU DIRIGINDO?', 'ATRASADO. 0800 720 0000'), ('MANTENHA DISTÂNCIA', 'CAI PACOTE')) if li else (('SE CHEGOU AMASSADO', 'JÁ SAIU AMASSADO'), ('9.9, 10.10, 11.11...', 'TODO DIA É OFERTA'))
            for x, (s1, s2) in ((-.44, L1), (.44, L2)): text(b, s1, .046, INKM, Q(x, 1.98), T_, 2, .46); text(b, s2, .046, INKM, Q(x, 1.90), T_, 2, .46)
        # nose
        kit.lettering(c, s_, 0, 2.405, -1, .062 if li else .080, INKM, .004, Bk if li else 'fira-sans-latin-600', 1.2, wrap=True, res=n(2, 1, 1))
        c.lod = lod; c.D = keep; c.parts['kit_' + key] = (b, np.zeros(3), None)
