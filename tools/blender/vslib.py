"""Vento Sul mesh toolkit.

Small numpy modelling library on top of Blender's Python module. Meshes are built
from lofts, revolves, extrusions and projected patches; Blender does booleans,
decimation, normals, ray casts (ambient occlusion) and preview renders.

Axes while modelling: +X = left side of the vehicle, -Y = forward, +Z = up.
The GLB writer converts to the game's axes: +X left, +Y up, +Z forward.

Every vertex carries: color (sRGB) + AO in alpha, and PBR = roughness, metalness,
kind (what the shader should do with it) and one free channel.
"""
import json, math, struct, os
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

KIND = dict(generic=0, paint=1, paint2=2, glass=3, head=4, tail=5, brake=6, indL=7, indR=8,
            rev=9, skin=10, hair=11, top=12, bottom=13, shoes=14, acc=15, eye=16, prop=17,
            siren1=18, siren2=19, window=20, wall=21, wall2=22, leaf=23, trunk=24, lamp=25,
            sign=26, cloth=27, flame=28, tile=29, brick=30, queda=33, rocha=34, cantaria=35, azulejo=36, holofote=37, grimpa=38, museu=39, painel=50,
            leaf2=60, leaf3=61, leaf4=62)


def hexc(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


class Mat:
    __slots__ = ('color', 'rough', 'metal', 'kind', 'extra', 'pane')

    def __init__(self, color, rough=.5, metal=0., kind='generic', extra=0., pane=None):
        self.pane = pane        # window panes: (corner, unit vector to the right, width, height); bake() writes the place on the pane into roughness and metalness
        self.color = hexc(color) if isinstance(color, str) else tuple(color)
        self.rough, self.metal, self.extra = rough, metal, extra
        self.kind = KIND[kind] if isinstance(kind, str) else kind

    def key(self):
        return (self.color, self.rough, self.metal, self.kind, self.extra) + ((tuple(np.round(np.concatenate(self.pane[:2]), 4)), self.pane[2], self.pane[3]) if self.pane else ())

    def moved(self, M):
        """The same material after its faces went through the 4x4 matrix M."""
        if not self.pane: return self
        o, u, w, h = self.pane; m = Mat(self.color, self.rough, self.metal, self.kind, self.extra, (M[:3, :3] @ o + M[:3, 3], M[:3, :3] @ u, w, h)); return m


# ------------------------------------------------------------------ curves
def pchip(pts, x):
    """Monotone cubic through control points [(x, y), ...]."""
    p = np.asarray(pts, float)
    x = np.asarray(x, float)
    if len(p) == 1:
        return np.full_like(x, p[0, 1])
    if len(p) == 2:
        return np.interp(x, p[:, 0], p[:, 1])
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(p[:, 0], p[:, 1], extrapolate=False)(np.clip(x, p[0, 0], p[-1, 0]))


def resample(poly, fr):
    """Points at arc-length fractions `fr` of a polyline."""
    poly = np.asarray(poly, float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(poly, axis=0), axis=1))]
    t = np.asarray(fr) * d[-1]
    return np.stack([np.interp(t, d, poly[:, k]) for k in range(poly.shape[1])], 1)


def catmull(P, n, closed=False):
    """Catmull-Rom through points, n samples per span."""
    P = np.asarray(P, float)
    m = len(P)
    out = []
    spans = m if closed else m - 1
    for i in range(spans):
        if closed:
            p0, p1, p2, p3 = P[(i - 1) % m], P[i], P[(i + 1) % m], P[(i + 2) % m]
        else:
            p1, p2 = P[i], P[i + 1]
            p0 = P[i - 1] if i > 0 else 2 * p1 - p2
            p3 = P[i + 2] if i + 2 < m else 2 * p2 - p1
        for k in range(n):
            t = k / n
            out.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                             + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    if not closed:
        out.append(P[-1])
    return np.array(out)


def smooth(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ------------------------------------------------------------------ builder
ROUND = dict(tol=0., most=56)


def sides(n, r):
    """Segments a circle of radius r needs so that its outline never strays more than `tol` from round."""
    t = ROUND['tol']
    return n if not t or n < 5 or r <= t * 2 else min(max(n, int(math.ceil(math.pi / math.acos(1 - t / r)))), max(n, ROUND['most']))


class Builder:
    def __init__(self):
        self.V, self.F, self.FM = [], [], []
        self.mats, self._mk = [], {}
        self.n = 0

    def m(self, mat):
        k = mat.key()
        if k not in self._mk:
            self._mk[k] = len(self.mats)
            self.mats.append(mat)
        return self._mk[k]

    def add(self, V, F, mat):
        """mat: a Mat, or a list with one Mat per face."""
        V = np.asarray(V, float).reshape(-1, 3)
        self.V.append(V)
        o = self.n
        if isinstance(mat, Mat):
            mi = self.m(mat)
            for f in F:
                self.F.append([i + o for i in f]); self.FM.append(mi)
        else:
            for f, mm in zip(F, mat):
                self.F.append([i + o for i in f]); self.FM.append(self.m(mm))
        self.n += len(V)
        return self

    def merge(self, other, M=None, flip=False):
        """Append another builder, optionally transformed by a 4x4 matrix."""
        V = np.concatenate(other.V) if other.V else np.zeros((0, 3))
        if M is not None:
            M = np.asarray(M, float)
            V = V @ M[:3, :3].T + M[:3, 3]
            if np.linalg.det(M[:3, :3]) < 0:
                flip = not flip
        self.V.append(V)
        for f, mi in zip(other.F, other.FM):
            g = [i + self.n for i in f]
            self.F.append(g[::-1] if flip else g)
            self.FM.append(self.m(other.mats[mi] if M is None else other.mats[mi].moved(M)))
        self.n += len(V)
        return self

    # ---- primitives
    def grid(self, P, mat, flip=False, closed_u=False, closed_v=False, matfn=None):
        """P: (nu, nv, 3). matfn(i, j) -> Mat or None (None skips the face)."""
        P = np.asarray(P, float)
        nu, nv = P.shape[:2]
        F, MM = [], []
        for i in range(nu if closed_u else nu - 1):
            for j in range(nv if closed_v else nv - 1):
                i2, j2 = (i + 1) % nu, (j + 1) % nv
                mm = matfn(i, j) if matfn else mat
                if mm is None:
                    continue
                f = [i * nv + j, i2 * nv + j, i2 * nv + j2, i * nv + j2]
                F.append(f[::-1] if flip else f); MM.append(mm)
        return self.add(P.reshape(-1, 3), F, MM)

    def poly(self, pts, mat, flip=False):
        n = len(pts)
        return self.add(pts, [list(range(n))[::-1] if flip else list(range(n))], mat)

    def box(self, c, s, mat, bevel=0., seg=1, rot=None, taper=(1, 1), skip=()):
        """Box centred at c with size s. bevel rounds the edges. rot = 3x3."""
        hx, hy, hz = [q / 2 for q in s]
        if bevel <= 0:
            V = np.array([[x, y, z] for z in (-hz, hz) for y in (-hy, hy) for x in (-hx, hx)], float)
            V[4:, 0] *= taper[0]; V[4:, 1] *= taper[1]
            F = dict(bottom=[0, 2, 3, 1], top=[4, 5, 7, 6], front=[0, 1, 5, 4], back=[3, 2, 6, 7],
                     right=[2, 0, 4, 6], left=[1, 3, 7, 5])
            F = [f for k, f in F.items() if k not in skip]
        else:
            b = min(bevel, hx * .999, hy * .999, hz * .999)
            prof = []
            for k in range(seg + 1):
                a = math.pi / 2 * k / seg
                prof.append((b * (1 - math.sin(a)), b * (1 - math.cos(a))))
            # rounded rectangle rings from bottom to top
            rings = [(-hz + d, ins) for ins, d in prof] + [(hz - d, ins) for ins, d in prof[::-1]]
            corners = [(1, -1, -math.pi / 2), (1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi)]
            V, nr = [], 0
            for z, ins in rings:
                r = b - ins
                tz = (z + hz) / (2 * hz)
                kx, ky = 1 + (taper[0] - 1) * tz, 1 + (taper[1] - 1) * tz
                ring = []
                for sx, sy, a0 in corners:
                    for k in range(seg + 1):
                        a = a0 + math.pi / 2 * k / seg
                        ring.append(((sx * (hx - b) + r * math.cos(a)) * kx, (sy * (hy - b) + r * math.sin(a)) * ky, z))
                nr = len(ring); V += ring
            V = np.array(V)
            F = []
            for i in range(len(rings) - 1):
                for j in range(nr):
                    F.append([i * nr + j, i * nr + (j + 1) % nr, (i + 1) * nr + (j + 1) % nr, (i + 1) * nr + j])
            if 'bottom' not in skip: F.append(list(range(nr))[::-1])
            if 'top' not in skip: F.append([(len(rings) - 1) * nr + j for j in range(nr)])
        if rot is not None:
            V = V @ np.asarray(rot).T
        return self.add(V + np.asarray(c, float), F, mat)

    def tube(self, path, r, mat, n=8, caps=True, up=(0, 0, 1), squash=1.):
        """Swept circle. r: scalar or one radius per point."""
        P = np.asarray(path, float)
        r = np.broadcast_to(np.asarray(r, float), (len(P),)); n = sides(n, float(r.max()))
        T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12
        rings = []
        ref = np.asarray(up, float)
        if abs(T[0] @ ref) > .95:
            ref = np.array([1., 0, 0])
        X = np.cross(T[0], ref); X /= np.linalg.norm(X)
        for i in range(len(P)):
            X = X - T[i] * (X @ T[i]); X /= np.linalg.norm(X) + 1e-12
            Y = np.cross(T[i], X)
            a = np.arange(n) * 2 * math.pi / n
            rings.append(P[i] + r[i] * (np.cos(a)[:, None] * X + np.sin(a)[:, None] * Y * squash))
        R = np.array(rings)
        self.grid(R, mat, closed_v=True, flip=True)
        if caps:
            self.poly(R[0], mat, flip=True); self.poly(R[-1], mat)
        return self

    def revolve(self, prof, mat, n=24, axis='x', center=(0, 0, 0), matfn=None, flip=None, arc=(0, 2 * math.pi)):
        """prof: [(radius, height), ...] spun around `axis`. flip=None turns the faces away from the axis (flat rings look up the axis)."""
        prof = np.asarray(prof, float)
        if matfn is None: n = sides(n, float(prof[:, 0].max()) * abs(arc[1] - arc[0]) / (2 * math.pi))
        if flip is None:
            r0, r1, dh = prof[:-1, 0], prof[1:, 0], np.diff(prof[:, 1])
            vol = float(np.sum((r0 * r0 + r0 * r1 + r1 * r1) / 3 * dh)); scale = float(np.max(prof[:, 0])) ** 2 * (np.ptp(prof[:, 1]) + 1e-9)
            flip = vol < 0 if abs(vol) > .02 * scale and np.ptp(prof[:, 1]) > 1e-6 else prof[-1, 0] > prof[0, 0]
        full = abs(arc[1] - arc[0] - 2 * math.pi) < 1e-6
        a = np.linspace(arc[0], arc[1], n, endpoint=not full)
        R, H = prof[:, 0][:, None], prof[:, 1][:, None]
        c, s = np.cos(a)[None], np.sin(a)[None]
        if axis == 'x':
            P = np.stack([np.broadcast_to(H, (len(prof), n)), R * c, R * s], -1)
        elif axis == 'y':
            P = np.stack([R * s, np.broadcast_to(H, (len(prof), n)), R * c], -1)
        else:
            P = np.stack([R * c, R * s, np.broadcast_to(H, (len(prof), n))], -1)
        return self.grid(P + np.asarray(center, float), mat, closed_v=full, flip=not flip, matfn=matfn)

    def sphere(self, c, r, mat, nu=10, nv=14):
        r = np.broadcast_to(np.asarray(r, float), (3,)); k = nu / nv; nv = sides(nv, float(r.max())); nu = max(nu, int(nv * k))
        th = np.linspace(0, math.pi, nu)
        ph = np.arange(nv) * 2 * math.pi / nv
        P = np.stack([np.sin(th)[:, None] * np.cos(ph)[None], np.sin(th)[:, None] * np.sin(ph)[None],
                      np.broadcast_to(np.cos(th)[:, None], (nu, nv))], -1)
        return self.grid(P * r + np.asarray(c, float), mat, closed_v=True)

    def extrude(self, poly, z0, z1, mat, cap_top=True, cap_bottom=False, side=None, flip=False):
        """Extrude a CCW (x, y) polygon along z."""
        p = np.asarray(poly, float)
        n = len(p)
        V = np.concatenate([np.c_[p, np.full(n, z0)], np.c_[p, np.full(n, z1)]])
        F, MM = [], []
        for i in range(n):
            j = (i + 1) % n
            F.append([i, j, n + j, n + i]); MM.append(side or mat)
        if cap_top: F.append([n + i for i in range(n)]); MM.append(mat)
        if cap_bottom: F.append(list(range(n))[::-1]); MM.append(mat)
        if flip: F = [f[::-1] for f in F]
        return self.add(V, F, MM)

    def mirror_x(self):
        o = Builder()
        o.V = [np.concatenate(self.V)]; o.F = [list(f) for f in self.F]; o.FM = list(self.FM)
        o.mats = list(self.mats); o._mk = dict(self._mk); o.n = self.n
        M = np.diag([-1., 1, 1, 1])
        self.merge(o, M)
        return self

    # ---- repairs
    def _welded(self, tol):
        V = self.verts(); _, inv = np.unique(np.round(V / (tol * 4)).astype(np.int64), axis=0, return_inverse=True); return V, inv.ravel()

    def split_doubles(self, tol=1e-5, gap=.0012):
        """Cloth and paper drawn as two faces back to back would lose one of them to mesh validation: move the pair apart."""
        V, w = self._welded(tol); seen = {}; new = []; n = len(V); self.duplos = set()
        for i, f in enumerate(self.F):
            k = tuple(sorted(w[f].tolist()))
            if k not in seen: seen[k] = i; continue
            g = self.F[seen[k]]; q = V[f]; N = np.cross(q[1:-1] - q[0], q[2:] - q[0]).sum(0); q2 = V[g]; N2 = np.cross(q2[1:-1] - q2[0], q2[2:] - q2[0]).sum(0); l = np.linalg.norm(N)   # of the whole outline: its first corner may be a hollow one
            if l < 1e-12 or N @ N2 > 0: continue
            new.append(q + N / l * gap); self.F[i] = list(range(n, n + len(f))); n += len(f); self.duplos |= {i, seen[k]}
        if new: self.V.append(np.concatenate(new)); self.n = n
        return self

    def outward(self, tol=1e-5, around=None, olhos=()):
        """Turns every piece to its visible side. A piece is a set of faces joined by edges on which they agree; closed pieces are judged by their volume, open shells by the side that sees more sky (the ground hides it, and so does the object they sit on: around). olhos: where somebody may stand inside. What is seen from there is turned towards them, and gets a second side when it is seen from outside as well."""
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        from mathutils import Vector
        from mathutils.bvhtree import BVHTree
        V, w = self._welded(tol); ea, eb, ef, sg = [], [], [], []
        for i, f in enumerate(self.F):
            g = w[f]; h = np.roll(g, -1); ea.append(np.minimum(g, h)); eb.append(np.maximum(g, h)); ef.append(np.full(len(g), i)); sg.append(np.where(g < h, 1, -1))
        if not ea: return self
        a, b, f, d = np.concatenate(ea), np.concatenate(eb), np.concatenate(ef), np.concatenate(sg); ok = a != b; a, b, f, d = a[ok], b[ok], f[ok], d[ok]; key = a.astype(np.int64) * (w.max() + 1) + b; o = np.argsort(key, kind='stable'); key, f, d = key[o], f[o], d[o]; _, st, ct = np.unique(key, return_index=True, return_counts=True); m = len(self.F)
        two = st[ct == 2]; two = two[(f[two] != f[two + 1]) & (d[two] != d[two + 1])]; G = coo_matrix((np.ones(len(two)), (f[two], f[two + 1])), shape=(m, m)); nc, lab = connected_components(G, directed=False)
        joined = np.zeros(len(f), bool); joined[two] = joined[two + 1] = True; bad = np.zeros(nc, bool); bad[lab[f[~joined]]] = True
        N = np.zeros((m, 3)); vol = np.zeros(nc); pares = []; ja = np.zeros(nc, bool); ja[lab[list(getattr(self, 'duplos', ()))]] = True   # sheets drawn with both sides already
        for i, g in enumerate(self.F): P = V[g]; N[i] = np.cross(P[1:-1] - P[0], P[2:] - P[0]).sum(0) / 2; vol[lab[i]] += N[i] @ P[0] / 3
        area = np.linalg.norm(N, axis=1); turn = ~bad & (vol < -1e-12)
        if bad.any():
            clear = {i for i, q in enumerate(self.mats) if q.kind == KIND['glass']}; co = [Vector(x) for x in V] + ([v.co for v in around.data.vertices] if around else []); fa = [[i + len(V) for i in p.vertices] for p in around.data.polygons if OBJ_MATS[around.name][p.material_index].kind != KIND['glass']] if around else []
            opaque = BVHTree.FromPolygons(co, [f for f, k in zip(self.F, self.FM) if k not in clear] + fa); every = BVHTree.FromPolygons(co, self.F + fa) if clear & set(self.FM) else opaque   # one sees through a lens: only glass itself is hidden by glass
            g = np.random.default_rng(9); order = np.argsort(lab, kind='stable'); cut = np.searchsorted(lab[order], np.arange(nc + 1)); ext = float(np.ptp(V, axis=0).max()); z0 = V[:, 2].min()
            visto = np.zeros((nc, 2)); op = [i for i, k in enumerate(self.FM) if k not in clear]   # what the eyes meet first, from its front and from behind
            for e in olhos:
                for k in range(1100):
                    z = 1 - (2 * k + 1) / 1100; r = math.sqrt(1 - z * z); u = np.array((r * math.cos(k * 2.399963), r * math.sin(k * 2.399963), z)); i = opaque.ray_cast(Vector(e), Vector(u))[2]
                    if i is not None and i < len(op): visto[lab[op[i]], 0 if N[op[i]] @ u < 0 else 1] += 1
            for c in np.flatnonzero(bad):
                me = order[cut[c]:cut[c + 1]]; me = me[area[me] > 1e-12]
                if not len(me): continue
                bv = every if self.FM[me[0]] in clear else opaque; me = g.choice(me, 14, p=area[me] / area[me].sum()); A = B = 0.
                for i in me:                                                        # random points, not centres: those are often covered by a bolt or a nut
                    P = V[self.F[i]]; j = int(g.integers(1, len(P) - 1)); u, v = g.random(2); u, v = (u, v) if u + v < 1 else (1 - u, 1 - v); at = P[0] + (P[j] - P[0]) * u + (P[j + 1] - P[0]) * v; n = N[i] / area[i]; U = g.normal(size=(9, 3)); U /= np.linalg.norm(U, axis=1)[:, None]; U += n * 1.02; U /= np.linalg.norm(U, axis=1)[:, None]
                    for u in U:
                        for k in (1, -1):
                            v = u * k
                            if bv.ray_cast(Vector(at + n * k * max(2e-4, ext * 2e-5)), Vector(v))[3] is not None: continue
                            r = 1. if v[2] > -.05 else .25 if at[2] - z0 > ext * .1 else 0.
                            if k > 0: A += r
                            else: B += r
                turn[c] = B > A * 1.6 and B - A > .06 * 9 * len(me)
                if len(olhos) and not ja[c]:
                    al = order[cut[c]:cut[c + 1]]; al = al[area[al] > 1e-12]; fr, tr = visto[c]
                    if fr + tr > 1:
                        if fr < .04 * tr or tr < .04 * fr: turn[c] = tr > fr
                        else: pares.append(c)
                        if c not in pares and (A if tr > fr else B) > .05 * 9 * len(me): pares.append(c)
                    if os.environ.get('OLHOS') and area[al].sum() > float(os.environ['OLHOS']): print('  %7.1f m2 em %s: frente %d, costas %d, ceu %.0f/%.0f -> %s%s' % (area[al].sum(), np.round(V[self.F[al[0]]].mean(0), 1), fr, tr, A, B, 'vira' if turn[c] else 'fica', ' + dois lados' if c in pares else ''))
        turn &= ~(ja & bad)   # each of the two knows its side; in a large building the rays would start behind the other one
        for i in np.flatnonzero(turn[lab]): self.F[i] = self.F[i][::-1]
        for c in pares: # the other side of a sheet: the same faces turned round, a hair behind
            fs = order[cut[c]:cut[c + 1]]; ids = np.unique(np.concatenate([self.F[i] for i in fs])); nr = np.zeros((w.max() + 1, 3))
            for i in fs: np.add.at(nr, w[self.F[i]], N[i] * (-1 if turn[c] else 1))
            q = nr[w[ids]]; q /= np.maximum(np.linalg.norm(q, axis=1), 1e-12)[:, None]; mp = dict(zip(ids.tolist(), range(self.n, self.n + len(ids)))); self.V.append(V[ids] - q * .0016); self.n += len(ids)
            for i in fs: self.F.append([mp[int(k)] for k in self.F[i]][::-1]); self.FM.append(self.FM[i])
        return self

    # ---- to / from Blender
    def verts(self):
        return np.concatenate(self.V) if self.V else np.zeros((0, 3))

    def to_obj(self, name='m', weld=1e-5, orient=False, around=None, olhos=()):
        me = bpy.data.meshes.new(name)
        # The ends of adjacent gap cutters meet exactly. Displacing their
        # overlapping caps would disconnect them from their side walls.
        if name != 'gap': self.split_doubles(weld or 1e-5)
        if orient and not getattr(self, 'fixed', False): self.outward(weld or 1e-5, around, olhos)
        me.from_pydata(self.verts().tolist(), [], self.F)
        for i in range(len(self.mats)):
            me.materials.append(slot(i))
        me.polygons.foreach_set('material_index', self.FM)
        me.validate()
        me.update()
        ob = bpy.data.objects.new(name, me)
        if name == 'gap' and not weld: ob['sizes'] = [len(v) for v in self.V]
        bpy.context.scene.collection.objects.link(ob)
        if weld:
            w = ob.modifiers.new('w', 'WELD'); w.merge_threshold = weld
            apply_mods(ob)
        ob['_vs'] = 1
        OBJ_MATS[ob.name] = self.mats
        return ob


OBJ_MATS = {}


def slot(i):
    """Placeholder material per slot: booleans drop indices of empty slots."""
    n = 'slot%d' % i
    return bpy.data.materials.get(n) or bpy.data.materials.new(n)


def apply_mods(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    ev = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    ob.modifiers.clear()
    ob.data = me
    return ob


def boolean(ob, cutter, op='DIFFERENCE', self_cut=False):
    """Boolean with the cutter's faces taking the cutter's materials."""
    base = len(OBJ_MATS[ob.name])
    cm = OBJ_MATS[cutter.name]
    for i in range(len(cm)):
        ob.data.materials.append(slot(base + i))
    idx = np.zeros(len(cutter.data.polygons), int)
    cutter.data.polygons.foreach_get('material_index', idx)
    cutter.data.materials.clear()
    for i in range(base + len(cm)):
        cutter.data.materials.append(slot(i))
    cutter.data.polygons.foreach_set('material_index', idx + base)
    OBJ_MATS[ob.name] = OBJ_MATS[ob.name] + cm
    m = ob.modifiers.new('b', 'BOOLEAN')
    m.object = cutter; m.operation = op; m.solver = 'EXACT'; m.use_self = self_cut
    m.material_mode = 'INDEX'
    apply_mods(ob)
    bpy.data.objects.remove(cutter)
    return ob


def _raw(me):
    n = len(me.loops); lv = np.empty(n, int); me.loops.foreach_get('vertex_index', lv); le = np.empty(n, int); me.loops.foreach_get('edge_index', le)
    ls = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_start', ls); lt = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_total', lt)
    return lv, le, ls, lt


def soften(ob, ratio=.14, wmin=.0012, wmax=.012, angle=52., small=.05, most=600, keep=None):
    """Chamfers the hard edges piece by piece, sized to each piece, so that nothing ends in a knife edge. keep(lo, hi) -> False leaves a piece alone."""
    import bmesh
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    me = ob.data; nv = len(me.vertices); V = np.empty(nv * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); lv, le, ls, lt = _raw(me); pm = np.empty(len(ls), int); me.polygons.foreach_get('material_index', pm)
    ev = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', ev); ev = ev.reshape(-1, 2); _, lab = connected_components(coo_matrix((np.ones(len(ev)), (ev[:, 0], ev[:, 1])), shape=(nv, nv)), directed=False)
    pl = lab[lv[ls]]; order = np.argsort(pl, kind='stable'); cut = np.flatnonzero(np.diff(pl[order])) + 1; cos = math.cos(math.radians(angle)); OV, OF, OM = [], [], []; n = 0; cache = {}
    for grp in np.split(order, cut):
        F = [lv[ls[i]:ls[i] + lt[i]] for i in grp]; u, inv = np.unique(np.concatenate(F), return_inverse=True); P = V[u]; lo, hi = P.min(0), P.max(0); d = np.sort(hi - lo); k = 0; f = []
        for q in F: f.append(inv[k:k + len(q)].tolist()); k += len(q)
        M = pm[grp].tolist(); res = (P, f, M); w = min(max(d[0] * ratio, wmin), wmax)
        if len(f) > 3 and d[2] > small and d[0] > wmin * 3 and (keep is None or keep(lo, hi)):
            key = (tuple(map(tuple, f)), tuple(M), tuple(np.round((P - P[0]) * 2e4).astype(int).ravel().tolist())); hit = cache.get(key)
            if hit is None:
                bm = bmesh.new(); vs = [bm.verts.new(p) for p in P.tolist()]
                try:
                    for q, m in zip(f, M): bm.faces.new([vs[i] for i in q]).material_index = m
                    bm.normal_update(); ed = [e for e in bm.edges if len(e.link_faces) == 2 and e.link_faces[0].normal.dot(e.link_faces[1].normal) < cos and e.calc_length() > w * .5]
                    if 0 < len(ed) <= most:
                        bmesh.ops.bevel(bm, geom=ed, offset=w, offset_type='OFFSET', segments=1, profile=.5, affect='EDGES', clamp_overlap=True, material=-1); bm.verts.index_update(); Q = np.array([v.co[:] for v in bm.verts])
                        if len(Q) and np.isfinite(Q).all() and (Q.min(0) > lo - 1e-4).all() and (Q.max(0) < hi + 1e-4).all(): hit = (Q - P[0], [[v.index for v in q.verts] for q in bm.faces], [q.material_index for q in bm.faces])
                except ValueError: pass
                bm.free(); cache[key] = hit or ()
            if hit: res = (hit[0] + P[0], hit[1], hit[2])
        OV.append(res[0]); OF += [[i + n for i in q] for q in res[1]]; OM += res[2]; n += len(res[0])
    m2 = bpy.data.meshes.new(me.name); m2.from_pydata(np.concatenate(OV).tolist(), [], OF)
    for m in me.materials: m2.materials.append(m)
    m2.polygons.foreach_set('material_index', OM); m2.validate(); m2.update(); ob.data = m2; bpy.data.meshes.remove(me); return ob


def fan_normals(me, angle=52.):
    """One normal per corner, weighted by face area inside each smooth fan: flat faces stay flat and the chamfers shade as round edges."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    lv, le, ls, lt = _raw(me); nl = len(lv); lp = np.repeat(np.arange(len(ls)), lt); nx = np.arange(nl) + 1; nx[ls + lt - 1] = ls; N = np.empty(len(ls) * 3); me.polygons.foreach_get('normal', N); N = N.reshape(-1, 3); A = np.empty(len(ls)); me.polygons.foreach_get('area', A)
    o = np.argsort(le, kind='stable'); e = le[o]; st = np.flatnonzero(np.r_[True, np.diff(e) > 0]); ct = np.diff(np.r_[st, len(e)]); st = st[ct == 2]; a, b = o[st], o[st + 1]
    ok = (np.sum(N[lp[a]] * N[lp[b]], 1) > math.cos(math.radians(angle))) & (lv[a] == lv[nx[b]]); a, b = a[ok], b[ok]
    G = coo_matrix((np.ones(2 * len(a)), (np.r_[a, nx[a]], np.r_[nx[b], b])), shape=(nl, nl)); _, lab = connected_components(G, directed=False); W = N[lp] * (A[lp] + 1e-12)[:, None]
    S = np.stack([np.bincount(lab, W[:, k]) for k in range(3)], 1)[lab]; l = np.linalg.norm(S, axis=1); bad = l < 1e-14; S[bad] = N[lp][bad]; l[bad] = 1; return S / l[:, None]


def bvh_of(ob):
    me = ob.data
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v)
    return BVHTree.FromPolygons(v.reshape(-1, 3).tolist(), [tuple(p.vertices) for p in me.polygons])


def decimate(ob, ratio):
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = ratio
    return apply_mods(ob)


# ------------------------------------------------------------------ baking
class Baked:
    """Triangle soup with split normals, ready to export."""

    def __init__(self, pos, nrm, col, pbr, idx, uv=None, joints=None, weights=None):
        self.pos, self.nrm, self.col, self.pbr, self.idx = pos, nrm, col, pbr, idx
        self.uv, self.joints, self.weights = uv, joints, weights

    @property
    def tris(self):
        return len(self.idx) // 3


def hemisphere(n, seed=3):
    r = np.random.default_rng(seed)
    i = np.arange(n) + .5
    ph = math.pi * (1 + 5 ** .5) * i + r.random() * 6
    z = np.sqrt(1 - i / n)          # cosine weighted
    s = np.sqrt(1 - z * z)
    return np.stack([np.cos(ph) * s, np.sin(ph) * s, z], 1)


def ambient(pos, nrm, bvh, rays=24, dist=1.2, ground=None, power=1., bias=.004):
    """Per-vertex ambient occlusion from ray casts."""
    H = hemisphere(rays)
    out = np.ones(len(pos))
    key = np.round(np.c_[pos * 400, nrm * 8]).astype(np.int64)
    uq, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    val = np.ones(len(first))
    rc = bvh.ray_cast
    # Build all the tangent frames in one pass. The actual rays are unchanged.
    normals = nrm[first]
    ref = np.zeros_like(normals)
    ref[:, 2] = np.abs(normals[:, 2]) < .9
    ref[:, 0] = 1 - ref[:, 2]
    tangents = np.cross(normals, ref)
    tangents /= np.linalg.norm(tangents, axis=1)[:, None] + 1e-9
    bitangents = np.cross(normals, tangents)
    for k, vi in enumerate(first):
        n = nrm[vi]
        t, b = tangents[k], bitangents[k]
        D = H[:, :1] * t + H[:, 1:2] * b + H[:, 2:] * n
        o = pos[vi] + n * bias
        occ = 0.
        origin = Vector(o)
        for d in D:
            h = rc(origin, Vector(d), dist)
            dd = h[3]
            if ground is not None and d[2] < -1e-4:
                g = (ground - o[2]) / d[2]
                if g >= 0 and g < dist and (dd is None or g < dd): dd = g
            if dd is not None:
                occ += 1 - (dd / dist) ** .5 * .75
        val[k] = 1 - occ / rays
    out = val[inv.ravel()]
    return np.clip(out, 0, 1) ** power


def ambient_fit(P, N, tri, bvh, rays=20, dist=1.2, ground=None, power=1.):
    """Vertex shading that best fits the occlusion measured all over the faces. Corners alone sit in the creases and would darken whole panels."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.linalg import spsolve
    T = P[tri]; ar = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / 2; k = np.clip(np.ceil(ar / (dist * .3) ** 2), 1, 14).astype(int); f = np.repeat(np.arange(len(tri)), k); g = np.random.default_rng(5); r = g.random((len(f), 2)); s = np.sqrt(r[:, 0]); one = k[f] == 1
    B = np.c_[1 - s, s * (1 - r[:, 1]), s * r[:, 1]]; B[one] = 1 / 3; X = np.einsum('ij,ijk->ik', B, T[f]); Y = np.einsum('ij,ijk->ik', B, N[tri][f]); l = np.linalg.norm(Y, axis=1); Y[l < .2] = N[tri[f[l < .2], 0]]; Y /= np.linalg.norm(Y, axis=1)[:, None] + 1e-12
    val = ambient(X, Y, bvh, rays, dist, ground); n = len(P); w = (ar / k)[f] + 1e-9; w /= w.mean(); m = len(f); R_ = np.repeat(np.arange(m), 3); C = tri[f].ravel(); S = coo_matrix((B.ravel() * np.repeat(np.sqrt(w), 3), (R_, C)), shape=(m, n)).tocsr()
    i = np.r_[tri[:, 0], tri[:, 1], tri[:, 2]]; j = np.r_[tri[:, 1], tri[:, 2], tri[:, 0]]; q = np.tile(ar / ar.mean() * .12 + 1e-5, 3); L = coo_matrix((np.r_[q, q, -q, -q], (np.r_[i, j, i, j], np.r_[i, j, j, i])), shape=(n, n)).tocsr()
    x = spsolve((S.T @ S + L + coo_matrix((np.full(n, 1e-9), (np.arange(n), np.arange(n))), shape=(n, n))).tocsc(), S.T @ (val * np.sqrt(w))); return np.clip(x, 0, 1) ** power


def bake(ob, angle=32, ao=True, rays=24, dist=1.2, ground=None, ao_bvh=None, power=1., split_kinds=None, uvfn=None, fan=False):
    """Triangulate, split hard edges, bake AO. Returns Baked, or {name: Baked} with split_kinds."""
    me = ob.data
    me.set_sharp_from_angle(angle=math.radians(angle))
    me.calc_loop_triangles()
    nl, nt = len(me.loops), len(me.loop_triangles)
    vco = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', vco); vco = vco.reshape(-1, 3)
    lv = np.empty(nl, int); me.loops.foreach_get('vertex_index', lv)
    if fan: ln = fan_normals(me, angle)
    else: ln = np.empty(nl * 3); me.corner_normals.foreach_get('vector', ln); ln = ln.reshape(-1, 3)
    tl = np.empty(nt * 3, int); me.loop_triangles.foreach_get('loops', tl)
    tp = np.empty(nt, int); me.loop_triangles.foreach_get('polygon_index', tp)
    pm = np.empty(len(me.polygons), int); me.polygons.foreach_get('material_index', pm)
    mats = OBJ_MATS[ob.name]
    MC = np.array([m.color for m in mats]); MP = np.array([[m.rough, m.metal, m.kind / 255, m.extra] for m in mats])
    tm = pm[tp]
    P = vco[lv[tl]]; N = ln[tl]
    C = np.repeat(MC[tm], 3, 0); B = np.repeat(MP[tm], 3, 0)
    for i, m in enumerate(mats):
        if m.kind != KIND['window']: continue
        assert m.pane, 'window without a pane, see arch.pane()'
        k = np.repeat(tm == i, 3); o, u, w, h = m.pane; q = P[k] - o; B[k, 0] = np.clip(q @ u / w, 0, 1); B[k, 1] = np.clip(q[:, 2] / h, 0, 1)
    # drop degenerate triangles
    T = P.reshape(-1, 3, 3)
    ar = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1)
    keep = np.repeat(ar > 1e-10, 3)
    P, N, C, B = P[keep], N[keep], C[keep], B[keep]
    tm = tm[ar > 1e-10]
    key = np.round(np.c_[P * 1e5, N * 200, C * 255, B * 255]).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    P, N, C, B = P[first], N[first], C[first], B[first]
    N = N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9)
    if ao and fan:
        a = ambient_fit(P, N, inv.reshape(-1, 3), ao_bvh or bvh_of(ob), rays, dist, ground, power)
    elif ao:
        a = ambient(P, N, ao_bvh or bvh_of(ob), rays, dist, ground, power)
    else:
        a = np.ones(len(P))
    full = Baked(P, N, np.c_[C, a], B, inv.astype(np.uint32))
    if uvfn: full.uv = uvfn(P, N)
    if not split_kinds:
        return full
    out = {}
    kinds = np.array([m.kind for m in mats])[tm]
    used = np.zeros(len(kinds), bool)
    for name, ks in split_kinds.items():
        sel = np.isin(kinds, [KIND[k] for k in ks]) if ks else ~used
        used |= sel
        out[name] = subset(full, np.repeat(sel, 3))
    return out


def subset(b, corner_mask):
    idx = b.idx[corner_mask]
    uq, inv = np.unique(idx, return_inverse=True)
    g = lambda a: None if a is None else a[uq]
    return Baked(b.pos[uq], b.nrm[uq], b.col[uq], b.pbr[uq], inv.astype(np.uint32), g(b.uv), g(b.joints), g(b.weights))


# ------------------------------------------------------------------ GLB writer
class Glb:
    def __init__(self):
        self.bin = bytearray(); self.views = []; self.acc = []; self.meshes = []; self.nodes = []; self.skins = []

    def _acc(self, arr, ctype, typ, norm=False, target=None, minmax=False):
        while len(self.bin) % 4: self.bin.append(0)
        raw = arr.tobytes()
        v = dict(buffer=0, byteOffset=len(self.bin), byteLength=len(raw))
        if target: v['target'] = target
        self.bin += raw; self.views.append(v)
        a = dict(bufferView=len(self.views) - 1, componentType=ctype, count=len(arr), type=typ)
        if norm: a['normalized'] = True
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        self.acc.append(a)
        return len(self.acc) - 1

    @staticmethod
    def conv(p):
        return np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1).astype(np.float32)

    def mesh(self, name, b, extras=None, parent=None, translation=None, skin=None):
        at = dict(POSITION=self._acc(self.conv(b.pos), 5126, 'VEC3', target=34962, minmax=True),
                  NORMAL=self._acc(self.conv(b.nrm), 5126, 'VEC3', target=34962),
                  COLOR_0=self._acc(np.round(np.clip(b.col, 0, 1) * 255).astype(np.uint8), 5121, 'VEC4', True, 34962),
                  _PBR=self._acc(np.round(np.clip(b.pbr, 0, 1) * 255).astype(np.uint8), 5121, 'VEC4', True, 34962))
        if b.uv is not None:
            at['TEXCOORD_0'] = self._acc(b.uv.astype(np.float32), 5126, 'VEC2', target=34962)
        if b.joints is not None:
            at['JOINTS_0'] = self._acc(b.joints.astype(np.uint8), 5121, 'VEC4', target=34962)
            at['WEIGHTS_0'] = self._acc(np.round(b.weights * 255).astype(np.uint8), 5121, 'VEC4', True, 34962)
        idx = b.idx.astype(np.uint16) if len(b.pos) < 65536 else b.idx.astype(np.uint32)
        ii = self._acc(idx, 5123 if idx.dtype == np.uint16 else 5125, 'SCALAR', target=34963)
        self.meshes.append(dict(name=name, primitives=[dict(attributes=at, indices=ii, material=0)]))
        nd = dict(name=name, mesh=len(self.meshes) - 1)
        if extras: nd['extras'] = extras
        if translation is not None: nd['translation'] = [float(translation[0]), float(translation[2]), float(-translation[1])]
        if skin is not None: nd['skin'] = skin
        self.nodes.append(nd)
        return len(self.nodes) - 1

    def node(self, name, extras=None):
        nd = dict(name=name)
        if extras: nd['extras'] = extras
        self.nodes.append(nd)
        return len(self.nodes) - 1

    def save(self, path):
        while len(self.bin) % 4: self.bin.append(0)
        j = dict(asset=dict(version='2.0', generator='Vento Sul (Blender %s)' % bpy.app.version_string),
                 scene=0, scenes=[dict(nodes=self._roots())], nodes=self.nodes, meshes=self.meshes,
                 materials=[dict(name='vs')], accessors=self.acc, bufferViews=self.views,
                 buffers=[dict(byteLength=len(self.bin))])
        if self.skins: j['skins'] = self.skins
        js = json.dumps(j, separators=(',', ':')).encode()
        js += b' ' * (-len(js) % 4)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(self.bin)))
            f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
            f.write(struct.pack('<II', len(self.bin), 0x004E4942)); f.write(self.bin)

    def _roots(self):
        kids = {c for n in self.nodes for c in n.get('children', [])}
        return [i for i in range(len(self.nodes)) if i not in kids]


# ------------------------------------------------------------------ preview renders
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    OBJ_MATS.clear()


def preview_material(glass=False, paint=(1, 1, 1), paint2=(1, 1, 1), slots=None):
    m = bpy.data.materials.new('pv'); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; N.clear()
    out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bs.outputs[0], out.inputs[0])
    c = N.new('ShaderNodeVertexColor'); c.layer_name = 'Col'
    p = N.new('ShaderNodeVertexColor'); p.layer_name = 'Pbr'
    sp = N.new('ShaderNodeSeparateColor')
    nt.links.new(c.outputs[0], bs.inputs['Base Color'])
    nt.links.new(p.outputs[0], sp.inputs[0])
    nt.links.new(sp.outputs[0], bs.inputs['Roughness']); nt.links.new(sp.outputs[1], bs.inputs['Metallic'])
    e = N.new('ShaderNodeVertexColor'); e.layer_name = 'Emi'
    nt.links.new(e.outputs[0], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 2.5
    cc = N.new('ShaderNodeMath'); cc.operation = 'MULTIPLY'; cc.inputs[1].default_value = 1
    nt.links.new(sp.outputs[2], cc.inputs[0]); nt.links.new(cc.outputs[0], bs.inputs['Coat Weight'])
    bs.inputs['Coat Roughness'].default_value = .04
    if glass:
        bs.inputs['Transmission Weight'].default_value = .85
        bs.inputs['Alpha'].default_value = .55
        bs.inputs['Coat Weight'].default_value = 1
    return m


def srgb2lin(c):
    c = np.asarray(c, float)
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def show(b, name='pv', paint=(1, 1, 1), paint2=(1, 1, 1), loc=(0, 0, 0), rotz=0., glass=False, slots=None):
    """Put a Baked mesh into the scene for rendering."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(b.pos.tolist(), [], b.idx.reshape(-1, 3).tolist())
    kinds = np.round(b.pbr[:, 2] * 255).astype(int)
    col = b.col[:, :3].copy()
    for k, pc in {1: paint, 2: paint2, **(slots or {})}.items():
        s = kinds == k
        col[s] = col[s] * np.asarray(pc)
    lin = srgb2lin(col) * (b.col[:, 3:] * .85 + .15)
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[lin, np.ones(len(lin))].ravel())
    coat = np.isin(kinds, [1, 2]).astype(float)
    a = me.color_attributes.new('Pbr', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.c_[b.pbr[:, :2], coat, np.ones(len(lin))].ravel())
    em = np.where(np.isin(kinds, [4, 5, 6, 9, 25])[:, None], lin * .6, 0)
    a = me.color_attributes.new('Emi', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[em, np.ones(len(lin))].ravel())
    me.materials.append(preview_material(glass))
    me.update()
    cn = me.attributes.new('custom_normal', 'FLOAT_VECTOR', 'POINT')
    cn.data.foreach_set('vector', b.nrm.astype(np.float32).ravel())
    me.update()
    ob = bpy.data.objects.new(name, me)
    ob.location = loc; ob.rotation_euler[2] = rotz
    bpy.context.scene.collection.objects.link(ob)
    return ob


def stage(ground=True, strength=.09, ground_col=(.18, .18, .19)):
    s = bpy.context.scene
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    nt = w.node_tree
    sky = nt.nodes.new('ShaderNodeTexSky')
    try:
        sky.sky_type = 'MULTIPLE_SCATTERING'
    except Exception:
        pass
    sky.sun_elevation = math.radians(38); sky.sun_rotation = math.radians(140)
    bg = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
    nt.links.new(sky.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = strength
    if ground:
        me = bpy.data.meshes.new('g'); me.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
        g = bpy.data.objects.new('g', me); s.collection.objects.link(g)
        m = bpy.data.materials.new('g'); m.use_nodes = True
        m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*ground_col, 1)
        m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .8
        me.materials.append(m)


def render(path, cam, target, lens=50, res=(960, 540), samples=24, exposure=0.):
    import addon_utils
    addon_utils.enable('cycles')
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples
    s.cycles.use_denoising = True
    try: s.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: s.cycles.use_denoising = False
    s.cycles.max_bounces = 4
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = exposure
    cd = bpy.data.cameras.new('c'); cd.lens = lens; cd.clip_end = 2000
    co = bpy.data.objects.new('c', cd); s.collection.objects.link(co)
    co.location = cam
    co.rotation_euler = (Vector(target) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler()
    s.camera = co
    s.render.resolution_x, s.render.resolution_y = res
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
