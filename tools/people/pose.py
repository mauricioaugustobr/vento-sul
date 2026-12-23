"""Rest pose of the game (arms 33 degrees from the body, palms in, legs straight), joints and the weights of its 45 bones."""
import numpy as np
import mh
from mh import cube, axis_rot, dqs, MHW, BONES, BI, PARENT, NV

unit = lambda v: v / np.linalg.norm(v)
def frame(d, a): d = unit(d); a = unit(a - d * (a @ d)); return np.stack([d, a, np.cross(d, a)], 1)
SEG = [n for n in MHW if MHW[n].any()]; SW = np.stack([MHW[n] for n in SEG], 1); Z = np.array([0, 0, 1.])
CURL = {2: (.10, .20, .16), 3: (.16, .26, .20), 4: (.20, .30, .22), 5: (.22, .32, .24)}; SPREAD = {2: .015, 3: 0., 4: -.02, 5: -.05}

FOOT = {s: np.nonzero(MHW['foot' + s][:mh.NBODY] + MHW['toe' + s][:mh.NBODY] > .8)[0] for s in 'LR'} # flat soles whatever the morph does to the heels
def rest(V):
    """Transforms of every segment (rotation, translation) that bring a morphed body to the rest pose, and the joints there."""
    I = np.eye(3); M = {n: (I, np.zeros(3)) for n in SEG}; J = {}; j = lambda n: cube(V, n); at = lambda R, a, b: (R, b - R @ a)
    J['hips'] = j('pelvis'); J['spine'] = j('spine-3'); J['chest'] = j('spine-2') * .45 + j('spine-1') * .55; J['neck'] = j('neck'); J['head'] = V[[226, 17824]].mean(0) * [0, 1, 1]; J['jaw'] = j('mouth')
    for s, g in (('L', 1), ('R', -1)):
        l = s.lower() + '-'; D = np.array([.545 * g, -.839, 0]); A = np.array([-.839, -.545 * g, 0]); sh, el, wr = j(l + 'shoulder'), j(l + 'elbow'), j(l + 'hand'); u, f = unit(el - sh), unit(wr - el); ax = np.cross(u, f)
        Ra = frame(D, A) @ frame(u, ax).T; D2 = unit(np.array([.545 * .94 * g, -.839, .14])); Rf = frame(D2, A) @ frame(f, ax).T; e2 = sh + Ra @ (el - sh); w2 = e2 + Rf @ (wr - el)
        k = lambda a, b: j(f'{l}finger-{a}-{b}'); dh = (k(3, 1) + k(4, 1)) / 2 - wr; lat = unit(k(2, 1) - k(5, 1)); Dh = unit(D * .5 + D2 * .5); Rh = frame(Dh, Z) @ frame(dh, lat).T
        Q = Rh @ Rf.T; v = np.array([Q[2, 1] - Q[1, 2], Q[0, 2] - Q[2, 0], Q[1, 0] - Q[0, 1]]); tw = np.arctan2(v @ D2, np.trace(Q) - 1); Rm = axis_rot(D2, tw * .6) @ Rf
        M['twA' + s] = M['arm' + s] = at(Ra, sh, sh); M['fore' + s] = at(Rf, el, e2); M['twF' + s] = at(Rm, el, e2); M['hand' + s] = at(Rh, wr, w2); J.update({'arm' + s: sh, 'twA' + s: sh, 'fore' + s: e2, 'hand' + s: w2, 'twF' + s: e2 * .45 + w2 * .55, 'clav' + s: j(l + 'clavicle')})
        for a in (2, 3, 4, 5):
            p = [k(a, b) for b in (1, 2, 3, 4)]; q = w2 + Rh @ (p[0] - wr); c = 0; base = unit(Dh + Z * SPREAD[a]); T = unit(Z - base * base[2]); J[f'q{a}1' + s] = q
            for b in (1, 2, 3):
                d = p[b] - p[b - 1]; c += CURL[a][b - 1]; C = axis_rot(Z, -g * c); R = frame(C @ base, C @ T) @ frame(d, lat).T; M[f'f{a}{b}' + s] = at(R, p[b - 1], q); q = q + R @ d; J[f'q{a}{b + 1}' + s] = q
        Rt = axis_rot(Dh, -g * .34) @ axis_rot(np.cross(Dh, Z), -.46) # thumb rests closer to the index finger
        t = [k(1, b) for b in (1, 2, 3, 4)]; t0 = w2 + Rh @ (t[0] - wr); R = Rt @ Rh
        for b in (1, 2, 3): M[f'f1{b}' + s] = at(R, t[0], t0)
        J['thumb' + s] = t0; J['tip' + s] = t0 + R @ (t[3] - t[0]); J['fing' + s] = (J['q31' + s] + J['q41' + s]) / 2; J['fin2' + s] = (J['q32' + s] + J['q42' + s]) / 2; J['idx' + s] = J['q21' + s]; J['idx2' + s] = J['q22' + s]
        X = np.array([1., 0, 0]); hp, kn, an = j(l + 'upper-leg'), j(l + 'knee'), j(l + 'ankle'); Rt = frame(np.array([.022 * g, -1, .012]), X) @ frame(kn - hp, X).T; Rs = frame(np.array([.012 * g, -1, -.055]), X) @ frame(an - kn, X).T; k2 = hp + Rt @ (kn - hp); a2 = k2 + Rs @ (an - kn)
        d = j(l + 'foot-2') - an; Rf = axis_rot([0, 1, 0], g * .10 - np.arctan2(d[0], d[2])); q = (V[FOOT[s]] - an) @ Rf.T; z0, z1 = np.percentile(q[:, 2], [12, 70]); yh, yb = q[q[:, 2] < z0][:, 1].min(), q[(q[:, 2] > z1 - .02) & (q[:, 2] < z1 + .02)][:, 1].min(); Rf = axis_rot(X, np.arctan2(yb - yh, z1 - (q[:, 2].min() + z0) / 2)) @ Rf; M['thigh' + s] = at(Rt, hp, hp); M['shin' + s] = at(Rs, kn, k2); M['foot' + s] = M['toe' + s] = at(Rf, an, a2); J.update({'thigh' + s: hp, 'shin' + s: k2, 'foot' + s: a2, 'toe' + s: a2 + Rf @ (j(l + 'foot-1') + [0, .012, 0] - an), 'eye' + s: j(l + 'eye')})
    return [M[n] for n in SEG], J

# ---------------------------------------------------------------- weights of the game's bones on the base mesh
FOLD = {'f11': 'thumb', 'f12': 'thumb', 'f13': 'thumb', 'f21': 'idx', 'f22': 'idx2', 'f23': 'idx2', 'f31': 'fing', 'f41': 'fing', 'f51': 'fing', 'f32': 'fin2', 'f33': 'fin2', 'f42': 'fin2', 'f43': 'fin2', 'f52': 'fin2', 'f53': 'fin2', 'brow': 'head'}
W0 = np.zeros((NV, len(BONES)))
for n in SEG: q, s = (n[:-1], n[-1]) if n[-1] in 'LR' else (n, ''); q = FOLD.get(q, q); W0[:, BI[q + s if q != 'head' else 'head']] += MHW[n]
W0 /= np.maximum(W0.sum(1, keepdims=True), 1e-9)
def units(name, race):
    """Displacement field of one facial expression for a mix of ancestries."""
    D = np.zeros((NV, 3)); r = sum(race)
    for a, w in zip(('african', 'asian', 'caucasian'), race):
        if w > 0: i, d = mh.target(f'expression/units/{a}/{name}'); D[i] += d * w / r
    return D
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
LID = .57
class Face:
    """Lids, lips and brows: how strongly every point follows each of them, measured on scanned expressions."""
    def __init__(s, V, race):
        s.V = V; u = lambda n: units(n, race); s.close = u('eye-left-closure') + u('eye-right-closure'); s.smile = u('mouth-corner-puller'); s.up = u('mouth-elevation'); s.brow = u('eyebrows-left-up') + u('eyebrows-right-up'); s.eye = (cube(V, 'l-eye') + cube(V, 'r-eye')) / 2; pk = lambda D, m: (lambda d: d[np.argsort(-np.linalg.norm(d, axis=1))[:12]].mean(0))(D[m]); x = V[:, 0]; b = np.arange(NV) < mh.NBODY; s.tL = pk(s.smile, b & (x > 0)); s.tR = pk(s.smile, b & (x < 0)); s.tU = pk(s.up, b) * [0, 1, 1]; s.bL = pk(s.brow, b & (x > .01)); s.bR = pk(s.brow, b & (x < -.01))
    def weigh(s, W, P, move):
        """Moves weight from the head and jaw to the face bones. `move` interpolates a displacement field of the base mesh onto the points P."""
        W = W.copy(); R = axis_rot([1, 0, 0], LID); d = move(s.close); q = P - s.eye; q[:, 0] = 0; r = q @ R.T - q; w = np.clip((d * r).sum(1) / np.maximum((r * r).sum(1), 1e-10), 0, 1); w[np.linalg.norm(d, axis=1) < 2e-4] = 0; w[q[:, 1] < -.004] *= 0; x = P[:, 0]; L = {'lids': w}
        for n, D, t, m in (('lipL', s.smile, s.tL, smooth(-.004, .012, x)), ('lipR', s.smile, s.tR, smooth(-.004, .012, -x)), ('lipU', s.up, s.tU, 1), ('browL', s.brow, s.bL, smooth(-.006, .008, x)), ('browR', s.brow, s.bR, smooth(-.006, .008, -x))): L[n] = np.clip(move(D) @ t / (t @ t), 0, 1) * m
        L['lipU'] = L['lipU'] * (1 - np.maximum(L['lipL'], L['lipR']) * .5) * (1 - W[:, BI['jaw']]); tot = sum(L.values()); k = np.minimum(1, .98 / np.maximum(tot, 1e-9)); free = 1 - tot * k; W *= free[:, None]
        for n, v in L.items(): W[:, BI[n]] += v * k
        return W
def four(W):
    """Keeps the four strongest influences, as bytes that add up to 255."""
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w = np.where(w < .008, 0, w); w /= np.maximum(w.sum(1, keepdims=True), 1e-9); b = np.floor(w * 255 + .5).astype(int); b[:, 0] += 255 - b.sum(1); i = np.where(b > 0, i, 0); return i.astype(np.uint8), b.astype(np.uint8)
