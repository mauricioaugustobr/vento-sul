"""Ponta dos Ventos: town houses faced with glazed tiles, a market of corn lofts, a fountain with stone masks, the ruin of a church, a lighthouse, wind turbines on the sand, straw houses, boats with coloured sails, the ox that dances in June, and the birds and palms of the dunes."""
from comum import *
from mathutils import Matrix, Vector
import ouroalto as Oa
from ouroalto import moldura, rodape, hip_roof
from mato import PLANTAS, CLARA
from neblina import interior, MAD, MAD2
from boto import colmo, anel_ret, PALHA, PALHA2, PALHA3, TORA, rede_c, balaustra
from pantanal import leva, junta, escala, pinha, frontao, casco_b, mesa_p, cadeira, pernalta, voando, asa
from arch import joinb
import arch
import feira as Fe
import candango, jua
from flora import Cards, tree, tuft

TAU = 2 * math.pi; CAL = Mat('f4efe4', .85); CIM = Mat('b9b0a0', .9); PAU = Mat('7a5c40', .9); PAUC = Mat('a58a66', .9); PRETO = Mat('1b1c1e', .6); LATA = Mat('8f9aa0', .5, .6); LIOZ = Mat('d9d0bd', .8); LIOZD = Mat('b7ad99', .85); TINTA = Mat('ffffff', .62, 0, 'wall2'); PANO = Mat('ffffff', .9, 0, 'cloth')
AZ = lambda k: Mat('ffffff', .25, 0, 'azulejo', k / 255)                       # glazed tiles by number: star, flower, lattice, diamond point
def giro(rx, ry, rz): return np.array(Matrix.Rotation(rz, 3, 'Z') @ Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X'))
VID = [Mat(c, .12, 0) for c in ('2f6fb5', 'c23a2e', 'e0a92a', '3f8f5a')]


# ------------------------------------------------------------------ the town of tiles
def bandeira(F, h, L):
    """Fanlight of coloured panes over a tall door."""
    if L: return
    x0, _, x1, z1, r = h; c, z = (x0 + x1) / 2, z1 - r; R_ = (x1 - x0) / 2 - .05; n = 8
    for i in range(n): a0, a1 = math.pi * i / n, math.pi * (i + 1) / n; F.b.add([F.p(c + .09 * math.cos(a0), z + .09 * math.sin(a0) + .03, -.10), F.p(c + R_ * math.cos(a0), z + (r - .05) * math.sin(a0) + .03, -.10), F.p(c + R_ * math.cos(a1), z + (r - .05) * math.sin(a1) + .03, -.10), F.p(c + .09 * math.cos(a1), z + .09 * math.sin(a1) + .03, -.10)], [(0, 1, 2, 3)], VID[i % 4])
    for i in range(n + 1): a = math.pi * i / n; F.b.tube([F.p(c, z + .03, -.09), F.p(c + R_ * math.cos(a), z + (r - .05) * math.sin(a) + .03, -.09)], .014, WHITE, 4)


def telha(m, *a, **k):
    """A tiled roof whose gables wear the plaster m."""
    w0 = arch.WALL; arch.WALL = m; hip_roof(*a, **k); arch.WALL = w0


def azul(L, seed=1, w=10., d=12., pisos=2, n=3, padrao=0, topo='beiral', sac='cada', mir=False, H0=4.4, H1=4.0, liso=False):
    """Town house of the old port: stone frames, iron balconies, coloured fanlights, and the whole front in glazed tiles brought as ballast in the ships."""
    P = Prefab(w, d, 0, seed=seed); b, rg = P.b, P.rg; Fs = faces(b, w, d); F = Fs[0]; alt = H0 + H1 * (pisos - 1); u = (w - .9) / n; ho, H2 = [], []; M = WALL if liso else AZ(padrao); LADO = WALL if liso else Mat(('efe6d4', 'e9dcc0', 'e6dccd', 'f1e7cf', 'dfe3da')[seed % 5], .9)   # only the front wears tiles
    for i in range(n): c = .45 + u * (i + .5); o = min(1.5, u * .56); ho.append((c - o / 2, .02, c + o / 2, 3.35, .30))
    for q in range(1, pisos):
        for i in range(n): c = .45 + u * (i + .5); o = min(1.25, u * .5); z = H0 + H1 * (q - 1) + .16; H2.append((c - o / 2, z, c + o / 2, z + 2.95, o / 2))
    F.wall(0, 0, w, alt, ho + H2, M, L, .22, rm=LIOZ, zs=(.8,) if pisos > 1 else ())
    for i, h in enumerate(ho): F.glaze(*h[:4], rg, L, .18, 2, 1, TINTA, .08, h[4], ty='loja') if (i + seed) % 3 == 1 else F.door(*h[:4], TINTA, L, .18, 3, h[4], 2); moldura(F, h, LIOZ, .20, .07, L, False) if L < 2 else None
    for h in H2:
        F.glaze(*h[:4], rg, L, .16, 2, 3, WHITE, .055, h[4]); c = (h[0] + h[2]) / 2; bandeira(F, h, L)
        if L < 2: moldura(F, h, LIOZ, .16, .06, L, False)
        if L == 0:
            for x0, x1 in ((h[0] - .62, h[0] - .17), (h[2] + .17, h[2] + .62)): F.box(x0, h[1], x1, h[3] - h[4], .02, .06, TINTA) if u > h[2] - h[0] + 1.34 else None
        if sac == 'cada' and L < 2: F.box(c - .90, h[1] - .20, c + .90, h[1] - .03, 0, .55, LIOZ, ()); F.rail(c - .86, c + .86, h[1] - .03, .50, 1.0, IRON, L, 'ornate'); [F.box(x - .07, h[1] - .46, x + .07, h[1] - .2, 0, .38, LIOZ, taper=(0, .1)) for x in (c - .6, c + .6)] if L == 0 else None
    if sac == 'longa' and L < 2:
        for q in range(1, pisos): z = H0 + H1 * (q - 1) + .13; F.box(.25, z - .18, w - .25, z, 0, .85, LIOZ); F.rail(.31, w - .31, z, .80, 1.0, IRON, L, 'ornate'); [F.box(x - .08, z - .55, x + .08, z - .18, 0, .62, LIOZ, taper=(0, .16)) for x in np.linspace(.7, w - .7, n + 1)] if L == 0 else None
    if L < 2: [F.box(x, 0, x + .34, alt - .25, 0, .07, LIOZ) for x in (0, w - .34)]; [F.mould(0, w, H0 + H1 * (q - 1) - .30, BAND, LIOZ, False) for q in range(1, pisos) if sac != 'longa']; F.mould(0, w, alt - .40, CORN, LIOZ, False)
    rodape(F, .62, LIOZD, .05, [(h[0] - .20, h[2] + .20) for h in ho]); zt = alt
    if topo == 'platibanda':
        A = 1.05; F.box(0, alt, w, alt + .2, -.24, .03, LIOZ); F.box(0, alt + .18, w, alt + A, -.24, .0, M, costas=True); (F.box(-.02, alt + A - .02, w + .02, alt + A + .13, -.3, .08, LIOZ, costas=True), [F.box(x - .17, alt + .2, x + .17, alt + A, 0, .05, LIOZ) for x in np.linspace(.17, w - .17, n + 1)], [pinha(b, F.p(x, alt + A + .1, -.12), .8, LIOZ, L) for x in np.linspace(.17, w - .17, n + 1)]) if L < 2 else None; telha(LADO, b, w - .1, d - .5, alt, 1.6, TILE, 0, .2, .25, L, True)
    else: telha(LADO, b, w - .04, d, alt, w * .20, TILE, 0, 0, .55, L, True); [F.box(x, alt - .16, x + .09, alt - .02, .0, .50, WOODD) for x in np.arange(.2, w - .2, .62)] if L == 0 else None
    if mir: # the lookout on the roof, from where merchants watched for their ships
        mw, md, z0, mh = w * .42, 4.2, alt + .7, 3.1; Ms = faces(b, mw, md, 0, .6, z0); [Q.wall(0, 0, Q.L, mh, [(Q.L * (i + .5) / 2 - .42, 1.05, Q.L * (i + .5) / 2 + .42, 2.55, .42) for i in range(2)], LADO, L, .1) for Q in Ms]; [Q.glaze(Q.L * (i + .5) / 2 - .42, 1.05, Q.L * (i + .5) / 2 + .42, 2.55, rg, L, .08, 2, 2, TINTA, .06, .42) for Q in Ms for i in range(2)]; hip_roof(b, mw, md, z0 + mh, .95, TILE, 0, .6, .40, L); zt = z0 + mh; P.solid(0, .6, 0, mw, md, zt)
    for Q in (Fs[1], Fs[3]): Q.rect(0, 0, d, alt, LADO); pipes(Q, alt, L, rg, Q is Fs[1], .3 if Q is Fs[1] else d - .3)
    hb, g = rows(Fs[2], .7, w - .7, max(2, n - 1), 0, pisos, H1 + .15, 1.0, 1.5, 1.0, rg, L, sl=LIOZD); Fs[2].wall(0, 0, w, alt, hb, LADO, L, .12); g(); P.solid(0, 0, 0, w, d, alt + .4); P.sign(F, w * .5 - 1.9, 3.72, w * .5 + 1.9, 4.08, .10) if w > 7 else None; F.box(w * .5 - 1.95, 3.68, w * .5 + 1.95, 4.12, 0, .09, TINTA) if L < 2 and w > 7 else None; P.light(F.p(w / 2, 3.2, 1.2), 'ffd9a0', 8); P.h = zt + 2.; return P


def traje(b, x, y, z, a, k, L, chapeu=True):
    """Costume on its stand: a hat of ribbons or the great beak of the cazumbá, a cape sewn with beads."""
    C = [('7a1f3a', 'e0b040'), ('1f3f8a', 'f0ead8'), ('2f7f4a', 'e0a92a'), ('c23a2e', 'f4e2a0')][k % 4]; M_ = Mat(C[0], .85); O = Mat(C[1], .35, .3); n = 14 if L == 0 else 7; b.revolve([(.0, .04), (.26, .04), (.24, .08), (.03, .10), (.03, 1.15), (0, 1.15)], MAD, 8, 'z', (x, y, z)); c, s = math.cos(a), math.sin(a)
    b.revolve([(.46, .55), (.40, .9), (.32, 1.25), (.24, 1.48), (.12, 1.56), (0, 1.57)], M_, n, 'z', (x, y, z)); b.revolve([(.44, .56), (.30, 1.24), (.0, 1.5)], Mat('2a2420', .95), n, 'z', (x, y, z), flip=False)
    if L == 0: [b.box((x + (.47 - .13 * t) * math.cos(q), y + (.47 - .13 * t) * math.sin(q), z + .62 + .8 * t), (.05, .05, .05), O, .012, 1) for t in np.linspace(0, .82, 5) for q in np.arange(10) * TAU / 10 + t * 2]
    b.sphere((x, y, z + 1.72), (.12, .13, .16), Mat('c9a06a', .8), 8, 12)
    if chapeu: b.revolve([(0, 2.06), (.13, 2.04), (.17, 1.86), (.34, 1.84), (.34, 1.81), (0, 1.81)], O, n, 'z', (x, y, z)); [b.add([(x + .33 * math.cos(q), y + .33 * math.sin(q), z + 1.82), (x + .33 * math.cos(q + .16), y + .33 * math.sin(q + .16), z + 1.82), (x + .38 * math.cos(q + .16), y + .38 * math.sin(q + .16), z + 1.10 + .1 * (i % 3)), (x + .38 * math.cos(q), y + .38 * math.sin(q), z + 1.12 + .1 * (i % 3))], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat(('d9433a', '2f7fc4', 'f0b429', '3f9b57', 'e87fa0')[i % 5], .8)) for i, q in enumerate(np.arange(24 if L == 0 else 10) * TAU / (24 if L == 0 else 10))]
    else: b.tube([(x + .10 * s, y - .10 * c, z + 1.74), (x + .34 * s, y - .34 * c, z + 1.70), (x + .62 * s, y - .62 * c, z + 1.58)], [.12, .09, .02], O, n); [b.sphere((x + .16 * s + e * .07 * c, y - .16 * c + e * .07 * s, z + 1.82), .035, WHITE, 5, 8) for e in (-1, 1)]; b.tube([(x, y, z + 1.86), (x - .05 * s, y + .05 * c, z + 2.4)], [.20, .03], M_, n)


def boi(b, at, a, L, k=0, saia=True):
    """The ox of the feast: velvet embroidered by hand, ribbons on its horns, and a skirt that hides the dancer."""
    n = 18 if L == 0 else 10 if L == 1 else 6; V = Mat(('1d1a24', '26306a', '6a1f34')[k % 3], .8); T = Matrix.Translation(Vector(at)) @ Matrix.Rotation(a, 4, 'Z'); q = Builder(); rg = R(11 + k); K = [(-1.02, .10, 1.22), (-.92, .30, 1.20), (-.60, .42, 1.22), (-.1, .44, 1.20), (.45, .43, 1.22), (.85, .36, 1.24), (1.02, .16, 1.24)]; Gd = []
    for y, r, zc in K: Gd.append([(r * math.cos(t) * 1.0, y, zc + r * .80 * math.sin(t) + (.10 * math.exp(-((y + .45) / .25) ** 2) if math.sin(t) > .7 else 0)) for t in np.linspace(0, TAU, n + 1)])
    q.grid(np.array(Gd), V, flip=True); [q.add([tuple(p) for p in Gd[e][:-1]], [tuple(range(n)) if e else tuple(range(n))[::-1]], V) for e in (0, -1)]
    # head, horns, ribbons
    q.tube([(0, -.96, 1.34), (0, -1.16, 1.42)], [.24, .20], V, n); q.sphere((0, -1.28, 1.42), (.17, .20, .18), V, 7, n); q.tube([(0, -1.36, 1.38), (0, -1.58, 1.26)], [.13, .10], V, n); q.sphere((0, -1.60, 1.25), (.10, .07, .08), Mat('c9a58a', .7), 6, 10); [q.sphere((s * .135, -1.38, 1.47), (.035, .035, .04), Mat('f4f1ea', .3), 5, 8) for s in (-1, 1)]; [q.sphere((s * .155, -1.40, 1.47), (.018, .02, .022), PRETO, 4, 6) for s in (-1, 1)]; [q.tube([(s * .14, -1.22, 1.56), (s * .34, -1.24, 1.66), (s * .44, -1.28, 1.88)], [.045, .035, .012], Mat('efe6d2', .4), 8) for s in (-1, 1)]; [q.add([(s * .20, -1.16, 1.50), (s * .40, -1.12, 1.46), (s * .30, -1.14, 1.38)], [(0, 1, 2), (2, 1, 0)], V) for s in (-1, 1)]
    if L < 2: [q.add([(s * .43 + e, -1.28, 1.86 - .02 * j), (s * .43 + e + .03, -1.28, 1.86 - .02 * j), (s * (.50 + .05 * j) + e + .03, -1.22 + .04 * j, 1.36 - .05 * j), (s * (.50 + .05 * j) + e, -1.22 + .04 * j, 1.36 - .05 * j)], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat(('d9433a', 'f0b429', '2f7fc4', '3f9b57')[j], .7)) for s in (-1, 1) for j in range(4) for e in (0,)]
    # flowers and stars in glass beads
    if L == 0:
        for i in range(46):
            y = rg.uniform(-.85, .85); t = rg.uniform(.05, math.pi - .05); r = np.interp(y, [v[0] for v in K], [v[1] for v in K]) + .012; p = lambda dy, dt: (r * math.cos(t + dt), y + dy, 1.21 + r * .80 * math.sin(t + dt)); c1, c2 = [Mat(c, .3, .2) for c in (('e0b040', 'd9433a'), ('f4f1ea', '2f8fd0'), ('3fb070', 'f0d060'), ('e87fa0', 'f4f1ea'))[i % 4]]; s_ = rg.uniform(.055, .10); m = 6
            for j in range(m): g = j * TAU / m + i; q.add([p(0, 0), p(s_ * math.cos(g - .35), s_ * math.sin(g - .35) / r), p(s_ * 1.35 * math.cos(g), s_ * 1.35 * math.sin(g) / r), p(s_ * math.cos(g + .35), s_ * math.sin(g + .35) / r)], [(0, 1, 2, 3), (3, 2, 1, 0)], c1 if j % 2 else c2)
    if saia: # the skirt, with a border of lace
        S = lambda z, e: [((.44 + e) * math.copysign(abs(math.cos(t)) ** .7, math.cos(t)) * (1 + .05 * math.sin(t * 9)), (1.0 + e) * math.copysign(abs(math.sin(t)) ** .7, math.sin(t)) * (1 + .03 * math.sin(t * 11)), z) for t in np.linspace(0, TAU, n * 2 + 1)]; cs = Mat(('c8281c', 'f0c030', '2f8f5a')[k % 3], .85); q.grid(np.array([S(1.16, .0), S(.75, .05), S(.22, .12)]), cs); q.grid(np.array([S(1.15, -.02), S(.22, .10)]), Mat('3a2a24', .95), flip=True); q.grid(np.array([S(.22, .12), S(.06, .14)]), Mat('f4f1ea', .8)); q.grid(np.array([S(.22, .115), S(.06, .135)]), Mat('d8d2c4', .9), flip=True)
    b.merge(q, T)


def casa_f(L):
    """House of the Feast, open to visitors: one tall hall behind a front of tiles, with the oxen, the capes, the masks and the drums of June; panels of the patterns of the town on its walls."""
    w, d, H, z = 16., 14., 7.6, .16; P = Prefab(w + .5, d + .5, 0, seed=5); b, rg = P.b, P.rg; Fs = faces(b, w, d); F = Fs[0]; n = 5; u = (w - 1.) / n; CX = [.5 + u * (i + .5) for i in range(n)]; ho = [(c - .75, .02 if 0 < i < 4 else 1.05, c + .75, 3.4, .30) for i, c in enumerate(CX)]; H2 = [(c - .62, 4.5, c + .62, 6.9, .62) for c in CX]; AB = lambda i: 0 < i < 4; Y0 = -d / 2
    b.box((0, 0, z / 2 - .3), (w + .4, d + .4, z + .6), LIOZD); P.solid(0, 0, -.6, w + .4, d + .4, .6 + z); F.wall(0, 0, w, H, ho + H2, AZ(0), L, .30, rm=LIOZ, zs=(.8,))
    for i, h in enumerate(ho): moldura(F, h, LIOZ, .22, .08, L, False) if L < 2 else None; (F.glaze(*h[:4], rg, L, .2, 2, 2, TINTA, .07, h[4]) if not AB(i) else F.rect(*h[:4], DARK, .01) if L else [F.box(a, .16, c, 2.9, -.30, -.25, TINTA, costas=True) for a, c in ((h[0] - .02, h[0] + .04), (h[2] - .04, h[2] + .02))])
    for h in H2: moldura(F, h, LIOZ, .16, .07, L, False) if L < 2 else None; F.glaze(*h[:4], rg, L, .16, 2, 3, WHITE, .055, h[4]); bandeira(F, h, L); c = (h[0] + h[2]) / 2; (F.box(c - .95, 4.30, c + .95, 4.47, 0, .5, LIOZ, ()), F.rail(c - .9, c + .9, 4.47, .45, .95, IRON, L, 'ornate')) if L < 2 else None
    (F.mould(0, w, H - .42, CORN, LIOZ, False), [F.box(x, 0, x + .4, H - .3, 0, .1, LIOZ) for x in (0, w - .4)]) if L < 2 else None; rodape(F, .62, LIOZD, .05, [(h[0] - .22, h[2] + .22) for i, h in enumerate(ho) if AB(i)]); m = 5.; F.box(0, H, w, H + .2, -.24, .03, LIOZ)
    for a, c in ((0, (w - m) / 2), ((w + m) / 2, w)): balaustra(F, a, c, H + .18, 1.0, LIOZ, L)
    F.box((w - m) / 2, H + .18, (w + m) / 2, H + 1.2, -.24, .02, AZ(0), costas=True); frontao(F, w / 2, H + 1.2, m + .3, 1.4, LIOZ, L, True); [pinha(b, F.p(x, H + 1.2, -.12), .85, LIOZ, L) for x in (.25, w - .25)] if L < 2 else None; F.box(w / 2 - 3.1, 3.62, w / 2 + 3.1, 4.14, 0, .09, TINTA); P.sign(F, w / 2 - 3., 3.66, w / 2 + 3., 4.10, .11, 'nome')
    for k in (1, 2, 3): Q = Fs[k]; l = Q.L; hk = [(l * (i + .5) / 3 - .6, 4.4, l * (i + .5) / 3 + .6, 6.4, .3) for i in range(3)]; Q.wall(0, 0, l, H, hk, CAL, L, .16); [Q.glaze(*h[:4], rg, L, .12, 2, 2, TINTA, .06, h[4]) for h in hk]; Q.box(0, 0, l, .6, 0, .04, LIOZD)
    hip_roof(b, w - .1, d - .5, H, 2.2, TILE, 0, .2, .3, L); P.casco([(sx * w / 2, sy * d / 2, H + .05) for sx in (-1, 1) for sy in (-1, 1)] + [(sx * 1.6, 0, H + 2.2) for sx in (-1, 1)]); X = [-w / 2 + h[e] for h in ho[1:4] for e in (0, 2)]
    [P.solid((a + c) / 2, Y0 + .16, 0, c - a, .32, H) for a, c in ((-w / 2, X[0]), (X[1], X[2]), (X[3], X[4]), (X[5], w / 2))]; [P.solid(-w / 2 + (h[0] + h[2]) / 2, Y0 + .16, 3.3, 1.5, .32, H - 3.3) for h in ho[1:4]]; P.solid(0, d / 2 - .1, 0, w, .3, H); [P.solid(s * (w / 2 - .1), 0, 0, .3, d, H) for s in (-1, 1)]; P.olho((0, -4., 1.8), (0, 3., 1.8), (5., 0, 1.8), (-5., 4., 1.8), (0, 0, 5.5))
    if L < 2:
        wi, di = w - .6, d - .6; LAD = (Mat('9a3f2a', .45), Mat('e6d7b4', .45), Mat('2f4f6a', .45)); interior(b, P, wi, di, z + .012, H - z - .4, L, LAD, CAL, Mat('7d5236', .8), [(0, w - .3 - h[2], w - .3 - h[0], 3.3) for h in ho[1:4]], 0)
        IN = [Face(b, (wi / 2, di / 2, z), (0, -1, 0), L), Face(b, (-wi / 2, di / 2, z), (1, 0, 0), L), Face(b, (-wi / 2, -di / 2, z), (0, 1, 0), L)]; [(Q.rect(0, .02, l, 1.35, AZ(2), .035), Q.box(0, 1.33, l, 1.45, 0, .06, LIOZ)) for Q, l in zip(IN, (di, wi, di))]; [(IN[1].box(1.2 + k * 3.5 - .08, 2.02, 1.2 + k * 3.5 + 2.28, 4.38, 0, .05, MAD), IN[1].rect(1.2 + k * 3.5, 2.1, 1.2 + k * 3.5 + 2.2, 4.3, AZ(k), .055)) for k in range(4)]
        for (x, y, a, k) in ((-3.6, .6, .5, 0), (2.9, -.4, -.7, 1), (.2, 3.4, .0, 2)): b.box((x, y, z + .11), (2.7, 3.7, .22), MAD2, .03, 1); P.solid(x, y, 0, 2.7, 3.7, z + 1.7); boi(b, (x, y, z + .22), a, L, k)
        for i, (x, y) in enumerate(((-6.6, -1.6), (-6.6, .4), (-6.6, 2.4), (-6.6, 4.4), (6.6, 1.4), (6.6, 3.4), (6.6, 5.2))): traje(b, x, y, z, -math.pi / 2 if x > 0 else math.pi / 2, i, L, i % 3 != 1); P.solid(x, y, 0, .7, .7, z + 2.)
        # drums on the back wall: the great frame drums and the three of the crioula
        for i in range(4): c = IN[1].p(2.3 + i * 3.6, 5.6, .16); b.revolve([(0, -.05), (.50, -.05), (.52, 0), (.52, .10), (0, .10)], Mat(('d9433a', '2f7fc4', 'f0b429', '3f9b57')[i], .6), 24 if L == 0 else 10, 'y', tuple(c)); b.revolve([(0, -.06), (.49, -.06)], Mat('efe2c4', .7), 24 if L == 0 else 10, 'y', tuple(c))
        for i, (h_, r) in enumerate(((1.25, .22), (.95, .18), (.72, .15))): b.revolve([(0, 0), (r * .72, 0), (r, h_ * .7), (r, h_), (0, h_)], Mat('8a5a34', .6), 14 if L == 0 else 7, 'z', (3.9 + i * .62, 5.7, z)); b.revolve([(0, h_ + .01), (r * .96, h_ + .01)], Mat('efe2c4', .7), 14 if L == 0 else 7, 'z', (3.9 + i * .62, 5.7, z)); P.solid(3.9 + i * .62, 5.7, 0, r * 2, r * 2, h_ + z)
        [b.tube([(-wi / 2 + .1, y, 6.3), (0, y, 5.8), (wi / 2 - .1, y, 6.3)], .012, WHITE, 3) for y in (-4., 0, 4.)]; [b.add([(x - .13, y, 6.3 - .5 * (1 - (x / (wi / 2)) ** 2)), (x + .13, y, 6.3 - .5 * (1 - (x / (wi / 2)) ** 2)), (x, y, 6.02 - .5 * (1 - (x / (wi / 2)) ** 2))], [(0, 1, 2), (2, 1, 0)], Mat(('d9433a', '2f7fc4', 'f0b429', '3f9b57', 'e87fa0')[i % 5], .8)) for y in (-4., 0, 4.) for i, x in enumerate(np.linspace(-wi / 2 + .5, wi / 2 - .5, 34 if L == 0 else 12))]
    [P.light(q, 'ffdca8', 12) for q in ((-3.5, -2., 4.4), (4., 2., 4.4), (0, 4., 4.4))]; P.light(F.p(w / 2, 3.2, 1.4), 'ffd9a0', 9); P.x['entra'] = 1; P.h = H + 3.4; return P


def mercado_t(L):
    """Market of the corn lofts: a square block of arches round an open court, stalls under the roof with dried shrimp, manioc flour, purple cane spirit and baskets of palm fibre."""
    W, H, z, R0, N = 36., 5.4, .14, 7.6, 16; P = Prefab(W + .4, W + .4, 0, seed=7); b, rg = P.b, P.rg; Fs = faces(b, W, W); b.box((0, 0, z / 2 - .3), (W + .4, W + .4, z + .6), LIOZD); P.solid(0, 0, -.6, W + .4, W + .4, .6 + z); n = 7; u = W / n
    for k, F in enumerate(Fs):
        ab = (1, 3, 5) if k in (0, 2) else (3,); ho = [(u * (i + .5) - 1.35, .02 if i in ab else 1.1, u * (i + .5) + 1.35, 4.05, 1.35) for i in range(n)]; F.wall(0, 0, W, H, ho, AZ(3) if k == 0 else Mat('ecdcb4', .9), L, .5, rm=LIOZ); X = [0]
        for i, h in enumerate(ho):
            moldura(F, h, LIOZ, .26, .09, L, False) if L < 2 else None
            if i in ab: X += [h[0], h[2]]; F.rect(*h[:4], DARK, .01) if L == 2 else None
            else: F.glaze(*h[:4], rg, L, .3, 3, 2, TINTA, .08, h[4])
        X.append(W); [P.solid(*(lambda c: (c[0], c[1]))(F.p((a + c) / 2, 0, -.25)), 0, *((c - a, .5) if k in (0, 2) else (.5, c - a)), H + 1.2) for a, c in zip(X[::2], X[1::2])]; [P.solid(*(lambda c: (c[0], c[1]))(F.p((h[0] + h[2]) / 2, 0, -.25)), 4.0, *((2.7, .5) if k in (0, 2) else (.5, 2.7)), H - 2.8) for i, h in enumerate(ho) if i in ab]
        (F.mould(0, W, H - .4, CORN, LIOZ, False), [F.box(x - .2, 0, x + .2, H - .3, 0, .1, LIOZ) for x in np.linspace(.2, W - .2, n + 1)]) if L < 2 else None; rodape(F, .55, LIOZD, .05, [(ho[i][0] - .26, ho[i][2] + .26) for i in ab]); F.box(0, H, W, H + .2, -.3, .04, LIOZ); m = 6.4 if k in (0, 2) else 0
        for a, c in (((0, (W - m) / 2), ((W + m) / 2, W)) if m else ((0, W),)): F.box(a, H + .18, c, H + .95, -.24, .0, Mat('ecdcb4', .9), costas=True); F.box(a, H + .93, c, H + 1.06, -.3, .07, LIOZ, costas=True) if L < 2 else None
        if m: F.box((W - m) / 2, H + .18, (W + m) / 2, H + 1.5, -.24, .02, Mat('ecdcb4', .9), costas=True); frontao(F, W / 2, H + 1.5, m + .3, 1.7, LIOZ, L)
        if L < 2: [pinha(b, F.p(x, H + 1.0, -.12), .85, LIOZ, L) for x in (.3, W - .3)]
    F = Fs[0]; F.box(W / 2 - 3.6, 4.42, W / 2 + 3.6, 5.0, 0, .11, TINTA); P.sign(F, W / 2 - 3.5, 4.46, W / 2 + 3.5, 4.96, .13, 'nome')
    # arcade round the court, and the roof that slopes down to it
    A = [math.pi / N + i * TAU / N for i in range(N)]; ns = 8 if L == 0 else 4
    for i, a in enumerate(A):
        x, y = R0 * math.cos(a), R0 * math.sin(a); b.revolve([(.34, 0), (.34, .22), (.24, .28), (.22, 2.4), (.30, 2.5), (.33, 2.72), (0, 2.72)], LIOZ, 14 if L == 0 else 6, 'z', (x, y, z)); P.solid(x, y, 0, .6, .6, 4.2, 0.); c = A[(i + 1) % N]; q0, q1 = np.array((x, y)), np.array((R0 * math.cos(c), R0 * math.sin(c))); e = (q1 - q0) / np.linalg.norm(q1 - q0); l = np.linalg.norm(q1 - q0); Q = Face(b, (*q0, z + 2.72), (*e, 0), L); r = l / 2 - .26; hs = [(l / 2 - r * math.cos(t), .92 * r * math.sin(t)) for t in np.linspace(0, math.pi, ns + 1)]; T_ = 1.75
        for d_, fl in ((.2, 0), (-.2, 1)): [b.add([Q.p(p_[0], p_[1], d_), Q.p(q_[0], q_[1], d_), Q.p(q_[0], T_, d_), Q.p(p_[0], T_, d_)], [(3, 2, 1, 0) if fl else (0, 1, 2, 3)], CAL) for p_, q_ in zip(hs, hs[1:])]; [b.add([Q.p(p_, 0, d_), Q.p(q_, 0, d_), Q.p(q_, T_, d_), Q.p(p_, T_, d_)], [(3, 2, 1, 0) if fl else (0, 1, 2, 3)], CAL) for p_, q_ in ((0, .26), (l - .26, l))]
        [b.add([Q.p(p_[0], p_[1], .2), Q.p(p_[0], p_[1], -.2), Q.p(q_[0], q_[1], -.2), Q.p(q_[0], q_[1], .2)], [(0, 1, 2, 3)], LIOZ) for p_, q_ in zip(hs, hs[1:])]
    zi, ze = z + 4.45, H - .1; quad = lambda a: (lambda c, s: (c, s))(*(np.array((math.cos(a), math.sin(a))) * (W / 2 - .3) / max(abs(math.cos(a)), abs(math.sin(a))))); M_ = 48 if L == 0 else 16; G = [k * TAU / M_ for k in range(M_)]
    for a, c in zip(G, G[1:] + [TAU]): i0, i1 = [(R0 - .7) * np.array((math.cos(t), math.sin(t))) for t in (a, c)]; e0, e1 = np.array(quad(a)), np.array(quad(c)); b.add([(*i0, zi), (*i1, zi), (*e1, ze + 1.1), (*e0, ze + 1.1)], [(3, 2, 1, 0)], TILE); b.add([(*i0, zi - .12), (*i1, zi - .12), (*e1, ze + .95), (*e0, ze + .95)], [(0, 1, 2, 3)], MAD2) if L < 2 else None; b.add([(*i0, zi), (*i1, zi), (*i1, zi - .14), (*i0, zi - .14)], [(0, 1, 2, 3)], TILED)
    [b.tube([(*((R0 - .6) * np.array((math.cos(t), math.sin(t)))), zi - .2), (*(np.array(quad(t)) * .99), ze + .85)], .07, MAD, 5) for t in np.arange(32) * TAU / 32] if L == 0 else None; cz = [(W / 2 * sx, W / 2 * sy, H + 1.0) for sx in (-1, 1) for sy in (-1, 1)]
    P.olho((0, 0, 1.8), (13., 0, 1.8), (-13., 0, 1.8), (0, 13., 1.8), (0, -13., 1.8), (13., 13., 1.8), (-13., -13., 1.8), (13, -13, 1.8), (-13, 13, 1.8))
    if L < 2:
        nq = 26 if L == 0 else 8; pis = (Mat('b8a88a', .85), Mat('a99a7e', .85), Mat('c4b596', .85)); e = (W - .8) / nq
        for i in range(nq):
            for j in range(nq): x0, y0 = -W / 2 + .4 + i * e, -W / 2 + .4 + j * e; b.add([(x0, y0, z + .012), (x0 + e, y0, z + .012), (x0 + e, y0 + e, z + .012), (x0, y0 + e, z + .012)], [(0, 1, 2, 3)], pis[(i * 5 + j * 3 + i * j) % 3])
        for k, Q in enumerate((Face(b, (W / 2 - .5, -W / 2 + .5, z), (-1, 0, 0), L), Face(b, (W / 2 - .5, W / 2 - .5, z), (0, -1, 0), L), Face(b, (-W / 2 + .5, W / 2 - .5, z), (1, 0, 0), L), Face(b, (-W / 2 + .5, -W / 2 + .5, z), (0, 1, 0), L))): ab = (1, 3, 5) if k in (0, 2) else (3,); ho = [(u * (i + .5) - 1.35 - .5, .0, u * (i + .5) + 1.35 - .5, 3.9, 1.35) for i in ab]; Q.wall(0, 0, W - 1., H + .5, ho, CAL, L, .02); [Q.rect(a, .02, c, 1.3, AZ(1), .03) for a, c in zip([0] + [h[2] for h in ho], [h[0] for h in ho] + [W - 1.])]
        # well of the court, benches, stalls
        b.revolve([(1.1, 0), (1.1, .85), (.85, .85), (.85, .1), (0, .1)], LIOZ, 24 if L == 0 else 10, 'z', (0, 0, z)); P.solid(0, 0, 0, 1.9, 1.9, z + .9); [b.tube([(s * 1., 0, z + .85), (s * 1., 0, z + 2.6), (0, 0, z + 3.1)], .035, IRON, 6) for s in (-1, 1)]; b.tube([(0, 0, z + 3.1), (0, 0, z + 1.6)], .012, Mat('b9a883', .9), 4); b.revolve([(.0, 0), (.13, 0), (.17, .3), (.15, .3), (.12, .03)], MAD2, 12, 'z', (0, 0, z + 1.3))
        for i in range(4): a = i * math.pi / 2 + math.pi / 4; [tuft_(b, P, 5. * math.cos(a), 5. * math.sin(a), z, L)]
        S = [(-12.6, -11.2, .0), (12.6, -11.2, .0), (-12.6, 11.2, math.pi), (12.6, 11.2, math.pi), (-14.6, 3.8, math.pi / 2), (14.6, 3.8, -math.pi / 2), (-14.6, -4.2, math.pi / 2), (14.6, -4.2, -math.pi / 2)]
        for i, (x, y, a) in enumerate(S): balcao(b, P, x, y, z, a, i, L)
    [P.light((r * math.cos(a), r * math.sin(a), 3.6), 'ffd9a0', 11) for r, a in ((12.6, .4), (12.6, 2.), (12.6, 3.5), (12.6, 5.2))]; P.light(F.p(W / 2, 3.4, 1.6), 'ffd9a0', 10); P.x['entra'] = 1; P.h = H + 4.; return P


def tuft_(b, P, x, y, z, L):
    """Palm in a clay pot."""
    b.revolve([(0, 0), (.24, 0), (.36, .5), (.30, .56), (0, .52)], Mat('a5552f', .85), 14 if L == 0 else 7, 'z', (x, y, z)); P.solid(x, y, 0, .6, .6, z + .7); V = Mat('4f7a34', .7)
    for i in range(9 if L == 0 else 4): a = i * 2.4; q = [(x + r * math.cos(a), y + r * math.sin(a), z + .55 + 1.25 * math.sin(math.pi * min(1, r * .95) * .62) - .25 * r * r) for r in (0, .3, .65, 1.)]; b.tube(q, .012, V, 3); c, s = -math.sin(a), math.cos(a); b.add([(q[0][0], q[0][1], q[0][2]), (q[1][0] + c * .10, q[1][1] + s * .10, q[1][2] - .05), (q[2][0] + c * .13, q[2][1] + s * .13, q[2][2] - .08), q[3], (q[2][0] - c * .13, q[2][1] - s * .13, q[2][2] - .08), (q[1][0] - c * .10, q[1][1] - s * .10, q[1][2] - .05), q[1], q[2]], [(0, 1, 6), (1, 2, 7, 6), (2, 3, 7), (3, 4, 7), (4, 5, 6, 7), (5, 0, 6), (6, 1, 0), (6, 7, 2, 1), (7, 3, 2), (7, 4, 3), (7, 6, 5, 4), (6, 0, 5)], V)


def cesta(b, x, y, z, r, h, m, L, alca=True):
    """Basket woven from buriti fibre."""
    n = 14 if L == 0 else 7; b.revolve([(0, .01), (r * .8, 0), (r, h * .5), (r * .92, h), (r * .84, h), (r * .86, h * .5), (0, h * .45)], m, n, 'z', (x, y, z)); [b.revolve([(r * f + .006, h * a), (r * f + .006, h * a + .025)], Mat('8a3a2a', .9), n, 'z', (x, y, z)) for f, a in ((.95, .3), (.98, .62))] if L == 0 else None
    if alca and L == 0: b.tube([(x - r * .8, y, z + h), (x - r * .5, y, z + h + r * 1.1), (x + r * .5, y, z + h + r * 1.1), (x + r * .8, y, z + h)], .012, m, 5)


def balcao(b, P, x, y, z, a, k, L):
    """A stall of the market, with what the coast of Maranhão lives on."""
    q = Builder(); T = Matrix.Translation(Vector((x, y, z))) @ Matrix.Rotation(a, 4, 'Z'); rg = R(40 + k); C = Mat(('2f6fb5', 'c9622f', '3f8f5a', '8a2f5a')[k % 4], .7); FIB = Mat('c9a566', .9); w = 5.2
    q.box((0, 0, .46), (w, 1., .92), MAD2, .02, 1); q.box((0, -.02, .96), (w + .2, 1.2, .08), PAUC, .02, 1); q.box((0, 1.9, 1.3), (w, .4, 2.6), MAD, .02, 1); [q.box((s * (w / 2 - .06), -.5, 1.6), (.1, .1, 3.2), MAD) for s in (-1, 1)]; q.box((0, -.55, 2.95), (w, .08, .55), C, .02, 1); [q.add([(-w / 2 + w * i / 8, -.6, 2.68), (-w / 2 + w * (i + 1) / 8, -.6, 2.68), (-w / 2 + w * (i + .5) / 8, -.6, 2.46)], [(0, 1, 2), (2, 1, 0)], (C, WHITE)[i % 2]) for i in range(8)]
    ca, sa = math.cos(a), math.sin(a); vira = abs(sa) > .5; P.solid(x, y, 0, *((1.2, w + .2) if vira else (w + .2, 1.2)), z + 1.05); P.solid(x - 1.9 * sa, y + 1.9 * ca, 0, *((.4, w) if vira else (w, .4)), z + 2.6)
    if k % 4 == 0: # shrimp and flour, in heaps
        for i in range(5): m = Mat(('d9743a', 'e3b04a', 'f0e6c8', 'c9502f', 'd9a04a')[i], .9); X = -2.1 + i * 1.05; q.revolve([(.0, .0), (.40, .0), (.43, .22), (.38, .22), (.36, .05)], FIB, 14 if L == 0 else 7, 'z', (X, 0, 1.0)); q.revolve([(.38, .18), (.26, .30), (.10, .40), (0, .42)], m, 14 if L == 0 else 7, 'z', (X, 0, 1.0)); [q.tube([(X + r * math.cos(t), r * math.sin(t), 1.44 - r * .55), (X + r * math.cos(t) + .05, r * math.sin(t) + .02, 1.47 - r * .55), (X + r * math.cos(t) + .08, r * math.sin(t) - .02, 1.45 - r * .55)], [.012, .014, .005], Mat(('e8854a', 'c9552a')[j % 2], .7), 4) for j, (r, t) in enumerate((rg.uniform(.02, .33), rg.uniform(0, TAU)) for _ in range(26))] if L == 0 and i in (0, 3) else None
    elif k % 4 == 1: # bottles: the purple spirit, pepper, honey
        [Fe.bottle(q, -2.3 + .23 * i, .2 * (j - .5), 1.0, Mat(('7a2f9a', '8a3fb0', 'c98a1e', 'b8321f')[(i // 5 + j) % 4], .12), L, .30, .042) for j in range(2) for i in range(21 if L == 0 else 7)]; [Fe.bottle(q, -2.3 + .23 * i, 1.72, .75 + .55 * j, Mat(('7a2f9a', 'c98a1e', '3f7a3a')[(i // 7 + j) % 3], .12), L, .28, .04) for j in range(3) for i in range(21 if L == 0 else 0)]
    elif k % 4 == 2: # baskets, hats and bags of palm fibre
        [cesta(q, -2.1 + i * .85, .0, 1.0, .26 + .05 * (i % 2), .32, Mat(('c9a566', 'b5894a', 'd9bb84')[i % 3], .9), L) for i in range(6)]; [cesta(q, -2.2 + i * .75, -.62, 2.0 - .06 * (i % 2), .20, .30, Mat(('d9bb84', 'c9a566', '9a5f3a')[i % 3], .9), L) for i in range(7)]
    else: # fruit: bacuri, cupuaçu, juçara, buriti
        for i in range(5):
            cr = ('d9a53a', '7a4a2a', '3a1f3a', 'a5442a', '6f8f3a')[i]; X = -2.1 + i * 1.05; q.box((X, 0, 1.12), (.92, .86, .24), PAUC, .01, 1); [q.sphere((X - .33 + .22 * (j % 4) + rg.uniform(-.02, .02), -.3 + .2 * (j // 4 % 4), 1.28 + .10 * (j // 16)), rg.uniform(.075, .10) if i != 2 else .05, Mat(cr, .5), 5, 8) for j in range(16 if L == 0 else 5)]
    b.merge(q, T)


def carranca(F, x, z, L):
    """Stone face with bulging cheeks that spits water."""
    c = F.p(x, z, .10); b = F.b; n = np.asarray(F.n); u = np.asarray(F.u); S = lambda dx, dz, d, r, m: b.sphere(tuple(c + u * dx + n * d + (0, 0, dz)), r, m, 9 if L == 0 else 5, 14 if L == 0 else 7)
    S(0, 0, .0, (.26, .26, .32), LIOZD); [S(s * .13, -.08, .14, .10, LIOZD) for s in (-1, 1)]; S(0, .01, .24, (.05, .07, .08), LIOZD); [S(s * .10, .10, .20, .038, LIOZ) for s in (-1, 1)]; [b.tube([tuple(c + u * s * .02 + n * .22 + (0, 0, .18)), tuple(c + u * s * .19 + n * .18 + (0, 0, .15))], .03, LIOZD, 5) for s in (-1, 1)]; [S(math.cos(a) * .27, .06 + math.sin(a) * .27, -.02, .075, LIOZD) for a in np.linspace(-.2, math.pi + .2, 9)] if L == 0 else None
    b.tube([tuple(c + n * .22 + (0, 0, -.12)), tuple(c + n * .34 + (0, 0, -.13))], .045, Mat('6b5a3a', .5, .6), 8); b.tube([tuple(c + n * .34 + (0, 0, -.13)), tuple(c + n * .55 + (0, 0, -.32)), tuple(c + n * .68 + (0, 0, -.80)), tuple(c + n * .74 + (0, 0, -z + .32))], [.022, .026, .032, .05], Mat('cfe6ee', .08), 6)


def fonte_r(L):
    """Fountain of the stream: a blue wall with five stone faces that pour water into a channel, in a paved court with grilles that lead, people say, to a serpent."""
    w, d, H = 17., 11., 4.2; P = Prefab(w, d, H + 2.4, seed=3); b, rg = P.b, P.rg; F = Face(b, (-w / 2, d / 2 - .8, 0), (1, 0, 0), L); G = [(x - .55, .35, x + .55, 1.75, .4) for x in (2.6, w / 2, w - 2.6)]; F.box(0, 0, w, H, -.7, 0, WALL, costas=True); P.solid(0, d / 2 - .45, 0, w, .7, H + .5)
    [F.box(x - .3, 0, x + .3, H, 0, .16, LIOZ) for x in (.3, 4.4, w - 4.4, w - .3)]; F.mould(0, w, H - .35, CORN, LIOZ, False); F.box(-.1, H, w + .1, H + .22, -.8, .22, LIOZ, costas=True); frontao(F, w / 2, H + .2, 6.2, 1.5, LIOZ, L, True); [pinha(b, F.p(x, H + .2, -.1), 1.1, LIOZ, L) for x in (.5, 4.4, w - 4.4, w - .5)]
    for g in G: F.rect(*g[:4], DARK, .012); F.box(g[0] - .16, g[1] - .1, g[2] + .16, g[1], 0, .12, LIOZ); [F.box(a, g[1], a + .16, g[3], 0, .1, LIOZ) for a in (g[0] - .16, g[2])]; F.box(g[0] - .2, g[3], g[2] + .2, g[3] + .2, 0, .14, LIOZ); [b.tube([F.p(x, g[1], .06), F.p(x, g[3], .06)], .018, IRON, 4) for x in np.linspace(g[0] + .1, g[2] - .1, 6)] if L < 2 else None
    [carranca(F, x, 1.62, L) for x in (4.95, 6.6, w / 2 + 1.05 if 0 else 7.35, w - 6.6, w - 4.95)] if L < 2 else None
    # channel and court of worn stone
    b.box((0, d / 2 - 1.75, .15), (w - 1., .16, .42), LIOZ, .03, 1); b.box((0, d / 2 - 1.25, .20), (w - 1.1, .9, .02), Mat('5f97a8', .06)); [b.box((s * (w / 2 - .55), d / 2 - 1.3, .15), (.16, 1.0, .42), LIOZ) for s in (-1, 1)]; P.solid(0, d / 2 - 1.75, 0, w - 1., .2, .42); n = 12 if L == 0 else 5; mt = [Mat(c, .9) for c in ('9c9080', 'a89c8a', '8f8474', 'b0a591')]
    for i in range(n * 2):
        for j in range(n): x0, y0, e, f = -w / 2 + w * i / (n * 2), -d / 2 + (d - 1.9) * j / n, w / (n * 2), (d - 1.9) / n; h = .03 + .02 * rg.uniform(); g = .02 if L == 0 else 0; b.add([(x0 + g, y0 + g, h), (x0 + e - g, y0 + g, h), (x0 + e - g, y0 + f - g, h), (x0 + g, y0 + f - g, h)], [(0, 1, 2, 3)], mt[int(rg.integers(4))])
    b.box((0, -.9, -.02), (w, d - 1.9, .06), Mat('6f6658', .95)); [b.box((s * (w / 2 - .15), -.4, .75), (.36, d - 1.6, 1.5), WALL, .02, 1) for s in (-1, 1)]; [b.box((s * (w / 2 - .15), -.4, 1.56), (.5, d - 1.5, .14), LIOZ, .02, 1) for s in (-1, 1)]; [P.solid(s * (w / 2 - .15), -.4, 0, .4, d - 1.6, 1.6) for s in (-1, 1)]; P.light((0, 2.6, 3.4), 'ffe2b0', 11); return P


CANT = Mat('9d8f78', .92, 0, 'cantaria')


def ruina_a(L):
    """Ruin of a church that was never finished: the front with its three doors against the sky, one wall with the arches of its windows, stumps of the other, grass where the pews would stand."""
    w, d = 17., 30.; P = Prefab(w + 1., d + 1., 15.5, seed=4); b, rg = P.b, P.rg; F = Face(b, (-w / 2, -d / 2, 0), (1, 0, 0), L); T_ = .95; ho = [(2.2, .02, 4.3, 4.4, 1.05), (w / 2 - 1.35, .02, w / 2 + 1.35, 5.6, 1.35), (w - 4.3, .02, w - 2.2, 4.4, 1.05)]; H2 = [(2.5, 6.6, 4., 9., .75), (w / 2 - .9, 7., w / 2 + .9, 9.8, .9), (w - 4., 6.6, w - 2.5, 9., .75)]
    F.wall(0, 0, w, 10.6, ho + H2, CANT, L, T_); I = Face(b, (w / 2, -d / 2 + T_, 0), (-1, 0, 0), L); I.wall(0, 0, w, 10.6, [(w - h[2], h[1], w - h[0], h[3], h[4]) for h in ho + H2], CANT, L, .02); [b.add([F.p(x, 0, 0), F.p(x, 0, -T_), F.p(x, 10.6, -T_), F.p(x, 10.6, 0)], [(0, 1, 2, 3) if x == 0 else (3, 2, 1, 0)], CANT) for x in (0, w)]
    [(moldura(F, h, LIOZD, .26, .12, L, False), F.mould(h[0] - .4, h[2] + .4, h[3] + .32, [(0, 0), (.16, .07), (.24, .18), (0, .26)], LIOZD)) for h in ho + H2] if L < 2 else None; [F.box(x - .42, 0, x + .42, 10.4, 0, .2, LIOZD) for x in (.42, 5.4, w - 5.4, w - .42)]; F.mould(0, w, 5.9, BAND, LIOZD, False) if L < 2 else None
    # the broken top: courses that stop at different heights
    top = lambda x: 10.6 + 3.4 * math.exp(-((x - w / 2) / 3.2) ** 2) + .7 * math.sin(x * 2.1) * .5; n = 24 if L == 0 else 12 if L == 1 else 6; e = w / n; [F.box(i * e, 10.55, (i + 1) * e, max(10.7, round(top((i + .5) * e) / .42) * .42 - .3 + rg.uniform(0, .4)), -T_, 0, CANT, costas=True) for i in range(n)]
    X = [0] + [q for h in ho for q in (h[0], h[2])] + [w]; [P.solid(-w / 2 + (a + c) / 2, -d / 2 + T_ / 2, 0, c - a, T_, 11.) for a, c in zip(X[::2], X[1::2])]; [P.solid(-w / 2 + (h[0] + h[2]) / 2, -d / 2 + T_ / 2, h[3], h[2] - h[0], T_, 11. - h[3]) for h in ho]
    # side wall with its windows, falling away towards the back; the other one is a row of stumps
    l = 25.; Q = Face(b, (-w / 2, -d / 2 + T_ + l, 0), (0, -1, 0), L); W_ = [(l - 3.6 - 5.2 * i - .8, 2.9, l - 3.6 - 5.2 * i + .8, 5.9, .8) for i in range(4)]; Q.wall(0, 0, l, 6.8, W_, CANT, L, .8); J = Face(b, (-w / 2 + .8, -d / 2 + T_, 0), (0, 1, 0), L); J.wall(0, 0, l, 6.8, [(l - h[2], h[1], l - h[0], h[3], h[4]) for h in W_], CANT, L, .02); m = 30 if L == 0 else 14 if L == 1 else 7; e = l / m
    for i in range(m): x = (i + .5) * e; h = 6.8 + max(.1, 3.4 * ((x / l) ** 1.6) + .5 * math.sin(x * 1.7) + rg.uniform(-.2, .3)); Q.box(i * e, 6.75, (i + 1) * e, h, -.8, 0, CANT, costas=True)
    P.solid(-w / 2 + .4, -d / 2 + T_ + l / 2, 0, .8, l, 8.); b.add([Q.p(0, 0, 0), Q.p(0, 6.8, 0), Q.p(0, 6.8, -.8), Q.p(0, 0, -.8)], [(0, 1, 2, 3)], CANT)
    for y, h, s in ((-9., 3.4, 3.2), (-3.4, 1.7, 2.6), (2.2, 2.6, 2.2), (7., .9, 3.)): k = max(1, int(s / .55)) if L == 0 else 2; [b.box((w / 2 - .4, y + s * ((i + .5) / k - .5), h * (.72 + .28 * math.sin(i * 1.9 + y)) / 2 - .1), (.8, s / k, h * (.72 + .28 * math.sin(i * 1.9 + y)) + .2), CANT, .0) for i in range(k)]; P.solid(w / 2 - .4, y, 0, .8, s, h)
    # arch of the choir, still up
    A = Face(b, (-3.4, 10.6, 0), (1, 0, 0), L); [A.box(x, 0, x + 1.0, 5.4, -1., 0, CANT, costas=True) for x in (0, 5.8)]; [P.solid(-3.4 + x + .5, 11.1, 0, 1., 1., 5.4) for x in (0, 5.8)]; k = 11 if L == 0 else 6; vs = [((3.4 - r * math.cos(t), 5.4 + r * math.sin(t)), ) for r in (2.4, 3.4) for t in np.linspace(0, math.pi, k + 1)]; V0, V1 = [v[0] for v in vs[:k + 1]], [v[0] for v in vs[k + 1:]]
    for i in range(k): [b.add([A.p(*V0[i], d_), A.p(*V0[i + 1], d_), A.p(*V1[i + 1], d_), A.p(*V1[i], d_)], [(3, 2, 1, 0) if d_ == 0 else (0, 1, 2, 3)], CANT) for d_ in (0, -1.)]; b.add([A.p(*V0[i], 0), A.p(*V0[i], -1.), A.p(*V0[i + 1], -1.), A.p(*V0[i + 1], 0)], [(3, 2, 1, 0)], CANT); b.add([A.p(*V1[i], 0), A.p(*V1[i], -1.), A.p(*V1[i + 1], -1.), A.p(*V1[i + 1], 0)], [(0, 1, 2, 3)], CANT)
    [b.box((rg.uniform(-6., 7.), rg.uniform(-11., 13.), .12), tuple(rg.uniform(.4, .9, 3) * (1, .8, .6)), CANT, .04, 1, giro(rg.uniform(-.2, .2), rg.uniform(-.2, .2), rg.uniform(0, 3))) for _ in range(16 if L == 0 else 6)] if L < 2 else None; P.light((0, -11., 1.2), 'ffd59a', 9); return P


def pelour(L):
    """The pillory of Alcântara, after the original on its lawn: a slab, a slender shaft of grey stone worn by the salt, a belt of rope, the block with the arms of the kingdom among scrolls, a crown like a bud, and four black posts round it."""
    P = Prefab(3.6, 3.6, 6.2); b = P.b; n = (20, 12, 7)[L]; PD = [Mat(c, .92) for c in ('97948a', '9f9c91', '8f8c82', 'a7a498')]; veio = np.random.default_rng(12).integers(0, 4, (40, 24)); b.box((0, 0, .11), (2.3, 2.3, .22), CANT, .03 if L == 0 else 0, 1); b.box((0, 0, .32), (1.1, 1.1, .22), CANT, .03 if L == 0 else 0, 1)
    prof = [(.30, .43), (.30, .62), (.24, .72), (.225, 1.6), (.215, 2.6), (.20, 3.55), (.205, 3.72), (.29, 3.80), (.29, 3.92), (.21, 4.0), (.24, 4.12), (.30, 4.24), (.31, 4.86), (.24, 4.96), (.19, 5.04), (.27, 5.16), (.29, 5.30), (.20, 5.50), (.12, 5.58), (.17, 5.70), (.15, 5.86), (.06, 6.02), (0, 6.06)]
    G = np.array([[(r * (1 + (.018 * math.sin(k * 2.1 + z * 5.3) if L == 0 else 0)) * math.cos(TAU * k / n), r * (1 + (.018 * math.sin(k * 1.7 + z * 4.1) if L == 0 else 0)) * math.sin(TAU * k / n), z) for k in range(n)] for r, z in prof]); b.grid(G, None, flip=True, closed_v=True, matfn=lambda i, k: PD[int(veio[i, k // 3]) if L == 0 else i % 2])
    if L < 2:
        for a in range(4): # shields among scrolls on the four sides
            c, q = math.cos(a * TAU / 4), math.sin(a * TAU / 4); f = lambda u, d, z: (c * (.30 + d) - q * u, q * (.30 + d) + c * u, z); V = [f(-.13, .02, 4.72), f(.13, .02, 4.72), f(.13, .02, 4.48), f(0, .02, 4.32), f(-.13, .02, 4.48)]; b.add(V + [f(-.13, -.06, 4.72), f(.13, -.06, 4.72), f(.13, -.06, 4.48), f(0, -.06, 4.32), f(-.13, -.06, 4.48)], [(4, 3, 2, 1, 0)] + [(i, (i + 1) % 5, 5 + (i + 1) % 5, 5 + i) for i in range(5)], PD[3]); L == 0 and [b.tube([f(e * .16, .02, 4.36), f(e * .24, .05, 4.54), f(e * .20, .06, 4.72), f(e * .13, .04, 4.80)], [.03, .045, .04, .02], PD[1], 6) for e in (-1, 1)]; b.sphere(f(0, -.02, 5.24), .07, PD[1], 5, 7) if L == 0 else None
        b.tube([(.235 * math.cos(t), .235 * math.sin(t), 3.0 + .012 * math.sin(t * 6)) for t in np.linspace(0, TAU, 17)], .028, PD[2], 5 if L == 0 else 3)
    for x, y in ((-1.5, -1.5), (1.5, -1.5), (1.5, 1.5), (-1.5, 1.5)): b.revolve([(.10, 0), (.085, .72), (.12, .78), (.10, .86), (0, .95)], Mat('23231f', .6, .3), 9 if L == 0 else 5, 'z', (x, y, 0)); P.solid(x, y, 0, .2, .2, .9)
    P.solid(0, 0, 0, 2.3, 2.3, .22); P.solid(0, 0, 0, .62, .62, 6.); return P


def farol_m(L):
    """Lighthouse of the fishermen: thirty-five metres of white tower with black bands, the keeper's house at its foot, a gallery with a view of dunes, river and sea."""
    P = Prefab(12., 12., 38., seed=2); b, rg = P.b, P.rg; n = 40 if L == 0 else 20 if L == 1 else 10; Fs = faces(b, 11., 9., 0, 0, 0); az = Mat('2f5f9a', .7)
    for k, F in enumerate(Fs): l = F.L; ho = [(l / 2 - .6, .02, l / 2 + .6, 2.4, .2), (1.4, 1., 2.6, 2.3, 0), (l - 2.6, 1., l - 1.4, 2.3, 0)] if k == 0 else [(l * (i + .5) / 3 - .55, 1., l * (i + .5) / 3 + .55, 2.3, 0) for i in range(3)]; F.wall(0, 0, l, 3.7, ho, CAL, L, .16); [F.door(*h[:4], az, L, .14, 3, h[4], 2) if h[1] < .5 else F.glaze(*h[:4], rg, L, .12, 2, 2, az, .06, 0) for h in ho]; F.box(0, 0, l, .75, 0, .05, az); F.mould(0, l, 3.4, BAND, WHITE, False) if L < 2 else None
    hip_roof(b, 11., 9., 3.7, 1.5, TILE, 0, 0, .5, L); P.solid(0, 0, 0, 11., 9., 4.4); r = lambda z: 2.75 - .95 * (z / 31.) ** .9; Z = np.linspace(3., 31., 15 if L == 0 else 8); pr = [(r(z), z) for z in Z]; faixa = lambda z: PRETO if 11.8 < z < 16.2 or 22.6 < z < 26.6 else CAL
    for (r0, z0), (r1, z1) in zip(pr, pr[1:]): b.revolve([(r0, z0), (r1, z1)], faixa((z0 + z1) / 2), n, 'z')
    if L < 2: [Face(b, (r(z) * math.cos(a) - .28 * -math.sin(a) + .02 * math.cos(a), r(z) * math.sin(a) - .28 * math.cos(a) + .02 * math.sin(a), z), (-math.sin(a), math.cos(a), 0), L).glaze(0, 0, .56, 1.1, rg, L, -.02, 1, 2, WHITE, .06, .2) for z, a in ((8., -1.57), (13.5, 1.4), (19., -1.2), (25., .6))]
    P.solid(0, 0, 0, 3.8, 3.8, 31.); g = 3.3; b.revolve([(1.8, 30.2), (2.4, 30.8), (g, 31.0), (g, 31.22), (1.3, 31.22)], CAL, n, 'z'); m = 20 if L == 0 else 10; A = np.arange(m) * TAU / m; [b.revolve([(g - .1, z), (g - .06, z + .03), (g - .1, z + .06), (g - .14, z + .03), (g - .1, z)], IRON, n, 'z') for z in ((31.72, 32.25) if L < 2 else (32.25,))]; [b.tube([((g - .1) * math.cos(a), (g - .1) * math.sin(a), 31.2), ((g - .1) * math.cos(a), (g - .1) * math.sin(a), 32.28)], .028, IRON, 4) for a in A] if L < 2 else None
    # the gallery can be walked on: a ring of slabs, and the rail that keeps people on it
    for i in range(12): a = i * TAU / 12; P.solid(2.35 * math.cos(a), 2.35 * math.sin(a), 30.8, 2.0, 1.8, .42, -a if 0 else a); P.solid((g - .05) * math.cos(a), (g - .05) * math.sin(a), 31.2, .12, 1.85, 1.1, a)
    P.solid(0, 0, 31.2, 2.1, 2.1, 5.4); b.revolve([(1.28, 31.2), (1.28, 32.2), (1.36, 32.24), (1.36, 32.34), (1.2, 32.34)], CAL, n, 'z'); GLF = Mat('bfe0e6', .08, 0, 'glass'); b.revolve([(1.16, 32.34), (1.16, 34.6)], Mat('dfeef0', .06), n, 'z') if L == 2 else [Face(b, (1.18 * math.cos(a), 1.18 * math.sin(a), 32.34), ((math.cos(a + TAU / 10) - math.cos(a)) / (2 * math.sin(TAU / 20)), (math.sin(a + TAU / 10) - math.sin(a)) / (2 * math.sin(TAU / 20)), 0), L).glaze(.0, 0, 1.18 * 2 * math.sin(TAU / 20), 2.26, rg, L, .02, 1, 2, WHITE, .05, 0) for a in np.arange(10) * TAU / 10]
    b.revolve([(1.42, 34.6), (1.42, 34.78), (1.2, 35.2), (.7, 35.75), (.2, 36.0), (.2, 36.3), (.32, 36.45), (.2, 36.62), (.04, 36.7), (.03, 37.9), (0, 37.9)], Mat('b8321f', .5, .2), n, 'z'); b.revolve([(0, 32.4), (.45, 32.5), (.55, 33.3), (.45, 34.1), (0, 34.2)], Mat('fff2c8', .1, 0, 'lamp'), 14 if L == 0 else 7, 'z'); P.light((0, 0, 33.4), 'fff0c0', 26); P.light((0, -5.6, 2.9), 'ffe2b0', 8); P.sign(Fs[0], 3.7, 2.62, 7.3, 3.12, .06, 'nome'); P.x['farol'] = 33.4; return P


def eolica_t(L):
    """Tower and engine house of a wind turbine: the rotor is a model of its own. Hub at (0, -3.6, 82)."""
    P = Prefab(7., 7., 84.); b = P.b; n = 36 if L == 0 else 18 if L == 1 else 8; W = Mat('eef0f0', .45); b.revolve([(3.4, -.6), (3.4, .35), (3.2, .45), (0, .45)], CONC, n, 'z'); Z = (.45, 20., 40., 60., 79.8); r = lambda z: 2.05 - .85 * z / 80; [b.revolve([(r(a), a), (r(c), c)], W, n, 'z') for a, c in zip(Z, Z[1:])]; [b.revolve([(r(z) + .02, z - .07), (r(z) + .05, z), (r(z) + .02, z + .07)], Mat('c9cdcf', .5), n, 'z') for z in Z[1:-1]] if L < 2 else None; P.solid(0, 0, -.5, 6., 6., .95); P.solid(0, 0, 0, 3.4, 3.4, 80.)
    if L < 2: F = Face(b, (-.5, -2.03, .45), (1, 0, 0), L); F.box(-.12, .5, 1.12, 2.9, -.2, .05, Mat('c9cdcf', .5)); F.box(0, .6, 1., 2.8, 0, .08, Mat('5f7f94', .5)); stairs(b, (0, -3.7, 0), (0, -2.1, .95), 1.2, STEEL if 'STEEL' in globals() else METAL, 5, False); F.box(1.5, 1.2, 2.1, 1.75, -.25, .06, Mat('f0c030', .6))
    # nacelle: rounded box, tapered to the back
    m = 20 if L == 0 else 10; K = [(-3.0, 1.45, 1.55), (-2.4, 1.62, 1.72), (1.5, 1.72, 1.80), (4.6, 1.62, 1.62), (6.4, 1.25, 1.25), (6.9, .7, .75)]; Gd = np.array([[(w * math.copysign(abs(math.cos(t)) ** .45, math.cos(t)), y, 82. + h * math.copysign(abs(math.sin(t)) ** .45, math.sin(t))) for t in np.linspace(0, TAU, m + 1)] for y, w, h in K]); b.grid(Gd, W, flip=True); [b.add([tuple(p) for p in Gd[e][:-1]], [tuple(range(m)) if e else tuple(range(m))[::-1]], W) for e in (0, -1)]; b.revolve([(1.30, 79.6), (1.30, 80.4)], W, n, 'z')
    if L < 2: b.tube([(0, 5.6, 83.4), (0, 5.6, 84.9)], .05, METAL, 5); b.sphere((0, 5.0, 83.75), .16, Mat('ff3a2a', .3, 0, 'lamp'), 6, 8); b.box((0, 3.2, 83.7), (1.6, 1.8, .3), Mat('c9cdcf', .5), .05, 1)
    P.light((0, 5.0, 84.), 'ff4030', 20); return P


def eolica_h(L):
    """Rotor: spinner and three twisted blades of thirty-eight metres, turning round y; origin at the hub."""
    P = Prefab(77., 3., 77.); b = P.b; W = Mat('f2f3f2', .4); n = 24 if L == 0 else 12 if L == 1 else 7; b.revolve([(0, -1.9), (.55, -1.75), (1.05, -1.2), (1.35, -.4), (1.42, .5), (0, .5)], W, n, 'y'); ns = 12 if L == 0 else 7 if L == 1 else 4; k = 16 if L == 0 else 8 if L == 1 else 4
    for q in range(3):
        a = q * TAU / 3; ca, sa = math.cos(a), math.sin(a); G = []
        for t in np.linspace(0, 1, ns):
            R_ = 1.2 + 36.8 * t; c = np.interp(t, [0, .04, .16, .3, .6, 1], [1.7, 1.75, 3.1, 2.7, 1.55, .35]); e = np.interp(t, [0, .05, .2, .5, 1], [.98, .95, .34, .22, .15]); tw = np.interp(t, [0, .15, .4, 1], [.42, .32, .12, .02]); ln = []
            for s in np.linspace(0, TAU, k + 1): xs = .5 * math.cos(s); th = .5 * e * math.sin(s) * (1 if e > .9 else (1 - .72 * (xs + .5)) * 1.2); X, Y = (xs + (.0 if e > .9 else .18)) * c, th * c; xx, yy = X * math.cos(tw) - Y * math.sin(tw), X * math.sin(tw) + Y * math.cos(tw); yy -= 1.3 * t * t; ln.append((xx * ca + R_ * sa, yy, -xx * sa + R_ * ca))
            G.append(ln)
        b.grid(np.array(G), None, matfn=lambda i, j: Mat('c8321f', .5) if L < 2 and i == ns - 2 else W); b.add([tuple(v) for v in G[-1][:-1]], [tuple(range(k)), tuple(range(k))[::-1]], W)
    P.h = 77.; return P


# ------------------------------------------------------------------ the village on the sand
def palha(L, seed=1, w=7.8, d=6.2, barro=False, varanda=2.4, azul_=None):
    """House of fishermen: walls of plaited palm or of clay, a roof of straw that reaches out over the porch, a hammock, a water jar."""
    D = d + varanda; P = Prefab(w + 1.2, D + 1.2, 5.2, seed=seed); b, rg = P.b, P.rg; y = varanda / 2; m = 16 if L == 0 else 8; C = Mat(('c99f78', 'e3d3b4', 'b98a62')[seed % 3], .92) if barro else PALHA2; J = Mat(azul_ or ('2f7f9a', '3f8f5a', 'c9622f')[seed % 3], .7); b.box((0, 0, .06), (w + .5, D + .5, .12), Mat('b9a88a', .95), .03, 1); P.solid(0, 0, -.4, w + .5, D + .5, .52); Fs = faces(b, w, d, 0, y, .12)
    for k, F in enumerate(Fs):
        l = F.L; ho = [(l * .5 - .5, 0, l * .5 + .5, 2.05, 0), (.8, .95, 1.8, 1.85, 0), (l - 1.8, .95, l - .8, 1.85, 0)] if k == 0 else [(l / 2 - .5, .95, l / 2 + .5, 1.85, 0)]; F.wall(0, 0, l, 2.5, ho, C, L, .1)
        for q in ho: # wooden shutters, one leaf ajar
            F.rect(*q[:4], DARK, -.09); F.box(q[0], q[1], (q[0] + q[2]) / 2 - .01, q[3], -.06, -.02, J); F.box((q[0] + q[2]) / 2 + .01, q[1], q[2], q[3], -.06, -.02, J) if (k + seed) % 2 else F.box(q[2], q[1], q[2] + .5, q[3], 0, .04, J); [F.box(q[0] - .07, q[1] - (.07 if q[1] > .5 else 0), q[2] + .07, q[1], 0, .05, MAD) if q[1] > .5 else None, F.box(q[0] - .07, q[3], q[2] + .07, q[3] + .08, 0, .05, MAD), F.box(q[0] - .07, q[1], q[0], q[3], 0, .05, MAD), F.box(q[2], q[1], q[2] + .07, q[3], 0, .05, MAD)] if L < 2 else None
        if L == 0: # plaited panels between canes, or the timber that shows through the clay
            if not barro: [F.box(x, 0, x + .035, 2.5, 0, .025, (PAUC, PALHA3)[int(rg.integers(2))]) for x in np.arange(.1, l, .24) if not any(q[0] - .1 < x < q[2] + .08 for q in ho)]; [F.box(0, e, l, e + .05, .02, .05, PAUC) for e in (.45, 2.2)]
            else: [F.box(x, e, x + rg.uniform(.3, .9), e + .04, -.02, .012, PAU) for x, e in ((rg.uniform(.1, l - 1.), rg.uniform(.2, 2.3)) for _ in range(9)) if not any(q[0] - .9 < x < q[2] + .1 and q[1] - .1 < e < q[3] + .1 for q in ho)]
    P.solid(0, y, 0, w, d, 3.); colmo(b, anel_ret(w, D, 2.42, 4.9, m // 2, .45), 8, m, L, rg, True, .22); X = np.linspace(-w / 2 + .25, w / 2 - .25, 4)
    for x in X: b.tube([(x, -D / 2 + .2, .12), (x + rg.uniform(-.04, .04), -D / 2 + .2, 2.5)], .07, TORA, 6 if L == 0 else 4); P.solid(x, -D / 2 + .2, 0, .2, .2, 2.4)
    b.tube([(-w / 2, -D / 2 + .2, 2.45), (w / 2, -D / 2 + .2, 2.45)], .06, TORA, 5)
    if L < 2:
        rede_c(b, (X[0], -D / 2 + .25, 1.75), (X[1] + .4, y - d / 2 - .15, 1.75), Mat(('d9433a', '2f7fc4', 'f0b429')[seed % 3], .9), Mat('f0ead8', .9), L, .75, .42); q = w / 2 - .7; b.revolve([(0, 0), (.16, 0), (.25, .22), (.22, .42), (.10, .52), (.13, .58), (0, .58)], Mat('a5552f', .85), 12 if L == 0 else 7, 'z', (q, y - d / 2 - .35, .12)); b.box((X[2] + .5, y - d / 2 - .35, .5), (1.5, .32, .05), PAUC, .01, 1); [b.box((X[2] + .5 + s * .6, y - d / 2 - .35, .3), (.06, .28, .36), PAU) for s in (-1, 1)]
    P.light((0, -D / 2 + 1., 2.2), 'ffcf8a', 7); return P


def malha(b, P0, u, v, nu, nv, sag, m, r=.006):
    """Fishing net hung between points: threads that sag."""
    P0, u, v = (np.asarray(q, float) for q in (P0, u, v)); f = lambda s, t: tuple(P0 + u * s + v * t - np.array((0, 0, sag * 4 * s * (1 - s) * (.3 + .7 * t)))); [b.tube([f(i / nu, t) for t in np.linspace(0, 1, 5)], r, m, 3, caps=False) for i in range(nu + 1)]; [b.tube([f(s, j / nv) for s in np.linspace(0, 1, 9)], r, m, 3, caps=False) for j in range(nv + 1)]


def rancho_b(L):
    """Boat shed on the beach: straw on eight posts, a canoe upside down on its trestles, nets, oars, floats and a bench for the talk of the evening."""
    P = Prefab(9.2, 12.4, 5., seed=8); b, rg = P.b, P.rg; m = 18 if L == 0 else 8; colmo(b, anel_ret(8., 11., 2.7, 4.9, m // 2, .5), 8, m, L, rg, True, .22); K = [(s * 3.8, y) for s in (-1, 1) for y in (-5.2, -1.7, 1.7, 5.2)]
    for x, y in K: b.tube([(x, y, -.4), (x + rg.uniform(-.06, .06), y, 2.8)], .10, TORA, 7 if L == 0 else 4); P.solid(x, y, -.4, .26, .26, 3.1)
    [b.tube([(s * 3.8, -5.4, 2.75), (s * 3.8, 5.4, 2.75)], .07, TORA, 5) for s in (-1, 1)]; [b.tube([(-3.9, y, 2.72), (3.9, y, 2.72)], .07, TORA, 5) for y in (-5.2, -1.7, 1.7, 5.2)] if L < 2 else None
    n = 13 if L == 0 else 6; G = np.array([[(-1.6 + s * .52 * math.sin(math.pi * (.05 + .9 * t)) ** .6 * a, (t - .5) * 6.4, 1.32 - .56 * (1 - h) - .10 * abs(2 * t - 1) ** 3 * 0) for s, a, h in ((-1, 1, 0), (-1, .92, .55), (-1, .5, .95), (0, 0, 1), (1, .5, .95), (1, .92, .55), (1, 1, 0))] for t in np.linspace(0, 1, n)]); b.grid(G, None, matfn=lambda i, j: Mat(('2f6fb5', 'f0ead8', '2f6fb5')[0 if j in (0, 5) else 1], .7)); b.grid(G - (0, 0, .03), PAU, flip=True); [b.box((-1.6, y, .40), (1.1, .12, .75), PAU) for y in (-1.8, 1.8)]; P.solid(-1.6, 0, 0, 1.1, 6.2, 1.35)
    b.box((2.2, 3.4, .46), (1.9, .4, .06), PAUC, .01, 1); [b.box((2.2 + s * .75, 3.4, .22), (.08, .34, .44), PAU) for s in (-1, 1)]; P.solid(2.2, 3.4, 0, 1.9, .4, .5); [b.tube([(3.55, -4.4 + i * .22, .1), (3.7, -4.5 + i * .24, 2.6)], [.022, .026], PAUC, 5) for i in range(4)]; [b.box((3.56, -4.42 + i * .22, .34), (.04, .16, .56), PAUC, .01, 1) for i in range(4)] if L < 2 else None
    if L < 2: # nets, floats, a basket
        malha(b, (3.75, -1.6, 2.6), (0, 3.2, 0), (-.25, 0, -1.7), 22 if L == 0 else 7, 12 if L == 0 else 4, .5, Mat('d9d2bd', .9)); [b.sphere((3.62, -1.5 + i * .3, 1.02 - .4 * 4 * (i / 10) * (1 - i / 10)), (.05, .05, .05), Mat(('e8642c', 'f0ead8')[i % 2], .6), 5, 8) for i in range(11)]; [b.revolve([(.12, -.05), (.20, -.05), (.20, .05), (.12, .05), (.12, -.05)], Mat('e8642c', .6), 12 if L == 0 else 6, 'x', (-3.62, y, 1.6)) for y in (-3.4, 3.4)]; cesta(b, .9, 3.3, 0., .3, .36, Mat('c9a566', .9), L)
    P.light((0, 0, 2.4), 'ffcf8a', 8); return P


def vela_c(b, p0, p1, p2, p3, bojo, m1, m2, L, nu=8, nv=7):
    """Sail between four corners, full of wind, sewn from panels of two colours."""
    nu, nv = (nu, nv) if L == 0 else (4, 4) if L == 1 else (2, 2); q = [np.asarray(p, float) for p in (p0, p1, p2, p3)]; n = np.cross(q[1] - q[0], q[3] - q[0]); n /= np.linalg.norm(n); G = np.array([[(q[0] * (1 - s) * (1 - t) + q[1] * s * (1 - t) + q[2] * s * t + q[3] * (1 - s) * t) + n * bojo * math.sin(math.pi * s) * math.sin(math.pi * (.15 + .75 * t)) for s in np.linspace(0, 1, nu + 1)] for t in np.linspace(0, 1, nv + 1)]); f = lambda i, j: m1 if (i * 2 // nv) % 2 == 0 else m2; b.grid(G, None, matfn=f); b.grid(G - n * .012, None, flip=True, matfn=f)


def canoa_v(L, seed=1):
    """Coasting canoe of the bay: a high painted bow, a gaff sail and a jib in strong colours. Afloat; origin at the water line."""
    P = Prefab(3., 11.5, 9.6, seed=seed); b, rg = P.b, P.rg; V1 = PANO; V2 = Mat('ffffff', .9, 1., 'cloth'); H = casco_b(b, 4.7, 1.12, .72, .95, -.5, (Mat('ffffff', .6, 0, 'wall2'), WHITE, Mat('ffffff', .6, 0, 'wall'), Mat('5f3d28', .8)), L); b.grid(np.array([[g[0] + (.05, 0, -.30), g[8] - (.05, 0, .30)] for g in H]), PAUC, flip=True); P.solid(0, .4, -.5, 2., 7.6, .95); M = MAD2
    b.tube([(0, -1.5, .1), (0, -1.35, 8.1)], [.09, .045], M, 8 if L == 0 else 5); b.tube([(0, -1.35, .95), (.5, 4.5, 1.35)], .05, M, 6); b.tube([(0, -1.3, 5.2), (.7, 3.2, 8.7)], .045, M, 6); vela_c(b, (.02, -1.28, 1.05), (.5, 4.35, 1.45), (.70, 3.1, 8.55), (.03, -1.25, 5.25), .42, V1, V2, L); vela_c(b, (0, -4.9, 1.3), (.35, -1.7, 1.15), (.05, -1.42, 7.4), (0, -1.52, 7.55), .28, V2, V1, L)
    if L < 2: [b.tube([(0, -1.36, 7.9), q], .010, Mat('d9cdb0', .9), 3, caps=False) for q in ((0, -5.0, 1.4), (1.05, .2, .7), (-1.05, .2, .7))]; b.box((0, 4.6, .3), (.06, .5, 1.3), M, .01, 1); b.tube([(0, 4.4, .95), (.1, 3.3, 1.05)], .03, M, 5); [b.box((0, y, .52), (1.9 * (1 - abs(y) / 9), .3, .05), PAUC, .01, 1) for y in (-2.6, .4, 2.6)]; cesta(b, .3, 1.5, .42, .26, .3, Mat('c9a566', .9), L, False); b.revolve([(0, 0), (.24, 0), (.26, .34), (0, .34)], Mat('e8642c', .6), 10, 'z', (-.35, 1.6, .42))
    P.x['air'] = 1; return P


def varal_p(L):
    """Drying yard: fish opened on lines, shrimp on mats of straw, under the wind."""
    P = Prefab(7.4, 4.6, 2.2, seed=6); b, rg = P.b, P.rg; X = (-3.3, 0, 3.3)
    for y in (-1.6, -.4): [b.tube([(x, y, -.3), (x, y, 1.9)], .05, TORA, 5 if L == 0 else 3) for x in X]; [P.solid(x, y, -.3, .14, .14, 2.1) for x in X]; [b.tube([(a, y, z), ((a + c) / 2, y, z - .07), (c, y, z)], .010, Mat('d9cdb0', .9), 3, caps=False) for a, c in zip(X, X[1:]) for z in (1.75, 1.15)]
    if L < 2:
        for y in (-1.6, -.4):
            for z in (1.7, 1.1):
                for i in range(18 if L == 0 else 7): x = -3.05 + 6.1 * (i + .5) / (18 if L == 0 else 7); h = rg.uniform(.34, .48); c = Mat(('d9c3a0', 'c9ab84', 'e3d3b4')[i % 3], .75); b.add([(x - .09, y, z), (x + .09, y, z), (x + .12, y + .02, z - h * .5), (x + .03, y + .01, z - h * .86), (x + .09, y, z - h), (x - .09, y, z - h), (x - .03, y + .01, z - h * .86), (x - .12, y + .02, z - h * .5)], [(0, 1, 2, 7), (7, 2, 3, 6), (6, 3, 4, 5), (7, 2, 1, 0), (6, 3, 2, 7), (5, 4, 3, 6)], c)
    b.box((0, 1.25, .62), (6.4, 1.5, .05), PALHA2, .01, 1); [b.tube([(x, y, -.2), (x, y, .62)], .05, TORA, 5) for x in (-3., 0, 3.) for y in (.65, 1.85)]; P.solid(0, 1.25, 0, 6.4, 1.5, .68); n = 260 if L == 0 else 40; [b.tube([(x, y, .665), (x + .05 * math.cos(a), y + .05 * math.sin(a), .69), (x + .085 * math.cos(a + .6), y + .085 * math.sin(a + .6), .665)], [.014, .017, .006], Mat(('e8854a', 'd9642f', 'f0a066')[i % 3], .7), 4) for i, (x, y, a) in enumerate(zip(rg.uniform(-3.05, 3.05, n), rg.uniform(.6, 1.9, n), rg.uniform(0, TAU, n)))] if L < 2 else b.box((0, 1.25, .66), (6., 1.3, .02), Mat('e08a50', .8)); return P


def rede_p(L):
    """Nets hung on poles to dry, with their floats."""
    P = Prefab(8.4, 1., 2.6, seed=9); b, rg = P.b, P.rg; X = (-4., -1.4, 1.4, 4.); [b.tube([(x, 0, -.4), (x + rg.uniform(-.1, .1), 0, 2.4)], .055, TORA, 6 if L == 0 else 4) for x in X]; [P.solid(x, 0, -.4, .16, .16, 2.8) for x in X]
    for i, (a, c) in enumerate(zip(X, X[1:])): malha(b, (a, 0, 2.35), (c - a, 0, 0), (0, .25 * (-1) ** i, -1.9), [26, 9, 4][L], [18, 6, 3][L], .35, Mat(('e3dcc4', '9fc0b0', 'd9d2bd')[i], .9), [.0055, .010, .02][L])
    if L == 0: [b.sphere((x, .02, 2.32 - .35 * .3 * 4 * ((x + 4) / 2.7 % 1) * (1 - (x + 4) / 2.7 % 1)), (.05, .05, .05), Mat(('e8642c', 'f0ead8')[i % 2], .6), 5, 8) for i, x in enumerate(np.linspace(-3.8, 3.8, 24))]
    return P


def rest_l(L):
    """Restaurant of Dona Mundica: straw over the sand, a counter, a stove of clay, tables with cloths of lace, hammocks that dip into the lagoon breeze."""
    W, D, z = 18., 12., .28; P = Prefab(W + 1.4, D + 1.4, 7., seed=6); b, rg = P.b, P.rg; m = 24 if L == 0 else 10; colmo(b, anel_ret(W - .6, D - .6, 2.95, 6.9, m // 2, .8), 11, m, L, rg, True, .24); b.tube([(-(W - D) / 2 - .4, 0, 6.74), ((W - D) / 2 + .4, 0, 6.74)], .13, TORA, 6) if L < 2 else None; nb = 30 if L == 0 else 6; [b.box((-W / 2 + W * (i + .5) / nb, 0, z - .05), (W / nb - .02, D, .1), (PAUC, Mat('97805f', .9))[i % 2]) for i in range(nb)] if L < 2 else b.box((0, 0, z - .05), (W, D, .1), PAUC); P.solid(0, 0, -.5, W, D, .5 + z); b.box((0, 0, z / 2 - .3), (W - .1, D - .1, z + .4), PAU); [P.solid(0, s * (D / 2 + .25), -.5, W * .98, .5, .5 + z / 2) for s in (-1, 1)]; [b.box((0, s * (D / 2 + .25), z / 4 - .02), (W * .98, .5, z / 2), PAUC, .01, 1) for s in (-1, 1)]
    K = [(x, y) for x in (-8.2, -2.8, 2.8, 8.2) for y in (-5.2, 5.2)] + [(-8.2, 0), (8.2, 0)]
    for x, y in K: b.tube([(x, y, z), (x, y, 3.3)], .15, TORA, 8 if L == 0 else 4); P.solid(x, y, z, .34, .34, 3.)
    if L < 2: [b.tube([(x, -5.3, 3.2), (x, 5.3, 3.2)], .10, TORA, 5) for x in (-8.2, -2.8, 2.8, 8.2)]; [b.tube([(-8.4, y, 3.28), (8.4, y, 3.28)], .10, TORA, 5) for y in (-5.2, 5.2)]
    b.box((3.6, 3.0, z + .5), (6.2, .65, 1.), Mat('c99f78', .92), .04, 1); b.box((3.6, 2.95, z + 1.03), (6.6, .9, .07), PAUC, .02, 1); P.solid(3.6, 3., z, 6.4, .8, 1.08); b.box((3.6, 5.0, z + 1.1), (6.2, .34, 2.2), MAD, .02, 1); P.solid(3.6, 5., z, 6.2, .4, 2.2); F = Face(b, (-3.6, -5.45, 2.52), (1, 0, 0), L); F.box(0, 0, 7.2, .82, -.06, .06, MAD, costas=True); P.sign(F, .15, .08, 7.05, .74, .08, 'nome')
    # the stove with its pots
    b.box((-5.6, 4.2, z + .42), (2.6, 1.1, .84), Mat('b5794f', .95), .08, 2); P.solid(-5.6, 4.2, z, 2.6, 1.1, .9); [b.revolve([(0, 0), (.20, .0), (.27, .12), (.25, .26), (.27, .28), (.22, .28), (.20, .06)], PRETO, 14 if L == 0 else 7, 'z', (-6.4 + i * .8, 4.2, z + .86)) for i in range(3)]; b.box((-5.6, 3.66, z + .32), (.6, .06, .34), DARK); b.add([(-5.8, 3.62, z + .18), (-5.4, 3.62, z + .18), (-5.6, 3.62, z + .42)], [(0, 1, 2)], Mat('ffb347', .4, 0, 'flame'))
    if L < 2:
        cor = ('8a2f2a', 'c98a1e', '3f7a3a', 'e9e2d2', '7a2f9a', 'e87fa0'); [Fe.bottle(b, .8 + .24 * i, 4.78, z + .62 + .5 * k, Mat(cor[(i * 5 + k * 2) % 6], .15), 1, .28, .04) for k in range(3) for i in range(24 if L == 0 else 8)]; [b.box((3.6, 4.82, z + .60 + .5 * k), (6.1, .3, .03), PAUC) for k in range(3)]; C = [Mat(q, .92) for q in ('d9433a', '2f7fc4', 'f0b429', '3f9b57', 'e8e2d0')]
        for i, (x0, y0, x1, y1) in enumerate(((-8.2, -5.2, -8.2, 0), (8.2, -5.2, 8.2, 0), (-8.2, 0, -8.2, 5.2))): rede_c(b, (x0, y0 + .2, 2.05), (x1, y1 - .2, 2.05), C[i], C[(i + 4) % 5], L, .95, .5)
        for x, y in ((-5.4, -3.), (-1.8, -3.2), (1.8, -3.2), (5.4, -3.), (-4.6, .6), (-.8, .4), (3.2, .2)): mesa_p(b, P, x, y, z, L); b.box((x, y, z + .768), (.95, .95, .006), WHITE) if L == 0 else None
        [cesta(b, -2. + i * .6, 5.0, 2.45, .18, .24, Mat(('c9a566', 'd9bb84')[i % 2], .9), L) for i in range(4)]
    P.olho((0, 0, 1.9), (-6, 2, 1.9), (6, 1, 1.9)); [P.light((x, -1.5, 2.9), 'ffcf8a', 12) for x in (-5.5, 0, 5.5)]; P.light((3.6, 3.8, 2.4), 'ffd9a0', 8); P.x['entra'] = 1; return P


# ------------------------------------------------------------------ the wall of sound
def radiola(b, L, x0, y, z, cols=6, rows_=4, u=1.16):
    """Radiola: a wall of loudspeakers, painted like a flag, that has its own name and its own fans."""
    CX_ = [Mat(c, .6) for c in ('b8261c', 'e0a81e', '1f7a3f')]; n = 20 if L == 0 else 9; G = Mat('2b2b2e', .7); A = Mat('c9cdd0', .3, .7)
    for j in range(rows_):
        for i in range(cols):
            c = CX_[(i + j) % 3]; x, zz = x0 + (i + .5) * u, z + (j + .5) * u * .92; b.box((x, y, zz), (u - .03, 1.0, u * .92 - .03), c, .03, 1); k = (i * 2 + j) % 3 if j < 3 else 2
            for (dx, dz, r) in (((0, 0, .44),), ((0, -.18, .30), (-.28, .28, .13), (.28, .28, .13)), ((-.27, 0, .22), (.27, 0, .22)))[k]: b.revolve([(r, -.52), (r, -.545), (r * .86, -.545), (r * .80, -.50), (r * .32, -.44), (0, -.47)], G, n, 'y', (x + dx, y, zz + dz)); b.revolve([(r * 1.02, -.52), (r * 1.02, -.55), (r * .93, -.552)], A, n, 'y', (x + dx, y, zz + dz)) if L < 2 else None; b.sphere((x + dx, y - .47, zz + dz), (r * .30, .05, r * .30), A if k == 2 else G, 5, 10) if L == 0 else None


def clube_r(L):
    """Reggae hall by the beach: a straw roof over a floor of red cement, the radiola along the whole back wall, the table of the DJ, a bar, coloured lamps. Open on three sides."""
    W, D, z = 19., 14., .18; P = Prefab(W + 1.4, D + 1.4, 8., seed=12); b, rg = P.b, P.rg; m = 24 if L == 0 else 10; colmo(b, anel_ret(W - .6, D - .6, 4.35, 8.2, m // 2, .8), 11, m, L, rg, True, .24); b.tube([(-(W - D) / 2 - .4, 0, 8.04), ((W - D) / 2 + .4, 0, 8.04)], .13, TORA, 6) if L < 2 else None; b.box((0, 0, z / 2 - .25), (W, D, z + .5), CIM, .02, 1); b.box((0, -.6, z + .004), (W - 1., D - 2.4, .01), Mat('8f2f22', .35)); P.solid(0, 0, -.5, W, D, .5 + z); K = [(x, y) for x in (-8.8, -3., 3., 8.8) for y in (-6.4, 6.4)] + [(-8.8, 0), (8.8, 0)]
    for i, (x, y) in enumerate(K): [b.tube([(x, y, z + a), (x, y, z + a + 1.42)], .17, Mat(('b8261c', 'e0a81e', '1f7a3f')[(i + j) % 3], .7), 9 if L == 0 else 5) for j, a in enumerate((0, 1.42, 2.84))]; P.solid(x, y, z, .38, .38, 4.2)
    if L < 2: [b.tube([(x, -6.5, 4.5), (x, 6.5, 4.5)], .10, TORA, 5) for x in (-8.8, -3., 3., 8.8)]; [b.tube([(-9., y, 4.58), (9., y, 4.58)], .10, TORA, 5) for y in (-6.4, 6.4)]
    radiola(b, L, -6.96, 5.5, z, 12, 3, 1.16); P.solid(0, 5.5, z, 14., 1.1, 3.4); F = Face(b, (-5., 4.9, z + 3.28), (1, 0, 0), L); F.box(0, 0, 10., .92, -.3, 0, PRETO, costas=True); P.sign(F, .2, .1, 9.8, .84, .03, 'nome'); b.box((0, 3.4, z + .5), (3.4, .9, 1.), PRETO, .03, 1); P.solid(0, 3.4, z, 3.4, .9, 1.1); [b.add([(-1.7 + 3.4 * i / 3, 2.94, z + .1), (-1.7 + 3.4 * (i + 1) / 3, 2.94, z + .1), (-1.7 + 3.4 * (i + 1) / 3, 2.94, z + .9), (-1.7 + 3.4 * i / 3, 2.94, z + .9)], [(0, 1, 2, 3)], Mat(('b8261c', 'e0a81e', '1f7a3f')[i], .6)) for i in range(3)]
    if L < 2: [(b.revolve([(0, .0), (.19, 0), (.19, .02), (0, .02)], PRETO, 18 if L == 0 else 8, 'z', (x, 3.4, z + 1.04)), b.revolve([(0, .021), (.065, .021)], Mat('e0a81e', .5), 10, 'z', (x, 3.4, z + 1.04)), b.box((x, 3.4, z + 1.02), (.5, .42, .04), METAL, .01, 1)) for x in (-1., 1.)]; b.box((0, 3.4, z + 1.05), (.7, .5, .1), METAL, .02, 1); [b.box((-.24 + .08 * i, 3.3, z + 1.11), (.02, .12, .02), Mat('e8e2d0', .4)) for i in range(7)] if L == 0 else None
    b.box((-7.4, -1.6, z + .53), (.7, 5., 1.06), Mat('1f7a3f', .7), .03, 1); b.box((-7.4, -1.6, z + 1.09), (.95, 5.3, .08), PAUC, .02, 1); P.solid(-7.4, -1.6, z, .9, 5.2, 1.12); b.box((-8.7, -1.6, z + 1.1), (.3, 5., 2.2), MAD, .02, 1); P.solid(-8.7, -1.6, z, .3, 5., 2.2); cor = ('8a2f2a', 'c98a1e', '3f7a3a', 'e9e2d2', '7a2f9a'); [Fe.bottle(b, -8.45, -3.9 + .24 * i, z + .62 + .52 * k, Mat(cor[(i * 3 + k) % 5], .15), 1, .28, .04) for k in range(3) for i in range(20 if L == 0 else 0)]
    if L < 2: # lamps on a string from post to post
        for y in (-5.4, -2.2, 1.): Q = [(-8.6 + 17.2 * t, y, 4.35 - .55 * 4 * t * (1 - t)) for t in np.linspace(0, 1, 17)]; b.tube(Q, .012, PRETO, 3, caps=False); [b.sphere((p[0], p[1], p[2] - .08), .06, Mat(('ff5a3a', 'ffd23a', '5aff7a')[i % 3], .3, 0, 'lamp'), 5, 7) for i, p in enumerate(Q[1:-1])]
        for x, y in ((6.6, -4.4), (6.8, -.4), (6.6, 2.4)): mesa_p(b, P, x, y, z, L, False, Mat('e0a81e', .6))
    P.olho((0, 0, 2.), (-5., -4., 2.), (6., -4., 2.), (0, 2.4, 2.)); [P.light(q, c, 13) for q, c in (((-4., -2., 4.), 'ff9a5a'), ((4., -2., 4.), '8aff9a'), ((0, 2., 4.), 'ffe08a'))]; P.x['entra'] = 1; return P


def tambores(L):
    """The three drums of the crioula round their fire, so that the skins stay tight."""
    P = Prefab(3., 2.6, 1.2, seed=5); b = P.b; n = 16 if L == 0 else 7
    for i, (h, r, x, y, a) in enumerate(((1.35, .21, -.95, .35, .5), (1.0, .18, .2, .85, .45), (.75, .15, 1.0, .2, .4))): d = np.array((.0 - x, -.2 - y)); d /= np.linalg.norm(d); p0, p1 = np.array((x - d[0] * h * .55, y - d[1] * h * .55, .10)), np.array((x + d[0] * h * .1, y + d[1] * h * .1, h * .62 + .2)); b.tube([tuple(p0), tuple(p0 * .4 + p1 * .6), tuple(p1)], [r * .72, r, r * 1.04], Mat(('8a5a34', '9a6a3f', '7a4a2a')[i], .6), n); b.tube([tuple(p1), tuple(p1 + (p1 - p0) / np.linalg.norm(p1 - p0) * .012)], r * 1.0, Mat('efe2c4', .7), n); P.solid(float(x), float(y), 0, .5, .5, h * .7)
    [b.tube([(.32 * math.cos(a) + .0, .32 * math.sin(a) - .55, .05), (-.05 * math.cos(a), -.05 * math.sin(a) - .55, .16)], .05, Mat('3a2a20', .95), 5) for a in np.arange(5) * TAU / 5]; [b.add([(.16 * math.cos(a), .16 * math.sin(a) - .55, .06), (-.16 * math.cos(a), -.16 * math.sin(a) - .55, .06), (.05 * math.cos(a), .05 * math.sin(a) - .55, .62)], [(0, 1, 2), (2, 1, 0)], Mat('ffa040', .4, 0, 'flame')) for a in (0, 1., 2.1)]; P.light((0, -.55, .7), 'ff9a4a', 7); return P


def boi_m(L, k=0):
    """The dancing ox, somebody under its skirt."""
    P = Prefab(1.2, 3.2, 2., seed=k + 1); boi(P.b, (0, 0, 0), 0., L, k); P.solid(0, 0, 0, .9, 2.2, 1.5); return P


def jard_t(L):
    """Truck of the dunes: an old four-wheel drive with three rows of benches in the open, the canvas rolled up, spare wheel and a shovel for the bad days."""
    P = Prefab(2.2, 5.4, 2.7, seed=3); b, rg = P.b, P.rg; C = WALL; n = 22 if L == 0 else 10; z = .62; PN = Mat('1d1d1f', .92)
    for x, y in ((-.82, -1.62), (.82, -1.62), (-.82, 1.55), (.82, 1.55)): b.revolve([(.22, -.13), (.40, -.14), (.45, -.09), (.45, .09), (.40, .14), (.22, .13)], PN, n, 'x', (x, y, .45)); b.revolve([(0, -.10), (.20, -.09), (.23, -.12), (.23, .12), (.20, .09), (0, .10)], Mat('e8e4da', .5), n, 'x', (x, y, .45)); [b.box((x, y + .435 * math.cos(a), .45 + .435 * math.sin(a)), (.27, .045, .05), PN, 0, 1, giro(a, 0, 0)) for a in np.arange(18) * TAU / 18] if L == 0 else None
    b.box((0, 0, z), (1.0, 4.9, .16), PRETO); b.box((0, -1.75, z + .42), (1.12, 1.5, .62), C, .08, 2); [b.box((s * .74, -1.66, z + .52), (.44, 1.35, .10), C, .05, 2) for s in (-1, 1)]; b.box((0, -2.52, z + .40), (1.05, .06, .50), Mat('d8d4c8', .5), .01, 1); [b.revolve([(0, -.05), (.11, -.05), (.12, 0), (0, 0)], Mat('fff4d8', .1, 0, 'lamp'), 14 if L == 0 else 7, 'y', (s * .36, -2.54, z + .44)) for s in (-1, 1)]; [b.box((-.22 + .11 * i, -2.56, z + .36), (.05, .02, .34), PRETO) for i in range(5)] if L == 0 else None; b.box((0, -2.70, z - .02), (1.7, .16, .16), Mat('c9cdd0', .35, .6), .02, 1)
    b.box((0, -.72, z + .42), (1.62, .62, .68), C, .06, 2); b.box((0, -.42, z + .86), (1.60, .06, .06), C); GL_ = Mat('9fc4cc', .06); b.box((0, -1.0, z + 1.12), (1.5, .03, .56), GL_); [b.tube([(s * .78, -1.0, z + .74), (s * .78, -.98, z + 1.42)], .03, C, 6) for s in (-1, 1)]; b.tube([(-.78, -.98, z + 1.42), (.78, -.98, z + 1.42)], .03, C, 6); b.box((0, 1.05, z + .16), (1.72, 3.1, .16), C, .03, 1); [b.box((s * .84, 1.05, z + .36), (.05, 3.1, .34), C, .02, 1) for s in (-1, 1)]
    V_ = Mat('2f5d50', .8)
    for i, y in enumerate((-.35, .45, 1.25, 2.05)): h = z + .62 + .16 * i; b.box((0, y, h), (1.62, .46, .12), V_, .04, 2); b.box((0, y + .24, h + .32), (1.62, .08, .46), V_, .03, 2); [b.box((s * .7, y, (h + z + .2) / 2), (.05, .05, h - z - .2), PRETO) for s in (-1, 1)]; b.tube([(-.76, y + .3, h + .60), (.76, y + .3, h + .60)], .02, C, 5) if L < 2 else None
    for y in (-.95, .75, 2.4): b.tube([(-.82, y, z + .5), (-.82, y, z + 1.88), (-.55, y, z + 2.02), (.55, y, z + 2.02), (.82, y, z + 1.88), (.82, y, z + .5)], .028, PRETO, 6 if L == 0 else 4)
    b.box((0, .75, z + 2.05), (1.5, 3.5, .04), Mat('d9cba8', .9), .01, 1); [b.tube([(s * .82, -.95, z + 1.88), (s * .82, 2.4, z + 1.88)], .055, Mat('c9b88f', .9), 7) for s in (-1, 1)]; b.revolve([(.2, -.12), (.40, -.13), (.44, 0), (.40, .13), (.2, .12)], PN, n, 'y', (.1, 2.78, z + .62)); b.tube([(-.55, 2.72, z + .2), (-.55, 2.72, z + 1.3)], .02, PAUC, 5); b.box((-.55, 2.74, z + .12), (.24, .03, .30), LATA, .01, 1); P.solid(0, -1.7, 0, 1.7, 1.9, 1.35); P.solid(0, 1., 0, 1.75, 3.4, 2.7); return P


def placa_d(L):
    """Gate of the park: two leaning trunks, a board, ropes and flags of palm fibre."""
    P = Prefab(9.4, 1.4, 5.6, seed=2); b = P.b; [b.tube([(s * 4.0, 0, -.5), (s * 4.25, 0, 2.6), (s * 4.0, 0, 5.2)], [.24, .20, .15], TORA, 10 if L == 0 else 5) for s in (-1, 1)]; [P.solid(s * 4.1, 0, -.5, .5, .5, 5.6) for s in (-1, 1)]; b.tube([(-4.6, 0, 4.9), (4.6, 0, 4.9)], .13, TORA, 8 if L == 0 else 5)
    for s in (-1, 1): F = Face(b, (-s * 3.4, -s * .06, 3.55), (s, 0, 0), L); F.box(0, 0, 6.8, 1.05, -.06, .04, MAD2, costas=True); P.sign(F, .15, .12, 6.65, .93, .06, 'nome')
    [b.tube([(x, 0, 4.85), (x, 0, 4.6)], .02, Mat('d9cdb0', .9), 4) for x in (-3., 3.)]; [b.add([(x - .12, .02, 3.5), (x + .12, .02, 3.5), (x + .05, .02, 3.12), (x - .05, .02, 3.12)], [(0, 1, 2, 3), (3, 2, 1, 0)], Mat(('c9a566', 'd9bb84', '9a5f3a')[i % 3], .9)) for i, x in enumerate(np.linspace(-3.2, 3.2, 17 if L == 0 else 7))] if L < 2 else None; P.light((0, -.6, 3.2), 'ffd9a0', 8); return P


def banca_l(L, k=0):
    """Stall of the seafront: bags and hats of buriti fibre, or shrimp, juçara and pink soda."""
    P = Prefab(4., 2.8, 3., seed=21 + k); b, rg = P.b, P.rg; q = Builder(); FIB = Mat('c9a566', .9); b.box((0, .1, .45), (3.4, 1.2, .9), PALHA2 if k == 0 else Mat('3f1f4a', .8), .02, 1); b.box((0, .05, .93), (3.6, 1.4, .06), PAUC, .01, 1); P.solid(0, .1, 0, 3.5, 1.4, 1.); [b.tube([(sx * 1.7, sy, 0), (sx * 1.7, sy, 2.4)], .045, TORA, 6 if L == 0 else 3) for sx in (-1, 1) for sy in (-.8, .9)]; colmo(b, anel_ret(3.8, 2.4, 2.35, 3.1, 7 if L == 0 else 4, .2), 4, 7 if L == 0 else 4, L, rg, True, .12)
    if k == 0: [cesta(b, -1.4 + i * .56, -.1, .96, .20 + .04 * (i % 2), .30, Mat(('c9a566', 'b5894a', 'd9bb84', '8a3a2a')[i % 4], .9), L) for i in range(6)]; [cesta(b, -1.5 + i * .5, -.82, 1.86 - .05 * (i % 2), .17, .26, Mat(('d9bb84', 'c9a566', '9a5f3a')[i % 3], .9), L) for i in range(7)] if L < 2 else None; [b.revolve([(.0, .16), (.10, .15), (.12, .04), (.27, .03), (.27, .01), (0, .01)], Mat(('e3cfa0', 'd9bb84')[i % 2], .9), 14 if L == 0 else 7, 'z', (-1.2 + i * .6, .42, .97 + .0)) for i in range(5)] if L < 2 else None
    else:
        for i in range(4): m = Mat(('e8854a', '3a1f3f', 'f0e6c8', 'd9a04a')[i], .6 if i != 1 else .25); X = -1.2 + i * .8; b.revolve([(0, 0), (.26, 0), (.32, .20), (.28, .20), (.25, .05)], WHITE if i == 1 else FIB, 14 if L == 0 else 7, 'z', (X, 0, .96)); b.revolve([(.28, .15), (.16, .25 if i != 1 else .15), (0, .30 if i != 1 else .15)], m, 14 if L == 0 else 7, 'z', (X, 0, .96))
        [(b.tube([(-1.5 + .22 * i, -.42, .96), (-1.5 + .22 * i, -.42, 1.12)], [.04, .05], Mat('f0eef0', .3), 8), b.tube([(-1.5 + .22 * i, -.42, 1.0), (-1.5 + .22 * i, -.42, 1.125)], [.038, .047], Mat('e87fa8', .2), 8)) for i in range(13 if L == 0 else 4)] if L < 2 else None; b.box((1.3, .6, 1.15), (.62, .42, .4), Mat('e87fa8', .5), .03, 1)
    P.light((0, -.4, 2.1), 'ffe2b0', 5); return P


def altar_c(L):
    """Wedding on the sand: an arch of buriti stalks wound with lace and flowers, a runner of lace with petals, three rows of benches on each side. The arch at the origin, the guests in front of it."""
    P = Prefab(8.6, 11., 3.5, seed=7); b, rg = P.b, P.rg; n = 15 if L == 0 else 8; A = [(1.55 * math.cos(t) * (1 if abs(math.cos(t)) < .98 else 1), 0, 1.75 + 1.45 * math.sin(t)) for t in np.linspace(math.pi, 0, n)]; PT = [(-1.55, 0, -.3), (-1.58, 0, .9)] + A + [(1.58, 0, .9), (1.55, 0, -.3)]; R_ = Mat('f8f5ec', .85)
    for dy in (-.22, .22): b.tube([(x, dy, z) for x, _, z in PT], .035, PAUC, 7 if L == 0 else 4)
    [b.tube([(PT[i][0], -.22, PT[i][2]), (PT[i][0], .22, PT[i][2])], .022, PAUC, 5) for i in range(1, len(PT) - 1, 2)] if L < 2 else None; [P.solid(s * 1.56, 0, -.3, .2, .6, 2.6) for s in (-1, 1)]
    for s in (-1, 1): # lace that falls from the shoulders of the arch
        q = [np.array((s * (1.1 + .5 * t), 0, 2.95 - 2.7 * t ** 1.15)) for t in np.linspace(0, 1, 9 if L == 0 else 4)]; G = np.array([[(p[0] + s * .10 * math.sin(t * 7 + e * 5) * .5 + s * e * .12, -.34 + .68 * e, p[2]) for e in np.linspace(0, 1, 7 if L == 0 else 3)] for t, p in zip(np.linspace(0, 1, len(q)), q)]); b.grid(G, R_); b.grid(G + (.004, 0, 0), R_, flip=True)
    cor = [Mat(c, .7) for c in ('f4f1ea', 'e87fa0', 'f2c14e', 'd9433a', 'f0a0b8')]; V = Mat('4f7a34', .8); m = 92 if L == 0 else 30 if L == 1 else 10
    for i in range(m):
        t = rg.uniform(.12, .88) if i % 3 else rg.uniform(.40, .60); k = t * (len(PT) - 1); j = int(k); p = np.array(PT[j]) * (1 - k + j) + np.array(PT[min(j + 1, len(PT) - 1)]) * (k - j) + rg.uniform(-1, 1, 3) * (.13, .30, .12); r = rg.uniform(.045, .085) * (1 if L == 0 else 1.7); c = cor[int(rg.integers(5))]; e = rg.uniform(0, TAU)
        if L == 0: [b.add([tuple(p), tuple(p + (r * math.cos(e + a - .45), -.03, r * math.sin(e + a - .45))), tuple(p + (r * 1.35 * math.cos(e + a), -.05, r * 1.35 * math.sin(e + a))), tuple(p + (r * math.cos(e + a + .45), -.03, r * math.sin(e + a + .45)))], [(0, 1, 2, 3), (3, 2, 1, 0)], c) for a in np.arange(5) * TAU / 5]; b.sphere(tuple(p + (0, -.03, 0)), r * .3, cor[2], 4, 6)
        else: b.sphere(tuple(p), r, c, 4, 6)
        if i % 2 == 0: d = np.array((rg.uniform(-1, 1), rg.uniform(-.6, .6), rg.uniform(-1, 1))) * .16; b.add([tuple(p), tuple(p + d * .5 + (0, .05, .03)), tuple(p + d), tuple(p + d * .5 - (0, .05, .03))], [(0, 1, 2, 3), (3, 2, 1, 0)], V)
    ny = 26 if L == 0 else 5; G = np.array([[(x, .5 - 8.6 * t, .035 + .008 * math.sin(t * 40 + x * 3)) for x in np.linspace(-.7, .7, 7 if L == 0 else 3)] for t in np.linspace(0, 1, ny)]); b.grid(G, R_, flip=True); b.grid(G, R_)
    if L == 0: [b.add([(x, y, .05), (x + .05 * math.cos(a), y + .05 * math.sin(a), .055), (x + .06 * math.cos(a + .8), y + .06 * math.sin(a + .8), .062), (x + .035 * math.cos(a + 1.7), y + .035 * math.sin(a + 1.7), .055)], [(0, 1, 2, 3), (3, 2, 1, 0)], cor[i % 5]) for i, (x, y, a) in enumerate(zip(rg.normal(0, .5, 150), rg.uniform(-8., .6, 150), rg.uniform(0, TAU, 150)))]
    for s in (-1, 1):
        for y in (-3.2, -4.8, -6.4): b.box((s * 2.35, y, .44), (2.6, .36, .06), PAUC, .01, 1); [b.box((s * 2.35 + e, y, .2), (.08, .30, .46), PAU) for e in (-1.05, 1.05)]; P.solid(s * 2.35, y, 0, 2.6, .36, .47); b.box((s * 1.15, y, .485), (.42, .40, .02), R_, .005, 1) if L < 2 else None
    P.light((0, -.8, 2.6), 'ffe6c0', 9); return P


# ------------------------------------------------------------------ plants of the sand
def salsa(L, seed=1):
    """Beach morning glory: runners that hold the dune, thick leaves close to the sand, lilac bells."""
    P = Prefab(3.4, 3.2, .3, seed=seed); rg = P.rg; C = Cards(seed + 5); n = [84, 38, 14][L]; c1, c2 = np.array(hexc('4f7f34')), np.array(hexc('86a84a')); li = np.array(hexc('b562b0'))
    for i in range(n):
        a = (i % 7) * TAU / 7 + .5 * math.sin(i * .7) * .6; r = .15 + 1.55 * ((i // 7) + rg.random() * .6) / max(1, n // 7); q = np.array((r * math.cos(a), r * math.sin(a), .0)); s = [.13, .19, .34][L] * rg.uniform(.8, 1.2); t = rg.uniform(0, TAU); x = np.array((math.cos(t), math.sin(t), 0)); y = np.array((-x[1], x[0], .25)); y /= np.linalg.norm(y); C.card(q + (0, 0, .05 + rg.uniform(0, .05)), x * s, y * s, (0, 0, 1.), 'broad', np.clip(c1 + (c2 - c1) * rg.random(), 0, 1), np.array((.75, 1.)), .05)
        if i % [7, 9, 11][L] == 3: C.card(q + (0, 0, .13), x * s * .7, np.array((0, 0, s * .8)) + y * s * .3, (0, 0, 1.), 'bloom', np.clip(li * rg.uniform(.9, 1.2), 0, 1), np.array((.9, 1.)), .08)
    P.cards = C.baked(); return P


REG = dict(azu_a=lambda L: azul(L, 1, 9.2, 12., 2, 3, 0), azu_b=lambda L: azul(L, 2, 12.6, 12.5, 2, 4, 2, 'beiral', 'longa', True), azu_c=lambda L: azul(L, 3, 10.2, 12., 3, 3, 1, 'platibanda'), azu_d=lambda L: azul(L, 4, 8.6, 11.5, 1, 3, 3, 'platibanda', H0=4.9), azu_e=lambda L: azul(L, 5, 15., 13., 3, 5, 0, 'beiral', 'longa', True), azu_f=lambda L: azul(L, 6, 8.2, 12., 2, 2, 0, 'beiral', 'cada', liso=True), azu_g=lambda L: azul(L, 7, 11., 12., 2, 3, 1, 'platibanda', 'longa'),
    casa_f=casa_f, mercado_t=mercado_t, fonte_r=fonte_r, ruina_a=ruina_a, pelour=pelour, farol_m=farol_m, eolica_t=eolica_t, eolica_h=eolica_h, palha_a=palha, palha_b=lambda L: palha(L, 2, 8.6, 6., True), palha_c=lambda L: palha(L, 3, 6.8, 5.6, True, 2., 'c23a2e'), rancho_b=rancho_b, canoa_v=canoa_v, varal_p=varal_p, rede_p=rede_p, rest_l=rest_l, clube_r=clube_r, tambores=tambores, boi_m=boi_m, boi_n=lambda L: boi_m(L, 1), boi_o=lambda L: boi_m(L, 2), jard_t=jard_t, placa_d=placa_d,
    banca_bu=banca_l, banca_cs=lambda L: banca_l(L, 1), salsa_p=salsa, buriti_l=PLANTAS['buriti'], jucara_l=PLANTAS['acai'], caju_l=jua.REG['caju'], guara=lambda L: pernalta(L, 'guara'), guara_b=lambda L: pernalta(L, 'guara', True), guara_v=lambda L: voando(L, 'guara'), asa_ge=asa, asa_gd=lambda L: asa(L, -1), barr_l=jua.REG['barraca_j'], arco_l=jua.REG['arco_j'], estrela_l=jua.REG['estrela_b'], fogo_l=jua.REG['fogueira'], altar_c=altar_c)
if __name__ == '__main__': run(REG)
