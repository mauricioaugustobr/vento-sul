"""3D Cycles-rendered botanical leaf atlas (2048 x 2048, power of two).

Layout (4 x 4 grid of 512 x 512 tiles; araucaria occupies the 1024 x 512 bottom-left strip):
  KIND 23 (leaf)   TL 1024x1024 : (0,0) broad  (1,0) frond   (0,1) bloom      (1,1) grass
  KIND 60 (leaf2)  TR 1024x1024 : (2,0) bipinnate (3,0) palmate (2,1) banana  (3,1) fanpalm
  KIND 61 (leaf3)  BR 1024x1024 : (2,2) lanceolate (3,2) maple  (2,3) cypress (3,3) droopfrond
  KIND 62 (leaf4)  BL-top 1024x512 : (0,2) trumpet  (1,2) obovate
  KIND 38 (grimpa) BL-bot 1024x512 : araucaria strip (frente, lado, tufo, rosa, cima, dedo, jovem)

Usage (inside Blender 5):
  blender --background --python-use-system-env -P tools/blender/leaves.py [-- --force] [tile ...]
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageFilter

S = 512
RENDER_S = 768  # 1.5x supersampled before LANCZOS downscale to 512
ROOT = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(ROOT, '..', '..', 'assets-src')
OUT = os.path.join(ASSETS, 'leaves.png')
CACHE = os.path.join(ASSETS, 'folhas')
os.makedirs(CACHE, exist_ok=True)


# ------------------------------------------------------------------ 3D mesh accumulator (with per-leaf UV + vein mode)
# vein mode: 0 = bark/smooth, 1 = pinnate, 2 = curvinerved, 3 = parallel (banana), 4 = ribbed (palm/grass), 5 = petal
class MeshAcc:
    def __init__(self):
        self.V, self.F, self.C, self.R, self.UV, self.VM = [], [], [], [], [], []
        self.n = 0

    def add(self, v, f, c, r=.35, uv=None, vm=0.):
        v = np.asarray(v, np.float32)
        nv = len(v)
        c = np.asarray(c, np.float32)
        if c.ndim == 1:
            c = np.broadcast_to(c, (nv, 3)).copy()
        r = np.full(nv, r, np.float32) if np.ndim(r) == 0 else np.asarray(r, np.float32)
        uv = np.zeros((nv, 2), np.float32) if uv is None else np.asarray(uv, np.float32)
        vm = np.full(nv, vm, np.float32) if np.ndim(vm) == 0 else np.asarray(vm, np.float32)
        o = self.n
        self.V.append(v)
        self.F.extend([tuple(int(i) + o for i in q) for q in f])
        self.C.append(c)
        self.R.append(r)
        self.UV.append(uv)
        self.VM.append(vm)
        self.n += nv

    def build(self):
        return (np.concatenate(self.V), self.F, np.concatenate(self.C),
                np.concatenate(self.R), np.concatenate(self.UV), np.concatenate(self.VM))


def _norm(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) + 1e-12)


def _frame(fwd, up=(0., 0., 1.)):
    f = _norm(fwd)
    u = np.asarray(up, float)
    if abs(f @ u) > .96:
        u = np.array((0., 1., 0.))
    s = _norm(np.cross(f, u))
    n = _norm(np.cross(s, f))
    return f, s, n


def tube3d(M, pts, rad, col=(.14, .10, .065), rough=.88, sides=6):
    P = np.asarray(pts, float)
    m = len(P)
    r = np.broadcast_to(np.asarray(rad, float), (m,))
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12
    x = _norm(np.cross(T[0], (0., 0., 1.) if abs(T[0][2]) < .9 else (1., 0., 0.)))
    a = np.arange(sides) * 2 * math.pi / sides
    V, C = [], []
    base = np.asarray(col, float)
    for i in range(m):
        x = _norm(x - T[i] * (x @ T[i]))
        y = np.cross(T[i], x)
        d = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y
        V.append(P[i] + d * r[i])
        k = .80 + .28 * (i / max(1, m - 1))
        C.append(np.broadcast_to(base * k, (sides, 3)))
    F = [(i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j)
         for i in range(m - 1) for j in range(sides)]
    M.add(np.concatenate(V), F, np.concatenate(C), rough, vm=0.)


def _profile(t, shape):
    t = np.clip(t, 0., 1.)
    if shape == 'elliptic':
        w = np.sin(math.pi * t ** .80) ** .84
        tip = np.where(t > .78, (1 - (t - .78) / .22) ** .55, 1.)
        return np.minimum(w, tip * .65 + w * .35)
    if shape == 'obovate':
        return np.sin(math.pi * t ** 1.24) ** .68
    if shape == 'lanceolate':
        return np.sin(math.pi * t ** .68) ** .86
    if shape == 'ovate':
        return np.sin(math.pi * t ** .66) ** .78
    if shape == 'pinnule':
        return np.sin(math.pi * t ** .88) ** .52
    if shape == 'banana':
        return np.sin(math.pi * t ** .76) ** .40
    if shape == 'blade':
        return (1 - t ** 1.35) ** .72 * np.minimum(1., t * 7. + .32)
    return np.sin(math.pi * t ** .8) ** .85


VEIN_ID = dict(none=0., pinnate=1., curvinerved=2., parallel=3., ribbed=4., petal=5.)


def leaf3d(M, origin, fwd, side, length, width, shape='elliptic',
           col_base=(.20, .23, .17), col_mid=(.36, .40, .30), col_tip=(.52, .56, .40),
           col_vein=(.72, .75, .56), rough=.34, nu=11, nv=5, arch=.16, fold=.15, cup=.04,
           wave=0., serrate=0., nteeth=11, veins='pinnate', nveins=7, twist=0., notch=0.,
           petiole=0., pet_col=(.18, .15, .09)):
    """Genuine 3D sculpted leaf blade carrying local leaf UV (u in -1..1, t in 0..1) for pixel-sharp Cycles veins."""
    o = np.asarray(origin, float)
    f = _norm(fwd)
    s = _norm(side - f * (side @ f))
    n = _norm(np.cross(s, f))
    if petiole > 0:
        p1 = o + f * petiole
        tube3d(M, [o, (o + p1) * .5 + n * petiole * .1, p1], [width * .09, width * .065, width * .05], pet_col, .7, 4)
        o = p1
    ts = np.linspace(0., 1., nu)
    ss = np.linspace(-1., 1., nv)
    cb, cm, ct, cv = [np.asarray(x, float) for x in (col_base, col_mid, col_tip, col_vein)]
    V, C, Rr, UV = [], [], [], []
    vm = VEIN_ID.get(veins, 1.)
    for i, t in enumerate(ts):
        w = float(_profile(t, shape)) * width
        if serrate > 0 and .14 < t < .94:
            saw = ((t * nteeth) % 1.) ** .7
            w *= 1. + serrate * (saw - .35)
        along = t * length
        dz_arch = math.sin(math.pi * t) * arch * length - (t ** 2.4) * arch * .55 * length
        tw = twist * (t - .2)
        ctw, stw = math.cos(tw), math.sin(tw)
        si = s * ctw + n * stw
        ni = -s * stw + n * ctw
        base_c = cb + (cm - cb) * min(1., t * 2.) if t < .5 else cm + (ct - cm) * ((t - .5) * 2.)
        for j, u in enumerate(ss):
            au = abs(u)
            y_shift = -notch * length * max(0., (t - .82) / .18) * (1. - au) if notch > 0 else 0.
            dz_fold = fold * au * w + cup * (1 - u * u) * w
            if wave != 0 and au > .4:
                dz_fold += wave * w * math.sin(t * 22. + u * 2.5) * (au - .4)
            midrib = math.exp(-((au / .11) ** 2)) * (1. - .65 * t)
            dz_vein = (-midrib * .035) * width
            edge_shade = 1. - .12 * (au ** 2.4) - .05 * (u < 0)
            col = base_c * edge_shade * (1. - midrib * .35) + cv * (midrib * .35)
            pos = o + f * (along + y_shift) + si * (u * w) + ni * (dz_arch + dz_fold + dz_vein)
            V.append(pos)
            C.append(np.clip(col, 0., 1.))
            Rr.append(rough + .12 * midrib)
            UV.append((.5 + .5 * u, t))
    F = [(i * nv + j, i * nv + j + 1, (i + 1) * nv + j + 1, (i + 1) * nv + j)
         for i in range(nu - 1) for j in range(nv - 1)]
    M.add(V, F, C, Rr, UV, vm)


def maple_leaf3d(M, origin, fwd, side, size, col_a, col_b, col_vein, rough=.45, curl=.12, petiole=.28):
    """5-lobed palmatilobate Platanus x acerifolia leaf with deep sinuses, coarse teeth and 5 palmate ribs."""
    o = np.asarray(origin, float)
    f = _norm(fwd)
    s = _norm(side - f * (side @ f))
    n = _norm(np.cross(s, f))
    if petiole > 0:
        p1 = o + f * (size * petiole)
        tube3d(M, [o, (o + p1) * .5 + n * size * .02, p1], [size * .028, size * .020, size * .018], (.18, .13, .08), .75, 4)
        o = p1
    lobes = [(0., 1.00, .30), (.94, .84, .28), (-.94, .84, .28), (1.88, .54, .26), (-1.88, .54, .26)]
    na, nr = 84, 7
    angs = np.linspace(-math.pi, math.pi, na, endpoint=False)
    rs = np.linspace(0., 1., nr)
    ca, cb, cv = [np.asarray(x, float) for x in (col_a, col_b, col_vein)]
    V, C, Rr, UV = [], [], [], []
    V.append(o); C.append(cv); Rr.append(rough + .15); UV.append((.5, 0.))
    for ir in range(1, nr):
        rf = rs[ir]
        for ia, th in enumerate(angs):
            rmax = .14
            vein = 0.
            nearest_d = 9.
            for la, lh, lw in lobes:
                d = abs((th - la + math.pi) % (2 * math.pi) - math.pi)
                nearest_d = min(nearest_d, d / lw)
                k = math.exp(-((d / lw) ** 2.1))
                rmax = max(rmax, lh * (.38 + .62 * k))
                if d < lw * 1.15:
                    rmax += .075 * lh * (max(0., math.cos(d * 13.5)) ** 2) * (1 - d / (lw * 1.25))
                vein = max(vein, math.exp(-((d / .055) ** 2)) * (1 - .40 * rf))
            dback = abs((th - math.pi + math.pi) % (2 * math.pi) - math.pi)
            rmax *= 1. - .72 * math.exp(-((dback / .42) ** 2))
            rad = rmax * rf * size
            dz = (curl * (rf ** 1.8) * math.sin(th * 2.5 + .6) - .06 * rf * rf - .026 * vein) * size
            pos = o + (f * math.cos(th) + s * math.sin(th)) * rad + n * dz
            col = (ca * (1 - rf) + cb * rf) * (1. - .14 * (rf ** 2.2))
            col = col * (1. - vein * .55) + cv * (vein * .55)
            V.append(pos); C.append(np.clip(col, 0., 1.)); Rr.append(rough + .12 * vein)
            # Map nearest-lobe angle offset into UV.x so the pinnate vein shader paints sub-veins along all 5 lobes!
            UV.append((.5 + .5 * min(1., nearest_d), rf))
    F = []
    for ia in range(na):
        ib = (ia + 1) % na
        F.append((0, 1 + ia, 1 + ib))
        for ir in range(nr - 2):
            a0 = 1 + ir * na + ia; a1 = 1 + ir * na + ib
            b0 = 1 + (ir + 1) * na + ia; b1 = 1 + (ir + 1) * na + ib
            F.append((a0, b0, b1, a1))
    M.add(V, F, C, Rr, UV, 1.)


def trumpet_flower3d(M, origin, axis, size, col_petal=(.66, .65, .64), col_throat=(.88, .70, .24),
                     col_deep=(.26, .20, .16), rough=.52, seed=1):
    """3D tubular/campanulate trumpet flower (Handroanthus / Delonix) with 5 ruffled lobes, golden throat & stamens."""
    o = np.asarray(origin, float)
    ax, e1, e2 = _frame(axis)
    na, nr = 25, 6
    angs = np.linspace(0., 2 * math.pi, na, endpoint=False)
    cp, ct, cd = [np.asarray(x, float) for x in (col_petal, col_throat, col_deep)]
    V, C, Rr, UV = [], [], [], []
    for ir in range(nr):
        t = ir / (nr - 1)
        z = size * (.95 * t - .12 * (t ** 3))
        rbase = size * (.10 + .22 * t + .58 * (t ** 2.3))
        for ia, th in enumerate(angs):
            lobe = math.cos(5. * th + seed)
            flare = max(0., (t - .38) / .62)
            r = rbase * (1. + .28 * flare * lobe + .06 * flare * math.sin(10. * th + seed * 2))
            z_ruff = z + size * (.09 * flare * math.sin(5. * th + .7) - .14 * (flare ** 2) * (1 - .3 * lobe))
            pos = o + ax * z_ruff + (e1 * math.cos(th) + e2 * math.sin(th)) * r
            if t < .48:
                col = cd + (ct - cd) * (t / .48)
            else:
                k = (t - .48) / .52
                col = ct * (1 - k) + cp * k
                col = col * (.90 + .14 * (.5 + .5 * lobe))
            V.append(pos); C.append(np.clip(col, 0., 1.)); Rr.append(rough)
            UV.append((.5 + .5 * lobe, t))
    F = [(ir * na + ia, ir * na + (ia + 1) % na, (ir + 1) * na + (ia + 1) % na, (ir + 1) * na + ia)
         for ir in range(nr - 1) for ia in range(na)]
    cidx = len(V)
    V.append(o); C.append(np.clip(cd, 0., 1.)); Rr.append(rough + .15); UV.append((.5, 0.))
    F += [(cidx, (ia + 1) % na, ia) for ia in range(na)]
    M.add(V, F, C, Rr, UV, 5.)
    for k in range(4):
        a = seed + k * 1.57
        d = e1 * math.cos(a) + e2 * math.sin(a)
        tube3d(M, [o + ax * size * .2, o + ax * size * .55 + d * size * .14, o + ax * size * .82 + d * size * .24],
               [size * .018, size * .014, size * .030], (.92, .72, .22), .45, 4)


def five_petal_flower3d(M, origin, axis, size, col_petal=(.66, .65, .64), col_core=(.92, .72, .20),
                        rough=.52, seed=1):
    """3D 5-petaled cupped blossom (Quaresmeira / Hortensia) with overlapping curved veined petals & stamens."""
    o = np.asarray(origin, float)
    ax, e1, e2 = _frame(axis)
    cp = np.asarray(col_petal, float)
    for k in range(5):
        a = seed + k * 2 * math.pi / 5.
        d = e1 * math.cos(a) + e2 * math.sin(a)
        s = -e1 * math.sin(a) + e2 * math.cos(a)
        fwd = _norm(d * .90 + ax * .42)
        shade = .88 + .18 * ((k * .618) % 1)
        leaf3d(M, o + ax * size * .06, fwd, s, size * .95, size * .46, 'obovate',
               col_base=cp * .58 * shade, col_mid=cp * .88 * shade, col_tip=cp * 1.04 * shade,
               col_vein=cp * 1.08, rough=rough, nu=7, nv=5, arch=.18, fold=-.14, cup=.18, veins='petal')
    for k in range(5):
        a = seed + .3 + k * 1.256
        d = e1 * math.cos(a) + e2 * math.sin(a)
        tube3d(M, [o + ax * size * .08, o + ax * size * .34 + d * size * .18, o + ax * size * .48 + d * size * .26],
               [size * .024, size * .018, size * .044], col_core, .4, 4)


def _organic_twigs(M, rg, n_forks=4):
    """Asymmetric Y-forked organic woody twig entering from lower-left/bottom (never a geometric wheel hub!)."""
    branches = []
    # Main winding stem crossing off-center through the spray
    stem = [np.array((-.18, -.78, -.08)), np.array((-.06, -.34, -.04)),
            np.array((.04, .06, -.01)), np.array((-.04, .46, .02)), np.array((.08, .76, .03))]
    tube3d(M, stem, [.024, .019, .015, .010, .006], (.15, .11, .07), .88, 5)
    branches.append((stem, math.pi * .48))
    # Forked lateral branchlets staggering left & right at irregular nodes
    nodes = [(.18, -.55, 1, .68), (.35, .42, -1, .74), (.54, -.48, 1, .66), (.68, .50, -1, .62), (.82, -.35, 1, .48)]
    for t_s, ang_off, side_s, L in nodes[:n_forks + 1]:
        idx = min(3, int(t_s * 4))
        frac = t_s * 4 - idx
        p0 = stem[idx] * (1 - frac) + stem[idx + 1] * frac
        a = (math.pi * .5 if side_s > 0 else math.pi * .5) + side_s * rg.uniform(.65, 1.35) + ang_off * .25
        d = np.array((math.cos(a), math.sin(a), 0.))
        s = np.array((-d[1], d[0], 0.))
        bend = rg.uniform(-.14, .14)
        pts = [p0, p0 + d * L * .45 + s * bend * .5 + (0, 0, .02), p0 + d * L + s * bend + (0, 0, .04)]
        tube3d(M, pts, [.014, .009, .005], (.17, .12, .075), .88, 4)
        branches.append((pts, a))
        # Secondary fork off lateral
        sa = a + (-side_s) * rg.uniform(.50, .85)
        sd = np.array((math.cos(sa), math.sin(sa), 0.))
        sp = [pts[1], pts[1] + sd * (L * .48) + (0, 0, .03)]
        tube3d(M, sp, [.009, .004], (.18, .13, .08), .88, 4)
        branches.append((sp, sa))
    return branches


# ------------------------------------------------------------------ 14 botanical tile builders
def build_broad():
    """Oiti (Licania tomentosa) & tropical broadleaf spray: organic Y-forked twig + 76 glossy 3D veined leaves."""
    M, rg = MeshAcc(), np.random.default_rng(101)
    branches = _organic_twigs(M, rg, 5)
    leaves = []
    for pts, ang in branches:
        for t in np.linspace(.16, 1.0, 6):
            idx = min(len(pts) - 2, int(t * (len(pts) - 1)))
            frac = t * (len(pts) - 1) - idx
            p = pts[idx] * (1 - frac) + pts[idx + 1] * frac
            for side_s in (-1, 1):
                la = ang + (rg.uniform(-.18, .18) if t > .92 and side_s > 0 else side_s * rg.uniform(.38, 1.12))
                rdist = math.hypot(p[0], p[1])
                if rdist > .74:
                    continue
                z = .02 + .20 * (1. - rdist) + rg.uniform(-.04, .06)
                leaves.append((z, p, la, rdist))
    # Lush overlapping central shoots so no bare center exists
    for i in range(32):
        r = .48 * math.sqrt(rg.random())
        a = rg.random() * 6.283
        p = np.array((r * math.cos(a), r * math.sin(a), 0.))
        leaves.append((rg.uniform(.04, .24), p, a + rg.normal(0, .6), r))

    for z, p, la, rdist in sorted(leaves, key=lambda x: x[0]):
        fl = rg.uniform(.22, .33) * (1.06 - .18 * rdist)
        fw = fl * rg.uniform(.28, .36)
        pitch = rg.uniform(-.14, .24)
        fwd = np.array((math.cos(la) * math.cos(pitch), math.sin(la) * math.cos(pitch), math.sin(pitch)))
        side = np.array((-math.sin(la), math.cos(la), rg.uniform(-.22, .22)))
        young = (z > .18 and rg.random() < .18)
        v = rg.uniform(.72, 1.08) * (.76 + .34 * (z / .24))
        cb = np.array((.18, .21, .15)) * v
        cm = np.array((.34, .39, .29)) * v
        ct = np.array((.50, .55, .40)) * v
        if young:
            cb, cm, ct = np.array((.42, .47, .36)), np.array((.58, .64, .48)), np.array((.74, .78, .60))
        cv = np.clip(ct * 1.24, 0., 1.)
        pos = np.array((p[0], p[1], z))
        if math.hypot(pos[0] + fwd[0] * fl, pos[1] + fwd[1] * fl) > .94:
            fl *= .80
        leaf3d(M, pos, fwd, side, fl, fw, 'elliptic', cb, cm, ct, cv,
               rough=.30 if not young else .44, nu=10, nv=5, arch=rg.uniform(.10, .22),
               fold=rg.uniform(.12, .20), cup=.04, wave=rg.uniform(-.04, .04), veins='pinnate', nveins=8,
               twist=rg.uniform(-.22, .22), petiole=.024)
    return M


def build_frond():
    """Cocos nucifera coconut palm frond: base at -Y (v=1), tip at +Y (v=0).
    Grooved yellow-green rachis + 54 pairs of reduplicate inverted-V pleated linear-lanceolate leaflets."""
    M, rg = MeshAcc(), np.random.default_rng(102)
    ry = np.linspace(-.97, .95, 22)
    rx = .012 * np.sin(ry * 2.1)
    rz = .045 * np.sin(math.pi * (ry + .97) / 1.92) + .02
    rpts = np.c_[rx, ry, rz]
    rrad = .026 * (1. - .86 * np.linspace(0., 1., 22) ** .78)
    tube3d(M, rpts, rrad, (.46, .45, .25), .48, 7)

    n = 54
    for i in range(n):
        t = i / (n - 1)
        y = -.94 + 1.84 * t
        x0 = float(np.interp(y, ry, rx))
        z0 = float(np.interp(y, ry, rz))
        env = math.sin(math.pi * min(1., t * .88 + .13)) ** .66 * (1.03 - .34 * t)
        lbase = .86 * env
        for s in (-1, 1):
            if rg.random() < .025 and .15 < t < .85:
                continue
            ang = math.pi / 2. - s * (1.26 - .70 * (t ** .92)) + rg.normal(0, .022)
            l = lbase * rg.uniform(.93, 1.05)
            w = .024 * (1. - .38 * t) * rg.uniform(.9, 1.08)
            fwd = np.array((math.cos(ang), math.sin(ang), rg.uniform(-.04, .06)))
            side = np.array((-math.sin(ang), math.cos(ang), 0.))
            v = rg.uniform(.80, 1.12) * (.86 + .20 * t)
            cb = np.array((.24, .28, .19)) * v
            cm = np.array((.42, .47, .33)) * v
            ct = np.array((.62, .66, .45)) * v
            cv = np.clip(np.array((.74, .78, .52)) * v, 0., 1.)
            tipx = x0 + fwd[0] * l; tipy = y + fwd[1] * l
            if abs(tipx) > .94:
                l *= (.94 - abs(x0)) / max(1e-4, abs(tipx - x0))
            if tipy > .95:
                l *= (.95 - y) / max(1e-4, tipy - y)
            leaf3d(M, (x0, y, z0), fwd, side, l, w, 'blade', cb, cm, ct, cv,
                   rough=.30, nu=9, nv=5, arch=.14, fold=-.38, cup=0., veins='ribbed',
                   twist=s * rg.uniform(.05, .18))
    return M


def build_bloom():
    """Quaresmeira (Pleroma) / Hortensia (Hydrangea) blossom cluster:
    32 3D 5-petaled cupped flowers with golden stamen cores & curvinerved background leaves."""
    M, rg = MeshAcc(), np.random.default_rng(103)
    _organic_twigs(M, rg, 3)
    for i in range(30):
        r = .66 * math.sqrt((i + .5) / 30.)
        a = i * 2.39996 + rg.uniform(-.2, .2)
        p = np.array((r * math.cos(a), r * math.sin(a), -.03 + rg.uniform(-.02, .03)))
        fwd = np.array((math.cos(a), math.sin(a), .15))
        side = np.array((-math.sin(a), math.cos(a), 0.))
        fl = rg.uniform(.18, .26)
        leaf3d(M, p, fwd, side, fl, fl * .35, 'elliptic',
               (.14, .18, .12), (.24, .29, .20), (.34, .39, .27), (.48, .54, .38),
               rough=.42, nu=7, nv=5, arch=.12, fold=.12, veins='curvinerved')
    for i in range(34):
        r = .70 * math.sqrt((i + .4) / 34.)
        a = i * 2.39996 + rg.normal(0, .15)
        z = .04 + .16 * (1. - r / .75) + rg.uniform(-.03, .05)
        p = np.array((r * math.cos(a), r * math.sin(a), z))
        tilt = np.array((r * math.cos(a) * .48 + rg.normal(0, .2), r * math.sin(a) * .48 + rg.normal(0, .2), 1.))
        sz = rg.uniform(.135, .205) * (1.05 - .22 * r)
        v = rg.uniform(.86, 1.06) * (.85 + .18 * (z / .22))
        five_petal_flower3d(M, p, tilt, sz, col_petal=np.clip(np.array((.68, .67, .66)) * v, 0, 1),
                            col_core=(.92, .72, .20), rough=.52, seed=i * 1.7)
    return M


def build_grass():
    """3D sculpted wild grass & restinga clump: 96 curved V-folded blades."""
    M, rg = MeshAcc(), np.random.default_rng(104)
    for i in range(96):
        x = rg.uniform(-.82, .82)
        h = rg.uniform(.82, 1.84) * (1. - .35 * abs(x))
        lean = rg.normal(0, .18) + x * .38
        w = rg.uniform(.017, .035)
        z0 = rg.uniform(-.08, .08)
        fwd = _norm((lean * .42, 1., rg.uniform(-.08, .12)))
        side = np.array((1., -lean * .3, rg.uniform(-.25, .25)))
        v = rg.uniform(.68, 1.08)
        cb = np.array((.18, .21, .13)) * v
        cm = np.array((.38, .43, .28)) * v
        ct = np.array((.62, .66, .44)) * v
        leaf3d(M, (x, -.98, z0), fwd, side, min(h, 1.90), w, 'blade', cb, cm, ct, ct * 1.15,
               rough=.44, nu=9, nv=5, arch=rg.uniform(.10, .26) * (1 if lean >= 0 else -1),
               fold=.35, cup=0., veins='ribbed', twist=rg.uniform(-.35, .35))
    return M


def build_bipinnate():
    """Delonix regia (Flamboyant) / Cenostigma (Sibipiruna) / Libidibia (Pau-ferro) / Mimosa (Jurema):
    Doubly-compound feathery foliage with slender rachises, 10 pairs of pinnae, and ~1,600 sculpted tiny 3D leaflets!"""
    M, rg = MeshAcc(), np.random.default_rng(105)
    for k in range(6):
        a = k * 2 * math.pi / 6. + rg.uniform(-.18, .18)
        d = np.array((math.cos(a), math.sin(a), 0.))
        s = np.array((-d[1], d[0], 0.))
        fl = rg.uniform(.74, .86)
        z0 = .02 + .03 * (k % 3)
        bend = rg.uniform(-.10, .10)
        rpts = [np.array((0., 0., z0 - .02)),
                d * fl * .35 + s * bend * .5 + (0, 0, z0 + .02),
                d * fl * .72 + s * bend + (0, 0, z0 + .03),
                d * fl + s * bend * .7 + (0, 0, z0 + .01)]
        tube3d(M, rpts, [.010, .007, .005, .003], (.22, .25, .15), .65, 4)
        npin = 10
        for j in range(npin):
            t = .16 + .80 * j / (npin - 1)
            idx = min(2, int(t * 3)); frac = t * 3 - idx
            p0 = rpts[idx] * (1 - frac) + rpts[idx + 1] * frac
            plen = .28 * math.sin(math.pi * (t * .85 + .14)) ** .65 * rg.uniform(.9, 1.08)
            for ps in (-1, 1):
                pa = a + ps * (1.16 - .36 * t) + rg.normal(0, .05)
                pd = np.array((math.cos(pa), math.sin(pa), rg.uniform(-.04, .06)))
                if math.hypot(p0[0] + pd[0] * plen, p0[1] + pd[1] * plen) > .94:
                    plen *= .76
                tube3d(M, [p0, p0 + pd * plen], [.004, .002], (.26, .30, .18), .65, 3)
                nleaf = 11
                for q in range(nleaf):
                    qt = .10 + .86 * q / (nleaf - 1)
                    lp = p0 + pd * (plen * qt)
                    ll = .044 * (1. - .30 * qt) * rg.uniform(.9, 1.1)
                    lw = .016
                    for ls in (-1, 1):
                        la = pa + ls * (1.22 - .25 * qt)
                        lfwd = np.array((math.cos(la), math.sin(la), .18 + rg.uniform(-.08, .12)))
                        lsd = np.array((-math.sin(la), math.cos(la), 0.))
                        v = rg.uniform(.78, 1.12) * (.84 + .22 * t)
                        leaf3d(M, lp, lfwd, lsd, ll, lw, 'pinnule',
                               np.array((.24, .28, .18)) * v, np.array((.42, .47, .31)) * v,
                               np.array((.58, .64, .42)) * v, np.array((.68, .72, .48)) * v,
                               rough=.46, nu=4, nv=3, arch=.08, fold=.14, veins='ribbed')
    for k in range(2):
        a = .52 + k * 3.14
        d = np.array((math.cos(a), math.sin(a), 0.))
        rpts = [d * -.22 + (0, 0, .09), np.array((0, 0, .12)), d * .38 + (0, 0, .11)]
        tube3d(M, rpts, [.008, .006, .003], (.24, .27, .16), .65, 4)
        for j in range(7):
            t = .12 + .82 * j / 6.
            p0 = rpts[0] * (1 - t) + rpts[2] * t
            plen = .22 * math.sin(math.pi * (t * .8 + .15)) ** .6
            for ps in (-1, 1):
                pa = a + ps * 1.15
                pd = np.array((math.cos(pa), math.sin(pa), .04))
                for q in range(8):
                    qt = .12 + .82 * q / 7.
                    lp = p0 + pd * (plen * qt)
                    for ls in (-1, 1):
                        la = pa + ls * 1.2
                        v = rg.uniform(.86, 1.12)
                        leaf3d(M, lp, (math.cos(la), math.sin(la), .15), (-math.sin(la), math.cos(la), 0.),
                               .042, .016, 'pinnule', np.array((.28, .32, .21)) * v, np.array((.48, .53, .36)) * v,
                               np.array((.64, .69, .48)) * v, np.array((.72, .76, .52)) * v,
                               rough=.44, nu=4, nv=3, arch=.08, fold=.14, veins='ribbed')
    return M


def build_palmate():
    """Handroanthus (Ipe amarelo/roxo), Ceiba pentandra (Samauma), Caryocar (Pequizeiro/Cerrado):
    Organic forked woody shoot bearing 13 unmistakable 5-to-7-foliolate digitate (palmate) leaves!"""
    M, rg = MeshAcc(), np.random.default_rng(106)
    branches = _organic_twigs(M, rg, 4)
    hubs = []
    for pts, ang in branches:
        for t in (.48, .96):
            idx = min(len(pts) - 2, int(t * (len(pts) - 1)))
            frac = t * (len(pts) - 1) - idx
            p = pts[idx] * (1 - frac) + pts[idx + 1] * frac
            r = math.hypot(p[0], p[1])
            if r < .62:
                z = .04 + .16 * (1. - r / .70) + rg.uniform(-.02, .04)
                hubs.append((np.array((p[0], p[1], z)), ang + rg.normal(0, .35), z, .96 if r > .25 else .86))
    for k in range(3):
        a = k * 2.1 + .3
        p = np.array((.16 * math.cos(a), .16 * math.sin(a), .18 + .03 * k))
        hubs.append((p, a, p[2], .88))

    for p, ang, z, sc in sorted(hubs, key=lambda x: x[2]):
        nfol = 5 if rg.random() < .72 else 7
        span = 2.55 if nfol == 5 else 2.95
        v_cluster = rg.uniform(.80, 1.08) * (.80 + .26 * (z / .24))
        for j in range(nfol):
            rel = (j / (nfol - 1) - .5) * 2.
            la = ang + rel * (span * .5) + rg.normal(0, .05)
            l = (.36 - .12 * (rel ** 2)) * sc * rg.uniform(.92, 1.08)
            w = l * rg.uniform(.21, .27)  # authentic slender elliptic-lanceolate Handroanthus/Ceiba leaflet ratio!
            pitch = rg.uniform(-.10, .20)
            fwd = np.array((math.cos(la) * math.cos(pitch), math.sin(la) * math.cos(pitch), math.sin(pitch)))
            side = np.array((-math.sin(la), math.cos(la), rg.uniform(-.15, .15)))
            tipx, tipy = p[0] + fwd[0] * l, p[1] + fwd[1] * l
            rm = max(abs(tipx), abs(tipy))
            if rm > .93:
                l *= (.93 - max(abs(p[0]), abs(p[1]))) / max(1e-4, rm - max(abs(p[0]), abs(p[1])))
            v = v_cluster * rg.uniform(.90, 1.08)
            leaf3d(M, p, fwd, side, l, w, 'elliptic',
                   np.array((.18, .22, .15)) * v, np.array((.36, .41, .29)) * v,
                   np.array((.54, .58, .42)) * v, np.array((.74, .78, .56)) * v,
                   rough=.38, nu=10, nv=5, arch=.16, fold=.16, cup=.03,
                   serrate=.08, nteeth=11, veins='pinnate', nveins=8, twist=rg.uniform(-.16, .16))
    return M


def build_banana():
    """Musa x paradisiaca (Bananeira): base at -Y (v=1), tip at +Y (v=0).
    Broad oblong glossy waxy blade joined seamlessly to a stout midrib, dense pixel-sharp parallel lateral veins,
    and organic varied-depth wind-torn ragged splits!"""
    M, rg = MeshAcc(), np.random.default_rng(107)
    ry = np.linspace(-.98, .91, 26)
    rz = .045 * np.sin(math.pi * (ry + .98) / 1.89) + .022
    rpts = np.c_[np.zeros_like(ry), ry, rz]
    rrad = .042 * (1. - .86 * np.linspace(0., 1., 26) ** .72)
    tube3d(M, rpts, rrad, (.54, .60, .28), .28, 8)

    y0, y1 = -.82, .92
    for s in (-1, 1):
        # Organic asymmetric splits with varied tear depth (0.12 = deep near-midrib tear, 0.45 = partial edge tear!)
        raw = [(-0.56, .14), (-0.26, .32), (0.04, .10), (0.36, .40), (0.62, .18)] if s < 0 else [
               (-0.62, .28), (-0.30, .12), (0.02, .38), (0.28, .14), (0.55, .24)]
        splits = [(y0, 0.)] + [(q + rg.uniform(-.025, .025), dep) for q, dep in raw] + [(y1, 0.)]
        for idx in range(len(splits) - 1):
            ya, dep_a = splits[idx]
            yb, dep_b = splits[idx + 1]
            ny = max(7, int((yb - ya) * 32))
            nx = 12
            us = np.linspace(0., 1., nx)
            ys = np.linspace(ya, yb, ny)
            flap_curl = rg.uniform(-.045, .045)
            flap_droop = rg.uniform(.018, .052)
            v_seg = rg.uniform(.90, 1.07)
            V, C, Rr, UV = [], [], [], []
            for iy, y in enumerate(ys):
                tnorm = np.clip((y - y0) / (y1 - y0), 0., 1.)
                wmax = .74 * (math.sin(math.pi * (tnorm ** .74)) ** .40)
                if tnorm > .88:
                    wmax *= (1. - ((tnorm - .88) / .12) ** 1.4) ** .45
                z_mid = float(np.interp(y, ry, rz))
                edge_frac = iy / max(1, ny - 1)
                for ix, u in enumerate(us):
                    y_torn = y
                    # Tear opens smoothly past dep_a / dep_b toward outer edge, ZERO gap near midrib (u=0)!
                    if idx > 0 and edge_frac < .18 and u > dep_a:
                        t_open = (u - dep_a) / max(.1, 1. - dep_a)
                        y_torn += .019 * t_open * (1. - edge_frac / .18)
                    if idx < len(splits) - 2 and edge_frac > .82 and u > dep_b:
                        t_open = (u - dep_b) / max(.1, 1. - dep_b)
                        y_torn -= .019 * t_open * ((edge_frac - .82) / .18)
                    # Start inside the midrib (x = 0) so blade fuses seamlessly with ZERO vertical seam!
                    x = s * (u * wmax)
                    dz = z_mid + .042 * u - flap_droop * (u ** 2.1) + flap_curl * (edge_frac - .5) * max(0., u - .2)
                    base_c = np.array((.52, .58, .30)) * (1. - min(1., u * 3.2)) + np.array((.32, .39, .24)) * min(1., u * 3.2)
                    torn_rim = ((idx > 0 and edge_frac < .06 and u > dep_a + .05) or
                                (idx < len(splits) - 2 and edge_frac > .94 and u > dep_b + .05))
                    col = base_c * v_seg * (1. - .14 * (u ** 2.2))
                    if torn_rim:
                        col *= np.array((.62, .56, .38))
                    V.append((x, y_torn, dz)); C.append(np.clip(col, 0., 1.)); Rr.append(.24)
                    # UV.x = lateral distance from midrib, UV.y = longitudinal coordinate for 75 crisp parallel veins!
                    UV.append((.5 + .5 * s * u, (y_torn - y0) / (y1 - y0)))
            F = [(iy * nx + ix, iy * nx + ix + 1, (iy + 1) * nx + ix + 1, (iy + 1) * nx + ix)
                 for iy in range(ny - 1) for ix in range(nx - 1)]
            M.add(V, F, C, Rr, UV, 3.)
    return M


def build_fanpalm():
    """Mauritia flexuosa (Buriti), Copernicia prunifera (Carnauba), Copernicia alba (Caranda):
    Seamless 360-degree circular costapalmate pleated fan leaf with 58 deeply V-folded radiating lance segments!"""
    M, rg = MeshAcc(), np.random.default_rng(108)
    cx, cy = 0., -.04
    tube3d(M, [(cx, cy - .36, -.05), (cx, cy - .14, -.01), (cx, cy, .032), (cx, cy + .14, .012)],
           [.036, .032, .042, .014], (.48, .47, .28), .52, 6)
    nseg = 58
    for i in range(nseg):
        a = i * 2 * math.pi / nseg + rg.normal(0, .007)
        rad = (.88 + .07 * math.sin(a)) * rg.uniform(.91, 1.04)
        ang_w = (math.pi / nseg) * 1.24
        d = np.array((math.cos(a), math.sin(a), 0.))
        s = np.array((-d[1], d[0], 0.))
        v_s = rg.uniform(.82, 1.12)
        nr = 9
        V, C, Rr, UV = [], [], [], []
        droop = rg.uniform(.04, .12)
        for ir in range(nr):
            t = ir / (nr - 1)
            r = t * rad  # starts at r=0 right inside hastula -> ZERO central gap!
            hw = max(.008, r * ang_w * (1.08 if t < .42 else max(.04, (1. - ((t - .42) / .58) ** 1.15))))
            z_base = .02 + .06 * math.sin(math.pi * t * .75) - droop * (t ** 2.3)
            pleat_h = .036 * math.sin(math.pi * min(1., t * 1.15))
            for k, (uu, dzp) in enumerate(((-1., -pleat_h), (0., pleat_h), (1., -pleat_h))):
                pos = np.array((cx, cy, 0.)) + d * r + s * (uu * hw) + np.array((0., 0., z_base + dzp))
                if k == 1:
                    col = np.array((.64, .68, .46)) * v_s * (.84 + .22 * t)
                else:
                    col = np.array((.26, .31, .21)) * v_s * (.80 + .26 * t)
                V.append(pos); C.append(np.clip(col, 0., 1.)); Rr.append(.34 if k == 1 else .42)
                UV.append((.5 + .5 * uu, t))
        F = [(ir * 3 + k, ir * 3 + k + 1, (ir + 1) * 3 + k + 1, (ir + 1) * 3 + k)
             for ir in range(nr - 1) for k in range(2)]
        M.add(V, F, C, Rr, UV, 4.)
    return M


def build_lanceolate():
    """Mangifera indica (Mangueira), Ficus insipida (Figueira), Pleroma granulosum (Quaresmeira):
    Organic Y-forked twig radiating 58 long slender glossy lanceolate leaves with curvinerved & pinnate veins."""
    M, rg = MeshAcc(), np.random.default_rng(109)
    branches = _organic_twigs(M, rg, 5)
    specs = []
    for pts, ang in branches:
        for t in (.25, .58, .94):
            idx = min(len(pts) - 2, int(t * (len(pts) - 1)))
            frac = t * (len(pts) - 1) - idx
            p = pts[idx] * (1 - frac) + pts[idx + 1] * frac
            r = math.hypot(p[0], p[1])
            if r > .66:
                continue
            for q in range(3):
                la = ang + (q - 1) * .68 + rg.normal(0, .18)
                z = .02 + .18 * (1. - r / .70) + rg.uniform(-.03, .05)
                specs.append((z, p, la))
    for i in range(18):
        r = .36 * math.sqrt(rg.random())
        a = i * 2.39996
        specs.append((rg.uniform(.08, .24), np.array((r * math.cos(a), r * math.sin(a), 0.)), a + rg.normal(0, .4)))

    for z, p, la in sorted(specs, key=lambda x: x[0]):
        fl = rg.uniform(.34, .48)
        fw = fl * rg.uniform(.16, .22)
        pitch = rg.uniform(-.14, .22)
        fwd = np.array((math.cos(la) * math.cos(pitch), math.sin(la) * math.cos(pitch), math.sin(pitch)))
        side = np.array((-math.sin(la), math.cos(la), rg.uniform(-.2, .2)))
        pos = np.array((p[0], p[1], z))
        tipr = math.hypot(pos[0] + fwd[0] * fl, pos[1] + fwd[1] * fl)
        if tipr > .94:
            fl *= (.94 - math.hypot(pos[0], pos[1])) / max(1e-4, tipr - math.hypot(pos[0], pos[1]))
        v = rg.uniform(.76, 1.08) * (.78 + .30 * (z / .24))
        leaf3d(M, pos, fwd, side, fl, fw, 'lanceolate',
               np.array((.17, .21, .14)) * v, np.array((.34, .39, .28)) * v,
               np.array((.52, .57, .40)) * v, np.array((.74, .78, .56)) * v,
               rough=.26, nu=12, nv=5, arch=rg.uniform(.14, .26), fold=.16, cup=.03,
               wave=rg.uniform(.05, .10), veins='curvinerved' if rg.random() < .35 else 'pinnate', nveins=9,
               twist=rg.uniform(-.24, .24), petiole=.028)
    return M


def build_maple():
    """Platanus x acerifolia (Platano de Nova Neblina):
    Organic Y-forked twig with 18 unmistakable 5-lobed palmatilobate coarsely toothed plane leaves!"""
    M, rg = MeshAcc(), np.random.default_rng(110)
    _organic_twigs(M, rg, 4)
    placed = []
    for i in range(20):
        r = .54 * math.sqrt((i + .25) / 20.)
        a = i * 2.39996 + rg.normal(0, .14)
        z = .02 + .18 * (1. - r / .62) + rg.uniform(-.02, .04)
        placed.append((z, np.array((r * math.cos(a), r * math.sin(a), z)), a + rg.normal(0, .35), rg.uniform(.28, .39)))
    for z, p, a, sz in sorted(placed, key=lambda x: x[0]):
        if math.hypot(p[0], p[1]) + sz * 1.15 > .94:
            sz = max(.22, (.94 - math.hypot(p[0], p[1])) / 1.15)
        fwd = np.array((math.cos(a), math.sin(a), rg.uniform(-.12, .18)))
        side = np.array((-math.sin(a), math.cos(a), rg.uniform(-.18, .18)))
        v = rg.uniform(.78, 1.08) * (.80 + .26 * (z / .22))
        maple_leaf3d(M, p, fwd, side, sz,
                     np.array((.28, .25, .17)) * v, np.array((.58, .52, .34)) * v,
                     np.array((.78, .74, .50)) * v, rough=.46, curl=rg.uniform(.08, .18), petiole=.20)
    return M


def build_cypress():
    """Cupressus sempervirens (Cipreste-italiano): base at -Y (v=1), pointed spire tip at +Y (v=0).
    Lush dense overlapping fastigiate ascending conifer plumes tapering cleanly to a fine tip."""
    M, rg = MeshAcc(), np.random.default_rng(111)
    tube3d(M, [(0, -.95, -.08), (0, 0, -.06), (0, .82, -.03)], [.022, .013, .003], (.15, .11, .07), .9, 5)
    # 78 lush overlapping ascending conifer scale-sprays tapering cleanly to a pointed flame spire!
    for i in range(78):
        t = (i + .4) / 78.
        y = -.92 + 1.50 * t
        env = math.sin(math.pi * min(1., t * .82 + .18)) ** .62 * (1.06 - .72 * t)
        s_side = -1 if i % 2 else 1
        center_fill = (i % 3 == 0)
        x0 = (rg.uniform(-.10, .10) if center_fill else s_side * rg.uniform(.05, .32)) * env
        z0 = rg.uniform(.01, .16) if center_fill else rg.uniform(-.04, .12)
        ang = math.pi / 2. - (rg.uniform(-.16, .16) if center_fill else s_side * rg.uniform(.14, .50) * (1. - .45 * t))
        pl = rg.uniform(.26, .46) * (1. - .52 * t)
        d = np.array((math.cos(ang), math.sin(ang), rg.uniform(-.04, .10)))
        tube3d(M, [(x0, y, z0), (x0 + d[0] * pl, y + d[1] * pl, z0 + d[2] * pl)], [.007, .002], (.16, .18, .11), .82, 4)
        for j in range(10):
            qt = j / 9.
            bp = np.array((x0, y, z0)) + d * (pl * qt)
            for ss in (-1, 1):
                ba = ang + ss * rg.uniform(.16, .42)
                bl = rg.uniform(.10, .20) * (1. - .48 * qt) * (1. - .35 * t)
                bfwd = np.array((math.cos(ba), math.sin(ba), rg.uniform(-.04, .08)))
                bside = np.array((-math.sin(ba), math.cos(ba), 0.))
                v = rg.uniform(.70, 1.14) * (.82 + .24 * qt) * (1.06 if center_fill else .94)
                leaf3d(M, bp, bfwd, bside, bl, .026 * (1. - .30 * qt), 'blade',
                       np.array((.17, .24, .17)) * v, np.array((.34, .42, .30)) * v,
                       np.array((.52, .60, .42)) * v, np.array((.62, .70, .50)) * v,
                       rough=.56, nu=5, nv=3, arch=.07, fold=.28, serrate=.26, nteeth=6, veins='ribbed')
    # Fine pointed terminal leader shoot reaching y=+0.92 cleanly inside the tile frame!
    for j in range(12):
        qt = j / 11.
        bp = np.array((0., .54 + .32 * qt, .06))
        for ss in (-1, 1):
            ba = math.pi / 2. + ss * (.24 * (1. - .6 * qt))
            bl = .13 * (1. - .55 * qt)
            bfwd = np.array((math.cos(ba), math.sin(ba), .04))
            bside = np.array((-math.sin(ba), math.cos(ba), 0.))
            v = .92 + .18 * qt
            leaf3d(M, bp, bfwd, bside, bl, .020 * (1. - .4 * qt), 'blade',
                   np.array((.19, .26, .18)) * v, np.array((.36, .45, .32)) * v,
                   np.array((.55, .64, .44)) * v, np.array((.65, .72, .52)) * v,
                   rough=.54, nu=4, nv=3, arch=.05, fold=.25, veins='ribbed')
    return M


def build_droopfrond():
    """Roystonea oleracea (Palmeira-imperial), Euterpe oleracea (Acai/Jucara), Dypsis lutescens (Areca):
    Base at -Y (v=1), tip at +Y (v=0). Graceful slender rachis with 60 pairs of delicate pendulous ribbon leaflets."""
    M, rg = MeshAcc(), np.random.default_rng(112)
    ry = np.linspace(-.97, .95, 22)
    rx = .014 * np.sin(ry * 2.4)
    rz = .04 * np.sin(math.pi * (ry + .97) / 1.92) + .02
    rpts = np.c_[rx, ry, rz]
    rrad = .020 * (1. - .86 * np.linspace(0., 1., 22) ** .78)
    tube3d(M, rpts, rrad, (.46, .50, .26), .42, 6)

    n = 60
    for i in range(n):
        t = i / (n - 1)
        y = -.94 + 1.85 * t
        x0 = float(np.interp(y, ry, rx))
        z0 = float(np.interp(y, ry, rz))
        env = math.sin(math.pi * min(1., t * .86 + .14)) ** .62 * (1.04 - .38 * t)
        lbase = .82 * env
        for s in (-1, 1):
            plane_z = .12 if (i % 2 == 0) else -.06
            ang = math.pi / 2. - s * (1.36 - .64 * (t ** .9)) + rg.normal(0, .035)
            l = lbase * rg.uniform(.90, 1.08)
            w = .0175 * (1. - .35 * t) * rg.uniform(.88, 1.08)
            fwd = _norm((math.cos(ang), math.sin(ang), plane_z + rg.uniform(-.04, .05)))
            side = np.array((-math.sin(ang), math.cos(ang), .12 * s * (1 if i % 2 else -1)))
            tipx, tipy = x0 + fwd[0] * l, y + fwd[1] * l
            if abs(tipx) > .94:
                l *= (.94 - abs(x0)) / max(1e-4, abs(tipx - x0))
            if tipy > .95:
                l *= (.95 - y) / max(1e-4, tipy - y)
            v = rg.uniform(.80, 1.14) * (.84 + .22 * t)
            leaf3d(M, (x0, y, z0), fwd, side, l, w, 'blade',
                   np.array((.22, .28, .18)) * v, np.array((.42, .48, .32)) * v,
                   np.array((.64, .70, .46)) * v, np.array((.76, .80, .54)) * v,
                   rough=.28, nu=9, nv=5, arch=.22, fold=-.30, veins='ribbed', twist=s * .22)
    return M


def build_trumpet():
    """Handroanthus (Ipe amarelo & roxo) & Delonix regia (Flamboyant):
    Lush 3D globose panicle of 34 sculpted tubular trumpet flowers with ruffled petals, golden throats & stamens!"""
    M, rg = MeshAcc(), np.random.default_rng(113)
    _organic_twigs(M, rg, 3)
    for i in range(34):
        r = .68 * math.sqrt((i + .35) / 34.)
        a = i * 2.39996 + rg.normal(0, .12)
        z = .02 + .18 * (1. - r / .74) + rg.uniform(-.03, .05)
        p = np.array((r * math.cos(a), r * math.sin(a), z))
        out_tilt = r * 1.05
        ax = np.array((math.cos(a) * out_tilt + rg.normal(0, .18), math.sin(a) * out_tilt + rg.normal(0, .18), 1.0))
        sz = rg.uniform(.17, .24) * (1.06 - .18 * r)
        v = rg.uniform(.86, 1.06) * (.86 + .18 * (z / .22))
        trumpet_flower3d(M, p, ax, sz,
                         col_petal=np.clip(np.array((.68, .67, .65)) * v, 0, 1),
                         col_throat=np.clip(np.array((.92, .72, .22)) * v, 0, 1),
                         col_deep=np.clip(np.array((.26, .20, .15)) * v, 0, 1),
                         rough=.50, seed=i * 1.37)
    return M


def build_obovate():
    """Anacardium occidentale (Cajueiro), Rhizophora mangle (Mangue), Sarcomphalus joazeiro (Juazeiro), Malus (Macieira):
    Organic forked woody twig with staggered glossy obovate/emarginate leaf rosettes & bold pinnate veins!"""
    M, rg = MeshAcc(), np.random.default_rng(114)
    branches = _organic_twigs(M, rg, 5)
    rosettes = []
    for pts, ang in branches:
        for t in (.42, .96):
            idx = min(len(pts) - 2, int(t * (len(pts) - 1)))
            frac = t * (len(pts) - 1) - idx
            p = pts[idx] * (1 - frac) + pts[idx + 1] * frac
            r = math.hypot(p[0], p[1])
            if r < .62:
                z = .02 + .18 * (1. - r / .68) + rg.uniform(-.03, .05)
                rosettes.append((np.array((p[0], p[1], z)), ang + rg.normal(0, .35), z, rg.uniform(.84, 1.08)))

    for p, ang, z, sc in sorted(rosettes, key=lambda x: x[2]):
        n_l = rg.integers(5, 8)
        for j in range(n_l):
            la = ang + j * 2 * math.pi / n_l + rg.normal(0, .24)
            fl = rg.uniform(.24, .34) * sc
            fw = fl * rg.uniform(.33, .42)
            pitch = rg.uniform(-.10, .24)
            fwd = np.array((math.cos(la) * math.cos(pitch), math.sin(la) * math.cos(pitch), math.sin(pitch)))
            side = np.array((-math.sin(la), math.cos(la), rg.uniform(-.22, .22)))
            tipr = math.hypot(p[0] + fwd[0] * fl, p[1] + fwd[1] * fl)
            if tipr > .93:
                fl *= (.93 - math.hypot(p[0], p[1])) / max(1e-4, tipr - math.hypot(p[0], p[1]))
            v = rg.uniform(.76, 1.08) * (.78 + .30 * (z / .24))
            leaf3d(M, p + (0, 0, rg.uniform(-.02, .03)), fwd, side, fl, fw, 'obovate',
                   np.array((.18, .22, .15)) * v, np.array((.35, .40, .29)) * v,
                   np.array((.52, .57, .40)) * v, np.array((.76, .79, .58)) * v,
                   rough=.28, nu=10, nv=5, arch=.15, fold=.16, cup=.04,
                   veins='pinnate', nveins=8, notch=.055, twist=rg.uniform(-.20, .20), petiole=.025)
    return M


TILES_SPEC = {
    'broad':      (build_broad,      (0, 0)),
    'frond':      (build_frond,      (1, 0)),
    'bloom':      (build_bloom,      (0, 1)),
    'grass':      (build_grass,      (1, 1)),
    'bipinnate':  (build_bipinnate,  (2, 0)),
    'palmate':    (build_palmate,    (3, 0)),
    'banana':     (build_banana,     (2, 1)),
    'fanpalm':    (build_fanpalm,    (3, 1)),
    'lanceolate': (build_lanceolate, (2, 2)),
    'maple':      (build_maple,      (3, 2)),
    'cypress':    (build_cypress,    (2, 3)),
    'droopfrond': (build_droopfrond, (3, 3)),
    'trumpet':    (build_trumpet,    (0, 2)),
    'obovate':    (build_obovate,    (1, 2)),
}


# ------------------------------------------------------------------ Cycles procedural venation shader + rendering
def _build_botanical_material(bpy):
    """Shader node tree adding pixel-sharp central midribs, curved secondary/parallel/curvinerved veins,
    and organic micro-surface bump directly from each leaf's local UV!"""
    mt = bpy.data.materials.new('botanical')
    mt.use_nodes = True
    nt = mt.node_tree
    nt.nodes.clear()
    N = nt.nodes; L = nt.links

    def math_n(op, a=None, b=None, clamp=False):
        n = N.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        if a is not None:
            if isinstance(a, (int, float)): n.inputs[0].default_value = a
            else: L.new(a, n.inputs[0])
        if b is not None:
            if isinstance(b, (int, float)): n.inputs[1].default_value = b
            else: L.new(b, n.inputs[1])
        return n.outputs[0]

    vc = N.new('ShaderNodeVertexColor'); vc.layer_name = 'c'
    vr = N.new('ShaderNodeAttribute'); vr.attribute_name = 'r'
    vm = N.new('ShaderNodeAttribute'); vm.attribute_name = 'vm'
    uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'leaf_uv'
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs['UV'], sep.inputs['Vector'])
    # u_sym = |2*uv.x - 1| in [0, 1] (0 at midrib, 1 at leaf margin); t = uv.y in [0, 1]
    u_abs = math_n('ABSOLUTE', math_n('SUBTRACT', math_n('MULTIPLY', sep.outputs['X'], 2.0), 1.0))
    t = sep.outputs['Y']

    # Mask: is_leaf (vm > 0.5), is_pinnate (0.5..1.5), is_curv (1.5..2.5), is_parallel (2.5..3.5), is_petal (4.5..5.5)
    is_leaf = math_n('GREATER_THAN', vm.outputs['Fac'], 0.5)
    is_pin = math_n('MULTIPLY', math_n('GREATER_THAN', vm.outputs['Fac'], 0.5), math_n('LESS_THAN', vm.outputs['Fac'], 1.5))
    is_curv = math_n('MULTIPLY', math_n('GREATER_THAN', vm.outputs['Fac'], 1.5), math_n('LESS_THAN', vm.outputs['Fac'], 2.5))
    is_par = math_n('MULTIPLY', math_n('GREATER_THAN', vm.outputs['Fac'], 2.5), math_n('LESS_THAN', vm.outputs['Fac'], 3.5))
    is_rib = math_n('MULTIPLY', math_n('GREATER_THAN', vm.outputs['Fac'], 3.5), math_n('LESS_THAN', vm.outputs['Fac'], 4.5))
    is_pet = math_n('GREATER_THAN', vm.outputs['Fac'], 4.5)

    # 1) Crisp central midrib (all non-petal leaves)
    mid_w = math_n('MULTIPLY', math_n('SUBTRACT', 1.0, math_n('MULTIPLY', t, 0.55)), 0.055)
    midrib = math_n('MULTIPLY', math_n('SUBTRACT', 1.0, math_n('MINIMUM', math_n('DIVIDE', u_abs, math_n('MAXIMUM', mid_w, 0.015)), 1.0, True), True),
                    math_n('SUBTRACT', 1.0, math_n('MULTIPLY', t, 0.45), True), True)
    midrib = math_n('POWER', midrib, 2.2)

    # 2) Pinnate arcuate lateral veins: sin(2*pi * (t - 0.24 * u_abs^1.15) * 8.5)
    phase_p = math_n('MULTIPLY', math_n('SUBTRACT', t, math_n('MULTIPLY', math_n('POWER', u_abs, 1.15), 0.26)), 8.5 * 6.28318)
    lat_p = math_n('POWER', math_n('MULTIPLY', math_n('ADD', math_n('SINE', phase_p), 1.0), 0.5, True), 10.0)
    lat_p = math_n('MULTIPLY', lat_p, math_n('SUBTRACT', 1.0, math_n('MULTIPLY', u_abs, 0.65), True), True)

    # 3) Curvinerved 3-5 arcuate ribs (Quaresmeira / Juazeiro)
    arc1 = math_n('MULTIPLY', math_n('SINE', math_n('MULTIPLY', t, math.pi)), 0.42)
    arc2 = math_n('MULTIPLY', math_n('SINE', math_n('MULTIPLY', t, math.pi)), 0.74)
    c1 = math_n('POWER', math_n('SUBTRACT', 1.0, math_n('DIVIDE', math_n('ABSOLUTE', math_n('SUBTRACT', u_abs, arc1)), 0.07), True), 2.5)
    c2 = math_n('POWER', math_n('SUBTRACT', 1.0, math_n('DIVIDE', math_n('ABSOLUTE', math_n('SUBTRACT', u_abs, arc2)), 0.06), True), 2.5)
    lat_c = math_n('MAXIMUM', c1, math_n('MULTIPLY', c2, 0.65))

    # 4) Parallel perpendicular banana veins (~72 crisp grooves along t!)
    lat_par = math_n('POWER', math_n('MULTIPLY', math_n('ADD', math_n('SINE', math_n('MULTIPLY', t, 72.0 * 6.28318)), 1.0), 0.5, True), 6.0)
    lat_par = math_n('MULTIPLY', lat_par, 0.65)

    # 5) Subtle radial petal striations
    lat_pet = math_n('MULTIPLY', math_n('POWER', math_n('MULTIPLY', math_n('ADD', math_n('SINE', math_n('MULTIPLY', u_abs, 14.0 * 6.28318)), 1.0), 0.5, True), 3.0), 0.16)

    lat = math_n('ADD',
                 math_n('ADD', math_n('MULTIPLY', lat_p, is_pin), math_n('MULTIPLY', lat_c, is_curv)),
                 math_n('ADD', math_n('MULTIPLY', lat_par, is_par), math_n('MULTIPLY', lat_pet, is_pet)))
    vein_tot = math_n('MULTIPLY',
                      math_n('MAXIMUM', math_n('MULTIPLY', midrib, math_n('SUBTRACT', 1.0, is_pet)), math_n('MULTIPLY', lat, 0.72)),
                      is_leaf, True)

    # Fine cellular micro-texture (organic botanical surface variation)
    tc = N.new('ShaderNodeTexCoord')
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 34.0; ns.inputs['Detail'].default_value = 4.0
    L.new(tc.outputs['Object'], ns.inputs['Vector'])

    # Brighten base color cleanly along veins (subtle warm ivory vein tint)
    vein_col = N.new('ShaderNodeMix'); vein_col.data_type = 'RGBA'
    v_fac = next(s for s in vein_col.inputs if s.name == 'Factor')
    v_inA = next(s for s in vein_col.inputs if s.name == 'A' and s.type == 'RGBA')
    v_inB = next(s for s in vein_col.inputs if s.name == 'B' and s.type == 'RGBA')
    v_out = next(s for s in vein_col.outputs if s.name == 'Result' and s.type == 'RGBA')
    L.new(math_n('MULTIPLY', vein_tot, 0.44, True), v_fac)
    L.new(vc.outputs['Color'], v_inA)
    v_inB.default_value = (0.76, 0.80, 0.56, 1.0)

    # Subtle micro-bump from veins + cellular grain!
    bump_h = math_n('ADD', math_n('MULTIPLY', vein_tot, 0.75), math_n('MULTIPLY', ns.outputs['Fac'], 0.25))
    bump = N.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.34
    bump.inputs['Distance'].default_value = 0.015
    L.new(bump_h, bump.inputs['Height'])

    out = N.new('ShaderNodeOutputMaterial')
    mix = N.new('ShaderNodeMixShader'); mix.inputs['Fac'].default_value = 0.14
    bs = N.new('ShaderNodeBsdfPrincipled')
    if 'Specular IOR Level' in bs.inputs:
        bs.inputs['Specular IOR Level'].default_value = 0.48
    if 'Coat Weight' in bs.inputs:
        bs.inputs['Coat Weight'].default_value = 0.16
        bs.inputs['Coat Roughness'].default_value = 0.24
    tr = N.new('ShaderNodeBsdfTranslucent')
    L.new(v_out, bs.inputs['Base Color'])
    L.new(vr.outputs['Fac'], bs.inputs['Roughness'])
    L.new(bump.outputs['Normal'], bs.inputs['Normal'])
    L.new(v_out, tr.inputs['Color'])
    L.new(bs.outputs['BSDF'], mix.inputs[1])
    L.new(tr.outputs['BSDF'], mix.inputs[2])
    L.new(mix.outputs['Shader'], out.inputs['Surface'])
    return mt


def render_tiles(names):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 24
    sc.render.threads_mode = 'AUTO'
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception:
        sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 3
    sc.cycles.diffuse_bounces = 2
    sc.cycles.glossy_bounces = 2
    sc.cycles.transparent_max_bounces = 6
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.exposure = -0.35
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'

    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.96, .98, 1.0, 1.0)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.72

    l1 = bpy.data.lights.new('key', 'SUN')
    l1.energy = 1.60
    l1.angle = 0.42
    o1 = bpy.data.objects.new('key', l1)
    o1.rotation_euler = (math.radians(36), math.radians(-24), math.radians(15))
    sc.collection.objects.link(o1)

    l2 = bpy.data.lights.new('rim', 'SUN')
    l2.energy = 0.55
    l2.angle = 0.85
    o2 = bpy.data.objects.new('rim', l2)
    o2.rotation_euler = (math.radians(146), math.radians(24), math.radians(-20))
    sc.collection.objects.link(o2)

    mt = _build_botanical_material(bpy)

    cam = bpy.data.cameras.new('c')
    cam.type = 'ORTHO'
    cam.ortho_scale = 2.02
    cam.clip_end = 100
    co = bpy.data.objects.new('c', cam)
    co.location = (0., 0., 5.)
    co.rotation_euler = (0., 0., 0.)
    sc.collection.objects.link(co)
    sc.camera = co
    sc.render.resolution_x = RENDER_S
    sc.render.resolution_y = RENDER_S

    for nm in names:
        fn, _ = TILES_SPEC[nm]
        V, F, C, Rr, UV, VM = fn().build()
        me = bpy.data.meshes.new(nm)
        me.from_pydata([tuple(v) for v in V], [], F)
        ca = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
        ca.data.foreach_set('color', np.c_[C, np.ones(len(C), np.float32)].astype(np.float32).ravel())
        ra = me.attributes.new('r', 'FLOAT', 'POINT')
        ra.data.foreach_set('value', Rr.astype(np.float32))
        vma = me.attributes.new('vm', 'FLOAT', 'POINT')
        vma.data.foreach_set('value', VM.astype(np.float32))
        uvl = me.uv_layers.new(name='leaf_uv')
        lv = np.empty(len(me.loops), int)
        me.loops.foreach_get('vertex_index', lv)
        uvl.data.foreach_set('uv', UV[lv].astype(np.float32).ravel())
        me.materials.append(mt)
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        ob = bpy.data.objects.new(nm, me)
        sc.collection.objects.link(ob)
        fp = os.path.join(CACHE, nm + '.png')
        sc.render.filepath = fp
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.meshes.remove(me)
        print('rendered', nm, len(V), 'verts', len(F), 'faces', flush=True)


def sangra(im):
    """Bleeds colour outwards into transparent pixels so mip levels never get dark halos."""
    a = np.asarray(im).astype(float)
    al = a[..., 3:] / 255.
    rgb = a[..., :3] * al
    w = al.copy()
    for r in (4, 14, 42):
        b = np.asarray(Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float)
        bw = np.asarray(Image.fromarray((w[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float)[..., None] / 255.
        f = np.where(bw > .004, b / np.maximum(bw, .004), 0.)
        rgb = np.where(w > .5, rgb, f * (bw > .004))
        w = np.maximum(w, (bw > .004) * 1.)
    return Image.fromarray(np.dstack([np.clip(np.where(w > 0, rgb, 150), 0, 255), a[..., 3]]).astype(np.uint8))


def araucaria_strip():
    """The 1024 x 512 strip of the araucaria: loaded from assets-src/araucaria/ or extracted from existing leaves.webp."""
    d = os.path.join(ASSETS, 'araucaria')
    if os.path.exists(os.path.join(d, 'frente.png')):
        from araucaria import R_
        o = Image.new('RGBA', (S * 2, S), (40, 56, 26, 0))
        for n, (x0, y0, x1, y1) in R_.items():
            o.paste(sangra(Image.open(os.path.join(d, n + '.png')).convert('RGBA')).resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
        return o
    pub = os.path.join(ROOT, '..', '..', 'public', 'assets', 'leaves.webp')
    if os.path.exists(pub):
        im = Image.open(pub).convert('RGBA')
        if im.size == (1024, 1536):
            return im.crop((0, 1024, 1024, 1536))
        if im.size == (2048, 2048):
            return im.crop((0, 1536, 1024, 2048))
    raise FileNotFoundError('Missing assets-src/araucaria/*.png; run araucaria.py --folhas first')


def compose():
    A = Image.new('RGBA', (S * 4, S * 4), (0, 0, 0, 0))
    for nm, (_, (col, row)) in TILES_SPEC.items():
        fp = os.path.join(CACHE, nm + '.png')
        im = Image.open(fp).convert('RGBA')
        tile_im = sangra(im).resize((S, S), Image.LANCZOS)
        A.paste(tile_im, (col * S, row * S))
    A.paste(araucaria_strip(), (0, S * 3))
    # Opaque 4x4 white patch at (0,0) used by arch.py cards_material for non-leaf preview faces
    A.paste((255, 255, 255, 255), (0, 0, 4, 4))
    A.save(OUT)
    print('saved', OUT, A.size, os.path.getsize(OUT) // 1024, 'KB', flush=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    force = '--force' in args
    wanted = [a for a in args if not a.startswith('--')]
    to_render = wanted if wanted else [nm for nm in TILES_SPEC if force or not os.path.exists(os.path.join(CACHE, nm + '.png'))]
    if to_render:
        render_tiles(to_render)
    compose()
