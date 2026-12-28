"""What advertising hangs on (a light with a negative reach throws light but shows no halo): the big billboard by the road, the screen of light on its pole, and the street clock with a lit poster on each side. The pictures themselves are not here: see public/anuncios and src/game/anuncios.ts."""
import math
from comum import *
import arch
from arch import Face

AC = Mat('3b4046', .5, .6); AC2 = Mat('565d64', .45, .6); PRT = Mat('16181b', .45, .3); INOX = Mat('b9c0c5', .28, .8); CC = Mat('b7b2a8', .9); LUZ = Mat('fff3d6', .2, 0, 'lamp')


def outdoor(L):
    """The Brazilian billboard: nine metres by four and a half of paper on two steel posts, a catwalk below, four lamps on arms, a second face for those who come the other way."""
    P = Prefab(9.6, 2.4, 9.4, seed=701); b = P.b; B0 = L == 0; W, H, z0 = 9.0, 4.5, 4.4
    for x in (-2.9, 2.9): b.tube([(x, 0, 0), (x, 0, z0 + H)], .22, AC, 14 if B0 else 6); b.box((x, 0, .14), (.95, .95, .28), CC, .03 if B0 else 0, 1); P.solid(x, 0, 0, .5, .5, z0 + H)
    P.solid(0, 0, z0 - .2, W + .3, .9, H + .4)
    for s in (-1, 1):
        F = Face(b, (-W / 2 * s, -.36 * s, z0), (s, 0, 0), L)
        F.box(0, 0, W, H, -.10, 0, Mat('e8e6df', .7)); P.sign(F, 0, 0, W, H, .012, 'anuncio')
        if L < 2:
            for q in ((-.12, -.12, W + .12, 0), (-.12, H, W + .12, H + .12), (-.12, 0, 0, H), (W, 0, W + .12, H)): F.box(*q, -.12, .07, AC2)
        if B0:
            F.box(-.05, -.42, W + .05, -.36, .1, .95, AC2, costas=True); [b.tube([F.p(u, -.40, .95), F.p(u, .62, .95)], .022, AC2, 5) for u in np.linspace(.1, W - .1, 8)]; [b.tube([F.p(.1, z, .95), F.p(W - .1, z, .95)], .022, AC2, 5) for z in (.62, .1)]
            for u in (1.1, 3.4, 5.6, 7.9): b.tube([F.p(u, -.36, .5), F.p(u, -.30, 1.35)], .03, AC, 5); F.box(u - .26, -.34, u + .26, -.12, 1.28, 1.52, PRT, costas=True); F.rect(u - .22, -.13, u + .22, -.12, LUZ, 1.4)
        P.light(tuple(F.p(W / 2, 1.6, 1.8)), 'fff2dc', -12)
    if B0: b.tube([(3.35, .1, .3), (3.35, .1, z0 - .4)], .03, AC2, 5); b.tube([(3.75, .1, .3), (3.75, .1, z0 - .4)], .03, AC2, 5); [b.tube([(3.35, .1, z), (3.75, .1, z)], .018, AC2, 4) for z in np.arange(.5, z0 - .4, .34)]
    return P


def telao(L):
    """A screen of light emitting diodes on one stout pole: six metres and a half by three and a quarter, deep black frame, a visor against the sun, cooling slots behind."""
    P = Prefab(6.9, 1.4, 9.2, seed=702); b = P.b; B0 = L == 0; W, H, z0 = 6.5, 3.25, 5.3; n = 20 if B0 else 8
    b.revolve([(.62, 0), (.62, .16), (.40, .30), (.36, .5), (.34, z0 - .14)], AC, n, 'z', (0, .10, 0)); b.box((0, .1, .06), (1.7, 1.7, .12), CC); P.solid(0, .1, 0, .8, .8, z0 + 1); P.solid(0, .1, z0 - .1, W + .3, .9, H + .3)
    b.box((0, .12, z0 + H / 2), (W + .30, .62, H + .30), PRT, .05 if B0 else 0, 1); F = Face(b, (-W / 2, -.19, z0), (1, 0, 0), L); F.rect(0, 0, W, H, Mat('0a0b0d', .35), .004); P.sign(F, 0, 0, W, H, .012, 'telao')
    if L < 2:
        F.box(-.15, H + .13, W + .15, H + .20, 0, .42, PRT, costas=True); G = Face(b, (W / 2, .43, z0), (-1, 0, 0), L); [G.box(.4, z, W - .4, z + .10, 0, .03, AC2) for z in np.arange(.4, H - .3, .34 if B0 else .9)]; b.box((0, .12, z0 - .30), (1.9, .5, .35), AC)
    if B0: b.box((0, -.215, z0 - .06), (1.0, .02, .07), INOX); b.tube([(.36, .1, 1.0), (.36, .1, 2.2)], .05, AC2, 6); b.box((.40, .1, 1.5), (.10, .34, .5), AC2)
    P.light((0, -2.2, z0 + 1.0), 'cfe0ff', -13); return P


def relogio(L):
    """The street clock of Brazilian pavements: time above, a lit poster on both sides below."""
    P = Prefab(1.5, .62, 4.3, seed=703); b = P.b; B0 = L == 0; W, H, z0 = 1.16, 1.74, .95
    b.box((0, 0, .10), (1.4, .60, .20), CC, .03 if B0 else 0, 1); b.box((0, 0, .55), (.62, .20, .80), AC); b.box((0, 0, z0 + H / 2), (W + .18, .26, H + .18), AC2, .05 if B0 else 0, 2 if B0 else 1); b.box((0, 0, z0 + H + .34), (.18, .16, .55), AC); b.box((0, 0, z0 + H + .92), (1.30, .30, .72), PRT, .06 if B0 else 0, 2 if B0 else 1); P.solid(0, 0, 0, 1.3, .4, 4.2)
    for s in (-1, 1): F = Face(b, (-W / 2 * s, -.131 * s, z0), (s, 0, 0), L); F.rect(0, 0, W, H, Mat('f2f0ea', .4), .002); P.sign(F, 0, 0, W, H, .010, 'mub'); G = Face(b, (-.58 * s, -.152 * s, z0 + H + .60), (s, 0, 0), L); G.rect(0, 0, 1.16, .60, Mat('0b0c0e', .3), .002); P.sign(G, .04, .05, 1.12, .55, .010, 'hora'); P.light(tuple(F.p(W / 2, .9, .9)), 'f2f6ff', -5)
    return P


REG = dict(outdoor_p=outdoor, telao_a=telao, relog_mub=relogio)
if __name__ == '__main__': arch.run(REG)
