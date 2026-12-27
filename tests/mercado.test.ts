import { describe, expect, it } from 'vitest';
import { newGame, run } from './headless.ts';
import { Director } from '../src/game/director.ts';
import { fresh } from '../src/core/save.ts';
import { ANIVERSARIO } from '../src/game/mercado.ts';
import type { Game } from '../src/game/game.ts';

const loja = async (u: number, v: number): Promise<Game> => { const g = await newGame({}, 30, 'guanabela'), M = g.mercado!, [x, z] = M.mundo(u, v); g.spawnPlayer('teo', x, M.L.y, z, 0); const D = (g.dir = new Director(g)); D.load(fresh()); g.player.warp(x, M.L.y + 0.03, z, 0); run(g, 1.5); return g; };
describe('supermercado', () => {
  it('has clerks at the tills, and shoppers who fill a trolley, pay and go home', async () => {
    const g = await loja(0, -12), M = g.mercado!; run(g, 6); expect(M.gente.length).toBeGreaterThan(4); const p = g.people.filter((q) => q.name === 'caixa' || q.name === 'locutor'); expect(p.length).toBe(7);
    // nobody walks through shelves, tills or counters
    const S = [[-9, 2.9, 0.5, 5.5], [-4.2, 2.9, 0.5, 5.5], [0.6, 2.9, 0.5, 5.5], [5.4, 2.9, 0.5, 5.5], [10.2, 2.9, 0.5, 5.5], [-5.7, 12.6, 6.7, 0.5], [8.3, 12.7, 4.7, 0.5], ...Array.from({ length: 7 }, (_, i) => [-8.6 + 3.3 * i, -8.45, 0.42, 1.85])]; let pagou = 0, saiu = 0; const antes = new Set(M.gente.map((q) => q.p));
    for (let t = 0; t < 150; t += 0.5) { run(g, 0.5); for (const q of M.gente) { expect(S.some(([a, b, w, d]) => Math.abs(q.u - a) < w && Math.abs(q.v - b) < d), `${q.u.toFixed(1)}, ${q.v.toFixed(1)}`).toBe(false); if (q.k >= 0 && q.t > 0) pagou++; } } for (const q of antes) if (!M.gente.some((e) => e.p === q)) saiu++; expect(pagou).toBeGreaterThan(5); expect(saiu).toBeGreaterThan(0);
  }, 120000);
  it('lends a trolley that rolls on when it is let go', async () => {
    const g = await loja(-22.6, -12.4), P = g.player, M = g.mercado!, o = M.offer(); expect(o?.name[0]).toBe('Pegar um carrinho'); o!.use(); run(g, 0.4); expect(P.me.an.hold).toBe('carrinho'); expect(P.me.item).toBe('carr_gb'); const n = g.debris.pieces.length; expect(M.offer()?.name[0]).toBe('Soltar o carrinho'); M.offer()!.use(); run(g, 0.4); expect(P.me.an.hold).toBe(''); expect(g.debris.pieces.length).toBe(n + 1); expect(M.offer()?.name[0]).toBe('Pegar um carrinho');
  }, 120000);
  it('holds the birthday race: six offers, the till, a prize and a record', async () => {
    const g = await loja(-19, -20.4), P = g.player, M = g.mercado!, D = g.dir!, antes = P.money; expect(M.offer()?.name[0]).toBe('Entrar na fila do Aniversário'); M.offer()!.use(); let t = 0, max = 0; const L = M.L;
    while (D.run && t < 90) { const k = D.run.marks[0]; if (k && P.control) { const q = k.at(); P.warp(q.x, L.y + 0.03, q.z, 0); } run(g, 0.25); t += 0.25; max = Math.max(max, M.gente.length); expect(D.run?.failed ?? null).toBeNull(); }
    expect(D.run).toBeNull(); expect(max).toBeGreaterThan(5); expect(P.money).toBeGreaterThan(antes); expect(D.save.races.aniversario).toBeGreaterThan(0); expect(P.carrinho).toBe(''); expect(M.festa).toBeNull();
  }, 120000);
});
