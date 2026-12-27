import { describe, expect, it } from 'vitest';
import { Director } from '../src/game/director.ts';
import { Par } from '../src/game/par.ts';
import { fresh } from '../src/core/save.ts';
import { newGame, run } from './headless.ts';

describe('Ponta do Seixo', () => {
  it('dança a quadrilha inteira e vê o primeiro sol da América', async () => {
    const g = await newGame({}, 60, 'pontadoseixo'), L = g.lay, S = L.spots.arraial, Q = g.quadrilha!; g.spawnPlayer('teo', S.x, S.y, S.z, S.r); g.dir = new Director(g); const v = fresh(); v.cidade = 'pontadoseixo'; v.x = S.x; v.y = S.y; v.z = S.z; g.dir.load(v); g.par ??= new Par(g, 'nando', S.x + 1, S.y, S.z, 0); run(g, 2);
    expect(Q.roda.length / 2, 'pares na roda').toBeGreaterThanOrEqual(4); expect(Q.offer()?.name[0]).toBe('Entrar na quadrilha'); Q.offer()!.use(); run(g, 0.6); expect(Q.dentro).toBe(true); const passos = new Set<number>(), t0 = g.time; let longe = 0;
    while (Q.dentro && g.time - t0 < 120) { run(g, 0.2); passos.add(Q.k); for (const q of Q.roda) longe = Math.max(longe, Math.hypot(q.x - Q.A.x, q.z - Q.A.z)); } expect(Q.dentro, 'a quadrilha termina').toBe(false); expect(passos.size, 'todos os passos do marcador').toBeGreaterThanOrEqual(12); expect(longe, 'ninguém sai de baixo da pirâmide').toBeLessThan(12); expect(g.player.locked).toBe(false); expect(g.player.walker.mode).toBe('chao');
    const s = L.spots.aurora, A = g.aurora!; g.player.warp(s.x, s.y + 0.1, s.z, s.r); run(g, 1); g.env.setTime(14); expect(A.offer()?.name[0]).toBe('Esperar o sol nascer'); A.offer()!.use(); run(g, 1.5); expect(g.env.time, 'ainda de noite').toBeLessThan(5.2); run(g, 21); expect(g.env.time, 'o sol já saiu').toBeGreaterThan(5.8); expect(g.env.time).toBeLessThan(6.6); expect(A.t).toBe(-1); expect(g.player.locked).toBe(false); expect(g.cam.montado).toBe(null);
  });
});
