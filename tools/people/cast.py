"""Recipes of the characters: body, face, clothes and default colours (sRGB by slot: skin, hair, top, bottom, shoes, accessory, eyes)."""
import numpy as np
import mh, wardrobe as W, gear, paint as K, closet, face
from wardrobe import step, Vm, Vf

H = lambda h: [round(v, 4) for v in (((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255)]
def slots(skin, hair, top, bottom, shoes, acc, eye=0x4a2f1b): return {str(10 + i): H(c) for i, c in enumerate((skin, hair, top, bottom, shoes, acc, eye))}
CAST = {}
def head(name, src, sex='F', hair=None, paint=None, dens=.52, **face): return dict(name=name, src=src, sex=sex, hair=hair, paint=list(paint) if isinstance(paint, (list, tuple)) else [paint], dens=dens, face=face)
def skull(id, b, h, brow):
    """Texture of a head: the skin photograph, the features of this face, hair-coloured scalp under the hairstyle and whatever the recipe adds."""
    F = h['sex'] == 'F'; V = W.Vf if F else W.Vm; dark = 1. if 'dark' in h['src'] else 0.; q = dict(age=b['age'], brow=f'brow{brow}', dark=dark, bag=.15 + .012 * max(0, b['age'] - 25), shade=0. if F else .5, browk=.55 if F else 1.); q.update(h['face']); k = .5 if dark else .75
    for part, name, dens, own in (('face', h['name'], h['dens'], face.features(V, id, **q)), ('skull', h['name'] + '_b', min(.5, h['dens']), None)): W.body_piece(name, part, h['src'], dens, base=W.SKF if F else W.SKM, paint=W.chain(own, W.scalp(h['hair'], V) if h['hair'] else None, *h['paint']), V=V, relief=(1.45 if F else 1.85) * k, even=.7 if F else .5)
    return h['name']
def body(sex, age, muscle, weight, tall, race, prop=.75, cup=.5, firm=.6, **d): return dict(gender=float(sex == 'M'), age=age, muscle=muscle, weight=weight, tall=tall, race=race, prop=prop, cup=cup, firm=firm, detail={k.replace('__', '/').replace('_', '-'): v for k, v in d.items()})
def under_band(V, name, deep=.055):
    """Skin just under a waistband: it stays, because one can look into the gap from above."""
    p = W.PARTS[name]; P = mh.fit(p.g, V)[np.unique(p.g['F'][p.f])]; Q = V[:mh.NBODY]
    a = np.arctan2(P[:, 0], P[:, 2] - P[:, 2].mean()); up = np.array([P[np.abs((a - q + np.pi) % (2 * np.pi) - np.pi) < .22, 1].max() for q in np.linspace(-np.pi, np.pi, 49)]); b = np.arctan2(Q[:, 0], Q[:, 2] - P[:, 2].mean())
    e = Q[:, 1] - np.interp(b, np.linspace(-np.pi, np.pi, 49), up); return np.nonzero((e > -deep) & (e < .09) & (np.abs(Q[:, 0]) < .24))[0]
# bones and features of every face, in words and strengths (see face.shape)
LOOK = dict(
    teo='cheek-bones .5 cheek-inner -.15 cheek-volume -.2 chin-triangle .3 chin-prominent .2 chin-height -.1 head-oval .4 nose-width1 -.25 nose-width2 -.1 nose-width3 -.2 nose-point-width -.15 nose-point .15 nose-hump .12 mouth-lowerlip-volume .35 mouth-upperlip-volume .3 mouth-cupidsbow .35 mouth-scale-horiz .1 mouth-angles .25 eye-scale .15 eye-corner2 .3 eye-eyefold .3 eyebrows-trans .1',
    binho='head-oval .4 head-scale-horiz -.2 cheek-bones .4 cheek-volume -.35 chin-height .2 chin-triangle .2 nose-width2 .3 nose-width3 .2 nose-flaring .3 nose-point-width .3 mouth-lowerlip-volume .4 mouth-upperlip-volume .4 mouth-scale-horiz .2 mouth-angles .35 eye-scale .25 eyebrows-trans .3 ear-wing .35',
    zefa='head-round .4 cheek-volume .45 nose-width2 .4 nose-width3 .35 nose-flaring .3 nose-point-width .35 neck-double .4 eye-bag .45 mouth-laugh-lines .4 mouth-lowerlip-volume .2 mouth-angles .35 eye-corner2 -.25 cheek-inner .2 ear-lobe .5 chin-width .15',
    kenji='head-square .3 head-round .25 cheek-bones .5 cheek-volume .15 chin-width .3 chin-prominent -.1 nose-width1 .2 nose-hump -.2 nose-scale-depth -.2 nose-point-width .2 eye-epicanthus .6 eye-height2 -.2 eye-bag .35 eyebrows-trans .25 mouth-upperlip-volume -.2 mouth-laugh-lines .25 mouth-angles .15 ear-lobe .3',
    iara='head-diamond .4 cheek-bones .6 cheek-volume -.15 chin-prominent .25 chin-width .15 nose-hump .25 nose-greek .15 nose-width2 .15 nose-scale-vert .1 mouth-upperlip-volume .3 mouth-lowerlip-volume .25 mouth-angles .15 eye-corner2 .35 eye-scale .1 eyebrows-angle .2',
    valadares='head-rectangular .5 head-scale-vert .2 nose-hump .55 nose-scale-vert .25 nose-point -.3 nose-width1 -.1 nose-scale-depth .3 cheek-bones .2 cheek-volume .1 cheek-inner -.3 chin-width .2 chin-cleft .3 chin-prominent .2 mouth-upperlip-volume -.4 mouth-lowerlip-volume -.25 mouth-angles -.2 mouth-laugh-lines .4 eye-bag .6 eye-height2 -.2 eyebrows-angle .3 neck-double .35 ear-lobe .5 ear-scale .2 forehead-scale-vert .3',
    brito='head-square .6 chin-width .5 chin-prominent .3 cheek-bones .25 nose-width1 .35 nose-width2 .3 nose-compression .3 nose-hump .25 nose-point-width .3 forehead-nubian .35 eyebrows-trans -.4 eyebrows-angle -.3 eye-scale -.2 neck-scale-horiz .4 mouth-upperlip-volume -.25 mouth-angles -.25 mouth-scale-horiz .15 ear-flap .3',
    cop_m='head-rectangular .3 chin-width .25 chin-cleft .4 nose-hump .3 nose-width1 -.1 cheek-volume -.2 cheek-bones .2 eyebrows-trans -.2 mouth-upperlip-volume -.15',
    cop_f='head-oval .3 cheek-bones .35 chin-triangle .2 nose-width2 .25 nose-point .15 mouth-lowerlip-volume .35 mouth-upperlip-volume .25 eye-scale .2 eyebrows-trans .15 mouth-angles .1',
    guard='head-square .35 chin-width .3 nose-width2 .4 nose-flaring .35 nose-point-width .3 mouth-scale-horiz .2 mouth-lowerlip-volume .3 eyebrows-trans -.25 cheek-bones .3 forehead-nubian .25 ear-wing -.2',
    p_beach='head-triangular .2 head-oval .2 nose-width3 -.15 nose-greek .3 chin-prominent .2 cheek-bones .3 mouth-angles .4 mouth-dimples .4 eyebrows-trans .1 eye-corner2 -.15',
    p_blouse='head-round .3 cheek-bones .4 cheek-volume .2 nose-width2 .35 nose-flaring .35 nose-point .2 mouth-lowerlip-volume .45 mouth-upperlip-volume .45 eye-scale .25 mouth-angles .35 chin-height -.2 forehead-scale-vert .2',
    p_crop='head-invertedtriangular .4 eye-scale .35 cheek-volume .15 nose-scale-vert -.25 nose-point .35 nose-width3 -.3 chin-triangle .4 mouth-scale-horiz -.1 mouth-lowerlip-volume .3 mouth-angles .25 eyebrows-trans .2 eye-corner2 .35',
    p_dress='head-rectangular .2 head-oval .3 nose-hump .25 nose-scale-vert .15 nose-width1 -.2 cheek-bones .3 cheek-volume -.25 chin-width -.2 chin-prominent .2 mouth-scale-horiz .2 mouth-upperlip-volume -.1 mouth-angles .2 eye-eyefold .3',
    p_eletrica='head-round .3 head-fat .2 cheek-volume .3 nose-width2 .3 nose-point-width .35 nose-volume .2 chin-width .2 neck-double .35 mouth-upperlip-volume -.2 mouth-angles .25 eye-bag .4 eyebrows-trans .1 eye-scale -.1 forehead-nubian .15 ear-wing .25',
    p_entrega='head-oval .3 head-scale-horiz -.1 cheek-bones .35 cheek-volume -.2 nose-width2 .25 nose-hump .2 nose-flaring .3 nose-point-width .15 chin-prominent .15 chin-width .1 mouth-angles -.45 mouth-lowerlip-volume .15 mouth-upperlip-volume -.15 eyebrows-angle -.45 eyebrows-trans -.35 eye-bag .55 eye-eyefold .2 ear-wing .2',
    p_florida='head-round .6 head-fat .3 cheek-volume .5 nose-width2 .4 nose-point-width .5 nose-volume .3 neck-double .6 chin-height -.25 mouth-upperlip-volume -.3 mouth-angles .3 eye-bag .4 ear-wing .2 eye-scale -.15',
    p_lady='head-oval .3 cheek-volume -.1 cheek-bones .25 nose-hump .2 nose-point -.2 neck-double .3 eye-bag .4 mouth-laugh-lines .4 mouth-upperlip-volume -.3 mouth-angles .3 eye-corner2 -.25 ear-lobe .5',
    p_moto='head-oval .2 nose-width2 .2 cheek-bones .2',
    p_office='head-oval .5 nose-width1 .1 nose-hump -.1 eye-epicanthus .4 cheek-volume .1 chin-triangle .2 mouth-lowerlip-volume .15 mouth-angles .2 eyebrows-trans .2 ear-wing .3',
    p_old='head-rectangular .3 cheek-volume -.5 cheek-inner -.3 nose-hump .5 nose-scale-vert .3 nose-point -.35 ear-scale .4 ear-lobe .7 eye-bag .6 eye-corner2 -.3 mouth-laugh-lines .5 mouth-upperlip-volume -.45 mouth-lowerlip-volume -.2 chin-prominent .25 neck-double .3 mouth-angles .15',
    p_run='head-diamond .3 cheek-bones .5 cheek-volume -.3 nose-width2 .25 nose-point .2 mouth-lowerlip-volume .35 mouth-upperlip-volume .4 chin-prominent .15 mouth-angles .2 eye-corner2 .4 eyebrows-angle .15',
    p_shirt='head-oval .3 chin-height .2 nose-width2 .15 nose-hump .3 nose-scale-depth .15 cheek-bones .2 eyebrows-trans -.15 eye-scale .1 mouth-scale-horiz .1 mouth-angles .15 ear-wing .15',
    p_suit='head-rectangular .35 head-scale-vert .15 nose-width2 .3 nose-flaring .25 nose-point-width .35 chin-width .2 mouth-lowerlip-volume .25 mouth-upperlip-volume .2 cheek-bones .35 cheek-volume -.15 eye-bag .3 forehead-scale-vert .25',
    p_tee='head-scale-horiz -.15 head-oval .3 ear-wing .45 nose-width2 .2 nose-point .15 cheek-volume -.3 chin-width -.2 chin-prominent -.15 mouth-lowerlip-volume .25 mouth-angles .25 eye-scale .2 eyebrows-trans .15',
    p_worker='head-square .45 chin-width .35 nose-width1 .2 nose-width2 .35 nose-compression .2 cheek-bones .3 eye-bag .35 mouth-laugh-lines .3 mouth-upperlip-volume .1 mouth-angles .15 eyebrows-trans -.3 eyebrows-angle .1 forehead-nubian .2',
    nando='head-rectangular .3 chin-width .2 chin-prominent .25 chin-cleft .35 cheek-bones .4 cheek-volume -.25 nose-width2 .15 nose-hump .15 nose-point-width .15 mouth-lowerlip-volume .25 mouth-scale-horiz .15 mouth-angles .25 mouth-dimples .3 eye-scale .05 eyebrows-trans -.15 forehead-nubian .1 ear-wing -.1')
def who(id, b, skin, wear, colours, top, brow=1, uneven=1., **k):
    """One character: body, head, clothes and colours."""
    F = b['gender'] < .5; b['detail'].update(face.shape(LOOK.get(id, ''), id, uneven)); skin = skull(id, b, skin, brow) if isinstance(skin, dict) else skin; CAST[id] = dict(body=b, skin=skin, wear=['eye', 'lash' if F else 'lashm', f'brow{brow}', *wear], slots=slots(*colours), top=top, **k)
S = lambda age, tone, sex, v='': f'{age}_{tone}skinned_{"female" if sex == "F" else "male"}_diffuse{v}'
G = gear

# ---------------------------------------------------------------- the crew
who('teo', body('F', 31, .66, .47, 1.70, (.25, .1, .65), .8, .42, .75),
    head('h_teo', S('young', 'light', 'F', 2), hair='ponytail01', dens=.95, bag=.12), ['ponytail01'], (0xbd8c6d, 0x2e1c13, 0xd8622a, 0x3a4a63, 0x6b4028, 0xe9e4da, 0x5a3a1e), 'jaqueta', extra=[lambda c: G.earrings(c), lambda c: G.watch(c)])
who('binho', body('M', 24, .58, .42, 1.76, (.85, 0, .15), .75),
    head('h_binho', S('young', 'dark', 'M'), 'M', 'afro01', [K.buzz(.95), K.beard('queixo', .8)], .76), ['tenis', 'jeans', 'corta', 'afro01'], (0x70503c, 0x241a15, 0x1f7f86, 0x23272f, 0xe9e6df, 0xf2c14e), 'jaqueta', brow=12,
    over={'jeans': {'tenis': .003}, 'corta': {'jeans': .008}}, shape={'afro01': closet.grown(.004, .002, .006)}, extra=[lambda c: G.curls(c, thick=.009), lambda c: G.collar(c, 'corta'), lambda c: G.sling(c, 'corta')])
who('nando', body('M', 33, .7, .46, 1.81, (.38, .07, .55), .8),
    head('h_nando', S('young', 'light', 'M', 3), 'M', 'short01', [K.buzz(.9, amount=.9), K.stubble(.5), K.beard('cheia', .75, .95, long=.0045)], .95, bag=.18, shade=.7), ['short01'], (0xa87a5c, 0x1d1410, 0x1f6f78, 0x2b303a, 0xf0eee9, 0xe9e4da, 0x3d2817), 'jaqueta', brow=12, snug={'short01': closet.fade(.55, .06)},
    extra=[lambda c: G.watch(c, tint=0x2a2c30), lambda c: G.necklace(c, 0, .012, tint=0xc9a24a)])
who('zefa', body('F', 67, .4, .66, 1.58, (.7, .1, .2), .6, .72, .25),
    head('h_zefa', S('old', 'dark', 'F'), 'F', 'coque', None, .76), ['mocassim', 'saia_longa', 'blusa_flor', 'coque'], (0x74523f, 0xb9b6b0, 0xc8443c, 0x2f4a5c, 0x4a3428, 0xf3d9a0), 'blusa', brow=6,
    over={'blusa_flor': {'saia_longa': .004}}, extra=[lambda c: G.bun(c), lambda c: G.glasses(c, tint=0x5a2f1f, h=.020), lambda c: G.earrings(c, 0, .0055, 0xf0e6d2), lambda c: G.necklace(c, -.004, .010, tint=0xe8dcc0, front=1.0, on=('blusa_flor',))])
who('kenji', body('M', 45, .62, .5, 1.68, (0, 1, 0), .6),
    head('h_kenji', S('middleage', 'light', 'M'), 'M', 'short04', K.stubble(.6), .76), ['boots', 'camiseta_obra', 'macacao', 'short04'], (0xbd9474, 0x14110f, 0xe6dcc4, 0x2f4d5e, 0x4a3426, 0x24344d), 'macacao', brow=4,
    hat=dict(), over={'macacao': {'camiseta_obra': .004}}, extra=[lambda c: G.cap(c, 'b_asa')])
who('iara', body('F', 39, .62, .48, 1.74, (.55, .1, .35), .8, .45, .7),
    head('h_iara', S('middleage', 'dark', 'F'), 'F', 'coque', None, .76), ['boots', 'camiseta', 'cargo', 'coque'], (0x82604a, 0x1c1410, 0x22324c, 0x26334a, 0x1b1a1a, 0xe8722a), 'uniforme', brow=2, snug={'camiseta': closet.tucked()}, over={'cargo': {'camiseta': .0025, 'boots': .003}},
    extra=[lambda c: G.bun(c, r=.034), lambda c: G.cargo(c, ('cargo',)), lambda c: G.safety(c, 'camiseta', 't_defesa_g', radio_=True), lambda c: G.sleevecrest(c, ('camiseta',), 'b_defesa'), lambda c: G.earrings(c), lambda c: G.watch(c)])
who('valadares', body('M', 58, .45, .66, 1.80, (0, 0, 1), .7),
    head('h_valadares', S('middleage', 'light', 'M', 2), 'M', 'short04', K.beard('bigode', 1.1, 1.), .76), ['sapato', 'calca_social', 'paleto', 'short04'], (0xd2a78c, 0xa8a49c, 0xefe8da, 0xe9e1d0, 0x7a4d2c, 0xa8322e, 0x5b7282), 'terno', brow=8,
    hat=dict(front=.060, side=.044, back=.030, ease=.001, top=.004), over={'calca_social': {'sapato': .003}, 'paleto': {'calca_social': .006}}, extra=[lambda c: G.fedora(c), lambda c: G.watch(c, tint=0xc9a24a)])
def armed(front, back, crest, cap=False, extra=()):
    """Everything that police and guards carry over T-shirt and trousers."""
    on = ('camiseta', 'cargo'); return dict(snug={'camiseta': closet.tucked()}, over={'cargo': {'camiseta': .0025, 'boots': .003}}, extra=[lambda c: G.cargo(c, ('cargo',)), lambda c: G.kit(c, on), lambda c: G.carrier(c, 'camiseta', front, back), lambda c: G.sleevecrest(c, ('camiseta',), crest), *([lambda c: G.cap(c, crest)] if cap else []), *extra])
who('brito', body('M', 42, .9, .6, 1.88, (.2, 0, .8), .75),
    head('h_brito', S('middleage', 'light', 'M'), 'M', None, [K.buzz(.9), K.beard('cheia', 1.2, .9), K.scar((-.052, .032), (-.036, -.012))], .76), ['boots', 'camiseta', 'cargo'], (0xb98d72, 0x1d1613, 0x26282d, 0x1f2125, 0x151414, 0x1b1d21, 0x4c5b52), 'tatico', brow=12, gloves=0x17181a, **armed('t_escudo', 't_escudo_g', 'b_escudo'))

# ---------------------------------------------------------------- police and private guards
who('cop_m', body('M', 34, .7, .52, 1.80, (.3, 0, .7), .75), head('h_cop_m', S('young', 'light', 'M'), 'M', None, [K.buzz(.9), K.stubble(.3)]), ['boots', 'camiseta', 'cargo'], (0xbf9276, 0x1c1512, 0x8495a6, 0x232b38, 0x161515, 0x1d2836), 'uniforme', brow=5, hat=dict(), **armed('t_policia', 't_policia_g', 'b_policia', True, [lambda c: G.glasses(c, True, .0265, .0205, 2.4, 0xb59a5a, .0011, metal=.6, tear=1.)]))
who('cop_f', body('F', 30, .66, .47, 1.69, (.6, 0, .4), .8, .45, .7), head('h_cop_f', S('young', 'dark', 'F'), 'F', 'coque'), ['boots', 'camiseta', 'cargo', 'coque'], (0x855f48, 0x17110e, 0x8495a6, 0x232b38, 0x161515, 0x1d2836), 'uniforme', brow=1, hat=dict(), **armed('t_policia', 't_policia_g', 'b_policia', True, [lambda c: G.bun(c, r=.031)]))
who('guard', body('M', 29, .74, .55, 1.84, (.55, 0, .45), .7), head('h_guard', S('young', 'dark', 'M'), 'M', None, [K.buzz(.9), K.beard('cavanhaque', .9)]), ['boots', 'camiseta', 'cargo'], (0x8a6550, 0x14100e, 0x2a2c31, 0x202226, 0x151414, 0x1a1c20), 'tatico', brow=12, hat=dict(), **armed('t_escudo', 't_escudo_g', 'b_escudo', True))

# ---------------------------------------------------------------- people in the streets
who('p_beach', body('M', 26, .72, .4, 1.79, (.3, 0, .7), .85), head('h_beach', S('young', 'light', 'M', 3), 'M', 'short01', K.stubble(.3)), ['bermuda_flor', 'short01'], (0xc4977a, 0x33231a, 0xe8503f, 0x2aa3a8, 0x2c2e33, 0xf08a3c), 'nu', brow=4, bare=[lambda V: under_band(V, 'bermuda_flor')], snug={'bermuda_flor': lambda P, J: .75 * K.step(J['hips'][1] - .03, J['hips'][1] + .08, P[:, 1])}, extra=[lambda c: G.sandals(c)])
who('p_blouse', body('F', 28, .5, .52, 1.66, (.9, 0, .1), .75, .6, .7), head('h_blouse', S('young', 'dark', 'F'), 'F', 'afro01', K.buzz(.95)), ['tenis', 'jeans_f', 'baby', 'afro01'], (0x684a38, 0x261b16, 0xf0b63c, 0x3b5478, 0xf0eee9, 0xe6573f), 'camiseta', brow=2, over={'jeans_f': {'tenis': .003}, 'baby': {'jeans_f': .005}}, shape={'afro01': closet.grown(.028, .018, .011)}, extra=[lambda c: G.curls(c, thick=.015), lambda c: G.earrings(c, .016)])
who('p_crop', body('F', 22, .55, .44, 1.65, (.15, .25, .6), .85, .5, .8), head('h_crop', S('young', 'light', 'F', 3), 'F', 'long01', K.freckles()), ['tenis', 'meia', 'short_jeans', 'top', 'long01'], (0xc4977a, 0x33231a, 0xf2efe8, 0x3b5478, 0xf0eee9, 0xe0708a), 'top', brow=1, bare=[lambda V: under_band(V, 'short_jeans')], extra=[lambda c: G.earrings(c, .013)])
who('p_dress', body('F', 33, .48, .5, 1.66, (.05, .05, .9), .75, .58, .65), head('h_dress', S('young', 'light', 'F'), 'F', 'ponytail01', K.makeup((1.12, .62, .62), .7, .4)), ['regata', 'saia_flor', 'ponytail01'], (0xd6ab90, 0x5d3f27, 0x2a9d8f, 0x2a9d8f, 0x8a5a3b, 0xe76f51), 'vestido', brow=1, over={'saia_flor': {}}, extra=[lambda c: G.sandals(c, strap=None), lambda c: G.earrings(c, .011)])
who('p_eletrica', body('M', 47, .6, .64, 1.73, (.3, .05, .65), .62), head('h_eletrica', S('middleage', 'light', 'M'), 'M', None, [K.buzz(.8), K.stubble(.35), K.beard('bigode', 1.2, .95)]), ['boots', 'camiseta', 'cargo'], (0xa87a5e, 0x2a211b, 0x5b2a86, 0x4b4e57, 0x3a2c22, 0xf3f1ea), 'uniforme', brow=8, gloves=0xc8641e, hat=dict(front=.064, side=.054, back=.044, ease=.015, top=.036, p=(.66, .92)), snug={'camiseta': closet.tucked()}, over={'cargo': {'camiseta': .0025, 'boots': .003}},
    extra=[lambda c: G.cargo(c, ('cargo',)), lambda c: G.kit(c, ('camiseta', 'cargo'), gun=False), lambda c: G.safety(c, 'camiseta', 't_elen_g'), lambda c: G.sleevecrest(c, ('camiseta',), 'b_elen'), lambda c: G.hardhat(c)])
who('p_entrega', body('M', 28, .55, .5, 1.76, (.4, .05, .55), .7), head('h_entrega', S('young', 'light', 'M', 2), 'M', None, [K.buzz(.9), K.beard('cavanhaque', .9)]), ['tenis', 'meia', 'bermuda', 'tee'], (0xb07f60, 0x1c1512, 0xffe01b, 0x28304e, 0x23211f, 0x28316e), 'camiseta', brow=12, hat=dict(), over={'tee': {'bermuda': .007}},
    extra=[lambda c: G.cap(c, 'b_caixa'), lambda c: G.crested(c, 'tee', 't_caixa_g', 'b_caixa'), lambda c: G.pochete(c, 'tee'), lambda c: G.watch(c)])
who('p_florida', body('M', 51, .48, .78, 1.74, (0, 0, 1), .6), head('h_florida', S('middleage', 'light', 'M', 2), 'M', 'short04', [K.stubble(.35), K.beard('bigode', 1.15)]), ['bermuda', 'florida', 'short04'], (0xd6a98e, 0x4a3524, 0x355fa8, 0xd8c9a6, 0x4a3428, 0xf2703c), 'camisa', brow=8, over={'florida': {'bermuda': .008}}, extra=[lambda c: G.sandals(c), lambda c: G.glasses(c, True, .026, .021, 2.4, 0x6b4a2a), lambda c: G.watch(c)])
who('p_lady', body('F', 62, .4, .6, 1.59, (.1, .05, .85), .65, .65, .3), head('h_lady', S('old', 'light', 'F'), 'F', 'short01', K.makeup((1.15, .55, .55), .55, .3)), ['mocassim', 'saia_lapis', 'blusa', 'short01'], (0xd6ab92, 0xb9b6b0, 0x7a5ba0, 0x3d4350, 0x2a2524, 0xf2efe8), 'blusa', brow=6, over={'blusa': {'saia_lapis': .005}}, extra=[lambda c: G.glasses(c, tint=0x7a2f3a, h=.017, p=2.6), lambda c: G.necklace(c, 0, .008, tint=0xf0ead8), lambda c: G.earrings(c, 0, .0045, 0xf0ead8)])
who('p_moto', body('M', 28, .62, .46, 1.77, (.5, 0, .5), .75), 'h_guard', ['boots', 'jeans', 'undershirt', 'jacket'], (0x9c745a, 0x1c1512, 0x2a2c30, 0x2a2f3a, 0x1c1a19, 0xc9302c), 'jaqueta', brow=5, gloves=0x1a1b1e, kinds={'undershirt': W.PROP}, tints={'undershirt': (.86, .85, .82)}, snug={'jacket': .25}, over={'jeans': {'boots': .003}, 'undershirt': {'jeans': .004}, 'jacket': {'undershirt': .004, 'jeans': .007}}, extra=[lambda c: G.helmet(c)])
who('p_office', body('M', 36, .45, .5, 1.75, (0, .55, .45), .7), head('h_office', S('young', 'light', 'M', 2), 'M', 'short04'), ['sapato', 'social', 'calca_social', 'short04'], (0xcda488, 0x1c1512, 0xf1efe9, 0x2a2f3a, 0x1d1917, 0x2f7f86), 'social', brow=4, snug={'social': closet.tucked(.08, .20, .85)}, over={'calca_social': {'sapato': .003, 'social': .0025}}, extra=[lambda c: G.belt(c, ('social', 'calca_social'), .068, .0145, .0025, 0x2a1c14, 0xa9adb0), lambda c: G.glasses(c), lambda c: G.badge(c, 'social')])
who('p_old', body('M', 73, .3, .45, 1.69, (.3, 0, .7), .55), head('h_old', S('old', 'light', 'M'), 'M', None, [K.buzz(1., .004, amount=.8), K.beard('bigode', 1.1, 1.)]), ['sapato', 'calca_social', 'camisa'], (0xc4977c, 0xd2cfc9, 0xe9e2d0, 0x6b6456, 0x5a4030, 0x7a6a50), 'camisa', brow=9, hat=dict(front=.056, side=.044, back=.026, top=.013, puff=.10, p=(.60, .92), lean=0.), over={'calca_social': {'sapato': .003}, 'camisa': {'calca_social': .006}}, extra=[lambda c: G.flatcap(c), lambda c: G.glasses(c, tint=0x2a2523, h=.019)])
who('p_run', body('F', 29, .74, .38, 1.69, (.7, 0, .3), .9, .42, .8), head('h_run', S('young', 'dark', 'F'), 'F', 'ponytail01'), ['tenis', 'legging', 'top_corrida', 'ponytail01'], (0x835d47, 0x1c1512, 0xf0785a, 0x2d3340, 0xf0eee9, 0xf4c02f), 'corrida', brow=2, snug={'top_corrida': .5}, over={'top_corrida': {'legging': .004}}, extra=[lambda c: G.watch(c)])
who('p_shirt', body('M', 31, .56, .5, 1.77, (.35, .1, .55), .7), head('h_shirt', S('young', 'light', 'M', 2), 'M', 'short01', K.beard('cheia', .8)), ['boots', 'jeans', 'xadrez', 'short01'], (0xb48568, 0x261a14, 0x3c5a8c, 0x2b3e5c, 0x5a4030, 0xe9e2d0), 'camisa', brow=12, over={'jeans': {'boots': .003}, 'xadrez': {'jeans': .007}})
who('p_suit', body('M', 44, .55, .54, 1.81, (.85, 0, .15), .75), head('h_suit', S('middleage', 'dark', 'M'), 'M', None, K.buzz(.9)), ['sapato', 'calca_social', 'paleto'], (0x5c4334, 0x14100e, 0x2a2f3a, 0x2a2f3a, 0x1d1917, 0x9b3d57), 'terno', brow=4, over={'calca_social': {'sapato': .003}, 'paleto': {'calca_social': .006}}, extra=[lambda c: G.watch(c, tint=0xc0c4c8)])
who('p_tee', body('M', 22, .5, .44, 1.75, (.5, .05, .45), .75), head('h_tee', S('young', 'dark', 'M'), 'M', 'short01'), ['tenis', 'meia', 'bermuda', 'tee_onda', 'short01'], (0x9a7359, 0x1c1512, 0x2f7f86, 0x4a4f58, 0xf0eee9, 0xe9e4da), 'camiseta', brow=5, over={'tee_onda': {'bermuda': .007}})
who('p_worker', body('M', 39, .78, .58, 1.76, (.5, 0, .5), .65), head('h_worker', S('middleage', 'dark', 'M'), 'M', None, [K.buzz(.9), K.stubble(.8)]), ['boots', 'jeans', 'tee'], (0x855f49, 0x1c1512, 0x3c5f8c, 0x33302e, 0x6b4a2c, 0xf5b52e), 'obra', brow=12, hat=dict(front=.064, side=.054, back=.044, ease=.015, top=.036, p=(.66, .92)), over={'jeans': {'boots': .003}, 'tee': {'jeans': .006}}, extra=[lambda c: G.safety(c, 'tee'), lambda c: G.hardhat(c)])

# ---------------------------------------------------------------- the wardrobe of the two heroes
# Four layers: shoes, trousers, top, vest. Every garment is a file of its own (`teo.xadrez`) with the skin that only it leaves in sight, and is built outside everything that may lie under it.
HEROIS = ('teo', 'nando'); CAMADAS = ('pe', 'calca', 'blusa', 'colete')
PADRAO = dict(teo=dict(pe='botina', calca='jeans', blusa='jaqueta'), nando=dict(pe='tenis', calca='jeans', blusa='jaqueta'))
GUARDA = {}
def ombro(base, k=.72):
    """Slack taken in: `base` everywhere, more on the shoulders, where a sleeve cut for raised arms would stand off like a pad."""
    return lambda P, J: base + (k - base) * step(.105, .165, np.abs(P[:, 0])) * step(J['armL'][1] - .20, J['armL'][1] - .08, P[:, 1])
def roupa(camada, name, wear, quem='teo nando', **k):
    """`wear`: garments of closet.py; anything may differ between the two: dict(teo=..., nando=...)."""
    for h in quem.split(): GUARDA[h, name] = dict(camada=camada, **{a: b[h] if isinstance(b, dict) and h in b else b for a, b in dict(k, wear=wear).items()})
f = lambda fn, *a, **k: [lambda c: fn(c, *a, **k)]
# shoes. `cano`: a tall boot also comes with a short shaft, for under long trousers
roupa('pe', 'botina', ['boots']); roupa('pe', 'tenis', ['tenis', 'meia']); roupa('pe', 'botina_c', ['boots'], corta=.118); roupa('pe', 'tenis_c', ['tenis', 'meia'], corta=.128); # _c: what long trousers leave to be seen, so that nothing comes through them
roupa('pe', 'sapato', dict(teo=['mocassim'], nando=['sapato']), pele=True); roupa('pe', 'chinelo', [], extra=f(G.sandals), descalco=.012, pele=True)
for n in ('texana', 'galocha'): roupa('pe', n, [], extra=f(G.bota, n)); roupa('pe', n + '_c', [], extra=f(G.bota, n, curto=True))
# trousers. `justa`: goes into the boot instead of over it
roupa('calca', 'jeans', dict(teo=['jeans_f'], nando=['jeans'])); roupa('calca', 'cargo', ['cargo'], extra=f(G.cargo, ('cargo',))); roupa('calca', 'legging', ['legging'], 'teo', justa=True); roupa('calca', 'short', ['short_jeans'], 'teo', curta=True)
roupa('calca', 'bermuda', ['bermuda'], curta=True); roupa('calca', 'praia', ['bermuda_flor'], 'nando', curta=True, snug={'bermuda_flor': .35}); roupa('calca', 'social', ['calca_social'])
# tops
roupa('blusa', 'jaqueta', ['undershirt', 'jacket'], grossa=True, snug=dict(teo={'jacket': .45, 'undershirt': .5}, nando={'jacket': .3}), kinds=dict(teo={}, nando={'undershirt': W.PROP}), tints=dict(teo={}, nando={'undershirt': (.86, .85, .82)}), gap={'undershirt': .004, 'jacket': .007}, sobre={'jacket': {'undershirt': .004}})
roupa('blusa', 'camisa', ['tee'], molde='tee', snug=dict(teo={'tee': ombro(.45)}, nando={'tee': ombro(.2, .6)})) # the pattern is painted by the game (src/gfx/camisas.ts)
roupa('blusa', 'xadrez', ['xadrez'], snug=dict(teo={'xadrez': ombro(.42)}, nando={'xadrez': ombro(.12, .5)})); roupa('blusa', 'florida', ['florida'], snug=dict(teo={'florida': ombro(.38)}, nando={'florida': ombro(.05, .5)}))
roupa('blusa', 'corta', ['corta'], grossa=True, snug=dict(teo={'corta': ombro(.35, .6)}, nando={'corta': ombro(0., .4)}), gap={'corta': .008}, extra=f(G.collar, 'corta')); roupa('blusa', 'regata', dict(teo=['regata_f'], nando=['regata_m']), snug=dict(teo={'regata_f': .45}, nando={'regata_m': .4}))
roupa('blusa', 'baby', ['baby'], 'teo', snug={'baby': ombro(.4)}); roupa('blusa', 'top', ['top'], 'teo', snug={'top': ombro(.35)}); roupa('blusa', 'listrada', ['camisa'], 'nando', snug={'camisa': ombro(.05, .5)}); roupa('blusa', 'terno', ['paleto'], grossa=True, snug=dict(teo={'paleto': .4}, nando={}))
# vests, cut to fit over a shirt or over a jacket
for n in ('leve', 'tatico', 'pesado'): roupa('colete', n, [], extra=f(G.colete, n)); roupa('colete', n + '_g', [], extra=f(G.colete, n, grosso=True))
def veste(id, name=None):
    """What to build for a hero: the recipe, the garments that belong to the file, those that only give shape to what lies over them, and those that throw no shade on it."""
    R = CAST[id]; r = GUARDA[id, name] if name else None; cam = r['camada'] if r else None; mine = lambda k: [q for (h, _), q in GUARDA.items() if h == id and q['camada'] == k]; own = list(r['wear']) if r else []; over = {n: dict(v) for n, v in (r or {}).get('sobre', {}).items()}; ghosts = []; std = {k: GUARDA[id, n] for k, n in PADRAO[id].items() if k != cam}
    if cam == 'pe': ghosts = ['legging'] if id == 'teo' and not r.get('corta') else []; over.update({n: {g: .0016 for g in ghosts} for n in own if n in ('boots',)})
    if cam == 'calca' and r.get('justa'): ghosts = ['meia']; over.update({n: {'meia': .0044} for n in own})
    elif cam == 'calca': ghosts = [n for q in mine('pe') for n in q['wear']] + ['texana_c', 'galocha_c']; over.update({n: {g: .0085 if g == 'boots' else .0035 for g in ghosts} for n in own})
    if cam == 'blusa': ghosts = [n for q in mine('calca') for n in q['wear']]; over.update({n: {**{g: r.get('gap', {}).get(n, .005) for g in ghosts}, **over.get(n, {})} for n in own})
    if cam == 'colete': ghosts = [n for q in mine('blusa') if name.endswith('_g') or not q.get('grossa') for n in q['wear']]
    wear = [n for k in CAMADAS for n in (own if k == cam else [w for w in std[k]['wear']] if k in std else [])]; wear = [g for g in ghosts if g not in wear] + wear; join = lambda key: {a: b for q in [*std.values(), *([r] if r else [])] for a, b in q.get(key, {}).items()}; sob = {'jacket': {'undershirt': .004, 'jeans_f': .007, 'jeans': .007}, 'undershirt': {'jeans_f': .004, 'jeans': .004}} if cam != 'blusa' else {}; base = R['wear']; i = next((i for i, n in enumerate(base) if n in W.PARTS and W.PARTS[n].group == 'hair' and not n.startswith('brow')), len(base))
    return {**R, 'wear': [n for n in base if n not in wear], 'veste': wear, 'snug': {**R.get('snug', {}), **join('snug')}, 'kinds': {**R.get('kinds', {}), **join('kinds')}, 'tints': {**R.get('tints', {}), **join('tints')}, 'over': {**R.get('over', {}), **{k: v for k, v in sob.items()}, **over}, 'extra': (r or {}).get('extra', []) if r else R.get('extra', [])}, dict(camada=cam, own=set(own), fantasmas=set(ghosts), claras={'pe': {'calca', 'blusa'}, 'calca': {'blusa', 'pe'}, 'colete': {'blusa'}}.get(cam, set()), std={n: k for k, q in std.items() for n in q['wear']}, r=r or {})
