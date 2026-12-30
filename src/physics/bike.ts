// Motorbike and bicycle: two real wheels; the rider's balance is a controller that leans the bike into the corner and steers to match.
// The motorbike is ridden by somebody who knows how: it drops into a corner at once, holds its line, takes kerbs and scrapes along walls; only a real crash throws the rider off.
import { approach, clamp, lerp, sat, smooth } from '../core/math.ts';
import { Gearbox } from './engine.ts';
import { MODEL, SPEC } from './specs.ts';
import { Vehicle, type Crash, type SeaLike } from './vehicle.ts';
import { Wheel } from './wheel.ts';
import { SURF, type Phys, type Sim, type Vec } from './world.ts';

export class Bike extends Vehicle {
  wheels: Wheel[] = []; wb: number; box: Gearbox; st = 0; delta = 0; lean = 0; fine = false; tcs = 1; braking = 0; slip = 0; air = 0; fallen = false; wheelie = 0; /** bicycle: angle of the cranks in radians (0 = left pedal up), whether the legs push, and how fast the pedals turn */ crank = 0; pedal: boolean; cadence = 0; effort = 0;
  /** Called when the rider is thrown off. */
  onThrow: ((dv: number) => void) | null = null; private prevDown = 0; private tomba = 0;
  constructor(P: Phys, id: string, x: number, y: number, z: number, yaw: number, sea: SeaLike | null = null, asleep = false) {
    super(P, id, x, y, z, yaw, sea, { x: 0, y: SPEC[id].h, z: 0 }, asleep); const s = this.spec, w = MODEL[id].wheels!, legs = !!MODEL[id].crank; this.pedal = legs; this.wb = w[0][2] - w[1][2]; for (const c of this.cols) c.setFriction(0.45);
    for (const q of w) this.wheels.push(new Wheel({ x: 0, y: q[1], z: q[2], r: q[1], w: legs ? 0.045 : 0.12, load: s.m / 2, freq: s.freq, zeta: s.zeta, up: s.travel, mu: s.mu, off: s.off, inertia: legs ? 0.14 : 0.55 })); this.box = new Gearbox(s, w[1][1]);
  }
  override contact(force: number, other: Sim | null, p: Vec, dir: Vec) {
    const dv = (force * this.P.h) / this.spec.m; super.contact(force, other, p, dir); if (!this.occupied || this.fallen) return; const f = this.b.f, frente = Math.abs(dir.x * f.x + dir.y * f.y + dir.z * f.z); if (dv > (this.pedal ? 7.5 : frente > 0.55 ? 12.5 : 18)) this.crash(dv);
  }
  crash(dv: number) { this.fallen = true; this.onThrow?.(dv); }
  /** Put it back on its wheels, ready to ride. */
  raise() { const b = this.b, yaw = b.yaw(), y = this.P.floor(b.p.x, b.p.z, b.p.y + 1.2); this.place(b.p.x, y + 0.03, b.p.z, yaw); this.fallen = false; for (const w of this.wheels) w.reset(); }

  drive(h: number) {
    const { b, spec: s, ctl: c, wheels: W } = this, { l, u, f, w } = b, v = this.speed, av = Math.abs(v), on = this.engineOn && !this.broken && !this.fallen, [F, R] = W; let gas = 0, rev = 0, brake = 0;
    if (this.occupied) { if (c.gas > 0) { if (v < -0.8) brake = c.gas; else gas = c.gas; } if (c.rev > 0) { if (v > 0.8) brake = Math.max(brake, c.rev); else if (!c.gas) rev = c.rev * 0.35; } } const burn = gas > 0.5 && c.rev > 0.5 && av < 3; if (burn) brake = 0; this.braking = brake;
    const t = this.occupied ? clamp(c.steer, -1, 1) : 0, moto = !this.pedal;
    // Ramp into the turn, but release quickly. Starting from zero used to
    // count as reversing the bars, so even a short tap got the fastest rate.
    const rider = moto && this.fine;
    const back = (rider ? t * this.st < 0 : Math.sign(t) !== Math.sign(this.st)) || Math.abs(t) < Math.abs(this.st);
    const rate = back ? (rider ? 13 : moto ? 9 : 5.5) : moto ? lerp(7.5, 2.6, smooth(4, 34, av)) : lerp(4, 2.3, sat(av / 45));
    this.st = approach(this.st, t, h * rate);
    const pitch = Math.asin(clamp(f.y, -1, 1)), lean = -Math.asin(clamp(l.y, -1, 1)), upside = u.y < 0.25, slope = F.touch && R.touch ? 0 : 0; this.lean = lean; this.ground = 0;

    // lean angle asked for, and the handlebar angle that balances it
    const /* 45 degrees: beyond that the exhaust is on the ground. The motorbike turns harder than its lean says, as in every good game */ GA = moto ? 15 : 9.81, grip = moto ? 0.785 : Math.atan(s.mu * 0.8), tight = Math.atan((v * v) / (GA * (moto ? 2.5 : this.wb / Math.tan(0.56)))), max = Math.min(moto ? 0.785 : 0.9, grip, tight), park = !this.occupied && !this.fallen, /* a cyclist who has stopped puts the left foot down */ foot = this.pedal && this.occupied && !gas && !rev && av < 0.6, goal = park ? 0.13 : foot ? 0.1 : this.st * max, mix = lerp(goal, lean, rider ? .25 : .55), fast = smooth(1.6, 4.5, av); this.delta = clamp(lerp(this.st * 0.56, Math.atan((this.wb * GA * Math.tan(clamp(mix, -1, 1))) / Math.max(v * v, 6)), fast), -0.62, 0.62); F.steer = v < -0.5 ? this.st * 0.4 : this.delta;

    const up = Math.max(0, pitch - slope), lim = c.pitch > 0.2 ? 0.75 : 0.2, over = F.touch ? 1 : sat(1 - (up - lim) * 5); let T = this.pedal ? this.legs(h, gas * over, rev, R) : this.box.step(h, { om: R.om, v, r: R.d.r, gas: gas * over, rev, on, burn, grounded: R.touch, weak: this.hp < 300 ? 0.6 : 1 }); this.rpm = this.pedal ? this.cadence * 9.55 : this.box.rpm; this.load = this.pedal ? this.effort : this.box.load; if (this.tcs && gas > 0 && !burn && R.slip > 0.2) T /= 1 + (R.slip - 0.2) * 1.6 * this.tcs; if (!this.pedal && c.pitch > 0.2 && gas > 0.3 && av > 3 && F.touch) { const k = this.I.x * 7 * c.pitch; b.torque(-l.x * k, -l.y * k, -l.z * k); }
    const BT = s.m * 9.81 * (moto ? 1.5 : 1.25) * R.d.r * s.mu * brake, stoppie = R.touch ? 1 : sat(1 + (pitch + 0.12) * 6), stop = (!this.occupied && !this.fallen) || (this.occupied && !gas && !rev && av < 0.5); F.drive = 0; F.brake = BT * 0.62 * stoppie; R.brake = BT * 0.38; F.lock = stop || burn; R.lock = stop || c.hand; R.drive = T; R.extraI = this.pedal ? 0 : this.box.inertia; R.grip = c.hand ? 0.85 : 1; let slip = 0;
    for (const q of W) { q.abs = this.assist > 0; if (this.fallen && Math.abs(lean) > 0.7) q.touch = false; else q.probe(this.P, b, this.fine); if (!q.touch) q.fz = 0; else { this.ground++; q.load(b, 0); } q.roll(this.P, b, h, 0); slip = Math.max(slip, q.slip); } this.slip = slip;
    const V = b.v, dq = -0.6125 * s.cda * this.speedAbs; b.force(V.x * dq, V.y * dq, V.z * dq);

    // rider: a spring and damper in roll; damping in pitch and yaw keeps it civilised
    const rl = -(w.x * f.x + w.y * f.y + w.z * f.z), rp = -(w.x * l.x + w.y * l.y + w.z * l.z), ry = w.x * u.x + w.y * u.y + w.z * u.z;
    if (!this.fallen && !upside) {
      const J = this.I.z + s.m * s.h * s.h; if (this.ground) {
        this.air = 0; const k = J * ((moto ? 128 : 58) * (goal - lean) - (moto ? 20 : 14) * rl) - (s.m * 9.81 * s.h * Math.sin(lean) - (s.m * av * ry * s.h * Math.sign(v) || 0) * 0.5) * 0.35; b.torque(-f.x * k, -f.y * k, -f.z * k);
        // The tyres and the yaw controller should agree as the rider
        // straightens up, even while the frame is still leaning.
        const want = clamp((GA * Math.tan(clamp(rider ? mix : lean, -1, 1))) / Math.max(av, 4), -2.3, 2.3) * fast + (1 - fast) * ry, slide = Math.atan2(b.v.x * l.x + b.v.y * l.y + b.v.z * l.z, Math.max(av, 2)), y = this.I.y * ((moto ? -10 : -5) * (ry - want) * fast + (c.hand ? 5 : moto ? 21 : 16) * slide * fast * Math.sign(v)); b.torque(0, y, 0); if (moto && !c.hand && av > 1.5) { /* it goes where it points */ const vl = b.v.x * l.x + b.v.z * l.z, S = SURF[R.touch ? R.surf : F.surf], F0 = -s.m * clamp(vl * 15, -15, 15) * fast * (this.ground / 2) * clamp(S.mu, 0.4, 1) / Math.max(Math.hypot(b.v.x, b.v.z), 1); /* across the way it moves, so that a corner costs no speed */ b.force(b.v.z * F0, 0, -b.v.x * F0); } const q = -this.I.x * rp * (F.touch && R.touch ? 0.6 : 3.4); b.torque(-l.x * q, -l.y * q, -l.z * q); if (!F.touch && R.touch && up > lim) { const e = this.I.x * 26 * (up - lim); b.torque(l.x * e, l.y * e, l.z * e); } if (!R.touch && F.touch && pitch < -0.15) { const e = this.I.x * 30 * (-0.15 - pitch); b.torque(-l.x * e, -l.y * e, -l.z * e); }
      } else { this.air += h; const a = clamp(c.gas - c.rev, -1, 1), q = this.I.x * ((this.occupied ? (c.rev - c.gas) * 6 : 0) - 1.6 * rp) * (a ? 1 : 1), y = this.I.y * (this.occupied ? this.st * 3 : 0) - this.I.y * ry * 1.4, k = J * (16 * (-lean * 0.7) - 6 * rl); b.torque(-l.x * q, -l.y * q, -l.z * q); b.torque(u.x * y, u.y * y, u.z * y); b.torque(-f.x * k, -f.y * k, -f.z * k); }
      this.wheelie = !F.touch && R.touch && av > 4 ? this.wheelie + h : 0; const down = b.v.y; if (this.ground && this.prevDown < (moto ? -19 : -11)) this.occupied && this.crash(-this.prevDown); this.prevDown = this.ground ? 0 : down; this.tomba = this.ground && Math.abs(lean) > (moto ? 1.3 : 1.12) ? this.tomba + h : 0; if (this.tomba > (moto && this.occupied ? 0.55 : 0)) this.occupied ? this.crash(3) : (this.fallen = true);
    } else { if (this.occupied && !this.fallen && (this.pedal || (this.tomba += h) > 0.4)) this.crash(4); b.torque(-w.x * this.I.x * 0.8, -w.y * this.I.y * 0.8, -w.z * this.I.z * 0.8); }
  }
  /** Legs on the pedals: strong when starting, limited by power later, twice as strong for a sprint out of the saddle. Returns the torque at the rear wheel. */
  private legs(h: number, gas: number, rev: number, R: Wheel): number {
    const sprint = this.ctl.pitch > 0.2 ? 1 : 0, w = Math.max(0, R.om), v = Math.max(w * R.d.r, 1.2), P = 470 + sprint * 520, F = Math.min(185 + sprint * 95, P / v), turn = w / 2.35; this.effort = approach(this.effort, gas * (0.6 + 0.4 * sprint), h * 4);
    if (gas > 0.02) { this.cadence = Math.max(turn, 0.9 * gas); this.crank += this.cadence * h; } else { /* rolling freely: the pedals settle level, or left one up when it stands */ const rest = Math.abs(this.speed) > 1 ? Math.PI / 2 : 0, full = Math.PI * (rest ? 1 : 2), d = (((rest - this.crank) % full) + full) % full; this.cadence = 0; this.crank += Math.min(d, h * 5) * (d > 0.01 ? 1 : 0); }
    if (this.crank > 6.2832) this.crank -= 6.2832; return gas > 0 ? gas * F * R.d.r * (0.72 + 0.56 * Math.sin(this.crank) ** 2) : rev > 0 ? -rev * 90 * R.d.r * (this.speed > -1.2 ? 1 : 0) : 0;
  }
  /** Both pedals in bicycle coordinates, left first. */
  pedals(o: number[][]) { const m = this.model, k = m.crank!, p = m.pegs![0], r = p[1] - k[1], c = Math.cos(this.crank) * r, s = Math.sin(this.crank) * r; o[0][0] = p[0]; o[0][1] = k[1] + c; o[0][2] = k[2] + s; o[1][0] = -p[0]; o[1][1] = k[1] - c; o[1][2] = k[2] - s; return o; }
  hub(i: number) { const w = this.wheels[i]; return w.d.y + w.hub; }
  override place(x: number, y: number, z: number, yaw: number) { super.place(x, y, z, yaw); for (const w of this.wheels) w.reset(); this.box.reset(); this.st = 0; this.fallen = false; this.prevDown = this.tomba = 0; }
}
export type { Crash };
