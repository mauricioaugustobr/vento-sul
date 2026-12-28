// Barra dos Corais: the couple boards the raft on the beach, sails to the pools and steps off on the sand; the Guerreiro dances with churches on their heads; reefs one can stand on.
import { describe, expect, it } from 'vitest';
import { newGame, run } from './headless.ts';
import { Director } from '../src/game/director.ts';
import { fresh } from '../src/core/save.ts';

const chega = async () => { const g = await newGame({}, 60, 'barradoscorais'), s = fresh(), z = g.lay.spots.chegada; g.spawnPlayer('teo', z.x, z.y, z.z, z.r); g.dir = new Director(g); s.cidade = 'barradoscorais'; s.money = 500; g.dir.load(s); g.dir.couple('teo'); return g; };

describe('barra dos corais', () => {
  it('takes the couple by raft from the beach to the natural pools', async () => {
    const g = await chega(), t = g.trens[0], A = g.lay.spots.jangA, B = g.lay.spots.jangB; g.player.warp(A.x, A.y + 0.1, A.z, 0); run(g, 1); for (let i = 0; i < 120 && !(t.fase === 'parado' && t.parada === 0); i++) run(g, 2); g.player.warp(A.x, A.y + 0.1, A.z, 0); run(g, 0.4);
    const o = t.offer(); expect(o, 'the raft can be boarded from the sand').toBeTruthy(); const antes = g.player.money; o!.use(); run(g, 3); expect(t.vou).toBeTruthy(); expect(g.player.money).toBe(antes - 25); expect(g.player.y, 'seated above the water').toBeGreaterThan(0.2);
    for (let i = 0; i < 90 && !(t.fase === 'parado' && t.parada === 1); i++) run(g, 2); expect(t.parada).toBe(1); expect(g.player.me.hp).toBeGreaterThan(90); run(g, 1); t.offer()!.use(); run(g, 2.5); expect(t.vou).toBeNull(); expect(g.player.walker.mode).toBe('chao'); expect(Math.hypot(g.player.x - B.x, g.player.z - B.z)).toBeLessThan(8); expect(g.ter.y(g.player.x, g.player.z), 'on the sand of the pools').toBeGreaterThan(-0.6);
  });
  it('dances the Guerreiro with a church on every head', async () => {
    const g = await chega(), F = g.lay.figuras.filter((f) => f.chapeu); expect(F.length).toBeGreaterThan(9); const s = g.lay.spots.guerreiro; g.player.warp(s.x, s.y + 0.1, s.z + 3, 0); run(g, 14); const D = g.people.filter((p) => p.chapeu === 'chap_gu'); expect(D.length, 'dancers with hats').toBeGreaterThan(2); expect([...g.props.faltou]).toEqual([]);
  });
  it('has a reef that holds whoever walks to the lighthouse', async () => {
    const g = await chega(), R = g.lay.inst.filter((i) => i.n === 'recif_b' && Math.hypot(i.x - 812, i.z - 750) < 40); expect(R.length).toBeGreaterThan(4); for (const i of R) { const y = g.phys.floor(i.x, i.z, i.y + 3); expect(y, `${i.x | 0},${i.z | 0}`).toBeGreaterThan(0.3); }
  });
});
