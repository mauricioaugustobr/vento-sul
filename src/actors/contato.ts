// The player uses Rapier, pedestrians and actors use Legs. Resolve both in
// the same space after the two controllers move, before skinning the crowd.
import type { Game } from '../game/game.ts';
import type { Vec } from '../physics/world.ts';
import { LAYER, mask } from '../physics/world.ts';
import type { Person } from './person.ts';

const DIST = 0.62, WALL = mask(LAYER.body, LAYER.world | LAYER.car | LAYER.guarda);
const seated = new Set(['sentado', 'toca', 'deitado', 'chao']);
export const aPe = (p: Person) => !p.hidden && !p.gone && !p.dead && !p.down && !p.auto && !p.boarding && p.slot >= 0;

interface Corpo {
  id: number; yaw: number; pos: Vec; vel: Vec;
  x: number; y: number; z: number; frame: number;
  anchored: boolean; height: number; player: boolean; touched: boolean;
}

export class Contatos {
  private slots: Corpo[] = [];
  private active: Corpo[] = [];

  /** Keep the full frame's travel, not just the last Rapier substep. */
  inicio(g: Game) {
    for (const p of g.people) {
      if (!aPe(p)) continue;
      const me = p === g.player.me, w = g.player.walker;
      const v = me ? w.p : p.p;
      const c = this.slots[p.slot] ??= {} as Corpo;
      c.id = p.n; c.x = v.x; c.y = v.y; c.z = v.z; c.player = me; c.frame = g.frame;
    }
  }

  resolver(g: Game, dt: number) {
    const list = this.active, w = g.player.walker;
    list.length = 0;
    for (const p of g.people) {
      if (!aPe(p)) continue;
      const me = p === g.player.me;
      if (me && (!w.enabled || w.mode === 'preso' || w.mode === 'escada' || w.mode === 'escalando')) continue;
      const v = me ? w.p : p.p, c = this.slots[p.slot] ??= {} as Corpo;
      // A warp, a new spawn or a change of player has no path through the city.
      if (c.frame !== g.frame || c.id !== p.n || c.player !== me || Math.abs(c.y - v.y) > 1.5 ||
          (v.x - c.x) ** 2 + (v.z - c.z) ** 2 > (dt * 11 + 0.12) ** 2) {
        c.x = v.x; c.z = v.z; c.y = v.y;
      }
      c.yaw = p.yaw; c.player = me; c.pos = v; c.vel = me ? w.v : p.v; c.touched = false;
      c.anchored = !me && (p.andar !== null || seated.has(p.an.loop) || p.an.body === 'degrau');
      c.height = p.an.loop === 'deitado' ? 0.44 : seated.has(p.an.loop) ? 1.14 : p.an.crouch > 0.6 ? 1.24 : 1.6;
      list.push(c);
    }
    // Revisit a short chain of contacts, e.g. three people in a doorway.
    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j];
          if (pass && !a.touched && !b.touched) continue;
          const dx = a.pos.x - b.pos.x;
          if (dx > DIST && a.x - b.x > DIST || dx < -DIST && a.x - b.x < -DIST) continue;
          const dz = a.pos.z - b.pos.z;
          if (dz > DIST && a.z - b.z > DIST || dz < -DIST && a.z - b.z < -DIST) continue;
          if (a.pos.y > b.pos.y + b.height || b.pos.y > a.pos.y + a.height || a.anchored && b.anchored) continue;
          if (this.par(g, a, b, dx, dz)) changed = true;
        }
      }
      if (!changed) break;
    }
    if (list.some(c => c.player && c.touched)) w.corrigirContato();
  }

  private par(g: Game, a: Corpo, b: Corpo, dx: number, dz: number) {
    const x = a.x - b.x, z = a.z - b.z, d2 = x*x + z*z;
    const vx = dx - x, vz = dz - z, vv = vx*vx + vz*vz, dot = x*vx + z*vz;
    let nx = x, nz = z;
    if (d2 >= DIST*DIST) {
      // First impact on the relative motion segment. An end-position test
      // alone lets two runners change sides completely on a slow frame.
      if (dot >= 0 || vv < 1e-12) return false;
      const disc = dot*dot - vv*(d2 - DIST*DIST);
      if (disc <= 0) return false;
      const t = (-dot - Math.sqrt(disc)) / vv;
      if (t >= 1) return false;
      nx += t * vx; nz += t * vz;
    } else if (dot >= 0) {
      // Already sharing space, e.g. just spawned. Prefer the way out.
      nx = dx; nz = dz;
    }
    const len = Math.hypot(nx, nz);
    if (len < 1e-6) { nx = Math.cos(a.yaw); nz = -Math.sin(a.yaw); }
    else { nx /= len; nz /= len; }
    const depth = DIST - dx*nx - dz*nz;
    if (depth < 1e-5) return false;
    const gap = Math.sqrt(d2);
    if (gap > .04 && g.phys.ray(b.x, Math.max(a.y, b.y) + .72, b.z, x/gap, 0, z/gap, gap, WALL)) return false;

    // Remove the part of each step aimed into the other body. Someone
    // standing still stays put. Preserve the tangent and all vertical motion.
    const va = a.anchored ? 0 : Math.max(0, (a.x-a.pos.x)*nx + (a.z-a.pos.z)*nz);
    const vb = b.anchored ? 0 : Math.max(0, (b.pos.x-b.x)*nx + (b.pos.z-b.z)*nz);
    const share = a.anchored ? 0 : b.anchored ? 1 : va+vb > 1e-6 ? va/(va+vb) : .5;
    const da = this.mover(g, a, nx, nz, depth*share);
    const db = this.mover(g, b, -nx, -nz, depth-da);
    const extra = depth-da-db;
    const retry = extra > 1e-5 ? this.mover(g, a, nx, nz, extra) : 0;
    return da+db+retry > 1e-6;
  }

  private mover(g: Game, c: Corpo, nx: number, nz: number, d: number) {
    if (d <= 1e-6 || c.anchored) return 0;
    const p = c.pos, v = c.vel;
    const x = p.x + nx*d, z = p.z + nz*d;
    // Never force a slide into a wall, through a vehicle or over a railing.
    const safe = g.player.walker.fits(x, p.y + .02, z);
    if (safe) { p.x = x; p.z = z; }
    else {
      // A diagonal slide did not fit. Give up this step instead of
      // displacing someone through the solid on their other side.
      const back = (c.x-p.x)*nx + (c.z-p.z)*nz;
      if (back < 1e-6) return 0;
      p.x = c.x; p.z = c.z; d = back;
    }
    const approach = v.x*nx + v.z*nz;
    if (approach < 0) {
      v.x -= nx*approach; v.z -= nz*approach;
      // Two walkers meeting exactly head-on have no tangent. Let the AI
      // try a step to its right next frame, through the normal wall checks.
      // The player's lateral movement always comes from their own controls.
      if (!c.player && approach < -.25 && Math.abs(v.z*nx - v.x*nz) < .08) {
        const side = Math.min(1.35, -approach * .8);
        v.x -= nz*side; v.z += nx*side;
      }
    }
    c.touched = true;
    return d;
  }
}
