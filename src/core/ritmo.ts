// The pace of a phone: sixty pictures a second where it can, a steady thirty where it cannot, and in both cases the finest picture that allows it. A phone that saves its battery gives thirty whatever is drawn: then the picture must not suffer for it.
export class Ritmo {
  /** pictures a second it goes for */ alvo: 60 | 30 = 60;
  /** size of the picture, 1 = as fine as the quality asks */ k = 1;
  /** time between two pictures, smoothed */ ms = 17;
  private proxima = -1e9;
  private calma = 0;
  private teto = 1;
  private folga = 0;
  private espera = 12;
  /** `piso60`, `piso30`: how coarse the picture may get for the sake of the pace. */
  private piso: { 60: number; 30: number };
  private priorizaImagem: boolean;
  constructor(piso60 = 0.78, piso30 = 0.55, priorizaImagem = false) {
    this.piso = { 60: piso60, 30: piso30 };
    this.priorizaImagem = priorizaImagem;
  }
  /** The browser calls at `t` (ms): is this one drawn? A screen with 120 pictures a second would only heat the phone. */
  vale(t: number): boolean {
    // Accumulate fractional refreshes on 90/144 Hz screens. Start a new
    // interval after a long stall instead of queueing missed frames.
    if (t < this.proxima - 1.5) return false;
    const intervalo = 1000 / this.alvo;
    this.proxima = (t - this.proxima > intervalo * .75 ? t : this.proxima) + intervalo;
    return true;
  }
  /** A picture took `dt` seconds since the one before. True when the size of the picture has changed. */
  mede(dt: number): boolean {
    if (dt <= 0 || dt > 0.25) return false;
    this.ms += (dt * 1000 - this.ms) * Math.min(0.2, dt * 2.4);
    this.calma += dt;
    // Recover on a quieter road. Only count genuinely steady frames;
    // back off if a recent increase immediately missed its budget.
    if (this.teto < 1 && (!this.priorizaImagem || this.ms < 1060 / this.alvo)) {
      this.folga += dt;
      if (this.folga > (this.priorizaImagem ? this.espera : 45)) {
        this.folga = 0;
        this.teto = Math.min(1, this.teto * 1.12);
        this.espera = Math.max(12, this.espera * .66);
      }
    }
    if (this.calma < 2.5) return false;
    // If even 30 fps is out of reach, do not reset to full resolution
    // when switching targets. A 30 Hz battery saver stays below this limit.
    // A steady 30 Hz device already draws the requested image. Changing
    // just the target avoids two blurry resizes followed by a jump to 100%.
    if (this.alvo === 60 && this.ms > (this.priorizaImagem ? 28 : 40)) this.alvo = 30;
    const quer = 1000 / this.alvo, piso = this.piso[this.alvo], k0 = this.k;
    if (this.ms > quer * 1.2) {
      if (this.k > piso + 0.01) {
        if (this.teto < 1 && this.k >= this.teto && this.folga < 5) this.espera = Math.min(45, this.espera * 2);
        this.teto = Math.max(piso, this.k * 0.95);
        this.folga = 0;
        // The cost of a full-screen pass follows area, not width.
        const fator = (quer * 1.02) / this.ms;
        this.k = Math.max(piso, this.k * Math.max(.8, this.priorizaImagem ? Math.sqrt(fator) : fator));
      } else if (this.alvo === 60) {
        this.alvo = 30;
        this.k = this.teto = 1;
        this.ms = 1000 / 30;
      }
    } else if (this.ms < quer * 1.06 && this.k < this.teto) {
      this.k = Math.min(this.teto, this.k * 1.08);
    } else return false;
    this.calma = 0;
    return this.k !== k0;
  }
  /** Back from another app: things may have changed, for instance a phone that is charging now. */
  volta(): boolean {
    const anterior = this.k;
    this.alvo = 60;
    this.k = Math.max(this.k, 0.9);
    this.teto = 1;
    this.ms = 17;
    this.calma = this.folga = 0;
    this.espera = 12;
    this.proxima = -1e9;
    return this.k !== anterior;
  }
}

/** Desktop auto mode. A steady 30 Hz screen can keep its full resolution.
 * Leave enough room between the two thresholds to avoid resize loops. */
export class EscalaPC {
  k = 1;
  private ms = 16;
  private janela = 0;

  mede(dt: number): boolean {
    if (dt <= 0 || dt > .25) return false;
    this.ms += (dt * 1000 - this.ms) * Math.min(dt * 2, .2);
    if ((this.janela += dt) < 3.5) return false;
    const anterior = this.k;
    if (this.ms > 34 && this.k > .55) {
      this.k = Math.max(.55, this.k * Math.max(.78, Math.sqrt(28 / this.ms)));
    } else if (this.ms < 22 && this.k < 1) {
      this.k = Math.min(1, this.k * 1.1);
    } else return false;
    this.janela = 0;
    return this.k !== anterior;
  }
}
