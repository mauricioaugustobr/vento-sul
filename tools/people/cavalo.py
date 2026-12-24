"""Juvenal, the horse who rides a bicycle: sculpted from distance fields on the skeleton that everybody in the city shares.
He stands upright in the rest pose of the game (arms 33 degrees from the body), so the pose of a rider fits him like anybody else."""
import json, os, sys
import numpy as np
import mh, atlas, wardrobe as W
from pose import BI, BONES, PARENT, four
sys.path.insert(0, os.path.join(mh.HERE, '../blender'))
import sdf as S

v = S.v
DL = np.array([.545, -.839, 0.])
SH = v(.215, 1.50, .02); EL = SH + DL * .285; HA = EL + DL * .30 + v(0, 0, .02); HP = v(.125, 1.0, 0); KN = v(.132, .555, .005); AN = v(.137, .125, -.022)
J = dict(hips=(0, 1.0, 0), spine=(0, 1.15, -.01), chest=(0, 1.33, -.01), neck=(0, 1.60, 0), head=(0, 1.93, .10), jaw=(0, 1.88, .19), lids=(0, 1.965, .24), hair=(0, 1.40, -.20), lipU=(0, 1.80, .50))
for s, g in (('L', 1), ('R', -1)):
    M = v(g, 1, 1); p = lambda q: tuple(q * M)
    J.update({'clav' + s: p(v(.03, 1.53, 0)), 'arm' + s: p(SH), 'twA' + s: p(SH), 'fore' + s: p(EL), 'twF' + s: p(EL * .45 + HA * .55), 'hand' + s: p(HA), 'fing' + s: p(HA + DL * .055 + v(0, 0, .01)), 'fin2' + s: p(HA + DL * .085 + v(0, 0, .012)), 'thumb' + s: p(HA + DL * .03 + v(0, 0, .04)), 'idx' + s: p(HA + DL * .055 + v(0, 0, .04)), 'idx2' + s: p(HA + DL * .085 + v(0, 0, .04)),
              'thigh' + s: p(HP), 'shin' + s: p(KN), 'foot' + s: p(AN), 'toe' + s: p(v(.140, .05, .06)), 'eye' + s: p(v(.088, 1.965, .245)), 'brow' + s: p(v(.08, 2.0, .24)), 'lip' + s: p(v(.03, 1.80, .53))})


def sides(P): Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0]); return Q
def flat(P, k): return P / v(k, 1, 1)                                                      # shapes narrower than they are deep


NOSE = [(0, 1.955, .16), (0, 1.905, .30), (0, 1.830, .43), (0, 1.775, .525)]
def head(P):
    Q = sides(P); K = flat(P, .80); d = S.chain(K, NOSE, (.112, .098, .078, .076), .03) * .84
    d = S.smin(d, S.ell(Q, (.045, 1.905, .205), (.052, .100, .100)), .04)                     # cheeks
    d = S.smin(d, S.ell(Q, (.030, 1.775, .555), (.038, .040, .034)), .025)                    # nostril bulge
    d = S.smin(d, S.ell(Q, (.066, 1.995, .235), (.030, .026, .050)), .03)                     # brow over the eye
    d = S.smax(d, -S.ell(S.rot(Q, (.040, 1.775, .590), 'y', -28), (.040, 1.782, .590), (.010, .019, .014)), .012)
    return S.smax(d, -S.ell(Q, (.094, 1.966, .247), (.024, .021, .027)), .012)                 # socket
def jaw(P): return S.chain(flat(P, .78), [(0, 1.845, .205), (0, 1.775, .37), (0, 1.722, .475), (0, 1.716, .515)], (.056, .040, .038, .032), .02) * .84
def ear(P):
    Q = sides(P); a, b, c = v(.050, 2.055, .105), v(.072, 2.140, .110), v(.066, 2.245, .128); d = S.smin(S.cone(Q, a, b, .026, .033), S.cone(Q, b, c, .033, .005), .015); return S.smax(d, -S.chain(Q, [(.056, 2.085, .142), (.074, 2.150, .146), (.067, 2.215, .146)], (.012, .022, .006), .01), .008)
def neck(P): return S.chain(flat(P, .70), [(0, 1.44, -.02), (0, 1.62, .00), (0, 1.80, .055), (0, 1.94, .135)], (.215, .178, .142, .118), .06) * .78
TORSO = [(.83, .05, .05, .07, -.01), (.90, .175, .15, .20, -.02), (1.02, .235, .215, .245, -.02), (1.18, .250, .265, .215, .01), (1.34, .255, .270, .195, .02), (1.47, .235, .225, .185, .01), (1.58, .165, .160, .165, .0), (1.66, .06, .06, .06, .0)]
def torso(P): d = S.tube(P, TORSO, 2.25); Q = sides(P); d = S.smin(d, S.ell(Q, (.115, .985, -.075), (.135, .155, .165)), .06); return S.smin(d, S.ell(Q, (.075, 1.42, .175), (.095, .120, .095)), .05)
def arm(P):
    Q = sides(P); d = S.smin(S.ell(Q, SH + v(-.03, .0, -.01), (.105, .125, .125)), S.cone(Q, SH, EL, .088, .060), .05); d = S.smin(d, S.ell(Q, SH + DL * .13 + v(0, 0, -.02), (.070, .095, .078)), .04); d = S.smin(d, S.cone(Q, EL, HA, .060, .036), .03)
    d = S.smin(d, S.ell(Q, EL + v(.004, 0, .012), (.050, .056, .056)), .03); return S.smin(d, S.ell(Q, HA + DL * -.015, (.044, .046, .046)), .02)
def leg(P):
    Q = sides(P); d = S.smin(S.cone(Q, HP + v(0, .0, .01), KN, .138, .074), S.ell(Q, HP + v(.01, -.13, .055), (.088, .175, .095)), .05); d = S.smin(d, S.cone(Q, KN, AN + v(0, .04, 0), .066, .038), .03); d = S.smin(d, S.ell(Q, KN + v(0, 0, .022), (.057, .066, .057)), .03)
    d = S.smin(d, S.ell(Q, v(.135, .42, -.030), (.050, .115, .058)), .04); return S.smin(d, S.ell(Q, AN + v(0, .015, 0), (.045, .044, .047)), .02)
def hoof(P):
    """Four hooves: narrow at the coronet, wide and flat on the ground."""
    Q = sides(P); y = Q[:, 1]; t = np.clip((.105 - y) / .105, 0, 1); q = Q - np.stack([np.full(len(Q), .139), y * 0, .012 + .040 * t], 1); a = np.hypot(q[:, 0], q[:, 2] / 1.12) - (.043 + .024 * t); b = S.smax(a, np.maximum(-y, y - .105), .012)
    A = Q - HA; h = A @ DL; r = A - h[:, None] * DL; t2 = np.clip((h - .020) / .095, 0, 1); c = np.hypot(r[:, 0] * .8, r[:, 2]) - (.036 + .020 * t2); r2 = np.linalg.norm(r, axis=1); c = r2 - (.037 + .020 * t2); return np.minimum(b, S.smax(c, np.maximum(.018 - h, h - .115), .012))
def lock(P, pts, rs, seed): d = S.chain(P, pts, rs, .02); T = v(*pts[-1]) - v(*pts[0]); a = P[:, 0] * 95 + P[:, 2] * 78 + seed; b = P[:, 0] * -61 + P[:, 2] * 112 + 2 * seed; return d + .0035 * np.sin(a) + .0028 * np.sin(b * 1.7)
def tail(P): return S.union([lock(P, [(0, 1.03, -.22), (-.01, 1.02, -.33), (-.05, .93, -.43), (-.12, .76, -.48), (-.165, .54, -.47), (-.17, .30, -.42)], (.034, .042, .056, .062, .048, .006), 1), lock(P, [(-.02, .99, -.34), (-.09, .82, -.49), (-.145, .60, -.52), (-.15, .38, -.49)], (.034, .044, .040, .006), 3), lock(P, [(-.03, .97, -.33), (-.10, .78, -.42), (-.19, .56, -.42), (-.21, .40, -.38)], (.03, .038, .034, .006), 5)], .02)
def mane(P):
    d = S.chain(flat(P, .5), [(0, 2.075, .115), (0, 2.045, .02), (0, 1.90, -.055), (0, 1.74, -.13), (0, 1.60, -.175), (0, 1.48, -.185)], (.040, .052, .058, .058, .050, .02), .02) * .62; o = []
    for i, (y, z) in enumerate(((2.02, .0), (1.93, -.03), (1.84, -.065), (1.75, -.10), (1.66, -.13), (1.57, -.15))): o.append(lock(P, [(-.01, y, z), (-.10, y - .05, z + .02), (-.150 - .012 * (i % 2), y - .16, z + .055), (-.150, y - .27, z + .075 + .01 * (i % 3))], (.034, .034, .028, .005), i))
    f = lock(P, [(0, 2.09, .12), (.012, 2.06, .21), (.010, 1.985, .275), (.0, 1.90, .315)], (.036, .034, .026, .005), 9); return S.smin(S.union([d, *o], .015), f, .015)


# ---------------------------------------------------------------- what he wears
def hat():
    """Straw hat with room for the ears: crown, wide brim with a wave, ribbon."""
    n = 72; a = np.linspace(0, 2 * np.pi, n, endpoint=False); c = v(0, 2.040, .085); prof = [(.0, .150), (.045, .150), (.080, .138), (.100, .105), (.112, .055), (.112, .0), (.110, -.012), (.125, -.020), (.170, -.024), (.215, -.018), (.255, -.004), (.258, .000), (.254, .003), (.212, -.011), (.168, -.017), (.120, -.012), (.104, -.004), (.104, .050), (.090, .100), (.0, .140)]
    R = [np.stack([np.cos(a) * r * (1 - .10 * (r < .14)), np.full(n, y) + (.020 * np.cos(2 * a) * max(0, (r - .12) / .14)) + .004 * np.sin(9 * a) * max(0, (r - .16) / .1), np.sin(a) * r * 1.12], 1) for r, y in prof]; T = np.radians(-9); m = np.array([[1, 0, 0], [0, np.cos(T), -np.sin(T)], [0, np.sin(T), np.cos(T)]]); P = np.concatenate(R) @ m.T + c
    F = np.array([(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)]); g = np.tile(a, len(prof)); ring = np.repeat([r for r, _ in prof], n); weave = 1 + .12 * np.sin(g * 60) * np.sin(ring * 520); return P, atlas.tris(F), np.array([.74, .58, .30])[None] * weave[:, None], .82
def ribbon():
    n = 72; a = np.linspace(0, 2 * np.pi, n, endpoint=False); T = np.radians(-9); m = np.array([[1, 0, 0], [0, np.cos(T), -np.sin(T)], [0, np.sin(T), np.cos(T)]]); prof = [(.108, .050), (.1155, .046), (.1165, .020), (.1165, .0), (.1155, -.010), (.108, -.012)]
    P = np.concatenate([np.stack([np.cos(a) * r * .90, np.full(n, y), np.sin(a) * r * 1.12], 1) for r, y in prof]) @ m.T + v(0, 2.040, .085); F = np.array([(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)]); return P, atlas.tris(F), np.tile(np.array([.60, .06, .05]), (len(P), 1)), .7
def scarf():
    """Bandana around the neck, knotted at the front."""
    n, m = 120, 16; a = np.linspace(0, 2 * np.pi, n, endpoint=False); P = []
    for k in range(m): t = k / (m - 1); r = .178 + .020 * np.sin(np.pi * t) + .006 * np.sin(5 * a + 3 * t); y = 1.555 + .075 * t + .010 * np.sin(3 * a) - .055 * (1 - t) * np.maximum(np.sin(a), 0) ** 2; P.append(np.stack([np.cos(a) * r * .80, y, np.sin(a) * r * 1.02 + .010 + .02 * t], 1))
    for k in range(m): q = P[m - 1 - k].copy(); P.append((q - [0, 0, .01]) * [.955, 1, .955] + [0, 0, .01])
    M = len(P); P = np.concatenate(P); F = np.array([(i * n + j, i * n + (j + 1) % n, ((i + 1) % M) * n + (j + 1) % n, ((i + 1) % M) * n + j) for i in range(M) for j in range(n)]); T_ = atlas.tris(F); ang = np.tile(a, M); lv = np.repeat(np.arange(M), n); k_ = np.minimum(lv, M - 1 - lv); col = np.where(((k_ == 2) | (k_ == m - 3))[:, None], [.90, .84, .70], np.array([.60, .055, .05])[None] * (1 + .14 * np.sin(5 * ang + .5 * k_))[:, None]); return P, T_[:, ::-1], col, .85


COAT, DARK, SOCK, HOOF, PINK = (np.array(c) for c in ((.355, .175, .085), (.055, .036, .028), (.80, .76, .70), (.085, .072, .062), (.52, .30, .26)))
def paint(P, N):
    """Chestnut with dark legs, a white blaze and two white socks."""
    n = S.noise(P, 9., 4) * .10 + S.noise(P, 40., 7) * .05; Q = sides(P); c = COAT[None] * (1 + n[:, None]) * (1 + .16 * np.clip(-N[:, 1:2], 0, 1)); mix = lambda c, k, t: c * (1 - np.clip(k, 0, 1)[:, None]) + np.asarray(t)[None] * np.clip(k, 0, 1)[:, None]; st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    legs = st(.62, .34, P[:, 1]) * (np.abs(P[:, 0]) < .30); arms = st(.34, .52, (Q - SH) @ DL) * (Q[:, 0] > .30); c = mix(c, np.maximum(legs, arms) * .92, DARK * 1.3)
    hd = (P[:, 1] > 1.68) & (P[:, 2] > .12); c = mix(c, hd * st(.46, .60, P[:, 2]) * .65, DARK * 2.2); up = N[:, 1] * .55 + N[:, 2] * .84; w = .026 + .012 * np.sin(P[:, 2] * 23) + .012 * st(.40, .56, P[:, 2]); c = mix(c, hd * st(w + .008, w - .004, np.abs(P[:, 0] - .004)) * st(.05, .35, up) * (P[:, 1] < 2.06) * (P[:, 1] > 1.955 - .40 * P[:, 2]), SOCK)
    sock = (P[:, 0] > 0) * st(.30, .24, P[:, 1] + .02 * np.sin(P[:, 0] * 90) + .02 * np.sin(P[:, 2] * 80)) * (np.abs(P[:, 0]) < .30); c = mix(c, sock, SOCK); c = mix(c, (hd & (np.linalg.norm(Q - v(.040, 1.775, .592), axis=1) < .021)) * 1., PINK * .28); return mix(c, ((P[:, 1] > 2.06) & (N[:, 2] > .55) & (Q[:, 0] > .05) & (P[:, 2] > .12)) * .8, PINK * .8)


def build(A, raw, occlusion):
    from mathutils.bvhtree import BVHTree
    skin = lambda P: S.smin(S.union([torso(P), neck(P), arm(P), leg(P)], .055), S.smin(S.smin(head(P), jaw(P), .014), ear(P), .02), .045); h = .0085; parts = []
    Vb, Fb = S.mesh(skin, (-.62, .0, -.32), (.62, 2.30, .68), h); g = S.grad(skin, Vb); parts.append(('skin', Vb, Fb, g, paint(Vb, g), .62, 17))
    Vh, Fh = S.mesh(hoof, (-.66, -.01, -.12), (.66, 1.14, .20), .006); g = S.grad(hoof, Vh); parts.append(('skin', Vh, Fh, g, HOOF[None] * (1 + .12 * np.sin(Vh[:, 1:2] * 320)), .42, 17))
    for f, lo, hi in ((tail, (-.30, .22, -.64), (.10, 1.12, -.16)), (mane, (-.22, 1.24, -.28), (.10, 2.16, .36))): V, F = S.mesh(f, lo, hi, .0075); g = S.grad(f, V, .003); k = np.sin(V[:, 0] * 140 + V[:, 2] * 120) * .25; parts.append(('hair', V, F, g, DARK[None] * (1.25 + k[:, None]), .50, 17))
    n, m = 28, 14; a, e = np.meshgrid(np.linspace(0, 2 * np.pi, n, endpoint=False), np.linspace(0, np.pi, m)); u = np.stack([np.sin(e) * np.cos(a), np.sin(e) * np.sin(a), np.cos(e)], -1).reshape(-1, 3); F = atlas.tris(np.array([(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)]))
    for s in (1, -1): R = np.stack([-u[:, 1], u[:, 2] * 0 + u[:, 0], u[:, 2]], 1); ax = np.array([s * .80, .05, .60]); ax /= np.linalg.norm(ax); d = u @ ax; col = np.where((d > .93)[:, None], [.004, .003, .003], np.where((d > .60)[:, None], [.060, .026, .012], [.30, .24, .20])); parts.append(('eye', u * .0245 + v(s * .0785, 1.966, .243), F[:, ::-1], u, col, .06, 17))
    for f in (hat, ribbon, scarf):
        V, F, col, ro = f()
        if np.einsum('ij,ij->i', V[F[:, 0]] - V.mean(0), np.cross(V[F[:, 1]] - V.mean(0), V[F[:, 2]] - V.mean(0))).sum() < 0: F = F[:, ::-1]
        q = V[F]; fn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); g = np.zeros_like(V); [np.add.at(g, F[:, i], fn) for i in range(3)]; g /= np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-12)
        parts.append(('gear', V, F, g, col, ro, 17))
    # thin the raw surfaces to what the levels of detail start from
    import fast_simplification as FS; done = []
    for grp, V, F, N, col, ro, kd in parts:
        if len(F) > 60000:
            q, t = FS.simplify(V.astype(np.float32), F.astype(np.int32), target_count=60000); from scipy.spatial import cKDTree; i = cKDTree(V).query(q)[1]; V, F, N, col = q.astype(float), t, N[i], col[i]
        done.append((grp, V, F, N, col, ro, kd))
    # weights: the closest bones, blended where they meet
    seg = {'hips': [(0, .90, -.02), (0, 1.06, -.01)], 'spine': [(0, 1.12, 0), (0, 1.26, 0)], 'chest': [(0, 1.34, 0), (0, 1.52, 0)], 'neck': [(0, 1.62, .0), (0, 1.86, .075)], 'head': [(0, 1.97, .13), (0, 1.93, .30), (0, 1.80, .55)], 'jaw': [(0, 1.80, .32), (0, 1.715, .51)]}
    for s, g in (('L', 1), ('R', -1)): q = lambda p: tuple(np.asarray(p) * v(g, 1, 1)); seg.update({'arm' + s: [q(SH), q(EL)], 'fore' + s: [q(EL), q(HA)], 'hand' + s: [q(HA + DL * .02), q(HA + DL * .12)], 'thigh' + s: [q(HP + v(.01, -.05, 0)), q(KN)], 'shin' + s: [q(KN), q(AN)], 'foot' + s: [q(AN + v(0, -.03, .02)), q(v(.139, .02, .05))]})
    rad = dict(hips=.20, spine=.22, chest=.22, neck=.13, head=.085, jaw=.035, arm=.07, fore=.045, hand=.05, thigh=.10, shin=.05, foot=.05)
    def weigh(P, grp):
        W_ = np.zeros((len(P), len(BONES)))
        for b, pts in seg.items():
            d = np.min([S.cone(P, pts[i], pts[i + 1], .001, .001) for i in range(len(pts) - 1)], 0) - rad[b.rstrip('LR') if b[-1] in 'LR' else b]; W_[:, BI[b]] = np.exp(-np.clip(d, 0, None) / .022)
            if b[-1] in 'LR': W_[P[:, 0] * (1 if b[-1] == 'L' else -1) < -.01, BI[b]] = 0
        low = (P[:, 1] < 1.655) | ((P[:, 1] < 1.74) & (P[:, 2] < .24)); face = ~low & (P[:, 2] > .27); W_[low, BI['head']] = 0; W_[low, BI['jaw']] = 0; W_[face] *= np.isin(np.arange(len(BONES)), [BI['head'], BI['jaw']]); W_[:, BI['jaw']] *= (P[:, 2] > .20) & (P[:, 1] < 1.985 - .46 * P[:, 2] - .010); W_[:, BI['head']] *= np.where((P[:, 2] > .30) & (P[:, 1] < 1.985 - .46 * P[:, 2] - .016), .0, 1.); W_ /= np.maximum(W_.sum(1, keepdims=True), 1e-12); return W_
    piece = A.p['sw_white']; U, FT = piece.T, piece.FT; uv, lay = piece.map(FT, U); u0 = uv[np.unique(FT)].mean(0); l0 = lay[np.unique(FT)[0]]; C = {k: [] for k in ('pos', 'nor', 'uv', 'col', 'pbr', 'j', 'w')}; idx = []; groups = []; o = 0; occ = BVHTree.FromPolygons(np.concatenate([p[1] for p in done]).tolist(), np.concatenate([p[2] + k for p, k in zip(done, np.cumsum([0] + [len(p[1]) for p in done[:-1]]))]).tolist())
    for q, (grp, V, F, N, col, ro, kd) in enumerate(done):
        ao = np.ones(len(V)) if grp == 'eye' else 1 - np.clip(occlusion(V, N, occ, 24) * (1.02 if grp != 'gear' else .55), 0, .9)
        if grp in ('eye',): w = np.zeros((len(V), len(BONES))); w[:, BI['head']] = 1
        elif grp == 'gear': w = np.zeros((len(V), len(BONES))); top = V[:, 1].mean() > 1.9; w[:, BI['head' if top else 'neck']] = 1 if top else .6; w[:, BI['chest']] += 0 if top else .4
        elif grp == 'hair': w = weigh(V, grp); w[:, [BI[b] for b in BONES if b[:3] in ('arm', 'for', 'han', 'thi', 'shi', 'foo', 'jaw')]] = 0; w[w.sum(1) < 1e-6, BI['hips']] = 1; w /= w.sum(1, keepdims=True)
        else: w = weigh(V, grp)
        j, k = four(w); C['pos'].append(V.astype(np.float32)); C['nor'].append(N.astype(np.float32)); C['uv'].append(np.repeat(u0[None], len(V), 0).astype(np.float32)); C['col'].append(np.round(np.c_[np.clip(atlas.enc(np.clip(col, 0, 1)), 0, 1), ao] * 255).astype(np.uint8)); C['pbr'].append(np.tile(np.array([round(ro * 255), 0, kd, l0], np.uint8), (len(V), 1))); C['j'].append(j); C['w'].append(k); idx.append(F + o); groups.append([grp, int(len(F))]); o += len(V)
    D = {k: np.concatenate(a) for k, a in C.items()}; D['idx'] = np.concatenate(idx).astype(np.uint32); buf = b''; meta = {}
    for k in ('pos', 'nor', 'uv', 'col', 'pbr', 'j', 'w', 'idx'): meta[k] = [len(buf), int(D[k].size)]; buf += D[k].tobytes()
    ex = dict(h=1., f=0, bones=BONES, joints={n: [round(float(c), 5) for c in J[n]] for n in BONES}, parent=[BI[PARENT[n]] if PARENT[n] else -1 for n in BONES], slots={str(10 + i): [.5, .5, .5] for i in range(7)}, top='pelo', smile=[[0, 0, 0]] * 3)
    os.makedirs(raw, exist_ok=True); json.dump(dict(id='cavalo', n=o, buf=meta, groups=groups, ex=ex), open(f'{raw}/cavalo.json', 'w')); open(f'{raw}/cavalo.bin', 'wb').write(buf); return 'cavalo', o, {g: n for g, n in groups}, [], 2.25
