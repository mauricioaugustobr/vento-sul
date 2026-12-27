// Street furniture that gives way: signs, hydrants, benches and cones leave the static world when hit and become bodies.
import { clamp } from '../core/math.ts';
import { PREFABS, type Inst } from '../world/layout.ts';
import { Vehicle } from './vehicle.ts';
import { Body, GRAV, LAYER, RAPIER, mask, yawQ, type Loose, type Phys, type Sim, type Vec } from './world.ts';

/** Mass in kg and energy in J needed to tear it off the ground. */
export const STUFF: Record<string, { m: number; e?: number; snd: 'metal' | 'plastico' | 'madeira' | 'vidro' | 'bola' | 'papelao' }> = {
  hidrante: { m: 90, e: 9000, snd: 'metal' }, orelhao: { m: 60, e: 7000, snd: 'vidro' }, lixeira: { m: 18, e: 900, snd: 'metal' }, pare: { m: 14, e: 2200, snd: 'metal' }, rua: { m: 14, e: 2200, snd: 'metal' }, cone: { m: 3, snd: 'plastico' }, barreira: { m: 25, snd: 'plastico' }, cavalete: { m: 10, snd: 'madeira' }, banco: { m: 60, e: 2500, snd: 'madeira' }, caixa: { m: 12, snd: 'madeira' }, caixa_g: { m: 35, snd: 'madeira' }, barril: { m: 28, snd: 'metal' }, guardasol: { m: 6, snd: 'plastico' }, /** parcels, see game/entregas.ts */ enc_caixa: { m: 2.4, snd: 'papelao' }, enc_fragil: { m: 4.5, snd: 'papelao' }, enc_saco: { m: 0.9, snd: 'papelao' }, cadeira: { m: 4, snd: 'plastico' }, /** shopping trolleys, empty and full */ carr_gb: { m: 14, snd: 'metal' }, carr_gc: { m: 26, snd: 'metal' }, /** goods that fall in the fight over the offers */ g_rolo: { m: 1.4, snd: 'papelao' }, g_arroz: { m: 5, snd: 'papelao' }, g_lata: { m: 4.4, snd: 'metal' }, g_oleo: { m: 0.9, snd: 'plastico' }, g_xampu: { m: 0.4, snd: 'plastico' }, g_picanha: { m: 1.5, snd: 'papelao' }, mesa: { m: 15, snd: 'madeira' }, fradinho: { m: 120, e: 20000, snd: 'metal' }, cesta: { m: 60, e: 8000, snd: 'metal' }, pallet: { m: 18, snd: 'madeira' }, bola: { m: 0.4, snd: 'bola' }, poste_s: { m: 160, e: 26000, snd: 'metal' }, lanterna: { m: 110, e: 14000, snd: 'metal' }, pacote: { m: 8, snd: 'plastico' }, sacola: { m: 6, snd: 'plastico' }, boia: { m: 5, snd: 'plastico' },
};
export interface Piece { n: string; l: Loose | null; inst: { c1: number; c2: number; s: number }; b: Body; shapes: ReturnType<Phys['setLoose']>; age: number; still: number; draw: number; sleeping: boolean; /** age at the last audible blow */ knock: number }
interface Seaish { height(x: number, z: number): number; isWater(x: number, z: number): boolean }
const A: Vec = { x: 0, y: 0, z: 0 }, B: Vec = { x: 0, y: 0, z: 0 }, CAP = 30;

export class Debris implements Sim {
  P: Phys; pieces: Piece[] = []; sea: Seaish | null; kind = 'entulho';
  /** Called when a piece leaves its place: name, where, and how fast it was hit. */
  onBreak: ((n: string, x: number, y: number, z: number, v: number, l: Loose) => void) | null = null; onHeal: ((l: Loose) => void) | null = null; onKnock: ((n: string, p: Vec, v: number) => void) | null = null;
  constructor(P: Phys, sea: Seaish | null) { this.P = P; this.sea = sea; P.add(this); }

  private body(n: string, x: number, y: number, z: number, q: { x: number; y: number; z: number; w: number }, s: number): Body {
    const P = this.P, m = PREFABS[n], d = RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(q).setLinearDamping(0.05).setAngularDamping(n === 'bola' ? 0.35 : 0.5).setCcdEnabled(n === 'bola'), rb = P.w.createRigidBody(d); const col = m.col?.length ? m.col : [[0, m.h / 2, 0, m.w / 2, m.h / 2, m.d / 2, 0]]; let vol = 0; for (const c of col) vol += c[3] * c[4] * c[5]; const rho = STUFF[n].m / Math.max(1e-5, vol);
    for (const [cx, cy, cz, hx, hy, hz, yaw] of col) { const r = n === 'bola', c = (r ? RAPIER.ColliderDesc.ball(Math.max(hx, hy, hz) * s) : hx === hz && hx < 0.6 && hy > hx ? RAPIER.ColliderDesc.cylinder(hy * s, hx * s) : RAPIER.ColliderDesc.cuboid(hx * s, hy * s, hz * s)).setTranslation(cx * s, cy * s, cz * s).setRotation(yawQ(yaw ?? 0)).setMass(rho * hx * hy * hz).setFriction(0.55).setRestitution(r ? 0.72 : 0.18).setCollisionGroups(mask(LAYER.prop, 0xffff)); P.w.createCollider(c, rb); } return new Body(rb);
  }
  /** Turns a static piece into a body, with a velocity. */
  break(l: Loose, vx: number, vy: number, vz: number, hitY = 0.4, spin = 1): Piece | null {
    if (l.down) return null; const i = l.inst, shapes = this.P.setLoose(l, true); this.room(); const p: Piece = { n: i.n, l, inst: i, b: this.body(i.n, i.x, i.y + 0.02, i.z, yawQ(i.r), i.s), shapes, age: 0, still: 0, draw: -1, sleeping: false, knock: -1 }; this.pieces.push(p); const v = Math.hypot(vx, vy, vz), k = spin * clamp(l.h * 0.5 - hitY, -0.6, 1.6); p.b.b.setLinvel({ x: vx, y: vy, z: vz }, true); if (l.h > 0.3) p.b.b.setAngvel({ x: (-vz * k) / Math.max(0.3, l.h * 0.6), y: ((l.i % 7) - 3) * 0.3, z: (vx * k) / Math.max(0.3, l.h * 0.6) }, true); this.onBreak?.(i.n, i.x, i.y, i.z, v, l); return p;
  }
  /** A new free object (thrown bag, football, dropped crate). */
  spawn(n: string, x: number, y: number, z: number, v: Vec, yaw = 0, c1 = 0xffffff, c2 = 0x888888): Piece { this.room(); const p: Piece = { n, l: null, inst: { c1, c2, s: 1 }, b: this.body(n, x, y, z, yawQ(yaw), 1), shapes: undefined, age: 0, still: 0, draw: -1, sleeping: false, knock: -1 }; p.b.b.setLinvel(v, true); this.pieces.push(p); return p; }
  private room() { if (this.pieces.length < CAP) return; let k = 0, far = -1; this.pieces.forEach((p, i) => { const d = p.age + (p.sleeping ? 40 : 0) + (p.l ? 0 : -1e3); if (d > far) { far = d; k = i; } }); this.heal(k); }
  /** Puts a piece back where it belongs (out of the player's sight) and frees the body. */
  heal(k: number) { const p = this.pieces[k]; if (!p) return; this.pieces.splice(k, 1); this.P.w.removeRigidBody(p.b.b); if (p.l) { this.P.setLoose(p.l, false, p.shapes); this.onHeal?.(p.l); } this.gone?.(p); }
  gone: ((p: Piece) => void) | null = null;
  /** Repairs everything further than `r` from a point. */
  tidy(x: number, z: number, r: number) { for (let i = this.pieces.length - 1; i >= 0; i--) { const p = this.pieces[i], o = p.l?.inst; if (Math.hypot(p.b.p.x - x, p.b.p.z - z) > r && (!o || Math.hypot(o.x - x, o.z - z) > r)) this.heal(i); } }

  pre(h: number) {
    for (const s of this.P.sims) if (s instanceof Vehicle) this.ram(s, h);
    for (const p of this.pieces) { const b = p.b; b.keep(); p.sleeping = b.b.isSleeping(); if (p.sleeping) continue; if (this.sea && b.p.y < 2.4 && this.sea.isWater(b.p.x, b.p.z)) { const d = clamp((this.sea.height(b.p.x, b.p.z) - b.p.y) / 0.4, 0, 1), m = b.b.mass(); if (d > 0) { const up = STUFF[p.n].snd === 'metal' ? 0.5 : 1.7; b.force(-b.v.x * m * d * 1.4, m * GRAV * up * d - b.v.y * m * d * 2.5, -b.v.z * m * d * 1.4); b.flush(h, true); } } if (p.n === 'bola') { const v = Math.hypot(b.v.x, b.v.y, b.v.z), k = -0.012 * v; b.force(b.v.x * k + (b.w.y * b.v.z - b.w.z * b.v.y) * 0.004, b.v.y * k, b.v.z * k - (b.w.y * b.v.x) * 0.004); b.flush(h, true); } }
  }
  post(h: number) { for (const p of this.pieces) { p.age += h; if (p.sleeping) continue; const v = p.b.v, x = v.x, y = v.y, z = v.z; p.b.read(); const d = Math.hypot(v.x - x, v.y - y + GRAV * h, v.z - z); if (d > 1.1 && p.age > 0.05 && this.onKnock && p.age - p.knock > 0.12) { p.knock = p.age; this.onKnock(p.n, p.b.p, d); } } }

  /** Oriented-box test between a moving vehicle and the furniture around it. */
  private ram(v: Vehicle, h: number) {
    const b = v.b, sp = v.speedAbs; if (sp < 0.7 || b.b.isSleeping() || v.kind === 'barco' || b.p.y - this.P.ter.y(b.p.x, b.p.z) > 12) return; const m = v.model, hx = Math.min(m.W, 2.6) / 2 + 0.03, hz = m.L / 2 + 0.03, look = sp * h * 1.5;
    this.P.looseGrid.near(b.p.x, b.p.z, hz + 1.2, (l) => {
      if (l.down) return; const i = l.inst; A.x = i.x - b.p.x; A.y = i.y - b.p.y; A.z = i.z - b.p.z; if (A.x * A.x + A.z * A.z > (hz + 1.4) ** 2 || A.y > m.H || A.y + l.h < 0.1) return; const c = PREFABS[i.n].col![0], long = c[3] > c[5] ? 0 : 1, a = Math.max(c[3], c[5]) * i.s, r = Math.max(0.05, Math.min(c[3], c[5]) * i.s), n = a > r * 1.5 ? 2 : 0, cs = Math.cos(i.r), sn = Math.sin(i.r), ux = long ? sn : cs, uz = long ? cs : -sn;
      for (let k = -n; k <= n; k++) {
        const t = n ? (k / n) * (a - r) : 0; B.x = A.x + ux * t; B.y = A.y; B.z = A.z + uz * t; b.loc(B, B); const nx = clamp(B.x, -hx, hx), nz = clamp(B.z, -hz, hz), dx = B.x - nx, dz = B.z - nz; if (dx * dx + dz * dz > (r + look) ** 2) continue;
        // push direction: out of the nearest face, in world axes
        let ex = dx, ez = dz; const d = Math.hypot(ex, ez); if (d < 1e-4) { if (hx - Math.abs(B.x) < hz - Math.abs(B.z)) { ex = Math.sign(B.x); ez = 0; } else { ex = 0; ez = Math.sign(B.z); } } else { ex /= d; ez /= d; } const wx = b.l.x * ex + b.f.x * ez, wz = b.l.z * ex + b.f.z * ez, q = { x: i.x + ux * t, y: Math.max(b.p.y + 0.35, i.y + 0.1), z: i.z + uz * t }; b.vel(q, B); const vn = B.x * wx + B.z * wz; if (vn < 0.4) return;
        const s = STUFF[i.n], M = v.spec.m, E = 0.5 * M * vn * vn, hold = s.e && E < s.e, J = hold ? M * vn * 1.05 : ((s.m * M) / (s.m + M)) * vn * 1.15 + (s.e ? M * (vn - Math.sqrt(Math.max(0, vn * vn - (2 * s.e) / M))) : 0); b.b.applyImpulseAtPoint({ x: -wx * J, y: 0, z: -wz * J }, q, true); v.contact(J / this.P.h, this, q, { x: -wx, y: 0, z: -wz }); if (hold) return;
        const f = Math.min(vn * 1.15, vn * ((1.15 * M) / (s.m + M))); this.break(l, wx * f + (B.x - vn * wx) * 0.4, 0.6 + f * 0.13, wz * f + (B.z - vn * wz) * 0.4, q.y - i.y); return;
      }
    });
  }
  /** Shock wave: tears off light things and throws loose pieces. */
  blast(x: number, y: number, z: number, r: number, power: number) {
    const kick = (px: number, py: number, pz: number) => { const dx = px - x, dy = py - y + 0.6, dz = pz - z, d = Math.max(0.6, Math.hypot(dx, dy, dz)), k = (power * Math.max(0, 1 - d / r)) / d; return { x: dx * k, y: dy * k + power * 0.12, z: dz * k, k }; };
    this.P.looseGrid.near(x, z, r, (l) => { if (l.down) return; const d = Math.hypot(l.inst.x - x, l.inst.z - z), s = STUFF[l.inst.n]; if (d > r || (s.e ?? 0) > 9000 * (1 - d / r) * (power / 9)) return; const f = kick(l.inst.x, l.inst.y + l.h / 2, l.inst.z), q = Math.min(1, 40 / s.m); this.break(l, f.x * q, f.y * q, f.z * q); });
    for (const p of this.pieces) { const d = Math.hypot(p.b.p.x - x, p.b.p.y - y, p.b.p.z - z); if (d > r || p.age < 0.02) continue; const f = kick(p.b.p.x, p.b.p.y, p.b.p.z), m = p.b.b.mass() * Math.min(1, 40 / STUFF[p.n].m); p.b.b.applyImpulse({ x: f.x * m, y: f.y * m, z: f.z * m }, true); }
  }
  /** Somebody on foot touches things: light ones move. Returns true when something was kicked. */
  kick(x: number, y: number, z: number, vx: number, vz: number, r = 0.45): boolean {
    const v = Math.hypot(vx, vz); if (v < 1) return false; let hit = false; this.P.looseGrid.near(x, z, 1.5, (l) => { if (l.down || STUFF[l.inst.n].e || STUFF[l.inst.n].m > 13) return; const dx = l.inst.x - x, dz = l.inst.z - z, d = Math.hypot(dx, dz); if (d > r + Math.min(0.5, l.r) || dx * vx + dz * vz < 0 || Math.abs(l.inst.y - y) > 0.8 || (l.inst.n !== 'bola' && v < 3.4)) return; const k = l.inst.n === 'bola' ? 1.6 : 0.55; this.break(l, vx * k, 1 + v * 0.18, vz * k, 0.2); hit = true; });
    for (const p of this.pieces) { const dx = p.b.p.x - x, dz = p.b.p.z - z, d = Math.hypot(dx, dz), m = STUFF[p.n].m; if (d > r + 0.15 || m > 13 || dx * vx + dz * vz <= 0 || Math.abs(p.b.p.y - y) > 0.8 || p.age < 0.25) continue; const k = p.n === 'bola' ? 1.45 : 0.5, nv = { x: vx * k, y: Math.max(p.b.v.y, p.n === 'bola' ? 1.2 + v * 0.28 : 0.6), z: vz * k }; if (p.b.v.x * vx + p.b.v.z * vz > v * v * 0.9) continue; p.b.b.setLinvel(nv, true); hit = true; } return hit;
  }
}
export type { Inst };
