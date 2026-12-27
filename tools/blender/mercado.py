"""Supermercados Guanabelo, the great cheap supermarket of the north side of Guanabela, open to visitors: a blue front with letters one can read from the avenue, seven tills with their belts, five rows of shelves full of goods,
fruit on sloping stands, a butcher, a baker, cold cases, piles of the offers of the day and yellow posters painted by hand; its car park, the tall sign by the street and the trolleys people fight for on the birthday of the house."""
from comum import *
import arch, feira as Fe
from arch import Face
from bebida import letras, plano, FONTES
import bpy
from props import mv

TAU = 2 * math.pi; AZG = Mat('083d81', .38); AZG2 = Mat('1c5cb0', .42); AMG = Mat('ffe100', .42); AMG2 = Mat('f5b700', .42); VMG = Mat('d8071f', .40); BRG = Mat('f4f3ee', .6); BRG2 = Mat('e2e3df', .75); CIN = Mat('b4b8bb', .5); CIN2 = Mat('7d8286', .6); INOX = Mat('c8ccd0', .28, .85); PRT = Mat('1d1f22', .5); ASF = Mat('4a4d50', .95); TINTA_ = Mat('efeee8', .8); LUZ = Mat('fff8e6', .3, 0, 'lamp'); LAM = Mat('ffe200', .42, 0, 'sign'); LAM2 = Mat('f5b700', .42, 0, 'sign'); LVM = Mat('dc0a22', .40, 0, 'sign'); LBR = Mat('fbfaf5', .42, 0, 'sign'); GEL = Mat('d6e8ee', .12); MAD_ = Mat('a8743e', .7); PALETE = Mat('b98d56', .85); OURO_ = Mat('d9a63a', .32, .85)
W, D, H, Z0, HI = 52., 33., 9.4, .16, 5.3; ENT, SAI = (4., 10.), (38., 44.)


def _texto(txt, fonte, res=2, off=0.):
    """Letters one unit high, centred, drawn fatter by `off` all round when asked: the white edge behind the red ones."""
    V, T = letras(txt, fonte, res)
    if not off: return V, T
    k = (txt, fonte, res, off)
    if k in _G: return _G[k]
    def mede(o_):
        c = bpy.data.curves.new('t', 'FONT'); c.body = txt; c.font = bpy.data.fonts.load(os.path.join(FONTES, fonte + '.ttf'), check_existing=True); c.resolution_u = res; c.fill_mode = 'FRONT'; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.offset = o_; o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); m.calc_loop_triangles(); r = np.array([v.co[:2] for v in m.vertices]), [tuple(q.vertices) for q in m.loop_triangles]; e.to_mesh_clear(); bpy.data.objects.remove(o); return r
    A, _ = mede(0.); lo, hi = A.min(0), A.max(0); h = hi[1] - lo[1]; V, T = mede(off * h); V = (V - (lo + hi) / 2) / h; T = [q if (V[q[1]] - V[q[0]])[0] * (V[q[2]] - V[q[0]])[1] - (V[q[1]] - V[q[0]])[1] * (V[q[2]] - V[q[0]])[0] > 0 else (q[0], q[2], q[1]) for q in T]; _G[k] = (V, T); return _G[k]
_G = {}


def relevo(b, txt, fonte, F, x, z, alt, m, lado, d0, d1, larg=None, res=2, off=0., rot=0., leque=0., cai=0.):
    """Letters cut from a thick plate. rot: degrees; leque: taller to the left, lower to the right, as if one stood by the first letter; cai: slant."""
    B_, _ = letras(txt, fonte, res); V, T = _texto(txt, fonte, res, off); w = B_[:, 0].max() - B_[:, 0].min(); k = alt if larg is None else min(alt, larg / w); n = len(V); a = math.radians(rot); U = V.copy(); U[:, 1] *= 1 + leque * (.5 - (V[:, 0] - B_[:, 0].min()) / w) * 2; U[:, 0] += cai * U[:, 1]; U = np.c_[U[:, 0] * math.cos(a) - U[:, 1] * math.sin(a), U[:, 0] * math.sin(a) + U[:, 1] * math.cos(a)] * k
    q = lambda d: [F.p(x + p[0], z + p[1], d) for p in U]; b.add(q(d1), T, m)
    if d1 - d0 > .004: E = {(t[i], t[(i + 1) % 3]) for t in T for i in range(3)}; b.add(q(d0) + q(d1), [(i, j, n + j, n + i) for i, j in E if (j, i) not in E], lado)
    return w * k


def marca(b, F, x, z, w, d, L, alto=True, luz=True):
    """The sign of the house in the colours of the real one: a yellow triangle standing on its tip, the name across it in thick red letters with black sides and a white edge, `supermercados` in black, and the promise by hand in white.
    (x, z) is the lower left corner of a frame w wide; the triangle is .52 w high. alto: a plate that stands off the wall and has a back."""
    R = [(.0, .52), (1., .355), (.635, .0)]; c = np.mean(R, 0); n = (4, 2, 1)[L]
    def tri(k, r): # corners a little rounded
        P_ = [c + (np.array(p) - c) * k for p in R]; o = []
        for i in range(3):
            p, a, e = P_[i], P_[i - 1], P_[(i + 1) % 3]; u, v = (a - p) / np.linalg.norm(a - p), (e - p) / np.linalg.norm(e - p); o += [p + (u * (1 - t) ** 2 + v * t ** 2) * r for t in np.linspace(0, 1, n + 1)]
        return [(x + w * p[0], z + w * p[1]) for p in o[::-1]]
    f = lambda A, e, m: b.poly([F.p(u, v, e) for u, v in A], m); Y1, Y2, V_, B_ = (LAM, LAM2, LVM, LBR) if luz else (AMG, AMG2, VMG, BRG); e = (.34, .14, .06)[L] if alto else .0; A = tri(1.075, .03)
    f(A, d + e, B_); f(tri(1., .02), d + e + .012, Y2); f(tri(.90, .015), d + e + .024, Y1)
    if alto: m = len(A); b.add([F.p(u, v, d) for u, v in A] + [F.p(u, v, d + e) for u, v in A], [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)] + [tuple(range(m))[::-1]], CIN)
    r = 2 if L == 0 and alto else 1 if L < 2 else 0; g = e + .024; h = .150 * w; p = dict(leque=.13, cai=.06); X, Z = x + .505 * w, z + .225 * w; L < 2 and relevo(b, 'GUANABELO', 'archivo', F, X, Z, h, B_, BRG, d + g, d + g + (.05 if alto and L == 0 else .003), None, min(r, 1), .075, **p); s = (.055, .012)[not alto]; relevo(b, 'GUANABELO', 'archivo', F, X, Z, h, V_, PRT, d + g + s, d + g + s + (.30 * h if alto and L < 2 else .003), None, r, 0., **p)
    if L < 2: relevo(b, 'SUPERMERCADOS', 'archivo', F, x + .585 * w, z + .392 * w, .050 * w, PRT, PRT, d + g, d + g + (.03 if alto and L == 0 else .003), None, 1 if L == 0 else 0, 0., -8., .06, .10)
    if L == 0: q = dict(rot=7.); alto and relevo(b, 'tudo por vocês!', 'pacifico', F, x + .60 * w, z - .012 * w, .088 * w, PRT, PRT, d + g, d + g + .003, None, 1, .085, **q); relevo(b, 'tudo por vocês!', 'pacifico', F, x + .60 * w, z - .012 * w, .088 * w, B_ if alto else PRT, BRG, d + g, d + g + (.03 if alto else .003), None, 1, 0., **q)


# ------------------------------------------------------------------ goods
_c = lambda s: [Mat(c, .5) for c in s.split()]
TIPOS = { # shape, width, height, colours of the pack, colours of the label
    'lata': ('cil', .10, .125, _c('c8322a d9a02a 2f7a3f c9ccd0 b5381f'), _c('f6efdc ffd21a f4f3ee dd2a1f')), 'pote': ('cil', .115, .17, _c('8a3a1c d8b06a 5a2a16 e8dcc0 c23a2a'), _c('ffd21a f4f3ee 1c5cb0')),
    'caixa': ('box', .20, .28, _c('1c5cb0 dd2a1f f07a1c 2f8f4a ffd21a 7a3fa0'), _c('ffffff ffd21a f6efdc dd2a1f')), 'caixinha': ('box', .15, .11, _c('e8408a 2f7fd0 ffd21a dd2a1f 1f9a5a'), _c('ffffff f6efdc')), 'pacote': ('box', .18, .21, _c('dd2a1f ffd21a 6a2f1a f07a1c 2347b8 e8408a'), _c('ffffff ffe9a0 5a2a16')),
    'saco': ('saco', .21, .27, _c('f2efe6 e9dfc4 5a2a1c 3a1f18 f4f3ee'), _c('dd2a1f 1c5cb0 ffd21a 2f8f4a')), 'sacao': ('saco', .35, .36, _c('f4f3ee f2efe6 e6ecf2 f6f0d8'), _c('dd2a1f 1c5cb0 2f8f4a f07a1c')), 'garrafa': ('gar', .092, .29, _c('2a1712 1f7a3a e0621c b8281f 3f9ad0 e9b52a'), _c('dd2a1f ffffff ffd21a')),
    'limpa': ('gar', .10, .27, _c('2f9a5a 2f7fd0 e86aa8 ffd21a 8a5ac0 f4f3ee'), _c('ffffff ffd21a 1c5cb0')), 'garrafao': ('gar', .135, .35, _c('2a1712 1f7a3a e0621c f2c23a 3f9ad0'), _c('dd2a1f ffffff ffd21a')), 'oleo': ('gar', .088, .28, _c('e9b52a f0c040'), _c('dd2a1f 1c5cb0 2f8f4a')), 'fardo': ('box', .41, .30, _c('dd2a1f 1c5cb0 ffd21a 2f8f4a'), _c('ffffff ffd21a')),
    'rolo': ('box', .30, .33, _c('f6f6f4 eef2f6'), _c('2f7fd0 e8408a 2f9a5a')), 'leite': ('box', .088, .23, _c('f6f6f4 2f7fd0 f4f3ee'), _c('1c5cb0 dd2a1f 2f9a5a'))}
TEMA = dict(mercearia=('lata', 'pote', 'oleo', 'saco', 'sacao'), massas=('caixinha', 'pacote', 'pacote', 'caixa', 'saco'), limpeza=('limpa', 'limpa', 'caixa', 'garrafao', 'rolo'), bebidas=('garrafa', 'garrafa', 'lata', 'garrafao', 'fardo'), higiene=('caixinha', 'limpa', 'caixinha', 'rolo', 'rolo'), cafe=('pote', 'pacote', 'saco', 'leite', 'sacao'))


def unidade(V, F, M, forma, o, u, n, w, h, c, r, topo=True, ponta=(True, True)):
    """One pack: o = middle of its foot on the front line, u = along the shelf, n = towards the customer. Only what one can see is built."""
    k = len(V); up = np.array((0, 0, 1.)); q = lambda a, z, d: V.append(o + u * a + up * z + n * d)
    def f(m, *i): F.append(tuple(k + j for j in i)); M.append(m)
    if forma == 'box':
        for a, z, d in ((-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, h, 0), (-w / 2, h, 0), (-w / 2, h, -.26), (w / 2, h, -.26), (-w / 2, 0, -.26), (w / 2, 0, -.26)): q(a, z, d)
        f(c, 0, 1, 2, 3); topo and f(c, 3, 2, 5, 4); ponta[0] and f(c, 6, 0, 3, 4); ponta[1] and f(c, 1, 7, 5, 2); [q(a, z, .003) for a, z in ((-w * .36, h * .26), (w * .36, h * .26), (w * .36, h * .74), (-w * .36, h * .74))]; f(r, 8, 9, 10, 11)
    elif forma == 'saco':
        for a, z, d in ((-w * .47, 0, -.02), (w * .47, 0, -.02), (w * .5, h * .42, .015), (-w * .5, h * .42, .015), (-w * .44, h * .90, -.05), (w * .44, h * .90, -.05), (-w * .47, h, -.09), (w * .47, h, -.09), (-w * .5, h * .42, -.24), (w * .5, h * .42, -.24)): q(a, z, d)
        f(c, 0, 1, 2, 3); f(c, 3, 2, 5, 4); f(c, 4, 5, 7, 6); ponta[0] and (f(c, 8, 0, 3), f(c, 8, 3, 4, 6)); ponta[1] and (f(c, 1, 9, 2), f(c, 2, 9, 7, 5)); [q(a, z, d) for a, z, d in ((-w * .34, h * .20, .004), (w * .34, h * .20, .004), (w * .36, h * .42, .019), (-w * .36, h * .42, .019), (-w * .33, h * .70, -.015), (w * .33, h * .70, -.015))]; f(r, 10, 11, 12, 13); f(r, 13, 12, 15, 14)
    else:
        A = [math.pi * (.5 - e) for e in (-.46, 0, .46)]; pr = [(0, .5, c), (h * .22, .5, r), (h * .74, .5, c), (h, .5, c)] if forma == 'cil' else [(0, .5, c), (h * .20, .5, r), (h * .52, .5, c), (h * .80, .20, r), (h, .20, r)]
        for z, e, _ in pr: [q(w * e * math.cos(a), z, w * e * math.sin(a) - w / 2) for a in A]
        for i in range(len(pr) - 1): [f(pr[i][2], 3 * i + j, 3 * i + j + 1, 3 * i + j + 4, 3 * i + j + 3) for j in range(2)]
        e = 3 * (len(pr) - 1); topo and f(CIN if forma == 'cil' else r, e, e + 1, e + 2)


def fileira(b, rg, o, u, n, comp, tipo, cheio=.97, z=0., topo=True):
    """A shelf's worth of one kind of goods: runs of the same brand, a gap here and there where somebody was quicker."""
    forma, w, h, C, R_ = TIPOS[tipo]; V, F, M = [], [], []; o, u, n = (np.asarray(q, float) for q in (o, u, n)); s = w * .6; passo = w * (1.26 if forma in ('gar', 'cil') else 1.08)
    while s < comp - w * .5:
        c, r, k = C[int(rg.integers(len(C)))], R_[int(rg.integers(len(R_)))], int(rg.integers(4, 9))
        T = rg.random(k) < cheio
        for q in range(k):
            if s > comp - w * .5: break
            if T[q]: unidade(V, F, M, forma, o + u * s + np.array((0, 0, z)) - n * float(rg.uniform(.0, .02)), u, n, w, h * float(rg.uniform(.985, 1.)), c, r, topo, (q == 0 or not T[q - 1], q == k - 1 or not T[q + 1]))
            s += passo
        s += .03
    b.add(V, F, M)


def gondola(b, P, rg, x, y0, y1, z, t0, t1):
    """Double shelf unit along the hall; t0 faces -x, t1 faces +x."""
    l = y1 - y0; yc = (y0 + y1) / 2; b.box((x, yc, z + .07), (1.0, l, .14), PRT); b.box((x, yc, z + 1.06), (.05, l, 1.9), BRG2); b.box((x, yc, z + 2.04), (.12, l, .07), AZG); ZS = (.14, .56, .97, 1.35, 1.70)
    for s, t in ((-1, t0), (1, t1)):
        n = np.array((s, 0, 0.)); u = np.array((0, s, 0.)); o = np.array((x + s * .46, y0 if s > 0 else y1, z))
        for k, zz in enumerate(ZS):
            p = .46 if k == 0 else .43; k and b.box((x + s * (.025 + p / 2), yc, z + zz - .015), (p, l, .03), BRG2, skip=()); G = Face(b, (x + s * (.028 + p), y0 if s > 0 else y1, z), (0, s, 0), 0); G.rect(0, zz - .045, l, zz + .012, AMG if k % 2 else BRG, .004); [G.rect(q, zz - .040, q + .085, zz + .007, BRG if k % 2 else VMG, .007) for q in np.arange(.35, l - .2, .82)]
            fileira(b, rg, o - n * (.0 if k == 0 else .025), u, n, l, TEMA[t][4 - k], .96, zz, zz < 1.3)
        for y in np.linspace(y0, y1, 6): b.box((x + s * .035, y, z + 1.04), (.05, .05, 1.96), CIN2)
    P.solid(x, yc, 0, 1.02, l, 2.2)


def pilha(b, rg, x, y, z, tipo, nx, ny, nz, rz=0.):
    """A block of cases on a pallet, seen from all sides."""
    forma, w, h, C, R_ = TIPOS[tipo]; w, h = max(w, .28), max(h, .24); d = .30; c, r = C[int(rg.integers(len(C)))], R_[int(rg.integers(len(R_)))]; e = Builder(); e.box((0, 0, .07), (nx * w + .1, ny * d + .1, .14), PALETE)
    for k in range(nz):
        a, q = (nx, ny) if k < nz - 1 else (max(1, nx - 1), ny)
        for i in range(a):
            for j in range(q):
                if k < nz - 1 and 0 < i < a - 1 and 0 < j < q - 1: continue
                X, Y = (i - (a - 1) / 2) * w, (j - (q - 1) / 2) * d; e.box((X, Y, .14 + h * (k + .5)), (w * .985, d * .985, h * .985), c, 0 if forma == 'box' else .035, 1, skip=() if forma != 'box' else ('bottom',)); [e.add([(X - w * .32, Y + s * (d * .4925 + .002), .14 + h * (k + .24)), (X + w * .32, Y + s * (d * .4925 + .002), .14 + h * (k + .24)), (X + w * .32, Y + s * (d * .4925 + .002), .14 + h * (k + .76)), (X - w * .32, Y + s * (d * .4925 + .002), .14 + h * (k + .76))], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], r) for s in (-1, 1) if j == (0 if s < 0 else q - 1)]
    b.merge(e, mv(x, y, z, rz)); return nx * w + .1, ny * d + .1


# ------------------------------------------------------------------ the trolley
def carrinho(b, x, y, z, a, L, cheio=0, dentro=False):
    """A wire trolley; it is pushed towards -y and its handle is one metre high."""
    e = Builder(); fio = INOX; T = [(-.17, -.50, .56), (.17, -.50, .56), (.25, .36, .50), (-.25, .36, .50)]; S = [(-.22, -.56, .92), (.22, -.56, .92), (.29, .40, 1.0), (-.29, .40, 1.0)]; L4 = lambda A, B, t: tuple(np.array(A) * (1 - t) + np.array(B) * t); m = (3, 3, 3)[L]
    if L == 0:
        for A, r in ((S, .009), (T, .007), ([L4(p, q, .5) for p, q in zip(T, S)], .004), *(() if dentro else (([L4(p, q, .25) for p, q in zip(T, S)], .004), ([L4(p, q, .75) for p, q in zip(T, S)], .004)))): [e.tube([A[i], A[(i + 1) % 4]], r, fio, m, caps=False) for i in range(4)]
        for i, n in ((1, 3), (3, 3)) if dentro else ((0, 6), (1, 10), (2, 7), (3, 10)): [e.tube([L4(T[i], T[(i + 1) % 4], t), L4(S[i], S[(i + 1) % 4], t)], .0035, fio, 3, caps=False) for t in np.linspace(0, 1, n + 1)[:-1]]
        dentro or [e.tube([L4(T[0], T[3], t), L4(T[1], T[2], t)], .0035, fio, 3, caps=False) for t in np.linspace(.08, .95, 9)]
    else: e.add(T + S, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0)] + [(4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)], Mat('aab0b5', .4, .6))
    e.tube([(-.30, .40, .99), (-.30, .52, 1.02), (.30, .52, 1.02), (.30, .40, .99)], .015, AZG if L else VMG, 6 if L == 0 else 3); [e.tube([(s * .25, .36, .50), (s * .27, .40, .30), (s * .27, .36, .13), (s * .17, -.42, .13), (s * .17, -.50, .56)], .012, fio, 5 if L == 0 else 3) for s in (-1, 1)]; L == 0 and e.box((0, -.585, .74), (.30, .008, .15), AMG, 0)
    for sx, sy in ((-.27, .36), (.27, .36), (-.17, -.42), (.17, -.42)): e.revolve([(0, -.014), (.055, -.014), (.062, 0), (.055, .014), (0, .014)] if L == 0 and not dentro else [(0, -.014), (.06, -.014), (.06, .014), (0, .014)], PRT, 5 if L or dentro else 10, 'x', (sx, sy, .062))
    if cheio:
        G = [('b', -.10, -.30, .20, .24, .26, '1c5cb0'), ('b', .11, -.34, .17, .20, .32, 'dd2a1f'), ('b', -.09, -.02, .22, .26, .20, 'f4f3ee'), ('b', .12, -.06, .18, .26, .34, 'ffd21a'), ('b', -.10, .22, .24, .20, .30, 'f07a1c'), ('b', .13, .22, .20, .20, .22, '2f8f4a')]; [e.box((u, v, .55 + h / 2), (w, d, h), Mat(c, .5), .02 if L == 0 else 0, 1) for _, u, v, w, d, h, c in G]
        if L == 0: e.sphere((-.08, -.04, .86), (.13, .17, .12), Mat('2c6b2f', .4), 8, 10); e.tube([(.06, .30, .70), (.16, .26, 1.18)], [.032, .026], Mat('d79a4a', .8), 7); [e.sphere((.10 + .05 * math.cos(i * 1.3), -.30 + .05 * math.sin(i * 1.3), .92), .035, Mat('e8871e', .5), 5, 6) for i in range(5)]
    b.merge(e, mv(x, y, z, math.degrees(a))) if (x, y, z, a) != (0, 0, 0, 0) else b.merge(e)


def carr_gb(L): P = Prefab(.62, 1.12, 1.06, seed=1); carrinho(P.b, 0, 0, 0, 0, L); P.solid(0, 0, 0, .56, 1.0, 1.0); return P
def carr_gc(L): P = Prefab(.62, 1.12, 1.24, seed=1); carrinho(P.b, 0, 0, 0, 0, L, 1); P.solid(0, 0, 0, .56, 1.0, 1.0); return P


# ------------------------------------------------------------------ the hall
FRUTA = [('laranja', 'ee8a1e', .052), ('tomate', 'd9301f', .046), ('maçã', 'b8232a', .046), ('limão', '6fa52c', .036), ('batata', 'c9a468', .048), ('cebola', 'c98a4a', .044), ('manga', 'e0a02c', .058), ('mamão', 'e8a23a', .078), ('beterraba', '6a1f3a', .044), ('pimentão', '2f8f3a', .050), ('coco', '5f8f3a', .085), ('maracujá', 'e8c23a', .046)]


def gomo(b, c, r, m, a=0.):
    """The upper half of a fruit or a roll; the rest lies hidden in the heap."""
    A = [TAU * i / 7 + a for i in range(7)]; V = [(c[0] + r[0] * k * math.cos(q), c[1] + r[1] * k * math.sin(q), c[2] + r[2] * h) for k, h in ((1., -.15), (.76, .62)) for q in A] + [(c[0], c[1], c[2] + r[2])]; b.add(V, [(i, (i + 1) % 7, 7 + (i + 1) % 7, 7 + i) for i in range(7)] + [(7 + i, 7 + (i + 1) % 7, 14) for i in range(7)], m)


def tabuleiro(b, rg, x, y, z, s, l, itens):
    """Sloping stand of fruit facing s along x: a green front, a tray for every kind, heaps."""
    u = l / len(itens); b.box((x, y, z + .36), (1.10, l, .72), Mat('2f7a45', .6)); b.add([(x + s * .60, y - l / 2, z + .70), (x + s * .60, y + l / 2, z + .70), (x - s * .56, y + l / 2, z + 1.12), (x - s * .56, y - l / 2, z + 1.12)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], MAD_); [b.add([(x + s * .60, y + e * l / 2, z), (x + s * .60, y + e * l / 2, z + .70), (x - s * .56, y + e * l / 2, z + 1.12), (x - s * .56, y + e * l / 2, z)], [(0, 1, 2, 3) if e * s < 0 else (3, 2, 1, 0)], Mat('2f7a45', .6)) for e in (-1, 1)]; b.box((x + s * .605, y, z + .72), (.03, l, .12), MAD_); b.box((x - s * .56, y, z + .56), (.02, l, 1.12), Mat('2f7a45', .6))
    for i in range(len(itens) + 1): v = y - l / 2 + u * i; b.add([(x + s * .60, v, z + .70), (x + s * .60, v, z + .80), (x - s * .56, v, z + 1.22), (x - s * .56, v, z + 1.12)], [(0, 1, 2, 3), (3, 2, 1, 0)], MAD_)
    for i, k in enumerate(itens):
        nome, c, r = FRUTA[k]; r *= 1.22; v0 = y - l / 2 + u * i; nv, nw = max(2, int((u - .04) / (2 * r * 1.15))), max(3, int(1.10 / (2 * r * 1.17)))
        for a in range(nw):
            for q in range(nv): t = (a + .5) / nw; gomo(b, (x + s * (.58 - 1.10 * t), v0 + .02 + (u - .04) * (q + .5) / nv + float(rg.uniform(-.006, .006)), z + .74 + .42 * t + r * .8 + .05 * math.sin(math.pi * t) * math.sin(math.pi * (q + .5) / nv)), (r, r * (1.25 if nome in ('mamão', 'manga', 'batata') else 1), r * .96), Fe.vary(rg, c, .10), a * 1.3 + q)


def cachos(b, x, y, z, n):
    for i in range(n): v = y + (i - (n - 1) / 2) * .30; b.tube([(x, v, z + .22), (x, v, z)], .006, PRT, 3); [b.tube([(x, v, z - .05 * t), (x + .12 * math.cos(a), v + .12 * math.sin(a), z - .11 - .05 * t), (x + .09 * math.cos(a), v + .09 * math.sin(a), z - .27 - .05 * t)], [.016, .024, .010], Mat('ecc52e', .5), 4, caps=False) for t in range(3) for a in np.arange(7) * .9 + t * .4]


def caixa_reg(b, P, x, z, k):
    """A till: belt, scale with its glass, screen on a pole, bagging end, a lamp with the number above. The clerk stands on the +x side."""
    y0, y1 = -10.3, -6.6; b.box((x, (y0 + y1) / 2, z + .43), (.82, y1 - y0, .86), AZG, .03, 1); b.box((x, (y0 + y1) / 2, z + .14), (.84, y1 - y0 + .02, .10), PRT); b.box((x, (y0 + y1) / 2, z + .70), (.835, y1 - y0 + .01, .07), AMG); b.box((x, (y0 + y1) / 2, z + .88), (.86, y1 - y0 + .04, .05), INOX, .015, 1); b.box((x - .06, -7.55, z + .912), (.56, 1.8, .02), PRT); b.box((x - .06, -8.72, z + .915), (.44, .34, .02), Mat('10181c', .08)); b.box((x - .06, -9.6, z + .912), (.62, 1.1, .02), CIN)
    b.tube([(x + .30, -8.95, z + .9), (x + .30, -8.95, z + 1.32)], .022, PRT, 6); b.box((x + .26, -8.95, z + 1.46), (.05, .36, .28), PRT, .01, 1, rot=None); b.add([(x + .288, -9.11, z + 1.34), (x + .288, -8.79, z + 1.34), (x + .288, -8.79, z + 1.57), (x + .288, -9.11, z + 1.57)], [(0, 1, 2, 3)], Mat('8fd0ff', .2, 0, 'lamp')); b.box((x + .10, -8.36, z + 1.0), (.10, .17, .05), PRT, .01, 1); b.box((x + .30, -8.4, z + .98), (.34, .40, .13), CIN2, .02, 1)
    b.tube([(x - .32, -9.0, z + .9), (x - .32, -9.0, z + 2.55)], .02, INOX, 6); b.box((x - .32, -9.0, z + 2.72), (.42, .16, .42), VMG, .03, 1); G = Face(b, (x - .53, -9.085, z + 2.5), (1, 0, 0), 0); plano(b, str(k + 1), 'archivo', G, .21, .22, .28, LUZ, .006); G = Face(b, (x - .11, -8.915, z + 2.5), (-1, 0, 0), 0); plano(b, str(k + 1), 'archivo', G, .21, .22, .28, LUZ, .006)
    b.box((x - .52, -6.9, z + .55), (.18, .5, 1.1), CIN2); [b.box((x - .52, -6.9 + .16 * i, z + .3 + .22 * j), (.20, .13, .17), Mat(('dd2a1f', 'ffd21a', '2f8f4a', 'e8408a', '6a2f1a')[(i + j * 2) % 5], .5)) for i in (-1, 0, 1) for j in range(4)]; b.box((x + .72, -8.7, z + .02), (.62, 1.3, .04), PRT); P.solid(x, (y0 + y1) / 2, 0, .86, y1 - y0, 1.02); P.solid(x - .52, -6.9, 0, .2, .5, 1.1)


def acougue(b, P, rg, x0, x1, y, z):
    """The butcher: a cold case with a slanting glass, trays of meat, ribs on hooks, white tiles behind."""
    l = x1 - x0; xc = (x0 + x1) / 2; b.box((xc, y, z + .42), (l, 1.0, .84), INOX, .02, 1); b.box((xc, y - .505, z + .30), (l, .02, .34), VMG); b.box((xc, y + .30, z + 1.30), (l, .42, .05), INOX); [b.box((x, y - .10, z + 1.06), (.03, .80, .5), INOX) for x in np.linspace(x0 + .02, x1 - .02, 6)]; b.add([(x0, y - .5, z + .84), (x1, y - .5, z + .84), (x1, y - .5, z + .86), (x0, y - .5, z + .86)], [(0, 1, 2, 3)], CIN2); n = int(l / .62)
    for i in range(n):
        x = x0 + l * (i + .5) / n; b.box((x, y - .12, z + .87), (.54, .68, .04), BRG, .0); k = i % 6
        for j in range(4):
            v = y - .36 + .17 * j; c = ('a8232a', 'c43a3a', 'b52f33', 'e0a090', '8f1d24', 'd98a80')[k]
            if k == 5: b.tube([(x - .22, v, z + .92), (x + .22, v, z + .92)], .035, Mat('b5523a', .4), 6)
            else: b.box((x, v, z + .915 + .012 * (j % 2)), (.46, .13, .06), Mat(c, .35), .025, 1); k != 3 and b.box((x, v + .055, z + .92 + .012 * (j % 2)), (.44, .03, .055), Mat('f0dccb', .5))
    yb = D / 2 - .48; b.box((xc, yb + .04, z + 1.4), (l, .06, 2.8), Mat('eef1f0', .15)); b.tube([(x0 + .4, yb - .35, z + 2.35), (x1 - .4, yb - .35, z + 2.35)], .025, INOX, 6)
    for i in range(int(l / 1.02)): # ribs, hams and strings of sausage on hooks
        x = x0 + .8 + 1.02 * i; v = yb - .35; b.tube([(x, v, z + 2.35), (x, v, z + 2.2)], .008, INOX, 4); g = i % 3
        if g == 0:
            b.box((x, v, z + 1.72), (.40, .09, .92), Mat('a82a2c', .4), .04, 2); b.box((x + .17, v - .03, z + 1.72), (.08, .10, .90), Mat('f0dccb', .5), .03, 1); [b.tube([(x - .19, v - .045, z + 1.36 + .115 * j), (x - .04, v - .062, z + 1.32 + .115 * j), (x + .15, v - .050, z + 1.35 + .115 * j)], .017, Mat('f3e4d2', .5), 5) for j in range(7)]
        elif g == 1: b.revolve([(0, -.02), (.10, .0), (.17, .14), (.185, .30), (.15, .50), (.08, .68), (.05, .80), (.045, .88), (0, .89)], Mat('c9735a', .45), 12, 'z', (x, v, z + 1.32)); b.revolve([(.190, .22), (.192, .30), (.158, .50), (.088, .68)], Mat('f0d9c2', .5), 6, 'z', (x, v - .004, z + 1.32))
        else: [b.tube([(x + .07 * e, v, z + 2.2 - .17 * j), (x + .07 * e + .03, v, z + 2.12 - .17 * j), (x + .07 * e, v, z + 2.05 - .17 * j)], [.014, .034, .014], Mat('b0432c', .4), 6) for e in (-1, 0, 1) for j in range(5)]
    P.solid(xc, y, 0, l, 1.05, 1.4)


def padaria(b, P, rg, x0, x1, y, z):
    """The baker: baskets of rolls, loaves on racks, the glowing door of the oven."""
    l = x1 - x0; xc = (x0 + x1) / 2; b.box((xc, y, z + .45), (l, .9, .9), MAD_, .02, 1); b.box((xc, y - .46, z + .45), (l - .2, .02, .6), Mat('f6ead0', .7)); b.box((xc, y, z + .92), (l + .06, 1.0, .05), Mat('eadfc6', .3), .015, 1); n = int(l / .95)
    for i in range(n):
        x = x0 + l * (i + .5) / n; b.box((x, y, z + 1.0), (.78, .74, .12), Mat('b98a4e', .85), .02, 1); [gomo(b, (x - .28 + .14 * p + .02 * (q % 2), y - .27 + .135 * q, z + 1.08 + .03 * ((p + q) % 2)), (.075, .055, .045), Fe.vary(rg, ('d99a45', 'c9803a', 'e0b060')[i % 3], .1)) for p in range(5) for q in range(5)]
    yb = D / 2 - .7; b.box((xc - l * .25, yb, z + 1.05), (l * .42, .7, 2.1), INOX, .03, 1); [b.box((xc - l * .25, yb - .36, z + .55 + .62 * j), (l * .34, .03, .46), Mat('ff9a3a', .3, 0, 'lamp')) for j in range(3)]; b.box((xc + l * .26, yb + .1, z + 1.05), (l * .42, .5, .04), MAD_)
    for j in range(4): b.box((xc + l * .26, yb + .1, z + .5 + .5 * j), (l * .42, .5, .04), MAD_); [gomo(b, (xc + l * .07 + .30 * i, yb - .02, z + .55 + .5 * j), (.12, .20, .11), Fe.vary(rg, 'c98440', .12)) for i in range(int(l * .40 / .30))]
    P.solid(xc, y, 0, l, 1.0, 1.1); P.solid(xc, yb, 0, l, .8, 2.2)


def geladeiras(b, P, rg, x, y0, y1, z):
    """Cold cases along the wall behind the tills: lit shelves behind framed doors."""
    l = y1 - y0; yc = (y0 + y1) / 2; b.box((x + .36, yc, z + 1.15), (.10, l, 2.3), GEL); b.box((x, yc, z + .12), (.82, l, .24), PRT); b.box((x, yc, z + 2.42), (.86, l, .34), AZG, .02, 1); G = Face(b, (x - .43, y1, z), (0, -1, 0), 0); n = int(l / 1.05); [G.box(i * l / n - .03, .24, i * l / n + .03, 2.26, 0, .05, INOX) for i in range(n + 1)]; G.box(0, 2.2, l, 2.27, 0, .05, INOX); b.box((x + .06, yc, z + 2.22), (.12, l - .1, .04), LUZ); [G.box((i + .86) * l / n, .9, (i + .89) * l / n, 1.6, .05, .10, PRT) for i in range(n)]
    for k, t in enumerate(('garrafao', 'garrafa', 'leite', 'lata', 'garrafa')): zz = .26 + .40 * k; b.box((x + .05, yc, z + zz - .012), (.62, l - .06, .024), BRG); fileira(b, rg, (x - .24, y1 - .05, z), (0, -1, 0), (-1, 0, 0), l - .1, t, .95, zz)
    P.solid(x, yc, 0, .9, l, 2.6)


def congelados(b, P, x, y, z, l):
    b.box((x, y, z + .42), (1.7, l, .84), BRG, .05, 2); b.box((x, y, z + .30), (1.72, l + .02, .16), AZG); b.box((x, y, z + .845), (1.5, l - .2, .02), GEL); C = [Mat(c, .4) for c in ('2f7fd0', 'f4f3ee', 'dd2a1f', 'ffd21a', '2f8f4a', '8fc0e8')]; m = int((l - .3) / .30)
    [b.box((x - .55 + .275 * i, y - l / 2 + .28 + .30 * j, z + .86 + .012 * ((i * 3 + j) % 4)), (.24, .26, .05), C[(i * 2 + j) % 6], .0) for i in range(5) for j in range(m)]; [b.box((x + e * .43, y, z + 1.03), (.80, l - .1, .012), Mat('b9d4dc', .04, .2), 0, 1, None, (1, 1), ('bottom',)) for e in ()]; [b.tube([(x + e * .82, y - l / 2 + .05, z + .92), (x + e * .82, y + l / 2 - .05, z + .92)], .03, INOX, 6) for e in (-1, 0, 1)]; [b.tube([(x - .82, y + e * (l / 2 - .06), z + .92), (x + .82, y + e * (l / 2 - .06), z + .92)], .03, INOX, 6) for e in (-1, 1)]; P.solid(x, y, 0, 1.75, l, 1.0)


def pendura(b, P, x, y, z0, w, h, kind, zt, sx=1.):
    """A board hung from the ceiling, printed on both sides."""
    [b.tube([(x + e * w * .38, y, z0 + h), (x + e * w * .38, y, zt)], .006, PRT, 3) for e in (-1, 1)]; b.box((x, y, z0 + h / 2), (w, .03, h), BRG); P.sign(Face(b, (x - w / 2, y - .015, 0), (1, 0, 0), 0), 0, z0, w, z0 + h, .006, kind); P.sign(Face(b, (x + w / 2, y + .015, 0), (-1, 0, 0), 0), 0, z0, w, z0 + h, .006, kind)


def miolo(b, z):
    """The hall in big pieces: phones never get the finest level (tools/leves.ts), and still have to find shelves, tills and counters where they walk."""
    w, d = W - .7, D - .7; zt = z + HI; T1, T2, T3 = Mat('e6e4dd', .22), Mat('dad8d0', .24), Mat('1c5cb0', .3); cx = lambda x, y, zz, a, c, h, m: b.box((x, y, z + zz + h / 2), (a, c, h), m, 0, 1, None, (1, 1), ('bottom',)); K = [Mat(c, .45) for c in ('dd2a1f', 'ffd21a', '2f8f4a', '2f6fd0', 'f4f3ee', '8a4fc0', 'f27a1c', '6a3a1a')]
    for i in range(13):
        for j in range(8): x0, x1, ya, yb = -w / 2 + w * i / 13, -w / 2 + w * (i + 1) / 13, -d / 2 + d * j / 8, -d / 2 + d * (j + 1) / 8; b.add([(x0, ya, z), (x1, ya, z), (x1, yb, z), (x0, yb, z)], [(0, 1, 2, 3)], (T1, T2)[(i + j) % 2])
    y0, y1 = -d / 2 + d * 4 / 25, -d / 2 + d * 5 / 25; b.add([(-w * .22, y0, z + .006), (w / 2, y0, z + .006), (w / 2, y1, z + .006), (-w * .22, y1, z + .006)], [(0, 1, 2, 3)], T3)
    I = [Face(b, (w / 2, -d / 2, z), (-1, 0, 0), 0), Face(b, (w / 2, d / 2, z), (0, -1, 0), 0), Face(b, (-w / 2, d / 2, z), (1, 0, 0), 0), Face(b, (-w / 2, -d / 2, z), (0, 1, 0), 0)]; I[0].wall(0, 0, w, HI, [(W - .35 - c, 0, W - .35 - a, 3.3 - z, 0) for a, c in (SAI, ENT)], BRG, 0, .02)
    [I[0].rect(W - .35 - (16.3 + 5.0 * i), .5, W - .35 - (11.7 + 5.0 * i), 3.2, Mat('cfe2ee', .12), .006) for i in range(5)]
    for q in (1, 2, 3): l = d if q % 2 else w; I[q].rect(0, 0, l, HI, BRG); I[q].rect(0, 3.55, l, 3.90, AMG, .02); I[q].rect(0, 3.45, l, 3.55, VMG, .02)
    b.add([(-w / 2, -d / 2, zt), (w / 2, -d / 2, zt), (w / 2, d / 2, zt), (-w / 2, d / 2, zt)], [(3, 2, 1, 0)], Mat('fbfcfc', .8)); [b.box((x, 0, zt - .16), (.16, d, .24), CIN) for x in np.arange(-w / 2 + 3.2, w / 2, 5.2)]; [b.box((x, y, zt - .72), (.24, 8.2, .08), LUZ) for x in (-19.5, -11.4, -6.6, -1.8, 3.0, 7.8, 12.6, 18.6) for y in (-9.6, .6, 10.6)]
    for x in (-11.6, 14.4):
        for y in (-4.6, 9.8): cx(x, y, 0, .5, .5, HI, BRG); cx(x, y, 0, .54, .54, 1.2, VMG)
    for i in range(7): x = -8.6 + 3.3 * i; cx(x, -8.45, 0, .82, 3.7, .86, AZG); b.box((x, -8.45, z + .70), (.84, 3.71, .07), AMG); b.box((x, -8.75, z + .87), (.6, 2.6, .03), PRT); cx(x + .26, -8.95, .86, .08, .36, .72, PRT); b.box((x, -10.1, z + 2.3), (.5, .16, .42), VMG); b.box((x, -10.1, z + 1.5), (.05, .05, 1.3), CIN2)
    for g, x in enumerate((-9.0, -4.2, .6, 5.4, 10.2)): # shelves: five boards a side, goods in runs of one colour
        cx(x, 2.9, 0, 1.0, 11, .14, PRT); cx(x, 2.9, .14, .05, 11, 1.9, BRG2); cx(x, 2.9, 2.0, .14, 11, .07, AZG)
        for k, zz in enumerate((.14, .56, .97, 1.35, 1.70)):
            k and b.box((x, 2.9, z + zz - .012), (.94, 11, .024), BRG)
            for e in (-1, 1):
                for q in range(5): cx(x + e * .24, -2.6 + 11 / 5 * (q + .5), zz, .36, 2.05, (.30, .30, .28, .25, .22)[k], K[(g * 3 + k * 2 + q + (e > 0) * 5) % 8])
        cx(x, -3.55, 0, 1.3, 1.0, .14, PALETE); cx(x, -3.55, .14, 1.2, .92, 1.35, K[(g * 2 + 1) % 8]); cx(x, 9.35, 0, 1.3, 1.0, .14, PALETE); cx(x, 9.35, .14, 1.2, .92, 1.1, K[(g * 3 + 2) % 8]); cx(x, -4.08, 0, .05, .04, 3.15, CIN2)
    FR = [Mat(c, .5) for c in ('d83a22', 'f2a31c', '3f8f2f', 'e8d23a', '7a2f5a', '8fbf3a')]
    for q, (x, y) in enumerate([(-22.6, v) for v in (-1.6, 2.6, 6.8)] + [(-17.8, .4), (-17.8, 5.6)]): a = 1.1 if q < 3 else 2.3; cx(x, y, 0, a, 3.6, .72, MAD_); [cx(x, y - 1.2 + 1.2 * j, .72, a - .1, 1.12, .24, FR[(q * 2 + j) % 6]) for j in range(3)]
    cx(-14, 3, 0, 1.5, 1.5, 1.0, PALETE); cx(-14, 3, 1.0, 1.25, 1.25, .3, Mat('2c6b2f', .5))
    xc = -5.7; cx(xc, 12.6, 0, 13.4, 1.0, .84, INOX); b.box((xc, 12.09, z + .30), (13.4, .02, .34), VMG); [cx(xc - 6 + 1.33 * j, 12.45, .84, 1.2, .6, .10, Mat(('9a1c24', 'c24a3a', 'b32a30')[j % 3], .4)) for j in range(10)]; cx(xc, 12.9, 1.28, 13.4, .42, .05, INOX); [b.box((xc - 5 + 1.6 * j, d / 2 - .25, z + 2.3), (.5, .16, 1.0), Mat(('9a1c24', 'd8b08a', 'b32a30')[j % 3], .5)) for j in range(7)]
    cx(8.3, 12.7, 0, 9.4, .9, .9, MAD_); cx(8.3, 12.7, .9, 9.46, 1.0, .05, Mat('eadfc6', .3)); [cx(4.4 + 1.1 * j, 12.6, .95, .9, .6, .2, Mat(('c98a45', 'a8662c', 'dba75f')[j % 3], .7)) for j in range(8)]; [(cx(6 + 3.4 * j, d / 2 - .35, 0, 2.2, .5, 2.1, MAD_), [b.box((6 + 3.4 * j, d / 2 - .55, z + .5 + .5 * q), (2.0, .4, .2), Mat('c98a45', .7)) for q in range(4)]) for j in range(2)]
    x = w / 2 - .5; cx(x + .36, 4.8, 0, .10, 17.6, 2.3, GEL); cx(x, 4.8, 0, .82, 17.6, .24, PRT); cx(x, 4.8, 2.25, .86, 17.6, .34, AZG); [(b.box((x + .05, 4.8, z + .25 + .40 * k), (.62, 17.5, .024), BRG), [cx(x + .05, -4 + 2.2 * (q + .5), .26 + .40 * k, .5, 2.05, .28, K[(k * 3 + q * 5) % 8]) for q in range(8)]) for k in range(5)]
    for y, l in ((1.2, 6.4), (9.4, 5.4)): cx(19.4, y, 0, 1.7, l, .84, BRG); b.box((19.4, y, z + .38), (1.72, l + .02, .16), AZG); [cx(19.4, y - l / 2 + l / 5 * (j + .5), .84, 1.4, l / 5 - .1, .05, K[(j * 3 + 3) % 8]) for j in range(5)]
    for k in range(5): m = 5 - k; cx(-19.0, -8.2, .02 + .30 * k, m * .43, m * .30, .295, (VMG, AZG2)[k % 2])
    cx(-13.6, -12.4, 0, 2.4, 2.0, .3, AZG); cx(-13.6, -12.4, .3, 2.42, 2.02, .03, AMG); [cx(-13.6 + e, -13.0, .32, .42, .36, 1.05, PRT) for e in (-1, 1)]; cx(21.5, -13.6, 0, 4.2, .8, 1.1, AZG); cx(21.5, -13.6, 1.1, 4.3, .95, .05, BRG); [cx(-24.6 + .9 * e, -12.5, .45, .55, 2.6, .5, CIN2) for e in (0, 1)]


def merc_gb(L):
    """The store."""
    P = Prefab(W + .8, D + 9.2, 12.6, seed=7); b, rg = P.b, P.rg; Fs = arch.faces(b, W, D); F = Fs[0]; z = Z0; b.box((0, 0, z / 2 - .3), (W + .5, D + .5, z + .52), CIN2); J = [(11.7 + 5.0 * i, .55, 16.3 + 5.0 * i, 3.45) for i in range(5)]; ho = [(ENT[0], .02, ENT[1], 3.3), *J, (SAI[0], .02, SAI[1], 3.3)]
    F.wall(0, 0, W, H - .5, ho if L != 1 else [ho[0], ho[-1]], BRG, 0 if L < 2 else L, .3); [F.glaze(*h, rg, L, .2, 3, 1, AZG, .07, ty='loja') for h in J]; [F.rect(h[0], .02, h[2], h[3], DARK, .012) for h in (ho[0], ho[-1]) if L == 2]
    # the blue front with the great sign standing out over its edge
    F.box(0, 5.15, W, H, 0, .42, AZG, costas=True); F.box(0, 4.90, W, 5.15, 0, .46, AMG); F.box(0, 4.68, W, 4.90, 0, .44, VMG); F.box(-.02, H, W + .02, H + .12, -.1, .48, AMG); marca(b, F, 18.2, 6.05, 14.6, .42, L)
    if L < 2:
        for x0, x1 in ((1.2, 14.4), (36.6, 50.8)): relevo(b, 'hortifrúti · açougue · padaria' if x0 < 9 else 'aberto das 7 às 22', 'archivo', F, (x0 + x1) / 2, 6.55, .60, BRG, BRG, .42, .423, x1 - x0, 1 - L)
        [b.box((-7.4 + 3.4 * k, -D / 2 + .9, H + .9), (.09, .09, 1.8), CIN2) for k in range(4)]; [b.tube([(-7.4 + 3.4 * k, -D / 2 + .9, H + 1.6), (-7.4 + 3.4 * k, -D / 2 + 2.6, H - .4)], .04, CIN2, 4) for k in range(4)]
    [Q.rect(0, 0, D, H - .5, BRG) for Q in (Fs[1], Fs[3])]; Fs[2].rect(0, 0, W, H - .5, BRG2)
    for Q in (Fs[1], Fs[3]): Q.rect(0, 0, D, 1.1, VMG, .01); Q.box(0, H - 1.7, D, H, 0, .10, AZG, costas=True); Q.box(0, H - 1.95, D, H - 1.7, 0, .12, AMG); L < 2 and marca(b, Q, 9.2, 1.9, 13.6, .012, L, False, False)
    for x0 in (8., 15.): Fs[2].box(x0, 0, x0 + 3.6, 3.9, 0, .06, CIN, costas=False); L == 0 and [Fs[2].box(x0 + .1, .25 * k + .02, x0 + 3.5, .25 * k + .2, .06, .085, CIN2) for k in range(15)]
    arch.flat_roof(b, W - .1, D - .1, H - 1.35, rg, L, par=.85, clutter=0)
    if L < 2: # machines on the roof, two tanks
        for i in range(6): x, y = -19 + 7.6 * i, 7.5 - (i % 2) * 5; b.box((x, y, H - .45), (3.0, 2.0, 1.7), CIN, .05 if L == 0 else 0, 1); L == 0 and [b.revolve([(0, .02), (.62, .02), (.70, .12), (.70, .0)], PRT, 14, 'z', (x + e * .74, y, H + .40)) for e in (-1, 1)]
        for x in (-22., -18.6): b.revolve([(1.4, 0), (1.45, 1.8), (.5, 2.3), (0, 2.35)], AZG2, (18, 10, 8)[L], 'z', (x, 12.4, H - 1.35))
    # the canopy with the banner of the birthday
    y0 = -D / 2 - 4.3; b.box((-1.5, -D / 2 - 2.0, 4.22), (43, 4.6, .34), BRG); C = Face(b, (-23, y0, 0), (1, 0, 0), L); C.box(0, 3.84, 43, 4.86, 0, .06, AMG, costas=True); C.box(0, 3.74, 43, 3.86, 0, .08, VMG); L < 2 and relevo(b, 'ANIVERSÁRIO GUANABELO', 'archivo', C, 13.2, 4.36, .66, VMG, PRT, .06, .11 if L == 0 else .063, 21, 1 - L); L == 0 and plano(b, '2 mil ofertas, só até acabar o estoque!', 'pacifico', C, 33.6, 4.34, .66, PRT, .066, 16.5, 1)
    for x in np.linspace(-21.5, 18.5, 6): b.tube([(x, y0 + .5, 0), (x, y0 + .5, 4.1)], .14, VMG, (14, 7, 4)[L]); b.box((x, y0 + .5, .16), (.5, .5, .32), AMG, .04 if L == 0 else 0, 1); P.solid(x, y0 + .5, 0, .45, .45, 4)
    if L == 0: [b.box((x, -D / 2 - 2.2, 4.03), (2.6, .22, .05), LUZ) for x in np.linspace(-19.5, 16.5, 7)]
    # posters on the glass and beside it
    for i, q in enumerate((0, 3, 2, 7, 1)): a = J[i][0]; P.sign(F, a + .35, .95, a + 2.0, 3.15, .04, f'oferta{q}'); P.sign(F, a + 2.6, .95, a + 4.25, 3.15, .04, f'oferta{(6, 9, 5, 4, 11)[i]}')
    P.sign(F, 45.2, 1.1, 46.95, 3.43, .02, 'oferta2'); P.sign(F, 47.5, 1.1, 49.25, 3.43, .02, 'oferta3'); P.sign(F, ENT[0] + .6, 3.42, ENT[1] - .6, 3.78, .05, 'setor11'); P.sign(F, SAI[0] + .6, 3.42, SAI[1] - .6, 3.78, .05, 'setor12')
    for a, c in (ENT, SAI): # glass doors that stay open while the shop is
        if L == 0: [F.box(x0, .16, x1, 3.2, -.22, -.16, Mat('bcd6df', .06, .1), costas=True) for x0, x1 in ((a + .02, a + 1.0), (c - 1.0, c - .02))]; [F.box(x, .16, x + .06, 3.3, -.24, -.14, AZG, costas=True) for x in (a, a + .97, c - 1.03, c - .06)]; F.box(a, 3.2, c, 3.3, -.24, -.10, AZG, costas=True)
    if L == 0:
        w, d = W - .7, D - .7; nx, ny = 40, 25; T1, T2, T3 = Mat('e6e4dd', .22), Mat('dad8d0', .24), Mat('1c5cb0', .3)
        for i in range(nx):
            for j in range(ny): x0, x1, ya, yb = -w / 2 + w * i / nx, -w / 2 + w * (i + 1) / nx, -d / 2 + d * j / ny, -d / 2 + d * (j + 1) / ny; b.add([(x0, ya, z), (x1, ya, z), (x1, yb, z), (x0, yb, z)], [(0, 1, 2, 3)], T3 if j == 4 and i > 11 else (T1, T2)[(i + j) % 2])
        I = [Face(b, (w / 2, -d / 2, z), (-1, 0, 0), 0), Face(b, (w / 2, d / 2, z), (0, -1, 0), 0), Face(b, (-w / 2, d / 2, z), (1, 0, 0), 0), Face(b, (-w / 2, -d / 2, z), (0, 1, 0), 0)]; k = W / 2 - .35; dentro = lambda a, c: (W - .35 - c, 0, W - .35 - a, 3.3 - z, 0); hs = [dentro(*SAI), dentro(*ENT)]; I[0].wall(0, 0, w, HI, hs, BRG, 0, .02)
        [I[0].rect(W - .35 - h[2], .5, W - .35 - h[0], 3.2, Mat('d3e6f2', .12, 0, 'lamp') if False else Mat('cfe2ee', .12), .006) for h in J]; [I[0].box(W - .35 - h[2] - .06 + q * (h[2] - h[0]) / 3, .5, W - .35 - h[2] + .06 + q * (h[2] - h[0]) / 3, 3.2, 0, .05, AZG) for h in J for q in range(4)]
        for q in (1, 2, 3): I[q].rect(0, 0, I[q].o[0] * 0 + (d if q % 2 else w), HI, BRG); I[q].box(0, 3.55, d if q % 2 else w, 3.90, 0, .03, AMG); I[q].box(0, 3.45, d if q % 2 else w, 3.55, 0, .035, VMG)
        b.add([(-w / 2, -d / 2, z + HI), (w / 2, -d / 2, z + HI), (w / 2, d / 2, z + HI), (-w / 2, d / 2, z + HI)], [(3, 2, 1, 0)], Mat('fbfcfc', .8)); zt = z + HI
        for x in np.arange(-w / 2 + 3.2, w / 2, 5.2): b.box((x, 0, zt - .16), (.16, d, .24), CIN); [b.tube([(x, y, zt - .28), (x, y + .9, zt - .62), (x, y + 1.8, zt - .28)], .02, CIN, 4, caps=False) for y in np.arange(-d / 2, d / 2 - 1.5, 1.8)]; b.tube([(x, -d / 2, zt - .62), (x, d / 2, zt - .62)], .03, CIN, 5, caps=False)
        for x in (-19.5, -11.4, -6.6, -1.8, 3.0, 7.8, 12.6, 18.6): [b.box((x, y, zt - .72), (.24, 2.5, .08), LUZ) for y in np.arange(-13.2, 14, 4.4)]
        for x in (-11.6, 14.4):
            for y in (-4.6, 9.8): b.box((x, y, z + HI / 2), (.5, .5, HI), BRG); b.box((x, y, z + .6), (.54, .54, 1.2), VMG); b.box((x, y, z + 1.24), (.55, .55, .08), AMG); P.solid(x, y, 0, .55, .55, HI)
        [caixa_reg(b, P, -8.6 + 3.3 * i, z, i) for i in range(7)]
        G = [(-9.0, 'massas', 'mercearia'), (-4.2, 'mercearia', 'cafe'), (.6, 'cafe', 'limpeza'), (5.4, 'limpeza', 'higiene'), (10.2, 'higiene', 'bebidas')]; [gondola(b, P, rg, x, -2.6, 8.4, z, p, q) for x, p, q in G]
        for i, (x, _, _) in enumerate(G): t = ('sacao', 'fardo', 'oleo', 'rolo', 'fardo')[i]; w_, d_ = pilha(b, rg, x, -3.55, z, t, 4, 3, 5); P.solid(x, -3.55, 0, w_, d_, 1.5); P.sign(Face(b, (x - .55, -4.10, 0), (1, 0, 0), 0), 0, 1.75, 1.1, 3.2, .02, f'oferta{(0, 3, 4, 9, 5)[i]}'); b.box((x, -4.08, 1.65), (.04, .03, 3.1), CIN2); w_, d_ = pilha(b, rg, x, 9.35, z, ('saco', 'pacote', 'caixa', 'garrafa', 'lata')[i], 4, 3, 4); P.solid(x, 9.35, 0, w_, d_, 1.4)
        for i, (x, q) in enumerate(((-6.6, 1), (-1.8, 7), (3.0, 11), (7.8, 4))): pendura(b, P, x, 2.6, 3.05, 1.05, 1.4, f'oferta{q}', zt); pendura(b, P, x, -1.6, 3.5, 2.6, .5, f'setor{(3, 6, 5, 7)[i]}', zt)
        # fruit and greens to the left of the hall
        [tabuleiro(b, rg, -22.6, y, z, 1, 3.6, it) for y, it in ((-1.6, (0, 1, 2)), (2.6, (7, 6, 3)), (6.8, (4, 5, 8)))]; [tabuleiro(b, rg, x, y, z, s, 3.6, it) for x, y, s, it in ((-18.4, .4, -1, (11, 9, 0)), (-17.2, .4, 1, (1, 6, 5)), (-18.4, 5.6, -1, (3, 2, 4)), (-17.2, 5.6, 1, (10, 7, 9)))]; cachos(b, -17.8, .4, z + 2.2, 9); b.tube([(-17.8, -1.2, z + 2.44), (-17.8, 2.0, z + 2.44)], .02, MAD_, 6); [b.tube([(-17.8, y, z + 1.1), (-17.8, y, z + 2.44)], .03, MAD_, 6) for y in (-1.2, 2.0)]
        [P.solid(-22.6, y, 0, 1.2, 3.6, 1.3) for y in (-1.6, 2.6, 6.8)]; [P.solid(-17.8, y, 0, 2.4, 3.6, 1.4) for y in (.4, 5.6)]; b.box((-14.0, 3.0, z + .5), (1.5, 1.5, 1.0), PALETE); [gomo(b, (-14.4 + .4 * i, 2.6 + .4 * j, z + 1.06 + .24 * k), (.21, .18, .20), Fe.vary(rg, '2c6b2f', .15)) for i in range(3) for j in range(3) for k in range(2 if i == 1 else 1)]; P.solid(-14, 3, 0, 1.5, 1.5, 1.3); pendura(b, P, -20.4, .6, 3.4, 3.0, .55, 'setor0', zt); pendura(b, P, -20.4, 4.4, 2.75, 1.05, 1.4, 'oferta8', zt); pendura(b, P, -15.4, 2.6, 2.75, 1.05, 1.4, 'oferta13', zt)
        acougue(b, P, rg, -12.4, 1.0, 12.6, z); padaria(b, P, rg, 3.6, 13.0, 12.7, z); geladeiras(b, P, rg, w / 2 - .5, -4.0, 13.6, z); congelados(b, P, 19.4, 1.2, z, 6.4); congelados(b, P, 19.4, 9.4, z, 5.4); P.sign(I[2], w / 2 - 12.0, 4.05, w / 2 - 12.0 + 12, 4.75, .04, 'setor1'); P.sign(I[2], w / 2 + 4.4, 4.05, w / 2 + 12.4, 4.75, .04, 'setor2'); P.sign(I[1], 6, 4.05, 18, 4.75, .04, 'setor8'); pendura(b, P, -5.7, 11.2, 2.75, 1.05, 1.4, 'oferta2', zt); pendura(b, P, 8.4, 11.2, 2.75, 1.05, 1.4, 'oferta12', zt); pendura(b, P, 1.3, -11.4, 3.7, 4.6, .6, 'setor9', zt); pendura(b, P, 19.4, -2.8, 2.9, 1.05, 1.4, 'oferta10', zt)
        # by the entrance: the mountain of the offer of the day, the stand of the man with the microphone, trolleys
        for k in range(5):
            m = 5 - k; [b.box((-19.0 + (i - (m - 1) / 2) * .43, -8.2 + (j - (m - 1) / 2) * .30, z + .15 + .30 * k), (.42, .29, .295), (VMG, AZG2)[(i + j + k) % 2], 0, skip=('bottom',)) for i in range(m) for j in range(m) if k > 0 or i in (0, m - 1) or j in (0, m - 1) or True]
        P.solid(-19, -8.2, 0, 2.2, 1.6, 1.5); pendura(b, P, -19.0, -8.2, 2.7, 1.3, 1.73, 'oferta3', zt); b.box((-13.6, -12.4, z + .15), (2.4, 2.0, .3), AZG, .03, 1); b.box((-13.6, -12.4, z + .305), (2.42, 2.02, .03), AMG); P.solid(-13.6, -12.4, 0, 2.4, 2.0, z + .32); [b.box((-13.6 + e * 1.0, -13.0, z + .85), (.42, .36, 1.05), PRT, .03, 1) for e in (-1, 1)]; [b.revolve([(0, .02), (.10, .0), (.14, .035), (.15, .0)], CIN2, 12, 'y', (-13.6 + e * 1.0, -12.81, z + h)) for e in (-1, 1) for h in (.62, 1.08)]; P.sign(I[0], w / 2 + 11.8, 3.6 - z, w / 2 + 15.4, 4.2 - z, .04, 'setor14')
        for i in range(9): carrinho(b, -24.6, -13.6 + .26 * i, z, math.pi, 0, 0, i > 0)
        for i in range(6): carrinho(b, -23.7, -13.6 + .26 * i, z, math.pi, 0, 0, i > 0)
        P.solid(-24.15, -12.4, 0, 1.6, 3.4, 1.0); b.box((21.5, -13.6, z + .55), (4.2, .8, 1.1), AZG, .03, 1); b.box((21.5, -13.6, z + 1.12), (4.3, .95, .05), BRG, .015, 1); P.solid(21.5, -13.6, 0, 4.3, 1.0, 1.2); b.box((21.5, -13.15, z + .7), (4.0, .02, .3), AMG)
    elif L == 1: miolo(b, z)
    e = .4; P.solid(-W / 2 + e / 2, 0, 0, e, D, H); P.solid(W / 2 - e / 2, 0, 0, e, D, H); P.solid(0, D / 2 - e / 2, 0, W, e, H); [P.solid((a + c) / 2 - W / 2, -D / 2 + e / 2, 0, c - a, e, H) for a, c in ((0, ENT[0]), (ENT[1], SAI[0]), (SAI[1], W))]; [P.solid((a + c) / 2 - W / 2, -D / 2 + e / 2, 3.3, c - a, e, H - 3.3) for a, c in (ENT, SAI)]; P.solid(0, 0, z + HI, W, D, H - 1.35 - z - HI); P.solid(-1.5, -D / 2 - 2.0, 4.05, 43, 4.6, .5)
    P.olho((-19, -11, 2), (0, -5, 2), (-13, 3, 2), (15, 5, 2), (0, 10.8, 2)); P.x['entra'] = 1; [P.light((x, y, 4.4), 'fff4dc', 13) for x, y in ((-19, -9), (-6, -9), (8, -9), (-19, 4), (-6.6, 4), (3, 4), (15.5, 4), (0, 12))]; [P.light((x, -D / 2 - 2.4, 3.8), 'fff0d0', 10) for x in (-19, -1, 15)]; return P


# ------------------------------------------------------------------ the car park and the tall sign
VAO = 2.55
def vagas():
    """Bays of the car park: (x, y, which way the bonnet points: 1 = to the shop)."""
    A = [(-44.6 + VAO * i, -11.6, -1) for i in range(36) if not (3 <= i <= 5 or 30 <= i <= 32)]; B = [(-42.0 + VAO * i, y, s) for y, s in ((2.3, -1), (7.5, 1)) for i in range(34) if not 15 <= i <= 17]; return A + B


def patio_gb(L):
    """Ninety metres of asphalt with painted bays, a shelter for the trolleys, islands with yellow kerbs and tall lamps."""
    P = Prefab(94., 33., 9., seed=9); b = P.b; b.box((0, 0, -.12), (94, 33, .30), ASF); q = lambda x0, y0, x1, y1, m, z=.034: b.add([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], m); V = vagas()
    for x in (-34.4, 34.4): b.box((x, -19.45, -.11), (8.4, 5.9, .29), ASF); b.add([(x - 4.2, -22.4, .035), (x + 4.2, -22.4, .035), (x + 4.2, -23.5, -.13), (x - 4.2, -23.5, -.13)], [(3, 2, 1, 0)], ASF)
    if L < 2:
        for x, y, s in V: [q(x + e * VAO / 2 - .05, y - 2.5, x + e * VAO / 2 + .05, y + 2.5, TINTA_) for e in (-1, 1)]
        for y in (4.85, 4.95): q(-43.3, y - .05, -5.1, y + .05, TINTA_); q(2.6, y - .05, 43.4, y + .05, TINTA_)
        for x, s in ((-34.4, 1), (34.4, -1)): # arrows and the word everybody ignores
            q(x - .10, -11.6, x + .10, -8.6, TINTA_); b.add([(x - .42, -8.6 if s > 0 else -11.6, .034), (x + .42, -8.6 if s > 0 else -11.6, .034), (x, (-7.4 if s > 0 else -12.8), .034)], [(0, 1, 2) if s > 0 else (0, 2, 1)], TINTA_)
        for y, s in ((-5.6, 1), (12.4, -1)): [(q(x - 1.6, y - .08, x + 1.0, y + .08, TINTA_), b.add([(x + s * 1.0, y - .38, .034), (x + s * 2.0, y, .034), (x + s * 1.0, y + .38, .034)], [(0, 1, 2) if s > 0 else (0, 2, 1)], TINTA_)) for x in (-22, 0, 22)]
        G = Face(b, (0, 0, 0), (1, 0, 0), 0)
        for x, t in ((34.4, 'PARE'),): V_, T_ = letras(t, 'archivo', 1); b.add([(x - p[0] * 1.0, -14.6 - p[1] * 1.6, .035) for p in V_], T_, TINTA_)
        [q(-23.5 + .9 * i, 11.0, -23.5 + .9 * i + .5, 16.4, TINTA_) for i in range(9)]; [q(10.5 + .9 * i, 11.0, 10.5 + .9 * i + .5, 16.4, TINTA_) for i in range(9)]
        for i in (0, 1, 20, 21): x, y, _ = [v for v in V if v[2] == 1][i]; q(x - 1.15, y - 2.4, x + 1.15, y + 2.4, AZG2, .032); n = 14; b.poly([(x - .05 + .42 * math.cos(TAU * k / n), y - .35 + .42 * math.sin(TAU * k / n), .036) for k in range(n)], TINTA_); b.poly([(x - .05 + .28 * math.cos(TAU * k / n), y - .35 + .28 * math.sin(TAU * k / n), .038) for k in range(n)], AZG2); q(x - .12, y - .3, x + .02, y + .75, TINTA_, .04); q(x - .12, y - .32, x + .42, y - .18, TINTA_, .04); b.poly([(x - .05 + .14 * math.cos(TAU * k / 8), y + 1.0 + .14 * math.sin(TAU * k / 8), .036) for k in range(8)], TINTA_)
    for x, w in ((-45.9, 1.6), (45.9, 1.6)): # islands
        b.box((x, 4.9, .10), (w, 10.6, .26), AMG if L else CIN, .04 if L == 0 else 0, 1); L == 0 and b.box((x, 4.9, .235), (w - .3, 10.3, .03), Mat('5f7f3a', .95)); L == 0 and [b.box((x + e * w / 2, 4.9 - 4.8 + 1.2 * i, .12), (.10, .6, .25), AMG) for e in (-1, 1) for i in range(9)]
    for x0, x1 in ((-46.4, -38.3), (-30.7, 30.7), (38.3, 46.4)): b.box(((x0 + x1) / 2, -15.6, .12), (x1 - x0, 1.5, .28), CIN, .04 if L == 0 else 0, 1); b.box(((x0 + x1) / 2, -15.6, .265), (x1 - x0 - .3, 1.2, .03), Mat('5f7f3a', .95)); P.solid((x0 + x1) / 2, -15.6, 0, x1 - x0, 1.5, .26)
    # the shelter of the trolleys in the middle of the bays
    x0 = -1.25; [b.tube([(x0 + e * 3.4, y, 0), (x0 + e * 3.4, y, 2.3)], .05, AZG, 6 if L == 0 else 4) for e in (-1, 1) for y in (.2, 4.9, 9.6)]; K = [(x0 + 3.7 * math.cos(a), 2.3 + .8 * math.sin(a)) for a in np.linspace(math.pi, 0, (13, 7, 4)[L])]; R_ = np.array([[(x, y, zz) for y in (-.1, 9.9)] for x, zz in K]); b.grid(R_, Mat('3f86d8', .2), flip=False); b.grid(R_ - (0, 0, .03), Mat('3f86d8', .2), flip=True); [P.solid(x0 + e * 3.4, y, 0, .14, .14, 2.3) for e in (-1, 1) for y in (.2, 4.9, 9.6)]; G = Face(b, (x0 - 3.4, -.12, 0), (1, 0, 0), 0); G.box(.4, 2.35, 6.4, 2.95, 0, .05, AMG, costas=True); plano(b, 'DEVOLVA O CARRINHO AQUI', 'archivo', G, 3.4, 2.65, .36, AZG, .056, 5.6, 1) if L < 2 else None
    if L < 2: [carrinho(b, x0 + dx, 1.2 + .26 * i, .03, 0, L, 0, i < n - 1) for dx, n in ((-1.9, 12), (-.6, 9), (.9, 13)) for i in range(n)]; [P.solid(x0 + dx, 1.2 + .13 * n, 0, .6, .26 * n + .9, 1.) for dx, n in ((-1.9, 12), (-.6, 9), (.9, 13))]
    for x, y in ((-24, 4.9), (24, 4.9), (-45.9, 4.9), (45.9, 4.9)): b.tube([(x, y, 0), (x, y, 8.6)], [.11, .07], CIN2, 8 if L == 0 else 4); b.box((x, y, .3), (.5, .5, .6), AMG, .03 if L == 0 else 0, 1); [(b.tube([(x, y, 8.4), (x, y + e * 1.5, 8.7)], .04, CIN2, 5 if L == 0 else 3), b.box((x, y + e * 1.7, 8.7), (.32, .8, .10), CIN2), b.box((x, y + e * 1.7, 8.64), (.26, .7, .03), LUZ)) for e in (-1, 1)]; P.solid(x, y, 0, .5, .5, 8.6); P.light((x, y, 7.6), 'fff0d0', 16)
    return P


def totem_gb(L):
    """The tall sign by the avenue."""
    P = Prefab(4.8, 1.0, 12.4, seed=3); b = P.b; [b.box((s * 1.3, 0, 4.5), (.34, .34, 9.0), AZG) for s in (-1, 1)]; b.box((0, 0, .25), (3.8, 1.3, .5), BRG2, .05 if L == 0 else 0, 1); b.box((0, 0, 10.3), (4.7, .62, 4.0), AZG, .12 if L == 0 else 0, 2); b.box((0, 0, 7.75), (4.2, .5, .9), AMG, .05 if L == 0 else 0, 1); b.box((0, 0, 8.22), (4.3, .54, .10), VMG)
    for G in (Face(b, (-2.35, -.31, 0), (1, 0, 0), 0), Face(b, (2.35, .31, 0), (-1, 0, 0), 0)): marca(b, G, .22, 8.98, 4.2, .004, L, False); L < 2 and plano(b, 'ABERTO', 'archivo', G, 2.35, 7.75, .52, VMG, -.045, 3.4, 1 - L)
    for G in (Face(b, (-1.13, -.10, 0), (1, 0, 0), 0), Face(b, (1.13, .10, 0), (-1, 0, 0), 0)): b.box((0, 0, 4.9), (2.26, .2, 3.1), BRG); P.sign(G, .06, 3.48, 2.20, 6.32, .02, 'oferta2')
    P.solid(0, 0, 0, 3.8, 1.3, .5); [P.solid(s * 1.3, 0, 0, .4, .4, 9) for s in (-1, 1)]; P.solid(0, 0, 3.3, 2.4, .3, 3.4); P.solid(0, 0, 7.2, 4.7, .7, 5.2); P.light((0, -1.6, 10), 'dfeaff', 12); return P


# ------------------------------------------------------------------ the couple's rented house next door, where the television is always on
def casa_tv(L):
    """Little front-door house: a living room with a sofa in front of the television, a corner kitchen, curtains, the family on the wall. The sofa faces -x, the screen +x."""
    import casa as Ca; w, d, h, z = 9.0, 7.6, 3.0, .16; P = Prefab(w + .5, d + 1.6, 5.2, seed=21); b, rg = P.b, P.rg; PAR, PAR2 = Mat('e79a5a', .85), Mat('f3ede0', .8); BRC = Mat('f4f1ea', .6); TEL = Mat('b9552f', .85); Fs = arch.faces(b, w, d); F = Fs[0]; b.box((0, 0, z / 2 - .25), (w + .3, d + .3, z + .5), CIN2)
    po, ja = (1.0, .02, 2.05, 2.35), (4.2, 1.0, 6.6, 2.25); F.wall(0, 0, w, h + .3, [po, ja], PAR, L, .22); F.glaze(*ja, rg, L, .12, 2, 1, BRC, .06); F.box(ja[0] - .12, ja[1] - .12, ja[2] + .12, ja[1], 0, .12, BRC); L and F.rect(po[0], .02, po[2], po[3], DARK, .012); [F.box(x0, 0, x1, po[3] + .1, 0, .06, BRC) for x0, x1 in ((po[0] - .12, po[0]), (po[2], po[2] + .12))]; F.box(po[0] - .12, po[3], po[2] + .12, po[3] + .12, 0, .06, BRC)
    for k in (1, 2, 3): Fs[k].rect(0, 0, Fs[k].L, h + .3, PAR)
    [Q.rect(0, 0, Q.L, .5, Mat('b8683a', .85), .008) for Q in Fs[1:]]; F.rect(0, 0, po[0] - .12, .5, Mat('b8683a', .85), .008); F.rect(po[2] + .12, 0, w, .5, Mat('b8683a', .85), .008)
    R_ = [(-w / 2 - .35, -d / 2 - .5, h + .25), (w / 2 + .35, -d / 2 - .5, h + .25), (w / 2 + .35, 0, h + 1.75), (-w / 2 - .35, 0, h + 1.75), (w / 2 + .35, d / 2 + .5, h + .25), (-w / 2 - .35, d / 2 + .5, h + .25)]; b.add(R_, [(0, 1, 2, 3), (3, 2, 4, 5)], TEL); b.add([(x, y, zz - .09) for x, y, zz in R_], [(3, 2, 1, 0), (5, 4, 2, 3)], MAD_); [b.add([(s * w / 2, -d / 2, h + .3), (s * w / 2, d / 2, h + .3), (s * w / 2, 0, h + 1.68)], [(0, 1, 2) if s > 0 else (2, 1, 0)], PAR) for s in (-1, 1)]
    if L == 0: [b.tube([(x, -d / 2 - .5, h + .30), (x, 0, h + 1.80)], .055, TEL, 5, caps=False) for x in np.arange(-w / 2 - .2, w / 2 + .3, .34)]; [b.tube([(x, d / 2 + .5, h + .30), (x, 0, h + 1.80)], .055, TEL, 5, caps=False) for x in np.arange(-w / 2 - .2, w / 2 + .3, .34)]; b.tube([(-w / 2 - .35, 0, h + 1.82), (w / 2 + .35, 0, h + 1.82)], .09, TEL, 7); b.tube([(3.1, 1.4, h + 1.2), (3.1, 1.4, h + 3.0)], .02, INOX, 5); [b.tube([(3.1 - q, 1.4, h + 2.4 + .16 * k), (3.1 + q, 1.4, h + 2.4 + .16 * k)], .010, INOX, 4) for k, q in enumerate((.62, .52, .42, .32))]
    if L == 0:
        W_, D_ = w - .46, d - .46; nx, ny = 12, 10; A1, A2 = Mat('c9a877', .35), Mat('bf9c6a', .38)
        for i in range(nx):
            for j in range(ny): x0, x1, ya, yb = -W_ / 2 + W_ * i / nx, -W_ / 2 + W_ * (i + 1) / nx, -D_ / 2 + D_ * j / ny, -D_ / 2 + D_ * (j + 1) / ny; b.add([(x0, ya, z), (x1, ya, z), (x1, yb, z), (x0, yb, z)], [(0, 1, 2, 3)], (A1, A2)[(i + j) % 2])
        I = [Face(b, (W_ / 2, -D_ / 2, z), (-1, 0, 0), 0), Face(b, (W_ / 2, D_ / 2, z), (0, -1, 0), 0), Face(b, (-W_ / 2, D_ / 2, z), (1, 0, 0), 0), Face(b, (-W_ / 2, -D_ / 2, z), (0, 1, 0), 0)]; ho = [(w - .23 - ja[2], ja[1] - z, w - .23 - ja[0], ja[3] - z, 0), (w - .23 - po[2], 0, w - .23 - po[0], po[3] - z, 0)]; H_ = h - z
        I[0].wall(0, 0, W_, H_, ho, PAR2, 0, .02); I[0].rect(ho[0][0], ho[0][1], ho[0][2], ho[0][3], Mat('dcebf2', .12), -.03); I[1].rect(0, 0, D_, H_, PAR2); I[2].rect(0, 0, W_, H_, Mat('5f9a94', .85)); I[3].rect(0, 0, D_, H_, Mat('e8c46a', .85)); b.add([(-W_ / 2, -D_ / 2, h), (W_ / 2, -D_ / 2, h), (W_ / 2, D_ / 2, h), (-W_ / 2, D_ / 2, h)], [(3, 2, 1, 0)], Mat('faf8f2', .85)); [q.box(0, 0, q.o[0] * 0 + (D_ if k % 2 else W_), .10, 0, .02, BRC) for k, q in enumerate(I) if k]
        def poe(n, x, y, rz, zz=0.): e = Ca.CASA[n](0).b; b.merge(e, mv(x, y, z + zz, rz))
        poe('rack_tv', -W_ / 2 + .30, -.35, 90); poe('sofa', .35, -.35, -90); poe('mesa_c', -1.45, -.35, 90); poe('estante', -W_ / 2 + .22, 2.45, 90); poe('luminaria', .5, 1.15, 0); poe('palmeirinha', -W_ / 2 + .5, -2.75, 0); poe('quadro_a', -2.2, D_ / 2 - .03, 0, 1.45); poe('quadro_b', -.6, D_ / 2 - .03, 0, 1.45); poe('cozinha', 2.6, D_ / 2 - .33, 0); poe('fogao', 1.05, D_ / 2 - .33, 0); poe('geladeira', W_ / 2 - .38, 1.9, -90); poe('mesa_j', 2.7, -1.0, 0); poe('plafon', -1.2, 0, 0, H_ - .09); poe('plafon', 2.4, 1.0, 0, H_ - .09)
        b.box((-1.1, -.35, z + .012), (2.6, 2.9, .02), Mat('8a2f3a', .95)); b.box((-1.1, -.35, z + .014), (2.3, 2.6, .022), Mat('b8523f', .95)); Fv = Face(b, (-W_ / 2 + .30 + .043, -.35 - .62, z), (0, 1, 0), 0); P.sign(Fv, 0, .595, 1.24, 1.295, .003, 'tela'); b.box((-1.3, -.62, z + .455), (.16, .05, .025), PRT, .006, 1)
        [b.box((x, -D_ / 2 + .07, z + 1.35), (.42, .05, 1.95), Mat('d86a8a', .9), .02, 1) for x in (ja[0] - w / 2 - .22, ja[2] - w / 2 + .22)]; b.tube([(ja[0] - w / 2 - .5, -D_ / 2 + .08, z + 2.35), (ja[2] - w / 2 + .5, -D_ / 2 + .08, z + 2.35)], .014, INOX, 5)
    t = .22; P.solid(-w / 2 + t / 2, 0, 0, t, d, h + .3); P.solid(w / 2 - t / 2, 0, 0, t, d, h + .3); P.solid(0, d / 2 - t / 2, 0, w, t, h + .3); [P.solid((x0 + x1) / 2 - w / 2, -d / 2 + t / 2, 0, x1 - x0, t, h + .3) for x0, x1 in ((0, po[0]), (po[2], w))]; P.solid(po[0] + .525 - w / 2, -d / 2 + t / 2, po[3], 1.05, t, h + .3 - po[3]); P.solid(0, 0, h, w, d, .5); P.solid(0, 0, h + .5, w, 2.4, 1.1)
    W_, D_ = w - .46, d - .46; P.solid(-W_ / 2 + .30, -.35, 0, .5, 1.9, 1.5); P.solid(.42, -.35, 0, .9, 2.1, .95); P.solid(-1.45, -.35, 0, .6, 1.1, .6); P.solid(-W_ / 2 + .22, 2.45, 0, .4, 1.2, 2.2); P.solid(2.2, D_ / 2 - .33, 0, 3.6, .66, 1.1); P.solid(W_ / 2 - .38, 1.9, 0, .76, .8, 1.9); P.solid(2.7, -1.0, 0, 1.2, 1.0, .9)
    P.olho((-1, -2.4, 1.6), (2, .6, 1.6), (-.6, 2.2, 1.6)); P.x['entra'] = 1; P.light((-1.2, 0, 2.5), 'ffe0b0', 6); P.light((2.4, 1.0, 2.5), 'ffe0b0', 6); P.light((po[0] + .5 - w / 2, -d / 2 - .4, 2.6), 'ffe0b0', 6); return P


def expo_b(L):
    """The pink stand of the beauty week: three round shelves of shampoo, varnish and scent under a mirror with bulbs."""
    P = Prefab(1.3, 1.3, 2.5, seed=8); b = P.b; n = (26, 12, 8)[L]; ROS, ROS2 = Mat('f0559a', .35), Mat('ffb3d3', .4); C = [Mat(c, .3) for c in ('8a4fc0', 'ffffff', 'e0322b', '2fb0c8', 'ffd21a', 'f27a1c')]; b.revolve([(.60, 0), (.60, .12), (.10, .16)], ROS, n, 'z', (0, 0, 0)); b.tube([(0, 0, .1), (0, 0, 1.7)], .07, ROS2, 8 if L == 0 else 5)
    for k, (z, r) in enumerate(((.42, .56), (.86, .46), (1.28, .36))):
        b.revolve([(0, z - .03), (r, z - .03), (r + .015, z), (r, z + .015), (0, z + .015)], ROS2, n, 'z', (0, 0, 0)); m = int(TAU * (r - .08) / (.115 if L == 0 else .3))
        for i in range(m if L < 2 else 0):
            a = TAU * i / m; x, y = (r - .08) * math.cos(a), (r - .08) * math.sin(a); c = C[(i // 3 + k) % 6]
            if L: b.box((x, y, z + .13), (.18, .18, .22), c); continue
            if k == 0: b.revolve([(.040, 0), (.044, .02), (.044, .17), (.018, .20), (.018, .245), (0, .245)], c, 8, 'z', (x, y, z + .015))
            elif k == 1: b.box((x, y, z + .085), (.07, .05, .14), c, .012, 1); b.box((x, y, z + .175), (.03, .03, .04), OURO_)
            else: b.revolve([(.026, 0), (.028, .05), (.012, .06), (.013, .13), (0, .135)], c, 7, 'z', (x, y, z + .015))
    b.box((0, 0, 1.98), (.92, .06, .62), ROS, .03 if L == 0 else 0, 2)
    for s in (-1, 1):
        G = Face(b, ((-.46 if s > 0 else .46), -.031 * s, 0), (s, 0, 0), 0); G.rect(.05, 1.73, .87, 2.23, Mat('fff0f7', .3, 0, 'sign'), .004); L < 2 and (plano(b, 'SEMANA DA', 'archivo', G, .46, 2.12, .085, VMG, .008, .74, 1 - L), plano(b, 'BELEZA', 'archivo', G, .46, 1.96, .15, Mat('e0207a', .4, 0, 'sign'), .008, .76, 1 - L), plano(b, 'GUANABELO', 'archivo', G, .46, 1.80, .075, VMG, .008, .74, 1 - L))
        if L == 0: [b.sphere((-.40 + .16 * i, -.05 * s, 2.29 if q else 1.68), .022, LUZ, 5, 7) for i in range(6) for q in (0, 1)]
    P.solid(0, 0, 0, 1.0, 1.0, 1.6); return P


# ------------------------------------------------------------------ what flies through the hall on the birthday, and the steel shutter the crowd shakes
def g_rolo(L):
    """Twelve rolls of toilet paper in their plastic."""
    P = Prefab(.36, .26, .42, seed=1); b = P.b; n = (12, 8, 5)[L]
    if L == 2: b.box((0, 0, .21), (.34, .23, .40), Mat('f2f4f6', .4)); return P
    for k in range(2):
        for i in range(3):
            for j in range(2): b.revolve([(.018, .0), (.052, .0), (.055, .006), (.055, .094), (.052, .1), (.018, .1)], Mat('fbfbf8', .85), n, 'z', (-.112 + .112 * i, -.056 + .112 * j, .02 + .2 * k)); L == 0 and b.revolve([(.018, .1), (.018, .0)], Mat('b98d56', .9), 8, 'z', (-.112 + .112 * i, -.056 + .112 * j, .02 + .2 * k))
    b.box((0, 0, .17), (.345, .232, .10), Mat('d8071f', .3), .01, 1); b.box((0, -.117, .17), (.20, .006, .07), Mat('ffe100', .3)); b.box((0, .117, .17), (.20, .006, .07), Mat('ffe100', .3)); P.solid(0, 0, 0, .34, .23, .33); return P


def g_arroz(L):
    """Five kilos of rice, lying on its belly."""
    P = Prefab(.30, .44, .13, seed=2); b = P.b; nx, ny = (8, 11) if L == 0 else (4, 11) if L == 1 else (2, 4)
    for s in (1, -1):
        G = [[(-.15 + .30 * i / nx, -.22 + .44 * j / ny, .062 + s * .060 * (1 - abs(2 * i / nx - 1) ** 3.2) ** .5 * (1 - abs(2 * j / ny - 1) ** 5) ** .5) for i in range(nx + 1)] for j in range(ny + 1)]; b.grid(G, Mat('f6f4ec', .4), s > 0)
    L < 2 and (b.box((0, -.01, .118), (.17, .15, .012), Mat('d8071f', .35), .004 if L == 0 else 0, 1), b.box((0, -.01, .124), (.12, .05, .006), Mat('ffe100', .35))); P.solid(0, 0, 0, .28, .42, .12); return P


def g_lata(L):
    """Twelve cans of beer in a tray."""
    P = Prefab(.40, .27, .14, seed=3); b = P.b; n = (12, 7, 4)[L]; b.box((0, 0, .02), (.40, .27, .04), Mat('b98d56', .8))
    if L == 2: b.box((0, 0, .08), (.38, .25, .11), Mat('d9a21a', .3)); return P
    for i in range(4):
        for j in range(3): b.revolve([(0, .004), (.026, .004), (.032, .014), (.032, .104), (.027, .118), (.027, .121), (0, .117)], (Mat('d9a21a', .22, .3), Mat('d8071f', .25, .3))[(i + j) % 2], n, 'z', (-.146 + .097 * i, -.084 + .084 * j, .008))
    P.solid(0, 0, 0, .39, .26, .13); return P


def g_oleo(L):
    P = Prefab(.09, .09, .28, seed=4); b = P.b; n = (12, 8, 5)[L]; b.revolve([(0, 0), (.040, 0), (.044, .01), (.044, .17), (.036, .20), (.015, .235), (.015, .255), (0, .255)], Mat('e8b020', .12), n, 'z'); b.revolve([(.0455, .05), (.0455, .14)], Mat('d8071f', .4), n, 'z'); b.revolve([(0, .28), (.017, .28), (.018, .25), (.018, .248)][::-1], Mat('d8071f', .4), n, 'z'); P.solid(0, 0, 0, .085, .085, .27); return P


def g_xampu(L):
    P = Prefab(.10, .07, .24, seed=5); b = P.b; b.box((0, 0, .09), (.085, .05, .18), Mat('8a4fc0', .2), .018 if L == 0 else 0, 2, None, (.92, .9)); b.box((0, 0, .205), (.045, .035, .05), Mat('f6f6f2', .3), .006 if L == 0 else 0, 1); L < 2 and b.box((0, -.0265, .09), (.06, .004, .09), Mat('ffe100', .4)); L < 2 and b.box((0, .0265, .09), (.06, .004, .09), Mat('ffe100', .4)); P.solid(0, 0, 0, .085, .05, .23); return P


def g_picanha(L):
    """A cap of sirloin on its tray, wrapped."""
    P = Prefab(.30, .22, .08, seed=6); b = P.b; b.box((0, 0, .012), (.30, .22, .024), Mat('f4f4f0', .6), .008 if L == 0 else 0, 1); n = (14, 8, 5)[L]
    c = [(.125 * math.cos(a) * (1 - .22 * math.sin(a)), .085 * math.sin(a)) for a in np.arange(n) * TAU / n]; V = [(x, y, .024) for x, y in c] + [(x * .86, y * .84, .066) for x, y in c]; b.add(V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], Mat('9a1c24', .3)); b.add(V[n:], [tuple(range(n))], Mat('b32a30', .28)); b.box((-.02, .055, .060), (.17, .035, .022), Mat('f3dfca', .35), .008 if L == 0 else 0, 1); L < 2 and b.box((.09, -.07, .034), (.07, .05, .004), Mat('ffe100', .5)); P.solid(0, 0, 0, .29, .21, .07); return P


def porta_gb(L):
    """One of the six leaves of the rolling shutter: slats of steel, 6 m wide."""
    P = Prefab(6.1, .10, .57, seed=9, air=1); b = P.b; A_ = Mat('c9ced3', .34, .8)
    if L == 2: b.box((0, 0, .285), (6.1, .04, .57), A_); return P
    m = 6 if L == 0 else 3; h = .57 / m; G = lambda s: [[(x, s * (.012 + .022 * math.sin(math.pi * (k % 3) / 2)), h * i + h * k / 3) for x in (-3.05, 3.05)] for i in range(m) for k in range(3)] + [[(x, s * .012, .57) for x in (-3.05, 3.05)]]; b.grid(G(-1), A_, False); b.grid(G(1), A_, True); [b.box((e * 3.05, 0, .285), (.09, .09, .57), Mat('6b7075', .45, .7)) for e in (-1, 1)]; return P


REG = dict(g_rolo=g_rolo, g_arroz=g_arroz, g_lata=g_lata, g_oleo=g_oleo, g_xampu=g_xampu, g_picanha=g_picanha, porta_gb=porta_gb, casa_tv=casa_tv, expo_b=expo_b, merc_gb=merc_gb, patio_gb=patio_gb, totem_gb=totem_gb, carr_gb=carr_gb, carr_gc=carr_gc)
if __name__ == '__main__': arch.run(REG)
