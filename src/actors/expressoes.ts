// Phrase-by-phrase facial emotion and prosody engine for Brazilian Portuguese dialogue.
// Turns every spoken line into a smooth 6-axis emotional curve + syllable-emphasis beats
// so faces react naturally as characters speak (and anticipate upcoming clauses).
import { clamp, sat } from '../core/math.ts';

export interface Expressao {
  /** 0..1 Duchenne smile (corners up, cheeks/lower-lid squint, warm eyes, crow's feet) */
  alegria: number;
  /** 0..1 anger / firm determination (brows lowered & knitted, glabella furrow, lip tension) */
  raiva: number;
  /** 0..1 surprise / questioning / wonder (brows raised, forehead lines, alert eyes) */
  surpresa: number;
  /** 0..1 sadness / regret / empathy (inner brows lifted & tilted AU1+AU4, soft mouth) */
  tristeza: number;
  /** 0..1 fear / urgency / alarm (inner brows raised+knitted, wide eyes, rapid alertness) */
  medo: number;
  /** -1..1 asymmetric smirk / skeptical single-brow lift (sign selects left vs right side) */
  ironia: number;
  /** 0..1 live prosodic stress beat (accented syllable & vocal energy pulse) */
  enfase: number;
  /** -1..1 subtle emotional head tilt cue */
  inclinacao: number;
}

export interface TrechoEmocao {
  inicio: number;
  fim: number;
  alvo: Expressao;
}

export const NEUTRA: Readonly<Expressao> = Object.freeze({
  alegria: 0, raiva: 0, surpresa: 0, tristeza: 0, medo: 0, ironia: 0, enfase: 0, inclinacao: 0,
});

export function zerarExpressao(e: Expressao): void {
  e.alegria = e.raiva = e.surpresa = e.tristeza = e.medo = e.ironia = e.enfase = e.inclinacao = 0;
}

// Brazilian Portuguese lexical cues (accent-normalized lowercase).
const ALEGRIA = /\b(prazer|alegri\w*|feliz\w*|bom dia|boa tarde|boa noite|beleza|tudo bem|tudo certo|tudo na paz|lind[oa]\w*|fof[oa]\w*|querid[oa]\w*|amor|obrigad[oa]|valeu|parabens|adorei|gostei|engra[çc]ad\w*|sorri\w*|cura|moqueca|festa|maravilh\w*|arretad\w*|bao|rainha|consegu\w*|ganh\w*|viva|aeee+|opa|que bom|massa|show|sucesso|amig[oa]\w*|parceir[oa]\w*|campe\w*|voou|cortei|bom menino|de boa|firmeza|tranquil[oa]|partiu|distrai)\b/g;
const RAIVA = /\b(nao esta a venda|larga|solta|chega|basta|sai da|vai embora|errad[oa]\w*|mentir\w*|golpe|ladr[ao]\w*|maluc[oa]\w*|doid[oa]\w*|idiota|absurd\w*|coragem|descar\w*|fumar|mexeu|vai ver|policia|parada|no chao|arma|nao deixa|pega|canalh\w*|amea[çc]\w*|jamais|evacua\w*|ordenei|tirando|no[çc]ao|acabou com|pagar|cala\w*|te orienta|esta pensando|fazer na tua|perdeu a|ninguem manda|pilantra|safado|nao mandei|corta essa)\b/g;
const TRISTEZA = /\b(desculp\w*|perdao|sinto muito|sentimentos|trist\w*|luto|morreu|caiu|perdi|devia ter|nao voo|saudad\w*|enterro|desped\w*|chora\w*|dificil|sozinh\w*|coitad\w*|pena|dor|pesar|falta|nao cura|mixaria|aband\w*|tarde demais|nao deu|destruid\w*|ninguem|nenhuma|nem uma|sumiu|sozinho|sozinha|foi embora|deixou|adeus)\b/g;
const MEDO = /\b(socorro|corre|corram|atirando|nao atira|sirene|perigo|cuidado|foge|simbora|valha|meu deus|nossa senhora|sujou|tempestade|urgente|rapido|depressa|fogo|explod\w*|quase me|matar|assust\w*|abrigo|deixei o bar|por favor|calma|devagar|te cuida|olho aberto|sebo nas)\b/g;
const SURPRESA = /\b(que verdade|como assim|serio|nao acredito|oxe|oxente|uai|egua|caraca|vixe|barbaridade|nossa|olha|uau|espera|hein|cade|onde|quem|por que|sera|impossivel|cavalo|bicicleta|ainda pega|achei que|agora eu vi|louco|viralizar|babado|ouviu isso|nao ja)\b/g;
const IRONIA = /\b(acho que nao|rosto comum|famoso|engra[çc]adinh\w*|lata-velha|teimos\w*|admirava|sargento|jura|pois e|ta achando|trio eletrico|imagina|foi sorte|pelo menos|sei|ne|viu|melhor que muito|dormir tarde|largou a ro[çc]a|dono da rua|esse safado|duas palavras)\b/g;

function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function hits(s: string, re: RegExp): number {
  re.lastIndex = 0;
  let n = 0;
  while (re.exec(s)) n++;
  return n;
}

function hashSign(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h & 1) ? 1 : -1;
}

function pontuarTrecho(raw: string, side: number): Expressao {
  const s = norm(raw);
  const excl = (raw.match(/!/g) ?? []).length;
  const quest = (raw.match(/\?/g) ?? []).length;
  const retic = /\.\.\.|…/.test(raw);
  const hasNao = /\b(nao|nunca|nem|nada)\b/.test(s);

  let alegria = Math.min(1, hits(s, ALEGRIA) * 0.48);
  let raiva = Math.min(1, hits(s, RAIVA) * 0.52);
  let tristeza = Math.min(1, hits(s, TRISTEZA) * 0.50);
  let medo = Math.min(1, hits(s, MEDO) * 0.52);
  let surpresa = Math.min(1, hits(s, SURPRESA) * 0.46);
  let ironMag = Math.min(1, hits(s, IRONIA) * 0.48);

  // Punctuation prosody shapes the expression even for neutral wording.
  if (quest && excl) {
    surpresa = Math.min(1, surpresa + 0.65);
    raiva = Math.min(1, raiva + (medo > 0.2 ? 0.15 : 0.35));
  } else if (quest) {
    surpresa = Math.min(1, surpresa + 0.44);
    ironMag = Math.max(ironMag, 0.22);
  }
  if (excl) {
    const boost = Math.min(0.32, 0.18 * excl);
    if (medo >= raiva && medo > 0.15) medo = Math.min(1, medo + boost);
    else if (raiva >= alegria && raiva > 0.12) raiva = Math.min(1, raiva + boost);
    else if (alegria > 0.12) alegria = Math.min(1, alegria + boost);
    else if (surpresa > 0.12) surpresa = Math.min(1, surpresa + boost);
    else raiva = Math.min(1, raiva + 0.24 * excl); // emphatic imperative / exclamation
  }
  if (retic) {
    if (tristeza > 0 || (alegria === 0 && raiva === 0)) tristeza = Math.min(1, tristeza + 0.34);
    else ironMag = Math.min(1, ironMag + 0.28);
  }
  if (hasNao && alegria === 0 && medo === 0 && tristeza < 0.2 && raiva < 0.3) {
    raiva = Math.min(1, raiva + 0.22);
  }

  // Keep conflicting emotions from cancelling into a muddy face: let the dominant affect lead.
  if (raiva > 0.35 || medo > 0.35) alegria *= 0.2;
  if (tristeza > 0.4) { alegria *= 0.25; raiva *= 0.5; }
  if (alegria > 0.45 && ironMag < 0.3) tristeza *= 0.3;

  // Even calm conversational statements keep a tiny bit of human warmth/engagement.
  const total = alegria + raiva + surpresa + tristeza + medo + ironMag;
  if (total < 0.12) {
    alegria = 0.14;
    ironMag = 0.08;
  }

  const ironia = side * ironMag * (raiva > 0.55 || medo > 0.55 ? 0.3 : 1);
  // Subtle natural head tilt: curious/sad/ironic clauses tilt gently; angry clauses stay level/forward.
  const inclinacao = clamp(
    side * (0.45 * surpresa + 0.35 * tristeza + 0.40 * Math.abs(ironia) + 0.18 * alegria) * (1 - 0.8 * raiva),
    -1, 1,
  );

  return {
    alegria: sat(alegria),
    raiva: sat(raiva),
    surpresa: sat(surpresa),
    tristeza: sat(tristeza),
    medo: sat(medo),
    ironia: clamp(ironia, -1, 1),
    enfase: 0,
    inclinacao,
  };
}

/** Splits a Brazilian Portuguese line into timed emotional clauses. */
export function analisarEmocoes(texto: string): TrechoEmocao[] {
  const clean = texto.trim();
  if (!clean) return [];
  const rawParts = clean.match(/[^.!?;…—–]+(?:[.!?;…—–]+|$)/g) ?? [clean];
  const parts = rawParts.map(s => s.trim()).filter(Boolean);
  if (!parts.length) return [];

  const weights = parts.map(p => Math.max(4, p.replace(/\s+/g, '').length + (/[.!?…]/.test(p) ? 4 : 1)));
  const total = weights.reduce((a, b) => a + b, 0);
  const baseSide = hashSign(clean);
  const out: TrechoEmocao[] = [];
  let acc = 0;
  for (let i = 0; i < parts.length; i++) {
    const inicio = acc / total;
    acc += weights[i];
    const fim = acc / total;
    // Alternate subtle asymmetry gently across clauses so long lines feel organic
    const side = i % 2 === 0 ? baseSide : -baseSide;
    out.push({ inicio, fim, alvo: pontuarTrecho(parts[i], side) });
  }
  return out;
}

/** Sample smooth emotion curve at normalized utterance time t (0..1), with ~10% clause anticipation
 *  and live prosodic emphasis synced to syllable energy / mouth opening. */
export function amostrarExpressao(
  trechos: TrechoEmocao[],
  t: number,
  energia: number,
  abertura: number,
  saida: Expressao,
): void {
  if (!trechos.length || t <= 0 || t >= 1) {
    zerarExpressao(saida);
    return;
  }
  // Anticipate upcoming emotional shift slightly (humans start moving brows ~100ms before a new clause)
  const ta = clamp(t + 0.045, 0, 0.9999);
  let i = 0;
  while (i + 1 < trechos.length && ta >= trechos[i].fim) i++;
  const cur = trechos[i];
  const prev = i > 0 ? trechos[i - 1] : null;
  const span = Math.max(0.05, cur.fim - cur.inicio);
  const u = clamp((ta - cur.inicio) / span, 0, 1);

  // Smooth crossfade from previous clause across the first 22% of the new clause
  let k = 1;
  if (prev && u < 0.22) {
    const q = u / 0.22;
    k = q * q * (3 - 2 * q);
  }
  const a = prev ? prev.alvo : cur.alvo;
  const b = cur.alvo;

  // Envelope: ramp in cleanly at utterance start, taper softly near very end
  const env = Math.min(1, t / 0.08) * Math.min(1, (1 - t) / 0.09);
  const envS = env * env * (3 - 2 * env);

  saida.alegria = (a.alegria * (1 - k) + b.alegria * k) * envS;
  saida.raiva = (a.raiva * (1 - k) + b.raiva * k) * envS;
  saida.surpresa = (a.surpresa * (1 - k) + b.surpresa * k) * envS;
  saida.tristeza = (a.tristeza * (1 - k) + b.tristeza * k) * envS;
  saida.medo = (a.medo * (1 - k) + b.medo * k) * envS;
  saida.ironia = (a.ironia * (1 - k) + b.ironia * k) * envS;
  saida.inclinacao = (a.inclinacao * (1 - k) + b.inclinacao * k) * envS;

  // Live prosodic beat driven by vocal amplitude + syllable opening + emotional arousal
  const intensidade = 0.45 + 0.55 * Math.max(saida.raiva, saida.surpresa, saida.alegria, saida.medo);
  const pulso = sat(Math.max(energia, abertura * 0.85) * 1.15 - 0.18);
  saida.enfase = sat(pulso * intensidade * envS);
}
