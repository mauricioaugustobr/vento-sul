// A vehicle in the city: physics, looks, seats, lamps, siren and all the smoke, sparks and tyre marks it leaves behind.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { approach, clamp, damp, lerp, sat, smooth } from '../core/math.ts';
import type { Ladder } from '../game/escada.ts';
import type { Game } from '../game/game.ts';
import { LIGHTS, Look, type Pose } from '../gfx/fleet.ts';
import { farois, luzesDeBordo } from '../gfx/farois.ts';
import { varredura } from '../gfx/parabrisa.ts';
import { Heli, Plane } from '../physics/air.ts';
import { Bike } from '../physics/bike.ts';
import { Boat } from '../physics/boat.ts';
import { Car } from '../physics/car.ts';
import { MODEL, SPEC, nameOf } from '../physics/specs.ts';
import type { Vehicle } from '../physics/vehicle.ts';
import { SURF, type Vec } from '../physics/world.ts';
import type { Body } from './motion.ts';
import type { Person } from './person.ts';
import type { Rig } from './rig.ts';

export type Role = 'parado' | 'transito' | 'policia' | 'missao' | 'jogador' | 'corrida' | /** somebody of their own */ 'figura';
export interface SeatDef { p: number[]; body: Body; wheel?: number[]; /** which way somebody standing there looks, radians from straight ahead */ yaw?: number }
/** Where the helper stands in the open side door of the delivery truck. */
export const VAO = [-0.72, 1.035, -0.02];
/** Where the back seat of each car really is: how far behind the front one, how much higher, how far from the middle (tools/blender/cars.py). */
const ATRAS: Record<string, number[]> = { marujo: [0.79, 0.03, 0.34], pipoca: [0.75, 0.02, 0.31], jangada: [0.8, 0.02, 0.36], boiadeiro: [0.66, 0, 0.37], joaninha: [0.58, 0.03, 0.27], hum: [0.74, 0.02, 0.3], beijaflor: [0.85, 0.02, 0.4] };
/** Where the wheel lies flat and far away, the driver sits forward on the seat, metres. */
const FRENTE: Record<string, number> = { duna: 0.05, arraia: 0.08 };
// In the narrowest cabins the outer bolster moves the seated hip 25 mm
// inboard of the nominal cushion centre. The deepest bucket also compresses
// 20 mm. Apply the same support on both sides, leaving wheel and doors fixed.
const BUCKETS = new Set(['sp05', 'sp16', 'sp22', 'sp28', 'sp29']);
/** Seats of a model: the driver first, then passengers. */
export function seatsOf(id: string): SeatDef[] {
  const m = MODEL[id], s = SPEC[id], k = s.kind; if (id === 'circular') return [{ p: [0.72, 1.16, 4.42], body: 'volante', wheel: [0.72, 1.62, 4.85] }, { p: [-0.6, 1.2, 1.6], body: 'carona' }, { p: [.6,1.2,1.6], body:'carona' }]; if (id === 'apressado') return [{ p: [0.62, 1.42, 1.94], body: 'volante', wheel: [0.62, 1.86, 2.35] }, { p: [-0.62, 1.42, 1.9], body: 'carona' }, { p: VAO, body: 'pe', yaw: -Math.PI / 2 }]; if (id === 'estradeiro') return [{ p: [0.62, 1.42, 2.39], body: 'volante', wheel: [0.62, 1.86, 2.8] }, { p: [-0.62, 1.42, 2.35], body: 'carona' }];
  const q = m.seat!, o: SeatDef[] = []; if (k === 'moto') return [{ p: q, body: 'moto' }, { p: m.pillion!, body: 'garupa' }]; if (id === 'espuma') return [{ p: q, body: 'jet' }, { p: [0, q[1], q[2] - 0.5], body: 'garupa' }]; if (id === 'traineira') return [{ p: q, body: 'leme' }, { p: [0.95, 0.82, -2.6], body: 'pe' }, { p: [-0.95, 0.82, -3.1], body: 'pe' }, { p: [0.2, 0.82, 2.4], body: 'pe' }]; if (id==='tuiuiu') return [{p:q,body:'manche'},{p:[-.65,q[1],q[2]-3.5],body:'carona'},{p:[.65,q[1],q[2]-3.5],body:'carona'}]; if (id === 'carcara') return [{ p: q, body: 'manche' }];
  if (BUCKETS.has(id)) {
    const x = q[0] - .025, y = q[1] - (id === 'sp28' ? .02 : 0);
    return [{ p:[x, y, q[2]], body:'volante' }, { p:[-x, y, q[2]], body:'carona' }];
  }
  o.push({ p: FRENTE[id] ? [q[0], q[1], q[2] + FRENTE[id]] : q, body: k === 'aviao' || k === 'heli' ? 'manche' : 'volante' }, { p: [-q[0], q[1], q[2]], body: 'carona' }); if (s.seats >= 4) { const [z, y, x] = m.atras ?? ATRAS[id] ?? [0.86, 0.02, q[0]]; o.push({ p: [-x, q[1] + y, q[2] - z], body: 'carona' }, { p: [x, q[1] + y, q[2] - z], body: 'carona' }); } return o;
}
export function makeVehicle(g: { phys: Game['phys']; sea: Game['sea'] }, id: string, x: number, y: number, z: number, yaw: number, asleep = false): Vehicle {
  const k = SPEC[id].kind, P = g.phys, s = g.sea; return k === 'moto' ? new Bike(P, id, x, y, z, yaw, s, asleep) : k === 'barco' ? new Boat(P, id, x, y, z, yaw, s, asleep) : k === 'aviao' ? new Plane(P, id, x, y, z, yaw, s, asleep) : k === 'heli' ? new Heli(P, id, x, y, z, yaw, s, asleep) : new Car(P, id, x, y, z, yaw, s, asleep);
}
const V = new Vector3(), Q = new Quaternion(), Q2 = new Quaternion(), S = new Vector3(1, 1, 1), t: Vec = { x: 0, y: 0, z: 0 }, u: Vec = { x: 0, y: 0, z: 0 }, TAIL = ['tailL', 'tailR'];
let serial = 0;

export class Auto {
  private mooring?: Matrix4;
  /** Keep a moored hull on the swell without waking its rigid body or moving the boarding point. */
  private afloat() {
    const { sea } = this.g, { b, model } = this.v, { x, z } = b.p;
    const span = model.L * .32, dx = b.f.x * span, dz = b.f.z * span;
    const level = sea.height(x, z, t);
    const bow = sea.height(x + dx, z + dz);
    const stern = sea.height(x - dx, z - dz);
    // Average over the hull, so a short ripple never tips a long trawler.
    const fade = 1 - smooth(65, 145, this.dist);
    const pitch = clamp((bow - stern) / (2 * span), -.18, .18);
    const roll = clamp(t.x * b.f.z - t.z * b.f.x, -.14, .14) * .76;
    const gx = pitch * b.f.x + roll * b.f.z, gz = pitch * b.f.z - roll * b.f.x;
    Q.set(-gz * .5 * fade, 0, gx * .5 * fade, 1).normalize().multiply(this.q);
    V.copy(this.p);
    V.y += clamp((bow + 2 * level + stern) * .25, -.49, .49) * fade;
    return (this.mooring ??= new Matrix4()).compose(V, Q, S);
  }
  n = ++serial; g: Game; v: Vehicle; id: string; look: Look; c1: number; c2: number; kit: string; role: Role; seats: SeatDef[]; who: (Person | null)[]; M = new Matrix4(); q = new Quaternion(); p = new Vector3(); siren = false; /** indicators: 1 left, -1 right, 2 both */ ind = 0; head = false; horn = 0; /** last crash sound: strength and time */ bang = 0; bangT = -9; stolen = false; wanted = false; locked = false; dirt = 0; age = 0; dist = 0; steer = 0; leanG = 0; tiltG = 0; seen = 0; gone = false; name: string; plate = 0; box = false; private pose: Pose; private trail: (Vec | null)[] = []; private fx = 0; private blink = 0; private pv: Vec = { x: 0, y: 0, z: 0 }; private boom = false; /** set by whoever drives it */ brain: { tick(dt: number): void } | null = null; tag = ''; /** the ladder on its roof rack */ ladder: Ladder | null = null; wreckT = 0; scrape = 0; /** how far the front doors are open (left, right), and seconds somebody still holds them */ doors = [0, 0]; held = [0, 0]; keep = false; hero: boolean; private brakeLit = 0; private lit = 0; /** motorbikes: the side the rider got on from, 1 = left; the passenger takes the other one */ lado = 1; private was = [0, 0];
  constructor(g: Game, id: string, x: number, y: number, z: number, yaw: number, o: { c1?: number; c2?: number; role?: Role; kit?: string; box?: boolean; asleep?: boolean; hero?: boolean } = {}) {
    this.g = g; this.id = id; this.c1 = o.c1 ?? 0xdddddd; this.c2 = o.c2 ?? 0x222222; this.kit = o.kit ?? ''; this.role = o.role ?? 'parado'; this.name = nameOf(id, o.kit); this.hero = !!o.hero; this.box = !!o.box; this.look = new Look(g.fleet, id, this.c1, this.c2, { hero: this.hero, kit: this.kit || undefined, box: this.box }); this.seats = seatsOf(id); this.who = this.seats.map(() => null); this.v = makeVehicle(g, id, x, y, z, yaw, o.asleep); this.v.onCrash = (c) => g.crashed(this, c); this.pose = { steer: 0, spin: [0, 0, 0, 0], hubs: this.look.wheels.map((w) => w.y), bars: 0, rotor: 0, ctl: { elev: 0, ail: 0, rud: 0, flap: 0 }, gear: true, doors: this.doors }; this.sync(1);
  }
  get driver() { return this.who[0]; }
  get kind() { return this.v.kind; }
  get people() { return this.who.filter(Boolean) as Person[]; }
  /** Detailed model for the player's own car. */
  setHero(on: boolean) { if (on === this.hero) return; const vis = this.look.visible; this.hero = on; this.look.free(); this.look = new Look(this.g.fleet, this.id, this.c1, this.c2, { hero: on, kit: this.kit || undefined, box: this.box }); this.look.load(!!this.ladder); if (!vis) this.look.show(false); /* the parts of the new look have no place yet, and a car asleep is not posed again */ this.fx = 0; this.look.state = this.lit; this.look.pose(this.M, this.pose); }
  paint(c1: number, c2 = this.c2) { this.c1 = c1; this.c2 = c2; this.look.paint(c1, c2); }
  board(p: Person, seat = 0) { if (p.auto) p.auto.empty(p); const q = this.who[seat]; if (q) this.empty(q); this.who[seat] = p; p.auto = this; p.seat = seat; p.v.x = p.v.y = p.v.z = 0; if (seat === 0) { this.v.occupied = true; if (this.v.hp > 0) this.v.engineOn = true; } this.v.b.b.wakeUp(); }
  empty(p: Person) {
    // Seat and occupant can be released in either order. Never evict a replacement.
    const i = this.who.indexOf(p);
    if (i < 0 && p.auto !== this) return;
    if (i >= 0) this.who[i] = null;
    if (p.auto === this) { p.auto = null; p.an.body = 'pe'; }
    if (i === 0 || (i < 0 && p.seat === 0 && !this.who[0])) {
      this.v.occupied = false;
      if (this.v instanceof Car) this.v.playerDriving = false;
      const c = this.v.ctl;
      c.gas = c.rev = c.steer = c.pitch = c.roll = c.yaw = c.lift = 0;
      c.hand = false;
      if (this.kind === 'aviao') (this.v as Plane).aim = null;
      this.horn = 0;
    }
  }
  /** Shared phase for the glass shader and the sound of the rubber blade. */
  get fasePalheta() { return this.pose.wipe; }
  set fasePalheta(fase: number | undefined) { this.pose.wipe = fase; }
  /** World position of a local point, as drawn. */
  at(x: number, y: number, z: number, o: Vec): Vec { V.set(x, y, z).applyMatrix4(this.M); o.x = V.x; o.y = V.y; o.z = V.z; return o; }
  /** Where a person stands to use a seat: beside the door. */
  door(i: number, o: Vec = { x: 0, y: 0, z: 0 }): Vec { const s = this.seats[i].p, m = this.v.model, side = this.kind === 'moto' || this.id === 'espuma' ? 0.62 : Math.min(m.W, 2.6) / 2 + 0.42, sx = this.kind === 'moto' ? (i ? -this.lado : this.lado) : s[0] >= 0 ? 1 : -1; return this.v.b.at(sx * side, 0.2, s[2], o); }
  seatRoot(i: number, r: Rig) { const s = this.seats[i].p; this.at(s[0], s[1], s[2], t); r.root.x = t.x; r.root.y = t.y; r.root.z = t.z; const q = this.q, y = this.seats[i].yaw; if (y) { const a = Math.sin(y / 2), c = Math.cos(y / 2); r.rq[0] = q.x * c - q.z * a; r.rq[1] = q.y * c + q.w * a; r.rq[2] = q.z * c + q.x * a; r.rq[3] = q.w * c - q.y * a; return; } r.rq[0] = q.x; r.rq[1] = q.y; r.rq[2] = q.z; r.rq[3] = q.w; }

  /** Interpolated transform between the last two physics steps. */
  sync(a: number) { const b = this.v.b; this.p.set(b.p0.x + (b.p.x - b.p0.x) * a, b.p0.y + (b.p.y - b.p0.y) * a, b.p0.z + (b.p.z - b.p0.z) * a); Q.set(b.q0.x, b.q0.y, b.q0.z, b.q0.w); this.q.copy(Q).slerp(Q2.set(b.q.x, b.q.y, b.q.z, b.q.w), a); this.M.compose(this.p, this.q, S); }
  tick(dt: number, a: number) {
    const v = this.v, g = this.g, P = this.pose, L = this.look; if (v.kind === 'moto' && (v as Bike).fallen && this.who[0] && this.who[0] !== g.player?.me) g.toss(this); const swing = this.doors[0] > 0 || this.doors[1] > 0, asleep = v.b.b.isSleeping() && !v.occupied && !swing && this.age > 0.5; this.age += dt; if (swing) for (let i = 0; i < 2; i++) { this.held[i] -= dt; if (this.held[i] < 0 && this.doors[i] > 0) { this.doors[i] = Math.max(0, this.doors[i] - dt * (1.6 + v.speedAbs * 0.4 + (1.2 - this.doors[i]) * 3)); } if (this.was[i] > 0.02 && this.doors[i] <= 0.02) g.audio?.at('portafecha', v.b.p.x, v.b.p.y + 0.6, v.b.p.z, 0.7); this.was[i] = this.doors[i]; } this.dist = L.distance = Math.hypot(v.b.p.x - g.eye.x, v.b.p.y - g.eye.y, v.b.p.z - g.eye.z); if (!asleep) this.sync(a); const c = v as unknown as Car & Bike & Plane & Heli, k = this.kind, night = g.env.night > 0.35 || g.env.rain > 0.35 || g.env.weather === 'neblina'; let st = 0;
    this.steer = lerp(this.steer, k === 'carro' ? c.delta * 6 : k === 'moto' ? c.delta : v.ctl.steer, damp(14, dt)); P.volante = clamp(this.steer, -1.1, 1.1) * 1.1; { const m = this.who[0]; if (m && !m.boarding) P.puxa = (P.puxa ?? 0) + (m.an.puxa - (P.puxa ?? 0)) * damp(7, dt); } const b = v.b, ax = (b.v.x - this.pv.x) / Math.max(dt, 1e-3), az = (b.v.z - this.pv.z) / Math.max(dt, 1e-3); this.pv.x = b.v.x; this.pv.z = b.v.z; this.leanG = lerp(this.leanG, clamp((ax * b.l.x + az * b.l.z) / 12, -1, 1), damp(4, dt)); this.tiltG = lerp(this.tiltG, clamp((ax * b.f.x + az * b.f.z) / 12, -1, 1), damp(4, dt));
    this.head = v.occupied && night && !v.dead; if (this.head) st |= LIGHTS.head; const br = (k === 'carro' || k === 'moto') && v.occupied && c.braking > 0.1; this.brakeLit = br ? 0.12 : this.brakeLit - dt; if (this.brakeLit > 0) st |= LIGHTS.brake; if (k === 'carro' && v.occupied && c.reversing && Math.abs(v.speed) > 0.2) st |= LIGHTS.rev; this.blink = (this.blink + dt) % 0.8; if (this.ind && this.blink < 0.4) st |= this.ind === 2 ? LIGHTS.left | LIGHTS.right : this.ind > 0 ? LIGHTS.left : LIGHTS.right; if (this.siren) st |= LIGHTS.siren; if (v.dead) st = 0; this.dirt = Math.min(3, this.dirt); L.state = this.lit = st | (Math.floor(this.dirt) << 6);
    const floating = k === 'barco' && asleep && this.keep && this.tag === 'patio' && this.dist < 145;
    if (!asleep || this.fx === 0 || floating || this.mooring) {
      P.dirt = this.dirt;
      // The camera may lag the new origin by one tick on a region crossing.
      // Keep the driver's blade moving even while the view catches up.
      P.wipe = k === 'carro' && v.occupied && !v.dead && (this.dist < 22 || g.player?.auto === this) ?
        varredura(P.wipe, dt, g.env.rain, v.speedAbs) : undefined;
      if (k === 'carro' || k === 'moto') { P.rodas = c.wheels; const n = c.wheels.length; for (let i = 0; i < n && i < L.wheels.length; i++) { P.hubs![i] = c.hub(i); (P.spin as number[])[i] = c.wheels[i].ang; } P.steer = c.delta; P.bars = c.delta; P.crank = c.crank; } else if (k === 'aviao') { for (let i = 0; i < L.wheels.length; i++) { P.hubs![i] = c.hub(i); (P.spin as number[])[i] = c.wheels[i].ang; } P.steer = c.wheels[0].steer; P.rotor = c.spinA / 6.2832; const q = P.ctl!; q.elev = -c.de * 0.42; q.ail = c.da * 0.36; q.rud = c.dr * 0.4; q.flap = c.flaps * 0.6; P.gear = c.gearOut > 0.3; } else if (k === 'heli') P.rotor = c.angle / 6.2832; else P.bars = -c.st * 0.4;
      if (!floating) this.mooring = undefined;
      L.dents(v.dents, v.dentVer); L.pose(floating ? this.afloat() : this.M, P); this.fx = 1;
    }
    this.lamps(st, night); if (!asleep) this.effects(dt); if (v.fuse === 0 && !v.dead) this.explode(); if (v.dead) { this.wreckT += dt; if (this.wreckT < 40 && this.dist < 160 && g.rnd() < dt * 26 && v.under < 0.2) { this.at(g.rnd() - 0.5, v.model.H * 0.4, (g.rnd() - 0.5) * v.model.L * 0.7, t); g.fx.fire(t.x, t.y, t.z, 0.55 * (1 - this.wreckT / 45)); if (g.rnd() < 0.2) g.fx.light(t.x, t.y + 0.5, t.z, 10, 8, 3.6, 1); } }
  }
  private lamps(st: number, night: boolean) {
    const g = this.g, l = this.v.model.lamps, f = g.fx, d = this.dist; if (d > 260 || !(st & 63)) return;
    const b = this.v.b, face = (g.eye.x - this.p.x) * b.f.x + (g.eye.y - this.p.y) * b.f.y + (g.eye.z - this.p.z) * b.f.z;
    if (st & LIGHTS.head) {
      if (this.kind === 'barco') { luzesDeBordo(this); return; }
      farois(this, face);
      if (face < 0 && !(st & LIGHTS.brake)) for (const n of TAIL) { const h = l[n]; if (!h) continue; this.at(h[0], h[1], h[2] - 0.05, t); f.glow(t.x, t.y, t.z, 0.12, 1.1, 0.05, 0.03, 0.8); }
    }
    if (st & LIGHTS.brake && face < 0) for (const n of TAIL) { const h = l[n]; if (!h) continue; this.at(h[0], h[1], h[2] - 0.06, t); f.glow(t.x, t.y, t.z, 0.16, 2.4, 0.08, 0.05, 0.9); }
    // A small pool of light behind the car. Use the actual rear lamp
    // coordinates and share the existing budget for local lights.
    if (d < 22 && (st & (LIGHTS.brake | LIGHTS.head)) && (night || g.env.wet > .1)) {
      const left = l.tailL ?? l.tailR, right = l.tailR ?? l.tailL;
      if (left && right) {
        const brake = !!(st & LIGHTS.brake);
        const pair = this.hero && g.preset.q.npl >= 3 && Math.abs(left[0] - right[0]) > .4;
        const intensity = (brake ? 1.36 : .24) * (pair ? .58 : 1) * (1 - smooth(9, 22, d)) * (.45 + .55 * Math.max(g.env.night, g.env.wet));
        for (let i = 0; i < (pair ? 2 : 1); i++) {
          if (pair) {
            const lamp = i ? right : left;
            this.at(lamp[0], lamp[1] * .78, lamp[2] - .20, t);
          } else this.at((left[0] + right[0]) * .5, (left[1] + right[1]) * .39, (left[2] + right[2]) * .5 - .20, t);
          f.light(t.x, t.y, t.z, brake ? 2.6 : 2, intensity, intensity * .028, intensity * .012, this.hero ? 5 : 1);
        }
      }
    }
    if (st & LIGHTS.siren) { const T = (g.time * 2.6 + this.n * 0.37) % 1, y = this.kind === 'heli' ? 0.9 : this.v.model.H + 0.1, red = T < 0.5, ph = (T % 0.5) * 4 % 1 < 0.55; if (ph) { this.at(red ? 0.42 : -0.42, y, -0.1, t); f.glow(t.x, t.y, t.z, 0.5, red ? 5 : 0.3, red ? 0.25 : 0.8, red ? 0.2 : 6, 1); if (d < 90) f.light(t.x, t.y + 0.4, t.z, 17, red ? 9 : 0.4, red ? 0.6 : 1.8, red ? 0.4 : 12, 1.5); } }
  }

  private effects(dt: number) {
    const v = this.v, g = this.g, f = g.fx, b = v.b, k = this.kind, d = this.dist, near = d < 90; if (v.hp < 420 && v.under < 0.5 && d < 200 && !v.dead) { const e = v.model.engine ?? [0, k === 'moto' ? 0.5 : v.model.H * 0.55, k === 'barco' || this.id === 'relampago' || this.id === 'joaninha' || this.id === 'duna' ? -v.model.L * 0.36 : v.model.L * 0.36]; this.at(e[0], e[1], e[2], t); const bad = v.hp <= 0; if (g.rnd() < dt * (bad ? 30 : 6 + (420 - v.hp) * 0.04)) { const c = lerp(0.75, 0.06, sat((420 - v.hp) / 420)); f.smoke.add({ x: t.x, y: t.y, z: t.z, vx: b.v.x * 0.6, vy: 1.2 + g.rnd(), vz: b.v.z * 0.6, life: 1.6, s0: 0.18, s1: 1.4, r: c, g: c, b: c, a: 0.4, drag: 0.8, wind: 0.7 }); if (bad) f.fire(t.x, t.y, t.z, 0.6, b.v.x * 0.5, b.v.z * 0.5); } }
    if (k === 'carro' || k === 'moto' || k === 'aviao') {
      const W = (v as Car).wheels, sp = Math.hypot(b.v.x, b.v.z);
      let soil = 0;
      W.forEach((w, i) => {
        let on = false; if (w.touch && near) { const S = SURF[w.surf], wetv = v.P.wet; if (w.slip > 0.18 && S.dust < 0.2 && w.surf !== 'grama') { on = true; const a = sat((w.slip - 0.18) * 0.55) * (1 - wetv * 0.75) * 0.75; const q = this.trail[i]; if (q) { const l = Math.hypot(w.p.x - q.x, w.p.z - q.z); if (l > 0.28 && l < 3) { f.marks.strip(q.x, q.y + 0.012, q.z, w.p.x, w.p.y + 0.012, w.p.z, w.d.w * 0.5, a, a); this.trail[i] = { x: w.p.x, y: w.p.y, z: w.p.z }; } else if (l >= 3) this.trail[i] = null; } else this.trail[i] = { x: w.p.x, y: w.p.y, z: w.p.z }; if (w.slip > 0.5 && wetv < 0.5 && g.rnd() < dt * Math.min(22, 8 + w.slip * 8)) f.smoke.add({ x: w.p.x, y: w.p.y + 0.12, z: w.p.z, vx: b.v.x * 0.25 + (g.rnd() - 0.5), vy: 0.5 + g.rnd() * 0.5, vz: b.v.z * 0.25 + (g.rnd() - 0.5), life: 0.9 + g.rnd() * 0.9, s0: 0.22, s1: 1.3 + Math.min(3, w.slip) * 0.35, r: 0.9, g: 0.9, b: 0.92, a: Math.min(0.34, 0.1 + w.slip * 0.07), drag: 1.5, wind: 0.6 }); }
          soil += S.dust;
          if ((S.dust > 0 || w.surf === 'grama') && wetv < 0.5 && sp > 4 && g.rnd() < dt * sp * 0.5 * (0.3 + S.dust)) { const sand = w.surf === 'areia'; f.smoke.add({ x: w.p.x, y: w.p.y + 0.1, z: w.p.z, vx: b.v.x * 0.35, vy: 0.7 + g.rnd() * 0.8, vz: b.v.z * 0.35, life: 1.4, s0: 0.25, s1: 1.7, r: sand ? 0.86 : 0.56, g: sand ? 0.77 : 0.43, b: sand ? 0.6 : 0.3, a: 0.24, drag: 1.2, wind: 0.6 }); }
          if (wetv > .4 && sp > 9 && S.dust === 0 && i > (k === 'moto' ? 0 : 1) && g.rnd() < dt * sp * .5) {
            const spray = smooth(9, 30, sp) * wetv;
            f.smoke.add({
              x: w.p.x, y: w.p.y + .1, z: w.p.z, vx: b.v.x * .33, vy: .74 + g.rnd() * (.64 + spray), vz: b.v.z * .33,
              life: .38 + .32 * spray, s0: .12, s1: .74 + .64 * spray,
              r: .76, g: .85, b: .94, a: .09 + .11 * spray, drag: 1.3, grav: 2.5, wind: .36,
            });
          }
        }
        if (!on) this.trail[i] = null;
      });
      // Dust and mud settle per wheel in contact, independently of frame
      // rate or whether a particle happened to spawn. A wet road alone
      // does not wash the body. Rain can still rinse a car on clean asphalt.
      if (!v.dead) {
        const ground = soil / W.length;
        const deposit = ground * smooth(2, 19, sp) * (.071 + .024 * v.P.wet);
        const wash = g.env.rain * .055 * (1 - .9 * ground);
        this.dirt = clamp(this.dirt + dt * (deposit - wash), 0, 2.6);
      }
      if (this.scrape > 0) this.scrape -= dt;
      if (v.under > 0.05 && sp > 2 && near && g.rnd() < dt * 26) { const w = W[(g.rnd() * W.length) | 0]; b.at(w.d.x, 0.3, w.d.z, t); f.splash(t.x, Math.max(0, t.y), t.z, Math.min(3.5, sp * 0.3), b.v.x, b.v.z); }
    }
    if (k === 'barco' && d < 220) {
      const w = (v as Boat).wake, m = v.model;
      if (w > .08) {
        if (g.rnd() < dt * 46 * w) {
          b.at((g.rnd() - .5) * m.W * .5, .1, -m.L * .5, t);
          f.smoke.add({
            seaSpray: true, x: t.x, y: g.sea.height(t.x, t.z) + .05, z: t.z,
            vx: b.v.x * .35 + (g.rnd() - .5), vy: 1.12 + g.rnd() * 1.95 * w, vz: b.v.z * .35 + (g.rnd() - .5),
            life: .74 + g.rnd() * .39, s0: .25, s1: 1.18, r: .95, g: .98, b: 1, a: .34, drag: .7, grav: 5.6,
          });
        }
        if (g.rnd() < dt * 40 * w) {
          const s = g.rnd() < .5 ? 1 : -1;
          // With the bow lifted the spray leaves the chines nearer midships.
          b.at(s * m.W * .42, .25, m.L * (.1 + g.rnd() * .15 - .1 * w), t);
          f.smoke.add({
            seaSpray: true, x: t.x, y: g.sea.height(t.x, t.z) + .1, z: t.z,
            vx: b.v.x * .72 + b.l.x * s * 3.2, vy: 1.25 + w * 1.34, vz: b.v.z * .72 + b.l.z * s * 3.2,
            life: .64, s0: .12, s1: .82, r: .95, g: .98, b: 1, a: .3, drag: .8, grav: 7,
          });
        }
      }
      // A final dry sample closes the ribbon, including on jumps.
      g.foam?.(this, w > .08 ? w : 0);
    }
    if (k === 'heli' && d < 260) { const h = v as Heli, y = g.phys.ter.y(b.p.x, b.p.z), alt = b.p.y - Math.max(0, y); if (h.rotor > 0.6 && alt < 14 && g.rnd() < dt * 40) { const a = g.rnd() * 6.28, r = 3 + g.rnd() * 3, x = b.p.x + Math.cos(a) * r, z = b.p.z + Math.sin(a) * r, water = y < -0.05, s = 1 - alt / 14; f.smoke.add({ x, y: Math.max(0, y) + 0.15, z, vx: Math.cos(a) * 7 * s, vy: 0.7, vz: Math.sin(a) * 7 * s, life: 1.1, s0: 0.4, s1: 2.4, r: water ? 0.9 : 0.66, g: water ? 0.95 : 0.58, b: water ? 1 : 0.46, a: 0.2 * s, drag: 1 }); } }
    if (this.id === 'carcara') { const j = v as Plane; if (j.throttle > 0.25 && v.engineOn && d < 700) { this.at(0, 1.35, -4.5, t); f.glow(t.x, t.y, t.z, 0.5 + j.throttle * 0.5, 4 * j.throttle, 1.9 * j.throttle, 0.8 * j.throttle, 1); if (j.throttle > 0.9) { for (let i = 0; i < 2; i++) f.spark.add({ x: t.x, y: t.y, z: t.z, vx: b.v.x - b.f.x * 26, vy: b.v.y - b.f.y * 26, vz: b.v.z - b.f.z * 26, life: 0.07, s0: 0.34, s1: 0.1, r: 3.4, g: 1.8, b: 1.1, a: 0.8, fade: 0 }); } } }
    if (k === 'aviao' && b.p.y > 60 && Math.abs((v as Plane).nz) > 2.4) for (const s of [1, -1]) { b.at((v.model.span ?? v.model.W) * 0.49 * s, this.id === 'carcara' ? 1.3 : 2.3, -0.2, u); f.smoke.add({ x: u.x, y: u.y, z: u.z, life: 0.9, s0: 0.08, s1: 0.4, r: 1, g: 1, b: 1, a: 0.24, wind: 0.2 }); }
  }
  explode() {
    if (this.boom) return; this.boom = true; const v = this.v, b = v.b, g = this.g; v.dead = true; v.hp = 0; v.engineOn = false; this.siren = false; this.paint(0x15120f, 0x0c0b0a); this.dirt = 3; g.escadas.fling(this, (g.rnd() - 0.5) * 6, 7, (g.rnd() - 0.5) * 6); for (const s of [-1, 1]) { t.x = b.p.x + b.l.x * s; t.y = b.p.y + 0.8; t.z = b.p.z + b.l.z * s; v.dent(t, 0.3); } const m = v.spec.m; b.b.applyImpulse({ x: (g.rnd() - 0.5) * m * 2, y: m * smooth(12000, 600, m) * 7.5 + m * 1.5, z: (g.rnd() - 0.5) * m * 2 }, true); b.b.applyTorqueImpulse({ x: (g.rnd() - 0.5) * v.I.x * 3, y: 0, z: (g.rnd() - 0.5) * v.I.z * 4 }, true); g.explosion(b.p.x, b.p.y + 0.6, b.p.z, clamp(m / 1600, 0.6, 1.6), this.g.blame.get(this) ?? null, this);
  }
  /** Repairs, cleans and straightens. */
  fix() { const v = this.v; v.repair(); v.dead = false; this.boom = false; this.wreckT = 0; this.dirt = 0; this.fx = 0; if (this.kind === 'moto' && (v as Bike).fallen) (v as Bike).raise(); if (this.driver) v.engineOn = true; }
  remove() { if (this.gone) return; this.gone = true; for (const p of this.people) p.remove(); this.look.free(); this.v.remove(); }
  /** Steering column input for the pedals and wheel animation of the driver. */
  ease(dt: number) { this.horn = approach(this.horn, 0, dt); }
}
