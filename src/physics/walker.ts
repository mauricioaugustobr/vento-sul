// The player's body: a kinematic capsule that walks, jumps, climbs, swims, free-falls and glides under a parachute.
import { approach, clamp, damp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import type { SeaLike, Vehicle } from './vehicle.ts';
import { GRAV, LAYER, RAPIER, mask, type Phys, type Sim, type Vec } from './world.ts';

/** How something flies: speed hands off and with the brakes on, how fast it sinks either way, how it turns. */
export interface Velame { v0: number; v1: number; s0: number; s1: number; vira: number; /** share of the rising air it catches */ sobe: number; /** time to answer */ k: number }
export const VELAMES: Record<'quadrado' | 'asa', Velame> = { quadrado: { v0: 9.5, v1: 3.2, s0: 5.2, s1: 2.2, vira: 1.25, sobe: 0.75, k: 1.7 }, asa: { v0: 13.5, v1: 8.6, s0: 1.35, s1: 0.95, vira: 0.72, sobe: 1, k: 1.1 } };
export type Mode = 'chao' | 'ar' | 'agua' | 'queda' | 'paraquedas' | 'escalando' | 'escada' | 'preso';
/** A ladder being climbed: foot, direction of the wall, slope (sine and cosine), how far up the feet are and may go, where to step off. */
export interface Stair { x: number; y: number; z: number; dx: number; dz: number; sn: number; cs: number; s: number; v: number; top: number; out: { x: number; y: number; z: number; over: number } | null; /** -1 down .. 1 up */ rise: number; fast: boolean; /** getting on: progress, duration, start, and a height to stay above */ k: number; dur: number; x0: number; y0: number; z0: number; over: number; sx: number; sy: number; sz: number }
// The capsule floats 0.4 m above the ground: kerbs and steps are felt by rays under the feet, walls by the capsule.
const R = 0.27, HALF = 0.4, MID = 1.09, STEP = 0.46, BLOCK = mask(LAYER.body, LAYER.world | LAYER.car | LAYER.loose | LAYER.prop), /** on foot also the walls above the ship's railings */ A_PE = mask(LAYER.body, LAYER.world | LAYER.car | LAYER.loose | LAYER.prop | LAYER.guarda), GUARDA = mask(LAYER.body, LAYER.guarda), PROBE = [0, 0, 0.17, 0, -0.17, 0, 0, 0.17, 0, -0.17];
/** Metres per second: walking is the rule, running is asked for; out of breath a run becomes slower and stays there. */
export const RUN = { walk: 1.75, jog: 4.3, sprint: 7, cansa: 4.9 };

export class Walker implements Sim {
  kind = 'pessoa'; P: Phys; body: RAPIER.RigidBody; col: RAPIER.Collider; kcc: RAPIER.KinematicCharacterController; sea: SeaLike | null;
  /** position of the feet, velocity, heading */
  p: Vec = { x: 0, y: 0, z: 0 }; p0: Vec = { x: 0, y: 0, z: 0 }; v: Vec = { x: 0, y: 0, z: 0 }; yaw = 0; mode: Mode = 'chao'; enabled = true; crouch = false;
  /** wanted horizontal velocity (world), and buttons */
  wish = { x: 0, z: 0 }; jump = false; dive = 0; steer = 0; brake = 0; face: number | null = null; hasChute = false; chute = 0; airT = 0; depth = 0; slopeN: Vec = { x: 0, y: 1, z: 0 }; surf = 'calcada'; water = -99; groundCar: Vehicle | null = null; bank = 0; /** what is open above the head */ velame: Velame = VELAMES.quadrado; /** wings of the flying suit, 0 folded to 1 spread; `planar` asks for them */ asas = 0; planar = false; /** speed of the rising air at a place, metres a second */ subida: ((x: number, y: number, z: number) => number) | null = null; /** the canopy cannot be let go */ firme = false; /** a floor that goes up or down with the player on it */ plataforma: { y: number; v: number } | null = null;
  climb = { t: 0, dur: 0, h: 0, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, /** height to pass over on the way */ over: -99 }; stair: Stair | null = null; onLand: ((v: number) => void) | null = null; onSplash: ((v: number) => void) | null = null; onBump: ((c: RAPIER.Collider) => void) | null = null; private jumpBuf = 0; private coyote = 0; private tr: Vec = { x: 0, y: 0, z: 0 };
  constructor(P: Phys, x: number, y: number, z: number, sea: SeaLike | null = null) {
    this.P = P; this.sea = sea; this.body = P.w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y + MID, z)); this.col = P.w.createCollider(RAPIER.ColliderDesc.capsule(HALF, R).setCollisionGroups(mask(LAYER.body, LAYER.prop)).setFriction(0), this.body); const k = (this.kcc = P.w.createCharacterController(0.02)); k.setUp({ x: 0, y: 1, z: 0 }); k.setMaxSlopeClimbAngle(0.92); k.setMinSlopeSlideAngle(0.86); k.disableAutostep(); k.disableSnapToGround(); k.setApplyImpulsesToDynamicBodies(false); k.setCharacterMass(80); this.place(x, y, z); P.sims.add(this);
  }
  place(x: number, y: number, z: number, yaw = this.yaw) { Object.assign(this.p, { x, y, z }); Object.assign(this.p0, this.p); Object.assign(this.v, { x: 0, y: 0, z: 0 }); this.yaw = yaw; this.mode = 'chao'; this.stair = null; this.sai = null; this.groundCar = null; this.chute = this.asas = 0; this.planar = this.firme = false; this.velame = VELAMES.quadrado; this.airT = this.coyote = this.jumpBuf = 0; this.jump = false; this.sync(true); }
  /** Test the whole walking capsule before handing control back, including the vehicle itself. */
  fits(x: number, y: number, z: number) {
    return !this.P.w.intersectionWithShape({ x, y: y + MID, z }, { x: 0, y: 0, z: 0, w: 1 }, this.col.shape, undefined, A_PE, this.col);
  }
  /** Does somebody standing here overlap this vehicle? */
  toca(x: number, y: number, z: number, v: Vehicle) {
    return !!this.P.w.intersectionWithShape({ x, y: y + MID, z }, { x: 0, y: 0, z: 0, w: 1 }, this.col.shape, undefined, mask(LAYER.body, LAYER.car), this.col, undefined, (c) => this.P.owner.get(c.handle) === v);
  }
  /** On the way out of something solid, where the usual walking cannot help. */
  sai: { t: number; dur: number; x0: number; y0: number; z0: number; x1: number; y1: number; z1: number } | null = null;
  desliza(x: number, y: number, z: number) { const p = this.p, d = Math.hypot(x - p.x, z - p.z); this.sai = { t: 0, dur: clamp(d / 4.5, 0.12, 0.5), x0: p.x, y0: p.y, z0: p.z, x1: x, y1: y, z1: z }; Object.assign(this.v, { x: 0, y: 0, z: 0 }); }
  private sync(hard = false) { this.tr.x = this.p.x; this.tr.y = this.p.y + MID; this.tr.z = this.p.z; if (hard) this.body.setTranslation(this.tr, true); else this.body.setNextKinematicTranslation(this.tr); }
  /** Apply an on-foot contact without resetting a jump, swim or other input.
   * Both interpolation endpoints and the Rapier capsule must stay outside. */
  corrigirContato() {
    this.p0.x = this.p.x; this.p0.z = this.p.z;
    this.sync(true);
  }
  enable(on: boolean) { this.enabled = on; this.body.setEnabled(on); if (on) this.sync(true); }
  get speed() { return Math.hypot(this.v.x, this.v.z); }
  press() { this.jumpBuf = 0.14; }

  /** Ground under the feet: height, normal and owner; `gap` is how far below the feet it may be. */
  private g = { y: -99, ny: 1, nx: 0, nz: 0, car: null as Vehicle | null, on: false };
  feel(gap: number): boolean {
    const { p, P, g } = this; let mid = -99, top = -99; g.on = false; g.car = null; for (let i = 0; i < 10; i += 2) { const c = P.ray(p.x + PROBE[i], p.y + 0.62, p.z + PROBE[i + 1], 0, -1, 0, 0.62 + gap, BLOCK); if (!c || c.y > p.y + STEP) continue; if (i === 0) { mid = c.y; g.nx = c.nx; g.ny = c.ny; g.nz = c.nz; } else if (c.ny < 0.5) continue; if (c.y > top) { top = c.y; const o = P.owner.get(c.col.handle) as Vehicle | undefined; g.car = o && 'spec' in o ? o : null; if (i === 0) this.surf = P.surface(c); } }
    if (top < -90) return false; if (mid < -90) { g.ny = 1; g.nx = g.nz = 0; g.y = top; } else g.y = (mid + top) / 2; g.on = true; return true;
  }
  /** Looks for a ledge in front that can be climbed. */
  private ledge(): boolean {
    const { p, P } = this, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), S = mask(LAYER.body, LAYER.world | LAYER.car | LAYER.loose); if (P.ray(p.x, p.y + 1.1, p.z, fx, 0, fz, 1.3, GUARDA)) return false; let wall = 0; for (const h of [0.55, 1.1, 1.7]) { const c = P.ray(p.x, p.y + h, p.z, fx, 0, fz, 0.95, S); if (c && Math.abs(c.ny) < 0.5) { wall = c.t; break; } } if (!wall) return false;
    const x = p.x + fx * (wall + 0.32), z = p.z + fz * (wall + 0.32), t = P.ray(x, p.y + 2.65, z, 0, -1, 0, 2.3, S); if (!t || t.ny < 0.7) return false; const y = t.y, up = y - p.y; if (up < 0.5 || up > 2.4) return false; if (P.ray(x, y + 0.05, z, 0, 1, 0, 1.55, S) || P.ray(p.x, p.y + 1.7, p.z, 0, 1, 0, Math.max(0.1, up - 0.1), S)) return false;
    this.climb = { t: 0, dur: 0.34 + up * 0.3, h: up, x0: p.x, y0: p.y, z0: p.z, x1: x, y1: y + 0.02, z1: z, over: -99 }; this.mode = 'escalando'; return true;
  }
  pre(h: number) {
    Object.assign(this.p0, this.p); if (!this.enabled || this.mode === 'preso') return; const { p, v, P } = this, sea = this.sea; this.jumpBuf -= h; if (this.jump) { this.jump = false; this.jumpBuf = 0.14; }
    const tq = sea?.tanque?.(p.x, p.y, p.z); this.water = tq ? tq.y : sea && p.y < 5 && sea.isWater(p.x, p.z) ? sea.height(p.x, p.z) : -99; this.depth = this.water - p.y;
    if (this.sai) { const c = this.sai; c.t += h; const k = smooth(0, 1, sat(c.t / c.dur)); p.x = lerp(c.x0, c.x1, k); p.y = lerp(c.y0, c.y1, k); p.z = lerp(c.z0, c.z1, k); this.airT = 0; if (c.t >= c.dur) { this.sai = null; if (this.mode === 'ar') this.mode = 'chao'; } this.sync(true); return; }
    if (this.mode === 'escalando') { const c = this.climb; c.t += h; const k = sat(c.t / c.dur), a = smooth(0, 0.68, k), b = smooth(0.45, 1, k); p.x = lerp(c.x0, c.x1, b); p.z = lerp(c.z0, c.z1, b); p.y = c.over > Math.max(c.y0, c.y1) ? (k < 0.58 ? lerp(c.y0, c.over, smooth(0, 0.58, k)) : lerp(c.over, c.y1, smooth(0.62, 1, k))) : lerp(c.y0, c.y1, a); v.x = v.y = v.z = 0; if (k >= 1) { this.mode = 'chao'; this.airT = 0; } this.sync(); return; }
    if (this.mode === 'escada') { this.rungs(h); return; }
    if (this.depth > 1.3 && this.mode !== 'agua') { this.onSplash?.(-v.y); this.mode = 'agua'; this.chute = 0; v.y *= 0.35; } if (this.mode === 'agua') { this.swim(h); return; }
    // A second press just after stepping off a roof must not expire while
    // waiting for free fall. Clearance protects normal jumps and low dives.
    if (this.mode === 'ar') {
      const deploy = this.jumpBuf > 0 && this.hasChute;
      if ((deploy || v.y < -13) && this.clearance() > (deploy ? 8 : 14)) this.mode = 'queda';
    }
    if (this.mode === 'queda' || this.mode === 'paraquedas') { this.fly(h); return; }

    const ground = this.mode === 'chao', W = this.wish, car = this.groundCar, gx = car && ground ? car.b.v.x : 0, gz = car && ground ? car.b.v.z : 0, acc = ground ? 26 : 5; let ax = W.x + gx - v.x, az = W.z + gz - v.z; const L = Math.hypot(ax, az), st = acc * h * (Math.hypot(W.x, W.z) < 0.1 ? 1.2 : 1); if (L > st) { ax *= st / L; az *= st / L; } v.x += ax; v.z += az; if (this.depth > 0.5) { const q = Math.pow(0.12, h * sat(this.depth - 0.3)); v.x *= q; v.z *= q; }
    const want = this.face ?? (Math.hypot(W.x, W.z) > 0.2 ? Math.atan2(W.x, W.z) : this.yaw), dy = wrapPi(want - this.yaw), rate = (this.face !== null ? 14 : lerp(11, 6.5, sat(this.speed / 7))) * h; this.yaw = wrapPi(this.yaw + clamp(dy * damp(16, h) * 1.4, -rate, rate));
    this.coyote = ground ? 0.1 : this.coyote - h; if (this.jumpBuf > 0) { if (this.ledge()) { this.jumpBuf = 0; return; } if (this.coyote > 0) { this.jumpBuf = this.coyote = 0; v.y = 5.1 + (car ? car.b.v.y : 0); this.mode = 'ar'; this.airT = 0; } }
    const T = this.tr, n0 = this.g; if (this.mode === 'chao') { v.y = 0; if (n0.on && n0.ny < 0.64 && !n0.car) { const k = 14 * h, d = v.x * n0.nx + v.z * n0.nz; v.x += n0.nx * k; v.z += n0.nz * k; if (d < 0) { v.x -= n0.nx * d * 0.6; v.z -= n0.nz * d * 0.6; } } } else v.y = Math.max(v.y - GRAV * (v.y > 0 ? 1.15 : 1.45) * h, -58);
    T.x = v.x * h; T.y = v.y * h; T.z = v.z * h; const fall = v.y; const oco = P.noOco(p.x, p.y + 0.9, p.z); this.kcc.computeColliderMovement(this.col, T, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, A_PE, oco ? (c) => c.handle !== this.col.handle && !P.solo(c) : (c) => c.handle !== this.col.handle); const m = this.kcc.computedMovement(); p.x += m.x; p.z += m.z; if (v.y > 0 && m.y < T.y * 0.4) v.y = 0; p.y += v.y < 0 ? T.y : m.y;
    const lost = Math.hypot(m.x, m.z) / Math.max(Math.hypot(T.x, T.z), 1e-6); if (lost < 0.9 && this.speed > 0.4) { v.x = lerp(v.x, m.x / h, 0.35); v.z = lerp(v.z, m.z / h, 0.35); }
    for (let i = 0, n = this.kcc.numComputedCollisions(); i < n; i++) { const c = this.kcc.computedCollision(i)?.collider; if (c) { this.onBump?.(c); const b = c.parent(); if (b?.isDynamic() && b.mass() < 200) b.applyImpulse({ x: v.x * 60 * h, y: 0, z: v.z * 60 * h }, true); } }
    const drop = this.mode === 'chao' ? 0.42 : Math.max(0.02, -v.y * h), on = (this.mode === 'chao' || v.y <= 0.1) && this.feel(drop), g = this.g; this.groundCar = on ? g.car : null;
    if (on && (this.mode === 'chao' || p.y <= g.y + 0.03)) { const e = g.y - p.y, r = Math.max(2.6, this.speed * 1.15 + (g.car ? g.car.speedAbs : 0)) * h; if (this.mode === 'ar') { this.mode = 'chao'; p.y = Math.max(p.y, g.y - 0.12); this.onLand?.(-fall); v.y = 0; } else p.y += clamp(e, -r * 1.3, r); this.airT = 0; if (g.car) this.yaw = wrapPi(this.yaw + g.car.b.w.y * h); } else { this.airT += h; if (this.mode === 'chao') { this.mode = 'ar'; v.y = -0.3; } }
    { /* rays still see a moving floor where it was one step ago, so its height is taken from the lift itself */ const q = this.plataforma; if (q) p.y = this.mode === 'chao' && Math.abs(q.y - p.y) < 0.6 ? q.y + q.v * h : p.y + q.v * h; } const low = P.ter.y(p.x, p.z); if (p.y < low - 1.2 && P.ter.h.length && !oco) { p.y = P.floor(p.x, p.z, low + 1.5) + 0.02; v.y = 0; } this.sync();
  }
  /** Up and down a ladder: the body hangs a little in front of the rungs. */
  private rungs(h: number) {
    const { p, v } = this, L = this.stair; if (!L) { this.mode = 'ar'; return; } const q = L.rise * (L.fast ? 2.35 : 1.5), on = L.k >= 1; L.v += ((on ? q : 0) - L.v) * damp(11, h); L.s = clamp(L.s + L.v * h, 0, L.top); const x = L.x + L.dx * (L.cs * L.s - 0.13), y = L.y + L.sn * L.s, z = L.z + L.dz * (L.cs * L.s - 0.13); this.yaw = wrapPi(this.yaw + wrapPi(Math.atan2(L.dx, L.dz) - this.yaw) * damp(on ? 14 : 8, h));
    if (!on) { L.k = Math.min(1, L.k + h / L.dur); const k = smooth(0, 1, L.k), up = Math.max(0, L.over - (L.y0 + y) / 2); p.x = lerp(L.x0, x, k); p.z = lerp(L.z0, z, k); p.y = lerp(L.y0, y, k) + 4 * k * (1 - k) * up; } else { p.x = x; p.y = y; p.z = z; } v.x = v.z = 0; v.y = 0; this.airT = 0;
    if (on) {
      if (this.jumpBuf > 0) { this.jumpBuf = 0; this.stair = null; if (this.ledge()) return; this.mode = 'ar'; v.x = -L.dx * 2; v.z = -L.dz * 2; v.y = 0.8; return; }
      if (L.rise < -0.1 && L.s <= 0.02) { this.stair = null; this.mode = 'chao'; p.y = Math.max(p.y, L.sy); v.x = -L.dx * 1.2; v.z = -L.dz * 1.2; }
      else if (L.rise > 0.1 && L.s >= L.top - 0.004 && L.out) { const o = L.out; this.climb = { t: 0, dur: 0.95, h: Math.max(0.6, o.over - p.y), x0: p.x, y0: p.y, z0: p.z, x1: o.x, y1: o.y, z1: o.z, over: o.over }; this.stair = null; this.mode = 'escalando'; }
    } this.sync();
  }
  private slide(h: number, x: number, y: number, z: number): boolean { const T = this.tr; T.x = x * h; T.y = y * h; T.z = z * h; this.kcc.computeColliderMovement(this.col, T, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, BLOCK, (c) => c.handle !== this.col.handle); const m = this.kcc.computedMovement(); this.p.x += m.x; this.p.y += m.y; this.p.z += m.z; const g = y <= 0 && this.feel(Math.max(0.03, -y * h)) && this.p.y <= this.g.y + 0.04; if (g) this.p.y = Math.max(this.p.y, this.g.y); this.sync(); return g; }
  private swim(h: number) {
    const { v, p, wish: W } = this, k = damp(2.6, h); v.x += (W.x * 0.55 - v.x) * k; v.z += (W.z * 0.55 - v.z) * k; const top = this.water - 1.42, want = this.dive ? -1.7 * this.dive : clamp((top - p.y) * 3.2, -2, 2.2); v.y += (want - v.y) * damp(4, h); if (Math.hypot(W.x, W.z) > 0.2) { const dy = wrapPi(Math.atan2(W.x, W.z) - this.yaw); this.yaw = wrapPi(this.yaw + dy * damp(5, h)); }
    if (this.jumpBuf > 0 && p.y > top - 0.35 && this.ledge()) { this.jumpBuf = 0; return; } const g = this.slide(h, v.x, v.y, v.z); if (this.water < -50 || (this.depth < 1.12 && g)) { this.mode = 'chao'; v.y = 0; }
  }
  private clearance() {
    const { x, y, z } = this.p;
    const water = this.sea?.isWater(x, z) ? this.sea.height(x, z) : -Infinity;
    return y - Math.max(this.water, water, this.P.floor(x, z, y + 0.5));
  }
  private fly(h: number) {
    const { v, p } = this;
    if (this.jumpBuf > 0) {
      this.jumpBuf = 0;
      if (this.mode === 'queda' && this.hasChute) {
        this.mode = 'paraquedas'; this.chute = 0;
      } else if (this.mode === 'paraquedas' && !this.firme && this.chute >= 1 && this.clearance() > 6) {
        // Preserve an intentional cutaway, but ignore double taps during inflation.
        this.mode = 'queda'; this.chute = 0;
      }
    }
    const open = this.mode === 'paraquedas';
    const A = this.velame, up = this.subida ? this.subida(p.x, p.y, p.z) : 0; this.asas = approach(this.asas, !open && this.planar ? 1 : 0, h * 2.2); this.bank = approach(this.bank, this.steer, h * 2.5); this.yaw = wrapPi(this.yaw + this.bank * h * (open ? A.vira : lerp(1.6, 0.95, this.asas))); const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); let sp: number, vy: number, k: number; if (open) { this.chute = Math.min(1, this.chute + h * 0.9); const fl = this.brake, d = A === VELAMES.asa ? this.dive : 0; sp = lerp(A.v0, A.v1, fl) + d * 11; vy = lerp(-A.s0, -A.s1, fl) - Math.abs(this.bank) * A.s0 * 0.5 - d * d * 5.5 + up * A.sobe; k = this.chute * A.k; } else { const e = this.asas; sp = lerp(14 * sat(0.35 + this.dive * 0.9), 41 + this.dive * 16 - this.brake * 17, e); vy = lerp(-52 - this.dive * 12 + this.brake * 9, -13.5 - this.dive * 17 + this.brake * 5, e); k = lerp(0.32, 0.55, e); } const W = this.P.wind, wk = open && A === VELAMES.asa ? 0.16 : 0.5; v.x += (fx * sp + W.x * wk - v.x) * damp(k * 1.1, h); v.z += (fz * sp + W.z * wk - v.z) * damp(k * 1.1, h); v.y += (vy - v.y) * damp(open ? k : lerp(0.2, 0.75, this.asas), h);
    const was = v.y; if (this.slide(h, v.x, v.y, v.z)) { this.mode = 'chao'; this.chute = 0; this.asas = 0; this.airT = 0; v.y = 0; this.onLand?.(open ? Math.max(0, -was - 3) : -was); }
  }
  remove() { this.P.sims.delete(this); this.P.w.removeCharacterController(this.kcc); this.P.w.removeRigidBody(this.body); }
}
