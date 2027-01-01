"""Export every vehicle to assets-src/v/<name>.glb with three levels of detail.
Run: python build_vehicles.py <name>     (use build_all.sh for everything)"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from craft import *
from props import text, loft, slab, chaikin
from bike import bike_wheel
import cars, craft, carkit
from doors import cut_doors

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets-src', 'v')
os.makedirs(OUT, exist_ok=True)


def game(p):
    """Model axes -> game axes."""
    return [round(float(p[0]), 4), round(float(p[2]), 4), round(float(-p[1]), 4)]


OV = [(math.copysign(abs(math.cos(a)) ** .5, math.cos(a)), math.copysign(abs(math.sin(a)) ** .5, math.sin(a))) for a in np.arange(24) * math.pi / 12]


DOORS = ('pipoca', 'hum', 'marujo', 'jangada', 'boiadeiro', 'vendaval', 'relampago', 'trovao', 'joaninha', 'carreto')


def lamp_points(b):
    k = np.round(b.pbr[:, 2] * 255).astype(int); out = {}
    for nm in ('head', 'tail', 'brake', 'rev', 'indL', 'indR', 'siren1', 'siren2'):
        s = k == KIND[nm]
        for sd, tag in ((1, 'L'), (-1, 'R')):
            q = s & (b.pos[:, 0] * sd > .04)
            if nm in ('head', 'brake') and q.sum() > 3:                      # the main lamps, not the third brake light nor lamps on the roof
                q &= np.abs(b.pos[:, 0]) > .35 * np.abs(b.pos[q, 0]).max(); q &= b.pos[:, 2] < b.pos[q, 2].min() + .36
            if q.sum() > 3: out[nm + tag] = game(b.pos[q].mean(0))
    return out


def export_car(nm):
    if nm.startswith('sp') and nm[2:].isdigit():
        from esportivos import modelo, Esportivo
        fn = lambda: modelo(nm)
        sp = fn()
        g = Esportivo(sp)
    elif nm.startswith('br') and nm[2:].isdigit():
        from catalogo_br import FROTA
        from frota_br import modelo, CarroBR
        fn = lambda: modelo(FROTA[nm])
        sp = fn()
        g = CarroBR(sp, FROTA[nm])
    else:
        fn = cars.SPECS.get(nm) or craft.model(nm)
        sp = fn()
        g = Glb()
    cls = Car
    ex = None
    for lod in (0, 1, 2):
        reset(); c = cls(fn(), lod)
        body, glass = c.final(rays=28)
        if lod == 0:
            H = min(float(body.pos[:, 2].max()), float(c.P[..., 2].max()) + .07)          # aerials do not count
            ex = dict(L=sp['L'], W=sp['W'], H=H, wr=sp['wr'], ww=sp['ww'], track=sp['track'], wheel=sp['wheel'],
                      axles=[round(sp['L'] / 2 - a['s'], 4) for a in sp['axles']], lamps=lamp_points(body))
            if 'seats' in sp:
                r = sp['seats']['rows'][0]; ex['seat'] = game((sp['seats']['x'], r['s'] - sp['L'] / 2, r['z'] + .16)); ex['steer'] = game(c.wheel_pos); ex['floor'] = under(c, (sp['seats']['x'], r['s'] - sp['L'] / 2, r['z'] + .16))
            elif 'seatpos' in sp:
                q = sp['seatpos']; ex['seat'] = game((q[0], q[1] - sp['L'] / 2, q[2] + .14)); ex['floor'] = under(c, (q[0], q[1] - sp['L'] / 2, q[2] + .14)); ex['steer'] = game(c.wheel_pos); ex['helm'] = sp['helm']
            zz = [p for p in body.pos if abs(p[1]) < sp['L'] * .2]
            swing = {}
            if nm in DOORS or 'letreiro' in sp: body, glass, swing, ex['door'] = cut_doors(c, body, glass)
            g.mesh('body.0', body, extras=ex)
            if glass.tris: g.mesh('glass.0', glass)
            if getattr(c, 'volante', None) is not None: g.mesh('volante.0', bake(c.volante.to_obj('volante', weld=1e-5, orient=True), angle=40, rays=12, dist=.25), translation=c.wheel_pos) # turns with the driver's hands
            for k, (sk, wi, o) in swing.items():
                g.mesh(k + '.0', sk, extras=dict(axis=[0, 1, 0]), translation=o)
                if wi is not None: g.mesh(k + 'glass.0', wi, extras=dict(axis=[0, 1, 0]), translation=o)
        else:
            far = lod == 2 and glass.tris                        # the windows of far cars are part of the body
            g.mesh('body.%d' % lod, join([body, glass]) if far else body)
            if glass.tris and not far: g.mesh('glass.%d' % lod, glass)
        print(nm, lod, body.tris + glass.tris, flush=True)
    if nm in KITS:
        for k, b in KITS[nm](cls(fn(), 0)).items():
            reset(); g.mesh(k, bake(b.to_obj(k), angle=35, rays=12, dist=.4))
    g.save(f'{OUT}/{nm}.glb')


def under(c, seat):
    """Height of the floor where the driver's feet go."""
    h = [c.occ.ray_cast((seat[0] + d, seat[1] - f, seat[2] + .02), (0, 0, -1))[0] for d in (-.08, .08) for f in (.50, .62)]; h = [float(q.z) for q in h if q is not None]; return round(float(np.median(h)), 3) if h else round(seat[2] - .3, 3)


def kits(c):
    """Roof signs, light bars, bull bars and livery that turn the sedan into a taxi or patrol car, and the SUV into a patrol car."""
    K = carkit; c.solid(); suv = c.L < 4.5; z = 1.655 if suv else 1.455; y = .10 if suv else 2.55 - 2.26; INK = Mat('17181b', .45); W = Mat('f4f3ee', .4)
    t = c.D = Builder(); S = lambda k: K.fillet([(-.235 * k, 0), (.235 * k, 0), (.205 * k, .145), (-.205 * k, .145)], .035, 6)
    for a, q in ((0, Mat('fff3c4', .35, 0, 'lamp')),): t.extrude([(x, h) for x, h in S(1)], -.075, .075, q); t.V[-1] = np.c_[t.V[-1][:, 0], t.V[-1][:, 2] + y, t.V[-1][:, 1] + z + .012]
    t.box((0, y, z + .004), (.40, .17, .03), TRIM, .010, 2)
    for sg in (1, -1): text(t, 'TÁXI', .072, INK, K.M4(np.c_[[-sg, 0, 0], [0, 0, 1], [0, sg, 0]], (0, y + sg * .0765, z + .078)), 'barlow-condensed-latin-700', 2)
    for i in range(26):
        q0 = 1.52 + i * .072
        c.both('x', [(q0, .640 + .032 * (i % 2)), (q0 + .072, .640 + .032 * (i % 2)), (q0 + .072, .672 + .032 * (i % 2)), (q0, .672 + .032 * (i % 2))], INK, off=.0025, thick=.002, nu=2, nv=2)
    for sg in (1, -1): K.lettering(c, 'TÁXI SÃO TELMO', 2.80, .575, sg, .040, INK, .004, axis='x')
    p = c.D = Builder(); B = PAINT2
    p.box((0, y, z + .012), (1.06, .20, .034), TRIM, .012, 2); p.box((0, y, z + .065), (.16, .20, .075), Mat('e9ebee', .3), .022, 3)
    for sd in (1, -1):
        m = Mat('1a50ff', .12, 0, 'siren1') if sd > 0 else Mat('ff2418', .12, 0, 'siren2')
        loft(p, [[(sd * x, y + .118 * e * a, z + .068 + .042 * e * b) for a, b in OV] for x, e in ((.085, 1), (.30, 1), (.44, .98), (.51, .90), (.545, .70), (.555, .40))], m)
        for x in (.19, .30, .41): p.box((sd * x, y, z + .068), (.006, .239, .087), Mat('d5d8da', .3), .002, 1)
        if sd > 0: c.both('x', [(1.40, .905), (4.02, .955), (4.02, .985), (1.40, .935)] if suv else [(.98, .735), (3.86, .775), (3.86, .800), (.98, .762)], B, off=.003, thick=.002, nu=40, nv=2)
        u = .150 if suv else 0; x0 = 2.22 if suv else 2.28; K.lettering(c, 'POLÍCIA', x0, .610 + u, sd, .115, B, .004, axis='x'); K.lettering(c, 'CIVIL · SÃO TELMO', x0, .520 + u, sd, .036, INK, .004, axis='x'); K.lettering(c, '190', 4.14 if suv else 3.62, .860 if suv else .690, sd, .070, B, .005, axis='x')
    K.lettering(c, 'POLÍCIA', 0, .56 if suv else .60, 1, .05, B, .004)
    q, n = c.hit('z', 0, .62 if suv else .82); text(p, 'POLÍCIA', .15, B, K.M4(np.c_[[1, 0, 0], np.cross(n, [1, 0, 0]), n], q + n * .004), 'barlow-condensed-latin-700', 2)
    f = -c.L / 2
    for sd in (1, -1): p.box((sd * .30, f - .07, .46), (.05, .07, .36), TRIM, .015, 2)
    for zz in (.36, .50, .62): p.tube([(-.52, f - .01, zz), (-.40, f - .09, zz), (.40, f - .09, zz), (.52, f - .01, zz)], .020, TRIM, 8)
    return dict(kit_patrol=p) if suv else dict(kit_taxi=t, kit_patrol=p)


def firm(c):
    """The popular car of the power company: roof rack, livery on the doors, and the load (straps and red flag) that goes with the ladder.
    The ladder itself is a separate object (escada.py) and lies on the bars with its foot at the back."""
    K = carkit; c.solid(); INK = Mat('26282c', .45); VI, OR = Mat('5b2a86', .35), Mat('ee7d1a', .35); BAR = Mat('1d1f22', .5, .3); GOLD = Mat('f3b61f', .35); y = lambda q: float(c.y(q)); rz = lambda x, q: float(c.roof_z(x, q)); top = RACK[1]
    t = c.D = Builder()
    for q in RACK[0]:                                                                   # two bars clamped to the gutters, with stops for the ladder
        t.box((0, y(q), top - .016), (1.19, .032, .032), BAR, .005, 2)
        for sd in (1, -1):
            t.box((sd * .596, y(q), top - .016), (.006, .036, .036), TRIM, .002, 1); g = rz(.566, q); t.box((sd * .578, y(q), (g + top - .02) / 2), (.030, .044, top - .03 - g), BAR, .006, 2, taper=(.86, .9)); t.box((sd * .580, y(q), g + .008), (.052, .070, .022), TRIM, .006, 2)
            t.revolve([(.011, 0), (.011, .010), (.006, .014), (0, .014)], Mat('b9bdc1', .3, .9), 6, 'z', (sd * .578, y(q), top)); t.box((sd * .247, y(q), top + .036), (.016, .034, .076), TRIM, .006, 2)
    a, b_ = RACK[0]
    for sd in (1, -1): t.tube([(sd * .50, y(a) - .10, top - .030), (sd * .50, y(b_) + .10, top - .030)], .011, BAR, 10)
    t.box((.36, y(a), top + .008), (.13, .13, .016), TRIM, .005, 2); t.revolve([(.052, .016), (.054, .022), (.052, .030), (.047, .034), (.0465, .070), (.040, .088), (.022, .098), (0, .101)], Mat('f07a12', .16), 24, 'z', (.36, y(a), top))      # amber beacon
    for sg in (1, -1):                                                                  # doors: name, motto, phone; readable from both sides
        K.lettering(c, cars.UTILITY[:2], 1.522 - sg * .137, .668, sg, .146, VI, .0030, 'archivo-black-latin-400', axis='x', wrap=True); K.lettering(c, cars.UTILITY[2:], 1.522 + sg * .137, .668, sg, .146, OR, .0030, 'archivo-black-latin-400', axis='x', wrap=True)
        K.lettering(c, 'e n e r g i a', 1.522, .574, sg, .030, INK, .0030, 'barlow-condensed-latin-700', axis='x', wrap=True)
        K.lettering(c, cars.MOTTO, 2.300, .700, sg, .042, VI, .0030, 'barlow-condensed-latin-700', axis='x', wrap=True); K.lettering(c, 'plantão 24 h (quase)', 2.300, .640, sg, .034, INK, .0030, 'barlow-condensed-latin-700', axis='x', wrap=True); K.lettering(c, '0800 720 0720', 2.300, .588, sg, .034, OR, .0030, 'barlow-condensed-latin-700', axis='x', wrap=True)
        for z0, z1, m in ((.838, .850, VI), (.826, .833, OR)): c.patch('x', [(1.10, z0 - .022), (2.80, z0 + .018), (2.80, z1 + .018), (1.10, z1 - .022)], m, off=.0022, thick=.002, nu=34, nv=2, sgn=sg)
    K.lettering(c, 'COMO ESTOU DIRIGINDO?', -.415, .716, 1, .0205, INK, .003, w=.235); K.lettering(c, '0800 720 0721', -.415, .688, 1, .0205, OR, .003); K.lettering(c, 'ESCADA A BORDO', .418, .716, 1, .0205, INK, .003, w=.235); K.lettering(c, 'MANTENHA DISTÂNCIA', .418, .688, 1, .0205, OR, .003, w=.235)
    p, n = c.hit('z', 0, .56); text(c.D, cars.UTILITY, .115, VI, K.M4(np.c_[[1, 0, 0], np.cross(n, [1, 0, 0]), n], p + n * .004), 'archivo-black-latin-400', 2)
    w = Builder(); W_ = Mat('ee9a1c', .7); z0 = top; z1 = top + .162                                                                                            # straps over the ladder and the red flag at its end
    for q, sx in zip(RACK[0], (.10, -.10)):
        P = catmull([(-.330, z0 - .030), (-.322, z0 + .010), (-.262, z1 - .020), (-.226, z1 + .003), (0, z1 + .0045), (.226, z1 + .003), (.262, z1 - .020), (.322, z0 + .010), (.330, z0 - .030)], 3); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.c_[-T[:, 1], T[:, 0]]
        loft(w, [[(p_[0] + n_[0] * e, y(q) + .030 + d, p_[1] + n_[1] * e) for d, e in ((-.018, 0), (.018, 0), (.018, .0026), (-.018, .0026))] for p_, n_ in zip(P, N)], W_)
        w.box((sx, y(q) + .030, z1 + .012), (.090, .046, .014), Mat('8d9499', .35, .85), .003, 1); w.box((sx + .020, y(q) + .030, z1 + .022), (.060, .036, .008), Mat('b7261c', .5), .002, 1, rot=K.Ry(-.18)); w.revolve([(.008, -.026), (.008, .026)], Mat('b9bdc1', .3, .9), 10, 'y', (sx - .018, y(q) + .030, z1 + .016))
    F = Mat('d5201a', .8, 0, 'generic'); u = np.linspace(0, 1, 9); v = np.linspace(0, 1, 8); yb = LADDER[0] + .012; zb = top + .060; G = np.array([[(-.150 + .30 * a_, yb + .020 * math.sin(a_ * 7.5 + b1 * 1.9) * b1 + .035 * b1 * b1, zb - .31 * b1 + .010 * math.sin(a_ * 5) * b1) for b1 in v] for a_ in u]); w.grid(G, F); w.grid(G + [0, -.0024, 0], F, flip=True)
    [w.tube([(sx, yb, zb - .004), (sx, yb - .012, zb + .022), (sx, yb - .030, zb + .030)], .0022, Mat('8d9499', .4, .8), 5) for sx in (-.13, .13)]
    return dict(kit_escada=t, carga=w)


RACK, LADDER = ((1.80, 2.98), 1.522), (3.13, 5.70)                                        # bars (distance from the nose) and height of their top; rear end of the folded ladder (model y) and its length
KITS = dict(marujo=kits, jangada=kits, hum=firm)


def export_craft(nm):
    """Everything that is not a car: one skin, details, and nodes that move (steering, rotors, control surfaces)."""
    g = Glb(); vec = ('seat', 'pillion', 'crank', 'prop', 'rotor', 'engine', 'jet', 'wheelpos'); lists = ('wheels', 'motors', 'bars', 'pegs', 'skids', 'hands')
    for lod in (0, 1, 2):
        reset(); c = craft.model(nm)(lod); body, glass = c.final(rays=28); far = lod == 2 and glass.tris; ex = None
        if lod == 0: ex = {k: game(v) if k in vec else [game(w) for w in v] if k in lists else v for k, v in c.x.items()}; ex.setdefault('H', float(body.pos[:, 2].max())); ex['lamps'] = lamp_points(body); 'seat' in c.x and 'pegs' not in c.x and not c.x.get('stand') and ex.setdefault('floor', under(c, c.x['seat']))
        n = body.tris + glass.tris; jobs = [('body', body, glass, None, ex)]
        for k, (q, o, ax) in c.parts.items():
            o = np.asarray(o, float); ob = q.to_obj(k, weld=1e-5, orient=True, around=None)
            if lod == 0: ob = soften(ob, .12, .0008, .004, 50., .035, 90)
            r = bake(ob, angle=46, ao=False, fan=True); m = c.sp.get('budget', {}).get(k, {}).get(lod)
            if m and r.tris > m: ob = decimate(ob, m / r.tris); r = bake(ob, angle=46, ao=False, fan=True)
            v = np.empty(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get('co', v); own = BVHTree.FromPolygons(v.reshape(-1, 3).tolist(), [tuple(p.vertices) for p in ob.data.polygons])
            r.col[:, 3] = np.minimum(ambient(r.pos, r.nrm, own, (24, 12, 8)[lod], .5), 1. if k in ('rotor', 'prop', 'tailrotor') else .35 + .65 * ambient(r.pos, r.nrm, c.occ, (14, 8, 6)[lod], .5)); r.pos = r.pos - o; kd = np.round(r.pbr[:, 2] * 255).astype(int)[r.idx] == KIND['glass']; n += r.tris
            jobs.append((k, subset(r, ~kd), subset(r, kd), o, {} if ax is None else dict(axis=game(ax))) if kd.any() else (k, r, None, o, {} if ax is None else dict(axis=game(ax))))
        if lod == 0 and 'steer' in c.parts and 'headL' not in ex['lamps']:                 # lamps that turn with the handlebar
            k, r, _, o, _ = next(q for q in jobs if q[0] == 'steer'); f = lamp_points(Baked(r.pos + o, r.nrm, r.col, r.pbr, r.idx)); ex['lamps'] = {**f, **ex['lamps']}
        for k, r, gl, o, e in jobs:
            if k != 'body' or 'axles' not in c.sp and nm != 'ferrao': r.pbr[np.isin(np.round(r.pbr[:, 2] * 255), (1, 2)), 3] = .5   # no road dirt on boats, aircraft and moving parts
            g.mesh(f'{k}.{lod}', join([r, gl]) if far and gl is not None and gl.tris else r, extras=e if lod == 0 else None, translation=o)
            if gl is not None and gl.tris and not far: g.mesh(f'{k}glass.{lod}', gl, translation=o)
        print(nm, lod, n, flush=True)
    g.save(f'{OUT}/{nm}.glb')


def export_wheels():
    from rodas_esportivas import add_sports_wheels
    g = Glb()
    for st in ('five', 'multi', 'star', 'mesh', 'steel', 'off', 'moon', 'truck', 'aero'):
        for lod in (0, 1, 2):
            reset(); g.mesh(f'{st}.{lod}', bake_wheel(st, lod))
    for lod in (0, 1, 2):
        reset(); ob = bike_wheel(lod).to_obj('w', weld=1e-5, orient=True); g.mesh(f'bike.{lod}', bake(ob, angle=44, rays=16, dist=.5, fan=lod == 0)); reset(); from bike import spoke_wheel; ob = spoke_wheel(lod).to_obj('w', weld=1e-5, orient=True); g.mesh(f'bici.{lod}', bake(ob, angle=44, rays=16, dist=.5, fan=lod == 0))
    add_sports_wheels(g)
    g.save(f'{OUT}/wheels.glb')


if __name__ == '__main__':
    t = time.time(); nm = sys.argv[1]
    export_wheels() if nm == 'wheels' else export_car(nm) if nm in cars.SPECS or nm == 'duna' or nm.startswith('br') else export_craft(nm)
    print(nm, 'done %.1fs' % (time.time() - t), os.path.getsize(f'{OUT}/{nm}.glb') // 1024, 'KB')
