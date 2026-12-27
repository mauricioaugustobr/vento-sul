"""Cristo Luz of Balneário Camboriú: 33 m with its base, the right arm open over the city, on the left shoulder a disc that stands for the sun, held by the left hand, with a spotlight in the middle of it. Measured on a frontal photograph taken from the terrace and on one against the light. One unit = the 26 m of the figure."""
import math
import numpy as np
from scipy.interpolate import PchipInterpolator as Pc
import sdf as S
from comum import *
from esculturas import v3, talha, junta, mao, face, barba_cheia, cabelo_longo, local, coluna, poli, tint, step, lerp, prega, pescoco

ALT, PED = 26., 1.2; DC, EC, TH, FC, U0, X0 = .5393, -.1457, .9125, 1355.8, 686.3, -.0322  # the camera of the photograph: in front, below the feet, tilted up


def px(P, z):
    """Points of the photograph brought to the plane z of the figure."""
    c, s = math.cos(TH), math.sin(TH); o = []
    for u, w in P: a, b = (u - U0) / FC, (480 - w) / FC; t = (DC - z) / (c - b * s); o.append((X0 + t * a, EC + t * (s + b * c)))
    return np.array(o)


def lado(p, Q):
    """Distance to an open polyline in the plane of the picture, negative on its left as it is walked, and how far along (0 to 1) the nearest point lies."""
    Q = np.asarray(Q, float); P = p[:, :2]; d = np.full(len(p), 9.); sg = np.ones(len(p)); u = np.zeros(len(p)); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]
    for i, (a, b) in enumerate(zip(Q[:-1], Q[1:])): e = b - a; w = P - a; t = np.clip((w @ e) / (e @ e), 0, 1); q = w - t[:, None] * e; h = np.hypot(q[:, 0], q[:, 1]); m = h < d; d = np.where(m, h, d); sg = np.where(m, np.sign(e[0] * w[:, 1] - e[1] * w[:, 0]), sg); u = np.where(m, (L[i] + t * (L[i + 1] - L[i])) / L[-1], u)
    return d * -sg, u


# the folds of the cloak: the valley seen on the photograph, how deep, how wide, how much higher the cloth lies on its upper side
DOB = [([(700, 292), (692, 330), (664, 368), (636, 396), (610, 425), (594, 450), (584, 478)], .0060, .0091, .0075), ([(692, 402), (666, 430), (640, 460), (611, 500), (584, 538)], .0050, .0098, .0050), ([(790, 268), (785, 330), (775, 372), (764, 402), (749, 442), (725, 492), (708, 540), (690, 580)], .0042, .0091, .0040), ([(820, 284), (815, 350), (806, 420), (795, 490), (780, 545), (765, 592), (749, 650), (726, 700), (706, 746), (694, 790), (680, 850)], .0056, .0083, .0056), ([(832, 296), (836, 380), (848, 480), (851, 545), (853, 610)], .0050, .0143, .0030), ([(757, 296), (745, 360), (725, 392), (698, 424)], .0036, .0091, .0026), ([(882, 658), (852, 690), (820, 716), (788, 742), (752, 790), (722, 850)], .0040, .0104, .0032), ([(655, 640), (632, 678), (606, 720), (590, 770)], .0028, .0110, .0020), ([(886, 660), (884, 720), (890, 790), (892, 860)], .0036, .0078, .0024), ([(856, 700), (842, 750), (836, 820), (826, 880)], .0026, .0091, .0016), ([(900, 330), (916, 420), (934, 520), (946, 600), (952, 640)], .0034, .0117, -.0020)]
YB = [0, .06, .15, .30, .36, .48, .58, .66, .710, .747, .784, .815, .838]; XL = [-.078, -.078, -.080, -.089, -.095, -.099, -.102, -.108, -.112, -.112, -.104, -.080, -.046]; XR = [.100, .100, .100, .102, .105, .109, .112, .114, .116, .116, .110, .086, .046]
FR, TR = np.array([.100, .097, .094, .092, .092, .092, .090, .082, .067, .050, .031, .014, .000]), np.array([-.090, -.088, -.086, -.084, -.084, -.084, -.086, -.086, -.084, -.080, -.070, -.056, -.036]); DB, ZB = (FR - TR) / 2, (FR + TR) / 2
CXB, WB = (np.array(XL) + np.array(XR)) / 2, (np.array(XR) - np.array(XL)) / 2; CB = Pc(YB, CXB); FRENTE = Pc(YB, FR)


def pf(P, fora=.010):
    """Points of the photograph on the front of the body, whatever its depth there."""
    o = []
    for q in P:
        z = .09
        for _ in range(12): x, y = px([q], z)[0]; w = float(Pc(YB, WB)(np.clip(y, 0, .838))); z = .5 * z + .5 * (float(FRENTE(np.clip(y, 0, .838))) * math.sqrt(max(.1, 1 - ((x - float(CB(np.clip(y, 0, .838)))) / w) ** 2)) + fora)
        o.append((x, y))
    return np.array(o)


DOBR = [(pf(q), *k) for q, *k in DOB]
BARRA = px([(540, 905), (640, 912), (740, 900), (820, 880), (886, 840)], .09)  # where the front of the cloak ends, over the feet
PONTA = [(.050, .776), (.070, .786), (.098, .776), (.112, .700), (.117, .560), (.122, .440), (.1275, .342), (.1245, .330), (.110, .326), (.101, .334), (.094, .350), (.085, .356), (.075, .348), (.070, .420), (.062, .560), (.052, .700)]


def _corpo(p):
    x, y, z = p.T; q = np.c_[x - CB(np.clip(y, 0, YB[-1])), y, z]; d, a = coluna(q, YB, WB, DB, ZB); fr = step(-.012, .030, z); n = S.noise(p, 9, 3); tr = prega(a * 17 / (2 * math.pi) + .25 * n + .3 * np.sin(3 * y))
    hem = np.interp(x, [-.10, -.05, .0, .05, .080, .088, .100, .112], [.085, .080, .082, .092, .120, .220, .290, .345]) + .0035 * np.sin(x * 90); capa = lerp(step(.10, .115, y), step(-.002, .002, y - hem), fr)
    tun = .0075 * prega(a * 25 / (2 * math.pi) + .12 * n) * step(.0, .03, y); man = .0100 + .0062 * tr * (1 - fr)
    f = np.zeros(len(p))
    for Q, fd, wd, dg in DOBR: s, u = lado(p, Q); e = step(0, .06, u) * step(1, .84, u); f = f - 1.5 * fd * np.exp(-(s / wd) ** 2) * np.minimum(e, 1) + 1.7 * dg * step(.0045, -.0045, s) * np.exp(np.minimum(s, 0) / .030) * np.minimum(e, 1)
    man = man + fr * (np.clip(f, -.012, .020) + .0016 * n); peito, _ = lado(p, DOBR[0][0]); nu = fr * step(-.002, .002, peito) * step(-.015, -.045, x) * step(.50, .56, y)  # the right breast shows the tunic
    man = lerp(man, .0030 + .0040 * prega((x + .32 * y) / .021 + .3 * n), nu); d = d - lerp(tun, man, capa) - .0014 * n
    # the end that falls from the left shoulder, turned over at the bottom
    pt = poli(p, PONTA); ze = np.interp(y, [.30, .37, .45, .58, .66, .71, .747, .784, .815], [.112, .108, .100, .094, .087, .073, .057, .038, .018]) * np.sqrt(np.clip(1 - ((x - .012) / .175) ** 2, .05, 1)) + .0045 * prega((x - .02 * (.8 - y) - .045) / .0300 + .25 * np.sin(5 * y)); aba = S.smax(pt, np.abs(z - ze) - lerp(.0020, .0105, step(.785, .715, y)), .008); lat = S.smax(S.smax(np.abs(x - .112 - .022 * (.8 - y)) - .0095 - .003 * prega(z * 30), np.abs(z - .012) - .070, .012), S.smax(.330 + .02 * np.sin(z * 60) - y, y - .800, .01), .008); d = S.smin(d, S.smin(aba, lat, .016), .014)
    d = S.smax(d, -y, .003); return S.smax(d, y - .846, .008)


def _mangas(p):
    x, y, z = p.T; n = S.noise(p, 11, 5)
    # right: the arm goes a little forward and down, the cloth hangs behind it, cut on a slant at the wrist
    D = v3(-.385, .768, .034); A = v3(-.085, .794, .000); t = np.clip((x - A[0]) / (D[0] - A[0]), 0, 1.15); top = np.interp(-x, [.05, .10, .20, .30, .39], [.822, .812, .803, .791, .781]); bot = np.interp(-x, [.05, .100, .125, .16, .22, .28, .36, .42], [.52, .610, .642, .661, .667, .667, .664, .664]) + .0010 * np.sin(44 * x); eixo = .034 * t - .040 * np.clip((top - y) / np.maximum(top - bot, .01), 0, 1) * step(.0, .5, t) + .010 * np.clip((top - y) / .12, 0, 1) * (1 - t); e = np.clip((top - y) / np.maximum(top - bot, .01), 0, 1); perto = step(-.19, -.07, x)
    vinco = .0080 * prega((x * .92 + (top - y) * 1.55) / .062 + .06 * n) ** 1.3 * step(-.08, -.15, x) + .0014 * prega((x * .92 + (top - y) * 1.5) / .031 + .08 * n) * step(-.12, -.2, x) + .0040 * prega((x + .22 * (top - y)) / .0150 + .1 * n) * step(-.155, -.115, x) * step(.13, .05, top - y); h = lerp(.0285, .0150, step(.10, .80, e)) + .040 * perto * (1 - .3 * e) + vinco; folha = S.smax(np.abs(z - eixo) - h, S.smax(y - top + .004, bot - y, .010), .018); boca = -(x + np.interp(y, [.650, .668, .700, .740, .785], [.336, .345, .364, .380, .388])); m = S.smax(S.smax(folha, boca, .004), x + .020, .02); oco = S.smax(np.abs(z - eixo) - np.maximum(h - .0072, .006), S.smax(y - top + .0115, bot + .0085 - y, .006), .006); m = S.smax(m, -np.maximum(oco, x + .300), .003); br = S.chain(p, [(-.20, .787, .018), (-.33, .772, .029), (-.402, .764, .037)], [.029, .0245, .0165], .02); m = S.smin(m, br, .002)
    # left: up to the elbow, then the forearm to the rim of the disc
    b0, b1, b2 = (.085, .780, -.010), (.308, .738, -.045), (.326, .852, -.040); br2 = S.chain(p, [b0, (.19, .762, -.028), b1], [.044, .040, .036], .03); an = S.chain(p, [b1, b2], [.0355, .0270], .02); V = [(.06, .815), (.108, .806), (.20, .790), (.272, .766), (.306, .798), (.310, .848), (.340, .852), (.344, .800), (.3475, .752), (.338, .730), (.296, .694), (.256, .664), (.230, .655), (.200, .663), (.160, .657), (.125, .642), (.095, .600), (.06, .60)]; pol = poli(p, V); r = np.hypot(x - .342, y - .800); vin2 = .0072 * prega(np.arctan2(y - .800, x - .342) * 5.2 + .06 * n) ** 1.3 * step(.05, .12, r); pano = S.smax(pol, np.abs(z + .010 + .10 * np.clip(x - .08, 0, .3)) - .0215 - .030 * step(.20, .08, x) - vin2, .010); e2 = S.union([S.smax(br2 - vin2 * .5, pol, .008), S.smax(an - .003, pol, .006), pano], .020); cano = S.smax(S.cone(p, (.323, .800, -.041), (.330, .880, -.039), .0225, .0245), .800 - y, .003); e2 = S.smax(e2, -S.smax(cano, .815 - y, .002), .003); return S.union([m, e2], .004)


DISCO = (.2110, .8800, -.012); RD = .0960


def _disco(p):
    """The sun: a thick ring, the lamp in its well."""
    q = S.rot(p, DISCO, 'y', -5); x, y, z = (q - v3(*DISCO)).T; r = np.hypot(x, y); d = S.smax(r - RD, np.abs(z) - .0125, .004); d = S.smax(d, -S.smax(r - .0400, -.004 - z, .002), .002); d = S.smin(d, np.hypot(r - (RD - .004), z - .0105) - .0028, .003); return S.smin(d, S.box(q, tuple(v3(*DISCO) + (0, -.0165, .003)), (.0215, .0090, .0115), .002), .001)


def _maos(p):
    d = mao(p, (-.392, .7655, .036), (-1., -.10, .13), (.05, .22, 1.), 1.02, .10, .10, -1); d = S.smin(d, S.cone(p, (-.36, .769, .033), (-.394, .7650, .036), .0185, .0150), .008)
    e = mao(p, (.3310, .8560, -.030), (-.42, .86, .28), (-.80, -.30, .52), .92, .0, .95, 1); e = S.smin(e, S.cone(p, (.327, .815, -.040), (.3310, .858, -.030), .0175, .0145), .008); return S.union([d, e], .002)


CAB, EH = (-.002, .8660, .0240), .1100


def _cabelo(u):
    """Straight hair parted in the middle, close to the skull, wider and wider down to the shoulders where it is cut square."""
    a = np.c_[np.abs(u[:, 0]), u[:, 1:]]; x, y, z = a.T; casco = S.smax(S.ell(u, (0, .640, -.050), (.335, .372, .420)), -S.ell(u, (0, .420, .420), (.262, .470, .330)), .03); me = S.chain(a, [(.0, .958, .150), (.040, .948, .195), (.120, .900, .262), (.222, .760, .235), (.285, .560, .160), (.330, .320, .110), (.395, .060, .085), (.465, -.200, .070), (.500, -.420, .065)], [.044, .046, .052, .060, .076, .096, .118, .138, .140], .06); nuca = S.chain(u, [(0, .60, -.26), (0, .20, -.30), (0, -.20, -.26), (0, -.44, -.22)], [.26, .29, .32, .32], .08)
    fio = .010 * prega(np.arctan2(x, z + .10) * 7.5 + .10 * np.sin(6 * y)) + .004 * prega(np.arctan2(x, z + .10) * 19); d = S.union([casco - .5 * fio, me - fio, nuca - fio], .04); return S.smax(d, -.46 - y, .03)


def _cabeca(p):
    u = local(p, CAB, EH, rx=19); return S.union([S.union([face(u, 1., .95, .12), barba_cheia(u, -.04), _cabelo(u)], .010) * EH, pescoco(p, (-.002, .812, -.020), (-.002, .884, .006), .029)], .006)


def _cor(p, n, k):
    x, y, z = p.T; g = .5 + .5 * S.noise(p, 9, 2); r = S.noise(np.c_[x * 34, y * 2.4, z * 34], 1, 4); return tint('ece7dc', (.5 * g, 'dfd8ca'), (.34 * step(.1, .95, r) * step(.7, -.2, n[:, 1]), 'b9b1a0'), (.30 * step(.35, .95, n[:, 1]), 'a9a290'), (.35 * step(-.15, -.75, n[:, 1]), 'cbbfa8'))


def partes(v=1.):
    return {'corpo': (_corpo, (-.150, -.004, -.130), (.185, .870, .140), .0026 * v, (22000, 4800, 640), .0019), 'mangas': (_mangas, (-.415, .500, -.120), (.385, .895, .120), .0027 * v, (16000, 3400, 420), .0019), 'disco': (_disco, (.120, .775, -.050), (.330, .985, .020), .0026 * v, (3000, 900, 160), .0012), 'maos': (_maos, (-.525, .710, -.075), (.375, .945, .085), .0021 * v, (7600, 1700, 180), .0012), 'cabeca': (_cabeca, (-.075, .790, -.095), (.075, 1.012, .115), .0016 * v, (10000, 2200, 200), .0010)}


def figura(L, z0=PED): return talha('cristoluz', partes(), L, ALT, z0, _cor, rug=.62, ao_d=.07, liso=.80)


# ------------------------------------------------------------------ on its plinth, with the lamp in the sun, and the balustrade of the terrace
BR = Mat('ebe6da', .72); BRH = Mat('ebe6da', .62, 0, 'holofote', .8); CORR = Mat('8b8781', .7); PRETO_ = Mat('15161a', .45, .4); LENTE = Mat('fff6de', .3, 0, 'lamp'); FERRO = Mat('2c2a28', .55, .5)


def monumento(L):
    P = Prefab(24.5, 8.4, 27.6, seed=12); b = P.b; h = PED; n = 24 if L == 0 else 12 if L == 1 else 8; b.revolve([(0, h), (3.55, h), (3.62, h - .06), (3.62, h - .22), (3.44, h - .30), (3.44, .34), (3.66, .26), (3.66, 0)][::-1], BRH, n, 'z')
    cx, cy, cz = DISCO[0] * ALT, -DISCO[2] * ALT, DISCO[1] * ALT + h
    if L < 2: b.box((cx - .05, cy - .30, cz + .17), (1.05, .62, .62), PRETO_, .05 if L == 0 else 0, 1); b.box((cx - .05, cy - .63, cz + .17), (.86, .04, .46), LENTE, 0, 1)
    else: b.box((cx, cy - .3, cz + .1), (1., .6, .6), PRETO_, 0, 1)
    b.tube([(-.002 * ALT, -.5, h + .985 * ALT), (-.002 * ALT, -.5, h + 1.045 * ALT)], .03, FERRO, 4 if L < 2 else 3, True)  # the lightning rod
    P.cards = figura(L); P.solid(0, 0, 0, 7.2, 7.2, h); P.solid(.2, 0, h - .1, 5.4, 4.6, 21.5); P.solid(0, -.4, h + 21, 2.4, 2.6, 5); P.solid(-6.4, -.4, h + 16.8, 7.4, 1.6, 4.4); P.solid(6.2, .8, h + 16.8, 6.4, 2., 5.); P.solid(cx, cy, cz - 2.5, 5., .8, 5.); [P.light((x, -7.5, 4.), 'f4f2ff', 14) for x in (-5, 5)]; return P


def balaustre(L):
    """Three metres of the balustrade: cream balusters, a dark rail."""
    P = Prefab(3., .34, 1.12, seed=13); b = P.b; b.box((0, 0, .11), (3.0, .34, .22), BR, .015 if L == 0 else 0, 1); b.box((0, 0, 1.055), (3.0, .32, .09), CORR, .02 if L == 0 else 0, 1); b.box((0, 0, .975), (3.0, .22, .07), BR, 0, 1); R = [(.075, .22), (.075, .27), (.045, .30), (.050, .36), (.088, .50), (.080, .58), (.040, .72), (.034, .80), (.052, .84), (.045, .87), (.075, .90), (.075, .94)]
    for i in range(9 if L < 2 else 5):
        x = -1.5 + 3. * (i + .5) / (9 if L < 2 else 5)
        if L < 2: b.revolve(R if L == 0 else [R[0], R[4], R[7], R[11]], BR, 8 if L == 0 else 4, 'z', (x, 0, 0))
        else: b.box((x, 0, .58), (.12, .10, .72), BR, 0, 1)
    P.solid(0, 0, 0, 3., .34, 1.12); return P


REG = dict(cristo_lz=monumento, balau_l=balaustre)
