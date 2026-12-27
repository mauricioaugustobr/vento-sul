// Two to dance: at a hall with a floor and a band the couple takes hold of each other and turns to the music until somebody walks away.
import { hypot } from '../core/math.ts';
import type { Txt } from '../core/i18n.ts';
import { CIDADE } from '../world/map.ts';
import type { Loop } from '../actors/motion.ts';
import type { Game } from './game.ts';

/** A floor to dance on: its spot, what the button says, how wide it is, how they dance. */
export interface Baile { em: string; nome: Txt; r: number; passo?: Loop; /** turns a second */ giro?: number }
/** From the middle of the couple to either of them. */
const MEIO = 0.31;
export class Dancas {
  g: Game; vou: { B: Baile; x: number; y: number; z: number; a: number; t: number; dois: boolean } | null = null;
  constructor(g: Game) { this.g = g; }
  offer(): { name: Txt; use: () => void; alt: null } | null {
    const g = this.g, P = g.player; if (this.vou) return this.vou.t > 1 ? { name: ['Parar de dançar', 'Stop dancing', 'Dejar de bailar'], use: () => this.para(), alt: null } : null; if (P.auto || P.me.down || !P.control || P.locked || P.walker.mode !== 'chao' || g.dir?.run || g.police?.level) return null;
    for (const B of CIDADE.bailes!) { const S = g.lay.spots[B.em]; if (S && hypot(P.x - S.x, P.z - S.z) < B.r && Math.abs(P.y - S.y) < 1.2) return { name: B.nome, use: () => this.comeca(B), alt: null }; } return null;
  }
  comeca(B: Baile) {
    const g = this.g, P = g.player, q = g.par, dois = !!q && !q.away && !q.p.down && !q.p.auto && !q.p.gone; g.hud?.fade(1, 0.25); P.locked = true;
    g.combat.after(0.3, () => { this.vou = { B, x: P.x, y: P.y, z: P.z, a: P.me.yaw, t: 0, dois }; const W = P.walker; W.enable(false); W.mode = 'preso'; P.me.an.crouch = 0; P.me.an.loop = B.passo ?? 'lambada'; if (dois) { q!.solta(); q!.stay = true; q!.p.an.crouch = 0; q!.p.an.loop = B.passo ?? 'lambada'; } g.hud?.fade(0, 0.5); g.hud?.toast(dois ? ['Dois pra lá, dois pra cá', 'Two to the left, two to the right', 'Dos para allá, dos para acá'] : ['Um pra lá, um pra cá', 'One step there, one step here', 'Un paso allá, un paso acá'], ['Ande para qualquer lado para parar.', 'Walk in any direction to stop.', 'Camina hacia cualquier lado para parar.'], 'lugar'); });
  }
  para() {
    const v = this.vou; if (!v) return; this.vou = null; const g = this.g, P = g.player, q = g.par; P.me.an.loop = ''; P.locked = false; P.warp(P.x, g.phys.floor(P.x, P.z, v.y + 1) + 0.03, P.z, P.me.yaw); if (q && v.dois) { q.stay = false; q.p.an.loop = ''; q.solta(); }
  }
  update(dt: number) {
    const v = this.vou; if (!v) return; const g = this.g, P = g.player, W = P.walker, m = g.input.move(); v.t += dt; if (P.me.down || g.police?.level || (v.t > 1 && Math.hypot(m.x, m.y) > 0.4)) { this.para(); return; }
    // a slow turn, a step to one side and to the other, a little closer on every other bar
    v.a += dt * 6.283 * (v.B.giro ?? 0.07); const s = Math.sin(v.t * 3.7), lx = Math.cos(v.a) * 0.16 * s, lz = -Math.sin(v.a) * 0.16 * s, r = v.dois ? MEIO + 0.025 * Math.sin(v.t * 1.85) : 0, poe = (k: 1 | -1) => ({ x: v.x + lx + Math.sin(v.a) * r * k, y: v.y, z: v.z + lz + Math.cos(v.a) * r * k, yaw: v.a + (k > 0 ? Math.PI : 0) }), A = poe(1); Object.assign(W.p, { x: A.x, y: A.y, z: A.z }); Object.assign(W.p0, W.p); W.yaw = A.yaw; P.me.yaw = A.yaw; W.mode = 'preso'; P.me.hp = Math.min(P.me.max, P.me.hp + dt * 2.5); if (g.cam.idle > 1.5) g.cam.yaw += dt * 0.16;
    const q = g.par?.p; if (v.dois && q && !q.gone && !q.down) { const b = poe(-1); q.p.x = b.x; q.p.y = b.y; q.p.z = b.z; q.yaw = b.yaw; q.andar = b.y; q.an.loop = v.B.passo ?? 'lambada'; }
  }
}
export const dancas = (g: Game): Dancas | null => (CIDADE.bailes ? new Dancas(g) : null);
