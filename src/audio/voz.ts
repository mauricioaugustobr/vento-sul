// Voices: a small formant synthesiser that murmurs the actual line, syllable by syllable, with the pitch and roughness of each character.
export const VSR = 22050;
type Seg = { d: number; f: [number, number, number]; v: number; /** hiss */ n: number; nf: number; stress: number };
const V: Record<string, [number, number, number]> = { a: [760, 1280, 2580], e: [470, 1880, 2560], i: [310, 2260, 2980], o: [470, 900, 2480], u: [330, 760, 2380], y: [310, 2200, 2900], A: [640, 1150, 2400] };
const PLAIN: Record<string, string> = { á: 'a', à: 'a', â: 'a', ã: 'A', é: 'e', ê: 'e', è: 'e', í: 'i', ï: 'i', ó: 'o', ô: 'o', õ: 'o', ú: 'u', ü: 'u', ç: 's', ñ: 'n' };
const HISS: Record<string, [number, number, number]> = { s: [0.075, 5600, 0.5], z: [0.06, 5000, 0.34], x: [0.075, 3000, 0.5], j: [0.06, 2700, 0.4], f: [0.06, 6200, 0.26], v: [0.05, 5200, 0.18], h: [0.045, 1600, 0.2], c: [0.05, 3200, 0.4] };
function segments(text: string): Seg[] {
  const o: Seg[] = [], add = (d: number, f: [number, number, number], v: number, n = 0, nf = 3000, stress = 0) => o.push({ d, f, v, n, nf, stress }); let last: [number, number, number] = V.a; const s = text.toLowerCase();
  for (const word of s.split(/\s+/)) {
    const L = [...word], accent = L.findIndex((c) => 'áéíóúâêô'.includes(c)), vow = L.map((c, i) => ('aeiouyáàâãéêíóôõúü'.includes(c) ? i : -1)).filter((i) => i >= 0), hit = accent >= 0 ? accent : vow[Math.max(0, vow.length - 2)];
    for (let i = 0; i < L.length; i++) {
      const raw = L[i], c = PLAIN[raw] ?? raw; if (V[c]) { const st = i === hit ? 1 : 0, end = i === L.length - 1 || vow[vow.length - 1] === i; last = V[c]; add((st ? 0.115 : 0.078) * (end ? 1.12 : 1), last, 1, 0, 0, st); continue; }
      if (HISS[c]) { const [d, nf, n] = HISS[c]; add(d, last, 'zjv'.includes(c) ? 0.3 : 0, n, nf); } else if ('ptkq'.includes(c)) { add(0.04, last, 0); add(0.014, last, 0, 0.6, c === 'p' ? 900 : c === 't' ? 4200 : 1900); } else if ('bdg'.includes(c)) { add(0.032, [240, last[1], last[2]], 0.22); add(0.01, last, 0.3, 0.3, c === 'b' ? 800 : c === 'd' ? 3400 : 1700); } else if ('mn'.includes(c)) add(0.056, [260, 1150, 2200], 0.45); else if ('lrw'.includes(c)) add(c === 'r' ? 0.03 : 0.045, [360, 1250, 2300], 0.4); else if (',;:—'.includes(c)) add(0.16, last, 0); else if ('.!?…'.includes(c)) add(0.24, last, 0);
    } add(0.012, last, 0.12);
  } return o;
}
export interface Say { pitch: number; rough: number; speed: number; /** longest time it may take */ secs: number; force?: number; /** length of the vocal tract: 1 grown man, 1.15 woman */ tract?: number; rise?: number }
/** Calculates the sound of a line. */
export function murmur(text: string, q: Say): Float32Array {
  const S = segments(text); let T = 0.05; for (const s of S) T += s.d; const k = Math.min(1 / q.speed, Math.max(0.35, (q.secs - 0.12) / T)), n = Math.round((T * k + 0.14) * VSR), o = new Float32Array(n), tr = q.tract ?? 1, ask = text.includes('?'), loud = text.includes('!') ? 1.12 : 1, force = q.force ?? 0; let sd = text.length * 7919 + 13; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  let si = 0, left = S.length ? S[0].d * k * VSR : 0, ph = 0, amp = 0, nz = 0, nf = 3000, st = 0, jit = 0, lp = 0; const F = [500, 1500, 2500], y1 = [0, 0, 0, 0], y2 = [0, 0, 0, 0], b = [0, 0, 0, 0], c = [0, 0, 0, 0], g = [0, 0, 0, 0], BW = [85, 110, 160, 700];
  for (let i = 0; i < n; i++) {
    while (left <= 0 && si < S.length) { si++; if (si < S.length) left += S[si].d * k * VSR; } const s = S[Math.min(si, S.length - 1)], on = si < S.length && s; left--; const u = i / n;
    if (on) { for (let j = 0; j < 3; j++) F[j] += (s.f[j] * tr - F[j]) * 0.0034; nf += (s.nf - nf) * 0.02; st += (s.stress - st) * 0.0016; } amp += ((on ? s.v : 0) * (0.86 + 0.2 * st) - amp) * 0.0085; nz += ((on ? s.n : 0) - nz) * 0.012;
    if ((i & 31) === 0) { jit += ((R() - 0.5) * 2 - jit) * 0.22; for (let j = 0; j < 4; j++) { const f = j < 3 ? F[j] : nf, r = Math.exp((-Math.PI * BW[j]) / VSR); b[j] = 2 * r * Math.cos((2 * Math.PI * Math.min(f, VSR * 0.46)) / VSR); c[j] = -r * r; g[j] = 1 - r; } }
    const f0 = q.pitch * loud * (1.07 - 0.16 * u + 0.13 * st + (ask ? Math.max(0, u - 0.72) * 1.1 : 0) + (q.rise ?? 0) * u) * (1 + jit * (0.012 + q.rough * 0.05) + 0.006 * Math.sin(i * 0.0016)); ph += f0 / VSR; if (ph >= 1) { ph -= 1; } const a = ph < 0.62 ? Math.sin((Math.PI * ph) / 0.62) : 0, glot = a * a - 0.31 + (ph < 0.62 && ph > 0.5 ? -(ph - 0.5) * 2.2 : 0), h = R() * 2 - 1, src = (glot * (1 + q.rough * jit * 1.5) + h * (0.03 + q.rough * 0.16 + force * 0.08) * (a + 0.25)) * amp; let v = 0; for (let j = 0; j < 4; j++) { const y = (j < 3 ? src : h * nz) * g[j] + b[j] * y1[j] + c[j] * y2[j]; y2[j] = y1[j]; y1[j] = y; v += y * [5.2, -3.6, 2.4, 2.2][j]; } lp += (v - lp) * 0.62; o[i] = Math.tanh(lp * (1.5 + force * 2.4));
  }
  let m = 1e-6, dc = 0; for (let i = 0; i < n; i++) { dc += (o[i] - dc) * 0.006; o[i] -= dc; m = Math.max(m, Math.abs(o[i])); } const fd = Math.round(0.03 * VSR); for (let i = 0; i < n; i++) o[i] *= (0.8 / m) * Math.min(1, i / 120, (n - i) / fd); return o;
}
/** Short sounds people make: pain, fright, a scream, a word in passing, an order. */
export function cry(kind: string, pitch: number, tract: number, k: number): Float32Array {
  const p = pitch * (0.94 + k * 0.12), pick = (l: string[]) => l[Math.floor(k * 997) % l.length]; if (kind === 'dor') return murmur(pick(['ah', 'uh', 'ai', 'ugh']), { pitch: p * 1.15, rough: 0.55, speed: 0.72, secs: 0.6, force: 0.7, tract, rise: -0.35 }); if (kind === 'susto') return murmur(pick(['aai', 'epa', 'opa', 'uai']), { pitch: p * 1.5, rough: 0.25, speed: 0.8, secs: 0.8, force: 0.5, tract, rise: 0.25 }); if (kind === 'grito') return murmur(pick(['aaaaaaai', 'aaaaa', 'socoooorro']), { pitch: p * 1.95, rough: 0.35, speed: 0.75, secs: 1.5, force: 1, tract, rise: 0.1 });
  if (kind === 'ordem') return murmur(pick(['parado!', 'mãos na cabeça!', 'polícia! parado!', 'encosta!', 'no chão!']), { pitch: p * 1.28, rough: 0.4, speed: 1.05, secs: 1.7, force: 0.8, tract }); return murmur(pick(['e aí', 'bom dia', 'opa, tudo bem?', 'então tá', 'olha só', 'com licença', 'vai entender']), { pitch: p, rough: 0.16, speed: 1.05, secs: 1.5, tract });
}
