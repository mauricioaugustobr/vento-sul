"""Famílias de carroceria brasileiras. Eixos e superfícies em metros, nas coordenadas do Blender."""
import numpy as np
import cars
import carkit as kit
from carlib import PAINT, PAINT2, BLACK, TRIM, CHROME, Mat, Glb, catmull
from farol_br import preparar

BASES = dict(h='hum', p='pipoca', j='jangada', m='marujo', b='boiadeiro',
             o='joaninha', c='carreto', t='trovao')
ACABAMENTOS = [
    ('434955', '252b36', '3b4350', '242932', 'adaea8'),
    ('474744', '222426', '454546', '292a2a', 'aba99f'),
    ('785442', '37261e', '4d372e', '292321', 'a49889'),
    ('536174', '333949', '364357', '212631', 'adadad'),
    ('a38d71', '5b4735', '594937', '342d27', 'c5b8a3'),
    ('34363a', '1d2024', '292b31', '191b1d', '575959'),
    ('673336', '2f2226', '361f25', '202126', '7d7a77'),
]


def detalhes(c, r):
    sp = c.sp
    tipo, extra = r['categoria'], r['detalhe']
    h = sp['roof']
    a, b = [ax['s'] for ax in sp['axles']]
    if extra == 'estepe':
        # Estepe fixado na tampa, com capa moldada e anel metálico.
        d = c.y(c.L) + .054
        c.D.revolve([(0, -.12), (.27, -.12), (.316, -.083), (.318, .06), (.30, .10), (.26, .11), (0, .12)],
                    BLACK, [48, 24, 12][c.lod], 'y', (0, d, 1.025))
        if c.lod < 2:
            c.D.revolve([(0, .125), (.244, .112), (.263, .109), (.27, .10)], PAINT, 32, 'y', (0, d, 1.025))
            c.D.revolve([(.255, .113), (.265, .114), (.275, .110)], CHROME, 32, 'y', (0, d, 1.025))
    if extra == 'lona':
        c.D.box((0, c.y(4.34), 1.18), (1.61, 1.56, .045), Mat('202023', .78), .015, 2)
        if not c.lod:
            for q in (3.64, 4.10, 4.55, 5.04):
                c.D.tube([(-.78, c.y(q), 1.202), (.78, c.y(q), 1.202)], .003, BLACK, 5)
    if extra == 'janelas':
        for j in range(2):
            u = 3.25 + j*.713
            for e, mat in ((0, TRIM), (.026, Mat('172329', .08))):
                c.both('x', [(u+e, 1.42+e), (u+.68-e, 1.42+e), (u+.68-e, 1.95-e), (u+e, 1.95-e)],
                       mat, off=.004 + e*.18, nu=9, nv=6, round_=.20)
    if c.lod == 2: return
    if extra in ('friso', 'cromo', 'faixa', 'saia'):
        y0, y1 = a + sp['arch'] + .03, b - sp['arch'] - .02
        z = {'friso':.56, 'cromo':.61, 'faixa':.57, 'saia':.315}[extra] * (1.20 if tipo == 'suv' else 1)
        dz = .066 if extra in ('faixa', 'saia') else .028
        mat = dict(friso=BLACK, cromo=CHROME, faixa=PAINT2, saia=PAINT)[extra]
        c.both('x', [(y0,z), (y1,z+.022), (y1,z+.022+dz), (y0,z+dz)], mat, off=.007, thick=.012, nu=17, nv=3)
        if extra == 'faixa':
            c.both('x', [(y0,z+.082), (y1,z+.104), (y1,z+.112), (y0,z+.090)], TRIM, off=.006, nu=17, nv=2)
    if extra == 'trilho':
        for lado in (-1, 1):
            x = lado * h['w'] * .81
            pts = np.linspace(h['f']+.22, h['r']-.20, 17)
            rail = [(x, c.y(q), c.roof_z(x, q) + .048 * min(1, i/1.8, (16-i)/1.8)) for i,q in enumerate(pts)]
            c.D.tube(rail, .019, BLACK, 8)
            for i in (2, 8, 14):
                q = pts[i]
                c.D.box((x, c.y(q), c.roof_z(x, q)+.022), (.044, .118, .055), TRIM, .01, 2)
    if extra == 'vidro':
        x, u, v = h['w']*.73, h['f']+.22, h['r']-.35
        if v > u+.2:
            c.patch('z', [(-x,u), (x,u), (x,v), (-x,v)], Mat('111a20', .075, .46), off=.004, thick=.01, nu=17, nv=9, round_=.12)
    if extra == 'asa':
        q = c.L - .17 if sp['base']=='marujo' else h['r']-.075
        altura = c.ztop if sp['base']=='marujo' else c.roof_z
        kit.blade(c, q, q+.19, lambda x: float(altura(x,q))+.018, h['w']*.96, .026, .024, TRIM, .035)
    if extra == 'grelha':
        for i in range(7):
            u = 2.95 + i*.052
            c.both('x', [(u,.69),(u+.022,.69),(u+.084,.83),(u+.062,.83)], BLACK, off=.005, nu=4, nv=3)
    if extra == 'grade' and not c.lod:
        if sp['duas_portas']:
            for lado in (-1, 1):
                x = lado*.73
                c.D.tube([(x,c.y(3.64),1.17), (x,c.y(3.64),1.57)], .023, TRIM, 8)
                c.D.tube([(x,c.y(3.64),1.54), (x,c.y(4.07),1.17)], .019, TRIM, 8)
        for i in range(3):
            z = 1.285 + i*.113
            c.D.tube([(-.73,c.y(3.64),z),(.73,c.y(3.64),z)], .013, TRIM, 8)


def modelo(r):
    n = int(r['id'][2:])
    base = BASES[r['base'][0]]
    if r['id'] == 'br111':
        from seal import sedan
        s = sedan()
    else:
        s = cars.SPECS[base]()
    s.update(base=base, letreiro=r['nome'], placa=3010+n, wheel=r['roda'], eletrico=r['cambio'][1:] == '1',
             duas_portas=r['base'].endswith('2'), old=int(r['ano'])<1997)
    if r['id'] == 'br111': return s
    curv = int(r['curvatura'])
    s['pal'] = dict(zip(('seat','side','door','dash','lin'), ACABAMENTOS[(n+curv) % len(ACABAMENTOS)]))
    if s['duas_portas'] and base in ('pipoca','marujo','hum','boiadeiro'):
        s['gaps'] = s['gaps'][:3] + s['gaps'][4 if base=='marujo' else 5:]
        if base=='marujo': s['gaps'][2]['pts'] = s['gaps'][2]['pts'][:2]
        if base=='boiadeiro':
            s['seats']['rows'] = s['seats']['rows'][:1]
            s['seats']['rows'][0].update(z=.52, rake=12)
            s['floor'] = .405
            s['gaps'][6]['pts'] = [(3.445,1.17),(3.445,.56)]
            s['pillar_mat'] = dict(w2='paint',pb='paint')
    if n == 102:
        # Banco traseiro encaixado na base do assoalho sob a coluna C baixa.
        s['seats']['rows'][1].update(s=3.05, z=.28)
    if r['detalhe']=='preto':
        s['roof_mat']='black'
        s.setdefault('pillar_mat', {})['pc']='black'
    if s['old']: s['handle_mat'] = CHROME if r['detalhe']=='cromo' else TRIM
    # Ombros, curvatura do para-brisa, seção das colunas e relevo do capô
    # são construídos antes dos recortes de luzes e portas.
    cab = s['cabin']
    cab['tumble'] = max(.15, cab['tumble'] + .072*(curv-3))
    cab['nf'] += .23*(3-curv)
    cab['nr'] += .31*(3-curv)
    cab['vb'] = cab.get('vb',.05) + (.022 if int(r['ano'])>2015 else -.010 if s['old'] else 0)
    s['top']['round'] *= .52+.16*curv
    for j, nivel in enumerate(s['levels']):
        nivel['nf'] = nivel.get('nf',3) + (3-curv)*.30
        nivel['nr'] = nivel.get('nr',3) + (3-curv)*.26
        if 2 <= j < len(s['levels'])-1:
            nivel['waist'] = .0025*(curv-1)
    if r['detalhe'] in ('asa','preto','vidro','cromo','faixa'):
        s['top'].setdefault('creases',[]).append((.009+.002*curv,.28,.44,.22,cab['f'],.025))
    preparar(n, s)
    anterior = s['details']
    def aplicar(c):
        anterior(c)
        detalhes(c,r)
    s['details'] = aplicar
    return s


class CarroBR(Glb):
    """Gabarito de montagem comum a todos os LODs, portas, ópticas e pontos da animação."""
    def __init__(self, s, r):
        super().__init__()
        self.s = s
        self.L, self.W, self.H, self.f, self.wb, self.wr, self.df, self.dr, self.dw = (
            int(r[k])*.01 for k in ('comprimento','largura','altura','balanco','eixos','raio','para_brisa','caimento','bitola_teto'))
        self.rx = self.W/s['W']
        self.rw = self.wr/s['wr']
        a,b = [ax['s'] for ax in s['axles']]
        ar = s['arch'] + .03
        self.q0 = [-.25, 0, a-ar, a+ar, b-ar, b+ar, s['L'], s['L']+.25]
        self.q1 = [-.25, 0, self.f-ar*self.rw, self.f+ar*self.rw, self.f+self.wb-ar*self.rw, self.f+self.wb+ar*self.rw, self.L, self.L+.25]
        if s['base']=='boiadeiro' and s['duas_portas']:
            self.q0[4:4] = [2.42, 3.46]
            self.q1[4:4] = [self.f+1.39, self.f+1.99]
        self.roof = max(z for _,z in s['roof']['z']) + s['roof']['crown']
        self.belt = s['top']['z'][-1][1] - .045
        self.kombi = r['id']=='br028'
        self.estepe = r['detalhe']=='estepe'

    def forma(self,p):
        x, y, z = p.T
        s = self.s
        q = y + s['L']/2
        t = np.clip((z-self.belt)/(self.roof-self.belt),0,1)
        u = np.clip((q-s['roof']['f'])/(s['roof']['r']-s['roof']['f']),0,1)
        u = u*u*(3-2*u)
        Y = np.interp(q,self.q0,self.q1) - self.L/2 + ((1-u)*self.df+u*self.dr)*t
        X = x*(self.rx + t*self.dw/s['roof']['w'])
        # Conserve circular wheel arches. Extend or lower the greenhouse above them.
        low = s['wr'] + s['arch']
        Z = z*self.rw + (self.H-self.roof*self.rw)*np.clip((z-low)/(self.roof-low),0,1)
        if self.kombi:
            Y -= .40*np.clip((2.25-q)/1.48,0,1)*np.clip((z-.88)/.34,0,1)
        return np.column_stack((X,Y,Z))

    def ponto(self,v):
        return self.forma(np.asarray([v]))[0]

    def jogo(self,v):
        x,z,y = self.ponto([v[0],-v[2],v[1]])
        return [float(x),float(y),float(-z)]

    def medidas(self,e):
        s = self.s
        e.update(L=self.L, W=self.W, H=self.H, track=s['track']*self.rx,
                 wr=self.wr, ww=s['ww']*self.rx, axles=[self.L/2-self.f, self.L/2-self.f-self.wb])
        e['lamps'] = {k:self.jogo(v) for k,v in e['lamps'].items()}
        rows = s['seats']['rows']
        e['seat'],e['steer'] = self.jogo(e['seat']),self.jogo(e['steer'])
        e['floor'] = self.jogo([0,e['floor'],0])[1]
        if len(rows)>1:
            p = self.jogo([s['seats']['x'],rows[1]['z']+.16,s['L']/2-rows[1]['s']])
            e['atras'] = [e['seat'][2]-p[2], p[1]-e['seat'][1], p[0]]
        d = e['door']
        pv = np.array(d['pivot'])
        d['pivot'] = self.jogo(pv)
        for k in ('handle','pull'):
            d[k] = (np.asarray(self.jogo(pv+d[k])) - d['pivot']).tolist()
        for k in ('top','sill','belt'):
            d[k] = self.jogo([0,d[k],0])[1]
        d['rear'] = self.jogo([0,0,d['rear']])[2]
        d['length'] = d['pivot'][2]-d['rear']

    def mesh(self,name,b,extras=None,parent=None,translation=None,skin=None):
        if name=='body.0': self.medidas(extras)
        origin = self.ponto(translation) if translation is not None else np.zeros(3)
        if not name.startswith('volante'):
            p = b.pos + (translation if translation is not None else 0)
            # Transform normals by the cofactor of the local Jacobian.
            t = self.forma(p)
            a,y,z = [(self.forma(p+v)-t)/.00001 for v in np.eye(3)*.00001]
            nx,ny,nz = b.nrm.T
            normals = np.cross(y,z)*nx[:,None]+np.cross(z,a)*ny[:,None]+np.cross(a,y)*nz[:,None]
            b.nrm = normals / np.maximum(1e-10, np.linalg.norm(normals,axis=1)[:,None])
            b.pos = t-origin
        if not np.isfinite(b.pos).all() or not np.isfinite(b.nrm).all(): raise ValueError(name)
        super().mesh(name,b,extras,parent,origin if translation is not None else None,skin)
