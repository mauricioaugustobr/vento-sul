// Kites: they fly by themselves, obey the hand, cross lines fairly, and nobody loses one of the collection.
import { existsSync } from 'node:fs';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import { LINHA, PIPAS, Voadora, cruza, retrato } from '../src/game/empina.ts';
import type { Game } from '../src/game/game.ts';
import { Mochila } from '../src/ui/mochila.ts';
import PREFABS from '../src/world/prefabs.json' with { type: 'json' };
import { newGame, run } from './headless.ts';

let g: Game; const I = () => g.input as unknown as { down: Set<string>; hit: Set<string>; device: string }, E = () => g.empina, k = () => E().S!.k, graus = (r: number) => (r * 180) / Math.PI;
const comeca = (pipas = [0, 3, 6]) => { const s = g.lay.spots.campo; I().down.clear(); g.dir!.load({ ...fresh(), x: s.x, y: s.y, z: s.z, pipas, time: 15 }); g.env.rain = 0; run(g, 0.4); };
const segura = (cod: string[], t: number) => { for (const c of cod) I().down.add(c); run(g, t, undefined, 1 / 30); for (const c of cod) I().down.delete(c); };
/** Lays a neighbour's line across the player's and keeps it there. */
const enrosca = (t: number, corda: () => void) => { const S = E().S!; let v = E().viz.find((q) => q.k); if (!v) { run(g, 7, () => E().viz.some((q) => q.k)); v = E().viz.find((q) => q.k)!; } const r = v.k!; S.caca = v; S.ct = 0.1; for (let i = 0; i < t * 30 && E().S && v.k === r; i++) { const m = S.k.fio(0.7, E().para, { x: 0, y: 0, z: 0 }); r.p.x = m.x + (m.x - r.mao.x) * 0.12; r.p.y = m.y + (m.y - r.mao.y) * 0.12 + 0.2; r.p.z = m.z + (m.z - r.mao.z) * 0.12; S.rival = v; S.toque = 1; corda(); run(g, 1 / 30, undefined, 1 / 30); } return r; };

beforeAll(async () => { g = await newGame(); const s = g.lay.spots.campo; g.spawnPlayer('teo', s.x, s.y + 0.1, s.z, 0); g.dir = new Director(g); I().device = 'teclado'; }, 60000);
beforeEach(() => comeca());

describe('a coleção', () => {
  it('são trinta pipas, todas com modelo, nome próprio e retrato', () => {
    expect(PIPAS.length).toBe(30); expect(new Set(PIPAS.map((q) => q.n[0])).size).toBe(30); PIPAS.forEach((q, i) => { expect((PREFABS as Record<string, unknown>)[q.m], q.m).toBeTruthy(); expect(existsSync('public/' + retrato(i)), retrato(i)).toBe(true); });
  });
  it('a mochila só solta as que já foram achadas, e mostra qual está no ar', () => {
    const m = new Mochila(g.player); m.abre('pipas'); const L = m.pecas(); expect(L.length).toBe(30); expect(L.filter((q) => q.tem).map((q) => q.n)).toEqual([0, 3, 6]); expect(E().solta(3)).toBe(true); const d = m.pecas().find((q) => q.n === 3)!; expect(d.uso).toBe(true); expect(d.tem).toBe(false); expect(m.pecas().find((q) => q.n === 6)!.tem).toBe(true);
  });
});

describe('no ar', () => {
  it('sobe sozinha e fica: ninguém precisa segurar nada', () => {
    expect(E().solta(0)).toBe(true); run(g, 8); for (let i = 0; i < 6; i++) { run(g, 2, undefined, 1 / 30); expect(E().on).toBe(true); expect(graus(k().el)).toBeGreaterThan(30); expect(graus(k().el)).toBeLessThan(82); } expect(k().p.y - g.player.y).toBeGreaterThan(9); expect(g.player.me.an.hold).toBe('pipa'); expect(g.player.me.item).toBe('carretilha');
  });
  it('dá linha, recolhe, vira para o lado pedido e faz a pirueta', () => {
    E().solta(0); run(g, 5); const a = k().L; segura(['KeyW'], 7); const b = k().L; expect(b).toBeGreaterThan(a + 18); expect(b).toBeLessThanOrEqual(LINHA); segura(['KeyS'], 4); expect(k().L).toBeLessThan(b - 6); run(g, 2); const z = k().az; I().down.add('Mouse0'); segura(['KeyA'], 0.35); run(g, 1.3, undefined, 1 / 30); const esq = k().az - z; I().down.clear(); run(g, 4); const z2 = k().az; I().down.add('Mouse0'); segura(['KeyD'], 0.35); run(g, 1.3, undefined, 1 / 30); const dir = k().az - z2; I().down.clear(); expect(Math.sign(esq)).toBe(-Math.sign(dir)); expect(Math.abs(esq)).toBeGreaterThan(0.02); let volta = 0, h = k().h; I().hit.add('Space'); for (let i = 0; i < 55; i++) { run(g, 1 / 30, undefined, 1 / 30); I().hit.clear(); let q = k().h - h; q -= Math.round(q / (2 * Math.PI)) * 2 * Math.PI; volta += Math.abs(q); h = k().h; } expect(volta).toBeGreaterThan(5.6); expect(g.dir!.save.flags.pipaPirueta).toBe(1); run(g, 4); expect(E().on).toBe(true);
  });
  it('guardar é rápido, mesmo com a linha toda na rua', () => {
    E().solta(0); run(g, 5); k().L = 130; run(g, 0.5); I().hit.add('KeyE'); run(g, 0.05); I().hit.clear(); run(g, 5, () => !E().on); expect(E().on).toBe(false); expect(g.player.me.an.hold).toBe(''); expect(g.player.me.item).toBe(''); expect(E().fora(0)).toBe(false); const p = g.player.pos, x = p.x, z = p.z; segura(['KeyW'], 1.5); expect(Math.hypot(g.player.x - x, g.player.z - z)).toBeGreaterThan(1);
  });
  it('os pés ficam no chão enquanto a pipa está no ar', () => { E().solta(0); run(g, 3); const x = g.player.x, z = g.player.z; segura(['KeyW', 'KeyA'], 2); expect(Math.hypot(g.player.x - x, g.player.z - z)).toBeLessThan(0.15); });
  it('não sobe na chuva, debaixo de teto nem com a polícia atrás', () => {
    g.env.rain = 0.6; expect(E().solta(0)).toBe(false); g.env.rain = 0; expect(E().impede()).toBeNull(); const h = g.lay.spots.hangar, x = h.x - 0.5, z = h.z + 4.3; g.player.warp(x, g.phys.floor(x, z, h.y + 2.2) + 0.05, z, 0); run(g, 0.3); expect(E().impede()).not.toBeNull(); comeca(); g.police!.level = 1; expect(E().impede()).not.toBeNull(); g.police!.level = 0;
  });
});

describe('a disputa', () => {
  it('mede certo o cruzamento de duas linhas', () => { const o = { x: 0, y: 0, z: 0 }, c = cruza(o, { x: 0, y: 10, z: 10 }, { x: -5, y: 6, z: 5 }, { x: 5, y: 6, z: 5 }); expect(c.d).toBeCloseTo(Math.SQRT1_2, 3); expect(c.t).toBeCloseTo(0.5, 3); expect(c.acima).toBeLessThan(0); expect(cruza(o, { x: 0, y: 10, z: 0 }, { x: 3, y: 0, z: 0 }, { x: 3, y: 10, z: 0 }).d).toBeCloseTo(3, 5); });
  it('quem puxa corta: a rival voa, vale dinheiro e cai em algum lugar', () => {
    E().solta(0); segura(['KeyW'], 8); const d = g.player.money, r = enrosca(14, () => I().down.add('Mouse0')); I().down.clear(); expect(E().on).toBe(true); expect(r.st).not.toBe('voa'); expect(g.dir!.save.flags.pipaCortes).toBe(1); expect(g.player.money).toBeGreaterThanOrEqual(d + 60); expect(E().soltas.length).toBe(1); expect(E().marks().length).toBe(1); const y = r.p.y; run(g, 3); expect(r.p.y).toBeLessThan(y - 1);
  });
  it('quem não reage perde a linha, mas nunca perde a pipa', () => {
    E().solta(3); segura(['KeyW'], 8); g.dir!.save.flags.pipaCortes = 10; enrosca(40, () => { const v = E().S!.rival!; v.mao = 1; v.k!.gasto = 0; }); expect(E().on).toBe(false); expect(E().fora(3)).toBe(true); const q = E().soltas.find((s) => s.minha)!; run(g, 60, () => q.k.st === 'chao', 1 / 20); expect(q.k.st).toBe('chao'); g.player.warp(q.k.p.x, q.k.p.y + 0.3, q.k.p.z, 0); run(g, 0.4); expect(E().fora(3)).toBe(false); expect(g.dir!.save.pipas).toContain(3);
  });
  it('se o jogador não vai atrás, alguém devolve', () => { E().solta(6); run(g, 4); const v = E().viz.find((q) => q.k); (E() as unknown as { perco(v: unknown): void }).perco(v ?? { p: null }); expect(E().fora(6)).toBe(true); run(g, 100, () => !E().fora(6), 1 / 10); expect(E().fora(6)).toBe(false); expect(g.dir!.save.pipas).toContain(6); });
  it('carregar um jogo salvo limpa o céu', () => { E().solta(0); run(g, 3); comeca(); expect(E().on).toBe(false); expect(E().soltas.length).toBe(0); expect(g.player.me.an.hold).toBe(''); });
});

it('a pipa nunca atravessa o chão nem vira número inválido, com qualquer vento e qualquer mão', () => {
  let s = 5; const r = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296; for (let n = 0; n < 40; n++) { const q = new Voadora(n % 30, { x: 0, y: 1.4, z: 0 }), W = 3 + r() * 9; for (let i = 0; i < 1800; i++) { if (i % 20 === 0) s ^= i; q.passo(1 / 30, W, 1, { lado: r() * 2 - 1, puxa: r() < 0.5 ? 1 : 0, recolhe: r() < 0.2 ? 1 : 0, solta: r() < 0.4 ? 1 : 0 }); expect(q.p.y).toBeGreaterThan(1); } expect(Number.isFinite(q.p.x + q.p.y + q.p.z + q.c[40])).toBe(true); expect(q.L).toBeLessThanOrEqual(LINHA); }
});
