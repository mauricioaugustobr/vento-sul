// Height field: natural relief plus carved roads. The physics, the mesh and every placement read the same grid.
import { clamp, hypot, lerp, sat, segDist2, segT, smooth } from '../core/math.ts';
import { CELL, CIDADE, N, SIZE, X0, Z0, baseHeight, coastDist, shore } from './map.ts';
import type { RoadNet } from './roads.ts';
import { alturaExterna, FIM_MARGEM, FIM_RELEVO, JUNCAO } from './horizonte.ts';

export class Terrain {
  private readonly stride = N + 1;
  h = new Float32Array(this.stride * this.stride);
  /** Signed distance to the shore, clamped to +-127 m. */
  d = new Float32Array(this.stride * this.stride);
  kind = new Uint8Array(this.stride * this.stride);
  /** 0 = untouched ground, 1 = under a road or block (the visual mesh dips there). */
  mask = new Uint8Array(this.stride * this.stride);

  constructor(net: RoadNet) { this.natural(); this.carve(net); }
  idx(i: number, j: number) { return j * this.stride + i; }

  private natural() {
    // exact shore distances on a coarse grid, refined only near the water
    const M = this.stride, K = 5, m = N / K + 1, cd = new Float32Array(m * m), ck = new Uint8Array(m * m);
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { cd[j * m + i] = coastDist(X0 + i * K * CELL, Z0 + j * K * CELL); ck[j * m + i] = shore.kind; }
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const u = i / K, v = j / K, a = Math.min(m - 2, u | 0), b = Math.min(m - 2, v | 0), q = b * m + a, fu = u - a, fv = v - b; let d = lerp(lerp(cd[q], cd[q + 1], fu), lerp(cd[q + m], cd[q + m + 1], fu), fv), k = ck[q]; const x = X0 + i * CELL, z = Z0 + j * CELL;
      if (Math.abs(d) < 130 || ck[q] !== ck[q + m + 1] || ck[q + 1] !== ck[q + m]) { d = coastDist(x, z); k = shore.kind; }
      const o = j * M + i; this.d[o] = clamp(d, -500, 500); this.kind[o] = k; this.h[o] = baseHeight(x, z, d, k);
    }
  }

  private carve(net: RoadNet) {
    const M = this.stride, w = new Float32Array(M * M).fill(1e9), y = new Float32Array(M * M), soft = new Float32Array(M * M);
    for (const e of net.edges) {
      if (e.bridge) continue; const sf = e.c.city ? 10 : 26, R = e.hw + Math.max(e.walk[0], e.walk[1]) + sf + 4;
      for (let k = 0; k + 1 < e.p.length; k++) {
        const a = e.p[k], b = e.p[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - R - X0) / CELL)), i1 = Math.min(N, Math.ceil((Math.max(a[0], b[0]) + R - X0) / CELL)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - R - Z0) / CELL)), j1 = Math.min(N, Math.ceil((Math.max(a[1], b[1]) + R - Z0) / CELL));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + i * CELL, z = Z0 + j * CELL, right = (x - a[0]) * -dz + (z - a[1]) * dx > 0, d = Math.sqrt(segDist2(x, z, a[0], a[1], b[0], b[1])) - e.hw - e.walk[right ? 0 : 1], o = j * M + i; if (d < R && d < w[o]) { w[o] = d; y[o] = lerp(e.y[k], e.y[k + 1], segT.t); soft[o] = sf; } }
      }
    }
    for (let o = 0; o < w.length; o++) { if (w[o] > soft[o] + 4) continue; const t = smooth(3.2, soft[o] + 4, w[o]), k = this.kind[o] === 0 && this.d[o] < 40 ? 0.6 : 0; this.h[o] = lerp(y[o], this.h[o], Math.min(1, t + k * (w[o] > 2 ? 1 : 0))); if (w[o] < -0.5) this.mask[o] = 1; }
  }

  /** Height on the exact triangle used by the physics height field (diagonal from the north-west to the south-east corner). */
  y(x: number, z: number): number {
    if (x < X0 || z < Z0 || x > X0 + SIZE || z > Z0 + SIZE) {
      if (CIDADE.longe || CIDADE.id !== 'saotelmo') return alturaExterna(this, x, z);
      if (Math.max(Math.abs(x), Math.abs(z-50)) > SIZE/2 + FIM_RELEVO) return -32;
    }
    const M = this.stride, u = clamp((x - X0) / CELL, 0, N - 1e-4), v = clamp((z - Z0) / CELL, 0, N - 1e-4), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * M + i, h = this.h, p = h[o], q = h[o + M + 1];
    return a > b ? p + (h[o + 1] - p) * a + (q - h[o + 1]) * b : p + (h[o + M] - p) * b + (q - h[o + M]) * a;
  }
  /** Sample the generating profile at a vertex. Camera, boats and vehicles
   * query the interpolated mesh through y() instead. */
  perfilExterno(x: number, z: number): number {
    const a = clamp(x, X0, X0 + SIZE), b = clamp(z, Z0, Z0 + SIZE), d = hypot(x - a, z - b);
    if (!d) return this.y(a, b);
    if (d >= (CIDADE.longe ? FIM_RELEVO : FIM_MARGEM)) return -32;
    if (!CIDADE.longe) return lerp(this.y(a, b), -32, smooth(0, FIM_MARGEM, d));
    const h = CIDADE.longe(x, z);
    if (d < JUNCAO) return lerp(this.y(a, b), h, smooth(0, JUNCAO, d));
    return lerp(h, -32, smooth(3100, FIM_RELEVO, d));
  }
  /** Unnormalised slope: out = [dh/dx, dh/dz]. */
  slope(x: number, z: number): number { const e = 3, a = (this.y(x + e, z) - this.y(x - e, z)) / (2 * e), b = (this.y(x, z + e) - this.y(x, z - e)) / (2 * e); return hypot(a, b); }
  shore(x: number, z: number): number { const i = clamp(Math.round((x - X0) / CELL), 0, N), j = clamp(Math.round((z - Z0) / CELL), 0, N); return this.d[this.idx(i, j)]; }
  kindAt(x: number, z: number): number { const i = clamp(Math.round((x - X0) / CELL), 0, N), j = clamp(Math.round((z - Z0) / CELL), 0, N); return this.kind[this.idx(i, j)]; }
}
export { sat };
