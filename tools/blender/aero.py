"""The airport: departure hall, boarding bridges and everything that rolls around parked aircraft."""
from props import *
import props

SERV = Mat('f2b21b', .45); SERVD = Mat('c98a12', .5); NAV = Mat('1c4e80', .45); TYRE = Mat('17181a', .9); PANE = Mat('0e151b', .07, .1); GREYL = Mat('c9cdd0', .5); GREYD = Mat('5a6066', .55); INKK = Mat('1c1f23', .6); STRIPE = Mat('d8452a', .45)
BACK = lambda x, y, z: mv(x, y, z, 180) @ RX                                   # drawing plane onto the back face (+Y)
SIDE = lambda x, y, z, s: mv(x, y, z, 90 * s) @ RX                             # onto the side facing +X (s = 1) or -X


def tyre(b, x, y, r, w, L, hub=Mat('dcdad2', .5), z=None):
    z = r if z is None else z; n = (22, 12, 7)[L]; h = w / 2; b.revolve([(r * .62, -h), (r * .90, -h), (r, -h * .72), (r, h * .72), (r * .90, h), (r * .62, h)], TYRE, n, 'x', (x, y, z)); b.revolve([(0, -h * .55), (r * .34, -h * .60), (r * .62, -h * .92), (r * .62, h * .92), (r * .34, h * .60), (0, h * .55)], hub, n, 'x', (x, y, z))


def rail_(b, pts, h, L, m=METAL, r=.022, mid=True):
    """Handrail over a polyline of feet."""
    p = [V3(*q) for q in pts]; up = V3(0, 0, h); b.tube([q + up for q in p], r, m, (7, 5, 3)[L]); mid and L < 2 and b.tube([q + up * .52 for q in p], r * .7, m, (5, 4, 3)[L])
    for a, c in zip(p, p[1:]): k = max(1, int(np.linalg.norm(c - a) / 1.1)); [b.tube([a + (c - a) * i / k, a + (c - a) * i / k + up], r * .85, m, (6, 4, 3)[L]) for i in range(k + 1)]


# ------------------------------------------------------------------ departure hall
def saguao(L):
    """One bay of the departure hall: services below, glazed lounge above, a roof like a gull's wing. Front = street, back = apron."""
    P = Prefab(34, 24, 0, seed=4); b = P.b; w, d, G, U = 34., 16., 3.5, 8.7; F = faces(b, w, d); step = 34 / 12
    for i in (0, 2):
        f = F[i]
        if i == 0:
            f.glass(0, 0, w, G - .1, 0, GLT, 'saguao', 12, 0, 0 if L < 2 else 1); L < 2 and [f.box(x - .05, 0, x + .05, G, 0, .14, WHITE, ('top', 'bottom')) for x in np.arange(0, w + .01, step)]
            if L == 0:
                for k in (3, 8): x = k * step; f.box(x + .05, 2.35, x + step - .05, 2.62, 0, .22, ALU); [f.box(x + q, 0, x + q + .05, 2.35, .02, .10, ALU) for q in (.06, step / 2 - .03, step / 2 + .02, step - .11)]; f.box(x + .4, 2.42, x + step - .4, 2.55, .22, .23, LT)
        else:
            q = (0, 1.0, 5.8, 6.4, 11.2, 15.6, 20., 23.5, 24.2, 29.1, 34.); [f.wall(a, 0, c, G - .1, [], WALL2, 1, zs=(.45, 2.7)) for a, c in zip(q, q[1:])]      # corners alone would carry the shade of the ground over the whole wall
            for x, m in ((1.3, ZINC), (6.7, ZINC), (24.6, ZINC)):                     # roller doors of the baggage hall
                f.box(x - .14, 0, x + 4.34, 3.02, 0, .07, SERV); f.box(x, 0, x + 4.2, 2.88, .07, .09, m); L == 0 and [f.box(x + .03, z, x + 4.17, z + .10, .09, .115, m) for z in np.arange(.08, 2.8, .17)]; L < 2 and [b.tube([f.p(x + q, 0, .7), f.p(x + q, .95, .7)], .09, SERV, 8) for q in (-.35, 4.55)]
            f.box(20.2, 0, 21.3, 2.2, 0, .05, GREYD); f.box(22.2, 0, 23.3, 2.2, 0, .05, GREYD); L == 0 and [f.box(x, 1.0, x + .04, 1.2, .05, .11, ALU) for x in (21.1, 22.36)]; L == 0 and [f.box(x, 2.45, x + .5, 2.6, 0, .2, LT) for x in (3.2, 8.6, 20.5, 26.5)]
        f.box(0, G - .1, w, G + .42, 0, .55, WHITE); f.glass(0, G + .42, w, U, 0, GLT, 'saguao', 12, 0, 0 if L < 2 else 1)
        if L < 2: [f.box(x - .05, G + .42, x + .05, U, 0, .20, WHITE, ('top', 'bottom')) for x in np.arange(0, w + .01, step)]; f.box(0, G + 2.95, w, G + 3.03, 0, .16, WHITE)
        L == 0 and f.box(0, G + .42, w, G + .50, .40, .50, ALU)
    for i in (1, 3): [F[i].wall(a, 0, a + d / 4, U + 1.2, [], WALL, 1, zs=(.5, 3.2, 7.8)) for a in np.arange(4) * d / 4]
    n = (26, 12, 6)[L]; y = np.linspace(-11.8, 11.8, n + 1); u = (y + 11.8) / 23.6; z = U + .35 + 1.75 * np.sin(np.pi * u) ** 1 + 1.25 * u ** 2; top = [(a, c) for a, c in zip(y, z)]; th = .42 - .30 * np.abs(2 * u - 1) ** 3
    slab(b, top + [(a, c - t) for a, c, t in zip(y, z, th)][::-1], -17, 17, WHITE); L < 2 and slab(b, [(a, c - t - .002) for a, c, t in zip(y, z, th)][1:-1] + [(a, c - t - .07) for a, c, t in zip(y, z, th)][1:-1][::-1], -16.98, 16.98, WOODL)
    zr = lambda q: float(np.interp(q, y, z - th))
    for x in (-11.33, 0, 11.33):
        for s in (-1, 1):
            a = V3(x, s * 9.9, 0); b.tube([a, a + (0, 0, 5.0)], .17, WHITE, (14, 8, 5)[L]); L < 2 and b.revolve([(.30, 0), (.30, .10), (.19, .16)], GREYD, 14, 'z', a); [b.tube([a + (0, 0, 4.95), (x + dx, s * 10.4, zr(s * 10.4))], .10, WHITE, (10, 6, 4)[L]) for dx in (-2.4, 2.4)]; P.solid(x, s * 9.9, 0, .45, .45, 8)
    L < 2 and [b.box((x, 0, float(np.interp(0, y, z)) + .55), (2.2, 5.5, 1.1), GREYL, .06) for x in (-9, 9)]
    f = F[2]; f.box(14.6, 6.75, 19.4, 8.35, .34, .56, NAV); P.sign(f, 14.75, 6.9, 19.25, 8.2, .58, 'portao'); f = F[0]; P.sign(f, 5, G - .06, 29, G + .38, .57, 'aeroporto'); zt = float(z[0]) + .12; P.sign(Face(b, (-15, -11.5, zt), (1, 0, 0)), 0, .25, 30, 2.55, 0, 'aerotopo')
    P.solid(0, 0, 0, w, d, U + 2.2); P.light((-8, 11.0, 7.6), 'fff2d8', 20); P.light((8, 11.0, 7.6), 'fff2d8', 20); P.light((0, -10.5, 6.5), 'ffe9c4', 18); P.h = float(z.max()) + 1.2; return P


def ponte(L):
    """Boarding bridge: round head at the hall, two tunnels that slide into each other, cabin with a folding hood at the aircraft's door.
    Origin: centre line of the stand at the wall of the hall; +Y = towards the apron."""
    P = Prefab(32, 15, 0, seed=2); b = P.b; A, B = V3(13., 3.2, 0), V3(4.6, 9.8, 0); zA, zB, H = 3.55, 2.12, 2.62; k = (36, 18, 9)[L]; e = B - A; ln = float(np.linalg.norm(e)); rz = math.degrees(math.atan2(e[1], e[0])); M = mv(A[0], A[1], zA, rz, 0, math.degrees(math.atan2(zA - zB, ln)))
    b.box((13., .9, zA + H / 2), (2.3, 2.4, H), GREYL, .03 if L == 0 else 0); b.box((13., .9, zA - .12), (2.0, 2.4, .24), GREYD)
    b.revolve([(0, zA - .30), (1.75, zA - .30), (1.90, zA - .22), (1.90, zA + .02), (1.80, zA + .04), (1.80, zA + H - .04), (2.02, zA + H + .02), (2.02, zA + H + .16), (1.4, zA + H + .30), (0, zA + H + .36)], WHITE, k, 'z', (A[0], A[1], 0)); L < 2 and b.revolve([(1.805, zA + 1.05), (1.812, zA + 1.05), (1.812, zA + 1.95), (1.805, zA + 1.95)], PANE, k, 'z', (A[0], A[1], 0))
    b.revolve([(.62, 0), (.62, .22), (.42, .30), (.42, zA - .30)], GREYL, (20, 10, 6)[L], 'z', (A[0], A[1], 0))

    def tunnel(x0, x1, w, h, m):
        q = Builder(); q.box(((x0 + x1) / 2, 0, h / 2), (x1 - x0, w, h), m, .04 if L == 0 else 0, 2)
        for s in (1, -1):
            for a in np.arange(x0 + .25, x1 - 1.0, 1.35): L < 2 and q.box((a + .55, s * w / 2, 1.42), (1.10, .024, .82), PANE, .008 if L == 0 else 0)
            L == 0 and [q.box((a, s * (w / 2 + .02), .55), (.05, .05, .86), m) for a in np.arange(x0 + .15, x1, .30)]; L == 0 and [q.box((a, s * (w / 2 + .02), 2.18), (.05, .05, .46), m) for a in np.arange(x0 + .15, x1, .30)]
            L < 2 and q.box(((x0 + x1) / 2, s * (w / 2 - .06), -.09), (x1 - x0, .12, .18), GREYD)
        b.merge(q, M)
    tunnel(1.5, 6.6, 2.25, H, WHITE); tunnel(6.3, ln - .2, 1.98, H - .16, GREYL)
    if L < 2: q = Builder(); q.box((3.2, 0, H + .28), (1.9, 1.1, .5), GREYL, .05, 2); q.revolve([(.34, .53), (.34, .55), (0, .56)], INKK, 14, 'z', (3.2, 0, H)); b.merge(q, M)
    # cabin and hood
    c = V3(3.35, 9.8, zB); b.box(c + (.2, 0, 1.42), (2.6, 2.7, 2.84), WHITE, .10 if L == 0 else 0, 3); b.box(c + (.2, 0, -.10), (2.5, 2.5, .20), GREYD); L < 2 and [b.box(c + (.45, s * 1.35, 1.62), (1.5, .03, .95), PANE, .01) for s in (1, -1)]
    for i in range((5, 3, 1)[L]): t = i / 4 if L == 0 else i / 2; b.box(c + (-1.16 - .10 * i, 0, 1.32), (.085 if L == 0 else .2, 2.42 - .16 * t, 2.62 - .16 * t), RUBB, .035 if L == 0 else 0, 2)
    # portal with wheels
    g = A + e * .70; u = V3(*(e / ln)); n_ = V3(-u[1], u[0], 0); zg = zA + (zB - zA) * .70
    for s in (1, -1):
        q = g + n_ * s * 1.42; b.tube([q + (0, 0, .75), q + (0, 0, zg + .15)], .13, SERV, (12, 7, 4)[L]); T = mv(q[0], q[1], 0, rz); w_ = Builder(); [tyre(w_, 0, y_, .42, .26, L) for y_ in (-.48, .48)]; w_.box((0, 0, .62), (.34, 1.2, .30), SERV, .04 if L == 0 else 0); b.merge(w_, T)
    b.tube([g - n_ * 1.42 + (0, 0, zg - .28), g + n_ * 1.42 + (0, 0, zg - .28)], .15, SERV, (12, 7, 4)[L]); L == 0 and [b.tube([g + n_ * s * 1.42 + (0, 0, 1.0), g - n_ * s * 1.42 + (0, 0, zg - .35)], .035, SERVD, 6) for s in (1, -1)]
    if L < 2: stairs(b, (7.4, 12.2, 0), (4.6, 12.2, zB), .9, GREYD, 11, False); b.box((3.9, 11.75, zB - .04), (1.7, 1.9, .08), GREYD); [rail_(b, [(7.4, 12.2 + s * .42, 0), (4.7, 12.2 + s * .42, zB)], 1.0, L, SERV) for s in (1, -1)]; b.sphere(c + (1.2, 1.2, 2.95), .11, Mat('ff9a20', .3, 0, 'lamp'), 6, 10); P.solid(6, 12.2, 0, 3., .9, 1.2)
    P.solid(A[0], A[1], 0, 1.2, 1.2, 3.3); P.solid(A[0], A[1], 3.2, 3.7, 3.7, 3.0); P.solid(13, .9, 3.3, 2.3, 2.4, 3.0); m_ = (A + B) / 2; P.solid(m_[0], m_[1], 2.35, ln, 2.2, 3.4, math.radians(rz)); P.solid(3.5, 9.8, 1.95, 3.0, 2.7, 3.1); [P.solid(*(g + n_ * s * 1.42)[:2], 0, .5, 1.6, 2.6, math.radians(rz)) for s in (1, -1)]; P.light((5., 11.6, 4.6), 'fff0d0', 10); P.h = zA + H + .9; return P


# ------------------------------------------------------------------ on the apron
def escada_av(L):
    """Passenger stairs on wheels. The front (-Y) end touches the aircraft."""
    P = Prefab(2.4, 7.4, 3.3, seed=1); b = P.b; z = 2.08; k = L == 0
    b.box((0, .75, z - .06), (1.7, 1.5, .12), GREYL, .02 if k else 0); b.box((0, -.03, z - .10), (1.75, .10, .22), RUBB, .04 if k else 0, 2); stairs(b, (0, 5.35, .42), (0, 1.5, z), 1.35, GREYL, 10, False)
    for s in (1, -1):
        slab(b, [(.05, z - .28), (1.5, z - .30), (5.45, .40), (6.6, .40), (6.6, .72), (5.55, .74), (1.55, z + .02), (.05, z + .02)], s * .78 - .05, s * .78 + .05, WHITE, .015 if k else 0); slab(b, [(1.55, z - .20), (5.45, .50), (6.5, .50), (6.5, .60), (5.50, .61), (1.55, z - .08)], s * .84 - .006, s * .84 + .006, STRIPE); rail_(b, [(s * .78, .05, z), (s * .78, 1.5, z), (s * .78, 5.4, .62)], .98, L, ALU, .024)
        [tyre(b, s * .80, y, .33, .22, L) for y in (1.9, 5.7)]; L < 2 and [b.tube([(s * .62, 1.2, .5), (s * .62, .9, z - .1)], .05, GREYD, 8), b.tube([(s * .95, 3.0, .06), (s * .95, 3.0, .7)], .045, GREYD, 7), b.box((s * .95, 3.0, .04), (.26, .26, .05), GREYD)]
    b.box((0, 3.8, .50), (1.45, 5.4, .16), GREYD, .02 if k else 0); L < 2 and b.tube([(0, 6.5, .48), (0, 7.5, .40)], .045, GREYD, 8); L < 2 and b.revolve([(.05, -.02), (.09, -.02), (.09, .02), (.05, .02)], GREYD, 12, 'z', (0, 7.56, .40))
    if k: text(b, 'JACI', .17, WHITE, SIDE(.852, 3.62, .98, 1) @ mv(0, 0, 0, 23.6), 'righteous-latin-400', 2); text(b, 'JACI', .17, WHITE, SIDE(-.852, 3.62, .98, -1) @ mv(0, 0, 0, -23.6), 'righteous-latin-400', 2)
    P.solid(0, .8, 0, 1.7, 1.5, z); [P.solid(0, 1.5 + .77 * i + .38, 0, 1.6, .77, z - .32 * i - .1) for i in range(5)]; P.solid(0, 6., 0, 1.6, 1.2, .7); return P


def tanque_av(L):
    """Fuel truck of the airport."""
    P = Prefab(2.6, 8.6, 3.1, seed=1); b = P.b; k = L == 0; n = (30, 16, 8)[L]; bv = .05 if k else 0
    b.box((0, .2, .72), (.95, 8.0, .24), INKK); [tyre(b, s * x, y, .50, .30, L) for s in (1, -1) for x, y in ((1.02, -2.75), (1.02, 1.75), (1.02, 3.05))]
    o = [(-4.20, .55), (-4.24, 1.35), (-4.02, 1.55), (-3.78, 2.62), (-3.55, 2.76), (-2.30, 2.78), (-2.18, 2.66), (-2.18, .62), (-2.24, .55)]; slab(b, chaikin(o, 1 if k else 0), -1.16, 1.16, WHITE, bv); slab(b, [(-4.06, 1.60), (-3.86, 2.52), (-3.84, 2.52), (-4.03, 1.60)], -1.0, 1.0, PANE)
    for s in (1, -1): b.box((s * 1.163, -3.05, 2.02), (.012, 1.05, .78), PANE, .004 if k else 0); L < 2 and b.box((s * 1.165, -3.02, 1.02), (.012, 1.25, .34), SERV); L < 2 and b.box((s * 1.30, -3.86, 1.95), (.10, .12, .42), INKK, .03 if k else 0); L < 2 and b.box((s * .80, -4.235, .92), (.42, .05, .20), LT, .02 if k else 0)
    b.box((0, -4.24, .62), (2.3, .16, .26), GREYD, bv); O = [(1.12 * math.cos(t), 1.78 + .74 * math.sin(t)) for t in np.arange(n) * TAU / n]; Y = [(-1.92, .82), (-1.86, .96), (-1.75, 1.), (4.05, 1.), (4.16, .96), (4.22, .82)]; loft(b, [[(x * f, y, 1.78 + (z - 1.78) * f) for x, z in O] for y, f in Y], WHITE); [loft(b, [[(x * 1.004, y0 + q, 1.78 + (z - 1.78) * 1.004) for x, z in O] for q in (0, .30)], SERV) for y0 in (-1.35, 3.35)]
    b.box((0, 1.15, 1.02), (2.2, 6.0, .16), INKK); L < 2 and [b.box((s * 1.0, -.55, .82), (.45, 1.5, .62), GREYD, bv) for s in (1, -1)]; L < 2 and rail_(b, [(-.55, -1.6, 2.50), (.55, -1.6, 2.50), (.55, 3.9, 2.50), (-.55, 3.9, 2.50), (-.55, -1.6, 2.50)], .34, L, METAL, .018, False); L < 2 and [b.revolve([(.26, 0), (.26, .10), (.10, .13), (0, .13)], GREYL, 14, 'z', (0, y, 2.50)) for y in (-.4, 2.4)]
    if k:
        for i in range(5): b.revolve([(.36 - .0 * i, -.03), (.39, 0), (.36, .03)], RUBB, 26, 'x', (1.06 + .055 * i - .11, -.55, 1.32))
        for s in (1, -1): text(b, 'COMBUSTÍVEL DE AVIAÇÃO', .26, NAV, SIDE(s * 1.128, 1.15, 1.86, s), 'archivo-black-latin-400', 2); text(b, 'INFLAMÁVEL · QAV-1', .19, STRIPE, SIDE(s * 1.12, 1.15, 1.50, s), 'archivo-black-latin-400', 2)
        text(b, 'ABASTECE CÉU', .16, NAV, BACK(0, 4.225, 1.82), 'righteous-latin-400', 2); b.sphere((0, -2.6, 2.86), .10, Mat('ff9a20', .3, 0, 'lamp'), 6, 10); [b.box((s * .92, 4.24, 1.0), (.26, .03, .14), RED, .01) for s in (1, -1)]; [b.box((0, 4.32, .35 + .28 * i), (.5, .03, .03), METAL) for i in range(7)]; [b.box((s * .25, 4.32, 1.2), (.03, .03, 1.8), METAL) for s in (1, -1)]
    P.solid(0, -3.2, .3, 2.35, 2.1, 2.5); P.solid(0, 1.15, .3, 2.3, 6.2, 2.4); return P


def bagagem(L):
    """Tractor with two baggage carts, one of them full."""
    P = Prefab(2.0, 10.6, 2.0, seed=6); b, rg = P.b, P.rg; k = L == 0; bv = .05 if k else 0
    slab(b, chaikin([(-5.2, .35), (-5.24, .72), (-5.05, .92), (-3.95, .98), (-3.80, .74), (-3.05, .72), (-2.95, .98), (-2.55, .98), (-2.5, .35)], 1 if k else 0), -.62, .62, SERV, bv); [tyre(b, s * .60, y, .32, .22, L) for s in (1, -1) for y in (-4.55, -3.0)]; b.box((0, -5.23, .55), (1.1, .06, .26), INKK, .02 if k else 0); L < 2 and [b.box((s * .42, -5.25, .72), (.16, .04, .11), LT, .015 if k else 0) for s in (1, -1)]
    b.box((0, -3.05, .98), (.52, .46, .12), INKK, .04 if k else 0, 2); b.box((0, -2.82, 1.24), (.50, .10, .44), INKK, .04 if k else 0, 2)
    if L < 2: b.tube([(0, -3.95, .95), (0, -3.62, 1.22)], .025, INKK, 7); a = np.arange(21) * TAU / 20; b.tube([(.18 * math.cos(q), -3.60 + .10 * math.sin(q) * .5, 1.23 + .16 * math.sin(q)) for q in a], .013, INKK, 5, caps=False)
    BAG = ('8a2f26', '24466e', '1f1f22', '2a7a4b', 'c08a2a', '6a4a8a', 'b8b4aa', '3a3f45', 'd0603a')
    for y0, full in ((-.55, True), (3.35, False)):
        b.box((0, y0 + 1.0, .46), (1.55, 2.9, .12), GREYD, .02 if k else 0); [tyre(b, s * .66, y0 + q, .22, .14, L) for s in (1, -1) for q in (.05, 1.95)]; L < 2 and b.tube([(0, y0 - .45, .44), (0, y0 - 1.15, .42)], .03, GREYD, 6)
        for s in (1, -1): L < 2 and [b.tube([(s * .74, y0 + q, .5), (s * .74, y0 + q, 1.92)], .025, GREYL, (7, 4)[L]) for q in (-.4, 2.4)]
        b.box((0, y0 + 1.0, 1.95), (1.62, 2.98, .07), NAV, .03 if k else 0, 2)
        for i in range((17 if full else 5) if L < 2 else (4 if full else 1)):
            c = Mat(BAG[int(rg.integers(len(BAG)))], .6); sx, sy, sz = (rg.uniform(.38, .52), rg.uniform(.55, .74), rg.uniform(.22, .30)) if L < 2 else (1.3, 1.2, .5); q = i % 6 if full else i; x = (-.42 + .42 * (q % 3) + rg.uniform(-.03, .03)) if L < 2 else 0; y = y0 + (.25 + 1.25 * (q // 3) + rg.uniform(-.1, .1)); z = .52 + .29 * (i // 6 if full else 0) + sz / 2; b.box((x, y, z), (sx * .82, sy, sz), c, .045 if k else 0, 2, rot=mv(rz=rg.uniform(-8, 8))[:3, :3]); k and b.box((x, y - sy / 2 - .012, z), (.14, .03, .03), INKK, .008)
    P.solid(0, -3.9, 0, 1.4, 2.8, 1.1); [P.solid(0, y0 + 1., 0, 1.6, 2.9, 1.9) for y0 in (-.55, 3.35)]; return P


def gerador_av(L):
    """Ground power unit with its cable on the concrete."""
    P = Prefab(1.6, 3.4, 1.4, seed=1); b = P.b; k = L == 0; b.box((0, 0, .78), (1.25, 2.1, .95), SERV, .06 if k else 0, 3); b.box((0, 0, .30), (1.15, 2.0, .10), INKK); [tyre(b, s * .55, y, .24, .15, L) for s in (1, -1) for y in (-.7, .7)]
    if L < 2: [b.box((s * .628, .35, .86), (.012, .95, .55), INKK) for s in (1, -1)]; b.box((0, -1.055, .92), (.8, .012, .42), INKK); b.tube([(0, 1.0, .30), (0, 1.75, .26)], .03, INKK, 6); b.tube([(.45, .6, 1.25), (.45, .6, 1.42)], .045, GREYD, 8); b.tube(catmull([(-.2, -1.05, .7), (-.3, -1.35, .06), (-.9, -1.7, .03), (-.6, -2.4, .03), (.3, -2.5, .03), (.7, -3.2, .03)], 5), .032, RUBB, 7)
    if k: [b.box((s * .642, .35, z), (.016, .92, .03), SERVD) for s in (1, -1) for z in np.arange(.63, 1.12, .08)]; text(b, '115 V', .16, INKK, SIDE(.632, -.62, .86, 1), 'archivo-black-latin-400', 2); text(b, '115 V', .16, INKK, SIDE(-.632, -.62, .86, -1), 'archivo-black-latin-400', 2)
    P.solid(0, 0, 0, 1.25, 2.1, 1.25); return P


def rebocador(L):
    """Flat tug that pushes aircraft back from the gate."""
    P = Prefab(2.6, 5.6, 1.9, seed=1); b = P.b; k = L == 0; bv = .06 if k else 0; slab(b, chaikin([(-2.6, .34), (-2.66, .78), (-2.45, .94), (2.45, .98), (2.62, .80), (2.58, .34)], 1 if k else 0), -1.15, 1.15, SERV, bv); [tyre(b, s * 1.02, y, .46, .34, L) for s in (1, -1) for y in (-1.55, 1.55)]
    slab(b, [(-.55, .95), (-.30, 1.72), (.95, 1.74), (1.1, .95)], -1.02, 1.02, WHITE, bv); slab(b, [(-.52, 1.06), (-.33, 1.66), (-.30, 1.66), (-.49, 1.06)], -.92, .92, PANE); [b.box((s * 1.022, .32, 1.38), (.014, 1.05, .50), PANE, .004 if k else 0) for s in (1, -1)]; L < 2 and b.sphere((0, .4, 1.82), .10, Mat('ff9a20', .3, 0, 'lamp'), 6, 10)
    if L < 2: b.tube([(0, -2.6, .42), (0, -5.0, .40)], .055, STRIPE, 8); b.box((0, -5.05, .40), (.5, .14, .12), STRIPE, .02); [b.box((s * .8, -2.63, .72), (.3, .05, .13), LT, .02 if k else 0) for s in (1, -1)]
    if k: [text(b, 'SIGA-ME DEVAGAR', .15, INKK, SIDE(s * 1.156, 0, .66, s), 'archivo-black-latin-400', 2) for s in (1, -1)]
    P.solid(0, 0, .1, 2.3, 5.2, .9); P.solid(0, .3, .9, 2.0, 1.6, .9); return P


def refletor(L):
    """Tall mast with floodlights over the apron."""
    P = Prefab(3, 3, 17.4); b = P.b; b.revolve([(.55, 0), (.55, .35), (.24, .42), (.22, 2), (.11, 16.2), (0, 16.25)], GREYL, (16, 9, 5)[L], 'z'); b.box((0, 0, 16.1), (2.9, .16, .16), GREYD); b.box((0, 0, 15.2), (2.9, .16, .16), GREYD) if L < 2 else None
    for z in (16.1, 15.2):
        for x in (-1.2, 0, 1.2): M = mv(x, -.22, z, 0, -38); q = Builder(); q.box((0, 0, 0), (.62, .20, .46), GREYD, .03 if L == 0 else 0); q.box((0, -.105, 0), (.54, .014, .38), LT); b.merge(q, M)
    L == 0 and [b.box((0, .25, z), (.36, .03, .03), METAL) for z in np.arange(2.4, 15.8, .4)]; P.solid(0, 0, 0, .8, .8, 16); P.light((0, -4., 14.), 'f4f6ff', 34); return P


AERO = dict(saguao=saguao, ponte=ponte, escada_av=escada_av, tanque_av=tanque_av, bagagem=bagagem, gerador_av=gerador_av, rebocador=rebocador, refletor=refletor)
if __name__ == '__main__': run(AERO)
