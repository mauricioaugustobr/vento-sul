// Small maths toolbox shared by the world generator, the physics and the AI. No DOM, no three.js.
export type V2 = [number, number];
export type V3 = [number, number, number];
export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const sat = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Frame-rate independent approach factor. */
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
export const approach = (v: number, to: number, step: number) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));
export const wrapPi = (a: number) => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const angDelta = (a: number, b: number) => wrapPi(b - a);
export const hypot = (x: number, y: number) => Math.sqrt(x * x + y * y);
export const dist2 = (ax: number, az: number, bx: number, bz: number) => { const x = ax - bx, z = az - bz; return x * x + z * z; };

/** Deterministic random generator (mulberry32). */
export class Rng {
  s: number;
  constructor(seed = 1) { this.s = seed >>> 0; }
  next(): number { let t = (this.s = (this.s + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a: number, b: number) { return a + (b - a) * this.next(); }
  int(n: number) { return Math.floor(this.next() * n); }
  pick<T>(a: readonly T[]): T { return a[this.int(a.length)]; }
  chance(p: number) { return this.next() < p; }
  /** Weighted choice: [[item, weight], ...]. */
  weighted<T>(a: readonly (readonly [T, number])[]): T { let s = 0; for (const q of a) s += q[1]; let r = this.next() * s; for (const q of a) { r -= q[1]; if (r <= 0) return q[0]; } return a[a.length - 1][0]; }
  shuffle<T>(a: T[]): T[] { for (let i = a.length - 1; i > 0; i--) { const j = this.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}
export const hash2 = (x: number, y: number) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Value noise in 0..1. */
export function noise2(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
export function fbm2(x: number, y: number, oct = 4): number { let a = 0.5, s = 0, n = 0; for (let i = 0; i < oct; i++) { s += a * noise2(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 5.7; a *= 0.5; } return s / n; }

/** Catmull-Rom (centripetal-ish) through points, resampled at roughly `step` metres. */
export function spline(p: readonly V2[], step: number, closed = false): V2[] {
  const n = p.length, out: V2[] = [];
  if (n < 3 && !closed) { const L = hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), k = Math.max(1, Math.ceil(L / step)); for (let i = 0; i <= k; i++) out.push([lerp(p[0][0], p[1][0], i / k), lerp(p[0][1], p[1][1], i / k)]); return out; }
  const at = (i: number): V2 => closed ? p[(i + n) % n] : i < 0 ? [2 * p[0][0] - p[1][0], 2 * p[0][1] - p[1][1]] : i >= n ? [2 * p[n - 1][0] - p[n - 2][0], 2 * p[n - 1][1] - p[n - 2][1]] : p[i];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), L = hypot(c[0] - b[0], c[1] - b[1]), k = Math.max(1, Math.ceil(L / step));
    const la = Math.max(1e-3, hypot(b[0] - a[0], b[1] - a[1])), lc = Math.max(1e-3, hypot(d[0] - c[0], d[1] - c[1]));
    // tangents scaled by neighbouring lengths avoid overshoot on uneven points
    const m1: V2 = [0, 1].map((q) => ((b[q] - a[q]) / la + (c[q] - b[q]) / L) * 0.5 * L) as V2, m2: V2 = [0, 1].map((q) => ((c[q] - b[q]) / L + (d[q] - c[q]) / lc) * 0.5 * L) as V2;
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2]; out.push([h[0] * b[0] + h[1] * m1[0] + h[2] * c[0] + h[3] * m2[0], h[0] * b[1] + h[1] * m1[1] + h[2] * c[1] + h[3] * m2[1]]); }
  }
  if (!closed) out.push([p[n - 1][0], p[n - 1][1]]);
  return out;
}
export function polyLen(p: readonly V2[]): number { let s = 0; for (let i = 1; i < p.length; i++) s += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
export function polyArea(p: readonly V2[]): number { let s = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
export function inPoly(p: readonly V2[], x: number, z: number): boolean { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
/** Squared distance from a point to a segment; writes the parameter t in `segT.t`. */
export const segT = { t: 0 };
export function segDist2(x: number, z: number, ax: number, az: number, bx: number, bz: number): number { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; const t = l > 0 ? sat(((x - ax) * dx + (z - az) * dz) / l) : 0; segT.t = t; const px = ax + dx * t - x, pz = az + dz * t - z; return px * px + pz * pz; }
/** Clip a convex-or-simple polygon against an axis-aligned half plane. axis 0 = x, 1 = z. */
export function clipAxis(p: V2[], axis: 0 | 1, v: number, keepGreater: boolean): V2[] {
  const o: V2[] = [], n = p.length, s = keepGreater ? 1 : -1;
  for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], da = (a[axis] - v) * s, db = (b[axis] - v) * s; if (da >= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
  return o;
}
/** Oriented box overlap in the ground plane. Boxes: [cx, cz, halfW, halfD, yaw]. */
export type Obb = [number, number, number, number, number];
export function obbHit(a: Obb, b: Obb, pad = 0): boolean {
  const ca = Math.cos(a[4]), sa = Math.sin(a[4]), cb = Math.cos(b[4]), sb = Math.sin(b[4]), dx = b[0] - a[0], dz = b[1] - a[1];
  // local x axis = (cos, -sin), local z axis = (sin, cos) in (x, z)
  // called millions of times while a city is laid out: no arrays here
  for (let k = 0; k < 4; k++) {
    const p = k === 0 ? ca : k === 1 ? sa : k === 2 ? cb : sb, q = k === 0 ? -sa : k === 1 ? ca : k === 2 ? -sb : cb, ra = a[2] * Math.abs(p * ca - q * sa) + a[3] * Math.abs(p * sa + q * ca), rb = b[2] * Math.abs(p * cb - q * sb) + b[3] * Math.abs(p * sb + q * cb);
    if (Math.abs(dx * p + dz * q) > ra + rb + pad) return false;
  }
  return true;
}
/** Uniform bucket grid used for neighbour searches. */
export class Buckets<T> {
  m = new Map<number, T[]>(); s: number;
  constructor(size: number) { this.s = size; }
  key(x: number, z: number) { return (Math.floor(x / this.s) + 4096) * 8192 + Math.floor(z / this.s) + 4096; }
  add(x: number, z: number, v: T) { const k = this.key(x, z); const a = this.m.get(k); if (a) a.push(v); else this.m.set(k, [v]); }
  addBox(x0: number, z0: number, x1: number, z1: number, v: T) { for (let x = Math.floor(x0 / this.s); x <= Math.floor(x1 / this.s); x++) for (let z = Math.floor(z0 / this.s); z <= Math.floor(z1 / this.s); z++) this.add((x + 0.5) * this.s, (z + 0.5) * this.s, v); }
  at(x: number, z: number): T[] { return this.m.get(this.key(x, z)) ?? EMPTY as T[]; }
  near(x: number, z: number, r: number, f: (v: T) => void) { for (let i = Math.floor((x - r) / this.s); i <= Math.floor((x + r) / this.s); i++) for (let j = Math.floor((z - r) / this.s); j <= Math.floor((z + r) / this.s); j++) { const a = this.m.get((i + 4096) * 8192 + j + 4096); if (a) for (const v of a) f(v); } }
}
const EMPTY: unknown[] = [];
