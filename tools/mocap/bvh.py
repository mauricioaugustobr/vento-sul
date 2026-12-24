"""Reads the BVH files of the Carnegie Mellon motion capture database (cgspeed conversion): joint rotations and positions in metres."""
import re
import numpy as np

UNIT = 0.056444  # the capture skeletons are stored in units of 1/0.45 inch


def euler(order, a):
    """Rotation matrices from angles in degrees, (n, 3) -> (n, 3, 3), multiplied in channel order."""
    a = np.radians(a); n = len(a); M = np.broadcast_to(np.eye(3), (n, 3, 3)).copy()
    for k, ax in enumerate(order):
        c, s = np.cos(a[:, k]), np.sin(a[:, k]); R = np.zeros((n, 3, 3)); i = 'XYZ'.index(ax); j, l = (i + 1) % 3, (i + 2) % 3
        R[:, i, i] = 1; R[:, j, j] = c; R[:, l, l] = c; R[:, j, l] = -s; R[:, l, j] = s; M = M @ R
    return M


class Bvh:
    def __init__(self, path, step=1):
        t = open(path, encoding='latin-1').read(); head, body = t.split('MOTION', 1); self.names, self.par, self.off, self.ch = [], [], [], []; stack = []; self.end = {}
        end = False
        for l in head.split('\n'):
            w = l.split()
            if not w: continue
            if w[0] in ('ROOT', 'JOINT'): self.names.append(w[1]); self.par.append(stack[-1] if stack else -1); self.ch.append([]); self.off.append([0, 0, 0]); cur = len(self.names) - 1
            elif w[0] == 'End': end = True
            elif w[0] == '{': stack.append(-9 if end else cur); end = False
            elif w[0] == '}': stack.pop()
            elif w[0] == 'OFFSET':
                v = [float(x) for x in w[1:4]]
                if stack[-1] == -9: self.end[stack[-2]] = v
                else: self.off[stack[-1]] = v
            elif w[0] == 'CHANNELS': self.ch[stack[-1]] = w[2:]
        self.off = np.array(self.off) * UNIT; self.id = {n: i for i, n in enumerate(self.names)}
        self.fps = round(1 / float(re.search(r'Frame Time:\s*([\d.]+)', body)[1])); rows = body.split('\n'); s = next(i for i, r in enumerate(rows) if 'Frame Time' in r) + 1
        D = np.array([[float(x) for x in r.split()] for r in rows[s:] if r.strip()]); self.tpose = D[:1]; D = D[1:][::step]; self.fps /= step; self.n = len(D); self.R, self.P = self.fk(D); self.RT, self.PT = self.fk(self.tpose)

    def fk(self, D):
        n = len(D); R = np.zeros((n, len(self.names), 3, 3)); P = np.zeros((n, len(self.names), 3)); c = 0
        for j, ch in enumerate(self.ch):
            v = D[:, c:c + len(ch)]; c += len(ch); pos = [k for k, q in enumerate(ch) if q.endswith('position')]; rot = [k for k, q in enumerate(ch) if q.endswith('rotation')]
            L = euler([ch[k][0] for k in rot], v[:, rot]); o = np.broadcast_to(self.off[j], (n, 3)); p = self.par[j]
            if p < 0: R[:, j] = L; P[:, j] = o + (v[:, pos] * UNIT if pos else 0)
            else: R[:, j] = R[:, p] @ L; P[:, j] = P[:, p] + np.einsum('nij,nj->ni', R[:, p], o)
        return R, P
