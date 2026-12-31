// What all vehicles share: the rigid body, damage and dents, water and the event hooks used by the game.
import { clamp } from '../core/math.ts';
import type { Wheel } from './wheel.ts';
import { HULL, MODEL, SPEC, type Kind, type Model, type Spec } from './specs.ts';
import { Body, GRAV, LAYER, RAPIER, mask, yawQ, type Phys, type Sim, type Vec } from './world.ts';

/** Pilot input, shared by the player and by the AI. */
export interface Ctl { gas: number; rev: number; steer: number; hand: boolean; pitch: number; roll: number; yaw: number; lift: number }
export const ctl = (): Ctl => ({ gas: 0, rev: 0, steer: 0, hand: false, pitch: 0, roll: 0, yaw: 0, lift: 0 });
export interface SeaLike { height(x: number, z: number, n?: { x: number; z: number }): number; isWater(x: number, z: number): boolean; /** the swimming pool a body is in */ tanque?(x: number, y: number, z: number): { y: number } | null }
export interface Crash { dv: number; p: Vec; dir: Vec; other: Sim | null }
const tmp: Vec = { x: 0, y: 0, z: 0 }, tv: Vec = { x: 0, y: 0, z: 0 };

export abstract class Vehicle implements Sim {
  kind: Kind; id: string; P: Phys; b: Body; spec: Spec; model: Model; ctl = ctl(); cols: RAPIER.Collider[] = []; I: Vec; sea: SeaLike | null;
  /** 0..1000; smokes under 420, burns at 0 and explodes when `fuse` runs out. */
  hp = 1000; fuse = -1; dead = false; dents: number[][] = []; dentVer = 0; engineOn = false; rpm = 0; load = 0; under = 0; flood = 0; occupied = false; assist = 1; onCrash: ((c: Crash) => void) | null = null; age = 0; ground = 0;
  constructor(P: Phys, id: string, x: number, y: number, z: number, yaw: number, sea: SeaLike | null, com: Vec, asleep = false) {
    this.P = P; this.id = id; this.spec = SPEC[id]; this.model = MODEL[id]; this.kind = this.spec.kind; this.sea = sea; const s = this.spec, m = this.model, L = m.L, W = Math.min(m.W, 3.4), H = Math.min(m.H, 2.4), k = s.m / 12; this.I = { x: k * (L * L + H * H) * 0.86, y: k * (L * L + W * W) * 0.9, z: k * (W * W + H * H) * 1.05 };
    if (this.kind === 'aviao') { const big = L > 14 ? (L / 8.3) ** 2 : 1; this.I.z = s.m * 1.5 * big; this.I.x = s.m * 2.4 * big; this.I.y = s.m * 3.3 * big; } const d = RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(yawQ(yaw)).setAdditionalMassProperties(s.m, com, this.I, { x: 0, y: 0, z: 0, w: 1 }).setSoftCcdPrediction(0.4); if (asleep) d.setSleeping(true); const b = P.w.createRigidBody(d);
    for (const h of HULL[id]) { const c = (RAPIER.ColliderDesc.convexHull(new Float32Array(h)) ?? RAPIER.ColliderDesc.cuboid(W / 2, H / 3, L / 2).setTranslation(0, H / 2, 0)).setDensity(0).setFriction(0.32).setRestitution(0.12).setCollisionGroups(mask(LAYER.car, 0xffff & ~LAYER.loose)).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(s.m * 9); this.cols.push(P.w.createCollider(c, b)); }
    this.b = new Body(b); P.add(this, this.cols);
  }
  get speed() { const { v, f } = this.b; return v.x * f.x + v.y * f.y + v.z * f.z; }
  get speedAbs() { const { v } = this.b; return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z); }
  declare wheels?: Wheel[];
  get flatTyre() { return this.wheels?.some((w) => w.flat) ?? false; }
  get broken() { return this.dead || this.hp <= 0 || this.flood > 0.55; }
  abstract drive(h: number): void;
  /** set while the vehicle follows a drawn path instead of the laws of motion */ rail: ((h: number) => void) | null = null;
  pre(h: number) {
    const b = this.b; b.keep(); if (this.rail) { this.rail(h); return; } if (b.b.isSleeping()) { if (!this.occupied) return; b.b.wakeUp(); } this.age += h; if (this.sea) this.water(h); this.drive(h); b.flush(h, this.occupied); if (this.fuse > 0 && (this.fuse -= h) <= 0) this.fuse = 0;
  }
  post(_h: number) { if (!this.b.b.isSleeping()) this.b.read(); }
  remove() { this.P.drop(this, this.b.b); }
  place(x: number, y: number, z: number, yaw: number) { const b = this.b; b.b.setTranslation({ x, y, z }, true); b.b.setRotation(yawQ(yaw), true); b.b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.b.setAngvel({ x: 0, y: 0, z: 0 }, true); b.read(); b.keep(); }

  /** how much a crash hurts, 1 = normal; racers and escorts take less */ frail = 1;
  damage(q: number) { if (this.dead) return; this.hp -= q / this.spec.tough; if (this.hp <= 0 && this.fuse < 0) this.fuse = 7; }
  quickRepair() {
    if (this.dead) return;
    this.hp = Math.min(1000, Math.max(0, this.hp) * 0.5 + 560);
    this.fuse = -1;
  }
  repair() {
    this.hp = 1000; this.fuse = -1; this.dents.length = 0; this.dentVer++; this.flood = 0;
    if (this.wheels) for (const w of this.wheels) w.flat = false;
  }
  dent(p: Vec, depth: number) {
    const b = this.b, d = tmp; d.x = p.x - b.p.x; d.y = p.y - b.p.y; d.z = p.z - b.p.z; b.loc(d, d); for (const q of this.dents) if ((q[0] - d.x) ** 2 + (q[1] - d.y) ** 2 + (q[2] - d.z) ** 2 < 0.36) { q[3] = Math.min(0.34, q[3] + depth * 0.6); this.dentVer++; return; }
    if (this.dents.length >= 6) this.dents.sort((x, y) => y[3] - x[3]).pop(); this.dents.push([d.x, d.y, d.z, Math.min(0.3, depth)]); this.dentVer++;
  }
  contact(force: number, other: Sim | null, p: Vec, dir: Vec) {
    let dv = (force * this.P.h) / this.spec.m; if (dv < 0.5) return;
    // two contacts pushing against each other (a skid wedged in the ground) report a big force without moving anything: trust what the body really felt
    const n = this.b.b.linvel(), a = this.b.b.angvel(), v = this.b.v, w = this.b.w, felt = Math.sqrt((n.x - v.x) ** 2 + (n.y - v.y) ** 2 + (n.z - v.z) ** 2) + Math.sqrt((a.x - w.x) ** 2 + (a.y - w.y) ** 2 + (a.z - w.z) ** 2) * this.model.L * 0.35; dv = Math.min(dv, felt * 1.1); if (dv < 0.5) return;
    if (dv > 1.1) { this.damage(Math.min(520, 6.4 * Math.pow(dv - 1, 1.42)) * this.frail); if (dv > 1.8) this.dent(p, 0.03 + dv * 0.016); } this.onCrash?.({ dv, p, dir, other });
  }
  /** Floating and drag for land vehicles; boats override this. */
  /** Arrasto pelo ar relativo e pressão das rajadas sobre a lateral exposta. */
  protected arrasto(area: number, vertical: number) {
    const { b, P, model } = this, v = b.v, w = P.wind;
    const x = v.x - w.x, z = v.z - w.z, rho = P.ar.densidade * 0.5;
    const q = -rho * area * Math.hypot(x, v.y, z);
    b.force(q * x, q * v.y * vertical, q * z);
    if (P.ar.frente && P.ar.velocidade > 5) {
      const lado = w.x * b.l.x + w.z * b.l.z;
      const f = rho * lado * Math.abs(lado) * model.L * Math.min(model.W * 0.55, 1.6);
      b.force(f * b.l.x, 0, f * b.l.z);
    }
  }

  protected water(h: number) {
    const b = this.b, s = this.sea!, m = this.model; this.under = 0; if (b.p.y > 4 || !s.isWater(b.p.x, b.p.z)) return; const n = 6, hx = Math.min(m.W, 2.4) * 0.4, hz = Math.min(m.L, 7) * 0.4, H = Math.min(1.2, m.H * 0.6), lift = Math.max(0.12, 1.55 - this.flood * 1.75); let wet = 0;
    for (let i = 0; i < n; i++) { const q = b.at(i % 2 ? hx : -hx, 0.1, ((i >> 1) - 1) * hz, tmp), d = clamp((s.height(q.x, q.z) - q.y) / H, 0, 1); if (d <= 0) continue; wet += d / n; b.vel(q, tv); const k = (this.spec.m * d) / n; b.force(-tv.x * k * 1.1, k * GRAV * lift - tv.y * k * 2.4, -tv.z * k * 1.1, q); }
    this.under = wet; if (wet > 0.3) this.flood = Math.min(1, this.flood + h * 0.11 * wet); if (wet > 0) b.torque(-b.w.x * this.I.x * wet, -b.w.y * this.I.y * wet, -b.w.z * this.I.z * wet);
  }
}
