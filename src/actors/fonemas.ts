/** Mouth targets. Width is signed (draw the corners in or spread them out).
 * The other channels are jaw opening, rounding and upper lip lift, all 0..1. */
export interface Boca { abertura: number; largura: number; bico: number; labio: number }
/** Times are fractions of the spoken line. Keep the original UTF-16 offsets
 * so a device voice can anchor the motion at its word boundary events. */
export interface Fonema extends Boca { inicio: number; fim: number; indice: number; pausa: boolean }

const boca = (abertura: number, largura = 0, bico = 0, labio = 0): Boca => ({ abertura, largura, bico, labio });
const repouso = boca(0), fechado = boca(0, -0.12), dentes = boca(0.075, 0.25, 0, 0.9);
const chiado = boca(0.15, -0.36, 0.54, 0.27), sibilante = boca(0.12, 0.55, 0, 0.48), lingua = boca(0.24, 0.14, 0, 0.2);
const a = boca(1, 0.1, 0, 0.45), e = boca(0.53, 0.68, 0, 0.5), i = boca(0.27, 0.96, 0, 0.58);
const o = boca(0.49, -0.71, 0.75, 0.12), u = boca(0.23, -0.95, 1, 0.06);
const vogais: Record<string, Boca> = {
  a, á: a, à: a, â: boca(0.7, 0.04, 0, 0.27), ã: boca(0.64, 0, 0.15, 0.25),
  e, ê: e, é: boca(0.75, 0.54, 0, 0.5), i, í: i, y: i,
  o, ô: o, õ: o, ó: boca(0.76, -0.46, 0.48, 0.2), u, ú: u, ü: u,
};
const digitos = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];

/** Brazilian Portuguese, grouped by visible articulation. Durations start in
 * relative milliseconds. A recording or word clock can retime them later. */
export function fonemas(texto: string): Fonema[] {
  const f: Fonema[] = [];
  let t = 0;
  const add = (indice: number, pose: Boca, ms: number) => {
    f.push({ ...pose, inicio: t, fim: t + ms, indice, pausa: pose === repouso });
    t += ms;
  };
  function palavra(raw: string, offset: number, numero = false) {
    const letras = [...raw.matchAll(/\p{L}\p{M}*/gu)];
    const s = letras.map(m => m[0].normalize('NFC').toLowerCase());
    const nucleos: number[] = [];
    let tonica = -1;
    for (let j = 0; j < s.length; j++) {
      const c = s[j], prox = s[j + 1] ?? '', par = c + prox;
      const idx = offset + (numero ? 0 : letras[j].index!);
      if (vogais[c]) {
        // Keep the glide in "pai", "sou" or "não" short, with one stress.
        const glide = /^(?:[aeouáéóã]i|[aeioé]u|ão|ãe|õe)$/.test(s[j - 1] + c);
        if (!glide) nucleos.push(f.length);
        if (/[áâéêíóôú]/.test(c)) tonica = f.length;
        const final = !prox || (prox === 's' && j + 2 === s.length);
        const pose = glide && /[ou]/.test(c) ? u : glide && /[ei]/.test(c) ? i : vogais[c];
        add(idx, pose, glide ? 48 : final ? 87 : 78);
      } else if ((par === 'qu' || par === 'gu') && /[eiéêí]/.test(s[j + 2] ?? '')) {
        add(idx, lingua, 53); j++;
      } else if (/^(ch|lh|nh|ss|rr)$/.test(par)) {
        add(idx, par === 'ch' ? chiado : par === 'ss' ? sibilante : lingua, 72); j++;
      } else if ((c === 'm' || c === 'n') && vogais[s[j - 1]] && !vogais[prox]) {
        // The final M in "bem" nasalises the vowel. It isn't a lip seal.
        add(idx, !prox && s[j - 1] === 'a' ? u : !prox && s[j - 1] === 'e' ? i : vogais[s[j - 1]], 37);
      } else if (/[mbp]/.test(c)) add(idx, fechado, 65);
      else if (/[fv]/.test(c)) add(idx, dentes, 65);
      else if (/[xj]/.test(c) || /^g[eiéêí]/.test(par) || /^[td]i/.test(par)) add(idx, chiado, 63);
      else if (/[sçz]/.test(c) || /^c[eiéêí]/.test(par)) add(idx, sibilante, 63);
      else if (c === 'w' || (c === 'l' && !vogais[prox])) add(idx, u, 42);
      else if (c !== 'h') add(idx, lingua, c === 'r' ? 34 : 48);
    }
    if (nucleos.length === 0) return;
    const word = s.join('');
    if (tonica < 0) {
      const regular = /(?:[aeo]s?|am|em|ens)$/.test(word) && !/(?:ão|ãe|õe)s?$/.test(word);
      tonica = nucleos[Math.max(0, nucleos.length - (regular ? 2 : 1))];
    }
    // Short, unstressed E/O endings sound closer to I/U in Brazilian speech.
    const ultimo = nucleos[nucleos.length - 1];
    if (ultimo !== tonica && /[eo]s?$/.test(word) && !/(?:ão|ãe|õe)s?$/.test(word)) Object.assign(f[ultimo], /os?$/.test(word) ? u : i);
    f[tonica].fim += 32;
    for (let k = tonica + 1; k < f.length; k++) { f[k].inicio += 32; f[k].fim += 32; }
    t += 32;
  }
  for (const m of texto.matchAll(/[\p{L}\p{M}]+|\d|[.,;:!?…—–]+/gu)) {
    const part = m[0], pos = m.index!;
    if (/\p{L}/u.test(part)) palavra(part, pos);
    else if (/\d/.test(part)) palavra(digitos[Number(part)], pos, true);
    else if (f.length && !f[f.length - 1].pausa) add(pos, repouso, /[.!?…]/.test(part) ? 240 : 150);
  }
  const last = f[f.length - 1];
  if (last?.pausa) t = last.fim = last.inicio + 18;
  for (const q of f) { q.inicio /= t; q.fim /= t; }
  return f;
}

// Hold consonant seals long enough for several frames of contact. Pauses
// spend most of their duration at rest, vowels flow almost continuously.
const rampa = (q: Fonema) => (q.fim - q.inicio) * (q.pausa ? 0.1 : !q.abertura ? 0.26 : 0.47);

/** Sample without allocations or dependence on the previous animation frame. */
export function articular(f: Fonema[], t: number, saida: Boca): void {
  if (!f.length || !(t > 0 && t < 1)) { Object.assign(saida, repouso); return; }
  let l = 0, r = f.length - 1;
  while (l < r) {
    const m = (l + r) >>> 1;
    if (t < f[m].fim) r = m; else l = m + 1;
  }
  const q = f[l], antes = t < (q.inicio + q.fim) / 2;
  const p = antes ? f[l - 1] : q, n = antes ? q : f[l + 1];
  const de = p ? p.fim - rampa(p) : 0, ate = n ? n.inicio + rampa(n) : 1;
  const x = Math.max(0, Math.min(1, (t - de) / (ate - de)));
  const k = x * x * (3 - 2 * x), a = p ?? repouso, b = n ?? repouso;
  saida.abertura = a.abertura * (1 - k) + b.abertura * k;
  saida.largura = a.largura * (1 - k) + b.largura * k;
  saida.bico = a.bico * (1 - k) + b.bico * k;
  saida.labio = a.labio * (1 - k) + b.labio * k;
}
