// Movement of a character. Recordings of real people (clips.ts) give the pose; on top of them the feet are pinned to the ground, the hands reach for what they hold and the head looks around.
import { approach, clamp, damp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import { REF, clip, fade, lay, planted, shift, type Clip } from './clips.ts';
import { GOLE, type Copo } from './copo.ts';
import { PianoHands, type PianoPose } from './piano.ts';
import { Olhar } from './olhar.ts';
import type { Apoio } from './apoio.ts';
import type { Boca } from './fonemas.ts';
import type { Expressao } from './expressoes.ts';
import type { Teto } from '../physics/specs.ts';
import { B, NB, Rig, qAxis, qEuler, qMul, qRot, type Arr, type RigDef } from './rig.ts';

export type Hold = '' | 'pistola' | 'fuzil' | 'taco' | 'sinal' | 'celular' | 'ligar' | 'filmar' | 'sacola' | 'caixa' | 'lanterna' | 'escada' | 'trilhos' | 'joga' | 'pipa' | 'copo' | 'sombrinha' | 'carrinho';
export type Loop = '' | 'conversa' | 'explica' | 'discute' | 'ouve' | 'bracos' | 'cintura' | 'maos' | 'medo' | 'danca' | 'lambada' | 'salsa' | 'twist' | 'macarena' | 'sentado' | 'chao' | 'deitado' | 'encostado' | 'fuma' | 'acena' | 'trabalha' | 'aperta' | 'pinta' | 'varre' | 'chora' | 'ri' | 'pesca' | 'amarrado' | 'guarda' | 'toca';
export type Act = '' | 'soco1' | 'soco2' | 'soco3' | 'chute' | 'taco' | 'atira' | 'recarrega' | 'lanca' | 'pega' | 'entrega' | 'dano' | 'aponta' | 'festeja' | 'conserta' | 'empurra' | 'sim' | 'nao' | 'porta' | 'come' | 'bebe' | 'bola' | 'pouso' | 'rola' | 'levanta_f' | 'levanta_c' | 'golpe' | 'chinelada';
/** Single actions. d: seconds in the game; c: recording, a..b: the part of it that is played; all: the whole body even while walking; up: only from the waist up; free: the feet are not pinned. */
interface ActDef { d: number; c?: string; a?: number; b?: number; all?: boolean; up?: boolean; free?: boolean; in?: number; out?: number; mirror?: boolean }
const ACTS: Record<string, ActDef> = {
  soco1: { d: 0.42, c: 'soco1', a: 0.22, b: 0.74, in: 0.07, out: 0.14 }, soco2: { d: 0.44, c: 'soco2', a: 0.07, b: 0.62, in: 0.07, out: 0.14 }, soco3: { d: 0.48, c: 'soco3', a: 0, b: 0.68, in: 0.08, out: 0.16 }, chute: { d: 0.66, c: 'chute', in: 0.09, out: 0.16, all: true }, taco: { d: 0.8, c: 'taco', a: 0.2, in: 0.08, out: 0.2 }, golpe: { d: 0.62, c: 'taco', a: 0.24, in: 0.07, out: 0.17 }, chinelada: { d: 0.46, c: 'lanca', a: 0.1, in: 0.06, out: 0.15, mirror: true },
  lanca: { d: 0.68, c: 'lanca', in: 0.1, out: 0.18, mirror: true }, pega: { d: 1.15, c: 'pega', in: 0.18, out: 0.24 }, aponta: { d: 1.6, up: true }, festeja: { d: 3.4, c: 'festeja', in: 0.2, out: 0.35 }, conserta: { d: 2.8, c: 'aperta', in: 0.3, out: 0.35 }, come: { d: 3.2, c: 'come', a: 0.4, b: 3.9, up: true, in: 0.25, out: 0.35 }, bebe: { d: 3.4, c: 'bebe', up: true, in: 0.25, out: 0.35 }, bola: { d: 1.35, c: 'chuta_bola', in: 0.16, out: 0.26, all: true },
  pouso: { d: 0.72, c: 'pula', a: 0.9, b: 1.75, in: 0.05, out: 0.32 }, rola: { d: 0.98, c: 'rola', a: 0.44, b: 1.6, all: true, free: true, in: 0.09, out: 0.24 }, levanta_f: { d: 1.9, c: 'levanta_f', all: true, free: true, in: 0, out: 0.35 }, levanta_c: { d: 2.0, c: 'levanta_c', all: true, free: true, in: 0, out: 0.35 },
  atira: { d: 0.16 }, recarrega: { d: 1.5, up: true }, entrega: { d: 1.1, up: true }, dano: { d: 0.4 }, empurra: { d: 0.6, up: true }, sim: { d: 0.9 }, nao: { d: 1 }, porta: { d: 0.55, up: true },
};
export const actTime = (a: Act) => ACTS[a]?.d ?? 0.5;
/** Loops that come from a recording. */
const LOOPS: Partial<Record<Loop, string[]>> = { medo: ['medo'], danca: ['lambada', 'salsa', 'twist', 'macarena'], lambada: ['lambada'], salsa: ['salsa'], twist: ['twist'], macarena: ['macarena'], fuma: ['fuma'], acena: ['acena'], trabalha: ['martela'], aperta: ['aperta'], pinta: ['pinta'], varre: ['varre'], chora: ['chora'], ri: ['ri'], pesca: ['pesca'], guarda: ['guarda'], chao: ['senta_chao'] };
/** Loops of people who talk. The recordings are two people really talking to each other: whoever speaks moves the hands, whoever listens keeps them still. */
export const PAPO = new Set<Loop>(['conversa', 'explica', 'discute', 'ouve']); const FALA = ['fala1', 'fala2', 'fala3'];
/** What the body is doing as a whole. */
export type Body = 'pe' | 'ar' | 'nado' | 'queda' | 'paraquedas' | 'escala' | 'degrau' | 'volante' | 'moto' | 'jet' | 'leme' | 'manche' | 'carona' | 'garupa' | 'entra' | 'asa';
/** Door of a car as tools/blender/doors.py measured it: hinge, outer handle and inner pull relative to the hinge, length, height of the opening and of the sill. */
export interface DoorData { pivot: number[]; handle: number[]; pull: number[]; length: number; top: number; sill: number; rear: number }
/** Getting into a vehicle. t: seconds, 0 = standing outside, BOARD[kind] = seated; read backwards it is getting out. Car coordinates; side 1 = left. */
export interface Into { kind: 'porta' | 'aberto' | 'moto'; t: number; side: number; seat: number[]; /** behind the rider */ garupa?: boolean; door: DoorData | null; /** half the width of the car */ w: number; /** height of the ground beside it */ gy: number; /** how far the door is open now */ open: number; max: number }
export const BOARD = { porta: 2.2, aberto: 1.35, moto: 1.05 };
/** Opening of the door at a moment of the movement. */
export const doorAt = (t: number, max: number) => max * smooth(0.34, 0.86, t) * (1 - smooth(1.84, 2.14, t) ** 1.4);
/** How the hands hold a steering wheel, first in a car, then on the big flat wheel of a bus. alto: angle above the middle of the rim (ten and two, a little lower on the flat one); fora: how far the palm comes round to the driver's side; gira: how much the fingers lean along the rim. Then how far fingers and thumb close, the angle of the elbow for which the column is pulled out, and how far that goes. */
export const PEGA = { alto: [0.66, 0.42], fora: [0.86, 1.2], gira: [0.36, 0.8], dedos: 0.9, polegar: 0.25, cotovelo: 2.55, puxa: 0.15 };
export interface Ride { seat: number[]; /** room under the roof, and how far the backrest leans back, degrees */ teto?: Teto; encosto?: number; steer?: number[]; bars?: number[][]; pegs?: number[][]; /** bicycle: angle of the cranks, 1 while standing on the pedals, 1 while the left foot is on the ground */ crank?: number; push?: number; foot?: number; /** height of the floor under the feet */ floor?: number; /** radius of the steering wheel and its slope from the vertical */ helm?: number[]; /** what the left and the right hand hold in a cockpit */ hands?: number[][]; grip?: string; turn: number; lean: number; tilt: number }
/** Way of walking and of standing still, by character. idle: calm ones first choice, now and then one of `fuss`; stoop: bent back, radians. */
export interface Style { walk: string; idle: string[]; fuss: string[]; stoop?: number }
const MAN: Style = { walk: 'anda', idle: ['parado', 'parado2'], fuss: ['espera', 'espera2'] }, WOMAN: Style = { walk: 'anda_f', idle: ['parado_f', 'parado'], fuss: ['espera_f'] };
const STYLE: Record<string, Partial<Style>> = { teo: { idle: ['parado', 'parado_f'], fuss: ['espera_f'] }, binho: { walk: 'anda2' }, kenji: { walk: 'anda2' }, zefa: { walk: 'passeia', stoop: 0.09, fuss: [] }, valadares: { walk: 'anda2', idle: ['parado2'], fuss: [] }, brito: { walk: 'anda2', idle: ['parado3'], fuss: [] }, guard: { walk: 'anda2', idle: ['parado3', 'parado'], fuss: [] }, cop_m: { walk: 'anda2', idle: ['parado3', 'parado'], fuss: ['espera'] }, p_old: { walk: 'idoso', stoop: 0.2, fuss: [] }, p_lady: { walk: 'passeia', stoop: 0.07 }, p_suit: { walk: 'anda2' }, p_florida: { walk: 'passeia' }, p_beach: { walk: 'passeia' }, p_tee: { walk: 'anda2' } };

const { hips, spine, chest, neck, head, jaw, lids, clavL, armL, foreL, handL, fingL, clavR, armR, foreR, handR, thighL, shinL, footL, thighR, shinR, footR, hair, eyeL, eyeR } = B;
const tmp = [0, 0, 0, 1], sv = new Float32Array(NB * 4), va = [0, 0, 0], vb = [0, 0, 0], vc = [0, 0, 0], TAU = Math.PI * 2, fr = (x: number) => x - Math.floor(x), gq = new Float32Array(NB * 4), gh = [0, 0, 0], bh = [0, 0, 0];
const UPPER = [spine, chest, neck, head, clavL, armL, foreL, handL, fingL, fingL + 1, fingL + 2, clavR, armR, foreR, handR, handR + 1, handR + 2, handR + 3, B.idxL, B.idx2L, B.idxR, B.idx2R], TOP = new Uint8Array(NB), LOW = new Uint8Array(NB).fill(1), ARMS = new Uint8Array(NB), /** the free arm of somebody on the phone */ ESQ = new Uint8Array(NB), ALLB = Array.from({ length: NB }, (_, i) => i); for (const b of UPPER) { TOP[b] = 1; LOW[b] = 0; ARMS[b] = b > head ? 1 : 0; } for (const b of [clavL, armL, foreL, handL, fingL, fingL + 1, fingL + 2, B.idxL, B.idx2L]) ESQ[b] = 1;
/** What somebody sits on: height of the cushion above the feet, where the pelvis rests in front of (+) or behind (-) the middle of the body, how far the back leans, feet that hang in the air, and a bar to hold on to (height, distance). */
export interface Assento { y: number; z: number; tras: number; ar?: boolean; barra?: [number, number] }
/** The benches of the streets. */
const BANCO: Assento = { y: 0.447, z: -0.065, tras: 0.19 }, SENTA = [hips, spine, chest, neck, head, thighL, shinL, footL, footL + 1, thighR, shinR, footR, footR + 1];
/** A foot on the ground: where it is pinned (model space), its heading, how far that is from where the recording wants it, and a step that brings it back. */
interface Pin { on: boolean; x: number; z: number; yaw: number; ox: number; oz: number; oy: number; y: number; st: number; X: number; Z: number; down: boolean; ball: boolean }
const pin = (): Pin => ({ on: false, x: 0, z: 0, yaw: 0, ox: 0, oz: 0, oy: 0, y: 0, st: -1, X: 0, Z: 0, down: true, ball: false });

export class Anim {
  /** Current articulation from the voice track. Null for ambient motion. */
  boca: Boca | null = null;
  /** Phrase-driven live emotion vector from the active utterance (or listener reaction). */
  emocao: Expressao | null = null;
  /** A listener responds to the speaker's emotion without copying the words. */
  escuta: Expressao | null = null;
  /** Driver's eye point in the front passenger's seat frame during a line. */
  companhia: number[] | null = null;
  private get alvo() { return this.look ?? (this.body === 'carona' ? this.companhia : null); }
  /** Close enough to resolve eye and finger detail. */
  detalhe = true;
  piso: Apoio | null = null;
  private olhos = new Olhar();
  private piscar = 0;
  private tela = false;
  /** GPU shader expression weights: [smileWrinkles, browTension(+frown/-surprise), blinkShadow, emotionalFlush] */
  readonly expr: [number, number, number, number] = [0, 0, 0, 0];
  private ex: Expressao = { alegria: 0, raiva: 0, surpresa: 0, tristeza: 0, medo: 0, ironia: 0, enfase: 0, inclinacao: 0 };
  private prevEmocao = 0;
  /** Front crawl alternates left (0) and right (1). Breaststroke pulls with both hands (-1). */
  stroke: ((side: number, speed: number) => void) | null = null;
  private together = false;
  piano: PianoPose | null = null;
  private pianist?: PianoHands;
  /** A local activity can replace the standing leg cycle (swimming, stationary bike). */
  conviva?: (r: Rig, dt: number) => boolean;
  /** The seat under somebody whose loop is "sentado"; without one it is a bench of the street. */
  assento: Assento | null = null;
  /** The drink in the right hand, how near it is to the mouth, and the clock of the sip: below zero until the next one. */
  /** clapping, standing or seated */ palmas = 0; private palmaW = 0;
  copo: Copo | null = null; gole = 0; goleT = -3; /** height of the table it stands on between two sips */ mesa = 0;
  r: Rig; /** somersault and spin of a free fall, radians, and how far the wings of the suit are spread */ giro = [0, 0]; asas = 0; t = Math.random() * 60; phase = Math.random(); body: Body = 'pe'; hold: Hold = ''; loop: Loop = ''; act: Act = ''; at = 0; side = 0; crouch = 0; /** aiming direction in model space and weight */ aim = [0, 0, 1]; aimW = 0; aiming = false; /** where the left hand holds a long weapon, and how far its stock keeps the right one from the shoulder */ apoio = 0.33; alto = 0.02; coronha = 0; /** how far the hand has pulled the kite line in, 0..1 */ puxao = 0; /** look target in model space (metres) or null */ look: Arr | null = null; talk = 0; mood = 0; ride: Ride = { seat: [0, 0.5, 0], turn: 0, lean: 0, tilt: 0 }; climb = 0; climbH = 1; swim = 0; /** on a ladder: distance climbed, speed, sine and cosine of its slope */ stair = { s: 0, v: 0, sn: 0.956, cs: 0.292 }; /** what the hands hold on to, in model space: left, right */ grab = [[0.2, 1.2, 0.4], [-0.2, 1.2, 0.4]]; /** ground height under each foot relative to the root */ gl = 0; gr = 0; steps: ((side: number, force: number) => void) | null = null;
  /** getting in or out */ into: Into | null = null; /** vertical speed, for jumps */ vy = 0; /** how far the root really moved since the last update (left, forward) and turned; null = use the speeds */ moved: number[] | null = null; /** far from the camera: no work on feet and hands */ far = false; /** how badly hurt: changes the walk */ limp = false; /** talking: 0 = nobody to talk to, 1 = listening, 2 = speaking */ vez = 0; /** seconds of speech left */ fala = 0; style: Style; /** hands up for a fight */ guard = 0;
  private vx = 0; private vz = 0; private yr = 0; private g = 0; private lx = 0; private ly = 0; private blinkT = .54 + this.phase * 3.1; /** where the eyes want to go beyond the head, the current glance and when the next one comes */ private wy = 0; private wp = 0; private jx = 0; private jy = 0; private glT = .22 + (this.t % 1) * 1.7; private readonly calm = 0.06 + 0.16 * Math.random(); private lw = 0; private hw = 0; private cr = 0; private land = 0; private sg = 0; private from = new Float32Array(NB * 4); private off = new Float32Array(NB * 4); private snap = false; private inT = 0; private inD = 0; private fromH = [0, 0, 0]; private last = new Float32Array(NB * 4).map((_, i) => (i % 4 === 3 ? 1 : 0)); private lastH = [0, 0, 0]; private mid = false; private wasLoop: Loop = ''; /** hands on their way from one pose to the next: what they do now, seconds, how long it takes; then for each arm the elbow, the hand and its rotation as last drawn and as they were when it began */ private hk = ''; /** counts the transitions */ private nova = 0; private ht = 9; private hd = 0.3; private hl = [new Float32Array(10), new Float32Array(10)]; private hs = [new Float32Array(10), new Float32Array(10)]; private offH = [0, 0, 0]; private wob = Math.random() * 9; recoil = 0; private hurt = [0, 0]; private bank = 0; private prevBody: Body = 'pe';
  private pc: Clip | null = null; private pt = 0; private pl = 0; private pw = 0; private pa = 0; private pm = ''; private ps = 0; /** head leaning towards the phone */ private tel = 0; private pf = false; private readonly gesto = 0.46 + 0.26 * Math.random(); private sim = 0; private simT = 1 + 3 * Math.random(); private mw = 0; private way = 0; private idle = 'parado'; private idleT = Math.random() * 20; private loopT = Math.random() * 8; private loopC: Clip | null = null; private loopFor: Loop = ''; private loopLeft = 0; private acc = 0; private pz = 0; private drop = 0; private pins = [pin(), pin()]; private con = [true, true]; private warp = 1; private wx = 0; private wz = 1; private v0 = 0; private airT = 0; private run = 0; private lt = 9; private gd = 0; private still = 0;
  constructor(d: RigDef) {
    this.r = new Rig(d);
    this.style = { ...(d.female ? WOMAN : MAN), ...STYLE[d.id] };
    this.idle = this.style.idle[(Math.random() * this.style.idle.length) | 0];
  }
  play(a: Act) { this.act = a; this.at = 0; if (a === 'soco1' || a === 'soco2') this.side = a === 'soco1' ? 1 : 0; if (a.startsWith('soco') || a === 'chute') this.guard = 2.2; }
  get busy() { return this.act !== '' && this.act !== 'pouso' && this.act !== 'atira'; }
  /** Feet touch the ground again with a downward speed. */
  impact(v: number) { this.land = Math.min(1, v / 9); this.lt = 0; const s = Math.hypot(this.vx, this.vz); if (this.busy) return; if (v > 8.2 && s > 2.4) this.play('rola'); else if (v > 2.6 && s < 1.4) this.play('pouso'); }
  flinch(x: number, z: number) { this.hurt[0] = x; this.hurt[1] = z; this.act = 'dano'; this.at = 0; }
  /** Starts from the current pose and lets the difference to whatever comes next die away. */
  ease(d: number) { if (d <= 0) { this.inD = 0; this.snap = false; return; } /* half way through an update the skeleton holds an unfinished pose: go on from the one that was last seen */ this.from.set(this.mid ? this.last : this.r.q); for (let i = 0; i < 3; i++) this.fromH[i] = this.mid ? this.lastH[i] : this.r.hip[i]; this.snap = true; this.inT = 0; this.inD = d; this.nova++; }

  /** vx, vz: velocity in the body's own frame (left, forward); yr: turning rate. */
  update(dt: number, vx: number, vz: number, yr: number) {
    const r = this.r, k = damp(14, dt);
    this.t += dt;
    if (this.body !== 'pe' && this.body !== 'leme') this.effort *= Math.exp(-dt * .4);
    if (this.body !== this.prevBody) {
      const quick = this.body === 'ar' || this.prevBody === 'ar';
      // A directly assigned passenger already has a seat-space root. Blending the
      // standing pose would add a second hip height for several frames.
      const seat = this.body === 'volante' || this.body === 'carona' || this.body === 'manche';
      if (seat && this.prevBody !== 'entra') {
        this.ease(0);
        this.wasLoop = this.loop; // Don't restart that blend when a standing gesture ends.
      } else if (!(this.inT < this.inD && this.inD > 0.6)) this.ease(quick ? 0.16 : 0.3);
      if (this.body === 'ar') { this.airT = 0; this.v0 = Math.max(0, this.vy); this.run = smooth(1.4, 3.2, Math.hypot(this.vx, this.vz)); }
      this.prevBody = this.body;
      for (const p of this.pins) { p.on = false; p.ox = p.oz = p.oy = 0; p.st = -1; }
      if (this.body === 'entra') for (let i = 0; i < 2; i++) {
        const a = (i ? thighR : thighL) * 3, q = this.iP[i];
        for (let j = 0; j < 3; j++) {
          q[j] = r.P[a + 6 + j];
          q[7 + j] = (r.P[a + 3 + j] - r.P[a + j]) * 4;
        }
        for (let j = 0; j < 4; j++) q[3 + j] = r.W[(i ? footR : footL) * 4 + j];
      }
    }
    const pz = this.vz; this.vx += (vx - this.vx) * k; this.vz += (vz - this.vz) * k; this.acc += (clamp((this.vz - pz) / Math.max(dt, 1e-3), -16, 16) - this.acc) * damp(9, dt); this.yr += (yr - this.yr) * damp(8, dt); this.cr += (this.crouch - this.cr) * damp(8, dt); if (this.cr < 0.004) this.cr = 0; this.aimW = approach(this.aimW, this.aiming ? 1 : 0, dt * 5.5); this.lw = approach(this.lw, this.loop ? 1 : 0, dt * 3); this.hw = approach(this.hw, this.hold ? 1 : 0, dt * 5); this.land = Math.max(0, this.land - dt * 2.6); this.lt += dt; this.recoil *= Math.exp(-dt * 14); this.guard = Math.max(0, this.guard - dt); this.gd = approach(this.gd, this.guard > 0 && !this.hold ? 1 : 0, dt * 4); if (this.loop !== this.wasLoop) { if (this.wasLoop) this.ease(0.45); this.wasLoop = this.loop; } this.last.set(r.q); for (let i = 0; i < 3; i++) this.lastH[i] = r.hip[i]; this.mid = true; r.clear(); this.legs = false;
    let entry: number | undefined;
    if (this.body !== 'nado') this.together = false;
    if (this.body === 'carona') this.acento(dt, this.fala > 0 || this.vez === 2);
    switch (this.body) { case 'pe': this.stand(dt); break; case 'ar': this.air(dt); break; case 'nado': entry = this.swimming(dt); break; case 'queda': this.freefall(); break; case 'paraquedas': this.canopy(); break; case 'asa': this.glider(); break; case 'escala': this.climbing(); break; case 'degrau': this.rungs(); break; case 'entra': this.getIn(); break; default: this.riding(); }
    if (this.act) { this.at += dt; if (this.at > (ACTS[this.act]?.d ?? 0.5)) this.act = ''; } if (this.hold === 'fuzil' && this.aimW > 0 && (this.body === 'pe' || this.body === 'ar')) { /* side-on behind the stock: the left shoulder comes forward, the eyes stay on the target */ const w = smooth(0, 1, this.aimW) * sat((this.apoio - 0.1) / 0.12); r.add(spine, 0, -0.2 * w, 0); r.add(chest, 0, -0.27 * w, 0); r.add(neck, 0, 0.22 * w, 0); r.add(head, 0, 0.25 * w, 0); } this.palmaW += (this.palmas - this.palmaW) * damp(7, dt); this.sorve(dt); this.headLook(dt); this.face(dt); this.settle(dt);
    const seated = this.body === 'pe' && (this.piano ? this.piano.seat > 0 : this.loop === 'toca');
    if (seated) {
      if (!this.piano || this.piano.seat >= 0.2) this.legs = false;
      (this.pianist ??= new PianoHands()).pose(r, this.piano, this.t, dt);
    }
    r.fk(); if (this.ride.teto) this.clearRoof(this.ride.teto); this.solve(dt); this.flow(dt);
    if (entry !== undefined && vx * vx + vz * vz > 0.36) this.stroke?.(entry, Math.hypot(vx, vz));
    if (seated) this.pianist!.reach(r, this.t);
    if (!this.far) this.fixarOlhar(dt);
    this.moved = null; this.mid = false;
  }
  /** Carries the pose on from where it was: the offset between the old and the new movement fades out. */
  private settle(dt: number) {
    const r = this.r, q = r.q, o = this.off; if (this.snap) { this.snap = false; for (let i = 0; i < NB * 4; i += 4) { const f = this.from; tmp[0] = -q[i]; tmp[1] = -q[i + 1]; tmp[2] = -q[i + 2]; tmp[3] = q[i + 3]; qMul(o, i, f, i, tmp, 0); if (o[i + 3] < 0) for (let k = 0; k < 4; k++) o[i + k] *= -1; } for (let i = 0; i < 3; i++) this.offH[i] = this.fromH[i] - r.hip[i]; }
    if (this.inT >= this.inD) { this.blend = 1; return; } this.inT += dt; const w = 1 - smooth(0, 1, this.inT / this.inD); this.blend = 1 - w; if (w <= 0) return;
    // A body transition can last several syllables. Never carry a previous
    // jaw angle into them, especially a consonant requiring a full seal.
    for (let i = 0; i < NB * 4; i += 4) { if (i === jaw * 4) continue; const x = o[i] * w, y = o[i + 1] * w, z = o[i + 2] * w, c = 1 - w + o[i + 3] * w, l = 1 / Math.hypot(x, y, z, c); tmp[0] = x * l; tmp[1] = y * l; tmp[2] = z * l; tmp[3] = c * l; qMul(q, i, tmp, 0, q, i); } for (let i = 0; i < 3; i++) r.hip[i] += this.offH[i] * w;
  }
  private blend = 1; private gw = 0; private legs = false;
  private strideScale = 1;
  private sideStep = false;
  private sideReach = [0, 0];
  private breath = 0;
  private effort = 0;
  private beatTime = 1;
  private beat = 0;
  private stress = 0;

  // ---- on foot
  private stand(dt: number) {
    const r = this.r, d = r.d, q = r.q, H = r.hip, s = Math.hypot(this.vx, this.vz), go = s > 0.14, kk = d.hipY / REF.hip, leg = (d.L1 + d.L2) / REF.leg; this.mw = approach(this.mw, go ? 1 : 0, dt * (go ? 6.5 : 4.5)); const mv = smooth(0, 1, this.mw), cr = this.cr; this.g = approach(this.g, smooth(2.05, 2.85, s), dt * 6); this.still = go || this.loop || this.act || this.hold || cr > 0 || this.guard > 0 ? 0 : this.still + dt;
    // standing: each person has a few ways of waiting
    this.idleT += dt; let ic = clip(this.idle); const papear = this.vez > 0 || this.fala > 0 || PAPO.has(this.loop) || this.hold === 'ligar' || this.hold === 'celular'; if (this.idleT > ic.n / ic.fps || (papear && this.style.fuss.includes(this.idle))) { this.idleT -= ic.n / ic.fps; const S = this.style, f = S.fuss, set = mv === 0 && !papear && f.length && !f.includes(this.idle) && Math.random() < 0.3 ? f : S.idle, n = set[(Math.random() * set.length) | 0]; if (n !== this.idle) { this.idle = n; this.idleT = 0; if (mv < 1) this.ease(0.7); ic = clip(n); } }
    let fc: Clip = ic, ff = this.idleT * ic.fps, fm = false; if (mv < 1) { lay(ic, ff, 1, q, H); const a = this.aimW * 0.85; if (a > 0) { const c = clip('pronto'); lay(c, this.t * c.fps, a, q, H); } if (this.gd > 0) { const c = clip('guarda'); lay(c, this.t * c.fps, this.gd * (1 - a), q, H); } if (cr > 0) { const c = clip('agachado'), e = clip('pronto'); lay(c, this.t * c.fps, cr, q, H); lay(e, this.t * e.fps, cr * 0.7, q, null, ARMS); } if (cr > 0.5) { fc = clip('agachado'); ff = this.t * fc.fps; } else if (a > 0.5) { fc = clip('pronto'); ff = this.t * fc.fps; } else if (this.gd > 0.5) { fc = clip('guarda'); ff = this.t * fc.fps; } }
    const lc = this.pick(dt), lw = lc ? this.lw : 0; if (lc && mv < 1) { lay(lc, this.loopT * lc.fps, smooth(0, 1, lw), q, H); if (lw > 0.5) { fc = lc; ff = this.loopT * lc.fps; } }
    this.sideStep = false; this.warp = 1; let turn = 0; if (mv > 0) {
      // which way: 0 forwards, 1 backwards, 2 to the left, 3 to the right
      const an = Math.atan2(this.vx, this.vz), aa = Math.abs(an), fast = s > 2.7;
      const side = fast ? 9 : this.way >= 2 ? .95 : 1.2, back = fast ? 1.9 : this.way === 1 ? 1.95 : 2.2;
      const w = aa < side && aa < back ? 0 : aa > back ? 1 : an > 0 ? 2 : 3;
      if (go && w !== this.way) {
        // Keep the supporting leg when entering or leaving a mirrored cycle.
        if ((w === 3) !== (this.way === 3)) this.phase = fr(this.phase + .5);
        this.way = w;
        if (this.mw > .3) this.ease(.16);
      }
      const way = this.way;
      const M: [Clip, number][] = [], add = (n: string, w: number) => { if (w > .002) M.push([clip(n), w]); };
      // The recorded sidestep leads with the left foot (+X).
      fm = way === 3;
      if (way === 0) {
        const w0 = this.limp ? 'manca' : this.style.walk, v0 = clip(w0).v * leg, v1 = clip('anda2').v * leg, v2 = clip('pressa').v * leg;
        const old = this.style.stoop ? .45 : 0, mid = v0 < v1 * .8;
        const a = sat((s - v0) / ((mid ? v1 : v2) - v0)), b = mid ? sat((s - v1) / (v2 - v1)) : a;
        const run = this.g, sprint = sat((s - 3.27 * leg) / (1.73 * leg));
        add(w0, (1 - a) * (1 - run) * (1 - old));
        add('passeia', (1 - a) * (1 - run) * old);
        if (mid) add('anda2', a * (1 - b) * (1 - run));
        add('pressa', b * (1 - run));
        add('trote', run * (1 - sprint));
        add('corre', run * sprint);
        turn = clamp(an, -1.55, 1.55) * mv;
      } else if (way === 1) {
        add('tras', 1);
        turn = clamp(wrapPi(an - Math.PI), -.9, .9) * mv;
      } else {
        add('lado', 1);
        turn = clamp(wrapPi(an - (way === 2 ? 1 : -1) * Math.PI / 2), -.7, .7) * mv;
      }
      const cw = cr > 0 ? clip(way === 1 ? 'agacha_tras' : way >= 2 ? 'agacha_lado' : 'agacha') : null;
      let v = 0, L = 0;
      for (const [c, w] of M) { v += c.v * leg * w; L += c.v * c.t * leg * w; }
      if (cw) { v = lerp(v, cw.v * leg, cr); L = lerp(L, cw.v * cw.t * leg, cr); }
      // Shorter lateral strides keep the trailing foot from crossing the other.
      if (way >= 2) L *= .71;
      // Take shorter steps when the direction of travel changes relative to
      // the torso. A long planted leg would pull the hips down in a tight arc.
      const angular = this.pz && s > .55 ? Math.abs(this.vx * this.wz - this.vz * this.wx) / (s * Math.max(.001, dt)) : 0;
      const pivot = smooth(.6, 2.9, angular) * smooth(3.2, 2.5, s);
      const target = (1 - pivot * (way >= 2 ? .1 : .3)) * clamp(Math.pow(Math.max(s, .1) / v, s > v ? .5 : .62), .34, 1.42);
      const start = !this.pz && this.mw < .4;
      const k = this.strideScale = start ? target : approach(this.strideScale, target, dt * 5);
      if (go && start) {
        // Step out with the leading foot sideways, the trailing one otherwise.
        const [a, b] = this.pins, lead = (a.Z - b.Z) * this.vz + (a.X - b.X) * this.vx > 0 ? 1 : 0;
        this.phase = fr(M[0][0].off[way >= 2 ? 0 : lead] - .03);
      }
      this.pz = go ? 1 : 0;
      // Speed is filtered for the pose, but use the distance actually travelled
      // to time the next landing. Ignore teleports and external pushes.
      const m = this.moved, travel = m ? Math.hypot(m[0], m[1]) : s * dt;
      const distance = clamp(travel, s * dt * .65, s * dt * 1.45);
      this.phase = fr(this.phase + distance / (L * k));
      const p = this.phase;
      let total = 0;
      for (const [c, w] of M) { total += w; lay(c, p * c.n, w / total, gq, gh, null, fm); }
      if (cw) lay(cw, p * cw.n, cr, gq, gh, null, fm);

      // Ease the arm swing towards a relaxed pose, even when the walk has
      // fully replaced the idle clip and the source pose is the bind pose.
      const calm = lerp(.25, 1, sat((k - .34) / .6));
      if (calm < 1) lay(clip(d.female ? 'parado_f' : 'parado'), 0, 1 - calm, gq, null, ARMS);
      fade(q, gq, mv, mv, TOP);
      for (let i = 0; i < 3; i++) H[i] += (gh[i] - H[i]) * mv;
      // A running foot leaves the floor much sooner than a walking one.
      // Blend the contact times using the same weights as the leg rotations.
      if (mv > .5) for (let i = 0; i < 2; i++) {
        const side = fm ? 1 - i : i;
        let on = 0, off = 0;
        for (const [c, w] of M) { on += c.on[side] * w / total; off += c.off[side] * w / total; }
        if (cw) { on = lerp(on, cw.on[side], cr); off = lerp(off, cw.off[side], cr); }
        // At sprint speed the foot rolls off earlier to avoid pulling the
        // pelvis down after the leg has reached its full extension.
        if (way === 0) off -= .0625 * smooth(4.9 * leg, 7.1 * leg, s) * (1 - cr);
        const t = fr(p - on), stance = off - on;
        this.con[i] = t < stance;
        if (way >= 2) {
          // Travel back at ground speed during support, catch up on the
          // swing. The leading foot opens the stance, the other closes it.
          this.sideStep = true;
          this.sideReach[i] = L * k * ((side ? 0 : stance) - t + smooth(stance, 1, t)) + (side ? -.068 : .068) * d.h;
        }
      }
      if (!go) turn = 0; // the direction is undefined as velocity passes through zero
      this.warp = lerp(1, k, mv);
      if (s > .05) { this.wx = this.vx / s; this.wz = this.vz / s; }
      if (lc) lay(lc, this.loopT * lc.fps, lw * mv * 0.85, q, null, TOP);
    } else this.pz = 0;
    // Overlay the conversation last so a full walk cycle cannot erase it.
    this.papo(dt, mv);
    if (mv <= .5) for (let i = 0; i < 2; i++) this.con[i] = planted(fc, ff, i);
    for (let i = 0; i < 3; i++) H[i] *= kk;
    // The pelvis follows the stride. Most of the lean belongs above the
    // waist, otherwise both legs swing backwards as the runner accelerates.
    if (turn) { r.add(hips, 0, turn * .94); r.add(spine, 0, -turn * .42); r.add(chest, 0, -turn * .42); }
    this.bank += (clamp(this.yr * this.vz * .045, -.26, .26) - this.bank) * damp(8, dt);
    const lean = clamp(this.acc * (this.acc > 0 ? .014 : .012), -.15, .15) * smooth(.4, 2.5, s + Math.abs(this.acc) * .1);
    r.add(hips, lean * .22, 0, -this.bank * .3);
    r.add(spine, lean * .46, 0, -this.bank * .4);
    r.add(chest, lean * .32, clamp(this.yr * .045, -.16, .16) * (1 - this.aimW), -this.bank * .3);
    r.add(neck, -lean * .32, 0, this.bank * .35);
    r.add(head, -lean * .4, 0, this.bank * .45);
    // After a sprint, breathing takes longer to settle than the stride.
    this.effort += (this.g - this.effort) * damp(this.g > this.effort ? .8 : .4, dt);
    this.breath = fr(this.breath + dt * (.23 + .25 * this.effort));
    const rest = (1 - mv) * (1 - this.lw) * (1 - this.aimW) * (1 - this.gd);
    if (rest > 0) {
      const inhale = Math.sin(this.breath * TAU + this.wob) * (.012 + .022 * this.effort) * rest;
      r.add(chest, -inhale);
      r.add(neck, inhale * .7);
      r.add(clavL, 0, 0, inhale * 1.6);
      r.add(clavR, 0, 0, -inhale * 1.6);
    }
    // Settle on one leg for a moment, with shoulders counterbalancing the hip.
    // Shift the body before foot IK so both contact points stay in place.
    const balance = (1 - mv) * (1 - this.aimW) * (1 - this.gd) * (1 - cr) *
      (PAPO.has(this.loop) ? this.lw : 1 - this.lw) * (1 - this.hw);
    if (balance > 0 && !this.act && !this.conviva && !this.palmas && this.detalhe) {
      const shift = balance * Math.tanh(1.8 * Math.sin(.69 * this.t + this.wob + .6 * Math.sin(this.t * .31)));
      H[0] += .015 * d.h * shift;
      r.add(hips, 0, 0, .023 * shift);
      r.add(spine, 0, .028 * shift, -.034 * shift);
      r.add(chest, 0, -.017 * shift, -.014 * shift);
      r.add(neck, 0, 0, .018 * shift);
    }
    H[1] -= kk * (.12 * Math.abs(lean) + .08 * Math.abs(this.bank));
    const sp = this.style.stoop; if (sp) { r.add(spine, sp * .45); r.add(chest, sp * .65); r.add(neck, -sp * .3); r.add(head, -sp * .55); }
    const dip = this.land * smooth(0, .07, this.lt) * (this.act === 'pouso' ? .05 : .2);
    H[1] -= dip; if (dip > .02) r.add(spine, dip * .8);
    this.maos(mv);
    this.legs = true; this.gw = this.lw * (1 - mv);
    if (this.loop && !lc && this.lw > 0) this.gesture(this.lw * (this.loop === 'sentado' || this.loop === 'deitado' ? 1 : 1 - mv * .8));
    this.action(mv);
    if (this.conviva?.(r, dt)) this.legs = false;
  }
  /** The hands of somebody who speaks go along with the words; a listener stands still and nods now and then. Legs and hips stay with the pose underneath. */
  private papo(dt: number, mv: number) {
    const L = this.loop, tel = this.hold === 'ligar', on = (PAPO.has(L) || ((!L || tel) && this.fala > 0.2)) && (!this.hold || tel) && !this.act && this.aimW < 0.1 && this.cr < 0.5, m = !on ? '' : this.vez === 2 || this.fala > 0 ? 'fala' : L === 'ouve' || this.vez === 1 ? 'ouve' : ''; this.pl -= dt;
    if (m && (m !== this.pm || this.pl < 0)) { const c = clip(m === 'ouve' ? 'ouve' : FALA[(Math.random() * FALA.length) | 0]), T = c.n / c.fps; if (this.pw > 0.05) this.ease(0.6); this.pc = c; this.pf = Math.random() < 0.5; this.pt = m === 'ouve' ? Math.random() * T : 0; this.pl = m === 'ouve' ? 4 + Math.random() * 6 : T; } this.pm = m; this.pw = approach(this.pw, m ? 1 : 0, dt * (m ? 2.4 : 1.7));
    this.ps += ((m === 'fala' ? 1 : 0) - this.ps) * damp(4, dt);
    this.acento(dt, m === 'fala');
    if (!this.pc || this.pw <= 0) return;
    const want = m === 'ouve' ? .8 : this.gesto * (L === 'discute' ? 1.3 : L === 'explica' ? 1.12 : L ? 1 : .86);
    this.pa += (want - this.pa) * damp(3.5, dt);
    this.pt += dt * (L === 'discute' ? 1 : .88);
    const w = smooth(0, 1, this.pw) * Math.min(.9, this.pa) * (1 - .35 * mv) * (1 - .76 * this.g);
    lay(this.pc, this.pt * this.pc.fps, w, this.r.q, null, tel ? ESQ : TOP, this.pf);
  }

  /** A burst of syllables is one gesture. The next accent needs both a
   * fresh attack and enough time for the previous hand stroke to finish. */
  private acento(dt: number, falando: boolean) {
    this.beatTime += dt;
    const stress = falando ? this.emocao?.enfase ?? this.talk * .55 : 0;
    if (this.beatTime > .52 && stress > .26 && this.stress <= .26) {
      this.beatTime = 0;
      this.beat = sat(.43 + .45 * stress + .19 * this.ex.raiva - .28 * this.ex.tristeza);
    }
    this.stress = stress;
  }

  /** Relaxed hands do not form identical fists. Carry the stroke from shoulder
   * to wrist, open the leading hand and let the index return a little later. */
  private maos(mv: number) {
    const r = this.r, t = this.beatTime;
    const grip = lerp(lerp(.34, .72, this.g) + this.gd * .6 * (1 - this.g), .17, this.ps);
    const free = this.detalhe && !this.act && !this.conviva && !this.palmas && !this.guard && this.aimW < .1 &&
      (!this.loop || PAPO.has(this.loop)) && (!this.hold || this.hold === 'ligar');
    if (!free) { r.grip(0, grip); r.grip(1, grip); return; }
    const change = this.beat * this.ps * (1 - .47 * mv) * (1 - this.g);
    const arm = change * smooth(0, .11, t) * (1 - smooth(.14, .39, t));
    const wrist = change * smooth(.045, .15, t) * (1 - smooth(.20, .50, t));
    const side = this.hold === 'ligar' || this.pf ? 0 : 1;
    for (let i = 0; i < 2; i++) {
      if (i && this.hold) { r.grip(i, grip); continue; }
      const sign = i ? -1 : 1, w = i === side ? 1 : .31;
      const breathe = .021 * Math.sin(this.breath * TAU + this.wob + i * 2.1);
      const swing = sign * .045 * mv * Math.sin(this.phase * TAU - .3);
      const curl = clamp(grip + breathe + swing - .12 * w * wrist, .05, .85);
      r.grip(i, curl, Math.max(.012, curl - .058 - .06 * w * arm), curl * .66 + .055 + .10 * w * wrist);
      if (arm > 0) {
        r.add(i ? clavR : clavL, 0, -sign * .045 * w * arm, sign * .072 * w * arm);
        r.add(i ? armR : armL, -.107 * w * arm, 0, sign * .04 * w * arm);
      }
      if (wrist > 0) r.add(i ? handR : handL, .077 * w * wrist, sign * .142 * w * wrist, sign * .09 * w * wrist);
    }
  }
  /** Recording for the current loop; people change it when it is over. */
  private pick(dt: number): Clip | null {
    const L = this.loop, set = L ? LOOPS[L] : null; if (!set) { if (L || this.lw <= 0) { this.loopFor = ''; this.loopC = null; } return this.loopC; } this.loopT += dt; if (this.loopFor !== L || !this.loopC || (this.loopLeft -= dt) < 0) { const again = this.loopFor === L, c = clip(set[(Math.random() * set.length) | 0]); if (c !== this.loopC || !again) { if (again) this.ease(0.6); this.loopT = L === 'acena' || L === 'medo' ? 0 : Math.random() * (c.n / c.fps); } this.loopC = c; this.loopFor = L; this.loopLeft = L === 'danca' ? 45 : (c.n / c.fps) * (1 + Math.floor(Math.random() * 2)); } return this.loopC;
  }
  /** Pins the feet: the heel, then the ball of the foot stays where it landed until the recording lifts it, whatever the body does above. */
  private feet(dt: number) {
    const r = this.r, d = r.d, P = r.P, W = r.W, mv = this.mw, H = d.h, m = this.moved, a = m ? m[2] : this.yr * dt, ca = Math.cos(a), sa = Math.sin(a), mx = m ? m[0] : this.vx * dt, mz = m ? m[1] : this.vz * dt, cx = P[hips * 3], cz = P[hips * 3 + 2], L = (d.L1 + d.L2) * 0.9985; let need = 0; if (mx * mx + mz * mz > 1) for (const p of this.pins) { p.on = false; p.ox = p.oz = p.oy = 0; }
    for (let i = 0; i < 2; i++) {
      const F = this.pins[i], up = i ? thighR : thighL, o = (up + 2) * 3, e = (up + 2) * 4, gy = i ? this.gr : this.gl, down = this.con[i]; let x = P[o], z = P[o + 2], lift = 0;
      if (this.sideStep || this.warp !== 1) {
        const along = (x - cx) * this.wx + (z - cz) * this.wz;
        const u = this.sideStep ? (this.sideReach[i] - along) * .86 * this.blend * smooth(.5, 1, mv) : along * (this.warp - 1);
        x += this.wx * u; z += this.wz * u;
      }
      const fy = Math.atan2(2 * (W[e] * W[e + 2] + W[e + 3] * W[e + 1]), 1 - 2 * (W[e] * W[e] + W[e + 1] * W[e + 1]));
      if (F.on) { const qx = F.x - mx, qz = F.z - mz; F.x = qx * ca - qz * sa; F.z = qx * sa + qz * ca; F.yaw -= a; F.oy = clamp(wrapPi(F.yaw - fy), -0.8, 0.8); F.yaw = fy + F.oy; } if (!down) F.oy *= Math.exp(-dt * 9);
      if (F.oy) { const h = F.oy / 2; tmp[0] = 0; tmp[1] = Math.sin(h); tmp[2] = 0; tmp[3] = Math.cos(h); qMul(W, e, tmp, 0, W, e); }
      // A planted heel/ball already has a stable point in the moving frame.
      // During the swing, measure where that same point is about to land.
      if (this.piso && !F.on) qRot(va, 0, W, e, 0, -d.ank, (F.ball ? .128 : -.045) * H);
      const plano = this.piso?.medir(i, F.on ? F.x : x + F.ox + va[0], F.on ? F.z : z + F.oz + va[2], dt);
      plano?.alinhar(W, e);
      qRot(va, 0, W, e, 0, -d.ank, -.045 * H); qRot(vb, 0, W, e, 0, -d.ank, .128 * H);
      const heel = va[1] - (plano?.altura(x + F.ox + va[0], z + F.oz + va[2]) ?? gy);
      const toe = vb[1] - (plano?.altura(x + F.ox + vb[0], z + F.oz + vb[2]) ?? gy);
      // the point that rolls on the ground: heel or ball, whichever is lower
      const ball = F.ball ? toe < heel + .006 : toe < heel - .006, c = ball ? vb : va, q = ball ? va : vb;
      if (F.on && ball !== F.ball) { F.x += c[0] - q[0]; F.z += c[2] - q[2]; }
      F.ball = ball; x += c[0]; z += c[2];
      if (mv < 0.35 && down && F.on) { /* standing: a foot that ended up in a bad place takes a small step */ const G = this.pins[1 - i], er = Math.hypot(F.x - x, F.z - z) + Math.abs(F.oy) * 0.22, eg = G.on ? Math.hypot(G.ox, G.oz) + Math.abs(G.oy) * 0.22 : 0; if (F.st < 0 && G.st < 0 && er > 0.07 && er >= eg) F.st = 0; if (F.st >= 0) { F.st += dt / 0.28; const k = F.st >= 1 ? 1 : damp(5 + 26 * F.st, dt); F.x += (x - F.x) * k; F.z += (z - F.z) * k; F.yaw += wrapPi(fy - F.yaw) * k; lift = 0.05 * Math.sin(Math.PI * Math.min(1, F.st)); if (F.st >= 1) { F.st = -1; this.steps?.(i, 0.4); } } } else if (mv >= 0.35) F.st = -1;
      if (down) { if (!F.on) { F.on = true; F.x = x + F.ox; F.z = z + F.oz; F.yaw = fy + F.oy; if (mv > 0.4 && !F.down) this.steps?.(i, Math.hypot(this.vx, this.vz)); } let dx = F.x - x, dz = F.z - z; const l = Math.hypot(dx, dz), lim = (mv > 0.35 ? 0.24 : 0.42) * H; if (l > lim) { dx *= lim / l; dz *= lim / l; F.x = x + dx; F.z = z + dz; } F.ox = dx; F.oz = dz; } else { F.on = false; const k = Math.exp(-dt * 14); F.ox *= k; F.oz *= k; } F.down = down; F.X = x; F.Z = z;
      // the sole touches the ground and never goes through it
      const g = -Math.min(heel, toe), clearance = this.sideStep ? .012 : .004 + .006 * this.g;
      const swing = Math.max(clearance, (P[o + 1] + (plano?.y ?? gy) - g) * Math.min(1, this.warp));
      let y = g + (down ? lift : swing);
      F.y = F.y === 0 ? y : y + (F.y - y) * Math.exp(-dt * 34); y = Math.max(F.y, g + (down ? -.004 : .005)); x += F.ox - c[0]; z += F.oz - c[2]; this.tx[i * 3] = x; this.tx[i * 3 + 1] = y; this.tx[i * 3 + 2] = z;
      if (down) { const u = up * 3, hx = P[u] - x, hz = P[u + 2] - z, q = L * L - hx * hx - hz * hz; need = Math.max(need, P[u + 1] - y - Math.sqrt(Math.max(q, 0.04))); }
    }
    this.drop += (need - this.drop) * (need > this.drop ? damp(30, dt) : damp(10, dt)); if (this.drop > 1e-4) for (let i = 1; i < NB * 3; i += 3) P[i] -= this.drop;
    for (let i = 0; i < 2; i++) { const up = i ? thighR : thighL, e = (up + 2) * 4, u = up * 3, X = this.tx[i * 3], Y = this.tx[i * 3 + 1], Z = this.tx[i * 3 + 2]; let nx = X - P[u], ny = Y - P[u + 1], nz = Z - P[u + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; qRot(va, 0, W, up * 4, 1, 0, 0); for (let k = 0; k < 4; k++) sv[k] = W[e + k]; r.ik(up, X, Y, Z, ny * va[2] - nz * va[1], nz * va[0] - nx * va[2], nx * va[1] - ny * va[0]); for (let k = 0; k < 4; k++) W[e + k] = sv[k]; r.bone(up + 3); }
  }
  private tx = new Float32Array(6);
  /** In the air: the recording of a jump is read by how much of the flight is over. */
  private air(dt: number) {
    const r = this.r, q = r.q, H = r.hip, kk = r.d.hipY / REF.hip; this.airT += dt; const u = this.v0 > 1 ? sat((this.v0 - this.vy) / (2 * this.v0)) : 0.55 + 0.45 * smooth(0, 0.5, this.airT), c = clip('pula'), s = clip('salta'), R = this.run; lay(c, (0.35 + 0.53 * u) * c.fps, 1, q, H); if (R > 0) lay(s, (0.2 + 0.55 * u) * s.fps, R, q, H); H[1] = -0.03; H[0] = H[2] = 0; void kk;
    // a long way down: arms and legs search for balance
    const f = smooth(0.75, 1.3, this.airT) * smooth(-4, -8, this.vy); if (f > 0) { const t = this.t; this.overlay(f, ALLB, () => { r.set(hips, 0.12, 0, 0); r.set(spine, 0.1); r.set(chest, 0.05); for (let i = 0; i < 2; i++) { const p = t * 7 + i * Math.PI; r.arm(i, 0.6 + 0.7 * Math.sin(p), 1.15 + 0.25 * Math.cos(p), 0.2); r.elbow(i, 0.7); r.set(i ? thighR : thighL, -0.5 + 0.45 * Math.sin(p)); r.set(i ? shinR : shinL, 0.8 + 0.35 * Math.cos(p)); r.set(i ? footR : footL, 0.5); } }); } for (let i = 0; i < 2; i++) r.grip(i, 0.3); this.action(1);
  }
  private climbing() {
    const r = this.r, k = this.climb, up = 1 - smooth(0.35, 0.8, k), push = smooth(0.4, 0.75, k), hi = sat(this.climbH / 1.6); r.hip[1] = -0.05 - 0.25 * Math.sin(Math.PI * smooth(0.5, 1, k)); r.set(hips, 0.15 + 0.7 * Math.sin(Math.PI * smooth(0.35, 1, k)), 0, 0); r.set(spine, 0.12 * push); r.set(chest, 0.1 * push); r.set(head, -0.35 * up);
    for (let i = 0; i < 2; i++) { r.arm(i, lerp(0.35, 2.75 * hi + 1.1 * (1 - hi), up), 0.25, 0); r.elbow(i, lerp(0.35, 0.5, up) + 0.9 * Math.sin(Math.PI * push)); r.grip(i, 0.5); } const a = Math.sin(Math.PI * smooth(0.25, 0.95, k)); r.set(thighL, -1.75 * a - 0.1); r.set(shinL, 2 * a + 0.15); r.set(thighR, -0.6 * a + 0.1); r.set(shinR, 1.1 * a + 0.2); r.set(footR, 0.4);
  }
  /** On a ladder: the trunk stays close to the rungs and rolls a little from step to step; `solve` puts hands and feet on the rungs. */
  private rungs() {
    const r = this.r, G = this.stair, a = Math.sin((G.s / 0.6) * TAU), m = sat(Math.abs(G.v) * 1.4), up = clamp(G.v, -1, 1); r.hip[0] = 0.018 * a * m; r.hip[1] = -0.045; r.hip[2] = 0.035; r.set(hips, 0.03, 0.07 * a * m, -0.045 * a * m); r.set(spine, 0.07, -0.05 * a * m, 0.03 * a * m); r.set(chest, 0.05, -0.06 * a * m, 0.02 * a * m); r.set(neck, -0.12 - 0.12 * Math.max(0, up)); r.set(head, -0.16 - 0.26 * Math.max(0, up) + 0.62 * Math.max(0, -up), 0.1 * a * m);
    for (let i = 0; i < 2; i++) { r.arm(i, 2, 0.15, 0); r.elbow(i, 1); r.grip(i, 0.9); const th = i ? thighR : thighL; r.set(th, -0.5); r.set(th + 1, 0.7); r.set(th + 2, 0.1); }
  }
  /** Hands and feet travel two rungs at a time, the left hand with the right foot. */
  private hang(w: number) {
    const r = this.r, d = r.d, G = this.stair, k = (o: number) => { const c = G.s / 0.6 + o, n = Math.floor(c), f = c - n, u = smooth(0.52, 0.97, f); return { s: (n - o) * 0.6 + u * 0.6 - G.s, up: Math.sin(Math.PI * sat((f - 0.52) / 0.45)) }; };
    for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1, F = k(i ? 0.5 : 0), fs = F.s + 0.15; r.ik(i ? thighR : thighL, sd * 0.105, fs * G.sn + 0.012 + d.ank + 0.05 * F.up, 0.13 + fs * G.cs - 0.095 - 0.085 * F.up, sd * 0.42, 0.25, 1); this.flat(i, 0.06 + 0.25 * F.up);
      const A = k(i ? 0 : 0.5), as = A.s + 1.65; this.clutch(i, sd * 0.145, as * G.sn + 0.03 * A.up, 0.13 + as * G.cs + 0.03 - 0.075 * A.up, w, sd * 0.75, -1, -0.25, 0, 0.12, 1, -sd, 0, 0, 0.95 - 0.55 * A.up); }
  }
  private freefall() { const r = this.r, t = this.t, w = (a: number) => 0.06 * Math.sin(t * 7 * a + a * 9); r.hip[1] = -0.1; const A = this.asas, lisa = 1 - A; r.set(hips, 1.35 + 0.1 * A + w(1) * lisa + this.giro[0], this.giro[1], this.ride.turn * (-0.35 - 0.35 * A) + w(1.3) * lisa); r.set(spine, -0.2); r.set(chest, -0.18 + w(0.9)); r.set(neck, -0.4); r.set(head, -0.45); for (let i = 0; i < 2; i++) { r.arm(i, lerp(0.35, 0.02, A) + w(1.1 + i), lerp(1.55, 0.98, A) + w(0.8 + i), 0); r.elbow(i, lerp(1.0, 0.1, A) + w(1.4) * lisa); r.grip(i, 0.1); const th = i ? thighR : thighL, s = i ? -1 : 1; r.set(th, 0.25 * lisa + w(1.2 + i), 0, s * lerp(0.32, 0.4, A)); r.set(th + 1, lerp(0.9, 0.06, A) + w(1.5 + i)); r.set(th + 2, 0.7); } }
  /** Lying in the harness of the hang glider, both hands on the bar. */
  private glider() { const r = this.r, t = this.t, n = this.ride.turn, b = this.ride.lean, w = 0.02 * Math.sin(t * 1.7); r.hip[1] = 0; r.set(hips, 1.44 + w - b * 0.12, 0, n * -0.3); r.set(spine, -0.06); r.set(chest, -0.12); r.set(neck, -0.42); r.set(head, -0.5); for (let i = 0; i < 2; i++) { r.arm(i, 1.05 + b * 0.35, 0.34 + (i ? -n : n) * 0.2, 0); r.elbow(i, 0.75 - b * 0.45); r.grip(i, 1); const th = i ? thighR : thighL; r.set(th, 0.02 + w, 0, (i ? -1 : 1) * 0.03); r.set(th + 1, 0.05); r.set(th + 2, 0.8); } }
  private canopy() { const r = this.r, t = this.t, n = this.ride.turn, b = this.ride.lean, sw = Math.sin(t * 1.4) * 0.05; r.set(hips, -0.1 - b * 0.25 + sw, 0, n * 0.12); r.set(spine, 0.05); r.set(head, 0.1); for (let i = 0; i < 2; i++) { const pull = sat(b + (i ? -n : n) * 0.8); r.arm(i, 2.85 - pull * 0.9, 0.22 + pull * 0.15, 0); r.elbow(i, 0.25 + pull * 1.5); r.grip(i, 1); const th = i ? thighR : thighL; r.set(th, -0.35 - b * 0.4 + sw * (i ? 2 : -1), 0, (i ? -1 : 1) * 0.06); r.set(th + 1, 0.45 - b * 0.2); r.set(th + 2, 0.35); } }
  private swimming(dt: number) {
    const previous = this.phase;
    const r = this.r, q = r.q, H = r.hip, s = Math.hypot(this.vx, this.vz);
    const k = (this.sg += (sat((s - .5) / .7) - this.sg) * damp(3.5, dt));
    const f = smooth(1.5, 2.6, s), c = clip('crawl'), b = clip('peito'), kk = r.d.hipY / REF.hip;
    this.phase = fr(this.phase + dt * lerp(.42, lerp(.5, .42 + s * .09, f), k));
    const p = this.phase;
    lay(b, p * b.n, 1, q, H);
    if (f > 0) lay(c, p * c.n, f * k, q, H);
    H[0] *= kk * k;
    H[2] *= kk * k;
    // A tall swimmer settles deeper at rest. The water supports the
    // shoulders, and the head follows a slower cycle than the legs.
    const flotation = .068 - .9 * (r.d.h - .96) + .026 * Math.sin(p * TAU) + .007 * Math.sin(this.t * 4.2);
    H[1] = lerp(flotation, H[1] * kk + .05, k);
    r.add(head, -.35 * k, 0, 0);
    r.add(hips, -this.swim * .4 * k, 0, 0);
    if (k < 1) this.overlay(1 - k, ALLB, () => {
      const t = this.t, roll = .036 * Math.sin(t * 2.08);
      r.set(hips, .16, .05 * Math.sin(t * 1.3), roll);
      r.set(spine, .06, 0, -.44 * roll);
      r.set(chest, .04, .06 * Math.sin(t * 1.3 + 1), -.39 * roll);
      r.set(neck, -.06);
      r.set(head, -.1, 0, -.17 * roll);
      for (let i = 0; i < 2; i++) {
        const a = t * 2.5 + i * .5, sd = i ? -1 : 1;
        const g = t * 4.2 + .19 * Math.sin(t * .73) + i * Math.PI, th = i ? thighR : thighL;
        r.set(i ? clavR : clavL, .025 * Math.sin(2 * a));
        r.arm(i, .54 + .1 * Math.sin(a * 2), .89 + .19 * Math.cos(a), .16 * Math.sin(a));
        r.elbow(i, .85 + .25 * Math.sin(a));
        r.set(i ? handR : handL, 0, 0, sd * .2 * Math.sin(a));
        // Counter-rotating kicks sweep outwards, then fold at the knee.
        r.set(th, -.74 + .32 * Math.sin(g), -sd * (.23 + .16 * Math.cos(g - .34)),
          sd * (.255 + .145 * Math.sin(g - .54)));
        r.set(th + 1, 1.11 + .39 * Math.cos(g));
        r.set(th + 2, .31 + .19 * Math.cos(g + .5), sd * (.13 - .17 * Math.sin(g)));
      }
    });
    for (let i = 0; i < 2; i++) r.grip(i, .08);
    // In the recordings the fingers sweep down in front at 4% and 53% of crawl,
    // or together at 67% of breaststroke. Use the phase actually sampled, including wrap.
    if (k < 0.25 || s <= 0.6) { this.together = false; return; }
    const advance = fr(p - previous), crawl = f * k > 0.55;
    if (crawl && fr(p - 0.04) < advance) return 0;
    // Commit to one pull at 53% so slowing down mid-stroke cannot sound it twice.
    if (fr(p - 0.53) < advance) {
      this.together = !crawl;
      if (crawl) return 1;
    }
    if (this.together && fr(p - 0.67) < advance) { this.together = false; return -1; }
  }

  // ---- vehicles
  private iq = new Float32Array(NB * 4);
  /** ankles on their way in: place, heading, pitch, and how far the knee turns outwards */
  private iF = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]];
  private iH: { w: number; p: number[]; pole: number[]; a: number[]; u: number[]; g: number }[] = [0, 1].map(() => ({ w: 0, p: [0, 0, 0], pole: [0, 0, 0], a: [0, 0, 1], u: [0, 1, 0], g: 0.9 }));
  /** Stands beside the car, opens the door, steps in with the inner leg first, sits down and pulls the door shut. The trunk is that of a person sitting down. */
  private getIn() {
    const r = this.r, d = r.d, q = r.q, G = this.into!, t = G.t, sd = G.side, S = G.seat, H = d.h, moto = G.kind === 'moto', car = G.kind === 'porta', T = BOARD[G.kind], D = G.door, k = car ? 1 : T / 1.55, at = (a: number, b: number) => smooth(a * k, b * k, t), o = car ? 0 : -0.62; // cars without a door skip the first part
    const hx = D ? Math.abs(D.pivot[0]) : G.w - 0.08, hz = D ? D.pivot[2] : S[2] + 0.72, len = D?.length ?? 0.9, sill = D?.sill ?? S[1] - 0.22, sx = Math.abs(S[0]), gy = G.gy, c = clip(this.idle); lay(c, this.t * c.fps, 1, q, null);
    const sit = moto ? at(0.75, 1.3) : at(0.86 + o, 1.06 + o), f = clip('senta'); if (!moto) lay(f, (0.2 + 1.9 * sat((t / k - 0.92 - o) / 0.78)) * f.fps, sit, q, null, null, sd < 0); const fin = moto ? at(0.62, 1.4) : at(1.42 + o, 1.96 + o); if (fin > 0) { this.iq.set(q); r.clear(); const b = this.body; this.body = moto ? (G.garupa ? 'garupa' : 'moto') : 'volante'; this.riding(); this.body = b; for (let i = 0; i < NB * 4; i += 4) mixTo(this.iq, i, q, i, fin); }
    // the way of the hips: beside the door, in the opening, on the seat (car coordinates, left side)
    const st = d.hipY - 0.025, P0 = moto ? [sx + 0.46, gy + st, S[2] + 0.06] : [hx + 0.36, gy + st, hz - len - 0.07], P1 = moto ? [sx + 0.36, gy + st, S[2]] : [hx + 0.24, gy + st - 0.05, S[2] + 0.13], P2 = [sx, S[1] + 0.1 * H, S[2] + (moto ? 0.02 : 0)]; let x: number, y: number, z: number; if (moto) { const a = at(0.42, 1.12), u = Math.sin(Math.PI * a); x = lerp(P0[0], P2[0], a); y = lerp(P0[1], P2[1], a) + 0.13 * u; z = lerp(P0[2], P2[2], a) - 0.03 * u; } else { const a = at(0.40 + o, 0.96 + o), b = at(0.98 + o, 1.5 + o), e = at(1.02 + o, 1.6 + o); x = lerp(lerp(P0[0], P1[0], a), P2[0], b); y = lerp(lerp(P0[1], P1[1], a), P2[1], e); z = lerp(lerp(P0[2], P1[2], a), P2[2], b) - 0.05 * Math.sin(Math.PI * e); if (car) { /* half a step back while the door swings past */ const k = at(0.34, 0.5) * (1 - at(0.56, 0.86)); x += 0.08 * k; z -= 0.06 * k; } }
    if (car && D && this.ride.teto) {
      // Reach from outside the door and lower the head before crossing the sill.
      // The seat adjustment calculated by riding() must survive the hip path.
      const cross = at(.85, 1.10) * (1 - at(1.12, 1.52));
      // Step back further for a low door, within arm's reach of the handle.
      const back = .15 * smooth(.18, .55, gy + st + .79 * H - D.top);
      x += back * at(.04, .24) * (1 - at(.47, .75)) + .22 * cross;
      z -= .24 * cross;
      y -= .085 * cross;
      if (fin > 0) {
        const seated = at(1.42, 1.62);
        y = lerp(y, S[1] + d.off[1] + r.hip[1], seated);
        z = lerp(z, S[2] + d.off[2] + r.hip[2], seated);
      }
    }
    const face = moto ? lerp(-0.5, 0, at(0.2, 0.8)) : car ? lerp(lerp(-1.18, -0.4, at(0.42, 0.98)), 0, at(1.0, 1.55)) : lerp(-0.75, 0, at(0.4, 1.0)), duck = moto ? 0.35 * Math.sin(Math.PI * at(0.3, 1.2)) : Math.sin(Math.PI * at(0.92 + o, 1.72 + o)); r.hip[0] = (x * sd - S[0]) - d.off[0]; r.hip[1] = y - S[1] - d.off[1]; r.hip[2] = z - S[2] - d.off[2];
    r.add(hips, 0.16 * duck, 0, sd * (0.18 * duck)); { const a = (face * sd) / 2; tmp[0] = 0; tmp[1] = Math.sin(a); tmp[2] = 0; tmp[3] = Math.cos(a); qMul(q, 0, tmp, 0, q, 0); } const lean = car ? at(0.04, 0.26) * (1 - at(0.5, 0.8)) : 0, low = D ? clamp(gy + st + 0.46 * H - (D.pivot[1] + D.handle[1]) - 0.36, 0, 0.45) * lean : 0; r.hip[1] -= low * 0.32; r.add(hips, low * 0.75, 0, 0); r.add(spine, low * 0.5); r.add(chest, low * 0.35); r.add(head, -low * 0.5); r.add(spine, 0.12 * duck + 0.16 * lean, 0, sd * 0.10 * duck); r.add(chest, 0.10 * duck + 0.18 * lean, -sd * 0.12 * lean, sd * 0.12 * duck); r.add(neck, 0.16 * duck, 0, sd * 0.08 * duck); if (!moto) { /* eyes on the handle, then on the seat */ const w = 1 - at(1.5 + o, 1.9 + o); if (w > 0) this.overlay(w, [neck, head], () => { const g = 1 - at(0.6, 1); r.set(neck, 0.16 + 0.08 * duck, sd * 0.16 * g, 0); r.set(head, 0.2 + 0.1 * duck, sd * (0.22 * g - 0.12 * duck), sd * 0.06 * duck); }); }
    // feet: outer one first beside the sill, inner one straight into the car, then the outer one follows
    const c0 = Math.cos(face * sd), s0 = Math.sin(face * sd), fl = (this.ride.floor ?? Math.max(S[1] - 0.31, 0.16)) + d.ank * 0.95, dz = 0.58 * H + clamp(0.31 - S[1] + (this.ride.floor ?? S[1] - 0.31), 0, 0.2) * 0.75, spot = (side: number): number[] => { const a0 = moto ? -0.5 : car ? -1.18 : -0.75, cc = Math.cos(a0), ss = Math.sin(a0), l = side * 0.1 * H; return [P0[0] + l * cc, gy + d.ank, P0[2] - l * ss, a0]; }, arc = (F: number[], a: number[], b: number[], u: number, h: number, pit: number) => { F[0] = lerp(a[0], b[0], u); F[2] = lerp(a[2], b[2], u); const m = Math.max(a[1], b[1]) + h; F[1] = u < 0.5 ? lerp(a[1], m, Math.sin(Math.PI * u)) : lerp(b[1], m, Math.sin(Math.PI * u)); F[3] = lerp(a[3], b[3], u); F[4] = lerp(a[4] ?? 0, b[4] ?? 0, u) + pit * Math.sin(Math.PI * u); F[5] = 0; };
    const A = spot(1), I = spot(-1), out = this.iF[0], inn = this.iF[1];
    if (moto) {
      const pg = this.ride.pegs ?? [[0.24, S[1] - 0.5, S[2] + 0.2], [-0.24, S[1] - 0.5, S[2] + 0.2]], gl = [pg[0][0], pg[0][1] + d.ank * 0.9, pg[0][2] - 0.03, 0, 0.05], gr = [-pg[0][0], pg[0][1] + d.ank * 0.9, pg[0][2] - 0.03, 0, 0.05];
      const u = at(0.34, 1.12), over = [sx + 0.02, S[1] + 0.30, S[2] - 0.62, -0.2, 0.7];
      // Interpolate the three poses in one arc, keeping the knee out to avoid a flip over the saddle.
      for (let i = 0; i < 5; i++) inn[i] = (1 - u) * (1 - 2 * u) * (I[i] ?? 0) + 4 * u * (1 - u) * over[i] + u * (2 * u - 1) * gr[i];
      inn[5] = smooth(0.1, 0.7, 4 * u * (1 - u));
      arc(out, A, gl, at(1.12, 1.42), 0.04, 0.2);
    } else {
      const L1 = [hx + 0.36, gy + d.ank, S[2] + 0.30, -0.35], FO = [sx + 0.1, fl, S[2] + dz, 0.12, -0.45], FI = [sx - 0.1, fl, S[2] + dz + 0.03, -0.12, -0.45], up = Math.max(0.05, sill + 0.17 - Math.max(fl, gy + d.ank)); const a = at(0.44 + o, 0.72 + o), b = at(1.40 + o, 1.84 + o); if (b <= 0) arc(out, A, L1, a, 0.07, 0.35); else arc(out, L1, FO, b, up, 0.55); arc(inn, I, FI, at(0.80 + o, 1.36 + o), up, 0.5); }
    // hands: outer handle, top of the door, wheel, inner pull
    const hl = this.iH[0], hr = this.iH[1]; hl.w = hr.w = 0; if (car && D) {
      const a = G.open, ca = Math.cos(a), sa = Math.sin(a), on = (v: number[], e: number[]) => { e[0] = hx + v[0] * ca + -v[2] * sa; e[1] = D.pivot[1] + v[1]; e[2] = D.pivot[2] + v[0] * sa * 1 + v[2] * ca; }, w1 = at(0.06, 0.28) * (1 - at(0.74, 0.88)), w2 = at(0.86, 1.06) * (1 - at(1.34, 1.62)), w3 = at(1.6, 1.8) * (1 - at(2.1, 2.2)), ab = [Math.abs(D.handle[0]), D.handle[1], D.handle[2]], pl = [-Math.abs(D.pull[0]), D.pull[1], D.pull[2]];
      if (w1 > 0) { hl.w = w1; on(ab, hl.p); hl.p[0] += 0.03 * (1 - at(0.2, 0.32)); hl.a = [-ca * 0.75, 0.62, -sa * 0.75]; hl.u = [sa * -0.3, 0, 1]; hl.pole = [0.4, -1, 0.35]; hl.g = 0.3 + 0.62 * at(0.24, 0.34); } else if (w2 > 0) { hl.w = w2; on([0.0, D.top - D.pivot[1] - 0.06, -len * 0.62], hl.p); hl.a = [-ca * 0.5, -0.6, -sa * 0.5]; hl.u = [-sa * 0.4, 0.2, 0.9]; hl.pole = [0.9, -0.8, 0.1]; hl.g = 0.55; } else if (w3 > 0) { hl.w = w3; on(pl, hl.p); hl.a = [ca * 0.55, -0.2, 0.75]; hl.u = [0, 1, 0]; hl.pole = [0.6, -0.8, -0.3]; hl.g = 0.85; } }
    const wh = this.ride.steer; if (!moto && wh) { const w = at(1.02 + o, 1.3 + o) * (1 - at(1.96 + o, 2.18 + o)); if (w > 0) { const R = this.ride.helm?.[0] ?? 0.175; hr.w = w; hr.p[0] = Math.abs(wh[0]) - R * 0.95; hr.p[1] = wh[1] + 0.03; hr.p[2] = wh[2] + 0.01; hr.a = [0.42, 0.55, 0.75]; hr.u = [0.2, 0.9, -0.3]; hr.pole = [-0.8, -0.8, -0.2]; hr.g = 0.8; } }
    if (moto && this.ride.bars && !G.garupa) for (let i = 0; i < 2; i++) { const h = this.iH[i], b = this.ride.bars[0]; h.w = i ? at(0.42, 0.66) : at(0.12, 0.36); h.p = [(i ? -1 : 1) * Math.abs(b[0]), b[1], b[2]]; h.a = [i ? -0.44 : 0.44, -0.42, 0.79]; h.u = [i ? 0.87 : -0.87, 0.02, 0.49]; h.pole = [i ? -0.8 : 0.8, -0.35, -0.4]; h.g = 0.9; } void c0; void s0;
  }
  /** Legs the moment the movement began: place and rotation of the ankle, side of the knee. The stride that brought them here runs out from there. */
  private iP = [[0, 0, 0, 0, 0, 0, 1, 0, 0, 1], [0, 0, 0, 0, 0, 0, 1, 0, 0, 1]];
  private getInSolve(w: number) {
    const r = this.r, G = this.into!, S = G.seat, sd = G.side;
    for (let k = 0; k < 2; k++) {
      const F = this.iF[k], i = (k === 0) === (sd > 0) ? 0 : 1, up = i ? thighR : thighL, q = this.iP[i];
      const o = i ? -1 : 1, f = F[5];
      r.ik(up, lerp(q[0], F[0] * sd - S[0], w), lerp(q[1], F[1] - S[1], w), lerp(q[2], F[2] - S[2], w),
        lerp(q[7], lerp(o * 0.12 + Math.sin(F[3] * sd) * 0.8, o, f), w),
        lerp(q[8], lerp(0.25, 0.1, f), w), lerp(q[9], lerp(0.9, 0.3, f), w));
      qEuler(tmp, 0, F[4], F[3] * sd, 0);
      mixTo(q, 3, tmp, 0, w);
      for (let j = 0; j < 4; j++) r.W[(up + 2) * 4 + j] = tmp[j];
      r.bone(up + 3);
    }
    for (let k = 0; k < 2; k++) {
      const h = this.iH[k];
      if (h.w <= 0) continue;
      const i = (k === 0) === (sd > 0) ? 0 : 1, a = (i ? armR : armL) * 3;
      // The elbow comes round along with the hand.
      const e = (n: number) => lerp((r.P[a + 3 + n] - r.P[a + n]) * 4, h.pole[n] * (n ? 1 : sd), h.w);
      this.clutch(i, h.p[0] * sd - S[0], h.p[1] - S[1], h.p[2] - S[2], h.w, e(0), e(1), e(2),
        h.a[0] * sd, h.a[1], h.a[2], h.u[0] * sd, h.u[1], h.u[2], h.g);
    }
  }
  private up = 0; private down = 0;
  private riding() {
    const r = this.r, d = r.d, k = this.ride, b = this.body, moto = b === 'moto' || b === 'garupa', jet = b === 'jet', stand = b === 'leme', br = Math.sin(this.t * 1.7) * 0.012; if (stand) { this.vx = this.vz = 0; this.stand(0.016); return; } r.hip[0] = 0; r.hip[1] = -d.hipY + 0.1 * d.h; r.hip[2] = moto || jet ? 0.02 : 0;
    const bici = b === 'moto' && k.crank !== undefined, up = bici ? (this.up += ((k.push ?? 0) - this.up) * 0.12) : 0; const fw = moto ? (b === 'moto' ? (bici ? 0.30 + up * 0.42 : 0.55) : 0.12) + k.tilt * 0.25 : jet ? 0.32 : -0.16; const banco = (b === 'volante' || b === 'carona' || b === 'manche') && !!k.teto;
    // On a bench the seat and belt support the trunk through a corner.
    const sway = banco ? .13 * k.lean : k.lean;
    // Steering is measured in wheel radians. The shoulders follow only the
    // visible wheel's range, even while manoeuvring at full steering lock.
    const turn = b === 'carona' ? 0 : banco ? clamp(k.turn, -1.1, 1.1) : k.turn;
    r.set(hips, fw * 0.5 - (moto || jet ? 0 : 0.06), 0, sway * 0.35); r.set(spine, fw * 0.35 + br, 0, sway * 0.3); r.set(chest, fw * 0.25 + 0.05, turn * 0.06, 0); r.set(neck, -fw * 0.55 - (moto ? 0 : -0.1), 0, -sway * 0.3); r.set(head, -fw * 0.4, turn * 0.25, -sway * 0.3); if (bici) { const s = Math.sin(k.crank!), w = 0.35 + up; r.hip[0] = -s * 0.016 * w; r.hip[1] += up * 0.17 + 0.006 * Math.cos(2 * k.crank!) * w; r.hip[2] += up * 0.24; const F = (this.down += ((k.foot ?? 0) - this.down) * 0.14); r.hip[0] += 0.05 * F; r.hip[1] -= 0.07 * F; r.hip[2] += 0.10 * F; r.add(hips, 0, s * 0.05 * w, s * 0.055 * w); r.add(chest, 0, -s * 0.05 * w, -s * 0.05 * w); }
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, th = i ? thighR : thighL; if (moto || jet) { r.set(th, -1.3, 0, s * 0.42); r.set(th + 1, 1.75); r.set(th + 2, 0); } else { r.set(th, -1.42 + (i ? -0.04 : 0.03), 0, s * 0.1); r.set(th + 1, 1.15); r.set(th + 2, -0.1); } r.arm(i, 0.55, 0.2, 0); r.elbow(i, 1.1); r.grip(i, 0.75); if (b === 'carona' || b === 'garupa') { r.arm(i, b === 'garupa' ? 0.7 : 0.45, 0.1, -0.2); r.elbow(i, b === 'garupa' ? 1.15 : 0.95); r.grip(i, 0.3); } }
    if (banco) this.acomoda();
  }

  private acomT: Teto | null = null; private acomS: number[] | null = null; private acom = 0;
  /** Makes themselves comfortable under a low roof: first the back leans against the seat, then they slide down a little, and only then the head goes down and to the middle of the car. As much as it takes, found out once for each seat. */
  private acomoda() {
    const k = this.ride, T = k.teto!, r = this.r; const novo = this.acomT !== T || this.acomS !== k.seat; if (novo) { this.acomT = T; this.acomS = k.seat; this.acom = 0; } const lean = Math.max(0, (k.encosto ?? 17) - 12) / 57.3, q = novo ? new Float32Array(r.q) : null, h = novo ? [...r.hip] : null;
    for (;;) { const u = this.acom / 24, sink = 0.075 * sat(u * 2.4), rec = lean + 0.17 * sat(u * 1.8), nod = 0.8 * sat((u - 0.3) / 0.7), roll = 0.26 * sat((u - 0.4) / 0.6) * Math.sign(k.seat[0]); r.hip[1] -= sink; r.hip[2] += sink * 0.7 + 0.05 * sat(u * 1.8); r.add(hips, -rec * 0.55); r.add(spine, -rec * 0.45); r.add(neck, rec * 0.5 + nod * 0.55, 0, roll * 0.5); r.add(head, rec * 0.4 + nod * 0.45, 0, roll * 0.5); if (!novo || this.acom >= 24) return; r.fk(); if (!this.excess(T, k.seat)) return; r.q.set(q!); for (let i = 0; i < 3; i++) r.hip[i] = h![i]; this.acom++; }
  }
  /** The stored fit is for resting in the seat. Check the final pose after
   * steering, looking sideways and blending, before the hands reach the wheel. */
  private clearRoof(teto: Teto) {
    const { seat } = this.ride, b = this.body;
    if (b !== 'volante' && b !== 'carona' && b !== 'manche' && b !== 'entra') return;
    const door = b === 'entra' ? this.into?.door : undefined;
    const extra = this.excess(teto, seat, door);
    if (extra > 0) {
      // Translate the whole skeleton without stretching the neck. IK then
      // anchors hands and feet relative to the car, not relative to the hips.
      this.r.hip[1] -= extra;
      this.r.fk();
    }
  }
  /** Minimum drop to fit every sampled point on the crown and hair. */
  private excess(T: Teto, s: number[], door?: DoorData | null): number {
    const r = this.r, o = head * 3;
    let drop = 0;
    for (const c of r.d.casco) {
      qRot(va, 0, r.W, head * 4, c[0], c[1], c[2]);
      const side = Math.abs(s[0] + r.P[o] + va[0]), x = side / .08;
      const y = s[1] + r.P[o + 1] + va[1], z = (s[2] + r.P[o + 2] + va[2] - T.z) / .08;
      const i = clamp(Math.floor(z), 0, T.h.length - 2), j = clamp(Math.floor(x), 0, T.h[0].length - 2);
      const f = sat(z - i), g = sat(x - j);
      const a = lerp(T.h[i][j], T.h[i + 1][j], f), b = lerp(T.h[i][j + 1], T.h[i + 1][j + 1], f);
      let roof = lerp(a, b, g), weight = 1;
      if (door) {
        // The outer columns include the closed glass. With the door open
        // the head passes under the lintel, then rises outside the frame.
        const edge = Math.abs(door.pivot[0]);
        roof = lerp(roof, Math.max(roof, door.top - .075), smooth(.09, .18, side - Math.abs(s[0])));
        weight = 1 - smooth(edge + .01, edge + .16, side);
      }
      drop = Math.max(drop, (y - roof + .016) * weight);
    }
    return drop;
  }

  // ---- gestures that loop
  private overlay(w: number, bones: number[], f: () => void) { if (w <= 0) return; const q = this.r.q; for (const b of bones) for (let i = 0; i < 4; i++) sv[b * 4 + i] = q[b * 4 + i]; f(); if (w < 1) for (const b of bones) mixTo(sv, b * 4, q, b * 4, w); }
  private gesture(w: number) {
    const r = this.r, t = this.t + this.wob, L = this.loop; this.overlay(w, UPPER, () => {
      switch (L) {
        case 'bracos': r.arm(0, 0.72, 0.02, 0.75); r.elbow(0, 1.95); r.arm(1, 0.62, 0.02, 0.8); r.elbow(1, 1.9); r.grip(0, 0.4); r.grip(1, 0.4); break;
        case 'cintura': for (let i = 0; i < 2; i++) { r.arm(i, -0.28, 0.72, 0.2); r.elbow(i, 1.55); r.grip(i, 0.6); } break;
        case 'maos': for (let i = 0; i < 2; i++) { r.arm(i, 1.35, 1.15, 0); r.elbow(i, 1.35); qAxis(r.q, (i ? armR : armL) * 4, 0, 0, 1, (i ? -1 : 1) * 1.25); qAxis(r.q, (i ? foreR : foreL) * 4, 0, 0, 1, (i ? -1 : 1) * 1.15); r.grip(i, 0); } r.set(head, 0.12, 0, 0); break;
        case 'medo': r.set(spine, 0.3); r.set(chest, 0.25); r.set(head, 0.35 + 0.02 * Math.sin(t * 19), 0, 0); for (let i = 0; i < 2; i++) { r.arm(i, 2.2, 0.35, 0.3); r.elbow(i, 2.25 + 0.04 * Math.sin(t * 17 + i)); r.grip(i, 0.4); } break;
        case 'amarrado': for (let i = 0; i < 2; i++) { r.arm(i, -0.55, 0.1, -0.2); r.elbow(i, 0.5); r.grip(i, 0.8); } r.set(head, 0.2); break;
        case 'encostado': r.set(chest, -0.02); r.arm(0, 0.72, 0.02, 0.75); r.elbow(0, 1.95); r.arm(1, 0.62, 0.02, 0.8); r.elbow(1, 1.9); break;
        case 'sentado': for (let i = 0; i < 2; i++) { r.arm(i, 0.35, 0.12); r.elbow(i, 0.85); r.grip(i, this.assento?.barra ? 0.72 : 0.16); } break;
        case 'deitado': for (let i = 0; i < 2; i++) { r.arm(i, 0.1, i ? 0.35 : 2.4); r.elbow(i, i ? 0.25 : 1.7); r.grip(i, 0.2); } break;
      }
    });
    if (L === 'sentado') this.senta(w, t);
    if (L === 'deitado') { this.legs = false; r.hip[1] = -r.d.hipY + 0.13; r.set(hips, -Math.PI / 2 + 0.02, 0, 0); r.set(spine, 0); r.set(chest, 0.04); r.set(head, 0.25, 0.3 * Math.sin(this.wob), 0); r.set(thighL, -0.05, 0, 0.06); r.set(shinL, 0.05); r.set(thighR, -0.75, 0, -0.05); r.set(shinR, 1.35); r.set(footL, 0.5); r.set(footR, 0.15); }
    if (L === 'medo' && this.crouch < 0.5) this.crouch = 0.8;
  }

  /** Sits upright: the pelvis on the cushion, the back against its rest, thighs level, feet flat on the floor or hanging. The feet are not pinned to the ground, so that a seat may move. */
  private senta(w: number, t: number) {
    const r = this.r, d = r.d, A = this.assento ?? BANCO, k = A.tras, u = this.wob, alto = A.y + 0.098 * d.h, Y = alto + d.thighY - d.hipY, o = d.off, rumo = (b: number) => Math.atan2(o[b * 3 + 2], -o[b * 3 + 1]);
    r.hip[0] = lerp(r.hip[0], 0, w); r.hip[1] = lerp(r.hip[1], alto - d.hipY, w); r.hip[2] = lerp(r.hip[2], A.z, w);
    this.overlay(w, SENTA, () => {
      r.set(hips, -k, 0, 0); r.set(spine, 0.02 + 0.007 * Math.sin(t * 1.6), 0.03 * Math.sin(t * 0.31), 0); r.set(chest, 0.05 + 0.014 * Math.sin(t * 1.6 + 0.5), 0.05 * Math.sin(t * 0.37 + 1), 0); r.set(neck, k * 0.35); r.set(head, k * 0.4 + 0.03 * Math.sin(t * 0.7), 0.16 * Math.sin(t * 0.43 + 2) * Math.sin(t * 0.17), 0);
      for (let i = 0; i < 2; i++) {
        const b = i ? thighR : thighL, s = i ? -1 : 1, q = A.ar ? 0.3 + 0.13 * Math.sin(t * 1.15 + i * 1.7) : 0.05 + 0.13 * Math.sin(u * 3.7 + i * 2.3), a = A.ar ? 1.47 : Math.acos(clamp((Y - d.ank - d.L2 * Math.cos(q)) / d.L1, -0.3, 0.55)), coxa = -a + rumo(b + 1), perna = -q + rumo(b + 2);
        r.set(b, coxa + k, 0, s * ((d.female ? 0.035 : 0.11) + 0.02 * Math.sin(u * 5 + i))); r.set(b + 1, perna - coxa); r.set(b + 2, (A.ar ? 0.32 : 0) - perna); r.set(b + 3, 0);
      }
    });
    if (w > 0.5) { this.legs = false; for (const p of this.pins) { p.on = false; p.ox = p.oz = p.oy = 0; } }
  }

  // ---- single actions
  private action(mv: number) {
    const a = this.act; if (!a) return; const D = ACTS[a], r = this.r, at = this.at, u = sat(at / D.d), fi = D.in ?? 0.1, fo = D.out ?? 0.2, env = (fi > 0 ? smooth(0, fi, at) : 1) * (1 - smooth(D.d - fo, D.d, at));
    if (D.c) {
      const c = clip(D.c), A = D.a ?? 0, E = D.b ?? (c.n - 1) / c.fps, f = (A + (E - A) * u) * c.fps, w = D.up ? 0 : D.all ? env : env * (1 - mv), M = !!D.mirror; lay(c, f, env, r.q, null, TOP, M); if (w <= 0) return; lay(c, f, w, r.q, null, LOW, M); const kk = r.d.hipY / REF.hip; shift(c, f, bh, M); for (let i = 0; i < 3; i++) r.hip[i] += (bh[i] * kk - r.hip[i]) * w; if (w > 0.5) { if (D.free) this.legs = false; else for (let i = 0; i < 2; i++) this.con[i] = planted(c, f, i, M); this.warp = 1; } if (a.startsWith('soco')) for (let i = 0; i < 2; i++) r.grip(i, 1); return;
    }
    this.overlay(a === 'dano' ? 1 : a === 'atira' ? 0 : env, UPPER, () => {
      switch (a) {
        case 'recarrega': { const k = Math.sin(Math.PI * smooth(0.15, 0.6, u)); r.set(head, 0.25 * k); r.arm(1, 0.75, 0.15, 0.3); r.elbow(1, 1.35); r.arm(0, 0.75 - 0.75 * k, 0.12, 0.35 * (1 - k)); r.elbow(0, 1.5 - 0.7 * k); r.grip(0, 0.8); r.grip(1, 1); break; }
        case 'entrega': { const k = Math.sin(Math.PI * smooth(0, 1, u)); r.add(spine, 0.12 * k); r.add(chest, 0.1 * k); r.add(head, 0.12 * k); r.arm(1, 1.15 * k, 0.12, 0.1); r.elbow(1, 0.55); r.set(handR, 0, 0, 0); r.arm(0, 0.95 * k, 0.1, 0.3 * k); r.elbow(0, 0.75); r.set(handL, 0, 0, 0); r.grip(0, 0.3); r.grip(1, 0.5); break; }
        case 'dano': { const k = Math.exp(-u * 4) * smooth(0, 0.1, u + 0.05); r.add(spine, 0.35 * this.hurt[1] * k, 0, -0.35 * this.hurt[0] * k); r.add(chest, 0.45 * this.hurt[1] * k, 0.2 * k, -0.4 * this.hurt[0] * k); r.add(head, 0.4 * this.hurt[1] * k, 0, -0.3 * this.hurt[0] * k); break; }
        case 'aponta': r.add(chest, 0, 0.12); r.set(clavR, 0); r.arm(1, 1.45, 0.1, 0); r.elbow(1, 0.1); r.set(handR, 0); r.grip(1, 0.95, 0, 0.8); break;
        case 'empurra': { const k = smooth(0.1, 0.4, u) * (1 - smooth(0.6, 1, u)); r.set(chest, 0.2 * k); for (let q = 0; q < 2; q++) { r.arm(q, 1.3, 0.12, 0.2); r.elbow(q, 1.6 - 1.4 * k); r.grip(q, 0.1); } break; }
        case 'porta': { const k = Math.sin(Math.PI * u); r.arm(0, 0.9 * k, 0.3, 0); r.elbow(0, 0.7); r.grip(0, 0.7); break; }
        case 'sim': r.add(head, 0.22 * Math.max(0, Math.sin(u * 12))); break; case 'nao': r.add(head, 0, 0.35 * Math.sin(u * 13)); break;
      }
    }); if (a === 'come') r.add(jaw, 0.1 * Math.max(0, Math.sin(u * 46)));
  }

  /** A bent elbow keeps the wrist below the surface. The palm feathers at
   * each end of the figure eight before pushing water the other way. */
  private scull(weight: number) {
    const w = weight * (1 - smooth(.06, .86, this.sg));
    if (w < .001) return;
    const span = (this.r.d.A1 + this.r.d.A2) * 2;
    for (let i = 0; i < 2; i++) {
      const a = this.t * 2.5 + .14 * Math.sin(this.t * .69) + i * .53;
      const sd = i ? -1 : 1, c = Math.cos(a), s = Math.sin(a);
      const x = sd * span * (.414 + .124 * c);
      const y = 1.303 + .038 * Math.sin(2 * a + .48) + .014 * c;
      const z = span * (.361 - .076 * c + .035 * Math.sin(2 * a));
      this.reach(i, x, y, z, w, sd * .84, -.62, -.73,
        sd * (.21 + .49 * c), -.17 + .12 * Math.sin(2 * a), 1, -sd, .46 * s, -.08);
    }
  }

  /** Inverse kinematics after the forward pass: feet, then hands on weapons, phones, wheels. */
  private solve(dt: number) {
    if (this.body === 'nado' && this.detalhe) this.scull(this.blend);
    const r = this.r, P = r.P, w = this.blend, b = this.body; if (this.far) return; if (this.legs) this.feet(dt); else for (const p of this.pins) { p.on = false; p.ox = p.oz = p.oy = p.y = 0; } if (b === 'degrau') { this.hang(w); return; } if (b === 'entra') { this.getInSolve(w); return; } if (b === 'volante' || b === 'manche' || b === 'moto' || b === 'jet' || b === 'leme' || b === 'carona' || b === 'garupa') { this.drive(w); return; }
    if (this.loop && !this.act && b === 'pe') this.posed(this.gw); if (this.palmaW > 0.01 && b === 'pe') { this.aplaude(this.palmaW); return; } const h = this.hold, k = this.hw * (b === 'pe' || b === 'ar' ? 1 : w); /* on foot the hands keep what they hold while the body changes its stance */ if (!h || (this.act && this.act !== 'atira' && this.act !== 'dano' && this.act !== 'recarrega') || b === 'escala' || b === 'nado') return; const A = this.aim, cx = (P[armL * 3] + P[armR * 3]) / 2, cy = (P[armL * 3 + 1] + P[armR * 3 + 1]) / 2, cz = (P[armL * 3 + 2] + P[armR * 3 + 2]) / 2, a = this.aimW, rx = A[2], rz = -A[0], rl = Math.hypot(rx, rz) || 1, lx = rx / rl, lz = rz / rl, kick = this.recoil;
    // (lx, lz) points to the left of the aiming direction
    const at = (f: number, l: number, u: number): [number, number, number] => [cx + A[0] * f + lx * l, cy + A[1] * f + u, cz + A[2] * f + lz * l], sw = Math.sin(this.t * 1.6) * 0.004;
    if (h === 'pistola' || h === 'sinal') { if (a > 0) { const [x, y, z] = at(0.5 - kick * 0.09, -0.03, 0.05 + sw + kick * 0.03); this.reach(1, x, y, z, a * k, -lx * 0.5, -1, -lz * 0.5, A[0], A[1] + kick * 0.35, A[2], 0, 1, 0); const [u, v, q] = at(0.47 - kick * 0.09, 0.035, 0.015 + sw + kick * 0.03); this.reach(0, u, v, q, a * k, lx * 0.7, -1, lz * 0.7, A[0] - lx * 0.55, A[1] + 0.25, A[2] - lz * 0.55, 0, 1, 0); } r.grip(1, 0.95, 0.5); r.tail(handR + 1, 3); }
    else if (h === 'fuzil') {
      const g = 0.23 + this.coronha - kick * 0.05, lo = 1 - a, [x, y, z] = at(g, -0.12, -0.06 + sw), dx = lerp(A[0], lx * 0.62 + A[0] * 0.3, lo), dy = lerp(A[1], -0.55, lo), dz = lerp(A[2], lz * 0.62 + A[2] * 0.3, lo), dl = Math.hypot(dx, dy, dz); const X = lerp(x, cx - lx * 0.13 + A[0] * 0.16, lo), Y = lerp(y, cy - 0.27, lo), Z = lerp(z, cz - lz * 0.13 + A[2] * 0.16, lo); this.reach(1, X, Y, Z, k, -lx * 0.9 - A[0] * 0.3, -0.8, -lz * 0.9 - A[2] * 0.3, dx / dl, dy / dl + kick * 0.12, dz / dl, 0, 1, 0);
      this.segura(k); r.grip(1, 0.9, 0.45); r.tail(handR + 1, 3); r.tail(handL + 1, 3);
    } else if (h === 'celular') { this.reach(1, cx - 0.055, cy - 0.17, cz + 0.3, k, -0.7, -1, -0.15, 0.26, 0.76, 0.6, -0.95, 0.24, 0.1); this.r.grip(1, 0.42); r.tail(handR + 1, 3); }
    else if (h === 'ligar') this.fone(k);
    else if (h === 'filmar') { this.reach(1, cx - 0.045, cy + 0.06, cz + 0.4, k, -0.8, -1, 0, 0.1, 1, 0.06, -1, 0.1, 0); this.reach(0, cx + 0.06, cy - 0.07, cz + 0.36, k, 0.8, -1, 0, -0.35, 0.9, 0.12, 0.93, 0.35, 0); r.grip(1, 0.5); r.grip(0, 0.45); r.tail(handR + 1, 3); r.tail(handL + 1, 3); }
    else if (h === 'caixa') { this.reach(1, cx - 0.2, cy - 0.34, cz + 0.32, k, -0.8, -0.6, -0.5, 0.3, 0.1, 0.9, 0, 1, 0); this.reach(0, cx + 0.2, cy - 0.34, cz + 0.32, k, 0.8, -0.6, -0.5, -0.3, 0.1, 0.9, 0, 1, 0); }
    else if (h === 'carrinho') { /* both hands on the bar of a trolley */ for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.reach(i, s * 0.21, 1.035, 0.47, k, s * 0.8, -1, -0.25, 0, -0.28, 1, -s, 0.12, 0); r.grip(i, 0.72); r.tail((i ? handR : handL) + 1, 3); } }
    else if (h === 'lanterna') this.reach(1, cx - 0.14 + A[0] * 0.3, cy - 0.12, cz + A[2] * 0.34, k, -0.7, -1, -0.3, A[0], A[1], A[2], 0, 1, 0);
    else if (h === 'taco') { r.grip(1, 1); r.tail(handR + 1, 3); }
    else if (h === 'joga') { if (a > 0) { const [x, y, z] = at(-0.2, -0.3, 0.17 + sw); this.reach(1, x, y, z, a * k, -lx * 0.9 - A[0] * 0.3, -0.5, -lz * 0.9 - A[2] * 0.3, -A[0] * 0.55, 0.85, -A[2] * 0.55, lx, 0.1, lz); const [u, v, q] = at(0.45, 0.1, 0.02 + sw); this.reach(0, u, v, q, a * k, lx * 0.6, -1, lz * 0.6, A[0], A[1] + 0.12, A[2], 0, 1, 0); r.tail(handL + 1, 3); } r.grip(1, 0.78, 0.6); r.tail(handR + 1, 3); }
    else if (h === 'pipa') { /* the reel rests at the belly; the other hand holds the line towards the kite and tugs at it */ const Lk = this.look ?? [0, 2.4, 2], ex = Lk[0], ey = Lk[1] - cy, ez = Lk[2], el = Math.hypot(ex, ey, ez) || 1, f = [ex / el, Math.max(0.1, ey / el), Math.max(0.25, ez / el)], q = this.puxao, r0 = 0.43 - 0.2 * q; this.reach(1, cx - 0.12, cy - 0.31, cz + 0.27, k, -0.9, -0.5, -0.5, 0.75, 0.05, 0.66, 0.1, 1, 0); this.reach(0, cx + 0.05 + f[0] * r0, cy - 0.17 - 0.1 * q + f[1] * r0 * 0.8, cz + 0.12 + f[2] * r0, k, 0.8, -1, -0.1, f[0] * 0.5 - 0.35, 0.72, f[2] * 0.6 + 0.2, -0.5, 0.55, 0.65); r.grip(1, 0.95, 0.6); r.grip(0, 0.94, 0.95); r.tail(handR + 1, 3); r.tail(handL + 1, 3); }
    else if (h === 'copo' && this.copo) this.brinda(k, cx, cy, cz);
    else if (h === 'sombrinha') { /* the small umbrella of the frevo leaps and leans with the steps */ const t = this.t * 5.4 + this.phase * 6, s = Math.sin(t), c = Math.cos(t * 0.5); this.reach(1, cx - 0.25 + 0.07 * c, cy + 0.39 + 0.06 * Math.abs(s), cz + 0.2 + 0.05 * s, k, -1, -0.3, -0.35, 0.35, 0.15, 0.92, 0.3 * c, 1, 0.24 * s); r.grip(1, 0.95, 0.6); r.tail(handR + 1, 3); }
    else if (h === 'escada') { const q = this.grab[1]; this.clutch(1, q[0], q[1], q[2], k, -0.9, -0.55, -0.35, 0.25, -0.95, 0.1, 0, 0.1, 1, 0.9); }
    else if (h === 'trilhos') for (let i = 0; i < 2; i++) { const q = this.grab[i], sd = i ? -1 : 1; this.clutch(i, q[0], q[1], q[2], k, sd * 0.8, -1, -0.2, -sd * 0.35, 0.1, 0.93, 0, 1, 0.05, 0.92); }
  }
  /** A sip every now and then: the clock, and the head that goes with it. */
  private sorve(dt: number) {
    if (this.hold !== 'copo' || !this.copo) { this.gole = 0; return; } if ((this.goleT += dt) > GOLE) this.goleT = -5 - Math.random() * 11; const t = this.goleT, g = (this.gole = smooth(0, 0.75, t) * (1 - smooth(GOLE - 0.8, GOLE, t))); if (g <= 0) return; /* nobody drinks over the shoulder: the head comes back to the front */ for (const [b, w] of [[chest, 0.5 * g], [neck, 0.85 * g], [head, 0.85 * g]]) { const q = this.r.q, i = b * 4, s = q[i + 3] < 0 ? -1 : 1, x = q[i] * (1 - w), y = q[i + 1] * (1 - w), z = q[i + 2] * (1 - w), c = q[i + 3] * (1 - w) + s * w, l = 1 / Math.hypot(x, y, z, c); q[i] = x * l; q[i + 1] = y * l; q[i + 2] = z * l; q[i + 3] = c * l; } const e = this.copo.canudo ? 0.05 : -0.13 - 0.13 * smooth(0.7, GOLE - 0.8, t); this.r.add(neck, e * 0.6 * g); this.r.add(head, e * g);
  }
  /** Cup or can: held before the body or standing on the table, and up to the lips for a sip. */
  private brinda(k: number, cx: number, cy: number, cz: number) {
    const r = this.r, P = r.P, C = this.copo!, g = this.gole, s = this.t * 1.3 + this.wob, F = [0, 0, 0]; qRot(F, 0, r.W, head * 4, 0, 0, 1); const fl = Math.hypot(F[0], F[2]) || 1, fx = F[0] / fl, fz = F[2] / fl; // the way the face looks
    const tip = g > 0 ? lerp(C.tomba[0], C.tomba[1], smooth(0.7, GOLE - 0.8, this.goleT)) : 0, U = [-fx * Math.sin(tip), Math.cos(tip), -fz * Math.sin(tip)], A = [0.42 * fz + 0.91 * fx, 0.08, -0.42 * fx + 0.91 * fz]; let q = A[0] * U[0] + A[1] * U[1] + A[2] * U[2]; for (let i = 0; i < 3; i++) A[i] -= U[i] * q; q = Math.hypot(A[0], A[1], A[2]); for (let i = 0; i < 3; i++) A[i] /= q;
    const N = [U[1] * A[2] - U[2] * A[1], U[2] * A[0] - U[0] * A[2], U[0] * A[1] - U[1] * A[0]], b = r.d.boca, M = [0, 0, 0], W = [0, 0, 0]; qRot(M, 0, r.W, head * 4, 0, b[0], C.canudo ? b[1] - 0.005 : b[1] + 0.35 * (b[2] - b[1])); for (let i = 0; i < 3; i++) M[i] += P[head * 3 + i]; // between the lips; from there back to the wrist
    if (C.canudo) { const u = Math.cos(C.gira), v = Math.sin(C.gira), [x, y, z] = C.canudo; for (let i = 0; i < 3; i++) W[i] = M[i] + (A[i] * u + N[i] * v) * x - U[i] * y - (N[i] * u - A[i] * v) * z; } else { const [y, z] = C.borda!, V = [-fx * Math.cos(tip), -Math.sin(tip), -fz * Math.cos(tip)]; for (let i = 0; i < 3; i++) W[i] = M[i] - U[i] * y - V[i] * z; } for (let i = 0; i < 3; i++) W[i] += U[i] * C.meio - A[i] * 0.07 - N[i] * C.longe;
    const m = this.mesa, X = m ? P[hips * 3] - 0.15 : cx - 0.13 + Math.sin(s) * 0.006, Y = m ? m + C.meio + 0.004 : cy - 0.25 + Math.sin(s * 0.7) * 0.006, Z = m ? P[hips * 3 + 2] + 0.45 : cz + 0.235;
    this.reach(1, lerp(X, W[0], g), lerp(Y, W[1], g), lerp(Z, W[2], g), k, -0.8, -0.95, -0.1, lerp(0.34, A[0], g), lerp(0.04, A[1], g), lerp(0.94, A[2], g), lerp(0, U[0], g), lerp(1, U[1], g), lerp(0, U[2], g)); r.grip(1, 0.5 * k + 0.17, 0.46 * k + 0.17, 0.9); r.tail(handR + 1, 3);
  }
  /** The left palm lies under the fore-end of the weapon in the right hand, fingers around its far side. */
  private segura(k: number) {
    const r = this.r, W = r.W, H = handR * 4, o = handR * 3, D = [0, 0, 0], U = [0, 0, 0], L = [0, 0, 0], s = r.d.h; qRot(D, 0, W, H, -0.545, -0.839, 0); qRot(U, 0, W, H, 0, 0, 1); qRot(L, 0, W, H, 0.839, -0.545, 0); const F = [0, 0, 0], N = [0, 0, 0], T = [0, 0, 0], G = [0, 0, 0]; for (let i = 0; i < 3; i++) { F[i] = D[i] * 0.8 - L[i] * 0.52 + U[i] * 0.16; N[i] = U[i] * 0.94 - L[i] * 0.3; G[i] = r.P[o + i] + (D[i] * (0.07 + this.apoio) + L[i] * 0.03 + U[i] * (this.alto - 0.008)) * s; }
    const f = Math.hypot(F[0], F[1], F[2]); let q = 0; for (let i = 0; i < 3; i++) { F[i] /= f; q += F[i] * N[i]; } for (let i = 0; i < 3; i++) N[i] -= F[i] * q; const n = Math.hypot(N[0], N[1], N[2]); for (let i = 0; i < 3; i++) N[i] /= n; T[0] = N[1] * F[2] - N[2] * F[1]; T[1] = N[2] * F[0] - N[0] * F[2]; T[2] = N[0] * F[1] - N[1] * F[0];
    this.reach(0, G[0] - (F[0] * 0.082 + N[0] * 0.03) * s, G[1] - (F[1] * 0.082 + N[1] * 0.03) * s, G[2] - (F[2] * 0.082 + N[2] * 0.03) * s, k, L[0] * 0.8 - U[0], L[1] * 0.8 - U[1], L[2] * 0.8 - U[2], F[0], F[1], F[2], T[0], T[1], T[2]); r.grip(0, 0.62); for (let i = 0; i < 3; i++) this.alvoE[i] = G[i] - (F[i] * 0.082 + N[i] * 0.03) * s;
  }
  /** where the left wrist should be, so that a test can tell whether it gets there */ alvoE = [0, 0, 0];
  /** The phone lies against the cheek: loudspeaker on the ear, microphone by the mouth, palm towards the face, thumb behind, elbow down in front of the ribs. */
  private fone(k: number) {
    const r = this.r, W = r.W, H = head * 4, o = head * 3, s = r.d.h;
    const w = va, a = vb, u = vc, e = tmp;
    // Keep the elbow below the wrist as the torso twists. The other hand is
    // still free to gesture and the loudspeaker remains on the ear.
    qRot(e, 0, W, chest * 4, -.26, -1.28, .72);
    qRot(w, 0, W, H, -.108 * s, -.052 * s, .069 * s);
    qRot(a, 0, W, H, -.2, .87, -.45);
    qRot(u, 0, W, H, 0, -.46, -.89);
    this.reach(1, r.P[o] + w[0], r.P[o + 1] + w[1], r.P[o + 2] + w[2], k, e[0], e[1], e[2], a[0], a[1], a[2], u[0], u[1], u[2]);
    r.grip(1, .42); r.tail(handR + 1, 3);
  }
  /** A hand never jumps: when it takes up something else, it travels there from where it was last seen. */
  private flow(dt: number) {
    if (this.far) { this.hk = ''; return; } const r = this.r, P = r.P, W = r.W, k = this.hold === 'ligar' ? this.body + '|ligar' : this.body + '|' + this.hold + '|' + (this.gw > 0 || this.hold ? this.loop : '') + '|' + this.nova; if (k !== this.hk) { const [b, h] = this.hk.split('|'), same = b === this.body; this.hk = k; this.ht = same ? 0 : 9; this.hd = this.hold === 'pistola' || this.hold === 'fuzil' || this.hold === 'sinal' || this.aiming ? 0.17 : this.hold === 'ligar' || h === 'ligar' ? 0.55 : 0.4; if (same) for (let i = 0; i < 2; i++) this.hs[i].set(this.hl[i]); }
    const go = this.ht < this.hd; if (go) { this.ht += dt; const w0 = smooth(0, 1, this.ht / this.hd); for (let i = 0; i < 2; i++) { const w = i ? Math.max(w0, this.gole) : w0; /* a straw stays between the lips */ if (w >= 1) continue; const up = i ? armR : armL, e = (up + 1) * 3, h = (up + 2) * 3, s = this.hs[i], q = (up + 2) * 4, S = up * 3; for (let j = 0; j < 4; j++) sv[j] = s[6 + j]; const x = lerp(s[3], P[h], w), y = lerp(s[4], P[h + 1], w), z = lerp(s[5], P[h + 2], w), ex = lerp(s[0], P[e], w), ey = lerp(s[1], P[e + 1], w), ez = lerp(s[2], P[e + 2], w); for (let j = 0; j < 4; j++) sv[4 + j] = W[q + j]; r.ik(up, x, y, z, ex - (P[S] + x) / 2, ey - (P[S + 1] + y) / 2, ez - (P[S + 2] + z) / 2); mixTo(sv, 0, sv, 4, w); for (let j = 0; j < 4; j++) W[q + j] = sv[4 + j]; r.tail(up + 3, 3); } }
    for (let i = 0; i < 2; i++) { const up = i ? armR : armL, l = this.hl[i]; for (let j = 0; j < 3; j++) { l[j] = P[(up + 1) * 3 + j]; l[3 + j] = P[(up + 2) * 3 + j]; } for (let j = 0; j < 4; j++) l[6 + j] = W[(up + 2) * 4 + j]; }
  }
  /** Gestures in which the hands rest on the body. */
  private posed(w: number) {
    if (w <= 0) return; const P = this.r.P, r = this.r, cx = (P[armL * 3] + P[armR * 3]) / 2, cy = (P[armL * 3 + 1] + P[armR * 3 + 1]) / 2, cz = (P[armL * 3 + 2] + P[armR * 3 + 2]) / 2, F = r.d.female ? 0.035 : 0.01, hx = P[hips * 3], hy = P[hips * 3 + 1], hz = P[hips * 3 + 2], br = Math.sin(this.t * 1.7 + this.wob) * 0.004;
    switch (this.loop) {
      case 'bracos': case 'encostado': this.reach(0, cx - 0.115, cy - 0.25 + br, cz + 0.17 + F, w, 0.9, -0.55, 0.15, -1, 0.12, -0.12, 0, 1, 0.1); this.reach(1, cx + 0.105, cy - 0.21 + br, cz + 0.215 + F, w, -0.9, -0.55, 0.15, 1, 0.1, -0.25, 0, 1, 0.1); r.grip(0, 0.35); r.grip(1, 0.35); r.tail(handL + 1, 3); r.tail(handR + 1, 3); break;
      case 'cintura': for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.reach(i, hx + s * 0.175, hy + 0.1, hz + 0.035, w, s, 0.05, -0.35, -s * 0.35, -0.45, 0.8, 0, 0.8, -0.6); } break;
      case 'chora': for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.reach(i, P[head * 3] + s * 0.05, P[head * 3 + 1] - 0.02, P[head * 3 + 2] + 0.13, w, s * 0.6, -1, 0.1, -s * 0.15, 1, -0.15, s * 0.9, 0, -0.4); } break;
      case 'sentado': { if (this.conviva) break; const B = this.assento?.barra; for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, k = (i ? shinR : shinL) * 3, c = (i ? thighR : thighL) * 3, a = 0.5; if (B) this.reach(i, s * 0.15, B[0] + 0.012, B[1] - 0.055, w, s * 0.8, -1, -0.25, 0, -0.28, 1, -s, 0.12, 0); else this.reach(i, P[c] + (P[k] - P[c]) * a + s * 0.012, P[c + 1] + (P[k + 1] - P[c + 1]) * a + 0.092, P[c + 2] + (P[k + 2] - P[c + 2]) * a, w, s, -0.4, -0.5, -s * 0.2, -0.12, 1, -s, 0.3, 0); } break; }
    }
  }
  /** Hands that meet before the chest, everybody at a pace of their own. */
  private aplaude(w: number) {
    const r = this.r, P = r.P, cx = (P[armL * 3] + P[armR * 3]) / 2, cy = (P[armL * 3 + 1] + P[armR * 3 + 1]) / 2, cz = (P[armL * 3 + 2] + P[armR * 3 + 2]) / 2, h = r.d.h, u = this.t * 6.2832 * (3.3 + 0.9 * Math.sin(this.wob * 7)) + this.wob * 5, k = Math.max(0, 0.5 + 0.5 * Math.sin(u)) ** 1.3, x = cx + 0.012 * Math.sin(this.t * 1.1), y = cy - 0.2 * h + 0.02 * Math.sin(this.wob * 3 + this.t * 0.8), z = cz + 0.255 * h;
    this.reach(0, x + 0.03 + 0.1 * k, y - 0.025 * k, z, w, 0.8, -0.9, -0.15, -0.28, 0.62, 0.74, 0.1, 0.74, -0.62); this.reach(1, x - 0.026 - 0.12 * k, y - 0.015 - 0.045 * k, z + 0.012, w, -0.8, -0.9, -0.15, 0.36, 0.5, 0.8, -0.1, 0.8, -0.5); for (let i = 0; i < 2; i++) { r.grip(i, 0.1); r.tail((i ? handR : handL) + 1, 3); }
  }
  /** Moves a hand to (x,y,z) with weight w; (px..) elbow side; (ax..) pointing direction, (ux..) thumb side. */
  private reach(side: number, x: number, y: number, z: number, w: number, px: number, py: number, pz: number, ax: number, ay: number, az: number, ux: number, uy: number, uz: number) {
    if (w <= 0.001) return; const r = this.r, P = r.P, W = r.W, up = side ? armR : armL, hd = up + 2, i = hd * 4; for (let k = 0; k < 4; k++) sv[k] = W[i + k]; const l = Math.hypot(ax, ay, az) || 1; r.ik(up, lerp(P[hd * 3], x, w), lerp(P[hd * 3 + 1], y, w), lerp(P[hd * 3 + 2], z, w), px, py, pz); r.hand(side, ax / l, ay / l, az / l, ux, uy, uz); if (w < 1) mixTo(sv, 0, W, i, w); r.tail(hd + 1, 3);
  }
  /** Closes a hand around a bar that passes through (x,y,z): fingers along a, thumb towards u. */
  private clutch(i: number, x: number, y: number, z: number, w: number, px: number, py: number, pz: number, ax: number, ay: number, az: number, ux: number, uy: number, uz: number, k = 0.92, thumb = k) {
    const sd = i ? -1 : 1; let l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; const d = ux * ax + uy * ay + uz * az; ux -= ax * d; uy -= ay * d; uz -= az * d; l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const mx = -sd * (uy * az - uz * ay), my = -sd * (uz * ax - ux * az), mz = -sd * (ux * ay - uy * ax);
    this.reach(i, x - ax * 0.074 - mx * 0.028, y - ay * 0.074 - my * 0.028, z - az * 0.074 - mz * 0.028, w, px, py, pz, ax, ay, az, ux, uy, uz); this.r.grip(i, k * w + 0.3 * (1 - w), undefined, thumb * w + 0.3 * (1 - w)); this.r.tail((i ? handR : handL) + 1, 3);
  }
  /** The seat, roof and floor have already moved the hip and both knees.
   * Rest the palm on that actual thigh, fingers following its upward slope.
   * Keep one hand planted even when the passenger is making a point. */
  private colo(w: number) {
    const r = this.r, P = r.P, h = r.d.h, k = this.ride, t = this.beatTime;
    const brake = smooth(.15, .8, -k.tilt), turn = clamp(k.lean, -1, 1);
    const beat = this.beat * smooth(0, .16, t) * (1 - smooth(.20, .5, t)) * (1 - brake);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, a = (i ? thighR : thighL) * 3, b = a + 3;
      const rise = (P[b + 1] - P[a + 1]) / Math.max(.2, P[b + 2] - P[a + 2]);
      const brace = Math.max(brake, sat(s * turn));
      const lift = i === (this.gesto > .59 ? 1 : 0) ? beat : 0;
      const u = .59 + s * .031 * Math.sin(this.wob) + .049 * brace - .07 * lift;
      // The radial offset is perpendicular to the thigh, even in low cars
      // with the passenger's knees up against the dashboard.
      qRot(va, 0, r.W, (i ? thighR : thighL) * 4, 0, 0, r.d.coxa + .017 * h);
      const x = lerp(P[a], P[b], u) + va[0] - s * h * .039 * lift;
      const y = lerp(P[a + 1], P[b + 1], u) + va[1] + h * .136 * lift;
      const z = lerp(P[a + 2], P[b + 2], u) + va[2];
      const curl = .058 + .035 * brace - .035 * lift;
      r.grip(i, curl, curl * .65, .24 + .12 * lift);
      this.reach(i, x, y, z, w, s * .49, -.82, -.47, -s * (.12 + .23 * lift),
        rise - .105 + .28 * lift, 1, -s * (1 - .88 * lift), .14 + lift, 0);
    }
  }

  private drive(w: number) {
    const r = this.r, k = this.ride, b = this.body, s = k.seat, ox = -s[0], oy = -s[1], oz = -s[2], h = r.d.h; if (b === 'moto' || b === 'jet' || b === 'garupa') {
      // the bars turn with the fork: around a tilted axis through the steering head on the motorbike, not at all on the jet ski
      const tu = b === 'moto' ? k.turn : 0, c = Math.cos(tu), q = Math.sin(tu), AY = 0.971, AZ = -0.238, spin = (v: Arr, x: number, y: number, z: number) => { const d = (y * AY + z * AZ) * (1 - c); v[0] = x * c + (AY * z - AZ * y) * q; v[1] = y * c + AZ * x * q + AY * d; v[2] = z * c - AY * x * q + AZ * d; };
      for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1; if (k.bars && b !== 'garupa') { const p = k.bars[i]; spin(va, p[0], p[1] - 0.86, p[2] - 0.42); spin(vb, sd * 0.44, -0.42, 0.79); spin(vc, -sd * 0.87, 0.02, 0.49); this.clutch(i, va[0] + ox, va[1] + 0.86 + oy, va[2] + 0.42 + oz, w, sd * 0.8, -0.35, -0.4, vb[0], vb[1], vb[2], vc[0], vc[1], vc[2]); } const g = k.pegs?.[i] ?? [sd * 0.24, s[1] - 0.5, s[2] + 0.2]; if (k.crank !== undefined && b === 'moto') { /* ball of the foot on the pedal, heel up at the back of the turn */ const a = k.crank + (i ? Math.PI : 0), D = r.d, f = i ? footR : footL, toe = (D.rest[(f + 1) * 3 + 2] - D.rest[f * 3 + 2]) * 0.92, pit = 0.30 - 0.24 * Math.sin(a - 0.5), cp = Math.cos(pit), sp = Math.sin(pit), hy = D.ank * 0.96 + 0.022, F = i ? 0 : this.down, lift = 0.10 * Math.sin(Math.PI * F); r.ik(i ? thighR : thighL, lerp(g[0], 0.27, F) + ox, lerp(g[1] + hy * cp + toe * sp, D.ank + 0.03, F) + lift + oy, lerp(g[2] - toe * cp + hy * sp, k.pegs![1][2] * 0 + 0.0, F) + oz, sd * (0.10 + 0.2 * F), 0.45, 1); this.flat(i, pit * (1 - F)); continue; } r.ik(i ? thighR : thighL, g[0] + ox, g[1] + oy + r.d.ank * 0.9, g[2] + oz - 0.03, sd * 0.45, 0.5, 1); this.flat(i, 0.05); } return;
    }
    for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1; if (b !== 'leme') { const f0 = k.floor ?? Math.max(s[1] - 0.31, 0.16), fl = f0 + oy + r.d.ank * 0.95, dz = (b === 'carona' ? 0.5 : 0.58) * h + clamp(0.31 - s[1] + f0, 0, 0.2) * 0.75 + (i ? 0.03 : 0); r.ik(i ? thighR : thighL, sd * 0.1, fl, dz, sd * 0.15, 0.6, 0.6); this.flat(i, -0.45); } }
    if (b === 'carona') { this.colo(w); return; }
    const st = k.steer ?? [s[0], s[1] + 0.42, s[2] + 0.44]; if (b === 'manche') {
      const H = k.hands ?? [[s[0] + 0.24, s[1] + 0.14, s[2] + 0.4], [s[0], s[1] + 0.26, s[2] + 0.42]], yoke = k.grip === 'manche', col = k.grip === 'coletivo', L = H[0], Q = H[1], tu = k.turn, ti = k.tilt; this.clutch(1, Q[0] + ox + (yoke ? -tu * 0.01 : tu * 0.03), Q[1] + oy + (yoke ? tu * 0.05 : 0), Q[2] + oz - ti * 0.04, w, -0.7, -0.75, -0.2, 0.18, -0.12, 0.97, 0.1, 1, yoke ? 0.55 : 0.12);
      if (yoke) this.clutch(0, L[0] + ox - tu * 0.01, L[1] + oy - tu * 0.05, L[2] + oz - ti * 0.04, w, 0.7, -0.75, -0.2, -0.18, -0.12, 0.97, -0.1, 1, 0.55); else if (col) this.clutch(0, L[0] + ox, L[1] + oy, L[2] + oz, w, 0.8, -0.3, -0.4, -0.75, -0.62, 0.2, -0.05, 0.32, 0.95); else this.clutch(0, L[0] + ox, L[1] + oy, L[2] + oz, w, 0.8, -0.5, -0.2, -0.35, -0.3, 0.9, 0, 0.9, 0.3); return;
    }
    // hands at ten and two: the back of the hand towards the driver, the palm on the near side of the rim, the fingers over it and round the far side, the thumb along it. They go with the wheel as it turns
    const R = k.helm?.[0] ?? 0.175, tl = k.helm?.[1] ?? 0.454, turn = clamp(k.turn, -1.1, 1.1) * 1.1, cl = Math.cos(tl), sl = Math.sin(tl), deita = smooth(0.6, 1, tl), pega = (v: number[]) => lerp(v[0], v[1], deita), F = pega(PEGA.fora), G = pega(PEGA.gira), alto = pega(PEGA.alto), cf = Math.cos(F), sf = Math.sin(F), cg = Math.cos(G), sg = Math.sin(G), pu = this.coluna(st, R, tl, alto, F, G, ox, oy, oz); for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, a = (i ? Math.PI - alto : alto) - turn, ca = Math.cos(a), sa = Math.sin(a), rx = ca, ry = sa * cl, rz = sa * sl, tx = -sd * sa, ty = sd * ca * cl, tz = sd * ca * sl; /* f: outwards and away from the driver; t: along the rim to its top */ const fx = rx * sf, fy = ry * sf - sl * cf, fz = rz * sf + cl * cf;
      this.clutch(i, st[0] + ox + rx * R, st[1] + oy + ry * R + sl * pu, st[2] + oz + rz * R - cl * pu, w, sd * 0.85, -0.9, -0.25, fx * cg + tx * sg, fy * cg + ty * sg, fz * cg + tz * sg, tx * cg - fx * sg, ty * cg - fy * sg, tz * cg - fz * sg, PEGA.dedos, PEGA.polegar);
    }
  }
  /** How far the steering column comes out towards whoever drives, metres: a short driver pulls it out until the elbows bend. Set in the first second behind the wheel, then it stays. */
  puxa = 0; private puxaDe: number[] | null = null; private puxaT = 0;
  private coluna(st: number[], R: number, tl: number, a: number, F: number, G: number, ox: number, oy: number, oz: number): number {
    if (this.puxaDe !== st) { this.puxaDe = st; this.puxaT = 0; } if (this.puxaT > 1.2) return this.puxa; const novo = this.puxaT === 0; this.puxaT += 1 / 60;
    const P = this.r.P, S = armL * 3, d = this.r.d, cl = Math.cos(tl), sl = Math.sin(tl), ca = Math.cos(a), sa = Math.sin(a), f = [ca * Math.sin(F), sa * cl * Math.sin(F) - sl * Math.cos(F), sa * sl * Math.sin(F) + cl * Math.cos(F)], t = [-sa, ca * cl, ca * sl], A = [0, 1, 2].map((k) => f[k] * Math.cos(G) + t[k] * Math.sin(G)), U = [0, 1, 2].map((k) => t[k] * Math.cos(G) - f[k] * Math.sin(G)), m = [A[1] * U[2] - A[2] * U[1], A[2] * U[0] - A[0] * U[2], A[0] * U[1] - A[1] * U[0]];
    const D = [st[0] + ox + ca * R - A[0] * 0.074 - m[0] * 0.028 - P[S], st[1] + oy + sa * cl * R - A[1] * 0.074 - m[1] * 0.028 - P[S + 1], st[2] + oz + sa * sl * R - A[2] * 0.074 - m[2] * 0.028 - P[S + 2]], quer = Math.sqrt(d.A1 * d.A1 + d.A2 * d.A2 - 2 * d.A1 * d.A2 * Math.cos(PEGA.cotovelo)), dn = cl * D[2] - sl * D[1], q = dn * dn - (D[0] * D[0] + D[1] * D[1] + D[2] * D[2] - quer * quer), alvo = clamp(q > 0 ? dn - Math.sqrt(q) : dn, 0, tl > 0.8 ? 0.05 : PEGA.puxa); return (this.puxa = novo ? alvo : this.puxa + (alvo - this.puxa) * 0.12);
  }
  private flat(i: number, pitch: number) { const e = i ? footR : footL; qEuler(tmp, 0, pitch, (i ? -1 : 1) * 0.12, 0); for (let k = 0; k < 4; k++) this.r.W[e * 4 + k] = tmp[k]; this.r.bone(e + 1); }

  private headLook(dt: number) {
    this.tel += ((this.hold === 'ligar' ? this.hw : 0) - this.tel) * damp(5, dt);
    if (this.tel > .01) {
      // Some idle performances look far over the shoulder. A phone call limits
      // that twist so the wrist cannot pass behind the shoulder joint.
      this.overlay(.88 * this.tel, [neck, head], () => {
        this.r.set(neck, .037, -.046, .059);
        this.r.set(head, .067, -.028, .085);
      });
    }
    const listening = (this.pm === 'ouve' || this.vez === 1) && !this.act && !this.aiming && this.body === 'pe';
    if (listening && (this.simT -= dt) < 0) {
      this.simT = 2.4 + Math.random() * 5; this.sim = .95;
    }
    if (this.sim > 0) {
      this.sim = Math.max(0, this.sim - dt);
      const t = .95 - this.sim;
      const first = smooth(0, .19, t) * (1 - smooth(.2, .43, t));
      const second = smooth(.35, .58, t) * (1 - smooth(.59, .95, t));
      const down = .119 * first + .067 * second;
      this.r.add(neck, .32 * down, 0, .21 * down * Math.sin(this.wob));
      this.r.add(head, .68 * down);
    }
    const L = this.alvo;
    let y = 0, p = 0;
    this.tela = false;
    if (this.aimW > .3 && this.hold) {
      y = Math.atan2(this.aim[0], this.aim[2]);
      p = -Math.asin(clamp(this.aim[1], -1, 1));
    } else if (L) {
      y = Math.atan2(L[0], L[2]);
      if (Math.abs(y) > 2.1) y = 0;
      else {
        const d = this.r.d;
        // The root of a seated driver is on the cushion. For standing,
        // sitting and crouching alike start from the actual eye level.
        const h = this.r.P[eyeL * 3 + 1] || d.rest[eyeL * 3 + 1];
        p = -Math.atan2(L[1] - h, Math.hypot(L[0], L[2]));
        // A low roof limits head pitch. The eyes complete the movement.
        if (this.ride.teto && (this.body === 'volante' || this.body === 'carona' || this.body === 'manche')) {
          p = clamp(p, -.18, .29);
          // riding() already turns the shoulder and head into the bend.
          // Do not add that turn again when looking at an explicit target.
          if (this.body !== 'carona') y -= .31 * clamp(this.ride.turn, -1.1, 1.1);
        }
        if (this.tel > .01) { p *= 1 - .65 * this.tel; y *= 1 - .8 * this.tel; }
      }
    } else if (this.hold === 'celular' && this.body === 'pe') {
      this.tela = this.mw < .5 || Math.sin(this.t * .9 + this.wob) < .72;
      y = this.tela ? -.07 : 0;
      p = this.tela ? .54 : .02;
    } else if (this.body === 'pe' && !this.loop) {
      y = (1 - this.tel * .77) * (clamp(this.yr * .095, -.32, .32) + .18 * (1 - .8 * this.mw) * Math.sin(this.t * .31 + this.wob) * Math.sin(this.t * .17));
    }
    if (this.gole > 0) { y *= 1 - .85 * this.gole; p *= 1 - .7 * this.gole; }
    this.wy = y; this.wp = p;
    const k = damp(6, dt);
    this.lx += (clamp(y, -1.25, 1.25) - this.lx) * k;
    this.ly += (clamp(p, -.6, .6) - this.ly) * k;
    const r = this.r, a = this.aimW;
    if (a > 0 && this.hold && this.body === 'pe') {
      const off = this.hold === 'fuzil' ? -.35 : -.05;
      r.add(spine, this.ly * .25 * a, (this.lx + off) * .45 * a);
      r.add(chest, this.ly * .3 * a, (this.lx + off) * .5 * a);
      r.add(neck, this.ly * .2 * a, -off * .5 * a);
      r.add(head, this.ly * .25 * a, -off * .45 * a);
      if (a >= 1) return;
    }
    const w = 1 - a;
    r.add(chest, 0, this.lx * .12 * w);
    r.add(neck, this.ly * .35 * w, this.lx * .36 * w);
    r.add(head, this.ly * .5 * w, this.lx * .46 * w);
    if (this.body === 'pe' && this.detalhe && !this.act && !this.conviva && !this.piano && this.loop !== 'deitado') {
      const focus = (!!L || this.tela) && this.gole < .2 && this.tel < .2 && a < .1;
      this.olhos.cabeca(r, dt, focus, this.lx * .94, this.ly * .88);
    }
    // Subtle living speech head cadence: gentle emotional tilt + stressed-syllable micro-nod
    const ex = this.ex;
    if (a < 0.3 && (ex.enfase > 0.02 || Math.abs(ex.inclinacao) > 0.02 || ex.tristeza > 0.15 || ex.raiva > 0.25)) {
      const pitchBeat = (0.045 * ex.enfase * (1 + 0.4 * ex.raiva) + 0.04 * ex.tristeza - 0.03 * ex.surpresa) * w;
      const rollTilt = (0.068 * ex.inclinacao + 0.02 * ex.enfase * Math.sin(this.t * 3.7)) * w;
      r.add(neck, pitchBeat * 0.35, 0, rollTilt * 0.35);
      r.add(head, pitchBeat * 0.65, 0, rollTilt * 0.65);
    }
  }
  /** Eyelid and two-eye fixation use the same post-IK gaze, including a glance
   * at a phone moving with the hand. The blink closes faster than it reopens. */
  private fixarOlhar(dt: number) {
    const r = this.r, L = this.alvo, eyes = this.olhos, aim = this.aimW > .3 && this.hold;
    const focused = !!(L || aim || this.tela);
    if ((this.glT -= dt) <= 0) {
      const active = focused || this.body === 'volante' || this.mw > .4;
      const scale = active ? .56 : 1;
      this.glT = (.55 + Math.random() * 2.1) * scale * (1 - .3 * this.ex.medo);
      // Occasionally a listener's attention drops from the eyes to the mouth.
      const x = (Math.random() * 2 - 1) * (focused ? .024 : active ? .065 : .20);
      const y = L && this.vez === 1 && Math.random() < .25 ? .044 : (Math.random() - .48) * (focused ? .030 : active ? .056 : .13);
      if (Math.abs(x - this.jx) > .18 && this.blinkT > .3) this.blinkT = .02;
      this.jx = x; this.jy = y;
    }
    const dx = focused ? clamp(this.jx, -.025, .025) : this.jx;
    const dy = focused ? clamp(this.jy, -.025, .044) : this.jy;
    if (this.detalhe && aim) {
      eyes.alvo(r, dt, this.aim[0], this.aim[1], this.aim[2], dx * .2, dy * .2, true);
    } else if (this.detalhe && L && this.gole < .2 && this.body !== 'entra') {
      eyes.alvo(r, dt, L[0], L[1], L[2], dx, dy);
    } else if (this.detalhe && this.tela && this.hw > .7) {
      eyes.tela(r, dt, dx * .65, dy * .4);
    } else if (this.detalhe && this.body === 'volante') {
      // The wheel and the shoulders move. Keep the eyes on the road ahead.
      eyes.alvo(r, dt, clamp(this.ride.turn * .39, -.50, .50), -.045, 1, dx, dy, true);
    } else {
      eyes.mover(r, dt, this.wy - this.lx + dx, this.wp - this.ly + dy);
    }
    const e = this.ex;
    const squint = .19 * Math.max(-this.mood, e.raiva) + .15 * this.expr[0] + .12 * e.tristeza
      + clamp(eyes.pitch, -.18, .35) * .85 - .15 * Math.max(e.surpresa, e.medo);
    const shut = lerp(clamp(squint, -.15, .75), 1, this.piscar);
    r.set(lids, (r.d.id === 'prefeito' ? .615 : .57) * shut);
    r.bone(lids);
    this.expr[2] = sat(shut);
  }
  /** Speech, phrase emotions and mood: smile above zero, frown below. */
  private face(dt: number) {
    const r = this.r, t = this.t, S = r.d.smile, m = r.mv, ex = this.ex;
    // Smoothly track active phrase emotions (quick natural onset, gentle linger after speaking)
    const src = this.emocao;
    const ouvido = this.vez === 1 ? this.escuta : null;
    const rate = damp(src ? 9.5 : ouvido ? 4.7 : 3.4, dt);
    const ta = src ? src.alegria : this.loop === 'ri' || this.act === 'festeja' ? .82 : (ouvido?.alegria ?? 0) * .52;
    const tr = src ? src.raiva : this.act === 'dano' ? .78 : this.loop === 'discute' ? .32 : 0;
    const ts = src ? src.surpresa : ouvido ? .36 * ouvido.surpresa + .23 * ouvido.raiva : 0;
    const tt = src ? src.tristeza : this.loop === 'chora' ? .88 : (ouvido?.tristeza ?? 0) * .52;
    const tm = src ? src.medo : this.loop === 'medo' || this.loop === 'maos' ? .73 : (ouvido?.medo ?? 0) * .42;
    const ti = src ? src.ironia : 0;
    const te = src ? src.enfase : 0, tc = src ? src.inclinacao : 0;
    ex.alegria += (ta - ex.alegria) * rate;
    ex.raiva += (tr - ex.raiva) * rate;
    ex.surpresa += (ts - ex.surpresa) * rate;
    ex.tristeza += (tt - ex.tristeza) * rate;
    ex.medo += (tm - ex.medo) * rate;
    ex.ironia += (ti - ex.ironia) * rate;
    ex.enfase += (te - ex.enfase) * damp(15, dt);
    ex.inclinacao += (tc - ex.inclinacao) * damp(5.5, dt);
    // Natural clause-transition micro-blink when emotional tone shifts abruptly
    const sig = ta * 1.1 - tr * 1.3 + ts * 1.4 - tt * 1.2 + tm * 1.5;
    if (src && Math.abs(sig - this.prevEmocao) > 0.55 && this.blinkT > 0.25) this.blinkT = 0;
    this.prevEmocao = sig;

    this.blinkT -= dt;
    if (this.blinkT < -.18) this.blinkT = 1.6 + Math.random() * 3.6;
    this.piscar = smooth(0, .056, -this.blinkT) * (1 - smooth(.077, .18, -this.blinkT));
    const strain = sat(ex.raiva + ex.tristeza + ex.medo + .8 * this.effort);
    const k = clamp(this.mood + (this.mood > -.2 ? this.calm : 0), -1, 1);
    const up = Math.max(0, k) * (1 - strain), dn = Math.max(0, -k) * (1 - .78 * ex.medo), tk = Math.max(0, this.talk);
    const joy = sat(Math.max(up, ex.alegria));
    const ang = sat(Math.max(dn, ex.raiva));
    const sur = ex.surpresa, sad = ex.tristeza, fear = ex.medo, iro = ex.ironia, emph = ex.enfase;
    const pose = this.boca;
    // Mouth expression blends cleanly with active speech visemes
    const emoSmile = ex.alegria * 0.88 - ex.raiva * 0.42 - ex.tristeza * 0.48 - ex.medo * 0.32;
    let w = (src ? emoSmile + (up * 0.35 - dn * 0.35) * (1 - 0.5 * sat(ex.alegria + ex.raiva + ex.tristeza)) : up * .9 - dn * .55 + emoSmile * (1 - .8 * up));
    let lift = r.d.id === 'prefeito' ? 0 : Math.max(up, ex.alegria) * 0.25 + ex.raiva * 0.18;
    let width = 0, drop = 0, round = 0;
    if (pose) {
      // +Z is forward. Opening rotates the mandible down and slightly back.
      // For rounded vowels bring the corners in and both lips forward.
      const open = sat(pose.abertura * (1 + 0.14 * ex.raiva + 0.12 * ex.surpresa + 0.08 * ex.alegria - 0.14 * ex.tristeza));
      round = sat(pose.bico);
      width = clamp(pose.largura, -1, 1);
      r.set(jaw, .15 * open);
      m[jaw * 3 + 2] = .0045 * round + .0015 * open;
      w *= 1 - .6 * round - .25 * open;
      lift = sat(.78 * sat(pose.labio) + .12 * open + lift * (1 - round));
      drop = .0035 * open + .001 * round;
    } else {
      // Distant chatter without a line keeps its small, unscripted movements.
      const a = tk * Math.max(0, Math.sin(t * 17) * Math.sin(t * 7.3 + 1));
      const o = tk * Math.max(0, Math.sin(t * 11.3 + 2) * Math.sin(t * 4.1));
      const pant = this.body === 'pe' && !this.act && !this.gole ? this.effort * (.039 + .019 * Math.sin(this.breath * TAU + this.wob)) : 0;
      r.set(jaw, tk * .03 + .15 * a + .05 * o + (1 - tk) * (pant + .045 * fear + .031 * sur));
      w += .25 * o;
      lift += .5 * a;
      if (this.gole > 0.6) { const q = (this.gole - 0.6) / 0.4; if (this.copo?.canudo) { round = .95 * q; width = -.8 * q; } else { round = .5 * q; width = -.35 * q; r.set(jaw, .05 * q); } }
    }
    const baseBr = (src ? 0.36 * emph : 0.35 * tk * Math.max(0, Math.sin(t * 1.9)))
      + 0.25 * joy + 1.05 * sur + 0.58 * fear + 0.22 * sad - 0.85 * ang;
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, c = (i ? B.lipR : B.lipL) * 3, e = (i ? B.browR : B.browL) * 3;
      // Subtle asymmetric smirk & single-brow skepticism on irony (zero when neutral/symmetric!)
      const smirk = iro * s > 0 ? Math.abs(iro) * 0.42 : -Math.abs(iro) * 0.08;
      const browAsym = iro * s > 0 ? Math.abs(iro) * 0.62 : -Math.abs(iro) * 0.16;
      const wSide = w + (pose ? smirk * (1 - 0.7 * Math.abs(width)) : smirk);
      m[c] = s * S[0][0] * clamp(wSide + width, -1.2, 1.5);
      m[c + 1] = S[0][1] * wSide - drop + .0015 * width;
      m[c + 2] = S[0][2] * wSide + .004 * round - .001 * width;
      m[e + 1] = S[2][1] * clamp(baseBr + browAsym, -1.25, 1.45);
      // Brow tilt: +s rotates inner brow DOWN (anger/frown), -s rotates inner brow UP (sadness AU1+AU4 / fear / surprise)
      const tilt = s * (0.26 * ang - 0.27 * sad - 0.16 * fear - 0.08 * sur);
      r.set(i ? B.browR : B.browL, 0, 0, tilt);
    }
    const u = B.lipU * 3;
    m[u] = S[1][0] * lift;
    m[u + 1] = S[1][1] * lift;
    m[u + 2] = S[1][2] * lift + .007 * round;
    if (r.d.id !== 'prefeito') r.set(hair, 0.05 * this.g * Math.sin(this.phase * TAU * 2), 0.04 * this.g * Math.sin(this.phase * TAU), 0);

    // Pack dynamic facial shader weights: [smileWrinkles, browTension(+frown/-surprise), blinkShadow, emotionalFlush]
    this.expr[0] = sat(joy * 0.95);
    this.expr[1] = clamp((ang * 0.95 + fear * 0.30) - (sur * 0.95 + sad * 0.35 + emph * 0.30), -1, 1);
    this.expr[2] = this.piscar;
    this.expr[3] = sat(joy * .42 + ang * .65 + fear * .35 + this.effort * .52);
  }
}
/** Normalised blend of quaternions: b = mix(a, b, w), both at the same offset. */
function mix(a: Arr, b: Arr, i: number, w: number) { mixTo(a, i, b, i, w); }
function mixTo(a: Arr, i: number, b: Arr, j: number, w: number) { const s = a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2] + a[i + 3] * b[j + 3] < 0 ? -1 : 1; let l = 0; for (let k = 0; k < 4; k++) { const v = a[i + k] * (1 - w) * s + b[j + k] * w; b[j + k] = v; l += v * v; } l = 1 / (Math.sqrt(l) || 1); for (let k = 0; k < 4; k++) b[j + k] *= l; }
export { wrapPi, qRot, qMul, shinL, shinR };
