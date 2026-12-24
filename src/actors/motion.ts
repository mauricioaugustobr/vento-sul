// Movement of a character. Recordings of real people (clips.ts) give the pose; on top of them the feet are pinned to the ground, the hands reach for what they hold and the head looks around.
import { approach, clamp, damp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import { REF, clip, fade, lay, planted, shift, type Clip } from './clips.ts';
import { B, NB, Rig, qAxis, qEuler, qMul, qRot, type Arr, type RigDef } from './rig.ts';

export type Hold = '' | 'pistola' | 'fuzil' | 'taco' | 'sinal' | 'celular' | 'ligar' | 'filmar' | 'sacola' | 'caixa' | 'lanterna' | 'escada' | 'trilhos';
export type Loop = '' | 'conversa' | 'explica' | 'discute' | 'ouve' | 'bracos' | 'cintura' | 'maos' | 'medo' | 'danca' | 'lambada' | 'salsa' | 'twist' | 'macarena' | 'sentado' | 'chao' | 'deitado' | 'encostado' | 'fuma' | 'acena' | 'trabalha' | 'aperta' | 'pinta' | 'varre' | 'chora' | 'ri' | 'pesca' | 'amarrado' | 'guarda';
export type Act = '' | 'soco1' | 'soco2' | 'soco3' | 'chute' | 'taco' | 'atira' | 'recarrega' | 'lanca' | 'pega' | 'entrega' | 'dano' | 'aponta' | 'festeja' | 'conserta' | 'empurra' | 'sim' | 'nao' | 'porta' | 'come' | 'bebe' | 'boceja' | 'bola' | 'pouso' | 'rola' | 'levanta_f' | 'levanta_c';
/** Single actions. d: seconds in the game; c: recording, a..b: the part of it that is played; all: the whole body even while walking; up: only from the waist up; free: the feet are not pinned. */
interface ActDef { d: number; c?: string; a?: number; b?: number; all?: boolean; up?: boolean; free?: boolean; in?: number; out?: number; mirror?: boolean }
const ACTS: Record<string, ActDef> = {
  soco1: { d: 0.42, c: 'soco1', a: 0.22, b: 0.74, in: 0.07, out: 0.14 }, soco2: { d: 0.44, c: 'soco2', a: 0.07, b: 0.62, in: 0.07, out: 0.14 }, soco3: { d: 0.48, c: 'soco3', a: 0, b: 0.68, in: 0.08, out: 0.16 }, chute: { d: 0.66, c: 'chute', in: 0.09, out: 0.16, all: true }, taco: { d: 0.8, c: 'taco', a: 0.2, in: 0.08, out: 0.2 },
  lanca: { d: 0.68, c: 'lanca', in: 0.1, out: 0.18, mirror: true }, pega: { d: 1.15, c: 'pega', in: 0.18, out: 0.24 }, aponta: { d: 1.6, up: true }, festeja: { d: 3.4, c: 'festeja', in: 0.2, out: 0.35 }, conserta: { d: 2.8, c: 'aperta', in: 0.3, out: 0.35 }, come: { d: 3.2, c: 'come', a: 0.4, b: 3.9, up: true, in: 0.25, out: 0.35 }, bebe: { d: 3.4, c: 'bebe', up: true, in: 0.25, out: 0.35 }, boceja: { d: 5, c: 'boceja', in: 0.4, out: 0.5 }, bola: { d: 1.35, c: 'chuta_bola', in: 0.16, out: 0.26, all: true },
  pouso: { d: 0.72, c: 'pula', a: 0.9, b: 1.75, in: 0.05, out: 0.32 }, rola: { d: 0.98, c: 'rola', a: 0.44, b: 1.6, all: true, free: true, in: 0.09, out: 0.24 }, levanta_f: { d: 1.9, c: 'levanta_f', all: true, free: true, in: 0, out: 0.35 }, levanta_c: { d: 2.0, c: 'levanta_c', all: true, free: true, in: 0, out: 0.35 },
  atira: { d: 0.16 }, recarrega: { d: 1.5, up: true }, entrega: { d: 1.1, up: true }, dano: { d: 0.4 }, empurra: { d: 0.6, up: true }, sim: { d: 0.9 }, nao: { d: 1 }, porta: { d: 0.55, up: true },
};
export const actTime = (a: Act) => ACTS[a]?.d ?? 0.5;
/** Loops that come from a recording. */
const LOOPS: Partial<Record<Loop, string[]>> = { conversa: ['conversa', 'explica', 'ouve', 'conversa', 'discute'], explica: ['explica'], discute: ['discute'], ouve: ['ouve'], medo: ['medo'], danca: ['lambada', 'salsa', 'twist', 'macarena'], lambada: ['lambada'], salsa: ['salsa'], twist: ['twist'], macarena: ['macarena'], fuma: ['fuma'], acena: ['acena'], trabalha: ['martela'], aperta: ['aperta'], pinta: ['pinta'], varre: ['varre'], chora: ['chora'], ri: ['ri'], pesca: ['pesca'], guarda: ['guarda'], chao: ['senta_chao'] };
/** What the body is doing as a whole. */
export type Body = 'pe' | 'ar' | 'nado' | 'queda' | 'paraquedas' | 'escala' | 'degrau' | 'volante' | 'moto' | 'jet' | 'leme' | 'manche' | 'carona' | 'garupa';
export interface Ride { seat: number[]; steer?: number[]; bars?: number[][]; pegs?: number[][]; /** height of the floor under the feet */ floor?: number; /** radius of the steering wheel and its slope from the vertical */ helm?: number[]; /** what the left and the right hand hold in a cockpit */ hands?: number[][]; grip?: string; turn: number; lean: number; tilt: number }
/** Way of walking and of standing still, by character. idle: calm ones first choice, now and then one of `fuss`; stoop: bent back, radians. */
export interface Style { walk: string; idle: string[]; fuss: string[]; stoop?: number }
const MAN: Style = { walk: 'anda', idle: ['parado', 'parado2'], fuss: ['espera', 'espera2'] }, WOMAN: Style = { walk: 'anda_f', idle: ['parado_f', 'parado'], fuss: ['espera_f', 'espera2'] };
const STYLE: Record<string, Partial<Style>> = { teo: { idle: ['parado', 'parado_f'], fuss: ['espera2'] }, binho: { walk: 'malandro' }, kenji: { walk: 'anda2' }, zefa: { walk: 'passeia', stoop: 0.09, fuss: [] }, valadares: { walk: 'forte', idle: ['parado3'], fuss: [] }, brito: { walk: 'forte', idle: ['parado3'], fuss: [] }, guard: { walk: 'anda2', idle: ['parado3', 'parado'], fuss: [] }, cop_m: { walk: 'anda2', idle: ['parado3', 'parado'], fuss: ['espera'] }, p_old: { walk: 'idoso', stoop: 0.2, fuss: [] }, p_lady: { walk: 'passeia', stoop: 0.07 }, p_suit: { walk: 'anda2' }, p_florida: { walk: 'passeia' }, p_beach: { walk: 'malandro' }, p_dress: { walk: 'feliz' }, p_tee: { walk: 'malandro' }, p_crop: { walk: 'feliz' } };

const { hips, spine, chest, neck, head, jaw, lids, clavL, armL, foreL, handL, fingL, clavR, armR, foreR, handR, thighL, shinL, footL, thighR, shinR, footR, hair, eyeL, eyeR } = B;
const tmp = [0, 0, 0, 1], sv = new Float32Array(NB * 4), va = [0, 0, 0], vb = [0, 0, 0], vc = [0, 0, 0], TAU = Math.PI * 2, fr = (x: number) => x - Math.floor(x), gq = new Float32Array(NB * 4), gh = [0, 0, 0], bh = [0, 0, 0];
const UPPER = [spine, chest, neck, head, clavL, armL, foreL, handL, fingL, fingL + 1, fingL + 2, clavR, armR, foreR, handR, handR + 1, handR + 2, handR + 3, B.idxL, B.idx2L, B.idxR, B.idx2R], TOP = new Uint8Array(NB), LOW = new Uint8Array(NB).fill(1), ARMS = new Uint8Array(NB), ALLB = Array.from({ length: NB }, (_, i) => i); for (const b of UPPER) { TOP[b] = 1; LOW[b] = 0; ARMS[b] = b > head ? 1 : 0; }
/** A foot on the ground: where it is pinned (model space), its heading, how far that is from where the recording wants it, and a step that brings it back. */
interface Pin { on: boolean; x: number; z: number; yaw: number; ox: number; oz: number; oy: number; y: number; st: number; X: number; Z: number; down: boolean; ball: boolean }
const pin = (): Pin => ({ on: false, x: 0, z: 0, yaw: 0, ox: 0, oz: 0, oy: 0, y: 0, st: -1, X: 0, Z: 0, down: true, ball: false });

export class Anim {
  r: Rig; t = Math.random() * 60; phase = Math.random(); body: Body = 'pe'; hold: Hold = ''; loop: Loop = ''; act: Act = ''; at = 0; side = 0; crouch = 0; /** aiming direction in model space and weight */ aim = [0, 0, 1]; aimW = 0; aiming = false; /** look target in model space (metres) or null */ look: Arr | null = null; talk = 0; mood = 0; ride: Ride = { seat: [0, 0.5, 0], turn: 0, lean: 0, tilt: 0 }; climb = 0; climbH = 1; swim = 0; /** on a ladder: distance climbed, speed, sine and cosine of its slope */ stair = { s: 0, v: 0, sn: 0.956, cs: 0.292 }; /** what the hands hold on to, in model space: left, right */ grab = [[0.2, 1.2, 0.4], [-0.2, 1.2, 0.4]]; /** ground height under each foot relative to the root */ gl = 0; gr = 0; steps: ((side: number, force: number) => void) | null = null;
  /** vertical speed, for jumps */ vy = 0; /** how far the root really moved since the last update (left, forward) and turned; null = use the speeds */ moved: number[] | null = null; /** far from the camera: no work on feet and hands */ far = false; /** how badly hurt: changes the walk */ limp = false; style: Style; /** hands up for a fight */ guard = 0;
  private vx = 0; private vz = 0; private yr = 0; private g = 0; private lx = 0; private ly = 0; private blinkT = 2; private lw = 0; private hw = 0; private cr = 0; private land = 0; private sg = 0; private from = new Float32Array(NB * 4); private off = new Float32Array(NB * 4); private snap = false; private inT = 0; private inD = 0; private fromH = [0, 0, 0]; private offH = [0, 0, 0]; private wob = Math.random() * 9; recoil = 0; private hurt = [0, 0]; private bank = 0; private prevBody: Body = 'pe';
  private mw = 0; private way = 0; private idle = 'parado'; private idleT = Math.random() * 20; private loopT = Math.random() * 8; private loopC: Clip | null = null; private loopFor: Loop = ''; private loopLeft = 0; private acc = 0; private pz = 0; private drop = 0; private pins = [pin(), pin()]; private con = [true, true]; private warp = 1; private wx = 0; private wz = 1; private v0 = 0; private airT = 0; private run = 0; private lt = 9; private gd = 0; private still = 0;
  constructor(d: RigDef) { this.r = new Rig(d); this.style = { ...(d.female ? WOMAN : MAN), ...STYLE[d.id] }; this.idle = this.style.idle[(Math.random() * this.style.idle.length) | 0]; }
  play(a: Act) { this.act = a; this.at = 0; if (a === 'soco1' || a === 'soco2') this.side = a === 'soco1' ? 1 : 0; if (a.startsWith('soco') || a === 'chute') this.guard = 2.2; }
  get busy() { return this.act !== '' && this.act !== 'pouso' && this.act !== 'boceja' && this.act !== 'atira'; }
  /** Feet touch the ground again with a downward speed. */
  impact(v: number) { this.land = Math.min(1, v / 9); this.lt = 0; const s = Math.hypot(this.vx, this.vz); if (this.busy) return; if (v > 8.2 && s > 2.4) this.play('rola'); else if (v > 2.6 && s < 1.4) this.play('pouso'); }
  flinch(x: number, z: number) { this.hurt[0] = x; this.hurt[1] = z; this.act = 'dano'; this.at = 0; }
  /** Starts from the current pose and lets the difference to whatever comes next die away. */
  ease(d: number) { if (d <= 0) { this.inD = 0; this.snap = false; return; } this.from.set(this.r.q); for (let i = 0; i < 3; i++) this.fromH[i] = this.r.hip[i]; this.snap = true; this.inT = 0; this.inD = d; }

  /** vx, vz: velocity in the body's own frame (left, forward); yr: turning rate. */
  update(dt: number, vx: number, vz: number, yr: number) {
    const r = this.r, k = damp(14, dt); this.t += dt; if (this.body !== this.prevBody) { const quick = this.body === 'ar' || this.prevBody === 'ar'; if (!(this.inT < this.inD && this.inD > 0.6)) this.ease(quick ? 0.16 : 0.3); if (this.body === 'ar') { this.airT = 0; this.v0 = Math.max(0, this.vy); this.run = smooth(1.4, 3.2, Math.hypot(this.vx, this.vz)); } this.prevBody = this.body; for (const p of this.pins) { p.on = false; p.ox = p.oz = p.oy = 0; p.st = -1; } }
    const pz = this.vz; this.vx += (vx - this.vx) * k; this.vz += (vz - this.vz) * k; this.acc += (clamp((this.vz - pz) / Math.max(dt, 1e-3), -16, 16) - this.acc) * damp(9, dt); this.yr += (yr - this.yr) * damp(8, dt); this.cr += (this.crouch - this.cr) * damp(8, dt); if (this.cr < 0.004) this.cr = 0; this.aimW = approach(this.aimW, this.aiming ? 1 : 0, dt * 5.5); this.lw = approach(this.lw, this.loop ? 1 : 0, dt * 3); this.hw = approach(this.hw, this.hold ? 1 : 0, dt * 5); this.land = Math.max(0, this.land - dt * 2.6); this.lt += dt; this.recoil *= Math.exp(-dt * 14); this.guard = Math.max(0, this.guard - dt); this.gd = approach(this.gd, this.guard > 0 && !this.hold ? 1 : 0, dt * 4); r.clear(); this.legs = false;
    switch (this.body) { case 'pe': this.stand(dt); break; case 'ar': this.air(dt); break; case 'nado': this.swimming(dt); break; case 'queda': this.freefall(); break; case 'paraquedas': this.canopy(); break; case 'escala': this.climbing(); break; case 'degrau': this.rungs(); break; default: this.riding(); }
    if (this.act) { this.at += dt; if (this.at > (ACTS[this.act]?.d ?? 0.5)) this.act = ''; } this.headLook(dt); this.face(dt); this.settle(dt); r.fk(); this.solve(dt); this.moved = null;
  }
  /** Carries the pose on from where it was: the offset between the old and the new movement fades out. */
  private settle(dt: number) {
    const r = this.r, q = r.q, o = this.off; if (this.snap) { this.snap = false; for (let i = 0; i < NB * 4; i += 4) { const f = this.from; tmp[0] = -q[i]; tmp[1] = -q[i + 1]; tmp[2] = -q[i + 2]; tmp[3] = q[i + 3]; qMul(o, i, f, i, tmp, 0); if (o[i + 3] < 0) for (let k = 0; k < 4; k++) o[i + k] *= -1; } for (let i = 0; i < 3; i++) this.offH[i] = this.fromH[i] - r.hip[i]; }
    if (this.inT >= this.inD) { this.blend = 1; return; } this.inT += dt; const w = 1 - smooth(0, 1, this.inT / this.inD); this.blend = 1 - w; if (w <= 0) return;
    for (let i = 0; i < NB * 4; i += 4) { const x = o[i] * w, y = o[i + 1] * w, z = o[i + 2] * w, c = 1 - w + o[i + 3] * w, l = 1 / Math.hypot(x, y, z, c); tmp[0] = x * l; tmp[1] = y * l; tmp[2] = z * l; tmp[3] = c * l; qMul(q, i, tmp, 0, q, i); } for (let i = 0; i < 3; i++) r.hip[i] += this.offH[i] * w;
  }
  private blend = 1; private gw = 0; private legs = false;

  // ---- on foot
  private stand(dt: number) {
    const r = this.r, d = r.d, q = r.q, H = r.hip, s = Math.hypot(this.vx, this.vz), go = s > 0.14, kk = d.hipY / REF.hip, leg = (d.L1 + d.L2) / REF.leg; this.mw = approach(this.mw, go ? 1 : 0, dt * (go ? 6.5 : 4.5)); const mv = smooth(0, 1, this.mw), cr = this.cr; this.g = smooth(2.2, 3, s); this.still = go || this.loop || this.act || this.hold || cr > 0 || this.guard > 0 ? 0 : this.still + dt; if (this.still > 16 + this.wob) { this.still = 0; this.play('boceja'); }
    // standing: each person has a few ways of waiting
    this.idleT += dt; let ic = clip(this.idle); if (this.idleT > ic.n / ic.fps) { this.idleT -= ic.n / ic.fps; const S = this.style, f = S.fuss, set = mv === 0 && f.length && !f.includes(this.idle) && Math.random() < 0.3 ? f : S.idle, n = set[(Math.random() * set.length) | 0]; if (n !== this.idle) { this.idle = n; this.idleT = 0; if (mv < 1) this.ease(0.7); ic = clip(n); } }
    let fc: Clip = ic, ff = this.idleT * ic.fps, fm = false; if (mv < 1) { lay(ic, ff, 1, q, H); const a = this.aimW * 0.85; if (a > 0) { const c = clip('pronto'); lay(c, this.t * c.fps, a, q, H); } if (this.gd > 0) { const c = clip('guarda'); lay(c, this.t * c.fps, this.gd * (1 - a), q, H); } if (cr > 0) { const c = clip('agachado'), e = clip('pronto'); lay(c, this.t * c.fps, cr, q, H); lay(e, this.t * e.fps, cr * 0.7, q, null, ARMS); } if (cr > 0.5) { fc = clip('agachado'); ff = this.t * fc.fps; } else if (a > 0.5) { fc = clip('pronto'); ff = this.t * fc.fps; } else if (this.gd > 0.5) { fc = clip('guarda'); ff = this.t * fc.fps; } }
    const lc = this.pick(dt), lw = lc ? this.lw : 0; if (lc && mv < 1) { lay(lc, this.loopT * lc.fps, smooth(0, 1, lw), q, H); if (lw > 0.5) { fc = lc; ff = this.loopT * lc.fps; } }
    this.warp = 1; let turn = 0; if (mv > 0) {
      // which way: 0 forwards, 1 backwards, 2 to the left, 3 to the right
      const an = Math.atan2(this.vx, this.vz), aa = Math.abs(an), fast = s > 2.7, side = fast ? 9 : this.way >= 2 ? 0.95 : 1.2, back = fast ? 1.9 : this.way === 1 ? 1.95 : 2.2, w = aa < side && aa < back ? 0 : aa > back ? 1 : an > 0 ? 2 : 3; if (go && w !== this.way) { this.way = w; if (this.mw > 0.3) this.ease(0.24); } const way = this.way;
      const M: [Clip, number][] = []; const add = (n: string, w: number) => { if (w > 0.002) M.push([clip(n), w]); }; fm = way === 2; if (way === 0) { const w0 = this.limp ? 'manca' : this.style.walk, v0 = clip(w0).v * leg, mid = d.female ? 'feliz' : 'anda2', v1 = clip(mid).v * leg, v2 = clip('pressa').v * leg, old = this.style.stoop ? 0.45 : 0, a = v0 < v1 * 0.8 ? sat((s - v0) / (v1 - v0)) : sat((s - v0) / (v2 - v0)), A = v0 < v1 * 0.8 ? sat((s - v1) / (v2 - v1)) : 0, b = smooth(2.15, 2.75, s), c = sat((s - 3.27 * leg) / (1.73 * leg)); add(w0, (1 - a) * (1 - b) * (1 - old)); add('passeia', (1 - a) * (1 - b) * old); if (v0 < v1 * 0.8) { add(mid, a * (1 - A) * (1 - b)); add('pressa', A * (1 - b)); } else add('pressa', a * (1 - b)); add('trote', b * (1 - c)); add('corre', b * c); turn = clamp(an, -1, 1) * mv; } else if (way === 1) { add('tras', 1); turn = clamp(wrapPi(an - Math.PI), -0.9, 0.9) * mv; } else { add('lado', 1); turn = clamp(wrapPi(an - (way === 2 ? 1 : -1) * 1.5708), -0.6, 0.6) * mv; }
      let v = 0, L = 0; for (const [c, w] of M) { v += c.v * leg * w; L += c.v * c.t * leg * w; } const cw = cr > 0 ? clip(way === 1 ? 'agacha_tras' : 'agacha') : null; if (cw) { v = lerp(v, cw.v * leg, cr); L = lerp(L, cw.v * cw.t * leg, cr); }
      const k = clamp(Math.pow(Math.max(s, 0.1) / v, s > v ? 0.5 : 0.62), 0.34, 1.42); if (this.mw < 0.2 && go && this.pz === 0) { /* the first step is taken by the foot that is further behind */ const a = this.pins[0], b = this.pins[1], lead = a.Z * this.vz + a.X * this.vx > b.Z * this.vz + b.X * this.vx ? 1 : 0, c = M[0][0]; this.phase = fr(c.off[lead] - 0.03 + (fm ? 0.5 : 0)); } this.pz = go ? 1 : 0; this.phase = fr(this.phase + (dt * s) / (L * k)); const p = this.phase; let top = M[0], t = 0; gh[0] = gh[1] = gh[2] = 0; for (const m of M) { const [c, w] = m; t += w; lay(c, p * c.n, w / t, gq, gh, null, fm); if (w > top[1]) top = m; } if (cw && way < 2) lay(cw, p * cw.n, cr, gq, gh); else if (cw) { gh[1] -= 0.27 * cr; }
      // slow steps are small steps: the trunk and the arms calm down with them
      const calm = mv * lerp(0.25, 1, sat((k - 0.34) / 0.6)); fade(q, gq, mv, calm, TOP); for (let i = 0; i < 3; i++) H[i] += (gh[i] - H[i]) * mv; if (mv > 0.5) { fc = top[0]; ff = p * fc.n; if (cw && cr > 0.5 && way < 2) { fc = cw; ff = p * cw.n; fm = false; } } else fm = false; this.warp = lerp(1, k, mv); this.wx = s > 0.05 ? this.vx / s : 0; this.wz = s > 0.05 ? this.vz / s : 1;
      if (lc) lay(lc, this.loopT * lc.fps, lw * mv * 0.85, q, null, TOP);
    } else this.pz = 0;
    for (let i = 0; i < 2; i++) this.con[i] = planted(fc, ff, i, fm); for (let i = 0; i < 3; i++) H[i] *= kk;
    // legs that point where the body goes while the chest keeps facing ahead; leaning into turns, starts and stops
    if (turn) { r.add(hips, 0, turn * 0.86, 0); r.add(spine, 0, -turn * 0.4, 0); r.add(chest, 0, -turn * 0.4, 0); } this.bank += (clamp(this.yr * s * 0.045, -0.26, 0.26) - this.bank) * damp(6, dt); const lean = clamp(this.acc * (this.acc > 0 ? 0.014 : 0.012), -0.15, 0.15) * smooth(0.4, 2.5, s + Math.abs(this.acc) * 0.1); r.add(hips, lean, 0, -this.bank); r.add(head, -lean * 0.6, 0, this.bank * 0.6); if (!go) r.add(chest, 0, clamp(this.yr * 0.05, -0.2, 0.2), 0); const sp = this.style.stoop; if (sp) { r.add(spine, sp * 0.45); r.add(chest, sp * 0.65); r.add(neck, -sp * 0.3); r.add(head, -sp * 0.55); } const dip = this.land * smooth(0, 0.07, this.lt) * (this.act === 'pouso' ? 0.05 : 0.2); H[1] -= dip; if (dip > 0.02) r.add(spine, dip * 0.8);
    for (let i = 0; i < 2; i++) r.grip(i, lerp(0.34, 0.72, this.g) + this.gd * 0.6 * (1 - this.g)); this.legs = true; this.gw = this.lw * (1 - mv); if (this.loop && !lc && this.lw > 0) this.gesture(this.lw * (this.loop === 'sentado' || this.loop === 'deitado' ? 1 : 1 - mv * 0.8)); this.action(mv);
  }
  /** Recording for the current loop; people change it when it is over. */
  private pick(dt: number): Clip | null {
    const L = this.loop, set = L ? LOOPS[L] : null; if (!set) { if (L || this.lw <= 0) { this.loopFor = ''; this.loopC = null; } return this.loopC; } this.loopT += dt; if (this.loopFor !== L || !this.loopC || (this.loopLeft -= dt) < 0) { const again = this.loopFor === L, c = clip(set[(Math.random() * set.length) | 0]); if (c !== this.loopC || !again) { if (again) this.ease(0.6); this.loopT = L === 'acena' || L === 'medo' ? 0 : Math.random() * (c.n / c.fps); } this.loopC = c; this.loopFor = L; this.loopLeft = L === 'danca' ? 45 : (c.n / c.fps) * (1 + Math.floor(Math.random() * 2)); } return this.loopC;
  }
  /** Pins the feet: the heel, then the ball of the foot stays where it landed until the recording lifts it, whatever the body does above. */
  private feet(dt: number) {
    const r = this.r, d = r.d, P = r.P, W = r.W, mv = this.mw, H = d.h, m = this.moved, a = m ? m[2] : this.yr * dt, ca = Math.cos(a), sa = Math.sin(a), mx = m ? m[0] : this.vx * dt, mz = m ? m[1] : this.vz * dt, cx = P[hips * 3], cz = P[hips * 3 + 2], L = (d.L1 + d.L2) * 0.9985; let need = 0; if (mx * mx + mz * mz > 1) for (const p of this.pins) { p.on = false; p.ox = p.oz = p.oy = 0; }
    for (let i = 0; i < 2; i++) {
      const F = this.pins[i], up = i ? thighR : thighL, o = (up + 2) * 3, e = (up + 2) * 4, gy = i ? this.gr : this.gl, down = this.con[i]; let x = P[o], z = P[o + 2], lift = 0; if (this.warp !== 1) { const u = ((x - cx) * this.wx + (z - cz) * this.wz) * (this.warp - 1); x += this.wx * u; z += this.wz * u; } const fy = Math.atan2(2 * (W[e] * W[e + 2] + W[e + 3] * W[e + 1]), 1 - 2 * (W[e] * W[e] + W[e + 1] * W[e + 1]));
      if (F.on) { const qx = F.x - mx, qz = F.z - mz; F.x = qx * ca - qz * sa; F.z = qx * sa + qz * ca; F.yaw -= a; F.oy = clamp(wrapPi(F.yaw - fy), -0.8, 0.8); F.yaw = fy + F.oy; } if (!down) F.oy *= Math.exp(-dt * 9);
      if (F.oy) { const h = F.oy / 2; tmp[0] = 0; tmp[1] = Math.sin(h); tmp[2] = 0; tmp[3] = Math.cos(h); qMul(W, e, tmp, 0, W, e); } qRot(va, 0, W, e, 0, -d.ank, -0.045 * H); qRot(vb, 0, W, e, 0, -d.ank, 0.128 * H);
      // the point that rolls on the ground: heel or ball, whichever is lower
      const ball = F.ball ? vb[1] < va[1] + 0.006 : vb[1] < va[1] - 0.006, c = ball ? vb : va, q = ball ? va : vb; if (F.on && ball !== F.ball) { F.x += c[0] - q[0]; F.z += c[2] - q[2]; } F.ball = ball; x += c[0]; z += c[2];
      if (mv < 0.35 && down && F.on) { /* standing: a foot that ended up in a bad place takes a small step */ const G = this.pins[1 - i], er = Math.hypot(F.x - x, F.z - z) + Math.abs(F.oy) * 0.22, eg = G.on ? Math.hypot(G.ox, G.oz) + Math.abs(G.oy) * 0.22 : 0; if (F.st < 0 && G.st < 0 && er > 0.1 && er >= eg) F.st = 0; if (F.st >= 0) { F.st += dt / 0.28; const k = F.st >= 1 ? 1 : damp(5 + 26 * F.st, dt); F.x += (x - F.x) * k; F.z += (z - F.z) * k; F.yaw += wrapPi(fy - F.yaw) * k; lift = 0.05 * Math.sin(Math.PI * Math.min(1, F.st)); if (F.st >= 1) { F.st = -1; this.steps?.(i, 0.4); } } } else if (mv >= 0.35) F.st = -1;
      if (down) { if (!F.on) { F.on = true; F.x = x + F.ox; F.z = z + F.oz; F.yaw = fy + F.oy; if (mv > 0.4 && !F.down) this.steps?.(i, Math.hypot(this.vx, this.vz)); } let dx = F.x - x, dz = F.z - z; const l = Math.hypot(dx, dz), lim = (mv > 0.35 ? 0.24 : 0.42) * H; if (l > lim) { dx *= lim / l; dz *= lim / l; F.x = x + dx; F.z = z + dz; } F.ox = dx; F.oz = dz; } else { F.on = false; const k = Math.exp(-dt * 9); F.ox *= k; F.oz *= k; } F.down = down; F.X = x; F.Z = z;
      // the sole touches the ground and never goes through it
      const g = gy - c[1]; let y = P[o + 1] + gy + lift; y = down && !lift ? g : Math.max(y, g + 0.004); F.y = F.y === 0 ? y : y + (F.y - y) * Math.exp(-dt * 34); y = Math.max(F.y, g - 0.004); x += F.ox - c[0]; z += F.oz - c[2]; this.tx[i * 3] = x; this.tx[i * 3 + 1] = y; this.tx[i * 3 + 2] = z;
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
  private freefall() { const r = this.r, t = this.t, w = (a: number) => 0.06 * Math.sin(t * 7 * a + a * 9); r.hip[1] = -0.1; r.set(hips, 1.35 + w(1), 0, this.ride.turn * -0.35 + w(1.3)); r.set(spine, -0.2); r.set(chest, -0.18 + w(0.9)); r.set(neck, -0.4); r.set(head, -0.45); for (let i = 0; i < 2; i++) { r.arm(i, 0.35 + w(1.1 + i), 1.55 + w(0.8 + i), 0); r.elbow(i, 1.0 + w(1.4)); r.grip(i, 0.1); const th = i ? thighR : thighL, s = i ? -1 : 1; r.set(th, 0.25 + w(1.2 + i), 0, s * 0.32); r.set(th + 1, 0.9 + w(1.5 + i)); r.set(th + 2, 0.7); } }
  private canopy() { const r = this.r, t = this.t, n = this.ride.turn, b = this.ride.lean, sw = Math.sin(t * 1.4) * 0.05; r.set(hips, -0.1 - b * 0.25 + sw, 0, n * 0.12); r.set(spine, 0.05); r.set(head, 0.1); for (let i = 0; i < 2; i++) { const pull = sat(b + (i ? -n : n) * 0.8); r.arm(i, 2.85 - pull * 0.9, 0.22 + pull * 0.15, 0); r.elbow(i, 0.25 + pull * 1.5); r.grip(i, 1); const th = i ? thighR : thighL; r.set(th, -0.35 - b * 0.4 + sw * (i ? 2 : -1), 0, (i ? -1 : 1) * 0.06); r.set(th + 1, 0.45 - b * 0.2); r.set(th + 2, 0.35); } }
  private swimming(dt: number) {
    const r = this.r, q = r.q, H = r.hip, s = Math.hypot(this.vx, this.vz), k = (this.sg += (sat((s - 0.5) / 0.7) - this.sg) * damp(3.5, dt)), f = smooth(1.5, 2.6, s), c = clip('crawl'), b = clip('peito'), kk = r.d.hipY / REF.hip; this.phase = fr(this.phase + dt * lerp(0.42, lerp(0.5, 0.42 + s * 0.09, f), k)); const p = this.phase; lay(b, p * b.n, 1, q, H); if (f > 0) lay(c, p * c.n, f * k, q, H); H[0] *= kk * k; H[2] *= kk * k; H[1] = lerp(-0.06 + 0.03 * Math.sin(p * TAU), H[1] * kk + 0.05, k); r.add(head, -0.35 * k, 0, 0); r.add(hips, -this.swim * 0.4 * k, 0, 0);
    // treading water: upright, the arms scull in front and the legs pedal
    if (k < 1) this.overlay(1 - k, ALLB, () => { const t = this.t; r.set(hips, 0.16, 0.05 * Math.sin(t * 1.3), 0); r.set(spine, 0.06); r.set(chest, 0.04, 0.06 * Math.sin(t * 1.3 + 1), 0); r.set(neck, -0.06); r.set(head, -0.1); for (let i = 0; i < 2; i++) { const a = t * 2.5 + i * 0.5, sd = i ? -1 : 1, g = t * 4.2 + i * Math.PI, th = i ? thighR : thighL; r.set(i ? clavR : clavL, 0); r.arm(i, 0.95 + 0.12 * Math.sin(a * 2), 0.62 + 0.36 * Math.cos(a), 0.25 * Math.sin(a)); r.elbow(i, 0.8 + 0.25 * Math.sin(a)); r.set(i ? handR : handL, 0, 0, sd * 0.2 * Math.sin(a)); r.set(th, -0.62 + 0.34 * Math.sin(g), 0, sd * 0.14); r.set(th + 1, 0.95 + 0.42 * Math.cos(g)); r.set(th + 2, 0.55); } }); for (let i = 0; i < 2; i++) r.grip(i, 0.08);
  }

  // ---- vehicles
  private riding() {
    const r = this.r, d = r.d, k = this.ride, b = this.body, moto = b === 'moto' || b === 'garupa', jet = b === 'jet', stand = b === 'leme', br = Math.sin(this.t * 1.7) * 0.012; if (stand) { this.vx = this.vz = 0; this.stand(0.016); return; } r.hip[0] = 0; r.hip[1] = -d.hipY + 0.1 * d.h; r.hip[2] = moto || jet ? 0.02 : 0;
    const fw = moto ? (b === 'moto' ? 0.55 : 0.12) + k.tilt * 0.25 : jet ? 0.32 : -0.16; r.set(hips, fw * 0.5 - (moto || jet ? 0 : 0.06), 0, k.lean * 0.35); r.set(spine, fw * 0.35 + br, 0, k.lean * 0.3); r.set(chest, fw * 0.25 + 0.05, k.turn * 0.06, 0); r.set(neck, -fw * 0.55 - (moto ? 0 : -0.1), 0, -k.lean * 0.3); r.set(head, -fw * 0.4, k.turn * 0.25, -k.lean * 0.3);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, th = i ? thighR : thighL; if (moto || jet) { r.set(th, -1.3, 0, s * 0.42); r.set(th + 1, 1.75); r.set(th + 2, 0); } else { r.set(th, -1.42 + (i ? -0.04 : 0.03), 0, s * 0.1); r.set(th + 1, 1.15); r.set(th + 2, -0.1); } r.arm(i, 0.55, 0.2, 0); r.elbow(i, 1.1); r.grip(i, 0.75); if (b === 'carona' || b === 'garupa') { r.arm(i, b === 'garupa' ? 0.7 : 0.45, 0.1, -0.2); r.elbow(i, b === 'garupa' ? 1.15 : 0.95); r.grip(i, 0.3); } }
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
        case 'sentado': r.arm(0, 0.35, 0.12); r.elbow(0, 0.85); r.arm(1, 0.35, 0.12); r.elbow(1, 0.85); r.set(chest, 0.06, 0.1 * Math.sin(t * 0.4), 0); break;
        case 'deitado': for (let i = 0; i < 2; i++) { r.arm(i, 0.1, i ? 0.35 : 2.4); r.elbow(i, i ? 0.25 : 1.7); r.grip(i, 0.2); } break;
      }
    });
    if (L === 'sentado') { const c = clip('sentado'), d = r.d; lay(c, t * c.fps * 0.5, w, r.q, null, LOW); r.hip[1] = lerp(r.hip[1], -d.hipY + 0.5, w); r.hip[2] = lerp(r.hip[2], -0.1, w); if (w > 0.5) this.con[0] = this.con[1] = true; }
    if (L === 'deitado') { this.legs = false; r.hip[1] = -r.d.hipY + 0.13; r.set(hips, -Math.PI / 2 + 0.02, 0, 0); r.set(spine, 0); r.set(chest, 0.04); r.set(head, 0.25, 0.3 * Math.sin(this.wob), 0); r.set(thighL, -0.05, 0, 0.06); r.set(shinL, 0.05); r.set(thighR, -0.75, 0, -0.05); r.set(shinR, 1.35); r.set(footL, 0.5); r.set(footR, 0.15); }
    if (L === 'medo' && this.crouch < 0.5) this.crouch = 0.8;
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

  /** Inverse kinematics after the forward pass: feet, then hands on weapons, phones, wheels. */
  private solve(dt: number) {
    const r = this.r, P = r.P, w = this.blend, b = this.body; if (this.far) return; if (this.legs) this.feet(dt); else for (const p of this.pins) { p.on = false; p.ox = p.oz = p.oy = p.y = 0; } if (b === 'degrau') { this.hang(w); return; } if (b === 'volante' || b === 'manche' || b === 'moto' || b === 'jet' || b === 'leme' || b === 'carona' || b === 'garupa') { this.drive(w); return; }
    if (this.loop && !this.act && b === 'pe') this.posed(this.gw * w); const h = this.hold, k = this.hw * w; if (!h || (this.act && this.act !== 'atira' && this.act !== 'dano' && this.act !== 'recarrega') || b === 'escala' || b === 'nado') return; const A = this.aim, cx = (P[armL * 3] + P[armR * 3]) / 2, cy = (P[armL * 3 + 1] + P[armR * 3 + 1]) / 2, cz = (P[armL * 3 + 2] + P[armR * 3 + 2]) / 2, a = this.aimW, rx = A[2], rz = -A[0], rl = Math.hypot(rx, rz) || 1, lx = rx / rl, lz = rz / rl, kick = this.recoil;
    // (lx, lz) points to the left of the aiming direction
    const at = (f: number, l: number, u: number): [number, number, number] => [cx + A[0] * f + lx * l, cy + A[1] * f + u, cz + A[2] * f + lz * l], sw = Math.sin(this.t * 1.6) * 0.004;
    if (h === 'pistola' || h === 'sinal') { if (a > 0) { const [x, y, z] = at(0.5 - kick * 0.09, -0.03, 0.05 + sw + kick * 0.03); this.reach(1, x, y, z, a * k, -lx * 0.5, -1, -lz * 0.5, A[0], A[1] + kick * 0.35, A[2], 0, 1, 0); const [u, v, q] = at(0.47 - kick * 0.09, 0.035, 0.015 + sw + kick * 0.03); this.reach(0, u, v, q, a * k, lx * 0.7, -1, lz * 0.7, A[0] - lx * 0.55, A[1] + 0.25, A[2] - lz * 0.55, 0, 1, 0); } r.grip(1, 0.95, 0.5); r.tail(handR + 1, 3); }
    else if (h === 'fuzil') {
      const g = 0.23 - kick * 0.05, lo = 1 - a, [x, y, z] = at(g, -0.12, -0.06 + sw), [u, v, q] = at(0.56 - kick * 0.05, -0.02, -0.055 + sw), dx = lerp(A[0], lx * 0.62 + A[0] * 0.3, lo), dy = lerp(A[1], -0.55, lo), dz = lerp(A[2], lz * 0.62 + A[2] * 0.3, lo), dl = Math.hypot(dx, dy, dz); const X = lerp(x, cx - lx * 0.13 + A[0] * 0.16, lo), Y = lerp(y, cy - 0.27, lo), Z = lerp(z, cz - lz * 0.13 + A[2] * 0.16, lo); this.reach(1, X, Y, Z, k, -lx * 0.9 - A[0] * 0.3, -0.8, -lz * 0.9 - A[2] * 0.3, dx / dl, dy / dl + kick * 0.12, dz / dl, 0, 1, 0);
      this.reach(0, lerp(u, X + (dx / dl) * 0.33, lo), lerp(v, Y + (dy / dl) * 0.33 + 0.01, lo), lerp(q, Z + (dz / dl) * 0.33, lo), k, lx * 0.6, -1, lz * 0.6, dx / dl - lx * 0.5, dy / dl + 0.35, dz / dl - lz * 0.5, lx, 0.4, lz); r.grip(1, 0.9, 0.45); r.grip(0, 0.7); r.tail(handR + 1, 3); r.tail(handL + 1, 3);
    } else if (h === 'celular') { this.reach(1, cx - 0.04, cy - 0.18, cz + 0.3, k, -0.8, -1, -0.1, 0.35, 0.55, 0.75, -0.89, 0.21, 0.26); this.r.grip(1, 0.55); r.tail(handR + 1, 3); }
    else if (h === 'ligar') { const H = P.subarray(head * 3, head * 3 + 3); this.reach(1, H[0] - 0.095, H[1] + 0.03, H[2] + 0.03, k, -1, -0.7, 0.3, 0.12, 0.95, -0.12, 0.2, 0, -1); r.grip(1, 0.6); r.tail(handR + 1, 3); }
    else if (h === 'filmar') { this.reach(1, cx - 0.045, cy + 0.06, cz + 0.4, k, -0.8, -1, 0, 0.1, 1, 0.06, -1, 0.1, 0); this.reach(0, cx + 0.06, cy - 0.07, cz + 0.36, k, 0.8, -1, 0, -0.35, 0.9, 0.12, 0.93, 0.35, 0); r.grip(1, 0.5); r.grip(0, 0.45); r.tail(handR + 1, 3); r.tail(handL + 1, 3); }
    else if (h === 'caixa') { this.reach(1, cx - 0.2, cy - 0.34, cz + 0.32, k, -0.8, -0.6, -0.5, 0.3, 0.1, 0.9, 0, 1, 0); this.reach(0, cx + 0.2, cy - 0.34, cz + 0.32, k, 0.8, -0.6, -0.5, -0.3, 0.1, 0.9, 0, 1, 0); }
    else if (h === 'lanterna') this.reach(1, cx - 0.14 + A[0] * 0.3, cy - 0.12, cz + A[2] * 0.34, k, -0.7, -1, -0.3, A[0], A[1], A[2], 0, 1, 0);
    else if (h === 'taco') { r.grip(1, 1); r.tail(handR + 1, 3); }
    else if (h === 'escada') { const q = this.grab[1]; this.clutch(1, q[0], q[1], q[2], k, -0.9, -0.55, -0.35, 0.25, -0.95, 0.1, 0, 0.1, 1, 0.9); }
    else if (h === 'trilhos') for (let i = 0; i < 2; i++) { const q = this.grab[i], sd = i ? -1 : 1; this.clutch(i, q[0], q[1], q[2], k, sd * 0.8, -1, -0.2, -sd * 0.35, 0.1, 0.93, 0, 1, 0.05, 0.92); }
  }
  /** Gestures in which the hands rest on the body. */
  private posed(w: number) {
    if (w <= 0) return; const P = this.r.P, r = this.r, cx = (P[armL * 3] + P[armR * 3]) / 2, cy = (P[armL * 3 + 1] + P[armR * 3 + 1]) / 2, cz = (P[armL * 3 + 2] + P[armR * 3 + 2]) / 2, F = r.d.female ? 0.035 : 0.01, hx = P[hips * 3], hy = P[hips * 3 + 1], hz = P[hips * 3 + 2], br = Math.sin(this.t * 1.7 + this.wob) * 0.004;
    switch (this.loop) {
      case 'bracos': case 'encostado': this.reach(0, cx - 0.115, cy - 0.25 + br, cz + 0.17 + F, w, 0.9, -0.55, 0.15, -1, 0.12, -0.12, 0, 1, 0.1); this.reach(1, cx + 0.105, cy - 0.21 + br, cz + 0.215 + F, w, -0.9, -0.55, 0.15, 1, 0.1, -0.25, 0, 1, 0.1); r.grip(0, 0.35); r.grip(1, 0.35); r.tail(handL + 1, 3); r.tail(handR + 1, 3); break;
      case 'cintura': for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.reach(i, hx + s * 0.175, hy + 0.1, hz + 0.035, w, s, 0.05, -0.35, -s * 0.35, -0.45, 0.8, 0, 0.8, -0.6); } break;
      case 'chora': for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.reach(i, P[head * 3] + s * 0.05, P[head * 3 + 1] - 0.02, P[head * 3 + 2] + 0.13, w, s * 0.6, -1, 0.1, -s * 0.15, 1, -0.15, s * 0.9, 0, -0.4); } break;
      case 'sentado': for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, k = (i ? shinR : shinL) * 3; this.reach(i, P[k] * 0.9 + s * 0.02, P[k + 1] + 0.085, P[k + 2] - 0.1, w, s, -0.4, -0.5, -s * 0.15, -0.25, 1, -s, 0.3, 0); } break;
    }
  }
  /** Moves a hand to (x,y,z) with weight w; (px..) elbow side; (ax..) pointing direction, (ux..) thumb side. */
  private reach(side: number, x: number, y: number, z: number, w: number, px: number, py: number, pz: number, ax: number, ay: number, az: number, ux: number, uy: number, uz: number) {
    if (w <= 0.001) return; const r = this.r, P = r.P, W = r.W, up = side ? armR : armL, hd = up + 2, i = hd * 4; for (let k = 0; k < 4; k++) sv[k] = W[i + k]; const l = Math.hypot(ax, ay, az) || 1; r.ik(up, lerp(P[hd * 3], x, w), lerp(P[hd * 3 + 1], y, w), lerp(P[hd * 3 + 2], z, w), px, py, pz); r.hand(side, ax / l, ay / l, az / l, ux, uy, uz); if (w < 1) mixTo(sv, 0, W, i, w); r.tail(hd + 1, 3);
  }
  /** Closes a hand around a bar that passes through (x,y,z): fingers along a, thumb towards u. */
  private clutch(i: number, x: number, y: number, z: number, w: number, px: number, py: number, pz: number, ax: number, ay: number, az: number, ux: number, uy: number, uz: number, k = 0.92) {
    const sd = i ? -1 : 1; let l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; const d = ux * ax + uy * ay + uz * az; ux -= ax * d; uy -= ay * d; uz -= az * d; l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const mx = -sd * (uy * az - uz * ay), my = -sd * (uz * ax - ux * az), mz = -sd * (ux * ay - uy * ax);
    this.reach(i, x - ax * 0.074 - mx * 0.028, y - ay * 0.074 - my * 0.028, z - az * 0.074 - mz * 0.028, w, px, py, pz, ax, ay, az, ux, uy, uz); this.r.grip(i, k * w + 0.3 * (1 - w)); this.r.tail((i ? handR : handL) + 1, 3);
  }
  private drive(w: number) {
    const r = this.r, k = this.ride, b = this.body, s = k.seat, ox = -s[0], oy = -s[1], oz = -s[2], h = r.d.h; if (b === 'moto' || b === 'jet' || b === 'garupa') {
      // the bars turn with the fork: around a tilted axis through the steering head on the motorbike, not at all on the jet ski
      const tu = b === 'moto' ? k.turn : 0, c = Math.cos(tu), q = Math.sin(tu), AY = 0.971, AZ = -0.238, spin = (v: Arr, x: number, y: number, z: number) => { const d = (y * AY + z * AZ) * (1 - c); v[0] = x * c + (AY * z - AZ * y) * q; v[1] = y * c + AZ * x * q + AY * d; v[2] = z * c - AY * x * q + AZ * d; };
      for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1; if (k.bars && b !== 'garupa') { const p = k.bars[i]; spin(va, p[0], p[1] - 0.86, p[2] - 0.42); spin(vb, sd * 0.44, -0.42, 0.79); spin(vc, -sd * 0.87, 0.02, 0.49); this.clutch(i, va[0] + ox, va[1] + 0.86 + oy, va[2] + 0.42 + oz, w, sd * 0.8, -0.35, -0.4, vb[0], vb[1], vb[2], vc[0], vc[1], vc[2]); } const g = k.pegs?.[i] ?? [sd * 0.24, s[1] - 0.5, s[2] + 0.2]; r.ik(i ? thighR : thighL, g[0] + ox, g[1] + oy + r.d.ank * 0.9, g[2] + oz - 0.03, sd * 0.45, 0.5, 1); this.flat(i, 0.05); } return;
    }
    for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1; if (b !== 'leme') { const f0 = k.floor ?? Math.max(s[1] - 0.31, 0.16), fl = f0 + oy + r.d.ank * 0.95, dz = (b === 'carona' ? 0.5 : 0.58) * h + clamp(0.31 - s[1] + f0, 0, 0.2) * 0.75 + (i ? 0.03 : 0); r.ik(i ? thighR : thighL, sd * 0.1, fl, dz, sd * 0.15, 0.6, 0.6); this.flat(i, -0.45); } }
    if (b === 'carona') return; const st = k.steer ?? [s[0], s[1] + 0.42, s[2] + 0.44]; if (b === 'manche') {
      const H = k.hands ?? [[s[0] + 0.24, s[1] + 0.14, s[2] + 0.4], [s[0], s[1] + 0.26, s[2] + 0.42]], yoke = k.grip === 'manche', col = k.grip === 'coletivo', L = H[0], Q = H[1], tu = k.turn, ti = k.tilt; this.clutch(1, Q[0] + ox + (yoke ? -tu * 0.01 : tu * 0.03), Q[1] + oy + (yoke ? tu * 0.05 : 0), Q[2] + oz - ti * 0.04, w, -0.7, -0.75, -0.2, 0.18, -0.12, 0.97, 0.1, 1, 0.12);
      if (yoke) this.clutch(0, L[0] + ox - tu * 0.01, L[1] + oy - tu * 0.05, L[2] + oz - ti * 0.04, w, 0.7, -0.75, -0.2, -0.18, -0.12, 0.97, -0.1, 1, 0.12); else if (col) this.clutch(0, L[0] + ox, L[1] + oy, L[2] + oz, w, 0.8, -0.3, -0.4, -0.75, -0.62, 0.2, -0.05, 0.32, 0.95); else this.clutch(0, L[0] + ox, L[1] + oy, L[2] + oz, w, 0.8, -0.5, -0.2, -0.35, -0.3, 0.9, 0, 0.9, 0.3); return;
    }
    // hands at ten to three on a wheel tilted towards the driver, sliding as it turns
    const R = k.helm?.[0] ?? 0.175, tl = k.helm?.[1] ?? 0.454, turn = clamp(k.turn, -1.1, 1.1) * 1.1, cl = Math.cos(tl), sl = Math.sin(tl), fi = Math.min(tl * 0.95 + 0.12, 1.1), cf = Math.cos(fi), sf = Math.sin(fi); for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, a = (i ? Math.PI - 0.22 : 0.22) - turn, ca = Math.cos(a), sa = Math.sin(a), rx = ca, ry = sa * cl, rz = sa * sl; this.clutch(i, st[0] + ox + rx * R, st[1] + oy + ry * R, st[2] + oz + rz * R, w, sd, -0.7, -0.1, -rx * sf, -sl * cf - ry * sf, cl * cf - rz * sf, -sd * sa, sd * ca * cl, sd * ca * sl);
    }
  }
  private flat(i: number, pitch: number) { const e = i ? footR : footL; qEuler(tmp, 0, pitch, (i ? -1 : 1) * 0.12, 0); for (let k = 0; k < 4; k++) this.r.W[e * 4 + k] = tmp[k]; this.r.bone(e + 1); }

  private headLook(dt: number) {
    const L = this.look; let y = 0, p = 0; if (this.aimW > 0.3 && this.hold) { y = Math.atan2(this.aim[0], this.aim[2]); p = -Math.asin(clamp(this.aim[1], -1, 1)); } else if (L) { y = Math.atan2(L[0], L[2]); p = -Math.atan2(L[1] - this.r.d.hipY * 1.72, Math.hypot(L[0], L[2])); if (Math.abs(y) > 2.1) y = 0; } else if (this.body === 'pe' && !this.loop) { y = 0.18 * Math.sin(this.t * 0.31 + this.wob) * Math.sin(this.t * 0.17); } const k = damp(6, dt); this.lx += (clamp(y, -1.25, 1.25) - this.lx) * k; this.ly += (clamp(p, -0.6, 0.6) - this.ly) * k; const r = this.r, a = this.aimW; if (a > 0 && this.hold && this.body === 'pe') { const off = this.hold === 'fuzil' ? -0.35 : -0.05; r.add(spine, this.ly * 0.25 * a, (this.lx + off) * 0.45 * a, 0); r.add(chest, this.ly * 0.3 * a, (this.lx + off) * 0.5 * a, 0); r.add(neck, this.ly * 0.2 * a, -off * 0.5 * a, 0); r.add(head, this.ly * 0.25 * a, -off * 0.45 * a, 0); if (a >= 1) return; } const w = 1 - a; r.add(chest, 0, this.lx * 0.12 * w, 0); r.add(neck, this.ly * 0.35 * w, this.lx * 0.36 * w, 0); r.add(head, this.ly * 0.5 * w, this.lx * 0.46 * w, 0);
  }
  /** Blinking, glances, speech and mood: smile above zero, frown below. */
  private face(dt: number) {
    const r = this.r, t = this.t, S = r.d.smile, m = r.mv; this.blinkT -= dt; if (this.blinkT < -0.16) this.blinkT = 1.6 + Math.random() * 3.6; const shut = this.blinkT < 0 ? Math.sin((Math.PI * Math.min(0.16, -this.blinkT)) / 0.16) : 0, k = clamp(this.mood, -1, 1), up = Math.max(0, k), dn = Math.max(0, -k), tk = this.talk > 0 ? this.talk : 0, a = Math.max(0, Math.sin(t * 17) * Math.sin(t * 7.3 + 1)), o = Math.max(0, Math.sin(t * 11.3 + 2) * Math.sin(t * 4.1));
    r.set(lids, 0.57 * Math.max(shut, 0.16 * dn + 0.1 * up)); r.set(jaw, tk * (0.03 + 0.15 * a + 0.05 * o)); const w = up * 0.9 + tk * 0.25 * o - dn * 0.55, lift = tk * 0.5 * a + up * 0.25, br = 0.35 * tk * Math.max(0, Math.sin(t * 1.9)) + 0.25 * up - 0.75 * dn;
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, c = (i ? B.lipR : B.lipL) * 3, e = (i ? B.browR : B.browL) * 3; m[c] = s * S[0][0] * w; m[c + 1] = S[0][1] * w; m[c + 2] = S[0][2] * w; m[e + 1] = S[2][1] * br; r.set(i ? B.browR : B.browL, 0, 0, s * 0.16 * dn); } const u = B.lipU * 3; m[u] = S[1][0] * lift; m[u + 1] = S[1][1] * lift; m[u + 2] = S[1][2] * lift;
    const g = this.look ? 0.2 : 1, n = Math.floor(t * 0.8), e = 0.16 * Math.sin(n * 5.1) * g, f = 0.06 * Math.sin(n * 3.7) * g; r.set(eyeL, f, e, 0); r.set(eyeR, f, e, 0); r.set(hair, 0.05 * this.g * Math.sin(this.phase * TAU * 2), 0.04 * this.g * Math.sin(this.phase * TAU), 0);
  }
}
/** Normalised blend of quaternions: b = mix(a, b, w), both at the same offset. */
function mix(a: Arr, b: Arr, i: number, w: number) { mixTo(a, i, b, i, w); }
function mixTo(a: Arr, i: number, b: Arr, j: number, w: number) { const s = a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2] + a[i + 3] * b[j + 3] < 0 ? -1 : 1; let l = 0; for (let k = 0; k < 4; k++) { const v = a[i + k] * (1 - w) * s + b[j + k] * w; b[j + k] = v; l += v * v; } l = 1 / (Math.sqrt(l) || 1); for (let k = 0; k < 4; k++) b[j + k] *= l; }
export { wrapPi, qRot, qMul, shinL, shinR };
