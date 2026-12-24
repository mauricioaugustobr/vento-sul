"""Cuts gaits, loops and single actions out of captured performances."""
import numpy as np
from retarget import *

MIR = [I[b[:-1] + ('R' if b[-1] == 'L' else 'L')] if b[-1] in 'LR' else I[b] for b in BONES]


def align(q):
    """Same hemisphere along time."""
    q = q.copy()
    for i in range(1, len(q)): q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    return q


def norm(q): return q / np.linalg.norm(q, axis=-1, keepdims=True)


def mirror(Q, h):
    M = Q[:, MIR].copy(); M[..., 1] *= -1; M[..., 2] *= -1; return M, h * [-1, 1, 1]


def resample(x, t):
    """Linear reading of frames at fractional places."""
    i = np.clip(np.floor(t).astype(int), 0, len(x) - 2); f = (t - i).reshape((-1,) + (1,) * (x.ndim - 1)); return x[i] * (1 - f) + x[i + 1] * f


def strikes(m, s):
    """Frames where a foot reaches furthest ahead of the hips: the moment of the heel strike."""
    v = smooth(m.P[:, 0], .35 * m.fps); d = np.gradient(v, axis=0); d[:, 1] = 0; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
    f = smooth(((m.P[:, I['foot' + s]] - m.P[:, 0]) * d).sum(1), .02 * m.fps); w = int(.18 * m.fps); return [i for i in range(w, len(f) - w) if f[i] == f[i - w:i + w + 1].max() and f[i] > .08]


def onground(m, s, lim):
    """Is some part of the sole still? Works on the speed of heel and ball."""
    a, t = I['foot' + s], I['toe' + s]; off = [(a, np.array([0, -J['foot' + s][1], -.045 * RIG['h']])), (t, np.array([0, -J['toe' + s][1], 0.]))]; out = np.zeros(m.n, bool)
    for b, o in off: p = m.P[:, b] + np.einsum('nij,j->ni', m.W[:, a], o); v = np.linalg.norm(np.gradient(smooth(p, .012 * m.fps), axis=0), axis=1) * m.fps; out |= (v < lim) & (p[:, 1] < .075)
    return out


def gait(path, t0=0, t1=1e9, N=32, sym=.5, back=False, want=None, tol=.16, log=print, turn=12):
    """Average cycle of a steady stretch, starting at the left heel strike. sym: how much of the mirrored cycle is mixed in."""
    m = Move(path, 1); f = m.fps; yaw = m.heading(.45); cyc = []
    for foot in 'LR':                                                                                       # a cycle that starts with the right foot is used mirrored
        hs = [i for i in strikes(m, foot) if t0 * f <= i <= t1 * f]
        for a, b in zip(hs, hs[1:]):
            T = (b - a) / f
            if not .42 < T < 1.9: continue
            d = m.P[b, 0] - m.P[a, 0]; v = np.hypot(d[0], d[2]) / T; g = max(3, (b - a) // 3); da, db = m.P[a + g, 0] - m.P[a, 0], m.P[b, 0] - m.P[b - g, 0]; dy = min(abs(np.degrees((np.arctan2(db[0], db[2]) - np.arctan2(da[0], da[2]) + np.pi) % (2 * np.pi) - np.pi)), abs(np.degrees(yaw[b] - yaw[a]))); q = m.W[a] @ np.swapaxes(m.W[b], -1, -2); e = np.degrees(np.arccos(np.clip((np.trace(q, axis1=-2, axis2=-1) - 1) / 2, -1, 1))).mean(); cyc.append((a, b, v, dy, e, foot))
    if not cyc: raise ValueError('no cycles')
    med = want or np.median([c[2] for c in cyc if c[3] < turn] or [c[2] for c in cyc]); ok = [c for c in cyc if abs(c[2] - med) < tol * med and c[3] < turn]; ok = sorted(ok, key=lambda c: c[4] + c[3] * .5)[:8]
    if not ok: raise ValueError('no steady cycles: ' + str([tuple(round(float(x), 2) for x in c[:5]) for c in cyc[:12]]))
    Qs, hsx, cs = [], [], []
    for a, b, v, dy, e, foot in ok:
        d = m.P[b, 0] - m.P[a, 0]; course = np.arctan2(d[0], d[2]); y0 = np.arctan2(*np.sum([[np.sin(q), np.cos(q)] for q in yaw[a:b]], 0)) if back else course; n = b - a + 1; k = np.linspace(0, 1, n)[:, None]; line = m.P[a:b + 1, 0].mean(0) + d * (k - .5); line[:, 1] = 0
        Q, h = m.local(a, b + 1, np.full(n, y0), line); Q = align(Q); s = np.linspace(0, n - 1, N + 1); q = resample(Q, s); r = resample(h, s); e = np.where((q[-1] * q[0]).sum(-1, keepdims=True) < 0, -1, 1) * q[-1] - q[0]; g = np.linspace(-.5, .5, N + 1)[:, None, None]; q = norm(q - e * g)[:N]; r = (r - (r[-1] - r[0]) * g[:, :, 0])[:N]
        c = [np.interp(s[:N], np.arange(n), onground(m, w, max(.45, v * .30))[a:b + 1].astype(float)) for w in 'LR']
        if foot == 'R': q, r = mirror(q, r); c = c[::-1]
        Qs.append(q); hsx.append(r); cs.append(c)
    def mean(L):
        R = L[0]; A = sum(np.where((q * R).sum(-1, keepdims=True) < 0, -1, 1) * q for q in L); return norm(A)
    Q, h, c = mean(Qs), np.mean(hsx, 0), np.mean(cs, 0)
    if sym:
        Qm, hm = mirror(Q, h); Qm, hm = np.roll(Qm, N // 2, 0), np.roll(hm, N // 2, 0); Q = norm(Q * (1 - sym) + np.where((Q * Qm).sum(-1, keepdims=True) < 0, -1, 1) * Qm * sym); h = h * (1 - sym) + hm * sym; c = c * (1 - sym) + np.roll(c[::-1], N // 2, 1) * sym
    v = float(np.mean([k[2] for k in ok])); T = float(np.mean([(k[1] - k[0]) / f for k in ok])); h[:, 2] -= h[:, 2].mean(); h[:, 0] -= h[:, 0].mean(); a, b = ok[0][0], ok[0][1]; d = m.P[b, 0] - m.P[a, 0]; course = np.degrees(np.arctan2(d[0], d[2]) - np.mean(yaw[a:b])); course = (course + 180) % 360 - 180
    log(f'   {len(ok)} of {len(cyc)} cycles, v={v:.2f} m/s, T={T:.2f} s, closure {np.mean([k[4] for k in ok]):.1f} deg, course {course:.0f} deg, ground L {c[0].mean():.2f} R {c[1].mean():.2f}')
    return dict(q=Q, h=h, c=(c > .5), v=v, T=T, course=float(course))


def shot(path, t0, t1, fps=30, yaw0=None, keep=1.0, mir=False, flat=True, still=False, end=False, swim=False, face=None):
    """One action seen from where the performer stood at the start. keep: share of the travel that stays in the hips."""
    m = Move(path, 1, flat); f = m.fps; a, b = int(t0 * f), min(m.n - 1, int(t1 * f)); y = m.heading(.12); yy = np.radians(yaw0) if yaw0 is not None else (y[a] if not still else np.median(y[a:b])); p0 = m.P[a, 0].copy() if not still else np.median(m.P[a:b, 0], 0); mid = (m.P[a:b, I['footL']] + m.P[a:b, I['footR']]) / 2; p0 = np.array([mid[:, 0].mean(), 0, mid[:, 2].mean()]) if still else p0 * [1, 0, 1]
    if face is not None: yy = y[int(face * f)]                                                                                              # the moment of the blow looks straight ahead
    if end: k = slice(max(a, b - int(.25 * f)), b); yy = np.median(y[k]); p0 = mid[-int(.25 * f):].mean(0) * [1, 0, 1]                                  # seen from where the performer ends up, for people who get up
    if swim: d = (m.P[a:b, I['head']] - m.P[a:b, 0]).mean(0); yy = np.arctan2(d[0], d[2]); p0 = m.P[a:b, 0].mean(0); p0[1] = p0[1] - J['hips'][1]          # face down: heading and height come from the body
    n = b - a + 1; Q, h = m.local(a, b + 1, np.full(n, yy), np.repeat(p0[None], n, 0)); Q = align(Q); c = np.stack([onground(m, s, .30)[a:b + 1] for s in 'LR']).astype(float); N = max(2, int(round((t1 - t0) * fps)) + 1); s = np.linspace(0, n - 1, N); q = norm(resample(smooth(Q.reshape(n, -1), .010 * f).reshape(Q.shape), s)); r = resample(h, s); r[:, [0, 2]] *= keep; c = np.stack([np.interp(s, np.arange(n), k) for k in c]) > .5
    if mir: q, r = mirror(q, r); c = c[::-1]
    return dict(q=q, h=r, c=c, fps=fps)


def bones(q, h):
    """World rotations and joints of local rotations and hip offsets."""
    L = mat(q); W = np.zeros_like(L); P = np.zeros(q.shape[:2] + (3,)); W[:, 0] = L[:, 0]; P[:, 0] = J['hips'] + h
    for b in BONES[1:]: p = I[PAR[b]]; W[:, I[b]] = W[:, p] @ L[:, I[b]]; P[:, I[b]] = P[:, p] + np.einsum('nij,j->ni', W[:, p], J[b] - J[PAR[b]])
    return W, P


def plumb(q, h, hip=.012, head=.035):
    """Stands people upright: the markers of the recordings make everybody lean forward from the ankles. The legs turn about the middle of the feet, the back follows, and soles, gaze and hanging arms keep their own directions."""
    W, P = bones(q, h); foot = lambda P: ((P[:, I['footL']] + P[:, I['footR']]) / 2).mean(0) + [0, 0, .05]; rx = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); C = foot(P); C[1] = J['footL'][1]
    a = -np.arctan2(P[:, 0, 2].mean() - C[2] - hip, P[:, 0, 1].mean() - C[1]); R = rx(a); V = W.copy(); V[:, 0] = R @ W[:, 0]; h2 = C + (P[:, 0] - C) @ R.T - J['hips']
    for b in ('thighL', 'shinL', 'thighR', 'shinR', 'spine', 'chest', 'clavL', 'clavR', 'neck'): V[:, I[b]] = R @ W[:, I[b]]
    def local(V): return np.stack([V[:, 0]] + [np.swapaxes(V[:, I[PAR[b]]], -1, -2) @ V[:, I[b]] for b in BONES[1:]], 1)
    H = bones(quat(local(V)), h2)[1]; f = -(H[:, I['head'], 2].mean() - C[2] - head) / (H[:, I['head'], 1].mean() - H[:, I['spine'], 1].mean())
    for b, k in (('spine', .5), ('chest', 1), ('clavL', 1), ('clavR', 1), ('neck', .5)): V[:, I[b]] = rx(f * k) @ V[:, I[b]]
    return align(quat(local(V))), h2, np.degrees([a, f])


def loop(path, t0, t1, fps=20, blend=.5, search=1.2, log=print, prumo=False, **k):
    """Stretch whose end is melted into its beginning; the best end is looked for around t1."""
    c = shot(path, t0, t1 + search, fps, still=not k.get('swim'), **k); q, h = c['q'], c['h']; B = max(2, int(blend * fps)); n1 = int((t1 - t0) * fps); best = None
    for n in range(max(B + 2, n1 - int(search * fps)), len(q) - B):
        d = 1 - np.abs((q[n:n + B] * q[:B]).sum(-1)); e = d.mean() * 900 + np.linalg.norm(h[n:n + B] - h[:B], axis=1).mean() * 6
        if best is None or e < best[0]: best = (e, n)
    n = best[1]; w = (np.arange(B) + .5) / B; w = w * w * (3 - 2 * w); Q, H = q[:n].copy(), h[:n].copy(); s = np.where((q[n:n + B] * Q[:B]).sum(-1, keepdims=True) < 0, -1, 1); Q[:B] = norm(q[n:n + B] * s * (1 - w)[:, None, None] + Q[:B] * w[:, None, None]); H[:B] = h[n:n + B] * (1 - w)[:, None] + H[:B] * w[:, None]
    log(f'   loop of {n / fps:.2f} s, seam {best[0]:.2f}')
    if prumo: Q, H, g = plumb(Q, H); log(f'upright by {g[0]:.1f} and {g[1]:.1f} degrees')
    return dict(q=Q, h=H, c=c['c'][:, :n], fps=fps, loop=True)
