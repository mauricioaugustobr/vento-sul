// The authored map of São Telmo: coast, relief, roads and places. Metres; x = east, y = up, z = south.
import { clamp, fbm2, hypot, inPoly, lerp, noise2, sat, segDist2, segT, smooth, spline, type V2 } from '../core/math.ts';

export const SEA = 0;
export const X0 = -1300, Z0 = -1250, CELL = 5, N = 520, SIZE = N * CELL;          // height grid: N cells per side

/** Coast of the main land, clockwise seen from above. Third value: shore type (0 beach, 1 cliff, 2 quay, 3 mangrove). */
const COAST: [number, number, number][] = [
  [-1000, -820, 1], [-800, -980, 1], [-500, -1060, 1], [-250, -1090, 1], [200, -1105, 1], [600, -1100, 1], [790, -1050, 1], [850, -950, 1], [830, -820, 1], [790, -700, 0], [800, -600, 0],
  [845, -480, 0], [872, -360, 0], [886, -200, 0], [892, 0, 0], [886, 200, 0], [868, 350, 0], [838, 450, 0], [780, 505, 2], [740, 520, 2], [545, 524, 2], [520, 560, 2], [505, 640, 2], [380, 640, 2], [100, 640, 2], [-200, 640, 2], [-318, 638, 2],
  [-338, 560, 3], [-392, 505, 3], [-420, 440, 3], [-500, 400, 3], [-610, 425, 3], [-652, 520, 3], [-628, 640, 1], [-585, 760, 1], [-566, 880, 1], [-620, 1000, 1], [-750, 1062, 1], [-880, 1050, 1], [-985, 960, 1],
  [-1080, 830, 1], [-1160, 640, 1], [-1205, 400, 1], [-1215, 100, 1], [-1200, -200, 1], [-1165, -500, 1], [-1090, -700, 1],
];
export const ISLE: { x: number; z: number; r: number } = { x: 640, z: 930, r: 150 };

export interface Hill { x: number; z: number; r: number; h: number; p?: number; ax?: number; az?: number }
/** Rounded hills; ax/az stretch the circle into an ellipse. */
export const HILLS: Hill[] = [
  { x: -350, z: -100, r: 335, h: 118 },
  { x: -1020, z: -370, r: 280, h: 84, az: 1.25 }, { x: -1030, z: -20, r: 290, h: 100, az: 1.2 }, { x: -1000, z: 300, r: 260, h: 78, az: 1.1 }, { x: -900, z: -640, r: 260, h: 60 },
  { x: -930, z: 900, r: 210, h: 30 }, { x: -780, z: 930, r: 260, h: 24 }, { x: -560, z: -780, r: 300, h: 42 }, { x: -600, z: 130, r: 220, h: 34 }, { x: -520, z: -420, r: 230, h: 30 },
  { x: 150, z: 372, r: 200, h: 6 },
];

let coastPts: V2[] = [], coastKind: number[] = [], isle: V2[] = [];
function buildCoast() {
  const raw = COAST.map((c) => [c[0], c[1]] as V2); coastPts = []; coastKind = [];
  // quay segments stay straight, natural shores are smoothed
  const n = raw.length, dense = spline(raw, 12, true); let i = 0;
  for (let s = 0; s < n; s++) {
    const a = raw[s], b = raw[(s + 1) % n], L = hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / 12)), quay = COAST[s][2] === 2;
    for (let j = 0; j < k; j++, i++) { const q = dense[i], w = quay ? 0 : COAST[s][2] === 1 ? 9 : 3; coastPts.push(quay ? [lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)] : [q[0] + (noise2(q[0] / 34, q[1] / 34) - 0.5) * w * 2, q[1] + (noise2(q[1] / 34 + 9, q[0] / 34) - 0.5) * w * 2]); coastKind.push(COAST[s][2]); }
  }
  isle = []; for (let q = 0; q < 72; q++) { const a = (q / 72) * Math.PI * 2, r = ISLE.r * (1 + 0.10 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5) + (noise2(q * 0.7, 3) - 0.5) * 0.06); isle.push([ISLE.x + Math.cos(a) * r, ISLE.z + Math.sin(a) * r]); }
}
buildCoast();
export const coastline = () => ({ main: coastPts, isle, kind: coastKind });

/** Signed distance to the shore (positive on land) and the shore kind, exact near the coast and coarse far away. */
export const shore = { d: 0, kind: 0 };
export function coastDist(x: number, z: number): number {
  let best = 1e12, kind = 1; const p = coastPts, n = p.length;
  for (let i = 0; i < n; i++) { const a = p[i], b = p[i + 1 === n ? 0 : i + 1]; const d = segDist2(x, z, a[0], a[1], b[0], b[1]); if (d < best) { best = d; kind = coastKind[i]; } }
  let d = Math.sqrt(best) * (inPoly(p, x, z) ? 1 : -1);
  const di = hypot(x - ISLE.x, z - ISLE.z);
  if (di < 420) { let b2 = 1e12; for (let i = 0; i < isle.length; i++) { const a = isle[i], b = isle[(i + 1) % isle.length]; b2 = Math.min(b2, segDist2(x, z, a[0], a[1], b[0], b[1])); } const e = Math.sqrt(b2) * (inPoly(isle, x, z) ? 1 : -1); if (e > d) { d = e; kind = 4; } }
  shore.d = d; shore.kind = kind; return d;
}

/** Flat areas: [x0, z0, x1, z1, height, soft margin]. */
export const FLATS: [number, number, number, number, number, number][] = [
  [-215, -1000, 760, -690, 11, 55], [-300, 500, 500, 640, 3.4, 30], [560, 470, 760, 520, 3.4, 20], [600, 890, 690, 955, 13, 30], [-232, -232, -150, -168, 58, 26], [-960, 870, -905, 925, 32, 22],
];

/** Natural ground before roads are carved in. */
export function baseHeight(x: number, z: number, d: number, kind: number): number {
  if (d < 0) { const q = -d, near = kind === 2 ? Math.min(8, 1.2 + q * 1.4) : kind === 1 ? q * 0.3 : kind === 3 ? 0.35 + q * 0.04 : q * 0.05; return -Math.min(18, lerp(near, 3 + q * 0.065, smooth(12, 110, q))); }
  let h: number;
  const city = 4.2 + 4.5 * smooth(720, 120, x) * smooth(-900, -300, z);
  const wild = smooth(40, -260, x) * 0.9 + 0.1 * smooth(-560, -760, z);
  h = city + wild * (6 + 16 * fbm2(x / 260, z / 260, 4));
  for (const c of HILLS) { const dx = (x - c.x) / (c.ax ?? 1), dz = (z - c.z) / (c.az ?? 1), q = (dx * dx + dz * dz) / (c.r * c.r); if (q < 1) { const k = 1 - q; h += c.h * k * k * (0.86 + 0.28 * fbm2(x / 90 + c.x, z / 90, 3) * wild + 0.0); } }
  h += wild * (fbm2(x / 48, z / 48, 3) - 0.5) * 5 * smooth(12, 60, h);
  if (kind === 0) h = lerp(Math.min(h, 0.05 * d + 0.0004 * d * d), h, smooth(50, 80, d)); else if (kind === 1) h *= 0.25 + 0.75 * smooth(0, 26, d); else if (kind === 3) h = lerp(Math.min(h, 0.25 + d * 0.06), h, smooth(25, 120, d)); else if (kind === 4) h = Math.min(4 + 12 * smooth(20, 100, d), 0.05 + d * 0.16);
  if (kind === 2) h = Math.max(h, 3.4);
  for (const f of FLATS) { const ox = Math.max(f[0] - x, 0, x - f[2]), oz = Math.max(f[1] - z, 0, z - f[3]), o = hypot(ox, oz); if (o < f[5]) h = lerp(f[4], h, smooth(0, 1, o / f[5])); }
  return Math.max(h, kind === 0 ? Math.min(d * 0.05, 1) : 0.4);
}

// ---- roads -----------------------------------------------------------------
export interface RoadClass { w: number; lanes: number; walk: number; speed: number; grade: number; lane: number; city: boolean }
export const CLS: Record<string, RoadClass> = {
  av: { w: 15, lanes: 4, walk: 4, speed: 14, grade: 0.09, lane: 3.4, city: true },
  rua: { w: 11.4, lanes: 2, walk: 3, speed: 11, grade: 0.12, lane: 3.3, city: true },
  rod: { w: 12, lanes: 2, walk: 0, speed: 22, grade: 0.085, lane: 3.8, city: false },
  est: { w: 8, lanes: 2, walk: 0, speed: 14, grade: 0.15, lane: 3.4, city: false },
  terra: { w: 6, lanes: 2, walk: 0, speed: 9, grade: 0.14, lane: 2.7, city: false },
};
export interface RoadDef { n: string; c: keyof typeof CLS; p: V2[]; curve?: boolean; bridge?: boolean; walk?: [number, number] }
/** Gentle bend applied to the street grid so that avenues curve like a real city. */
export function warp(p: V2): V2 { const [x, z] = p, m = smooth(-640, -540, z) * smooth(500, 420, z) * smooth(-150, 20, x) * (1 - 0.55 * smooth(640, 800, x)); return [x + m * 27 * Math.sin((z + 90) / 175), z + m * 20 * Math.sin((x - 250) / 165)]; }
const ns = (n: string, c: string, x: number, z0: number, z1: number): RoadDef => ({ n, c, p: [[x, z0], [x, z1]] });
const ew = (n: string, c: string, z: number, x0: number, x1: number): RoadDef => ({ n, c, p: [[x0, z], [x1, z]] });
export const ROADS: RoadDef[] = [
  ns('Av. da Candeia', 'av', 160, -600, 250), ns('Rua das Mangueiras', 'rua', 275, -600, -400), ns('Rua das Mangueiras', 'rua', 275, -300, 250), ns('Av. das Palmeiras', 'av', 390, -668, 480), ns('Rua do Observatório', 'rua', 505, -600, 100), ns('Rua do Observatório', 'rua', 505, 250, 480), ns('Av. Atlântida', 'av', 610, -600, 480), ns('Rua das Conchas', 'rua', 705, -600, -100), ns('Rua das Conchas', 'rua', 705, 0, 480),
  { n: 'Av. da Orla', c: 'av', p: [[780, -600], [792, -500], [800, -400], [804, -200], [805, 0], [803, 200], [798, 340], [785, 480]], curve: true, walk: [4, 12] },
  ns('Rua da Ladeira', 'rua', 40, -300, 250), ns('Rua do Sopé', 'rua', -60, -300, 250),
  ew('Av. do Aeroclube', 'av', -600, 160, 780), ew('Rua das Dunas', 'rua', -500, 160, 792), ew('Rua dos Coqueiros', 'rua', -400, 160, 610), ew('Rua dos Coqueiros', 'rua', -385, 610, 800), ew('Av. do Vento', 'av', -300, -60, 802), ew('Rua do Comércio', 'rua', -200, -60, 804), ew('Rua da Imprensa', 'rua', -100, -60, 805),
  ew('Av. Central', 'av', 0, -60, 805), ew('Rua do Teatro', 'rua', 100, -60, 610), ew('Rua do Teatro', 'rua', 125, 610, 804.5), ew('Av. Velha', 'av', 250, -60, 802), ew('Rua do Farolete', 'rua', 365, 505, 797), ew('Av. do Porto', 'av', 480, -10, 785),
  { n: 'Rua da Matriz', c: 'rua', p: [[160, 250], [170, 322], [160, 402], [165, 480]] }, { n: 'Beco das Rendeiras', c: 'rua', p: [[40, 250], [62, 326], [56, 398], [62, 480]] }, { n: 'Rua do Sol', c: 'rua', p: [[275, 250], [268, 320], [280, 406], [272, 480]] }, { n: 'Rua do Salitre', c: 'rua', p: [[-32, 330], [62, 326], [170, 322], [268, 320], [390, 330]] }, { n: 'Rua dos Pescadores', c: 'rua', p: [[-22, 404], [56, 398], [160, 402], [280, 406], [390, 400]] }, { n: 'Rua do Cais', c: 'rua', p: [[-60, 250], [-32, 330], [-22, 404], [-10, 480]] },
  { n: 'Rodovia Costa-Serra', c: 'rod', curve: true, p: [[780, -600], [752, -648], [690, -668], [600, -668], [390, -668], [150, -664], [-60, -650], [-280, -636], [-480, -598], [-650, -520], [-742, -400], [-776, -250], [-770, -90], [-758, 60], [-772, 210], [-792, 350], [-782, 480], [-742, 600], [-700, 716], [-652, 812], [-606, 872]] },
  { n: 'Ponte da Candeia', c: 'rod', bridge: true, curve: true, p: [[-606, 872], [-500, 810], [-300, 692], [-180, 621], [-96, 566]] },
  { n: 'Acesso da Ponte', c: 'rod', curve: true, p: [[-96, 566], [-50, 530], [-10, 480]] },
  { n: 'Estrada do Mirante', c: 'est', curve: true, p: [[-742, -400], [-830, -455], [-930, -500], [-1010, -450], [-1010, -350], [-960, -250], [-1000, -150], [-1035, -40], [-985, 60], [-1015, 170], [-1000, 280], [-930, 350], [-860, 372], [-792, 350]] },
  { n: 'Estrada do Farol', c: 'est', curve: true, p: [[-700, 716], [-762, 780], [-830, 818], [-880, 862], [-918, 902]] },
  { n: 'Estrada do Mangue', c: 'terra', curve: true, p: [[-22, 404], [-110, 412], [-210, 420], [-310, 392], [-400, 345], [-500, 325], [-620, 345], [-700, 400], [-782, 480]] },
  { n: 'Estrada da Candeia', c: 'est', curve: true, p: [[-60, -100], [-105, -60], [-130, 10], [-180, 70], [-262, 112], [-350, 122], [-440, 90], [-490, 20], [-502, -70], [-478, -160], [-418, -222], [-335, -236], [-262, -206], [-222, -140], [-222, -70], [-268, -14], [-345, 6], [-410, -34], [-420, -104], [-374, -146], [-338, -130]] },
  { n: 'Rua do Atalho', c: 'est', curve: true, p: [[-60, -300], [-120, -380], [-170, -470], [-215, -560], [-280, -636]] },
  { n: 'Acesso do Aeroclube', c: 'rua', p: [[390, -668], [390, -716]] },
];

/** Named places used by missions, the phone GPS and the minimap. */
export const PLACES: Record<string, { x: number; z: number; yaw?: number; n: string }> = {
  zefa: { x: 214, z: 341, n: 'Bar da Zefa' }, praca: { x: 112, z: 362, n: 'Praça da Matriz' }, oficina: { x: 100, z: 270, n: 'Oficina Falcão' }, delegacia: { x: 448, z: 50, n: 'Delegacia Central' }, hospital: { x: 332, z: -150, n: 'Hospital São Telmo' }, mare: { x: 448, z: -50, n: 'Torre Maré Nova' },
  aeroporto: { x: 207, z: -720, n: 'Aeroporto de São Telmo' }, aeroclube: { x: 390, z: -735, n: 'Campo dos Ventos' }, hangar: { x: 520, z: -752, n: 'Hangar do Amaral' }, pista: { x: 270, z: -870, n: 'Pista 09/27' }, porto: { x: 120, z: 575, n: 'Cais do Norte' }, marina: { x: 650, z: 505, n: 'Marina' }, farol: { x: -932, z: 912, n: 'Farol da Ponta' }, mangue: { x: -470, z: 372, n: 'Mangue Velho' }, morro: { x: -345, z: -120, n: 'Alto da Candeia' }, campo: { x: -190, z: -200, n: 'Campinho' }, sirene: { x: -1040, z: -30, n: 'Torre das Sirenes' }, isle: { x: 645, z: 922, n: 'Ilha do Forte' }, mirante: { x: -1022, z: 175, n: 'Mirante da Serra' }, praia: { x: 850, z: 20, n: 'Orla Dourada' },
};
export const RUNWAY = { x0: -180, x1: 720, z: -870, w: 32, y: 11 };

/** District name for the HUD. */
export function district(x: number, z: number): string {
  if (hypot(x - ISLE.x, z - ISLE.z) < 210) return 'Ilha do Forte';
  if (z < -690 && x > -260) return 'Campo dos Ventos';
  if (hypot(x + 350, z + 100) < 300) return 'Morro da Candeia';
  if (z > 490 && x > -330 && x < 510) return 'Cais do Norte';
  if (x > 505 && z > 485) return 'Marina';
  if (x < -640 && z > 640) return 'Ponta do Farol';
  if (x < -640) return 'Serra do Salitre';
  if (x < -90 && z > 280) return 'Mangue Velho';
  if (x > 660 && z > -620) return 'Orla Dourada';
  if (z > 250 && x > -90 && x < 450) return 'Cidade Velha';
  if (z < -310 && x > 90) return 'Vila das Dunas';
  if (x > 100 && z <= 250) return 'Centro Novo';
  if (x > -90) return z > 250 ? 'Centro Novo' : 'Sopé';
  return 'Sertãozinho';
}
export interface Zona { nome: string; x: number; z: number; hx: number; hz: number }
/** Parts of town that hang on one transformer station each: name as in the HUD, centre and half size. */
export const ZONAS: Zona[] = [
  { nome: 'Cidade Velha', x: 180, z: 370, hx: 270, hz: 120 }, { nome: 'Centro Novo', x: 380, z: -30, hx: 280, hz: 280 }, { nome: 'Orla Dourada', x: 765, z: -65, hx: 105, hz: 550 }, { nome: 'Vila das Dunas', x: 375, z: -450, hx: 285, hz: 140 },
  { nome: 'Sopé', x: 5, z: -30, hx: 95, hz: 280 }, { nome: 'Morro da Candeia', x: -350, z: -100, hx: 235, hz: 235 }, { nome: 'Cais do Norte', x: 90, z: 565, hx: 420, hz: 75 }, { nome: 'Marina', x: 650, z: 540, hx: 145, hz: 55 },
];
export const zonaDe = (x: number, z: number): Zona | null => ZONAS.find((q) => q.nome === district(x, z) && Math.abs(x - q.x) < q.hx && Math.abs(z - q.z) < q.hz) ?? null;
export const outOfMap = (x: number, z: number) => Math.max(0, Math.max(X0 + 60 - x, x - (X0 + SIZE - 60), Z0 + 60 - z, z - (Z0 + SIZE - 60)));
export { clamp, sat };
