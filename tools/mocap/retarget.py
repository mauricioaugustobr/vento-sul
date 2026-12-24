"""Moves a captured performance onto the skeleton of the game.
Every bone keeps the turn it makes from the T-pose of the capture; the rest pose of the game (arms 33 degrees from the body) is first turned into that T-pose."""
import json, os
import numpy as np
from bvh import Bvh

HERE = os.path.dirname(os.path.abspath(__file__))
RIG = json.load(open(os.path.join(HERE, 'rig.json')))            # joints of a man of average build, from tools/people
BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR']
PAR = {b: RIG['bones'][RIG['parent'][RIG['bones'].index(b)]] if RIG['parent'][RIG['bones'].index(b)] >= 0 else None for b in BONES}
J = {b: np.array(RIG['joints'][b]) * RIG['h'] for b in RIG['bones']}
SRC = dict(hips='Hips', spine='LowerBack', chest='Spine1', neck='Neck1', head='Head', clavL='LeftShoulder', armL='LeftArm', foreL='LeftForeArm', handL='LeftHand', clavR='RightShoulder', armR='RightArm', foreR='RightForeArm', handR='RightHand',
           thighL='LeftUpLeg', shinL='LeftLeg', footL='LeftFoot', toeL='LeftToeBase', thighR='RightUpLeg', shinR='RightLeg', footR='RightFoot', toeR='RightToeBase')
NEXT = dict(armL='foreL', foreL='handL', armR='foreR', foreR='handR', thighL='shinL', shinL='footL', thighR='shinR', shinR='footR')
I = {b: i for i, b in enumerate(BONES)}
HALF = ('75', '141', '143')                                       # filmed at 60 frames a second although the files say 120: in their jumps people would fall four times too fast


def between(a, b):
    """Shortest rotation from direction a to direction b."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)


def quat(M):
    """(…, 3, 3) -> (…, 4) as x, y, z, w."""
    M = np.asarray(M); m = M.reshape(-1, 3, 3); n = len(m); K = np.zeros((n, 4, 4)); a = m
    K[:, 0, 0] = a[:, 0, 0] - a[:, 1, 1] - a[:, 2, 2]; K[:, 1, 1] = a[:, 1, 1] - a[:, 0, 0] - a[:, 2, 2]; K[:, 2, 2] = a[:, 2, 2] - a[:, 0, 0] - a[:, 1, 1]; K[:, 3, 3] = a[:, 0, 0] + a[:, 1, 1] + a[:, 2, 2]
    for i, j, v in ((0, 1, a[:, 0, 1] + a[:, 1, 0]), (0, 2, a[:, 0, 2] + a[:, 2, 0]), (1, 2, a[:, 1, 2] + a[:, 2, 1]), (0, 3, a[:, 2, 1] - a[:, 1, 2]), (1, 3, a[:, 0, 2] - a[:, 2, 0]), (2, 3, a[:, 1, 0] - a[:, 0, 1])): K[:, i, j] = K[:, j, i] = v
    w, V = np.linalg.eigh(K); q = V[:, :, -1]; q *= np.where(q[:, 3:] < 0, -1, 1); return q.reshape(M.shape[:-2] + (4,))


def mat(q):
    q = np.asarray(q); x, y, z, w = np.moveaxis(q / np.linalg.norm(q, axis=-1, keepdims=True), -1, 0)
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1), np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)


def smooth(x, s):
    """Gaussian filter along time; s in frames."""
    if s <= 0: return x
    r = int(s * 3) + 1; k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); y = np.concatenate([np.repeat(x[:1], r, 0), x, np.repeat(x[-1:], r, 0)]); return np.stack([np.convolve(y[:, i], k, 'valid') for i in range(y.shape[1])], 1) if x.ndim > 1 else np.convolve(y, k, 'valid')


def ry(a):
    c, s = np.cos(a), np.sin(a); o, z = np.ones_like(c), np.zeros_like(c); return np.stack([np.stack([c, z, s], -1), np.stack([z, o, z], -1), np.stack([-s, z, c], -1)], -2)


class Move:
    """Performance on the game's skeleton: W world rotations, P world joints, both in metres of the target."""

    def __init__(self, path, step=2, flat=True):
        b = Bvh(path, step); self.fps = b.fps / (2 if os.path.basename(path).split('_')[0] in HALF else 1); self.n = b.n; n = b.n; W = np.zeros((n, len(BONES), 3, 3)); leg = lambda Q, r=0: np.linalg.norm(Q[r, b.id['LeftLeg']] - Q[r, b.id['LeftUpLeg']]) + np.linalg.norm(Q[r, b.id['LeftFoot']] - Q[r, b.id['LeftLeg']])
        for q in BONES:
            s = b.id[SRC[q]]; A = np.eye(3)
            if q in NEXT: A = between(J[NEXT[q]] - J[q], b.PT[0, b.id[SRC[NEXT[q]]]] - b.PT[0, s])
            elif q in ('handL', 'handR'): f = 'fore' + q[-1]; A = between(J[q] - J[f], b.PT[0, s] - b.PT[0, b.id[SRC[f]]])
            W[:, I[q]] = b.R[:, s] @ b.RT[0, s].T @ A
        self.k = (np.linalg.norm(J['shinL'] - J['thighL']) + np.linalg.norm(J['footL'] - J['shinL'])) / leg(b.PT); self.W = W; self.root = b.P[:, b.id['Hips']] * self.k; self.src = b
        self.gaze(); self.fk(); self.feet(flat)

    def fk(self):
        """Joints from rotations, with the hips where the performer had them."""
        P = np.zeros((self.n, len(BONES), 3)); hip = (self.src.P[:, self.src.id['LeftUpLeg']] + self.src.P[:, self.src.id['RightUpLeg']]) / 2 * self.k; mid = (J['thighL'] + J['thighR']) / 2 - J['hips']; P[:, 0] = hip - np.einsum('nij,j->ni', self.W[:, 0], mid)
        for q in BONES[1:]: p = I[PAR[q]]; P[:, I[q]] = P[:, p] + np.einsum('nij,j->ni', self.W[:, p], J[q] - J[PAR[q]])
        self.P = P

    def gaze(self):
        """The cap with the head markers sits a little differently on everybody: upright people look at the horizon."""
        up = self.W[:, I['chest'], 1, 1] > .955; f = self.W[:, I['head']] @ np.array([0, 0, 1.]); e = np.arcsin(np.clip(f[:, 1], -1, 1)); lo = np.median(e[up]) if up.sum() > 12 else 0; a = np.clip(lo + .035, -.5, .5)
        for b, k in (('neck', .4), ('head', 1.)): c, q = np.cos(a * k), np.sin(a * k); self.W[:, I[b]] = self.W[:, I[b]] @ np.array([[1, 0, 0], [0, c, -q], [0, q, c]])
        # the same for a tilt to one side: a cap that slipped makes people hang their heads
        H = np.einsum('nji,njk->nik', self.W[:, I['chest']], self.W[:, I['head']]); r = np.arcsin(np.clip(H[:, 1, 0], -1, 1)); m = np.median(r[up]) if up.sum() > 12 else 0; e = r - m; w = np.percentile(e, 92) - np.percentile(e, 8); d = -(m + e * (1 - min(1, .30 / max(w, 1e-6)))); c, q = np.cos(d), np.sin(d); o, z = np.ones_like(c), np.zeros_like(c); self.W[:, I['head']] = self.W[:, I['head']] @ np.stack([np.stack([c, -q, z], -1), np.stack([q, c, z], -1), np.stack([z, z, o], -1)], -2)

    def sole(self, s):
        """Height of heel and ball of a foot."""
        a, t = I['foot' + s], I['toe' + s]; heel = np.array([0, -J['foot' + s][1], -.045 * RIG['h']]); ball = np.array([0, -J['toe' + s][1], .0]); return (self.P[:, a] + np.einsum('nij,j->ni', self.W[:, a], heel))[:, 1], (self.P[:, t] + np.einsum('nij,j->ni', self.W[:, a], ball))[:, 1]

    def feet(self, flat):
        """Levels the soles: markers sit on shoes, so each foot has a constant tilt that is removed; the floor goes to zero."""
        for s in 'LR':
            a, t = I['foot' + s], I['toe' + s]; v = np.linalg.norm(np.gradient(smooth(self.P[:, t], 2), axis=0), axis=1) * self.fps; h = self.P[:, a, 1]; still = (v < .12) & (h < np.percentile(h, 45) + .012)
            if flat and still.sum() > 6:
                f = self.W[still, a] @ np.array([0, 0, 1.]); pit = np.median(np.arcsin(np.clip(f[:, 1], -1, 1))); u = self.W[still, a] @ np.array([1., 0, 0]); rol = np.median(np.arcsin(np.clip(u[:, 1], -1, 1))); pit, rol = np.clip([pit, rol], -.5, .5); c, q = np.cos(pit), np.sin(pit); X = np.array([[1, 0, 0], [0, c, -q], [0, q, c]]); c, q = np.cos(-rol), np.sin(-rol); Z = np.array([[c, -q, 0], [q, c, 0], [0, 0, 1]]); self.W[:, a] = self.W[:, a] @ X @ Z; self.W[:, t] = self.W[:, t] @ X @ Z
        self.fk(); lo = np.min([np.minimum(*self.sole(s)) for s in 'LR'], 0); f = np.percentile(lo, 12); self.floor = f; self.P[..., 1] -= f

    def heading(self, s=0.0):
        f = self.W[:, 0] @ np.array([0, 0, 1.]); a = np.unwrap(np.arctan2(f[:, 0], f[:, 2])); return smooth(a, s * self.fps)

    def speed(self): p = smooth(self.P[:, 0], .12 * self.fps); v = np.gradient(p, axis=0) * self.fps; return np.hypot(v[:, 0], v[:, 2])

    def local(self, a, b, yaw, pos):
        """Local rotations of frames a..b seen from a root with this heading and place: (n, bones, 4) and the shift of the hips."""
        Y = ry(-yaw); W = np.einsum('nij,nkjl->nkil', Y, self.W[a:b]); Q = np.zeros((b - a, len(BONES), 4)); Q[:, 0] = quat(W[:, 0])
        for q in BONES[1:]: Q[:, I[q]] = quat(np.swapaxes(W[:, I[PAR[q]]], -1, -2) @ W[:, I[q]])
        h = np.einsum('nij,nj->ni', Y, self.P[a:b, 0] - pos) - J['hips']; return Q, h
