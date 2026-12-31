// Aeroplanes and the helicopter. Every wing, tail and fin makes its own lift and drag from the local airflow, so stalls,
// sideslip and ground handling come out of the same equations; a flight computer turns simple input into control deflections.
import { approach, clamp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import { MODEL, SPEC } from './specs.ts';
import { Vehicle, type SeaLike } from './vehicle.ts';
import { Wheel } from './wheel.ts';
import { GRAV, type Phys, type Vec } from './world.ts';

const q: Vec = { x: 0, y: 0, z: 0 }, pv: Vec = { x: 0, y: 0, z: 0 }, lv: Vec = { x: 0, y: 0, z: 0 };
interface Aero { S: number; x: number; y: number; z: number; /** zero-lift offset */ a0: number; slope: number; stall: number; cd0: number; k: number; tS: number; tz: number; ty: number; fS: number; fz: number; fy: number; body: number; T0: number; P: number; wake: number; vs: number; roll: number; pitchMax: number; nMax: number }
const AERO: Record<string, Aero> = {
  andorinha: { S: 15.4, x: 2.9, y: 2.25, z: 0.2, a0: 0.055, slope: 4.7, stall: 0.27, cd0: 0.026, k: 0.055, tS: 2.9, tz: -4.45, ty: 1.35, fS: 1.7, fz: -4.5, fy: 1.95, body: 0.42, T0: 7200, P: 178000, wake: 0.5, vs: 22.5, roll: 1.5, pitchMax: 1.1, nMax: 4 },
  carcara: { S: 15, x: 2.2, y: 1.1, z: -0.55, a0: 0.035, slope: 3.9, stall: 0.33, cd0: 0.02, k: 0.1, tS: 4.2, tz: -3.9, ty: 1.35, fS: 3, fz: -3.6, fy: 2.2, body: 0.32, T0: 21000, P: 1e12, wake: 0, vs: 36, roll: 3.2, pitchMax: 1.6, nMax: 7 },
  tuiuiu: { S: 72, x: 5.6, y: 2.3, z: 0.1, a0: 0.055, slope: 4.9, stall: 0.28, cd0: 0.022, k: 0.045, tS: 15, tz: -12.6, ty: 4.2, fS: 11, fz: -11.9, fy: 6.4, body: 2.2, T0: 98000, P: 1e12, wake: 0, vs: 47, roll: 0.9, pitchMax: 0.5, nMax: 2.4 },
};
/** Lift coefficient: linear up to the stall, then blends into a flat plate. */
const cl = (a: number, A: Aero, flap: number) => { const lin = A.slope * (a + A.a0) + 0.75 * flap, over = smooth(A.stall, A.stall + 0.14, Math.abs(a)); return lerp(lin, 0.95 * Math.sin(2 * a), over); };

export class Plane extends Vehicle {
  wheels: Wheel[] = []; A: Aero; throttle = 0; flaps = 0; gearOut = 1; de = 0; da = 0; dr = 0; stalled = 0; aoa = 0; nz = 1; airspeed = 0; fine = true; /** world direction to fly towards (mouse aim, autopilot) */ aim: Vec | null = null; spinA = 0; braking = 0; slip = 0; private trim = 0; /** height to keep while nobody asks for anything else, NaN = take the present one */ private keepY = NaN; /** the computer is pulling up on its own */ puxa = false; private seeT = 0; private danger = 0; /** side it turns to when climbing is not enough: 1 = left */ private foge = 0; crashed = false;
  constructor(P: Phys, id: string, x: number, y: number, z: number, yaw: number, sea: SeaLike | null = null, asleep = false) {
    const mw = MODEL[id].wheels!, zc = mw[1][2] + SPEC[id].wf * (mw[0][2] - mw[1][2]); super(P, id, x, y, z, yaw, sea, { x: 0, y: SPEC[id].h, z: zc }, asleep); const s = this.spec; this.A = AERO[id];
    mw.forEach((w, i) => this.wheels.push(new Wheel({ x: w[0], y: w[1], z: w[2], r: w[1], w: 0.2, load: i ? (s.m * (1 - s.wf)) / 2 : s.m * s.wf, freq: s.freq * (i ? 1 : 1.3), zeta: s.zeta, up: 0.3, mu: s.mu, off: 0.6, inertia: 0.6 })));
  }
  private takeoff: { x: number; z: number; yaw: number } | null = null;
  get airborne() { return this.ground === 0; }
  /** Bank angle, positive to the left. */
  get bank() { return Math.atan2(-this.b.l.y, this.b.u.y); }
  get climb() { return Math.asin(clamp(this.b.f.y, -1, 1)); }

  drive(h: number) {
    const { b, spec: s, ctl: c, A, model: m } = this, { l, u, f, w, v: V } = b, on = this.engineOn && !this.broken, W = this.P.wind, rho = this.P.ar.densidade, jet = !!m.jet;
    if (this.occupied) { this.throttle = clamp(this.throttle + (c.gas - c.rev) * h * 0.7, 0, 1); /* the helping hand never lets it get too slow in the air, unless one brakes on purpose */ if (this.assist > 0.5 && !this.ground && !c.rev && this.airspeed < A.vs * 1.2) this.throttle = Math.max(this.throttle, Math.min(1, this.throttle + h * 0.8)); } else this.throttle = 0; const thr = on ? this.throttle : 0; const goal = on ? s.idle + (s.red - s.idle) * thr : 0; this.rpm += (goal - this.rpm) * Math.min(1, h * (jet ? 0.7 : 2.2)); this.load = thr; const power = sat((this.rpm - s.idle * 0.8) / (s.red - s.idle * 0.8));
    const ax = V.x - W.x, ay = V.y - W.y, az = V.z - W.z, vf = ax * f.x + ay * f.y + az * f.z, vu = ax * u.x + ay * u.y + az * u.z, sp = Math.sqrt(ax * ax + ay * ay + az * az); this.airspeed = sp; const qb = 0.5 * rho * sp * sp; this.aoa = sp > 3 ? Math.atan2(-vu, Math.max(vf, 0.5)) : 0;
    const pr = -(w.x * l.x + w.y * l.y + w.z * l.z), br = -(w.x * f.x + w.y * f.y + w.z * f.z), yr = w.x * u.x + w.y * u.y + w.z * u.z; this.ground = 0; for (const x of this.wheels) { if (this.gearOut > 0.6) x.probe(this.P, b, false); else x.touch = false; if (x.touch) this.ground++; }

    // flight computer: input -> wanted rates -> deflections
    const bank = this.bank, climb = this.climb, gam = Math.asin(clamp(V.y / Math.max(sp, 8), -1, 1)), high = b.p.y - Math.max(0, this.P.ter.y(b.p.x, b.p.z)), easy = this.assist > 0.5, low = A.vs * Math.sqrt(1.225 / rho) * (1 - 0.12 * this.flaps); let wantP = 0, wantB = 0, wantY = 0; const cap = Math.min(A.pitchMax, ((A.nMax - 1) * GRAV) / Math.max(sp, 12));
    if (this.occupied && (easy || this.aim)) {
      // simple flying: the side keys turn, the up and down keys climb and descend, the mouse points; let go of everything and it flies on level
      const a = this.aim, roll = Math.abs(c.roll) > 0.05 ? c.roll : 0, tip = Math.abs(c.pitch) > 0.05 ? c.pitch : 0, slow = sat((sp - low * 0.95) / (low * 0.35)), dy = a && !roll ? wrapPi(Math.atan2(a.x, a.z) - Math.atan2(f.x, f.z)) : 0, most = jet ? 1.12 : 1.0, bk = this.ground ? 0 : (roll ? roll * most : clamp(dy * 1.9, -most, most)) * lerp(0.35, 1, slow), high2 = this.escapa(h, sp); let el: number;
      if (tip) { el = tip * (tip > 0 ? 0.44 : 0.4); this.keepY = NaN; } else if (a) { el = Math.asin(clamp(a.y, -1, 1)); this.keepY = NaN; } else { if (Number.isNaN(this.keepY)) this.keepY = b.p.y + V.y * 1.2; el = clamp((this.keepY - b.p.y) * 0.016 - V.y * 0.012, -0.16, 0.16); }
      const landing = thr < 0.35 && this.gearOut > 0.6;
      if (!this.ground && thr > 0.55 && high < 30 && tip >= 0) {
        // Once the prop plane has enough airspeed for a sustained climb,
        // ease the flight-path angle up from 7.4° to 9.5°. A crosswind
        // alone cannot supply the forward airflow needed for this margin.
        const margem = jet ? 0 : smooth(1.17, 1.44, vf / low);
        el = Math.max(el, 0.13 + 0.036 * margem);
        this.keepY = NaN;
      }
      if (landing && high < 40) el = Math.max(el, -Math.asin(sat((1 + high * 0.2) / Math.max(sp, 12)))); /* flares by itself */ this.puxa = high2 > 0 && !(landing && high < 40); if (this.puxa) { el = Math.max(el, (jet ? 0.38 : 0.2) + 0.4 * high2); this.keepY = NaN; }
      const wb = !this.puxa ? bk : this.foge ? this.foge * most : clamp(bk, -0.5, 0.5); wantB = this.ground ? 0 : clamp((wb - bank) * 3.2, -A.roll, A.roll); const turn = (GRAV / Math.max(sp, 15)) * Math.sin(bank) * Math.tan(clamp(bank, -1.2, 1.2)); wantP = clamp((Math.min(el, lerp(-0.12, 1.2, slow)) - lerp(gam, climb, a ? 0.6 : 0.4)) * 2.3 * Math.max(0.35, Math.cos(bank)) + (this.ground ? 0 : turn) + Math.abs(dy) * Math.abs(Math.sin(bank)) * 0.9, -cap * 0.7, cap); wantY = roll ? c.yaw * 0.3 : clamp(dy * 0.8, -0.35, 0.35) * Math.cos(bank) + c.yaw * 0.3;
      if (this.ground) wantP = ((tip > 0.1 && sp > low) || (sp > low * 1.06 && thr > 0.6)) && climb < 0.17 ? 0.22 : 0;
    } else { wantP = c.pitch * cap; wantB = c.roll * A.roll; wantY = c.yaw * 0.4; }
    if (this.aoa > A.stall - 0.05 && this.assist > 0) wantP = Math.min(wantP, -(this.aoa - A.stall + 0.05) * 5);
    const auth = Math.max(qb, 90), dt1 = (auth * A.tS * 3.4 * (b.c.x * 0 + Math.abs(A.tz)) * 0.35) / this.I.x; this.trim = clamp(this.trim + (wantP - pr) * h * 1.6 * (this.ground ? 0.2 : 1), -0.6, 0.6); this.de = clamp(((wantP - pr) * 9) / dt1 + this.trim, -1, 1); this.da = clamp(((wantB - br) * 9 * this.I.z) / (auth * A.S * 0.3 * A.x * 1.35 * 2 * 0.5), -1, 1); this.dr = clamp((wantY - yr * (this.ground ? 0.2 : 0.7)) * 2.2 + (this.ground ? c.steer * 0.6 : 0), -1, 1);

    // Hold the line chosen by the pilot during the take-off roll. Use the
    // rudder against the airflow at the tail and the nose wheel to steer
    // back to the line. The first steering input releases both corrections.
    const wash = A.wake * Math.sqrt((power * A.T0) / (2 * rho * 3));
    let nose = 0;
    if (this.occupied && easy && this.ground && thr > .05 && !this.aim &&
        Math.abs(c.steer) < .05 && Math.abs(c.yaw) < .05 && Math.abs(c.roll) < .05) {
      const yaw = b.yaw();
      const line = this.takeoff ??= { x: b.p.x, z: b.p.z, yaw };
      const slip = (b.p.x - line.x) * Math.cos(line.yaw) - (b.p.z - line.z) * Math.sin(line.yaw);
      const forward = Math.max(5, V.x * f.x + V.z * f.z);
      const error = wrapPi(line.yaw - yaw) - clamp(Math.atan2(slip, forward * 1.3), -.2, .2);
      const cross = W.x * l.x + W.z * l.z;
      const correction = 4 * Math.atan2(cross, Math.max(vf + wash, 8));
      this.dr = clamp(this.dr + clamp(correction + 2.4 * error - .62 * yr, -.78, .78), -1, 1);
      const wheelbase = this.wheels[0].d.z - this.wheels[1].d.z;
      nose = clamp((1.8 * error - .25 * yr) * wheelbase / forward, -.12, .12);
    } else this.takeoff = null;

    // wings
    let stall = 0, lift = 0; const flap = this.flaps; for (const e of [1, -1]) {
      b.at(A.x * e, A.y, A.z, q); b.vel(q, pv); pv.x -= W.x; pv.y -= W.y; pv.z -= W.z; b.loc(pv, lv); const s2 = lv.y * lv.y + lv.z * lv.z; if (s2 < 1) continue; const a = Math.atan2(-lv.y, lv.z), C = cl(a, A, flap) - this.da * e * 0.34 * sat(1.4 - Math.abs(a) * 2), over = smooth(A.stall, A.stall + 0.12, Math.abs(a)), ge = 1 - 0.35 * sat(1 - (b.p.y - this.P.ter.y(b.p.x, b.p.z)) / 7), cd = A.cd0 + A.k * C * C * ge + 0.05 * flap + (this.throttle < 0.02 && !this.ground ? 0.07 * c.rev : 0) + over * 1.3 * Math.sin(a) ** 2, Q = 0.5 * rho * s2 * A.S * 0.5, sv = 1 / Math.sqrt(s2), ly = lv.z * sv, lz = -lv.y * sv; stall = Math.max(stall, over);
      const Fy = Q * (C * ly - cd * lv.y * sv), Fz = Q * (C * lz - cd * lv.z * sv); lift += Fy; b.force(u.x * Fy + f.x * Fz, u.y * Fy + f.y * Fz, u.z * Fy + f.z * Fz, q);
    } this.stalled = stall; this.nz = lift / (s.m * GRAV);
    // tail and fin work in the propeller wash too
    b.at(0, A.ty, A.tz, q); b.vel(q, pv); pv.x -= W.x; pv.y -= W.y; pv.z -= W.z; b.loc(pv, lv); lv.z += wash; { const s2 = lv.y * lv.y + lv.z * lv.z, a = Math.atan2(-lv.y, Math.max(lv.z, 0.5)) - 0.35 * this.aoa * 0.9, C = clamp(3.4 * (a - 0.02) - this.de * 1.15, -1.25, 1.25), Q = 0.5 * rho * s2 * A.tS, Fy = Q * C, D = -Q * (0.012 + 0.09 * C * C) * Math.sign(lv.z); b.force(u.x * Fy + f.x * D, u.y * Fy + f.y * D, u.z * Fy + f.z * D, q); }
    b.at(0, A.fy, A.fz, q); b.vel(q, pv); pv.x -= W.x; pv.y -= W.y; pv.z -= W.z; b.loc(pv, lv); lv.z += wash; { const s2 = lv.x * lv.x + lv.z * lv.z, a = Math.atan2(-lv.x, Math.max(lv.z, 0.5)), C = clamp(3 * a - this.dr * 0.75, -1.2, 1.2), Q = 0.5 * rho * s2 * A.fS, Fx = Q * C; b.force(l.x * Fx, l.y * Fx, l.z * Fx, q); }
    // fuselage and undercarriage drag, damping of the slow phugoid-like wobbles
    const D = -0.5 * rho * sp * (A.body + 0.25 * this.gearOut * (jet ? 1 : 0.35)), side = ax * l.x + ay * l.y + az * l.z; b.force(ax * D - l.x * side * sp * 1.1, ay * D - l.y * side * sp * 1.1, az * D - l.z * side * sp * 1.1); const da = 0.35 + sp * 0.012; b.torque(-w.x * this.I.x * da * 0.5, -w.y * this.I.y * da * 0.5, -w.z * this.I.z * da * 0.5);
    const T = power * Math.min(A.T0, (A.P * 0.82) / Math.max(vf, 5)) * (on ? 1 : 0) * (this.hp < 300 ? 0.6 : 1); if (T) b.force(f.x * T, f.y * T, f.z * T, jet ? undefined : b.at(0, lerp(s.h, m.prop![1], 0.35), m.prop![2], q)); this.spinA += h * (this.rpm / 60) * Math.PI * 2;

    // undercarriage
    const [N, L, R] = this.wheels, idle = !this.occupied || (thr < 0.03 && this.speedAbs < 0.8), br2 = this.throttle < 0.02 ? c.rev : 0; this.braking = br2; N.steer = this.takeoff ? nose : clamp(this.aim && Math.abs(c.steer) < 0.05 && this.ground ? wrapPi(Math.atan2(this.aim.x, this.aim.z) - b.yaw()) : c.steer, -1, 1) * lerp(0.8, 0.07, sat(sp / 28)); let sl = 0; for (const x of this.wheels) { if (!x.touch) x.fz = 0; else x.load(b, 0); x.lock = idle; x.brake = x === N ? 0 : s.m * 3.2 * x.d.r * (br2 + (this.throttle < 0.02 && !this.airborne ? 0.12 : 0)); x.roll(this.P, b, h, 0); sl = Math.max(sl, x.slip); } this.slip = sl;
    if (jet) this.gearOut = approach(this.gearOut, this.ground || b.p.y - this.P.ter.y(b.p.x, b.p.z) < 45 || sp < 62 ? 1 : 0, h * 0.5); if (!this.airborne && this.occupied) { const e = -yr * this.I.y * 0.8; b.torque(u.x * e, u.y * e, u.z * e); } if (this.under > 0.1) this.throttle = 0;
  }
  /** How urgently it has to get out of the way, and whether that means climbing or turning: looks ahead along the flight path for ground, sea, hills and buildings. 0 = nothing in the way. */
  private escapa(h: number, sp: number): number {
    if (this.ground || sp < 12) { this.foge = 0; return (this.danger = 0); } if ((this.seeT -= h) > 0) return this.danger; this.seeT = 0.1; const { p, v } = this.b, T = this.model.jet ? 6 : 4.6, L = sp * T, high = Math.max(0, p.y - Math.max(0, this.P.ter.y(p.x, p.z))), low = p.y - Math.min(4, high * 0.6), least = clamp(high * 0.42, 1, 13), hs = Math.hypot(v.x, v.z) || 1, dx = v.x / hs, dz = v.z / hs, up = v.y / hs, w = this.A.x * 2 + 2.5; let k = 0;
    /** free seconds along a course turned by `a` (positive = left), raised by `e`, beginning `o` metres to the left and `f` seconds from now */
    const free = (a: number, e: number, o = 0, f = 0): number => { const c = Math.cos(a), s = Math.sin(a), X = dx * c + dz * s, Z = dz * c - dx * s, l = Math.hypot(1, e), x = p.x + dz * o + v.x * f, z = p.z - dx * o + v.z * f, y = low + v.y * f; let t = (this.P.ray(x, y, z, X / l, e / l, Z / l, L, undefined, this.b.b)?.t ?? L * 2) / sp; for (const q of [0.7, 1.5, 2.5, 3.6, T]) if (q < t && y + 4 + e * sp * q - Math.max(0, this.P.ter.y(x + X * sp * q, z + Z * sp * q)) < least) { t = q; break; } return Math.min(t, T * 2); };
    const ahead = Math.min(free(0, up), free(0, up, w), free(0, up, -w)); if (ahead < T) { k = 1.15 - ahead / T; const e = this.model.jet ? 0.62 : 0.27, late = this.model.jet ? 1.1 : 0.8, over = late + Math.min(free(0, e, 0, late), free(0, e, w, late), free(0, e, -w, late)); if (over > ahead + 0.8 || over >= T) this.foge = 0; else { let best = 0, side = this.foge || 1; for (const a of [0.45, -0.45, 0.9, -0.9]) { const f = free(a, 0.1) - Math.abs(a) * 0.4 + (Math.sign(a) === this.foge ? 0.6 : 0); if (f > best) { best = f; side = Math.sign(a); } } this.foge = side; } } else this.foge = 0; return (this.danger = sat(k));
  }
  hub(i: number) { const w = this.wheels[i]; return w.d.y + w.hub; }
  /** Puts the aircraft in the air, trimmed at a given speed. */
  launch(x: number, y: number, z: number, yaw: number, speed: number) { this.place(x, y, z, yaw); const f = this.b.f; this.b.b.setLinvel({ x: f.x * speed, y: 0, z: f.z * speed }, true); this.b.read(); this.throttle = 0.7; this.rpm = this.spec.red * 0.8; this.engineOn = true; if (this.id === 'carcara') this.gearOut = 0; }
  override place(x: number, y: number, z: number, yaw: number) { super.place(x, y, z, yaw); this.keepY = NaN; this.takeoff = null; this.danger = 0; for (const w of this.wheels) w.reset(); this.trim = this.de = this.da = this.dr = 0; this.crashed = false; }
}

export class Heli extends Vehicle {
  /** rotor speed, 0..1 */ rotor = 0; angle = 0; tail = 0; airspeed = 0; coll = 0; ge = 0; /** heading to turn to (where the pilot looks), null = keep the present one */ rumo: number | null = null; /** height it keeps by itself, NaN = take the present one */ private altura = NaN; private viuT = 0; private free = 99; private cima = 99; /** push away from walls beside and behind, forward and to the left */ private pf = 0; private pl = 0; private vf0 = 0; private vl0 = 0; /** something is in the way and it slows down or climbs by itself */ desvia = false; tailHit = false; slip = 0;
  constructor(P: Phys, id: string, x: number, y: number, z: number, yaw: number, sea: SeaLike | null = null, asleep = false) { super(P, id, x, y, z, yaw, sea, { x: 0, y: SPEC[id].h, z: 0 }, asleep); const m = SPEC[id].m; this.I.x = m * 1.7; this.I.y = m * 2.3; this.I.z = m * 1; this.b.b.setAdditionalMassProperties(m, { x: 0, y: SPEC[id].h, z: 0 }, this.I, { x: 0, y: 0, z: 0, w: 1 }, false); for (const c of this.cols) c.setFriction(0.7); }
  get height() { return this.b.p.y - Math.max(0, this.P.ter.y(this.b.p.x, this.b.p.z)); }

  drive(h: number) {
    const { b, spec: s, ctl: c, model: m } = this, { l, u, f, w, v: V } = b, on = this.engineOn && !this.broken, m0 = s.m; this.rotor = approach(this.rotor, on ? 1 : 0, h * (on ? (this.occupied && this.assist > 0.5 ? 0.6 : 0.24) : 0.12)); this.rpm = this.rotor * s.red; this.angle += h * this.rotor * 41; this.tail += h * this.rotor * 190; const lifted = sat((this.rotor - 0.72) / 0.26), W = this.P.wind, rho = this.P.ar.densidade, easy = this.assist > 0.5;
    const ax = V.x - W.x, ay = V.y - W.y, az = V.z - W.z, sp = Math.sqrt(ax * ax + ay * ay + az * az), sy = Math.sqrt(f.x * f.x + f.z * f.z) + 1e-5, hx = f.x / sy, hz = f.z / sy, vf = V.x * hx + V.z * hz, vl = V.x * hz - V.z * hx, pitch = Math.asin(clamp(f.y, -1, 1)), bank = Math.atan2(-l.y, u.y), yr = w.y, pr = -(w.x * l.x + w.y * l.y + w.z * l.z), br = -(w.x * f.x + w.y * f.y + w.z * f.z); this.airspeed = sp;
    const g = this.P.ray(b.p.x, b.p.y + 0.4, b.p.z, 0, -1, 0, 9), alt = g ? g.t - 0.4 : 9; this.ge = 1 + 0.16 * sat(1 - alt / 7) ; const landed = alt < 0.35 && c.lift <= 0; this.ground = landed ? 4 : 0;
    // attitude wanted from the stick
    const fwd = clamp(c.gas - c.rev, -1, 1), str = clamp(c.roll, -1, 1); let wp: number, wb: number, wy: number, up: number;
    if (easy) {
      // simple flying: it goes where one looks, keeps its height when nobody asks for another, stops when one lets go and does not fly into walls
      let goal = fwd > 0 ? fwd * 54 : fwd * 17, go = str * 16; this.vista(h, hx, hz, vf); const room = this.free - m.rotorr!; this.desvia = false; if (goal > 0 && room < 80) { const safe = room < 7 ? -4 : Math.sqrt(2 * 2.3 * (room - 7)); if (safe < goal) { goal = safe; this.desvia = safe < 36; } } goal += this.pf * 7; go += this.pl * 7; this.vf0 = goal; this.vl0 = go;
      wp = clamp((vf - goal) * (Math.abs(fwd) > 0.05 ? 0.062 : 0.05), -0.5, 0.46); wb = clamp((vl - go) * -0.07, -0.42, 0.42); const turn = Math.abs(c.steer) > 0.05; wy = turn ? c.steer * Math.min(1.35, 11 / Math.max(vf, 1)) : this.rumo !== null ? clamp(wrapPi(this.rumo - Math.atan2(hx, hz)) * 2.3, -1, 1) * Math.min(1.6, 13 / Math.max(vf, 1)) : 0; if (Math.abs(wy) > 0.05 && vf > 8) wb = clamp(Math.atan((wy * vf - 1.1 * vl) / GRAV), -0.9, 0.9);
      let vz: number; if (c.lift > 0) vz = c.lift * 11; else if (c.lift < 0) vz = c.lift * Math.min(9, 0.7 + alt * 0.95); else { if (Number.isNaN(this.altura)) this.altura = b.p.y + V.y * 0.45; vz = clamp((this.altura - b.p.y) * 1.1, -4, 4); } if (c.lift) this.altura = NaN; if (this.desvia && fwd > 0 && c.lift >= 0) { vz = Math.max(vz, 8); this.altura = NaN; } if (this.cima < 5 && vz > 0) vz = 0; if (landed) this.altura = NaN; up = clamp(1 + (vz - V.y) * 0.3, 0.2, 1.9);
    }
    else { wp = -fwd * 0.62 + c.pitch * 0.5; wb = str * 0.65; wy = c.steer * 1.4; this.coll = clamp(this.coll + c.lift * h * 0.9, 0, 1); up = this.coll * 1.9; }
    if (landed) { wp = wb = 0; wy = 0; up = easy ? (c.lift > 0 ? up : 0) : up; } if (!this.occupied) { up = this.rotor > 0.5 ? 0.86 : 0; wp = wb = wy = 0; }
    const tilt = Math.max(0.55, u.y), Tm = m0 * GRAV * 1.95 * lifted * lifted * this.ge * (this.hp < 300 ? 0.8 : 1), T = Math.min(Tm, (m0 * GRAV * up) / tilt) * (this.rotor > 0.2 ? 1 : 0); if (T > 0) b.force(u.x * T, u.y * T, u.z * T); this.load = T / (m0 * GRAV * 1.6);
    const k = lifted * (this.hp <= 0 ? 0.25 : 1), kp = easy ? 9 : 7, tp = this.I.x * (kp * (wp - pitch) - 4.6 * pr) * k, tb = this.I.z * (kp * 1.1 * (wb - bank) - 4.8 * br) * k, wind = this.P.wet > 0.6 && !landed ? 0.35 : 0, ty = this.I.y * ((this.hp < 200 || this.tailHit ? 1.9 : wy) - yr) * 3.4 * k; b.torque(-l.x * tp - f.x * tb + (Math.random() - 0.5) * wind * this.I.x * 6, ty - l.y * tp - f.y * tb, -l.z * tp - f.z * tb + (Math.random() - 0.5) * wind * this.I.z * 6);
    const lf = 0.5 * rho * sp, cx = -(ax * l.x + ay * l.y + az * l.z) * lf * 3.6, cy = -(ax * u.x + ay * u.y + az * u.z) * lf * 4.2, cz = -(ax * f.x + ay * f.y + az * f.z) * lf * 0.95; b.force(l.x * cx + u.x * cy + f.x * cz, l.y * cx + u.y * cy + f.y * cz, l.z * cx + u.z * cy + f.z * cz); const dm = 0.25; b.torque(-w.x * this.I.x * dm, -w.y * this.I.y * dm, -w.z * this.I.z * dm);
    if (easy && !landed && this.occupied) { /* a firm hand on the stick: it picks up speed, turns and stops without skidding about */ const F = m0 * lifted, ef = this.vf0 - vf, el = this.vl0 - vl, a = ef > 0 ? 2.8 * sat(ef / 12) : clamp(ef * (this.desvia ? 1.1 : 0.42), -12, 0), s2 = clamp(el * 0.8, -8, 8); b.force((hx * a + hz * s2) * F, 0, (hz * a - hx * s2) * F); }
    // blades against walls, poles and trees
    if (this.rotor > 0.4 && sp + 1 > 0.5) { const a = this.angle, r = m.rotorr!, cs = Math.cos(a) * r, sn = Math.sin(a) * r, y = m.rotor![1]; b.at(0, y, 0, q); const dx = l.x * cs + f.x * sn, dy = l.y * cs + f.y * sn, dz = l.z * cs + f.z * sn, L = Math.sqrt(dx * dx + dy * dy + dz * dz), o = this.P.ray(q.x, q.y, q.z, dx / L, dy / L, dz / L, L); if (o) { this.damage(easy ? 9 : 26); const k2 = m0 * (easy ? 0.8 : 1.4); b.b.applyImpulse({ x: o.nx * k2 * 0.6, y: o.ny * k2 * 0.4, z: o.nz * k2 * 0.6 }, true); b.b.applyTorqueImpulse({ x: (Math.random() - 0.5) * this.I.x * 0.5, y: this.I.y * 0.25, z: (Math.random() - 0.5) * this.I.z * 0.5 }, true); this.onCrash?.({ dv: 3, p: { x: o.x, y: o.y, z: o.z }, dir: { x: o.nx, y: o.ny, z: o.nz }, other: null }); } }
  }
  /** Looks around: free air ahead (between the skids and well above the rotor, also where it is drifting), walls beside and behind, and what is overhead. */
  private vista(h: number, hx: number, hz: number, vf: number) {
    if ((this.viuT -= h) > 0) return; this.viuT = 0.09; const { p, v } = this.b, R = this.model.rotorr!, L = Math.max(30, vf * 4.6 + 20); this.free = this.cima = 99; this.pf = this.pl = 0; if (!this.occupied || this.ground > 0) return; const see = (dx: number, dz: number, y: number, max: number) => this.P.ray(p.x, p.y + y, p.z, dx, 0, dz, max, undefined, this.b.b)?.t ?? 99;
    for (const [a, y] of [[0, -2.4], [0, 0.6], [0, 3.1], [0.17, -1], [-0.17, -1], [0.17, 2.8], [-0.17, 2.8]]) { const c = Math.cos(a), s = Math.sin(a); this.free = Math.min(this.free, see(hx * c + hz * s, hz * c - hx * s, y, L) * c); } const sp = Math.hypot(v.x, v.z); if (sp > 4) for (const y of [-1.5, 2.8]) { const d = see(v.x / sp, v.z / sp, y, L); if (d < 99) this.free = Math.min(this.free, d * Math.max(0.3, (v.x * hx + v.z * hz) / sp)); }
    for (let k = 1; k < 8; k++) { const a = (k * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a), d = see(hx * c + hz * s, hz * c - hx * s, 2.8, R + 4); if (d < R + 4) { const q = (R + 4 - d) / 4; this.pf -= c * q; this.pl -= s * q; } } this.cima = this.P.ray(p.x, p.y + 3.2, p.z, 0, 1, 0, 9, undefined, this.b.b)?.t ?? 99;
  }
  override place(x: number, y: number, z: number, yaw: number) { super.place(x, y, z, yaw); this.altura = NaN; this.free = 99; }
}
