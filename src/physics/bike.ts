// Motorbike: two real wheels; the rider's balance is a controller that leans the bike into the corner and steers to match.
import { approach, clamp, lerp, sat, smooth } from '../core/math.ts';
import { Gearbox } from './engine.ts';
import { MODEL, SPEC } from './specs.ts';
import { Vehicle, type Crash, type SeaLike } from './vehicle.ts';
import { Wheel } from './wheel.ts';
import type { Phys, Sim, Vec } from './world.ts';

export class Bike extends Vehicle {
  wheels: Wheel[] = []; wb: number; box: Gearbox; st = 0; delta = 0; lean = 0; fine = false; tcs = 1; braking = 0; slip = 0; air = 0; fallen = false; wheelie = 0;
  /** Called when the rider is thrown off. */
  onThrow: ((dv: number) => void) | null = null; private prevDown = 0;
  constructor(P: Phys, id: string, x: number, y: number, z: number, yaw: number, sea: SeaLike | null = null, asleep = false) {
    super(P, id, x, y, z, yaw, sea, { x: 0, y: SPEC[id].h, z: 0 }, asleep); const s = this.spec, w = MODEL[id].wheels!; this.wb = w[0][2] - w[1][2]; for (const c of this.cols) c.setFriction(0.45);
    for (const q of w) this.wheels.push(new Wheel({ x: 0, y: q[1], z: q[2], r: q[1], w: 0.12, load: s.m / 2, freq: s.freq, zeta: s.zeta, up: s.travel, mu: s.mu, off: s.off, inertia: 0.55 })); this.box = new Gearbox(s, w[1][1]);
  }
  override contact(force: number, other: Sim | null, p: Vec, dir: Vec) {
    const dv = (force * this.P.h) / this.spec.m; super.contact(force, other, p, dir); if (this.occupied && !this.fallen && dv > 7.5) this.crash(dv);
  }
  crash(dv: number) { this.fallen = true; this.onThrow?.(dv); }
  /** Put it back on its wheels, ready to ride. */
  raise() { const b = this.b, yaw = b.yaw(), y = this.P.floor(b.p.x, b.p.z, b.p.y + 1.2); this.place(b.p.x, y + 0.03, b.p.z, yaw); this.fallen = false; for (const w of this.wheels) w.reset(); }

  drive(h: number) {
    const { b, spec: s, ctl: c, wheels: W } = this, { l, u, f, w } = b, v = this.speed, av = Math.abs(v), on = this.engineOn && !this.broken && !this.fallen, [F, R] = W; let gas = 0, rev = 0, brake = 0;
    if (this.occupied) { if (c.gas > 0) { if (v < -0.8) brake = c.gas; else gas = c.gas; } if (c.rev > 0) { if (v > 0.8) brake = Math.max(brake, c.rev); else if (!c.gas) rev = c.rev * 0.35; } } const burn = gas > 0.5 && c.rev > 0.5 && av < 3; if (burn) brake = 0; this.braking = brake;
    const t = this.occupied ? clamp(c.steer, -1, 1) : 0, back = Math.sign(t) !== Math.sign(this.st) || Math.abs(t) < Math.abs(this.st); this.st = approach(this.st, t, h * (back ? 5.5 : lerp(4, 2.3, sat(av / 45))));
    const pitch = Math.asin(clamp(f.y, -1, 1)), lean = -Math.asin(clamp(l.y, -1, 1)), upside = u.y < 0.25, slope = F.touch && R.touch ? 0 : 0; this.lean = lean; this.ground = 0;

    // lean angle asked for, and the handlebar angle that balances it
    const grip = Math.atan(s.mu * 0.8), tight = Math.atan((v * v) / (9.81 * (this.wb / Math.tan(0.56)))), max = Math.min(0.9, grip, tight), park = !this.occupied && !this.fallen, goal = park ? 0.13 : this.st * max, mix = lerp(goal, lean, 0.55), fast = smooth(1.6, 4.5, av); this.delta = clamp(lerp(this.st * 0.56, Math.atan((this.wb * 9.81 * Math.tan(clamp(mix, -1, 1))) / Math.max(v * v, 6)), fast), -0.62, 0.62); F.steer = v < -0.5 ? this.st * 0.4 : this.delta;

    const up = Math.max(0, pitch - slope), lim = c.pitch > 0.2 ? 0.75 : 0.2, over = F.touch ? 1 : sat(1 - (up - lim) * 5); let T = this.box.step(h, { om: R.om, v, r: R.d.r, gas: gas * over, rev, on, burn, grounded: R.touch, weak: this.hp < 300 ? 0.6 : 1 }); this.rpm = this.box.rpm; this.load = this.box.load; if (this.tcs && gas > 0 && !burn && R.slip > 0.2) T /= 1 + (R.slip - 0.2) * 1.6 * this.tcs; if (c.pitch > 0.2 && gas > 0.3 && av > 3 && F.touch) { const k = this.I.x * 7 * c.pitch; b.torque(-l.x * k, -l.y * k, -l.z * k); }
    const BT = s.m * 9.81 * 1.25 * R.d.r * s.mu * brake, stoppie = R.touch ? 1 : sat(1 + (pitch + 0.12) * 6), stop = (!this.occupied && !this.fallen) || (this.occupied && !gas && !rev && av < 0.5); F.drive = 0; F.brake = BT * 0.62 * stoppie; R.brake = BT * 0.38; F.lock = stop || burn; R.lock = stop || c.hand; R.drive = T; R.extraI = this.box.inertia; R.grip = c.hand ? 0.85 : 1; let slip = 0;
    for (const q of W) { q.abs = this.assist > 0; if (this.fallen && Math.abs(lean) > 0.7) q.touch = false; else q.probe(this.P, b, this.fine); if (!q.touch) q.fz = 0; else { this.ground++; q.load(b, 0); } q.roll(this.P, b, h, 0); slip = Math.max(slip, q.slip); } this.slip = slip;
    const V = b.v, dq = -0.6125 * s.cda * this.speedAbs; b.force(V.x * dq, V.y * dq, V.z * dq);

    // rider: a spring and damper in roll; damping in pitch and yaw keeps it civilised
    const rl = -(w.x * f.x + w.y * f.y + w.z * f.z), rp = -(w.x * l.x + w.y * l.y + w.z * l.z), ry = w.x * u.x + w.y * u.y + w.z * u.z;
    if (!this.fallen && !upside) {
      const J = this.I.z + s.m * s.h * s.h; if (this.ground) {
        this.air = 0; const k = J * (58 * (goal - lean) - 14 * rl) - (s.m * 9.81 * s.h * Math.sin(lean) - (s.m * av * ry * s.h * Math.sign(v) || 0) * 0.5) * 0.35; b.torque(-f.x * k, -f.y * k, -f.z * k); const want = clamp((9.81 * Math.tan(clamp(lean, -1, 1))) / Math.max(av, 4), -1.8, 1.8) * fast + (1 - fast) * ry, slide = Math.atan2(b.v.x * l.x + b.v.y * l.y + b.v.z * l.z, Math.max(av, 2)), y = this.I.y * (-5 * (ry - want) * fast + (c.hand ? 5 : 16) * slide * fast * Math.sign(v)); b.torque(0, y, 0); const q = -this.I.x * rp * (F.touch && R.touch ? 0.6 : 3.4); b.torque(-l.x * q, -l.y * q, -l.z * q); if (!F.touch && R.touch && up > lim) { const e = this.I.x * 26 * (up - lim); b.torque(l.x * e, l.y * e, l.z * e); } if (!R.touch && F.touch && pitch < -0.15) { const e = this.I.x * 30 * (-0.15 - pitch); b.torque(-l.x * e, -l.y * e, -l.z * e); }
      } else { this.air += h; const a = clamp(c.gas - c.rev, -1, 1), q = this.I.x * ((this.occupied ? (c.rev - c.gas) * 6 : 0) - 1.6 * rp) * (a ? 1 : 1), y = this.I.y * (this.occupied ? this.st * 3 : 0) - this.I.y * ry * 1.4, k = J * (16 * (-lean * 0.7) - 6 * rl); b.torque(-l.x * q, -l.y * q, -l.z * q); b.torque(u.x * y, u.y * y, u.z * y); b.torque(-f.x * k, -f.y * k, -f.z * k); }
      this.wheelie = !F.touch && R.touch && av > 4 ? this.wheelie + h : 0; const down = b.v.y; if (this.ground && this.prevDown < -11) this.occupied && this.crash(-this.prevDown); this.prevDown = this.ground ? 0 : down; if (this.ground && Math.abs(lean) > 1.12) this.occupied ? this.crash(3) : (this.fallen = true);
    } else { if (this.occupied && !this.fallen) this.crash(4); b.torque(-w.x * this.I.x * 0.8, -w.y * this.I.y * 0.8, -w.z * this.I.z * 0.8); }
  }
  hub(i: number) { const w = this.wheels[i]; return w.d.y + w.hub; }
  override place(x: number, y: number, z: number, yaw: number) { super.place(x, y, z, yaw); for (const w of this.wheels) w.reset(); this.box.reset(); this.st = 0; this.fallen = false; this.prevDown = 0; }
}
export type { Crash };
