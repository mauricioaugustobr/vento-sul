"""Driver-facing parts in metres, mounted in the same rig as the driver's hands.
The instrument channels are consumed by painel() and the material of kind 50.
"""
import math
import numpy as np
import carkit as kit
import seal
from carlib import Mat, TRIM, DARKMET
from props import text
from vslib import Builder
from carkit import M4, Rx, Rz


# Colour of the seams, of the active tachometer and of the running lights inside.
ACCENTS = ('ed6747', 'ffbc44', '55dacc', '88caff', 'ede2cb', 'ffa35a')
METAL = Mat('a8adb1', .26, .86)
RUBBER = Mat('11151a', .72)
GLASS = Mat('0b1420', .15)
LED = seal.display_light


def legend(b, p, s, h, width, channel=21, colour='dbf5ff'):
    # The steering column is at positive X. Viewed from the seat, +X is left.
    plane = np.array([[-1, 0, 0, p[0]], [0, 0, 1, p[1]],
                      [0, 1, 0, p[2]], [0, 0, 0, 1]], float)
    text(b, s, h, LED(colour, channel), plane, res=1, w=width)


def digit(b, p, k, base, colour):
    for i, (u, v) in enumerate(((0,2),(1,1),(1,-1),(0,-2),(-1,-1),(-1,1),(0,0))):
        size = (.43,.21,1.64) if u else (1.68,.21,.43)
        b.box(p + np.array([-u, 0, v]) * k, np.array(size) * k, LED(colour, base+i))


def cluster(b, face, sx, n, accent, style):
    # Three binnacle shapes. The glass and all 46 light channels stay
    # separate even when depth is quantized at the lowest graphics setting.
    race = style in ('race', 'mid')
    wide = style in ('fast', 'muscle')
    w = .29 if race else .31 if wide else .27
    # Raise the binnacle into the gap above the steering hub. Bring its foot
    # back into the dash so that the wheel and paddle shifters stay in front.
    p = face(sx, -.03) + [0, .008, .098 if race else .066]
    b.box(p-[0,.020,.051], (w*.77,.078,.074), RUBBER, .015, 2)
    b.box(p - [0, .015, 0], (w+.012, .064, .122), RUBBER, .014, 3)
    b.box(p + [0, .017, 0], (w, .006, .112), DARKMET, .002, 1)
    b.box(p + [0, .020, 0], (w-.008, .003, .105), GLASS, .001)
    origin = p + [0, .028, -.009]
    for i in range(3):
        digit(b, origin + [(i-1)*.029, 0, 0], .0102, 7*i, 'f3fdff')
    digit(b, origin + [.089, 0, 0], .0077, 39, accent)
    legend(b, origin+[.064, 0, 0], 'D', .018, .015, 24, accent)
    legend(b, origin+[.083, 0, 0], 'R', .022, .018, 25, 'ff9f40')
    legend(b, origin+[-.083, 0, .004], 'km/h', .014, .047, 22)
    legend(b, origin+[-.083, 0, -.014], 'mph', .014, .044, 23)
    for i in range(12):
        t = (i - 5.5)/5.5
        h = .010 if race else .005 + i*.0007
        z = .037 - (.010*t*t if not wide else 0.)
        b.box(p + [-t*(w*.416),.024,z], (w*.061,.002,h),
              LED('ff452c' if i >= 10 else 'ffbd45' if i >= 8 else accent, 27+i))
    for sd in (-1, 1):
        b.box(p+[sd*.076,.024,-.041],(.081,.0015,.002),LED(accent,21))
    b.box(p+[0,.024,-.041],(.056,.0015,.004),LED('44ffc6',26))
    # A separate, low centre panel and a physical start button. Keep the
    # driver's line of sight clear of the centre stack in a low roadster.
    p = face(0, -.04) + [0, .050, -.018]
    wc, hc = (.181,.104) if race else (.272,.123) if wide else (.225,.125)
    b.box(p, (wc,.046,hc), TRIM, .010, 2)
    b.box(p+[0,.023,0],(wc-.012,.003,hc-.012), GLASS,.001)
    legend(b,p+[0,.027,.010], 'VS  %02d' % n, .025, .12, 21, 'd7ecfa')
    for i in range(12):
        b.box(p+[(5.5-i)*.011,.027,-.023],(.008,.002,.006),LED(accent,27+i))
    # Physical knobs with recessed centres and a bright index mark.
    for x in (-.061, 0, .061):
        q = face(x, -.146) + [0,.018,0]
        b.revolve([(.018,-.020),(.018,.006),(.016,.009),(.015,.009)],METAL,18,'y',q)
        b.revolve([(.015,.009),(.014,.010),(0,.010)],RUBBER,16,'y',q)
        b.box(q+[.001,.011,.011],(.002,.001,.006),LED(accent,21))
    p = face(sx-.18, -.087) + [0, .013, 0]
    b.revolve([(.020,-.017),(.020,.008),(.016,.011)],METAL,18,'y',p)
    b.revolve([(.016,.010),(.015,.013),(0,.013)],Mat('a2241a',.32),16,'y',p)
    legend(b,p+[0,.015,0], 'I', .012, .004)
    # Sweeping passenger fascia, physically separate from the airbag lid.
    path = np.array([face(-x,-.06-.011*math.cos(x*8)) for x in np.linspace(wc*.5,.60,11)])
    b.tube(path+[0,.004,.004], .0035, METAL, 6)
    b.tube(path+[0,.004,.011], .0017, LED(accent,21), 5)

def volante(b, accent, race, paddles):
    """All controls rotate together, within the original .175 m hand path."""
    R = Rz(math.pi) @ Rx(math.radians(64))
    q = Builder()
    marker = Mat(accent, .52)
    # Slightly compressed lower arc, much flatter on the track cars.
    for verts in b.V:
        local = verts @ R
        local[:,1] += np.maximum(-local[:,1] - .117, 0) * (.50 if race else .24)
        verts[:] = local @ R.T
    # Top-centre tape wraps around the leather instead of floating above it.
    for i, x in enumerate((-.009, 0, .009)):
        q.revolve([(.0164, -.003 if i!=1 else -.006),(.0164,.003 if i!=1 else .006)],
                  marker if i==1 else METAL, 14, 'x', (x,.175,0))
    for side in (-1, 1):
        # Coloured stitching, then a metal drive-mode roller below each thumb.
        arc = np.linspace(.15, 1.20, 15)
        q.tube(np.c_[side*.168*np.cos(arc),.168*np.sin(arc),np.full(15,.015)], .0012, marker, 5)
        centre = np.array([side*.071,-.019,-.009])
        q.revolve([(.009,-.009),(.009,.006),(.008,.008),(0,.008)],
                  METAL, 14, 'z', centre)
        q.revolve([(.007,.008),(.007,.010),(0,.010)], RUBBER, 12, 'z', centre)
        q.box(centre+[0,.004,.011],(.0015,.004,.001),marker)
        if paddles:
            # A curved brushed aluminium paddle and the raised +/- marks.
            plate = np.array([[ (side*(.120 + d - .021*t*t), .073*t+.012, -.038+.008*t*t)
                                for d in (-.010,.010)] for t in np.linspace(-1,1,8)])
            q.grid(plate, METAL)
            q.grid(plate-[0,0,.004], DARKMET, flip=True)
            for edge in (plate[:,0],plate[:,1],plate[0],plate[-1]):
                q.grid(np.array([edge,edge-[0,0,.004]]), DARKMET)
            q.box((side*.108,.068,-.031),(.011,.002,.002),RUBBER)
            if side > 0:
                q.box((side*.108,.068,-.031),(.002,.011,.002),RUBBER)
    # Inlaid V-shaped badge on the horn pad.
    q.tube([(-.007,.004,-.004),(0,-.006,-.004),(.007,.004,-.004)],.0014,marker,6)
    if race:
        q.box((0,-.103,-.014), (.043,.024,.011),TRIM,.004,2)
        for j in range(5):
            q.box(((j-2)*.007,-.102,-.008),(.005,.006,.001), marker if j<3 else METAL)
    b.merge(q, M4(R))


def assentos(c, b, accent, race):
    """Contrast piping follows each backrest's actual rake and bolster radius."""
    st = c.sp['seats']
    r = st['rows'][0]
    seam = Mat(accent, .67)
    leather = Mat(c.sp['pal']['side'], .57)
    for x in (st['x'], -st['x']):
        back = Builder()
        for side in (-1, 1):
            # Wraparound shoulder wings with a stitched edge on the inside.
            line = np.array([(side*u,-v,h) for u,v,h in (
                (.183,.088,.055),(.192,.121,.182),(.190,.119,.30),(.18,.104,.404),
                (.173,.090,.477),(.158,.064,.536),(.142,.045,.573))])
            back.tube(line, [.018,.028,.028,.025,.023,.020,.014], leather, 8)
            back.tube(line+[0,-.002,0] + np.array([
                [0,-d,0] for d in (.018,.028,.028,.025,.023,.020,.014)]), .0023,seam,5)
            if race:
                # Reinforced shoulder slots at the upper edge of a bucket seat.
                p = np.array([side*.075, -.077, .472])
                back.box(p, (.082,.014,.035), DARKMET,.006,2)
                back.box(p+[0,-.007,0],(.067,.010,.021), RUBBER,.004,1)
        for j in range(4):
            z = .119 + j*.070
            back.tube([(-.14,-.097,z), (0,-.080,z-.026), (.14,-.097,z)],
                      .0024, leather, 5)
        # An embroidered chevron in the head restraint.
        back.tube([(-.029,-.068,.707),(0,-.070,.683),(.029,-.068,.707)],.003,seam,6)
        place = (x, float(c.y(r['s']))+.225, r['z']+.090)
        b.merge(back,M4(Rx(-math.radians(r['rake'])), place))


def cabine(s, code):
    n = int(code[2:])
    d = s['design']
    race = d.style in ('mid','race')
    accent = ACCENTS[(n + d.eyes) % len(ACCENTS)] if d.pipes else '42e6f4'
    manual = n in (1,2,4,8)
    if manual:
        s.pop('selector', None)
    else:
        s['selector'] = seal.selector

    def interior(c):
        lining, b = kit.cockpit(c)
        if not c.lod:
            volante(c.volante, accent, race, not manual and bool(d.pipes))
            assentos(c, b, accent, race)
        return lining, b

    s.update(no_interior=True, inside=interior, rimcol='14161c',
             instruments=lambda b,face,sx,trim: cluster(b,face,sx,n,accent,d.style))
