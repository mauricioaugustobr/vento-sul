"""Fine parts shared by the road vehicles: wheels, lamp units, grilles, mirrors, trim and cockpit.
Model axes: front = -Y, up = +Z, left = +X. `c` is always a Car (see carlib.py)."""
import math
import numpy as np
from vslib import *
from props import text, loft, slab

TAU = 2 * math.pi
CLEAR = Mat('d5dde2', .03, 0., 'glass', 1.)      # lamp covers: thin and clear
HOUSE = Mat('1b1d20', .38, .35)                  # inside of lamp units
RUB = Mat('161618', .88)
RIM = Mat('c3c7cb', .26, .95)
GUN = Mat('4b4f55', .34, .85)
DISC = Mat('8f9396', .32, 1.)
BLK = Mat('0a0a0b', .85)
GLOW = Mat('7a4a1c', .4, 0, 'lamp')


def M4(R=None, t=(0, 0, 0)):
    M = np.eye(4)
    if R is not None: M[:3, :3] = R
    M[:3, 3] = t; return M


def Rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def fillet(pts, r=.02, k=4):
    """Closed polygon with rounded corners; r may be one radius per corner."""
    P = np.asarray(pts, float); n = len(P); R = np.broadcast_to(r, (n,)); out = []
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]; u, v = a - b, c - b; lu, lv = np.linalg.norm(u) + 1e-12, np.linalg.norm(v) + 1e-12; d = min(R[i], lu * .47, lv * .47); p, q = b + u / lu * d, b + v / lv * d
        out += [(1 - t) ** 2 * p + 2 * t * (1 - t) * b + t * t * q for t in np.linspace(0, 1, k + 1)]
    return np.array(out)


def even(ring, n): return resample(np.r_[ring, ring[:1]], np.linspace(0, 1, n, endpoint=False))


def on(c, ring, sg, axis='y'):
    """Points of an outline projected on the bodywork; those that miss it slide towards the centre."""
    ring = np.asarray(ring, float); ce = ring.mean(0); P, N = [], []
    for p in ring:
        for k in np.linspace(0, .7, 15):
            q = p + (ce - p) * k; h, n = c.hit(axis, q[0], q[1], sg)
            if h is not None: break
        else: return None, None
        P.append(h); N.append(n)
    return np.array(P), np.array(N)


def fan(b, R, m):
    n = len(R); b.add(np.r_[R, [R.mean(0)]], [(i, (i + 1) % n, n) for i in range(n)], m)


def solid_pos(b):
    V = b.verts(); V = V - V.mean(0); v = sum(V[f[0]] @ np.cross(V[f[i]], V[f[i + 1]]) for f in b.F for i in range(1, len(f) - 1))
    if v < 0: b.F = [f[::-1] for f in b.F]
    return b


def pocket(c, g, ring, sg, depth, mat, shrink=.94, axis='y', floor=None, curve=0):
    """Cutter for a recess whose floor follows the bodywork."""
    P, _ = on(c, ring, sg, axis)
    if P is None: return
    ax = np.array([0, sg, 0.]) if axis == 'y' else np.array([sg, 0., 0]); ix = [0, 2] if axis == 'y' else [1, 2]; I = P - ax * depth; ce = I.mean(0); I[:, ix] = ce[ix] + (I[:, ix] - ce[ix]) * shrink; O = P + ax * .03; ce = O.mean(0); O[:, ix] = ce[ix] + (O[:, ix] - ce[ix]) * (1 + (1 - shrink) * .03 / depth)
    F = O.copy(); a = 1 if axis == 'y' else 0; F[:, a] = (O[:, a] * sg).max() * sg + sg * .25                     # the lid lies well in front: the bodywork bulges between the points of the outline
    L = [F, O, I]; ce = np.asarray(ring, float).mean(0)
    for t in np.linspace(1, 0, curve + 2)[1:-1]:                                    # big panes keep the curve of the body
        q, _ = on(c, ce + (np.asarray(ring) - ce) * t * shrink, sg, axis)
        if q is not None: L.append(q - ax * depth)
    b = Builder(); b.grid(np.array(L), mat, closed_v=True, matfn=(lambda i, j: mat if i < 2 else floor) if floor else None); fan(b, F, mat); fan(b, L[-1][::-1], floor or mat); g.merge(solid_pos(b))


class Pocket:
    """A recess in the bodywork: outline in the projection plane, cut by Car.solid() and filled by the details."""

    def __init__(s, pts, sg=-1, r=.02, depth=.05, both=False, mat=HOUSE, n=48, axis='y', shrink=.94, far=None, floor=None, curve=0):
        s.floor, s.curve = floor, curve; s.ring = even(fillet(pts, r), n); s.sg, s.depth, s.both, s.mat, s.axis, s.shrink, s.far = sg, depth, both, mat, axis, shrink, far

    def sides(s):
        if s.axis == 'x': return [(1, s.ring), (-1, s.ring)] if s.both else [(s.sg, s.ring)]
        return [(1, s.ring), (-1, s.ring * [-1, 1])] if s.both else [(1, s.ring)]

    def cut(s, c, g):
        for sd, R in s.sides(): pocket(c, g, R, sd if s.axis == 'x' else s.sg, s.depth, s.mat, s.shrink, s.axis, s.floor, s.curve)

    def fill(s, c, mat, off=.003, nu=9, nv=4, thick=.006):
        """Plain panel instead of the recess (far models)."""
        for sd, R in s.sides(): c.patch(s.axis, R, mat if not isinstance(mat, tuple) else mat[0 if sd > 0 else 1], off=off, thick=thick, nu=nu, nv=nv, sgn=sd if s.axis == 'x' else s.sg)

    def cover(s, c, mat=CLEAR, off=.0012, nu=9, nv=4): s.fill(c, mat, off, nu, nv, .004)

    def rim(s, c, r, mat, off=.0, sq=1., n=6, k=None):
        """Bead around the edge."""
        for sd, R in s.sides():
            P, N = on(c, R, sd if s.axis == 'x' else s.sg, s.axis)
            if P is None: continue
            P = P + N * off; c.D.tube(np.r_[P, P[:2]], r, mat, n, caps=False, squash=sq)


def surf(c, x, z, sg, d=0., axis='y'):
    h, n = c.hit(axis, x, z, sg)
    return None if h is None else h - (np.array([0, sg * d, 0]) if axis == 'y' else np.array([sg * d, 0, 0]) if axis == 'x' else np.array([0, 0, d]))


def bowl(c, x, z, r, sg, kind, d=.010, deep=.045, ring=None, n=22, bulb=.42):
    """Reflector with a lens in the middle, sunk into the bodywork."""
    p = surf(c, x, z, sg)
    if p is None: return
    ring = ring or Mat('d9dcdf', .14, 1.); q = [(r * 1.08, d + .012), (r * 1.07, d), (r * 1.0, d - .002), (r * .94, d + .008), (r * .80, d + deep * .55), (r * .52, d + deep), (r * .30, d + deep * 1.05), (0, d + deep * 1.05)]
    c.D.revolve([(a, -sg * t) for a, t in q], ring, n, 'y', p); e = np.array([r * bulb, r * bulb * .72, r * bulb])
    c.D.sphere(p - [0, sg * (d + deep * .72), 0], e, kind, 8, 14); c.D.revolve([(a, -sg * t) for a, t in ((r * (bulb + .10), d + deep * .98), (r * (bulb + .08), d + deep * .60), (r * bulb * .94, d + deep * .56), (r * bulb * .92, d + deep * .75))], GUN, 16, 'y', p)


def strip(c, pts, r, kind, sg, d=.018, n=8, m=14, sq=1., axis='y'):
    """Light bar following the bodywork at a depth d."""
    P = [surf(c, *q, sg, d, axis) for q in resample(np.asarray(pts, float), np.linspace(0, 1, m))]; P = [p for p in P if p is not None]
    if len(P) > 1: c.D.tube(P, r, kind, n, squash=sq)


def cells(c, q, nx, nz, kind, sg, d=.016, h=.007):
    """Field of little pyramids, the texture of a rear reflector. q: four corners from bottom-left, counter-clockwise."""
    q = np.asarray(q, float); at = lambda u, v: (1 - u) * (1 - v) * q[0] + u * (1 - v) * q[1] + u * v * q[2] + (1 - u) * v * q[3]
    for i in range(nx):
        for j in range(nz):
            P = [surf(c, *at((i + a) / nx, (j + b) / nz), sg, d) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
            if any(p is None for p in P): continue
            e = np.mean(P, 0) + [0, sg * h, 0]; c.D.add([*P, e], [(k, (k + 1) % 4, 4) if sg < 0 else ((k + 1) % 4, k, 4) for k in range(4)], kind)


def both(fn):
    """fn(sd) for the left (+1) and right (-1) half."""
    for sd in (1, -1): fn(sd)


def mx(pts, sd): return np.asarray(pts, float) * [sd, 1]


def bars(c, pk, n, r, mat, mode='h', d=.012, sq=1., m=15, inset=.03, seg=8):
    """Grille bars across a pocket, bent with the bodywork."""
    R = pk.ring; lo, hi = R.min(0), R.max(0); a, b = (1, 0) if mode == 'h' else (0, 1)
    for v in np.linspace(lo[a], hi[a], n + 2)[1:-1]:
        x = []
        for i in range(len(R)):
            p, q = R[i], R[(i + 1) % len(R)]
            if (p[a] - v) * (q[a] - v) < 0: x.append(p[b] + (q[b] - p[b]) * (v - p[a]) / (q[a] - p[a]))
        if len(x) < 2: continue
        x0, x1 = min(x), max(x); k = (x1 - x0) * inset; L = [(t, v) if mode == 'h' else (v, t) for t in np.linspace(x0 + k * 0, x1 - k * 0, m if mode == 'h' else max(4, m // 2))]
        for sd in ((1, -1) if pk.both else (1,)): strip(c, mx(L, sd) if pk.axis == 'y' else L, r, mat, pk.sg if pk.axis == 'y' else sd, d, seg, len(L), sq, pk.axis)


def mesh(c, pk, step, r, mat, d=.02):
    """Diamond mesh behind the bars."""
    R = pk.ring; lo, hi = R.min(0), R.max(0); H = hi[1] - lo[1]
    for s in (1, -1):
        for x in np.arange(lo[0] - H, hi[0] + H, step):
            L = [(x + s * H * (t - .5), lo[1] + H * t) for t in np.linspace(0, 1, 9)]; L = [p for p in L if inside(R, p)]
            if len(L) > 1:
                for sd in ((1, -1) if pk.both else (1,)): strip(c, mx(L, sd), r, mat, pk.sg, d, 3, 4)


def lamp_head(c, pk, eyes=(), led=(), ind=(), cover=True, ring=None):
    """Headlamp unit. eyes: (x, z, r); led, ind: (path, radius)."""
    if hasattr(pk, 'montar'): return pk.montar(c)
    K, l, sg = c.K, c.lod, pk.sg
    if l == 2: return
    if l: pk.fill(c, HOUSE, off=.002, nu=8, nv=3)
    for sd in (1, -1):
        for x, z, r in eyes:
            if l == 0: bowl(c, sd * x, z, r, sg, K['head'], d=.018, deep=min(.045, pk.depth * .8), ring=ring); continue
            p = surf(c, sd * x, z, sg, -.004)
            if p is not None: c.D.revolve([(0, -sg * .012), (r, -sg * .012), (r, sg * .003), (0, sg * .005)], K['head'], 12, 'y', p)
        for L, k in ((led, K['head']), (ind, K['ind'][0 if sd > 0 else 1])):
            for path, r in L: strip(c, mx(path, sd), r, k, sg, .014 if l == 0 else -.003, 8 if l == 0 else 4, 18 if l == 0 else 7)
    if l == 0 and cover: pk.cover(c)


def lamp_tail(c, pk, fields=(), led=(), cover=True, deep=.018):
    """Rear lamp unit. fields: (four corners, columns, rows, material or (left, right)); led: (path, radius, material)."""
    if hasattr(pk, 'montar'): return pk.montar(c)
    l, sg = c.lod, pk.sg
    if l == 2: return
    if l: pk.fill(c, HOUSE, off=.002, nu=8, nv=3)
    for sd in (1, -1):
        for q, nx, nz, k in fields:
            k = k[0 if sd > 0 else 1] if isinstance(k, tuple) else k; q = mx(q, sd); q = q if sd > 0 else q[[1, 0, 3, 2]]
            if l == 0: cells(c, q, nx, nz, k, sg, deep)
            else: c.patch('y', q, k, off=.005, thick=.006, nu=4, nv=2, sgn=sg)
        for path, r, k in led: strip(c, mx(path, sd), r, k[0 if sd > 0 else 1] if isinstance(k, tuple) else k, sg, .012 if l == 0 else -.004, 8 if l == 0 else 4, 18 if l == 0 else 7)
    if l == 0 and cover: pk.cover(c)


def grille(c, pk, n=4, r=.006, mat=GUN, mode='h', frame=None, net=0., d=.014, sq=1., fr=.0065):
    """Bars, mesh and frame of a recessed grille; flat but still barred at a distance."""
    if hasattr(pk, 'montar'): return pk.montar(c)
    l = c.lod
    if l == 2: return
    if l: pk.fill(c, c.K['trim'], off=.002, nu=9, nv=3)
    if n: bars(c, pk, n if l == 0 else min(n, 5), r * (1 if l == 0 else 1.25), mat, mode, d if l == 0 else -.005, sq, 15 if l == 0 else 7, seg=8 if l == 0 else 4)
    if net and l == 0: mesh(c, pk, net, .0024, Mat('24262a', .5, .5), d + .012)
    if frame:
        q = pk.ring; pk.ring = q if l == 0 else q[::2]; pk.rim(c, fr, frame, .001 if l == 0 else .004, n=8 if l == 0 else 4); pk.ring = q


def rear_brake(c, x, z, h=.014, off=.012):
    if c.lod < 2: c.patch('y', [(-x, z), (x, z), (x, z + h), (-x, z + h)], c.K['trim'], off=off, thick=off + .01, sgn=1, nu=7, nv=2); c.patch('y', [(-x * .93, z + h * .2), (x * .93, z + h * .2), (x * .93, z + h * .8), (-x * .93, z + h * .8)], c.K['brake'], off=off + .003, thick=.008, sgn=1, nu=7, nv=2)


def fin(c, q, x=0., h=.055, mat=None):
    """Shark fin aerial on the roof."""
    if c.lod == 2: return
    y, z = float(c.y(q)), float(c.roof_z(x, q)); R = []
    for t in np.linspace(0, 1, 7): w, a, b = .022 * (1 - t) ** .6 + .0015, -.085 + .115 * t ** 1.3, .075 - .012 * t; R.append([(x + w * u, y + (a + b) / 2 + (b - a) / 2 * v, z - .006 + (h + .006) * t) for u, v in ((0, -1), (.6, -.7), (1, 0), (.75, .75), (0, 1), (-.75, .75), (-1, 0), (-.6, -.7))])
    loft(c.D, R, mat or c.K['paint'])


def sensors(c, xs, z, sg, r=.0105):
    """Parking sensors on the bumper."""
    if c.lod: return
    for x in xs:
        for sd in (1, -1):
            p, n = c.hit('y', sd * x, z, sg)
            if p is not None: c.D.revolve([(r * 1.25, -.004), (r * 1.25, .0012), (r, .0018), (r * .92, .0002), (0, .0002)], c.K['black'], 12, 'y', p) if sg > 0 else c.D.revolve([(r * 1.25, .004), (r * 1.25, -.0012), (r, -.0018), (r * .92, -.0002), (0, -.0002)], c.K['black'], 12, 'y', p)


def bumper(c, q0, sg, z, half, reach, h=.05, mat=None, sag=.10, pw=4., th=.034, n=25):
    """Separate chrome bumper: rounded blade that wraps around the corners."""
    if c.lod == 2: n = 7
    elif c.lod: n = 13
    mat = mat or c.K['chrome']; S = ((-.55, -1), (.35, -.92), (.86, -.55), (1, 0), (.86, .55), (.35, .92), (-.55, 1), (-.75, .8), (-.75, -.8)); R = []
    for x in np.linspace(-half, half, n): u = abs(x) / half; y = float(c.y(q0)) + sg * (reach - sag * u ** pw); a = math.atan2(sag * pw * u ** (pw - 1) / half * math.copysign(1, x), 1); k = 1 - .25 * u ** 10; R.append([(x + th * s * math.sin(a), y + sg * th * s * math.cos(a), z + h * k * t) for s, t in S])
    loft(c.D, R, mat)


def round_lamp(c, x, z, r, sg, kind, ring=None, both=True, dome=.35):
    """Classic round lamp: bright bezel, fluted lens."""
    K = c.K; ring = ring or K['chrome']; n = [32, 14, 8][c.lod]
    for sd in ((1, -1) if both else (1,)):
        p = surf(c, sd * x, z, sg)
        if p is None: continue
        k = kind[0 if sd > 0 else 1] if isinstance(kind, tuple) else kind; b = Builder()
        if c.lod == 2: b.revolve([(0, -.03), (r * 1.1, -.03), (r * 1.1, .01), (0, .02)], k, n, 'z')
        else:
            b.revolve([(r * 1.17, -.075), (r * 1.18, -.004), (r * 1.15, .012), (r * 1.07, .019), (r * 1.01, .014), (r * .99, .002), (r * .99, -.02)], ring, n, 'z')
            t = np.linspace(1, 0, 8 if c.lod == 0 else 4); b.revolve([(r * u, .004 + r * dome * (1 - u * u)) for u in t], k, n, 'z')
            if c.lod == 0 and r > .055: [b.tube([(r * a, -r * h_, .006 + r * dome * (1 - a * a - h_ * h_)), (r * a, 0, .0065 + r * dome * (1 - a * a)), (r * a, r * h_, .006 + r * dome * (1 - a * a - h_ * h_))], .0022, k, 4) for a in np.linspace(-.72, .72, 7) for h_ in (math.sqrt(.92 - a * a),)]
        c.D.merge(b, M4(np.c_[[1, 0, 0], [0, 0, 1], [0, -1, 0]] if sg < 0 else np.c_[[-1, 0, 0], [0, 0, 1], [0, 1, 0]], p))


def inward(b, zmid, y0, y1):
    """Turns every face of a lining towards the middle of the cabin."""
    V = b.verts(); F = []
    for f in b.F:
        P = V[list(f)]; c = P.mean(0); n = sum((np.cross(P[i] - P[0], P[i + 1] - P[0]) for i in range(1, len(P) - 1)), np.zeros(3)); F.append(f if n @ (np.array([0, np.clip(c[1], y0, y1), zmid]) - c) > 0 else f[::-1])
    b.F = F; return b


def inside(R, p):
    k = False
    for i in range(len(R)):
        a, b = R[i - 1], R[i]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]: k = not k
    return k


# ------------------------------------------------------------------ outside trim
def arch_lip(c, mat, wide=.022, out=.007, n=34):
    """Rolled edge around the wheel arches; wide and thick for plastic cladding."""
    sp = c.sp
    if c.lod == 2 and wide < .03: return
    n = [n, 18, 9][c.lod]
    for ax in sp['axles']:
        R = sp['arch']; zc = sp['wr'] + ax.get('dz', 0)
        for sd in (1, -1):
            rows = []
            for a in np.linspace(-.35, math.pi + .35, n):
                u = np.array([math.cos(a), math.sin(a)]); pt = lambda r: (ax['s'] + r * u[0], zc + r * u[1]); g = []
                for r in (R + wide, R + .003):
                    h, _ = c.hit('x', *pt(r), sd); g.append(None if h is None or abs(h[0]) < c.hw * .55 else h[0])
                if None in g: rows.append(None); continue
                x0, x1 = g; q = [(R + wide, x0 - sd * .002), (R + wide * .86, x0 + sd * out * .62 + (x1 - x0) * .14), (R + wide * .45, x0 + (x1 - x0) * .55 + sd * out), (R + .002, x1 + sd * out * .9), (R - .005, x1 + sd * out * .2), (R - .005, x1 - sd * .035)]
                rows.append([(x, float(c.y(ax['s'] + r * u[0])), zc + r * u[1]) for r, x in q])
            k, best = [], []
            for r in rows + [None]:
                if r is None: best = max(best, k, key=len); k = []
                else: k.append(r)
            if len(best) > 2: c.D.grid(np.array(best), mat, flip=sd > 0); c.D.poly(best[0], mat); c.D.poly(best[-1], mat)


def beads(c, mat=None, r=.0055):
    """Seal along the lower edge of the side windows and around the screens."""
    if 'cb' not in c.lab or c.lod == 2: return
    j = c.lab.index('cb') + 1; t = c.tags; k = [i for i, q in enumerate(t) if q in ('w1', 'pb', 'w2')]
    if not k: return
    P = c.P[j][k[0]:k[-1] + 2]; q = resample(P, np.linspace(0, 1, 26 if c.lod == 0 else 11))
    for sd in (1, -1): c.D.tube(q * [sd, 1, 1] + [sd * .002, 0, 0], r, mat or Mat('d9dcdf', .16, 1.), 6 if c.lod == 0 else 4)


def mirror(c, q, z, arm=.06, size=(.1, .085, .13), mat=None, low=None, blink=True):
    """Door mirror: rounded shell, sunk glass, slim foot."""
    A, D, H = size[0] * .98, size[1] * 1.45, size[2] * .54; mat = mat or c.K['paint']; low = low or c.K['trim']; m = [26, 12, 6][c.lod]; nt = [7, 4, 2][c.lod]
    for sd in (1, -1):
        h, _ = c.hit('x', q, z, sd)
        if h is None: continue
        o = h + np.array([sd * (arm + A * .92), .01, .045]); T = M4(Rz(sd * .13), o); b = Builder(); a = np.arange(m) * TAU / m; cs, sn = np.cos(a), np.sin(a); e = 2 / 3.1; S = np.c_[A * np.sign(cs) * abs(cs) ** e, H * np.sign(sn) * abs(sn) ** e]; S[:, 0] *= 1 + sd * 0; S[:, 1] *= 1 - .10 * np.clip(sd * S[:, 0] / A, 0, 1)
        prof = [(-D * .62 * math.cos(t), math.sin(t) ** .72) for t in np.linspace(.10, math.pi / 2, nt)] + [(D * .20, 1.0), (D * .36, .985), (D * .38, .95)]
        P = np.array([np.c_[S[:, 0] * k, np.full(m, y), S[:, 1] * k] for y, k in prof]); b.grid(P, mat, closed_v=True, flip=True, matfn=lambda i, j: low if sn[j] + sn[(j + 1) % m] < -.95 or i >= len(prof) - 2 else mat); b.poly(P[0], mat, flip=True)
        g = np.c_[S[:, 0] * .95, np.full(m, D * .33), S[:, 1] * .95]; b.poly(g, c.K['chrome']); c.D.merge(b, T)
        if c.lod == 0:
            if blink: L = [T[:3, :3] @ np.array([sd * A * x, -D * .62 * math.sqrt(max(0, 1 - (x * .98) ** 2.4)) - .002, H * .06]) + o for x in (.30, .5, .7, .85, .95)]; c.D.tube(L, .0045, c.K['ind'][0 if sd > 0 else 1], 6)
        w = [h - [sd * .015, 0, -.004], h + [sd * arm * .55, .002, .014], o + [-sd * A * .55, .0, -H * .50]]; c.D.tube(catmull(w, 4) if c.lod == 0 else w, [.022, .021, .020, .019, .018, .017, .016, .015, .014] if c.lod == 0 else .017, low, 8 if c.lod == 0 else 5, up=(0, 1, 0), squash=.55)


def handle(c, q, z, ln=.15, mat=None):
    """Pull handle over a shallow cup."""
    if c.sp.get('duas_portas') and getattr(c, 'handles', None): return
    mat = mat or c.sp.get('handle_mat', c.K['paint']); c.__dict__.setdefault('handles', []).append((q, z))
    if c.lod == 2: return
    for sd in (1, -1):
        if c.lod:
            h, n = c.hit('x', q, z, sd)
            if h is not None: c.D.box(h + np.array([sd * .014, 0, 0]), (.014, ln, .022), mat)
            continue
        c.patch('x', fillet([(q - ln * .40, z - .024), (q + ln * .30, z - .024), (q + ln * .30, z + .020), (q - ln * .40, z + .020)], .02), c.K['cup'], off=.0009, thick=.003, nu=7, nv=3, sgn=sd); rows = []
        for t in np.linspace(0, 1, 13):
            h, n = c.hit('x', q + ln * (t - .5), z + .006 * math.sin(t * math.pi), sd)
            if h is None: continue
            u = 1 - abs(2 * t - 1) ** 5; ce = h + n * (.004 + .024 * u); a = .0125 - .003 * abs(2 * t - 1) ** 3; rows.append([ce + n * x * .0062 + np.array([0, 0, y * a]) for x, y in ((-.7, -.8), (0, -1), (.75, -.75), (1, 0), (.75, .75), (0, 1), (-.7, .8), (-1, 0))])
        if len(rows) > 3: loft(c.D, rows, mat)
        h, n = c.hit('x', q + ln * .68, z - .002, sd)
        if h is not None and sd > 0: c.D.revolve([(.0085, -.002), (.0085, .0022), (.006, .003), (0, .003)], c.K['chrome'], 12, 'x', h)


def lettering(c, s, x, z, sg, h, mat, off=.004, f='barlow-condensed-latin-700', w=None, axis='y', wrap=False, slant=0., res=None):
    """Text lying on the bodywork, readable from outside; wrap bends it with the surface."""
    if c.lod: return
    if 'letreiro' in c.sp:
        if s in ('1.6', '1.0', '4x4', '77'): return
        s = c.sp['letreiro']
        if c.sp.get('old'): f = 'lobster-latin-400'
        else: s, f = s.upper(), 'barlow-condensed-latin-700'
        h = min(h, (.29 if x else .60) / max(1, len(s) * .79))
    if wrap:
        q = Builder(); text(q, s, h, mat, None, f, res or (2 if h > .05 else 1), w); V = q.verts(); V[:, 0] += V[:, 1] * slant; d = sg if axis == 'x' else -sg; P = np.zeros_like(V); u0, u1 = V[:, 0].min(), V[:, 0].max()
        for i, v in enumerate(V):
            p, n = c.hit(axis, x + d * v[0], z + v[1], sg)
            if p is None: return
            P[i] = p + n * off
        q.V = [P]; c.D.merge(q); return
    p, n = c.hit(axis, x, z, sg)
    if p is None: return
    if axis == 'y': r = np.array([-sg, 0, 0.])
    else: r = np.array([0, sg, 0.])
    up = np.array([0, 0, 1.]); up = up - n * (up @ n); up /= np.linalg.norm(up); r = np.cross(up, n); text(c.D, s, h, mat, M4(np.c_[r, up, n], p + n * off), f, 2 if h > .05 else 1, w)


def emblem(c, x, z, sg, r=.034, off=.003):
    """Maker's badge: a sun over two waves inside a ring."""
    if c.lod == 2: return
    p, n = c.hit('y', x, z, sg)
    if p is None: return
    up = np.array([0, 0, 1.]); up = up - n * (up @ n); up /= np.linalg.norm(up); R = M4(np.c_[np.cross(up, n), up, n], p + n * off); b = Builder(); ch = c.K['chrome']; k = 28 if c.lod == 0 else 10; a = np.arange(k + 1) * TAU / k
    b.revolve([(0, .001), (r * .93, .001), (r, -.004)], Mat('15303a', .25), k, 'z')
    if c.lod == 0:
        b.tube(np.c_[r * np.cos(a), r * np.sin(a), a * 0], r * .10, ch, 6, caps=False)
        for y, l in ((-.30, .78), (-.02, .86)): t = np.linspace(-1, 1, 11); b.tube(np.c_[r * l * t, r * (y + .13 * np.sin(t * math.pi)), t * 0 + .0015], r * .075, ch, 5)
        b.revolve([(r * .30, 0), (r * .27, .003), (0, .004)], ch, 14, 'z', (0, r * .44, 0))
    c.D.merge(b, R)


def tag(c, seed=1):
    g = np.random.default_rng(seed); A = 'ABCDEFGHJKLMNPRSTVXZ'; return ''.join(A[i] for i in g.integers(0, 20, 3)) + str(g.integers(0, 9)) + A[g.integers(0, 20)] + '%02d' % g.integers(10, 99)


def plate(c, z, w=.4, h=.13, lift=(.012, .012), code=None, xr=0.):
    """Front plate at z[0], rear plate at z[1], with embossed characters."""
    code = code or tag(c, c.sp.get('placa', int(c.L * 1000 + c.sp['W'] * 370))); K = c.K
    if c.lod == 2: return
    for sg, zz, up in ((-1, z[0], lift[0]), (1, z[1], lift[1])):
        if zz is None: continue
        x = xr if sg > 0 else 0.; p, _ = c.hit('y', x, zz, sg)
        if p is None: continue
        o = np.array([x, p[1] + sg * up, zz]); T = M4(np.array([[-sg, 0, 0], [0, 0, sg], [0, 1, 0.]]), o); b = Builder(); rr = lambda W, H, r: fillet([(-W / 2, -H / 2), (W / 2, -H / 2), (W / 2, H / 2), (-W / 2, H / 2)], r, 3 if c.lod == 0 else 1)
        O, I = rr(w + .024, h + .024, .012), rr(w, h, .008)
        ring = lambda R, q: np.c_[R, np.full(len(R), q)]
        b.grid(np.array([ring(O, -.02), ring(O, .003), ring(I * 1.012, .005), ring(I, .002)]), K['trim'], closed_v=True, flip=True); b.poly(ring(I, .002), K['plate'])
        band = [(-w / 2 + .003, h * .27), (w / 2 - .003, h * .27), (w / 2 - .003, h / 2 - .003), (-w / 2 + .003, h / 2 - .003)]; b.poly(ring(fillet(band, .005, 2), .0026), K['plateb'])
        if c.lod == 0:
            text(b, code, h * .47, Mat('16171a', .5), M4(None, (0, -h * .115, .0032)), 'barlow-condensed-latin-700', 1, w * .86); text(b, 'SÃO TELMO', h * .095, Mat('f4f4f2', .5), M4(None, (0, h * .385, .0032)), 'barlow-condensed-latin-700', 1)
            for x in (-w * .33, w * .33): b.revolve([(.005, 0), (.005, .002), (0, .003)], K['chrome'], 8, 'z', (x, h * .37, .0026))
        else: b.box((0, -h * .115, .0032), (w * .8, h * .42, .0008), Mat('5b5d60', .5))
        c.D.merge(b, T)


def exhaust(c, xs, z, r=.03, back=.0, oval=1., mat=None):
    """Tailpipe with a rolled lip and a dark bore."""
    if c.lod == 2 or c.sp.get('eletrico'): return
    n = 20 if c.lod == 0 else 8
    for x in xs:
        p = surf(c, x, z + r + .045, 1); y = (float(c.y(c.L)) - .06 if p is None else p[1] - .050) + back; b = Builder(); b.revolve([(r * .86, -.16), (r * .92, -.10), (r, -.03), (r, .058), (r * .985, .064), (r * .93, .066), (r * .885, .060), (r * .87, .03), (r * .86, -.05)], mat or c.K['chrome'], n, 'y'); b.revolve([(r * .87, -.045), (0, -.05)], BLK, n, 'y'); c.D.merge(b, M4(np.diag([oval, 1, 1.]), (x, y, z)))


def wiper(c, a, b, piv, mat=None, sg=-1):
    """Blade a-b resting on the glass and the arm that holds it; points are (x, z) seen from the front."""
    mat = mat or c.K['trim']; P = [surf(c, *q, sg) for q in resample(np.array([a, b], float), np.linspace(0, 1, 6))]
    if any(p is None for p in P): return
    n = c.hit('y', *(np.add(a, b) / 2), sg)[1]; P = np.array(P); c.D.tube(P + n * .007, .0042, mat, 5, squash=1.6); m = P[2] * .5 + P[3] * .5 + n * .020; o = surf(c, *piv, sg)
    if o is None: return
    o = o + n * .012; c.D.tube([o, o * .7 + m * .3 + n * .014, m, P[3] + n * .012], [.0062, .0055, .0042, .004], mat, 6, squash=.7); c.D.revolve([(.012, -.012), (.012, .008), (.008, .012), (0, .012)], mat, 10, 'z', o - n * .004)


def wipers(c, sets, up=.026, mat=None, sg=-1):
    """Wipers parked along the lower edge of the screen. sets: (x tip, x root, x pivot)."""
    if c.lod: return
    j = c.lab.index('cb') + 2; k = [i for i, t in enumerate(c.tags) if t == ('ws' if sg < 0 else 'rg')]; E = c.P[j][k[0]:k[-1] + 1]; X = np.r_[-E[::-1, 0], E[:, 0]] if sg < 0 else np.r_[-E[:, 0], E[::-1, 0]]; Z = np.r_[E[::-1, 2], E[:, 2]] if sg < 0 else np.r_[E[:, 2], E[::-1, 2]]; o = np.argsort(X); zb = lambda x: float(np.interp(x, X[o], Z[o]))
    for a, b, p in sets: wiper(c, (a, zb(a) + up * 1.5), (b, zb(b) + up), (p, zb(p) + .004), mat, sg)


def skirt(c, q0, q1, z, out=.05, h=.02, mat=None, n=15):
    """Blade along the sill."""
    if c.lod == 2: return
    mat = mat or c.K['trim']
    for sd in (1, -1):
        R = []
        for q in np.linspace(q0, q1, n if c.lod == 0 else 6):
            p, _ = c.hit('x', q, z + h, sd)
            if p is None: continue
            u = 1 - abs(2 * (q - q0) / (q1 - q0) - 1) ** 8; o = out * (.35 + .65 * u); R.append([(p[0] + sd * x * o - sd * (1 - x) * .03, p[1], z + h * y) for x, y in ((0, -.5), (.75, -.5), (.95, -.3), (1, 0), (.95, .3), (.75, .5), (0, .9))])
        if len(R) > 2: loft(c.D, R, mat)


def blade(c, q0, q1, z, half, rise=.0, thick=.022, mat=None, drop=.03, n=17, end=.75, pw=3.):
    """Spoiler: wing section across the car, tips bent down. z is a height or a function of x."""
    if c.lod == 2: return
    mat = mat or c.K['paint']; n = n if c.lod == 0 else 9; S = [(0, 0), (.04, .55), (.14, .95), (.32, 1.), (.62, .80), (.92, .42), (1, .22), (1, -.12), (.62, -.12), (.32, -.22), (.12, -.28), (.03, -.22)]; R = []
    for x in np.linspace(-half, half, n): u = abs(x) / half; e = 1 - (1 - end) * u ** 6; zz = z(abs(x)) if callable(z) else z; L = (q1 - q0) * e; qa = q1 - L; R.append([(x, float(c.y(qa + L * a)), zz - drop * u ** pw + rise * a + thick * e * b) for a, b in S])
    loft(c.D, R, mat)


def scoop(c, q0, q1, w0, w1, h, mat=None, dark=None):
    """Bonnet scoop, open at the front."""
    if c.lod == 2: return
    mat = mat or c.K['paint']; n = 9 if c.lod == 0 else 5; m = 17 if c.lod == 0 else 9; R = []
    for t in np.linspace(0, 1, n):
        q = q0 + (q1 - q0) * t; w = (w0 + (w1 - w0) * t) / 2; H = h * (1 - .88 * t ** 1.6); r = []
        for a in np.linspace(math.pi, 0, m): x = w * math.copysign(abs(math.cos(a)) ** .55, math.cos(a)); v = math.sin(a) ** .55; r.append((x, float(c.y(q)) - .05 * v * (1 - t) * 0, float(c.ztop(x, q)) - .006 + (H + .006) * v))
        R.append(r)
    c.D.grid(np.array(R), mat, flip=False); f = np.array(R[0]); ce = f.mean(0); g = ce + (f - ce) * [.90, 1, .78]; g[:, 2] += .004; c.D.grid(np.array([f, g]), mat, flip=True); d = g + [0, .10, 0]; c.D.grid(np.array([g, d]), BLK, flip=True); c.D.poly(d, BLK)


def fuel_door(q, z, r=.075, sgn=-1): a = np.linspace(0, TAU, 21); return dict(axis='x', pts=[(q + r * np.sign(math.cos(t)) * abs(math.cos(t)) ** .6, z + r * np.sign(math.sin(t)) * abs(math.sin(t)) ** .6) for t in a], both=False, sgn=sgn, n=42)


# ------------------------------------------------------------------ cockpit
def seat_shape(b, x, y, z, w=.5, rake=17., mat=None, side=None, n=1, head=True, lod=0, tall=.60):
    """Seat with side bolsters, seams and headrests. n places side by side share one bench."""
    side = side or mat; q = Builder(); hw = w / 2; k = 0
    def sec(u, base, top, bol):                                                       # x, height above the base plate
        X = np.concatenate([[-hw], [-hw * 1.0], *[[-hw + w * (i + a) / n for a in (.10 / 1, .22, .5, .78, .90)] for i in range(n)], [hw], [hw]]); Z = np.concatenate([[base], [top + bol * .55], *[[top + bol, top + bol * .30, top, top + bol * .30, top + bol] for _ in range(n)], [top + bol * .55], [base]]); return X * u, Z
    rows = []
    for t, u, top, bol in ((-.285, .90, .045, .0), (-.280, .95, .095, .004), (-.245, .99, .130, .012), (-.12, 1., .142, .026), (.05, 1., .132, .030), (.20, 1., .120, .024), (.25, .97, .09, .0)): X, Z = sec(u, .0, top, bol); rows.append(np.c_[X, np.full(len(X), t), Z])
    P = np.array(rows); m = len(P[0]); mf = lambda i, j: side if j in (0, m - 2) else mat; q.grid(P, mat, matfn=mf, flip=False); q.poly(P[0], mat); q.poly(P[-1], mat, flip=True)
    bk = Builder(); rows = []
    for t, u, top, bol in ((.0, .96, .050, .012), (.06, 1., .075, .030), (.22, 1., .078, .040), (.40, .97, .072, .036), (tall * .90, .88, .064, .018), (tall * .985, .80, .045, .004), (tall, .74, .02, .0)): X, Z = sec(u, -.055, top, bol); rows.append(np.c_[X, -Z, np.full(len(X), t)])
    P = np.array(rows); bk.grid(P, mat, matfn=mf, flip=True); bk.poly(P[-1], side); bk.poly(P[0], side); B = np.array([[r[0], r[-1]] for r in P]); bk.grid(B, side, flip=False)
    if head:
        for i in range(n if n < 3 else 2):
            cx = 0 if n == 1 else (-hw + w * (i + .5) / n if n < 3 else (-1 if i == 0 else 1) * hw * .62); h = [[(cx + a * .125 * s, -.012 + e * .048 * s - .006 * (1 - a * a), tall + .055 + v) for a, e in ((-1, -.55), (-.86, -.95), (0, -1.05), (.86, -.95), (1, -.55), (1, .55), (.86, .95), (0, 1.0), (-.86, .95), (-1, .55))] for v, s in ((0, .82), (.018, .96), (.075, 1.), (.135, .97), (.165, .80))]; loft(bk, h, mat); [bk.tube([(cx + a, 0, tall - .02), (cx + a, 0, tall + .07)], .0055, Mat('9a9ea2', .3, .9), 6) for a in (-.05, .05) if lod == 0]
    q.merge(bk, M4(Rx(-math.radians(rake)), (0, .205, .075))); b.merge(q, M4(None, (x, y, z)))


def wheel_rim(b, o, tilt, R=.175, lod=0, mat=None, velho=False):
    """Steering wheel as the driver sees it: the top of the rim leans away, the pad looks at the seat and the column runs forward into the dashboard. Drawn with y towards the top of the rim and z towards the driver; o = centre."""
    m = mat or Mat('141416', .55); g = Mat('2a2c30', .5); q = Builder(); f0 = lod == 0; k = R / .175; gz = lambda t: sum(math.exp(-(((t - c + math.pi) % TAU - math.pi) / .22) ** 2) for c in (math.radians(37), math.radians(143))) # thicker where the hands rest
    rr, rz, ex = (.0100, .0105, 0.) if velho else (.0128, .0152, .0024); U = np.linspace(0, TAU, 15 if f0 else 7)[:-1]; q.grid(np.array([[((R + (rr + ex * gz(t)) * math.cos(u)) * math.cos(t), (R + (rr + ex * gz(t)) * math.cos(u)) * math.sin(t), (rz + ex * gz(t)) * math.sin(u)) for u in U] for t in np.linspace(0, TAU, 73 if f0 else 19)]), m, closed_v=True)
    def raio(t, w0, w1, z0, th, mt, r0=.034): # spoke: from under the pad out to the rim, as a flat oval that rises towards the driver
        u, v = np.array([math.cos(t), math.sin(t), 0]), np.array([-math.sin(t), math.cos(t), 0]); S = []
        for i in np.linspace(0, 1, 9 if f0 else 3): r = r0 * k + (R - .002 - r0 * k) * i; w = w0 + (w1 - w0) * i ** .7 + .010 * max(0, i - .8) / .2; z = z0 * (1 - i) ** 1.4 - .001; S.append([u * r + v * w * math.cos(e) + np.array([0, 0, z + th * math.sin(e)]) for e in np.linspace(0, TAU, 13 if f0 else 7)[:-1]])
        loft(q, S, mt)
    if velho: # a plain wheel of the seventies: thin rim, bare spokes, round horn button
        for t in (0, math.pi, -math.pi / 2): raio(t, .017 * k, .010, -.016, .0032, Mat('b4b8bc', .28, .9))
        q.revolve([(0, -.046), (.040 * k, -.044), (.046 * k, -.030), (.045 * k, -.016), (.036 * k, -.006), (.018 * k, -.002), (0, -.001)], m, 28 if f0 else 10, 'z'); q.revolve([(.0405 * k, -.0125), (.0385 * k, -.0070), (.0360 * k, -.0066)], Mat('d9dcdf', .16, 1.), 28 if f0 else 10, 'z'); q.revolve([(.013, -.0022), (.011, .0008), (0, .0012)], Mat('d9dcdf', .16, 1.), 14, 'z')
    else:
        for t in (-.10, math.pi + .10): raio(t, .024 * k, .013, -.024, .0062, g)
        for t in (-math.pi / 2 - .20, -math.pi / 2 + .20): raio(t, .010 * k, .009, -.026, .0055, g, .046)
        pad = np.array(fillet([(-.066 * k, .034 * k), (-.030 * k, .050 * k), (.030 * k, .050 * k), (.066 * k, .034 * k), (.056 * k, -.040 * k), (.024 * k, -.062 * k), (-.024 * k, -.062 * k), (-.056 * k, -.040 * k)], .020 * k, 5 if f0 else 2)); borr = Mat('1a1c1f', .66); nivel = lambda e, z: np.c_[pad * e, np.full(len(pad), z)]
        loft(q, [nivel(e, z) for e, z in ((.80, -.052), (.98, -.046), (1.02, -.036), (.985, -.0245), (.93, -.0185), (.78, -.0135), (.46, -.0100), (.12, -.0090))], borr)
        if f0:
            C = nivel(.955, -.0200); q.tube(np.concatenate([C, C[:2]]), .0010, Mat('08090a', .8), 4, caps=False); q.revolve([(.0150, -.0098), (.0142, -.0064), (.0120, -.0058), (0, -.0056)], Mat('d9dcdf', .16, 1.), 22, 'z'); q.revolve([(.0104, -.0056), (0, -.0053)], Mat('16181b', .3), 16, 'z')
            c = np.linspace(0, TAU, 73); q.tube(np.c_[(R - rr * .93) * np.cos(c), (R - rr * .93) * np.sin(c), np.full(73, rz * .42)], .0010, Mat('5c6066', .7), 4, caps=False) # seam of the leather
            for s_ in (1, -1): # buttons under the thumbs
                e = np.array([s_ * .097 * k, -.010 * k, -.0045]); q.box(e, (.040 * k, .034 * k, .0100), Mat('0f1012', .35), .0045, 2)
                for x, y in ((0, .0085), (0, -.0085), (.0115, 0), (-.0115, 0)): q.box(e + [x * k, y * k, .0056], (.0085, .0058, .0020), Mat('7d8288', .5), .0008, 1)
    q.revolve([(.030 * k, -.040), (.046 * k, -.048), (.050 * k, -.100), (.056 * k, -.215), (0, -.225)], g, 20 if f0 else 8, 'z') # shroud of the column
    for s_ in (1, -1):
        q.tube([(s_ * .035 * k, .012, -.078), (s_ * .095 * k, .020, -.072), (s_ * .148 * k, .032, -.062)], [.0050, .0055, .0075], m, 8 if f0 else 5)
        if f0 and not velho: q.box((s_ * .154 * k, .0335, -.061), (.026, .015, .011), m, .004, 2, rot=Rz(s_ * .2))
    b.merge(q, M4(Rz(math.pi) @ Rx(tilt), o))


def vent(b, M, r=.034, sq=False):
    q = Builder(); ch = Mat('b9bdc1', .25, .9)
    if sq: O = fillet([(-r * 1.6, -r * .8), (r * 1.6, -r * .8), (r * 1.6, r * .8), (-r * 1.6, r * .8)], .008, 2); q.tube(np.c_[np.r_[O, O[:2]], np.zeros(len(O) + 2)], .0028, ch, 5, caps=False); q.poly(np.c_[O, np.full(len(O), -.006)], BLK); [q.box((0, y, -.002), (r * 3.1, .0022, .010), Mat('2a2c30', .5), rot=Rx(.5)) for y in np.linspace(-r * .6, r * .6, 5)]
    else: q.revolve([(r * .86, -.012), (r * .9, .002), (r, .004), (r * 1.04, -.004)], ch, 18, 'z'); q.revolve([(r * .88, -.008), (0, -.008)], BLK, 14, 'z'); [q.box((0, y, -.002), (2 * math.sqrt(max(0, (r * .86) ** 2 - y * y)), .0022, .012), Mat('2a2c30', .5), rot=Rx(.5)) for y in np.linspace(-r * .6, r * .6, 4)]
    b.merge(q, M)


def dial(b, M, r, val=.3):
    """Gauge: dark face, bright ring, ticks that glow at night, needle."""
    q = Builder(); q.revolve([(r, -.006), (r * .97, .003), (r * .90, .001)], Mat('b9bdc1', .25, .9), 22, 'z'); q.revolve([(r * .92, 0), (0, 0)], Mat('08090b', .3), 18, 'z'); a0, a1 = math.radians(215), math.radians(-35)
    for i in range(9): t = a0 + (a1 - a0) * i / 8; q.box((r * .76 * math.cos(t), r * .76 * math.sin(t), .0008), (r * .16, .0022, .0006), GLOW, rot=Rz(t))
    t = a0 + (a1 - a0) * val; q.box((r * .33 * math.cos(t), r * .33 * math.sin(t), .0022), (r * .74, .0024, .001), Mat('e8502a', .4), rot=Rz(t)); q.revolve([(r * .10, 0), (r * .09, .004), (0, .0045)], Mat('17181a', .5), 10, 'z'); b.merge(q, M)


def cockpit(c, old=False):
    """Lining, dashboard, console, seats and door cards; visible through the glass and from the driver's eye."""
    b, L = Builder(), Builder(); sp = c.sp; lo = c.lod; pal = dict(dash='2b2d31', low='3b3a39', seat='4a4744', side='2a292b', lin='8f8a80', door='46433f', floor='1d1d20'); pal.update(sp.get('pal', {})); m = {k: Mat(v, .55 if k == 'dash' else .85) for k, v in pal.items()}; ch = Mat('b9bdc1', .25, .9)
    j0 = c.lab.index('cb'); P = c.P[j0:].copy(); cab = sp['cabin']; cy = float(c.y((cab['f'] + cab['r']) / 2)); inn = P.copy(); inn[..., 0] *= .955; inn[..., 1] = cy + (inn[..., 1] - cy) * .972; inn[..., 2] -= .026; lab, tags = c.lab[j0:], c.tags; glassy = lambda j, i: c.matfn(j + j0, i).kind == KIND['glass']
    st_ = 2 if lo == 0 else 1; pick = lambda a: sorted({0, len(a)} | {i for i in range(1, len(a)) if a[i] != a[i - 1]} | set(range(0, len(a), st_))); J, I_ = pick(lab), pick(tags)
    L.grid(inn[np.ix_(J, I_)], m['lin'], matfn=lambda j, i: None if glassy(J[j], I_[i]) else m['lin'])
    # around the glass the lining reaches out to the shell, which has an outside only: without this one looks through the gap between the two from the seats
    nj, ni = len(J) - 1, len(I_) - 1; vid = np.array([[glassy(J[j], I_[i]) for i in range(ni)] for j in range(nj)]); fora = inn + (P - inn) * .97
    for j, i in np.argwhere(vid):
        for dj, di, a, b_ in ((0, -1, (j, i), (j + 1, i)), (0, 1, (j, i + 1), (j + 1, i + 1)), (-1, 0, (j, i), (j, i + 1)), (1, 0, (j + 1, i), (j + 1, i + 1))):
            if 0 <= j + dj < nj and 0 <= i + di < ni and vid[j + dj, i + di] or dj < 0 and tags[I_[i]] in ('w1', 'w2'): continue # the sill belongs to the door
            q = [inn[J[a[0]], I_[a[1]]], inn[J[b_[0]], I_[b_[1]]], fora[J[b_[0]], I_[b_[1]]], fora[J[a[0]], I_[a[1]]]]
            if abs(q[0][0]) < 1e-6 and abs(q[1][0]) < 1e-6: continue
            L.poly(q, m['lin']); L.poly(q[::-1], m['lin'])
    k = [i for i, t in enumerate(tags) if t in ('pa', 'w1', 'pb', 'w2', 'pc')]; rng = list(range(k[0], k[-1] + 2)); top = inn[0][rng]; zf = sp.get('floor', .3); xw = lambda f: np.minimum(top[:, 0], c.hw - f); mk = lambda x, z: np.c_[x, top[:, 1], np.broadcast_to(z, len(top))]
    zt = top[:, 2]; rows = [mk(xw(.135), zf), mk(xw(.105), zf + .06), mk(xw(.095), zf + (zt - zf) * .48), mk(xw(.115), zf + (zt - zf) * .54), mk(xw(.115), zf + (zt - zf) * .62), mk(xw(.088), zf + (zt - zf) * .70), mk(top[:, 0] - .01, zt - .012), mk(top[:, 0], zt)]; L.grid(np.array(rows), m['door'], matfn=lambda j, i: m['low'] if j in (2, 3, 4) else m['door'])
    ce = rows[0].copy(); ce[:, 0] = 0; L.grid(np.array([ce, rows[0]]), m['floor'])
    for e in (0, -1): L.grid(np.array([[ce[e], [0, ce[e][1], zt[e]]], [rows[0][e], top[e]]]), m['low'])
    L.mirror_x(); inward(L, (zf + float(zt.mean())) / 2 + .1, top[:, 1].min() + .3, top[:, 1].max() - .3); st = sp['seats']; f = cab['f']; ro = inn[0][:k[0] + 1]; ro = ro[np.argsort(ro[:, 0])]; yc = lambda x: float(np.interp(abs(x), ro[:, 0], ro[:, 1])); zd = float(c.ztop(0, f)) - .012; wd = float(np.interp(float(c.y(f)) + .40, top[:, 1], xw(.075))) - .012
    xs = np.linspace(-wd, wd, 15); pr = catmull([(.0, -.012), (.12, .012), (.26, .022), (.36, .008), (.405, -.040), (.385, -.105), (.34, -.170), (.27, -.235), (.14, -.27)], 3); ypr = lambda x: float(c.y(f)) + (yc(x) - float(c.y(f))) * .55; lid = lambda x, y, z: min(z, float(c.ztop(abs(x) + .02, y + c.L / 2)) - .030); D = np.array([[(x, ypr(x) + u * (1 - .10 * (x / wd) ** 2), lid(x, ypr(x) + u * (1 - .10 * (x / wd) ** 2), zd + v - .012 * (x / wd) ** 4)) for u, v in pr] for x in xs]); two = [i for i, (u, v) in enumerate(pr) if v < -.07 and u > .2][0]; b.grid(D, m['dash'], matfn=lambda i, j: m['dash'] if j < two else m['low']); face = lambda x, z: np.array([x, float(np.interp(-(z), -np.array([v for u, v in pr if u > .33]), [u for u, v in pr if u > .33])) * (1 - .10 * (x / wd) ** 2) + ypr(x), zd + z - .012 * (x / wd) ** 4])
    R = np.array([[1, 0, 0], [0, 0, 1], [0, 1, 0.]]).T; R = np.c_[[1, 0, 0], [0, .15, .989], [0, .989, -.15]]; R = np.c_[[-1, 0, 0], [0, .10, .995], [0, .995, -.10]]                                # drawing plane of the dash face, seen from the seats
    sx = st['x']; wy, wz = float(c.y(st['wheel'][0])), st['wheel'][1]; c.wheel_pos = (sx, wy, wz)
    if lo:
        b.box((sx, face(sx, -.03)[1] - .06, zd + .012), (.30, .14, .085), m['dash'], .03, 1); wheel_rim(b, (sx, wy, wz), math.radians(64), .175, 1, Mat(sp.get('rimcol', '141416'), .5), old)
        for i, r in enumerate(st['rows']): w = r.get('w', .5); [seat_shape(b, x, float(c.y(r['s'])) + .02, r['z'] + .015, w, r.get('rake', 17), m['seat'], m['side'], 2 if w > .8 else 1, not old or i == 0 and w < .8, 1) for x in r.get('xs', (sx, -sx))]
        return L, b
    if sp.get('instruments'):
        sp['instruments'](b, face, sx, ch)
    else:
        # instrument hood over two gauges
        H = []; yf = face(sx, -.03)[1]
        for y, s in ((yf - .16, .82), (yf - .06, .98), (yf + .010, 1.), (yf + .016, .97)): H.append([(sx + .165 * s * math.cos(t) * (1 if abs(math.cos(t)) < .98 else 1), y, zd - .035 + .098 * s * math.sin(t) ** .8 if t not in (0, math.pi) else zd - .035) for t in np.linspace(0, math.pi, 13)])
        b.grid(np.array(H), m['dash'], flip=False); I = [[(sx + (p[0] - sx) * .94, p[1] - q, zd - .035 + (p[2] - zd + .035) * .93) for p in H[-1]] for q in (0, .06)]; b.grid(np.array(I), BLK, flip=True); b.poly(I[1], Mat('0b0c0e', .35))
        if old: dial(b, M4(R, (sx, yf - .038, zd + .004)), .050, .12)
        else: [dial(b, M4(R, (sx + a, yf - .040, zd + .002)), .037, v) for a, v in ((.068, .10), (-.068, .34))]
    c.volante = Builder(); wheel_rim(c.volante, (0, 0, 0), math.radians(64), .175, c.lod, Mat(sp.get('rimcol', '141416'), .5), old); b.tube([(sx, wy - .05, wz - .03), (sx, wy - .30, wz - .16)], .032, m['low'], 8)
    # middle of the dash
    if sp.get('instruments'): pass
    elif old:
        b.box(face(0, -.075) + [0, -.004, 0], (.19, .018, .055), ch, .008, 2, rot=Rx(.0)); b.box(face(0, -.075) + [0, .004, .004], (.15, .012, .026), Mat('0b0d10', .2), .004); [b.revolve([(.011, -.004), (.011, .014), (.008, .018), (0, .018)], ch, 12, 'y', face(a, -.075)) for a in (-.080, .080)]; [vent(b, M4(R, face(a, -.035) + [0, .004, 0]), .028) for a in (.16, -.16)]
        b.tube([face(-.34, -.10), face(-.34, -.10) + [0, .02, 0]], .006, ch, 8)
    else:
        p = face(0, -.055); b.box(p + [0, -.006, .008], (.235, .026, .125), Mat('111316', .3), .010, 2, rot=Rx(-.12)); b.box(p + [0, .0085, .008], (.212, .002, .102), Mat('0b1a24', .08), .001, rot=Rx(-.12)); [vent(b, M4(R, face(a, -.042) + [0, .004, 0]), .024, True) for a in (.165, -.165)]
        q = face(0, -.165); b.box(q + [0, -.006, 0], (.215, .030, .060), Mat('17191c', .4), .008, 2, rot=Rx(.45)); [b.revolve([(.0165, -.004), (.0165, .012), (.0145, .015), (0, .015)], ch, 14, 'y', q + [a, .006, 0]) for a in (-.070, 0, .070)]
    [vent(b, M4(R, face(a, -.045) + [0, .004, 0]), .030) for a in (wd - .055, -(wd - .055))]; b.box(face(-sx, -.150) + [0, .000, 0], (.30, .012, .085), m['dash'], .010, 2, rot=Rx(.42)); b.box(face(-sx, -.128) + [0, .010, 0], (.055, .008, .010), ch, .003)
    # console, gear lever, handbrake
    ys = float(c.y(st['rows'][0]['s'])); y0 = ypr(0) + .33; zc = zf + .02; O = [[(a * .085 * s, y, zc + (z - zc) * v) for a, v in ((-1, 0), (-1, .82), (-.86, .97), (-.5, 1), (.5, 1), (.86, .97), (1, .82), (1, 0))] for y, z, s in ((y0 - .04, zd - .16, 1.1), (y0 + .10, zf + .25, 1.04), (ys - .22, zf + .215, 1.), (ys + .02, zf + .245, 1.), (ys + .26, zf + .30, .98), (ys + .30, zf + .26, .96))]; b.grid(np.array(O), m['low']); b.poly(O[-1], m['low'], flip=True)
    if sp.get('selector'):
        sp['selector'](b, ys, zf, ch)
    else:
        g = np.array([0, min(ys - .30, y0 + .26), zf + .225]); b.revolve([(.044, -.012), (.040, .006), (.022, .05), (.010, .070)], Mat('1a1a1c', .8), 14, 'z', g); b.tube([g + [0, 0, .05], g + [0, .012, .135]], .0055, ch, 8); b.sphere(g + [0, .014, .150], (.021, .021, .024), Mat('141416', .4), 8, 12); b.tube([(.045, ys + .10, zf + .245), (.045, ys - .02, zf + .275), (.045, ys - .10, zf + .315)], [.010, .011, .013], m['side'], 8); b.tube([(.045, ys - .10, zf + .315), (.045, ys - .125, zf + .327)], .0075, ch, 8); [b.revolve([(.036, .0), (.036, .006), (.031, .006), (.030, -.03), (0, -.03)], BLK, 14, 'z', (0, ys + a, zf + .243)) for a in (-.06,)]
    for i, a in enumerate((.0, -.095) if sp.get('selector') else (.115, .0, -.095)): b.box((sx + a, ypr(sx) + .18, zf + .13), (.050 if i < 2 else .045, .010, .075 if i < 2 else .11), Mat('17181a', .7), .004, 1, rot=Rx(-.45)); b.tube([(sx + a, ypr(sx) + .17, zf + .15), (sx + a, ypr(sx) + .10, zf + .30)], .007, GUN, 5)
    # seats
    for i, r in enumerate(st['rows']):
        w = r.get('w', .5); bench = w > .8; X = r.get('xs', (sx, -sx))
        for x in X: seat_shape(b, x, float(c.y(r['s'])) + .02, r['z'] + .015, w, r.get('rake', 17), m['seat'], m['side'], 3 if w > 1.1 else 2 if bench else 1, not old or i == 0 and not bench, c.lod)
        if not bench:
            for x in X: s_ = 1 if x > 0 else -1; b.box((x, float(c.y(r['s'])), (zf + r['z']) / 2 + .01), (.40, .42, max(.03, r['z'] - zf)), m['side'], .02, 1)
            for x in X: s_ = 1 if x > 0 else -1; b.box((x - s_ * (w / 2 + .012), float(c.y(r['s'])) + .20, r['z'] + .12), (.022, .030, .085), Mat('17181a', .5), .006, 2); b.box((x - s_ * (w / 2 + .012), float(c.y(r['s'])) + .20, r['z'] + .165), (.018, .024, .008), Mat('c22a22', .4), .002)
    # door cards
    q0 = float(c.y(st['rows'][0]['s']))
    for sd in (1, -1):
        x = float(np.interp(q0 - .25, top[:, 1], xw(.10))); z = zf + (float(np.interp(q0 - .25, top[:, 1], zt)) - zf) * .60; loft(b, [[(sd * (x - a), y, z + e) for a, e in ((-.01, -.045), (.050 * s, -.034), (.058 * s, -.012), (.050 * s, .004), (-.01, .010))] for y, s in ((q0 - .52, .3), (q0 - .44, .95), (q0 - .10, 1.), (q0 + .02, .9), (q0 + .06, .3))], m['side']); b.box((sd * (x - .004), q0 - .50, z + .085), (.012, .11, .022), ch, .005, 2); b.revolve([(.075, -.004), (.075, .006), (.064, .008), (.060, .002), (0, .004)] if sd < 0 else [(.075, .004), (.075, -.006), (.064, -.008), (.060, -.002), (0, -.004)], Mat('1a1b1d', .7), 20, 'x', (sd * (x + .004), q0 - .56, zf + .13))
        if old: b.revolve([(.018, 0), (.018, -sd * .012), (0, -sd * .014)], ch, 12, 'x', (sd * x, q0 - .28, z - .10)); b.tube([(sd * (x - .010), q0 - .28, z - .10), (sd * (x - .020), q0 - .22, z - .05), (sd * (x - .045), q0 - .22, z - .05)], .005, ch, 6)
    # mirror and sun visors
    jw = next(j for j, t in enumerate(lab) if t == 'roof'); e = inn[min(jw + 1, len(inn) - 1)][0]; rf = sp['roof']; yv = float(c.y(rf['f'])) + .10; zv = float(c.roof_z(0, rf['f'] + .08)) - .035; loft(b, [[(x, yv - .005 + a * .012 * s, zv - .075 + e_ * .030 * s) for a, e_ in ((-1, -.6), (-1, .6), (-.4, 1), (.8, 1), (1, .7), (1, -.7), (.8, -1), (-.4, -1))] for x, s in ((-.115, .45), (-.105, .95), (0, 1.05), (.105, .95), (.115, .45))], Mat('17181a', .5)); b.box((0, yv + .0085, zv - .075), (.205, .002, .046), Mat('cfd5da', .05, 1.), .001); b.tube([(0, yv - .012, zv - .07), (0, yv - .06, zv - .005)], .006, Mat('17181a', .5), 6)
    for x in (sx * .95, -sx * .95): b.box((x, yv + .02, zv - .020), (.30, .13, .014), m['lin'], .006, 2, rot=Rx(.14))
    return L, b


# ------------------------------------------------------------------ wheels (axis X, outer face +X, radius 1, width 1)
def spoke(b, a, st, mat, m=8):
    """One spoke: stations (r, half width, face x, thickness, side offset) turned by the angle a."""
    st = np.array(st, float); S = ((-.80, 1.), (-1., .42), (-.90, .16), (-.62, .0), (.62, .0), (.90, .16), (1., .42), (.80, 1.)) if m == 8 else ((-.9, 1), (-.9, 0), (.9, 0), (.9, 1)); rows = [[(f - t * e, o + w * s, r) for s, e in S] for r, w, f, t, o in st]; q = Builder(); q.grid(np.array(rows), mat, closed_v=True); solid = q; b.merge(solid, M4(Rx(a)))


def tyre(b, n, lod, wall=None, block=True):
    if lod == 2: b.revolve([(.66, .46), (.93, .50), (1, .38), (1, -.38), (.93, -.50), (.66, -.46)], RUB, n, 'x'); return
    if lod == 1: b.revolve([(.67, .43), (.76, .50), (.88, .505), (.965, .42), (1, .26), (1, -.26), (.965, -.42), (.88, -.505), (.67, -.43)], RUB, n, 'x'); return
    side = [(.665, .405), (.690, .450), (.735, .482), (.760, .492), (.770, .502), (.785, .502), (.795, .497), (.840, .508), (.880, .504), (.920, .486), (.950, .452), (.972, .410)]; tread = [(.985, .36), (.993, .315), (.965, .305), (.965, .270), (.996, .262), (1., .14), (.970, .130), (.970, .090), (1., .080)]; pr = side + tread + [(r, -x) for r, x in (tread + [])[::-1]] + [(r, -x) for r, x in side[::-1]]
    a = np.arange(n) * TAU / n; R = np.array([[(x, r * math.cos(t), r * math.sin(t)) for t in a] for r, x in pr]); ns = len(side)
    for j in range(len(pr)):                                                        # shoulder blocks
        k = min(j, len(pr) - 1 - j)
        if block and ns - 2 <= k <= ns + 1: R[j, 1::2, 1:] *= .984 if k > ns - 2 else .992
    wm = Mat(wall, .7) if wall else None; b.grid(R, RUB, closed_v=True, matfn=lambda j, i: wm if wm and pr[j][1] > 0 and .69 < pr[j][0] < .84 and pr[j + 1][0] > .7 and j < ns - 4 else RUB)


def rim_barrel(b, n, mat, lod):
    b.revolve([(.700, .440), (.706, .462), (.700, .478), (.686, .482), (.672, .470), (.662, .440), (.650, .36), (.632, .20), (.622, -.10), (.630, -.38), (.690, -.45)] if lod == 0 else [(.70, .46), (.68, .48), (.65, .40), (.63, -.42)], mat, n, 'x')
    b.revolve([(.625, -.24), (0, -.24)], BLK, max(10, n // 2), 'x')
    if lod == 0: b.revolve([(.53, -.15), (.535, -.13), (.535, -.06), (.53, -.045), (.29, -.045), (.27, -.03), (.26, .06), (.24, .08), (0, .08)], DISC, 32, 'x'); [b.revolve([(.012, 0), (0, .001)], BLK, 5, 'x', (-.0445, r * math.cos(t), r * math.sin(t))) for i in range(12) for r, t in (((.34, .41, .48)[i % 3], i * TAU / 12),)]


def hub(b, f, mat, r=.17, nuts=5, nr=.115, lod=0, cap=None, dome=.02):
    if lod == 0:
        b.revolve([(r, f - .30), (r, f - .05), (r * .97, f - .015), (r * .90, f - .005), (r * .84, f - .03), (nr + .035, f - .06), (nr - .040, f - .06), (nr - .050, f - .02), (nr - .055, f + dome * .6), (nr * .40, f + dome), (0, f + dome * 1.1)], mat, 26, 'x')
        for i in range(nuts): t = TAU * (i + .5) / nuts; b.revolve([(.020, 0), (.020, .035), (.015, .050), (0, .052)], GUN, 6, 'x', (f - .06, nr * math.cos(t), nr * math.sin(t)))
        if cap: b.revolve([(nr * .52, f + dome * .95), (nr * .50, f + dome + .006), (0, f + dome + .010)], cap, 18, 'x')
    else: b.revolve([(r, f - .3), (r, f), (0, f + dome)], mat, 10, 'x')


def wheel(style, lod=0):
    """five, multi, star, mesh: alloy designs. steel, truck: pressed steel. off: six-spoke off-road. moon: chrome cap on a whitewall."""
    b = Builder(); n = [54, 20, 12][lod]; tyre(b, n, lod, 'e8e2d2' if style == 'moon' else None)
    if lod == 2: b.revolve([(.66, .40), (.45, .33), (0, .36)], Mat('8d9195' if style not in ('mesh', 'multi', 'off') else '3c3f44', .35, .8), n, 'x'); return b
    met = {'five': RIM, 'aero': Mat('232933', .22, .8), 'multi': Mat('2f3237', .32, .85), 'star': RIM, 'mesh': Mat('2b2d31', .3, .85), 'steel': Mat('9a9da0', .42, .7), 'off': Mat('34373b', .42, .7), 'moon': Mat('d9dcdf', .12, 1.), 'truck': Mat('d2d3d0', .45, .2)}[style]; rim_barrel(b, n, met, lod); S = lambda k, st, tw=0.: [spoke(b, TAU * (i + tw) / k, st, met, 8 if lod == 0 else 4) for i in range(k)]
    if style == 'five':                                                             # five split spokes
        for o in (1, -1): S(5, [(.12, .055, .315, .20, .025 * o), (.24, .040, .318, .18, .046 * o), (.42, .034, .340, .15, .074 * o), (.58, .038, .385, .13, .110 * o), (.668, .052, .440, .13, .135 * o)])
        hub(b, .335, met, .165, 5, .112, lod, Mat('15303a', .25))
    elif style == 'aero':
        # Five swept black aero vanes with machined edges, split at the outer rim.
        S(5, [(.105, .080, .32, .17, 0), (.28, .125, .35, .15, -.008),
              (.44, .21, .393, .13, .026), (.56, .241, .427, .11, .075), (.635, .18, .445, .11, .087)])
        for i in range(5):
            a = TAU * i / 5
            q = Builder()
            path = [(.364,-.039,.144), (.435,-.167,.399), (.473,-.154,.602),
                    (.471,.239,.586), (.448,.241,.434), (.359,.044,.144)]
            q.tube(path, .019, RIM, 4 if lod else 6)
            spoke(b, a, [(.125,.041,.366,.057,.037), (.421,.032,.449,.065,.24),
                         (.612,.033,.468,.055,.244)], RIM, 4 if lod else 8)
            if not lod:
                for j in range(6):
                    x = -.113 + j*.055
                    q.tube([(.442,x,.463),(.456,x+.007,.565)], .006, GUN, 4)
            b.merge(q, M4(Rx(a)))
        hub(b, .378, met, .171, 5, .11, lod, RIM)
    elif style == 'multi':                                                          # ten slim twin spokes
        S(10, [(.12, .030, .27, .16, 0), (.30, .026, .285, .15, 0), (.46, .024, .325, .13, 0), (.60, .030, .395, .12, 0), (.670, .044, .450, .12, 0)])
        if lod == 0: S(10, [(.40, .010, .300, .10, .0), (.52, .017, .350, .10, .058), (.62, .021, .405, .10, .104), (.668, .028, .448, .10, .128)], .0)
        hub(b, .295, met, .155, 5, .105, lod, Mat('c8452e', .3))
    elif style == 'star':                                                           # five broad spokes with a groove
        S(5, [(.12, .120, .300, .22, 0), (.26, .104, .330, .20, 0), (.44, .096, .360, .17, 0), (.60, .112, .410, .15, 0), (.670, .150, .450, .15, 0)])
        if lod == 0: [b.merge(q, M4(Rx(TAU * i / 5))) for i in range(5) for q in [Builder()] if q.box((.352, 0, .43), (.028, .040, .30), Mat('26282c', .4, .6), .010, 1, rot=Ry(-.16)) or True]
        hub(b, .325, met, .170, 5, .115, lod, Mat('15303a', .25))
    elif style == 'mesh':                                                           # crossed thin spokes
        for o in (1, -1): S(11, [(.13, .026, .25, .15, .0), (.30, .020, .270, .13, .062 * o), (.46, .018, .320, .12, .110 * o), (.60, .021, .400, .11, .148 * o), (.670, .030, .455, .11, .166 * o)])
        hub(b, .275, met, .150, 1, .0905, lod, Mat('d9a21a', .3, .6), .05)
    elif style == 'off':                                                            # six stout spokes, bolted ring
        S(6, [(.13, .085, .235, .22, 0), (.28, .078, .245, .20, 0), (.44, .082, .280, .17, 0), (.58, .098, .345, .15, 0), (.668, .125, .405, .15, 0)])
        if lod == 0: [b.revolve([(.014, 0), (.014, .02), (.010, .028), (0, .029)], RIM, 6, 'x', (.476, .686 * math.cos(t), .686 * math.sin(t))) for t in np.arange(18) * TAU / 18]
        hub(b, .255, met, .185, 6, .125, lod, Mat('17181a', .5))
    elif style in ('steel', 'truck'):
        T = style == 'truck'; pr = [(.648, .36), (.615, .27), (.575, .235), (.53, .240), (.47, .275), (.42, .295), (.36, .290), (.30, .262), (.24, .255), (.19, .262), (.15, .30), (.0, .305)] if not T else [(.648, .30), (.62, .20), (.58, .14), (.50, .10), (.44, .09), (.40, .10), (.38, .12), (.33, .125), (.27, .12), (.25, .15), (.24, .30), (.20, .345), (0, .36)]
        k, a0, a1 = (12, 2, 4) if not T else (10, 2, 5); m = 48 if not T else 50; g = lambda j, i: None if lod == 0 and a0 <= j < a1 and (i % (m // k)) < (m // k) - 2 - (0 if not T else 0) and (i % (m // k)) > 0 else met
        if lod == 0: b.revolve(pr, met, m, 'x', matfn=g); q = [(r, x - .035) for r, x in pr[a0 - 1:a1 + 2]]; b.revolve(q, Mat('5b5e62', .5, .6), m, 'x', matfn=g)
        else: b.revolve(pr, met, n, 'x')
        if lod == 0:
            for i in range(5 if not T else 10): t = TAU * (i + .5) / (5 if not T else 10); r = .225 if not T else .325; b.revolve([(.022, -.01), (.022, .035), (.016, .05), (0, .052)] if not T else [(.019, -.01), (.019, .05), (.013, .07), (0, .072)], GUN if not T else Mat('8b8e90', .4, .8), 6, 'x', (.262 if not T else .125, r * math.cos(t), r * math.sin(t)))
            if not T: b.revolve([(.135, .295), (.13, .325), (.10, .345), (0, .35)], Mat('26282b', .5), 20, 'x')
    else:
        b.revolve([(.665, .435), (.640, .455), (.60, .452), (.56, .43), (.50, .438), (.40, .470), (.28, .492), (.20, .497), (.185, .52), (.17, .528), (0, .540)], met, n, 'x'); b.revolve([(.115, .5335), (.11, .541), (0, .544)], Mat('c8452e', .3), 18, 'x') if lod == 0 else None
        if lod == 0: b.revolve([(.655, .438), (.61, .4545), (.605, .455), (.575, .4405)], Mat('ffffff', .34, 0., 'paint'), n, 'x')
    if lod == 0 and style not in ('moon',): b.tube([(.40, 0, .648), (.47, 0, .632)], [.010, .008], RUB, 6)
    return b


def bake_wheel(style, lod):
    ob = wheel(style, lod).to_obj('wheel', weld=1e-5, orient=lod < 2)
    if lod == 0: ob = soften(ob, .10, .0015, .006, 50., .03)
    return bake(ob, angle=[44, 40, 40][lod], rays=[24, 10, 6][lod], dist=.6, power=.8, fan=True)
