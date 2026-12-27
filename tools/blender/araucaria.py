"""Araucaria angustifolia, the pine of the southern highlands, modelled after one tree seen from its four sides: the place of every tuft of the crown, of every burl of the trunk and of the lone branch below the crown was measured on that picture. An old one and a young one, which still has the shape of a cone, grow from the same parts.
Usage: araucaria.py --folhas   draws the leaves (Cycles) into assets-src/araucaria/, for leaves.py to put into the atlas"""
import math, os, sys
import numpy as np
from flora import *

HB = 712. # height of the tree on the picture, pixels: everything below is measured in them, x to the right of the front view, y away from it
COPA = np.array([(-8,-98,670,28),(8,44,690,28),(-58,34,690,28),(58,-12,693,28),(2,-44,694,27),(-14,112,674,28),(96,-34,685,28),(-112,-42,676,28),(46,96,680,27),(-34,-26,688,20),(47,-60,684,30),(-34,99,684,20),(44,16,683,30),(70,15,681,30),(-34,-60,678,30),(-58,-6,678,20),(71,-42,677,30),(-87,14,677,30),(-87,-50,677,30),(-33,15,677,30),(-89,-17,675,30),(-86,58,675,20),(37,58,674,20),(130,-88,674,20),(130,-122,674,20),(50,-124,674,20),(12,-1,672,30),(-94,-79,669,30),(-9,57,668,20),(-96,95,668,30),(24,96,668,30),(-98,-110,666,30),(24,-108,666,30),(26,-43,665,20),(74,54,664,30),(79,-114,664,30),(76,95,664,30),(-105,34,663,30),(-38,-123,662,20),(-38,73,662,20),(-120,-89,662,30),(-38,132,660,20),(-115,64,660,30),(177,40,659,20),(26,132,658,20),(100,-138,657,20),(27,-139,657,20),(114,98,657,30),(116,7,656,30),(-123,95,655,30),(-104,121,652,30),(-124,-119,651,30),(119,38,651,30),(133,122,650,30),(-95,-133,649,20),(128,69,649,30),(112,-77,648,20),(-131,125,647,30),(-131,40,646,30),(163,69,645,30),(163,12,645,30),(-144,8,639,30),(113,140,638,20),(134,-127,637,20),(-170,38,635,30),(-170,70,634,30),(-161,56,621,28),(177,-2,621,20),(-165,-132,620,30),(-166,140,606,28),(-176,38,599,27),(-158,-62,567,27),(-150,-20,585,22),(-120,96,545,21),(-86,-96,543,24),(-112,-84,567,24),(-60,-140,577,25),(-92,60,585,22),(176,18,559,27),(172,62,601,26),(168,-46,621,25),(150,96,589,25),(112,140,577,29),(48,-78,533,17),(44,104,565,24),(104,-128,575,20),(64,-60,593,18),(10,152,599,24),(-30,120,589,19),(126,-96,605,24),(-20,-158,613,26),(70,-146,619,24)], float)
SOL = np.array([(78, 4, 490, 19), (103, 24, 477, 23), (98, 40, 471, 18)], float); TRONCO = [(-16, 30.), (0, 27.), (12, 21.4), (32, 17.4), (62, 15.2), (112, 14.), (212, 13.), (312, 11.4), (412, 10.3), (487, 10.), (510, 9.2), (562, 7.), (604, 4.4), (622, 2.4)]
NOS = [(225, 430, 5.4), (20, 389, 5.0), (212, 352, 5.6), (45, 297, 5.4), (170, 503, 6.2), (300, 468, 4.6), (110, 446, 4.2), (330, 330, 4.4), (140, 262, 4.6), (260, 214, 4.8), (75, 178, 4.2)] # degrees, height, radius
CASCA = [Mat(c, .95, 0, 'trunk') for c in ('78706a', '716963', '7f7770', '6b645e', '7e7264')]; RAMO = [Mat(c, .95, 0, 'trunk') for c in ('83765a', '766a52', '8f8260')]
# where each drawing is in the strip of the atlas, pixels of 1024 x 512
R_ = dict(frente=(0, 0, 512, 256), lado=(0, 256, 512, 512), tufo=(512, 0, 768, 256), rosa=(768, 0, 1024, 256), cima=(512, 256, 768, 512), dedo=(768, 256, 896, 512), jovem=(896, 256, 1024, 512)); JAN = dict(copa=(222., 111., 606.), tufo=1.18, rosa=1.14) # half width and half height of the crown window, its middle; half windows of a tuft, in radii


def esqueleto(v=0, seed=5):
    """Trunk, branches and tufts of the grown tree (0) or of the old one (1), in pixels of the picture."""
    rg = np.random.default_rng(seed + v); T = COPA.copy(); T[:, 2] = np.minimum(T[:, 2], 713 - .99 * T[:, 3]); T[:, :2] *= np.minimum(1, 186 / np.hypot(T[:, 0], T[:, 1]))[:, None]; S = [SOL.copy()]; tr = [list(q) for q in TRONCO]
    if v == 1: # wider and flatter, fewer branches below, a second lone branch
        a = 2.4; c, s = math.cos(a), math.sin(a); T = T[(T[:, 2] > 598) | (rg.random(len(T)) < .45)]; T[:, :2] = T[:, :2] @ np.array([[c, s], [-s, c]]) * 1.13 + rg.normal(0, 7, (len(T), 2)); T[:, 2] = 690 - (690 - T[:, 2]) * .74 + rg.normal(0, 4, len(T)); T[:, 3] *= 1.03; q = SOL.copy(); q[:, :2] = q[:, :2] @ np.array([[-.9, .43], [-.43, -.9]]) * .82; q[:, 2] -= 74; S = [SOL * (1, 1, 1, 1) + (0, 0, 12, 0), q]; tr = [[z, r * 1.12] for z, r in TRONCO]
    f = np.degrees(np.arctan2(T[:, 2] - 562, np.hypot(T[:, 0], T[:, 1]))); base = 526 + 84 * np.clip((f + 10) / 78, 0, 1) + rg.uniform(-6, 6, len(T)); ram, tuf = [], []; livre = np.ones(len(T), bool); az = np.arctan2(T[:, 1], T[:, 0]); r = np.hypot(T[:, 0], T[:, 1])
    def bez(P, n): t = np.linspace(0, 1, n)[:, None]; return (1 - t) ** 3 * P[0] + 3 * (1 - t) ** 2 * t * P[1] + 3 * (1 - t) * t * t * P[2] + t ** 3 * P[3]
    for i in np.argsort(-r - .3 * T[:, 3]):
        if not livre[i]: continue
        livre[i] = False; p = T[i, :3]; d = np.array((math.cos(az[i]), math.sin(az[i]), 0)); up = np.array((0, 0, 1.)); el = math.radians(np.clip(30 + f[i] * .75, 34, 84)); ax = d * math.cos(el) + up * math.sin(el); b0 = np.array((0, 0, base[i])); l = np.linalg.norm(p - b0); P = [b0, b0 + d * r[i] * .46 + up * (-.05 * r[i] + .10 * (p[2] - base[i])), p - ax * l * .34, p]; path = bez(P, 9); g = 1.9 + 1.5 * min(1, l / 190); ram.append((path, g, 1.35)); tuf.append((p, ax, T[i, 3])); viz = [j for j in np.where(livre)[0] if np.linalg.norm(T[j, :3] - p) < 64 and abs((az[j] - az[i] + math.pi) % (2 * math.pi) - math.pi) < .75]
        for j in sorted(viz, key=lambda j: np.linalg.norm(T[j, :3] - p))[:2]:
            livre[j] = False; q = T[j, :3]; k = 5 if rg.random() < .5 else 6; a_ = path[k]; m = np.linalg.norm(q - a_); dj = q - a_; dj[2] = 0; dj = dj / (np.linalg.norm(dj) + 1e-6); e2 = math.radians(rg.uniform(44, 70)); bx = dj * math.cos(e2) + up * math.sin(e2); ram.append((bez([a_, a_ + (path[k + 1] - path[k - 1]) / np.linalg.norm(path[k + 1] - path[k - 1]) * m * .3, q - bx * m * .36, q], 6), 1.6, 1.05)); tuf.append((q, bx, T[j, 3]))
    sol = []
    for Q in S: # the lone branch: up out of the trunk, down, and up again at its end
        d = Q[1, :2] / np.linalg.norm(Q[1, :2]); n = np.array((-d[1], d[0])); L_ = np.linalg.norm(Q[1, :2]); z = Q[1, 2]; P = [np.array((*(d * a + n * b_), z + c)) for a, b_, c in ((4, 0, -6), (15, 1, 6), (30, 2, 10), (44, 1, 7), (56, -1, -3), (66, -2, -12), (76, -2, -14), (88, -1, -9), (L_ - 3, 0, -4))]; P = [np.array((q[0] * L_ / 105, q[1] * L_ / 105, q[2])) for q in P]; sol.append((np.array(P), 3.6, 1.9)); sol.append((np.array([P[6], (P[6] + Q[0, :3]) / 2 + (0, 0, -3), Q[0, :3]]), 1.7, 1.2)); sol.append((np.array([P[7], (P[7] + Q[2, :3]) / 2, Q[2, :3]]), 1.6, 1.1))
        for q, e in zip(Q, (72, 38, 24)): a = math.radians(e); tuf.append((q[:3], np.array((d[0] * math.cos(a), d[1] * math.cos(a), math.sin(a))), q[3]))
    return dict(tronco=tr, ramos=ram, sol=sol, tufos=tuf, nos=NOS if v == 0 else [((a * 1.7 + 40) % 360, z - 22, r_ * 1.12) for a, z, r_ in NOS])


def jovem(seed=9):
    """The young tree: whorls of branches from near the ground up, the lowest the longest."""
    rg = np.random.default_rng(seed); ram, tuf = [], []; h = 330.; n = 13
    for i in range(n):
        t = i / (n - 1); z = 46 + (h - 66) * t; r = 62 * (1 - t) ** .8 + 10; m = 8 if t < .75 else 6; o = rg.random() * 6
        for j in range(m):
            a = o + j * 2 * math.pi / m + rg.normal(0, .08); d = np.array((math.cos(a), math.sin(a), 0)); rr = r * rg.uniform(.88, 1.08); p = d * rr + (0, 0, z + rr * (.20 + .5 * t)); ram.append((np.array([(0, 0, z), d * rr * .5 + (0, 0, z + rr * .02), p]), 2.2 - 1.2 * t, .9)); ax = d * .72 + np.array((0, 0, .70)); tuf.append((p, ax / np.linalg.norm(ax), 18 - 6 * t))
            if rr > 26: tuf.append((d * rr * .58 + (0, 0, z + rr * .13), ax / np.linalg.norm(ax), 15 - 4 * t))
    tuf.append((np.array((0, 0, h - 6)), np.array((0, 0, 1.)), 15)); return dict(tronco=[(-10, 11.), (0, 9.5), (30, 7.5), (120, 6.), (220, 4.2), (h - 10, 1.4)], ramos=ram, sol=[], tufos=tuf, nos=[])


# ------------------------------------------------------------------ the tree of the game
class Tufos:
    """Leaf cards that read the strip of the atlas with the araucaria."""
    def __init__(s): s.P, s.N, s.C, s.Q, s.I, s.n = [], [], [], [], [], 0

    def carta(s, c, x, y, n, rec, col, ao, sway=.25, esp=False):
        u0, v0, u1, v1 = rec; e = 2.2; u0, u1, v0, v1 = (u0 + e) / 1024, (u1 - e) / 1024, (v0 + e) / 512, (v1 - e) / 512
        if esp: u0, u1 = u1, u0
        c, x, y = np.asarray(c, float), np.asarray(x, float), np.asarray(y, float); s.P.append(np.array([c - x - y, c + x - y, c + x + y, c - x + y])); N = np.array(n, float); N = np.tile(N, (4, 1)) if N.ndim == 1 else N; s.N.append(N / np.linalg.norm(N, axis=1)[:, None]); a0, a1 = ao if isinstance(ao, tuple) else (ao, ao); s.C.append(np.array([(*np.clip(col, 0, 1), a) for a in (a0, a0, a1, a1)])); g = KIND['grimpa'] / 255; s.Q.append(np.array([(u0, v1, g, sway), (u1, v1, g, sway), (u1, v0, g, sway), (u0, v0, g, sway)])); s.I += [s.n + i for i in (0, 1, 2, 0, 2, 3)]; s.n += 4

    def tubo(s, P, r, n, cor, ao, rel=None, sway=0., rg=None):
        """A round stem with soft normals: path, radii, sides, colours to pick from, light that reaches it at every ring; rel: how far the bark stands out, ring by side."""
        P = np.asarray(P, float); m = len(P); r = np.broadcast_to(np.asarray(r, float), (m,)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12; x = np.cross(T[0], (1., 0, 0) if abs(T[0][2]) > .9 else (0, 0, 1.)); x /= np.linalg.norm(x); a = np.arange(n) * 2 * math.pi / n; V, N, C = [], [], []; ab = np.gradient(r) / (np.linalg.norm(np.gradient(P, axis=0), axis=1) + 1e-9); base = np.array([hexc_(c) for c in cor])
        for i in range(m):
            x = x - T[i] * (x @ T[i]); x /= np.linalg.norm(x) + 1e-12; y = np.cross(T[i], x); d = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y; k = np.ones(n) if rel is None else rel[i]; V.append(P[i] + d * (r[i] * k)[:, None]); g = d - T[i] * ab[i]
            if rel is not None: g = g - (np.roll(k, -1) - np.roll(k, 1))[:, None] * np.cross(T[i], d) * n / (4 * math.pi)
            N.append(g / np.linalg.norm(g, axis=1)[:, None]); q = base[0] if rg is None else base[rg.integers(0, len(base), n)]; C.append(np.c_[np.broadcast_to(q, (n, 3)), np.full(n, float(ao[i] if np.ndim(ao) else ao))])
        F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)]; s.P.append(np.concatenate(V)); s.N.append(np.concatenate(N)); s.C.append(np.concatenate(C)); s.Q.append(np.tile((.9, 0, KIND['trunk'] / 255, sway), (m * n, 1))); s.I += [s.n + f[q] for f in F for q in (0, 1, 2, 0, 2, 3)]; s.n += m * n

    def baked(s): return Baked(np.concatenate(s.P), np.concatenate(s.N), np.concatenate(s.C), np.concatenate(s.Q), np.array(s.I, np.uint32))


def hexc_(m): return m.color if isinstance(m, Mat) else hexc(m)


def madeira(C, E, k, L, rg):
    """The same trunk and branches for the game, with soft normals and the light that the crown lets through."""
    Z = np.array([z for z, _ in E['tronco']], float); W = np.array([r for _, r in E['tronco']], float); topo = Z[-1]; f = rg.uniform(0, 6.28, 9); n = (15, 7, 4)[L]; nos = [(math.radians(a), z, r) for a, z, r in E['nos']]; zs = np.unique(np.round(np.r_[np.linspace(Z[0], 60, 7), np.linspace(60, topo, 30), [z + d * r for _, z, r in nos for d in (-1.1, 0, 1.1)]], 1)) if L == 0 else Z[[0, 1, 2, 4, 7, 9, 11, -1]] if L == 1 and len(Z) > 8 else Z[[0, 2, -1]]
    eixo = lambda z: np.array((1.6 * math.sin(z * .011 + f[4]) * k, 1.4 * math.sin(z * .013 + f[5]) * k, z * k)); a = np.arange(n) * 2 * math.pi / n; rel = []
    for z in zs:
        q = 1 + max(0, 1 - z / 40) ** 1.6 * .16 * np.sin(a * 5 + f[3])
        if L == 0: q = q + .045 * np.sin(a * 5 + f[0] + z * .021) + .04 * np.sin(a * 3 + f[1] - z * .047) + .04 * np.sin(z * .31 + a * 2 + f[2]) + rg.uniform(-.035, .035, n)
        rel.append(q)
    # the ring begins at x = (cos 90, ...): turn the burls the same way
    P = np.array([eixo(z) for z in zs]); sombra = np.interp(zs, (-10, 25, 420, 520, topo), (.62, .95, .95, .62, .55)) if topo > 400 else np.interp(zs, (-10, 20, topo), (.6, .9, .6)); C.tubo(P, np.interp(zs, Z, W) * k * .95, n, CASCA, sombra, rel, 0., rg if L == 0 else None)
    if L == 0:
        for i, (az, z, r) in enumerate(nos): # burls: a low round swelling where a branch has been
            d = np.array((math.cos(az), math.sin(az), 0)); rt = np.interp(z, Z, W); c = eixo(z); C.tubo([c + d * (rt * u) * k for u in (.55, 1.0, 1.22, 1.36)], np.array((1.5, 1.22, .82, .10)) * r * k, 7, CASCA, (.7, .85, .95, 1.), None, 0., rg)
    for i, (p, r0, r1) in enumerate(E['ramos'] + E['sol']):
        p = np.array(p); l = np.linalg.norm(p[-1] - p[0]); solo = i >= len(E['ramos'])
        if L == 2 or (L == 1 and l < 70 and not solo): continue
        q = (p if solo or len(p) < 5 else p[[0, 2, 4, 6, 7, 8]] if len(p) == 9 else p[[0, 2, 4, 5]]) if L == 0 else p[[0, 3, 6, 8]] if len(p) == 9 and not solo else p[[0, len(p) // 2, -1]] if len(p) < 6 or not solo else p[[0, 1, 3, 5, 6, -1]]; o = eixo(p[0][2]) * (1, 1, 0) if np.hypot(*p[0][:2]) < 1 else 0; C.tubo(q * k + o, np.linspace(r0, r1, len(q)) * k, (5 if solo else 4 if r0 > 1.8 else 3) if L == 0 else 3, RAMO[i % 3:] + RAMO[:i % 3], np.linspace(.55, .9, len(q)), None, .02)
        if L == 0 and l > 90:
            for t_ in (.34, .58): j = int(t_ * (len(p) - 1)); a_ = p[j] * k; C.tubo([a_, a_ + (rg.uniform(-.10, .10), rg.uniform(-.10, .10), -rg.uniform(.06, .16))], [r1 * k * .7, .004], 3, RAMO, .8)


def casca(b, E, k, L, rg):
    """The trunk with its plates of bark, its burls and the feet of its roots; then the branches."""
    Z = np.array([z for z, _ in E['tronco']], float); W = np.array([r for _, r in E['tronco']], float); topo = Z[-1]; m = (13, 6, 4)[L]; zs = np.unique(np.r_[np.linspace(Z[0], 62, 6), np.linspace(62, topo, 23)]) if L == 0 else Z[[0, 1, 2, 4, 7, 9, 11, -1]] if L == 1 and len(Z) > 8 else Z[[0, 2, -1]]; f = rg.uniform(0, 6.28, 9); G = []
    for i, z in enumerate(zs):
        r = np.interp(z, Z, W); a = np.arange(m) * 2 * math.pi / m; pe = max(0, 1 - z / 40) ** 1.6; rel = 1 + (.055 * np.sin(a * 5 + f[0] + z * .021) + .05 * np.sin(a * 3 + f[1] - z * .047) + .05 * np.sin(z * .31 + a * 2 + f[2]) + rg.uniform(-.045, .045, m) if L == 0 else 0) + pe * .16 * np.sin(a * 5 + f[3]); G.append(np.c_[(r * rel * np.cos(a) + 1.6 * math.sin(z * .011 + f[4])) * k, (r * rel * np.sin(a) + 1.4 * math.sin(z * .013 + f[5])) * k, np.full(m, z * k)])
    G = np.array(G); b.grid(G, CASCA[0], closed_v=True, matfn=(lambda i, j: CASCA[(i * 7 + j * 5 + (i * j) % 3) % 5]) if L == 0 else None); eixo = lambda z: np.array((1.6 * math.sin(z * .011 + f[4]) * k, 1.4 * math.sin(z * .013 + f[5]) * k, z * k))
    if L == 0: [b.sphere(eixo(z) + np.array((math.cos(math.radians(a)), math.sin(math.radians(a)), 0)) * np.interp(z, Z, W) * k * .80, (r * k * .98, r * k * .98, r * k * 1.25), CASCA[1 + i % 3], 4, 7) for i, (a, z, r) in enumerate(E['nos'])]
    for i, (p, r0, r1) in enumerate(E['ramos'] + E['sol']):
        p = np.array(p); l = np.linalg.norm(p[-1] - p[0]); solo = i >= len(E['ramos'])
        if L == 2: continue
        if L == 1 and l < 70 and not solo: continue
        q = (p if len(p) < 6 or solo else p[[0, 2, 4, 6, 7, 8]] if len(p) == 9 else p[[0, 2, 4, 5]]) if L == 0 else p[[0, len(p) // 2, -1]] if not solo or len(p) < 6 else p[[0, 1, 3, 5, 6, -1]]; b.tube(q * k + (eixo(p[0][2]) * (1, 1, 0) if np.hypot(*p[0][:2]) < 1 else 0), np.linspace(r0, r1, len(q)) * k, RAMO[i % 3], (5 if solo else 4 if r0 > 1.8 else 3, 3, 3)[L], caps=False)
        if L == 0 and l > 90: # short dead twigs under the long branches
            for t in (.34, .58): j = int(t * (len(p) - 1)); a_ = p[j] * k; b.tube([a_, a_ + (rg.uniform(-.10, .10), rg.uniform(-.10, .10), -rg.uniform(.06, .16))], [r1 * k * .7, .004], RAMO[1], 3, caps=False)
    return eixo


LONGE = (.80, .97, .60) # far away the brown of the branches runs into the needles: greener there
def arvore(L, v=0, h=17.5):
    """v: 0 grown, 1 old, 2 young; h: height in metres of the grown one."""
    E = jovem() if v == 2 else esqueleto(v); k = h / HB; rg = np.random.default_rng(31 + v); T = E['tufos']; alto = max(p[2] + r * .9 for p, _, r in T); larg = max(np.hypot(*p[:2]) + r for p, _, r in T); P = Prefab(2 * larg * k * .9, 2 * larg * k * .9, alto * k, seed=1 + v); C = Tufos(); madeira(C, E, k, L, rg); zc = (alto * .55 if v == 2 else 560) * k; cen = np.array((0, 0, zc)); up = np.array((0, 0, 1.)); tom = lambda i, p: np.array((.86, .86, .84)) * (.86 + .22 * ((i * .618) % 1)) + np.array((.05, .02, -.05)) * (((i * .377) % 1) - .4)
    if L == 2:
        if v == 2: [C.carta((0, 0, 166 * k), np.array((math.cos(a), math.sin(a), 0)) * 93 * k, up * 186 * k, [(-math.cos(a), -math.sin(a), .5), (math.cos(a), math.sin(a), .5), (math.cos(a), math.sin(a), 1.4), (-math.cos(a), -math.sin(a), 1.4)], R_['jovem'], LONGE, (.55, 1.), .1) for a in (.3, 1.87)]
        else:
            w, hh, m = JAN['copa']; s = 1.13 if v else 1.; esc = .84 if v else 1.; mz = 690 - (690 - m) * esc if v else m
            for a, rec, e in ((0., 'frente', False), (math.pi / 3 * 1.02, 'lado', False), (-math.pi / 3 * .98, 'frente', True)): d = np.array((math.cos(a), math.sin(a), 0)); C.carta((0, 0, mz * k), d * w * k * s, up * hh * k * esc, [tuple(-d * .8 + up * .5), tuple(d * .8 + up * .5), tuple(d * .7 + up), tuple(-d * .7 + up)], R_[rec], LONGE, (.62, 1.), .1, e)
            C.carta((0, 0, 655 * k), (w * k * s * .96, 0, 0), (0, w * k * s * .96, 0), up, R_['cima'], LONGE, 1., .1); p, ax, r = T[-2]; d = np.array((ax[0], ax[1], 0)); d /= np.linalg.norm(d); C.carta(p * k, d * r * 1.5 * k, up * r * 1.3 * k, d * .5 + up, R_['tufo'], LONGE, .9, .1)
    else:
        for i, (p, ax, r) in enumerate(T):
            c = p * k; R0 = r * k * (1.0 if L == 0 else 1.05); o = c - cen; rel = np.clip(np.linalg.norm(o / (np.array((190, 190, 120)) * k if v < 2 else np.array((95, 95, 190)) * k)), 0, 1.15); ao = float(np.clip(.34 + .50 * rel + .20 * max(0, o[2] / (110 * k)), .35, 1)); e1 = np.cross(ax, (0, 0, 1.) if abs(ax[2]) < .95 else (1., 0, 0)); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); n = o / (np.linalg.norm(o) + 1e-6) * .75 + ax * .5 + up * .35; col = tom(i, p); g0 = rg.random() * 3
            for q in range(3 if L == 0 else 2): a = g0 + q * math.pi / (3 if L == 0 else 2); x = e1 * math.cos(a) + e2 * math.sin(a); C.carta(c + ax * R0 * .20, x * R0 * JAN['tufo'], ax * R0 * JAN['tufo'], [n - x * .55, n + x * .55, n + x * .45 + ax * .3, n - x * .45 + ax * .3], R_['tufo'], col, (ao * .72, min(1, ao * 1.08)), .22, q % 2 == 1)
            C.carta(c + ax * R0 * .30, e1 * R0 * JAN['rosa'], e2 * R0 * JAN['rosa'], n + ax * .5, R_['rosa'], col, ao, .22)
            if L == 0 and v < 2: # single shoots all round, so that no tuft looks flat from anywhere
                for q in range(8): t = rg.uniform(.25, 1.65); a = g0 + q * 2.399; d = ax * math.cos(t) + (e1 * math.cos(a) + e2 * math.sin(a)) * math.sin(t); x = np.cross(d, rg.normal(0, 1, 3)); x /= np.linalg.norm(x); l = R0 * rg.uniform(.98, 1.14); C.carta(c + d * l * .5 + ax * R0 * .04, x * l * .13, d * l * .5, d * .7 + up * .5, R_['dedo'], col * rg.uniform(.92, 1.1), ao, .3)
    P.cards = C.baked(); rb = 13 * k * (1.12 if v == 1 else .5 if v == 2 else 1); P.solid(0, 0, 0, 2 * rb, 2 * rb, (500 if v < 2 else 200) * k); return P


# ------------------------------------------------------------------ the drawings of the leaves
def _dedos(n, seed, um=False):
    """A tuft of finger-like shoots, one unit from the middle to the tips; every shoot is covered with pointed leaves."""
    rg = np.random.default_rng(seed); V, F, C = [], [], []
    def poe(v, f, c): o = sum(len(q) for q in V); V.append(np.asarray(v, float)); F.extend([tuple(i + o for i in q) for q in f]); C.append(np.asarray(c, float))
    ES, ME, CL = np.array((.026, .044, .014)), np.array((.078, .124, .030)), np.array((.255, .345, .070))
    for i in range(n):
        t = 0. if um else math.acos(1 - 1.52 * ((i + .5) / n)); a = i * 2.39996 + rg.normal(0, .12); d = np.array((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t))) + (0 if um else rg.normal(0, .07, 3)); d /= np.linalg.norm(d); l = (.98 if um else rg.uniform(.80, 1.04) * (1 - .10 * (t > 1.5))); u = np.cross(d, (0, 0, 1.) if abs(d[2]) < .9 else (1., 0, 0)); u /= np.linalg.norm(u); w = np.cross(d, u); cur = np.array((0, 0, 1.)) * (.0 if um else .16) * math.sin(t); cu = rg.normal(0, .05, 2) * (0 if um else 1); tom = rg.uniform(.80, 1.18) * (1 + .22 * max(0, d[2])); ponta = CL * (1, rg.uniform(.94, 1.04), rg.uniform(.7, 1.2)); eixo = lambda s: d * l * s + cur * s * s * l + (u * cu[0] + w * cu[1]) * s * s; g = .029
        S = np.linspace(.10, 1, 6); A = np.arange(6) * math.pi / 3; r = g * np.array((.8, 1, 1.02, .96, .80, .30)); v = [eixo(s) + (u * math.cos(b) + w * math.sin(b)) * r[j] for j, s in enumerate(S) for b in A]; cor = [(ES + (ME - ES) * min(1, s * 1.5)) * tom if s < .75 else (ME + (ponta - ME) * (s - .75) / .25) * tom for s in S for _ in A]; poe(v, [(j * 6 + q, j * 6 + (q + 1) % 6, j * 6 + 6 + (q + 1) % 6, j * 6 + 6 + q) for j in range(5) for q in range(6)] + [tuple(30 + q for q in range(6))], cor)
        m = 46 if not um else 90
        for j in range(m): # the leaves: narrow, pointed, turned towards the tip
            s = .14 + .86 * (j + .5) / m; b = j * 2.39996; e = u * math.cos(b) + w * math.sin(b); p = eixo(s) + e * g * .7; q = d * .72 + e * .69; q /= np.linalg.norm(q); lf = .082 * (1 - .30 * s) if not um else .075; x = np.cross(q, e); x /= np.linalg.norm(x); lw = .017; cc = (ES + (ME - ES) * min(1, s * 1.35) if s < .7 else ME + (ponta - ME) * (s - .7) / .3) * tom * rg.uniform(.85, 1.2); poe([p - x * lw * .7, p + x * lw * .7, p + q * lf * .5 + x * lw, p + q * lf, p + q * lf * .5 - x * lw], [(0, 1, 2, 4), (4, 2, 3)], [cc * .8, cc * .8, cc * 1.05, cc * 1.25, cc * 1.05])
    if not um: poe([np.array((math.cos(a) * .035, math.sin(a) * .035, z)) for z in (-.42, .06) for a in np.arange(6) * math.pi / 3], [(q, (q + 1) % 6, 6 + (q + 1) % 6, 6 + q) for q in range(6)], [(.16, .115, .07)] * 12)
    return np.concatenate(V), F, np.concatenate(C)


def folhas(quais, out):
    import bpy
    os.makedirs(out, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 3; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .95
    li = bpy.data.lights.new('s', 'SUN'); li.energy = 1.5; li.angle = 1.2; lo = bpy.data.objects.new('s', li); lo.rotation_euler = (.25, .15, 0); sc.collection.objects.link(lo); mt = bpy.data.materials.new('m'); mt.use_nodes = True; nt = mt.node_tree; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'c'; bs = nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .75; bs.inputs['Specular IOR Level'].default_value = .15; nt.links.new(at.outputs['Color'], bs.inputs['Base Color'])
    def malha(nm, V, F, C): m = bpy.data.meshes.new(nm); m.from_pydata([tuple(v) for v in V], [], F); a = m.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype(np.float32).ravel()); m.materials.append(mt); m.shade_smooth() if nm == 'casca' else None; return m
    def poe(m, M=None): o = bpy.data.objects.new(m.name, m); o.matrix_world = bpy.data.objects and __import__('mathutils').Matrix(M.tolist()) if M is not None else __import__('mathutils').Matrix.Identity(4); sc.collection.objects.link(o); return o
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.clip_end = 9000; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    def foto(nm, larg, W, H, centro, vista): cam.ortho_scale = larg; c = np.array(centro, float); rot = dict(frente=(math.pi / 2, 0, 0), direita=(math.pi / 2, 0, math.pi / 2), cima=(0, 0, 0))[vista]; d = dict(frente=(0, -1, 0), direita=(1, 0, 0), cima=(0, 0, 1))[vista]; co.rotation_euler = rot; co.location = tuple(c + np.array(d) * larg * 3); sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.filepath = os.path.join(out, nm + '.png'); bpy.ops.render.render(write_still=True)
    limpa = lambda: [bpy.data.objects.remove(o) for o in list(sc.collection.objects) if o.type == 'MESH']
    tf = [malha(f't{q}', *_dedos(118, 3 + q)) for q in range(3)]
    if 'tufo' in quais: poe(tf[0]); s = JAN['tufo']; foto('tufo', 2 * s, 512, 512, (0, 0, .20), 'frente'); s = JAN['rosa']; foto('rosa', 2 * s, 512, 512, (0, 0, .3), 'cima'); limpa(); poe(malha('dedo', *_dedos(1, 5, True))); foto('dedo', 1.10, 256, 512, (0, 0, .53), 'frente'); limpa()
    for nm, E in (('copa', None), ('jovem', None)):
        if nm not in quais: continue
        E = esqueleto(0) if nm == 'copa' else jovem(); B = Builder(); casca(B, E, 1., 0, np.random.default_rng(31)); V, F, C = _solto(B); poe(malha('casca', V, F, C)); rg = np.random.default_rng(8)
        for i, (p, ax, r) in enumerate(E['tufos'] if nm == 'jovem' else E['tufos'][:-3]):
            a = rg.random() * 6.28; e1 = np.cross(ax, (0, 0, 1.) if abs(ax[2]) < .95 else (1., 0, 0)); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); x = e1 * math.cos(a) + e2 * math.sin(a); y = np.cross(ax, x); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x * r, y * r, np.asarray(ax) * r, p; poe(tf[i % 3], M)
        if nm == 'copa': w_, h_, m_ = JAN['copa']; foto('frente', 2 * w_, 1024, 512, (0, 0, m_), 'frente'); foto('lado', 2 * w_, 1024, 512, (0, 0, m_), 'direita'); foto('cima', 2 * w_, 512, 512, (0, 0, m_), 'cima')
        else: foto('jovem', 372., 256, 512, (0, 0, 166), 'frente')
        limpa()


def _solto(B):
    """Vertices, faces and linear colours of a builder."""
    V = np.concatenate(B.V); C = np.zeros((len(V), 3))
    for f, m in zip(B.F, B.FM): C[list(f)] = np.array(B.mats[m].color[:3]) ** 2.2
    return V, [tuple(f) for f in B.F], C


if __name__ == '__main__' and '--folhas' in sys.argv: folhas([q for q in sys.argv[1:] if not q.startswith('--')] or ['tufo', 'copa', 'jovem'], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets-src', 'araucaria'))
