// Skeleton maths on flat arrays: forward kinematics, two-bone inverse kinematics and the dual quaternions read by the crowd shader.
import { clamp } from '../core/math.ts';
import type { Geo } from '../gfx/glb.ts';

export const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, jaw: 5, lids: 6, browL: 7, clavL: 8, armL: 9, foreL: 10, handL: 11, fingL: 12, fin2L: 13, thumbL: 14, clavR: 15, armR: 16, foreR: 17, handR: 18, fingR: 19, fin2R: 20, thumbR: 21, thighL: 22, shinL: 23, footL: 24, toeL: 25, thighR: 26, shinR: 27, footR: 28, toeR: 29, hair: 30, eyeL: 31, eyeR: 32, lipL: 33, lipR: 34, lipU: 35, browR: 36, idxL: 37, idx2L: 38, idxR: 39, idx2R: 40, twFL: 41, twFR: 42, twAL: 43, twAR: 44 };
/** Bones, first texel of the seven outfit colours, texel of the root position and size, texels per person. */
export const NB = 45, COLS = 90, ROOT = 97, FILM = 98, ROW = 99;
export type Arr = Float32Array | number[];

export class RigDef {
  /** Distance from the femur to the front of the clothed thigh, in metres. */
  readonly coxa: number;
  id: string; h: number; female: boolean; /** walks on four legs: the front ones bend like legs, not like arms */ quadro: boolean; J: number[][]; par: number[]; off = new Float32Array(NB * 3); rest = new Float32Array(NB * 3); slots: number[][] = []; top: string; /** leg and arm segment lengths, ankle height */ L1: number; L2: number; A1: number; A2: number; ank: number; hipY: number; thighY: number; /** displacement of a smile, a raised lip and a raised brow, metres */ smile: number[][]; /** outermost points of the head with hair and hat, seen from the head joint: what must fit under the roof of a car */ casco: number[][]; /** where the lips meet in the middle of the face, seen from the head joint: height, depth, and how far forward they come */ boca: [number, number, number];
  constructor(id: string, g: Geo) {
    const e = g.ex; this.id = id; this.h = e.h; this.female = !!e.f; this.quadro = e.top === 'pelo'; this.J = (e.bones as string[]).map((n) => e.joints[n]); this.par = e.parent; this.top = e.top; const h = this.h; for (let i = 0; i < NB; i++) for (let k = 0; k < 3; k++) { this.rest[i * 3 + k] = this.J[i][k] * h; this.off[i * 3 + k] = (this.J[i][k] - (i ? this.J[this.par[i]][k] : 0)) * h; }
    const len = (a: number) => Math.hypot(this.off[a * 3], this.off[a * 3 + 1], this.off[a * 3 + 2]); this.L1 = len(B.shinL); this.L2 = len(B.footL); this.A1 = len(B.foreL); this.A2 = len(B.handL); this.ank = this.rest[B.footL * 3 + 1]; this.hipY = this.rest[1]; this.thighY = this.rest[B.thighL * 3 + 1]; for (let s = 10; s < 17; s++) this.slots.push(e.slots[s] ?? [0.5, 0.5, 0.5]); this.smile = (e.smile as number[][]).map((v) => v.map((q) => q / 1000)); this.casco = this.outer(g); this.boca = this.labios(g);
    this.coxa = this.frenteDaCoxa(g);
  }
  /** Sample once per model. The heroes wear separate meshes, so their
   * uncovered rigs use the thickness of their default jeans at this point. */
  private frenteDaCoxa(g: Geo) {
    const p = g.pos, j = g.joints, a = B.thighL * 3, b = B.shinL * 3;
    let radius = 0;
    if (j && !this.quadro) for (let i = 0; i < p.length / 3; i++) {
      if (j[i * 4] !== B.thighL) continue;
      const u = (this.rest[a + 1] - p[i * 3 + 1] * this.h) / this.L1;
      if (u < .46 || u > .67) continue;
      const z = this.rest[a + 2] + this.off[b + 2] * u;
      radius = Math.max(radius, p[i * 3 + 2] * this.h - z);
    }
    return radius > .06 ? Math.min(.146, radius) : this.h * (this.female ? .109 : .115);
  }
  /** Measured on the skin, because every face has its own mouth. */
  private labios(g: Geo): [number, number, number] {
    const p = g.pos as ArrayLike<number>, J = g.joints, W = g.weights, h = this.h, o = this.rest, y0 = o[B.lipL * 3 + 1] - o[13], z0 = o[B.lipL * 3 + 2] - o[14], sem: [number, number, number] = [y0 - 0.026, z0 + 0.029, z0 + 0.039]; if (!J || !W) return sem;
    const V: number[] = []; let up = -1; for (let i = 0, n = p.length / 3; i < n; i++) { if (Math.abs(p[i * 3]) * h > 0.009 || p[i * 3 + 2] * h - o[B.jaw * 3 + 2] < 0.065 || Math.abs(p[i * 3 + 1] * h - o[13] - y0) > 0.06) continue; V.push(i); let w = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (J[k] === B.lipU) w = W[k]; if (w > 28 && (up < 0 || p[i * 3 + 1] < p[up * 3 + 1])) up = i; } if (up < 0) return sem;
    let lo = -1, f = 0; for (const i of V) { let w = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (J[k] === B.lipU) w = W[k]; if (!w && g.pbr[i * 4 + 2] === 10 && p[i * 3 + 1] < p[up * 3 + 1] + 0.003 / h && (lo < 0 || p[i * 3 + 1] > p[lo * 3 + 1])) lo = i; } if (lo < 0) return sem;
    const y = ((p[up * 3 + 1] + p[lo * 3 + 1]) / 2) * h, z = Math.min(p[up * 3 + 2], p[lo * 3 + 2]) * h; for (const i of V) if (Math.abs(p[i * 3 + 1] * h - y) < 0.009 && p[i * 3 + 2] * h < z + 0.018) f = Math.max(f, p[i * 3 + 2] * h); return [y - o[13], z - o[14], f - o[14]];
  }
  private outer(g: Geo): number[][] {
    const p = g.pos as ArrayLike<number>, J = g.joints, W = g.weights, h = this.h, o = this.rest, out: number[][] = []; if (!J || !W) return out; const V: number[] = []; for (let i = 0; i < p.length / 3; i++) { let w = 0; for (let k = 0; k < 4; k++) if (J[i * 4 + k] === B.head) w += W[i * 4 + k]; if (w > 180) V.push(p[i * 3] * h - o[12], p[i * 3 + 1] * h - o[13], p[i * 3 + 2] * h - o[14]); }
    const seen = new Set<number>(); for (const y of [0.35, 1, 2.4]) for (let a = 0; a < 8; a++) { const x = Math.sin(a * 0.785), z = Math.cos(a * 0.785); let m = -1e9, b = 0; for (let i = 0; i < V.length; i += 3) { const v = V[i] * x + V[i + 1] * y + V[i + 2] * z; if (v > m) { m = v; b = i; } } if (V.length && !seen.has(b)) { seen.add(b); out.push([V[b], V[b + 1], V[b + 2]]); } } return out;
  }
}

/** Quaternion helpers on arrays with offsets. */
export function qAxis(o: Arr, i: number, x: number, y: number, z: number, a: number) { const s = Math.sin(a / 2); o[i] = x * s; o[i + 1] = y * s; o[i + 2] = z * s; o[i + 3] = Math.cos(a / 2); }
/** Rotation applied in the order z, then x, then y (pitch and roll in the frame of the turn). */
export function qEuler(o: Arr, i: number, x: number, y: number, z: number) {
  const a = Math.sin(x / 2), b = Math.cos(x / 2), c = Math.sin(y / 2), d = Math.cos(y / 2), e = Math.sin(z / 2), f = Math.cos(z / 2); o[i] = a * d * f + b * c * e; o[i + 1] = b * c * f - a * d * e; o[i + 2] = b * d * e - a * c * f; o[i + 3] = b * d * f + a * c * e;
}
export function qMul(o: Arr, i: number, a: Arr, j: number, b: Arr, k: number) { const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3]; o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; }
export function qRot(o: Arr, i: number, q: Arr, j: number, x: number, y: number, z: number) { const a = q[j], b = q[j + 1], c = q[j + 2], d = q[j + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[i] = x + d * tx + b * tz - c * ty; o[i + 1] = y + d * ty + c * tx - a * tz; o[i + 2] = z + d * tz + a * ty - b * tx; }
/** Quaternion of the rotation whose columns are x, y, z. */
export function qCols(o: Arr, i: number, a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, k: number) {
  const t = a + e + k; let s: number; if (t > 0) { s = Math.sqrt(t + 1) * 2; o[i + 3] = s / 4; o[i] = (f - h) / s; o[i + 1] = (g - c) / s; o[i + 2] = (b - d) / s; } else if (a > e && a > k) { s = Math.sqrt(1 + a - e - k) * 2; o[i + 3] = (f - h) / s; o[i] = s / 4; o[i + 1] = (d + b) / s; o[i + 2] = (g + c) / s; } else if (e > k) { s = Math.sqrt(1 + e - a - k) * 2; o[i + 3] = (g - c) / s; o[i] = (d + b) / s; o[i + 1] = s / 4; o[i + 2] = (h + f) / s; } else { s = Math.sqrt(1 + k - a - e) * 2; o[i + 3] = (b - d) / s; o[i] = (g + c) / s; o[i + 1] = (h + f) / s; o[i + 2] = s / 4; }
}
const T4 = [0, 0, 0, 1], T5 = [0, 0, 0, 1], T6 = [0, 0, 0, 1], S0 = [0, 0, 0];

export class Rig {
  d: RigDef; /** local rotations */ q = new Float32Array(NB * 4); /** hips offset from rest, model space */ hip = [0, 0, 0]; /** shift of face bones in the frame of the head */ mv = new Float32Array(NB * 3); /** model-space rotation and position of every bone */ W = new Float32Array(NB * 4); P = new Float32Array(NB * 3); /** world transform of the root */ root = { x: 0, y: 0, z: 0 }; rq = [0, 0, 0, 1];
  constructor(d: RigDef) { this.d = d; this.clear(); }
  clear() { const q = this.q; q.fill(0); for (let i = 3; i < NB * 4; i += 4) q[i] = 1; this.hip[0] = this.hip[1] = this.hip[2] = 0; this.mv.fill(0); }
  set(b: number, x: number, y = 0, z = 0) { qEuler(this.q, b * 4, x, y, z); }
  /** Adds a rotation in front of the one already there. */
  add(b: number, x: number, y = 0, z = 0) { qEuler(T4, 0, x, y, z); qMul(this.q, b * 4, T4, 0, this.q, b * 4); }
  /** Bends the elbow (0) or both by an angle; side 0 = left, 1 = right. */
  elbow(side: number, a: number) { qAxis(this.q, (side ? B.foreR : B.foreL) * 4, -0.839, side ? 0.545 : -0.545, 0, a); }
  /** Shoulder: swing (forward +), away from the body (radians from hanging straight), twist. */
  arm(side: number, fwd: number, out: number, twist = 0) { const b = (side ? B.armR : B.armL) * 4, s = side ? -1 : 1; qEuler(T4, 0, 0, 0, s * (out - 0.576)); qAxis(T5, 0, 0, 1, 0, s * twist); qMul(T4, 0, T5, 0, T4, 0); qAxis(T5, 0, 1, 0, 0, -fwd); qMul(this.q, b, T5, 0, T4, 0); }
  /** Curls the fingers: 0 = flat, 1 = fist; the index finger may stay out (trigger, pointing, phone). */
  grip(side: number, k: number, index = k, thumb = k) { const s = side ? 1 : -1, b = side ? B.fingR : B.fingL, i = side ? B.idxR : B.idxL, q = this.q; qAxis(q, b * 4, 0, 0, 1, s * 1.25 * k); qAxis(q, (b + 1) * 4, 0, 0, 1, s * 1.5 * k); qAxis(q, i * 4, 0, 0, 1, s * 1.25 * index); qAxis(q, (i + 1) * 4, 0, 0, 1, s * 1.45 * index); qAxis(q, (b + 2) * 4, 0, 1, 0, s * 0.5 * thumb); }

  bone(i: number) { const p = this.d.par[i], P = this.P, W = this.W, o = this.d.off, m = this.mv; if (p < 0) { P[0] = o[0] + this.hip[0]; P[1] = o[1] + this.hip[1]; P[2] = o[2] + this.hip[2]; W[0] = this.q[0]; W[1] = this.q[1]; W[2] = this.q[2]; W[3] = this.q[3]; return; } qRot(S0, 0, W, p * 4, o[i * 3] + m[i * 3], o[i * 3 + 1] + m[i * 3 + 1], o[i * 3 + 2] + m[i * 3 + 2]); P[i * 3] = P[p * 3] + S0[0]; P[i * 3 + 1] = P[p * 3 + 1] + S0[1]; P[i * 3 + 2] = P[p * 3 + 2] + S0[2]; qMul(W, i * 4, W, p * 4, this.q, i * 4); }
  fk() { for (let i = 0; i < NB; i++) this.bone(i); }
  /** Reaches a model-space point with the end of a limb. (px,py,pz) is where the knee or elbow should point. */
  ik(up: number, x: number, y: number, z: number, px: number, py: number, pz: number, stretch = 0.999): number {
    const P = this.P, W = this.W, d = this.d, lo = up + 1, en = up + 2, leg = up === B.thighL || up === B.thighR, l1 = leg ? d.L1 : d.A1, l2 = leg ? d.L2 : d.A2, ax = P[up * 3], ay = P[up * 3 + 1], az = P[up * 3 + 2]; let nx = x - ax, ny = y - ay, nz = z - az; const D = Math.hypot(nx, ny, nz) || 1e-5, L = clamp(D, Math.abs(l1 - l2) + 0.02, (l1 + l2) * stretch); nx /= D; ny /= D; nz /= D;
    let bx = py * nz - pz * ny, by = pz * nx - px * nz, bz = px * ny - py * nx; const bl = Math.hypot(bx, by, bz) || 1e-5; bx /= bl; by /= bl; bz /= bl; const ox = ny * bz - nz * by, oy = nz * bx - nx * bz, oz = nx * by - ny * bx, c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), s = Math.sqrt(Math.max(0, 1 - c * c)), ex = nx * c + ox * s, ey = ny * c + oy * s, ez = nz * c + oz * s, kx = ax + ex * l1, ky = ay + ey * l1, kz = az + ez * l1, fx = (ax + nx * L - kx) / l2, fy = (ay + ny * L - ky) / l2, fz = (az + nz * L - kz) / l2;
    this.basis(up, d.off, lo * 3, l1, ex, ey, ez, bx, by, bz, up); this.basis(lo, d.off, en * 3, l2, fx, fy, fz, bx, by, bz, up); P[lo * 3] = kx; P[lo * 3 + 1] = ky; P[lo * 3 + 2] = kz; P[en * 3] = kx + fx * l2; P[en * 3 + 1] = ky + fy * l2; P[en * 3 + 2] = kz + fz * l2; void W; return D - L;
  }
  private basis(b: number, off: Float32Array, o: number, len: number, dx: number, dy: number, dz: number, bx: number, by: number, bz: number, up: number) {
    const leg = up >= B.thighL, ux = off[o] / len, uy = off[o + 1] / len, uz = off[o + 2] / len; const q4 = this.d.quadro; let vx = leg ? 1 : q4 ? -1 : -0.839, vy = leg || q4 ? 0 : up === B.armL ? -0.545 : 0.545, vz = 0; const k = vx * ux + vy * uy + vz * uz; vx -= ux * k; vy -= uy * k; vz -= uz * k; const l = Math.hypot(vx, vy, vz); vx /= l; vy /= l; vz /= l; const wx = uy * vz - uz * vy, wy = uz * vx - ux * vz, wz = ux * vy - uy * vx, cx = dy * bz - dz * by, cy = dz * bx - dx * bz, cz = dx * by - dy * bx;
    qCols(this.W, b * 4, dx * ux + bx * vx + cx * wx, dy * ux + by * vx + cy * wx, dz * ux + bz * vx + cz * wx, dx * uy + bx * vy + cx * wy, dy * uy + by * vy + cy * wy, dz * uy + bz * vy + cz * wy, dx * uz + bx * vz + cx * wz, dy * uz + by * vz + cy * wz, dz * uz + bz * vz + cz * wz);
  }
  /** Points the hand along a (forward) with u towards the thumb: the pose of a held tool or gun. */
  hand(side: number, ax: number, ay: number, az: number, ux: number, uy: number, uz: number) {
    const s = side ? -1 : 1, k = ux * ax + uy * ay + uz * az; ux -= ax * k; uy -= ay * k; uz -= az * k; const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const nx = uy * az - uz * ay, ny = uz * ax - ux * az, nz = ux * ay - uy * ax; // rest: fingers D=(s*.545,-.839,0), thumb (0,0,1), side N = thumb x D
    // Expand the three columns directly. Drivers and passengers use both
    // hands every frame and do not need to allocate temporary vectors.
    const kx = .839, ky = s * .545;
    qCols(this.W, (side ? B.handR : B.handL) * 4,
      nx * kx + ax * ky, ny * kx + ay * ky, nz * kx + az * ky,
      nx * ky - ax * kx, ny * ky - ay * kx, nz * ky - az * kx,
      ux, uy, uz);
    this.fingers(side);
  }
  /** Refreshes the fingers after the hand has been moved. */
  fingers(side: number) { const b = side ? B.fingR : B.fingL, i = side ? B.idxR : B.idxL; this.bone(b); this.bone(b + 1); this.bone(b + 2); this.bone(i); this.bone(i + 1); }
  /** Refreshes hand, finger, foot and toe bones after inverse kinematics. */
  tail(i: number, n: number) { for (let k = 0; k < n; k++) this.bone(i + k); if (i === B.handL || i === B.fingL) this.fingers(0); else if (i === B.handR || i === B.fingR) this.fingers(1); }

  setRoot(x: number, y: number, z: number, yaw: number) { this.root.x = x; this.root.y = y; this.root.z = z; const q = this.rq; q[0] = 0; q[1] = Math.sin(yaw / 2); q[2] = 0; q[3] = Math.cos(yaw / 2); }
  /** Same place in the world, seen from another root. The legs go along, where the last solve left them. */
  rebase(x: number, y: number, z: number, q: Arr) {
    const o = this.d.off, H = this.hip, R = this.rq, a = [0, 0, 0], c = [-q[0], -q[1], -q[2], q[3]], w = [0, 0, 0, 1];
    for (const b of [B.thighL, B.shinL, B.footL, B.thighR, B.shinR, B.footR]) {
      const P = this.P, i = b * 3;
      qRot(a, 0, R, 0, P[i], P[i + 1], P[i + 2]);
      qRot(P, i, c, 0, a[0] + this.root.x - x, a[1] + this.root.y - y, a[2] + this.root.z - z);
      qMul(w, 0, R, 0, this.W, b * 4);
      qMul(this.W, b * 4, c, 0, w, 0);
    }
    qRot(a, 0, R, 0, o[0] + H[0], o[1] + H[1], o[2] + H[2]);
    qRot(a, 0, c, 0, a[0] + this.root.x - x, a[1] + this.root.y - y, a[2] + this.root.z - z);
    H[0] = a[0] - o[0]; H[1] = a[1] - o[1]; H[2] = a[2] - o[2];
    qMul(w, 0, R, 0, this.q, 0); qMul(this.q, 0, c, 0, w, 0);
    this.root.x = x; this.root.y = y; this.root.z = z; for (let i = 0; i < 4; i++) R[i] = q[i];
  }
  /** World position of a point given in the frame of a bone (metres, rest axes). */
  point(b: number, x: number, y: number, z: number, o: Arr = [0, 0, 0]): Arr { qRot(o, 0, this.W, b * 4, x, y, z); qRot(o, 0, this.rq, 0, o[0] + this.P[b * 3], o[1] + this.P[b * 3 + 1], o[2] + this.P[b * 3 + 2]); o[0] += this.root.x; o[1] += this.root.y; o[2] += this.root.z; return o; }
  /** World rotation of a bone. */
  rot(b: number, o: Arr = [0, 0, 0, 1]): Arr { qMul(o, 0, this.rq, 0, this.W, b * 4); return o; }
  /** Forearm and shoulder roll: these helpers follow part of the twist of the hand and of the arm, so that skin and sleeves wring instead of collapsing. */
  private twists() {
    const W = this.W, P = this.P, o = this.d.off, q = T4, t = T5; for (let s = 0; s < 2; s++) {
      const f = s ? B.foreR : B.foreL, h = f + 1, a = f - 1, c = a - 1, wf = s ? B.twFR : B.twFL, wa = s ? B.twAR : B.twAL; let i = h * 3, l = 1 / Math.hypot(o[i], o[i + 1], o[i + 2]), ux = o[i] * l, uy = o[i + 1] * l, uz = o[i + 2] * l;
      rel(q, W, f * 4, W, h * 4); let an = 2 * Math.atan2(q[0] * ux + q[1] * uy + q[2] * uz, q[3]); if (an > Math.PI) an -= 2 * Math.PI; else if (an < -Math.PI) an += 2 * Math.PI; qAxis(t, 0, ux, uy, uz, an * 0.6); qMul(W, wf * 4, W, f * 4, t, 0); qRot(S0, 0, W, f * 4, o[wf * 3], o[wf * 3 + 1], o[wf * 3 + 2]); for (let k = 0; k < 3; k++) P[wf * 3 + k] = P[f * 3 + k] + S0[k];
      i = f * 3; l = 1 / Math.hypot(o[i], o[i + 1], o[i + 2]); ux = o[i] * l; uy = o[i + 1] * l; uz = o[i + 2] * l; rel(q, W, c * 4, W, a * 4); an = 2 * Math.atan2(q[0] * ux + q[1] * uy + q[2] * uz, q[3]); if (an > Math.PI) an -= 2 * Math.PI; else if (an < -Math.PI) an += 2 * Math.PI; qAxis(t, 0, ux, uy, uz, -an * 0.6); qMul(W, wa * 4, W, a * 4, t, 0); for (let k = 0; k < 3; k++) P[wa * 3 + k] = P[a * 3 + k];
    }
  }
  /** Writes one dual quaternion per bone (2 texels, relative to the root) at `o`, then the root position and size. */
  write(t: Float32Array, o: number) {
    const { W, P, rq, root } = this, r = this.d.rest, q = T4, p = S0, o0 = o; this.twists();
    for (let i = 0; i < NB; i++) { qMul(q, 0, rq, 0, W, i * 4); qRot(p, 0, rq, 0, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); const px = p[0], py = p[1], pz = p[2]; qRot(p, 0, q, 0, r[i * 3], r[i * 3 + 1], r[i * 3 + 2]); const x = q[0], y = q[1], z = q[2], w = q[3], a = (px - p[0]) / 2, b = (py - p[1]) / 2, c = (pz - p[2]) / 2; t[o++] = x; t[o++] = y; t[o++] = z; t[o++] = w; t[o++] = a * w + b * z - c * y; t[o++] = b * w + c * x - a * z; t[o++] = c * w + a * y - b * x; t[o++] = -a * x - b * y - c * z; }
    o = o0 + ROOT * 4; t[o] = root.x; t[o + 1] = root.y; t[o + 2] = root.z; t[o + 3] = this.d.h;
  }
}
/** Rotation from bone frame a to bone frame b: conjugate(a) * b. */
function rel(o: Arr, a: Arr, i: number, b: Arr, j: number) { T6[0] = -a[i]; T6[1] = -a[i + 1]; T6[2] = -a[i + 2]; T6[3] = a[i + 3]; qMul(o, 0, T6, 0, b, j); }
