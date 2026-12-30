"""Guanabela's City Hall, a study of the concrete sun shades of Cidade Nova.

Run "python tools/blender/prefeitura.py all --out assets-src/b/x_prefeitura.glb"
with bpy and SciPy available, then "node tools/pack.mjs b". The two fonts in
assets-src/fontes are the project's Archivo Black 400 (archivo.ttf) and
Barlow Condensed 700 (barlow.ttf), unpacked from @fontsource's Latin WOFFs.
"""
import math
import numpy as np
import arch
from arch import ALU, GLM, GLT, IRON, LAMP, METAL, Face, Mat, Prefab, faces, flat_roof
from bebida import plano


STONE = Mat('dedbcf', .87, 0, 'wall')
RIB = Mat('f1efe6', .84, 0, 'wall')
RECESS = Mat('6f7c7a', .76)
FLOOR = Mat('b8b9ac', .89, 0, 'wall')
PORTAL = Mat('154a80', .39, .18)
BLUE = Mat('054384', .44, 0, 'sign')
INK = Mat('fafafa', .29, 0, 'sign')
CYAN = Mat('36c1e4', .37, 0, 'sign')
GOLD = Mat('e4b351', .33, .72)


def bandeira(P, L, x, name):
    """Three flags cut from one folded sheet each. The shader supplies the wind."""
    b, y = P.b, -10.1
    h = 11.3 if name == 'BR' else 10.55
    b.box((x, y, .29), (.82, .82, .48), STONE)
    b.tube([(x, y, .45), (x, y, h)], .072, ALU, 10 if not L else 5)
    P.solid(x, y, .06, .82, .82, .47)
    P.solid(x, y, .53, .16, .16, h - .53)
    if not L:
        b.sphere((x, y, h), .13, GOLD, 6, 10)
        b.tube([(x + .092, y, .54), (x + .092, y, h - .2)], .014, IRON, 4)
        b.revolve([(.23, 0), (.23, .05), (.13, .17), (.13, .4)], METAL, 12, 'z', (x, y, .53))

    # Each slice of fabric has the very same warp on either side of its
    # printed outlines. No rectangular decals or free-floating emblems.
    fabric = {k: Mat(c, .84, 0, 'cloth', .79) for k, c in
              dict(g='009646', b='163e91', w='f8f9f4', a='4caee4', y='ffda28', r='c22b30').items()}
    def point(u, v):
        return (x + .07 + u * 3.56, y + .23 * math.sin(8*u) + .07 * math.sin(14*u) * u,
                h - .27 - v * 2.36 - .26 * u + .1 * math.sin(9*u))

    # Vertical strips composing the field, the saltire or lozenge and the
    # small heraldic silhouettes. The two sides share every seam.
    def stripes(u):
        d = abs(u - .5)
        if name == 'BR':
            a = max(0, .42 - d)
            return [(0, 'g'), (.5-a, 'y'), (.5+a, 'g'), (1, '')]
        if name == 'RJ':
            return [(0, 'a' if u < .5 else 'w'), (.5, 'w' if u < .5 else 'a'), (1, '')]
        w = .084
        return [(0, 'w'), (max(0, .5-d-w), 'a'), (.5 - max(0, d-w), 'w'),
                (.5 + max(0, d-w), 'a'), (min(1, .5+d+w), 'w'), (1, '')]

    def piece(points, colour):
        # Both faces remain visible from the plaza and the entrance.
        face = list(range(len(points)))
        b.add(points, [face, face[::-1]], fabric[colour])

    n = (20, 12, 4)[L]
    us = sorted(set(np.linspace(0, 1, n+1)) | {.08, .416, .5, .584, .92})
    for u, v in zip(us, us[1:]):
        a, c, mid = stripes(u), stripes(v), stripes((u+v)/2)
        for i, (_, color) in enumerate(mid[:-1]):
            if mid[i+1][0] - mid[i][0] < 1e-5:
                continue
            part = [point(u, a[i][0]), point(u, a[i+1][0]), point(v, c[i+1][0]), point(v, c[i][0])]
            piece(list(dict.fromkeys(part)), color)
    if L == 2:
        return

    # Follow the fabric with the printed motifs. The free end is left loose.
    def badge(shape, color, layer=0):
        for side in (-1, 1):
            points = []
            for u, v in shape:
                a, d, z = point(u, v)
                points.append((a, d + side * (.045 + layer * .025), z))
            piece(points, color)
    if name == 'BR':
        for i in range(8):
            a, c = (i-4)/4, (i-3)/4
            r = lambda t: .188 * math.sqrt(max(0, 1-t*t))
            badge(list(dict.fromkeys([(.5+.125*a,.5-r(a)), (.5+.125*a,.5+r(a)),
                                     (.5+.125*c,.5+r(c)), (.5+.125*c,.5-r(c))])), 'b')
        badge([(.38,.44),(.44,.44),(.50,.46),(.57,.5),(.62,.55),(.61,.58),
               (.55,.52),(.49,.49),(.44,.47),(.38,.47)], 'w', 1)
    else:
        color = 'r' if name == 'RIO' else 'g'
        badge([(.39,.34),(.61,.34),(.6,.59),(.5,.7),(.4,.59)], color)
        badge([(.39,.34),(.38,.24),(.45,.28),(.5,.21),(.55,.28),(.62,.24),(.61,.34)],
              'r' if name == 'RIO' else 'y')
        badge([(.44,.4),(.56,.4),(.55,.56),(.50,.62),(.45,.56)], 'w', 1)
        badge([(.45,.53),(.49,.44),(.51,.5),(.53,.47),(.55,.53)], color, 2)


def calcada(P, L):
    """A thin granite podium, with two inlaid waves recalling the seafront."""
    b = P.b
    b.box((0, 0, .055), (65, 22.4, .15), FLOOR)
    P.solid(0, 0, -.02, 65, 22.4, .15)
    if L == 2:
        return
    for x in (-31.8, 31.8):
        b.box((x, 0, .138), (.23, 22.4, .02), RECESS)
    for y in (-9.55, 9.55):
        for phase, color in ((-.42, PORTAL), (.42, RIB)):
            path = [[(x, y + phase + .52*math.sin(x*1.13) + dz, .165) for dz in (0, .37)]
                    for x in np.linspace(-31.6, 31.6, 171 if not L else 85)]
            b.grid(path, color)


def letreiro(P, L):
    """The city's name on a deep blue projecting fascia over the entrance."""
    b = P.b
    b.box((0, -7.82, 3.73), (21.4, 6.12, .46), STONE)
    P.solid(0, -7.82, 3.5, 21.4, 6.12, .46)
    b.box((0, -10.69, 5.3), (21.4, .58, 3.35), BLUE)
    P.solid(0, -10.69, 3.625, 21.4, .58, 3.35)
    F = Face(b, (0, -10.98, 0), (1, 0, 0))
    F.rect(-10.7, 3.66, 10.7, 3.83, CYAN, .03)
    if L == 2:
        return
    plano(b, 'RIO', 'archivo', F, -7.3, 5.36, 1.92, INK, .06, 4.98)
    F.rect(-4.11, 4.28, -4.025, 6.44, CYAN, .04)
    plano(b, 'PREFEITURA', 'archivo', F, 3.06, 5.93, .99, INK, .06, 12.7)
    plano(b, 'CENTRO ADMINISTRATIVO SÃO SEBASTIÃO', 'barlow', F, 3.06, 4.675, .64, INK, .06, 12.9)
    for x in (-9, -4.5, 0, 4.5, 9):
        b.box((x, -9.62, 3.47), (1.44, .24, .065), LAMP)
        if abs(x) != 4.5:
            P.light((x, -9.67, 3.33), 'ffe8bb', 7.5)


def prefeitura_rj(L):
    """An arcade, a recessed glass lobby and a shaded office slab."""
    P = Prefab(65, 22.4, 38.25, seed=1582, sombra=3.8)
    b = P.b
    calcada(P, L)
    # Level entrance, set back from both colonnades.
    for F in faces(b, 55.2, 9.6):
        F.glass(0, .14, F.L, 4.56, 0, GLT, 'saguao', int(F.L/1.45), 1, 3)
        if L < 2:
            F.box(0, .13, F.L, .4, 0, .08, RECESS)
            F.box(0, 2.87, F.L, 2.96, 0, .07, ALU)
    P.solid(0, 0, .13, 55.2, 9.6, 4.43)
    for side in (-1, 1):
        for x in range(-28, 29, 8):
            y = side * 6.35
            b.box((x, y, 2.4), (1.03, 1.13, 4.54), STONE)
            P.solid(x, y, .13, 1.03, 1.13, 4.54)
            if not L:
                b.box((x, y, .47), (1.14, 1.23, .68), RECESS)
                b.box((x, y, .82), (1.19, 1.28, .06), METAL)
        for x in (-23, -14, 14, 23):
            b.box((x, side*5.87, 4.51), (2.2, .21, .11), LAMP)
            P.light((x, side*6.25, 4.3), 'ffeacc', 8)
    if L < 2:
        for x in (-2.7, 0, 2.7):
            b.box((x, -4.885, 1.55), (.095, .12, 2.84), ALU)
            if not L:
                for sign in (-1, 1):
                    a = x + .14 * sign
                    b.tube([(a,-4.84,.86),(a,-4.98,.86),(a,-4.98,1.92),(a,-4.84,1.92)], .024, ALU)
    # Both long elevations have a continuous grid of dark glazing behind
    # pale vertical fins. The lower edge floats over the pedestrian arcade.
    floors, step = 9, 3.13
    top = 5.22 + step*floors
    b.box((0, 0, 4.89), (60, 15.8, .74), STONE)
    P.solid(0, 0, 4.52, 60, 15.8, top - 4.52)
    for sign in (-1, 1):
        F = Face(b, (0, -sign*6.88, 0), (sign, 0, 0))
        if not L:
            for i in range(floors):
                z = 5.22 + i*step
                F.glass(-28, z+.41, 28, z+step, 0, GLM, 'escritorio', 34, 0, 3)
                F.box(-28, z, 28, z+.48, -.02, .45, RECESS)
                F.box(-28, z+.27, 28, z+.46, .45, .67, STONE)
        else:
            F.glass(-28, 5.22, 28, top, 0, GLM, 'fachada', floors=floors, sp=.2, spc=1)
        for x in range(-28, 29, 4):
            F.box(x-.345, 5.22, x+.345, top, -.04, 1.05, RIB)
        # Side service cores and a recessed horizontal joint on each floor.
        b.box((29*sign, 0, (top+5.22)/2), (2.05, 15.78, top-5.22), STONE)
        G = Face(b, (30.025*sign, 0, 0), (0, sign, 0))
        if L < 2:
            for j in range(floors):
                z = 5.22 + step*j
                G.rect(-7.84, z+.1, 7.84, z+.165, RECESS, .035)
                for x in (-4, 4):
                    G.glass(x-.51, z+.88, x+.51, z+2.76, .035, GLT, 'escritorio', 1, 0, 3)
            for x in (-6.15, 6.15):
                G.box(x-.25, 5.22, x+.25, top, 0, .33, RIB)
    b.box((0, 0, top+.17), (60.7, 16.4, .4), STONE)
    flat_roof(b, 60.7, 16.4, top+.37, P.rg, L, par=.74, pm=RIB, clutter=0)
    P.solid(0, 0, top-.03, 60.7, 16.4, .4)
    for s in (-1, 1):
        P.solid(0, s*8.11, top+.37, 60.7, .18, .74)
        P.solid(s*30.26, 0, top+.37, .18, 16.4, .74)
        b.box((s*15, 0, top+2.02), (9, 7, 3.3), RECESS)
        b.box((s*15, 0, top+3.8), (9.5, 7.5, .28), STONE)
        P.solid(s*15, 0, top+.37, 9, 7, 3.57)
        if L < 2:
            for n in range(6):
                b.box((s*15, -3.61, top+1.1+.32*n), (7.7, .19, .12), METAL)
    letreiro(P, L)
    for x, name in ((-28,'RJ'), (-22,'BR'), (-16,'RIO')):
        bandeira(P, L, x, name)
    return P


if __name__ == '__main__':
    arch.run(dict(prefeitura_rj=prefeitura_rj))
