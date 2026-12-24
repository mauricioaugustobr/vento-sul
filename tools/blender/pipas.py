"""Kites of tissue paper on bamboo, each with its own drawing, and the reel that holds the line.
Run: python pipas.py all --out ../../assets-src/b/pipas.glb        (origin: where the spars cross; the face looks to -Y)"""
from arch import *
from builds import rrect
import math, sys
from props import run, grain, new

PA = Mat('ffffff', .82, 0, 'paint'); PB = Mat('ffffff', .82, 0, 'paint2'); BRA = Mat('f4f1e8', .84); PRE = Mat('1d1b1c', .82); VER = Mat('c5281f', .82); AMA = Mat('f2b822', .82); AZU = Mat('1c4f9c', .82); MAR = Mat('6b3f20', .82)
N = lambda L, *a: a[L]
BAMBU = grain('c79f62', 'z'); LINHA = Mat('efece2', .9)
LOS = np.array([(0, .52), (-.42, .10), (0, -.53), (.42, .10)]); RAIA = np.array([(0, .40), (-.41, 0), (0, -.42), (.41, 0)]); HEX = np.array([(math.cos(a) * .44, math.sin(a) * .44) for a in np.radians([90, 150, 210, 270, 330, 30])]); PAP = np.array([(-.30, .44), (-.37, .02), (-.20, -.40), (0, -.50), (.20, -.40), (.37, .02), (.30, .44)])
bojo = lambda x, z: .070 * (abs(x) / .42) ** 1.6 + .012 * (z / .5) ** 2


def corta(p, a, n):
    """Keeps the part of a convex polygon on the inner side of a line through a with normal n."""
    o = []; p = [np.array(q, float) for q in p]
    for i in range(len(p)):
        u, v = p[i], p[(i + 1) % len(p)]; du, dv = np.dot(u - a, n), np.dot(v - a, n)
        if du >= -1e-9: o.append(u)
        if (du > 1e-9 and dv < -1e-9) or (du < -1e-9 and dv > 1e-9): o.append(u + (v - u) * du / (du - dv))
    return o
def dentro(p, C):
    """Clips a convex polygon to a convex outline given in either direction."""
    c = C.mean(0)
    for i in range(len(C)):
        a, e = C[i], C[(i + 1) % len(C)] - C[i]; n = np.array([-e[1], e[0]]); n = n if np.dot(c - a, n) > 0 else -n; p = corta(p, a, n)
        if len(p) < 3: return []
    return p
def folha(b, p, m, C=None):
    """One piece of paper, seen from both sides and folded along the spine."""
    p = dentro(p, C) if C is not None else [np.array(q, float) for q in p]
    for s in (1, -1):
        q = corta(p, np.zeros(2), np.array([s, 0.])) if len(p) > 2 else []; A = 0 if len(q) < 3 else abs(sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))) / 2
        if A < 2e-6: continue
        for f in (False, True): b.poly([(x, bojo(x, z), z) for x, z in q], m, flip=f)
def raio(C, c, a):
    """Distance from a point inside a convex outline to its edge in a direction."""
    d = np.array([math.cos(a), math.sin(a)]); best = 9.
    for i in range(len(C)):
        p, e = C[i] - c, C[(i + 1) % len(C)] - C[i]; k = d[0] * e[1] - d[1] * e[0]
        if abs(k) < 1e-9: continue
        t = (p[0] * e[1] - p[1] * e[0]) / k; u = (p[0] * d[1] - p[1] * d[0]) / k
        if t > 1e-6 and -1e-6 <= u <= 1 + 1e-6: best = min(best, t)
    return best
def roda(b, C, c, r, mi, mo, n=40, extra=()):
    """A shape around a centre inside an outline: r(angle) is its edge; the paper around it fits exactly, so nothing flickers."""
    c = np.array(c, float); A = sorted({round(x % (2 * math.pi), 6) for x in list(np.linspace(0, 2 * math.pi, n, endpoint=False)) + [math.atan2(*(q - c)[::-1]) for q in C] + list(extra)}); D = [np.array([math.cos(a), math.sin(a)]) for a in A]; R = [raio(C, c, a) for a in A]; I = [min(r(a), q) for a, q in zip(A, R)]
    for i in range(len(A)):
        j = (i + 1) % len(A); folha(b, [c, c + D[i] * I[i], c + D[j] * I[j]], mi)
        if R[i] - I[i] > 1e-4 or R[j] - I[j] > 1e-4: folha(b, [c + D[i] * I[i], c + D[i] * R[i], c + D[j] * R[j], c + D[j] * I[j]], mo)
def armacao(b, C, L, cruz=.10, varas=None):
    if L > 1: return
    z0, z1 = C[:, 1].min(), C[:, 1].max(); y = lambda x, z: bojo(x, z) + .006
    for (ax, az), (bx_, bz) in varas or (((0, z0), (0, z1)),): b.tube([(ax + (bx_ - ax) * t, y(ax + (bx_ - ax) * t, az + (bz - az) * t), az + (bz - az) * t) for t in np.linspace(0, 1, 9)], .0042, BAMBU, 5 if L == 0 else 3)
    if varas is None: W = raio(C, np.array([0, cruz]), 0); a = np.linspace(-1, 1, 11 if L == 0 else 7); b.tube([(q * W, y(q * W, cruz), cruz) for q in a], .0038, BAMBU, 5 if L == 0 else 3)
    if L == 0:
        for i in range(len(C)): p, q = C[i], C[(i + 1) % len(C)]; b.tube([(p[0] + (q[0] - p[0]) * t, bojo(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t), p[1] + (q[1] - p[1]) * t) for t in np.linspace(0, 1, 5)], .0022, LINHA, 3, caps=False)
        b.tube([(0, 0, .30), (0, -.16, .10), (0, .0, -.22)], .0014, LINHA, 3, caps=False); b.sphere((0, -.16, .10), .005, LINHA, 5, 6)
def simples(b, C, ma, mb):
    c = np.array([0, .04]); n = len(C); [folha(b, [c, C[i], C[(i + 1) % n]], ma if i % 2 else mb) for i in range(n)]
def pipa(C, desenho, ma=PA, mb=PB, **k):
    def f(L):
        P, b = new(.86, .12, 1.06, air=1, tol=.0003); simples(b, C, ma, mb) if L == 2 else desenho(b, C, L); armacao(b, C, L, **k); return P
    return f
retang = lambda x0, z0, x1, z1: [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def meia(b, C, L): [folha(b, retang(*(s * np.array([0, 0]) if 0 else ((-1, -1, 0, 1) if s < 0 else (0, -1, 1, 1)))), m, C) for s, m in ((-1, PA), (1, PB))]
def cruzada(b, C, L): z = .10; [folha(b, retang(*q), m, C) for q, m in (((-1, z, 0, 1), PA), ((0, z, 1, 1), PB), ((-1, -1, 0, z), PB), ((0, -1, 1, z), PA))]
def faixas(b, C, L):
    n = np.array([.55, .835]); t = np.array([-n[1], n[0]]); e = [-9, -.30, -.20, -.02, .12, .30, 9]
    for i, m in enumerate((PA, BRA, PB, AMA, PB, PA)): folha(b, [n * e[i] + t * 2, n * e[i + 1] + t * 2, n * e[i + 1] - t * 2, n * e[i] - t * 2], m, C)
def xadrez(b, C, L): d = .14; [folha(b, retang(i * d, .10 + j * d, (i + 1) * d, .10 + (j + 1) * d), PA if (i + j) % 2 else PB, C) for i in range(-4, 4) for j in range(-6, 5)]
def alvo(b, C, L):
    c = np.array([0, .06])
    for k, (r0, r1, m) in enumerate(((0, .26, PB), (.26, .50, BRA), (.50, .76, PA), (.76, 1, PB))):
        for i in range(len(C)): p, q = C[i] - c, C[(i + 1) % len(C)] - c; folha(b, [c + p * r0, c + p * r1, c + q * r1, c + q * r0] if r0 else [c, c + p * r1, c + q * r1], m)
def estrela(b, C, L):
    def r(a): k = ((a - math.pi / 2) % (2 * math.pi / 5)) / (2 * math.pi / 5); k = min(k, 1 - k) * 2; R0, R1 = .245, .098; w = math.pi / 5; return R0 * R1 * math.sin(w) / (R1 * math.sin(w * k) * 0 + R0 * math.sin(w * k) + R1 * math.sin(w * (1 - k)))
    roda(b, C, (0, .08), r, PB, PA, 40, [math.pi / 2 + i * math.pi / 5 for i in range(10)])
def calcadao(b, C, L):
    n = 22 if L == 0 else 12; X = np.linspace(-.44, .44, n + 1); f = lambda k, x: -.62 + k * .125 + .036 * math.sin(x * 15.5)
    for k in range(10):
        for i in range(n): folha(b, [(X[i], f(k, X[i])), (X[i + 1], f(k, X[i + 1])), (X[i + 1], f(k + 1, X[i + 1])), (X[i], f(k + 1, X[i]))], PA if k % 2 else BRA, C)
def sol(b, C, L):
    c = np.array([0, .08]); n = 20
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; d0, d1 = (np.array([math.cos(a), math.sin(a)]) for a in (a0, a1)); folha(b, [c, c + d0 * .135, c + d1 * .135], AMA); folha(b, [c + d0 * .135, c + d0 * 2, c + d1 * 2, c + d1 * .135], PA if i % 2 else PB, C)
def coracao(b, C, L):
    P = [np.array([.0132 * 16 * math.sin(t) ** 3, .0132 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))]) for t in np.linspace(0, 2 * math.pi, 73)[:-1]]; A = [(math.atan2(p[1], p[0]) % (2 * math.pi), np.hypot(*p)) for p in P]; A.sort(); xs = [a for a, _ in A]; ys = [q for _, q in A]; roda(b, C, (0, .07), lambda a: float(np.interp(a, xs, ys, period=2 * math.pi)), PB, PA, 56)
def borda(b, C, L):
    c = np.array([0, 0.]); [(folha(b, [c, C[i] * .74, C[(i + 1) % 4] * .74], PA), folha(b, [C[i] * .74, C[i], C[(i + 1) % 4], C[(i + 1) % 4] * .74], PB)) for i in range(4)]
def olho(b, C, L):
    c = np.zeros(2); n = 40; A = np.linspace(0, 2 * math.pi, n, endpoint=False); D = [np.array([math.cos(a), math.sin(a)]) for a in A]
    for r0, r1, m in ((0, .055, PRE), (.055, .10, Mat('4aa3d8', .8)), (.10, .165, BRA), (.165, .235, AZU)):
        for i in range(n): j = (i + 1) % n; folha(b, [D[i] * r0, D[i] * r1, D[j] * r1, D[j] * r0] if r0 else [c, D[i] * r1, D[j] * r1], m)
    roda_fora(b, C, .235, PA, n)
def roda_fora(b, C, r, m, n):
    A = sorted({round(x % (2 * math.pi), 6) for x in list(np.linspace(0, 2 * math.pi, n, endpoint=False)) + [math.atan2(q[1], q[0]) for q in C]}); D = [np.array([math.cos(a), math.sin(a)]) for a in A]; [folha(b, [D[i] * r, D[i] * raio(C, np.zeros(2), A[i]), D[(i + 1) % len(A)] * raio(C, np.zeros(2), A[(i + 1) % len(A)]), D[(i + 1) % len(A)] * r], m) for i in range(len(A))]
def gomos(b, C, L):
    c = np.zeros(2)
    for i in range(6): p, q = C[i], C[(i + 1) % 6]; m = (p + q) / 2; folha(b, [c, p * .55, m * .55], PA); folha(b, [c, m * .55, q * .55], PB); folha(b, [p * .55, p, m, m * .55], PB); folha(b, [m * .55, m, q, q * .55], PA)
def onca(b, C, L):
    rng = np.random.default_rng(5); d = .145
    for i in range(-4, 4):
        for j in range(-5, 5):
            o = np.array([(i + .5) * d + (.5 * d if j % 2 else 0), .06 + (j + .5) * d]); q = dentro(retang(o[0] - d / 2, o[1] - d / 2, o[0] + d / 2, o[1] + d / 2), C)
            if len(q) < 3: continue
            Q = np.array(q); c = Q.mean(0); s = min(1, min(raio(Q, c, a) for a in np.linspace(0, 6.283, 12)) / .068); k = rng.uniform(0, 6.283, 3); rr = lambda a, s=s, k=k: s * (.044 + .007 * math.sin(3 * a + k[0]) + .004 * math.sin(5 * a + k[1]))
            n = 12 if L == 0 else 7; A = sorted({round(x % (2 * math.pi), 6) for x in list(np.linspace(0, 2 * math.pi, n, endpoint=False)) + [math.atan2(*(w - c)[::-1]) for w in Q]}); D = [np.array([math.cos(a), math.sin(a)]) for a in A]
            for x in range(len(A)): y = (x + 1) % len(A); u, v = rr(A[x]), rr(A[y]); folha(b, [c, c + D[x] * u * .52, c + D[y] * v * .52], PB); folha(b, [c + D[x] * u * .52, c + D[x] * u, c + D[y] * v, c + D[y] * v * .52], PRE); folha(b, [c + D[x] * u, c + D[x] * raio(Q, c, A[x]), c + D[y] * raio(Q, c, A[y]), c + D[y] * v], PA)
def carranca(b, C, L):
    """Figurehead of the São Francisco river boats: it scares bad luck away."""
    faixa = lambda z0, z1, m: folha(b, retang(-1, z0, 1, z1), m, C); faixa(.27, 1, PB); faixa(-.13, -.10, PRE); faixa(-1, -.30, PA); faixa(-.30, -.27, PRE)
    for i in range(12): x = -.36 + i * .06; folha(b, [(x, -.10 if 0 else -.13), (x + .06, -.13), (x + .03, -.20)], BRA, C); folha(b, [(x, -.13), (x + .03, -.20), (x, -.27), (x - .03, -.20)] if 0 else [(x + .03, -.20), (x + .06, -.27), (x, -.27)], BRA, C); folha(b, [(x + .03, -.20), (x + .06, -.13), (x + .09, -.20), (x + .06, -.27)], VER, C)
    folha(b, [(-.36, -.13), (-.33, -.20), (-.36, -.27), (-.39, -.20)], VER, C)
    for s in (1, -1):
        cel = dentro(retang(*((0, -.10, 1, .27) if s > 0 else (-1, -.10, 0, .27))), C); Q = np.array(cel); c = np.array([s * .165, .10]); n = 28; A = sorted({round(x % (2 * math.pi), 6) for x in list(np.linspace(0, 2 * math.pi, n, endpoint=False)) + [math.atan2(*(w - c)[::-1]) for w in Q]}); D = [np.array([math.cos(a), math.sin(a)]) for a in A]; m = len(A)
        for x in range(m):
            y = (x + 1) % m
            for r0, r1, mm in ((0, .032, PRE), (.032, .064, AMA), (.064, .098, BRA), (.098, .118, PRE)): folha(b, [c + D[x] * r0, c + D[x] * r1, c + D[y] * r1, c + D[y] * r0] if r0 else [c, c + D[x] * r1, c + D[y] * r1], mm)
            folha(b, [c + D[x] * .118, c + D[x] * raio(Q, c, A[x]), c + D[y] * raio(Q, c, A[y]), c + D[y] * .118], PA)


def carretilha(L):
    """Wooden reel with a hundred metres of clean cotton line; origin in the right hand."""
    P, b = new(.18, .18, .32); W = grain('b98352', 'z'); W2 = Mat('a8733f', .55); n = N(L, 28, 14, 8)
    eixo = lambda p: [(r, z) for z, r in p]; b.revolve(eixo([(-.075, 0), (-.075, .0125), (-.070, .0150), (.055, .0140), (.062, .0110), (.172, .0110), (.178, .0090), (.178, 0)]), W, N(L, 14, 8, 5), 'z')
    for z in (.066, .152): b.revolve(eixo([(z, .012), (z - .001, .076), (z + .003, .081), (z + .009, .081), (z + .013, .076), (z + .012, .012)]), W2, n, 'z')
    m = N(L, 15, 5, 2); prof = [(.079, .012)] + [(.079 + .073 * i / m, .058 + (.0022 if i % 2 else 0) + .004 * math.sin(i * 1.7)) for i in range(m + 1)] + [(.152, .012)]; b.revolve(eixo(prof), LINHA, n, 'z')
    if L == 0: b.tube([(.058, 0, .110), (.064, -.03, .118), (.052, -.09, .135)], .0012, LINHA, 3, caps=False)
    return P


HV = [((HEX[i][0], HEX[i][1]), (HEX[(i + 3) % 6][0], HEX[(i + 3) % 6][1])) for i in range(3)]
REG = dict(pp_meia=pipa(LOS, meia), pp_cruz=pipa(LOS, cruzada), pp_faixa=pipa(LOS, faixas), pp_xadrez=pipa(LOS, xadrez), pp_alvo=pipa(LOS, alvo), pp_estrela=pipa(LOS, estrela), pp_calcada=pipa(LOS, calcadao), pp_sol=pipa(LOS, sol), pp_coracao=pipa(LOS, coracao), pp_onca=pipa(LOS, onca), pp_raia=pipa(RAIA, borda, cruz=0), pp_olho=pipa(RAIA, olho, cruz=0), pp_gomos=pipa(HEX, gomos, varas=HV), pp_carranca=pipa(PAP, carranca, cruz=.30), carretilha=carretilha)
if __name__ == '__main__': run(REG)
