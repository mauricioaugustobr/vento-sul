// Getting in and out of vehicles. The person belongs to the car from the moment the hand is on the door; the same movement, read backwards, is the way out.
import { clamp, wrapPi } from '../core/math.ts';
import { LAYER, mask, type Vec } from '../physics/world.ts';
import type { Auto } from './auto.ts';
import { BOARD, doorAt, type Into } from './motion.ts';
import type { Person } from './person.ts';

const t: Vec = { x: 0, y: 0, z: 0 }, SOLID = mask(0xffff, LAYER.world | LAYER.car);
/** Project a seat onto a walkable section of the adjacent pier, clear of its posts and ramp. */
export function pierAt(a: Auto, seat: number): Vec | null {
  if (a.kind !== 'barco' || a.gone || a.v.dead || a.v.speedAbs > 1.8 || a.v.b.u.y < 0.7) return null;
  const { b, model } = a.v, along = a.seats[seat].p[2];
  for (const p of a.g.lay.piers) {
    const c = Math.cos(p.r), s = Math.sin(p.r), dx = b.p.x + along * b.f.x - p.x, dz = b.p.z + along * b.f.z - p.z;
    const x = dx * c - dz * s, z = dx * s + dz * c;
    if (Math.abs(x) > (p.w + model.W) / 2 + 1.55 || z < 4 || z > p.len + 0.5 || Math.abs(b.p.y - p.y) > 3.2) continue;
    const u = Math.sign(x) * (p.w / 2 - 0.86), v = clamp(z - (seat ? 1 : 0), 4, p.len - 0.85);
    return { x: p.x + u * c + v * s, y: p.y, z: p.z - u * s + v * c };
  }
  return null;
}
/** Which movement suits a seat; null = none (buses, boats, aircraft). */
export function wayIn(a: Auto, seat: number): Into['kind'] | null { const m = a.v.model; return a.kind === 'moto' ? 'moto' : a.kind === 'carro' && seat < 2 ? (m.door ? 'porta' : a.id === 'duna' ? 'aberto' : null) : null; }
/** Where one stands before it starts, in car coordinates, and the heading there relative to the car. */
export function standAt(a: Auto, seat: number, lado = a.kind === 'moto' ? (seat ? -a.lado : a.lado) : 1): { x: number; z: number; yaw: number } { const m = a.v.model, S = a.seats[seat].p, k = wayIn(a, seat), D = m.door, sd = S[0] < 0 ? -1 : 1, w = Math.min(m.W, 2.6) / 2; return k === 'porta' && D ? { x: sd * (Math.abs(D.pivot[0]) + 0.36), z: D.pivot[2] - D.length - 0.07, yaw: -1.18 * sd } : k === 'moto' ? { x: lado * (Math.abs(S[0]) + 0.46), z: S[2] + 0.06, yaw: -0.5 * lado } : { x: sd * (w - 0.08 + 0.36), z: S[2] + 0.72 - 0.9 - 0.07, yaw: -0.75 * sd }; }
/** Free space beside the car at the height of the door: metres, up to 1.3. */
export function room(a: Auto, seat: number, lado = a.kind === 'moto' ? (seat ? -a.lado : a.lado) : 1): number { const m = a.v.model, sd = a.kind === 'moto' ? lado : a.seats[seat].p[0] < 0 ? -1 : 1, D = m.door, b = a.v.b, g = a.g; let free = 1.3; for (const z of D ? [D.pivot[2] - 0.25, D.pivot[2] - D.length + 0.1] : [a.seats[seat].p[2]]) { const w = Math.min(m.W, 2.6) / 2; a.at(sd * (w - 0.12), (D?.sill ?? 0.3) + 0.45, z, t); const h = g.phys.ray(t.x, t.y, t.z, b.l.x * sd, 0, b.l.z * sd, 1.4, SOLID, b.b); if (h) free = Math.min(free, h.t - 0.12); } return free; }

/** Which side of a motorbike or bicycle to get on from: where one stands, unless something is in the way there. */
export function ladoDe(a: Auto, p: Vec) { if (a.kind !== 'moto') return; const b = a.v.b, s = (p.x - b.p.x) * b.l.x + (p.z - b.p.z) * b.l.z >= 0 ? 1 : -1; a.lado = room(a, 0, s) > 0.5 || room(a, 0, -s) <= 0.5 ? s : -s; }

export class Boarding {
  p: Person; a: Auto; seat: number; out: boolean; into: Into; rate: number; done = false; private side: number; private jacked = false;
  constructor(p: Person, a: Auto, seat: number, out: boolean, rate = 1) {
    this.p = p; this.a = a; this.seat = seat; this.out = out; this.rate = rate; const kind = wayIn(a, seat)!, S = a.seats[seat].p, st = standAt(a, seat), D = a.v.model.door ?? null; this.side = S[0] < 0 && kind !== 'moto' ? 1 : 0; a.sync(1); a.at(st.x, 0, st.z, t); const f = a.g.phys.floor(t.x, t.z, t.y + 1.1), gy = clamp(f - t.y, -0.5, 0.45), max = kind === 'porta' ? Math.min(1.16, Math.asin(clamp((room(a, seat) + 0.1) / (D!.length + 0.1), 0.45, 1))) : 0;
    this.into = { kind, t: out ? BOARD[kind] : 0, side: kind === 'moto' ? (seat ? -a.lado : a.lado) : S[0] < 0 ? -1 : 1, seat: S, garupa: kind === 'moto' && seat > 0, door: D, w: Math.min(a.v.model.W, 2.6) / 2, gy, open: 0, max };
    // the pose goes on from where the body is, seen from the seat
    const r = p.an.r; a.seatRoot(seat, r); const x = r.root.x, y = r.root.y, z = r.root.z, q = [r.rq[0], r.rq[1], r.rq[2], r.rq[3]]; r.setRoot(p.p.x, p.p.y, p.p.z, p.yaw); if (!out) r.rebase(x, y, z, q); p.boarding = this; p.v.x = p.v.y = p.v.z = 0; p.an.body = 'entra'; p.an.into = this.into; p.an.loop = ''; p.an.crouch = 0; p.an.act = ''; p.an.hold = ''; p.item = ''; p.an.ease(out ? 0.3 : 0.26);
  }
  /** Seconds left. */
  get left() { return (this.out ? this.into.t : BOARD[this.into.kind] - this.into.t) / this.rate; }
  /** Standing free of the car already? Then the rest may be skipped. */
  get clear() { return this.out && this.into.t < (this.into.kind === 'porta' ? 0.98 : 0.3); }
  tick(dt: number) {
    const I = this.into, a = this.a, T = BOARD[I.kind], g = a.g, b = I.open; I.t = clamp(I.t + (this.out ? -dt : dt) * this.rate, 0, T); if (I.kind === 'porta') { I.open = doorAt(I.t, I.max); a.doors[this.side] = I.open; a.held[this.side] = 0.12; if (b < 0.02 && I.open >= 0.02) g.audio?.at('porta', this.p.p.x, this.p.p.y + 1, this.p.p.z, 0.6); }
    if (!this.out && !this.jacked && I.t > (I.kind === 'porta' ? 0.62 : 0.05)) { this.jacked = true; const q = a.who[this.seat]; if (q && q !== this.p) g.eject(a, this.seat, this.p); } if (this.out ? I.t <= 0 : I.t >= T) this.done = true;
  }
  /** Lets go. Returns where the person stands now (on the way out). */
  end(): { x: number; y: number; z: number; yaw: number } { const p = this.p, r = p.an.r, h = r.point(0, 0, 0, 0, [0, 0, 0]), f = a0(r); p.boarding = null; p.an.into = null; return { x: h[0], y: this.a.g.phys.floor(h[0], h[2], h[1] + 0.2), z: h[2], yaw: f }; }
}
/** Heading of the hips in the world. */
function a0(r: Person['an']['r']): number { const q = r.rot(0); return wrapPi(Math.atan2(2 * (q[0] * q[2] + q[3] * q[1]), 1 - 2 * (q[0] * q[0] + q[1] * q[1]))); }
