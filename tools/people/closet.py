"""The wardrobe itself: every garment, shoe, hat and vest that the recipes in cast.py can use."""
import numpy as np
from scipy import ndimage as ndi
import mh, pose, atlas, wardrobe as W, gear, paint as K
from atlas import Piece, comps, lin, hexc
from wardrobe import A, PARTS, Vm, Vf, wear, step, geo_parts, SKIN, HAIR, TOP, BOTTOM, SHOES, ACC, PROP

S = lambda n: f'clothes/{n}/{n}'
class Ref(gear.Ctx):
    """Average person that hats and skirts are unwrapped on."""
    def __init__(s, V, sex): M, J = pose.rest(V); s.rest = M; super().__init__(None, V, pose.dqs(V, pose.SW, M), J, {}, sex, {}, {})
RM, RF = Ref(Vm, 'M'), Ref(Vf, 'F')

wear('afro01', 'hair/afro01/afro01', None, .8, K.afro(), HAIR, rough=.80, src=1024, group='hair', hide=False, whole=True)
def grown(up=.02, side=.012, lift=.008):
    """More volume for loose hair: everything moves away from the head, the top more than the sides, the hairline stays. Loose cards stand out by `lift`."""
    def f(P, J, F):
        o = J['head'] + [0, .045, -.005]; d = P - o; l = np.linalg.norm(d, axis=1, keepdims=True); d /= l; k = step(-.02, .07, P[:, 1] - J['eyeL'][1] + .55 * (J['eyeL'][2] - .03 - P[:, 2]))[:, None]; c = atlas.comps(F, len(P)); n = np.bincount(c, minlength=len(P))[c]; v = np.unique(c[n > 100]); cap = v[np.argmax([l[c == i].mean() for i in v])]
        return P + d * k * (side + (up - side) * np.clip(d[:, 1:2], 0, 1)) + d * np.where(n < 9, lift * (.3 + .7 * k[:, 0]), np.where(c == cap, -.0045, 0))[:, None]
    return f

# ---------------------------------------------------------------- where garments end
def shorts(t):
    """Trousers cut at t between the knee (0) and the hip (1)."""
    def f(P, V): k, h = mh.cube(V, 'l-knee')[1], mh.cube(V, 'l-upper-leg')[1]; return P[:, 1] - (k + (h - k) * t), np.broadcast_to([0, 1., 0], P.shape)
    return f
_ARMS = pose.W0[:mh.NBODY][:, [pose.BI[b + s] for b in ('arm', 'twA', 'fore', 'twF', 'hand') for s in 'LR']].sum(1)
def sleeves(t):
    """Sleeves cut at t between the shoulder (0) and the elbow (1). Only what covers the arms is cut, never the trunk."""
    def f(P, V):
        from scipy.spatial import cKDTree
        d = np.full(len(P), 9.); n = np.zeros_like(P); arm = _ARMS[cKDTree(V[:mh.NBODY]).query(P)[1]] > .5
        for s, g in (('l-', 1), ('r-', -1)): a, b = mh.cube(V, s + 'shoulder'), mh.cube(V, s + 'elbow'); L = np.linalg.norm(b - a); x = (b - a) / L; k = (P[:, 0] * g > 0) & arm; d[k] = L * t - (P[k] - a) @ x; n[k] = -x
        return d, n
    return f
def crop(t):
    """Tops cut at t between the waist (0) and the chest (1)."""
    def f(P, V): a, b = mh.cube(V, 'spine-3')[1], mh.cube(V, 'spine-1')[1]; return P[:, 1] - (a + (b - a) * t), np.broadcast_to([0, 1., 0], P.shape)
    return f

def tuck(dy):
    """Shirts that disappear into the trousers, dy above the hips joint."""
    def f(P, V): return P[:, 1] - (mh.cube(V, 'pelvis')[1] + dy), np.broadcast_to([0, 1., 0], P.shape)
    return f
def tucked(y0=.06, y1=.17, k=.92, rest=.0):
    """Share of the slack taken in where a shirt goes into the trousers (see build.snug)."""
    return lambda P, J: rest + (k - rest) * step(y1, y0, P[:, 1] - J['hips'][1])

# ---------------------------------------------------------------- tops
wear('jacket', S('male_casualsuit05'), [0, 3], 600, W.cloth('male_casualsuit05', flat=1.2, sat=.35), TOP, rough=.72, fine=True)
wear('undershirt', S('male_casualsuit05'), [2], 420, K.fabric('male_casualsuit05'), ACC, rough=.85, fine=True)
wear('tee', S('male_casualsuit06'), [0], 470, K.fabric('male_casualsuit06', normal=1.25), TOP, rough=.86)
wear('tee_onda', S('male_casualsuit06'), [0], 470, K.fabric('male_casualsuit06', normal=1.25, paint=lambda p, r: K.decal(p, r, K.logo_onda(), -.115, .115, .295, .525)), TOP, rough=.86)
wear('camiseta', S('male_casualsuit06'), [0], 0, None, TOP, rough=.86, piece='tee', trim=tuck(.034))
wear('corta', S('male_casualsuit02'), [0], 500, K.fabric('male_casualsuit02', fold='male_casualsuit01', amount=.8, paint=K.many(K.windbreaker, K.sleeve_stripes(Vm))), TOP, rough=.5, fine=True)
wear('xadrez', S('male_casualsuit03'), [0], 470, K.fabric('male_casualsuit03', normal=1.15, paint=K.plaid()), TOP, rough=.86, fine=True)
wear('florida', S('male_casualsuit03'), [0], 520, K.fabric('male_casualsuit03', normal=1.15, paint=K.floral(.060, 80, 7)), TOP, rough=.8, fine=True, trim=sleeves(.80))
wear('camisa', S('male_casualsuit03'), [0], 440, K.fabric('male_casualsuit03', normal=1.15, paint=K.stripes()), TOP, rough=.86, fine=True, trim=sleeves(.84))
wear('social', S('male_casualsuit03'), [0], 470, K.fabric('male_casualsuit03', normal=1.15), TOP, rough=.84, fine=True, trim=tuck(.058))
def _formal(p, r):
    """Shirt, tie and buttons of the suit. The pattern pieces are told apart by the photograph: cloth is dark, shirt and cuffs are bright, buttons are tiny."""
    I = p.ids(); a = lin(atlas.load('clothes/male_elegantsuit01/male_elegantsuit01_diffuse.png', p.src)); L = atlas.lum(a); sh = np.zeros(I.shape, bool); bt = sh.copy(); big = 0
    for i, k in enumerate(p.isl):
        q = I == i
        if k['m2'] < 1e-3: bt |= q
        elif np.median(L[q]) > .1: sh |= q; big = i if k['m2'] > p.isl[big]['m2'] or not sh[I == big].any() else big
    q = I == big; blue = q & (a[..., 2] > a[..., 0] * 1.25 + .004); tie = ndi.binary_closing(blue, iterations=11) & q; lab, n = ndi.label(tie); tie = ndi.binary_fill_holes(lab == 1 + int(np.argmax(ndi.sum(tie, lab, np.arange(1, n + 1))))) & q; dist = ndi.distance_transform_edt(sh); cl = sh & ~tie & (L < .10) & (dist < 26); sh &= ~cl; f = ndi.gaussian_filter(tie.astype(np.float32), .8); band = ndi.gaussian_filter((tie & (L > .24)).astype(np.float32), .7); base = r['rgb']; w = ndi.gaussian_filter((sh & ~tie).astype(np.float32), .7)[..., None]; fold = np.clip(W.mblur(L, sh & ~tie, 3) / .58, .55, 1.06)[..., None]
    r['rgb'] = base * (1 - w) + .74 * fold * w; t = (f * sh)[..., None]; r['rgb'] = r['rgb'] * (1 - t) + (base * (1 - band[..., None]) + .70 * band[..., None]) * t; r['mask'] = r['mask'] * (1 - w[..., 0] * (1 - f)) * (1 - band * f * sh); r['acc'] = np.maximum(r['acc'], f * sh); b = bt[..., None]; r['rgb'] = np.where(b, .035 + .5 * L[..., None], r['rgb']).astype(np.float32); r['mask'] = np.where(bt, 0., r['mask']).astype(np.float32); r['acc'] = r['acc'].astype(np.float32)
wear('paleto', S('male_elegantsuit01'), [0], 460, K.fabric('male_elegantsuit01', fold='male_casualsuit01', amount=.45, seam=.5, hem=None, paint=_formal), TOP, rough=.8)
wear('calca_social', S('male_elegantsuit01'), [1], 380, K.fabric('male_elegantsuit01', fold='male_casualsuit06', amount=.7, seam=.6, hem=(.02,)), BOTTOM, rough=.82)
wear('macacao', S('male_worksuit01'), [0, 2, 3, 4], 460, K.worn('male_worksuit01', .8, 1.2), BOTTOM, rough=.8, fine=True)
wear('camiseta_obra', S('male_worksuit01'), [1], 440, K.fabric('male_worksuit01', fold='male_casualsuit06', amount=1.1, normal=.6), TOP, rough=.86, fine=True)
wear('baby', S('female_casualsuit01'), [0], 480, K.fabric('female_casualsuit01', fold='male_casualsuit06', amount=.75, V=Vf), TOP, V=Vf, rough=.86, fine=True)
wear('regata', S('female_casualsuit01'), [0], 480, K.fabric('female_casualsuit01', fold='male_casualsuit06', amount=.6, V=Vf, paint=K.floral(.046, 130, 12, (0xf8f1e4, 0xffd98a))), TOP, V=Vf, rough=.82, fine=True, trim=sleeves(.12))
wear('top', S('female_sportsuit01'), [0], 480, K.fabric('female_sportsuit01', fold='male_casualsuit06', amount=.35, V=Vf), TOP, V=Vf, rough=.8, fine=True)
wear('top_corrida', S('female_casualsuit01'), [0], 440, K.fabric('female_casualsuit01', fold='male_casualsuit06', amount=.4, V=Vf), TOP, V=Vf, rough=.7, fine=True, trim=sleeves(.10))
wear('blusa', S('female_elegantsuit01'), [0], 470, K.fabric('female_elegantsuit01', normal=1.1, V=Vf, paint=K.dots()), TOP, V=Vf, rough=.8, fine=True)
wear('blusa_flor', S('female_elegantsuit01'), [0], 520, K.fabric('female_elegantsuit01', normal=1.1, V=Vf, paint=K.floral(.034, 260, 21, (0xf6efe2, 0xe9a23b))), TOP, V=Vf, rough=.8, fine=True)

# ---------------------------------------------------------------- bottoms
wear('jeans', S('male_casualsuit06'), [1], 560, K.denim('male_casualsuit06'), BOTTOM, rough=.86, fine=True)
wear('jeans_f', S('female_casualsuit01'), [1], 0, None, BOTTOM, V=Vf, rough=.86, fine=True, piece='jeans')
wear('cargo', S('male_casualsuit06'), [1], 460, K.fabric('male_casualsuit06', normal=1.15, hem=(.016,), paint=K.trousers), BOTTOM, rough=.86, fine=True)
wear('legging', S('female_sportsuit01'), [1], 420, K.fabric('female_sportsuit01', fold='male_casualsuit06', amount=.25, V=Vf, hem=(.012,)), BOTTOM, V=Vf, rough=.62, fine=True)
wear('bermuda', S('male_casualsuit06'), [1], 440, K.fabric('male_casualsuit06', normal=1.1, hem=(.022,)), BOTTOM, rough=.84, fine=True, trim=shorts(.02))
wear('bermuda_flor', S('male_casualsuit06'), [1], 480, K.fabric('male_casualsuit06', normal=.9, hem=(.018,), paint=K.floral(.070, 60, 31, (0xfdf6e6, 0xffc857), 0x1f6f78)), BOTTOM, rough=.6, fine=True, trim=shorts(.14))
wear('short_jeans', S('female_casualsuit02'), [0, 2], 560, K.denim('female_casualsuit02'), BOTTOM, V=Vf, rough=.86, fine=True)
wear('saia_lapis', S('female_elegantsuit01'), [1], 380, K.fabric('female_elegantsuit01', V=Vf, hem=(.02,)), BOTTOM, V=Vf, rough=.84, fine=True)
SKIRTS = dict(saia_flor=dict(piece='saia_flor', length=.56, flare=.10, pleats=9, amp=.011), saia_longa=dict(piece='saia_lisa', length=.66, flare=.075, pleats=8, amp=.010))
for _n, _p, _d, _s in (('saia_flor', K.floral(.046, 130, 13, (0xf8f1e4, 0xffd98a)), 420, 2048), ('saia_longa', None, 300, 1024)):
    _k = SKIRTS[_n]; _R = gear.skirt_mesh(RF.PV, RF.J, _k['length'], _k['flare'], _k['pleats'], _k['amp']); _F, _FT, _T = gear._skirt_uv(*_R.shape[:2]); A.add(Piece(_k['piece'], _F, _FT, _T, _R.reshape(-1, 3), _d, (lambda q: lambda p: _skirtmake(p, q))(_p), _s))
def _skirtmake(p, print_):
    S_ = p.src; r = dict(rgb=np.repeat((.5 * K.mottle((S_, S_), .06))[..., None], 3, -1).astype(np.float32), mask=np.ones((S_, S_), np.float32), acc=np.zeros((S_, S_), np.float32), n=np.zeros((S_, S_, 2), np.float32))
    if print_: print_(p, r)
    y = np.mgrid[0:S_, 0:S_][0] / S_; band = np.exp(-((y - .595) / .0012) ** 2) + np.exp(-((y - .585) / .0012) ** 2) + np.exp(-((y - .045) / .002) ** 2); r['rgb'] = atlas.enc(np.clip(r['rgb'] * (1 - .25 * np.clip(band, 0, 1))[..., None], 0, 1.4)); return r

# ---------------------------------------------------------------- shoes
wear('tenis', S('shoes05'), [0, 1], 1000, K.trainers(), SHOES, rough=.6, fine=True, mirror=())
wear('meia', S('shoes05'), [2, 3], 420, K.socks(), PROP, rough=.9, fine=True, hide=False)
wear('sapato', S('shoes03'), None, 900, K.leather('shoes03'), SHOES, rough=.32, fine=False)
wear('mocassim', S('shoes04'), [0, 1], 900, K.leather('shoes04'), SHOES, rough=.42, fine=True)
wear('boots', S('shoes01'), None, 950, W.cloth('shoes01', sat=.8), SHOES, rough=.5, fine=True)
wear('galocha', S('shoes01'), None, 0, None, SHOES, rough=.3, fine=True, piece='boots')

# ---------------------------------------------------------------- vests (front and back of a T-shirt), hats and badges
def _trunk(q): u, n = np.unique(q, return_counts=True); return np.isin(q, u[np.argsort(-n)[:2]])
def vest(name, make, cut, dens=430, smooth=26):
    """The edge is drawn once, on the average body, and lies on the same texels for everybody."""
    s = S('male_casualsuit04'); g = mh.refine(s); f = geo_parts(g)[1]; f = f[_trunk(comps(g['FT'], len(g['T']))[g['FT'][f, 0]])]; P = gear.smooth_open(pose.dqs(mh.fit(g, Vm), mh.carry(g, pose.SW), RM.rest), g['F'][f], smooth); D = gear.outline(P, RM.J, cut); q = wear(name, s, [1], dens, make, ACC, rough=.82, fine=True, islands=_trunk, trim=lambda P, V: (D, None), hide=False); q.trunk = f; q.trim = None
vest('colete_placa', K.fabric('male_casualsuit04', seam=0, hem=None, paint=K.molle), 'placa')
vest('colete_ref', K.fabric('male_casualsuit04', seam=.4, hem=(.010,), paint=K.hivis()), 'pano')
vest('colete_liso', K.fabric('male_casualsuit04', seam=.5, hem=(.010, .016)), 'placa', 380); A.p['colete_liso'].late = 1
_bR = gear._bota(RM, 'L', 'texana')[0]; _bF, _bFT, _bT = gear._bota_uv(); A.add(Piece('texana', _bF, _bFT, _bT, _bR.reshape(-1, 3), 805, K.western, 1024)); A.p['texana'].late = 1
def cavado(base, V, ref, sex_top=0.):
    """A tank top out of a T-shirt: armholes and a round neck, drawn once on the average body and carried by the vertices."""
    g = PARTS[base].g; f = PARTS[base].f; P = pose.dqs(mh.fit(g, V), mh.carry(g, pose.SW), ref.rest); D = gear.outline(P, ref.J, 'regata'); arm = mh.carry(g, pose.W0)[:, gear.ARMS].sum(1); D = np.where((arm > .62) & (np.abs(P[:, 0]) > .13), -.05, D); up = np.where((np.abs(P[:, 0]) > .100)[:, None], np.c_[-np.sign(P[:, 0]), np.zeros(len(P)), np.zeros(len(P))], [[0, -1., 0]]); return lambda P_, V_: (D, up) if len(P_) == len(D) else (np.ones(len(P_)), np.broadcast_to([0, 1., 0], P_.shape))
wear('regata_m', S('male_casualsuit06'), [0], 0, None, TOP, rough=.86, piece='tee', hide=False); PARTS['regata_m'].trim = cavado('regata_m', Vm, RM)
wear('regata_f', S('female_casualsuit01'), [0], 0, None, TOP, V=Vf, rough=.82, fine=True, piece='baby', hide=False); PARTS['regata_f'].trim = cavado('regata_f', Vf, RF)
RM.hat = gear.Hat(RM); _cap = gear._cap_mesh(RM.hat)
A.add(Piece('cap_liso', _cap[1], _cap[2], _cap[3], _cap[0], 620, K.capcloth(), 1024))
_h = gear._helmet(RM); A.add(Piece('capacete', _h[1], _h[2], _h[3], _h[0], 620, K.helmetpaint, 1024))
wear('panama', 'clothes/fedora01/fedora', None, 640, K.straw(), ACC, rough=.78, hide=False)

def badge(name, im, w, h, dens, shape=None, relief=.3):
    """Sewn badge or name strip of w x h metres."""
    fx, fy = (1., h / w) if w >= h else (w / h, 1.); T = np.array([[0, 0], [fx, 0], [fx, fy], [0, fy]], float); A.add(Piece(name, gear.Q1, gear.Q1, T, np.array([[0, 0, 0], [w, 0, 0], [w, h, 0], [0, h, 0]], float), dens, K.patch(im, fx, fy, relief), 1024)); gear.BADGES[name] = (w / 2, h / 2, fx, fy, shape)
_strip = lambda t, w, h, bg, ink: K.label([(t, .74, .52)], round(w * 5000), round(h * 5000), bg, ink)
badge('t_policia', _strip('POLÍCIA', .200, .054, 0x15181c, 0xf1efe8), .200, .054, 1500); badge('t_policia_g', _strip('POLÍCIA', .270, .078, 0x15181c, 0xf1efe8), .270, .078, 1150)
badge('t_escudo', _strip('ESCUDO', .200, .054, 0x141416, 0xe2473b), .200, .054, 1500); badge('t_escudo_g', _strip('SEGURANÇA', .270, .070, 0x141416, 0xf1efe8), .270, .070, 1150)
badge('t_defesa_g', K.label([('DEFESA', .46, .29), ('CIVIL', .46, .73)], 1100, 520, 0x16284a, 0xf4f1e8), .220, .104, 1150)
for _k in ('policia', 'escudo', 'defesa'): badge('b_' + _k, K.crest(_k), .066, .0726, 1800, K.crest_shape(_k), .4)
badge('t_elen_g', K.elen(), .230, .112, 1150); badge('b_elen', K.crest('raio'), .070, .077, 1700, K.crest_shape('raio'), .4); badge('t_caixa_g', K.caixa(), .210, .190, 1050); badge('b_caixa', K.crest('caixa'), .070, .077, 1700, K.crest_shape('caixa'), .4)
badge('b_asa', K.crest('asa'), .070, .077, 1700, K.crest_shape('asa'), .4)

EXTRA = ('cap_liso', 'capacete', 'panama', 'colete_placa', 'colete_ref', *gear.BADGES) # put on by the functions of gear.py

def fade(side=.62, top=.22):
    """A haircut: strands keep their volume on top and lie close to the skull at the sides and the neck."""
    return lambda P, J: top + (side - top) * step(J['eyeL'][1] + .088, J['eyeL'][1] + .035, P[:, 1])
