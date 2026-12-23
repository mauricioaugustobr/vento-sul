"""Brazil in the streets: food stalls of the 27 states, festa bunting, frevo umbrellas, Bonfim ribbons, the festive ox and a sailing raft."""
from props import *
from vslib import KIND, Baked, ambient

WD, WL, WK = grain('99683c', 'z'), grain('a87646', 'x'), grain('8c5c32', 'x'); ALUM = Mat('b9bfc2', .28, .9); IRON = Mat('2a2826', .62, .5); CLAY = Mat('9c4a2c', .72); CLAYB = Mat('2b2320', .5); GOURD = Mat('5a3218', .38); OIL = Mat('c98a22', .10); PAN = Mat('d8dcde', .3, .8)
CO = lambda h, r=.5, m=0.: Mat(h, r, m)
NB = [22, 11, 6]                                            # segments of round vessels per level


def pchip_rows(rows, n):
    """Rows of numbers resampled smoothly along the first column."""
    R_ = np.array(rows, float); t = np.linspace(0, 1, len(R_)); u = np.linspace(0, 1, n); return np.array([pchip(list(zip(t, R_[:, k])), u) for k in range(R_.shape[1])]).T


def vary(rg, h, k=.12): return Mat(tuple(np.clip(np.array(hexc(h)) * rg.uniform(1 - k, 1 + k), 0, 1)), .5)


def pot(b, x, y, z, r, h, m, L, belly=0., rim=.012, inside=None, lid=False, ears=True, food=None):
    """Cooking pot: rounded base, rolled rim, two handles; food = (colour, level 0..1)."""
    n = NB[L]; k = belly; prof = [(0, 0), (r * .80, 0), (r * .93, h * .05), (r * (1 + k * .5), h * .22), (r * (1 + k), h * .5), (r * (1 + k * .35), h * .86), (r, h * .97), (r + rim, h), (r + rim * .4, h + rim * .7), (r - rim * .7, h - rim * .2)] if L == 0 else [(0, 0), (r * .85, 0), (r * (1 + k), h * .45), (r + rim, h), (r - rim, h)]
    b.revolve(prof, m, n, 'z', (x, y, z), flip=False); lv = h * (food[1] if food else .8)
    b.revolve([(r - rim, h), (r * .97, lv)], inside or m, n, 'z', (x, y, z), flip=True)
    if food and not lid: b.revolve([(0, lv + r * .015), (r * .6, lv + r * .012), (r * .97, lv)], Mat(food[0], .28), n, 'z', (x, y, z), flip=False)
    if lid:
        b.revolve([(r + rim, h), (r * .96, h + r * .09), (r * .55, h + r * .21), (0, h + r * .24)], m, n, 'z', (x, y, z), flip=False)
        if L < 2: b.revolve([(r * .10, h + r * .22), (r * .07, h + r * .30), (r * .14, h + r * .36), (r * .12, h + r * .42), (0, h + r * .43)], BLK, 10 if L == 0 else 5, 'z', (x, y, z), flip=False)
    if ears and L < 2:
        for s in (1, -1): b.tube(catmull([(x + s * r * .98, y - r * .24, z + h * .80), (x + s * (r + .045), y - r * .16, z + h * .83), (x + s * (r + .045), y + r * .16, z + h * .83), (x + s * r * .98, y + r * .24, z + h * .80)], 4 if L == 0 else 1), .009, m, 6 if L == 0 else 4)


def ladle(b, a, c, m, L, bowl=.045):
    """Handle from a to c with a small bowl at c."""
    b.tube([a, (np.array(a) * .3 + np.array(c) * .7 + (0, 0, .012)), c], .0065, m, 6 if L == 0 else 4)
    if L == 0: dome(b, (c[0], c[1], c[2]), (bowl, bowl, -bowl * .8), m, 12, 4, low=.5); dome(b, (c[0], c[1], c[2] + .001), (bowl * .93, bowl * .93, -bowl * .7), m, 12, 4, low=.5)


def bowl(b, x, y, z, r, m, L, food=None, heap=.35, rg=None, bits=None):
    n = NB[L]; b.revolve([(0, .004), (r * .45, 0), (r * .52, .004), (r * .86, r * .34), (r, r * .62), (r * .94, r * .64)] if L == 0 else [(0, 0), (r * .5, 0), (r, r * .62)], m, n if L else 18, 'z', (x, y, z), flip=False); b.revolve([(r * .95, r * .63), (r * .85, r * .45)], m, n if L else 18, 'z', (x, y, z), flip=True)
    if food:
        dome(b, (x, y, z + r * .45), (r * .90, r * .90, r * heap), Mat(food, .55), 14 if L == 0 else 7, 4 if L == 0 else 2, low=.5)
        if L == 0 and bits:
            for k in range(bits[1]): a, q = rg.uniform(0, TAU), r * .72 * math.sqrt(rg.uniform(0, 1)); h = r * .45 + r * heap * math.sqrt(max(0, 1 - (q / (r * .9)) ** 2)); dome(b, (x + q * math.cos(a), y + q * math.sin(a), z + h), (r * .10, r * .07, r * .05), vary(rg, bits[0][k % len(bits[0])]), 6, 3, mv(rz=rg.uniform(0, 180))[:3, :3])


def burner(b, x, y, z, w, L):
    b.box((x, y, z + .045), (w, w * .82, .07), IRON, .012 if L == 0 else 0, 2)
    if L == 0:
        for a in range(4): t = a * math.pi / 2 + .785; b.tube([(x + math.cos(t) * w * .48, y + math.sin(t) * w * .42, z + .095), (x + math.cos(t) * w * .12, y + math.sin(t) * w * .12, z + .10)], .008, IRON, 5)
        a = np.linspace(0, TAU, 25); b.tube(np.c_[x + w * .30 * np.cos(a), y + w * .30 * np.sin(a), 0 * a + z + .088], .006, IRON, 5, caps=False); b.revolve([(0, 0), (.018, 0), (.016, .014), (0, .016)], RED, 10, 'y', (x - w * .3, y - w * .42, z + .045), flip=False)


def bottle(b, x, y, z, m, L, h=.24, r=.032, cap=RED, label=None):
    n = 12 if L == 0 else 6; b.revolve([(0, 0), (r * .9, 0), (r, h * .03), (r, h * .55), (r * .82, h * .66), (r * .38, h * .80), (r * .36, h * .94), (0, h * .94)] if L == 0 else [(0, 0), (r, 0), (r, h * .55), (r * .38, h * .8), (r * .36, h * .94), (0, h * .94)], m, n, 'z', (x, y, z), flip=False)
    if L < 2: b.revolve([(r * .42, h * .92), (r * .42, h), (0, h)], cap, n, 'z', (x, y, z), flip=False)
    if L == 0 and label: b.revolve([(r * 1.015, h * .16), (r * 1.015, h * .46)], label, n, 'z', (x, y, z), flip=False)


def cup(b, x, y, z, m, L, h=.10, r=.034, fill=None):
    n = 12 if L == 0 else 6; b.revolve([(0, 0), (r * .74, 0), (r, h), (r * .93, h), (r * .88, h * .86)] if L == 0 else [(0, 0), (r * .74, 0), (r, h)], m, n, 'z', (x, y, z), flip=False)
    if fill: b.revolve([(0, h * .87), (r * .93, h * .87)], Mat(fill, .2), n, 'z', (x, y, z), flip=False)


def basket(b, x, y, z, w, d, h, m, L):
    """Woven basket: rows of rounded strands around a flared body."""
    k = 7 if L == 0 else 2; a = np.linspace(0, TAU, (40 if L == 0 else 12) + 1)[:-1]; e = 2.8; sx = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** (2 / e); sy = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** (2 / e)
    def ring(q, s=1., j=0): return np.c_[x + sx * w / 2 * (.84 + .16 * q) * s, y + sy * d / 2 * (.84 + .16 * q) * s, 0 * a + z + q * h] if L else np.c_[x + sx * w / 2 * (.84 + .16 * q) * (s + .018 * np.where((np.arange(len(a)) + j) % 2, 1, -1)), y + sy * d / 2 * (.84 + .16 * q) * (s + .018 * np.where((np.arange(len(a)) + j) % 2, 1, -1)), 0 * a + z + q * h]
    R_ = [ring(i / k, 1., i) for i in range(k + 1)]; b.grid(np.array(R_), m, closed_v=True, flip=True); b.grid(np.array([ring(1, .93), ring(.55, .90)]), m, closed_v=True, flip=True); q = np.r_[ring(1, .985), ring(1, .985)[:1]]; b.tube(q, .012 if L == 0 else .014, m, 6 if L == 0 else 4, caps=False)
    if L == 0: b.tube(catmull([(x - w * .47, y, z + h * .9), (x - w * .40, y, z + h * 1.7), (x, y, z + h * 2.05), (x + w * .40, y, z + h * 1.7), (x + w * .47, y, z + h * .9)], 5), .011, m, 6)


def heap(b, rg, x, y, z, w, d, c, r, n, L, sq=(1, 1, .8), rnd=.0, col=.12, layers=3):
    """Pile of round goods: layers that shrink towards the top."""
    m = n if L == 0 else max(4, n // 4)
    for i in range(m):
        u = i / m; ly = int(u * layers); s = 1 - ly * .28; a = i * 2.39996; q = math.sqrt(((i * layers / m) % 1)) * .92; p = (x + math.cos(a) * q * w / 2 * s, y + math.sin(a) * q * d / 2 * s, z + ly * r * 1.35 + rg.uniform(-.2, .2) * r); k = (1 if L == 0 else 1.7) * rg.uniform(.9, 1.1)
        dome(b, p, (r * sq[0] * k, r * sq[1] * k, r * sq[2] * k), vary(rg, c, col), 9 if L == 0 else 5, 4 if L == 0 else 2, mv(rz=rg.uniform(0, 180), rx=rg.uniform(-14, 14), ry=rg.uniform(-14, 14))[:3, :3])


def fish(b, x, y, z, ln, c, L, rz=0., side=True):
    """Whole fish lying on its side."""
    n = 14 if L == 0 else 7; t = np.linspace(0, 1, n); H = ln * .17 * np.sin(np.pi * np.clip(t * 1.06 + .03, 0, 1)) ** .72 * (1 - .45 * t) + ln * .010; W = H * .38; k = 12 if L == 0 else 6; a = np.arange(k) * TAU / k; S = np.array([np.c_[np.full(k, (q - .5) * ln), h * np.cos(a), w * np.sin(a)] for q, h, w in zip(t, H, W)]); q = Builder(); q.grid(S, None, closed_v=True, flip=True, matfn=lambda i, j: Mat(c, .28, .25) if math.sin(a[j]) > -.2 else Mat('d9dcd6', .3, .2)); q.poly(S[0], Mat(c, .3), flip=True); q.poly(S[-1], Mat(c, .3))
    tl = np.array([(.485, 0, 0), (.60, .11, 0), (.575, .0, 0), (.60, -.11, 0)]) * ln; q.poly(tl, Mat(c, .4)); q.poly(tl[::-1] - (0, 0, .001), Mat(c, .4)); dr = np.array([(-.12, .15, 0), (.02, .21, 0), (.16, .12, 0)]) * ln
    for s in (1, -1): q.poly(dr * (1, s, 1), Mat(c, .4), flip=s < 0); q.poly(dr * (1, s, 1) - (0, 0, .001), Mat(c, .4), flip=s > 0)
    if L == 0: q.sphere((-ln * .40, ln * .022, ln * .036), ln * .013, BLK, 5, 7)
    b.merge(q, mv(x, y, z, rz=rz))


def crab(b, x, y, z, r, c, L, rz=0.):
    m = Mat(c, .35); q = Builder(); dome(q, (0, 0, r * .28), (r, r * .74, r * .42), m, 16 if L == 0 else 8, 6 if L == 0 else 3, low=.72)
    if L < 2:
        for s in (1, -1):
            for i in range(4 if L == 0 else 2): a = -.55 + i * (.42 if L == 0 else .8); q.tube([(s * r * .80 * math.cos(a), r * .62 * math.sin(a), r * .30), (s * r * (1.28 + .08 * i), r * (.95 * math.sin(a) + .06), r * .52), (s * r * (1.60 + .05 * i), r * (1.25 * math.sin(a) + .10), 0)], [r * .085, r * .065, r * .022], m, 5 if L == 0 else 3)
            q.tube([(s * r * .62, -r * .52, r * .3), (s * r * 1.02, -r * .92, r * .42), (s * r * .78, -r * 1.22, r * .34)], [r * .10, r * .13, r * .15], m, 6 if L == 0 else 4); [q.tube([(s * r * .78, -r * 1.22, r * .34), (s * r * (.66 + .16 * k), -r * 1.52, r * .33), (s * r * (.56 + .16 * k), -r * 1.70, r * .30)], [r * .13, r * .08, r * .015], m, 6 if L == 0 else 3) for k in (0, 1)]
            if L == 0: q.tube([(s * r * .24, -r * .66, r * .42), (s * r * .26, -r * .74, r * .62)], r * .035, m, 5); q.sphere((s * r * .26, -r * .74, r * .64), r * .055, BLK, 5, 7)
    b.merge(q, mv(x, y, z, rz=rz))


def shrimp(b, x, y, z, s, c, L, rz=0.):
    a = np.linspace(-.6, 2.7, 9 if L == 0 else 4); P = np.c_[s * .5 * np.cos(a), s * .5 * np.sin(a), 0 * a + s * .10]; r = s * np.interp(np.linspace(0, 1, len(a)), [0, .25, .7, 1], [.05, .15, .10, .025]); q = Builder(); q.tube(P, r, Mat(c, .35), 7 if L == 0 else 4)
    if L == 0: q.poly([P[-1] + (0, 0, 0), P[-1] + (-s * .20, -s * .02, .004), P[-1] + (-s * .12, -s * .20, .004)], Mat(c, .4)); [q.tube([P[0], P[0] + (s * .1 * k, -s * .45, s * .10), P[0] + (s * .45 * k, -s * .75, s * .02)], s * .008, Mat(c, .4), 3) for k in (.4, 1)]
    b.merge(q, mv(x, y, z, rz=rz))


def slate(b, x, y, z, L, lines):
    """Small chalk board leaning on the counter."""
    q = Builder(); q.box((0, 0, .11), (.30, .018, .22), Mat('1f2a26', .85), .003); [q.box((0, 0, h), (.32, .024, .016), WL, .003) for h in (.0, .22)]; [q.box((s * .155, 0, .11), (.016, .024, .22), WD, .003) for s in (1, -1)]
    if L == 0: [text(q, t, h, Mat(c, .9), mv(0, -.0102, hh) @ RX, f='pacifico-latin-400', res=1, w=min(.27, w)) for t, h, hh, c, w in lines]
    b.merge(q, mv(x, y, z, rx=-10))


def stall(L, kind):
    P, b = new(2.4, 1.9, 2.5); P.solid(0, 0, 0, 2.2, 1.0, .95); rg = P.rg; Z = .855; F = Face(b, (-1.05, -.53, 0), (1, 0, 0)); P.sign(F, .03, .16, 2.07, .72, .012, 'sabor'); P.light((0, -.25, 1.95), 'ffd9a0', 8)
    for y, h in ((-.6, 2.06), (.6, 2.36)): [b.box((x, y, h / 2 - .2), (.05, .05, h + .4), WD, .006 if L == 0 else 0) for x in (-1.08, 1.08)]   # posts go into the ground: slopes hide nothing
    b.box((0, -.505, .43), (2.14, .03, .74), Mat('e9e2d0', .7)); [b.box((s * 1.06, 0, .43), (.022, .96, .70), WD) for s in (1, -1)]; b.box((0, .50, .12), (2.2, .04, .07), WL); b.box((0, 0, .30), (2.08, .86, .025), WK) if L < 2 else None
    b.box((0, -.02, .83), (2.28, 1.14, .045), WL, .008 if L == 0 else 0, 2)
    if L < 2: [b.box((0, y, z), (2.24, .045, .05), WL) for y, z in ((-.6, 2.02), (.6, 2.30))]; [b.tube([(s * 1.08, -.58, 1.72), (s * 1.08, -.34, 2.10)], .013, WD, 5) for s in (1, -1)]
    stripes(b, -1.28, 1.28, 10, [(.95, 2.24), (.62, 2.44), (.30, 2.54), (-.10, 2.47), (-.55, 2.27), (-1.12, 2.03)] if L == 0 else [(.95, 2.24), (.30, 2.54), (-1.12, 2.03)], L, .15)
    if L == 0:       # lamps along the front beam, gas bottle and crates under the counter, cloth over the shoulder of a post
        x = np.linspace(-1.06, 1.06, 25); b.tube(np.c_[x, 0 * x - .63, 1.985 - .035 * np.abs(np.sin((x + 1.06) * TAU / 2 / .53))], .004, BLK, 4, caps=False)
        for i in range(5): xx = -1.06 + .265 + i * .53 if i < 4 else None; [b.revolve([(.010, 0), (.011, -.022), (.024, -.045), (.026, -.062), (.016, -.082), (0, -.088)], LT, 10, 'z', (xx, -.63, 1.945), flip=False), b.revolve([(.012, .012), (.012, -.018)], BLK, 8, 'z', (xx, -.63, 1.95), flip=False)] if xx is not None else None
        b.revolve([(0, 0), (.13, 0), (.155, .03), (.16, .10), (.16, .30), (.13, .38), (.05, .41), (.05, .44), (0, .44)], Mat('2f6da8', .45, .3), 18, 'z', (-.72, .18, .315), flip=False); basket(b, .55, .15, .315, .46, .36, .16, Mat('b08a4e', .8), 1); heap(b, rg, .55, .15, .44, .36, .28, '8a5a34', .045, 14, 1)
        slate(b, .90, -.44, Z, L, [('Aceito Pix', .040, .150, 'f4f1e6', .23), ('Fiado só', .036, .092, 'ffd257', .18), ('amanhã!', .036, .042, 'ffd257', .18)])
    kind(b, rg, Z, L); return P


# ---- what is cooking (counter top at z = Z, free from x -1.0 to 1.0 and y -.5 to .5; customers stand on -y)
def tacho(b, rg, Z, L):
    burner(b, -.62, .02, Z, .52, L); n = NB[L]; z = Z + .10; r = .31
    b.revolve([(0, 0), (.12, .004), (.22, .035), (.285, .085), (r, .135), (r + .014, .140), (r + .006, .150), (r - .010, .142)], ALUM, n, 'z', (-.62, .02, z), flip=False); b.revolve([(r - .01, .142), (.262, .082)], ALUM, n, 'z', (-.62, .02, z), flip=True); b.revolve([(0, .084), (.264, .082)], OIL, n, 'z', (-.62, .02, z), flip=False)
    for i in range(8 if L == 0 else 4 if L == 1 else 0): a = i * 2.4; q = .19 * math.sqrt((i + .5) / 8); dome(b, (-.62 + q * math.cos(a), .02 + q * math.sin(a), z + .080), (.044, .040, .030), vary(rg, 'b5651d', .16), 9 if L == 0 else 5, 4 if L == 0 else 2)
    if L == 0:
        for i in range(26): a = rg.uniform(0, TAU); q = .235 * math.sqrt(rg.uniform(.05, 1)); dome(b, (-.62 + q * math.cos(a), .02 + q * math.sin(a), z + .084), (.006, .006, .004), Mat('f0cf7a', .2), 6, 2)
        for s in (1, -1): b.tube(catmull([(-.62 + s * .30, -.06, z + .13), (-.62 + s * .37, -.045, z + .155), (-.62 + s * .37, .085, z + .155), (-.62 + s * .30, .10, z + .13)], 4), .010, ALUM, 6)
        b.tube([(-.42, -.40, Z + .34), (-.52, -.20, Z + .27), (-.585, -.06, Z + .215)], .008, STEEL, 6); b.revolve([(0, 0), (.062, .004), (.066, .012), (.058, .010), (0, .006)], STEEL, 16, 'z', (-.60, -.03, Z + .200), flip=False)
    b.box((.12, .05, Z + .020), (.62, .46, .022), PAN, .010 if L == 0 else 0, 2)
    if L == 0: [b.box((.12 + sx * .305, .05 + sy * .225, Z + .045), (.62 if sx == 0 else .012, .46 if sy == 0 else .012, .05), PAN, .004) for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1))]; b.grid(np.array([[(.12 + u * .27, .05 + v * .19, Z + .034 + .004 * math.sin(u * 9 + v * 7)) for u in np.linspace(-1, 1, 9)] for v in np.linspace(-1, 1, 6)]), Mat('efe9d8', .95), flip=False)
    heap(b, rg, .00, .06, Z + .055, .30, .34, 'a9581a', .047, 17, L, (1, .9, .78), col=.16)
    for i in range(5 if L < 2 else 0):         # half-moon pastries standing in a row
        q = Builder(); t = np.linspace(0, math.pi, 13 if L == 0 else 6); o = np.c_[.085 * np.cos(t), .070 * np.sin(t)]; o = np.r_[o, [[-.05, -.006], [.05, -.006]]] if L == 0 else o; q.extrude([(x, y) for x, y in o], -.010, .010, vary(rg, 'd79a3c', .1), True, True); dome(q, (0, .028, .008), (.055, .034, .016), vary(rg, 'd79a3c', .1), 10 if L == 0 else 5, 3, low=.5); b.merge(q, mv(.30, .19 - i * .066, Z + .040, rz=90) @ mv(rx=76) if 0 else mv(.30, .19 - i * .066, Z + .040, rx=74))
    for i, (c, h, bits) in enumerate((('d9a23a', .38, (('b87a22', 'e8c46a'), 26)), ('8fb04a', .42, (('c8372c', 'e9efe0', '5d8a34'), 34)), ('d4612e', .40, (('e98a55', 'b84a22'), 22)))): bowl(b, .60 + .17 * (i % 2), .20 - .20 * i, Z, .088, CLAY, L, c, h, rg, bits)
    if L == 0: bottle(b, .92, .22, Z, Mat('b3221a', .25), L, .20, .027, GRE, Mat('f2e9c8', .6)); b.box((.44, -.38, Z + .035), (.13, .13, .06), Mat('f4f1e8', .9), .006, 2)


def panela(b, rg, Z, L):
    burner(b, -.66, .06, Z, .50, L); pot(b, -.66, .06, Z + .10, .215, .25, ALUM, L, food=('c9541f', .86)); burner(b, -.08, .10, Z, .44, L); pot(b, -.08, .10, Z + .10, .185, .13, CLAYB, L, belly=.10, rim=.016, food=('d8742a', .80), ears=True); pot(b, .44, .18, Z, .165, .20, ALUM, L, lid=True)
    if L < 2:
        for x, y, z, r, cs, n in ((-.66, .06, Z + .318, .18, ('e8c46a', '8a3a1a', '5d8a34', 'f0e2c0'), 26), (-.08, .10, Z + .206, .155, ('f0e6d0', 'c83a28', '5d8a34', 'f3d9a8'), 24)):
            for i in range(n if L == 0 else 7): a = i * 2.4; q = r * math.sqrt((i + .5) / (n if L == 0 else 7)); dome(b, (x + q * math.cos(a), y + q * math.sin(a), z), (.019, .014, .011), vary(rg, cs[i % 4]), 6 if L == 0 else 4, 3 if L == 0 else 2, mv(rz=rg.uniform(0, 180))[:3, :3])
        ladle(b, (-.46, -.14, Z + .56), (-.58, .00, Z + .33), STEEL, L)
    for i in range(5 if L == 0 else 1): bowl(b, .80, .16, Z + i * .024, .078, GOURD, L if i == 4 or L else 1)
    for x, y, c, bt in ((.34, -.24, 'c9a02a', (('e98a55', '3f7a34'), 14)), (.58, -.26, 'efe6cf', (('5d8a34', 'c8372c'), 12)), (.10, -.30, 'c9541f', (('f0e2c0', '5d8a34'), 12))): bowl(b, x, y, Z, .080, GOURD if x < .5 else CLAY, L, c, .16, rg, bt)
    if L == 0: b.revolve([(0, 0), (.036, 0), (.040, .10), (.036, .10), (.032, .02), (0, .02)], CLAY, 14, 'z', (.84, -.20, Z), flip=False); [b.tube([(.84 + .01 * math.cos(a), -.20 + .01 * math.sin(a), Z + .02), (.84 + .03 * math.cos(a), -.20 + .03 * math.sin(a), Z + .17)], .004, LW, 5) for a in (0, 1.3, 2.6, 3.9, 5.2)]


def grelha(b, rg, Z, L):
    """Charcoal grill with skewers, a slab of ribs and a fish."""
    x0, w, d, h = -.40, 1.06, .50, .19; [b.box((x0 + sx * (w / 2 - .01), .04 + sy * (d / 2 - .01), Z + h / 2 + .03), (w if sx == 0 else .02, d if sy == 0 else .02, h), IRON, .006 if L == 0 else 0) for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1))]; b.box((x0, .04, Z + .035), (w, d, .02), IRON)
    if L < 2:
        [b.box((x0 + sx * (w / 2 - .06), .04 + sy * (d / 2 - .06), Z + .015), (.05, .05, .03), IRON) for sx in (1, -1) for sy in (1, -1)]
        for i in range(70 if L == 0 else 16): e = rg.uniform(0, 1); dome(b, (x0 + rg.uniform(-.48, .48), .04 + rg.uniform(-.20, .20), Z + .085 + rg.uniform(0, .02)), (.034, .028, .026), Mat('ff6a1c' if e > .62 else 'a5331a' if e > .45 else '2a2422', .8, 0, 'lamp' if e > .62 else 'prop'), 6 if L == 0 else 4, 3 if L == 0 else 2, mv(rz=rg.uniform(0, 180))[:3, :3])
        zg = Z + h + .036; [b.tube([(x0 + x, .04 - d / 2, zg), (x0 + x, .04 + d / 2, zg)], .0045, STEEL, 5 if L == 0 else 3, caps=False) for x in np.linspace(-.50, .50, 26 if L == 0 else 9)]; [b.tube([(x0 - w / 2, y, zg - .008), (x0 + w / 2, y, zg - .008)], .006, STEEL, 5 if L == 0 else 3) for y in (-.14, .22)]
        for i in range(5):              # skewers
            x = x0 - .44 + i * .105; z = zg + .026; b.tube([(x, -.40, z + .012), (x, .26, z)], .0035, STEEL, 5 if L == 0 else 3); b.tube([(x, -.40, z + .012), (x, -.49, z + .018)], .010, LW, 7) if L == 0 else None
            for k in range(7 if L == 0 else 3): yy = -.14 + k * (.058 if L == 0 else .15); t = k % 3; b.box((x + rg.uniform(-.004, .004), yy, z), (.046 if t != 1 else .042, .046 if t == 0 else .030 if L == 0 else .12, .040), vary(rg, ('7a3a1e', 'c9402c', 'd9c24a')[t], .14), .010 if L == 0 else 0, 2, rot=mv(ry=rg.uniform(-14, 14))[:3, :3])
        q = Builder(); q.box((0, 0, 0), (.20, .34, .050), Mat('7d3d20', .45), .020 if L == 0 else 0, 3); [q.tube([(-.095, -.13 + .065 * k, .026), (0, -.13 + .065 * k, .034), (.095, -.13 + .065 * k, .026)], .012, Mat('5e2a16', .5), 6) for k in range(5)] if L == 0 else None; b.merge(q, mv(x0 + .24, .05, zg + .034, rz=4)); fish(b, x0 + .43, .05, zg + .026, .40, '8a5a36', L, 88)
        if L == 0:
            b.box((.52, -.10, Z + .012), (.44, .32, .022), LW, .008, 2); b.box((.42, -.12, Z + .044), (.15, .11, .040), Mat('7d3d20', .42), .016, 3); [b.box((.55 + i * .032, -.12 + .003 * i, Z + .036), (.012, .10, .034), Mat('b4604a', .4), .005, 2, rot=mv(ry=26)[:3, :3]) for i in range(4)]; b.box((.52, .015, Z + .028), (.22, .024, .003), CH, .001); b.box((.68, .015, Z + .030), (.11, .024, .016), BLK, .005, 2)
        bowl(b, .52, .27, Z, .095, CLAY, L, 'e2b85a', .55, rg, (('c9942f', 'f0d79a'), 26)); bowl(b, .78, .22, Z, .075, CLAY, L, 'c8372c', .35, rg, (('5d8a34', 'efe6cf'), 26))


def suco(b, rg, Z, L):
    """Cane press, two dispensers, bottles, cups and a gourd of mate."""
    n = NB[L]
    for i, (x, c) in enumerate(((-.84, 'd99a2b'), (-.56, '7a3f17'))):
        b.box((x, .10, Z + .055), (.22, .22, .10), STEEL, .012 if L == 0 else 0, 2); b.revolve([(0, .10), (.098, .10), (.100, .12), (.100, .40), (.094, .42), (0, .42)], Mat(c, .06), n, 'z', (x, .10, Z), flip=False); b.revolve([(.104, .40), (.108, .43), (.10, .455), (.03, .475), (.03, .50), (0, .505)], ALUM, n, 'z', (x, .10, Z), flip=False)
        if L == 0: [b.revolve([(.1025, z), (.1025, z + .012)], ALUM, n, 'z', (x, .10, Z), flip=False) for z in (.11, .25, .385)]; b.tube([(x, -.01, Z + .065), (x, -.055, Z + .065), (x, -.062, Z + .040)], .010, CH, 7); b.box((x, -.045, Z + .085), (.034, .010, .010), RED, .003)
    b.box((-.10, .16, Z + .19), (.34, .28, .38), PAN, .016 if L == 0 else 0, 2)
    if L < 2:
        [b.revolve([(0, -.12), (r, -.12), (r, .12), (0, .12)], STEEL, 16 if L == 0 else 8, 'x', (-.10, -.005 - .035, Z + z), flip=False) for z, r in ((.27, .034), (.20, .034))]; b.box((-.10, -.045, Z + .325), (.30, .10, .012), PAN, .004); b.tube([(-.10, -.02, Z + .15), (-.10, -.10, Z + .12), (-.10, -.12, Z + .10)], .020, PAN, 8); cup(b, -.10, -.13, Z, Mat('eef4ee', .15), L, .10, .036, 'a9b94a')
        for i in range(9 if L == 0 else 4): x = .10 + .018 * (i % 5); z = Z + .02 + .032 * (i // 5); b.tube([(x + .06 + .05 * (i % 3), .40 - .015 * i, z), (x + .30 + .05 * (i % 3), .02 - .01 * i, z + .004)], .016, vary(rg, '8a9a3a', .16), 7 if L == 0 else 4)
        for i in range(6 if L == 0 else 3): bottle(b, .50 + .085 * (i % 3), .30 - .09 * (i // 3), Z, Mat('b8741a', .08), L, .27, .034, Mat('e8c23a', .4), Mat('f4efdc', .6))
        for i in range(3): [cup(b, .84 + .078 * (i % 2), .26 - .085 * i, Z + k * .018, Mat('f2f4f2', .2), L) for k in range(4 if L == 0 else 1)]
        heap(b, rg, .34, -.30, Z + .02, .26, .20, '6d9a2c', .032, 13, L, (1, 1, .96)); cup(b, .60, -.24, Z, Mat('eef4ee', .15), L, .12, .036, '7a3f17')
    if L == 0:     # gourd with its silver straw, and the kettle
        b.revolve([(0, 0), (.030, .002), (.050, .030), (.052, .062), (.038, .098), (.044, .118), (.039, .118), (.032, .100)], GOURD, 18, 'z', (.80, -.28, Z), flip=False); b.revolve([(.046, .108), (.047, .121), (.038, .121)], CH, 18, 'z', (.80, -.28, Z), flip=False); dome(b, (.80, -.28, Z + .098), (.034, .034, .020), Mat('6f8a34', .95), 12, 3, low=.5); b.tube([(.795, -.275, Z + .07), (.835, -.262, Z + .19), (.868, -.258, Z + .225)], .0042, CH, 6)


def doce(b, rg, Z, L):
    """Baskets of warm cheese bread, rolled cake, corn parcels and nuts, with coffee."""
    BS = Mat('b08a4e', .85); basket(b, -.70, .02, Z, .50, .40, .12, BS, L); heap(b, rg, -.70, .02, Z + .10, .40, .32, 'dfa345', .040, 34, L, (1, 1, .84), col=.10)
    b.revolve([(0, 0), (.055, 0), (.030, .02), (.028, .075), (.17, .085), (.18, .095), (.172, .098), (0, .092)], Mat('f1ece0', .3), NB[L], 'z', (-.16, .10, Z), flip=False)
    if L < 2:                             # rolled cake: spiral slices standing against each other and the rest of the roll
        def roll(q, r, w, x):
            q.revolve([(0, -w / 2), (r, -w / 2), (r, w / 2), (0, w / 2)], Mat('e2b45c', .7), 20 if L == 0 else 9, 'x', (x, 0, 0), flip=False)
            if L == 0:
                for s in (-1, 1): a = np.linspace(0, TAU * 4.2, 74); rr = .006 + (r - .009) * a / a[-1]; q.tube(np.c_[0 * a + x + s * w / 2, rr * np.cos(a), rr * np.sin(a)], .0016, Mat('8e2a1c', .5), 4, caps=False)
        q = Builder(); roll(q, .052, .15, -.04); [roll(q, .052, .015, .055 + .026 * i) for i in range(4)]; b.merge(q, mv(-.17, .10, Z + .150, rz=8)); basket(b, .30, .10, Z, .40, .34, .09, BS, L)
        for i in range(9 if L == 0 else 4):        # pamonha parcels tied with a strip of husk
            q = Builder(); q.box((0, 0, 0), (.115, .062, .036), vary(rg, 'c9c06a', .10), .016 if L == 0 else 0, 3); q.box((0, 0, 0), (.012, .066, .040), Mat('8f9a3c', .8), .003) if L == 0 else None; q.box((.066, 0, .004), (.034, .030, .010), Mat('a9ad55', .8), .003) if L == 0 else None; b.merge(q, mv(.30 + (-.075 if i % 2 else .075), .19 - .065 * (i % 6 // 2) - (.03 if i > 5 else 0), Z + .075 + .038 * (i // 6), rz=rg.uniform(-9, 9)))
        bowl(b, .64, .20, Z, .092, GOURD, L, '6a3d20', .5, rg, (('8a5a34', '4f2c16'), 40)); bowl(b, .66, -.06, Z, .080, CLAY, L, 'f3efe4', .45, rg, (('fbf8ef', 'e4dcc8'), 30))
        b.revolve([(0, 0), (.055, 0), (.060, .02), (.058, .17), (.040, .20), (.036, .235), (.046, .26), (0, .27)], Mat('b3261d', .3, .2), 18 if L == 0 else 8, 'z', (.88, .12, Z), flip=False)
        if L == 0: b.tube(catmull([(.93, .12, Z + .20), (.965, .12, Z + .17), (.96, .12, Z + .08), (.935, .12, Z + .05)], 5), .009, BLK, 6)
        for i in range(4 if L == 0 else 2): cup(b, .40 + .10 * i, -.33 + .02 * (i % 2), Z, Mat('f6f3ea', .3), L, .052, .030, '2a1608')
        q = Builder(); q.box((0, 0, .010), (.34, .20, .016), LW, .006, 2); [q.box((-.10 + .066 * (i % 4), -.045 + .085 * (i // 4), .040), (.052, .052, .042), vary(rg, ('f3e9d2', '8a4a22')[i // 4], .06), .012, 2) for i in range(8)]; b.merge(q, mv(-.18, -.30, Z))


def mar(b, rg, Z, L):
    """Bed of crushed ice with oysters, crabs, shrimp and fish."""
    q = Builder(); q.box((0, 0, .03), (1.86, .74, .06), PAN, .010 if L == 0 else 0, 2); [q.box((sx * .925, sy * .365, .075), (1.86 if sx == 0 else .014, .74 if sy == 0 else .014, .09), PAN, .005 if L == 0 else 0) for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    n, m = (34, 14) if L == 0 else (10, 5); q.grid(np.array([[(u, v, .078 + (.014 * math.sin(u * 23 + v * 9) * math.cos(v * 31 - u * 7) + rg.uniform(-.006, .010) if L == 0 else 0)) for u in np.linspace(-.915, .915, n)] for v in np.linspace(-.355, .355, m)]), Mat('e9f3f6', .22), flip=False)
    if L == 0: [q.box((rg.uniform(-.88, .88), rg.uniform(-.32, .32), .090), (.030, .026, .022), Mat('f4fbfd', .12), .004, 1, rot=mv(rz=rg.uniform(0, 90), rx=rg.uniform(-30, 30))[:3, :3]) for _ in range(70)]
    k = 1 if L == 0 else 3
    for i in range(0, 18, k):                       # oysters: rough shell, pearly inside, grey flesh
        x, y = -.78 + .105 * (i % 6), .22 - .15 * (i // 6); s = 1 if L == 0 else 1.6; R3 = mv(rz=rg.uniform(-25, 25), rx=8)[:3, :3]; dome(q, (x, y, .100), (.046 * s, .062 * s, -.020), Mat('6d675c', .9), 12 if L == 0 else 6, 3, R3, low=.5); dome(q, (x, y, .101), (.041 * s, .056 * s, -.012), Mat('e9e6df', .15), 12 if L == 0 else 6, 3, R3, low=.5)
        if L == 0: dome(q, (x, y - .004, .094), (.024, .032, .010), Mat('b9b2a2', .12), 9, 3, R3, low=.5)
    if L < 2:
        [crab(q, .02 + .24 * (i % 2), .20 - .25 * (i // 2), .10, .072, ('c2512a', 'b3431f', 'd0642f', 'b84a26')[i], L, rg.uniform(-30, 30)) for i in range(4)]; [shrimp(q, .46 + .085 * (i % 5), .27 - .095 * (i // 5), .10, .070, ('ea8a5a', 'f09c6a', 'e27a48')[i % 3], L, rg.uniform(-50, 50)) for i in range(0, 15, k)]; [fish(q, .62, -.12 - .10 * i, .118, .42, ('7f98a8', 'c96a52')[i], L, 176 + 6 * i) for i in range(2)]
        for x, y in ((-.86, -.30), (-.30, -.30), (-.10, -.31), (.36, -.04)): dome(q, (x, y, .10), (.028, .028, .022), Mat('f0d23a', .35), 10 if L == 0 else 6, 4 if L == 0 else 2, low=.5)
    b.merge(q, mv(0, .02, Z + .02, rx=9))
    if L == 0: slab_ = b.box((.98, .30, Z + .05), (.05, .05, .10), WD); b.tube([(.97, -.02, Z + .02), (.97, -.02, Z + .16)], .008, LW, 6); b.box((.97, -.02, Z + .175), (.09, .035, .035), LW, .008, 2)


# ---- decorations
def varal(L, W=13., um=False):
    """String across the street: paper flags of the June festivals, or little frevo umbrellas."""
    P, b = new(W, .5, .8, air=1); n = [33, 17, 5][L]; t = np.linspace(-1, 1, n); sg = lambda u: .62 * (u * u) - .62; x = t * W / 2; b.tube(np.c_[x, 0 * x, [sg(u) for u in t]], .007, WHITE, 4 if L == 0 else 3, caps=False)
    cs = ('d94f3d', 'f0c23c', '3d7fd9', '5fb36a', 'e98a3a', 'f4f0e4', 'c2559a')
    if not um:
        if L < 2:
            k = 42; ws = W / k * .40
            for i in range(k):
                u = -1 + 2 * (i + .5) / k; xx = u * W / 2; z = sg(u); s = .02 * math.sin(i * 1.9); m = Mat(cs[i % 7], .8, 0, 'cloth', .3); V = [(xx - ws, 0, z), (xx + ws, 0, z), (xx + ws, s, z - .34), (xx, s, z - .23), (xx - ws, s, z - .34)]; b.add(V, [(0, 1, 3), (0, 3, 4), (1, 2, 3)], m); b.add([(a, c + .004, d) for a, c, d in V], [(3, 1, 0), (4, 3, 0), (3, 2, 1)], m)
        else: b.grid(np.array([[(q, 0, sg(u) - h) for q, u in zip(x, t)] for h in (0, .28)]), Mat('d8a040', .8), flip=False); b.grid(np.array([[(q, .004, sg(u) - h) for q, u in zip(x, t)] for h in (0, .28)]), Mat('d8a040', .8), flip=True)
        return P
    k = 9; FR = ('d62f35', 'f3c22c', '2466b8', '2f9e57')
    for i in range(k):
        u = -1 + 2 * (i + .5) / k; xx = u * W / 2; z = sg(u) - .10; r = .36; m = 8; tl = (i % 3 - 1) * 9; q = Builder(); sub = 3 if L == 0 else 1
        for j in range(m):
            c = Mat(FR[j % 4], .6); a = np.linspace(j, j + 1, sub + 1) * TAU / m; rr = np.array([1 - .06 * math.sin(math.pi * w) for w in np.linspace(0, 1, sub + 1)]); h = [(0, .0), (.45, -.035), (.80, -.11), (1., -.19)] if L == 0 else [(0, 0), (1., -.19)]
            G_ = np.array([[(r * f * R_ * math.cos(w), r * f * R_ * math.sin(w), r * g * 1.4) for w, R_ in zip(a, rr if f > .9 else np.ones(sub + 1))] for f, g in h]); q.grid(G_, c, flip=False); q.grid(G_ - (0, 0, .004), c, flip=True)
        if L == 0: q.tube([(0, 0, .03), (0, 0, -.46)], .006, WHITE, 5); q.sphere((0, 0, -.47), .014, RED, 5, 7); q.sphere((0, 0, .035), .012, RED, 5, 7); [q.tube([(0, 0, -.20), (r * .55 * math.cos(w), r * .55 * math.sin(w), -.030)], .0025, STEEL, 3) for w in np.arange(8) * TAU / 8]
        elif L == 1: q.tube([(0, 0, 0), (0, 0, -.45)], .007, WHITE, 3)
        b.merge(q, mv(xx, 0, z, rx=tl, rz=i * 23))
    return P


def fitas(L):
    """Church railing covered with wish ribbons, 2.4 m."""
    P, b = new(2.4, .3, 1.15); P.solid(0, 0, 0, 2.4, .10, 1.05); rg = P.rg; IR = Mat('1e2a28', .5, .4); [b.tube([(-1.2, 0, z), (1.2, 0, z)], .016, IR, 6 if L == 0 else 4) for z in (.14, .98)]; [b.box((s * 1.18, 0, .56), (.05, .05, 1.12), IR, .006) for s in (1, -1)]
    if L < 2: [b.tube([(x, 0, .14), (x, 0, 1.04)], .009, IR, 6 if L == 0 else 3) for x in np.linspace(-1.06, 1.06, 15 if L == 0 else 7)]
    if L == 0: [b.revolve([(.011, 0), (.016, .012), (.005, .055), (0, .06)], IR, 8, 'z', (x, 0, 1.03), flip=False) for x in np.linspace(-1.06, 1.06, 15)]; [b.sphere((s * 1.18, 0, 1.14), .032, IR, 7, 10) for s in (1, -1)]
    cs = ('d62f35', 'f3c22c', '2466b8', '2f9e57', 'f4f1ea', 'e8792b', '8e44ad', 'ea6aa6', '34b3c8')
    for i in range(170 if L == 0 else 48 if L == 1 else 0):
        x = -1.15 + 2.3 * ((i * .618034) % 1); z = (.985, .985, .72, .50)[i % 4] - rg.uniform(0, .05); ln = rg.uniform(.20, .46); w = .009 if L == 0 else .018; s = -1 if i % 5 else 1; m = Mat(cs[int(rg.integers(0, 9))] if hasattr(rg, 'integers') else cs[i % 9], .7); k = 6 if L == 0 else 3; t = np.linspace(0, 1, k); sw = rg.uniform(-.10, .10); y = s * (.018 + .035 * t + .012 * np.sin(t * 7 + i)); X = x + sw * t ** 1.5; Zz = z - ln * t; b.grid(np.array([np.c_[X - w, y, Zz], np.c_[X + w, y, Zz + .004]]), m, flip=False); b.grid(np.array([np.c_[X - w, y + .0015, Zz], np.c_[X + w, y + .0015, Zz + .004]]), m, flip=True)
    if L == 2: b.grid(np.array([[(x, s * .03, z) for x in np.linspace(-1.1, 1.1, 8)] for z in (.95, .55) for s in (-1,)]), None, matfn=lambda i, j: Mat(cs[j], .7), flip=True)
    return P


def boi(L):
    """The festive ox of the June and Parintins festivals: velvet hide with embroidery, ribbon skirt, horns."""
    P, b = new(1.0, 2.1, 1.7); P.solid(0, .1, 0, .8, 1.6, 1.4); VEL = Mat('1c1a24', .92); Z0, CY, HX, HY = .70, .11, .40, .82
    def oval(k, ex=2.9):          # rounded rectangle walked at an even pace, front (-y) first
        a = np.linspace(0, TAU, 721); q = np.c_[HX * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** (2 / ex), -HY * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** (2 / ex)]; d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; t = np.linspace(0, d[-1], k + 1); return np.c_[np.interp(t, d, q[:, 0]), np.interp(t, d, q[:, 1])]
    top = lambda y: pchip([(-.80, .46), (-.50, .60), (-.26, .70), (.02, .60), (.36, .55), (.66, .55), (.95, .44)], y)   # height of the back over the skirt: hump at the shoulders, soft dip, rump
    O = oval(360)
    def hide(u, v):               # u around 0..1, v from the skirt 0 to the spine 1
        x, y = np.interp(u * 360, np.arange(361), O[:, 0]), np.interp(u * 360, np.arange(361), O[:, 1]); r = math.cos(v * math.pi / 2) ** .62; yy = CY + y * r; return np.array((x * r, yy, Z0 + float(top(np.array([yy]))[0] if np.ndim(top(np.array([yy]))) else top(yy)) * math.sin(v * math.pi / 2) ** .86))
    nu, nv = [(44, 13), (20, 6), (10, 3)][L]; b.grid(np.array([[hide(i / nu, j / nv) for i in range(nu)] for j in range(nv + 1)]), VEL, closed_v=True, flip=False)
    # ribbon skirt: every ribbon is a fold, the hem swings out
    m = [48, 20, 10][L]; W_ = oval(m); SK = ('c8202c', 'f3c22c', 'f4f1ea', '1f5fb0', '2f9e57'); R_ = []
    for q in ((0, .35, .7, 1) if L == 0 else (0, 1)): z = np.where(np.arange(m + 1) % 2, 1, -1) * .016 * q if L == 0 else 0 * W_[:, 0]; k = 1.02 + .20 * q ** 1.4; R_.append(np.c_[W_[:, 0] * (k + z / HX), CY + W_[:, 1] * (1.01 + .10 * q ** 1.4 + z / HY), 0 * W_[:, 0] + Z0 + .035 - .70 * q])
    R_ = np.array(R_); b.grid(R_, None, flip=False, matfn=lambda i, j: Mat(SK[j % 5], .75)); b.grid(R_, None, flip=True, matfn=lambda i, j: Mat(SK[j % 5], .75)); b.tube(np.c_[W_[:, 0] * 1.03, CY + W_[:, 1] * 1.015, 0 * W_[:, 0] + Z0 + .04], .020, Mat('f3c22c', .4, .5), 7 if L == 0 else 3, caps=False)
    # head: muzzle, eyes, ears, horns with tips
    n = 24 if L == 0 else 12 if L == 1 else 7; a = np.arange(n) * TAU / n; hs = pchip_rows([(-.36, .21, 1.12, .24), (-.56, .195, 1.19, .215), (-.74, .175, 1.23, .195), (-.90, .145, 1.19, .165), (-1.04, .112, 1.09, .120), (-1.14, .102, 1.035, .104), (-1.185, .082, 1.02, .082)], 14 if L == 0 else 6 if L == 1 else 4)
    H = [np.c_[r * np.cos(a), 0 * a + yy, z + h * np.sin(a)] for yy, r, z, h in hs]; b.grid(np.array(H), None, closed_v=True, flip=True, matfn=lambda i, j: Mat('e9ddc8', .6) if hs[i][0] < -.93 else VEL); b.poly(H[-1], Mat('d8a08c', .5), flip=True); crown = lambda x, y: (lambda r, z, h: z + h * math.sqrt(max(0, 1 - (x / r) ** 2)))(*[np.interp(-y, [-q[0] for q in hs], [q[k] for q in hs]) for k in (1, 2, 3)])
    for s in (1, -1):
        b.tube(catmull([(s * .10, -.72, 1.35), (s * .27, -.72, 1.42), (s * .42, -.76, 1.55), (s * .41, -.83, 1.70)], 6 if L == 0 else 2), list(np.linspace(.044, .009, 19 if L == 0 else 7)), Mat('efe6d0', .35), 10 if L == 0 else 4)
        if L < 2: q = Builder(); dome(q, (0, 0, 0), (.115, .026, .055), VEL, 12 if L == 0 else 6, 5, low=1.); b.merge(q, mv(s * .245, -.70, 1.27, ry=s * 18, rz=s * 10)); b.sphere((s * .128, -.90, 1.235), .031, Mat('f7f3e6', .25), 8, 12); b.sphere((s * .143, -.918, 1.238), .017, BLK, 6, 9); b.revolve([(0, 0), (.015, 0), (.009, .010), (0, .011)], BLK, 8, 'y', (s * .042, -1.180, 1.035), flip=True)
    if L == 0:                # embroidery: star on the forehead, flowers and a wavy braid along the flanks, wreath between the horns
        GL_ = [Mat(c, .3, .4) for c in ('f3c22c', 'e23b4e', '37b4d8', 'f4f1ea', '46b86a')]
        def sew(q, u, v, k=1.): p, e = hide(u, v), .004; du, dv = hide(u + e, v) - hide(u - e, v), hide(u, v + .01) - hide(u, v - .01); N = np.cross(du, dv); N /= np.linalg.norm(N); N = N if N @ (p - (0, p[1], .95)) > 0 else -N; T_ = du / np.linalg.norm(du); M4 = np.eye(4); M4[:3, :3] = np.c_[T_, np.cross(N, T_), N] * k; M4[:3, 3] = p + N * .005; b.merge(q, M4)
        def flower(i):
            f = Builder(); [f.poly([(.026 * math.cos(v) + .021 * math.cos(w), .026 * math.sin(v) + .021 * math.sin(w), .001) for w in np.arange(9) * TAU / 9], GL_[i % 5]) for v in np.arange(6) * TAU / 6]; dome(f, (0, 0, .002), (.013, .013, .008), GL_[(i + 1) % 5], 9, 3, low=.5); return f
        for i in range(11):
            for u in (.13 + i * .024, .87 - i * .024): sew(flower(i), u, .52, 1.1); sew(flower(i + 2), u + .012 * (1 if u < .5 else -1), .20, .95) if i < 10 else None
        for sg in (1, -1): b.tube([hide((.5 - sg * .5) + sg * (.115 + .275 * t), .36 + .045 * math.sin(t * 38)) * (1.012, 1, 1) for t in np.linspace(0, 1, 60)], .0068, Mat('f3c22c', .3, .7), 5)
        st = Builder(); st.poly([(.075 * (1 if i % 2 == 0 else .42) * math.sin(i * math.pi / 5), .075 * (1 if i % 2 == 0 else .42) * math.cos(i * math.pi / 5), 0) for i in range(10)][::-1], Mat('f3c22c', .3, .7)); b.merge(st, mv(0, -.905, crown(0, -.905) + .006, rx=38))
        for i, x in enumerate(np.linspace(-.125, .125, 6)): dome(b, (x, -.735, crown(x, -.735) + .006), (.036, .036, .030), Mat(('e23b4e', 'f4f1ea', '37b4d8', 'f3c22c', 'e23b4e', 'f4f1ea')[i], .6), 12, 5)
        b.tube(catmull([(0, .90, 1.02), (.03, 1.02, .98), (-.03, 1.05, .78), (.01, 1.04, .60)], 6), .013, VEL, 7); dome(b, (.01, 1.04, .58), (.036, .036, -.09), Mat('c8202c', .8), 10, 4, low=.6)
    return P


def jangada_v(L):
    """Fishing raft of the Northeast: six rounded logs, curved mast, triangular sail with the peak forward."""
    P, b = new(2.2, 6.2, 6.4); P.solid(0, 0, 0, 1.7, 5.6, .55); n = 12 if L == 0 else 6 if L == 1 else 4; m = 15 if L == 0 else 6 if L == 1 else 3; WT = grain('b08a58', 'y', .75)
    for i in range(6):
        x = -.70 + .28 * i; t = np.linspace(-1, 1, m); ln = 2.75 - .10 * abs(i - 2.5) ** 1.5; b.tube(np.c_[0 * t + x, t * ln, .20 + .16 * np.abs(t) ** 4 * (t < 0) + .05 * np.abs(t) ** 3], .145 * (1 - .22 * np.abs(t) ** 6), WT, n)
    if L < 2:
        [b.tube([(-.86, y, .36), (.86, y, .36)], .035, LW, 8 if L == 0 else 4) for y in (-1.7, .1, 1.9)]; b.box((0, .75, .62), (1.0, .30, .035), WL, .008 if L == 0 else 0); [b.box((s * .42, .75, .49), (.04, .22, .26), WD) for s in (1, -1)]; [b.tube([(s * .55, 1.9, .36), (s * .55, 1.9, .95)], .024, LW, 7 if L == 0 else 4) for s in (1, -1)]; b.tube([(-.62, 1.9, .93), (.62, 1.9, .93)], .022, LW, 7 if L == 0 else 4); b.box((0, -.80, .42), (.46, .34, .10), WL, .01)
    M_ = catmull([(0, -.80, .36), (0, -.86, 2.0), (0, -.72, 4.2), (0, -.22, 5.75), (0, .10, 6.25)], [6, 3, 1][L]); b.tube(M_, list(np.linspace(.055, .022, len(M_))), LW, 9 if L == 0 else 4); B0, B1 = np.array((0, -.80, 1.05)), np.array((0, 2.55, 1.18)); b.tube([B0, B1], [.030, .020], LW, 8 if L == 0 else 4)
    r, c = (16, 12) if L == 0 else (6, 5) if L == 1 else (3, 3); G_ = []
    for i in range(r + 1):
        v = i / r; q = np.array(M_)[int(round((len(M_) - 1) * (.16 + .82 * v)))] if 0 else np.array([np.interp(.16 + .82 * v, np.linspace(0, 1, len(M_)), np.array(M_)[:, k]) for k in range(3)]); e = B1 * (1 - v) + np.array(M_[-1]) * v + np.array((0, -.12 * math.sin(math.pi * v), 0)); G_.append([q * (1 - u) + e * u + np.array((.30 * math.sin(math.pi * u) * math.sin(math.pi * (v * .8 + .12)), 0, 0)) for u in np.linspace(0, 1, c + 1)])
    G_ = np.array(G_); b.grid(G_, CLO1, flip=True); b.grid(G_ - (.006, 0, 0), CLO1, flip=False)
    if L == 0:
        for u in (.0, 1.): b.tube(G_[:, int(u * c)], .010, WHITE, 5, caps=False)
        b.tube(G_[0], .010, WHITE, 5, caps=False); [b.tube([p + (-.03, 0, .02), p + (.05, -.05, 0), p + (.03, .03, -.02)], .007, CREAMP, 5) for p in np.array(M_)[4:-1:3]]; b.tube([B1, (0, 2.2, .80), (.30, 1.9, .93)], .008, CREAMP, 5); basket(b, -.45, -.10, .36, .46, .40, .26, Mat('a8854c', .85), 0); q = Builder(); q.extrude(rrect(.20, 1.3, .08, 5), -.016, .016, LW, True, True); b.merge(q, mv(.40, 1.65, .44, rz=6)); b.tube([(.40, 1.05, .45), (.52, -.55, .47)], .020, LW, 7); a = np.linspace(0, 4 * TAU, 60); b.tube(np.c_[.45 + (.17 + .012 * np.sin(a * .3)) * np.cos(a), -1.25 + (.17 + .01 * np.cos(a * .4)) * np.sin(a), .39 + a * .0016], .011, CREAMP, 5, caps=False)
    return P


def mastro(L):
    """Flagpole with the Brazilian flag: official proportions (14 x 20 modules), one star per state and the Federal District."""
    P, b = new(5.4, .6, 9.4); P.solid(0, 0, 0, .5, .5, 9.); b.revolve([(0, 0), (.30, 0), (.30, .14), (.22, .20), (.22, .34), (.16, .40), (0, .40)], Mat('b9b3a6', .85), [20, 12, 6][L], 'z', (0, 0, 0), flip=False); b.tube([(0, 0, .3), (0, 0, 9.0)], [.055, .034], Mat('dfe3e4', .35, .7), [12, 7, 4][L]); b.sphere((0, 0, 9.05), .075, Mat('d9a93a', .3, .8), *((8, 12) if L == 0 else (4, 6)))
    M_ = 2.7 / 20; W_, H_ = 20 * M_, 14 * M_; cx, cz = .09 + W_ / 2, 8.78 - H_ / 2; FL = lambda c: Mat(c, .8, 0, 'cloth', .9)
    def cl(x, z, o=0.): u = (x - .09) / W_; return (x, .11 * math.sin(u * 7.2) * u + .03 * math.sin(z * 2 + u * 3) * u + o, z - .13 * u * u)
    def sheet(G_, m, o):          # G_ = rows of (x, z) in modules from the centre; both faces
        A = np.array([[cl(cx + x * M_, cz + z * M_, -o) for x, z in r] for r in G_]); B = np.array([[cl(cx + x * M_, cz + z * M_, o) for x, z in r] for r in G_]); b.grid(A, m, flip=False); b.grid(B, m, flip=True)
    n, k = [(26, 14), (12, 5), (5, 2)][L]; sheet([[(x, z) for x in np.linspace(-10, 10, n)] for z in np.linspace(-7, 7, k)], FL('0b8f3c'), .001)
    a, c = 10 - 1.7, 7 - 1.7; sheet([[(a * t, c * (1 - abs(t)) * s_) for t in np.linspace(-1, 1, n | 1)] for s_ in np.linspace(-1, 1, max(3, k // 2 * 2 + 1))], FL('f7cf16'), .006); q = np.linspace(0, TAU, [37, 17, 9][L]); sheet([[(3.5 * r * math.cos(w), 3.5 * r * math.sin(w)) for w in q] for r in ((.02, .35, .7, 1) if L == 0 else (.02, 1))][::-1], FL('12337f'), .011)
    if L < 2:                     # white band: arcs of 8 and 8.5 modules around a point 2 modules to the left, at the bottom edge
        arc = lambda R_, w: (-2 + R_ * math.cos(w), -7 + R_ * math.sin(w)); lim = lambda R_: [w for w in np.linspace(0, math.pi, 1441) if math.hypot(*arc(R_, w)) <= 3.5]; rows = []
        for R_ in (8, 8.5): v = lim(R_); rows.append([arc(R_, w) for w in np.linspace(v[-1], v[0], 22 if L == 0 else 8)])
        sheet(rows, FL('ffffff'), .015)
    if L == 0:
        ST = ((-2.4, -.4), (-1.75, -1.15), (-1.2, -.3), (-.95, -1.75), (-.55, -.75), (-.25, -1.35), (-1.9, -1.95), (-2.6, -1.35), (-1.35, -2.45), (0, -2.05), (.0, -2.75), (.42, -2.35), (-.42, -2.4), (.12, -2.2), (0, -3.2), (1.0, -1.7), (1.45, -1.1), (1.9, -1.55), (2.35, -.95), (2.05, -.35), (1.35, -2.3), (1.75, -2.55), (2.35, -1.95), (2.7, -1.45), (.95, -.75), (1.15, -2.95), (1.35, 1.9))
        for x, z in ST: q = [(x + .15 * (1 if i % 2 == 0 else .45) * math.sin(i * math.pi / 5), z + .15 * (1 if i % 2 == 0 else .45) * math.cos(i * math.pi / 5)) for i in range(10)]; b.poly([cl(cx + u * M_, cz + w * M_, -.017) for u, w in q][::-1], FL('ffffff')); b.poly([cl(cx + u * M_, cz + w * M_, .017) for u, w in q], FL('ffffff'))
        b.tube([(.045, -.03, 1.3), (.045, -.03, 8.75)], .004, Mat('eeeae0', .8), 4); b.box((0, -.075, 1.3), (.03, .05, .16), STEEL, .006)
    return P


def fur(P, f, lo, hi, L, look, tris, ground=0.):
    """Organic body: signed distance field in game axes (x left, y up, z forward), thinned, with smooth normals and colours per vertex."""
    import sdf as S; import fast_simplification as FS; from mathutils.bvhtree import BVHTree
    V, F = S.mesh(f, lo, hi, .0075 if L < 2 else .014); V, F = FS.simplify(V.astype(np.float32), F.astype(np.int32), target_count=tris[L], agg=4); V = V.astype(float); N_ = S.grad(f, V, .004); C_, B_ = look(V, N_); X = np.c_[V[:, 0], -V[:, 2], V[:, 1]]; M_ = np.c_[N_[:, 0], -N_[:, 2], N_[:, 1]]
    if L < 2: ao = ambient(X, M_, BVHTree.FromPolygons([tuple(q) for q in X], [tuple(int(k) for k in q) for q in F]), 26, .5, ground)
    else: ao = np.clip(.55 + .45 * X[:, 2] / .2, .4, 1)
    P.cards = Baked(X, M_, np.c_[np.clip(C_, 0, 1), ao], np.c_[B_, np.zeros(len(B_)), np.full(len(B_), KIND['generic'] / 255), np.zeros(len(B_))], F.ravel().astype(np.uint32)); return P


def tint(base, *layers):
    """base = (n, 3) or hex; every layer = (weight per vertex, hex)."""
    c = np.array(hexc(base)) if isinstance(base, str) else base; n = len(layers[0][0]); c = np.broadcast_to(c, (n, 3)).copy()
    for w, h in layers: w = np.clip(w, 0, 1)[:, None]; c = c * (1 - w) + np.array(hexc(h)) * w
    return c


def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def caramelo(L):
    """The caramel stray every Brazilian street has, asleep with its chin on its paws."""
    import sdf as S; P, b = new(.55, 1.0, .40); P.solid(0, 0, 0, .36, .75, .28)
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; q = S.rot(p, (0, .15, -.18), 'y', 10); aq = np.c_[np.abs(q[:, 0]), q[:, 1:]]
        body = S.union([S.ell(p, (0, .165, .10), (.105, .135, .155)), S.ell(q, (0, .150, -.08), (.098, .118, .17)), S.ell(q, (0, .150, -.23), (.108, .118, .115)), S.cone(p, (0, .21, .17), (0, .215, .285), .078, .062)], .075)
        fore = S.chain(ax, [(.080, .15, .14), (.098, .055, .10), (.078, .026, .20), (.060, .024, .335)], [.050, .034, .0225, .0205], .02); paw = S.ell(ax, (.058, .024, .368), (.027, .022, .036)); hind = S.union([S.ell(aq, (.098, .125, -.215), (.050, .095, .090)), S.chain(aq, [(.125, .075, -.135), (.135, .030, -.215), (.130, .022, -.120)], [.040, .022, .0195], .02), S.ell(aq, (.128, .021, -.085), (.024, .020, .036))], .022)
        skull = S.union([S.ell(p, (0, .205, .345), (.066, .058, .072)), S.ell(ax, (.030, .178, .365), (.034, .032, .040))], .03); muz = S.union([S.box(p, (0, .150, .452), (.029, .024, .060), .023), S.cone(p, (0, .178, .39), (0, .163, .50), .030, .021)], .025); nose = S.ell(p, (0, .168, .517), (.0165, .0125, .0125))
        e = S.rot(ax, (.058, .248, .335), 'z', 24); ear = S.smax(S.smin(S.ell(e, (.064, .226, .334), (.015, .032, .031)), S.ell(e, (.070, .186, .345), (.012, .040, .021)), .018), -(S.ell(e, (.081, .198, .350), (.008, .034, .016))), .008); tq = catmull(np.array([(.0, .105, -.300), (.045, .058, -.365), (.125, .029, -.385), (.205, .025, -.330), (.240, .023, -.235), (.225, .020, -.150)]), 4); tail = S.chain(p, [tuple(q) for q in tq], list(np.interp(np.linspace(0, 1, len(tq)), [0, .25, .6, .85, 1], [.030, .025, .024, .020, .009])), .006)
        d = S.union([S.smin(body, S.union([fore, hind], .02), .022), S.smin(skull, muz, .030), tail], .026); d = S.union([d, ear, paw], .010); return S.smin(d, nose, .004) + S.noise(p, 60, 3) * .0012
    def look(p, n):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; k = S.noise(p * (1, 1, .5), 46, 8); eye = np.exp(-(((x - .036) / .011) ** 2 + ((y - .196 - .10 * (x - .036)) / .0030) ** 2)) * step(.385, .40, z); mouth = np.exp(-((y - .143) / .0028) ** 2) * step(.43, .45, z) * step(.012, .024, x)
        c = tint('c58a49', (.5 + .5 * k, 'd39c5b'), (step(.02, .10, y - .20) * step(-.35, .1, .25 - np.abs(z)) * .35, 'a9713a'), (step(.055, .02, y) * .85, 'ead3a8'), (step(-.25, -.75, n[:, 1]) * .8, 'ead3a8'), (step(.40, .455, z) * step(.187, .165, y) * .9, 'efdcb8'), (step(.060, .078, x) * step(.13, .16, y) * step(.29, .31, z) * step(.40, .385, z) * .55, '7d5128'), (eye, '20140e'), (mouth, '6b452a'), (step(.507, .511, z) * step(.154, .158, y), '17110f'))
        return c, np.where(z > .509, .28, .88)
    return fur(P, f, (-.30, -.01, -.45), (.32, .33, .56), L, look, (7600, 1500, 320))


def capivara(L):
    """Capybara resting by the water."""
    import sdf as S; P, b = new(.62, 1.35, .66); P.solid(0, 0, 0, .46, 1.1, .5)
    def f(p):
        ax = np.c_[np.abs(p[:, 0]), p[:, 1:]]; body = S.union([S.ell(p, (0, .27, -.10), (.215, .235, .36)), S.ell(p, (0, .26, -.34), (.205, .225, .20)), S.ell(p, (0, .31, .16), (.180, .215, .21)), S.cone(p, (0, .36, .24), (0, .43, .42), .160, .125)], .12)
        head = S.union([S.box(p, (0, .455, .52), (.084, .086, .135), .070), S.box(p, (0, .432, .635), (.066, .070, .062), .050)], .05); ear = S.smax(S.ell(ax, (.083, .555, .425), (.017, .034, .027)), -S.ell(ax, (.094, .556, .436), (.012, .023, .017)), .008); legs = S.union([S.chain(ax, [(.120, .20, .20), (.130, .07, .24), (.125, .035, .36), (.120, .028, .43)], [.075, .048, .034, .032], .04), S.chain(ax, [(.150, .22, -.30), (.205, .10, -.16), (.200, .045, -.24), (.195, .030, -.03)], [.110, .080, .040, .034], .04)], .03)
        toes = S.union([S.ell(ax, (.120 + o, .020, .455 - abs(o) * .35), (.011, .018, .030)) for o in (-.026, 0, .026)], .006); nos = S.ell(ax, (.024, .478, .694), (.010, .007, .010)); d = S.union([S.smin(body, legs, .05), head], .045); return S.smax(S.union([d, ear, toes], .012), -nos, .006) + S.noise(p, 40, 5) * .003 + S.noise(p * (1, 1, .22), 170, 2) * .0014
    def look(p, n):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; k = S.noise(p * (1, 1, .28), 70, 8); j = S.noise(p, 9, 2); eye = np.exp(-(((z - .505) / .017) ** 2 + ((y - .505) / .012) ** 2) ** 2) * step(.070, .078, x); mouth = np.exp(-((y - .405 - .05 * x) / .0034) ** 2) * step(.62, .66, z)
        c = tint('83592f', (.5 + .5 * k, '9a703f'), (.5 + .5 * j, '7a5029'), (step(-.2, -.8, n[:, 1]) * .5, '9c7a4e'), (step(.055, .02, y) * .8, '3d2c20'), (step(.585, .665, z) * .75, '4e382a'), (step(.525, .56, y) * step(.45, .44, z) * step(.06, .075, x) * .6, '54392a'), (eye, '0f0a08'), (mouth, '231812'))
        return c, np.where(eye > .5, .12, .92)
    return fur(P, f, (-.33, -.01, -.60), (.33, .64, .76), L, look, (7600, 1500, 320))


FEIRA = {**{'sab_' + f.__name__: (lambda f: lambda L: stall(L, f))(f) for f in (tacho, panela, grelha, suco, doce, mar)}, 'varal_b': lambda L: varal(L), 'varal_s': lambda L: varal(L, um=True), 'fitas': fitas, 'boi': boi, 'jangada_v': jangada_v, 'mastro': mastro, 'caramelo': caramelo, 'capivara': capivara}
if __name__ == '__main__': run(FEIRA)
