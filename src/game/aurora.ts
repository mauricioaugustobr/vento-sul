// The easternmost cliff of the continent: the couple sits down on the bench and the sun comes up over the sea in a quarter of a minute.
import { Vector3 } from 'three';
import { hypot } from '../core/math.ts';
import type { Assento } from '../actors/motion.ts';
import type { Txt } from '../core/i18n.ts';
import type { Game } from './game.ts';

/** The bench: its middle, height of the ground, the way it looks; the spot beside it where one asks for the sunrise. */
export interface Mirante { x: number; y: number; z: number; r: number; em: string }
const DURA = 17, DE = 4.72, ATE = 5.95, BANCO: Assento = { y: 0.46, z: 0.02, tras: 0.05 };
export class Aurora {
  g: Game; M: Mirante; t = -1; private dois = false;
  constructor(g: Game, M: Mirante) { this.g = g; this.M = M; }
  offer(): { name: Txt; use: () => void; alt: null } | null {
    const g = this.g, P = g.player, S = g.lay.spots[this.M.em]; if (this.t >= 0) return this.t > 2 ? { name: ['Levantar', 'Stand up', 'Levantarse'], use: () => this.fim(), alt: null } : null; if (!S || hypot(P.x - S.x, P.z - S.z) > 3.4 || Math.abs(P.y - S.y) > 1.4 || P.auto || P.me.down || !P.control || P.locked || P.walker.mode !== 'chao' || g.dir?.run || g.police?.level) return null;
    return { name: ['Esperar o sol nascer', 'Wait for the sunrise', 'Esperar el amanecer'], use: () => this.senta(), alt: null };
  }
  private poe(lado: number) { const M = this.M, c = Math.cos(M.r), s = Math.sin(M.r); return { x: M.x + c * lado * 0.36, y: M.y, z: M.z - s * lado * 0.36 }; }
  private senta() {
    const g = this.g, P = g.player, q = g.par; g.hud?.fade(1, 0.6); P.locked = true; g.combat.after(0.7, () => { const W = P.walker; W.enable(false); W.mode = 'preso'; P.me.an.crouch = 0; P.me.an.loop = 'sentado'; P.me.an.assento = BANCO; this.dois = !!q && !q.away && !q.p.down && !q.p.auto; if (this.dois) { q!.solta(); q!.stay = true; q!.p.an.loop = 'sentado'; q!.p.an.assento = BANCO; } this.t = 0; g.env.setTime(DE); g.env.set('limpo', true); g.hud?.fade(0, 1.4); });
  }
  fim() {
    if (this.t < 0) return; const g = this.g, P = g.player, q = g.par, S = g.lay.spots[this.M.em]; this.t = -1; g.cam.montado = null; P.me.an.loop = ''; P.me.an.assento = null; P.locked = false; P.warp(S.x, g.phys.floor(S.x, S.z, S.y + 1.2) + 0.03, S.z, this.M.r); if (q && this.dois) { q.stay = false; q.p.an.loop = ''; q.p.an.assento = null; q.solta(); }
  }
  update(dt: number) {
    if (this.t < 0) return; const g = this.g, P = g.player, M = this.M, a = this.poe(-1), b = this.poe(1), t0 = this.t; this.t += dt; if (P.me.down || g.police?.level) { this.fim(); return; }
    Object.assign(P.walker.p, a); Object.assign(P.walker.p0, a); P.walker.yaw = M.r; P.walker.mode = 'preso'; P.me.yaw = M.r; P.me.an.loop = 'sentado'; const q = g.par?.p; if (this.dois && q && !q.gone && !q.down) { q.p.x = b.x; q.p.y = b.y; q.p.z = b.z; q.yaw = M.r; q.andar = b.y; q.an.loop = 'sentado'; q.an.assento = BANCO; }
    const k = Math.min(1, this.t / DURA), e = k * k * (3 - 2 * k); g.env.setTime(DE + (ATE - DE) * e); const f = 3.4 + 1.2 * e, s = Math.sin(M.r), c = Math.cos(M.r), m = (g.cam.montado ??= { p: new Vector3(), d: new Vector3(0, 0, 1), u: new Vector3(0, 1, 0), fov: 52 }); m.p.set(M.x - s * f + c * 0.5, M.y + 1.62 + 0.25 * e, M.z - c * f - s * 0.5); m.d.set(s, -0.045 + 0.05 * e, c).normalize();
    if (t0 < 8.5 && this.t >= 8.5) g.hud?.toast(['Bom dia, América!', 'Good morning, America!', '¡Buenos días, América!'], ['O sol chegou aqui antes de chegar aos outros.', 'The sun came here before it came to the others.', 'El sol llegó aquí antes que a los demás.'], 'lugar'); if (this.t > DURA + 3) { P.me.hp = P.me.max; this.fim(); }
  }
}
