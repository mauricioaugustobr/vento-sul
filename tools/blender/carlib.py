"""Parametric car bodies for Vento Sul (original designs, no real-world models)."""
import math
import numpy as np
from vslib import *

BLACK = Mat('17181a', .62)
TRIM = Mat('0d0e10', .45)
GAP = Mat('050506', .9)
CHROME = Mat('d9dcdf', .16, 1.)
DARKMET = Mat('3a3d42', .32, .9)
GLASS = Mat('10161a', .05, 0., 'glass')
INNER = Mat('1d1c1e', .85)
SEAT = Mat('2b2725', .8)
PAINT = Mat('ffffff', .34, 0., 'paint')
PAINT2 = Mat('ffffff', .34, 0., 'paint2')
HEAD = Mat('f4f7ff', .08, 0., 'head')
TAIL = Mat('b30d12', .14, 0., 'tail')
BRAKE = Mat('8d0a0e', .14, 0., 'brake')
REV = Mat('e8e8e8', .15, 0., 'rev')
INDL = Mat('ff9a1f', .2, 0., 'indL')
INDR = Mat('ff9a1f', .2, 0., 'indR')
PLATE = Mat('e9ebe6', .5)
PLATEB = Mat('27408f', .5)
RUBBER = Mat('131315', .9)
UNDER = Mat('0b0b0c', .95)
LINER = Mat('101012', .9)
KIT = dict(paint=PAINT, trim=TRIM, chrome=CHROME, plate=PLATE, plateb=PLATEB, ind=(INDL, INDR), cup=Mat('16171a', .7), head=HEAD, tail=TAIL, brake=BRAKE, rev=REV, dark=DARKMET, black=BLACK)


class Outline:
    """Half plan-view outline: front centre -> side -> rear centre. p in [0, 3]."""

    def __init__(s, w, f, r, df, dr, nf=3., nr=3., barrel=.03, waist=0.):
        s.w, s.f, s.r, s.df, s.dr = w, f, r, df, dr
        s.barrel, s.waist = barrel, waist
        s.a = s._cap(s.side(f + df), df, nf)
        s.b = s._cap(s.side(r - dr), dr, nr)

    @staticmethod
    def _cap(w, d, n, m=160):
        th = np.linspace(0, math.pi / 2, m)
        return np.c_[w * np.sin(th) ** (2 / n), d * (1 - np.cos(th) ** (2 / n))]

    def side(s, y):
        m, h = (s.f + s.r) / 2, (s.r - s.f) / 2
        u = (np.asarray(y, float) - m) / h
        return s.w * (1 - s.barrel * u * u - s.waist * np.exp(-(u / .35) ** 2))

    def at(s, p):
        p = np.asarray(p, float)
        out = np.zeros((len(p), 2))
        k = p <= 1
        if k.any():
            q = resample(s.a, p[k]); out[k] = np.c_[q[:, 0], s.f + q[:, 1]]
        k = (p > 1) & (p < 2)
        if k.any():
            y = s.f + s.df + (p[k] - 1) * (s.r - s.dr - s.f - s.df); out[k] = np.c_[s.side(y), y]
        k = p >= 2
        if k.any():
            q = resample(s.b, 3 - p[k]); out[k] = np.c_[q[:, 0], s.r - q[:, 1]]
        return out


def bez(A, B, C, n):
    t = np.linspace(0, 1, n)[:, None, None]
    return (1 - t) ** 2 * A + 2 * t * (1 - t) * B + t * t * C


class Car:
    """Builds shell, details, interior and wheels from a spec dict."""

    def __init__(s, spec, lod=0):
        s.sp, s.lod, s.K = spec, lod, KIT
        s.L, s.hw = spec['L'], spec['W'] / 2
        s.B = Builder()
        s.shell()

    # y (Blender) from distance to the nose
    def y(s, q):
        return np.asarray(q, float) - s.L / 2

    def ztop(s, x, q):
        t = s.sp['top']
        z = pchip(t['z'], q) + pchip(t['crown'], q) * (1 - np.clip(np.abs(x) / s.edge.w, 0, 1) ** t.get('cp', 2.2))
        for (qc, amp, wid, xi) in t.get('haunch', []):   # fenders rising over the wheels
            z = z + amp * np.exp(-((q - qc) / wid) ** 2) * smooth(xi - .16, xi + .10, np.abs(x))
        for (amp, x0, x1, q0, q1, wid) in t.get('creases', []):
            xc = np.interp(q, [q0, q1], [x0, x1])
            win = smooth(q0 - .02, q0 + .25, q) * (1 - smooth(q1 - .25, q1 + .02, q))
            z = z + amp * win * (1 - smooth(xc - wid, xc + wid, np.abs(x)))
        return z

    def shell(s):
        sp, lod = s.sp, s.lod
        k = [1.15, .56, .34][lod]
        n = lambda a: max(1, int(round(a * k)))
        cab, roof = sp['cabin'], sp['roof']
        qa0, qa1, qb0, qb1, qc0, qc1 = sp['pillars']
        d = .012
        # index segments: (cabin q from, to), (body p from, to), samples, tag
        bp = sp.get('body_p', (.62, .84, 1.36, 1.44, 2.1, 2.38))
        seg = [((0, qa0 - d), (0, bp[0] - .01), n(14), 'ws'), ((qa0 - d, qa0), (bp[0] - .01, bp[0]), 1, 'tr'),
               ((qa0, qa1), (bp[0], bp[1]), n(7), 'pa'), ((qa1, qa1 + d), (bp[1], bp[1] + .01), 1, 'tr'),
               ((qa1 + d, qb0 - d), (bp[1] + .01, bp[2] - .01), n(12), 'w1'), ((qb0 - d, qb0), (bp[2] - .01, bp[2]), 1, 'tr'),
               ((qb0, qb1), (bp[2], bp[3]), n(2), 'pb'), ((qb1, qb1 + d), (bp[3], bp[3] + .01), 1, 'tr'),
               ((qb1 + d, qc0 - d), (bp[3] + .01, bp[4] - .01), n(12), 'w2'), ((qc0 - d, qc0), (bp[4] - .01, bp[4]), 1, 'tr'),
               ((qc0, qc1), (bp[4], bp[5]), n(9), 'pc'), ((qc1, qc1 + d), (bp[5], bp[5] + .01), 1, 'tr'),
               ((qc1 + d, 3), (bp[5] + .01, 3), n(12), 'rg')]
        qs, ps, tags = [0.], [0.], []
        for (a, b), (c, e), m, tg in seg:
            for i in range(1, m + 1):
                qs.append(a + (b - a) * i / m); ps.append(c + (e - c) * i / m); tags.append(tg)
        qs, ps = np.array(qs), np.array(ps)
        s.tags = tags
        N = len(qs)
        # --- lower body rings
        lev = sp['levels']
        outs = [Outline(l['w'], l['f'], s.L - l['r'], l.get('df', .55), l.get('dr', .5), l.get('nf', 3.), l.get('nr', 3.),
                        l.get('barrel', sp.get('barrel', .03)), l.get('waist', 0)) for l in lev]
        s.edge = outs[-1]
        top = sp['top']
        rings = []
        for l, o in zip(lev, outs):
            xy = o.at(ps)
            z = pchip(l['z'], xy[:, 1])
            z = z + l.get('cz', 0) * pchip(top['crown'], xy[:, 1]) * (1 - (xy[:, 0] / s.edge.w).clip(0, 1) ** 2)
            rings.append(np.c_[xy, z])
        rings[-1][:, 2] = s.ztop(rings[-1][:, 0], rings[-1][:, 1])
        # flares and haunches push the sides out around the wheels
        for R, l in zip(rings, lev):
            for ax, rad, amp, wid in sp.get('flares', []):
                dist = np.hypot(R[:, 1] - ax, R[:, 2] - sp['wr'])
                side = smooth(s.hw * .72, s.hw * .9, R[:, 0])
                R[:, 0] += amp * np.exp(-(np.maximum(dist - rad, 0) / wid) ** 2) * side * l.get('fl', 1)
        rows, lab = [rings[0]], []
        sub = [4, 2, 1][lod]
        # spline through levels, broken at sharp ones
        groups, cur = [], [0]
        for i in range(1, len(lev)):
            cur.append(i)
            if lev[i].get('sharp') or i == len(lev) - 1:
                groups.append(cur); cur = [i]
        for g in groups:
            C = catmull(np.array([rings[i] for i in g]).reshape(len(g), -1), sub)
            C = C.reshape(-1, N, 3)
            for j in range(1, len(C)):
                li = g[0] + (j - 1) // sub
                rows.append(C[j]); lab.append(lev[li + 1].get('mat', 'paint'))
        # --- cabin outline
        cb = Outline(cab['w'], cab['f'], cab['r'], cab['df'], cab['dr'], cab.get('nf', 2.6), cab.get('nr', 2.6), cab.get('barrel', .05))
        rf = Outline(roof['w'], roof['f'], roof['r'], roof['df'], roof['dr'], roof.get('nf', 2.8), roof.get('nr', 2.8), roof.get('barrel', .06))
        cxy, rxy = cb.at(qs), rf.at(qs)
        base = np.c_[cxy, s.ztop(cxy[:, 0], cxy[:, 1])]
        zr = lambda x, q: pchip(roof['z'], q) + roof.get('crown', .035) * (1 - (np.abs(x) / roof['w']).clip(0, 1) ** 2.2)
        redge = np.c_[rxy, zr(rxy[:, 0], rxy[:, 1])]
        s.roof_z = zr
        # top edge rounding, then hood / ledge / deck
        E = rows[-1]
        lerp = lambda a, b, t: a + (b - a) * t
        rin = top.get('round', .05)
        span = np.linalg.norm(base[:, :2] - E[:, :2], axis=1)
        t0 = np.clip(rin / np.maximum(span, 1e-3), 0, .45)[:, None]
        In = lerp(E[:, :2], base[:, :2], t0); In = np.c_[In, s.ztop(In[:, 0], In[:, 1])]
        Below = lerp(E, rows[-2], np.clip(rin / np.maximum(np.linalg.norm(rows[-2] - E, axis=1), 1e-3), 0, .8)[:, None])
        rr = bez(Below[None], E[None], In[None], [5, 3, 2][lod])
        rows[-1] = rr[0]
        for q in rr[1:]:
            rows.append(q); lab.append('paint')
        nh = n(12)
        for j in range(1, nh + 1):
            t = j / nh
            xy = lerp(In[:, :2], base[:, :2], t)
            rows.append(np.c_[xy, s.ztop(xy[:, 0], xy[:, 1])]); lab.append('paint')
        if sp.get('open_top'):
            ce = rows[-1].copy(); xy = ce[:, :2] * [0, 1] + [0, 0]
            for k in np.linspace(0, 1, 6)[1:]:
                q = rows[-1].copy(); a = cab['w'] * .8
                yy = lerp(base[:, 1], np.clip(base[:, 1], cab['f'] + a, cab['r'] - a), k); x = base[:, 0] * (1 - k)
                rows.append(np.c_[x, yy, s.ztop(x, yy)]); lab.append('paint')
            s.rows, s.lab = np.array(rows), lab
            P = s.rows.copy(); P[..., 1] = s.y(P[..., 1]); s.P = P
            mats = {'paint': PAINT, 'black': BLACK, 'trim': TRIM, 'paint2': PAINT2, 'chrome': CHROME}
            s.matfn = lambda j, i: mats[lab[j]]
            s.B.grid(P, PAINT, flip=True, matfn=s.matfn)
            f = P[0]; s.B.grid(np.array([np.c_[np.zeros(N), f[:, 1], f[:, 2]], f]), UNDER, flip=True)
            s.B.mirror_x()
            return
        # --- cabin sides
        tum = cab.get('tumble', .25)
        G = lambda v: v * (1 - tum + tum * v)
        cut = lambda v: np.c_[lerp(base[:, :2], redge[:, :2], G(v)), lerp(base[:, 2], redge[:, 2], v)]
        vb, vt = cab.get('vb', .05), cab.get('vt', .93)
        dv = .02
        vv = [(vb, 'cb'), (vb + dv, 'tr')] + [(vb + dv + (vt - dv - vb - dv) * (i + 1) / n(8), 'win') for i in range(n(8))] + [(vt, 'tr')]
        for v, tg in vv:
            rows.append(cut(v)); lab.append(tg)
        # rounding into the roof
        a = roof.get('a', roof['w'] * .8)

        def inner(kx):
            q = lerp(np.clip(redge[:, 1], roof['f'] + a, roof['r'] - a), redge[:, 1], kx)
            x = redge[:, 0] * kx
            return np.c_[x, q, zr(x, q)]
        rr = bez(cut(vt)[None], redge[None], inner(.86)[None], [6, 3, 2][lod])
        for q in rr[1:]:
            rows.append(q); lab.append('roof')
        nr = n(8)
        start_glass = len(lab)
        for j in range(1, nr + 1):
            rows.append(inner(.86 * (1 - j / nr))); lab.append('roof')
        s.rows, s.lab = np.array(rows), lab
        P = s.rows.copy(); P[..., 1] = s.y(P[..., 1])
        s.P = P
        pillar = {'paint': PAINT, 'black': TRIM, 'paint2': PAINT2}
        pc = sp.get('pillar_mat', {})
        mats = {'paint': PAINT, 'black': BLACK, 'trim': TRIM, 'paint2': PAINT2, 'chrome': CHROME}
        two = sp.get('two_tone')

        def matfn(j, i):
            l, t = lab[j], tags[i]
            if l == 'win':
                if t in ('ws', 'w1', 'w2', 'rg'):
                    return pillar[pc.get(t)] if t in pc else GLASS
                if t == 'tr': return TRIM
                return pillar[pc.get(t, 'black' if t == 'pb' else 'paint')]
            if l == 'tr': return TRIM if t[0] != 'p' and t not in pc else pillar[pc.get(t, 'black' if t == 'pb' else 'paint')]
            if l == 'roof':
                if sp.get('panorama'):
                    if j >= start_glass: return GLASS
                    if t in ('ws', 'rg') or j == start_glass - 1: return TRIM
                return mats[sp.get('roof_mat', 'paint')]
            if l == 'cb': return PAINT
            if l == 'paint' and two and two[0] <= s.rows[j][i][1] <= two[1] and s.rows[j][i][0] > s.hw * .8 and s.rows[j][i][2] < two[2]:
                return PAINT2
            return mats[l]
        s.matfn = matfn
        s.B.grid(P, PAINT, flip=True, matfn=matfn)
        # floor
        f = P[0]
        o = s.B
        half = np.c_[np.zeros(N), f[:, 1], f[:, 2]]
        o.grid(np.array([half, f]), UNDER, flip=True)
        s.B.mirror_x()

    # ---------------------------------------------------------- solid work
    def uncut(s):
        """The closed outer skin as an object; remembers its smooth normals for the panels that are cut from it."""
        ob = s.B.to_obj('body', weld=2e-4); me = ob.data
        me.set_sharp_from_angle(angle=math.radians(s.sp.get('crease_angle', 40)))
        fn = [tuple(p.vertices) for p in me.polygons]
        ln = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', ln)
        starts = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_start', starts)
        v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v)
        s.src = (BVHTree.FromPolygons(v.reshape(-1, 3).tolist(), fn), fn, ln.reshape(-1, 3), starts, v.reshape(-1, 3))
        s.bvh = s.src[0]
        return ob

    def wells(s):
        """Cutters for the wheel wells."""
        cut = Builder()
        sp = s.sp
        nseg = [56, 28, 14][s.lod]
        for ax in sp['axles']:
            R, x0 = sp['arch'], sp.get('well_x', s.hw - .34)
            for sd in (1, -1):
                a = np.linspace(0, 2 * math.pi, nseg, endpoint=False)
                c = np.c_[s.y(ax['s']) + R * np.cos(a), sp['wr'] + ax.get('dz', 0) + R * np.sin(a)]
                p0 = np.c_[np.full(nseg, x0 * sd), c]; p1 = np.c_[np.full(nseg, (s.hw + .4) * sd), c]
                fl = sd < 0
                ce = c.mean(0); p00 = np.c_[np.full(nseg, (x0 - .03) * sd), ce + (c - ce) * .90]; w = Builder(); w.grid(np.array([p00, p0, p1]), LINER, closed_v=True)
                w.poly(p00, LINER); w.poly(p1, LINER, flip=True)
                if volume(w) < 0: w.F = [f[::-1] for f in w.F]
                cut.merge(w)
        return cut

    def solid(s):
        """Weld, cut wheel wells and panel gaps, keep the smooth normals."""
        ob = s.uncut()
        sp = s.sp; boolean(ob, s.wells().to_obj('cut', weld=0))
        if sp.get('cuts'):                                                             # together: cut one after the other they can break the skin
            q = Builder(); [c(s, q) for c in sp['cuts']]
            boolean(ob, q.to_obj('xc', weld=0), self_cut=True)
        if s.lod == 0 and sp.get('pockets'):
            g = Builder()
            for pk in sp['pockets'].values(): pk.cut(s, g)
            boolean(ob, g.to_obj('pk', weld=0), self_cut=True)
        if s.lod == 0 and sp.get('gaps'):
            g = Builder()
            for gp in sp['gaps']:
                s.gapwall(g, gp)
            if g.n:
                boolean(ob, g.to_obj('gap', weld=0), self_cut=True)
        s.ob = ob
        return ob

    def hit(s, axis, a, b, sgn=1):
        """Project onto the shell. axis 'x': (s, z) from the side; 'y': (x, z) from front/rear; 'z': (x, s) from above."""
        if axis == 'x': o, d = (4 * sgn, float(s.y(a)), b), (-sgn, 0, 0)
        elif axis == 'y': o, d = (a, 9 * sgn, b), (0, -sgn, 0)
        else: o, d = (a, float(s.y(b)), 6), (0, 0, -1)
        h = s.bvh.ray_cast(Vector(o), Vector(d))
        if h[0] is None:
            return None, None
        i = h[2]
        n = np.array(h[1])
        if n @ np.array(d) > 0: n = -n
        return np.array(h[0]), n

    def gapwall(s, g, gp, w=.0042, depth=.02):
        """Thin wall following a line on the surface; subtracted to leave a panel gap."""
        axis, pts, both = gp['axis'], np.asarray(gp['pts'], float), gp.get('both', True)
        n = gp.get('n', 40)
        pts = catmull(pts, max(2, n // max(1, len(pts) - 1))) if gp.get('smooth') else resample(pts, np.linspace(0, 1, n))
        T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
        Nn = np.c_[-T[:, 1], T[:, 0]]
        for sg in ((1, -1) if both and axis == 'x' else (gp.get('sgn', 1),)):
            quad = []
            for p, nn in zip(pts, Nn):
                h, nr = s.hit(axis, *p, sg)
                if h is None: continue
                if axis == 'x': off = np.array([0, nn[0], nn[1]])
                elif axis == 'y': off = np.array([nn[0], 0, nn[1]])
                else: off = np.array([nn[0], nn[1], 0])
                quad.append([h + nr * .02 + off * w, h + nr * .02 - off * w, h - nr * depth - off * w, h - nr * depth + off * w])
            if len(quad) < 2: continue
            Q = np.array(quad)
            b = Builder()
            b.grid(Q, GAP, closed_v=True)
            b.poly(Q[0], GAP); b.poly(Q[-1], GAP, flip=True)
            if volume(b) < 0:
                b.F = [f[::-1] for f in b.F]
            g.merge(b)

    def patch(s, axis, corners, mat, off=.004, thick=.012, nu=10, nv=5, round_=.0, sgn=1, edge=None, bulge=0., B=None):
        """Panel that hugs the shell. corners: 4 points (a, b) in the projection plane, CCW from bottom-left,
        or a closed outline with more points which is filled from its centre."""
        B = B or s.D
        c = np.asarray(corners, float)
        if len(c) == 4:
            u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij')
            if round_:
                # squircle warp rounds the corners
                a, b = u * 2 - 1, v * 2 - 1
                k = round_
                a, b = a * np.sqrt(1 - k * b * b / 2), b * np.sqrt(1 - k * a * a / 2)
                m = math.sqrt(1 - k / 2) if k else 1
                u, v = (a + 1) / 2, (b + 1) / 2
            G = ((1 - u) * (1 - v))[..., None] * c[0] + (u * (1 - v))[..., None] * c[1] + (u * v)[..., None] * c[2] + ((1 - u) * v)[..., None] * c[3]
        else:
            ring = resample(np.r_[c, c[:1]], np.linspace(0, 1, 4 * nu, endpoint=False))
            ce = ring.mean(0)
            G = np.array([ce + (ring - ce) * t for t in np.linspace(0.001, 1, nv)])
        P = np.zeros(G.shape[:2] + (3,)); Nn = np.zeros_like(P); ok = np.ones(G.shape[:2], bool)
        for i in range(G.shape[0]):
            for j in range(G.shape[1]):
                h, nr = s.hit(axis, G[i, j, 0], G[i, j, 1], sgn)
                if h is None: ok[i, j] = False; continue
                P[i, j], Nn[i, j] = h, nr
        if not ok.all():
            if ok.mean() < .5: return
            good = np.argwhere(ok)
            for i, j in np.argwhere(~ok):
                k = good[np.argmin(((good - [i, j]) ** 2).sum(1))]
                P[i, j], Nn[i, j] = P[tuple(k)], Nn[tuple(k)]
        ax = {'x': np.array([sgn, 0, 0.]), 'y': np.array([0, sgn, 0.]), 'z': np.array([0, 0, 1.])}[axis]
        D = Nn * .5 + ax * .5; D /= np.linalg.norm(D, axis=-1)[..., None]
        o = off
        if bulge and len(c) == 4:
            uu = np.linspace(-1, 1, nu)[:, None]; vv = np.linspace(-1, 1, nv)[None]
            o = off + (bulge * (1 - uu ** 2) * (1 - vv ** 2))[..., None]
        T = P + D * o
        edge = edge or mat
        if len(c) == 4:
            q = T[1, 0] - T[0, 0]; r = T[0, 1] - T[0, 0]
            fl = np.cross(q, r) @ ax < 0
            B.grid(T, mat, flip=fl)
            rim = [(i, 0) for i in range(nu)] + [(nu - 1, j) for j in range(1, nv)] + [(i, nv - 1) for i in range(nu - 2, -1, -1)] + [(0, j) for j in range(nv - 2, 0, -1)]
        else:
            m = T.shape[1]
            fl = np.cross(T[-1, 0] - T[0, 0], T[-1, 1] - T[-1, 0]) @ ax < 0
            B.grid(T, mat, closed_v=True, flip=fl)
            rim = [(nv - 1, j) for j in range(m)]
        A = np.array([T[r] for r in rim]); Z = A - np.array([D[r] for r in rim]) * thick
        W = np.array([A, Z])
        e = np.cross(W[0, 1] - W[0, 0], W[1, 0] - W[0, 0]) @ (W[0, 0] - A.mean(0)) < 0
        B.grid(W, edge, closed_v=True, flip=not e)

    def both(s, axis, corners, mats, **k):
        """Same patch on the left (+x) and right side."""
        m1, m2 = mats if isinstance(mats, tuple) else (mats, mats)
        c = np.asarray(corners, float)
        if axis == 'x':
            s.patch(axis, c, m1, sgn=1, **k); s.patch(axis, c, m2, sgn=-1, **k)
        else:
            s.patch(axis, c, m1, **k); s.patch(axis, c * [-1, 1], m2, **k)

    # ---------------------------------------------------------- details
    def details(s):
        s.D = Builder()
        fn = s.sp.get('details')
        if fn: fn(s)
        return s.D

    # ---------------------------------------------------------- output
    def final(s, rays=24):
        """Body and glass, ready to export."""
        ob = s.solid(); D = s.details(); L = Builder()
        if s.lod == 2:
            for pk in s.sp.get('pockets', {}).values():
                if pk.far: pk.fill(s, pk.far, off=.006, nu=3, nv=2, thick=.004)
        elif not s.sp.get('no_interior'):
            L, q = kit.cockpit(s, s.sp.get('old', False)); D.merge(q)
        elif s.sp.get('inside'): L, q = s.sp['inside'](s); D.merge(q)
        if getattr(s, 'lining', None) is not None: L = s.lining
        body = bake_src(ob, s.src, angle=s.sp.get('crease_angle', 40)); parts, occl = [body], [ob]; what = [0]
        if D.n:
            do = D.to_obj('det', weld=1e-5, orient=True, around=ob)
            if s.lod == 0: do = soften(do, *s.sp.get('soft', (.12, .001, .006, 50., .07, 90)))
            k = s.sp.get('budget', {}).get(s.lod)
            if k: n = sum(len(p.vertices) - 2 for p in do.data.polygons); m = sum(len(p.vertices) - 2 for p in ob.data.polygons); do = decimate(do, max(.12, (k - m) / n)) if n + m > k else do
            parts.append(bake(do, angle=46, ao=False, fan=True)); occl.append(do); what.append(1)
        if L.n: lo = L.to_obj('lin', weld=1e-5); parts.append(bake(lo, angle=40, ao=False)); occl.append(lo); what.append(2)
        b = join(parts); V, F, k = [], [], 0
        for o in occl:
            v = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', v); V.append(v.reshape(-1, 3))
            glassy = {i for i, m in enumerate(OBJ_MATS[o.name]) if m.kind == KIND['glass']}
            F += [tuple(i + k for i in p.vertices) for p in o.data.polygons if p.material_index not in glassy]; k += len(V[-1])
        bv = BVHTree.FromPolygons(np.concatenate(V).tolist(), F)
        s.occ = bv; b.col[:, 3] = ambient(b.pos, b.nrm, bv, [rays, 14, 8][s.lod], 1., ground=s.sp.get('ground', 0.))
        kd = np.round(b.pbr[:, 2] * 255).astype(int); pt = ((kd == KIND['paint']) | (kd == KIND['paint2'])) & (b.nrm[:, 2] > -.35); b.col[pt, 3] = .62 + .38 * b.col[pt, 3]   # open panels hold little shade; corners at the arches would streak across them
        g = kd[b.idx] == KIND['glass']; s.tri_what = np.repeat(what, [q.tris for q in parts])[~g[::3]]                         # shell, details, lining: the doors are cut differently out of each
        return subset(b, ~g), subset(b, g)


def volume(b):
    V = b.verts(); V = V - V.mean(0); v = 0.
    for f in b.F:
        for i in range(1, len(f) - 1):
            v += V[f[0]] @ np.cross(V[f[i]], V[f[i + 1]])
    return v / 6


def tr(t):
    M = np.eye(4); M[:3, 3] = t; return M


def rotx(a):
    c, q = math.cos(a), math.sin(a); M = np.eye(4); M[1:3, 1:3] = [[c, -q], [q, c]]; return M


def roty(a):
    c, q = math.cos(a), math.sin(a); M = np.eye(4); M[0, 0] = c; M[0, 2] = q; M[2, 0] = -q; M[2, 2] = c; return M


def rotz(a):
    c, q = math.cos(a), math.sin(a); M = np.eye(4); M[:2, :2] = [[c, -q], [q, c]]; return M


def scl(*k):
    k = k if len(k) == 3 else (k[0],) * 3
    return np.diag([*k, 1.])


def join(bs):
    o = 0; idx = []
    for b in bs:
        idx.append(b.idx + o); o += len(b.pos)
    c = lambda f: np.concatenate([f(b) for b in bs])
    return Baked(c(lambda b: b.pos), c(lambda b: b.nrm), c(lambda b: b.col), c(lambda b: b.pbr), np.concatenate(idx).astype(np.uint32))


def bake_src(ob, src, angle=40):
    """Bake a boolean result, borrowing normals from the uncut surface."""
    b = bake(ob, angle=angle, ao=False)
    bv, faces, ln, st, V = src
    T = b.idx.reshape(-1, 3)
    P = b.pos[T]                      # triangles
    fnr = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); fnr /= np.linalg.norm(fnr, axis=1)[:, None] + 1e-12
    cen = P.mean(1)
    pos, nrm, col, pbr = [b.pos[b.idx], b.nrm[b.idx].copy(), b.col[b.idx], b.pbr[b.idx]]
    for t in range(len(T)):
        h = bv.find_nearest(Vector(cen[t]), .002)
        if h[0] is None or abs(np.array(h[1]) @ fnr[t]) < .75: continue
        f = faces[h[2]]; w = np.array([V[i] for i in f]); L = ln[st[h[2]]:st[h[2]] + len(f)]
        for c in range(3):
            p = P[t, c]
            # inverse-distance blend inside the source face
            d = np.linalg.norm(w - p, axis=1)
            if d.min() < 1e-5: n = L[d.argmin()]
            else:
                n = bary(w, L, p)
            if n @ fnr[t] > .3: nrm[t * 3 + c] = n
    key = np.round(np.c_[pos * 1e5, nrm * 200, col * 255, pbr * 255]).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    n = nrm[first]; n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9
    return Baked(pos[first], n, col[first], pbr[first], inv.ravel().astype(np.uint32))


def bary(w, L, p):
    """Interpolate corner normals over a triangle or quad (mean value coordinates)."""
    r = w - p; d = np.linalg.norm(r, axis=1) + 1e-9
    m = len(w); q = r / d[:, None]
    t = np.zeros(m)
    for i in range(m):
        c = np.clip(q[i] @ q[(i + 1) % m], -1, 1)
        t[i] = math.tan(math.acos(c) / 2) if c > -.9999 else 1e4
    a = np.array([(t[i - 1] + t[i]) / d[i] for i in range(m)])
    n = (a[:, None] * L).sum(0)
    return n / (np.linalg.norm(n) + 1e-9)


import carkit as kit
from carkit import Pocket, bake_wheel, wheel
