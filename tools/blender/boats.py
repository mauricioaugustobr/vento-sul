"""Speedboat, personal watercraft and fishing boat."""
from craft import *

GEL = Mat('f4f2ec', .28); VIN = Mat('ece7da', .62); VDK = Mat('c98a4a', .6); TEAK = Mat('b98a55', .7); SEAM = Mat('3a2c1e', .85); INOX = Mat('d3d7da', .16, .95); GRIP = Mat('17181a', .9); ROPE = Mat('d2bf93', .95); LINE = Mat('0d3b4a', .4)


def hull(b, L, prof, n, m, deck, crown=.05, lip=.045, flare=1.7, full=.72, step=.022, well=None, matfn=None, tail=.03):
    """Closed boat skin. prof(t) -> half beam, sheer z, half chine, chine z, keel z, rake at the stem; m = points on bottom, side, rim and deck.
    well = (t0, t1, floor z, wall): open deck behind a bulwark. matfn(part, u, t): part 'bottom' | 'side' | 'rim' | 'deck' | 'wall' | 'floor'."""
    ts = np.linspace(0, 1, n) ** 1.22; inn = np.zeros(n, int); kb, ks, kr, kd = m; W = 4 if well else 0
    if well: i0, i1 = int(abs(ts - well[0]).argmin()), int(abs(ts - well[1]).argmin()); ts = np.r_[ts[:i0 + 1], ts[i0:i1 + 1], ts[i1:]]; inn = np.r_[np.zeros(i0 + 1, int), np.ones(i1 - i0 + 1, int), np.zeros(n - i1, int)]
    R, K = [], []
    for t, w in zip(ts, inn):
        bm, sz, cx, cz, kz, ry = prof(t); q = min(1, bm / .22); e = max(0, (t - .975) / .025); bm -= tail * e * e; cx -= tail * e * e; bow = max(0, 1 - t / .55); P = []
        u = np.linspace(0, 1, kb + 1); P += [(cx * a, kz + (cz - kz) * a - .02 * q * 4 * a * (1 - a) * (1 - .6 * bow)) for a in u]; x0 = cx + step * q; ex = full + (flare - full) * bow ** .8
        P += [(x0 + (bm - x0) * v ** ex, cz + .004 + (sz - cz - .004) * v) for v in np.linspace(0, 1, ks + 1)]; r = lip * q; a = np.linspace(0, math.pi / 2, kr + 1)[1:]; P += [(bm - r + r * math.cos(k), sz + r * math.sin(k)) for k in a]; xi = bm - r
        if well:
            fz, wall = well[2], well[3]; d = np.linspace(0, 1, kd + 1)[1:]
            if w: f = np.clip((fz - cz) / (sz - cz), 0, 1); xf = min(x0 + (bm - x0) * f ** ex, bm) - wall; xt = bm - max(wall, r * 1.6); P += [(xt + .012, sz + r), (xt, sz + r - .012), (xt * .55 + (xf + .0) * .45, sz * .55 + fz * .45), (xf, fz + .03)] + [((xf - .03) * (1 - k), fz + .012 * (xf * k) ** 1 * 0 + .02 * k * (2 - k)) for k in np.r_[0, d][:-1]] + [(0, fz + .02)]
            else: k_ = np.linspace(0, 1, 4 + kd + 1)[1:]; P += [(xi * (1 - k), sz + r + crown * bm * (1 - (1 - k) ** 2)) for k in k_] + ([(0, sz + r + crown * bm)] if len(k_) < 5 + kd else [])
        else: P += [(xi * (1 - k), sz + r + crown * bm * (1 - (1 - k) ** 2)) for k in np.linspace(0, 1, kd + 1)[1:]]
        P = np.array(P); y = -L / 2 + t * L + .9 * ry * np.clip((sz - P[:, 1]) / max(sz - kz, 1e-6), 0, 1); H = np.c_[P[:, 0], y, P[:, 1]]; R.append(np.r_[H, (H * [-1, 1, 1])[-2:0:-1]])
    R = np.array(R); hm = len(P); zone = ['bottom'] * kb + ['step'] + ['side'] * ks + ['rim'] * kr; zone += ['deck'] * (hm - 1 - len(zone)); at = {}
    for j, z_ in enumerate(zone): at.setdefault(z_, []).append(j)

    def mf(i, j):
        j = j if j < hm - 1 else 2 * (hm - 1) - 1 - j; z_ = zone[j]; k = at[z_]; t = (ts[i] + ts[i + 1]) / 2
        if z_ == 'deck' and well and inn[i] and inn[i + 1]: z_ = 'rim' if j < k[0] + 1 else 'wall' if j < k[0] + 4 else 'floor'
        elif z_ == 'deck' and well and inn[i] != inn[i + 1]: z_ = 'wall'
        return matfn(z_, (j - k[0] + .5) / len(k), t)
    q = Builder(); q.grid(R, GEL, closed_v=True, matfn=mf); q.poly(R[0], matfn('side', .5, 0)); q.poly(R[-1], matfn('side', .6, 1), flip=True); b.merge(kit.solid_pos(q)); return R


def edge(L, prof, t, v=1., out=0., up=0., flare=1.7, full=.72, step=.022):
    """Point on the topside: v = 0 at the chine, 1 at the sheer."""
    bm, sz, cx, cz, kz, ry = prof(t); q = min(1, bm / .22); bow = max(0, 1 - t / .55); x0 = cx + step * q; ex = full + (flare - full) * bow ** .8; z = cz + (sz - cz) * v
    return np.array([x0 + (bm - x0) * v ** ex + out, -L / 2 + t * L + .9 * ry * np.clip((sz - z) / max(sz - kz, 1e-6), 0, 1), z + up])


def tub(q, o, r, z0, z1, m, k=5, slope=.05, base=.05):
    """Cutter for a cockpit: plan outline o, rounded corners, rounded floor edge, leaning sides."""
    o = np.asarray(o, float); ce = (o.max(0) + o.min(0)) / 2; s = (o.max(0) - o.min(0)) / 2; ring = lambda d, z: np.c_[ce + (fillet(o, r, k) - ce) * (1 - np.maximum(d, -.2) / s), np.full(len(o) * (k + 1), z)]
    L = [(slope + base, z0), (slope + base * .45, z0 + base * .14), (slope + base * .12, z0 + base * .45), (slope, z0 + base), (0, (z0 + z1) / 2 + .1), (0, z1)]; p = Builder(); loft(p, [ring(d, z) for d, z in (L if k > 2 else [L[0], L[3], L[5]])], m); q.merge(kit.solid_pos(p))


def cleat(b, p, yaw=0., s=1., m=INOX, n=8):
    q = Builder(); q.box((0, 0, .006), (.05 * s, .10 * s, .012), m, .004, 1); [q.tube([(0, e * .022 * s, 0), (0, e * .022 * s, .034 * s)], .009 * s, m, n) for e in (1, -1)]; q.tube([(0, -.085 * s, .046 * s), (0, -.05 * s, .038 * s), (0, .05 * s, .038 * s), (0, .085 * s, .046 * s)], [.006 * s, .010 * s, .010 * s, .006 * s], m, n); b.merge(q, M4(Rz(yaw), p))


def outboard(c, x, y, z, name='225'):
    """Outboard engine: cowl, leg, gearcase, propeller; origin at the clamp."""
    D, n = Builder(), c.pick; f0 = c.lod == 0; k = n(36, 16, 8); BL = Mat('16181b', .26); O = oval(k, 3.); lv = [(.255, .128, .205, .0), (.285, .152, .235, .0), (.34, .162, .248, .0), (.50, .166, .255, .004), (.62, .160, .248, .012), (.70, .145, .226, .024), (.745, .118, .188, .036), (.768, .078, .130, .046), (.775, .03, .06, .05)]
    G = catmull(np.array(lv), n(3, 1, 1)); G = G if c.lod < 2 else np.array(lv)[[0, 2, 4, 6, 8]]; loft(D, [np.c_[O * [w, d] + [0, s], np.full(k, h)] for h, w, d, s in G], BL, True, True, lambda i, j: PAINT if .355 < (G[i][0] + G[i + 1][0]) / 2 < .415 else BL)
    loft(D, [np.c_[oval(k, 2.6) * [w, d] + [0, s], np.full(k, h)] for h, w, d, s in ((.265, .105, .17, .01), (.18, .075, .135, .02), (.0, .060, .125, .03), (-.20, .050, .125, .04), (-.24, .045, .130, .045))], GUN); O2 = oval(k, 2.4) * [.105, .22] + [0, .09]; [loft(D, [np.c_[O2 * [s, 1] , np.full(k, h)] for s, h in ((.9, -.245), (1, -.250), (1, -.258), (.9, -.262))], GUN)]
    loft(D, [np.c_[oval(k, 2.2) * [w, d] + [0, s], np.full(k, h)] for h, w, d, s in ((-.25, .035, .12, .05), (-.36, .030, .11, .05))], GUN); prof = [(0, -.22), (.018, -.20), (.044, -.13), (.056, -.03), (.056, .10), (.050, .20), (.046, .24)]; D.revolve(prof, GUN, n(20, 10, 6), 'y', (0, .06, -.385)); wing(D, [(-.40, -.02, 0, .22, 0), (-.545, .05, 0, .12, 0)], GUN, 0, 1, .08, 0, n(8, 5, 4), vert=True)
    D.revolve([(.045, .245), (.050, .25), (.046, .34), (.020, .37), (0, .375)], INOX, n(18, 8, 5), 'y', (0, .06, -.385))
    if c.lod < 2:
        for i in range(3): q = Builder(); wing(q, [(.040, .255, 0, .10, 62), (.10, .245, 0, .135, 44), (.150, .250, 0, .115, 34), (.172, .27, 0, .05, 30)], INOX, 0, 1, .06, .03, n(7, 4), sub=n(3, 1)); D.merge(q, M4(Ry(i * TAU / 3), (0, .06, -.385)))
        for sd in (1, -1): D.box((sd * .085, -.135, .10), (.028, .10, .34), GUN, .008 if f0 else 0, 2)
        D.box((0, -.20, .05), (.24, .035, .26), GUN, .01 if f0 else 0, 2); D.tube([(-.13, -.14, .20), (.13, -.14, .20)], .018, INOX, n(10, 5))
    if f0:
        for sd in (1, -1):
            text(D, 'MARESIA', .040, WHITE, facing((sd * .1735, .0, .50), (sd, 0, .02)), 'righteous-latin-400', 2, .30); text(D, name, .048, WHITE, facing((sd * .170, .13, .585), (sd, .10, .07)), 'barlow-condensed-latin-700', 1); [D.box((sd * .150, -.04 + i * .028, .665), (.030, .016, .022), BLK, .004, 1, rot=Ry(-sd * .5)) for i in range(5)]
        pipe(D, [(0, -.20, .25), (0, -.33, .22), (0, -.42, .12), (0, -.44, .0)], .022, RUB, 8, 4)
    c.D.merge(D, M4(None, (x, y, z)))


def bucket(b, x, y, z, lod, m=VIN, m2=ORANGE, w=.50):
    """Helm seat on a pedestal: bolstered base, wrap-around back."""
    q = Builder(); k = (4, 2, 1)[min(lod, 2)]; q.revolve([(.15, 0), (.15, .012), (.055, .03), (.045, .05), (.045, z - .16), (.10, z - .14), (0, z - .139)], INOX, (24, 10, 6)[lod], 'z'); cushion(q, w, .48, .12, m, M4(None, (0, 0, z - .12)), .045, k, .010)
    if lod == 0: [q.tube([(sd * (w / 2 - .03), -.20, z - .01), (sd * (w / 2 - .035), .0, z + .012), (sd * (w / 2 - .03), .18, z + .02)], .030, m2, 10) for sd in (1, -1)]
    B = Builder(); cushion(B, w, .54, .10, m, None, .05, k, .012)
    if lod == 0: [B.tube([(-w / 2 + .06, e, .1075), (w / 2 - .06, e, .1075)], .0035, m2, 6) for e in (-.10, 0, .10)]; [B.tube([(sd * (w / 2 - .035), -.22, .07), (sd * (w / 2 - .03), .0, .095), (sd * (w / 2 - .05), .22, .08)], .032, m2, 10) for sd in (1, -1)]
    q.merge(B, M4(Rx(math.radians(78)), (0, .225, z + .235))); b.merge(q, M4(None, (x, y, 0)))


# ------------------------------------------------------------------ speedboat
def arraia(lod=0):
    """Arraia: open speedboat with a bow lounge and twin outboards."""
    L = 6.6; g = lambda *p: dict(axis='z', pts=list(p), n=22)
    c = Craft(lod, L, 2.32, crease_angle=36, budget={1: 19000, 2: 4300}, ground=None, soft=(.12, .001, .008, 50., .07, 110), gaps=[g((-.20, -2.52), (.20, -2.52)), g((.20, -2.52), (.30, -2.24)), g((.30, -2.24), (-.30, -2.24)), g((-.30, -2.24), (-.20, -2.52)), g((-.72, 2.62), (-.10, 2.62)), g((-.10, 2.62), (-.10, 2.98)), g((-.72, 2.98), (-.72, 2.62)), g((-.10, 2.98), (-.72, 2.98)), g((.72, 2.62), (.10, 2.62)), g((.10, 2.62), (.10, 2.98)), g((.72, 2.98), (.72, 2.62)), g((.10, 2.98), (.72, 2.98))])
    D, n, f0 = c.D, c.pick, lod == 0

    def pr(t):
        bm = 1.14 * (1 - (1 - min(t / .62, 1)) ** 2.3) * (1 - .06 * max(0, (t - .6) / .4) ** 2) + .02
        return bm, .92 - .26 * t ** .7, bm * (.35 + .5 * min(1, t / .5) ** .7), .30 + .42 * max(0, 1 - t / .42) ** 1.6, .0 + .62 * max(0, 1 - t / .34) ** 2.0, 1.05 * max(0, 1 - t / .4) ** 1.2

    def mat(z, u, t):
        if z in ('bottom', 'step'): return GEL
        if z == 'side': return GEL if u < .30 else PAINT2 if u < .40 else PAINT
        return PAINT if z == 'rim' else VIN
    hull(c.B, L, pr, n(64, 28, 14), n((8, 20, 5, 8), (3, 10, 2, 3), (1, 5, 1, 2)), PAINT, matfn=mat); c.skin(c.B); E = lambda t, v=1., o=0., u=0.: edge(L, pr, t, v, o, u); FL = Mat('cfc8b8', .75)
    q = Builder(); tub(q, [(-.90, -.58), (.90, -.58), (.90, 2.40), (-.90, 2.40)], [.26, .26, .16, .16], .34, 1.7, FL, n(6, 3, 1)); tub(q, [(-.27, -2.02), (.27, -2.02), (.64, -.98), (-.64, -.98)], [.12, .12, .16, .16], .60, 1.7, FL, n(5, 3, 1), .04); tub(q, [(-.19, -1.20), (.19, -1.20), (.19, -.40), (-.19, -.40)], .04, .47, 1.7, FL, n(3, 1, 1), .01, .02); c.cuts = [q]
    ts = np.linspace(.004, 1, n(54, 24, 12)); rail = np.array([E(t, 1, .012, .004) for t in ts])
    for sd in (1, -1):
        D.tube(rail * [sd, 1, 1], .026, TRIM, n(10, 6, 4), squash=1.); f0 and D.tube(rail * [sd, 1, 1] + [sd * .021, 0, 0], .009, INOX, 8)
        for u in (.36, .68):                                                            # lifting strakes
            P = []
            for t in np.linspace(.26, .99, n(30, 12, 6)): bm, sz, cx, cz, kz, ry = pr(t); P.append((sd * cx * u, -L / 2 + t * L + .9 * ry * (sz - kz - (cz - kz) * u) / (sz - kz), kz + (cz - kz) * u - .018))
            D.tube(P, .016, GEL, n(6, 4, 3))
        # bow rail with stanchions, cleats
        rl = [(E(t, 1) * [1, 1, 0] + [-.085, 0, pr(t)[1] + h]) * [sd, 1, 1] for t, h in ((.045, .10), (.085, .21), (.15, .265), (.24, .275), (.32, .24), (.372, .06))]; rl[0][0] = sd * .035; pipe(D, rl, .0145, INOX, n(10, 6, 4), n(7, 4, 2))
        if lod < 2:
            for k in (1, 2, 3, 4): p = np.array(rl[k]); D.tube([p, p - [0, 0, (.20, .25, .26, .225)[k - 1]]], .010, INOX, n(8, 4)); D.revolve([(.028, 0), (.028, .006), (.012, .012)], INOX, n(14, 6), 'z', p - [0, 0, (.195, .245, .255, .22)[k - 1]])
            for t in (.13, .60, .965): cleat(D, (E(t) + [-.10, 0, .050]) * [sd, 1, 1], 0, 1.2, INOX, n(8, 4))
        kit.lettering(c, 'ARRAIA', 1.55, .575, sd, .125, WHITE, .004, 'righteous-latin-400', axis='x', wrap=True); kit.lettering(c, 'ST-0417', -1.35, .74, sd, .070, WHITE, .004, axis='x', wrap=True)
    # windscreen on its frame
    k = n(33, 15, 7); a = np.linspace(-1, 1, k); pt = lambda x, f: np.array((x * (.925 - .10 * f), -.70 + .44 * abs(x) ** 2.2 + .33 * f, (.845 + .03 * (1 - x * x)) * (1 - f) + (1.235 - .15 * abs(x) ** 3) * f)); W_ = np.array([[pt(x, f) for x in a] for f in np.linspace(0, 1, n(6, 3, 2))]); D.grid(W_, GLASS)
    D.tube(W_[-1], .013, INOX, n(10, 5, 4)); D.tube(W_[0], .016, TRIM, n(8, 4, 4)); [D.tube(W_[:, i], .011, INOX, n(8, 4, 3)) for i in ((0, k // 3, k - 1 - k // 3, k - 1) if lod < 2 else (0, k - 1))]
    # helm and companion consoles
    dash = [(-.58, .36), (-.60, .84), (-.44, .945), (-.20, .975), (-.045, .925), (-.015, .83), (-.085, .70), (-.17, .60), (-.21, .36)]
    for sd in (1, -1): slab(D, chaikin(dash, n(2, 1, 0)), *((.215, .875) if sd > 0 else (-.875, -.215)), VIN, .022 if f0 else 0); slab(D, chaikin([(-.16, .905), (-.055, .935), (-.028, .915), (-.022, .845), (-.055, .775), (-.16, .775)], n(1, 0, 0)), *((.235, .855) if sd > 0 else (-.855, -.235)), Mat('24272b', .5), .010 if f0 else 0) if lod < 2 else None
    kit.wheel_rim(D, np.array([.46, .24, 1.0]), math.radians(32), .17, 0 if f0 else 1, Mat('17181a', .5)); D.tube([(.46, -.04, .845), (.46, .20, .985)], [.032, .022], INOX, n(12, 6, 4))
    if f0:
        for x, r, v in ((.335, .042, .35), (.46, .034, .5), (.585, .042, .3)): kit.dial(D, facing((x, -.020, .878), (0, .97, .22)), r, v)
        D.box((.735, -.024, .876), (.15, .012, .095), BLK, .008, 2, rot=Rx(-.22)); D.box((.735, -.0165, .8775), (.125, .004, .072), Mat('2f8fa3', .3, 0, 'lamp'), rot=Rx(-.22)); [D.box((.29 + i * .036, -.024, .805), (.020, .012, .014), INOX, .003, 1) for i in range(5)]; D.box((-.55, -.026, .87), (.40, .014, .10), Mat('1b1d20', .5), .008, 2); [D.revolve([(.052, 0), (.052, .010), (.040, .014), (.034, .004), (0, .004)], GUN, 20, 'x', (sd * .858, y_, .60)) for sd in (1, -1) for y_ in (.35, 1.35)]
        D.box((.80, .16, .82), (.07, .16, .05), GUN, .015, 2); [pipe(D, [(.785 + e, .16, .84), (.785 + e, .13, .93), (.785 + e, .12, .965)], [.010, .009, .013], INOX, 8, 3) for e in (0, .035)]; text(D, 'ARRAIA', .040, GUN, facing((-.55, -.0185, .87), (0, .97, .10)), 'righteous-latin-400', 1)
    for x in (.46, -.46): bucket(D, x, .78, .56 - .34, lod) if 0 else D.merge((lambda b_: (bucket(b_, 0, 0, .22, lod), b_)[1])(Builder()), M4(None, (x, .78, .34)))
    # rear bench, bow cushions, sun deck
    for x in (-.565, 0, .565): cushion(D, .555, .50, .11, VIN, M4(None, (x, 2.00, .59)), .04, n(4, 2, 1)); q = Builder(); cushion(q, .555, .40, .10, VIN, None, .04, n(4, 2, 1)); f0 and [q.tube([(-.21, e, .1075), (.21, e, .1075)], .0035, ORANGE, 6) for e in (-.07, .07)]; D.merge(q, M4(Rx(math.radians(80)), (x, 2.30, .90)))
    D.box((0, 2.02, .475), (1.70, .54, .24), VIN, .02 if f0 else 0, 2)
    if lod < 2:
        for sd in (1, -1): q = Builder(); o = np.array([(sd * .215, -1.10), (sd * .555, -1.10), (sd * .27, -1.93), (sd * .09, -1.93)])[::sd]; blister(q, fillet(o, .05, n(4, 2)), .075, VIN, M4(None, (0, 0, .70)), -.10, .22, .35, n(4, 1)); D.merge(q)
    for x in (.41, -.41): blister(D, rr(.58, .33, .05, n(4, 2, 1), x, 2.80), .028, Mat('d9cfb8', .8) if 0 else VDK, M4(None, (0, 0, .705)), -.03, .25, .2, n(3, 1, 1))
    f0 and [D.box((sd * .41, 2.80 + e, .7345), (.52, .006, .0025), SEAM) for sd in (1, -1) for e in (-.12, -.06, 0, .06, .12)]
    pipe(D, [(-.95, 2.55, .74), (-.93, 2.62, 1.16), (-.70, 2.68, 1.52), (.70, 2.68, 1.52), (.93, 2.62, 1.16), (.95, 2.55, .74)], .024, INOX, n(12, 7, 4), n(6, 4, 2)); D.revolve([(.0, .035), (.028, .03), (.034, 0), (.034, -.02), (.016, -.04), (0, -.04)], INOX, n(14, 6, 4), 'z', (0, 2.68, 1.57)); f0 and [lens(D, (x, 2.655, 1.565), (0, 1, -.1), .038, HEAD, GUN, 18) for x in (.45, -.45)]
    outboard(c, .42, 3.42, .62); outboard(c, -.42, 3.42, .62)
    p = E(.012); D.box((0, p[1] + .16, .985), (.075, .11, .045), INOX, .014 if f0 else 0, 2); [D.box((sd * .040, p[1] + .16, .985), (.014, .075, .028), LRED if sd > 0 else LGREEN, .005 if f0 else 0) for sd in (1, -1)]; D.tube([(-.10, 2.9, .70), (-.10, 2.9, .705)], .001, INOX, 3) if 0 else None
    if lod < 2: D.revolve([(.035, 0), (.035, .008), (.026, .012), (0, .012)], INOX, n(18, 8), 'z', (.70, 3.08, .70)); D.tube([(0, 3.05, .70), (0, 3.05, 1.35)], .010, INOX, n(8, 4)); D.sphere((0, 3.05, 1.375), .026, Mat('fff4d6', .3, 0, 'lamp'), 7, 10); a_ = np.linspace(0, TAU, n(17, 9)); D.tube(np.c_[0 * a_, -2.525 + .035 * np.cos(a_), .695 + .040 * np.sin(a_)], .010, INOX, 6, caps=False)
    c.x.update(H=1.3, seat=[.46, .76, .56], wheelpos=[.46, .24, 1.0], helm=[.17, 1.012], motors=[[.42, 3.5, .2], [-.42, 3.5, .2]], mass=1150, waterline=.36); return c


# ------------------------------------------------------------------ personal watercraft
def espuma(lod=0):
    """Espuma: personal watercraft."""
    L = 3.1; g = lambda *p, s=False: dict(axis='z', pts=list(p), n=26, smooth=s)
    c = Craft(lod, L, 1.14, crease_angle=38, budget={1: 13000, 2: 3000}, ground=None, soft=(.12, .001, .007, 50., .06, 110), gaps=[g((-.17, -1.12), (-.245, -.80), (-.205, -.44), s=True), g((.17, -1.12), (.245, -.80), (.205, -.44), s=True), g((-.205, -.44), (0, -.40), (.205, -.44), s=True), g((-.17, -1.12), (0, -1.20), (.17, -1.12), s=True)]); D, n, f0 = c.D, c.pick, lod == 0

    def pr(t):
        bm = .56 * (1 - (1 - min(t / .5, 1)) ** 2.2) * (1 - .08 * max(0, (t - .6) / .4)) + .02
        return bm, .52 - .10 * t, bm * (.45 + .45 * min(1, t / .5)), .24 + .24 * max(0, 1 - t / .4) ** 1.5, .02 + .34 * max(0, 1 - t / .32) ** 2, .5 * max(0, 1 - t / .4) ** 1.2
    hull(c.B, L, pr, n(54, 24, 12), n((6, 9, 4, 6), (3, 5, 2, 3), (1, 2, 1, 2)), PAINT2, .16, .035, 1.3, .8, .014, matfn=lambda z, u, t: GRIP if z in ('bottom', 'step') else PAINT2 if z in ('side', 'rim') else PAINT2); H = Builder()
    fus(H, [(-1.40, .50, .04, .03, .06, 2.2), (-1.30, .52, .13, .085, .09, 2.3), (-1.10, .545, .235, .165, .12, 2.4), (-.85, .57, .305, .245, .15, 2.5), (-.58, .60, .335, .305, .18, 2.6), (-.36, .62, .315, .330, .20, 2.7), (-.16, .62, .255, .285, .20, 2.7), (.04, .61, .205, .180, .20, 2.7), (.30, .59, .185, .145, .20, 2.7), (.80, .59, .185, .175, .20, 2.7), (1.12, .58, .180, .160, .20, 2.7), (1.26, .56, .150, .10, .18, 2.5)], PAINT, n(48, 22, 12), dens=n(.035, .08, .2)); c.B.merge(kit.solid_pos(H)); c.skin()
    q = Builder(); [tub(q, [(min(sd * .268, sd * .455), -.13), (max(sd * .268, sd * .455), -.13), (max(sd * .268, sd * .455), 1.70), (min(sd * .268, sd * .455), 1.70)], [.06, .06, .02, .02], .315, 1.2, PAINT2, n(4, 2, 1), .02, .03) for sd in (1, -1)]; tub(q, [(-.44, 1.285), (.44, 1.285), (.44, 1.75), (-.44, 1.75)], .03, .335, 1.2, PAINT2, n(4, 2, 1), .02, .03); c.cuts = [q]
    # saddle
    s = Builder(); SE = Mat('1d1f23', .78); fus(s, [(-.12, .735, .05, .04, .05, 2.4), (-.04, .745, .105, .055, .08, 2.6), (.10, .748, .150, .062, .10, 2.7), (.30, .748, .180, .068, .12, 2.8), (.48, .752, .192, .076, .13, 2.8), (.56, .765, .194, .100, .14, 2.8), (.66, .775, .193, .112, .15, 2.8), (.92, .780, .185, .098, .15, 2.8), (1.14, .775, .165, .070, .14, 2.7), (1.24, .760, .125, .035, .10, 2.5), (1.28, .750, .06, .01, .05, 2.3)], SE, n(40, 18, 10), dens=n(.03, .08, .2), matfn=lambda y, a: PAINT2 if y > -.02 and (14 < a < 24 or 156 < a < 166) and lod < 2 else SE); D.merge(s)
    if f0:
        for y in (.18, .30, .42, .76, .90, 1.04): p = [c_ for c_ in np.linspace(-.13, .13, 11)]; zt = lambda x, y_=y: (.748 + float(np.interp(y_, (.1, .3, .48, .56, .66, .92, 1.14), (.062, .068, .076, .1, .112, .098, .07)))) - .10 * x * x * 6; D.tube([(x, y, zt(x) + .001) for x in p], .0032, Mat('3a3d42', .8), 5)
    # handlebar pod, display, levers, mirrors
    q = Builder(); fus(q, [(-.50, .955, .06, .02, .10, 2.4), (-.44, .985, .115, .045, .14, 2.6), (-.34, 1.015, .125, .060, .17, 2.6), (-.25, 1.02, .100, .050, .16, 2.6), (-.20, 1.01, .05, .03, .10, 2.4)], TRIM, n(28, 14, 8), dens=n(.03, .08, .15)); D.merge(q); pipe(D, [(-.37, -.155, 1.095), (-.23, -.235, 1.090), (-.10, -.305, 1.075), (.10, -.305, 1.075), (.23, -.235, 1.090), (.37, -.155, 1.095)], .0135, GUN, n(10, 6, 4), n(5, 3, 1)); blister(D, rr(.17, .095, .035, n(4, 2, 1)), .030, TRIM, facing((0, -.268, 1.088), (0, .45, .9)), -.02, .22, .3, n(4, 1, 1))
    for sd in (1, -1):
        D.tube([(sd * .245, -.227, 1.0905), (sd * .375, -.152, 1.096)], .0205, GRIP, n(12, 7, 4))
        if f0: [D.tube([(sd * (.258 + i * .012), -.2195 + i * .0069, 1.091 + i * .0005), (sd * (.262 + i * .012), -.2172 + i * .0069, 1.0912 + i * .0005)], .0222, GRIP, 12) for i in range(9)]
        if lod < 2: pipe(D, [(sd * .20, -.262, 1.080), (sd * .27, -.285, 1.078), (sd * .345, -.225, 1.083)], [.009, .007, .008], GUN, n(8, 4), 4)
        p = np.array([sd * .335, -.62, 1.02]); r = c.hit('z', sd * .255, -.60)[0]; r = np.array(r) if r is not None else p - [0, 0, .2]; pipe(D, [r - [0, 0, .02], r * .4 + p * .6 + [0, -.01, 0], p - [0, 0, .02]], [.030, .022, .020], TRIM, n(10, 6, 4), 3); O = oval(n(28, 12, 6), 3.) * [.088, .056]; q = Builder(); loft(q, [np.c_[O * k, np.full(len(O), z)] for k, z in ((.40, -.07), (.72, -.060), (.93, -.030), (1, .0), (.98, .012), (.94, .008))], PAINT, True, False); q.poly(np.c_[O * .94, np.full(len(O), .0075)], CHROME); D.merge(q, facing(p, (-sd * .12, 1, .02)))
        kit.strip(c, [(sd * .075, .640), (sd * .165, .705), (sd * .235, .725)], .017, HEAD, -1, .002, n(10, 6, 4), n(16, 8, 4), .7); kit.strip(c, [(sd * .070, .615), (sd * .165, .675), (sd * .245, .695)], .007, TRIM, -1, .002, n(6, 4, 3), n(16, 8, 4), 1.)
        if lod < 2:
            for i in range(4): c.patch('x', [(-.62 + i * .075, .655), (-.585 + i * .075, .655), (-.555 + i * .075, .745), (-.59 + i * .075, .745)], BLK, off=.003, thick=.004, sgn=sd, nu=3, nv=5)
            [D.box((sd * .36, -.05 + i * .068, .3185), (.155, .022, .007), GRIP, .002 if f0 else 0, 1) for i in range(20)]
        rail = np.array([edge(L, pr, t, 1, .008, .002, 1.3, .8, .014) for t in np.linspace(.006, 1, n(40, 18, 9))]) * [sd, 1, 1]; D.tube(rail, .020, TRIM, n(10, 6, 4)); beam(D, [((sd * .545, .88, .285), .012, .016), ((sd * .565, 1.0, .275), .020, .030), ((sd * .565, 1.35, .265), .020, .032), ((sd * .550, 1.50, .270), .012, .018)], TRIM, n(12, 6, 4), 3.)
        kit.lettering(c, 'ESPUMA', .42, .365, sd, .075, PAINT, .003, 'righteous-latin-400', axis='x', wrap=True); kit.lettering(c, 'ST-1190', -.62, .425, sd, .046, WHITE, .003, axis='x', wrap=True)
    a = np.linspace(-1, 1, n(17, 9, 5)); VZ = np.array([[(x * (.225 - .05 * f), -.62 + .16 * abs(x) ** 2 + .15 * f, .895 - .06 * abs(x) ** 2.4 + (.155 - .05 * abs(x) ** 2) * f) for x in a] for f in np.linspace(0, 1, n(6, 3, 2))]); D.grid(VZ, Mat('0d1013', .08)); D.grid(VZ + [0, .006, 0], Mat('0d1013', .08), flip=True); D.tube(VZ[-1], .005, TRIM, n(6, 4, 3))
    if f0:
        D.box((0, -.285, 1.128), (.10, .055, .006), BLK, .003, 1, rot=Rx(-.45)); q = Builder(); blister(q, rr(.135, .080, .02, 4), .012, BLK, None, -.01, .1, .1, 3); q.poly(np.c_[rr(.115, .060, .012, 3), np.full(16, .0165)], Mat('49c3cf', .3, 0, 'lamp')); text(q, '88', .030, INK, M4(None, (-.02, 0, .0175)), res=1); D.merge(q, facing((0, -.455, 1.065), (0, .75, .66))); text(D, 'ESPUMA', .017, WHITE, facing((0, -.2495, 1.120), (0, .45, .9)), 'righteous-latin-400', 1); kit.emblem(c, 0, .645, -1, .030) if c.hit('y', 0, .645, -1)[0] is not None else None
    # stern: jet, bucket, handle, step
    D.revolve([(.115, -.16), (.115, -.02), (.095, .0), (.085, -.004), (.080, -.10), (0, -.12)], GUN, n(28, 12, 7), 'y', (0, 1.56, .205)); D.revolve([(.072, -.02), (.066, .075), (.058, .078), (.056, .0), (0, -.02)], INOX, n(24, 10, 6), 'y', (0, 1.56, .205)); pipe(D, [(-.15, 1.18, .60), (-.15, 1.34, .66), (.15, 1.34, .66), (.15, 1.18, .60)], .016, INOX, n(10, 6, 4), n(5, 3, 1))
    if lod < 2: [D.box((sd * .10, 1.60, .235), (.012, .14, .06), GUN, .004 if f0 else 0, 1) for sd in (1, -1)]; q = Builder(); a = np.linspace(math.pi * .1, math.pi * .9, n(13, 7)); q.grid(np.array([[(.10 * math.cos(t), y, .10 * math.sin(t)) for t in a] for y in (-.02, .10)]), GUN); D.merge(q, M4(None, (0, 1.60, .222))); [D.box((0, 1.33 + i * .038, .3385), (.80, .016, .006), GRIP, .002 if f0 else 0, 1) for i in range(5)]; pipe(D, [(-.13, 1.535, .30), (-.13, 1.60, .10), (.13, 1.60, .10), (.13, 1.535, .30)], .011, INOX, n(8, 4), 4); [D.box((sd * .41, 1.545, .40), (.085, .014, .030), Mat('c3141c', .25), .004 if f0 else 0) for sd in (1, -1)]; a_ = np.linspace(0, TAU, n(17, 9)); D.tube(np.c_[0 * a_, -1.290 + .024 * np.cos(a_), .425 + .028 * np.sin(a_)], .007, INOX, 6, caps=False)
    c.x.update(H=1.15, seat=[0, .22, .82], bars=[[.31, -.1895, 1.0935], [-.31, -.1895, 1.0935]], pegs=[[.36, .09, .322], [-.36, .09, .322]], motors=[[0, 1.6, .22]], mass=330, waterline=.24); return c


# ------------------------------------------------------------------ fishing boat
def tyre(b, p, r, w, lod, n=(28, 12, 7)):
    a = np.linspace(0, TAU, n[lod] + 1); b.tube(np.c_[0 * a, r * np.cos(a), r * np.sin(a)] + np.asarray(p), w, Mat('17171a', .95), (12, 7, 4)[lod], caps=False)


def crate(b, x, y, z, m, lod, fish=0, rz=0., rng=None):
    """Fish box: thick rim, ribbed sides, handles; filled with ice and fish."""
    q = Builder(); k = (4, 1, 1)[lod]; o = lambda w, d, h: np.c_[rr(w, d, .035, k), np.full(4 * (k + 1), h)]; loft(q, [o(.50, .38, 0), o(.52, .40, .02), o(.545, .425, .255), o(.575, .455, .262), o(.575, .455, .285), o(.545, .425, .29), o(.515, .395, .285), o(.49, .37, .05)], m, True, True)
    if lod == 0: [(q.box((sd * .268, e, .14), (.012, .022, .21), m, .003, 1), q.box((e * 1.25, sd * .208, .14), (.022, .012, .21), m, .003, 1)) for sd in (1, -1) for e in (-.12, 0, .12)]
    if fish:
        q.poly(np.c_[rr(.51, .39, .03, k), np.full(4 * (k + 1), .215)], Mat('e6eef1', .35))
        if lod == 0:
            for i in range(9): a = rng.uniform(-.5, .5); p = np.array([rng.uniform(-.14, .14), rng.uniform(-.11, .11), .232 + i * .004]); f = Builder(); fus(f, [(-.13, 0, .004, .006, .006, 2), (-.09, 0, .018, .022, .022, 2), (-.02, 0, .024, .032, .030, 2), (.06, 0, .015, .019, .018, 2), (.10, 0, .005, .008, .008, 2), (.135, 0, .004, .032, .030, 2)], Mat(('9fb3ba', 'b8c4c6', 'c98f7d')[i % 3], .25, .35), 10, dens=.03); q.merge(f, M4(Rz(a + math.pi * (i % 2)) @ Ry(math.pi / 2), p))
    b.merge(q, M4(Rz(rz), (x, y, z)))


def traineira(lod=0):
    """Traineira "Boa Hora": painted wooden fishing boat with wheelhouse, gallows, winch and nets."""
    L = 10.4; m = c_ = None; FZ = .80; HX, H0, H1, HB, HT = .95, -.85, 1.45, .78, 2.72
    hx = lambda z: HX - .035 * (z - HB) / 1.94
    Wn = dict(f0=Pocket([(-.80, 1.93), (-.30, 1.93), (-.30, 2.52), (-.78, 2.52)], -1, .05, .02, False, SEAM, (28, 12, 8)[min(lod, 2)], 'y', .985, None, GLASS), f1=Pocket([(-.25, 1.93), (.25, 1.93), (.25, 2.52), (-.25, 2.52)], -1, .05, .02, False, SEAM, (28, 12, 8)[min(lod, 2)], 'y', .985, None, GLASS), f2=Pocket([(.30, 1.93), (.80, 1.93), (.78, 2.52), (.30, 2.52)], -1, .05, .02, False, SEAM, (28, 12, 8)[min(lod, 2)], 'y', .985, None, GLASS), a=Pocket([(-.66, 1.93), (-.10, 1.93), (-.10, 2.52), (-.66, 2.52)], 1, .05, .02, True, SEAM, (28, 12, 8)[min(lod, 2)], 'x', .985, None, GLASS), b=Pocket([(.02, 1.93), (.56, 1.93), (.56, 2.52), (.02, 2.52)], 1, .05, .02, True, SEAM, (28, 12, 8)[min(lod, 2)], 'x', .985, None, GLASS), d=Pocket([(.80, 1.95), (1.20, 1.95), (1.20, 2.40), (.80, 2.40)], 1, .06, .02, True, SEAM, (28, 12, 8)[min(lod, 2)], 'x', .985, None, GLASS), r=Pocket([(-.45, 2.0), (.45, 2.0), (.45, 2.45), (-.45, 2.45)], 1, .05, .02, False, SEAM, (28, 12, 8)[min(lod, 2)], 'y', .985, None, GLASS))
    c = Craft(lod, L, 3.4, crease_angle=36, budget={1: 30000, 2: 7000}, ground=None, soft=(.12, .001, .008, 50., .07, 120), windows=Wn, gaps=[dict(axis='x', pts=[(.70, .90), (.70, 2.56), (1.30, 2.56), (1.30, .90), (.70, .90)], n=70)]); D, n, f0 = c.D, c.pick, lod == 0

    def pr(t):
        bm = 1.62 * (1 - (1 - min(t / .52, 1)) ** 2.1) * (1 - .22 * max(0, (t - .6) / .4) ** 2) + .03; sz = 1.42 + .62 * max(0, 1 - t / .55) ** 2 + .22 * max(0, (t - .65) / .35) ** 2
        return bm, sz, bm * (.40 + .42 * min(1, t / .45)), .48 + .55 * max(0, 1 - t / .4) ** 1.6, -.28 + .9 * max(0, 1 - t / .28) ** 2.2, 1.0 * max(0, 1 - t / .35) ** 1.2
    AF = Mat('8e2f22', .8); DK = Mat('c7a878', .78); E = lambda t, v=1., o=0., u=0.: edge(L, pr, t, v, o, u, 1.5, .62, .01); house = Mat('f2ead8', .5); full = lambda z, u, t: AF if z in ('bottom', 'step') or z == 'side' and u < .07 else GEL if z == 'side' and u < .11 else PAINT2 if z == 'rim' or z == 'side' and u > .90 else DK if z in ('deck', 'floor') else Mat('e9e1cc', .6) if z == 'wall' else PAINT
    hull(c.B, L, pr, n(72, 30, 16), n((6, 28, 3, 8), (3, 12, 1, 4), (1, 6, 1, 2)), PAINT, .05, .03, 1.5, .62, .01, (.235, .955, FZ, .075), full); hs = Builder(); lv = [(HB, hx(HB), H0, H1), (1.40, hx(1.40), H0 + .01, H1 - .005), (HT, hx(HT), H0 + .05, H1 - .02)]
    stack(hs, [(z, w, a, b, .10, .10) for z, w, a, b in lv], house, n(6, 3, 1), mf=lambda i, j: PAINT if i == 0 else house); kit.solid_pos(hs); c.B.merge(hs); c.skin(hs)
    # wheelhouse: frames, door, lining, wheel
    if lod < 2:
        for p in Wn.values(): p.rim(c, .017, TEAK, .004, n=n(8, 4), sq=.7)
        IN = Builder(); RV = Builder(); q4 = lambda P, m_: IN.poly(np.array(P, float), m_); T = .045; W2 = Mat('d9d2bd', .65); zf, zc = .815, 2.67; box = [(H0 + T, H1 - T)] * 2
        for sd in (1, -1):
            ys = [(-.66, -.10), (.02, .56), (.80, 1.20)]; y = H0 + T; X = lambda z: sd * (hx(z) - T); st = lambda a, b, lo, hi: b - a > .01 and q4([(X(lo), a, lo), (X(lo), b, lo), (X(hi), b, hi), (X(hi), a, hi)], W2); st(y, H1 - T, zf, 1.93); st(y, H1 - T, 2.52, zc)
            for a, b in ys: st(y, a, 1.93, 2.52); y = b
            st(y, H1 - T, 1.93, 2.52); st(.80, 1.20, 2.40, 2.52)
        for y, xs, lo, hi in ((H0 + T + .03, [(-.80, -.30), (-.25, .25), (.30, .80)], 1.93, 2.52), (H1 - T, [(-.45, .45)], 2.0, 2.45)):
            hw = hx(2) - T; q4([(-hw, y, zf), (hw, y, zf), (hw, y, lo), (-hw, y, lo)], W2); q4([(-hw, y, hi), (hw, y, hi), (hw, y, zc), (-hw, y, zc)], W2); x = -hw
            for a, b in xs + [(hw, hw)]: a - x > .01 and q4([(x, y, lo), (a, y, lo), (a, y, hi), (x, y, hi)], W2); x = b
        q4([(-.92, H0, zf), (.92, H0, zf), (.92, H1, zf), (-.92, H1, zf)], DK); q4([(-.90, H0, zc), (.90, H0, zc), (.90, H1, zc), (-.90, H1, zc)], W2); kit.inward(IN, 1.75, .1, .5)
        for k, p in Wn.items():
            for sd, R_ in p.sides(): f = 'x' if p.axis == 'x' else 'y'; s_ = sd if f == 'x' else p.sg; P0 = [kit.surf(c, a, z, s_, .018, f) for a, z in R_]; reveal(RV, [P0, [q_ + ([-s_ * .045, 0, 0] if f == 'x' else [0, -s_ * .06, 0]) for q_ in P0]], TEAK)
        IN.merge(RV); c.lining = IN
        slab(D, chaikin([(-.80, .82), (-.80, 1.72), (-.55, 1.76), (-.40, 1.66), (-.42, 1.50), (-.50, 1.44), (-.52, .82)], n(1, 0)), -.80, .80, TEAK, .012 if f0 else 0); o = np.array([0, -.36, 1.92]); q = Builder(); a = np.linspace(0, TAU, n(33, 15)); q.tube(np.c_[.24 * np.cos(a), .24 * np.sin(a), 0 * a], .016, VDK, n(9, 5), caps=False); q.tube(np.c_[.17 * np.cos(a), .17 * np.sin(a), 0 * a], .010, VDK, n(7, 4), caps=False); q.revolve([(.05, -.025), (.052, .015), (.035, .028), (0, .030)], Mat('b08d3c', .3, .9), n(18, 8), 'z')
        for i in range(8): t = i * TAU / 8; e = np.array([math.cos(t), math.sin(t), 0]); q.tube([e * .045, e * .12, e * .235, e * .27, e * .33], [.009, .012, .010, .014, .009], VDK, n(8, 4))
        D.merge(q, facing(o, (0, 1, .10))); D.tube([o + [0, -.02, 0], o + [0, -.16, -.02]], .028, Mat('b08d3c', .3, .9), n(10, 5)); D.box((0, -.56, 1.86), (.20, .16, .36), TEAK, .02 if f0 else 0, 2)
        if f0:
            D.sphere((0, -.56, 2.05), (.085, .085, .05), Mat('b08d3c', .25, .9), 9, 18); [kit.dial(D, facing((x, -.462, 1.69), (0, .55, .83)), .05, v) for x, v in ((.32, .4), (.46, .6), (-.34, .5))]; D.box((-.58, -.62, 1.87), (.26, .20, .17), GUN, .015, 2); D.box((-.58, -.516, 1.88), (.19, .008, .11), Mat('2f8fa3', .3, 0, 'lamp')); D.box((.60, -.62, 1.85), (.24, .18, .11), BLK, .012, 2); pipe(D, [(.70, -.54, 1.86), (.78, -.50, 1.78), (.72, -.48, 1.72), (.66, -.50, 1.80)], .006, RUB, 5, 5); D.box((-.62, 1.10, 1.22), (.50, .52, .06), BLUEC, .02, 2); D.box((-.62, 1.10, 1.0), (.46, .48, .38), TEAK, .012, 1)
    top = [(2.705, 1.06, H0 - .20, H1 + .22, .14, .14), (2.72, 1.09, H0 - .23, H1 + .25, .15, .15), (2.765, 1.10, H0 - .24, H1 + .26, .16, .16), (2.785, 1.08, H0 - .22, H1 + .24, .16, .16), (2.825, .80, H0 + .02, H1 - .0, .20, .20), (2.838, .40, H0 + .4, H1 - .4, .16, .16)]; stack(D, top, PAINT, n(6, 3, 1))
    for sd in (1, -1):
        if lod < 2: kit.handle(c, .74, 1.70, .10, INOX) if sd > 0 else None; pipe(D, [(sd * 1.0, H0 + .02, 1.78), (sd * 1.03, H0 + .06, 1.80), (sd * 1.03, .60, 1.80), (sd * .97, .64, 1.78)], .014, INOX, n(8, 4), 3); D.tube([(sd * .98, H0 - .10, 2.85), (sd * .98, H1 + .10, 2.85)], .016, TEAK, n(8, 4)); [D.tube([(sd * .98, y, 2.78), (sd * .98, y, 2.85)], .012, TEAK, n(6, 4)) for y in (-.85, .30, 1.45)]
        a = np.linspace(0, TAU, n(33, 13, 9)); q = Builder(); q.tube(np.c_[0 * a, .20 * np.cos(a), .20 * np.sin(a)], .046, ORANGE, n(12, 7, 4), caps=False); [q.tube([(0, .20 * math.cos(t), .20 * math.sin(t)) for t in np.linspace(u - .22, u + .22, 7)], .0485, WHITE, n(12, 7, 4), caps=False) for u in np.arange(4) * TAU / 4 + .78]; D.merge(q, M4(None, (sd * 1.0, .29, 1.42)))
    # hull: planking seams, rubbing strakes, stem, name
    ts = np.linspace(.02, 1, n(44, 20, 10))
    for sd in (1, -1):
        if f0:
            for v in (.24, .36, .48, .74, .82): D.tube([E(t, v, .0005) * [sd, 1, 1] for t in ts], .0045, Mat('1a3d52', .9) if 0 else SEAM, 4)
        for v, r, m_ in ((.60, .034, GEL), (.905, .030, TEAK)): D.tube([E(t, v, .012) * [sd, 1, 1] for t in ts], r, m_, n(8, 5, 4))
        cap = [((E(t) + [-.045, 0, .036]) * [sd, 1, 1], .085 * min(1, .25 + t * 8), .020) for t in np.linspace(.012, 1, n(44, 20, 12))]; beam(D, cap, TEAK, n(12, 8, 4), 4.)
        if lod < 2:
            for t in np.linspace(.27, .93, 14):                                         # frames inside the bulwark, scuppers outside
                p = E(t, .98); q = E(t, float(np.clip((FZ - pr(t)[3]) / (pr(t)[1] - pr(t)[3]), 0, 1))); D.tube([(p - [.085, 0, .0]) * [sd, 1, 1], (q - [.085, 0, -.02]) * [sd, 1, 1]], .026, Mat('e2d8bf', .65), n(6, 4))
            [c.D.merge((lambda b_: (b_.poly(np.c_[rr(.17, .050, .02, 3), np.zeros(16)], BLK), b_)[1])(Builder()), facing(E(t, .5 + 0 * t) * [sd, 1, 0] + [sd * .004, 0, FZ + .05] if 0 else (E(t, (FZ + .05 - pr(t)[3]) / (pr(t)[1] - pr(t)[3]), .006)) * [sd, 1, 1], (sd, 0, -.25))) for t in (.34, .46, .58, .70, .82)] if f0 else None
        [tyre(D, E(t, .55, .10) * [sd, 1, 1] + [0, 0, .06], .235, .085, lod) for t in (.33, .52, .72)]
        if lod < 2: [D.tube([E(t, .55, .10) * [sd, 1, 1] + [0, 0, .32], E(t, 1.) * [sd, 1, 1] + [0, 0, .05]], .012, ROPE, n(6, 4)) for t in (.33, .52, .72)]
        if f0: c.skin(c.B); kit.lettering(c, 'BOA HORA', -3.36, 1.50, sd, .17, WHITE, .004, 'alfa-slab-one-latin-400', axis='x', wrap=True); c.patch('x', [(-4.22 + .14 * math.cos(t), 1.60 + .085 * math.sin(t)) for t in np.linspace(0, TAU, 25)[:-1]], WHITE, off=.003, thick=.004, sgn=sd, nu=8, nv=3); c.patch('x', [(-4.225 + .05 * math.cos(t), 1.605 + .05 * math.sin(t)) for t in np.linspace(0, TAU, 21)[:-1]], INK, off=.0065, thick=.004, sgn=sd, nu=6, nv=2)
    P = [E(0.0, v, 0) * [0, 1, 1] for v in np.linspace(0, 1, 7)]; k0 = [(0, -L / 2 + t * L + .9 * pr(t)[5], pr(t)[4]) for t in (.30, .22, .15, .08, .03)]; beam(D, [(p, .045, .05) for p in k0] + [(p + [0, -.02, 0], .045, .055) for p in P] + [((0, P[-1][1] - .03, P[-1][2] + .24), .05, .055)], PAINT2, n(10, 6, 4), 4., (0, .7, .7))
    if f0: text(D, 'BOA HORA', .155, WHITE, facing((0, 5.206, 1.18), (0, 1, 0)), 'alfa-slab-one-latin-400', 2); text(D, 'SÃO TELMO', .085, WHITE, facing((0, 5.206, .98), (0, 1, 0)), res=2); [D.box((x, .5 * (-2.6 + 4.6), FZ + .0215), (.007, 7.2, .003), SEAM) for x in np.arange(-1.12, 1.13, .16)]
    # foredeck
    yb = -L / 2; q = Builder(); q.revolve([(.10, -.14), (.10, -.12), (.055, -.10), (.055, .10), (.10, .12), (.10, .14)], GUN, n(20, 10, 6), 'x'); D.merge(q, M4(None, (0, yb + 1.75, 2.0))); D.box((0, yb + 1.75, 1.90), (.40, .30, .10), GUN, .015 if f0 else 0, 2); coil(D, (-.10, yb + 1.75, 2.0), (.10, yb + 1.75, 2.0), .072, .013, 7, ROPE, n(12, 7), 5) if lod < 2 else None
    for sd in (1, -1): D.tube([(sd * .16, yb + 1.10, 1.92), (sd * .16, yb + 1.10, 2.26)], .055, TEAK, n(12, 6, 4)); 
    D.tube([(-.26, yb + 1.10, 2.16), (.26, yb + 1.10, 2.16)], .035, TEAK, n(10, 6, 4))
    if lod < 2: A = Builder(); A.tube([(0, 0, 0), (0, 0, .52)], .022, GUN, n(8, 5)); A.tube(catmull([(-.20, 0, .13), (-.13, 0, .03), (0, 0, -.02), (.13, 0, .03), (.20, 0, .13)], 4), [.012] * 4 + [.022] * 9 + [.012] * 4, GUN, n(8, 5)); A.tube([(0, -.16, .47), (0, .16, .47)], .014, GUN, n(8, 4)); D.merge(A, M4(Rx(1.25), (.0, yb + .30, 2.10)))
    # mast, boom, lights, aerials, radar
    D.tube([(0, .42, 2.80), (0, .42, 5.12)], [.055, .038], TEAK, n(14, 8, 5)); D.tube([(-.78, .42, 4.05), (.78, .42, 4.05)], .026, TEAK, n(10, 6, 4)); D.sphere((0, .42, 5.17), .052, Mat('fff0c0', .3, 0, 'lamp'), n(9, 6, 4), n(14, 8, 5)); rope = lambda a, b, s=.06, r=.007, k=9: D.tube([np.array(a) * (1 - t) + np.array(b) * t - [0, 0, s * 4 * t * (1 - t)] for t in np.linspace(0, 1, n(k, 4, 2))], r, ROPE, n(5, 4, 3)); rope((0, .42, 4.95), (0, yb + .12, 2.24)); rope((0, .42, 4.95), (0, 3.95, 3.10)); [rope((sd * .75, .42, 4.05), (sd * 1.42, 1.3, 1.46), .02) for sd in (1, -1)]
    if lod < 2:
        for sd in (1, -1): D.box((sd * .52, .37, 4.12), (.09, .09, .11), GUN, .015 if f0 else 0, 2); lens(D, (sd * .52, .32, 4.12), (0, -1, -.15), .036, HEAD, GUN, n(18, 8)); q = Builder(); q.revolve([(.05, -.05), (.05, .05)], LRED if sd > 0 else LGREEN, n(16, 8), 'z'); q.revolve([(0, .065), (.035, .062), (.055, .05), (0, .05)], TRIM, n(16, 8), 'z'); q.revolve([(.055, -.05), (.055, -.065), (0, -.065)], TRIM, n(16, 8), 'z'); D.merge(q, M4(None, (sd * 1.03, -.70, 2.90))); D.tube([(sd * .70, 1.35, 2.80), (sd * .72, 1.42, 4.35)], [.009, .004], WHITE, n(6, 4))
        R_ = Builder(); R_.revolve([(0, .085), (.16, .080), (.215, .055), (.225, .02), (.215, -.02), (.10, -.04), (0, -.04)], WHITE, n(32, 14), 'z'); D.merge(R_, M4(None, (0, -.30, 2.98))); D.tube([(0, -.30, 2.82), (0, -.30, 2.95)], .05, WHITE, n(12, 6)); lens(D, (.42, -.86, 2.98), (0, -1, -.05), .085, HEAD, INOX, n(28, 12), .25, .11, 0); D.tube([(.42, -.80, 2.80), (.42, -.80, 2.90)], .022, INOX, n(10, 5)); q = Builder(); q.revolve([(.02, -.16), (.025, -.05), (.04, .02), (.085, .085), (.092, .09), (.075, .085), (.03, .02), (0, .0)], CHROME, n(20, 9), 'y'); D.merge(q, M4(Rz(math.pi), (-.45, -.72, 2.90)))
        G = np.array([[(.0 + .02 * math.sin(u * 7), .46 + .44 * u, 4.88 - .24 * v * (1 - .9 * u) - .11 * u) for v in np.linspace(0, 1, 4)] for u in np.linspace(0, 1, n(9, 4))]); D.grid(G, ORANGE); D.grid(G + [.002, 0, 0], ORANGE, flip=True); q = Builder(); stack(q, [(2.83, .055, -.055, .055, .03, .03), (3.16, .055, -.055, .055, .03, .03)], GUN, n(4, 2)); q.revolve([(.075, 3.17), (.08, 3.18), (.05, 3.20), (0, 3.205)], GUN, n(16, 8), 'z'); D.merge(q, M4(None, (.62, 1.10, 0)))
    # gallows, winch, hold hatch
    for sd in (1, -1): D.tube([(sd * 1.10, 3.95, .80), (sd * 1.02, 3.95, 2.60), (sd * .86, 3.95, 3.02)], .045, YEL2, n(12, 7, 4)); D.tube([(sd * 1.06, 3.92, 1.9), (sd * .98, 3.10, .82)], .028, YEL2, n(8, 5, 3))
    D.tube([(-.88, 3.95, 3.02), (.88, 3.95, 3.02)], .045, YEL2, n(12, 7, 4))
    if lod < 2:
        for x in (-.45, .45): D.tube([(x, 3.95, 3.0), (x, 3.95, 2.86)], .010, INOX, 5); q = Builder(); q.revolve([(.075, -.022), (.080, -.016), (.062, -.004), (.062, .004), (.080, .016), (.075, .022)], GUN, n(20, 10), 'x'); [q.box((s_ * .032, 0, .012), (.008, .07, .22), GUN, .003 if f0 else 0) for s_ in (1, -1)]; D.merge(q, M4(None, (x, 3.95, 2.77))); rope((x, 4.03, 2.77), (x * .7, 2.10, 1.10), .05, .008)
    D.box((0, 2.05, .90), (1.12, .42, .16), GUN, .015 if f0 else 0, 2); q = Builder(); q.revolve([(.24, -.40), (.245, -.385), (.10, -.37), (.10, .37), (.245, .385), (.24, .40), (0, .40)], YEL2, n(30, 14, 8), 'x'); [q.box((sd * .47, 0, -.10), (.06, .16, .36), YEL2, .012 if f0 else 0, 2) for sd in (1, -1)]; D.merge(q, M4(None, (0, 2.05, 1.18))); coil(D, (-.34, 2.05, 1.18), (.34, 2.05, 1.18), .125, .014, n(24, 12, 5), ROPE, n(14, 8, 6), n(5, 4, 3)); lod < 2 and coil(D, (.30, 2.05, 1.18), (-.10, 2.05, 1.18), .152, .014, n(14, 6), ROPE, n(14, 8), n(5, 4)); D.tube([(.52, 2.05, 1.18), (.72, 2.05, 1.18)], .09, GUN, n(18, 9, 5))
    stack(D, [(.81, .46, -2.05, -1.25, .05, .05), (.99, .46, -2.05, -1.25, .05, .05), (1.0, .50, -2.09, -1.21, .05, .05), (1.05, .50, -2.09, -1.21, .05, .05), (1.065, .47, -2.06, -1.24, .05, .05)], TEAK, n(4, 2, 1)); f0 and [D.box((x, -1.65, 1.067), (.008, .78, .004), SEAM) for x in np.arange(-.36, .37, .12)]; lod < 2 and pipe(D, [(-.12, -1.65, 1.06), (-.10, -1.65, 1.12), (.10, -1.65, 1.12), (.12, -1.65, 1.06)], .012, ROPE, n(8, 4), 4)
    # nets, floats, crates, ropes, drums
    rng = np.random.default_rng(4); NET = Mat('3f8f7a', .95); N2 = Mat('2f6f60', .95); bump = lambda p, s, h: h * sum(math.sin(p[0] * a + e) * math.cos(p[1] * b_ + e) for a, b_, e in s) / len(s); S_ = [(rng.uniform(5, 14), rng.uniform(5, 14), rng.uniform(0, 6)) for _ in range(6)]; hz = lambda x, y: max(0, .50 * max(0, 1 - ((x + .58) / .62) ** 2 - ((y - 3.05) / .78) ** 2) ** .55 + (.12 if ((x + .58) / .62) ** 2 + ((y - 3.05) / .78) ** 2 < .97 else 0) * (1 + bump((x, y), S_, 1.4)))
    k = n(34, 14, 7); th = np.linspace(0, TAU, k + 1)[:-1]; rad = np.linspace(1, .0, n(13, 6, 3)); G = np.array([[(-.58 + .62 * r * math.cos(t), 3.05 + .78 * r * math.sin(t), .815 + (hz(-.58 + .62 * r * math.cos(t), 3.05 + .78 * r * math.sin(t)) if r < 1 else 0)) for t in th] for r in rad]); q = Builder(); q.grid(G, NET, closed_v=True); D.merge(kit.solid_pos(q) if 0 else q)
    if f0:
        for i in range(16):
            a0 = rng.uniform(0, TAU); d = rng.uniform(-.6, .6); w = np.array([math.cos(a0), math.sin(a0)]); v = np.array([-w[1], w[0]]); s_ = math.sqrt(1 - d * d) * .97; D.tube([(x, y, .822 + hz(x, y)) for x, y in ((np.array([-.58, 3.05]) + (w * d + v * u * s_ + w * .08 * math.sin(u * 5 + i)) * [.62, .78]) for u in np.linspace(-1, 1, 15))], .009 if i % 3 else .014, N2 if i % 3 else ROPE, 5)
        for i in range(13): a0 = rng.uniform(0, TAU); r = rng.uniform(.1, .85); x, y = -.58 + .62 * r * math.cos(a0), 3.05 + .78 * r * math.sin(a0); q = Builder(); q.revolve([(.022, -.055), (.050, -.045), (.066, -.015), (.066, .015), (.050, .045), (.022, .055)], ORANGE if i % 3 else WHITE, 14, 'z'); D.merge(q, M4(Rx(rng.uniform(.6, 1.5)) @ Rz(0), (x, y, .85 + hz(x, y))))
    CB, CR = Mat('2766a8', .6), Mat('c23b2c', .6); [crate(D, x, y, z, m_, lod, f, a_, rng) for x, y, z, m_, f, a_ in ((.86, 2.78, .815, CB, 0, .05), (.86, 2.78, 1.085, CR, 1, -.04), (.80, 3.28, .815, CB, 1, .10), (-.95, 1.72, .815, CR, 0, 1.5), (-1.08, -1.30, .815, CB, 0, 1.55), (-1.08, -1.30, 1.085, CB, 1, 1.62))]
    if lod < 2: [coil(D, (x, y, .83), (x, y, .83 + h), r, .020, t, ROPE, n(16, 8), n(6, 4)) for x, y, h, r, t in ((.95, -2.0, .14, .19, 4), (.95, -2.0, .10, .13, 3), (.30, 4.45, .12, .17, 4))]
    for x, y, m_ in ((1.05, -1.25, ORANGE), (.98, -.98 - .02, WHITE)) if lod < 2 else (): D.sphere((x, y, 1.02), .17, m_, n(14, 8), n(22, 12)); D.tube([(x, y, 1.17), (x, y, 1.25)], .03, GUN, n(8, 5))
    # rudder, shaft and propeller
    wing(D, [(-.30, 5.02, 0, .46, 0), (.85, 5.10, 0, .34, 0)], AF, 0, 1, .10, 0, n(8, 5, 4), vert=True); D.tube([(0, 4.1, -.05), (0, 4.86, -.10)], .035, INOX, n(8, 5, 4)); [D.merge((lambda b_: (wing(b_, [(.03, -.04, 0, .12, 58), (.14, -.06, 0, .19, 40), (.25, -.04, 0, .12, 30)], Mat('b08d3c', .3, .9), 0, 1, .08, .03, n(6, 4, 4)), b_)[1])(Builder()), M4(Ry(i * TAU / 4), (0, 4.88, -.10))) for i in range(4)] if lod < 2 else None
    c.skin(hs); c.x.update(H=4.9, seat=[.0, .10, .82], stand=True, wheelpos=[0, -.36, 1.92], helm=[.24, .10], floor=.82, motors=[[0, 4.9, -.1]], mass=5200, waterline=.62); return c


from heavy import reveal                                                                # noqa: E402
YEL2 = Mat('dba22a', .5); BLUEC = Mat('2c4668', .8)
