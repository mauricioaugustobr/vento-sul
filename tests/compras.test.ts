// Shopping by telephone with the money of the game: what is paid for comes to the couple, is given once, and is never lost.
import { beforeAll, describe, expect, it } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import { BALCAO, noBalcao, nomeCompra } from '../src/game/compras.ts';
import { portaDe, type Porta } from '../src/game/entregas.ts';
import type { Game } from '../src/game/game.ts';
import { newGame, run } from './headless.ts';

let g: Game, D: Director; const C = () => D.compras, flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
/** On the pavement of a quiet street. */
function calcada() { const Q = g.lay.inst.filter((i) => i.n.startsWith('cas_')).map((i) => portaDe(i, g.lay, g.net)).filter(Boolean) as Porta[], q = Q.find((p) => g.net.lanes[p.lane].len > 70 && p.s > 34 && p.s < g.net.lanes[p.lane].len - 25)!; g.player.warp(q.x + Math.sin(q.r) * 1.6, q.y + 0.2, q.z + Math.cos(q.r) * 1.6, 0); }
const compra = (loja: 'liso' | 'xepee', aba: number, i = 0) => { const it = C().loja(loja).items(aba)[i], m = g.player.money; expect(it.off, String(it.name)).toBeUndefined(); g.player.money -= it.price; it.buy(); return { it, m }; };

describe('compras pelo celular', () => {
  beforeAll(async () => { g = await newGame(); g.spawnPlayer('teo', 100, 14, 352, 0, {}); D = g.dir = new Director(g); D.load({ ...fresh(), money: 5000 }); D.couple('teo'); calcada(); run(g, 0.6); g.traffic!.density = 0; g.traffic!.paused = true; g.entregas.wait = 1e9; }, 90000);

  it('has two counters: one dearer and quick, one cheaper and slow', () => {
    for (let a = 0; a < 6; a++) { const L = C().loja('liso').items(a), X = C().loja('xepee').items(a); expect(L.length, `aba ${a}`).toBeGreaterThan(2); expect(X.length).toBe(L.length); L.forEach((q, i) => { expect(q.price).toBeGreaterThanOrEqual(X[i].price); expect(X[i].price).toBeGreaterThan(0); expect(q.pic || q.icone || q.swatch, String(q.name)).toBeTruthy(); }); }
    expect(noBalcao(100, 'liso')).toBe(115); expect(noBalcao(100, 'xepee')).toBe(85); expect(BALCAO.liso.espera[1]).toBeLessThan(BALCAO.xepee.espera[0]);
  });

  it('packs together what is bought at one shop, and does not sell a second one of what is on its way', () => {
    const a = compra('liso', 5, 0), b = compra('liso', 0, 1); expect(g.player.money).toBeLessThan(5000); expect(C().lista.length).toBe(1); expect(C().lista[0].itens.length).toBe(2); const id = C().lista[0].itens[1]; expect(id.startsWith('roupa:')).toBe(true); expect(D.save.armario.includes(id.slice(6))).toBe(false); expect(nomeCompra(id)[0].length).toBeGreaterThan(3); void a; void b;
    expect(C().vindo(id)).toBe(1); compra('xepee', 4, 0); expect(C().lista.length).toBe(2); C().lista.pop();
  });

  it('is brought by a lorry, thrown at the feet of the couple, and opened by them', () => {
    const p = C().lista[0], P = g.player, n0 = P.coisas.paodequeijo ?? 0; p.t = 0.1; expect(run(g, 12, () => p.st === 1), 'o caminhão saiu').toBe(true); const c = g.entregas.frota.find((q) => q.pedido === p)!; expect(c).toBeTruthy(); expect(c.loja).toBe('liso'); expect(C().marcas().length).toBe(1);
    expect(run(g, 75, () => p.st === 2), 'o pacote voou').toBe(true); expect(C().marcas(), 'nada no mapa enquanto ele voa').toEqual([]); expect(run(g, 8, () => C().marcas().length === 1), 'caiu e parou').toBe(true); const k = C().marcas()[0]; expect(flat(k, P.pos)).toBeLessThan(9); P.warp(k.x + 0.5, P.y + 0.1, k.z, 0); const ve = () => { const o = g.entregas.offer(); return o?.name?.[0] === 'Abrir a sua encomenda' ? o : null; }; expect(run(g, 4, () => !!ve())).toBe(true); (ve() ?? ve() ?? g.entregas.offer())!.use!();
    expect(P.coisas.paodequeijo).toBe(n0 + 1); expect(D.save.armario.includes(p.itens[1].slice(6))).toBe(true); expect(C().lista.length).toBe(0); expect(g.debris.pieces.some((q) => C().dono(q))).toBe(false); expect(run(g, 40, () => c.st === 'sai' || c.st === 'fim')).toBe(true);
  }, 180000);

  it('loses nothing: without a street, and when the couple leaves the parcel behind', () => {
    const P = g.player; for (const c of [...g.entregas.frota]) c.st = 'fim'; run(g, 0.3); const n = P.coisas.coco ?? 0; compra('xepee', 5, 1); C().lista[0].t = 0; const leva = g.entregas.leva; g.entregas.leva = () => false; expect(run(g, 130, () => !C().lista.length)).toBe(true); g.entregas.leva = leva; expect(P.coisas.coco).toBe(n + 1);
    compra('liso', 5, 1); const p = C().lista[0]; p.t = 0; expect(run(g, 90, () => p.st === 2)).toBe(true); const x = P.x, z = P.z; P.warp(P.x + 150, P.y + 1, P.z, 0); run(g, 1); expect(C().lista.length).toBe(0); expect(P.coisas.coco).toBe(n + 2); P.warp(x, P.y + 1, z, 0);
  }, 180000);

  it('goes on after the game was saved and loaded', () => {
    compra('xepee', 4, 1); D.store(); const s = JSON.parse(JSON.stringify(D.save)); expect(s.pedidos.length).toBe(1); s.pedidos[0].st = 1; s.pedidos[0].itens.push('coisa:naoexiste'); D.load(s); expect(C().lista.length).toBe(1); expect(C().lista[0].st).toBe(0); expect(C().lista[0].itens.length).toBe(1); const l = { ...fresh() }; delete l.pedidos; D.load(l); expect(C().lista).toEqual([]);
  });
});
