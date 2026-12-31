"""Sedã elétrico br111. Malha própria, sem marcas na carroceria. Distâncias a partir do nariz."""
import numpy as np
import carkit as kit
from carlib import PAINT, TRIM, CHROME, DARKMET, HEAD, TAIL, BRAKE, INDL, INDR, REV, Mat, Pocket
from cars import hood_gaps
from props import text


def sedan():
    L = 4.80
    return dict(
        L=L, W=1.88, wr=.35, ww=.235, arch=.394, track=.81,
        axles=[dict(s=.92), dict(s=3.84)], barrel=.029,
        levels=[
            dict(w=.804, f=.17, r=.21, z=[(0,.166), (L,.185)], mat='black'),
            dict(w=.90, f=.048, r=.10, z=[(0,.17), (1,.16), (3.7,.16), (L,.209)], mat='black', sharp=True),
            dict(w=.93, f=.023, r=.089, z=[(0,.209), (1,.209), (3.7,.213), (L,.255)], mat='trim'),
            dict(w=.913, f=.058, r=.05, z=[(0,.266), (1,.26), (3.5,.259), (L,.31)], sharp=True),
            dict(w=.91, f=.024, r=.023, z=[(0,.38), (1,.34), (3.6,.39), (L,.42)], waist=.013),
            dict(w=.923, f=0, r=.0, z=[(0,.46), (1,.54), (3.6,.56), (L,.56)], waist=.022),
            dict(w=.938, f=.026, r=.051, z=[(0,.54), (1,.646), (2.9,.78), (3.7,.72), (L,.64)], cz=.16, sharp=True),
            dict(w=.927, f=.05, r=.03, z=[(0,.59), (1,.737), (3.6,.876), (L,.772)], cz=.34),
            dict(w=.90, f=.087, r=.032, z=[(0,.629), (1,.774), (3.6,.935), (L,.93)], cz=.48),
            dict(w=.84, f=.129, r=.049, z=[(0,.65), (L,1.04)], df=.695, dr=.535, nf=2.4, nr=2.75)],
        top=dict(z=[(0,.586), (.4,.705), (.96,.793), (1.45,.838), (2.72,.919), (3.9,.99), (4.42,1.006), (L,1.041)],
                 crown=[(0,.033), (.9,.055), (1.6,.065), (3.3,.041), (4.32,.036), (L,.021)], round=.064,
                 haunch=[(.91,.037,.48,.71), (3.84,.024,.47,.735)],
                 creases=[(.017,.296,.56,.13,1.44,.043), (-.012,.415,.695,.223,1.535,.045)]),
        flares=[(.92,.394,.016,.088), (3.84,.394,.026,.145)],
        cabin=dict(w=.815, f=1.186, r=4.424, df=.474, dr=.688, nf=2.6, nr=2.4, tumble=.162, barrel=.058, vb=.044, vt=.948),
        roof=dict(w=.653, f=2.106, r=3.601, df=.238, dr=.385, nf=2.75, nr=2.55, barrel=.067,
                  z=[(2.106,1.322), (2.39,1.393), (2.766,1.42), (3.127,1.389), (3.601,1.278)], crown=.040),
        pillars=(.747,.849,1.411,1.472,2.138,2.38), panorama=True,
        gaps=[
            dict(axis='x', pts=[(1.54,.876), (1.569,.657), (1.552,.41), (1.586,.244)]),
            dict(axis='x', pts=[(2.567,.934), (2.61,.781), (2.65,.50), (2.672,.244)]),
            dict(axis='x', pts=[(1.586,.244), (2.672,.244), (3.316,.244)]),
            dict(axis='x', pts=[(3.594,1.009), (3.555,.839), (3.413,.615), (3.316,.244)], smooth=True),
            *hood_gaps(.547, .70, .305, 1.416, .183),
            *[dict(axis='z', pts=[(sd*.67,4.09), (sd*.681,4.43), (sd*.671,4.628)], n=25) for sd in (-1,1)],
            dict(axis='y', pts=[(-.678,.98), (-.54,.657), (-.48,.63), (.48,.63), (.54,.657), (.678,.98)], sgn=1, n=85),
            kit.fuel_door(3.918, .87, .078, -1)],
        pockets=apertures(), details=trim,
        floor=.258, seats=dict(x=.391, wheel=(1.99,.889), rows=[
            dict(s=2.461, z=.30, w=.526, rake=20), dict(s=3.315, z=.307, xs=(0,), w=1.26, rake=22)]),
        pal=dict(dash='1c2a3b', low='646c75', seat='c1beb3', side='333f4e', door='aaa89f', lin='3e4b57'),
        rimcol='263442', instruments=displays, selector=selector)


def apertures():
    return dict(
        head=Pocket([(.399,.567),(.684,.58),(.829,.606),(.858,.702),(.76,.678),(.561,.64)],
                    -1,.016,.059,True,far=HEAD,curve=2),
        drl=Pocket([(.504,.369),(.609,.49),(.706,.49),(.852,.346),(.834,.304),(.739,.3)],
                   -1,.025,.034,True,mat=TRIM,far=TRIM,curve=1),
        low=Pocket([(-.641,.2),(.641,.2),(.493,.28),(.345,.310),(-.345,.310),(-.493,.28)],
                   -1,.019,.042,mat=TRIM,far=TRIM),
        diffuser=Pocket([(-.766,.247),(.766,.247),(.572,.445),(.415,.488),(-.415,.488),(-.572,.445)],
                        1,.027,.047,mat=TRIM,far=TRIM,curve=2))


def nose(c):
    p = c.sp['pockets']
    kit.lamp_head(c,p['head'],[(.598,.606,.021),(.742,.63,.028)],
                  [([(.443,.576),(.66,.591),(.815,.617),(.837,.678)],.006)],
                  [([(.687,.649),(.797,.672)],.006)])
    kit.grille(c,p['low'],2,.006,DARKMET,frame=TRIM)
    kit.grille(c,p['drl'],0,frame=TRIM)
    if c.lod == 2: return
    for sd in (-1,1):
        for i in range(4 if not c.lod else 2):
            d = i*.018
            path = [(.618+d,.479),(.531+d,.373+d*.28),(.742+d*.14,.309+d*.80),(.829-d*.47,.316+d)]
            kit.strip(c,kit.mx(path,sd), .0036 if not c.lod else .005, HEAD, -1,
                      .012 if not c.lod else -.006, 5, 26 if not c.lod else 11)
        kit.strip(c,kit.mx([(.85,.672),(.863,.571),(.836,.545),(.684,.523)],sd),.012,TRIM,-1,-.003,6,19)
        kit.strip(c,kit.mx([(.838,.548),(.78,.535),(.686,.526)],sd),.006,HEAD,-1,-.013,5,9)
    kit.sensors(c,(.24,.754),.507,-1)


def stern(c):
    p = c.sp['pockets']
    kit.grille(c,p['diffuser'],0,frame=TRIM)
    # Single dark ribbon reaches from one shoulder to the other. The stop lamps,
    # position lamps, reversing lights and indicators have independent materials.
    n = [19,11,6][c.lod]
    c.patch('y',[(-.68,.866),(.68,.866),(.68,.933),(-.68,.933)],TRIM,nu=n*2,nv=3)
    c.both('y',[(.32,.874),(.676,.814),(.837,.846),(.882,.904),(.796,.953),(.611,.938),(.34,.929)],
           TRIM,off=.006,nu=n,nv=3,sgn=1)
    c.patch('y',[(-.68,.891),(.68,.891),(.68,.911),(-.68,.911)],TAIL,off=.011,nu=n*2,nv=2)
    c.both('y',[(.67,.892),(.88,.897),(.877,.914),(.67,.91)],TAIL,off=.013,nu=n,nv=2)
    if c.lod == 2: return
    c.both('y',[(.409,.875),(.804,.835),(.845,.879),(.488,.883)],BRAKE,off=.01,nu=n,nv=3)
    c.both('y',[(.637,.914),(.844,.919),(.813,.924),(.659,.920)],(INDL,INDR),off=.013,nu=n,nv=2)
    c.both('y',[(.321,.432),(.449,.426),(.459,.449),(.321,.454)],REV,off=.008,nu=6,nv=2)
    c.both('y',[(.448,.426),(.561,.395),(.542,.424),(.459,.449)],TAIL,off=.008,nu=6,nv=2)
    kit.rear_brake(c, .165, 1.278, .018, .003)
    kit.sensors(c,(.295,.654),.545,1)
    for sd in (-1,1):
        kit.strip(c,kit.mx([(.535,.629),(.761,.633),(.826,.598),(.87,.476),(.859,.389)],sd),
                  .008,TRIM,1,-.002,5,21)
        for x in (.282,.39,.49,.587):
            a = .405 - .52*max(0,x-.444)
            c.patch('y',[(sd*(x+.022),.23),(sd*(x+.043),.23),(sd*(x+.009),a),(sd*(x-.006),a)],
                    DARKMET,off=.019,thick=.071,nu=2,nv=5)
        if not c.lod:
            for i in range(15):
                x = .485+i*.022
                u = 1-((x-.701)/.245)**2
                for j in range(1 if u<.45 else 2):
                    z = .878 - .017*j - .009*u
                    q = kit.surf(c,sd*x,z,1,-.014)
                    c.D.box(q,(.010,.006,.009),TAIL,.002,1,rot=kit.Ry(sd*.65))


def trim(c):
    nose(c)
    stern(c)
    kit.arch_lip(c,PAINT,.017,.006)
    kit.mirror(c,1.694,.935,.043,(.095,.082,.11))
    if c.lod == 2: return
    kit.plate(c,(.393,.354),lift=(.012,.016))
    kit.beads(c,CHROME,.004)
    kit.wipers(c,[(.055,.61,.59),(-.585,-.06,-.017)])
    kit.skirt(c,1.365,3.402,.176,.023,.036)
    c.handles = [(2.345,.80),(3.366,.854)]
    for q,z in c.handles:
        for m,r,off in ((TRIM,.021,.003),(PAINT,.016,.006)):
            c.both('x',[(q-.071,z-r),(q+.086,z-r+.007),(q+.068,z+r+.007),(q-.086,z+r)],
                   m,off=off,thick=.004,nu=9,nv=4,round_=.41)
    c.both('x',[(1.277,.488),(1.38,.488),(1.497,.617),(1.435,.676),(1.336,.693),(1.393,.618)],TRIM,nu=7,nv=3)
    c.both('x',[(1.396,.608),(1.479,.614),(1.467,.623),(1.391,.616)],DARKMET,off=.01,nu=5,nv=2)
    c.both('x',[(1.383,.22),(3.365,.218),(3.054,.298),(1.525,.248)],TRIM,nu=22,nv=3)
    if c.lod == 0:
        c.both('x',[(1.562,.225),(3.303,.225),(3.177,.247),(1.772,.233)],DARKMET,off=.009,nu=24,nv=2)


def display_light(colour, channel):
    # 0..20: three seven-segment digits. 21..26: legend, units, D, R and regen.
    return Mat(colour, .34, 0, 'painel', channel/255)


def cluster(b, p):
    # Draw in the plane of the instrument glass, facing the seats.
    def label(s, x, z, size, width, channel=21, colour='c9fcff'):
        m = np.array([[-1,0,0,p[0]-x],[0,0,1,p[1]+.0157],
                      [0,1,0,p[2]+z],[0,0,0,1]],float)
        text(b,s,size,display_light(colour,channel),m,'barlow-condensed-latin-700',2,width)
    label('BYD Seal',0,.025,.019,.139)
    label('km/h',.067,-.006,.012,.044,22)
    label('mph',.067,-.022,.012,.044,23)
    label('D',-.068,-.013,.023,.024,24,'77ffda')
    label('R',-.092,-.013,.023,.024,25,'ffaf52')
    for sd in (-1,1):
        b.box(p+[sd*.084,.015,.025],(.056,.002,.003),display_light('49cad4',21))
        for i in range(5):
            b.box(p+[sd*(.062+.012*i),.015,-.035],(.009,.002,.004),display_light('54ffd8',26))
    for i in range(3):
        x = (i-1)*.023
        for j,(u,v) in enumerate(((0,2),(1,1),(1,-1),(0,-2),(-1,-1),(-1,1),(0,0))):
            dims = (.0039,.0015,.0137) if u else (.0156,.0015,.0039)
            b.box(p+[x-u*.008,.0157,-.013+v*.008],dims,display_light('efffff',7*i+j))


def displays(b, face, sx, trim):
    """Flat cluster and 15.6-inch centre display with an inset navigation map."""
    glass = Mat('0e2033', .14)
    for x, w, h, z in ((sx,.262,.107,.007), (0,.354,.204,-.017)):
        p = face(x, -.03) + [0, .058, z]
        b.box(p, (w,.024,h), TRIM, .009, 2)
        b.box(p + [0,.012,0], (w-.015,.003,h-.015), glass, .001)
        if x:
            cluster(b, p)
        else:
            blue = display_light('355979',21)
            teal = display_light('51d7ed',21)
            for dx in (-.11,-.046,.029,.092):
                b.box(p + [dx,.014,0], (.004,.001,.146), blue, rot=kit.Ry(dx*2))
            for dz in (-.05,.0,.05):
                b.box(p + [0,.014,dz], (.287,.001,.004), blue, rot=kit.Ry(.10))
            b.tube([p+[u,.017,v] for u,v in ((-.061,-.071),(-.056,.006),(.037,-.004),(.041,.061))], .003, teal, 5)
            b.revolve([(.008,0), (0,.002)], trim, 10, 'y', p+[.041,.017,.061])
    for sd in (-1,1):
        q = [face(sd*x, -.133+.037*(x/.69)**2) for x in (.16,.36,.57,.699)]
        b.tube(q, .006, trim, 6)
        b.tube(np.array(q)+[0,.002,.009], .003, teal, 5)


def selector(b, ys, zf, trim):
    p = np.array([0,ys-.302,zf+.229])
    b.box(p, (.159,.25,.032), TRIM, .014, 2)
    b.box(p + [0,0,.026], (.05,.086,.045), trim, .012, 2)
    b.box(p + [0,.0,.048], (.042,.067,.018), Mat('8eaab8', .12, .58), .008, 2)
    for sd in (-1,1):
        for i in range(3):
            b.box(p + [sd*.052, (i-1)*.037, .017], (.023,.027,.005), DARKMET, .002)
        b.revolve([(.037,0),(.036,.006),(.031,.006),(.030,-.03),(0,-.03)], TRIM, 16, 'z', (sd*.039,ys-.057,zf+.245))
