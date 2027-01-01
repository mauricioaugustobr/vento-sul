// Fine sea detail uses two spare alpha channels in the existing texture array.
// The field tiles in both directions. No extra image download or texture unit.
import { clamp, smooth } from '../core/math.ts';
import type { Auto } from '../actors/auto.ts';
import type { Boat } from '../physics/boat.ts';
import { U } from './materials.ts';

/** Project a periodic field of rays onto a flat sand bed. Areas where many
 * rays converge form the bright caustic lines. Each ray covers four texels. */
export function waterDetail(out: Uint8Array, n: number) {
  const area = n * n, light = new Float32Array(area);
  const direction = [[4, 3], [-2, 5], [6, -1], [-7, 4], [1, 7], [7, 7], [3, -10], [-10, -2], [11, 3], [9, -8]];
  const tables = direction.map(([a, b], i) => {
    const v = new Float32Array(n), gain = n * .086 / (a * a + b * b);
    for (let j = 0; j < n; j++) v[j] = gain * Math.sin(j * 2 * Math.PI / n + i * 2.39);
    return v;
  });
  const mask = n - 1; // atlas widths are powers of two
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let u = x, v = y;
    for (let k = 0; k < direction.length; k++) {
      const a = direction[k][0], b = direction[k][1], d = tables[k][(x * a + y * b) & mask];
      u += a * d; v += b * d;
    }
    const i = Math.floor(u), j = Math.floor(v), dx = u - i, dy = v - j;
    const j0 = (j & mask) * n, j1 = ((j + 1) & mask) * n, i0 = i & mask, i1 = (i + 1) & mask;
    light[i0 + j0] += (1 - dx) * (1 - dy); light[i1 + j0] += dx * (1 - dy);
    light[i0 + j1] += (1 - dx) * dy; light[i1 + j1] += dx * dy;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = x + y * n;
    const a = light[i] * 4 + light[((x + 1) & mask) + y * n] + light[((x - 1) & mask) + y * n]
      + light[x + ((y - 1) & mask) * n] + light[x + ((y + 1) & mask) * n];
    out[(area * 5 + i) * 4 + 3] = Math.min(255, a * 7.8);
    // A second, finer threshold makes the broken edges of patches of foam.
    out[(area * 13 + i) * 4 + 3] = Math.min(255, Math.max(0, (a - 5) * 24));
  }
}

/** Closest waterlines, sorted front to back. Sleeping craft remain at the
 * mooring. Speed controls the bow wash once the player takes the helm. */
export function waterlines(autos: readonly Auto[]) {
  const hull = U.uHull.value, wash = U.uWash.value;
  let count = 0;
  for (const a of autos) {
    if (a.kind !== 'barco' || a.gone || a.dist >= 42 || Math.abs(a.p.y) > 2.4) continue;
    let i = count;
    while (i && wash[4 * (i - 1) + 2] > a.dist) i--;
    if (i === 4) continue;
    if (i < count) {
      hull.copyWithin(4 * i + 4, 4 * i, 4 * count);
      wash.copyWithin(4 * i + 4, 4 * i, 4 * count);
    }
    const offset = i * 4, b = a.v.b, m = a.v.model;
    hull[offset] = a.p.x; hull[offset + 1] = a.p.z;
    hull[offset + 2] = b.f.x * 2 / m.L; hull[offset + 3] = b.f.z * 2 / m.L;
    wash[offset] = b.f.z * 2 / m.W; wash[offset + 1] = -b.f.x * 2 / m.W;
    wash[offset + 2] = a.dist;
    wash[offset + 3] = smooth(1, 12, a.v.speedAbs) * clamp(b.u.y, 0, 1) * (a.v as Boat).wake;
    count = Math.min(4, count + 1);
  }
  U.uBoats.value = count;
}

/** Only resolve the scene when looking at the water from above and close
 * enough for the bottom to contribute. Fade before dropping the extra pass. */
export function refracao(margem: number, altura: number, mergulho: boolean) {
  // Below the deepest trough, a dry camera is inside a tunnel.
  return mergulho ? 0 : smooth(112, 75, margem) * smooth(76, 45, altura) * smooth(-2.85, -2.28, altura);
}

/** Close to a swimmer at the surface, reuse the same scene copy to show
 * the body mirrored on the underside. Ordinary dives need no extra copy. */
export function reflexoNadador(olho: { x: number; y: number; z: number }, nadador: { x: number; y: number; z: number }) {
  if (nadador.z <= .001 || olho.y < -6) return 0;
  return nadador.z * smooth(6, 3.7, Math.hypot(olho.x - nadador.x, olho.z - nadador.y, Math.min(0, olho.y)));
}

/** Four independent impact points. Each ripple stays at the hand entry
 * position in world space even while the swimmer and camera move on. */
export class Bracadas {
  readonly pontos = new Float32Array(16);
  private i = 0;
  tocar(x: number, z: number, t: number, velocidade: number) {
    const a = this.pontos, i = this.i;
    a[i] = x; a[i + 1] = z; a[i + 2] = t;
    a[i + 3] = smooth(.4, 3.5, velocidade);
    this.i = (i + 4) % a.length;
  }
}
