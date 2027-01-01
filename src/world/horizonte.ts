// The country beyond the edge of the map, for cities far from the sea: rings that widen up to the horizon. The same mesh is drawn and stood on.
import { CIDADE, N, SIZE, X0, Z0 } from './map.ts';
import type { Terrain } from './terrain.ts';

export interface Longe { pos: Float32Array; nor: Int8Array; idx: Uint32Array }
/** distance of each ring from the edge; the first one lies hidden below the map itself */
export const FIM_RELEVO = 4100, FIM_MARGEM = 180, JUNCAO = 380;
const RELEVO = [-14, 0, 16, 40, 72, 112, 165, 230, 315, 420, 560, 740, 980, 1300, 1750, 2350, 3100, FIM_RELEVO];
const MARGEM = [-4, 0, 45, 90, 135, FIM_MARGEM];
const malhas = new WeakMap<Terrain, Longe>();
const segmentos = () => CIDADE.longe ? 52 : N / 2;
/** Distance over which the seabed texture stops extrapolating the last
 * height sample of the urban grid. São Telmo already ends under water. */
export const faixaExterna = () => CIDADE.longe ? JUNCAO : CIDADE.id === 'saotelmo' ? 0 : FIM_MARGEM;
export function horizonte(ter: Terrain): Longe | null {
  if (!faixaExterna()) return null;
  const pronta = malhas.get(ter);
  if (pronta) return pronta;
  const D = CIDADE.longe ? RELEVO : MARGEM;
  const P: number[][] = [], n = segmentos(), x1 = X0 + SIZE, z1 = Z0 + SIZE;
  const lado = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number, mx: number, mz: number) => { for (let i = 0; i <= n; i++) P.push([ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, nx, nz]); for (let k = 1; k < 7; k++) { const a = (k / 7) * (Math.PI / 2), c = Math.cos(a), q = Math.sin(a); P.push([bx, bz, nx * c + mx * q, nz * c + mz * q]); } };
  lado(X0, Z0, x1, Z0, 0, -1, 1, 0); lado(x1, Z0, x1, z1, 1, 0, 0, 1); lado(x1, z1, X0, z1, 0, 1, -1, 0); lado(X0, z1, X0, Z0, -1, 0, 0, -1);
  const M = P.length, pos = new Float32Array(D.length * M * 3), nor = new Int8Array(D.length * M * 4), idx: number[] = [];
  const H = (x: number, z: number) => ter.perfilExterno(x, z);
  D.forEach((d, j) => P.forEach(([x, z, a, b], i) => {
    const o = j * M + i, px = x + a * d, pz = z + b * d, e = Math.max(4, d * 0.05), y = H(px, pz) - (d < 0 ? 0.9 : d < 1 ? 0.3 : 0), gx = (H(px + e, pz) - H(px - e, pz)) / (2 * e), gz = (H(px, pz + e) - H(px, pz - e)) / (2 * e), l = Math.hypot(gx, 1, gz); pos.set([px, y, pz], o * 3); nor.set([(-gx / l) * 127, 127 / l, (-gz / l) * 127, 0], o * 4);
    if (j + 1 < D.length) { const k = (i + 1) % M, A = o, B = j * M + k, C = A + M, E = B + M; idx.push(A, B, E, A, E, C); }
  }));
  const malha = { pos, nor, idx: new Uint32Array(idx) };
  malhas.set(ter, malha);
  return malha;
}

/** Locate one pair of triangles in the same strip used by the renderer
 * and Rapier. The corners are seven chords per quadrant, not square.
 * A fresh noise sample could differ from the road's real clearance by
 * tens of metres, in particular where the rings widen to a kilometre. */
export function alturaExterna(ter: Terrain, x: number, z: number): number {
  const D = CIDADE.longe ? RELEVO : MARGEM, n = segmentos();
  const dx = x - Math.max(X0, Math.min(X0 + SIZE, x));
  const dz = z - Math.max(Z0, Math.min(Z0 + SIZE, z));
  let d = Math.sqrt(dx * dx + dz * dz);
  if (d >= D[D.length - 1]) return -32;
  let lado: number, trecho: number;
  if (dx && dz) {
    lado = dx > 0 ? (dz < 0 ? 0 : 1) : (dz > 0 ? 2 : 3);
    const a = Math.abs(dx), b = Math.abs(dz), passo = Math.PI / 14;
    const ang = lado % 2 ? Math.atan2(b, a) : Math.atan2(a, b);
    const arco = Math.min(6, Math.floor(ang / passo));
    trecho = n + arco;
    // The radius at the middle of a chord is slightly shorter.
    d *= Math.cos(ang - (arco + .5) * passo) / Math.cos(passo * .5);
    if (d >= D[D.length - 1]) return -32;
  } else {
    lado = dz < 0 ? 0 : dx > 0 ? 1 : dz > 0 ? 2 : 3;
    const u = (lado % 2 ? z - Z0 : x - X0) / SIZE;
    trecho = Math.min(n - 1, Math.floor((lado < 2 ? u : 1 - u) * n));
  }
  let j = 1;
  while (D[j + 1] < d) j++;
  const { pos, idx } = horizonte(ter)!;
  const inicio = (j * 4 * (n + 7) + lado * (n + 7) + trecho) * 6;
  for (let k = inicio; k < inicio + 6; k += 3) {
    const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3;
    const u = pos[b] - pos[a], v = pos[b + 2] - pos[a + 2];
    const w = pos[c] - pos[a], q = pos[c + 2] - pos[a + 2];
    const det = u * q - v * w;
    if (!det) continue; // the inner edge of the first corner is a point
    const px = x - pos[a], pz = z - pos[a + 2];
    const s = (px * q - pz * w) / det, t = (pz * u - px * v) / det;
    if (k === inicio && s < 0) continue;
    return pos[a + 1] + s * (pos[b + 1] - pos[a + 1]) + t * (pos[c + 1] - pos[a + 1]);
  }
  return -32;
}
