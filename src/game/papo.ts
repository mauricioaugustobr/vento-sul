// Small talk outside the missions: a few spoken lines one after the other, with subtitles and the recorded voices.
import { tr } from '../core/i18n.ts';
import type { Person } from '../actors/person.ts';
import { CAST } from '../story/cast.ts';
import type { Line } from '../story/run.ts';
import type { Game } from './game.ts';

export class Papo {
  g: Game; private queue: Line[] = []; private t = 0; private on = false; private who: Record<string, Person | null> = {};
  constructor(g: Game) { this.g = g; }
  private dito = new Map<string, number>();
  /** Whether something of this kind was already said in the last seconds; if not, it counts from now on. */
  falou(k: string, s = 150): boolean { const t = this.g.time; if (t - (this.dito.get(k) ?? -1e9) < s) return true; this.dito.set(k, t); return false; }
  get talking() { return this.on || this.queue.length > 0 || !!this.g.apagao?.linha; }
  /** Speaks the lines in order; `who` names the people of the conversation who are not the couple (null = a voice without a body). */
  say(l: Line[], who: Record<string, Person | null> = {}) { if (this.g.dir?.run) return; this.queue.push(...l); Object.assign(this.who, who); }
  hush() { if (!this.talking) return; this.queue.length = 0; this.on = false; this.t = 0; this.g.hud?.line(null); this.g.audio?.hush(); }
  private person(k: string): Person | null | undefined { const g = this.g, me = g.player.me; if (me.id === k) return me; if (g.par?.id === k) return g.par.p; const p = this.who[k]; return p === null ? null : p && !p.gone ? p : undefined; }
  update(dt: number) {
    const g = this.g; if (g.dir?.run) { this.queue.length = 0; this.on = false; return; } if (g.apagao?.linha) { this.queue.length = 0; this.on = false; this.t = 0; return; } if (this.t > 0) { this.t -= dt; return; } const l = this.queue.shift(); if (!l) { if (this.on) { this.on = false; g.hud?.line(null); } return; }
    const S = CAST[l[0]], s = tr([l[1], l[2], l[3]]), p = this.person(l[0]); if (p === undefined || p?.dead || p?.down) return; const t = Math.max(1.05 + s.length * 0.052, (g.audio?.dub.secs(l[0], l[1]) ?? 0) + 0.12); this.on = true; this.t = t + 0.14; p?.say(t - 0.15); g.hud?.line(S ? tr(S.name) : l[0], s, S?.col ?? '#fff', t, l[0]); g.audio?.speak(l[0], l[1], p, t);
  }
}
