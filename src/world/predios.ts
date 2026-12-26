// The buildings one can enter: measures of the models in tools/blender/builds.py (checked against the packed models by tests/predios.test.ts), their windows, balconies and roofs.
import { CIDADE } from './map.ts';
import { PREFABS } from './prefabs.ts';

export type Uso = 'lar' | 'hotel' | 'firma' | 'navio';
export type Caixa = [number, number, number, number, number, number, number]; // centre, half size, yaw
/** Window seen from inside a storey: from a to b along the wall, y0 to y1 above the floor. */
export type Janela = [number, number, number, number];
export interface Predio {
  uso: Uso; /** width, depth, where the middle of the body lies */ w: number; d: number; zc: number; /** height of the ground floor and of each storey above it */ h0: number; fh: number; n: number;
  /** middle of the lift door and the wall it is in; the shaft lies behind (towards -z) */ xk: number; zk: number; /** machine room on the roof: half width, depth, height */ mw: number; md: number; mh: number;
  /** opening in the front of the ground floor, x0 x1 y1, and where its glass stands */ porta: [number, number, number, number]; est: 'colonial' | 'sacada' | 'curvo' | 'brise' | 'pilotis' | 'tijolinho' | 'onda' | 'deco' | 'reto' | 'vidro' | 'degraus' | 'redonda' | 'aletas'; /** air conditioners on the roof */ ar: [number, number][]; /** metres per second of the lift */ v: number;
}
const lar = (w: number, d: number, n: number, est: Predio['est'], xk: number, zk: number, porta: Predio['porta'], ar: Predio['ar']): Predio => ({ uso: 'lar', w, d, zc: 0, h0: 4.2, fh: 3.05, n, xk, zk, mw: 2, md: 3.4, mh: 2.86, porta, est, ar, v: 2.5 });
const hot = (w: number, d: number, n: number, est: Predio['est'], xk: number, zk: number, porta: Predio['porta'], ar: Predio['ar']): Predio => ({ uso: 'hotel', w, d, zc: -1.2, h0: 5, fh: 3.15, n, xk, zk, mw: 2, md: 3.4, mh: 2.86, porta, est, ar, v: 3.4 });
const tor = (w: number, d: number, n: number, est: Predio['est'], mw: number, zk: number): Predio => ({ uso: 'firma', w, d, zc: 0, h0: 9, fh: 3.7, n, xk: 0, zk, mw, md: zk * 2, mh: 3.6, porta: [-3.4, 3.4, 4.5, (d + 3) / 2 - 0.25], est, ar: [], v: 7 });
export const PREDIOS: Record<string, Predio> = {
  pre_a: lar(17, 14, 9, 'sacada', 0.63, -0.82, [0.35, 3.9, 3, 6.8], [[3.39, 3.2], [5.11, 0.47], [0.35, 2.47], [-5.36, 3.33]]), pre_b: lar(21, 14, 11, 'brise', -1.97, -0.82, [-1.75, 1.75, 3, 6.8], [[-6.73, 1.59], [2.38, 2.96], [-5.29, 2.34], [2.56, 2.29], [2.01, 4.88]]), pre_c: lar(24, 13, 8, 'pilotis', -2.92, -0.64, [-4.37, 4.37, 3.2, 2.53], [[-1.16, 2.38], [-5.88, 3.51], [-6.68, 1.99], [0.29, 2.16], [1.5, 3.52]]),
  pre_d: lar(14, 14, 7, 'tijolinho', 0.45, -0.82, [-1.98, 1.98, 3, 6.8], [[-1.24, 4.1], [-3.28, 4.43], [0.44, 4.57], [-0.23, 2.33]]), pre_e: lar(15, 15, 14, 'curvo', 0.64, -1, [0.35, 3.4, 3, 7.3], [[-4.24, 3.83], [1.46, 2.22], [3.22, 1.29], [-1.18, 4.37]]), pre_f: lar(18, 13, 5, 'tijolinho', -0.68, -0.64, [0.35, 4.15, 3, 6.3], [[6.32, 3.06], [2.26, 1.72], [2.33, 0.8], [-5.81, 4.02]]),
  hot_a: hot(38, 15, 12, 'onda', 0.13, -2.2, [-2.32, 2.32, 3.9, 6.05], [[12.32, -0.17], [12.27, 0.69], [-2.1, 3.32], [-2.49, 1.9], [-12.93, 2.94], [1.04, 0.78], [7.89, 0.65], [-1.27, -0.22]]), hot_b: hot(32, 15, 9, 'deco', -2.29, -2.2, [-1.89, 1.89, 3.9, 6.05], [[-4.64, 3.25], [-9.4, 2.16], [5.27, 0.06], [-10.25, 0.5], [3.63, 1.97], [-8.06, 1.31], [3.9, 1.26]]), hot_c: hot(28, 14, 15, 'reto', -3.48, -2.02, [-1.6, 1.6, 3.9, 5.55], [[-5.31, 2.9], [1.66, -0.47], [-1.35, 1.36], [-6.86, 2.58], [-7.79, 0.94], [0.34, 1.13]]),
  sol_a: hot(32, 15, 3, 'colonial', -2.29, -2.2, [-1.89, 1.89, 3.9, 6.05], []), hot_n: hot(32, 15, 4, 'colonial', -2.29, -2.2, [-1.89, 1.89, 3.9, 6.05], []),
  tor_g: tor(22, 30, 27, 'vidro', 5.5, 7.5),
  tor_a: tor(26, 26, 27, 'vidro', 6.5, 6.5), tor_b: tor(30, 28, 24, 'degraus', 4.5, 4.2), tor_c: tor(25, 25, 21, 'redonda', 6.25, 6.25), tor_d: tor(28, 22, 18, 'aletas', 7, 5.5), tor_e: tor(22, 30, 33, 'vidro', 5.5, 7.5),
};
/** Height of a level above the base: 0 = ground floor, n + 1 = the roof. */
export const piso = (p: Predio, k: number) => (k <= 0 ? 0 : p.h0 + p.fh * (k - 1) + 0.02);
export const teto = (p: Predio) => p.h0 + p.fh * p.n;
/** Outline of a storey of a tower, counter-clockwise from above seen with +x left: rounded box, or a circle. */
export function planta(p: Predio, k: number): { w: number; d: number; r: number; redonda: boolean; peitoril: number } {
  if (p.est === 'degraus') { const a = Math.floor(p.n * 0.46), b = Math.floor(p.n * 0.32), s = k <= a ? 1 : k <= a + b ? 0.8 : 0.6; return { w: p.w * s, d: p.d * s, r: 0.4, redonda: false, peitoril: 0.97 }; }
  return { w: p.w, d: p.d, r: p.est === 'aletas' ? 0.1 : 1.2, redonda: p.est === 'redonda', peitoril: p.est === 'redonda' ? 1.08 : p.est === 'aletas' ? 0.93 : 0.77 };
}
const bays = (p: Predio) => (p.uso === 'hotel' ? Math.round(p.w / 3.8) : Math.max(3, Math.round(p.w / 3.4)));
/** Windows of a storey above the ground: front, back, left (+x) and right walls, and how far behind the wall face the glass stands. */
export function janelas(p: Predio): { F: Janela[]; T: Janela[]; L: Janela[]; f: number; faixa: boolean } {
  const n = bays(p), b = p.w / n, F: Janela[] = [], T: Janela[] = [], L: Janela[] = [], hotel = p.uso === 'hotel', ribbon = p.est === 'brise' || p.est === 'pilotis';
  for (let i = 0; i < n; i++) { const c = -p.w / 2 + b * (i + 0.5); if (ribbon) F.push([c - b / 2 + (i ? 0.04 : 0.12), c + b / 2 - (i < n - 1 ? 0.04 : 0.12), p.est === 'brise' ? 0.97 : 0.92, p.est === 'brise' ? 2.6 : 2.48]); else { const w = p.est === 'colonial' ? 1.5 : hotel ? b * 0.8 : p.est === 'tijolinho' ? 1.7 : b * 0.74; F.push([c - w / 2, c + w / 2, hotel ? 0.06 : p.est === 'tijolinho' ? 0.88 : 0.08, p.est === 'colonial' ? 2.5 : hotel ? 2.36 : 2.33]); } T.push([c - (hotel ? 0.65 : 0.625), c + (hotel ? 0.65 : 0.625), 0.98, hotel ? 2.28 : 2.18]); }
  const m = hotel ? 3 : Math.max(2, Math.round(p.d / 3.6)), e = hotel ? 1 : 0.8, w = hotel ? 0.55 : 0.65, q = (p.d - 2 * e) / m; for (let i = 0; i < m; i++) { const c = p.zc - p.d / 2 + e + q * (i + 0.5); L.push([c - w, c + w, 0.98, hotel ? 2.28 : 2.23]); }
  return { F, T, L, f: p.est === 'brise' ? 0.05 : p.est === 'pilotis' ? 0.1 : 0.13, faixa: ribbon };
}
/** Balcony in front of window i of storey k (1 = first above the ground): from a to b, how deep, glass or solid. */
export function sacada(p: Predio, i: number, k: number): { a: number; b: number; e: (x: number) => number } | null {
  const n = bays(p), b = p.w / n, a0 = -p.w / 2 + b * i; if (p.est === 'curvo' || (p.est === 'sacada' && !(n > 3 && i % 3 === 1))) return { a: a0 + 0.15, b: a0 + b - 0.15, e: () => 1.35 };
  if (p.uso !== 'hotel') return null; if (p.est === 'colonial') { const c = a0 + b / 2; return { a: c - 0.97, b: c + 0.97, e: () => 0.62 }; } const f = k - 1; return { a: a0 + 0.07, b: a0 + b - 0.07, e: p.est === 'onda' ? (x) => 1.45 + 0.75 * Math.sin(((x + p.w / 2) / p.w) * 4 * Math.PI + f * 0.55) : p.est === 'deco' ? (x) => (Math.abs(x) < p.w * 0.14 ? 2 : 1.2) : () => 1.5 };
}
export const vaos = bays;

/** Boxes of the outside: body up to the slab of the roof, parapet, machine room, air conditioners. */
export function casco(n: string): Caixa[] {
  const p = PREDIOS[n], H = teto(p), o: Caixa[] = [], box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, r = 0) => o.push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, r]);
  const beiral = (w: number, d: number, zc: number, y: number, h: number, t = 0.2) => { box(-w / 2, w / 2, y, y + h, zc + d / 2 - t, zc + d / 2); box(-w / 2, w / 2, y, y + h, zc - d / 2, zc - d / 2 + t); box(w / 2 - t, w / 2, y, y + h, zc - d / 2 + t, zc + d / 2 - t); box(-w / 2, -w / 2 + t, y, y + h, zc - d / 2 + t, zc + d / 2 - t); };
  if (p.uso === 'firma') {
    box(-p.w / 2 - 1.5, p.w / 2 + 1.5, 0, p.h0, -p.d / 2 - 1.5, p.d / 2 + 1.5); let y = p.h0; if (p.est === 'degraus') { for (const [s, f] of [[1, 11], [0.8, 7], [0.6, 6]]) { box((-p.w * s) / 2, (p.w * s) / 2, y, y + f * p.fh, (-p.d * s) / 2, (p.d * s) / 2); y += f * p.fh; } beiral(p.w * 0.6, p.d * 0.6, 0, H, 1.1, 0.24); }
    else if (p.est === 'redonda') { const R = p.w / 2, m = 16; o.push([0, (y + H) / 2, 0, R * 0.924, (H - y) / 2, R * 0.383, 0], [0, (y + H) / 2, 0, R * 0.383, (H - y) / 2, R * 0.924, 0], [0, (y + H) / 2, 0, R * 0.707, (H - y) / 2, R * 0.707, 0], [0, (y + H) / 2, 0, R * 0.924, (H - y) / 2, R * 0.383, Math.PI / 4], [0, (y + H) / 2, 0, R * 0.383, (H - y) / 2, R * 0.924, Math.PI / 4]); for (let i = 0; i < m; i++) { const a = ((i + 0.5) / m) * 2 * Math.PI, r = R - 0.3; o.push([Math.sin(a) * r, H + 0.55, Math.cos(a) * r, R * 0.2, 0.55, 0.12, a]); } }
    else { box(-p.w / 2, p.w / 2, y, H, -p.d / 2, p.d / 2); beiral(p.w, p.d, 0, H, 1.1, 0.24); }
    box(-p.mw, p.mw, H, H + p.mh, p.zk - p.md, p.zk); return o;
  }
  if (p.est === 'pilotis') { box(-6.24, 6.24, 0, p.h0, -4.615, 2.535); box(-p.w / 2, p.w / 2, p.h0 - 0.4, H, -p.d / 2, p.d / 2); for (let i = 0; i < 7; i++) for (const z of [5.6, -5.6]) { const x = -11 + (22 * i) / 6; box(x - 0.25, x + 0.25, 0, p.h0 - 0.4, z - 0.25, z + 0.25); } } else box(-p.w / 2, p.w / 2, 0, H, p.zc - p.d / 2, p.zc + p.d / 2);
  if (p.est === 'deco') for (const [w, h, e] of [[0.28, 3.2, 1.05], [0.18, 6, 1.15], [0.08, 9.2, 1.25]]) box((-p.w * w) / 2, (p.w * w) / 2, H, H + h, 5.9 - e, 5.9 + e);
  beiral(p.w, p.d, p.zc, H, 0.9, 0.18); box(p.xk - p.mw, p.xk + p.mw, H, H + p.mh, p.zk - p.md, p.zk); for (const [x, z] of p.ar) box(x - 0.55, x + 0.55, H, H + 0.85, z - 0.4, z + 0.4); return o;
}
for (const n of Object.keys(PREDIOS)) if (PREFABS[n]) PREFABS[n].col = casco(n);

/** Trees, rivers, peoples and places of the 26 states and the Federal District: names on the doors of São Telmo. */
export const NOMES: Record<Uso, string[]> = {
  lar: ['Araucária', 'Ipê Amarelo', 'Jalapão', 'Marajó', 'Mandacaru', 'Buriti', 'Jacarandá', 'Lençóis', 'Pantanal', 'Itacaré', 'Tapajós', 'Seringueira', 'Caraíva', 'Diamantina', 'Chapada', 'Sertaneja', 'Cambará', 'Tambaú', 'Guaporé', 'Canoa Quebrada', 'Veredas', 'Aroeira', 'Umbuzeiro', 'Igarapé', 'Monte Roraima', 'Pampa', 'Curumim', 'Dona Zefinha', 'Vila Rica', 'Juazeiro', 'Cataratas', 'Boa Esperança', 'Dona Iracema', 'Velho Chico', 'Maria Bonita', 'Oiapoque', 'Solar do Cerrado', 'Paranoá', 'Mirante da Serra', 'Jangadeiro'],
  hotel: ['Copa Azul', 'Miramar', 'Duna Palace', 'Aurora', 'Sol Poente', 'Costa Salitre'], navio: ['Rainha do Atlântico'], firma: ['Torre Carcará', 'Torre Candeia', 'Torre Atlântica', 'Torre São Telmo', 'Torre Vitória-Régia'],
};
/** The name is on the building for good: the same place always gives the same one. */
export function nomeDe(n: string, x: number, z: number, seed: number): string { const u = PREDIOS[n].uso, L = u === 'hotel' && CIDADE.placas?.hotel ? CIDADE.placas.hotel : NOMES[u]; if (n.startsWith('sol')) return CIDADE.placas?.grande ?? 'Grande Hotel'; if (u === 'hotel') return L[Math.floor(seed * 6)] ?? L[0]; if (u === 'firma') return CIDADE.placas?.torres?.[n[4]] ?? L['abcde'.indexOf(n[4])] ?? 'Torre'; return L[Math.abs(Math.round(x * 7.3) * 31 + Math.round(z * 5.1) * 17) % L.length]; }
