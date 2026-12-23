// Small sound toolkit. Every effect of the game is calculated from these pieces: there are no recordings to download or to license.
export const SR = 44100;
export type Buf = Float32Array;
export type Kind = 'lp' | 'hp' | 'bp';
const TAU = Math.PI * 2;
let s = 1;
export const seed = (n: number) => { s = Math.imul(n + 1, 2654435761) >>> 0 || 1; for (let i = 0; i < 6; i++) rnd(); };
export const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
export const rr = (a: number, b: number) => a + (b - a) * rnd();
export const buf = (t: number) => new Float32Array(Math.max(1, Math.round(t * SR)));

/** Second-order filter in place; the frequency glides from f to f2 over the length of the sound. */
export function filt(x: Buf, kind: Kind, f: number, q = 0.707, f2 = f): Buf {
  let a1 = 0, a2 = 0, b0 = 1, b1 = 0, b2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0; const n = x.length, glide = f2 !== f;
  for (let i = 0; i < n; i++) {
    if (i === 0 || (glide && (i & 31) === 0)) { const w = (TAU * Math.min(SR * 0.46, f * Math.pow(f2 / f, i / n))) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al; a1 = (-2 * c) / a0; a2 = (1 - al) / a0; if (kind === 'lp') { b1 = (1 - c) / a0; b0 = b2 = b1 / 2; } else if (kind === 'hp') { b1 = -(1 + c) / a0; b0 = b2 = -b1 / 2; } else { b0 = al / a0; b1 = 0; b2 = -b0; } }
    const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y;
  } return x;
}
/** Attack, optional hold and exponential decay. */
export function env(x: Buf, att: number, dec: number, hold = 0): Buf { const A = att * SR, H = A + hold * SR, k = 1 / (dec * SR); for (let i = 0; i < x.length; i++) x[i] *= i < A ? i / A : i < H ? 1 : Math.exp(-(i - H) * k); return x; }
export const white = (t: number): Buf => { const x = buf(t); for (let i = 0; i < x.length; i++) x[i] = rnd() * 2 - 1; return x; };
export const brown = (t: number): Buf => { const x = buf(t); let v = 0; for (let i = 0; i < x.length; i++) { v = v * 0.996 + (rnd() * 2 - 1) * 0.06; x[i] = v; } return x; };
/** Filtered noise burst. */
export const nz = (t: number, dec: number, kind: Kind, f: number, q = 0.707, f2 = f, att = 0.0006): Buf => env(filt(white(t), kind, f, q, f2), att, dec);
/** Sine that falls (or climbs) from f0 to f1; k is how fast it gets there. */
export function tone(t: number, f0: number, f1: number, k: number, dec: number, att = 0.001, harm = 0): Buf { const x = buf(t); let p = 0; for (let i = 0; i < x.length; i++) { p += (TAU * (f1 + (f0 - f1) * Math.exp((-i / SR) * k))) / SR; x[i] = Math.sin(p) + (harm ? harm * Math.sin(p * 2) + harm * 0.5 * Math.sin(p * 3) : 0); } return env(x, att, dec); }
/** Struck object: a sum of ringing partials [frequency, level, decay]. */
export function modes(t: number, l: number[][], att = 0.0003): Buf { const x = buf(t); for (const [f, a, d] of l) { const w = (TAU * f) / SR, p = rnd() * 0.6; for (let i = 0, k = Math.exp(-1 / (d * SR)), g = a; i < x.length && g > 1e-5; i++, g *= k) x[i] += Math.sin(p + w * i) * g; } const A = att * SR; for (let i = 0; i < A; i++) x[i] *= i / A; return x; }
export function put(o: Buf, x: Buf, t = 0, g = 1): Buf { const a = Math.round(t * SR); for (let i = Math.max(0, -a), n = Math.min(x.length, o.length - a); i < n; i++) o[a + i] += x[i] * g; return o; }
export const mix = (t: number, ...l: [Buf, number?, number?][]): Buf => { const o = buf(t); for (const [x, at = 0, g = 1] of l) put(o, x, at, g); return o; };
/** Dense, dark tail of an open place or a room. */
export function verb(x: Buf, secs: number, damp: number, wet: number): Buf {
  const o = new Float32Array(x.length + Math.round(secs * SR)), D = [1557, 1617, 1491, 1422, 1277, 1356], sum = new Float32Array(o.length); for (const d of D) { const L = new Float32Array(d), g = Math.pow(0.001, d / SR / secs); let lp = 0; for (let i = 0, k = 0; i < o.length; i++, k = k + 1 === d ? 0 : k + 1) { const y = L[k]; lp += (y - lp) * damp; L[k] = (i < x.length ? x[i] : 0) + lp * g; sum[i] += y; } }
  for (const d of [225, 556, 441]) { const L = new Float32Array(d); for (let i = 0, k = 0; i < o.length; i++, k = k + 1 === d ? 0 : k + 1) { const b = L[k], v = sum[i]; sum[i] = b - v * 0.5; L[k] = v + b * 0.5; } } for (let i = 0; i < o.length; i++) o[i] = (i < x.length ? x[i] : 0) + (sum[i] * wet) / D.length; return o;
}
export const slap = (o: Buf, l: [number, number][], f = 2200): Buf => { const d = filt(o.slice(), 'lp', f); for (const [t, g] of l) put(o, d, t, g); return o; };
/** Soft clipping, level and clean ends. */
export function fin(x: Buf, peak = 0.9, drive = 0, fade = 0.012): Buf { filt(x, 'hp', 26); let m = 1e-9; for (const v of x) { const a = Math.abs(v); if (a > m) m = a; } if (drive) { const k = drive / m, n = Math.tanh(drive); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / n; m = 1; } const g = peak / m, F = Math.min(x.length, Math.round(fade * SR)); for (let i = 0; i < x.length; i++) x[i] *= g; for (let i = 0; i < F; i++) x[x.length - 1 - i] *= i / F; return x; }
/** Turns a stretch of sound into one that repeats without a seam: the extra end is blended into the start. */
export function seam(x: Buf, cross: number, peak = 0.8): Buf { const c = Math.round(cross * SR), n = x.length - c, o = x.slice(0, n); for (let i = 0; i < c; i++) { const k = i / c; o[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k); } let m = 1e-9; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) o[i] *= peak / m; return o; }
/** Filters a sound that repeats, with the state of the end carried into the start. */
export function ring(x: Buf, f: (y: Buf) => Buf): Buf { const n = x.length, y = new Float32Array(n * 2); y.set(x); y.set(x, n); f(y); return y.slice(n); }
