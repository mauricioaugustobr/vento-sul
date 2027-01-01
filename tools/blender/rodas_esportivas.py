"""Shared sports wheels. The outside face is +X, width and radius are 1.

The rig scales these axes independently. The rotor spins with the wheel,
whereas the companion caliper follows only the hub and steering.
"""
from math import cos, sin, tau

import numpy as np

from carkit import BLK, GUN, M4, Rx
from carlib import PAINT
from vslib import Builder, Mat, bake, reset


RUBBER = Mat('1c1d20', .81)
CROWN = Mat('232428', .87)
LIP = Mat('d5d8dc', .21, .91)
BARREL = Mat('303338', .43, .74)
ROTOR = Mat('999a98', .43, .78)
BELL = Mat('575b60', .42, .67)
CAP = Mat('182433', .29, .41)

# Count, brushed face and recessed flank. Keep enough diffuse light in
# the darker finishes to show the spokes in the mobile sky reflection.
STYLES = {
    'forja': (5, Mat('c5c8ce', .28, .79), Mat('656a74', .33, .78)),
    'dupla': (5, Mat('a7afbc', .24, .83), Mat('343a46', .31, .74)),
    'turbina': (7, Mat('c09a69', .31, .79), Mat('645042', .36, .73)),
    'trama': (8, Mat('999fa7', .25, .86), Mat('494c51', .37, .77)),
    'vetor': (5, Mat('c2c9ce', .22, .90), Mat('29303a', .27, .61)),
}


def tire(b, lod):
    if lod == 2:
        b.revolve([(.74,.43), (.92,.49), (1,.34), (1,-.34),
                   (.92,-.49), (.74,-.43)], RUBBER, 12)
        return
    if lod == 1:
        b.revolve([(.739,.435), (.83,.49), (.926,.48), (.977,.419),
                   (1,.301), (1,-.301), (.977,-.419), (.92,-.487),
                   (.74,-.44)], RUBBER, 20)
        return
    # Reinforced bead, rim protector, embossed sidewall and four deep
    # drainage channels. The outer blocks alternate across the shoulders.
    half = [(.732,.406), (.758,.462), (.796,.49), (.809,.5),
            (.824,.495), (.896,.493), (.928,.479), (.962,.447),
            (.987,.381), (.996,.302), (.975,.293), (.975,.255),
            (.998,.246), (1,.115), (.975,.105), (.975,.068), (1,.058)]
    profile = half + [(r, -x) for r, x in reversed(half)]
    rows = []
    for j, (r, x) in enumerate(profile):
        k = min(j, len(profile) - j - 1)
        ring = []
        for i in range(44):
            a = tau * i / 44 + max(abs(x) - .30, 0) * .34
            radius = r - (.014 if k == 8 else .007 if k == 7 else 0) * (i % 2)
            ring.append((x, radius * cos(a), radius * sin(a)))
        rows.append(ring)

    def compound(j, _):
        k = min(j, len(profile) - j - 2)
        return BLK if k in (10, 14) else CROWN if k > 6 else RUBBER

    b.grid(rows, RUBBER, closed_v=True, matfn=compound)


def barrel(b, lod, face):
    if lod == 2:
        b.revolve([(.75,.44), (.63,.45), (0,.34)], face, 12,
                  matfn=lambda j, _: face if j == 0 else BARREL)
        return
    if lod == 1:
        b.revolve([(.76,.44), (.714,.472), (.675,.39), (.68,-.45)], face, 20,
                  matfn=lambda j, _: face if j < 2 else BARREL, flip=False)
        b.revolve([(.697,-.16), (0,-.16)], BLK, 14)
        b.revolve([(.572,.014), (0,.014)], BELL, 16)
        return
    b.revolve([(.754,.438), (.754,.464), (.742,.477), (.715,.477),
               (.698,.457), (.685,.384), (.66,.11), (.67,-.412), (.74,-.458)],
              face, 44, matfn=lambda j, _: LIP if j in (1, 2) else face if j < 5 else BARREL,
              flip=False)
    b.revolve([(.689,-.21), (0,-.21)], BLK, 22)
    # Twin friction plates with an open ventilation gap at the outer
    # edge, concentric wear bands and staggered cross-drilling recesses.
    b.revolve([(.565,-.11), (.59,-.105), (.59,-.077), (.548,-.077),
               (.548,-.037), (.59,-.037), (.59,.006), (.578,.014),
               (.553,.014), (.34,.014), (.313,.014), (.298,.072), (0,.072)],
              ROTOR, 32, matfn=lambda j, _: BLK if j in (2, 3, 4)
              else BELL if j in (7, 9, 10, 11) else ROTOR)
    for i in range(12):
        for j, radius in enumerate((.40, .46, .52)):
            a = tau * i / 12 + j * .086
            b.revolve([(.013,0), (0,0)], BLK, 5, 'x',
                      (.016, radius * cos(a), radius * sin(a)))


def spoke(b, angle, sections, face, flank, lod, insert=False):
    """Forged cross-section along (radius, half-width, offset, outer X)."""
    if lod == 1:
        profile = [(-1,.96), (-.9,0), (.9,0), (1,.96)]
    else:
        profile = [(-.82,1), (-1,.29), (-.89,.09), (-.69,0),
                   (.69,0), (.89,.09), (1,.29), (.82,1)]
    rows = []
    for radius, width, offset, x in sections:
        thickness = .155 - .064 * radius
        rows.append([(x - depth * thickness, offset + side * width, radius)
                     for side, depth in profile])
    q = Builder()
    # The broad blades have a contrasting inlay bordered by two milled edges.
    def material(_, j):
        if lod:
            return face if (j == 1) != insert else flank
        if j == 3:
            return flank if insert else face
        return LIP if j in (2, 4) else flank
    q.grid(rows, face, closed_v=True, matfn=material, flip=True)
    b.merge(q, M4(Rx(angle)))


def spokes(b, style, lod):
    count, face, flank = STYLES[style]
    for i in range(count):
        angle = i * tau / count
        if style == 'forja':
            # Broad concave five-spoke with a waisted centre and flared end.
            path = [(.16,.083,0,.293), (.34,.068,0,.31), (.54,.051,0,.397),
                    (.661,.087,0,.442), (.698,.126,0,.447)]
        elif style == 'turbina':
            # Swept bronze blades. Both flanks disappear inside the barrel.
            path = [(.15,.056,0,.294), (.29,.078,-.047,.325), (.44,.075,-.059,.39),
                    (.581,.067,.018,.432), (.681,.115,.10,.441)]
        elif style == 'vetor':
            path = [(.154,.079,0,.309), (.32,.090,-.03,.339), (.49,.146,0,.407),
                    (.592,.171,.068,.444), (.659,.172,.11,.45)]
        else:
            # A split Y meets near the hub. A finer lattice meets again at
            # the neighbouring spoke and leaves an open diamond at the lip.
            split = style == 'dupla'
            for side in (-1, 1):
                path = [(.153,.042,.037,.298), (.319,.034,.042,.32),
                        (.49,.027,.088,.379), (.64,.028,.158,.432),
                        (.69,.04,.169,.445)] if split else [
                        (.156,.027,.015,.306), (.31,.026,.057,.339),
                        (.452,.019,.182,.393+.012*side), (.593,.023,.134,.432),
                        (.692,.034,.105,.445)]
                path = [(r, w, offset * side, x) for r, w, offset, x in path]
                spoke(b, angle, path[::2] if lod else path, face, flank, lod)
            continue
        spoke(b, angle, path[::2] if lod else path, face, flank, lod, style == 'vetor')


def hub(b, lod, face):
    if lod:
        b.revolve([(.203,.084), (.203,.325), (.083,.336), (0,.336)], face, 10,
                  matfn=lambda j, _: CAP if j == 2 else face)
        return
    b.revolve([(.194,.056), (.204,.245), (.192,.313), (.171,.326),
               (.155,.31), (.09,.31), (.081,.341), (.071,.35), (0,.35)],
              face, 24, matfn=lambda j, _: face if j < 6 else LIP if j == 6 else CAP)
    for i in range(5):
        a = tau * (i + .5) / 5
        b.revolve([(.031,0), (.031,.012), (.023,.017), (.022,.033),
                   (.018,.037), (0,.037)], BLK, 6, 'x', (.304,.124*cos(a),.124*sin(a)),
                  matfn=lambda j, _: BLK if j < 2 else GUN if j == 2 else LIP)


def caliper(lod):
    """Floating clear of the two friction plates. In game space the
    casting sits behind the left wheel, with its visible face at +X."""
    b = Builder()

    def casting(section, start, end, steps, material=PAINT, taper=0.):
        # Closed curved extrusion in axial / radial coordinates. Round off
        # each end of the outer pad without crossing the rotor clearance.
        rings = []
        for i, a in enumerate(np.linspace(start, end, steps + 1)):
            k = 1 - taper if i == 0 or i == steps else 1
            rings.append([(x, (.5+(r-.5)*k)*cos(a), (.5+(r-.5)*k)*sin(a))
                          for x, r in section])
        b.grid(rings, material, closed_v=True, flip=True)
        b.poly(rings[0], material, flip=True)
        b.poly(rings[-1], material)

    pad = [(.029,.375), (.127,.375), (.147,.406), (.147,.56),
           (.122,.603), (.029,.603)]
    casting(pad, -.441, .441, 4 if lod else 8, taper=.32)
    if not lod:
        casting([(-.19,.39), (-.12,.39), (-.12,.612), (-.19,.612)],
                -.406, .406, 5, BARREL)
        for sign in (-1, 1):
            a = sign * .253
            # Two bridges over the ventilated edge leave the central slot
            # open. The rotor radius is .59, the wheel barrel starts at .66.
            casting([(-.179,.597), (.117,.597), (.097,.637), (-.158,.637)],
                    a-.101, a+.101, 2)
            base = (.145,.489*cos(a),.489*sin(a))
            b.revolve([(.066,0), (.062,.016), (.051,.024), (.029,.024),
                       (.023,.019), (0,.019)], PAINT, 12, 'x', base,
                      matfn=lambda j, _: PAINT if j < 3 else GUN)
            b.revolve([(.016,.017), (.016,.024), (0,.026)], LIP, 6, 'x', base)
        for r in (.46,.492,.524):
            casting([(.144,r-.008),(.157,r-.008),(.157,r+.008),(.144,r+.008)],
                    -.108, .108, 3, BELL)
    return b


def add_sports_wheels(glb):
    for style, (_, face, _) in STYLES.items():
        for lod in range(3):
            reset()
            b = Builder()
            tire(b, lod)
            barrel(b, lod, face)
            if lod != 2:
                spokes(b, style, lod)
                hub(b, lod, face)
            ob = b.to_obj(style, weld=1e-5)
            mesh = bake(ob, angle=42, rays=(18, 8, 4)[lod], dist=.53, power=.71, fan=True)
            glb.mesh(f'{style}.{lod}', mesh)
    for lod in (0, 1):
        reset()
        ob = caliper(lod).to_obj('pinca', weld=1e-5)
        glb.mesh(f'pinca.{lod}', bake(ob, angle=36, rays=12, dist=.18, fan=True))
