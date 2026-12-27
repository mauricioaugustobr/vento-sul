"""Penha do Mar: a white convent on the crown of a rock, the blue mountain with a lizard climbing up its side, the potters of black clay with their fire and the largest moqueca in the world, a chapel the dunes have swallowed up to its bell, a thatched hall for forró, a chocolate factory, the carved scraper of the congo bands, a chalet of the hills and a container ship that passes under the bridge."""
import math
from comum import *
import arch
from flora import Cards
from carkit import M4
from props import text
from arch import hip_roof
from ouroalto import moldura, rodape
from neblina import interior, MAD, MAD2, PED, PED2, OURO, hexc
from templos import altar_b
from lencois import giro, telha, PRETO
from goias import telha4

TAU = 2 * math.pi; BR = Mat('f4f3ee', .55); CAL = Mat('f6f4ec', .9); CO = Mat('b9b6af', .9); CO2 = Mat('8d8a84', .92); GRA = [Mat(c, .92) for c in ('8a8780', '79766f', '99958c')]; ACO = Mat('9aa2a6', .4, .7); TUBO = Mat('2c3034', .5, .4); LAMP_ = Mat('fff0c8', .2, 0, 'lamp'); AZU = Mat('2f5f9a', .55); PALHA = [Mat(c, .97) for c in ('a8915a', '98824e', 'b8a268')]; PAU = Mat('6a4a2e', .85); PNEG = Mat('1c1a19', .5); BARRO = Mat('9a4a2e', .92); VERM = Mat('c0322a', .4); GX = Mat('3b5964', .05, 0, 'glass'); AMA = Mat('f2c31c', .45)


# ------------------------------------------------------------------ the convent
def convento(L):
    """Church, bell tower and cells round a terrace, all of it white, growing out of the rock on walls as high as a house. The church is open."""
    P = Prefab(44, 34, 24, seed=100); b, rg = P.b, P.rg; e = .05 if L == 0 else 0; z = .14; T1 = Mat('c9b79a', .9)
    # the terrace and the walls that carry it
    pf = [(-21, -15), (20, -15), (21, -6), (21, 15), (-20, 15), (-21.5, 4)]; n = len(pf); pe = [(x * 1.07, y * 1.09) for x, y in pf]; b.add([(x, y, z) for x, y in pf], [tuple(range(n))], T1); [b.add([(*pe[i], -11), (*pe[(i + 1) % n], -11), (*pf[(i + 1) % n], z), (*pf[i], z)], [(0, 1, 2, 3)], CAL) for i in range(n)]; P.solid(0, 0, -11, 41, 30, 11 + z)
    if L == 0: # paving stones
        for i in range(20):
            for j in range(6): x, y = -19.4 + 2.05 * i, -14.0 + 1.55 * j; (i + j) % 2 and b.add([(x, y, z + .012), (x + 2.0, y, z + .012), (x + 2.0, y + 1.5, z + .012), (x, y + 1.5, z + .012)], [(0, 1, 2, 3)], Mat('b8a486', .92))
    for (x0, y0), (x1, y1) in ((pf[0], pf[1]), (pf[1], pf[2]), (pf[2], pf[3]), (pf[5], pf[0])): # parapet with its pillars
        l = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); gaps = [(0, l)] if (y0, y1) != (-15, -15) else [(0, 17.0), (21.0, l)]
        for g0, g1 in gaps: c = (g0 + g1) / 2; cx, cy = x0 + math.cos(a) * c, y0 + math.sin(a) * c; b.box((cx, cy, z + .42), (g1 - g0, .34, .84), CAL, 0, 1, giro(0, 0, a)); b.box((cx, cy, z + .88), (g1 - g0, .46, .10), PED2, e, 1, giro(0, 0, a)); P.solid(cx, cy, z, g1 - g0, .4, .95, a); L < 2 and [b.box((x0 + math.cos(a) * t, y0 + math.sin(a) * t, z + .72), (.52, .52, 1.44), CAL, e, 1, giro(0, 0, a)) for t in np.linspace(g0, g1, max(2, int((g1 - g0) / 5)))]
    # steps up from the road, in the gap of the parapet
    for k in range(12): b.box((-2.0, -15.2 - .32 * k, z - .09 - .17 * k), (4.0, .34, .17 + .2), PED2); 
    for k in range(12): P.solid(-2.0, -15.2 - .32 * k, z - 3.2, 4.0, .34, 3.2 - .17 * k)
    # the church
    w, d, h = 11., 23., 9.4; cx, cy = 9.6, 2.2; Fs = faces(b, w, d, cx, cy, z); po = (4.3, 0, 6.7, 4.0, 1.2)
    for k, F in enumerate(Fs):
        l = F.L; ja = [] if k == 2 else [(2.0, 5.2, 3.2, 7.4, 0), (7.8, 5.2, 9.0, 7.4, 0)] if k == 0 else [(l * (i + .5) / 4 - .6, 4.6, l * (i + .5) / 4 + .6, 7.0, .6) for i in range(4)]; ho = ja + ([po] if k == 0 else []); F.wall(0, 0, l, h, ho, CAL, L, .35)
        for q in ja: F.glaze(*q[:4], rg, L, .22, 2, 3, AZU, .09, q[4], arch.GL, PED2); L < 2 and moldura(F, q, PED2, .18, .08, L)
        if k == 0: L < 2 and moldura(F, po, PED2, .34, .16, L, False); F.box(0, 0, 4.0, 1.0, 0, .10, PED2); F.box(7.0, 0, l, 1.0, 0, .10, PED2); [F.box(a, 0, a + .7, h, 0, .16, PED2) for a in (0, l - .7)]; F.box(-.2, h - .1, l + .2, h + .35, -.1, .32, PED2)
        else: F.box(0, 0, l, .8, 0, .08, PED2); F.box(0, h - .3, l, h, 0, .2, PED2)
    F = Fs[0]; g = [(0, h + .3), (l0 := w, h + .3), (w, h + 1.3), (w * .80, h + 1.7), (w * .72, h + 3.0), (w * .58, h + 4.1), (w * .5, h + 4.4), (w * .42, h + 4.1), (w * .28, h + 3.0), (w * .20, h + 1.7), (0, h + 1.3)]; b.add([F.p(x, v, .05) for x, v in g], [tuple(range(len(g)))], CAL); b.add([F.p(x, v, -.55) for x, v in g], [tuple(range(len(g)))[::-1]], CAL); [b.add([F.p(*g[i], .16), F.p(*g[(i + 1) % len(g)], .16), F.p(*g[(i + 1) % len(g)], -.6), F.p(*g[i], -.6)], [(3, 2, 1, 0)], PED2) for i in range(1, len(g))]
    if L < 2: b.add([F.p(w / 2 + .75 * math.cos(a), h + 2.0 + .75 * math.sin(a), .08) for a in np.arange(20) * TAU / 20], [tuple(range(20))], GX); b.revolve([(.76, 0), (.98, 0), (.98, .16), (.76, .16)], PED2, 24 if L == 0 else 10, 'y', tuple(np.array(F.p(w / 2, h + 2.0, .16)))); b.box(F.p(w / 2, h + 5.3, -.2), (.16, .16, 1.9), TUBO); b.box(F.p(w / 2, h + 5.6, -.2), (.95, .16, .16), TUBO)
    hip_roof(b, w, d - .6, z + h, 3.6, TILE, cx, cy + .3, .45, L, True); [P.solid(cx + s * (w / 2 - .18), cy, z, .4, d, h) for s in (-1, 1)]; P.solid(cx, cy + d / 2 - .18, z, w, .4, h); [P.solid(cx - w / 2 + (a + c) / 2, cy - d / 2 + .18, z, c - a, .4, h) for a, c in ((0, 4.3), (6.7, w))]; P.solid(cx, cy - d / 2 + .18, z + 3.6, 2.4, .4, h - 3.6); P.solid(cx, cy, z + h - .1, w, d, 1.8); P.solid(cx, cy - d / 2 + .2, z + h, w * .5, .5, 4)
    # inside: boards underfoot, blue tiles to the height of a man, the altar at the end, three lamps
    W, D, H_ = w - .8, d - .8, h - .5; PI = [Mat('a8784a', .8), Mat('9a6c42', .8)]; nn, mm = ((9, 18) if L == 0 else (3, 4)); [b.add([(cx - W / 2 + W * i / nn, cy - D / 2 + D * j / mm, z + .02), (cx - W / 2 + W * (i + 1) / nn, cy - D / 2 + D * j / mm, z + .02), (cx - W / 2 + W * (i + 1) / nn, cy - D / 2 + D * (j + 1) / mm, z + .02), (cx - W / 2 + W * i / nn, cy - D / 2 + D * (j + 1) / mm, z + .02)], [(0, 1, 2, 3)], PI[i % 2]) for i in range(nn) for j in range(mm)]
    AZL = Mat('dfe8f0', .35); AZ2 = Mat('5f86b8', .4)
    for k, G in enumerate((Face(b, (cx + W / 2, cy - D / 2, z), (-1, 0, 0), L), Face(b, (cx + W / 2, cy + D / 2, z), (0, -1, 0), L), Face(b, (cx - W / 2, cy + D / 2, z), (1, 0, 0), L), Face(b, (cx - W / 2, cy - D / 2, z), (0, 1, 0), L))):
        l = W if k % 2 == 0 else D; ho = [(W / 2 - 1.2, 0, W / 2 + 1.2, 4.0, 1.2)] if k == 0 else []; G.wall(0, 0, l, H_, ho, CAL, L, .02)
        if k == 2: continue
        for a, c in (((0, W / 2 - 1.4), (W / 2 + 1.4, W)) if k == 0 else ((0, l),)): G.box(a, .1, c, 1.75, 0, .03, AZL); G.box(a, 1.75, c, 1.92, 0, .06, AZ2); G.box(a, 0, c, .12, 0, .06, AZ2); L == 0 and [G.box(q, .3, q + .5, 1.55, .03, .04, AZ2) for q in np.arange(a + .4, c - .5, 1.1)]
        if k in (1, 3) and L < 2: [(G.box(l * (i + .5) / 4 - .6, 4.6, l * (i + .5) / 4 + .6, 7.0, 0, .02, Mat('d6e8f0', .4)), G.box(l * (i + .5) / 4 - .75, 4.45, l * (i + .5) / 4 + .75, 4.6, 0, .12, PED2)) for i in range(4)]
    m = 11 if L == 0 else 6; V = [(cx + W / 2 * math.cos(t), z + H_ - 1.6 + 1.6 * math.sin(t)) for t in np.linspace(0, math.pi, m)]; FO = [Mat('3f6f9f', .7), Mat('4a7cab', .7)]; [b.add([(V[i][0], cy - D / 2, V[i][1]), (V[i][0], cy + D / 2, V[i][1]), (V[i + 1][0], cy + D / 2, V[i + 1][1]), (V[i + 1][0], cy - D / 2, V[i + 1][1])], [(0, 1, 2, 3), (3, 2, 1, 0)], FO[i % 2]) for i in range(m - 1)]; L < 2 and [b.tube([(cx + (W / 2 - .02) * math.cos(t), y, z + H_ - 1.6 + 1.58 * math.sin(t)) for t in np.linspace(0, math.pi, m)], .07, OURO, 5) for y in np.linspace(cy - D / 2 + .2, cy + D / 2 - .2, 8)]
    b.box((cx, cy + D / 2 - 2.2, z + .16), (W, 4.4, .30), PED2); P.solid(cx, cy + D / 2 - 2.2, z, W, 4.4, .31); b.box((cx, cy + D / 2 - 4.7, z + .08), (W, .6, .15), PED2); P.solid(cx, cy + D / 2 - 4.7, z, W, .6, .16); L < 2 and altar_b(b, cx, cy + D / 2 - .1, z + .3, 5.6, 6.8, L); L < 2 and [altar_b(b, cx + s * 3.9, cy + D / 2 - .1, z + .3, 1.9, 4.2, L) for s in (-1, 1)]; b.box((cx, cy + D / 2 - 2.6, z + .78), (2.6, .9, .95), BR, e, 1); P.solid(cx, cy + D / 2 - 2.6, z, 2.6, .9, 1.25)
    for j in range(6):
        for s in (-1, 1): y = cy - D / 2 + 3.6 + 1.9 * j; b.box((cx + s * 2.6, y, z + .46), (3.4, .42, .06), MAD2, e and .015, 1); b.box((cx + s * 2.6, y - .24, z + .74), (3.4, .05, .50), MAD2); L < 2 and [b.box((cx + s * 2.6 + q * 1.6, y - .06, z + .26), (.07, .46, .52), MAD2) for q in (-1, 1)]; P.solid(cx + s * 2.6, y - .1, z, 3.4, .5, .95)
    for y in (cy - 6, cy, cy + 5): L < 2 and (b.tube([(cx, y, z + H_ - .1), (cx, y, z + 5.0)], .015, OURO, 4), b.revolve([(.62, 0), (.68, .05), (.62, .10)], OURO, 14, 'z', (cx, y, z + 4.9)), [b.tube([(cx + .64 * math.cos(a), y + .64 * math.sin(a), z + 4.98), (cx + .64 * math.cos(a), y + .64 * math.sin(a), z + 5.18)], .03, LAMP_, 4) for a in np.arange(8) * TAU / 8]); P.light((cx, y, z + 4.6), 'ffdca0', 9)
    # the bell tower
    tx, ty, tw, th = 17.6, -6.4, 4.4, 14.5
    for F in faces(b, tw, tw, tx, ty, z): F.wall(0, 0, tw, th, [(1.35, 10.6, 3.05, 13.4, .85)], CAL, L, .4); F.box(0, 9.6, tw, 9.95, 0, .16, PED2); F.box(-.1, th - .3, tw + .1, th, 0, .26, PED2); [F.box(a, 0, a + .5, th, 0, .10, PED2) for a in (0, tw - .5)]; L < 2 and moldura(F, (1.35, 10.6, 3.05, 13.4, .85), PED2, .18, .1, L); L < 2 and F.box(1.8, 5.0, 2.6, 6.4, 0, .04, AZU)
    b.revolve([(tw * .66, 0), (tw * .60, .5), (tw * .46, 1.5), (tw * .24, 2.4), (.34, 2.9), (.3, 3.4), (0, 3.9)], CAL, 4 if L == 2 else 8, 'z', (tx, ty, z + th)); L < 2 and (b.revolve([(0, .9), (.2, .86), (.32, .5), (.42, .12), (.54, 0), (.5, .02), (0, .7)], Mat('6a5a34', .35, .8), 14 if L == 0 else 7, 'z', (tx, ty, z + 11.4)), b.tube([(tx, ty, z + th + 3.8), (tx, ty, z + th + 5.2)], .05, TUBO, 4), b.tube([(tx - .4, ty, z + th + 4.8), (tx + .4, ty, z + th + 4.8)], .05, TUBO, 4)); P.solid(tx, ty, z, tw, tw, th + 1)
    # the cells
    cw, cd, ch = 23.6, 13.6, 8.6; ex, ey = -7.8, 6.4
    for k, F in enumerate(faces(b, cw, cd, ex, ey, z)):
        l = F.L; m = 8 if k % 2 == 0 else 4; ja = [(l * (i + .5) / m - .5, v, l * (i + .5) / m + .5, v + 1.5) for i in range(m) for v in (1.5, 5.6)]; ps = (l * 4.5 / m - .7, 0, l * 4.5 / m + .7, 2.7); ja = [q for q in ja if not (k == 0 and abs(q[0] + .5 - l * 4.5 / m) < .1 and q[1] < 3)] if k == 0 else ja; F.wall(0, 0, l, ch, [(*q, 0) for q in ja] + ([(*ps, 0)] if k == 0 else []), CAL, L, .28)
        for q in ja: F.glaze(*q, rg, L, .18, 2, 2, AZU, .08, 0, arch.GL, PED2); L == 0 and moldura(F, q, PED2, .12, .05, L)
        if k == 0: F.box(ps[0], 0, ps[2], ps[3], -.2, -.14, AZU); L < 2 and moldura(F, ps, PED2, .2, .1, L, False)
        F.box(0, 0, l, .7, 0, .06, PED2) if k else [F.box(a, 0, c, .7, 0, .06, PED2) for a, c in ((0, ps[0] - .2), (ps[2] + .2, l))]; F.box(0, ch - .25, l, ch, 0, .2, PED2)
    hip_roof(b, cw, cd, z + ch, 3.2, TILE, ex, ey, .6, L); P.solid(ex, ey, z, cw, cd, ch + 1.6)
    L < 2 and [(b.tube([(x, -14.0, z), (x, -14.0, z + 3.2)], .06, TUBO, 5), b.box((x, -14.0, z + 3.45), (.34, .34, .5), LAMP_)) for x in (-14, 5)]; [P.light((x, -13.4, z + 3.2), 'ffe0a8', 12) for x in (-14, 5)]; P.light((cx, cy - d / 2 - 2.5, z + 3.4), 'ffe0a8', 10); P.light((tx, ty, z + 12), 'ffd890', 7); P.olho = [(cx, y, z + 1.7) for y in (cy - 8, cy - 3, cy + 2, cy + 6)]; P.x['entra'] = 1; return P


# ------------------------------------------------------------------ the blue mountain
def pedra_azul(L):
    """One smooth block of granite as high as a tower of fifty floors, streaked by the rain, with a lizard of the same stone on its flank."""
    W, D, H = 78., 44., 158.; P = Prefab(2.3 * W, 2.4 * D, H, seed=101); b, rg = P.b, P.rg; n, m = ((36, 72), (18, 36), (8, 16))[L]; q = rg.uniform(0, 6.28, 10); AZ_ = [Mat(c, .85) for c in ('6a8096', '70869b', '647a91', '768a9d', '5f768e', '6c8298')]; ris = rg.integers(0, 6, m)
    def pele(t, a, f=1.0): # a wall that leans back a little, with a high shoulder on one side and a long back on the other
        c, s_ = math.cos(a), math.sin(a); x = W * math.copysign(abs(c) ** .78, c); y = D * math.copysign(abs(s_) ** .66, s_); k = 1.04 - .17 * t - .80 * max(0, t - .80) ** 1.7 * 8 + .20 * max(0, .1 - t) / .1; k = max(.04, k) * (1 + .055 * math.sin(2 * a + q[0] + .8 * t) + .032 * math.sin(5 * a + q[1] + 2.0 * t) + .014 * math.sin(9 * a + q[2] + 4 * t)); x *= k; y *= k * (1 - .10 * t); u = x / W; alto = .80 + .20 * math.cos((u + .42) * 1.9) - .05 * math.sin(4.1 * u + q[3]); z = -10 + 10 * min(1, t / .06) + (H * alto) * max(0, t - .06) / .94; o = np.array((7 * math.sin(1.4 * t + .4), 5 * math.sin(2.2 * t), z)); return tuple(o + np.array((x, y, 0)) * f)
    G = np.array([[pele(i / n, TAU * j / m) for j in range(m)] for i in range(n + 1)]); b.grid(G, AZ_[0], closed_v=True, matfn=lambda i, j: AZ_[ris[j]]); b.add([tuple(v) for v in G[-1]], [tuple(range(m))], AZ_[1])
    # the lizard: tail, body, neck and head up the right flank
    if L < 2:
        PT = [(.10, -.98, 1.00), (.18, -.92, 1.02), (.26, -.90, 1.045), (.34, -.94, 1.065), (.42, -1.0, 1.075), (.50, -1.04, 1.075), (.56, -1.04, 1.075), (.61, -1.0, 1.095), (.655, -.97, 1.095)]; RA = [.8, 2.0, 3.6, 5.2, 6.2, 5.6, 3.6, 4.4, 1.6]; b.tube([pele(*p) for p in PT], RA, AZ_[3], 12 if L == 0 else 7)
        for t, a, da in ((.35, -.94, .16), (.35, -.94, -.16), (.50, -1.04, .15), (.50, -1.04, -.15)): b.tube([pele(t, a, 1.055), pele(t + .035, a + da * .7, 1.045), pele(t + .012, a + da * 1.1, 1.015)], [2.0, 1.5, .8], AZ_[3], 8 if L == 0 else 5)
    P.solid(4, 2, -8, 1.72 * W, 1.62 * D, 56); P.solid(7, 3, 48, 1.42 * W, 1.36 * D, 50); P.solid(9, 3, 98, 1.0 * W, .96 * D, 40); P.solid(0, 0, -8, 1.3 * W, 2.0 * D, 40); return P


# ------------------------------------------------------------------ black clay
def pote(b, x, y, z, r, m, L, tampa=True, alca=True):
    n = (18, 9, 6)[L]; b.revolve([(0, 0), (r * .62, 0), (r * .96, r * .30), (r, r * .52), (r * .95, r * .60), (r * .88, r * .58), (r * .9, r * .36), (0, r * .10)], m, n, 'z', (x, y, z)); tampa and b.revolve([(r * .98, r * .60), (r * .90, r * .68), (r * .52, r * .86), (r * .13, r * .92), (r * .16, r * 1.06), (0, r * 1.08)], m, n, 'z', (x, y, z)); alca and L == 0 and [b.box((x + s * r * 1.05, y, z + r * .42), (r * .22, r * .34, r * .10), m, r * .03, 1) for s in (-1, 1)]


def galpao(L):
    """The potters' shed: a long tiled roof on posts, boards and benches, pots of every size from grey clay to finished black."""
    w, d, h = 27., 13., 3.7; P = Prefab(w + 1.6, d + 1.6, 7.4, seed=102); b, rg = P.b, P.rg; z = .14; b.box((0, 0, -.13), (w, d, .52), CO2); P.solid(0, 0, -.6, w, d, .6 + z); CZ = Mat('6f6a66', .95); hip_roof(b, w - 1, d - 1, h, 2.7, TILE, 0, 0, .9, L, True); L < 2 and [b.box((0, s * (d / 2 - .8), h - .12), (w - .6, .18, .26), MAD) for s in (-1, 1)]
    for x in np.linspace(-w / 2 + .9, w / 2 - .9, 6):
        for y in (-d / 2 + .8, d / 2 - .8): b.box((x, y, h / 2 + .05), (.24, .24, h), MAD, .02 if L == 0 else 0, 1); P.solid(x, y, 0, .28, .28, h)
        L < 2 and (b.box((x, 0, h - .02), (.16, d - 1.6, .22), MAD), b.tube([(x, 0, h), (x, 0, h + 2.4)], .07, MAD, 5))
    P.solid(0, 0, h, w, d, 1.2); F = Face(b, (-w / 2 + 4.5, -d / 2 + .56, 0), (1, 0, 0), L); F.box(0, 2.72, 18, 3.62, 0, .08, BARRO); P.sign(F, .3, 2.82, 17.7, 3.52, .10, 'nome')
    for i, (x, y, l) in enumerate(((-8.6, -2.6, 5.2), (0, -2.6, 5.2), (8.6, -2.6, 5.2), (-8.6, 1.2, 5.2), (0, 1.2, 5.2))): # the boards where they work
        b.box((x, y, z + .74), (l, 1.3, .07), MAD2, .015 if L == 0 else 0, 1); P.solid(x, y, z, l, 1.3, .8); L < 2 and [b.box((x + s * (l / 2 - .3), y + t * .5, z + .36), (.09, .09, .72), MAD2) for s in (-1, 1) for t in (-1, 1)]
        for k in range((6, 3, 2)[L]): r = (.20, .26, .16)[(k + i) % 3]; pote(b, x - l / 2 + .5 + (l - 1) * k / max(1, (6, 3, 2)[L] - 1), y + .15 * (-1) ** k, z + .78, r, (CZ, CZ, BARRO)[(i + k) % 3], L, k % 2 == 0)
        L == 0 and (b.sphere((x + 1.9, y - .3, z + .88), (.18, .16, .12), CZ, 6, 10), b.box((x + .9, y - .42, z + .79), (.30, .06, .02), MAD))
    for j, y in enumerate((d / 2 - 1.6,)): # shelves with the finished ones
        for k in range(3): b.box((0, y, z + .4 + .72 * k), (w - 5, .56, .05), MAD); [pote(b, x, y, z + .425 + .72 * k, .15 + .10 * ((int(i) + k) % 3) / 2, PNEG, L) for i, x in enumerate(np.linspace(-w / 2 + 3.2, w / 2 - 3.2, (22, 9, 4)[L]))]
        P.solid(0, y, z, w - 5, .6, 2.2); L < 2 and [b.box((x, y, z + 1.0), (.08, .56, 2.0), MAD) for x in np.linspace(-w / 2 + 2.6, w / 2 - 2.6, 5)]
    [P.light((x, -1, h - .5), 'ffdca8', 9) for x in (-8, 0, 8)]; P.olho = [(x, y, 1.8) for x in (-11, -4.3, 4.3, 11) for y in (-4.6, -.7, 3.4)]; P.x['entra'] = 1; return P


def fogueira(L):
    """Pots are baked in the open, on a bed of logs; when they come out red-hot they are beaten with a broom dipped in bark dye, and turn black."""
    P = Prefab(5, 5, 2.4, seed=103); b, rg = P.b, P.rg; LE = [Mat(c, .95) for c in ('4a3424', '2a1f18', '5a4030')]; BRA = Mat('ff6a1c', .3, 0, 'lamp'); FO = [Mat(c, .3, 0, 'lamp') for c in ('ffb040', 'ff8426', 'ffd070')]; b.revolve([(2.3, 0), (1.9, .10), (0, .13)], Mat('2a2624', .98), 18 if L == 0 else 8, 'z')
    for k in range((16, 9, 4)[L]): a = rg.uniform(0, TAU); x, y = rg.uniform(-1.1, 1.1, 2); l = rg.uniform(.8, 1.4); b.tube([(x - l * math.cos(a), y - l * math.sin(a), .16 + .07 * (k % 4)), (x + l * math.cos(a), y + l * math.sin(a), .20 + .07 * ((k * 3) % 4))], .085, LE[k % 3], 6 if L == 0 else 4)
    for k in range((9, 6, 3)[L]): a = TAU * k / 6; r_ = 0 if k == 6 else .85 if k < 6 else .4; pote(b, r_ * math.cos(a), r_ * math.sin(a), .42 if k < 6 else .72, .30, Mat('b8502a', .6) if k % 2 else PNEG, L, False)
    for k in range((20, 10, 4)[L]): a = rg.uniform(0, TAU); r_ = 1.4 * math.sqrt(rg.uniform(.1, 1)); x, y = r_ * math.cos(a), r_ * math.sin(a); s = rg.uniform(.5, 1.0) * (1.25 - r_ * .4); t = rg.uniform(-.12, .12, 2); b.revolve([(0, 0), (.13 * s, .12 * s), (.16 * s, .34 * s), (.08 * s, .72 * s), (0, 1.15 * s)], FO[k % 3], 6 if L == 0 else 4, 'z', (x + t[0], y + t[1], .28))
    b.sphere((0, 0, .24), (1.3, 1.3, .16), BRA, 5, 12); [b.tube([(1.9, -1.9, 0), (1.45, -1.2, 1.3)], .03, MAD, 5), b.sphere((1.36, -1.08, 1.45), (.14, .14, .26), Mat('5a6a34', .95), 5, 8)] if L < 2 else None; P.solid(0, 0, 0, 3.4, 3.4, .9); P.light((0, 0, 1.4), 'ff9a4a', 16); return P


def moqueca(L):
    """The largest moqueca in the world: slices of fish as long as a man in a black pot, tomato, coriander and annatto; no coconut milk, no palm oil."""
    P = Prefab(8, 8, 4.6, seed=104); b, rg = P.b, P.rg; C = Cards(104); n = (40, 20, 9)[L]; R_ = 3.0; b.revolve([(3.9, 0), (3.9, .35), (0, .35)], CO, n, 'z'); P.solid(0, 0, 0, 5.6, 5.6, 2.5); b.revolve([(0, .35), (2.0, .35), (2.85, 1.2), (R_, 1.9), (2.92, 2.35), (2.72, 2.35), (2.76, 1.9), (2.66, 1.7)], PNEG, n, 'z'); [b.box((s * 3.15, 0, 1.75), (.55, 1.2, .30), PNEG, .08 if L == 0 else 0, 2) for s in (-1, 1)]; b.revolve([(2.72, 0), (0, .02)], Mat('d9531e', .18), n, 'z', (0, 0, 2.02))
    PX, TM, CB, PM = Mat('f2e8dc', .5), Mat('d42f22', .3), Mat('f4ead8', .35), Mat('4f9a3a', .35)
    if L < 2:
        for k, (x, y, a) in enumerate(((-1.1, .7, .4), (1.0, .9, -.5), (.1, -.9, .1), (-1.4, -.9, 1.3), (1.5, -.7, 1.9), (0, .1, .9))): M_ = giro(rg.uniform(-.12, .12), rg.uniform(-.12, .12), a); pf = [(.62 * math.cos(t) * (1 + .15 * math.cos(2 * t)), .44 * math.sin(t)) for t in np.arange(14) * TAU / 14]; V = [tuple(np.array((x, y, 2.05)) + M_ @ np.array((u, v, 0))) for u, v in pf]; T_ = [tuple(np.array((x, y, 2.05)) + M_ @ np.array((u, v, .26))) for u, v in pf]; b.add(T_, [tuple(range(14))], PX); b.add(V + T_, [(i, (i + 1) % 14, 14 + (i + 1) % 14, 14 + i) for i in range(14)], Mat('b8a898', .4)); b.revolve([(.10, 0), (0, .02)], Mat('c8b8a0', .6), 8, 'z', tuple(np.array((x, y, 2.05)) + M_ @ np.array((0, 0, .27))))
        for k in range(13): a, r_ = rg.uniform(0, TAU), 2.3 * math.sqrt(rg.uniform(.1, 1)); x, y = r_ * math.cos(a), r_ * math.sin(a); m = (TM, CB, PM)[k % 3]; b.revolve([(.34, 0), (.34, .08), (.24 if k % 3 else .02, .09), (.24 if k % 3 else 0, .0 if k % 3 else .09)], m, 14 if L == 0 else 8, 'z', (x, y, 2.10 + .05 * (k % 3)))
        for k in range(16): a, r_ = rg.uniform(0, TAU), 2.4 * math.sqrt(rg.uniform(.05, 1)); C.blob((r_ * math.cos(a), r_ * math.sin(a), 2.34), (.16, .16, .07), 5, .13, hexc('3f8a2f'), np.array((r_ * math.cos(a), r_ * math.sin(a), 2.2)), np.array((.3, .3, .3)), sway=0)
    M_ = giro(1.12, 0, -.5); pr = [(0, .62), (.36, .62), (.42, .34), (1.5, .24), (2.75, -.12), (2.95, -.30)]; m = (28, 14, 8)[L]; G = np.array([[tuple(np.array((2.7, 2.7, 1.7)) + M_ @ np.array((r_ * math.cos(TAU * j / m), r_ * math.sin(TAU * j / m), z_))) for j in range(m)] for r_, z_ in pr]); b.grid(G, PNEG, closed_v=True); b.grid(G, PNEG, closed_v=True, flip=True); P.solid(2.9, 2.9, 0, 2.4, 2.4, 3)
    F = Face(b, (-2.6, -3.75, 0), (1, 0, 0), L); F.box(0, .35, 5.2, 1.35, -.2, .02, BARRO); P.sign(F, .15, .48, 5.05, 1.24, .04, 'nome'); P.solid(0, -3.8, 0, 5.2, .4, 1.4); P.light((0, -3.0, 3.4), 'ffe0b0', 10); P.cards = C.baked() if C.P else None; return P


# ------------------------------------------------------------------ the dunes
def soterrada(L):
    """What the sand has left of a chapel: the gable with its bell, the ridge of the roof behind, the top of a window."""
    P = Prefab(9, 13, 5.4, seed=105); b, rg = P.b, P.rg; M_ = giro(.05, .075, 0); VEL = Mat('d8cdb4', .95); VE2 = Mat('b8aa8c', .95); q = lambda x, y, z: tuple(M_ @ np.array((x, y, z))); g = [(-3.4, -2.4), (3.4, -2.4), (3.4, 1.1), (2.5, 1.5), (1.5, 2.6), (1.1, 2.9), (1.1, 4.5), (.7, 5.1), (0, 5.35), (-.7, 5.1), (-1.1, 4.5), (-1.1, 2.9), (-1.5, 2.6), (-2.5, 1.5), (-3.4, 1.1)]; vao = [(-.62, 3.1), (.62, 3.1), (.62, 4.1), (.36, 4.55), (0, 4.7), (-.36, 4.55), (-.62, 4.1)]
    baixo = g[:5] + [(1.1, 2.9), (-1.1, 2.9)] + g[12:]
    for s, y in ((1, -.35), (-1, .35)): f = (lambda t: t) if s > 0 else (lambda t: tuple(reversed(t))); b.add([q(x, y, z) for x, z in baixo], [f(tuple(range(len(baixo))))], VEL); [b.add([q(x, y, z) for x, z in p], [f(tuple(range(len(p))))], VEL) for p in ([(.62, 2.9), (1.1, 2.9), (1.1, 4.5), (.62, 4.1)], [(-1.1, 2.9), (-.62, 2.9), (-.62, 4.1), (-1.1, 4.5)], [(.62, 4.1), (1.1, 4.5), (.7, 5.1), (.36, 4.55)], [(-.36, 4.55), (-.7, 5.1), (-1.1, 4.5), (-.62, 4.1)], [(.36, 4.55), (.7, 5.1), (0, 5.35), (0, 4.7)], [(0, 4.7), (0, 5.35), (-.7, 5.1), (-.36, 4.55)])]
    for c, fl in ((g, False), (vao, True)):
        for i in range(len(c)): (x0, z0), (x1, z1) = c[i], c[(i + 1) % len(c)]; V = [q(x0, -.35, z0), q(x1, -.35, z1), q(x1, .35, z1), q(x0, .35, z0)]; b.add(V, [(0, 1, 2, 3) if fl else (3, 2, 1, 0)], VE2)
    b.revolve([(0, .72), (.16, .70), (.24, .42), (.32, .10), (.40, 0), (.36, .02), (0, .56)], Mat('5a6a4a', .5, .6), 14 if L == 0 else 7, 'z', q(0, 0, 3.55)); L < 2 and b.tube([q(-.62, 0, 4.24), q(.62, 0, 4.24)], .05, MAD, 5); L < 2 and (b.tube([q(0, 0, 5.3), q(0, 0, 6.3)], .05, TUBO, 5), b.tube([q(-.34, 0, 5.95), q(.34, 0, 5.95)], .05, TUBO, 5))
    b.add([q(-2.0, .3, 1.7), q(-3.9, .3, -.6), q(-3.9, 11, -1.3), q(-2.0, 11, 1.0), q(0, 11, 3.0 - .7), q(0, .3, 3.0), q(3.9, .3, -.6), q(3.9, 11, -1.3)], [(5, 1, 2, 4)], TILE); b.add([q(3.9, .3, -.6), q(0, .3, 3.0), q(0, 11, 2.3), q(3.9, 11, -1.3)], [(0, 1, 2, 3)], TILE); L < 2 and b.tube([q(0, .2, 3.05), q(0, 11, 2.35)], .13, TILE, 6)
    if L == 0: b.add([q(-1.0, -.37, -.5), q(1.0, -.37, -.5), q(1.0, -.37, .35), (*q(.6, -.37, .75),), q(0, -.37, .92), q(-.6, -.37, .75), q(-1.0, -.37, .35)], [tuple(range(7))], Mat('3a3128', .95))
    P.solid(0, 0, -1, 6.8, .8, 3.4); P.solid(0, 0, 2, 2.2, .8, 3.2); P.solid(0, 5.6, -1, 5.6, 10.6, 2.2); return P


def forro(L):
    """A thatched hall on the edge of the dunes with a floor of planks, a small stage with accordion, zabumba and triangle, benches, a bar and strings of bulbs."""
    w, d, h = 20., 15., 3.9; P = Prefab(w + 2, d + 2, 8.4, seed=106); b, rg = P.b, P.rg; z = .30; nn = (26, 8, 1)[L]; [b.box((-w / 2 + w * (i + .5) / nn, 0, z - .16), (w / nn - (.02 if L == 0 else 0), d, .32), (MAD, MAD2, Mat('7a5838', .85))[i % 3]) for i in range(nn)]; P.solid(0, 0, -.5, w, d, .5 + z); [b.box((0, s * (d / 2 + .25), .075), (4.4, .5, .15), MAD2) for s in (-1,)]; P.solid(0, -d / 2 - .25, 0, 4.4, .5, .15)
    for x in np.linspace(-w / 2 + .6, w / 2 - .6, 5):
        for y in (-d / 2 + .6, d / 2 - .6): b.tube([(x, y, 0), (x + .04, y, h + .3)], .14, PAU, 8 if L == 0 else 5); P.solid(x, y, 0, .32, .32, h)
    X, Y = w / 2 + 1, d / 2 + 1; ni = (9, 4, 2)[L]
    for i in range(ni): # layers of straw
        t0, t1 = i / ni, (i + 1.25) / ni; t1 = min(1.02, t1); f = lambda t, s: (X - (X - 3.4) * t + s, Y * (1 - t) + s, h - .1 + 4.0 * t ** .92); a, c = f(t0, 0), f(t1, -.0); up = .12 * (1 if i else 0); V = [(-a[0], -a[1], a[2] + up), (a[0], -a[1], a[2] + up), (a[0], a[1], a[2] + up), (-a[0], a[1], a[2] + up)]; U_ = [(-c[0], -c[1], c[2]), (c[0], -c[1], c[2]), (c[0], c[1], c[2]), (-c[0], c[1], c[2])]; [b.add([V[k], V[(k + 1) % 4], U_[(k + 1) % 4], U_[k]], [(0, 1, 2, 3)], PALHA[(i + k) % 3]) for k in range(4)]; i == 0 and [b.add([V[k], V[(k + 1) % 4], U_[(k + 1) % 4], U_[k]], [(3, 2, 1, 0)], PALHA[1]) for k in range(4)]; L == 0 and [b.add([V[k], V[(k + 1) % 4], tuple(np.array(V[(k + 1) % 4]) - (0, 0, .16)), tuple(np.array(V[k]) - (0, 0, .16))], [(3, 2, 1, 0)], PALHA[(k + 1) % 3]) for k in range(4)]
    b.add([(-X + .2, -Y + .2, h - .06), (X - .2, -Y + .2, h - .06), (3.2, 0, h + 3.7), (-3.2, 0, h + 3.7)], [(3, 2, 1, 0)], PALHA[1]); b.add([(X - .2, Y - .2, h - .06), (-X + .2, Y - .2, h - .06), (-3.2, 0, h + 3.7), (3.2, 0, h + 3.7)], [(3, 2, 1, 0)], PALHA[1]); [b.add([(s * (X - .2), -s * (Y - .2), h - .06), (s * (X - .2), s * (Y - .2), h - .06), (s * 3.2, 0, h + 3.7)], [(2, 1, 0)], PALHA[1]) for s in (-1, 1)]; b.tube([(-3.6, 0, h + 3.95), (3.6, 0, h + 3.95)], .22, PALHA[1], 7 if L == 0 else 4); P.solid(0, 0, h + .1, w, d, 1.6); P.solid(0, 0, h + 1.7, w * .6, d * .5, 1.8)
    L < 2 and [b.tube([(-w / 2 + .6, y, h - .1), (w / 2 - .6, y, h - .1)], .08, PAU, 5) for y in (-d / 2 + .6, d / 2 - .6)]; L < 2 and [b.tube([(x, -d / 2 + .6, h - .1), (x, d / 2 - .6, h - .1)], .07, PAU, 5) for x in np.linspace(-w / 2 + .6, w / 2 - .6, 5)]
    b.box((0, d / 2 - 2.1, z + .20), (7.0, 3.2, .40), MAD2, .02 if L == 0 else 0, 1); P.solid(0, d / 2 - 2.1, z, 7.0, 3.2, .40); s_ = z + .4 # the stage
    if L < 2:
        [(b.box((x, d / 2 - 2.0, s_ + .45), (.44, .44, .05), PALHA[0]), [b.box((x + u * .19, d / 2 - 2.0 + v * .19, s_ + .22), (.04, .04, .44), MAD) for u in (-1, 1) for v in (-1, 1)]) for x in (-2, 0, 2)]; b.box((0, d / 2 - 2.0, s_ + .68), (.50, .24, .40), VERM, .03, 1); [b.box((q * .07, d / 2 - 2.0, s_ + .68), (.03, .28, .42), Mat('1c1a19', .6)) for q in (-2, -1, 0, 1, 2)]; b.box((.30, d / 2 - 2.0, s_ + .68), (.06, .22, .40), BR); b.revolve([(0, 0), (.30, 0), (.31, .02), (.31, .26), (.30, .28), (0, .28)], MAD2, 18 if L == 0 else 9, 'y', (-2.0, d / 2 - 1.86, s_ + .80)); [b.revolve([(.305, 0), (.325, 0), (.325, .03), (.305, .03)], BR, 18 if L == 0 else 9, 'y', (-2.0, d / 2 - 1.86 - k, s_ + .80)) for k in (0, .25)]; b.tube([(2.0, d / 2 - 1.95, s_ + 1.10), (1.80, d / 2 - 1.95, s_ + .76), (2.2, d / 2 - 1.95, s_ + .76), (2.02, d / 2 - 1.95, s_ + 1.08)], .012, ACO, 5); [b.tube([(x + .5, d / 2 - 2.9, s_), (x + .5, d / 2 - 2.9, s_ + 1.4)], .012, TUBO, 4) for x in (-2, 0)]
    b.box((-w / 2 + 2.0, 1.8, z + .55), (.7, 5.2, 1.1), MAD, .02 if L == 0 else 0, 1); b.box((-w / 2 + 2.0, 1.8, z + 1.13), (.95, 5.5, .07), MAD2); P.solid(-w / 2 + 2.0, 1.8, z, .95, 5.5, 1.16); L == 0 and [b.revolve([(0, 0), (.035, 0), (.035, .16), (.014, .22), (.014, .28), (0, .28)], Mat(('3f7a3a', '8a5a2a', 'd9c07a', '2f6fb5')[i % 4], .15), 8, 'z', (-w / 2 + 2.0 + .15 * (i % 2), -.4 + .32 * i, z + 1.17)) for i in range(14)]
    [(b.box((w / 2 - 1.2, y, z + .44), (.5, 2.6, .06), MAD2), P.solid(w / 2 - 1.2, y, z, .5, 2.6, .48), L < 2 and [b.box((w / 2 - 1.2, y + s * 1.1, z + .21), (.4, .08, .42), MAD) for s in (-1, 1)]) for y in (-4.4, -1, 2.4)]
    for y in (-4.2, 0, 4.0): # bulbs
        p = [(x, y, h + .2 - .5 * (1 - (x / (w / 2 - .6)) ** 2)) for x in np.linspace(-w / 2 + .6, w / 2 - .6, 17)]; L < 2 and b.tube(p, .012, TUBO, 3, caps=False); [b.sphere((x, y_, z_ - .09), (.055, .055, .07), LAMP_, 4, 6) for x, y_, z_ in p[1:-1:(1 if L == 0 else 3)]] if L < 2 else None
    F = Face(b, (-4.6, -d / 2 + .3, 0), (1, 0, 0), L); F.box(0, 2.9, 9.2, 3.8, 0, .08, MAD2); P.sign(F, .2, 2.98, 9.0, 3.72, .10, 'nome'); [P.light((x, y, 3.2), 'ffce88', 9) for x, y in ((-5, -2), (5, -2), (0, 3))]; P.olho = [(x, y, 2.0) for x in (-6, 0, 6) for y in (-5, -.5)]; P.x['entra'] = 1; return P


# ------------------------------------------------------------------ town
def chocolate(L):
    """A yellow factory that perfumes the whole quarter, with a box of bonbons as long as a lorry on its roof."""
    w, d, h = 36., 18., 9.; P = Prefab(w + 1, d + 2, 19, seed=107); b, rg = P.b, P.rg; Fs = faces(b, w, d); AM2 = Mat('d9a81a', .5)
    for k, F in enumerate(Fs):
        l = F.L; m = 9 if k % 2 == 0 else 4; ja = [(l * (i + .5) / m - 1.35, 4.9, l * (i + .5) / m + 1.35, 7.4) for i in range(m)]; lo = [(l * (i + .5) / m - 1.45, .4, l * (i + .5) / m + 1.45, 3.6) for i in range(m)] if k == 0 else []; po = (l * 4.5 / m - 1.2, 0, l * 4.5 / m + 1.2, 3.2) if k == 0 else None; lo = [q for i, q in enumerate(lo) if i != 4]; F.wall(0, 0, l, h, [(*q, 0) for q in ja + lo] + ([(*po, 0)] if po else []), AMA, L, .3)
        [F.glaze(*q, rg, L, .2, 4, 3, VERM, .07, 0, arch.GL, BR) for q in ja]; [F.glaze(*q, rg, L, .2, 2, 1, VERM, .10, 0, arch.GL, BR, ty='loja') for q in lo]; po and F.glaze(*po, rg, L, .2, 2, 1, VERM, .10, 0, arch.GL, BR, ty='loja'); F.box(0, 4.0, l, 4.5, 0, .10, VERM); F.box(0, h - .3, l, h + .5, 0, .22, VERM); F.box(0, 0, l, .35, 0, .08, CO2) if k else [F.box(a, 0, c, .35, 0, .08, CO2) for a, c in ((0, po[0] - .1), (po[2] + .1, l))]
        if k == 0: [F.box(q[0] - .2, 3.62, q[2] + .2, 3.72, 0, 1.2, (VERM, BR)[i % 2]) for i, q in enumerate(lo)] if L < 2 else None
    b.box((0, 0, h - .1), (w - .3, d - .3, .2), CO2); P.solid(0, 0, 0, w, d, h + .5)
    M_ = giro(.62, 0, 0); q = lambda x, y, z: tuple(np.array((0, 1.5, h + 4.6)) + M_ @ np.array((x, y, z))); b.box(q(0, 0, 0), (15, 9, 1.7), AMA, .10 if L == 0 else 0, 2, M_); b.box(q(0, 0, .86), (14.2, 8.2, .05), Mat('7a4a26', .8), 0, 1, M_); FOI = [Mat(c, .22, .55) for c in ('c0322a', '2f6fb5', 'd9a82a', '3f8a4a', '7a3fa0', 'd9dde0')]
    for i in range(7):
        for j in range(4): x, y = -6.0 + 2.0 * i, -2.9 + 1.95 * j; b.sphere(q(x, y, 1.15), (.82, .78, .66), FOI[(i * 2 + j) % 6], (8, 5, 3)[L], (14, 8, 5)[L]); L == 0 and [b.box(q(x + s * .86, y, 1.05), (.30, .55, .20), FOI[(i * 2 + j) % 6], .04, 1, M_) for s in (-1, 1)]
    [b.box((x, 3.0, h + 2.4), (.5, .5, 5), ACO) for x in (-6, 0, 6)]; P.sign(Face(b, (-9, -d / 2 - .1, 0), (1, 0, 0), L), 0, h + .7, 18, h + 2.5, .2, 'nome'); b.box((0, -d / 2 - .02, h + 1.6), (18.6, .22, 2.1), VERM); [b.box((x, d / 2 - 3, h + 3.5), (1.5, 1.5, 7), Mat('b0543a', .9)) for x in (-13, 13)]; [P.solid(x, d / 2 - 3, h, 1.5, 1.5, 7) for x in (-13, 13)]; [P.light((x, -d / 2 - 2, 3.4), 'ffe2a8', 9) for x in (-10, 0, 10)]; return P


def casaca(L):
    """The casaca of the congo bands, a notched stick with a carved head, as high as a house."""
    P = Prefab(4, 4, 7.4, seed=108); b = P.b; n = (22, 12, 7)[L]; MV = Mat('a8683a', .6); b.revolve([(1.9, 0), (1.9, .4), (1.4, .42), (1.4, .8), (0, .8)], GRA[0], n, 'z'); P.solid(0, 0, 0, 2.8, 2.8, .8); P.solid(0, 0, .8, 1.4, 1.4, 6); pr = [(.62, .8), (.62, 1.1)]
    for k in range((17, 9, 3)[L]): z = 1.1 + 3.3 * k / (17, 9, 3)[L]; s = 3.3 / (17, 9, 3)[L]; pr += [(.62, z + .02), (.62, z + s * .55), (.50, z + s * .6), (.50, z + s * .95)]
    pr += [(.62, 4.45), (.66, 4.7), (.42, 4.85), (.36, 5.1), (.60, 5.3), (.74, 5.7), (.72, 6.15), (.56, 6.55), (.30, 6.8), (0, 6.86)]; b.revolve(pr, MV, n, 'z'); b.revolve([(.76, 6.2), (.80, 6.3), (.62, 6.62), (.34, 6.9), (0, 6.98)], Mat('2a1f18', .7), n, 'z'); L < 2 and ([b.sphere((s * .27, -.64, 5.95), (.12, .08, .09), BR, 5, 8) for s in (-1, 1)], [b.sphere((s * .27, -.71, 5.95), (.05, .04, .05), PRETO, 4, 6) for s in (-1, 1)], b.box((0, -.76, 5.75), (.16, .22, .30), MV, .04, 1), b.box((0, -.70, 5.48), (.34, .10, .07), VERM, .02, 1), [b.box((s * .74, 0, 5.8), (.10, .22, .30), MV, .03, 1) for s in (-1, 1)]); L < 2 and b.tube([(1.0, -.9, .8), (.72, -.62, 3.6)], .06, MAD, 6); P.light((0, -2.2, 1.6), 'ffe0b0', 8); return P


def chale(L):
    """A chalet of the cold hills: stone foot, dark timber, a steep roof almost down to the ground, a balcony with flowers, smoke in the chimney."""
    w, d, h = 9., 11., 3.0; P = Prefab(w + 3, d + 3, 9.6, seed=109); b, rg = P.b, P.rg; C = Cards(109); Fs = faces(b, w, d)
    for k, F in enumerate(Fs): l = F.L; ja = [(1.0, .9, 2.4, 2.3), (l - 2.4, .9, l - 1.0, 2.3)]; po = (l / 2 - .6, 0, l / 2 + .6, 2.25) if k == 0 else None; F.wall(0, 0, l, h, [(*q, 0) for q in ja] + ([(*po, 0)] if po else []), Mat('6a4a30', .85), L, .2); [F.glaze(*q, rg, L, .12, 2, 2, BR, .07, 0, arch.GL, BR) for q in ja]; po and F.box(*po, -.14, -.08, Mat('8a3a2a', .7)); (F.box(0, 0, l, .7, 0, .16, PED) if k else [F.box(a, 0, c, .7, 0, .16, PED) for a, c in ((0, po[0]), (po[2], l))])
    T_, H = 1.7, 8.6; [b.add([(s * (w / 2 + T_), -d / 2 - 1.2, 1.9), (s * (w / 2 + T_), d / 2 + 1.2, 1.9), (0, d / 2 + 1.2, H), (0, -d / 2 - 1.2, H)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], TILED) for s in (-1, 1)]; [b.add([(s * (w / 2 + T_), -d / 2 - 1.2, 1.78), (s * (w / 2 + T_), d / 2 + 1.2, 1.78), (0, d / 2 + 1.2, H - .16), (0, -d / 2 - 1.2, H - .16)], [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], MAD) for s in (-1, 1)]
    for s, y in ((-1, -d / 2), (1, d / 2)): V = [(-w / 2 - .2, y, h), (w / 2 + .2, y, h), (0, y, H - .5)]; b.add(V, [(0, 1, 2) if s < 0 else (2, 1, 0)], Mat('8a6440', .85)); L < 2 and (b.box((0, y + s * .02, 5.0), (1.5, .08, 1.7), GX), [b.box((x, y + s * .06, 5.0), (.09, .08, 1.8), BR) for x in (-.78, 0, .78)], [b.box((0, y + s * .06, z), (1.65, .08, .09), BR) for z in (4.12, 5.88)])
    b.box((0, -d / 2 - .65, h + .06), (6.4, 1.3, .12), MAD); L < 2 and ([b.box((x, -d / 2 - 1.25, h + .55), (.06, .06, .9), MAD2) for x in np.linspace(-3.1, 3.1, 15 if L == 0 else 7)], b.box((0, -d / 2 - 1.25, h + 1.02), (6.4, .10, .08), MAD2)); L < 2 and [C.blob((x, -d / 2 - 1.42, h + .92), (.45, .16, .20), 9 if L == 0 else 4, .15 if L == 0 else .24, hexc('4f7a36'), np.array((x, -d / 2 - 1.4, h + .7)), np.array((.6, .4, .4)), sway=.1, col2=np.array(hexc('d9384a')), p2=.55) for x in np.linspace(-2.7, 2.7, 6)]
    b.box((2.4, 2.4, 6.6), (1.1, 1.1, 4.8), PED); P.solid(0, 0, 0, w, d, h + 1.2); P.solid(0, 0, h + 1.2, w * .6, d, 2.4); P.light((0, -d / 2 - 1.4, 2.4), 'ffd9a0', 9); P.cards = C.baked() if C.P else None; return P


def cargueiro(L):
    """A feeder ship of ninety-six metres, loaded. Bow towards -y, waterline at z 0."""
    P = Prefab(17, 98, 27, seed=110); b, rg = P.b, P.rg; n = (30, 14, 7)[L]; Y = np.linspace(-48, 48, n); CA, VI, CV = Mat('1f4a6a', .5), Mat('8a2f26', .7), Mat('d9dcd8', .6)
    def hb(t, k): v = 8 * min(1, (max(0, t) / .17) ** .62) if t < .17 else 8 * (1 - .20 * max(0, (t - .92) / .08)); return max(.05, v * k)
    NV = [(-5.2, .55, .10), (-3.4, .92, .06), (.35, 1.0, .02), (.36, 1.0, .02), (6.0, 1.0, 0), (7.1, 1.0, 0)]
    for s in (-1, 1): G = np.array([[(s * hb((y + 48) / 96 - o, k), y - (max(0, z + 5) * .32 if y < -40 else 0) * (1 - (y + 48) / 8 if y < -40 else 0), z + (2.2 * max(0, (-34 - y) / 14) if z > 5 else 0)) for y in Y] for z, k, o in NV]); b.grid(G, CA, flip=s < 0, matfn=lambda i, j: VI if i < 2 else CV if i == 4 else CA)
    b.add([(-hb(1, 1), 48, z) for z in (-4,)] + [(hb(1, 1), 48, -4), (hb(1, 1), 48, 7.1), (-hb(1, 1), 48, 7.1)], [(0, 1, 2, 3)], CA); dk = [(hb((y + 48) / 96, 1) - .1, y - (3.6 * (1 - (y + 48) / 8) if y < -40 else 0), 6.0 + 2.2 * max(0, (-34 - y) / 14)) for y in Y]; [b.add([(-dk[i][0], dk[i][1], dk[i][2]), (dk[i][0], dk[i][1], dk[i][2]), (dk[i + 1][0], dk[i + 1][1], dk[i + 1][2]), (-dk[i + 1][0], dk[i + 1][1], dk[i + 1][2])], [(0, 1, 2, 3)], Mat('7a4a3a', .9)) for i in range(n - 1)]
    COR = [Mat(c, .7) for c in ('b8402e', '2f6b8a', 'd98a2a', '3f7a4a', '8a8f94', 'e8e4da', '7a3a5a', '2a4a7a')]
    for bay in range(9):
        y = -31 + 6.35 * bay; hs = rg.integers(2, 5, 6)
        if L == 2: b.box((0, y, 6.3 + 1.3 * int(hs.mean())), (14.4, 6.1, 2.6 * int(hs.mean())), COR[bay % 8]); continue
        for c in range(6):
            if L == 1: b.box((-6.1 + 2.44 * c, y, 6.3 + 1.3 * hs[c]), (2.36, 6.06, 2.6 * hs[c]), COR[(bay * 3 + c) % 8]); continue
            for k in range(hs[c]): b.box((-6.1 + 2.44 * c, y, 6.3 + 1.3 + 2.6 * k), (2.36, 6.06, 2.52), COR[int(rg.integers(0, 8))])
    b.box((0, 34, 12.4), (15.4, 9.5, 12.8), CV, .06 if L == 0 else 0, 1); b.box((0, 32.4, 20.2), (17.0, 7.0, 3.0), CV, .06 if L == 0 else 0, 1); b.box((0, 28.82, 20.4), (15.8, .12, 1.3), GX); [b.box((s * 8.52, 32, 20.4), (.12, 5.6, 1.3), GX) for s in (-1, 1)]; L < 2 and [[b.box((x, 29.2, z), (.8, .10, .8), GX) for x in np.arange(-6, 6.1, 2)] for z in (9, 12, 15)]; b.box((0, 41, 14), (5, 4.4, 16), Mat('d98a2a', .6), .1 if L == 0 else 0, 1); b.box((0, 41, 20.6), (5.1, 4.5, 1.6), CA); b.tube([(0, 31, 21.5), (0, 31, 26.5)], .16, CV, 5); L < 2 and b.tube([(-3, 31, 24.6), (3, 31, 24.6)], .10, CV, 4); b.tube([(0, -43.5, 8.4), (0, -43.5, 14.5)], .18, CV, 5)
    L < 2 and [text(b, 'RIO DOCINHO', 1.7, BR, M4(np.c_[[0, s, 0], [0, 0, 1], [s, 0, 0]], (s * 8.03, -20, 3.4))) for s in (-1, 1)]; P.solid(0, 2, -5, 15.6, 88, 11.2); P.solid(0, -5.6, 6, 14.6, 57, 7); P.solid(0, 34, 6, 15.4, 9.5, 16); P.light((0, 28, 18), 'ffe8c0', 16); P.x['air'] = 1; return P


def placa_pm(L):
    P = Prefab(9.6, 2, 5.0, seed=111); b = P.b; e = .10 if L == 0 else 0; [b.box((x, 0, h / 2), (1.4, 1.1, h), GRA[i], e, 1) for i, (x, h) in enumerate(((-4.0, 3.2), (4.0, 3.9)))]; b.box((0, 0, 2.5), (7.0, .44, 2.2), CAL, .06 if L == 0 else 0, 1); b.box((0, 0, 3.72), (7.4, .6, .22), TILE); F = Face(b, (-3.5, -.22, 0), (1, 0, 0), L); P.sign(F, .25, 1.6, 6.75, 3.4, .04, 'nome'); [P.solid(x, 0, 0, 1.4, 1.1, 3.6) for x in (-4, 4)]; P.solid(0, 0, 1.3, 7, .44, 2.5); P.light((0, -1.6, 3.2), 'ffe2b0', 7); return P


REG = dict(conv_p=convento, pedr_z=pedra_azul, galp_pa=galpao, foguei_p=fogueira, panel_g=moqueca, igre_s=soterrada, forr_t=forro, choco_f=chocolate, casac_g=casaca, chale_es=chale, navio_k=cargueiro, placa_pm=placa_pm)
if __name__ == '__main__': arch.run(REG, ('panel_g', 'chale_es'))
