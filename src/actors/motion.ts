// Procedural animation. Feet follow planted trajectories solved with inverse kinematics, so nobody skates; arms, gestures and weapons are layered on top.
import { approach, clamp, damp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import { B, NB, Rig, qAxis, qEuler, qMul, qRot, type Arr, type RigDef } from './rig.ts';

export type Hold = '' | 'pistola' | 'fuzil' | 'taco' | 'sinal' | 'celular' | 'ligar' | 'filmar' | 'sacola' | 'caixa' | 'lanterna' | 'escada' | 'trilhos';
export type Loop = '' | 'conversa' | 'bracos' | 'cintura' | 'maos' | 'medo' | 'danca' | 'sentado' | 'deitado' | 'encostado' | 'fuma' | 'acena' | 'trabalha' | 'chora' | 'pesca' | 'amarrado';
export type Act = '' | 'soco1' | 'soco2' | 'soco3' | 'chute' | 'taco' | 'atira' | 'recarrega' | 'lanca' | 'pega' | 'dano' | 'aponta' | 'festeja' | 'conserta' | 'empurra' | 'sim' | 'nao' | 'porta' | 'come';
const DUR: Record<string, number> = { soco1: 0.42, soco2: 0.42, soco3: 0.62, chute: 0.6, taco: 0.62, atira: 0.16, recarrega: 1.5, lanca: 0.7, pega: 0.8, dano: 0.4, aponta: 1.3, festeja: 1.6, conserta: 2.6, empurra: 0.6, sim: 0.9, nao: 1, porta: 0.55, come: 2.9 };
/** What the body is doing as a whole. */
export type Body = 'pe' | 'ar' | 'nado' | 'queda' | 'paraquedas' | 'escala' | 'degrau' | 'volante' | 'moto' | 'jet' | 'leme' | 'manche' | 'carona' | 'garupa';
export interface Ride { seat: number[]; steer?: number[]; bars?: number[][]; pegs?: number[][]; /** height of the floor under the feet */ floor?: number; /** radius of the steering wheel and its slope from the vertical */ helm?: number[]; /** what the left and the right hand hold in a cockpit */ hands?: number[][]; grip?: string; turn: number; lean: number; tilt: number }

const { hips, spine, chest, neck, head, jaw, lids, clavL, armL, foreL, handL, fingL, clavR, armR, foreR, handR, thighL, shinL, footL, thighR, shinR, footR, hair, eyeL, eyeR } = B;
const V = [0, 0, 0], tmp = [0, 0, 0, 1], sv = new Float32Array(NB * 4), va = [0, 0, 0], vb = [0, 0, 0], vc = [0, 0, 0], TAU = Math.PI * 2, fr = (x: number) => x - Math.floor(x);
const UPPER = [spine, chest, neck, head, clavL, armL, foreL, handL, fingL, fingL + 1, fingL + 2, clavR, armR, foreR, handR, handR + 1, handR + 2, handR + 3, B.idxL, B.idx2L, B.idxR, B.idx2R];

export class Anim {
  r: Rig; t = Math.random() * 60; phase = Math.random(); body: Body = 'pe'; hold: Hold = ''; loop: Loop = ''; act: Act = ''; at = 0; side = 0; crouch = 0; /** aiming direction in model space and weight */ aim = [0, 0, 1]; aimW = 0; aiming = false; /** look target in model space (metres) or null */ look: Arr | null = null; talk = 0; mood = 0; ride: Ride = { seat: [0, 0.5, 0], turn: 0, lean: 0, tilt: 0 }; climb = 0; climbH = 1; swim = 0; /** on a ladder: distance climbed, speed, sine and cosine of its slope */ stair = { s: 0, v: 0, sn: 0.956, cs: 0.292 }; /** what the hands hold on to, in model space: left, right */ grab = [[0.2, 1.2, 0.4], [-0.2, 1.2, 0.4]]; /** ground height under each foot relative to the root */ gl = 0; gr = 0; steps: ((side: number, force: number) => void) | null = null;
  private vx = 0; private vz = 0; private py = 0; private yr = 0; private g = 0; private lx = 0; private ly = 0; private blinkT = 2; private lw = 0; private hw = 0; private cr = 0; private land = 0; private sg = 0; private from: Float32Array | null = null; private fromT = 0; private fromD = 1; private fromH = [0, 0, 0]; private wob = Math.random() * 9; private prevP = 0; recoil = 0; private hurt = [0, 0]; private bank = 0; private prevBody: Body = 'pe';
  constructor(d: RigDef) { this.r = new Rig(d); }
  play(a: Act) { this.act = a; this.at = 0; if (a === 'soco1' || a === 'soco2') this.side = a === 'soco1' ? 1 : 0; }
  get busy() { return this.act !== ''; }
  impact(v: number) { this.land = Math.min(1, v / 9); }
  flinch(x: number, z: number) { this.hurt[0] = x; this.hurt[1] = z; this.act = 'dano'; this.at = 0; }
  /** Starts from the current pose and eases into whatever comes next. */
  ease(d: number) { this.from = this.from ?? new Float32Array(NB * 4); this.from.set(this.r.q); this.fromH = [...this.r.hip]; this.fromT = 0; this.fromD = d; }

  /** vx, vz: velocity in the body's own frame (left, forward); yr: turning rate. */
  update(dt: number, vx: number, vz: number, yr: number) {
    const r = this.r, k = damp(12, dt); this.t += dt; if (this.body !== this.prevBody) { const quick = this.body === 'ar' || this.prevBody === 'ar'; if (!(this.fromT < this.fromD && this.from && this.fromD > 0.6)) this.ease(quick ? 0.14 : 0.3); this.prevBody = this.body; } this.vx += (vx - this.vx) * k; this.vz += (vz - this.vz) * k; this.yr += (yr - this.yr) * damp(7, dt); this.cr += (this.crouch - this.cr) * damp(9, dt); this.aimW = approach(this.aimW, this.aiming ? 1 : 0, dt * 5.5); this.lw = approach(this.lw, this.loop ? 1 : 0, dt * 3.5); this.hw = approach(this.hw, this.hold ? 1 : 0, dt * 5); this.land = Math.max(0, this.land - dt * 2.6); this.recoil *= Math.exp(-dt * 14); r.clear(); this.legs = false;
    switch (this.body) { case 'pe': this.stand(dt); break; case 'ar': this.air(); break; case 'nado': this.swimming(dt); break; case 'queda': this.freefall(); break; case 'paraquedas': this.canopy(); break; case 'escala': this.climbing(); break; case 'degrau': this.rungs(); break; default: this.riding(); }
    if (this.act) { this.at += dt; if (this.at > (DUR[this.act] ?? 0.5)) this.act = ''; } this.headLook(dt); this.face(dt);
    if (this.from && this.fromT < this.fromD) { this.fromT += dt; const w = smooth(0, 1, this.fromT / this.fromD), q = r.q, f = this.from; for (let i = 0; i < NB; i++) mix(f, q, i * 4, w); for (let i = 0; i < 3; i++) r.hip[i] = lerp(this.fromH[i], r.hip[i], w); this.blend = w; } else this.blend = 1;
    r.fk(); this.solve();
  }
  private blend = 1; private gw = 0; private legs = false; private ft = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]];

  // ---- on foot
  private stand(dt: number) {
    const r = this.r, d = r.d, H = d.h, s0 = Math.hypot(this.vx, this.vz), spin = Math.min(1, Math.abs(this.yr) * 0.28) * (s0 < 0.4 ? 1 : 0), s = Math.max(s0, spin * 0.7), dx = s0 > 0.15 ? this.vx / s0 : 0, dz = s0 > 0.15 ? this.vz / s0 : spin ? 0.0 : 1, mv = sat((s - 0.12) / 0.5), G = (this.g = smooth(2.1, 3.1, s)), R = smooth(4.6, 7, s), cr = this.cr, dw = this.loop === 'danca' ? 1 : 0;
    const C = lerp(0.74 + 0.43 * s, 1.3 + 0.37 * s, G) * H * (1 - cr * 0.15), duty = lerp(0.62, lerp(0.37, 0.28, R), G), S = s0 > 0.15 ? C * duty : 0, p0 = this.phase; this.phase = fr(this.phase + (mv ? (dt * Math.max(s, 0.5)) / C : 0)); const ph = this.phase, back = dz < -0.3 ? 0.35 : Math.max(0.4, Math.abs(dz)), a0 = lerp(0.34, 0.12, G) * back, a1 = lerp(0.72, 0.95, G) * back, lift = lerp(0.07, lerp(0.24, 0.36, R), G) * (spin && s0 < 0.4 ? 1.1 : 1), L = (d.L1 + d.L2) * lerp(0.9988, 0.994, Math.max(mv, cr)), ov = 0.5; let top = d.hipY - 0.003 - 0.009 * mv - cr * 0.3 - G * 0.035 - this.land * 0.22;
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, p = fr(ph + i * 0.5), f = this.ft[i], gy = i ? this.gr : this.gl; let c: number, y = 0, pt: number; if (p < duty) { const u = p / duty; c = S * (0.5 - u); pt = u < 0.18 ? -a0 * (1 - u / 0.18) : a1 * smooth(0.55, 1.02, u); } else { const u = (p - duty) / (1 - duty), m = (-ov * (1 - duty)) / duty, u2 = u * u, u3 = u2 * u; c = S * (-0.5 * (2 * u3 - 3 * u2 + 1) + m * (u3 - 2 * u2 + u) + 0.5 * (-2 * u3 + 3 * u2) + m * (u3 - u2)); y = lift * Math.sin(Math.PI * Math.pow(u, 0.78)); pt = a1 * 1.15 * (1 - smooth(0.12, 0.72, u)) - a0 * smooth(0.72, 1, u); if (i === 0 ? p0 > 0.9 && ph < 0.1 : false) this.steps?.(0, s); }
      const bx = sd * lerp(0.092, 0.055, G) * H + sd * cr * 0.05, ix = sd * 0.105 * H + sd * cr * 0.07, iz = (i ? -0.035 : 0.045) + cr * (i ? -0.2 : 0.16) + this.aimW * (i ? -0.11 : 0.13) * (1 - mv); pt *= mv; let X = lerp(ix, bx + dx * c, mv), Z = lerp(iz, dz * c + 0.015, mv), Y: number; const an = d.ank; if (pt > 0) { const cs = Math.cos(pt), sn = Math.sin(pt), b = 0.12 * H, h = an - 0.03; Z += b - b * cs + h * sn; Y = 0.03 + h * cs + b * sn; } else { const cs = Math.cos(pt), sn = Math.sin(pt), b = 0.05 * H; Z += -b + b * cs + an * sn; Y = an * cs - b * sn; } if (cr > 0.3 && i && mv < 0.5) { const q = (cr - 0.3) * 0.8 * (1 - mv); pt += q; Y += q * 0.1; }
      f[0] = X; f[1] = Y + y * mv + gy; f[2] = Z; f[3] = pt; f[4] = p < duty ? 1 : 0; if (y * mv < 0.1) { const hx = X - sd * 0.094 * H, q = L * L - hx * hx - Z * Z; if (q > 0) top = Math.min(top, f[1] + Math.sqrt(q) + d.hipY - d.thighY); } void X;
    }
    if (mv > 0.5) { if ((p0 < 0.5 && ph >= 0.5) || p0 > ph) this.steps?.(p0 > ph ? 0 : 1, s); } const c1 = Math.cos(TAU * ph), s1 = Math.sin(TAU * ph), bounce = -Math.cos(TAU * (2 * ph - duty)) * 0.03 * G * mv; this.py += (Math.min(top, d.hipY) - d.hipY - this.py) * damp(20, dt); const t = this.t, br = Math.sin(t * 1.7 + this.wob), sway = Math.sin(t * 0.43 + this.wob) * (1 - mv);
    r.hip[0] = 0.022 * s1 * mv * (1 - G * 0.6) + sway * 0.022; r.hip[1] = this.py + bounce; r.hip[2] = cr * -0.06; this.bank += (clamp(this.yr * s0 * 0.055, -0.3, 0.3) - this.bank) * damp(6, dt); const lean = (lerp(0.03, lerp(0.13, 0.24, R), G) * mv * (dz >= 0 ? 1 : -0.5) + cr * 0.42), pyaw = -0.11 * c1 * mv * dz * (1 + G * 0.6), roll = 0.05 * s1 * mv * (1 - G * 0.5) - sway * 0.025, F = d.female ? 1.35 : 0.9;
    r.set(hips, lean * 0.55, pyaw, roll * F - this.bank); r.set(spine, lean * 0.35 + 0.02 * br, -pyaw * 0.9, -roll * F * 0.8); r.set(chest, lean * 0.2 + br * 0.012 - 0.03, -pyaw * 1.15, -roll * 0.3); r.set(neck, -lean * 0.35 + 0.06, pyaw * 0.35, 0); r.set(head, -lean * 0.5 - 0.04, pyaw * 0.3, sway * 0.04);
    const A = lerp(0.36, lerp(0.72, 1.05, R), G) * mv * Math.min(1, s / 1.2), eb = lerp(0.16 + 0.06 * mv, lerp(1.35, 1.6, R), G); for (let i = 0; i < 2; i++) { const q = i ? c1 : -c1, out = lerp(d.female ? 0.075 : 0.105, 0.2, G); r.arm(i, A * q - lerp(0.02, 0.18, G) * mv + 0.03 * br * (1 - mv), out + cr * 0.1, lerp(0.2, 0.12, mv) + G * 0.35); r.elbow(i, eb + (q > 0 ? 0.35 : 0.12) * q * lerp(0.5, 0.7, G) * mv + cr * 0.35); r.set(i ? handR : handL, 0, 0, 0); r.grip(i, lerp(0.32, 0.75, G)); }
    this.legs = true; this.gw = dw ? 0 : this.lw * (1 - mv); if (dw) this.dance(); else if (this.loop && this.lw > 0) this.gesture(this.lw * (this.loop === 'sentado' || this.loop === 'deitado' ? 1 : 1 - mv * 0.8)); this.action(); void V;
  }
  private feet(w = 1) {
    const r = this.r, W = r.W; for (let i = 0; i < 2; i++) { const f = this.ft[i], up = i ? thighR : thighL, sd = i ? -1 : 1, en = up + 2, P = r.P; const x = lerp(P[en * 3], f[0], w), y = lerp(P[en * 3 + 1], f[1], w), z = lerp(P[en * 3 + 2], f[2], w); r.ik(up, x, y, z, sd * (0.16 + this.cr * 0.35), 0.05, 1); qEuler(tmp, 0, f[3], sd * 0.12, 0); for (let k = 0; k < 4; k++) sv[k] = W[en * 4 + k]; for (let k = 0; k < 4; k++) W[en * 4 + k] = tmp[k]; if (w < 1) mixTo(sv, 0, W, en * 4, w); r.set(en + 1, f[3] > 0 ? -f[3] * (f[4] ? 0.92 : 0.3) : 0); r.bone(en + 1); }
  }
  private air() { const r = this.r, t = this.t; r.hip[1] = -0.04; r.set(hips, 0.12, 0, 0); r.set(spine, 0.06); r.set(chest, 0.02, 0, 0); r.set(neck, -0.1); r.set(thighL, -0.95, 0.05, 0.05); r.set(shinL, 1.15); r.set(footL, 0.3); r.set(thighR, -0.15, -0.05, -0.05); r.set(shinR, 0.7); r.set(footR, 0.5); for (let i = 0; i < 2; i++) { r.arm(i, i ? 0.5 : -0.25, 0.75 + 0.08 * Math.sin(t * 9 + i), 0.2); r.elbow(i, 0.8); r.grip(i, 0.4); } this.action(); }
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
    const r = this.r, s = Math.hypot(this.vx, this.vz), k = (this.sg += (sat((s - 0.4) / 0.8) - this.sg) * damp(4, dt)); this.phase = fr(this.phase + dt * lerp(0.75, 0.62 + s * 0.12, k)); const p = this.phase * TAU, t = this.t; r.hip[1] = lerp(-0.02, 0.28, k); r.set(hips, lerp(0.12, 1.42 - this.swim * 0.4, k), 0, Math.sin(p) * 0.28 * k); r.set(spine, -0.05 * k, 0, 0); r.set(chest, -0.12 * k, Math.sin(p) * 0.3 * k, 0); r.set(neck, -0.35 * k); r.set(head, -0.45 * k, Math.sin(p) * 0.3 * k, 0);
    for (let i = 0; i < 2; i++) { const a = p + i * Math.PI, f = fr(a / TAU), arm = lerp(0.75 + 0.35 * Math.sin(t * 2.6 + i), 3.0 - f * TAU, k); r.arm(i, arm, lerp(0.75 + 0.3 * Math.cos(t * 2.6 + i), 0.22, k), 0); r.elbow(i, lerp(0.9, 0.35 + 0.9 * Math.max(0, Math.sin(a + 2.4)), k)); r.grip(i, 0.1); const th = i ? thighR : thighL, q = t * lerp(4, 11, k) + i * Math.PI; r.set(th, lerp(-0.35 + 0.35 * Math.sin(q), 0.22 * Math.sin(q), k), 0, (i ? -1 : 1) * 0.08); r.set(th + 1, lerp(0.7 + 0.35 * Math.cos(q), 0.2 + 0.18 * Math.cos(q), k)); r.set(th + 2, 0.7); }
  }

  // ---- vehicles
  private riding() {
    const r = this.r, d = r.d, k = this.ride, b = this.body, moto = b === 'moto' || b === 'garupa', jet = b === 'jet', stand = b === 'leme', br = Math.sin(this.t * 1.7) * 0.012; if (stand) { this.vx = this.vz = 0; this.stand(0.016); this.legs = true; return; } r.hip[0] = 0; r.hip[1] = -d.hipY + 0.1 * d.h; r.hip[2] = moto || jet ? 0.02 : 0;
    const fw = moto ? (b === 'moto' ? 0.55 : 0.12) + k.tilt * 0.25 : jet ? 0.32 : -0.16; r.set(hips, fw * 0.5 - (moto || jet ? 0 : 0.06), 0, k.lean * 0.35); r.set(spine, fw * 0.35 + br, 0, k.lean * 0.3); r.set(chest, fw * 0.25 + 0.05, k.turn * 0.06, 0); r.set(neck, -fw * 0.55 - (moto ? 0 : -0.1), 0, -k.lean * 0.3); r.set(head, -fw * 0.4, k.turn * 0.25, -k.lean * 0.3);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, th = i ? thighR : thighL; if (moto || jet) { r.set(th, -1.3, 0, s * 0.42); r.set(th + 1, 1.75); r.set(th + 2, 0); } else { r.set(th, -1.42 + (i ? -0.04 : 0.03), 0, s * 0.1); r.set(th + 1, 1.15); r.set(th + 2, -0.1); } r.arm(i, 0.55, 0.2, 0); r.elbow(i, 1.1); r.grip(i, 0.75); if (b === 'carona' || b === 'garupa') { r.arm(i, b === 'garupa' ? 0.7 : 0.45, 0.1, -0.2); r.elbow(i, b === 'garupa' ? 1.15 : 0.95); r.grip(i, 0.3); } }
  }

  // ---- gestures that loop
  private overlay(w: number, bones: number[], f: () => void) { if (w <= 0) return; const q = this.r.q; for (const b of bones) for (let i = 0; i < 4; i++) sv[b * 4 + i] = q[b * 4 + i]; f(); if (w < 1) for (const b of bones) mixTo(sv, b * 4, q, b * 4, w); }
  private dance() { const r = this.r, t = this.t * 6.2 + this.wob, a = Math.sin(t), b = Math.sin(t / 2), c = Math.cos(t); r.hip[1] -= 0.05 + 0.03 * c; r.hip[0] += 0.05 * b; r.set(hips, 0.05, 0.25 * b, 0.12 * a); r.set(spine, 0.06, -0.15 * b, -0.1 * a); r.set(chest, 0.05 * c, -0.2 * b, 0.05 * a); r.set(head, 0.08 * c, 0.1 * b, 0.1 * a); for (let i = 0; i < 2; i++) { r.arm(i, 0.9 + 0.5 * Math.sin(t / 2 + i * 3), 0.5 + 0.25 * a, 0); r.elbow(i, 1.6 + 0.4 * Math.cos(t / 2 + i * 2)); r.grip(i, 0.5); } }
  private gesture(w: number) {
    const r = this.r, t = this.t + this.wob, L = this.loop; this.overlay(w, UPPER, () => {
      switch (L) {
        case 'conversa': { const a = Math.max(0, Math.sin(t * 1.1)), b = Math.max(0, Math.sin(t * 0.83 + 2)); r.set(chest, 0.02, 0.08 * Math.sin(t * 0.7), 0); r.set(head, 0.05 * Math.sin(t * 2.3), 0.12 * Math.sin(t * 0.9), 0.04 * Math.sin(t * 1.3)); r.arm(0, 0.25 + 0.3 * a, 0.2 + 0.1 * a); r.elbow(0, 0.5 + 1.1 * a + 0.12 * Math.sin(t * 5)); r.arm(1, 0.25 + 0.35 * b, 0.2 + 0.12 * b); r.elbow(1, 0.5 + 1.2 * b + 0.12 * Math.sin(t * 4.4)); r.grip(0, 0.25); r.grip(1, 0.25); break; }
        case 'bracos': r.arm(0, 0.72, 0.02, 0.75); r.elbow(0, 1.95); r.arm(1, 0.62, 0.02, 0.8); r.elbow(1, 1.9); r.grip(0, 0.4); r.grip(1, 0.4); break;
        case 'cintura': for (let i = 0; i < 2; i++) { r.arm(i, -0.28, 0.72, 0.2); r.elbow(i, 1.55); r.grip(i, 0.6); } break;
        case 'maos': for (let i = 0; i < 2; i++) { r.arm(i, 1.35, 1.15, 0); r.elbow(i, 1.35); qAxis(r.q, (i ? armR : armL) * 4, 0, 0, 1, (i ? -1 : 1) * 1.25); qAxis(r.q, (i ? foreR : foreL) * 4, 0, 0, 1, (i ? -1 : 1) * 1.15); r.grip(i, 0); } r.set(head, 0.12, 0, 0); break;
        case 'medo': r.set(spine, 0.3); r.set(chest, 0.25); r.set(head, 0.35 + 0.02 * Math.sin(t * 19), 0, 0); for (let i = 0; i < 2; i++) { r.arm(i, 2.2, 0.35, 0.3); r.elbow(i, 2.25 + 0.04 * Math.sin(t * 17 + i)); r.grip(i, 0.4); } break;
        case 'fuma': { const u = smooth(0.1, 0.3, fr(t * 0.13)) * (1 - smooth(0.5, 0.7, fr(t * 0.13))); r.arm(1, 0.25 + 0.55 * u, 0.12, 0.35 * u); r.elbow(1, 0.45 + 1.85 * u); r.grip(1, 0.45); r.arm(0, 0.55, 0.05, 0.7); r.elbow(0, 1.5); break; }
        case 'acena': r.arm(1, 0.3, 2.3, 0); qAxis(r.q, foreR * 4, 0, 0, 1, -0.5 - 0.45 * Math.sin(t * 8)); r.grip(1, 0.05); break;
        case 'trabalha': { const a = Math.sin(t * 4.2); r.set(spine, 0.35); r.set(chest, 0.25, 0.1 * a, 0); r.set(head, 0.1); r.arm(0, 0.95 + 0.12 * a, 0.12); r.elbow(0, 0.95); r.arm(1, 0.95 - 0.2 * a, 0.12); r.elbow(1, 1.05 + 0.25 * a); r.grip(0, 0.8); r.grip(1, 0.9); break; }
        case 'pesca': r.set(chest, 0.05); r.arm(1, 0.7, 0.1); r.elbow(1, 0.9); r.arm(0, 0.75, 0.05, 0.3); r.elbow(0, 1.05); r.grip(0, 1); r.grip(1, 1); break;
        case 'chora': r.set(spine, 0.12); r.set(chest, 0.15 + 0.03 * Math.sin(t * 6)); r.set(head, 0.4); r.arm(0, 0.35, 0.05, 0.4); r.elbow(0, 1.1); r.arm(1, 0.35, 0.05, 0.4); r.elbow(1, 1.1); break;
        case 'amarrado': for (let i = 0; i < 2; i++) { r.arm(i, -0.55, 0.1, -0.2); r.elbow(i, 0.5); r.grip(i, 0.8); } r.set(head, 0.2); break;
        case 'encostado': r.set(chest, -0.02); r.arm(0, 0.72, 0.02, 0.75); r.elbow(0, 1.95); r.arm(1, 0.62, 0.02, 0.8); r.elbow(1, 1.9); break;
        case 'sentado': r.arm(0, 0.35, 0.12); r.elbow(0, 0.85); r.arm(1, 0.35, 0.12); r.elbow(1, 0.85); r.set(chest, 0.06, 0.1 * Math.sin(t * 0.4), 0); break;
        case 'deitado': for (let i = 0; i < 2; i++) { r.arm(i, 0.1, i ? 0.35 : 2.4); r.elbow(i, i ? 0.25 : 1.7); r.grip(i, 0.2); } break;
      }
    });
    if (L === 'sentado') { const d = r.d; r.hip[1] = lerp(r.hip[1], -d.hipY + 0.5, w); r.hip[2] = lerp(r.hip[2], -0.1, w); r.set(hips, -0.06 * w, 0, 0); for (let i = 0; i < 2; i++) { const f = this.ft[i]; f[0] = (i ? -1 : 1) * 0.12; f[1] = d.ank; f[2] = 0.36 + (i ? 0.05 : 0); f[3] = 0; } }
    if (L === 'deitado') { this.legs = false; r.hip[1] = -r.d.hipY + 0.13; r.set(hips, -Math.PI / 2 + 0.02, 0, 0); r.set(spine, 0); r.set(chest, 0.04); r.set(head, 0.25, 0.3 * Math.sin(this.wob), 0); r.set(thighL, -0.05, 0, 0.06); r.set(shinL, 0.05); r.set(thighR, -0.75, 0, -0.05); r.set(shinR, 1.35); r.set(footL, 0.5); r.set(footR, 0.15); }
    if (L === 'medo' && this.crouch < 0.5) this.crouch = 0.8;
  }

  // ---- one-shot actions (keys are fractions of the duration)
  private action() {
    const a = this.act; if (!a) return; const r = this.r, u = sat(this.at / (DUR[a] ?? 0.5)), env = smooth(0, 0.16, u) * (1 - smooth(0.72, 1, u)), i = this.side;
    this.overlay(a === 'dano' ? 1 : env, UPPER, () => {
      switch (a) {
        case 'soco1': case 'soco2': { const k = smooth(0.18, 0.42, u) * (1 - smooth(0.5, 0.9, u)), s = i ? 1 : -1; r.set(spine, 0.1, s * 0.35 * k, 0); r.set(chest, 0.05, s * (0.55 * k - 0.15), 0); r.set(neck, 0, -s * 0.4 * k); r.set(head, 0.05, -s * 0.35 * k); r.arm(i, 0.35 + 1.2 * k, 0.22 - 0.1 * k, 0.4); r.elbow(i, 2.15 - 1.95 * k); r.grip(i, 1); r.arm(1 - i, 0.75, 0.12, 0.45); r.elbow(1 - i, 2.2); r.grip(1 - i, 1); break; }
        case 'soco3': { const k = smooth(0.25, 0.5, u) * (1 - smooth(0.6, 0.95, u)), w = 1 - smooth(0.05, 0.4, u); r.set(spine, 0.15 * k, 0.5 * k - 0.35 * w, 0); r.set(chest, 0.1, 0.65 * k - 0.45 * w, 0.1 * k); r.set(head, 0.05, -0.6 * k + 0.4 * w); r.arm(1, 0.3 + 1.35 * k, 0.85 - 0.5 * k, 0.3); r.elbow(1, 1.75 - 0.75 * k); r.grip(1, 1); r.arm(0, 0.7, 0.12, 0.45); r.elbow(0, 2.1); r.grip(0, 1); break; }
        case 'taco': { const w = smooth(0, 0.3, u) * (1 - smooth(0.32, 0.5, u)), k = smooth(0.32, 0.55, u); r.set(spine, 0.12, -0.45 * w + 0.55 * k, 0); r.set(chest, 0.05, -0.65 * w + 0.7 * k, 0); r.set(head, 0.05, 0.7 * w - 0.6 * k); r.arm(1, lerp(1.15, 1.25, k), lerp(1.0, 0.1, k), 0.3); r.elbow(1, lerp(1.7, 0.35, k)); r.arm(0, lerp(1.35, 1.2, k), 0.05, lerp(1.1, 0.2, k)); r.elbow(0, lerp(1.25, 0.6, k)); r.grip(0, 1); r.grip(1, 1); break; }
        case 'lanca': { const w = smooth(0, 0.35, u) * (1 - smooth(0.4, 0.55, u)), k = smooth(0.4, 0.6, u); r.set(chest, -0.15 * w + 0.25 * k, -0.4 * w + 0.45 * k, 0); r.arm(1, lerp(2.4, 1.0, k), 0.6, 0); r.elbow(1, lerp(1.7, 0.15, k)); r.grip(1, 1 - k); break; }
        case 'recarrega': { const k = Math.sin(Math.PI * smooth(0.15, 0.6, u)); r.set(head, 0.25 * k); r.arm(1, 0.75, 0.15, 0.3); r.elbow(1, 1.35); r.arm(0, 0.75 - 0.75 * k, 0.12, 0.35 * (1 - k)); r.elbow(0, 1.5 - 0.7 * k); r.grip(0, 0.8); r.grip(1, 1); break; }
        case 'pega': { const k = Math.sin(Math.PI * u); r.set(spine, 0.55 * k); r.set(chest, 0.45 * k); r.arm(1, 1.1 * k, 0.15); r.elbow(1, 0.3); r.grip(1, 0.9 * smooth(0.4, 0.6, u)); this.py -= 0; r.hip[1] -= 0.28 * k; break; }
        case 'dano': { const k = Math.exp(-u * 4) * smooth(0, 0.1, u + 0.05); r.add(spine, 0.35 * this.hurt[1] * k, 0, -0.35 * this.hurt[0] * k); r.add(chest, 0.45 * this.hurt[1] * k, 0.2 * k, -0.4 * this.hurt[0] * k); r.add(head, 0.4 * this.hurt[1] * k, 0, -0.3 * this.hurt[0] * k); break; }
        case 'aponta': r.set(chest, 0, 0.12); r.arm(1, 1.45, 0.1, 0); r.elbow(1, 0.08); r.grip(1, 0.95, 0, 0.8); break;
        case 'festeja': { const j = Math.abs(Math.sin(u * 9)); r.hip[1] += 0.05 * j; for (let q = 0; q < 2; q++) { r.arm(q, 2.7 + 0.2 * j, 0.45, 0); r.elbow(q, 0.5 + 0.5 * j); r.grip(q, 1); } r.set(head, -0.25); break; }
        case 'conserta': { const w = Math.sin(this.t * 9); r.set(spine, 0.3); r.set(chest, 0.25); r.arm(0, 1.1, 0.1); r.elbow(0, 0.7); r.arm(1, 1.0 + 0.15 * w, 0.15); r.elbow(1, 0.95 + 0.25 * w); r.grip(1, 1); r.grip(0, 0.7); break; }
        case 'empurra': { const k = smooth(0.1, 0.4, u) * (1 - smooth(0.6, 1, u)); r.set(chest, 0.2 * k); for (let q = 0; q < 2; q++) { r.arm(q, 1.3, 0.12, 0.2); r.elbow(q, 1.6 - 1.4 * k); r.grip(q, 0.1); } break; }
        case 'porta': { const k = Math.sin(Math.PI * u); r.arm(0, 0.9 * k, 0.3, 0); r.elbow(0, 0.7); r.grip(0, 0.7); break; }
        case 'come': { const k = smooth(0.1, 0.24, u) * (1 - smooth(0.34, 0.46, u)) + smooth(0.52, 0.64, u) * (1 - smooth(0.74, 0.86, u)); r.set(head, 0.16 * k + 0.05); r.arm(1, 0.42 + 0.42 * k, 0.12, 0.42 * k + 0.1); r.elbow(1, 1.05 + 1.28 * k); r.grip(1, 0.5); r.arm(0, 0.5, 0.05, 0.5); r.elbow(0, 1.35); r.grip(0, 0.35); r.add(jaw, 0.1 * Math.max(0, Math.sin(u * 46)) * (1 - k)); break; }
        case 'sim': r.add(head, 0.22 * Math.max(0, Math.sin(u * 12))); break; case 'nao': r.add(head, 0, 0.35 * Math.sin(u * 13)); break;
      }
    });
    if (a === 'chute') { const k = smooth(0.15, 0.45, u) * (1 - smooth(0.55, 0.95, u)), f = this.ft[1]; f[1] += 0.75 * k; f[2] += 0.55 * k; f[3] -= 0.5 * k; r.add(spine, -0.18 * k); this.r.hip[2] -= 0.05 * k; }
  }

  /** Inverse kinematics after the forward pass: feet, then hands on weapons, phones, wheels. */
  private solve() {
    const r = this.r, P = r.P, w = this.blend, b = this.body; if (this.legs) this.feet(w); if (b === 'degrau') { this.hang(w); return; } if (b === 'volante' || b === 'manche' || b === 'moto' || b === 'jet' || b === 'leme' || b === 'carona' || b === 'garupa') { this.drive(w); return; }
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
    const L = this.look; let y = 0, p = 0; if (this.aimW > 0.3 && this.hold) { y = Math.atan2(this.aim[0], this.aim[2]); p = -Math.asin(clamp(this.aim[1], -1, 1)); } else if (L) { y = Math.atan2(L[0], L[2]); p = -Math.atan2(L[1] - this.r.d.hipY * 1.72, Math.hypot(L[0], L[2])); if (Math.abs(y) > 2.1) y = 0; } else if (this.body === 'pe' && !this.loop) { y = 0.35 * Math.sin(this.t * 0.31 + this.wob) * Math.sin(this.t * 0.17); } const k = damp(6, dt); this.lx += (clamp(y, -1.25, 1.25) - this.lx) * k; this.ly += (clamp(p, -0.6, 0.6) - this.ly) * k; const r = this.r, a = this.aimW; if (a > 0 && this.hold && this.body === 'pe') { const off = this.hold === 'fuzil' ? -0.35 : -0.05; r.add(spine, this.ly * 0.25 * a, (this.lx + off) * 0.45 * a, 0); r.add(chest, this.ly * 0.3 * a, (this.lx + off) * 0.5 * a, 0); r.add(neck, this.ly * 0.2 * a, -off * 0.5 * a, 0); r.add(head, this.ly * 0.25 * a, -off * 0.45 * a, 0); if (a >= 1) return; } const w = 1 - a; r.add(chest, 0, this.lx * 0.12 * w, 0); r.add(neck, this.ly * 0.35 * w, this.lx * 0.36 * w, 0); r.add(head, this.ly * 0.5 * w, this.lx * 0.46 * w, 0);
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
