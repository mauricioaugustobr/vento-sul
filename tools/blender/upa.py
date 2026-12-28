"""The UPA, the emergency clinic every city has and that never closes, open to visitors: a white front with a blue porch, a hall full of plastic chairs that look at the board with the numbers, a counter behind glass,
the room of the nurse who hands out the coloured wristbands, a corridor with lines on the floor, two surgeries of which one is open, a ward with its stretchers and the X-ray machine that has been out of order since nobody knows when."""
from comum import *
import arch
from arch import Face
from mercado import relevo, LUZ, TAU

BR = Mat('f1f2ee', .72); BR2 = Mat('e3e5e0', .8); AZ = Mat('2b93bf', .4); AZ2 = Mat('1f6fa8', .45); AZUL = [Mat(c, .28) for c in ('2b93bf', '3aa0ca', '2486b2')]; VD = Mat('2c9a63', .5); AM = Mat('f3b92d', .5); LR = Mat('e46f2c', .5); VM = Mat('c8322b', .45); FAIXA = Mat('bcd9ce', .55); FRISO = Mat('2c9a63', .5); TETO = Mat('f4f5f2', .85)
INOX = Mat('b9bfc4', .3, .9); PLAS = Mat('f0f1ef', .45); PLAZ = Mat('2a5fa6', .42); CINZA = Mat('8c9297', .6); PRETO = Mat('1d2023', .5); MADEIRA = Mat('b98d5c', .55); MELA = Mat('e9e4d8', .4); LENCOL = Mat('f6f7f8', .85); COLCHAO = Mat('3f6f8f', .6); CORT = Mat('9ccabd', .9); PAPEL = Mat('f7f3e4', .9); VIDRO = Mat('cfe2ee', .12); TELA = Mat('16324a', .2, 0, 'lamp', .35)
W, D, H, Z0, HI, Y0 = 38., 18.4, 4.7, .16, 3.0, -7.0; ENT = (-2.4, .8); YC = 5.5; YH = 3.1; XT = -12.1; XR = 10.6; YF = Y0 + D


def _rz(a): c, s = math.cos(a), math.sin(a); return np.array(((c, -s, 0), (s, c, 0), (0, 0, 1)))


def parede(b, P, p, q, L, z0=0., z1=HI, faixa=True, e=.12):
    """A wall inside, from p to q along x or y, washable up to the height of a chair."""
    (x0, y0), (x1, y1) = p, q; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; ao_x = abs(x1 - x0) > abs(y1 - y0); l = max(abs(x1 - x0), abs(y1 - y0)); s = lambda t, h: (l, t, h) if ao_x else (t, l, h)
    f = faixa and z0 < .1; w0 = 1.17 if f else z0; b.box((cx, cy, Z0 + (w0 + z1) / 2), s(e, z1 - w0), BR, skip=('top', 'bottom') if z0 < .1 else ('top',)); z0 < .1 and P.solid(cx, cy, 0, *s(e + .04, z1 + Z0)[:2], z1 + Z0)
    if f: b.box((cx, cy, Z0 + .57), s(e + .016, 1.14), FAIXA, 0, 1, skip=('bottom', 'top')); b.box((cx, cy, Z0 + 1.17), s(e + .034, .06), FRISO, 0, 1)      # one above the other, never one over the other: what is covered counts as shade


def vaos(b, P, a, c, y, G, L):
    """A wall along x with doorways: (x0, x1, colour of the frame, what fills it: None open, a colour a closed door)."""
    x = a
    for g0, g1, m, f in G:
        parede(b, P, (x, y), (g0, y), L); parede(b, P, (g0, y), (g1, y), L, 2.12, HI); x = g1
        if L < 2: [b.box((q, y, Z0 + 1.0775), (.07, .20, 2.155), m) for q in (g0, g1)]; b.box(((g0 + g1) / 2, y, Z0 + 2.12), (g1 - g0 - .072, .20, .07), m)
        if f: b.box(((g0 + g1) / 2, y, Z0 + 1.05), (g1 - g0 - .06, .05, 2.08), f, .006 if L == 0 else 0, 1); P.solid((g0 + g1) / 2, y, 0, g1 - g0, .16, 2.4); L == 0 and [b.tube([(g1 - .14, y + s * .03, Z0 + 1.02), (g1 - .14, y + s * .08, Z0 + 1.02), (g1 - .26, y + s * .08, Z0 + 1.02)], .011, INOX, 6) for s in (-1, 1)]
    parede(b, P, (x, y), (c, y), L)


def longarina(b, P, x, y, a, L, n=4, m=PLAZ):
    """A row of plastic seats on one steel bar; whoever sits there looks along `a` (0 = towards the street)."""
    R = _rz(a); q = lambda u, d, z: tuple(np.array((x, y, Z0 + z)) + R @ np.array((u, d, 0))); w = .55 * n
    if L == 2: return
    b.box(q(0, 0, .36), (w - .2, .07, .05), PRETO, 0, 1, R); [b.box(q(s * (w / 2 - .32), 0, .18), (.05, .07, .36), PRETO, 0, 1, R) for s in (-1, 1)]; [b.box(q(s * (w / 2 - .32), 0, .015), (.06, .56, .03), PRETO, 0, 1, R) for s in (-1, 1)]
    # towards the front (the way one looks): minus d, as the street lies at minus y
    prof = [(-.235, .405), (-.21, .43), (-.05, .415), (.10, .418), (.185, .455), (.225, .54), (.275, .80), (.283, .85)] if L == 0 else [(-.23, .42), (.13, .42), (.28, .85)]
    for k in range(n):
        u = (k - (n - 1) / 2) * .55; T = [-.235, -.21, 0, .21, .235] if L == 0 else [-.235, .235]; f = lambda t, i: 0 if L else (.018 if abs(t) > .22 else 0.); G = np.array([[q(u + t * (1 - .10 * (i == len(prof) - 1)), d, z + f(t, i)) for t in T] for i, (d, z) in enumerate(prof)]); b.grid(G, m, False); b.grid(G, m, True)
    P.solid(x, y, 0, w - .06, .50, .45 + Z0, a); P.solid(*(np.array((x, y)) + (R @ np.array((0, .25, 0)))[:2]), 0, w - .06, .08, .86 + Z0, a)


def maca(b, P, x, y, a, L, coberta=True, sol=True):
    """A stretcher on wheels, the head end towards `a` + the wall."""
    R = _rz(a); q = lambda u, d, z: tuple(np.array((x, y, Z0 + z)) + R @ np.array((u, d, 0))); b.box(q(0, 0, .66), (.62, 1.92, .10), COLCHAO, .03 if L == 0 else 0, 2, R); b.box(q(0, .02, .725), (.58, 1.80, .03), LENCOL, .01 if L == 0 else 0, 1, R); b.box(q(0, .74, .78), (.44, .30, .09), LENCOL, .035 if L == 0 else 0, 2, R); b.box(q(0, 0, .57), (.58, 1.86, .06), INOX, 0, 1, R)
    if L == 0: [b.tube([q(u, d, .57), q(u, -d * .7, .16)], .018, INOX, 6) for u in (-.25, .25) for d in (-.75, .75)]; [b.tube([q(u, -.45, .60), q(u, -.45, .95), q(u, .45, .95), q(u, .45, .60)], .012, INOX, 6, caps=False) for u in (-.33, .33)]; [b.revolve([(0, -.02), (.06, -.02), (.06, .02), (0, .02)], PRETO, 10, 'x', q(u, d, .06)) for u in (-.25, .25) for d in (-.55, .55)]
    sol and P.solid(x, y, 0, .66, 1.95, .8 + Z0, a)


def soro(b, x, y, L):
    if L: return
    z = Z0; [b.tube([(x, y, z + .05), (x + .26 * math.cos(k * TAU / 5), y + .26 * math.sin(k * TAU / 5), z + .04)], .014, INOX, 5) for k in range(5)]; b.tube([(x, y, z + .04), (x, y, z + 1.95)], .012, INOX, 7); b.tube([(x - .13, y, z + 1.90), (x + .13, y, z + 1.90)], .008, INOX, 5); b.box((x + .12, y, z + 1.72), (.10, .035, .24), Mat('dfe9ee', .15), .012, 2); b.tube([(x + .12, y, z + 1.60), (x + .10, y + .04, z + 1.2), (x + .02, y + .18, z + .95)], .004, Mat('e8eef0', .3), 4, caps=False)


def mesa(b, P, x, y, a, L, w=1.3, d=.65, pc=True):
    R = _rz(a); q = lambda u, v, z: tuple(np.array((x, y, Z0 + z)) + R @ np.array((u, v, 0))); b.box(q(0, 0, .735), (w, d, .035), MELA, .006 if L == 0 else 0, 1, R); [b.box(q(s * (w / 2 - .03), 0, .36), (.03, d - .06, .72), MELA, 0, 1, R) for s in (-1, 1)]; b.box(q(0, d / 2 - .06, .45), (w - .06, .02, .5), MELA, 0, 1, R); P.solid(x, y, 0, w, d, .76 + Z0, a)
    if pc and L < 2: b.box(q(.28, .10, .96), (.46, .03, .28), PRETO, .006 if L == 0 else 0, 1, R); b.box(q(.28, .083, .965), (.43, .004, .25), TELA, 0, 1, R); b.box(q(.28, .14, .79), (.06, .06, .10), PRETO, 0, 1, R); L == 0 and (b.box(q(.26, -.12, .762), (.40, .13, .02), PRETO, .004, 1, R), b.box(q(-.30, -.05, .765), (.21, .30, .02), PAPEL, 0, 1, R), b.box(q(-.30, -.05, .778), (.20, .29, .006), Mat('dfe6ea', .8), 0, 1, R), b.tube([q(-.08, -.10, .765), q(-.02, .03, .765)], .005, AZ, 5))


def cadeira(b, x, y, a, L, m=PRETO, rodas=True):
    if L: return
    R = _rz(a); q = lambda u, v, z: tuple(np.array((x, y, Z0 + z)) + R @ np.array((u, v, 0))); b.box(q(0, 0, .46), (.46, .46, .07), m, .025, 2, R); b.box(q(0, .22, .78), (.42, .06, .44), m, .025, 2, R); b.box(q(0, .23, .54), (.06, .03, .24), PRETO, 0, 1, R)
    if rodas: b.tube([q(0, 0, .42), q(0, 0, .12)], .025, INOX, 7); [b.tube([q(0, 0, .11), q(.27 * math.cos(k * TAU / 5), .27 * math.sin(k * TAU / 5), .06)], .018, PRETO, 5) for k in range(5)]
    else: [b.tube([q(u, v, .44), q(u * 1.05, v * 1.05, 0)], .014, INOX, 6) for u in (-.19, .19) for v in (-.19, .19)]


def armario(b, P, x, y, a, L, w=.9, h=1.9, d=.42, m=BR2):
    R = _rz(a); q = lambda u, v, z: tuple(np.array((x, y, Z0 + z)) + R @ np.array((u, v, 0))); b.box(q(0, 0, h / 2), (w, d, h), m, .008 if L == 0 else 0, 1, R); P.solid(x, y, 0, w, d, h + Z0, a); L == 0 and ([b.box(q(s * w / 4, -d / 2 - .006, h / 2), (w / 2 - .02, .012, h - .06), PLAS, 0, 1, R) for s in (-1, 1)], [b.box(q(s * .05, -d / 2 - .02, h * .52), (.015, .02, .14), INOX, 0, 1, R) for s in (-1, 1)])


def pia(b, P, x, y, a, L):
    R = _rz(a); q = lambda u, v, z: tuple(np.array((x, y, Z0 + z)) + R @ np.array((u, v, 0))); b.box(q(0, 0, .84), (.52, .40, .14), PLAS, .03 if L == 0 else 0, 2, R); b.box(q(0, .1, .40), (.16, .16, .76), PLAS, 0, 1, R); P.solid(x, y, 0, .52, .4, .9 + Z0, a); L == 0 and (b.tube([q(0, .16, .90), q(0, .16, 1.10), q(0, .0, 1.12), q(0, -.02, 1.06)], .012, INOX, 6), b.box(q(.42, .17, 1.32), (.26, .10, .20), PLAS, .01, 1, R), b.box(q(-.40, .17, 1.28), (.11, .09, .20), PLAS, .01, 1, R))


def cartaz(b, P, F, x, z, w, h, k): F.box(x - .02, z - .02, x + w + .02, z + h + .02, 0, .012, PLAS); P.sign(F, x, z, x + w, z + h, .016, k)


def raio_x(b, P, L):
    """The machine: its head hangs from the arm, one flap stands open, somebody has begun to store boxes on the table."""
    z = Z0; x, y = -4.4, 9.0; b.box((x, y, z + .36), (.62, .5, .72), PLAS, .02 if L == 0 else 0, 1); b.box((x, y, z + .76), (2.1, .78, .08), Mat('2b3238', .4), .02 if L == 0 else 0, 1); P.solid(x, y, 0, 2.1, .78, 1.0)
    b.box((x, 10.55, z + .03), (5.6, .22, .06), INOX); b.box((x + 1.2, 10.55, z + 1.25), (.24, .24, 2.4), PLAS, .02 if L == 0 else 0, 1); b.box((x + 1.2, 10.05, z + 1.72), (.18, .95, .18), PLAS, .02 if L == 0 else 0, 1); P.solid(x + 1.2, 10.4, 0, .4, .7, 2.6)
    A = _rz(0); c, s = math.cos(.62), math.sin(.62); Rx = np.array(((c, 0, s), (0, 1, 0), (-s, 0, c))); H0 = np.array((x + 1.2, 9.46, z + 1.62)); h = lambda *v: tuple(H0 + Rx @ np.array(v)); b.box(h(0, 0, -.06), (.62, .28, .26), PLAS, .05 if L == 0 else 0, 2, Rx); b.box(h(0, 0, -.30), (.26, .26, .22), Mat('d5d9dc', .4), .02 if L == 0 else 0, 1, Rx)
    if L == 0:
        b.tube([h(-.20, -.17, -.42), h(-.20, -.30, -.42), h(.20, -.30, -.42), h(.20, -.17, -.42)], .012, INOX, 6); b.box(h(0, 0, -.415), (.16, .16, .01), PRETO, 0, 1, Rx)
        for k, m in enumerate((VM, AZ2, AM, PRETO, VD)): b.tube([h(.30, .04 * k - .08, .02), tuple(H0 + (.42 + .05 * k, .04 * k, -.35 - .06 * k)), tuple(H0 + (.36 + .07 * k, .05 * k - .1, -.74 - .05 * k))], .007, m, 5)
        b.box(h(.335, 0, -.05), (.01, .24, .22), CINZA, 0, 1, Rx); b.box((x + 1.52, 9.30, z + .42), (.26, .02, .30), PLAS, 0, 1, _rz(.5))
        # boxes, folders and a fan on the table
        for i, (u, v, w_, d_, h_, m) in enumerate(((-.70, .05, .46, .40, .32, MADEIRA), (-.70, .02, .40, .34, .24, Mat('c89f6c', .8)), (-.18, -.06, .38, .32, .28, MADEIRA), (.24, .10, .30, .24, .36, Mat('d9d4c4', .85)))): zz = z + .80 + (.32 if i == 1 else 0) + h_ / 2; b.box((x + u, y + v, zz), (w_, d_, h_), m, .004, 1, _rz(.1 * (i - 1.5))); b.box((x + u, y + v, zz + h_ / 2 + .001), (w_ * .16, d_ * 1.005, .004), Mat('d8c08a', .5), 0, 1, _rz(.1 * (i - 1.5)))
        # the leak: a stain on the ceiling, a bucket, a yellow board
        b.revolve([(0, .001), (.55, .001)], Mat('c9bfa2', .9), 18, 'z', (-6.9, 7.3, z + HI - .012), flip=True); b.revolve([(.13, 0), (.16, .26), (.165, .265), (.15, .26), (.12, .02), (0, .02)], AZ2, 14, 'z', (-6.9, 7.3, z)); b.revolve([(0, .19), (.147, .19)], Mat('6f9fb0', .06), 14, 'z', (-6.9, 7.3, z)); [b.box((-6.35, 7.0 + s * .13, z + .30), (.30, .02, .62), AM, 0, 1, _rx(s * .22)) for s in (-1, 1)]
        # lead aprons on their hooks, a toolbox that waits for its owner
        for k, m in enumerate((Mat('3b5f7d', .7), Mat('7d3f4b', .7))): b.box((-1.35 - k * .62, YF - .42, z + 1.18), (.46, .07, .92), m, .03, 2); b.tube([(-1.35 - k * .62, YF - .42, z + 1.62), (-1.35 - k * .62, YF - .34, z + 1.78)], .012, INOX, 5)
        b.box((-2.55, 8.2, z + .12), (.44, .22, .20), VM, .015, 1); b.tube([(-2.68, 8.2, z + .22), (-2.68, 8.2, z + .30), (-2.42, 8.2, z + .30), (-2.42, 8.2, z + .22)], .011, PRETO, 5)
    b.box((-8.2, 8.9, z + 1.2), (.14, .20, 2.2), PLAS); b.box((-8.02, 8.9, z + 1.30), (.12, .50, .56), Mat('d5d9dc', .4), .02 if L == 0 else 0, 1); P.solid(-8.1, 8.9, 0, .4, .5, 2.4)


def _rx(a): c, s = math.cos(a), math.sin(a); return np.array(((1, 0, 0), (0, c, -s), (0, s, c)))


def interior(b, P, L):
    z = Z0; x0, x1, y0, y1 = -W / 2 + .3, W / 2 - .3, Y0 + .3, YF - .3
    # floor: polished stone chips in big squares, and lines that lead to every door
    T = (Mat('d9d8d0', .32), Mat('cfcec6', .34)); nx, ny = (26, 12) if L == 0 else (1, 1)
    for i in range(nx):
        for j in range(ny): a, c, e, f = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx, y0 + (y1 - y0) * j / ny, y0 + (y1 - y0) * (j + 1) / ny; b.add([(a, e, z), (c, e, z), (c, f, z), (a, f, z)], [(0, 1, 2, 3)], T[(i + j) % 2])
    cx_, cy_ = (15, 7) if L == 0 else (1, 1)
    for i in range(cx_):
        for j in range(cy_): a, c, e, f = x0 + (x1 - x0) * i / cx_, x0 + (x1 - x0) * (i + 1) / cx_, y0 + (y1 - y0) * j / cy_, y0 + (y1 - y0) * (j + 1) / cy_; b.add([(a, e, z + HI), (c, e, z + HI), (c, f, z + HI), (a, f, z + HI)], [(3, 2, 1, 0)], TETO)
    if L == 0:
        def linha(p, m, k):
            for i, ((a, c), (e, f)) in enumerate(zip(p, p[1:])):
                l = math.hypot(e - a, f - c); u, v = (e - a) / l, (f - c) / l; o0 = .05 if i else 0.; a, c, e, f = a + u * o0, c + v * o0, e + u * .05, f + v * .05; b.box(((a + e) / 2, (c + f) / 2, z + .003 + .0006 * k), (max(abs(e - a), .10), max(abs(f - c), .10), .004), m, 0, 1, skip=('bottom',))
        linha([(-1.15, -6.6), (-1.15, -1.25), (-11.9, -1.25)], VD, 0); linha([(-.80, -6.6), (-.80, 4.55), (8.75, 4.55), (8.75, 5.4)], AZ2, 1); linha([(-.45, -6.6), (-.45, 4.25), (-4.5, 4.25), (-4.5, 5.2)], AM, 2)
        for x in np.arange(x0 + 1.25, x1, 1.25): b.box((x, (y0 + y1) / 2, z + HI - .004), (.02, y1 - y0, .012), BR2, 0, 1, skip=('top',))
        for y in np.arange(y0 + .62, y1, 1.24): b.box(((x0 + x1) / 2, y, z + HI - .004), (x1 - x0, .02, .012), BR2, 0, 1, skip=('top',))
    for k, (x, y) in enumerate(((-9, -4.6), (-5.2, -4.6), (4.2, -4.6), (8, -4.6), (-9, -.9), (-5.2, -.9), (-1, -3), (4.2, -.9), (8, -.9), (-1, .8), (-15.4, -1.8), (14.6, -3.4), (14.6, .6), (-16, 4.3), (-10, 4.3), (-4, 4.3), (2, 4.3), (8, 4.3), (14, 4.3), (-16.4, 8.4), (-11, 8.4), (-4.4, 8), (9, 8.4))): b.box((x, y, z + HI - .012), (1.18, .56, .02), LUZ if k not in (7, 15) else Mat('c9ccc6', .4), 0, 1, skip=('top',))
    # what one sees of the outer walls from inside
    I = [Face(b, (x1, y0, z), (-1, 0, 0), 0), Face(b, (x1, y1, z), (0, -1, 0), 0), Face(b, (x0, y1, z), (1, 0, 0), 0), Face(b, (x0, y0, z), (0, 1, 0), 0)]; lx, ly = x1 - x0, y1 - y0; m = lambda a: x1 - a; e0, e1 = m(ENT[1]), m(ENT[0])
    for a, c in ((0, e0), (e1, lx)): I[0].rect(a, 1.17, c, HI, BR); I[0].rect(a, 0, c, 1.17, FAIXA, .008); I[0].box(a, 1.14, c, 1.20, 0, .017, FRISO)
    I[0].rect(e0, 2.6, e1, HI, BR)
    for q, l in ((1, ly), (2, lx), (3, ly)): I[q].rect(0, 1.17, l, HI, BR); I[q].rect(0, 0, l, 1.17, FAIXA, .008); I[q].box(0, 1.14, l, 1.20, 0, .017, FRISO)
    if L == 0:
        for a, c in JAN: I[0].box(m(c - W / 2) - .05, 1.45, m(a - W / 2) + .05, 2.65, 0, .03, INOX); I[0].rect(m(c - W / 2), 1.5, m(a - W / 2), 2.6, VIDRO, .034); I[0].box(m((a + c) / 2 - W / 2) - .02, 1.5, m((a + c) / 2 - W / 2) + .02, 2.6, .03, .05, INOX)
    # partitions
    vaos(b, P, x0, x1, YC, [(-14.6, -13.4, VD, None), (-5.6, -3.4, AM, None), (1.6, 2.6, AZ, MELA), (8.2, 9.3, AZ, None), (13.6, 14.5, CINZA, MELA), (16.2, 17.1, CINZA, MELA)], L)
    [parede(b, P, (x, YC), (x, y1), L) for x in (-8.5, -.5, 5.3, 12.5)]; parede(b, P, (XT, y0), (XT, -1.8), L); parede(b, P, (XT, -1.8), (XT, -.7), L, 2.12, HI); parede(b, P, (XT, -.7), (XT, YH), L); parede(b, P, (x0, YH), (XT, YH), L); L < 2 and [b.box((XT, q, z + 1.0775), (.20, .07, 2.155), VD) for q in (-1.8, -.7)]; L < 2 and b.box((XT, -1.25, z + 2.12), (.20, 1.028, .07), VD)
    parede(b, P, (XR, y0), (XR, -4.6), L); parede(b, P, (XR, 2.0), (XR, YH), L); parede(b, P, (XR, -4.6), (XR, 2.0), L, 2.35, HI); parede(b, P, (XR, YH), (13.4, YH), L); parede(b, P, (15.8, YH), (x1, YH), L); parede(b, P, (13.4, YH), (15.8, YH), L, 2.2, HI)
    # the counter: a pane with a slot, two places, the window of the pharmacy
    b.box((XR, -1.3, z + .54), (.10, 6.6, 1.08), AZ2); b.box((XR, -1.3, z + 1.10), (.62, 6.6, .05), MELA, .01 if L == 0 else 0, 1); P.solid(XR, -1.3, 0, .62, 6.6, 2.6); b.box((14.6, YH, z + .50), (2.4, .10, 1.0), AZ2); b.box((14.6, YH, z + 1.02), (2.4, .56, .05), MELA, .01 if L == 0 else 0, 1); P.solid(14.6, YH, 0, 2.4, .56, 2.4)
    if L < 2: [b.box((XR, y, z + 1.74), (.05, .05, 1.24), INOX) for y in (-4.55, -2.4, -.2, 1.95)]
    if L == 0:
        for a, c in ((-4.55, -2.4), (-2.4, -.2), (-.2, 1.95)): [b.box((XR + s * .012, (a + c) / 2, z + 1.86), (.004, c - a, .94), Mat('d6e6ea', .08, .2), 0, 1) for s in (-1, 1)] if False else [b.box((XR, (a + c) / 2, zz), (.02, c - a - .05, .02), INOX) for zz in (1.38 + z, 2.32 + z)]
        for y in (-3.5, .85): mesa(b, P, 11.55, y, math.pi / 2, 0, 1.4, .7); cadeira(b, 12.24, y, -math.pi / 2, 0, AZ)
        [armario(b, P, x, -6.4, math.pi, 0, 1.0, 1.9) for x in (12.0, 13.1, 14.2)]; armario(b, P, 18.2, -2, -math.pi / 2, 0, 1.4, 2.1)
        # shelves of folders and of medicine
        for k, (x, y, n, w) in enumerate(((16.6, -5.9, 5, 2.4), (14.6, 1.0, 4, 2.4))):
            [b.box((x, y, z + .10 + .42 * i), (w, .36, .025), BR2) for i in range(n + 1)]; [b.box((x + s * w / 2, y, z + .10 + .21 * n), (.03, .36, .42 * n + .02), BR2) for s in (-1, 1)]; P.solid(x, y, 0, w, .4, 2.3); r = np.random.default_rng(5 + k)
            for i in range(n):
                t = -w / 2 + .04
                while t < w / 2 - .08:
                    if k == 0: e = .035 + .03 * r.random(); b.box((x + t + e / 2, y - .02, z + .115 + .42 * i + .15), (e, .26, .27 + .04 * r.random()), (Mat('c9b27c', .8), AZ2, Mat('8f3a34', .7), Mat('e6dfca', .85), VD)[int(r.integers(5))]); t += e + .004
                    else: e = .09 + .07 * r.random(); h = .08 + .12 * r.random(); b.box((x + t + e / 2, y - .02, z + .115 + .42 * i + h / 2), (e, .20, h), (PLAS, AZ2, LR, VD, Mat('e9c8d2', .6))[int(r.integers(5))]); t += e + .02 + (.25 if r.random() < .25 else 0)
    # the chairs
    for x, y in CADEIRAS: longarina(b, P, x, y, math.pi, L, 4, PLAZ if (x, y) != CADEIRAS[4] else LR)
    # hall: ticket machine, water, bins, plant, notice board, television, the board with the numbers
    b.box((1.75, -5.6, z + .62), (.30, .34, 1.24), AZ, .02 if L == 0 else 0, 1); b.box((1.65, -5.6, z + 1.30), (.14, .36, .30), PRETO, .02 if L == 0 else 0, 1); P.solid(1.72, -5.6, 0, .36, .38, 1.6)
    b.box((9.95, 2.45, z + .55), (.42, .36, 1.1), INOX, .02 if L == 0 else 0, 1); P.solid(9.95, 2.45, 0, .45, .4, 1.3)
    b.box((-3.2, 2.72, z + 2.50), (2.30, .12, .86), PRETO, .02 if L == 0 else 0, 1); b.box((-7.6, 2.72, z + 2.40), (1.34, .08, .78), PRETO, .015 if L == 0 else 0, 1); L < 2 and [b.tube([(x, 2.72, z + 2.8), (x, 2.72, z + HI)], .018, CINZA, 5) for x in (-4.1, -2.3, -7.9, -7.3)]
    [b.box((x, YH - .05, z + HI / 2), (.26, .26, HI), BR) or P.solid(x, YH - .05, 0, .28, .28, HI) for x in (-9.9, 5.2)]
    if L == 0:
        P.sign(Face(b, (-8.24, 2.679, z), (1, 0, 0), 0), 0, 2.04, 1.28, 2.76, .002, 'upa_tv'); b.box((1.575, -5.6, z + 1.32), (.01, .24, .16), TELA); P.sign(Face(b, (1.60, -5.45, z), (0, -1, 0), 0), 0, .72, .30, 1.10, .012, 'upa_senha'); b.box((1.555, -5.6, z + 1.175), (.05, .09, .006), PAPEL)
        b.revolve([(0, .0), (.045, 0), (.05, .02)], PRETO, 10, 'z', (9.88, 2.36, z + 1.10)); b.tube([(9.98, 2.42, z + 1.10), (9.98, 2.42, z + 1.24), (9.92, 2.36, z + 1.25)], .010, INOX, 6); b.box((9.95, 2.255, z + .82), (.30, .006, .16), PAPEL)
        for x, y, m in ((9.35, 2.5, CINZA), (9.0, 2.5, PLAS), (-11.7, 2.6, CINZA), (3.0, -6.3, CINZA)): b.box((x, y, z + .28), (.28, .28, .56), m, .02, 1); b.box((x, y, z + .575), (.30, .30, .04), PRETO if m is CINZA else VM, .01, 1); P.solid(x, y, 0, .3, .3, .7)
        b.revolve([(.16, 0), (.20, .36), (.215, .38), (.18, .36), (0, .33)], Mat('a5593c', .8), 14, 'z', (-11.6, -6.2, z)); [b.tube([(-11.6, -6.2, z + .34), (-11.6 + .25 * math.cos(a), -6.2 + .25 * math.sin(a), z + .8 + .1 * (k % 3)), (-11.6 + .5 * math.cos(a), -6.2 + .5 * math.sin(a), z + .78 + .16 * (k % 2))], [.012, .03, .004], Mat('3d7a3c', .7), 4, squash=.3) for k, a in enumerate(np.arange(9) * TAU / 9)]; P.solid(-11.6, -6.2, 0, .45, .45, .8)
        FE = Face(b, (XT + .061, -6.4, z), (0, 1, 0), 0); FE.box(.30, 1.30, 2.10, 2.30, 0, .03, MADEIRA); FE.rect(.36, 1.36, 2.04, 2.24, Mat('3f7d5a', .95), .032); [cartaz(b, P, FE, .44 + .52 * k, 1.44, .44, .70, f'upa_cartaz{k}') for k in range(3)]; [cartaz(b, P, Face(b, (x_, YC - .061, z), (1, 0, 0), 0), 0, 1.35, .44, .70, f'upa_cartaz{k}') for x_, k in ((-11.0, 1), (6.4, 0), (11.2, 2))]
        FT = Face(b, (XT - .061, 2.9, z), (0, -1, 0), 0); cartaz(b, P, FT, .35, 1.25, 1.35, 1.15, 'upa_risco'); cartaz(b, P, Face(b, (XT + .061, .1, z), (0, 1, 0), 0), .2, 1.30, 1.17, 1.0, 'upa_risco')
        [b.box((x, y, z + 1.28), s, PLAS, .012, 1) for x, y, s in ((ENT[1] + .35, Y0 + .36, (.11, .09, .20)), (XR - .11, 2.5, (.09, .11, .20)), (-13.05, YC - .11, (.11, .09, .20)), (7.9, YC - .11, (.11, .09, .20)))]
        [b.revolve([(.0, 0), (.06, 0), (.06, .34), (.02, .40), (.02, .46), (0, .46)], VM, 10, 'z', (x, y, z + .62)) for x, y in ((-9.9, YH - .28), (12.2, YC - .16))]
    # signs over the doors
    for k, (x, y, w) in enumerate(((-15.0, YC, 2.0), (-5.5, YC, 2.0), (1.1, YC, 2.0), (7.75, YC, 2.0))): P.sign(Face(b, (x, y - .064, z), (1, 0, 0), 0), 0, 2.26, w, 2.58, .004, ('upa_obs', 'upa_raio', 'upa_cons2', 'upa_cons1')[k])
    P.sign(Face(b, (12.9, YC - .064, z), (1, 0, 0), 0), 0, 1.50, .001 + 1.8 * 1.0 + .5, 1.86, .06, 'upa_wc'); P.sign(Face(b, (XT + .064, -2.2, z), (0, 1, 0), 0), 0, 2.26, 1.9, 2.56, .004, 'upa_triagem'); P.sign(Face(b, (XR - .064, .8, z), (0, -1, 0), 0), 0, 2.46, 4.2, 2.86, .004, 'upa_recepcao'); P.sign(Face(b, (15.8, YH + .064, z), (-1, 0, 0), 0), .1, 2.34, 2.3, 2.70, .004, 'upa_farmacia')
    # the X-ray room: tape across the door and the note nobody has taken down
    raio_x(b, P, L); P.solid(-4.5, YC, 0, 2.2, .14, 1.5)
    if L < 2:
        for zz, a in ((.55, .03), (1.05, -.05)):
            for i in range(11): t = i / 11; b.box((-5.6 + 2.2 * (t + .045), YC - .08, z + zz + a * (t - .5) * 2), (.2, .006, .075), AM if i % 2 else PRETO)
        F = Face(b, (-5.6, YC - .075, z), (1, 0, 0), 0); b.box((-6.35, YC - .066, z + 1.55), (.66, .01, .92), PLAS); P.sign(Face(b, (-6.66, YC - .072, z), (1, 0, 0), 0), 0, 1.11, .62, 1.99, .002, 'upa_quebrado'); L == 0 and P.sign(Face(b, (-3.1, YC - .064, z), (1, 0, 0), 0), 0, 1.45, .46, 1.91, .002, 'upa_trevo')
    # the nurse's room
    mesa(b, P, -16.4, -.6, math.pi, L, 1.4, .7); armario(b, P, -18.35, -4.6, math.pi / 2, L, 1.1, 1.9); pia(b, P, -14.0, 2.75, 0, L)
    if L == 0:
        cadeira(b, -16.4, .12, 0, 0, AZ); cadeira(b, -16.2, -1.5, math.pi, 0, PLAZ, False); cadeira(b, -14.9, -6.1, math.pi, 0, PLAZ, False); b.box((-13.2, -5.2, z + .05), (.42, .50, .10), BR2, .01, 1); b.tube([(-13.2, -5.42, z + .1), (-13.2, -5.42, z + 1.5)], .03, INOX, 8); b.box((-13.2, -5.40, z + 1.42), (.44, .08, .12), PLAS, .01, 1); P.solid(-13.2, -5.25, 0, .45, .55, 1.6)
        b.box((-15.86, -.60, z + .84), (.22, .16, .18), PLAS, .02, 1); b.box((-15.86, -.518, z + .86), (.14, .004, .09), TELA); b.tube([(-15.86, -.68, z + .80), (-15.80, -.80, z + .77), (-15.90, -.90, z + .77), (-16.10, -.86, z + .77)], .007, PRETO, 5); [b.box((-16.95 + .055 * k, -.86, z + .762), (.04, .14, .008), m) for k, m in enumerate((VM, LR, AM, VD, AZ2))]
    maca(b, P, -17.9, .9, math.pi, L)
    # the surgery that is open: desk, two chairs, a couch, the light box with somebody's ribs
    mesa(b, P, 9.6, 8.7, math.pi, L, 1.5, .72); maca(b, P, 6.0, 9.7, 0, L); armario(b, P, 11.4, YF - .55, 0, L, 1.2, 1.9); pia(b, P, 7.9, YF - .5, 0, L)
    if L == 0:
        cadeira(b, 9.6, 9.42, 0, 0, PRETO); [cadeira(b, x, 7.7, a, 0, PLAZ, False) for x, a in ((9.1, math.pi - .2), (10.1, math.pi + .2))]; Q = Face(b, (12.5 - .061, 9.8, z), (0, -1, 0), 0); Q.box(.1, 1.30, 1.1, 2.05, 0, .06, PLAS); P.sign(Q, .15, 1.36, 1.05, 1.99, .062, 'upa_chapa'); soro(b, 6.6, 10.7, 0); b.box((5.40, 8.0, z + 1.5), (.02, .5, .7), PLAS); P.sign(Face(b, (5.361, 7.74, z), (0, 1, 0), 0), 0, 1.13, .5, 1.85, .055, 'upa_olho')
        b.box((10.05, 8.62, z + .80), (.10, .16, .07), PRETO, .02, 1); b.tube([(9.1, 8.55, z + .77), (9.0, 8.45, z + .77), (9.06, 8.35, z + .77), (9.2, 8.42, z + .77)], .008, PRETO, 5)
    # the ward: five stretchers, curtains, drips
    for k, (x, y, a) in enumerate(LEITOS): maca(b, P, x, y, a, L); soro(b, x + .55, y + (.75 if a == 0 else -.75), L)
    if L == 0:
        for x in (-16.7, -14.5, -12.3, -10.1):
            G = np.array([[(x + .035 * math.sin(k * 1.9), 8.9 + 2.0 * k / 16, zz) for zz in (z + .35, z + 2.05)] for k in range(17)]); b.grid(G, CORT, False); b.grid(G, CORT, True); b.tube([(x, 8.8, z + 2.08), (x, YF - .3, z + 2.08)], .012, INOX, 6)
        cadeira(b, -9.3, 6.4, 1.2, 0, PLAZ, False); b.box((-18.35, 6.6, z + .45), (.40, .60, .90), INOX, .01, 1); P.solid(-18.35, 6.6, 0, .45, .65, .95); [b.box((-18.35, 6.45 + .1 * k, z + .97), (.12, .07, .14), m, .008, 1) for k, m in enumerate((PLAS, Mat('8a5a2a', .3), AZ2, PLAS))]


JAN = [(2.0, 4.4), (7.4, 9.6), (10.4, 12.6), (14.0, 16.0), (20.4, 22.6), (30.6, 32.2)]
#: middle of every row of four seats; they all look at the board
CADEIRAS = [(-10.0, -4.9), (-7.4, -4.9), (-4.8, -4.9), (-10.0, -3.4), (-7.4, -3.4), (-4.8, -3.4), (-10.0, .9), (-7.4, .9), (-4.8, .9), (4.2, -4.0), (6.8, -4.0), (4.2, -2.4), (6.8, -2.4)]
LEITOS = [(-17.7, 10.0, 0), (-15.6, 10.0, 0), (-13.4, 10.0, 0), (-11.2, 10.0, 0), (-9.3, 10.0, 0)]


def upa(L):
    """The clinic."""
    P = Prefab(40, 24, 7.4, seed=24); b, rg = P.b, P.rg; yc = Y0 + D / 2; Fs = arch.faces(b, W, D, 0, yc); F = Fs[0]; e = W / 2; b.box((0, yc, Z0 / 2 - .3), (W + .4, D + .4, Z0 + .58), CONC); ho = [(e + ENT[0], 0, e + ENT[1], 2.75, 0)] + [(a, 1.65, c, 2.75, 0) for a, c in JAN]
    pa, pc = ho[0][0], ho[0][2]
    for q0, q1 in ((0, pa), (pc, W)): F.wall(q0, .96, q1, H - .56, [h for h in ho[1:] if q0 < h[0] and h[2] < q1] if L == 0 else [], BR, 0 if L < 2 else L, .3)
    F.wall(pa, 2.75, pc, H - .56, [], BR, 0 if L < 2 else L, .3); [F.glaze(*h[:4], rg, L, .16, 2, 1, STEEL_, .05, ty='escritorio') for h in ho[1:]]; L == 2 and F.rect(ho[0][0], .02, ho[0][2], 2.75, Mat('39424a', .4), .012)
    for q in (1, 2, 3):
        Q = Fs[q]; n = 3 if q % 2 else 7; hq = [(Q.L_ if False else (D if q % 2 else W) * (k + .5) / n - .8, 1.9, (D if q % 2 else W) * (k + .5) / n + .8, 2.7, 0) for k in range(n)]; Q.wall(0, .96, D if q % 2 else W, H - .56, hq if L == 0 else [], BR, L, .14); [Q.glaze(*h[:4], rg, L, .12, 2, 1, STEEL_, .05, ty='escritorio') for h in hq]
    for Q, l in zip(Fs, (W, D, W, D)): # a blue foot and a coloured edge all round
        holes = [(ho[0][0], ho[0][2])] if Q is F else []; x = 0
        for a, c in holes + [(l, l)]:
            Q.box(x, 0, a, .96, -.29, .03, AZ, costas=True); L < 2 and Q.box(x, .96, a, 1.02, 0, .045, BR2)
            if L == 0 and Q is F:
                n = int(round((a - x) / .32)); r = np.random.default_rng(3)
                for i in range(n):
                    for j in range(3): Q.rect(x + (a - x) * i / n + .006, .01 + .317 * j, x + (a - x) * (i + 1) / n - .006, .317 * (j + 1), AZUL[int(r.integers(3))], .0325)
            x = c
        Q.box(0, H - .42, l, H, -.29, .10, AZ, costas=True); Q.box(0, H - .56, l, H - .42, -.29, .12, AM, costas=True); Q.box(-.02, H, l + .02, H + .08, -.12, .14, BR2)
    arch.flat_roof(b, W - .2, D - .2, H - .95, rg, L, 0, yc, .9, clutter=1 if L == 0 else 0)
    # the porch: a blue frame that stands out over the pavement, the name in letters as thick as a hand
    y0 = Y0 - 4.0; xa, xc = -6.0, 4.4; zt = 5.9; [b.box((x, (y0 + Y0) / 2, zt / 2 - .1), (.55, 4.0, zt + .19), AZ, .02 if L == 0 else 0, 1) for x in (xa + .27, xc - .27)]; b.box(((xa + xc) / 2, (y0 + Y0) / 2 + .03, zt - .82), (xc - xa - 1.104, 3.94, 1.64), AZ); b.box(((xa + xc) / 2, (y0 + Y0) / 2 + .03, zt - 1.67), (xc - xa - 1.104, 3.90, .06), BR); b.box(((xa + xc) / 2, (y0 + Y0) / 2, zt + .05), (xc - xa + .10, 4.10, .10), BR2); [P.pilar(x, (y0 + Y0) / 2, 0, .55, 4.0, zt) for x in (xa + .27, xc - .27)]
    C = Face(b, (xa, y0 + .06, 0), (1, 0, 0), L); L < 2 and relevo(b, 'UPA 24h', 'archivo', C, (xc - xa) / 2, zt - .72, .98, BR, BR2, .0, .10, 8.6, 2 - L); P.sign(C, 1.2, zt - 1.56, xc - xa - 1.2, zt - 1.24, .012, 'hospital'); b.box(((xa + xc) / 2, y0 - 1.0 + .5, .04), (xc - xa, 5.6, .08 + .16), CONC) if False else None
    L < 2 and [C.box(.55, zt - 1.72, xc - xa - .55, zt - 1.62, 0, .05, BR)]; b.box(((xa + xc) / 2, (y0 + Y0) / 2 - .2, .055), (xc - xa + .4, 4.6, .21), Mat('c4c1b8', .8)); P.solid((xa + xc) / 2, (y0 + Y0) / 2 - .2, 0, xc - xa + .4, 4.6, .16)
    if L == 0:
        [b.box((x, (y0 + Y0) / 2, zt - 1.71), (1.18, .3, .03), LUZ) for x in (-3.4, -.8, 1.8)]; [F.box(x0, .02, x0 + 1.5, 2.72, -.24, -.18, Mat('bcd6df', .06, .1), costas=True) for x0 in ()]; [F.box(x, 0, x + .07, 2.75, -.28, .02, AZ, costas=True) for x in (ho[0][0], ho[0][2] - .07)]; F.box(ho[0][0], 2.62, ho[0][2], 2.75, -.28, .02, AZ, costas=True)
        [b.box(((ENT[0] + ENT[1]) / 2 + s * 1.42, Y0 + .22, Z0 + 1.3), (.30, .03, 2.44), Mat('bcd6df', .06, .1)) for s in (-1, 1)]
    for x in (-4.85, -3.55, -2.25, -.95, .35, 1.65, 2.95): b.tube([(x, y0 - .15, .1), (x, y0 - .15, 1.02)], .055, INOX, (12, 6, 4)[L]); L < 2 and [b.tube([(x, y0 - .15, q), (x, y0 - .15, q + .10)], .058, AM, (12, 6)[L]) for q in (.62, .84)]; P.solid(x, y0 - .15, 0, .12, .12, 1.05)
    # a ramp for wheels and three steps: on level ground most of them lies buried, on a slope they come out
    rx, rw, ry = 3.75, 1.25, y0 - .30; k_ = .662 / 5.; b.add([(rx - rw / 2, ry, .162), (rx + rw / 2, ry, .162), (rx + rw / 2, ry - 5, -.50), (rx - rw / 2, ry - 5, -.50), (rx - rw / 2, ry, -.6), (rx + rw / 2, ry, -.6), (rx + rw / 2, ry - 5, -.6), (rx - rw / 2, ry - 5, -.6)], [(3, 2, 1, 0), (0, 4, 7, 3), (1, 2, 6, 5)], Mat('b9b5aa', .85)); L < 2 and [b.box((x, ry - .55, .162 - .55 * k_ + .003), (.06, 1.1, .012), AM, 0, 1, _rx(math.atan(k_))) for x in (rx - rw / 2 + .05, rx + rw / 2 - .05)]
    [P.solid(rx, ry - .15 - .3 * i, -.7, rw, .3, .7 + .162 - k_ * (.3 * i + .15)) for i in range(12)]
    for i in range(3): zz = -.03 - .19 * i; b.box((-1.5, y0 - .46 - .34 * i, (zz - .8) / 2), (8.6, .36, zz + .8), Mat('b9b5aa', .85), .008 if L == 0 else 0, 1, skip=('bottom',)); P.solid(-1.5, y0 - .46 - .34 * i, -.8, 8.6, .36, zz + .8)
    # the name painted on the white wall and on a board by the street; the door of the ambulances under its own roof
    P.sign(F, 24.7, 1.40, 29.9, 3.92, .012, 'upa_logo')
    for x in (-18.2, -15.4): b.tube([(x, -11.6, 0), (x, -11.6, 4.9)], .055, INOX, (10, 6, 4)[L]); P.solid(x, -11.6, 0, .18, .18, 4.9)
    b.box((-16.8, -11.6, 4.0), (2.9, .10, 1.55), BR, .01 if L == 0 else 0, 1); P.sign(Face(b, (-18.18, -11.652, 0), (1, 0, 0), L), 0, 3.28, 2.76, 4.72, .004, 'upa_logo'); P.sign(Face(b, (-15.42, -11.548, 0), (-1, 0, 0), L), 0, 3.28, 2.76, 4.72, .004, 'upa_logo')
    xb = e + 14.6; F.box(xb - 1.3, 0, xb + 1.3, 2.7, 0, .05, VM); L < 2 and [F.box(xb - 1.18 + s * 1.2, .06, xb - .02 + s * 1.2, 2.6, .05, .08, BR) for s in (0, 1)]; L == 0 and [F.box(xb + s * .28 - .17, 1.45, xb + s * .28 + .17, 2.05, .08, .09, Mat('39424a', .2)) for s in (-1, 1)]
    b.box((14.6, Y0 - 2.1, 3.42), (6.4, 4.3, .26), BR); T = Face(b, (11.4, Y0 - 4.25, 0), (1, 0, 0), L); T.box(0, 3.26, 6.4, 3.62, 0, .05, VM, costas=True); P.sign(T, .7, 3.30, 5.7, 3.58, .056, 'upa_emerg'); [b.tube([(x, Y0 - 3.9, 0), (x, Y0 - 3.9, 3.3)], .10, BR2, (12, 7, 4)[L]) or P.solid(x, Y0 - 3.9, 0, .3, .3, 3.3) for x in (11.8, 17.4)]; L == 0 and [b.box((x, Y0 - 2, 3.28), (1.18, .3, .03), LUZ) for x in (13.2, 16.0)]
    if L < 2: b.box((-14.2, yc + 3.5, H + .9), (2.2, 2.2, .12), CONCD); [b.revolve([(1.0, 0), (1.06, 1.25), (.4, 1.6), (0, 1.62)], TANK, (16, 9, 5)[L], 'z', (-14.2, yc + 3.5, H + .96))]; [b.box((x, yc + 6, H - .35), (1.0, .5, .7), BR2, .03 if L == 0 else 0, 1) for x in (-6, -3, 6, 10)]
    if L < 2: interior(b, P, L)
    # what stands in the way: the outer walls
    k = .3; P.solid(-e + k / 2, yc, 0, k, D, H); P.solid(e - k / 2, yc, 0, k, D, H); P.solid(0, YF - k / 2, 0, W, k, H); [P.solid((a + c) / 2, Y0 + k / 2, 0, c - a, k, H) for a, c in ((-e, ENT[0]), (ENT[1], e))]; P.solid((ENT[0] + ENT[1]) / 2, Y0 + k / 2, 2.8, ENT[1] - ENT[0], k, H - 2.8); P.solid(0, yc, -.3, W, D, Z0 + .3); P.solid(0, yc, Z0 + HI, W, D, H - Z0 - HI)
    P.olho((-6, -2.2, 1.8), (4, 0, 1.8), (-.8, -5, 1.8), (-15.5, -3, 1.8), (-14.6, 1.8, 1.8), (-10, 4.3, 1.8), (0, 4.3, 1.8), (9, 4.3, 1.8), (16, 4.3, 1.8), (-14, 7.5, 1.8), (-4.5, 7, 1.8), (-2, 9, 1.8), (8.7, 7, 1.8), (10.6, 10, 1.8), (14.5, -1.5, 1.8), (14.4, 2.2, 1.8)); P.x['entra'] = 1; P.x['sombra'] = 1.1; [P.light(q, 'f4f8ff', 11) for q in ((-7, -3, 2.9), (5, -3, 2.9), (-1, 4.3, 2.9), (-14, 8, 2.9), (9, 8, 2.9), (-.8, Y0 - 2.4, 4.0), (14.6, Y0 - 2.4, 3.1))]; return P


REG = dict(upa=upa)
if __name__ == '__main__': arch.run(REG)
