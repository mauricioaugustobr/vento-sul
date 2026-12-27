// A shot at goal: the ball leaves the foot, the net counts it, the keepers try, and everything is tidied away when the player leaves.
import { describe, expect, it } from 'vitest';
import { newGame, run } from './headless.ts';
import { Director } from '../src/game/director.ts';
import { fresh } from '../src/core/save.ts';

describe('football', () => {
  it('a ball struck at the corner ends in the net sooner or later, counts once and comes back to the spot', async () => {
    const g = await newGame({}, 60, 'cuiabrasa'), S = g.lay.spots.gramado, F = g.futebol!, P = () => g.player; g.spawnPlayer('teo', S.x, S.y, S.z, S.r); g.dir = new Director(g); const s = fresh(); s.cidade = 'cuiabrasa'; s.x = S.x; s.y = S.y; s.z = S.z; s.money = 100; g.dir.load(s); run(g, 1.5);
    expect(F.bola).not.toBeNull(); expect(F.goleiros.length).toBe(2); for (const q of F.goleiros) expect(Math.abs(q.p.p.y - F.E.y)).toBeLessThan(0.1);
    let fez = false; for (let i = 0; i < 12 && !fez; i++) { const u = F.E.l - 11, [px, pz] = F.mundo(u - 0.95, 0), [tx, tz] = F.mundo(F.E.l, i % 2 ? 2.8 : -2.8), a = Math.atan2(tx - px, tz - pz); F.poe(u, 0); P().warp(px, F.E.y + 0.1, pz, a); run(g, 0.4); g.cam.yaw = a; g.cam.pitch = 0; run(g, 0.05); const o = F.offer(); expect(o).not.toBeNull(); const antes = F.placar[1], m = P().money; o!.use(); run(g, 1.8); if (F.placar[1] > antes) { fez = true; expect(F.placar[1]).toBe(antes + 1); expect(P().money).toBe(m + 10); } run(g, 4.6); }
    expect(fez).toBe(true); const [bx, bz] = F.mundo(F.E.l - 11, 0); expect(Math.hypot(F.bola!.b.p.x - bx, F.bola!.b.p.z - bz)).toBeLessThan(1.5); expect(P().me.down).toBe(false); expect([...g.props.faltou]).toEqual([]);
    const c = g.lay.spots.centro; P().warp(c.x, c.y + 0.1, c.z, 0); run(g, 1); expect(F.bola).toBeNull(); expect(F.goleiros.length).toBe(0);
  }, 90000);
});
