// Two to dance: they take hold of each other, stay on the floor, and are free again as soon as the player wants to walk.
import { describe, expect, it } from 'vitest';
import { newGame, run } from './headless.ts';
import { Director } from '../src/game/director.ts';
import { Par } from '../src/game/par.ts';
import { fresh } from '../src/core/save.ts';

describe('dancing', () => {
  it('the couple turns in the hall of Penha do Mar and goes its way afterwards', async () => {
    const g = await newGame({}, 60, 'penhadomar'), S = g.lay.spots.forro, D = g.dancas!; g.spawnPlayer('teo', S.x, S.y, S.z, S.r); g.dir = new Director(g); const s = fresh(); s.cidade = 'penhadomar'; s.x = S.x; s.y = S.y; s.z = S.z; g.dir.load(s); g.par ??= new Par(g, g.player.me.id === 'teo' ? 'nando' : 'teo', S.x + 1, S.y, S.z, 0); run(g, 1);
    const P = g.player, o = D.offer(); expect(o).not.toBeNull(); o!.use(); run(g, 1); expect(D.vou).not.toBeNull(); expect(P.locked).toBe(true); const q = g.par!.p; for (let i = 0; i < 12; i++) { run(g, 0.5); const d = Math.hypot(q.p.x - P.x, q.p.z - P.z); expect(d).toBeGreaterThan(0.4); expect(d).toBeLessThan(0.8); expect(Math.abs(P.y - S.y)).toBeLessThan(0.1); expect(Math.hypot(P.x - S.x, P.z - S.z)).toBeLessThan(1.2); }
    D.offer()!.use(); run(g, 0.5); expect(D.vou).toBeNull(); expect(P.locked).toBe(false); expect(P.walker.mode).toBe('chao'); expect(P.me.an.loop).toBe(''); expect(g.par!.stay).toBe(false); expect(P.me.down).toBe(false); expect(q.down).toBe(false);
  }, 60000);
  it('a loaded ship passes under the high bridge without touching it', async () => {
    const g = await newGame({}, 60, 'penhadomar'), e = g.lay.net.edges.find((q) => q.ponte === 'vao')!, alto = g.net.at(e.id * 2, e.len / 2, 0)[2]; expect(alto).toBeGreaterThan(40); let k = 0; for (let i = 1; i < e.y.length; i++) k = Math.max(k, Math.abs(e.y[i] - e.y[i - 1]) / (e.s[i] - e.s[i - 1])); expect(k).toBeLessThan(0.17); const T = g.trens[0] as unknown as { em(s: number): [number, number, number]; c: number[] }, piers = [0.37, 0.63].map((f) => g.net.at(e.id * 2, f * e.len, 0)); let perto = 1e9; for (let s = 0; s < T.c[T.c.length - 1]; s += 6) { const p = T.em(s); expect(g.ter.shore(p[0], p[1])).toBeLessThan(-16); for (const q of piers) perto = Math.min(perto, Math.hypot(p[0] - q[0], p[1] - q[1])); } expect(perto).toBeGreaterThan(26);
  }, 60000);
});
