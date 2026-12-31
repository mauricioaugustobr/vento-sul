// Sea surface: six swell components and two shorter wind waves, evaluated identically by the GPU and by the boats.
import { BufferAttribute, BufferGeometry } from 'three';
import { clamp, smooth } from '../core/math.ts';
import { pisoMuseu } from './amanha.ts';
import { CIDADE } from './map.ts';
import type { Terrain } from './terrain.ts';

const G = 9.81;
/** direction (rad), wavelength (m), relative amplitude, phase */
const W: [number, number, number, number][] = [[0.35, 38, 1, 0], [0.75, 23, 0.62, 1.7], [-0.15, 14.5, 0.4, 4.1], [1.25, 9.2, 0.24, 2.6], [-0.7, 6.1, 0.13, 5.3], [2.1, 4.3, 0.07, 0.9]];
export class Sea {
  /** x, z wave numbers; angular speed; amplitude. Uploaded to the shader as they are. */
  wv = new Float32Array(24); wp = new Float32Array(24); amp = 0.6; time = 0; ter: Terrain;
  constructor(ter: Terrain) { this.ter = ter; const base = Math.PI - 0.5; W.forEach(([a, l, h, p], i) => { const k = (Math.PI * 2) / l; this.wv.set([Math.cos(base + a) * k, Math.sin(base + a) * k, Math.sqrt(G * k), h], i * 4); this.wp[i * 4] = p; }); }
  // Keep in sync with seaMask in glsl.ts. A small swell builds on a sandbar
  // and flattens again at the beach. Never add that swell in deep water.
  mask(x: number, z: number): number {
    const d = -this.ter.y(x, z);
    const shoal = smooth(-.16, .62, d) * (1 - smooth(.62, 3.6, d));
    return this.amp * (.1 + .9 * smooth(1, 13, d) + .21 * shoal);
  }
  /** Height of the surface; also writes the slope into `n`. */
  height(x: number, z: number, n?: { x: number; z: number }): number {
    const t = this.time, w = this.wv, m = this.mask(x, z); let h = 0, gx = 0, gz = 0; for (let i = 0; i < 24; i += 4) { const a = x * w[i] + z * w[i + 1] - w[i + 2] * t + this.wp[i], e = Math.exp(Math.sin(a) - 1), c = w[i + 3] * e * Math.cos(a); h += w[i + 3] * (e - 0.4658); gx += c * w[i]; gz += c * w[i + 1]; }
    // Same 2.10 m and 1.39 m wind waves as WAVES in the surface shader.
    // The angular speeds follow deep-water dispersion, sqrt(g * |k|).
    const a = x * 2.83 - z * .96 - t * 5.414, b = x * 1.42 + z * 4.29 - t * 6.658;
    const r = .025 * m / (m + .14);
    if (n) {
      const u = r * Math.cos(a), v = .52 * r * Math.cos(b);
      n.x = gx * m + 2.83 * u + 1.42 * v;
      n.z = gz * m - .96 * u + 4.29 * v;
    }
    return h * m + r * (Math.sin(a) + .52 * Math.sin(b));
  }
  /** Swimming pools: centre, turn, half size, height of the water. */ tanques: { x: number; z: number; r: number; hx: number; hz: number; y: number }[] = [];
  /** The pool a body is in, if any. */
  tanque(x: number, y: number, z: number) { for (const t of this.tanques) { if (y > t.y + 0.4 || y < t.y - 3) continue; const c = Math.cos(t.r), s = Math.sin(t.r), a = x - t.x, b = z - t.z; if (Math.abs(a * c - b * s) < t.hx && Math.abs(a * s + b * c) < t.hz) return t; } return null; }
  isWater(x: number, z: number): boolean {
    // The museum quay fills the water column, unlike a wooden jetty on stilts.
    return this.ter.y(x, z) < -.05 && (CIDADE.id !== 'saotelmo' || pisoMuseu(x, z) === undefined);
  }
}
/** Fixed basins share the water material, scene copy and draw call with the ocean. */
export interface Bacia { x: number; z: number; y: number; r: number; hx: number; hz: number; redonda?: boolean }
/** Polar grid: dense near the camera, reaching the horizon. */
export function seaGrid(rings = 110, seg = 128, far = 5200, bacias: Bacia[] = []): BufferGeometry {
  const p: number[] = [0, 0, 0], ix: number[] = []; for (let r = 1; r <= rings; r++) { const u = r / rings, R = (.165 + .735 * smooth(14, 59, r)) * r + far * Math.pow(u, 5.2); for (let s = 0; s < seg; s++) { const a = ((s + (r & 1) * 0.5) / seg) * Math.PI * 2; p.push(Math.cos(a) * R, 0, Math.sin(a) * R); } }
  const v = (r: number, s: number) => (r === 0 ? 0 : 1 + (r - 1) * seg + (s % seg)); for (let s = 0; s < seg; s++) ix.push(0, v(1, s + 1), v(1, s)); for (let r = 1; r < rings; r++) for (let s = 0; s < seg; s++) { const o = r & 1; if (o) ix.push(v(r, s), v(r + 1, s + 1), v(r + 1, s), v(r, s), v(r, s + 1), v(r + 1, s + 1)); else ix.push(v(r, s), v(r, s + 1), v(r + 1, s), v(r, s + 1), v(r + 1, s + 1), v(r + 1, s)); }
  for (const b of bacias) {
    const i = p.length / 3, c = Math.cos(b.r), s = Math.sin(b.r);
    const at = (x: number, z: number) => p.push(b.x + c*x + s*z, b.y, b.z - s*x + c*z);
    if (b.redonda) {
      at(0, 0);
      const n = 32;
      for (let k = 0; k < n; k++) {
        const a = k*2*Math.PI/n;
        at(Math.cos(a)*b.hx, Math.sin(a)*b.hz);
        ix.push(i, i+1+(k+1)%n, i+1+k);
      }
    } else {
      at(-b.hx, -b.hz); at(-b.hx, b.hz); at(b.hx, b.hz); at(b.hx, -b.hz);
      ix.push(i, i+1, i+2, i+2, i+3, i);
    }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); return g;
}
export { clamp };
