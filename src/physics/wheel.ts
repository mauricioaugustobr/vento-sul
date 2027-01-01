// Suspension strut plus a brush-style tyre: the contact patch deflects like a spring, so the same equations
// hold the car still on a hill, build grip progressively in a corner and let the wheel spin or lock.
import type { Body, Phys, SurfName, Vec } from './world.ts';
import { LAYER, SURF, mask } from './world.ts';

export interface WheelDef { x: number; y: number; z: number; r: number; w: number; load: number; freq: number; zeta: number; up: number; mu: number; off: number; inertia: number }
/** Normalised tyre curve: slope 1 at the origin, peak 1 at 2, then a gentle fall to the sliding level. */
const curve = (r: number, slide: number) => { const s = r / (1 + (r * r) / 4); return r < 2 ? s : slide + (1 - slide) * s; };
const CX = 20, CY = 14.5, SX = 0.25, SY = 0.42, MAXR = 14, GROUND = mask(LAYER.car, LAYER.world | LAYER.car);
const top: Vec = { x: 0, y: 0, z: 0 }, vp: Vec = { x: 0, y: 0, z: 0 };
const OFF3 = [0, 0.66, -0.66], OFF1 = [0];

export class Wheel {
  d: WheelDef; k: number; cb: number; cr: number; rest: number;
  steer = 0; om = 0; ang = 0; hub = 0; touch = false; fz = 0; fx = 0; fy = 0; vx = 0; vy = 0; slip = 0; sx = 0; sy = 0; surf: SurfName = 'asfalto'; flat = false; travel = 0;
  drive = 0; brake = 0; lock = false; abs = true; extraI = 0; grip = 1;
  p: Vec = { x: 0, y: 0, z: 0 }; n: Vec = { x: 0, y: 1, z: 0 }; t: Vec = { x: 0, y: 0, z: 1 }; s: Vec = { x: 1, y: 0, z: 0 };
  private u = 0; private v = 0; private g = 1; /** steps for which the ground found last still does */ private ainda = 0;
  constructor(d: WheelDef) { this.d = d; const w0 = Math.PI * 2 * d.freq; this.k = d.load * w0 * w0; this.rest = (d.load * 9.81) / this.k; const c = 2 * Math.sqrt(this.k * d.load); this.cb = c * d.zeta * 0.8; this.cr = c * d.zeta * 1.35; }
  reset() { this.om = this.u = this.v = this.hub = 0; this.g = 1; }

  /** Finds the ground: returns the hub offset from its resting height (positive = pushed up). */
  probe(P: Phys, b: Body, fine: boolean) {
    const d = this.d, r = this.flat ? d.r * 0.82 : d.r, { f, l, u } = b, cs = Math.cos(this.steer), sn = Math.sin(this.steer), wx = f.x * cs + l.x * sn, wy = f.y * cs + l.y * sn, wz = f.z * cs + l.z * sn; b.at(d.x, d.y + d.up, d.z, top); const drop = Math.min(this.rest, 0.22); let best = -1e9;
    // on a phone the cars of others look for the road only now and then: in between it goes on as the plane that was found last
    if (!fine && this.touch && this.ainda > 0) { this.ainda--; const n = this.n, p = this.p, q = u.x * n.x + u.y * n.y + u.z * n.z, t = q > 0.3 ? ((top.x - p.x) * n.x + (top.y - p.y) * n.y + (top.z - p.z) * n.z) / q : -1; if (t >= 0 && t <= d.up + r + drop) { best = d.up - t + r; p.x = top.x - u.x * t; p.y = top.y - u.y * t; p.z = top.z - u.z * t; } }
    this.touch = best > -1e8; if (!this.touch) for (const q of fine ? OFF3 : OFF1) {
      const o = q * r, reach = Math.sqrt(r * r - o * o), c = P.ray(top.x + wx * o, top.y + wy * o, top.z + wz * o, -u.x, -u.y, -u.z, d.up + reach + drop, GROUND, b.b); if (!c) continue; const h = d.up - c.t + reach, up = c.nx * u.x + c.ny * u.y + c.nz * u.z;
      if (up < 0.3) continue; if (h > best) { best = h; this.touch = true; this.p.x = c.x; this.p.y = c.y; this.p.z = c.z; if (o === 0 || up > 0.8) { this.n.x = c.nx; this.n.y = c.ny; this.n.z = c.nz; } else { this.n.x = u.x; this.n.y = u.y; this.n.z = u.z; } } if (o === 0) { this.surf = P.surface(c); this.ainda = P.folga; }
    }
    this.hub = this.touch ? best : -drop; const { t, s, n } = this, k = wx * n.x + wy * n.y + wz * n.z; let tx = wx - n.x * k, ty = wy - n.y * k, tz = wz - n.z * k; const L = 1 / Math.sqrt(tx * tx + ty * ty + tz * tz + 1e-12); t.x = tx *= L; t.y = ty *= L; t.z = tz *= L; s.x = n.y * tz - n.z * ty; s.y = n.z * tx - n.x * tz; s.z = n.x * ty - n.y * tx;
  }

  /** Spring and damper force; `arb` is the extra load from the anti-roll bar. */
  load(b: Body, arb: number) {
    if (!this.touch) { this.fz = 0; return; } const d = this.d, x = this.hub; b.vel(this.p, vp); const vn = -(vp.x * this.n.x + vp.y * this.n.y + vp.z * this.n.z), st = d.load * 9.81; let f = this.k * (this.rest + x) + arb + (vn > 0 ? this.cb : this.cr) * vn; const lim = d.up * 0.72; if (x > lim) f += this.k * 7 * (x - lim); this.fz = f < 0 ? 0 : Math.min(f, st * 7); this.travel = x;
  }

  /** Tyre forces for one step, applied to the body. `lift` raises the point where side forces act (less body roll). */
  roll(P: Phys, b: Body, h: number, lift: number) {
    const d = this.d, r = d.r, I = d.inertia + this.extraI, w0 = this.om; let T = this.drive; const Tb = this.lock ? 1e9 : this.brake;
    if (this.fz <= 0) { // free wheel in the air
      this.u = this.v = 0; this.g = 1; this.fx = this.fy = this.slip = this.sx = this.sy = 0; let w = w0 + (h * T) / I; const br = (h * (Tb + 1.5)) / I; w = Math.abs(w) <= br ? 0 : w - Math.sign(w) * br; this.om = w; this.ang += w * h; return;
    }
    const F = this.fz, S = SURF[this.surf];
    // A film of water on pavement unloads a wide, fast moving tyre.
    // Use road speed rather than wheelspin. At parking speeds the base
    // wet-surface coefficient remains the only correction.
    const agua = this.surf === 'asfalto' && P.wet > .45
      ? Math.min(1,Math.max(0,(Math.abs(this.vx)-18)/32)) * (P.wet-.45) : 0;
    const filme = agua * agua * Math.min(1.05,d.w*3);
    const base = S.mu * P.ar.aderencia * (1 - P.wet * S.wet) * (1-filme), mu = (base + (0.98 - base) * (S.dust > 0 || this.surf === 'grama' ? d.off : 0)) * d.mu * this.grip * (this.flat ? 0.6 : 1) * (1.06 - 0.06 * Math.min(4, F / (d.load * 9.81))), Fm = mu * F; b.vel(this.p, vp); const { t, s } = this, vx = vp.x * t.x + vp.y * t.y + vp.z * t.z, vy = vp.x * s.x + vp.y * s.y + vp.z * s.z; this.vx = vx; this.vy = vy;
    const kx = (CX * F) / SX, ky = (CY * F) / SY, m = Math.max(40, F / 9.81), g = this.g, sp = Math.max(Math.abs(vx), Math.abs(w0 * r)), Ax = 1 + (sp * h) / SX, Ay = 1 + (Math.abs(vx) * h) / SY, low = Math.max(0, 1 - Math.abs(vx) / 2.5);
    if (this.abs && !this.lock && Tb > 0 && Math.abs(vx) > 3) T -= 0; const Tq = this.abs && Math.abs(vx) > 2.5 && !this.lock ? Math.min(Tb, Fm * r * 1.03) : Tb;
    // longitudinal: implicit in the slip velocity, so stiff rubber never rings
    const dir = Math.abs(w0) > 0.05 ? Math.sign(w0) : Math.abs(vx) > 0.02 ? Math.sign(vx) : 0, Q = (r * r) / I + 1 / m; let u = 0, w = 0, locked = false;
    if (Tq > 0 && (dir === 0 || Math.abs(w0) < (h * Tq) / I * 0.5)) locked = true;
    if (!locked) { const Tt = T - dir * Tq; u = (this.u + h * (w0 * r - vx) + (h * h * Tt * r) / I) / (Ax + h * h * Q * kx * g); w = w0 + (h * (Tt - kx * g * u * r)) / I; if (Tq > 0 && dir !== 0 && w * dir <= 0) locked = true; }
    if (locked) { w = 0; const push = Math.abs(T) > Tq ? T - Math.sign(T) * Tq : 0; if (push) w = (h * push) / I; u = (this.u - h * vx) / (Ax + (h * h * kx * g) / m); }
    let v = (this.v + h * vy) / (Ay + (h * h * ky * g) / m), lx = kx * u, ly = -ky * v; const ro = Math.sqrt(lx * lx + ly * ly) / Fm; if (ro > MAXR) { const q = MAXR / ro; u *= q; v *= q; lx *= q; ly *= q; }
    const rr = Math.min(ro, MAXR), G = rr > 1e-4 ? curve(rr, S.dust || this.surf === 'grama' ? 0.9 : 0.8) / rr : 1; this.g = G; this.u = u; this.v = v;
    let fx = lx * G, fy = ly * G; if (!locked) { w = w0 + (h * (T - dir * Tq - fx * r)) / I; if (Tq > 0 && w * dir < 0) w = 0; const free = vx / r; if (T === 0 && Tq === 0 && (w0 - free) * (w - free) < 0) w = free; }
    // damping of the resting tyre, and rolling resistance
    if (low > 0) { const c = Math.sqrt(ky * m) * 0.9 * low; fy -= c * vy * G; if (locked) fx -= c * vx * G; } fx -= (S.roll * F * (this.flat ? 4 : 1) * vx) / (Math.abs(vx) + 0.4);
    this.fx = fx; this.fy = fy; this.om = w; this.ang += w * h; this.slip = Math.max(0, rr - 2); this.sx = w * r - vx; this.sy = vy;
    const { n, p } = this, fX = t.x * fx + s.x * fy, fY = t.y * fx + s.y * fy, fZ = t.z * fx + s.z * fy; b.force(n.x * F, n.y * F, n.z * F, p); top.x = p.x + b.u.x * lift; top.y = p.y + b.u.y * lift; top.z = p.z + b.u.z * lift; b.force(fX, fY, fZ, top);
  }
}
