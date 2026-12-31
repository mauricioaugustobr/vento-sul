// Locomotion shared by everybody on foot except the player: smooth speed, stairs, sliding along walls and feeling the way around obstacles.
import { approach, clamp, wrapPi } from '../core/math.ts';
import type { Game } from '../game/game.ts';
import { LAYER, mask, type Vec } from '../physics/world.ts';
import type { Person } from './person.ts';

const SOLID = mask(0xffff, LAYER.world | LAYER.car | LAYER.prop | LAYER.loose), TRY = [0, 0.55, -0.55, 1.1, -1.1, 1.7, -1.7, 2.6, -2.6];
/** Poses that rest on a piece of furniture. */
const ASSENTO = new Set(['sentado', 'toca', 'deitado']);
export class Legs {
  g: Game; p: Person; wx = 0; wz = 0; private side = 0; private sideT = 0; private feelT = 0; private head = 0; stuck = 0; private fy = 0; private floorT = 0; swim = false; /** turning speed */ turn = 6; private vy = 0; private ly = NaN; free = true; /** the side on which something narrow is being passed */ private rodeio = 1;
  constructor(g: Game, p: Person) { this.g = g; this.p = p; this.floorT = g.rnd() * 0.2; this.fy = p.p.y; }
  stop() { this.wx = this.wz = 0; }
  /** Straight-line wish, metres per second. */
  go(vx: number, vz: number) { this.wx = vx; this.wz = vz; }
  /** Walks towards a point, going around things in between. Returns the distance left. */
  toward(x: number, z: number, speed: number, dt: number, stop = 0.4): number {
    const p = this.p.p, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < stop) { this.stop(); return d; } const yaw = Math.atan2(dx, dz); this.sideT -= dt; if ((this.feelT -= dt) <= 0) {
      this.feelT = 0.14 + this.g.rnd() * 0.06; const len = Math.min(d, 1.3 + speed * 0.42); let best = 0, bs = -1e9; for (const a of TRY) { const h = yaw + a, sx = Math.sin(h), sz = Math.cos(h), r = this.g.phys.ray(p.x, p.y + 0.55, p.z, sx, 0, sz, len, SOLID), clear = r && Math.abs(r.ny) < 0.6 ? r.t : len; let s = Math.cos(a) * 1.5 + (clear / len) * 2.2; if (this.sideT > 0 && a && Math.sign(a) === this.side) s += 0.8; if (clear < 0.45) s -= 4; if (s > bs) { bs = s; best = a; } if (a === 0 && clear >= len) break; } if (best) { this.side = Math.sign(best); this.sideT = 1.6; } this.head = best;
    }
    const h = yaw + this.head, s = Math.min(speed, 0.8 + d * 2.2); this.wx = Math.sin(h) * s; this.wz = Math.cos(h) * s; return d;
  }
  private corre = false; private lado = 1; private ladoT = 0;
  /** Keeps somebody company at their own pace: walks when they walk, runs when they run, and hurries only when left far behind. `junto` walks at their side. */
  segue(q: Person, dt: number, gap: number, junto = false): number {
    const p = this.p.p, d = between(q.p, p), vl = q.auto || q.down ? 0 : Math.hypot(q.v.x, q.v.z); if (vl > 2.7 || d > 13) this.corre = true; else if (d < 5 && vl < 2.4) this.corre = false; this.ladoT -= dt;
    // A swimmer leaves room for both people's arm strokes and a clear
    // view behind the leader, including when treading water at rest.
    if (this.swim && d < 7 && this.g.par?.p === this.p && this.g.player.me === q &&
        this.g.player.walker.mode === 'agua' && !this.g.player.walker.dive) {
      const fx = vl > .5 ? q.v.x / vl : Math.sin(q.yaw);
      const fz = vl > .5 ? q.v.z / vl : Math.cos(q.yaw);
      const pool = this.g.sea.tanque(q.p.x, q.p.y, q.p.z);
      const espaco = pool ? 1.79 : 2.08;
      const dx = q.p.x + fx * (vl * .3 - .32), dz = q.p.z + fz * (vl * .3 - .32);
      if (this.ladoT <= 0) {
        this.ladoT = .42;
        const livre = (s: number) => {
          const x = dx + fz * s * espaco, z = dz - fx * s * espaco;
          if (pool ? this.g.sea.tanque(x, q.p.y, z) !== pool :
              !this.g.sea.isWater(x, z) || this.g.phys.floor(x, z, q.p.y + 2.3) > q.p.y + .16) return false;
          return !this.g.phys.ray(q.p.x, q.p.y + 1.25, q.p.z, fz * s, 0, -fx * s, espaco + .3, SOLID);
        };
        const offset = (p.x - q.p.x) * fz - (p.z - q.p.z) * fx;
        const s = Math.abs(offset) > .45 ? Math.sign(offset) : this.lado || 1;
        this.lado = livre(s) ? s : livre(-s) ? -s : 0;
      }
      if (this.lado) {
        this.toward(dx + fz * espaco * this.lado, dz - fx * espaco * this.lado, clamp(vl + 1.24, 1.45, 3.85), dt, .26);
        return d;
      }
    }
    if (junto && !this.corre && vl > 0.45 && d < 4.5) { // side by side, half a step behind
      const fx = q.v.x / vl, fz = q.v.z / vl, at = (s: number) => [q.p.x + fz * s * 0.95 - fx * 0.2, q.p.z - fx * s * 0.95 - fz * 0.2]; if (this.ladoT <= 0) { this.ladoT = 0.5; const now = (p.x - q.p.x) * fz - (p.z - q.p.z) * fx, s = Math.abs(now) > 0.35 ? Math.sign(now) : this.lado, free = (k: number) => !this.g.phys.ray(q.p.x, q.p.y + 0.6, q.p.z, fz * k, 0, -fx * k, 1.3, SOLID); this.lado = free(s) ? s : free(-s) ? -s : 0; }
      if (this.lado) { const [tx, tz] = at(this.lado), ex = tx - p.x, ez = tz - p.z, l = Math.hypot(ex, ez), k = Math.min(1, 1.1 / (l || 1)); let wx = q.v.x + ex * k * 1.1, wz = q.v.z + ez * k * 1.1; const w = Math.hypot(wx, wz), top = 2.12; if (w > top) { wx *= top / w; wz *= top / w; } const n = Math.hypot(wx, wz); if (n < 0.2) { this.stop(); return d; } if (!this.g.phys.ray(p.x, p.y + 0.55, p.z, wx / n, 0, wz / n, 0.8, SOLID)) { this.go(wx, wz); return d; } }
    }
    if (d < gap) { this.stop(); return d; } this.toward(q.p.x, q.p.z, this.corre ? clamp(vl * 0.96 + (d - gap) * 0.7, 2.9, 7.3) : clamp(vl * 0.95 + (d - gap) * 0.6, 1.1, 2.1), dt, gap * 0.75); return d;
  }
  /** Dead against something: on which side of it is the way open? 0 when it is wide. */
  private abertura(dx: number, dz: number): number { const p = this.p.p; for (const s of [this.rodeio, -this.rodeio]) if (!this.g.phys.ray(p.x + dz * s * 0.5, p.y + 0.5, p.z - dx * s * 0.5, dx, 0, dz, 0.95, SOLID)) return s; return 0; }
  /** Runs away from a point. */
  flee(x: number, z: number, speed: number, dt: number) { const p = this.p.p, a = Math.atan2(p.x - x, p.z - z); this.toward(p.x + Math.sin(a) * 9, p.z + Math.cos(a) * 9, speed, dt, 0); }
  step(dt: number) {
    const q = this.p, p = q.p, v = q.v, g = this.g; if (q.down || q.auto || q.riseT > 0.25) { v.x = v.z = 0; this.stuck = 0; this.ly = NaN; return; } if (q.andar !== null && ASSENTO.has(q.an.loop)) { /* the chair is under them, not the seat of it */ v.x = v.z = 0; this.vy = 0; this.fy = this.ly = p.y = q.andar; return; } if (!(Math.abs(p.y - this.ly) < 0.6)) { /* put somewhere else in the meantime: the old idea of where the ground is no longer counts */ this.fy = q.andar ?? g.phys.floor(p.x, p.z, Math.max(p.y + 1.2, g.ter.y(p.x, p.z) + 0.4)); this.vy = 0; if (p.y < this.fy - 1.5) p.y = this.fy; } const a = Math.min(1, dt * 7); v.x += (this.wx - v.x) * a; v.z += (this.wz - v.z) * a; const sp = Math.hypot(v.x, v.z), near = q.dist < 45; if (sp < 0.02) { v.x = v.z = 0; }
    if (sp > 0.25 && this.free) q.face(Math.atan2(v.x, v.z), dt, this.turn);
    if (sp > 0.05) {
      let mx = v.x * dt, mz = v.z * dt, preso = false; const l = Math.hypot(mx, mz); if (near || sp > 2.5) { const r = g.phys.ray(p.x, p.y + 0.5, p.z, mx / l, 0, mz / l, l + 0.3, SOLID); if (r && Math.abs(r.ny) < 0.65) { const n = Math.hypot(r.nx, r.nz) || 1, nx = r.nx / n, nz = r.nz / n, k = mx * nx + mz * nz, gap = 0.3 - r.t; if (k < 0) { const dx = mx / l, dz = mz / l; mx -= nx * k; mz -= nz * k; /* a post, a tree, a person with a cart: one steps aside instead of walking on the spot */ if (sp > 0.4 && Math.hypot(mx, mz) < l * 0.5) { const s = this.abertura(dx, dz); if (s) { this.rodeio = s; mx = dz * s * l * 0.85; mz = -dx * s * l * 0.85; } } } if (gap > 0) { mx += nx * Math.min(gap, dt * 3); mz += nz * Math.min(gap, dt * 3); } } }
      const nx = p.x + mx, nz = p.z + mz; let ok = true; if (near) { const f = g.phys.floor(nx, nz, p.y + 1.15); if (f > p.y + 0.62 || (f < p.y - 1.6 && !this.swim)) ok = false; else this.fy = f; } preso = sp > 0.6 && Math.hypot(mx, mz) < l * 0.25; if (ok) { p.x = nx; p.z = nz; if (!preso) this.stuck = Math.max(0, this.stuck - dt); } else { this.stuck += dt; v.x *= 0.2; v.z *= 0.2; this.head = -this.head || 1.2; this.feelT = 0; }
      if (preso) this.stuck += dt;
    }
    this.floorT -= dt; if (this.floorT <= 0 && (sp > 0.05 || near)) { this.floorT = near ? 0.05 : 0.25; if (!near) this.fy = q.andar ?? g.lay.ground(p.x, p.z); else if (sp <= 0.05) { const f = g.phys.floor(p.x, p.z, p.y + 0.9); if (f < p.y + 0.5) this.fy = f; } }
    // water: swim at the surface
    const tq = g.sea.tanque(p.x, p.y, p.z); if (tq || (this.fy < -0.9 && g.sea.isWater(p.x, p.z))) { const h = tq ? tq.y : g.sea.height(p.x, p.z); if (h - this.fy > (tq ? 1.2 : 1.35)) { this.swim = true; q.an.body = 'nado'; p.y += (h - 1.42 - p.y) * Math.min(1, dt * 5); this.vy = 0; this.ly = p.y; return; } } if (this.swim) { this.swim = false; q.an.body = 'pe'; }
    if (p.y > this.fy + 0.35) { this.vy -= 12 * dt; p.y = Math.max(this.fy, p.y + this.vy * dt); if (this.vy < -9) q.fall(v.x, this.vy, v.z, 1); } else { this.vy = 0; p.y = approach(p.y, this.fy, dt * (1.2 + sp * 1.4 + Math.abs(this.fy - p.y) * 9)); } this.ly = p.y;
  }
}
export const between = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z);
export { clamp, wrapPi };
