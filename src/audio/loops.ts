// Sounds that go on: engines, tyres, wind, rain, sea, city, birds, sirens. Each one repeats without a seam.
import { SR, brown, buf, env, filt, fin, modes, nz, put, ring, rnd, rr, seam, tone, white, type Buf } from './dsp.ts';
import { TEXTURAS } from './detalhes.ts';
import type { MotorBR } from './motores.ts';
import { assobio, eixoHibrido, ronco } from './ronco.ts';

const TAU = Math.PI * 2;
/** Slow random curve between 0 and 1 with about `per` changes per second. */
const drift = (n: number, per: number): Buf => { const o = new Float32Array(n), st = SR / per; let a = rnd(), b = rnd(), k = 0; for (let i = 0; i < n; i++) { if (k >= st) { k -= st; a = b; b = rnd(); } const t = k / st; o[i] = a + (b - a) * t * t * (3 - 2 * t); k++; } return o; };

export interface Motor { cyl: number; tone: number; idle: number; red: number; kind: string; perfil?: MotorBR }
const FIRE: Record<number, number[]> = { 3: [1, 0.86, 0.95], 4: [1, 0.9, 1.04, 0.94], 6: [1, 0.88, 0.97, 1.05, 0.9, 1], 8: [1, 0.66, 0.98, 1.16, 0.62, 1.08, 0.74, 1.02], 10: [1, 0.94, 1.05, 0.92, 1, 1.06, 0.93, 1.02, 0.95, 1] };
/** The three speeds at which an engine is calculated; the game blends between them. */
export { giros as speeds } from './motores.ts';
/** One stretch of a four-stroke engine: exhaust pulses, one per firing, ringing through the pipe, plus intake and valve noise. */
export function motor(m: Motor, rpm: number): Buf {
  if (m.perfil) return ronco(m.perfil, rpm);
  const cyc = 120 / rpm, k = Math.max(4, Math.round(1.05 / cyc)), n = Math.round(k * cyc * SR), x = new Float32Array(n), air = new Float32Array(n), mil = m.kind === 'mil', fire = mil ? [1, 0.76, 1.08, 0.84] : FIRE[m.cyl] ?? FIRE[4], C = fire.length, gap = n / k / C, w = Math.min(gap * (mil ? 0.5 : 0.62), SR * 0.0052 / (0.6 + m.tone * 0.5) * (mil ? 0.72 : 1)), hi = rpm / m.red, heavy = m.tone < 0.5, wet = m.kind === 'barco';
  for (let i = 0; i < k * C; i++) { const at = i * gap + (rnd() - 0.5) * gap * 0.018, a = fire[i % C] * rr(0.93, 1.07), len = Math.round(w * 2.4); for (let j = 0; j < len; j++) { const u = j / w, p = mil ? (u < 1 ? 1.5 * Math.exp(-u * 3.3) * (1 - Math.exp(-u * 34)) : -0.16 * Math.sin((Math.PI * (u - 1)) / 1.4)) : u < 1 ? Math.sin(Math.PI * u) * (1 - u * 0.35) : -0.32 * Math.sin((Math.PI * (u - 1)) / 1.4); x[(Math.round(at) + j) % n] += a * p; } const L = Math.round(Math.min(gap * 1.2, SR * 0.02)); for (let j = 0; j < L; j++) air[(Math.round(at) + j) % n] += (rnd() * 2 - 1) * a * Math.exp((-j / L) * 3.4); }
  const S = 0.78 + 0.34 * m.tone, res: [number, number, number][] = heavy ? [[62, 1.3, 2.2], [118, 1.2, 2.4], [240, 0.8, 2.6], [520, 0.5, 2.4], [1150, 0.3, 2]] : [[88 * S, 1.1, 1.8], [176 * S, 1, 2.2], [370 * S, 0.8, 2.6], [760 * S, 0.62, 2.8], [1480 * S, 0.42, 2.4], [2700 * S, 0.2 + 0.2 * hi, 2]]; if (mil) res.splice(0, 9, [118, 0.42, 1.7], [236, 0.72, 2.4], [470, 1.3, 3], [960, 2.7, 3.4], [1880, 3.6, 3], [3200, 1.9 + 1.2 * hi, 2.4]);
  const o = ring(x, (y) => { const d = y.slice(), sum = new Float32Array(y.length); for (const [f, g, q] of res) { const b = filt(d.slice(), 'bp', f, q); for (let i = 0; i < b.length; i++) sum[i] += b[i] * g * 2.4; } filt(d, 'lp', 420 + 900 * hi, 0.8); for (let i = 0; i < y.length; i++) y[i] = sum[i] + d[i] * (mil ? 0.16 : 0.55); return filt(y, 'hp', mil ? 62 : 32, 0.7); });
  const a1 = ring(air, (y) => filt(y, 'bp', heavy ? 2300 : 1500 + 1900 * hi, heavy ? 1.1 : 0.7)); const g1 = heavy ? 0.85 : 0.34 + 0.34 * hi; for (let i = 0; i < n; i++) o[i] += a1[i] * g1;
  if (mil) { // a little engine with a thin, tired exhaust: it rasps, the tappets chatter and one cylinder is always weaker
    const h = ring(x, (y) => filt(filt(y, 'bp', 1250 + 800 * hi, 0.9), 'hp', 520)); for (let i = 0; i < n; i++) o[i] += Math.tanh(h[i] * 11) * (0.3 + 0.32 * hi); const L = Math.round(SR * 0.005); for (let i = 0; i < k * 8; i++) { const at = Math.round(((i + (rnd() - 0.5) * 0.12) * n) / k / 8 + n) % n, a = rr(0.4, 1) * (i % 8 === 3 ? 1.7 : 1) * (0.62 - 0.34 * hi), f = rr(3700, 4700); for (let j = 0; j < L; j++) o[(at + j) % n] += Math.sin((TAU * f * j) / SR) * a * Math.exp((-j / L) * 6); } }
  if (m.kind === 'moto') { const h = ring(x, (y) => filt(y, 'bp', 3300, 2.2)); for (let i = 0; i < n; i++) o[i] += h[i] * 1.1; }
  if (m.kind === 'aviao') { const B = 2, pass = (rpm / 60) * B, q = Math.round((n / SR) * pass), nn = white(n / SR + 0.01); for (let i = 0; i < n; i++) { const p = ((i * q) / n) % 1; o[i] += (Math.exp(-p * 7) - 0.14) * 2 + nn[i] * Math.exp(-p * 4) * 0.34; } }
  if (wet) { ring(o, (y) => y); const l = ring(o, (y) => filt(y, 'lp', 1500, 0.7)), bub = ring(white(n / SR + 0.01).slice(0, n), (y) => filt(y, 'bp', 520, 1.4)); for (let i = 0; i < n; i++) o[i] = l[i] + bub[i] * 0.6; }
  let mx = 1e-9; for (const v of o) mx = Math.max(mx, Math.abs(v)); const dr = 1.5 + hi * 1.3; let dc = 0; for (let i = 0; i < n; i++) { o[i] = (Math.tanh((o[i] / mx) * dr) / Math.tanh(dr)) * 0.8; dc += o[i] / n; } for (let i = 0; i < n; i++) o[i] -= dc; return o;
}

const crick = (t: number, f: number, per: number, n: number, g: number): Buf => { const o = buf(t); for (let k = 0; k * per < t - 0.2; k++) for (let j = 0; j < n; j++) { const at = k * per + j * 0.021 + rnd() * 0.002, L = 0.014 * SR, a = Math.round(at * SR); for (let i = 0; i < L; i++) o[(a + i) % o.length] += Math.sin((TAU * f * i) / SR) * Math.sin((Math.PI * i) / L) * g; } return o; };
const horn = (fs: number[], cut: number): Buf => { const T = 0.5, n = Math.round(T * SR), x = new Float32Array(n); for (const f of fs) { const c = Math.round(f * T); for (let i = 0; i < n; i++) { const p = ((i * c) / n) % 1; x[i] += Math.tanh((p < 0.3 ? 1 : -0.43) * 1.6 + Math.sin(TAU * p) * 0.8); } } const o = ring(x, (y) => filt(filt(y, 'lp', cut, 1.1), 'hp', 180)); let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) o[i] *= 0.7 / m; return o; };
const wail = (T: number, f: (u: number) => number, two = 0): Buf => { const n = Math.round(T * SR), x = new Float32Array(n); for (const [k, g] of two ? [[1, 1], [two, 0.8]] : [[1, 1]]) { let tot = 0; for (let i = 0; i < n; i++) tot += (f(i / n) * k) / SR; const fix = Math.round(tot) / tot; let p = 0; for (let i = 0; i < n; i++) { p += (f(i / n) * k * fix) / SR; const s = Math.sin(TAU * p); x[i] += Math.tanh(s * 2.4 + 0.3 * Math.sin(TAU * p * 2)) * g; } } return x; };

export const LOOPS: Record<string, () => Buf> = {
  ...TEXTURAS,
  compressor: assobio,
  hibrido: eixoHibrido,
  derrapa: () => { const T = 1.9, x = white(T), n = x.length, a = filt(x.slice(), 'bp', 940, 9), b = filt(x.slice(), 'bp', 1420, 8), c = filt(x.slice(), 'bp', 640, 5), d = drift(n, 7), o = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { p += (760 + 210 * d[i] + 26 * Math.sin(i * 0.012)) / SR; const s = (p % 1) * 2 - 1; o[i] = a[i] * 5 + b[i] * 3 + c[i] * 2.4 + s * 0.5 * (0.6 + 0.4 * d[i]) + x[i] * 0.05; } return seam(filt(filt(o, 'bp', 1050, 0.6), 'lp', 3800), 0.3, 0.8); },
  cascalho: () => { const T = 1.8, o = filt(white(T), 'lp', 900, 0.7), d = drift(o.length, 14); for (let i = 0; i < o.length; i++) o[i] *= 0.6 + 0.8 * d[i]; for (let i = 0; i < 260; i++) put(o, nz(0.03, rr(0.002, 0.007), 'bp', rr(1300, 4200), 1.8), rnd() * (T - 0.05), rr(0.1, 0.5)); return seam(o, 0.3); },
  rolagem: () => { const o = filt(filt(brown(2.4), 'hp', 70), 'lp', 900, 0.6); return seam(o, 0.4); }, ar: () => { const x = filt(filt(white(4.4), 'lp', 1500, 0.6), 'hp', 170), d = drift(x.length, 3); for (let i = 0; i < x.length; i++) x[i] *= 0.7 + 0.5 * d[i]; return seam(x, 0.6); },
  vento: () => { const T = 9, w = white(T), a = filt(w.slice(), 'bp', 300, 0.8), b = filt(w.slice(), 'bp', 720, 2.4), c = filt(w, 'bp', 1250, 5), d = drift(a.length, 0.8), e = drift(a.length, 0.5), o = new Float32Array(a.length); for (let i = 0; i < o.length; i++) o[i] = a[i] * (0.5 + d[i]) * 1.6 + b[i] * d[i] * d[i] * 1.8 + c[i] * e[i] * e[i] * e[i] * 1.6; return seam(o, 1.6); },
  chuva: () => { const T = 5, o = filt(white(T), 'hp', 1900, 0.6); for (let i = 0; i < o.length; i++) o[i] *= 0.3; for (let i = 0; i < 900; i++) put(o, nz(0.02, rr(0.0012, 0.004), 'bp', rr(1500, 6500), 2), rnd() * (T - 0.03), rr(0.1, 0.7)); return seam(o, 0.5); }, chuva_teto: () => { const T = 4.5, o = filt(white(T), 'lp', 1100, 0.6); for (let i = 0; i < o.length; i++) o[i] *= 0.24; for (let i = 0; i < 620; i++) { const f = rr(260, 1150); put(o, modes(0.05, [[f, 1, rr(0.004, 0.012)], [f * 2.3, 0.4, 0.004]]), rnd() * (T - 0.06), rr(0.1, 0.6)); } return seam(o, 0.5); },
  // A intensidade das ondas vem da altura da água no mundo. Aqui só a textura,
  // sem três quebras idênticas a cada volta do arquivo.
  mar: () => {
    const T = 6.4, agua = filt(filt(brown(T), 'hp', 55), 'lp', 455, .7);
    const espuma = filt(white(T), 'bp', 1250, .48), ondas = drift(agua.length, 1.2);
    for (let i = 0; i < agua.length; i++) agua[i] += espuma[i] * (.14 + .54 * ondas[i] ** 2);
    return seam(agua, .9);
  },
  cidade: () => {
    const T = 6.7, fundo = filt(filt(brown(T), 'lp', 430, .72), 'hp', 55);
    const motores = filt(white(T), 'bp', 650, .58), ritmo = drift(fundo.length, .65);
    for (let i = 0; i < fundo.length; i++) {
      const t = TAU * i / SR;
      fundo[i] += motores[i] * (.11 + .23 * ritmo[i]) +
        .015 * Math.sin(119 * t + .7 * Math.sin(.4 * t)) + .009 * Math.sin(181 * t);
    }
    return seam(fundo, 1.1);
  },
  grilos: () => { const T = 6, a = crick(T, 4350, 0.4, 3, 1), b = crick(T, 3840, 0.6, 4, 0.55), c = crick(T, 5120, 0.3, 2, 0.3); for (let i = 0; i < a.length; i++) a[i] += b[i] + c[i]; return fin(a, 0.5, 0, 0.001); },
  fogo: () => { const T = 3.2, o = filt(brown(T), 'lp', 520, 0.6), d = drift(o.length, 9); for (let i = 0; i < o.length; i++) o[i] *= 0.5 + d[i]; for (let i = 0; i < 70; i++) put(o, nz(0.05, rr(0.001, 0.008), 'bp', rr(900, 4600), 2), rnd() * (T - 0.06), rr(0.2, 1.4)); return seam(o, 0.4); }, agua: () => { const T = 3.4, a = filt(white(T), 'bp', 620, 0.6), b = filt(white(T), 'hp', 2400, 0.6), d = drift(a.length, 5), e = drift(a.length, 8); for (let i = 0; i < a.length; i++) a[i] = a[i] * (0.6 + 0.8 * d[i]) + b[i] * 0.34 * (0.4 + e[i]); return seam(a, 0.5); },
  rotor: () => { const pass = 32, bp = 26.667, n = Math.round((pass / bp) * SR), o = new Float32Array(n), B = [1, 0.86, 0.95, 0.9]; for (let i = 0; i < pass; i++) { const at = Math.round((i * n) / pass), a = B[i % 4], x = tone(0.075, 96, 58, 30, 0.017, 0.003), y = nz(0.06, 0.012, 'bp', 460, 0.8, 300, 0.003), z = nz(0.05, 0.009, 'bp', 1500, 0.8, 900, 0.004); for (let j = 0; j < x.length; j++) o[(at + j) % n] += a * (x[j] * 1.5 + (y[j] ?? 0) * 2.4 + (z[j] ?? 0) * 0.55); } let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) o[i] = Math.tanh((o[i] / m) * 1.6) * 0.86; return o; },
  turbina: () => { const T = 2, n = T * SR, o = new Float32Array(n), a = filt(white(T + 0.2), 'bp', 2900, 2.4); for (let i = 0; i < n; i++) { const t = i / SR; o[i] = Math.sin(TAU * 1640 * t) * 0.32 + Math.sin(TAU * 2310 * t + Math.sin(TAU * 3 * t)) * 0.26 + Math.sin(TAU * 4920 * t) * 0.1 + a[i] * 0.55; } const f = 0.2 * SR; for (let i = 0; i < f; i++) { const k = i / f; o[i] += (a[n + i - Math.round(f)] - a[i]) * 0; o[i] = o[i] * 1 * k + o[n - f + i] * (1 - k); } return fin(o.slice(0, n - f), 0.6, 0, 0.0001); }, jato: () => { const T = 3.4, a = filt(white(T), 'lp', 2600, 0.5), b = filt(brown(T), 'lp', 200, 0.7), c = filt(white(T), 'bp', 780, 0.8), d = drift(a.length, 10); for (let i = 0; i < a.length; i++) a[i] = a[i] * 0.55 + b[i] * 1.5 + c[i] * (0.5 + 0.5 * d[i]); return seam(a, 0.5); },
  sirene_a: () => { const x = wail(4.4, (u) => 610 + 760 * Math.pow(Math.sin(Math.PI * u), 0.8)); return ringing(x, 1500, 0.55); }, sirene_b: () => { const x = wail(2.1, (u) => { const k = (u * 6) % 1; return 640 + 720 * (k < 0.72 ? k / 0.72 : (1 - k) / 0.28); }); return ringing(x, 1600, 0.55); }, sirene_t: () => { const x = wail(11, (u) => 262 + 196 * Math.min(1, Math.pow(Math.sin(Math.PI * u), 0.7) * 1.15), 1.2); return ringing(x, 780, 0.8); },
  buzina_a: () => horn([414, 522], 3200), buzina_b: () => horn([184, 232, 276], 1700), buzina_c: () => horn([608], 3600), buzina_u: () => horn([466, 474], 2500), cambio: () => { const T = 1.6, n = Math.round(T * SR), o = new Float32Array(n), F = (hz: number) => Math.round(hz * T) / T; for (let i = 0; i < n; i++) { const t = i / SR, b = 1 + 0.22 * Math.sin(TAU * F(29) * t) + 0.12 * Math.sin(TAU * F(58) * t); o[i] = (Math.sin(TAU * F(610) * t) + 0.42 * Math.sin(TAU * F(1220) * t + 1) + 0.2 * Math.sin(TAU * F(1831) * t + 2) + 0.12 * Math.sin(TAU * F(917) * t)) * b * 0.42; } return o; }, buzina_n: () => horn([92, 138], 700),
};
function ringing(x: Buf, f: number, peak: number): Buf { const o = ring(x, (y) => filt(filt(y, 'bp', f, 0.5), 'lp', f * 2.6)); let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i = 0; i < o.length; i++) o[i] *= peak / m; return o; }
/** Impulse of the streets: a few early walls and a short tail, for the reverb. */
export const STREET = (): [Buf, Buf] => [1, 2].map(() => { const x = env(white(1.5), 0.004, 0.24); for (const [t, g] of [[rr(0.018, 0.03), 0.9], [rr(0.05, 0.08), 0.7], [rr(0.1, 0.15), 0.5], [rr(0.2, 0.26), 0.3]]) x[Math.round(t * SR)] += g * 6; return fin(filt(filt(x, 'lp', 3600, 0.6), 'hp', 160), 0.5); }) as [Buf, Buf];
