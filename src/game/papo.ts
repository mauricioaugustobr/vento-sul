// Small talk outside the missions: a few spoken lines one after the other, with subtitles and the recorded voices.
import { tr } from '../core/i18n.ts';
import type { Person } from '../actors/person.ts';
import type { Fala } from '../actors/fala.ts';
import { CAST } from '../story/cast.ts';
import type { Line } from '../story/run.ts';
import type { Game } from './game.ts';

export class Papo {
  g: Game;
  private queue: { l: Line; speaker?: Person | null }[] = [];
  private t = 0; private on: Line | null = null;
  private atual: Fala | null = null;
  constructor(g: Game) { this.g = g; }
  private dito = new Map<string, number>();
  /** Whether something of this kind was already said in the last seconds; if not, it counts from now on. */
  falou(k: string, s = 150): boolean { const t = this.g.time; if (t - (this.dito.get(k) ?? -1e9) < s) return true; this.dito.set(k, t); return false; }
  get talking() { return !!this.on || this.queue.length > 0 || !!this.g.apagao?.linha; }
  /** Speaks the lines in order; `who` names the people of the conversation who are not the couple (null = a voice without a body). */
  say(lines: Line[], who: Record<string, Person | null> = {}) {
    if (this.g.dir?.run) return;
    // Remember the actual pedestrian, not a shared role that the next
    // conversation can overwrite while these lines are still queued.
    for (const l of lines) this.queue.push({ l, speaker: who[l[0]] });
  }
  hush() {
    if (!this.talking) return;
    this.atual?.parar(); this.atual = null;
    this.queue.length = 0; this.on = null; this.t = 0;
    this.g.hud?.line(null); this.g.audio?.hush();
  }
  private person(k: string, speaker?: Person | null): Person | null | undefined {
    const g = this.g, me = g.player.me;
    if (speaker !== undefined) return speaker?.gone ? undefined : speaker;
    if (me.id === k) return me;
    if (g.par?.id === k) return g.par.away ? null : g.par.p;
    return undefined;
  }
  update(dt: number) {
    const g = this.g;
    if (g.dir?.run || g.apagao?.linha) {
      this.atual?.parar(); this.atual = null;
      this.queue.length = 0; this.on = null; this.t = 0; return;
    }
    if (this.t > 0) { this.t -= dt; return; }
    if (this.on && g.audio?.dialoguePlaying(this.on[0], this.on[1])) return;
    const proxima = this.queue.shift();
    if (!proxima) {
      if (this.on) { this.on = null; this.atual = null; g.hud?.line(null); }
      return;
    }
    const { l, speaker } = proxima;
    const S = CAST[l[0]], s = tr([l[1], l[2], l[3]]), p = this.person(l[0], speaker);
    if (p === undefined || p?.dead || p?.down) return;
    const t = Math.max(1.05 + s.length * 0.052, (g.audio?.dub.secs(l[0], l[1]) ?? 0) + 0.12);
    this.on = l; this.t = t + 0.14;
    p?.say(t - 0.15, l[1]); this.atual = p?.fala ?? null;
    g.hud?.line(S ? tr(S.name) : l[0], s, S?.col ?? '#fff', t, l[0]);
    g.audio?.speak(l[0], l[1], p, t);
  }
}
