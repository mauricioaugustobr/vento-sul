// Eleven jointed bodies that take over a skeleton when somebody is knocked down. Weak "muscle" torques keep joints within human range.
import { sat } from '../core/math.ts';
import type { SeaLike } from './vehicle.ts';
import { Body, GRAV, LAYER, RAPIER, mask, type Phys, type Sim, type Vec } from './world.ts';

/** body: [bone, end joint, radius, mass] */
export const PARTS: [number, number, number, number][] = [[0, 1, 0.125, 14], [2, 3, 0.135, 24], [4, 4, 0.105, 5.5], [9, 10, 0.05, 2.4], [10, 11, 0.042, 2], [16, 17, 0.05, 2.4], [17, 18, 0.042, 2], [22, 23, 0.075, 8.5], [23, 24, 0.055, 5], [26, 27, 0.075, 8.5], [27, 28, 0.055, 5]];
/** joint: [parent body, child body, bone at the hinge, kind, free angle (rad)] ; kind 0 = ball, 1 = elbow left, 2 = elbow right, 3 = knee */
const JOINTS: [number, number, number, number, number][] = [[0, 1, 1, 0, 0.35], [1, 2, 3, 0, 0.45], [1, 3, 9, 0, 1.5], [3, 4, 10, 1, 0], [1, 5, 16, 0, 1.5], [5, 6, 17, 2, 0], [0, 7, 22, 0, 1.0], [7, 8, 23, 3, 0], [0, 9, 26, 0, 1.0], [9, 10, 27, 3, 0]];
const AX: Vec[] = [{ x: 1, y: 0, z: 0 }, { x: -0.839, y: -0.545, z: 0 }, { x: -0.839, y: 0.545, z: 0 }, { x: 1, y: 0, z: 0 }];

export class Ragdoll implements Sim {
  kind = 'boneco'; P: Phys; parts: Body[] = []; age = 0; still = 0; alive = true; J: number[][]; h: number; sea: SeaLike | null; tone: number; onHit: ((dv: number, p: Vec) => void) | null = null; inWater = false;
  /** `joints`: rest positions; `pos`/`rot`: world transform of every bone (3 and 4 numbers each); `h`: body scale. */
  constructor(P: Phys, joints: number[][], h: number, pos: ArrayLike<number>, rot: ArrayLike<number>, vel: Vec, sea: SeaLike | null = null, tone = 1) {
    this.P = P; this.J = joints; this.h = h; this.sea = sea; this.tone = tone; const D = RAPIER.ColliderDesc, G = mask(LAYER.rag, LAYER.world | LAYER.car | LAYER.prop | LAYER.loose | LAYER.guarda); const cols: RAPIER.Collider[] = [];
    for (const [b, e, r, m] of PARTS) {
      const a = joints[b], c = joints[e], d = b === 4 ? [0, 0.1, 0.02] : [c[0] - a[0], c[1] - a[1], c[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]) * h, q = b === 4 ? null : new Array<number>(), bd = P.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]).setRotation({ x: rot[b * 4], y: rot[b * 4 + 1], z: rot[b * 4 + 2], w: rot[b * 4 + 3] }).setLinvel(vel.x, vel.y, vel.z).setLinearDamping(0.05).setAngularDamping(0.9).setSoftCcdPrediction(0.3)); let cd: RAPIER.ColliderDesc;
      if (b === 4) cd = D.ball(r * h).setTranslation(0, 0.1 * h, 0.02 * h); else if (b === 0) cd = D.capsule(0.07 * h, r * h).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }).setTranslation(0, 0, 0); else { const u = [d[0] * h / L, d[1] * h / L, d[2] * h / L], s = Math.sqrt((1 + u[1]) * 2); void q; const Q = s < 1e-3 ? { x: 1, y: 0, z: 0, w: 0 } : { x: u[2] / s, y: 0, z: -u[0] / s, w: s / 2 }, hl = Math.max(0.02, L / 2 - r * h * 0.45); cd = (b === 2 ? D.capsule(0.075 * h, r * h).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }) : D.capsule(hl, r * h).setRotation(Q)).setTranslation(d[0] * h / 2, d[1] * h / 2, d[2] * h / 2); }
      cols.push(P.w.createCollider(cd.setMass(m).setFriction(0.75).setRestitution(0.05).setCollisionGroups(G).setActiveEvents(b === 2 || b === 4 || b === 0 ? RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS : 0).setContactForceEventThreshold(1500), bd)); this.parts.push(new Body(bd));
    }
    for (const [pa, ch, at, kind] of JOINTS) { const a = joints[PARTS[pa][0]], b = joints[PARTS[ch][0]], j = joints[at], A = { x: (j[0] - a[0]) * h, y: (j[1] - a[1]) * h, z: (j[2] - a[2]) * h }, B = { x: (j[0] - b[0]) * h, y: (j[1] - b[1]) * h, z: (j[2] - b[2]) * h }; if (kind === 0) P.w.createImpulseJoint(RAPIER.JointData.spherical(A, B), this.parts[pa].b, this.parts[ch].b, true); else { const d = RAPIER.JointData.revolute(A, B, AX[kind]), q = P.w.createImpulseJoint(d, this.parts[pa].b, this.parts[ch].b, true) as RAPIER.RevoluteImpulseJoint; q.setLimits(kind === 3 ? 0 : 0, kind === 3 ? 2.3 : 2.4); } }
    P.add(this, cols);
  }
  push(i: number, x: number, y: number, z: number, at?: Vec) { const b = this.parts[i].b; if (at) b.applyImpulseAtPoint({ x, y, z }, at, true); else b.applyImpulse({ x, y, z }, true); }
  /** Same change of speed for the whole body (explosion, car). */
  kick(x: number, y: number, z: number, spin = 0) { for (const p of this.parts) { const v = p.v; p.b.setLinvel({ x: v.x + x, y: v.y + y, z: v.z + z }, true); if (spin) p.b.setAngvel({ x: p.w.x + (Math.random() - 0.5) * spin, y: p.w.y + (Math.random() - 0.5) * spin, z: p.w.z + (Math.random() - 0.5) * spin }, true); } }
  get pos() { return this.parts[0].p; }
  pre(h: number) {
    this.age += h; const n = this.parts.length; for (const p of this.parts) p.keep(); const stiff = this.tone * (0.35 + 0.65 * Math.exp(-this.age * 1.6));
    for (const [pa, ch, , kind, free] of JOINTS) {
      const A = this.parts[pa], B = this.parts[ch], wx = B.w.x - A.w.x, wy = B.w.y - A.w.y, wz = B.w.z - A.w.z, c = kind ? 0.6 : 1.4; let tx = -wx * c, ty = -wy * c, tz = -wz * c;
      if (!kind) { // rotation from parent to child as an axis times an angle, pulled back beyond the free range
        const a = A.q, b = B.q; let x = -a.x * b.w + a.w * b.x - (a.y * b.z - a.z * b.y) * -1 * -1, y = -a.y * b.w + a.w * b.y - (a.z * b.x - a.x * b.z), z = -a.z * b.w + a.w * b.z - (a.x * b.y - a.y * b.x), w = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z; x = b.x * a.w - b.w * a.x - b.y * a.z + b.z * a.y; y = b.y * a.w - b.w * a.y - b.z * a.x + b.x * a.z; z = b.z * a.w - b.w * a.z - b.x * a.y + b.y * a.x; if (w < 0) { x = -x; y = -y; z = -z; w = -w; } const s = Math.sqrt(x * x + y * y + z * z); if (s > 1e-4) { const ang = 2 * Math.atan2(s, w), k = (4 * stiff * Math.min(ang, free) + 75 * Math.max(0, ang - free)) / s; tx -= x * k; ty -= y * k; tz -= z * k; }
      }
      const q = 1; B.torque(tx * q, ty * q, tz * q); A.torque(-tx * q, -ty * q, -tz * q);
    }
    this.inWater = false; const s = this.sea; if (s) for (let i = 0; i < n; i++) { const p = this.parts[i], d = p.p.y < 5 && s.isWater(p.p.x, p.p.z) ? sat((s.height(p.p.x, p.p.z) - p.p.y) / 0.25) : 0; if (d > 0) { this.inWater = true; const m = PARTS[i][3]; p.force(-p.v.x * m * 1.8 * d, m * d * (GRAV * (i === 1 ? 1.25 : 1.02) - p.v.y * 3), -p.v.z * m * 1.8 * d); } }
    for (const p of this.parts) p.flush(h, false); const v = this.parts[1].v, u = this.parts[0].v; this.still = Math.hypot(v.x, v.y, v.z) + Math.hypot(u.x, u.y, u.z) < 0.7 ? this.still + h : 0;
  }
  post() { for (const p of this.parts) p.read(); }
  contact(force: number, _o: Sim | null, p: Vec) { const dv = (force * this.P.h) / 45; if (dv > 2.2) this.onHit?.(dv, p); }
  remove() { this.P.sims.delete(this); for (const p of this.parts) { for (let i = 0; i < p.b.numColliders(); i++) this.P.owner.delete(p.b.collider(i).handle); this.P.w.removeRigidBody(p.b); } this.parts.length = 0; }
}
