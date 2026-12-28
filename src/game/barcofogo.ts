// The fire boat of Estância: a boat of paper and bamboo hung from a wire. Lit swords of gunpowder push it to the far post, a second pair brings it back.
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { hypot, lerp } from '../core/math.ts';
import type { Txt } from '../core/i18n.ts';
import type { Game } from './game.ts';

export interface Fio { /** both ends of the wire, the boat waits at the first one */ a: [number, number, number]; b: [number, number, number]; /** how far the wire hangs down in the middle */ flecha: number; modelo: string; /** where it is lit */ pavio: string; /** seconds until the next boat hangs ready */ volta: number }
const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), P0 = new Vector3(), S = new Vector3(1, 1, 1);
const VAI: Txt = ['Lá vai o barco de fogo!', 'There goes the fire boat!', '¡Allá va el barco de fuego!'], VOLTOU: Txt = ['Foi e voltou!', 'There and back!', '¡Fue y volvió!'];
/** Speed along the wire, m/s, and how hard the swords push. */
const V = 12.5, EMPURRA = 7.5;
export class BarcoDeFogo {
  g: Game; F: Fio; fase: 'pronto' | 'pavio' | 'vai' | 'vira' | 'volta' | 'frio' = 'pronto'; t = 0; /** metres from the first post */ s = 0; v = 0; h = -1; len: number; private yaw: number; private chia = 0; private fumo = 0; private luz = 0; private bal = 0; /** by night the makers light one now and then without being asked */ private folga = 14; private meu = false;
  constructor(g: Game, F: Fio) { this.g = g; this.F = F; this.len = hypot(F.b[0] - F.a[0], F.b[2] - F.a[2]); this.yaw = Math.atan2(F.b[0] - F.a[0], F.b[2] - F.a[2]); }
  offer(): { name: Txt; use: () => void; alt: null } | null {
    const g = this.g, P = g.player, K = g.lay.spots[this.F.pavio]; if (this.fase !== 'pronto' || !K || hypot(P.x - K.x, P.z - K.z) > 3 || Math.abs(P.y - K.y) > 1.6 || P.auto || P.me.down || !P.control || P.locked || g.dir?.run || g.police?.level) return null;
    return { name: ['Acender o barco de fogo', 'Light the fire boat', 'Encender el barco de fuego'], use: () => { P.me.an.play('porta'); this.acende(true); }, alt: null };
  }
  acende(meu = false) { if (this.fase !== 'pronto') return; this.fase = 'pavio'; this.t = 2.2; this.meu = meu; const [x, y, z] = this.F.a; this.g.audio?.at('faisca', x, y, z, 0.7, 1.3, 60); }
  /** Point of the wire, `s` metres from the first post. */
  em(s: number): [number, number, number] { const t = s / this.len, { a, b, flecha } = this.F; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - flecha * 4 * t * (1 - t), lerp(a[2], b[2], t)]; }
  private povo() { const g = this.g, [x, , z] = this.em(this.len / 2); for (const p of g.people) if (!p.auto && !p.down && p !== g.player.me && hypot(p.p.x - x, p.p.z - z) < 60) g.combat.after(0.2 + g.rnd() * 1.4, () => { if (!p.gone && !p.down) p.an.play('festeja'); }); }
  /** Swords of gunpowder on both sides: a jet of golden sparks, smoke, light that flickers. `d`: where the sparks fly to along the wire. */
  private queima(dt: number, x: number, y: number, z: number, d: number, k: number) {
    const g = this.g, a = Math.sin(this.yaw), b = Math.cos(this.yaw), n = Math.max(1, Math.round(5 * k * Math.min(2, dt * 60))); for (const l of [-1, 1]) g.fx.jato(x + b * 0.33 * l + a * d * 0.48, y - (d > 0 ? 0.52 : 0.64), z - a * 0.33 * l + b * d * 0.48, a * d + b * l * 0.12, 0.05, b * d - a * l * 0.12, n, 10.5);
    if ((this.fumo -= dt) < 0) { this.fumo = 0.05; g.fx.puff(x + a * d * 0.9, y - 0.4, z + b * d * 0.9, 1, 0.8, [0.86, 0.84, 0.8], 0.26, 0.5, 2.6, 0.8); } if ((this.luz -= dt) < 0) { this.luz = 0.07; g.fx.flash(x, y - 0.7, z, 30, 46 + 22 * g.rnd(), 27 + 9 * g.rnd(), 9, 0.11); }
    if ((this.chia -= dt) < 0) { this.chia = 0.2 + g.rnd() * 0.12; g.audio?.at('faisca', x, y, z, 0.8 * k, 0.8 + 0.5 * g.rnd(), 130); }
  }
  update(dt: number) {
    const g = this.g, F = this.F, c = g.cam.pos, m = this.em(this.len / 2), longe = hypot(c.x - m[0], c.z - m[2]) > 420; if (longe) { if (this.h >= 0) { g.props.free(this.h); this.h = -1; } this.fase = 'pronto'; this.s = this.v = 0; return; }
    if (this.h < 0) this.h = g.props.alloc(F.modelo, 0xffffff, 0xffffff, 420); const P = g.player, noite = g.env.time > 18.2 || g.env.time < 4;
    if (this.fase === 'pronto' && noite && g.env.rain < 0.3 && hypot(P.x - m[0], P.z - m[2]) < 130 && !g.dir?.run && (this.folga -= dt) < 0) this.acende();
    let d = 0, k = 0;
    if (this.fase === 'pavio') { const [x, y, z] = this.em(0); this.t -= dt; if (g.rnd() < dt * 40) g.fx.sparks(x, y - 0.5, z, 2, 1.6); if (this.t <= 0) { this.fase = 'vai'; this.v = 0.6; g.audio?.at('foguete', x, y, z, 1, 0.72, 260); if (this.meu) g.hud?.toast(VAI, ['Olha pra cima!', 'Look up!', '¡Mira hacia arriba!'], 'lugar'); this.povo(); } }
    else if (this.fase === 'vai' || this.fase === 'volta') {
      const w = this.fase === 'vai' ? 1 : -1, resta = w > 0 ? this.len - 1.6 - this.s : this.s; this.v += (resta < 7 ? Math.max(-14, -(this.v * this.v) / (2 * Math.max(0.35, resta)) + 0.4) : EMPURRA) * dt; this.v = Math.max(0.8, Math.min(V, this.v)); this.s += w * this.v * dt; d = -w; k = 1;
      if (resta <= 0.12) { this.s = w > 0 ? this.len - 1.6 : 0; this.v = 0; const [x, y, z] = this.em(this.s); if (w > 0) { this.fase = 'vira'; this.t = 0.9; } else { this.fase = 'frio'; this.t = F.volta; g.fx.sparks(x, y - 0.5, z, 60, 9); g.audio?.at('bombinha', x, y, z, 1, 0.9, 160); g.audio?.at('aplauso', m[0], m[1] - 3, m[2], 0.8, 1, 90); if (this.meu) { g.hud?.toast(VOLTOU, ['A praça inteira bate palma.', 'The whole square claps.', 'Toda la plaza aplaude.'], 'lugar'); g.audio?.at('aeee', m[0], m[1] - 3, m[2], 0.8, 1, 80); } this.povo(); this.folga = 40 + g.rnd() * 50; this.meu = false; } }
    } else if (this.fase === 'vira') { this.t -= dt; k = 0.35; d = 1; if (this.t <= 0) { this.fase = 'volta'; this.v = 0.6; const [x, y, z] = this.em(this.s); g.audio?.at('foguete', x, y, z, 1, 0.8, 260); } }
    else if (this.fase === 'frio' && (this.t -= dt) < 0) this.fase = 'pronto';
    const [x, y, z] = this.em(this.s); if (d) this.queima(dt, x, y, z, d, k); this.bal += dt * (2.1 + this.v * 0.4); const roda = Math.sin(this.bal * 2.7) * (0.025 + this.v * 0.009), cabeceia = (this.fase === 'vai' ? -1 : 1) * Math.min(0.16, this.v * 0.012) + Math.sin(this.bal * 1.9) * 0.02;
    if (this.h >= 0) g.props.put(this.h, M.compose(P0.set(x, y, z), Q.setFromEuler(E.set(cabeceia, this.yaw, roda, 'YXZ')), S));
  }
}
