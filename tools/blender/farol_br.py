"""Conjuntos ópticos e grades da frota. Coordenadas em metros na carroceria
de origem, antes do ajuste de bitola, entre-eixos e altura de cada carro.
"""
from copy import copy
from math import cos, sin, pi

import carkit as kit
from carlib import BLACK, BRAKE, CHROME, DARKMET, HEAD, INDL, INDR, PAINT, REV, TAIL, TRIM


# Farol, desenho da grade, número de travessas, lanterna, acabamento.
# Índices do catálogo. O motor agrupa farol, lanterna, ré e piscas por material.
CONJUNTOS = {
    1: ('oval', 'reta', 3, 'caixa', 'borracha'),
    2: ('gota', 'furada', 3, 'pilha', 'milha'),
    3: ('gota', 'asa', 2, 'trio', 'borracha'),
    4: ('cunha', 'rede', 2, 'pilha', 'protetor'),
    5: ('ovo', 'arco', 2, 'caixa', 'borracha'),
    6: ('cunha', 'boca', 5, 'coluna', 'milha'),
    7: ('raio', 'dupla', 2, 'seta', 'cromo'),
    8: ('gota', 'dupla', 1, 'coluna', 'preto'),
    9: ('arco', 'boca', 4, 'caixa', 'milha'),
    10: ('duplo', 'reta', 2, 'dupla', 'preto'),
    11: ('duplo', 'reta', 3, 'caixa', 'protetor'),
    12: ('cunha', 'asa', 1, 'seta', 'cromo'),
    13: ('arco', 'rede', 1, 'seta', 'milha'),
    14: ('raio', 'asa', 2, 'dupla', 'cromo'),
    15: ('oval', 'dupla', 1, 'caixa', 'preto'),
    16: ('bloco', 'dupla', 4, 'pilha', 'cromo'),
    17: ('fita', 'reta', 1, 'gancho', 'luz'),
    18: ('gota', 'arco', 2, 'dupla', 'preto'),
    19: ('duplo', 'reta', 2, 'caixa', 'cromo'),
    20: ('raio', 'boca', 4, 'gancho', 'protetor'),
    21: ('cunha', 'dupla', 2, 'trio', 'milha'),
    22: ('arco', 'asa', 1, 'olho', 'cromo'),
    23: ('fita', 'rede', 2, 'seta', 'preto'),
    24: ('cunha', 'boca', 3, 'dupla', 'protetor'),
    25: ('bloco', 'rede', 2, 'pilha', 'preto'),
    26: ('arco', 'asa', 2, 'coluna', 'cromo'),
    27: ('anel', 'pente', 7, 'cruz', 'protetor'),
    28: ('redondo', 'fechada', 0, 'pilha', 'borracha'),
    29: ('fita', 'rede', 3, 'gancho', 'protetor'),
    30: ('raio', 'pente', 9, 'gancho', 'luz'),
    31: ('caixa', 'arco', 3, 'faixa', 'borracha'),
    32: ('led', 'pente', 7, 'seta', 'cromo'),
    33: ('caixa', 'reta', 4, 'pilha', 'borracha'),
    34: ('bloco', 'furada', 2, 'dupla', 'protetor'),
    35: ('oval', 'asa', 4, 'faixa', 'cromo'),
    36: ('led', 'reta', 3, 'gancho', 'luz'),
    37: ('gota', 'dupla', 2, 'trio', 'protetor'),
    38: ('gota', 'asa', 2, 'coluna', 'preto'),
    39: ('fita', 'boca', 6, 'barra', 'cromo'),
    40: ('oval', 'reta', 3, 'pilha', 'borracha'),
    41: ('led', 'dupla', 3, 'gancho', 'protetor'),
    42: ('duplo', 'arco', 3, 'trio', 'cromo'),
    43: ('bloco', 'boca', 2, 'gancho', 'protetor'),
    44: ('arco', 'rede', 1, 'dupla', 'cromo'),
    45: ('ovo', 'arco', 1, 'trio', 'preto'),
    46: ('raio', 'dupla', 3, 'seta', 'luz'),
    47: ('ovo', 'asa', 2, 'coluna', 'milha'),
    48: ('raio', 'boca', 5, 'seta', 'protetor'),
    49: ('gota', 'arco', 3, 'coluna', 'cromo'),
    50: ('bloco', 'asa', 2, 'caixa', 'preto'),
    51: ('bloco', 'furada', 3, 'cruz', 'protetor'),
    52: ('fita', 'asa', 3, 'gancho', 'cromo'),
    53: ('oval', 'reta', 2, 'caixa', 'milha'),
    54: ('cunha', 'arco', 3, 'coluna', 'cromo'),
    55: ('duplo', 'pente', 9, 'trio', 'protetor'),
    56: ('gota', 'dupla', 3, 'dupla', 'milha'),
    57: ('caixa', 'reta', 4, 'faixa', 'preto'),
    58: ('caixa', 'reta', 5, 'faixa', 'cromo'),
    59: ('caixa', 'reta', 3, 'caixa', 'cromo'),
    60: ('raio', 'asa', 1, 'seta', 'preto'),
    61: ('cunha', 'dupla', 3, 'olho', 'cromo'),
    62: ('arco', 'arco', 1, 'trio', 'milha'),
    63: ('led', 'rede', 2, 'barra', 'luz'),
    64: ('gota', 'arco', 4, 'coluna', 'milha'),
    65: ('fita', 'rede', 3, 'seta', 'cromo'),
    66: ('bloco', 'dupla', 2, 'dupla', 'cromo'),
    67: ('duplo', 'reta', 2, 'seta', 'cromo'),
    68: ('led', 'boca', 5, 'dupla', 'protetor'),
    69: ('raio', 'boca', 3, 'barra', 'cromo'),
    70: ('gota', 'pente', 11, 'coluna', 'preto'),
    71: ('gota', 'dupla', 2, 'dupla', 'milha'),
    72: ('cunha', 'pente', 7, 'seta', 'cromo'),
    73: ('led', 'rede', 3, 'seta', 'protetor'),
    74: ('oval', 'dupla', 2, 'pilha', 'preto'),
    75: ('oval', 'reta', 1, 'coluna', 'preto'),
    76: ('duplo', 'rede', 1, 'olho', 'milha'),
    77: ('ovo', 'arco', 3, 'pilha', 'protetor'),
    78: ('caixa', 'pente', 13, 'faixa', 'preto'),
    79: ('ovo', 'arco', 4, 'pilha', 'borracha'),
    80: ('raio', 'rede', 1, 'garras', 'luz'),
    81: ('fita', 'rede', 4, 'barra', 'protetor'),
    82: ('duplo', 'reta', 3, 'trio', 'preto'),
    83: ('bloco', 'pente', 5, 'pilha', 'cromo'),
    84: ('duplo', 'reta', 3, 'pilha', 'protetor'),
    85: ('anel', 'reta', 3, 'olho', 'cromo'),
    86: ('caixa', 'reta', 2, 'faixa', 'borracha'),
    87: ('arco', 'boca', 4, 'trio', 'milha'),
    88: ('ovo', 'arco', 2, 'pilha', 'milha'),
    89: ('led', 'pente', 11, 'coluna', 'preto'),
    90: ('caixa', 'reta', 5, 'caixa', 'borracha'),
    91: ('caixa', 'reta', 3, 'pilha', 'preto'),
    92: ('ovo', 'arco', 1, 'pilha', 'borracha'),
    93: ('duplo', 'reta', 4, 'dupla', 'cromo'),
    94: ('arco', 'reta', 3, 'pilha', 'preto'),
    95: ('bloco', 'furada', 2, 'pilha', 'protetor'),
    96: ('cunha', 'asa', 3, 'coluna', 'milha'),
    97: ('fita', 'reta', 2, 'barra', 'luz'),
    98: ('caixa', 'reta', 2, 'caixa', 'preto'),
    99: ('caixa', 'dupla', 4, 'caixa', 'cromo'),
    100: ('raio', 'fechada', 0, 'barra', 'luz'),
    101: ('redondo', 'fechada', 0, 'trio', 'cromo'),
    102: ('caixa', 'reta', 5, 'caixa', 'preto'),
    103: ('caixa', 'reta', 6, 'faixa', 'cromo'),
    104: ('caixa', 'reta', 6, 'pilha', 'cromo'),
    105: ('bloco', 'reta', 4, 'caixa', 'cromo'),
    106: ('redondo', 'reta', 4, 'faixa', 'cromo'),
    107: ('caixa', 'pente', 15, 'faixa', 'cromo'),
    108: ('caixa', 'reta', 4, 'caixa', 'borracha'),
    109: ('caixa', 'reta', 3, 'trio', 'milha'),
    110: ('caixa', 'reta', 3, 'faixa', 'borracha'),
}


# Limites das cavidades. Para cada farol há duas alturas na ponta interna e
# duas na externa. A inclinação da linha de cintura é preservada pelo painel.
FAROL = {
    'pipoca':    (.385, .728, .552, .704, .599, .764),
    'hum':       (.393, .626, .556, .687, .565, .697),
    'marujo':    (.419, .818, .515, .624, .581, .709),
    'jangada':   (.536, .864, .775, .887, .804, .925),
    'boiadeiro': (.598, .895, .775, 1.01, .802, 1.002),
    'carreto':   (.582, .895, .648, .901, .702, .952),
    'vendaval':  (.467, .802, .440, .534, .534, .625),
}

LANTERNA = {
    'pipoca':    (.482, .734, .652, .975, .691, .985),
    'hum':       (.550, .727, .554, .881, .560, .884),
    'marujo':    (.382, .814, .691, .860, .675, .844),
    'jangada':   (.381, .844, .885, 1.008, .882, 1.020),
    'boiadeiro': (.798, .918, .736, 1.121, .746, 1.116),
    'carreto':   (.860, .942, .590, 1.035, .602, 1.032),
    'vendaval':  (.310, .839, .698, .813, .695, .803),
}

# Meia largura, centro e meia altura, deixando lugar para o emblema.
GRADE = {
    'pipoca':    (.355, .637, .061),
    'hum':       (.374, .634, .058),
    'marujo':    (.391, .540, .076),
    'jangada':   (.511, .762, .114),
    'boiadeiro': (.563, .872, .135),
    'carreto':   (.550, .712, .108),
    'vendaval':  (.478, .295, .092),
    'joaninha':  (.287, .502, .071),
}


def _painel(limites):
    x0, x1, a, b, c, d = limites

    def ponto(u, v):
        return (x0 + (x1 - x0) * u, (1 - u) * (a + (b - a) * v) + u * (c + (d - c) * v))

    return ponto


def _conjunto(pk, montar, *args, **kwargs):
    # O cortador e o acabamento compartilham o contorno. O acabamento chama
    # o montador padrão com outra disposição dos componentes internos.
    molde = copy(pk)
    molde.montar = lambda c: montar(c, pk, *args, **kwargs)
    return molde


def _farol(limites, modelo, pisca):
    """Todos os desenhos, inclusive os de LED, têm carcaça própria, lente e
    refletores. No Hum o pisca já fica numa peça âmbar separada."""
    p = _painel(limites)
    x0, x1, a, b, c, d = limites
    largura = x1 - x0
    altura = min(b - a, d - c)
    olhos, led, seta = [], [], []

    def olho(u, v, k):
        olhos.append((*p(u, v), min(.064, altura * k, largura * .165)))

    def luz(pontos, r=.006):
        led.append(([p(*q) for q in pontos], r))

    def indicador(pontos, r=.008):
        if pisca:
            seta.append(([p(*q) for q in pontos], r))

    raio = .018
    if modelo in ('caixa', 'bloco'):
        borda = [(0, .05), (.98, .05), (1, .95), (.015, .95)]
        if modelo == 'caixa':
            raio = .009
            olho(.40 if pisca else .50, .5, .37)
            indicador([(.84, .20), (.84, .8), (.91, .8), (.91, .20)], .012)
        else:
            olho(.24, .58, .25)
            olho(.69, .58, .24)
            indicador([(.12, .20), (.88, .20)], .010)
    elif modelo in ('oval', 'ovo', 'redondo', 'anel'):
        raio = .049
        borda = [(.04, .10), (.72, .03), (.99, .24), (.97, .88), (.72, .98), (.01, .91)]
        if modelo in ('anel', 'redondo'):
            # Aro circular em volta do projetor, sem inclinação do capô.
            x, z = p(.48, .50)
            r = min(altura * .47, largura * .37)
            borda = [((x + r * cos(i * pi / 12) - x0) / largura, .5 + r / altura * sin(i * pi / 12)) for i in range(24)]
            olhos.append((x, z, r * .67))
            if modelo == 'anel':
                led.append(([(x + .84 * r * cos(i * pi / 12), z + .84 * r * sin(i * pi / 12)) for i in range(1, 24)], .005))
            indicador([(.48 - .36 * r / largura, .19), (.48 + .36 * r / largura, .19)], .004)
        elif modelo == 'ovo':
            borda = [(.08, .21), (.35, .025), (.74, .025), (.99, .4), (.87, .95), (.54, 1), (.17, .82)]
            olho(.44, .48, .34)
            indicador([(.72, .26), (.83, .45), (.78, .77)], .012)
        else:
            olho(.41, .50, .33)
            indicador([(.74, .22), (.84, .29), (.85, .73)], .011)
    elif modelo == 'gota':
        raio = .042
        borda = [(.08, .09), (.55, .02), (.91, .18), (.99, .92), (.63, .99), (.21, .75), (.02, .43)]
        olho(.47, .47, .35)
        indicador([(.74, .31), (.84, .46), (.85, .81)], .011)
    elif modelo == 'duplo':
        borda = [(.02, .02), (.95, .12), (.995, .94), (.51, .94), (.08, .85)]
        olho(.28, .46, .29)
        olho(.61, .51, .32)
        indicador([(.81, .27), (.89, .72)])
    elif modelo == 'arco':
        raio = .038
        borda = [(.04, .06), (.41, 0), (.86, .18), (1, .94), (.70, .88), (.22, .69), (.03, .41)]
        olho(.43, .40, .26)
        indicador([(.70, .28), (.82, .50), (.87, .76)])
        luz([(.12, .22), (.36, .10), (.68, .20)], .004)
    elif modelo == 'cunha':
        borda = [(0, .16), (.69, .04), (.91, .24), (1, .98), (.45, .78), (.08, .60)]
        olho(.31, .40, .20)
        olho(.61, .46, .26)
        indicador([(.79, .32), (.89, .76)])
    elif modelo == 'raio':
        raio = .013
        borda = [(0, .26), (.58, .03), (.94, .12), (1, .99), (.56, .82), (.05, .73)]
        olho(.48, .46, .23)
        luz([(.09, .34), (.61, .15), (.86, .22), (.91, .79)])
        indicador([(.20, .62), (.81, .78)], .005)
    elif modelo == 'led':
        borda = [(0, .18), (.33, .05), (.93, .05), (.99, .88), (.01, .85)]
        for u in (.28, .54, .78):
            olho(u, .47, .19)
        luz([(.06, .73), (.93, .74), (.87, .17), (.68, .17)])
        indicador([(.10, .24), (.31, .15), (.57, .15)], .005)
    elif modelo == 'fita':
        raio = .012
        borda = [(0, .43), (.22, .22), (.90, .18), (1, .88), (.04, .80)]
        luz([(.075, .57), (.91, .66)], .009)
        luz([(.38, .35), (.83, .33)], .005)
        indicador([(.13, .42), (.31, .33)], .0045)
    else:
        raise ValueError(modelo)
    pk = kit.Pocket([p(*q) for q in borda], -1, raio, .062, True, far=HEAD)
    return _conjunto(pk, kit.lamp_head, olhos, led, seta)


def _lanterna(limites, modelo):
    """Os blocos de refletores usam células facetadas. As assinaturas finas
    são tubos contínuos atrás do vidro e seguem a curvatura da tampa."""
    x0, x1, a, b, c, d = limites
    larga = (x1 - x0) > (b - a)
    if modelo in ('pilha', 'coluna') and not larga:
        x0 += (x1 - x0) * (.42 if modelo == 'coluna' else .23)
    if modelo in ('faixa', 'barra'):
        a += (b - a) * .27
        c += (d - c) * .27
    p = _painel((x0, x1, a, b, c, d))
    nx, ny = max(3, round((x1 - x0) * 36)), max(3, round((b - a) * 36))
    blocos, tubos = [], []
    seta = (INDL, INDR)

    def bloco(u, v, w, h, mat):
        cantos = [p(u, v), p(w, v), p(w, h), p(u, h)]
        blocos.append((cantos, max(1, round((w - u) * nx)), max(1, round((h - v) * ny)), mat))

    def linha(pontos, mat=TAIL, raio=.007):
        tubos.append(([p(*q) for q in pontos], raio, mat))

    raio = .014
    borda = [(0, .03), (.99, .01), (1, .98), (.02, .99)]
    if modelo == 'pilha':
        bloco(.10, .08, .90, .24, TAIL)
        bloco(.10, .27, .90, .43, REV)
        bloco(.10, .46, .90, .62, seta)
        bloco(.10, .65, .90, .92, TAIL)
    elif modelo == 'coluna':
        borda = [(.06, 0), (.99, .12), (.95, 1), (.25, .96), (.03, .56)]
        bloco(.18, .13, .86, .27, REV)
        bloco(.18, .30, .86, .48, seta)
        bloco(.29, .51, .86, .91, TAIL)
        linha([(.15, .11), (.12, .46), (.31, .91)], TAIL, .005)
    elif modelo == 'trio':
        raio = .034
        borda = [(0, .08), (.92, .02), (1, .50), (.92, .95), (.17, 1), (.015, .68)]
        bloco(.15, .13, .84, .37, REV)
        bloco(.15, .40, .88, .59, seta)
        bloco(.20, .62, .83, .88, TAIL)
    elif modelo == 'caixa':
        raio = .009
        bloco(.08, .10, .92, .45, TAIL)
        bloco(.09, .49, .34, .89, REV)
        bloco(.38, .49, .66, .89, BRAKE)
        bloco(.70, .49, .92, .89, seta)
    elif modelo == 'faixa':
        bloco(.08, .13, .27, .86, REV)
        bloco(.30, .13, .71, .86, TAIL)
        bloco(.74, .13, .91, .86, seta)
        linha([(.09, .47), (.90, .47)], BLACK, .003)
    elif modelo == 'olho':
        raio = .035
        for u in (.30, .70):
            linha([(u + .17 * cos(t * pi / 12), .60 + .275 * sin(t * pi / 12)) for t in range(25)])
        bloco(.14, .13, .45, .24, REV)
        bloco(.55, .13, .87, .24, seta)
    elif modelo == 'dupla':
        borda = [(.02, .26), (.15, .03), (.96, .06), (1, .9), (.11, .98)]
        bloco(.18, .15, .46, .35, REV)
        bloco(.50, .15, .88, .35, seta)
        bloco(.14, .40, .89, .59, TAIL)
        bloco(.18, .64, .89, .83, TAIL)
    elif modelo == 'cruz':
        raio = .041
        bloco(.17, .13, .45, .31, REV)
        bloco(.55, .13, .84, .31, seta)
        linha([(.19, .38), (.80, .84)], BRAKE, .010)
        linha([(.19, .84), (.80, .38)], TAIL, .010)
        linha([(.12, .35), (.12, .85), (.88, .85), (.88, .35)], TAIL)
    elif modelo == 'gancho':
        borda = [(0, .50), (.33, .10), (.97, .04), (1, .97), (.04, .92)]
        linha([(.12, .76), (.87, .80), (.85, .22), (.39, .25)], TAIL, .009)
        linha([(.26, .49), (.48, .48)], REV, .006)
        linha([(.53, .48), (.74, .48)], seta, .006)
    elif modelo == 'seta':
        borda = [(0, .64), (.54, .04), (.97, .06), (1, .86), (.81, 1), (.14, .89)]
        linha([(.86, .21), (.60, .21), (.14, .64), (.83, .84), (.91, .70)], TAIL, .009)
        linha([(.40, .58), (.59, .58)], REV, .005)
        linha([(.64, .58), (.87, .58)], seta, .006)
    elif modelo == 'barra':
        linha([(.06, .72), (.84, .72), (.92, .43)], TAIL, .009)
        linha([(.11, .55), (.79, .55)], BRAKE, .004)
        bloco(.12, .14, .44, .38, REV)
        bloco(.49, .14, .82, .38, seta)
    elif modelo == 'garras':
        for u in (.16, .42, .68):
            linha([(u, .82), (u + .17, .70), (u + .11, .33)], TAIL, .011)
        bloco(.10, .10, .41, .24, REV)
        bloco(.46, .10, .85, .24, seta)
    else:
        raise ValueError(modelo)
    pk = kit.Pocket([p(*q) for q in borda], 1, raio, .036, True, far=TAIL)
    return _conjunto(pk, kit.lamp_tail, blocos, tubos)


def _grade(limites, modelo, n, acabamento):
    """A seção e o passo das travessas acompanham a altura da abertura."""
    w, z, h = limites
    metal = CHROME if acabamento == 'cromo' else DARKMET
    moldura = BLACK
    rede = .0
    raio = .017
    modo = 'h'
    if modelo == 'fechada':
        # O nariz do elétrico e do clássico de motor traseiro é liso.
        return _Fechada()
    if modelo == 'reta':
        raio = .009
        h *= .84
        borda = [(-.97, -1), (.97, -1), (1, 1), (-1, 1)]
        moldura = metal
    elif modelo == 'asa':
        borda = [(-.50, -.85), (0, -1), (.50, -.85), (1, .9), (-1, .9)]
        moldura = CHROME
    elif modelo == 'arco':
        w *= .85
        h *= .82
        raio = .057
        borda = [(-.6, -.85), (0, -1), (.6, -.85), (1, .10), (.93, .82), (0, 1), (-.93, .82), (-1, .10)]
    elif modelo in ('rede', 'boca'):
        rede = .033 if modelo == 'rede' else .049
        extremidade = .90 if modelo == 'rede' else .73
        borda = [(-extremidade, -1), (extremidade, -1), (1, .55), (.91, 1), (-.91, 1), (-1, .55)]
        moldura = CHROME if modelo == 'boca' else BLACK
    elif modelo == 'dupla':
        borda = [(-.78, -1), (.78, -1), (1, .12), (.99, 1), (-.99, 1), (-1, .12)]
        rede = .041
        moldura = metal
    elif modelo in ('furada', 'pente'):
        borda = [(-.92, -1), (.92, -1), (1, .05), (.96, 1), (-.96, 1), (-1, .05)]
        raio = .028
        if modelo == 'furada':
            modo, n, rede = 'v', n * 3, .054
        else:
            modo, metal = 'v', CHROME
    else:
        raise ValueError(modelo)
    pk = kit.Pocket([(x * w, z + y * h) for x, y in borda], -1, raio, .043, mat=TRIM, far=TRIM)
    r = min(.009, h * .66 / (n + 1)) if modo == 'h' else .010
    return _conjunto(pk, kit.grille, n, r, metal, modo, moldura, rede, sq=1.42, fr=.005)


class _Fechada:
    far = None

    def cut(self, c, g):
        pass

    def montar(self, c):
        pass


# Altura de encontro dos dois para-choques e distância até a ponta da faixa.
FRISOS = {
    'pipoca':    (.501, .457, .762),
    'hum':       (.437, .446, .720),
    'marujo':    (.429, .497, .813),
    'jangada':   (.533, .567, .855),
    'boiadeiro': (.690, .672, .867),
    'carreto':   (.552, .502, .939),
    'vendaval':  (.182, .447, .785),
    'trovao':    (.519, .551, .850),
}


def _acabamento(c, base, estilo, grade):
    if c.lod == 2:
        return
    if base not in FRISOS:
        return
    frente, tras, ponta = FRISOS[base]
    n, m = (5, 7) if c.lod else (8, 13)
    if grade == 'dupla' and base in GRADE and base != 'boiadeiro':
        w, z, h = GRADE[base]
        kit.strip(c, [(-w, z), (w, z)], min(.012, .15 * h), PAINT, -1, .003, n, 2 * m, 1.35)

    if estilo == 'luz' and base in GRADE:
        w, z, h = GRADE[base]
        for lado in (1, -1):
            kit.strip(c, [(lado * .060, z + .55 * h), (lado * w * .92, z + .6 * h)],
                      .0055, HEAD, -1, -.003, n, m)
    if estilo == 'milha':
        if base in ('pipoca', 'jangada', 'carreto'):
            kit.round_lamp(c, ponta * .79, frente - (.21 if base == 'pipoca' else .108),
                           .038, -1, HEAD, ring=DARKMET)
        elif base == 'marujo':
            c.sp['pockets']['fog'].rim(c, .006, CHROME, .003, n=n)
        elif base == 'hum':
            for lado in (1, -1):
                x, y = lado * .487, c.y(0)
                c.D.box((x, y - .056, .385), (.170, .032, .090), BLACK, .014, 2)
                c.D.box((x, y - .070, .385), (.145, .018, .067), HEAD, .011, 2)
    material = {'borracha': BLACK, 'cromo': CHROME, 'preto': TRIM,
                'protetor': DARKMET}.get(estilo)
    if material:
        raio = {'borracha': .024, 'protetor': .018, 'cromo': .006, 'preto': .011}[estilo]
        for sinal, z in ((-1, frente), (1, tras)):
            for lado in (1, -1):
                trilha = [(lado * ponta * t, z + (.017 * t**3 if estilo == 'protetor' else 0))
                          for t in (.35, .66, .90, 1)]
                kit.strip(c, trilha, raio, material, sinal, -.051 if base == 'hum' else -.002,
                          n, m, .70)
    if estilo == 'protetor' and base in ('jangada', 'boiadeiro') and not c.lod:
        # Faixas refletoras nos cantos da traseira, com moldura de borracha.
        for lado in (1, -1):
            kit.strip(c, [(lado * .62, tras), (lado * .75, tras)], .009, TAIL, 1, -.021, n, m)


def preparar(numero, s):
    farol, grade, barras, lanterna, estilo = CONJUNTOS[numero]
    base = s['base']
    pecas = s['pockets']
    if base in FAROL:
        pecas['head'] = _farol(FAROL[base], farol, 'turn' not in pecas)
        pecas['tail'] = _lanterna(LANTERNA[base], lanterna)
    if base == 'joaninha':
        # No Cascudo a entrada de ar vai para a tampa do motor traseiro.
        tomada = kit.Pocket([(.227, .548), (.355, .548), (.355, .69), (.227, .69)],
                            1, .012, .025, True, mat=TRIM, far=TRIM)
        pecas['grille'] = _conjunto(tomada, kit.grille, 5, .006, PAINT, 'v', d=.006)
    elif base in GRADE:
        nome = 'mouth' if base == 'vendaval' else 'grille'
        pecas[nome] = _grade(GRADE[base], grade, barras, estilo)
    montar_base = s['details']

    def detalhes(c):
        montar_base(c)
        _acabamento(c, base, estilo, grade)

    s['details'] = detalhes
    return s
