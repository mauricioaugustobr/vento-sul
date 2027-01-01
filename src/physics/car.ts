// Cars, vans, buses, trucks and the buggy: engine, gearbox, differentials, brakes, aerodynamics and driving aids.
import { approach, clamp, lerp, sat } from '../core/math.ts';
import { MODEL, SPEC } from './specs.ts';
import { Gearbox } from './engine.ts';
import { Vehicle, type SeaLike } from './vehicle.ts';
import { Wheel } from './wheel.ts';
import type { Phys, Vec } from './world.ts';

const comOf = (id: string): Vec => { const s = SPEC[id], a = MODEL[id].axles!; return { x: 0, y: s.h, z: a[1] + s.wf * (a[0] - a[1]) }; };
const HEAVY = 5000;

export class Car extends Vehicle {
  /** True while the player controls the driver's seat. */
  playerDriving = false;
  regenerating = false;
  wheels: Wheel[] = []; wb: number; box: Gearbox; st = 0; delta = 0; /** three rays per wheel instead of one */ fine = false; tcs = 1; esp = 1; braking = 0; reversing = false; slip = 0; flipT = 0; air = 0; com: Vec; private lift: number;
  constructor(P: Phys, id: string, x: number, y: number, z: number, yaw: number, sea: SeaLike | null = null, asleep = false) {
    super(P, id, x, y, z, yaw, sea, comOf(id), asleep); const s = this.spec, m = this.model, r = m.wr!, [zf, zr] = m.axles!, big = s.m > HEAVY; this.com = comOf(id); this.wb = zf - zr;
    for (const [i, zz] of [[0, zf], [1, zf], [2, zr], [3, zr]]) this.wheels.push(new Wheel({ x: i % 2 ? -m.track! : m.track!, y: r, z: zz, r, w: m.ww!, load: (s.m * (i < 2 ? s.wf : 1 - s.wf)) / 2, freq: s.freq * (i < 2 ? 1 : 1.08), zeta: s.zeta, up: s.travel, mu: s.mu, off: s.off, inertia: (big ? 78 : 17) * r * r * 0.62 }));
    this.box = new Gearbox(s, r); this.lift = s.h * (big ? 0.5 : 0.36);
  }
  drive(h: number) {
    const { b, spec: s, ctl: c, wheels: W } = this, v = this.speed, av = Math.abs(v), on = this.engineOn && !this.broken, wake = this.occupied; let gas = 0, rev = 0, brake = 0;
    if (c.gas > 0) { if (v < -0.8) brake = c.gas; else gas = c.gas; } if (c.rev > 0) { if (v > 0.8) brake = Math.max(brake, c.rev); else if (!c.gas) rev = c.rev; } const burn = c.gas > 0.5 && c.rev > 0.5 && av < 4; if (burn) { gas = 1; brake = 0; } this.braking = brake || (burn ? 1 : 0); this.reversing = rev > 0 || (this.box.gear === 0 && v < -0.3);

    // steering: quick, but limited to the angle that the tyres can use at this speed
    const t = clamp(c.steer, -1, 1), back = Math.sign(t) !== Math.sign(this.st) || Math.abs(t) < Math.abs(this.st); this.st = approach(this.st, t, h * (back ? 6.5 : lerp(4.4, 2.4, sat(av / 45)))); const lock = (s.lock * Math.PI) / 180, lim = Math.min(lock, Math.atan((this.wb * 9.81 * s.mu) / Math.max(v * v, 1)) + 0.115); let d = this.st * lim;
    if (v > 4 && this.ground > 1) { const side = b.v.x * b.l.x + b.v.y * b.l.y + b.v.z * b.l.z, beta = Math.atan2(side, v), x = Math.abs(beta) - 0.06; if (x > 0) d += Math.sign(beta) * Math.min(x, 0.75) * 0.62 * (0.4 + 0.6 * this.assist); } d = clamp(d, -lock, lock); this.delta = d; const tr = this.model.track!, td = Math.tan(d); W[0].steer = Math.atan(td / (1 - (td * tr) / this.wb)); W[1].steer = Math.atan(td / (1 + (td * tr) / this.wb));

    // engine and gearbox
    const dr = s.drv === 'f' ? [0, 1] : s.drv === 'r' ? [2, 3] : [0, 1, 2, 3], nd = dr.length; let om = 0, spin = 0; for (const i of dr) { om += W[i].om / nd; spin = Math.max(spin, W[i].slip); }
    const box = this.box, pedal = Math.max(gas, rev); let T = box.step(h, { om, v, r: W[0].d.r, gas, rev, on, burn, grounded: this.ground > 1, weak: this.hp < 300 ? 0.62 : 1 }); this.rpm = box.rpm; this.load = box.load;
    if (this.tcs > 0 && pedal > 0 && !burn && spin > 0.3) T /= 1 + (spin - 0.3) * 1.15 * this.tcs * (0.35 + 0.65 * this.assist); const Ie = box.inertia;

    // Illuminate the stop lamps under strong regenerative deceleration. The
    // motor already supplies this torque, so don't add hydraulic pressure.
    this.regenerating = !!s.evBase && this.ground > 1 && av > .8 && -Math.sign(v) * T > 1.25 * s.m * W[0].d.r;
    if (this.regenerating) this.braking = 1;
    // Torque sets the response to a light pedal. At full pressure, ABS
    // limits it to the grip available at each contact patch.
    const boost = this.playerDriving && s.m <= HEAVY && !c.hand && brake > 0;
    const pressure = boost ? brake * 1.23 : brake, grip = boost ? 1 + 0.16 * brake : 1;
    const idle = !gas && !rev && !brake && av < 0.7, r = W[0].d.r, BT = s.m * 9.81 * 1.3 * r * s.mu * pressure, hold = idle || !this.occupied;
    for (let i = 0; i < 4; i++) {
      const w = W[i], f = i < 2; w.drive = 0; w.extraI = 0; w.brake = (BT * (f ? 0.62 : 0.38)) / 2;
      w.lock = hold || (c.hand && !f) || (burn && s.drv !== 'f' && f); w.grip = c.hand && !f ? 0.86 : grip; w.abs = this.assist > 0;
      // The torque limit alone can't prevent a driven wheel from locking
      // under engine drag. Release pressure progressively from 12% to 25% slip.
      if (boost && w.abs && Math.abs(w.vx) > 3) {
        const slip = 1 - w.om * w.d.r / w.vx;
        w.brake *= sat((0.25 - slip) / 0.13);
      }
    }
    // Bias the centre differential toward the loaded axle. If the driver
    // keeps accelerating out of a bend, transfer torque away from wheelspin.
    let front=.42;
    if(nd===4&&s.esportivo){
      const carga=W[0].fz+W[1].fz,total=carga+W[2].fz+W[3].fz;
      const normal=total>s.m*2?carga/total:s.wf;
      const giro=(W[2].om+W[3].om-W[0].om-W[1].om)*.5*r;
      front=clamp(lerp(s.esportivo.dianteira,normal,.68)+clamp(giro*.013,-.12,.12),.19,.62);
    }
    // Limited-slip differentials share the torque of each driven axle.
    for (let a=0;a<nd;a+=2) {
      const l=W[dr[a]],q=W[dr[a+1]];
      const share=T*(nd===4?(a===0?front:1-front):1)*.5;
      const k=clamp((l.om-q.om)*26,-1,1)*(Math.abs(share)*.42+25);
      l.drive=share-k; q.drive=share+k; l.extraI=q.extraI=Ie/nd;
    }

    this.ground = 0; let slip = 0; for (const w of W) { w.probe(this.P, b, this.fine); if (w.touch) this.ground++; }
    for (let a = 0; a < 4; a += 2) { const l = W[a], q = W[a + 1], k = l.k * (a === 0 ? 0.42 : 0.32) * ((l.touch ? l.hub : -l.rest) - (q.touch ? q.hub : -q.rest)); l.load(b, k); q.load(b, -k); }
    for (const w of W) { w.roll(this.P, b, h, this.lift); slip = Math.max(slip, w.slip); } this.slip = slip;

    // air resistance and downforce
    const { u, l, f, w } = b, sp = this.speedAbs; this.arrasto(s.cda, 0.6); if (this.ground > 1 && s.df) { // Aerodynamic load comes from airspeed, not the speedometer.
      const headwind=this.P.wind.x*f.x+this.P.wind.z*f.z;
      const air=v-clamp(headwind,-av*.8,av*.8);
      const q=-s.df*air*air*this.P.ar.densidade/1.225;
      b.force(u.x * q, u.y * q, u.z * q); }
    if (this.ground >= 2) {
      this.air = 0; // stability control: gently steer the yaw rate towards what the front wheels ask for
      if (this.esp > 0 && av > 5 && !c.hand && !burn) { const want = clamp((v * Math.tan(this.st * lim)) / (this.wb * (1 + (v * v) / 900)), -1, 1) * 1, rate = w.x * u.x + w.y * u.y + w.z * u.z, cap = (s.mu * 9.81) / av, e = rate - clamp(want, -cap, cap), beta = Math.atan2(b.v.x * l.x + b.v.y * l.y + b.v.z * l.z, av), ex = Math.sign(beta) * Math.max(0, Math.abs(beta) - 0.17), k = this.I.y * (ex * 7.5 * Math.sign(v) - e * 2.4) * this.esp * this.assist * sat((av - 5) / 8); b.torque(u.x * k, u.y * k, u.z * k); }
    } else {
      this.air += h; if (wake && this.ground === 0 && this.under < 0.2) { const p = (c.gas - c.rev) * this.I.x * 1.5, q = -c.steer * this.I.z * 1.9; b.torque(l.x * p + f.x * q, l.y * p + f.y * q, l.z * p + f.z * q); b.torque(-w.x * this.I.x * 0.7, -w.y * this.I.y * 0.7, -w.z * this.I.z * 0.7); }
    }
    // on its roof or side: rock it back onto its wheels
    if (u.y < 0.45 && this.ground < 3 && sp < 3 && wake) { this.flipT += h; if (this.flipT > 1.1 || Math.abs(c.steer) > 0.3) { const a = Math.abs(u.y) > 0.98 ? 1 : 0, ax = u.z * 1 + a * f.x, az = -u.x + a * f.z, L = Math.hypot(ax, az) + 1e-6, k = this.I.z * (7 + 5 * sat(this.flipT - 1.5)); b.torque((ax / L) * k, 0, (az / L) * k); b.force(0, s.m * 3.6, 0); } } else this.flipT = 0;
  }
  /** Local hub position of a wheel, for drawing. */
  hub(i: number) { const w = this.wheels[i]; return w.d.y + w.hub; }
  override place(x: number, y: number, z: number, yaw: number) { super.place(x, y, z, yaw); for (const w of this.wheels) w.reset(); this.box.reset(); this.st = 0; }
}
