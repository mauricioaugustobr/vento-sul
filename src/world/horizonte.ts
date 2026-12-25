// The country beyond the edge of the map, for cities far from the sea: rings that widen up to the horizon. The same mesh is drawn and stood on.
import { CIDADE, SIZE, X0, Z0 } from './map.ts';
import type { Terrain } from './terrain.ts';

export interface Longe { pos: Float32Array; nor: Int8Array; idx: Uint32Array }
/** distance of each ring from the edge; the first one lies hidden below the map itself */
const D = [-14, 0, 16, 40, 72, 112, 165, 230, 315, 420, 560, 740, 980, 1300, 1750, 2350, 3100, 4100];
export function horizonte(ter: Terrain): Longe | null {
  if (!CIDADE.longe) return null; const P: number[][] = [], n = 52, x1 = X0 + SIZE, z1 = Z0 + SIZE;
  const lado = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number, mx: number, mz: number) => { for (let i = 0; i <= n; i++) P.push([ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, nx, nz]); for (let k = 1; k < 7; k++) { const a = (k / 7) * (Math.PI / 2), c = Math.cos(a), q = Math.sin(a); P.push([bx, bz, nx * c + mx * q, nz * c + mz * q]); } };
  lado(X0, Z0, x1, Z0, 0, -1, 1, 0); lado(x1, Z0, x1, z1, 1, 0, 0, 1); lado(x1, z1, X0, z1, 0, 1, -1, 0); lado(X0, z1, X0, Z0, -1, 0, 0, -1);
  const M = P.length, pos = new Float32Array(D.length * M * 3), nor = new Int8Array(D.length * M * 4), idx: number[] = [], H = (x: number, z: number) => ter.y(x, z);
  D.forEach((d, j) => P.forEach(([x, z, a, b], i) => {
    const o = j * M + i, px = x + a * d, pz = z + b * d, e = Math.max(4, d * 0.05), y = H(px, pz) - (d < 0 ? 0.9 : d < 1 ? 0.3 : 0), gx = (H(px + e, pz) - H(px - e, pz)) / (2 * e), gz = (H(px, pz + e) - H(px, pz - e)) / (2 * e), l = Math.hypot(gx, 1, gz); pos.set([px, y, pz], o * 3); nor.set([(-gx / l) * 127, 127 / l, (-gz / l) * 127, 0], o * 4);
    if (j + 1 < D.length) { const k = (i + 1) % M, A = o, B = j * M + k, C = A + M, E = B + M; idx.push(A, B, E, A, E, C); }
  })); return { pos, nor, idx: new Uint32Array(idx) };
}
