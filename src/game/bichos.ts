// Animals of the place that move by themselves: for now the pink dolphins, which swim in small groups and leap now and then where somebody can see them.
import { Matrix4, Quaternion, Vector3, Euler } from 'three';
import { hypot, wrapPi } from '../core/math.ts';
import { CIDADE } from '../world/map.ts';
import type { Game } from './game.ts';

/** A group of animals: what, where, how far they roam, how many. */
export interface Bando { tipo: 'boto'; x: number; z: number; r: number; n: number }
interface Boto { b: Bando; h: number; x: number; z: number; yaw: number; v: number; s: number; /** seconds until the next leap; below zero: how long it has been in the air */ t: number; salto: { t: number; d: number; h: number } | null; fase: number; /** for the splashes */ fora: boolean }
const M = new Matrix4(), P = new Vector3(), Q = new Quaternion(), E = new Euler(), S = new Vector3(), VE = 520;

export class Bichos {
  g: Game; botos: Boto[] = [];
  constructor(g: Game) { this.g = g; for (const b of CIDADE.bichos ?? []) for (let i = 0; i < b.n; i++) { const a = g.rnd() * 6.283, d = Math.sqrt(g.rnd()) * b.r; this.botos.push({ b, h: -1, x: b.x + Math.cos(a) * d, z: b.z + Math.sin(a) * d, yaw: g.rnd() * 6.283, v: 1.6 + g.rnd(), s: 0.85 + g.rnd() * 0.3, t: 2 + g.rnd() * 9, salto: null, fase: g.rnd() * 6, fora: false }); } }
  update(dt: number) {
    const g = this.g, c = g.cam.pos; for (const q of this.botos) {
      const longe = hypot(q.b.x - c.x, q.b.z - c.z) > q.b.r + VE; if (longe) { if (q.h >= 0) { g.props.free(q.h); q.h = -1; } continue; } if (q.h < 0) q.h = g.props.alloc('boto_v', 0xffffff, 0xffffff, VE);
      // round and round within the group's water, a little closer together, never on to the bank
      const dx = q.b.x - q.x, dz = q.b.z - q.z, d = hypot(dx, dz); q.fase += dt * (0.5 + q.v * 0.2); let quer = Math.sin(q.fase * 0.7) * 0.5; if (d > q.b.r * 0.8) quer += wrapPi(Math.atan2(dx, dz) - q.yaw) * 0.9; if (!g.sea.isWater(q.x + Math.sin(q.yaw) * 9, q.z + Math.cos(q.yaw) * 9)) quer = 1.6; const J = q.salto, v = J ? 5.4 : q.v; if (!J) q.yaw = wrapPi(q.yaw + Math.max(-1.2, Math.min(1.2, quer)) * dt); q.x += Math.sin(q.yaw) * v * dt; q.z += Math.cos(q.yaw) * v * dt; const mar = g.sea.height(q.x, q.z);
      let y: number, pitch: number, roll = 0; if (J) { J.t += dt; const k = J.t / J.d; y = mar - 0.75 + (J.h + 0.75) * 4 * k * (1 - k); pitch = Math.atan2((J.h + 0.75) * 4 * (1 - 2 * k), J.d * 5.4) * 1.05; roll = Math.sin(k * 3.14) * 0.35 * (q.s > 1 ? 1 : -1); if (k >= 1) { q.salto = null; q.t = 5 + g.rnd() * 14; } }
      else { /* between leaps it comes up to breathe: a back, a breath, gone */ const u = Math.sin(q.fase * 1.35); y = mar - 0.62 + Math.max(0, u) * 0.52; pitch = Math.cos(q.fase * 1.35) * 0.16; if ((q.t -= dt) < 0) q.salto = { t: 0, d: 1.25 + q.s * 0.35, h: 0.9 + g.rnd() * 1.1 }; }
      const fora = y > mar + 0.15; if (fora !== q.fora) { q.fora = fora; if (J && hypot(q.x - c.x, q.z - c.z) < 160) { g.fx.splash(q.x, mar + 0.05, q.z, fora ? 1.5 : 2.6, Math.sin(q.yaw) * 1.5, Math.cos(q.yaw) * 1.5); g.audio?.at('mergulho', q.x, mar, q.z, fora ? 0.25 : 0.5, 1.15, 70); } }
      if (q.h >= 0) { if (y < mar - 0.55) g.props.hide(q.h); else { M.compose(P.set(q.x, y, q.z), Q.setFromEuler(E.set(-pitch, q.yaw, roll, 'YXZ')), S.set(q.s, q.s, q.s)); g.props.put(q.h, M); } }
    }
  }
}
