"""The statues of Brazil, sculpted after the real ones: pose, clothes, what each hand holds, proportions and pedestals follow photographs of the monuments. Fields of distance (x left, y up, z forward, one unit = the height of the figure); large bodies, heads and hands are meshed apart, each as fine as it needs."""
import math
import numpy as np
from scipy.interpolate import PchipInterpolator as Pc
import sdf as S
from vslib import Baked, KIND, ambient
from feira import tint, step
from cristo import lerp, prega

TAU = 2 * math.pi; _M = {}
v3 = lambda *a: np.array(a, float)


def talha(nome, partes, L, alt, z0=0., look=None, kind='holofote', metal=0., rug=.62, ao_d=.10, liso=1., at=(0, 0), yaw=0., rot=None):
    """partes: name -> (field, low corner, high corner, grid, triangles per level, step for normals). Returns the baked figure, alt metres tall, feet at z0."""
    import fast_simplification as FS; from mathutils.bvhtree import BVHTree; X, N, C, I, o = [], [], [], [], 0
    for k, (f, lo, hi, v, tris, h) in partes.items():
        if (nome, k) not in _M: V, F = S.mesh(f, lo, hi, v); _M[nome, k] = V.astype(np.float32), F.astype(np.int32)
        V, F = _M[nome, k]; V, F = FS.simplify(V, F, target_count=tris[L], agg=5 if L < 2 else 7); V = V.astype(float); n = S.grad(f, V, h if L < 2 else h * 3); X.append(np.c_[V[:, 0], -V[:, 2], V[:, 1]]); N.append(np.c_[n[:, 0], -n[:, 2], n[:, 1]]); C.append(np.clip(look(V, n, k), 0, 1)); I.append(F + o); o += len(V)
    X, N, C, I = np.concatenate(X), np.concatenate(N), np.concatenate(C), np.concatenate(I); ao = ambient(X, N, BVHTree.FromPolygons([tuple(q) for q in X], [tuple(int(k) for k in q) for q in I]), 30, ao_d, 0.) if L < 2 else np.clip(.72 + .28 * N[:, 2], .5, 1)
    if yaw: c, s = math.cos(yaw), math.sin(yaw); R = np.array(((c, -s, 0), (s, c, 0), (0, 0, 1))); X, N = X @ R.T, N @ R.T
    if rot is not None: R = np.array(rot, float); m = np.array((0, 0, .5)); X, N = (X - m) @ R.T + m, N @ R.T
    X = X * alt + (at[0], at[1], z0); n = len(X); return Baked(X, N, np.c_[C, ao], np.c_[np.full(n, rug), np.full(n, metal), np.full(n, KIND[kind] / 255), np.full(n, liso)], I.ravel().astype(np.uint32))


def junta(*B):
    """Several baked figures in one."""
    B = [q for q in B if q is not None]; o = 0; I = []
    for q in B: I.append(q.idx + o); o += len(q.pos)
    return Baked(*[np.concatenate([getattr(q, k) for q in B]) for k in ('pos', 'nrm', 'col', 'pbr')], np.concatenate(I).astype(np.uint32))


# ------------------------------------------------------------------ colours
def pedra(a='e9e8e2', b='d8d6cc', c='a9a698'):
    def f(p, n, k): g = S.noise(p, 5, 2); r = S.noise(np.c_[p[:, 0] * 30, p[:, 1] * 2.2, p[:, 2] * 30], 1, 4); return tint(a, (.5 + .5 * g, b), (.30 * step(.05, .9, r) * step(.6, -.2, n[:, 1]), c), (step(.3, .95, n[:, 1]) * .30, c))
    return f


def bronze(a='4a3f33', b='5d6a58', c='2c2620'):
    def f(p, n, k): g = S.noise(p, 7, 2); r = S.noise(np.c_[p[:, 0] * 26, p[:, 1] * 2.4, p[:, 2] * 26], 1, 4); return tint(a, (.5 + .5 * g, c), (.55 * step(.0, .9, r) * step(.75, -.1, n[:, 1]), b), (step(.4, .95, n[:, 1]) * .55, b))
    return f


# ------------------------------------------------------------------ anatomy
def local(p, c, e, rx=0., ry=0., rz=0., piv=None):
    """Head space of a figure: chin at 0, crown at 1; c the chin, e the height of the head, turned round the neck."""
    q = p; piv = piv or (c[0], c[1], c[2] - .1 * e)
    for ax, d in (('y', ry), ('x', rx), ('z', rz)): q = S.rot(q, piv, ax, d) if d else q
    return (q - v3(*c)) / e


def face(u, larg=1., labio=1., velho=0.):
    """Skull and face without hair: brow, lidded eyes, nose, closed mouth. velho: sagging cheeks and folds."""
    a = np.c_[np.abs(u[:, 0]) / larg, u[:, 1:]]; x, y, z = a.T; w = np.c_[u[:, 0] / larg, u[:, 1:]]; f = S.union([S.ell(w, (0, .62, -.03), (.325, .37, .40)), S.ell(w, (0, .40, .085), (.262, .36, .275)), S.ell(w, (0, .13, .16), (.150 + .05 * velho, .12, .140))], .10); f = S.union([f, S.ell(a, (.165, .405, .235), (.085, .060, .070))], .09)
    f = S.smax(f, -S.ell(a, (.128, .520, .412), (.086, .046, .080)), .055); f = S.union([f, S.chain(a, [(.030, .592, .345), (.120, .612 - .012 * velho, .335), (.225, .568, .235)], [.026, .029 + .006 * velho, .020], .02)], .045)
    olho = S.ell(a, (.126, .512, .284), (.074, .044, .056)); palp = S.smax(S.ell(a, (.126, .512, .283), (.085, .056, .068)), .515 + .10 * np.abs(x - .126) - y, .006); f = S.union([S.smin(f, olho, .010), palp], .006); f = S.union([f, S.chain(a, [(.060, .478, .322), (.126, .464, .326), (.190, .480, .285)], [.010, .012, .009], .01)], .015)
    f = S.union([f, S.cone(w, (0, .580, .342), (0, .385, .436), .024 + .004 * velho, .033 + .007 * velho), S.ell(w, (0, .366, .448), (.034 + .008 * velho, .032, .036))], .030); f = S.union([f, S.ell(a, (.038 + .008 * velho, .352, .404), (.026, .024, .036))], .016); f = S.smax(f, -S.ell(a, (.023, .328, .420), (.014, .012, .020)), .008)
    f = S.union([f, S.ell(w, (0, .262, .280 - .006 * velho), (.120, .125, .110 - .004 * velho))], .05); f = S.union([f, S.ell(w, (0, .2660, .392 - .016 * velho), (.062 + .018 * velho, .0160 * labio, .020 - .006 * velho)), S.ell(w, (0, .2280, .388 - .016 * velho), (.052 + .020 * velho, .0190 * labio, .021 - .006 * velho))], .008); f = S.smax(f, -S.chain(a, [(0, .2475, .4195 - .018 * velho), (.040, .2482 - .003 * velho, .410 - .018 * velho), (.076 + .018 * velho, .2430 - .022 * velho, .384 - .022 * velho)], [.0042, .0040, .0030], .003), .006)
    if velho: f = S.union([f, S.ell(a, (.165, .225, .165), (.088, .115, .112))], .07); f = S.smax(f, -S.chain(a, [(.060, .365, .420), (.105, .290, .385), (.118, .215, .345)], [.010, .012, .007], .01), .022); f = S.smax(f, -S.chain(a, [(.055, .440, .372), (.125, .428, .362), (.190, .452, .300)], [.006, .007, .005], .008), .016); f = S.smax(f, -S.chain(a, [(0, .720, .392), (.100, .728, .372), (.18, .715, .322)], [.005, .005, .003], .006), .014)
    return f * min(1, larg)


def orelha(u, t=1., ab=.35, larg=1.):
    """Ears; ab: how far they stand off."""
    a = np.c_[np.abs(u[:, 0]) / larg, u[:, 1:]]; q = S.rot(a, (.300, .47, .0), 'y', -math.degrees(ab)); d = S.ell(q, (.322, .475, -.035), (.026, .100 * t, .066 * t)); d = S.smax(d, -S.ell(q, (.352, .485, -.022), (.022, .064 * t, .040 * t)), .016); return S.union([d, S.ell(q, (.322, .388, -.010), (.022, .030, .028))], .015)


def mao(p, pulso, d, n, e=1., aberta=.0, curva=.35, lado=1):
    """A hand: from the wrist along d, palm facing n; e: size (1 = a hand .108 long); curva: how far the fingers bend towards the palm; lado: which side the thumb is."""
    d = v3(*d); d /= np.linalg.norm(d); n = v3(*n); n = n - d * (n @ d); n /= np.linalg.norm(n); s = np.cross(d, n) * lado; q = (p - v3(*pulso)) @ np.c_[d, s, n] / e  # u along the fingers, w towards the thumb, h towards the palm
    D = [S.cone(q, (-.012, 0, 0), (.022, 0, 0), .0150, .0145), S.box(q, (.040, .0, .0005), (.0215, .0205, .0088), .0080)]; F = []
    for i, (w0, l) in enumerate(((.0158, .0415), (.0052, .0465), (-.0054, .0430), (-.0158, .0345))):
        w1 = w0 * (1 + 1.1 * aberta); P = [v3(.0565, w0, 0)]; a = 0.
        for k, g in enumerate((.42, .33, .27)): a += curva * (.55, 1.15, 1.0)[k]; P.append(P[-1] + l * g * v3(math.cos(a), (w1 - w0) / l, math.sin(a)))
        F.append(S.chain(q, [tuple(t) for t in P], [.0062, .0055, .0049, .0040], .0012))
    c = curva; pol = S.chain(q, [(.016, .0130, .003), (.034, .0270, .004 + .010 * c), (.049, .0350 - .010 * c, .006 + .022 * c), (.061, .0385 - .018 * c, .008 + .030 * c)], [.0092, .0070, .0058, .0042], .002); return S.smin(S.smin(S.union(D, .012), S.union(F, .0008), .0035), pol, .006) * e


def coluna(p, Y, W, D, zc=0.):
    """Body of cloth: half widths W and half depths D at the heights Y. Returns the field, the angle round it (0 in front, + to the left) and the height."""
    yc = np.clip(p[:, 1], Y[0], Y[-1]); w, d = Pc(Y, W)(yc), Pc(Y, D)(yc); z = p[:, 2] - (Pc(Y, zc)(yc) if hasattr(zc, '__len__') else zc); x = p[:, 0]; a = np.arctan2(x / w, z / d); k0 = np.hypot(x / w, z / d); return k0 * (k0 - 1) / (np.hypot(x / w ** 2, z / d ** 2) + 1e-9), a


# ------------------------------------------------------------------ Ceará: Father Cícero on the hill of the Horto
def _cic():
    Y = [0, .04, .15, .35, .55, .68, .755, .80, .835, .86]; W, D = [.196, .193, .180, .163, .156, .160, .156, .122, .072, .052], [.150, .147, .134, .120, .115, .119, .110, .092, .066, .050]
    bot = [(-.010, y) for y in np.linspace(.785, .075, 18)]
    def frente(y): return float(np.interp(y, Y, D))
    def corpo(p):
        x, y, z = p.T; d, a = coluna(p, Y, W, D); n = S.noise(p, 6, 3); fr = np.cos(a); d = d - (.0014 + .0085 * step(.52, .06, y)) * prega(a * 13 / TAU + .30 * np.sin(2 * a + 1) + .25 * n) - .0015 * n
        ax = np.c_[np.abs(x), y, z]; d = S.union([d, S.ell(ax, (.138, .752, -.004), (.058, .052, .062))], .035); d = S.smin(d, S.box(p, (-.022, .43, .070), (.0035, .36, .072), .003), .010)  # the edge of the cassock runs down beside the buttons
        gola = S.smax(S.cone(p, (0, .795, -.002), (0, .862, .008), .070, .057), -S.cone(p, (0, .845, .006), (0, .90, .010), .049, .049), .004); gola = S.smax(gola, -S.box(p, (0, .852, .075), (.006, .030, .040), .004), .006); d = S.union([d, gola], .006)
        bx = np.maximum(np.abs(x - .070) - .027, np.abs(y - .668) - .031); d = d - step(.02, .06, z) * (.0016 * step(.0015, -.0015, bx) + .0014 * np.exp(-(bx / .0022) ** 2) + .0016 * step(.0014, .0, np.abs(y - .690)) * step(.0, -.002, bx))
        # right arm bent, its fist on the stick; left arm down, holding the hat
        ra = S.chain(p, [(-.150, .752, -.004), (-.212, .610, .028), (-.150, .672, .118), (-.118, .702, .148)], [.056, .054, .045, .037], .035); la = S.chain(p, [(.150, .752, -.004), (.214, .590, .012), (.204, .455, .070), (.198, .430, .082)], [.056, .052, .042, .038], .035); r2 = .0016 * prega(S.noise(p, 15, 8) * 1.1 + 11 * y); d = S.union([d, ra - r2, la - r2], .022)
        d = S.union([d, S.cone(p, (.2025, .452, .072), (.1985, .432, .081), .0425, .0420)], .003)
        return S.smax(S.smax(d, -y, .004), y - .870, .004)
    def botoes(p): return S.union([S.ell(p, (x0, y0, frente(y0) + .0060 + .004 * step(.52, .06, np.array([y0]))[0]), (.0088, .0088, .0078)) for x0, y0 in bot], .001)
    def bengala(p):
        q = S.chain(p, [(-.098, .706, .176), (-.106, .400, .186), (-.112, .0, .194)], [.0165, .0150, .0165], .003); q = S.union([q, S.ell(p, (-.098, .712, .176), (.026, .020, .026))], .010); m = S.union([S.ell(p, (-.103, .712, .160), (.034, .025, .032))] + [S.chain(p, [(-.120 + .0145 * i, .728, .158), (-.119 + .0145 * i, .732, .184), (-.117 + .0140 * i, .708, .200), (-.114 + .0135 * i, .690, .196)], [.0100, .0098, .0090, .0076], .002) for i in range(4)], .006); pol = S.chain(p, [(-.074, .712, .150), (-.066, .706, .172), (-.074, .694, .188)], [.0115, .0100, .0080], .002); return S.union([q, S.smin(m, pol, .006), S.cone(p, (-.122, .700, .146), (-.108, .708, .158), .031, .026)], .004)
    HN = v3(.22, .10, .97); HN /= np.linalg.norm(HN); HU = v3(0, 1, 0) - HN * HN[1]; HU /= np.linalg.norm(HU); HS = np.cross(HU, HN); HC = v3(.186, .300, .150)
    def chapeu(p):
        q = (p - HC) @ np.c_[HS, HU, HN]; u, w, h = q.T; r = np.hypot(u / .120, w / .110); aba = (r - 1) * .10; cv = .046 * (u / .120) ** 2 * step(.35, 1., np.abs(u) / .12) + .012 * (u / .120) ** 2 - .016 * (w / .110) ** 2 + .006 * np.sin(3 * np.arctan2(w, u) + 1); aba = S.smax(aba, np.abs(h - cv) - .0052, .004); copa = S.ell(np.c_[u, w, h], (0, -.006, .008), (.0600, .0580, .0560)); copa = S.union([copa, S.ell(np.c_[u, w, h], (0, -.006, .010), (.0640, .0620, .0200))], .008); d = S.union([aba, copa], .010)
        P0 = v3(.1985, .432, .081); G = HC + HU * .092; m = S.union([S.cone(p, tuple(P0), tuple(P0 * .35 + G * .65 + HN * .012), .029, .027)] + [S.chain(p, [tuple(G + HS * s + HU * .030 + HN * .020), tuple(G + HS * s * 1.05 + HU * .006 + HN * .028), tuple(G + HS * s * 1.05 - HU * .020 + HN * .020)], [.0098, .0092, .0076], .002) for s in (-.024, -.0085, .007, .0215)], .006); return S.union([d, m], .003)
    CQ, E = (0, .832, .022), .170
    def cabeca(p):
        u = local(p, CQ, E, rx=5); a = np.c_[np.abs(u[:, 0]), u[:, 1:]]; x, y, z = a.T; f = face(u, 1.06, .72, 1.); f = S.union([f, orelha(u, 1.18, .62, 1.06)], .012); casco = S.smax(S.ell(u, (0, .625, -.060), (.372, .385, .425)), -S.ell(u, (0, .40, .42), (.33, .40, .36)), .03); casco = S.smax(casco, .20 + .32 * step(-.30, -.02, z) + .30 * step(.0, .24, z) - .05 * step(.10, .0, x) - y, .03); fio = .007 * prega(x * 26 + .6 * S.noise(u, 5, 3)) + .004 * prega(x * 57 + z * 6); f = S.union([f, casco - fio], .012); pesc = S.cone(p, (0, .80, .0), (0, .87, .016), .054, .050); return S.union([f * E, pesc], .012)
    return {'corpo': (corpo, (-.285, -.008, -.170), (.285, .885, .215), .0030, (24000, 5200, 760), .0020), 'botoes': (botoes, (-.026, .060, .100), (.010, .800, .185), .0015, (3400, 700, 40), .0010), 'bengala': (bengala, (-.170, -.010, .110), (-.050, .760, .225), .0019, (5200, 1100, 160), .0012), 'chapeu': (chapeu, (.050, .170, .060), (.325, .460, .260), .0019, (7000, 1500, 220), .0012), 'cabeca': (cabeca, (-.095, .800, -.085), (.095, 1.030, .120), .0015, (13000, 2400, 260), .0010)}


def cicero(L, alt, z0): return talha('cicero', _cic(), L, alt, z0, pedra('f1f0eb', 'e6e4dc', 'bdb8aa'), rug=.55, ao_d=.12)


# ------------------------------------------------------------------ Brasília: the Warriors, better known as the Candangos
def poli(p, V):
    """Signed distance to a closed polygon in the plane x, y."""
    V = np.asarray(V, float); d = np.full(len(p), 1e9); s = np.ones(len(p)); n = len(V); P = p[:, :2]
    for i in range(n): a, b = V[i], V[i - 1]; e = b - a; w = P - a; t = np.clip((w @ e) / (e @ e), 0, 1); q = w - t[:, None] * e; d = np.minimum(d, (q * q).sum(1)); c1, c2, c3 = P[:, 1] >= a[1], P[:, 1] < b[1], e[0] * w[:, 1] > e[1] * w[:, 0]; k = (c1 & c2 & c3) | (~c1 & ~c2 & ~c3); s = np.where(k, -s, s)
    return s * np.sqrt(d)


def curva(P, n=6):
    """Smooth closed outline through the points (Catmull-Rom)."""
    P = np.asarray(P, float); o = []
    for i in range(len(P)):
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % len(P)], P[(i + 2) % len(P)]
        for t in np.arange(n) / n: o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o)


# half of the group, in metres, from the notch between the two at the breast round by the arm, the head and the legs (x to the outside is negative)
CAND = [(.02, 6.78), (-.20, 6.74), (-.36, 6.86), (-.45, 7.16), (-.475, 7.48), (-.56, 7.48), (-.60, 7.14), (-.74, 6.88), (-1.02, 6.74), (-1.34, 6.70), (-1.52, 6.82), (-1.60, 7.10), (-1.60, 7.42), (-1.68, 7.66), (-1.78, 7.74), (-1.80, 7.60), (-1.755, 7.36), (-1.80, 7.02), (-1.88, 6.58), (-1.96, 6.16), (-1.90, 6.10), (-1.55, 6.24), (-1.16, 6.30), (-.86, 6.20), (-.68, 5.92), (-.58, 5.52), (-.56, 5.10), (-.64, 4.72), (-.80, 4.30), (-.90, 3.86), (-.99, 3.30), (-1.13, 2.64), (-1.31, 1.92), (-1.52, 1.14), (-1.71, .48), (-1.86, .20), (-2.16, .10), (-2.20, .0), (-1.40, .0), (-1.42, .10), (-1.58, .24), (-1.46, .66), (-1.24, 1.34), (-1.02, 2.06), (-.80, 2.78), (-.60, 3.42), (-.48, 3.60), (-.42, 3.20), (-.405, 2.40), (-.40, 1.50), (-.37, .66), (-.40, .24), (-.56, .10), (-.58, .0), (-.10, .0), (-.10, .10), (-.215, .24), (-.20, .80), (-.14, 1.60), (-.10, 2.50), (-.085, 3.30), (-.12, 4.00), (-.20, 4.60), (-.285, 5.10), (-.27, 5.52), (-.16, 5.84), (.02, 5.94)]


def _cand():
    e = 8.3; C = curva(CAND, 5); C2 = C * (-1, 1)
    def f(p):
        q = p * e; x, y, z = q.T; D = []
        for V, m in ((C, -1), (C2, 1)):
            d2 = poli(q, V); t = .165 + .06 * np.exp(-((y - 6.35) / .55) ** 2) + .05 * np.exp(-((y - 3.9) / .9) ** 2) - .05 * step(1.2, .2, y); D.append(S.smax(d2, np.abs(z - .02 * np.sin(y * .9 + m)) - t, .15)); cx = m * .515; h = S.ell(q, (cx, 7.72, 0), (.235, .285, .215)); D.append(S.smax(h, -S.ell(q, (cx + m * .015, 7.74, .20), (.085, .115, .30)), .05)); D.append(S.ell(q, (m * 1.72, 7.70, .03), (.10, .13, .12)))
        d = S.union(D, .06) - .010 * S.noise(q, 5.5, 3) - .004 * S.noise(q, 17, 5); return S.smax(d, -y, .02) / e
    def lancas(p): q = p * e; return S.union([S.cone(q, (-1.70, 8.30, .10), (-.95, .0, .16), .030, .034), S.cone(q, (1.71, 8.30, .10), (1.18, .0, .16), .030, .034)], .01) / e
    return {'dois': (f, (-.272, -.004, -.050), (.272, .972, .050), .0040, (20000, 5200, 900), .0026), 'lancas': (lancas, (-.215, -.004, .004), (.215, 1.008, .028), .0021, (900, 360, 60), .0012)}


def candangos(L, alt=8.3, z0=0.): return talha('candangos', _cand(), L, alt, z0, bronze('4a4036', '5f6656', '2c2620'), metal=.35, rug=.46, ao_d=.05)


# ------------------------------------------------------------------ robed figures
def tunica(p, Y, W, D, n=21, amp=.0062, seed=3, manto=None, zc=0., cinto=None):
    """A long robe with upright folds. manto = (upper edge on the right side, on the left, lower edge right, left, where one end falls straight or 0): a cloak that covers the back and is drawn across the front."""
    x, y, z = p.T; d, a = coluna(p, Y, W, D, zc); s_ = S.noise(p, 7, seed); fr = np.cos(a); topo = Y[-1]; ph = a * n / TAU + .34 * np.sin(3 * a + seed) + .22 * np.sin(5.3 * a + 6 * y) + .20 * s_; q = amp * (.35 + .95 * step(.62, .15, y)) * prega(ph) + .0024 * step(.42, .10, y) * prega(ph * 2.1 + .4); leque = np.arctan2(x, np.maximum(y - .36, .05)) * 15 + .5 + .25 * s_; q = lerp(q, .0042 * prega(leque) * step(topo - .02, topo - .09, y), step(.54, .62, y) * step(.0, .35, fr))
    if cinto: q = q * (1 - .75 * np.exp(-((y - cinto) / .022) ** 2)) - .007 * np.exp(-((y - cinto) / .020) ** 2) + .009 * np.exp(-((y - cinto) / .0065) ** 2)
    if manto:
        ur, ul, lr, ll, cai0 = manto; sa = np.sin(a); tras = step(.10, -.30, fr); alto = lerp((ur + ul) / 2 + (ul - ur) / 2 * sa, topo + .1, tras); cai = step(.52, .66, sa) * (1 - tras) * (1 if cai0 else 0); pe = lerp(lerp((lr + ll) / 2 + (ll - lr) / 2 * sa + .012 * np.sin(4 * a), cai0 or .1, cai), .075, tras); dentro = step(-.005, .005, y - pe) * step(-.005, .005, alto - y); t = np.clip((y - pe) / np.maximum(alto - pe, .02), 0, 1.2); lado = 6.6 * t + .75 * np.sin(1.7 * a + .4 + 2.2 * t) + .40 * s_
        cf = lerp(lerp(prega(lado), prega(ph * .9 + .3), cai), prega(ph * .72 + .2), tras); q = lerp(q, .0085 + lerp(.0072 * lerp(.5, 1.1, step(-.9, .8, sa)), .0085, tras) * cf + .0016 * (1 - tras) * (1 - cai) * prega(lado * 2.3 + .8 * np.sin(3 * a)) + .0032 * np.exp(-((t - .985) / .03) ** 2), dentro)
    d = d - q - .0014 * s_; return S.smax(S.smax(d, -y, .004), y - topo, .008)


def manga(p, J, R, larga=.0, n=5, seed=4):
    """A sleeved arm through the joints J; larga: how far the cloth hangs below the forearm."""
    d = S.chain(p, J, R, .03); s_ = S.noise(p, 9, seed)
    if larga: a, b = v3(*J[-2]), v3(*J[-1]); e = b - a; t = np.clip(((p - a) @ e) / (e @ e), 0, 1); c = a + t[:, None] * e; q = p - c; h = -q[:, 1]; lat = np.sqrt(np.maximum((q ** 2).sum(1) - h * h, 1e-9)); L_ = larga * (.45 + .55 * t); f = S.smax(lat - (.016 + .004 * prega(h * 70 + 2 * s_)), S.smax(h - L_, -h - .02, .006), .012); d = S.smin(d, S.smax(f, ((p - b) @ (e / np.linalg.norm(e))) - .004, .004), .018)
    q = p - v3(*J[1]); perto = np.exp(-(q ** 2).sum(1) / .0045); return d - (.0010 + .0024 * perto) * prega(((p - v3(*J[0])) @ v3(.5, .9, .8)) * 26 + 2.4 * s_) - .0012 * s_


def pescoco(p, a, b, r=.030): return S.cone(p, a, b, r * 1.12, r)


def cabelo_longo(u, sexo='m', seed=9, solto=0.):
    """Hair parted in the middle and down on the shoulders; 'f': gathered at the nape in soft waves."""
    a = np.c_[np.abs(u[:, 0]), u[:, 1:]]; x, y, z = a.T; g = S.noise(u, 4, seed); fl = np.sqrt((x / .268) ** 2 + (np.maximum(y - .405, 0) / .445) ** 2 + ((z - .40) / .33) ** 2); lat = np.arctan2(x, z + .06); casco = S.smax(S.ell(u, (0, .635, -.055), (.362, .378, .425)), -S.ell(u, (0, .405, .400), (.268, .445, .330)), .04)
    topo = .0095 * prega(fl * 7.5 + .22 * g + .16 * np.sin(7 * y)) + .0035 * prega(fl * 17 + .3 * np.sin(9 * y)); mech = .0125 * prega(lat * 8.5 + .40 * np.sin(8 * y + 1.5 * x) + .35 * g) + .005 * prega(lat * 19 + .8 * np.sin(8 * y))
    if sexo == 'm': me = S.chain(a, [(.010, .925, .185), (.105, .880, .258), (.222, .785, .245), (.298, .610, .175), (.330, .400, .110), (.348, .180, .065), (.342, -.040, .062), (.310, -.225, .092)], [.046, .048, .058, .070, .080, .088, .080, .036], .04); nuca = S.chain(u, [(0, .62, -.30), (0, .25, -.33), (0, -.10, -.27), (0, -.24, -.22)], [.24, .24, .20, .10], .08); return S.union([casco - lerp(mech, topo, step(.45, .75, y)), me - mech, nuca - mech], .04)
    me = S.chain(a, [(.012, .955, .20), (.120, .900, .275), (.245, .770, .245), (.318, .590, .150), (.325, .400, .040), (.250, .250, -.120)], [.050, .056, .070, .082, .090, .080], .04); coque = S.ell(u, (0, .30, -.40), (.200, .180, .170)); return S.union([casco - topo, me - topo, coque - mech * 1.3], .04)


def barba_cheia(u, comp=.0):
    a = np.c_[np.abs(u[:, 0]), u[:, 1:]]; x, y, z = a.T; fio = .0080 * prega(np.arctan2(x, z - .02) * 9 + 1.3 * np.sin(6 * y) + .8 * S.noise(u, 5, 7)); bi = S.chain(a, [(.008, .312, .404), (.055, .296, .398), (.105, .250, .362), (.140, .180, .305)], [.018, .024, .026, .014], .015); ba = S.union([S.chain(a, [(.262, .43, .060), (.245, .27, .115), (.185, .130, .200), (.070, .055, .290)], [.040, .062, .078, .080], .05), S.chain(a, [(.055, .10, .310), (.050, -.02 - comp * .5, .305), (.040, -.125 - comp, .270)], [.075, .065, .022], .04)], .05); ba = S.union([ba, S.ell(a, (.098, .205, .325), (.050, .060, .058))], .03); ba = S.smax(ba, -S.ell(u, (0, .250, .405), (.070, .036, .040)), .015); return S.union([ba - fio, bi - .5 * fio], .014)


# ------------------------------------------------------------------ Ouro Preto: Tiradentes in the robe of the condemned, hands tied behind his back
def _tira():
    Y = [0, .04, .14, .32, .47, .58, .70, .785, .82, .845]; W, D = [.108, .104, .097, .092, .092, .084, .094, .092, .062, .036], [.092, .088, .080, .074, .074, .068, .070, .060, .048, .034]
    def corpo(p):
        d = tunica(p, Y, W, D, 19, .0068, 5, None, 0., .585); D_ = []
        for s in (-1, 1): D_.append(manga(p, [(s * .092, .790, -.004), (s * .150, .655, -.040), (s * .060, .545, -.108), (s * .022, .528, -.116)], [.044, .038, .031, .026], .0, 5, 4 + s))
        d = S.union([d] + D_, .016); d = S.union([d] + [S.cone(p, (s * .046, .537, -.112), (s * .008, .520, -.118), .021, .019) for s in (-1, 1)] + [S.ell(p, (s * .012, .498, -.112), (.022, .030, .016)) for s in (-1, 1)], .006)
        q = p - v3(0, .533, -.112); no = np.abs(np.hypot(np.hypot(q[:, 0] / 1.5, q[:, 2]) - .030, q[:, 1] - .004 * np.sin(q[:, 0] * 90))) - .0062; d = S.smin(d, no, .003)
        # the noose round his neck, its end down the breast; the knot of the cord at the waist
        g = p - v3(0, .838, .004); laco = np.hypot(np.hypot(g[:, 0] / 1.12, g[:, 2]) - .044, g[:, 1] + .30 * np.maximum(g[:, 2], 0)) - .0066; ponta = S.chain(p, [(.004, .815, .050), (.010, .765, .068), (.004, .690, .078), (.012, .600, .078)], [.0066, .0064, .0062, .0060], .003); fio = S.union([S.chain(p, [(-.012, .585, .074), (-.020, .500, .084), (-.016, .400, .090)], [.0066, .0060, .0074], .003), S.ell(p, (-.010, .585, .076), (.012, .012, .010))], .004); d = S.union([d, laco, ponta, fio], .0025)
        pes = S.union([S.ell(np.c_[np.abs(p[:, 0]), p[:, 1:]], (.036, .010, .096), (.019, .013, .034))], .004); return S.smax(S.union([d, pescoco(p, (0, .82, -.004), (0, .872, .006), .034), pes], .008), -p[:, 1], .002)
    def cabeca(p): u = local(p, (0, .862, .012), .138, rx=-6); return S.union([S.union([face(u, 1., .9), barba_cheia(u, .05), cabelo_longo(u)], .010) * .138, pescoco(p, (0, .835, -.002), (0, .885, .006), .033)], .006)
    return {'corpo': (corpo, (-.215, -.006, -.180), (.215, .890, .150), .0031, (13000, 3000, 420), .0020), 'cabeca': (cabeca, (-.075, .800, -.080), (.075, 1.018, .110), .0014, (7000, 1500, 160), .0009)}


def tiradentes(L, alt, z0): return talha('tiradentes', _tira(), L, alt, z0, bronze('75614a', '7f8a74', '4a3d30'), metal=.25, rug=.5)


# ------------------------------------------------------------------ the four virtues on the balustrade of the old town hall, in stone
def _virt(k):
    Y = [0, .04, .14, .30, .45, .58, .68, .775, .81, .842]; W, D = [.112, .108, .101, .096, .096, .074, .086, .086, .060, .034], [.098, .094, .086, .080, .078, .062, .072, .058, .046, .032]; s = 1 if k % 2 else -1
    mr = [((.090, .785, 0), (.158, .665, .030), (.170, .760, .105), (.172, .800, .112)), ((.090, .785, 0), (.150, .650, .020), (.120, .600, .118), (.095, .598, .138)), ((.090, .785, 0), (.155, .660, .020), (.130, .705, .120), (.112, .722, .140)), ((.090, .785, 0), (.150, .640, .010), (.170, .520, .050), (.172, .495, .058))][k]
    ml = [((-.090, .785, 0), (-.152, .650, .005), (-.180, .530, .055), (-.182, .505, .062)), ((-.090, .785, 0), (-.150, .650, .020), (-.150, .735, .110), (-.146, .765, .124)), ((-.090, .785, 0), (-.150, .645, .020), (-.112, .575, .112), (-.088, .568, .134)), ((-.090, .785, 0), (-.150, .650, .020), (-.090, .600, .120), (-.062, .602, .138))][k]
    def corpo(p):
        d = tunica(p, Y, W, D, 21, .0064, 11 + k, (.50, .64, .20, .36, .10) if s > 0 else (.64, .50, .36, .20, 0), 0., .605); d = S.union([d] + [S.ell(np.c_[np.abs(p[:, 0]), p[:, 1:]], (.038, .728, .052), (.034, .034, .026))], .022); d = S.union([d] + [manga(p, list(m[:3]) + [m[3]], [.040, .034, .026, .022], .030, 4, 6 + k) for m in (mr, ml)], .015); O = []
        for m in (mr, ml): u = v3(*m[3]) - v3(*m[2]); O.append(S.ell(p, tuple(v3(*m[3]) + u / np.linalg.norm(u) * .018), (.020, .022, .020)))
        a, b = v3(*mr[3]), v3(*ml[3])
        if k == 0: # justice: scales lifted in her left hand, the sword down in the right
            t = a + (0, .012, .012); O += [S.cone(p, tuple(t + (0, -.02, 0)), tuple(t + (0, .045, 0)), .006, .006), S.cone(p, tuple(t + (-.075, .03, .01)), tuple(t + (.075, .03, .01)), .0055, .0055)] + [S.union([S.cone(p, tuple(t + (e * .072, .03, .01)), tuple(t + (e * .072 + q, -.055, .01)), .003, .003) for q in (-.022, .022)] + [S.smax(S.ell(p, tuple(t + (e * .072, -.055, .01)), (.032, .016, .032)), p[:, 1] - (t[1] - .055), .003)], .003) for e in (-1, 1)]; O += [S.box(p, tuple(b + (0, -.255, .012)), (.0085, .235, .004), .003), S.box(p, tuple(b + (0, -.020, .012)), (.040, .006, .007), .003), S.ell(p, tuple(b + (0, .040, .010)), (.011, .013, .011))]
        if k == 1: # temperance pours from one jug into the other
            for c, r, inc in ((b + (.012, .012, .015), .034, 40), (a + (-.010, .0, .012), .036, 0)): q = S.rot(p, tuple(c), 'z', -inc); O.append(S.union([S.ell(q, tuple(c), (r, r * 1.25, r)), S.cone(q, tuple(c + (0, r, 0)), tuple(c + (0, r * 2.1, 0)), r * .42, r * .62)], .012))
        if k == 2: # prudence: a mirror and the serpent
            t = a + (0, .035, .012); O += [S.ell(p, tuple(t + (0, .030, 0)), (.040, .050, .008)), S.cone(p, tuple(t + (0, -.045, 0)), tuple(t), .0065, .0065), S.chain(p, [tuple(b + v3(.030 * math.cos(w), -.10 + .016 * i, .022 * math.sin(w) + .008)) for i, w in enumerate(np.linspace(0, 11, 13))] + [tuple(b + (.03, .13, .04))], [.007] * 13 + [.012], .003)]
        if k == 3: # fortitude and her broken column
            O += [S.smax(np.hypot(p[:, 0] - .182, p[:, 2] - .060) - .040 - .0028 * prega(np.arctan2(p[:, 0] - .182, p[:, 2] - .060) * 10 / math.pi), np.maximum(p[:, 1] - .470 - .02 * np.sin(p[:, 0] * 80), -p[:, 1]), .004), S.box(p, (.182, .020, .060), (.052, .020, .052), .004)]
        return S.smax(S.union([d, S.union(O, .004), pescoco(p, (0, .81, -.004), (0, .872, .008), .030)], .008), -p[:, 1], .002)
    def cabeca(p):
        u = local(p, (0, .862, .014), .136, rx=4, ry=(-12, 14, 16, -10)[k], rz=(3, -4, 0, 0)[k]); f = S.union([face(u, .96, 1.15), cabelo_longo(u, 'f', 9 + k)], .010)
        if k == 0: x, y, z = u.T; f = S.smin(f, S.smax(S.ell(u, (0, .55, -.02), (.360, .40, .425)), np.abs(y - .525 - .04 * z) - .060, .012), .008)
        if k == 3: f = S.smin(f, S.smax(S.ell(u, (0, .66, -.05), (.400, .420, .465)), .64 + .30 * u[:, 2] - u[:, 1], .02), .010); f = S.smin(f, S.chain(u, [(0, 1.06, .26), (0, 1.20, .02), (0, 1.12, -.30), (0, .84, -.50)], [.030, .060, .060, .030], .03), .02)
        return S.union([f * .136, pescoco(p, (0, .835, -.002), (0, .885, .008), .029)], .006)
    return {'corpo': (corpo, (-.285, -.006, -.130), (.285, .905, .215), .0036, (5200, 1300, 220), .0022), 'cabeca': (cabeca, (-.080, .810, -.090), (.080, 1.050, .105), .0017, (2600, 500, 80), .0010)}


def virtude(k, L, alt, z0, at=(0, 0), yaw=0.): return talha('virtude%d' % k, _virt(k), L, alt, z0, pedra('b9b2a4', 'a39b8b', '6f695d'), rug=.8, at=at, yaw=yaw)


# ------------------------------------------------------------------ Manaus: the group on top of the monument to the opening of the ports
def nu(p, J, e=1.):
    """A bare body from its joints: J has pelve, peito, pescoco, and for each side ombro, cotovelo, punho, quadril, joelho, pe."""
    pe, pt, pc = (v3(*J[k]) for k in ('pelve', 'peito', 'pescoco')); D = [S.cone(p, tuple(pe), tuple(pt), .060 * e, .078 * e), S.cone(p, tuple(pt), tuple(pt * .35 + pc * .65), .076 * e, .050 * e), S.cone(p, tuple(pc - (0, .03 * e, 0)), tuple(pc + (0, .03 * e, 0)), .030 * e, .026 * e)]
    for k in ('d', 'e'):
        o, c, u = (v3(*J[n + k]) for n in ('ombro_', 'cotovelo_', 'punho_')); D += [S.chain(p, [tuple(o), tuple(o * .5 + c * .5), tuple(c), tuple(c * .6 + u * .4), tuple(u)], [.040 * e, .034 * e, .026 * e, .028 * e, .018 * e], .02), S.ell(p, tuple(u + (u - c) / np.linalg.norm(u - c) * .020 * e), (.020 * e,) * 3)]
        q, j, f = (v3(*J[n + k]) for n in ('quadril_', 'joelho_', 'pe_')); D += [S.chain(p, [tuple(q), tuple(q * .5 + j * .5), tuple(j), tuple(j * .62 + f * .38), tuple(f)], [.060 * e, .055 * e, .038 * e, .038 * e, .022 * e], .02), S.ell(p, tuple(f + (0, -.012 * e, .030 * e)), (.019 * e, .015 * e, .042 * e))]
    return S.union(D, .030 * e)


def _portos():
    Y = [0, .04, .14, .30, .45, .58, .68, .775, .81, .842]; W, D = [.125, .118, .106, .098, .098, .075, .086, .084, .058, .034], [.110, .104, .092, .084, .080, .062, .072, .056, .046, .032]
    M = dict(pelve=(.225, .235, -.015), peito=(.262, .420, .035), pescoco=(.283, .530, .068), ombro_d=(.196, .478, .058), cotovelo_d=(.170, .365, .118), punho_d=(.178, .262, .158), ombro_e=(.338, .468, .030), cotovelo_e=(.382, .350, .060), punho_e=(.342, .262, .125), quadril_d=(.190, .215, .010), joelho_d=(.168, .235, .170), pe_d=(.085, .050, .235), quadril_e=(.262, .210, .010), joelho_e=(.312, .215, .165), pe_e=(.330, .040, .120))
    def corpo(p):
        q = S.rot(p, (0, 0, 0), 'z', 3); d = tunica(q, Y, W, D, 20, .0072, 8, (.42, .66, .10, .30, 0), 0., .610); d = S.union([d, S.ell(q, (.046, .285, .066), (.044, .075, .048)), S.ell(np.c_[np.abs(q[:, 0]), q[:, 1:]], (.038, .728, .052), (.034, .034, .027))], .030)
        n = S.noise(p, 9, 4); asa = S.ell(p, (-.128, .590, -.030), (.062, .100, .066)) - .010 * prega(p[:, 1] * 24 + p[:, 0] * 14 + n); d = S.union([d, asa, S.chain(p, [(-.150, .52, -.04), (-.130, .36, -.05), (-.110, .16, -.04)], [.040, .034, .030], .03) - .006 * prega(p[:, 0] * 40 + p[:, 2] * 30)], .025)  # the cloak filled by the wind
        d = S.union([d, S.chain(p, [(-.080, .800, .004), (-.128, .905, .022), (-.098, 1.030, .036), (-.092, 1.058, .038)], [.036, .030, .022, .017], .02), manga(p, [(.086, .785, 0), (.166, .705, .010), (.205, .640, .012), (.214, .622, .014)], [.038, .032, .024, .020], 0, 4, 6)], .016)
        t = v3(-.088, 1.080, .040); d = S.union([d, S.ell(p, tuple(t), (.021, .024, .022)), S.cone(p, tuple(t - (.004, .055, 0)), tuple(t + (.002, .045, 0)), .008, .012), S.smax(S.ell(p, tuple(t + (.004, .058, 0)), (.026, .012, .026)), -p[:, 1] + t[1] + .05, .004), S.ell(p, tuple(t + (.004, .086, 0)), (.030, .034, .030)) - .003 * prega(p[:, 1] * 60 + 3 * n)], .004)
        return S.union([d, pescoco(p, (.0, .81, -.002), (-.006, .874, .010), .030)], .008)
    def outros(p):
        d = S.union([nu(p, M), S.ell(p, (.235, .245, .050), (.095, .040, .085)) - .008 * prega(p[:, 0] * 40 + p[:, 2] * 22)], .02); u = local(p, (.286, .548, .092), .104, rx=16, ry=-22); d = S.union([d, S.union([face(u, 1.), orelha(u)], .01) * .104], .008); x, y, z = u.T
        chap = S.union([S.smax(S.ell(u, (0, .66, -.02), (.40, .42, .46)), .72 - y, .02), S.smax(np.abs(y - .76 - .10 * z * z) - .022, np.hypot(x / .62, (z + .02) / .66) * .62 - .62, .02)], .03); asas = S.union([S.ell(S.rot(np.c_[np.abs(x), y, z], (.40, .9, -.05), 'z', -28), (.46, 1.05, -.10 - .06 * i), (.030, .19 - .03 * i, .055)) for i in range(3)], .02); d = S.union([d, S.union([chap, asas], .02) * .104], .004)
        g = p - v3(.262, .100, -.010); d = S.union([d, np.linalg.norm(g, axis=1) - .096 + .0016 * (step(.0035, .0, np.abs(g[:, 1])) + step(.0035, 0, np.abs(g[:, 0] * .8 + g[:, 1] * .6)))], .004)  # he sits on the globe
        b = S.union([S.cone(p, (.150, .40, -.075), (.158, .585, -.050), .056, .040), S.chain(p, [(.115, .560, -.045), (.108, .47, .02), (.150, .44, .07)], [.024, .020, .015], .02), S.cone(p, (.158, .60, -.045), (.160, .635, -.040), .020, .020)], .02); w = local(p, (.160, .628, -.018), .086, rx=4, ry=-14); b = S.union([b, S.union([face(w, 1.08), S.ell(w, (0, .64, -.06), (.40, .40, .44)) - .035 * prega(S.noise(w, 9, 5) * 2.2)], .02) * .086], .008)  # the boy behind them
        ch = S.union([S.ell(p, (.02 + .62 * k, .0, .02), (.24, .062 + .02 * k, .20)) for k in (0, .30)], .05) - .014 * S.noise(p, 11, 6); put = []  # rock, waves and small heads at their feet
        for c, r in (((-.150, .075, .080), .040), ((-.030, .050, .215), .036), ((.060, .080, .205), .042)): put += [S.ell(p, c, (r, r * 1.1, r)) - .006 * prega(S.noise(p, 40, 3) * 2), S.ell(p, (c[0], c[1] - r * 1.5, c[2] - .01), (r * 1.1, r * 1.2, r))]
        return S.union([d, b, S.union([ch] + put, .012)], .010)
    def cabeca(p):
        u = local(p, (-.008, .866, .016), .136, rx=-4, ry=8); solta = S.union([S.chain(u, [(.10 * k, .62 + .05 * k, -.34), (.30 + .12 * k, .42 + .12 * k, -.62), (.46 + .10 * k, .30 + .20 * k, -1.0)], [.17, .11, .035], .05) for k in (-1, 0, 1)], .06) - .022 * prega(u[:, 1] * 10 + 3 * S.noise(u, 3, 4)); return S.union([S.union([face(u, .96, 1.1), cabelo_longo(u, 'f', 12), solta], .012) * .136, pescoco(p, (0, .835, 0), (-.006, .888, .010), .029)], .006)
    return {'corpo': (corpo, (-.225, -.004, -.140), (.260, 1.215, .165), .0042, (11000, 2600, 380), .0026), 'outros': (outros, (-.270, -.075, -.260), (.480, .735, .290), .0044, (13000, 3000, 420), .0026), 'cabeca': (cabeca, (-.110, .800, -.175), (.130, 1.030, .105), .0018, (4200, 900, 110), .0010)}


def portos(L, alt, z0): return talha('portos', _portos(), L, alt, z0, bronze('75634c', '7c8a74', '463a2e'), metal=.25, rug=.48, ao_d=.08)


def _proa():
    def f(p):
        x, y, z = p.T; b = .52 * np.sqrt(np.clip(1 - np.clip(z + .1, 0, 1.2) / 1.25, 0, 1)); casco = S.smax(np.abs(x) - b * (.55 + .45 * step(-.75, .0, y)) , np.maximum(-.78 - y + .5 * np.clip(z, 0, 2) ** 2 * .55, y - .06 - .22 * np.clip(z, 0, 2) ** 2), .05); casco = S.smax(casco, z - 1.15, .05); casco = casco - .014 * prega((y - .22 * np.clip(z, 0, 2) ** 2) * 9); casco = S.smax(casco, -z - .35, .02)
        borda = S.chain(np.c_[np.abs(x), y, z], [(.50, .06, -.1), (.42, .11, .42), (.24, .22, .84), (.05, .34, 1.12)], [.045, .045, .042, .05], .02); voluta = S.chain(p, [(0, .20, 1.08), (0, .52, 1.26), (0, .80, 1.20), (0, .86, 1.04), (0, .76, .98)], [.10, .085, .075, .07, .055], .03)
        c = S.union([S.ell(p, (0, .34, .62), (.15, .18, .13)), S.ell(p, (0, .66, .64), (.115, .125, .115)) - .012 * prega(S.noise(p, 14, 2) * 2)] + [S.chain(p, [(s * .12, .44, .62), (s * .27, .36, .70), (s * .20, .22, .84)], [.055, .05, .04], .03) for s in (-1, 1)] + [S.chain(p, [(s * .08, .22, .62), (s * .13, .20, .86), (s * .12, .02, .92)], [.075, .06, .045], .03) for s in (-1, 1)], .035); return S.union([S.smax(casco, .0 * x - 9, .01), borda, voluta, c], .02)
    return {'proa': (f, (-.62, -.86, -.40), (.62, .98, 1.40), .017, (5200, 1300, 200), .010)}


def proa(L, alt, z0, at, yaw): return talha('proa', _proa(), L, alt, z0, bronze('75634c', '7c8a74', '463a2e'), metal=.25, rug=.48, ao_d=.3, at=at, yaw=yaw)


# ------------------------------------------------------------------ Brasília: the angels on their cables and the evangelists at the door
def _anjo():
    Y = [0, .05, .16, .32, .46, .58, .68, .775, .81, .842]; W, D = [.040, .052, .066, .080, .086, .070, .080, .084, .058, .034], [.040, .050, .062, .074, .076, .060, .066, .056, .046, .032]
    def corpo(p):
        d = tunica(p, Y, W, D, 17, .0058, 14, None, 0., .600); d = S.union([d] + [manga(p, [(s * .084, .785, 0), (s * .148, .668, .030), (s * .060, .690, .102), (-s * .020, .715 + .018 * s, .108)], [.038, .034, .027, .020], .040, 4, 6 + s) for s in (-1, 1)], .016); d = S.union([d] + [S.ell(p, (-s * .036, .728 + .018 * s, .108), (.026, .018, .014)) for s in (-1, 1)] + [S.cone(p, (s * .020, .035, .006), (s * .016, -.050, .034), .019, .012) for s in (-1, 1)], .008); return S.union([d, pescoco(p, (0, .81, -.004), (0, .872, .008), .030)], .008)
    def asas(p):
        D_ = []
        for s in (-1, 1):
            q = (p - v3(s * .035, .760, -.066)) * (s, 1, 1); a = math.radians(47); u, w, h = q[:, 0] * math.cos(a) + q[:, 1] * math.sin(a), -q[:, 0] * math.sin(a) + q[:, 1] * math.cos(a), q[:, 2] + .30 * q[:, 0] ** 2 + .16 * q[:, 0]; L_ = .36; k = np.clip(u / L_, 0, 1); cima = .018 + .040 * np.sin(math.pi * k ** .7); baixo = .055 + .120 * np.sin(math.pi * np.minimum(1, k * .92 + .08)) ** .8; corte = .010 * prega(u * 30 - w * 9); f = S.smax(S.smax(w - cima, -w - baixo - corte, .012), S.smax(u - L_, -u - .02, .02), .02); f = S.smax(f, np.abs(h) - (.0085 + .0045 * prega(u * 30 - w * 9) * step(.02, -.03, w) + .004 * step(.0, .03, w)), .006); D_.append(f)
        return S.union(D_, .01)
    def cabeca(p): u = local(p, (0, .862, .014), .136, rx=9); x, y, z = u.T; cac = S.smax(S.ell(u, (0, .635, -.055), (.375, .390, .430)), -S.ell(u, (0, .405, .400), (.275, .430, .330)), .04) - .030 * prega(S.noise(u, 8, 5) * 2.4); return S.union([S.union([face(u, .97, 1.1), cac], .012) * .136, pescoco(p, (0, .835, -.002), (0, .885, .008), .029)], .006)
    return {'corpo': (corpo, (-.190, -.075, -.110), (.190, .905, .150), .0034, (4600, 1200, 200), .0020), 'asas': (asas, (-.330, .600, -.170), (.330, 1.130, .010), .0032, (2600, 700, 140), .0018), 'cabeca': (cabeca, (-.075, .812, -.085), (.075, 1.020, .105), .0018, (2200, 500, 70), .0010)}


def anjo(L, alt, z0, at, rot): return talha('anjo', _anjo(), L, alt, z0, bronze('7f877c', '9bb0a2', '555a4e'), metal=.2, rug=.45, at=at, rot=rot)


def _evang(k):
    Y = [0, .04, .14, .30, .46, .58, .69, .780, .815, .844]; W, D = [.100, .096, .088, .084, .084, .078, .088, .088, .060, .035], [.086, .082, .074, .068, .068, .062, .068, .058, .047, .033]; s = 1 if k % 2 else -1
    A = (((.088, .788, 0), (.146, .655, .018), (.080, .640, .108), (.050, .650, .118)), ((.088, .788, 0), (.148, .650, .002), (.160, .530, .052), (.160, .505, .060)), ((.088, .788, 0), (.146, .655, .018), (.105, .700, .110), (.080, .728, .122)), ((.088, .788, 0), (.146, .652, .012), (.070, .600, .108), (.036, .600, .116)))[k]
    B = (((-.088, .788, 0), (-.146, .650, .014), (-.076, .590, .110), (-.044, .592, .120)), ((-.088, .788, 0), (-.146, .655, .018), (-.084, .672, .108), (-.054, .690, .116)), ((-.088, .788, 0), (-.148, .650, .002), (-.150, .528, .056), (-.146, .505, .064)), ((-.088, .788, 0), (-.146, .655, .018), (-.092, .702, .106), (-.066, .728, .116)))[k]
    def corpo(p):
        d = tunica(p, Y, W, D, 17, .0070, 21 + 3 * k, (.46, .70, .16, .30, .08) if s > 0 else (.70, .46, .30, .16, 0)); d = S.union([d] + [manga(p, list(m), [.040, .035, .029, .021], .045, 4, 6 + k) for m in (A, B)], .015); O = []
        for m in (A, B): u = v3(*m[3]) - v3(*m[2]); O.append(S.ell(p, tuple(v3(*m[3]) + u / np.linalg.norm(u) * .020), (.021, .022, .019)))
        if k == 0: q = S.rot(p, (.005, .650, .135), 'x', -18); O.append(S.union([S.box(q, (.005 + e * .036, .655, .135 + .004), (.036, .050, .007), .004) for e in (-1, 1)], .003))  # Matthew: the open book
        if k == 1: O += [S.cone(p, (.160, .555, .066), (.160, .400, .066), .0150, .0150), S.box(p, (.150, .390, .070), (.022, .060, .0035), .003)]  # Mark: a scroll that has come open
        if k == 2: O += [S.box(p, (-.146, .455, .072), (.034, .052, .013), .004), S.cone(p, (.078, .745, .128), (.050, .815, .140), .0040, .0022)]  # Luke: closed book and pen
        if k == 3: O += [S.cone(p, (-.030, .560, .128), (.075, .640, .128), .0160, .0160)]  # John: the rolled scroll
        pes = S.ell(np.c_[np.abs(p[:, 0]), p[:, 1:]], (.036, .010, .088), (.018, .012, .032)); return S.smax(S.union([d, S.union(O, .004), pes, pescoco(p, (0, .815, -.004), (0, .872, .006), .033)], .008), -p[:, 1], .002)
    def cabeca(p): u = local(p, (0, .862, .012), .136, rx=(8, 3, 5, -4)[k], ry=(6, -10, 12, -6)[k]); H = [face(u, 1., 1.), cabelo_longo(u, 'm', 9 + k) if k != 0 else S.smax(S.ell(u, (0, .635, -.055), (.365, .380, .425)), -S.ell(u, (0, .43, .40), (.285, .43, .33)), .04) - .012 * prega(u[:, 0] * 14 + S.noise(u, 5, 2))]; H += [barba_cheia(u, (.16, .04, .10, 0)[k])] if k != 3 else []; return S.union([S.union(H, .010) * .136, pescoco(p, (0, .835, -.002), (0, .885, .006), .032)], .006)
    return {'corpo': (corpo, (-.215, -.006, -.110), (.215, .900, .180), .0034, (5600, 1400, 220), .0020), 'cabeca': (cabeca, (-.076, .770, -.080), (.076, 1.020, .108), .0017, (3000, 600, 80), .0010)}


def evangelista(k, L, alt, z0, at, yaw=0.): return talha('evang%d' % k, _evang(k), L, alt, z0, bronze('6e5e4c', '7c8a76', '43382e'), metal=.25, rug=.5, at=at, yaw=yaw)


def relevo(k, L, alt, z0, at, yaw=0.):
    """One of the figures in low relief, in the stone of the wall it comes out of."""
    B = talha('evang%d' % k, _evang(k), L, alt, 0., pedra('e4dfd2', 'd6cfbf', 'a9a08c'), rug=.75); B.pos[:, 1] *= .42; B.nrm[:, 1] *= 1.6; B.nrm /= np.linalg.norm(B.nrm, axis=1)[:, None]; c, s_ = math.cos(yaw), math.sin(yaw); R = np.array(((c, -s_, 0), (s_, c, 0), (0, 0, 1))); B.pos = B.pos @ R.T + (at[0], at[1], z0); B.nrm = B.nrm @ R.T; return B


# ------------------------------------------------------------------ Recife: the Rooster of the Early Hours
def _pena(t):
    tx, ty, tz, r = t; A = np.array([(tx * .20, .500, -.150), (tx * .50, .500 + (ty - .5) * .62, -.165 + (tz + .165) * .28), (tx * .84, ty, -.165 + (tz + .165) * .72), (tx * 1.02, ty - .055, tz - .02), (tx * 1.12, ty - .210, tz - .060)]); u = np.linspace(0, 4, 11); return [tuple(float(Pc(range(5), A[:, i])(q)) for i in range(3)) for q in u], [r * float(np.interp(q, [0, 1, 2, 3, 4], [.7, 1.05, 1.15, .95, .15])) for q in u]


def _galo():
    TAIL = [(-.10, .92, -.50, .030), (.10, .94, -.52, .030), (0, 1.02, -.44, .034), (-.20, .80, -.54, .028), (.20, .81, -.55, .028), (-.06, .74, -.62, .028), (.07, .72, -.63, .028), (-.15, .60, -.60, .026), (.15, .59, -.61, .026)]
    def escamas(a, v, n, m): # rows of rounded feathers, each row shifted by half
        r = np.floor(v * m); u = a * n / TAU + .5 * (r % 2); fx, fy = u - np.floor(u) - .5, v * m - r; return np.clip(1.15 * (1 - (2 * fx) ** 2 * .9) - (1 - fy) * .9, 0, 1)
    def corpo(p):
        x, y, z = p.T; c = S.union([S.ell(p, (0, .465, -.030), (.142, .150, .200)), S.ell(p, (0, .520, .070), (.128, .135, .130)), S.cone(p, (0, .560, .090), (0, .745, .120), .118, .060), S.ell(p, (0, .795, .128), (.058, .062, .068)), S.ell(p, (0, .500, -.190), (.080, .080, .090))], .06); a = np.arctan2(x, z + .02); f = .0085 * escamas(a, y, 24, 24) * step(.785, .755, y); return c - f
    def crista(p):
        x, y, z = p.T; q = np.c_[x * 1.0, y, z]; D = [S.ell(q, (0, .872 + h, .185 - .045 * i), (.0125, .052 + .6 * h, .030)) for i, h in enumerate((-.012, .012, .024, .014, -.008, -.034))] + [S.ell(q, (0, .848, .110), (.0140, .030, .105))]; b = [S.ell(np.c_[np.abs(x), y, z], (.018, .715, .176), (.016, .046, .024)), S.ell(np.c_[np.abs(x), y, z], (.052, .770, .118), (.012, .030, .024))]; return S.union([S.union(D, .014), S.union(b, .006)], .002)
    def bico(p):
        q = np.c_[np.abs(p[:, 0]), p[:, 1:]]; d = S.union([S.chain(p, [(0, .802, .176), (0, .800, .222), (0, .784, .262), (0, .764, .276)], [.030, .024, .013, .004], .01), S.cone(p, (0, .776, .180), (0, .770, .235), .020, .006)], .003); per = S.union([S.chain(q, [(.052, .375, -.010), (.054, .220, -.012), (.054, .050, -.004)], [.034, .0215, .0225], .02)] + [S.chain(q, [(.054, .040, -.002), (.054 + dx, .020, dz * .6), (.054 + dx * 1.7, .012, dz)], [.0200, .0160, .0060], .008) for dx, dz in ((0, .125), (-.030, .108), (.034, .108), (0, -.085))] + [S.cone(q, (.054, .120, -.020), (.054, .126, -.062), .012, .003)], .008); return S.union([d, per - .0012 * prega(p[:, 1] * 60) * step(.36, .30, p[:, 1])], .002)
    def asas(p):
        x, y, z = p.T; q = np.c_[np.abs(x), y, z]; u, v = z * .92 - (y - .47) * .38, (y - .47) * .92 + z * .38; d = S.ell(np.c_[np.abs(x) - .118 + .10 * u * u * 8 * .1, v, u], (0, .0, -.03), (.040, .118, .190)); fila = np.floor((v + .12) * 16); pena = prega(u * 17 + .5 * (fila % 2)) * (1 - ((v + .12) * 16 - fila)); return S.smax(d - .009 * pena, .060 - q[:, 0], .01)
    def cauda(p):
        D = []
        for tx, ty, tz, r in TAIL:
            A, R_ = _pena((tx, ty, tz, r)); D.append(S.chain(p, A, R_, .02) - .0028 * prega((p[:, 1] - p[:, 2]) * 46))
        return S.union(D, .004)
    return {'corpo': (corpo, (-.175, .290, -.300), (.175, .880, .230), .0036, (15000, 3600, 500), .0022), 'crista': (crista, (-.080, .650, -.080), (.080, .975, .235), .0022, (2600, 700, 110), .0012), 'bico': (bico, (-.150, -.004, -.110), (.150, .835, .290), .0030, (4200, 1100, 160), .0016), 'asas': (asas, (-.210, .310, -.290), (.210, .640, .200), .0034, (6000, 1500, 220), .0020), 'cauda': (cauda, (-.250, .400, -.720), (.250, 1.080, -.100), .0040, (7000, 1800, 300), .0022)}


def _galo_cor(p, n, k):
    x, y, z = p.T; g = S.noise(p, 9, 2)
    if k == 'crista': return tint('d8231d', (.4 * (.5 + .5 * g), 'b01914'))
    if k == 'bico': return tint('f0a31c', (.4 * (.5 + .5 * g), 'd9840f'))
    if k == 'asas': u, v = z * .92 - (y - .47) * .38, (y - .47) * .92 + z * .38; return tint('d5281f', (step(-.10, -.16, u), '2160c0'), (step(-.035, -.075, v) * step(-.17, -.10, u), 'f0b21e'), (step(.05, .08, v), 'a81b16'))
    if k == 'cauda':
        C = np.array([[int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)] for h in ('1f5fc4', '2f9a4a', 'f2c01c', 'd8231d', 'e8742a', '5a2f9a', 'f4f3ee', '2f9a4a', '1f5fc4')]) ** 2.2; T = np.array([(-.10, .92, -.50), (.10, .94, -.52), (0, 1.02, -.44), (-.20, .80, -.54), (.20, .81, -.55), (-.06, .74, -.62), (.07, .72, -.63), (-.15, .60, -.60), (.15, .59, -.61)]); best = np.full(len(p), 9.); c = np.zeros((len(p), 3))
        for i, (tx, ty, tz) in enumerate(T):
            A, R_ = _pena((tx, ty, tz, .03)); d = S.chain(p, A, R_, .01); m = d < best; best = np.where(m, d, best); c[m] = C[i]
        return c
    branco = step(.752, .775, y); q = np.c_[np.abs(x), y, z]; olho = np.exp(-(np.linalg.norm(q - v3(.052, .812, .150), axis=1) / .0190) ** 4); iris = np.exp(-(np.linalg.norm(q - v3(.054, .812, .152), axis=1) / .0100) ** 4); return tint('d59a26', (.6 * (.5 + .5 * g), 'b9771a'), (step(.40, .33, y), '8a4a16'), (.55 * step(.60, .72, y), 'f0c43a'), (branco, 'f6f3ea'), (olho, '1f5fc4'), (iris, '101014'))


def galo(L, alt, z0): return talha('galo', _galo(), L, alt, z0, _galo_cor, rug=.5, ao_d=.09)


# ------------------------------------------------------------------ Porto Alegre: the Laçador of Antônio Caringi, the gaucho with his lasso
def _lac():
    YS, WS, DS = [.160, .22, .34, .46, .555, .60], [.104, .108, .106, .099, .088, .084], [.076, .080, .080, .076, .066, .062]; YT, WT, DT = [.545, .60, .69, .765, .805, .835, .855], [.084, .088, .108, .121, .098, .056, .036], [.062, .064, .074, .070, .056, .042, .034]
    RD, RE = [(-.118, .786, -.004), (-.160, .640, -.014), (-.158, .505, .038)], [(.118, .786, -.004), (.166, .648, -.016), (.180, .515, .052)]
    def corpo(p):
        x, y, z = p.T; n = S.noise(p, 9, 3); D = []
        for J in ([(-.052, .50, 0), (-.060, .285, .012), (-.066, .125, -.008), (-.068, .050, -.004)], [(.056, .50, 0), (.080, .290, .040), (.094, .125, .026), (.098, .050, .030)]): D.append(S.chain(p, J, [.058, .044, .036, .029], .02))
        botas = S.union([S.ell(S.rot(p, (c[0], .02, c[2]), 'y', g), (c[0], .024, c[2] + .036), (.026, .024, .066)) for c, g in (((-.070, 0, .0), 12), ((.102, 0, .034), -20))] + [S.smax(np.hypot(np.hypot((p - v3(*c))[:, 0], (p - v3(*c))[:, 2]) - .032, y - c[1]) - .006, -y, .002) for c in ((-.067, .205, -.002), (.090, .205, .034))], .008); d = S.union(D + [botas], .012) - .0014 * prega(y * 34 + 2 * n)
        s_, a = coluna(p, YS, WS, DS, .006); ph = a * 17 / TAU + .3 * np.sin(2 * a + 2) + .3 * n; barra = .188 + .050 * np.sin(a - .5) * step(-.2, .5, np.cos(a)); franja = .010 * prega(a * 60 / TAU); s_ = s_ - (.0052 * prega(ph) * step(.56, .40, y) + .0022 * prega(ph * 2.3)); s_ = S.smax(s_, barra + franja - y, .003); s_ = S.smax(s_, y - .600, .006); borda = np.exp(-((y - barra - .022) / .0035) ** 2); s_ = s_ - .002 * borda; tir = step(.0, .03, x + .35 * (y - .55) + .01) * step(.0, .3, np.cos(a)); s_ = s_ - .0045 * tir  # the leather apron drawn over the hip
        t, a2 = coluna(p, YT, WT, DT, 0.); dob = .0042 * prega((x * 1.1 + (y - .7) * .8) * 26 + 1.3 * n) * step(.0, .4, np.cos(a2)) + .0030 * prega(a2 * 15 / TAU + .4 * n) * step(.75, .6, y); t = t - dob; t = S.smax(S.smax(t, .535 - y, .005), y - .858, .006); abre = S.smax(np.abs(x - .004) - (y - .735) * .32, np.maximum(.735 - y, .03 - z), .004); t = S.smax(t, -(abre + .012 - .0), .006)
        cinto = S.smax(coluna(p, [.5, .7], [.096, .096], [.074, .074])[0], np.abs(y - .575) - .020, .004) - .0008 * prega(a * 40 / TAU); bol = S.union([S.box(p, (sx, .572, .078 - abs(sx) * .35), (.019, .017, .008), .004) for sx in (-.050, 0, .052)], .002)
        ar = [S.chain(p, [J[0], tuple(v3(*J[0]) * .35 + v3(*J[1]) * .65), tuple(v3(*J[0]) * .12 + v3(*J[1]) * .88)], [.052, .047, .044], .02) - .0030 * prega(((p - v3(*J[0])) @ v3(.4, 1., .5)) * 34 + 2 * n) for J in (RD, RE)]; pu = [S.cone(p, tuple(v3(*J[0]) * .16 + v3(*J[1]) * .84), tuple(v3(*J[0]) * .02 + v3(*J[1]) * .98), .0475, .0465) for J in (RD, RE)]; an = [S.chain(p, [J[1], tuple(v3(*J[1]) * .6 + v3(*J[2]) * .4), J[2]], [.034, .0335, .0200], .02) for J in (RD, RE)]
        d = S.union([d, s_], .006); d = S.union([d, t], .006); d = S.union([d, cinto], .003); d = S.union([d, bol], .002); d = S.union([d] + [S.union([u, c, f], .005) for u, c, f in zip(ar, pu, an)], .010)
        len_ = S.union([S.chain(p, [(sx * .052, .846, -.018), (sx * .046, .832, .030), (sx * .010, .806, .058)], [.0150, .0165, .0130], .01) for sx in (-1, 1)] + [S.ell(p, (0, .800, .062), (.014, .013, .011)), S.chain(p, [(-.004, .795, .064), (-.022, .755, .078), (-.030, .728, .080)], [.009, .014, .010], .01), S.chain(p, [(.004, .795, .064), (.016, .752, .080), (.020, .722, .082)], [.009, .014, .010], .01)], .006) - .0016 * prega(y * 60 + x * 40); d = S.union([d, len_, S.cone(p, (0, .822, -.004), (.004, .882, .008), .038, .033)], .006)
        pedra_ = S.ell(p, (.01, -.030, .02), (.185, .052, .130)) - .010 * S.noise(p, 14, 5) - .004 * S.noise(p, 40, 6); return S.union([d, S.smax(pedra_, -y - .03, .004)], .004)
    def maos(p):
        md = mao(p, RD[2], (.02, -1., .22), (1, 0, .1), .92, 0, 1.35, -1); me = mao(p, RE[2], (.10, -.80, .62), (-.9, -.1, .3), .92, .10, .42, 1); D = []
        c0 = v3(-.150, .455, .058)
        for i in range(5): # the coils of the lasso
            w = np.linspace(0, TAU, 21); r0, r1, inc = .030 + .006 * i, .105 + .012 * i, -.50 + .26 * i; D.append(S.chain(p, [tuple(c0 + v3(r0 * math.sin(t) * math.cos(inc) + .012 * (i - 2), -r1 * (1 - math.cos(t)), r0 * math.sin(t) * math.sin(inc) + .010 * (i - 2) + .010 * math.sin(t))) for t in w], [.0046] * 21, .001))
        e = v3(*RE[2]) + v3(.012, -.058, .044); D.append(S.chain(p, [tuple(e + v3(-.03, .012, .01)), tuple(e), tuple(e + v3(.055, .002, .030)), tuple(e + v3(.085, -.010, .040))], [.0046, .0050, .0046, .0060], .001)); q = p - (e + v3(.100, -.014, .044)); D.append(np.hypot(np.hypot(q[:, 0], q[:, 1]) - .013, q[:, 2]) - .0036); return S.union([md, me, S.union(D, .001)], .002)
    def cabeca(p):
        u = local(p, (.004, .864, .014), .132, rx=1, ry=16); x, y, z = u.T; f = face(u, 1.03, .95, .25); cab = S.smax(S.union([S.ell(u, (0, .635, -.060), (.372, .385, .435)), S.ell(u, (0, .30, -.26), (.270, .260, .220))], .05), -S.ell(u, (0, .430, .420), (.300, .420, .350)), .03) - .016 * prega(np.arctan2(x, z + .05) * 9 + .5 * np.sin(8 * y) + .6 * S.noise(u, 5, 4)); vin = S.smax(S.ell(u, (0, .64, -.040), (.395, .420, .448)), np.abs(y - .715 - .10 * z) - .046, .010); no_ = S.chain(u, [(.30, .70, -.32), (.36, .56, -.42), (.33, .40, -.44)], [.045, .040, .022], .01); return S.union([S.union([f, cab, orelha(u, .95, .3), vin, no_], .010) * .132, S.cone(p, (0, .835, -.002), (.004, .888, .008), .036, .033)], .006)
    return {'corpo': (corpo, (-.225, -.062, -.170), (.235, .895, .180), .0032, (22000, 5200, 700), .0019), 'maos': (maos, (-.235, .120, -.040), (.325, .545, .210), .0021, (9000, 2200, 260), .0012), 'cabeca': (cabeca, (-.075, .810, -.085), (.085, 1.015, .110), .0014, (7000, 1500, 170), .0009)}


def lacador(L, alt, z0, at=(0, 0), yaw=0.): return talha('lacador', _lac(), L, alt, z0, bronze('7d7264', '8f978a', '4b443b'), metal=.25, rug=.5, ao_d=.08, at=at, yaw=yaw)


# ------------------------------------------------------------------ Brasília: Justice, by Alfredo Ceschiatti, blindfold and with the sword across her knees
def _just():
    def corpo(p):
        x, y, z = p.T; ax = np.c_[np.abs(x), y, z]; n = S.noise(p, 6, 3); base = S.box(p, (0, .022, .060), (.250, .022, .290), .004); banco = S.box(p, (0, .225, -.090), (.185, .185, .165), .012)
        saia = S.union([S.box(p, (0, .400, .070), (.166, .062, .190), .050), S.box(p, (0, .235, .205), (.158, .195, .068), .052)], .035); sulco = .012 * np.exp(-(x / .020) ** 2) * step(.10, .20, z); saia = saia + sulco - .0030 * prega(x * 26 + .6 * np.sin(6 * y) + .5 * n) * step(.10, .22, z) * step(.40, .10, y); saia = S.smax(saia, .072 - y, .006)
        t, a = coluna(p, [.40, .47, .56, .66, .715, .750, .790, .82], [.125, .100, .088, .112, .122, .092, .042, .034], [.095, .078, .068, .078, .070, .056, .038, .032], -.050); t = S.union([t, S.ell(ax, (.043, .642, .004), (.034, .036, .031))], .045); t = S.smax(S.smax(t, .40 - y, .01), y - .822, .006); d = S.union([saia, t], .040)
        br = S.union([S.chain(ax, [(.118, .712, -.052), (.176, .580, -.050), (.160, .500, .035), (.096, .480, .130)], [.040, .036, .031, .022], .025)], .01); d = S.union([d, br], .014); d = S.union([d] + [S.ell(ax, (.080, .474, .150), (.030, .019, .024)), S.chain(ax, [(.070, .480, .150), (.050, .472, .170), (.044, .456, .172)], [.012, .011, .008], .004)], .008)
        pes = S.union([S.ell(ax, (.066, .062, .272), (.036, .020, .058))] + [S.ell(ax, (.044 + .0125 * i, .054, .326 - .004 * i), (.0070, .0085, .0140)) for i in range(5)], .006); d = S.union([d, pes], .006); d = S.union([d, banco], .010); d = S.union([d, base], .004)
        q = S.rot(p, (0, .478, .165), 'z', -5); esp = S.union([S.box(q, (-.090, .478, .170), (.250, .0135, .0055), .003), S.box(q, (.170, .478, .170), (.0085, .040, .010), .004), S.cone(q, (.175, .478, .170), (.262, .478, .170), .0100, .0095), S.ell(q, (.274, .478, .170), (.0165, .0165, .0150))], .003); return S.union([d, esp], .003)
    def cabeca(p):
        u = local(p, (0, .800, -.022), .150, rx=2); x, y, z = u.T; f = face(u, .98, 1.1); r = np.hypot(x / 1.0, (z - .0) / 1.12); venda = S.smax(r - (.375 + .070 * step(.55, 1.05, y) ** 1.4), S.smax(y - 1.06, .455 - .10 * z - y, .02), .03) - .008 * step(.02, .0, np.abs(y - .735)) + .006 * np.exp(-((y - .70) / .012) ** 2); topo = S.smax(np.hypot(x, z / 1.10) - .40, np.abs(y - 1.03) - .075, .05); return S.union([S.union([f, venda, topo], .012) * .150, S.cone(p, (0, .765, -.050), (0, .825, -.032), .038, .035)], .008)
    return {'corpo': (corpo, (-.265, -.004, -.275), (.310, .835, .370), .0042, (15000, 3600, 480), .0026), 'cabeca': (cabeca, (-.085, .770, -.105), (.085, .985, .060), .0017, (6000, 1300, 150), .0010)}


def justica(L, alt, z0, at=(0, 0), yaw=0.): return talha('justica', _just(), L, alt, z0, pedra('ddd3bf', 'cdc1a9', 'a2967e'), rug=.8, ao_d=.10, at=at, yaw=yaw)


# ------------------------------------------------------------------ São Paulo: the Monument to the Bandeiras of Victor Brecheret
def _cavalos():
    """Two horses side by side with their riders on a wedge of stone; metres, the front towards +z."""
    def cavalo(p, vira, abre):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; n = S.noise(p, .55, 3); c = S.chain(p, [(0, 5.0, -2.5), (0, 4.75, -.2), (0, 5.05, 2.1)], [1.32, 1.26, 1.42], .5); c = S.union([c, S.ell(ax, (.62, 4.7, -2.7), (.78, 1.25, 1.10)), S.ell(ax, (.55, 4.7, 2.5), (.85, 1.15, 1.05))], .45)
        nk = [(0, 5.9, 2.4), (vira * .10, 7.45, 3.15), (vira * .30, 8.60, 3.75)]; pc = S.chain(p, nk, [1.26, 1.04, .72], .45); q = S.rot(p, nk[2], 'y', vira * 22); h = S.chain(q, [(vira * .30, 8.66, 3.95), (vira * .30, 7.80, 4.78), (vira * .30, 6.72, 5.02)], [.70, .58, .43], .2); quei = S.chain(q, [(vira * .30, 7.92, 4.12), (vira * .30, 6.88 - abre, 4.58 - abre * .3)], [.52, .28], .14); h = S.union([h, quei], .10)
        h = S.union([h] + [S.cone(q, (vira * .30 + e * .26, 8.95, 3.70), (vira * .30 + e * .34, 9.62, 3.62), .19, .05) for e in (-1, 1)], .08); h = S.smax(h, -S.union([S.ell(q, (vira * .30 + e * .47, 8.18, 4.70), (.11, .15, .18)) for e in (-1, 1)], .02), .05); h = S.smax(h, -S.union([S.ell(q, (vira * .30 + e * .24, 6.72, 5.36), (.11, .14, .12)) for e in (-1, 1)], .02), .04)
        cr = S.chain(p, [(0, 6.6, 1.30), (vira * .08, 7.9, 2.15), (vira * .25, 9.05, 3.35)], [.34, .36, .22], .2) - .07 * prega(p[:, 1] * 2.1 + p[:, 2] * 1.4)
        fr = S.union([S.chain(ax, [(.75, 4.3, 2.6), (.92, 3.75, 4.05), (.95, 3.35, 4.55)], [.74, .50, .42], .2), S.chain(ax, [(.95, 3.35, 4.55), (.93, 2.35, 3.95), (.92, 1.75, 3.35)], [.42, .31, .36], .12)], .12); tr = S.chain(ax, [(.78, 4.3, -2.8), (.88, 2.95, -2.05), (.90, 1.75, -2.95), (.90, .55, -2.60), (.90, .12, -2.35)], [1.02, .60, .37, .33, .46], .25)
        rb = S.chain(p, [(0, 5.5, -3.75), (0, 4.2, -4.25), (0, 2.4, -4.05), (0, 1.2, -3.6)], [.36, .42, .36, .20], .2) - .05 * prega(p[:, 0] * 3.2 + n); return S.union([S.union([c, pc], .7), h, cr, fr, tr, rb], .16) - .03 * n
    def cavaleiro(p, barba):
        e = 5.7; q = (p - v3(0, 6.02, -.35)) / e; J = dict(pelve=(0, .015, 0), peito=(0, .205, .012), pescoco=(0, .340, .022), ombro_d=(-.118, .290, .012), cotovelo_d=(-.165, .150, .040), punho_d=(-.070, .085, .150), ombro_e=(.118, .290, .012), cotovelo_e=(.168, .150, .030), punho_e=(.070, .085, .150), quadril_d=(-.075, .000, .030), joelho_d=(-.215, -.120, .175), pe_d=(-.235, -.350, .115), quadril_e=(.075, .0, .030), joelho_e=(.215, -.120, .175), pe_e=(.235, -.350, .115))
        d = nu(q, J, 1.16); cab = S.union([S.ell(q, (0, .432, .032), (.058, .076, .066)), S.cone(q, (0, .428, .092), (0, .405, .108), .014, .018), S.ell(q, (0, .462, .010), (.066, .056, .072))], .014); cab = S.smax(cab, -S.union([S.ell(q, (s * .024, .440, .098), (.015, .008, .014)) for s in (-1, 1)], .003), .006)
        if barba: cab = S.union([cab, S.chain(q, [(0, .392, .075), (0, .335, .090), (0, .285, .082)], [.040, .036, .014], .02) - .004 * prega(q[:, 0] * 60)], .012); d = S.union([d, S.ell(q, (0, .10, -.02), (.115, .175, .085)) - .006 * prega(q[:, 0] * 26)], .03)
        return S.union([d, cab], .016) * e
    def corpo(p):
        a = S.union([cavalo(p - v3(-1.85, 0, 0), -.6, .28), cavaleiro(p - v3(-1.85, 0, 0), True)], .10); b = S.union([cavalo(p - v3(1.85, 0, .5), .8, .0), cavaleiro(p - v3(1.85, 0, .5), False)], .10); x, y, z = p.T
        cunha = S.smax(S.smax(np.abs(x) - (3.45 - .30 * y), np.abs(z - 1.6) - (3.5 - .42 * y), .25), y - 4.3, .3); cunha = S.smax(cunha, -.05 - y, .05); return S.union([a, b, cunha], .14)
    return {'corpo': (corpo, (-4.9, -.10, -5.0), (4.9, 11.6, 6.9), .105, (30000, 7000, 900), .05)}


def _homem(k):
    """One of those who pull, k = 0 … 4 (4: the one who pushes the canoe from behind); one unit tall, leaning into the strap."""
    s = 1 if k % 2 else -1; lado = lambda n, v: {n + ('e' if s > 0 else 'd'): v[0], n + ('d' if s > 0 else 'e'): v[1]}; sx = lambda v, t: (abs(v[0]) * (1 if t == 'e' else -1), v[1], v[2])
    if k < 4:
        inc = (.05, .10, .07, .13)[k]; pv, pt, pc = (0, .50, -.02), (0, .705, -.02 + inc * .8), (0, .835, -.02 + inc * 1.3); J = dict(pelve=pv, peito=pt, pescoco=pc)
        A = {0: ((.17, .640, .02), (.10, .555, .115), (.16, .655, -.02), (.12, .520, -.10)), 1: ((.17, .690, .14), (.05, .775, .175), (.17, .640, .02), (.13, .505, -.06)), 2: ((.16, .650, -.02), (.10, .510, -.10), (.16, .650, -.02), (.10, .510, -.10)), 3: ((.17, .720, .17), (.07, .800, .20), (.16, .650, .0), (.09, .560, .13))}[k]; J.update(ombro_d=(-.112, .782, pt[2] + .015), ombro_e=(.112, .782, pt[2] + .015), cotovelo_d=sx(A[0], 'd'), punho_d=sx(A[1], 'd'), cotovelo_e=sx(A[2], 'e'), punho_e=sx(A[3], 'e'))
        J.update(quadril_d=(-.055, .49, -.02), quadril_e=(.055, .49, -.02)); F, T_ = ((.060, .285, .085), (.060, .035, .055)), ((.062, .265, -.055), (.064, .060, -.215)); d, e = ('d', 'e') if s < 0 else ('e', 'd'); J.update({'joelho_' + d: sx(F[0], d), 'pe_' + d: sx(F[1], d), 'joelho_' + e: sx(T_[0], e), 'pe_' + e: sx(T_[1], e)})
    else: J = dict(pelve=(0, .400, -.10), peito=(0, .560, .06), pescoco=(0, .655, .155), ombro_d=(-.115, .620, .120), ombro_e=(.115, .620, .120), cotovelo_d=(-.150, .560, .270), punho_d=(-.120, .600, .400), cotovelo_e=(.150, .560, .270), punho_e=(.120, .600, .400), quadril_d=(-.056, .395, -.11), joelho_d=(-.065, .300, .080), pe_d=(-.065, .040, .010), quadril_e=(.056, .395, -.11), joelho_e=(.065, .215, -.270), pe_e=(.066, .040, -.440))
    pc = v3(*J['pescoco']); c = pc + ((0, .088, .030) if k < 4 else (0, .050, .080))
    def corpo(p):
        d = nu(p, J, 1.10); h = S.union([S.ell(p, tuple(c), (.054, .070, .062)), S.ell(p, tuple(c + (0, .022, -.014)), (.061, .056, .068)), S.cone(p, tuple(c + (0, -.004, .056)), tuple(c + (0, -.022, .072)), .012, .015)], .014); h = S.smax(h, -S.union([S.ell(p, tuple(c + (s_ * .022, .006, .064)), (.013, .007, .012)) for s_ in (-1, 1)], .002), .005)
        if k in (1, 3): h = S.union([h, S.ell(p, tuple(c + (0, -.062, .040)), (.040, .046, .036)) - .003 * prega(p[:, 0] * 70)], .012)
        tanga = S.ell(p, (0, J['pelve'][1] - .015, J['pelve'][2]), (.088, .062, .080)) - .004 * prega(p[:, 0] * 40 + p[:, 2] * 30); d = S.union([d, tanga, S.cone(p, tuple(pc - (0, .03, 0)), tuple(c - (0, .03, 0)), .040, .038)], .018); return S.union([d, h], .012)
    return {'corpo': (corpo, (-.24, -.004, -.52 if k == 4 else -.28), (.24, .80 if k == 4 else 1.03, .46 if k == 4 else .32), .0125, (1500, 460, 70), .007)}


def bandeiras(L):
    """Everything carved in granite on top of the long mound, metres, the horses towards -y."""
    G = pedra('b3a893', 'a2967f', '776c59'); C_ = [talha('cavalos', _cavalos(), L, 1., 0., G, rug=.85, ao_d=1.3, at=(0, -9.6))]; r = np.random.default_rng(5)
    for f in range(7):
        for c in range(4):
            if (f, c) in ((6, 0), (6, 3)): continue
            k = int((f * 3 + c * 2 + f // 2) % 4); h = 5.7 - .13 * f + float(r.uniform(-.15, .15)); C_.append(talha(f'homem{k}', _homem(k), L, h, -.02, G, rug=.85, ao_d=.13, at=(-2.55 + 1.7 * c + float(r.uniform(-.14, .14)), -3.7 + 1.62 * f + float(r.uniform(-.18, .18))), yaw=float(r.uniform(-.16, .16))))
    for k, h, x, y, z, a in ((4, 6.2, -.6, 20.4, -.02, .10), (4, 5.8, 1.15, 19.8, -.02, -.12), (1, 5.0, -.5, 9.6, .9, .1), (0, 4.9, .7, 10.6, .9, -.2)): C_.append(talha(f'homem{k}', _homem(k), L, h, z, G, rug=.85, ao_d=.13, at=(x, y), yaw=a))
    return junta(*C_)


# ------------------------------------------------------------------ the Statue of Liberty of Jaraguá, in Maceió: the small French bronze of 1908, torch up, tablet on her left arm
def _liber():
    Y = [0, .04, .14, .30, .45, .58, .68, .775, .81, .842]; W, D = [.118, .112, .103, .098, .096, .080, .088, .088, .060, .034], [.106, .100, .090, .084, .080, .066, .072, .058, .046, .032]
    dir_ = [(-.086, .785, 0), (-.150, .905, .012), (-.142, 1.040, .024), (-.140, 1.066, .026)]; esq = [(.088, .785, 0), (.158, .655, .000), (.150, .600, .092), (.142, .598, .118)]
    def corpo(p):
        d = tunica(p, Y, W, D, 19, .0082, 21, (.70, .52, .16, .34, .12), 0., .615); d = S.union([d] + [S.ell(np.c_[np.abs(p[:, 0]), p[:, 1:]], (.038, .728, .052), (.034, .034, .026))], .022)
        d = S.union([d, manga(p, dir_[:3] + [dir_[3]], [.040, .035, .026, .021], .0, 4, 31), S.chain(p, [(-.080, .800, -.010), (-.128, .872, .004), (-.150, .905, .012)], [.052, .050, .040], .03), manga(p, esq[:3] + [esq[3]], [.042, .038, .030, .023], .050, 4, 33)], .016)
        t = v3(-.140, 1.086, .028); O = [S.ell(p, tuple(t - (0, .010, .001)), (.021, .022, .020)), S.cone(p, tuple(t - (0, .030, 0)), tuple(t + (0, .052, 0)), .0085, .0140), S.smax(np.hypot(p[:, 0] - t[0], p[:, 2] - t[2]) - .027, np.abs(p[:, 1] - t[1] - .058) - .0055, .003), S.chain(p, [tuple(t + (0, .066, 0)), tuple(t + (.004, .092, 0)), tuple(t + (-.004, .124, .002))], [.020, .018, .005], .01)]
        q = S.rot(S.rot(p, (.165, .672, .112), 'z', 9), (.165, .672, .112), 'y', -28); O.append(S.box(q, (.165, .672, .112), (.044, .076, .0095), .003)); O.append(S.ell(p, (.140, .590, .124), (.021, .017, .019)))
        pe = S.ell(np.c_[np.abs(p[:, 0]), p[:, 1:]], (.045, .010, .098), (.024, .014, .040)); return S.smax(S.union([d, S.union(O, .004), pe, pescoco(p, (0, .81, -.004), (0, .872, .008), .031)], .008), -p[:, 1], .002)
    def cabeca(p):
        u = local(p, (0, .862, .012), .138, rx=1); x, y, z = u.T; f = S.union([face(u, 1.0, 1.05), cabelo_longo(u, 'f', 17)], .010); r = np.hypot(x / 1.0, (z + .03) / 1.18); faixa = S.smax(np.abs(r - .405) - .030, np.abs(y - .865 - .16 * z) - .070, .015); f = S.smin(f, faixa, .010)
        for k in range(7): a = math.radians(-66 + 22 * k); c = v3(.40 * math.sin(a), .93, .40 * math.cos(a) - .05); f = S.smin(f, S.cone(u, tuple(c), tuple(c + v3(.44 * math.sin(a), .40, .36 * math.cos(a))), .040, .010), .010)
        return S.union([f * .138, pescoco(p, (0, .835, -.002), (0, .885, .008), .030)], .006)
    return {'corpo': (corpo, (-.215, -.006, -.140), (.260, 1.235, .220), .0036, (14000, 3400, 460), .0022), 'cabeca': (cabeca, (-.130, .800, -.110), (.130, 1.090, .160), .0017, (7000, 1500, 180), .0010)}


def liberdade(L, alt, z0, at=(0, 0), yaw=0.): return talha('liberdade', _liber(), L, alt, z0, bronze('6a5241', '74695a', '3f2f25'), metal=.25, rug=.5, ao_d=.08, at=at, yaw=yaw)
