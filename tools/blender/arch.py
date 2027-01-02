"""Building grammar shared by every architecture script. Model axes: front = -Y, z up, origin at the ground centre."""
from vslib import *
import sys, os, time

R = np.random.default_rng
WALL = Mat('ffffff', .90, 0, 'wall'); WALL2 = Mat('ffffff', .82, 0, 'wall2'); BRICK = Mat('b5694a', .95, 0, 'brick')
CONC = Mat('a9a59c', .92, 0, 'wall', .5); CONC = Mat('a9a59c', .92); CONCD = Mat('77756f', .95); SLAB = Mat('8d8a83', .95); ROOF = Mat('b9b5ac', .95); ROOFD = Mat('6f6c68', .95)
TILE = Mat('b3603c', .85, 0, 'tile'); TILED = Mat('8c4a30', .85, 0, 'tile'); WHITE = Mat('ece9e2', .75); OFFW = Mat('d8d3c8', .8); STONE = Mat('b8ad98', .9); STONED = Mat('8e8576', .95)
WOOD = Mat('6b4429', .7); WOODD = Mat('3f291b', .75); WOODL = Mat('a9784b', .7); IRON = Mat('1c1e20', .55, .5); METAL = Mat('9aa0a4', .45, .8); ALU = Mat('c4c8ca', .35, .9); RUST = Mat('8a4b2c', .9, .2); ZINC = Mat('a3a8aa', .55, .6)
GREEN = Mat('2f6b4f', .6); BLUEP = Mat('2f6fae', .55); TANK = Mat('2b6fb8', .5); DARK = Mat('17181a', .8); RUBB = Mat('1a1a1a', .9)
LAMP = Mat('fff0c8', .4, 0, 'lamp'); PLANT = Mat('4d7a34', .85); SOIL = Mat('4a3626', 1.)
GL, GLT, GLB, GLM = 'claro', 'verde', 'bronze', 'espelho'                 # clear, green, bronze and mirror glass
ROOMS = ('casa', 'escritorio', 'loja', 'saguao', 'liso', 'faixa', 'faixa_tijolo', 'fachada')


def pane(o, u, W, H, g=GL, ty='casa', nx=2, tr=0, fr=0, gap=.5, floors=1, sp=.25, spc=0):
    """Material of one window pane. The shader (OBJ_FRAG, kind 20) shows a furnished room behind it and paints what is not modelled.
    o: lower left corner, u: unit vector to the right; ty: what is behind; nx: panes side by side; tr: transom; fr: painted frame 0 none 1 white 2 aluminium 3 dark.
    faixa / faixa_tijolo: a far row of nx windows that fill `gap` of a painted or brick wall. fachada: a far curtain wall with `floors` storeys, spandrel share sp and colour spc."""
    o, u = np.asarray(o, float), np.asarray(u, float); c = o + u * W / 2; k = ROOMS.index(ty); t = ((GL, GLT, GLB, GLM).index(g)) * 64
    rnd = int(abs(math.sin(round(c @ u * 2) * 12.9898 + round((c[2] + H / 2) * 2) * 78.233 + round(math.atan2(u[1], u[0]) * 8) * 37.719) * 43758.5453) * 997) % 256
    if k < 5: h5 = (H - .4) / .2; b = (min(15, max(0, round((nx - 4) / 2))) if W > 8 else min(7, max(1, nx)) + 8 * tr) + 16 * fr + t
    elif k < 7: h5 = (H - .4) / .2; b = min(31, nx) + 32 * min(7, max(0, round((gap - .3) / .1)))
    else: h5 = floors; b = min(7, max(0, round((sp - .12) / .06))) + 8 * spc + t
    return Mat((min(1, math.sqrt(W / 60)), (min(31, max(0, round(h5))) * 8 + k) / 255, b / 255), 0, 0, 'window', rnd / 255, (o, u, W, H))


def frame_id(m): return 1 if min(m.color) > .7 and m.metal < .5 else 2 if m.metal > .5 and min(m.color) > .3 else 3


class Face:
    """2D frame on a wall: o = bottom-left seen from outside, u = to the right, n = outwards."""
    def __init__(s, b, o, u, L=0):
        s.b, s.o, s.u, s.L = b, np.asarray(o, float), np.asarray(u, float), L; s.n = np.cross(s.u, [0, 0, 1.])

    def p(s, x, z, d=0.): return s.o + s.u * x + s.n * d + np.array([0, 0, z])

    def rect(s, x0, z0, x1, z1, m, d=0.):
        if x1 - x0 > 1e-4 and z1 - z0 > 1e-4: s.b.add([s.p(x0, z0, d), s.p(x1, z0, d), s.p(x1, z1, d), s.p(x0, z1, d)], [(0, 1, 2, 3)], m)

    def glass(s, x0, z0, x1, z1, d=0., g=GL, ty='casa', nx=2, tr=0, fr=0, **k):
        if x1 - x0 > 1e-3 and z1 - z0 > 1e-3: s.rect(x0, z0, x1, z1, pane(s.p(x0, z0, d), s.u, x1 - x0, z1 - z0, g, ty, nx, tr, fr, **k), d)

    def box(s, x0, z0, x1, z1, d0, d1, m, skip=(), taper=None, costas=False):
        """Box between offsets d0 < d1 from the wall. skip: any of back front left right top bottom. costas: it stands free and has a back as well."""
        t = taper or (0, 0); V = [s.p(x0, z0, d0), s.p(x1, z0, d0), s.p(x1, z1, d0), s.p(x0, z1, d0), s.p(x0 + t[0], z0 + t[1], d1), s.p(x1 - t[0], z0 + t[1], d1), s.p(x1 - t[0], z1 - t[1], d1), s.p(x0 + t[0], z1 - t[1], d1)]
        F = dict(back=(3, 2, 1, 0), front=(4, 5, 6, 7), left=(0, 4, 7, 3), right=(5, 1, 2, 6), top=(7, 6, 2, 3), bottom=(0, 1, 5, 4)); sk = {*skip} if costas else {'back', *skip}
        s.b.add(V, [f for k, f in F.items() if k not in sk], m)

    def mould(s, x0, x1, z, prof, m, ends=True):
        """Horizontal moulding: prof = [(offset, dz)...] from bottom to top."""
        P = np.array([[s.p(x0 - (d if ends else 0), z + h, d), s.p(x1 + (d if ends else 0), z + h, d)] for d, h in prof]); s.b.grid(P, m, flip=True)
        if ends:
            for x, fl in ((x0, 1), (x1, 0)):
                q = [s.p(x + (-d if fl else d), z + h, d) for d, h in prof] + [s.p(x, z + prof[-1][1], 0), s.p(x, z + prof[0][1], 0)]; s.b.poly(q, m, flip=not fl)

    def wall(s, x0, z0, x1, z1, holes, m, L=0, depth=.16, rm=None, zs=()):
        """Wall with openings. holes: (x0, z0, x1, z1[, arch height])."""
        if L > 0 or not holes: 
            zz = sorted({z0, z1, *[z for z in zs if z0 < z < z1]})
            for a, b_ in zip(zz, zz[1:]): s.rect(x0, a, x1, b_, m)
            return
        rm = rm or m; hs = [(*h, 0.)[:5] for h in holes]; zz = sorted({z0, z1, *[z for z in zs if z0 < z < z1], *[z for h in hs for z in (h[1], h[3])]}); zz = [z for z in zz if z0 <= z <= z1]
        for a, b_ in zip(zz, zz[1:]):
            c = (a + b_) / 2; xs = sorted([(max(h[0], x0), min(h[2], x1)) for h in hs if h[1] < c < h[3]]); x = x0
            for l, r in xs:
                s.rect(x, a, l, b_, m); x = max(x, r)
            s.rect(x, a, x1, b_, m)
        for hx0, hz0, hx1, hz1, ar in hs:
            t = hz1 - ar; d = -depth; q = lambda a, b_: s.b.add([s.p(*a, 0), s.p(*a, d), s.p(*b_, d), s.p(*b_, 0)], [(3, 2, 1, 0)], rm)
            q((hx1, hz0), (hx1, t)); q((hx0, t), (hx0, hz0)); q((hx0, hz0), (hx1, hz0))
            if ar <= 0: q((hx1, hz1), (hx0, hz1))
            else:
                n = 16; cx = (hx0 + hx1) / 2; hw = (hx1 - hx0) / 2; A = [(cx + hw * math.cos(math.pi * i / n), t + ar * math.sin(math.pi * i / n)) for i in range(n + 1)]
                for i in range(n): q(A[i], A[i + 1])
                h = n // 2; s.b.add([s.p(hx1, hz1)] + [s.p(*a) for a in A[:h + 1]], [(0, i + 2, i + 1) for i in range(h)], m); s.b.add([s.p(hx0, hz1)] + [s.p(*a) for a in A[h:]], [(0, i + 2, i + 1) for i in range(h)], m)

    def glaze(s, x0, z0, x1, z1, rg, L=0, depth=.13, nx=2, nz=1, fm=WHITE, fw=.045, arch=0., g=GL, sill=None, bar=.03, ty='casa'):
        """Glass and frame for an opening. Far levels paint the frame on the glass."""
        d = -depth if L == 0 else .012; zt = z1 - (arch * .3 if L else 0); gm = pane(s.p(x0, z0, d), s.u, x1 - x0, zt - z0, g, ty, nx, int(nz > 1), 0 if L == 0 else frame_id(fm))
        if arch > 0 and L == 0:
            n = 16; cx = (x0 + x1) / 2; hw = (x1 - x0) / 2; t = z1 - arch; s.rect(x0, z0, x1, t, gm, d)
            A = [s.p(cx + hw * math.cos(math.pi * i / n), t + arch * math.sin(math.pi * i / n), d) for i in range(n + 1)]; s.b.add([s.p(cx, t, d)] + A, [(0, i + 1, i + 2) for i in range(n)], gm); s.box(x0, t - .03, x1, t + .03, d, d + .05, fm)
        else: s.rect(x0, z0, x1, zt, gm, d)
        if L == 0:
            f0, f1 = d, d + .055; t = z1 - arch
            s.box(x0, z0, x0 + fw, t, f0, f1, fm, ('left', 'top', 'bottom')); s.box(x1 - fw, z0, x1, t, f0, f1, fm, ('right', 'top', 'bottom')); s.box(x0 + fw, z0, x1 - fw, z0 + fw, f0, f1, fm, ('bottom', 'left', 'right'))
            if arch <= 0: s.box(x0 + fw, z1 - fw, x1 - fw, z1, f0, f1, fm, ('top', 'left', 'right'))
            for i in range(1, nx): x = x0 + (x1 - x0) * i / nx; s.box(x - bar / 2, z0 + fw, x + bar / 2, t - fw, f0, f1 - .01, fm, ('top', 'bottom'))
            for i in range(1, nz): z = z0 + (t - z0) * i / nz; s.box(x0 + fw, z - bar / 2, x1 - fw, z + bar / 2, f0, f1 - .012, fm, ('left', 'right'))
            if sill: s.box(x0 - .08, z0 - .07, x1 + .08, z0, 0, .09, sill)

    def door(s, x0, z0, x1, z1, m, L=0, depth=.14, panels=2, arch=0., leaves=2, fan='casa'):
        d = -depth if L == 0 else .012; s.rect(x0, z0, x1, z1 - arch, m, d)
        if L == 0:
            if arch > 0: s.glaze(x0, z1 - arch - .02, x1, z1, R(1), 0, depth, 1, 1, m, .05, arch, ty=fan); [s.b.tube([s.p((x0 + x1) / 2, z1 - arch, d + .02), s.p((x0 + x1) / 2 + (x1 - x0) / 2 * math.cos(q), z1 - arch + arch * math.sin(q), d + .02)], .012, m, 4, caps=False) for q in (math.pi * .25, math.pi * .5, math.pi * .75)]
            w = (x1 - x0) / leaves; h = z1 - arch - z0
            for l in range(leaves):
                for k in range(panels):
                    a = x0 + l * w; s.box(a + .08, z0 + .12 + k * (h - .1) / panels, a + w - .08, z0 + (k + 1) * (h - .1) / panels, d, d + .03, m, taper=(.03, .03))
            s.b.sphere(s.p((x0 + x1) / 2 + .06, z0 + 1.05, d + .05), .03, Mat('c9a24a', .3, 1.), 4, 6)

    def rail(s, x0, x1, z, d, h=1.0, m=IRON, L=0, style='bars', step=.13, side=True):
        """Balcony railing at distance d from the wall."""
        if L > 1: return
        sg = [((x0, d), (x1, d))] + ([((x0, 0), (x0, d)), ((x1, 0), (x1, d))] if side else [])
        for (xa, da), (xb, db) in sg:
            a, c = s.p(xa, z, da), s.p(xb, z, db); ln = np.linalg.norm(c - a); t = (c - a) / ln; up = np.array([0, 0, 1.])
            if style in ('glass', 'solid'):
                mm = m if style == 'solid' else pane(a if np.dot(t, s.u) >= 0 else c, t if np.dot(t, s.u) >= 0 else -t, ln, h, GLT, 'liso', max(1, round(ln / 1.4)), 0, 2 if L else 0); w = .05 if style == 'solid' else .02; nn = np.cross(t, up) * w / 2
                V = [a - nn, c - nn, c - nn + up * h, a - nn + up * h, a + nn, c + nn, c + nn + up * h, a + nn + up * h]; s.b.add(V, [(3, 2, 1, 0), (4, 5, 6, 7), (7, 6, 2, 3)], mm)
                if style == 'glass' and L == 0: s.b.tube([a + up * h, c + up * h], .025, ALU, 5)
                continue
            if L == 1: 
                for q in (h, h * .5): s.b.add([a + up * (q - .03), c + up * (q - .03), c + up * q, a + up * q], [(0, 1, 2, 3), (3, 2, 1, 0)], m)
                for i in range(int(ln / .55) + 1): q = a + t * min(ln - .02, i * .55); s.b.add([q, q + t * .02, q + t * .02 + up * h, q + up * h], [(0, 1, 2, 3), (3, 2, 1, 0)], m)
                continue
            for q in (.06, h): s.b.tube([a + up * q, c + up * q], .020 if q == h else .013, m, 4, caps=False)
            n = max(2, int(ln / step))
            for i in range(n + 1):
                q = a + t * ln * i / n
                if style == 'ornate' and i % 3 == 1: s.b.tube([q + up * .06, q + up * .3 + t * .05, q + up * .5 - t * .05, q + up * .7 + t * .05, q + up * h], .008, m, 3, caps=False)
                else: s.b.tube([q + up * .06, q + up * h], .008, m, 3, caps=False)


def faces(b, w, d, x=0., y=0., z=0.):
    """Front, right, back and left faces of a box w x d centred at (x, y)."""
    return (Face(b, (x - w / 2, y - d / 2, z), (1, 0, 0), w), Face(b, (x + w / 2, y - d / 2, z), (0, 1, 0), d), Face(b, (x + w / 2, y + d / 2, z), (-1, 0, 0), w), Face(b, (x - w / 2, y + d / 2, z), (0, -1, 0), d))


def flat_roof(b, w, d, h, rg, L=0, x=0., y=0., par=.9, pm=None, clutter=1, rm=ROOF, t=.18):
    """Parapet roof with machinery."""
    pm = pm or WALL; hw, hd = w / 2, d / 2
    b.add([(x - hw + t, y - hd + t, h), (x + hw - t, y - hd + t, h), (x + hw - t, y + hd - t, h), (x - hw + t, y + hd - t, h)], [(0, 1, 2, 3)], rm)
    for F in faces(b, w, d, x, y, h): F.rect(0, 0, F.L, par, pm)
    o = [(x - hw, y - hd), (x + hw, y - hd), (x + hw, y + hd), (x - hw, y + hd)]; i_ = [(x - hw + t, y - hd + t), (x + hw - t, y - hd + t), (x + hw - t, y + hd - t), (x - hw + t, y + hd - t)]
    for k in range(4):
        n = (k + 1) % 4; b.add([(*o[k], h + par), (*o[n], h + par), (*i_[n], h + par), (*i_[k], h + par)], [(0, 1, 2, 3)], pm if L else CONC)
        b.add([(*i_[n], h), (*i_[k], h), (*i_[k], h + par), (*i_[n], h + par)], [(0, 1, 2, 3)], pm)
    if clutter and L < 2 and min(w, d) > 5:
        sx, sy = x + rg.uniform(-.15, .15) * w, y + .18 * d; b.box((sx, sy, h + 1.35), (min(4, w * .4), min(3.4, d * .3), 2.7), pm); b.box((sx, sy, h + 2.78), (min(4, w * .4) + .3, min(3.4, d * .3) + .3, .16), CONC)
        if L == 0:
            for k in range(int(2 + w * d / 90)):
                ax, ay = x + rg.uniform(-.36, .36) * w, y - rg.uniform(.02, .36) * d; b.box((ax, ay, h + .45), (1.1, .8, .8), ALU, .05, 1); b.revolve([(0, .42), (.3, .42), (.3, .40)], DARK, 10, 'z', (ax, ay, h + .45))
            wt(b, (sx, sy, h + 2.86), min(1.0, d * .12))


def wt(b, p, r=.8, m=TANK):
    """Blue plastic water tank."""
    b.revolve([(r * .82, 0), (r * .94, r * .5), (r, r * 1.05), (r * 1.03, r * 1.08), (r * 1.03, r * 1.16), (r * .9, r * 1.28), (r * .35, r * 1.42), (r * .33, r * 1.5), (0, r * 1.52)], m, 14, 'z', p)


def ac(F, x, z, rg=None):
    F.box(x, z, x + .82, z + .55, .02, .34, OFFW); c = F.p(x + .30, z + .28, .345); 
    n = 10; F.b.add([c] + [c + .2 * (math.cos(k * 2 * math.pi / n) * F.u + math.sin(k * 2 * math.pi / n) * np.array([0, 0, 1.])) for k in range(n)], [(0, k + 1, (k + 1) % n + 1) for k in range(n)], DARK)


def pipes(F, H, L, rg, meter=True, x=.22):
    """Rain pipe with clamps, meter box and its conduit on a blank wall."""
    if L: return
    b = F.b; m = Mat('8f9290', .6); p = [F.p(x, H - .1, .02), F.p(x, H - .25, .10), F.p(x, H - .5, .10), F.p(x, .45, .10), F.p(x, .22, .13), F.p(x, .10, .24)]; b.tube(catmull(p, 3), .045, m, 8); [F.box(x - .075, z, x + .075, z + .05, 0, .13, m) for z in np.arange(1.2, H - .6, 1.9)]
    if meter: a = x + .5 + rg.uniform(0, .8); F.box(a, 1.15, a + .42, 1.75, 0, .16, Mat('b9bdb8', .55)); F.box(a + .05, 1.40, a + .37, 1.70, .16, .175, Mat('26302f', .12)); F.box(a + .33, 1.22, a + .36, 1.31, .16, .18, IRON); b.tube([F.p(a + .21, 1.75, .06), F.p(a + .21, min(H - .3, 3.4), .06)], .018, m, 6)


def awning(F, x0, x1, z, d, drop, m1, m2=None, L=0):
    """Striped cloth awning."""
    n = max(2, int((x1 - x0) / .45)) if L == 0 else 1; m2 = m2 or m1
    for i in range(n):
        a, c = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; m = m1 if i % 2 == 0 else m2
        F.b.add([F.p(a, z, .02), F.p(c, z, .02), F.p(c, z - drop, d), F.p(a, z - drop, d), F.p(a, z - drop - .22, d), F.p((a + c) / 2, z - drop - .28, d), F.p(c, z - drop - .22, d)], [(3, 2, 1, 0), (0, 1, 2, 3), (4, 5, 6, 2, 3), (3, 2, 6, 5, 4)], m)
    if L == 0:
        for x in (x0, x1): F.b.tube([F.p(x, z - drop, .02), F.p(x, z - drop, d)], .015, IRON, 4)


def hip_roof(b, w, d, h, rise, m=TILE, x=0., y=0., over=.5, L=0, gable=False, soffit=WOODD, ridge_x=None):
    """Hip or gable roof. The ridge runs along the longer side."""
    W, D = w / 2 + over, d / 2 + over; lx = W >= D; z0 = h - rise * over / (min(w, d) / 2)
    if lx: r = W if gable else W - D; A, B_ = (x - r, y, h + rise), (x + r, y, h + rise)
    else: r = D if gable else D - W; A, B_ = (x, y - r, h + rise), (x, y + r, h + rise)
    c = [(x - W, y - D, z0), (x + W, y - D, z0), (x + W, y + D, z0), (x - W, y + D, z0)]
    if lx: fs = [([c[0], c[1], B_, A], m), ([c[2], c[3], A, B_], m), ([c[1], c[2], B_], WALL if gable else m), ([c[3], c[0], A], WALL if gable else m)]
    else: fs = [([c[1], c[2], B_, A], m), ([c[3], c[0], A, B_], m), ([c[0], c[1], A], WALL if gable else m), ([c[2], c[3], B_], WALL if gable else m)]
    for f, mm in fs: b.add(f, [tuple(range(len(f)))], mm)
    if L < 2: b.add([(*q[:2], q[2] - .02) for q in c], [(3, 2, 1, 0)], soffit)
    if L == 0:
        b.tube([A, B_], .11, m, 6)
        if not gable:
            for q, e in ((c[0], A), (c[3], A if lx else B_), (c[1], B_ if lx else A), (c[2], B_)): b.tube([q, e], .09, m, 5)
        for k in range(4): b.tube([np.array(c[k]) + (0, 0, .02), np.array(c[(k + 1) % 4]) + (0, 0, .02)], .06, ZINC, 5)


def stairs(b, p0, p1, w, m=CONC, n=None, solid=True):
    """Straight flight from p0 up to p1 (centre line)."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float); n = n or max(2, int(round((p1[2] - p0[2]) / .18))); t = p1 - p0; t[2] = 0; ln = np.linalg.norm(t); t /= ln; s = np.cross([0, 0, 1.], t) * w / 2
    for i in range(n):
        a = p0 + t * ln * i / n; z = p0[2] + (p1[2] - p0[2]) * (i + 1) / n; zb = p0[2] if solid else z - .24; c = p0 + t * ln * (1 if solid else (i + 1) / n)
        q = [a - s, a + s]; e = [a + t * ln / n - s, a + t * ln / n + s]
        b.add([(*q[1][:2], zb), (*q[0][:2], zb), (*q[0][:2], z), (*q[1][:2], z), (*e[1][:2], z), (*e[0][:2], z), (*e[1][:2], zb), (*e[0][:2], zb)], [(0, 1, 2, 3), (3, 2, 5, 4), (1, 7, 5, 2), (6, 0, 3, 4)] + ([(7, 6, 4, 5)] if i == n - 1 or not solid else []), m)


class Prefab:
    """A building in the making: builder plus gameplay metadata."""
    def __init__(s, w, d, h, **k): s.b = Builder(); s.w, s.d, s.h = w, d, h; s.col = []; s.hul = []; s.olhos = []; s.signs = []; s.lights = []; s.x = k; s.rg = R(k.get('seed', 1))
    def solid(s, x, y, z, sx, sy, sz, rz=0.): s.col.append([round(q, 3) for q in (x, z + sz / 2, -y, sx / 2, sz / 2, sy / 2, rz)])       # game axes centre + half extents + yaw
    def casco(s, pts): s.hul.append([round(float(v), 3) for p in pts for v in _g(p)])       # solid with sloping or round sides: the convex body through these points
    def pilar(s, x, y, z, sx, sy, sz): s.casco([(x + i * sx / 2, y + j * sy / 2, z + k * sz) for i in (-1, 1) for j in (-1, 1) for k in (0, 1)])       # a box that stays when the game gives a building one can enter its own boxes: posts of a canopy
    def olho(s, *p): s.olhos += p       # places inside where somebody may stand: the walls round them have an inner side
    def sign(s, F, x0, z0, x1, z1, d=.03, kind='shop'): s.signs.append(dict(p=[round(float(q), 3) for q in _g(F.p((x0 + x1) / 2, (z0 + z1) / 2, d))], n=[round(float(q), 3) for q in _g(F.n)], w=round(x1 - x0, 3), h=round(z1 - z0, 3), k=kind))
    def light(s, p, c='ffe2b0', r=8.): s.lights.append([*[round(float(q), 3) for q in _g(p)], c, r])


def _g(p): return (p[0], p[2], -p[1])


SUNK = ('pal_a', 'pal_b', 'pal_c', 'mor_a')


def bake_prefab(REG, nm, L, rays=20):
    ROUND['tol'] = 0.; q = REG[nm](L); big = q.h > 30; small = q.h < 6 and max(q.w, q.d) < 8
    if L == 0: ROUND['tol'] = q.x.get('tol') or (.0011 if max(q.w, q.d, q.h) < 3.2 else .0024 if small or max(q.w, q.d) < 8 else .007); P = REG[nm](L); ROUND['tol'] = 0.
    else: P = q
    if P.b.F:
        ob = P.b.to_obj(f'{nm}{L}', orient=True, olhos=[*P.olhos, *(P.olho if isinstance(P.olho, (list, tuple)) else ())])       # given with P.olho(…) or as a list, P.olho = […]
        if L == 0: soften(ob, **(dict(wmax=.014) if small else dict(ratio=.1, wmin=.004, wmax=.035, small=.35, most=220, keep=lambda lo, hi: lo[2] < 11 and hi[2] - lo[2] < 26)))
        b = bake(ob, angle=52, rays=rays if L < 2 else 10, dist=P.x.get('sombra') or (4.5 if big else .9 if small else 3.2), ground=0. if nm not in SUNK and not P.x.get('air') else None, fan=True)
    else: b = None
    if b is not None: b.col[np.round(b.pbr[:, 2] * 255) == KIND['sign'], 3] = 1. # thin plates one on top of the other would shade each other's corners
    c = getattr(P, 'cards', None)
    if c is not None and len(c.pos): b = c if b is None else joinb([b, c])
    return P, b


def joinb(bs):
    n = 0; I = []
    for b in bs: I.append(b.idx + n); n += len(b.pos)
    return Baked(*[np.concatenate([getattr(b, k) for b in bs]) for k in ('pos', 'nrm', 'col', 'pbr')], np.concatenate(I).astype(np.uint32))


LEAF_KINDS = (KIND['leaf'], KIND['grimpa'], KIND['leaf2'], KIND['leaf3'], KIND['leaf4'])


def reparte(b):
    """The leaves of a house and the rest: walls are not cut out by a picture and leaves are, so the game draws them with different materials."""
    k = np.round(b.pbr[:, 2] * 255).astype(int); t = b.idx.reshape(-1, 3); f = np.isin(k[t[:, 0]], LEAF_KINDS); o = []
    for m in (~f, f):
        q = t[m]
        if not len(q): o.append(None); continue
        u, inv = np.unique(q.ravel(), return_inverse=True); o.append(Baked(b.pos[u], b.nrm[u], b.col[u], b.pbr[u], inv.astype(np.uint32)))
    return o


def run(REG, folhas=()):
    """CLI: names --preview | names --out group. `folhas`: models whose leaves go into a second one, called like the first with _f."""
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    names = list(REG) if argv[0] == 'all' else argv[0].split(','); t = time.time()
    if '--list' in argv: print(' '.join(names)); return
    if '--preview' in argv:
        reset(); bk = []; x = 0
        for nm in names:
            for l in map(int, os.environ.get('LODS', '0').split(',')): P, b = bake_prefab(REG, nm, l, 10); bk.append((b, x + P.w / 2, P)); x += P.w + float(os.environ.get('GAP', 2.5)); print(nm, l, 'tris', b.tris, '%.1fs' % (time.time() - t), flush=True)
        reset(); pal = [((.93, .80, .55), (.96, .94, .90)), ((.55, .72, .74), (.96, .95, .92)), ((.86, .55, .42), (.95, .92, .86)), ((.90, .89, .84), (.80, .55, .35)), ((.72, .80, .62), (.95, .94, .9))]
        for i, (b, px, P) in enumerate(bk): c = pal[i % 5]; ob = show(b, loc=(px - x / 2, 0, 0), slots={21: c[0], 22: c[1]}, paint=c[0], paint2=c[1]); cards_material(ob, b)
        stage(True, .085, (.22, .22, .23)); H = max(P.h for _, _, P in bk); D = max(x * 1.05, H * 1.9); a = float(os.environ.get('ANG', .35)); z = float(os.environ.get('CZ', .28)); f = float(os.environ.get('ZOOM', 1))
        render(os.path.join(os.environ.get('PV', '/tmp'), os.environ.get('OUT', names[0]) + '.png'), (math.sin(a) * D / f, -math.cos(a) * D / f, H * z + float(os.environ.get('UP', 3))), (0, 0, H * float(os.environ.get('TZ', .42))), 36, (1100, 620), int(os.environ.get('SPP', 8))); print('ok %.1fs' % (time.time() - t)); return
    out = argv[argv.index('--out') + 1]; os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); g = Glb()
    for nm in names:
        tr = []
        for L in (0, 1, 2):
            reset(); P, b = bake_prefab(REG, nm, L)
            if b is None: continue
            tr.append(b.tris)
            ex = dict(w=round(P.w, 2), d=round(P.d, 2), h=round(P.h, 2), col=P.col, signs=P.signs, lights=P.lights, **(dict(hul=P.hul) if P.hul else {}), **{k: v for k, v in P.x.items() if k not in ('seed', 'air', 'tol', 'sombra')}) if L == 0 else None
            if nm in folhas:
                b, f = reparte(b)
                if f is not None: g.mesh(f'{nm}_f.{L}', f, extras=dict(w=round(P.w, 2), d=round(P.d, 2), h=round(P.h, 2), col=[], signs=[], lights=[]) if L == 0 else None)
            g.mesh(f'{nm}.{L}', b, extras=ex)
        print(nm, tr, '%.1fs' % (time.time() - t), flush=True)
    g.save(out); print('saved', out, os.path.getsize(out) // 1024, 'KB')


def cards_material(ob, b):
    """Preview only: cut the leaf cards with the atlas."""
    k = np.round(b.pbr[:, 2] * 255).astype(int)
    is_leaf = np.isin(k, LEAF_KINDS)
    if not is_leaf.any(): return
    me = ob.data; uv = me.uv_layers.new(name='uv'); lv = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', lv)
    u, v = b.pbr[:, 0], b.pbr[:, 1]
    ax = np.where(k == KIND['leaf2'], .5 + u * .5, np.where(k == KIND['leaf3'], .5 + u * .5, u * .5))
    ay = np.where(k == KIND['leaf4'], .5 + v * .25, np.where(k == KIND['leaf3'], .5 + v * .5, np.where(k == KIND['grimpa'], .75 + v * .25, v * .5)))
    q = np.where(is_leaf[:, None], np.c_[ax, 1 - ay], (.002, .998))[lv]; uv.data.foreach_set('uv', q.astype(np.float32).ravel())
    m = me.materials[0]; nt = m.node_tree; im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets-src', 'leaves.png')); bs = [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]; nt.links.new(im.outputs['Alpha'], bs.inputs['Alpha'])
    for l in list(nt.links):
        if l.to_socket == bs.inputs['Roughness'] or l.to_socket == bs.inputs['Metallic']: nt.links.remove(l)
    bs.inputs['Roughness'].default_value = .7; bs.inputs['Metallic'].default_value = 0
