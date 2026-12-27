// The amusement park of Blumenópolis and the fishermen who work with dolphins.
import { describe, expect, it, vi } from 'vitest';
import { Quaternion, Vector3 } from 'three';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import { MontanhaRussa, RodaGigante, Toboagua } from '../src/game/brinquedos.ts';
import type { Game } from '../src/game/game.ts';
import { newGame, run } from './headless.ts';

const loja = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => loja.get(k) ?? null, setItem: (k: string, v: string) => { loja.set(k, v); }, removeItem: (k: string) => { loja.delete(k); } });
async function chega(onde: string, id = 'blumenopolis'): Promise<Game> { const g = await newGame({}, 60, id), S = g.lay.spots[onde], s = fresh(); g.spawnPlayer('teo', S.x, S.y, S.z, S.r); g.dir = new Director(g); s.cidade = id; s.money = 500; s.x = S.x; s.y = S.y; s.z = S.z; g.dir.load(s); run(g, 1); return g; }

describe('amusement park', () => {
  it('the roller coaster: nothing stands in its way, it turns over and brings its passengers back on their feet', async () => {
    const g = await chega('montanha'), M = g.brinquedos!.l.find((q) => q instanceof MontanhaRussa) as MontanhaRussa, P = g.player, p = new Vector3(), q = new Quaternion(), a = new Vector3(), f = new Vector3(), S = g.lay.spots.montanha; let deCabeca = 0; expect(Math.abs(P.y - S.y)).toBeLessThan(0.2);
    for (let s = 0; s < M.volta; s += 1.5) { M.em(s, p, q); if (a.set(0, 1, 0).applyQuaternion(q).y < -0.8) deCabeca++; f.set(0, 0, 1).applyQuaternion(q); for (const h of [0.5, 1.2, 2]) for (const o of [-0.7, 0.7]) { a.set(o, h, 0).applyQuaternion(q).add(p); expect(g.phys.ray(a.x, a.y, a.z, f.x, f.y, f.z, 1.6), `${a.x | 0},${a.y | 0},${a.z | 0}`).toBeNull(); } } expect(deCabeca, 'metres upside down').toBeGreaterThan(3);
    let k = 0; while (!M.offer() && k++ < 90) run(g, 1); M.offer()!.use(); expect(P.money).toBe(470); run(g, 2); expect(M.vou).toBeTruthy(); let alto = 0; k = 0; while (M.vou && k++ < 300) { run(g, 0.5); alto = Math.max(alto, P.y - M.L.y); } run(g, 1); expect(alto).toBeGreaterThan(34); expect(M.maxima).toBeGreaterThan(70); expect(M.maxima).toBeLessThan(110); expect(P.me.down).toBe(false); expect(P.me.giro).toBeNull(); expect(g.cam.montado).toBeNull(); expect(P.locked).toBe(false); expect(Math.hypot(P.x - S.x, P.z - S.z)).toBeLessThan(1); expect(Math.abs(P.y - S.y)).toBeLessThan(0.2);
  }, 120000);
  it('the great wheel goes all the way round, and the platform is level with the gondolas', async () => {
    const g = await chega('roda'), W = g.brinquedos!.l.find((q) => q instanceof RodaGigante) as RodaGigante, P = g.player, S = g.lay.spots.roda, a = new Vector3(), q = new Quaternion(); const k0 = W.livre(); W.assento(k0.k, 0, -1, a, q); expect(Math.abs(a.y - S.y)).toBeLessThan(0.75); W.offer()!.use(); run(g, 2); let alto = 0, k = 0; while (W.vou && k++ < 240) { run(g, 1); alto = Math.max(alto, P.y - S.y); } run(g, 1); expect(alto).toBeGreaterThan(50); expect(P.me.down).toBe(false); expect(Math.hypot(P.x - S.x, P.z - S.z)).toBeLessThan(1); expect(Math.abs(P.y - S.y)).toBeLessThan(0.2);
  }, 90000);
  it('the water slide of Pequinópolis ends in the pool, and whoever comes out of it swims', async () => {
    const g = await chega('toboga', 'pequinopolis'), W = g.brinquedos!.l.find((q) => q instanceof Toboagua) as Toboagua, P = g.player; expect(Math.abs(P.y - g.lay.spots.toboga.y)).toBeLessThan(0.25); W.offer()!.use(); run(g, 1.6); expect(P.y - W.L.y).toBeGreaterThan(12); let k = 0, v = 0; while (W.vou && k++ < 200) { run(g, 0.25); v = Math.max(v, W.v * 3.6); } run(g, 1.5); expect(k).toBeLessThan(160); expect(v).toBeGreaterThan(22); expect(P.me.down).toBe(false); expect(P.me.giro).toBeNull(); expect(P.locked).toBe(false); expect(P.walker.mode).toBe('agua');
  }, 60000);
  it('fishing: right after the leap the net comes back full, long after it the net is empty or nearly', async () => {
    const g = await chega('pesca'), B = g.bichos!, P = g.player, S = g.lay.spots.pesca; expect(P.walker.mode).toBe('chao'); expect(S.y).toBeLessThan(-0.6); expect(S.y).toBeGreaterThan(-1.1); expect(g.people.filter((p) => p.tag === 'peixeiro').length).toBeGreaterThan(4);
    const s = B as unknown as { sinal: number }; const pega = (quando: number) => { run(g, 3); s.sinal = g.time - quando; const m = P.money; B.offer()!.use(); s.sinal = -1e9; run(g, 1.8); return P.money - m; }; expect(pega(1)).toBeGreaterThan(30); expect(pega(9)).toBeLessThan(8); expect(P.me.down).toBe(false);
  }, 60000);
});
