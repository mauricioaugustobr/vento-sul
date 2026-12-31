"""Vehicle line-up. Run: python cars.py [name ...] [--preview]"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carlib import *
from props import loft, slab, chaikin

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets-src')


def marujo():
    """Marujo: three-box family sedan. Also the base for the taxi and the patrol car."""
    L, W = 4.52, 1.80
    hw = W / 2
    s = dict(L=L, W=W, wr=.322, ww=.215, arch=.385, track=.775, wheel='five',
             axles=[dict(s=.86), dict(s=3.52)],
             levels=[
                 dict(w=.80, f=.20, r=.24, df=.5, dr=.4, z=[(0, .19), (L, .22)], mat='black'),
                 dict(w=.858, f=.10, r=.12, z=[(0, .20), (.9, .185), (3.6, .185), (L, .25)], mat='black'),
                 dict(w=.884, f=.025, r=.045, z=[(0, .27), (.9, .27), (3.6, .28), (L, .34)], mat='black'),
                 dict(w=.897, f=.0, r=.0, z=[(0, .42), (1, .46), (3.4, .49), (L, .52)]),
                 dict(w=.900, f=.012, r=.012, z=[(0, .53), (1, .63), (3.4, .69), (L, .70)], cz=.2),
                 dict(w=.880, f=.035, r=.03, z=[(0, .60), (1, .72), (3.4, .80), (L, .84)], cz=.6, sharp=False),
                 dict(w=.842, f=.085, r=.05, z=[(0, .68), (1, .84), (3.4, .93), (L, .955)], cz=1, sharp=True)],
             barrel=.045,
             top=dict(z=[(0, .665), (.35, .755), (1.15, .87), (2.4, .925), (3.6, .955), (L, .965)],
                      crown=[(0, .035), (.8, .062), (1.4, .05), (3.4, .03), (4.1, .035), (L, .02)], round=.045,
                      creases=[(.014, .42, .60, .3, 1.45, .03)]),
             cabin=dict(w=.775, f=1.13, r=4.02, df=.42, dr=.42, nf=2.5, nr=2.6, tumble=.3, barrel=.06),
             roof=dict(w=.575, f=1.93, r=3.30, df=.22, dr=.25, z=[(1.93, 1.385), (2.45, 1.43), (3.3, 1.385)], crown=.035),
             pillars=(.72, .86, 1.42, 1.50, 2.12, 2.42),
             flares=[(.86, .385, .012, .10), (3.52, .385, .014, .12)],
             floor=.27, seats=dict(x=.37, wheel=(1.86, .90), rows=[dict(s=2.33, z=.30), dict(s=3.12, z=.33, xs=(0,), w=1.2, rake=20)]))
    s['gaps'] = [
        dict(axis='x', pts=[(1.42, .86), (1.40, .62), (1.41, .36), (1.46, .245)]),
        dict(axis='x', pts=[(2.44, .90), (2.44, .245)]),
        dict(axis='x', pts=[(1.46, .245), (2.44, .245), (3.02, .245)]),
        dict(axis='x', pts=[(3.44, .915), (3.42, .80), (3.30, .60), (3.10, .42), (3.02, .245)], smooth=True),
        dict(axis='z', pts=[(-.70, .37), (-.735, .7), (-.74, 1.12), (-.70, 1.32)], n=30), dict(axis='z', pts=[(.70, .37), (.735, .7), (.74, 1.12), (.70, 1.32)], n=30),
        dict(axis='z', pts=[(-.70, .37), (-.4, .27), (0, .235), (.4, .27), (.70, .37)], n=40, smooth=True),
        dict(axis='z', pts=[(-.68, 3.88), (-.70, 4.1), (-.69, 4.36)], n=20), dict(axis='z', pts=[(.68, 3.88), (.70, 4.1), (.69, 4.36)], n=20),
        dict(axis='y', pts=[(-.69, .90), (-.60, .60), (.60, .60), (.69, .90)], sgn=1, n=60)]

    s['pockets'] = dict(
        head=Pocket([(.43, .548), (.60, .552), (.800, .598), (.824, .706), (.66, .684), (.452, .636)], -1, .024, .062, True, far=HEAD),
        grille=Pocket([(-.36, .468), (.36, .468), (.398, .54), (.378, .612), (-.378, .612), (-.398, .54)], -1, .03, .045, mat=TRIM, far=TRIM),
        low=Pocket([(-.50, .232), (.50, .232), (.56, .30), (.50, .362), (-.50, .362), (-.56, .30)], -1, .03, .05, mat=TRIM, far=TRIM),
        fog=Pocket([(.64, .285), (.785, .305), (.775, .385), (.65, .368)], -1, .022, .036, True, mat=TRIM),
        tail=Pocket([(.40, .718), (.60, .700), (.806, .694), (.818, .832), (.62, .850), (.41, .838)], 1, .022, .036, True, far=TAIL),
        nook=Pocket([(-.27, .585), (.27, .585), (.25, .742), (-.25, .742)], 1, .022, .014, mat=PAINT, shrink=.97),
        dif=Pocket([(-.55, .25), (.55, .25), (.60, .31), (.52, .37), (-.52, .37), (-.60, .31)], 1, .03, .04, mat=TRIM, far=TRIM))
    s['gaps'].append(kit.fuel_door(3.62, .74))

    def det(c):
        P = c.sp['pockets']; kit.arch_lip(c, PAINT, .020, .006)
        kit.lamp_head(c, P['head'], [(.520, .598, .036), (.622, .614, .036)], [([(.452, .564), (.60, .570), (.790, .612)], .0055)], [([(.700, .658), (.806, .682)], .007)])
        kit.grille(c, P['grille'], 4, .0055, DARKMET, frame=CHROME, net=.034); kit.emblem(c, 0, .54, -1, .036, .008); kit.grille(c, P['low'], 2, .006, DARKMET, net=.036); kit.lamp_head(c, P['fog'], [(.712, .336, .026)])
        kit.lamp_tail(c, P['tail'], [([(.425, .774), (.800, .768), (.806, .824), (.432, .828)], 16, 3, TAIL), ([(.62, .714), (.798, .710), (.800, .757), (.62, .761)], 8, 2, (INDL, INDR)), ([(.424, .734), (.60, .722), (.60, .762), (.425, .767)], 8, 2, REV)], [([(.425, .771), (.60, .767), (.80, .763)], .0045, TAIL)])
        kit.grille(c, P['dif'], 0, net=.036); c.both('y', [(.64, .345), (.80, .352), (.80, .378), (.64, .372)], TAIL, off=.003, thick=.006, sgn=1, nu=5, nv=2)
        kit.plate(c, (.40, .662), lift=(.012, -.002)); kit.lettering(c, 'MARUJO', .225, .80, 1, .026, CHROME); kit.lettering(c, '1.6', -.225, .80, 1, .026, CHROME); kit.emblem(c, 0, .80, 1, .034)
        kit.mirror(c, 1.52, .945); kit.handle(c, 2.25, .77); kit.handle(c, 3.22, .80); kit.exhaust(c, (.52,), .245, .028, .0, 1.35); kit.wipers(c, [(.06, .56, .58), (-.56, -.06, -.02)])
        kit.fin(c, 3.10); kit.beads(c, CHROME, .0045); kit.rear_brake(c, .13, 1.318); kit.sensors(c, (.24, .66), .455, 1); kit.skirt(c, 1.32, 3.06, .215, .020, .03)
    s['details'] = det
    return s



def quad(x0, x1, z0, z1, dx0=0., dz0=0., dz1=0.):
    """Four corners from bottom-left; dx0 slants the inner edge, dz lifts the outer end."""
    return [(x0, z0), (x1, z0 + dz0), (x1, z1 + dz1), (x0 + dx0, z1)]


def door_gaps(a, b, c, zt, zb, wheel=None):
    """Front door a..b, rear door b..c (c None for two-door cars)."""
    g = [dict(axis='x', pts=[(a, zt - .04), (a - .015, (zt + zb) / 2), (a + .03, zb)]), dict(axis='x', pts=[(b, zt), (b, zb)]),
         dict(axis='x', pts=[(a + .03, zb), (b, zb)])]
    if c:
        g += [dict(axis='x', pts=[(b, zb), (c - .32, zb)]),
              dict(axis='x', pts=[(c, zt), (c - .02, zt - .12), (c - .13, zt - .32), (c - .28, zt - .48), (c - .32, zb)], smooth=True)]
    return g


def hood_gaps(x0, x1, q0, q1, qn):
    sd = [(x0, q0), (lerp(x0, x1, .55), lerp(q0, q1, .4)), (x1, q1)]
    m = lambda p: [(-a, b) for a, b in p]
    return [dict(axis='z', pts=sd, n=30), dict(axis='z', pts=m(sd), n=30),
            dict(axis='z', pts=[(-x0, q0), (-x0 * .55, (q0 + qn * 2) / 3), (0, qn), (x0 * .55, (q0 + qn * 2) / 3), (x0, q0)], n=40, smooth=True)]


def lerp(a, b, t): return a + (b - a) * t


def pipoca():
    """Pipoca: the little city hatchback everyone learned to drive in."""
    L, W = 3.72, 1.66; hw = W / 2
    s = dict(L=L, W=W, wr=.29, ww=.18, arch=.345, track=.715, wheel='steel', demo='e8b923',
             axles=[dict(s=.70), dict(s=3.10)], barrel=.05,
             levels=[
                 dict(w=.74, f=.16, r=.17, df=.45, dr=.3, z=[(0, .20), (L, .23)], mat='black'),
                 dict(w=.795, f=.06, r=.07, z=[(0, .21), (.8, .19), (2.9, .19), (L, .26)], mat='black', dr=.35),
                 dict(w=.815, f=.0, r=.0, z=[(0, .34), (.8, .30), (2.9, .30), (L, .38)], mat='black', dr=.35),
                 dict(w=.825, f=.0, r=.0, z=[(0, .47), (1, .47), (2.8, .50), (L, .52)], dr=.36),
                 dict(w=.830, f=.03, r=.02, z=[(0, .58), (1, .66), (2.8, .70), (L, .72)], cz=.3, dr=.36),
                 dict(w=.812, f=.065, r=.05, z=[(0, .68), (1, .80), (2.8, .86), (L, .90)], cz=.7, dr=.36),
                 dict(w=.775, f=.12, r=.10, z=[(0, .75), (1, .89), (2.8, .97), (L, 1.0)], cz=1, sharp=True, dr=.36)],
             top=dict(z=[(0, .70), (.35, .80), (.95, .915), (2, .965), (L, 1.01)], crown=[(0, .04), (.7, .06), (1.2, .05), (L, .02)], round=.05),
             cabin=dict(w=.725, f=.90, r=3.60, df=.40, dr=.30, nf=2.5, nr=3.2, tumble=.35, barrel=.06),
             roof=dict(w=.565, f=1.52, r=3.30, df=.2, dr=.2, z=[(1.52, 1.44), (2.1, 1.49), (3.3, 1.44)], crown=.03, nr=3.4),
             pillars=(.72, .86, 1.36, 1.44, 1.86, 2.36), body_p=(.62, .84, 1.36, 1.44, 1.9, 2.3),
             flares=[(.70, .345, .014, .09), (3.10, .345, .014, .1)],
             floor=.29, seats=dict(x=.34, wheel=(1.50, .92), rows=[dict(s=1.93, z=.34), dict(s=2.68, z=.36, xs=(0,), w=1.1, rake=20)]))
    s['gaps'] = door_gaps(1.13, 2.02, 2.98, .92, .245) + hood_gaps(.60, .66, .33, 1.02, .22) + [
        dict(axis='y', pts=[(-.60, 1.0), (-.63, .80), (-.60, .50), (.60, .50), (.63, .80), (.60, 1.0)], sgn=1, n=70)]

    s['pal'] = dict(seat='55585c', lin='a3a19a', door='4a4b4d'); s['handle_mat'] = TRIM
    s['pockets'] = dict(
        head=Pocket([(.425, .580), (.712, .612), (.732, .690), (.716, .756), (.455, .742), (.425, .66)], -1, .045, .062, True, far=HEAD),
        grille=Pocket([(-.30, .600), (.30, .600), (.335, .637), (.32, .674), (-.32, .674), (-.335, .637)], -1, .022, .03, mat=TRIM, far=TRIM),
        low=Pocket([(-.45, .355), (.45, .355), (.478, .403), (.45, .452), (-.45, .452), (-.478, .403)], -1, .026, .042, mat=TRIM),
        blink=Pocket([(.54, .374), (.668, .378), (.668, .434), (.54, .430)], -1, .014, .022, True),
        tail=Pocket([(.560, .706), (.732, .700), (.740, .86), (.728, .984), (.578, .998), (.566, .86)], 1, .028, .036, True, far=TAIL),
        nook=Pocket([(-.25, .545), (.25, .545), (.23, .695), (-.23, .695)], 1, .022, .012, mat=PAINT, shrink=.97))
    s['gaps'].append(kit.fuel_door(3.26, .78, .065))

    def det(c):
        P = c.sp['pockets']; kit.arch_lip(c, PAINT, .018, .005); I = (INDL, INDR)
        kit.lamp_head(c, P['head'], [(.562, .664, .060)], [], [([(.676, .640), (.700, .690), (.694, .735)], .011)])
        kit.grille(c, P['grille'], 1, .006, CHROME); kit.emblem(c, 0, .637, -1, .031, .006); kit.grille(c, P['low'], 2, .006, DARKMET); kit.lamp_tail(c, P['blink'], [([(.548, .382), (.660, .386), (.660, .426), (.548, .422)], 6, 2, I)], deep=.012)
        kit.lamp_tail(c, P['tail'], [([(.582, .845), (.722, .842), (.716, .968), (.590, .980)], 5, 5, TAIL), ([(.578, .780), (.722, .776), (.722, .836), (.582, .839)], 5, 2, I), ([(.576, .716), (.720, .712), (.721, .770), (.578, .774)], 5, 2, REV)])
        kit.plate(c, (.40, .618), lift=(.012, -.001)); kit.lettering(c, 'Pipoca', .36, .775, 1, .034, CHROME, f='pacifico-latin-400'); kit.emblem(c, 0, .79, 1, .030)
        kit.mirror(c, 1.24, .985, .06, (.085, .075, .12), BLACK, BLACK, False); kit.handle(c, 1.86, .80, .13); kit.handle(c, 2.80, .82, .13); kit.exhaust(c, (.42,), .245, .022)
        kit.blade(c, 3.20, 3.40, lambda x: float(c.roof_z(x, 3.24)) - .012, .50, -.02, .020, PAINT, .012); kit.rear_brake(c, .11, 1.365, .013, .022)
        kit.wipers(c, [(.06, .50, .52), (-.50, -.05, -.02)]); kit.wipers(c, [(-.30, .10, .02)], sg=1); kit.beads(c, BLACK, .0045)
        if c.lod == 0: c.D.tube([(-.28, c.y(1.62), c.roof_z(.28, 1.62) - .004), (-.28, c.y(1.66), 1.50), (-.28, c.y(1.95), 1.86)], [.009, .004, .0025], TRIM, 6)
        c.both('x', [(1.08, .432), (2.72, .448), (2.72, .492), (1.08, .474)], BLACK, off=.009, thick=.012, nu=16, nv=4)
    s['details'] = det
    return s


def jangada():
    """Jangada: family crossover with plastic cladding and roof rails."""
    L, W = 4.46, 1.86; hw = W / 2
    s = dict(L=L, W=W, wr=.365, ww=.235, arch=.435, track=.80, wheel='star', demo='2f6f73',
             axles=[dict(s=.88), dict(s=3.56)], barrel=.04,
             levels=[
                 dict(w=.83, f=.22, r=.24, df=.5, dr=.35, z=[(0, .28), (L, .30)], mat='black'),
                 dict(w=.895, f=.09, r=.10, z=[(0, .30), (.9, .27), (3.6, .27), (L, .34)], mat='black'),
                 dict(w=.925, f=.02, r=.02, z=[(0, .44), (.9, .42), (3.6, .42), (L, .50)], mat='black', sharp=True),
                 dict(w=.918, f=.0, r=.0, z=[(0, .56), (1, .56), (3.5, .58), (L, .62)]),
                 dict(w=.925, f=.0, r=.0, z=[(0, .70), (1, .76), (3.5, .82), (L, .84)], cz=.2),
                 dict(w=.905, f=.02, r=.02, z=[(0, .80), (1, .88), (3.5, .95), (L, .98)], cz=.6),
                 dict(w=.868, f=.07, r=.05, z=[(0, .88), (1, .99), (3.5, 1.06), (L, 1.08)], cz=1, sharp=True)],
             top=dict(z=[(0, .87), (.3, .935), (1.05, 1.02), (2.2, 1.06), (L, 1.09)], crown=[(0, .03), (.6, .05), (1.2, .045), (L, .02)], round=.05,
                      creases=[(.018, .50, .62, .2, 1.25, .03)]),
             cabin=dict(w=.80, f=1.02, r=4.34, df=.42, dr=.35, nf=2.6, nr=3.2, tumble=.35, barrel=.05),
             roof=dict(w=.63, f=1.76, r=3.98, df=.2, dr=.2, z=[(1.76, 1.60), (2.4, 1.655), (3.98, 1.60)], crown=.035, nr=3.4),
             pillars=(.72, .85, 1.33, 1.40, 1.96, 2.36), body_p=(.62, .84, 1.33, 1.40, 1.98, 2.3), pillar_mat=dict(pb='black'),
             flares=[(.88, .435, .022, .07), (3.56, .435, .022, .07)],
             floor=.40, seats=dict(x=.39, wheel=(1.72, 1.08), rows=[dict(s=2.18, z=.48), dict(s=2.98, z=.50, xs=(0,), w=1.25, rake=20)]))
    s['gaps'] = door_gaps(1.33, 2.30, 3.38, 1.02, .44) + hood_gaps(.68, .73, .26, 1.15, .15) + [
        dict(axis='y', pts=[(-.66, 1.08), (-.70, .85), (-.66, .54), (.66, .54), (.70, .85), (.66, 1.08)], sgn=1, n=70)]

    s['pal'] = dict(seat='6b4a33', side='3a2a20', door='4b4038', low='2f2c2a')
    ALU = Mat('8d9296', .4, .8)
    s['pockets'] = dict(
        head=Pocket([(.535, .795), (.70, .806), (.856, .828), (.870, .905), (.70, .894), (.555, .886)], -1, .016, .045, True, far=HEAD),
        beam=Pocket([(.625, .562), (.832, .586), (.850, .66), (.836, .738), (.645, .718), (.622, .64)], -1, .035, .064, True, far=HEAD),
        grille=Pocket([(-.47, .655), (.47, .655), (.515, .745), (.495, .862), (-.495, .862), (-.515, .745)], -1, .035, .05, mat=TRIM, far=TRIM),
        tail=Pocket([(.385, .905), (.62, .898), (.836, .900), (.848, .985), (.62, 1.002), (.40, 1.0)], 1, .02, .036, True, far=TAIL),
        bar=Pocket([(-.355, .926), (.355, .926), (.355, .968), (-.355, .968)], 1, .012, .022, far=TAIL),
        nook=Pocket([(-.27, .660), (.27, .660), (.25, .815), (-.25, .815)], 1, .022, .014, mat=PAINT, shrink=.97))
    s['gaps'].append(kit.fuel_door(3.72, .86, .08))

    def det(c):
        P = c.sp['pockets']; I = (INDL, INDR); kit.arch_lip(c, BLACK, .058, .018)
        kit.lamp_head(c, P['head'], [], [([(.560, .822), (.70, .832), (.848, .854)], .0085)], [([(.575, .866), (.70, .875), (.852, .889)], .0065)]); kit.lamp_head(c, P['beam'], [(.735, .652, .062)], [([(.650, .580), (.735, .588), (.822, .604)], .0045)])
        kit.grille(c, P['grille'], 4, .0085, DARKMET, frame=CHROME, sq=1.5, d=.012, fr=.008); kit.emblem(c, 0, .762, -1, .050, .010)
        c.patch('y', [(-.44, .31), (.44, .31), (.50, .41), (-.50, .41)], ALU, off=.010, sgn=-1, nu=12, nv=4, round_=.3); c.patch('y', [(-.44, .34), (.44, .34), (.50, .44), (-.50, .44)], ALU, off=.010, sgn=1, nu=12, nv=4, round_=.3)
        if c.lod == 0: [c.patch('y', [(x - .02, .33 + e), (x + .02, .33 + e), (x + .02, .40 + e), (x - .02, .40 + e)], TRIM, off=.012, thick=.006, sgn=g, nu=3, nv=3, round_=.6) for g, e in ((-1, 0), (1, .03)) for x in (-.27, -.09, .09, .27)]
        kit.lamp_tail(c, P['tail'], [([(.405, .950), (.830, .946), (.836, .980), (.412, .988)], 20, 2, TAIL), ([(.62, .911), (.828, .911), (.829, .936), (.62, .939)], 9, 1, I), ([(.405, .917), (.60, .912), (.60, .939), (.405, .942)], 9, 1, REV)]); kit.lamp_tail(c, P['bar'], [], [([(.0, .947), (.345, .947)], .008, TAIL)])
        c.both('y', quad(.62, .83, .565, .592), TAIL, off=.004, thick=.008, sgn=1, nu=5, nv=2)
        kit.plate(c, (.50, .738), lift=(.012, -.002)); kit.lettering(c, 'JANGADA', 0, .862, 1, .030, CHROME); kit.lettering(c, '4x4', -.66, .72, 1, .034, CHROME)
        kit.mirror(c, 1.44, 1.09, .06, (.11, .09, .16)); kit.handle(c, 2.12, .93); kit.handle(c, 3.14, .96); kit.exhaust(c, (.55, -.55), .355, .027, .0, 1.5); kit.wipers(c, [(.06, .60, .62), (-.60, -.05, -.02)]); kit.wipers(c, [(-.34, .12, .02)], sg=1); kit.beads(c, CHROME, .005)
        if c.lod < 2:
            rail = Mat('a9adb1', .3, .9)
            for sd in (1, -1):
                q = np.linspace(1.95, 3.8, 15 if c.lod == 0 else 7); c.D.tube(np.array([[sd * .60, c.y(v), c.roof_z(.60, v) + .052 - .055 * (abs(v - 2.875) / .925) ** 9] for v in q]), .015, rail, 10 if c.lod == 0 else 5, squash=1.15)
                if c.lod == 0: [c.D.box((sd * .60, c.y(v), c.roof_z(.60, v) + .020), (.022, .10, .055), TRIM, .008, 2) for v in (2.42, 3.32)]
        kit.blade(c, 3.90, 4.16, lambda x: float(c.roof_z(x, 3.94)) - .004, .56, -.03, .026, PAINT, .015); kit.rear_brake(c, .12, 1.520, .014, .012); kit.fin(c, 3.70); kit.sensors(c, (.28, .74), .515, 1); kit.sensors(c, (.30, .56), .60, -1)
    s['details'] = det
    return s


def boiadeiro():
    """Boiadeiro: double-cab pickup with an open bed."""
    L, W = 5.24, 1.92; hw = W / 2
    s = dict(L=L, W=W, wr=.40, ww=.26, arch=.475, track=.82, wheel='off', demo='7a2e1d',
             axles=[dict(s=.95), dict(s=4.10)], barrel=.02,
             levels=[
                 dict(w=.86, f=.22, r=.10, df=.5, dr=.12, nr=6, z=[(0, .38), (L, .44)], mat='black'),
                 dict(w=.925, f=.06, r=.05, dr=.12, nr=6, z=[(0, .42), (.9, .38), (4.1, .38), (L, .50)], mat='black'),
                 dict(w=.945, f=.0, r=.03, dr=.12, nr=6, z=[(0, .58), (.9, .54), (4.1, .54), (L, .58)], mat='black', sharp=True),
                 dict(w=.945, f=.0, r=.03, dr=.12, nr=6, z=[(0, .70), (1, .70), (4, .72), (L, .74)]),
                 dict(w=.955, f=.0, r=.02, dr=.12, nr=6, z=[(0, .86), (1, .90), (4, .92), (L, .94)], cz=.2),
                 dict(w=.94, f=.02, r=.02, dr=.12, nr=6, z=[(0, .98), (1, 1.04), (4, 1.06), (L, 1.08)], cz=.6),
                 dict(w=.905, f=.06, r=.03, dr=.12, nr=6, z=[(0, 1.06), (1, 1.13), (4, 1.17), (L, 1.18)], cz=1, sharp=True)],
             top=dict(z=[(0, 1.05), (.3, 1.10), (1.2, 1.15), (3.3, 1.175), (L, 1.185)], crown=[(0, .03), (.6, .055), (1.2, .04), (3.2, .02), (3.5, 0), (L, 0)], round=.035,
                      creases=[(.03, .52, .60, .2, 1.4, .035)]),
             cabin=dict(w=.81, f=1.22, r=3.42, df=.36, dr=.16, nf=2.8, nr=6, tumble=.35, barrel=.03),
             roof=dict(w=.66, f=1.84, r=3.24, df=.18, dr=.12, z=[(1.84, 1.76), (2.4, 1.80), (3.24, 1.77)], crown=.03, nr=5),
             pillars=(.72, .85, 1.42, 1.50, 2.0, 2.45), body_p=(.55, .74, 1.24, 1.29, 1.60, 1.70),
             flares=[(.95, .475, .03, .07), (4.10, .475, .03, .07)], handle_mat=TRIM,
             floor=.52, seats=dict(x=.40, wheel=(1.86, 1.22), rows=[dict(s=2.26, z=.62), dict(s=2.92, z=.62, xs=(0,), w=1.3, rake=8)]))

    def bed(c, q):
        q.box((0, float(c.y(4.33)), 1.05), (1.56, 1.56, .72), Mat('141416', .8), .03, 1)
    s['cuts'] = [bed]
    s['gaps'] = door_gaps(1.46, 2.42, 3.28, 1.14, .56) + hood_gaps(.74, .76, .24, 1.35, .13) + [
        dict(axis='x', pts=[(3.50, 1.17), (3.50, .56)]), dict(axis='y', pts=[(-.78, 1.18), (-.78, .64), (.78, .64), (.78, 1.18)], sgn=1, n=60)]

    s['pal'] = dict(seat='7a5a3a', side='4a3524', door='54422f', low='33302d'); STL = Mat('9a9ea2', .3, .9)
    s['pockets'] = dict(
        head=Pocket([(.605, .802), (.886, .818), (.904, .91), (.886, 1.002), (.605, 1.0), (.596, .90)], -1, .03, .066, True, far=HEAD),
        grille=Pocket([(-.545, .745), (.545, .745), (.566, .87), (.552, .998), (-.552, .998), (-.566, .87)], -1, .035, .055, mat=TRIM, far=TRIM),
        tail=Pocket([(.806, .746), (.914, .743), (.924, .93), (.912, 1.118), (.808, 1.121), (.801, .93)], 1, .022, .036, True, far=TAIL))
    s['gaps'].append(kit.fuel_door(3.62, .92, .085))

    def det(c):
        P = c.sp['pockets']; I = (INDL, INDR); kit.arch_lip(c, BLACK, .062, .022); yr = float(c.y(L))
        kit.lamp_head(c, P['head'], [(.697, .945, .047), (.806, .948, .042)], [([(.618, .882), (.75, .886), (.888, .892)], .006)], [([(.624, .838), (.75, .842), (.880, .850)], .014)])
        kit.grille(c, P['grille'], 11, .0095, DARKMET, 'v', CHROME, d=.016, fr=.012); kit.strip(c, [(-.548, .872), (.548, .872)], .021, CHROME, -1, .004, 12 if c.lod == 0 else 5, 15, 1.35); kit.emblem(c, 0, .872, -1, .052, .034)
        kit.bumper(c, 0, -1, .580, .915, .055, .088, STL, .20, 5, .046); kit.plate(c, (.585, .765), lift=(.106, .012))
        kit.lamp_tail(c, P['tail'], [([(.815, .986), (.913, .985), (.906, 1.104), (.818, 1.107)], 4, 5, TAIL), ([(.814, .926), (.914, .925), (.914, .978), (.815, .979)], 4, 2, I), ([(.814, .861), (.914, .859), (.914, .917), (.814, .918)], 4, 2, REV), ([(.814, .758), (.912, .756), (.914, .852), (.814, .854)], 4, 4, TAIL)])
        if c.lod == 2: return
        lo = c.lod; c.D.box((0, yr + .06, .56), (1.66, .16, .13), STL, .032, 3 if lo == 0 else 1)
        for sd in (1, -1):
            c.D.box((sd * .52, yr + .06, .626), (.50, .125, .010), BLACK, .004, 1); c.D.tube([(sd * .40, c.y(.10), .47), (sd * .40, c.y(-.08), .465), (sd * .40, c.y(-.10), .50), (sd * .40, c.y(-.06), .525)], .012, Mat('c8452e', .4), 8 if lo == 0 else 4)
            c.D.tube(catmull([(sd * .80, c.y(1.25), .45), (sd * .93, c.y(1.45), .42), (sd * .94, c.y(2.4), .42), (sd * .93, c.y(3.35), .42), (sd * .80, c.y(3.55), .45)], 4), .038, TRIM, 12 if lo == 0 else 5); [c.D.box((sd * .945, c.y(v), .455), (.095, .42, .012), Mat('2b2c2f', .8), .004, 1) for v in (1.92, 2.85)]
            if not c.sp.get('duas_portas'):
                c.D.tube(catmull([(sd * .74, c.y(3.56), 1.17), (sd * .715, c.y(3.60), 1.45), (sd * .66, c.y(3.61), 1.70), (sd * .50, c.y(3.61), 1.79), (0, c.y(3.61), 1.80)], 4), .034, Mat('b4b8bc', .22, 1), 12 if lo == 0 else 5); c.D.tube([(sd * .70, c.y(3.61), 1.50), (sd * .74, c.y(4.10), 1.17)], .024, Mat('b4b8bc', .22, 1), 10 if lo == 0 else 4)
            c.D.box((sd * .695, c.y(4.10), .80), (.17, .98, .24), Mat('1c1c1f', .7), .06, 3 if lo == 0 else 1); [c.D.box((sd * .86, c.y(a), .43), (.20, .010, .22), BLACK, .003, 1) for a in (1.46, 4.61)]
            if lo == 0 and not c.sp.get('duas_portas'):
                b = Builder(); b.revolve([(0, -.05), (.05, -.045), (.078, -.02), (.085, .02), (.080, .03), (.074, .024)], TRIM, 20, 'z'); b.revolve([(.075, .022), (.05, .030), (0, .033)], HEAD, 20, 'z'); c.D.merge(b, kit.M4(np.c_[[1, 0, 0], [0, 0, 1], [0, -1, 0]], (sd * .30, c.y(3.555), 1.885))); c.D.tube([(sd * .30, c.y(3.60), 1.80), (sd * .30, c.y(3.59), 1.86)], .012, TRIM, 8)
                [c.D.tube([(sd * .775, c.y(v) - .03, 1.02), (sd * .755, c.y(v), 1.00), (sd * .775, c.y(v) + .03, 1.02)], .006, STL, 6) for v in (3.75, 4.92)]
        for x in np.linspace(-.54, .54, 7): c.D.box((x, c.y(4.33), .705), (.05, 1.5, .025), Mat('1c1c1f', .7), .008, 1)
        c.patch('y', [(-.15, 1.030), (.15, 1.030), (.15, 1.098), (-.15, 1.098)], TRIM, off=.004, thick=.008, sgn=1, nu=8, nv=5, round_=.5); c.D.box((0, yr + .012, 1.070), (.20, .020, .026), BLACK, .008, 2); kit.lettering(c, 'BOIADEIRO', 0, .935, 1, .085, Mat('26272a', .5), .004, 'anton-latin-400')
        kit.mirror(c, 1.62, 1.22, .09, (.12, .10, .22)); kit.handle(c, 2.26, 1.02, .17); kit.handle(c, 3.12, 1.03, .17); kit.exhaust(c, (-.62,), .40, .035); kit.wipers(c, [(.06, .60, .62), (-.60, -.05, -.02)]); kit.beads(c, BLACK, .006); kit.fin(c, 3.05); kit.rear_brake(c, .13, 1.725, .016, .010)
    s['details'] = det
    return s


def vendaval():
    """Vendaval GT: front-engined coupe with a long bonnet and a short tail."""
    L, W = 4.42, 1.90; hw = W / 2
    s = dict(L=L, W=W, wr=.345, ww=.27, arch=.40, track=.80, wheel='multi', demo='f05a1a',
             axles=[dict(s=.88), dict(s=3.50)], barrel=.05,
             levels=[
                 dict(w=.84, f=.14, r=.20, df=.6, dr=.45, z=[(0, .125), (L, .17)], mat='black'),
                 dict(w=.905, f=.03, r=.10, df=.6, z=[(0, .13), (.9, .13), (3.6, .13), (L, .24)], mat='black'),
                 dict(w=.925, f=.0, r=.03, df=.62, z=[(0, .19), (.9, .20), (3.6, .21), (L, .34)], mat='black', sharp=True),
                 dict(w=.918, f=.01, r=.0, df=.64, z=[(0, .34), (1, .37), (3.4, .42), (L, .52)]),
                 dict(w=.925, f=.05, r=.0, df=.66, z=[(0, .45), (1, .53), (3.4, .62), (L, .70)], cz=.2, fl=1.2),
                 dict(w=.905, f=.10, r=.03, df=.68, z=[(0, .53), (1, .64), (3.4, .76), (L, .82)], cz=.6, fl=1.2),
                 dict(w=.850, f=.18, r=.08, df=.70, z=[(0, .60), (1, .75), (3.4, .88), (L, .90)], cz=1, sharp=True)],
             top=dict(z=[(0, .56), (.4, .665), (.9, .765), (1.6, .80), (2.4, .84), (3.5, .905), (L, .90)], crown=[(0, .03), (.7, .05), (1.5, .07), (2.6, .03), (3.6, .02), (4.1, .035), (L, .03)], round=.055,
                      creases=[(.030, .34, .50, .35, 1.75, .045)]),
             cabin=dict(w=.745, f=1.55, r=4.02, df=.48, dr=.5, nf=2.4, nr=2.3, tumble=.35, barrel=.10),
             roof=dict(w=.52, f=2.18, r=2.98, df=.25, dr=.3, z=[(2.18, 1.215), (2.55, 1.245), (2.98, 1.215)], crown=.03),
             pillars=(.73, .84, 1.60, 1.62, 1.93, 2.40), body_p=(.62, .84, 1.42, 1.44, 1.9, 2.35),
             flares=[(.88, .40, .022, .16), (3.50, .40, .040, .22)],
             floor=.20, seats=dict(x=.38, wheel=(2.12, .78), rows=[dict(s=2.62, z=.20, rake=24)]))
    s['gaps'] = [dict(axis='x', pts=[(1.72, .76), (1.68, .52), (1.74, .22)]), dict(axis='x', pts=[(2.90, .84), (2.94, .62), (2.86, .22)]), dict(axis='x', pts=[(1.74, .22), (2.86, .22)])] + \
        hood_gaps(.62, .68, .42, 1.62, .30) + [dict(axis='z', pts=[(-.60, 3.95), (-.62, 4.30)], n=12), dict(axis='z', pts=[(.60, 3.95), (.62, 4.30)], n=12)]

    s['pal'] = dict(seat='3a3b3f', side='c8452e', dash='1f2024', door='2d2e32', lin='3a3a3d')
    s['pockets'] = dict(
        mouth=Pocket([(-.50, .205), (.50, .205), (.475, .30), (.43, .385), (-.43, .385), (-.475, .30)], -1, .035, .062, mat=TRIM, far=TRIM),
        duct=Pocket([(.565, .205), (.795, .232), (.786, .300), (.772, .358), (.608, .335), (.575, .27)], -1, .025, .05, True, mat=TRIM, far=TRIM),
        head=Pocket([(.462, .458), (.64, .488), (.798, .545), (.806, .626), (.64, .588), (.495, .536)], -1, .016, .056, True, far=HEAD),
        tail=Pocket([(-.835, .705), (.835, .705), (.848, .755), (.835, .802), (-.835, .802), (-.848, .755)], 1, .022, .036, far=TAIL),
        dif=Pocket([(-.62, .24), (.62, .24), (.69, .33), (.62, .42), (-.62, .42), (-.69, .33)], 1, .035, .07, mat=TRIM, far=TRIM),
        nook=Pocket([(-.26, .465), (.26, .465), (.24, .615), (-.24, .615)], 1, .022, .014, mat=PAINT, shrink=.97),
        gill=Pocket([(1.40, .475), (1.60, .450), (1.605, .53), (1.585, .585), (1.45, .600), (1.415, .55)], 1, .022, .03, True, mat=TRIM, axis='x'))
    s['gaps'].append(kit.fuel_door(3.62, .78, .065))

    def det(c):
        P = c.sp['pockets']; I = (INDL, INDR); kit.arch_lip(c, PAINT, .018, .006)
        kit.grille(c, P['mouth'], 2, .006, DARKMET, net=.034); kit.grille(c, P['duct'], 2, .006, DARKMET, net=.034); kit.grille(c, P['gill'], 3, .0065, DARKMET, d=.008)
        kit.lamp_head(c, P['head'], [(.590, .526, .030), (.692, .558, .030)], [([(.482, .472), (.64, .503), (.788, .556)], .0055)], [([(.664, .588), (.794, .617)], .0050)])
        kit.lamp_tail(c, P['tail'], [([(.62, .717), (.812, .714), (.815, .742), (.62, .745)], 12, 1, I), ([(.42, .717), (.60, .716), (.60, .744), (.42, .745)], 11, 1, REV)], [([(.0, .782), (.4, .782), (.822, .776)], .0065, TAIL), ([(.0, .764), (.4, .764), (.826, .758)], .0065, BRAKE)])
        kit.lettering(c, 'V E N D A V A L', 0, .731, 1, .020, CHROME, -.020); kit.emblem(c, 0, .475, -1, .036, .004); kit.grille(c, P['dif'], 0)
        if c.lod < 2: [c.D.box((x, c.y(L) - .105, .300), (.010, .21, .115), TRIM, .004, 1) for x in np.linspace(-.42, .42, 7)]
        kit.plate(c, (None, .54), lift=(0, -.002)); kit.mirror(c, 1.86, .84, .08, (.10, .075, .10), low=BLACK); kit.handle(c, 2.72, .73, .13); kit.exhaust(c, (.50, .60, -.50, -.60), .315, .036); kit.wipers(c, [(.05, .54, .56), (-.52, -.05, -.02)]); kit.beads(c, BLACK, .0045)
        kit.bumper(c, .03, -1, .132, .74, .045, .009, TRIM, .20, 3., .055); kit.skirt(c, 1.36, 3.02, .165, .055, .024); kit.fin(c, 2.92, h=.045)
        kit.blade(c, 4.10, 4.37, lambda x: 1.045 - .045 * (x / .82) ** 2, .82, .012, .022, PAINT, .0, 21, .9)
        for sd in (1, -1):
            if c.lod < 2: kit.loft(c.D, [[(sd * (.60 + .016 * a), c.y(4.24) + (.065 - .01 * t) * b, float(c.ztop(.60, 4.24)) - .01 + t * (1.035 - float(c.ztop(.60, 4.24)))) for a, b in ((0, -1), (.8, -.6), (1, 0), (.6, .8), (0, 1), (-.6, .8), (-1, 0), (-.8, -.6))] for t in (0, .5, 1)], TRIM)
            for q in np.linspace(.96, 1.16, 6 if c.lod == 0 else 0): kit.strip(c, [(sd * .20, q), (sd * .34, q + .02)], .0065, TRIM, 1, .001, 6, 6, 1.4, 'z')
    s['details'] = det
    return s


def relampago():
    """Relampago: mid-engined supercar, wedge nose, engine under glass."""
    L, W = 4.52, 2.0; hw = W / 2
    s = dict(L=L, W=W, wr=.35, ww=.30, arch=.405, track=.835, wheel='mesh', demo='c8d62b',
             axles=[dict(s=.98), dict(s=3.62)], barrel=.04,
             levels=[
                 dict(w=.86, f=.10, r=.22, df=.8, dr=.4, z=[(0, .10), (L, .16)], mat='black'),
                 dict(w=.955, f=.0, r=.12, df=.8, z=[(0, .105), (.9, .11), (3.6, .12), (L, .26)], mat='black'),
                 dict(w=.965, f=.0, r=.04, df=.82, z=[(0, .155), (.9, .19), (3.6, .22), (L, .38)], mat='black', sharp=True),
                 dict(w=.945, f=.03, r=.0, df=.84, z=[(0, .26), (1, .33), (3.4, .42), (L, .56)]),
                 dict(w=.965, f=.08, r=.0, df=.86, z=[(0, .34), (1, .47), (3.4, .62), (L, .74)], cz=.1, waist=.03),
                 dict(w=.94, f=.14, r=.02, df=.90, z=[(0, .40), (1, .58), (3.4, .77), (L, .84)], cz=.5),
                 dict(w=.875, f=.24, r=.06, df=.95, z=[(0, .46), (1, .68), (3.4, .88), (L, .91)], cz=1, sharp=True)],
             top=dict(z=[(0, .42), (.5, .585), (1.0, .69), (1.5, .72), (2.4, .78), (3.6, .885), (L, .90)], crown=[(0, .02), (.5, .015), (1.2, .06), (2.6, .02), (3.5, .06), (L, .02)], round=.05, haunch=[(.98, .125, .36, .60), (3.62, .05, .5, .62)],
                      creases=[(-.030, .40, .56, .35, 1.35, .08)]),
             cabin=dict(w=.74, f=1.12, r=3.95, df=.62, dr=.6, nf=2.3, nr=2.4, tumble=.3, barrel=.12),
             roof=dict(w=.49, f=1.98, r=2.62, df=.26, dr=.3, z=[(1.98, 1.115), (2.3, 1.135), (2.62, 1.115)], crown=.02),
             pillars=(.74, .84, 1.48, 1.50, 1.68, 2.46), body_p=(.62, .82, 1.36, 1.38, 1.6, 2.35), pillar_mat=dict(rg='black'),
             flares=[(.98, .405, .020, .16), (3.62, .405, .035, .24)],
             floor=.16, seats=dict(x=.36, wheel=(1.76, .70), rows=[dict(s=2.22, z=.16, rake=28)]))
    s['gaps'] = [dict(axis='x', pts=[(1.62, .70), (1.55, .48), (1.60, .24)]), dict(axis='x', pts=[(2.62, .76), (2.66, .56), (2.48, .24)]), dict(axis='x', pts=[(1.60, .24), (2.48, .24)])] + hood_gaps(.50, .60, .55, 1.15, .42)

    def intake(c, q):
        for sd in (1, -1):
            V = []
            for x, k in ((sd * .74, .6), (sd * 1.1, 1.)):
                V += [(x, c.y(2.78 + .22 * (1 - k)), .32), (x, c.y(3.16), .36), (x, c.y(3.20), .70), (x, c.y(2.92 + .16 * (1 - k)), .66)]
            F = [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]
            b = Builder(); b.add(V, F, Mat('0a0a0b', .8))
            if volume(b) < 0: b.F = [f[::-1] for f in b.F]
            q.merge(b)
    s['cuts'] = [intake]

    s['pal'] = dict(seat='26272b', side='b9c42a', dash='1b1c1f', door='242529', lin='2c2d30', low='1f2023')
    s['pockets'] = dict(
        duct=Pocket([(.32, .170), (.60, .180), (.845, .205), (.800, .322), (.60, .305), (.385, .268)], -1, .022, .065, True, mat=TRIM, far=TRIM),
        mouth=Pocket([(-.25, .168), (.25, .168), (.225, .215), (.19, .250), (-.19, .250), (-.225, .215)], -1, .02, .05, mat=TRIM),
        head=Pocket([(.508, .364), (.68, .425), (.838, .490), (.845, .562), (.70, .510), (.575, .455)], -1, .012, .055, True, far=HEAD),
        tail=Pocket([(.305, .702), (.60, .700), (.862, .702), (.872, .75), (.862, .798), (.335, .800)], 1, .018, .036, True, far=TAIL),
        mesh=Pocket([(-.80, .450), (.80, .450), (.825, .56), (.80, .675), (-.80, .675), (-.825, .56)], 1, .035, .06, mat=TRIM, far=TRIM),
        dif=Pocket([(-.70, .20), (.70, .20), (.775, .29), (.70, .378), (-.70, .378), (-.775, .29)], 1, .035, .08, mat=TRIM, far=TRIM))

    def det(c):
        P = c.sp['pockets']; I = (INDL, INDR); kit.arch_lip(c, PAINT, .018, .006); lo = c.lod
        kit.grille(c, P['duct'], 2, .006, DARKMET, net=.036); kit.grille(c, P['mouth'], 0, net=.034); kit.grille(c, P['mesh'], 4, .006, DARKMET, net=.040, d=.016); kit.grille(c, P['dif'], 0)
        kit.lamp_head(c, P['head'], [(.640, .447, .024), (.722, .480, .024)], [([(.535, .381), (.68, .438), (.828, .500)], .0048)], [([(.610, .468), (.70, .504), (.834, .552)], .0040)])
        kit.lamp_tail(c, P['tail'], [([(.34, .712), (.58, .711), (.58, .740), (.34, .741)], 14, 1, REV), ([(.61, .711), (.852, .712), (.853, .741), (.61, .740)], 14, 1, I)], [([(.345, .783), (.60, .783), (.852, .781)], .0060, TAIL), ([(.345, .762), (.60, .762), (.856, .760)], .0060, BRAKE)])
        if lo < 2: [c.D.box((x, c.y(L) - .150, .275), (.012, .26, .14), TRIM, .004, 1) for x in np.linspace(-.5, .5, 6)]
        kit.lettering(c, 'RELÂMPAGO', 0, .745, 1, .030, CHROME); kit.emblem(c, 0, .30, -1, .032, .003); kit.plate(c, (None, .562), lift=(0, .006)); kit.mirror(c, 1.62, .80, .12, (.11, .07, .09), low=BLACK); kit.exhaust(c, (.10, -.10), .415, .043)
        kit.bumper(c, .02, -1, .108, .84, .05, .009, TRIM, .30, 3., .06); kit.skirt(c, 1.46, 3.08, .140, .06, .026); kit.wipers(c, [(-.10, .44, .47)])
        for q in np.linspace(3.02, 3.72, 6 if lo == 0 else 4):
            if lo == 2: break
            w = (1.00 - (q - 3) * .25) / 2; X = np.linspace(-w, w, 13 if lo == 0 else 5); Z = [max(kit.surf(c, x, q + e, 1, 0, 'z')[2] for e in (-.04, .04)) for x in X]; loft(c.D, [[(x, c.y(q) + .046 * a, z + .010 - .012 * abs(x / w) ** 8 + .007 * b - .013 * a) for a, b in ((-1, 0), (-.8, .8), (0, 1), (.8, .8), (1, 0), (.8, -.8), (0, -1), (-.8, -.8))] for x, z in zip(X, Z)], PAINT)
        kit.blade(c, 4.08, 4.42, 1.118, .92, .024, .024, Mat('121214', .3), .0, 15, 1.)
        for sd in (1, -1):
            if lo == 2: break
            kit.loft(c.D, [[(sd * (.62 + .014 * a), c.y(4.22 + .05 * t) + .10 * (1 - .2 * t) * b, float(c.ztop(.62, 4.22)) - .01 + t * (1.12 - float(c.ztop(.62, 4.22)))) for a, b in ((0, -1), (.8, -.6), (1, 0), (.6, .8), (0, 1), (-.6, .8), (-1, 0), (-.8, -.6))] for t in (0, .5, 1)], TRIM)
            slab(c.D, chaikin([(c.y(4.05), 1.075), (c.y(4.45), 1.065), (c.y(4.46), 1.165), (c.y(4.18), 1.158)], 2), sd * .915, sd * .930, PAINT, .003)
    s['details'] = det
    return s


def trovao():
    """Trovao 77: seventies muscle, chrome bumpers and round lamps."""
    L, W = 4.88, 1.88; hw = W / 2
    s = dict(L=L, W=W, wr=.345, ww=.25, arch=.40, track=.79, wheel='star', demo='1d3f8f',
             axles=[dict(s=.94), dict(s=3.74)], barrel=.035,
             levels=[
                 dict(w=.84, f=.16, r=.26, df=.3, dr=.35, nf=5, nr=4, z=[(0, .24), (L, .27)], mat='black'),
                 dict(w=.90, f=.10, r=.16, df=.3, dr=.35, nf=5, nr=4, z=[(0, .26), (.9, .215), (3.8, .215), (L, .33)], mat='black'),
                 dict(w=.918, f=.08, r=.10, df=.3, dr=.35, nf=5, nr=4, z=[(0, .33), (.9, .30), (3.8, .30), (L, .40)]),
                 dict(w=.935, f=.07, r=.05, df=.28, dr=.35, nf=5, nr=4, z=[(0, .48), (1, .50), (3.6, .52), (L, .55)]),
                 dict(w=.94, f=.06, r=.02, df=.28, dr=.35, nf=5, nr=4, z=[(0, .64), (1, .70), (3.6, .74), (L, .74)], cz=.1, sharp=False),
                 dict(w=.905, f=.03, r=.02, df=.28, dr=.35, nf=5, nr=4, z=[(0, .76), (1, .80), (3.6, .86), (L, .85)], cz=.4, fl=1.4),
                 dict(w=.86, f=.0, r=.04, df=.28, dr=.35, nf=5, nr=4, z=[(0, .84), (1, .88), (2.6, .90), (3.7, .965), (L, .92)], cz=1, sharp=True)],
             top=dict(z=[(0, .84), (.4, .865), (1.2, .885), (2.6, .90), (3.7, .965), (L, .925)], crown=[(0, .035), (.8, .05), (1.7, .045), (3, .02), (4, .03), (L, .035)], round=.035,
                      creases=[(.045, .24, .30, .25, 1.75, .035)]),
             cabin=dict(w=.765, f=1.70, r=4.42, df=.32, dr=.5, nf=3, nr=2.8, tumble=.3, barrel=.05),
             roof=dict(w=.575, f=2.28, r=3.16, df=.2, dr=.25, z=[(2.28, 1.275), (2.65, 1.315), (3.16, 1.29)], crown=.035),
             pillars=(.74, .85, 1.62, 1.64, 1.90, 2.42), body_p=(.68, .86, 1.46, 1.48, 1.86, 2.32),
             flares=[(.94, .40, .015, .1), (3.74, .40, .028, .2)],
             floor=.28, seats=dict(x=.38, wheel=(2.24, .87), rows=[dict(s=2.72, z=.27, rake=20)]))
    s['gaps'] = [dict(axis='x', pts=[(1.86, .87), (1.86, .30)]), dict(axis='x', pts=[(3.08, .92), (3.10, .30)]), dict(axis='x', pts=[(1.86, .30), (3.10, .30)])] + hood_gaps(.76, .74, .10, 1.78, .06)[:2] + [
        dict(axis='z', pts=[(-.68, 4.42), (-.70, 4.80)], n=12), dict(axis='z', pts=[(.68, 4.42), (.70, 4.80)], n=12)]

    s['pal'] = dict(seat='7c1f1c', side='4d1412', door='6b1b19', lin='c9c2b2', dash='2a1514', low='3a1513'); s['handle_mat'] = CHROME
    s['pockets'] = dict(
        face=Pocket([(-.835, .565), (.835, .565), (.845, .68), (.835, .795), (-.835, .795), (-.845, .68)], -1, .03, .07, mat=TRIM, far=TRIM),
        back=Pocket([(-.815, .625), (.815, .625), (.825, .72), (.815, .815), (-.815, .815), (-.825, .72)], 1, .03, .05, mat=TRIM, far=TAIL))
    s['gaps'].append(kit.fuel_door(3.95, .80, .07))

    def det(c):
        P = c.sp['pockets']; I = (INDL, INDR); lo = c.lod; kit.arch_lip(c, CHROME, .013, .005); kit.grille(c, P['face'], 0, frame=CHROME, fr=.009); kit.grille(c, P['back'], 0, frame=CHROME, fr=.008)
        for z in np.linspace(.596, .764, 8 if lo == 0 else 5 if lo == 1 else 0): kit.strip(c, [(-.40, z), (.40, z)], .0042, CHROME, -1, .012 if lo == 0 else -.004, 8 if lo == 0 else 4, 13 if lo == 0 else 5)
        kit.round_lamp(c, .70, .68, .088, -1, HEAD); kit.round_lamp(c, .50, .68, .072, -1, HEAD)
        for x in (.70, .50, .30): kit.round_lamp(c, x, .72, .070, 1, TAIL)
        if lo == 0:
            for sd in (1, -1): kit.cells(c, [(sd * .16 - .04, .665), (sd * .16 + .04, .665), (sd * .16 + .04, .775), (sd * .16 - .04, .775)], 3, 4, REV, 1, .002, .012)
        kit.bumper(c, .02, -1, .44, .945, .060, .056, CHROME, .145, 5., .040); kit.bumper(c, L - .02, 1, .47, .945, .055, .056, CHROME, .16, 5., .040)
        c.both('y', quad(.56, .74, .355, .39), I, off=.006, thick=.012, sgn=-1, nu=6, nv=4, round_=.6); c.both('y', quad(.62, .80, .565, .592), I, off=.005, thick=.009, sgn=1, nu=5, nv=3)
        kit.plate(c, (None, .272)); kit.mirror(c, 1.98, .96, .05, (.07, .06, .10), CHROME, CHROME, False); kit.handle(c, 2.92, .78, .14); kit.exhaust(c, (.56, -.56), .265, .032); kit.wipers(c, [(.06, .52, .54), (-.52, -.05, -.02)], mat=CHROME); kit.beads(c, CHROME, .006)
        kit.lettering(c, 'Trovão', 1.62, .62, 1, .060, CHROME, f='lobster-latin-400', axis='x'); kit.lettering(c, 'Trovão', 1.62, .62, -1, .060, CHROME, f='lobster-latin-400', axis='x'); kit.lettering(c, '77', 0, .72, 1, .060, CHROME, .004, 'alfa-slab-one-latin-400')
        for sd in (1, -1):
            for a, b, n in ((.12, 1.70, 30), (4.46, 4.80, 8)):
                if lo < 2: c.patch('z', [(sd * .17 - .07, a), (sd * .17 + .07, a), (sd * .17 + .07, b), (sd * .17 - .07, b)], PAINT2, off=.0022, thick=.004, nu=5, nv=n if lo == 0 else n // 2)
            if lo < 2: c.patch('x', [(1.42, .285), (3.26, .285), (3.26, .303), (1.42, .303)], CHROME, off=.005, thick=.008, nu=20 if lo == 0 else 8, nv=3, sgn=sd)
            if lo == 0: c.D.box((sd * .34, c.y(L) + .058, .47), (.05, .06, .16), CHROME, .022, 3); c.D.box((sd * .34, c.y(0) - .062, .44), (.05, .06, .16), CHROME, .022, 3)
        kit.scoop(c, .66, 1.36, .42, .34, .085)
    s['details'] = det
    return s


def joaninha():
    """Joaninha: round little two-door from another era. Teo's first ride."""
    L, W = 3.56, 1.58; hw = W / 2
    s = dict(L=L, W=W, wr=.30, ww=.16, arch=.355, track=.665, wheel='moon', demo='37a69b',
             axles=[dict(s=.66), dict(s=2.86)], barrel=.10,
             levels=[
                 dict(w=.68, f=.20, r=.22, df=.6, dr=.6, nf=2.5, nr=2.5, z=[(0, .24), (L, .26)], mat='black'),
                 dict(w=.735, f=.10, r=.12, df=.6, dr=.6, nf=2.5, nr=2.5, z=[(0, .26), (.8, .23), (2.8, .23), (L, .30)], mat='paint2'),
                 dict(w=.765, f=.04, r=.05, df=.6, dr=.6, nf=2.5, nr=2.5, z=[(0, .36), (.8, .33), (2.8, .33), (L, .38)], mat='paint2'),
                 dict(w=.785, f=.01, r=.01, df=.6, dr=.6, nf=2.5, nr=2.5, z=[(0, .50), (1, .50), (2.6, .50), (L, .52)], mat='paint2', sharp=True),
                 dict(w=.782, f=.01, r=.01, df=.6, dr=.62, nf=2.5, nr=2.5, z=[(0, .60), (1, .64), (2.6, .66), (L, .62)], cz=.2, fl=1.3),
                 dict(w=.755, f=.06, r=.06, df=.6, dr=.65, nf=2.4, nr=2.4, z=[(0, .70), (1, .77), (2.6, .80), (L, .72)], cz=.6, fl=1.3),
                 dict(w=.70, f=.15, r=.15, df=.6, dr=.70, nf=2.3, nr=2.3, z=[(0, .78), (1, .87), (2.6, .91), (L, .80)], cz=1, sharp=True, fl=1.2)],
             top=dict(z=[(0, .70), (.3, .79), (.9, .875), (1.7, .905), (2.6, .92), (3.2, .85), (L, .76)], crown=[(0, .05), (.6, .11), (1.1, .09), (2.4, .03), (3, .05), (L, .04)], round=.09, cp=2),
             cabin=dict(w=.655, f=.98, r=3.16, df=.34, dr=.55, nf=2.4, nr=2.2, tumble=.45, barrel=.12),
             roof=dict(w=.49, f=1.42, r=2.42, df=.25, dr=.35, z=[(1.42, 1.375), (1.85, 1.44), (2.42, 1.375)], crown=.06, nf=2.4, nr=2.3),
             pillars=(.72, .85, 1.46, 1.52, 1.92, 2.40), body_p=(.62, .84, 1.40, 1.46, 1.9, 2.3), pillar_mat=dict(pb='paint'), roof_mat='paint2',
             flares=[(.66, .355, .05, .13), (2.86, .355, .05, .13)],
             floor=.30, seats=dict(x=.31, wheel=(1.44, .90), rows=[dict(s=1.86, z=.33), dict(s=2.44, z=.36, xs=(0,), w=1.0, rake=20)]))
    s['gaps'] = [dict(axis='x', pts=[(1.16, .86), (1.14, .60), (1.20, .27)]), dict(axis='x', pts=[(2.12, .90), (2.12, .60), (2.06, .27)]), dict(axis='x', pts=[(1.20, .27), (2.06, .27)])] + hood_gaps(.40, .52, .34, 1.02, .22) + [
        dict(axis='z', pts=[(-.40, 3.28), (-.44, 3.05), (0, 3.02), (.44, 3.05), (.40, 3.28)], n=40)]

    s['pal'] = dict(seat='b8654a', side='e7dcc2', door='d8caa9', lin='e6dfcd', dash='37a69b', low='6b5a44', floor='3a352e'); s['old'] = True; s['handle_mat'] = CHROME; s['rimcol'] = 'e7dcc2'
    s['pockets'] = dict(grille=Pocket([(-.25, .432), (.25, .432), (.292, .502), (.25, .574), (-.25, .574), (-.292, .502)], -1, .05, .035, mat=TRIM, far=TRIM))
    s['gaps'].append(kit.fuel_door(2.92, .74, .055))

    def det(c):
        P = c.sp['pockets']; I = (INDL, INDR); lo = c.lod; kit.arch_lip(c, PAINT2, .020, .009)
        kit.round_lamp(c, .53, .64, .098, -1, HEAD); kit.round_lamp(c, .53, .475, .036, -1, I); kit.round_lamp(c, .55, .64, .062, 1, TAIL); kit.round_lamp(c, .55, .50, .04, 1, I); kit.round_lamp(c, .40, .50, .036, 1, REV)
        kit.grille(c, P['grille'], 4, .0075, CHROME, frame=CHROME, d=.004); kit.emblem(c, 0, .66, -1, .034, .004)
        kit.bumper(c, 0, -1, .335, .67, .075, .038, CHROME, .33, 2.6, .030); kit.bumper(c, L, 1, .355, .67, .075, .038, CHROME, .33, 2.6, .030)
        for q0, sg, z in ((0, -1, .335), (L, 1, .355)):
            for x in (.30, -.30):
                if lo == 0: y = c.y(q0) + sg * .085; loft(c.D, [[(x + .024 * k * a, y + sg * (.022 * k * b - .035 * abs(t) ** 3), z + .085 * t) for a, b in ((0, -1), (.8, -.6), (1, .1), (.6, .8), (0, 1), (-.6, .8), (-1, .1), (-.8, -.6))] for t, k in ((-1, .4), (-.85, .85), (0, 1), (.85, .85), (1, .4))], CHROME)
        if lo < 2: c.both('x', [(.98, .505), (2.52, .505), (2.52, .519), (.98, .519)], CHROME, off=.005, thick=.007, nu=20 if lo == 0 else 8, nv=3)
        kit.plate(c, (None, .60), .36, .12); kit.lettering(c, 'Joaninha', .0, .735, 1, .034, CHROME, f='pacifico-latin-400'); kit.mirror(c, 1.22, .94, .05, (.055, .045, .10), CHROME, CHROME, False); kit.handle(c, 1.98, .74, .11); kit.exhaust(c, (.26, -.26), .262, .021); kit.skirt(c, 1.06, 2.44, .235, .055, .030, Mat('2b2c2e', .8)); kit.wipers(c, [(.05, .40, .42), (-.40, -.04, -.02)], .022, CHROME); kit.beads(c, CHROME, .005)
        if lo == 2: return
        n = 8 if lo == 0 else 4
        for sd in (1, -1): c.D.tube([(sd * .44, c.y(1.55), 1.452), (sd * .44, c.y(1.90), 1.472), (sd * .44, c.y(2.25), 1.448)], .011, CHROME, n); [c.D.tube([(sd * .44, c.y(v), 1.385), (sd * .44, c.y(v), 1.455)], .009, CHROME, n) for v in (1.62, 2.2)]
        for q in (1.62, 1.92, 2.2): c.D.tube([(-.46, c.y(q), 1.474), (.46, c.y(q), 1.474)], .009, CHROME, n)
        le, dk = Mat('8a5a33', .7), Mat('3b2616', .7); c.D.box((0, c.y(1.92), 1.55), (.70, .42, .135), le, .035, 3 if lo == 0 else 1); c.D.box((.02, c.y(1.93), 1.645), (.46, .30, .065), Mat('4f6f73', .75), .025, 3 if lo == 0 else 1); [c.D.box((x, c.y(1.92), 1.55), (.045, .428, .143), dk, .012, 2) for x in (-.21, .21)]
        if lo == 0: [c.D.box((x, c.y(1.92) - .214, 1.56), (.030, .010, .034), CHROME, .003, 1) for x in (-.21, .21)]; c.D.tube([(-.06, c.y(1.92) - .212, 1.555), (-.05, c.y(1.92) - .236, 1.555), (.05, c.y(1.92) - .236, 1.555), (.06, c.y(1.92) - .212, 1.555)], .008, dk, 8)
    s['details'] = det
    return s


def carreto():
    """Carreto: tall delivery van."""
    L, W = 4.96, 1.98; hw = W / 2
    s = dict(L=L, W=W, wr=.33, ww=.21, arch=.40, track=.845, wheel='steel', demo='f3f1ea',
             axles=[dict(s=.92), dict(s=3.94)], barrel=.015,
             levels=[
                 dict(w=.88, f=.20, r=.12, df=.45, dr=.12, nr=8, z=[(0, .24), (L, .27)], mat='black'),
                 dict(w=.955, f=.06, r=.03, df=.45, dr=.12, nr=8, z=[(0, .27), (.9, .24), (4, .24), (L, .30)], mat='black'),
                 dict(w=.975, f=.0, r=.0, df=.45, dr=.12, nr=8, z=[(0, .46), (.9, .42), (4, .42), (L, .46)], mat='black', sharp=True),
                 dict(w=.975, f=.02, r=.0, df=.45, dr=.12, nr=8, z=[(0, .60), (1, .64), (4, .66), (L, .66)]),
                 dict(w=.985, f=.05, r=.0, df=.46, dr=.12, nr=8, z=[(0, .74), (1, .86), (4, .90), (L, .90)]),
                 dict(w=.98, f=.11, r=.0, df=.48, dr=.12, nr=8, z=[(0, .86), (1, 1.05), (4, 1.10), (L, 1.10)], cz=.5),
                 dict(w=.965, f=.18, r=.01, df=.50, dr=.12, nr=8, z=[(0, .95), (1, 1.18), (4, 1.24), (L, 1.24)], cz=1, sharp=True)],
             top=dict(z=[(0, .90), (.3, 1.03), (.8, 1.17), (1.5, 1.22), (L, 1.245)], crown=[(0, .04), (.5, .06), (1, .03), (L, 0)], round=.03),
             cabin=dict(w=.955, f=.70, r=4.95, df=.46, dr=.12, nf=3, nr=8, tumble=.6, barrel=.01, vb=.03, vt=.80),
             roof=dict(w=.86, f=1.36, r=4.90, df=.34, dr=.12, z=[(1.36, 2.18), (1.9, 2.27), (4.9, 2.26)], crown=.03, nf=3.4, nr=8),
             pillars=(.70, .80, 1.20, 1.23, 2.0, 2.3), body_p=(.60, .80, 1.20, 1.23, 2.0, 2.3), pillar_mat=dict(w2='paint', pb='paint', rg='paint'),
             flares=[(.92, .40, .012, .06), (3.94, .40, .012, .06)], handle_mat=TRIM,
             floor=.46, seats=dict(x=.46, wheel=(1.22, 1.16), rows=[dict(s=1.62, z=.68, rake=10)]))
    s['gaps'] = [dict(axis='x', pts=[(1.02, 1.17), (1.0, .8), (1.10, .30)]), dict(axis='x', pts=[(1.96, 2.06), (1.96, .30)]), dict(axis='x', pts=[(1.10, .30), (1.96, .30)]),
                 dict(axis='x', pts=[(3.16, 2.06), (3.16, .30)]), dict(axis='x', pts=[(1.96, .30), (3.16, .30)]), dict(axis='x', pts=[(1.96, 2.06), (3.16, 2.06)]),
                 dict(axis='y', pts=[(0, 2.12), (0, .48)], sgn=1), dict(axis='y', pts=[(-.86, .48), (-.84, 2.12), (.84, 2.12), (.86, .48)], sgn=1, n=60)] + hood_gaps(.70, .78, .32, .86, .20)

    s['pal'] = dict(seat='4b5258', lin='b9b6ad', door='5c5e60')
    s['pockets'] = dict(
        head=Pocket([(.608, .668), (.878, .706), (.900, .82), (.886, .940), (.642, .914), (.604, .80)], -1, .04, .064, True, far=HEAD),
        grille=Pocket([(-.50, .625), (.50, .625), (.555, .712), (.53, .800), (-.53, .800), (-.555, .712)], -1, .03, .045, mat=TRIM, far=TRIM),
        low=Pocket([(-.60, .33), (.60, .33), (.64, .385), (.60, .44), (-.60, .44), (-.64, .385)], -1, .03, .04, mat=TRIM),
        tail=Pocket([(.868, .605), (.942, .605), (.948, .82), (.942, 1.045), (.868, 1.045), (.862, .82)], 1, .02, .034, True, far=TAIL),
        nook=Pocket([(-.29, 1.085), (.29, 1.085), (.27, 1.275), (-.27, 1.275)], 1, .025, .016, mat=PAINT, shrink=.97))
    s['gaps'][0] = dict(axis='x', pts=[(1.02, 1.17), (1.05, 1.00), (1.16, .88), (1.30, .74), (1.385, .58), (1.40, .30)], smooth=True, n=50); s['gaps'][2] = dict(axis='x', pts=[(1.40, .30), (1.96, .30)])

    def det(c):
        P = c.sp['pockets']; I = (INDL, INDR); lo = c.lod; yr = float(c.y(L)); kit.arch_lip(c, BLACK, .040, .012)
        kit.lamp_head(c, P['head'], [(.722, .828, .056), (.832, .858, .038)], [], [([(.628, .702), (.75, .718), (.874, .738)], .013)])
        kit.grille(c, P['grille'], 3, .0085, DARKMET, frame=BLACK, sq=1.5); kit.emblem(c, 0, .712, -1, .046, .010); kit.grille(c, P['low'], 2, .007, DARKMET)
        kit.lamp_tail(c, P['tail'], [([(.873, .85), (.937, .85), (.934, 1.030), (.874, 1.030)], 3, 7, TAIL), ([(.872, .720), (.938, .720), (.938, .842), (.872, .842)], 3, 5, I), ([(.874, .618), (.934, .618), (.937, .712), (.872, .712)], 3, 4, REV)])
        for e, m, o in ((0, TRIM, .004), (.022, Mat('0c1013', .06), .008)):
            if lo < 2 or e: c.both('y', [(.10 + e, 1.42 + e), (.76 - e, 1.42 + e), (.74 - e, 1.95 - e), (.10 + e, 1.95 - e)], m, off=o, thick=.012, sgn=1, nu=9 if lo == 0 else 4, nv=9 if lo == 0 else 4, round_=.22); c.both('x', [(2.10 + e, 1.42 + e), (3.05 - e, 1.42 + e), (3.05 - e, 1.95 - e), (2.10 + e, 1.95 - e)], m, off=o, thick=.012, nu=11 if lo == 0 else 5, nv=9 if lo == 0 else 4, round_=.18)
        if lo == 2: return
        c.D.box((0, yr + .05, .40), (1.80, .16, .12), TRIM, .035, 3 if lo == 0 else 1); c.D.box((0, yr + .055, .463), (1.10, .11, .010), Mat('2b2c2f', .8), .004, 1); c.both('x', [(3.20, 1.196), (4.72, 1.196), (4.72, 1.232), (3.20, 1.232)], TRIM, off=.010, thick=.016, nu=20 if lo == 0 else 6, nv=4)
        c.both('x', [(1.52, .60), (3.40, .61), (3.40, .69), (1.52, .68)], BLACK, off=.012, thick=.016, nu=18 if lo == 0 else 6, nv=4, round_=.0)
        if lo == 0:
            for sd in (1, -1):
                for z in (.76, 1.32, 1.92):
                    x, y = sd * .912, yr - .035
                    if c.sp.get('base') == 'carreto':
                        # The upper hinges follow the taper of the cargo doors.
                        x = sd * (.83 if z > 1.5 else .855)
                        hit, _ = c.hit('y', x, z)
                        if hit is None: continue
                        y = hit[1] + .004
                    c.D.tube([(x, y, z - .035), (x, y, z + .035)], .013, PAINT, 8)
                c.D.tube([(sd * .06, yr + .012, 1.02), (sd * .06, yr + .034, 1.04), (sd * .06, yr + .034, 1.20), (sd * .06, yr + .012, 1.22)], .009, TRIM, 8)
            for x in (-.55, -.18, .18, .55): kit.strip(c, [(x, 1.95), (x, 4.70)], .016, PAINT, 1, -.001, 8, 14, .45, 'z')
        kit.plate(c, (.52, .90), lift=(.012, .012 if c.sp.get("base") == "carreto" else -.004), xr=.40); kit.lettering(c, 'CARRETO', -.44, 1.30, 1, .038, CHROME); kit.mirror(c, 1.10, 1.32, .09, (.11, .10, .30), BLACK, BLACK); kit.handle(c, 1.80, 1.02, .16); kit.handle(c, 3.02, 1.02, .16); kit.exhaust(c, (.60,), .28, .026); kit.wipers(c, [(.06, .66, .68), (-.66, -.05, -.02)], .034); kit.rear_brake(c, .14, 2.10, .016, .008)
    s['details'] = det
    return s


CARNAME, UTILITY, MOTTO = 'Hum Mil', 'ELEN', 'a luz vai, mas volta'                       # what is written on the popular car and on the power company's fleet


def wrap(c, sg, q1, z0, z1, out, mat, r=.018, ribs=(), rise=0.):
    """Plastic bumper that hugs the body around both corners: from one wheel arch to the other, z0..z1 high."""
    lo = c.lod; zm = (z0 + z1) / 2; row = min(range(12 if lo == 0 else 7), key=lambda j: abs(c.rows[j][0 if sg < 0 else -1][2] - zm)); R = c.rows[row]
    k = R[:, 1] < q1 if sg < 0 else R[:, 1] > q1; P = R[k][:, :2]; P = P if sg < 0 else P[::-1]                                                             # centre line first, wheel arch last
    P = resample(np.r_[P[:0:-1] * [-1, 1], P], np.linspace(0, 1, [61, 23, 11][lo])); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.c_[-T[:, 1], T[:, 0]]; N *= np.sign(N[len(N) // 2, 1]) * sg
    h = z1 - z0; prof = [(-.03, 0), (out * .55, 0), (out - r * .3, r * .35), (out, r), (out, h * .5), (out - .002, h - r * 1.2), (out - r * .45, h - r * .35), (out * .45, h), (-.03, h + .004)] if lo < 2 else [(-.03, 0), (out, .01), (out, h - .01), (-.03, h)]
    rows = []
    for i, (p, n) in enumerate(zip(P, N)):
        e = abs(i / (len(P) - 1) * 2 - 1); f = 1 - .75 * smooth(.985, 1., e); up = rise * smooth(.55, 1., e); rows.append([(p[0] + n[0] * d * (f if d > 0 else 1), float(c.y(p[1] + n[1] * d * (f if d > 0 else 1))), z0 + v + up * (v / h)) for d, v in prof])
    loft(c.D, rows, mat)
    if lo == 0:
        for v, d in ribs: c.D.tube([(p[0] + n[0] * (out + d), float(c.y(p[1] + n[1] * (out + d))), z0 + v) for p, n in zip(P[3:-3], N[3:-3])], .0052, mat, 6, squash=1.5)


def hum():
    """Hum Mil: the square little runabout that never dies. Short sloping bonnet, tall flat roof, upright tail, black plastic all round."""
    L, W = 3.65, 1.555; hw = W / 2
    s = dict(L=L, W=W, wr=.274, ww=.158, arch=.330, track=.668, wheel='steel', demo='eceae4', old=True,
             axles=[dict(s=.715), dict(s=3.075)], barrel=.028,
             levels=[
                 dict(w=.690, f=.15, r=.13, df=.34, dr=.24, nf=3.6, nr=4., z=[(0, .20), (L, .225)], mat='black'),
                 dict(w=.738, f=.055, r=.055, df=.34, dr=.24, nf=4., nr=4.6, z=[(0, .215), (.8, .195), (2.9, .195), (L, .255)], mat='black'),
                 dict(w=.758, f=.012, r=.012, df=.33, dr=.24, nf=4.4, nr=5., z=[(0, .335), (.8, .295), (2.9, .295), (L, .37)], mat='black'),
                 dict(w=.768, f=.008, r=.006, df=.32, dr=.24, nf=4.4, nr=5., z=[(0, .47), (1, .47), (2.8, .48), (L, .51)]),
                 dict(w=.7725, f=.022, r=.008, df=.32, dr=.24, nf=4.4, nr=5., z=[(0, .565), (1, .62), (2.8, .65), (L, .67)], cz=.15),
                 dict(w=.766, f=.040, r=.020, df=.32, dr=.24, nf=4.2, nr=5., z=[(0, .660), (1, .765), (2.8, .815), (L, .835)], cz=.55),
                 dict(w=.742, f=.075, r=.045, df=.32, dr=.24, nf=4., nr=4.8, z=[(0, .722), (1, .848), (2.8, .905), (L, .925)], cz=1, sharp=True)],
             top=dict(z=[(0, .690), (.22, .752), (.55, .815), (.92, .872), (2, .905), (L, .930)], crown=[(0, .022), (.5, .034), (1.1, .032), (L, .012)], round=.036, creases=[(.010, .46, .53, .12, .98, .022)]),
             cabin=dict(w=.700, f=.845, r=3.585, df=.30, dr=.17, nf=3., nr=4.6, tumble=.30, barrel=.035),
             roof=dict(w=.575, f=1.395, r=3.455, df=.13, dr=.10, z=[(1.395, 1.378), (1.75, 1.420), (2.4, 1.432), (3.05, 1.424), (3.455, 1.398)], crown=.020, nf=3.4, nr=4.6, a=.36),
             pillars=(.74, .865, 1.385, 1.455, 1.865, 2.47), body_p=(.64, .85, 1.385, 1.455, 1.90, 2.40),
             flares=[(.715, .330, .012, .07), (3.075, .330, .012, .08)],
             floor=.275, seats=dict(x=.325, wheel=(1.455, .885), rows=[dict(s=1.86, z=.325, w=.47), dict(s=2.60, z=.345, xs=(0,), w=1.04, rake=18)]))
    s['gaps'] = door_gaps(1.075, 1.955, 2.875, .872, .245) + hood_gaps(.585, .640, .165, .945, .085) + [
        dict(axis='y', pts=[(-.585, .935), (-.592, .80), (-.585, .545), (.585, .545), (.592, .80), (.585, .935)], sgn=1, n=70)]
    s['pal'] = dict(seat='5c6064', side='3a3c40', lin='a8a69f', door='4c4d50', low='35363a'); s['handle_mat'] = TRIM
    s['pockets'] = dict(
        head=Pocket([(.392, .574), (.628, .578), (.628, .694), (.392, .688)], -1, .012, .050, True, far=HEAD),
        turn=Pocket([(.640, .580), (.712, .586), (.712, .692), (.640, .694)], -1, .010, .024, True, far=INDL),
        grille=Pocket([(-.376, .588), (.376, .588), (.376, .680), (-.376, .680)], -1, .010, .034, mat=TRIM, far=TRIM),
        tail=Pocket([(.608, .562), (.726, .566), (.722, .872), (.622, .874)], 1, .012, .030, True, far=TAIL),
        nook=Pocket([(-.262, .590), (.262, .590), (.250, .732), (-.250, .732)], 1, .016, .014, mat=PAINT, shrink=.97))
    s['gaps'].append(kit.fuel_door(3.19, .735, .058))

    def det(c):
        P = c.sp['pockets']; I = (INDL, INDR); lo = c.lod; PL = Mat('26282b', .74); kit.arch_lip(c, PL, .026, .010)
        wrap(c, -1, .355, .298, .528, .050, PL, ribs=((.158, .001), (.184, .001)), rise=-.02); wrap(c, 1, 3.435, .300, .532, .048, PL, ribs=((.160, .001), (.186, .001)), rise=-.02)
        kit.lamp_head(c, P['head'], [(.510, .632, .052)], [], []); kit.lamp_tail(c, P['turn'], [([(.648, .590), (.704, .595), (.704, .684), (.648, .686)], 4, 6, I)], deep=.012)
        kit.grille(c, P['grille'], 5, .0052, Mat('2c2e32', .55), d=.006, sq=1.8); kit.emblem(c, 0, .634, -1, .034, -.004)
        kit.lamp_tail(c, P['tail'], [([(.628, .772), (.716, .772), (.713, .862), (.632, .864)], 5, 5, I), ([(.620, .672), (.717, .672), (.716, .764), (.627, .764)], 5, 5, TAIL), ([(.616, .574), (.718, .576), (.717, .664), (.620, .664)], 5, 5, REV)])
        c.both('x', [(1.052, .462), (2.735, .474), (2.735, .548), (1.052, .536)], PL, off=.010, thick=.014, nu=[20, 10, 5][lo], nv=4)
        if lo == 0: c.both('x', [(1.060, .494), (2.728, .506), (2.728, .511), (1.060, .499)], Mat('8f9296', .4, .6), off=.0125, thick=.003, nu=18, nv=2)
        kit.plate(c, (.405, .661), lift=(.058, -.002)); kit.lettering(c, CARNAME, .355, .800, 1, .040, Mat('2b2d31', .4), f='archivo-black-latin-400'); kit.lettering(c, '1.0', -.40, .800, 1, .032, Mat('c8372b', .35)); kit.emblem(c, 0, .800, 1, .026)
        kit.mirror(c, 1.165, .925, .045, (.080, .070, .112), BLACK, BLACK, False); kit.handle(c, 1.835, .795, .115); kit.handle(c, 2.665, .812, .115); kit.exhaust(c, (.42,), .215, .0185)
        kit.wipers(c, [(.47, -.33, -.045)], .030); kit.wipers(c, [(-.27, .12, .02)], sg=1); kit.beads(c, BLACK, .0048); kit.rear_brake(c, .10, 1.338, .012, .018)
        if lo < 2:                                                                           # drip rails: the welded gutters along the roof
            for sd in (1, -1): q = np.linspace(1.50, 3.36, 17 if lo == 0 else 7); c.D.tube([(sd * (.566 - .010 * abs(v - 2.4)), float(c.y(v)), float(c.roof_z(.566, v)) + .0015) for v in q], .0075, PAINT, 6 if lo == 0 else 4, squash=.8)
        if lo == 0:
            z = lambda x, q: float(c.ztop(x, q)); K = [(-.40, .80), (-.17, .80), (-.17, .885), (-.40, .885)]                                                  # the little off-centre louvre at the foot of the screen
            c.patch('z', kit.fillet(K, .010, 3), TRIM, off=.0022, thick=.006, nu=9, nv=4)
            for i in range(5): v = .812 + i * .0155; c.D.tube([(x, float(c.y(v)), z(x, v) + .0055) for x in np.linspace(-.388, -.182, 7)], .0032, TRIM, 5)
            [c.D.revolve([(.0075, -.002), (.0075, .006), (.004, .0095), (0, .0095)], TRIM, 10, 'z', (x, float(c.y(.862)), z(x, .862))) for x in (-.10, .18)]                                       # washer nozzles
            c.D.tube([(.40, float(c.y(1.52)), float(c.roof_z(.40, 1.52)) - .003), (.40, float(c.y(1.56)), 1.47), (.40, float(c.y(2.02)), 1.80)], [.0085, .0035, .0022], TRIM, 6)      # aerial on the front edge of the roof
            k = [(q, zz) for q, zz in ((1.10, .62), (1.10, .40), (1.985, .64), (1.985, .42))]                                                               # door hinges peep out of the gaps
            [c.D.tube([(h[0] - .001 * sd, h[1], h[2] - .020), (h[0] - .001 * sd, h[1], h[2] + .020)], .0055, PAINT, 6) for sd in (1, -1) for q, zz in k for h in [c.hit('x', q - .016, zz, sd)[0]] if h is not None]
    s['details'] = det
    return s


SPECS = dict(marujo=marujo, pipoca=pipoca, jangada=jangada, boiadeiro=boiadeiro, vendaval=vendaval, relampago=relampago, trovao=trovao, joaninha=joaninha, carreto=carreto, hum=hum)


if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if not a.startswith('-')] or list(SPECS)
    prev = '--preview' in sys.argv
    for nm in names:
        t = time.time(); reset()
        sp = SPECS[nm]()
        c = Car(sp, 0)
        body, glass = c.final(rays=12 if prev else 28)
        print(nm, 'body', body.tris, 'glass', glass.tris, 'verts', len(body.pos), 'time %.1f' % (time.time() - t))
        if prev:
            w = bake_wheel(sp['wheel'], 0)
            reset(); stage()
            col = hexc(sp.get('demo', 'b3261e'))
            show(body, paint=col); show(glass, glass=True)
            for ax in sp['axles']:
                for sd in (1, -1):
                    ob = show(w); ob.location = (sd * sp['track'], ax['s'] - sp['L'] / 2, sp['wr'])
                    ob.scale = (sp['ww'], sp['wr'], sp['wr'])
                    if sd < 0: ob.rotation_euler[2] = math.pi
            d = os.environ.get('PV', '/tmp')
            view = os.environ.get('VIEW', 'fq')
            cams = dict(fq=((4.1, -5.0, 1.75), (0, 0, .62), 50), rq=((-4.2, 5.0, 1.9), (0, 0, .62), 50), side=((9, 0, 1.0), (0, 0, .68), 62),
                        front=((0, -8, .95), (0, 0, .7), 70), top=((.01, 0, 11), (0, 0, 0), 60), cab=((1.9, -1.6, 1.75), (.2, .1, .9), 35))
            for v in view.split(','):
                cam, tg, ln = cams[v]
                t = time.time()
                render(f'{d}/{nm}_{v}.png', cam, tg, ln, (720, 405), int(os.environ.get('SPP', '10')))
                print(v, 'render %.1f' % (time.time() - t))
