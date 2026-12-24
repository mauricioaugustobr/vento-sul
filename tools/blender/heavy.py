"""Beach buggy, city bus and box truck."""
from craft import *

SEAL = Mat('0c0d0e', .75); YEL = Mat('e6b422', .4); BLUE = Mat('2c4668', .85); GREY = Mat('8f9498', .6); FLOOR = Mat('4d5054', .85); LIN = Mat('c9ccc8', .7); PLAS = Mat('5f666b', .6); AMBER = Mat('ffa726', .3, 0, 'lamp'); BAR = Mat('c9cdd0', .3, .8); REFL = Mat('c3141c', .25)


def shell(b, lev, L, mat, k=8, mid=None, bow=.0, matfn=None, step=.42, sub=3, top=True, bottom=UNDER):
    """Upright body from plan outlines: lev = (height, half width, front, rear, corner radius front, rear). Flat sides keep support points next to the corners, the front bows forwards."""
    lev = np.array(lev, float); lev = catmull(lev, sub) if sub > 1 else lev; ns = max(2, int(L / step)); R = []
    for z, w, y0, y1, rf, rb in lev:
        a = np.linspace(0, math.pi / 2, k + 1); s = lambda t: np.r_[0, .02, np.linspace(.06, .94, ns), .98, 1] * t; front = lambda x: y0 + bow * (abs(x) / w) ** 2.2
        P = [(x, front(x)) for x in np.r_[np.linspace(-(w - rf), w - rf, 11)]] + [(w - rf + rf * math.sin(t), front(w - rf) + rf * (1 - math.cos(t))) for t in a[1:]]; ya, yb = P[-1][1], y1 - rb
        P += [(w, ya + v) for v in s(yb - ya)[1:]] + [(w - rb + rb * math.cos(t), y1 - rb + rb * math.sin(t)) for t in a[1:]] + [(x, y1) for x in np.linspace(w - rb, -(w - rb), 7)[1:]] + [(-(w - rb) - rb * math.sin(t), y1 - rb + rb * math.cos(t)) for t in a[1:]] + [(-w, yb - v) for v in s(yb - ya)[1:]] + [(-(w - rf) - rf * math.cos(t), front(w - rf) + rf * (1 - math.sin(t))) for t in a[1:-1]]
        R.append(np.c_[np.array(P), np.full(len(P), z)])
    R = np.array(R); q = Builder(); q.grid(R, mat, closed_v=True, flip=True, matfn=matfn and (lambda i, j: matfn((lev[i, 0] + lev[i + 1, 0]) / 2, R[i, j]))); q.poly(R[0], bottom, flip=True); q.poly(R[-1], mat); b.merge(kit.solid_pos(q)); return R


def pane(pts, axis='x', sg=1, r=.07, both=False, depth=.012, n=40, curve=0, mat=SEAL): return Pocket(pts, sg, r, depth, both, mat, n, axis, .985, None, GLASS, curve)


def around(ring, poly):
    """Pairs of points on two outlines, one inside the other, seen from the middle of the inner one."""
    ring, poly = np.asarray(ring, float), np.asarray(poly, float); ce = ring.mean(0); A = np.unique(np.round(np.concatenate([np.arctan2(*(q - ce).T[::-1]) for q in (ring, poly)]), 4))
    def cast(P, a):
        d = np.array([math.cos(a), math.sin(a)]); best = None
        for p, q in zip(P, np.roll(P, -1, 0)):
            e = q - p; k = d[0] * e[1] - d[1] * e[0]
            if abs(k) < 1e-12: continue
            w = p - ce; t = (w[0] * e[1] - w[1] * e[0]) / k; u = (w[0] * d[1] - w[1] * d[0]) / k
            if t > 0 and -1e-6 <= u <= 1 + 1e-6 and (best is None or t < best): best = t
        return ce + d * (best or 0)
    return np.array([cast(ring, a) for a in A]), np.array([cast(poly, a) for a in A])


def reveal(b, L, m):
    """Lining around an opening: rings from the pane to the wall, every face turned towards the middle of the cabin side."""
    q = Builder(); q.grid(np.array(L, float), m, closed_v=True); V = q.verts(); ce = np.asarray(L[-1]).mean(0) + (np.asarray(L[-1]).mean(0) - np.asarray(L[0]).mean(0)) * 3; F = []
    for f in q.F: n = np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]); F.append(f if n @ (ce - V[f[0]]) >= 0 else f[::-1])
    q.F = F; b.merge(q)


def bench(b, x, y, z, lod, w=.42, m=BLUE, face=-1):
    """Bus seat: moulded shell, two cushions, grab handle; face -1 looks forwards."""
    q = Builder()
    if lod == 0:
        S = lambda k: [(-.235 * k, .40), (.16, .385), (.205, .42), (.275, .80), (.305, 1.02), (.285, 1.055), (.262, 1.04), (.235, .82), (.170, .475), (-.21 * k, .455)]; slab(q, chaikin(S(1), 1), -w / 2, w / 2, PLAS, .012)
        slab(q, chaikin([(-.225, .452), (.130, .448), (.160, .470), (.140, .500), (-.200, .515), (-.232, .490)], 1), -w / 2 + .025, w / 2 - .025, m, .014); slab(q, chaikin([(.150, .53), (.180, .52), (.262, .90), (.262, .985), (.235, .99), (.205, .92)], 1), -w / 2 + .025, w / 2 - .025, m, .014)
        q.tube([(-w / 2 + .02, .275, 1.0), (-w / 2 + .03, .290, 1.09), (w / 2 - .03, .290, 1.09), (w / 2 - .02, .275, 1.0)], .013, YEL, 7); q.tube([(0, -.02, 0), (0, 0, .39)], .022, GREY, 7); q.tube([(-w / 2, .0, .33), (w / 2, .0, .33)], .016, GREY, 6)
    else: q.box((0, -.03, .45), (w, .42, .09), m); q.box((0, .235, .74), (w, .07, .58), m, rot=Rx(-.16))
    b.merge(q, M4(None if face < 0 else np.diag([-1., -1, 1]), (x, y, z)))


def ear_mirror(c, root, arm, h=.40, w=.20, d=.10, small=True, mat=TRIM):
    """Truck mirror on a bracket: rounded shell, main glass and a wide-angle glass below."""
    l = c.lod
    for sd in (1, -1):
        r, o = np.array(root) * [sd, 1, 1], np.array(arm) * [sd, 1, 1]; pipe(c.D, [r, r * .55 + o * .45 + [sd * .03, 0, .05], o + [0, .02, h * .56], o + [0, .02, h * .40]], .014, mat, c.pick(9, 5, 4), c.pick(5, 2, 1))
        q = Builder(); O = oval(c.pick(28, 12, 6), 4.) * [w / 2, h / 2]; D = [(.55, -.62), (.82, -.50), (.96, -.25), (1, .05), (1, .30), (.97, .36), (.94, .33)] if l == 0 else [(.7, -.55), (1, 0), (1, .33)]; loft(q, [np.c_[O * k, np.full(len(O), z * d)] for k, z in D], mat, True, False); q.poly(np.c_[O * (.94 if l == 0 else 1), np.full(len(O), .33 * d)], BLK if l == 0 else CHROME)
        if l == 0: q.poly(np.c_[rr(w * .86, h * .60, .03, 4, 0, h * .14), np.full(20, .345 * d)], CHROME); q.poly(np.c_[rr(w * .86, h * .24, .03, 4, 0, -h * .325), np.full(20, .345 * d)], CHROME)
        c.D.merge(q, facing(o, (-sd * .18, 1, -.03)))


def tail_stack(c, x, z, w, h, kinds):
    """Upright rear lamp unit: lens fields one over the other in a dark frame."""
    for sd in (1, -1):
        n = len(kinds); H = h * n; T = facing(kit.surf(c, sd * (x + w / 2), z + H / 2, 1) + [0, .002, 0], (0, 1, 0)); q = Builder(); blister(q, rr(w + .03, H + .03, .025, c.pick(4, 2, 1)), .016, TRIM, None, -.02, .03, .1, c.pick(3, 1, 1))
        for i, k in enumerate(kinds):
            k = k[0 if sd > 0 else 1] if isinstance(k, tuple) else k; blister(q, rr(w - .012, h - .014, .02, c.pick(4, 2, 1)), .013, k, M4(None, (0, -H / 2 + h * (i + .5), .014)), -.004, .10, .25, c.pick(4, 1, 1))
            if c.lod == 0: [q.box((0, -H / 2 + h * (i + .5) + e * h * .24, .026), (w * .72, .0035, .004), k) for e in (-1, 0, 1)]
        c.D.merge(q, T)


# ------------------------------------------------------------------ bus
def circular(lod=0):
    """Circular 042: front-engined city bus, high floor, two folding doors."""
    L, W, Y = 11.2, 2.50, lambda q: q - 5.6; two = lambda z, p: PAINT
    side = [(1.82, 3.26), (3.38, 4.94), (6.38, 7.84), (7.96, 9.42), (9.54, 10.86)]; z0, z1 = 1.30, 2.36; doors = [(.50, 1.60), (5.08, 6.24)]; box = lambda a, b, lo=z0, hi=z1: [(Y(a), lo), (Y(b), lo), (Y(b), hi), (Y(a), hi)]; m = (40, 20, 12)[min(lod, 2)]
    win = dict(ws=pane([(-1.10, 1.24), (1.10, 1.24), (1.06, 2.40), (-1.06, 2.40)], 'y', -1, .13, n=(56, 28, 16)[lod], curve=4), rw=pane([(-1.00, 1.44), (1.00, 1.44), (.97, 2.40), (-.97, 2.40)], 'y', 1, .12, n=m, curve=1), dr=pane(box(.52, 1.62, 1.16), 'x', 1, .07, n=m), lm=pane(box(5.06, 6.26), 'x', 1, .06, n=m))
    for i, (a, b) in enumerate(side): win['s%d' % i] = pane(box(a, b), 'x', 1, .06, True, n=m)
    for i, (a, b) in enumerate(doors): win['d%d' % i] = Pocket(box(a, b, .46, 2.44), -1, .05, .030, False, SEAL, m, 'x', .99, None, GLASS)
    pk = dict(head=Pocket([(.72, .66), (1.13, .70), (1.17, .90), (.76, .88)], -1, .05, .06, True, far=HEAD), fog=Pocket([(.80, .44), (1.05, .44), (1.05, .56), (.80, .56)], -1, .04, .04, True), gr=Pocket([(-.62, .68), (.62, .68), (.66, .90), (-.66, .90)], -1, .05, .05, far=TRIM), sign=Pocket([(-1.0, 2.50), (1.0, 2.50), (.97, 2.79), (-.97, 2.79)], -1, .05, .035, mat=Mat('08090b', .5), far=TRIM), eng=Pocket([(-.86, .62), (.86, .62), (.86, 1.12), (-.86, 1.12)], 1, .05, .05, far=TRIM))
    c = Craft(lod, L, W, axles=[dict(s=Y(2.35)), dict(s=Y(8.35))], wr=.48, arch=.57, well_x=.80, crease_angle=34, windows=win, pockets=pk, budget={1: 26000, 2: 6000}, soft=(.12, .001, .005, 50., .07, 90)); D, n, f0 = c.D, c.pick, lod == 0
    g = lambda q, a, b, ax='x', s=1: dict(axis=ax, pts=[(Y(q), a), (Y(q), b)], n=12, both=False, sgn=s)
    c.sp['gaps'] = [dict(axis='x', pts=[(Y(a), .42), (Y(a), .84), (Y(b), .84), (Y(b), .42)], n=30, both=True) for a, b in ((3.2, 4.7), (6.5, 7.6), (9.1, 10.6))] + [dict(axis='y', pts=[(-.95, .60), (-.95, 1.20), (.95, 1.20), (.95, .60)], n=40, sgn=1), dict(axis='y', pts=[(-.68, .64), (-.72, 1.16), (.72, 1.16), (.68, .64)], n=40, sgn=-1)]
    lev = [(.32, 1.18, Y(.12), Y(L - .12), .30, .16), (.35, 1.225, Y(.05), Y(L - .06), .33, .17), (.45, 1.248, Y(.012), Y(L - .015), .34, .17), (.82, 1.25, Y(0), Y(L), .34, .17), (1.20, 1.25, Y(.0), Y(L), .34, .17), (1.65, 1.249, Y(.035), Y(L - .006), .34, .17), (2.10, 1.243, Y(.085), Y(L - .018), .34, .17), (2.50, 1.232, Y(.135), Y(L - .034), .34, .17), (2.74, 1.212, Y(.180), Y(L - .055), .33, .17), (2.88, 1.165, Y(.245), Y(L - .10), .31, .16), (2.98, 1.06, Y(.36), Y(L - .20), .28, .15), (3.035, .88, Y(.56), Y(L - .38), .24, .14), (3.055, .55, Y(.95), Y(L - .75), .20, .12)]
    stripe = lambda z, p: PAINT2 if .885 < z < 1.13 and p[1] > Y(.36 if p[0] > 0 else 1.66) and p[1] < Y(L - .2) and abs(p[0]) > 1.1 else BLACK if z > 1.24 and z < 2.42 and abs(p[0]) > 1.1 and Y(1.70) < p[1] < Y(10.98) else PAINT
    shell(c.B, lev, L, PAINT, n(8, 4, 2), bow=.055, matfn=stripe, step=n(.30, .5, 1.2), sub=n(4, 2, 1)); c.skin()

    # openings: seals, sliding panes, door leaves
    if lod < 2:
        for k, p in win.items():
            if k[0] != 'd' or k == 'dr': p.rim(c, .011, SEAL, .001, n=n(6, 3))
            if k[0] == 's' or k in ('lm', 'dr'):
                a, b = p.ring[:, 0].min(), p.ring[:, 0].max()
                for sd, _ in p.sides():
                    kit.strip(c, [(a + .01, 2.02), (b - .01, 2.02)], .010, BAR, sd, .004, n(6, 4), 5, 1., 'x'); mid = (a + b) / 2
                    if f0: kit.strip(c, [(mid, 2.03), (mid, 2.345)], .008, BAR, sd, .005, 5, 4, 1., 'x'); D.box((sd * (kit.surf(c, mid + .05, 2.12, sd, 0, 'x')[0] * sd - .002), mid + .05, 2.12), (.012, .022, .05), SEAL, .003, 1)
    for a, b in doors:                                                                  # each door: two leaves with frame, pane, seal and handrail
        for q0, q1 in ((a + .012, (a + b) / 2 - .008), ((a + b) / 2 + .008, b - .012)):
            fr = rr(q1 - q0, 1.95, .05, n(5, 2, 1), (Y(q0) + Y(q1)) / 2, 1.45); gl = rr(q1 - q0 - .13, 1.72, .06, n(5, 2, 1), (Y(q0) + Y(q1)) / 2, 1.46); xs = lambda z: float(np.interp(z, (.46, .82, 1.65, 2.10, 2.5), (1.248, 1.25, 1.249, 1.243, 1.232)))
            ring = lambda O, d: np.array([(-(xs(z) + d), y, z) for y, z in O]); L_ = [ring(fr, -.026), ring(fr, -.006), ring(fr * [1, 1], -.004), ring(gl, -.004), ring(gl, -.022)]; D.grid(np.array(L_), PAINT, closed_v=True, matfn=lambda i, j: SEAL if i == 3 else PAINT)
        if f0: D.tube([(-1.236, Y((a + b) / 2), .52), (-1.236, Y((a + b) / 2), 2.38)], .010, RUB, 6); [pipe(D, [(-1.10, Y(q), 1.00), (-1.07, Y(q), 1.05), (-1.07, Y(q), 1.75), (-1.10, Y(q), 1.80)], .014, YEL, 8, 3) for q in (a + .14, b - .14)]
    # cabin
    IN = Builder(); zf, zc, xw = .80, 2.80, 1.205; well = [(2.35 - .66, 2.35 + .66), (8.35 - .66, 8.35 + .66)]; ends = (.42, L - .10); quad = lambda b, P, m_: b.poly(np.array(P, float), m_)
    if lod < 2:
        for sd in (1, -1):
            op = [win['s%d' % i].ring for i in range(5)] + ([win['lm'].ring, win['dr'].ring] if sd > 0 else [win['d0'].ring, win['d1'].ring]); op = sorted((r[:, 0].min(), r[:, 0].max(), r[:, 1].min(), r[:, 1].max()) for r in op); y = Y(ends[0]); wx = lambda z: sd * float(np.interp(z, (1.2, 2.1, 2.5), (xw, xw - .006, xw - .02)))
            def strip_(a, b, lo, hi, m_):
                if b - a > .01 and hi - lo > .01: quad(IN, [(wx(lo), a, lo), (wx(lo), b, lo), (wx(hi), b, hi), (wx(hi), a, hi)], m_)
            for a, b, lo, hi in op: strip_(y, a, zf if lo > .6 else zf, 2.5, LIN); strip_(a, b, zf if lo > .6 else .46, lo, PLAS); strip_(a, b, hi, 2.5, LIN); y = b
            strip_(y, Y(ends[1]), zf, 2.5, LIN); quad(IN, [(wx(2.5), Y(ends[0]), 2.5), (wx(2.5), Y(ends[1]), 2.5), (sd * .98, Y(ends[1]), zc), (sd * .98, Y(ends[0]), zc)], LIN)
            for a, b in well: O = np.array([(Y(a), zf), (Y(a + .05), 1.05), (Y(a + .16), 1.12), (Y(b - .16), 1.12), (Y(b - .05), 1.05), (Y(b), zf)]); IN.grid(np.array([[(sd * .77, y_, z_) for y_, z_ in O], [(sd * 1.21, y_, z_) for y_, z_ in O]]), PLAS); IN.poly([(sd * .77, y_, z_) for y_, z_ in O], PLAS)
        quad(IN, [(-.98, Y(ends[0]), zc), (.98, Y(ends[0]), zc), (.98, Y(ends[1]), zc), (-.98, Y(ends[1]), zc)], LIN)
        cuts = [(ends[0], doors[0][0]), doors[0], (doors[0][1], doors[1][0]), doors[1], (doors[1][1], ends[1])]
        for i, (a, b) in enumerate(cuts):                                               # floor with stairwells
            x0 = -.72 if i % 2 else -1.21; quad(IN, [(x0, Y(a), zf), (1.21, Y(a), zf), (1.21, Y(b), zf), (x0, Y(b), zf)], FLOOR)
            if i % 2:
                for q, s_ in ((a, 1), (b, -1)): quad(IN, [(-1.22, Y(q), .44), (-.72, Y(q), .44), (-.72, Y(q), zf), (-1.22, Y(q), zf)], PLAS)
                quad(IN, [(-.72, Y(a), .62), (-.72, Y(b), .62), (-.72, Y(b), zf), (-.72, Y(a), zf)], PLAS); quad(IN, [(-1.0, Y(a), .62), (-.72, Y(a), .62), (-.72, Y(b), .62), (-1.0, Y(b), .62)], FLOOR); quad(IN, [(-1.0, Y(a), .45), (-1.0, Y(b), .45), (-1.0, Y(b), .62), (-1.0, Y(a), .62)], PLAS); quad(IN, [(-1.24, Y(a), .45), (-1.0, Y(a), .45), (-1.0, Y(b), .45), (-1.24, Y(b), .45)], FLOOR); [D.box((x, Y((a + b) / 2), z + .004), (.03, b - a - .02, .008), YEL) for x, z in ((-.715, zf), (-.985, .62))]
        e = ends[1]; quad(IN, [(-1.2, Y(e), zf), (1.2, Y(e), zf), (1.2, Y(e), 1.43), (-1.2, Y(e), 1.43)], PLAS); quad(IN, [(-1.2, Y(e), 2.41), (1.2, Y(e), 2.41), (.98, Y(e), zc), (-.98, Y(e), zc)], LIN)
        for sd in (1, -1): quad(IN, [(sd * 1.0, Y(e), 1.43), (sd * 1.2, Y(e), 1.43), (sd * 1.2, Y(e), 2.41), (sd * .97, Y(e), 2.41)], LIN)
        e = ends[0]; quad(IN, [(-1.2, Y(e), 2.44), (1.2, Y(e), 2.44), (.98, Y(e), zc), (-.98, Y(e), zc)], LIN)
        kit.inward(IN, 1.8, Y(1.2), Y(10)); a_, b_ = around(win['ws'].ring, [(-1.21, zf - .02), (1.21, zf - .02), (1.21, 2.45), (-1.21, 2.45)]); fr = lambda P, d: np.array([kit.surf(c, x, z, -1, d) for x, z in P]); reveal(IN, [fr(a_, .012), fr(a_, .035), [(x, Y(e), z) for x, z in b_]], PLAS)
        for k, p in win.items():
            if k[0] == 'd' and k != 'dr' or k in ('ws', 'rw'): continue
            for sd, R_ in p.sides(): reveal(IN, [[kit.surf(c, y_, z_, sd, .010, 'x') for y_, z_ in R_], [(sd * float(np.interp(z_, (1.2, 2.1, 2.5), (xw, xw - .006, xw - .02))), y_, z_) for y_, z_ in R_]], SEAL)
        a_, b_ = around(win['rw'].ring, [(-1.2, 1.42), (1.2, 1.42), (1.2, 2.42), (-1.2, 2.42)]); reveal(IN, [[kit.surf(c, x, z, 1, .010) for x, z in a_], [(x, Y(ends[1]), z) for x, z in a_], [(x, Y(ends[1]), z) for x, z in b_]], LIN); D.box((0, Y(5.6), 2.775), (.16, 8.6, .03), Mat('f3efdc', .4, 0, 'lamp'), .008 if f0 else 0)
        for q in np.arange(3.62, 10.6, .80):
            for x in (.96, .52): bench(D, x, Y(q), zf + (.30 if 7.7 < q < 9.0 else 0), lod)
        for q in (3.62, 4.42, 7.02, 7.82, 8.62, 9.42, 10.22):
            for x in (.96, .52): bench(D, -x, Y(q), zf + (.30 if 7.7 < q < 9.0 else 0), lod)
        for q in (3.95, 5.55, 7.15, 8.75, 10.3):                                        # grab poles, rails and straps
            for x in (.27, -.27):
                if not (x < 0 and 5.0 < q < 6.3): D.tube([(x, Y(q), zf), (x, Y(q), zc)], .016, YEL, n(8, 4))
        for x in (.27, -.27):
            D.tube([(x, Y(3.4), 2.60), (x, Y(10.6), 2.60)], .015, YEL, n(8, 4))
            if f0: [pipe(D, [(x, Y(q), 2.60), (x, Y(q), 2.44), (x - .035, Y(q), 2.40), (x, Y(q), 2.36), (x + .035, Y(q), 2.40), (x, Y(q), 2.44)], .006, RUB, 5, 2) for q in np.arange(4.0, 10.4, .62)]
        # driver's place, partition and turnstile
        cushion(D, .52, .50, .14, BLUE, M4(None, (.72, Y(1.27), 1.00)), .05, n(4, 2)); q = Builder(); cushion(q, .50, .62, .12, BLUE, None, .06, n(4, 2)); D.merge(q, M4(Rx(math.radians(100)), (.72, Y(1.56), 1.45))); D.box((.72, Y(1.30), .90), (.40, .40, .20), PLAS, .02 if f0 else 0); q = Builder(); q.box((0, 0, 0), (2.3, .10, .10), PLAS)
        slab(D, chaikin([(Y(.24), .84), (Y(.24), 1.30), (Y(.42), 1.40), (Y(.58), 1.36), (Y(.62), 1.22), (Y(.50), .84)], n(2, 1)), -.62, 1.17, PLAS, .02 if f0 else 0); volante(c, D, np.array([.72, Y(.75), 1.62]), math.radians(28), .235, 0 if f0 else 1, Mat('17181a', .5))
        D.tube([(.72, Y(.60), 1.02), (.72, Y(.73), 1.56)], [.05, .032], PLAS, n(12, 6))
        if f0:
            for x, r in ((.60, .055), (.735, .055), (.845, .036), (.505, .036)): kit.dial(D, facing((x, Y(.545), 1.392), (0, .55, .83)), r, .25)
            for i in range(6): D.box((.42 - i * .05, Y(.555), 1.386), (.032, .020, .012), Mat('d8d9d4' if i % 2 else 'c33b2e', .5), .003, 1)
        D.box((.72, Y(1.92), 1.42), (.94, .03, 1.24), PLAS, .01 if f0 else 0); D.box((.72, Y(1.92), 2.24), (.94, .008, .40), GLASS); D.tube([(.24, Y(1.92), zf), (.24, Y(1.92), zc)], .018, YEL, n(8, 4))
        D.box((-.02, Y(3.05), 1.16), (.20, .30, .72), GUN, .04 if f0 else 0, 3); [pipe(D, [(-.11, Y(3.05), 1.40), (-.24 - .12 * abs(math.cos(a)), Y(3.05) + .20 * math.sin(a), 1.40 + .16 * math.cos(a)), (-.42, Y(3.05) + .30 * math.sin(a), 1.40 + .26 * math.cos(a))], .016, BAR, n(9, 5), 3) for a in (0, 2.09, 4.19)]
    # nose
    K = c.K
    kit.lamp_head(c, pk['head'], [(.855, .785, .070), (1.020, .800, .062)], [([(.76, .875), (1.10, .895), (1.150, .86)], .008)], [([(.75, .690), (1.11, .715)], .009)], ring=None); kit.grille(c, pk['gr'], 5, .008, GUN, 'h', TRIM, 0, .012); kit.lamp_head(c, pk['fog'], [(.925, .50, .042)], cover=False)
    kit.strip(c, [(-1.22, .60), (1.22, .60)], .016, TRIM, -1, .002, n(8, 4, 4), n(41, 17, 5), .8); kit.strip(c, [(-1.22, .42), (1.22, .42)], .030, TRIM, -1, .0, n(8, 4, 4), n(41, 17, 5), .8); kit.strip(c, [(-1.22, .50), (1.22, .50)], .030, TRIM, 1, .0, n(8, 4, 4), n(41, 17, 5), .8)
    if f0:
        kit.lettering(c, '042  ORLA DOURADA', 0, 2.645, -1, .165, AMBER, -.022, 'barlow-condensed-latin-700', 1.74); pk['sign'].cover(c, nu=12, nv=4); kit.lettering(c, 'CIRCULAR', 0, 1.10, -1, .062, WHITE, .003, 'righteous-latin-400', wrap=True); kit.emblem(c, 0, .985, -1, .050)
        for a, b, p in ((-.62, .08, -.46), (.20, .90, .36)): kit.wiper(c, (a, 1.305), (b, 1.285), (p, 1.215))
        kit.plate(c, (.500, None), .40, .13, (.022, .012))
    elif lod == 1: pk['sign'].fill(c, Mat('08090b', .5), off=.002); c.patch('y', [(-.85, 2.58), (.85, 2.58), (.83, 2.72), (-.83, 2.72)], AMBER, off=.004, thick=.004, sgn=-1, nu=9, nv=2); kit.plate(c, (.50, None), .40, .13, (.022, .012))
    # tail
    kit.grille(c, pk['eng'], 11, .008, GUN, 'h', TRIM, 0, .014); tail_stack(c, .955, .66, .150, .135, [REV, TAIL, BRAKE, (INDL, INDR)]); kit.rear_brake(c, .30, 2.47, .035)
    if lod < 2:
        kit.plate(c, (None, .530), .40, .13, (.012, .040)); [c.patch('y', [(x - .13, .555), (x + .13, .555), (x + .13, .595), (x - .13, .595)], REFL, off=.004, thick=.006, sgn=1, nu=3, nv=2) for x in (.55, -.55)]
    if f0: kit.lettering(c, 'MANTENHA DISTÂNCIA', 0, 1.285, 1, .055, WHITE, .003); kit.lettering(c, '042', .82, 2.55, 1, .13, WHITE, .003); kit.exhaust(c, (.62,), .36, .045, .03)
    # flanks
    kit.arch_lip(c, TRIM, .035, .010, 40)
    for sd in (1, -1):
        if lod < 2:
            for a, b in ((.45, 1.74), (2.96, 7.74), (8.96, 10.9)):
                if sd > 0 or a > .5: kit.strip(c, [(Y(a if sd > 0 or a > .5 else 1.62), .64), (Y(b), .64)] if sd > 0 or a > 8 else [(Y(a), .64), (Y(5.02), .64)], .013, TRIM, sd, .001, n(6, 4), n(24, 8), .7, 'x')
            if sd < 0: kit.strip(c, [(Y(6.30), .64), (Y(7.74), .64)], .013, TRIM, sd, .001, n(6, 4), 9, .7, 'x')
            for q in (3.1, 4.85, 6.45, 9.1, 10.7): c.patch('x', [(Y(q), .735), (Y(q + .10), .735), (Y(q + .10), .775), (Y(q), .775)], Mat('ffa01e', .25), off=.006, thick=.008, sgn=sd, nu=2, nv=2)
            kit.lettering(c, 'VIAÇÃO MARESIA', Y(7.2 if sd < 0 else 6.0), 1.005, sd, .115, Mat('17364a', .4), .003, 'righteous-latin-400', axis='x', wrap=True); kit.lettering(c, '1042', Y(10.45), 1.005, sd, .10, Mat('17364a', .4), .003, axis='x'); kit.lettering(c, 'CIDADE DE SÃO TELMO', Y(3.9), 1.005, sd, .070, Mat('17364a', .4), .003, axis='x')
    c.patch('x', [(Y(1.72), 2.10), (Y(1.79), 2.10), (Y(1.79), 2.30), (Y(1.72), 2.30)], AMBER, off=.004, thick=.006, sgn=-1, nu=2, nv=2) if lod < 2 else None
    ear_mirror(c, (1.10, Y(.30), 2.58), (1.42, Y(-.20), 2.12), .42, .21, .11)
    for q, w, l_, h_ in ((3.95, .78, 1.25, .175), (8.0, .62, .75, .13)):                 # roof units
        lv = [(3.02, w, Y(q - l_) - .02, Y(q + l_) + .02, .10, .10), (3.05 + h_ * .55, w * .985, Y(q - l_), Y(q + l_), .12, .12), (3.05 + h_ * .86, w * .93, Y(q - l_) + .06, Y(q + l_) - .06, .14, .14), (3.05 + h_, w * .78, Y(q - l_) + .20, Y(q + l_) - .20, .16, .16)]; stack(D, [tuple(x) for x in (catmull(np.array(lv), 3) if f0 else lv)], CREAM, n(6, 2, 1))
        if f0:
            for sd in (1, -1): [D.box((sd * (w * .992), Y(q) + e, 3.05 + h_ * .42), (.010, .10, .012 + h_ * .30), BLK, .003, 1, rot=Ry(-sd * .06)) for e in np.arange(-l_ + .22, l_ - .15, .16)]
            for e in ((-.5, .5) if l_ > 1 else (0,)): q_ = Builder(); q_.revolve([(.27, 0), (.275, .012), (.25, .02), (.24, .004), (0, .004)], TRIM, 30, 'z'); [q_.revolve([(r, .006), (r, .012), (r - .012, .012), (r - .012, .006)], GUN, 24, 'z') for r in (.06, .11, .16, .21)]; D.merge(q_, M4(None, (0, Y(q) + e * l_, 3.05 + h_ - .004)))
    if lod < 2: stack(D, [(3.04, .34, Y(6.0) - .34, Y(6.0) + .34, .06, .06), (3.085, .33, Y(6.0) - .33, Y(6.0) + .33, .06, .06), (3.10, .28, Y(6.0) - .28, Y(6.0) + .28, .08, .08)], CREAM, n(5, 1))
    c.x.update(helm=[.235, 1.082], floor=1.0, H=3.23, wr=.48, ww=.28, track=1.06, wheel='truck', axles=[round(5.6 - 2.35, 4), round(5.6 - 8.35, 4)]); c.lining = IN if lod < 2 else None; return c


# ------------------------------------------------------------------ truck
def estradeiro(lod=0): return lorry(lod)


def lorry(lod, bau=None):
    """Cab-over box truck. `bau` = module that builds another cargo box and its liveries (entrega.py): shorter, with an open door on the pavement side."""
    E = bau is not None; L, RA, HB = (6.5, 4.95, 3.16) if E else (7.4, 5.75, 3.28); W, Y = 2.36, lambda q: q - L / 2; n3 = (52, 26, 14)[lod]; m = (40, 18, 10)[lod]
    win = dict(ws=pane([(-1.00, 1.50), (1.00, 1.50), (.955, 2.32), (-.955, 2.32)], 'y', -1, .11, n=n3, curve=4), sw=pane([(Y(.30), 1.53), (Y(1.34), 1.53), (Y(1.34), 2.27), (Y(.42), 2.27)], 'x', 1, .07, True, n=m))
    pk = dict(head=Pocket([(.66, .82), (1.06, .84), (1.08, 1.06), (.72, 1.03)], -1, .045, .06, True, far=HEAD), gr=Pocket([(-.60, .86), (.60, .86), (.66, 1.30), (-.66, 1.30)], -1, .06, .05, far=TRIM), low=Pocket([(-.48, .57), (.48, .57), (.50, .70), (-.50, .70)], -1, .04, .04, far=TRIM), fog=Pocket([(.72, .57), (.96, .57), (.96, .69), (.72, .69)], -1, .035, .04, True))
    c = Craft(lod, L, W, axles=[dict(s=Y(1.20)), dict(s=Y(RA))], wr=.46, arch=.55, well_x=.62, crease_angle=34, windows=win, pockets=pk, budget={1: 22000, 2: 5000}, soft=(.12, .001, .005, 50., .07, 90)); D, n, f0 = c.D, c.pick, lod == 0
    c.sp['gaps'] = [dict(axis='x', pts=[(Y(.235), .72), (Y(.205), 1.50), (Y(.385), 2.36), (Y(1.46), 2.36), (Y(1.46), 1.60), (Y(1.46), 1.06)], n=70), dict(axis='y', pts=[(-1.0, .765), (1.0, .765)], n=30, sgn=-1), dict(axis='y', pts=[(-.74, .82), (-.76, 1.40), (.76, 1.40), (.74, .82)], n=44, sgn=-1)]
    lev = [(.50, 1.06, Y(.09), Y(1.80), .24, .10), (.54, 1.100, Y(.03), Y(1.85), .26, .11), (.66, 1.118, Y(.004), Y(1.86), .27, .11), (1.00, 1.120, Y(.0), Y(1.86), .27, .11), (1.40, 1.120, Y(.012), Y(1.86), .27, .11), (1.55, 1.118, Y(.045), Y(1.86), .27, .11), (1.95, 1.098, Y(.160), Y(1.86), .27, .11), (2.32, 1.066, Y(.275), Y(1.855), .26, .11), (2.46, 1.025, Y(.345), Y(1.84), .25, .11), (2.55, .945, Y(.45), Y(1.79), .22, .10), (2.595, .80, Y(.60), Y(1.70), .19, .10), (2.61, .52, Y(.82), Y(1.50), .15, .09)]
    shell(c.B, lev, 1.86, PAINT, n(8, 4, 2), bow=.045, step=n(.16, .3, .6), sub=n(4, 2, 1)); bx = Builder(); e = .035; hb = W / 2; Bx = [(z, w, y0, y1, r, r) for z, w, y0, y1, r in ((.92, hb - .006, Y(2.026), Y(L - .006), .03), (.926, hb, Y(2.02), Y(L), .035), (.96, hb, Y(2.02), Y(L), .035), (HB - .04, hb, Y(2.02), Y(L), .035), (HB - .006, hb, Y(2.02), Y(L), .035), (HB, hb - .006, Y(2.026), Y(L - .006), .03))]
    shell(bx, Bx, L - 2.02, PAINT2, n(4, 2, 1), step=n(.34, .6, 1.4), sub=1); c.B.merge(bx); c.B.box((0, Y(L / 2 + .3), .69), (.92, L - 1.2, .22), UNDER); c.skin(); K = c.K; E and bau.hollow(c, Y)
    # cab glass, doors, cabin
    if lod < 2:
        for p in win.values(): p.rim(c, .011, SEAL, .001, n=n(6, 3))
        IN = Builder(); quad = lambda P, m_: IN.poly(np.array(P, float), m_); zf, zc, a, b = 1.02, 2.50, Y(.36), Y(1.80); r = win['sw'].ring; y0, y1, s0, s1 = r[:, 0].min(), r[:, 0].max(), r[:, 1].min(), r[:, 1].max(); wx = lambda z: float(np.interp(z, (1.0, 1.4, 1.95, 2.32, 2.5), (1.075, 1.075, 1.055, 1.02, .93)))
        RV = Builder(); yf = lambda z: Y(float(np.interp(z, (1.0, 1.55, 2.32, 2.5), (.15, .20, .41, .52)))); side = [(yf(zf), zf), (b, zf), (b, zc)] + [(yf(z), z) for z in (zc, 2.32, 1.95, 1.55)]
        for sd, R_ in win['sw'].sides():
            a_, b_ = around(R_, side); w_ = lambda P: [(sd * wx(z), y_, z) for y_, z in P]; m_ = (a_ + b_) / 2; reveal(RV, [[kit.surf(c, y_, z, sd, .010, 'x') for y_, z in a_], w_(a_), w_(b_)], PLAS)
        a_, b_ = around(win['ws'].ring, [(-1.08, zf), (1.08, zf), (1.08, 2.0), (1.03, 2.32), (.94, zc), (-.94, zc), (-1.03, 2.32), (-1.08, 2.0)]); reveal(RV, [[kit.surf(c, x, z, -1, .012) for x, z in a_], [kit.surf(c, x, z, -1, .035) for x, z in a_], [(x, yf(z), z) for x, z in b_]], PLAS)
        quad([(-1.07, Y(.10), zf), (1.07, Y(.10), zf), (1.07, b, zf), (-1.07, b, zf)], FLOOR); quad([(-1.07, b, zf), (1.07, b, zf), (.93, b, zc), (-.93, b, zc)], PLAS); quad([(-.94, yf(zc), zc), (.94, yf(zc), zc), (.94, b, zc), (-.94, b, zc)], LIN); c.lining = IN; kit.inward(IN, 1.75, a + .3, b - .3); IN.merge(RV)
        for x in (.62, -.62): q = Builder(); kit.seat_shape(q, 0, 0, 0, .52, 12., Mat('5b4a3c', .85), Mat('2f2c2a', .85), lod=lod, tall=.66); D.merge(q, M4(None, (x, Y(1.33), 1.255))) if q.n else None; D.box((x, Y(1.33), 1.14), (.38, .42, .22), PLAS, .02 if f0 else 0)
        slab(D, chaikin([(Y(.14), 1.06), (Y(.16), 1.42), (Y(.36), 1.53), (Y(.60), 1.50), (Y(.66), 1.38), (Y(.58), 1.20), (Y(.52), 1.06)], n(2, 1)), -1.05, 1.05, Mat('3a3d41', .65), .02 if f0 else 0); volante(c, D, np.array([.62, Y(.90), 1.86]), math.radians(30), .225, 0 if f0 else 1, Mat('17181a', .5)); D.tube([(.62, Y(.70), 1.36), (.62, Y(.87), 1.80)], [.05, .032], PLAS, n(12, 6))
        if f0:
            for x, r_ in ((.545, .055), (.690, .055), (.800, .034), (.440, .034)): kit.dial(D, facing((x, Y(.630), 1.505), (0, .62, .78)), r_, .2)
            for x in (.95, .12, -.12, -.95): kit.vent(D, facing((x, Y(.645), 1.455), (0, .9, .42)), .036)
            D.box((0, Y(.655), 1.375), (.24, .03, .08), BLK, .006, 1); D.box((0, Y(.671), 1.385), (.17, .004, .022), Mat('58c7c1', .4, 0, 'lamp')); pipe(D, [(.18, Y(1.0), 1.02), (.19, Y(.98), 1.40), (.21, Y(1.00), 1.62)], [.016, .012, .011], GUN, 8, 4); D.sphere((.21, Y(1.0), 1.645), .028, BLK, 8, 12); [D.box((sd * .50, Y(.47), 2.395), (.62, .014, .15), LIN, .005, 1, rot=Rx(1.05)) for sd in (1, -1)]
            [D.box((sd * 1.05, Y(1.02), 1.42), (.05, .62, .05), Mat('3a3d41', .7), .014, 2) for sd in (1, -1)]
    # nose
    kit.lamp_head(c, pk['head'], [(.835, .945, .078), (.985, .950, .050)], [([(.735, 1.015), (1.06, 1.045)], .008)], [([(.70, .845), (1.05, .862)], .009)]); kit.grille(c, pk['gr'], 5, .017, CHROME, 'h', CHROME, .034, .008, .45, .009); kit.grille(c, pk['low'], 3, .008, GUN, 'h', TRIM); kit.lamp_head(c, pk['fog'], [(.84, .63, .042)], cover=False)
    kit.strip(c, [(-1.09, .745), (1.09, .745)], .016, CHROME, -1, -.004, n(8, 4, 4), n(41, 17, 5), 1.); kit.strip(c, [(-1.08, .545), (1.08, .545)], .024, TRIM, -1, .002, n(8, 4, 4), n(41, 17, 5), .8)
    if f0:
        kit.lettering(c, 'APRESSADO' if E else 'ESTRADEIRO', 0, 1.425, -1, .058, CHROME, .004, 'righteous-latin-400', .62, wrap=True); kit.emblem(c, 0, 1.08, -1, .058, .004); [kit.wiper(c, (a_, 1.575), (b_, 1.555), (p_, 1.475)) for a_, b_, p_ in ((-.62, .02, -.40), (.16, .80, .38))]
    if lod < 2: kit.plate(c, (.635, None), .40, .13, (.020, .012))
    for x in (-.62, -.31, 0, .31, .62):                                                 # marker lamps on the roof
        p = c.hit('z', x, Y(.50))[0]; stack(D, [(p[2] - .012, .050, p[1] - .030, p[1] + .045, .02, .02), (p[2] + .010, .046, p[1] - .026, p[1] + .038, .02, .02)], TRIM, n(4, 1, 1)); stack(D, [(p[2] + .009, .042, p[1] - .022, p[1] + .030, .018, .018), (p[2] + .026, .036, p[1] - .016, p[1] + .022, .016, .016), (p[2] + .034, .022, p[1] - .006, p[1] + .012, .009, .009)], AMBER, n(4, 1, 1))
    q = Builder()                                                                     # wind deflector
    if lod < 2: R = [[(x * k, Y(.92 + .80 * t), 2.585 + .50 * t ** .8 * (1 - .10 * abs(x / .92) ** 3)) for x, k in zip(np.linspace(-.92, .92, n(19, 9)), np.full(19, 1 - .03 * t))] for t in np.linspace(0, 1, n(9, 5))]; G = np.array(R); D.grid(G, PAINT); D.grid(G + [0, .012, -.016], PAINT, flip=True); E_ = lambda a_: D.grid(np.array([a_, a_ + [0, .012, -.016]]), PAINT); [E_(e_) for e_ in (G[0], G[-1], G[:, 0], G[:, -1])]; [pipe(D, [(sd * .55, Y(1.70), 2.59), (sd * .55, Y(1.66), 2.98)], .014, GUN, 6, 1) for sd in (1, -1)]
    ear_mirror(c, (1.04, Y(.42), 2.34), (1.31, Y(.05), 1.94), .42, .19, .10)
    for sd in (1, -1):
        if lod < 2:
            kit.handle(c, Y(1.34), 1.38, .16, TRIM) if sd > 0 else None; pipe(D, [(sd * 1.105, Y(1.56), 1.30), (sd * 1.16, Y(1.56), 1.34), (sd * 1.145, Y(1.56), 2.02), (sd * 1.085, Y(1.56), 2.06)], .014, GUN, n(8, 4), 4)
            for z, d in ((.56, .20), (.80, .13)): D.box((sd * 1.055, Y(.36), z), (.14, .30, .022), GUN, .005 if f0 else 0)
            c.patch('x', [(Y(.30), 1.10), (Y(.44), 1.10), (Y(.44), 1.135), (Y(.30), 1.135)], (INDL, INDR)[sd < 0], off=.006, thick=.008, sgn=sd, nu=3, nv=2)
            kit.lettering(c, '360', Y(1.24), 1.20, sd, .055, CHROME, .004, axis='x')
    kit.arch_lip(c, TRIM, .034, .010, 40) if lod < 2 else None
    # cargo box: aluminium frame, ribs, doors, livery
    AL = Mat('b4b9bd', .34, .85); xb = W / 2
    for sd in (1, -1):
        for z in (.955, HB - .035): beam(D, [((sd * (xb + .001), Y(2.03), z), .012, .036), ((sd * (xb + .001), Y(4.7), z), .012, .036), ((sd * (xb + .001), Y(L - .01), z), .012, .036)], AL, n(10, 6, 4), 5.)
        for q in (2.045, L - .025): beam(D, [((sd * (xb + .001), Y(q), .95), .012, .030), ((sd * (xb + .001), Y(q), HB - .03), .012, .030)], AL, n(10, 6, 4), 5., (0, 1, 0))
        if f0 and not E:
            for q in np.arange(2.42, 7.2, .335): D.box((sd * (xb + .0025), Y(q), 2.10), (.006, .030, 2.20), PAINT2, .002, 1); [D.revolve([(.006, 0), (.0045, .002), (0, .003)], AL, 6, 'x', (sd * (xb + .0055), Y(q), z)) for z in (1.05, 1.6, 2.15, 2.7, 3.15)]
        if not E: O = [(Y(2.30), 1.42), (Y(7.12), 1.42), (Y(7.12), 1.98), (Y(5.2), 2.05), (Y(3.6), 2.35), (Y(2.30), 2.70)]; c.patch('x', fillet(O, [.10, .10, .10, .9, .9, .10], 5 if f0 else 2), PAINT, off=.007, thick=.003, sgn=sd, nu=n(20, 8, 5), nv=n(4, 3, 2)); O2 = [(Y(2.30), 1.30), (Y(7.12), 1.30), (Y(7.12), 1.36), (Y(2.30), 1.36)]; c.patch('x', O2, PAINT, off=.007, thick=.003, sgn=sd, nu=8, nv=2)
        if f0 and not E: text(D, 'TRANSLITORAL', .27, WHITE, facing((sd * (xb + .011), Y(4.75), 1.70), (sd, 0, 0)), 'righteous-latin-400', 2, 3.3); text(D, 'CARGA SECA · SÃO TELMO', .085, Mat('26313a', .5), facing((sd * (xb + .008), Y(6.05), 2.42), (sd, 0, 0)), res=1)
        # frame, tank, guards
        beam(D, [((sd * .40, Y(1.7), .74), .035, .10), ((sd * .40, Y(L - .1), .74), .035, .10)], FRM, n(8, 4, 4), 8.); t = n(22, 12, 6)
        if sd > 0:
            O = oval(t, 3.) * [.235, .215]; loft(D, [np.c_[np.full(t, 0) + .78 + O[:, 0] * k, np.full(t, Y(q)), .66 + O[:, 1] * k] for q, k in ((2.62, .90), (2.64, 1), (3.62, 1), (3.64, .90))], AL); [loft(D, [np.c_[.78 + O[:, 0] * 1.02, np.full(t, Y(q)), .66 + O[:, 1] * 1.02] for q in (q0, q0 + .05)], GUN) for q0 in (2.86, 3.36)]; q = Builder(); q.revolve([(.05, -.01), (.05, .02), (.04, .03), (0, .03)], TRIM, n(16, 8, 5), 'z'); D.merge(q, facing((.92, Y(2.76), .852), (.55, 0, .84)))
        elif not E:
            blister(D, rr(.62, .36, .04, n(4, 2, 1)), .24, FRM, M4(np.c_[[0, -1, 0], [0, 0, 1], [-1, 0, 0]], (-.76, Y(2.95), .66)), -.20, .05, .1, n(3, 1, 1)); [D.tube([(-.72, Y(3.42), z), (-.72, Y(3.98), z)], .10, FRM, t) for z in (.66,)]
        if not E or sd > 0: [beam(D, [((sd * 1.06, Y(3.75 if z > .7 or sd > 0 else 4.05), z), .012, .036), ((sd * 1.06, Y(RA - .65), z), .012, .036)], AL, n(8, 4, 4), 5.) for z in (.62, .82)]; [D.box((sd * 1.045, Y(q), .80), (.02, .04, .40), FRM) for q in ((3.85, 4.2) if E else (4.15, 4.95))] if lod < 2 else None
        if lod < 2: guard(D, Y(RA), .46, .58, 20, 160, .155, TRIM, n(20, 9), 5, .03, .012, .1, cx=sd * .98); D.box((sd * .98, Y(RA + .70), .47), (.30, .012, .34), RUB, .003 if f0 else 0); f0 and text(D, 'SÃO TELMO', .032, WHITE, facing((sd * .98, Y(RA + .708), .50), (0, 1, 0)), res=1)
        if lod < 2:
            for i in range(0 if E and sd < 0 else int((L - 2.4) / .5)): c.patch('x', [(Y(2.25 + i * .5), 1.035), (Y(2.45 + i * .5), 1.035), (Y(2.45 + i * .5), 1.080), (Y(2.25 + i * .5), 1.080)], REFL if i % 2 else Mat('f2f2ec', .25), off=.006, thick=.004, sgn=sd, nu=2, nv=2)
    # rear: two doors, locking bars, hinges, lamps, bumper
    yb = Y(L); zm = (HB + .92) / 2
    for z in (.955, HB - .035): beam(D, [((-xb + .02, yb + .001, z), .036, .012), ((xb - .02, yb + .001, z), .036, .012)], AL, n(10, 6, 4), 5.) if 0 else D.box((0, yb + .003, z), (W - .04, .024, .072), AL, .008 if f0 else 0, 2)
    for sd in (1, -1):
        D.box((sd * (xb - .03), yb + .003, zm), (.060, .024, HB - 1.04), AL, .008 if f0 else 0, 2); blister(D, rr(1.105, HB - 1.10, .02, n(3, 1, 1)), .022, PAINT2, facing((sd * .557, yb - .002, zm), (0, 1, 0)), -.01, .012, .05, n(2, 1, 1))
        if lod < 2:
            for x in (.16, .72):
                D.tube([(sd * x, yb + .048, 1.00), (sd * x, yb + .048, HB - .08)], .015, AL, n(10, 5)); [D.box((sd * x, yb + .036, z), (.075, .036, .055), GUN, .008 if f0 else 0, 2) for z in (1.06, 1.75, 2.45, HB - .14)]
                pipe(D, [(sd * x, yb + .060, 1.50), (sd * (x + .06), yb + .072, 1.49), (sd * (x + .34), yb + .064, 1.47)], .012, GUN, n(8, 4), 3); f0 and D.box((sd * (x + .31), yb + .046, 1.475), (.06, .03, .05), GUN, .006, 1)
            if f0: [(D.box((sd * (xb - .055), yb + .022, z), (.13, .026, .06), GUN, .007, 2), D.tube([(sd * (xb - .012), yb + .026, z - .045), (sd * (xb - .012), yb + .026, z + .045)], .014, GUN, 8)) for z in (1.15, 1.75, 2.45, HB - .23)]; E or text(D, 'TRANSLITORAL', .062, Mat('26313a', .5), facing((sd * .44, yb + .0225, 2.80), (0, 1, 0)), 'righteous-latin-400', 1, .46); [D.box((sd * (.14 + i * .22), yb + .0215, 1.24), (.20, .003, .045), REFL if i % 2 else Mat('f2f2ec', .25)) for i in range(4)]
        T = facing((sd * .86, Y(L - .06), .79), (0, 1, 0)); q = Builder(); blister(q, rr(.40, .13, .03, n(4, 2, 1)), .05, TRIM, None, -.03, .03, .1, n(3, 1, 1))
        for x, w, k in ((.135, .105, TAIL), (.030, .090, BRAKE), (-.060, .075, (INDL, INDR)[sd < 0]), (-.140, .065, REV)): blister(q, rr(w, .096, .02, n(4, 2, 1)), .014, k, M4(None, (-sd * -x if 0 else -sd * x, 0, .046)), -.004, .10, .25, n(4, 1, 1))
        D.merge(q, T); D.box((sd * .86, Y(L - .15), .79), (.05, .16, .05), FRM)
    beam(D, [((-1.09, Y(L - .10), .53), .030, .055), ((1.09, Y(L - .10), .53), .030, .055)], AL, n(10, 6, 4), 5.); [D.box((sd * .55, Y(L - .18), .63), (.06, .10, .22), FRM) for sd in (1, -1)]
    if lod < 2: tagplate(D, facing((0, Y(L - .055), .535), (0, 1, 0)), 'TMR4E28' if E else 'KVD3H81', .40, .13, lod); E and bau.dress(c, Y, L, HB)
    c.x.update(helm=[.225, 1.047], floor=1.02, H=HB, wr=.46, ww=.27, track=1.0, wheel='truck', axles=[round(L / 2 - 1.20, 4), round(L / 2 - RA, 4)]); return c


FRM = Mat('222326', .6, .3)


# ------------------------------------------------------------------ buggy
def duna():
    """Duna: fibreglass beach buggy with a roll cage and the engine in the open."""
    L, W = 3.30, 1.66; cage = Mat('e9e9ea', .3, .35)
    pk = dict(gr=Pocket([(-.17, .50), (.17, .50), (.19, .575), (-.19, .575)], -1, .03, .035, far=TRIM))
    s = dict(L=L, W=W, wr=.36, ww=.30, arch=.42, track=.74, wheel='off', demo='f08a24', no_interior=True, open_top=True, well_x=.42, pockets=pk, budget={1: 17000, 2: 4200},
             axles=[dict(s=.62), dict(s=2.66)], barrel=.10,
             levels=[
                 dict(w=.60, f=.30, r=.30, df=.5, dr=.4, z=[(0, .30), (L, .34)], mat='black'),
                 dict(w=.70, f=.14, r=.14, df=.5, dr=.4, z=[(0, .33), (L, .36)]),
                 dict(w=.79, f=.03, r=.03, df=.5, dr=.45, z=[(0, .46), (1.6, .42), (L, .50)], fl=1),
                 dict(w=.81, f=.0, r=.0, df=.5, dr=.45, z=[(0, .56), (1.6, .56), (L, .62)], fl=1.2),
                 dict(w=.76, f=.06, r=.05, df=.5, dr=.5, z=[(0, .64), (1.6, .68), (L, .72)], cz=1, sharp=True, fl=1.3)],
             top=dict(z=[(0, .56), (.6, .72), (1.2, .70), (1.7, .66), (2.4, .74), (L, .72)], crown=[(0, .05), (.7, .10), (1.2, .06), (2.4, .02), (L, .03)], round=.07, haunch=[(.62, .13, .34, .56), (2.66, .15, .38, .56)]),
             cabin=dict(w=.58, f=1.05, r=2.40, df=.2, dr=.2, nf=4, nr=4), roof=dict(w=.5, f=1.2, r=2.2, df=.2, dr=.2, z=[(1.2, 1.4)]),
             pillars=(.72, .85, 1.42, 1.50, 2.12, 2.42), flares=[(.62, .42, .05, .13), (2.66, .42, .06, .14)], floor=.38)

    def tub(c, q):
        k = c.lod; y0, y1 = float(c.y(1.17)), float(c.y(2.36)); m = Mat('1b1b1d', .9); stack(q, [(.375, .47, y0 + .05, y1 - .05, .10, .10), (.40, .50, y0 + .02, y1 - .02, .12, .12), (.60, .535, y0, y1, .13, .13), (1.4, .545, y0, y1, .13, .13)], m, (6, 3, 1)[k]); kit.solid_pos(q)
    def well(c, q): y0, y1 = float(c.y(2.72)), float(c.y(3.215)); stack(q, [(.50, .30, y0, y1, .08, .08), (1.4, .32, y0 - .01, y1 + .01, .09, .09)], BLK, (5, 2, 1)[c.lod]); kit.solid_pos(q)
    s['cuts'] = [tub, well]
    s['gaps'] = [dict(axis='z', pts=[(-.36, .22), (-.40, .92)], n=14), dict(axis='z', pts=[(.36, .22), (.40, .92)], n=14), dict(axis='z', pts=[(-.36, .22), (0, .14), (.36, .22)], n=20, smooth=True), dict(axis='z', pts=[(-.40, .92), (.40, .92)], n=14)]

    def det(c):
        D, yy, l, f0 = c.D, lambda q: float(c.y(q)), c.lod, c.lod == 0; n = lambda *a: a[min(l, len(a) - 1)]
        kit.round_lamp(c, .47, .615, .080, -1, HEAD); kit.round_lamp(c, .57, .635, .050, 1, BRAKE); kit.round_lamp(c, .47, .600, .034, 1, (INDL, INDR)); kit.round_lamp(c, .30, .470, .030, -1, (INDL, INDR)); kit.round_lamp(c, .70, .610, .036, 1, TAIL, both=True); kit.grille(c, c.sp['pockets']['gr'], 3, .005, CHROME, 'h', CHROME); kit.emblem(c, 0, .625, -1, .036)
        T = lambda P, r, m=cage, k=5, sides_=(12, 7, 4): pipe(D, P, r, m, n(*sides_), n(k, 3, 2))
        for sd in (1, -1):                                                              # cage
            T([(sd * .565, yy(1.10), .68), (sd * .560, yy(1.20), 1.00), (sd * .535, yy(1.42), 1.36), (sd * .515, yy(1.66), 1.535), (sd * .515, yy(2.02), 1.565), (sd * .530, yy(2.28), 1.42), (sd * .555, yy(2.52), 1.06), (sd * .565, yy(2.68), .82)], .024); T([(sd * .515, yy(1.98), 1.565), (sd * .535, yy(2.03), 1.12), (sd * .545, yy(2.06), .70)], .022, k=3)
            if l < 2:
                for x, q, z in ((.565, 1.095, .690), (.545, 2.06, .70), (.565, 2.69, .815)): p = c.hit('z', sd * x, q)[0]; D.revolve([(.045, -.01), (.045, .006), (.028, .010), (.027, .03)], cage, n(16, 8), 'z', (sd * x, p[1] if p is not None else yy(q), p[2] if p is not None else z))
            q = Builder(); kit.seat_shape(q, 0, 0, 0, .43, 16., Mat('2a323e', .8), Mat('d9d5c8', .7), lod=l, tall=.62); D.merge(q, M4(None, (sd * .27, yy(1.90), .405))) if q.n else None
            # mirror
            r = np.array([sd * .562, yy(1.17), .92]); o = np.array([sd * .765, yy(1.16), 1.015]); T([r, r * .5 + o * .5 + [0, -.01, .03], o + [-sd * .035, -.012, -.01]], .0075, GUN, 3, (7, 4, 3)); O = oval(n(24, 10, 6), 2.8) * [.072, .046]; q = Builder(); loft(q, [np.c_[O * k, np.full(len(O), z)] for k, z in ((.5, -.036), (.82, -.028), (.97, -.012), (1, .004), (.97, .010), (.94, .007))], GUN, True, False); q.poly(np.c_[O * .94, np.full(len(O), .0065)], CHROME); D.merge(q, facing(o, (-sd * .2, 1, .05)))
            if f0: [T([(sd * .27 + e, yy(2.14), .90), (sd * .27 + e * .9, yy(2.045), 1.04), (sd * .27 + e * 1.05, yy(1.985), .92), (sd * .27 + e * 1.3, yy(1.93), .60)], .013, Mat('b3321f', .8), 5, (6,)) for e in (.09, -.09)]
        for z, q in ((1.545, 1.70), (1.565, 2.00), (1.185, 1.300)): D.tube([(-.522 if q > 1.6 else -.545, yy(q), z), (.522 if q > 1.6 else .545, yy(q), z)], .021, cage, n(12, 7, 4))
        if l < 2: [D.tube([(-.19 * s_ - .0 + sd * .31, yy(1.69), 1.60), (-.19 * s_ + sd * .31, yy(1.65), 1.60)], .001, GUN, 3) for s_ in () for sd in ()]; [(lens(D, (x, yy(1.655), 1.625), (0, -1, .02), .055, HEAD, CHROME, n(24, 10), .3, .05, 0), D.tube([(x, yy(1.70), 1.555), (x, yy(1.695), 1.60)], .010, GUN, 6)) for x in (-.36, -.12, .12, .36)]
        # folding screen
        O = rr(1.00, .40, .05, n(6, 3, 1)); T_ = M4(np.c_[[1, 0, 0], [0, math.sin(.55), math.cos(.55)], [0, -math.cos(.55), math.sin(.55)]], (0, yy(1.225), .925)); q = Builder(); q.poly(np.c_[O * .985, np.full(len(O), 0)], GLASS); q.tube(np.c_[np.r_[O, O[:2]], np.zeros(len(O) + 2)], .012, GUN, n(8, 5, 4), caps=False); D.merge(q, T_)
        # dash
        slab(D, chaikin([(yy(1.10), .60), (yy(1.10), .74), (yy(1.18), .790), (yy(1.275), .775), (yy(1.300), .73), (yy(1.26), .60)], n(2, 1, 0)), -.535, .535, Mat('26282c', .55), .012 if f0 else 0); o = np.array([.27, yy(1.46), .86]); c.wheel_pos = o; kit.wheel_rim(D if l else c.__dict__.setdefault('volante', Builder()), o if l else (0, 0, 0), math.radians(28), .165, min(l, 1), Mat('17181a', .5))
        if f0: [kit.dial(D, facing((x, yy(1.292), .752), (0, .92, .40)), r_, v) for x, r_, v in ((.27, .046, .3), (.155, .030, .5), (.375, .030, .6), (-.30, .030, .4))]; [D.box((.03 + i * .035, yy(1.300), .745), (.016, .012, .018), Mat('d8d9d4' if i % 2 else 'c33b2e', .4), .003, 1) for i in range(-2, 2)]; T([(0, yy(1.62), .40), (0, yy(1.60), .60), (0, yy(1.57), .72)], [.012, .009, .008], CHROME, 3); D.sphere((0, yy(1.565), .735), .023, BLK, 8, 12); text(D, 'DUNA', .035, CREAM, facing((-.10, yy(1.296), .752), (0, .92, .40)), 'righteous-latin-400', 1)
        # air-cooled flat four
        y0 = yy(2.965); EN = Mat('8d9297', .36, .8); stack(D, [(.50, .10, y0 - .16, y0 + .15, .03, .03), (.52, .12, y0 - .18, y0 + .17, .04, .04), (.70, .12, y0 - .18, y0 + .17, .04, .04), (.73, .09, y0 - .15, y0 + .14, .04, .04)], EN, n(4, 2, 1))
        for sd in (1, -1):
            for e in (-.085, .085): [D.revolve([(.030, x), (.062, x + .001), (.062, x + .006), (.030, x + .007)], EN, n(20, 9, 6), 'x', (0, y0 + e, .62)) for x in (sd * (.135 + i * .0165) - (.007 if sd < 0 else 0) for i in range(n(8, 4, 2)))]; D.tube([(sd * .10, y0 + e, .62), (sd * .28, y0 + e, .62)], .045, GUN, n(12, 6, 4))
            blister(D, rr(.34, .115, .03, n(4, 2, 1)), .040, Mat('c3202a', .35), M4(np.c_[[0, sd, 0], [0, 0, 1], [sd, 0, 0]], (sd * .262, y0, .62)), -.01, .14, .2, n(3, 1, 1))
        D.revolve([(.0, -.075), (.140, -.075), (.150, -.065), (.150, .040), (.130, .055), (.055, .058), (.045, .075), (0, .075)], Mat('2d2f33', .4, .5), n(36, 16, 8), 'y', (0, y0 - .10, .84)); [D.box((0, y0 - .165, .84), (.26, .004, .010), BLK, rot=Ry(a)) for a in np.arange(6) * math.pi / 6] if f0 else None; q = Builder(); q.revolve([(.0, 0), (.040, 0), (.040, .05), (.095, .055), (.098, .062), (.098, .105), (.090, .115), (.03, .120), (0, .13)], CHROME, n(28, 12, 6), 'z'); D.merge(q, M4(None, (0, y0 + .08, .725)))
        if l < 2: a = np.linspace(0, TAU, n(29, 13)); q = Builder(); q.tube(np.c_[a * 0, .068 * np.cos(a) * 1.0, .068 * np.sin(a)], .007, RUB, 5, caps=False); D.merge(q, M4(None, (0, y0 + .19, .66))); D.revolve([(.02, .165), (.060, .168), (.066, .176), (.060, .186), (.066, .194), (0, .20)], GUN, n(24, 10), 'y', (0, y0, .66))
        for sd in (1, -1): T([(sd * .20, y0 - .08, .545), (sd * .26, y0 + .03, .490), (sd * .27, y0 + .20, .475), (sd * .23, y0 + .34, .505), (sd * .20, y0 + .47, .600)], [.022, .024, .026, .030, .034], CHROME, 5, (14, 8, 5)); q = Builder(); q.revolve([(.028, -.05), (.033, .0), (.036, .006), (.030, .008), (.027, -.02), (0, -.03)], CHROME, n(18, 8, 5), 'z'); D.merge(q, facing((sd * .199, y0 + .474, .606), (0, .8, .6)))
        # bumpers, plate, flag, skid plate
        T([(-.66, yy(.14), .43), (-.56, yy(.0), .445), (-.30, yy(-.085), .455), (.30, yy(-.085), .455), (.56, yy(.0), .445), (.66, yy(.14), .43)], .025, cage, 6); T([(-.32, yy(.05), .52), (-.30, yy(-.075), .56), (0, yy(-.095), .575), (.30, yy(-.075), .56), (.32, yy(.05), .52)], .019, cage, 6); [D.tube([(sd * .30, yy(-.083), .455), (sd * .30, yy(-.075), .56)], .016, cage, n(8, 5, 3)) for sd in (1, -1)]
        T([(-.62, yy(3.18), .46), (-.52, yy(3.33), .47), (-.26, yy(3.405), .475), (.26, yy(3.405), .475), (.52, yy(3.33), .47), (.62, yy(3.18), .46)], .025, cage, 6)
        kit.plate(c, (None, .565), .36, .12, (.012, .016), 'DUN4A27'); T([(-.55, yy(2.72), .80), (-.555, yy(2.76), 1.6), (-.565, yy(2.86), 2.46)], [.006, .0045, .003], GUN, 5, (5, 4, 3))
        G = np.array([[(-.563 + .016 * math.sin(u * 7 + v) * u, yy(2.862 + .30 * u), 2.45 - .17 * v * (1 - .55 * u) - .085 * .55 * u - .02 * u * u) for v in np.linspace(0, 1, 4)] for u in np.linspace(0, 1, n(9, 4, 2))]); D.grid(G, ORANGE); D.grid(G + [.0015, 0, 0], ORANGE, flip=True)
        for sd in (1, -1): kit.lettering(c, 'DUNA', 1.62, .585, sd, .060, WHITE, .003, 'righteous-latin-400', axis='x', wrap=True); c.patch('x', [(1.10, .485), (2.12, .490), (2.12, .505), (1.10, .500)], PAINT2, off=.002, thick=.003, sgn=sd, nu=12, nv=2)
    s['details'] = det
    s['seatpos'] = (.27, 1.92, .42); s['helm'] = [.165, 1.082]
    return s
