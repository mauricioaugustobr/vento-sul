// Pequenos bancos compartilhados. Calculados apenas no worker (ou no fallback
// do mesmo gerador), com a semente por nome de make.ts e sem dependência do DOM.
import { SR, brown, buf, filt, fin, mix, modes, nz, put, rnd, rr, seam, tone, white, type Buf } from './dsp.ts';
import { PULSOS_POR_SEGUNDO } from './motores.ts';

const TAU = Math.PI * 2;

/** Uma tomada de ar sob carga e outra em retenção. A excitação é turbulência
 * em janelas sucessivas, evitando somar outro tom puro ao motor de cada carro. */
function coletor(retencao: boolean) {
  const x = white(1.25), periodo = SR / PULSOS_POR_SEGUNDO;
  for (let j = 0; j * periodo < x.length; j++) {
    const a = Math.round(j * periodo), b = Math.min(x.length, Math.round((j + 1) * periodo));
    const nivel = retencao ? (rnd() < .23 ? rr(.68, 1) : rr(.12, .43)) : rr(.7, 1);
    for (let i = a; i < b; i++) {
      const u = (i - a) / periodo;
      x[i] *= nivel * (.07 + Math.sin(Math.PI * u) ** 2 * Math.exp(-(retencao ? 6 : 2) * u));
    }
  }
  const grave = filt(x.slice(), 'bp', retencao ? 340 : 685, 2.2);
  const caixa = filt(x, 'bp', retencao ? 720 : 1690, retencao ? 3.1 : 1.4);
  for (let i = 0; i < x.length; i++) x[i] = 1.8 * grave[i] + caixa[i];
  return seam(x, .25, .79);
}

/** A faixa alta é a névoa atrás da roda. As gotas no para-lama vêm em grupos. */
function spray() {
  const x = filt(filt(white(1.9), 'hp', 1150), 'lp', 8800);
  for (let i = 0; i < x.length; i++) x[i] *= .23;
  for (let i = 0; i < 140; i++) {
    const at = rr(.01, 1.81), f = rr(950, 5600);
    for (let j = 0; j < 3; j++) put(x, nz(.028, rr(.002, .008), 'bp', f, 1.4), at + rr(0, .035), rr(.21, .62));
  }
  return seam(x, .34, .75);
}

/** Atrito da borracha e a película de água deslocada ao longo do vidro.
 * O motor do carro modula a velocidade e o panorama pela fase da haste. */
function palheta() {
  const filme = filt(filt(white(.94), 'hp', 1150), 'lp', 4150);
  const borracha = filt(filme.slice(), 'bp', 590, 3.2);
  const vidro = filt(brown(.94), 'bp', 242, 2.6);
  for (let i = 0; i < filme.length; i++) {
    const t = i / SR;
    filme[i] = .28 * filme[i] + 1.36 * borracha[i] +
      vidro[i] * (.72 + .16 * Math.sin(TAU * 23 * t + Math.sin(t * 41)));
  }
  return seam(filme, .19, .73);
}

/** Pequenas bolhas em meio ao ruído abafado da corrente. */
function submerso() {
  const x = filt(filt(brown(3.6), 'hp', 52), 'lp', 360);
  for (let i = 0; i < 44; i++) {
    const f = rr(260, 1090);
    put(x, tone(.11, f, f * 1.4, 42, rr(.006, .02), .002), rr(.03, 3.43), rr(.026, .16));
  }
  return seam(x, .59, .75);
}

/** Marolas em margens abrigadas. A costa exposta continua a usar a arrebentação. */
function margem() {
  const x = filt(filt(brown(4), 'bp', 310, .64), 'hp', 90);
  for (let i = 0; i < 16; i++) {
    const at = rr(.02, 3.43);
    put(x, nz(.54, .1, 'bp', rr(920, 1850), .7, 490, .04), at, rr(.2, 1));
    for (let j = 0; j < 8; j++) {
      const f = rr(490, 2700);
      put(x, tone(.06, f, f * 1.32, 57, .009, .002), at + rr(.01, .34), rr(.02, .08));
    }
  }
  return seam(x, .55, .76);
}

/** Chamadas curtas com varredura, sopro, vibrato e intervalos irregulares.
 * Não se atribui a imitação a uma espécie real. */
function canto(i: number): Buf {
  const base = [2120, 3550, 2460, 3070, 1820][i], n = [3, 5, 2, 6, 3][i];
  const x = buf(.94);
  let t = .005;
  for (let j = 0; j < n; j++) {
    const dur = (.72 / n) * rr(.55, .86), a = base * rr(.84, 1.22), b = a * rr(.67, 1.31);
    const s = filt(white(dur), 'bp', a, 1.8), trill = rr(15, 39);
    let fase = 0;
    for (let k = 0; k < s.length; k++) {
      const u = k / s.length, p = Math.sin(Math.PI * u), tr = Math.sin(TAU * trill * k / SR);
      fase += TAU / SR * (a + (b - a) * u * u + .09 * base * p + .011 * a * tr);
      s[k] = (Math.sin(fase) + .08 * Math.sin(2 * fase) + .29 * s[k]) * p * (.83 + .17 * tr);
    }
    put(x, s, t, rr(.56, 1));
    t += dur + rr(.025, .048);
  }
  return fin(x, .56, 0, .07);
}

function coaxo(i: number) {
  const f = [166, 271, 363][i], x = filt(white(rr(.31, .48)), 'bp', f * 3, 1.7);
  for (let j = 0; j < x.length; j++) {
    const t = j / SR, u = j / x.length, p = TAU * f * t * (1 - .053 * u);
    const garganta = .5 + .5 * Math.sin(TAU * (26 + 7 * i) * t);
    x[j] = (x[j] + Math.sin(3 * p + 1.74 * Math.sin(p))) * garganta ** 2 * Math.sin(Math.PI * u);
  }
  return fin(x, .59);
}

export const TEXTURAS = {
  admissao: () => coletor(false), retencao: () => coletor(true),
  spray_pneu: spray, submerso, margem, palheta,
};

const variantes = (n: number, f: (i: number) => Buf) => Array.from({ length: n }, (_, i) => f(i));
export const DETALHES = {
  canto: () => variantes(5, canto),
  coaxo: () => variantes(3, coaxo),
  engate: () => variantes(3, () => fin(mix(.2,
    [nz(.06, .009, 'bp', rr(870, 1120), 1.9), .002, .74],
    [modes(.14, [[282, .41, .016], [714, .15, .008]]), .012],
    [tone(.17, rr(140, 178), 76, 48, .035, .003), .018]), .68, .7)),
  suspensao: () => variantes(3, () => fin(mix(.31,
    [nz(.19, .034, 'bp', rr(285, 410), 1.1, 175, .003), .001, 2],
    [tone(.25, rr(123, 147), 49, 31, .057, .004), .004],
    [nz(.12, .019, 'lp', 1100, .8, 430, .004), rr(.053, .09), .76]), .71, .8)),
};
