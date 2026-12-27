import { describe, expect, it } from 'vitest';
import { newGame, run } from './headless.ts';
import { Director } from '../src/game/director.ts';
import { fresh } from '../src/core/save.ts';
import { ANIVERSARIO, BELEZA } from '../src/game/desafios.ts';
import { cabe } from '../src/game/mercado.ts';
import { RELAMPAGO } from '../src/game/locutor.ts';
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
  /** Goes to whatever is marked, step by step, and pulls when there is something to pull. */
  const joga = (g: Game, ate: number, cada: (t: number) => void, ignora: (t: string) => boolean = () => false) => {
    const D = g.dir!, P = g.player, L = g.mercado!.L; let t = 0; while (D.run && t < ate) { const r = D.run; if (r.bars.length) { g.input.tap('interagir', true); run(g, 1 / 30); g.input.tap('interagir', false); run(g, 0.13); t += 0.16; continue; } const k = r.marks[r.marks.length - 1]; if (k && P.control && !r.film && !ignora(r.text ?? '')) { const q = k.at(), dx = q.x - P.x, dz = q.z - P.z, l = Math.hypot(dx, dz) || 1, e = Math.min(l, 1.2); P.warp(P.x + (dx / l) * e, L.y + 0.03, P.z + (dz / l) * e, 0); } run(g, 0.2); t += 0.2; cada(t); expect(r.failed).toBeNull(); }
  };
  it('holds the birthday: a crowd before the shutter, falls, a tug-of-war for the last pack, the till, a prize and a record', async () => {
    const g = await loja(-19, -20.4), P = g.player, M = g.mercado!, D = g.dir!, antes = P.money; expect(M.offer()?.name[0]).toBe('Entrar na fila do Aniversário'); M.offer()!.use(); let max = 0, chao = 0, puxou = 0, dentro = 0; run(g, 3); expect(D.run!.stage).toBe(1); expect(P.control).toBe(false); expect(g.peds!.paused).toBe(true); expect(M.gente.every((q) => q.v < -17)).toBe(true);
    /* somebody has the last pack in their arms */ let b = null as (typeof M.festa & object)[number] | null; for (let t = 0; t < 30 && !b; t += 0.25) { run(g, 0.25); chao += M.gente.filter((q) => q.p.down).length; b = (P.control && M.festa?.find((q) => q.dono && Math.hypot(q.dono.u - q.u, q.dono.v - q.v) < 0.8)) || null; } expect(b).not.toBeNull(); const [bx, bz] = M.mundo(b!.u + 1.2, b!.v); P.warp(bx, M.L.y + 0.03, bz, 0); run(g, 0.2); expect(D.run!.bars.length).toBe(1); expect(P.control).toBe(false);
    joga(g, 150, () => { max = Math.max(max, M.gente.length); chao += M.gente.filter((q) => q.p.down).length; puxou = Math.max(puxou, D.run?.bag.puxou ?? 0); for (const q of M.gente) if (!q.p.down && q.p.riseT <= 0 && !cabe(q.u, q.v, -0.05)) dentro++; });
    expect(D.run).toBeNull(); expect(max).toBeGreaterThan(11); expect(chao).toBeGreaterThan(0); expect(puxou).toBe(1); expect(dentro).toBe(0); expect(P.money).toBeGreaterThan(antes); expect(D.save.races.aniversario).toBeGreaterThan(0); expect(D.save.flags.brinde_aniversario).toBe(1); expect(P.carrinho).toBe(''); run(g, 0.5); expect(M.festa).toBeNull(); expect(g.peds!.paused).toBe(false); expect(P.me.an.conviva).toBeUndefined();
  }, 160000);
  it('finds the couple on the sofa: a commercial, a run to the shop, flash offers, and the traps are left alone', async () => {
    const g = await loja(-19, -20.4), P = g.player, M = g.mercado!, D = g.dir!, S = g.lay.spots.casa_sofa; D.couple('teo'); run(g, 0.5); D.start(BELEZA); let sentados = 0; joga(g, 4, () => { if (M.sofa && g.par!.p.an.loop === 'sentado' && P.me.an.loop === 'sentado' && Math.hypot(P.x - S.x, P.z - S.z) < 0.6 && Math.hypot(g.par!.p.p.x - P.x, g.par!.p.p.z - P.z) > 0.8) sentados++; }); expect(sentados).toBeGreaterThan(5);
    const furadas = RELAMPAGO.filter((o) => o.furada).map((o) => 'Oferta-relâmpago: ' + o.nome[0]), etapas = new Set<number>(); let pegadinha = 0; joga(g, 230, () => { if (D.run) etapas.add(D.run.stage); }, (t) => { const f = furadas.some((o) => t.startsWith(o)); if (f) pegadinha++; return f; });
    expect(D.run).toBeNull(); expect([...etapas]).toEqual([0, 1, 2]); expect(pegadinha).toBeGreaterThan(5); expect(M.sofa).toBe(false); expect(P.locked).toBe(false); expect(D.save.races.beleza).toBeGreaterThan(0); expect(D.save.flags.brinde_beleza).toBe(1); expect(P.carrinho).toBe('');
  }, 160000);
  it('starts the challenge that was chosen in the list of the cities, and by itself after a while', async () => {
    const g = await loja(-19, -24), D = g.dir!, f = D.save.flags; f.desafio = 2; run(g, 0.5); expect(D.run?.def).toBe(ANIVERSARIO); expect(f.desafio).toBeUndefined(); expect(g.mercado!.direto).toBe(false); D.quit(); run(g, 0.5); delete f.tv_aniversario; run(g, 60); expect(D.run).toBeNull(); run(g, 25); expect(D.run?.def).toBe(BELEZA); expect(f.tv_beleza).toBe(1);
  }, 120000);
  it('lets go of everything when a challenge is given up', async () => {
    const g = await loja(-19, -20.4), P = g.player, M = g.mercado!, D = g.dir!; D.couple('teo'); run(g, 0.4); D.start(BELEZA); run(g, 2); expect(M.sofa).toBe(true); expect(P.locked).toBe(true); D.quit(); run(g, 0.4); expect(M.sofa).toBe(false); expect(P.locked).toBe(false); expect(P.walker.enabled).toBe(true); expect(P.me.an.assento).toBeNull(); expect(g.par!.stay).toBe(false);
    M.direto = true; D.start(ANIVERSARIO); run(g, 3); D.quit(); run(g, 0.5); expect(M.festa).toBeNull(); expect(g.peds!.paused).toBe(false); expect(P.carrinho).toBe(''); expect(g.debris.pieces.filter((q) => q.n.startsWith('g_')).length).toBe(0);
  }, 120000);
});
