// The power company's extension ladder: rides on the roof of a car, is carried on the shoulder, slides out rung by rung, leans on walls and poles, and can be climbed.
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Auto } from '../actors/auto.ts';
import type { Person } from '../actors/person.ts';
import { FIRM } from '../actors/looks.ts';
import { B } from '../actors/rig.ts';
import type { Txt } from '../core/i18n.ts';
import { approach, clamp, damp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import type { Car } from '../physics/car.ts';
import { Body, LAYER, RAPIER, mask, type Sim, type Vec } from '../physics/world.ts';
import type { Game } from './game.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** Length of one section, how far the sliding part sticks out when folded, rung spacing, height of the first rung and the most steps it slides out. */
export const SEC = 5.4, OFF = 0.3, STEP = 0.3, RUNG1 = 0.15, MOST = 13;
export const len = (e: number) => SEC + OFF + STEP * e;
/** Slope of a ladder at rest and of one that is being raised, from the ground. */
const LEAN = 1.274, UPRIGHT = 1.5, HALF_W = 0.2, SOLID = mask(0xffff, LAYER.world | LAYER.loose);
/** Where the folded ladder lies on the roof rack: foot at the back. */
const RACK = { y: 1.604, z: -3.13 };

/** A place to put the ladder up. */
export interface Spot { /** foot */ x: number; y: number; z: number; /** direction of the wall */ dx: number; dz: number; a: number; /** steps slid out, and the fewest that still reach the point of support */ e: number; least: number; /** height of the point of support */ rest: number; /** how far up the feet can go */ s1: number; /** where one steps off at the top: on to a roof or, without one, over a thin wall */ out: { x: number; y: number; z: number; over: number; roof: boolean } | null; /** where the bearer stands */ sx: number; sy: number; sz: number }
export interface Offer { name: Txt | null; use: () => void; alt?: { name: Txt; use: () => void } }
interface Pose { c: Vector3; q: Quaternion }
/** Part of a movement: the point `m` metres up the ladder travels from a to b while the ladder turns. */
interface Move { d: number; m: number; a: Pose; b: Pose | (() => Pose); e0: number; e1: number; hands: '' | 'trilhos' | 'corda'; /** which way the bearer turns */ face?: number; end?: () => void }

export class Ladder {
  st: 'carro' | 'mao' | 'posta' | 'solta' = 'carro'; car: Auto | null = null; p = new Vector3(); q = new Quaternion(); /** steps slid out (between two whole numbers while it moves) */ e = 0; base = -1; fly = -1; body: Body | null = null; spot: Spot | null = null; moves: Move[] = []; t = 0; /** direction and tilt on the shoulder, which trail behind the bearer; `turn` is the direction at the end of a movement */ yaw = 0; pit = 0; turn = 0; bump = 0; check = 0; age = 0; /** seconds it has been lying still */ quieta = 0; /** somebody other than the player who has it in hand, and which way he should turn */ dono: Person | null = null; rosto: number | null = null;
}
interface Post { i: number; x: number; y: number; z: number; r: number; a: Auto | null; t: number }

const M = new Matrix4(), X = new Vector3(), Y = new Vector3(), Z = new Vector3(), V = new Vector3(), C = new Vector3(), Q = new Quaternion(), S1 = new Vector3(1, 1, 1), t: Vec = { x: 0, y: 0, z: 0 }, s3 = [0, 0, 0];
const turn = (o: Quaternion) => o.setFromRotationMatrix(M.makeBasis(X, Y, Z));
/** Orientation of a ladder that leans towards (dx, dz) with slope a. Its Y runs up the rails, its Z faces the climber. */
function lean(dx: number, dz: number, a: number, o: Quaternion): Quaternion { const s = Math.sin(a), c = Math.cos(a); Y.set(dx * c, s, dz * c); Z.set(-dx * s, c, -dz * s); X.crossVectors(Y, Z); return turn(o); }

export class Escadas implements Sim {
  kind = 'escada'; g: Game; all: Ladder[] = []; /** in the player's hands */ hand: Ladder | null = null; /** being climbed */ on: Ladder | null = null; plan: Spot | null = null; /** steps chosen with the wheel, -1 = as many as the wall needs, and where that was chosen */ private want = -1; private wx = 0; private wz = 0; private slide = 0; private t = 0; private rung = 0; posts: Post[] = []; private tips = new Set<string>();
  constructor(g: Game) { this.g = g; g.phys.add(this); this.anchor(); }

  // ---- on cars
  /** Straps a ladder to the roof of a car. */
  mount(a: Auto, L: Ladder = this.make()): Ladder { L.st = 'carro'; L.car = a; L.e = 0; L.spot = null; L.dono = null; L.rosto = null; a.ladder = L; a.look.load(true); this.zest(a, 0.35); this.lying(a, L); return L; }
  /** With a ladder on the roof the car pulls harder. Nobody knows why. */
  private zest(a: Auto, k: number) { if ('box' in a.v) (a.v as Car).box.boost = k; }
  private make(): Ladder { const P = this.g.props, L = new Ladder(); L.base = P.alloc('escada_b', 0xffffff, 0x808080, 240); L.fly = P.alloc('escada_v', 0xffffff, 0x808080, 240); this.all.push(L); return L; }
  private lying(a: Auto, L: Ladder, up = 0) { L.p.set(0, RACK.y + up, RACK.z).applyMatrix4(a.M); X.set(-1, 0, 0); Y.set(0, 0, 1); Z.set(0, 1, 0); L.q.copy(a.q).multiply(turn(Q)); }
  /** Takes a ladder out of the world. */
  free(L: Ladder) { const i = this.all.indexOf(L); if (i < 0) return; this.all.splice(i, 1); const P = this.g.props; if (L.base >= 0) P.free(L.base); if (L.fly >= 0) P.free(L.fly); this.unbody(L); this.off(L); if (this.hand === L) this.hand = null; if (this.on === L) this.on = null; }
  /** Who holds it: the player, or a worker of the company. */
  private quem(L: Ladder): { p: Vec; yaw: number } { return L.dono ?? this.g.player.walker; }
  private corpo(L: Ladder): Person { return L.dono ?? this.g.player.me; }
  private unbody(L: Ladder) { if (L.body) { this.g.phys.w.removeRigidBody(L.body.b); L.body = null; } }
  private off(L: Ladder) { const a = L.car; if (a) { a.ladder = null; if (!a.gone) { a.look.load(false); this.zest(a, 0); } L.car = null; } }
  /** Puts everything that is not on a car away (another saved game, a new mission). */
  clear() { for (const L of [...this.all]) if (L.st !== 'carro') this.free(L); this.plan = null; this.want = -1; const P = this.g.player; if (P) { P.grab = ''; P.load = false; } }
  /** The car crashed or blew up: the ladder flies off. */
  fling(a: Auto, vx: number, vy: number, vz: number) { const L = a.ladder; if (!L) return; this.lying(a, L, 0.12); this.off(L); this.loosen(L, a.v.b.v.x + vx, a.v.b.v.y + vy, a.v.b.v.z + vz, 1.6); }

  // ---- lying about
  /** Hands the ladder over to physics. */
  loosen(L: Ladder, vx = 0, vy = 0, vz = 0, spin = 0) {
    this.off(L); this.unbody(L); L.moves.length = 0; L.st = 'solta'; L.spot = null; L.age = L.quieta = 0; L.e = Math.round(L.e); if (this.hand === L) { this.hand = null; this.plan = null; this.want = -1; } const w = this.g.phys.w, l = len(L.e), b = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(L.p.x, L.p.y, L.p.z).setRotation(L.q).setLinearDamping(0.12).setAngularDamping(0.7).setLinvel(vx, vy, vz).setCcdEnabled(true)); w.createCollider(RAPIER.ColliderDesc.cuboid(0.225, l / 2, 0.08).setTranslation(0, l / 2, 0).setMass(26).setFriction(0.62).setRestitution(0.12).setCollisionGroups(mask(LAYER.prop, 0xffff)), b); const g = this.g; if (spin) b.setAngvel({ x: (g.rnd() - 0.5) * spin * 2, y: (g.rnd() - 0.5) * spin, z: (g.rnd() - 0.5) * spin * 2 }, true); L.body = new Body(b); this.say('escada', L, 0.8);
  }
  pre() { for (const L of this.all) if (L.body) L.body.keep(); }
  post(h: number) { for (const L of this.all) if (L.body && !L.body.b.isSleeping()) { const v = L.body.v, s = Math.hypot(v.x, v.y, v.z); L.body.read(); if (s - Math.hypot(v.x, v.y, v.z) > 1.6 && L.age > 0.12) this.say('escada', L, sat(s / 8)); L.age += h; /* against a car that is awake it would tremble for ever: once it lies still it is held there, until something hits it */ const w = L.body.b.angvel(), era = L.quieta > 0.5; L.quieta = Math.hypot(v.x, v.y, v.z) < 0.14 && Math.hypot(w.x, w.y, w.z) < 0.35 ? L.quieta + h : 0; if (L.quieta > 0.5 !== era) { L.body.b.setLinearDamping(era ? 0.12 : 14); L.body.b.setAngularDamping(era ? 0.7 : 14); } } }
  private say(n: string, L: Ladder, v = 1, up = 1.2, rate = 1) { const q = V.set(0, up, 0).applyQuaternion(L.q).add(L.p); this.g.audio?.at(n, q.x, q.y, q.z, v, rate, 60); }

  // ---- a place to lean it
  /** Where the ladder would stand if it were put up now by somebody who faces `yaw`; `want` fixes how far it is slid out. */
  find(yaw: number, want = -1): Spot | null {
    const g = this.g, P = g.phys, p = g.player.walker.p, fx = Math.sin(yaw), fz = Math.cos(yaw); let hx = 0, hz = 0, nx = 0, nz = 0, near = 9;
    for (const h of [1.1, 0.5, 1.9, 2.8]) { const c = P.ray(p.x, p.y + h, p.z, fx, 0, fz, 3.4, SOLID); if (!c || c.t >= near || Math.abs(c.ny) > 0.45) continue; const l = Math.hypot(c.nx, c.nz); near = c.t; hx = c.x; hz = c.z; nx = c.nx / l; nz = c.nz / l; } if (near > 8 || nx * fx + nz * fz > -0.25) return null;
    // the wall seen from the side: how far it sticks out at every height, up to the first gap
    const D = 1.6, qx = hx + nx * D, qz = hz + nz * D, out = (y: number) => { const c = P.ray(qx, y, qz, -nx, 0, -nz, D + 0.9, SOLID); return c ? D - c.t : -9; }, prof: [number, number][] = []; let top = -99, s0 = 0;
    for (let y = p.y + 0.5; y < p.y + 10.6; y += 0.25) { const s = out(y); if (s < -5) { let a = y - 0.25, b = y; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (out(m) > -5) a = m; else b = m; } top = a; break; } if (s > 1.1) return null; prof.push([y, s]); s0 = s; } if (!prof.length || (top > -90 && top - p.y < 1.25)) return null;
    const sn = Math.sin(LEAN), cs = Math.cos(LEAN), k = cs / sn; let fy = p.y, x = 0, z = 0, d = 0, rest = 0, e = 0, reach = 0;
    for (let i = 0; i < 3; i++) {
      e = want >= 0 ? want : top > -90 ? clamp(Math.ceil(((top + 0.85 - fy) / sn - SEC - OFF) / STEP), 0, MOST) : MOST; reach = fy + len(e) * sn; d = -9; let s1 = 0; for (const [h, s] of prof) { if (h > reach) break; s1 = s; if (s + k * (h - fy) > d) { d = s + k * (h - fy); rest = h; } } const end = top > -90 && top < reach ? top : reach, q = (top > -90 && top < reach ? s0 : s1) + k * (end - fy); if (q >= d) { d = q; rest = end; } d += 0.085; x = hx + nx * d; z = hz + nz * d; const y = P.floor(x, z, p.y + 1.3); if (i && Math.abs(y - fy) < 0.01) break; fy = y;
    }
    if (Math.abs(fy - p.y) > 1.2 || (fy < 0.2 && g.sea.isWater(x, z))) return null;
    // somewhere to stand, reached in a straight line, and nothing that cuts through the ladder
    const sx = x + nx * 0.6, sz = z + nz * 0.6, sy = P.floor(sx, sz, fy + 1.3), ex = sx - p.x, ez = sz - p.z, el = Math.hypot(ex, ez); if (Math.abs(sy - fy) > 0.7 || el > 4.6 || (el > 0.35 && P.ray(p.x, p.y + 1, p.z, ex / el, 0, ez / el, el + 0.15, SOLID))) return null; const L = (rest - fy) / sn - 0.95; if (L > 0.3) for (const o of [0, HALF_W, -HALF_W]) if (P.ray(x - nz * o + nx * 0.03 - nx * cs * 0.55, fy + sn * 0.55, z + nx * o + nz * 0.03 - nz * cs * 0.55, -nx * cs, sn, -nz * cs, L, SOLID)) return null;
    // stepping off: on to a roof, a balcony or a floor behind a parapet, or over a thin wall
    let step: Spot['out'] = null; if (top > -90 && reach > top + 0.12 && d - k * (top - fy) - s0 < 0.95) { const ix = hx + nx * (s0 - 0.62), iz = hz + nz * (s0 - 0.62), f = P.floor(ix, iz, top + 1.2), lo = top - f; if (lo < 1.4 && lo > -0.55) { if (!P.ray(ix, f + 0.1, iz, 0, 1, 0, 1.6, SOLID)) step = { x: ix, y: f + 0.02, z: iz, over: Math.max(top, f) + 0.14, roof: true }; } else if (lo >= 1.4 && lo < 5.5 && !P.ray(hx + nx * (s0 - 0.1), top + 0.15, hz + nz * (s0 - 0.1), 0, 1, 0, 1.6, SOLID)) step = { x: hx + nx * (s0 - 0.5), y: top + 0.06, z: hz + nz * (s0 - 0.5), over: top + 0.16, roof: false }; }
    return { x, y: fy, z, dx: -nx, dz: -nz, a: LEAN, e, least: clamp(Math.ceil(((rest - fy) / sn + 0.12 - SEC - OFF) / STEP), 0, MOST), rest, s1: step ? clamp((top - 0.42 - fy) / sn, 0.3, len(e) - 1.2) : len(e) - 1.35, out: step, sx, sy, sz };
  }

  // ---- movements
  private now(L: Ladder, m: number): Pose { return { c: new Vector3(0, m, 0).applyQuaternion(L.q).add(L.p), q: L.q.clone() }; }
  private stand(S: Spot, a: number, m: number): Pose { const q = lean(S.dx, S.dz, a, new Quaternion()); return { c: new Vector3(0, m, 0).applyQuaternion(q).add(V.set(S.x, S.y, S.z)), q }; }
  /** The ladder on the right shoulder: on edge, upper rail on the shoulder, balanced in the middle. */
  private shoulder(L: Ladder): Pose { const P = this.corpo(L), r = P.an.r, a = r.point(B.armR, 0, 0, 0, s3), sy = Math.sin(L.yaw), cy = Math.cos(L.yaw), sp = Math.sin(L.pit), cp = Math.cos(L.pit); X.set(-sy * sp, cp, -cy * sp); Y.set(sy * cp, sp, cy * cp); Z.crossVectors(X, Y); const c = new Vector3(a[0], a[1] + 0.05, a[2]).addScaledVector(X, -0.19).addScaledVector(Z, -0.015); return { c, q: turn(new Quaternion()) }; }
  private mid(L: Ladder) { return len(L.e) / 2; }
  /** Starts a chain of movements; the player walks to (x, z) meanwhile and cannot do anything else. */
  private go(L: Ladder, l: Move[], x: number, z: number, face: number, turn = face) { if (L.dono) { L.moves = l; L.t = 0; L.turn = turn; L.st = 'mao'; L.rosto = face; return; } const P = this.g.player; L.moves = l; L.t = 0; L.turn = turn; L.st = 'mao'; this.hand = L; P.load = true; P.busy = l.reduce((a, q) => a + q.d, 0) + 0.02; P.script = { x, z, speed: 3 }; P.walker.face = face; P.crouched = false; }
  /** From the roof of a car on to the shoulder. */
  private take(L: Ladder) {
    const P = this.g.player, w = this.quem(L), a = L.car!, who = a.driver; this.lying(a, L); const from = this.now(L, this.mid(L)); this.off(L); const up: Pose = { c: from.c.clone().add(V.set(0, 0.22, 0)), q: from.q }; const face = Math.atan2(a.p.x - w.p.x, a.p.z - w.p.z), along = a.v.b.yaw(), turn = (w.p.x - a.p.x) * Math.cos(along) - (w.p.z - a.p.z) * Math.sin(along) > 0 ? along : wrapPi(along + Math.PI); L.yaw = turn; L.pit = 0; this.say('escada', L, 0.7, 2.2); this.go(L, [{ d: 0.3, m: this.mid(L), a: from, b: up, e0: 0, e1: 0, hands: 'trilhos' }, { d: 0.75, m: this.mid(L), a: up, b: () => this.shoulder(L), e0: 0, e1: 0, hands: '', face: turn }], w.p.x, w.p.z, face, turn);
    if (L.dono) return; if (who && who !== P.me && this.g.traffic) { this.g.traffic.bail(a, null); this.g.peds?.confront(who, a); }
    this.tip('leva', this.g.input.device === 'toque' ? T('Leve a escada até um muro, uma parede ou um poste. Ela estica sozinha até a beirada.', 'Carry the ladder to a wall, a house or a pole. It slides out to the edge by itself.', 'Lleva la escalera hasta un muro, una pared o un poste. Se estira sola hasta el borde.') : T('Leve a escada até um muro, uma parede ou um poste. Ela estica sozinha até a beirada, ou na sua mão com {arma-} e {arma+}.', 'Carry the ladder to a wall, a house or a pole. It slides out to the edge by itself, or by hand with {arma-} and {arma+}.', 'Lleva la escalera hasta un muro, una pared o un poste. Se estira sola hasta el borde, o a mano con {arma-} y {arma+}.'), 11);
  }
  /** Back on to a roof rack. */
  private stow(L: Ladder, a: Auto) { const w = this.quem(L), m = len(0) / 2, at = (up: number) => (): Pose => { this.lying(a, G, up); return this.now(G, m); }, G = new Ladder(); this.go(L, [...(L.e > 0.5 ? [{ d: L.e * 0.09, m, a: this.now(L, m), b: this.now(L, m), e0: L.e, e1: 0, hands: 'trilhos' as const }] : []), { d: 0.7, m, a: this.now(L, m), b: at(0.24), e0: 0, e1: 0, hands: 'trilhos' }, { d: 0.28, m, a: at(0.24)(), b: at(0), e0: 0, e1: 0, hands: 'trilhos', end: () => { this.done(L); if (a.gone) { this.loosen(L); return; } this.mount(a, L); this.say('escada', L, 0.8, 2.2); } }], w.p.x, w.p.z, Math.atan2(a.p.x - w.p.x, a.p.z - w.p.z)); }
  /** Raises the ladder at the planned place: up, out rung by rung, and against the wall. */
  put(S = this.plan, L = this.hand) {
    if (!L || !S) return; const m = this.mid(L), up = this.stand(S, UPRIGHT, 0), n = Math.abs(S.e - L.e); L.spot = S; if (!L.dono) { this.want = -1; this.plan = null; }
    this.go(L, [{ d: 0.75, m, a: this.now(L, m), b: this.stand(S, UPRIGHT, m), e0: L.e, e1: L.e, hands: 'trilhos' }, { d: 0.1 + n * 0.15, m: 0, a: up, b: up, e0: L.e, e1: S.e, hands: 'corda' }, { d: 0.5, m: 0, a: up, b: this.stand(S, S.a, 0), e0: S.e, e1: S.e, hands: 'trilhos', end: () => { this.done(L); L.st = 'posta'; L.bump = 1; L.check = 0.4; this.say('encosta', L, 0.9, Math.min(len(S.e), (S.rest - S.y) / Math.sin(S.a))); } }], S.sx, S.sz, Math.atan2(S.dx, S.dz));
    if (!L.dono) this.tip('sobe', this.g.input.device === 'toque' ? T('Na escada, empurre o direcional para cima ou para baixo. No alto, continue subindo para passar para o telhado.', 'On the ladder, push the stick up or down. At the top, keep climbing to step on to the roof.', 'En la escalera, empuja la palanca arriba o abajo. Arriba, sigue subiendo para pasar al tejado.') : T('Na escada, {frente} sobe e {tras} desce. No alto, continue subindo para passar para o telhado. {pular} solta.', 'On the ladder, {frente} goes up and {tras} goes down. At the top, keep climbing to step on to the roof. {pular} lets go.', 'En la escalera, {frente} sube y {tras} baja. Arriba, sigue subiendo para pasar al tejado. {pular} te suelta.'), 11);
  }
  /** Takes a leaning ladder down, slides it in and shoulders it. */
  private fold(L: Ladder) { const S = L.spot!, turn = Math.atan2(S.dz, -S.dx), up = this.stand(S, UPRIGHT, 0), m = len(0) / 2; L.yaw = turn; L.pit = 0.6; this.say('escada', L, 0.5); this.go(L, [{ d: 0.42, m: 0, a: this.stand(S, S.a, 0), b: up, e0: L.e, e1: L.e, hands: 'trilhos' }, { d: 0.08 + L.e * 0.1, m: 0, a: up, b: up, e0: L.e, e1: 0, hands: 'corda' }, { d: 0.7, m, a: this.stand(S, UPRIGHT, m), b: () => this.shoulder(L), e0: 0, e1: 0, hands: '', face: turn }], S.sx, S.sz, Math.atan2(S.dx, S.dz), turn); L.spot = null; }
  /** Somebody on the roof pulls the ladder up. */
  private pull(L: Ladder) { const S = L.spot!, m = len(0) / 2, a = this.stand(S, S.a, m), w = this.g.player.walker, b: Pose = { c: a.c.clone().add(V.set(0, 1, 0).applyQuaternion(a.q).multiplyScalar((S.rest - S.y) / Math.sin(S.a) + 0.4)), q: a.q }, turn = Math.atan2(S.dz, -S.dx); L.yaw = turn; L.pit = 0.6; this.go(L, [{ d: 0.9, m, a, b, e0: L.e, e1: L.e, hands: 'trilhos' }, { d: 0.05 + L.e * 0.08, m, a: b, b, e0: L.e, e1: 0, hands: 'corda' }, { d: 0.75, m, a: b, b: () => this.shoulder(L), e0: 0, e1: 0, hands: '', face: turn }], w.p.x, w.p.z, Math.atan2(-S.dx, -S.dz), turn); L.spot = null; }
  private lift(L: Ladder) { const w = this.g.player.walker, m = len(0) / 2, a = this.now(L, m); this.unbody(L); Y.set(0, 1, 0).applyQuaternion(L.q); const way = Math.atan2(Y.x, Y.z), turn = Math.cos(wrapPi(way - w.yaw)) > 0 ? way : wrapPi(way + Math.PI); L.yaw = turn; L.pit = 0; this.g.player.me.an.play('pega'); this.say('escada', L, 0.6); this.go(L, [{ d: 0.25 + L.e * 0.07, m, a, b: a, e0: L.e, e1: 0, hands: '' }, { d: 0.7, m, a, b: () => this.shoulder(L), e0: 0, e1: 0, hands: '', face: turn }], w.p.x, w.p.z, Math.atan2(a.c.x - w.p.x, a.c.z - w.p.z), turn); }
  /** Explains something once. */
  private tip(k: string, t: Txt, secs: number) { if (this.tips.has(k)) return; this.tips.add(k); this.g.hud?.hint(t, secs); }
  private done(L?: Ladder) { if (L?.dono) { L.rosto = null; return; } const P = this.g.player; this.hand = null; P.load = false; P.grab = ''; P.script = null; P.walker.face = null; }
  /** Lets go of the ladder where it is. */
  let(L: Ladder) { const v = this.g.player.walker.v; this.done(); this.loosen(L, v.x * 0.7, v.y * 0.5, v.z * 0.7, 0.6); }
  /** The player gets into a car with the ladder in hand. */
  hands(a: Auto) { const L = this.hand; if (!L) return; if (a.kit === 'escada' && !a.ladder) { this.done(); this.unbody(L); L.moves.length = 0; this.mount(a, L); this.say('escada', L, 0.8, 2.2); } else this.let(L); }
  /** Gets on, from below or from the roof. */
  climb(L: Ladder, above: boolean) { const S = L.spot!, w = this.g.player.walker, p = w.p; this.on = L; this.rung = -1; w.stair = { x: S.x, y: S.y, z: S.z, dx: S.dx, dz: S.dz, sn: Math.sin(S.a), cs: Math.cos(S.a), s: above ? S.s1 : 0.12, v: 0, top: S.s1, out: S.out, rise: 0, fast: false, k: 0, dur: above ? 0.95 : 0.36, x0: p.x, y0: p.y, z0: p.z, over: above ? S.out!.over : -99, sx: S.sx, sy: S.sy, sz: S.sz }; w.mode = 'escada'; }

  // ---- in the hands of the company's own people (game/apagao.ts)
  /** Takes the ladder off the roof of a car. */
  tira(a: Auto, p: Person): Ladder | null { const L = a.ladder; if (!L) return null; L.dono = p; this.take(L); return L; }
  /** Raises it at a place, folds it again, straps it back on. Each is over when the ladder has no movements left. */
  ergue(L: Ladder, S: Spot) { this.put(S, L); }
  recolhe(L: Ladder) { this.fold(L); }
  guarda(L: Ladder, a: Auto) { this.stow(L, a); }
  /** Where a ladder stands that leans on a pole: (dx, dz) points from the foot to the pole, `rest` = height of the support above the ground. */
  noPoste(x: number, z: number, y: number, r: number, dx: number, dz: number, rest: number): Spot { const cs = Math.cos(LEAN), sn = Math.sin(LEAN), d = r + 0.085 + (rest * cs) / sn, fx = x - dx * d, fz = z - dz * d, fy = this.g.phys.floor(fx, fz, y + 1.2), e = clamp(Math.ceil(((rest + y - fy + 0.75) / sn - SEC - OFF) / STEP), 0, MOST), sx = fx - dx * 0.6, sz = fz - dz * 0.6; return { x: fx, y: fy, z: fz, dx, dz, a: LEAN, e, least: e, rest: y + rest, s1: len(e) - 1.9, out: null, sx, sy: this.g.phys.floor(sx, sz, fy + 1.2), sz }; }

  // ---- what can be done here
  private beside(a: Auto, r: number): boolean { const p = this.g.player.walker.p, b = a.v.b, m = a.v.model; if (a.gone || a.v.dead || a.v.speedAbs > 0.6 || b.u.y < 0.7 || a.dist > 14) return false; t.x = p.x - b.p.x; t.y = p.y - b.p.y; t.z = p.z - b.p.z; b.loc(t, t); return Math.abs(t.x) < m.W / 2 + r && Math.abs(t.z) < m.L / 2 + r && Math.abs(t.y) < 1.3; }
  offer(): Offer | null {
    const g = this.g, P = g.player, w = P.walker, p = w.p, L = this.hand; if (P.auto || P.enter || P.me.down || P.busy > 0 || !P.control || P.locked || g.cam.shot || g.cam.free || w.mode === 'escada') return null;
    if (L) { if (L.moves.length) return null; const alt = { name: T('Largar', 'Drop it', 'Soltar'), use: () => this.let(L) }, a = g.autos.find((q) => q.kit === 'escada' && !q.ladder && this.beside(q, 1.5)); if (a) return { name: T('Guardar no carro', 'Put it back on the car', 'Guardar en el coche'), use: () => this.stow(L, a), alt }; if (this.plan) return { name: T('Encostar a escada', 'Lean the ladder', 'Apoyar la escalera'), use: () => this.put(), alt }; return { name: null, use: () => {}, alt }; }
    if (w.mode !== 'chao') return null; let best: Offer | null = null, bd = 9; const try_ = (d: number, o: Offer) => { if (d < bd) { bd = d; best = o; } };
    for (const q of this.all) {
      if (q.dono) continue; const S = q.spot; if (q.st === 'posta' && S) {
        const d = Math.hypot(p.x - S.x - (S.sx - S.x) * 0.5, p.z - S.z - (S.sz - S.z) * 0.5); if (d < 1.15 && Math.abs(p.y - S.y) < 0.9) try_(d, { name: T('Subir na escada', 'Climb the ladder', 'Subir por la escalera'), use: () => this.climb(q, false), alt: { name: T('Recolher', 'Fold it', 'Recoger'), use: () => this.fold(q) } });
        const o = S.out; if (o?.roof && Math.abs(p.y - o.y) < 0.8) { const u = Math.hypot(p.x - o.x, p.z - o.z); if (u < 1.25) try_(u, { name: T('Descer pela escada', 'Climb down the ladder', 'Bajar por la escalera'), use: () => this.climb(q, true), alt: { name: T('Puxar para cima', 'Pull it up', 'Subirla'), use: () => this.pull(q) } }); }
      } else if (q.st === 'solta') { Y.set(0, 1, 0).applyQuaternion(q.q); const l = len(q.e), k = clamp((p.x - q.p.x) * Y.x + (p.z - q.p.z) * Y.z, 0, l), d = Math.hypot(p.x - q.p.x - Y.x * k, p.z - q.p.z - Y.z * k); if (d < 0.95 && Math.abs(p.y - q.p.y - Y.y * k) < 1.1) try_(d + 0.3, { name: TAKE, use: () => this.lift(q) }); }
      else if (q.st === 'carro' && q.car && this.beside(q.car, 1.4)) try_(1.4, { name: TAKE, use: () => this.take(q) });
    }
    return best;
  }

  // ---- every frame
  /** Before the player moves. */
  think(dt: number) {
    const g = this.g, P = g.player, w = P.walker, L = this.hand, I = g.input; this.posting(dt); this.knocks(dt); P.grab = ''; P.load = !!L; if (this.on && w.mode !== 'escada') this.on = null;
    if (this.on) { const n = Math.floor(w.stair!.s / STEP); if (n !== this.rung) { if (this.rung >= 0) this.say('degrau', this.on, 0.55 + 0.2 * Math.abs(w.stair!.v), w.stair!.s, 0.94 + (n % 2) * 0.07 + n * 0.004); this.rung = n; } for (const d of ['arma-', 'arma+'] as const) if (I.hits(d)) this.grow(this.on, d === 'arma-' ? 1 : -1, true); return; }
    if (!L) { this.plan = null; if (P.auto?.ladder && P.auto.v.speedAbs > 3) this.tip('corre', T('Com escada no teto, o Hum Mil anda mais. Ninguém sabe por quê.', 'With a ladder on the roof, the Hum Mil goes faster. Nobody knows why.', 'Con escalera en el techo, el Hum Mil corre más. Nadie sabe por qué.'), 7); const q = w.mode === 'chao' && !P.auto && P.busy <= 0 ? this.all.find((o) => o.st === 'posta' && !o.dono && Math.hypot(w.p.x - o.spot!.x, w.p.z - o.spot!.z) < 1.3 && Math.abs(w.p.y - o.spot!.y) < 0.9) : null; if (q) for (const d of ['arma-', 'arma+'] as const) if (I.hits(d)) { this.grow(q, d === 'arma-' ? 1 : -1, false); P.wheel = 0.1; } return; }
    if (L.moves.length) { P.grab = L.moves[0].hands ? 'trilhos' : 'escada'; if (P.me.down || P.auto) this.let(L); return; }
    if (P.auto || P.me.down || g.cam.shot || (w.mode !== 'chao' && w.mode !== 'ar')) { this.let(L); return; } P.grab = 'escada';
    for (const d of ['arma-', 'arma+'] as const) if (I.hits(d)) { const now = this.want >= 0 ? this.want : this.plan?.e ?? 0; this.want = Math.min(MOST, now + (d === 'arma-' ? 1 : -1)); this.wx = w.p.x; this.wz = w.p.z; } if (this.want >= 0 && Math.hypot(w.p.x - this.wx, w.p.z - this.wz) > 5) this.want = -1; // past the last step, or somewhere else: back to choosing by itself
    this.plan = w.mode === 'chao' ? this.find(g.cam.yaw, this.want) ?? this.find(w.yaw, this.want) : null; const goal = this.want >= 0 ? this.want : 0; if (L.e !== goal) this.ratchet(L, approach(L.e, goal, dt * 7));
  }
  /** Slides a leaning ladder out or in by hand, as far as its support allows. */
  private grow(L: Ladder, d: number, up: boolean) { const S = L.spot!, e = clamp(Math.round(L.e) + d, up ? Math.max(S.least, Math.ceil((this.g.player.walker.stair!.s + 1.2 - SEC - OFF) / STEP)) : S.least, MOST); if (e === Math.round(L.e)) return; S.e = e; this.slide = 1; if (!S.out) S.s1 = len(e) - 1.35; const st = this.g.player.walker.stair; if (st && this.on === L) st.top = S.s1; }
  /** Moves the sliding part; the locks click over every rung. */
  private ratchet(L: Ladder, e: number) { const a = Math.floor(L.e + 1e-6), b = Math.floor(e + 1e-6); if (a !== b || (e === Math.round(e) && L.e !== e)) this.say('trava', L, 0.7, SEC, 0.95 + 0.012 * b); L.e = e; }
  /** Cars that drive into it, poles that are knocked over, ladders left far behind. */
  private knocks(dt: number) {
    const g = this.g, e = g.player.pos; for (let i = this.all.length - 1; i >= 0; i--) { const L = this.all[i], S = L.spot; if (L.st === 'solta' || L.st === 'posta') if (Math.hypot(L.p.x - e.x, L.p.z - e.z) > 190) { this.free(L); continue; } if (L.st !== 'posta' || !S) continue;
      for (const a of g.autos) { if (a.gone || a.v.speedAbs < 0.7) continue; const b = a.v.b, m = a.v.model; if (Math.abs(b.p.x - S.x) > m.L || Math.abs(b.p.z - S.z) > m.L) continue; let hit = false; for (const s of [0.4, 1.3]) { t.x = S.x + S.dx * Math.cos(S.a) * s - b.p.x; t.y = S.y + Math.sin(S.a) * s - b.p.y; t.z = S.z + S.dz * Math.cos(S.a) * s - b.p.z; b.loc(t, t); if (Math.abs(t.x) < Math.min(m.W, 2.6) / 2 + 0.16 && Math.abs(t.z) < m.L / 2 + 0.12 && t.y > 0 && t.y < m.H) hit = true; } if (hit) { this.topple(L, b.v.x * 0.8, 1.2, b.v.z * 0.8); break; } }
      if (L.st === 'posta' && (L.check -= dt) < 0) { L.check = 0.5; const s = (S.rest - S.y) / Math.sin(S.a) - 0.12, x = S.x + S.dx * Math.cos(S.a) * s, z = S.z + S.dz * Math.cos(S.a) * s; if (!g.phys.ray(x - S.dx * 0.35, S.rest - 0.1, z - S.dz * 0.35, S.dx, 0, S.dz, 1.6, SOLID)) this.topple(L, S.dx, 0, S.dz); }
    }
  }
  topple(L: Ladder, vx: number, vy: number, vz: number) { const on = this.on === L, P = this.g.player; this.on = null; this.loosen(L, vx, vy, vz, 1.4); if (on) { P.walker.stair = null; P.tumble(vx * 0.5, 0.4, vz * 0.5, 3); } }

  /** After everybody has been placed: moves, draws and tells the hands where to go. */
  draw(dt: number) {
    const g = this.g, props = g.props, a = g.phys.alpha; for (let i = this.all.length - 1; i >= 0; i--) {
      const L = this.all[i]; if (L.moves.length) { const q = L.moves[0]; if (L.t === 0 && q.face !== undefined) { if (L.dono) L.rosto = q.face; else g.player.walker.face = q.face; } L.t += dt; const k = smooth(0, 1, sat(L.t / Math.max(q.d, 1e-3))), b = typeof q.b === 'function' ? q.b() : q.b; this.trail(L, dt, true); L.q.copy(q.a.q).slerp(b.q, q.hands === 'corda' ? 1 : k); if (q.e0 !== q.e1) this.ratchet(L, lerp(q.e0, q.e1, sat(L.t / Math.max(q.d, 1e-3)))); C.copy(q.a.c).lerp(b.c, k); L.p.copy(C).addScaledVector(Y.set(0, 1, 0).applyQuaternion(L.q), -q.m); if (L.t >= q.d) { L.t = 0; L.e = q.e1; L.moves.shift(); q.end?.(); } }
      else if (L.st === 'carro') { const c = L.car!; if (c.gone) { this.free(L); continue; } this.lying(c, L); }
      else if (L.st === 'mao') { this.trail(L, dt, false); const s = this.shoulder(L); L.q.copy(s.q); L.p.copy(s.c).addScaledVector(Y.set(0, 1, 0).applyQuaternion(L.q), -this.mid(L)); }
      else if (L.st === 'posta') { const S = L.spot!; if (L.e !== S.e) this.ratchet(L, approach(L.e, S.e, dt * 7)); L.bump = approach(L.bump, 0, dt * 2.4); lean(S.dx, S.dz, S.a + 0.011 * L.bump * Math.sin(L.bump * 19), L.q); L.p.set(S.x, S.y, S.z); }
      else if (L.body) { const b = L.body; L.p.set(lerp(b.p0.x, b.p.x, a), lerp(b.p0.y, b.p.y, a), lerp(b.p0.z, b.p.z, a)); L.q.set(b.q0.x, b.q0.y, b.q0.z, b.q0.w).slerp(Q.set(b.q.x, b.q.y, b.q.z, b.q.w), a); }
      props.put(L.base, M.compose(L.p, L.q, S1)); props.put(L.fly, M.compose(V.set(0, OFF + STEP * L.e, 0).applyQuaternion(L.q).add(L.p), L.q, S1));
    }
    for (const L of this.all) if (L.dono && L.st === 'mao') { const how = L.moves[0]?.hands; L.dono.an.hold = how ? 'trilhos' : 'escada'; if (how) this.grip(L, how); else this.carry(L); }
    const H = this.hand; if (H) { const cd = H.moves[0]?.hands; if (cd) this.grip(H, cd); else this.carry(H); if (this.plan && !H.moves.length) this.ghost(this.plan); }
  }
  /** The long ladder follows its bearer with a delay and rises in front of a wall. */
  private trail(L: Ladder, dt: number, still: boolean) { const w = this.quem(L), R = this.g.phys, l = this.mid(L); L.yaw = wrapPi(L.yaw + wrapPi((still ? L.turn : w.yaw) - L.yaw) * damp(still ? 9 : 6.5, dt)); let up = 0.05; if (!still) for (const s of [1, -1]) { const c = R.ray(w.p.x, w.p.y + 1.3, w.p.z, Math.sin(L.yaw) * s, 0, Math.cos(L.yaw) * s, l + 0.2, SOLID); if (c && c.t < l + 0.1) { const q = Math.min(1.25, Math.acos(clamp((c.t - 0.12) / l, 0.25, 1))); if (s > 0) up = Math.max(up, q); else if (up < 0.06) up = Math.min(-q * 0.35, up); } } L.pit += (up - L.pit) * damp(5, dt); }
  private local(v: Vector3, o: number[], m: Person) { const x = v.x - m.p.x, z = v.z - m.p.z, s = Math.sin(m.yaw), c = Math.cos(m.yaw); o[0] = x * c - z * s; o[1] = v.y - m.p.y; o[2] = x * s + z * c; }
  /** Right hand on the lower rail, a little in front of the shoulder. */
  private carry(L: Ladder) { const m = this.corpo(L); this.local(V.set(-0.2, this.mid(L) + 0.27, -0.015).applyQuaternion(L.q).add(L.p), m.an.grab[1], m); }
  /** Both hands on the rails, or hauling the rope. */
  private grip(L: Ladder, how: 'trilhos' | 'corda') {
    const P = this.corpo(L), an = P.an, h = P.def.h, sg = Math.sign(Y.set(0, 1, 0).applyQuaternion(L.q).x * Math.cos(P.yaw) - Y.z * Math.sin(P.yaw)) || 1, X1 = X.set(1, 0, 0).applyQuaternion(L.q), side = Math.sign((P.p.x - L.p.x) * X1.x + (P.p.z - L.p.z) * X1.z) || 1; for (let i = 0; i < 2; i++) { Y.set(0, 1, 0).applyQuaternion(L.q); const want = P.p.y + (how === 'corda' ? 1.12 + 0.24 * Math.sin(L.e * Math.PI + (i ? Math.PI : 0)) : i ? 1.12 : 1.34) * h, flat = Math.abs(Y.y) < 0.35, s = flat ? this.mid(L) + (i ? -0.34 : 0.34) * sg : clamp((want - L.p.y) / Y.y, 0.4, len(L.e) - 0.4); V.set(flat ? HALF_W * side : how === 'corda' ? 0.012 * (i ? 1 : -1) : HALF_W * (i ? 1 : -1), s, how === 'corda' ? 0.06 : 0.03).applyQuaternion(L.q).add(L.p); this.local(V, an.grab[i], P); }
  }
  /** Points of light where the ladder would stand: green when one can step off at the top. */
  private ghost(S: Spot) {
    const f = this.g.fx, l = len(S.e), c = Math.cos(S.a), s = Math.sin(S.a), k = 0.55 + 0.45 * Math.sin(this.g.time * 5), r = S.out ? 0.3 : 3.4, g = S.out ? 3.6 : 2.4, b = S.out ? 1.5 : 0.3, n = Math.ceil(l / 0.36), day = 1 - 0.65 * this.g.env.night;
    for (let i = 0; i <= n; i++) { const q = (l * i) / n; for (const o of [HALF_W, -HALF_W]) f.glow(S.x + S.dx * c * q - S.dz * o, S.y + s * q + 0.04, S.z + S.dz * c * q + S.dx * o, 0.055 + 0.02 * k, r * day, g * day, b * day, 1); }
  }

  /** For the maps: where the company's cars wait, and any ladder that was left standing or lying somewhere. */
  pins(): { x: number; z: number; mine: boolean }[] { const o = this.posts.filter((q) => q.a?.ladder || (!q.a && this.g.time >= q.t)).map((q) => ({ x: q.x, z: q.z, mine: false })); for (const L of this.all) if (L.st === 'posta' || L.st === 'solta') o.push({ x: L.p.x, z: L.p.z, mine: true }); return o; }

  // ---- the company's own cars, always parked in the same few places
  private anchor() {
    const g = this.g, l = g.lay, own = Object.values(l.spots), used = new Set<number>(); for (const k of ['zefa', 'oficina', 'roupa2', 'delegacia', 'oficina2', 'galpao', 'roupa3']) { const s = l.spots[k]; if (!s) continue; let best = -1, bd = 130; l.parked.forEach((p, i) => { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd && d > 14 && !used.has(i) && !this.posts.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 60) && !own.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 9 && Math.abs(o.y - p.y) < 5)) { bd = d; best = i; } }); if (best < 0) continue; used.add(best); const p = l.parked[best]; this.posts.push({ i: best, x: p.x, y: p.y, z: p.z, r: p.r, a: null, t: 0 }); }
  }
  private posting(dt: number) {
    if ((this.t -= dt) > 0) return; this.t = 0.4; const g = this.g, P = g.player.pos, D = g.dir; for (const q of this.posts) {
      g.traffic?.reserve(q.i); const d = Math.hypot(q.x - P.x, q.z - P.z), a = q.a; if (a) { if (a.gone) { q.a = null; q.t = g.time + 90; } else if (a.role !== 'parado' || Math.hypot(a.v.b.p.x - q.x, a.v.b.p.z - q.z) > 3) { q.a = null; q.t = g.time + 260; if (a.role === 'parado') g.traffic?.loose.add(a); } else if (d > 135) { q.a = null; g.scrap(a); } continue; }
      if (d > 100 || g.time < q.t || D?.run || D?.quiet || (g.time > 4 && d < 60 && g.onScreen(q.x, q.y + 1, q.z, 3)) || g.autos.some((o) => Math.hypot(o.v.b.p.x - q.x, o.v.b.p.z - q.z) < 5) || g.people.some((o) => Math.hypot(o.p.x - q.x, o.p.z - q.z) < 2.6)) continue; q.a = g.auto('hum', q.x, q.y + 0.05, q.z, q.r, { c1: FIRM[0], c2: FIRM[1], role: 'parado', kit: 'escada', asleep: true }); q.a.dirt = 0.35;
    }
  }
}
const TAKE = T('Pegar a escada', 'Take the ladder', 'Tomar la escalera');
