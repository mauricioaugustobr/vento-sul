"""Takes the two front doors out of the finished body so that they can swing: skin, card, window, mirror and handle move, the opening gets a frame.
Works on the baked triangles of the most detailed model. The outline is the seam in the panels plus the edge of the front window."""
import math
import numpy as np
from vslib import *
from carlib import PAINT, TRIM, join
from props import loft

STEEL = Mat('b4b8bc', .35, .9)


def hull(P):
    P = sorted(set((round(float(a), 4), round(float(b), 4)) for a, b in P)); cr = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); H = []
    for S in (P, P[::-1]):
        k = []
        for p in S:
            while len(k) > 1 and cr(k[-2], k[-1], p) <= 0: k.pop()
            k.append(p)
        H += k[:-1]
    return np.array(H)


def grow(H, d):
    """Offsets a convex, counter-clockwise outline outwards."""
    n = len(H); o = []
    for i in range(n):
        a, b, c = H[i - 1], H[i], H[(i + 1) % n]; e = (b - a) / (np.linalg.norm(b - a) + 1e-9); f = (c - b) / (np.linalg.norm(c - b) + 1e-9); m = np.array([e[1] + f[1], -e[0] - f[0]]); m /= np.linalg.norm(m) + 1e-9; o.append(b + m * d / max(.35, m @ [e[1], -e[0]]))
    return np.array(o)


def resample2(P, d):
    """An outline with a point at least every d."""
    o = [P[0]]
    for a, b in zip(P[:-1], P[1:]): n = max(1, int(np.ceil(np.linalg.norm(b - a) / d))); o += [a + (b - a) * k / n for k in range(1, n + 1)]
    return np.array(o)


def inside(D, P):
    """Even-odd test for many points."""
    x, y = P[:, 0], P[:, 1]; r = np.zeros(len(P), bool)
    for i in range(len(D)):
        a, b = D[i - 1], D[i]; c = (a[1] > y) != (b[1] > y)
        with np.errstate(divide='ignore', invalid='ignore'): r ^= c & (x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0])
    return r


def split(T, a, b, near):
    """Cuts the triangles of T (n, 3, k; first two columns are the plane of the outline) along the line a-b where `near` allows it."""
    d = b - a; L = np.linalg.norm(d); d = d / L; s = (T[:, :, 0] - a[0]) * d[1] - (T[:, :, 1] - a[1]) * d[0]; u = (T[:, :, 0] - a[0]) * d[0] + (T[:, :, 1] - a[1]) * d[1]; s = np.where(np.abs(s) < 2e-5, 0, s); cut = near & (s.min(1) < 0) & (s.max(1) > 0) & (u.max(1) > -.004) & (u.min(1) < L + .004)
    if not cut.any(): return T, near
    out, keep = [], T[~cut]
    for t, q in zip(T[cut], s[cut]):
        side = [[], []]
        for i in range(3):
            j = (i + 1) % 3; p, r = t[i], t[j]
            if q[i] <= 0: side[0].append(p)
            if q[i] >= 0: side[1].append(p)
            if q[i] * q[j] < 0: k = q[i] / (q[i] - q[j]); m = p * (1 - k) + r * k; side[0].append(m); side[1].append(m)
        for S in side:
            for i in range(1, len(S) - 1): out.append([S[0], S[i], S[i + 1]])
    return np.concatenate([keep, np.array(out)]), np.concatenate([near[~cut], np.ones(len(out), bool)])


def soup(b, y0):
    """Baked mesh -> triangles with every attribute in one row: q, z, x, normal, colour, pbr."""
    P = b.pos[b.idx]; return np.concatenate([P[:, 1:2] - y0, P[:, 2:3], P[:, :1], b.nrm[b.idx], b.col[b.idx], b.pbr[b.idx]], 1).reshape(-1, 3, 14)


def unsoup(T, y0, org=(0, 0, 0)):
    V = T.reshape(-1, 14); n = V[:, 3:6] / (np.linalg.norm(V[:, 3:6], axis=1)[:, None] + 1e-9); pos = np.c_[V[:, 2], V[:, 0] + y0, V[:, 1]] - org; key = np.round(np.c_[pos * 2e4, n * 200, V[:, 6:] * 255]).astype(np.int64); _, f, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); return Baked(pos[f], n[f], V[f, 6:10], V[f, 10:14], inv.ravel().astype(np.uint32))


def facing(T):
    """Share of the true normal of every triangle that points sideways."""
    P = T[:, :, [2, 0, 1]]; n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); return np.abs(n[:, 0]) / (np.linalg.norm(n, axis=1) + 1e-12)


def pieces(T):
    """Connected parts of a triangle soup, by corner position."""
    k = np.round(T[:, :, :3].reshape(-1, 3) * 2e3).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1, 3); p = np.arange(inv.max() + 1)
    while True:
        m = p[inv].min(1); q = p.copy(); [np.minimum.at(q, inv[:, i], m) for i in range(3)]; q = q[q]
        if (q == p).all(): return p[inv[:, 0]]
        p = q


def clip(H, axis, lim, keep):
    """Part of a convex outline on one side of a line; keep = 1 above the limit, -1 below."""
    o = []
    for i in range(len(H)):
        a, b = H[i - 1], H[i]; da, db = (a[axis] - lim) * keep, (b[axis] - lim) * keep
        if da * db < 0: o.append(a + (b - a) * da / (da - db))
        if db >= 0: o.append(b)
    return np.array(o)


def card(c, skin, pt, F, R, belt, sd, y0):
    """What one sees from the seat: padded roll, cloth insert, arm rest, inner handle, window crank or switches, loudspeaker and a pocket."""
    pal = dict(low='3b3a39', side='2a292b', door='46433f', dash='2b2d31', seat='4a4744'); pal.update(c.sp.get('pal', {})); m = {k: Mat(v, .85) for k, v in pal.items()}; ch = Mat('b9bdc1', .25, .9); b = Builder(); fq = lambda L, z: float(np.interp(z, L[::-1, 1], L[::-1, 0])); zb = F[-1][1]; H = belt - zb; seat = c.sp['seats']['x'] if 'seats' in c.sp else .36
    at = lambda u, v, d: (lambda q, z: pt((q, z), skin(np.array([q, z])) - d))(fq(F, zb + H * v) + (fq(R, zb + H * v) - fq(F, zb + H * v)) * u, zb + H * v)
    rows = ((.012, .070, 'low'), (.05, .092, 'low'), (.30, .092, 'low'), (.335, .088, 'door'), (.62, .088, 'door'), (.65, .100, 'side'), (.80, .112, 'side'), (.90, .116, 'dash'), (.965, .104, 'dash'), (.992, .070, 'dash')); cols = (.008, .03, .10, .25, .42, .58, .75, .90, .97, .992); G = np.array([[at(u, v, d - (.022 if u in (cols[0], cols[-1]) else 0)) for u in cols] for v, d, _ in rows]); w = np.cross(G[1, 4] - G[0, 4], G[0, 5] - G[0, 4]); b.grid(G, m['door'], flip=w[0] * sd > 0, matfn=lambda i, j: m[rows[i][2]])
    q0 = lambda u, v: np.array(at(u, v, 0)); L = float(R[0][0] - F[0][0]); cx = lambda u, v, d: np.array(at(u, v, d)); prof = ((0, -.030), (.040, -.024), (.050, -.004), (.044, .012), (0, .016)); lv = max(.55, min(.68, (c.sp['seats']['rows'][0]['z'] + .30 - zb) / H)) if 'seats' in c.sp else .62                                            # height of the elbow
    loft(b, [[cx(u, lv, .092) + np.array([-sd * a * k, 0, e * k]) for a, e in prof] for u, k in ((.30, .3), (.35, .9), (.55, 1.), (.80, 1.), (.86, .9), (.89, .3))], m['side'])
    g = [cx(u, lv + .055, .094 + d) for u, d in ((.50, 0), (.51, .030), (.56, .036), (.66, .036), (.71, .030), (.72, 0))]; b.tube([tuple(v) for v in g], .0085, m['dash'], 8)                                     # pull
    p = cx(.40, .80, .112); b.box(tuple(p), (.016, .115, .046), m['dash'], .006, 2); b.box(tuple(p + [-sd * .010, .010, .002]), (.008, .080, .014), ch, .003, 1)                                             # opener
    if c.sp.get('old') or c.sp.get('wheel') in ('steel', 'moon'): k = cx(.34, .50, .090); b.revolve([(.020, 0), (.018, -sd * .012), (0, -sd * .014)], ch, 14, 'x', tuple(k)); b.tube([tuple(k + [-sd * .010, 0, 0]), tuple(k + [-sd * .022, -.050, .040]), tuple(k + [-sd * .024, -.060, .046])], .0055, ch, 6); b.revolve([(.0095, 0), (.0110, -sd * .016), (.006, -sd * .026), (0, -sd * .027)], m['dash'], 10, 'x', tuple(k + [-sd * .022, -.060, .046]))
    else:
        for i, u in enumerate((.42, .47)): b.box(tuple(cx(u, lv, .118) + [0, 0, .018]), (.030, .032, .008), Mat('17181a', .4), .003, 1)
    k = cx(.17, .22, .094); X = Mat('151618', .7); b.revolve([(.078, 0), (.078, -sd * .006), (.070, -sd * .009), (.066, -sd * .004), (0, -sd * .007)], X, 26, 'x', tuple(k)); [b.revolve([(rr, -sd * .0085), (rr - .003, -sd * .0100), (rr - .006, -sd * .0085)], Mat('2b2c2f', .5), 22, 'x', tuple(k)) for rr in (.056, .040, .024)]
    loft(b, [[cx(u, .085, .092) + np.array([-sd * a, 0, z]) for a, z in ((0, -.010), (.026 * s_, -.008), (.034 * s_, .040), (.030 * s_, .052), (.022 * s_, .044), (.018 * s_, .004), (0, .004))] for u, s_ in ((.36, .2), (.39, 1), (.80, 1), (.84, .2))], m['low']); return b


def cut_doors(c, body, glass):
    """-> body, glass, {'doorL': (skin, window, hinge), 'doorR': …}, data for the game."""
    y0 = float(c.y(0)); G = [g for g in c.sp['gaps'] if g['axis'] == 'x'][:2]; line = lambda g: catmull(g['pts'], 8) if g.get('smooth') else np.array(g['pts'], float); F, R = np.array(line(G[0])), np.array(line(G[1])); B, W = soup(body, y0), soup(glass, y0); wh = c.tri_what.copy(); parts = {}; info = {}; belt = max(F[0][1], R[0][1]) if abs(F[0][1] - R[0][1]) < .3 else min(F[0][1], R[0][1])
    for sd, tag in ((1, 'L'), (-1, 'R')):
        cen = W.mean(1); m = (cen[:, 2] * sd > .3) & (np.abs(W[:, :, 3]).mean(1) > .45) & (cen[:, 0] > F[0][0] - .40) & (cen[:, 0] < R[0][0] + .60) & (cen[:, 1] > belt - .10); Wm = W[m]; pc = pieces(Wm); ok = np.zeros(len(Wm), bool)
        for k in np.unique(pc):                                                                       # the window of the front door, not the one behind the pillar
            tq = Wm[pc == k][:, :, 0]; a, b = float(tq.min()), float(tq.max()); ok[pc == k] = min(b, R[0][0]) - max(a, F[0][0] - .4) > .5 * (b - a) or b - a > 1.3
        q = Wm[ok].reshape(-1, 14)[:, :2]; q = q[q[:, 1] > belt - .10]
        H = grow(hull(q), .028); f0 = F[0][0] - .015 if H[:, 0].min() < F[0][0] - .10 else H[:, 0].min(); H = clip(clip(H, 0, f0, 1), 0, R[0][0], -1); up = H[H[:, 1] > belt + .02]; low = q[q[:, 1] < q[:, 1].min() + .06][:, 0]; w0, w1 = float(low.min()), float(low.max()); sill = hull(q); sill = sill[np.argsort(sill[:, 0])]; sill = sill[(sill[:, 1] < q[:, 1].min() + .12) & (sill[:, 0] >= w0) & (sill[:, 0] <= w1)] # lower edge of the window
        mq = (f0 + R[0][0]) / 2; up = up[np.argsort(np.arctan2(up[:, 1] - belt, up[:, 0] - mq))]                                                                                 # from the back over the top to the front
        if 'pa' in c.tags: bw = c.P[[j for j, l in enumerate(c.lab) if l in ('tr', 'win')], c.tags.index('pa')]; bw = bw[np.argsort(bw[:, 2])]; up = resample2(up, .03); up[:, 0] = np.maximum(up[:, 0], np.interp(up[:, 1], bw[:, 2], bw[:, 1]) - y0 + .010) # seen from the side the windscreen begins close to the window
        D = np.concatenate([F, R[::-1] if R[0][1] < belt + .1 else R[R[:, 1] < belt][::-1], up])
        mid = np.array([mq, (F[-1][1] + belt) / 2]); wmid = np.array([mq, belt + (up[:, 1].max() - belt) * .45]); zz = np.linspace(belt + .02, up[:, 1].max(), 12)
        def skin(p, up_=None):
            t = wmid if p[1] > belt + .012 else mid
            for k in np.linspace(0, .6, 31):
                a = p + (t - p) * k; h, _ = c.hit('x', a[0], a[1], sd)
                if h is not None and h[0] * sd > .3: return float(h[0]) * sd
            return .6
        lo, hi = D.min(0) - .01, D.max(0) + .01; box = lambda T: (T[:, :, 2].mean(1) * sd > .3) & (T[:, :, 0].max(1) > lo[0]) & (T[:, :, 0].min(1) < hi[0]) & (T[:, :, 1].max(1) > lo[1]) & (T[:, :, 1].min(1) < hi[1])
        def cut(T, keep):
            near = keep & box(T)
            for i in range(len(D)): T, near = split(T, D[i - 1], D[i], near)
            C = T.mean(1); return T, (C[:, 2] * sd > .3) & inside(D, C[:, :2]), C
        S, dS, cS = cut(B[wh == 0], np.ones((wh == 0).sum(), bool)); fS = facing(S); dS &= ~((cS[:, 1] > belt - .02) & (fS < .12) & (cS[:, 2] * sd < .42)) & ~((fS < .2) & (cS[:, 1] < F[-1][1] + .10))                                        # shell: all of it, but not the scuttle in front of the screen
        E1 = B[wh == 1]; nr = box(E1); C = E1.mean(1); dep = np.zeros(len(E1)); grid = {}
        for i in np.nonzero(nr)[0]:
            k = (round(float(C[i, 0]) / .02), round(float(C[i, 1]) / .02))
            if k not in grid: grid[k] = skin(np.array(k) * .02)
            dep[i] = grid[k] - C[i, 2] * sd
        K, dK, cK = cut(E1[nr & (dep < np.where(C[:, 1] < belt - .02, .046, .062))], np.ones((nr & (dep < np.where(C[:, 1] < belt - .02, .046, .062))).sum(), bool)); rest = E1[~(nr & (dep < np.where(C[:, 1] < belt - .02, .046, .062)))]; cr = rest.mean(1); dr_ = dep[~(nr & (dep < np.where(C[:, 1] < belt - .02, .046, .062)))]; old = box(rest) & inside(D, cr[:, :2]) & (cr[:, 1] < belt - .01) & (dr_ < .175) & (dr_ > 0) & (cr[:, 0] < R[0][0] - .02) & (cr[:, 0] > F[0][0] + .28); rest = rest[~old]   # the arm rest that belonged to the lining goes
        off = np.array([skin(np.array([min(max(a, f0 + .02), R[0][0] - .02), z])) for a, z in cK[:, :2]]) if len(cK) else np.zeros(0); dK |= (cK[:, 2] * sd > off + .014) & (cK[:, 0] > F[0][0] - .22) & (cK[:, 0] < mq) & (cK[:, 1] > belt - .14) & (cK[:, 1] < belt + .34)                                          # the mirror stands off the skin
        F2 = B[wh == 2]
        for a, b in (([lo[0] - 1, belt - .01], [hi[0] + 1, belt - .01]), ([w0, lo[1] - 1], [w0, hi[1] + 1])): F2 = split(F2, np.array(a), np.array(b), box(F2))[0]
        L, dL, cL = cut(F2, facing(F2) > .4); dL &= (facing(L) > .4) & (cL[:, 0] > w0) & (cL[:, 1] < np.where(cL[:, 0] < w1, np.interp(cL[:, 0], sill[:, 0], sill[:, 1]) + .006, belt - .01)) # the lining of the pillars stays with the car
        V, dV, _ = cut(W, np.abs(W[:, :, 3]).mean(1) > .3); dV &= np.abs(V[:, :, 3]).mean(1) > .3
        skn, win = np.concatenate([S[dS], K[dK]]), V[dV]; back = S[dS]; back = back[back[:, :, 1].mean(1) > belt - .07][:, ::-1].copy(); back[:, :, 2] -= sd * .012; back[:, :, 3:6] *= -1; back[:, :, 6:9] = .06; back[:, :, 9] = .8; back[:, :, 10:] = [.5, 0, 0, 0]                                         # window frame from inside
        # frame of the opening and edge of the door
        P = []
        for i in range(len(D)):
            a, b = D[i - 1], D[i]; n = max(1, int(np.linalg.norm(b - a) / .045)); P += [a + (b - a) * k / n for k in range(n)]
        P = np.array(P); cen2 = np.array([mq, belt]); J, E = Builder(), Builder(); pt = lambda p, x: (sd * x, p[0] + y0, p[1]); X = np.array([skin(p) for p in P]); deep = lambda z: .135 if z < belt + .004 else .024
        def band(b, P, inwards, off, extra=0.):
            prof = (.002, .22, .72, 1.); G = np.array([[pt(p, x - off - (deep(p[1]) + (extra if p[1] < belt + .004 else 0)) * k) for k in prof] for p, x in zip(P, X)]); n = len(P); N = np.cross(np.roll(G, -1, 0)[:, 1] - G[:, 1], G[:, 2] - G[:, 1]); w = np.array([pt(cen2, 0)]) - G[:, 1]; flip = ((N[:, 1:] * w[:, 1:]).sum(1).mean() < 0) == inwards; jump = np.abs(np.roll(X, -1) - X) > .055; b.grid(G, PAINT, flip=flip, closed_u=True, matfn=lambda i, j: None if jump[i] else TRIM if P[i][1] > belt + .004 or j == 2 or (j == 0 and inwards) else PAINT)
        band(J, P, True, .003, .02); d_ = P - cen2; band(E, P - d_ / (np.linalg.norm(d_, axis=1)[:, None] + 1e-9) * .0045, False, .001); fq = lambda L_, z: float(np.interp(z, L_[::-1, 1], L_[::-1, 0])); E.merge(card(c, skin, pt, F, R[R[:, 1] < belt + .004] if R[0][1] > belt + .1 else R, belt, sd, y0))
        zl = belt - .22; ql = fq(R, zl); xl = skin(np.array([ql - .03, zl])); E.box((sd * (xl - .055), ql + y0 - .004, zl), (.040, .010, .085), STEEL, .003, 1); J.tube([(sd * (xl - .040), ql + y0 - .001, zl + .018), (sd * (xl - .040), ql + y0 - .018, zl + .018), (sd * (xl - .068), ql + y0 - .018, zl + .018), (sd * (xl - .068), ql + y0 - .001, zl + .018)], .0045, STEEL, 6)      # latch and striker
        for zh in (belt - .17, F[-1][1] + .13): qh = fq(F, zh); xh = skin(np.array([qh + .03, zh])); E.box((sd * (xh - .075), qh + y0 + .010, zh), (.060, .030, .050), STEEL, .004, 1)      # hinges
        reset(); j = bake(J.to_obj('batente' + tag), angle=40, ao=False); j.col[:, 3] = .55; ed = bake(E.to_obj('borda' + tag), angle=40, ao=False); ed.col[:, 3] = .66
        org = np.array([sd * (skin(np.array([F[0][0] + .03, belt - .10])) - .035), F[:, 0].min() + y0 + .012, F[-1][1]]); dr = unsoup(np.concatenate([skn, back]), y0, org); ed.pos = ed.pos - org; parts['door' + tag] = (join([dr, ed]), unsoup(win, y0, org) if len(win) else None, org); js = soup(j, y0)
        B = np.concatenate([S[~dS], js, K[~dK], rest, L[~dL]]); wh = np.repeat([0, 1, 1, 2], [(~dS).sum() + len(js), (~dK).sum(), len(rest), (~dL).sum()]); W = V[~dV]
        if sd > 0:
            h = getattr(c, 'handles', None); hq, hz = h[0] if h else (R[0][0] - .13, belt - .14); hx = skin(np.array([hq, hz])) + .020; g3 = lambda p: [round(float(p[0]), 4), round(float(p[2]), 4), round(float(-p[1]), 4)]; pq = F[0][0] + (R[0][0] - F[0][0]) * .61; pz = F[-1][1] + (belt - F[-1][1]) * .70
            info = dict(pivot=g3(org), handle=g3(np.array(pt((hq, hz), hx)) - org), length=round(float(R[:, 0].max() - F[:, 0].min()), 3), pull=g3(np.array(pt((pq, pz), skin(np.array([pq, pz])) - .130)) - org), top=round(float(D[:, 1].max()), 3), sill=round(float(F[-1][1]), 3), belt=round(float(belt), 3), rear=round(float(-(R[:, 0].max() + y0)), 3))
    return unsoup(B, y0), unsoup(W, y0), parts, info
