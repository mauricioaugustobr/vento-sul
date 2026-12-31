"""Original landmarks in the northern cities. Front faces -Y. Use the same
builder and metre-scale collision metadata as the other packs in assets/b/."""
from arch import *
import arch
from props import mv
import math as M

T = 2*M.pi
alva, cal, base = Mat('faf4dd', .71), Mat('e6e5d9', .78), Mat('8c8271', .86)
verde, agua = Mat('276252', .55), Mat('1e8897', .41)
vidro = Mat('365567', .17, .15, 'glass')
ferro, prata = Mat('323a3c', .34, .73), Mat('abb5bb', .3, .68)
cobre, latao = Mat('a95c3f', .48, .43), Mat('dda23e', .31, .6)
madeira, folha = Mat('754036', .86), Mat('75a24b', .61)
luz = Mat('ffeda6', .5, 0, 'lamp')
telha, arenito = Mat('ac4b30', .89), Mat('c98056', .92)


def obra(w, d, h, seed):
    p = Prefab(w, d, h, seed=seed)
    return p, p.b


def partes(l, a=32, b=16, c=8):
    return (a, b, c)[l]


def bloco(p, c, dim, m, l, canto=0, colisao=True):
    x, y, z = c
    w, d, h = dim
    p.b.box((x, y, z+h/2), dim, m, canto if l == 0 else 0, 2)
    if colisao:
        p.solid(x, y, z, w, d, h)


def anel(b, r, tubo, centro, m, l, eixo='z', arco=(0, T)):
    n = partes(l, 50, 30, 16)
    x, y, z = centro
    pontos = []
    for i in range(n+1):
        a = arco[0]+(arco[1]-arco[0])*i/n
        dx, dy = r*M.cos(a), r*M.sin(a)
        pontos.append((x+dx, y+dy, z) if eixo=='z' else (x+dx, y, z+dy))
    b.tube(pontos, tubo, m, partes(l, 10, 6, 4), caps=False)


def patamar(p, l, n, largura, fundo, h=.165, passo=.35):
    for j in range(n):
        bloco(p, (0, 0, j*h), (largura-2*passo*j, fundo-2*passo*j, h), cal if j%2 else base, l, .019)


def palacio_borracha(l):
    """A terraced gallery with columns, three brass doors, limestone cornice and a glazed dome."""
    p, b = obra(40, 24, 21, 739)
    patamar(p, l, 6, 40, 24)
    bloco(p, (0, 1.3, .99), (32, 15, 10.5), alva, l, .08)
    for x in (-11.8, 11.8):
        bloco(p, (x, -.8, .99), (8.9, 15.7, 11.3), cal, l)
        bloco(p, (x, -.8, 12.2), (9.28, 16.3, .52), base, l, .07)
        for j in range(2):
            for q in (-2.6, 0, 2.6):
                z = 3.5 + j*5.58
                b.box((x+q, -8.69, z), (1.62, .15, 3.22), verde, .06 if not l else 0)
                b.box((x+q, -8.8, z), (1.26, .12, 2.9), vidro)
                if l < 2:
                    b.box((x+q, -8.89, z), (.071, .09, 2.94), alva)
                    for h in (-1.47, .63, 1.47):
                        b.box((x+q, -8.92, z+h), (1.73, .23, .11), alva)
    for x in (-4, 0, 4):
        b.box((x, -6.24, 3.32), (2.65, .15, 4.57), madeira)
        b.box((x, -6.34, 8.4), (2.56, .12, 3.09), vidro)
        if l < 2:
            for dx in (-.85, .85):
                b.box((x+dx, -6.34, 3.32), (.21, .16, 3.93), latao)
    for x in (-6.4, -4.85, -2.1, 2.1, 4.85, 6.4):
        b.revolve([(.55, .95), (.55, 1.45), (.44, 1.55), (.34, 10.31), (.57, 10.59), (.57, 10.99)], cal, partes(l), 'z', (x, -9.28, 0))
        p.solid(x, -9.28, 1, .77, .77, 10.1)
    for z, w, d, h, m in [(11.0, 15.8, 3.9, .74, alva),(11.84, 16.68, 4.25, .26, verde),(12.26, 16.8, 4.42, .46, cal)]:
        b.box((0, -8.2, z), (w, d, h), m, .06 if not l else 0)
    for j in range(2):
        a = (j*2-1)
        b.tube([(a*8.42,-10.12,12.45),(0,-10.12,15.35)], .29, cal, 8)
        b.add([(0,-10,15.35), (a*8.4,-10,12.43),(0,-10,12.43)], [(0,1,2) if j == 0 else (2,1,0)], verde)
    b.revolve([(0,-.075),(.67,-.075),(.71,.08),(0,.08)], latao, partes(l), 'y', (0,-10.21,13.49))
    b.revolve([(6.4,11.5),(6.4,12.29),(5.9,12.45),(5.6,13.02),(5.1,15.25),(3.86,16.93),(2.35,18.09),(.68,18.56),(.38,20.71),(0,20.78)], verde, partes(l,44,24,12), 'z', (0,1,0))
    for j in range(partes(l,16,12,6)):
        a = T*j/partes(l,16,12,6)
        b.tube([(r*M.cos(a),1+r*M.sin(a),z) for r,z in [(6.44,12.29),(5.65,13.08),(5.17,15.32),(3.93,17),(2.41,18.18),(.68,18.61)]], .064, latao, 5)
    for x in (-5.8, 5.8):
        p.light((x,-9,8), 'ffe8a9', 13)
    return p


def poronga(l):
    """A giant rubber tapper's headlamp over a public square, on a perforated steel stand."""
    p, b = obra(11, 10, 11.5, 737)
    patamar(p, l, 3, 11, 10)
    n = partes(l)
    for i in range(6):
        a = T*i/6
        x,y = 2.42*M.cos(a), 2.42*M.sin(a)
        b.tube([(x*1.4,y*1.4,.49),(x,y,4.83),(x*.87,y*.87,6)], .16, ferro, 8)
        p.solid(x*1.18, y*1.18, .49, .68,.68,5.5)
    b.revolve([(0,4.95),(2.64,4.95),(2.94,5.25),(2.94,6.84),(2.65,7.14),(1,7.65),(.55,8.32),(0,8.32)], cobre, n, 'z')
    p.solid(0,0,4.94,5,5,3)
    for z in (5.27,6.77):
        anel(b,2.96,.073,(0,0,z),latao,l)
    b.revolve([(0,0),(.68,.3),(.37,1.48),(.09,2.95),(0,2.96)],luz,n,'z',(0,0,8))
    b.revolve([(.78,-.13),(3.17,-.13),(3.3,.14),(.76,.23)], latao,n,'y',(0,1.08,8.15))
    p.light((0,-.74,8.68), 'ffba61', 20)
    return p


def equinocio(l):
    """The sight line runs through the open circle, over a two-tone floor inlay."""
    p,b = obra(15,18,31.9,714)
    patamar(p,l,3,15,18)
    for s in (-1,1):
        x=3.6*s
        b.box((x,0,11), (3.8,3.5,21.04),cal,.12 if l==0 else 0,3,taper=(.66,.6))
        p.solid(x,0,.48,3.23,3,21)
        b.box((x,-1.9,3.74), (2.55,.21,5.6),verde if s<0 else agua)
        b.tube([(s*4.76,-1.81,.65),(s*4.26,-1.13,21.49)],.18,latao,9)
    b.revolve([(3.28,-1.05),(5.3,-1.05),(5.3,1.05),(3.28,1.05),(3.28,-1.05)],cal,partes(l,68,36,24),'y',(0,0,23.62))
    anel(b,3.34,.155,(0,-1.11,23.62),latao,l,'y')
    b.box((0,0,30.09), (1.52,1.66,3.9),cal,.05 if not l else 0,taper=(.12,.2))
    b.box((0,0,.501),(.18,16.3,.01),latao)
    for j in range(24):
        a = j*T/24
        x,z = 4.06*M.cos(a),23.62+4.06*M.sin(a)
        b.tube([(x,-1.06,z),(x*1.17,-1.06,z+(z-23.62)*.17)],.046,latao,5)
        if j%3==0: p.light((x,-1.6,z),'e7fcff',8)
    for j in range(16):
        a = j*T/16
        p.solid(4.33*M.cos(a),0,23.62+4.33*M.sin(a)-.96,2.05,2,1.91)
    p.solid(0,0,28.74,1.32,1.6,3.31)
    return p


def forte_estrela(l):
    """An open bastion. The gun platforms can be reached by the two stone staircases."""
    p,b = obra(51,51,6.85,732)
    def muralha(x,y,w,d):
        for z,h,f,m in ((-.58,5.12,0,arenito),(4.54,.32,.18,base),(4.86,.08,0,cal)):
            bloco(p,(x,y,z),(w+f,d+f,h),m,l,.032)
        # Irregular horizontal joints and a battered darker foot.
        if l==0:
            for j in range(9):
                z=.23+j*.48
                b.box((x,y,z),(w+.012,d+.012,.022),base)
                if w>d:
                    for i in range(-int(w/2)+1,int(w/2),2):
                        b.box((x+i+.85*(j%2)-.4,y,z+.24),(.028,d+.014,.46),base)
                else:
                    for i in range(-int(d/2)+1,int(d/2),2):
                        b.box((x,y+i+.85*(j%2)-.4,z+.24),(w+.014,.028,.46),base)
        bloco(p,(x,y,-.2),(w+.34,d+.34,.91),base,l,.08)
        bloco(p,(x,y,.71),(w+.22,d+.22,.22),Mat('ae8568',.86),l,.048)
    muralha(0,18.7,40,4.5)
    for side in (-1,1):
        muralha(18.7*side,0,4.5,34)
        muralha(11.25*side,-18.7,16.5,4.5)
        for a in (-1,1):
            x,y=19.37*side,19.37*a
            b.box((x,y,2.15), (9,9,5.58),arenito,rot=mv(rz=45)[:3,:3])
            p.solid(x,y,-.64,9,9,5.58,M.pi/4)
            for z,s,h,m in ((.24,9.27,1.12,base),(.9,9.17,.23,cal),(4.67,9.18,.26,base),(4.88,9.24,.13,cal)):
                b.box((x,y,z),(s,s,h),m,rot=mv(rz=45)[:3,:3])
            b.revolve([(0,4.94),(.98,4.94),(.98,6.25),(.82,6.3),(0,6.87)],cal,partes(l,16,10,6),'z',(x,y,0))
            p.solid(x,y,4.94,1.73,1.73,1.8)
            b.box((x,y-1,5.81),(.29,.12,.45), ferro)
            p.light((x,y+1.3,6.4),'ffe092',11)
        for j in range(29):
            bloco(p, (15*side,5.65+j*.38,j*.17), (2.95,.39,.17), base,l,.01)
        for j in range(8):
            x = (4+j*1.45)*side
            b.box((x,-20.96,2.5), (.14,.1,4.68),cobre)
    for i in range(4):
        x = (-10.2,-6,6,10.2)[i]
        b.box((x,-18.92,5.24),(1.2,1.45,.6),madeira)
        b.revolve([(0,-1.38),(.22,-1.38),(.19,-1.08),(.21,.74),(.32,.94),(0,1.11)],ferro,partes(l,16,10,5),'y',(x,-19.66,5.72))
        p.solid(x,-19.61,4.94,1.2,1.85,.97)
    b.box((0,-18.72,4.425), (6.14,4.46,1.03),cal)
    p.solid(0,-18.72,3.91,6.14,4.46,1.03)
    b.tube([(0,15.95,0),(0,15.95,13.9)],.072,prata,8)
    b.box((1.75,15.95,12.71),(3.44,.027,2.18),verde)
    p.h=14
    return p



def caixas_trilhos(l):
    """Three riveted tanks, each with an independent trestle, ladder and safety rail."""
    p,b = obra(38, 11, 20.4, 715)
    for j in (-1,0,1):
        x=12.5*j
        h=12.58 + (.76 if j==0 else 0)
        for i in range(8):
            a=T*i/8
            dx,dy=M.cos(a), M.sin(a)
            xx, yy=x+4.04*dx,4.04*dy
            b.tube([(xx,yy,-.33),(x+3.65*dx,3.65*dy,h)],.182,ferro,8)
            p.solid(xx,yy,-.19,.61,.61,h)
            if l<2:
                for t in (0,1):
                    for s in (-1,1):
                        aa=a+s*T/8
                        b.tube([(xx,yy,h*t/2),(x+3.75*M.cos(aa),3.75*M.sin(aa),h*(t+1)/2)],.055,ferro,5)
        n=partes(l,40,20,10)
        b.revolve([(0,h-1.43),(2.18,h-1.26),(4.38,h-.15),(4.45,h+.44),(4.45,h+5.24),(4.81,h+5.36),(.44,h+6.62),(0,h+6.84)],cobre,n,'z',(x,0,0))
        for i in range(10):
            a=i*T/10
            p.solid(x+2.36*M.cos(a),2.36*M.sin(a),h-.49,4.25,2.82,6.28,a)
        for z in [h/2,h,h+2.61,h+5.24]:
            anel(b,4.52 if z>=h else 3.88,.073,(x,0,z),ferro,l)
        if l<2:
            for s in (-1,1):
                b.tube([(x+s*.31,-4.58,.24),(x+s*.31,-4.58,h+5.82)],.044,ferro,6)
            for k in range(44):
                z=.45+.394*k
                b.tube([(x-.31,-4.58,z),(x+.31,-4.58,z)],.034,prata,6)
        p.light((x,0,h-2),'ffc38c',17)
    return p


def estacao_trilhos(l):
    p,b=obra(46,24,12.4,743)
    patamar(p,l,2,46,24)
    for x in (-17,-8.5,0,8.5,17):
        for s in (-1,1):
            b.revolve([(.43,.31),(.46,.46),(.27,.68),(.17,6.03),(.55,6.37)],verde,partes(l,14,9,6),'z',(x,s*8,0))
            p.solid(x,s*8,.31,.59,.59,6.1)
        if l!=2:
            for k in range(2):
                arco=[(x,-10+i,6.38+(1-((i-10)/10)**2)*(3.4+k*1.62)) for i in range(21)]
                b.tube(arco,.094,verde,7)
                for i in range(2,19,2):
                    b.tube([(x,i-10,6.38),arco[i]],.06,verde,6)
            b.tube([(x,-10,6.38),(x,10,6.38)],.127,verde,7)
    for s in (-1,1):
        for i in range(2):
            y=(8.08+1.97*i)*s
            b.box((0,y,6.37),(42,.31,.48),verde)
        for j in range(8):
            x=-17+j*4.25
            b.tube([(x,8*s,6.37),(x,8*s,5.61)],.07,ferro,6)
            b.revolve([(.53,0),(.48,.13),(.05,.28)],ferro,10,'z',(x,8*s,5.48))
            b.revolve([(0,0),(.49,0),(.49,.06)],luz,10,'z',(x,8*s,5.45))
    for j in range(20):
        y=j-9.5
        z=6.45+(1-(y/10)**2)*5.04
        b.box((0,y,z), (42,1.06*M.sqrt(1+(y*.1008)**2),.142), telha if j not in (9,10) else vidro,
              rot=mv(rx=M.degrees(M.atan(-y*.1008)))[:3,:3])
        p.solid(0,y,z-.12,42,1,.19)
    for s in (-1,1):
        b.revolve([(0,-.09),(1.39,-.09),(1.39,.09),(0,.09)],ferro,partes(l),'x',(21.03*s,0,8.45))
        b.revolve([(0,-.03),(1.24,-.03),(1.24,.03),(0,.03)],alva,partes(l),'x',(21.15*s,0,8.45))
        b.tube([(21.21*s,-.56,8.78),(21.21*s,0,8.45),(21.21*s,.36,9.49)],.053,ferro,6)
        p.light((12*s,0,6),'ffda95',17)
    for s in (-1,1):
        bloco(p,(4*s,0,.33),(16,.15,.096),ferro,l)
    return p


def asas_lavrado(l):
    """A pair of folded macaw wings, their feathers made of painted steel leaves."""
    p,b=obra(38,16,22,751)
    patamar(p,l,4,28,14)
    n=partes(l,12,8,5)
    for s in (-1,1):
        for j in range(10):
            a=j/9
            origem=(s*(.82+a*2.82),-2.7+a*5.4,.62)
            meio=(s*(3.8+a*2.5),-3.5+a*7,9.6)
            ponta=(s*(18.55-a*9.83),-5.67+a*10,13.1+a*8.27)
            pontos=[]
            for k in range(13):
                f=k/12
                pontos.append(tuple((1-f)**2*origem[i]+2*f*(1-f)*meio[i]+f*f*ponta[i] for i in range(3)))
            b.tube(pontos,.53,[verde,agua,agua,folha,folha,latao,latao,cobre,telha,telha][j],n,squash=.48)
            b.tube(pontos,.08,alva,6)
            if j%3==0:
                for k in (0,3,6,9):
                    x,y,z = pontos[k]
                    p.solid(x,y,z,1.48,1.56,pontos[k+3][2]-z)
        p.light((3.6*s,-3.4,3.8),'ffefaf',14)
    return p


def mesa_serra(l):
    """Wind-cut plateau crag. Convex collision segments follow its actual footprint."""
    p,b=obra(74,55,48,760)
    # Two scales of erosion: deep gullies extend down from the crown while
    # the ledges wind round the contour of the rock. At the base, a long
    # shallow scree slope eases the cliff into the surrounding terrain.
    n=partes(l,116,72,44)
    bandas=[(-7,1.08),(1,1.009),(3,.95),(5,.89),(6,.86),(7,.872),
            (10,.866),(13,.839),(16,.82),(19,.806),(22,.785),(23,.79),
            (24,.778),(28,.77),(30,.76),(33,.755),(34,.73),(36,.742),
            (40,.74),(44,.726),(45,.75),(46,.745),(47,.718),(48,.685)]
    if l==2: bandas=bandas[::2]+[bandas[-1]]
    aneis=[]
    for z,r in bandas:
        pontos=[]
        for j in range(n):
            a=T*j/n
            f=r*(1+.066*M.sin(5*a)+.024*M.cos(13*a+z*.12)-
                 .106*max(0,M.sin(7*a+.7*M.cos(3*a)+z*.014))**7+
                 .017*M.sin(23*a+z*.28)+.011*M.sin(31*a-z*.46))
            pontos.append((34*M.cos(a)*f,24*M.sin(a)*f,z+.78*M.cos(a*3)+.37*M.sin(a*7)+.21*M.sin(19*a+z*.45)))
        aneis.append(pontos)
    rocha=[Mat(c,.98) for c in ('6a544b','765c4e','80624e','896b57','936f5a','9f7a61','a87f65','ad8973')]
    musgo=[Mat(c,.97) for c in ('58583b','685d42','747346','78734c','817550')]
    for i in range(len(bandas)-1):
        z=bandas[i][0]
        cores=[]
        for j in range(n):
            a=T*(j+.5)/n
            # Fractures in the rock, lighter on the projecting ledges.
            valor=3+.87*M.sin(a*8+z*.1)+1.3*M.sin(a*21+z*.076)+.71*M.cos(z*2)+.41*M.cos(5*a)
            if z in (7,23,36,45): valor+=1.6
            if z in (5,22,34,44): valor-=1.8
            if z<3 or z>=46 or (z<=7 and M.cos(a*7)>.55):
                cores.append(musgo[min(4,max(0,round(.64*valor)))])
            else:
                cores.append(rocha[min(7,max(0,round(valor)))])
        b.add(aneis[i]+aneis[i+1],[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)],cores)
    # A slightly convex cap, triangulated so that the inlets do not cross.
    b.add(aneis[-1]+[(0,0,48.4)],[(j,(j+1)%n,n) for j in range(n)],musgo[3])
    for i in range(0,len(bandas)-1,5):
        k=min(i+5,len(bandas)-1)
        p.casco(aneis[i][::4]+aneis[k][::4])
    return p


def casa_girassois(l):
    """Arcaded red sandstone façade with a broad glazed inner hall."""
    p,b=obra(55,31,19.5,755)
    patamar(p,l,6,55,31)
    bloco(p,(0,.84,.99),(43.2,18.6,13.1),vidro,l,.18)
    bloco(p,(0,.84,14.04),(49.5,23.4,1.24),arenito,l,.14)
    for s in (-1,1):
        y=.84+s*10.88
        for j in range(9):
            x=(j-4)*5.3
            b.box((x,y,7.53),(.88,1.92,13.12),arenito,.087 if l==0 else 0,2)
            p.solid(x,y,.99,.88,1.92,13.1)
            if j!=8:
                anel(b,2.65,.452,(x+2.65,y+s*.84,10.65),arenito,l,'y',(0,M.pi))
                if l!=2: anel(b,2.65,.405,(x+2.65,y,10.65),arenito,l,'y',(0,M.pi))
        for j in range(17):
            x=(j-8)*2.65
            b.box((x,.84+s*9.34,7.53),(.088,.1,13.1),latao)
        for z in (4.9,9.42):
            b.box((0,.84+s*9.34,z),(43.66,.22,.216),cal)
        for j in (-1,0,1): p.light((j*14,y,10.12),'ffcb74',13)
        bloco(p,(s*23,1,1),(3.5,20.54,14.84),arenito,l,.18)
    bloco(p,(0,0,15.27),(18,12,2.7),telha,l,.13)
    b.revolve([(0,-.17),(1.62,-.17),(1.62,.17),(0,.17)],latao,partes(l),'y',(0,-6.3,17.64))
    return p


def capim_ouro(l):
    """Sun disk woven in floating rings of golden grass."""
    p,b=obra(19,11,17.8,765)
    patamar(p,l,4,16,11)
    for x in (-1.91,1.91):
        b.revolve([(1.13,.61),(.83,.99),(.64,5),(.94,6.4)],cobre,partes(l),'z',(x,0,0))
        p.solid(x,0,.59,1.45,1.45,5.78)
    for i in range(partes(l,12,8,4)):
        anel(b,1.62+i*.195,.086,(0,.1*M.sin(i*1.3),10),latao,l,'y')
    for j in range(partes(l,32,24,16)):
        a=j*T/partes(l,32,24,16)
        b.tube([(r*M.cos(a+d),.16*M.cos(r),10+r*M.sin(a+d)) for r,d in [(2,0),(3.6,.02),(6.6,.105),(7.7,.214)]],.114 if j%2 else .192,latao if j%2 else cobre,partes(l,9,6,4))
    p.solid(0,0,6.6,7.88,.48,7.88)
    p.light((0,-1.1,8.42),'ffdf72',16)
    return p


REG = dict(palacio_borracha=palacio_borracha, poronga=poronga, equinocio=equinocio,
           forte_estrela=forte_estrela, caixas_trilhos=caixas_trilhos, estacao_trilhos=estacao_trilhos,
           asas_lavrado=asas_lavrado, mesa_serra=mesa_serra, casa_girassois=casa_girassois, capim_ouro=capim_ouro)
if __name__ == '__main__':
    arch.run(REG)
