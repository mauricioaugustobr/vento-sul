import { duracao, type Partitura } from './partitura.ts';

// A felt hammer and two slightly detuned strings. Cache the waveforms per context,
// so the keyboard and all ten public-domain scores use the same instrument.
const timbres = new WeakMap<BaseAudioContext, PeriodicWave[]>();
export function nota(ctx: BaseAudioContext, bus: AudioNode, midi: number, start: number, dur: number, volume: number) {
  let ondas = timbres.get(ctx);
  if (!ondas) {
    ondas = [[0, 1, .39, .24, .07, .14, .044, .035, .024, .025, .012], [0, .83, .28, .09, .035, .008],
      [0, .06, .25, .45, .26, .53, .26, .41, .22, .2, .29, .21, .13, .14, .08, .035]].map((b) =>
        ctx.createPeriodicWave(new Float32Array(b.length), Float32Array.from(b)));
    timbres.set(ctx, ondas);
  }
  const f = 440 * 2 ** ((midi - 69) / 12), t = start, lift = t + Math.max(.065, dur * .96);
  const gain = volume * .26 * Math.min(1.2, (360 / f) ** .17);
  for (let i = 0; i < 3; i++) {
    const hammer = i === 2, env = ctx.createGain(), osc = ctx.createOscillator();
    osc.setPeriodicWave(ondas[i]);
    osc.frequency.value = f * [1.00045, .99927, 1.003][i];
    const top = gain * [.67, .52, .18][i], tail = hammer ? .065 : .16 + Math.min(.28, 62 / f);
    const end = hammer ? t + tail : lift + tail;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(top, t + (hammer ? .002 : .006));
    if (!hammer) {
      const decay = (i === 0 ? 1.65 : .78) * (f / 320) ** .48;
      env.gain.exponentialRampToValueAtTime(Math.max(.00001, top * .72 * Math.exp(-decay * (lift - t))), lift);
    }
    env.gain.exponentialRampToValueAtTime(.00001, end);
    osc.connect(env); env.connect(bus); osc.start(t); osc.stop(end + .005);
    osc.onended = () => { osc.disconnect(); env.disconnect(); };
  }
}

/** The audio clock drives the count-in, keys and lyrics. Only schedule the next fraction
 * of a second so pause, exit and a change of score take effect immediately. */
export class Sala {
  private ctx: AudioContext;
  private dest: AudioNode;
  private bus: GainNode | null = null;
  private live: GainNode;
  private start = 0;
  private index = 0;
  private events: number[][] = [];
  partitura: Partitura | null = null;
  beat = 0;
  tocando = false;
  fim = false;
  constructor(ctx: AudioContext, dest: AudioNode) {
    this.ctx = ctx; this.dest = dest;
    this.live = ctx.createGain(); this.live.connect(dest);
  }
  tecla(midi: number) {
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    nota(this.ctx, this.live, midi, this.ctx.currentTime, .82, .88);
  }
  private silencia(bus: GainNode | null) {
    if (!bus) return;
    bus.gain.setTargetAtTime(0, this.ctx.currentTime, .012);
    setTimeout(() => bus.disconnect(), 95);
  }
  pausa() {
    this.tocando = false;
    this.silencia(this.bus); this.bus = null;
  }
  tocar(p: Partitura | null) {
    this.pausa();
    this.partitura = p;
    this.fim = false; this.beat = p?.versos ? -3 : 0;
    if (!p) return;
    this.events = [...p.notas].sort((a, b) => a[0] - b[0]);
    this.continua();
  }
  continua() {
    const p = this.partitura;
    if (!p || this.tocando) return;
    if (this.fim) { this.tocar(p); return; }
    const c = this.ctx;
    if (c.state === 'suspended') void c.resume();
    this.bus = c.createGain(); this.bus.connect(this.dest);
    this.start = c.currentTime + .045 - this.beat * 60 / p.bpm;
    this.index = 0; this.tocando = true; this.tick();
  }
  tick() {
    const p = this.partitura, bus = this.bus;
    if (!this.tocando || !p || !bus) return;
    const unit = 60 / p.bpm, now = this.ctx.currentTime;
    this.beat = Math.max(this.beat, (now - this.start) / unit);
    while (this.index < this.events.length) {
      const [a, d, ...keys] = this.events[this.index];
      if (a * unit + this.start > now + .32) break;
      this.index++;
      const remaining = (a + d - Math.max(a, this.beat)) * unit;
      if (remaining <= .015) continue;
      const t = Math.max(now, a * unit + this.start);
      keys.forEach((k) => nota(this.ctx, bus, k, t, remaining, 1 / Math.sqrt(keys.length)));
    }
    if (this.beat >= duracao(p)) {
      this.beat = duracao(p); this.fim = true; this.tocando = false;
      this.bus = null; setTimeout(() => bus.disconnect(), 550);
    }
  }
  fechar() { this.pausa(); this.silencia(this.live); }
}
