"""Porto Tuiuiu: merchants' houses by the river, the house of the pantaneiro, a church, station, iron bridge and train, boats, a lodge on stilts with its tower, the farm with its cattle, and the animals and plants of the great marsh."""
from comum import *
from mathutils import Matrix, Vector
import ouroalto as Oa
from ouroalto import moldura, rodape, hip_roof
from mato import PLANTAS, CLARA
from neblina import interior, MAD, MAD2
from templos import barroca
from boto import colmo, anel_ret, PALHA2, TORA, rede_c, balaustra
from arch import joinb
import feira as Fe
from flora import Cards, tree, tuft

TAU = 2 * math.pi; CAL = Mat('f4efe4', .85); CIM = Mat('b9b0a0', .9); PAU = Mat('7a5c40', .9); PAUC = Mat('a58a66', .9); COURO = Mat('6b3f22', .6); PRETO = Mat('1b1c1e', .6); LATA = Mat('8f9aa0', .5, .6); AZUL = Mat('2f5f9a', .7)


def leva(Q, at, yaw=0., s=1.):
    """The animal of another model, somewhere else and in another size."""
    c, e = math.cos(yaw), math.sin(yaw); R_ = np.array(((c, -e, 0), (e, c, 0), (0, 0, 1.))); k = Q.cards; return Baked(k.pos @ R_.T * s + np.asarray(at, float), k.nrm @ R_.T, k.col, k.pbr, k.idx)


def junta(P, *bs): P.cards = joinb(([P.cards] if getattr(P, 'cards', None) is not None else []) + list(bs))


def escala(P, k): P.cards = Baked(P.cards.pos * k, *[getattr(P.cards, q) for q in ('nrm', 'col', 'pbr', 'idx')])


# ------------------------------------------------------------------ birds
def pernalta(L, k='tuiuiu', come=False):
    """Wading bird: the great jabiru, a white egret or a pink spoonbill, upright or with its bill in the water."""
    import sdf as S; T = k == 'tuiuiu'; C_ = k == 'colher'; h = 1.42 if T else 1. if k == 'garca' else .84; P = Prefab(.6 * h, .9 * h, h, seed=1); P.solid(0, 0, 0, .22 * h, .4 * h, .7 * h); g = 1. if T else .62 if not C_ else .78
    # everything in units of the bird's height
    ps = [(0, .62, .10), (0, .73, .155), (0, .83, .135), (0, .90, .125)] if not come else [(0, .60, .12), (0, .59, .25), (0, .46, .34), (0, .32, .36)]
    if not T and not come: ps = [(0, .60, .10), (0, .67, .19), (0, .77, .11), (0, .86, .085), (0, .925, .125)]
    cab, bico = ((0, .925, .145), [(0, .92, .175), (0, .90, .28), (0, .892, .375)]) if not come else ((0, .285, .375), [(0, .265, .39), (0, .16, .43), (0, .06, .47)])
    if not T and not come: cab, bico = (0, .945, .15), [(0, .943, .18), (0, .935, .25), (0, .925, .315)]
    if k == 'guara': bico = [(0, .943, .18), (0, .915, .275), (0, .835, .345)] if not come else [(0, .268, .39), (0, .175, .455), (0, .075, .455)]
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; q = S.rot(p, (0, .58, -.03), 'x', -14); aq = np.c_[np.abs(q[:, 0]), q[:, 1:]]
        corpo = S.union([S.ell(q, (0, .585, -.02), (.080 * g ** .5, .098 * g ** .5, .165)), S.ell(aq, (.062 * g ** .5, .60, -.05), (.036, .078 * g ** .5, .165)), S.cone(q, (0, .60, -.17), (0, .605, -.265), .040, .016)], .03)
        r = np.array((.052, .040, .035, .032) if len(ps) == 4 else (.040, .026, .022, .022, .023)) * (1 if T else .8); pes = S.chain(p, ps, list(r), .02); cb = S.ell(p, cab, (.031 * (1 if T else .8), .030 * (1 if T else .8), .043)); b0, b1, b2 = bico; bc = S.chain(p, [b0, b1, b2], [.021, .015, .004] if T else [.012, .008, .003] if not C_ else [.012, .009, .010], .01)
        if C_: d_ = np.array(b2) - np.array(b1); d_ /= np.linalg.norm(d_); bc = S.union([bc, S.ell(p, tuple(np.array(b2) + d_ * .012), (.026, .008 if not come else .026, .026 if not come else .010))], .008)
        pn = S.union([S.chain(ax, [(.040, .50, -.02), (.041, .285, .008), (.040, .018, -.018)], [.019, .0085, .0075], .008), S.ell(ax, (.041, .285, .008), (.0125, .017, .0125))] + [S.cone(ax, (.040, .012, -.018), (.040 + o, .006, z), .0085, .004) for o, z in ((-.022, .055), (.004, .068), (.030, .052), (.004, -.062))], .006)
        return S.union([S.union([corpo, pes], .035), cb, bc, pn], .012)
    def look(p, n):
        y, z = p[:, 1], p[:, 2]; s = S.noise(p * (1, .5, .35), 60, 4); perna = Fe.step(.475, .44, y) * Fe.step(.10, .07, z) if come else Fe.step(.475, .44, y); D = lambda c, r: np.linalg.norm((p - np.array(c)) / np.array(r), axis=1)
        L_ = np.min([np.linalg.norm(p - (np.array(ps[i]) + (np.array(ps[i + 1]) - ps[i]) * t), axis=1) for i in range(len(ps) - 1) for t in (0, .33, .66, 1)], axis=0); alto = np.maximum(Fe.step(.075, .05, L_), Fe.step(1.7, 1.2, D(cab, (.04, .04, .055)))); b_ = np.min([np.linalg.norm(p - (np.array(bico[i]) + (np.array(bico[i + 1]) - bico[i]) * t), axis=1) for i in (0, 1) for t in np.linspace(0, 1, 7)], axis=0); bc = Fe.step(.034, .026, b_) * Fe.step(.0, .012, (p - np.array(bico[0])) @ (np.array(bico[1]) - bico[0]) / np.linalg.norm(np.array(bico[1]) - bico[0])); olho = np.exp(-(((np.linalg.norm(p[:, 1:] - (np.array(cab)[1:] + (.006, .012)), axis=1)) / .0065) ** 2)) * Fe.step(.016, .022, np.abs(p[:, 0]))
        if T: base = np.linalg.norm(p - (np.array(ps[0]) * .45 + np.array(ps[1]) * .55), axis=1); return Fe.tint('f3f1ea', (.5 + .5 * s, 'e6e3d9'), (Fe.step(-.3, -.9, n[:, 1]) * .5, 'cfcabd'), (alto, '1f1e20'), (alto * Fe.step(.075, .05, base), 'b0261c'), (bc, '141416'), (perna, '1d1c1c'), (olho, '3a2a20')), np.clip(.85 - .45 * bc, 0, 1)
        if C_: return Fe.tint('f09ab0', (.5 + .5 * s, 'e87f9c'), (Fe.step(.60, .56, y) * Fe.step(-.02, -.10, z), 'd9486a'), (alto * .8, 'f7e6e2'), (bc, 'b9b39a'), (perna, 'b8475a'), (olho, '7a1414')), np.full(len(p), .85)
        if k == 'guara': return Fe.tint('d9301c', (.5 + .5 * s, 'c42414'), (Fe.step(-.3, -.9, n[:, 1]) * .5, '9a1a10'), (bc, '4a3a34'), (perna, 'c9604a'), (olho, '1a1210')), np.full(len(p), .85)
        return Fe.tint('f7f6f1', (.5 + .5 * s, 'eceae2'), (bc, 'e8a52c'), (perna, '232222'), (olho, '2a2410')), np.full(len(p), .85)
    Fe.fur(P, f, (-.16, -.004, -.34), (.16, 1.0, .52), L, look, (4600, 1300, 260)); escala(P, h); return P


def voando(L, k='tuiuiu'):
    """Body of a bird on the wing: neck stretched, legs behind. The wings are models of their own, so that they can beat."""
    import sdf as S; T = k == 'tuiuiu'; A = k == 'arara'; P = Prefab(.4, 1.4, .3, seed=1)
    def f(p):
        if A: return S.union([S.ell(p, (0, 0, .02), (.075, .070, .17)), S.ell(p, (0, .015, .22), (.052, .054, .062)), S.cone(p, (0, .012, .27), (0, -.045, .285), .026, .008), S.chain(p, [(0, 0, -.10), (0, .0, -.30), (0, -.01, -.62)], [.05, .026, .006], .02)], .035)
        c = S.union([S.ell(p, (0, 0, 0), (.105, .095, .25)), S.cone(p, (0, .0, -.2), (0, .01, -.36), .06, .02), S.chain(p, [(0, .01, .18), (0, .02, .40), (0, .04, .60)] if T else [(0, .0, .18), (0, -.05, .27), (0, .02, .33)], [.06, .043, .038] if T else [.05, .036, .03], .03), S.ell(p, (0, .045, .65) if T else (0, .03, .36), (.038, .036, .055) if T else (.027, .027, .04)), S.chain(p, [(0, .04, .69), (0, .02, .82), (0, .02, .95)] if T else [(0, .03, .39), (0, .005, .46), (0, -.055, .52)] if k == 'guara' else [(0, .03, .39), (0, .02, .50)], [.024, .017, .004] if T else [.012, .009, .003] if k == 'guara' else [.012, .003], .01)], .03); ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; return S.union([c, S.chain(ax, [(.04, -.01, -.18), (.035, .0, -.50), (.035, .0, -.82)], [.016, .011, .009], .01)], .02)
    def look(p, n):
        z = p[:, 2]; 
        if A: olho = np.exp(-(((p[:, 1] - .032) / .014) ** 2 + ((z - .235) / .014) ** 2)); return Fe.tint('2347b8', (Fe.step(-.2, -.8, n[:, 1]) * .6, '16307f'), (Fe.step(.262, .272, z), '1a1a1c'), (olho, 'f2c81e')), np.full(len(p), .7)
        if T: return Fe.tint('f3f1ea', (Fe.step(-.2, -.8, n[:, 1]) * .5, 'cfcabd'), (Fe.step(.26, .32, z), 'b0261c'), (Fe.step(.36, .42, z), '1f1e20'), (Fe.step(-.36, -.40, z), '1d1c1c')), np.full(len(p), .85)
        if k == 'guara': return Fe.tint('d9301c', (Fe.step(-.2, -.8, n[:, 1]) * .5, 'a81c10'), (Fe.step(.385, .395, z), '4a3a34'), (Fe.step(-.36, -.40, z), 'c9604a')), np.full(len(p), .85)
        return Fe.tint('f7f6f1', (Fe.step(-.2, -.8, n[:, 1]) * .4, 'd9d6cc'), (Fe.step(.385, .395, z), 'e8a52c'), (Fe.step(-.36, -.40, z), '232222')), np.full(len(p), .85)
    Fe.fur(P, f, (-.14, -.13, -.86), (.14, .13, .98), L, look, (1500, 420, 110), -9.); P.x['air'] = 1; return P


def asa(L, s=1):
    """One wing, a metre from shoulder to tip, in the colour of its owner with darker fingers."""
    P = Prefab(1.1, .5, .2, seed=1); b = P.b; C1 = Mat('ffffff', .85, 0, 'wall'); C2 = Mat('ffffff', .85, 0, 'wall2'); n = 8 if L == 0 else 4; X = np.linspace(0, .74, n); f = lambda x: .035 + .10 * math.sin(math.pi * min(1, x / .74) * .55); g = lambda x: -.24 - .05 * math.sin(math.pi * x / .74)
    up = np.array([[(s * x, -f(x), .02 + .045 * math.sin(x * 3)), (s * x, (-f(x) - g(x)) / 2 * 0 + .03, .045 + .045 * math.sin(x * 3)), (s * x, -g(x), .012 + .045 * math.sin(x * 3))] for x in X])
    for q, fl in ((up, s > 0), (up - (0, 0, .008), s < 0)): b.grid(q, C1, flip=fl)
    m = 6 if L == 0 else 3
    for i in range(m): # the long feathers at the tip
        t = i / (m - 1); a = 1.42 - 1.25 * t; B = np.array((s * .72, -f(.72) + (f(.72) - g(.72)) * t * .92, .055 - .02 * t)); d = np.array((s * math.sin(a), 1. - math.sin(a) * 1.1, .10 * (1 - t))); d /= np.linalg.norm(d); w = np.array((-d[1], d[0], 0)) * (.034 if L == 0 else .06); l = .34 - .10 * t; V = [B - w, B + w, B + d * l + w * .5, B + d * l * 1.05, B + d * l - w * .5]; b.add([tuple(v) for v in V], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], C2)
    P.x['air'] = 1; return P


def arara_p(L):
    """Two hyacinth macaws on a dry branch, never one without the other."""
    import sdf as S; P = Prefab(1.8, .8, 3.0, seed=4); b = P.b; b.tube([(0, 0, -.3), (.04, .02, 1.), (-.05, 0, 1.8), (.0, 0, 2.3)], [.10, .085, .07, .05], CLARA, 8 if L == 0 else 4); b.tube([(-.05, 0, 1.75), (-.45, .03, 2.02), (-.9, .02, 2.06)], [.05, .04, .022], CLARA, 6 if L == 0 else 3); b.tube([(0, 0, 1.95), (.35, -.04, 2.12), (.85, .0, 2.2)], [.045, .036, .02], CLARA, 6 if L == 0 else 3); P.solid(0, 0, 0, .3, .3, 2.2)
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; return S.union([S.ell(S.rot(p, (0, .10, 0), 'x', 18), (0, .10, 0), (.075, .155, .070)), S.ell(p, (0, .285, .03), (.056, .058, .062)), S.cone(p, (0, .30, .085), (0, .235, .115), .030, .008), S.ell(p, (0, .245, .078), (.022, .022, .018)), S.chain(p, [(0, -.02, -.05), (0, -.20, -.10), (0, -.50, -.145)], [.045, .030, .008], .02), S.ell(ax, (.062, .11, -.02), (.026, .14, .055)), S.ell(ax, (.026, -.045, .03), (.018, .022, .03))], .022)
    def look(p, n):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; k = S.noise(p * (1, .4, 1), 50, 3); olho = np.exp(-(((y - .300) / .017) ** 2 + ((z - .048) / .017) ** 2)) * Fe.step(.03, .045, x); pup = np.exp(-(((y - .300) / .007) ** 2 + ((z - .048) / .007) ** 2)) * Fe.step(.03, .045, x); lado = np.exp(-(((y - .238) / .020) ** 2 + ((z - .062) / .014) ** 2)); return Fe.tint('2347b8', (.5 + .5 * k, '1a3799'), (Fe.step(.01, .09, x) * Fe.step(.2, .05, y) * .4, '152c80'), (olho, 'f2c81e'), (pup, '0c0c10'), (lado, 'f2c81e'), (Fe.step(.092, .100, z) * Fe.step(.20, .22, y), '18181a'), (Fe.step(-.025, -.04, y) * Fe.step(.0, .015, z), '3a3a3c')), np.full(len(p), .6)
    Q = Prefab(1, 1, 1); Fe.fur(Q, f, (-.13, -.53, -.2), (.13, .37, .16), L, look, (3000, 800, 160), -9.); junta(P, leva(Q, (-.42, .02, 2.09), .25), leva(Q, (-.70, .02, 2.10), -.35, .95)); return P


# ------------------------------------------------------------------ the others
def jacare(L, aberta=False):
    """Caiman warming itself on the bank, two metres and a half of patience."""
    import sdf as S; P = Prefab(.95, 2.7, .5, seed=3); P.solid(0, .1, 0, .6, 1.9, .3); R3 = np.random.default_rng(5); ESC = [(sx * (.030 + .052 * j) * (1 - .5 * max(0, abs(z) - .3)), .232 - .030 * j - .10 * max(0, abs(z + .02) - .25), z + .02 * j) for z in np.arange(-.46, .42, .068) for j in (0, 1) for sx in (-1, 1)] if L == 0 else []; CR = [(-.50 - .072 * i) for i in range(11)]
    curva = lambda z: .16 * np.sin(np.clip(-z - .35, 0, 1.2) * 2.3)
    def f(p):
        q = p.copy(); q[:, 0] = p[:, 0] - curva(p[:, 2]); ax = np.c_[np.abs(q[:, 0]), q[:, 1:]]; fl = q * (1, 1.35, 1)
        corpo = S.union([S.ell(q, (0, .125, .0), (.195, .108, .44)), S.ell(q, (0, .125, .32), (.150, .090, .20)), S.ell(q, (0, .125, -.34), (.150, .095, .20))], .08); rabo = S.chain(q, [(0, .120, -.42), (0, .095, -.80), (0, .060, -1.20), (0, .040, -1.45)], [.110, .064, .030, .010], .03); cab = S.union([S.ell(q, (0, .135, .60), (.112, .058, .135)), S.cone(fl, (0, .172, .66), (0, .158, .98), .080, .052) / 1.2], .04)
        if aberta: cab = S.union([S.ell(q, (0, .135, .58), (.108, .066, .125)), S.cone(fl, (0, .225, .62), (0, .400, .92), .060, .044) / 1.2, S.cone(fl, (0, .125, .62), (0, .085, .95), .060, .044) / 1.2], .02)
        ol = S.ell(ax, (.052, .196, .565), (.024, .024, .034)); nz = S.ell(q, (0, .150 if not aberta else .325, .975 if not aberta else .915), (.024, .014, .020)); pe = S.union([S.chain(ax, [(.150, .115, .27), (.265, .100, .215), (.300, .035, .285), (.315, .020, .345)], [.055, .036, .026, .020], .02), S.chain(ax, [(.140, .115, -.31), (.275, .110, -.245), (.310, .038, -.335), (.335, .020, -.270)], [.066, .044, .028, .022], .02)] + [S.cone(ax, (.315 if z > 0 else .335, .018, z), (.315 + o + (0 if z > 0 else .02), .010, z + .055), .013, .006) for z in (.345, -.27) for o in (-.032, 0, .032)], .012)
        d = S.union([corpo, rabo, cab], .05); d = S.union([d, pe], .03); d = S.union([d, ol, nz], .014)
        if L < 2: d = S.union([d] + [S.ell(q, (0, .185 - (abs(z) - .5) * .115, z), (.012, .034, .024)) for z in CR], .014)
        if ESC: E_ = np.min([np.linalg.norm((q - np.array(e)) / (.020, .020, .028), axis=1) for e in ESC], axis=0); d = S.smin(d, (E_ - 1) * .02, .016)
        return d + S.noise(p, 55, 3) * .0018
    def look(p, n):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; k = S.noise(p, 9, 4); fx = Fe.step(-.1, .5, np.sin(z * 21)) * Fe.step(-.25, -.5, z); br = Fe.step(-.15, -.7, n[:, 1]); boca = np.exp(-((y - .118 + .012 * np.sin(z * 34)) / .0045) ** 2) * Fe.step(.56, .60, z) if not aberta else 0 * z; olho = np.exp(-(((y - .202) / .011) ** 2 + ((z - .575) / .013) ** 2)) * Fe.step(.066, .072, x); meio = .145 + (z - .62) * .13; din = Fe.step(.63, .67, z) * np.where(y > meio, Fe.step(-.15, -.45, n[:, 1]), Fe.step(.15, .45, n[:, 1])) if aberta else 0 * z
        return Fe.tint('575a43', (.5 + .5 * k, '3f422f'), (fx * .75, '2b2d20'), (br, 'c2b98e'), (np.clip(S.noise(p, 30, 8) * 2 - .6, 0, 1) * Fe.step(.5, .6, z) * .6, '2f3122'), (boca, '1c1c14'), (olho, 'c9a227'), (din, 'e0b29a')), np.full(len(p), .55)
    Fe.fur(P, f, (-.38, -.004, -1.50), (.55, .46 if aberta else .28, 1.06), L, look, (7600, 1700, 340)); return P


def onca(L):
    """Jaguar lying on the river beach, awake although it does not look like it."""
    import sdf as S; e = 1.18; P = Prefab(.9, 2.1, .85, seed=6); P.solid(0, .1, 0, .55, 1.4, .55)
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; corpo = S.union([S.ell(p, (0, .235, -.02), (.165, .185, .33)), S.ell(p, (0, .265, .25), (.150, .195, .19)), S.ell(p, (0, .225, -.36), (.170, .185, .20))], .10); pesc = S.cone(p, (0, .37, .34), (0, .49, .47), .125, .100); cab = S.union([S.ell(p, (0, .53, .53), (.108, .100, .110)), S.ell(p, (0, .492, .625), (.060, .052, .055)), S.ell(ax, (.050, .505, .58), (.050, .045, .050))], .035); or_ = S.ell(ax, (.074, .618, .485), (.028, .030, .014)); fr = S.union([S.chain(ax, [(.115, .22, .30), (.135, .070, .36), (.120, .050, .62)], [.082, .055, .042], .03), S.ell(ax, (.120, .046, .665), (.050, .040, .062))], .02); tr = S.union([S.ell(ax, (.160, .165, -.33), (.080, .150, .165)), S.chain(ax, [(.205, .090, -.24), (.215, .050, -.36), (.200, .042, -.14)], [.060, .040, .036], .03), S.ell(ax, (.200, .042, -.09), (.045, .038, .055))], .03); rabo = S.chain(p, [(0, .20, -.53), (.06, .055, -.66), (.24, .040, -.68), (.40, .038, -.56)], [.045, .034, .030, .028], .02)
        d = S.union([corpo, pesc], .07); d = S.union([d, cab], .05); d = S.union([d, fr, tr], .035); return S.union([d, or_, rabo], .015) + S.noise(p, 60, 3) * .0014
    def look(p, n):
        from scipy.spatial import cKDTree
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; r = np.random.default_rng(11); O = r.permutation(len(p)); 
        def espalha(sel, d): # points that keep their distance from one another
            c = []; G = {}
            for i in O:
                if not sel[i]: continue
                k = tuple(np.floor(p[i] / d).astype(int)); viz = [q for a in (-1, 0, 1) for b_ in (-1, 0, 1) for c_ in (-1, 0, 1) for q in G.get((k[0] + a, k[1] + b_, k[2] + c_), ())]
                if all((q - p[i]) @ (q - p[i]) > d * d for q in viz): c.append(p[i]); G.setdefault(k, []).append(p[i])
            return np.array(c) if c else np.zeros((1, 3)) + 9
        tronco = (z < .40) & (y > .10) & (n[:, 1] > -.55); A = espalha(tronco, .094 if L == 0 else .13); B = espalha(~tronco, .046 if L == 0 else .08); da, ia = cKDTree(A).query(p); db, _ = cKDTree(B).query(p); ang = np.arctan2(p[:, 1] - A[ia][:, 1], p[:, 2] - A[ia][:, 2]) * 2.5 + ia * 1.7; anel = Fe.step(.017, .022, da) * Fe.step(.041, .035, da) * (.35 + .65 * Fe.step(-.75, -.35, np.sin(ang))); centro = Fe.step(.024, .018, da); pinta = Fe.step(.0165, .0125, db); barr = Fe.step(-.25, -.75, n[:, 1]); foc = np.exp(-(((x) / .022) ** 2 + ((y - .512) / .013) ** 2)) * Fe.step(.655, .668, z); olho = np.exp(-(((x - .046) / .013) ** 2 + ((y - .553) / .009) ** 2)) * Fe.step(.59, .61, z); foi = np.exp(-((y - .474) / .0045) ** 2) * Fe.step(.62, .64, z)
        claro = np.maximum(barr, Fe.step(.625, .645, z) * Fe.step(.53, .50, y)); return Fe.tint('d69a3e', (.5 + .5 * S.noise(p, 8, 2), 'c98732'), (claro, 'f3ead6'), (centro * tronco * .8, 'b06a22'), (anel * tronco, '1b1410'), (pinta * ~tronco * (1 - Fe.step(.61, .63, z)), '1b1410'), (foc, '8a4a44'), (olho, 'd9c23a'), (foi, '1b1410')), np.full(len(p), .85)
    Fe.fur(P, f, (-.29, -.004, -.76), (.46, .66, .74), L, look, (15000, 2600, 400)); escala(P, e); b = P.b; G = lambda x, y, z: (x * e, -z * e, y * e)
    if L < 2:
        for s in (-1, 1): b.sphere(G(s * .044, .556, .617), (.0165 * e, .012 * e, .0135 * e), PRETO, 5, 9); b.sphere(G(s * .045, .5565, .6235), (.0115 * e, .0085 * e, .0095 * e), Mat('d9b32a', .15), 5, 9); b.sphere(G(s * .0455, .557, .6305), (.0042 * e, .003 * e, .0045 * e), PRETO, 4, 6)
        b.sphere(G(0, .513, .674), (.019 * e, .011 * e, .012 * e), Mat('3a2220', .4), 5, 9); b.tube([G(0, .502, .678), G(0, .480, .676)], .0035 * e, PRETO, 4); [b.tube([G(0, .480, .676), G(s * .022, .470, .668), G(s * .040, .474, .650)], .0032 * e, PRETO, 4) for s in (-1, 1)]
    return P


CHIFRE = dict(nelore=((.036, .05, -.015), (.070, .095, -.03), (.072, .150, -.012)), boi=((.036, .05, -.015), (.105, .085, -.03), (.155, .150, .0)), bufalo=((.036, .045, -.02), (.145, .030, -.075), (.165, .085, -.165)))


def gado(L, k='nelore', pasta=False):
    """Zebu ox of the great farms, or a horse with the saddle of the marsh; head up or grazing."""
    import sdf as S; H_ = k == 'cavalo'; e = 2.32; P = Prefab(.42 * e, 1.15 * e, .80 * e if H_ else .72 * e, seed=7); b = P.b; P.solid(0, .0, 0, .30 * e, .80 * e, .6 * e)
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]
        if H_:
            corpo = S.union([S.ell(p, (0, .455, -.07), (.112, .128, .27)), S.ell(p, (0, .475, .16), (.100, .135, .13)), S.ell(p, (0, .485, -.27), (.116, .125, .125))], .06); N_ = [(0, .52, .20), (0, .66, .33), (0, .765, .405)] if not pasta else [(0, .50, .22), (0, .36, .42), (0, .20, .50)]; c0 = np.array((0, .775, .455) if not pasta else (0, .155, .525)); u = np.array((0, -.105, .135)) if not pasta else np.array((0, -.125, .055)); pesc = S.chain(p, N_, [.098, .068, .052], .04); cab = S.union([S.ell(p, tuple(c0), (.044, .054, .062)), S.cone(p, tuple(c0 + (0, -.01, .02)), tuple(c0 + u), .040, .029), S.ell(p, tuple(c0 + u * 1.10), (.031, .029, .032))], .025)
            v = np.array((0, .055, -.012)) if not pasta else np.array((0, .035, .045)); ex = S.union([S.cone(ax, tuple(c0 + (.025, .045, -.02)), tuple(c0 + (.031, .045, -.02) + v), .014, .005)] + [S.ell(p, tuple(np.array(N_[0]) * (1 - t) + np.array(N_[2]) * t + ((0, .055, -.045) if not pasta else (0, .062, .015))), (.012, .045, .04)) for t in (.15, .4, .65, .9)], .02); rabo = S.chain(p, [(0, .555, -.375), (0, .47, -.435), (0, .30, -.44), (0, .17, -.43)], [.020, .030, .030, .012], .02)
            pf = [(.068, .42, .185), (.066, .215, .19), (.064, .055, .185), (.064, .016, .20)]; pt = [(.078, .43, -.285), (.080, .27, -.235), (.077, .195, -.315), (.074, .055, -.30), (.074, .016, -.285)]; rf, rt = [.050, .026, .017, .025], [.080, .038, .024, .017, .025]; d = S.union([corpo, pesc], .05)
        else:
            corpo = S.union([S.ell(p, (0, .430, -.06), (.135, .146, .30)), S.ell(p, (0, .445, .17), (.118, .155, .15)), S.ell(p, (0, .455, -.27), (.126, .130, .13))], .07); cup = S.ell(p, (0, .610, .13), (.050, .072, .080)) if k != 'bufalo' else S.ell(p, (0, .535, .09), (.075, .060, .150)); c0 = np.array((0, .605, .485)) if not pasta else np.array((0, .185, .520)); u = np.array((0, -.085, .118)) if not pasta else np.array((0, -.118, .050)); pesc = S.cone(p, (0, .50, .24), (0, .585, .42), .102, .070) if not pasta else S.cone(p, (0, .455, .26), (0, .235, .465), .102, .068); barb = S.union([S.ell(p, (0, .345, .285), (.020, .125, .105)), S.ell(p, (0, .455, .37) if not pasta else (0, .27, .38), (.017, .085, .075))], .05)
            cab = S.union([S.ell(p, tuple(c0), (.062, .062, .070)), S.cone(p, tuple(c0 + (0, -.01, .02)), tuple(c0 + u), .055, .043), S.ell(p, tuple(c0 + u * 1.10), (.049, .036, .032))], .03); rr = S.rot(ax, tuple(c0 + (.05, .0, -.02)), 'z', 38 if not pasta else 20); or_ = S.ell(rr, tuple(c0 + (.115, .0, -.02)), (.062, .014, .030)); ch = S.chain(ax, [tuple(c0 + q) for q in CHIFRE.get(k, CHIFRE['boi'])], [.015, .011, .004] if k != 'bufalo' else [.026, .021, .007], .01); ex = S.union([or_, ch], .008); rabo = S.chain(p, [(0, .525, -.385), (0, .42, -.43), (0, .22, -.425), (0, .125, -.42)], [.019, .010, .009, .023], .015)
            pf = [(.076, .40, .19), (.076, .20, .195), (.072, .05, .19), (.072, .015, .20)]; pt = [(.086, .41, -.29), (.090, .24, -.245), (.088, .17, -.32), (.085, .05, -.30), (.085, .015, -.288)]; rf, rt = [.056, .031, .021, .029], [.082, .039, .028, .021, .029]; d = S.union([S.union([corpo, cup], .045), pesc, barb], .05)
        d = S.union([d, cab], .035); d = S.union([d, S.chain(ax, pf, rf, .015), S.chain(ax, pt, rt, .015)], .03); return S.union([d, ex, rabo], .012) + S.noise(p, 40, 3) * .0014
    c0 = (np.array((.775, .455)) if not pasta else np.array((.155, .525))) if H_ else (np.array((.605, .485)) if not pasta else np.array((.185, .520))); u = (np.array((-.105, .135)) if not pasta else np.array((-.125, .055))) if H_ else (np.array((-.085, .118)) if not pasta else np.array((-.118, .050)))
    def chif(p): # the horns, and not the ears beside them
        K_ = np.array(CHIFRE.get(k, CHIFRE['boi'])) + (0, *c0); ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; d = np.min([np.linalg.norm(ax - (K_[i] * (1 - t) + K_[i + 1] * t), axis=1) for i in (0, 1) for t in np.linspace(0, 1, 7)], axis=0); return Fe.step(.027, .021, d) * Fe.step(.052, .064, np.abs(p[:, 1] - c0[0]) + np.abs(ax[:, 0]) * .3)
    def look(p, n):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; j = S.noise(p, 7, 4); q = p[:, 1:] - c0; t = (q @ u) / (u @ u); foc = Fe.step(.92, 1.05, t) * Fe.step(.075, .06, np.linalg.norm(q - np.outer(np.clip(t, 0, 1.2), u), axis=1)); olho = np.exp(-((np.linalg.norm(q - u * .16 - (.018, .0), axis=1) / .0105) ** 2)) * Fe.step(.032, .040, x); casco = Fe.step(.034, .024, y); tufo = Fe.step(.20, .16, y) * Fe.step(-.385, -.40, z)
        if H_: crina = Fe.step(.018, .010, x) * Fe.step(.10, .14, z) * (y > (.60 if not pasta else .3)) * Fe.step(.2, .7, np.abs(n[:, 2]) + n[:, 1]); return Fe.tint('8a4f2c', (.5 + .5 * j, '74401f'), (Fe.step(.22, .12, y) * Fe.step(-.41, -.39, z) * .9, '231811'), (crina, '1f1610'), (Fe.step(-.39, -.41, z), '1f1610'), (foc * .8, '3a2418'), (casco, '1c1612'), (olho, '0f0b08')), np.full(len(p), .7)
        if k == 'bufalo': return Fe.tint('2b2724', (.5 + .5 * j, '3a3530'), (Fe.step(-.2, -.85, n[:, 1]) * .5, '4a443e'), (foc, '1a1716'), (casco, '141210'), (tufo, '141210'), (olho, '0f0b08'), (chif(p), '4c4640')), np.full(len(p), .6)
        base = 'e9e6dd' if k == 'nelore' else 'a5613a'; esc = '9c998f' if k == 'nelore' else '7c4226'; return Fe.tint(base, (.5 + .5 * j, 'dcd8cc' if k == 'nelore' else '93522f'), (Fe.step(.10, .26, z) * Fe.step(.42, .62, y) * .55 if not pasta else Fe.step(.10, .26, z) * .35, esc), (Fe.step(-.2, -.85, n[:, 1]) * .5, 'c9c3b4' if k == 'nelore' else 'c99a72'), (foc, '2a2624' if k == 'nelore' else 'c79a86'), (casco, '1c1a18'), (tufo, '2a2420'), (olho, '0f0b08'), (chif(p), '3a332a' if k == 'nelore' else 'd9cdb4')), np.full(len(p), .88)
    Fe.fur(P, f, (-.24, -.004, -.48), (.24, .90 if H_ else .80, .76), L, look, (9000, 1900, 380)); escala(P, e)
    if H_ and not pasta: # saddle blanket, sheepskin, girth, stirrups, reins
        PEL = Mat('efe6d2', .97); z0 = .600 * e
        A = np.array([[(.128 * e * math.sin(a) * 1.02, y, .455 * e + .150 * e * math.cos(a) * (1.02 if abs(a) < 1.2 else 1.0)) for a in np.linspace(-1.35, 1.35, 11 if L == 0 else 5)] for y in np.linspace(-.17 * e + .02, .10 * e, 5 if L == 0 else 3)]); b.grid(A + (0, 0, .012), Mat('9a2f2a', .95), flip=True); b.sphere((0, -.03 * e, z0 + .03), (.115 * e, .115 * e, .040 * e), PEL, 7 if L == 0 else 4, 12 if L == 0 else 6); b.sphere((0, -.115 * e, z0 + .10), (.045 * e, .018 * e, .035 * e), COURO, 5, 8); b.sphere((0, .075 * e, z0 + .09), (.070 * e, .018 * e, .030 * e), COURO, 5, 8)
        for s in (-1, 1): b.tube([(s * .120 * e, -.02, .56 * e), (s * .135 * e, -.02, .40 * e), (s * .135 * e, -.03, .30 * e)], .012, COURO, 4); b.tube([(s * .135 * e + .055 * math.cos(a), -.03, .275 * e + .06 * math.sin(a)) for a in np.arange(9) * TAU / 8], .012, METAL, 4, caps=False) if L < 2 else None
    return P


# ------------------------------------------------------------------ the port
def pinha(b, p, h, m, L): b.revolve([(0, 0), (h * .20, 0), (h * .11, h * .14), (h * .25, h * .38), (h * .30, h * .58), (h * .22, h * .78), (h * .07, h * .92), (0, h)], m, 10 if L == 0 else 6, 'z', tuple(p))


def frontao(F, c, z, w, h, m, L, curva=False):
    """Pediment on top of the parapet, straight or curved, with its moulding and a round eye."""
    n = 14 if curva else 1; T = [(c - w / 2, 0)] + ([(c - w / 2 * math.cos(math.pi * i / n), h * math.sin(math.pi * i / n) ** .8) for i in range(1, n)] if curva else [(c, h)]) + [(c + w / 2, 0)]; k = len(T); V = [F.p(x, z + y, d) for d in (.04, -.24) for x, y in T]; F.b.add(V, [tuple(range(k))[::-1], tuple(range(k, 2 * k))] + [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)], WALL)
    if L < 2: [F.b.tube([F.p(*[q for q in (T[i][0], z + T[i][1], .02)]), F.p(T[i + 1][0], z + T[i + 1][1], .02)], .09, m, 5) for i in range(k - 1)]; F.b.revolve([(.0, 0), (h * .17, .0), (h * .21, .05), (h * .15, .09), (0, .06)], m, 14 if L == 0 else 7, 'y', tuple(F.p(c, z + h * .42, .12))) if abs(F.n[1] + 1) < .01 else None


def casp(L, seed=1, w=12., d=13., pisos=2, n=4, topo='balaustre', sac='cada', H0=4.7, H1=4.2):
    """Merchant's house of the river port: tall arched doors for the bales, iron balconies above, a parapet with urns that hides the tiles."""
    P = Prefab(w, d, 0, seed=seed); b, rg = P.b, P.rg; Fs = faces(b, w, d); F = Fs[0]; sh = SHUT[(seed * 5 + 2) % 6]; alt = H0 + H1 * (pisos - 1); u = (w - 1.1) / n; ho, H2 = [], []
    for i in range(n): c = .55 + u * (i + .5); o = min(1.8, u * .64); ho.append((c - o / 2, .02, c + o / 2, 3.6, o / 2))
    for q in range(1, pisos):
        for i in range(n): c = .55 + u * (i + .5); o = min(1.35, u * .52); z = H0 + H1 * (q - 1) + .18; H2.append((c - o / 2, z, c + o / 2, z + 2.95, o / 2 if q % 2 == 0 else .28))
    F.wall(0, 0, w, alt, ho + H2, WALL, L, .24, zs=(.9,))
    for i, h in enumerate(ho): F.glaze(*h[:4], rg, L, .2, 2, 1, sh, .08, h[4], ty='loja') if (i + seed) % 3 == 0 else F.door(*h[:4], sh, L, .2, 3, h[4], 2); moldura(F, h, WALL2, .17, .07, L, False) if L < 2 else None; F.box((h[0] + h[2]) / 2 - .13, 3.62, (h[0] + h[2]) / 2 + .13, 4.0, 0, .13, WALL2) if L < 2 else None
    for h in H2:
        F.glaze(*h[:4], rg, L, .18, 2, 3, WHITE, .06, h[4]); c = (h[0] + h[2]) / 2
        if L < 2: moldura(F, h, WALL2, .12, .06, L, False); F.mould(h[0] - .22, h[2] + .22, h[3] + .16, [(0, 0), (.12, .05), (.17, .12), (0, .17)], WALL2)
        if L == 0:
            for x0, x1 in ((h[0] - .60, h[0] - .13), (h[2] + .13, h[2] + .60)): F.box(x0, h[1], x1, h[3] - h[4], .02, .06, sh); [F.box(x0 + .05, h[1] + .1 + k * .26, x1 - .05, h[1] + .25 + k * .26, .06, .075, sh, ('left', 'right')) for k in range(int((h[3] - h[4] - h[1] - .2) / .26))]
        if sac == 'cada' and L < 2: F.box(c - .92, h[1] - .20, c + .92, h[1] - .03, 0, .62, WALL2, ()); F.rail(c - .88, c + .88, h[1] - .03, .57, 1.0, IRON, L, 'ornate'); [F.box(x - .07, h[1] - .5, x + .07, h[1] - .2, 0, .44, WALL2, taper=(0, .11)) for x in (c - .6, c + .6)] if L == 0 else None
    if sac == 'longa' and L < 2:
        for q in range(1, pisos): z = H0 + H1 * (q - 1) + .15; F.box(.3, z - .18, w - .3, z, 0, .95, WALL2); F.rail(.36, w - .36, z, .89, 1.0, IRON, L, 'ornate'); [F.box(x - .08, z - .6, x + .08, z - .18, 0, .7, WALL2, taper=(0, .16)) for x in np.linspace(.8, w - .8, n + 1)] if L == 0 else None
    for x in (0, w - .42): F.box(x, 0, x + .42, alt - .3, 0, .09, WALL2) if L < 2 else None
    if L < 2: [F.mould(0, w, H0 + H1 * (q - 1) - .28, BAND, WALL2, False) for q in range(1, pisos)]; F.mould(0, w, alt - .42, CORN, WALL2, False)
    rodape(F, .55, STONED, .05, [(h[0] - .17, h[2] + .17) for h in ho]); A = 1.25; F.box(0, alt, w, alt + .22, -.24, .03, WALL2); meio = w * .30 if topo in ('frontao', 'curvo') else 0
    if topo == 'cheio': F.box(0, alt + .2, w, alt + A, -.24, .0, WALL, costas=True); (F.box(-.02, alt + A - .02, w + .02, alt + A + .14, -.3, .08, WALL2, costas=True), [F.box(x - .2, alt + .22, x + .2, alt + A, 0, .05, WALL2) for x in np.linspace(.3, w - .3, n + 1)]) if L < 2 else None
    else:
        for a, c in ((0, (w - meio) / 2), ((w + meio) / 2, w)) if meio else ((0, w),): balaustra(F, a, c, alt + .2, A - .2, WALL2, L)
        if meio: F.box((w - meio) / 2, alt + .2, (w + meio) / 2, alt + A, -.24, .02, WALL, costas=True); frontao(F, w / 2, alt + A, meio + .3, 1.35, WALL2, L, topo == 'curvo')
    if L < 2: [pinha(b, F.p(x, alt + A + .1, -.12), .85, WALL2, L) for x in (.25, w - .25)]
    for Q in (Fs[1], Fs[3]): Q.rect(0, 0, d, alt, WALL); pipes(Q, alt, L, rg, Q is Fs[1], .3 if Q is Fs[1] else d - .3)
    hb, g = rows(Fs[2], .7, w - .7, max(2, n - 1), 0, pisos, H1 + .2, 1.0, 1.5, 1.0, rg, L, sl=CONC); Fs[2].wall(0, 0, w, alt, hb, WALL, L, .12); g(); hip_roof(b, w - .1, d - .5, alt, 1.7, TILE, 0, .2, .25, L, True); P.solid(0, 0, 0, w, d, alt + .9); P.sign(F, w * .5 - 2., 4.02, w * .5 + 2., 4.42, .10); F.box(w * .5 - 2.05, 3.98, w * .5 + 2.05, 4.46, 0, .09, sh) if L < 2 else None; P.light(F.p(w / 2, 3.3, 1.2), 'ffd9a0', 8); P.h = alt + 2.6; return P


def quadro(b, F, x, z, w, h, seed, L):
    """Oil painting of the marsh at dusk: sky, sun, river, palms."""
    rg = R(seed); F.box(x - .07, z - .07, x + w + .07, z + h + .07, 0, .05, Mat('b98f3f', .45, .5)); nx, nz = (18, 12) if L == 0 else (6, 4); C1, C2, C3 = [((.95, .55, .25), (.98, .80, .45), (.25, .33, .40)), ((.55, .72, .90), (.95, .92, .80), (.30, .45, .35)), ((.85, .40, .35), (.98, .72, .40), (.35, .25, .35))][seed % 3]; hz = .42; sx = rg.uniform(.25, .75); K = [(rg.uniform(.05, .95), rg.uniform(.18, .34)) for _ in range(4)]; CP = {}
    for i in range(nx):
        for j in range(nz):
            u, v = (i + .5) / nx, (j + .5) / nz; c = np.array(C1) * (v - hz) / (1 - hz) + np.array(C2) * (1 - (v - hz) / (1 - hz)) if v > hz else np.array(C3) * .7 + np.array(C2) * .35 * abs(math.sin(v * 40 + u * 5)); 
            if (u - sx) ** 2 * (w / h) ** 2 + (v - hz - .16) ** 2 < .007: c = np.array((1, .93, .7))
            if any(abs(u - k) < .022 and hz - .05 < v < hz + e for k, e in K) or any((u - k) ** 2 * 3 + (v - hz - e) ** 2 < .006 for k, e in K) or abs(v - hz) < .035 + .03 * math.sin(u * 19): c = np.array((.10, .13, .09))
            q = tuple(np.round(np.clip(c, 0, 1) * 20).astype(int)); m = CP.setdefault(q, Mat('%02x%02x%02x' % tuple(int(255 * e / 20) for e in q), .5)); F.rect(x + w * i / nx, z + h * j / nz, x + w * (i + 1) / nx, z + h * (j + 1) / nz, m, .055)


def viola(b, F, x, z, d=.06):
    """The trough guitar, carved from a single log and strung with gut."""
    W_ = Mat('c99a5b', .5); F.b.add([F.p(x + sx * r, z + y, d) for sx, r, y in [(1, r, y) for r, y in ((.05, .0), (.11, .02), (.135, .10), (.12, .20), (.085, .27), (.09, .33), (.075, .40), (.03, .43))]] + [F.p(x - r, z + y, d) for r, y in ((.03, .43), (.075, .40), (.09, .33), (.085, .27), (.12, .20), (.135, .10), (.11, .02), (.05, .0))], [tuple(range(16))], W_); F.box(x - .13, z + .02, x + .13, z + .25, .0, d - .004, MAD); F.box(x - .022, z + .40, x + .022, z + .72, d - .03, d + .012, MAD); F.box(x - .035, z + .70, x + .035, z + .84, d - .05, d, MAD); F.b.revolve([(0, .0), (.022, 0)], PRETO, 10, 'y', tuple(F.p(x, z + .26, d + .003))) if abs(F.n[1] + 1) < .01 else None; F.box(x - .05, z + .09, x + .05, z + .11, d, d + .015, MAD)


def cadeira(b, x, y, z, a, m=None):
    """Chair with a leather seat."""
    m = m or MAD2; c, s = math.cos(a), math.sin(a); Q = lambda u, v, h: (x + u * c - v * s, y + u * s + v * c, z + h); [b.tube([Q(u, v, 0), Q(u, v, .45 if v < 0 else .98)], .02, m, 4) for u in (-.2, .2) for v in (-.2, .2)]; b.add([Q(-.23, -.23, .46), Q(.23, -.23, .46), Q(.23, .23, .46), Q(-.23, .23, .46)], [(0, 1, 2, 3), (3, 2, 1, 0)], COURO); b.add([Q(-.2, .2, .66), Q(.2, .2, .66), Q(.2, .2, .96), Q(-.2, .2, .96)], [(0, 1, 2, 3), (3, 2, 1, 0)], COURO)


def casa_pan(L):
    """The House of the Pantaneiro, open to visitors on two floors: canoe, saddles, painted clay and a model of the flood below; above, the room of the trough guitars and a balcony over the river."""
    w, d = 17., 15.; P = Prefab(w + .6, d + 2.6, 0, seed=9); b, rg = P.b, P.rg; z = .16; H0, H1 = 4.6, 4.3; alt = H0 + H1; Fs = faces(b, w, d); F = Fs[0]; sh = Mat('2f6b57', .6); n = 5; u = (w - 1.) / n; CX = [.5 + u * (i + .5) for i in range(n)]; ho = [(c - .85, .02 if 0 < i < 4 else 1.05, c + .85, 3.5, .85) for i, c in enumerate(CX)]; H2 = [(c - .65, H0 + .16, c + .65, H0 + 3.05, .32) for c in CX]; b.box((0, 0, z / 2 - .3), (w + .5, d + .5, z + .6), CIM); P.solid(0, 0, -.6, w + .5, d + .5, .6 + z)
    F.wall(0, 0, w, alt, ho + H2, WALL, L, .32, zs=(.9,)); Y0 = -d / 2; AB = lambda i: 0 < i < 4
    for i, h in enumerate(ho): moldura(F, h, WALL2, .17, .08, L, False) if L < 2 else None; (F.glaze(*h[:4], rg, L, .2, 2, 2, sh, .07, h[4]) if not AB(i) else F.rect(*h[:4], DARK, .01) if L else [F.box(a, .16, c, 2.6, -.30, -.25, sh, costas=True) for a, c in ((h[0] - .02, h[0] + .04), (h[2] - .04, h[2] + .02))])
    for i, h in enumerate(H2): moldura(F, h, WALL2, .13, .07, L, False) if L < 2 else None; F.mould(h[0] - .22, h[2] + .22, h[3] + .16, [(0, 0), (.12, .05), (.17, .12), (0, .17)], WALL2) if L < 2 else None; (F.glaze(*h[:4], rg, L, .2, 2, 3, WHITE, .06, h[4]) if not AB(i) else F.rect(*h[:4], DARK, .01) if L else None)
    zb = H0 + .16; F.box(.4, zb - .2, w - .4, zb, 0, 1.3, WALL2, ()); F.rail(.46, w - .46, zb, 1.24, 1.0, IRON, L, 'ornate'); [F.box(x - .1, zb - .7, x + .1, zb - .2, 0, 1., WALL2, taper=(0, .2)) for x in np.linspace(1., w - 1., 6)] if L < 2 else None; P.solid(0, Y0 - .65, zb - .2, w - .8, 1.3, .2); P.solid(0, Y0 - 1.26, zb, w - .8, .08, 1.05); [P.solid(s * (w / 2 - .44), Y0 - .65, zb, .08, 1.3, 1.05) for s in (-1, 1)]
    (F.mould(0, w, H0 - .42, BAND, WALL2, False), F.mould(0, w, alt - .42, CORN, WALL2, False), [F.box(x, 0, x + .45, alt - .3, 0, .1, WALL2) for x in (0, w - .45)]) if L < 2 else None; rodape(F, .6, STONED, .05, [(h[0] - .17, h[2] + .17) for i, h in enumerate(ho) if AB(i)]); m = 5.4
    for a, c in ((0, (w - m) / 2), ((w + m) / 2, w)): balaustra(F, a, c, alt + .1, 1.1, WALL2, L)
    F.box((w - m) / 2, alt + .1, (w + m) / 2, alt + 1.2, -.24, .02, WALL, costas=True); frontao(F, w / 2, alt + 1.2, m + .3, 1.5, WALL2, L, True); [pinha(b, F.p(x, alt + 1.25, -.12), .9, WALL2, L) for x in (.25, w - .25)] if L < 2 else None; F.box(w / 2 - 3.4, 3.72, w / 2 + 3.4, 4.28, 0, .09, sh); P.sign(F, w / 2 - 3.3, 3.76, w / 2 + 3.3, 4.24, .11, 'nome')
    for k in (1, 2, 3):
        Q = Fs[k]; l = Q.L; hk = [(l * (i + .5) / 3 - .6, q, l * (i + .5) / 3 + .6, q + 1.7, .2) for q in (1.5, H0 + 1.1) for i in range(3)] if k != 3 else []; Q.wall(0, 0, l, alt, hk, WALL, L, .16); [Q.glaze(*h[:4], rg, L, .12, 2, 2, sh, .06, h[4]) for h in hk]; Q.box(0, 0, l, .6, 0, .04, STONED)
    hip_roof(b, w - .1, d - .5, alt, 2., TILE, 0, .2, .3, L); P.casco([(sx * w / 2, sy * d / 2, alt + .05) for sx in (-1, 1) for sy in (-1, 1)] + [(sx * 2., 0, alt + 2.) for sx in (-1, 1)])
    # what holds visitors back: walls with their doors, the upper floor round the stair
    X = [-w / 2 + h[e] for h in ho[1:4] for e in (0, 2)]; [P.solid((a + c) / 2, Y0 + .16, 0, c - a, .32, alt) for a, c in ((-w / 2, X[0]), (X[1], X[2]), (X[3], X[4]), (X[5], w / 2))]; [P.solid(-w / 2 + (h[0] + h[2]) / 2, Y0 + .16, 3.5, 1.7, .32, zb - 3.5) for h in ho[1:4]]; [P.solid(-w / 2 + (h[0] + h[2]) / 2, Y0 + .16, H0 + 3.05, 1.7, .32, alt - H0 - 3.05) for h in ho[1:4]]; [P.solid(s * .75 - w / 2 + CX[i], Y0 + .16, zb, .2, .32, 3.) for i in (1, 2, 3) for s in (-1, 1)]
    P.solid(0, d / 2 - .1, 0, w, .3, alt); [P.solid(s * (w / 2 - .1), 0, 0, .3, d, alt) for s in (-1, 1)]; ex0, ex1, ey0, ey1 = -w / 2 + .3, -w / 2 + 1.95, -4.9, 2.7; PIS = ((-w / 2 + .1, Y0 + .1, w / 2 - .1, ey0), (ex1, ey0, w / 2 - .1, ey1 + .9), (-w / 2 + .1, ey1 + .9, w / 2 - .1, d / 2 - .1)); ns = 26
    for x0, y0_, x1, y1_ in PIS: P.solid((x0 + x1) / 2, (y0_ + y1_) / 2, zb - .22, x1 - x0, y1_ - y0_, .22)
    [P.solid((ex0 + ex1) / 2, ey0 - .0 + (ey1 + .9 - ey0) * (i + .5) / ns, z + (zb - z) * (i + 1) / ns - .22, ex1 - ex0, (ey1 + .9 - ey0) / ns + .01, .22) for i in range(ns)]; P.solid(ex1 + .04, (ey0 + ey1) / 2 + .2, zb, .08, ey1 - ey0 + 1.1, 1.); P.solid((ex0 + ex1) / 2, ey0 - .0, zb, ex1 - ex0, .08, 1.)
    P.olho((0, -4., 1.8), (0, 3., 1.8), (5., 0, 1.8), (-5., 5., 1.8), (0, -4., 6.4), (0, 3., 6.4), (5., 0, 6.4), (-5., 5., 6.4), (-7.4, 0, 3.2), (-7.4, -3., 2.))
    if L < 2:
        TAB = (Mat('8f5a34', .5), Mat('7d4c2b', .5)); LAD = (Mat('b5522f', .5), Mat('e3cfa6', .5)); wi, di = w - .6, d - .6
        interior(b, P, wi, di, z + .012, zb - .234 - z, L, LAD, CAL, Mat('c9b48c', .85), [(0, w - .3 - h[2], w - .3 - h[0], 3.3) for h in ho[1:4]], 0); 
        for x0, y0_, x1, y1_ in PIS: # boards of the upper floor
            m_ = max(1, int((x1 - x0) / .32)) if L == 0 else 4; [b.add([(x0 + (x1 - x0) * i / m_, y0_, zb), (x0 + (x1 - x0) * (i + 1) / m_, y0_, zb), (x0 + (x1 - x0) * (i + 1) / m_, y1_, zb), (x0 + (x1 - x0) * i / m_, y1_, zb)], [(0, 1, 2, 3)], TAB[i % 2]) for i in range(m_)]
        IN = [Face(b, (wi / 2, -di / 2, zb), (-1, 0, 0), L), Face(b, (wi / 2, di / 2, zb), (0, -1, 0), L), Face(b, (-wi / 2, di / 2, zb), (1, 0, 0), L), Face(b, (-wi / 2, -di / 2, zb), (0, 1, 0), L)]
        for k, Q in enumerate(IN): l = wi if k % 2 == 0 else di; hk = [(w - .3 - h[2], .0, w - .3 - h[0], 2.9, .32) for h in H2[1:4]] if k == 0 else []; Q.wall(0, 0, l, alt - zb - .42, hk, Mat('e8d3a4', .85), L, .02); x = 0; [Q.box(a, 0, c, .16, 0, .03, MAD) for a, c in zip([0] + [h[2] for h in hk], [h[0] for h in hk] + [l])]
        b.add([(-wi / 2, -di / 2, alt - .42), (wi / 2, -di / 2, alt - .42), (wi / 2, di / 2, alt - .42), (-wi / 2, di / 2, alt - .42)], [(3, 2, 1, 0)], WHITE); [b.box((x, 0, alt - .50), (.16, di, .16), MAD) for x in np.arange(-wi / 2 + 1.4, wi / 2, 2.3)]
        stairs(b, ((ex0 + ex1) / 2, ey0, z), ((ex0 + ex1) / 2, ey1 + .9, zb), ex1 - ex0, MAD, ns, False); [b.tube([(ex1, ey0 + (ey1 + .9 - ey0) * t, z + (zb - z) * t + .95) for t in (0, 1)], .035, MAD, 6)]; [b.tube([(ex1, ey0 + (ey1 + .9 - ey0) * t, z + (zb - z) * t), (ex1, ey0 + (ey1 + .9 - ey0) * t, z + (zb - z) * t + .95)], .02, MAD, 4) for t in np.linspace(0, 1, 14 if L == 0 else 6)]
        G = Face(b, (ex1 + .02, ey1 + 1.0, zb), (0, -1, 0), L); G.rail(0, ey1 + 1. - ey0, 0, 0, 1., MAD, L, 'bars', .2, False); Face(b, (ex0, ey0, zb), (1, 0, 0), L).rail(0, ex1 - ex0, 0, 0, 1., MAD, L, 'bars', .2, False)
        # the flood in miniature
        MX, MY, mw, md = 1.2, -1.4, 3.8, 2.6; b.box((MX, MY, z + .38), (mw + .2, md + .2, .76), MAD2, .02, 1); P.solid(MX, MY, 0, mw + .2, md + .2, z + .92); nx, ny = (34, 24) if L == 0 else (12, 8); alt_ = lambda u, v: .10 * (math.sin(u * 9 + v * 4) + math.sin(v * 13 - u * 5) * .7 + math.sin(u * 23 + v * 17) * .35); rio = lambda u, v: abs(v - .5 - .22 * math.sin(u * 7.)) 
        for i in range(nx):
            for j in range(ny):
                q = [((i + a) / nx, (j + c) / ny) for a, c in ((0, 0), (1, 0), (1, 1), (0, 1))]; um, vm = (i + .5) / nx, (j + .5) / ny; h_ = alt_(um, vm); ag = rio(um, vm) < .055 or h_ < -.075; m_ = Mat('3f7fa0', .15) if ag else Mat(('6f9a4a', '86ab55', '5b8640', 'a8b56a')[(i * 7 + j * 3) % 4], .9); ZZ = lambda u, v: z + .78 + (0 if ag else max(0., alt_(u, v)) * .45 + .012); b.add([(MX - mw / 2 + mw * u_, MY - md / 2 + md * v_, ZZ(u_, v_)) for u_, v_ in q], [(0, 1, 2, 3)], m_)
        G = [Face(b, (MX - mw / 2 - .1, MY - md / 2 - .1, z + .76), (1, 0, 0), L)]; [b.box((MX + s * (mw / 2 + .06), MY, z + .86), (.05, md + .2, .22), GLASS_) for s in ()]
        # dugout canoe on trestles, with its paddle
        cn = 11 if L == 0 else 5; K = [[(5.6 + s * .36 * math.sin(math.pi * (.06 + .88 * t)) ** .6 * a_, 1.2 + (t - .5) * 6.2, z + .62 + .42 * h_ + .22 * abs(2 * t - 1) ** 3) for s, a_, h_ in ((-1, 1, 1), (-1, .92, .4), (-1, .5, .04), (0, 0, 0), (1, .5, .04), (1, .92, .4), (1, 1, 1))] for t in np.linspace(0, 1, cn)]; b.grid(np.array(K), PAU); b.grid(np.array(K) + (0, 0, .05), PAUC, flip=True); [b.box((5.6, y, z + .31), (.9, .12, .62), MAD) for y in (-.6, 3.)]; b.tube([(5.0, -1.2, z + .02), (5.1, -.6, z + 1.9)], .02, MAD2, 5); P.solid(5.6, 1.2, 0, .9, 6., 1.2)
        # saddles on their rail, horns, hats and lassos on the wall
        for i in range(3): x = -5.2 + 1.5 * i; b.tube([(x - .5, 6.2, z + .9), (x + .5, 6.2, z + .9)], .07, MAD, 6); [b.tube([(x + s * .4, 6.2 + e * .28, z), (x + s * .4, 6.2, z + .9)], .03, MAD, 4) for s in (-1, 1) for e in (-1, 1)]; b.sphere((x, 6.2, z + .98), (.40, .30, .13), (COURO, Mat('4a2c1a', .6), Mat('8a5a30', .6))[i], 6, 12); b.sphere((x, 6.2, z + 1.08), (.30, .24, .07), Mat('efe6d2', .97), 5, 10); b.sphere((x + .36, 6.2, z + 1.12), (.06, .10, .12), COURO, 5, 8); P.solid(x, 6.2, 0, 1.1, .7, 1.2)
        Q = Face(b, (-wi / 2, di / 2, z), (1, 0, 0), L)
        for i in range(4 if L == 0 else 0): x = 3. + i * 1.1; b.tube([Q.p(x + .28 * math.cos(a) * 1.0, 2.35 + .20 * math.sin(a), .10) for a in np.linspace(.3, 3.4, 8)], [.045, .042, .038, .032, .026, .021, .017, .014], Mat(('e8dcc0', '5a4a38')[i % 2], .4), 7)
        for i in range(2): quadro(b, Q, 8.2 + i * 2.9, 1.5, 2.1, 1.4, i, L)
        R_ = Face(b, (wi / 2, di / 2, z), (0, -1, 0), L); quadro(b, R_, 9.6, 1.6, 2.4, 1.6, 2, L)
        # a jabiru in full flight under the beams, a caiman asleep on its plinth, panels with old photographs
        V_ = voando(L); e_, at_ = 1.5, np.array((2.4, 3.4, z + 3.0)); junta(P, leva(V_, at_, .5, e_)); [b.merge(asa(L, s_).b, Matrix.Translation(Vector(at_ + (0, 0, .05))) @ Matrix.Rotation(.5, 4, 'Z') @ Matrix.Rotation(-s_ * .16, 4, 'Y') @ Matrix.Scale(1.75, 4)) for s_ in (1, -1)]; [b.tube([tuple(at_ + (o, 0, .1)), tuple(at_ + (o, 0, 1.3))], .006, METAL, 3) for o in (-.3, .3)]; b.box((-1.6, 3.2, z + .22), (1.5, 3.4, .44), CIM, .03, 1); P.solid(-1.6, 3.2, 0, 1.5, 3.4, z + .6); junta(P, leva(jacare(L), (-1.62, 3.2, z + .44), .0, 1.))
        for i, (x, y) in enumerate(((-4.6, .6), (-4.6, -2.2))): Q = Face(b, (x - 1.1, y - .04, z + .7), (1, 0, 0), L); Q.box(-.1, -.1, 2.3, 1.7, -.09, 0, MAD, costas=True); [quadro(b, Q, .08 + 1.08 * k, .15 + .0 * k, .94, 1.3, 6 + i * 2 + k, L) for k in (0, 1)]; [b.box((x + q, y - .08, z + .35), (.08, .3, .7), MAD) for q in (-1., 1.)]; P.solid(x, y, 0, 2.4, .3, 2.3)
        # painted clay in glass cases
        for i, (x, y) in enumerate(((-2.6, -5.4), (-4.6, -5.4))):
            b.box((x, y, z + .45), (.9, .9, .9), MAD, .02, 1); P.solid(x, y, 0, .9, .9, z + 1.7); r = .26; [b.revolve([(r * a, h_), (r * c, k_)], m_, 18 if L == 0 else 8, 'z', (x, y, z + .92)) for a, h_, c, k_, m_ in ((.45, 0, .9, .14, Mat('9a3f2a', .5)), (.9, .14, 1., .26, Mat('f0e6d0', .6)), (1., .26, .92, .36, PRETO), (.92, .36, .62, .47, Mat('9a3f2a', .5)), (.62, .47, .50, .54, Mat('f0e6d0', .6)), (.50, .54, .60, .60, PRETO))]
            if L == 0: [b.add([(x + r * 1.012 * math.cos(a + e), y + r * 1.012 * math.sin(a + e), z + .92 + h_) for e, h_ in ((-.13, .15), (.13, .15), (0, .25))], [(0, 1, 2)], PRETO) for a in np.arange(12) * TAU / 12]
            GF = faces(b, .84, .84, x, y, z + .9); [Q_.glass(0, 0, .84, .78, 0, GL, 'liso', 1, 0, 0) for Q_ in GF] if L == 9 else None; [b.tube([(x + sx * .42, y + sy * .42, z + .9), (x + sx * .42, y + sy * .42, z + 1.68)], .012, BRASS, 4) for sx in (-1, 1) for sy in (-1, 1)]; [b.tube([(x + .42 * a, y + .42 * c, z + 1.68), (x + .42 * e, y + .42 * g_, z + 1.68)], .012, BRASS, 4) for a, c, e, g_ in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1))]
        # upstairs: the room of the guitars, a long table with maps, books
        for i in range(7): a = math.pi * (.05 + .9 * i / 6); x, y = 2.6 + 2.5 * math.cos(a), .4 + 2.2 * math.sin(a); cadeira(b, x, y, zb, a - math.pi / 2); P.solid(x, y, zb, .42, .42, .5)
        Q = Face(b, (-wi / 2, di / 2, zb), (1, 0, 0), L); [viola(b, Q, 7. + i * 1.05, 1.25) for i in range(6 if L == 0 else 3)]; quadro(b, Q, 2.6, 1.2, 3., 1.7, 3, L); quadro(b, Q, 13.6, 1.2, 1.9, 1.4, 4, L)
        b.box((-3.4, 1.6, zb + .74), (2.6, 1.2, .06), MAD2, .01, 1); [b.box((-3.4 + sx * 1.15, 1.6 + sy * .48, zb + .37), (.09, .09, .74), MAD) for sx in (-1, 1) for sy in (-1, 1)]; P.solid(-3.4, 1.6, zb, 2.6, 1.2, .8); b.box((-3.5, 1.6, zb + .775), (1.6, .9, .008), Mat('e9dcb8', .9)); b.add([(-4.2, 1.7, zb + .782), (-3.6, 1.45, zb + .782), (-3.0, 1.75, zb + .782), (-2.75, 1.6, zb + .782), (-3.0, 1.62, zb + .782), (-3.6, 1.33, zb + .782), (-4.2, 1.58, zb + .782)], [(0, 6, 5, 1), (1, 5, 4, 2), (2, 4, 3)], Mat('5f93b0', .8))
        b.box((7.9, -1.5, zb + 1.1), (.4, 3.4, 2.2), MAD, .01, 1); P.solid(7.9, -1.5, zb, .4, 3.4, 2.2); rl = R(5); [b.box((7.72, -3.1 + .09 * i, zb + .35 + .5 * k + .15), (.2, .075, rl.uniform(.24, .34)), Mat(('8a2f2a', '2f5d50', '274b73', 'c9a24a', '5b4a32')[int(rl.integers(5))], .7)) for k in range(4) for i in range(36 if L == 0 else 0)]
    [P.light(q, 'ffdca8', 11) for q in ((-3.5, -2., 3.6), (4., 2., 3.6), (2.6, 1., zb + 3.2), (-4., 2., zb + 3.2))]; P.light(F.p(w / 2, 3.3, 1.4), 'ffd9a0', 9); P.x['entra'] = 1; P.h = alt + 3.2; return P


GLASS_ = Mat('cfe0e0', .1)


# ------------------------------------------------------------------ the railway
def est_p(L):
    """Station of the railway to the west: brick base, white walls, a tiled roof that runs on over the platform on brackets of wood. Platform at the back."""
    w, d = 24., 7.4; y = -2.7; P = Prefab(28, 16, 8, seed=9); b, rg = P.b, P.rg; T = Mat('9a4a2a', .7); H = 4.3; Fs = faces(b, w, d, 0, y, .92 - .92)
    for k, F in enumerate(Fs):
        m = 7 if k % 2 == 0 else 2; ho = [(F.L * (i + .5) / m - .7, .95 if k == 2 else .06, F.L * (i + .5) / m + .7, 3.35, .25) if (k == 0 and i % 2 == 1) or (k == 2 and i in (1, 3, 5)) else (F.L * (i + .5) / m - .6, 1.5, F.L * (i + .5) / m + .6, 3.2, .2) for i in range(m)]; F.wall(0, 0, F.L, H, ho, WALL, L, .2)
        for h in ho: (F.door(*h[:4], T, L, .16, 3, h[4], 2, 'saguao') if h[3] - h[1] > 2.2 else F.glaze(*h[:4], rg, L, .16, 2, 2, T, .06, h[4])); moldura(F, h, BRICK, .16, .06, L, False) if L < 2 else None
        F.box(0, 0, F.L, .9, 0, .05, BRICK) if k % 2 else rodape(F, .9 if k == 0 else 1.3, BRICK, .05, [(h[0] - .16, h[2] + .16) for h in ho if h[3] - h[1] > 2.2]); [F.box(x, 0, x + .45, H, 0, .07, BRICK) for x in (0, F.L - .45)] if L < 2 else None
    P.solid(0, y, 0, w, d, H + 1.2); b.box((0, 5.1, .45), (28, 7.2, .9), STONE); b.box((0, 8.55, .92), (28, .5, .06), Mat('d9b23a', .8)); P.solid(0, 5.1, 0, 28, 7.2, .92)
    yr, zr = y, H + 2.6; X = w / 2 + 1.; A = [(y - d / 2 - 1.1, H - .25), (yr, zr), (y + d / 2, H + .62), (8.3, H - .75)]
    for (y0, z0), (y1, z1) in zip(A, A[1:]): b.add([(-X, y0, z0 + .12), (X, y0, z0 + .12), (X, y1, z1 + .12), (-X, y1, z1 + .12)], [(0, 1, 2, 3)], TILE); b.add([(-X, y0, z0), (X, y0, z0), (X, y1, z1), (-X, y1, z1)], [(3, 2, 1, 0)], MAD2)
    b.tube([(-X, yr, zr + .16), (X, yr, zr + .16)], .13, TILED, 6 if L == 0 else 4); [b.add([(s * w / 2, y - d / 2, H), (s * w / 2, y + d / 2, H), (s * w / 2, yr, zr - .05)], [(0, 1, 2) if s > 0 else (2, 1, 0)], WALL) for s in (-1, 1)]; P.casco([(sx * X, q, e) for sx in (-1, 1) for q, e in A] )
    for x in np.linspace(-11.6, 11.6, 7):
        b.box((x, 6.9, .9 + 1.35), (.2, .2, 2.75), MAD); P.solid(x, 6.9, 0, .3, .3, 4.)
        if L < 2: [b.tube([(x, 6.9, 2.5), (x + sx * .8, 6.9 + sy * .8, 3.5)], .05, MAD, 4) for sx, sy in ((-1, 0), (1, 0), (0, -1), (0, 1))]; b.tube([(x, y + d / 2, 3.75), (x, 8.2, H - .85)], .06, MAD, 4)
    if L == 0:
        for x in (-8.6, -2.9, 2.9, 8.6): b.box((x, 1.7, 1.37), (2.2, .5, .07), WOOD, .02, 1); b.box((x, 1.45, 1.7), (2.2, .06, .4), WOOD, .02, 1); [b.box((x + e, 1.65, 1.13), (.07, .5, .42), IRON) for e in (-.9, .9)]
        b.revolve([(0, -.06), (.34, -.06), (.37, 0), (.34, .06), (0, .06)], IRON, 20, 'x', (0, 6.9, 3.35)); [b.revolve([(0, 0), (.31, 0)], WHITE, 20, 'x', (s * .065, 6.9, 3.35), flip=s < 0) for s in (-1, 1)]; b.revolve([(.0, .16), (.10, .12), (.13, .02), (.17, 0)], BRASS, 10, 'z', (4.6, 1.35, 2.9)); b.tube([(4.6, 1.1, 3.1), (4.6, 1.35, 3.08)], .02, IRON, 4)
    for s in (-1, 1): Q = Face(b, (s * (w / 2 + .02), y - s * 2.6, H - .1), (0, s, 0), L); Q.box(0, 0, 5.2, .95, 0, .08, MAD); P.sign(Q, .1, .08, 5.1, .87, .10, 'nome')
    K = Face(b, (3.4, 8.36, H - 1.25), (-1, 0, 0), L); K.box(0, 0, 6.8, .8, -.06, .06, MAD, costas=True); P.sign(K, .1, .06, 6.7, .74, .08, 'nome'); K = Face(b, (-3.6, y - d / 2 - .04, 3.55), (1, 0, 0), L); K.box(0, 0, 7.2, .72, 0, .07, MAD); P.sign(K, .1, .05, 7.1, .67, .09, 'nome'); [P.light((x, 4.6, 3.4), 'ffd9a0', 10) for x in (-8, 0, 8)]; P.light((0, y - d / 2 - 1.4, 3.3), 'ffd59a', 8); P.h = zr; return P


FERRO = Mat('6f3d2c', .8, .25); FERRO2 = Mat('5c3226', .85, .25)


def ponte_f(L):
    """Thirty metres of iron railway bridge: two trusses, sleepers, rails, a gangway with a rail, and the pier it rests on. Rails at the height of the origin, the line along y."""
    P = Prefab(6.4, 30.4, 7., seed=2); b = P.b; H, X, l = 5.6, 2.55, 30.; n = 6; dy = l / n; q = [6, 4, 3][L]; Y = [-l / 2 + dy * i for i in range(n + 1)]; zb = -.55
    for s in (-1, 1):
        b.box((s * X, 0, zb), (.34, l, .5), FERRO); b.box((s * X, 0, H), (.34, l - 2 * dy, .42), FERRO)
        for i in range(n + 1):
            if 0 < i < n: b.box((s * X, Y[i], (zb + H) / 2), (.26, .26, H - zb), FERRO2)
            if i < n: a, c = ((zb, H) if i < n / 2 else (H, zb)) if i not in (0, n - 1) else ((zb, H) if i == 0 else (H, zb)); b.tube([(s * X, Y[i], a), (s * X, Y[i + 1], c)], .13 if i in (0, n - 1) else .085, FERRO if i in (0, n - 1) else FERRO2, 4, caps=False)
        P.solid(s * X, 0, zb - .25, .3, l, H - zb); b.tube([(s * X, Y[1], zb), (s * X, Y[0], zb)], .05, FERRO2, 4) if L == 0 else None
    for i in range(1, n): b.box((0, Y[i], H), (2 * X, .22, .3), FERRO2); (b.tube([(-X, Y[i], H), (X, Y[i + 1], H)], .05, FERRO2, 4, caps=False), b.tube([(X, Y[i], H), (-X, Y[i + 1], H)], .05, FERRO2, 4, caps=False)) if i < n - 1 and L < 2 else None
    for i in range(n + 1): b.box((0, Y[i], zb - .05), (2 * X, .3, .42), FERRO2)
    [b.box((s * .53, 0, zb + .28), (.2, l, .28), FERRO2) for s in (-1, 1)]; m = 50 if L == 0 else 25 if L == 1 else 0; [b.box((0, -l / 2 + l * (i + .5) / m, -.05), (2.5, .24, .16), PAU) for i in range(m)]; [b.box((s * .53, 0, .09), (.07, l, .13), METAL) for s in (-1, 1)]; b.box((0, 0, -.08), (2.3, l, .04), MAD) if L == 2 else None
    b.box((1.78, 0, .02), (.95, l, .07), PAUC); [b.box((s_ * 1.5 if s_ < 0 else 0, 0, -.06), (.01, l, .01), PAU) for s_ in ()]; P.solid(0, 0, -.45, 2 * X, l, .5); [b.tube([(2.2, -l / 2, z), (2.2, l / 2, z)], .025, FERRO2, 4, caps=False) for z in (.55, 1.05)] if L < 2 else None
    for s in (-1, 1): b.tube([(s * 1.75, -l / 2, zb - .3), (s * 1.95, -l / 2, -16.)], [.95, 1.1], CIM, 14 if L == 0 else 8 if L == 1 else 5); P.solid(s * 1.85, -l / 2, -16., 1.9, 1.9, 15.2)
    b.box((0, -l / 2, zb - .75), (6., 2.2, .9), CIM, .06, 1); P.solid(0, -l / 2, zb - 1.2, 6., 2.2, .9); b.box((0, -l / 2, -5.4), (3.6, .8, .7), CIM) if L < 2 else None; P.x['air'] = 1; return P


def pilar_f(L):
    """The last pier of the bridge."""
    P = Prefab(6.4, 2.4, .2, seed=2); b = P.b; zb = -.55; [b.tube([(s * 1.75, 0, zb - .3), (s * 1.95, 0, -16.)], [.95, 1.1], CIM, 14 if L == 0 else 7) for s in (-1, 1)]; b.box((0, 0, zb - .75), (6., 2.2, .9), CIM, .06, 1); P.solid(0, 0, zb - 1.2, 6., 2.2, .9); [P.solid(s * 1.85, 0, -16., 1.9, 1.9, 15.2) for s in (-1, 1)]; P.x['air'] = 1; return P


def diesel_p(L):
    """Diesel engine of the marsh line, green and cream with a yellow nose, front towards -y."""
    P = Prefab(2.8, 13.2, 4.1, tol=.003); b = P.b; G1 = Mat('1f5a43', .4, .2); G2 = Mat('efe3bd', .5); G3 = Mat('e0b030', .5); K = Mat('26282b', .6, .4); n = 8 if L == 0 else 4; z0 = 1.18
    b.box((0, 0, 1.0), (2.7, 12.6, .34), K, .03, 1); b.box((0, 0, 1.2), (2.74, 12.64, .07), G3); [b.box((s * 1.37, 0, .92), (.03, 12.2, .2), G2) for s in (-1, 1)]
    for e in (-1, 1): # noses with their stripes, couplers, steps
        b.box((0, e * 6.38, .82), (2.6, .14, .8), G3, .02, 1); b.box((0, e * 6.62, .86), (.24, .46, .26), IRON); [b.revolve([(0, 0), (.16, 0), (.17, .05), (0, .07)], IRON, 10, 'y', (s * .86, e * 6.5 - (.07 if e < 0 else 0), .95)) for s in (-1, 1)] if L < 2 else None
        if L < 2:
            for i in range(5): x = -1.3 + .52 * i; b.add([(x, e * 6.455, .44), (x + .24, e * 6.455, .44), (x + .54, e * 6.455, 1.2), (x + .30, e * 6.455, 1.2)], [(0, 1, 2, 3), (3, 2, 1, 0)], PRETO)
            [b.box((s * 1.16, e * 6.1, .3 + .28 * k), (.34, .5, .04), K) for s in (-1, 1) for k in (0, 1, 2)]; [b.tube([(s * 1.3, e * 6.3, 1.2), (s * 1.3, e * 6.3, 2.2)], .02, G3, 5) for s in (-1, 1)]
    # short hood, cab, long hood
    b.box((0, -5.2, z0 + .75), (1.7, 1.9, 1.5), G1, .10, 2 if L == 0 else 1); b.box((0, -5.2, z0 + .82), (1.74, 1.94, .28), G2, .10, 1) if L < 2 else None; yc, cw, cd, ch = -3.3, 2.62, 2.1, 2.35
    W = faces(b, cw, cd, 0, yc, z0)
    for k, Q in enumerate(W): ho = [(.18, 1.25, Q.L / 2 - .08, 2.05, .0), (Q.L / 2 + .08, 1.25, Q.L - .18, 2.05, 0)]; Q.wall(0, 0, Q.L, ch, ho, G1, L, .05); [(Q.box(h[0], h[1], h[2], h[3], -.05, -.035, Mat('3b5964', .05, 0, 'glass')), L < 2 and [Q.box(*q, -.05, .012, G2) for q in ((h[0], h[1], h[0] + .05, h[3]), (h[2] - .05, h[1], h[2], h[3]), (h[0], h[1], h[2], h[1] + .05), (h[0], h[3] - .05, h[2], h[3]))]) for h in ho]; Q.box(0, .62, Q.L, .92, 0, .012, G2)
    A = np.array([[(x, yc + e, z0 + ch + .22 * (1 - (x / 1.45) ** 2)) for x in np.linspace(-1.42, 1.42, 9 if L == 0 else 5)] for e in (-1.2, 1.2)]); b.grid(A, G1); b.grid(A - (0, 0, .05), G1, flip=True); lh = 8.2; yh = 2.05; b.box((0, yh, z0 + .98), (1.72, lh, 1.96), G1, .09, 2 if L == 0 else 1); b.box((0, yh, z0 + .84), (1.755, lh + .03, .30), G2, .08, 1) if L < 2 else None
    if L < 2:
        for s in (-1, 1): Q = Face(b, (s * .862, yh - s * lh / 2, z0), (0, s, 0), L); [Q.box(.3 + i * .98, .16, 1.18 + i * .98, .62, 0, .015, G1) for i in range(8)]; [Q.box(.3 + i * .98, 1.08, 1.18 + i * .98, 1.72, 0, .015, G1) for i in range(8)]; [[Q.box(.36 + i * .98, 1.14 + k * .11, 1.12 + i * .98, 1.20 + k * .11, .015, .03, K, ('left', 'right')) for k in range(5)] for i in (0, 1, 6, 7)] if L == 0 else None; P.sign(Q, lh * .32, .70, lh * .68, .98, .03, 'trem')
        for s in (-1, 1): [b.tube([(s * 1.3, y, z0 + .02), (s * 1.3, y, z0 + 1.02)], .018, G3, 5) for y in np.linspace(-2., 6., 7)]; b.tube([(s * 1.3, -2., z0 + 1.02), (s * 1.3, 6.1, z0 + 1.02)], .022, G3, 5)
        for y in (.4, 3.2): b.revolve([(0, 0), (.44, 0), (.46, .06), (.40, .12), (0, .12)], K, 16 if L == 0 else 8, 'z', (0, y, z0 + 1.95))
        b.box((0, 1.8, z0 + 2.05), (.5, .5, .24), K, .02, 1); b.tube([(.35, -2.0, z0 + 2.0), (.35, -2.45, z0 + 2.02)], [.03, .07], BRASS, 7); b.tube([(.52, -2.0, z0 + 2.0), (.52, -2.35, z0 + 2.02)], [.03, .06], BRASS, 7)
        for e, y in ((-1, -6.16), (1, 6.16)): [b.revolve([(0, -.02), (.12, -.02), (.14, .03), (.14, .07)], LAMP, 12, 'y', (x, y if e < 0 else y - .05, z0 + 1.62)) for x in (-.18, .18)]
    for e in (-1, 1): # bogies
        b.box((0, e * 3.9, .55), (2.0, 2.6, .28), K, .04, 1); [b.box((s * 1.04, e * 3.9, .52), (.14, 3., .34), K, .03, 1) for s in (-1, 1)]; [b.revolve([(0, -.06), (.44, -.06), (.44, .04), (.48, .06), (.48, .08), (0, .08)], IRON, 18 if L == 0 else 9, 'x', (s * .60, e * 3.9 + y, .48), flip=False) for s in (-1, 1) for y in (-.95, .95)]
    b.box((0, 0, .62), (2.3, 3.0, .62), K, .10, 1); P.solid(0, 0, .4, 2.7, 12.6, .9); P.solid(0, -5.2, 1.2, 1.7, 1.9, 1.5); P.solid(0, yc, 1.2, cw, cd, 2.6); P.solid(0, yh, 1.2, 1.72, lh, 1.96); P.light((0, -7.4, 2.8), 'fff0c8', 12); return P


def vagao_p(L): o = Oa.OXB; Oa.OXB = Mat('1f5a43', .6); P = Oa.vagao(L); Oa.OXB = o; return P


# ------------------------------------------------------------------ boats
def casco_b(b, hl, w0, e0, sobe, fundo, C, L, n=None):
    """Hull of a river boat, bow towards -y. C: colours from the edge down to the keel. Returns the lines of both edges."""
    n = n or (19 if L == 0 else 11 if L == 1 else 6); H = []
    for t_ in np.linspace(-1, 1, n): f = max(0, -t_); w = w0 * (1 - f ** 2.7 * .93) * (1 - .08 * max(0, t_) ** 4); e = e0 + sobe * f ** 2.3; q = fundo + (e0 - fundo) * .85 * f ** 5; y = t_ * hl; H.append([(s_ * w * a_, y - .7 * f ** 6 * h_, q + (e - q) * h_) for s_, a_, h_ in ((-1, 1., 1.), (-1, .985, .74), (-1, .95, .42), (-1, .72, .06), (0, 0, 0), (1, .72, .06), (1, .95, .42), (1, .985, .74), (1, 1., 1.))])
    H = np.array(H); b.grid(H, None, matfn=lambda i, j: C[min(j, 7 - j, len(C) - 1)]); b.add([tuple(p_) for p_ in H[-1]], [tuple(range(9)), tuple(range(9))[::-1]], C[0]); [b.tube([tuple(p_ + (0, 0, .03)) for p_ in H[:, q]], .07, C[1], 6 if L == 0 else 3, caps=False) for q in (0, 8)]; return H


def mesa_p(b, P, x, y, z, L, posta=True, m=None):
    """Table with four chairs, laid for lunch."""
    b.box((x, y, z + .74), (1.1, 1.1, .05), m or MAD2, .01, 1); b.tube([(x, y, z), (x, y, z + .74)], .05, MAD, 6 if L == 0 else 4); P.solid(x, y, z, 1.05, 1.05, .78)
    if L == 0:
        for i in range(4): a = i * math.pi / 2; cadeira(b, x + .82 * math.sin(a), y - .82 * math.cos(a), z, a + math.pi)
        if posta: [b.revolve([(0, .0), (.11, .0), (.14, .02)], WHITE, 12, 'z', (x + .33 * math.sin(a), y - .33 * math.cos(a), z + .767)) for a in np.arange(4) * math.pi / 2]; Fe.bottle(b, x + .05, y + .04, z + .767, Mat('3f7a3a', .15), 1, .26, .034)


def barco_h(L):
    """Hotel boat of the river: dining deck in the bow, cabins behind, a terrace with deck chairs above. One can walk aboard and have lunch."""
    P = Prefab(8., 28., 9.4, seed=2); b, rg = P.b, P.rg; B = Mat('f2f0ea', .5); A1 = Mat('2f6b57', .5); A2 = Mat('9a4a2a', .6); hl, w0, zd, z2, z3 = 13., 3.6, .86, 3.5, 6.05; H = casco_b(b, hl, w0, .95, 1.1, -.7, (B, A1, A2, A2), L); b.grid(np.array([[g[0] + (.05, 0, -.10), g[8] - (.05, 0, .10)] for g in H]), WOODL, flip=True)
    [P.solid(0, y, -.6, 2 * w, 2.6, .6 + zd) for y, w in ((-11.2, 1.9), (-8.6, 2.9), (-6, 3.4), (-3.4, 3.55), (-.8, 3.6), (1.8, 3.6), (4.4, 3.6), (7., 3.6), (9.6, 3.5), (11.7, 3.4))]; ey0, ey1 = -5.6, -1.2; X2 = 3.5
    for x0, ya, x1, yb in ((-X2, -9.6, X2, ey0), (-X2, ey0, 1.7, ey1), (3.1, ey0, X2, ey1), (-X2, ey1, X2, 12.2)): b.box(((x0 + x1) / 2, (ya + yb) / 2, z2 - .06), (x1 - x0, yb - ya, .12), WOODL); P.solid((x0 + x1) / 2, (ya + yb) / 2, z2 - .12, x1 - x0, yb - ya, .12)
    [b.box((s_ * X2, 1.3, z2 - .06), (.1, 21.8, .34), A1) for s_ in (-1, 1)]; [b.box((0, y, z2 - .06), (2 * X2, .1, .34), A1) for y in (-9.6, 12.2)]
    # cabins on both decks, doors to the side decks
    for z, y0, y1, w in ((zd, .8, 11.4, 5.2), (z2, 1.6, 11.0, 5.0)):
        h_ = (z2 if z == zd else z3) - z - .14; Fs = faces(b, w, y1 - y0, 0, (y0 + y1) / 2, z); P.solid(0, (y0 + y1) / 2, z, w, y1 - y0, h_)
        for k, F in enumerate(Fs):
            if k % 2: m_ = 4; u = F.L / m_; ho = [(u * i + .25, .02, u * i + 1.05, 2.05, 0) for i in range(m_)] + [(u * i + 1.35, .95, u * i + 2.25, 1.8, 0) for i in range(m_)]
            else: ho = [(w / 2 - 1.7, .95, w / 2 - .5, 1.85, 0), (w / 2 + .5, .95, w / 2 + 1.7, 1.85, 0)] if k == 0 else [(w / 2 - .5, .02, w / 2 + .5, 2.05, 0)]
            F.wall(0, 0, F.L, h_, ho, B, L, .05); [F.door(*q[:4], A1, L, .04, 2, 0, 1) if q[1] < .5 else F.glaze(*q[:4], rg, L, .04, 2, 1, A1, .05, 0) for q in ho]; F.box(0, .0, F.L, .16, 0, .03, A1) if L < 2 else None
    # posts and rails; the gangway is amidships
    py = np.linspace(-9.2, 11.8, 8)
    for s_ in (-1, 1):
        for y in py: b.tube([(s_ * 3.4, y, zd), (s_ * 3.4, y, z3)], .05, B, 6 if L == 0 else 4, caps=False)
        for z, q0, q1 in ((zd, -9.4, -1.6), (zd, 1.6, 12.), (z2, -9.6, 12.2)):
            [b.tube([(s_ * 3.46, q0, z + e), (s_ * 3.46, q1, z + e)], .026 if e > .9 else .016, B, 5 if L == 0 else 3, caps=False) for e in (.36, .68, 1.)] if L < 2 else None; P.solid(s_ * 3.46, (q0 + q1) / 2, z, .1, q1 - q0, 1.05); [b.tube([(s_ * 3.46, q0 + (q1 - q0) * i / 9, z), (s_ * 3.46, q0 + (q1 - q0) * i / 9, z + 1.)], .016, B, 4, caps=False) for i in range(10)] if L == 0 else None
    for y in (-9.6, 12.2): [b.tube([(-3.46, y, z2 + e), (3.46, y, z2 + e)], .02, B, 5, caps=False) for e in (.36, .68, 1.)] if L < 2 else None; P.solid(0, y, z2, 6.9, .1, 1.05)
    P.solid(0, -10.6, zd, 4.6, .1, 1.); [b.tube([tuple(H[i][q] + (0, 0, .75)) for i in range(0, 5 if L == 0 else 3)], .025, B, 5, caps=False) for q in (0, 8)] if L < 2 else None
    n_ = 14; stairs(b, (2.4, ey1 - .1, zd), (2.4, ey0 + .1, z2), 1.2, WOOD, n_, False) if L < 2 else None; [P.solid(2.4, ey1 - .1 - (ey1 - ey0 - .2) * (i + .5) / n_, zd + (z2 - zd) * (i + 1) / n_ - .2, 1.2, (ey1 - ey0 - .2) / n_, .2) for i in range(n_)]; P.solid(1.66, (ey0 + ey1) / 2, z2, .08, ey1 - ey0, 1.); P.solid(2.4, ey1 + .04, z2, 1.4, .08, 1.)
    if L < 2: [b.tube([(1.66, ey0, z2 + e), (1.66, ey1, z2 + e), (3.1, ey1, z2 + e)], .024, B, 5) for e in (.5, 1.)]; [b.tube([(q, ey1 - .1, zd + .95), (q, ey0 + .1, z2 + .95)], .024, B, 4) for q in (1.78, 3.02)]
    for x, y in ((-2.1, -7.6), (-.2, -8.), (-2.1, -5.), (-.1, -5.4), (-2.1, -2.4), (-.1, -2.8)): mesa_p(b, P, x, y, zd, L)
    if L < 2:
        b.box((-1.2, .45, zd + .5), (2.6, .55, 1.), MAD2, .02, 1); b.box((-1.2, .42, zd + 1.03), (2.8, .7, .06), MAD); P.solid(-1.2, .45, zd, 2.7, .6, 1.06); [Fe.pot(b, -2.1 + .62 * i, .42, zd + 1.06, .22, .2, METAL, L, food=(c, .8)) for i, c in enumerate(('d9892c', '8a4a22', 'f0ead8', 'c8452f'))]
        for i in range(4): # deck chairs in the shade
            x, y = (-2.3, -.4)[i % 2], (-8.2, -6.6)[i // 2]; b.add([(x - .3, y - .9, z2 + .32), (x + .3, y - .9, z2 + .32), (x + .3, y + .3, z2 + .36), (x - .3, y + .3, z2 + .36), (x + .3, y + .85, z2 + .85), (x - .3, y + .85, z2 + .85)], [(0, 1, 2, 3), (3, 2, 4, 5), (3, 2, 1, 0), (5, 4, 2, 3)], Mat(('2f6b57', 'e0b030')[i % 2], .85)); [b.tube([(x + e, y + q, z2), (x + e, y + q, z2 + .34)], .02, MAD, 4) for e in (-.28, .28) for q in (-.8, .3)]; P.solid(x, y, z2, .6, 1.7, .5)
    b.box((0, 1.3, z3 + .05), (7.2, 22.4, .1), B); b.box((0, 1.3, z3 + .02), (7.3, 22.5, .16), A1) if L < 2 else None; P.solid(0, 1.3, z3 - .03, 7.2, 22.4, .16); W = faces(b, 3., 2.6, 0, -6.4, z3 + .1); [Q.wall(0, 0, Q.L, 2.1, [(.25, .95, Q.L - .25, 1.8, 0)], B, L, .04) for Q in W]; [Q.glaze(.25, .95, Q.L - .25, 1.8, rg, L, .03, 3, 1, A1, .05, 0) for Q in W]; b.box((0, -6.4, z3 + 2.26), (3.6, 3.2, .1), A1, .02, 1); b.tube([(0, -5.4, z3 + 2.3), (0, -5.4, z3 + 4.2)], [.06, .03], B, 5); b.sphere((0, -5.4, z3 + 4.25), .09, LAMP, 4, 6); P.solid(0, -6.4, z3, 3.2, 2.8, 2.3)
    for s_ in (-1, 1): Q = Face(b, (s_ * 3.56, 1.3 - s_ * 3., z2 + .1), (0, s_, 0), L); Q.box(0, 0, 6., .8, 0, .05, A1); P.sign(Q, .15, .07, 5.85, .73, .07, 'nome')
    [P.light(q, 'ffe6b8', 9) for q in ((0, -6., z2 - .4), (0, -2., z2 - .4), (0, -6., z3 - .4))]; P.x['air'] = 1; return P


def chalana(L):
    """The slow boat of the songs: flat, long, a roof on posts, a bench along each side and an engine that everybody hears coming."""
    P = Prefab(3., 11., 3., seed=3); b, rg = P.b, P.rg; B = Mat('f2f0ea', .55); A1 = Mat('2f63a8', .5); A2 = Mat('c8322b', .55); H = casco_b(b, 5., 1.22, .62, .75, -.42, (B, A1, A2, B), L); b.grid(np.array([[g[0] + (.05, 0, -.28), g[8] - (.05, 0, .28)] for g in H]), WOODL, flip=True); zd = .34; [P.solid(0, y, -.4, 2 * w, 1.7, .4 + zd) for y, w in ((-3.6, .7), (-1.9, 1.1), (-.2, 1.2), (1.5, 1.2), (3.2, 1.2), (4.3, 1.1))]; [P.solid(s_ * 1.2, .8, zd, .1, 7.6, .35) for s_ in (-1, 1)]
    for s_ in (-1, 1):
        [b.tube([(s_ * 1.12, y, .5), (s_ * 1.12, y, 2.35)], .035, B, 5 if L == 0 else 3) for y in (-2.6, -.4, 1.8, 4.)]; b.box((s_ * .88, .9, zd + .42), (.42, 5.6, .05), A1, .01, 1); [b.box((s_ * .88, y, zd + .2), (.36, .06, .4), WOOD) for y in (-1.6, .9, 3.4)] if L < 2 else None; b.tube([(s_ * 1.16, -2.6, 1.15), (s_ * 1.16, 4., 1.15)], .022, B, 4, caps=False)
    A = np.array([[(x, y, 2.36 + .20 * (1 - (x / 1.4) ** 2)) for x in np.linspace(-1.4, 1.4, 9 if L == 0 else 4)] for y in (-3., 4.5)]); b.grid(A, B); b.grid(A - (0, 0, .05), A1, flip=True); [b.tube([(s_ * 1.4, -3., 2.36), (s_ * 1.4, 4.5, 2.36)], .035, A1, 5) for s_ in (-1, 1)]; b.box((0, 3.5, zd + .3), (.7, 1.1, .6), A2, .06, 1); P.solid(0, 3.5, zd, .7, 1.1, .6); b.tube([(.2, 3.8, zd + .6), (.2, 3.8, 2.9)], .04, IRON, 5)
    if L < 2: [b.revolve([(.24, -.05), (.34, -.04), (.34, .04), (.24, .05), (.24, -.05)], Mat('e8642c', .6), 14 if L == 0 else 7, 'x', (s_ * 1.2, 2.9, 1.55)) for s_ in (-1, 1)]; b.tube([(0, -4.2, .95), (0, -4.2, 1.5)], .05, WOOD, 6); [b.box((-.2 + .3 * i, -2.9 + .3 * (i % 2), zd + .2), (.42, .34, .36), Mat(('b98a4a', '7d8f5a', 'c9b48c')[i], .85), .02, 1) for i in range(3)]
    for s_ in (-1, 1): Q = Face(b, (s_ * 1.245, .9 - s_ * 1.2, .30), (0, s_, 0), L); P.sign(Q, 0, 0, 2.4, .30, .02, 'nome')
    P.light((0, .8, 2.1), 'fff0d0', 6); P.x['air'] = 1; return P


def guincho(L):
    """Hand crane of the old quay, rusty but proud, with a crate on its hook."""
    P = Prefab(3., 7., 7., seed=4); b = P.b; b.box((0, 0, .3), (2.4, 2.4, .6), STONE, .05, 1); P.solid(0, 0, 0, 2.4, 2.4, .6); [b.tube([(sx * .7, sy * .7, .6), (sx * .18, sy * .18, 4.2)], .075, FERRO, 5) for sx in (-1, 1) for sy in (-1, 1)]; [b.box((0, 0, z), (1.3 * (1 - (z - .6) / 4.6), 1.3 * (1 - (z - .6) / 4.6), .08), FERRO2) for z in (1.4, 2.4, 3.4)]; b.tube([(0, 0, .6), (0, 0, 5.2)], .13, FERRO2, 8 if L == 0 else 5); P.solid(0, 0, .6, 1.3, 1.3, 4.)
    for s_ in (-1, 1): b.tube([(s_ * .16, .9, 2.2), (s_ * .16, -4.6, 6.2)], .07, FERRO, 5); b.tube([(s_ * .16, .3, 5.1), (s_ * .16, -4.5, 6.2)], .03, FERRO2, 4)
    if L < 2: [b.tube([(-.16, .9 - 5.5 * t_, 2.2 + 4. * t_), (.16, .9 - 5.5 * t_, 2.2 + 4. * t_)], .03, FERRO2, 4) for t_ in np.linspace(0, 1, 9)]; b.revolve([(.0, -.05), (.34, -.05), (.30, 0), (.34, .05), (0, .05)], FERRO2, 14 if L == 0 else 7, 'x', (0, -4.6, 6.1)); b.revolve([(.40, -.03), (.46, -.03), (.46, .03), (.40, .03), (.40, -.03)], IRON, 16 if L == 0 else 8, 'x', (.42, .5, 1.7)); [b.tube([(.42, .5, 1.7), (.42, .5 + .43 * math.cos(a), 1.7 + .43 * math.sin(a))], .018, IRON, 4) for a in np.arange(5) * TAU / 5]
    b.tube([(0, -4.9, 6.0), (0, -4.9, 2.6)], .018, IRON, 4); b.box((0, -4.9, 1.9), (1., 1., .9), PAUC, .02, 1); [b.box((s_ * .4, -4.9, 1.9), (.1, 1.04, .94), PAU) for s_ in (-1, 1)] if L < 2 else None; [b.tube([(sx * .45, -4.9 + sy * .45, 2.35), (0, -4.9, 2.7)], .012, IRON, 3) for sx in (-1, 1) for sy in (-1, 1)] if L < 2 else None; return P


# ------------------------------------------------------------------ the lodge and its tower
def pousada_p(L):
    """Lodge on stilts at the edge of a bay: a great roof of palm leaves over a floor of boards, bar at the back, tables and hammocks. Open on all sides. Floor 1.9 above the ground."""
    W, D, z = 25., 17., 1.9; P = Prefab(W, D + 5, 9.4, seed=6); b, rg = P.b, P.rg; m = 26 if L == 0 else 11; colmo(b, anel_ret(18.5, 11.5, z + 2.9, z + 7.4, m // 2, 1.1), 12, m, L, rg, True, .24); nb = 40 if L == 0 else 8; [b.box((-W / 2 + W * (i + .5) / nb, 0, z - .05), (W / nb - .02, D, .1), (PAUC, Mat('97805f', .9))[i % 2]) for i in range(nb)] if L < 2 else b.box((0, 0, z - .05), (W, D, .1), PAUC); P.solid(0, 0, z - .2, W, D, .2); [b.box((0, y, z - .2), (W, .16, .22), PAU) for y in np.linspace(-D / 2 + .3, D / 2 - .3, 5)]
    for x in np.linspace(-W / 2 + .5, W / 2 - .5, 7):
        for y in (-D / 2 + .5, -D / 4, 0, D / 4, D / 2 - .5): b.tube([(x, y, -2.2), (x, y, z - .1)], .13, TORA, 7 if L == 0 else 4); P.solid(x, y, -2., .3, .3, 2. + z - .2) if abs(y) > 6 or abs(x) > 10 else None
    K = [(x, y) for x in (-8.8, -3., 3., 8.8) for y in (-5.3, 5.3)] + [(-8.8, 0), (8.8, 0)]
    for x, y in K: b.tube([(x, y, z), (x, y, z + 3.7)], .17, TORA, 8 if L == 0 else 4); P.solid(x, y, z, .4, .4, 3.5)
    if L < 2:
        [b.tube([(x, -5.4, z + 3.6), (x, 5.4, z + 3.6)], .11, TORA, 5) for x in (-8.8, -3., 3., 8.8)]; [b.tube([(-9., y, z + 3.68), (9., y, z + 3.68)], .11, TORA, 5) for y in (-5.3, 5.3)]; [b.tube([(x, 0, z + 3.6), (x, 0, z + 6.9)], .1, TORA, 5) for x in (-3., 3.)]
    # rails round the deck, open at the stair in front and where the boardwalk leaves, at the back on the left
    for a, c, y in ((-W / 2, -1.6, -D / 2 + .1), (1.6, W / 2, -D / 2 + .1), (-W / 2, 7.4, D / 2 - .1), (10.6, W / 2, D / 2 - .1)):
        [b.tube([(a, y, z + e), (c, y, z + e)], .045, TORA, 5 if L == 0 else 3) for e in (.55, 1.05)]; k = max(1, int((c - a) / 2.1)); [b.tube([(a + (c - a) * i / k, y, z), (a + (c - a) * i / k, y, z + 1.08)], .055, TORA, 5 if L == 0 else 3) for i in range(k + 1)] if L < 2 else None; P.solid((a + c) / 2, y, z, c - a, .12, 1.05)
    for s_ in (-1, 1): [b.tube([(s_ * (W / 2 - .1), -D / 2, z + e), (s_ * (W / 2 - .1), D / 2, z + e)], .045, TORA, 5 if L == 0 else 3) for e in (.55, 1.05)]; [b.tube([(s_ * (W / 2 - .1), y, z), (s_ * (W / 2 - .1), y, z + 1.08)], .055, TORA, 5 if L == 0 else 3) for y in np.linspace(-D / 2, D / 2, 9)] if L < 2 else None; P.solid(s_ * (W / 2 - .1), 0, z, .12, D, 1.05)
    n_ = 11; stairs(b, (0, -D / 2 - 3.4, 0), (0, -D / 2, z), 3., PAU, n_, False); [P.solid(0, -D / 2 - 3.4 + 3.4 * (i + .5) / n_, z * (i + 1) / n_ - .4, 3., 3.4 / n_ + .01, .4) for i in range(n_)]; [b.tube([(s_ * 1.5, -D / 2 - 3.4, .95), (s_ * 1.5, -D / 2, z + 1.05)], .05, TORA, 5) for s_ in (-1, 1)] if L < 2 else None
    # bar, shelves, tables, hammocks
    b.box((0, 3.2, z + .53), (6.4, .7, 1.06), MAD2, .03, 1); b.box((0, 3.15, z + 1.09), (6.8, .95, .08), PAUC, .02, 1); P.solid(0, 3.2, z, 6.6, .8, 1.12); b.box((0, 5.1, z + 1.3), (6.4, .34, 2.6), MAD, .02, 1); P.solid(0, 5.1, z, 6.4, .4, 2.6); F = Face(b, (-4., -5.5, z + 2.75), (1, 0, 0), L); F.box(0, 0, 8., 1., -.08, .08, MAD, costas=True); P.sign(F, .2, .1, 7.8, .9, .1, 'nome')
    if L < 2:
        cor = ('8a2f2a', 'c98a1e', '3f7a3a', 'e9e2d2', '5f3a7a', '2f6fae'); [Fe.bottle(b, -2.9 + .24 * i, 4.86, z + .75 + .52 * k, Mat(cor[(i * 5 + k * 2) % 6], .15), 1, .28, .04) for k in range(4) for i in range(25 if L == 0 else 8)]; [b.box((0, 4.9, z + .73 + .52 * k), (6.3, .3, .03), PAUC) for k in range(4)]
        for i in range(5): x = -2.6 + 1.3 * i; b.revolve([(0, .72), (.19, .72), (.19, .76), (0, .76)], COURO, 12 if L == 0 else 6, 'z', (x, 2.2, z)); [b.tube([(x + .15 * math.cos(a), 2.2 + .15 * math.sin(a), z), (x + .08 * math.cos(a), 2.2 + .08 * math.sin(a), z + .72)], .018, MAD, 4) for a in np.arange(4) * TAU / 4 + .5]; P.solid(x, 2.2, z, .36, .36, .76)
        C = [Mat(q, .92) for q in ('d9433a', '2f7fc4', 'f0b429', '3f9b57', 'e8e2d0')]
        for i, (x0, y0, x1, y1) in enumerate(((-8.8, -5.3, -8.8, 0), (-8.8, 0, -8.8, 5.3), (8.8, -5.3, 8.8, 0), (8.8, 0, 8.8, 5.3))): rede_c(b, (x0, y0 + .2, z + 2.2), (x1, y1 - .2, z + 2.2), C[i], C[(i + 4) % 5], L, 1.15, .5)
    for x, y in ((-5.6, -3.2), (-2.2, -3.4), (2.2, -3.4), (5.6, -3.2), (-5.8, .6), (5.8, .6)): mesa_p(b, P, x, y, z, L)
    P.olho((0, 0, z + 1.8), (-6, 3, z + 1.8), (6, 3, z + 1.8)); [P.light((x, -1.5, z + 3.), 'ffcf8a', 12) for x in (-5.5, 0, 5.5)]; P.light((0, 4., z + 2.6), 'ffd9a0', 8); P.x['entra'] = 1; return P


def chale_p(L, seed=1):
    """Cabin of the lodge: boards, a thatched roof, a porch with a hammock, on stilts."""
    P = Prefab(7.4, 9., 7.4, seed=seed); b, rg = P.b, P.rg; z = 1.9; C = (Mat('a9784b', .85), Mat('8f6a43', .85), Mat('b58a5a', .85))[seed % 3]; m = 14 if L == 0 else 7; b.box((0, 0, z - .06), (6.6, 8.4, .12), PAUC); P.solid(0, 0, z - .2, 6.6, 8.4, .2); [b.tube([(x, y, -2.), (x, y, z)], .12, TORA, 6 if L == 0 else 4) for x in (-2.9, 0, 2.9) for y in (-3.8, 0, 3.8)]; [P.solid(x, y, -2., .3, .3, 2. + z) for x in (-2.9, 2.9) for y in (-3.8, 3.8)]; Fs = faces(b, 5.8, 5.4, 0, 1.2, z)
    for k, F in enumerate(Fs): ho = [(.6, .02, 1.5, 2.1, 0), (2.4, .9, 4.4, 2., 0)] if k == 0 else [(F.L / 2 - .7, .95, F.L / 2 + .7, 1.95, 0)]; F.wall(0, 0, F.L, 2.7, ho, C, L, .06); [F.door(*q[:4], MAD2, L, .05, 2, 0, 1) if q[1] < .5 else F.glaze(*q[:4], rg, L, .05, 2, 1, MAD2, .06, 0) for q in ho]; [F.box(0, e, F.L, e + .025, 0, .015, MAD2, ('left', 'right')) for e in np.arange(.3, 2.7, .3)] if L == 0 else None; [F.box(x, 0, x + .14, 2.7, 0, .05, MAD) for x in (0, F.L - .14)]
    P.solid(0, 1.2, z, 5.8, 5.4, 3.2); colmo(b, anel_ret(5.8, 7.8, z + 2.55, z + 5.3, m // 2, .7), 7, m, L, rg, True, .2); [b.tube([(x, -3.7, z), (x, -3.7, z + 2.9)], .1, TORA, 6 if L == 0 else 4) for x in (-2.8, 2.8)]
    if L < 2: Q = Face(b, (-3.2, -4.1, z), (1, 0, 0), L); [[b.tube([Q.p(a, e), Q.p(c, e)], .04, TORA, 4) for e in (.5, 1.)] for a, c in ((0, 2.2), (4.2, 6.4))]; rede_c(b, (-2.8, -3.6, z + 2.1), (.2, -1.7, z + 2.1), Mat(('d9433a', '2f7fc4', 'f0b429')[seed % 3], .9), Mat('f0ead8', .9), L, 1., .45)
    n_ = 11; stairs(b, (0, -7.4, 0), (0, -4.2, z), 1.8, PAU, n_, False); [P.solid(0, -7.4 + 3.2 * (i + .5) / n_, z * (i + 1) / n_ - .35, 1.8, 3.2 / n_ + .01, .35) for i in range(n_)]; P.light((0, -3.4, z + 2.3), 'ffd59a', 7); return P


def torre_p(L):
    """Lookout of the bird watchers: logs, four flights round the inside, a floor of boards under a straw roof at fourteen metres. Every step can be climbed."""
    P = Prefab(8.4, 8.4, 19., seed=7); b, rg = P.b, P.rg; h, V, w = 3.3, 3.45, 1.3; Z = 4 * V; q = [7, 4, 3][L]
    for x in (-h, h):
        for y in (-h, h): b.tube([(x * 1.12, y * 1.12, -6.), (x * 1.12, y * 1.12, 0.), (x, y, Z + 2.6)], [.21, .21, .15], TORA, q + 1); P.solid(x * 1.05, y * 1.05, 0, .42, .42, Z)
    for x in (-1.9, 1.9):
        for y in (-1.9, 1.9): b.tube([(x, y, -.5), (x, y, Z)], .13, TORA, q); P.solid(x, y, 0, .28, .28, Z)
    R4 = [np.array(((math.cos(a), -math.sin(a)), (math.sin(a), math.cos(a)))) for a in np.arange(4) * math.pi / 2]; T_ = lambda k, x, y: tuple(R4[k] @ np.array((x, y))); run_ = 2 * h - 2 * w; ns = 19
    for k in range(4): # flight along each side, landing in the next corner
        z0, z1 = V * k, V * (k + 1); yc = -h + w / 2
        for i in range(ns):
            x = -h + w + run_ * (i + .5) / ns; z = z0 + V * (i + 1) / ns; c = T_(k, x, yc); s_ = (run_ / ns + .06, w) if k % 2 == 0 else (w, run_ / ns + .06); b.box((*c, z - .03), (*s_, .06), PAUC) if L < 2 or i % 3 == 1 else None; P.solid(*c, z - .3, *s_, .3)
        for o in (-h + .06, -h + w - .06): b.tube([(*T_(k, -h + w, o), z0 - .05), (*T_(k, h - w, o), z1 - .08)], .06, TORA, q); (b.tube([(*T_(k, -h + w, o), z0 + 1.), (*T_(k, h - w, o), z1 + 1.)], .04, TORA, q), [b.tube([(*T_(k, -h + w + run_ * t_, o), z0 + V * t_), (*T_(k, -h + w + run_ * t_, o), z0 + V * t_ + 1.)], .03, TORA, 4) for t_ in np.linspace(.12, .88, 4)]) if L < 2 else None
        if k < 3: c = T_(k, h - w / 2, yc); b.box((*c, z1 - .05), (w + .1, w + .1, .1), PAUC); P.solid(*c, z1 - .2, w + .1, w + .1, .2); A = [T_(k, h - .05, -h + .02), T_(k, h - .05, -h + w), T_(k, h - w, -h + .05), T_(k, h, -h + .05)]; [b.tube([(*A[0], z1 + e), (*A[1], z1 + e)], .04, TORA, 4) for e in (.55, 1.)] if L < 2 else None; [b.tube([(*A[2], z1 + e), (*A[3], z1 + e)], .04, TORA, 4) for e in (.55, 1.)] if L < 2 else None; g = [(*T_(k, h - .05, -h + w / 2),) + ((.1, w) if k % 2 == 0 else (w, .1)), (*T_(k, h - w / 2, -h + .05),) + ((w, .1) if k % 2 == 0 else (.1, w))]; [P.solid(x, y, z1, a, c_, 1.) for x, y, a, c_ in g]
    if L < 2: # braces
        for k in range(4):
            for j in range(4): z = V * j + .4; b.tube([(*T_(k, -h, -h), z), (*T_(k, h, -h), z + V - .6)], .055, TORA, 4, caps=False)
    # top floor: everything but the strip where the last flight comes up
    o = -h - .55; e = h + .55; [(b.box(((a + c) / 2, (d_ + f_) / 2, Z - .06), (c - a, f_ - d_, .12), PAUC), P.solid((a + c) / 2, (d_ + f_) / 2, Z - .2, c - a, f_ - d_, .2)) for a, d_, c, f_ in ((-h + w, o, e, e), (o, h - w, -h + w, e), (o, o, -h + w, -h + w))]
    G = [((o, o), (e, o)), ((e, o), (e, e)), ((e, e), (o, e)), ((o, e), (o, h - w)), ((o, h - w - 0.), (o, h - w)), ((o, -h + w), (o, o)), ((-h + w, -h + w), (-h + w, h - w)), ((o, -h + w), (-h + w, -h + w))]
    for (x0, y0), (x1, y1) in G:
        l = math.hypot(x1 - x0, y1 - y0)
        if l < .1: continue
        [b.tube([(x0, y0, Z + z), (x1, y1, Z + z)], .045, TORA, q - 1 if L == 0 else 3) for z in (.4, .75, 1.08)] if L < 2 else b.tube([(x0, y0, Z + 1.08), (x1, y1, Z + 1.08)], .05, TORA, 3); k = max(1, int(l / 1.6)); [b.tube([(x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k, Z), (x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k, Z + 1.1)], .05, TORA, 4) for i in range(k + 1)] if L < 2 else None; P.solid((x0 + x1) / 2, (y0 + y1) / 2, Z, max(.1, abs(x1 - x0)), max(.1, abs(y1 - y0)), 1.1)
    m = 14 if L == 0 else 7; colmo(b, anel_ret(2 * h, 2 * h, Z + 2.5, Z + 4.9, m // 2, .9), 6, m, L, rg, True, .2); b.box((1.6, 1.8, Z + .45), (1.8, .4, .06), PAU); [b.box((1.6 + s_ * .7, 1.8, Z + .22), (.1, .34, .44), PAU) for s_ in (-1, 1)]; P.solid(1.6, 1.8, Z, 1.8, .4, .48); P.light((0, 0, Z + 2.2), 'ffd59a', 8); P.olho((0, 0, Z + 1.7), (1.5, -1, Z + 1.7)); return P


# ------------------------------------------------------------------ the farm
def sede_f(L):
    """House of the farm: thick white walls, blue shutters, a verandah all the way round, inside a long table, a wood stove and the water filter. The doors are open."""
    W, D, w, d, z = 22.4, 16.4, 15.6, 9.6, .55; P = Prefab(W, D + 2, 7.6, seed=8); b, rg = P.b, P.rg; H = 3.5; b.box((0, 0, z / 2 - .4), (W, D, z + .8), CIM, .03, 1); P.solid(0, 0, -.8, W, D, .8 + z); nl = (22, 16) if L == 0 else (0, 0); LAD = (Mat('a8472c', .6), Mat('9c4028', .6))
    [b.add([(-W / 2 + W * i / nl[0], -D / 2 + D * j / nl[1], z + .008), (-W / 2 + W * (i + 1) / nl[0], -D / 2 + D * j / nl[1], z + .008), (-W / 2 + W * (i + 1) / nl[0], -D / 2 + D * (j + 1) / nl[1], z + .008), (-W / 2 + W * i / nl[0], -D / 2 + D * (j + 1) / nl[1], z + .008)], [(0, 1, 2, 3)], LAD[(i + j) % 2]) for i in range(nl[0]) for j in range(nl[1])]
    Fs = faces(b, w, d, 0, 0, z); HO = {0: [(1.1, .95, 2.5, 2.3, 0), (4., .95, 5.4, 2.3, 0), (6.9, .02, 8.7, 2.5, 0), (10.2, .95, 11.6, 2.3, 0), (13.1, .95, 14.5, 2.3, 0)], 1: [(1.4, .95, 2.8, 2.3, 0), (6.2, .95, 7.6, 2.3, 0)], 2: [(1.8, .95, 3.2, 2.3, 0), (6.9, .02, 8.7, 2.5, 0), (12., .95, 13.4, 2.3, 0)], 3: [(1.8, .95, 3.2, 2.3, 0), (6.6, .95, 8., 2.3, 0)]}
    for k, F in enumerate(Fs):
        F.wall(0, 0, F.L, H, HO[k], CAL, L, .28); F.box(0, 0, F.L, .7, 0, .03, AZUL) if k % 2 else rodape(F, .7, AZUL, .03, [(q[0], q[2]) for q in HO[k] if q[1] < .5])
        for a, q, c, tt, _ in HO[k]:
            if q > .5: F.glaze(a, q, c, tt, rg, L, .2, 2, 2, AZUL, .06, 0); [F.box(x0, q - .03, x0 + .66, tt + .03, .02, .07, AZUL) for x0 in (a - .7, c + .04)] if L < 2 else None; F.box(a - .1, q - .1, c + .1, q, 0, .1, CIM) if L < 2 else None
            else: (F.rect(a, q, c, tt, DARK, .01) if L else None); [F.box(a - .06, 0, a + .02, tt + .08, -.02, .05, AZUL), F.box(c - .02, 0, c + .06, tt + .08, -.02, .05, AZUL), F.box(a - .06, tt, c + .06, tt + .1, -.02, .05, AZUL)]; [F.box(x0, .02, x0 + .05, tt - .02, -1.1, -.30, AZUL, costas=True) for x0 in (a + .02, c - .07)] if L < 2 else None
    # roofs: the house and, lower and flatter, the verandah
    E = lambda x, y, e: [(-x, -y, e), (x, -y, e), (x, y, e), (-x, y, e)]; A0, A1, A2 = E(W / 2 + .5, D / 2 + .5, z + 2.45), E(w / 2 + .1, d / 2 + .1, z + 3.75), [(-3.4, 0, z + 6.3), (3.4, 0, z + 6.3)]
    for i in range(4): j = (i + 1) % 4; q = [A0[i], A0[j], A1[j], A1[i]]; b.add([(x, y, e + .1) for x, y, e in q], [(0, 1, 2, 3)], TILE); b.add(q, [(3, 2, 1, 0)], MAD2)
    U = [(A1[0][0] - .5, A1[0][1] - .5), (A1[1][0] + .5, A1[1][1] - .5), (A1[2][0] + .5, A1[2][1] + .5), (A1[3][0] - .5, A1[3][1] + .5)]; e1 = z + 3.62; U = [(x, y, e1) for x, y in U]
    b.add([(x, y, e + .1) for x, y, e in U + A2], [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], TILE); b.add(U, [(3, 2, 1, 0)], MAD2); P.casco(U + A2); [P.casco([A0[i], A0[(i + 1) % 4], A1[(i + 1) % 4], A1[i]] + [(x, y, e - .15) for x, y, e in (A0[i], A0[(i + 1) % 4], A1[(i + 1) % 4], A1[i])]) for i in range(4)]
    K = [(x, s_ * (D / 2 - .3)) for x in np.linspace(-W / 2 + .3, W / 2 - .3, 8) for s_ in (-1, 1)] + [(s_ * (W / 2 - .3), y) for y in (-4., 0., 4.) for s_ in (-1, 1)]
    for x, y in K: b.box((x, y, z + 1.27), (.2, .2, 2.54), MAD); b.box((x, y, z + .18), (.34, .34, .36), CAL) if L < 2 else None; P.solid(x, y, z, .3, .3, 2.6)
    if L < 2: [b.box((0, s_ * (D / 2 - .3), z + 2.45), (W - .4, .16, .2), MAD) for s_ in (-1, 1)]; [b.box((s_ * (W / 2 - .3), 0, z + 2.45), (.16, D - .4, .2), MAD) for s_ in (-1, 1)]
    for s_ in (-1, 1): n_ = 3; stairs(b, (0, s_ * (D / 2 + 1.), 0), (0, s_ * D / 2, z), 4., CIM, n_); [P.solid(0, s_ * (D / 2 + 1. - (i + .5) / 3), -.3, 4., .34, .3 + z * (i + 1) / 3 - .02) for i in range(3)]
    # what stops a visitor
    for k, (x0, y0, ux, uy) in enumerate(((-w / 2, -d / 2, 1, 0), (w / 2, -d / 2, 0, 1), (w / 2, d / 2, -1, 0), (-w / 2, d / 2, 0, -1))):
        l = w if k % 2 == 0 else d; po = [(q[0], q[2]) for q in HO[k] if q[1] < .5]; c0 = [0] + [q[1] for q in po]; c1 = [q[0] for q in po] + [l]
        for a, c in zip(c0, c1): mx, my = x0 + ux * (a + c) / 2 - uy * -.14 * 0, y0 + uy * (a + c) / 2; ix, iy = (0, .14) if k == 0 else (-.14, 0) if k == 1 else (0, -.14) if k == 2 else (.14, 0); P.solid(mx + ix, my + iy, z, abs(ux) * (c - a) + abs(uy) * .28, abs(uy) * (c - a) + abs(ux) * .28, H)
        [P.solid(x0 + ux * (a + c) / 2, y0 + uy * (a + c) / 2 + (.14 if k == 0 else -.14), z + 2.5, c - a, .28, 1.) for a, c in po]
    P.olho((0, 0, z + 1.8), (-5, 0, z + 1.8), (5, 0, z + 1.8), (0, 3, z + 1.8))
    if L < 2:
        wi, di = w - .56, d - .56; interior(b, P, wi, di, z + .012, 3.1, L, LAD, CAL, MAD2, [(0, w - .28 - 8.7, w - .28 - 6.9, 2.5), (2, w - .28 - 8.7, w - .28 - 6.9, 2.5)], 0); b.box((4.6, .2, z + .76), (4.6, 1.15, .07), MAD2, .02, 1); [b.box((4.6 + sx * 2., .2 + sy * .42, z + .37), (.12, .12, .74), MAD) for sx in (-1, 1) for sy in (-1, 1)]; P.solid(4.6, .2, z, 4.6, 1.2, .8); [(b.box((4.6, .2 + s_ * .95, z + .44), (4.2, .32, .05), MAD2), [b.box((4.6 + q * 1.8, .2 + s_ * .95, z + .21), (.07, .28, .42), MAD) for q in (-1, 1)], P.solid(4.6, .2 + s_ * .95, z, 4.2, .34, .46)) for s_ in (-1, 1)]
        # the stove with its fire, pots, the filter, a cupboard
        sx, sy = -5.6, 3.9; b.box((sx, sy, z + .42), (2.6, .9, .84), Mat('b5522f', .7), .04, 1); b.box((sx, sy, z + .87), (2.7, 1., .07), IRON, .01, 1); P.solid(sx, sy, z, 2.7, 1., .92); b.box((sx + .6, sy - .455, z + .34), (.6, .02, .36), PRETO); b.sphere((sx + .6, sy - .44, z + .26), (.2, .03, .09), Mat('ff8a2a', .5, 0, 'lamp'), 5, 8); b.box((sx - 1.05, sy + .1, z + 1.95), (.5, .6, 2.2), CAL, .02, 1); [Fe.pot(b, sx - .5 + .62 * i, sy - .05, z + .905, .17 + .02 * i, .19, PRETO, L, food=(c, .8)) for i, c in enumerate(('f0ead8', '4a2416', 'c98a3a'))]; b.revolve([(0, 0), (.16, 0), (.17, .3), (.15, .34), (.17, .38), (.17, .66), (.05, .74), (0, .76)], Mat('b5522f', .8), 16 if L == 0 else 8, 'z', (-7., 1.2, z + .8)); b.box((-7., 1.2, z + .4), (.6, .6, .8), MAD2, .02, 1); P.solid(-7., 1.2, z, .6, .6, 1.5); b.box((-7.1, -1.6, z + 1.), (.55, 1.7, 2.), AZUL, .02, 1); P.solid(-7.1, -1.6, z, .6, 1.7, 2.)
        Q = Face(b, (-wi / 2, di / 2, z), (1, 0, 0), L); quadro(b, Q, 11.2, 1.25, 1.9, 1.3, 5, L) if L == 0 else None; Q = Face(b, (wi / 2, di / 2, z), (0, -1, 0), L); viola(b, Q, 4.5, 1.2); C = [Mat(q, .92) for q in ('d9433a', '2f7fc4', 'f0b429', 'e8e2d0')]; [rede_c(b, (x, -D / 2 + .5, z + 2.1), (x + 3., -D / 2 + 1.1, z + 2.1), C[i], C[3], L, 1., .45) for i, x in enumerate((-10., 5.1))]; [cadeira(b, x, -d / 2 - .9, z, math.pi) for x in (-5.5, -4.4, 4.4)]
        for i in range(4 if L == 0 else 0): b.revolve([(0, 0), (.16, 0), (.21, .26), (.19, .28)], Mat(('a8472c', 'd9d2c0')[i % 2], .8), 12, 'z', (-9.4 + i * .7, -d / 2 - 2.4, z)); [b.sphere((-9.4 + i * .7 + .08 * math.cos(a), -d / 2 - 2.4 + .08 * math.sin(a), z + .38), (.10, .10, .13), Mat('4f8a3a', .8), 4, 6) for a in (0, 2.1, 4.2)]
    [P.light(q, 'ffd9a0', 10) for q in ((-4.5, 0, z + 2.7), (4.5, 0, z + 2.7), (0, -D / 2 + 1.4, z + 2.1))]; P.x['entra'] = 1; return P


def galpao_c(L):
    """Shed where the drovers eat: a tin roof on rough posts, the fire on the ground with its black pots, saddles, a long table and the round of cold mate."""
    w, d = 13., 9.; P = Prefab(w + 1, d + 1, 5., seed=10); b, rg = P.b, P.rg; b.box((0, 0, -.12), (w, d, .3), Mat('8f6a4a', .98)); P.solid(0, 0, -.3, w, d, .33); z = .03
    for x in np.linspace(-w / 2 + .4, w / 2 - .4, 4):
        for y in (-d / 2 + .4, d / 2 - .4): b.tube([(x, y, -.3), (x + rg.uniform(-.05, .05), y, 3.1)], .13, TORA, 7 if L == 0 else 4); P.solid(x, y, 0, .34, .34, 3.1)
        if L < 2: b.tube([(x, -d / 2 + .1, 3.05), (x, 0, 4.35), (x, d / 2 - .1, 3.05)], .08, TORA, 5); b.tube([(x, -d / 2 + .3, 3.02), (x, d / 2 - .3, 3.02)], .08, TORA, 5)
    X = w / 2 + .5; V = [(-X, -d / 2 - .5, 2.95), (X, -d / 2 - .5, 2.95), (X, 0, 4.45), (-X, 0, 4.45), (X, d / 2 + .5, 2.95), (-X, d / 2 + .5, 2.95)]; b.add(V, [(0, 1, 2, 3), (3, 2, 4, 5)], ZINC); b.add([(x, y, e - .04) for x, y, e in V], [(3, 2, 1, 0), (5, 4, 2, 3)], RUST); P.casco(V + [(x, y, e - .15) for x, y, e in V]); [b.tube([(-X + 2 * X * i / 30, -d / 2 - .5, 2.97), (-X + 2 * X * i / 30, 0, 4.47), (-X + 2 * X * i / 30, d / 2 + .5, 2.97)], .02, ZINC, 3, caps=False) for i in range(31)] if L == 0 else None
    fx, fy = -3.4, .4; FL = [Mat(c, .5, 0, 'lamp') for c in ('ffb03a', 'ff7a2a')]; [b.sphere((fx + .62 * math.cos(a), fy + .62 * math.sin(a), z + .06), (.16, .13, .11), STONED, 4, 6) for a in np.arange(9) * TAU / 9]; [b.tube([(fx + .5 * math.cos(a), fy + .5 * math.sin(a), z + .05), (fx - .1 * math.cos(a), fy - .1 * math.sin(a), z + .16)], .05, TORA, 5) for a in np.arange(5) * 1.26]; [b.tube([(fx + .1 * math.cos(a), fy + .1 * math.sin(a), z + .1), (fx + .14 * math.cos(a), fy + .14 * math.sin(a), z + .3), (fx, fy, z + .5 + .08 * i)], [.09, .10, .01], FL[i % 2], 5) for i, a in enumerate(np.arange(4) * 1.57)]; P.solid(fx, fy, 0, 1.4, 1.4, .4)
    if L < 2: [b.tube([(fx + 1. * math.cos(a), fy + 1. * math.sin(a), z), (fx, fy, z + 1.9)], .025, IRON, 5) for a in (.5, 2.6, 4.7)]; b.tube([(fx, fy, z + 1.9), (fx, fy, z + 1.0)], .01, IRON, 3); Fe.pot(b, fx, fy, z + .66, .27, .32, PRETO, L, .15, food=('c9a25a', .82)); Fe.pot(b, fx + .95, fy + .75, z, .22, .22, PRETO, L, food=('4a2416', .8))
    b.box((2.6, -1.2, z + .76), (4.4, .95, .07), PAUC, .02, 1); [b.box((2.6 + q * 1.9, -1.2, z + .37), (.14, .8, .74), PAU) for q in (-1, 1)]; P.solid(2.6, -1.2, 0, 4.4, 1., .8); [(b.box((2.6, -1.2 + s_ * .86, z + .44), (4.2, .3, .06), PAUC), [b.tube([(2.6 + q * 1.7, -1.2 + s_ * .86, z), (2.6 + q * 1.7, -1.2 + s_ * .86, z + .42)], .06, TORA, 5) for q in (-1, 1)], P.solid(2.6, -1.2 + s_ * .86, 0, 4.2, .32, .47)) for s_ in (-1, 1)]
    if L < 2:
        [b.revolve([(0, 0), (.11, 0), (.15, .03)], WHITE, 12 if L == 0 else 6, 'z', (1. + .8 * i, -1.2 + .26 * (1 if i % 2 else -1), z + .795)) for i in range(5)]; Fe.pot(b, 2.6, -1.2, z + .795, .2, .16, PRETO, L, food=('e0b25a', .8)); b.tube([(3.9, -1.15, z + .795), (3.9, -1.15, z + 1.12)], [.09, .075], Mat('2f63a8', .4), 9); b.revolve([(0, 0), (.035, 0), (.045, .14), (.04, .14)], Mat('d9cbb0', .5), 9, 'z', (4.2, -1.3, z + .795)); b.tube([(4.2, -1.3, z + .88), (4.24, -1.33, z + 1.04)], .006, METAL, 4)
        b.tube([(-1.2, 3.6, z + 1.), (5.4, 3.6, z + 1.)], .08, TORA, 6); [b.tube([(x, 3.6, z), (x, 3.6, z + 1.)], .07, TORA, 5) for x in (-1.1, 2.1, 5.3)]; P.solid(2.1, 3.6, 0, 6.6, .5, 1.2)
        for i in range(5): x = -.4 + 1.25 * i; b.sphere((x, 3.6, z + 1.08), (.40, .28, .12), (COURO, Mat('4a2c1a', .6), Mat('8a5a30', .6))[i % 3], 6, 12 if L == 0 else 7); b.sphere((x, 3.6, z + 1.18), (.30, .24, .07), Mat(('efe6d2', '9a3a2a', 'd9c9a0')[i % 3], .97), 5, 10 if L == 0 else 6); [b.tube([(x, 3.6 + s_ * .27, z + 1.), (x, 3.6 + s_ * .30, z + .55)], .015, COURO, 4) for s_ in (-1, 1)]
        [b.box((5.4 - .55 * (i % 3), 2. + .42 * (i // 3), z + .18), (.5, .36, .34), Mat(('d9cba8', 'c9b48c')[i % 2], .95), .08, 2 if L == 0 else 1) for i in range(5)]; P.solid(4.9, 2.2, 0, 1.7, .9, .4)
    P.olho((0, 0, 1.8), (3.5, 1.4, 1.8), (-4.8, -2.6, 1.8)); P.light((fx, fy, 1.1), 'ff9a4a', 10); P.light((2.6, -1., 2.6), 'ffd9a0', 9); P.x['entra'] = 1; return P


def cerca_b(L):
    """Four metres of corral: five planks between posts of hard wood."""
    P = Prefab(4, .3, 1.75, seed=11); b, rg = P.b, P.rg; [b.tube([(x, 0, -.4), (x, 0, 1.75)], .10, TORA, 6 if L == 0 else 4) for x in (-2., 0.)]; [b.box((0, -.09, z), (4., .05, .16), (PAU, PAUC)[i % 2]) for i, z in enumerate((.3, .62, .94, 1.26, 1.58))]; P.solid(0, 0, 0, 4., .24, 1.7); return P


def porteira(L):
    """Gate of the farm: two tree trunks, a beam with the name, the skull of an ox and the wooden gate standing open."""
    P = Prefab(9.6, 1.2, 6., seed=12); b, rg = P.b, P.rg; [b.tube([(s_ * 4.2, 0, -.5), (s_ * 4.15, .03, 3.), (s_ * 4.2, 0, 5.3)], [.26, .22, .20], TORA, 9 if L == 0 else 5) for s_ in (-1, 1)]; [P.solid(s_ * 4.2, 0, 0, .55, .55, 5.3) for s_ in (-1, 1)]; b.tube([(-4.9, 0, 4.9), (0, .02, 5.02), (4.9, 0, 4.9)], .19, TORA, 8 if L == 0 else 5); F = Face(b, (-3.1, -.10, 3.75), (1, 0, 0), L); F.box(0, 0, 6.2, .95, -.06, .06, MAD, costas=True); P.sign(F, .15, .08, 6.05, .87, .08, 'nome'); [b.tube([(x, 0, 4.7), (x, 0, 4.9)], .02, IRON, 4) for x in (-2.8, 2.8)]
    if L < 2: OSS = Mat('e6dfcd', .8); b.sphere((0, -.16, 5.28), (.13, .10, .16), OSS, 6, 9); b.tube([(0, -.2, 5.2), (0, -.24, 4.92)], [.09, .055], OSS, 7); [b.tube([(s_ * .10, -.14, 5.38), (s_ * .42, -.16, 5.46), (s_ * .62, -.14, 5.72)], [.05, .038, .01], OSS, 6) for s_ in (-1, 1)]; [b.sphere((s_ * .07, -.245, 5.27), (.035, .02, .03), PRETO, 4, 6) for s_ in (-1, 1)]
    for s_ in (-1, 1): # the two leaves stand open, back along the track
        x = s_ * 3.95; [b.box((x, 1.7, z), (.06, 3.2, .13), PAUC) for z in (.35, .72, 1.09, 1.46)]; b.tube([(x, .2, .3), (x, 3.2, 1.5)], .04, PAU, 4) if L < 2 else None; [b.box((x, y, .9), (.09, .12, 1.4), PAU) for y in (.2, 3.25)]; P.solid(x, 1.7, 0, .15, 3.2, 1.55)
    return P


def carro_b(L):
    """Ox cart: two solid wheels that used to sing on the road."""
    P = Prefab(2.4, 6.4, 1.8, seed=13); b, rg = P.b, P.rg; b.box((0, .6, .98), (1.5, 3.4, .10), PAU); [b.tube([(s_ * .7, -.9, .95), (s_ * .1, -3.2, .85)], .06, PAU, 5) for s_ in (-1, 1)]; b.tube([(0, -.9, .92), (0, -3.6, .80)], .07, PAU, 6); b.box((0, -3.5, .92), (1.7, .16, .14), PAU, .04, 1); b.tube([(-1.05, .7, .78), (1.05, .7, .78)], .08, TORA, 6)
    for s_ in (-1, 1): b.revolve([(0, -.05), (.76, -.045), (.78, 0), (.76, .045), (0, .05)], PAUC, 20 if L == 0 else 10, 'x', (s_ * .95, .7, .78)); b.revolve([(.78, -.05), (.81, -.05), (.81, .05), (.78, .05)], IRON, 20 if L == 0 else 10, 'x', (s_ * .95, .7, .78)); [b.box((s_ * 1.005, .7, .78 + e), (.02, 1.2, .07), PAU) for e in (-.3, .3)] if L < 2 else None; [b.tube([(s_ * .72, y, 1.), (s_ * .80, y, 1.75)], .03, PAU, 4) for y in np.linspace(-.9, 2.1, 6)] if L < 2 else None
    P.solid(0, .6, 0, 2.1, 3.4, 1.5); return P


def cocho(L):
    """Covered trough where the cattle lick salt."""
    P = Prefab(4.2, 2.6, 2.6, seed=14); b = P.b; [b.tube([(s_ * 1.7, 0, -.3), (s_ * 1.7, 0, 2.3)], .11, TORA, 6 if L == 0 else 4) for s_ in (-1, 1)]; K = [(-1.5, -.3, .85), (-1.5, -.22, .5), (-1.5, .22, .5), (-1.5, .3, .85)]; b.grid(np.array([[(x * e, y, z) for x, y, z in K] for e in (1, -1)]), PAU); b.grid(np.array([[(x * e * .96, y * .82, z + .05) for x, y, z in K] for e in (1, -1)]), PAUC, flip=True); [b.add([(e * -1.5, y, z) for _, y, z in K], [(0, 1, 2, 3), (3, 2, 1, 0)], PAU) for e in (-1, 1)]; b.box((0, 0, .68), (2.8, .42, .04), WHITE); V = [(-2.1, -1.2, 2.05), (2.1, -1.2, 2.05), (2.1, 0, 2.5), (-2.1, 0, 2.5), (2.1, 1.2, 2.05), (-2.1, 1.2, 2.05)]; b.add(V, [(0, 1, 2, 3), (3, 2, 4, 5), (3, 2, 1, 0), (5, 4, 2, 3)], ZINC); P.solid(0, 0, 0, 3.6, .7, .95); P.casco([(x, y, z) for x, y, z in V]); return P


# ------------------------------------------------------------------ square, nest, stall
def mon_t(L):
    """Monument of the town: two jabirus of painted concrete on their nest, in the middle of a round basin."""
    P = Prefab(12., 12., 7.2, seed=15); b, rg = P.b, P.rg; n = 40 if L == 0 else 20 if L == 1 else 10; b.revolve([(5.8, -.4), (5.8, .45), (5.75, .5), (5.35, .5), (5.3, .45), (5.3, .05), (0, .05)], CIM, n, 'z', (0, 0, 0)); b.revolve([(0, .28), (5.3, .28)], AGUA, n, 'z', (0, 0, 0)); b.revolve([(2.7, 0), (2.5, .9), (2.1, 1.3), (1.9, 1.35), (0, 1.35)], Mat('8f8a7c', .95), 18 if L == 0 else 9, 'z', (0, 0, 0)); P.casco([(q * math.cos(a), q * math.sin(a), z) for q, z in ((2.7, 0), (2., 1.35)) for a in np.arange(10) * TAU / 10]); r0 = R(3)
    for a in np.arange(16) * TAU / 16: P.solid(5.55 * math.cos(a), 5.55 * math.sin(a), 0, .55, 2.25, .5, -a) if False else None
    [P.casco([(q * math.cos(a + e), q * math.sin(a + e), z) for q in (5.3, 5.8) for e in (0, TAU / 14) for z in (-.3, .5)]) for a in np.arange(14) * TAU / 14]
    for i in range([90, 40, 14][L]): a = r0.uniform(0, TAU); q = r0.uniform(.9, 1.75); z = 1.36 + r0.uniform(0, .42) * (q / 1.75); d_ = np.array((-math.sin(a + r0.normal(0, .4)), math.cos(a + r0.normal(0, .4)), r0.normal(0, .12))); c = np.array((q * math.cos(a), q * math.sin(a), z)); l = r0.uniform(.4, .8); b.tube([tuple(c - d_ * l), tuple(c + d_ * l)], .035, PAU if i % 3 else PAUC, 4)
    Q1 = pernalta(L); Q2 = pernalta(L, 'tuiuiu', True); junta(P, leva(Q1, (-.55, .1, 1.45), .5, 3.3), leva(Q2, (.75, .5, 1.45), -.7, 2.9)); F = Face(b, (-1.7, -5.83, -.02), (1, 0, 0), L); F.box(0, 0, 3.4, .46, -.1, .08, BRONZE2); P.sign(F, .08, .04, 3.32, .43, .10, 'nome'); [b.revolve([(.0, .28), (.10, .30), (.03, .9), (.0, 1.1)], Mat('d8ecee', .1), 8, 'z', (3.9 * math.cos(a), 3.9 * math.sin(a), 0)) for a in np.arange(8) * TAU / 8 + .3] if L == 0 else None; [P.light((4.6 * math.cos(a), 4.6 * math.sin(a), 1.2), 'fff0d0', 10) for a in (.8, 2.9, 5.)]; return P


def ninho(L):
    """A bare tree on the plain, and in its top the nest that the jabirus mend every year."""
    P = Prefab(7., 7., 15., seed=16); b, rg = P.b, P.rg; r0 = R(8); h = 9.6; T = [np.array(q, float) for q in ((0, 0, -.5), (.12, .05, 3.), (-.10, .15, 6.4), (.05, .05, h))]; b.tube([tuple(q) for q in T], [.46, .36, .29, .24], CLARA, 9 if L == 0 else 5); P.solid(0, 0, 0, .8, .8, h)
    def galho(p, d_, l, r, k):
        q = np.array(d_, float); q /= np.linalg.norm(q); A = [np.array(p, float)]
        for _ in range(3): q = q + r0.normal(0, .22, 3) + (0, 0, .10); q /= np.linalg.norm(q); A.append(A[-1] + q * l / 3)
        b.tube([tuple(x) for x in A], [r, r * .8, r * .62, r * .45], CLARA, [6, 4, 3][L], caps=False)
        if k > (0 if L == 0 else 1): [galho(A[-1 - (i % 2)], (math.cos(a), math.sin(a), r0.uniform(.2, .9)), l * r0.uniform(.55, .8), r * .55, k - 1) for i, a in enumerate(r0.uniform(0, TAU, 3))]
    for i, a in enumerate(np.arange(6) * 1.05): galho(T[2] + (T[3] - T[2]) * (.25 + .13 * i), (math.cos(a), math.sin(a), .75), r0.uniform(2., 3.), .15, 2)
    z = h + .15; b.revolve([(0, -.5), (.6, -.45), (1.2, -.05), (1.35, .25), (1.2, .38), (.7, .22), (0, .18)], Mat('6b5338', .97), 16 if L == 0 else 8, 'z', (0, 0, z))
    for i in range([110, 40, 12][L]): a = r0.uniform(0, TAU); q = r0.uniform(.85, 1.45); c = np.array((q * math.cos(a), q * math.sin(a), z + r0.uniform(-.3, .40))); d_ = np.array((-math.sin(a + r0.normal(0, .5)), math.cos(a + r0.normal(0, .5)), r0.normal(0, .2))); l = r0.uniform(.3, .7); b.tube([tuple(c - d_ * l), tuple(c + d_ * l)], .022 * [1, 1.5, 2.6][L], PAU if i % 3 else PAUC, 4 if L == 0 else 3)
    junta(P, leva(pernalta(L), (-.35, .2, z + .16), .7, 1.), leva(pernalta(L, 'tuiuiu', True), (.45, .1, z + .16), -1.1, .9)); return P


def banca_te(L):
    """Stall of cold mate and cheese bread rings: horn cups, jugs, trays, a cooler."""
    P = Prefab(3.8, 2.6, 2.8, seed=17); b, rg = P.b, P.rg; n = 9 if L == 0 else 3; b.box((0, .1, .45), (3.4, 1.2, .9), Mat('2f6b57', .8), .02, 1); b.box((0, .05, .93), (3.6, 1.4, .06), PAUC); P.solid(0, .1, 0, 3.5, 1.4, 1.); [b.tube([(sx * 1.7, sy, 0), (sx * 1.7, sy, 2.5)], .035, PAU, 5 if L == 0 else 3) for sx in (-1, 1) for sy in (-.8, .9)]
    for i in range(n): a, c = -1.95 + 3.9 * i / n, -1.95 + 3.9 * (i + 1) / n; b.add([(a, 1.15, 2.65), (c, 1.15, 2.65), (c, -1.15, 2.35), (a, -1.15, 2.35), (a, -1.17, 2.12), (c, -1.17, 2.12)], [(0, 3, 2, 1), (1, 2, 3, 0), (3, 4, 5, 2), (2, 5, 4, 3)], Mat('2f6b57' if i % 2 == 0 else 'f0ead8', .85))
    if L < 2:
        [b.tube([(-1.4 + .3 * i, -.35, .96), (-1.4 + .3 * i, -.35, 1.30)], [.085, .07], Mat(('c8322b', '2f63a8', '3f7a3a')[i % 3], .35), 9 if L == 0 else 6) for i in range(4)]; [(b.tube([(-1.45 + .17 * i, .05, .96), (-1.45 + .17 * i, .05, 1.10)], [.03, .042], Mat(('d9cbb0', '4a3a2c')[i % 2], .45), 8), b.tube([(-1.45 + .17 * i, .05, 1.05), (-1.41 + .17 * i, .02, 1.2)], .005, METAL, 3)) for i in range(8 if L == 0 else 3)]
        [b.tube([(.45 + .21 * (i % 6) + .06 * math.cos(a), -.32 + .24 * (i // 6) + .06 * math.sin(a), .985) for a in np.arange(9) * TAU / 8], .024, Mat(('d9a24a', 'c98f3a')[i % 2], .7), 6, caps=False) for i in range(18 if L == 0 else 6)]; b.box((1.3, .55, 1.08), (.6, .4, .28), WHITE, .03, 1)
    P.light((0, -.4, 2.2), 'ffe8c0', 5); return P


# ------------------------------------------------------------------ plants
def aguape(L, seed=1):
    """Raft of water hyacinths: round leaves that shine, lilac flowers, everything afloat."""
    P = Prefab(3.4, 2.8, .5, seed=seed); rg = P.rg; C = Cards(seed + 2); n = [70, 34, 14][L]; c1, c2 = np.array(hexc('4f8a32')), np.array(hexc('7db04a')); li = np.array(hexc('a58ad6'))
    for i in range(n):
        r = math.sqrt((i + .5) / n); a = i * 2.39996; q = np.array((1.55 * r * math.cos(a), 1.25 * r * math.sin(a), 0.)) * (1 + .12 * math.sin(a * 3 + seed)); s = [.19, .27, .44][L] * rg.uniform(.8, 1.2); x = np.array((math.cos(a * 1.7), math.sin(a * 1.7), 0)); y = np.array((-x[1], x[0], 0)) + (0, 0, rg.uniform(.35, 1.1)); y /= np.linalg.norm(y); C.card(q + (0, 0, .06 + rg.uniform(0, .10)), x * s, y * s, y * .3 + (0, 0, .9), 'broad', np.clip(c1 + (c2 - c1) * rg.random(), 0, 1), np.array((.7, 1.)), .06)
        if i % [6, 7, 9][L] == 2: C.card(q + (0, 0, .26), x * s * .55, np.array((0, 0, s * 1.05)), x * .2 + (0, 0, .9), 'bloom', np.clip(li * rg.uniform(.9, 1.15), 0, 1), np.array((.9, 1.)), .1)
    P.cards = C.baked(); P.x['air'] = 1; return P


REG = dict(tuiuiu=pernalta, tuiuiu_b=lambda L: pernalta(L, 'tuiuiu', True), garca=lambda L: pernalta(L, 'garca'), garca_b=lambda L: pernalta(L, 'garca', True), colher=lambda L: pernalta(L, 'colher', True), tuiuiu_v=voando, garca_v=lambda L: voando(L, 'garca'), arara_v=lambda L: voando(L, 'arara'), asa_e=asa, asa_d=lambda L: asa(L, -1), arara_p=arara_p,
    jacare=jacare, jacare_b=lambda L: jacare(L, True), onca=onca, nelore=gado, nelore_b=lambda L: gado(L, 'nelore', True), boi_p=lambda L: gado(L, 'boi'), boi_q=lambda L: gado(L, 'boi', True), cavalo_p=lambda L: gado(L, 'cavalo'), cavalo_q=lambda L: gado(L, 'cavalo', True),
    ipe_r=lambda L: tree(L, 3.3, .20, 1.9, 2, 1.45, 13, .84, '4d722c', 'd94fa6', .82, 21, .7, .3, .75, CLARA, tile='palmate', tile2='trumpet'), ipe_a=lambda L: tree(L, 2.7, .19, 1.8, 2, 1.35, 13, .82, '4e742c', 'f4c418', .84, 27, .8, .2, .7, CLARA, tile='palmate', tile2='trumpet'), aguape=aguape, casp_a=lambda L: casp(L, 1, 10.5, 12.5, 2, 3, 'balaustre', 'cada'), casp_b=lambda L: casp(L, 2, 14., 13., 2, 5, 'frontao', 'longa'), casp_c=lambda L: casp(L, 3, 12., 13., 3, 4, 'curvo', 'cada'), casp_d=lambda L: casp(L, 4, 9., 12., 1, 3, 'frontao'), casp_e=lambda L: casp(L, 5, 11.5, 12.5, 1, 4, 'cheio'), casp_f=lambda L: casp(L, 6, 8.6, 12., 2, 2, 'curvo', 'longa'),
    casa_pan=casa_pan, est_p=est_p, ponte_f=ponte_f, pilar_f=pilar_f, diesel_p=diesel_p, vagao_p=vagao_p, barco_h=barco_h, chalana=chalana, guincho_p=guincho, pousada_p=pousada_p, chale_p=chale_p, chale_q=lambda L: chale_p(L, 2), torre_p=torre_p, sede_f=sede_f, galpao_c=galpao_c, cerca_b=cerca_b, porteira=porteira, carro_b=carro_b, cocho=cocho, mon_t=mon_t, ninho=ninho, banca_te=banca_te,
    matriz_t=lambda L: barroca(L, Mat('f0cf8c', .85), 14., 34., 11.5, 8, 'bulbo', False, Mat('f6f1e4', .85)), caranda=PLANTAS['caranda'], regia_p=PLANTAS['regia'])
if __name__ == '__main__': run(REG)
