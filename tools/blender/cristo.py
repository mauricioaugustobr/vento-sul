"""Christ the Redeemer, for the hill of Guanabela: a figure thirty metres tall in soapstone, arms opened over the city. Sculpted here from scratch as a signed distance field (x left, y up, z forward, one unit = the height of the figure): body and cloak, wide sleeves hanging from the arms, the hands and the head apart and finer."""
import math
import numpy as np
from scipy.interpolate import PchipInterpolator as Pc
import sdf as S
from vslib import Baked, KIND, ambient
from feira import tint, step

lerp = lambda a, b, t: a + (b - a) * t
prega = lambda t: np.abs(np.sin(np.pi * t))  # a tube of cloth for every unit of t: round crest, sharp valley
_Y = [0, .10, .30, .50, .66, .76, .82, .87]
W_, D_ = Pc(_Y, [.131, .129, .1275, .1295, .1300, .1215, .0930, .0420]), Pc(_Y, [.094, .090, .086, .086, .082, .070, .054, .032])
_X = [0, .05, .09, .14, .20, .28, .376]
TOPO, BAIXO = Pc(_X, [.866, .858, .850, .843, .839, .837, .835]), Pc(_X, [.60, .640, .656, .668, .677, .687, .700])
CAB, CH = (0, .872, .010), .125  # chin and height of the head


def corpo(p):
    """After the monument itself: a tunic fluted like a column, a cloak drawn across it from the right hip to the left knee, one end of it hanging from the right arm, the other falling straight from the left shoulder, and round the neck the deep folds of its upper edge."""
    x, y, z = p.T; yc = np.clip(y, 0, .87); w, d = W_(yc), D_(yc); a = np.arctan2(x / w, z / d); k0 = np.hypot(x / w, z / d); e = k0 * (k0 - 1) / (np.hypot(x / w ** 2, z / d ** 2) + 1e-9); fr = np.cos(a); frente = step(-.05, .12, fr); n = S.noise(p, 6, 3); xn = np.sin(a)
    can = .0078 * prega(a * 27 / (2 * math.pi) + .5) ** .8 * step(-.01, .02, y)  # the flutes: even, straight, from the edge of the cloak to the feet
    borda = np.where(fr > 0, np.interp(xn, [-1, -.7, 0, .4, .72, .95, 1], [.398, .386, .336, .298, .262, .226, .240]), lerp(.31, .24, step(-.9, .95, xn))); capa = step(-.0035, .0035, y - borda)
    q = (x + .405 * y - .235) * 23 + .5 * np.sin(5 * y + 1) + .35 * n; dob = .0052 * prega(q) * (.35 + .65 * step(-.5, .5, np.sin(q * .9 + 2))) + .0030 * prega(q * .37 + .3); costas = .0065 * prega(a * 15 / (2 * math.pi) + .2 * n); man = .0115 + lerp(costas, dob, frente) + .0022 * np.exp(-((y - borda - .006) / .006) ** 2); e = e - lerp(can, man, capa)
    # what hangs from the right arm, and the long end from the left shoulder, both with folded edges
    dente = lambda t, m: m * (2 * np.abs(t % 1 - .5) - .5)
    jr = step(.004, -.004, np.abs(x + .113) - .040) * frente * step(-.003, .003, y - (.506 - .10 * (x + .118) + dente((x + .154) / .040, .026))) * step(.74, .70, y); e = e - jr * (.0088 + .0050 * prega((x + .154) / .0265 + .05 * np.sin(9 * y)))
    jl = step(.004, -.004, np.abs(x - .0885) - .0355) * frente * step(-.003, .003, y - (.366 - .16 * (x - .0885) + dente((x - .053) / .036, .017))); e = e - jl * (.0125 + .0046 * prega((x - .053) / .0238 + .04 * np.sin(7 * y)))
    jb = step(.004, -.004, np.abs(x - .091) - .036) * frente * step(.366, .356, y) * capa; e = e - jb * .0040 * prega((x + 1.1 * y - .42) / .034)
    # folds of the upper edge, hanging like a bow from shoulder to shoulder
    r = np.hypot((x + .012) / 1.12, (y - .872) / 1.02); gola = step(.052, .058, r) * step(.172, .160, r + .10 * np.clip(x, 0, 1)) * step(.02, .20, fr) * step(.060, .052, x); e = e - gola * (.0080 + .0085 * prega((r - .054) / .0285 + .22 * np.sin(3 * a) + .10 * n)); e = e - .0032 * np.exp(-((r - .052) / .0035) ** 2) * step(.0, .2, fr)
    e = e - .0012 * n; e = S.smax(e, -y, .004); return S.smax(e, y - .872, .010)


def mangas(p):
    """Sleeves cut wide: along the arm above, almost level below, open at the wrist on a slant."""
    ax, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.c_[ax, y, z]; xc = np.clip(ax, 0, .376); top, bot = TOPO(xc), BAIXO(xc) + .0025 * np.sin(38 * xc + 1); s = np.clip((top - y) / (top - bot), 0, 1); n = S.noise(p, 8, 5); perto = step(.17, .06, xc)
    h = lerp(.0265, .0150, step(.10, .75, s)) + .034 * perto * (1 - .35 * s) + .0040 * prega(3.1 * (s + 1.5 * (xc - .2)) + .30 * n) * step(.10, .30, s) * step(.11, .17, xc) + .0016 * prega(9 * (s + 1.1 * xc) + .6 * n) * step(.2, .4, s); zc = .003 + .004 * np.sin(7 * xc) * s
    boca = ax - np.interp(y, [.690, .712, .760, .835], [.324, .338, .364, .3765]); folha = S.smax(np.abs(z - zc) - h, S.smax(y - top + .004, bot - y, .010), .018); braco = S.chain(q, [(.045, .816, 0), (.14, .810, .001), (.26, .8115, .002), (.40, .8145, .004)], [.040, .0310, .0250, .0165], .02); m = S.smin(folha, S.smax(braco, boca, .003), .016); m = S.smax(m, boca, .004)
    oco = S.smax(np.abs(z - zc) - np.maximum(h - .0070, .0055), S.smax(y - top + .0110, bot + .0080 - y, .006), .006); oco = np.maximum(oco, .285 - ax); m = S.smax(m, -oco, .003); pulso = S.smax(braco, .29 - ax, .004); return S.union([m, pulso], .002)


def tronco(p):
    ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; d = S.union([corpo(p), mangas(p)], .014); d = S.union([d, S.cone(p, (0, .838, -.002), (0, .892, .008), .032, .026)], .014)
    pes = S.union([S.ell(ax, (.052, .008, .094), (.0205, .0115, .0230))] + [S.ell(ax, (.0370 + .0080 * i, .0068, .1130 - .0024 * i), (.0046, .0060, .0090)) for i in range(5)], .004); return S.smax(S.union([d, pes], .003), -p[:, 1], .001)


def mao(p):
    q = np.c_[np.abs(p[:, 0]) - .036, p[:, 1] - .0150, p[:, 2]]; d = S.union([S.cone(q, (.345, .797, .003), (.384, .800, .003), .0150, .0140), S.box(q, (.402, .7995, .0035), (.0215, .0205, .0085), .0080)], .012); D = []
    for i, (y0, y1, l) in enumerate(((.8158, .8172, .0415), (.8052, .8060, .0465), (.7946, .7948, .0430), (.7842, .7834, .0345))): x0 = .4185 - .0012 * i; D.append(S.chain(q, [(x0, y0, .0030), (x0 + l * .45, lerp(y0, y1, .5), .0022), (x0 + l * .78, lerp(y0, y1, .8), .0052), (x0 + l, y1, .0098)], [.0060, .0053, .0047, .0038], .0012))
    d = S.smin(d, S.union(D, .0008), .0035); pol = S.chain(q, [(.389, .8130, .0070), (.4035, .8290, .0125), (.4180, .8370, .0170), (.4300, .8395, .0190)], [.0090, .0068, .0056, .0040], .002); d = S.smin(d, pol, .006); return d - .0009 * np.exp(-((q[:, 2] - .0135) / .004) ** 2) * prega(q[:, 0] * 60 + q[:, 1] * 30) * step(.39, .40, q[:, 0]) * step(.425, .415, q[:, 0]) * .5


def _local(p): q = S.rot(p, (0, .878, 0), 'x', 8); return (q - np.array(CAB)) / CH


def rosto(u):
    """The head in its own units: chin at 0, crown at 1."""
    a = np.c_[np.abs(u[:, 0]), u[:, 1:]]; x, y, z = a.T; f = S.union([S.ell(u, (0, .62, -.03), (.325, .37, .40)), S.ell(u, (0, .40, .085), (.262, .36, .275)), S.ell(u, (0, .13, .16), (.150, .12, .140))], .10); f = S.union([f, S.ell(a, (.165, .405, .235), (.085, .060, .070))], .09)
    f = S.smax(f, -S.ell(a, (.128, .520, .412), (.086, .046, .080)), .055); f = S.union([f, S.chain(a, [(.030, .592, .345), (.120, .612, .335), (.225, .568, .235)], [.026, .029, .020], .02)], .045)  # sockets under a straight brow
    olho = S.ell(a, (.126, .512, .284), (.074, .044, .056)); palp = S.smax(S.ell(a, (.126, .512, .283), (.085, .056, .068)), .497 + .10 * np.abs(x - .126) - y, .006); f = S.union([S.smin(f, olho, .010), palp], .006); f = S.union([f, S.chain(a, [(.060, .478, .322), (.126, .464, .326), (.190, .480, .285)], [.010, .012, .009], .01)], .015)
    f = S.union([f, S.cone(u, (0, .580, .342), (0, .385, .436), .024, .033), S.ell(u, (0, .366, .448), (.034, .032, .036))], .030); f = S.union([f, S.ell(a, (.038, .352, .404), (.026, .024, .036))], .016); f = S.smax(f, -S.ell(a, (.023, .328, .420), (.014, .012, .020)), .008)
    f = S.union([f, S.ell(u, (0, .270, .290), (.120, .125, .112))], .05); f = S.union([f, S.ell(u, (0, .2665, .392), (.064, .0175, .021)), S.ell(u, (0, .2270, .387), (.052, .0190, .022))], .008); f = S.smax(f, -S.chain(a, [(0, .2475, .4195), (.040, .2490, .410), (.074, .2440, .384)], [.0042, .0040, .0030], .003), .006)
    fio = .0075 * prega(np.arctan2(x, z - .02) * 9 + 1.3 * np.sin(6 * y) + .8 * S.noise(u, 5, 7)); bi = S.chain(a, [(.008, .312, .404), (.055, .296, .398), (.105, .250, .362), (.140, .180, .305)], [.018, .024, .026, .014], .015); ba = S.union([S.chain(a, [(.262, .43, .060), (.245, .27, .115), (.185, .130, .200), (.070, .055, .290)], [.040, .062, .078, .080], .05), S.chain(a, [(.055, .10, .310), (.050, -.02, .305), (.034, -.075, .275)], [.075, .060, .026], .04)], .05); ba = S.union([ba, S.ell(a, (.098, .205, .325), (.050, .060, .058))], .03); ba = S.smax(ba, -S.ell(u, (0, .250, .405), (.070, .036, .040)), .015)
    f = S.union([f, ba - fio, bi - .5 * fio], .014)
    # hair parted in the middle, over the ears and down on the shoulders
    casco = S.smax(S.ell(u, (0, .635, -.055), (.362, .372, .425)), -S.ell(u, (0, .405, .400), (.268, .445, .330)), .04); me = S.chain(a, [(.010, .925, .185), (.105, .880, .258), (.215, .785, .245), (.282, .610, .175), (.306, .400, .105), (.316, .180, .050), (.318, -.040, .020), (.316, -.200, .010)], [.046, .048, .058, .070, .080, .088, .088, .060], .04); nuca = S.chain(u, [(0, .62, -.30), (0, .25, -.33), (0, -.10, -.27), (0, -.24, -.22)], [.24, .24, .20, .10], .08); larg = S.chain(a, [(.17, .5, -.24), (.20, .15, -.24), (.21, -.16, -.16)], [.17, .18, .10], .08)
    g_ = S.noise(u, 4, 9); fl = np.sqrt((x / .268) ** 2 + (np.maximum(y - .405, 0) / .445) ** 2 + ((z - .40) / .33) ** 2); lat = np.arctan2(x, z + .06); mech = .0085 * prega(lat * 8.5 + .22 * np.sin(5 * y + 1.5 * x) + .25 * g_) + .004 * prega(lat * 19 + .8 * np.sin(8 * y)); topo = .0090 * prega(fl * 7.5 + .22 * g_ + .16 * np.sin(7 * y)) + .0035 * prega(fl * 17 + .3 * np.sin(9 * y)); fi = lerp(mech, topo, np.maximum(step(.45, .75, y), step(1.75, 1.35, fl))); cab = S.union([casco - fi, me - fi, nuca - mech, larg - mech], .04); cab = S.smax(cab, -S.cone(u, (0, 1.020, .26), (0, 1.030, -.30), .018, .016), .016); return S.union([f, cab], .008)


def coracao(p):
    q = np.c_[np.abs(p[:, 0]), p[:, 1:]]; return S.union([S.ell(q, (.0046, .8270, .0530), (.0062, .0068, .0056)), S.cone(p, (0, .8240, .0530), (0, .8130, .0560), .0072, .0018)], .0045)


def cabeca(p): u = _local(p); pesc = S.cone(p, (0, .845, 0), (0, .900, .010), .028, .026); return S.union([rosto(u) * CH, pesc], .006)


_M = {}
def _malha(k):
    if k not in _M: f, lo, hi, v = PARTES[k][:4]; V, F = S.mesh(f, lo, hi, v); _M[k] = V.astype(np.float32), F.astype(np.int32)
    return _M[k]


PARTES = {  # field, box, size of the grid, triangles for each level, step for the normals
    'tronco': (tronco, (-.415, -.006, -.125), (.415, .905, .135), .0029, (30000, 6400, 1000), .0022), 'cabeca': (cabeca, (-.066, .822, -.066), (.066, 1.016, .092), .00125, (15000, 2600, 300), .0009),
    'coracao': (coracao, (-.018, .802, .040), (.018, .842, .070), .0010, (700, 160, 24), .0008), 'mao_e': (mao, (.374, .778, -.020), (.512, .872, .036), .00115, (3200, 620, 80), .0008), 'mao_d': (mao, (-.512, .778, -.020), (-.374, .872, .036), .00115, (3200, 620, 80), .0008)}


def figura(L, alt, z0):
    """The whole figure, alt metres tall, standing at height z0; front is -Y as in every other model."""
    import fast_simplification as FS; from mathutils.bvhtree import BVHTree; X, N, C, B, I = [], [], [], [], []; o = 0
    for k, (f, lo, hi, v, tris, h) in PARTES.items():
        V, F = _malha(k); V, F = FS.simplify(V, F, target_count=tris[L], agg=5 if L < 2 else 7); V = V.astype(float); n = S.grad(f, V, h if L < 2 else h * 3); y = V[:, 1]; g = S.noise(V, 5, 2); m = S.noise(V, 42, 6); r = S.noise(np.c_[V[:, 0] * 30, y * 2.2, V[:, 2] * 30], 1, 4)
        c = tint('c2c4b7', (.5 + .5 * g, 'b3b6a7'), (.45 * step(.05, .9, r) * step(.5, -.2, n[:, 1]), '959989'), (.35 * step(.1, .9, m), 'cfcfc3'), (step(.3, .95, n[:, 1]) * .35, 'a3a696')); X.append(np.c_[V[:, 0], -V[:, 2], V[:, 1]]); N.append(np.c_[n[:, 0], -n[:, 2], n[:, 1]]); C.append(np.clip(c, 0, 1)); B.append(np.full(len(V), .74)); I.append(F + o); o += len(V)
    X, N, C, B, I = np.concatenate(X), np.concatenate(N), np.concatenate(C), np.concatenate(B), np.concatenate(I); ao = ambient(X, N, BVHTree.FromPolygons([tuple(q) for q in X], [tuple(int(k) for k in q) for q in I]), 30, .11, 0.) if L < 2 else np.clip(.72 + .28 * N[:, 2], .5, 1); rosto_ = X[:, 2] > .876; ao = np.where(rosto_, .42 + .58 * ao, ao); X = X * alt; X[:, 2] += z0
    return Baked(X, N, np.c_[C, ao], np.c_[B, np.zeros(len(B)), np.full(len(B), KIND['holofote'] / 255), np.zeros(len(B))], I.ravel().astype(np.uint32))
