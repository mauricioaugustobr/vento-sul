"""Christ the Redeemer, for the hill of Guanabela: a figure thirty metres tall in soapstone, arms opened over the city. Sculpted here from scratch as a signed distance field (x left, y up, z forward, one unit = the height of the figure): body and cloak, wide sleeves hanging from the arms, the hands and the head apart and finer."""
import math
import numpy as np
from scipy.interpolate import PchipInterpolator as Pc
import sdf as S
from vslib import Baked, KIND, ambient
from feira import tint, step

lerp = lambda a, b, t: a + (b - a) * t
prega = lambda t: np.abs(np.sin(np.pi * t))  # a tube of cloth for every unit of t: round crest, sharp valley
_Y = [0, .035, .12, .30, .46, .60, .72, .80, .84, .87]
W_, D_ = Pc(_Y, [.101, .096, .089, .083, .080, .075, .079, .082, .066, .034]), Pc(_Y, [.083, .077, .070, .065, .063, .059, .062, .058, .046, .030])
_X = [0, .05, .09, .14, .20, .28, .372]
TOPO, BAIXO = Pc(_X, [.862, .852, .842, .836, .832, .828, .823]), Pc(_X, [.52, .545, .600, .662, .700, .724, .738])
CAB, CH = (0, .868, .010), .126  # chin and height of the head


def corpo(p):
    x, y, z = p.T; yc = np.clip(y, 0, .87); w, d = W_(yc), D_(yc); a = np.arctan2(x / w, z / d); k0 = np.hypot(x / w, z / d); e = k0 * (k0 - 1) / (np.hypot(x / w ** 2, z / d ** 2) + 1e-9); fr = np.cos(a); tras = step(.10, -.30, fr); n = S.noise(p, 7, 3)
    # the tunic: long upright folds, wider and deeper towards the hem
    ph = a * 23 / (2 * math.pi) + .34 * np.sin(3 * a + 1.2) + .22 * np.sin(5.3 * a + 6 * y) + .20 * n; amp = .0030 + .0068 * step(.66, .20, y); tun = amp * prega(ph) + .0024 * step(.40, .10, y) * prega(ph * 2.1 + .4); leque = np.arctan2(x, np.maximum(y - .36, .05)) * 15 + .5 + .25 * n; tun = lerp(tun, .0042 * prega(leque) * step(.86, .80, y), step(.52, .60, y) * step(.0, .35, fr))
    # the cloak: over the back to the ankles, round the right hip and up across the front to the left arm, whence one end falls straight
    sa = np.sin(a); alto = lerp(.585 + .125 * sa, .97, tras); cai = step(.52, .66, sa) * (1 - tras); pe = lerp(lerp(.255 + .115 * sa + .012 * np.sin(4 * a), .085, cai), .070, tras); dentro = step(-.005, .005, y - pe) * step(-.005, .005, alto - y); t = np.clip((y - pe) / np.maximum(alto - pe, .02), 0, 1.2)
    lado = 6.6 * t + .75 * np.sin(1.7 * a + .4 + 2.2 * t) + .40 * n; junta = lerp(.50, 1.1, step(-.9, .8, sa)); cf = lerp(lerp(prega(lado), prega(ph * .9 + .3), cai), prega(ph * .72 + .2), tras); man = .0085 + lerp(.0072 * lerp(junta, 1.1, cai), .0085, tras) * cf + .0016 * (1 - tras) * (1 - cai) * prega(lado * 2.3 + .8 * np.sin(3 * a)) + .0030 * np.exp(-((t - .985) / .03) ** 2)
    e = e - lerp(tun, man, dentro) - .0016 * n; e = S.smax(e, -y, .004); return S.smax(e, y - .868, .010)


def mangas(p):
    ax, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; q = np.c_[ax, y, z]; xc = np.clip(ax, 0, .372); top, bot = TOPO(xc), BAIXO(xc) + .0045 * np.sin(44 * xc + 1) * step(.10, .16, xc); s = np.clip((top - y) / (top - bot), 0, 1); n = S.noise(p, 8, 5); perto = step(.18, .05, xc)
    # cloth hanging from the arm: its folds start together at the wrist and open towards the body
    h = lerp(.0275, .0165, step(.10, .75, s)) + .026 * perto * (1 - .4 * s) + (.0030 + .0062 * step(.12, .55, s)) * prega(4.6 * s ** .85 + .22 * n + .25 * np.sin(9 * xc)) * step(.02, .16, s); zc = .003 + .004 * np.sin(7 * xc) * s
    folha = S.smax(np.abs(z - zc) - h, S.smax(y - top + .004, bot - y, .012), .020); braco = S.chain(q, [(.045, .816, 0), (.12, .806, .001), (.24, .802, .002), (.372, .796, .003)], [.040, .0325, .0285, .0250], .02); m = S.smin(folha, braco, .016); m = S.smax(m, ax - .3725 - .010 * s, .004)
    oco = S.smax(np.abs(z - zc) - np.maximum(h - .0085, .0045), S.smax(y - top + .0135, bot + .0095 - y, .006), .008); oco = np.maximum(oco, .335 - ax); return S.smax(m, -oco, .003)


def tronco(p):
    ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; d = S.union([corpo(p), mangas(p)], .022); d = S.union([d, S.cone(p, (0, .835, -.002), (0, .888, .008), .031, .025)], .014); gola = S.chain(ax, [(.047, .858, -.020), (.044, .853, .012), (.033, .837, .036), (.016, .824, .0500), (0, .820, .0530)], [.0085, .0090, .0085, .0080, .0078], .006); d = S.union([d, gola], .005)
    pes = S.union([S.ell(ax, (.031, .008, .084), (.0150, .0105, .0250))] + [S.ell(ax, (.0205 + .0062 * i, .0065, .1045 - .0024 * i), (.0036, .0052, .0078)) for i in range(5)], .004); return S.smax(S.union([d, pes], .003), -p[:, 1], .001)


def mao(p):
    q = np.c_[np.abs(p[:, 0]), p[:, 1:]]; d = S.union([S.cone(q, (.345, .797, .003), (.384, .800, .003), .0150, .0140), S.box(q, (.402, .7995, .0035), (.0215, .0205, .0085), .0080)], .012); D = []
    for i, (y0, y1, l) in enumerate(((.8158, .8180, .0415), (.8052, .8064, .0465), (.7946, .7944, .0430), (.7842, .7822, .0345))): x0 = .4185 - .0012 * i; D.append(S.chain(q, [(x0, y0, .0030), (x0 + l * .45, lerp(y0, y1, .5), .0022), (x0 + l * .78, lerp(y0, y1, .8), .0052), (x0 + l, y1, .0098)], [.0060, .0053, .0047, .0038], .0012))
    d = S.smin(d, S.union(D, .0008), .0035); pol = S.chain(q, [(.389, .8130, .0070), (.4035, .8300, .0115), (.4165, .8395, .0140), (.4270, .8445, .0150)], [.0090, .0068, .0056, .0040], .002); d = S.smin(d, pol, .006); return d - .0009 * np.exp(-((q[:, 2] - .0135) / .004) ** 2) * prega(q[:, 0] * 60 + q[:, 1] * 30) * step(.39, .40, q[:, 0]) * step(.425, .415, q[:, 0]) * .5


def _local(p): q = S.rot(p, (0, .875, 0), 'x', 11); q = S.rot(q, (0, .875, 0), 'z', -2.5); return (q - np.array(CAB)) / CH


def rosto(u):
    """The head in its own units: chin at 0, crown at 1."""
    a = np.c_[np.abs(u[:, 0]), u[:, 1:]]; x, y, z = a.T; f = S.union([S.ell(u, (0, .62, -.03), (.325, .37, .40)), S.ell(u, (0, .40, .085), (.262, .36, .275)), S.ell(u, (0, .13, .16), (.150, .12, .140))], .10); f = S.union([f, S.ell(a, (.165, .405, .235), (.085, .060, .070))], .09)
    f = S.smax(f, -S.ell(a, (.128, .520, .412), (.086, .046, .080)), .055); f = S.union([f, S.chain(a, [(.030, .592, .345), (.120, .612, .335), (.225, .568, .235)], [.026, .029, .020], .02)], .045)  # sockets under a straight brow
    olho = S.ell(a, (.126, .512, .284), (.074, .044, .056)); palp = S.smax(S.ell(a, (.126, .512, .283), (.085, .056, .068)), .497 + .10 * np.abs(x - .126) - y, .006); f = S.union([S.smin(f, olho, .010), palp], .006); f = S.union([f, S.chain(a, [(.060, .478, .322), (.126, .464, .326), (.190, .480, .285)], [.010, .012, .009], .01)], .015)
    f = S.union([f, S.cone(u, (0, .580, .342), (0, .385, .436), .024, .033), S.ell(u, (0, .366, .448), (.034, .032, .036))], .030); f = S.union([f, S.ell(a, (.038, .352, .404), (.026, .024, .036))], .016); f = S.smax(f, -S.ell(a, (.023, .328, .420), (.014, .012, .020)), .008)
    f = S.union([f, S.ell(u, (0, .270, .290), (.120, .125, .112))], .05); f = S.union([f, S.ell(u, (0, .2665, .392), (.064, .0175, .021)), S.ell(u, (0, .2270, .387), (.052, .0190, .022))], .008); f = S.smax(f, -S.chain(a, [(0, .2475, .4195), (.040, .2490, .410), (.074, .2440, .384)], [.0042, .0040, .0030], .003), .006)
    fio = .0075 * prega(np.arctan2(x, z - .02) * 9 + 1.3 * np.sin(6 * y) + .8 * S.noise(u, 5, 7)); bi = S.chain(a, [(.008, .312, .404), (.055, .296, .398), (.105, .250, .362), (.140, .180, .305)], [.018, .024, .026, .014], .015); ba = S.union([S.chain(a, [(.262, .43, .060), (.245, .27, .115), (.185, .130, .200), (.070, .055, .290)], [.040, .062, .078, .080], .05), S.chain(a, [(.055, .10, .310), (.050, -.02, .305), (.040, -.125, .270)], [.075, .065, .022], .04)], .05); ba = S.union([ba, S.ell(a, (.098, .205, .325), (.050, .060, .058))], .03); ba = S.smax(ba, -S.ell(u, (0, .250, .405), (.070, .036, .040)), .015)
    f = S.union([f, ba - fio, bi - .5 * fio], .014)
    # hair parted in the middle, over the ears and down on the shoulders
    casco = S.smax(S.ell(u, (0, .635, -.055), (.362, .372, .425)), -S.ell(u, (0, .405, .400), (.268, .445, .330)), .04); me = S.chain(a, [(.010, .925, .185), (.105, .880, .258), (.222, .785, .245), (.298, .610, .175), (.330, .400, .110), (.348, .180, .065), (.342, -.040, .062), (.310, -.225, .092)], [.046, .048, .058, .070, .080, .088, .080, .036], .04); nuca = S.chain(u, [(0, .62, -.30), (0, .25, -.33), (0, -.10, -.27), (0, -.24, -.22)], [.24, .24, .20, .10], .08); larg = S.chain(a, [(.17, .5, -.24), (.20, .15, -.24), (.21, -.16, -.16)], [.17, .18, .10], .08)
    g_ = S.noise(u, 4, 9); fl = np.sqrt((x / .268) ** 2 + (np.maximum(y - .405, 0) / .445) ** 2 + ((z - .40) / .33) ** 2); lat = np.arctan2(x, z + .06); mech = .0125 * prega(lat * 8.5 + .40 * np.sin(8 * y + 1.5 * x) + .35 * g_) + .005 * prega(lat * 19 + .8 * np.sin(8 * y)); topo = .0090 * prega(fl * 7.5 + .22 * g_ + .16 * np.sin(7 * y)) + .0035 * prega(fl * 17 + .3 * np.sin(9 * y)); fi = lerp(mech, topo, np.maximum(step(.45, .75, y), step(1.75, 1.35, fl))); cab = S.union([casco - fi, me - fi, nuca - mech, larg - mech], .04); cab = S.smax(cab, -S.cone(u, (0, 1.020, .26), (0, 1.030, -.30), .018, .016), .016); return S.union([f, cab], .008)


def coracao(p):
    q = np.c_[np.abs(p[:, 0]), p[:, 1:]]; return S.union([S.ell(q, (.0062, .7560, .0665), (.0088, .0094, .0066)), S.cone(p, (0, .7520, .0662), (0, .7375, .0652), .0100, .0022)], .0045)


def cabeca(p): u = _local(p); pesc = S.cone(p, (0, .850, 0), (0, .900, .010), .026, .025); return S.union([rosto(u) * CH, pesc], .006)


_M = {}
def _malha(k):
    if k not in _M: f, lo, hi, v = PARTES[k][:4]; V, F = S.mesh(f, lo, hi, v); _M[k] = V.astype(np.float32), F.astype(np.int32)
    return _M[k]


PARTES = {  # field, box, size of the grid, triangles for each level, step for the normals
    'tronco': (tronco, (-.392, -.006, -.112), (.392, .905, .122), .0029, (30000, 6400, 1000), .0022), 'cabeca': (cabeca, (-.062, .815, -.062), (.062, 1.012, .092), .00125, (15000, 2600, 300), .0009),
    'coracao': (coracao, (-.024, .724, .050), (.024, .776, .082), .0010, (700, 160, 24), .0008), 'mao_e': (mao, (.340, .765, -.020), (.476, .856, .028), .00115, (3200, 620, 80), .0008), 'mao_d': (mao, (-.476, .765, -.020), (-.340, .856, .028), .00115, (3200, 620, 80), .0008)}


def figura(L, alt, z0):
    """The whole figure, alt metres tall, standing at height z0; front is -Y as in every other model."""
    import fast_simplification as FS; from mathutils.bvhtree import BVHTree; X, N, C, B, I = [], [], [], [], []; o = 0
    for k, (f, lo, hi, v, tris, h) in PARTES.items():
        V, F = _malha(k); V, F = FS.simplify(V, F, target_count=tris[L], agg=5 if L < 2 else 7); V = V.astype(float); n = S.grad(f, V, h if L < 2 else h * 3); y = V[:, 1]; g = S.noise(V, 5, 2); m = S.noise(V, 42, 6); r = S.noise(np.c_[V[:, 0] * 30, y * 2.2, V[:, 2] * 30], 1, 4)
        c = tint('c2c4b7', (.5 + .5 * g, 'b3b6a7'), (.45 * step(.05, .9, r) * step(.5, -.2, n[:, 1]), '959989'), (.35 * step(.1, .9, m), 'cfcfc3'), (step(.3, .95, n[:, 1]) * .35, 'a3a696')); X.append(np.c_[V[:, 0], -V[:, 2], V[:, 1]]); N.append(np.c_[n[:, 0], -n[:, 2], n[:, 1]]); C.append(np.clip(c, 0, 1)); B.append(np.full(len(V), .74)); I.append(F + o); o += len(V)
    X, N, C, B, I = np.concatenate(X), np.concatenate(N), np.concatenate(C), np.concatenate(B), np.concatenate(I); ao = ambient(X, N, BVHTree.FromPolygons([tuple(q) for q in X], [tuple(int(k) for k in q) for q in I]), 30, .11, 0.) if L < 2 else np.clip(.72 + .28 * N[:, 2], .5, 1); rosto_ = X[:, 2] > .872; ao = np.where(rosto_, .42 + .58 * ao, ao); X = X * alt; X[:, 2] += z0
    return Baked(X, N, np.c_[C, ao], np.c_[B, np.zeros(len(B)), np.full(len(B), KIND['holofote'] / 255), np.zeros(len(B))], I.ravel().astype(np.uint32))
