// Mixer: puts every sound in its place around the camera. The sounds themselves are calculated in src/audio.
import { APARELHO } from './aparelho.ts';
import type { Auto } from '../actors/auto.ts';
import type { Person } from '../actors/person.ts';
import type { Fala } from '../actors/fala.ts';
import type { Job } from '../audio/make.ts';
import { Dub } from '../audio/dub.ts';
import { Sons } from '../audio/sons.ts';
import { MOTORES, giros, temTurbo, type MotorBR } from '../audio/motores.ts';
import { STATIONS } from '../audio/stations.ts';
import type { Game } from '../game/game.ts';
import type { Bike } from '../physics/bike.ts';
import type { Car } from '../physics/car.ts';
import LOOPS_ from '../audio/loops.json' with { type: 'json' };
import { SPEC } from '../physics/specs.ts';
import { SURF } from '../physics/world.ts';
import { CAST } from '../story/cast.ts';
import { CIDADE, district } from '../world/map.ts';
import { clamp, hypot, sat, smooth } from './math.ts';

type Req = Omit<Job, 'id'>;
/** ConvolverNode requires the device sample rate. The street response is generated at 44.1 kHz. */
function streetImpulse(c: AudioContext, input: AudioBuffer[]): AudioBuffer {
  const step = input[0].sampleRate / c.sampleRate;
  const out = c.createBuffer(2, Math.round(input[0].length / step), c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const src = input[ch].getChannelData(0), dst = out.getChannelData(ch);
    if (step === 1) { dst.set(src); continue; }
    for (let i = 0; i < dst.length; i++) {
      const x = i * step, j = Math.floor(x);
      dst[i] = src[j] + ((src[j + 1] ?? 0) - src[j]) * (x - j);
    }
  }
  return out;
}

/** Exact length of the repeating part of each piece of the score, in seconds (written by tools/audio). */
const LOOPS = LOOPS_ as unknown as Record<string, [number, number]>;
const V = 343, OPEN = new Set(['ferrao', 'duna', 'espuma', 'arraia', 'traineira']), STEP: Record<string, string> = { asfalto: 'asfalto', calcada: 'calcada', pedra: 'concreto', concreto: 'concreto', grama: 'grama', areia: 'areia', terra: 'terra', madeira: 'madeira', metal: 'metal', agua: 'agua' };
/** Relative loudness of the short sounds. */
const VOL: Record<string, number> = { pistola: 0.85, smg: 0.75, escopeta: 1, fuzil: 0.95, sinal: 0.7, explosao: 1.5, trovao: 2.6, raio: 1.9, bipe: 0.5, dingdong: 0.7, carrinho: 0.75, empurrao: 0.9, porta_aco: 1.1, batida: 0.7, batidao: 1.05, atropela: 0.8, corpo: 0.6, queda: 0.7, vento: 0.7, porta: 0.6, portafecha: 0.75, recarga: 0.6, ricochete: 0.7, carne: 0.8, mergulho: 0.9, abre: 0.9, pane: 1.1, vidro: 0.8, plastico: 0.6, metal: 0.65, trava: 0.6, degrau: 0.42, encosta: 0.8, escada: 0.55, campainha: 0.5, relincho: 0.95, bufa: 0.75, revolver: 1, longa: 1.25, recarga12: 0.65, tambor: 0.6, quica: 0.55, pino: 0.5, foguete: 1.05, lancador: 0.9, bombinha: 0.85, fumaca: 0.7, lamina: 0.8, panela: 1, chinelada: 1.05, pegachinelo: 0.6, torcida_gol: 1.6, aplauso: 0.8, apito_juiz: 0.7 };
/** loops heard from inside something */ const DENTRO = new Set(['chuva_teto', 'ar', 'elev_motor', 'elev_musica', 'interno', 'escritorio']);
const LOUD: Record<string, number> = { passa: 0.35, clica: 0.5, abre: 0.5, volta: 0.45, erro: 0.6, arma: 0.6, seco: 0.7, acerto: 0.5, abate: 0.65, foto: 0.7, caixa: 0.6, mensagem: 0.55, pipa: 0.7, contagem: 0.75, largada: 0.85, portao: 0.5, chegada: 0.8, missao: 0.85, passou: 0.95, ganhou: 0.9, falhou: 0.85, morte: 0.9, preso: 0.85, sirene: 0.6, livre: 0.65 };
const FIRST = ['ui_clica', 'ui_passa', 'ui_abre', 'ui_volta', 'ui_missao', 'ui_mensagem', 'ui_erro', 'passo_calcada', 'passo_asfalto', 'passo_areia', 'passo_grama', 'passo_terra', 'passo_madeira', 'porta', 'portafecha', 'batida', 'batidao', 'soco', 'pancada', 'corpo', 'queda', 'vento', 'pistola', 'atropela', 'ui_sirene', 'ui_livre', 'ui_caixa', 'ui_arma', 'ui_acerto', 'ui_abate', 'ui_seco', 'recarga', 'lata', 'ricochete', 'carne', 'plastico', 'metal', 'madeira', 'vidro', 'mergulho', 'ui_portao', 'ui_contagem', 'ui_largada', 'ui_chegada', 'ui_foto', 'ui_pipa', 'ui_passou', 'ui_ganhou', 'ui_falhou', 'ui_morte', 'ui_preso', 'explosao', 'trovao', 'smg', 'fuzil', 'escopeta', 'taco', 'pneu', 'lataria', 'abre', 'sinal', 'passo_concreto', 'passo_metal', 'passo_agua', 'bracada', 'bola', 'spray', 'conserto', 'pane', 'faisca', 'trava', 'degrau', 'encosta', 'escada'];
const AMB = ['mar', 'cidade', 'passaros', 'grilos', 'vento', 'ar', 'rolagem', 'derrapa', 'agua', 'cascalho', 'chuva', 'chuva_teto', 'sirene_a', 'sirene_b', 'buzina_a', 'buzina_b', 'buzina_c', 'buzina_n', 'buzina_u', 'cambio', 'rotor', 'turbina', 'jato', 'fogo', 'sapos', 'sirene_t'];

/** Remembers the last value sent to a parameter, so that the audio thread only hears about real changes. */
class Knob { private v = NaN; p: AudioParam; constructor(p: AudioParam, v?: number) { this.p = p; if (v !== undefined) { p.value = v; this.v = v; } } to(v: number, t: number, tau: number) { if (Math.abs(v - this.v) < 0.004 * Math.max(0.05, Math.abs(this.v))) return; this.v = v; if (tau <= 0) p0(this.p, v, t); else this.p.setTargetAtTime(v, t, tau); } }
const p0 = (p: AudioParam, v: number, t: number) => { p.cancelScheduledValues(t); p.setValueAtTime(v, t); };

/** A sound that goes on, started when it is first heard and stopped when it has been silent for a while. */
class Loop {
  private A: Audio; key: Req; i: number; g: GainNode; f: BiquadFilterNode; p: StereoPannerNode; src: AudioBufferSourceNode | null = null; private kg: Knob; private kf: Knob; private kp: Knob; private kr: Knob | null = null; private quiet = 0;
  constructor(A: Audio, key: Req, bus: AudioNode, i = 0) { this.A = A; this.key = key; this.i = i; const c = A.ctx!; this.g = c.createGain(); this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.p = c.createStereoPanner(); this.kg = new Knob(this.g.gain, 0); this.kf = new Knob(this.f.frequency, 16000); this.kp = new Knob(this.p.pan, 0); this.f.connect(this.g); this.g.connect(this.p); this.p.connect(bus); }
  set(v: number, pan = 0, rate = 1, lp = 16000, tau = 0.06) {
    const t = this.A.ctx!.currentTime; if (v < 0.0015) { this.kg.to(0, t, tau); if (this.src && t - this.quiet > 1.2 + tau * 5) this.stop(); return; } this.quiet = t; if (!this.src) { const b = this.A.get(this.key)?.[this.i]; if (!b) return; const s = this.A.ctx!.createBufferSource(); s.buffer = b; s.loop = true; s.connect(this.f); s.start(t, this.key.kind === 'motor' ? 0 : Math.random() * b.duration); this.src = s; this.kr = new Knob(s.playbackRate, rate); }
    this.kg.to(v, t, tau); this.kr!.to(rate, t, 0.04); this.kf.to(lp, t, 0.08); this.kp.to(pan, t, 0.05);
  }
  stop() { try { this.src?.stop(); } catch { /* it had already ended */ } this.src?.disconnect(); this.src = null; }
  drop() { this.stop(); this.p.disconnect(); }
}
/** The running sound of one vehicle: engine at three speeds, tyres, horn and siren. */
class Motor {
  a: Auto; private A: Audio; private bus: GainNode; e: Loop[] = []; l = new Map<string, Loop>(); base: [number, number, number] = [1, 1, 1]; private lv = 0; private vr = 0; private slip = 0; private tail = 0; private bell = 0; keep = 0;
  private perfil?: MotorBR;
  private pressao = 0;
  constructor(A: Audio, a: Auto) {
    this.A = A; this.a = a; this.bus = A.ctx!.createGain(); this.bus.connect(A.world!);
    const s = SPEC[a.id], perfil = this.perfil = MOTORES[a.id];
    if (s.cyl || perfil) {
      const motor = { cyl: s.cyl, tone: s.tone, idle: s.idle, red: s.red, kind: a.id === 'hum' ? 'mil' : s.kind, perfil };
      const key: Req = { kind: 'motor', name: 'm_' + a.id, motor };
      this.base = giros(motor);
      for (let i = 0; i < 3; i++) this.e.push(new Loop(A, key, this.bus, i));
    }
  }
  loop(n: string) { let l = this.l.get(n); if (!l) this.l.set(n, (l = new Loop(this.A, { kind: 'loop', name: n }, this.bus))); return l; }
  tick(dt: number, mine: boolean, closed: boolean) {
    const A = this.A, a = this.a, v = a.v, b = v.b, q = A.where(b.p.x, b.p.y + 0.6, b.p.z), d = q.d, spec = SPEC[a.id], air = a.kind === 'heli' || a.kind === 'aviao'; const e = A.ear, vr = mine || d < 0.5 ? 0 : ((b.v.x - e.vx) * q.x + (b.v.y - e.vy) * q.y + (b.v.z - e.vz) * q.z) / d; this.vr += (clamp(vr, -90, 90) - this.vr) * Math.min(1, dt * 7); const dop = V / (V + this.vr), ref = air ? 42 : a.kind === 'barco' ? 16 : 9, near = 1 / (1 + (d / ref) * (d / ref)), pan = mine ? q.pan * 0.35 : q.pan, dull = 1 / (1 + Math.pow(d / (ref * 9), 1.4)), lpAll = (closed && !mine ? 0.3 : 1 - 0.78 * (mine ? 0 : A.abafa)) * dull;
    const on = v.engineOn && !v.dead && !v.broken, load = clamp('box' in v ? (v as Car).box.load : v.load, 0, 1); this.lv += ((on ? load : 0) - this.lv) * Math.min(1, dt * 9); const L = this.lv, vol = near * (mine ? 1 : 0.85 * (1 - 0.55 * A.abafa));
    if (this.e.length) {
      const p = this.perfil, ev = p?.familia === 'eletrico', B = this.base;
      // Single-speed electric drive follows road speed, even when coasting. No idle or clutch flare.
      const rpm = ev ? v.speedAbs * 3.6 / spec.top * spec.red : Math.max(spec.idle * .7, v.rpm || spec.idle);
      const u = clamp(rpm / spec.red, 0, 1.1), shift = p && !ev && (v as Car).box.shift > 0;
      const power = shift ? L * .14 : L, level = vol * (mine ? (closed ? .52 : .82) : 1);
      const trim = a.kind === 'aviao' ? .72 : a.id === 'hum' ? .74 : spec.tone > 1.3 ? .85 : 1;
      const gain = ev ? smooth(.08, 1.8, v.speedAbs) * (.041 + .085 * power + .042 * u)
        : v.rpm > spec.idle * .3 ? (.1 + .13 * power + .15 * u + .09 * power * u) * trim : 0;
      const g = on ? gain * level : 0, w = [0, 0, 0];
      if (rpm <= B[0]) w[0] = 1;
      else if (rpm >= B[2]) w[2] = 1;
      else {
        const j = rpm < B[1] ? 0 : 1, t = Math.log(rpm / B[j]) / Math.log(B[j + 1] / B[j]) * Math.PI * .5;
        w[j] = Math.cos(t); w[j + 1] = Math.sin(t);
      }
      const lp = (700 + 2600 * u + (1500 + 6500 * u) * power) * lpAll * (mine && closed ? .6 : 1) + 160;
      for (let i = 0; i < 3; i++) this.e[i].set(g * w[i], pan, clamp((rpm / B[i]) * dop, .25, 3), lp, shift ? .018 : .045);
      if (spec.esportivo?.eletrico) {
        const active = on && (v as Car).box.gear > 0;
        const assist = L * smooth(.5, 5, v.speedAbs) * (1 - .6 * smooth(25, 65, v.speedAbs));
        const rate = clamp(v.speedAbs / 24, .20, 3.8) * dop;
        this.loop('hibrido').set(active ? level * assist * .065 : 0, pan, rate, 4100 * lpAll + 250, .04);
      }
      if (p && temTurbo(p)) {
        const goal = on ? power * smooth(.18, .67, u) : 0;
        this.pressao += (goal - this.pressao) * Math.min(1, dt * (goal > this.pressao ? 5 : 8));
        const hiss = Math.max(0, this.pressao - goal) * (p.familia === 'turbo' ? .071 : .027);
        const rate = (.36 + this.pressao * .68) * (.72 + p.caixa / 2200) * dop;
        this.loop('compressor').set(on ? level * (.035 * this.pressao + hiss) : 0, pan, rate, 6000 * lpAll + 200, .025);
      }
    }
    if (a.id === 'hum') { const sp = v.speedAbs; this.loop('cambio').set(near * (mine ? 0.05 : 0.03) * smooth(1.5, 11, sp) * (0.45 + 0.55 * L), pan, clamp(sp / 15, 0.25, 2.6) * dop, 5200 * lpAll + 260, 0.06); } // the gearbox sings with the road
    if (a.id === 'tuiuiu') { const T = (v as unknown as { throttle: number }).throttle, u = clamp(v.rpm / spec.red, 0, 1), k = on ? 0.35 + 0.65 * u : 0; this.loop('turbofan').set(vol * k * (0.42 + 0.5 * T) * (mine && closed ? 0.4 : 1), pan, (0.62 + 0.55 * u) * dop, (1500 + 9000 * u) * lpAll + 200, 0.2); this.loop('jato').set(vol * (0.05 + 0.75 * T * T) * (on ? 1 : 0) * (mine && closed ? 0.5 : 1), pan, (0.55 + 0.3 * T) * dop, (700 + 5000 * T) * lpAll + 200, 0.2); this.loop('apu').set(!on && d < 90 && a.tag === 'patio' ? near * 0.11 : 0, pan, 1, 9000 * dull, 0.4); }
    if (a.id === 'carcara') { const T = (v as unknown as { throttle: number }).throttle, k = on ? 0.25 + 0.75 * T : 0; this.loop('jato').set(vol * (0.1 + 0.75 * T * T) * (on ? 1 : 0) * (mine && closed ? 0.45 : 1), pan, (0.7 + 0.45 * T) * dop, (900 + 7000 * T) * lpAll + 200, 0.15); this.loop('turbina').set(vol * k * 0.16, pan, (0.55 + 0.6 * T) * dop, 9000 * dull, 0.2); }
    if (a.kind === 'heli') { const R = (v as unknown as { rotor: number }).rotor, k = R * R; this.loop('rotor').set(vol * k * (0.42 + 0.16 * Math.abs(v.ctl.lift)) * (mine && closed ? 0.55 : 1), pan, (0.35 + 0.65 * R) * dop, (R < 0.98 ? 1600 : 3800) * lpAll + 220, 0.08); this.loop('turbina').set(vol * k * 0.11, pan, (0.4 + 0.62 * R) * dop, 7000 * dull * (mine && closed ? 0.4 : 1), 0.15); }
    if ('wheels' in v && d < 120) { let s = 0, dust = 0, touch = 0; for (const w of (v as Car).wheels) { if (!w.touch) continue; touch++; const S = SURF[w.surf]; if (S.dust > 0.2 || w.surf === 'grama') dust += 0.25; else s = Math.max(s, w.slip); } const sp = Math.hypot(b.v.x, b.v.z), wet = v.P.wet, sk = touch ? smooth(0.28, 0.95, s) * sat(sp / 7 + ('box' in v && L > 0.6 ? 0.5 : 0)) * (1 - wet * 0.65) : 0; this.slip += (sk - this.slip) * Math.min(1, dt * (sk > this.slip ? 16 : 9)); this.loop('derrapa').set(near * this.slip * 0.34 * (air ? 0.4 : 1), pan, (0.86 + 0.22 * sat(sp / 35)) * dop, 5200 * lpAll + 300, 0.04); this.loop('cascalho').set(near * dust * sat(sp / 18) * 0.34, pan, 0.7 + 0.5 * sat(sp / 30), 6000 * lpAll + 300, 0.08); if (mine || d < 45) this.loop('rolagem').set(near * (touch ? 1 : 0) * smooth(4, 42, sp) * (mine ? 0.42 : 0.3) * (1 + wet * 0.7), pan, 0.7 + 0.6 * sat(sp / 45), (900 + wet * 3200) * lpAll + 200, 0.1); }
    if (a.kind === 'barco') { const sp = Math.hypot(b.v.x, b.v.z); this.loop('agua').set(near * smooth(0.8, 16, sp) * 0.42 * sat(v.under * 4 + 0.2), pan, 0.8 + 0.4 * sat(sp / 20), 7000 * lpAll + 300, 0.12); }
    if (v.model.crank) { /* chain, freewheel and bell instead of an engine and a horn */ const w = v as unknown as Bike, sp = Math.hypot(b.v.x, b.v.z), roll = w.ground ? smooth(0.6, 5, sp) : 0, push = w.cadence > 0 ? 1 : 0; this.loop('corrente').set(near * roll * (0.05 + 0.13 * push), pan, clamp(0.45 + sp / 9, 0.4, 2), 9000 * lpAll + 300, 0.08); this.loop('catraca').set(near * roll * (1 - push) * 0.13, pan, clamp(sp / 5.5, 0.25, 2.6), 13000 * lpAll + 300, 0.05); this.bell -= dt; if (a.horn > 0 && this.bell <= 0) { this.bell = 0.95; A.at('campainha', b.p.x, b.p.y + 1, b.p.z, 1, 1, 70); } return; }
    const hn = spec.m > 6000 ? (a.kind === 'barco' ? 'buzina_n' : 'buzina_b') : a.kind === 'barco' ? 'buzina_n' : a.id === 'hum' ? 'buzina_u' : a.kind === 'moto' || a.id === 'joaninha' || a.id === 'espuma' ? 'buzina_c' : a.id === 'estradeiro' || a.id === 'circular' || a.id === 'apressado' ? 'buzina_b' : 'buzina_a'; if (a.horn > 0 || this.l.has(hn)) this.loop(hn).set(a.horn > 0 ? 0.3 * (1 / (1 + (d / 16) * (d / 16))) : 0, pan, (0.95 + (a.n % 9) * 0.012) * dop, 9000 * lpAll + 200, 0.012);
    if (a.siren || this.tail > 0) { this.tail = a.siren ? 1 : this.tail - dt; const k = a.siren ? 0.27 / (1 + (d / 46) * (d / 46)) : 0, yelp = ((A.g.time * 0.11 + a.n * 0.37) % 1) < 0.35; this.loop('sirene_a').set(yelp ? 0 : k, pan, (1 + (a.n % 5) * 0.008) * dop, 6000 * lpAll + 260, 0.05); this.loop('sirene_b').set(yelp ? k : 0, pan, (1 + (a.n % 5) * 0.008) * dop, 6000 * lpAll + 260, 0.05); }
  }
  drop() { for (const l of this.e) l.drop(); for (const l of this.l.values()) l.drop(); this.bus.disconnect(); }
}

/** A player of the page and where it enters the mixing desk. `usada` is there while it is in use and takes its listeners with it. */
interface Fita { el: HTMLAudioElement; no: MediaElementAudioSourceNode; usada: AbortController | null; acordada: boolean }
/** A tenth of a second of nothing. */
let mudo = ''; const silencio = () => { if (mudo) return mudo; const n = 1600, b = new DataView(new ArrayBuffer(44 + n)), T = (o: number, s: string) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); T(0, 'RIFF'); b.setUint32(4, 36 + n, true); T(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 16000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); T(36, 'data'); b.setUint32(40, n, true); return (mudo = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); };
export class Audio {
  g: Game; ctx: AudioContext | null = null; /** Last stage, after the limiter. */ out: AudioNode | null = null; world: GainNode | null = null; private master!: GainNode; private outside!: BiquadFilterNode; private wet!: GainNode; private uiBus!: GainNode; private vox!: GainNode; private mus!: GainNode; private duck!: GainNode; private rad!: GainNode; private kWorld!: Knob; private kOut!: Knob; private kWet!: Knob; private kDuck!: Knob; private kMus!: Knob;
  private bank = new Map<string, AudioBuffer[]>(); private wait = new Map<string, ((b: AudioBuffer[]) => void)[]>(); private jobs = new Map<number, string>(); private id = 0; private worker: Worker | null = null; private direct: ((j: Job) => { rate: number; out: Float32Array[] }) | null = null; private line: Job[] = []; private busy = false;
  private amb = new Map<string, Loop>(); private motors = new Map<Auto, Motor>(); private pickT = 0; private envT = 0; private live: { s: AudioBufferSourceNode; k: number; end: number }[] = []; ear = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 1, rz: 0, fx: 0, fz: 1 }; private q = { x: 0, y: 0, z: 0, d: 0, pan: 0, front: 0 };
  /** how much the walls of a building keep out, 0..1 */ abafa = 0; private sea = { g: 0, pan: 0 }; private green = 0; private city = 0; private wild = 0; private canyon = 0; private talk = 0; private said: { s: AudioBufferSourceNode; g: GainNode } | null = null; private sayN = 0;
  want: string | null = null; private auto: string | null = null; private playing: { n: string; para: (depois: number) => void; g: GainNode } | null = null; private tracks = new Map<string, AudioBuffer | 'load' | 'no'>(); private el: Fita | null = null; private elG: GainNode | null = null; station = -1; private song = 0; private radioCar: Auto | null = null; private radioT = 0;

  constructor(g: Game) {
    this.g = g; try { this.station = +(localStorage.getItem('vento-sul.radio') ?? 0); } catch { this.station = 0; } if (!Number.isInteger(this.station) || this.station < -1 || this.station >= STATIONS.length) this.station = 0; if (typeof window === 'undefined' || typeof AudioBuffer === 'undefined') return; void this.dub.load();
    const go = () => { this.unlock(); this.acorda(); if (this.ctx?.state === 'running' && this.fitas.every((f) => f.acordada)) for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend']) removeEventListener(e, go, true); }; for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend']) addEventListener(e, go, true); document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) void this.ctx.suspend(); else this.wake(this.ctx); for (const f of this.fitas) if (f.usada) { if (document.hidden) f.el.pause(); else void f.el.play().catch(() => {}); } }); /* a call, an alarm or the lock screen stops the sound of a phone: the next touch brings it back */ if (APARELHO.movel) addEventListener('touchend', () => { if (this.ctx && this.ctx.state !== 'running') this.wake(this.ctx); }, true);
    try { this.worker = new Worker(new URL('../audio/worker.ts', import.meta.url), { type: 'module' }); this.worker.onmessage = (e: MessageEvent<{ id: number; rate: number; out: Float32Array[] }>) => this.done(e.data.id, e.data.rate, e.data.out); this.worker.onerror = () => { this.worker = null; const left = [...this.jobs.keys()]; this.line = [...this.sent.filter((j) => left.includes(j.id)), ...this.line]; this.sent = []; void this.chew(); }; } catch { this.worker = null; }
    setTimeout(() => void this.sons.ready.then(() => { for (const n of FIRST) this.need({ kind: 'sfx', name: n }); for (const n of AMB) this.need({ kind: 'loop', name: n }); }), 600);
  }
  /** Starts the sound system. Browsers only allow it after the first touch, click or key. */
  unlock() {
    if (this.ctx) { this.wake(this.ctx); return; } const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!C) return; const c = (this.ctx = new C({ latencyHint: 'interactive' })), G = (to: AudioNode, v = 1) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 9; lim.attack.value = 0.003; lim.release.value = 0.2; lim.connect(c.destination); this.out = lim; this.master = G(lim); this.outside = c.createBiquadFilter(); this.outside.type = 'lowpass'; this.outside.frequency.value = 18000; this.outside.Q.value = 0.5; const sfx = (this.sfx = G(this.master)); this.outside.connect(sfx); this.world = G(this.outside); this.inside = G(sfx); const verb = c.createConvolver(); this.wet = G(verb, 0.1); this.world.connect(this.wet); verb.connect(this.outside); this.need({ kind: 'rua', name: 'rua' }, (b) => { verb.buffer = streetImpulse(c, b); });
    this.uiBus = G(this.master); this.vox = G(this.master); this.duck = G(this.master); this.mus = G(this.duck); this.rad = G(this.mus); this.kWorld = new Knob(this.world.gain, 1); this.kOut = new Knob(this.outside.frequency, 18000); this.kWet = new Knob(this.wet.gain, 0.1); this.kDuck = new Knob(this.duck.gain, 1); this.kMus = new Knob(this.mus.gain, 0.5); this.levels(); if (APARELHO.movel) for (let i = 0; i < 4; i++) this.fitas.push(this.nova()); this.wake(c);
  }
  private wake(c: AudioContext) {
    const ready = () => {
      if (c.state !== 'running') return;
      const start = this.onUnlock;
      this.onUnlock = null;
      start?.(c);
    };
    if (c.state === 'running') ready();
    else if (c.state !== 'closed') void c.resume().then(ready, () => { /* try on the next interaction */ });
  }
  // ---- players of the page: they stream a long recording instead of unpacking it whole (a song takes 40 MB). A phone lets a player speak only after a finger has set it going once, so its players are woken at the first touch and used again and again
  private fitas: Fita[] = [];
  private nova(): Fita { const el = document.createElement('audio'); el.preload = 'auto'; el.setAttribute('playsinline', ''); return { el, no: this.ctx!.createMediaElementSource(el), usada: null, acordada: !APARELHO.movel }; }
  private pega(file: string): Fita { let f = this.fitas.find((q) => !q.usada); if (!f) { f = this.nova(); if (APARELHO.movel) this.fitas.push(f); } f.usada = new AbortController(); f.el.src = `./audio/${file}.mp3`; return f; }
  private larga(f: Fita) { f.usada?.abort(); f.usada = null; f.el.pause(); f.el.loop = false; f.el.removeAttribute('src'); f.el.load(); f.no.disconnect(); }
  private acorda() { if (this.ctx) for (const f of this.fitas) { if (f.acordada) continue; if (!f.usada) f.el.src = silencio(); f.el.play().then(() => { f.acordada = true; if (!f.usada) f.el.pause(); }, () => { /* this touch did not count: the next one */ }); } }
  private sons = new Sons(); private sfx!: GainNode; private inside!: GainNode; private sent: Job[] = [];
  levels() { const c = this.ctx, s = this.g.set; if (!c) return; const t = c.currentTime; this.master.gain.setTargetAtTime(s.master * s.master * 1.15, t, 0.03); this.sfx.gain.setTargetAtTime(s.sfx, t, 0.03); this.uiBus.gain.setTargetAtTime(s.sfx * 0.9, t, 0.03); this.vox.gain.setTargetAtTime(s.voice * 0.9, t, 0.03); this.kMus.to(s.music, t, 0.05); }

  // ---- making sounds
  private name(r: Req) { return r.kind + ':' + r.name + (r.pitch ? ':' + Math.round(r.pitch) + ':' + (r.k ?? 0) : ''); }
  get(r: Req): AudioBuffer[] | null { const k = this.name(r), b = this.bank.get(k); if (b) return b; this.need(r); return null; }
  need(r: Req, f?: (b: AudioBuffer[]) => void) { const k = this.name(r), b = this.bank.get(k); if (b) { f?.(b); return; } const w = this.wait.get(k); if (w) { if (f) w.push(f); return; } this.wait.set(k, f ? [f] : []); if ((r.kind === 'sfx' || r.kind === 'loop' || r.kind === 'motor') && this.sons.has(r.name)) { void this.sons.get(r.name).then((L) => (L ? this.give(k, L) : this.order(r, k))); return; } this.order(r, k); }
  /** Has a sound calculated on the spot. */
  private order(r: Req, k: string) { const j: Job = { ...r, id: ++this.id }; this.jobs.set(j.id, k); if (this.worker) { this.sent.push(j); this.worker.postMessage(j); } else { this.line.push(j); void this.chew(); } }
  /** Without a worker the sounds are made here, one at a time between frames. */
  private async chew() { if (this.busy) return; this.busy = true; this.direct ??= (await import('../audio/make.ts')).make; while (this.line.length) { const j = this.line.shift()!, r = this.direct(j); this.done(j.id, r.rate, r.out); await new Promise((f) => setTimeout(f, 24)); } this.busy = false; }
  private done(id: number, rate: number, out: Float32Array[]) { const k = this.jobs.get(id); if (!k) return; this.jobs.delete(id); this.sent = this.sent.filter((j) => j.id !== id); const L = out.map((x) => { const b = new AudioBuffer({ length: x.length, numberOfChannels: 1, sampleRate: rate }); b.copyToChannel(x as Float32Array<ArrayBuffer>, 0); return b; }); this.give(k, L); }
  private give(k: string, L: AudioBuffer[]) {
    if (!k.startsWith('voz:')) this.bank.set(k, L);
    // Seven vehicles in earshot plus recently heard ones. A live source keeps
    // its own buffer even after eviction, so traffic never cuts off mid-note.
    if (/^motor:m_(br|sp)\d+$/.test(k)) {
      const cars = [...this.bank.keys()].filter(n => /^motor:m_(br|sp)\d+$/.test(n));
      if (cars.length > 16) this.bank.delete(cars[0]);
    }
    const w = this.wait.get(k); this.wait.delete(k); w?.forEach((f) => f(L));
  }

  // ---- short sounds
  /** Distance and side of a point as heard from the camera. */
  where(x: number, y: number, z: number) { const e = this.ear, q = this.q; q.x = x - e.x; q.y = y - e.y; q.z = z - e.z; q.d = Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z); const l = hypot(q.x, q.z) || 1; q.pan = clamp(((q.x * e.rx + q.z * e.rz) / l) * 0.85 * sat(l / 3), -0.9, 0.9); q.front = (q.x * e.fx + q.z * e.fz) / l; return q; }
  /** One sound in the world; d is how far it carries, in metres. */
  at(n: string, x: number, y: number, z: number, v = 1, r = 1, d = 60) {
    const c = this.ctx; if (!c || c.state !== 'running' || this.g.paused) return; const q = this.where(x, y, z), ref = d * 0.17; if (q.d > d * 5) return; const k = (v * (VOL[n] ?? 0.8)) / (1 + (q.d / ref) * (q.d / ref)); if (k < 0.004) return; const L = this.get({ kind: 'sfx', name: n }); if (!L?.length) return; this.shoot(L[(Math.random() * L.length) | 0], k, q.pan, r * (0.96 + Math.random() * 0.08), clamp((17000 / (1 + Math.pow(q.d / (d * 0.55), 1.5))) * (q.front < -0.2 ? 0.75 : 1), 260, 17000), d >= 160 ? Math.min(6, q.d / V) : 0, this.world!);
  }
  private shoot(b: AudioBuffer, k: number, pan: number, rate: number, lp: number, wait: number, bus: AudioNode, fala?: Fala | null) {
    const c = this.ctx!, t = c.currentTime + wait; this.live = this.live.filter((l) => l.end > c.currentTime); if (this.live.length >= 30) { let w = this.live[0]; for (const l of this.live) if (l.k < w.k) w = l; if (w.k > k) return; try { w.s.stop(); } catch { /* gone */ } this.live.splice(this.live.indexOf(w), 1); } const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = k; p.pan.value = pan; if (lp < 15000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; s.connect(f); f.connect(g); } else s.connect(g); g.connect(p); p.connect(bus); fala?.gravacao(b, c, t, rate); s.start(t); this.live.push({ s, k, end: t + b.duration / rate }); s.onended = () => { fala?.parar(); p.disconnect(); };
  }
  ui(n: string) { const c = this.ctx; if (!c || c.state !== 'running') return; const L = this.get({ kind: 'sfx', name: this.sons.has(n) ? n : 'ui_' + n }); if (L?.length) this.shoot(L[(Math.random() * L.length) | 0], (LOUD[n] ?? 0.6) * 0.8, 0, 1, 17000, 0, this.uiBus); if ('passou ganhou falhou morte preso missao'.includes(n)) this.talk = Math.max(this.talk, 2.6); }
  /** A longer sound out of a loudspeaker that somebody may switch off: what comes back does it. */
  toca(n: string, v = 1): () => void {
    const c = this.ctx; let s: AudioBufferSourceNode | null = null, k: GainNode | null = null, fora = false; if (!c || c.state !== 'running') return () => {}; this.need({ kind: 'sfx', name: n }, (L) => { if (fora || !L.length) return; s = c.createBufferSource(); k = c.createGain(); s.buffer = L[0]; k.gain.value = v; s.connect(k); k.connect(this.uiBus); s.start(); }); return () => { fora = true; if (!s || !k) return; k.gain.setTargetAtTime(0, c.currentTime, 0.06); try { s.stop(c.currentTime + 0.3); } catch { /* over already */ } };
  }
  // Keep the last choice per actor. Passing pedestrians should never reset the
  // player's sequence or turn two consecutive contacts into the same sample.
  private lastContact = new WeakMap<Person, AudioBuffer>();
  private take(name: string, actor?: Person) {
    const list = this.get({ kind: 'sfx', name });
    if (!list?.length) return;
    let i = Math.floor(Math.random() * list.length);
    if (actor) {
      if (list.length > 1 && list[i] === this.lastContact.get(actor)) i = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
      this.lastContact.set(actor, list[i]);
    }
    return list[i];
  }
  step(s: string, x: number, y: number, z: number, speed: number, actor?: Person) {
    if (this.ctx?.state !== 'running' || this.g.paused) return;
    const q = this.where(x, y, z), run = smooth(2, 6.7, speed);
    const force = .06 + .35 * smooth(0, 1.75, speed) + .21 * run;
    const level = actor ? force * (1 - .42 * actor.an.crouch) * (actor === this.g.player.me ? 1 : .52) : speed * .62;
    const gain = level / (1 + (q.d / 6) ** 2);
    if (gain < .006) return;
    const ground = STEP[s] ?? 'calcada', sample = this.take('passo_' + ground, actor);
    if (!sample) return;
    const pitch = (actor?.id === 'nando' ? .94 : 1) + .08 * run + .065 * (Math.random() - .5);
    this.shoot(sample, gain, q.pan, pitch, (11000 + run * 3400) / (1 + q.d / 20), 0, this.world!);
    if (this.g.env.wet > .2 && (ground === 'asfalto' || ground === 'calcada' || ground === 'concreto')) {
      const splash = this.take('passo_agua');
      if (splash) this.shoot(splash, gain * .28 * smooth(.2, .95, this.g.env.wet), q.pan, 1.25 + .14 * Math.random(), 8300, .012, this.world!);
    }
  }
  stroke(actor: Person, x: number, y: number, z: number, speed: number, depth: number) {
    if (this.ctx?.state !== 'running' || this.g.paused) return;
    const q = this.where(x, y, z), effort = smooth(.6, 3.9, speed), submerged = smooth(1.52, 1.95, depth);
    const gain = (.22 + .19 * effort) * (actor === this.g.player.me ? 1 : .55) / (1 + (q.d / 8) ** 2);
    const sample = this.take('bracada', actor);
    if (!sample) return;
    const pitch = .95 + .16 * effort + .08 * (Math.random() - .5) - .14 * submerged;
    // The pull loses its surface spray as the swimmer dives, even if the
    // listener's camera is still above the water.
    const cutoff = 14300 * Math.pow(.055, submerged) / (1 + q.d / 25);
    this.shoot(sample, gain * (1 - .19 * submerged), q.pan, pitch, cutoff, 0, this.world!);
  }
  /** Short human sounds: pain, fright, a scream, a word in passing, an order. */
  voice(p: Person, kind: string) { const c = this.ctx; if (!c || c.state !== 'running') return; const h = p.headPos(), far = kind === 'grito' ? 110 : kind === 'ordem' ? 90 : 42, q = this.where(h.x, h.y, h.z), k = (kind === 'fala' ? 0.42 : 0.6) / (1 + (q.d / (far * 0.17)) * (q.d / (far * 0.17))); if (k < 0.01) return; const b = (p.n * 7) % 4, pitch = p === this.g.player.me ? 205 : p.female ? 182 + b * 17 : 104 + b * 12, req: Req = { kind: 'grito', name: kind, pitch, tract: p.female ? 1.15 : 0.96 + b * 0.03, k: ((p.n * 13 + ((Math.random() * 2) | 0) * 5) % 10) / 10 }, pan = q.pan; this.need(req, (L) => this.shoot(L[0], k, pan, 1, 12000 / (1 + q.d / 60), 0, this.vox)); }

  /** A word in passing or an order, when it has been recorded. */
  shout(p: Person, pt: string, kind: 'fala' | 'ordem', who = p.female ? 'f' : 'm') {
    const c = this.ctx, g = this.g;
    if (!c || c.state !== 'running') return;
    if (g.set.speech !== 'dublagem') return;
    const clip = this.dub.clip(c, who, pt);
    if (!clip) return;
    const t0 = c.currentTime, fala = p.fala;
    fala?.aguardar(1.5);
    void clip.then((b) => {
      if (p.gone || p.dead || p.fala !== fala || fala && !fala.ativa) return;
      fala?.texto();
      if (!b || c.currentTime - t0 > 1.5 || c.state !== 'running' || g.set.speech !== 'dublagem') return;
      const h = p.headPos(), far = kind === 'ordem' ? 24 : 9, q = this.where(h.x, h.y, h.z);
      const k = (kind === 'ordem' ? 0.95 : 0.8) / (1 + (q.d / far) * (q.d / far));
      if (k > 0.012) this.shoot(b, k, q.pan, 0.95 + ((p.n * 7) % 11) * 0.01, 14000 / (1 + q.d / 50), 0, this.vox, fala);
    });
  }

  // ---- the telephone: tones of the exchange, straight from oscillators
  private tom(f: number[], d: number, at = 0, v = 0.09) { const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime + at, a = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.006); a.gain.setValueAtTime(v, t + d - 0.008); a.gain.linearRampToValueAtTime(0, t + d); lp.connect(a); a.connect(this.uiBus); f.forEach((h, i) => { const o = c.createOscillator(); o.frequency.value = h; o.connect(lp); o.start(t); o.stop(t + d + 0.02); if (!i) o.onended = () => a.disconnect(); }); }
  /** A key: one low and one high tone at once. */
  tecla(k: string) { const i = '123456789*0#'.indexOf(k); if (i >= 0) this.tom([[697, 770, 852, 941][Math.floor(i / 3)], [1209, 1336, 1477][i % 3]], 0.13, 0, 0.1); }
  /** Ringing at the other end, 425 Hz as in all of Brazil. */
  chamando() { this.tom([425], 1, 0, 0.1); }
  /** The other side has hung up. */
  ocupado() { for (let i = 0; i < 4; i++) this.tom([425], 0.25, i * 0.5, 0.09); }

  // ---- speech
  dub = new Dub();
  private falando: Fala | null = null;
  private lendo = false;
  private onUnlock: ((ctx: AudioContext) => void) | null = null;
  private dialogue: { who: string; text: string; until: number } | null = null;
  /** The next line waits for this particular recording, even if the pack took
   * a moment to load. A failed download or a lost audio device cannot block a scene. */
  dialoguePlaying(who: string, text: string) {
    const d = this.dialogue;
    return !!d && d.who === who && d.text === text && this.g.time < d.until;
  }
  /** Lines are always spoken in Brazilian Portuguese; the subtitle follows the language of the menus. */
  speak(who: string, text: string, p: Person | null, secs: number) {
    this.hush();
    this.talk = secs + 0.1;
    const g = this.g, fala = this.falando = p?.fala ?? null;
    if (g.set.speech === 'nenhuma' || g.set.voice === 0 || g.set.master === 0) return;
    const recorded = () => this.recorded(who, text, p, secs, fala);
    if (g.set.speech === 'aparelho' && this.device(who, text, secs, recorded)) return;
    recorded();
  }
  private recorded(who: string, text: string, p: Person | null, secs: number, fala: Fala | null) {
    const g = this.g;
    // While autoplay is locked, keep only the current line until the first tap.
    const wait = this.ctx ? 4 : Math.min(secs, 4);
    const d = this.dialogue = { who, text, until: g.time + wait };
    const start = (c: AudioContext) => {
      const current = () => {
        if (this.dialogue !== d || g.time >= d.until || g.set.speech === 'nenhuma') return false;
        return !p?.gone && !p?.dead && (!fala || (fala.ativa && p?.fala === fala));
      };
      if (!current()) return;
      const clip = this.dub.clip(c, who, text);
      if (!clip) { this.dialogue = null; return; }
      fala?.aguardar(wait);
      void clip.then(b => {
        if (this.dialogue !== d) return;
        if (!b || !current() || c.state !== 'running') {
          this.dialogue = null;
          fala?.texto();
          return;
        }
        d.until = g.time + b.duration + 0.15;
        this.talk = Math.max(this.talk, b.duration + 0.1);
        this.utter(b, p, 0.95);
      });
    };
    if (this.ctx?.state === 'running') start(this.ctx);
    else {
      this.onUnlock = start;
      if (this.ctx && !globalThis.document?.hidden) this.wake(this.ctx);
    }
  }
  /** Puts a spoken line in the room, or in a loudspeaker when nobody is there to say it. */
  private utter(b: AudioBuffer, p: Person | null, k: number) {
    const c = this.ctx!, g = this.g, s = c.createBufferSource(), a = c.createGain(), pn = c.createStereoPanner(); s.buffer = b; if (p && !g.cam.shot) { const h = p.headPos(), q = this.where(h.x, h.y, h.z); k *= Math.max(0.35, 1 / (1 + (q.d / 14) * (q.d / 14))); pn.pan.value = q.pan * 0.6; } else if (p) { const h = p.headPos(); pn.pan.value = this.where(h.x, h.y, h.z).pan * 0.4; } if (!p) { const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420; hp.Q.value = 0.9; lp.type = 'lowpass'; lp.frequency.value = 2900; lp.Q.value = 1.1; s.connect(hp); hp.connect(lp); lp.connect(a); k *= 1.1; } else s.connect(a); a.gain.value = k; a.connect(pn); pn.connect(this.vox);
    const fala = this.falando, inicio = c.currentTime;
    fala?.gravacao(b, c, inicio);
    s.start(inicio);
    this.said = { s, g: a };
    s.onended = () => { pn.disconnect(); fala?.parar(); if (this.said?.s === s) { this.said = null; this.dialogue = null; } };
  }
  /** Reads the line with a voice of the player's own device. */
  private device(who: string, text: string, secs: number, fallback: () => void): boolean {
    const Y = typeof speechSynthesis === 'undefined' ? null : speechSynthesis; if (!Y) return false; const pts = Y.getVoices().filter((v) => v.lang.toLowerCase().startsWith('pt')), br = pts.filter((v) => /br/i.test(v.lang)), all = br.length ? br : pts; if (!all.length) return false; const own = all.filter((v) => v.localService), L = own.length ? own : all, S = CAST[who], pitch = S?.pitch ?? 140, woman = pitch > 160, fem = L.filter((v) => /female|maria|luciana|francisca|vit[oó]ria|helo[ií]sa|let[ií]cia|zira|samantha|joana|helena|sabina|paulina|m[oó]nica|thalita/i.test(v.name)), men = L.filter((v) => !fem.includes(v)), P = woman ? (fem.length ? fem : L) : men.length ? men : L; let h = 0; for (const c of who) h += c.charCodeAt(0); const u = new SpeechSynthesisUtterance(text); u.voice = P[h % P.length]; u.lang = u.voice.lang; u.pitch = clamp(pitch / (woman ? 190 : 125), 0.55, 1.5); u.rate = clamp((text.length / Math.max(0.6, secs - 0.3) / 14.5) * (S?.speed ?? 1), 0.9, 1.55); u.volume = sat(this.g.set.voice * this.g.set.master);
    const fala = this.falando, n = this.sayN, asked = this.g.time;
    let started = false;
    Y.cancel();
    this.lendo = true;
    fala?.aguardar(1.2);
    u.onstart = () => { started = true; if (this.sayN === n) fala?.palavra(0); };
    u.onboundary = (e) => { if (this.sayN === n && e.name !== 'sentence') fala?.palavra(e.charIndex); };
    u.onend = () => { if (this.sayN === n) { this.lendo = false; fala?.parar(); } };
    u.onerror = e => {
      if (this.sayN !== n || !this.lendo) return;
      this.lendo = false;
      fala?.texto();
      // Some browsers advertise an uninstalled voice. Never replay a line
      // that already started or one the player deliberately cancelled.
      if (!started && e.error !== 'canceled' && e.error !== 'interrupted' && this.g.time < asked + secs) fallback();
    };
    try { Y.speak(u); return true; } catch { this.lendo = false; fala?.texto(); return false; }
  }
  hush() {
    this.sayN++;
    this.onUnlock = null; this.dialogue = null;
    this.falando?.parar(); this.falando = null;
    this.talk = Math.min(this.talk, 0.2);
    const q = this.said; this.said = null;
    if (q && this.ctx) {
      const t = this.ctx.currentTime;
      q.g.gain.setTargetAtTime(0, t, 0.02);
      try { q.s.stop(t + 0.12); } catch { /* finished */ }
    }
    if (this.lendo && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    this.lendo = false;
  }

  // ---- music
  music(n: string | null) { this.want = n; }
  /** Share the game's volume controls, compressor and audio device with the ship. */
  recital() {
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return null;
    // Fade out any mission score for the duration of the performance. Keep the
    // instrument at the player's music level even while the world is paused.
    this.kMus.to(0, ctx.currentTime, .045);
    const dest = ctx.createGain();
    dest.gain.value = this.g.set.music;
    dest.connect(this.master);
    return { ctx, dest, close: () => {
      this.kMus.to(this.g.set.music, ctx.currentTime, .08);
      dest.gain.setTargetAtTime(0, ctx.currentTime, .012);
      setTimeout(() => dest.disconnect(), 95);
    } };
  }
  private track(n: string): AudioBuffer | null { const q = this.tracks.get(n); if (q && typeof q !== 'string') return q; if (!q && this.ctx) { this.tracks.set(n, 'load'); fetch(`./audio/${n}.mp3`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((b) => this.ctx!.decodeAudioData(b)).then((b) => { for (const [k, v] of this.tracks) if (typeof v !== 'string' && k !== this.playing?.n && this.tracks.size > 3) this.tracks.delete(k); this.tracks.set(n, b); }).catch(() => this.tracks.set(n, 'no')); } return null; }
  private score() {
    const c = this.ctx!, t = c.currentTime, n = this.want ?? this.auto, P = this.playing; if (P && P.n !== n) { P.g.gain.cancelScheduledValues(t); P.g.gain.setTargetAtTime(0, t, n ? 0.35 : 0.9); P.para(n ? 2.2 : 5); this.playing = null; } if (!n || this.playing) return; if (APARELHO.movel) { const f = this.pega(n), g = c.createGain(); f.el.loop = true; f.no.connect(g); g.connect(this.mus); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(this.want ? 1 : 0.6, t + 0.5); void f.el.play().catch(() => { /* waits for the next touch */ }); this.playing = { n, g, para: (s) => setTimeout(() => { this.larga(f); g.disconnect(); }, s * 1000) }; return; } const b = this.track(n); if (!b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.5; s.loopEnd = 0.5 + Math.floor((b.duration - 1.02) * 1e4) / 1e4; const L = LOOPS[n]; if (L && L[1] < b.duration) [s.loopStart, s.loopEnd] = L; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(this.want ? 1 : 0.6, t + 0.35); s.connect(g); g.connect(this.mus); s.start(t, L && L[0] > 0.5 ? 0 : 0.5); this.playing = { n, g, para: (d) => { try { s.stop(c.currentTime + d); } catch { /* ended */ } } };
  }
  private palco: { el: Fita; g: GainNode; f: BiquadFilterNode; p: StereoPannerNode; i: number } | null = null;
  /** the place whose music is heard */ private onde = '';
  /** Music that comes from a place in town, such as a carnival lorry: louder and clearer the closer one gets. */
  private festa() {
    const S = this.g.lay.spots, c = this.ctx!, e = this.ear, L = [CIDADE.palco, ...(CIDADE.palcos ?? [])].filter((k) => k && S[k.em]).map((k) => ({ k: k!, d: hypot(S[k!.em].x - e.x, S[k!.em].z - e.z) / k!.raio })).sort((u, v) => u.d - v.d); if (!L.length) return; const q = L[0].k, s = S[q.em], dx = s.x - e.x, dz = s.z - e.z, d = hypot(dx, dz) || 1; if (this.palco && this.onde !== q.em) this.calaBanda(); this.onde = q.em; const b = this.palco; if (!b) { if (d < q.raio) this.banda(q.faixas, Math.floor((Date.now() / 1000 / 100) % q.faixas.length)); return; }
    if (d > q.raio * 1.25) { this.calaBanda(); return; } const k = sat(1 - d / q.raio), t = c.currentTime; b.g.gain.setTargetAtTime(this.want || this.playing ? 0 : k * k * (this.el ? 0.35 : 0.95), t, 0.25); b.f.frequency.setTargetAtTime(500 + 15500 * Math.pow(k, 1.7), t, 0.3); b.p.pan.setTargetAtTime(clamp((dx * e.rx + dz * e.rz) / d, -0.8, 0.8) * sat(d / 14), t, 0.15);
  }
  private banda(L: string[], i: number) { const c = this.ctx!, el = this.pega(L[i]), g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 900; el.no.connect(f); f.connect(p); p.connect(g); g.connect(this.mus); this.palco = { el, g, f, p, i }; el.el.addEventListener('ended', () => { if (this.palco?.el !== el) return; this.calaBanda(); this.banda(L, (i + 1) % L.length); }, { signal: el.usada!.signal }); el.el.play().catch(() => { /* waits for the next touch */ }); }
  private calaBanda() { const b = this.palco; this.palco = null; if (!b) return; b.g.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.1); setTimeout(() => { this.larga(b.el); b.g.disconnect(); }, 500); }
  /** Both the phone and the vehicle shortcut remember the same preset. -1 switches it off. */
  selectStation(index: number) {
    if (!Number.isInteger(index) || index < -1 || index >= STATIONS.length || index === this.station) return;
    this.station = index;
    try { localStorage.setItem('vento-sul.radio', String(index)); } catch { /* storage is optional */ }
    this.stopRadio();
    this.radioT = index < 0 ? 0 : 1;
  }
  private get vehicleRadio() {
    const { me, auto } = this.g.player;
    return auto && auto.driver === me && auto.id !== 'carcara' && auto.id !== 'espuma' ? auto : null;
  }
  get radioAvailable() {
    const car = this.vehicleRadio;
    return !!car && car.v.hp > 0 && !this.playing && !this.want;
  }
  /** The radio of the vehicle: R goes to the next station, and after the last one it is off. */
  private tune(dt: number) {
    const car = this.vehicleRadio;
    if (car !== this.radioCar) { this.radioCar = car; this.radioT = 0; }
    if (car && this.g.input.hits('radio') && !this.g.player.aiming && !this.g.paused) {
      this.selectStation(this.station + 1 >= STATIONS.length ? -1 : this.station + 1);
    }
    if (car && this.station < 0 && this.radioT === 0) {
      this.g.hud?.toast(['Rádio desligado', 'Radio off', 'Radio apagada'], '', 'radio');
    }
    this.radioT += dt;
    const station = STATIONS[this.station];
    const on = !!station && this.radioAvailable && (this.radioT > 0.9 || !!this.el) && !this.g.paused;
    if (on && !this.el) {
      const now = Date.now() / 1000;
      this.song = Math.floor(now / 100) % station.songs.length;
      this.playSong(now);
    }
    if (this.elG) this.elG.gain.setTargetAtTime(on ? 0.8 : 0, this.ctx!.currentTime, on ? 0.25 : 0.12);
    if (this.el && !car) {
      if ((this.offT += dt) > 1) this.stopRadio();
    } else this.offT = 0;
  }
  private offT = 0;
  /** Use the same on-air credit when tuning in and when a new song starts. */
  private playSong(now: number) {
    const station = STATIONS[this.station], song = station.songs[this.song];
    this.play(song.file, now);
    const title = song.uf ? `${station.name} · ${song.uf}` : station.name;
    this.g.hud?.toast(title, `${song.title}, ${song.by}`, 'radio');
  }
  private play(file: string, now: number) { const c = this.ctx!, f = this.pega(file), el = f.el, signal = f.usada!.signal, g = c.createGain(); g.gain.value = 0; f.no.connect(g); g.connect(this.rad); this.el = f; this.elG = g; el.addEventListener('loadedmetadata', () => { if (now && el.duration > 10) el.currentTime = now % (el.duration - 4); }, { once: true, signal }); el.addEventListener('ended', () => { if (this.el !== f) return; const S = STATIONS[this.station]; this.stopRadio(); if (!S || !this.radioAvailable || this.g.paused) return; this.song = (this.song + 1) % S.songs.length; this.playSong(0); }, { signal }); el.play().catch(() => { /* waits for the next touch */ }); }
  private stopRadio() { const el = this.el, g = this.elG; this.el = this.elG = null; if (!el || !g) return; g.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.05); setTimeout(() => { this.larga(el); g.disconnect(); }, 260); }

  // ---- every frame
  private a(n: string) { let l = this.amb.get(n); if (!l) this.amb.set(n, (l = new Loop(this, { kind: 'loop', name: n }, DENTRO.has(n) ? this.inside : this.world!))); return l; }
  /** Also called by the interface while the game is paused. */
  /** Keep the unlocked audio device and decoded samples across regions.
   * A motor holds a reference to the vehicle and its physics world. */
  sairDaCidade() {
    this.hush(); this.stopRadio(); this.calaBanda();
    this.want = this.auto = null;
    this.radioCar = null;
    this.pickT = this.envT = this.radioT = this.abafa = 0;
    for (const m of this.motors.values()) m.drop();
    this.motors.clear();
    this.idle();
  }
  /** The journey has no city listener. Keep the same effects fader and limiter. */
  get efeitosDeViagem() { return this.ctx ? this.sfx : null; }
  idle() { const c = this.ctx; if (!c || c.state !== 'running') return; this.kWorld.to(0, c.currentTime, 0.08); this.palco?.g.gain.setTargetAtTime(0, c.currentTime, 0.1); this.score(); this.tune(0.016); this.kDuck.to(0.55, c.currentTime, 0.2); }
  update(dt: number) {
    const c = this.ctx, g = this.g; if (!c || c.state !== 'running' || !(dt > 0)) return; const t = c.currentTime, e = this.ear, cam = g.cam, p = cam.pos, P = g.player, E = g.env; const nx = (p.x - e.x) / dt, ny = (p.y - e.y) / dt, nz = (p.z - e.z) / dt, jump = Math.abs(nx) + Math.abs(ny) + Math.abs(nz) > 260, s0 = Math.min(1, dt * 6); if (jump) e.vx = e.vy = e.vz = 0; else { e.vx += (nx - e.vx) * s0; e.vy += (ny - e.vy) * s0; e.vz += (nz - e.vz) * s0; } e.x = p.x; e.y = p.y; e.z = p.z; const l = hypot(cam.dir.x, cam.dir.z) || 1; e.fx = cam.dir.x / l; e.fz = cam.dir.z / l; e.rx = -e.fz; e.rz = e.fx;
    const a = P.auto, closed = !!a && !OPEN.has(a.id) && cam.dentro && !cam.shot, up = Math.max(0, p.y - Math.max(0, g.ter.y(p.x, p.z)));
    if ((this.envT -= dt) <= 0) { this.envT = 0.3; const s = g.ter.shore(p.x, p.z), D = 26, side = g.ter.shore(p.x - e.rx * D, p.z - e.rz * D) - g.ter.shore(p.x + e.rx * D, p.z + e.rz * D), low = 1 / (1 + (up / 55) * (up / 55)); this.sea.g = (0.36 / (1 + Math.pow(Math.max(0, s) / 42, 2)) + 0.03) * low * (s < -260 ? 0.55 : 1) * (0.8 + 0.5 * sat(E.wind - 0.8)); this.sea.pan = clamp(side / (D * 2.4), -0.7, 0.7) * sat(s / 20 + 0.3); const n = district(p.x, p.z), tipo = CIDADE.povo?.[n], perto = tipo ? (g.lay.blockAt(p.x, p.z) || g.lay.roadDist(p.x, p.z) < 25 ? 1 : 0.2) : 0; if (CIDADE.seca) this.sea.g *= 0.55; const town = tipo ? (({ centro: 1, velha: 0.6, orla: 0.6 } as Record<string, number>)[tipo] ?? 0.42) * perto : n === 'Centro Novo' ? 1 : n === 'Orla Dourada' || n === 'Cidade Velha' || n === 'Vila das Dunas' ? 0.6 : n === 'Cais do Norte' || n === 'Morro da Candeia' || n === 'Sopé' || n === 'Marina' ? 0.42 : 0.08; this.city = town * low; this.green = (n === 'Centro Novo' ? 0.25 : town > 0.5 ? 0.5 : 1) * (s > -8 ? 1 : 0) * low; this.wild = (n === 'Mangue Velho' ? 1 : town < 0.1 ? 0.25 : 0) * low; this.canyon = (n === 'Centro Novo' || (tipo === 'centro' && perto === 1) ? 0.3 : n === 'Cidade Velha' || (tipo === 'velha' && perto === 1) || n === 'Morro da Candeia' ? 0.22 : n === 'Cais do Norte' ? 0.16 : 0.07) * low + 0.03; }
    this.festa(); { const b = this.g.mercado?.barulho ?? 0; if (b > 0.01 || this.amb.has('tumulto')) this.a('tumulto').set(b * 0.62, 0, 1, 11000, 0.35); }
    // the mood of the place
    const day = 1 - E.night, rain = E.rain, calm = 1 - sat(rain * 1.4), dawn = 0.55 + 0.45 * (Math.exp(-Math.pow((E.time - 6.6) / 1.5, 2)) + 0.6 * Math.exp(-Math.pow((E.time - 17) / 1.3, 2))), I = g.predios.som, hush = (cam.under > 0.5 ? 0.15 : 1) * (1 - 0.84 * I.dentro); this.abafa = I.dentro; { /* lifts, rooms and offices */ const q = (n: string, v: number, tc = 0.2) => { if (v > 0.002 || this.amb.has(n)) this.a(n).set(v, 0, 1, 12000, tc); }, firma = g.predios.casa?.p.uso === 'firma' && g.predios.nivel.k > 0 && g.predios.nivel.k <= g.predios.casa.p.n; q('elev_motor', 0.2 * I.motor, 0.12); q('elev_musica', 0.115 * I.musica, 0.3); q('interno', 0.085 * I.dentro, 0.4); q('escritorio', firma && !g.apagao.escuro(p.x, p.z) ? 0.13 * I.dentro * (1 - I.musica) : 0, 0.4); q('fone_espera', 0.16 * (g.apagao.linha?.musica ?? 0), 0.15); q('velame', P.walker.mode === 'paraquedas' && !P.auto ? 0.17 * P.walker.chute : 0, 0.25); }
    this.a('mar').set(this.sea.g * hush, this.sea.pan, CIDADE.seca ? 1.7 : 1, 9000, 0.5); this.a('cidade').set(this.city * (0.17 + 0.17 * day) * hush, 0, 1, 2400, 0.6); this.a('passaros').set(this.green * day * calm * dawn * 0.19 * hush, 0.15, 1, 12000, 0.8); this.a('grilos').set(this.green * E.night * calm * 0.105 * hush, -0.15, 1, 12000, 0.8); this.a('sapos').set(this.wild * (0.25 + 0.75 * E.night) * (0.5 + 0.5 * E.wet) * 0.17 * hush, 0.3, 1, 5000, 0.8); this.a('vento').set((0.035 + 0.26 * sat((E.wind - 0.7) / 2) + 0.13 * sat((p.y - 60) / 200)) * hush, 0.1, 0.9 + 0.22 * sat((E.wind - 0.8) / 2), 5000, 0.5);
    const under = closed || (!!a && !OPEN.has(a.id) && a.dist < 14); this.a('chuva').set(rain * (closed ? 0.12 : 0.34) * Math.max(hush, 0.3 * I.dentro), 0, 1, closed || I.dentro > 0.5 ? 1800 : 13000, 0.4); this.a('chuva_teto').set(rain * (closed ? 0.36 : under ? 0.1 : 0) * hush, 0, 1, 6000, 0.3); this.a('sirene_t').set(g.siren * 0.24, Math.sin(g.time * 0.21) * 0.35, 1, 3400, 0.4);
    const mv = a ? Math.hypot(a.v.b.v.x, a.v.b.v.y, a.v.b.v.z) : P.walker.mode === 'ar' || P.walker.mode === 'paraquedas' ? Math.hypot(P.walker.v.x, P.walker.v.y, P.walker.v.z) : 62 * (g.brinquedos?.vento ?? 0), rush = Math.pow(sat((mv - 9) / 62), 1.25); this.a('ar').set(rush * (closed ? 0.26 : a && !OPEN.has(a.id) ? 0.3 : 0.62), 0, 0.75 + 0.7 * sat(mv / 80), 900 + 8000 * sat(mv / 70), 0.12);
    // vehicles worth hearing
    if ((this.pickT -= dt) <= 0) { this.pickT = 0.22; const L: [number, Auto][] = []; for (const o of g.autos) { if (o.gone) continue; const mine = o === a, far = o.kind === 'heli' || o.kind === 'aviao' ? 900 : o.siren ? 420 : 95; if (o.dist > far) continue; const sp = o.v.speedAbs; if (!mine && !o.siren && !(o.horn > 0) && !o.v.engineOn && sp < 1.5) continue; if (!mine && o.role === 'parado' && !o.siren) continue; L.push([mine ? -1 : (o.dist / (o.siren ? 3 : o.horn > 0 ? 2 : o.kind === 'heli' || o.kind === 'aviao' ? 4 : 1)) * (o.role === 'transito' ? 1.2 : 1), o]); } L.sort((u, v) => u[0] - v[0]); const keep = new Set(L.slice(0, 7).map((q) => q[1])); for (const [k, m] of this.motors) if (!keep.has(k)) { if ((m.keep += 0.22) > 0.7 || k.gone) { m.drop(); this.motors.delete(k); } } else m.keep = 0; for (const k of keep) if (!this.motors.has(k)) this.motors.set(k, new Motor(this, k)); }
    for (const [k, m] of this.motors) m.tick(dt, k === a, closed);
    let fire: Auto | null = null; for (const o of g.autos) if (!o.gone && o.dist < 70 && (o.v.dead ? o.wreckT < 40 : o.v.hp <= 0) && (!fire || o.dist < fire.dist)) fire = o; if (fire) { const q = this.where(fire.v.b.p.x, fire.v.b.p.y, fire.v.b.p.z); this.a('fogo').set(0.4 / (1 + (q.d / 11) * (q.d / 11)), q.pan, 1, 7000, 0.2); } else if (this.amb.has('fogo')) this.a('fogo').set(0);
    // room, water, speech and music
    this.kOut.to(cam.under > 0.5 ? 420 : closed ? 2600 : 18000, t, 0.09); this.kWet.to(closed ? 0.04 : this.canyon + (0.13 - this.canyon) * I.dentro, t, 0.4); this.kWorld.to(P.me.dead ? 0.35 : 1, t, 0.12); if (this.talk > 0) this.talk -= dt; this.kDuck.to(this.talk > 0 ? 0.42 : 1, t, this.talk > 0 ? 0.12 : 0.5); this.auto = !this.want && !a && (g.police?.level ?? 0) >= 3 && !(g.dir?.run) ? 'acao' : null; this.score(); this.tune(dt);
  }
}
