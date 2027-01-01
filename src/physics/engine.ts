// Engine and automatic gearbox used by everything with driven wheels.
import type { Spec } from './specs.ts';

const RPM = 60 / (Math.PI * 2);
/** Torque curve, normalised to its peak. */
export const torqueAt = (n: number) => (n < 0 ? 0.52 : (0.55 + 1.65 * n - 1.35 * n * n) / 1.054);
export interface Demand { om: number; v: number; r: number; gas: number; rev: number; on: boolean; burn: boolean; grounded: boolean; weak: number }

export class Gearbox {
  /** ratio[0] is reverse. */
  ratio: number[] = []; gear = 1; shift = 0; rpm = 0; load = 0; boost = 0; private wait = 0; private tmax: number; private s: Spec;
  constructor(s: Spec, r: number) {
    this.s = s; const red = s.red / RPM, w1 = s.v1 / 3.6 / r, wn = (s.top * 1.05) / 3.6 / r; this.tmax = (s.hp * 745.7) / (red * 0.806); this.ratio.push(-red / (Math.min(s.kind === 'moto' ? 12 : 44, s.v1) / 3.6 / r)); for (let i = 0; i < s.gears; i++) this.ratio.push(red / (w1 * Math.pow(wn / w1, Math.pow(i / Math.max(1, s.gears - 1), 0.86))));
  }
  reset() { this.gear = 1; this.shift = this.wait = 0; }
  private at(w: number, g: number) { return Math.abs(w * this.ratio[g]) * RPM; }
  /** Torque delivered at the driven wheels, all together. */
  step(h: number, d: Demand): number {
    const s = this.s, { om, v, r, gas, rev, on, burn } = d; this.wait -= h;
    if (rev > 0 && v < 0.8) { if (this.gear !== 0) { this.gear = 0; this.shift = 0.12; } } else if (this.gear === 0 && (gas > 0 || v > 1)) { this.gear = 1; this.shift = 0.12; }
    if (s.evBase) {
      // A single reduction drives both directions. Rotor speed follows
      // the wheels even at full pedal, with no clutch or idle speed.
      if (this.gear > 0) this.gear = 1;
      const reverse = this.gear === 0, pedal = reverse ? rev : gas;
      const speed = this.at(om, 1), limit = reverse ? .25 : 1;
      this.rpm = on ? Math.min(s.red,speed) : 0;
      this.load = on ? pedal : 0;
      this.shift = Math.max(0, this.shift - h);
      if (!on || this.shift > 0) return 0;
      const n = speed / s.red;
      const torque = this.tmax * .806 * this.ratio[1] * .95;
      const drive = pedal * Math.min(1, Math.max(0, (limit - n) * 24)) / Math.max(s.evBase, n);
      const regen = (1 - pedal) * Math.min(.43, n * 4);
      // Bound lift-off deceleration on high-output electric drivetrains.
      const coast=s.esportivo ? Math.min(torque*regen,2.35*s.m*r) : torque*regen;
      return torque * (reverse ? -drive : drive) * d.weak - Math.sign(om) * coast;
    }
    const wr = this.at(om, this.gear), road = this.at(v / r, this.gear); if (this.shift > 0) this.shift -= h;
    else if (this.gear > 0 && this.wait <= 0) { const q = Math.max(gas, 0.15); if (this.gear < s.gears && Math.min(wr, road * 1.25 + 300) > s.red * (0.56 + 0.4 * q) && d.grounded) { this.gear++; this.shift = s.esportivo?.troca ?? (s.kind === 'moto' ? 0.09 : 0.17); this.wait = s.esportivo ? .31 : .55; } else if (this.gear > 1 && this.at(v / r, this.gear - 1) < s.red * (0.4 + 0.42 * q)) { this.gear--; this.shift = Math.min(s.esportivo?.troca ?? .1,.1); this.wait = s.esportivo ? .25 : .4; } }
    const G = this.ratio[this.gear], pedal = this.gear === 0 ? rev : gas, launch = s.idle + pedal * s.red * (burn ? 0.72 : 0.36), goal = !on ? 0 : this.shift > 0 ? this.at(om, this.gear) : Math.max(wr, Math.min(launch, s.red)); this.rpm += (Math.min(goal, s.red * 1.04) - this.rpm) * Math.min(1, h * (on ? 16 : 4)); this.load = on ? pedal : 0;
    if (!on) return 0;
    // The electric axle is independent of the gearbox. With the clutch
    // open only its share of the combined power can reach the wheels.
    const electric=this.gear>0?(s.esportivo?.eletrico??0):0;
    const rotor=electric*s.hp*745.7*r*.94/Math.max(19,Math.abs(om*r));
    const fill=rotor*pedal*d.weak;
    if (this.shift>0) return fill;
    const n = Math.max(wr, Math.min(launch, wr + s.red * 0.34)) / s.red, up = this.tmax * torqueAt(n) * pedal * (1 + this.boost) * d.weak; let T = n > 1.015 ? -this.tmax * 0.2 : up - (1 - pedal) * this.tmax * 0.13 * Math.min(1, wr / (s.red * 0.4)); T *= G * 0.92; if (pedal === 0) T = Math.sign(om) * -Math.abs(T);
    if (!s.esportivo) return T;
    const motor=T*(1-electric)+fill;
    // Ease out of drive on approach to the rated speed. Drag, braking,
    // downhill acceleration and momentum are still resolved by physics.
    const corte=Math.min(1,Math.max(0,(s.top+1-v*3.6)/4));
    return this.gear>0&&motor>0?motor*corte:motor;
  }
  /** Rotating mass of the engine as felt by the wheels. */
  get inertia() { const G = this.ratio[this.s.evBase ? 1 : this.gear]; return (this.s.kind === 'moto' ? 0.006 : this.s.m > 5000 ? 0.9 : 0.05) * G * G; }
}
