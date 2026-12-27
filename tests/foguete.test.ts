// Três Reis: the rides from the top of the dune end in the lagoon, the rocket counts down and leaves, the dromedaries keep to their round.
import { describe, expect, it } from 'vitest';
import { newGame, run } from './headless.ts';
import { Director } from '../src/game/director.ts';
import { Toboagua } from '../src/game/brinquedos.ts';
import { fresh } from '../src/core/save.ts';

describe('dunes and rocket', () => {
  it('board and rope both end in the lagoon, clear of the sand, and the rocket goes up once', async () => {
    const g = await newGame({}, 60, 'tresreis'), L = g.lay, S = L.spots.esquibunda; g.spawnPlayer('teo', S.x, S.y, S.z, S.r); g.dir = new Director(g); const s = fresh(); s.cidade = 'tresreis'; s.x = S.x; s.y = S.y; s.z = S.z; s.money = 300; g.dir.load(s); run(g, 1); const P = g.player;
    for (const [i, em, folga] of [[0, 'esquibunda', 0], [1, 'aerobunda', 2.6]] as const) {
      const W = g.brinquedos!.l[i] as Toboagua, q = L.spots[em]; for (const p of W.L.pista.p) expect(W.L.y + p[1] - Math.max(0, g.ter.y(W.L.x + p[0], W.L.z + p[2]))).toBeGreaterThan(folga); P.warp(q.x, q.y + 0.1, q.z, q.r); run(g, 0.8); expect(Math.abs(P.y - q.y)).toBeLessThan(0.3); W.offer()!.use(); run(g, 1.4); let k = 0; while (W.vou && k++ < 160) run(g, 0.25); run(g, 1.5); expect(k).toBeLessThan(130); expect(P.me.down).toBe(false); expect(P.locked).toBe(false); expect(P.walker.mode).toBe('agua');
    }
    const b = L.spots.botao, F = g.foguete!; P.warp(b.x, b.y + 0.1, b.z, b.r); run(g, 0.6); F.offer()!.use(); run(g, 3); expect(F.fase).toBe('conta'); expect(F.offer()).toBeNull(); run(g, 8.5); expect(F.fase).toBe('sobe'); expect(F.alto).toBeGreaterThan(2); run(g, 12); expect(F.fase).toBe('vazia'); expect(P.me.down).toBe(false); expect([...g.props.faltou]).toEqual([]);
  }, 120000);
});
