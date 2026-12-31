// The map of the city being played: coast, relief, roads and places. São Telmo is written down here; the other cities live in ./cidades and are put in its place by `usaMapa` before the world is built.
// Metres; x = east, y = up, z = south.
import { clamp, fbm2, hypot, inPoly, lerp, noise2, sat, segDist2, segT, smooth, spline, type V2 } from '../core/math.ts';
import { AMANHA } from './amanha.ts';
import { BAIRROS_NOVOS, bairroNovo, COSTA_NORTE, COSTA_SUL, LAGOA, NOVAS_VIAS, POVO_NOVO, quadraTelmo, RELEVO_NOVO, TERRACOS } from './telmo.ts';

export const SEA = 0;
/** River (a line with a width, or one width per point) or lake (an outline). `k`: kind of shore as in the coast, 0 beach, 1 cliff, 2 quay, 3 mud, 6 a pool between dunes. */
export interface Rio { p: V2[]; w?: number | number[]; k: number }
export interface Lugar { x: number; z: number; yaw?: number; n: string }
export interface Pista { x0: number; x1: number; z: number; w: number; y: number }
/** Everything that makes one city different from another. */
export interface Cidade {
  id: string; nome: string; /** outline of the land and its kinds of shore; without sea it is the edge of the plain */ costa: [number, number, number][]; /** no sea: beyond the map the country goes on */ seca?: boolean; ilha: { x: number; z: number; r: number } | null; rios: Rio[];
  montes: Hill[]; planos: [number, number, number, number, number, number][]; /** own relief for dry land */ relevo?: (x: number, z: number, d: number, kind: number) => number;
  ruas: RoadDef[]; /** gentle bend of the street grid */ dobra?: (p: V2) => V2; lugares: Record<string, Lugar>; pista: Pista | null; campo: { x: number; y: number; z: number; l: number; w: number } | null;
  bairro: (x: number, z: number) => string; /** what kind of people and shops a district has (see ZONE in actors/looks.ts) */ povo?: Record<string, string>; zonas: Zona[];
  /** largest area that still counts as a block of houses */ quadraMax?: number; /** use of the block with this middle */ quadra?: (cx: number, cz: number) => import('./layout.ts').Zone; /** how a street looks: lanterns instead of lamps, wires on poles, its trees and how many */ rua?: (x: number, z: number) => { antiga: boolean; rede: boolean; arvores: string[]; quanto?: number };
  /** ground of the pavement and of the yard in a zone, by the names in T of ground.ts */ pisos?: Partial<Record<import('./layout.ts').Zone, [string, string]>>;
  /** where bare rock comes down to a beach: it is not flattened to sand */ rocha?: (x: number, z: number) => boolean;
  /** height over the water up to which the bank of a lake or a river is bare earth (1.5) */ margem?: number;
  /** how much sand and how much bare earth lies at a place, where a city knows better than the usual rule: the bed of a dry river; the third number, from 0 to 1, is how well a lawn is looked after: no bare patches in it */ chao?: (x: number, z: number, h: number) => [number, number, number?] | null;
  /** share of the blocks with a sports court in the yard (0.6) */ quadras?: number;
  /** what grows in the back yards */ quintal?: readonly (readonly [string, number])[];
  /** paints of the houses, by the names in PAL of layout.ts */ cores?: Record<string, number[]>;
  /** the country beyond the edge of the map, for places far from the sea: height at a point outside */ longe?: (x: number, z: number) => number;
  /** what is written in the streets: names on great buildings (text|ground|letters|face) in the order of Inst.k, other names for shops and services, six hotels, the big one of the town, where the highway leads */
  placas?: { nome?: string[]; troca?: Record<string, string>; hotel?: string[]; grande?: string; /** names of the office towers, by their letter */ torres?: Record<string, string>; rumo?: [string, string][]; trem?: string; /** painted walls and the paintings of a museum */ arte?: boolean; /** boards of the market stalls */ feira?: string[]; /** a supermarket: its yellow posters (goods|how much of it|price) and the boards over its departments */ ofertas?: string[]; setores?: string[] };
  /** colours that differ from those of São Telmo, by their place in TOM of gfx/materials.ts, tint of the leaves, line where two waters meet */ tons?: Record<number, [number, number, number]>; folha?: [number, number, number]; encontro?: [number, number, number, number];
  /** how often each weather comes, and how thick the air is */ clima?: Partial<Record<'limpo' | 'nublado' | 'neblina' | 'chuva' | 'temporal', number>>; ar?: number; /** the hours between which it rains every single day */ chuvaDaTarde?: [number, number]; /** model of the trees that drop ripe fruit on whoever is below, and of the fruit; `pinha`: cones of the araucaria instead of mangoes */ mangas?: [string, string, 'pinha'?]; /** spray of a waterfall: middle of its foot, reach along it, direction it blows to, how much */ nevoa?: { x: number; y: number; z: number; r: number; dx: number; dz: number; n: number; /** steam instead of spray: the share of its size */ s?: number }[]; /** roller coasters and great wheels */ brinquedos?: import('../game/brinquedos.ts').Brinquedo[]; /** fishermen who stand in the water beside their dolphins: where each one stands and the way they cast their nets; the player joins them at the spot `pesca` */ pesca?: { p: [number, number][]; r: number }; /** thieves of biscuits */ quatis?: { x: number; z: number; r: number; n: number; /** model, where the city has its own */ quem?: string };
  /** model groups that nothing here uses, and groups of other cities that are used here */ dispensa?: string[]; traz?: string[];
  /** what the title screen shows while the game waits: a camera move, where the city around it is alive, hour and sky */ vistas?: { de: [number, number, number]; de2: [number, number, number]; para: [number, number, number]; para2: [number, number, number]; fov: number; hora: number; ceu: 'limpo' | 'nublado' | 'neblina' | 'chuva' | 'temporal' }[];
  /** sights of the city for the passport: name of the spot, title, and something true about the place it recalls */ postais?: { k: string; nome: readonly [string, string, string]; fato: readonly [string, string, string]; r?: number }[];
  /** great halls that are lit inside: middle, turn, half sizes of the box of light, how far from the middle one is still indoors, colour */ salas?: { x: number; y: number; z: number; r: number; q: [number, number, number]; raio: number; cor?: [number, number, number] }[];
  /** lifts and stairs to a lookout: spot below, spot above */ subidas?: { de: string; para: string; nome: readonly [string, string, string]; volta: readonly [string, string, string]; preco: number }[];
  /** food stalls of the region: state and wished place; tables where one can eat: spot, name, greeting, dishes with price and health */ sabores?: [string, V2][]; mesas?: { em: string; nome: readonly [string, string, string]; fala: readonly [string, string, string]; pratos: readonly { nome: readonly [string, string, string]; preco: number; vida: number }[] }[];
  /** music in the open: at which spot, which tracks, how far it carries */ palco?: { em: string; faixas: string[]; raio: number }; /** and at others */ palcos?: { em: string; faixas: string[]; raio: number }[];
  /** paved grounds by the water: x0, z0, x1, z1, height (or 0: laid over the ground as it is), kind */ lajes?: [number, number, number, number, number, 'patio' | 'calcada'][];
  /** where people stroll away from the pavements of the streets: covered streets, squares, the shore of a lake */ passeios?: V2[][];
  /** animals that move about */ bichos?: import('../game/bichos.ts').Bando[];
  /** wind turbines (eolica_t) whose rotors turn */ helices?: number; /** a football pitch of the full size, with keepers and a crowd */ estadio?: import('../game/gol.ts').Estadio; /** a sounding rocket that can be sent up */ foguete?: import('../game/foguete.ts').Base; /** a boat of paper that swords of gunpowder drive along a wire */ fogo?: import('../game/barcofogo.ts').Fio; /** animals that walk one behind the other along a ring */ caravanas?: { p: V2[]; n: number; quem: string[]; v: number; passo: number }[]; /** ropes in the air: from, to, how far they hang down in the middle */ cordas?: { a: [number, number, number]; b: [number, number, number]; flecha: number }[]; /** a supermarket with people in it */ mercado?: import('../game/mercado.ts').Loja; /** the square dance of June */ arraial?: import('../game/quadrilha.ts').Arraial; /** a bench from which to watch the sun come up */ aurora?: import('../game/aurora.ts').Mirante; /** floors where the couple can dance */ bailes?: import('../game/danca.ts').Baile[];
  /** a railway with its steam train */ trem?: import('../game/trem.ts').Linha; /** and other rides on lines of their own */ trens?: import('../game/trem.ts').Linha[];
  /** Fills the map: called by Layout in place of the steps of São Telmo. */ monta?: (L: import('./layout.ts').Layout) => void;
}
// Keep the original 5 m samples and world centre. São Telmo's side is √3 ×
// the original, rounded to the nearest 25 m shore sample and even terrain tile.
export const CELL = 5;
const TELMO = 900, STANDARD = 520;
export let N = TELMO, SIZE = N * CELL, X0 = -SIZE / 2, Z0 = 50 - SIZE / 2;
function setGrid(c: Cidade) {
  N = c.id === 'saotelmo' ? TELMO : STANDARD;
  SIZE = N * CELL;
  X0 = -SIZE / 2;
  Z0 = 50 - SIZE / 2;
}

/** Coast of the main land, clockwise seen from above. Third value: shore type (0 beach, 1 cliff, 2 quay, 3 mangrove). */
const COAST: [number, number, number][] = [
  ...COSTA_NORTE,
  [845, -480, 0], [872, -360, 0], [886, -200, 0], [892, 0, 0], [886, 200, 0], [868, 350, 0], [838, 450, 0], [780, 505, 2], [740, 520, 2], [545, 524, 2], [520, 560, 2], [505, 640, 2], [380, 640, 2], [100, 640, 2], [-200, 640, 2], [-318, 638, 2],
  [-338, 560, 3], [-392, 505, 3], [-420, 440, 3], [-500, 400, 3], [-610, 425, 3], [-652, 520, 3], [-628, 640, 1], [-585, 760, 1], [-566, 880, 1], [-620, 1000, 1], [-750, 1062, 1],
  ...COSTA_SUL,
];
const ILHA = { x: 640, z: 930, r: 150 }, LONGE = { x: 1e6, z: 1e6, r: 1 };

export interface Hill { x: number; z: number; r: number; h: number; p?: number; ax?: number; az?: number }
/** Rounded hills; ax/az stretch the circle into an ellipse. */
const MONTES: Hill[] = [
  { x: -350, z: -100, r: 335, h: 118 },
  { x: -1020, z: -370, r: 280, h: 84, az: 1.25 }, { x: -1030, z: -20, r: 290, h: 100, az: 1.2 }, { x: -1000, z: 300, r: 260, h: 78, az: 1.1 }, { x: -900, z: -640, r: 260, h: 60 },
  { x: -930, z: 900, r: 210, h: 30 }, { x: -780, z: 930, r: 260, h: 24 }, { x: -560, z: -780, r: 300, h: 42 }, { x: -600, z: 130, r: 220, h: 34 }, { x: -520, z: -420, r: 230, h: 30 },
  { x: 150, z: 372, r: 200, h: 6 },
  ...RELEVO_NOVO,
];

let coastPts: V2[] = [], coastKind: number[] = [], isle: V2[] = [], agua: { p: V2[]; w: number[] | null; k: number; x0: number; z0: number; x1: number; z1: number }[] = [];
function buildCoast() {
  const COAST = CIDADE.costa, raw = COAST.map((c) => [c[0], c[1]] as V2); coastPts = []; coastKind = [];
  // quay segments stay straight, natural shores are smoothed
  const n = raw.length, dense = spline(raw, 12, true); let i = 0;
  for (let s = 0; s < n; s++) {
    const a = raw[s], b = raw[(s + 1) % n], L = hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / 12)), quay = COAST[s][2] === 2;
    for (let j = 0; j < k; j++, i++) { const q = dense[i], w = quay ? 0 : COAST[s][2] === 1 ? 9 : 3; coastPts.push(quay ? [lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)] : [q[0] + (noise2(q[0] / 34, q[1] / 34) - 0.5) * w * 2, q[1] + (noise2(q[1] / 34 + 9, q[0] / 34) - 0.5) * w * 2]); coastKind.push(COAST[s][2]); }
  }
  agua = CIDADE.rios.map((r) => { const p = r.w === undefined ? r.p : spline(r.p, 9), w = r.w === undefined ? null : typeof r.w === 'number' ? p.map(() => r.w as number) : p.map((_, i) => { const u = (i / (p.length - 1)) * (r.p.length - 1), a = Math.min(r.p.length - 2, Math.floor(u)); return lerp((r.w as number[])[a], (r.w as number[])[a + 1], u - a); }), X = p.map((q) => q[0]), Z = p.map((q) => q[1]); return { p, w, k: r.k, x0: Math.min(...X), z0: Math.min(...Z), x1: Math.max(...X), z1: Math.max(...Z) }; });
  isle = []; if (ISLE.r > 1) for (let q = 0; q < 72; q++) { const a = (q / 72) * Math.PI * 2, r = ISLE.r * (1 + 0.10 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5) + (noise2(q * 0.7, 3) - 0.5) * 0.06); isle.push([ISLE.x + Math.cos(a) * r, ISLE.z + Math.sin(a) * r]); }
}
export const coastline = () => ({ main: coastPts, isle, kind: coastKind });

/** Signed distance to the shore (positive on land) and the shore kind, exact near the coast and coarse far away. */
export const shore = { d: 0, kind: 0 };
export function coastDist(x: number, z: number): number {
  let best = 1e12, kind = 1; const p = coastPts, n = p.length;
  for (let i = 0; i < n; i++) { const a = p[i], b = p[i + 1 === n ? 0 : i + 1]; const d = segDist2(x, z, a[0], a[1], b[0], b[1]); if (d < best) { best = d; kind = coastKind[i]; } }
  let d = n ? Math.sqrt(best) * (best < 1e-4 /* on the very edge of a quay */ || inPoly(p, x, z) ? 1 : -1) : 5000; if (!n) kind = 5; // no coast: the plain has no end
  const di = hypot(x - ISLE.x, z - ISLE.z);
  if (di < 420) { let b2 = 1e12; for (let i = 0; i < isle.length; i++) { const a = isle[i], b = isle[(i + 1) % isle.length]; b2 = Math.min(b2, segDist2(x, z, a[0], a[1], b[0], b[1])); } const e = Math.sqrt(b2) * (inPoly(isle, x, z) ? 1 : -1); if (e > d) { d = e; kind = 4; } }
  // rivers and lakes: a shore on both sides of them
  for (const r of agua) { if (x < r.x0 - 500 || x > r.x1 + 500 || z < r.z0 - 500 || z > r.z1 + 500) continue; let e = 1e9; const n = r.p.length; if (r.w) for (let i = 0; i + 1 < n; i++) { const a = r.p[i], b = r.p[i + 1], q = Math.sqrt(segDist2(x, z, a[0], a[1], b[0], b[1])) - lerp(r.w[i], r.w[i + 1], segT.t) / 2; if (q < e) e = q; } else { for (let i = 0; i < n; i++) { const a = r.p[i], b = r.p[(i + 1) % n]; e = Math.min(e, segDist2(x, z, a[0], a[1], b[0], b[1])); } e = Math.sqrt(e) * (inPoly(r.p, x, z) ? -1 : 1); } if (e < d) { d = e; kind = r.k; } }
  shore.d = d; shore.kind = kind; return d;
}

/** Flat areas: [x0, z0, x1, z1, height, soft margin]. */
const PLANOS: [number, number, number, number, number, number][] = [
  [-215, -1000, 760, -690, 11, 55], [-300, 500, 500, 640, 3.4, 30], [560, 470, 760, 520, 3.4, 20], [600, 890, 690, 955, 13, 30], [-232, -232, -150, -168, 58, 26], [-960, 870, -905, 925, 32, 22], /* bus station, helicopter pad on the island */ [-46, -712, 6, -666, 9.0, 14], [692, 918, 728, 950, 12.9, 12],
  ...TERRACOS,
];

/** Natural ground before roads are carved in. */
export function baseHeight(x: number, z: number, d: number, kind: number): number {
  if (d < 0 && CIDADE.seca && kind === 5) return 0.25; if (d < 0) { const q = -d, near = kind === 2 ? Math.min(8, 1.2 + q * 1.4) : kind === 1 ? q * 0.3 : kind === 3 ? 0.35 + q * 0.04 : kind === 6 ? q * 0.085 : q * 0.05; return -Math.min(18, lerp(near, 3 + q * 0.065, smooth(12, 110, q))); }
  let h: number; if (CIDADE.relevo) { h = CIDADE.relevo(x, z, d, kind); for (const c of HILLS) h += morro(c, x, z, 1); return margem(x, z, h, d, kind); }
  const city = 4.2 + 4.5 * smooth(720, 120, x) * smooth(-900, -300, z);
  const wild = smooth(40, -260, x) * 0.9 + 0.1 * smooth(-560, -760, z);
  h = city + wild * (6 + 16 * fbm2(x / 260, z / 260, 4));
  for (const c of HILLS) h += morro(c, x, z, wild);
  h += wild * (fbm2(x / 48, z / 48, 3) - 0.5) * 5 * smooth(12, 60, h); return margem(x, z, h, d, kind);
}
const morro = (c: Hill, x: number, z: number, wild: number): number => { const dx = (x - c.x) / (c.ax ?? 1), dz = (z - c.z) / (c.az ?? 1), q = (dx * dx + dz * dz) / (c.r * c.r); if (q >= 1) return 0; const k = 1 - q; return c.h * k * k * (0.86 + 0.28 * fbm2(x / 90 + c.x, z / 90, 3) * wild + 0.0); };
/** The land comes down to its shore, and the flat areas are laid out. */
function margem(x: number, z: number, h: number, d: number, kind: number): number {
  if (kind === 0 && CIDADE.rocha?.(x, z)) kind = 1;
  if (kind === 0) h = lerp(Math.min(h, 0.05 * d + 0.0004 * d * d), h, smooth(50, 80, d)); else if (kind === 1) h *= 0.25 + 0.75 * smooth(0, 26, d); else if (kind === 3) h = lerp(Math.min(h, 0.25 + d * 0.06), h, smooth(25, 120, d)); else if (kind === 6) h = lerp(Math.min(h, 0.09 * d + 0.006 * d * d), h, smooth(4, 24, d)); else if (kind === 4) h = Math.min(4 + 12 * smooth(20, 100, d), 0.05 + d * 0.16);
  if (kind === 2) h = Math.max(h, 3.4); if (kind === 5) h *= smooth(0, 90, d);
  for (const f of FLATS) { const ox = Math.max(f[0] - x, 0, x - f[2]), oz = Math.max(f[1] - z, 0, z - f[3]), o = hypot(ox, oz); if (o < f[5]) h = lerp(f[4], h, smooth(0, 1, o / f[5])); }
  return Math.max(h, kind === 0 || kind === 6 ? Math.min(d * 0.05, 1) : 0.4);
}

// ---- roads -----------------------------------------------------------------
export interface RoadClass { w: number; lanes: number; walk: number; speed: number; grade: number; lane: number; city: boolean }
export const CLS: Record<string, RoadClass> = {
  av: { w: 15, lanes: 4, walk: 4, speed: 14, grade: 0.09, lane: 3.4, city: true },
  rua: { w: 11.4, lanes: 2, walk: 3, speed: 11, grade: 0.12, lane: 3.3, city: true },
  rod: { w: 12, lanes: 2, walk: 0, speed: 22, grade: 0.085, lane: 3.8, city: false },
  est: { w: 8, lanes: 2, walk: 0, speed: 14, grade: 0.15, lane: 3.4, city: false },
  terra: { w: 6, lanes: 2, walk: 0, speed: 9, grade: 0.14, lane: 2.7, city: false },
  /** steep and narrow, paved with stones */ pedra: { w: 7.4, lanes: 2, walk: 1.7, speed: 7, grade: 0.17, lane: 2.5, city: true },
};
export interface RoadDef { n: string; c: keyof typeof CLS; p: V2[]; curve?: boolean; /** cable-stayed, a low one of stone arches or of planks, hung from three leaping arches, from one mast like an X, from one like a diamond or from two pairs of masts that nothing joins, or carried by iron trusses, or a long hump of concrete high enough for ships, or held by one mast with a lookout on its head */ bridge?: boolean | 'mirante' | 'arco' | 'madeira' | 'saltos' | 'xis' | 'losango' | 'ferro' | 'pensil' | 'vao' | 'mastros'; walk?: [number, number] }
/** Gentle bend applied to the street grid so that avenues curve like a real city. */
export const warp = (p: V2): V2 => (CIDADE.dobra ? CIDADE.dobra(p) : p);
function dobra(p: V2): V2 { const [x, z] = p, m = smooth(-640, -540, z) * smooth(500, 420, z) * smooth(-150, 20, x) * (1 - 0.55 * smooth(640, 800, x)); return [x + m * 27 * Math.sin((z + 90) / 175), z + m * 20 * Math.sin((x - 250) / 165)]; }
const ns = (n: string, c: string, x: number, z0: number, z1: number): RoadDef => ({ n, c, p: [[x, z0], [x, z1]] });
const ew = (n: string, c: string, z: number, x0: number, x1: number): RoadDef => ({ n, c, p: [[x0, z], [x1, z]] });
const RUAS: RoadDef[] = [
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
  ...NOVAS_VIAS,
];

/** Named places used by missions, the phone GPS and the minimap. */
const LUGARES: Record<string, Lugar> = {
  amanha: { x: AMANHA.entrada, z: AMANHA.z, n: AMANHA.nome },
  zefa: { x: 214, z: 341, n: 'Bar da Zefa' }, praca: { x: 112, z: 362, n: 'Praça da Matriz' }, oficina: { x: 100, z: 270, n: 'Oficina Falcão' }, delegacia: { x: 448, z: 50, n: 'Delegacia Central' }, hospital: { x: 332, z: -150, n: 'Hospital São Telmo' }, mare: { x: 448, z: -50, n: 'Torre Maré Nova' },
  aeroporto: { x: 207, z: -720, n: 'Aeroporto de São Telmo' }, aeroclube: { x: 390, z: -735, n: 'Campo dos Ventos' }, hangar: { x: 520, z: -752, n: 'Hangar do Amaral' }, pista: { x: 270, z: -870, n: 'Pista 09/27' }, porto: { x: 120, z: 575, n: 'Cais do Norte' }, marina: { x: 650, z: 505, n: 'Marina' }, farol: { x: -932, z: 912, n: 'Farol da Ponta' }, mangue: { x: -470, z: 372, n: 'Mangue Velho' }, morro: { x: -345, z: -120, n: 'Alto da Candeia' }, campo: { x: -190, z: -200, n: 'Campinho' }, sirene: { x: -1040, z: -30, n: 'Torre das Sirenes' }, isle: { x: 645, z: 922, n: 'Ilha do Forte' }, mirante: { x: -1022, z: 175, n: 'Mirante da Serra' }, praia: { x: 850, z: 20, n: 'Orla Dourada' },
};
const PISTA: Pista = { x0: -180, x1: 720, z: -870, w: 32, y: 11 };

/** District name for the HUD. */
export const district = (x: number, z: number): string => CIDADE.bairro(x, z);
function bairro(x: number, z: number): string {
  const novo = bairroNovo(x, z); if (novo) return novo;
  if (hypot(x - ILHA.x, z - ILHA.z) < 210) return 'Ilha do Forte';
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
const ZONAS_ST: Zona[] = [
  { nome: 'Cidade Velha', x: 180, z: 370, hx: 270, hz: 120 }, { nome: 'Centro Novo', x: 380, z: -30, hx: 280, hz: 280 }, { nome: 'Orla Dourada', x: 765, z: -65, hx: 105, hz: 550 }, { nome: 'Vila das Dunas', x: 375, z: -450, hx: 285, hz: 140 },
  { nome: 'Sopé', x: 5, z: -30, hx: 95, hz: 280 }, { nome: 'Morro da Candeia', x: -350, z: -100, hx: 235, hz: 235 }, { nome: 'Cais do Norte', x: 90, z: 565, hx: 420, hz: 75 }, { nome: 'Marina', x: 650, z: 540, hx: 145, hz: 55 },
  ...BAIRROS_NOVOS,
];
export const zonaDe = (x: number, z: number): Zona | null => ZONAS.find((q) => q.nome === district(x, z) && Math.abs(x - q.x) < q.hx && Math.abs(z - q.z) < q.hz) ?? null;
export const outOfMap = (x: number, z: number) => Math.max(0, Math.max(X0 + 60 - x, x - (X0 + SIZE - 60), Z0 + 60 - z, z - (Z0 + SIZE - 60)));

// ---- the city in use
export const SAO_TELMO: Cidade = { id: 'saotelmo', nome: 'São Telmo', lajes: [[12, 497, 502, 639.6, 3.43, 'patio'], [548, 497, 770, 521, 3.44, 'calcada']], costa: COAST, ilha: ILHA, rios: [LAGOA], montes: MONTES, planos: PLANOS, ruas: RUAS, dobra, lugares: LUGARES, pista: PISTA, campo: { x: -178, y: 58, z: -203, l: 23.4, w: 14.6 }, bairro, zonas: ZONAS_ST, quadra: quadraTelmo, povo: POVO_NOVO };
export let CIDADE: Cidade = SAO_TELMO, ISLE: { x: number; z: number; r: number } = ILHA, HILLS = MONTES, FLATS = PLANOS, ROADS = RUAS, PLACES = LUGARES, RUNWAY: Pista = PISTA, ZONAS = ZONAS_ST;
/** The football pitch: beaten earth with lime lines. `l` and `w` are half sizes. */
export let PITCH = SAO_TELMO.campo!;
/** Puts another city in place. Everything that reads the map afterwards sees the new one. */
export function usaMapa(c: Cidade) { setGrid(c); CIDADE = c; ISLE = c.ilha ?? LONGE; HILLS = c.montes; FLATS = c.planos; ROADS = c.ruas; PLACES = c.lugares; RUNWAY = c.pista ?? { x0: 1e6, x1: 1e6, z: 1e6, w: 1, y: 0 }; ZONAS = c.zonas; PITCH = c.campo ?? { x: 1e6, y: 0, z: 1e6, l: 1, w: 1 }; buildCoast(); }
buildCoast();
export { clamp, sat };
