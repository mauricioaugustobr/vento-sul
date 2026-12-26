// Plays the given missions or activities from the first to the last stage; every stage is failed once and tried again on the way.
import { expect, it } from 'vitest';
import { SIDES } from '../src/game/activities.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import type { Hero } from '../src/game/par.ts';
import { MISSIONS } from '../src/story/missions.ts';
import { play } from './bot.ts';
import { newGame } from './headless.ts';

export function story(ids: string[], hero: Hero | null = null): void {
  let game: Promise<Game> | null = null;
  it.each(ids)('%s', async (id) => {
    const g = await (game ??= newGame({}, 60)), i = MISSIONS.findIndex((m) => m.id === id), d = [...MISSIONS, ...SIDES].find((m) => m.id === id)!; if (!g.player) g.spawnPlayer('teo', 185, 13.3, 354, -1.83, {}); const D = (g.dir = new Director(g)), P = g.player; if (hero) D.couple(hero);
    D.save.done = (i < 0 ? MISSIONS : MISSIONS.slice(0, i)).map((m) => m.id); if (d.n >= 4 || i < 0) { P.give('taco'); P.give('pistola', 60); } if (d.n >= 8 && i >= 0) P.give('smg', 120); if (P.auto) P.leave(true);
    const q = D.spotOf(d); P.warp(q.x, g.phys.floor(q.x, q.z, q.y + 1.6) + 0.03, q.z, 0); g.par?.join(); const r = play(g, d, { retry: true, limit: 90 }); expect(r.why).toBe(''); expect(r.ok).toBe(true); P.control = true; if (hero) { expect(P.me.id).toBe(hero); expect(g.par!.p.gone).toBe(false); expect(g.fighters.filter((f) => f.p === g.par!.p).length).toBe(1); }
  }, 180000);
}
