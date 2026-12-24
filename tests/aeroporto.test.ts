// The airport: aircraft wait on their stands, jets land and leave by themselves, and missions find their places free.
import { describe, expect, it } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import { PORTOES, STAND_Z } from '../src/game/frota.ts';
import type { Game } from '../src/game/game.ts';
import { chegada, partida, recuo } from '../src/game/voos.ts';
import { RUNWAY } from '../src/world/map.ts';
import { newGame, run } from './headless.ts';

async function field(): Promise<Game> { const g = await newGame(); g.spawnPlayer('teo', 300, 11.1, -781, 0); const d = (g.dir = new Director(g)); d.load(fresh()); g.player.warp(300, g.phys.floor(300, -781, 13) + 0.05, -781, 0); g.voos.clear(); run(g, 4); return g; }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

describe('airport', () => {
  it('draws smooth paths that stay on the concrete', () => {
    for (const x of [PORTOES[2], PORTOES[4]]) for (const [n, p] of [['chegada', chegada(x)], ['recuo', recuo(x)], ['partida', partida(x - 20, -802)]] as const) {
      for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b.x - a.x, b.z - a.z); expect(Math.abs(wrap(b.yaw - a.yaw)), `${n} ${i}`).toBeLessThan(0.36); expect(b.s).toBeGreaterThan(a.s); if (a.y < 11.1 && b.y < 11.1) { expect(b.z).toBeLessThan(-760); expect(b.z).toBeGreaterThan(RUNWAY.z - RUNWAY.w / 2); expect(b.x).toBeGreaterThan(RUNWAY.x0); expect(b.x).toBeLessThan(RUNWAY.x1); const c = Math.atan2(b.x - a.x, b.z - a.z), d = Math.abs(wrap(c - (a.yaw + wrap(b.yaw - a.yaw) / 2))); if (l > 0.4) expect(n === 'recuo' ? Math.PI - d : d, `${n} ${i} heading`).toBeLessThan(0.2); } }
    } const e = chegada(PORTOES[2]).at(-1)!; expect(e.x).toBeCloseTo(PORTOES[2], 0); expect(e.z).toBeCloseTo(STAND_Z, 0);
  });
  it('keeps aircraft of every kind on the apron, ready to be flown, and makes room for missions', async () => {
    const g = await field(), kinds = (id: string) => g.autos.filter((a) => a.id === id && a.tag === 'patio' && Math.abs(a.v.b.p.y - RUNWAY.y) < 0.4 && a.v.b.u.y > 0.99).length; run(g, 6); expect(kinds('tuiuiu')).toBeGreaterThanOrEqual(5); expect(kinds('andorinha')).toBeGreaterThanOrEqual(4); expect(kinds('beijaflor')).toBeGreaterThanOrEqual(4); expect(kinds('carcara')).toBe(1);
    const q = g.lay.spots.aviao0; g.frota.clear(q.x, q.z, 16); expect(g.autos.some((a) => Math.hypot(a.v.b.p.x - q.x, a.v.b.p.z - q.z) < 6)).toBe(false); const j = g.frota.lot('p1')!.a!; g.player.sitIn(j, 0); run(g, 2); expect(g.player.auto).toBe(j); expect(g.frota.lot('p1')!.a).toBe(null); expect(j.gone).toBe(false);
  }, 60000);
  it('sends a jet off: pushed back, along the taxiway, down the runway and away', async () => {
    const g = await field(); run(g, 3); const v = g.voos.leave('p3')!, a = v.a; expect(a).toBeTruthy(); let low = 99, t = 0, air = 0; const ok = run(g, 240, () => { t += 1 / 30; low = Math.min(low, a.gone ? 99 : a.v.b.p.y); if (!air && !a.gone && a.v.b.p.y > RUNWAY.y + 5) air = t; return v.done; }); expect(ok).toBe(true); expect(low).toBeGreaterThan(RUNWAY.y - 0.1); expect(air).toBeGreaterThan(50); expect(air).toBeLessThan(190); expect(a.gone).toBe(true);
  }, 90000);
  it('brings a jet in from the sea and parks it at the gate', async () => {
    const g = await field(); run(g, 2); g.frota.lot('p5')!.t = 1e9; const v = g.voos.arrive('p5'), a = v.a; g.player.warp(300, 11.1, -781, 0); let hit = 0; const ok = run(g, 240, () => { if (a.v.b.p.y < RUNWAY.y + 0.1) hit ||= a.v.speedAbs + 1e-3; return v.done; }); expect(ok).toBe(true); expect(hit).toBeGreaterThan(45); expect(hit).toBeLessThan(75); expect(a.gone).toBe(false); expect(Math.hypot(a.v.b.p.x - PORTOES[4], a.v.b.p.z - STAND_Z)).toBeLessThan(1); run(g, 2); expect(a.v.speedAbs).toBeLessThan(0.3); expect(a.locked).toBe(false); expect(a.v.occupied).toBe(false); expect(g.frota.lot('p5')!.a).toBe(a);
  }, 90000);
});
