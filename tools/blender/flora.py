"""Vegetation and rocks. Foliage uses 3D Cycles-rendered botanical tiles from leaves.py (uv travels in _PBR.xy)."""
from arch import *
import sys, os

BARK = Mat('6e5a45', .95, 0, 'trunk'); BARKD = Mat('4a3c30', .95, 0, 'trunk'); BARKL = Mat('8d8272', .95, 0, 'trunk'); COCO = Mat('6b7a32', .55)
BARK_PAL = ('6d5944', '63503d', '77634d', '5b4938')
BARKD_PAL = ('4c3d30', '44362a', '564638', '3e3126')
BARKL_PAL = ('928778', '877d6e', '9d9282', '7e7567')
BARK_MOTTLE = ('b5aa94', '888370', '6f6b59', 'c7beaa', '7a6f5a')  # Pau-ferro / Platano exfoliating camo bark
BARK_COQ = ('7c6c5a', '6e5e4d', '887866', '655646')
BARK_IMPERIAL = ('9e9a92', '949088', 'a8a49c', '8a867e')

# tile_name -> (kind_name, u0, v0, uw, vh) inside its kind's atlas region
TILES = dict(
    broad=('leaf', 0., 0., .5, .5), frond=('leaf', .5, 0., .5, .5),
    bloom=('leaf', 0., .5, .5, .5), grass=('leaf', .5, .5, .5, .5),
    bipinnate=('leaf2', 0., 0., .5, .5), palmate=('leaf2', .5, 0., .5, .5),
    banana=('leaf2', 0., .5, .5, .5), fanpalm=('leaf2', .5, .5, .5, .5),
    lanceolate=('leaf3', 0., 0., .5, .5), maple=('leaf3', .5, 0., .5, .5),
    cypress=('leaf3', 0., .5, .5, .5), droopfrond=('leaf3', .5, .5, .5, .5),
    trumpet=('leaf4', 0., 0., .5, 1.), obovate=('leaf4', .5, 0., .5, 1.),
)


def _rgb(c):
    return np.asarray(c.color if isinstance(c, Mat) else hexc(c) if isinstance(c, str) else c, float)


class Cards:
    def __init__(s, seed=1):
        s.P, s.N, s.C, s.Q, s.I = [], [], [], [], []
        s.n = 0
        s.rg = R(seed)

    def strip(s, L, Rr, NL, NR, tile, col, ao, sway, u=(0, 1)):
        """A ribbon of quads: rows of left/right points running from base (v=1) to tip (v=0)."""
        k = len(L)
        kname, tx, ty, tw, th = TILES[tile]
        v = np.linspace(1., 0., k)
        ex, ey = .008 * tw * 2, .008 * th * 2
        P = np.empty((k * 2, 3)); N = np.empty((k * 2, 3))
        P[::2] = L; P[1::2] = Rr; N[::2] = NL; N[1::2] = NR
        uv = np.empty((k * 2, 2))
        uv[::2, 0] = tx + ex + u[0] * (tw - 2 * ex)
        uv[1::2, 0] = tx + ex + u[1] * (tw - 2 * ex)
        uv[::2, 1] = uv[1::2, 1] = ty + ey + v * (th - 2 * ey)
        C = np.empty((k * 2, 4)); C[:, :3] = col; C[:, 3] = np.repeat(np.broadcast_to(ao, (k,)), 2)
        Q = np.empty((k * 2, 4)); Q[:, :2] = uv; Q[:, 2] = KIND[kname] / 255.; Q[:, 3] = np.repeat(np.broadcast_to(sway, (k,)), 2)
        for i in range(k - 1):
            o = s.n + i * 2
            s.I += [o, o + 1, o + 3, o, o + 3, o + 2]
        s.P.append(P); s.N.append(N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9)); s.C.append(C); s.Q.append(Q); s.n += k * 2

    def card(s, c, x, y, n, tile, col, ao, sway, bend=0.):
        """A flat (bend=0) or 3D V-folded (bend>0) leaf-cluster card so silhouettes keep true volume from every angle."""
        c, x, y, n = [np.asarray(a, float) for a in (c, x, y, n)]
        lx = np.linalg.norm(x) + 1e-9
        nn = n / (np.linalg.norm(n) + 1e-9)
        if bend <= 0.:
            s.strip([c - x - y, c - x + y], [c + x - y, c + x + y],
                    [nn - x * .35 / lx] * 2, [nn + x * .35 / lx] * 2, tile, col, ao, sway)
            return
        # 3D V-bent double-wing card (6 verts, 4 tris): center spine pushed forward along normal, wings bent back
        kname, tx, ty, tw, th = TILES[tile]
        ex, ey = .008 * tw * 2, .008 * th * 2
        u0, um, u1 = tx + ex, tx + tw * .5, tx + tw - ex
        v1, v0 = ty + th - ey, ty + ey
        b = nn * (lx * bend)
        # Rows: bottom (v=1), top (v=0); Cols: left, mid, right
        P = np.array([
            c - x - y - b * .45, c - y + b * .55, c + x - y - b * .45,
            c - x + y - b * .45, c + y + b * .55, c + x + y - b * .45,
        ])
        nl = nn - x * (.48 / lx); nm = nn + y * (.14 / (np.linalg.norm(y) + 1e-9)); nr = nn + x * (.48 / lx)
        N = np.array([nl, nm, nr, nl, nm, nr])
        N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
        uv = np.array([(u0, v1), (um, v1), (u1, v1), (u0, v0), (um, v0), (u1, v0)])
        a_arr = np.broadcast_to(ao, (2,))
        a0, a1 = float(a_arr[0]), float(a_arr[1])
        C = np.array([(*col, a0 * .94), (*col, a0), (*col, a0 * .94),
                      (*col, a1 * .96), (*col, min(1., a1 * 1.04)), (*col, a1 * .96)])
        sw_arr = np.broadcast_to(sway, (2,))
        sw0, sw1 = float(sw_arr[0]), float(sw_arr[1])
        kd = KIND[kname] / 255.
        Q = np.array([(u0, v1, kd, sw0), (um, v1, kd, sw0 * .85), (u1, v1, kd, sw0),
                      (u0, v0, kd, sw1), (um, v0, kd, sw1 * .95), (u1, v0, kd, sw1)])
        o = s.n
        s.I += [o, o + 1, o + 4, o, o + 4, o + 3,
                o + 1, o + 2, o + 5, o + 1, o + 5, o + 4]
        s.P.append(P); s.N.append(N); s.C.append(C); s.Q.append(Q); s.n += 6

    def fan(s, center, fwd, side, up, radius, tile, col, ao, sway, cup=.22, L=0):
        """A 3D cupped circular costapalmate/palmate fan leaf mapped 1:1 onto the circular fanpalm tile."""
        c = np.asarray(center, float)
        f, sd, u = _norm_v(fwd), _norm_v(side), _norm_v(up)
        kname, tx, ty, tw, th = TILES[tile]
        ex, ey = .008 * tw * 2, .008 * th * 2
        g = 3 if L == 0 else 2  # 3x3 (18 tris) at LOD 0, 2x2 (8 tris) at LOD 1/2
        P, N, C, Q = [], [], [], []
        kd = KIND[kname] / 255.
        for j in range(g + 1):
            vf = j / g  # 0 = top (far edge), 1 = bottom (petiole base)
            yf = (1. - 2. * vf)  # +1 far, -1 near
            for i in range(g + 1):
                uf = i / g
                xf = (2. * uf - 1.)
                r2 = min(1.3, xf * xf + yf * yf)
                # Natural bowl/cupped arch + gentle drooping outer perimeter!
                dz = radius * (cup * (.42 - .62 * r2) - .10 * max(0., yf))
                pos = c + sd * (xf * radius) + f * (yf * radius) + u * dz
                nrm = _norm_v(u + sd * (xf * .45) + f * (yf * .45) + np.array((0., 0., .30)))
                a_v = float(np.clip(ao * (.82 + .24 * min(1., r2)), .25, 1.))
                sw_v = float(sway * (.28 + .72 * min(1., math.sqrt(r2))))
                P.append(pos); N.append(nrm); C.append((*col, a_v))
                Q.append((tx + ex + uf * (tw - 2 * ex), ty + ey + vf * (th - 2 * ey), kd, sw_v))
        o = s.n
        w_n = g + 1
        for j in range(g):
            for i in range(g):
                a = o + j * w_n + i
                s.I += [a, a + 1, a + w_n + 1, a, a + w_n + 1, a + w_n]
        s.P.append(np.array(P)); s.N.append(np.array(N)); s.C.append(np.array(C)); s.Q.append(np.array(Q)); s.n += len(P)

    def wood(s, pts, rad, cols, sides=9, ao=(.65, .95), rel=None, sway=0., rg=None, kind='trunk', rough=.92):
        """Smooth-normal sculpted organic trunk, root, branch, or rachis tube with zero sharp polygon creases."""
        P = np.asarray(pts, float)
        m = len(P)
        r = np.broadcast_to(np.asarray(rad, float), (m,))
        T = np.gradient(P, axis=0)
        T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12
        x = np.cross(T[0], (1., 0., 0.) if abs(T[0][2]) > .92 else (0., 0., 1.))
        x /= np.linalg.norm(x) + 1e-12
        a = np.arange(sides) * 2 * math.pi / sides
        ab = np.gradient(r) / (np.linalg.norm(np.gradient(P, axis=0), axis=1) + 1e-9)
        base = np.array([_rgb(c) for c in (cols if isinstance(cols, (list, tuple)) else [cols])])
        ao_arr = np.linspace(ao[0], ao[1], m) if isinstance(ao, tuple) and len(ao) == 2 else np.broadcast_to(np.asarray(ao, float), (m,))
        sw_arr = np.linspace(sway[0], sway[1], m) if isinstance(sway, tuple) and len(sway) == 2 else np.broadcast_to(np.asarray(sway, float), (m,))
        V, N, C, Q = [], [], [], []
        kd = KIND[kind] / 255.
        for i in range(m):
            x = x - T[i] * (x @ T[i]); x /= np.linalg.norm(x) + 1e-12
            y = np.cross(T[i], x)
            d = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y
            k = np.ones(sides) if rel is None else rel[i]
            V.append(P[i] + d * (r[i] * k)[:, None])
            g = d - T[i] * ab[i]
            if rel is not None:
                g = g - (np.roll(k, -1) - np.roll(k, 1))[:, None] * np.cross(T[i], d) * sides / (4 * math.pi)
            N.append(g / (np.linalg.norm(g, axis=1)[:, None] + 1e-12))
            if rg is None or len(base) == 1:
                q = np.broadcast_to(base[i % len(base)], (sides, 3))
            else:
                q = base[rg.integers(0, len(base), sides)]
            C.append(np.c_[q, np.full(sides, float(ao_arr[i]))])
            Q.append(np.tile((rough, 0., kd, float(sw_arr[i])), (sides, 1)))
        o = s.n
        for i in range(m - 1):
            for j in range(sides):
                j2 = (j + 1) % sides
                a0, a1 = o + i * sides + j, o + i * sides + j2
                b0, b1 = o + (i + 1) * sides + j, o + (i + 1) * sides + j2
                s.I += [a0, a1, b1, a0, b1, b0]
        s.P.append(np.concatenate(V)); s.N.append(np.concatenate(N)); s.C.append(np.concatenate(C)); s.Q.append(np.concatenate(Q)); s.n += m * sides

    def blob(s, c, r, n, size, col, centre, Rmax, tile='broad', var=.10, sway=.5, col2=None, p2=0.,
             tile2='bloom', bend=.24, crown_bloom=False):
        """Leaf clump: 3D bent botanical spray cards on an ellipsoid shell with radial dome normals."""
        c, r = np.asarray(c, float), np.broadcast_to(np.asarray(r, float), (3,))
        g = math.pi * (3 - math.sqrt(5))
        col = np.array(col, float)
        o = s.rg.random() * 6.283
        for i in range(n):
            z = 1. - 2. * (i + .5) / max(1, n)
            q = math.sqrt(max(0., 1. - z * z))
            d = np.array((math.cos(g * i + o) * q, math.sin(g * i + o) * q, z))
            p = c + d * r * s.rg.uniform(.68, 1.04)
            rel_v = (p - centre) / (Rmax + 1e-6)
            nn = d * .50 + rel_v * .62 + (0., 0., .28)
            f = d + s.rg.normal(0, .42, 3); f /= np.linalg.norm(f) + 1e-9
            x = np.cross(f, s.rg.normal(0, 1, 3)); x /= np.linalg.norm(x) + 1e-9
            y = np.cross(f, x)
            sz = size * s.rg.uniform(.78, 1.18)
            rel = np.linalg.norm(rel_v)
            ao = float(np.clip(.34 + .56 * (rel ** 1.25) + .18 * max(-.4, d[2]), .26, 1.))
            t = tile; cc = col
            if col2 is not None:
                # Option to concentrate blooms on sunlit upper/outer canopy (Flamboyant, Quaresmeira!)
                prob = p2 * (1.35 if (crown_bloom and d[2] > -.05) else .45 if crown_bloom else 1.)
                if s.rg.random() < prob:
                    t = tile2; cc = np.array(col2, float)
            tint = np.clip(cc * s.rg.uniform(1 - var, 1 + var) + s.rg.normal(0, .014, 3), 0., 1.)
            s.card(p, x * sz, y * sz, nn, t, tint, ao, sway, bend=bend)

    def baked(s):
        return Baked(np.concatenate(s.P), np.concatenate(s.N), np.concatenate(s.C), np.concatenate(s.Q), np.array(s.I, np.uint32))


def _norm_v(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) + 1e-12)


def _palm_stem(C, b, rg, L, h, lean, fat, imperial, coco, trilho, a0, col, fl, n, droop, tile=None):
    """Builds one sculpted ringed palm stem + crownshaft/coconuts + 3D arched rachis & V-folded fronds."""
    k = ([22, 9, 4] if trilho is None else [20, 11, 7])[L]
    t = np.linspace(0., 1., k)
    px, py = lean * (t ** 1.65) * math.cos(a0), lean * (t ** 1.65) * math.sin(a0)
    path = np.c_[px, py, -.45 + (h + .45) * t] if trilho is None else np.array(trilho(k), float)
    if imperial:
        # Roystonea oleracea: graceful pale grey columnar trunk with subtle lower-mid bottle bulge
        rad = fat * (1.28 + .26 * np.sin(np.clip(t * 1.55, 0, 1) * math.pi) - .52 * t + .45 * np.exp(-t * 16))
        bark_pal = BARK_IMPERIAL
    else:
        # Cocos nucifera / Dypsis: flared fibrous root base, tapering ringed curved stipe
        rad = fat * (1.02 - .38 * t + .85 * np.exp(-t * 15))
        bark_pal = BARK_COQ
    sides = [12, 6, 4][L]
    a_ring = np.arange(sides) * 2 * math.pi / sides
    rel = None
    if L == 0:
        # Subtle organic annular leaf-scar ridges + slight root base fluting (NOT sharp sawtooth!)
        rel = [1. + .042 * math.sin(i * 3.14159) + max(0., 1. - t[i] * 7.) ** 1.5 * .08 * np.sin(a_ring * 5 + a0)
               for i in range(k)]
    ao_tr = np.interp(t, (0., .12, .78, 1.), (.55, .92, .94, .68))
    C.wood(path, rad, bark_pal, sides, ao_tr, rel, (0., .08), rg if L == 0 else None)
    top = path[-1].copy()

    if imperial:
        # Prominent 1.9m glossy bright green cylindrical crownshaft (bainha foliar of Roystonea oleracea)
        cs_h = 1.95
        cs_pts = [top - (0, 0, .08), top + (0, 0, .25), top + (0, 0, cs_h * .55), top + (0, 0, cs_h * .92), top + (0, 0, cs_h + .15)]
        cs_rad = [fat * .76, fat * .80, fat * .74, fat * .64, .06]
        C.wood(cs_pts, cs_rad, ('5e8834', '6a963c', '567e2f'), [11, 6, 4][L], (.75, .92), None, (.08, .12), None, kind='generic', rough=.42)
        top = top + (0., 0., cs_h * .92)
    else:
        # Fibrous woven leaf-base collar wrapping the crown top
        if L < 2:
            C.wood([top - (0, 0, .38), top - (0, 0, .12), top + (0, 0, .22)],
                   [rad[-1] * 1.15, rad[-1] * 1.38, rad[-1] * .85], ('4d3c2b', '5c4833'), [9, 5][L], (.50, .62), None, .08)

    if coco and L < 2:
        # Realistic hanging coconut cluster (8 nuts in 2 staggered tiers!)
        nco = 8 if L == 0 else 5
        for i in range(nco):
            a = i * 2 * math.pi / nco + .35
            tier = i % 2
            cc_m = COCO if i % 3 else Mat('808a38', .52)
            b.sphere(top + (math.cos(a) * (.25 + .05 * tier), math.sin(a) * (.25 + .05 * tier), -.24 - .13 * tier),
                     (.135, .135, .165), cc_m, 6 if L == 0 else 4, 8 if L == 0 else 5)

    # Fronds: smooth 8-segment arches at LOD 0, real 3D rachis ribs, and dried lower fronds on coconut!
    ftile = tile or ('droopfrond' if imperial else 'frond')
    N = [n + 3, int(n * .78), 9][L]
    m = [8, 5, 3][L]
    c1, c2 = _rgb(col[0]), _rgb(col[1])
    for i in range(N):
        u = ((i * .7549) % 1)
        if imperial:
            # Roystonea oleracea: stately orderly crown, lower fronds held horizontal/slightly arched
            el = 1.28 - 1.26 * (u ** 1.05)
        else:
            el = 1.24 - 1.52 * (u ** 1.04)
        az = i * 2.39996 + rg.uniform(-.14, .14)
        dry = (coco and el < -.18)
        l = fl * rg.uniform(.88, 1.08) * (.86 if dry else 1.)
        s = np.linspace(0., 1., m)
        dirh = np.array((math.cos(az), math.sin(az), 0.))
        side = np.array((-math.sin(az), math.cos(az), 0.))
        pts = [top + dirh * (fat * .35) + np.array((0., 0., -.06 if dry else .04))]
        for j in range(1, m):
            curve = (1.10 if imperial else 1.38) * droop * (1.25 if dry else 1.)
            e = el - curve * (s[j] ** 1.22)
            pts.append(pts[-1] + (dirh * math.cos(e) + np.array((0., 0., math.sin(e)))) * l / (m - 1))
        pts = np.array(pts)
        # Sculpted 3D woody rachis stem along the inner 70% of each frond at LOD 0!
        if L == 0 and not dry:
            rk = 5
            C.wood(pts[:rk], np.linspace(.036 if imperial else .032, .009, rk),
                   ('6f7f3c', '7e8c44'), 4, (.55, .88), None, (.10, .42), None, kind='generic', rough=.55)
        w = fl * (.23 if imperial else .225) * [1.0, 1.08, 1.38][L]
        T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12
        up = -np.cross(np.broadcast_to(side, T.shape), T)
        up = np.where(up[:, 2:3] < -.98, -up, up)
        # Reduplicate inverted-V fold (wings angle downward from central rachis ridge!)
        fold = [.46 if not imperial else .36, .30, .0][L]
        if dry:
            cc = _rgb('9e864c') * rg.uniform(.86, 1.10)
        else:
            cc = c1 + (c2 - c1) * rg.random() * (1. if el > 0 else .55) + rg.normal(0, .014, 3)
            cc = np.clip(cc * (1.06 if el > .25 else .88), 0., 1.)
        ao = np.clip(.42 + .62 * (s ** .85), 0., 1.) * (1. if el > .05 else .82)
        sw = .12 + .88 * (s ** 1.45)
        g = np.array((0., 0., .32))
        if L < 1:
            # 2-wing V-folded frond: left wing + right wing meeting cleanly along the 3D arched rachis!
            C.strip(pts - side * w - up * (w * fold), pts, up - side * .38 + g, up + g, ftile, cc, ao, sw, (0., .5))
            C.strip(pts, pts + side * w - up * (w * fold), up + g, up + side * .38 + g, ftile, cc, ao, sw, (.5, 1.))
        else:
            C.strip(pts - side * (w * .96), pts + side * (w * .96), up - side * .32 + g, up + side * .32 + g, ftile, cc, ao, sw)
    return path


def palm(L, h=8.5, lean=1.6, seed=1, n=21, fl=4.1, fat=.17, col=('5f8a3a', '86a048'),
         imperial=False, coco=True, droop=1., trilho=None, tile=None, clump=1):
    P = Prefab(2 * fl, 2 * fl, h + 1.8, seed=seed)
    b, rg = P.b, P.rg
    C = Cards(seed)
    a0 = rg.random() * 6.283
    path0 = _palm_stem(C, b, rg, L, h, lean, fat, imperial, coco, trilho, a0, col, fl, n, droop, tile)
    if clump > 1 and L < 2:
        # Multi-stemmed Dypsis lutescens (Areca-bambu) ornamental palm clump!
        for q in range(1, clump if L == 0 else 2):
            ang = a0 + q * 2.15 + .4
            scale_h = [.76, .58][min(1, q - 1)]
            _palm_stem(C, b, rg, L, h * scale_h, lean + .55 + .25 * q, fat * .82, False, False, None,
                       ang, col, fl * (.86 if q == 1 else .72), max(10, int(n * .68)), droop * 1.05, tile)
    P.cards = C.baked()
    P.solid(path0[len(path0) // 3][0], path0[len(path0) // 3][1], 0, fat * 2.1, fat * 2.1, h * .8)
    return P


def banana(L, seed=1):
    """Musa x paradisiaca (Bananeira): layered green pseudostem, broad wind-torn parallel-veined paddle leaves,
    central furled cigar leaf, basal sucker shoot, and hanging green banana hands with purple heart."""
    P = Prefab(4.6, 4.6, 3.8, seed=seed)
    b, rg = P.b, P.rg
    C = Cards(seed + 7)

    def _stem(base_xy, h, fat, n_leaves, fl, has_bunch):
        k = [10, 6, 3][L]
        t = np.linspace(0., 1., k)
        ox, oy = base_xy
        lean = rg.uniform(.08, .22)
        a0 = rg.random() * 6.283
        path = np.c_[ox + lean * (t ** 1.6) * math.cos(a0), oy + lean * (t ** 1.6) * math.sin(a0), -.25 + (h + .25) * t]
        rad = fat * (1.28 - .36 * t + .35 * np.exp(-t * 10))
        # Overlapping leaf-sheath pseudostem (green-olive with dried brownish lower sheaths)
        cols = ['6c5d42', '5d6c38', '658536', '72963e', '7da044']
        C.wood(path, rad, [cols[min(4, int(q * 4.5))] for q in t], [10, 6, 4][L],
               (.55, .90), None, (0., .06), None, kind='generic', rough=.55)
        top = path[-1]
        # Central tightly furled vertical cigar leaf emerging from crown heart!
        if L < 2:
            C.wood([top - (0, 0, .05), top + (0, 0, fl * .32), top + (0, 0, fl * .58)],
                   [.042, .030, .006], ('8eb246', '9ec052'), [6, 4][L], (.75, 1.), None, (.06, .35), None, kind='generic', rough=.35)
        # Hanging purple banana heart (coracao) + green banana hand (cacho) on main stem at LOD 0!
        if has_bunch and L == 0:
            ba = a0 + 1.1
            bd = np.array((math.cos(ba), math.sin(ba), 0.))
            st_pts = [top - (0, 0, .15), top + bd * .32 + (0, 0, .02), top + bd * .52 + (0, 0, -.32), top + bd * .54 + (0, 0, -.95)]
            C.wood(st_pts, [.026, .024, .020, .014], ('5f7832', '546b2c'), 5, (.6, .75), None, .08, None, kind='generic', rough=.55)
            # 3 tiers of banana fingers
            bm = Mat('78a238', .42)
            for tier in range(3):
                zc = top[2] - .40 - tier * .13
                for q in range(7):
                    fa = ba + (q - 3) * .42
                    fp = top + bd * .52 + (math.cos(fa) * .12, math.sin(fa) * .12, zc - top[2])
                    b.sphere(fp, (.032, .032, .072), bm, 4, 5)
            # Maroon-purple teardrop banana heart at tip of stalk
            b.sphere(st_pts[-1] - (0, 0, .12), (.078, .078, .145), Mat('6e2238', .38), 6, 8)

        # Broad arching wind-torn Musa paddle leaves!
        N = [n_leaves, max(6, int(n_leaves * .68)), 5][L]
        m = [7, 5, 3][L]
        c1, c2 = _rgb('588b32'), _rgb('82ad44')
        for i in range(N):
            u = (i + .4) / N
            el = 1.18 - 1.32 * (u ** 1.05)
            az = i * 2.39996 + rg.uniform(-.15, .15)
            l = fl * rg.uniform(.86, 1.10) * (.82 if u > .85 else 1.)
            s = np.linspace(0., 1., m)
            dirh = np.array((math.cos(az), math.sin(az), 0.))
            side = np.array((-math.sin(az), math.cos(az), 0.))
            # Petiole emerging cleanly from pseudostem top
            pet = top + dirh * .26 + np.array((0., 0., .12 * math.sin(max(0., el))))
            if L == 0:
                C.wood([top - (0, 0, .06), pet], [.032, .022], ('6d8f3a', '7ea044'), 4, (.55, .80), None, (.06, .14), None, kind='generic', rough=.42)
            pts = [pet]
            for j in range(1, m):
                e = el - (1.28 if u < .85 else 1.55) * (s[j] ** 1.18)
                pts.append(pts[-1] + (dirh * math.cos(e) + np.array((0., 0., math.sin(e)))) * l / (m - 1))
            pts = np.array(pts)
            w = fl * .27 * [1.0, 1.06, 1.25][L]
            T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12
            up = -np.cross(np.broadcast_to(side, T.shape), T)
            up = np.where(up[:, 2:3] < -.98, -up, up)
            # Authentic banana upward-V trough near base flattening out toward arched tip!
            trough = .22 * (1. - .6 * s)[:, None]
            cc = _rgb('9a8842') if u > .88 else np.clip(c1 + (c2 - c1) * rg.random() + rg.normal(0, .015, 3), 0., 1.)
            ao = np.clip(.48 + .55 * s, 0., 1.) * (1. if u < .85 else .80)
            sw = .10 + .90 * (s ** 1.4)
            g = np.array((0., 0., .30))
            if L < 1:
                C.strip(pts - side * w + up * (w * trough), pts, up - side * .35 + g, up + g, 'banana', cc, ao, sw, (0., .5))
                C.strip(pts, pts + side * w + up * (w * trough), up + g, up + side * .35 + g, 'banana', cc, ao, sw, (.5, 1.))
            else:
                C.strip(pts - side * w, pts + side * w, up - side * .3 + g, up + side * .3 + g, 'banana', cc, ao, sw)

    _stem((0., 0.), 2.05, .135, 13, 2.25, True)
    # Young basal sucker shoot (filhote) at LOD 0 for authentic natural banana grove cluster!
    if L == 0:
        _stem((.38, -.28), 1.15, .085, 7, 1.35, False)
    P.cards = C.baked()
    P.solid(0, 0, 0, .32, .32, 1.85)
    return P


def _wood_branch(C, p, d, l, r, depth, rg, L, tips, bark_cols, spread=.75, up=.25, ao_base=.68, sway=.04):
    """Smooth-normal 3-level organic branching hierarchy with fine terminal twigs inside the canopy."""
    p, d = np.asarray(p, float), _norm_v(d)
    k = [6, 4, 2][L]
    pts = [p]
    q = d.copy()
    for i in range(k - 1):
        q = q + rg.normal(0, .11, 3) + (0., 0., up * .11)
        q /= np.linalg.norm(q) + 1e-12
        pts.append(pts[-1] + q * l / (k - 1))
    sides = [8, 5, 4][L] if depth > 1 else [6, 4, 3][L] if depth == 1 else [4, 3, 3][L]
    ao_end = min(.95, ao_base + .12)
    C.wood(pts, np.linspace(r, r * .60, k), bark_cols, sides, (ao_base, ao_end), None, (sway, sway + .05), rg if L == 0 else None)
    if depth == 0:
        tips.append(pts[-1])
        # Fine dark tertiary twigs radiating inside each cluster at LOD 0!
        if L == 0:
            for tw in range(2):
                a = rg.random() * 6.283
                td = _norm_v(q + np.array((math.cos(a) * .75, math.sin(a) * .75, rg.uniform(.05, .55))))
                tl = l * rg.uniform(.42, .62)
                tpts = [pts[-1], pts[-1] + td * tl * .55 + (0, 0, .06), pts[-1] + td * tl]
                C.wood(tpts, [r * .52, r * .30, max(.012, r * .14)], bark_cols, 4, (ao_end * .9, .92), None, (sway + .05, sway + .12))
                if tw == 0:
                    tips.append(tpts[-1])
        return
    m = 3 if depth > 1 else 2
    o = rg.random() * 6.283
    for i in range(m):
        a = o + i * 2 * math.pi / m + rg.normal(0, .28)
        x = np.cross(q, (0., 0., 1.) if abs(q[2]) < .9 else (1., 0., 0.))
        x /= np.linalg.norm(x) + 1e-12
        y = np.cross(q, x)
        e = q + (x * math.cos(a) + y * math.sin(a)) * spread + (0., 0., up * .38)
        # Stagger branch fork slightly along upper segment for natural silhouette!
        origin = pts[-1] if (i > 0 or k < 4) else pts[-2]
        _wood_branch(C, origin, e, l * rg.uniform(.66, .84), r * .60, depth - 1, rg, L, tips, bark_cols,
                     spread, up, ao_end * .96, sway + .04)


def branch(b, p, d, l, r, depth, rg, L, tips, mat, spread=.75, up=.25):
    """Legacy Builder branch helper kept for external scripts."""
    p, d = np.asarray(p, float), np.asarray(d, float) / np.linalg.norm(d); k = [5, 3, 2][L]; pts = [p]; q = d.copy()
    for i in range(k - 1): q = q + rg.normal(0, .10, 3) + (0, 0, up * .10); q /= np.linalg.norm(q); pts.append(pts[-1] + q * l / (k - 1))
    b.tube(pts, np.linspace(r, r * .62, k), mat, [7, 5, 3][L] if depth > 1 else [5, 3, 3][L], caps=False)
    if depth == 0: tips.append(pts[-1]); return
    m = 3 if depth > 1 else 2; o = rg.random() * 6
    for i in range(m):
        a = o + i * 2 * math.pi / m + rg.normal(0, .3); x = np.cross(q, (0, 0, 1.) if abs(q[2]) < .9 else (1., 0, 0)); x /= np.linalg.norm(x); y = np.cross(q, x); e = q + (x * math.cos(a) + y * math.sin(a)) * spread + (0, 0, up * .4); branch(b, pts[-1], e, l * rg.uniform(.66, .84), r * .60, depth - 1, rg, L, tips, mat, spread, up)


def _bark_palette(mat, bark_cols):
    if bark_cols is not None:
        return bark_cols
    if mat is BARKL:
        return BARKL_PAL
    if mat is BARKD:
        return BARKD_PAL
    if isinstance(mat, Mat):
        c = np.array(mat.color)
        return [tuple(np.clip(c * k, 0, 1)) for k in (1.0, .91, 1.07, .85)]
    return BARK_PAL


def tree(L, h=2.6, r=.24, l=2.0, depth=2, blob=1.6, cards=11, size=.95, col='527a35', col2=None, p2=0.,
         seed=1, spread=.8, up=.25, flat=.75, mat=BARK, big=None, buttress=0,
         tile='broad', tile2='bloom', bark_cols=None, aerial=0, crown_bloom=False):
    P = Prefab(9, 9, 8, seed=seed)
    b, rg = P.b, P.rg
    C = Cards(seed + 5)
    bcols = _bark_palette(mat, bark_cols)
    tips = []

    # Sculpted smooth-normal trunk with organic root-flare fluting and gentle natural S-curve!
    nk = [9, 5, 3][L]
    ts = np.linspace(0., 1., nk)
    f0 = rg.random() * 6.283
    lean_x, lean_y = rg.uniform(-.06, .06) * h, rg.uniform(-.06, .06) * h
    tpts = np.c_[lean_x * np.sin(ts * 2.1 + .3) + .04 * np.sin(ts * 5. + f0),
                 lean_y * np.sin(ts * 1.9) + .04 * np.cos(ts * 4. + f0),
                 -.42 + (h + .42) * ts]
    trad = r * (1.02 - .12 * ts + .88 * np.exp(-ts * 7.5))
    tsides = [12, 6, 4][L]
    a_r = np.arange(tsides) * 2 * math.pi / tsides
    rel = None
    if L == 0:
        n_flutes = 5 if buttress == 0 else buttress
        rel = [1. + max(0., 1. - ts[i] * 2.8) ** 1.4 * .22 * np.sin(a_r * n_flutes + f0) +
               .035 * np.sin(a_r * 3 + ts[i] * 6.) for i in range(nk)]
    C.wood(tpts, trad, bcols, tsides, np.interp(ts, (0., .25, .8, 1.), (.52, .88, .85, .64)),
           rel, (0., .03), rg if L == 0 else None)

    # Sculpted curving buttress roots (sapopemas) for Ficus / Gameleira / Mangueira!
    if buttress and L < 2:
        for i in range(buttress):
            a = i * 6.28318 / buttress + rg.uniform(-.18, .18)
            d = np.array((math.cos(a), math.sin(a), 0.))
            reach = r * rg.uniform(2.9, 3.8)
            bh = min(h * .72, r * rg.uniform(3.4, 4.6))
            bpts = [d * reach + (0, 0, -.25), d * reach * .62 + (0, 0, bh * .22),
                    d * r * 1.25 + (0, 0, bh * .62), d * r * .55 + (0, 0, bh)]
            C.wood(bpts, [r * .28, r * .46, r * .44, r * .24], bcols, 6 if L == 0 else 4, (.48, .72), None, 0., rg if L == 0 else None)

    # Primary -> secondary -> tertiary branching hierarchy
    top = tpts[-1]
    o = rg.random() * 6.283
    n_main = 4 if depth > 1 else 3
    for i in range(n_main):
        a = o + i * 2 * math.pi / n_main + rg.uniform(-.22, .22)
        el = .82 if up < .3 else .92
        _wood_branch(C, top - (0, 0, .06 * (i % 2)), (math.cos(a) * spread, math.sin(a) * spread, el),
                     l * rg.uniform(.90, 1.12), r * .64, depth - 1, rg, L, tips, bcols, spread, up, .64, .03)

    # Hanging slender aerial roots descending from wide limbs (Ficus / Gameleira!)
    if aerial and L == 0:
        for i in range(aerial):
            a = o + i * 2.39996
            ar = l * rg.uniform(.55, 1.05)
            ax, ay = math.cos(a) * ar, math.sin(a) * ar
            zh = h + l * rg.uniform(.35, .65)
            z0 = rg.uniform(-.15, .85) if i % 2 == 0 else -.15
            C.wood([(ax, ay, zh), (ax + rg.uniform(-.08, .08), ay + rg.uniform(-.08, .08), (zh + z0) * .5), (ax, ay, z0)],
                   [.028, .022, .018], bcols, 4, (.55, .72), None, (.06, .01))

    T = np.array(tips)
    cen = T.mean(0) - (0., 0., .38)
    Rm = np.abs(T - cen).max(0) + blob * np.array((1., 1., flat))
    c = _rgb(col)
    c2 = _rgb(col2) if col2 else None

    if L == 2:
        for i in range(big or 11):
            d = rg.normal(0, 1, 3); d[2] = abs(d[2]) * .82 - .15; d /= np.linalg.norm(d) + 1e-9
            C.blob(cen + d * Rm * .54, Rm * .14, 1, float(np.mean(Rm)) * .64, c, cen, Rm,
                   tile=tile, sway=.38, col2=c2, p2=p2, tile2=tile2, bend=0., crown_bloom=crown_bloom)
    else:
        # At LOD 0: denser, slightly finer-scaled 3D V-bent botanical clusters (more natural leaf scale!)
        # Note: tips doubled at LOD 0 because of tertiary twigs -> distribute cards smoothly across ALL tips
        per_tip = max(5, int(cards * .62)) if L == 0 else max(4, int(cards * .45))
        card_sz = size * (.86 if L == 0 else 1.42)
        for ti, t_pt in enumerate(T):
            C.blob(t_pt, blob * np.array((1., 1., flat)) * (.88 if L == 0 else 1.), per_tip, card_sz,
                   c * rg.uniform(.88, 1.12), cen, Rm, tile=tile, sway=.46, col2=c2, p2=p2,
                   tile2=tile2, bend=.26 if L == 0 else .0, crown_bloom=crown_bloom)
        # Inner core depth cards at LOD 0 so looking up through branches never reveals hollow gaps
        if L == 0:
            C.blob(cen + (0, 0, .25), Rm * np.array((.42, .42, .30)), 8, card_sz * 1.05,
                   c * .78, cen, Rm, tile=tile, sway=.26, col2=c2, p2=p2 * .4, tile2=tile2, bend=.22)

    P.cards = C.baked()
    P.w = P.d = float(Rm[0] + Rm[1])
    P.h = float(cen[2] + Rm[2])
    P.solid(0, 0, 0, r * 2.2, r * 2.2, h)
    return P


def araucaria(L, v=0):
    """The pine of the southern highlands, see araucaria.py: grown, old, young."""
    import araucaria as A
    return A.arvore(L, v)


def bush(L, r=(.9, .8, .7), n=22, size=.55, col='4f7a36', col2=None, p2=0., seed=1, tile='broad', tile2='bloom'):
    P = Prefab(2, 2, 1.4, seed=seed)
    C = Cards(seed)
    r = np.array(r, float)
    cen = np.array((0., 0., r[2] * .55))
    C.blob(cen, r, [int(n * 1.1), n // 2, 5][L], size * [.88, 1.32, 1.88][L], hexc(col),
           cen - (0., 0., .2), r * 1.15, tile=tile, sway=.34, col2=hexc(col2) if col2 else None,
           p2=p2, tile2=tile2, bend=.22 if L == 0 else 0., crown_bloom=col2 is not None)
    P.cards = C.baked()
    return P


def tuft(L, h=.75, n=5, col='8a9a4a', seed=1, r=.35):
    P = Prefab(1, 1, h, seed=seed); C = Cards(seed); rg = P.rg
    if L < 2:
        for i in range(n if L == 0 else 2):
            a = i * 2.4 + rg.random(); d = np.array((math.cos(a), math.sin(a), 0.))
            q = np.array((rg.uniform(-r, r), rg.uniform(-r, r), 0.)); w = h * .62; hh = h * rg.uniform(.8, 1.15); up = np.array((0., 0., 1.))
            C.strip([q - d * w - up * .04, q - d * w + up * hh], [q + d * w - up * .04, q + d * w + up * hh],
                    [up] * 2, [up] * 2, 'grass', np.clip(np.array(hexc(col)) * rg.uniform(.85, 1.15), 0, 1), [.55, 1.], [0., 1.])
        P.cards = C.baked()
    return P


def mangue(L, seed=1):
    """Rhizophora mangle (Mangue-vermelho): tangled arching reddish-brown prop roots (raizes-escora),
    glossy coriaceous obovate leaf rosettes with occasional salt-shedding yellow leaves, and hanging propagules."""
    P = tree(L, 1.9, .135, 1.25, 2, 1.02, 11, .60, '3f6830', 'b8a836', .08, seed, .82, .28, .70,
             BARKD, tile='obovate', tile2='obovate', bark_cols=('543f32', '49362b', '61483a', '423127'))
    b, rg = P.b, P.rg
    C = Cards(seed + 19)
    # 15 tangled arching stilt/prop roots descending into mud (plus secondary forked root arches at LOD 0!)
    n_roots = [15, 7, 4][L]
    for i in range(n_roots):
        a = i * 2.39996 + rg.uniform(-.15, .15)
        rr = rg.uniform(.68, 1.48)
        z = rg.uniform(.62, 1.55)
        d = np.array((math.cos(a), math.sin(a), 0.))
        s = np.array((-d[1], d[0], 0.)) * rg.uniform(-.14, .14)
        rpts = [d * .05 + (0, 0, z),
                d * rr * .46 + s * .5 + (0, 0, z * .94),
                d * rr * .84 + s + (0, 0, z * .40),
                d * rr + s * 1.1 + (0, 0, -1.4)]
        C.wood(rpts, [.048, .042, .036, .030], ('583e30', '4b3428'), [6, 4, 3][L], (.58, .42), None, 0.)
        if L == 0 and i % 2 == 0:
            # Forked secondary stilt root branching off mid-arch
            a2 = a + rg.uniform(-.45, .45)
            d2 = np.array((math.cos(a2), math.sin(a2), 0.))
            C.wood([rpts[1], rpts[1] * .4 + d2 * (rr * .92) + (0, 0, z * .35), d2 * (rr * 1.15) + (0, 0, -1.4)],
                   [.034, .028, .024], ('523a2d', '463126'), 4, (.52, .38), None, 0.)
    # Viviparous hanging green cigar-shaped propagules nestled under lower branches at LOD 0!
    if L == 0:
        for i in range(14):
            a = rg.uniform(0, 6.283); r_p = rg.uniform(.35, 1.15); z_p = rg.uniform(2.1, 2.75)
            px, py = r_p * math.cos(a), r_p * math.sin(a)
            C.wood([(px, py, z_p), (px, py, z_p - .26)], [.007, .012], ('5f8a36', '78a040'), 4, (.72, .85), None, .15, None, kind='generic', rough=.45)
    P.cards = joinb([P.cards, C.baked()])
    return P


def block(rg, s, seed, cuts=15, bevel=.07, seg=2, sub=0):
    """One weathered stone: a solid cut by joint planes (mostly bedding and two upright families), edges worn round, faces slightly uneven."""
    import bmesh
    from scipy.spatial import HalfspaceIntersection, ConvexHull
    a = rg.uniform(0, math.pi); H = []
    for i in range(cuts):
        k = i % 5
        if k < 2: t = a + (i // 5) * math.pi + rg.normal(0, .28) + (0 if k == 0 else math.pi * .5) + (math.pi if rg.random() < .5 else 0); n = np.array((math.cos(t), math.sin(t), rg.normal(.12, .2)))
        elif k == 2: n = np.array((rg.normal(0, .22), rg.normal(0, .22), 1.))
        else: n = rg.normal(0, 1, 3); n[2] = abs(n[2]) * .9 + .1
        n /= np.linalg.norm(n); H.append([*n, -rg.uniform(.70, .98)])
    for t in range(6): b = t * math.pi / 3 + a; n = np.array((math.cos(b), math.sin(b), 0.)); H.append([*n, -1.0])
    H += [[0, 0, 1, -.95], [0, 0, -1, -.6]]; pts = HalfspaceIntersection(np.array(H), np.zeros(3)).intersections; pts = np.unique(np.round(pts, 4), axis=0); hull = ConvexHull(pts)
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in pts]; cen = pts.mean(0)
    for tri in hull.simplices:
        p = pts[tri]; q = tri if np.dot(np.cross(p[1] - p[0], p[2] - p[0]), p.mean(0) - cen) > 0 else tri[::-1]; bm.faces.new([vs[v] for v in q])
    bmesh.ops.dissolve_limit(bm, angle_limit=.09, verts=bm.verts[:], edges=bm.edges[:]); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.035)
    if seg: bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=bevel, offset_type='OFFSET', segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    if sub:
        bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .34], cuts=1, use_grid_fill=False); bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.ensure_lookup_table(); V = np.array([v.co[:] for v in bm.verts]); F = [[v.index for v in f.verts] for f in bm.faces]; bm.free()
    if sub: V = V * (1 + .034 * (np.sin(V[:, 0] * 7 + seed) * np.sin(V[:, 1] * 6 + 1.3) + .6 * np.sin(V[:, 2] * 11 + seed * 2)))[:, None]
    return V * np.array(s), F


def rock(L, s=(1.4, 1.1, .9), seed=1, col='8b857a', more=0):
    """Weathered boulder, with `more` smaller broken pieces leaning on it."""
    P = Prefab(s[0] * 2, s[1] * 2, s[2] * 1.4, seed=seed); m = Mat(col, .95, 0, 'generic', .3); c = np.array(s)
    for i in range(1 + more):
        rg = R(seed * 31 + i * 7); V, F = block(rg, c * (1 if i == 0 else rg.uniform(.34, .52)), seed + i, 15 if i == 0 else 10, [.15, .13, 0][L] if i == 0 else [.13, .1, 0][L], [2 if i or s[0] < 2 else 3, 1, 0][L], L == 0 and i == 0 and s[0] > 1.2)
        o = np.array((0, 0, s[2] * .32))
        if i: t = rg.uniform(0, 6.28); r = rg.uniform(-.35, .35); k = np.array((math.cos(t) * s[0] * .92, math.sin(t) * s[1] * .92, s[2] * .12)); x, y = V[:, 0].copy(), V[:, 2].copy(); V[:, 0] = x * math.cos(r) - y * math.sin(r); V[:, 2] = x * math.sin(r) + y * math.cos(r); o = k
        P.b.add(V + o, F, [m] * len(F))
    P.solid(0, 0, -s[2] * .5, s[0] * 1.6, s[1] * 1.6, s[2] * 1.6); P.x['air'] = 0; return P


REG = dict(
    # Cocos nucifera (Coqueiro), Roystonea oleracea (Palmeira-imperial), Dypsis lutescens (Areca-bambu), Musa (Bananeira)
    coq_a=lambda L: palm(L, 9.0, 1.5, 1),
    coq_b=lambda L: palm(L, 7.2, 2.7, 2),
    coq_c=lambda L: palm(L, 11.0, .8, 4, 23),
    palm_a=lambda L: palm(L, 13.5, 0., 3, 21, 4.1, .28, ('4e7d34', '749a44'), True, False, .92, tile='droopfrond'),
    palm_b=lambda L: palm(L, 3.0, .25, 5, 18, 2.45, .11, ('5b8c3f', '8aad4d'), False, False, .95, tile='droopfrond', clump=3),
    banana=banana,
    # arv_a: Oiti (Licania tomentosa)
    arv_a=lambda L: tree(L, 2.7, .26, 2.0, 2, 1.55, 13, .92, '4c7a33', None, 0, 1, .95, .15, .62, tile='broad'),
    # arv_b: Flamboyant (Delonix regia) - feathery bipinnate foliage + fiery 3D trumpet/flamboyant umbrella blossoms
    arv_b=lambda L: tree(L, 2.4, .24, 2.35, 2, 1.65, 13, .96, '5d8e3a', 'e64424', .64, 2, 1.18, .04, .44,
                         buttress=4, tile='bipinnate', tile2='trumpet', bark_cols=BARKL_PAL, crown_bloom=True),
    # arv_c: Ipe-amarelo (Handroanthus chrysotrichus) - 5-foliolate palmate leaves + golden 3D trumpet panicles
    arv_c=lambda L: tree(L, 3.1, .20, 1.75, 2, 1.38, 12, .88, '4f742c', 'f4c418', .84, 3, .76, .35, .80,
                         BARKL, tile='palmate', tile2='trumpet', bark_cols=('7d7466', '6f6659', '887e70')),
    # arv_d: Figueira-brava / Gameleira (Ficus insipida / organensis) - sapopemas, aerial roots & glossy lanceolate/broad dome
    arv_d=lambda L: tree(L, 3.0, .42, 2.65, 2, 2.15, 15, 1.12, '3d682a', None, 0, 4, 1.02, .12, .60,
                         BARKL, 13, 6, tile='lanceolate', bark_cols=BARKL_PAL, aerial=6),
    # arv_e: Pau-ferro / Sibipiruna (Libidibia ferrea / Cenostigma pluviosum) - marbled bark + feathery bipinnate tall crown
    arv_e=lambda L: tree(L, 3.4, .20, 1.75, 2, 1.42, 12, .86, '44702e', None, 0, 6, .72, .44, .94,
                         tile='bipinnate', bark_cols=BARK_MOTTLE),
    # arv_f: Quaresmeira (Pleroma granulosum) - curvinerved lanceolate foliage + royal purple 3D 5-petal panicles
    arv_f=lambda L: tree(L, 2.2, .18, 1.55, 2, 1.28, 11, .82, '466d32', '9d4ec4', .64, 7, .86, .30, .74,
                         tile='lanceolate', tile2='bloom', crown_bloom=True),
    arauc=araucaria, arauc_b=lambda L: araucaria(L, 1), arauc_j=lambda L: araucaria(L, 2),
    mangue=mangue,
    mato_a=lambda L: bush(L),
    mato_b=lambda L: bush(L, (1.3, 1.1, .95), 30, .62, '42692f', None, 0, 2, tile='lanceolate'),
    flor_a=lambda L: bush(L, (.75, .7, .6), 20, .45, '4f7a34', 'e04a84', .50, 3),
    flor_b=lambda L: bush(L, (.75, .7, .6), 20, .45, '548238', 'f2a02e', .50, 4),
    capim=lambda L: tuft(L), capim_b=lambda L: tuft(L, 1.1, 6, '6f8f3f', 2), restinga=lambda L: tuft(L, .5, 5, 'a8a860', 3, .5),
    ped_a=lambda L: rock(L, more=1), ped_b=lambda L: rock(L, (2.6, 2.0, 1.7), 2, '8d8474', 2),
    ped_c=lambda L: rock(L, (.8, .6, .45), 3, '948d80'), ped_d=lambda L: rock(L, (5.0, 3.8, 3.6), 5, '857d70', 3),
)

if __name__ == '__main__': run(REG)
