"""Signed distance modelling for organic shapes. Points are (x left, y up, z forward)."""
import math
import numpy as np
from scipy.interpolate import PchipInterpolator


def v(*a): return np.array(a, float)


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25


def smax(a, b, k): return -smin(-a, -b, k)


def union(ds, k):
    r = ds[0]
    for d in ds[1:]: r = smin(r, d, k)
    return r


def ell(P, c, r):
    q = P - v(*c); r = np.array(np.broadcast_arrays(*r), float).T
    k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1) + 1e-9
    return k0 * (k0 - 1) / k1


def rot(P, c, ax, deg):
    """Rotate the query points around c so shapes can be tilted."""
    a = math.radians(deg); co, si = math.cos(a), math.sin(a); q = P - v(*c); o = q.copy()
    i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[ax]
    o[:, i] = co * q[:, i] + si * q[:, j]; o[:, j] = -si * q[:, i] + co * q[:, j]
    return o + v(*c)


def cone(P, a, b, ra, rb):
    a, b = v(*a), v(*b); ba = b - a; l2 = ba @ ba; rr = ra - rb; a2 = l2 - rr * rr; il = 1 / l2
    pa = P - a; y = pa @ ba; z = y - l2
    x2 = ((pa * l2 - y[:, None] * ba) ** 2).sum(1); y2 = y * y * l2; z2 = z * z * l2
    k = np.sign(rr) * rr * rr * x2
    d = (np.sqrt(np.maximum(x2 * a2 * il, 0)) + y * rr) * il - ra
    d = np.where(np.sign(y) * a2 * y2 < k, np.sqrt(x2 + y2) * il - ra, d)
    return np.where(np.sign(z) * a2 * z2 > k, np.sqrt(x2 + z2) * il - rb, d)


def box(P, c, h, r=0.):
    q = np.abs(P - v(*c)) - v(*h) + r
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r


def chain(P, pts, rs, k=.01):
    return union([cone(P, pts[i], pts[i + 1], rs[i], rs[i + 1]) for i in range(len(pts) - 1)], k)


def tube(P, prof, n=2.3):
    """Torso-like shape: prof rows = y, half width, front depth, back depth, z centre."""
    p = np.asarray(prof, float); y = np.clip(P[:, 1], p[0, 0], p[-1, 0])
    f = [PchipInterpolator(p[:, 0], p[:, i])(y) for i in range(1, 5)]
    x, z = P[:, 0], P[:, 2] - f[3]
    dz = np.where(z > 0, f[1], f[2])
    ax, az = np.abs(x) / f[0], np.abs(z) / dz
    rho = (ax ** n + az ** n) ** (1 / n) + 1e-9
    d = (rho - 1) * np.linalg.norm(np.stack([x, z], 1), axis=1) / rho
    d = np.where(rho < .3, -(1 - rho) * np.minimum(f[0], dz), d)
    return np.maximum(d, np.maximum(p[0, 0] - P[:, 1], P[:, 1] - p[-1, 0]))


def noise(P, s, seed=0):
    """Cheap smooth noise from a few rotated sines, about -1..1."""
    r = np.random.default_rng(seed); o = 0.
    for i in range(5):
        d = r.normal(size=3); d /= np.linalg.norm(d); o = o + np.sin(P @ d * s * (1 + .5 * i) + r.random() * 6.28) / (1 + .5 * i)
    return o / 2.6


def grad(f, P, e=.0012):
    g = np.stack([f(P + np.eye(3)[i] * e) - f(P - np.eye(3)[i] * e) for i in range(3)], 1)
    return g / (np.linalg.norm(g, axis=1)[:, None] + 1e-12)


def mesh(f, lo, hi, h):
    """Marching cubes over a box, coarse pass first so only cells near the surface are evaluated finely."""
    from skimage.measure import marching_cubes
    lo, hi = v(*lo) - h * v(.371, .533, .419), v(*hi)  # off the round numbers: a cut exactly on a grid plane gives degenerate triangles
    n = np.ceil((hi - lo) / h).astype(int) + 1
    c = 4
    nc = np.ceil((n - 1) / c).astype(int) + 1
    ax = [lo[i] + np.arange(nc[i]) * h * c for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    dc = f(G).reshape(nc)
    n = (nc - 1) * c + 1
    vol = np.full(n, 1., np.float32)
    near = np.zeros(nc - 1, bool)
    lim = h * c * 2.2
    a = np.abs(dc)
    m = a[:-1, :-1, :-1]
    for i in (0, 1):
        for j in (0, 1):
            for k in (0, 1): m = np.minimum(m, a[i:nc[0] - 1 + i, j:nc[1] - 1 + j, k:nc[2] - 1 + k])
    near = m < lim
    # start from the trilinear coarse field, then refine near cells
    from scipy.ndimage import zoom
    fl = np.repeat(np.repeat(np.repeat(dc[:-1, :-1, :-1], c, 0), c, 1), c, 2)
    vol[:-1, :-1, :-1] = fl
    mask = np.zeros(n, bool)
    mk = np.repeat(np.repeat(np.repeat(near, c, 0), c, 1), c, 2)
    mask[:-1, :-1, :-1] = mk
    for ax_ in range(3): mask |= np.roll(mask, 1, ax_)
    I = np.argwhere(mask)
    vol[mask] = f(lo + I * h)
    if vol.min() >= 0: return np.zeros((0, 3)), np.zeros((0, 3), int)
    V, F, _, _ = marching_cubes(vol, 0, spacing=(h, h, h))  # counter-clockwise seen from outside
    _, i, inv = np.unique(np.round(V / h, 3), axis=0, return_index=True, return_inverse=True); V, F = V[i], inv.reshape(-1)[F]  # weld
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0])]
    return V + lo, F
