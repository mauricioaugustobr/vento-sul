"""Everything that falls slowly: canopies with Brazilian prints, a hang glider and its ramp, the vultures that show the warm air, the target, the school and the crate that comes from the sky.
python tools/blender/voo.py names --preview | all --out assets-src/b/voo.glb"""
from props import *
from carkit import M4

T3 = lambda h, r=.8: Mat(h, r, 0, 'cloth', 2 / 255) if False else Mat(h, r)
WOODS = [Mat(c, .88) for c in ('a97c4d', '98693d', 'b48a5b', '8c6238')]


# ---- prints: colour of a point of the canopy, u from tip to tip (-1..1), v from the leading edge to the tail (0..1)
def p_br(u, v):
    x, y = u * 1.55, (v - .5) * 2.1; d = abs(x) / 1.18 + abs(y) / .86
    if x * x + y * y < .30:
        return 'f4f4ee' if abs(y + .16 - .34 * (x + .2) ** 2 * .6 + .10) < .055 else '1c3f94'
    return 'ffd21f' if d < 1 else '0f9b46'
def p_calcadao(u, v): w = .5 + .5 * math.sin(v * 9.4 + 1.15 * math.sin(u * 13.0)); return 'f3f1ea' if w > .5 else '17191c'
def p_bandeirinhas(u, v):
    k = int(v * 4); a = (u * 11 + (k % 2) * .5) % 1.; c = ('e4322b', 'ffd21f', '1f8ad8', '16a34a', 'f06ea9', 'ff8a1f'); i = int(math.floor(u * 11 + (k % 2) * .5)) + 3 * k; f = v * 4 % 1
    return c[i % 6] if f > .14 and .1 < a < .9 and f < .92 - (.34 * (1 - abs(a - .5) * 2.5) if abs(a - .5) < .4 else 0) else 'f7f1df' if f > .14 else '7a4a22'
def p_onca(u, v):
    x, y = u * 9.5, v * 5.2; best = 9
    for i in range(-1, 2):
        for j in range(-1, 2):
            gx, gy = math.floor(x) + i, math.floor(y) + j; s = math.sin(gx * 127.1 + gy * 311.7) * 43758.5; q = s - math.floor(s); s2 = math.sin(gx * 269.5 + gy * 183.3) * 43758.5; q2 = s2 - math.floor(s2); best = min(best, math.hypot(x - gx - .2 - .6 * q, y - gy - .2 - .6 * q2) + .05 * math.sin(7 * math.atan2(y - gy - .5, x - gx - .5)))
    return 'b8701f' if best < .16 else '1f1712' if best < .36 else 'f2ae3c'
def p_frevo(u, v): return ('e4322b', 'ffd21f', '1f8ad8', '16a34a')[int(math.floor((u + 1) * 6)) % 4] if v > .10 else 'f7f5ee'


def velame(L, f, ar=(8.4, 3.0)):
    """Ram-air canopy with a print; origin at the harness."""
    P, b = new(8, 3, 6, air=1); nu, nv = [(66, 22), (26, 10), (8, 4)][L]; R_ = 5.2; C = [(-1.50, .02), (-1.42, .20), (-1.10, .33), (-.50, .38), (.20, .30), (.85, .17), (1.42, .03)]; cy, ch = np.array([c[0] for c in C]), np.array([c[1] for c in C]); A = np.linspace(-.80, .80, nu + 1); Y = np.linspace(-1.5, 1.42, nv + 1); mats = {}
    def pt(t, y, top): tp = 1 - .22 * (abs(t) / .8) ** 4; u = np.array([math.sin(t), 0, math.cos(t)]); h = np.interp(y, cy, ch); pf = 1 + .10 * abs(math.sin((t + .8) / 1.6 * math.pi * 11)); return np.array([math.sin(t) * R_, 0, math.cos(t) * R_ + .8]) + (0, y * tp, 0) + u * (h * pf * tp if top else .02 if y < -1.45 or y > 1.36 else -.02 * (pf - 1) * 5)
    mf = lambda i, j: mats.setdefault((c := f(((i + .5) / nu) * 2 - 1, (j + .5) / nv)), Mat(c, .82)); [b.grid(np.array([[pt(t, y, top) for y in Y] for t in A]), None, flip=not top, matfn=mf) for top in (True, False)]
    for i, fl in ((0, True), (-1, False)): b.grid(np.array([[pt(A[i], y, False) for y in Y], [pt(A[i], y, True) for y in Y]]), mats[f(-.99 if i == 0 else .99, .5)] if f(-.99 if i == 0 else .99, .5) in mats else WHITE, flip=fl)
    LN = np.linspace(-.80, .80, [19, 10, 5][L])
    for t in LN:
        s = .22 if t > 0 else -.22
        for y in ((-1.42, -.5, .85, 1.36) if L == 0 else (-1.2, .9)): b.tube([pt(t, y, False), V3(s * 1.6, y * .28, 2.05)], .0045, WHITE, 3, caps=False)
    [b.tube([(s * .352, y, 2.05), (s * .20, y * .25, 1.30)], .012, BLK, 4) for s in (1, -1) for y in (-.35, .28)]; b.tube([(-.36, 0, 2.06), (.36, 0, 2.06)], .02, BLK, 4); return P


def velame_chao(L):
    """The canopy after the landing: a heap of cloth."""
    P, b = new(6, 4, .6); n, m = [(46, 30), (22, 14), (8, 6)][L]; g = np.random.default_rng(4); K = [(g.uniform(1.2, 4.5), g.uniform(1.2, 4.5), g.uniform(0, 6.3), g.uniform(.03, .10)) for _ in range(9)]; X, Y = np.linspace(-1, 1, n), np.linspace(-1, 1, m)
    H = lambda x, y: max(.012, (1 - abs(x) ** 3) * (1 - abs(y) ** 3) * (.10 + sum(a * abs(math.sin(p * x * 1.7 + q * y * 1.3 + f)) for p, q, f, a in K) * .8)); b.grid(np.array([[((x * 2.7 + .22 * math.sin(5 * y + 1)) * (1 - .12 * y * y), (y * 1.45 + .25 * math.sin(3.4 * x)), H(x, y)) for y in Y] for x in X]), None, matfn=lambda i, j: (CLO1, CLO2)[(i * 8 // n) % 2]); return P


def asa_delta(L):
    """Hang glider: 10 m of sail on aluminium tubes; origin at the hips of the pilot, who lies in the harness."""
    P, b = new(10, 4, 2, air=1); Z = 1.22; nose, tipL = np.array([0, -1.75, Z + .10]), lambda s: np.array([s * 4.95, .95, Z + .22]); n, m = [(28, 9), (12, 4), (5, 2)][L]
    for s in (1, -1):
        G = []
        for i in range(n + 1):
            t = i / n; le = nose + (tipL(s) - nose) * t; te = np.array([s * 4.95 * t, 1.05 + .28 * math.sin(t * math.pi) * .4 - .35 * t * (1 - t) - .0 * t, Z + .06 + .16 * t]) if t < 1 else tipL(s) + (0, .30, 0); G.append([le + (te - le) * (k / m) + (0, 0, .15 * math.sin(math.pi * (k / m) ** .7) * (1 - .75 * t)) for k in range(m + 1)])
        G = np.array(G); mf = lambda i, j: CLO2 if (j < m * .28 or i > n * .80) else CLO1; b.grid(G, None, flip=s > 0, matfn=mf); b.grid(G - (0, 0, .012), None, flip=s < 0, matfn=mf)
        if L < 2:
            b.tube([nose, tipL(s)], .032, ALU, 7 if L == 0 else 4); b.tube([(0, -.55, Z), tuple(nose + (tipL(s) - nose) * .56)], .028, ALU, 6 if L == 0 else 4)
            if L == 0: [b.tube([tuple(q + (0, 0, .008)) for q in G[int(n * k / 8)]], .008, BLK, 4) for k in range(1, 8)]
            for a in (tuple(nose + (tipL(s) - nose) * .56), tuple(nose), (0, 1.55, Z)): b.tube([(s * .62, -.62, -.12), a], .004, STEEL, 3, caps=False); b.tube([(0, -.42, Z + .95), a], .004, STEEL, 3, caps=False)
            b.tube([(0, -.55, Z), (s * .62, -.62, -.12)], .020, ALU, 6 if L == 0 else 4)
    if L < 2: b.tube([tuple(nose), (0, 1.62, Z)], .026, ALU, 6); b.tube([(0, -.42, Z), (0, -.42, Z + .95)], .020, ALU, 6); b.tube([(-.62, -.62, -.12), (.62, -.62, -.12)], .019, BLK, 7); b.tube([(0, -.25, Z), (0, -.12, .16)], .012, BLK, 4)
    # harness like a cocoon around the legs
    k = [16, 9, 5][L]; b.grid(np.array([[(math.cos(a) * r, y, .02 + math.sin(a) * r * .8) for a in np.linspace(0, 2 * math.pi, k + 1)] for y, r in ((-.28, .205), (.0, .225), (.45, .195), (.95, .145), (1.12, .07), (1.14, .0))]), CLO2); return P


def rampa_voo(L):
    """Wooden ramp over the slope, with a rail of rope and a sign. Front (-y) is the way out."""
    P, b = new(6.4, 9, 2.4); a = -.20; top = lambda y: .55 + (y + 4.4) * 0 + (y) * .20 + .25; n = [30, 14, 5][L]
    for i in range(n): y0, y1 = -4.4 + 8.8 * i / n, -4.4 + 8.8 * (i + 1) / n; b.add([(-3, y0 + .012, top(y0)), (3, y0 + .012, top(y0)), (3, y1, top(y1)), (-3, y1, top(y1))], [(0, 1, 2, 3)], WOODS[i * 7 % 4]); L == 0 and b.add([(-3, y0 + .012, top(y0) - .05), (3, y0 + .012, top(y0) - .05), (3, y0 + .012, top(y0)), (-3, y0 + .012, top(y0))], [(0, 1, 2, 3)], WOODS[1])
    for s in (1, -1):
        b.add([(s * 3, -4.4, top(-4.4)), (s * 3, 4.4, top(4.4)), (s * 3, 4.4, top(4.4) - .22), (s * 3, -4.4, top(-4.4) - .22)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], WOODS[3])
        if L < 2: [b.tube([(s * 2.8, y, -2.5), (s * 2.8, y, top(y) - .04)], .10, WOODS[1], 8 if L == 0 else 5) for y in (-4.0, -1.3, 1.5, 4.1)]; [b.tube([(s * 3.05, y, top(y) - .2), (s * 3.05, y, top(y) + 1.0)], .045, WOODS[2], 6) for y in (-.5, 1.9, 4.2)]; b.tube(catmull([(s * 3.05, 4.2, top(4.2) + .95), (s * 3.05, 3.0, top(3) + .78), (s * 3.05, 1.9, top(1.9) + .95), (s * 3.05, .7, top(.7) + .78), (s * 3.05, -.5, top(-.5) + .95)], 4 if L == 0 else 1), .018, Mat('d8b36a', .9), 5)
    b.add([(-3, -4.4, top(-4.4) - .22), (3, -4.4, top(-4.4) - .22), (3, -4.4, top(-4.4)), (-3, -4.4, top(-4.4))], [(0, 1, 2, 3)], WOODS[2]); b.add([(-2.9, -4.39, top(-4.4) + .004), (2.9, -4.39, top(-4.4) + .004), (2.9, -4.05, top(-4.05) + .004), (-2.9, -4.05, top(-4.05) + .004)], [(0, 1, 2, 3)], Mat('e4322b', .8))
    if L < 2:
        [b.tube([(x, 5.0, 0), (x, 5.0, 2.9)], .05, WOODS[1], 6) for x in (3.5, 5.3)]; b.box((4.4, 5.0, 2.35), (2.0, .05, 1.0), Mat('f4efe2', .7), .01 if L == 0 else 0); M = lambda z: mv(4.4, 4.97, z) @ RX
        if L == 0: [text(b, t, h, Mat(c, .6), M(z), w=1.8) for t, h, c, z in (('RAMPA DA CANDEIA', .16, '17365c', 2.68), ('VOO LIVRE', .22, 'e4322b', 2.38), ('correr, pular, não olhar pra baixo', .075, '24343b', 2.10), ('siga os urubus', .095, '16834a', 1.95))]
    P.solid(0, 0, -2.5, 6.0, 8.8, 2.5 + .55 - .62); return P


def urubu(L):
    """Black vulture on the wing: fingers spread at the tips."""
    P, b = new(1.6, .7, .3, air=1); K = Mat('1c1a19', .8); K2 = Mat('4a4643', .8); n = [10, 6, 3][L]; b.revolve([(.0, -.30), (.035, -.27), (.075, -.12), (.085, .02), (.06, .17), (.025, .27), (.0, .30)], K, [10, 6, 4][L], 'y'); b.sphere((0, -.33, .02), .038, Mat('6d5a55', .7), 5, 7) if L < 2 else None
    for s in (1, -1):
        X = np.linspace(.05, .62, n); G = np.array([[(s * x, -.13 + .05 * math.sin(x * 4) + (.30 - .10 * x) * k, .03 + .20 * x ** 1.3 - .012 * k) for k in (0, .5, 1)] for x in X]); b.grid(G, None, flip=s > 0, matfn=lambda i, j: K if j == 0 else K2); b.grid(G - (0, 0, .006), K, flip=s < 0)
        for i in range(6 if L == 0 else 3 if L == 1 else 1): a = -.35 + i * (.19 if L == 0 else .38); d = np.array([s * math.cos(a), math.sin(a), .22]); o = np.array([s * .60, -.10 + .045 * i * (1 if L == 0 else 2), .125]); w = np.array([-math.sin(a) * s, math.cos(a), 0]) * .018 * (1 if L == 0 else 2.2); b.add([o - w, o + d * .22 - w * .5, o + d * .22 + w * .5, o + w], [(0, 1, 2, 3), (3, 2, 1, 0)], K2)
    b.add([(-.035, .22, .0), (.035, .22, .0), (.11, .44, .0), (-.11, .44, .0)], [(0, 1, 2, 3), (3, 2, 1, 0)], K); return P


def alvo(L):
    """Landing target: painted canvas, eight metres across, held down by sandbags."""
    P, b = new(16, 16, .1); n = [48, 24, 12][L]; R_ = [(0, .55, 'ffd21f'), (.55, 2.0, 'e4322b'), (2.0, 4.0, 'f7f5ee'), (4.0, 6.0, 'e4322b'), (6.0, 7.8, 'f7f5ee')]
    for r0, r1, c in R_: b.grid(np.array([[(math.cos(a) * r, math.sin(a) * r, .035 + (.006 * math.sin(a * 9 + r) if L == 0 else 0)) for a in np.linspace(0, 2 * math.pi, n + 1)] for r in (max(r0, .001), r1)]), Mat(c, .85), flip=True)
    if L < 2: [b.box((math.cos(a) * 7.7, math.sin(a) * 7.7, .10), (.5, .28, .16), Mat('c2a878', .95), .05, 2) for a in np.linspace(0, 2 * math.pi, 9)[:-1]]
    return P


def escola_salto(L):
    """Tent of the jumping school: counter, banner, canopies hung up to dry, a table for folding."""
    P, b = new(7, 5, 4.4); BL, LAR = Mat('1f8ad8', .7), Mat('ff7a1a', .7); F_ = Mat('f7f5ee', .75); p = [(-3.2, -2), (3.2, -2), (-3.2, 2), (3.2, 2)]
    [b.tube([(x, y, 0), (x, y, 2.55)], .045, GALV, 8 if L == 0 else 4) for x, y in p]; n = 8 if L < 2 else 2; A = np.linspace(-3.35, 3.35, n + 1)
    for i in range(n): m = LAR if i % 2 else F_; b.add([(A[i], -2.15, 2.5), (A[i + 1], -2.15, 2.5), (A[i + 1], 0, 3.55), (A[i], 0, 3.55)], [(0, 1, 2, 3), (3, 2, 1, 0)], m); b.add([(A[i], 0, 3.55), (A[i + 1], 0, 3.55), (A[i + 1], 2.15, 2.5), (A[i], 2.15, 2.5)], [(0, 1, 2, 3), (3, 2, 1, 0)], m); b.add([(A[i], -2.16, 2.5), (A[i + 1], -2.16, 2.5), ((A[i] * .2 + A[i + 1] * .8), -2.17, 2.18), ((A[i] * .8 + A[i + 1] * .2), -2.17, 2.18)], [(3, 2, 1, 0), (0, 1, 2, 3)], m)
    if L < 2:
        b.box((-1.5, -1.55, .52), (2.9, .6, 1.04), BL, .02, 1); b.box((-1.5, -1.55, 1.06), (3.1, .72, .05), WOODS[2], .01, 1); b.box((2.0, .2, .40), (2.0, 2.9, .06), WOODS[0], .01, 1); [b.tube([(x, y, 0), (x, y, .4)], .03, GALV, 5) for x in (1.15, 2.85) for y in (-1.1, 1.5)]
        g = np.random.default_rng(2)
        for i in range(3): x = 1.5 + .42 * i; b.box((x, .1 + .2 * i, .52), (.36, .52, .17), (CLO1, LAR, BL)[i], .05, 2)
        # canopies on a line at the back
        for k, (c1, c2) in enumerate((('e4322b', 'ffd21f'), ('0f9b46', 'ffd21f'), ('1f8ad8', 'f7f5ee'))): X = np.linspace(-3.0 + 2.0 * k, -1.1 + 2.0 * k, 15 if L == 0 else 5); b.grid(np.array([[(x, 1.9 + .10 * math.sin(x * 9 + z), z) for z in (2.42, 1.6, .5 + .12 * math.sin(x * 6))] for x in X]), None, matfn=lambda i, j, c1=c1, c2=c2: Mat(c1 if i % 4 < 2 else c2, .85)); b.grid(np.array([[(x, 1.91 + .10 * math.sin(x * 9 + z), z) for z in (2.42, 1.6, .5 + .12 * math.sin(x * 6))] for x in X]), None, flip=True, matfn=lambda i, j, c1=c1, c2=c2: Mat(c1 if i % 4 < 2 else c2, .85))
        b.box((0, -2.2, 3.55), (6.2, .06, 1.0), Mat('17365c', .6), .01, 1); [b.tube([(s * 2.8, -2.18, 2.5), (s * 2.8, -2.18, 3.2)], .03, GALV, 5) for s in (1, -1)]
        if L == 0: M = lambda z, x=0, y=-2.235: mv(x, y, z) @ RX; [text(b, t, h, Mat(c, .55), M(z), f=f, w=w) for t, h, c, z, f, w in (('ESCOLA CAI-CAI', .40, 'ffd21f', 3.70, 'barlow-condensed-latin-700', 5.4), ('paraquedismo desde que caí a primeira vez', .13, 'f7f5ee', 3.24, 'barlow-condensed-latin-700', 5.4))]; text(b, 'A 1ª QUEDA É DE GRAÇA', .15, Mat('f7f5ee', .6), mv(-1.5, -1.858, .66) @ RX, w=2.5); text(b, 'a segunda já é aula', .10, Mat('ffd21f', .6), mv(-1.5, -1.858, .42) @ RX, w=1.7)
    P.solid(-1.5, -1.55, 0, 3.0, .7, 1.08); P.solid(2, .2, 0, 2.0, 2.9, .6); [P.solid(x, y, 0, .12, .12, 2.5) for x, y in p]; return P


def caixa_ceu(L):
    """Wooden crate with straps that arrives by air."""
    P, b = new(1.2, 1.2, 1.1); h = 1.1; b.box((0, 0, h / 2), (1.12, 1.12, h - .04), WOODS[3])
    if L < 2:
        for M in [np.eye(4)] + [mv(rz=90 * k) for k in (1, 2, 3)]:
            q = Builder(); [q.box((0, -.575, .10 + .18 * k), (1.14, .03, .165), WOODS[k * 3 % 4], .006 if L == 0 else 0) for k in range(6)]; [q.box((s * .50, -.60, h / 2), (.13, .03, h), WOODS[1], .006 if L == 0 else 0) for s in (1, -1)]; q.box((.0, -.603, h / 2), (.055, .02, h + .02), LAR_, 0); b.merge(q, M)
        [b.box((x, 0, h + .005), (.17, 1.18, .03), WOODS[i % 4], .005 if L == 0 else 0) for i, x in enumerate(np.linspace(-.5, .5, 6))]; b.box((0, 0, h + .025), (.055, 1.22, .02), LAR_); b.box((0, 0, h + .027), (1.22, .055, .02), LAR_)
        if L == 0:
            for k in range(4): text(b, 'CUIDADO', .12, BLK, mv(rz=90 * k) @ mv(.24, -.596, .82) @ RX, w=.40); text(b, 'JÁ CAIU', .12, Mat('c3141c', .6), mv(rz=90 * k) @ mv(.24, -.596, .64) @ RX, w=.40); text(b, 'ENTREGA AÉREA', .06, BLK, mv(rz=90 * k) @ mv(-.24, -.596, .30) @ RX, w=.40)
    P.solid(0, 0, 0, 1.16, 1.16, h); return P


LAR_ = Mat('ff7a1a', .75)
VOO = dict(velame_br=lambda L: velame(L, p_br), velame_calcadao=lambda L: velame(L, p_calcadao), velame_bandeirinhas=lambda L: velame(L, p_bandeirinhas), velame_onca=lambda L: velame(L, p_onca), velame_frevo=lambda L: velame(L, p_frevo), velame_chao=velame_chao, asa_delta=asa_delta, rampa_voo=rampa_voo, urubu=urubu, alvo=alvo, escola_salto=escola_salto, caixa_ceu=caixa_ceu)
if __name__ == '__main__': run(VOO)
