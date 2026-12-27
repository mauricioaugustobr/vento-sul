"""O Desbravador, the pioneer of Chapecó in welded copper sheet (Paulo de Siqueira, 1981), measured on photographs of the monument: poncho of ribbed plates drawn up over the right arm, axe on the ground in the right hand, a branch of laurel in the raised left one, brimmed hat, neckerchief, boots, and the leaning walls of slate it stands on. One unit = the 8.4 m from the soles to the crown of the hat."""
import math
import numpy as np
from scipy.interpolate import PchipInterpolator as Pc
import sdf as S
from comum import *
from esculturas import v3, talha, junta, mao, face, orelha, barba_cheia, local, coluna, poli, tint, step, lerp, prega

ALT, PED = 8.4, 3.0; CAM = (.42, -.165, 2.02)  # where the photograph was taken from, in units: right of the axis, below the feet, in front


def ft(P, z):
    """Points read off the photograph, brought to the plane z of the figure (what stands nearer to the camera looks higher and further out)."""
    k = 1 - z / CAM[2]; return [(CAM[0] + (x - CAM[0]) * k, CAM[1] + (y - CAM[1]) * k) for x, y in P]


def linha(p, L):
    """Distance to polylines in the plane of the picture."""
    d = np.full(len(p), 9.); P = p[:, :2]
    for Q in L:
        Q = np.asarray(Q, float)
        for a, b in zip(Q[:-1], Q[1:]): e = b - a; w = P - a; t = np.clip((w @ e) / (e @ e), 0, 1); q = w - t[:, None] * e; d = np.minimum(d, np.hypot(q[:, 0], q[:, 1]))
    return d


# the seams of the plates, front (poncho, then sleeve) and back
PONCHO = [ft(q, .105) for q in ([(-.014, .752), (-.010, .664), (-.026, .640), (-.003, .456), (.001, .388), (.020, .345)], [(.062, .800), (.065, .757), (.068, .655), (.080, .540), (.093, .444), (.119, .296), (.128, .230)], [(.099, .678), (.119, .493), (.140, .370), (.155, .270), (.160, .120)], [(-.083, .809), (-.080, .655), (-.122, .638), (-.120, .570), (-.080, .507)], [(-.151, .825), (-.133, .730), (-.111, .643)], [(-.193, .809), (-.179, .729), (-.159, .652)])]; DOBRA = [ft([(-.202, .647), (-.117, .634), (-.072, .649), (.065, .662)], .105)]
OMBRO = [ft(q, .06) for q in ([(-.262, .745), (-.179, .7145)], [(-.262, .702), (-.170, .686)], [(-.225, .782), (-.179, .725)])]
MANGA = [ft(q, .075) for q in ([(.120, .850), (.093, .769), (.066, .729), (.068, .655)], [(.185, .850), (.179, .735), (.213, .649), (.287, .518)], [(.250, .850), (.265, .780), (.299, .677), (.338, .593)], [(.099, .683), (.157, .575), (.179, .479)])]
COSTAS = [[(x, .80), (x * 1.12 - .010, .55), (x * 1.22 - .012, .30), (x * 1.20 - .012, .04)] for x in (-.145, -.095, -.045, .005, .055, .105)] + [[(.19, .85), (.20, .66), (.235, .50)], [(.27, .85), (.29, .68), (.31, .55)]]
# what the poncho leaves open in front: the arch over the axe hand and the hem that sweeps down to the left foot
CORTE = [(-.45, .590)] + ft([(-.190, .592), (-.140, .574), (-.093, .540), (-.070, .478), (-.069, .440), (-.084, .392), (-.040, .366), (.017, .339), (.060, .300), (.096, .263), (.122, .215), (.140, .160), (.160, .090), (.172, .030)], .11) + [(.176, -.08), (-.45, -.08)]
VEU = [(.075, .870), (.117, .851), (.185, .866), (.247, .884), (.287, .934), (.318, .946), (.367, .911), (.392, .868), (.399, .820), (.392, .740), (.369, .649), (.345, .580), (.330, .541), (.285, .508), (.236, .484), (.173, .473), (.110, .500), (.070, .640)]
SAIA = [ft(q, .10) for q in ([(-.032, .330), (-.008, .345), (.017, .339), (-.010, .306), (-.032, .277), (-.041, .200), (-.041, .139), (-.060, .160), (-.069, .205), (-.058, .262)], [(.017, .339), (.037, .286), (.030, .190), (.021, .086), (-.012, .108), (-.041, .139), (-.041, .200), (-.032, .277), (-.010, .306)], [(.017, .339), (.045, .310), (.073, .257), (.070, .160), (.067, .073), (.044, .078), (.021, .086), (.030, .190), (.037, .286)], [(.076, .262), (.102, .264), (.130, .200), (.155, .132), (.175, .034), (.142, .040), (.116, .047), (.098, .140)])]
FORRO = ft([(-.088, .398), (.022, .342), (-.025, .322), (-.090, .345)], .105)
CAUDA = ft([(-.070, .146), (-.035, .124), (-.010, .095), (.042, .094), (.042, -.03), (-.046, -.03), (-.058, .060)], .08)
YB = [.015, .10, .20, .35, .46, .54, .62, .70, .78, .815, .840, .858]; XL = [-.128, -.186, -.198, -.200, -.200, -.204, -.214, -.226, -.212, -.180, -.116, -.052]; XR = [.176, .182, .186, .187, .185, .182, .177, .172, .164, .148, .108, .052]; DB = [.112, .122, .126, .124, .119, .116, .116, .108, .082, .056, .036, .024]
PLACAS = (.360, .313, .224, .168, .114)


def _perna(p):
    """The right boot: five overlapping greaves, instep and sole, the garter with its two balls at the knee."""
    x, y, z = p.T; saw = sum(np.where((y > a) & (y < b), .0085 * np.clip(1 - (y - a) / (b - a), 0, 1) ** 1.5, 0) for a, b in zip(PLACAS[1:] + (.05,), PLACAS)); saw = np.where(y > .36, .004, saw)
    d = S.chain(p, [(-.088, .50, -.010), (-.100, .36, .030), (-.100, .235, .052), (-.092, .100, .028), (-.092, .035, .024)], [.062, .054, .046, .037, .040], .02) - saw; q = S.rot(p, (-.092, .02, .03), 'y', -50); pe = S.smax(S.union([S.ell(q, (-.092, .022, .080), (.038, .032, .078)), S.cone(q, (-.092, .055, .030), (-.092, .030, .080), .040, .026)], .02), -y, .002); sola = S.smax(S.smax(S.ell(q, (-.092, .0, .080), (.043, .05, .084)), y - .009, .002), -y, .001); vira = S.smax(S.ell(q, (-.092, .022, .080), (.0415, .0345, .0815)), np.abs(y - .0165) - .0022, .001)
    bola = S.union([S.ell(p, (-.1240, .256, .098), (.0175, .0175, .0165)), S.ell(p, (-.0880, .258, .106), (.0195, .0195, .0180))], .002); laco = [S.smax(poli(p, T), np.abs(z - c) - .0045, .002) for T, c in (([(-.114, .2817), (-.098, .292), (-.0803, .2945), (-.0866, .2756), (-.100, .272)], .106), ([(-.1113, .262), (-.0834, .2253), (-.1240, .2238)], .110))]
    return S.union([d, pe, sola, vira, bola] + laco, .0035)


BOCA = ft([(.289, .960), (.293, .925), (.300, .872), (.313, .825), (.337, .744), (.366, .662), (.376, .690), (.386, .735), (.391, .800), (.389, .850), (.374, .893), (.360, .925), (.350, .965)], .05)


def _boca(p): return S.smax(poli(p, BOCA), -.046 - p[:, 2], .006)


def _corpo():
    cx, W, D = (np.array(XL) + np.array(XR)) / 2, (np.array(XR) - np.array(XL)) / 2, np.array(DB); C = Pc(YB, cx)
    def corpo(p):
        x, y, z = p.T; q = np.c_[x - C(np.clip(y, YB[0], YB[-1])), y, z]; frente = step(-.02, .03, z); d0, a = coluna(q, YB, W, D, 0.); fio = lerp(linha(p, COSTAS), np.minimum(linha(p, PONCHO), linha(p, OMBRO)), frente); chapa = .0030 * S.noise(p, 13, 3) * step(.02, .06, np.abs(fio))
        d0 = d0 - .0046 * np.exp(-(fio / .0062) ** 2) - chapa * .6 - .0045 * step(-.0022, .0022, y - np.interp(x, [-.18, -.10, -.06, .07], [.607, .594, .608, .621])) * np.exp(-np.maximum(y - .607, 0) / .05) * frente * step(.085, .06, x); d0 = S.smax(d0, y - .860, .004); d0 = S.smax(d0, .012 - y, .003)
        oco = S.smax(d0 + .0125, y - .700, .03); poncho = S.smax(d0, -oco, .003); poncho = S.smax(poncho, -S.smax(poli(p, CORTE), .010 - z, .004), .003)
        # the hem turned outwards, a lip that catches the light
        deb = np.abs(-poli(p, CORTE) - .012) - .0105; poncho = poncho + .0036 * step(.0015, -.0015, deb) * step(.012, .02, z) * step(.405, .43, y) * step(.600, .585, y); lab = S.smax(np.abs(poli(p, CORTE) + .001) - .0042, S.smax(d0 - .0035, -d0 - .036, .002), .002); poncho = S.smin(poncho, S.smax(lab, np.maximum(.02 - z, y - .600), .003), .002)
        # right arm under the poncho, drawn up by the hand on the axe
        m = S.chain(p, [(-.150, .780, .000), (-.196, .670, .012), (-.214, .575, .056)], [.066, .058, .044], .03) - .0042 * np.exp(-(linha(p, OMBRO) / .006) ** 2); m = S.smax(m, -(S.chain(p, [(-.214, .590, .050), (-.226, .520, .085)], [.030, .040], .01)), .004)
        # the wing of the left sleeve: the arm level, the cloth hanging from it, open in front at the wrist
        fm = linha(p, MANGA); braco = S.chain(p, [(.085, .775, .000), (.190, .785, .010), (.292, .812, .016), (.304, .880, .030)], [.082, .079, .074, .046], .03); pol = poli(p, VEU); esp = .048 + .020 * step(.86, .60, y) * step(.42, .20, x) - .022 * step(.62, .48, y); veu = S.smax(pol, np.abs(z + .020) - esp, .030); asa = S.union([S.smax(braco, pol, .012), veu], .034) - .0044 * np.exp(-(fm / .0062) ** 2) * frente - .0044 * np.exp(-(linha(p, COSTAS) / .0062) ** 2) * (1 - frente) - chapa * .6
        asa = S.smax(asa, -_boca(p), .004)
        d = S.union([poncho, m], .012); d = S.smin(d, asa, .022); d = S.smax(d, -S.smax(S.smax(d0 + .0125, y - .60, .02), .010 - z, .01), .003)
        # skirts under the hem, each plate tilted against the next, and the piece that reaches the ground
        zs = (.100, .112, .100, .090); pl = [S.smax(poli(p, V), np.abs(z - c - t * (x - x0)) - .0075, .003) for V, c, t, x0 in zip(SAIA, zs, (.55, -.42, .50, -.38), (-.03, .01, .05, .13))]; ca = S.smax(poli(p, CAUDA), np.abs(z - .072 + .25 * np.abs(x + .005)) - .010, .004); fo = S.smax(poli(p, FORRO), np.abs(z - .100 + .55 * (y - .33)) - .0060, .002); d = S.union([d, fo] + pl + [ca], .003)
        pe = S.rot(p, (.142, .02, .03), 'y', 10); e = S.smax(S.union([S.ell(pe, (.142, .020, .040), (.034, .030, .070)), S.cone(pe, (.142, .13, -.02), (.142, .035, -.004), .032, .036)], .02), -y, .002); vira = S.smax(S.ell(pe, (.142, .020, .040), (.0375, .0325, .0735)), np.abs(y - .0165) - .0022, .001)
        caco = [S.smax(poli(p, T), np.abs(z - c) - .0042, .002) for T, c in (([(.170, .108), (.236, .074), (.186, .036), (.168, .060)], -.030), ([(.178, .188), (.206, .170), (.180, .156)], -.040), ([(.318, .528), (.338, .531), (.322, .518)], -.012))]
        return S.union([d, _perna(p), e, vira] + caco, .003)
    return corpo


CABO = (-.1915, .108)


def _punho(p, w, d, n, e, alto, lado, curva):
    """A fist round a stick: a hand stretched across the four fingers, for the sculptor made them as thick as the stick is long."""
    d = v3(*d) / np.linalg.norm(d); s = np.cross(d, v3(*n)) * lado; s /= np.linalg.norm(s); q = p - v3(*w); q = q - (q @ s)[:, None] * s * (1 - 1 / alto) + v3(*w); return mao(q, w, d, n, e, 0, curva, lado) * .9


def _maos(p):
    x, y, z = p.T; cx, cz = CABO; md = _punho(p, (cx - .021, .489, .046), (.05, .05, 1.), (1, 0, 0), 1.42, 1.38, 1, 1.42); pd = S.cone(p, (cx - .004, .575, .010), (cx - .019, .490, .052), .032, .025); cabo = S.smax(np.hypot(x - cx, z - cz) - .0172, np.maximum(-y, y - .560), .002); topo = S.smax(S.box(p, (cx + .003, .590, cz), (.0185, .060, .0160), .003), y - .647, .002)
    L = [(cx - .010, .617), (cx - .040, .618), (cx - .080, .631), (cx - .0905, .633), (cx - .0925, .605), (cx - .0920, .575), (cx - .0850, .529), (cx - .040, .536), (cx - .010, .537)]; fio = np.clip((cx - .010 - x) / .082, 0, 1); lam = S.smax(poli(p, L), np.abs(z - cz) - lerp(.0165, .0020, fio ** .8), .0025); olho = S.box(p, (cx + .004, .577, cz), (.0215, .0415, .0195), .004)
    me = _punho(p, (.296, .9200, .062), (.98, .16, -.12), (.12, 0, 1), 1.00, 1.62, -1, 1.50); pe = S.chain(p, [(.308, .845, .040), (.306, .890, .056), (.311, .912, .060)], [.026, .0225, .0180], .01); return S.union([S.union([md, pd], .010), S.union([me, pe], .010), S.union([cabo, topo, lam, olho], .002)], .0015)


BARBA = [(.290, .42, .060), (.250, .20, .150), (.150, .045, .250), (.0, .010, .300)]


def _cabeca(p):
    x, y, z = p.T; c = (.010, .8480, .026); u = local(p, c, .1400, rx=-2, ry=-4); n = S.noise(p, 60, 5); f = S.union([face(u, 1.12, .7, .55), S.smax(S.ell(u, (0, .50, -.08), (.375, .46, .400)), -S.ell(u, (0, .50, .42), (.300, .60, .300)), .03)], .03); a = np.c_[np.abs(u[:, 0]), u[:, 1:]]; fio = .010 * prega(np.arctan2(u[:, 0], u[:, 2]) * 11 + S.noise(u, 6, 3)); ba = S.chain(a, BARBA, [.060, .085, .095, .090], .05) - fio; bi = S.chain(a, [(0, .335, .430), (.085, .326, .418), (.170, .286, .362), (.232, .222, .285)], [.026, .036, .032, .012], .02) - .5 * fio; f = S.smin(S.smin(f, ba, .02), bi, .008) * .1400 - .0008 * n
    pesc = S.cone(p, (.004, .800, -.004), (.008, .868, .006), .044, .040); a = np.arctan2(x - .006, z + .004); ab = S.smax(S.ell(p, (.006, .9445 + 0., -.004), (.0985 + .0030 * np.cos(5 * a + .6), .0100, .1060 + .0030 * np.cos(4 * a))), np.abs(y - .9445 - .10 * (x - .006) * 0 + .35 * (np.maximum(np.hypot(x - .006, z) - .06, 0)) ** 2 * 6 * .12) - .0034, .002); copa = S.smax(S.smax(S.ell(p, (.006, .945, -.006), (.0600, .062, .0660)), y - .9955 - .010 * (np.abs(x - .006) / .05) ** 2, .010), .9445 - y, .002); faixa = S.smax(S.ell(p, (.006, .945, -.006), (.0625, .070, .0685)), np.abs(y - .9560) - .0065, .002)
    def tira(P, y0, y1, e=.0044):
        d = np.full(len(p), 9.); Q = np.asarray(P, float)
        for i, (s, t) in enumerate(zip(Q[:-1], Q[1:])): w = np.c_[x, z] - s; h = t - s; k = np.clip((w @ h) / (h @ h), 0, 1); r = w - k[:, None] * h; d = np.minimum(d, np.hypot(r[:, 0], r[:, 1]))
        return S.smax(S.smax(d - e, y - y1, .002), y0 - y, .002)
    gd = tira([(-.006, .066), (-.040, .076), (-.064, .066), (-.078, .040), (-.094, .046), (-.101, .070), (-.080, .084), (-.055, .078)], .7720, .8130 + .30 * np.maximum(-x - .05, 0)); ge = tira([(.034, .062), (.056, .078), (.082, .076), (.102, .052), (.114, .016), (.108, -.030)], .7900 + .12 * np.maximum(x - .04, 0), .8270 + 5.2 * np.maximum(x - .056, 0) ** 1.6); tras = tira([(-.078, .040), (-.080, -.030), (-.046, -.062), (.010, -.070), (.070, -.060), (.106, -.030)], .806, .850)
    q = S.rot(p, (.012, .7960, .090), 'z', 45); no = S.union([S.box(q, (.012, .7960, .090), (.0215, .0215, .0090), .003), S.smax(np.abs(np.hypot((x - .008) / 1.05, z - .004) - .050) - .006, np.abs(y - .836 + .30 * np.maximum(z, 0)) - .013, .004)], .004); return S.union([S.union([f, pesc], .006), S.union([ab, copa, faixa], .003), gd, ge, tras, no], .002)


# the laurel: leaves pressed to the stem, nine storeys above the fist and four below it, inside the sleeve
def _folhas():
    r = np.random.default_rng(4); F = []; X0, Z0 = .3370, .083
    for i in range(23):
        y = .632 + i * .0247 + r.uniform(-.004, .004); t = i * 2.4 + r.uniform(-.3, .3); c = .010 * (1 if y < 1.16 else .3); F.append(((X0 + c * math.sin(t) + .004 * math.sin(y * 21), y + .030, Z0 + c * math.cos(t)), t, r.uniform(9, 24) * (1 if y < 1.16 else .1), r.uniform(.86, 1.12) * (1.12 if y > 1.16 else 1)))
    return [q for q in F if not .872 < q[0][1] < .978]


FOL = _folhas()


def _ramo(p):
    x, y, z = p.T; d = S.chain(p, [(.339, .625, .078), (.3350, .80, .083), (.3375, .95, .083), (.3340, 1.08, .083), (.3370, 1.185, .083)], [.0034, .0042, .0044, .0036, .0020], .002)
    for c, t, inc, e in FOL:
        m = np.abs(y - c[1]) < .055
        if not m.any(): continue
        q = p[m] - v3(*c); s, k = math.sin(t), math.cos(t); o = q[:, 0] * s + q[:, 2] * k; w = q[:, 0] * k - q[:, 2] * s; a = math.radians(inc); u = q[:, 1] * math.cos(a) + o * math.sin(a); h = -q[:, 1] * math.sin(a) + o * math.cos(a); l = .034 * e; g = np.clip(u / l, -1, 1); larg = .0135 * e * np.sqrt(np.maximum(1 - g * g, 0)) * (1 - .35 * g) + .0008; f = np.maximum(np.maximum(np.abs(w) - larg, np.abs(u) - l), np.abs(h - .22 * np.abs(w)) - .0021) * .85; d[m] = np.minimum(d[m], f)
    return d


def _cor(p, n, k):
    x, y, z = p.T; g = .5 + .5 * S.noise(p, 11, 2); h = S.noise(np.c_[p[:, 0] * 34, p[:, 1] * 2.6, p[:, 2] * 34], 1, 4); base = tint('5a4334', (.65 * g, '463327'), (.45 * step(.1, .9, h), '32241b'), (.22 * step(.4, .95, n[:, 1]), '6b5342')); ouro = lambda f: tint(base, (np.clip(f, 0, 1), 'a67c50'))
    if k == 'corpo':
        fr = step(-.02, .03, z); L = lerp(linha(p, COSTAS), np.minimum(np.minimum(linha(p, PONCHO), linha(p, OMBRO)), np.where(x > .09, linha(p, MANGA), 9.)), fr); f = .50 * np.exp(-(L / .0085) ** 2) + .20 * np.exp(-(L / .022) ** 2); c0 = poli(p, CORTE); alto_ = step(.0, .04, z) * step(.62, .58, y); f = np.maximum(f, .50 * np.exp(-(np.abs(c0) / .0085) ** 2) * alto_); f = np.maximum(f * (1 - .8 * alto_ * step(.41, .43, y) * step(.004, .008, -c0) * step(.020, .016, -c0)), .45 * np.exp(-((c0 + .0235) / .0065) ** 2) * alto_ * step(.40, .43, y)); s = np.minimum.reduce([np.abs(poli(p, V)) for V in SAIA]); f = np.maximum(f, .40 * np.exp(-(s / .0075) ** 2) * step(.03, .06, z) * step(.36, .33, y) * step(.02, .05, y)); per = np.minimum.reduce([np.abs(y - q - .002) for q in PLACAS]); f = np.maximum(f, .75 * np.exp(-(per / .0060) ** 2) * step(-.03, -.05, x) * step(.02, .05, z) * step(.41, .38, y) * step(-.17, -.15, x)); som = np.maximum(step(-.004, .004, .012 - z) * step(.15, .5, n[:, 2]) * step(.60, .52, y) * step(.17, .15, x), step(.005, .002, np.abs(_boca(p))) * step(.052, .040, z)); som = np.maximum(som, step(.0045, .001, S.smax(poli(p, FORRO), np.abs(z - .100 + .55 * (y - .33)) - .0060, .002))); return tint(ouro(f), (.86 * som, '1d120b'))
    if k == 'maos': fio = step(-.300, -.336, x) * step(.54, .56, y); return tint(base, (.55 * step(.2, .9, S.noise(p, 45, 7)) * step(-.1, .6, n[:, 2]), 'a87446'), (.7 * fio, 'c39259'))
    if k == 'cabeca': u = local(p, (.010, .8480, .026), .1400, rx=-2, ry=-4); a = np.c_[np.abs(u[:, 0]), u[:, 1:]]; bg = step(.016, .004, S.chain(a, [(0, .335, .430), (.085, .326, .418), (.170, .286, .362), (.232, .222, .285)], [.026, .036, .032, .012], .02)); bb = step(.030, .008, S.chain(a, BARBA, [.060, .085, .095, .090], .05)); ch = step(.935, .938, y); go = step(.852, .848, y) * step(.050, .062, np.hypot(x, z)); return tint(base, (.75 * ch, '2b1d16'), (.62 * step(-.1, .9, S.noise(p, 52, 7)) * (1 - ch) * (1 - go), 'b07c4a'), (.88 * bb * (1 - bg), '2a1c14'), (.55 * bg, 'b07c4a'), (.80 * step(.035, .0, z) * (1 - ch) * (1 - go), '2e2018'), (go * .30, 'a87446'))
    return tint(base, (np.full(len(p), .35), '3e281c'))


def _dentro(V, d):
    """The points of an outline moved d into it."""
    Q = np.array(V, float); m = Q.mean(0) - Q; return Q + m / np.linalg.norm(m, axis=1)[:, None] * d


def fios(L, z0):
    """The seams, where the torch left the copper bright: narrow raised ribbons laid on the sculpture."""
    f = _corpo(); passo = (.013, .030)[L]; R = [(q, 1) for q in PONCHO + OMBRO + MANGA] + [(q, -1) for q in COSTAS]; C = np.array(CORTE[1:-2]); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N_ = np.c_[-T[:, 1], T[:, 0]]; N_ *= np.sign((N_ * (.3, .9)).sum(1))[:, None]; R += [(C + N_ * .0045, 1), ((C + N_ * .0235)[:6], 1)]; R += [(np.vstack([q, q[:1]]), 1) for q in (_dentro(V, .0050) for V in SAIA)] + [([(-.140, y + .003), (-.100, y - .001), (-.060, y + .004)], 1) for y in PLACAS]
    X, N, C_, I, o = [], [], [], [], 0
    for q, lado in R:
        q = np.asarray(q, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; n = max(3, int(s[-1] / passo) + 1); u = np.linspace(0, s[-1], n); x, y = np.interp(u, s, q[:, 0]), np.interp(u, s, q[:, 1]); zs = np.linspace(.17, -.12, 117) * lado; G = np.stack([np.repeat(x, 117), np.repeat(y, 117), np.tile(zs, n)], 1); d = f(G).reshape(n, 117) < .0004; ok = d.any(1); k = d.argmax(1); z = zs[k]
        for _ in range(2): z = z + np.clip(f(np.c_[x, y, z]), -.004, .004) * -lado * .9
        P = np.c_[x, y, z]; g = S.grad(f, P, .004); t_ = np.gradient(P, axis=0); a = np.cross(g, t_); a /= np.linalg.norm(a, axis=1)[:, None] + 1e-9; w = .0082; V = np.stack([P - a * w - g * .0010, P + g * .0022, P + a * w - g * .0010], 1); M = np.stack([g - a * .30, g, g + a * .30], 1); M /= np.linalg.norm(M, axis=2)[:, :, None]; X.append(V.reshape(-1, 3)); N.append(M.reshape(-1, 3)); C_.append(np.tile(np.array([[*hexc('5a4334'), .92], [*hexc('b08555'), 1.], [*hexc('5a4334'), .92]]), (n, 1)))
        for i in range(n - 1):
            if not (ok[i] and ok[i + 1]) or abs(z[i] - z[i + 1]) > .030: continue
            for j in (0, 1): A, B, C2, D = o + 3 * i + j, o + 3 * i + j + 1, o + 3 * i + j + 4, o + 3 * i + j + 3; I += [(A, B, C2), (A, C2, D)]
        o += 3 * n
    X, N, C_, I = np.concatenate(X), np.concatenate(N), np.concatenate(C_), np.array(I); X, N = np.c_[X[:, 0], -X[:, 2], X[:, 1]], np.c_[N[:, 0], -N[:, 2], N[:, 1]]; F = np.cross(X[I[:, 1]] - X[I[:, 0]], X[I[:, 2]] - X[I[:, 0]]); vira = (F * N[I[:, 0]]).sum(1) < 0; I[vira] = I[vira][:, ::-1]; m = len(X); return Baked(X * ALT + (0, 0, z0), N, C_, np.c_[np.full(m, .46), np.full(m, .20), np.full(m, KIND['holofote'] / 255), np.ones(m)], I.ravel().astype(np.uint32))


def desbravador(L, z0=PED):
    B = figura(L, z0); return junta(B, fios(L, z0)) if L < 2 else B


def figura(L, z0):
    return talha('desbravador', partes(), L, ALT, z0, _cor, metal=.18, rug=.50, ao_d=.08)


def partes(v=1.):
    return {'corpo': (_corpo(), (-.285, -.006, -.150), (.425, .975, .150), .0033 * v, (34000, 7600, 900), .0020), 'maos': (_maos, (-.365, -.006, -.010), (.385, 1.045, .165), .0026 * v, (13000, 2800, 260), .0014), 'cabeca': (_cabeca, (-.125, .785, -.125), (.140, 1.010, .125), .0016 * v, (12000, 2400, 200), .0010), 'ramo': (_ramo, (.295, .612, .040), (.380, 1.265, .126), .0015 * v, (4200, 1100, 90), .0010)}


# ------------------------------------------------------------------ the monument: two leaning parallelograms of slate in front and behind, straight walls between them, copper plates, floodlights on raking poles
LASCA = Mat('5f544c', .86, 0, 'cantaria', 1.); FILETE = Mat('6f6254', .88, 0, 'cantaria', .6); VAO = Mat('14110f', .95); COBRE = Mat('8c5f3a', .5, .3); COBRE2 = Mat('6d4226', .5, .5); FERRO = Mat('2c2a28', .55, .5); LUZ = Mat('fff1d0', .4, 0, 'lamp')


def _parede(b, y0, y1, h, s, W=2.55, desl=.34, desl2=.24):
    """A slab from y0 to y1 whose foot is pushed sideways (s = side)."""
    T = [(-W, h), (W, h)]; B_ = [(-W - desl, 0), (W - desl2, 0)]; Q = [(s * x, z) for x, z in (B_[0], B_[1], T[1], T[0])]
    if s < 0: Q = Q[::-1]
    f, t = [(x, y0, z) for x, z in Q], [(x, y1, z) for x, z in Q]; b.poly(f, LASCA); b.poly(t[::-1], LASCA)
    for i in range(4): j = (i + 1) % 4; b.poly([f[j], f[i], t[i], t[j]], LASCA)


def _frente(x, y): f = _corpo(); z = np.linspace(.17, .0, 341); return float(z[(f(np.c_[np.full(341, x), np.full(341, y), z]) < 0).argmax()])


def monumento(L):
    P = Prefab(7.6, 6.6, 14.2, seed=11); b = P.b; h = PED; b.box((0, 0, h / 2 - .02), (4.55, 3.5, h - .04), VAO, 0, 1); b.box((0, 0, h - .06), (5.06, 3.9, .12), LASCA, 0, 1); _parede(b, -2.15, -1.83, h, 1); _parede(b, 1.83, 2.15, h, -1)
    for s in (-1, 1): b.box((s * 2.40, 0, h / 2 - .06), (.24, 3.40, h - .12), FILETE, 0, 1)
    if L < 2:
        for x, w, k in ((.81, .41, .25), (1.38, .69, .31), (1.94, .39, .21)):
            b.box((x, -2.165, 1.93), (w, .03, k), COBRE, .006 if L == 0 else 0, 1)
            if L == 0: [b.box((x, -2.183, 1.93 + k * (.30 - .15 * i)), (w * (.74 if i % 2 else .56), .006, k * .045), COBRE2, 0, 1) for i in range(5)]
        for sx in (-1, 1):
            for sy in (-1, 1):
                a, c = (sx * 2.42, sy * 1.70, h - .1), (sx * 3.34, sy * 2.10, h + 3.1); b.tube([a, c], .045, FERRO, 6 if L == 0 else 4, True); b.tube([(sx * 2.46, sy * 1.2, h), (sx * 2.88, sy * 1.90, h + 1.5)], .025, FERRO, 5 if L == 0 else 3, True); g = Builder(); g.box((0, 0, 0), (.42, .30, .24), FERRO, .02 if L == 0 else 0, 1); g.box((0, -.155, 0), (.36, .012, .18), LUZ, 0, 1); al = math.atan2(-c[0], c[1]); m = math.cos(al), math.sin(al); inc = -.35; R1 = np.array(((1, 0, 0), (0, math.cos(inc), -math.sin(inc)), (0, math.sin(inc), math.cos(inc)))); R2 = np.array(((m[0], -m[1], 0), (m[1], m[0], 0), (0, 0, 1))); M = np.eye(4); M[:3, :3] = R2 @ R1; M[:3, 3] = (c[0], c[1], c[2] + .14); b.merge(g, M)
        if L == 0: [b.box((.32, -.70, h + .05 + i * .052), (.36, .05, .010), COBRE2, 0, 1, np.array(((1, 0, 0), (0, .82, -.57), (0, .57, .82)))) for i in range(8)]  # the louvres of the little door
    if L < 2:
        for y0 in (.744, .708): z_ = _frente(.012, y0); b.box((.012 * ALT, -(z_ * ALT + .035), h + y0 * ALT), (.50, .030, .17), Mat('5a4334', .50, .18, 'holofote'), .012 if L == 0 else 0, 1, np.array(((1, 0, 0), (0, .968, .25), (0, -.25, .968)))); b.box((.012 * ALT, -(z_ * ALT + .062), h + y0 * ALT - .080), (.49, .020, .022), Mat('a67c50', .46, .2, 'holofote'), 0, 1)
    P.cards = desbravador(L); P.solid(0, 0, 0, 5.5, 4.3, h); P.solid(-.2, 0, h - .1, 2.6, 1.7, 7.2); P.solid(1.9, 0, h + 4., 1.6, 1., 3.4); [P.light((x, -3., 5.2), 'ffe2b0', 11) for x in (-3.2, 3.2)]; return P


REG = dict(desbrav=monumento)
