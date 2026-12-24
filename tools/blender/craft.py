"""Shared tools for everything that is not a car. The models are in bike.py, heavy.py, boats.py and wings.py."""
from carlib import *
import carkit as kit
from carkit import M4, Rx, Ry, Rz, fillet, even, Pocket, CLEAR, HOUSE, RUB, GUN, BLK, GLOW, DISC, TAU
from props import text, loft, slab, chaikin

WHITE = Mat('f2efe6', .38)
STEEL = Mat('8b9096', .35, .9)
ALU = Mat('aab0b5', .36, .92)
WOOD = Mat('9a6a3f', .65)
CREAM = Mat('e9e2d0', .6)
ORANGE = Mat('e8702a', .4)
INK = Mat('17181b', .45)
LRED = Mat('d02020', .2, 0, 'tail')          # port light
LGREEN = Mat('20c050', .2, 0, 'lamp')        # starboard light


class Craft(Car):
    """The tools of a car (surface hits, panels, lamp units, lettering) for a body given as a closed skin.
    `B` is the skin, `D` the details, `cuts` solids taken out of the skin, `parts` moving nodes, `x` data for the game."""

    def __init__(s, lod, L=1., W=1., **sp):
        s.sp = dict(dict(L=L, W=W, no_interior=True, crease_angle=40), **sp); s.lod, s.K, s.L, s.hw = lod, KIT, L, W / 2
        s.B, s.D, s.cuts, s.parts, s.x = Builder(), Builder(), [], {}, dict(L=L, W=W)

    def y(s, q): return np.asarray(q, float)

    def pick(s, *a): return a[min(s.lod, len(a) - 1)]

    def skin(s, *bs):
        """Surface that hit(), patch() and lettering() stick to: the outer skin, or any other piece."""
        V, F, o = [], [], 0
        for b in bs or (s.B,): v = b.verts(); V.append(v); F += [[i + o for i in f] for f in b.F]; o += len(v)
        s.bvh = BVHTree.FromPolygons(np.concatenate(V).tolist(), F); return s

    def solid(s):
        ob = s.uncut(); g = Builder()
        if s.sp.get('axles'): boolean(ob, s.wells().to_obj('wl', weld=0))
        for q in s.cuts: boolean(ob, q.to_obj('xc', weld=0), self_cut=True)
        for pk in s.sp.get('windows', {}).values(): pk.cut(s, g)                       # openings that show at every distance
        if s.lod == 0:
            for pk in s.sp.get('pockets', {}).values(): pk.cut(s, g)
        if g.n: boolean(ob, g.to_obj('pk', weld=0), self_cut=True)
        if s.lod == 0 and s.sp.get('gaps'):
            g = Builder(); [s.gapwall(g, q) for q in s.sp['gaps']]
            if g.n: boolean(ob, g.to_obj('gap', weld=0), self_cut=True)
        s.ob = ob; return ob

    def details(s): return s.D


def sect(y, zc, hw, ht, hb, n=2.4, m=40, nb=None, cx=0.):
    a = np.arange(m) * TAU / m; c, s = np.cos(a), np.sin(a); e = np.where(s >= 0, n, nb or n)
    return np.c_[hw * np.sign(c) * np.abs(c) ** (2 / e) + cx, np.full(m, y), zc + np.where(s >= 0, ht, hb) * np.sign(s) * np.abs(s) ** (2 / e)]


def fus(b, st, mat, m=40, matfn=None, dens=.12, caps=(True, True), warp=None, cx=0.):
    """Loft of superellipse stations (y, zc, hw, ht, hb, n) with smooth interpolation. matfn(y, angle in degrees); warp(points) bends the result."""
    st = np.asarray(st, float); ys = [st[0, 0]]
    for a, c in zip(st[:-1, 0], st[1:, 0]): k = max(1, int(math.ceil((c - a) / dens))); ys += [a + (c - a) * i / k for i in range(1, k + 1)]
    ys = np.array(ys); cols = [pchip(st[:, [0, k]], ys) for k in range(1, 6)]; P = np.array([sect(y, *[c[i] for c in cols], m=m, cx=cx) for i, y in enumerate(ys)]); P = warp(P) if warp else P
    b.grid(P, mat, closed_v=True, matfn=(lambda i, j: matfn((ys[i] + ys[i + 1]) / 2, (j + .5) * 360 / m)) if matfn else None)
    if caps[0]: b.poly(P[0], mat if not matfn else matfn(ys[0], 270))
    if caps[1]: b.poly(P[-1], mat if not matfn else matfn(ys[-1], 270), flip=True)
    return P


def naca(m=12, p=.4, c=.04, t=.12, x0=0., x1=1.):
    """Airfoil outline between chord fractions x0..x1; returns (chord, height), counter-clockwise from the rear top."""
    u = (1 - np.cos(np.linspace(0, math.pi, m))) / 2; x = x0 + (x1 - x0) * u
    yt = 5 * t * (.2969 * np.sqrt(x) - .126 * x - .3516 * x ** 2 + .2843 * x ** 3 - .1036 * x ** 4); yc = np.where(x < p, c / p ** 2 * (2 * p * x - x * x), c / (1 - p) ** 2 * (1 - 2 * p + 2 * p * x - x * x))
    up = np.c_[x, yc + yt]; lo = np.c_[x, yc - yt]
    return np.r_[up[::-1], lo[1 if x0 == 0 else 0:]]


def wing(b, secs, mat, x0=0., x1=1., t=.12, c=.03, m=12, vert=False, origin=(0, 0, 0), matfn=None, sub=1):
    """secs: (span, leading edge y, z, chord, twist deg). vert swaps span to z. sub > 1 rounds the plan between the sections."""
    secs = np.asarray(secs, float); of = np.repeat(np.arange(len(secs) - 1), sub)
    if sub > 1: secs = catmull(secs, sub)
    prof = naca(m, .4, c, t, x0, x1); R = []
    for sp, y, z, ch, tw in secs:
        a = math.radians(tw); px = (prof[:, 0] - .25) * ch; pz = prof[:, 1] * ch; yy = y + .25 * ch + px * math.cos(a) + pz * math.sin(a); zz = pz * math.cos(a) - px * math.sin(a)
        R.append(np.c_[zz + z, yy, np.full(len(px), sp)] if vert else np.c_[np.full(len(px), sp), yy, z + zz])
    R = np.array(R) - np.asarray(origin); q = Builder(); mf = matfn and (lambda i: matfn(int(of[i])))
    q.grid(R, mat, closed_v=True, matfn=(lambda i, j: mf(i)) if matfn else None); q.poly(R[0], mat if not matfn else mf(0)); q.poly(R[-1], mat if not matfn else mf(len(of) - 1), flip=True)
    if volume(q) < 0: q.F = [f[::-1] for f in q.F]
    b.merge(q); return R


def pipe(b, pts, r, m, n=10, k=5, **kw):
    """Tube through the points in a smooth curve; r may be one radius per point."""
    P = catmull(np.asarray(pts, float), k) if k > 1 and len(pts) > 2 else np.asarray(pts, float)
    if np.ndim(r): r = np.interp(np.linspace(0, len(pts) - 1, len(P)), np.arange(len(pts)), r)
    b.tube(P, r, m, n, **kw)


def aim(d, up=(0, 0, 1)):
    """Rotation that turns the y axis along d."""
    y = np.asarray(d, float); y = y / np.linalg.norm(y); x = np.cross(y, up if abs(np.dot(y, np.asarray(up, float) / np.linalg.norm(up))) < .999 else (0, 1, 0)); x /= np.linalg.norm(x); return np.c_[x, y, np.cross(x, y)]


def rr(w, h, r, k=4, cx=0., cy=0.):
    """Rounded rectangle, counter-clockwise."""
    return fillet([(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2), (cx + w / 2, cy + h / 2), (cx - w / 2, cy + h / 2)], r, k)


def stack(b, lev, m, k=6, c0=True, c1=True, mf=None):
    """Upright body from horizontal rounded rectangles: lev = (z, half width, y front, y rear, corner radius front, rear)."""
    R = [np.c_[fillet([(-w, y0), (w, y0), (w, y1), (-w, y1)], [rf, rf, rb, rb], k), np.full(4 * (k + 1), z)] for z, w, y0, y1, rf, rb in lev]; loft(b, R, m, c0, c1, mf); return np.array(R)


def cushion(b, w, d, h, m, M=None, r=.03, k=3, puff=.012):
    """Upholstered pad: soft edges and a crowned top."""
    L = [(0, .94), (h * .12, .99), (h * .5, 1.), (h * .82, .985), (h * .95, .93), (h, .80), (h + puff * .7, .45)]; q = Builder(); R = [np.c_[rr(w - 2 * (1 - s) * r * 3, d - 2 * (1 - s) * r * 3, r, k), np.full(4 * (k + 1), z)] for z, s in L]; loft(q, R, m); b.merge(q, M)


def coil(b, a, e, r, w, turns, m, n=11, k=5):
    """Helical spring between two points."""
    a, e = np.asarray(a, float), np.asarray(e, float); T = aim(e - a); t = np.linspace(0, 1, int(turns * n) + 1); g = t * turns * TAU; b.tube(a + np.c_[r * np.cos(g), t * np.linalg.norm(e - a), r * np.sin(g)] @ T.T, w, m, k, caps=False)


def lens(b, p, d, r, kind, ring=None, n=20, dome=.35, deep=.03, ribs=0):
    """Round lamp facing d: bezel and domed glass."""
    q = Builder(); ring = ring or CHROME; q.revolve([(r * .90, -deep), (r * 1.14, -deep * .8), (r * 1.16, -.004), (r * 1.13, .006), (r * 1.05, .010), (r * .99, .004)], ring, n, 'z'); q.revolve([(r * u, .003 + r * dome * (1 - u * u)) for u in np.linspace(1, 0, 6 if n > 12 else 3)], kind, n, 'z')
    for a in np.linspace(-.7, .7, ribs) if ribs else (): h = math.sqrt(.92 - a * a); q.tube([(r * a, r * v, .0045 + r * dome * (1 - a * a - v * v)) for v in np.linspace(-h, h, 5)], .0018, kind, 4)
    y = np.asarray(d, float); y = y / np.linalg.norm(y); x = np.cross((0, 0, 1.), y) if abs(y[2]) < .95 else np.array([1., 0, 0]); x /= np.linalg.norm(x); b.merge(q, M4(np.c_[x, np.cross(y, x), y], p))


def tagplate(b, M, code, w=.19, h=.14, lod=0):
    """Number plate in its frame, drawing plane towards the viewer."""
    r = lambda W, H, q: fillet([(-W / 2, -H / 2), (W / 2, -H / 2), (W / 2, H / 2), (-W / 2, H / 2)], q, 3 if lod == 0 else 1); g = lambda R, z: np.c_[R, np.full(len(R), z)]; q = Builder(); O, I = r(w + .016, h + .016, .010), r(w, h, .007)
    q.grid(np.array([g(O * .9, -.008), g(O, -.006), g(O, .002), g(I * 1.01, .004), g(I, .0015)]), TRIM, closed_v=True); q.poly(g(O * .9, -.008), TRIM, flip=True); q.poly(g(I, .0015), PLATE); q.poly(g(fillet([(-w / 2 + .003, h * .30), (w / 2 - .003, h * .30), (w / 2 - .003, h / 2 - .003), (-w / 2 + .003, h / 2 - .003)], .004, 2), .002), PLATEB)
    if lod == 0:
        if w / h < 2: [text(q, s, h * .29, INK, M4(None, (0, y, .0026)), res=1, w=w * .84) for s, y in ((code[:3], h * .115), (code[3:], -h * .27))]
        else: text(q, code, h * .47, INK, M4(None, (0, -h * .115, .0026)), res=1, w=w * .86)
        text(q, 'SÃO TELMO', h * .085, Mat('f4f4f2', .5), M4(None, (0, h * .395, .0026)), res=1)
    elif lod == 1: q.box((0, -h * .1, .002), (w * .74, h * .44, .0008), Mat('5b5d60', .5))
    b.merge(q, M)


def facing(p, n, up=(0, 0, 1)):
    """Drawing plane at p whose outside is n: columns right, up, normal."""
    n = np.asarray(n, float); n = n / np.linalg.norm(n); r = np.cross(up, n); r /= np.linalg.norm(r); return M4(np.c_[r, np.cross(n, r), n], p)


def blister(b, o, h, m, M=None, base=-.01, soft=.25, puff=.35, k=4, edge=None):
    """Panel from a drawn outline (local x, y): upright rim, rounded shoulder, gently domed middle."""
    o = np.asarray(o, float); ce = o.mean(0); q = Builder(); a = np.linspace(0, math.pi / 2, k + 1); R = [np.c_[o, np.full(len(o), base)]]
    for t in a: R.append(np.c_[ce + (o - ce) * (1 - soft * (1 - math.cos(t))), np.full(len(o), h * (1 - puff) * math.sin(t))])
    for t in (.62, .28): R.append(np.c_[ce + (o - ce) * (1 - soft) * t, np.full(len(o), h * (1 - puff * t * t))])
    loft(q, R, m, True, True, (lambda i, j: edge if i < 1 else m) if edge else None); b.merge(q, M)


def nut(b, p, d, r, h, m, n=6):
    """Bolt head on a surface facing d."""
    q = Builder(); q.revolve([(r * 1.35, 0), (r * 1.35, h * .22), (r, h * .26), (r, h * .85), (r * .8, h), (0, h)], m, n, 'z'); b.merge(q, facing(p, d, (0, 0, 1) if abs(np.asarray(d, float)[2]) < .9 * np.linalg.norm(d) else (0, 1, 0)))


def frames(c, b, pks, m, d=.034, grow=1.05):
    """Trim that closes the gap between a window pane and the cabin lining."""
    def at(axis, sg, a, z, dd):
        h, n_ = c.hit(axis, a, z, sg); return None if h is None else np.asarray(h) - np.asarray(n_) * dd
    for p in pks:
        for sd, R in p.sides():
            sg = sd if p.axis == 'x' else p.sg; R = np.asarray(R, float); ce = R.mean(0); L = []
            for k, dd in ((1., .009), (1.004, d * .8), (grow, d * 1.25), (grow + .02, d * .7)):
                r = []
                for q in ce + (R - ce) * k:
                    h = None; t = 1.
                    while h is None and t > .9: h = at(p.axis, sg, *(ce + (q - ce) * t), dd); t -= .01
                    r.append(h if h is not None else r[-1] if r else None)
                if any(v is None for v in r): break
                L.append(r)
            if len(L) < 3: continue
            q = Builder(); q.grid(np.array(L), m, closed_v=True); V = q.verts(); mid = np.array(L[0]).mean(0); n_ = np.array(L[0]).mean(0) - np.array(L[2]).mean(0); inn = mid - n_ / (np.linalg.norm(n_) + 1e-9) * .6; F = []
            for f in q.F: w = np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]); F.append(f if w @ (inn - V[f[0]]) >= 0 else f[::-1])
            q.F = F; b.merge(q)


def oval(n, p=2.): a = np.arange(n) * TAU / n; c, s = np.cos(a), np.sin(a); return np.c_[np.sign(c) * abs(c) ** (2 / p), np.sign(s) * abs(s) ** (2 / p)]


def beam(b, st, m, n=10, p=3., up=(0, 0, 1)):
    """Bar with a rounded rectangular section: st = (point, half width, half height)."""
    P = np.array([q[0] for q in st], float); T = np.gradient(P, axis=0); R = []; O = oval(n, p)
    for (q, w, h), t in zip(st, T): F = aim(t, up); R.append(np.asarray(q, float) + O[:, :1] * w * F[:, 0] + O[:, 1:] * h * F[:, 2])
    loft(b, R, m)


def guard(b, yc, zc, r, t0, t1, half, mat, n=26, m=9, drop=.03, th=.004, tip=.35, inner=None, cx=0.):
    """Mudguard over a wheel: angles in degrees from the rear over the top to the front; rounded ends, rolled edges."""
    U = np.linspace(-1, 1, n); X = np.linspace(-1, 1, m); f = lambda d: np.array([[(cx + x * half * (1 - tip * abs(u) ** 5), yc + (r + d - drop * abs(x) ** 2.6 - .4 * drop * abs(u) ** 6 * abs(x) ** 2) * math.cos(t), zc + (r + d - drop * abs(x) ** 2.6 - .4 * drop * abs(u) ** 6 * abs(x) ** 2) * math.sin(t)) for x in X] for u in U for t in (math.radians((t0 + t1) / 2 + (t1 - t0) / 2 * u),)])
    A, B = f(th), f(0); q = Builder(); q.grid(A, mat); q.grid(B, inner or mat, flip=True); q.grid(np.array([A[0], B[0]]), mat); q.grid(np.array([A[-1], B[-1]]), mat, flip=True); q.grid(np.array([A[:, 0], B[:, 0]]), mat, flip=True); q.grid(np.array([A[:, -1], B[:, -1]]), mat)
    if volume(q) < 0: q.F = [g[::-1] for g in q.F]
    b.merge(q)


MODELS = dict(ferrao='bike', magrela='bike', duna='heavy', circular='heavy', estradeiro='heavy', apressado='entrega', arraia='boats', traineira='boats', espuma='boats', andorinha='wings', carcara='wings', beijaflor='wings', tuiuiu='wings')


def volante(c, D, o, tilt, R, lod, m):
    """Steering wheel: in the detailed model a part that turns with the driver's hands, in the others part of the body."""
    if lod: kit.wheel_rim(D, o, tilt, R, 1, m); return
    q = Builder(); kit.wheel_rim(q, o, tilt, R, 0, m); c.parts['volante'] = (q, np.asarray(o, float), None)
def model(nm):
    """Builder function of a vehicle, loaded from its own file."""
    import importlib; return getattr(importlib.import_module(MODELS[nm]), nm)
