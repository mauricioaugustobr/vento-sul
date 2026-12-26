// A seat position of zero is standing between the bench and the keyboard.
// The animation and the two people trading places share this translation.
import { clamp, damp, lerp, smooth } from '../core/math.ts';
import { B, qEuler, qRot, type Rig } from './rig.ts';

export interface PianoPose {
  seat: number;
  notes: readonly number[];
  playing: boolean;
}

export const pianoAdvance = (seat: number) => 0.33 * (1 - smooth(0.08, 0.76, seat));

// Distances in the player's frame (+X left, +Z toward the score). The cushion
// is 52 cm high, the white keys 75.4 cm, 60–75 cm ahead of the seated root.
// Reference geometry: piano() and banco_p() in tools/blender/mobilia.py.
const white = 0.754;
const black = new Set([1, 3, 6, 8, 10]);
const tmp = [0, 0, 0, 1];

/** Ease a joint into a pose, taking the short arc from the standing pose. */
function turn(q: Float32Array, bone: number, w: number, x: number, y = 0, z = 0) {
  qEuler(tmp, 0, x, y, z);
  blendRotation(q, bone, w);
}

function blendRotation(q: Float32Array, bone: number, w: number) {
  const i = 4 * bone;
  const k = q[i] * tmp[0] + q[i + 1] * tmp[1] + q[i + 2] * tmp[2] + q[i + 3] * tmp[3] < 0 ? -w : w;
  for (let j = 0; j < 4; j++) q[i + j] = (1 - w) * q[i + j] + k * tmp[j];
  const h = Math.hypot(q[i], q[i + 1], q[i + 2], q[i + 3]);
  for (let j = 0; j < 4; j++) q[i + j] /= h;
}

/** Only allocated for the three pianists and a player who takes a turn. */
export class PianoHands {
  private seat = 0;
  private x = [0.16, -0.16];
  private press = [0, 0];
  private sharp = [0, 0];
  private index = [0, 0];

  pose(r: Rig, pose: PianoPose | null, t: number, dt: number) {
    this.seat = pose?.seat ?? 1;
    for (let i = 0; i < 2; i++) {
      const sign = i ? -1 : 1;
      let x = sign * 0.16, pressure = 0, raised = 0, index = 0;
      if (!pose) {
        // The house pianist alternates hands, with the treble line moving faster.
        const phase = t * (i ? 11.4 : 7.6) + i * 2.4;
        x += 0.083 * Math.sin(t * 1.38 + i) + 0.047 * Math.sin(t * 2.4 + i * 3);
        pressure = smooth(-0.4, 0.7, Math.sin(phase));
        index = 0.5 + 0.5 * Math.cos(phase / 2);
      } else if (pose.playing) {
        // Keep a chord in one hand together; no travel to the other end of
        // the piano for the last note in a large chord.
        let count = 0, sum = 0;
        for (const midi of pose.notes) {
          if ((midi >= 60) !== !!i) continue;
          sum += midi; count++;
          if (black.has(midi % 12)) raised++;
        }
        if (count) {
          const pitch = sum / count;
          x = sign * clamp((pitch - 60) * -sign * 0.014 + 0.035, 0.056, 0.385);
          pressure = 1; raised /= count;
          index = count > 1 ? 0.5 : pitch % 2;
        }
      }
      this.x[i] += (x - this.x[i]) * damp(pressure ? 17 : 3.5, dt);
      this.press[i] += (pressure - this.press[i]) * damp(pressure ? 40 : 17, dt);
      this.sharp[i] += (raised - this.sharp[i]) * damp(23, dt);
      this.index[i] += (index - this.index[i]) * damp(26, dt);
    }

    // Shift weight over the feet during the descent, then straighten the
    // pelvis. Never inherit the reclined hips from a lounge-chair recording.
    const w = smooth(0, 0.2, this.seat), down = smooth(0.12, 0.78, this.seat);
    const lean = Math.sin(Math.PI * down), active = (this.press[0] + this.press[1]) * 0.5;
    const gaze = this.x[0] + this.x[1], breath = Math.sin(t * 1.73);
    r.hip[0] = lerp(r.hip[0], gaze * 0.027, w);
    // Distance from the hip joint to the seat of the trousers, including
    // the slightly thicker jacket of the pianist.
    const cushion = 0.52 + (r.d.id === 'nando' ? 0.113 : 0.129) * r.d.h;
    r.hip[1] = lerp(r.hip[1], (cushion - r.d.hipY) * down, w);
    r.hip[2] = lerp(r.hip[2], down * (r.d.female ? 0.08 : 0.062) - r.d.rest[2], w);
    turn(r.q, B.hips, w, 0.12 * lean);
    turn(r.q, B.spine, w, 0.14 * down + 0.15 * lean + 0.009 * breath, 0.14 * gaze);
    turn(r.q, B.chest, w, 0.07 * down + 0.055 * lean + 0.025 * active, 0.19 * gaze, -0.09 * gaze);
    turn(r.q, B.neck, w, 0.03 * down - 0.12 * lean);
    turn(r.q, B.head, w, 0.1 * down + 0.047 * Math.sin(t * 1.16) + 0.023 * active, 0.28 * gaze, 0.015 * breath);
    turn(r.q, B.clavL, w, 0); turn(r.q, B.clavR, w, 0);
  }

  /** Resolve contact points after the spine and clavicles are in place. */
  reach(r: Rig, t: number) {
    const d = r.d, seat = this.seat, advance = pianoAdvance(seat);
    const blend = smooth(0, 0.2, seat);
    for (let i = 0; i < 2; i++) {
      const sign = i ? -1 : 1, leg = i ? B.thighR : B.thighL, foot = leg + 2;
      const seated = i ? smooth(0.72, 0.99, seat) : smooth(0.55, 0.72, seat);
      const pedal = i * seated, lift = Math.sin(seated * Math.PI);
      // The player's left sole stays planted. The right heel moves out and
      // the toe rocks on the sustain pedal once the seat takes their weight.
      const ankleX = sign * lerp(0.121 * d.h, i ? 0.083 : 0.153, seated);
      const ankleZ = lerp(0.303, i ? 0.64 : 0.379, seated) - advance;
      const ankleY = d.ank + 0.003 + 0.036 * lift + 0.016 * pedal;
      reachFromStance(r, leg, blend, ankleX, ankleY, ankleZ, sign * 0.059, 0, 1);
      turn(r.W, foot, blend, pedal * (-0.245 + 0.043 * this.press[1]), sign * 0.084);
      r.set(foot + 1, 0);
      r.bone(foot + 1);

      const arm = i ? B.armR : B.armL, hand = arm + 2;
      const p = this.press[i], high = this.sharp[i], key = smooth(0.49, 0.95, seat);
      const j = (hand + 1) * 3, palm = Math.hypot(d.off[j], d.off[j + 1], d.off[j + 2]);
      const y = white + palm + 0.018 - p * 0.029 + 0.014 * high + 0.002 * Math.sin(t * 2 + i);
      const x = this.x[i], z = 0.595 - palm + high * 0.035;
      // Lift both hands clear of the lip before they reach forward. Reverse
      // this arc on the way up so that the wrists clear the keys first.
      const wx = lerp(sign * 0.27, x, key);
      const wy = lerp(r.P[arm * 3 + 1] - 0.405, y, key) + 0.075 * Math.sin(Math.PI * key);
      const wz = lerp(0.065, z - advance, key);
      reachFromStance(r, arm, blend, wx, wy, wz, sign * 0.54, -1, -0.33);
      const curl = 0.18 + 0.11 * p, which = this.index[i];
      r.grip(i, lerp(0.34, curl - 0.065 * which, blend), lerp(0.34, curl - 0.065 * (1 - which), blend), lerp(0.34, 0.17, blend));
      const ax = -sign * 0.065, ay = lerp(-0.83, -0.125, key);
      if (blend < 1) for (let j = 0; j < 4; j++) tmp[j] = r.W[hand * 4 + j];
      r.hand(i, ax, ay, Math.sqrt(1 - ax * ax - ay * ay), -sign, 0, 0);
      if (blend < 1) { blendRotation(r.W, hand, 1 - blend); r.fingers(i); }
    }
  }
}

// Blend the actual joint orientations where standing and sitting meet.
// Blending only the end targets can make an elbow flip through the torso.
const previous = new Float32Array(8);
function reachFromStance(r: Rig, b: number, w: number, x: number, y: number, z: number, px: number, py: number, pz: number) {
  const rot = 4 * b;
  if (w < 1) for (let j = 0; j < 8; j++) previous[j] = r.W[rot + j];
  r.ik(b, x, y, z, px, py, pz);
  if (w === 1) return;
  for (let i = 0; i < 2; i++) {
    const parent = b + i, child = (parent + 1) * 3, o = r.d.off;
    for (let j = 0; j < 4; j++) tmp[j] = previous[4 * i + j];
    blendRotation(r.W, parent, 1 - w);
    qRot(r.P, child, r.W, parent * 4, o[child], o[child + 1], o[child + 2]);
    for (let j = 0; j < 3; j++) r.P[child + j] += r.P[child - 3 + j];
  }
}
