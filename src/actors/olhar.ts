// Fixation is solved after body animation, including seat and terrain constraints.
import { clamp, damp, smooth } from '../core/math.ts';
import { B, qMul, qRot, type Rig } from './rig.ts';

const local = [0, 0, 0], inv = [0, 0, 0, 1];
const L = B.eyeL * 3, R = B.eyeR * 3, H = B.head * 4;

/** Two visual axes share a fixation point, even as a talking head nods or rolls.
 * Target and bone positions are relative to the rig root, in metres. */
export class Olhar {
  private yaw = 0;
  private near = 0;
  private attention = 0;
  pitch = 0;

  /** A recorded idle can turn far to one side. Recover the excess rotation
   * before FK, preserving small head tilts, nods and a lead for the eyes. */
  cabeca(r: Rig, dt: number, active: boolean, yaw: number, pitch: number) {
    this.attention += ((active ? 1 : 0) - this.attention) * damp(active ? 10 : 5.5, dt);
    if (this.attention < .005) return;
    const q = r.q;
    qMul(inv, 0, q, B.hips * 4, q, B.spine * 4);
    qMul(inv, 0, inv, 0, q, B.chest * 4);
    qMul(inv, 0, inv, 0, q, B.neck * 4);
    qMul(inv, 0, inv, 0, q, H);
    qRot(local, 0, inv, 0, 0, 0, 1);
    const dx = yaw - Math.atan2(local[0], local[2]);
    const dy = pitch + Math.asin(clamp(local[1], -1, 1));
    const x = clamp(dx - .095 * Math.tanh(dx / .095), -.70, .70) * this.attention;
    const y = clamp(dy - .10 * Math.tanh(dy / .10), -.34, .34) * this.attention;
    r.add(B.neck, .4 * y, .4 * x);
    r.add(B.head, .6 * y, .6 * x);
  }

  /** Looking at the centre of the handheld screen, after the wrist has settled. */
  tela(r: Rig, dt: number, dx: number, dy: number) {
    const k = B.handR * 3;
    // Same grip as heldMatrix: 75 mm along the fingers, 32 mm off the palm.
    qRot(local, 0, r.W, B.handR * 4, -.545 * .075 + .839 * .032, -.839 * .075 - .545 * .032, 0);
    this.alvo(r, dt, r.P[k] + local[0], r.P[k + 1] + local[1], r.P[k + 2] + local[2], dx, dy);
  }

  alvo(r: Rig, dt: number, x: number, y: number, z: number, dx: number, dy: number, direcao = false) {
    const P = r.P, W = r.W;
    if (!direcao) {
      x -= .5 * (P[L] + P[R]);
      y -= .5 * (P[L + 1] + P[R + 1]);
      z -= .5 * (P[L + 2] + P[R + 2]);
    }
    // Inverse of the head's final rotation, including the recorded performance.
    inv[0] = -W[H]; inv[1] = -W[H + 1]; inv[2] = -W[H + 2]; inv[3] = W[H + 3];
    qRot(local, 0, inv, 0, x, y, z);
    const a = local[0], b = local[1], c = local[2], flat = Math.hypot(a, c);
    // Release a target that has crossed behind the head, or is inside it.
    const attend = smooth(-.12, .36, c / Math.max(.001, flat)) * smooth(.06, .20, Math.hypot(flat, b));
    const half = .5 * (r.d.off[L] - r.d.off[R]);
    // Horizontal half-angle of convergence, reduced for an oblique target.
    const near = direcao ? 0 : clamp(half * c / Math.max(.08, flat * flat), 0, .104);
    this.mover(r, dt, Math.atan2(a, c) * attend + dx, -Math.atan2(b, flat) * attend + dy, near * attend);
  }

  /** A short eye movement leads the slower turn of neck and shoulders. */
  mover(r: Rig, dt: number, yaw: number, pitch: number, near = 0) {
    const k = damp(36, dt);
    this.near += (near - this.near) * damp(21, dt);
    this.yaw += (clamp(yaw, -.49, .49) - this.yaw) * k;
    this.pitch += (clamp(pitch, -.30, .38) - this.pitch) * k;
    const offset = clamp(this.yaw, -.51 + this.near, .51 - this.near);
    r.set(B.eyeL, this.pitch, offset - this.near);
    r.set(B.eyeR, this.pitch, offset + this.near);
    r.bone(B.eyeL);
    r.bone(B.eyeR);
  }
}
