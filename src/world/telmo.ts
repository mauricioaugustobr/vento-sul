// Bairros de São Telmo que ficam do outro lado do aeroclube e da serra.
// Cada eixo urbano continua por uma estrada. O anel permite evitar os centros.
import type { V2 } from '../core/math.ts';
import type { Zone } from './layout.ts';
import type { Hill, Rio, RoadDef, Zona } from './map.ts';

export const BAIRROS_NOVOS: Zona[] = [
  { nome: 'Alto do Café', x: -1300, z: -1460, hx: 255, hz: 245 },
  { nome: 'Jardim das Oficinas', x: -320, z: -1580, hx: 275, hz: 240 },
  { nome: 'São Bento', x: 600, z: -1500, hx: 265, hz: 250 },
  { nome: 'Praia do Coral', x: 1510, z: -1180, hx: 245, hz: 240 },
  { nome: 'Vila das Pedras', x: -1630, z: -550, hx: 260, hz: 255 },
  { nome: 'Boa Vista', x: -1620, z: 350, hx: 255, hz: 275 },
  { nome: 'Vale do Cedro', x: -1520, z: 1320, hx: 260, hz: 245 },
  { nome: 'Pontal da Lua', x: -640, z: 1640, hx: 270, hz: 240 },
];

export function bairroNovo(x: number, z: number): string | undefined {
  if (z >= -1100 && x >= -1240 && z <= 1220 && x <= 960) return;
  for (const b of BAIRROS_NOVOS) if (Math.abs(x - b.x) < b.hx && Math.abs(z - b.z) < b.hz) return b.nome;
  if (z < -1100) return x < -780 ? 'Serra do Café' : x > 1040 ? 'Costa do Coral' : 'Chapada do Norte';
  if (z > 1220) return x < -1070 ? 'Serra do Cedro' : x < -210 ? 'Restinga da Lua' : 'Ponta da Baleia';
  if (x < -1240) return z < -85 ? 'Pedra Branca' : 'Vale das Garças';
  if (x > 960 && z < -580) return 'Costa do Coral';
}

export const POVO_NOVO = {
  'Alto do Café': 'velha', 'Jardim das Oficinas': 'vila', 'São Bento': 'centro', 'Praia do Coral': 'orla',
  'Vila das Pedras': 'morro', 'Boa Vista': 'vila', 'Vale do Cedro': 'vila', 'Pontal da Lua': 'orla',
};

export function quadraTelmo(x: number, z: number): Zone {
  switch (bairroNovo(x, z)) {
    case 'Alto do Café': return x < -1300 ? 'velha' : 'vila';
    case 'Jardim das Oficinas': return z < -1580 ? 'sope' : 'vila';
    case 'São Bento': return Math.abs(z + 1500) < 100 ? 'centro' : 'vila';
    case 'Praia do Coral': return x > 1510 ? 'orla' : 'marina';
    case 'Vila das Pedras': return x < -1630 ? 'vila' : 'sope';
    case 'Boa Vista': return x < -1620 ? 'vila' : 'centro';
    case 'Vale do Cedro': return z < 1320 ? 'vila' : 'velha';
    case 'Pontal da Lua': return z < 1640 ? 'orla' : 'marina';
  }
  return z > 245 && x < 385 ? 'velha' : z > 245 ? 'marina' : x > 695 ? 'orla' : z < -310 ? 'vila' : x < 150 ? 'sope' : 'centro';
}

export const COSTA_NORTE: [number, number, number][] = [
  [-1630, -1810, 1], [-1360, -1880, 1], [-940, -1870, 1], [-630, -1950, 0], [-300, -2040, 0], [80, -2000, 1],
  [325, -1930, 1], [700, -1890, 1], [980, -1810, 1], [1360, -1690, 0], [1650, -1610, 0], [1830, -1470, 0],
  [1890, -1280, 0], [1870, -1080, 0], [1780, -920, 0], [1590, -810, 0], [1430, -815, 1], [1280, -810, 1],
  [1080, -726, 0], [910, -632, 0], [838, -582, 0], [815, -535, 0],
];
export const COSTA_SUL: [number, number, number][] = [
  [-920, 1100, 1], [-1050, 1180, 1], [-1000, 1290, 3], [-812, 1320, 0], [-610, 1280, 0], [-423, 1270, 0],
  [-280, 1380, 0], [-80, 1450, 0], [208, 1430, 0], [470, 1390, 1], [640, 1520, 1], [680, 1720, 1], [564, 1890, 1],
  [266, 1980, 1], [-64, 1980, 0], [-490, 2040, 0], [-760, 2060, 1], [-1060, 2000, 1], [-1330, 1930, 1],
  [-1540, 1810, 1], [-1810, 1640, 1], [-1960, 1460, 1], [-1960, 1190, 1], [-1990, 980, 1], [-2060, 760, 0],
  [-2100, 500, 0], [-2050, 240, 0], [-2080, -110, 1], [-2120, -520, 1], [-2050, -870, 1],
  [-1980, -1130, 1], [-1920, -1420, 1], [-1830, -1630, 1],
];

export const RELEVO_NOVO: Hill[] = [
  { x: -1595, z: -1150, r: 230, h: 52, az: .82 }, { x: -875, z: -1380, r: 235, h: 63, az: 1.36 },
  { x: 136, z: -1660, r: 250, h: 32, ax: .78 }, { x: 1030, z: -1290, r: 216, h: 47 },
  { x: -1780, z: -116, r: 200, h: 45 }, { x: -1255, z: -210, r: 190, h: 56, az: 1.2 },
  { x: -1290, z: 24, r: 177, h: 35, az: 1.2 },
  // As duas selas da serra encontram o perfil da Estrada do Mirante.
  // Sem elas, a rampa de um acesso chegava a levantar a BR-101 em 21 m.
  { x: -940, z: -522, r: 178, h: -49 }, { x: -1015, z: 293, r: 173, h: -45 },
  { x: -1670, z: 830, r: 220, h: 37, ax: .84 }, { x: -1915, z: 1060, r: 185, h: 49 },
  { x: -1100, z: 1645, r: 195, h: 42, az: 1.32 }, { x: 365, z: 1630, r: 152, h: 57 },
];
export const LAGOA: Rio = { k: 3, p: [[-1310, 574], [-1220, 529], [-1150, 583], [-1148, 708], [-1182, 757], [-1270, 792], [-1320, 746], [-1344, 676]] };

// Os bairros assentam em terraços de alturas diferentes, com transição
// gradual para as estradas de serra. A cabeceira leste fica desimpedida.
export const TERRACOS: [number, number, number, number, number, number][] = BAIRROS_NOVOS.map(
  ({ x, z, hx, hz }, i) => [x - hx + 25, z - hz + 25, x + hx - 25, z + hz - 25, [32, 14, 10, 5.4, 24, 17, 22, 8][i], 123],
);

export const NOVAS_VIAS: RoadDef[] = [];
function via(n: string, c: string, p: V2[], curve = false) { NOVAS_VIAS.push({ n, c, p, curve }); }

// Os eixos podem se inclinar e abrir em leque. Cada travessa passa pelo
// mesmo ponto da rua transversal, inclusive em esquinas fora da malha reta.
function vila(id: number, passoX: number, passoZ: number, giro: number, leque: number,
  ruas: string[], travessas: string[], corte?: string) {
  const { x, z } = BAIRROS_NOVOS[id];
  const ponto = (i: number, j: number): V2 =>
    [x + passoX * i - giro * j + leque * i * j, z + passoZ * j + giro * i + leque * (i * i - Math.abs(j))];
  const ordens = [-2, -1, 0, 1, 2];
  for (const i of ordens) {
    const categoria = i === 0 ? 'av' : id === 0 && i === -1 ? 'pedra' : 'rua';
    via(ruas[i + 2], categoria, ordens.map(j => ponto(i, j)));
    via(travessas[i + 2], i === 0 ? 'av' : 'rua', ordens.map(j => ponto(j, i)));
  }
  if (corte) via(corte, 'pedra', [ponto(-2, 2), ponto(-1, 1)]);
  return { norte: ponto(0, -2), sul: ponto(0, 2), leste: ponto(2, 0), oeste: ponto(-2, 0) };
}

const cafe = vila(0, 83, 75, -13, 1.5,
  ['Rua do Engenho', 'Ladeira do Pilão', 'Av. dos Tropeiros', 'Rua do Torrador', 'Rua das Tulhas'],
  ['Rua da Moenda', 'Rua do Terreiro', 'Av. do Café', 'Rua do Armazém', 'Rua dos Colonos'], 'Beco da Peneira');
const oficinas = vila(1, 104, 78, 5, -2,
  ['Rua do Mecânico', 'Rua da Chave', 'Av. das Oficinas', 'Rua da Retífica', 'Rua do Torno'],
  ['Rua do Cobre', 'Rua do Eixo', 'Av. do Trabalho', 'Rua da Fundição', 'Rua da Garagem']);
const bento = vila(2, 95, 87, 0, 1,
  ['Rua dos Escrivães', 'Rua da Abadia', 'Av. São Bento', 'Rua das Letras', 'Rua das Bandeiras'],
  ['Rua da Escola', 'Rua dos Arcos', 'Av. da República', 'Rua do Fórum', 'Rua da Biblioteca'], 'Travessa do Bispo');
const coral = vila(3, 81, 77, 16, 3,
  ['Rua das Águas', 'Rua dos Búzios', 'Av. do Coral', 'Rua das Estrelas', 'Rua da Enseada'],
  ['Rua das Piscinas', 'Rua das Jangadas', 'Av. da Brisa', 'Rua do Mergulho', 'Rua das Algas']);
const pedras = vila(4, 79, 86, -9, -3,
  ['Rua do Granito', 'Rua dos Oleiros', 'Av. da Pedreira', 'Rua da Figueira', 'Rua dos Cristais'],
  ['Rua da Bica', 'Rua do Cascalho', 'Av. da Cantaria', 'Rua da Argila', 'Rua das Pedras'], 'Beco do Quartzo');
const vista = vila(5, 86, 96, 9, 5,
  ['Rua da Vigia', 'Rua dos Pinheiros', 'Av. Boa Vista', 'Rua do Bambu', 'Rua das Garças'],
  ['Rua do Lago', 'Rua do Campo', 'Av. da Colina', 'Rua do Pomar', 'Rua do Bosque']);
const cedro = vila(6, 90, 76, 13, -4,
  ['Rua do Ipê', 'Rua das Aroeiras', 'Av. do Cedro', 'Rua dos Sabiás', 'Rua do Horto'],
  ['Rua das Hortênsias', 'Rua da Serraria', 'Av. das Araucárias', 'Rua das Hortas', 'Rua das Acácias'], 'Travessa das Folhas');
const lua = vila(7, 99, 77, -5, -3,
  ['Rua das Velas', 'Rua do Boto', 'Av. da Lua', 'Rua do Arpoador', 'Rua da Mareta'],
  ['Rua da Restinga', 'Rua da Prainha', 'Av. do Pontal', 'Rua dos Barcos', 'Rua da Baleia']);

// Contorno externo. Os acessos encontram a pista fora das curvas apertadas.
via('Rodovia do Litoral Norte', 'rod', [coral.leste, [1770, -1195], [1774, -1320], [1690, -1430], [1520, -1480],
  [1210, -1610], [920, -1690], [600, -1800], [210, -1850], [-352, -1870], [-709, -1810], [-1350, -1750], [-1590, -1680], [-1760, -1480]], true);
via('Rodovia Transversal', 'rod', [[-1760, -1480], [-1810, -1220], [-1930, -880], [-1970, -550], [-1920, -90],
  [-1930, 305], [-1900, 720], [-1810, 1090], [-1820, 1270], [-1750, 1450], [-1580, 1600], [-1130, 1830], [-620, 1920]], true);
via('Estrada da Baleia', 'est', [[-620, 1920], [-100, 1840], [205, 1860], [482, 1800], [542, 1640], [411, 1510],
  [192, 1530], [-66, 1560], lua.leste], true);
via('Estrada do Pomar', 'est', [cafe.norte, [-1350, -1750]]);
via('Acesso das Tulhas', 'rod', [cafe.oeste, [-1760, -1480]]);
via('Via dos Caminhoneiros', 'rod', [oficinas.norte, [-352, -1870]]);
via('Estrada do Mosteiro', 'est', [bento.norte, [600, -1800]]);
via('Acesso das Piscinas', 'est', [coral.norte, [1520, -1480]]);
via('Acesso da Pedreira', 'rod', [pedras.oeste, [-1970, -550]]);
via('Estrada da Vigia', 'est', [vista.oeste, [-1930, 305]]);
via('Acesso da Serraria', 'est', [cedro.oeste, [-1820, 1270]]);
via('Estrada das Acácias', 'est', [cedro.sul, [-1580, 1600]]);
via('Estrada dos Barcos', 'est', [lua.sul, [-620, 1920]]);

// Travessias entre bairros, mais curtas do que o contorno e com saídas para
// a antiga BR-101 dos dois lados da pista, pela serra e pela Ponta do Farol.
via('Rodovia dos Colonos', 'rod', [cafe.leste, [-988, -1525], [-805, -1640], [-683, -1632], oficinas.oeste], true);
via('Rodovia da Chapada', 'rod', [oficinas.leste, [60, -1540], [210, -1470], bento.oeste], true);
via('Rodovia das Falésias', 'rod', [bento.leste, [958, -1490], [1110, -1435], [1220, -1300], coral.oeste], true);
via('Rodovia do Coral', 'rod', [[780, -600], [830, -625], [915, -677], [1020, -780], [1110, -875],
  [1150, -1020], [1210, -1155], coral.oeste], true);
via('Estrada dos Recifes', 'est', [[1110, -875], [1290, -907], [1420, -950], coral.sul], true);
via('Estrada da Meia-Lua', 'est', [coral.sul, [1530, -928], [1650, -954], [1740, -1040], coral.leste], true);
via('Rodovia do Aeródromo', 'rod', [[-280, -636], [-335, -787], [-360, -980], [-339, -1150], oficinas.sul], true);
via('Perimetral dos Ventos', 'rod', [[-610, -848], [-498, -977], [-453, -1120], [-339, -1150], [-136, -1140], [120, -1110], [340, -1110],
  [610, -1106], [920, -1040], [1110, -875]], true);
via('Estrada da Abadia', 'est', [bento.sul, [610, -1106]]);
via('Rodovia do Café', 'rod', [[-650, -520], [-691, -676], [-610, -848], [-780, -1090], [-1030, -1130],
  [-1190, -1172], cafe.sul], true);
via('Rodovia das Pedras', 'rod', [pedras.norte, [-1640, -923], [-1500, -1010], [-1330, -1090], [-1190, -1172]], true);
via('Rodovia das Garças', 'rod', [pedras.sul, [-1540, -196], [-1540, -56], vista.norte], true);
via('Rodovia do Vale', 'rod', [vista.sul, [-1550, 695], [-1440, 846], [-1470, 1020], cedro.norte], true);
via('Rodovia do Pontal', 'rod', [cedro.leste, [-1200, 1400], [-1090, 1426], [-962, 1584], lua.oeste], true);
via('Estrada da Restinga', 'est', [[-1090, 1426], [-978, 1356], [-845, 1400], [-715, 1410], lua.norte], true);

// A ligação por dentro do vale acompanha a lagoa. A ponte de ferro evita
// a volta pela estrada de terra de baixo e pela serra de cima.
via('Estrada dos Oleiros', 'est', [pedras.leste, [-1275, -647], [-1160, -685], [-1010, -640], [-930, -500]], true);
via('Estrada das Nascentes', 'est', [vista.leste, [-1310, 379], [-1184, 316], [-1080, 333], [-1000, 280]], true);
via('Estrada do Remanso', 'est', [[-1550, 695], [-1390, 659]]);
NOVAS_VIAS.push({ n: 'Ponte das Garças', c: 'est', p: [[-1390, 659], [-1090, 659]], bridge: 'ferro' });
via('Estrada das Redes', 'est', [[-1090, 659], [-938, 670], [-824, 638], [-742, 600]], true);
via('Estrada do Cedro', 'est', [[-830, 818], [-930, 773], [-1070, 861], [-1190, 1010], [-1144, 1230], cedro.leste], true);

// Atalhos rurais e acesso às praias, sem cortar quarteirões ou a pista.
via('Caminho do Quartzo', 'terra', [[-1930, -880], [-1780, -935], [-1640, -923], [-1410, -825], [-1275, -647]], true);
via('Trilha das Fontes', 'terra', [[-1540, -56], [-1445, 62], [-1340, 155], [-1250, 87],
  [-1320, -64], [-1280, -155], [-1150, -130], [-1035, -40]], true);
via('Caminho do Açude', 'terra', [[-1440, 846], [-1302, 897], [-1165, 847], [-1090, 659]], true);
via('Estrada do Capinzal', 'terra', [[-1900, 720], [-1756, 740], [-1550, 695]], true);
via('Caminho das Candeias', 'terra', [[-780, -1090], [-562, -1272], [-683, -1632]], true);
via('Caminho da Pedreira Velha', 'terra', [[210, -1470], [260, -1340], [335, -1230], [340, -1110]], true);
via('Estrada do Sabiá', 'terra', [[-100, 1840], [-52, 1715], [95, 1660], [192, 1530]], true);
via('Estrada do Campanário', 'est', [[210, -1850], [25, -1670], [60, -1540]], true);
via('Travessia do Mercado', 'rua', [[160, -600], [150, -664]]);
via('Acesso das Dunas', 'rua', [[610, -600], [600, -668]]);

const nomesNovos = new Set(NOVAS_VIAS.map(v => v.n));
export const viaNova = (nome: string): boolean => nomesNovos.has(nome);
