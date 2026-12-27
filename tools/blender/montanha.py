"""The way of the roller coaster of Blumenópolis: a closed curve through a few points, with the turn of the train at every metre (it leans into the bends and stays the right way round through the loop). Blender builds the rails along it and the game runs the train on it: both read src/world/cidades/montanha.json. Run with --mostra to see the numbers."""
import json, math, os, sys
import numpy as np
AQUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'world', 'cidades', 'montanha.json')
# x east, y north, z up; the station lies on the south side and the train leaves it to the east
Q = [(-46, -40, 1.7), (-22, -40, 1.7), (6, -40, 1.7), (32, -40, 1.8), (56, -35, 2.4), (72, -20, 4.0), (76, 0, 5.4), (68, 19, 6.8), (50, 29, 9.6), (28, 31, 16.6), (4, 31, 25.0), (-20, 31, 33.0), (-38, 30, 36.6), (-54, 24, 35.6), (-65, 12, 27.0), (-68, -4, 13.0), (-62, -17, 4.0), (-48, -23, 2.0),
     (-30, -23, 1.9), (-14, -22.6, 2.4), (-3.2, -21.8, 7.4), (0.4, -20.9, 14.6), (-4.2, -19.9, 21.2), (-13, -19, 23.6), (-21.8, -18.1, 21.2), (-26.4, -17.1, 14.6), (-22.8, -16.2, 7.4), (-12, -15.4, 2.4), (4, -15, 2.2),
     (20, -14.4, 9.0), (34, -13, 14.6), (48, -9, 9.6), (56, 1, 5.2), (50, 11, 6.4), (36, 14.6, 10.6), (20, 14.6, 11.6), (4, 14.2, 6.6), (-14, 14, 3.6), (-34, 13.6, 7.4), (-56, 10, 9.6), (-78, 2, 7.6), (-88, -14, 5.0), (-82, -31, 3.0), (-66, -39, 2.0)]
LACO = (19, 28)  # points between which the way stands on its head


def periodica(P, t):
    """Cubic spline through the points of a ring: P (n,3) at times t (n+1, the last one closes it). Returns a function of time and its derivative."""
    n = len(P); h = np.diff(t); A = np.zeros((n, n)); B = np.zeros((n, 3)); D = (np.roll(P, -1, 0) - P) / h[:, None]
    for i in range(n): j = (i - 1) % n; A[i, j] = h[j]; A[i, i] = 2 * (h[j] + h[i]); A[i, (i + 1) % n] = h[i]; B[i] = 6 * (D[i] - D[j])
    M = np.linalg.solve(A, B)
    def f(u):
        u = np.asarray(u) % t[-1]; i = np.clip(np.searchsorted(t, u, 'right') - 1, 0, n - 1); j = (i + 1) % n; a = (t[i + 1] - u)[:, None]; b = (u - t[i])[:, None]; k = h[i][:, None]
        return M[i] * a ** 3 / (6 * k) + M[j] * b ** 3 / (6 * k) + (P[i] / k - M[i] * k / 6) * a + (P[j] / k - M[j] * k / 6) * b
    return f


def caminho(passo=1.0):
    P = np.array(Q, float); d = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1) ** .62; t = np.r_[0, np.cumsum(d)]; f = periodica(P, t); U = np.linspace(0, t[-1], 24001); X = f(U); S = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; n = int(round(S[-1] / passo)); s = np.arange(n) * S[-1] / n; u = np.interp(s, S, U); X = f(u)
    T = np.roll(X, -1, 0) - np.roll(X, 1, 0); T /= np.linalg.norm(T, axis=1)[:, None]; ds = S[-1] / n; K = (np.roll(T, -1, 0) - np.roll(T, 1, 0)) / (2 * ds)  # curvature vector
    sk = np.interp(t[:-1], U, S); a, b = (int(sk[k] / ds) for k in LACO); z = X[:, 2]; alto = z.max(); v = np.sqrt(np.maximum(2 * 9.8 * (alto - z) * .86, 9.))
    v[: int(sk[12] / ds)] = np.minimum(v[: int(sk[12] / ds)], 5.)  # station and chain
    up = np.zeros_like(X)
    for i in range(n): # upright, leaning into the bend as much as the speed asks for (not more than 62 degrees)
        w = np.array([0, 0, 1.]) - T[i][2] * T[i]; w /= np.linalg.norm(w); lado = np.cross(T[i], w); k = K[i] @ lado; g = math.atan2(v[i] ** 2 * k, 9.8) * .82; g = max(-1.08, min(1.08, g)); up[i] = w * math.cos(g) + lado * math.sin(g)
    # through the loop the train looks at its centre
    c = up[a].copy()
    for i in range(a, b + 1):
        e = K[i] - (K[i] @ T[i]) * T[i]; e[1] *= .15; e -= (e @ T[i]) * T[i]; e /= np.linalg.norm(e) + 1e-9; q = min(1, (i - a) / 9, (b - i) / 9); w = up[i] * (1 - q) + e * q; up[i] = w / np.linalg.norm(w)
    for _ in range(5): # nobody is thrown from side to side
        up = (np.roll(up, 1, 0) + 2 * up + np.roll(up, -1, 0)) / 4; up -= (up * T).sum(1)[:, None] * T; up /= np.linalg.norm(up, axis=1)[:, None]
    return X, T, up, ds, sk


def quat(M):
    """Rotation matrix (columns) to x, y, z, w."""
    t = np.trace(M)
    if t > 0: s = math.sqrt(t + 1) * 2; return np.array([(M[2, 1] - M[1, 2]) / s, (M[0, 2] - M[2, 0]) / s, (M[1, 0] - M[0, 1]) / s, s / 4])
    i = int(np.argmax(np.diag(M))); j, k = (i + 1) % 3, (i + 2) % 3; s = math.sqrt(1 + M[i, i] - M[j, j] - M[k, k]) * 2; q = np.zeros(4); q[i] = s / 4; q[j] = (M[j, i] + M[i, j]) / s; q[k] = (M[k, i] + M[i, k]) / s; q[3] = (M[k, j] - M[j, k]) / s; return q


# the water slide of Pequinópolis: from its tower once and a half round and out into the pool (the lowest line of the flume)
TOB = [(-1.7, .5, 15.2), (3, .4, 14.7)] + [(8 + 8 * math.cos(math.radians(a)), 8.5 + 8 * math.sin(math.radians(a)), 14.0 - 9.8 * (a + 90) / 540) for a in range(-90, 451, 45)] + [(-2, 16.6, 3.2), (-12, 16.4, 2.0), (-21, 15.6, 1.05), (-29, 14.4, .52), (-35.5, 13.2, .45)]


def aberto(Q, passo=1.0, v0=7.):
    """An open way: points, directions, the way up (leaning into the bends as for somebody who comes at v0 metres a second), step."""
    P = np.array(Q, float); d = np.linalg.norm(np.diff(P, axis=0), axis=1) ** .6; t = np.r_[0, np.cumsum(d)]; E = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); te = np.r_[t[0] - d[0], t, t[-1] + d[-1]]; U = np.linspace(0, t[-1], 6001); X = np.empty((len(U), 3))
    for a, u in enumerate(U): # centripetal Catmull-Rom
        i = min(int(np.searchsorted(te, u, 'right')) - 1, len(te) - 3); i = max(i, 1); p = [E[i - 1], E[i], E[i + 1], E[i + 2]]; q = [te[i - 1], te[i], te[i + 1], te[i + 2]]; L = lambda A, B, x, y: A * (y - u) / (y - x) + B * (u - x) / (y - x); a1, a2, a3 = L(p[0], p[1], q[0], q[1]), L(p[1], p[2], q[1], q[2]), L(p[2], p[3], q[2], q[3]); X[a] = L(L(a1, a2, q[0], q[2]), L(a2, a3, q[1], q[3]), q[1], q[2])
    S = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; n = int(round(S[-1] / passo)) + 1; s = np.linspace(0, S[-1], n); X = np.stack([np.interp(s, S, X[:, k]) for k in range(3)], 1); T = np.gradient(X, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; ds = S[-1] / (n - 1); K = np.gradient(T, axis=0) / ds; up = np.zeros_like(X)
    for i in range(n): w = np.array([0, 0, 1.]) - T[i][2] * T[i]; w /= np.linalg.norm(w); lado = np.cross(T[i], w); g = max(-.9, min(.9, math.atan2(v0 ** 2 * (K[i] @ lado), 9.8))); up[i] = w * math.cos(g) + lado * math.sin(g)
    for _ in range(6): up[1:-1] = (up[:-2] + 2 * up[1:-1] + up[2:]) / 4
    up -= (up * T).sum(1)[:, None] * T; up /= np.linalg.norm(up, axis=1)[:, None]; return X, T, up, ds


def lista(X, T, up):
    J = lambda v: np.array([v[0], v[2], -v[1]]); o = []; ant = None
    for x, t, u in zip(X, T, up): z, y = J(t), J(u); q = quat(np.stack([np.cross(y, z), y, z], 1)); q = -q if ant is not None and q @ ant < 0 else q; ant = q; o.append([*(round(float(v), 3) for v in J(x)), *(round(float(v), 4) for v in q)])
    return o


def grava_toboga():
    X, T, up, ds = aberto(TOB); f = os.path.join(os.path.dirname(AQUI), 'toboga.json'); json.dump(dict(passo=round(ds, 6), p=lista(X, T, up)), open(f, 'w'), separators=(',', ':')); print('toboga.json', len(X), 'pontos, %.0f m' % (ds * (len(X) - 1)), 'inclinação máx %.0f' % math.degrees(math.asin(np.abs(T[:, 2]).max())))


def grava():
    X, T, up, ds, sk = caminho(); J = lambda v: np.array([v[0], v[2], -v[1]]); o = []; ant = None
    for x, t, u in zip(X, T, up): # the axes of the game: y up, z south; the train looks along its own +z
        z, y = J(t), J(u); M = np.stack([np.cross(y, z), y, z], 1); q = quat(M); q = -q if ant is not None and q @ ant < 0 else q; ant = q; p = J(x); o.append([*(round(float(v), 3) for v in p), *(round(float(v), 4) for v in q)])
    json.dump(dict(passo=round(ds, 6), estacao=round(float(sk[2]), 2), corrente=[round(float(sk[8]), 1), round(float(sk[12]), 1)], freio=round(float(sk[42]), 1), p=o), open(AQUI, 'w'), separators=(',', ':')); print('montanha.json', len(o), 'pontos', os.path.getsize(AQUI), 'bytes')


if __name__ == '__main__':
    X, T, up, ds, sk = caminho(); n = len(X); print('volta %.0f m, alto %.1f, baixo %.1f' % (n * ds, X[:, 2].max(), X[:, 2].min())); K = np.linalg.norm((np.roll(T, -1, 0) - np.roll(T, 1, 0)) / (2 * ds), axis=1); print('raio minimo %.1f em' % (1 / K.max()), X[K.argmax()].round(1), 'inclinação máx %.0f' % math.degrees(math.asin(np.abs(T[:, 2]).max())))
    # how near the way comes to itself
    m = [(1e9, 0, 0)]
    for i in range(0, n, 2):
        d = np.linalg.norm(X - X[i], axis=1); j = np.abs(((np.arange(n) - i + n // 2) % n) - n // 2) > 14; d[~j] = 1e9; k = int(d.argmin()); m.append((d[k], i, k))
    m.sort(); print('mais perto de si mesma:', [(round(float(a), 1), X[b].round(0).tolist(), X[c].round(0).tolist()) for a, b, c in m[:4]])
    # a ride, by its weight
    s, v, t, G = float(sk[2]), 0., 0., []; vm = 0
    while t < 200:
        i = int(s / ds) % n; g = -9.8 * T[i][2] - .0016 * v * v - .10; q = s % (n * ds)
        if sk[2] - 1 <= q < sk[8]: v += max(-2, min(2, 6 - v)) * .02 if v < 6 else g * .02
        elif sk[8] <= q < sk[12] and v < 5: v += min(1.5, 5 - v) * .02
        else: v = max(3., v + g * .02)
        s += v * .02; t += .02; vm = max(vm, v); k = (T[(i + 2) % n] - T[i - 2]) / (4 * ds) * v * v + np.array([0, 0, 9.8]); G.append((k @ up[i]) / 9.8)
        if s > n * ds + sk[2] - 1: break
    print('passeio %.0f s, máxima %.0f km/h, peso %.1f a %.1f g, chega a %.1f m/s' % (t, vm * 3.6, min(G), max(G), v)); '--grava' in sys.argv and grava(); '--toboga' in sys.argv and grava_toboga()
