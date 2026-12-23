// Anybody in the city: skeleton, health, what they hold, the vehicle they sit in and the ragdoll that takes over when they are knocked down.
import { Matrix4 } from 'three';
import { approach, clamp, damp, sat, wrapPi } from '../core/math.ts';
import type { Game } from '../game/game.ts';
import type { Outfit } from '../gfx/crowd.ts';
import { PARTS, Ragdoll } from '../physics/ragdoll.ts';
import type { Vec } from '../physics/world.ts';
import type { Auto } from './auto.ts';
import { ITEM, heldMatrix } from './held.ts';
import { Anim, type Hold } from './motion.ts';
import { B, NB, qMul, qRot, type RigDef } from './rig.ts';

const HM = new Matrix4(), pos = new Float32Array(NB * 3), rot = new Float32Array(NB * 4), t3 = [0, 0, 0], t4 = [0, 0, 0, 1], u4 = [0, 0, 0, 1], bodyOf = new Int8Array(NB).fill(-1); PARTS.forEach((p, i) => { bodyOf[p[0]] = i; });
const inv = (o: number[], q: ArrayLike<number>, i: number) => { o[0] = -q[i]; o[1] = -q[i + 1]; o[2] = -q[i + 2]; o[3] = q[i + 3]; return o; };
let serial = 0;

export class Person {
  n = ++serial; g: Game; id: string; def: RigDef; an: Anim; slot: number; p: Vec = { x: 0, y: 0, z: 0 }; v: Vec = { x: 0, y: 0, z: 0 }; yaw = 0; private pyaw = 0; hp = 100; max = 100; armor = 0; dead = false; rag: Ragdoll | null = null; /** lies where the ragdoll stopped, no longer simulated */ frozen = false; downT = 0; riseT = 0; auto: Auto | null = null; seat = 0; hidden = false; gone = false; tag = ''; name = ''; outfit: Outfit = {}; talkT = 0; talkSeed = 0; age = 0; dist = 0; private skip = 0; private acc = 0; private prop = -1; private propId = ''; /** model of the thing in the hand; empty = whatever suits the pose */ item = ''; itemTint = 0x9a6b3f; onHurt: ((dmg: number, by: Person | null) => void) | null = null; tone = 1; invincible = false; stun = 0; armed = ''; female: boolean; fell = 0;
  constructor(g: Game, id: string, x: number, y: number, z: number, yaw = 0, outfit: Outfit = {}) {
    this.g = g; this.id = id; this.def = g.crowd.defs.get(id)!; this.female = this.def.female; this.an = new Anim(this.def); this.slot = g.crowd.alloc(id); this.place(x, y, z, yaw); this.wear(outfit); this.an.steps = (s, k) => g.step?.(this, s, k); this.age = g.rnd() * 10;
  }
  wear(o: Outfit) { this.outfit = o; if (this.slot >= 0) this.g.crowd.dress(this.slot, this.def, o); }
  place(x: number, y: number, z: number, yaw = this.yaw) { Object.assign(this.p, { x, y, z }); this.yaw = this.pyaw = yaw; this.v.x = this.v.y = this.v.z = 0; this.an.r.setRoot(x, y, z, yaw); }
  get down() { return !!this.rag || this.frozen; }
  /** Chest height point, for aiming and for cameras. */
  chest(o: Vec = { x: 0, y: 0, z: 0 }): Vec { const r = this.an.r.point(B.chest, 0, 0.05, 0.02, t3); o.x = r[0]; o.y = r[1]; o.z = r[2]; return o; }
  headPos(o: Vec = { x: 0, y: 0, z: 0 }): Vec { const r = this.an.r.point(B.head, 0, 0.1, 0.02, t3); o.x = r[0]; o.y = r[1]; o.z = r[2]; return o; }
  /** Point in front of the barrel of the gun being held. */
  muzzle(o: Vec, len = 0.3): Vec { heldMatrix(this.an.r, this.an.hold || 'pistola', HM); const e = HM.elements; o.x = e[12] + e[8] * len + e[4] * 0.05; o.y = e[13] + e[9] * len + e[5] * 0.05; o.z = e[14] + e[10] * len + e[6] * 0.05; return o; }
  say(t: number) { this.talkT = t; }

  /** Advances the animation and hands the skeleton to the renderer. */
  tick(dt: number) {
    const an = this.an, r = an.r, g = this.g; this.age += dt; if (this.frozen || this.slot < 0) { this.held(); return; } const c = g.eye, d = (this.dist = Math.hypot(this.p.x - c.x, this.p.y - c.y, this.p.z - c.z)); this.talkT = Math.max(0, this.talkT - dt); an.talk = this.talkT > 0 ? 0.6 + 0.4 * Math.sin(this.age * 11 + this.n) : 0; this.stun = Math.max(0, this.stun - dt);
    if (this.rag) { this.fromRag(dt); g.crowd.put(this.slot, r); this.held(); return; } if (this.riseT > 0) { this.riseT -= dt; an.crouch = this.riseT > 0.55 ? 1 : 0; }
    // people far away are animated less often
    this.acc += dt; const every = d > 90 ? 4 : d > 45 ? 2 : 1; if (++this.skip % every === 0) { const h = this.acc; this.acc = 0; if (this.auto) this.sit(h); else { const s = Math.sin(this.yaw), k = Math.cos(this.yaw), yr = wrapPi(this.yaw - this.pyaw) / Math.max(h, 1e-3); this.pyaw = this.yaw; an.update(h, this.v.x * k - this.v.z * s, this.v.x * s + this.v.z * k, clamp(yr, -6, 6)); } }
    if (this.auto) this.auto.seatRoot(this.seat, r); else r.setRoot(this.p.x, this.p.y, this.p.z, this.yaw); if (this.auto) { this.p.x = r.root.x; this.p.y = r.root.y; this.p.z = r.root.z; } g.crowd.put(this.slot, r); this.held();
  }
  private sit(h: number) { const a = this.auto!, m = a.v.model, an = this.an, R = an.ride, s = a.seats[this.seat]; an.body = s.body; R.seat = s.p; R.steer = this.seat === 0 ? m.steer ?? m.wheelpos ?? s.wheel : undefined; R.bars = m.bars; R.pegs = m.pegs; R.floor = m.floor; R.helm = m.helm; R.hands = m.hands; R.grip = m.grip; R.turn = a.steer; R.lean = a.leanG; R.tilt = a.tiltG; an.update(h, 0, 0, 0); }

  /** Draws whatever is in the hand. */
  private held() {
    const an = this.an, want = this.hidden || (this.rag && !this.dead) || this.gone ? '' : this.item || (an.hold ? ITEM[an.hold] : ''), P = this.g.props; if (want !== this.propId) { if (this.prop >= 0) P.free(this.prop); this.prop = -1; this.propId = want; if (want) this.prop = P.alloc(want, this.itemTint, 0x333333, 90); }
    if (this.prop >= 0 && !this.down) P.put(this.prop, heldMatrix(an.r, an.hold || 'pistola', HM, an.act === 'taco')); else if (this.prop >= 0) P.hide(this.prop);
  }
  show(on: boolean) { this.hidden = !on; if (this.slot >= 0) this.g.crowd.vis[this.slot] = on ? 1 : 0; }

  /** Lets physics take over the body, moving at the given velocity. */
  fall(vx: number, vy: number, vz: number, spin = 0, tone = 1): Ragdoll | null {
    if (this.rag || this.gone) return this.rag; const g = this.g, r = this.an.r; if (this.auto) this.auto.empty(this); if (this.frozen) this.frozen = false; for (let b = 0; b < NB; b++) { r.point(b, 0, 0, 0, t3); r.rot(b, t4); pos.set(t3, b * 3); rot.set(t4, b * 4); } g.roomRag(this);
    this.rag = new Ragdoll(g.phys, this.def.J, this.def.h, pos, rot, { x: vx, y: vy, z: vz }, g.sea, this.dead ? 0.25 : tone); this.downT = 0; if (spin) this.rag.kick(0, 0, 0, spin); this.fell = Math.hypot(vx, vy, vz); this.rag.onHit = (dv, p) => { if (dv > 3.2) { g.audio?.at('corpo', p.x, p.y, p.z, sat(dv / 10)); if (dv > 6.5 && !this.dead) this.hurt((dv - 6) * 4.5, null, 'queda'); } }; return this.rag;
  }
  private fromRag(dt: number) {
    const R = this.rag!, r = this.an.r, a = this.g.phys.alpha, P = r.P, W = r.W, off = this.def.off, q = r.q; this.downT += dt; const b0 = R.parts[0], X = b0.p0.x + (b0.p.x - b0.p0.x) * a, Y = b0.p0.y + (b0.p.y - b0.p0.y) * a, Z = b0.p0.z + (b0.p.z - b0.p0.z) * a; r.root.x = X; r.root.y = Y; r.root.z = Z; r.rq[0] = r.rq[1] = r.rq[2] = 0; r.rq[3] = 1; P[0] = P[1] = P[2] = 0;
    for (let i = 0; i < NB; i++) { const k = bodyOf[i], pa = this.def.par[i]; if (i) { qRot(t3, 0, W, pa * 4, off[i * 3], off[i * 3 + 1], off[i * 3 + 2]); P[i * 3] = P[pa * 3] + t3[0]; P[i * 3 + 1] = P[pa * 3 + 1] + t3[1]; P[i * 3 + 2] = P[pa * 3 + 2] + t3[2]; } if (k >= 0) { const B0 = R.parts[k].q0, B1 = R.parts[k].q, s = B0.x * B1.x + B0.y * B1.y + B0.z * B1.z + B0.w * B1.w < 0 ? -1 : 1; let x = B0.x + (B1.x * s - B0.x) * a, y = B0.y + (B1.y * s - B0.y) * a, z = B0.z + (B1.z * s - B0.z) * a, w = B0.w + (B1.w * s - B0.w) * a; const l = 1 / Math.hypot(x, y, z, w); W[i * 4] = x *= l; W[i * 4 + 1] = y *= l; W[i * 4 + 2] = z *= l; W[i * 4 + 3] = w *= l; } else { const e = i * 4, f = damp(2, dt) * 0.3; q[e] *= 1 - f; q[e + 1] *= 1 - f; q[e + 2] *= 1 - f; const l = 1 / Math.hypot(q[e], q[e + 1], q[e + 2], q[e + 3]); q[e] *= l; q[e + 1] *= l; q[e + 2] *= l; q[e + 3] *= l; qMul(W, e, W, pa * 4, q, e); } }
    this.p.x = X; this.p.y = Y - 0.12; this.p.z = Z; const v = b0.v; this.v.x = v.x; this.v.y = v.y; this.v.z = v.z;
  }
  /** Drops the simulation but keeps lying there. */
  freeze() { if (!this.rag) return; this.fromRag(0); this.g.crowd.put(this.slot, this.an.r); this.rag.remove(); this.rag = null; this.frozen = true; }
  /** Stands up from wherever the body came to rest. */
  rise() {
    const R = this.rag; if (!R) { if (this.frozen) { this.frozen = false; this.an.ease(0.8); } return; } const r = this.an.r, b = R.parts[0], ch = R.parts[1], back = b.f.y + ch.f.y > 0; let hx = ch.p.x - b.p.x, hz = ch.p.z - b.p.z; if (Math.hypot(hx, hz) < 0.05) { hx = Math.sin(this.yaw); hz = Math.cos(this.yaw); } const yaw = back ? Math.atan2(-hx, -hz) : Math.atan2(hx, hz), floor = this.g.phys.floor(b.p.x, b.p.z, b.p.y + 0.7);
    this.fromRag(0); const gx = b.p.x, gy = b.p.y, gz = b.p.z, W = r.W, q = r.q, par = this.def.par; r.setRoot(gx, floor, gz, yaw); inv(u4, r.rq, 0); qRot(t3, 0, u4, 0, 0, gy - floor, 0); r.hip[0] = t3[0]; r.hip[1] = t3[1] - this.def.off[1]; r.hip[2] = t3[2]; for (let i = NB - 1; i > 0; i--) { inv(t4, W, par[i] * 4); qMul(q, i * 4, t4, 0, W, i * 4); } qMul(q, 0, u4, 0, W, 0);
    R.remove(); this.rag = null; this.place(gx, floor, gz, yaw); this.an.body = 'pe'; this.an.crouch = 1; this.an.ease(1.05); this.riseT = 1.05; this.v.x = this.v.z = 0;
  }

  /** Takes damage. Returns true when it was fatal. */
  hurt(d: number, by: Person | null, how: 'tiro' | 'soco' | 'carro' | 'queda' | 'fogo' | 'explosao' | 'agua', dx = 0, dz = 0): boolean {
    if (this.dead || this.invincible || this.gone) return false; if (this.armor > 0 && how === 'tiro') { const a = Math.min(this.armor, d * 0.75); this.armor -= a; d -= a; } this.hp -= d; this.onHurt?.(d, by); this.g.harmed?.(this, d, by, how); if (this.hp > 0) { if (!this.down && !this.auto && how !== 'fogo' && how !== 'agua') { const s = Math.sin(this.yaw), k = Math.cos(this.yaw); this.an.flinch(dx * k - dz * s, dx * s + dz * k); } return false; }
    this.hp = 0; this.dead = true; this.an.loop = ''; this.an.aiming = false; if (this.rag) this.rag.tone = 0.25; else this.fall(this.v.x + dx * 1.6, 0.6, this.v.z + dz * 1.6, 1.2, 0.25); this.g.died?.(this, by, how); return true;
  }
  /** Turns towards a heading at a natural pace. */
  face(yaw: number, dt: number, rate = 5) { this.yaw = wrapPi(this.yaw + clamp(wrapPi(yaw - this.yaw), -rate * dt, rate * dt)); }
  /** Points the head at a world position (null = straight ahead). */
  watch(t: Vec | null) { if (!t) { this.an.look = null; return; } const dx = t.x - this.p.x, dy = t.y - this.p.y, dz = t.z - this.p.z, s = Math.sin(this.yaw), k = Math.cos(this.yaw), L = (this.an.look ?? [0, 0, 0]) as number[]; L[0] = dx * k - dz * s; L[1] = dy; L[2] = dx * s + dz * k; this.an.look = L; }
  /** Aims the weapon at a world point. */
  aimAt(t: Vec) { const c = this.p, h = this.def.h, dx = t.x - c.x, dy = t.y - (c.y + 1.42 * h), dz = t.z - c.z, s = Math.sin(this.yaw), k = Math.cos(this.yaw), l = Math.hypot(dx, dy, dz) || 1, A = this.an.aim; A[0] = (dx * k - dz * s) / l; A[1] = dy / l; A[2] = (dx * s + dz * k) / l; }
  mood(m: number, dt: number) { this.an.mood = approach(this.an.mood, m, dt * 2); }
  remove() { if (this.gone) return; this.gone = true; if (this.auto) this.auto.empty(this); if (this.rag) { this.rag.remove(); this.rag = null; } if (this.prop >= 0) this.g.props.free(this.prop); this.prop = -1; this.g.crowd.release(this.slot); this.slot = -1; }
}
