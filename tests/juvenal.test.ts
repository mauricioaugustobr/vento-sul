// The horse who rides a bicycle: he comes by on his own, keeps to the right, survives a fall and goes his way.
import { describe, expect, it } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import type { Bike } from '../src/physics/bike.ts';
import { newGame, run } from './headless.ts';

async function town(): Promise<Game> { const g = await newGame(); g.spawnPlayer('teo', 185, 13.3, 354, 0); const d = (g.dir = new Director(g)); d.load(fresh()); run(g, 1); return g; }
/** Metres between a rider and the centre of the lane, positive to the left. */
const side = (g: Game) => { const b = g.juvenal.a!.v.b, l = g.net.nearestLane(b.p.x, b.p.z, [b.f.x, b.f.z], 20)!, o = g.net.laneAt(l.lane, l.s); return (b.p.x - o[0]) * o[4] - (b.p.z - o[2]) * o[3]; };

describe('Juvenal', () => {
  it('turns up near the player, pedals along the kerb and leaves when nobody follows', async () => {
    const g = await town(), J = g.juvenal; J.wait = 0; expect(run(g, 30, () => J.state === 'pedala')).toBe(true); const a = J.a!, x0 = a.v.b.p.x, z0 = a.v.b.p.z; expect(J.p!.id).toBe('cavalo'); let far = 0, sum = 0, n = 0, up = 1, best = 1e9; const turns = new Set<number>(); run(g, 26, () => { if (J.state !== 'pedala') return true; const b = a.v.b; far = Math.max(far, Math.hypot(b.p.x - x0, b.p.z - z0)); up = Math.min(up, b.u.y); best = Math.min(best, Math.hypot(b.p.x - g.player.x, b.p.z - g.player.z)); turns.add(Math.floor((a.v as Bike).crank)); if (a.v.speedAbs > 3) { sum += side(g); n++; } return false; }); console.log('far', far.toFixed(1), 'closest', best.toFixed(1), 'side', (sum / n).toFixed(2), 'up', up.toFixed(2)); expect(far).toBeGreaterThan(45); expect(up).toBeGreaterThan(0.7); expect(sum / n).toBeLessThan(-0.6); expect(sum / n).toBeGreaterThan(-1.9); expect(turns.size).toBeGreaterThan(5);
    g.player.warp(-930, 40, 880, 0); expect(run(g, 4, () => J.state === 'fora')).toBe(true); expect(a.gone).toBe(true); expect(J.wait).toBeGreaterThan(20);
  }, 120000);
  it('gets back on the bicycle after a fall', async () => {
    const g = await town(), J = g.juvenal; J.wait = 0; expect(run(g, 30, () => J.state === 'pedala')).toBe(true); run(g, 3); const a = J.a!, p = J.p!; g.player.warp(a.v.b.p.x + 14, a.v.b.p.y + 0.5, a.v.b.p.z + 14, 0); (a.v as Bike).crash(9); run(g, 0.3); expect(J.state).toBe('caido'); expect(p.down).toBe(true); expect(a.driver).toBe(null); expect(run(g, 40, () => J.state === 'pedala')).toBe(true); expect(a.driver).toBe(p); expect(p.hp).toBe(100); run(g, 4); expect(a.v.speedAbs).toBeGreaterThan(1.5); expect((a.v as Bike).fallen).toBe(false);
  }, 120000);
  it('is stared at, and other cyclists use the streets too', async () => {
    const g = await town(), J = g.juvenal, T = g.traffic!; J.wait = 0; expect(run(g, 30, () => J.state === 'pedala')).toBe(true); const P = J.p!, q = g.person('p_tee', P.p.x + 6, P.p.y, P.p.z + 6, 0), d = g.peds!.add(q); d.st = 'parado'; d.t = 50; q.p.y = g.phys.floor(q.p.x, q.p.z, q.p.y + 2); g.sees = () => true; g.rnd = ((f) => () => Math.max(0.2, f()))(g.rnd); g.peds!.gawk(P, 21, 'cavalo'); expect(d.eye).toBe(P); expect(d.st).toBe('olha');
    let lane = -1; for (const l of g.net.lanes) if (l.edge >= 0 && l.len > 90 && Math.hypot(l.p[0] - g.player.x, l.p[2] - g.player.z) < 400) { lane = l.id; break; } const c = T.put('magrela', '', lane, 12); let v = 0; run(g, 9, () => { v = Math.max(v, c.v.speedAbs); return false; }); expect(c.gone || v < 7.5).toBe(true); expect(v).toBeGreaterThan(2);
  }, 120000);
});
