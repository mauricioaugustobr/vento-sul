"""Ferrao 160, the courier's motorbike: frame, engine, steering assembly, delivery box and cast wheel."""
from craft import *

FR = Mat('1c1d20', .40, .4); CASE = Mat('74787d', .40, .8); FIN = Mat('9a9ea3', .36, .85); RUBB = Mat('121213', .88); SEAT_ = Mat('1c1c1e', .80); PIPING = Mat('b8bcc0', .55); RED = Mat('c3202a', .35)
R, YF, YR, RAKE, PIV = .30, -.66, .66, .24, np.array([0, -.42, .86])
UP = np.array([0, math.sin(RAKE), math.cos(RAKE)]); FW = np.array([0, -math.cos(RAKE), math.sin(RAKE)])
fk = lambda h, x=0., f=0.: np.array([x, YF, R]) + UP * h + FW * f                    # along the fork: height over the axle, sideways, forwards


def blinker(b, p, sd, d, kind, lod, root=None):
    """Indicator on its rubber stalk."""
    p = np.asarray(p, float); d = np.asarray(d, float); q = Builder(); n = (16, 9, 6)[min(lod, 2)]
    q.revolve([(0, -.036), (.008, -.034), (.017, -.024), (.0225, -.008), (.0235, .001), (.0215, .003)], TRIM, n, 'z'); q.revolve([(.0212 * u, .002 + .013 * (1 - u * u)) for u in ((1, .92, .75, .5, .25, 0) if lod == 0 else (1, .6, 0))], kind, n, 'z'); b.merge(q, facing(p, d))
    if root is not None: pipe(b, [root, (np.asarray(root) + p) / 2 - d * .006, p - d * .012], [.009, .007, .008], RUBB, (8, 5, 4)[min(lod, 2)], 3)


def disc_mirror(b, sd, root, tip, lod):
    """Stalk and rounded shell with the glass facing the rider."""
    n = (26, 12, 7)[lod]; pipe(b, [root, (root[0] + sd * .012, root[1] - .012, root[2] + .055), (tip[0] - sd * .030, tip[1] - .012, tip[2] - .045), (tip[0] - sd * .012, tip[1] - .010, tip[2] - .012)], .0055, TRIM, (8, 5, 4)[lod], 4)
    if lod == 0: nut(b, root, (0, 0, 1), .010, .012, GUN)
    O = oval(n, 2.7) * [.064, .041]; O[:, 0] += O[:, 1] * .22 * sd; O[:, 1] *= 1 + .16 * O[:, 0] * sd / .064; q = Builder(); L = [(.40, -.030), (.70, -.024), (.90, -.013), (1., 0), (1.0, .008), (.965, .011), (.94, .008)]; loft(q, [np.c_[O * k, np.full(n, z)] for k, z in (L if lod == 0 else L[1:5:1])], TRIM, True, False); q.poly(np.c_[O * (.94 if lod == 0 else 1.), np.full(n, .0075)], CHROME); b.merge(q, facing(tip, (-sd * .16, 1, .10)))


def fork(c, st):
    """Everything that turns with the handlebar."""
    l, f0 = c.lod, c.lod == 0; n = c.pick(16, 9, 6); x = .086
    for sd in (1, -1):
        st.tube([fk(h, sd * x) for h in (-.045, -.035, .0, .06, .22, .262, .285, .288)], [.017, .024, .027, .0255, .0265, .0285, .0285, .024], CASE, n)
        L = [(.288 + i * .0125, .0335 if i % 2 else .0265) for i in range(13)] if l < 2 else [(.29, .030), (.44, .030)]                     # rubber gaiter
        st.tube([fk(h, sd * x) for h, _ in L], [r for _, r in L], RUBB, c.pick(14, 7, 5)); st.tube([fk(.43, sd * x), fk(.725, sd * x)], .0178, CHROME, n)
        if f0: st.revolve([(.0215, 0), (.0215, .010), (.018, .014), (.010, .014), (.009, .011), (0, .011)], GUN, 14, 'z'); st.V[-1] = st.V[-1] @ np.c_[[1, 0, 0], -FW, UP].T + fk(.722, sd * x)
        st.tube([fk(0, sd * .118), fk(0, sd * .05)], .013, GUN, c.pick(12, 6, 4))
        if f0: nut(st, fk(0, sd * .110), (sd, 0, 0), .0125, .014, CHROME)
    T = M4(np.c_[[1, 0, 0], -FW, UP], fk(0)); hull = lambda k: np.array([(sx * x + r * k * math.cos(a), r * k * math.sin(a)) for sx, r, a0, a1 in ((1, .034, -100, 60),) for a in np.radians(np.linspace(a0, a1, 7))] + [(.034 * k * math.cos(a), .100 + .034 * k * math.sin(a)) for a in np.radians(np.linspace(25, 155, 6))] + [(-x + .034 * k * math.cos(a), .034 * k * math.sin(a)) for a in np.radians(np.linspace(120, 280, 7))])
    for h, t in ((.468, .036), (.672, .026)):                                          # fork bridges
        q = Builder(); loft(q, [np.c_[hull(k), np.full(20, h + z)] for k, z in ((.93, 0), (1, .003), (1, t - .003), (.93, t))], GUN); st.merge(q, T)
    st.tube([fk(.46, 0, -.10), fk(.71, 0, -.10)], .020, GUN, n)
    if f0: nut(st, fk(.700, 0, -.10), UP, .017, .014, CHROME)
    # handlebar, grips, levers and switches
    bar = [(sd * a, y, z) for sd, S in ((-1, ((.392, -.263, 1.021), (.31, -.310, 1.030), (.235, -.352, 1.036), (.155, -.396, 1.028), (.075, -.417, 1.008))), (1, ((.075, -.417, 1.008), (.155, -.396, 1.028), (.235, -.352, 1.036), (.31, -.310, 1.030), (.392, -.263, 1.021)))) for a, y, z in S]
    pipe(st, bar, .0112, Mat('26282b', .35, .7), c.pick(12, 7, 4), c.pick(5, 3, 2)); at = lambda sd, a: np.array([sd * a, np.interp(a, (.075, .155, .235, .31, .392), (-.417, -.396, -.352, -.310, -.263)), np.interp(a, (.075, .155, .235, .31, .392), (1.008, 1.028, 1.036, 1.030, 1.021))])
    for sd in (1, -1):
        base = fk(.698, sd * .045, -.076); st.tube([base, base + [0, 0, .030]], .0165, GUN, c.pick(12, 7, 5)); st.box((sd * .045, -.417, 1.008), (.034, .042, .038), GUN, .010 if f0 else 0, 2)
        if f0: [nut(st, (sd * .045, -.417 + e, 1.026), (0, 0, 1), .005, .006, CHROME) for e in (.013, -.013)]
        t = np.linspace(.258, .378, c.pick(27, 5, 3)); st.tube([at(sd, a) for a in t], [.0168 + (.0016 if i % 2 else 0) * (l == 0) for i in range(len(t))], RUBB, c.pick(14, 7, 5)); st.tube([at(sd, .250), at(sd, .259)], .0225, RUBB, c.pick(14, 7, 5)); st.tube([at(sd, .378), at(sd, .396)], [.0150, .0135], GUN, c.pick(12, 6, 4))
        st.box(at(sd, .222), (.042, .036, .034), TRIM, .010 if f0 else 0, 2, rot=Rz(sd * .50)); P = [at(sd, .212) + [0, -.022, -.002], at(sd, .238) + [0, -.044, -.006], at(sd, .285) + [0, -.056, -.014], at(sd, .335) + [0, -.050, -.020], at(sd, .372) + [0, -.034, -.024]]
        if l < 2: pipe(st, P, [.0085, .0075, .0062, .0058, .0072], Mat('b7bbbf', .3, .9), c.pick(8, 5, 4), 4, squash=.62)
        if f0:
            for e, col in ((.010, RED), (-.004, Mat('d8d9da', .5))): st.box(at(sd, .222) + [0, .018, e], (.012, .006, .007), col, .002, 1, rot=Rz(sd * .5))
        disc_mirror(st, sd, tuple(at(sd, .196) + [0, -.004, .012]), (sd * .298, -.395, 1.197), l)
        d = np.array([sd * .10, -1, .02]); blinker(st, fk(.566, sd * .170, .040), sd, d, (INDL, INDR)[sd < 0], l, fk(.566, sd * .098, .030))
    if l < 2:
        q = Builder(); stack(q, [(0, .024, -.020, .020, .008, .008), (.006, .027, -.023, .023, .009, .009), (.026, .027, -.023, .023, .009, .009), (.032, .024, -.020, .020, .008, .008)], TRIM, c.pick(4, 2)); st.merge(q, M4(Rz(-.5), at(-1, .190) + [0, -.026, .006]))
        for P in ([at(-1, .205) + [0, -.03, .0], fk(.72, -.13, .10), fk(.52, -.10, .075), fk(.30, -.112, .050), fk(.10, -.108, -.035)], [at(1, .205) + [0, -.03, 0], fk(.74, .13, .08), fk(.60, .07, .02), fk(.52, .05, -.09)], [at(-1, .23) + [0, -.01, -.016], fk(.70, -.10, .02), fk(.58, -.05, -.09)]): pipe(st, P, .0034 if f0 else .0045, RUBB, c.pick(6, 3), c.pick(6, 3))
    # instruments: two dials in one hood
    n_ = np.array([0, .62, .785]); o = fk(.735, 0, .012); T = facing(o, n_); q = Builder(); O = np.r_[[(.050 + .049 * math.cos(a), .049 * math.sin(a)) for a in np.radians(np.linspace(-90, 90, c.pick(12, 6, 4)))], [(-.050 + .049 * math.cos(a), .049 * math.sin(a)) for a in np.radians(np.linspace(90, 270, c.pick(12, 6, 4)))]]
    loft(q, [np.c_[O * k, np.full(len(O), z)] for k, z in ((.62, -.052), (.88, -.040), (1., -.016), (1.03, .004), (1.0, .012), (.955, .010))], TRIM, True, False); q.poly(np.c_[O * .955, np.full(len(O), -.001)], Mat('0c0d0f', .5)); st.merge(q, T)
    if f0:
        for x_, r, v in ((.050, .040, .28), (-.050, .040, .10)): kit.dial(st, T @ M4(None, (x_, 0, .004)), r, v)
        [st.merge(z, T) for z in [Builder()] for i, col in enumerate(('3ddc6a', 'ff9a1f', 'e8372a')) if z.revolve([(.0036, 0), (.003, .0016), (0, .002)], Mat(col, .4, 0, 'lamp'), 8, 'z', ((i - 1) * .012, .036, .003)) or i == 2]
    # headlamp: painted bucket, chrome bezel, reflector with a ring of light under clear glass
    q = Builder(); m = c.pick(34, 16, 9); r = .088
    q.revolve([(0, -.128), (.030, -.125), (.060, -.108), (.082, -.075), (.0935, -.035), (.0955, -.004)] if l < 2 else [(0, -.12), (.07, -.09), (.094, 0)], PAINT, m, 'z'); q.revolve([(.0955, -.006), (.1005, .000), (.1015, .012), (.0965, .019), (.0905, .017), (.0890, .006)], CHROME, m, 'z')
    if f0:
        q.revolve([(.0890, .010), (.0800, .004), (.0700, -.014), (.0500, -.032), (.0250, -.042), (0, -.044)], Mat('dfe3e6', .12, 1.), 34, 'z'); a = np.linspace(0, TAU, 41); q.tube(np.c_[.0755 * np.cos(a), .0755 * np.sin(a), a * 0 + .004], .0052, HEAD, 8, caps=False); q.revolve([(.030, -.036), (.031, -.012), (.026, -.002), (.014, .003), (0, .004)], HEAD, 20, 'z'); q.revolve([(.036, -.038), (.037, -.010), (.032, -.008), (.031, -.02)], GUN, 20, 'z'); q.box((0, 0, -.004), (.004, .148, .010), GUN, .001, 1); q.revolve([(.0900 * u, .012 + .020 * (1 - u * u)) for u in (1, .9, .75, .5, .25, 0)], CLEAR, 30, 'z')
    else: q.revolve([(.089, .010), (.055, .024), (0, .030)], HEAD, m, 'z')
    st.merge(q, facing(fk(.585, 0, .165), (0, -1, -.02)))
    for sd in (1, -1):
        if l < 2: slab(st, chaikin([(-.040, -.030), (.045, -.034), (.052, .030), (-.030, .036)], 2 if f0 else 1), -.004, .004, FR, .001 if f0 else 0, M4(np.c_[[1, 0, 0], FW, UP], fk(.575, sd * .099, .052)))
    # mudguard, brake
    guard(st, YF, R, R + .020, 14, 134, .066, PAINT, c.pick(34, 14, 8), c.pick(11, 5, 3), .030, .004, .45, TRIM)
    for sd in (1, -1):
        if l < 2: pipe(st, [fk(.245, sd * .092), (sd * .078, YF + .075, R + .322), (sd * .058, YF + .055, R + .330)], .006, GUN, c.pick(8, 4), 3); pipe(st, [fk(.06, sd * .096), (sd * .080, YF + .20, R + .175), (sd * .061, YF + .264, R + .130)], .0045, GUN, c.pick(7, 4), 3)
    if l < 2: caliper(c, st, (-.0625, YF, R), 38); slab(st, [(-.02, -.02), (.02, -.02), (.03, .03), (-.03, .03)], -.006, .006, CASE, .002 if f0 else 0, M4(None, (-.078, YF + .105, R + .075)))


def caliper(c, b, o, deg):
    """Twin-piston caliper astride the disc."""
    q = Builder(); t = math.radians(deg); slab(q, fillet([(-.045, -.026), (.045, -.026), (.050, .010), (.030, .030), (-.030, .030), (-.050, .010)], .010, 3 if c.lod == 0 else 1), -.024, .026, Mat('c79a2e', .35, .6), .005 if c.lod == 0 else 0)
    if c.lod == 0: [q.revolve([(.013, .026), (.013, .031), (.010, .033), (0, .033)], GUN, 14, 'x', (0, y, .002)) for y in (.019, -.019)]; [q.revolve([(.013, -.024), (.013, -.029), (.010, -.031), (0, -.031)], GUN, 14, 'x', (0, y, .002)) for y in (.019, -.019)]
    r = .104; b.merge(q, M4(Rx(t - math.pi / 2), np.asarray(o, float) + [0, r * math.cos(t), r * math.sin(t)]))


def engine(c, D):
    """Air-cooled single: fins, rocker cover, side covers, carburettor and exhaust."""
    l, f0 = c.lod, c.lod == 0; s = lambda P, k=2: chaikin(P, k if f0 else 1 if l == 1 else 0)
    slab(D, s([(-.150, .290), (-.172, .385), (-.140, .470), (-.02, .492), (.100, .470), (.205, .430), (.228, .345), (.185, .262), (.02, .222), (-.095, .236)]), -.078, .078, CASE, .010 if f0 else .006 if l == 1 else 0)
    if f0: slab(D, chaikin([(-.155, .285), (-.177, .387), (-.144, .474), (-.02, .497), (.102, .475), (.210, .434), (.233, .345), (.188, .257), (.02, .217), (-.099, .231)], 2), -.004, .004, Mat('5f6368', .5, .7), .001)
    covers = ((-1, [(-.07, .365, .072), (.085, .352, .090)]), (1, [(-.062, .362, .076), (.115, .362, .060)]))
    for sd, cs in covers:                                                             # clutch cover right, generator and sprocket cover left
        O = []
        for i, (y, z, r) in enumerate(cs): O += [(y + r * math.cos(a), z + r * math.sin(a)) for a in np.radians(np.linspace(*((100, 260) if i == 0 else (-80, 80)), c.pick(13, 7, 4)))]
        O = np.array(O); O = O if sd > 0 else O * [-1, 1]; blister(D, O[::1] if sd > 0 else O, .034, CASE if sd < 0 else Mat('3b3e43', .38, .6), M4(np.c_[[0, sd, 0], [0, 0, 1], [sd, 0, 0]], (sd * .076, 0, 0)), soft=.10, puff=.12, k=c.pick(4, 2, 1))
        if l < 2: y, z, r = cs[1] if sd < 0 else cs[0]; q = Builder(); q.revolve([(r * .74, 0), (r * .74, .010), (r * .68, .015), (r * .60, .015), (r * .56, .011), (r * .22, .011), (r * .18, .015), (0, .016)], FIN, c.pick(28, 12), 'z'); D.merge(q, M4(np.c_[[0, sd, 0], [0, 0, 1], [sd, 0, 0]], (sd * .105, y, z)))
        if f0: [nut(D, (sd * .104, p[0] * sd if sd > 0 else -p[0], p[1]), (sd, 0, 0), .0048, .006, STEEL) for p in (O.mean(0) + (O - O.mean(0)) * .93)[::3]]
    if f0: text(D, 'FERRÃO', .017, Mat('d7dadd', .4), M4(np.c_[[0, -1, 0], [0, 0, 1], [-1, 0, 0]], (-.1212, .085, .352)), res=1)
    # barrel and head, leaning forwards
    T = M4(Rx(math.radians(13)), (0, -.040, .478)); q = Builder(); nf = c.pick(8, 5, 0); lay = lambda w, d, r, z, t, m, e=.985: loft(q, [np.c_[rr(w * k, d * k, r, c.pick(3, 1, 1)), np.full(4 * (c.pick(3, 1, 1) + 1), h)] for k, h in ((e, z), (1, z + t * .25), (1, z + t * .75), (e, z + t))], m)
    lay(.118, .118, .030, 0, .175, Mat('4a4d52', .5, .6))
    for i in range(nf): lay(.176, .172, .026, .010 + i * (.0140 if f0 else .0224), .0058 if f0 else .010, FIN)
    for i in range(c.pick(3, 2, 0)): lay(.160 - .006 * i, .166, .024, .128 + i * .0145, .0062 if f0 else .010, FIN)
    if l == 2: lay(.17, .17, .03, .01, .15, FIN)
    stack(q, [(.170, .056, -.066, .066, .020, .020), (.176, .060, -.070, .070, .022, .022), (.200, .059, -.069, .069, .022, .022), (.212, .050, -.060, .060, .020, .020), (.216, .034, -.044, .044, .016, .016)], Mat('3b3e43', .35, .6), c.pick(4, 2, 1))
    if f0:
        [nut(q, (sx * .047, sy * .056, .200), (0, 0, 1), .0055, .010, CHROME) for sx in (1, -1) for sy in (1, -1)]; [q.revolve([(.022, 0), (.022, .008), (.018, .012), (0, .012)], FIN, 18, 'y', (0, 0, 0)) for _ in ()]; q.tube([(-.070, 0, .146), (-.098, -.006, .152)], [.009, .007], CREAM, 10); q.tube([(-.092, -.005, .150), (-.118, -.010, .156)], .0115, RUBB, 10)
        for y in (-.036, .036): q.revolve([(.017, 0), (.017, .006), (.014, .009), (0, .009)], FIN, 16, 'z', (0, y, .214))
    D.merge(q, T)
    if f0: pipe(D, [(-.122, -.085, .625), (-.128, -.10, .69), (-.075, -.07, .77), (-.03, -.02, .80)], .0042, RUBB, 6, 5)
    if l < 2:
        pipe(D, [(0, .035, .620), (0, .070, .632), (0, .098, .640)], .023, CASE, c.pick(14, 7), 2); q = Builder(); q.revolve([(.026, .098), (.031, .102), (.031, .150), (.026, .154)], CASE, c.pick(16, 8), 'y', (0, 0, .642)); D.merge(q); D.revolve([(.024, -.052), (.026, -.046), (.026, -.010), (.02, 0)], CASE, c.pick(14, 7), 'z', (0, .126, .626)); L = [(.150, .024), (.158, .030), (.166, .026), (.174, .031), (.182, .027), (.192, .033), (.215, .036)]; D.tube([(0, y, .644 + (y - .15) * .1) for y, _ in L], [r for _, r in L], RUBB, c.pick(14, 7))
    # exhaust
    HD = Mat('a8a49e', .24, .98); n = c.pick(14, 8, 5); H = [(-.012, -.150, .592), (-.030, -.205, .590), (-.058, -.268, .540), (-.084, -.290, .430), (-.102, -.250, .300), (-.112, -.150, .226), (-.120, .000, .206), (-.130, .160, .216), (-.142, .270, .262)]; pipe(D, H, .0195, HD, n, c.pick(5, 3, 2)); D.revolve([(.033, 0), (.033, .008), (.024, .014)], GUN, n, 'y'); D.V[-1] = D.V[-1] @ Rx(.10).T + [-.012, -.152, .592]
    A, B = np.array([-.146, .262, .262]), np.array([-.186, .800, .424]); P = lambda t: A + (B - A) * t; L = [(0, .021), (.03, .023), (.13, .043), (.20, .050), (.24, .0515), (.86, .0535), (.93, .052), (.975, .044), (.99, .036)]
    D.tube([P(t) for t, _ in L], [r for _, r in L], Mat('3a3c40', .42, .7), c.pick(24, 12, 7), up=(1, 0, 0), squash=1.12); q = Builder(); q.revolve([(.034, -.03), (.036, .000), (.036, .012), (.031, .014), (.028, .004), (.027, -.04), (0, -.04)], CHROME, c.pick(18, 9, 5), 'z'); D.merge(q, facing(P(.99), B - A))
    if l < 2:                                                                      # heat shield with slots
        d = (B - A) / np.linalg.norm(B - A); u = np.cross(d, (1, 0, 0)); u /= np.linalg.norm(u); u = u if u[2] > 0 else -u; w = np.cross(u, d); w = w if w[0] < 0 else -w; g = np.array([[P(t) + (w * math.cos(a) + u * math.sin(a) * 1.06) * r * k for a in np.linspace(-.55, .95, c.pick(9, 4))] for t, r, k in ((.26, .0595, .97), (.28, .0605, 1), (.55, .0615, 1), (.80, .0615, 1), (.82, .0605, .97))]); s_ = np.array([(p - 0) for p in g]); D.grid(s_, CHROME); D.grid(np.array([[P(t) + (p - P(t)) * .955 for p in r] for t, r in zip((.26, .28, .55, .80, .82), g)]), CHROME, flip=True)
        if f0:
            for t in np.linspace(.34, .74, 7): Q = [P(t + e) + (w * math.cos(a) + u * math.sin(a) * 1.06) * .0622 for a, e in ((-.28, -.012), (0, -.004), (.35, .004), (.62, .012))]; pipe(D, Q, .0045, BLK, 5, 3, squash=.5)
        slab(D, chaikin([(-.02, -.02), (.03, -.02), (.03, .10), (-.02, .10)], 1), -.004, .004, FR, .001 if f0 else 0, M4(Rx(-.25), (-.135, .515, .385)))


def ferrao(lod=0):
    c = Craft(lod, 1.95, .76, crease_angle=42, budget={1: 15000, 2: 3400}, soft=(.12, .0008, .004, 50., .035, 90)); D, st, n, f0 = c.D, Builder(), c.pick, lod == 0

    def knee(P): P = P.copy(); P[..., 0] *= 1 - .24 * np.exp(-((P[..., 1] - .045) / .125) ** 2) * np.exp(-((P[..., 2] - .842) / .055) ** 2); return P
    tank = [(-.392, .846, .026, .026, .030, 2.2), (-.372, .860, .074, .060, .056, 2.3), (-.31, .882, .128, .090, .086, 2.45), (-.20, .892, .155, .100, .098, 2.55), (-.07, .886, .149, .090, .095, 2.55), (.05, .870, .121, .064, .080, 2.5), (.120, .857, .088, .038, .060, 2.4), (.146, .850, .055, .018, .034, 2.2)]
    fus(c.B, tank, PAINT, n(64, 30, 14), dens=n(.020, .05, .13), warp=knee); c.skin()
    if lod < 2:
        for sd in (1, -1): c.patch('x', fillet([(-.055, .800), (.095, .812), (.100, .868), (.010, .885), (-.075, .862)], .020, 3), RUBB, off=.0035, thick=.006, nu=n(10, 5), nv=n(5, 2), sgn=sd); [c.patch('x', [(a, z0), (b, z1), (b + .010, z1 + w), (a + .010, z0 + w)], PAINT2, off=.0022, thick=.004, nu=n(16, 5), nv=n(6, 3), sgn=sd) for a, z0, b, z1, w in ((-.350, .872, -.085, .912, .024), (-.352, .856, -.092, .898, .007))]
    if f0:
        for sd in (1, -1): kit.lettering(c, 'FERRÃO', -.150, .852, sd, .030, WHITE, .0022, 'righteous-latin-400', axis='x', wrap=True); kit.lettering(c, '160', .012, .848, sd, .026, Mat('6a6c6f', .7), .0045, axis='x')
    p, nn = c.hit('z', 0, -.165); q = Builder(); q.revolve([(.047, -.004), (.047, .002), (.043, .005), (.038, .004), (.036, .009), (.030, .0115), (0, .012)], CHROME, n(28, 12, 7), 'z')
    if f0: q.box((0, 0, .012), (.004, .014, .003), BLK); [q.revolve([(.003, 0), (.003, .002), (0, .003)], GUN, 6, 'z', (.0415 * math.cos(a), .0415 * math.sin(a), .004)) for a in np.arange(5) * TAU / 5]
    D.merge(q, facing(p, nn, (0, 1, 0)))
    # seat with a step, piping and stitching
    P = fus(D, [(.048, .846, .055, .016, .028, 3), (.075, .852, .078, .032, .040, 3), (.19, .850, .114, .042, .048, 3.2), (.32, .852, .136, .043, .050, 3.3), (.405, .862, .137, .048, .055, 3.3), (.450, .880, .132, .058, .062, 3.3), (.60, .892, .120, .053, .056, 3.2), (.76, .908, .101, .044, .046, 3), (.825, .915, .080, .031, .036, 2.8), (.848, .915, .052, .013, .020, 2.6)], SEAT_, n(48, 24, 12), dens=n(.024, .07, .16)); m = P.shape[1]
    if f0:
        for k in (round(m * .092), round(m * .408)): D.tube(P[2:-2, k] + [0, 0, .0012], .0034, PIPING, 5)
        for y in (.17, .235, .30, .365, .53, .60, .67, .74): j = int(np.argmin(abs(P[:, 0, 1] - y))); D.tube(P[j, round(m * .10):round(m * .40) + 1] + [0, 0, .0006], .0026, Mat('0c0c0d', .9), 4)
    # tail
    fus(D, [(.17, .775, .055, .020, .030, 3), (.24, .788, .104, .040, .044, 3.2), (.42, .806, .129, .048, .050, 3.2), (.62, .834, .121, .048, .050, 3.1), (.78, .868, .100, .042, .044, 3), (.868, .889, .078, .031, .034, 3), (.888, .894, .062, .022, .025, 2.8)], PAINT, n(44, 20, 10), dens=n(.03, .09, .2)); K = c.K
    fus(D, [(.872, .892, .073, .026, .027, 3), (.896, .895, .071, .025, .026, 3), (.904, .896, .064, .021, .022, 2.8)], TRIM, n(32, 14, 8), dens=.05); fus(D, [(.890, .895, .066, .022, .022, 3), (.906, .896, .064, .021, .021, 3), (.916, .897, .050, .015, .015, 2.8)], TAIL, n(32, 14, 8), dens=.05); fus(D, [(.90, .896, .034, .012, .012, 3), (.917, .897, .033, .012, .012, 3), (.921, .897, .026, .008, .008, 2.8)], BRAKE, n(24, 10, 6), dens=.05)
    pipe(D, [(-.112, .455, .838), (-.146, .525, .868), (-.143, .70, .918), (-.112, .845, .948), (0, .885, .957), (.112, .845, .948), (.143, .70, .918), (.146, .525, .868), (.112, .455, .838)], .0105, GUN, n(10, 6, 4), n(6, 3, 2))
    slab(D, chaikin([(.72, .835), (.80, .860), (.880, .862), (.920, .800), (.985, .640), (.975, .598), (.950, .612), (.880, .765), (.80, .800)], n(2, 1, 0)), -.052, .052, TRIM, .008 if f0 else 0); nr = np.array([0, .93, .37]); T = facing((0, .984, .652), nr); tagplate(D, T, 'RTB5F27', .19, .142, lod)
    if lod < 2: D.box((0, .955, .742), (.060, .030, .018), TRIM, .006 if f0 else 0, 2); D.box((0, .962, .734), (.040, .018, .008), Mat('f4f1e4', .3, 0, 'tail'), .002 if f0 else 0); q = Builder(); q.revolve([(.018, 0), (.018, .004), (0, .006)], Mat('b0121a', .2), n(16, 8), 'z'); D.merge(q, facing((0, .991, .567) if 0 else (0, .980, .565), nr)); pipe(D, [(0, .955, .640), (0, .962, .575)], .010, TRIM, 6, 1)
    for sd in (1, -1): blinker(D, (sd * .148, .862, .822), sd, (sd * .10, 1, 0), (INDL, INDR)[sd < 0], lod, (sd * .050, .850, .826))
    guard(D, YR, R, R + .036, 50, 122, .058, TRIM, n(20, 8, 5), n(9, 4, 3), .024, .005, .3)
    for sd in (1, -1):
        for t, y in ((66, .640), (104, .52)): pipe(D, [(sd * .055, YR + .331 * math.cos(math.radians(t)), R + .331 * math.sin(math.radians(t))), (sd * .080, YR + .24 * math.cos(math.radians(t + 4)), R + .20 * math.sin(math.radians(t))), (sd * .090, y, .328)], .0052, GUN, n(7, 4, 3), n(4, 2, 1))
    # side covers, shrouds, inner parts
    D.box((0, .19, .700), (.150, .24, .190), Mat('151517', .8), .025 if f0 else 0, 2)
    for sd in (1, -1):
        side = lambda x, y, z: M4(np.c_[[0, sd, 0], [0, 0, 1], [sd, 0, 0]], (sd * x, y, z)); flip = lambda O: np.asarray(O, float) * [sd, 1]; sm = lambda O: chaikin(O, n(2, 1, 1))
        blister(D, flip(fillet([(-.120, .085), (-.128, -.030), (-.040, -.112), (.050, -.104), (.190, .078)], [.02, .045, .05, .06, .02], n(6, 3, 1))), .034, PAINT, side(.090, .245, .720), soft=.13, puff=.16, k=n(5, 2, 1))
        if f0: blister(D, flip(fillet([(-.070, .030), (-.060, -.024), (.030, -.040), (.085, .026)], .012, 4)), .007, TRIM, side(.1175, .235, .712), base=-.02, soft=.06, puff=.1, k=3); [D.box((sd * .1250, .196 + i * .020, .709), (.004, .007, .038), BLK, .0015, 1, rot=Rx(-.42)) for i in range(5)]
        blister(D, flip(fillet([(-.128, .100), (-.150, -.005), (-.045, -.140), (.012, -.118), (.105, .085), (.060, .112)], [.03, .035, .025, .03, .035, .02], n(6, 3, 1))), .030, PAINT, side(.110, -.290, .770), soft=.13, puff=.16, k=n(5, 2, 1))
        if lod < 2: blister(D, flip(fillet([(-.098, .044), (-.108, -.004), (-.036, -.092), (-.010, -.080), (.034, .030)], .014, n(4, 1))), .006, TRIM, side(.1335, -.290, .782), base=-.02, soft=.06, puff=.1, k=n(3, 1))
        if f0: [D.box((sd * .1398, -.352 + i * .024, .778 - .004 * i), (.004, .008, .034 + .017 * i), BLK, .0015, 1, rot=Rx(-.38)) for i in range(4)]
        # frame, swing arm, shock absorber
        t = n(12, 7, 4); pipe(D, [(sd * .025, -.385, .800), (sd * .055, -.310, .60), (sd * .072, -.262, .42), (sd * .085, -.225, .29), (sd * .100, -.12, .212), (sd * .108, .06, .206), (sd * .108, .20, .240), (sd * .106, .262, .34), (sd * .104, .275, .52), (sd * .100, .245, .74)], .0145, FR, t, n(5, 3, 2)); pipe(D, [(sd * .040, -.02, .800), (sd * .092, .14, .775), (sd * .112, .34, .775), (sd * .112, .60, .800), (sd * .090, .82, .850)], .0135, FR, t, n(4, 2, 2)); pipe(D, [(sd * .105, .275, .50), (sd * .118, .36, .64), (sd * .118, .47, .775)], .011, FR, t, n(4, 2, 1))
        slab(D, chaikin([(.20, .235), (.275, .235), (.300, .33), (.285, .43), (.225, .43), (.205, .33)], n(2, 1, 0)), .100 if sd > 0 else -.114, .114 if sd > 0 else -.100, FR, .003 if f0 else 0)
        beam(D, [((sd * .086, .235, .352), .012, .026), ((sd * .090, .30, .346), .012, .027), ((sd * .094, .56, .314), .012, .022), ((sd * .094, .640, .302), .010, .028), ((sd * .094, .700, .298), .009, .026)], Mat('2b2d31', .38, .6), n(12, 8, 6), 4.); q = Builder(); q.revolve([(.020, 0), (.020, .008), (.013, .010), (.013, .020), (.009, .024), (0, .024)], STEEL, n(12, 6, 5), 'z'); D.merge(q, facing((sd * .104, YR, R), (sd, 0, 0)))
        a, e = np.array([sd * .134, .470, .748]), np.array([sd * .134, .618, .372]); v = e - a; D.tube([a, a + v * .30], .0215, GUN, n(14, 8, 5)); D.tube([a + v * .28, a + v * .90], .0085, CHROME, n(10, 5, 4)); D.tube([a + v * .72, a + v * .92], .021, GUN, n(14, 7, 5))
        if lod < 2: coil(D, a + v * .13, a + v * .78, .0305, .0062 if f0 else .008, n(7, 5), RED, n(14, 7), n(7, 3))
        else: D.tube([a + v * .13, a + v * .78], .032, RED, 6)
        for t_ in (.105, .79): D.tube([a + v * t_, a + v * (t_ + .02)], .037, GUN, n(18, 9, 6))
        for w in (a, e): D.tube([w - [sd * .022, 0, 0], w + [sd * .018, 0, 0]], .015, GUN, n(14, 7, 5))
        if f0: [nut(D, w + [sd * .018, 0, 0], (sd, 0, 0), .0085, .009, CHROME) for w in (a, e)]
        # pegs
        pipe(D, [(sd * .108, .165, .322), (sd * .135, .160, .335), (sd * .155, .160, .350)], .010, FR, n(8, 5, 4), 2); q = np.linspace(.150, .248, n(15, 3, 2)); D.tube([(sd * x, .160, .350) for x in q], [.0145 + (.0016 if i % 2 else 0) * f0 for i in range(len(q))], RUBB, n(12, 6, 4), squash=.72)
        pipe(D, [(sd * .112, .285, .400), (sd * .125, .42, .432), (sd * .128, .49, .445)], .010, FR, n(8, 5, 4), 3); D.tube([(sd * .126, .495, .447), (sd * .222, .505, .450)], .0125, RUBB, n(10, 6, 4), squash=.72)
    pipe(D, [(0, -.415, .800), (0, -.25, .815), (0, .02, .800)], .026, FR, n(12, 7, 4), n(3, 2, 1)); D.tube([fk(.475, 0, -.10), fk(.680, 0, -.10)], .029, FR, n(18, 9, 6)); pipe(D, [(-.102, .275, .52), (0, .280, .53), (.102, .275, .52)], .012, FR, n(8, 5, 4), 1); pipe(D, [(-.09, .40, .335), (0, .395, .340), (.09, .40, .335)], .016, Mat('2b2d31', .38, .6), n(8, 5, 4), 1)
    engine(c, D)
    # chain on the left, with sprocket and guard
    y0, z0, r0, y1, z1, r1 = .135, .360, .034, YR, R, .098; x = .066
    if lod < 2:
        q = Builder(); q.revolve([(r1 * .55, -.003), (r1 * .97, -.003), (r1 * .97, .003), (r1 * .55, .003)], STEEL, n(40, 14), 'x', (x, y1, z1)); D.merge(q)
        g = math.atan2(z1 - z0, y1 - y0); k = math.asin((r1 - r0) / math.hypot(y1 - y0, z1 - z0)); up, dn = g + math.pi / 2 + k, g - math.pi / 2 - k; L = [(y1 + r1 * math.cos(a), z1 + r1 * math.sin(a)) for a in np.linspace(up, dn, n(20, 8))] + [(y0 + r0 * math.cos(a), z0 + r0 * math.sin(a)) for a in np.linspace(dn, up - TAU, n(9, 4))]; L = np.array(L); ln = np.linalg.norm(np.roll(L, -1, 0) - L, axis=1).sum()
        if f0:
            N = int(ln / .0159) // 2 * 2; Q = resample(np.r_[L, L[:1]], np.linspace(0, 1, N, endpoint=False)); CH = Mat('6d6a63', .45, .8)
            for i in range(N): a, e = Q[i], Q[(i + 1) % N]; w = .0085 if i % 2 else .0065; m_ = (a + e) / 2; t = math.atan2(e[1] - a[1], e[0] - a[0]); [D.box((x + s * w, m_[0], m_[1]), (.0018, .0205, .0110), CH, rot=Rx(t)) for s in (1, -1)]; D.revolve([(.0042, -.0065), (.0042, .0065)], CH, 5, 'x', (x, a[0], a[1]))
        else: D.tube(np.c_[np.full(len(L) + 1, x), np.r_[L, L[:1]]], .0085, Mat('55524c', .5, .7), 4, caps=False)
        slab(D, chaikin([(.215, .418), (.225, .446), (.45, .432), (.640, .425), (.745, .385), (.752, .366), (.640, .404), (.45, .412)], n(2, 1)), x - .013, x + .016, TRIM, .004 if f0 else 0); caliper(c, D, (-.0625, YR, R), 150); slab(D, [(-.03, -.02), (.09, -.02), (.09, .01), (-.03, .02)], -.005, .005, CASE, .002 if f0 else 0, M4(Rx(.45), (-.078, .560, .345)))
    # levers, stand, horn, cables
        pipe(D, [(.112, .075, .335), (.128, .02, .322), (.134, -.045, .318)], .0062, CHROME, n(8, 4), 3); D.tube([(.128, -.045, .318), (.158, -.047, .318)], .0095, RUBB, n(10, 5)); pipe(D, [(-.112, .155, .285), (-.134, .06, .262), (-.142, -.03, .272)], .0068, CHROME, n(8, 4), 3); D.box((-.146, -.035, .278), (.030, .040, .010), GUN, .003 if f0 else 0)
        pipe(D, [(.104, .075, .218), (.128, .16, .196), (.140, .335, .182)], [.011, .009, .008], GUN, n(9, 5), 3); D.box((.142, .345, .178), (.034, .040, .010), GUN, .003 if f0 else 0); q = Builder(); q.revolve([(0, -.03), (.022, -.028), (.036, -.010), (.038, 0), (.034, .005), (.012, .003), (0, .008)], TRIM, n(22, 10), 'z'); D.merge(q, facing((0, -.405, .668), (0, -1, -.1)))
    if f0:
        for P in ([(.050, -.41, .905), (.115, -.335, .860), (.110, -.20, .60), (.108, -.09, .47)], [(-.050, -.41, .900), (-.100, -.33, .84), (-.060, -.14, .74), (-.022, .09, .69)], [(-.03, -.40, .88), (-.095, -.30, .70), (-.100, -.12, .52), (-.104, .05, .49), (-.108, .22, .47), (-.100, .42, .40), (-.082, .55, .40)]): pipe(D, P, .0040, RUBB, 6, 6)
    c.x.update(H=1.2, wr=R, ww=.10, wheels=[[0, YF, R], [0, YR, R]], wheel='bike', seat=[0, .22, .90], pillion=[0, .52, .93], rake=RAKE, bars=[[.31, -.31, 1.03], [-.31, -.31, 1.03]], pegs=[[.19, .16, .35], [-.19, .16, .35]], mass=135)
    fork(c, st); c.parts = dict(steer=(st, PIV, None), box=(courier(c), np.zeros(3), None)); return c


def courier(c):
    """Delivery box: ribbed shell, lid with seal, latch, reflective band and the firm's lettering."""
    k, n, f0 = Builder(), c.pick, c.lod == 0; o = np.array([0, .74, 1.135]); q = Builder(); S = lambda L: [(z, w, -d, d, r, r) for z, w, d, r in L]; e = n(6, 3, 1)
    stack(q, S([(-.210, .188, .180, .040), (-.206, .198, .190, .045), (-.194, .204, .196, .048), (.060, .214, .206, .050), (.082, .215, .207, .050)]), PAINT2, e); stack(q, S([(.076, .219, .211, .052), (.080, .223, .215, .053), (.104, .223, .215, .053), (.108, .219, .211, .052)]), TRIM, e); stack(q, S([(.102, .216, .208, .050), (.150, .214, .206, .050), (.182, .204, .196, .048), (.200, .180, .172, .044), (.207, .140, .132, .040)]), PAINT2, e)
    if c.lod < 2:
        for x in (-.09, 0, .09): beam(q, [((x, -.13, .204), .016, .006), ((x, 0, .2085), .016, .006), ((x, .13, .204), .016, .006)], PAINT2, n(10, 6), 3.)
        q.box((0, .2175, .086), (.070, .016, .062), TRIM, .006 if f0 else 0, 2); q.box((0, .2275, .078), (.034, .010, .034), GUN, .004 if f0 else 0, 2)
        for sd in (1, -1): q.box((sd * .11, -.2155, .092), (.052, .014, .044), TRIM, .005 if f0 else 0, 2)
        for i in range(8):                                                             # reflective band, red and white by turns
            col = Mat('c5141c', .25) if i % 2 else Mat('f1f1ec', .25)
            for sd in (1, -1): q.box((sd * .2065, -.140 + i * .040, -.158), (.0040, .0395, .030), col)
            q.box((-.140 + i * .040, .1985, -.158), (.0395, .0040, .030), col)
    if f0:
        for T in (facing((.2125, 0, .000), (1, 0, -.035)), facing((-.2125, 0, .000), (-1, 0, -.035)), facing((0, .2045, -.008), (0, 1, -.035))): blister(q, fillet([(-.135, -.082), (.135, -.082), (.135, .062), (-.135, .062)], .024, 5), .003, ORANGE, T, base=-.004, soft=.02, puff=.1, k=2); text(q, 'JÁ VAI!', .074, CREAM, T @ M4(None, (0, -.006, .0034)), 'righteous-latin-400', 2, .225); text(q, 'ENTREGAS EM SÃO TELMO', .0165, INK, T @ M4(None, (0, -.0655, .0034)), res=1)
    k.merge(q, tr(o))
    for sd in (1, -1): pipe(k, [(sd * .125, .555, .895), (sd * .135, .575, .917), (sd * .135, .90, .917), (sd * .105, .940, .917), (0, .940, .917)], .009, GUN, n(8, 5, 4), n(5, 2, 1)); pipe(k, [(sd * .118, .62, .850), (sd * .128, .63, .885), (sd * .130, .64, .912)], .008, GUN, n(8, 5, 4), 2)
    for y in (.63, .74, .85): k.tube([(-.135, y, .917), (.135, y, .917)], .007, GUN, n(8, 5, 4))
    return k


def bike_wheel(lod=0):
    """Cast wheel with five split spokes, road tyre, disc and hub. Unit radius and unit width."""
    b, n = Builder(), (72, 30, 14)[lod]; W = Mat('2b2d31', .34, .8); half = [(.735, .30), (.752, .395), (.790, .465), (.840, .500), (.885, .492), (.928, .425), (.960, .315), (.982, .195), (.984, .165), (.968, .155), (.968, .125), (.991, .115), (1., .0)] if lod == 0 else [(.74, .34), (.80, .48), (.885, .49), (.955, .33), (1, 0)] if lod == 1 else [(.74, .40), (.93, .42), (1, 0)]
    b.revolve(half + [(r, -x) for r, x in half[-2::-1]], RUB, n, 'x')
    lip = [(.640, .0), (.648, .16), (.690, .235), (.735, .300), (.752, .335), (.746, .372), (.728, .378), (.700, .340)] if lod == 0 else [(.645, 0), (.735, .32), (.70, .36)]; [b.revolve([(r, s * x) for r, x in lip[1:]], W, n, 'x') for s in (1, -1)]; b.revolve([(.648, .16), (.632, .14), (.625, 0), (.632, -.14), (.648, -.16)], W, n, 'x')
    if lod == 0:
        for s in (1, -1): a = np.linspace(0, TAU, 73); b.tube(np.c_[np.full(73, s * .374), .737 * np.cos(a), .737 * np.sin(a)], .006, Mat('c9482f', .4), 5, caps=False)
        for i in range(34):                                                            # cut tread
            for s in (1, -1): t = TAU * (i + (.5 if s < 0 else 0)) / 34; P = [(s * x, r * math.cos(t + d), r * math.sin(t + d)) for x, r, d in ((.205, .9825, 0), (.300, .9660, .045), (.400, .9390, .070), (.440, .9215, .075))]; b.tube(P, [.006, .0085, .0085, .005], Mat('060607', .95), 4, up=(1, 0, 0))
    b.revolve([(0, .60), (.055, .60), (.075, .57), (.085, .40), (.120, .37), (.135, .32), (.135, .22), (.105, .16), (.105, -.16), (.135, -.22), (.135, -.32), (.120, -.37), (.085, -.40), (.075, -.57), (.055, -.60), (0, -.60)] if lod < 2 else [(0, .5), (.12, .4), (.12, -.4), (0, -.5)], W, (24, 12, 7)[lod], 'x'); O = oval((12, 6, 4)[lod], 2.6)
    for i in range(5):
        for s in (1, -1):
            St = [(.105, .050, .230, .020), (.20, .036, .185, .034), (.36, .026, .150, .062), (.52, .026, .150, .100), (.62, .036, .175, .140), (.648, .050, .190, .155)] if lod == 0 else [(.105, .05, .22, .02), (.36, .03, .16, .062), (.645, .045, .18, .15)] if lod == 1 else [(.1, .06, .2, .04), (.64, .06, .2, .13)]
            q = Builder(); loft(q, [[(t * u, s * o + w * v, r) for u, v in O] for r, w, t, o in St], W); b.merge(q, M4(Rx(TAU * i / 5)))
    if lod < 2:                                                                    # brake disc on the right
        x = -.62; m = (54, 20)[lod]; b.revolve([(.245, x + .018), (.250, x + .022), (.405, x + .022), (.410, x + .018), (.410, x - .018), (.405, x - .022), (.250, x - .022), (.245, x - .018), (.245, x + .018)], DISC, m, 'x')
        for i in range(5): b.box((x + .05, .19 * math.cos(TAU * i / 5), .19 * math.sin(TAU * i / 5)), (.10, .055, .14), GUN, .012 if lod == 0 else 0, 1, rot=Rx(TAU * i / 5 - math.pi / 2)); 
        if lod == 0: [b.revolve([(.0125, x + s * .0225), (0, x + s * .0235)], BLK, 6, 'x', (0, r * math.cos(t), r * math.sin(t))) for i in range(30) for r, t in (((.285, .33, .375)[i % 3], i * TAU / 30),) for s in (1, -1)]
    return b


# ------------------------------------------------------------------ bicycle
def spoke_wheel(lod=0):
    """Thin bicycle wheel: black tyre, bright rim, 32 crossed spokes, hub. Unit radius and unit width."""
    b, n = Builder(), (64, 30, 14)[lod]; half = [(.900, .20), (.915, .33), (.935, .42), (.960, .44), (.982, .34), (.996, .16), (1., 0)] if lod == 0 else [(.90, .26), (.955, .42), (1, 0)]
    b.revolve(half + [(r, -x) for r, x in half[-2::-1]], RUB, n, 'x'); b.revolve([(.900, .22), (.912, .30), (.905, .34), (.872, .28), (.862, .10), (.862, -.10), (.872, -.28), (.905, -.34), (.912, -.30), (.900, -.22)] if lod == 0 else [(.905, .32), (.862, .12), (.862, -.12), (.905, -.32)], CHROME, n, 'x')
    b.revolve([(0, 1.35), (.018, 1.35), (.022, 1.10), (.050, 1.02), (.058, .96), (.058, .86), (.030, .80), (.030, -.80), (.058, -.86), (.058, -.96), (.050, -1.02), (.022, -1.10), (.018, -1.35), (0, -1.35)] if lod < 2 else [(0, 1.1), (.05, .9), (.05, -.9), (0, -1.1)], CHROME, (20, 10, 6)[lod], 'x')
    m = (32, 20, 12)[lod]
    for i in range(m):
        t = TAU * i / m; s = 1 if i % 2 else -1; h = t + (.62 if i % 4 < 2 else -.62) * (lod < 2); b.tube([(s * .92, .052 * math.cos(h), .052 * math.sin(h)), (0, .868 * math.cos(t), .868 * math.sin(t))], (.0042, .006, .010)[lod], INOX_, (5, 4, 3)[lod], caps=False)
    if lod == 0: b.tube([(0, .868, 0), (0, .832, .0)], .010, BLK, 7)
    return b


INOX_ = Mat('c9ced2', .22, .95); TAN = Mat('6d4427', .6); WICK = Mat('a9793f', .8)


def magrela(lod=0):
    """Magrela: the workhorse of every Brazilian town, with a ring in the frame, a wicker basket full of flowers and a bell."""
    c = Craft(lod, 1.78, .62, crease_angle=44, budget={1: 9000, 2: 2200, 'steer': {1: 5000, 2: 1100}, 'crank': {1: 1500, 2: 420}}, soft=(.12, .0006, .003, 50., .03, 90)); D, n, f0 = c.D, c.pick, lod == 0; k = n(16, 9, 5); st = Builder(); cr = Builder()
    HB, HT = np.array([0, -.449, .742]), np.array([0, -.402, .934]); BB = np.array([0, .02, .290]); SE = np.array([0, .150, .800]); RA = np.array([0, .480, .340]); FA = np.array([0, -.585, .340]); ax = (HT - HB) / np.linalg.norm(HT - HB)
    # frame: head tube, top tube, down tube, seat tube, the ring between them, stays
    D.tube([HB - ax * .012, HT + ax * .012], .0225, PAINT, n(22, 12, 7)); [D.tube([p - ax * .006, p + ax * .012], .0265, CHROME, n(22, 12, 7)) for p in (HB - ax * .012, HT)]
    top0, top1 = HT - ax * .035, SE - [0, 0, .045]; dn0 = HB + ax * .040; D.tube([top0, top1], .0155, PAINT, k); D.tube([dn0, BB], .0185, PAINT, k); D.tube([BB, SE], .0165, PAINT, k); D.tube([(-.045, *BB[1:]), (.045, *BB[1:])], .0250, PAINT, n(20, 11, 7))
    ce = (top0 + top1 + BB + dn0) / 4 + [0, -.012, .03]; r = .148; t = np.linspace(0, TAU, n(49, 25, 13)); D.tube(np.c_[np.zeros(len(t)), ce[1] + r * np.cos(t), ce[2] + r * np.sin(t)], .0125, PAINT2, k, caps=False)
    for s in (1, -1):
        pipe(D, [(s * .020, BB[1] + .02, BB[2]), (s * .048, BB[1] + .16, BB[2] + .012), (s * .062, RA[1], RA[2])], [.0105, .0100, .0085], PAINT, n(12, 7, 4), n(5, 3, 1)); D.tube([(s * .014, SE[1] + .008, SE[2] - .055), (s * .062, *RA[1:])], .0078, PAINT, n(12, 7, 4)); D.box((s * .062, *RA[1:]), (.008, .040, .042), INOX_, .003 if f0 else 0, 1); lod < 2 and nut(D, (s * .068, *RA[1:]), (s, 0, 0), .012, .012, INOX_)
        guardt = np.radians(np.linspace(8, 176, n(26, 14, 7)))
    # mudguard and carrier over the rear wheel
    guard(D, RA[1], RA[2], .362, 4, 172, .036, PAINT, n(30, 15, 7), n(7, 5, 3), .012, .003, .25); lod < 2 and [D.tube([(s * .036, RA[1] + .10, RA[2] + .345), (s * .062, *RA[1:])], .0035, INOX_, 5) for s in (1, -1)]
    for x in (-.062, -.021, .021, .062): D.tube([(x, .235, .735), (x, .665, .735)], .0055, INOX_, n(8, 5, 4))
    [D.tube([(-.066, y, .735), (.066, y, .735)], .0055, INOX_, n(8, 5, 4)) for y in (.235, .45, .665)]; [D.tube([(s * .062, .62, .732), (s * .068, RA[1] + .01, RA[2] + .015)], .0050, INOX_, n(8, 5, 4)) for s in (1, -1)]; lens(D, (0, .700, .640), (0, 1, 0), .026, Mat('c01818', .2, 0, 'tail'), CHROME, n(20, 10, 6), .3, .02)
    # sprung saddle on its post
    D.tube([SE - [0, 0, .06], SE + [0, .028, .105]], .0125, CHROME, k); D.tube([SE - [0, 0, .012], SE + [0, 0, .010]], .0200, CHROME, n(18, 10, 6)); o = SE + [0, .035, .118]
    q = Builder(); R = []
    for y, w, z, h in ((-.150, .012, .004, .012), (-.140, .024, .008, .020), (-.095, .030, .010, .026), (-.040, .040, .008, .030), (.015, .072, .006, .036), (.065, .098, .010, .042), (.105, .100, .018, .040), (.128, .078, .020, .030), (.136, .040, .016, .014)): O = oval(n(26, 14, 8), 2.4); R.append(np.c_[O[:, 0] * w, np.full(len(O), y), np.where(O[:, 1] > 0, O[:, 1] * h * .55, O[:, 1] * h) + z - .010 * np.exp(-(O[:, 0] / .28) ** 2) * (O[:, 1] > 0) * (y > -.05)])
    loft(q, np.array(R), TAN); D.merge(q, M4(None, o + [0, 0, .035])); [coil(D, o + [s * .062, .092, -.052], o + [s * .062, .096, .014], .014, .0032, 5, INOX_, n(9, 5), n(5, 4)) for s in (1, -1)] if lod < 2 else None; pipe(D, [o + [.062, .092, -.050], o + [.020, .0, -.030], o + [0, -.120, .012], o + [-.020, .0, -.030], o + [-.062, .092, -.050]], .0048, INOX_, n(8, 5, 4), n(5, 3, 1))
    # chain and its guard on the right
    C0, C1 = np.array([-.052, BB[1], BB[2]]), np.array([-.052, RA[1], RA[2]]); a = math.atan2(C1[2] - C0[2], C1[1] - C0[1]); P = [C0 + [0, -math.sin(a) * .090, math.cos(a) * .090], C1 + [0, -math.sin(a) * .034, math.cos(a) * .034]]; Q_ = [C1 + [0, math.sin(a) * .034, -math.cos(a) * .034], C0 + [0, math.sin(a) * .090, -math.cos(a) * .090]]
    [D.tube(p, .0050, GUN, n(6, 4, 3)) for p in (P, Q_)]; D.revolve([(.034, -.004), (.036, 0), (.034, .004), (.018, .005), (.018, -.005), (.034, -.004)], GUN, n(24, 12, 7), 'x', tuple(C1)); O = [C0 + [-.014, .105 * math.cos(t), .105 * math.sin(t)] for t in np.linspace(math.radians(20), math.radians(200), n(16, 8, 5))]; slab(D, [(p[1], p[2]) for p in O] + [(C0[1] + .10, C0[2] - .03), (C1[1] - .02, C1[2] - .012), (C1[1] - .02, C1[2] + .046)], -.0705, -.0655, PAINT, .002 if f0 else 0)
    # crank: chainring, two arms, two pedals; left arm up at rest
    cr.tube([(-.075, 0, 0), (.075, 0, 0)], .010, INOX_, n(12, 7, 5)); cr.revolve([(.086, -.0555), (.092, -.052), (.086, -.0485), (.070, -.050), (.070, -.054), (.086, -.0555)], INOX_, n(44, 22, 10), 'x'); [cr.box((-.052, .040 * math.cos(t), .040 * math.sin(t)), (.004, .072, .011), INOX_, 0, 1, rot=Rx(t)) for t in np.arange(5) * TAU / 5]
    for s, d in ((1, 1), (-1, -1)):
        beam(cr, [((s * .074, 0, 0), .0075, .015), ((s * .080, 0, d * .085), .0065, .011), ((s * .086, 0, d * .170), .0065, .013)], INOX_, n(12, 7, 4), 3.0, up=(1, 0, 0)); cr.tube([(s * .086, 0, d * .170), (s * .190, 0, d * .170)], .006, INOX_, n(8, 5, 4)); [cr.box((s * .143, y, d * .170), (.088, .018, .024), RUBB, .004 if f0 else 0, 1) for y in (-.026, .026)]; [cr.box((s * x, 0, d * .170), (.006, .078, .016), INOX_, 0, 1) for x in (.098, .188)]
    q = Builder(); q.merge(cr, M4(None, BB)); c.parts['crank'] = (q, BB, np.array([1., 0, 0]))
    # fork, front mudguard, handlebar, basket with flowers, lamp, bell
    st.tube([HB - ax * .03, HT + ax * .05], .0135, CHROME, n(16, 9, 6)); st.box(HB - ax * .036, (.105, .030, .022), PAINT, .008 if f0 else 0, 2)
    for s in (1, -1): pipe(st, [HB - ax * .036 + [s * .046, 0, 0], HB * .45 + FA * .55 + [s * .052, .030, .0], FA + [s * .058, 0, 0]], [.0120, .0110, .0085], PAINT, n(14, 8, 5), n(6, 4, 2)); st.box(FA + [s * .058, 0, 0], (.007, .030, .034), INOX_, .003 if f0 else 0, 1); lod < 2 and nut(st, FA + [s * .062, 0, 0], (s, 0, 0), .012, .012, INOX_)
    guard(st, FA[1], FA[2], .362, 22, 150, .034, PAINT, n(26, 13, 6), n(7, 5, 3), .012, .003, .25); S0 = HT + ax * .05; st.tube([S0, S0 + ax * .055, S0 + ax * .075 + [0, -.030, .006]], .0135, CHROME, n(14, 8, 5)); H0 = S0 + ax * .078 + [0, -.038, .008]
    for s in (1, -1): pipe(st, [H0, H0 + [s * .10, -.006, .006], H0 + [s * .185, .030, .045], H0 + [s * .235, .110, .048], H0 + [s * .262, .225, .012]], .0110, CHROME, n(14, 8, 5), n(6, 4, 2)); st.tube([H0 + [s * .250, .135, .044], H0 + [s * .264, .250, .004]], .0165, TAN, n(14, 8, 5)); lod < 2 and pipe(st, [H0 + [s * .215, .040, .040], H0 + [s * .245, .070, .010], H0 + [s * .262, .175, -.012]], .0045, INOX_, n(7, 4), n(5, 3))
    if lod < 2: q = Builder(); q.revolve([(0, .020), (.016, .018), (.026, .008), (.028, 0), (.024, -.002), (0, -.003)], CHROME, n(24, 12), 'z'); st.merge(q, M4(None, H0 + [.115, .004, .020])); st.tube([H0 + [.115, .004, .008], H0 + [.115, .004, .022]], .006, GUN, 7)
    B0 = H0 + [0, -.165, -.115]
    for i, (z, w, d) in enumerate(((-.10, .115, .080), (-.05, .128, .092), (.0, .140, .104), (.05, .150, .114), (.082, .158, .122))): O = oval(n(40, 20, 10), 4.) * [w, d]; st.tube(np.r_[np.c_[O, np.full(len(O), z)], [[*O[0], z]]] + B0, .0065 if i < 4 else .0095, WICK, n(7, 5, 3), caps=False)
    m = n(34, 18, 0)
    for i in range(m): u = oval(m, 4.)[i]; st.tube([B0 + [u[0] * .115, u[1] * .080, -.10], B0 + [u[0] * .140, u[1] * .104, 0], B0 + [u[0] * .158, u[1] * .122, .082]], .0038, WICK, n(5, 4), caps=False)
    q = Builder(); q.poly(np.c_[oval(n(24, 12, 8), 4.) * [.113, .078], np.full(n(24, 12, 8), -.098)], WICK); st.merge(q, M4(None, B0)); rg = np.random.default_rng(5)
    for i in range(n(26, 14, 7)):
        u = rg.uniform(-1, 1, 2) * [.115, .080]; h = rg.uniform(.075, .150); st.tube([B0 + [u[0] * .5, u[1] * .5, -.04], B0 + [u[0], u[1], h]], .003, Mat('4d7a35', .8), n(5, 3, 3)); cl = Mat(('f2c230', 'e4572e', 'f4f1ea', 'd94a7c', 'f28c28')[i % 5], .7); q = Builder(); [q.sphere((.017 * math.cos(t), .017 * math.sin(t), 0), (.0135, .0135, .006), cl, n(5, 3, 3), n(8, 5, 4)) for t in np.arange(6) * TAU / 6]; q.sphere((0, 0, .004), (.0095, .0095, .007), Mat('6a4218', .8), n(5, 3, 3), n(8, 5, 4)); st.merge(q, M4(Rx(rg.uniform(-.6, .3)) @ Ry(rg.uniform(-.5, .5)), B0 + [u[0], u[1], h + .004])); lod == 0 and st.sphere(B0 + [u[0] * 1.05, u[1] * 1.05, h - .035], (.016, .024, .004), Mat('5d8f3c', .8), 4, 8)
    lens(st, HB + [0, -.060, .075], (0, -1, -.05), .034, HEAD, CHROME, n(26, 12, 6), .3, .045); lod < 2 and st.tube([HB + [0, -.02, .075], HB + [0, -.056, .075]], .007, CHROME, 7)
    c.parts['steer'] = (st, np.array([0, -.42, .86]), None)
    if f0:                                                                         # the name on the chain guard, and in two halves on the top tube
        ink = Mat('f4f1ea', .5); q = Builder(); text(q, 'MAGRELA', .030, ink, None, 'righteous-latin-400', 2); D.merge(q, facing((-.0716, .185, .300), (-1, 0, 0), (0, -.108, .994)))
        for s in (1, -1): m_ = top0 * .5 + top1 * .5; q = Builder(); text(q, 'BARRA CIRCULAR', .013, ink, None, 'barlow-condensed-latin-700', 2); D.merge(q, facing((s * .0158, *m_[1:]), (s, 0, 0), (0, .155, .988)))
    c.B.merge(kit.solid_pos((lambda b_: (b_.tube([BB + [0, .004, .06], SE - [0, .004, .06]], .0172, PAINT, n(12, 8, 5)), b_)[1])(Builder()))); hb = H0 + np.array([.257, .195, .024]); c.x.update(H=1.12, wr=.34, ww=.042, wheels=[[0, FA[1], .34], [0, RA[1], .34]], wheel='bici', seat=[0, .20, .965], pillion=[0, .50, .79], rake=.24, bars=[[hb[0], hb[1], hb[2]], [-hb[0], hb[1], hb[2]]], pegs=[[.143, BB[1], BB[2] + .17], [-.143, BB[1], BB[2] - .17]], crank=[0, BB[1], BB[2]], mass=16); return c
