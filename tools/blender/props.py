"""Street furniture, port and beach props, mission items and hand-held gear."""
from arch import *
from builds import rrect
import sys, os, glob, tempfile

P1 = Mat('ffffff', .45, .05, 'paint'); P2 = Mat('ffffff', .5, .0, 'paint2'); CLO1 = Mat('ffffff', .85, 0, 'cloth'); CLO2 = Mat('ffffff', .85, 1, 'cloth')
RED = Mat('b7261c', .42); YEL = Mat('f0b323', .5); BLU = Mat('1f5fa8', .45); GRE = Mat('2a7a4b', .5); ORA = Mat('e8611a', .5); BLK = Mat('1b1c1e', .5); GUN = Mat('24272a', .38, .75); POLY = Mat('2b2d30', .72); LT = Mat('fff2cf', .3, 0, 'lamp'); STEEL = Mat('8d9499', .4, .85); GALV = Mat('a4aaac', .5, .7); CH = Mat('d5dadd', .18, .95); LW = Mat('b07c46', .6)
grain = lambda c, a='x', r=.7: Mat(c, r, 0, 'trunk', dict(x=.25, y=.5, z=.75)[a])     # planed wood, grain along a model axis
CREAMP = Mat('efe9dc', .55); NAVY = Mat('16324f', .5)
RIB1, RIB2 = Mat('8f8f8f', .45, .05, 'paint'), Mat('cfcfcf', .5, .05, 'paint')      # slopes and floors of pressed ribs
V3 = lambda *a: np.array(a, float)
TAU = 2 * math.pi
RX = np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1.]])        # drawing plane (x right, y up) onto the front face (-Y)


def new(w, d, h, **k): P = Prefab(w, d, h, **k); return P, P.b


def mv(x=0, y=0, z=0, rz=0, rx=0, ry=0, s=1.):
    """4x4 transform: scale, turn about x, y, z (degrees), then move."""
    a, c, e = np.radians([rx, ry, rz]); X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); Y = np.array([[math.cos(c), 0, math.sin(c)], [0, 1, 0], [-math.sin(c), 0, math.cos(c)]]); Z = np.array([[math.cos(e), -math.sin(e), 0], [math.sin(e), math.cos(e), 0], [0, 0, 1]])
    M = np.eye(4); M[:3, :3] = Z @ Y @ X * s; M[:3, 3] = (x, y, z); return M


def bx(b, x0, x1, y0, y1, z0, z1, m, r=0., seg=1): return b.box(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), m, r, seg)


def loft(b, secs, m, c0=True, c1=True, mf=None):
    """Skin through rings of equal length: secs = [ring (n, 3)]. Closed pieces are turned outwards later."""
    R_ = np.array(secs, float); q = Builder(); q.grid(R_, m, closed_v=True, flip=True, matfn=mf)
    if c0: q.poly(R_[0], m if m else mf(0, 0), flip=True)
    if c1: q.poly(R_[-1], m if m else mf(len(R_) - 2, 0))
    b.merge(q); return b


def chaikin(o, k=1, closed=True):
    """Corner cutting: turns a drawn outline into a smooth curve."""
    o = np.array(o, float)
    for _ in range(k):
        n = np.roll(o, -1, 0) if closed else o[1:]; a = o if closed else o[:-1]; q = np.stack([a * .75 + n * .25, a * .25 + n * .75], 1).reshape(-1, o.shape[1]); o = q if closed else np.r_[o[:1], q[1:-1], o[-1:]]
    return o


def dome(b, c, r, m, n=8, k=4, R=None, low=.62):
    """Upper part of an ellipsoid (fruit in a crate, balls half buried): low = how far down it goes, in half turns."""
    t = np.linspace(0, math.pi * low, k + 1); a = np.arange(n) * TAU / n; P = np.stack([np.sin(t)[:, None] * np.cos(a), np.sin(t)[:, None] * np.sin(a), np.cos(t)[:, None] * np.ones(n)], -1) * r
    b.grid((P if R is None else P @ np.asarray(R).T) + np.asarray(c, float), m, closed_v=True); return b


def ring3(o, z, c=(0, 0)): return [(x + c[0], y + c[1], z) for x, y in o]


def slab(b, o, x0, x1, m, bev=.0, M=None):
    """Side profile (y, z) extruded across x with softened edges: receivers, bench ends, brackets."""
    o = np.array(o, float); area = np.sum(o[:, 0] * np.roll(o[:, 1], -1) - np.roll(o[:, 0], -1) * o[:, 1]); o = o if area > 0 else o[::-1]; q = Builder()
    if bev > 0:
        e = np.roll(o, -1, 0) - o; e /= np.linalg.norm(e, axis=1)[:, None] + 1e-12; n = np.c_[e[:, 1], -e[:, 0]]; v = n + np.roll(n, 1, 0); v /= np.maximum(np.sum(v * v, 1), .35)[:, None] / 2; i = o - v * bev
        R_ = [np.c_[np.full(len(o), x0), i], np.c_[np.full(len(o), x0 + bev), o], np.c_[np.full(len(o), x1 - bev), o], np.c_[np.full(len(o), x1), i]]
    else: R_ = [np.c_[np.full(len(o), x0), o], np.c_[np.full(len(o), x1), o]]
    q.grid(np.array(R_), m, closed_v=True, flip=True); q.poly(R_[0], m, flip=True); q.poly(R_[-1], m); b.merge(q, M); return b


_ttf = {}
def font(name):
    """Fontsource woff2 to ttf, once per run."""
    if name not in _ttf:
        from fontTools.ttLib import TTFont
        src = glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'../../node_modules/@fontsource/*/files/{name}-normal.woff2'))[0]; f = TTFont(src); f.flavor = None; p = os.path.join(tempfile.mkdtemp(), name + '.ttf'); f.save(p); _ttf[name] = p
    return _ttf[name]


def text(b, s, h, m, M=None, f='barlow-condensed-latin-700', res=2, w=None, align='CENTER'):
    """Flat lettering in the drawing plane, h = height of a capital. w squeezes it into a width."""
    cu = bpy.data.curves.new('t', 'FONT'); cu.font = bpy.data.fonts.load(font(f)); cu.body = s; cu.size = 1; cu.align_x = align; cu.resolution_u = res; ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = ob.evaluated_get(dg).to_mesh()
    V = np.array([v.co[:] for v in me.vertices]).reshape(-1, 3); F = [list(p.vertices) for p in me.polygons]; bpy.data.objects.remove(ob)
    if not len(V): return b
    y0, y1 = V[:, 1].min(), V[:, 1].max(); k = h / (y1 - y0); kx = k if w is None else min(k, w / (np.ptp(V[:, 0]) + 1e-9)); V = np.c_[(V[:, 0] - (0 if align != 'CENTER' else (V[:, 0].min() + V[:, 0].max()) / 2)) * kx, (V[:, 1] - (y0 + y1) / 2) * k, V[:, 2] * 0]; q = Builder(); q.add(V, F, m); b.merge(q, M); return b


def bolt(b, x, y, z, r=.016, h=.018, m=STEEL): b.revolve([(r, 0), (r, h), (0, h)], m, 6, 'z', (x, y, z))


def foot(b, w, L, m=GALV, k=.36):
    """Base plate with four anchor bolts."""
    bx(b, -w / 2, w / 2, -w / 2, w / 2, 0, .022, m, .004 if L == 0 else 0)
    if L == 0: [bolt(b, x * w * k, y * w * k, .022) for x in (-1, 1) for y in (-1, 1)]


def lum(b, M, L, l=.80, w=.30):
    """LED street light head pointing along +X, lens underneath."""
    q = Builder(); n = 4 if L == 0 else 1
    if L == 2: q.box((l / 2, 0, 0), (l, w, .08), GALV); q.box((l * .55, 0, -.045), (l * .7, w * .7, .012), LT); b.merge(q, M); return
    S_ = [(.0, .10, .045, .0), (.10, .13, .050, .005), (.22, w * .86, .055, .012), (l * .55, w, .058, .012), (l * .88, w * .92, .046, .004), (l, w * .62, .028, -.004)]
    loft(q, [[(x, y, z + zc) for y, z in (lambda o: [(p[0], p[1]) for p in o])(rrect(ww, hh * 1.5, min(ww, hh * 1.5) * .3, n))] for x, ww, hh, zc in S_], GALV); q.box((l * .56, 0, -.034), (l * .62, w * .74, .012), LT, .003 if L == 0 else 0)
    if L == 0: [q.box((l * .56, y, .062), (l * .5, .010, .022), GALV) for y in np.linspace(-w * .32, w * .32, 6)]
    b.merge(q, M)


def poste(L):
    """Curved double street light of the avenues."""
    P, b = new(4, 1, 9.4); n = [14, 7, 4][L]
    if L < 2:
        foot(b, .46, L); b.revolve([(.0, .02), (.155, .02), (.155, .80), (.142, .86), (.112, .90), (.0, .90)], GALV, n, 'z'); b.tube([(0, 0, .88), (0, 0, 4.6), (0, 0, 8.9)], [.098, .080, .056], GALV, n); b.revolve([(.0, 8.86), (.066, 8.86), (.070, 8.92), (.05, 9.0), (0, 9.03)], GALV, n, 'z')
        for z in (4.55, 8.12): b.revolve([(.0, z), (.098, z), (.098, z + .09), (.0, z + .09)], GALV, n, 'z')
        if L == 0: b.box((0, -.150, .44), (.13, .022, .34), GALV, .006, 1); b.revolve([(.0, .0), (.010, .0), (.010, .012), (.0, .012)], DARK, 6, 'y', (.04, -.172, .44)); b.box((0, -.104, 2.3), (.10, .008, .15), CREAMP); text(b, 'ST', .035, BLK, mv(0, -.1085, 2.335) @ RX); text(b, '1042', .035, BLK, mv(0, -.1085, 2.28) @ RX)
    else: b.tube([(0, 0, 0), (0, 0, 9)], [.13, .056], GALV, n)
    for s in (1, -1):
        t = np.linspace(0, 1, [12, 6, 3][L]); b.tube(np.c_[s * 1.86 * t ** 1.15, 0 * t, 8.16 + 1.10 * np.sin(t * 1.62)], [.040] * len(t), GALV, [8, 5, 3][L]); lum(b, mv(s * 1.72, 0, 9.27, rz=0 if s > 0 else 180), L); P.light((s * 2.15, 0, 9.2), 'ffd9a0', 15)
        if L == 0: u = .30; X_ = lambda u: (s * 1.86 * u ** 1.15, 0, 8.16 + 1.10 * math.sin(u * 1.62)); b.tube(catmull([(s * .03, 0, 8.93), (s * .13, 0, 8.965), (s * .24, 0, 8.90), X_(u)], 4), .013, GALV, 6); p_ = X_(u); b.revolve([(0, -.03), (.049, -.03), (.049, .03), (0, .03)], GALV, 10, 'x', p_)
    P.solid(0, 0, 0, .3, .3, 9); return P


def poste_s(L):
    """Single arm over the road."""
    P, b = new(3, 1, 8); n = [12, 6, 4][L]
    if L < 2: foot(b, .40, L); b.revolve([(.0, .02), (.13, .02), (.13, .55), (.10, .62), (.0, .62)], GALV, n, 'z'); b.tube([(0, 0, .60), (0, 0, 7.7)], [.088, .058], GALV, n); b.revolve([(.0, 7.66), (.068, 7.66), (.070, 7.72), (0, 7.80)], GALV, n, 'z')
    else: b.tube([(0, 0, 0), (0, 0, 7.7)], [.11, .06], GALV, n)
    if L == 0: b.box((0, .126, .33), (.11, .020, .28), GALV, .005, 1); b.revolve([(.0, 7.16), (.085, 7.16), (.085, 7.26), (0, 7.26)], GALV, n, 'z'); b.tube([(0, -.05, 6.7), (0, -.62, 7.62)], .014, GALV, 5); b.box((0, -.088, 2.2), (.09, .008, .13), CREAMP); text(b, 'ST', .03, BLK, mv(0, -.0925, 2.23) @ RX); text(b, '2077', .03, BLK, mv(0, -.0925, 2.18) @ RX)
    t = np.linspace(0, 1, [11, 5, 3][L]); b.tube(np.c_[0 * t, -1.98 * t ** 1.1, 7.2 + .86 * np.sin(t * 1.6)], .034, GALV, [8, 5, 3][L]); lum(b, mv(0, -1.86, 8.07, rz=-90), L, .78, .28); P.light((0, -2.3, 8), 'ffd9a0', 14); P.solid(0, 0, 0, .26, .26, 7.6); return P


def lanterna(L):
    """Cast-iron lantern of the old town."""
    P, b = new(1, 1, 3.9); n = [16, 8, 4][L]
    if L == 2: b.tube([(0, 0, 0), (0, 0, 3.05)], [.12, .05], IRON, 4)
    else:
        b.revolve([(.0, 0), (.25, 0), (.25, .10), (.235, .13), (.215, .13), (.205, .20), (.19, .22), (.0, .22)], IRON, 8, 'z'); b.revolve([(.0, .22), (.17, .22), (.155, .30), (.15, .52), (.165, .55), (.165, .59), (.13, .64), (.095, .74), (.075, .92), (.085, .95), (.105, .98), (.085, 1.01), (.064, 1.05), (.050, 2.30), (.046, 2.72), (.062, 2.75), (.075, 2.80), (.055, 2.85), (.042, 2.90), (.070, 2.97), (.110, 3.02), (.115, 3.06), (.0, 3.06)] if L == 0 else [(0, .22), (.16, .22), (.15, .55), (.08, .9), (.05, 2.3), (.05, 2.9), (.11, 3.03), (0, 3.06)], IRON, n, 'z')
        if L == 0:
            for k in range(8): a = k * TAU / 8; b.tube([(math.cos(a) * .155, math.sin(a) * .155, .26), (math.cos(a) * .148, math.sin(a) * .148, .51)], .012, IRON, 4)      # fluting of the plinth
            b.tube([(-.30, 0, 2.62), (.30, 0, 2.62)], .012, IRON, 6); [b.sphere((s * .31, 0, 2.62), .024, IRON, 6, 8) for s in (1, -1)]; [b.tube([(s * .045, 0, 2.40), (s * .13, 0, 2.42), (s * .17, 0, 2.52), (s * .13, 0, 2.60)], .009, IRON, 5) for s in (1, -1)]
    sq = [(1, -1), (1, 1), (-1, 1), (-1, -1)]; A = [(s * .105, t * .105, 3.09) for s, t in sq] + [(s * .185, t * .185, 3.50) for s, t in sq]
    q = Builder(); q.add(np.array(A) * (.96, .96, 1), [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)] + [(3, 2, 1, 0), (4, 5, 6, 7)], Mat('ffe6ae', .25, 0, 'lamp')); b.merge(q)
    R_ = [(.235, 3.50), (.225, 3.535), (.15, 3.62), (.085, 3.70), (.075, 3.745), (.055, 3.75)]; loft(b, [[(s * r, t * r, z) for s, t in sq] for r, z in (R_ if L == 0 else R_[::3])], IRON)
    if L == 0:
        [b.tube([A[i], A[i + 4]], .012, IRON, 4) for i in range(4)]; [b.tube([A[i + o], A[(i + 1) % 4 + o]], .010, IRON, 4) for i in range(4) for o in (0, 4)]; [b.tube([(np.array(A[i]) + A[(i + 1) % 4]) / 2, (np.array(A[i + 4]) + A[(i + 1) % 4 + 4]) / 2], .006, IRON, 4) for i in range(4)]
        b.revolve([(.0, 3.75), (.030, 3.75), (.036, 3.79), (.020, 3.83), (.028, 3.86), (.014, 3.92), (0, 3.95)], IRON, 10, 'z'); [b.sphere((s * .235, t * .235, 3.525), .017, IRON, 5, 6) for s, t in sq]
    P.light((0, 0, 3.4), 'ffc878', 10); P.solid(0, 0, 0, .3, .3, 3.6); return P


def semaforo(L):
    """Traffic light: arm over the lanes plus a head on the post. Lights face +Y (game -Z)."""
    P, b = new(6, 1, 6.4); n = [14, 6, 4][L]; T = []
    if L < 2: foot(b, .44, L); b.tube([(0, 0, .02), (0, 0, 6.05)], [.115, .085], GALV, n); b.revolve([(0, 6.03), (.095, 6.03), (.095, 6.08), (.0, 6.13)], GALV, n, 'z')
    else: b.tube([(0, 0, 0), (0, 0, 6.0)], [.11, .08], GALV, n)
    k = [7, 2, 1][L]; q = catmull([(0, 0, 5.45), (.30, 0, 5.68), (.80, 0, 5.86), (1.6, 0, 5.975), (5.0, 0, 6.08)], k) if L < 2 else np.array([(0, 0, 5.45), (1.0, 0, 5.92), (5.0, 0, 6.08)], float); b.tube(q, np.interp(np.linspace(0, 1, len(q)), [0, 1], [.066, .042]), GALV, [12, 5, 4][L])
    if L == 0:
        for z in (5.40, 5.56): b.revolve([(0, z), (.115, z), (.115, z + .05), (0, z + .05)], GALV, n, 'z')
        b.box((.0, -.17, 1.05), (.34, .20, .62), CREAMP, .02, 2); b.box((0, -.274, 1.05), (.28, .01, .55), GALV, .003); b.box((.10, -.283, 1.05), (.02, .02, .07), BLK, .003); b.revolve([(0, 5.01), (.022, 5.01), (.022, 5.03), (0, 5.03)], CH, 8, 'x', (-.04, 0, 6.085))        # controller cabinet, end cap
    def head(x, z, y=.0, a=True):
        if L == 2: b.box((x, y, z), (.42, .20, 1.16), BLK)
        else:
            if L == 0:
                for i in range(3): b.box((x, y, z + .355 - .355 * i), (.34, .22, .345), BLK, .035, 2)
            else: b.box((x, y, z), (.34, .22, 1.06), BLK)
            q = Builder(); o = rrect(.60, 1.32, .06, 3 if L == 0 else 1); q.extrude(o, -.010, .010, BLK, True, True); fr = rrect(.545, 1.265, .045, 3 if L == 0 else 1); o2 = rrect(.585, 1.305, .055, 3 if L == 0 else 1); q.grid(np.array([ring3(o2, .012), ring3(fr, .012)]), Mat('e9e7dc', .4), closed_v=True); b.merge(q, mv(x, y + .02, z) @ np.array([[-1, 0, 0, 0], [0, 0, 1, 0], [0, 1, 0, 0], [0, 0, 0, 1.]]))
            if a and L == 0: b.box((x, y - .02, z + .60), (.07, .06, .16), GALV, .008); b.tube([(x, 0, 6.06), (x, y - .02, z + .66)], .024, GALV, 6)
        for i, c in enumerate(('3a1210', '3a2e10', '103a1c')):
            zz = z + .355 - .355 * i; b.revolve([(.120, 0), (.108, .012), (.07, .022), (0, .026)], Mat(c, .22), [18, 8, 5][L], 'y', (x, y + .112, zz)); T.append([round(x, 3), round(zz, 3), round(-(y + .145), 3), i])
            if L == 0:
                q = Builder(); a_ = np.linspace(-.42, math.pi + .42, 13); l = lambda t: .10 + .15 * max(0., math.sin(t)) ** .6
                for r, f in ((.142, 0), (.136, 1)): q.grid(np.array([[(math.cos(t) * r, 0, math.sin(t) * r) for t in a_], [(math.cos(t) * r, l(t), math.sin(t) * r) for t in a_]]), BLK, flip=bool(f))
                q.grid(np.array([[(math.cos(t) * .142, l(t), math.sin(t) * .142) for t in a_], [(math.cos(t) * .136, l(t), math.sin(t) * .136) for t in a_]]), BLK, flip=False); b.merge(q, mv(x, y + .108, zz))
    head(4.7, 5.42); head(.0, 3.05, .21, False)
    if L < 2:
        [b.box((0, .09, z), (.06, .10, .05), GALV) for z in (2.7, 3.4)]
        # pedestrian signal, facing along the crossing (+X)
        b.box((.25, -.02, 2.35), (.20, .32, .60), BLK, .03 if L == 0 else 0, 2); b.box((.12, 0, 2.35), (.10, .06, .06), GALV)
        if L == 0: [(b.box((.352, -.02, z), (.006, .24, .24), Mat(c, .3)), b.box((.40, -.02, z + .135), (.10, .27, .010), BLK)) for z, c in ((2.49, '40110d'), (2.21, '0f3b1d'))]; b.box((0, .125, 1.12), (.09, .06, .15), YEL, .012, 1); b.revolve([(.024, 0), (.024, .014), (0, .018)], RED, 10, 'y', (0, .155, 1.13))
    P.x['tl'] = T; P.solid(0, 0, 0, .28, .28, 6); return P


def hidrante(L):
    """Column hydrant."""
    P, b = new(.6, .6, .8); n = [20, 8, 6][L]; cap = Mat('e9b428', .45)
    if L == 2: b.revolve([(.13, 0), (.12, .6), (0, .78)], RED, n, 'z'); P.solid(0, 0, 0, .34, .34, .78); return P
    b.revolve([(0, 0), (.175, 0), (.175, .030), (.125, .036), (.112, .06), (.108, .14), (.108, .50), (.120, .515), (.152, .52), (.152, .545), (.152, .57), (.135, .58), (.130, .62), (.105, .675), (.065, .71), (.040, .72), (0, .72)] if L == 0 else [(0, 0), (.17, 0), (.17, .035), (.11, .05), (.11, .51), (.15, .52), (.15, .57), (.12, .64), (.05, .71), (0, .72)], RED, n, 'z')
    b.revolve([(0, .715), (.026, .715), (.026, .775), (0, .775)], cap, 5, 'z')
    for a, r, z, l in ((0, .050, .40, .185), (math.pi, .050, .40, .185), (-math.pi / 2, .072, .36, .19)):
        d = V3(math.cos(a), math.sin(a), 0); c = V3(0, 0, z); b.tube([c, c + d * l], r, RED, n)
        if L == 0: b.tube([c + d * (l - .035), c + d * (l - .012)], r + .012, RED, n); b.tube([c + d * (l - .004), c + d * (l + .034)], r + .008, cap, n); b.tube([c + d * (l + .030), c + d * (l + .058)], .020, cap, 5); s = V3(-d[1], d[0], 0); b.tube([c + d * (l + .01) - (0, 0, r + .004), c + d * (l - .03) - (0, 0, r + .06), c + d * .12 - (0, 0, r + .02)], .0045, STEEL, 4)
        else: b.tube([c + d * (l - .004), c + d * (l + .045)], r + .008, cap, 6)
    if L == 0: [bolt(b, math.cos(a) * .152, math.sin(a) * .152, .030, .013, .016) for a in np.arange(6) * TAU / 6]; [b.revolve([(.0, .508), (.012, .508), (.012, .586), (0, .586)], RED, 6, 'z', (math.cos(a) * .137, math.sin(a) * .137, 0)) for a in (np.arange(8) + .5) * TAU / 8]
    P.solid(0, 0, 0, .34, .34, .78); return P


def orelhao(L):
    """The egg-shaped Brazilian phone booth: fibreglass shell on a bent post, phone inside."""
    P, b = new(1.1, 1.1, 2.2)
    if L > 1: b.box((0, 0, 1.72), (.8, .7, .86), P1); b.box((0, .3, .7), (.08, .08, 1.4), GALV); P.solid(0, .1, 0, .8, .8, 2.2); return P
    nu, nv = (15, 28) if L == 0 else (7, 14); C = V3(0, .02, 1.70); al = math.radians(20); ax = V3(0, -math.cos(al), -math.sin(al)); up = V3(0, -math.sin(al), math.cos(al)); rt = V3(1, 0, 0)       # ax points out of the opening, a little downwards
    th = np.linspace(math.pi, math.radians(63), nu); ph = np.arange(nv) * TAU / nv
    def sh(k): return np.array([[C + ax * (.53 * k * math.cos(t)) + (rt * (.53 * math.cos(p)) + up * (.585 * math.sin(p))) * (k * math.sin(t) ** .92) for p in ph] for t in th])
    O, I = sh(1.), sh(.962); b.grid(O, P1, closed_v=True, flip=False); b.grid(I, CREAMP, closed_v=True, flip=True)
    e = O[-1]; ri = [(e + (I[-1] - e) * .5 + ax * .010 * math.sin(a) * 1.2 + (e - C) / np.linalg.norm(e - C, axis=1)[:, None] * .017 * math.cos(a)) for a in np.linspace(0, TAU, 7 if L == 0 else 5)[:-1]]; b.grid(np.array(ri + ri[:1]), P2, closed_v=True, flip=False)
    b.tube([(0, .40, .02), (0, .40, 1.02), (0, .43, 1.35), (0, .50, 1.58), (0, .50, 1.78)], .038, GALV, 10 if L == 0 else 6)
    if L == 0:
        q = Builder(); foot(q, .30, 0); b.merge(q, mv(0, .40, 0)); b.box((0, .515, 1.68), (.22, .05, .30), GALV, .01, 1); [b.revolve([(0, 0), (.014, 0), (.014, .012), (0, .014)], STEEL, 6, 'y', (x, .545, z)) for x in (-.08, .08) for z in (1.58, 1.78)]
        # the phone: body, display, keypad, card slot, hook and handset with its cord
        b.box((0, .31, 1.56), (.27, .15, .46), Mat('2f6da8', .4), .022, 2); b.box((0, .230, 1.70), (.16, .012, .055), Mat('9fb8a0', .2), .003); b.box((0, .231, 1.70), (.19, .010, .085), BLK, .004); [b.box((-.052 + .036 * (k % 3), .229, 1.60 - .034 * (k // 3)), (.027, .014, .024), CH, .004) for k in range(12)]
        b.box((.092, .230, 1.55), (.014, .012, .10), BLK); b.box((0, .231, 1.40), (.13, .012, .045), BLK, .004); b.box((.0, .232, 1.775), (.22, .010, .028), CREAMP); text(b, 'TELEFONE', .018, NAVY, mv(0, .2265, 1.775) @ RX, res=1)
        b.box((-.168, .30, 1.665), (.05, .09, .05), BLK, .01, 1); hs = [(-.190, .245, 1.76), (-.190, .222, 1.72), (-.190, .214, 1.62), (-.190, .222, 1.52), (-.190, .245, 1.48)]; b.tube(hs, [.028, .024, .018, .024, .028], BLK, 9, up=(1, 0, 0)); [b.sphere((-.190, .262, z), (.031, .024, .031), BLK, 6, 10) for z in (1.752, 1.488)]
        t = np.linspace(0, 1, 60); cx = np.c_[-.190 + .05 * t + .010 * np.cos(t * 70), .25 + .03 * t + .010 * np.sin(t * 70), 1.47 - .30 * np.sin(t * math.pi) * .75 - .12 * t]; b.tube(cx, .0042, BLK, 4, caps=False)
    else: b.box((0, .31, 1.56), (.27, .15, .46), Mat('2f6da8', .4)); b.box((-.19, .24, 1.62), (.04, .05, .30), BLK)
    P.solid(0, .1, 0, .8, .8, 2.2); return P


def stripes(b, x0, x1, n, prof, L, scallop=.0, m=(P1, P2), t=.012):
    """Striped canopy: prof = [(y, z)] from the wall outwards, both faces plus a scalloped valance."""
    if L < 2 and len(prof) > 2:
        prof = catmull(np.array(prof), 4 if L == 0 else 2)
    for i in range(n):
        a, c = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; mm = m[i % 2]; A = np.array([[(a, y, z), (c, y, z)] for y, z in prof]); b.grid(A, mm, flip=False); b.grid(A - (0, 0, t), mm, flip=True); y, z = prof[-1]
        if scallop > 0:
            k = [10, 5, 2][L]; xs = np.linspace(a, c, k + 1); u = [(x, y, z) for x in xs]; d = [(x, y - .004, z - scallop * (.62 + .38 * math.sin(math.pi * (x - a) / (c - a)))) for x in xs]; b.grid(np.array([u, d]), mm, flip=False); b.grid(np.array([u, d]) + (0, .004, 0), mm, flip=True)


def frame(b, F, x0, z0, x1, z1, d, w, m, L=0):
    """Poster frame standing off a face."""
    for a, c, e, f in ((x0 - w, z0 - w, x1 + w, z0), (x0 - w, z1, x1 + w, z1 + w), (x0 - w, z0, x0, z1), (x1, z0, x1 + w, z1)): F.box(a, c, e, f, .0, d, m)
    F.rect(x0, z0, x1, z1, BLK, d * .35)


def banca(L):
    """Newsstand: ribbed metal kiosk, open front full of magazines, posters all around."""
    P, b = new(3.4, 2.2, 2.9); w, d, h = 1.6, 1.0, 2.44; P.solid(0, 0, 0, 3.2, 2.1, 2.7); P.light((0, -1.5, 2.2), 'ffe8c0', 7); F = Face(b, (-w, -d, 0), (1, 0, 0)); B = Face(b, (w, d, 0), (-1, 0, 0)); Rt = Face(b, (w, -d, 0), (0, 1, 0)); Lf = Face(b, (-w, d, 0), (0, -1, 0)); MD = Mat('2a2d30', .6, .3)
    if L == 2: b.box((0, 0, h / 2), (3.2, 2.0, h), P1); b.box((0, -.05, 2.58), (3.5, 2.3, .28), P2); F.rect(.15, .95, 3.05, 2.2, BLK, .01); return P
    bx(b, -w + .03, w - .03, -d + .03, d - .03, 0, .12, MD); Z0, Z1 = .92, 2.22; X0, X1 = -1.44, 1.44; Y1 = -.38
    # shell: back and sides ribbed, front with a deep opening
    def rib(Fc, W, holes=()):
        n = int(W / .10) if L == 0 else 1; Fc.box(0, .12, .06, h, -.02, .025, P1); Fc.box(W - .06, .12, W, h, -.02, .025, P1)
        if L == 0:
            xs = np.linspace(.06, W - .06, n + 1); p = []
            for a, c in zip(xs, xs[1:]): q = c - a; p += [(a, 0), (a + q * .56, 0), (a + q * .66, -.012), (a + q * .90, -.012)]
            p.append((xs[-1], 0)); b.grid(np.array([[Fc.p(x, .12, o) for x, o in p], [Fc.p(x, h, o) for x, o in p]]), P1, flip=True)
        else: Fc.rect(.06, .12, W - .06, h, P1)
    rib(B, 2 * w); rib(Rt, 2 * d); rib(Lf, 2 * d)
    F.rect(0, .12, 3.2, Z0, P1); F.rect(0, Z1, 3.2, h, P1); F.rect(0, Z0, X0 + w, Z1, P1); F.rect(X1 + w, Z0, 3.2, Z1, P1); IN = Mat('c9b48e', .8)
    b.add([(X0, -d, Z0), (X0, Y1, Z0), (X0, Y1, Z1), (X0, -d, Z1)], [(3, 2, 1, 0)], IN); b.add([(X1, -d, Z0), (X1, Y1, Z0), (X1, Y1, Z1), (X1, -d, Z1)], [(0, 1, 2, 3)], IN); b.add([(X0, Y1, Z0), (X1, Y1, Z0), (X1, Y1, Z1), (X0, Y1, Z1)], [(0, 1, 2, 3)], Mat('5a4a36', .85)); b.add([(X0, -d, Z1), (X1, -d, Z1), (X1, Y1, Z1), (X0, Y1, Z1)], [(0, 1, 2, 3)], CREAMP)
    b.box((0, -d - .05, Z0), (3.0, .62, .05), Mat('8c5a30', .5), .012 if L == 0 else 0, 2); b.box((0, -.72, Z0 - .003), (2.88, .66, .04), Mat('8c5a30', .5))
    # covers: inside in three tiers, below the counter in two, on the open doors
    I = Face(b, (X0, Y1 - .02, 0), (1, 0, 0)); n = 13
    for r in range(3):
        z = Z0 + .10 + r * .40; y = Y1 - .10 + .035 * r; I2 = Face(b, (X0, y, 0), (1, 0, 0)); b.box((0, y + .02, z - .02), (2.88, .16, .025), Mat('7a5230', .6)) if L == 0 else None
        for i in range(n): P.sign(I2, .05 + i * .216, z, .05 + i * .216 + .195, z + .275, .02 + .008 * (i % 2), 'revista')
    for r in range(2):
        for i in range(12): P.sign(F, .20 + i * .236, .20 + r * .335, .20 + i * .236 + .205, .20 + r * .335 + .288, .03, 'revista' if (i + r) % 5 else 'jornal')
    F.box(.14, .14, 3.06, .175, 0, .05, MD); F.box(.14, .52, 3.06, .54, 0, .05, MD) if L == 0 else None
    for s in (-1, 1):      # doors folded out
        x = s * (w - .02); bx(b, x - .02, x + .02, -d - .60, -d - .01, .55, 2.12, P1, .006 if L == 0 else 0); D = Face(b, (x - s * .021, -d - (.01 if s < 0 else .60) - (0 if s < 0 else 0), 0), (0, -s * -1. if s > 0 else -1., 0)) if 0 else (Face(b, (x - .022, -d - .01, 0), (0, -1, 0)) if s > 0 else Face(b, (x + .022, -d - .60, 0), (0, 1, 0)))
        E_ = Face(b, (x + .0225, -d - .60, 0), (0, 1, 0)) if s > 0 else Face(b, (x - .0225, -d - .01, 0), (0, -1, 0)); frame(b, E_, .035, .70, .555, 1.53, .014, .03, ALU, L); P.sign(E_, .035, .70, .555, 1.53, .006, 'cartaz'); E_.rect(.035, 1.62, .555, 2.02, P2, .004) if L == 0 else None
        for r in range(5):
            for i in range(2): P.sign(D, .05 + i * .255, .60 + r * .30, .05 + i * .255 + .215, .60 + r * .30 + .265, .01, 'revista')
    if L == 0:
        rg = P.rg
        for i, (x, kk) in enumerate(((-1.2, 0), (-.9, 0), (-.6, 1), (.95, 2), (1.22, 2))):       # piles of papers, sweets, chewing gum
            if kk == 0: [b.box((x + rg.uniform(-.01, .01), -1.12 + rg.uniform(-.01, .01), Z0 + .035 + .018 * j), (.27, .36, .016), Mat('e6e1d4', .9)) for j in range(6)]
            elif kk == 1: b.box((x, -1.12, Z0 + .10), (.22, .26, .15), RED, .008); [b.box((x - .07 + .07 * j, -1.12 + .08 * k, Z0 + .185), (.05, .06, .03), Mat(('f0c23c', '5fb36a', '3d7fd9')[(j + k) % 3], .4), .01) for j in range(3) for k in (-1, 0, 1)]
            else: b.revolve([(0, 0), (.075, 0), (.078, .15), (.055, .18), (0, .18)], Mat('d8e4e6', .1), 12, 'z', (x, -1.12, Z0 + .025)); b.revolve([(0, .18), (.05, .18), (.05, .205), (0, .21)], RED, 12, 'z', (x, -1.12, Z0 + .025))
        b.box((.35, -.80, Z0 + .13), (.30, .24, .20), Mat('3a3d40', .5), .02, 2); b.box((.35, -.925, Z0 + .17), (.22, .01, .07), Mat('9fc0a8', .2))
    # roof with a lettered fascia, awning with struts
    for z0, z1, o, m in ((h, h + .05, .05, P2), (h + .05, h + .31, .14, P2), (h + .31, h + .35, .17, P2)): bx(b, -w - o, w + o, -d - o, d + o, z0, z1, m, .008 if L == 0 else 0)
    bx(b, -w - .10, w + .10, -d - .10, d + .10, h + .35, h + .36, Mat('8f9396', .8)); y0 = h + .075; [P.sign(Face(b, o, u), a, y0, c, y0 + .21, .012, 'banca') for o, u, a, c in (((-w, -d - .14, 0), (1, 0, 0), .35, 2.85), ((w, d + .14, 0), (-1, 0, 0), .35, 2.85), ((w + .14, -d, 0), (0, 1, 0), .1, 1.9), ((-w - .14, d, 0), (0, -1, 0), .1, 1.9))]
    stripes(b, -w - .02, w + .02, 11, [(-d - .10, 2.40), (-d - .55, 2.29), (-d - .92, 2.10)], L, .15)
    if L == 0: [b.tube([(x, -d - .02, 1.98), (x, -d - .90, 2.09)], .010, MD, 6) for x in (-w + .10, w - .10)]; b.tube([(-w, -d - .915, 2.095), (w, -d - .915, 2.095)], .012, MD, 6); b.box((-.8, .3, h + .52), (.70, .46, .32), ALU, .02, 1); [b.box((-.8, .062, h + .42 + .05 * k), (.60, .01, .014), DARK) for k in range(5)]
    # posters behind frames; a door on one side
    for k in range(3): x = .22 + k * .98; frame(b, B, x, .62, x + .80, 1.895, .05, .045, ALU); P.sign(B, x, .62, x + .80, 1.895, .02, 'cartaz')
    frame(b, Lf, .60, .62, 1.40, 1.895, .05, .045, ALU); P.sign(Lf, .60, .62, 1.40, 1.895, .02, 'cartaz')
    Rt.box(.52, .14, 1.36, 2.20, 0, .035, P2); 
    if L == 0: Rt.box(.60, 1.35, 1.28, 2.05, .035, .042, BLK); [Rt.box(.60, 1.37 + k * .085, 1.28, 1.40 + k * .085, .042, .060, ALU) for k in range(8)]; Rt.box(1.20, 1.02, 1.30, 1.05, .035, .085, CH); Rt.box(1.56, 1.30, 1.80, 1.62, .025, .12, GALV); [Rt.box(.49, z, .54, z + .12, 0, .06, MD) for z in (.4, 1.1, 1.8)]
    return P


def banco(L):
    """Park bench: cast-iron ends with armrests, slightly dished seat of hardwood slats."""
    P, b = new(1.9, .7, .9); P.solid(0, 0, 0, 1.8, .55, .8); wd = grain('9c6334', 'x', .6)
    if L > 1: b.box((0, -.04, .45), (1.8, .42, .05), wd); b.box((0, .22, .70), (1.8, .05, .30), wd); return P
    S_ = [(-.235, .452, -5), (-.135, .437, -2), (-.035, .432, 0), (.065, .437, 3)]; bk = [(.170, .545, -74), (.198, .660, -76), (.226, .775, -76)]
    for (y, z, a), hh in [(q, .088) for q in S_] + [(q, .096) for q in bk]: b.box((0, y, z), (1.80, hh, .030), wd, .010 if L == 0 else .006, 3 if L == 0 else 1, rot=mv(rx=a)[:3, :3])
    leg = [(-.265, 0), (-.215, 0), (-.200, .05), (-.180, .22), (-.150, .36), (-.06, .395), (.06, .395), (.115, .36), (.145, .20), (.175, .05), (.185, 0), (.245, 0), (.235, .05), (.195, .24), (.170, .40), (.205, .56), (.262, .82), (.250, .845), (.232, .83), (.165, .55), (.125, .425), (.07, .418), (-.24, .435), (-.262, .42), (-.245, .30), (-.262, .05)]
    arm = [(-.262, .43), (-.232, .43), (-.225, .56), (-.19, .615), (-.10, .628), (.05, .632), (.188, .632), (.196, .655), (.05, .657), (-.12, .655), (-.215, .640), (-.252, .585)]
    if L == 0: leg, arm = chaikin(leg), chaikin(arm)
    for x in (-.80, .80) + ((0.,) if L == 0 else ()):
        slab(b, leg, x - .022, x + .022, IRON, .006 if L == 0 else 0)
        if x: slab(b, arm, x - .022, x + .022, IRON, .006 if L == 0 else 0)
        if L == 0 and x: a = np.linspace(0, 1.7 * math.pi, 14); r = .075 - .010 * a; b.tube(np.c_[0 * a + x, -.06 + r * np.cos(a), .27 + r * np.sin(a)], .009, IRON, 5); [b.box((x, y, .006), (.075, .07, .012), IRON, .003) for y in (-.24, .215)]
    if L == 0: [b.revolve([(.009, 0), (.007, .004), (0, .005)], STEEL, 6, 'z', (s * .80, y, z + .016)) for s in (-1, 1) for y, z, _ in S_]
    return P


def lixeira(L):
    """Pole-mounted litter bin with a hood."""
    P, b = new(.5, .5, 1); P.solid(0, 0, 0, .5, .5, 1)
    if L == 2: b.box((0, -.02, .64), (.40, .32, .60), ORA); b.box((0, .20, .5), (.05, .05, 1.0), GALV); return P
    k = 5 if L == 0 else 2; o = lambda w, d, r: rrect(w, d, r, k); c = (0, -.03)
    loft(b, [ring3(o(.24, .18, .05), .335, c), ring3(o(.29, .22, .06), .345, c), ring3(o(.315, .245, .065), .42, c), ring3(o(.40, .315, .075), .83, c), ring3(o(.425, .34, .08), .845, c), ring3(o(.425, .34, .08), .875, c), ring3(o(.395, .31, .07), .885, c)], ORA)
    H = [ring3(o(.40, .315, .075), .86, c), ring3(o(.40, .315, .075), 1.00, c), ring3(o(.385, .30, .075), 1.035, c), ring3(o(.33, .25, .07), 1.06, c), ring3(o(.18, .12, .05), 1.072, c)]; loft(b, H, Mat('c9500f', .5))
    b.box((0, -.187, .945), (.29, .012, .105), BLK, .004 if L == 0 else 0); b.box((0, -.03 + .315 / 2 + .001, .945), (.26, .012, .09), BLK) if L == 0 else None
    b.tube([(0, .205, .0), (0, .205, 1.10)], .027, GALV, 12 if L == 0 else 6)
    if L == 0:
        b.revolve([(0, 1.095), (.034, 1.095), (.034, 1.115), (0, 1.13)], GALV, 12, 'z', (0, .205, 0)); [b.box((0, .172, z), (.11, .05, .045), STEEL, .006) for z in (.50, .78)]; [b.box((0, .205, z), (.075, .075, .035), STEEL, .006) for z in (.50, .78)]; q = Builder(); foot(q, .17, 0); b.merge(q, mv(0, .205, 0))
        [b.box((s * .115, -.030 - .315 / 2 * .93, .60), (.012, .010, .36), Mat('d2570f', .5), .003, 1, rot=mv(rx=-4.5)[:3, :3]) for s in (-1, 1)]; b.box((0, -.185, .885 - .055), (.30, .004, .028), WHITE); text(b, 'LIXO', .085, WHITE, mv(0, -.1755, .665, rx=4.6) @ RX, w=.15); text(b, 'CIDADE LIMPA', .020, WHITE, mv(0, -.1655, .565, rx=4.6) @ RX, res=1)
    return P


def ponto(L):
    """Bus shelter with a bench, a lit poster box and the stop sign."""
    P, b = new(4.2, 1.8, 2.7); P.solid(0, .72, 0, 3.9, .12, 2.6); P.solid(0, .35, 0, 3.0, .4, .5); P.solid(2.0, .05, 0, .16, 1.3, 2.2); P.light((0, 0, 2.3), 'f4f7ff', 7); FR = Mat('33393d', .45, .6); n = [12, 5, 3][L]; t = np.linspace(0, 1, n)
    prof = [(.98 - 1.96 * a, 2.40 + .27 * math.sin(.25 + a * 2.25)) for a in t]; W = 2.12
    top = np.array([[(-W, y, z), (W, y, z)] for y, z in prof]); th = .055; b.grid(top, P1, flip=False); b.grid(top - (0, 0, th), CREAMP, flip=True)
    for s in (-1, 1): A = np.array([[(s * W, y, z), (s * W, y, z - th)] for y, z in prof]); b.grid(A, P1, flip=s > 0)
    [b.poly([(-W, y, z - th), (W, y, z - th), (W, y, z), (-W, y, z)], P1, flip=f) for (y, z), f in ((prof[0], True), (prof[-1], False))]
    for x in (-1.92, 0, 1.92):
        b.tube([(x, .74, 0), (x, .74, 2.52)], .046, FR, [10, 6, 4][L])
        if L < 2: b.tube([(x, .74, 2.10), (x, .40, 2.44), (x, -.10, 2.60), (x, -.62, 2.55)], [.034, .034, .028, .020], FR, [8, 4][L])
        if L == 0: q = Builder(); foot(q, .20, 0, FR); b.merge(q, mv(x, .74, 0))
    if L == 2: b.box((0, .74, 1.2), (3.8, .03, 1.5), Mat('8fb0b4', .2)); b.box((2.02, .05, 1.2), (.14, 1.2, 2.0), FR)
    else:       # back screen: frosted glass strips between rails, readable from both sides
        gl = Mat('a9c8c6', .12, .1); m = 9 if L == 0 else 4
        for x0, x1 in ((-1.87, -.05), (.05, 1.87)):
            for z in (.30, 2.02): b.box(((x0 + x1) / 2, .74, z), (x1 - x0, .035, .045), FR, .004 if L == 0 else 0)
            for i in range(m): a = x0 + (x1 - x0) * (i + .5) / m; b.box((a, .74, 1.16), ((x1 - x0) / m * .80, .012, 1.68), gl)
        sl = grain('a56b38', 'x', .6)
        for k, y in enumerate((.18, .285, .39, .495)): b.box((0, y, .455 - (.006 if k in (1, 2) else 0)), (3.0, .092, .032), sl, .008 if L == 0 else 0, 2 if L == 0 else 1)
        for x in (-1.25, 0, 1.25): slab(b, [(.12, .40), (.16, .435), (.52, .435), (.56, .40), (.40, .385), (.375, .05), (.47, .018), (.47, 0), (.21, 0), (.21, .018), (.305, .05), (.28, .385)], x - .03, x + .03, FR, .006 if L == 0 else 0)
        if L == 0: [b.tube([(x, .20, .47), (x, .20, .66), (x, .24, .70), (x, .44, .70), (x, .48, .66), (x, .48, .47)], .012, FR, 6) for x in (-.62, .62)]
        # poster box on the right end
        b.box((2.02, .05, 1.17), (.16, 1.16, 1.86), FR, .025 if L == 0 else 0, 2 if L == 0 else 1); [b.box((2.02, y, .13), (.10, .10, .26), FR) for y in (-.40, .50)]
    for o, u in (((2.102, -.42, 0), (0, 1, 0)), ((1.938, .52, 0), (0, -1, 0))): P.sign(Face(b, o, u), 0, .42, .94, 1.92, .005, 'cartaz')
    P.sign(Face(b, (-1.68, .732, 0), (1, 0, 0)), .0, .78, .72, 1.93, .004, 'linhas')
    # stop sign on its own post, plate seen from along the road
    x, y = -1.98, -.78; b.tube([(x, y, 0), (x, y, 2.72)], .026, GALV, [10, 5, 3][L]); q = Builder(); q.extrude(rrect(.46, .62, .05, 4 if L == 0 else 1), -.006, .006, BLU, True, True)
    if L < 2:
        for s in (1, -1):
            g = Builder(); g.extrude(rrect(.27, .27, .035, 3 if L == 0 else 1), .006, .0085, WHITE, True, False)
            if L == 0: g.extrude([(a, c + .02) for a, c in rrect(.215, .10, .012, 2)], .0085, .0105, BLU, True, False); [g.extrude([(a + .072 * k, c - .072) for a, c in rrect(.040, .024, .008, 2)], .0085, .0105, YEL, True, False) for k in (-1, 1)]; [g.extrude([(a + .075 * k, c - .148) for a, c in rrect(.045, .035, .008, 2)], .006, .0085, WHITE, True, False) for k in (-1, 1)]; text(g, 'ÔNIBUS', .062, WHITE, mv(0, -.235, .0085), w=.36)
            q.merge(g, mv(0, .045, 0) if s > 0 else mv(0, .045, 0, ry=180))
    b.merge(q, mv(x + .26, y, 2.36) @ RX); return P


def plate(b, o, M, face, back=GALV, t=.004):
    q = Builder(); q.extrude(o, -t, 0, back, False, True, side=back); q.poly([(x, y, 0) for x, y in o], face); b.merge(q, M)


def placa(L, kind='pare'):
    """Stop sign, or street names on two crossed plates."""
    P, b = new(.7, .3, 2.6); P.solid(0, 0, 0, .1, .1, 2.5); hh = 2.62 if kind == 'pare' else 2.24; b.tube([(0, 0, 0), (0, 0, hh)], .028, GALV, [12, 5, 3][L])
    if L == 0: b.revolve([(0, hh - .005), (.034, hh - .005), (.034, hh + .010), (0, hh + .024)], GALV, 12, 'z')
    if kind == 'pare':
        o = lambda r: [(r * math.cos(a), r * math.sin(a)) for a in (np.arange(8) + .5) * TAU / 8]; M = mv(0, -.052, 2.28) @ RX; plate(b, o(.385), M, WHITE)
        for r, z, m in ((.362, .0012, RED),): b.poly([(M @ np.array([x, y, z, 1.]))[:3] for x, y in o(r)], m)
        if L < 2: text(b, 'PARE', .215, WHITE, M @ mv(0, 0, .0026), w=.56, res=3 if L == 0 else 1)
        if L == 0: [b.box((0, -.032, z), (.24, .030, .036), GALV, .004) for z in (2.12, 2.44)]; [b.box((0, .002, z), (.072, .070, .030), GALV, .006) for z in (2.12, 2.44)]; [b.revolve([(.009, 0), (.007, .004), (0, .005)], STEEL, 6, 'y', (x, -.0575, z), flip=False) for x in (-.09, .09) for z in (2.12, 2.44)]
    else:
        if L == 0: b.box((0, 0, 2.245), (.13, .05, .035), GALV, .006); b.box((0, 0, 2.47), (.05, .05, .05), GALV, .008)
        for z, r in ((2.365, 0), (2.60, 90)):
            o = rrect(.96, .215, .03, 4 if L == 0 else 1); R4 = mv(0, 0, z, rz=r)
            for s in (0, 180): plate(b, o, R4 @ mv(0, 0, 0, rz=s) @ mv(0, -.0045 if L else -.0045, 0) @ RX, NAVY if 0 else BLU, BLU, .004)
            for s in (0, 180): M = R4 @ mv(rz=s); c, u = M[:3, :3] @ V3(-.46, -.0055, 0) + (0, 0, z - .09), M[:3, :3] @ V3(1, 0, 0); P.sign(Face(b, c, u), 0, 0, .92, .18, .001, 'rua' if r == 0 else 'rua2')
    return P


def cone(L):
    P, b = new(.4, .4, .7); P.solid(0, 0, 0, .3, .3, .66); n = [22, 10, 6][L]
    if L == 2: b.revolve([(.15, 0), (.03, .68), (0, .69)], ORA, n, 'z'); return P
    loft(b, [ring3(rrect(.37, .37, .04, 4 if L == 0 else 1), 0), ring3(rrect(.38, .38, .045, 4 if L == 0 else 1), .012), ring3(rrect(.37, .37, .045, 4 if L == 0 else 1), .034), ring3(rrect(.34, .34, .05, 4 if L == 0 else 1), .042)], ORA)
    r = lambda z: .142 - .108 * (z - .04) / .64; W2 = Mat('eeeee8', .3); q = [(0, .040), (.155, .040), (.142, .058), (r(.26), .26)]; b.revolve(q, ORA, n, 'z'); b.revolve([(r(.26) + .0015, .26), (r(.40) + .0015, .40)], W2, n, 'z'); b.revolve([(r(.40), .40), (r(.47), .47)], ORA, n, 'z'); b.revolve([(r(.47) + .0015, .47), (r(.55) + .0015, .55)], W2, n, 'z'); b.revolve([(r(.55), .55), (.036, .675), (.030, .69), (.020, .692), (.018, .66)], ORA, n, 'z', flip=False); return P


def barreira(L):
    """Two water-filled plastic barriers, orange and white, pinned together."""
    P, b = new(2.4, .6, .85); P.solid(0, 0, 0, 2.4, .5, .82); pr = [(-.29, 0), (-.30, .02), (-.30, .13), (-.285, .15), (-.150, .36), (-.105, .78), (-.085, .82), (.085, .82), (.105, .78), (.150, .36), (.285, .15), (.30, .13), (.30, .02), (.29, 0)]
    for s, m, m2 in ((-1, ORA, WHITE), (1, Mat('ecebe5', .5), ORA)):
        x0, x1 = (-1.195, -.012) if s < 0 else (.012, 1.195)
        if L == 2: slab(b, pr[::2] + [pr[-1]], x0, x1, m); continue
        slab(b, pr, x0, x1, m, .02 if L == 0 else 0); c = (x0 + x1) / 2
        if L == 0:
            for f in (-1, 1):
                for dx in (-.30, .0, .30): b.box((c + dx, f * .137, .56), (.20, .020, .30), m, .008, 1, rot=mv(rx=f * -6.2)[:3, :3])
                [b.box((c + dx, f * .297, .055), (.20, .014, .075), BLK, .003) for dx in (-.28, .28)]; b.box((c, f * .224, .255), (.92, .010, .06), m2, .002, 1, rot=mv(rx=f * -32)[:3, :3])
            b.revolve([(0, .815), (.052, .815), (.052, .838), (.035, .842), (0, .842)], BLK, 12, 'z', (c - .35, 0, 0)); b.box((c + .33, 0, .835), (.10, .05, .035), YEL, .008); b.revolve([(0, 0), (.028, 0), (.028, .012), (0, .012)], BLK, 8, 'y', (c + .45, .286, .09))
    if L == 0: b.tube([(0, 0, .30), (0, 0, .86)], .016, STEEL, 8); b.tube([(0, 0, .86), (.05, 0, .88)], .012, STEEL, 6)
    return P


def sandbag(b, c, l, w, h, rz=0.):
    """Sagging sack with pinched, sewn ends."""
    q = Builder(); m = Mat('a58860', .95); t = np.linspace(-1, 1, 11); a = np.arange(16) * TAU / 16; R_ = []
    for u in t:
        k = (1 - abs(u) ** 4.5) ** .42 if abs(u) < 1 else 0; ww = w / 2 * (.72 + .28 * k); hh = max(h * k, .010); y = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .72 * ww; z = hh * (.5 + .5 * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .8); R_.append(np.c_[np.full(16, u * l / 2 * (1 - .05 * (1 - np.abs(y / ww)))), y, np.maximum(z + (.02 * (1 - k)) * 1, .001) + .004 * np.sin(y * 60 + u * 7) * k])
    loft(q, R_, m); [q.tube([(s * l * .455, y0, .022), (s * l * .462, 0, .034), (s * l * .455, -y0, .022)], .004, Mat('6f5a3a', .9), 5) for s in (1, -1) for y0 in (w * .30,)]; b.merge(q, mv(*c, rz=rz)); return b


def cavalete(L):
    """Road-works barricade with a flashing lamp."""
    P, b = new(1.6, .6, 1.1); P.solid(0, 0, 0, 1.6, .4, 1.05)
    for z in (.93, .62) if L < 2 else (.8,):
        if L < 2:
            b.box((0, -.030, z), (1.60, .022, .205), WHITE, .003 if L == 0 else 0); n = 6
            for i in range(n):
                a = -.78 + 1.56 * i / n; g = 1.56 / n * .5; q = [(a + .09, z - .100), (a + .09 + g, z - .100), (a + g - .02, z + .100), (a - .02, z + .100)]; q = [(min(max(x, -.795), .795), zz) for x, zz in q]; b.poly([(x, -.0425, zz) for x, zz in q], ORA); b.poly([(x, -.0175, zz) for x, zz in q], ORA, flip=True)
        else: b.box((0, -.03, z), (1.6, .03, .5), ORA)
    if L < 2:
        for s in (-1, 1):
            [b.tube([(s * .62, y, 0), (s * .62, 0, 1.10)], .020, GALV, 8 if L == 0 else 4) for y in (-.28, .28)]
            if L == 0: b.box((s * .62, 0, .34), (.024, .36, .024), GALV); b.box((s * .62, 0, 1.10), (.06, .06, .05), GALV, .006); [b.box((s * .62, y, .012), (.05, .08, .024), BLK, .004) for y in (-.285, .285)]; sandbag(b, (s * .62, -.30, .0), .40, .19, .095, s * 7)
        b.box((.62, -.005, 1.165), (.10, .06, .09), YEL, .012, 1); b.sphere((.62, -.005, 1.255), (.062, .035, .062), Mat('ff9a20', .3, 0, 'lamp'), 8 if L == 0 else 5, 12 if L == 0 else 6)
    return P


def cacamba(L):
    """Skip full of rubble."""
    P, b = new(3.2, 1.8, 1.4); P.solid(0, 0, 0, 3.0, 1.7, 1.35); A = [(-1.08, .10), (1.08, .10), (1.58, 1.28), (-1.58, 1.28)]; q = Builder(); q.extrude(A, -.84, .84, P1, True, True); M = np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1.]]); b.merge(q, M)
    b.box((0, 0, 1.290), (2.96, 1.52, .02), Mat('7a6a55', 1.)); [b.box((0, s * .86, 1.275), (3.26, .09, .09), P1, .012 if L == 0 else 0) for s in (1, -1)]; [b.box((s * 1.585, 0, 1.275), (.09, 1.80, .09), P1, .012 if L == 0 else 0) for s in (1, -1)]
    if L < 2: [b.box((x, 0, .05), (.12, 1.5, .10), P1) for x in (-.8, .8)]; [b.box((x, s * .86, .68), (.09, .05, 1.12), P1, .01 if L == 0 else 0) for x in (-.85, 0, .85) for s in (1, -1)]
    if L == 0:
        rg = P.rg
        for i in range(34):
            k = i % 5; s = rg.uniform(.10, .30); c = (rg.uniform(-1.25, 1.25), rg.uniform(-.58, .58), 1.33 + rg.uniform(-.02, .10)); R3 = mv(rx=rg.uniform(-40, 40), ry=rg.uniform(-40, 40), rz=rg.uniform(0, 360))[:3, :3]
            if k == 4: b.box(c, (rg.uniform(.5, 1.0), .09, .03), grain('9a7a52'), .003, rot=mv(rx=rg.uniform(-15, 15), ry=rg.uniform(-18, 18), rz=rg.uniform(0, 360))[:3, :3])
            else: b.box(c, (s, s * rg.uniform(.6, .9), s * rg.uniform(.35, .7)), (CONC, Mat('b5694a', .95), CONCD, Mat('c9b9a0', .95))[k], s * .12, 1, rot=R3)
        for s in (1, -1):
            for x in (-1.15, 1.15): b.tube([(x, s * .88, .98), (x, s * .99, .98)], .040, DARK, 10); b.tube([(x, s * .985, .98), (x, s * 1.0, .98)], .055, DARK, 10)
            text(b, 'ENTULHO', .17, WHITE, mv(-.425 * s, -s * .8415, .80, rz=0 if s > 0 else 180) @ RX, f='anton-latin-400', w=.70, res=1); text(b, 'DISK 3344-0110', .075, WHITE, mv(.42 * s, -s * .8415, .80, rz=0 if s > 0 else 180) @ RX, w=.62, res=1); [b.box((-1.1 + 2.2 * k / 9 + .0, -s * .905, 1.275), (.12, .004, .07), (WHITE, RED)[k % 2]) for k in range(10)]
    return P


def container(L):
    """Corrugated 6 m shipping container."""
    P, b = new(2.44, 6.06, 2.6); P.solid(0, 0, 0, 2.44, 6.06, 2.6); w, d, h = 1.22, 3.03, 2.6; n = 26 if L == 0 else 1
    for s in (1, -1):
        if L == 0:
            ys = []; o = []
            for i in range(n): y0 = -d + .1 + (2 * d - .2) * i / n; p = (2 * d - .2) / n; ys += [y0, y0 + p * .3, y0 + p * .5, y0 + p * .8]; o += [0, 0, -.035, -.035]
            ys.append(d - .1); o.append(0); b.grid(np.array([[(s * (w - .02 + a), y, .14), (s * (w - .02 + a), y, h - .1)] for y, a in zip(ys, o)]), None, flip=s < 0, matfn=lambda i, j: (P1, RIB1, RIB2, RIB1)[i % 4])
        else: b.poly([(s * (w - .03), -s * d, .1), (s * (w - .03), s * d, .1), (s * (w - .03), s * d, h), (s * (w - .03), -s * d, h)], P1)
        [b.box((s * (w - .05), y, h / 2), (.11, .11, h), P1) for y in (-d + .055, d - .055)]; [b.box((s * (w - .05), 0, z), (.10, 2 * d, .13), P1) for z in (.07, h - .065)] if L < 2 else None
    b.box((0, 0, h - .05), (2 * w - .1, 2 * d - .06, .08), P1); b.box((0, 0, .12), (2 * w - .1, 2 * d - .06, .06), DARK)
    if L == 0:      # corrugated back wall and roof, pressed steel corner castings
        xs = []; o = []
        for i in range(9): p = (2 * w - .22) / 9; x0 = -w + .11 + p * i; xs += [x0, x0 + p * .3, x0 + p * .5, x0 + p * .8]; o += [0, 0, -.035, -.035]
        xs.append(w - .11); o.append(0); b.grid(np.array([[(x, d - .02 + a, .14), (x, d - .02 + a, h - .1)] for x, a in zip(xs, o)]), None, flip=True, matfn=lambda i, j: (P1, RIB1, RIB2, RIB1)[i % 4])
        ys = np.linspace(-d + .16, d - .16, 25); [b.box((0, (a + c) / 2, h - .004), (2 * w - .30, (c - a) * .45, .016), P1, .004) for a, c in zip(ys, ys[1:])]
        for sx in (1, -1):
            for sy in (1, -1):
                for z in (.06, h - .06): b.box((sx * (w - .075), sy * (d - .085), z), (.166, .184, .130), P1, .008); b.box((sx * (w + .006), sy * (d - .085), z), (.004, .075, .050), BLK); b.box((sx * (w - .075), sy * (d + .006), z), (.075, .004, .050), BLK)
    else: b.box((0, d - .05, h / 2), (2 * w - .15, .05, h - .16), P1)
    b.box((0, -d + .05, h / 2), (2 * w - .15, .05, h - .16), P1)
    if L == 0:
        for s in (1, -1): [b.box((s * (w / 2 - .02), -d + .018, z), (w - .26, .012, .30), P1, .004) for z in (.42, .86, 1.30, 1.74, 2.18)]
        b.box((0, -d + .018, h / 2), (.030, .020, h - .2), BLK)
        for x in (-.86, -.30, .30, .86):
            b.tube([(x, -d - .022, .12), (x, -d - .022, h - .11)], .017, STEEL, 8); [b.box((x, -d - .012, z), (.09, .045, .06), STEEL, .006) for z in (.17, .75, 1.95, h - .16)]; b.box((x + (.10 if x < 0 else -.10), -d - .045, 1.10), (.24, .018, .035), STEEL, .005); b.box((x + (.20 if x < 0 else -.20), -d - .020, 1.10), (.05, .05, .08), STEEL, .006)
        [b.box((s * (w - .10), -d + .005, z), (.05, .05, .14), STEEL, .006) for s in (1, -1) for z in (.40, .98, 1.56, 2.14)]
    P.sign(Face(b, (-w, -d - .002, 0), (1, 0, 0)), 1.36, 2.02, 2.30, 2.32, .018, 'cont')
    for o, u in (((w, -d, 0), (0, 1, 0)), ((-w, d, 0), (0, -1, 0))): P.sign(Face(b, o, u), 4.20, 1.92, 5.75, 2.36, .004, 'marca')
    return P


def pallet(L, n=0):
    P, b = new(1.2, 1.0, .15); P.solid(0, 0, 0, 1.2, 1.0, .15); rg = P.rg; c = ('b28d5e', 'a57f52', 'bd9a6c')
    if L == 2: b.box((0, 0, .075), (1.2, 1.0, .15), Mat('a88457', .9)); return P
    for i, x in enumerate(np.linspace(-.55, .55, 7)): b.box((x, 0, .133), (.098, 1.0, .020), grain(c[i % 3], 'y', .85), .003 if L == 0 else 0)
    for y in (-.45, 0, .45): b.box((0, y, .112), (1.2, .095, .020), grain(c[1], 'x', .85)); [b.box((x, y, .062), (.13, .095, .080), grain(c[2], 'x', .85)) for x in (-.535, 0, .535)]; b.box((0, y, .011), (1.2, .095, .020), grain(c[0], 'x', .85))
    if L == 0: [b.revolve([(.005, 0), (0, .0015)], STEEL, 5, 'z', (x + dx, y, .143)) for x in np.linspace(-.55, .55, 7) for y in (-.45, 0, .45) for dx in (-.02, .02)]
    return P


def caixa(L, s=.9):
    """Wooden crate: planks behind a braced frame, stencilled."""
    P, b = new(s, s, s); P.solid(0, 0, 0, s, s, s); h = s / 2; rg = P.rg; pal = ('b98f5c', 'ab8150', 'c49b68', 'a1774a'); e = .055 * s / .9 + .02
    if L == 2: b.box((0, 0, h), (s, s, s), Mat('a57c4c', .85)); return P
    if L == 1: b.box((0, 0, h), (s - .05, s - .05, s - .05), Mat('a57c4c', .85))
    else: b.box((0, 0, h), (s - .08, s - .08, s - .08), Mat('3b2a1a', 1.))
    n = 5 if s < 1 else 7; w = (s - .02) / n; o = h - .030
    for f in range(6):
        M = [mv(0, 0, h), mv(0, 0, h, rz=90), mv(0, 0, h, rz=180), mv(0, 0, h, rz=270), mv(0, 0, h, rx=-90), mv(0, 0, h, rx=90)][f]; q = Builder(); g = lambda c, a: grain(c, ('x', 'y', 'x', 'y', 'x', 'x')[f] if a == 'x' else ('z', 'z', 'z', 'z', 'y', 'y')[f], .8)
        if L == 0: [q.box((0, -o + .012, -h + .01 + w * (i + .5)), (s - .03, .018, w - .008), g(pal[int(rg.integers(4))], 'x'), .003) for i in range(n)]
        fr = pal[3]; [q.box((0, -h + .012, k * (h - e / 2 - .004)), (s, .024, e), g(fr, 'x'), .004 if L == 0 else 0) for k in (-1, 1)]; [q.box((k * (h - e / 2 - .004), -h + .012, 0), (e, .024, s - 2 * e - .008), g(fr, 'z'), .004 if L == 0 else 0) for k in (-1, 1)]
        if L == 0:
            if f < 4 and f % 2 == 0: l = math.hypot(s - 2 * e, s - 2 * e) - e * .9; q.box((0, -h + .012, 0), (l, .022, e * .92), Mat(fr, .8), .004, rot=mv(ry=-45)[:3, :3])
            [q.revolve([(.006, 0), (.004, .002), (0, .0025)], STEEL, 5, 'y', (a * (h - e / 2 - .004), -h, c * (h - e / 2 - .004)), flip=False) for a in (-1, 1) for c in (-1, 1)]
            if f in (1, 3): k = s / .9; text(q, 'FRÁGIL', .085 * k, Mat('3a1a12', .9), mv(0, -o - .0005 + .002, .09 * k) @ RX, f='anton-latin-400', w=.40 * k, res=1); text(q, 'SÃO TELMO', .035 * k, Mat('3a1a12', .9), mv(0, -o - .0005 + .002, -.02 * k) @ RX, f='anton-latin-400', w=.30 * k, res=1); [q.add([(x - .035 * k, -o + .0015, -.17 * k), (x + .035 * k, -o + .0015, -.17 * k), (x, -o + .0015, -.10 * k), (x - .012 * k, -o + .0015, -.24 * k), (x + .012 * k, -o + .0015, -.24 * k), (x + .012 * k, -o + .0015, -.17 * k), (x - .012 * k, -o + .0015, -.17 * k)], [(0, 1, 2), (3, 4, 5, 6)], Mat('3a1a12', .9)) for x in (-.07 * k, .07 * k)]
        b.merge(q, M)
    return P


def barril(L):
    """200-litre steel drum."""
    P, b = new(.6, .6, .9); P.solid(0, 0, 0, .58, .58, .9); n = [28, 10, 6][L]
    b.revolve([(0, .012), (.272, .012), (.275, 0), (.292, 0), (.292, .022), (.281, .028), (.281, .285), (.293, .298), (.293, .316), (.281, .329), (.281, .571), (.293, .584), (.293, .602), (.281, .615), (.281, .872), (.292, .878), (.292, .900), (.275, .900), (.272, .882), (0, .882)] if L == 0 else [(0, 0), (.288, 0), (.288, .9), (0, .9)], P1, n, 'z')
    if L == 0: b.revolve([(0, .882), (.034, .882), (.034, .896), (.024, .898), (0, .894)], STEEL, 12, 'z', (.17, .04, 0)); b.revolve([(0, .882), (.017, .882), (.017, .893), (0, .893)], STEEL, 8, 'z', (-.18, -.05, 0)); a = np.linspace(-.52, .52, 9); [b.grid(np.array([[(math.sin(t) * .2822, -math.cos(t) * .2822, z) for t in a] for z in (z0, z1)]), m, flip=True) for z0, z1, m in ((.36, .54, CREAMP),)]
    if L == 0:
        q = Builder(); text(q, 'ÓLEO', .036, BLK, mv(.055, .488)); text(q, 'SÃO TELMO · 200 L', .013, BLK, mv(.055, .447)); text(q, 'INFLAMÁVEL', .018, RED, mv(.055, .408)); q.poly([(-.085, .395, 0), (-.030, .45, 0), (-.085, .505, 0), (-.14, .45, 0)], RED); q.poly([(-.085, .405, .0004), (-.040, .45, .0004), (-.085, .495, .0004), (-.13, .45, .0004)], CREAMP); q.poly([(-.085, .422, .0008), (-.064, .432, .0008), (-.062, .452, .0008), (-.074, .466, .0008), (-.078, .488, .0008), (-.098, .464, .0008), (-.108, .444, .0008), (-.104, .430, .0008)], RED)
        V = q.verts(); w_ = V[:, 0] / .2822; q.V = [np.c_[np.sin(w_) * (.2834 + V[:, 2]), -np.cos(w_) * (.2834 + V[:, 2]), V[:, 1]]]; b.merge(q)
    return P


def guardasol(L):
    """Beach umbrella: eight taut panels, ribs, scalloped valance."""
    P, b = new(2.4, 2.4, 2.3); P.solid(0, 0, 0, .1, .1, 2.2); b.tube([(0, 0, 0), (0, 0, 2.30)], .019, WHITE, [10, 5, 3][L]); m = 8; k = [7, 4, 2][L]; q = [(0.03, 2.335), (.32, 2.300), (.62, 2.215), (.90, 2.085), (1.16, 1.905)] if L == 0 else [(0.03, 2.33), (.62, 2.215), (1.16, 1.905)]; n = m * k; a = np.arange(n + 1) * TAU / n
    dip = lambda t, r: 1 - .055 * (r / 1.16) * abs(math.sin(t * m / 2)); G = np.array([[(r * dip(t, r) * math.cos(t), r * dip(t, r) * math.sin(t), z - .045 * (r / 1.16) ** 2 * abs(math.sin(t * m / 2)) * -1.) for t in a] for r, z in q]); mf = lambda i, j: (CLO1, CLO2)[(j // k) % 2]
    b.grid(G, None, flip=False, matfn=mf); b.grid(G - (0, 0, .010), None, flip=True, matfn=mf)
    if L < 2: e = G[-1]; f = e * (1.004, 1.004, 1) - [(0, 0, .11 - .035 * abs(math.sin(t * m * (2 if L == 0 else 1)))) for t in a]; b.grid(np.array([e, f]), None, flip=False, matfn=mf); b.grid(np.array([e, f]) * (.994, .994, 1), None, flip=True, matfn=mf)
    if L == 0:
        for t in np.arange(m) * TAU / m: c, s = math.cos(t), math.sin(t); b.tube([(r * c, r * s, z - .020) for r, z in q], .0045, STEEL, 4); b.tube([(.02 * c, .02 * s, 1.86), (.60 * c, .60 * s, 2.195)], .0045, STEEL, 4); b.sphere((1.165 * c, 1.165 * s, 1.895), .010, WHITE, 5, 6)
        b.revolve([(0, 1.83), (.032, 1.83), (.032, 1.89), (0, 1.89)], WHITE, 12, 'z'); b.revolve([(0, 2.325), (.042, 2.33), (.030, 2.36), (.014, 2.375), (.010, 2.42), (0, 2.43)], WHITE, 12, 'z'); b.revolve([(0, .88), (.028, .88), (.028, .96), (0, .96)], BLU, 10, 'z'); b.revolve([(.17, 0), (.10, .05), (.03, .09), (0, .10)], Mat('d9c08c', 1.), 12, 'z')
    return P


def cadeira(L):
    """Folding beach chair with a sagging striped sling."""
    P, b = new(.6, .9, .8); P.solid(0, 0, 0, .55, .8, .5); al = ALU; w = .255
    if L == 2: b.box((0, -.05, .26), (.52, .5, .03), CLO1); b.box((0, .32, .55), (.52, .03, .55), CLO1, rot=mv(rx=-32)[:3, :3]); return P
    n = [12, 7][L]
    for s in (-1, 1):
        b.tube([(s * w, -.36, .015), (s * w, -.385, .06), (s * w, -.36, .305), (s * w, -.33, .335), (s * w, .06, .235), (s * w, .13, .235), (s * w, .47, .83), (s * w, .465, .86)], .0115, al, n); b.tube([(s * (w + .024), .40, .015), (s * (w + .024), .37, .03), (s * (w + .024), -.05, .285)], .0105, al, n); b.tube([(s * (w + .024), -.26, .32), (s * (w + .024), -.26, .47), (s * (w + .024), .20, .485)], .010, al, n)
        b.box((s * (w + .024), -.04, .498), (.045, .40, .018), Mat('f3f1ea', .4), .007 if L == 0 else 0, 2)
        if L == 0: [b.revolve([(0, 0), (.011, 0), (.011, .010), (0, .012)], STEEL, 8, 'x', (s * (w + .008) + (0 if s > 0 else -.010), y, z)) for y, z in ((-.05, .285), (-.26, .32), (.20, .375))]; b.box((s * w, -.365, .010), (.03, .05, .020), BLK, .004); b.box((s * (w + .024), .395, .010), (.03, .05, .020), BLK, .004)
    b.tube([(-w, -.36, .305), (w, -.36, .305)], .010, al, n); b.tube([(-w, .465, .85), (w, .465, .85)], .010, al, n); b.tube([(-w, -.385, .06), (w, -.385, .06)], .009, al, n); b.tube([(-w - .024, .40, .02), (w + .024, .40, .02)], .009, al, n)
    m = 22 if L == 0 else 10; s_ = np.linspace(0, 1, m + 1); pth = np.array([(-.350, .322), (-.18, .262), (.02, .205), (.120, .225), (.27, .475), (.455, .845)]); Q = resample(catmull(pth, 8), s_); X = np.linspace(-1, 1, 5 if L == 0 else 3); G = np.array([[(x * (w - .004), y, z - .022 * (1 - x * x)) for x in X] for y, z in Q]); mf = lambda i, j: (CLO1, CLO2)[(i // 1) % 2]
    b.grid(G, None, flip=True, matfn=mf); b.grid(G - (0, 0, .006), None, flip=False, matfn=mf)
    if L == 0: b.box((0, .455, .80), (.40, .05, .10), CLO2, .022, 3, rot=mv(rx=-28)[:3, :3])
    return P


def volei(L):
    P, b = new(9, .4, 2.5); [P.solid(s * 4.4, 0, 0, .15, .15, 2.4) for s in (1, -1)]; P.solid(0, 0, 1.45, 8.8, .06, 1.0); NT = Mat('2a2d30', .9); TP = Mat('f2c531', .7)
    for s in (1, -1):
        b.tube([(s * 4.4, 0, 0), (s * 4.4, 0, 2.52)], .048, grain('8b6238', 'z'), [10, 6, 4][L])
        if L == 0: b.revolve([(0, .0), (.085, .0), (.085, 1.7), (0, 1.72)], BLU, 12, 'z', (s * 4.4, 0, 0)); b.revolve([(0, 2.50), (.055, 2.50), (.05, 2.55), (0, 2.56)], WHITE, 10, 'z', (s * 4.4, 0, 0)); [b.tube([(s * 4.4, 0, 2.42), (s * 5.4, y, .0)], .004, WHITE, 4, caps=False) for y in (-.7, .7)]; [b.tube([(s * 4.36, 0, z), (s * 4.12, 0, z)], .004, WHITE, 4, caps=False) for z in (2.42, 1.47)]
    if L < 2: [b.box((0, 0, z), (8.3, .022, .065), TP) for z in (2.42, 1.47)]; [b.box((s * 4.13, 0, 1.945), (.055, .020, .98), TP) for s in (1, -1)]; m = 64 if L == 0 else 16; [b.box((-4.1 + 8.2 * i / m, 0, 1.94), (.010, .006, .90), NT) for i in range(1, m)]; [b.box((0, 0, 1.51 + .105 * i), (8.2, .006, .010), NT) for i in range(1, 9)]; [b.box((s * 3.95, -.018, 1.95 + .2 * i), (.012, .012, .2), (RED, WHITE)[i % 2]) for s in (1, -1) for i in range(-2, 5)] if L == 0 else None
    return P


def mesa(L):
    """Bar table and four folding chairs, the sidewalk classic."""
    P, b = new(2, 2, .8); P.solid(0, 0, 0, .8, .8, .74); fr = P1
    if L == 2: b.box((0, 0, .70), (.72, .72, .05), P1); [b.box((x, y, .44), (.4, .4, .04), P1) for x, y in ((0, -.8), (0, .8), (.8, 0), (-.8, 0))]; return P
    k = 7 if L == 0 else 3; tp = Builder(); tp.extrude(rrect(.72, .72, .045, k), .715, .730, P1, True, True); tp.extrude(rrect(.72, .72, .045, k), .695, .716, P1, False, False); b.merge(tp); [b.tube([(s * .31, t * .30, 0), (-s * .28, t * .30, .705)], .0125, fr, 12 if L == 0 else 7) for s in (1, -1) for t in (1, -1)]
    if L == 0: [b.tube([(s * .31, -.30, .012), (s * .31, .30, .012)], .011, fr, 6) for s in (1, -1)]; b.tube([(0, -.30, .355), (0, .30, .355)], .009, STEEL, 6)
    for c in range(4):
        q = Builder(); u = [6, 4][L]
        q.extrude(rrect(.40, .38, .05, k), -.010, .008, P1, True, True); q2 = Builder(); q2.merge(q, mv(0, -.74, .445, rx=2.5)); q = q2
        if L == 0: ar = np.linspace(-1, 1, 7); G = np.array([[(x * .195, -.955 - .022 * (1 - x * x) - (.015 if z > .80 else 0), z) for x in ar] for z in (.655, .66, .80, .835)]); q.grid(G, P1, flip=False); q.grid(G + (0, .014, 0), P1, flip=True); G2 = np.array([G[-1], G[-1] + (0, .014, 0)]); q.grid(G2, P1, flip=False); G3 = np.array([G[0], G[0] + (0, .014, 0)]); q.grid(G3, P1, flip=True)
        else: q.box((0, -.965, .745), (.39, .02, .18), P1)
        for s in (1, -1): q.tube([(s * .195, -.55, 0), (s * .195, -.945, .60), (s * .195, -.968, .845)], .0105, fr, u); q.tube([(s * .172, -.93, 0), (s * .172, -.56, .43)], .0105, fr, u)
        if L == 0: q.tube([(-.195, -.565, .025), (.195, -.565, .025)], .008, fr, 5); q.tube([(-.172, -.915, .02), (.172, -.915, .02)], .008, fr, 5)
        a = c * 90 + (6, -8, 3, 11)[c]; b.merge(q, mv(0, 0, 0, rz=a) @ mv(0, (.04, -.06, .02, -.12)[c], 0))
    if L == 0:
        gls = Mat('5b3512', .12); b.revolve([(0, .73), (.031, .73), (.033, .74), (.033, .885), (.028, .915), (.0145, .965), (.0135, 1.012), (.0155, 1.014), (.0155, 1.026), (0, 1.026)], gls, 16, 'z', (.10, .08, 0)); b.revolve([(.0335, .775), (.0335, .855)], Mat('e9b428', .5), 16, 'z', (.10, .08, 0)); b.revolve([(.0165, 1.012), (.0165, 1.030), (0, 1.032)], CH, 12, 'z', (.10, .08, 0))
        for x, y in ((-.13, .11), (-.06, -.17), (.16, -.12)): b.revolve([(0, .73), (.024, .73), (.031, .835)], Mat('e6b445', .12), 12, 'z', (x, y, 0)); b.revolve([(.031, .835), (.0315, .850), (0, .854)], Mat('fbf6e6', .7), 12, 'z', (x, y, 0))
        b.box((-.20, -.06, .755), (.07, .10, .05), Mat('d8dbdd', .3, .8), .008); [b.box((-.20, -.09 + .02 * i, .785), (.055, .008, .04), WHITE) for i in range(4)]; b.revolve([(0, .73), (.075, .732), (.09, .745), (.086, .746), (.07, .737), (0, .736)], WHITE, 18, 'z', (.02, .22, 0)); [b.sphere((.02 + x, .22 + y, .752), (.022, .016, .013), Mat('c98a3c', .7), 5, 7) for x, y in ((-.03, .01), (.02, .025), (.01, -.03), (.045, -.01), (-.02, -.035))]
    return P


def leafy(b, base, h, w, a, lean, m, n=5, fold=.25, twist=0.):
    """One stiff strap leaf, both faces."""
    d = V3(math.cos(a), math.sin(a), 0); s = V3(-d[1], d[0], 0); G = []
    for t in np.linspace(0, 1, n): c = np.asarray(base, float) + d * (lean * t ** 1.8 * h) + (0, 0, h * t * (1 - .12 * lean * t)); ww = w * (.62 + .9 * t - 1.5 * t ** 3.2) if t < 1 else 0.; ww = max(ww, 0.); q = twist * t; sd = s * math.cos(q) + d * math.sin(q); G.append([c - sd * ww, c - d * fold * ww, c + sd * ww])
    G = np.array(G); b.grid(G, m, flip=False); b.grid(G - d * .002, m, flip=True)


def vaso(L):
    """Fluted concrete planter with snake plants."""
    P, b = new(1, 1, .7); P.solid(0, 0, 0, .9, .9, .62); n = [32, 10, 6][L]; b.revolve([(0, 0), (.30, 0), (.31, .035), (.285, .055), (.30, .10), (.40, .42), (.435, .50), (.485, .515), (.495, .545), (.495, .60), (.480, .622), (.430, .622), (.415, .60), (.405, .55), (0, .55)] if L == 0 else [(0, 0), (.30, 0), (.42, .5), (.495, .53), (.495, .62), (.42, .62), (.41, .55), (0, .55)], CONC, n, 'z'); b.revolve([(0, .565), (.41, .555)], SOIL, n, 'z', flip=False)
    if L == 0: [b.tube([(math.cos(a) * r, math.sin(a) * r, z) for r, z in ((.285, .085), (.304, .11), (.352, .26), (.397, .405), (.392, .43))], [.004, .017, .021, .021, .004], CONC, 7) for a in np.arange(16) * TAU / 16]
    if L < 2:
        rg = P.rg; G1, G2 = Mat('4f7a3a', .55), Mat('3d6632', .55); m = 34 if L == 0 else 12
        for i in range(m): r = .30 * math.sqrt(rg.random()); a = rg.uniform(0, TAU); leafy(b, (math.cos(a) * r, math.sin(a) * r, .54), rg.uniform(.32, .66), .030, a + rg.uniform(-.5, .5), .12 + r * .8 + rg.uniform(0, .12), (G1, G2, Mat('8f9c45', .55))[i % 3 if L == 0 else 0], 6 if L == 0 else 3, .3, rg.uniform(-.6, .6))
    else: b.box((0, 0, .8), (.45, .45, .5), Mat('4a7338', .8))
    return P


def cerca(L):
    """Chain-link fence panel, 3 m."""
    P, b = new(3, .1, 2.4); P.solid(0, 0, 0, 3, .08, 2.3); m = GALV; [b.tube([(x, 0, 0), (x, 0, 2.32)], .030, m, [10, 5, 3][L]) for x in (-1.5, 1.5)]; [b.tube([(-1.5, 0, z), (1.5, 0, z)], .017, m, [8, 4, 3][L]) for z in (.08, 2.22)]
    if L == 0: [b.revolve([(0, 2.30), (.036, 2.30), (.036, 2.33), (0, 2.355)], m, 10, 'z', (x, 0, 0)) for x in (-1.5, 1.5)]; [b.tube([(x, 0, 2.30), (x, -.16, 2.52)], .012, m, 5) for x in (-1.5, 1.5)]; [b.tube([(-1.5, -.16 * t, 2.32 + .20 * t), (1.5, -.16 * t, 2.32 + .20 * t)], .003, m, 3, caps=False) for t in (.1, .55, 1.)]; [b.box((-1.5 + .15 * i + .07, -.16 * t, 2.32 + .20 * t), (.030, .014, .014), m) for i in range(20) for t in (.1, .55, 1.)]
    if L < 2:
        st = .105 if L == 0 else .30; H = 2.14; W = 3.0; w = .0045 if L == 0 else .007
        for s in (1, -1):
            for i in range(int((W + H) / st) + 1):
                x0 = -1.5 - H + i * st; z0 = max(0., -1.5 - x0); z1 = min(H, 1.5 - x0)
                if z1 - z0 < .05: continue
                q = [(s * (x0 + z0), .0, .08 + z0), (s * (x0 + z1), .0, .08 + z1)]; d = w / math.sqrt(2); b.add([(q[0][0] - s * d, 0, q[0][2] + d), (q[0][0] + s * d, 0, q[0][2] - d), (q[1][0] + s * d, 0, q[1][2] - d), (q[1][0] - s * d, 0, q[1][2] + d)], [(0, 1, 2, 3), (3, 2, 1, 0)], m)
    return P


def guardrail(L):
    P, b = new(4, .3, .8); P.solid(0, 0, 0, 4, .2, .8); pr = [(.012, .415), (-.004, .425), (-.030, .460), (-.075, .480), (-.080, .520), (-.030, .545), (-.012, .575), (-.012, .605), (-.030, .635), (-.080, .660), (-.075, .700), (-.030, .720), (-.004, .755), (.012, .765)]; pr = pr if L == 0 else pr[::3] + [pr[-1]]
    G = np.array([[(-2, y, z), (2, y, z)] for y, z in pr]); b.grid(G, GALV, flip=True); b.grid(G + (0, .006, 0), GALV, flip=False)
    if L < 2: [b.box((x, .095, .375), (.10, .012, .75), GALV) for x in (-1, 1)]; [b.box((x, .150, .375), (.10, .012, .75), GALV) for x in (-1, 1)]; [b.box((x, .12, .375), (.012, .06, .75), GALV) for x in (-1, 1)]; [b.box((x, .04, .59), (.13, .10, .20), GALV, .01 if L == 0 else 0) for x in (-1, 1)]
    if L == 0: [b.revolve([(.022, 0), (.018, .008), (0, .012)], STEEL, 10, 'y', (x, -.012, .59), flip=False) for x in (-1, 1)]; [b.box((x, -.022, .59), (.055, .012, .075), Mat('ff8a1a', .25), .004) for x in (-1.5, 1.5)]
    return P


def outdoor(L):
    """Billboard on lattice legs with a catwalk and three floodlights."""
    P, b = new(9, 1.4, 8); P.light((0, -1.4, 5.5), 'fff6e0', 12); [P.solid(x, .1, 0, .4, .4, 7.6) for x in (-3, 3)]; P.solid(0, 0, 3.4, 9.2, .4, 4.4); G = Mat('4b5257', .55, .5); b.box((0, -.02, 5.6), (8.9, .10, 4.1), WHITE); P.sign(Face(b, (-4.4, -.075, 0), (1, 0, 0)), 0, 3.6, 8.8, 7.6, .01, 'outdoor')
    for z in (3.50, 7.70): b.box((0, -.05, z), (9.2, .22, .16), G, .02 if L == 0 else 0)
    for x in (-4.52, 4.52): b.box((x, -.05, 5.6), (.16, .22, 4.2), G, .02 if L == 0 else 0)
    for x in (-3, 3):
        if L == 2: b.box((x, .3, 3.8), (.3, .3, 7.6), G); continue
        for dx in (-.17, .17): [b.tube([(x + dx, y0, 0), (x + dx, y1, 7.6)], .045, G, 8 if L == 0 else 4) for y0, y1 in ((.14, .14), (1.15, .32))]
        if L == 0:
            zz = np.linspace(.4, 7.4, 13); [b.tube([(x + s * .17, .14, z0), (x - s * .17, .14, z1)], .018, G, 4) for s in (1, -1) for z0, z1 in zip(zz, zz[1:])]; [b.tube([(x + dx, .14, z0), (x + dx, 1.15 - .83 * z1 / 7.6, z1)], .018, G, 4) for dx in (-.17, .17) for z0, z1 in zip(zz[::2], zz[2::2])]; b.box((x, .55, .10), (.9, 1.7, .20), CONC, .02)
    if L < 2:
        [b.box((0, .10, z), (8.8, .08, .10), G) for z in (4.3, 5.6, 6.9)]; b.box((0, -.52, 3.38), (8.8, .62, .04), G); [b.tube([(x, -.20, 3.36), (x, -.80, 3.36)], .025, G, 4) for x in (-4.2, -2.1, 0, 2.1, 4.2)]
        if L == 0: [b.tube([(-4.3, -.82, z), (4.3, -.82, z)], .014, G, 5) for z in (3.65, 3.92)]; [b.tube([(x, -.82, 3.38), (x, -.82, 3.92)], .014, G, 5) for x in np.linspace(-4.3, 4.3, 9)]; [b.tube([(2.86 + dx, .02, 0.4), (2.86 + dx, .02, 3.4)], .014, G, 5) for dx in (0, .30)]; [b.tube([(2.86, .02, z), (3.16, .02, z)], .010, G, 4) for z in np.arange(.6, 3.3, .3)]
        for x in (-3, 0, 3): b.tube([(x, -.75, 3.40), (x, -1.35, 3.62)], .022, G, 5); b.box((x, -1.42, 3.66), (.46, .24, .13), G, .02 if L == 0 else 0, 1, rot=mv(rx=-40)[:3, :3]); b.box((x, -1.38, 3.715), (.38, .16, .02), LT, rot=mv(rx=-40)[:3, :3])
    return P


def rede(L):
    """Concrete power pole with crossarm, transformer, junction boxes and a coil of cable."""
    P, b = new(2.2, 1, 9); P.solid(0, 0, 0, .3, .3, 9); P.x['wire'] = [[-1, 8.5, .12], [.4, 8.5, .12], [1, 8.5, .12], [0, 6.2, .1]]; n = [14, 6, 4][L]; b.tube([(0, 0, 0), (0, 0, 9.0)], [.165, .095], CONC, n); W = grain('6d5237', 'x', .85)
    b.box((0, -.13, 8.30), (2.24, .10, .12), W, .008 if L == 0 else 0)
    if L == 2: return P
    por = Mat('5e3c2c', .22)
    for x in (-1, -.4, .4, 1): b.revolve([(0, 8.36), (.012, 8.36), (.012, 8.40), (.050, 8.40), (.058, 8.415), (.030, 8.44), (.046, 8.45), (.050, 8.462), (.024, 8.485), (.026, 8.51), (.012, 8.53), (0, 8.53)] if L == 0 else [(0, 8.36), (.05, 8.41), (.03, 8.5), (0, 8.53)], por, 14 if L == 0 else 6, 'z', (x, -.12, 0))
    c = V3(0, -.44, 0); b.revolve([(0, 6.52), (.20, 6.52), (.235, 6.56), (.235, 7.26), (.248, 7.27), (.248, 7.31), (.15, 7.35), (0, 7.36)], Mat('8b959a', .5, .3), 18 if L == 0 else 7, 'z', c); b.box((0, -.17, 6.95), (.12, .22, .08), GALV); 
    if L == 0:
        [b.box((math.cos(a) * .262, -.44 + math.sin(a) * .262, 6.90), (.070, .010, .52), Mat('8b959a', .5, .3), .003, 1, rot=mv(rz=math.degrees(a))[:3, :3]) for a in np.arange(12) * TAU / 12 if abs(math.sin(a) - 1) > .2]
        for x in (-.12, 0, .12): b.revolve([(0, 7.34), (.030, 7.34), (.024, 7.38), (.036, 7.39), (.022, 7.42), (.034, 7.43), (.020, 7.46), (.012, 7.50), (0, 7.50)], por, 10, 'z', (x, -.47, 0)); b.tube([(x, -.47, 7.49), (x * 2.2, -.36, 7.85), (x * 5, -.16, 8.25)], .006, BLK, 4, caps=False)
        [b.tube([(s * .92, -.185, 8.27), (s * .86, -.185, 8.235), (s * .10, -.150, 7.66), (s * .03, -.130, 7.62)], .016, GALV, 6, squash=.45) for s in (1, -1)]; b.revolve([(0, 7.60), (.128, 7.60), (.128, 7.65), (0, 7.65)], GALV, 14, 'z')
        b.box((0, -.19, 5.72), (.26, .14, .36), Mat('cfd3d2', .5), .015, 1); b.box((.0, .17, 5.55), (.20, .12, .30), Mat('3a3f42', .6), .012, 1); a = np.linspace(0, 5 * TAU, 100); b.tube(np.c_[-.02 + (.17 + .012 * np.sin(a * .37)) * np.cos(a), -.205 + .010 * np.sin(a * 1.7), 5.12 + (.19 + .012 * np.cos(a * .29)) * np.sin(a)], .007, BLK, 4, caps=False)
        for z in (5.12, 5.55, 5.72, 6.70, 7.20, 8.30): b.revolve([(.0, z - .02), (.155 - .008 * z, z - .02), (.155 - .008 * z, z + .02), (0, z + .02)], STEEL, 14, 'z')
        b.box((0, -.166, 1.9), (.13, .008, .19), YEL); b.add([(-.045, -.1705, 1.86), (.045, -.1705, 1.86), (0, -.1705, 1.945)], [(0, 1, 2)], BLK); b.tube([(.05, .135, 0), (.05, .125, 5.4)], .020, GALV, 6)
    return P


def boia(L):
    """Navigation buoy with a light."""
    P, b = new(2, 2, 4, air=1); P.solid(0, 0, -.8, 1.9, 1.9, 3); n = [28, 10, 6][L]; b.revolve([(0, -.95), (.55, -.90), (.95, -.55), (1.05, -.25), (1.05, .28), (1.00, .40), (.86, .50), (.50, .54), (0, .54)], P1, n, 'z'); b.revolve([(1.052, -.04), (1.075, 0), (1.075, .10), (1.052, .14)], BLK, n, 'z')
    if L == 2: b.box((0, 0, 1.7), (.6, .6, 2.2), P1); b.box((0, 0, 3.0), (.3, .3, .3), Mat('ff5030', .3, 0, 'lamp')); return P
    A = [(math.cos(a), math.sin(a)) for a in (.5, .5 + TAU / 4, .5 + TAU / 2, .5 + TAU * .75)]; r = lambda z: .74 - .20 * (z - .5)
    for i, (c, s) in enumerate(A):
        b.tube([(c * r(.5), s * r(.5), .5), (c * r(2.75), s * r(2.75), 2.75)], .038, P1, 8 if L == 0 else 4); c2, s2 = A[(i + 1) % 4]
        if L == 0: [b.tube([(c * r(z), s * r(z), z), (c2 * r(z), s2 * r(z), z)], .022, P1, 6) for z in (1.1, 1.9, 2.7)]; b.tube([(c * r(.55), s * r(.55), .55), (c2 * r(1.1), s2 * r(1.1), 1.1)], .016, P1, 5); q = Builder(); q.extrude(rrect(.62, .62, .04, 2), -.012, .012, P1, True, True); mid = V3((c * r(1.5) + c2 * r(1.5)) / 2, (s * r(1.5) + s2 * r(1.5)) / 2, 1.5); an = math.degrees(math.atan2(mid[1], mid[0])); b.merge(q, mv(*mid, rz=an + 90) @ RX); b.merge(b_txt('4', .30, WHITE), mv(*(mid * (1.028, 1.028, 1)), rz=an + 90) @ RX)
    b.revolve([(0, 2.74), (.36, 2.74), (.36, 2.79), (0, 2.79)], P1, n, 'z'); b.revolve([(0, 2.79), (.12, 2.79), (.13, 2.86), (.105, 2.88), (0, 2.88)], BLK, 14, 'z'); b.revolve([(.10, 2.88), (.115, 2.95), (.115, 3.08), (.07, 3.15), (0, 3.17)], Mat('ff5030', .2, 0, 'lamp'), 14 if L == 0 else 6, 'z')
    if L == 0:
        [b.box((c * .30, s * .30, 2.95), (.02, .20, .28), Mat('16324f', .15), .004, 1, rot=mv(rz=math.degrees(math.atan2(s, c)), ry=-20)[:3, :3]) for c, s in A]; tt = np.linspace(0, TAU, 25); b.tube(np.c_[.265 * np.cos(tt), .265 * np.sin(tt), 0 * tt + 3.10], .012, STEEL, 6, caps=False); [b.tube([(c * .265, s * .265, 3.10), (c * .335, s * .335, 2.80)], .012, STEEL, 6) for c, s in A]
        th = np.linspace(-.25, math.pi + .25, 13); [b.tube(np.c_[math.cos(a) * .82 - .075 * np.cos(th) * math.sin(a), math.sin(a) * .82 + .075 * np.cos(th) * math.cos(a), .52 + .10 * np.sin(th)], .018, STEEL, 8) for a in (1.3, 1.3 + math.pi)]
    return P


def b_txt(s, h, m, **k): q = Builder(); text(q, s, h, m, **k); return q


def fradinho(L):
    """Cast bollard."""
    P, b = new(.3, .3, .8); P.solid(0, 0, 0, .24, .24, .85); n = [20, 8, 5][L]; b.revolve([(0, 0), (.125, 0), (.125, .04), (.108, .06), (.112, .09), (.092, .12), (.082, .16), (.076, .56), (.082, .585), (.100, .60), (.100, .625), (.080, .645), (.078, .665), (.098, .70), (.106, .74), (.098, .785), (.070, .82), (.032, .84), (0, .845)] if L == 0 else [(0, 0), (.12, 0), (.08, .14), (.075, .58), (.10, .61), (.08, .65), (.105, .74), (.06, .82), (0, .845)], Mat('33383b', .5, .35), n, 'z')
    if L == 0: b.revolve([(.0785, .43), (.0785, .50)], Mat('eceae0', .4), n, 'z')
    return P


def pipa(L):
    """Paper kite: the city's collectible."""
    P, b = new(.8, .1, 1, air=1); o = [(0, .55), (-.42, .12), (0, -.5), (.42, .12)]; [b.poly([(0, .0, .06), (x0, 0, z0), (x1, 0, z1)], m, flip=not f) for f in (0, 1) for (x0, z0), (x1, z1), m in zip(o, o[1:] + o[:1], (P1, P2, P1, P2))]
    if L < 2:
        W = grain('c69a5f', 'z'); b.box((0, .010, .02), (.010, .010, 1.07), W); a = np.linspace(-1, 1, 9); b.tube(np.c_[a * .42, .010 + .02 * (1 - a * a), .12 + .045 * (1 - a * a)], .005, W, 5); r = [(.05 * math.sin(i * .9), .02 * i, -.5 - .17 * i) for i in range(11)]; b.tube(r, .004, WHITE, 3, caps=False); [b.add([(x - .11, y, z + .05), (x, y + .004, z), (x - .11, y, z - .05), (x + .11, y, z + .05), (x + .11, y, z - .05)], [(0, 2, 1), (1, 2, 0), (3, 1, 4), (4, 1, 3)], (P1, P2)[i % 2]) for i, (x, y, z) in enumerate(r[1:])]
        if L == 0: [b.tube([(o[i][0], 0, o[i][1]), (o[(i + 1) % 4][0], 0, o[(i + 1) % 4][1])], .003, WHITE, 3) for i in range(4)]; b.tube([(0, -.002, .32), (0, -.10, .08), (0, -.002, -.28)], .0025, WHITE, 3, caps=False)
    return P


def bola(L):
    """Football stitched from pentagons and hexagons."""
    P, b = new(.24, .24, .24); P.solid(0, 0, 0, .23, .23, .23); r = .115
    if L: b.sphere((0, 0, r), r, WHITE, 7, 9) if L == 1 else None; return P
    g = (1 + 5 ** .5) / 2; I = np.array([(s * a, t * b_, 0) for s in (1, -1) for t in (1, -1) for a, b_ in ((1, g),)]); I = np.concatenate([I, I[:, [2, 0, 1]], I[:, [1, 2, 0]]]); I /= np.linalg.norm(I[0]); D = np.linalg.norm(I[:, None] - I[None], axis=2); e = np.sort(D[0])[1]; nb = [np.where(abs(D[i] - e) < 1e-3)[0] for i in range(12)]
    def patch(poly, m, sink):
        c = poly.mean(0); k = 4
        for i in range(len(poly)):
            A, B_ = poly[i], poly[(i + 1) % len(poly)]; V = []; F = []; idx = {}
            for u in range(k + 1):
                for v in range(k + 1 - u): p = c + (A - c) * u / k + (B_ - c) * v / k; ed = (u + v) / k; p = p / np.linalg.norm(p) * (r * (1 - .012 * max(0, ed - .78) / .22)); idx[u, v] = len(V); V.append(p + (0, 0, r))
            for u in range(k):
                for v in range(k - u):
                    F.append((idx[u, v], idx[u + 1, v], idx[u, v + 1]))
                    if u + v < k - 1: F.append((idx[u + 1, v], idx[u + 1, v + 1], idx[u, v + 1]))
            n = np.cross(np.array(V[F[0][1]]) - V[F[0][0]], np.array(V[F[0][2]]) - V[F[0][0]]); F = F if n @ (np.array(V[F[0][0]]) - (0, 0, r)) > 0 else [f[::-1] for f in F]; b.add(V, F, m)
    def order(p, ax): u = p[0] - ax * (p[0] @ ax); u /= np.linalg.norm(u); v = np.cross(ax, u); return p[np.argsort([math.atan2(q @ v, q @ u) for q in p])]
    for i in range(12): patch(order(np.array([I[i] * 2 / 3 + I[j] / 3 for j in nb[i]]), I[i]), BLK, 0)
    for i in range(12):
        for j in nb[i]:
            for k in nb[i]:
                if i < j < k and abs(D[j, k] - e) < 1e-3: ax = I[i] + I[j] + I[k]; ax /= np.linalg.norm(ax); patch(order(np.array([I[a] * 2 / 3 + I[c] / 3 for a in (i, j, k) for c in (i, j, k) if a != c]), ax), Mat('f3f2ec', .4), 0)
    return P


def salvavidas(L):
    """Lifeguard tower."""
    P, b = new(3.6, 4, 5); P.solid(0, 0, 0, 2.6, 2.6, 5); W = grain('9b6a3c', 'z'); WX = grain('a87646', 'x'); z = 2.5
    [b.tube([(x * 1.25, y * 1.25, 0), (x, y, 2.4)], .085, W, [10, 6, 3][L]) for x in (-1.1, 1.1) for y in (-1.1, 1.1)]
    if L < 2:
        for s in (-1, 1): [b.tube([(s * 1.33, a * 1.33, .35), (s * 1.13, -a * 1.13, 2.1)], .030, W, 5) for a in (-1, 1)]; b.tube([(-1.33, s * 1.33, .35), (1.13, s * 1.13, 2.1)], .030, W, 5); b.tube([(1.33, s * 1.33, .35), (-1.13, s * 1.13, 2.1)], .030, W, 5)
        [b.box((-1.7 + 3.4 * (i + .5) / 16, 0, 2.47), (3.4 / 16 - .012, 3.4, .05), grain(('a87646', '9b6a3c', 'b58250')[i % 3], 'y')) for i in range(16)] if L == 0 else b.box((0, 0, 2.47), (3.4, 3.4, .05), WX); [b.box((0, y, 2.40), (3.4, .09, .10), WX) for y in (-1.6, 0, 1.6)]
    else: b.box((0, 0, 2.45), (3.4, 3.4, .12), WX)
    # cabin: clapboard walls, counter opening on three sides
    def wallb(F, w, z0, z1, m, n):
        if L == 0: [F.box(0, z0 + (z1 - z0) * i / n, w, z0 + (z1 - z0) * (i + 1) / n - .006, -.02, .012, m, taper=None) for i in range(n)]
        else: F.rect(0, z0, w, z1, m)
    for o, u, w in (((-1.2, -.8, 0), (1, 0, 0), 2.4), ((1.2, -.8, 0), (0, 1, 0), 2.2), ((-1.2, 1.4, 0), (0, -1, 0), 2.2)): wallb(Face(b, o, u), w, z, z + 1.0, P1, 7)
    wallb(Face(b, (1.2, 1.4, 0), (-1, 0, 0)), 2.4, z, z + 1.95, P1, 13); b.box((0, .3, z + .985), (2.52, 2.32, .05), WHITE); b.poly([(-1.18, 1.36, z + 1), (1.18, 1.36, z + 1), (1.18, 1.36, z + 1.95), (-1.18, 1.36, z + 1.95)], CREAMP); [b.box((x, y, z + 1.45), (.09, .09, .95), WHITE) for x in (-1.15, 1.15) for y in (-.75, 1.35)]
    e = z + 1.92; R1 = [(-1.75, -1.45), (1.75, -1.45), (1.75, 1.95), (-1.75, 1.95)]; ap = (0, .25, e + .72); b.box((0, .25, e + .02), (3.5, 3.4, .06), WHITE)
    for i in range(4):
        a, c = R1[i], R1[(i + 1) % 4]; n = 9 if L == 0 else 1; A, C, T_ = V3(*a, e + .05), V3(*c, e + .05), V3(*ap)
        if n == 1: b.poly([A, C, T_], P2)
        else:
            for k in range(n):
                t0, t1 = k / n, (k + 1) / n; q = [A + (T_ - A) * t0, C + (T_ - C) * t0, C + (T_ - C) * t1, A + (T_ - A) * t1]; nn = np.cross(q[1] - q[0], q[2] - q[1]); nn /= np.linalg.norm(nn); b.poly([q[0] + nn * .028, q[1] + nn * .028, q[2], q[3]] if k < n - 1 else [q[0] + nn * .028, q[1] + nn * .028, T_], P2); b.poly([q[0], q[1], q[1] + nn * .028, q[0] + nn * .028], P2)
    if L < 2:
        f = Face(b, (-1.7, -1.68, z), (1, 0, 0)); f.rail(0, 1.25, 0, .02, .95, WHITE, L, 'bars', .3, False); f.rail(2.15, 3.4, 0, .02, .95, WHITE, L, 'bars', .3, False); Face(b, (1.68, -1.7, z), (0, 1, 0)).rail(0, .9, 0, .02, .95, WHITE, L, 'bars', .3, False); Face(b, (-1.68, -.8, z), (0, -1, 0)).rail(0, .9, 0, .02, .95, WHITE, L, 'bars', .3, False); stairs(b, (0, -3.2, 0), (0, -1.7, z), .8, WX, None if L == 0 else 4)
        b.tube([(1.5, 1.5, z), (1.5, 1.5, z + 3.6)], .025, WHITE, 6); G = np.array([[(1.5 + .05 * math.sin(t * 7) * t, 1.5 + .95 * t, z + h) for h in (2.95, 3.55)] for t in np.linspace(0, 1, 9)]); fl = lambda i, j: Mat('d8392b', .9, 0, 'cloth', .4); b.grid(G, fl(0, 0), flip=False); b.grid(G + (.003, 0, 0), fl(0, 0), flip=True)
        a = np.linspace(0, TAU, 17 if L == 0 else 9)
        for i, m in enumerate((RED, WHITE) * 4): t = np.linspace(i * TAU / 8, (i + 1) * TAU / 8, 4 if L == 0 else 2); b.tube(np.c_[-.62 + .25 * np.cos(t), 0 * t - .86, z + .52 + .25 * np.sin(t)], .052, m, 9 if L == 0 else 5, up=(0, 1, 0))
    if L == 0: text(b, 'GUARDA-VIDAS', .20, WHITE, mv(.38, -.8135, z + .52) @ RX, f='archivo-black-latin-400', w=1.40); text(b, 'GUARDA-VIDAS', .26, WHITE, mv(0, 1.4135, z + 1.0, rz=180) @ RX, f='archivo-black-latin-400', w=2.1); b.box((.75, -.75, z + 1.10), (.16, .13, .20), YEL, .02, 1); b.tube([(-.5, .2, z + 1.03), (-.5, .2, z + 1.34)], .035, BLK, 8)
    return P


def cesta(L):
    """Basketball hoop."""
    P, b = new(1.8, 1.4, 4); P.solid(0, .9, 0, .2, .2, 3.4); P.solid(0, .1, 3, 1.8, .06, 1.05); n = [14, 6, 4][L]; b.tube([(0, .95, 0), (0, .95, 2.9), (0, .82, 3.18), (0, .50, 3.36), (0, .14, 3.42)], .072, BLU, n)
    if L == 0: b.revolve([(0, 0), (.125, 0), (.125, 1.75), (0, 1.76)], Mat('1c4f8c', .8), 14, 'z', (0, .95, 0)); q = Builder(); foot(q, .40, 0); b.merge(q, mv(0, .95, 0)); [b.tube([(s * .55, .13, 3.75), (0, .62, 3.33)], .020, BLU, 6) for s in (1, -1)]; [b.tube([(s * .55, .13, 3.12), (0, .80, 3.16)], .020, BLU, 6) for s in (1, -1)]
    b.box((0, .1, 3.5), (1.8, .035, 1.05), Mat('f0f1ee', .35), .008 if L == 0 else 0)
    if L < 2:
        fr = lambda w, h, z, t, m: [b.box((x, .0795, zz), (sx, .004, sz), m) for x, zz, sx, sz in ((0, z + h / 2, w + t, t), (0, z - h / 2, w + t, t), (-w / 2, z, t, h), (w / 2, z, t, h))]; fr(1.74, .99, 3.5, .045, BLU); fr(.59, .45, 3.30, .045, RED); b.box((0, .06, 3.06), (.16, .06, .13), ORA, .008 if L == 0 else 0)
        a = np.linspace(0, TAU, 25 if L == 0 else 9); b.tube(np.c_[.23 * np.cos(a), -.20 + .23 * np.sin(a), 0 * a + 3.05], .010, ORA, 6, caps=False)
    if L == 0:
        m = 12; rr = [(.228, 3.045), (.205, 2.95), (.170, 2.85), (.140, 2.74), (.130, 2.64)]
        for s in (1, -1):
            for i in range(m): b.tube([(r * math.cos((i + s * k * .5) * TAU / m), -.20 + r * math.sin((i + s * k * .5) * TAU / m), z) for k, (r, z) in enumerate(rr)], .0045, WHITE, 3, caps=False)
    return P


def trave(L):
    P, b = new(5, 1.6, 2.2); n = [12, 6, 4][L]; [P.solid(s * 2.4, 0, 0, .12, .12, 2.1) for s in (1, -1)]; P.solid(0, 0, 2.05, 4.9, .12, .1); P.solid(0, 1.2, 0, 4.8, .1, 1.9)
    b.tube([(-2.4, 0, 0), (-2.4, 0, 2.02), (-2.375, 0, 2.085), (-2.31, 0, 2.11), (2.31, 0, 2.11), (2.375, 0, 2.085), (2.4, 0, 2.02), (2.4, 0, 0)], .05, WHITE, n, up=(0, 1, 0)); [b.tube([(s * 2.4, 0, 2.08), (s * 2.4, .85, 1.95), (s * 2.4, 1.0, 1.88), (s * 2.4, 1.4, 0)], .021, WHITE, [8, 4, 3][L]) for s in (1, -1)]; b.tube([(-2.4, 1.4, .02), (2.4, 1.4, .02)], .021, WHITE, [8, 4, 3][L])
    if L < 2:
        NT = Mat('f0eee6', .9); B_ = [(0, 2.07), (.5, 2.0), (.95, 1.90), (1.08, 1.45), (1.19, .98), (1.29, .5), (1.38, .04)]; r = .0045; k = 3 if L == 0 else 1; T_ = resample(np.array(B_), np.linspace(0, 1, 22 if L == 0 else 8)); [b.tube([(x, y, z - .05 * math.sin(math.pi * i / (len(T_) - 1))) for i, (y, z) in enumerate(T_[::2 if L == 0 else 1])] + [(x, 1.38, .04)], r, NT, 3, caps=False) for x in np.linspace(-2.3, 2.3, 34 if L == 0 else 12)]; [b.tube([(-2.4, y, z - .04), (2.4, y, z - .04)], r, NT, 3, caps=False) for y, z in T_[1:-1]]
        for s in (1, -1): [b.tube([(s * 2.4, 0, z), (s * 2.4, 1.4 - .40 * z / 1.9, z)], r, NT, 3, caps=False) for z in np.linspace(.15, 1.85, 13 if L == 0 else 5)]; [b.tube([(s * 2.4, y, .02), (s * 2.4, y * .72, 2.0 - .12 * y)], r, NT, 3, caps=False) for y in np.linspace(.12, 1.28, 9 if L == 0 else 4)]
    return P


def biruta(L):
    """Windsock on its mast."""
    P, b = new(1, 1, 6); P.solid(0, 0, 0, .2, .2, 6); n = [12, 6, 4][L]; b.tube([(0, 0, 0), (0, 0, 6)], [.085, .05], WHITE, n)
    if L < 2: [b.revolve([(.0885 - .0058 * z, z), (.0885 - .0058 * (z + .6), z + .6)], ORA, n, 'z') for z in (.9, 2.1, 3.3, 4.5)]; q = Builder(); foot(q, .5, L); b.merge(q)
    m = [18, 9, 5][L]; a = np.arange(m) * TAU / m; xs = np.linspace(.12, 2.75, [16, 7, 3][L]); O = np.array([[(x, r * math.cos(t), 5.62 - .13 * ((x - .12) / 2.6) ** 1.7 * 2.2 + r * math.sin(t)) for t in a] for x in xs for r in (.30 - .055 * (x - .12),)]); mf = lambda i, j: (Mat('f0651c', .85, 0, 'generic'), WHITE)[int((xs[i] - .12) / .55) % 2]
    b.grid(O, None, closed_v=True, flip=True, matfn=mf); b.grid(O + (O.mean(1, keepdims=True) - O) * .02, None, closed_v=True, flip=False, matfn=mf)
    if L < 2: c = np.linspace(0, TAU, 19 if L == 0 else 9); b.tube(np.c_[0 * c + .12, .30 * np.cos(c), 5.62 + .30 * np.sin(c)], .012, GALV, 5, caps=False); [b.tube([(0, 0, 5.62 + s * .30), (.12, 0, 5.62 + s * .30)], .012, GALV, 5) for s in (1, -1)]; b.revolve([(0, 5.96), (.07, 5.96), (.07, 6.0), (0, 6.03)], GALV, n, 'z'); b.revolve([(0, 6.03), (.045, 6.03), (.045, 6.12), (0, 6.16)], Mat('ff5030', .2, 0, 'lamp'), 10, 'z')
    return P


def luzpista(L):
    P, b = new(.3, .3, .3)
    if L < 2: b.revolve([(0, 0), (.145, 0), (.145, .012), (.115, .022), (.050, .075), (.046, .16), (.062, .165), (.062, .185), (0, .185)], YEL, [16, 8][L], 'z'); b.revolve([(.048, .185), (.055, .215), (.048, .250), (.025, .272), (0, .278)], Mat('fff2cf', .15, 0, 'lamp'), [14, 7][L], 'z')
    else: b.box((0, 0, .15), (.1, .1, .1), LT)
    if L == 0: [bolt(b, math.cos(a) * .122, math.sin(a) * .122, .016, .008, .010) for a in np.arange(4) * TAU / 4]
    return P


def bondinho(L):
    """Cable car cabin; origin at the cable grip."""
    P, b = new(3, 4, 5, air=1); k = [6, 3, 1][L]; o = np.array(rrect(2.3, 3.4, .55, k)); z = -4.4; P.solid(0, 0, z, 2.3, 3.4, 2.4); rg = lambda s, zz, off=0.: [(x * s + (off * x / 1.15), y * s + (off * y / 1.7), zz) for x, y in o]; GX = Mat('3b5964', .05, 0, 'glass'); fr = P1
    loft(b, [rg(.80, z), rg(.90, z + .05), rg(.955, z + .22), rg(.985, z + .55), rg(1.0, z + .90)], P1, True, False); q = Builder(); q.grid(np.array([rg(1.0, z + .90), rg(1.012, z + .91), rg(1.012, z + 1.02), rg(1.0, z + 1.03)]), P2, closed_v=True, flip=True); q.grid(np.array([rg(.988, z + 1.03), rg(.955, z + 2.02)]), GX, closed_v=True, flip=True); q.grid(np.array([rg(1.0, z + 1.03), rg(.988, z + 1.03)]), P2, closed_v=True, flip=True); b.merge(q)
    loft(b, [rg(.965, z + 2.00), rg(.968, z + 2.10), rg(.93, z + 2.22), rg(.82, z + 2.32), rg(.55, z + 2.385), rg(.30, z + 2.40)], P1, True, True); n = len(o)
    if L < 2:
        pil = [i for i in range(n)] if 0 else None
        for x, y in [(s * 1.15, t * .60) for s in (1, -1) for t in (1, -1)] + [(s * .62, t * 1.70) for s in (1, -1) for t in (1, -1)] + [(s * .99, t * 1.54) for s in (1, -1) for t in (1, -1)]: b.tube([(x * 1.0, y * 1.0, z + 1.0), (x * .968, y * .968, z + 2.06)], .035, fr, 6 if L == 0 else 4)
        for s in (1, -1): b.box((s * 1.152, 0, z + 1.12), (.03, 1.16, 1.86), fr, .012 if L == 0 else 0); b.box((s * 1.166, 0, z + 1.50), (.012, .92, .92), GX, .004 if L == 0 else 0); b.box((s * 1.172, 0, z + 1.05), (.012, .015, 1.8), BLK)
        b.box((0, 0, z + 2.44), (.70, 1.7, .10), GALV, .02 if L == 0 else 0); [b.tube(catmull([(0, y, z + 2.45), (0, y * .55, z + 2.80), (0, y * .16, z + 3.10), (0, 0, z + 3.22)], 4 if L == 0 else 1), .035, GALV, 8 if L == 0 else 5) for y in (-.75, .75)]
    b.tube(catmull([(0, 0, z + 3.05), (0, 0, z + 3.35), (.10, 0, z + 3.72), (.22, 0, z + 4.02), (.225, 0, -.16), (.14, 0, -.02), (.0, 0, .02)], [5, 2, 1][L]), .055, GALV, [10, 6, 4][L]); b.box((0, 0, .02), (.14, 1.20, .14), DARK, .02 if L == 0 else 0)
    if L < 2: [b.revolve([(0, -.045), (.150, -.045), (.150, -.03), (.115, -.012), (.115, .012), (.150, .03), (.150, .045), (0, .045)], DARK, 16 if L == 0 else 8, 'x', (0, y, .11)) for y in (-.48, -.17, .17, .48)]
    if L == 0:
        for s in (0, 180): text(b, 'CANDEIA', .22, CREAMP, mv(0, 0, 0, rz=s) @ mv(0, -1.695, z + .60, rx=-4) @ RX, f='righteous-latin-400', w=1.15)
        for s in (0, 180): [b.box(((V := mv(rz=s) @ np.array([x, -1.735, z + .30, 1.]))[0], V[1], V[2]), (.17, .06, .09), LT if 0 else Mat('fff6dc', .2, 0, 'lamp'), .012) for x in (-.72, .72)]; a = np.linspace(0, 2 * math.pi, 15)
    return P


def barraca(L):
    """Market stall with fruit."""
    P, b = new(2.4, 1.8, 2.5); P.solid(0, 0, 0, 2.2, 1.0, .95); W = grain('99683c', 'z'); WX = grain('a87646', 'x'); [b.box((x, y, 1.2), (.05, .05, 2.4), W) for x in (-1.08, 1.08) for y in (-.6, .6)]
    if L == 0: [b.box((-1.05 + 2.1 * (i + .5) / 9, -.50, .43), (2.1 / 9 - .012, .022, .70), grain(('9b6a3c', 'a87646', '8c5c32')[i % 3], 'z'), .003) for i in range(9)]; [b.box((s * 1.06, 0, .43), (.022, .96, .70), W) for s in (1, -1)]; [b.box((0, y, z), (2.2, .04, .07), WX) for y in (-.52, .50) for z in (.12, .76)]
    else: b.box((0, 0, .42), (2.2, 1.0, .84), WX)
    b.box((0, -.02, .81), (2.24, 1.10, .04), WX); [b.box((0, y, z), (2.24, .045, .05), WX) for y, z in ((-.6, 2.02), (.6, 2.30))] if L < 2 else None
    stripes(b, -1.28, 1.28, 10, [(.95, 2.26), (.30, 2.52), (-.40, 2.34), (-1.12, 2.02)], L, .15)
    if L < 2:
        rg = P.rg; kinds = (('e0792a', .040, 1.0), ('c42a22', .036, .95), ('e9c832', .034, 1.5), ('7aa33a', .040, .92))
        for i, (c, r, sq) in enumerate(kinds):
            x = -.81 + i * .54; R3 = mv(rx=16)[:3, :3]; y0 = -.10
            if L == 0:
                for s in (1, -1): b.box((x + s * .245, y0, .95), (.014, .74, .13), WX, 0, 1, rot=R3); b.box((x, y0 + s * .365, .95 + s * .105), (.50, .014, .13), WX, 0, 1, rot=R3)
            b.box((x, y0, .925), (.48, .72, .02), Mat('4b3420', .9), 0, 1, rot=R3)
            for u in range(5 if L == 0 else 3):
                for v in range(8 if L == 0 else 4):
                    U, V_ = (-.195 + .39 * u / 4, -.31 + .62 * v / 7) if L == 0 else (-.16 + .16 * u, -.27 + .18 * v); jz = rg.uniform(0, .014); p = R3 @ V3(U + rg.uniform(-.008, .008) + .02 * (v % 2 - .5), V_, .045 + jz); rr = r * (1 if L == 0 else 1.9) * rg.uniform(.92, 1.06); col = Mat(tuple(np.clip(np.array(hexc(c)) * rg.uniform(.86, 1.1), 0, 1)), .38); dome(b, (x + p[0], y0 + p[1], .94 + p[2]), (rr, rr * (sq if sq > 1 else 1), rr * (sq if sq < 1 else 1)), col, 9 if L == 0 else 5, 4 if L == 0 else 2)
            if L == 0: b.box((x, -.555, 1.0), (.17, .008, .11), CREAMP, 0, 1, rot=mv(rx=-12)[:3, :3]); text(b, ('R$ 4', 'R$ 7', 'R$ 3', 'R$ 5')[i], .055, RED, mv(x, -.560, 1.0, rx=-12) @ RX, res=1)
        for k, x in enumerate((-.9, -.72, .86)):
            for j in range(6 if L == 0 else 3): a = j * .5 - 1.2; b.tube([(x, -.60, 1.96), (x + .05 * math.sin(a), -.62 + .07 * math.cos(a * 2), 1.86), (x + .09 * math.sin(a), -.62 + .08 * math.cos(a * 2), 1.74)], [.008, .018, .008], Mat('e5c02f', .5) if k < 2 else Mat('8f3a55', .5), 6 if L == 0 else 4)
    return P


def paraquedas(L):
    """Ram-air parachute, origin at the harness."""
    P, b = new(8, 3, 6, air=1); m = [18, 10, 6][L]; a = np.linspace(-.80, .80, m * (2 if L == 0 else 1) + 1); R_ = 5.2; top, bot = [], []; ch = [(-1.50, .02), (-1.42, .20), (-1.10, .33), (-.50, .38), (.20, .30), (.85, .17), (1.42, .03)]
    for i, t in enumerate(a):
        c = V3(math.sin(t) * R_, 0, math.cos(t) * R_ + .8); u = V3(math.sin(t), 0, math.cos(t)); pf = 1.10 if L == 0 and i % 2 else .96; tp = 1 - .22 * (t / .8) ** 4; top.append([c + (0, y * tp, 0) + u * h * pf * tp for y, h in ch]); bot.append([c + (0, y * tp, 0) + u * (.02 if k in (0, 6) else -.015 * (pf - .9) * 10 * .3) for k, (y, h) in enumerate(ch)])
    mf = lambda i, j: (CLO1, CLO2)[(i // (4 if L == 0 else 2)) % 2]; b.grid(np.array(top), None, flip=False, matfn=mf); b.grid(np.array(bot), None, flip=True, matfn=mf); T_, B_ = np.array(top), np.array(bot)
    for i, f in ((0, True), (-1, False)): b.grid(np.array([B_[i], T_[i]]), CLO1, flip=f)
    st = 2 if L == 0 else 2
    for i in range(0, len(a), st if L == 0 else 3):
        s = .22 if a[i] > 0 else -.22
        for k in ((1, 3, 5) if L == 0 else (1, 5)): mid = V3(s * 1.6, bot[i][k][1] * .28, 2.05); b.tube([bot[i][k], mid], .0045, WHITE, 3, caps=False)
    [b.tube([(s * 1.6 * .22 / .22 * .22, y, 2.05), (s * .20, y * .25, 1.30)], .012, BLK, 4) for s in (1, -1) for y in (-.35, .28)]; return P


def canoa(L):
    """Dug-out fishing canoe pulled up on the sand."""
    P, b = new(1.2, 5, .8); P.solid(0, 0, 0, 1.0, 4.6, .6); m = [27, 11, 7][L]; t = np.linspace(-1, 1, m); u = np.linspace(-1, 1, [15, 7, 5][L]); w = .50 * (1 - np.abs(t) ** 2.4) + .012; k = .02 + .30 * np.abs(t) ** 4; h = .50 + .30 * np.abs(t) ** 2.6; W2 = grain('8c6238', 'y')
    def hull(s, d): return np.array([[(np.sign(x) * abs(x) ** .62 * ww * s, y * 2.5 * (1 - .012 * d), kk + d * .022 + (hh - kk - d * .022) * abs(x) ** 2.6) for x in u] for y, ww, kk, hh in zip(t, w, k, h)])
    O, I = hull(1., 0), hull(.945, 1); b.grid(O, P1, flip=True); b.grid(I, W2, flip=False)
    for c in (0, -1): b.grid(np.array([O[:, c], I[:, c]]), P2, flip=c == 0)
    for e in (0, -1): b.grid(np.array([O[e], I[e]]), P2, flip=e != 0)
    if L < 2:
        [b.tube(O[:, c] + (0, 0, .004), .016, P2, 6 if L == 0 else 4) for c in (0, -1)]; [b.box((0, y, .40), (2 * .50 * (1 - abs(y / 2.5) ** 2.4) * .93, .20, .028), grain('a87646', 'x'), .006 if L == 0 else 0) for y in (-1.25, .15, 1.45)]
    if L == 0:
        [b.tube([(x * .97, y, z + .006) for x, y, z in (I[i, 1], I[i, 3], I[i, 7], I[i, 11], I[i, 13])], .013, W2, 5) for i in range(5, 23, 3)]; b.tube([(-.16, -1.3, .435), (-.10, .9, .445)], .016, grain('b98a55', 'y'), 7); q = Builder(); q.extrude(rrect(.15, .50, .07, 5), -.008, .008, grain('b98a55', 'y'), True, True); b.merge(q, mv(-.093, 1.12, .448, rz=-2)); b.box((.12, 1.95, .17), (.30, .42, .20), Mat('2f6da8', .6), .02, 1); a = np.linspace(0, 4 * TAU, 60); b.tube(np.c_[.05 + (.12 + .012 * np.sin(a * .3)) * np.cos(a), -1.9 + (.12 + .01 * np.cos(a * .4)) * np.sin(a), .30 + a * .0016], .011, Mat('d9c79a', .9), 5, caps=False)
        for s in (1, -1): text(b, 'JANDIRA', .11, P2, mv(s * .4675, -1.30, .455, rz=(90 if s > 0 else -90) + s * -9, rx=0) @ mv(rx=-14) @ RX, f='lobster-latin-400', w=.60)
    return P


def gerador(L):
    P, b = new(2.2, 1.1, 1.5); P.solid(0, 0, 0, 2.1, 1.0, 1.45); b.box((0, 0, .10), (2.2, 1.1, .16), DARK, .012 if L == 0 else 0); b.box((0, 0, .80), (2.1, 1.0, 1.22), P1, .05 if L == 0 else 0, 2 if L == 0 else 1)
    if L == 0:
        for f in (0, 180):
            q = Builder(); q.box((-.48, -.503, .84), (.86, .012, .86), DARK, .004); [q.box((-.48, -.512, .46 + k * .076), (.80, .020, .050), P1, .003, 1, rot=mv(rx=-24)[:3, :3]) for k in range(11)]; q.box((.52, -.504, .80), (.80, .010, .96), P1, .004); [q.box((.52 + s * .36, -.512, z), (.03, .02, .10), STEEL, .004) for s in (1,) for z in (.45, 1.15)]; b.merge(q, mv(rz=f))
        b.box((.42, -.514, 1.02), (.46, .016, .38), Mat('3b4146', .5), .006); b.box((.33, -.525, 1.10), (.20, .008, .10), Mat('a9c8a0', .15)); [b.revolve([(.018, 0), (.014, .010), (0, .012)], m, 10, 'y', (.52 + k * .055, -.522, 1.12), flip=False) for k, m in enumerate((RED, YEL, GRE))]; [b.revolve([(.028, 0), (.026, .008), (0, .008)], WHITE, 12, 'y', (.30 + k * .085, -.522, .94), flip=False) for k in range(4)]; b.box((.62, -.516, .62), (.16, .006, .16), YEL); b.add([(.565, -.520, .565), (.675, -.520, .565), (.62, -.520, .67)], [(0, 1, 2)], BLK)
        b.tube([(.80, .22, 1.38), (.80, .22, 1.62), (.80, .22, 1.70), (.86, .22, 1.77), (.96, .22, 1.79)], .045, Mat('4c4f52', .6, .6), 10); [b.tube([(x, -.1, 1.40), (x, -.1, 1.475), (x, .1, 1.475), (x, .1, 1.40)], .014, STEEL, 6) for x in (-.85, .45)]; b.revolve([(0, 1.40), (.055, 1.40), (.055, 1.44), (0, 1.45)], RED, 12, 'z', (-.1, .30, 0))
    return P


def servidor(L):
    """Server rack for the archive mission."""
    P, b = new(.7, .9, 2.1); P.solid(0, 0, 0, .65, .85, 2.1)
    if L: b.box((0, 0, 1.05), (.65, .85, 2.1), BLK); b.box((0, -.43, 1.05), (.56, .02, 1.95), DARK); return P
    for s in (1, -1): b.box((s * .315, 0, 1.05), (.02, .85, 2.06), BLK, .004); [b.box((s * .290, y, 1.05), (.035, .05, 2.0), GUN, .003) for y in (-.385, .385)]
    b.box((0, 0, .035), (.65, .85, .07), BLK, .006); b.box((0, 0, 2.07), (.65, .85, .06), BLK, .006); b.box((0, .40, 1.05), (.60, .01, 1.95), DARK); rg = P.rg; z = .11; i = 0
    while z < 1.95:
        u = (.044, .088, .044, .132)[int(rg.integers(4))]; u = min(u, 2.0 - z); b.box((0, -.02, z + u / 2), (.545, .74, u - .005), (GUN, POLY)[i % 2], .003); f = -.392
        [b.box((s * .235, f - .004, z + u / 2), (.016, .012, u * .7), STEEL, .002) for s in (1, -1)]; nd = 8 if u > .06 else 4; [b.box((-.185 + .040 * k, f, z + u / 2), (.034, .008, u * .78), Mat('16181a', .5), .002) for k in range(nd)]; [b.box((-.185 + .040 * k + .011, f - .005, z + u * .28), (.005, .003, .005), Mat(('40e0a0', '40a0ff', '40e0a0', 'ffb040')[int(rg.integers(4))], .3, 0, 'lamp')) for k in range(nd)]; b.box((.185, f - .002, z + u / 2), (.05, .004, min(u * .5, .02)), Mat(('40e0a0', '40a0ff')[i % 2], .3, 0, 'lamp')); z += u + .003; i += 1
    return P


def pacote(L):
    """Delivery parcel."""
    P, b = new(.45, .35, .3); TPE = Mat('d9c193', .35)
    if L < 2: b.box((0, 0, .15), (.45, .35, .30), Mat('b0834f', .9), .006 if L == 0 else 0, 1); b.box((0, 0, .1505), (.452, .055, .302), TPE)
    if L == 0: b.box((0, 0, .3003), (.002, .35, .001), DARK); b.box((.10, -.1755, .185), (.15, .002, .10), WHITE); [b.box((.05 + .0065 * k, -.1768, .165), (.0035 if k % 3 else .002, .001, .035), BLK) for k in range(14)]; [b.box((.10, -.1768, .222 - .012 * k), (.13 - .03 * (k % 2), .001, .004), BLK) for k in range(3)]; text(b, 'FRÁGIL', .030, RED, mv(-.13, -.1757, .20) @ RX, f='anton-latin-400', res=1)
    else: b.box((.10, -.176, .185), (.15, .002, .10), WHITE)
    return P


def drive(L):
    """The evidence: a rugged orange hard drive."""
    P, b = new(.2, .3, .1)
    if L < 2: b.box((0, 0, .022), (.100, .145, .028), GUN, .005, 2); [b.box((0, s * .063, .022), (.110, .026, .040), ORA, .010, 3) for s in (1, -1)]; [b.box((s * .049, 0, .022), (.012, .12, .040), ORA, .005, 2) for s in (1, -1)]; b.box((0, -.0765, .022), (.026, .004, .010), DARK); b.box((.034, -.0765, .022), (.006, .003, .006), LT)
    if L == 0: text(b, 'VENTO SUL', .010, WHITE, mv(0, .008, .0365), res=1); b.box((0, -.014, .0363), (.055, .022, .0006), CREAMP)
    return P


def rampa(L):
    """Stunt ramp: chequered plate on a trussed frame."""
    P, b = new(4, 7, 1.7); w, h, d = 2, 1.7, 3.5; P.x['ramp'] = [w, h, d]; b.poly([(-w, d, .02), (w, d, .02), (w, -d, h), (-w, -d, h)], P1, flip=True); zt = lambda y: .02 + (h - .02) * (d - y) / (2 * d); a = math.atan2(h - .02, 2 * d)
    if L == 2: b.poly([(-w, -d, 0), (w, -d, 0), (w, -d, h), (-w, -d, h)], DARK); [b.poly([(s * w, d, 0), (s * w, -d, 0), (s * w, -d, h)], P2, flip=s > 0) for s in (1, -1)]; return P
    b.poly([(-w, d, -.0), (w, d, -.0), (w, -d, h - .05), (-w, -d, h - .05)], DARK); R3 = mv(rx=-math.degrees(a))[:3, :3]
    for s in (1, -1):
        b.box((s * w, 0, (h + .02) / 2 - .02), (.09, 2 * d / math.cos(a), .12), P2, .01 if L == 0 else 0, 1, rot=R3); b.box((s * w, -.1, .04), (.08, 2 * d - .3, .08), P2); [b.box((s * w, y, zt(y) / 2), (.07, .07, max(.05, zt(y) - .05)), P2) for y in (2.2, 1.0, -.2, -1.4, -2.5, -3.44)]; ys = (2.2, 1.0, -.2, -1.4, -2.5, -3.44); [b.tube([(s * w, y0, .06), (s * w, y1, zt(y1) - .05)], .024, P2, 6 if L == 0 else 4) for y0, y1 in zip(ys, ys[1:])]
    b.box((0, -d + .02, h - .06), (2 * w, .06, .12), P2, .01 if L == 0 else 0); b.box((0, -d + .06, .04), (2 * w, .08, .08), P2); [b.tube([(s * w, -d + .06, .06), (-s * w, -d + .06, h - .1)], .026, P2, 6 if L == 0 else 4) for s in (1, -1)]
    for i in range(5): y = d - 1.0 - i * 1.25; [b.poly([(s * 1.4, y + .35, zt(y + .35) + .006), (0, y - .35, zt(y - .35) + .006), (0, y - .65, zt(y - .65) + .006), (s * 1.4, y + .05, zt(y + .05) + .006)], YEL, flip=s > 0) for s in (1, -1)]
    if L == 0: [b.box((0, y, zt(y) + .004), (2 * w - .1, .018, .010), GALV, 0, 1, rot=R3) for y in np.arange(-3.2, 3.3, .32)]
    return P


def antena(L):
    P, b = new(1.2, 1.2, 1.4); n = [28, 12, 7][L]; pr = [(0, 0), (.15, .008), (.30, .034), (.45, .078), (.58, .130), (.66, .170)]; D = Builder(); D.revolve(pr, OFFW, n, 'y', flip=False); D.revolve([(r, h - .012) for r, h in pr], OFFW, n, 'y', flip=True); D.revolve([(.66, .17), (.672, .164), (.66, .158)], OFFW, n, 'y'); D.V = [v * (1, -1, 1) for v in D.V]; D.F = [f[::-1] for f in D.F]
    if L < 2: [D.tube([(math.cos(a) * .62, -.15, math.sin(a) * .62), (math.cos(a) * .03, -.56, math.sin(a) * .03)], .009, GALV, 5) for a in (math.pi / 2, math.pi / 2 + TAU / 3, math.pi / 2 - TAU / 3)]; D.revolve([(0, -.64), (.035, -.64), (.035, -.52), (.055, -.50), (.055, -.47), (0, -.47)], OFFW, 12, 'y')
    b.merge(D, mv(0, -.12, .92, rx=-38)); b.tube([(0, .04, 0), (0, .04, .90)], .030, GALV, [10, 6, 4][L])
    if L < 2: [b.tube([(0, .04, .55), (.32 * math.cos(a), .04 + .32 * math.sin(a), .01)], .014, GALV, 5) for a in (.5, 2.6, 4.7)]; b.box((0, -.02, .90), (.10, .16, .10), GALV, .01 if L == 0 else 0)
    return P


def bandeira(L):
    """Bunting string of the festas, 6 m."""
    P, b = new(6, .1, .6, air=1); t = np.linspace(-3, 3, 19 if L < 2 else 5); z = .09 * (t ** 2) / 3 - .27; b.tube(np.c_[t, 0 * t, z], .006, WHITE, 4 if L == 0 else 3, caps=False)
    if L < 2: cs = ('d94f3d', 'f0c23c', '3d7fd9', '5fb36a', 'e98a3a', 'e8e4da', 'c2559a'); [b.add([(x - .11, 0, zz), (x + .11, 0, zz), (x + .11, .02 * math.sin(i), zz - .30), (x, .02 * math.sin(i), zz - .20), (x - .11, .02 * math.sin(i), zz - .30)], [(0, 1, 3), (0, 3, 4), (1, 2, 3), (3, 1, 0), (4, 3, 0), (3, 2, 1)], Mat(cs[i % 7], .8)) for i, x in enumerate(np.linspace(-2.86, 2.86, 21)) for zz in (.09 * x * x / 3 - .27,)]
    return P


# ---- hand-held gear: origin at the grip, muzzle towards -Y (game +Z), +X is the shooter's left
def bore(b, y, z, r, L=0):
    """Dark muzzle mouth."""
    b.revolve([(0, 0), (r, 0)], Mat('050505', .9), 12 if L == 0 else 6, 'y', (0, y, z), flip=False)


def guard(b, pts, r, m, L): return b.tube(catmull(pts, 4) if L == 0 else pts, r, m, 7 if L == 0 else 4)


def ribs(b, x, front, back, zs, h, m, fill=.62, n=1, gap=.0035):
    """Grip texture that follows the slant of a grip: front and back are its outlines [(y, z)…] from the top down."""
    f, k = np.array(front, float)[::-1], np.array(back, float)[::-1]
    for z in zs:
        a, c = np.interp(z, f[:, 1], f[:, 0]), np.interp(z, k[:, 1], k[:, 0]); w = (c - a) * fill; o = (a + c) / 2 - w / 2; q = (w - gap * (n - 1)) / n
        for s in (1, -1): [b.box((s * x, o + q / 2 + j * (q + gap), z), (.0014, q, h), m, .0005, 1) for j in range(n)]


def w_pistola(L):
    P, b = new(.05, .2, .15, air=1); e = .0022 if L == 0 else 0; ST = Mat('2c2f33', .32, .8)
    slab(b, [(-.152, .031), (.043, .031), (.043, .052), (.037, .059), (-.140, .059), (-.152, .050)], -.0132, .0132, ST, e * 1.6)
    if L == 2: slab(b, [(-.12, .014), (.05, .014), (.05, .031), (-.12, .031)], -.011, .011, POLY); slab(b, [(-.01, .02), (.012, -.088), (.058, -.09), (.04, .02)], -.013, .013, POLY); return P
    gp = [(-.132, .017), (-.090, .0155), (-.046, .014), (-.016, .009), (-.009, -.008), (.004, -.050), (.012, -.088), (.036, -.0900), (.059, -.091), (.054, -.062), (.043, -.030), (.035, .000), (.039, .014), (.054, .022), (.047, .0315), (-.030, .0315), (-.132, .0315)]; slab(b, chaikin(gp) if L == 0 else gp, -.0128, .0128, POLY, e * 1.8)
    guard(b, [(0, -.050, .016), (0, -.057, -.006), (0, -.052, -.017), (0, -.040, -.0205), (0, -.018, -.018), (0, -.004, -.010)], .0034, POLY, L); slab(b, [(-.030, .013), (-.022, .013), (-.026, -.001), (-.034, -.012), (-.037, -.011), (-.032, .001)], -.003, .003, GUN)
    b.tube([(0, -.1515, .046), (0, -.1555, .046)], .0072, STEEL, 12 if L == 0 else 6); bore(b, -.1558, .046, .0048, L); slab(b, [(.008, -.087), (.062, -.0915), (.063, -.098), (.007, -.0945)], -.0138, .0138, BLK, e)
    if L == 0:
        for s in (1, -1): [b.box((s * .0131, .036 - .0052 * k, .046), (.0012, .0022, .019), BLK) for k in range(7)]; b.box((s * .0131, -.118, .040), (.0010, .040, .0012), BLK)
        ribs(b, .0129, [(-.009, -.004), (.004, -.050), (.012, -.088)], [(.036, .000), (.043, -.030), (.054, -.062), (.059, -.091)], np.arange(-.076, -.010, .0085), .0055, Mat('1d1f21', .9), .70, 3)
        b.box((-.0096, -.055, .0535), (.0082, .034, .0118), CH, .001); b.box((0, -.143, .0615), (.0032, .006, .0050), BLK); b.box((0, -.1405, .0625), (.0020, .002, .0024), Mat('e8f4c8', .4)); [b.box((s * .0052, .0335, .0618), (.0055, .008, .0058), BLK, .0006) for s in (1, -1)]; b.box((0, .0365, .0600), (.016, .003, .0025), BLK)
        b.box((.0137, .008, .0245), (.003, .030, .0042), STEEL, .001); b.box((.0137, -.0155, .006), (.0026, .007, .007), BLK, .001); [b.revolve([(.0022, 0), (.0018, .0006), (0, .0006)], STEEL, 8, 'x', (s * .0128, y, z), flip=s < 0) for s in (1, -1) for y, z in ((-.036, .024), (.030, .020))]
    return P


def w_smg(L):
    """Compact machine pistol of the port guards."""
    P, b = new(.06, .5, .3, air=1); e = .003 if L == 0 else 0; n = 12 if L == 0 else 6
    slab(b, [(-.215, .024), (.030, .020), (.052, .030), (.052, .066), (.044, .075), (-.205, .075), (-.215, .066)], -.0175, .0175, GUN, e)
    gp = [(-.028, .022), (-.014, .006), (-.004, -.045), (.002, -.088), (.026, -.090), (.050, -.092), (.046, -.060), (.036, -.020), (.034, .021)]; slab(b, chaikin(gp) if L == 0 else gp, -.0145, .0145, POLY, e)
    slab(b, [(-.132, .024), (-.128, -.090), (-.124, -.168), (-.086, -.172), (-.088, -.090), (-.090, .024)], -.0115, .0115, BLK, e * .7); b.tube([(0, -.215, .048), (0, -.300, .048)], .0105, GUN, n); b.tube([(0, -.292, .048), (0, -.352, .048)], .0165, POLY, n); bore(b, -.3525, .048, .006, L)
    if L == 2: return P
    slab(b, [(-.146, .024), (-.144, -.030), (-.076, -.030), (-.074, .024)], -.0165, .0165, POLY, e); guard(b, [(0, -.076, .010), (0, -.074, -.016), (0, -.060, -.0225), (0, -.030, -.022), (0, -.008, -.012)], .0036, POLY, L); slab(b, [(-.044, .022), (-.034, .022), (-.038, .002), (-.047, -.010), (-.050, -.008), (-.045, .006)], -.0035, .0035, GUN)
    for s in (1, -1): b.tube([(s * .0200, .050, .060), (s * .0200, .262, .060), (s * .0200, .270, .050)], .0048, GUN, 6 if L == 0 else 4)
    slab(b, [(.262, .070), (.276, .066), (.278, -.030), (.268, -.040), (.260, -.030)], -.021, .021, POLY, e)
    if L == 0:
        b.box((0, -.090, .0785), (.018, .220, .007), BLK, .001); [b.box((0, -.190 + .0125 * k, .0835), (.018, .0065, .0045), BLK) for k in range(17)]; b.box((-.0170, -.070, .058), (.003, .052, .017), CH, .001); [b.box((s * .0176, -.165 + .012 * k, .046), (.002, .006, .026), BLK, .0005) for s in (1, -1) for k in range(5)]; b.box((.024, -.150, .064), (.014, .010, .010), BLK, .002)
        b.box((0, -.192, .092), (.005, .008, .013), BLK, .001); b.box((0, .020, .091), (.018, .008, .011), BLK, .001); b.box((.0182, .012, .030), (.003, .016, .006), RED, .001); [b.tube([(0, -.300 - .012 * k, .048), (0, -.304 - .012 * k, .048)], .0175, BLK, 12) for k in range(4)]; [b.box((s * .0117, -.108, z), (.001, .024, .004), Mat('2f3235', .6)) for s in (1, -1) for z in np.arange(-.155, -.04, .018)]; ribs(b, .0146, [(-.014, .006), (-.004, -.045), (.002, -.088)], [(.034, .000), (.036, -.020), (.046, -.060), (.050, -.092)], np.arange(-.080, -.010, .010), .0045, BLK, .64)
    return P


def w_escopeta(L):
    """Pump shotgun with walnut furniture."""
    P, b = new(.06, 1, .2, air=1); n = 16 if L == 0 else 7; e = .004 if L == 0 else 0; WD = grain('7a4826', 'y', .42)
    b.tube([(0, -.13, .058), (0, -.660, .058)], .0118, GUN, n); bore(b, -.6603, .058, .0088, L); b.tube([(0, -.12, .031), (0, -.560, .031)], .0112, GUN, n)
    slab(b, [(-.150, .016), (.020, .014), (.052, .026), (.060, .050), (.030, .070), (-.140, .072), (-.150, .064)], -.0165, .0165, GUN, e)
    V = [(.014, .044, .018, .050), (.0150, .085, -.010, .046), (.0160, .120, -.030, .034), (.0170, .170, -.042, .036), (.0185, .260, -.062, .039), (.0195, .352, -.082, .042)]; k = 5 if L == 0 else 1
    loft(b, [[(x, y, (z0 + z1) / 2 + zz) for x, zz in rrect(2 * w, z1 - z0, w * .85, k)] for w, y, z0, z1 in V], WD); slab(b, [(.352, -.083), (.352, .043), (.366, .044), (.374, .010), (.372, -.050), (.366, -.085)], -.0195, .0195, BLK, e)
    f = [(.0165, -.250), (.0185, -.262), (.0185, -.420), (.0160, -.436)]; loft(b, [[(x, y, .030 + z) for x, z in rrect(2 * r, 2 * r * .98, r * .7, k)] for r, y in f], WD)
    if L == 2: return P
    guard(b, [(0, -.078, .016), (0, -.082, -.012), (0, -.062, -.022), (0, -.022, -.020), (0, -.004, .002), (0, .004, .016)], .0034, GUN, L); slab(b, [(-.044, .016), (-.035, .016), (-.037, .000), (-.046, -.012), (-.049, -.011), (-.045, .002)], -.003, .003, STEEL)
    if L == 0:
        [b.box((0, -.272 - .0118 * i, .030), (.0385, .0035, .030), Mat('4e2c16', .6), .001) for i in range(13)]; b.tube([(0, -.556, .031), (0, -.576, .031)], .0135, GUN, 14); b.box((0, -.545, .0445), (.026, .012, .020), GUN, .002); b.sphere((0, -.652, .0722), .0026, Mat('e6c25a', .25, .9), 6, 8); b.box((-.0160, -.055, .052), (.003, .064, .018), CH, .001); b.box((0, -.050, .0145), (.020, .070, .003), BLK, .001); b.box((.0170, .012, .058), (.003, .010, .006), STEEL, .001)
        [b.revolve([(.0028, 0), (.0022, .0007), (0, .0007)], STEEL, 8, 'x', (s * .0165, y, z), flip=s < 0) for s in (1, -1) for y, z in ((-.10, .034), (.012, .030))]; b.tube([(0, .170, -.034), (0, .170, -.049)], .0026, STEEL, 6); [b.box((s * .0163, .088 + .006 * i, .010 - .0045 * i + .008 * j), (.0010, .004, .004), Mat('4e2c16', .7)) for s in (1, -1) for i in range(7) for j in range(3)]
    return P


def w_fuzil(L):
    """Carbine of the private security force."""
    P, b = new(.07, .9, .3, air=1); n = 14 if L == 0 else 6; e = .003 if L == 0 else 0
    slab(b, [(-.150, .040), (.108, .040), (.112, .052), (.108, .070), (.090, .076), (-.150, .076)], -.0165, .0165, GUN, e)
    slab(b, [(-.150, .042), (-.150, .012), (-.090, .006), (-.086, .014), (-.020, .012), (.030, .016), (.070, .030), (.108, .042)], -.0155, .0155, GUN, e)
    gp = [(-.014, .034), (-.010, -.010), (.010, -.060), (.022, -.098), (.042, -.099), (.062, -.100), (.054, -.062), (.040, -.020), (.036, .034)]; slab(b, chaikin(gp) if L == 0 else gp, -.0145, .0145, POLY, e)
    M_ = [(-.143, .032), (-.150, -.060), (-.166, -.128), (-.182, -.176), (-.126, -.190), (-.112, -.138), (-.098, -.066), (-.094, .032)]; slab(b, chaikin(M_) if L == 0 else M_, -.0120, .0120, BLK, e * .8)
    k = 3 if L == 0 else 1; loft(b, [[(x, y, .052 + z) for x, z in rrect(.044, .054, .014, k)] for y in (-.150, -.395)] + [[(x, -.400, .052 + z) for x, z in rrect(.036, .046, .012, k)]], POLY); b.tube([(0, -.395, .054), (0, -.545, .054)], .0088, GUN, n); b.tube([(0, -.535, .054), (0, -.588, .054)], .0118, GUN, n); bore(b, -.5885, .054, .0060, L)
    b.tube([(0, .105, .056), (0, .270, .056)], .0145, GUN, n); gp = [(.150, .074), (.150, .040), (.178, .034), (.196, .010), (.262, -.044), (.309, -.054), (.310, .014), (.312, .079), (.250, .080)]; slab(b, chaikin(gp) if L == 0 else gp, -.0170, .0170, POLY, e); slab(b, [(.302, -.054), (.316, -.050), (.318, .074), (.306, .080)], -.0180, .0180, BLK, e)
    if L == 2: return P
    guard(b, [(0, -.084, .012), (0, -.084, -.008), (0, -.066, -.018), (0, -.022, -.016), (0, -.006, -.004)], .0034, GUN, L); slab(b, [(-.044, .014), (-.035, .014), (-.038, -.001), (-.046, -.010), (-.049, -.008), (-.045, .003)], -.003, .003, GUN)
    if L == 0:
        b.box((0, -.155, .0792), (.0205, .490, .0062), BLK, .001); [b.box((0, -.392 + .0128 * i, .0838), (.0205, .0068, .0040), BLK) for i in range(38)]
        for s in (1, -1): [b.box((s * .0222, -.180 - .045 * i, .052), (.0016, .032, .0085), Mat('0e0f10', .9), .0006) for i in range(5)]; [b.box((s * .0160, -.375 + .045 * i, .0300 if 0 else .0275), (.012, .030, .002), Mat('0e0f10', .9)) for i in range(5)]
        ribs(b, .0121, M_[:4], M_[4:][::-1], np.arange(-.158, -.02, .017), .0035, Mat('303336', .6), .66); ribs(b, .0146, [(-.010, -.010), (.010, -.060), (.022, -.098)], [(.036, .018), (.040, -.020), (.054, -.062), (.062, -.100)], np.arange(-.088, -.016, .010), .0040, BLK, .62)
        b.box((-.0166, -.062, .058), (.002, .058, .018), Mat('0e0f10', .8)); b.box((-.0172, -.062, .058), (.002, .050, .012), CH, .0008); b.box((-.020, .042, .062), (.010, .012, .010), GUN, .002); b.box((0, .098, .0775), (.046, .012, .007), BLK, .001); b.box((.0162, .010, .030), (.003, .016, .006), STEEL, .001); b.box((.0164, -.075, .034), (.003, .014, .020), GUN, .001)
        # red-dot optic on a riser, folded front sight, sling loop
        b.box((0, -.045, .0915), (.024, .052, .012), BLK, .002); b.tube([(0, -.085, .115), (0, -.005, .115)], .0190, BLK, 16); [b.tube([(0, y, .115), (0, y + s * .0015, .115)], .0158, Mat('5a2a34', .05, .3), 14) for y, s in ((-.0855, -1), (-.0045, 1))]; b.box((-.0215, -.045, .115), (.010, .016, .016), BLK, .002); b.box((0, -.375, .0885), (.014, .024, .006), BLK, .001); b.tube([(.017, .290, -.030), (.028, .290, -.030), (.028, .290, -.012), (.017, .290, -.012)], .0020, STEEL, 5)
        [b.box((math.cos(a) * .0112, -.565, .054 + math.sin(a) * .0112), (.0035, .026, .0035), Mat('0e0f10', .9), 0, 1, rot=mv(ry=-math.degrees(a))[:3, :3]) for a in np.arange(5) * TAU / 5 + .3]
    return P


def w_taco(L):
    """Ash bat, taped handle."""
    P, b = new(.08, .9, .08, air=1); n = [22, 9, 5][L]; b.revolve([(0, .108), (.018, .106), (.0235, .098), (.0240, .088), (.0150, .076), (.0132, .060), (.0128, -.10), (.0148, -.22), (.0195, -.36), (.0265, -.50), (.0312, -.60), (.0325, -.70), (.0305, -.742), (.0230, -.762), (0, -.768)], grain('c39a5e', 'y', .38), n, 'y', flip=False)
    if L == 0:
        t = np.linspace(0, 1, 100); b.revolve([(.0142, .070), (.0140, -.150), (.0150, -.152)], Mat('26282a', .9), n, 'y', flip=False); a = t * 13 * TAU; b.tube(np.c_[.0144 * np.cos(a), .070 - .220 * t, .0144 * np.sin(a)], .0011, Mat('3a3d40', .9), 4, caps=False); b.revolve([(.0327, -.545), (.0329, -.548), (.0333, -.572), (.0331, -.575)], NAVY, n, 'y', flip=False); q = Builder(); text(q, 'MARESIA', .020, Mat('5a2412', .7), res=1); V = q.verts(); ang = V[:, 1] / .0326; b.add(np.c_[np.sin(ang) * .0328, -.645 + V[:, 0] * 1.0, np.cos(ang) * .0328], q.F, Mat('5a2412', .7))
    elif L == 1: b.revolve([(.0142, .070), (.0145, -.150)], Mat('26282a', .9), n, 'y', flip=False)
    return P


def w_sinal(L):
    """Flare gun."""
    P, b = new(.06, .25, .2, air=1); n = 16 if L == 0 else 7; e = .003 if L == 0 else 0; b.tube([(0, .010, .044), (0, -.150, .044)], .0195, ORA, n); b.tube([(0, -.138, .044), (0, -.166, .044)], .0215, ORA, n); bore(b, -.1665, .044, .0165, L)
    gp = [(-.050, .022), (-.012, .014), (-.004, -.030), (.006, -.088), (.028, -.090), (.050, -.092), (.046, -.050), (.034, -.006), (.040, .040), (.030, .062), (-.020, .064), (-.050, .058)]; slab(b, chaikin(gp) if L == 0 else gp, -.0150, .0150, ORA, e)
    if L < 2: guard(b, [(0, -.052, .022), (0, -.057, -.004), (0, -.050, -.019), (0, -.030, -.022), (0, -.002, -.014)], .0036, ORA, L); slab(b, [(-.030, .018), (-.021, .018), (-.024, .002), (-.033, -.008), (-.036, -.006), (-.031, .006)], -.0035, .0035, BLK); slab(b, [(.026, .058), (.044, .074), (.050, .070), (.040, .046)], -.0045, .0045, BLK, .001 if L == 0 else 0)
    if L == 0: ribs(b, .0151, [(-.012, .014), (-.004, -.030), (.006, -.088)], [(.034, -.006), (.046, -.050), (.050, -.092)], np.arange(-.082, -.016, .010), .0045, BLK, .64); [b.revolve([(.0205, y), (.0225, y - .002), (.0225, y - .008), (.0205, y - .010)], Mat('c44d10', .5), 16, 'y', (0, 0, .044), flip=False) for y in (-.05, -.09, -.13)]; b.box((0, -.150, .0675), (.004, .010, .007), BLK, .001); [b.revolve([(.0045, 0), (.004, .0012), (0, .0012)], STEEL, 8, 'x', (s * .0150, -.030, .034), flip=s < 0) for s in (1, -1)]
    return P


def chave(L):
    """Adjustable wrench."""
    P, b = new(.08, .4, .03, air=1); e = .0015 if L == 0 else 0; s = lambda o, w, m: b.merge(slab(Builder(), [(p[1], p[0]) for p in o], -w, w, m, e), np.array([[0, 0, 1, 0], [0, 1, 0, 0], [1, 0, 0, 0], [0, 0, 0, 1.]]) @ np.eye(4))
    # drawn flat in the YZ side plane, then the thickness stays along X
    slab(b, [(.085, -.011), (.092, 0), (.085, .011), (-.130, .0125), (-.150, .024), (-.205, .034), (-.246, .030), (-.226, .016), (-.180, .010), (-.176, -.010), (-.160, -.030), (-.140, -.022), (-.125, -.0125)], -.0055, .0055, CH, e); slab(b, [(-.184, -.008), (-.184, .006), (-.196, .000), (-.236, -.008), (-.240, -.022), (-.196, -.034), (-.166, -.032)], -.0050, .0050, CH, e)
    if L < 2: b.tube([(0, -.166, -.024), (0, -.150, -.012)], .0062, STEEL, 10 if L == 0 else 5); slab(b, [(.080, -.0125), (.088, 0), (.080, .0125), (-.060, .0135), (-.070, 0), (-.060, -.0135)], -.0072, .0072, RED, .003 if L == 0 else 0)
    if L == 0: [b.tube([(0, -.164 + .0035 * k, -.0225 + .0026 * k), (0, -.1625 + .0035 * k, -.0214 + .0026 * k)], .0070, CH, 10) for k in range(4)]; [slab(b, [(-.075, -.0045), (-.075, .0045), (-.120, .0045), (-.120, -.0045)], x, x + .0006, STEEL) for x in (-.0061, .0055)]; b.revolve([(.0055, 0), (.0055, .0154), (0, .0154)], BLK, 10, 'x', (-.0077, .072, 0), flip=False)
    return P


def celular(L):
    """Smartphone, screen towards -Y."""
    P, b = new(.08, .02, .16, air=1)
    if L == 2: b.box((0, 0, 0), (.072, .009, .150), BLK); return P
    k = 5 if L == 0 else 1; o = rrect(.0735, .1520, .0105, k); q = Builder(); i = rrect(.0725, .1510, .0100, k); loft(q, [ring3(i, -.0043), ring3(o, -.0034), ring3(o, .0034), ring3(i, .0043)], Mat('2b3440', .35, .6)); q.extrude(rrect(.0700, .1484, .0088, k), .0043, .0046, Mat('0a0b0d', .08), True, False); q.extrude(rrect(.0672, .1450, .0070, k), .0046, .00475, Mat('9fc6e6', .1, 0, 'lamp'), True, False)
    if L == 0:
        R_ = lambda x, y, w, h, m, r=.002, z=.0049: q.extrude([(a + x, c + y) for a, c in rrect(w, h, min(r, w / 2.1, h / 2.1), 2)], .00475, z, m, True, False); SC = lambda c: Mat(c, .1, 0, 'lamp')
        R_(0, .0655, .017, .0042, Mat('050506', .2), .002); R_(0, .040, .056, .030, SC('f0a25a'), .004); [R_(-.0225 + .015 * i, .010 - .0165 * j, .0108, .0108, SC(('58b368', 'e0563f', '4a7fd0', 'f2c94c', 'a06cd5', 'f4f1ea', '2fa79a', 'e88bb0', '3b4a5a', 'e98a3a', '6bb6e8', 'c94f4f')[i + 4 * j]), .003) for i in range(4) for j in range(3)]; R_(0, -.054, .058, .0160, SC('dfe9f2'), .005); [R_(-.0205 + .0137 * i, -.054, .0105, .0105, SC(c), .003, .0052) for i, c in enumerate(('58b368', '4a7fd0', 'e0563f', '3b4a5a'))]
        g = Builder(); g.extrude(rrect(.028, .028, .007, 4), .0, .0014, Mat('222a34', .4, .5), True, False); [g.revolve([(.0052, .0014), (.0052, .0024), (.0040, .0025), (.0036, .0020), (0, .0020)], Mat('0b0c0e', .1, .3), 14, 'z', (x, y, 0)) for x, y in ((-.0060, .0060), (-.0060, -.0060), (.0062, 0))]; g.revolve([(.0020, .0014), (.0020, .0017), (0, .0017)], Mat('fff4d6', .3), 8, 'z', (.0062, .0085, 0)); q.merge(g, mv(.0190, .0560, -.0043, ry=180)); q.box((.0372, .022, 0), (.0012, .012, .0026), GUN, .0005); q.box((.0372, .002, 0), (.0012, .022, .0026), GUN, .0005)
    b.merge(q, RX); return P


def lanterna_m(L):
    """Hand torch, beam towards -Y."""
    P, b = new(.05, .2, .05, air=1); n = [18, 8, 5][L]; b.revolve([(0, .088), (.0120, .088), (.0140, .084), (.0140, .070), (.0128, .067), (.0128, -.058), (.0150, -.066), (.0205, -.092), (.0215, -.098), (.0215, -.118), (.0190, -.119), (.0185, -.110)] if L == 0 else [(0, .088), (.014, .085), (.013, -.058), (.0215, -.095), (.0215, -.118)], BLK, n, 'y', flip=False); b.revolve([(.0190, -.1120), (0, -.1120)], LT, n, 'y', flip=False)
    if L == 0: [b.revolve([(.0129, y), (.0138, y - .001), (.0138, y - .003), (.0129, y - .004)], BLK, 16, 'y', flip=False) for y in np.arange(-.050, .060, .0075)]; b.box((0, -.052, .0138), (.009, .016, .004), Mat('d8502a', .5), .0015, 2); b.tube([(.010, .086, 0), (.018, .100, 0), (.006, .118, 0), (-.010, .106, 0), (-.008, .086, 0)], .0014, DARK, 4)
    return P


def sacola(L):
    """Duffel bag carried by the handles; the hand is at the origin."""
    P, b = new(.4, .25, .35, air=1); z0 = -.34; k = [5, 2, 1][L]; S_ = [(-.265, .70), (-.258, .88), (-.235, .97), (-.10, 1.02), (.10, 1.02), (.235, .97), (.258, .88), (.265, .70)]
    loft(b, [[(x, y * s * (1 + .02 * math.sin(x * 31)), z0 + z * s - .012 * (abs(x) < .15) * (z > 0)) for y, z in rrect(.235, .235, .095, k)] for x, s in (S_ if L == 0 else S_[::2] + [S_[-1]])], CLO1)
    if L == 2: return P
    for x in (-.115, .115):      # webbing wraps the bag and becomes the handles
        o = np.array(rrect(.235 * 1.062 + .006, .235 * 1.045 + .004, .102, 5 if L == 0 else 2)); a = np.array([[(x + s * .019, y, z0 + z) for y, z in list(o) + [o[0]]] for s in (-1, 1)]); b.grid(a, CLO2, flip=False)
    for y in (-.062, .062):
        h = [(-.115, y * 1.35, z0 + .112), (-.100, y * .85, -.10), (-.050, y * .22, -.012), (0, y * .14, .002), (.050, y * .22, -.012), (.100, y * .85, -.10), (.115, y * 1.35, z0 + .112)]; b.tube(catmull(h, 5) if L == 0 else h, .0085, CLO2, 8 if L == 0 else 4)
    if L == 0:
        b.tube([(0, 0, -.004), (.001, 0, -.004)], .001, BLK, 3); b.box((0, 0, z0 + .1205), (.47, .012, .004), BLK, .001); [b.box((-.225 + .0125 * i, 0, z0 + .1235), (.006, .009, .002), STEEL) for i in range(37)]; b.box((.16, .010, z0 + .127), (.010, .030, .003), STEEL, .001); [b.box((s * .267, 0, z0 + .02), (.006, .10, .022), CLO2, .002) for s in (1, -1)]; b.box((0, 0, .001), (.105, .030, .024), CLO2, .009, 3); b.box((0, -.1235, z0 - .010), (.150, .008, .105), CLO1, .004, 2); b.box((0, -.1285, z0 + .038), (.150, .003, .006), BLK)
    return P


REG = dict(poste=poste, poste_s=poste_s, lanterna=lanterna, semaforo=semaforo, hidrante=hidrante, orelhao=orelhao, banca=banca, banco=banco, lixeira=lixeira, ponto=ponto, pare=placa, rua=lambda L: placa(L, 'rua'), cone=cone, barreira=barreira, cavalete=cavalete, cacamba=cacamba, container=container, pallet=pallet, caixa=caixa, caixa_g=lambda L: caixa(L, 1.5), barril=barril, guardasol=guardasol, cadeira=cadeira, volei=volei, mesa=mesa, vaso=vaso, cerca=cerca, guardrail=guardrail, outdoor=outdoor, rede=rede, boia=boia, fradinho=fradinho, pipa=pipa, bola=bola, salvavidas=salvavidas, cesta=cesta, trave=trave, biruta=biruta, luzpista=luzpista,
           bondinho=bondinho, barraca=barraca, paraquedas=paraquedas, canoa=canoa, gerador=gerador, servidor=servidor, pacote=pacote, drive=drive, rampa=rampa, antena=antena, bandeira=bandeira,
           w_pistola=w_pistola, w_smg=w_smg, w_escopeta=w_escopeta, w_fuzil=w_fuzil, w_taco=w_taco, w_sinal=w_sinal, chave=chave, celular=celular, lanterna_m=lanterna_m, sacola=sacola)
WEAP = [k for k in REG if k.startswith('w_') or k in ('chave', 'celular', 'lanterna_m', 'sacola')]
if __name__ == '__main__': run(REG)
