"""Museu do Amanhã de São Telmo. Eixo X ao longo do píer, praça a oeste, mar a leste.
Modelo paramétrico próprio para Vento Sul. Execute com o ambiente de arch.py:
python tools/blender/amanha.py all --out assets-src/b/x_saotelmo.glb
"""
import math
import numpy as np
import arch
from arch import Prefab, Mat
from props import text

# The packed fourth material value selects the finish in the world shader.
WHITE = Mat('f6f4ec', .42, 0, 'museu', .4)
STEEL = Mat('f1f4ef', .31, .16, 'museu', .4)
EDGE = Mat('c6d0d2', .38, .4)
GLASS = Mat('143444', .11, .48, 'museu', .6)
BLUE = Mat('28566a', .17, .5, 'museu', .6)
FRAME = Mat('2c3d44', .44, .76)
LAMP = Mat('ffdfa3', .25, 0, 'lamp')
POOL = Mat('61c5bf', .12, .05, 'museu')
STONE = Mat('cecabe', .62, 0, 'museu', .2)
TILE = Mat('c7c2b7', .56, 0, 'museu', .2)
GRANITE = Mat('9b9b93', .76, 0, 'generic', .3)
EARTH = Mat('736652', .92)
WOOD = Mat('ab774c', .6, 0, 'trunk', .31)
BORDER = Mat('cac8b9', .63)
TAU = math.tau
SIDES = (-1, 1)


def beam(b, p, q, w, d, mat=WHITE):
    """Rectangular girder. The first dimension follows its axis."""
    p, q = np.array(p, float), np.array(q, float)
    t = q - p
    a = t / np.linalg.norm(t)
    v = np.array([-a[1], a[0], 0])
    v = v / np.linalg.norm(v) if np.linalg.norm(v) > .0001 else np.array([0.,1.,0.])
    b.box((p+q)*.5,(np.linalg.norm(t),w,d),mat,rot=np.column_stack((a,v,np.cross(a,v))))


def ribbon(b, rings, mat):
    """Closed sections along a curved edge. Keep the changing depth visible underneath."""
    g = np.array(rings, float)
    b.grid(g,mat,closed_v=True)
    b.poly(g[0],mat)
    b.poly(g[-1],mat,flip=True)


def section(x,y,z,w,h):
    return [(x,y+dy*w*.5,z+dz*h*.5) for dy,dz in ((-1,-1),(1,-1),(1,1),(-1,1))]


def edge(x):
    # Shallow ellipse at the square. The seaward tip has an angular prow.
    a = min(1.,max(0.,(-x-146)/24))
    c = min(1.,max(0.,(x-153)/17))
    return 17.3*math.sqrt(1-.997*a*a) - 1.24*c*c


def roof(x):
    return 18.5 + 1.15*(x/170)**2 + 3.55*(max(x-105,0)/65)**1.28


def eave(x):
    return roof(x) - edge(x)*(.213+.238*max(x-105,0)/65)


def wings(lod):
    """Continuous spine, 12 bays of chevrons and two open cantilevers."""
    p = Prefab(340, 36.8, 24, air=True, sombra=6)
    b = p.b
    xs = np.unique(np.r_[np.linspace(-170,-146,(19,10,5)[lod]),np.linspace(-146,153,11),[166,170]])
    ribbon(b,[section(x,0,roof(x)-.32,1.38,.98) for x in xs],WHITE)
    for sd in SIDES:
        ribbon(b,[section(x,sd*edge(x),eave(x)-.41,1.56,1.29) for x in xs],WHITE)
        # Lower rails rise from the bases of the fan walls. Full-depth
        # triangulation along the sides keeps the long ends open to the sky.
        for end, start in ((-170,-100),(170,105)):
            X = np.linspace(start,end, (16,10,7)[lod])
            def foot(x):
                t = (x-start)/(end-start)
                return (x,sd*edge(x)*(.8+.20*t),3.9+(eave(end)-4.38)*t)
            ribbon(b,[section(*foot(x),1.34,1.42-.32*abs((x-start)/(end-start))) for x in X],WHITE)
            for j,(x0,x1) in enumerate(zip(X,X[1:])):
                if j%3==0:
                    beam(b,foot(x0),(x1,sd*edge(x1),eave(x1)-.7),1.06,.93)
                    if lod<2 and j+4<len(X):
                        # Curved gussets easing the chevrons into the ribs.
                        x = x1
                        ribbon(b,[section(x,sd*edge(x)*(1-t),eave(x)-.34+(roof(x)-eave(x))*t-
                                          2.57*(1-t/.38)**2,1.08,.98-.29*t)
                                  for t in np.linspace(0,.38,6 if not lod else 3)],WHITE)
                if lod<2 and j+1<len(X)-1:
                    for k in range(1, (6 if not lod else 4)):
                        u = k/(6 if not lod else 4)
                        a = x0 + (x1-x0)*u
                        d = a+(x1-x0)*.69
                        beam(b,foot(a),(d,sd*edge(d),eave(d)-.4),.22 if not lod else .29,.17,STEEL)
            # Collision follows the underside of the open truss, never a
            # rectangular wall between the end of the museum and the square.
            for x0,x1 in zip(X[::3],X[3::3]):
                p.casco([v for x in (x0,x1) for v in section(*foot(x),1.12,1.04)])
    length = 326/12
    for j in range(12):
        x0 = -163 + j*length
        for sd in SIDES:
            # 48 combs of solar blades. The outer ranks open upwards, exposing
            # white undersides and the blue-grey photovoltaic surfaces above.
            for half in (0,1):
                x = x0+half*length*.5
                flip = 1 if x0+length*.5<0 else -1
                def joint(u):
                    k = (half+u)*.5
                    a = x+length*.5*u
                    f = (.5-abs(k-.5))*2
                    v = min(1., (170-abs(a))/28)
                    h = f**1.10 * v
                    q = a + 6.7*flip*v
                    return (a,sd*.51,roof(a)-.19), (q,sd*(edge(q)-.38),eave(q)+h*8.84-.24)
                a,c = joint(0)
                beam(b,a,(c[0],c[1],eave(c[0])-.38),.76,.74,WHITE)
                count = (12,8,4)[lod]
                for i in range(count):
                    a,c = joint((i+.5)/count)
                    w = length*.5/count
                    # Store the opening of each blade. Both passes of the
                    # renderer turn it around the spine as the sun moves.
                    amount = max(0.,min(1.,(c[2]-eave(c[0])+.24)/8.84))
                    code = .86+.14*amount
                    blade = Mat(STEEL.color,.31,.16,'museu',code)
                    beam(b,a,c,w*(.78 if lod<2 else .91),.215 if lod<2 else .28,blade)
                    if not lod:
                        u = (np.array(c)-a)
                        offset = np.array((0.,0.,.117))
                        panel = Mat('718898',.22,.62,'museu',code)
                        beam(b,a+u*.055+offset,a+u*.932+offset,w*.53,.028,panel)
                    if i%4==0 and lod<2 and c[2]-eave(c[0])>.72:
                        ram = Mat(EDGE.color,.38,.40,'museu',code)
                        beam(b,(c[0]-.18,c[1],eave(c[0])-.25),c,.11,.13,ram)
        if j not in (0,11):
            for sd in SIDES:
                a = x0
                beam(b,(a,0,roof(a)-.66),(a,sd*17.3,eave(a)-.7),.42,.6)
    # Solid prow and a rounded cap at the opposite, city-facing tip.
    for sd in SIDES:
        beam(b,(169.4,0,roof(170)-.72),(169.4,sd*edge(170),eave(170)-.7),1.94,1.62)
        for x in (-159.5, -152.4, 149.5, 160.4):
            beam(b,(x,0,roof(x)-.62),(x,sd*edge(x),eave(x)-.56),1.06,.94)
    cap = [(1.71*math.sin(t)-168.91, 4.13*math.cos(t), 18.95-.62*abs(math.cos(t)))
           for t in np.linspace(math.pi,TAU,17 if not lod else 9)]
    b.tube(cap,.66,WHITE,10 if not lod else 6)
    for a,c in zip(xs,xs[1:]):
        for sd in SIDES:
            p.casco([(x,y,z+dz) for x in (a,c) for y,z in ((0,roof(x)),(sd*edge(x),eave(x))) for dz in (-.69,.25)])
    return p


def fan(p, x, direction, lod):
    """The plaza looks into a large fan. At the other end it sits over a panoramic window."""
    b = p.b
    front = direction < 0
    low = 4.42 if front else 8.92
    rise = 13.94-low
    ox = x+direction*.61
    # A lintel and two feet leave the whole centre open to a person entering.
    for sd in SIDES:
        b.box((x,sd*12.14,2.03),(1.12,4.27,4.06),WHITE)
        p.solid(x,sd*12.14,0,1.12,4.27,4.06)
        for y in (3.6,9.86):
            b.box((ox-.25*direction,sd*y,1.95),(.54,.155,3.9),FRAME)
            p.solid(x,sd*y,0,1.04,.155,3.9)
        # Side lights. The central seven metres of both portals stay clear.
        b.box((x,sd*6.73,1.96),(.16,6.12,3.92),GLASS)
        p.solid(x,sd*6.73,0,.16,6.12,3.92)
        if lod < 2:
            for j in range(1,5):
                b.box((x,sd*(3.6+j*1.25),1.98),(.19,.048,3.96),EDGE)
            b.box((x,sd*6.73,1.48),(.20,6.25,.073),STEEL)
    b.box((x,0,4.12),(1.14,28.4,.44),WHITE)
    p.solid(x,0,3.9,1.15,28.5,12.96)
    if not front:
        b.box((x,0,6.34),(.48,27.9,4.1),GLASS)
        b.box((x,0,8.51),(1.16,28.5,.56),WHITE)
        for y in np.linspace(-13.75,13.75,17):
            b.box((x,y,6.3),(.57,.075,4.1),FRAME)
    n = (22,18,10)[lod]
    def rim(u):
        return 14.36*math.sin(1.30*u)/math.sin(1.30), low+rise*(1-math.cos(1.30*u))/(1-math.cos(1.30))
    # Closed thickness at the perimeter prevents a crack against the roof.
    R = [rim(u) for u in np.linspace(-1,1,n+1)]
    crown = 18.06
    for i,((u,h),(v,k)) in enumerate(zip(R,R[1:])):
        b.add([(ox,u,h),(ox,v,k),(ox,0,crown)],[(0,1,2),(2,1,0)],BLUE if i%4==1 else GLASS)
        b.add([(ox,u,low-.14),(ox,v,low-.14),(ox,v,k),(ox,u,h)],[(0,1,2,3),(3,2,1,0)],WHITE)
        if lod < 2:
            s = .47
            beam(b,(ox+direction*.04,u*s,crown+(h-crown)*s),
                 (ox+direction*.04,v*s,crown+(k-crown)*s),.048,.062,FRAME)
    for y,z in R:
        beam(b,(ox+direction*.089,0,crown),(ox+direction*.089,y,z),.21,.135 if not lod else .18,WHITE)
    for sd in SIDES:
        beam(b,(x,sd*14.42,13.84),(x,0,crown),1.46,.67)
        b.box((x,sd*14.35,8.94),(1.26,.98,10.16),WHITE)
    b.tube([(ox+direction*.06,y,z) for y,z in R], .142, WHITE, 8 if lod<2 else 4)
    # The little half-round oculus where the ribs meet.
    for r,m in ((1.68,WHITE),(1.22,GLASS)):
        b.revolve([(r,0),(r,direction*.26),(0,direction*.26)],m,22,'x',
                  (ox+direction*(.22 if r>1.3 else .51),0,crown-.023),arc=(math.pi,TAU))
    if not lod:
        for sd in SIDES:
            b.box((ox,sd*6.72,3.66),(.28,6.22,.13),LAMP)
    for sd in SIDES:
        p.light((x+direction*.61,sd*6.72,3.65),'ffedc9',5.8)


def hall(lod):
    p = Prefab(207,35,18.9,sombra=5.4)
    b = p.b
    for x,sd in ((-100,-1),(105,1)):
        fan(p,x,sd,lod)
    # The exhibition level is the ceiling of a continuous shaded public arcade.
    b.box((2.5,0,7.83),(201.8,26,.54),WHITE)
    p.solid(2.5,0,7.56,201.8,26,.54)
    for sd in SIDES:
        beam(b,(-100,0,18.03),(-100,sd*15.65,14.71),.63,.56)
        a = [(x,y*sd,z) for x in (-100,105) for y,z in ((0,18.19),(16.2,14.3),(16.2,13.66),(0,17.55))]
        b.add(a,[(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],WHITE)
        # The middle break in each long gallery opens on the two bridges
        # across the reflecting pools. The wing roots flare out at the eaves.
        for x0,x1 in ((-100,-55),(-49,-3),(3,49),(55,105)):
            mid, span = (x0+x1)*.5, x1-x0
            p.solid(mid,sd*12.82,0,span,.69,7.75)
            y = sd*12.82
            b.box((mid,y,1.01),(span,.62,2.02),WHITE)
            b.box((mid,y,4.58),(span,.27,5.15),GLASS)
            b.box((mid,y,7.27),(span,.66,.82),WHITE)
            if lod < 2:
                for xx in np.linspace(x0,x1,19 if not lod else 9):
                    b.box((xx,y,4.53),(.077,.35,5.05),EDGE)
                b.box((mid,y,5.67),(span,.34,.065),EDGE)
            for xx in (x0,x1):
                b.box((xx,y,3.96),(.54,1.64,7.92),WHITE,.095 if not lod else 0)
        # Recessed side glazing and fins above the concrete base.
        b.box((2.5,sd*13.17,10.05),(205,.82,5.2),WHITE)
        b.box((2.5,sd*13.24,13.36),(205,.46,2.22),BLUE)
        p.solid(2.5,sd*13.25,7.7,205,1.1,6.92)
        for i in range(10):
            x0 = -100+i*20.5
            x1 = x0+20.5
            def outer(t):
                return (x0+t*20.5,sd*(13.16+t*3.95),5.7+t*9.26)
            beam(b,(x0,sd*13.5,5.74),(x1,sd*13.5,5.74),1.1,1.22)
            beam(b,outer(0),outer(1),1.02,.89)
            beam(b,(x0,sd*13.2,5.7),(x0+3,sd*17.1,14.86),.9,1.13)
            if lod<2:
                for j in range(1,15 if not lod else 8):
                    t = j/(15 if not lod else 8)
                    a = outer(t)
                    beam(b,a,(x0+3+17.5*t,sd*17.08,14.86),.225,.18,STEEL)
            if i%2==0:
                ribbon(b,[
                    [(x0+q*w,sd*r,z) for q,r in ((-1,12.2),(1,12.2),(1,d),(-1,d))]
                    for w,d,z in ((.54,13.5,0),(.62,13.82,3.1),(1.17,14.1,6.32),
                                  (1.62,15.42,10.04),(2.1,17.4,14.8))],WHITE)
                p.solid(x0,sd*13.0,0,1.16,1.6,7.4)
        b.box((2.5,sd*8.65,7.46),(201,.14,.2),LAMP)
        b.box((2.5,sd*11.8,7.27),(201,1.,.58),EDGE)
    for x in np.linspace(-94,99,22 if lod<2 else 9):
        if lod<2:
            b.box((x,0,7.19),(.28,25.9,.84),BORDER)
            b.box((x,0,6.738),(.107,17,.081),LAMP)
    p.olho(*[(x,0,2.1) for x in (-93,-52,0,52,95)])
    return p


def basin(b,x0,x1,y0,y1,lod):
    x = .5*(x0+x1)
    y = .5*(y0+y1)
    b.box((x,y,.033),(x1-x0,y1-y0,.062),POOL)
    for sd in SIDES:
        b.box((x,y+sd*(y1-y)*.999,.068),(x1-x0+.37,.34,.14),BORDER)
        b.box((x+sd*(x1-x),y,.068),(.34,y1-y0,.14),BORDER)
        if lod == 0:
            b.box((x,y+sd*((y1-y)-.206),.063),(x1-x0-.3,.078,.016),EDGE)


def bench(p,x,y,lod):
    b = p.b
    b.box((x,y,.19),(3.6,.84,.38),WHITE,.039 if not lod else 0)
    p.solid(x,y,0,3.6,.84,.465)
    if not lod:
        for j in range(6):
            b.box((x,y+(j-2.5)*.132,.42),(3.54,.113,.084),WOOD,.009)
    else:
        b.box((x,y,.421),(3.54,.8,.08),WOOD)


def promenade(lod):
    """A continuous quay. The low west end connects to the boulevard through access()."""
    p = Prefab(370,85,2.32,air=True)
    b = p.b
    # x=-181..189. The parapet extends below the lowest trough so that a
    # boat cannot slip under the mesh in a storm.
    b.box((4,0,-3.19),(370,85,6.34),GRANITE)
    b.box((4,0,-.145),(370.02,85.02,.29),TILE)
    p.solid(4,0,-6.36,370,85,6.36)
    basin(b,105.63,183,-30,30,lod)
    for sd in SIDES:
        for a,c in ((-123,-55.4),(-48.6,-3.5),(3.5,48.6),(55.4,105.47)):
            basin(b,a,c,*sorted((sd*17.8,sd*30)),lod)
        b.box((4,sd*42.24,.054),(370,.51,.115),BORDER)
        b.box((4,sd*42.52,-.63),(370,.07,.41),FRAME)
        b.box((4,sd*39.5,.005),(370,.32,.011),GRANITE)
        b.box((4,sd*31.8,.006),(370,.085,.013),FRAME)
        # The rows of palms leave the two long paths open. Each group lines
        # up with a crossing, and the space facing the bay stays unplanted.
        for j in range(10 if lod < 2 else 0):
            x = -142+32*j
            b.box((x,sd*35.8,.089),(19.4,3.66,.18),BORDER)
            b.box((x,sd*35.8,.18),(19.1,3.37,.033),EARTH)
            if lod < 2:
                bench(p,x-6.9,sd*32.97,lod)
                bench(p,x+6.9,sd*32.97,lod)
                b.box((x,sd*35.8,.248),(18.85,3.25,.142),Mat('7e9b55',.94))
                y = sd*39.01
                b.box((x,y,1.05),(.158,.158,2.1),FRAME)
                b.box((x,y,2.186),(.232,.232,.239),LAMP)
                p.solid(x,y,0,.17,.17,2.38)
                if j%2==0: p.light((x,y,2.24),'ffdba6',6.6)
        # Inlaid pavement seams and recessed lighting along the retaining wall.
        if lod<2:
            for x in np.arange(-176,189,6):
                b.box((x,sd*36.16,.007),(.032,11.75,.015),GRANITE)
                b.box((x,sd*42.54,-1.34),(.183,.10,2.68),BORDER)
            for x in np.arange(-178,189,12):
                b.box((x,sd*42.57,-.66),(1.05,.14,.148),LAMP)
        b.box((4,sd*42.56,-.055),(370,.21,.25),EDGE)
        b.box((4,sd*42.56,-1.89),(370,.11,.23),EDGE)
        for x in (-52,0,52):
            b.box((x,sd*23.8,.009),(6.5,12.16,.021),STONE)
            for y in (18.18,29.6):
                b.box((x,sd*y,.022),(6.7,.09,.035),LAMP)
    for x in (-181,189):
        b.box((x,0,-.61),(.14,84.99,.45),FRAME)
        b.box((x,0,-.054),(.16,84.99,.26),EDGE)
    b.box((188.7,0,.055),(.54,85,.115),BORDER)
    if lod<2:
        for x in np.arange(-180,-100,5):
            b.box((x,0,.004),(.041,34.8,.014),GRANITE)
        for y in np.arange(-15,16,5):
            b.box((-141,y,.004),(80,.041,.014),GRANITE)
        for x in (-172,-153,-130):
            for sd in SIDES: bench(p,x,sd*14.8,lod)
    # A shallow circular fountain on the square, in line with the atrium.
    n = (56,36,18)[lod]
    b.revolve([(4.21,0),(4.21,.34),(3.85,.34),(3.85,.095)],STONE,n,'z',(-161,0,0))
    b.revolve([(0,.212),(3.89,.212)],POOL,n,'z',(-161,0,0))
    p.casco([(-161+4.2*math.sin(t),4.2*math.cos(t),z) for t in np.arange(16)*TAU/16 for z in (0,.32)])
    return p


def access(lod):
    """The central approach is level, with two flights of stairs to the sand."""
    p = Prefab(49,41,2.34,air=True)
    b = p.b
    b.box((0,0,-2.24),(49,23,4.48),STONE)
    p.solid(0,0,-4.48,49,23,4.48)
    b.box((0,0,-.125),(49.01,23.04,.25),TILE)
    if lod == 2: return p
    for sd in SIDES:
        y = sd*11.27
        b.box((0,y,.151),(48.42,.43,.302),BORDER)
        p.solid(.04,y,0,48.42,.43,.302)
        for x in (-16,-6,5,16):
            b.box((x,y,.59),(.21,.21,.76),FRAME)
            b.box((x,y,.934),(.213,.213,.16),LAMP)
            p.solid(x,y,.28,.21,.21,.73)
        for y0 in (sd*2.68,sd*8.23):
            b.box((1.5,y0,.009),(9.2,.086,.021),WHITE)
        y = sd*15.54
        for i in range(24):
            b.box((24.25-i*.50,y,-.179*(i+1)-.18),(.50,5.98,.36),STONE)
        # A continuous collider on the steps gives stable footing at all speeds.
        p.casco([(x,y+dy,z) for x,h in ((12.5,-4.3),(24.5,0)) for dy in (-3,3) for z in (-4.61,h)])
        for dy in SIDES:
            a,c = (12.5,y+dy*2.91,-3.4),(24.5,y+dy*2.91,.92)
            beam(b,a,c,.075,.075,EDGE)
            for t in np.linspace(.04,.995,6):
                beam(b,(a[0]+12*t,a[1],a[2]+4.32*t-.96),(a[0]+12*t,a[1],a[2]+4.32*t),.054,.054,FRAME)
    for x in np.linspace(-21,21,10):
        b.box((x,0,.005),(.037,22.2,.012),GRANITE)
    # Parking bay on the south side of the approach.
    b.box((6.13,-5.455,.013),(.084,5.61,.022),WHITE)
    b.box((.66,-5.4,.006),(4.22,2.86,.012),Mat('377976',.67))
    b.add([(-.97,-5.21,.018),(.81,-4.41,.018),(.46,-5.12,.018),(2.29,-5.74,.018),
           (.42,-6.32,.018),(.83,-5.59,.018)],[(0,1,2),(0,2,5),(5,2,3),(5,3,4)],WHITE)
    return p


def star(lod):
    """Twenty polished, folded points rising from the water."""
    p = Prefab(8.65,8.65,8.26,air=True)
    b = p.b
    a = (1+math.sqrt(5))*.5
    v = np.array([np.roll([0,i,j*a],k) for k in range(3) for i in SIDES for j in SIDES])
    center = np.array([0,0,3.65])
    metal = [Mat(s,.148,.78,'museu',.8) for s in ('becac9','e5e8e1','adbfbb','d4dadd','cfcdc3','f6f7ec')]
    for i in range(12):
        for j in range(i):
            for k in range(j):
                V = v[[i,j,k]]
                if np.linalg.norm(V-np.roll(V,1,axis=0),axis=1).max()>2.01: continue
                normal = V.mean(0)
                peak = normal*(4.37/np.linalg.norm(normal))
                for r in range(3):
                    a0,a1 = V[r],V[(r+1)%3]
                    # Slightly convex folds break up the reflections.
                    ridge = (a0+a1)*.36+peak*.36
                    pts = [center+q for q in (a0,a1,peak,ridge)]
                    if lod==2:
                        b.add(pts[:3],[(0,1,2)],metal[(i+r)%6])
                    else:
                        for f in range(3):
                            b.add(pts,[(f,(f+1)%3,3)],metal[(j+r*2+f)%6])
    p.casco([tuple(center+q*1.42) for q in v])
    p.light((0,0,.65),'9fcff0',8)
    return p


def title(b, message, x, y, z, h, w, mat, side=-1):
    # Horizontal baseline in the YZ plane, readable when approaching along X.
    m = np.array([[0,0,side,x],[side,0,0,y],[0,1,0,z],[0,0,0,1]],float)
    text(b,message,h,mat,m,'barlow-condensed-latin-700',2,w)


def orbit(b, center, r, tilt, mat, lod):
    t = np.linspace(0,TAU,42 if not lod else 24)
    pts = np.column_stack([np.cos(t),np.sin(t)*math.cos(tilt),np.sin(t)*math.sin(tilt)])
    b.tube(pts*r+center,.046,mat,6,caps=False)


def gallery(lod):
    """Original exhibits. All are off the main axis and away from the side doors."""
    p = Prefab(201,22,7.1,air=True)
    b = p.b
    if lod == 2:
        b.box((-99,0,3.74),(.27,19,.31),FRAME)
        return p
    b.box((-100.64,0,4.122),(.06,10.32,.426),FRAME)
    title(b,'M U S E U   D O   A M A N H Ã',-100.684,0,4.121,.314,9.89,LAMP)
    for x in (-84,-67,-36,-17,17,36,67,84):
        for sd in SIDES:
            bench(p,x,sd*10.36,lod)
    for j,(x,sd,label) in enumerate(((-72,1,'COSMOS'),(-23,-1,'TERRA'),(24,1,'OCEANOS'),(73,-1,'AMANHÃ'))):
        y = sd*6.2
        c = (x,y,3.42)
        n = 34 if not lod else 18
        b.revolve([(2.8,0),(2.8,.28),(2.5,.4),(1.6,.42),(1.43,.56),(0,.56)],FRAME,n,'z',(x,y,0))
        b.revolve([(2.79,.28),(2.55,.38)],LAMP,n,'z',(x,y,0))
        p.casco([(x+2.79*math.sin(t),y+2.79*math.cos(t),z) for t in np.arange(12)*TAU/12 for z in (0,.48)])
        p.solid(x,y,.5,3.1,3.1,4.85)
        beam(b,(x,y,4.2),(x,y,7.6),.043,.043,EDGE)
        accent = ('f99155','67c7a7','54b4ec','d9cf97')[j]
        neon = Mat(accent,.39,0,'lamp')
        p.light((x,y,2.2),accent,6.7)
        if j in (0,1):
            b.sphere(c,(1.51,)*3,Mat('123652' if j else '4d221c',.18,.21),16,26)
            for k,v in enumerate((-.5,.26,1.15)):
                orbit(b,c,1.68+k*.32,v,neon if k==1 else STEEL,lod)
            if j==1:
                for k in range(1,6):
                    z = math.cos(k*math.pi/6)*1.52
                    orbit(b,(x,y,c[2]+z),math.sqrt(1.52**2-z**2),0,neon,lod)
            else:
                for k,v in enumerate((-.5,.26,1.15)):
                    t = k*2.45
                    r = 1.68+k*.32
                    q = (x+r*math.cos(t),y+r*math.sin(t)*math.cos(v),3.42+r*math.sin(t)*math.sin(v))
                    b.sphere(q,(.204,)*3,neon,7,11)
        elif j==2:
            for k in range(13):
                q = (k-6)*.274
                b.tube([(x+u,y+q,3.28+.84*math.sin(u*1.8+q)+.73*math.sin(q*1.4))
                        for u in np.linspace(-2.,2.,15)],.063,neon if k%3==0 else BLUE,6)
        else:
            for k in range(20):
                t = k*.3
                u,v = 1.67*math.cos(t),1.67*math.sin(t)
                beam(b,(x+u,y+v,1.59+k*.18),(x-u,y-v,1.59+k*.18),.128,.118,neon if k%4==0 else STEEL)
        for d in SIDES:
            xx = x + d*3.26
            b.box((xx,y,.738),(.25,2.33,1.476),FRAME,.044 if not lod else 0)
            p.solid(xx,y,0,.25,2.33,1.49)
            title(b,label,xx+d*.146,y,1.134,.269,2.04,neon,d)
            for k,w in enumerate((1.68,1.37,.88)):
                b.box((xx+d*.142,y,.817-.133*k),(.023,w,.026),STEEL)
    p.olho((0,0,1.7),(-82,0,1.7),(80,0,1.7))
    return p


def sign(lod):
    """Low identification wall along one side of the approach, clear of the taxi stop."""
    p = Prefab(.62,11.32,1.94)
    b = p.b
    b.box((0,0,.83),(.57,11.2,1.66),WHITE,.087 if not lod else 0)
    b.box((0,0,.14),(.62,11.32,.28),FRAME)
    if lod<2:
        title(b,'MUSEU DO AMANHÃ',-.302,0,1.021,.817,10.04,GLASS)
        title(b,'S Ã O   T E L M O',-.306,0,.457,.166,3.59,BLUE)
        b.box((-.304,0,1.551),(.036,10.93,.052),LAMP)
        p.light((-.332,0,1.55),'ffdfac',3.4)
    p.solid(0,0,0,.594,11.24,1.65)
    return p


REG = dict(amanha_cais=promenade, amanha_acesso=access, amanha_estrela=star,
           amanha_sala=hall, amanha_asas=wings, amanha_expo=gallery, amanha_nome=sign)
if __name__ == '__main__': arch.run(REG)
