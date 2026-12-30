// Movements of real people (tools/mocap): walks and runs as one cycle, loops and single actions. The same set is shared by every character.
import { url } from '../core/assets.ts';
import { B, type Arr } from './rig.ts';

export interface Clip { name: string; n: number; fps: number; loop: boolean; /** walks and runs: speed (m/s, reference leg) and seconds per cycle */ v: number; t: number; /** rotations: frames x 21 bones x 4 */ q: Float32Array; /** shift of the hips from the rest pose, metres of the reference body */ h: Float32Array; /** bit 0: left foot on the ground, bit 1: right */ c: Uint8Array; /** gait phases of touchdown and toe-off, left and right */ on: [number, number]; off: [number, number] }
/** Bones the recordings drive, in the order of the file; `MIR` is the same list seen in a mirror. */
export let DRIVEN: number[] = []; let MIR: number[] = [], K = 0;
/** Height of the hips and length of the legs of the body the recordings were fitted to. */
export const REF = { hip: 0.988, leg: 0.902 };
const all = new Map<string, Clip>();
export const clip = (n: string): Clip => all.get(n)!;
export const has = (n: string) => all.has(n);

/** Undoes tools/mocap/build.py: gzip, two byte planes, zigzag, differences along time. */
export async function readMoves(buf: ArrayBuffer): Promise<void> {
  const raw = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), hl = raw[0] | (raw[1] << 8) | (raw[2] << 16), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + hl))) as { bones: string[]; hip: number; leg: number; total: number; clips: Record<string, { n: number; at: number; fps?: number; v?: number; t?: number; loop?: number }> };
  const lo = raw.subarray(4 + hl, 4 + hl + head.total), hi = raw.subarray(4 + hl + head.total), names = head.bones, bi = B as Record<string, number>; DRIVEN = names.map((b) => bi[b]); K = names.length; MIR = names.map((b) => names.indexOf(/L$/.test(b) ? b.slice(0, -1) + 'R' : /R$/.test(b) ? b.slice(0, -1) + 'L' : b)); REF.hip = head.hip; REF.leg = head.leg; all.clear();
  for (const [name, e] of Object.entries(head.clips)) {
    const n = e.n, q = new Float32Array(n * K * 4), h = new Float32Array(n * 3), c = new Uint8Array(n), W = K * 3 + 4; let at = e.at;
    for (let k = 0; k < W; k++) { let a = 0; for (let i = 0; i < n; i++, at++) { const u = lo[at] | (hi[at] << 8); a = ((a + ((u >>> 1) ^ -(u & 1))) << 16) >> 16; if (k < K * 3) q[(i * K + ((k / 3) | 0)) * 4 + (k % 3)] = a / 32767; else if (k < K * 3 + 3) h[i * 3 + k - K * 3] = a / 10000; else c[i] = a; } }
    for (let i = 0; i < q.length; i += 4) q[i + 3] = Math.sqrt(Math.max(0, 1 - q[i] * q[i] - q[i + 1] * q[i + 1] - q[i + 2] * q[i + 2]));
    const gait = e.v !== undefined, on: [number, number] = [0, .5], off: [number, number] = [.6, .1];
    // The recordings all start near the left heel strike. Keep each foot's
    // contact interval continuous across frame zero so it can be interpolated.
    if (gait) for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) {
      const bit = 1 << s;
      if (!((c[i] ^ c[(i + n - 1) % n]) & bit)) continue;
      const phase = (i - .5) / n;
      if (c[i] & bit) on[s] = phase;
      else off[s] = phase;
    }
    if (gait) for (let s = 0; s < 2; s++) if (off[s] < on[s]) off[s]++;
    all.set(name, { name, n, fps: e.fps ?? n / e.t!, loop: gait || !!e.loop, v: e.v ?? 0, t: e.t ?? n / e.fps!, q, h, c, on, off });
  }
}
export async function loadMoves(): Promise<void> { const r = await fetch(url('mov.bin')); if (!r.ok) throw new Error('mov.bin: ' + r.status); await readMoves(await r.arrayBuffer()); }

/** Mixes a clip into a pose with weight w (1 = replaces it); f is a fractional frame. Only the listed bones change; h is the shift of the hips. */
export function lay(c: Clip, f: number, w: number, q: Arr, h: number[] | null, only: Uint8Array | null = null, mirror = false) {
  if (w <= 0) return; const n = c.n; let i = Math.floor(f), u = f - i; if (c.loop) i = ((i % n) + n) % n; else if (i >= n - 1) { i = Math.max(0, n - 2); u = 1; } else if (i < 0) { i = 0; u = 0; } const j = c.loop ? (i + 1) % n : Math.min(n - 1, i + 1), Q = c.q, a0 = i * K * 4, b0 = j * K * 4, g = mirror ? -1 : 1;
  for (let k = 0; k < K; k++) {
    const o = DRIVEN[k]; if (only && !only[o]) continue; const m = (mirror ? MIR[k] : k) * 4, a = a0 + m, b = b0 + m, s = Q[a] * Q[b] + Q[a + 1] * Q[b + 1] + Q[a + 2] * Q[b + 2] + Q[a + 3] * Q[b + 3] < 0 ? -u : u, v = 1 - u; let x = Q[a] * v + Q[b] * s, y = (Q[a + 1] * v + Q[b + 1] * s) * g, z = (Q[a + 2] * v + Q[b + 2] * s) * g, r = Q[a + 3] * v + Q[b + 3] * s; const e = o * 4;
    if (w < 1) { const p = 1 - w, d = q[e] * x + q[e + 1] * y + q[e + 2] * z + q[e + 3] * r < 0 ? -w : w; x = q[e] * p + x * d; y = q[e + 1] * p + y * d; z = q[e + 2] * p + z * d; r = q[e + 3] * p + r * d; } const l = 1 / Math.hypot(x, y, z, r); q[e] = x * l; q[e + 1] = y * l; q[e + 2] = z * l; q[e + 3] = r * l;
  }
  if (h) { const H = c.h, x = (H[i * 3] * (1 - u) + H[j * 3] * u) * g, y = H[i * 3 + 1] * (1 - u) + H[j * 3 + 1] * u, z = H[i * 3 + 2] * (1 - u) + H[j * 3 + 2] * u; h[0] += (x - h[0]) * w; h[1] += (y - h[1]) * w; h[2] += (z - h[2]) * w; }
}
/** Shift of the hips at a fractional frame. */
export function shift(c: Clip, f: number, o: number[], mirror = false): number[] { const n = c.n; let i = Math.floor(f), u = f - i; if (c.loop) i = ((i % n) + n) % n; else if (i >= n - 1) { i = Math.max(0, n - 2); u = 1; } else if (i < 0) { i = 0; u = 0; } const j = c.loop ? (i + 1) % n : Math.min(n - 1, i + 1); for (let k = 0; k < 3; k++) o[k] = c.h[i * 3 + k] * (1 - u) + c.h[j * 3 + k] * u; if (mirror) o[0] = -o[0]; return o; }
/** Moves the recorded bones of pose a towards pose b: weight w for the legs and the hips, wu for everything above. */
export function fade(a: Arr, b: Arr, w: number, wu: number, top: Uint8Array) { for (let k = 0; k < K; k++) { const o = DRIVEN[k], v = top[o] ? wu : w, e = o * 4; if (v <= 0) continue; const p = 1 - v, d = a[e] * b[e] + a[e + 1] * b[e + 1] + a[e + 2] * b[e + 2] + a[e + 3] * b[e + 3] < 0 ? -v : v, x = a[e] * p + b[e] * d, y = a[e + 1] * p + b[e + 1] * d, z = a[e + 2] * p + b[e + 2] * d, r = a[e + 3] * p + b[e + 3] * d, l = 1 / Math.hypot(x, y, z, r); a[e] = x * l; a[e + 1] = y * l; a[e + 2] = z * l; a[e + 3] = r * l; } }
/** Is a foot (0 left, 1 right) on the ground at this frame? */
export function planted(c: Clip, f: number, side: number, mirror = false): boolean { const n = c.n; let i = Math.round(f); i = c.loop ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i)); return ((c.c[i] >> (mirror ? 1 - side : side)) & 1) === 1; }
