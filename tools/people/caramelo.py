# The caramel mongrel of every Brazilian street: sculpted as a distance field, with bones of its own in the places of the human ones, so that it walks in the same draw as the people.
# Usage: python tools/people/caramelo.py out.glb   then   ASSETS=<folder with p/caramelo.glb> node tools/pack.mjs p
import json, math, os, struct, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../blender'))
import numpy as np
import sdf as S
import fast_simplification as FS
from vslib import ambient, hexc   # brings Blender along, which has the next one
from mathutils.bvhtree import BVHTree

NOMES = 'hips spine chest neck head jaw lids browL clavL armL foreL handL fingL fin2L thumbL clavR armR foreR handR fingR fin2R thumbR thighL shinL footL toeL thighR shinR footR toeR hair eyeL eyeR lipL lipR lipU browR idxL idx2L idxR idx2R twFL twFR twAL twAR'.split()
# what the bones of a person are on a dog: jaw 5, tongue 6, ears 7+37 and 36+39, eyelids 38 and 40, front legs 8-12 and 15-19, collar 13, hind legs 22-25 and 26-29, tail 30, 33, 34, 35
LADO = {'clav': (.056, .495, .150), 'arm': (.070, .398, .192), 'fore': (.073, .288, .122), 'hand': (.068, .124, .142), 'fing': (.068, .030, .158), 'thigh': (.058, .438, -.232), 'shin': (.073, .300, -.158), 'foot': (.068, .146, -.292), 'toe': (.068, .028, -.262), 'brow': (.045, .708, .290), 'idx': (.060, .758, .290), 'idx2': (.0300, .6865, .3580), 'eye': (.0300, .6865, .3580), 'thumb': (.060, .02, .17), 'twF': (.071, .22, .13), 'twA': (.066, .44, .17)}
MEIO = {'hips': (0, .470, -.235), 'spine': (0, .478, -.110), 'chest': (0, .480, .040), 'neck': (0, .515, .180), 'head': (0, .652, .292), 'jaw': (0, .640, .330), 'lids': (0, .6375, .372), 'hair': (0, .497, -.312), 'lipL': (0, .522, -.384), 'lipR': (0, .566, -.450), 'lipU': (0, .628, -.496), 'fin2L': (0, .562, .212), 'fin2R': (0, .5, 0)}
DC = (0, -.030, -.022)   # the head is written higher and farther forward than the dog carries it
CABECA = {'head', 'jaw', 'lids', 'browL', 'browR', 'idxL', 'idxR', 'idx2L', 'idx2R', 'eyeL', 'eyeR'}
def junta(n):
    x, y, z = MEIO[n] if n in MEIO else LADO[n[:-1]]; x = -x if n not in MEIO and n[-1] == 'R' else x; k = 1 if n in CABECA else 0; return (x + k * DC[0], y + k * DC[1], z + k * DC[2])
J = np.array([junta(n) for n in NOMES], float)
PAI = [-1, 0, 1, 2, 3, 4, 5, 4, 2, 8, 9, 10, 11, 3, 12, 2, 15, 16, 17, 18, 19, 19, 0, 22, 23, 24, 0, 26, 27, 28, 0, 4, 4, 30, 33, 34, 4, 7, 4, 36, 4, 10, 17, 8, 15]
v = lambda *a: np.array(a, float)


def corpo(p):
    h = p - np.array(DC); hx = np.c_[np.abs(h[:, 0]), h[:, 1:]]; ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; q = np.c_[p[:, 0], p[:, 2], p[:, 1]]
    #   along the back: place, half width, height above the line, depth below it, the line
    tronco = S.tube(q, [(-.338, .016, .016, .022, .472), (-.318, .044, .034, .050, .470), (-.270, .068, .054, .080, .466), (-.205, .073, .060, .090, .462), (-.125, .065, .056, .086, .466), (-.050, .070, .058, .104, .465), (.020, .082, .063, .134, .462), (.090, .088, .070, .154, .461), (.150, .084, .074, .152, .463), (.200, .068, .068, .120, .466), (.246, .034, .044, .068, .462)], 2.15)
    pesc = S.smin(S.cone(p, (0, .488, .140), (0, .606, .240), .084, .064), S.ell(p, (0, .466, .205), (.054, .066, .048)), .05)
    # front leg: shoulder, upper arm, elbow, forearm, wrist, paw
    ombro = S.ell(S.rot(ax, (.060, .440, .150), 'x', -24), (.058, .440, .150), (.031, .092, .050)); braco = S.chain(ax, [(.066, .402, .186), (.070, .345, .150), (.071, .288, .120)], [.036, .033, .0255], .004)
    ante = S.chain(ax, [(.071, .290, .121), (.071, .250, .128), (.068, .165, .140), (.068, .124, .143)], [.0250, .0235, .0170, .0168], .003); mao = S.chain(ax, [(.068, .124, .143), (.068, .060, .150), (.068, .032, .160)], [.0168, .0156, .0176], .003); pata = S.smin(S.ell(ax, (.068, .0215, .172), (.0215, .0200, .0300)), S.union([S.ell(ax, (.068 + d, .0165, .197 - .20 * abs(d)), (.0072, .0135, .0155)) for d in (-.0165, -.0056, .0056, .0165)], .003), .008)
    # hind leg: ham, knee, shank, hock, paw
    coxa = S.smin(S.ell(S.rot(ax, (.054, .390, -.215), 'x', 18), (.054, .390, -.215), (.034, .098, .072)), S.chain(ax, [(.060, .400, -.205), (.070, .320, -.170), (.072, .296, -.160)], [.050, .043, .034], .006), .03); coxa = S.smin(coxa, S.chain(ax, [(.062, .350, -.236), (.068, .285, -.240), (.068, .205, -.278)], [.044, .029, .0125], .004), .02)
    canela = S.chain(ax, [(.072, .300, -.164), (.071, .240, -.216), (.068, .170, -.276), (.068, .146, -.292)], [.0335, .0245, .0158, .0150], .003); tarso = S.chain(ax, [(.068, .152, -.298), (.068, .110, -.286), (.068, .040, -.266)], [.0146, .0138, .0162], .003); pe = S.smin(S.ell(ax, (.068, .0205, -.250), (.0205, .0195, .0290)), S.union([S.ell(ax, (.068 + d, .0160, -.226 - .20 * abs(d)), (.0070, .0130, .0150)) for d in (-.0160, -.0054, .0054, .0160)], .003), .008)
    # head: skull, brow, cheeks, muzzle; the mouth is cut flat, the lower jaw is a piece of its own
    cran = S.union([S.ell(h, (0, .681, .308), (.0610, .0520, .0680)), S.ell(hx, (.025, .706, .336), (.024, .017, .026)), S.ell(hx, (.036, .654, .322), (.030, .035, .045))], .022)
    foc = S.union([S.cone(h, (0, .667, .350), (0, .656, .440), .0385, .0262), S.ell(hx, (.0165, .6440, .4120), (.0150, .0160, .0420)), S.ell(h, (0, .6680, .4000), (.0205, .0155, .0520))], .012)
    cab = S.smin(cran, foc, .022); cab = S.smax(cab, -S.ell(hx, (.0340, .6880, .3710), (.0125, .0100, .0095)), .006); beico = np.clip((hx[:, 0] - .0125) / .0095, 0, 1); boca = (.6372 - .10 * (h[:, 2] - .40) - .0085 * beico ** 2 * (3 - 2 * beico) * np.clip((.462 - h[:, 2]) / .02, 0, 1)) - h[:, 1]; cab = np.where(h[:, 2] > .335, S.smax(cab, boca, .004), S.smax(cab, boca - 1.6 * (.335 - h[:, 2]), .008))
    # the ears: a leaf that stands up, folds over and hangs to the front
    n0 = v(.50, 0, .866); a0 = v(.866, 0, -.50); C0 = np.array([(.045, .702, .290), (.051, .726, .286), (.056, .746, .286), (.061, .7565, .2925), (.0665, .751, .3025), (.0710, .733, .3080), (.0745, .710, .3105)]); R0 = [.0230, .0260, .0245, .0230, .0205, .0145, .0050]; T0 = np.linspace(0, 6, 15); orelha = None
    for k in T0: m = min(5, int(k)); u = k - m; c = C0[m] * (1 - u) + C0[m + 1] * u; w = R0[m] * (1 - u) + R0[m + 1] * u; l = C0[min(6, m + 1)] - C0[m]; l /= np.linalg.norm(l); n1 = np.cross(a0, l); q1 = hx - c; e = np.c_[q1 @ a0, q1 @ l, q1 @ n1] ; e[:, 2] += (e[:, 0] / w) ** 2 * .005; q2 = S.ell(e, (0, 0, 0), (w, .0105, .0040)); orelha = q2 if orelha is None else S.smin(orelha, q2, .005)
    rabo = S.chain(p, [(0, .490, -.300), (0, .506, -.350), (0, .530, -.396), (0, .566, -.450), (0, .600, -.480), (0, .650, -.505), (0, .690, -.510)], [.0260, .0235, .0230, .0225, .0205, .0150, .0050], .003)
    perna = S.union([S.smin(coxa, canela, .020), tarso], .010); perna = S.smin(perna, pe, .010); frente = S.union([S.smin(ombro, braco, .030), ante], .014); frente = S.union([frente, mao], .010); frente = S.smin(frente, pata, .010)
    d = S.smin(tronco, pesc, .055); d = S.smin(d, frente, .024); d = S.smin(d, perna, .026); d = S.smin(d, S.smin(S.smin(cab, S.ell(h, (0, .640, .270), (.056, .052, .054)), .03), S.ell(h, (0, .617, .308), (.0370, .0250, .0480)), .014), .024); d = S.smin(d, rabo, .018); d = S.smin(d, orelha, .008)
    nariz = S.smin(S.ell(h, (0, .6670, .4610), (.0165, .0120, .0105)), S.ell(h, (0, .6590, .4580), (.0110, .0105, .0100)), .006); furo = S.ell(hx, (.0084, .6665, .4710), (.0032, .0026, .0040)); nariz = S.smax(nariz, -furo, .002); return S.smin(d, nariz, .003)


def mandibula(p):
    p = p - np.array(DC); x = np.abs(p[:, 0]); q = S.union([S.cone(p, (0, .6280, .345), (0, .6315, .4350), .0226, .0148), S.ell(np.c_[x, p[:, 1:]], (.0170, .6300, .3450), (.0115, .0120, .0270))], .012); u = np.clip((x - .0118) / .0095, 0, 1); return S.smax(q, p[:, 1] - (.6374 - .10 * (p[:, 2] - .40) - .0075 * u * u * (3 - 2 * u)), .002)


def lingua(p): return S.ell(p - np.array(DC), (0, .6362, .4010), (.0112, .0028, .0380))


def pelo(p, n):
    """Coat: caramel, deeper along the back, cream below, on the chest, the socks and the tip of the tail."""
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; st = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((t - a) / (b - a), 0, 1)); g = .5 + .5 * S.noise(p * v(1, 1, .5), 26, 8); f = .5 + .5 * S.noise(p, 9, 3); c = np.tile(hexc('ad7a42'), (len(p), 1)); mix = lambda c, h, k: c + (np.array(hexc(h)) - c) * np.clip(k, 0, 1)[:, None]
    c = mix(c, 'be8c52', g * .7); c = mix(c, '8c5f32', st(.495, .545, y) * st(.24, .12, z) * (.40 + .45 * f)); c = mix(c, '8c5f32', st(-.32, -.37, z) * st(.0, .6, n[:, 1]) * .5)
    dentro = st(.15, .75, np.where(p[:, 0] > 0, -n[:, 0], n[:, 0])) * st(.40, .33, y) * st(.035, .055, x)   # the inner side of the legs
    c = mix(c, 'dcc294', dentro * .75); c = mix(c, 'e0c99c', st(-.25, -.85, n[:, 1]) * st(.50, .40, y) * st(.10, .18, y) * .85); c = mix(c, 'e9d8b2', st(.200, .245, z) * st(.56, .48, y) * st(.33, .40, y) * st(.050, .016, x) * .9)
    c = mix(c, 'cfb07c', st(.150, .040, y) * .55); c = mix(c, 'eadbb8', st(.040, .018, y) * .75); c = mix(c, 'e9d8b4', st(-.492, -.508, z) * st(.60, .66, y) * .9)
    hx, hy, hz = x, y - DC[1], z - DC[2]; cab = st(.262, .29, hz) * st(.60, .62, hy); c = mix(c, '9a6d3c', cab * st(.665, .71, hy) * st(.365, .33, hz) * .45); c = mix(c, 'e2cda2', cab * st(.300, .335, hz) * st(.662, .642, hy) * st(.010, .024, hx) * .8); c = mix(c, 'e2cda2', st(.18, .22, z) * st(.60, .64, hy) * st(.665, .64, hy) * st(.045, .02, x) * .5); c = mix(c, 'dfc99c', np.exp(-(((hx - .021) / .010) ** 2 + ((hy - .708) / .007) ** 2)) * st(.33, .345, hz) * .6)
    c = mix(c, '5f4228', cab * st(.395, .452, hz) * st(.638, .664, hy) * .42); c = mix(c, '4a3426', cab * st(.330, .350, hz) * st(.6445, .6385, hy) * .75)   # muzzle, and the dark line of the lips
    c = mix(c, '7d5530', st(.715, .735, hy) * st(.030, .042, hx) * .75); c = mix(c, 'c99a80', st(.715, .73, hy) * st(.040, .046, hx) * st(.35, .75, n[:, 2] * .87 + np.where(p[:, 0] > 0, 1, -1) * n[:, 0] * .5) * st(.300, .292, hz) * .6)   # darker ears, pink inside
    olho = np.exp(-(np.linalg.norm((np.c_[hx, hy, hz] - v(.0320, .6868, .3665)) / v(.0165, .0118, .0145), axis=1)) ** 4); c = mix(c, '2c1b10', olho * .92); c = mix(c, '1a1310', st(.4490, .4535, hz) * st(.6490, .6530, hy)); c = mix(c, '5a2a2c', cab * st(.336, .345, hz) * st(-.80, -.97, n[:, 1]) * st(.6440, .6400, hy)); c = mix(c, '3a2a22', st(.006, .001, y))
    return c


def pesos(p, tri):
    """Which bones move each point: the ones it is closest to, measured in the thickness of the limb, evened out over its neighbours."""
    s = np.sign(p[:, 0]) + (p[:, 0] == 0); q = np.c_[np.abs(p[:, 0]), p[:, 1:]]; x, y, z = q.T; B = []
    def osso(iL, iR, a, b, r, onde=None):
        a, b = v(*a), v(*b); ab = b - a; t = np.clip(((q - a) @ ab) / (ab @ ab), 0, 1); n = np.linalg.norm(q - a - t[:, None] * ab, axis=1) / r; n = n if onde is None else np.where(onde, n, 9.)
        if iR is None: B.append((iL, n))
        else: B.append((iL, np.where(s > 0, n, 9.))); B.append((iR, np.where(s < 0, n, 9.)))
    F, T, R = (z > .02) & (y < .53), (z < -.09) & (y < .52), (z < -.285) & (y > .44); D = LADO
    osso(0, None, (0, .465, -.300), (0, .470, -.185), .086); osso(1, None, (0, .470, -.165), (0, .468, -.035), .086); osso(2, None, (0, .450, -.010), (0, .455, .165), .112); osso(3, None, (0, .512, .170), (0, .590, .232), .070); osso(4, None, (0, .650, .262), (0, .625, .433), .052, y > .565)
    osso(8, 15, D['clav'], (.066, .410, .170), .046, F & (x > .028)); osso(9, 16, (.069, .390, .184), (.072, .305, .130), .034, F & (y < .45)); osso(10, 17, (.072, .272, .124), D['hand'], .025, F & (y < .36)); osso(11, 18, (.068, .112, .144), (.068, .046, .153), .020, F & (y < .20)); osso(12, 19, (.068, .024, .160), (.068, .018, .198), .024, F & (y < .10))
    osso(22, 26, (.060, .410, -.222), (.071, .318, -.168), .056, T & (x > .018)); osso(23, 27, (.072, .278, -.182), (.068, .166, -.280), .028, T & (y < .37)); osso(24, 28, (.068, .134, -.292), (.068, .050, -.268), .020, T & (y < .21)); osso(25, 29, (.068, .024, -.256), (.068, .018, -.226), .024, T & (y < .10))
    for i, (a, b) in ((30, ((0, .500, -.320), (0, .516, -.372))), (33, ((0, .528, -.394), (0, .558, -.440))), (34, ((0, .574, -.458), (0, .618, -.490))), (35, ((0, .640, -.500), (0, .690, -.510)))): osso(i, None, a, b, .024, R)
    E = (y > .676) & (x > .026) & (z < .312); osso(7, 36, (.047, .686, .266), (.056, .716, .263), .020, E); osso(37, 39, (.066, .731, .276), (.078, .700, .299), .018, (y > .682) & (x > .040) & (z < .325))
    N = np.stack([n for _, n in B], 1); m = N.min(1, keepdims=True); W = np.clip(1 - (N - m) / .55, 0, 1) ** 2; W *= N < 8; O = np.zeros((len(p), 45));
    for k, (i, _) in enumerate(B): O[:, i] += W[:, k]
    O /= O.sum(1, keepdims=True); from scipy.sparse import coo_matrix; e = np.r_[tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]; A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(p),) * 2).tocsr(); A = A + A.T; g = np.asarray(A.sum(1)).ravel()[:, None] + 1e-9
    for _ in range(max(1, int(4 * (len(p) / 5000) ** .5))): O = .5 * O + .5 * (A @ O) / g
    k = np.argsort(-O, 1)[:, :4]; w = np.take_along_axis(O, k, 1); w[w < .02] = 0; w /= w.sum(1, keepdims=True); return k, w


def esfera(c, r, nu, nv, corte=None):
    """A ball, or the cap of it above a plane (eyelid): points, faces."""
    U = np.linspace(0, 1, nu + 1)[:-1] * 2 * math.pi; T = np.linspace(0, math.pi if corte is None else corte, nv + 1); P = [(0, 1, 0)] + [(math.sin(t) * math.sin(u), math.cos(t), math.sin(t) * math.cos(u)) for t in T[1:] for u in U]; F = [(0, 1 + i, 1 + (i + 1) % nu) for i in range(nu)] + [(1 + (j - 1) * nu + i, 1 + j * nu + i, 1 + j * nu + (i + 1) % nu) for j in range(1, nv) for i in range(nu)] + [(1 + (j - 1) * nu + i, 1 + j * nu + (i + 1) % nu, 1 + (j - 1) * nu + (i + 1) % nu) for j in range(1, nv) for i in range(nu)]
    P = np.array(P); return P * r + v(*c), P, np.array(F)


PELO, OLHO, COURO, PELE = 40, 41, 15, 42   # short coat, wet, the colour of the accessories (collar), everything else
_M = {}
def nivel(L):
    X, N, C, K, W, I, G, o = [], [], [], [], [], [], [], 0
    def poe(P, n, c, k, w, F, pbr):
        nonlocal o; X.append(P); N.append(n); C.append(np.broadcast_to(c, (len(P), 3))); K.append(k); W.append(w); I.append(np.asarray(F) + o); G.append(np.broadcast_to(np.array(pbr, float), (len(P), 4))); o += len(P)
    um = lambda P, i: (np.c_[np.full(len(P), i), np.zeros((len(P), 3), int)], np.c_[np.ones(len(P)), np.zeros((len(P), 3))])
    for nome, f, lo, hi, h, tris in (('corpo', corpo, (-.125, -.004, -.530), (.125, .760, .470), .0042, (11500, 2900, 760)), ('mandibula', mandibula, (-.045, .560, .275), (.045, .620, .440), .0022, (620, 170, 40)), ('lingua', lingua, (-.02, .596, .330), (.02, .616, .424), .0018, (260, 70, 0))):
        if not tris[L]: continue
        if nome not in _M: a, b = S.mesh(f, lo, hi, h); _M[nome] = a.astype(np.float32), b.astype(np.int32); print(nome, len(a), flush=True)
        P, F = FS.simplify(*_M[nome], target_count=tris[L], agg=4 if L < 2 else 7); P = P.astype(float); n = S.grad(f, P, .0010 if L < 2 else .003)
        if nome == 'corpo': k, w = pesos(P, F); c = pelo(P, n); nz = (P[:, 2] > .4300) & (P[:, 1] > .618) & (P[:, 1] < .652); poe(P, n, c, k, w, F, (.92, 0, PELO / 255, .0)); G[-1] = np.where(nz[:, None], np.array((.38, 0, OLHO / 255, 0)), G[-1])
        elif nome == 'mandibula': c = np.where((n[:, 1] > .75)[:, None], hexc('7a3e40'), hexc('d9c094')); poe(P, n, c, *um(P, 5), F, (.92, 0, PELO / 255, 0))
        else: poe(P, n, np.array(hexc('d8707a')), *um(P, 6), F, (.32, 0, PELE / 255, 0))
    for s, ol, pa in ((1, 31, 38), (-1, 32, 40)):
        c0 = (s * .0300, .6865 + DC[1], .3580 + DC[2]); nu, nv = ((20, 12), (10, 6), (6, 4))[L]; P, n, F = esfera(c0, .0118, nu, nv); eixo = v(s * .52, .06, .85); eixo /= np.linalg.norm(eixo); a = n @ eixo; c = np.where((a > .90)[:, None], hexc('0b0705'), np.where((a > .55)[:, None], hexc('4a2a12'), hexc('d8cfc0'))); poe(P, n, c, *um(P, ol), F, (.10, 0, OLHO / 255, 0))
        if L < 2: P, n, F = esfera((0, 0, 0), .0127, nu, max(5, nv // 2 + 1), 1.78); r = np.array(((1, 0, 0), (0, math.cos(-.88), -math.sin(-.88)), (0, math.sin(-.88), math.cos(-.88)))); P, n = P @ r.T + v(*c0), n @ r.T; c = np.tile(hexc('8f6435'), (len(P), 1)); c[-2 * nu:-nu] = hexc('1d120a'); poe(P, n, c, *um(P, pa), F, (.92, 0, PELO / 255, 0))   # the line of shut eyes, which slips under the brow when they open
    # the collar of a dog that has found somebody: until then it is kept inside of the chest
    nu, nv = ((40, 8), (18, 5), (9, 4))[L]; d = v(0, .5150, .8572); e = v(1, 0, 0); g = np.cross(d, e); c0 = v(0, .5560, .2020); P, n = [], []
    for i in range(nu):
        t = i / nu * 2 * math.pi; r = e * math.cos(t) * 1.0 + g * math.sin(t) * 1.06; R = .0735
        for j in range(nv): u = j / nv * 2 * math.pi; P.append(c0 + r * (R + .0035 * math.cos(u)) + d * .0105 * math.sin(u)); n.append(r * math.cos(u) + d * math.sin(u) * .35)
    n = np.array(n); n /= np.linalg.norm(n, axis=1)[:, None]; F = [(i * nv + j, ((i + 1) % nu) * nv + j, ((i + 1) % nu) * nv + (j + 1) % nv) for i in range(nu) for j in range(nv)] + [(i * nv + j, ((i + 1) % nu) * nv + (j + 1) % nv, i * nv + (j + 1) % nv) for i in range(nu) for j in range(nv)]; P = np.array(P); A = np.array(F); t = np.cross(P[A[0, 1]] - P[A[0, 0]], P[A[0, 2]] - P[A[0, 0]]); A = A[:, ::-1] if t @ n[A[0, 0]] < 0 else A; poe(P, n, np.array((1., 1., 1.)), *um(P, 13), A, (.55, 0, COURO / 255, 0))
    if L < 2: P, n, F = esfera(tuple(c0 - g * .0800 - d * .004 + v(0, -.012, 0)), .0095, 12 if L == 0 else 7, 7 if L == 0 else 4); P[:, 2] = (P[:, 2] - P[:, 2].mean()) * .35 + P[:, 2].mean(); poe(P, n, np.array(hexc('d8b04a')), *um(P, 13), F, (.30, .9, PELE / 255, 0))
    X, N, C, K, W, I, G = np.concatenate(X), np.concatenate(N), np.concatenate(C), np.concatenate(K), np.concatenate(W), np.concatenate(I), np.concatenate(G)
    ao = ambient(np.c_[X[:, 0], -X[:, 2], X[:, 1]], np.c_[N[:, 0], -N[:, 2], N[:, 1]], BVHTree.FromPolygons([(float(a), -float(c), float(b)) for a, b, c in X], [tuple(int(q) for q in f) for f in I if K[f[0], 0] != 13]), 40 if L == 0 else 20, .07, None) if L < 2 else np.clip(.75 + .25 * N[:, 1], .55, 1); ao = np.clip(.25 + .75 * ao, 0, 1); ao[K[:, 0] == 13] = 1.
    return X, N, np.c_[C, ao], G, K, W, I


def grava(out):
    J_ = {n: [round(float(q), 5) for q in J[i]] for i, n in enumerate(NOMES)}; ex = dict(h=1., f=0, bones=NOMES, joints=J_, parent=PAI, slots={str(k): c for k, c in ((10, [1, 1, 1]), (11, [1, 1, 1]), (12, [1, 1, 1]), (13, [1, 1, 1]), (14, [1, 1, 1]), (15, [.76, .12, .10]), (16, [.3, .18, .1]))}, top='pelo', smile=[[0, 0, 0], [0, 0, 0], [0, 0, 0]])
    bin_, views, acc, meshes, nodes = b'', [], [], [], []
    def dado(a, tipo, ct, norm=False, mm=False, alvo=34962):
        nonlocal bin_; b = a.tobytes(); bin_ += b'\0' * (-len(bin_) % 4); views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=len(b), target=alvo)); bin_ += b; q = dict(bufferView=len(views) - 1, componentType=ct, count=len(a), type=tipo); norm and q.update(normalized=True); mm and q.update(min=a.min(0).tolist(), max=a.max(0).tolist()); acc.append(q); return len(acc) - 1
    for L in range(3):
        X, N, C, G, K, W, I = nivel(L); u8 = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8); w = np.round(W * 255).astype(int); w[:, 0] += 255 - w.sum(1); print('nivel', L, len(X), 'pontos', len(I), 'faces', flush=True)
        meshes.append(dict(name=f'body.{L}', primitives=[dict(attributes=dict(POSITION=dado(X.astype(np.float32), 'VEC3', 5126, mm=True), NORMAL=dado(N.astype(np.float32), 'VEC3', 5126), COLOR_0=dado(u8(C), 'VEC4', 5121, True), _PBR=dado(u8(G), 'VEC4', 5121, True), JOINTS_0=dado(K.astype(np.uint8), 'VEC4', 5121), WEIGHTS_0=dado(w.astype(np.uint8), 'VEC4', 5121, True), TEXCOORD_0=dado(np.zeros((len(X), 2), np.float32), 'VEC2', 5126)), indices=dado(I.astype(np.uint32).ravel(), 'SCALAR', 5125, alvo=34963), mode=4)])); nodes.append(dict(name=f'body.{L}', mesh=L, extras=ex))
    js = json.dumps(dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0, 1, 2])], nodes=nodes, meshes=meshes, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bin_))]), separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); bin_ += b'\0' * (-len(bin_) % 4)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bin_)


if __name__ == '__main__': grava(sys.argv[1] if len(sys.argv) > 1 else 'caramelo.glb')
