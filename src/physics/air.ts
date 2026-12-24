// Aeroplanes and the helicopter. Every wing, tail and fin makes its own lift and drag from the local airflow, so stalls,
// sideslip and ground handling come out of the same equations; a flight computer turns simple input into control deflections.
import { approach, clamp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import { MODEL, SPEC } from './specs.ts';
import { Vehicle, type SeaLike } from './vehicle.ts';
import { Wheel } from './wheel.ts';
import { GRAV, type Phys, type Vec } from './world.ts';

const RHO = 1.225, q: Vec = { x: 0, y: 0, z: 0 }, pv: Vec = { x: 0, y: 0, z: 0 }, lv: Vec = { x: 0, y: 0, z: 0 };
interface Aero { S: number; x: number; y: number; z: number; /** zero-lift offset */ a0: number; slope: number; stall: number; cd0: number; k: number; tS: number; tz: number; ty: number; fS: number; fz: number; fy: number; body: number; T0: number; P: number; wake: number; vs: number; roll: number; pitchMax: number; nMax: number }
const AERO: Record<string, Aero> = {
  andorinha: { S: 15.4, x: 2.9, y: 2.25, z: 0.2, a0: 0.055, slope: 4.7, stall: 0.27, cd0: 0.026, k: 0.055, tS: 2.9, tz: -4.45, ty: 1.35, fS: 1.7, fz: -4.5, fy: 1.95, body: 0.42, T0: 5200, P: 158000, wake: 0.5, vs: 22.5, roll: 1.5, pitchMax: 1.1, nMax: 4 },
  carcara: { S: 15, x: 2.2, y: 1.1, z: -0.55, a0: 0.035, slope: 3.9, stall: 0.33, cd0: 0.02, k: 0.1, tS: 4.2, tz: -3.9, ty: 1.35, fS: 3, fz: -3.6, fy: 2.2, body: 0.32, T0: 21000, P: 1e12, wake: 0, vs: 36, roll: 3.2, pitchMax: 1.6, nMax: 7 },
  tuiuiu: { S: 72, x: 5.6, y: 2.3, z: 0.1, a0: 0.055, slope: 4.9, stall: 0.28, cd0: 0.022, k: 0.045, tS: 15, tz: -12.6, ty: 4.2, fS: 11, fz: -11.9, fy: 6.4, body: 2.2, T0: 98000, P: 1e12, wake: 0, vs: 47, roll: 0.9, pitchMax: 0.5, nMax: 2.4 },
};
/** Lift coefficient: linear up to the stall, then blends into a flat plate. */
const cl = (a: number, A: Aero, flap: number) => { const lin = A.slope * (a + A.a0) + 0.75 * flap, over = smooth(A.stall, A.stall + 0.14, Math.abs(a)); return lerp(lin, 0.95 * Math.sin(2 * a), over); };

export class Plane extends Vehicle {
  wheels: Wheel[] = []; A: Aero; throttle = 0; flaps = 0; gearOut = 1; de = 0; da = 0; dr = 0; stalled = 0; aoa = 0; nz = 1; airspeed = 0; fine = true; /** world direction to fly towards (mouse aim, autopilot) */ aim: Vec | null = null; spinA = 0; braking = 0; slip = 0; private trim = 0; private stick = 0; crashed = false;
  constructor(P: Phys, id: string, x: number, y: number, z: number, yaw: number, sea: SeaLike | null = null, asleep = false) {
    const mw = MODEL[id].wheels!, zc = mw[1][2] + SPEC[id].wf * (mw[0][2] - mw[1][2]); super(P, id, x, y, z, yaw, sea, { x: 0, y: SPEC[id].h, z: zc }, asleep); const s = this.spec; this.A = AERO[id];
    mw.forEach((w, i) => this.wheels.push(new Wheel({ x: w[0], y: w[1], z: w[2], r: w[1], w: 0.2, load: i ? (s.m * (1 - s.wf)) / 2 : s.m * s.wf, freq: s.freq * (i ? 1 : 1.3), zeta: s.zeta, up: 0.3, mu: s.mu, off: 0.6, inertia: 0.6 })));
  }
  get airborne() { return this.ground === 0; }
  /** Bank angle, positive to the left. */
  get bank() { return Math.atan2(-this.b.l.y, this.b.u.y); }
  get climb() { return Math.asin(clamp(this.b.f.y, -1, 1)); }

  drive(h: number) {
    const { b, spec: s, ctl: c, A, model: m } = this, { l, u, f, w, v: V } = b, on = this.engineOn && !this.broken, W = this.P.wind, jet = !!m.jet;
    if (this.occupied) this.throttle = clamp(this.throttle + (c.gas - c.rev) * h * 0.55, 0, 1); else this.throttle = 0; const thr = on ? this.throttle : 0; const goal = on ? s.idle + (s.red - s.idle) * thr : 0; this.rpm += (goal - this.rpm) * Math.min(1, h * (jet ? 0.7 : 2.2)); this.load = thr; const power = sat((this.rpm - s.idle * 0.8) / (s.red - s.idle * 0.8));
    const ax = V.x - W.x, ay = V.y - W.y, az = V.z - W.z, vf = ax * f.x + ay * f.y + az * f.z, vu = ax * u.x + ay * u.y + az * u.z, sp = Math.sqrt(ax * ax + ay * ay + az * az); this.airspeed = sp; const qb = 0.5 * RHO * sp * sp; this.aoa = sp > 3 ? Math.atan2(-vu, Math.max(vf, 0.5)) : 0;
    const pr = -(w.x * l.x + w.y * l.y + w.z * l.z), br = -(w.x * f.x + w.y * f.y + w.z * f.z), yr = w.x * u.x + w.y * u.y + w.z * u.z; this.ground = 0; for (const x of this.wheels) { if (this.gearOut > 0.6) x.probe(this.P, b, false); else x.touch = false; if (x.touch) this.ground++; }

    // flight computer: input -> wanted rates -> deflections
    const bank = this.bank, climb = this.climb, gam = Math.asin(clamp(V.y / Math.max(sp, 8), -1, 1)), high = b.p.y - Math.max(0, this.P.ter.y(b.p.x, b.p.z)), easy = this.assist > 0.5, low = A.vs * (1 - 0.12 * this.flaps); let wantP = 0, wantB = 0, wantY = 0; const cap = Math.min(A.pitchMax, ((A.nMax - 1) * GRAV) / Math.max(sp, 12));
    if (this.aim && this.occupied) {
      const a = this.aim, el = Math.asin(clamp(a.y, -1, 1)), dy = wrapPi(Math.atan2(a.x, a.z) - Math.atan2(f.x, f.z)), slow = sat((sp - low * 0.95) / (low * 0.35)), elM = lerp(-0.12, 1.2, slow), bk = this.ground ? 0 : clamp(dy * 1.9, -1.15, 1.15) * slow; wantB = clamp((bk - bank) * 3, -A.roll, A.roll); const turn = (GRAV / Math.max(sp, 15)) * Math.sin(bank) * Math.tan(clamp(bank, -1.2, 1.2)); wantP = clamp((Math.min(el, elM) - lerp(gam, climb, 0.6)) * 2.2 * Math.max(0.35, Math.cos(bank)) + (this.ground ? 0 : turn) + Math.abs(dy) * Math.abs(Math.sin(bank)) * 0.9, -cap * 0.7, cap); wantY = clamp(dy * 0.8, -0.35, 0.35) * Math.cos(bank); if (this.ground && sp < low * 1.05) wantP = 0;
      if (Math.abs(c.pitch) > 0.05) wantP = c.pitch * cap; if (Math.abs(c.roll) > 0.05) wantB = c.roll * A.roll;
    } else if (this.occupied && easy) {
      const bk = c.roll * 1.05, turn = (GRAV / Math.max(sp, 15)) * Math.sin(bank) * Math.tan(clamp(bank, -1.2, 1.2)), slow = sat((sp - low) / (low * 0.3)); wantB = this.ground ? 0 : clamp((bk - bank) * 3, -A.roll, A.roll); const free = Math.abs(c.pitch) < 0.05, cl0 = free ? (thr > 0.6 ? 0.16 * sat((70 - high) / 50) : 0) : c.pitch * (c.pitch > 0 ? 0.62 : 0.55); wantP = clamp((Math.min(cl0, lerp(-0.1, 0.7, slow)) - lerp(gam, climb, 0.25)) * 2.1 + (this.ground ? 0 : turn), -cap * 0.7, cap); if (this.ground) wantP = c.pitch > 0.1 || (sp > low * 1.18 && thr > 0.7) ? 0.25 : 0; wantY = c.yaw * 0.3;
    } else { wantP = c.pitch * cap; wantB = c.roll * A.roll; wantY = c.yaw * 0.4; }
    if (this.aoa > A.stall - 0.05 && this.assist > 0) wantP = Math.min(wantP, -(this.aoa - A.stall + 0.05) * 5);
    const auth = Math.max(qb, 90), dt1 = (auth * A.tS * 3.4 * (b.c.x * 0 + Math.abs(A.tz)) * 0.35) / this.I.x; this.trim = clamp(this.trim + (wantP - pr) * h * 1.6 * (this.ground ? 0.2 : 1), -0.6, 0.6); this.de = clamp(((wantP - pr) * 9) / dt1 + this.trim, -1, 1); this.da = clamp(((wantB - br) * 9 * this.I.z) / (auth * A.S * 0.3 * A.x * 1.35 * 2 * 0.5), -1, 1); this.dr = clamp((wantY - yr * (this.ground ? 0.2 : 0.7)) * 2.2 + (this.ground ? c.steer * 0.6 : 0), -1, 1);

    // wings
    let stall = 0, lift = 0; const flap = this.flaps; for (const e of [1, -1]) {
      b.at(A.x * e, A.y, A.z, q); b.vel(q, pv); pv.x -= W.x; pv.y -= W.y; pv.z -= W.z; b.loc(pv, lv); const s2 = lv.y * lv.y + lv.z * lv.z; if (s2 < 1) continue; const a = Math.atan2(-lv.y, lv.z), C = cl(a, A, flap) - this.da * e * 0.34 * sat(1.4 - Math.abs(a) * 2), over = smooth(A.stall, A.stall + 0.12, Math.abs(a)), ge = 1 - 0.35 * sat(1 - (b.p.y - this.P.ter.y(b.p.x, b.p.z)) / 7), cd = A.cd0 + A.k * C * C * ge + 0.05 * flap + (this.throttle < 0.02 && !this.ground ? 0.07 * c.rev : 0) + over * 1.3 * Math.sin(a) ** 2, Q = 0.5 * RHO * s2 * A.S * 0.5, sv = 1 / Math.sqrt(s2), ly = lv.z * sv, lz = -lv.y * sv; stall = Math.max(stall, over);
      const Fy = Q * (C * ly - cd * lv.y * sv), Fz = Q * (C * lz - cd * lv.z * sv); lift += Fy; b.force(u.x * Fy + f.x * Fz, u.y * Fy + f.y * Fz, u.z * Fy + f.z * Fz, q);
    } this.stalled = stall; this.nz = lift / (s.m * GRAV);
    // tail and fin work in the propeller wash too
    const wash = A.wake * Math.sqrt((power * A.T0) / (2 * RHO * 3)); b.at(0, A.ty, A.tz, q); b.vel(q, pv); pv.x -= W.x; pv.y -= W.y; pv.z -= W.z; b.loc(pv, lv); lv.z += wash; { const s2 = lv.y * lv.y + lv.z * lv.z, a = Math.atan2(-lv.y, Math.max(lv.z, 0.5)) - 0.35 * this.aoa * 0.9, C = clamp(3.4 * (a - 0.02) - this.de * 1.15, -1.25, 1.25), Q = 0.5 * RHO * s2 * A.tS, Fy = Q * C, D = -Q * (0.012 + 0.09 * C * C) * Math.sign(lv.z); b.force(u.x * Fy + f.x * D, u.y * Fy + f.y * D, u.z * Fy + f.z * D, q); }
    b.at(0, A.fy, A.fz, q); b.vel(q, pv); pv.x -= W.x; pv.y -= W.y; pv.z -= W.z; b.loc(pv, lv); lv.z += wash; { const s2 = lv.x * lv.x + lv.z * lv.z, a = Math.atan2(-lv.x, Math.max(lv.z, 0.5)), C = clamp(3 * a - this.dr * 0.75, -1.2, 1.2), Q = 0.5 * RHO * s2 * A.fS, Fx = Q * C; b.force(l.x * Fx, l.y * Fx, l.z * Fx, q); }
    // fuselage and undercarriage drag, damping of the slow phugoid-like wobbles
    const D = -0.5 * RHO * sp * (A.body + 0.25 * this.gearOut * (jet ? 1 : 0.35)), side = ax * l.x + ay * l.y + az * l.z; b.force(ax * D - l.x * side * sp * 1.1, ay * D - l.y * side * sp * 1.1, az * D - l.z * side * sp * 1.1); const da = 0.35 + sp * 0.012; b.torque(-w.x * this.I.x * da * 0.5, -w.y * this.I.y * da * 0.5, -w.z * this.I.z * da * 0.5);
    const T = power * Math.min(A.T0, (A.P * 0.82) / Math.max(vf, 5)) * (on ? 1 : 0) * (this.hp < 300 ? 0.6 : 1); if (T) b.force(f.x * T, f.y * T, f.z * T, jet ? undefined : b.at(0, lerp(s.h, m.prop![1], 0.35), m.prop![2], q)); this.spinA += h * (this.rpm / 60) * Math.PI * 2;

    // undercarriage
    const [N, L, R] = this.wheels, idle = !this.occupied || (thr < 0.03 && this.speedAbs < 0.8), br2 = this.throttle < 0.02 ? c.rev : 0; this.braking = br2; N.steer = clamp(this.aim && Math.abs(c.steer) < 0.05 && this.ground ? wrapPi(Math.atan2(this.aim.x, this.aim.z) - b.yaw()) : c.steer, -1, 1) * lerp(0.8, 0.07, sat(sp / 28)); let sl = 0; for (const x of this.wheels) { if (!x.touch) x.fz = 0; else x.load(b, 0); x.lock = idle; x.brake = x === N ? 0 : s.m * 3.2 * x.d.r * (br2 + (this.throttle < 0.02 && !this.airborne ? 0.12 : 0)); x.roll(this.P, b, h, 0); sl = Math.max(sl, x.slip); } this.slip = sl;
    if (jet) this.gearOut = approach(this.gearOut, this.ground || b.p.y - this.P.ter.y(b.p.x, b.p.z) < 45 || sp < 62 ? 1 : 0, h * 0.5); if (!this.airborne && this.occupied) { const e = -yr * this.I.y * 0.8; b.torque(u.x * e, u.y * e, u.z * e); } if (this.under > 0.1) this.throttle = 0;
  }
  hub(i: number) { const w = this.wheels[i]; return w.d.y + w.hub; }
  /** Puts the aircraft in the air, trimmed at a given speed. */
  launch(x: number, y: number, z: number, yaw: number, speed: number) { this.place(x, y, z, yaw); const f = this.b.f; this.b.b.setLinvel({ x: f.x * speed, y: 0, z: f.z * speed }, true); this.b.read(); this.throttle = 0.7; this.rpm = this.spec.red * 0.8; this.engineOn = true; if (this.id === 'carcara') this.gearOut = 0; }
  override place(x: number, y: number, z: number, yaw: number) { super.place(x, y, z, yaw); for (const w of this.wheels) w.reset(); this.trim = this.de = this.da = this.dr = 0; this.crashed = false; }
}

export class Heli extends Vehicle {
  /** rotor speed, 0..1 */ rotor = 0; angle = 0; tail = 0; airspeed = 0; coll = 0; ge = 0; private hold = 0; private yawI = 0; tailHit = false; slip = 0;
  constructor(P: Phys, id: string, x: number, y: number, z: number, yaw: number, sea: SeaLike | null = null, asleep = false) { super(P, id, x, y, z, yaw, sea, { x: 0, y: SPEC[id].h, z: 0 }, asleep); const m = SPEC[id].m; this.I.x = m * 1.7; this.I.y = m * 2.3; this.I.z = m * 1; this.b.b.setAdditionalMassProperties(m, { x: 0, y: SPEC[id].h, z: 0 }, this.I, { x: 0, y: 0, z: 0, w: 1 }, false); for (const c of this.cols) c.setFriction(0.7); }
  get height() { return this.b.p.y - Math.max(0, this.P.ter.y(this.b.p.x, this.b.p.z)); }

  drive(h: number) {
    const { b, spec: s, ctl: c, model: m } = this, { l, u, f, w, v: V } = b, on = this.engineOn && !this.broken, m0 = s.m; this.rotor = approach(this.rotor, on ? 1 : 0, h * (on ? 0.24 : 0.12)); this.rpm = this.rotor * s.red; this.angle += h * this.rotor * 41; this.tail += h * this.rotor * 190; const lifted = sat((this.rotor - 0.72) / 0.26), W = this.P.wind, easy = this.assist > 0.5;
    const ax = V.x - W.x, ay = V.y - W.y, az = V.z - W.z, sp = Math.sqrt(ax * ax + ay * ay + az * az), sy = Math.sqrt(f.x * f.x + f.z * f.z) + 1e-5, hx = f.x / sy, hz = f.z / sy, vf = V.x * hx + V.z * hz, vl = V.x * hz - V.z * hx, pitch = Math.asin(clamp(f.y, -1, 1)), bank = Math.atan2(-l.y, u.y), yr = w.y, pr = -(w.x * l.x + w.y * l.y + w.z * l.z), br = -(w.x * f.x + w.y * f.y + w.z * f.z); this.airspeed = sp;
    const g = this.P.ray(b.p.x, b.p.y + 0.4, b.p.z, 0, -1, 0, 9), alt = g ? g.t - 0.4 : 9; this.ge = 1 + 0.16 * sat(1 - alt / 7) ; const landed = alt < 0.35 && c.lift <= 0; this.ground = landed ? 4 : 0;
    // attitude wanted from the stick
    const fwd = clamp(c.gas - c.rev, -1, 1), str = clamp(c.roll, -1, 1); let wp: number, wb: number, wy: number, up: number;
    if (easy) { const goal = fwd > 0 ? fwd * 52 : fwd * 16; wp = clamp((vf - goal) * (Math.abs(fwd) > 0.05 ? 0.05 : 0.036), -0.42, 0.36); wb = clamp((vl - str * 15) * -0.07, -0.42, 0.42); wy = c.steer * Math.min(1.45, 9.5 / Math.max(vf, 1)); const vz = c.lift > 0 ? c.lift * 9.5 : c.lift * Math.min(8, 0.7 + alt * 0.95); up = clamp(1 + (vz - V.y) * 0.26, 0.2, 1.85); if (Math.abs(c.steer) > 0.05 && vf > 8) wb = clamp(Math.atan((wy * vf - 1.1 * vl) / GRAV), -0.85, 0.85); }
    else { wp = -fwd * 0.62 + c.pitch * 0.5; wb = str * 0.65; wy = c.steer * 1.4; this.coll = clamp(this.coll + c.lift * h * 0.9, 0, 1); up = this.coll * 1.9; }
    if (landed) { wp = wb = 0; wy = 0; up = easy ? (c.lift > 0 ? up : 0) : up; } if (!this.occupied) { up = this.rotor > 0.5 ? 0.86 : 0; wp = wb = wy = 0; }
    const tilt = Math.max(0.55, u.y), Tm = m0 * GRAV * 1.95 * lifted * lifted * this.ge * (this.hp < 300 ? 0.8 : 1), T = Math.min(Tm, (m0 * GRAV * up) / tilt) * (this.rotor > 0.2 ? 1 : 0); if (T > 0) b.force(u.x * T, u.y * T, u.z * T); this.load = T / (m0 * GRAV * 1.6);
    const k = lifted * (this.hp <= 0 ? 0.25 : 1), kp = easy ? 9 : 7, tp = this.I.x * (kp * (wp - pitch) - 4.6 * pr) * k, tb = this.I.z * (kp * 1.1 * (wb - bank) - 4.8 * br) * k, wind = this.P.wet > 0.6 && !landed ? 0.35 : 0, ty = this.I.y * ((this.hp < 200 || this.tailHit ? 1.9 : wy) - yr) * 3.4 * k; b.torque(-l.x * tp - f.x * tb + (Math.random() - 0.5) * wind * this.I.x * 6, ty - l.y * tp - f.y * tb, -l.z * tp - f.z * tb + (Math.random() - 0.5) * wind * this.I.z * 6);
    const lf = 0.5 * RHO * sp, cx = -(ax * l.x + ay * l.y + az * l.z) * lf * 3.6, cy = -(ax * u.x + ay * u.y + az * u.z) * lf * 4.2, cz = -(ax * f.x + ay * f.y + az * f.z) * lf * 0.95; b.force(l.x * cx + u.x * cy + f.x * cz, l.y * cx + u.y * cy + f.y * cz, l.z * cx + u.z * cy + f.z * cz); const dm = 0.25; b.torque(-w.x * this.I.x * dm, -w.y * this.I.y * dm, -w.z * this.I.z * dm);
    if (easy && Math.abs(fwd) < 0.05 && Math.abs(str) < 0.05 && !landed) { b.force(-V.x * m0 * 0.35 * lifted, 0, -V.z * m0 * 0.35 * lifted); }
    // blades against walls, poles and trees
    if (this.rotor > 0.4 && sp + 1 > 0.5) { const a = this.angle, r = m.rotorr!, cs = Math.cos(a) * r, sn = Math.sin(a) * r, y = m.rotor![1]; b.at(0, y, 0, q); const dx = l.x * cs + f.x * sn, dy = l.y * cs + f.y * sn, dz = l.z * cs + f.z * sn, L = Math.sqrt(dx * dx + dy * dy + dz * dz), o = this.P.ray(q.x, q.y, q.z, dx / L, dy / L, dz / L, L); if (o) { this.damage(26); const k2 = m0 * 1.4; b.b.applyImpulse({ x: o.nx * k2 * 0.6, y: o.ny * k2 * 0.4, z: o.nz * k2 * 0.6 }, true); b.b.applyTorqueImpulse({ x: (Math.random() - 0.5) * this.I.x * 0.5, y: this.I.y * 0.25, z: (Math.random() - 0.5) * this.I.z * 0.5 }, true); this.onCrash?.({ dv: 3, p: { x: o.x, y: o.y, z: o.z }, dir: { x: o.nx, y: o.ny, z: o.nz }, other: null }); } }
    this.hold = lerp(this.hold, 0, h); this.yawI = 0;
  }
}
