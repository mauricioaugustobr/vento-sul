// One utterance, owned by the speaker. The clock belongs to the sound source,
// so pausing or dropping a render frame cannot make the lips lag behind it.
import { articular, fonemas, type Boca, type Fonema } from './fonemas.ts';
import { amostrarExpressao, analisarEmocoes, zerarExpressao, type Expressao, type TrechoEmocao } from './expressoes.ts';
import { sat } from '../core/math.ts';

type Relogio = Pick<BaseAudioContext, 'currentTime'>;
type Gravacao = Pick<AudioBuffer, 'duration' | 'getChannelData' | 'sampleRate'>;
interface Energia { nivel: Float32Array; inicio: number; fim: number }
const cache = new WeakMap<Gravacao, Energia>();

/** Short RMS windows of the isolated voice, never the music or the master bus.
 * The game packs and procedural speech are mono. Keep only the envelope. */
function analisar(b: Gravacao): Energia {
  const antiga = cache.get(b);
  if (antiga) return antiga;
  const x = b.getChannelData(0), n = Math.max(1, Math.ceil(b.duration / 0.012));
  const nivel = new Float32Array(n);
  let pico = 0;
  for (let j = 0, i = 0; j < n; j++) {
    const fim = Math.round((j + 1) * x.length / n), qtd = fim - i;
    let soma = 0;
    for (; i < fim; i++) soma += x[i] * x[i];
    nivel[j] = Math.sqrt(soma / Math.max(1, qtd));
    pico = Math.max(pico, nivel[j]);
  }
  // Compress the voiced range. Unvoiced consonants can be much quieter.
  for (let i = 0; i < n; i++) nivel[i] = Math.sqrt(sat((nivel[i] - Math.max(0.0008, pico * 0.012)) / Math.max(0.004, pico * 0.56)));
  let inicio = 0, fim = n;
  while (inicio < n && !nivel[inicio]) inicio++;
  while (fim > inicio && !nivel[fim - 1]) fim--;
  const e = { nivel, inicio, fim };
  cache.set(b, e);
  return e;
}

/** Fit the text to the actual take. Find a sequence of boundaries in order,
 * preferring vowel nuclei on strong sounds and closures in quiet valleys.
 * A duration prior keeps adjacent syllables from swapping or collapsing. */
function alinhar(f: Fonema[], e: Energia) {
  const { nivel, inicio, fim } = e, n = fim - inicio;
  if (!f.length || n < f.length || n * f.length > 250000) return;
  const anterior = new Float32Array(n + 1).fill(Infinity), custo = new Float32Array(n + 1);
  const volta = new Uint32Array((n + 1) * f.length), erro = new Float32Array(n + 1);
  anterior[0] = 0;
  for (let i = 0; i < f.length; i++) {
    const som = f[i], dur = (som.fim - som.inicio) * n;
    const alvo = som.pausa ? 0 : som.abertura === 0 ? 0.16 : 0.22 + som.abertura * 0.65;
    const desvio = Math.max(1.8, dur * (som.pausa ? 1.1 : 0.56));
    const max = Math.max(Math.ceil(n / f.length), Math.ceil(dur + 3 * desvio));
    for (let k = 1; k <= n; k++) {
      const delta = nivel[inicio + k - 1] - alvo;
      erro[k] = erro[k - 1] + delta * delta * (som.pausa ? 2 : 1);
    }
    custo.fill(Infinity);
    for (let k = i + 1; k <= n - (f.length - 1 - i); k++) {
      let melhor = Infinity, ponto = 0;
      for (let j = Math.max(i, k - max); j < k; j++) {
        const d = (k - j - dur) / desvio;
        const c = anterior[j] + erro[k] - erro[j] + 0.42 * d * d;
        if (c < melhor) { melhor = c; ponto = j; }
      }
      custo[k] = melhor;
      volta[i * (n + 1) + k] = ponto;
    }
    anterior.set(custo);
  }
  for (let i = f.length - 1, k = n; i >= 0; i--) {
    f[i].fim = k / n;
    k = volta[i * (n + 1) + k];
    f[i].inicio = k / n;
  }
}

export class Fala {
  readonly boca: Boca = { abertura: 0, largura: 0, bico: 0, labio: 0 };
  readonly emocao: Expressao = { alegria: 0, raiva: 0, surpresa: 0, tristeza: 0, medo: 0, ironia: 0, enfase: 0, inclinacao: 0 };
  private sons: Fonema[];
  private trechos: TrechoEmocao[];
  private duracao: number;
  private tempo = 0;
  private espera = 0;
  private audio?: { ctx: Relogio; inicio: number; taxa: number; e: Energia };
  private terminou = false;
  constructor(texto: string, segundos: number) {
    this.sons = fonemas(texto);
    this.trechos = analisarEmocoes(texto);
    this.duracao = Math.max(0.01, segundos);
  }
  get ativa() { return !this.terminou; }
  parar() {
    this.terminou = true;
    this.audio = undefined;
    articular(this.sons, 1, this.boca);
    zerarExpressao(this.emocao);
  }
  /** Hold a closed pose during decoding. If a device never replies, fall back
   * to the source text rather than leaving the actor waiting indefinitely. */
  aguardar(limite: number) { this.espera = limite; }
  texto() { this.espera = 0; }
  /** SpeechSynthesis provides word offsets but no PCM. Follow the device
   * clock at each word, interpolating within it via the text timings. */
  palavra(indice: number) {
    if (!this.ativa || this.audio) return;
    this.espera = 0;
    const som = this.sons.find(s => s.indice >= indice && !s.pausa);
    if (som) this.tempo = this.duracao * som.inicio;
  }
  gravacao(b: Gravacao, ctx: Relogio, inicio: number, taxa = 1) {
    if (!this.ativa || !b.duration || taxa <= 0) return;
    this.espera = 0;
    const e = analisar(b);
    // The recording itself includes the actual lead-in and trailing silence.
    while (this.sons.at(-1)?.pausa) this.sons.pop();
    const end = this.sons.at(-1)?.fim ?? 1;
    for (const s of this.sons) { s.inicio /= end; s.fim /= end; }
    alinhar(this.sons, e);
    this.audio = { ctx, inicio, taxa, e };
    this.duracao = b.duration;
  }
  /** Seconds left for the actor's gesture layer, zero after releasing the pose. */
  avancar(dt: number): number {
    if (this.terminou) return 0;
    const a = this.audio;
    if (a) {
      this.tempo = (a.ctx.currentTime - a.inicio) * a.taxa;
    } else {
      if (this.espera > 0) { this.espera -= dt; if (this.espera > 0) return this.duracao; dt = -this.espera; }
      this.tempo += dt;
    }
    if (this.tempo >= this.duracao) { this.parar(); return 0; }
    const t = this.tempo / this.duracao, b = this.boca;
    if (!a) {
      articular(this.sons, t, b);
      amostrarExpressao(this.trechos, t, b.abertura, b.abertura, this.emocao);
      return this.duracao - this.tempo;
    }
    const { nivel, inicio, fim } = a.e, pos = nivel.length * t;
    // Slight anticipation of the sound, with a short release into pauses.
    const i = Math.floor(pos);
    let energia = 0;
    for (let j = -2; j <= 3; j++) energia += (nivel[i + j] ?? 0) * (4 - Math.abs(j - 1));
    energia /= 15;
    const peso = sat(energia * 4.8);
    const tu = (pos + 0.8 - inicio) / Math.max(1, fim - inicio);
    articular(this.sons, tu, b);
    b.abertura *= peso * (0.53 + 0.47 * energia);
    b.largura *= peso;
    b.bico *= peso;
    b.labio *= peso;
    amostrarExpressao(this.trechos, sat(tu), energia, b.abertura, this.emocao);
    return (this.duracao - this.tempo) / a.taxa;
  }
}
