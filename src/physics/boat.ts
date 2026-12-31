// Speedboat, jet ski and trawler: buoyancy sampled along the hull over the real waves, planing lift, keel drag and an outboard that only pushes when it is wet.
import { approach, clamp, lerp, sat } from '../core/math.ts';
import { MODEL, SPEC } from './specs.ts';
import { Vehicle, type SeaLike } from './vehicle.ts';
import { GRAV, type Phys, type Vec } from './world.ts';

const q: Vec = { x: 0, y: 0, z: 0 }, pv: Vec = { x: 0, y: 0, z: 0 }, n = { x: 0, z: 0 };
/** waterline above the lowest point, hull bottom, bow rake, planing speed (m/s), steering strength */
const HULLS: Record<string, { wl: number; y0: number; dead: number; plane: number; turn: number; keel: number; drag: number; h: number }> = {
  arraia: { wl: 0.36, y0: 0, dead: 0.2, plane: 9, turn: 1, keel: 4.2, drag: 1, h: 0.8 }, espuma: { wl: 0.3, y0: 0.02, dead: 0.12, plane: 7, turn: 1.5, keel: 5, drag: 1, h: 0.6 }, traineira: { wl: 0.62, y0: -0.27, dead: 0.3, plane: 1e9, turn: 0.55, keel: 2.6, drag: 1, h: 1.6 },
};
/** Resting height of the model origin with the waterline at sea level. */
export const mooredY = (id: string) => -HULLS[id].wl - HULLS[id].y0;
/** Strength of the visible trail, independent of thrust and lift. */
export function wakeStrength(wetHull: number, speed: number) {
  return sat(speed / 6) * Math.sqrt(sat(wetHull / .2));
}

export class Boat extends Vehicle {
  pts: number[][] = []; st = 0; thr = 0; wetHull = 0; wake = 0; h0: (typeof HULLS)[string]; private kv: number; private cv: number; private T0: number; private vt: number; private motor: number[]; private cz = 0; flipT = 0;
  constructor(P: Phys, id: string, x: number, y: number, z: number, yaw: number, sea: SeaLike | null = null, asleep = false) {
    super(P, id, x, y, z, yaw, sea, { x: 0, y: SPEC[id].h * 0.8, z: -MODEL[id].L * 0.03 }, asleep); const s = this.spec, m = this.model, H = (this.h0 = HULLS[id]), hw = Math.min(m.W, 3.4) * 0.36, hl = m.L * 0.42; let area = 0;
    for (const a of [-1, -0.52, 0, 0.5, 0.96]) for (const c of [-1, 0, 1]) { const bow = Math.max(0, a - 0.3), y1 = H.y0 + H.dead * Math.abs(c) + bow * bow * H.wl * 1.6, k = (c ? 0.8 : 1.2) * (1 - bow * 0.55), p = [c * hw * (1 - bow * 0.6), y1, a * hl, k]; this.pts.push(p); area += k * Math.max(0, H.y0 + H.wl - y1); }
    this.kv = (s.m * GRAV) / area; const w = Math.sqrt((this.kv * 14) / s.m); this.cv = (0.42 * 2 * w * s.m) / 15; this.vt = s.top / 3.6; this.T0 = (s.hp * 745.7 * 0.5) / this.vt; this.motor = m.motors ? [0, m.motors[0][1], m.motors[0][2]] : [0, H.y0 + 0.12, -m.L * 0.46]; for (const c of this.cols) c.setFriction(0.5); let mz = 0, mm = 0; for (const p of this.pts) { const d = p[3] * Math.max(0, H.y0 + H.wl - p[1]); mz += d * p[2]; mm += d; } const cz = mz / mm - m.L * 0.012; this.b.b.setAdditionalMassProperties(s.m, { x: 0, y: s.h * 0.8, z: cz }, this.I, { x: 0, y: 0, z: 0, w: 1 }, false); this.cz = cz;
  }
  protected override water(_h: number) {}
  drive(h: number) {
    const { b, spec: s, ctl: c, h0: H } = this, sea = this.sea, { l, u, f, w } = b, on = this.engineOn && !this.broken; this.st = approach(this.st, this.occupied ? clamp(c.steer, -1, 1) : 0, h * 2.8); const gas = on ? c.gas - c.rev * 0.55 : 0; this.thr = approach(this.thr, gas, h * 1.8); const v = this.speed, av = Math.abs(v); let wet = 0;
    const pl = sat(v / H.plane); if (sea && b.p.y < 6) for (const p of this.pts) {
      b.at(p[0], p[1], p[2], q); const y = sea.height(q.x, q.z, n), d = clamp(y - q.y, 0, H.h); if (d <= 0) continue; wet += p[3]; b.vel(q, pv); const k = this.kv * p[3] * d, cv = this.cv * p[3] * Math.min(1, d / (H.wl * 0.5));
      // buoyancy follows the slope of the wave, so the hull surfs down its face
      b.force(-n.x * k * 0.55 - pv.x * cv * 0.02, k - pv.y * cv, -n.z * k * 0.55 - pv.z * cv * 0.02, q);
    }
    wet /= 15; this.wetHull = wet; this.under = wet > 0 ? 0.2 : 0; const m = s.m;
    if (wet > 0) {
      const { v: V } = b, side = V.x * l.x + V.y * l.y + V.z * l.z, hump = 1 + 0.55 * Math.exp(-(((v - H.plane * 0.62) / (H.plane * 0.3)) ** 2)), D = this.T0 * (0.12 * sat(av / 2) + 0.88 * (av / this.vt) ** 1.75) * hump * H.drag * lerp(0.5, 1, wet) + (on && this.thr ? 0 : m * 0.12 * sat(av / 3)); b.force(-f.x * D * Math.sign(v), 0, -f.z * D * Math.sign(v)); const K = -m * side * H.keel * Math.min(1, wet * 1.4) * (1 - 0.35 * pl); b.force(l.x * K, 0, l.z * K, b.at(0, s.h * 0.6, this.cz, q));
      // planing: the hull climbs onto the surface and lifts its bow a little
      const L = m * GRAV * 0.5 * pl * pl * Math.min(1, wet * 2.2); b.at(0, 0, this.cz + this.model.L * 0.035, q); b.force(0, L, 0, q);
      const ry = w.y, rl = w.x * f.x + w.y * f.y + w.z * f.z, rp = w.x * l.x + w.y * l.y + w.z * l.z; { const amax = 8.2 * H.turn, want = this.st * Math.sign(v) * Math.min(av * 0.13, 0.62 * Math.min(1.35, H.turn), amax / Math.max(av, 1)) + this.st * this.thr * 0.4 * H.turn * (1 - sat(av / 5)); b.torque(0, this.I.y * (want - ry) * 3.6 * Math.min(1, wet * 1.5), 0); } b.torque(-f.x * rl * this.I.z * 2.6 - l.x * rp * this.I.x * 1.4, 0, -f.z * rl * this.I.z * 2.6 - l.z * rp * this.I.x * 1.4);
      // banks into the turn
      const roll = Math.atan2(-l.y, u.y), goal = this.st * 0.34 * pl * Math.min(1.2, H.turn), tr = -this.I.z * (16 * (goal - roll)) * Math.min(1, wet * 2), pitch = Math.asin(clamp(f.y, -1, 1)), over = Math.sign(pitch) * Math.max(0, Math.abs(pitch) - 0.12), tp = this.I.x * 16 * over; b.torque(f.x * tr + l.x * tp, 0, f.z * tr + l.z * tp);
    }
    // outboard
    b.at(this.motor[0], this.motor[1], this.motor[2], q); const sub = sea ? clamp((sea.height(q.x, q.z) - q.y + 0.25) / 0.3, 0, 1) : 0, a = this.st * 0.12, T = this.thr * this.T0 * Math.min(2.3, this.vt / Math.max(av, 1)) * 1.02 * sub, fx = f.x * Math.cos(a) - l.x * Math.sin(a), fz = f.z * Math.cos(a) - l.z * Math.sin(a), fy = f.y * Math.cos(a); if (T) b.force(fx * T, fy * T * 0.3, fz * T, b.at(this.motor[0], this.motor[1] + (s.h - this.motor[1]) * 0.62, this.motor[2], q));
    // A planing hull may touch the water with only the last pair of samples.
    this.wake = wakeStrength(wet, av);
    this.load = Math.abs(this.thr); const goal = on ? s.idle + (s.red - s.idle) * Math.abs(this.thr) * (sub > 0.3 ? 0.55 + 0.45 * sat(av / this.vt) : 1) : 0; this.rpm += (goal - this.rpm) * Math.min(1, h * 5); const V = b.v, dq = -0.6125 * s.cda * 1.2 * this.speedAbs; b.force(V.x * dq, V.y * dq, V.z * dq); this.ground = wet > 0 ? 1 : 0;
    if (!wet) b.torque(-w.x * this.I.x * 0.5, -w.y * this.I.y * 0.5, -w.z * this.I.z * 0.5); if (u.y < 0.2) { this.flipT += h; if (this.flipT > 1) { const L = Math.hypot(u.z, u.x) + 1e-3, k = this.I.z * 9; b.torque((u.z / L) * k + f.x * k * 0.3, 0, (-u.x / L) * k + f.z * k * 0.3); } } else this.flipT = 0;
  }
}
