// A sounding rocket: whoever presses the red button hears the countdown, and then it leaves its rail on a column of fire.
import { hypot } from '../core/math.ts';
import type { Txt } from '../core/i18n.ts';
import type { Game } from './game.ts';

export interface Base { /** the foot of the rocket on its pad */ x: number; y: number; z: number; modelo: string; /** where the button is */ botao: string; /** seconds until the next one stands on the rail */ volta: number }
const CEU: Txt = ['Subiu!', 'We have lift-off!', '¡Despegó!'];
export class Lancamento {
  g: Game; B: Base; fase: 'pronto' | 'conta' | 'sobe' | 'vazia' = 'pronto'; t = 0; /** metres above the pad */ alto = 0; v = 0; h = -1; private falou = 99; private fumo = 0;
  constructor(g: Game, B: Base) { this.g = g; this.B = B; }
  offer(): { name: Txt; use: () => void; alt: null } | null {
    const g = this.g, P = g.player, S = g.lay.spots[this.B.botao]; if (this.fase !== 'pronto' || !S || hypot(P.x - S.x, P.z - S.z) > 3.2 || Math.abs(P.y - S.y) > 1.6 || P.auto || P.me.down || !P.control || P.locked || g.dir?.run || g.police?.level) return null;
    return { name: ['Apertar o botão vermelho', 'Press the red button', 'Apretar el botón rojo'], use: () => this.conta(), alt: null };
  }
  conta() { if (this.fase !== 'pronto') return; this.fase = 'conta'; this.t = 10; this.falou = 11; this.g.player.me.an.play('porta'); }
  private longe() { const c = this.g.cam.pos; return hypot(c.x - this.B.x, c.z - this.B.z); }
  update(dt: number) {
    const g = this.g, B = this.B, d = this.longe(); if (d > 1600) { if (this.h >= 0) { g.props.free(this.h); this.h = -1; } if (this.fase !== 'pronto') { this.fase = 'pronto'; this.alto = this.v = 0; } return; }
    if (this.h < 0) this.h = g.props.alloc(B.modelo, 0xffffff, 0xffffff, 1600);
    if (this.fase === 'conta') {
      this.t -= dt; const n = Math.ceil(this.t); if (n !== this.falou && n > 0) { this.falou = n; g.hud?.toast(String(n), n === 10 ? ['Contagem regressiva', 'Countdown', 'Cuenta regresiva'] : n === 3 ? ['Ignição', 'Ignition', 'Ignición'] : '', 'lugar'); g.audio?.ui('contagem'); }
      if (this.t < 3 && (this.fumo -= dt) < 0) { this.fumo = 0.12; g.fx.puff(B.x, B.y + 0.4, B.z, 2, 1.6, [0.95, 0.96, 0.97], 0.4, 0.7, 2.6, 5); }
      if (this.t <= 0) { this.fase = 'sobe'; this.t = 0; this.v = 0; this.alto = 0; g.audio?.ui('largada'); g.audio?.at('explosao', B.x, B.y + 2, B.z, 1, 0.7, 900); g.audio?.at('trovao', B.x, B.y + 4, B.z, 1, 0.8, 1400); g.fx.flash(B.x, B.y + 3, B.z, 90, 120, 74, 30, 1.6); g.hud?.toast(CEU, ['Todo mundo olha para cima.', 'Everybody looks up.', 'Todo el mundo mira hacia arriba.'], 'lugar'); for (const p of g.people) if (!p.auto && !p.down && p !== g.player.me && hypot(p.p.x - B.x, p.p.z - B.z) < 260) g.combat.after(0.6 + g.rnd() * 1.6, () => { if (!p.gone && !p.down) p.an.play('festeja'); }); }
    } else if (this.fase === 'sobe') {
      this.t += dt; const a = Math.min(34, 7 + this.t * 9); this.v += a * dt; this.alto += this.v * dt; const y = B.y + this.alto;
      if ((this.fumo -= dt) < 0) { this.fumo = 0.02; const m = Math.min(4, 1 + ((this.v * 0.02) | 0)); for (let i = 0; i < m; i++) { const q = y - (this.v * 0.02 * i) / m; g.fx.puff(B.x, q - 1.2, B.z, 1, 2.6 + g.rnd() * 1.4, [0.93, 0.93, 0.94], 0.5, 0.3, 7, 1.4); g.fx.fire(B.x, q - 0.8 - g.rnd() * 3, B.z, 1.1); } if (this.t < 2.6) for (let i = 0; i < 3; i++) { const e = g.rnd() * 6.283; g.fx.puff(B.x + Math.cos(e) * 3, B.y + 0.6, B.z + Math.sin(e) * 3, 1, 3.4, [0.9, 0.88, 0.85], 0.5, 1.4, 5, 9); } g.fx.flash(B.x, y - 2, B.z, 60, 90, 52, 20, 0.08); }
      if (this.t > 0.7 && this.t < 9 && Math.floor(this.t / 1.1) !== Math.floor((this.t - dt) / 1.1)) g.audio?.at('trovao', B.x, y, B.z, 0.8, 0.75 + 0.1 * g.rnd(), 1500); if (this.alto > 1500) { this.fase = 'vazia'; this.t = B.volta; }
    } else if (this.fase === 'vazia') { if ((this.t -= dt) < 0) { this.fase = 'pronto'; this.alto = this.v = 0; } }
    if (this.h >= 0) { if (this.fase === 'vazia') g.props.hide(this.h); else g.props.set(this.h, B.x, B.y + this.alto, B.z, 0, 1); }
  }
}
