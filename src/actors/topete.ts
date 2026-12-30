import { clamp, damp } from '../core/math.ts';
import { B, type Rig } from './rig.ts';

/** Short, swept hair. The skin weights hold the roots in place. */
export class Topete {
  private x = 0;
  private z = 0;
  private side = 0;
  private bend = 0;
  private lift = 0;
  private gaze = 0;

  wind(x: number, z: number, yaw: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    this.x = x * c - z * s;
    this.z = x * s + z * c;
  }

  pose(r: Rig, dt: number, t: number, phase: number, vx: number, vz: number, turn: number, look: number) {
    // Relative airflow in head space. Lag behind a glance or a change of direction.
    const c = Math.cos(look), s = Math.sin(look), x = this.x - vx, z = this.z - vz;
    const lateral = x * c - z * s, forward = x * s + z * c;
    this.gaze += (look - this.gaze) * damp(9, dt);
    const drag = clamp((this.gaze - look) * .24 - turn * .014, -.075, .075);
    const step = phase * 2 * Math.PI, walk = Math.min(1.3, Math.hypot(vx, vz) / 1.3);
    const air = Math.tanh(Math.hypot(x, z) / 3);
    const ripple = air * (.65 * Math.sin(11 * t) + .35 * Math.sin(17.3 * t + .8));
    const k = damp(16, dt);
    const sway = .06 * Math.tanh(lateral / 3) + .038 * walk * Math.sin(step) + .038 * ripple;
    const pitch = .068 * Math.tanh(forward / 3) + .04 * walk * Math.cos(2 * step) + .026 * ripple;
    this.side += (clamp(sway, -.10, .10) - this.side) * k;
    this.bend += (clamp(pitch, -.10, .10) - this.bend) * k;
    this.lift += (.0028 * walk * Math.sin(2 * step) + .0022 * ripple - this.lift) * k;
    r.set(B.hair, this.bend, drag, -this.side);
    r.mv[B.hair * 3 + 1] = this.lift;
  }
}
