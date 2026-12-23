// Walks to food stalls, eats, and checks that the seller is there, the way is clear, the plate heals and the collection counts.
import { expect, it } from 'vitest';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { SABORES } from '../src/world/brasil.ts';
import { newGame, run } from './headless.ts';

export function stalls(from: number, to: number): void {
  let game: Promise<Game> | null = null; const list = SABORES.slice(from, to).map((q, i) => [q.uf, from + i] as const);
  it.each(list)('%s', async (_uf, i) => {
    const g = await (game ??= (async () => { const q = await newGame({}, 30); q.spawnPlayer('teo', 185, 13.3, 354, 0, {}); q.dir = new Director(q); q.player.money = 2000; return q; })()), d = g.dir as Director, P = g.player, s = g.lay.sabores[i], at = (a: number) => [s.x + Math.sin(s.r) * a, s.z + Math.cos(s.r) * a];
    const [x, z] = at(9), [tx, tz] = at(1.6); P.revive(x, g.phys.floor(x, z, s.y + 4) + 0.05, z, s.r + Math.PI); run(g, 1.2); expect(d.sabores.open(i)).toBe(true);
    P.control = false; P.script = { x: tx, z: tz, speed: 2.8 }; expect(run(g, 9, () => Math.hypot(P.x - tx, P.z - tz) < 0.8)).toBe(true); P.script = null; P.control = true; run(g, 0.2); expect(d.near?.name[0]).toMatch(/^Provar/);
    P.me.hp = 30; const money = P.money, n = d.save.sabores.length; d.near!.use(); run(g, 3); expect(P.me.hp).toBeGreaterThan(65); expect(P.money).not.toBe(money); expect(d.save.sabores).toHaveLength(n + 1);
  }, 60000);
}
