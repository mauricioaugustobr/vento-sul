"""Vento Sul sports cars. Longitudinal dimensions are measured from the nose.
The monocoque and the mid-engine tub share the game's door rig, instruments,
headlamp materials and wheel library with the rest of the fleet.
"""
from typing import NamedTuple
import numpy as np

import cars
import carkit as kit
from esportivos_cabine import cabine
from carlib import BLACK, TRIM, CHROME, DARKMET, PAINT, HEAD, TAIL, BRAKE, INDL, INDR, REV, Mat, join
from frota_br import CarroBR
from vslib import subset, Builder, bake


class Design(NamedTuple):
    # Primary dimensions in cm.
    L: int
    W: int
    H: int
    nose: int
    wb: int
    radius: int
    style: str
    rim: str
    # Windscreen rake, rear overhang of the canopy and roof width offsets.
    front: int
    rear: int
    width: int
    # Roundness, lighting signatures, grille, rear aero, exhaust tip count.
    roundness: int
    eyes: int
    tail: int
    inlet: int
    wing: int
    pipes: int


DESIGN = {
    'sp01': Design(396,176,124, 75,231,31,'spyder','forja',    0, -4, 0,4, 1,2,2,0,2),
    'sp02': Design(427,179,131, 84,257,32,'boxer','dupla',   -4,  9, 3,2, 3,4,1,1,2),
    'sp03': Design(420,183,125, 85,242,32,'mid','turbina',       3, -3, 2,5, 2,1,3,0,2),
    'sp04': Design(438,185,137, 88,254,33,'fast','trama',     -8, 22, 4,3, 4,0,0,0,2),
    'sp05': Design(433,186,128, 79,251,33,'gt','dupla',       9,  6,-2,4, 0,3,4,1,2),
    'sp06': Design(440,190,121, 93,255,34,'mid','turbina',      -4,  7, 0,3, 5,5,1,2,2),
    'sp07': Design(458,188,138, 83,275,34,'muscle','forja',   -3, 17, 5,1, 2,3,5,1,4),
    'sp08': Design(480,195,139, 88,276,35,'muscle','forja',    8, 12, 7,0, 4,1,3,3,4),
    'sp09': Design(455,186,132, 89,250,34,'boxer','trama',    -6,  6, 2,5, 1,0,2,0,2),
    'sp10': Design(458,191,128, 96,249,35,'boxer','dupla',  -10, -5, 1,4, 5,4,4,4,2),
    'sp11': Design(450,193,126, 84,265,34,'spyder','turbina',    5, -9,-1,3, 3,1,0,1,4),
    'sp12': Design(461,199,129, 92,267,36,'gt','forja',        7,  6,-2,2, 4,5,5,2,4),
    'sp13': Design(473,199,133, 94,274,36,'gt','dupla',       2, 13, 3,4, 1,4,3,0,4),
    'sp14': Design(476,197,137, 92,281,36,'fast','trama',     -6, 18, 6,5, 0,2,2,1,2),
    'sp15': Design(467,198,127,101,265,36,'gt','turbina',       10,  2,-3,3, 5,3,1,0,4),
    'sp16': Design(448,196,120, 97,258,35,'mid','trama',       1,  3, 0,0, 3,4,5,4,2),
    'sp17': Design(462,193,130, 95,255,36,'boxer','forja',    -7, -2, 2,5, 2,2,0,2,4),
    'sp18': Design(492,196,142, 95,292,36,'fast','vetor',    -14, 20, 7,4, 0,0,4,0,0),
    'sp19': Design(457,194,122, 99,263,35,'mid','turbina',      -4, 10, 3,4, 0,1,4,0,2),
    'sp20': Design(465,198,119,103,268,35,'mid','dupla',     -7,  1,-2,2, 4,0,2,1,2),
    'sp21': Design(472,196,120,108,266,36,'race','trama',       3, -4, 0,3, 5,2,1,4,4),
    'sp22': Design(469,199,123,104,269,35,'mid','forja',      -3,  2,-3,5, 1,3,0,1,2),
    'sp23': Design(480,200,121,109,274,36,'mid','dupla',     -9, 10, 1,1, 2,5,5,2,4),
    'sp24': Design(495,204,118,113,278,36,'race','turbina',      1, -1,-1,0, 3,0,3,3,4),
    'sp25': Design(472,199,123,101,276,36,'mid','vetor',      -8, 18, 0,4, 5,4,4,0,0),
    'sp26': Design(482,203,119,110,273,36,'race','trama',      3,  0,-2,3, 4,3,1,4,2),
    'sp27': Design(469,198,122,101,274,35,'mid','vetor',      -9,  9, 2,5, 0,5,0,0,0),
    'sp28': Design(484,201,120,111,277,36,'race','vetor',      6, -6,-4,2, 2,4,3,4,4),
    'sp29': Design(479,203,117,108,272,36,'race','vetor',    -4,  4,-1,4, 1,1,5,3,2),
    'sp30': Design(475,202,118,107,275,36,'race','vetor',     -6, -3,-2,0, 3,2,2,4,0),
}

class Section(NamedTuple):
    """Heights of bonnets, shoulders and decks, and bounds of the greenhouse (cm)."""
    lip: int
    bonnet: int
    cowl: int
    fender: int
    belt: int
    haunch: int
    transom: int
    windscreen: int
    header: int
    backlight: int
    boot: int
    roof_half: int
    channel: str
    flank: str
    spoiler: str


# Each row is a line drawing sampled at the same stations along the chassis.
# The two open tops share a bulkhead. Their tonneau closes just above 90 cm.
SECTIONS = {
    'sp01': Section(48,61,73,81,81,90,90, 155,218,298,402,52,'plain', 'gill', 'none'),
    'sp02': Section(53,64,71,85,83,92,86, 137,205,293,410,50,'twin', 'flow', 'lip'),
    'sp03': Section(43,56,67,82,77,93,85, 113,196,275,357,49,'plain', 'scoop', 'none'),
    'sp04': Section(59,67,74,82,85,96,95, 128,192,308,425,56,'rail', 'gill', 'none'),
    'sp05': Section(52,61,70,83,81,94,89, 169,215,298,382,47,'shark', 'blade', 'ducktail'),
    'sp06': Section(38,54,65,85,75,95,93, 109,185,283,403,50,'v', 'split', 'bridge'),
    'sp07': Section(64,70,76,84,86,99,98, 147,206,313,397,58,'scoop', 'steps', 'lip'),
    'sp08': Section(67,73,79,86,88,98,96, 161,210,319,381,60,'power', 'blade', 'club'),
    'sp09': Section(42,56,69,90,80,91,83, 127,198,279,417,49,'plain', 'flow', 'none'),
    'sp10': Section(48,57,70,88,82,94,87, 133,203,302,396,53,'twin', 'scoop', 'swan'),
    'sp11': Section(56,68,77,84,84,92,90, 155,218,298,402,52,'rail', 'blade', 'lip'),
    'sp12': Section(59,66,74,88,83,98,93, 166,218,307,392,51,'v', 'steps', 'bridge'),
    'sp13': Section(58,66,73,84,82,94,88, 155,215,312,413,56,'plain', 'gill', 'none'),
    'sp14': Section(49,58,70,83,80,91,87, 131,197,309,421,52,'rail', 'flow', 'ducktail'),
    'sp15': Section(51,68,78,87,84,93,94, 174,221,294,381,49,'power', 'steps', 'none'),
    'sp16': Section(37,55,68,83,76,99,98, 118,190,276,350,47,'shark', 'blade', 'swan'),
    'sp17': Section(46,57,68,89,82,94,86, 121,193,289,407,49,'twin', 'scoop', 'bridge'),
    'sp18': Section(54,66,74,82,86,92,91, 117,185,324,426,57,'plain', 'closed', 'none'),
    'sp19': Section(47,59,68,88,78,92,84, 116,201,265,361,49,'plain', 'wave', 'none'),
    'sp20': Section(36,49,64,84,74,98,96, 108,187,278,390,52,'v', 'blade', 'ducktail'),
    'sp21': Section(50,61,70,81,81,94,90, 129,206,295,367,55,'twin', 'steps', 'swan'),
    'sp22': Section(40,54,66,90,76,91,88, 100,180,279,402,47,'rail', 'scoop', 'lip'),
    'sp23': Section(47,61,70,86,80,97,98, 117,196,273,372,52,'shark', 'wave', 'bridge'),
    'sp24': Section(39,58,68,82,79,99,98, 122,209,294,374,56,'power', 'split', 'club'),
    'sp25': Section(44,57,66,84,76,90,86,  99,177,287,421,47,'plain', 'closed', 'none'),
    'sp26': Section(50,63,72,88,80,96,92, 126,194,266,354,50,'scoop', 'scoop', 'biwing'),
    'sp27': Section(49,60,71,89,82,97,95, 116,198,307,396,55,'rail', 'flow', 'none'),
    'sp28': Section(40,54,66,87,76,95,90, 111,186,269,365,45,'v', 'split', 'fin'),
    'sp29': Section(42,57,68,88,76,94,83, 100,182,272,417,46,'twin', 'wave', 'club'),
    'sp30': Section(36,51,66,83,81,97,99, 106,191,291,371,55,'shark', 'blade', 'biwing'),
}


def section_body(s, d, a, mid):
    """Lay out the cabin, longitudinal ribs, return of each wing and belt line."""
    c, h, top = s['cabin'], s['roof'], s['top']
    L = s['L']
    front, rear = [ax['s'] for ax in s['axles']]
    # Match the body rings to a rising or falling deck. Their order matters
    # at the nose, where lights are projected on the curved skin.
    dz_front = .01*a.lip - (.42 if mid else .56)
    dz_rear = .01*a.transom - .90
    waist = {'scoop':.064, 'split':.091, 'steps':.045, 'flow':.029,
             'closed':.014, 'gill':.034, 'blade':.060, 'wave':.089}[a.flank]
    for j,k in enumerate(s['levels']):
        weight = (0,.025,.12,.47,.71,.88,1)[j]
        k['z'] = [(q,z+weight*(dz_front*max(0,1-q/1.4)+dz_rear*max(0,1-(L-q)/1.06)))
                  for q,z in k['z']]
        k['waist'] = (0,0,.18,1,.7,.22,0)[j]*waist
        # Projected forms: a pointed, round or square crown over the splitter.
        k['nf'] = (2.7,3.2,4.8,5.6,2.15,3.9)[d.inlet]-.14*(d.roundness-2)
        k['nr'] = (3.7,2.3,3.2,4.6,2.6,4.1)[d.tail]
        k['df'] = k.get('df',.55)* (.98,1.04,.87,.77,1.03,.88)[d.inlet]
        k['dr'] = k.get('dr',.5)* (.86,1.06,.93,.84,1.15,.9)[d.tail]
        if j >= 3:
            k['f'] *= (1.08,.97,.65,.51,1.24,.77)[d.inlet]
            k['r'] *= (1.2,1.3,.75,.47,1.1,.73)[d.tail]
    top['z'] = [(0,a.lip*.01), (.45,a.bonnet*.01), (front,a.cowl*.01),
                (1.60,.01*(a.belt*.52+a.cowl*.48)), (2.39,a.belt*.01),
                (rear,(a.haunch-6)*.01), (L,a.transom*.01)]
    top['crown'] = [(0,.016),(.5,.035 if a.channel in ('scoop','power') else .018),
                    (1.1,.046 if mid else .054), (2.45,.034),(rear,.036),(L,.01)]
    top.update(cp=2+.26*d.inlet, round=.02+.012*d.roundness,
               haunch=[(front,(a.fender-a.cowl)*.01,.34+.034*d.roundness,.51 if mid else .56),
                       (rear,.06,.37+.026*d.tail,.52+.018*d.tail)])
    top['creases'] = {
        'power':[(.062,.225,.342,.19,1.44,.037)],
        'scoop':[(.032,.250,.390,.16,1.39,.060)],
        'twin': [(.027,.13,.18,.34,1.24,.044),(-.032,.39,.49,.26,1.42,.082)],
        'rail': [(.024,.35,.51,.13,1.35,.033)],
        'v':    [(-.051,.12,.491,.14,1.28,.056),(.029,.07,.12,.24,1.22,.06)],
        'shark':[(-.030,.303,.491,.14,1.35,.044)],
        'plain':[(.013,.183,.50,.21,1.35,.074)],
    }[a.channel]
    if d.style == 'spyder':
        return
    # Independent windshield and backlight curvature. Ensure both top caps
    # leave positive space between their inner rims on a narrow canopy.
    c.update(f=a.windscreen*.01, r=a.boot*.01,
             w=.698+.012*(a.roof_half-46) if mid else .736+.005*(a.roof_half-50),
             df=.45+.036*d.roundness, dr=.43+.039*d.tail)
    f,r=a.header*.01,a.backlight*.01
    w=a.roof_half*.01
    crown=.022+.006*d.roundness
    z=1.142 if mid else 1.236
    h.update(f=f,r=r,w=w,a=min(w*.80,(r-f)*.465),crown=crown,
             df=(r-f)*(.18+.019*d.roundness),
             dr=(r-f)*(.27+.024*d.tail),
             nf=2.1+.38*(5-d.roundness),nr=2.1+.34*d.tail,
             z=[(f,z-.018-.003*d.roundness), (f+(r-f)*.44,z),
                (f+(r-f)*.76,z-.009),(r,z-.027-.008*d.roundness)])
    if mid:
        # Widen selected C pillars and vary the height and area of side glass.
        mode={'wave':(1.82,2.21), 'split':(1.57,2.48), 'blade':(1.76,2.54),
              'scoop':(1.83,2.40), 'closed':(1.95,2.17), 'steps':(1.72,2.52),
              'flow':(1.87,2.37)}[a.flank]
        s['pillars']=(.705+.021*d.eyes,.821+.021*d.eyes,1.46,1.49,*mode)
        if a.flank in ('flow','closed'):
            s['panorama']=True
            s['pillar_mat']=dict(pa='black',pb='black',pc='black')
        if a.flank=='steps':
            s['pillar_mat']=dict(w2='paint',pb='paint')
        if a.flank=='split':
            s['pillar_mat']=dict(rg='black',pa='black',w2='black',pc='paint')


CARBON = Mat('191c22', .31, .45)
TITANIUM = Mat('737c88', .22, .84)
CABINS = [
    ('242427','b6462b','191920'), ('34353a','8f2325','1d2024'),
    ('283038','62788a','131c26'), ('b26e47','462e27','292426'),
    ('222323','adbd53','1f211f'), ('c9c6bc','4c535b','1a252c'),
    ('272431','7d4867','18161c'), ('293135','199c96','19272d'),
]


class Esportivo(CarroBR):
    def __init__(self, s):
        d = s['design']
        super().__init__(s, dict(comprimento=d.L, largura=d.W, altura=d.H,
            balanco=d.nose, eixos=d.wb, raio=d.radius, para_brisa=d.front,
            caimento=d.rear, bitola_teto=d.width, id=s['codigo'], detalhe=''))
        # Keep the wider tyres within the arches on both axles.
        s['track'] = (self.W/2 - .5*s['ww']*self.rx - .017)/self.rx

    def mesh(self,name,b,extras=None,parent=None,translation=None,skin=None):
        if self.s['design'].style=='spyder' and name.startswith(('body','glass','door')):
            # Keep the A-pillars, header, quarter lights and the front windows'
            # hinges. The canopy is removed only after rigging the door cards.
            lod=int(name[-1])
            p=b.pos[b.idx.reshape(-1,3)].mean(1)
            if translation is not None:
                p+=translation
            x,y,z=p.T
            q=y+self.s['L']*.5
            # Follow the top of the door cards and preserve the boot and wing.
            header = 2.217+.24*x*x
            keep=(q<header)|(z<.821+.041*(q-1.62))|(q>4.015)
            keep|=(abs(x)<.581)&(q<3.01)&(z<1.078)
            # The side windows retract into the doors. Keep only the screen.
            glass=(np.rint(b.pbr[b.idx[::3],2]*255)==3)
            keep &= ~glass|(q<2.22+.24*x*x)
            # The coupe's folded visors straddle the roof cut. Discard
            # the whole fabric insert before fitting the open-car header.
            if name.startswith('body'):
                lining=np.isclose(b.pbr[b.idx[::3],0],.85,atol=.01)
                keep &= ~(lining & (abs(x)>.14) & (q>2.22) & (q<2.39) & (z>1.176) & (z<1.217))
            if name.startswith('door'):
                keep &= (z<.821+.041*(q-1.62))|(q<1.93)
            b=subset(b,np.repeat(keep,3))
            if not b.tris:
                return
            # Clip surviving boundary vertices to the windscreen header and
            # deck, so decimated faces cannot protrude beyond either edge.
            delta=translation if translation is not None else np.zeros(3)
            x,y,z=(b.pos+delta).T
            q=y+self.s['L']*.5
            cut=spyder_sill(x)
            corner=(q>cut)&(q<2.56)&(z>.87)
            b.pos[corner,1]-=q[corner]-cut[corner]
            deck=.824+.042*(q-1.62)
            corner=(q>2.42)&(q<4.011)&((abs(x)>.581)|(q>3.01))&(z>deck)
            b.pos[corner,2]-=z[corner]-deck[corner]
            if name.startswith('body'):
                b=join([b,tonneau(lod,self.s)])
            if extras and 'door' in extras:
                extras['door']['top']=.891
        return super().mesh(name,b,extras,parent,translation,skin)


def spyder_sill(x):
    """Carry the last few centimetres of the frame into the A-pillars."""
    turn=np.clip((np.abs(x)-.448)/.076,0.,1.)
    return 2.20+.24*x*x-.054*turn**2


def spyder_frame(b, lod, y):
    """Rolled trailing edge and a glass-mounted mirror in the open cockpit."""
    trim=Mat('15171b',.45)
    rim=Mat('343942',.28,.68)
    # Follow the same quadratic cut as the body. The upper and inner skins
    # of the donor roof previously terminated at an uncapped plane.
    rings=[]
    for t in np.sin(np.linspace(-np.pi*.5,np.pi*.5,(37,23,13)[lod])):
        x=.524*t
        q=spyder_sill(x)
        corner=max(0.,(abs(t)-.915)/.085)**2
        top=1.254-.065*x*x-.033*t**8-.009*corner
        low=top-.051-.009*t**6+.031*corner
        section=[(-.019,top-.014),(-.009,top-.003),(.003,top),
                 (.015,top-.004),(.023,top-.015),(.023,low+.011),
                 (.015,low+.002),(-.001,low),(-.016,low+.008)]
        rings.append([(x,y(q+d*(1.-.66*corner)),z) for d,z in (section if lod<2 else section[::2])])
    kit.loft(b,rings,trim)
    if lod==2:
        return
    # The rubber surround meets each A-pillar at the top of the glass.
    for sd in (-1,1):
        edge=[(.653,1.743,.810),(.636,1.794,.864),(.608,1.863,.941),
              (.577,1.946,1.014),(.539,2.041,1.088),(.498,2.146,1.162),
              (.478,2.204,1.199),(.479,2.248,1.204)]
        b.tube([(sd*x,y(q+.009),z) for x,q,z in edge],.014,trim,8)
        # Rounded outer corner and soft-touch trim on the cabin side.
        pad=[(.592,1.946,1.004),(.562,2.052,1.078),(.527,2.153,1.136),
             (.511,2.196,1.165),(.497,2.228,1.184),(.475,2.241,1.194),
             (.449,2.242,1.209)]
        b.tube([(sd*x,y(q),z) for x,q,z in pad],
               [.011,.016,.022,.026,.027,.025,.013],trim,10)
    if not lod:
        b.tube([(r[4][0],r[4][1]+.001,r[4][2]-.002) for r in rings],.0028,rim,6)
    # Anchor the stem to the new rail. Match the mirror material used by
    # carkit so the normal cabin pass can project the rear traffic here.
    b.box((0,y(2.221),1.22),(.052,.024,.029),trim,.006,2)
    b.tube([(0,y(2.227),1.219),(0,y(2.236),1.197),(0,y(2.27),1.153)],.007,trim,8)
    b.box((0,y(2.278),1.147),(.228,.032,.067),trim,.012,3 if not lod else 1)
    b.box((0,y(2.295),1.147),(.207,.003,.048),Mat('cfd5da',.05,1.),.001)


def tonneau(lod,sp):
    """Separate body-colour tonneau with a padded bulkhead and roll hoops."""
    b=Builder()
    y=lambda q:q-sp['L']*.5
    black=Mat('16181c',.52)
    spyder_frame(b,lod,y)
    # Cover the roof well up to the rear boot lid.
    shell=[]
    for t in np.linspace(0,1,12 if not lod else 6):
        q=2.965+1.23*t
        w=.818-.114*t**4
        z=.922+.065*t-.014*t**3-.091*t**12
        shell.append([(w*x,y(q),z+.020*(1-x*x)-.101*x**12)
                      for x in np.linspace(-1,1,29 if not lod else 13)])
    b.grid(np.array(shell),PAINT,flip=True)
    b.box((0,y(3.07),.63),(1.506,.156,.554),black,.031,2)
    if lod==2:
        b.box((0,y(2.48),.74),(1.44,1.15,.07),black)
    else:
        b.tube([(.798*x,y(2.966),.922+.020*(1-x*x)-.077*x**12)
                for x in np.linspace(-1,1,33)],.018,black)
        for sd in (1,-1):
            # Rollover protection follows the head restraint on each side.
            hoop=[(sd*(.38+.165*np.cos(a)),y(3.078),.95+.166*np.sin(a)) for a in np.linspace(0,np.pi,15)]
            hoop=[(sd*.545,y(3.078),.86),*hoop,(sd*.215,y(3.078),.86)]
            b.tube(hoop,.027,TITANIUM if sp['codigo']=='sp01' else black,10)
            b.box((sd*.38,y(3.08),.948),(.261,.054,.123),black,.025,2)
    return bake(b.to_obj('capota',weld=1e-5,orient=True),angle=40,ao=False)


def modelo(code):
    d, n = DESIGN[code], int(code[2:])
    mid = d.style in ('mid','race')
    base = 'relampago' if mid else 'vendaval'
    s = cars.SPECS[base]()
    s.update(codigo=code, design=d, base=base, wheel=d.rim, placa=8100+n,
             eletrico=not d.pipes, letreiro=f'VS {n:02}', duas_portas=True,
             budget={0:46000,1:17500,2:4300})
    seat, side, dash = CABINS[(n + d.eyes) % len(CABINS)]
    s['pal'] = dict(seat=seat,side=side,dash=dash,door=dash,lin='262930',low='232428')
    s['ww'] = .31 if d.style=='race' else .29 if mid else .25 if n<=5 else .274
    # Plan-view curvature of nose and rear, undercuts at the doors,
    # sculpted haunch heights and distinct daylight openings.
    delta = d.roundness-2.5
    s['flares'] = [(q,r,h*(1.25 if d.wing>=3 else 1.0),w*(1+delta*.09))
                   for q,r,h,w in s['flares']]
    c = s['cabin']
    c.update(tumble=.25+.044*d.roundness, nf=2.55-delta*.20,
             nr=2.65+.14*(d.tail-2),vb=.05+.007*d.wing)
    if d.style=='fast':
        s.update(panorama=True)
    elif d.style=='muscle':
        c.update(tumble=.16)
        s['pillar_mat']=dict(w2='paint',pb='paint')
    elif d.style=='race':
        s['pillar_mat']=dict(rg='black',pa='black',pc='black')
    if d.pipes==0 or n in (6,10,11,12,16,21,26,28,29):
        s['roof_mat']='black'
    if d.style!='spyder':
        s['two_tone']=(1.39,3.06,.263) if d.wing>=3 else (1.40,3.02,.188)
    a = SECTIONS[code]
    section_body(s,d,a,mid)
    s['cuts'] = []
    # The flush charging or fuel flap sits above the wheel arch.
    s['gaps'].append(kit.fuel_door(3.55 if mid else 3.52, .821, .051))
    p=s['pockets']
    p.pop('gill',None)
    # Large radiators and brake ducts use different perimeter returns.
    # EVs have a closed painted nose and thinner outer airflow deflectors.
    if not d.pipes:
        del p['mouth'],p['duct']
        if mid:
            del p['mesh']
    else:
        left=(.324 if mid else .508)+(.039,-.055,-.02,.015,-.081,.016)[d.inlet]
        low=.152 if mid else .185
        high=min(a.lip*.01-.108, (.323 if mid else .465))
        up=left*(.66,1.23,.87,.97,1.15,.82)[d.inlet]
        top=high-(.04 if d.inlet==3 else .002)
        mouth=[(0,low+(d.inlet%3)*.012),(left,low),(left*.98,low+.04),
               (up,high),(up*.70,high),(0,top)]
        p['mouth']=kit.Pocket(mouth+[(-x,z) for x,z in reversed(mouth[1:-1])],
                              -1,.020+.005*d.roundness,.062,mat=TRIM,far=TRIM,curve=1)
        ox=.848 if mid else .808
        ix=max(left,up)+(.11 if d.inlet==2 else .059)
        high=min(a.lip*.01-.055,.369 if mid else .444)
        bottom=.173 if mid else .202
        duct=[(ix,bottom),(ox-.027,bottom+.018),(ox,high-.021),
              (ox-.052,high),(ix+.015*(d.inlet%3),high-.022*(d.inlet%4))]
        p['duct']=kit.Pocket(duct,-1,.008+.006*d.roundness,.068,True,
                             mat=TRIM,far=TRIM,curve=1)
    if mid:
        outlines={
            'scoop':[(2.72,.364),(3.02,.24),(3.131,.361),(3.08,.679),(2.82,.707)],
            'blade':[(2.64,.312),(3.09,.286),(3.16,.471),(3.088,.767),(2.89,.661)],
            'wave': [(2.746,.514),(2.93,.391),(3.12,.33),(3.09,.711),(2.88,.741)],
            'steps':[(2.726,.297),(3.08,.348),(3.08,.665),(2.784,.615)],
            'split':[(2.69,.352),(3.067,.251),(3.14,.542),(3.09,.737),(2.89,.681)],
        }
    else:
        outlines={
            'gill': [(1.36,.454),(1.62,.418),(1.59,.621),(1.39,.598)],
            'blade':[(1.39,.319),(1.59,.34),(1.637,.669),(1.368,.623)],
            'steps':[(1.361,.458),(1.61,.45),(1.565,.638),(1.356,.551)],
            'scoop':[(3.015,.407),(3.081,.473),(3.09,.639),(3.011,.677)],
        }
    if d.pipes and a.flank in outlines:
        p['flank']=kit.Pocket(outlines[a.flank],1,.013+d.roundness*.006,.065,
                             True,mat=TRIM,axis='x',far=TRIM,curve=1)
    # Projectors and LED strips share a local (span, height) coordinate system.
    # Varying rise and width alters the body aperture as well as the lights.
    t=d.eyes
    start=(.383,.533,.365,.62,.403,.356)[t]+(.044 if mid else 0)
    end=(.826,.807,.862,.843,.878,.809)[t]-(0 if mid else .027)
    hinge=a.lip*.01+(-.049,.022,-.051,.017,-.04,-.058)[t]
    rise=(.081,.135,.12,.175,.031,.034)[t]
    lens_height=(.045,.069,.047,.076,.052,.037)[t]
    def pt(u,v):
        return (start+u*(end-start),hinge+rise*u+lens_height*v)
    shades=(
        [(0,-.4),(.18,-1),(.81,-1),(1,.23),(.81,.9),(.07,.93)],
        [(.05,-.64),(.39,-1),(.86,-.86),(1,.16),(.76,1),(.25,1),(0,.38)],
        [(0,0),(.33,-.97),(.86,-1),(1,.24),(.87,1),(.29,.93)],
        [(.12,-1),(.74,-.8),(.95,.15),(.84,.97),(.14,.89),(0,-.27)],
        [(0,-.92),(.75,-.79),(1,.06),(.889,1),(.04,1)],
        [(0,-1),(.93,-1),(1,.31),(.94,1),(.09,.97)],
    )
    p['head']=kit.Pocket([pt(*u) for u in shades[t]],-1,
                         (.017,.048,.012,.043,.014,.008)[t],.066,True,far=HEAD,curve=2)
    s['lamp']=pt
    y=(min(.844,a.transom*.01-.087) if mid else min(.832,a.transom*.01-.096))
    s['tailline']=y
    lower=.697 if mid else .669
    height=y+.035
    whole=d.tail in (0,3)
    x=(.0,.364,.417,.0,.289,.49)[d.tail]
    z=(.845,.834,.79,.837,.811,.842)[d.tail]
    contour=[(x,lower),(z-.066,lower),(z,lower+.016),(z-.022,height),
             (z-.118,height-.004),(x,height-(.016 if d.tail==2 else .0))]
    if whole:
        contour=contour+[(-px,pz) for px,pz in reversed(contour[1:-1])]
    p['tail']=kit.Pocket(contour,1,.017,.042,not whole,far=TAIL,curve=2)
    s['details'] = acabamento
    cabine(s, code)
    return s


def acabamento(c):
    s = c.sp
    d = s['design']
    a = SECTIONS[s['codigo']]
    mid = s['base']=='relampago'
    P = s['pockets']
    kit.arch_lip(c,PAINT,.013+.003*d.wing,.005)
    kit.grille(c, P['dif'],0)
    if d.pipes:
        bars=(0,6,2,4,1,7)[d.inlet]
        kit.grille(c,P['duct'],1+d.tail%3,.0065,CARBON,'v' if d.inlet%2 else 'h',
                   frame=TITANIUM if d.inlet==3 else None,net=.048)
        kit.grille(c,P['mouth'],bars,.007,TITANIUM if d.inlet in (1,3) else CARBON,
                   mode='v' if d.inlet in (1,5) else 'h',
                   frame=TITANIUM if d.inlet in (0,2) else None,
                   net=.039 if d.inlet in (0,1,4) else 0)
        if mid:
            kit.grille(c,P['mesh'],3,.005,DARKMET,net=.049)
    if 'flank' in P and c.lod<2:
        P['flank'].rim(c,.011 if mid else .008,CARBON if d.wing>1 else TITANIUM,.003)
        if c.lod:
            P['flank'].fill(c,TRIM)
        if not c.lod:
            y0,y1=(2.84,3.054) if mid else (1.419,1.56) if a.flank!='scoop' else (3.025,3.074)
            for sd in (-1,1):
                for z in np.linspace(.485,.572,4) if not mid else np.linspace(.44,.64,5):
                    kit.strip(c,[(y0,z),(y1,z-.031)],.0075,DARKMET,sd,.023,5,8,1.2,'x')
    luzes(c,d,mid,P)
    aerodinamica(c,d,mid)
    kit.lettering(c,s['letreiro'],0,s['tailline'],1,.026,CHROME,-.018 if d.tail in (0,3) else .004)
    kit.emblem(c,0,(.22 if mid else .36) if not d.pipes else a.lip*.01-.066,-1,.025,.006)
    kit.plate(c,(None,.56 if mid else .54),lift=(0,.006 if mid else -.002))
    if mid:
        kit.mirror(c,1.62,.80,.12,(.11,.067,.086),low=BLACK)
        kit.handle(c,2.493,.655,.113,mat=CARBON if d.wing>=3 else PAINT)
        kit.skirt(c,1.46,3.08,.14,.066,.026)
        kit.wipers(c,[(-.10,.44,.47)])
    else:
        kit.mirror(c,1.86,.84,.08,(.10,.071,.10),low=BLACK)
        kit.handle(c,2.72,.73,.13)
        kit.skirt(c,1.36,3.02,.165,.055,.024)
        kit.wipers(c,[(.05,.54,.56),(-.52,-.05,-.02)])
        kit.beads(c,BLACK,.0045)
    if d.pipes:
        tips=(.49,.60,-.49,-.60) if d.pipes==4 else (.10,-.10) if mid else (.53,-.53)
        kit.exhaust(c,tips,.417 if mid else .315,.045,oval=1.27 if d.tail==2 else 1.)
    if c.lod<2:
        for x in np.linspace(-.44,.44,5+d.inlet):
            c.D.box((x,c.y(c.L)-.14,.277 if mid else .30),(.012,.26,.133),TRIM,.003,1)
        if d.wing>=3:
            # Framed central rain light between the rear diffuser strakes.
            c.patch('y',[(-.079,.279),(.079,.279),(.079,.33),(-.079,.33)],
                    CARBON,sgn=1,off=.007,thick=.026,nu=6,nv=2)
            for x in np.linspace(-.058,.058,5):
                kit.strip(c,[(x,.292),(x,.318)],.007,BRAKE,1,-.015,6,4)
        if not c.lod and mid:
            for sd in (-1,1):
                kit.lettering(c,s['letreiro'],1.506,.366,sd,.025,TITANIUM,
                              .005,axis='x',wrap=True)


def luzes(c,d,mid,P):
    if c.lod==2:
        return
    # Mirrored contour lights, circular glass optics, segmented indicators and
    # etched annular trim. The clear cover ends before the signature lights.
    pt=c.sp['lamp']
    paths=(
        [[(.10,.54),(.46,.57),(.86,.65),(.91,-.30),(.77,-.62)]],
        [[(.32,.75),(.09,.24),(.17,-.52),(.39,-.78),(.75,-.56),(.88,.41),(.72,.73),(.46,.81)]],
        [[(.08,-.08),(.37,-.62),(.62,-.61),(.85,-.81)],[(.62,-.61),(.8,.60)]],
        [[(.20,-.66),(.14,.48),(.26,.71)],[(.58,-.34),(.72,.47)]],
        [[(.05,-.62),(.72,-.46),(.93,.18)],[(.07,.59),(.56,.59)]],
        [[(.12+i*.132,.31),(.19+i*.132,.31)] for i in range(6)],
    )
    lenses=((.27,.47),(.51,),(.36,.55),(.34,),(.24,.48),(.26,.5,.74))[d.eyes]
    eyes=[(*pt(t,-.09),(.018,.032,.021,.024,.019,.014)[d.eyes]) for t in lenses]
    kit.lamp_head(c,P['head'],eyes,[],[([pt(.52,.64),pt(.78,.61)],.005)],ring=TITANIUM)
    if not c.lod:
        P['head'].rim(c,.0065,TRIM,.001)
    for sd in (-1,1):
        for path in paths[d.eyes]:
            kit.strip(c,kit.mx([pt(t,h) for t,h in path],sd),.008,HEAD,-1,-.004,6,13 if not c.lod else 6)
    if not d.pipes:
        end,h=pt(.038,-.15)
        kit.strip(c,[(-end,h),(0,min(h-.01,SECTIONS[c.sp['codigo']].lip*.01-.064)),(end,h)],
                  .0065,HEAD,-1,-.008,6,33)
        if not c.lod:
            for sd in (-1,1):
                for j in range(3):
                    r=.193+.028*j
                    kit.strip(c,[(sd*.581,r),(sd*.767,r+.018)],.0095,CARBON,-1,-.003,6,13)
    h=c.sp['tailline']
    lo=.712 if mid else .69
    t=d.tail
    x=(.302,.405,.435,.324,.312,.511)[t]
    y=(.807,.791,.762,.812,.782,.81)[t]
    def tail(u,v):
        return (x+u*(y-x),lo+v*(h-lo))
    fields=[([tail(.56,0),tail(.86,0),tail(.86,.31),tail(.56,.31)],8,1,(INDL,INDR)),
            ([tail(.04,0),tail(.37,0),tail(.37,.31),tail(.04,.31)],7,1,REV)]
    kit.lamp_tail(c,P['tail'],fields)
    if not c.lod:
        P['tail'].rim(c,.005,TRIM,.002)
    paths=(
        [[(0,1),(.53,1),(.99,.92)]],
        [[(.028+i*.32,.55),(.10+i*.32,1.08),(.289+i*.32,1.08)] for i in range(3)],
        [[(.01,.63),(.35,1.20),(.89,1.18),(.96,.56)]],
        [[(.004,.72),(.26,.72),(.53,1.14),(.83,1.14),(.977,.75)]],
        [[(.015,1.19),(.964,1.19)],[(.16,.869),(.95,.869)]],
        [[(.032+i*.155,.778),(.092+i*.155,1.17)] for i in range(6)],
    )
    for sd in (-1,1):
        for path in paths[t]:
            kit.strip(c,kit.mx([tail(u,v) for u,v in path],sd),.009,TAIL,1,-.004,6,9)
        kit.strip(c,kit.mx([tail(.034,.51),tail(.94,.49)],sd),.007,BRAKE,1,-.003,6,19)
    if t in (0,3):
        k=tail(0,1 if not t else .72)[1]
        kit.strip(c,[(-x,k),(x,k)],.007,TAIL,1,-.004,6,22)
    if not c.lod:
        kit.sensors(c,(.29,.747),.455 if not mid else .445,1)
        kit.sensors(c,(.245,.724),.412 if not mid else .355,-1)


def spoiler(c,a,d):
    """Wings include the aerofoil section, tapered struts and endplates."""
    b,L=c.D,c.L
    k=a.spoiler
    if k=='none':
        return
    span,chord,lift,sweep={
        'lip':     (.70,.145,.022,.051),
        'ducktail':(.81,.212,.041,.092),
        'bridge':  (.79,.244,.121,.042),
        'club':    (.88,.253,.161,-.031),
        'swan':    (.916,.316,.222,.076),
        'biwing':  (.926,.276,.205,.054),
        'fin':     (.905,.297,.212,-.062),
    }[k]
    base=a.transom*.01
    top=base+lift
    tip= -.029 if k in ('swan','bridge') else .018
    z=lambda x:top+tip*(abs(x)/span)**3
    q=L-.073
    if k in ('lip','ducktail'):
        colour=PAINT if k=='ducktail' else CARBON
        if c.lod==2:
            b.box((0,c.y(q),top),(span*2,.19,.032),colour)
            return
        # The integrated ducktail rises out of the boot skin.
        R=[]
        for x in np.linspace(-span,span,23):
            f=(x/span)**4
            q0=q-.085*f
            h=float(c.ztop(x,q0))
            R.append([(x,c.y(q0+chord*u),h+v*lift*(1-.65*f))
                      for u,v in ((-1,-.95),(-.86,.12),(-.41,.41),(-.08,1.02),
                                  (.08,1.14),(.12,.94),(.1,-1.5),(-.4,-1.5))])
        kit.loft(b,R,colour)
        return
    if c.lod==2:
        b.box((0,c.y(q-.12),top),(span*2,.232,.029),CARBON)
    else:
        section=[(0,0),(.04,.68),(.22,1),(.48,.95),(.88,.45),(1,.22),
                 (1,-.12),(.63,-.22),(.21,-.39),(.04,-.29)]
        R=[]
        for x in np.linspace(-span,span,23 if not c.lod else 9):
            f=(x/span)**2
            R.append([(x,c.y(q+sweep*(f-1)+chord*(u-1)*(1-.19*f)),
                       z(x)+.041*u+.021*v) for u,v in section])
        kit.loft(b,R,CARBON if d.wing>2 else PAINT)
        if k=='biwing':
            kit.blade(c,q-.239,q-.045,lambda x:z(x)-.074,span,.027,.019,PAINT,drop=.008)
    for sd in (-1,1):
        x=sd*span*(.61 if k=='swan' else .72)
        p=q-chord*.62
        bottom=float(c.ztop(x,p))-.023
        if c.lod==2:
            b.box((x,c.y(p),(top+bottom)*.5),(.024,.116,top-bottom+.012),CARBON)
            continue
        if k=='swan':
            R=[(p-.088,bottom,.052),(p-.135,top-.08,.043),(p-.146,top+.052,.042),
               (p-.113,top+.09,.039),(p-.031,top+.09,.031),(p,top+.017,.032)]
        else:
            R=[(p-.104,bottom,.091),(p-.04,top-.064,.051),(p,top+.02,.068)]
        kit.loft(b,[[(x+sd*u*.015,c.y(s+w*v),h)
                      for u,v in ((0,-1),(.89,-.59),(.96,.44),(0,1),(-.96,.44),(-.89,-.59))]
                    for s,h,w in R],CARBON)
        if d.wing>=3:
            # Sculpted tip plates rise into the wake beyond the trailing edge.
            q0=q-.83*chord
            verts=[(q0,-.065),(q+.013,-.031),(q+.018,.105),(q-.17,.072),(q0,.015)]
            kit.loft(b,[[(sd*(span+w),c.y(v),z(span)+dz) for v,dz in verts]
                        for w in (-.013,.006)],PAINT if k=='club' else CARBON)
    if k=='fin' and c.lod<2:
        stations=[]
        for t in np.linspace(0,1,14):
            y=2.56+t*(q-2.56-.305)
            h=kit.surf(c,0,y,1,0,'z')[2]
            ridge=max(h+.014,1.17-.041*t)
            stations.append([(-.019,c.y(y),h-.028),(-.007,c.y(y),ridge),
                             (.007,c.y(y),ridge),(.019,c.y(y),h-.028)])
        kit.loft(b,stations,CARBON)


def aerodinamica(c,d,mid):
    """Bonnet vents, the lower splitter, shark gills and the engine cover."""
    a=SECTIONS[c.sp['codigo']]
    spoiler(c,a,d)
    # Match the splitter curve to the new nose, including wide EVs.
    if c.lod<2:
        R=[]
        for x in np.linspace(-(.87 if mid else .81),.87 if mid else .81,31 if c.lod==0 else 13):
            z=.122 if mid else .147
            p,_=c.hit('y',x,z,-1)
            if p is not None:
                extent=(.055 if d.wing>=3 else .026)+.037*(abs(x)/.9)**4
                R.append([(x,p[1]+u*extent,z+v*.014)
                          for u,v in ((-1,.1),(-.96,.75),(.23,.85),(.84,1.19),(.86,-1),(-.71,-.92))])
        if len(R)>3:
            kit.loft(c.D,R,CARBON)
    if c.lod==2:
        return
    code=c.sp['codigo']
    # Painted-in bonnet and deck graphics end at the panel breaks.
    if code in ('sp08','sp16','sp21','sp28'):
        sep=.201 if code=='sp08' else .021 if code=='sp21' else .009
        width=.111 if code in ('sp08','sp21') else .048
        ink=Mat('23272c',.24,.42)
        for q,r in ((.305,.97 if mid else 1.34),(a.boot*.01+.012,c.L-.15)):
            if r>q+.099:
                c.both('z',[(sep,q),(sep+width,q),(sep+width*1.18,r),(sep,r)],
                       ink,off=.004,thick=.008,nu=4,nv=14)
        if code in ('sp08','sp21'):
            c.both('z',[(sep,a.header*.01+.06),(sep+width,a.header*.01+.06),
                        (sep+width,a.backlight*.01-.062),(sep,a.backlight*.01-.062)],
                   ink,off=.004,thick=.008,nu=3,nv=10)
    if a.channel=='scoop':
        kit.scoop(c,.46,1.13 if mid else 1.39,.55,.36,.055,CARBON)
    if a.channel=='power':
        kit.scoop(c,.51,1.09 if mid else 1.40,.346,.324,.037,PAINT)
    if a.channel=='v':
        c.both('z',[(.064,.525),(.119,.494),(.463,.984),(.243,.943)],
               CARBON,off=.005,thick=.011,nu=6,nv=12,round_=.31)
    if a.channel=='rail':
        for sd in (-1,1):
            kit.strip(c,[(sd*.276,.336),(sd*.463,.751),(sd*.563,1.132)],
                      .0065,DARKMET,1,-.003,6,23,1.3,'z')
    if a.channel in ('twin','shark'):
        x=.19 if a.channel=='twin' else .48
        w=.192 if a.channel=='twin' else .156
        q=.532 if a.channel=='twin' else .676
        pts=[(x,q),(x+w,q-.028),(x+w+.071,q+.35),(x+.053,q+.288)]
        c.both('z',pts,CARBON,off=.005,thick=.011,nu=6,nv=7,round_=.52)
        for sd in (1,-1):
            for t in np.linspace(.053,.270,5 if not c.lod else 3):
                y=q+t
                kit.strip(c,[(sd*(x+t*.17+.012),y),(sd*(x+w+t*.17-.012),y+.017)],
                          .009,PAINT if a.channel=='shark' else DARKMET,1,-.010,5,9,1.3,'z')
    channel=a.flank
    if channel in ('blade','split'):
        # Sculpted side skirt transitions from the sill into the cooling duct.
        q0,q1=(1.71,3.08) if mid else (1.38,2.85)
        for sd in (-1,1):
            R=[]
            for t in np.linspace(0,1,21):
                q=q0+(q1-q0)*t
                h=.188+.301*t**4 if mid else .181+.24*(1-t)**6
                p,_=c.hit('x',q,h,sd)
                if p is None:
                    continue
                out=.04+.062*np.sin(np.pi*t)
                width=.02+.089*(t**3 if mid else (1-t)**4)
                R.append([(p[0]+sd*out*x,p[1],p[2]+z*width)
                          for x,z in ((-.21,-.6),(.52,-.79),(.96,-.4),(1,.32),(.31,.91),(-.23,.95))])
            if R:
                kit.loft(c.D,R,CARBON)
            if channel=='split':
                kit.strip(c,[(2.712,.432),(2.897,.501),(3.132,.574)],
                          .019,PAINT,sd,-.006,8,12,1.34,'x')
    if channel=='wave':
        c.both('x',[(1.728,.236),(2.876,.232),(3.045,.397),(2.342,.298)],
               CARBON,off=.011,thick=.024,nu=16,nv=5)
        for sd in (-1,1):
            kit.strip(c,[(2.764,.515),(2.914,.482),(3.129,.332)],
                      .015,PAINT,sd,-.019,7,14,1.42,'x')
    if channel in ('flow','closed'):
        for sd in (-1,1):
            kit.strip(c,[(1.581,.342),(2.12,.261),(2.72,.312),(3.02,.51)],
                      .008,TITANIUM,sd,-.004,6,31,1.4,'x')
    if d.style=='fast':
        kit.fin(c,2.91,h=.045,mat=CARBON)
    if (mid or d.style=='boxer') and d.pipes:
        # A glass engine cover carries louvres or paired side vents.
        if a.flank in ('scoop','blade','steps','split'):
            for q in np.linspace(3.02,3.68,4+d.eyes%3):
                w=.47-(q-3)*.13
                R=[]
                for x in np.linspace(-w,w,13 if not c.lod else 5):
                    z=kit.surf(c,x,q,1,0,'z')[2]
                    R.append([(x,c.y(q)+.048*a,z+.017+.012*b-.017*a)
                              for a,b in ((-1,0),(-.65,1),(.52,1),(1,0),(.41,-1),(-.53,-1))])
                kit.loft(c.D,R,CARBON if d.wing>=3 else PAINT)
        elif not c.lod:
            for sd in (-1,1):
                for t in np.linspace(3.50,3.91,7):
                    kit.strip(c,[(sd*.214,t),(sd*.478,t+.035)],.011,
                              CARBON,1,-.008,6,9,1.34,'z')
    if d.wing>=3 and not c.lod:
        for sd in (-1,1):
            for q in (.196,.246):
                kit.strip(c,[(sd*.78,q),(sd*.863,q+.026),(sd*.91,q+.072)],
                          .015,CARBON,-1,-.021,6,13,1.1)
            for q in np.linspace(.954,1.16,4):
                kit.strip(c,[(sd*.53,q),(sd*.704,q+.043)],.008,TRIM,1,-.004,6,10,1.42,'z')
