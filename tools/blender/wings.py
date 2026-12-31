"""Bush plane, light jet and helicopter."""
from craft import *
from heavy import around, reveal

RED = Mat('d02020', .2, 0, 'tail'); GRN = Mat('20c050', .2, 0, 'lamp'); STROBE = Mat('f4f7ff', .2, 0, 'lamp'); LEATHER = Mat('6b4630', .7); LEA2 = Mat('d8cdb8', .7); LIN = Mat('c4bfb2', .8); CARPET = Mat('3b3a3a', .95); PANEL = Mat('1c1e21', .6); SEAM = Mat('22262a', .6); SPAR = Mat('8b9095', .4, .8); CUT = Mat('ff00ff', .5); BLADE = Mat('1b1c1f', .42); TIP = Mat('f0b429', .5); TITAN = Mat('6d6660', .38, .85); HARN = Mat('8c2f22', .8)


def lining(inner, pks, c, m):
    """Inside skin of a cabin: a smaller closed copy of the fuselage with clean holes where the windows are, seen from within."""
    ob = kit.solid_pos(inner).to_obj('in', weld=0); g = Builder()
    for p in pks:
        for sd, R in p.sides():
            R = np.asarray(R, float); ce = R.mean(0); R = ce + (R - ce) * 1.02; q = Builder(); lay = [np.c_[np.full(len(R), d * sd), R] for d in (.16, 1.6)] if p.axis == 'x' else [np.c_[R[:, 0], np.full(len(R), d * p.sg), R[:, 1]] for d in (.25 if p.sg > 0 else .55, 3.4)]
            q.grid(np.array(lay), CUT, closed_v=True); q.poly(lay[0], CUT); q.poly(lay[1], CUT, flip=True); g.merge(kit.solid_pos(q))
    boolean(ob, g.to_obj('cu', weld=0), self_cut=True); M = OBJ_MATS[ob.name]; V = np.array([v.co[:] for v in ob.data.vertices]); b = Builder(); by = {}
    for f in ob.data.polygons:
        mt = M[f.material_index]
        if mt != CUT: by.setdefault(mt, []).append(list(f.vertices)[::-1])
    for mt, F in by.items(): used = sorted({i for f in F for i in f}); ix = {i: k for k, i in enumerate(used)}; b.add(V[used], [[ix[i] for i in f] for f in F], mt)
    bpy.data.objects.remove(ob); return b


def shrink(st, d, y0, y1):
    """The stations between y0 and y1, d metres further inside."""
    st = np.asarray(st, float); ys = [y0] + [y for y in st[:, 0] if y0 + .05 < y < y1 - .05] + [y1]; cols = [pchip(st[:, [0, k]], np.array(ys)) for k in range(1, 6)]
    return [(y, a, b - d, e - d, f - d, n) for y, a, b, e, f, n in zip(ys, *cols)]


def ribs(b, secs, xs, t, c, x0, x1, m=SEAM, r=.0022, n=14):
    """Panel lines across a wing."""
    secs = np.asarray(secs, float)
    for x in xs:
        y, z, ch, tw = [float(np.interp(abs(x), abs(secs[:, 0]), secs[:, k])) for k in (1, 2, 3, 4)]; P = naca(n, .4, c, t, x0, x1); a = math.radians(tw); px, pz = (P[:, 0] - .25) * ch, P[:, 1] * ch
        for h in (P[:n], P[n - 1:]): u, w = (h[:, 0] - .25) * ch, h[:, 1] * ch; b.tube(np.c_[np.full(len(h), x), y + .25 * ch + u * math.cos(a) + w * math.sin(a), z + w * math.cos(a) - u * math.sin(a)], r, m, 4)


def oleo(b, top, foot, r, n, lod, side=1):
    """Landing gear leg: painted cylinder, bright piston, torque links."""
    a, e = np.asarray(top, float), np.asarray(foot, float); m = a * .45 + e * .55; b.tube([a, m], r, WHITE, n); b.tube([m - (m - a) * .05, m + (e - m) * .04], r * 1.18, GUN, n); b.tube([m, e], r * .68, INOX, n)
    if lod == 0: k = (m + e) / 2 + [0, side * .10, .0]; [b.tube([p, k], .010, GUN, 7) for p in (m + [0, side * r, 0], e + [0, side * r * .7, .03])]; nut(b, k, (1, 0, 0), .014, .014, GUN)


INOX = Mat('d3d7da', .16, .95)


# ------------------------------------------------------------------ bush plane
def andorinha(lod=0):
    """Andorinha 180: high-wing bush plane; control surfaces and propeller are nodes of their own."""
    g = 1.30; line = lambda ax, *p, s=1, sm=False: dict(axis=ax, pts=list(p), n=34, sgn=s, smooth=sm); m = (36, 18, 10)[min(lod, 2)]; W = lambda pts, ax='x', sg=1, r=.06, both=True, cv=0: Pocket(pts, sg, r, .010, both, SEAM, m, ax, .985, None, GLASS, cv)
    win = dict(ws=W([(-.46, 1.80), (-.03, 1.80), (-.03, 2.135), (-.30, 2.125), (-.43, 2.0)], 'y', -1, .04, True, 2), a=W([(-.74, 1.62), (.24, 1.55), (.24, 2.03), (-.42, 2.03)]), b=W([(.37, 1.55), (1.13, 1.61), (1.02, 1.98), (.37, 2.03)]))
    pk = dict(i=Pocket(oval(28, 2.6) * [.088, .070] + [.205, 1.385], -1, 0., .07, True, BLK), s=Pocket(rr(.22, .085, .035, 4, 0, 1.075), -1, .0, .06, False, BLK))
    pk = dict(i=Pocket([(.12, 1.325), (.285, 1.325), (.285, 1.445), (.12, 1.445)], -1, .055, .07, True, BLK), s=Pocket([(-.11, 1.035), (.11, 1.035), (.11, 1.115), (-.11, 1.115)], -1, .036, .06, False, BLK))
    door = [(-.86, .92), (.30, .90), (.30, 2.08), (-.40, 2.08), (-.82, 1.72), (-.86, .92)]
    c = Craft(lod, 7.5, 11.4, crease_angle=36, budget={1: 12000, 2: 2600, 'prop': {1: 700, 2: 200}}, soft=(.12, .001, .006, 50., .06, 100), windows=win, pockets=pk, gaps=[line('x', *door), line('x', (-1.33, .82), (-1.33, 1.68)), line('x', (-2.46, 1.31), (-1.33, 1.31)), line('x', (1.55, 1.12), (2.05, 1.12), (2.05, 1.50), (1.55, 1.50), (1.55, 1.12)), line('x', (-1.95, 1.42), (-1.68, 1.42), (-1.68, 1.58), (-1.95, 1.58), (-1.95, 1.42)), line('z', (-.40, -1.33), (.40, -1.33))]); D, n, f0 = c.D, c.pick, lod == 0
    st = [(-2.62, g - .02, .20, .20, .22, 2.2), (-2.585, g - .02, .275, .245, .29, 2.3), (-2.52, g - .02, .34, .28, .34, 2.4), (-2.2, g, .43, .35, .44, 2.6), (-1.7, g, .50, .41, .54, 2.8), (-1.28, g, .55, .45, .58, 3), (-.90, g, .58, .70, .60, 3), (-.48, g, .59, .90, .60, 3.2), (.3, g, .59, .93, .60, 3.2), (1.15, g, .55, .89, .55, 3.1), (1.9, g + .02, .44, .68, .42, 2.8), (2.9, g + .07, .29, .46, .27, 2.6), (4.1, g + .15, .15, .28, .13, 2.4), (4.75, g + .20, .06, .18, .06, 2.2)]

    def mf(y, a):
        s = a if a <= 270 and a >= 90 else (180 - a) % 360                               # same on both sides: 180 = middle of the flank, 270 = belly
        if y < -2.56: return PAINT2
        return PAINT2 if s > 205 else PAINT if s > 196 else PAINT2 if s > 178 else PAINT
    fus(c.B, st, PAINT, n(80, 40, 20), matfn=mf, dens=n(.055, .16, .45)); kit.solid_pos(c.B); c.skin(); zw = g + .93; tipm = PAINT2
    # wing with flap and aileron nodes
    k = n(18, 9, 6); T, C = .13, .03
    for sd, nm in ((1, 'L'), (-1, 'R')):
        S = [(0, -.62, zw, 1.62, 1.5), (.62 * sd, -.62, zw + .01, 1.62, 1.5), (2.6 * sd, -.62, zw + .05, 1.60, 1.2), (4.3 * sd, -.57, zw + .09, 1.45, .6), (5.2 * sd, -.48, zw + .11, 1.26, 0), (5.45 * sd, -.42, zw + .115, 1.12, 0), (5.62 * sd, -.32, zw + .125, .90, 0), (5.70 * sd, -.22, zw + .135, .64, 0)]
        wing(D, S, PAINT, 0, .74, T, C, k, matfn=lambda i: tipm if i >= 4 else PAINT); wing(D, [S[0], (.60 * sd, -.62, zw + .01, 1.62, 1.5)], PAINT, .745, 1, T, C, n(9, 6, 4)); wing(D, S[5:], tipm, .745, 1, T, C, n(9, 6, 4))
        for key, a, e in (('flap', 1, 2), ('ail', 2, 5)):
            q = Builder(); y = lambda j: S[j][1] + .745 * S[j][3]; org = np.array([S[a][0], y(a), S[a][2] + .015]); sec = [S[j] for j in range(a, e + 1)]; sec[0] = (sec[0][0] + .02 * sd, *sec[0][1:]); sec[-1] = (sec[-1][0] - .02 * sd, *sec[-1][1:]); wing(q, sec, PAINT, .752, 1, T, C, n(10, 6, 4), matfn=lambda i, key=key: tipm if key == 'ail' and i >= 1 else PAINT)
            if f0: ribs(q, sec, [sd * v for v in ((.95, 1.3, 1.65, 2.0, 2.3) if key == 'flap' else (3.0, 3.4, 3.8, 4.2, 4.6, 4.95))], T, C, .77, .995, r=.0016, n=8)
            ax = np.array([S[e][0] - S[a][0], y(e) - y(a), S[e][2] - S[a][2]]); c.parts[key + nm] = (q, org, ax / np.linalg.norm(ax) * sd)
        if f0: ribs(D, S, [sd * v for v in (.62, 1.45, 2.6, 3.5, 4.3, 5.2)], T, C, .004, .735); [D.revolve([(.045, 0), (.045, .004), (.03, .008), (0, .008)], SPAR, 18, 'z', (sd * 1.0, .02, zw + .118)), D.box((sd * 1.0, .02, zw + .128), (.05, .012, .008), GUN)]; [D.box((sd * x, .57, zw - .045 + .012 * x), (.022, .22, .045), PAINT, .008, 2) for x in (.95, 2.2)]
        for y0, y1, r in ((-.30, -.30, .036), (.35, .32, .030)):                              # struts with fittings
            a, e = np.array([sd * .575, y0, g - .47]), np.array([sd * 2.55, y1, zw - .035]); wdir = (e - a) / np.linalg.norm(e - a); O = oval(n(20, 10, 6), 2.) * [r * .42, r * 1.55]; up = np.array([0, 1., 0]); sidev = np.cross(wdir, up); D.merge((lambda b_: (loft(b_, [p + np.outer(O[:, 0] * s_, sidev) + np.outer(O[:, 1] * s_, up) for p, s_ in ((a, 1.25), (a + wdir * .10, 1.), (e - wdir * .10, 1.), (e, 1.25))], PAINT), b_)[1])(Builder())); f0 and nut(D, a + [sd * .02, 0, 0], (sd, 0, 0), .018, .012, SPAR)
        # main gear: spring leg, brake, step
        q = [((sd * .34, .06, .80), .085, .022), ((sd * .62, .09, .64), .075, .020), ((sd * .92, .12, .43), .060, .017), ((sd * 1.03, .12, .315), .055, .017)]; P = catmull(np.array([p for p, _, _ in q]), n(5, 3, 1)); w_ = np.linspace(0, 1, len(P)); D.merge((lambda b_: (loft(b_, [np.array([p + np.array([sd * .55 * v * .0, u, 0]) + np.array([sd * .45, 0, .89]) * v for u, v in oval(n(14, 8, 6), 5.) * [.085 - .03 * t, .021 - .004 * t]]) for p, t in zip(P, w_)], PAINT), b_)[1])(Builder())); D.tube([(sd * 1.02, .12, .30), (sd * 1.15, .12, .30)], .028, SPAR, n(12, 6, 4))
        if lod < 2: D.revolve([(.115, 1.048), (.115, 1.056), (.05, 1.058)], INOX, n(26, 12), 'x', (0, .12, .30)) if sd > 0 else D.revolve([(.115, -1.048), (.115, -1.056), (.05, -1.058)], INOX, n(26, 12), 'x', (0, .12, .30)); D.box((sd * 1.05, .02, .325), (.05, .055, .085), GUN, .008 if f0 else 0, 2)
        D.sphere((5.705 * sd, .10, zw + .142), (.030, .085, .028), RED if sd > 0 else GRN, n(8, 5, 4), n(14, 8, 5))
        pipe(D, [(sd * .27, -2.0, g - .47), (sd * .30, -1.88, g - .60), (sd * .31, -1.62, g - .655), (sd * .31, -1.38, g - .67)], [.03, .036, .036, .034], TITAN, n(14, 7, 4), n(5, 3, 1))
        if lod < 2: kit.handle(c, .16, 1.42, .11, INOX) if sd > 0 else None; [c.patch('x', [(-2.05 + i * .10, 1.135), (-2.00 + i * .10, 1.135), (-1.97 + i * .10, 1.235), (-2.02 + i * .10, 1.235)], BLK, off=.002, thick=.004, sgn=sd, nu=2, nv=4) for i in range(5)]
        kit.lettering(c, 'PP-VSL', 2.35, 1.545, sd, .19, INK, .003, axis='x', wrap=True); kit.lettering(c, 'ANDORINHA 180', -1.80, 1.485 if 0 else 1.375, sd, .062, INK, .003, 'righteous-latin-400', axis='x', wrap=True)
    D.tube([(3.1, -.60, zw - .02), (3.1, -.66, zw - .12), (3.1, -.92, zw - .125)], .009, INOX, n(8, 4, 3)); lens(D, (3.75, -.588, zw + .068), (0, -1, -.06), .044, HEAD, INOX, n(24, 10, 6), .25, .05, 0)
    # nose gear
    oleo(D, (0, -2.0, g - .46), (0, -2.05, .56), .046, n(14, 8, 5), lod); [D.tube([(sd * .015, -2.05, .575), (sd * .115, -2.05, .555), (sd * .125, -2.05, .40), (sd * .118, -2.05, .245)], .019, SPAR, n(10, 6, 4)) for sd in (1, -1)]; D.tube([(-.13, -2.05, .26), (.13, -2.05, .26)], .016, INOX, n(8, 5, 4)); lod < 2 and guard(D, -2.05, .26, .295, 25, 155, .085, PAINT, n(16, 8), 4, .02, .008, .1)
    # tail
    zt = g + .22; kh = n(14, 8, 5); su = n(3, 2, 1); H = lambda sd: [(0, 3.92, zt, .98, -1), (.85 * sd, 4.05, zt, .84, -1), (1.60 * sd, 4.24, zt, .62, -1), (1.76 * sd, 4.33, zt, .48, -1), (1.82 * sd, 4.43, zt, .30, -1)]; [wing(D, H(sd), PAINT, 0, .56, .09, 0, kh, sub=su) for sd in (1, -1)]; q = Builder(); [wing(q, [(.03 * sd, *H(sd)[0][1:])] + H(sd)[1:], PAINT2, .572, 1, .09, 0, n(9, 6, 4), sub=su) for sd in (1, -1)]; c.parts['elev'] = (q, np.array([0, 3.92 + .58 * .98, zt]), np.array([1., 0, 0]))
    V = [(g + .20, 3.30, 0, 1.52, 0), (g + .55, 3.72, 0, 1.16, 0), (g + 1.25, 4.18, 0, .80, 0), (g + 1.48, 4.36, 0, .62, 0), (g + 1.60, 4.52, 0, .42, 0)]; wing(D, V, PAINT, 0, .60, .09, 0, kh, vert=True, sub=su, matfn=lambda i: PAINT2 if i >= 2 else PAINT); D.merge((lambda b_: (wing(b_, [(g + .30, 2.55, 0, 1.1, 0), (g + .56, 3.05, 0, .82, 0), (g + .72, 3.62, 0, .40, 0)], PAINT, 0, 1, .045, 0, n(10, 6, 4), vert=True, sub=su), b_)[1])(Builder()))
    q = Builder(); org = np.array([0, 3.30 + .61 * 1.52, g + .35]); wing(q, [(g + .12, 3.25, 0, 1.55, 0)] + V[1:], PAINT, .612, 1, .09, 0, n(9, 6, 4), vert=True, sub=su, matfn=lambda i: PAINT2 if i >= 2 else PAINT); ax = np.array([0, (V[3][1] + .61 * V[3][3]) - org[1], V[3][0] - org[2]]); c.parts['rudder'] = (q, org, ax / np.linalg.norm(ax))
    D.sphere((0, 4.72, g + 1.62), (.018, .05, .02), STROBE, n(7, 5, 3), n(10, 6, 4)); f0 and [text(D, 'ASA', .16, INK, facing((sd * .046, 4.42, g + .98), (sd, 0, 0)), 'righteous-latin-400', 2) for sd in (1, -1) if 0]
    # propeller
    q = Builder(); q.revolve([(0, -.345), (.045, -.335), (.095, -.285), (.140, -.19), (.170, -.08), (.183, .0), (.183, .035), (0, .035)], CHROME, n(36, 16, 8), 'y')
    for i in range(3): e = Builder(); wing(e, [(.11, -.045, 0, .085, 58), (.20, -.065, 0, .115, 48), (.38, -.085, 0, .160, 36), (.62, -.080, 0, .158, 25), (.82, -.066, 0, .130, 19), (.94, -.050, 0, .092, 16), (.985, -.030, 0, .045, 15)], BLADE, 0, 1, .10, .02, n(12, 7, 5), matfn=lambda j: TIP if j >= 4 else BLADE, sub=n(2, 1, 1)); q.merge(e, Ry4(TAU * i / 3))
    p0 = np.array([0, -2.72, g - .02]); w = Builder(); w.merge(q, M4(None, p0)); c.parts['prop'] = (w, p0, np.array([0, 1., 0]))
    # cabin
    if lod < 2:
        I = Builder(); fus(I, [(y_, z_, hw, min(ht, .80), hb, e) for y_, z_, hw, ht, hb, e in shrink(st, .030, -1.22, 1.46)], LIN, n(48, 24), dens=n(.09, .25), matfn=lambda y, a: PANEL if y < -.86 else LIN); IN = lining(I, win.values(), c, LIN); frames(c, IN, win.values(), SEAM); IN.poly(np.array([(-.52, -1.2, .815), (.52, -1.2, .815), (.52, 1.44, .815), (-.52, 1.44, .815)]), CARPET); c.lining = IN; [p.rim(c, .009, SEAM, .0005, n=n(6, 3)) for p in win.values()]
        slab(D, chaikin([(-1.12, 1.62), (-1.10, 1.72), (-.98, 1.745), (-.86, 1.735), (-.845, 1.705), (-.90, 1.69), (-.90, 1.62)], n(1, 0)), -.41, .41, PANEL, .008 if f0 else 0); slab(D, [(-1.10, 1.32), (-1.10, 1.66), (-.915, 1.66), (-.935, 1.38), (-.99, 1.32)], -.50, .50, PANEL, .008 if f0 else 0)
        for sd in (1, -1):
            for y in (-.24, .70): q = Builder(); kit.seat_shape(q, 0, 0, 0, .44, 13., LEATHER, LEA2, lod=lod, tall=.58); D.merge(q, M4(None, (sd * .27, y, .840)))
            D.tube([(sd * .27, -.92, 1.52), (sd * .27, -.735, 1.50)], .013, INOX, n(8, 4)); pipe(D, [(sd * .27 - .13, -.70, 1.575), (sd * .27 - .125, -.725, 1.515), (sd * .27 - .05, -.735, 1.490), (sd * .27 + .05, -.735, 1.490), (sd * .27 + .125, -.725, 1.515), (sd * .27 + .13, -.70, 1.575)], .013, BLK, n(9, 5), 3)
        if f0:
            for sd in (1, -1): [kit.dial(D, facing((sd * .27 + x, -.922, z), (0, 1, .10)), .036, v) for x, z, v in ((-.085, 1.645, .3), (0, 1.645, .5), (.085, 1.645, .7), (-.085, 1.56, .4), (0, 1.56, .6), (.085, 1.56, .2))]
            for i, h in enumerate((.055, .045, .045)): D.box((0, -.920, 1.675 - i * .065), (.13, .012, h), BLK, .004, 1); D.box((-.01, -.9135, 1.675 - i * .065), (.08, .003, h * .45), Mat('58c7c1', .4, 0, 'lamp'))
            for x, cl in ((-.05, BLK), (0, Mat('c33b2e', .4)), (.05, Mat('2b6cb0', .4))): D.tube([(x, -.92, 1.44), (x, -.85, 1.435)], .006, INOX, 6); D.sphere((x, -.842, 1.434), (.017, .012, .017), cl, 7, 12)
            D.box((0, -.985, 1.80), (.05, .04, .05), BLK, .012, 2)
    pipe(D, [(-.02, .10, zw + .13), (-.02, .16, zw + .30), (-.02, .34, zw + .55)], [.007, .005, .003], GUN, n(6, 4, 3), 3); wing(D, [(zw + .10, .62, .14, .16, 0), (zw + .26, .70, .14, .09, 0)], PAINT, 0, 1, .10, 0, n(8, 5, 4), vert=True); q = Builder(); q.revolve([(.040, 0), (.040, .02), (.033, .045), (.018, .06), (0, .064)], RED, n(18, 9, 5), 'z'); D.merge(q, M4(None, (0, 1.10, g + .885)))
    c.x.update(H=2.9, wr=.30, ww=.20, wheel='steel', wheels=[[0, -2.05, .26], [1.14, .12, .30], [-1.14, .12, .30]], wheelr=[.26, .30, .30], seat=[.27, -.24, g - .30], hands=[[.40, -.712, 1.545], [.14, -.712, 1.545]], grip='manche', mass=1050, engine=[0, -2.2, g], span=11.4, prop=[0, -2.72, g - .02], propr=.98); return c


def Ry4(a): return M4(Ry(a), (0, 0, 0))


# ------------------------------------------------------------------ jet
def carcara(lod=0):
    """Carcara: light twin-tail jet with a two-seat bubble canopy."""
    g = 1.35; line = lambda ax, *p, s=1, sm=False: dict(axis=ax, pts=list(p), n=30, sgn=s, smooth=sm)
    c = Craft(lod, 9.4, 7.8, crease_angle=34, budget={1: 14000, 2: 3200}, soft=(.12, .001, .006, 50., .06, 100), gaps=[line('x', (y, 1.02), (y, 1.64)) for y in (-3.62, -2.96, 2.55, 3.35)] + [line('z', (-.40, y), (.40, y)) for y in (.55, 1.75, 2.55)] + [line('x', (-2.8, 1.12), (-2.8, 1.30), (-2.1, 1.30), (-2.1, 1.12)), line('z', (-.13, .70), (-.13, 1.60), (.13, 1.60), (.13, .70), (-.13, .70)), line('x', (1.95, 1.22), (2.4, 1.22), (2.4, 1.48), (1.95, 1.48), (1.95, 1.22))]); D, n, f0 = c.D, c.pick, lod == 0
    st = [(-5.0, g - .10, .012, .012, .012, 2), (-4.9, g - .098, .055, .048, .048, 2.05), (-4.6, g - .08, .16, .13, .14, 2.2), (-3.8, g - .04, .33, .27, .28, 2.3), (-2.9, g, .46, .40, .40, 2.4), (-1.8, g + .02, .56, .50, .50, 2.6), (-.4, g + .02, .62, .52, .55, 2.9), (1.2, g + .02, .62, .46, .54, 3), (2.6, g + .04, .55, .40, .44, 2.8), (3.8, g + .06, .42, .34, .34, 2.4), (4.20, g + .06, .345, .305, .305, 2.1)]
    DKG = Mat('1a1b1f', .4); mf = lambda y, a: DKG if y > 3.75 else ORANGE if y < -3.72 else PAINT2 if 207 < a < 333 else PAINT
    fus(c.B, st, PAINT, n(72, 36, 18), matfn=mf, dens=n(.07, .2, .6)); kit.solid_pos(c.B)
    for sd in (1, -1):                                                                  # intake trunks, open at the front
        O = oval(n(40, 20, 10), 4.5); q = Builder(); loft(q, [np.c_[sd * (cx + O[:, 0] * w), np.full(len(O), y) + sk * O[:, 1], z + O[:, 1] * h] for y, cx, z, w, h, sk in ((-1.62, .655, g + .02, .205, .295, .10), (-1.58, .655, g + .02, .222, .315, .10), (-1.1, .650, g + .02, .228, .335, .03), (-.2, .640, g + .02, .222, .335, 0), (.8, .600, g + .02, .200, .305, 0), (1.7, .480, g + .02, .150, .230, 0), (2.4, .36, g + .02, .06, .11, 0))], PAINT, mf=None); c.B.merge(kit.solid_pos(q)); q = Builder(); loft(q, [np.c_[sd * (cx + O[:, 0] * w), np.full(len(O), y) + sk * O[:, 1], z + O[:, 1] * h] for y, cx, z, w, h, sk in ((-1.70, .665, g + .02, .182, .277, .10), (-1.5, .66, g + .02, .185, .275, .10), (-1.0, .62, g + .02, .150, .225, .05), (-.72, .60, g + .02, .11, .17, 0))], BLK); c.cuts.append(kit.solid_pos(q))
    q = Builder(); tubm = Mat('2a2d31', .8); stack(q, [(1.02, .24, -2.95, -.52, .08, .08), (1.10, .27, -3.0, -.48, .10, .10), (1.5, .29, -3.02, -.46, .12, .12), (2.4, .29, -3.02, -.46, .12, .12)], tubm, n(5, 3, 1)); c.cuts.append(kit.solid_pos(q)); c.skin()
    # canopy
    CN = [(-3.36, g + .285, .05, .03, .06, 2.2), (-3.22, g + .30, .165, .125, .10, 2.2), (-2.95, g + .32, .28, .28, .14, 2.3), (-2.3, g + .38, .355, .455, .16, 2.35), (-1.5, g + .42, .37, .475, .16, 2.35), (-.8, g + .42, .31, .33, .16, 2.3), (-.42, g + .42, .215, .19, .14, 2.2), (-.18, g + .42, .10, .09, .10, 2.2)]; fr = lambda y: (-2.99 < y < -2.88) or (-1.49 < y < -1.39) or y > -.46 or y < -3.30; ys = n(.055, .14, .5)
    q = Builder(); G = fus(q, CN, GLASS, n(48, 24, 12), dens=ys, caps=(False, False), matfn=lambda y, a: PAINT if y > -.46 or y < -3.30 else None if 187 < a < 353 else GLASS); D.merge(q)
    if lod < 2:
        cv = [pchip(np.asarray(CN)[:, [0, k]], np.array([-2.94, -1.44, -.46])) for k in range(1, 6)]
        for i in range(3): R = sect((-2.94, -1.44, -.46)[i], *[v[i] for v in cv], m=n(48, 24)); D.tube([p for p, a in zip(R, np.arange(len(R)) * 360 / len(R)) if a <= 180], (.019, .024, .024)[i], GUN, n(8, 5))
        yy = np.linspace(-3.30, -.42, n(40, 16)); cv = [pchip(np.asarray(CN)[:, [0, k]], yy) for k in range(1, 4)]; [D.tube(np.c_[sd * cv[1], yy, cv[0]], .020, GUN, n(8, 5)) for sd in (1, -1)]
        # cockpit: ejection seats, panels, stick, throttle, head-up display
        for i, (y, z) in enumerate(((-2.05, g - .235), (-1.0, g - .155))):
            q = Builder(); cushion(q, .42, .42, .10, Mat('4a5240', .85), M4(None, (0, -.02, .06)), .04, n(4, 2)); q.box((0, .02, .0), (.44, .50, .14), GUN, .02 if f0 else 0, 2); bk = Builder(); cushion(bk, .38, .60, .08, Mat('4a5240', .85), None, .04, n(4, 2)); bk.box((0, .05, -.05), (.46, .90, .09), GUN, .02 if f0 else 0, 2); bk.box((0, .44, .03), (.34, .19, .13), Mat('27292c', .7), .03 if f0 else 0, 3); q.merge(bk, M4(Rx(math.radians(75)), (0, .24, .42)))
            if f0: [q.tube([(sd * .10, .28, .72), (sd * .12, .13, .52), (sd * .11, .10, .30), (sd * .05, .02, .175)], .016, HARN, 6) for sd in (1, -1)]; pipe(q, [(-.05, -.22, .15), (-.05, -.235, .20), (.05, -.235, .20), (.05, -.22, .15)], .009, TIP, 7, 3)
            D.merge(q, M4(None, (0, y, z))); yp = y - .66; zp = z + .50; slab(D, chaikin([(yp - .20, zp - .34), (yp - .20, zp + .02), (yp - .02, zp + .115), (yp + .055, zp + .10), (yp + .045, zp + .07), (yp + .0, zp + .05), (yp - .02, zp - .34)], n(1, 0)), -.245, .245, PANEL, .010 if f0 else 0); pipe(D, [(0, y - .33, z + .02), (0, y - .34, z + .18), (0, y - .31, z + .30)], [.012, .012, .02], BLK, n(8, 5), 3); D.box((.225, y - .25, z + .25), (.05, .22, .04), GUN, .01 if f0 else 0); D.tube([(.215, y - .27, z + .27), (.205, y - .29, z + .34)], .014, BLK, n(8, 4))
            if f0: [(D.box((x, yp + .004, zp - .055), (.13, .012, .13), BLK, .006, 1), D.box((x, yp + .0115, zp - .055), (.105, .003, .105), Mat(('2f8f5b', '2f8fa3')[j], .3, 0, 'lamp'))) for j, x in enumerate((-.145, .145))]; [kit.dial(D, facing((0, yp + .006, zp + e), (0, 1, .05)), .032, .4) for e in (-.02, -.10)]
        D.box((0, -2.80, g + .435), (.14, .10, .05), PANEL, .012 if f0 else 0, 2); D.merge((lambda b_: (b_.poly(np.c_[rr(.17, .15, .03, 3), np.zeros(16)], GLASS), b_)[1])(Builder()), M4(Rx(math.radians(58)), (0, -2.76, g + .52)))
    # wings, tail
    k = n(14, 8, 5)
    for sd, nm in ((1, 'L'), (-1, 'R')):
        S = [(.55 * sd, -.75, g - .06, 3.0, 0), (1.6 * sd, .55, g - .06, 2.15, 0), (3.5 * sd, 2.05, g - .02, 1.05, -1), (3.72 * sd, 2.25, g - .015, .86, -1), (3.86 * sd, 2.48, g - .01, .58, -1)]; tp = lambda i: ORANGE if i >= 2 else PAINT; wing(D, S, PAINT, 0, .76, .06, .01, k, matfn=tp); y = lambda j: S[j][1] + .765 * S[j][3]; org = np.array([S[1][0], y(1), S[1][2]]); wing(D, S[:2], PAINT, .765, 1, .06, .01, n(8, 5, 4)); wing(D, S[2:], ORANGE, .765, 1, .06, .01, n(8, 5, 4)); q = Builder(); wing(q, [(S[1][0] + .02 * sd, *S[1][1:]), (S[2][0] - .02 * sd, *S[2][1:])], PAINT2, .770, 1, .06, .01, n(8, 5, 4)); ax = np.array([S[2][0] - S[1][0], y(2) - y(1), S[2][2] - S[1][2]]); c.parts['ail' + nm] = (q, org, ax / np.linalg.norm(ax) * sd)
        wing(D, [(.40 * sd, -2.72, g + .285, 3.1, 0), (.62 * sd, -2.02, g + .290, 2.45, 0), (.80 * sd, -1.22, g + .285, 1.70, 0), (.885 * sd, -.42, g + .275, .85, 0)], PAINT, 0, 1, .026, .0, n(12, 7, 4), sub=n(4, 2, 1))
        if f0: ribs(D, S, [sd * v for v in (1.05, 1.6, 2.2, 2.85, 3.5)], .06, .01, .01, .755); [D.tube([(sd * a, ya, g - .055 + .075 * hh), (sd * b_, yb, g - .035 + .05 * hh)], .002, SEAM, 4) for a, ya, b_, yb, hh in ((.9, .30, 3.4, 2.22, .62), ) if 0]
        e = Builder(); F = [(0, 2.55, 0, 1.75, 0), (.75, 3.15, 0, 1.20, 0), (1.32, 3.62, 0, .80, 0), (1.42, 3.74, 0, .64, 0)]; wing(e, F, PAINT, 0, .72, .06, 0, k, vert=True, matfn=lambda i: ORANGE if i >= 1 else PAINT); wing(e, [(.06, *F[0][1:])] + F[1:], PAINT, .735, 1, .06, 0, n(8, 5, 4), vert=True, matfn=lambda i: ORANGE if i >= 1 else PAINT)
        if f0: text(e, '07', .30, WHITE, facing((sd * .052, 3.45, .36), (sd, 0, 0)), 'barlow-condensed-latin-700', 2); text(e, '07', .30, WHITE, facing((-sd * .052, 3.45, .36), (-sd, 0, 0)), 'barlow-condensed-latin-700', 2)
        D.merge(e, M4(Ry(.30 * sd), (.52 * sd, 0, g + .22))); D.sphere((3.875 * sd, 2.78, g - .01), (.030, .13, .024), RED if sd > 0 else GRN, n(8, 5, 4), n(12, 7, 5))
        # main gear with doors
        oleo(D, (sd * .62, .72, g - .38), (sd * .845, .80, .30), .055, n(14, 8, 5), lod); D.tube([(sd * .83, .80, .29), (sd * .99, .80, .29)], .028, INOX, n(10, 6, 4)); D.box((sd * .47, .78, g - .70), (.018, .72, .36), PAINT2, .008 if f0 else 0, 2, rot=Ry(sd * .12)); D.box((sd * .66, .78, g - .505), (.34, .66, .012), BLK); f0 and D.tube([(sd * .64, .42, g - .42), (sd * .77, .76, .56)], .018, GUN, 8)
        kit.lettering(c, 'CARCARÁ', -2.45, 1.215, sd, .095, WHITE, .003, 'righteous-latin-400', axis='x', wrap=True); kit.lettering(c, 'TV-07', 3.05, 1.42, sd, .12, WHITE, .003, axis='x', wrap=True)
        if f0: [c.patch('x', [(-3.52 + i * .07, 1.50), (-3.49 + i * .07, 1.50), (-3.47 + i * .07, 1.57), (-3.50 + i * .07, 1.57)], BLK, off=.002, thick=.003, sgn=sd, nu=2, nv=3) for i in range(4)]
    org = np.array([0, 3.75, g + .02]); q = Builder(); [wing(q, [(.38 * sd, 3.15, g + .02, 1.15, 0), (1.80 * sd, 3.86, g + .02, .66, 0), (1.95 * sd, 3.98, g + .02, .50, 0)], PAINT, 0, 1, .055, 0, k, matfn=lambda i: ORANGE if i else PAINT) for sd in (1, -1)]; c.parts['elev'] = (q, org, np.array([1., 0, 0]))
    # nozzle: outer petals, inner petals, burner
    zc = g + .06; a = np.arange(n(24, 12, 12)) * TAU / n(24, 12, 12); D.revolve([(.335, 4.12), (.345, 4.18), (.325, 4.30), (.285, 4.44), (.272, 4.445), (.262, 4.40), (.245, 4.10), (.225, 3.90), (0, 3.89)], TITAN, n(48, 24, 12), 'y', (0, 0, zc)); f0 and [D.box((.316 * math.cos(t), 4.31, zc + .316 * math.sin(t)), (.012, .24, .010), DKG, .003, 1, rot=Ry(-t + math.pi / 2)) for t in a]; D.revolve([(.215, 3.93), (.0, 3.925)], Mat('ff7a20', .5, 0, 'flame'), n(28, 14, 8), 'y', (0, 0, zc)); f0 and [D.revolve([(r_, 3.98), (r_ + .012, 3.99), (r_, 4.0), (r_ - .012, 3.99), (r_, 3.98)], GUN, 32, 'y', (0, 0, zc)) for r_ in (.16, .09)]
    # nose gear, probe, aerials, lights
    oleo(D, (0, -3.12, g - .30), (0, -3.24, .40), .046, n(14, 8, 5), lod, -1); [D.tube([(sd * .01, -3.24, .43), (sd * .112, -3.25, .40), (sd * .115, -3.25, .235)], .018, SPAR, n(10, 6, 4)) for sd in (1, -1)]; D.tube([(-.125, -3.25, .24), (.125, -3.25, .24)], .015, INOX, n(8, 5, 4)); [D.box((sd * .19, -3.05, g - .53), (.014, .62, .26), PAINT2, .006 if f0 else 0, 2, rot=Ry(sd * .10)) for sd in (1, -1)]; D.box((0, -3.05, g - .392), (.30, .60, .012), BLK); lens(D, (0, -3.30, .60), (0, -1, 0), .042, HEAD, GUN, n(20, 9, 6)); pipe(D, [(0, -4.96, g - .10), (0, -5.10, g - .10), (0, -5.30, g - .10)], [.014, .010, .006], INOX, n(8, 5, 4), 1); wing(D, [(g + .48, .30, 0, .22, 0), (g + .66, .42, 0, .12, 0)], PAINT, 0, 1, .09, 0, n(8, 5, 4), vert=True); q = Builder(); q.revolve([(.040, 0), (.038, .02), (.02, .04), (0, .044)], RED, n(16, 8, 5), 'z'); D.merge(q, M4(None, (0, 1.95, g + .455)))
    c.x.update(H=2.95, wr=.28, ww=.20, wheel='steel', wheels=[[0, -3.25, .24], [.98, .80, .29], [-.98, .80, .29]], wheelr=[.24, .29, .29], seat=[0, -2.07, g - .06], hands=[[.21, -2.332, g + .070], [0, -2.372, g + .035]], grip='palanca', mass=2300, engine=[0, 3.9, g], span=7.8, jet=[0, 4.35, g + .06]); return c


# ------------------------------------------------------------------ regional airliner
def tuiuiu(lod=0):
    """Tuiuiu 72: low-wing regional airliner with two turbofans, in the colours of JACI Linhas Aereas."""
    zc = 3.05; line = lambda ax, *p, s=1, sm=False: dict(axis=ax, pts=list(p), n=30, sgn=s, smooth=sm); m = (30, 16, 9)[min(lod, 2)]; W = lambda pts, ax='x', sg=1, r=.07, both=True, cv=2: Pocket(pts, sg, r, .014, both, SEAM, m, ax, .985, None, GLASS, cv)
    win = dict(f=W([(-12.74, 3.10), (-12.09, 3.25), (-12.09, 3.63), (-12.46, 3.40)], r=.04), s=W([(-12.02, 3.27), (-11.47, 3.36), (-11.47, 3.79), (-12.02, 3.66)], r=.04), t=W([(-11.40, 3.37), (-10.93, 3.45), (-11.01, 3.81), (-11.40, 3.80)]))
    door = lambda y0, y1, z0, z1: line('x', (y0 + .10, z0), (y1 - .10, z0), (y1, z0 + .10), (y1, z1 - .16), (y1 - .16, z1), (y0 + .16, z1), (y0, z1 - .16), (y0, z0 + .10), (y0 + .10, z0))
    c = Craft(lod, 27.4, 26., crease_angle=34, budget={1: 15000, 2: 3400}, soft=(.12, .001, .010, 50., .06, 100), windows=win, gaps=[door(-9.85, -8.95, 2.12, 4.02), door(7.05, 7.85, 2.20, 3.96), line('x', (-1.0, 2.75), (-1.0, 3.72), (-.45, 3.72), (-.45, 2.75), (-1.0, 2.75)), line('x', (-5.6, 1.78), (-4.2, 1.78), (-4.2, 2.42), (-5.6, 2.42), (-5.6, 1.78)), line('x', (4.6, 1.80), (5.8, 1.86), (5.8, 2.46), (4.6, 2.42), (4.6, 1.80))]); D, n, f0 = c.D, c.pick, lod == 0
    st = [(-13.30, 2.70, .05, .05, .05, 2), (-13.22, 2.70, .20, .19, .19, 2), (-13.0, 2.72, .42, .39, .40, 2), (-12.6, 2.76, .68, .66, .66, 2), (-12.0, 2.84, .95, .98, .93, 2.05), (-11.2, 2.93, 1.18, 1.27, 1.22, 2.1), (-10.2, 3.0, 1.36, 1.47, 1.42, 2.1), (-9.0, zc, 1.45, 1.55, 1.52, 2.12), (-6, zc, 1.46, 1.56, 1.53, 2.12), (5.2, zc, 1.46, 1.56, 1.53, 2.12), (7.6, 3.13, 1.39, 1.48, 1.37, 2.1), (9.8, 3.38, 1.13, 1.23, 1.06, 2.1), (11.8, 3.70, .74, .86, .72, 2.05), (13.2, 3.95, .37, .46, .38, 2), (13.9, 4.05, .13, .17, .15, 2)]
    GREY = Mat('b9bec3', .4); SUN = Mat('f2b63c', .4); DKW = Mat('0d141a', .06, .1); FRAME = Mat('d9dcde', .35, .4); FAN = Mat('4a4f55', .3, .85)

    def mf(y, a):
        s = a if 90 <= a <= 270 else (180 - a) % 360                                         # 180 = middle of the flank, 270 = belly
        if y > 7.95: return PAINT2
        if y > 7.30: return SUN
        return GREY if s > 222 else PAINT2 if s > 216 else PAINT
    def slant(P): P = P.copy(); w = np.clip((P[..., 1] - 4.8) / 2.0, 0, 1) * np.clip((11.5 - P[..., 1]) / 2.5, 0, 1); P[..., 1] += w * .62 * (P[..., 2] - 3.1); return P                 # rings lean back, so that the stripes do too
    fus(c.B, st, PAINT, n(76, 38, 18), matfn=mf, dens=n(.16, .45, 1.0), warp=slant); kit.solid_pos(c.B); c.skin()
    # cabin windows, doors with their little panes, handles
    ys = [-8.45 + i * .60 for i in range(26)]
    for sd in (1, -1):
        for y in ys:
            if -.80 < y < -.62 and lod == 0: pass
            o = rr(.25, .36, .11, n(4, 2, 1), y, 3.50); lod < 2 and c.patch('x', o * 1. + (o - [y, 3.50]) * .22, FRAME, off=.001, thick=.006, sgn=sd, nu=n(4, 2), nv=n(5, 2)); c.patch('x', o, DKW, off=.007, thick=.002, sgn=sd, nu=n(4, 2, 1), nv=n(5, 2, 1))
        if lod < 2: [c.patch('x', rr(.16, .24, .06, 3, y, 3.52), DKW, off=.004, thick=.003, sgn=sd, nu=3, nv=3) for y in (-9.40, 7.45)]; [kit.handle(c, y, 3.02, .16, GUN) for y in (-9.12, 7.22) if sd > 0]
        lod < 2 and kit.lettering(c, 'TUIUIÚ 72', -10.75, 2.55, sd, .15, INK, .003, axis='x', wrap=True)
    # wings: flaps and ailerons are nodes of their own
    k = n(18, 9, 6); T, C = .125, .02
    for sd, nm in ((1, 'L'), (-1, 'R')):
        S = [(0, -2.55, 1.98, 4.9, 2), (1.40 * sd, -2.35, 2.02, 4.55, 2), (4.2 * sd, -1.00, 2.20, 3.10, 1.4), (8.4 * sd, .62, 2.52, 2.15, .4), (11.6 * sd, 1.86, 2.78, 1.45, -.4), (12.2 * sd, 2.12, 2.85, 1.24, -.5)]
        wing(D, S, PAINT, 0, .74, T, C, k, matfn=lambda i: GREY); wing(D, S[:2], GREY, .745, 1, T, C, n(9, 6, 4)); wing(D, S[4:], GREY, .745, 1, T, C, n(9, 6, 4)); wing(D, [(S[-1][2] - .02, 2.10, 12.2 * sd, 1.26, 0), (3.5, 2.62, 12.55 * sd, .86, 0), (4.25, 3.20, 12.78 * sd, .48, 0)], PAINT2, 0, 1, .08, 0, n(12, 7, 4), vert=True, sub=n(3, 1, 1), matfn=lambda i: SUN if i == 0 else PAINT2)
        for key, a, e in (('flap', 1, 3), ('ail', 3, 4)):
            q = Builder(); y = lambda j: S[j][1] + .745 * S[j][3]; org = np.array([S[a][0], y(a), S[a][2] + .02]); sec = [S[j] for j in range(a, e + 1)]; sec[0] = (sec[0][0] + .03 * sd, *sec[0][1:]); sec[-1] = (sec[-1][0] - .03 * sd, *sec[-1][1:]); wing(q, sec, GREY, .752, 1, T, C, n(10, 6, 4)); ax = np.array([S[e][0] - S[a][0], y(e) - y(a), S[e][2] - S[a][2]]); c.parts[key + nm] = (q, org, ax / np.linalg.norm(ax) * sd)
        if f0: ribs(D, S, [sd * v for v in (2.2, 3.2, 4.2, 5.6, 7.0, 8.4, 9.8, 11.0)], T, C, .004, .735, r=.0045)
        if lod < 2: [beam(D, [((sd * x, y, z - .18), .05, .05), ((sd * x, y + .6, z - .24), .09, .10), ((sd * x, y + 1.45, z - .16), .05, .06), ((sd * x, y + 1.9, z - .06), .02, .02)], GREY, n(10, 6)) for x, y, z in ((3.1, .55, 2.12), (5.9, .85, 2.32), (7.6, 1.15, 2.45))]
        # turbofan under the wing: cowl, intake, fan, cone, pylon
        X, Z, Y = 4.35 * sd, 1.50, -3.55; nn = n(48, 24, 12); P_ = [(.60, .62), (.595, .10), (.625, .00), (.68, -.035), (.745, .02), (.80, .22), (.835, .70), (.83, 1.35), (.76, 2.05), (.66, 2.62), (.63, 2.64), (.60, 2.40)]; D.revolve([(r, y_) for r, y_ in P_], PAINT, nn, 'y', (X, Y, Z)); D.revolve([(.60, .62), (0, .60)], Mat('121417', .7), nn, 'y', (X, Y, Z)); D.revolve([(.832, .72), (.840, .73), (.840, .92), (.832, .93)], PAINT2, nn, 'y', (X, Y, Z)); D.revolve([(.60, 2.38), (.46, 2.36), (.44, 2.95), (.36, 3.25), (.33, 3.25), (.30, 2.9)], TITAN, nn, 'y', (X, Y, Z)); D.revolve([(.30, 2.75), (.20, 3.20), (.04, 3.62), (0, 3.64)], TITAN, n(28, 14, 8), 'y', (X, Y, Z)); D.revolve([(.735, .0), (.695, -.034), (.64, -.012), (.615, .05)], INOX, nn, 'y', (X, Y, Z + .0005))
        D.revolve([(0, .16), (.05, .20), (.13, .36), (.17, .52), (.17, .60)], Mat('1b1d20', .35), n(28, 14, 8), 'y', (X, Y, Z))
        if lod < 2:
            for i in range(n(20, 10)): t = TAU * i / n(20, 10); e = Builder(); e.grid(np.array([[(r * math.cos(a0) - s_ * math.sin(a0), .50 + .10 * s_ / .10 * math.cos(tw), r * math.sin(a0) + s_ * math.cos(a0)) for s_ in (-.075 - .05 * r, .075 + .05 * r)] for r, tw, a0 in ((.16, .4, t), (.38, .7, t + .06), (.590, .95, t + .10))]), FAN); D.merge(e, M4(None, (X, Y, Z))); q = Builder()
        slab_ = [(Y + .55, Z + .80), (Y + 2.2, Z + .66), (Y + 3.3, 2.05), (Y + 3.4, 2.22), (Y + 1.6, 2.28)]; slab(D, slab_, X - .10, X + .10, GREY, .02 if f0 else 0)
        D.sphere((12.24 * sd, 2.30, 2.87), (.04, .16, .05), RED if sd > 0 else GRN, n(8, 5, 4), n(12, 7, 5)); lens(D, (sd * 1.62, -1.98, 2.06), (0, -1, -.05), .13, HEAD, INOX, n(24, 10, 6), .2, .05, 0)
        # main gear: leg, brace, two wheels' axle, doors
        gear = Builder()
        oleo(gear, (sd * 2.35, 1.05, 2.0), (sd * 2.35, 1.15, .52), .12, n(16, 8, 5), lod); gear.tube([(sd * 2.02, 1.15, .50), (sd * 2.68, 1.15, .50)], .07, INOX, n(10, 6, 4)); beam(gear, [((sd * 1.45, 1.05, 1.95), .05, .05), ((sd * 2.28, 1.1, 1.05), .04, .04)], GUN, n(8, 5, 4)); gear.box((sd * 2.52, .98, 1.45), (.03, .62, .95), PAINT, .012 if f0 else 0, 2)
        gear.revolve([(.48, -.10), (.50, -.05), (.50, .05), (.48, .10), (.30, .11), (.28, .05), (.28, -.05), (.30, -.11), (.48, -.10)], RUB, n(30, 16, 9), 'x', (sd * 2.62, 1.15, .50)); gear.revolve([(.29, -.05), (.12, -.07), (.10, -.10), (0, -.10)], SPAR, n(24, 12, 7), 'x', (sd * 2.62 + (.0 if sd < 0 else 0), 1.15, .50)); gear.revolve([(0, .10), (.10, .10), (.12, .07), (.29, .05)], SPAR, n(24, 12, 7), 'x', (sd * 2.62, 1.15, .50))
        c.parts['gear' + nm] = (gear, np.array([sd * 2.35, 1.05, 2.0]), np.array([0., sd, 0.]))
        # stabiliser
        H = [(.0, 11.05, 4.10, 2.35, -1), (.55 * sd, 11.25, 4.13, 2.12, -1), (3.6 * sd, 12.55, 4.42, 1.18, -1), (4.5 * sd, 13.0, 4.50, .86, -1)]; wing(D, H, PAINT, 0, .66, .10, 0, n(14, 8, 5), sub=n(2, 1, 1), matfn=lambda i: PAINT2)
    q = Builder(); org = np.array([0, 11.05 + .68 * 2.35, 4.13])
    for sd in (1, -1): wing(q, [(.45 * sd, 11.22, 4.13, 2.14, -1), (3.6 * sd, 12.55, 4.42, 1.18, -1), (4.45 * sd, 12.98, 4.50, .88, -1)], PAINT2, .675, 1, .10, 0, n(9, 6, 4))
    c.parts['elev'] = (q, org, np.array([1., 0, 0]))
    V = [(4.35, 8.65, 0, 4.7, 0), (5.1, 9.75, 0, 3.75, 0), (7.6, 11.65, 0, 2.55, 0), (8.75, 12.55, 0, 1.95, 0), (8.95, 12.85, 0, 1.55, 0)]; wing(D, V, PAINT2, 0, .68, .10, 0, n(18, 9, 5), vert=True, sub=n(3, 2, 1)); D.merge((lambda b_: (wing(b_, [(4.45, 6.2, 0, 3.4, 0), (4.95, 8.0, 0, 2.4, 0), (5.6, 9.7, 0, .7, 0)], PAINT2, 0, 1, .04, 0, n(10, 6, 4), vert=True, sub=n(3, 1, 1)), b_)[1])(Builder()))
    q = Builder(); org = np.array([0, 8.65 + .70 * 4.7, 4.5]); wing(q, [(4.45, 8.80, 0, 4.58, 0)] + V[1:], PAINT2, .695, 1, .10, 0, n(9, 6, 4), vert=True, sub=n(3, 2, 1)); ax = np.array([0, (V[3][1] + .7 * V[3][3]) - org[1], V[3][0] - org[2]]); c.parts['rudder'] = (q, org, ax / np.linalg.norm(ax))
    # three airlines: name, registration and the emblem on the tail are parts of their own
    def sheet(q, P, m, sd, k=0): P = np.array(P, float) * [-sd, 1]; P = np.c_[P, np.zeros(len(P))]; M = facing((sd * (.158 + .004 * k), 12.35, 6.75), (sd, 0, 0)); a = Builder(); a.poly(P, m); q.merge(a, M); a = Builder(); a.poly(P[::-1] - [0, 0, .001], m); q.merge(a, M)
    disc = lambda x, y, rx, ry=None, k=n(26, 14, 8): [(x + rx * math.cos(t), y + (ry or rx) * math.sin(t)) for t in np.arange(k) * TAU / k]

    def moon(q, sd):
        a = np.linspace(.55, TAU - .55, n(26, 14, 8)); o = np.c_[np.cos(a), np.sin(a)] * .82; e = np.c_[np.cos(a), np.sin(a)] * .64 + [.27, 0]
        for u, v, w_, z in zip(o, o[1:], e[1:], e): sheet(q, [u, v, w_, z], SUN, -sd)

    def macaw(q, sd):
        R_, Y_, B_, K_, W_ = Mat('c8281c', .4), SUN, Mat('2f8fd0', .4), Mat('141416', .4), Mat('f6f4ee', .5)
        for P, m, k in (([(-.30, .42), (-.62, .10), (-1.02, -.62), (-.86, -.74), (-.30, -.10)], Y_, 0), ([(-.34, .02), (-.86, -.76), (-.66, -.92), (-.12, -.30)], B_, 1), ([(-.20, -.18), (-.64, -.94), (-.34, -1.02), (.12, -.36)], R_, 2), (disc(0, .14, .56), R_, 3), (disc(.24, .15, .25, .33), W_, 4), (disc(.20, .27, .070), K_, 5), (chaikin([(.38, .46), (.70, .40), (.86, .12), (.78, -.22), (.66, -.04), (.44, -.08)], n(1, 0)), K_, 5), ([(.42, -.10), (.60, -.08), (.56, -.26), (.38, -.24)], K_, 5)): sheet(q, P, m, sd, k)

    def serpent(q, sd):
        O_, Y_, K_ = Mat('f07a1e', .4), Mat('ffd24a', .4), Mat('141416', .4); L_ = catmull([(-.85, -.92, 0), (-.30, -.86, 0), (.34, -.62, 0), (.20, -.22, 0), (-.36, .02, 0), (-.30, .46, 0), (.22, .66, 0), (.66, .50, 0)], n(6, 3, 2))[:, :2]; T_ = np.gradient(L_, axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; N_ = np.c_[-T_[:, 1], T_[:, 0]]; u = np.linspace(0, 1, len(L_)); w_ = np.interp(u, [0, .25, .6, .85, .93, 1], [.02, .13, .16, .12, .17, .05])
        for a in range(len(L_) - 1): sheet(q, [L_[a] - N_[a] * w_[a], L_[a + 1] - N_[a + 1] * w_[a + 1], L_[a + 1] + N_[a + 1] * w_[a + 1], L_[a] + N_[a] * w_[a]], O_, sd, 1); sheet(q, [L_[a] - N_[a] * w_[a] * .45, L_[a + 1] - N_[a + 1] * w_[a + 1] * .45, L_[a + 1] + N_[a + 1] * w_[a + 1] * .45, L_[a] + N_[a] * w_[a] * .45], Y_, sd, 2)
        for a in range(2, len(L_) - 5, n(4, 3, 3)): e = L_[a] + N_[a] * w_[a]; sheet(q, [e - T_[a] * .13, e + T_[a] * .13, e + N_[a] * .26 - T_[a] * .10], Y_, sd, 0)
        sheet(q, disc(*(L_[-3] + N_[-3] * .05), .035), K_, sd, 3)

    for key, name, sub, reg, ink, emblem in (('jaci', 'JACI', 'LINHAS AÉREAS', 'PR-JCI', '1d6b46', moon), ('arara', 'ARARA', 'VOA BRASIL', 'PR-ARR', '1d3f8a', macaw), ('boitata', 'BOITATÁ', 'CARGO', 'PR-BTT', 'b8321c', serpent)):
        body, q = c.D, Builder(); c.D = q; big = len(name) > 5; x2 = -6.9 + (1.95 if big else 1.55 if len(name) > 4 else 1.25)
        c.lod = 0                                                                      # the name is read from far away: simpler letters instead of none
        for sd in (1, -1): kit.lettering(c, name, -6.9 + (.55 if big else .15), 3.99, sd, .44, Mat(ink, .4), .004, 'righteous-latin-400', axis='x', wrap=True, res=n(3, 2, 1)); lod < 2 and [kit.lettering(c, sub, x2 + (1.05 if big else 1.0), 3.99, sd, .19, INK, .003, axis='x', wrap=True, res=n(2, 1)), kit.lettering(c, reg, 3.6, 3.97, sd, .22, INK, .003, axis='x', wrap=True, res=n(2, 1))]; emblem(q, sd)
        c.lod = lod; c.D = body; c.parts['kit_' + key] = (q, np.zeros(3), None)
    # nose gear with two wheels, beacons, aerials, belly fairing
    nose = Builder()
    oleo(nose, (0, -10.4, 1.62), (0, -10.5, .36), .085, n(14, 8, 5), lod, -1); nose.tube([(-.24, -10.5, .34), (.24, -10.5, .34)], .045, INOX, n(8, 5, 4)); lens(nose, (0, -10.62, .95), (0, -1, 0), .09, HEAD, GUN, n(20, 9, 6)); [nose.box((sd * .42, -10.4, 1.50), (.02, 1.1, .42), PAINT, .01 if f0 else 0, 2, rot=Ry(sd * .15)) for sd in (1, -1)]
    c.parts['gearN'] = (nose, np.array([0., -10.4, 1.62]), np.array([-1., 0., 0.]))
    fus(D, [(-3.4, 1.75, .3, .2, .1, 2.6), (-2.6, 1.68, 1.05, .4, .22, 2.8), (0, 1.66, 1.30, .5, .32, 3), (2.2, 1.68, 1.15, .45, .25, 2.8), (3.6, 1.80, .4, .2, .1, 2.4)], GREY, n(40, 20, 10), dens=n(.3, .8, 1.6)); [wing(D, [(z, y, 0, .34, 0), (z + s_ * .34, y + .16, 0, .20, 0)], PAINT, 0, 1, .10, 0, n(8, 5, 4), vert=True) for z, y, s_ in ((4.58, -5.2, 1), (4.58, 2.4, 1), (1.55, -6.4, -1))]
    for z, y in ((4.63, -1.2), (1.30, -.4)): q = Builder(); q.revolve([(.075, 0), (.07, .05), (.04, .09), (0, .10)], RED, n(16, 8, 5), 'z'); D.merge(q, M4(None if z > 3 else Rx(math.pi), (0, y, z)))
    D.sphere((0, 13.92, 4.06), (.05, .08, .05), STROBE, n(7, 5, 3), n(10, 6, 4))
    # flight deck
    if lod < 2:
        I = Builder(); fus(I, shrink(st, .06, -12.45, -10.35), LIN, n(44, 22), dens=n(.16, .4), matfn=lambda y, a: PANEL if a > 200 and a < 340 or y < -11.95 else LIN); IN = lining(I, win.values(), c, LIN); frames(c, IN, win.values(), SEAM); IN.poly(np.array([(-.80, -12.1, 2.26), (.80, -12.1, 2.26), (1.10, -10.4, 2.26), (-1.10, -10.4, 2.26)]), CARPET); c.lining = IN; [p.rim(c, .010, SEAM) for p in win.values()]
        slab(D, chaikin([(-12.35, 3.10), (-12.30, 3.36), (-12.05, 3.46), (-11.88, 3.42), (-11.92, 3.34), (-11.98, 2.70), (-12.1, 2.62)], n(1, 0)), -.72, .72, PANEL, .012 if f0 else 0); stack(D, [(2.30, .16, -11.9, -10.9, .04, .04), (2.86, .16, -11.8, -10.95, .04, .04)], PANEL, n(4, 2))
        for sd in (1, -1):
            q = Builder(); kit.seat_shape(q, 0, 0, 0, .50, 10., Mat('2f3b4a', .8), Mat('46586e', .75), lod=lod, tall=.66); D.merge(q, M4(None, (sd * .46, -11.10, 2.42))); D.tube([(sd * .46, -11.62, 2.42), (sd * .46, -11.58, 2.98)], .022, BLK, n(8, 5)); pipe(D, [(sd * .46 - .15, -11.52, 3.10), (sd * .46 - .14, -11.56, 2.99), (sd * .46, -11.57, 2.97), (sd * .46 + .14, -11.56, 2.99), (sd * .46 + .15, -11.52, 3.10)], .016, BLK, n(9, 5), 3)
            if f0: [(D.box((sd * .46 + dx, -11.952, 3.12), (.21, .012, .19), BLK, .008, 1), D.box((sd * .46 + dx, -11.945, 3.12), (.18, .004, .16), Mat(m_, .3, 0, 'lamp'))) for dx, m_ in ((-.13, '2f8fa3'), (.13, '2f6fa3'))]
        f0 and [D.box((x, -11.45 + .02 * j, 2.90), (.035, .10, .10), Mat('d8d9d4', .5), .006, 1) for j, x in enumerate((-.05, .05))]
    c.x.update(H=8.95, wr=.34, ww=.22, wheel='steel', wheels=[[0, -10.5, .34], [2.18, 1.15, .50], [-2.18, 1.15, .50]], wheelr=[.34, .50, .50], seat=[.46, -11.10, 2.42], hands=[[.61, -11.54, 3.07], [.31, -11.54, 3.07]], grip='manche', mass=24000, engine=[4.35, -1.0, 1.5], span=25.6, jet=[0, -.3, 1.5]); return c


# ------------------------------------------------------------------ helicopter
def beijaflor(lod=0):
    """Beija-flor: light helicopter with a glass nose and four seats."""
    g = 1.42; line = lambda ax, *p, s=1, sm=False: dict(axis=ax, pts=list(p), n=44, sgn=s, smooth=sm); m = (44, 20, 11)[min(lod, 2)]; W = lambda pts, ax='x', sg=1, r=.08, both=True, cv=2: Pocket(pts, sg, r, .010, both, SEAM, m, ax, .985, None, GLASS, cv)
    win = dict(f=W([(.035, 1.10), (.42, 1.085), (.61, 1.32), (.635, 1.64), (.50, 1.95), (.25, 2.12), (.035, 2.16)], 'y', -1, [.04, .10, .15, .2, .2, .12, .04], True, 4), h=W([(.05, .895), (.33, .915), (.43, 1.005), (.05, 1.025)], 'y', -1, .035, True, 1), a=W([(-.96, 1.32), (-.17, 1.24), (-.17, 2.02), (-.52, 2.09), (-.84, 1.86)]), b=W([(-.05, 1.24), (.66, 1.27), (.60, 1.96), (-.05, 2.02)]))
    pk = dict(i=Pocket([(.02, 2.375), (.60, 2.375), (.54, 2.545), (.06, 2.545)], 1, .04, .05, True, BLK, axis='x'))
    c = Craft(lod, 7.6, 2.1, crease_angle=36, budget={1: 15000, 2: 3300, 'rotor': {1: 1400, 2: 300}, 'tailrotor': {1: 500, 2: 120}}, soft=(.12, .001, .007, 50., .06, 100), windows=win, pockets=pk, gaps=[line('x', (-1.08, 1.06), (-.11, .97), (-.11, 2.11), (-.54, 2.185), (-.95, 1.93), (-1.08, 1.06)), line('x', (-.09, .97), (.74, 1.02), (.70, 2.06), (-.09, 2.11), (-.09, .97)), line('z', (-.30, -.42), (.30, -.42)), line('z', (-.33, 1.0), (.33, 1.0))]); D, n, f0 = c.D, c.pick, lod == 0
    st = [(-1.98, g - .22, .06, .06, .06, 2), (-1.955, g - .215, .17, .15, .14, 2.05), (-1.86, g - .20, .34, .30, .26, 2.1), (-1.55, g - .12, .58, .56, .46, 2.2), (-1.05, g - .02, .74, .78, .62, 2.4), (-.4, g + .02, .80, .90, .70, 2.7), (.45, g + .04, .78, .90, .70, 2.8), (1.05, g + .12, .64, .78, .60, 2.6), (1.55, g + .26, .42, .52, .42, 2.4), (2.0, g + .36, .25, .28, .28, 2.2), (3.6, g + .42, .165, .18, .18, 2.1), (5.33, g + .48, .11, .12, .12, 2), (5.40, g + .482, .092, .10, .10, 2), (5.435, g + .483, .05, .055, .055, 2)]

    def mf(y, a):
        s = a if 90 <= a <= 270 else (180 - a) % 360
        if y > 2.1: return PAINT2 if int((y - 2.1) / .54) % 2 == 0 and y < 4.9 else PAINT
        return PAINT2 if s > 212 and y < 1.95 else WHITE if s > 206 and y < 1.95 else PAINT
    fus(c.B, st, PAINT, n(80, 40, 20), matfn=mf, dens=n(.06, .17, .5)); kit.solid_pos(c.B); q = Builder(); fus(q, [(-.56, g + .93, .10, .05, .08, 2.4), (-.48, g + .945, .22, .12, .10, 2.6), (-.25, g + .98, .36, .235, .16, 2.8), (.10, g + .995, .395, .275, .20, 3), (.55, g + 1.0, .40, .28, .20, 3), (1.05, g + .955, .345, .245, .20, 2.8), (1.40, g + .87, .235, .165, .16, 2.6), (1.62, g + .79, .10, .07, .10, 2.4)], PAINT, n(56, 28, 14), dens=n(.06, .16, .5)); c.B.merge(kit.solid_pos(q)); c.skin()
    for sd in (1, -1):
        if lod < 2: kit.handle(c, -.30, 1.14, .12, GUN) if sd > 0 else None; kit.handle(c, .52, 1.16, .12, GUN) if sd > 0 else None; [D.tube([(sd * (kit.surf(c, y, z, sd, 0, 'x')[0] * sd + .012), y, z - .05), (sd * (kit.surf(c, y, z, sd, 0, 'x')[0] * sd + .012), y, z + .05)], .012, GUN, n(8, 5)) for y, z in ((-1.06, 1.22), (-.985, 1.72), (.755, 1.16), (.735, 1.92))]
        if f0: [D.box((sd * (kit.surf(c, .06 + i * .065, 2.46, sd, -.018, 'x')[0] * sd), .06 + i * .065, 2.46), (.012, .010, .17), GUN, .003, 1) for i in range(9)]
        pipe(D, [(sd * .20, 1.12, g + 1.0), (sd * .235, 1.32, g + 1.035), (sd * .30, 1.52, g + 1.06)], [.072, .078, .085], TITAN, n(18, 9, 6), n(5, 3, 1)); q = Builder(); q.revolve([(.086, -.02), (.090, .004), (.080, .006), (.074, -.10), (0, -.11)], BLK, n(18, 9, 6), 'z'); D.merge(q, facing((sd * .301, 1.525, g + 1.0605), (sd * .28, .95, .10)))
        kit.lettering(c, 'BEIJA-FLOR', 1.18, 1.545, sd, .088, WHITE, .003, 'righteous-latin-400', axis='x', wrap=True); kit.lettering(c, 'PP-HBF', 1.42 if 0 else 1.05, 1.965, sd, .10, WHITE, .003, axis='x', wrap=True)
        # skids
        pipe(D, [(sd * .955, -1.98, .30), (sd * .985, -1.86, .17), (sd * 1.015, -1.66, .070), (sd * 1.02, -1.40, .047), (sd * 1.02, -.6, .045), (sd * 1.02, .6, .045), (sd * 1.02, 1.30, .045)], .042, GUN, n(14, 8, 5), n(6, 4, 2)); D.sphere((sd * 1.02, 1.30, .045), (.042, .03, .042), GUN, n(7, 4, 3), n(12, 7, 5)); beam(D, [((sd * 1.02, -1.3, .010), .030, .012), ((sd * 1.02, 1.2, .010), .030, .012)], SPAR, n(8, 6, 4), 4.)
        for y, zt in ((-.85, g - .56), (.75, g - .52)): pipe(D, [(sd * .10, y, zt - .03), (sd * .48, y, zt - .045), (sd * .82, y, .56), (sd * .98, y, .20), (sd * 1.02, y, .060)], [.040, .040, .036, .034, .036], GUN, n(14, 8, 5), n(6, 4, 2)); lod < 2 and D.tube([(sd * 1.02, y - .055, .046), (sd * 1.02, y + .055, .046)], .053, SPAR, n(14, 8))
        q = [((sd * .90, -.72, .50), .085, .013), ((sd * .92, .05, .50), .10, .014), ((sd * .90, .62, .50), .085, .013)]; beam(D, q, BLK, n(12, 8, 4), 5.); f0 and [D.box((sd * .92, -.62 + i * .12, .515), (.15, .02, .006), GRIPB, .002, 1) for i in range(11)]; lod < 2 and [D.tube([(sd * .88, y, .50), (sd * (.80 if y < 0 else .81), y, .60)], .014, GUN, n(7, 4)) for y in (-.80, .70)]
        wing(D, [(.09 * sd, 4.12, g + .45, .62, 0), (.60 * sd, 4.17, g + .45, .56, 0), (.93 * sd, 4.24, g + .45, .46, 0)], ORANGE, 0, 1, .10, 0, n(12, 7, 5), sub=n(2, 1, 1)); wing(D, [(g + .24, 4.42, .95 * sd, .30, 0), (g + .36, 4.28, .95 * sd, .46, 0), (g + .56, 4.24, .95 * sd, .50, 0), (g + .76, 4.40, .95 * sd, .30, 0)], PAINT, 0, 1, .055, 0, n(10, 6, 4), vert=True, sub=n(3, 2, 1)); D.sphere((sd * .975, 4.32, g + .46), (.018, .045, .018), RED if sd > 0 else GRN, n(7, 5, 3), n(10, 6, 4))
    # fin, tail skid, beacon
    wing(D, [(g + .42, 4.66, 0, 1.02, 0), (g + .70, 4.86, 0, .86, 0), (g + 1.30, 5.33, 0, .56, 0), (g + 1.45, 5.47, 0, .43, 0), (g + 1.50, 5.56, 0, .28, 0)], PAINT, 0, 1, .09, 0, n(16, 9, 5), vert=True, sub=n(3, 2, 1), matfn=lambda i: ORANGE if i >= 1 else PAINT); wing(D, [(g + .52, 4.90, 0, .66, 0), (g + .10, 5.10, 0, .50, 0), (g - .06, 5.20, 0, .36, 0), (g - .12, 5.28, 0, .20, 0)], PAINT, 0, 1, .09, 0, n(14, 8, 5), vert=True, sub=n(3, 2, 1)); pipe(D, [(0, 5.05, g + .30), (0, 5.20, g - .20), (0, 5.42, g - .30), (0, 5.62, g - .29)], .016, GUN, n(8, 5, 4), n(5, 3, 1)); D.sphere((0, 5.895, g + 1.40), (.022, .045, .022), STROBE, n(7, 5, 3), n(10, 6, 4)); q = Builder(); q.revolve([(.042, 0), (.042, .02), (.034, .048), (.018, .062), (0, .066)], RED, n(18, 9, 5), 'z'); D.merge(q, M4(None, (0, 1.28, g + 1.09)))
    q = Builder(); q.revolve([(0, -.10), (.07, -.09), (.095, -.04), (.095, .05), (.06, .10), (0, .11)], GUN, n(20, 10, 6), 'x'); D.merge(q, M4(None, (.08, 5.30, g + .50)))
    # cabin
    if lod < 2:
        I = Builder(); fus(I, shrink(st, .030, -1.90, .98), LIN, n(52, 26), dens=n(.10, .26), matfn=lambda y, a: PANEL if y < -1.0 or a > 205 and a < 335 else LIN); IN = lining(I, win.values(), c, LIN); frames(c, IN, win.values(), SEAM); IN.poly(np.array([(-.60, -1.50, .905), (.60, -1.50, .905), (.70, -.9, .905), (.70, .96, .905), (-.70, .96, .905), (-.70, -.9, .905)]), CARPET); c.lining = IN; [p.rim(c, .010, SEAM, .0005, n=n(6, 3)) for p in win.values()]
        for sd in (1, -1):
            for y, z in ((-.32, .880), (.54, .905)): q = Builder(); kit.seat_shape(q, 0, 0, 0, .48, 11., Mat('39404a', .82), Mat('c56a2d', .75), lod=lod, tall=.60); D.merge(q, M4(None, (sd * .36, y, z)))
            pipe(D, [(sd * .36, -.62, .91), (sd * .36, -.73, 1.02), (sd * .36, -.72, 1.18), (sd * .36, -.67, 1.33)], [.014, .013, .012, .019], BLK, n(9, 5), 4); pipe(D, [(sd * .36 + .24, -.08, .98), (sd * .36 + .24, -.36, 1.09), (sd * .36 + .24, -.58, 1.165)], [.013, .013, .019], BLK, n(9, 5), 3); [D.box((sd * .36 + e, -1.20, 1.015), (.075, .016, .10), GUN, .005 if f0 else 0, 1, rot=Rx(.5)) for e in (-.09, .09)]
        stack(D, [(.90, .115, -1.42, -.86, .04, .04), (1.18, .115, -1.36, -.92, .04, .04)], PANEL, n(4, 2)); slab(D, chaikin([(-1.42, 1.16), (-1.44, 1.40), (-1.30, 1.505), (-1.05, 1.495), (-1.035, 1.465), (-1.09, 1.45), (-1.10, 1.16)], n(1, 0)), -.36, .36, PANEL, .012 if f0 else 0)
        if f0:
            for x, m_ in ((-.21, '2f8fa3'), (.21, '2f8f5b')): D.box((x, -1.092, 1.345), (.21, .014, .15), BLK, .008, 2); D.box((x, -1.0835, 1.345), (.175, .003, .118), Mat(m_, .3, 0, 'lamp'))
            [kit.dial(D, facing((x, -1.092, z), (0, 1, .04)), .036, v) for x, z, v in ((0, 1.40, .5), (0, 1.31, .3), (0, 1.22, .7), (-.28, 1.215, .4), (.28, 1.215, .6))]; [D.box((x, -.965 - .0 * j, 1.185), (.03, .05, .012), Mat(('d8d9d4', 'c33b2e', 'e0a52a')[j % 3], .5), .003, 1) for j, x in enumerate((-.07, -.025, .02, .065))]
            [D.tube([(sd * .36 + s_ * .10, .14 + .0, 1.60), (sd * .36 + s_ * .11, .015, 1.46), (sd * .36 + s_ * .13, -.03, 1.25), (sd * .36 + s_ * .17, -.06, 1.06)], .012, HARN, 6) for sd in (1, -1) for s_ in (1, -1)]
    lens(D, (0, -1.66, g - .60), (0, -.86, -.5), .070, HEAD, GUN, n(26, 11, 6), .2, .05, n(5, 0, 0)); pipe(D, [(-.08, -1.965, g - .20), (-.08, -2.10, g - .20), (-.08, -2.26, g - .20)], [.011, .009, .006], INOX, n(7, 5, 4), 1); wing(D, [(g - .66, .55, 0, .20, 0), (g - .84, .66, 0, .10, 0)], PAINT2, 0, 1, .10, 0, n(8, 5, 4), vert=True)
    # mast: fairing, swashplate, links
    D.tube([(0, 0, g + 1.18), (0, 0, g + 1.60)], .050, INOX, n(18, 9, 6)); q = Builder(); q.revolve([(.17, 1.20), (.155, 1.255), (.10, 1.285), (.075, 1.30)], PAINT, n(30, 14, 8), 'z'); q.revolve([(.075, 1.345), (.155, 1.350), (.165, 1.365), (.155, 1.38), (.075, 1.385)], SPAR, n(28, 12, 7), 'z'); q.revolve([(.075, 1.395), (.140, 1.398), (.150, 1.413), (.140, 1.428), (.075, 1.43)], GUN, n(28, 12, 7), 'z'); D.merge(q, M4(None, (0, 0, g)))
    if lod < 2: [D.tube([(.15 * math.cos(t), .15 * math.sin(t), g + 1.15), (.155 * math.cos(t), .155 * math.sin(t), g + 1.36)], .010, INOX, n(8, 4)) for t in (.5, 2.6, 4.7)]
    q = Builder(); p0 = np.array([0, 0, g + 1.62]); q.revolve([(0, .115), (.045, .11), (.075, .085), (.085, .05), (.150, .035), (.158, .0), (.150, -.035), (.085, -.05), (.07, -.09), (0, -.09)], SPAR, n(28, 14, 7), 'z')
    for i in range(3):
        e = Builder(); beam(e, [((.10, 0, 0), .052, .026), ((.24, 0, 0), .040, .032), ((.34, 0, 0), .060, .036), ((.52, 0, .0), .070, .026), ((.60, 0, .0), .060, .018)], SPAR, n(14, 8, 5), 3.4); wing(e, [(.50, -.075, 0, .16, 8), (.72, -.115, 0, .25, 7), (1.2, -.14, .0, .28, 6), (2.8, -.14, .02, .28, 4), (4.40, -.14, .05, .28, 2), (4.54, -.125, .052, .25, 2), (4.62, -.095, .054, .19, 2)], BLADE, 0, 1, .10, .01, n(12, 7, 5), matfn=lambda j: TIP if j >= 4 else BLADE)
        if lod < 2: e.tube([(.36, -.085, -.02), (.36, -.105, -.24)], .009, INOX, n(8, 4)); e.box((.36, -.075, -.01), (.05, .07, .035), GUN, .008 if f0 else 0, 2)
        if f0: [nut(e, (x, y_, .028), (0, 0, 1), .013, .012, GUN) for x in (.44, .54) for y_ in (.028, -.028)]
        q.merge(e, M4(Rz(TAU * i / 3), (0, 0, 0)))
    w = Builder(); w.merge(q, M4(None, p0)); c.parts['rotor'] = (w, p0, np.array([0, 0, 1.]))
    q = Builder(); p1 = np.array([.20, 5.30, g + .50]); q.revolve([(0, -.09), (.030, -.088), (.030, -.02), (.055, -.015), (.058, .015), (.030, .025), (0, .04)], SPAR, n(20, 10, 6), 'x')
    for i in range(4): e = Builder(); wing(e, [(.05, -.040, 0, .080, 14), (.14, -.055, 0, .11, 12), (.52, -.055, 0, .11, 9), (.60, -.045, 0, .09, 8), (.625, -.03, 0, .06, 8)], BLADE, 0, 1, .10, 0, n(9, 6, 4), vert=True, matfn=lambda j: WHITE if j in (1,) else TIP if j >= 2 else BLADE); q.merge(e, M4(Rx(math.pi * i / 2), (0, 0, 0)))
    w = Builder(); w.merge(q, M4(None, p1)); c.parts['tailrotor'] = (w, p1, np.array([1., 0, 0]))
    c.x.update(H=3.15, seat=[.36, -.30, g - .38], hands=[[.60, -.52, 1.145], [.36, -.688, 1.275]], grip='coletivo', mass=1150, rotor=[0, 0, g + 1.62], rotorr=4.6, skids=[[1.02, -1.4, 0], [-1.02, -1.4, 0], [1.02, 1.2, 0], [-1.02, 1.2, 0]]); return c


GRIPB = Mat('2b2d30', .95)
