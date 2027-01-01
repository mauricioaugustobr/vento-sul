// Escolhas de motorização para os carros do jogo. As rotações e as
// ressonâncias são ajustes de jogo, não medições de motores de fábrica.
import { ESPORTIVOS } from '../physics/esportivos.ts';

/** Cadência de referência da textura do coletor, em combustões por segundo. */
export const PULSOS_POR_SEGUNDO = 144;

type Familia = 'aspirado' | 'multivalvulas' | 'turbo' | 'diesel' | 'turbodiesel' | 'boxer' | 'carburado' | 'eletrico';
export interface MotorBR {
  familia: Familia; litros: number; cyl: number; idle: number; red: number;
  /** Ressonâncias do escapamento e da caixa de ar (Hz). */ tubo: number; caixa: number;
  /** Irregularidade entre cilindros. */ aspereza: number;
  /** Brilho das pulsações. */ tone: number;
  /** Relação de giros do segundo rotor na síntese de um elétrico de dois motores. */
  rotor2?: number;
  /** Ordem de chegada aos dois coletores de escape. */
  bancadas?: 'alternadas' | 'cruzadas';
}

/** Mesmas notas de rotação na síntese e na reprodução. O elétrico não tem lenta. */
export function giros(m: Pick<MotorBR, 'idle' | 'red'>): [number, number, number] {
  const lo = m.idle > 0 ? m.idle * 1.12 : m.red * .105, hi = m.red * .86;
  return [lo, Math.sqrt(lo * hi) * 1.06, hi];
}

export const temTurbo = (m: MotorBR) => m.familia === 'turbo' || m.familia === 'turbodiesel';

function perfil(familia: Familia, litros: number, cyl: number, idle: number, red: number,
                tubo: number, caixa: number, aspereza: number, tone: number): MotorBR {
  return { familia, litros, cyl, idle, red, tubo, caixa, aspereza, tone };
}

// As versões da mesma família compartilham o ciclo de combustão, mas mudam
// o comprimento do escape, a admissão e o equilíbrio entre os cilindros.
export const MOTORES: Record<string, MotorBR> = {
  br001: perfil('aspirado',      1.6, 4, 870, 6200,  93,  462, .46, 1.08), // Gol
  br002: perfil('aspirado',      1.0, 4, 890, 6400, 119,  604, .54, 1.19), // Uno
  br003: perfil('multivalvulas', 1.6, 4, 860, 6800, 100,  716, .42, 1.14), // Palio
  br004: perfil('aspirado',      1.4, 4, 840, 6300,  87,  505, .35, 1.04), // Strada
  br005: perfil('aspirado',      1.0, 4, 900, 6300, 126,  658, .44, 1.23), // Corsa
  br006: perfil('multivalvulas', 1.6, 4, 790, 6800, 108,  784, .28, 1.17), // Fiesta
  br007: perfil('turbo',         1.0, 3, 820, 6200,  94,  613, .35, 1.13), // Onix
  br008: perfil('aspirado',      1.0, 4, 880, 6500, 122,  740, .48, 1.27), // Celta
  br009: perfil('multivalvulas', 1.5, 3, 850, 6700, 103,  862, .45, 1.18), // Ka
  br010: perfil('aspirado',      1.6, 4, 800, 6300, 101,  480, .34, 1.02), // Fox
  br011: perfil('aspirado',      1.6, 4, 810, 6300,  86,  456, .38,  .98), // Saveiro
  br012: perfil('aspirado',      1.4, 4, 850, 6400,  95,  547, .31, 1.08), // Siena
  br013: perfil('multivalvulas', 1.0, 3, 865, 6700, 118,  836, .43, 1.26), // HB20
  br014: perfil('multivalvulas', 2.0, 4, 720, 6400,  75,  537, .13,  .87), // Corolla
  br015: perfil('aspirado',      1.0, 4, 865, 6400, 108,  652, .42, 1.14), // Classic
  br016: perfil('turbodiesel',   2.8, 4, 765, 4400,  66,  383, .60,  .68), // S10
  br017: perfil('turbo',         1.0, 3, 795, 6300, 101,  698, .31, 1.17), // Polo
  br018: perfil('aspirado',      1.6, 4, 820, 6100,  96,  424, .39, 1.07), // Sandero
  br019: perfil('aspirado',      1.6, 4, 810, 6250,  88,  532, .31,  .97), // Voyage
  br020: perfil('turbodiesel',   2.8, 4, 720, 4200,  58,  317, .44,  .63), // Hilux
  br021: perfil('aspirado',      1.4, 4, 830, 6400,  93,  619, .32, 1.11), // Prisma
  br022: perfil('multivalvulas', 1.8, 4, 770, 6900,  82,  932, .23, 1.16), // Civic
  br023: perfil('aspirado',      1.3, 4, 800, 6400, 106,  560, .23, 1.07), // Argo
  br024: perfil('multivalvulas', 2.0, 4, 780, 6600,  80,  644, .30,  .98), // EcoSport
  br025: perfil('aspirado',      1.0, 4, 875, 6500, 131,  649, .37, 1.24), // Mobi
  br026: perfil('multivalvulas', 1.5, 4, 760, 6800,  97,  876, .19, 1.12), // Fit
  br027: perfil('multivalvulas', 1.8, 4, 780, 6500,  79,  606, .26,  .93), // Renegade
  br028: perfil('boxer',         1.6, 4, 900, 4900,  91,  492, .81,  .89), // Kombi a ar
  br029: perfil('turbodiesel',   2.0, 4, 790, 4600,  76,  435, .35,  .77), // Toro
  br030: perfil('turbo',         1.0, 3, 805, 6250,  91,  740, .32, 1.04), // Creta
  br031: perfil('aspirado',      1.8, 4, 880, 6000,  85,  490, .53, 1.03), // Escort
  br032: perfil('turbo',         1.3, 4, 760, 6300,  80,  566, .21,  .92), // Compass
  br033: perfil('aspirado',      1.5, 4, 895, 6100,  97,  508, .58, 1.15), // Fiorino
  br034: perfil('multivalvulas', 1.0, 3, 895, 6550, 124,  766, .52, 1.28), // Kwid
  br035: perfil('multivalvulas', 2.0, 4, 820, 6550,  78,  671, .37,  .95), // Vectra
  br036: perfil('turbo',         1.4, 4, 750, 6300,  82,  621, .19,  .97), // T-Cross
  br037: perfil('aspirado',      1.4, 4, 855, 6350,  92,  589, .43, 1.09), // Montana
  br038: perfil('multivalvulas', 1.6, 4, 860, 6800,  88,  694, .44, 1.06), // Palio Weekend
  br039: perfil('turbo',         1.5, 4, 745, 6600,  86,  809, .16, 1.06), // HR-V
  br040: perfil('aspirado',      1.8, 4, 840, 6150,  84,  422, .48,  .94), // Parati
  br041: perfil('turbo',         1.2, 3, 805, 6200,  84,  597, .30, 1.02), // Tracker
  br042: perfil('aspirado',      2.0, 4, 820, 6200,  83,  483, .45,  .98), // Astra
  br043: perfil('turbodiesel',   3.0, 6, 700, 4500,  55,  359, .31,  .61), // Ranger V6
  br044: perfil('multivalvulas', 1.6, 4, 780, 6700,  92,  769, .24, 1.10), // HB20S
  br045: perfil('multivalvulas', 1.0, 4, 900, 6650, 125,  847, .46, 1.26), // Clio
  br046: perfil('turbo',         1.0, 3, 820, 6200,  89,  641, .28, 1.09), // Onix Plus
  br047: perfil('aspirado',      1.4, 4, 845, 6400, 110,  513, .34, 1.10), // C3
  br048: perfil('multivalvulas', 1.6, 4, 760, 6500,  87,  656, .20,  .96), // Kicks
  br049: perfil('multivalvulas', 1.3, 4, 820, 6600, 106,  709, .25, 1.09), // Etios
  br050: perfil('aspirado',      1.6, 4, 820, 6100,  81,  457, .35,  .96), // Logan
  br051: perfil('multivalvulas', 2.0, 4, 805, 6400,  77,  579, .34,  .94), // Duster
  br052: perfil('multivalvulas', 1.5, 4, 740, 6800,  89,  801, .16, 1.05), // City
  br053: perfil('aspirado',      2.0, 4, 875, 6400,  93,  594, .51, 1.08), // Golf GTI
  br054: perfil('multivalvulas', 2.0, 4, 785, 6750,  83,  740, .29, 1.06), // Focus
  br055: perfil('turbodiesel',   3.2, 4, 750, 4400,  60,  388, .56,  .65), // L200
  br056: perfil('aspirado',      1.8, 4, 790, 6100,  77,  475, .36,  .91), // Spin
  br057: perfil('aspirado',      2.0, 4, 875, 6250,  89,  534, .54, 1.00), // Kadett GSi
  br058: perfil('aspirado',      2.0, 4, 850, 6000,  73,  418, .56,  .91), // Monza
  br059: perfil('aspirado',      2.0, 4, 835, 6100,  71,  459, .47,  .87), // Santana
  br060: perfil('multivalvulas', 1.5, 4, 755, 6500,  99,  666, .15,  .99), // Yaris
  br061: perfil('multivalvulas', 1.8, 4, 780, 6600,  81,  691, .25, 1.00), // Cruze
  br062: perfil('multivalvulas', 1.6, 4, 840, 6800, 110,  832, .41, 1.21), // 206
  br063: perfil('turbo',         1.0, 3, 795, 6300,  92,  677, .27, 1.10), // Nivus
  br064: perfil('multivalvulas', 1.8, 4, 805, 6550,  91,  747, .32, 1.08), // Punto
  br065: perfil('aspirado',      1.3, 4, 800, 6400,  96,  584, .24, 1.03), // Cronos
  br066: perfil('aspirado',      1.4, 4, 835, 6300,  89,  551, .31, 1.01), // Cobalt
  br067: perfil('turbo',         1.0, 3, 800, 6300,  85,  681, .29, 1.04), // Virtus
  br068: perfil('multivalvulas', 2.0, 4, 715, 6650,  72,  697, .14,  .89), // Corolla Cross
  br069: perfil('turbodiesel',   2.8, 4, 720, 4200,  62,  332, .36,  .61), // SW4
  br070: perfil('aspirado',      1.8, 4, 825, 6100,  89,  449, .40,  .95), // Idea
  br071: perfil('aspirado',      1.4, 4, 855, 6350, 106,  626, .42, 1.13), // Agile
  br072: perfil('multivalvulas', 1.6, 4, 770, 6500,  86,  713, .24, 1.03), // Versa
  br073: perfil('turbo',         1.0, 3, 820, 6350,  98,  743, .33, 1.15), // Pulse
  br074: perfil('aspirado',      1.8, 4, 810, 6150,  82,  441, .34,  .96), // Meriva
  br075: perfil('multivalvulas', 1.0, 3, 850, 6600, 129,  911, .47, 1.28), // up!
  br076: perfil('aspirado',      1.6, 4, 835, 6200,  97,  506, .43, 1.04), // CrossFox
  br077: perfil('multivalvulas', 2.0, 4, 795, 6550,  74,  610, .32,  .92), // Tucson
  br078: perfil('multivalvulas', 2.0, 4, 870, 6800,  81,  840, .51, 1.11), // Tempra 16V
  br079: perfil('multivalvulas', 1.8, 4, 810, 6400,  78,  555, .39,  .95), // Doblò
  br080: perfil('multivalvulas', 1.6, 4, 795, 6750, 105,  854, .27, 1.15), // 208
  br081: perfil('turbo',         1.3, 4, 780, 6400,  85,  689, .26, 1.03), // Fastback
  br082: perfil('aspirado',      1.6, 4, 825, 6250,  88,  488, .36,  .97), // SpaceFox
  br083: perfil('turbodiesel',   2.5, 4, 775, 4500,  72,  381, .48,  .71), // Frontier
  br084: perfil('turbodiesel',   2.0, 4, 795, 4650,  73,  476, .42,  .81), // Amarok
  br085: perfil('aspirado',      1.6, 4, 815, 6300,  87,  505, .37, 1.02), // Polo Sedan
  br086: perfil('aspirado',      1.6, 4, 895, 6100, 103,  558, .59, 1.13), // Tipo
  br087: perfil('aspirado',      1.4, 4, 850, 6350, 113,  579, .39, 1.16), // 207
  br088: perfil('multivalvulas', 1.6, 4, 805, 6600, 112,  773, .34, 1.18), // March
  br089: perfil('turbodiesel',   2.3, 4, 800, 4300,  67,  472, .49,  .75), // Master
  br090: perfil('carburado',    1.8, 4, 885, 5800,  85,  413, .73,  .96), // Pampa
  br091: perfil('turbodiesel',   2.5, 4, 845, 4200,  65,  435, .77,  .78), // Sprinter
  br092: perfil('aspirado',      1.3, 4, 895, 6000, 101,  549, .62, 1.14), // Courier
  br093: perfil('turbo',         2.0, 4, 780, 6750,  73,  716, .30, 1.02), // Jetta
  br094: perfil('turbodiesel',   2.3, 4, 820, 4350,  64,  449, .64,  .77), // Ducato
  br095: perfil('multivalvulas', 2.0, 4, 805, 6400,  74,  563, .37,  .92), // Oroch
  br096: perfil('multivalvulas', 2.0, 4, 790, 6650,  88,  738, .34, 1.09), // i30
  br097: perfil('turbo',         1.0, 3, 785, 6250,  97,  715, .26, 1.09), // Tera
  br098: perfil('carburado',    1.8, 4, 855, 5950,  82,  478, .62,  .99), // Logus
  br099: perfil('diesel',        4.0, 4, 705, 3350,  52,  284, .88,  .56), // D20
  br100: perfil('eletrico',      0.0, 0,   0,11000,   0,    0, .00, 1.00), // Dolphin Mini
  br101: perfil('boxer',         1.6, 4, 915, 5000, 107,  565, .92, 1.02), // Fusca
  br102: perfil('carburado',    1.6, 4, 920, 5800,  95,  511, .78, 1.09), // Chevette
  br103: perfil('carburado',    4.1, 6, 720, 4800,  57,  332, .67,  .71), // Opala
  br104: perfil('carburado',    4.1, 6, 750, 4800,  53,  304, .72,  .66), // Caravan
  br105: perfil('turbodiesel',   3.9, 4, 730, 3600,  55,  301, .84,  .60), // F-1000
  br106: perfil('boxer',         1.6, 4, 930, 4900,  99,  542, .87,  .96), // Brasília
  br107: perfil('carburado',    1.8, 4, 840, 5700,  74,  418, .71,  .91), // Del Rey
  br108: perfil('carburado',    1.3, 4, 965, 6100, 128,  678, .89, 1.24), // 147
  br109: perfil('aspirado',      2.0, 4, 910, 6400,  98,  687, .62, 1.17), // Gol quadrado GTi
  br110: perfil('aspirado',      2.0, 4, 850, 6100,  68,  427, .51,  .86), // Quantum
  br111: { ...perfil('eletrico', 0.0, 0,   0,16000,   0,    0, .00,  .92), rotor2: .846 }, // BYD Seal AWD
};

// The worker synthesises each car on demand. Intake resonance follows
// engine dimensions, while the exhaust pulse pattern follows the banks.
for (const {id, motor, litros, cyl, red, m, hp} of ESPORTIVOS) {
  if (motor==='eletrico') {
    MOTORES[id]={...perfil(motor,0,0,0,red,0,0,0,red/20000),rotor2:.74+hp/10000};
    continue;
  }
  const tipo=motor==='hibrido'?'turbo':motor;
  const idle=Math.round(760+(red-6800)*.063);
  const escape=Math.round(52+red/174-litros*4.7);
  const admissao=Math.round(red/12+hp/15-m/32);
  const aspereza=tipo==='boxer'?.48:tipo==='turbo'?.21:.35;
  const timbre=red/7900*Math.sqrt(6/cyl);
  MOTORES[id]=perfil(tipo,litros,cyl,idle,red,escape,admissao,aspereza,timbre);
  if (cyl >= 8 || id === 'sp19') {
    MOTORES[id].bancadas = cyl === 8 && red < 8000 ? 'cruzadas' : 'alternadas';
  }
}
