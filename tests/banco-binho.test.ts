import { expect, it } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import { MISSIONS } from '../src/story/missions.ts';
import { newGame, run } from './headless.ts';

it('Binho espera no banco da calçada após pular a cena e ao retomar a volta à igreja', async () => {
  const g = await newGame({}, 20), L = g.lay, banco = L.bancoBinho!;
  expect(banco?.n).toBe('banco');
  expect(L.inst).toContain(banco);
  expect(banco.firme).toBe(true);
  expect(L.roadDist(banco.x, banco.z, false)).toBeGreaterThan(0);
  expect(L.roadDist(banco.x, banco.z)).toBeLessThan(0);

  const s = L.spots.igreja, m2 = MISSIONS.find(m => m.id === 'm2')!;
  g.spawnPlayer('teo', s.x, s.y, s.z, s.r);
  const d = g.dir = new Director(g);
  d.load({ ...fresh(), done: ['m1'] });
  const binho = () => d.run!.cast.get('binho')!.p;
  const noBanco = () => {
    run(g, 1); // Allow the actor to turn and the floor probe to run.
    const p = binho(), dx = p.p.x - banco.x, dz = p.p.z - banco.z;
    const c = Math.cos(banco.r), q = Math.sin(banco.r);
    expect(p.an.loop).toBe('sentado');
    expect(p.andar).toBe(banco.y);
    expect(p.p.y).toBeCloseTo(banco.y, 2);
    expect(dx * c - dz * q).toBeCloseTo(0, 2);
    expect(dx * q + dz * c).toBeCloseTo(0.06, 2);
    expect(Math.cos(p.yaw - banco.r)).toBeGreaterThan(0.99);
  };

  d.start(m2);
  expect(run(g, 2, () => d.run!.film)).toBe(true);
  d.run!.skipping = true;
  expect(run(g, 2, () => !d.run!.film)).toBe(true);
  noBanco();
  d.quit();

  // A checkpoint starts without the actor created during the opening scene.
  const praca = L.spots.praca;
  g.player.warp(praca.x, praca.y + 0.05, praca.z, praca.r);
  d.start(m2, false, m2.stages.length - 1);
  expect(run(g, 2, () => g.police!.level > 0)).toBe(true);
  g.police!.clear(true);
  expect(run(g, 2, () => d.run!.cast.has('binho'))).toBe(true);
  noBanco();
  g.player.warp(s.x, s.y + 0.05, s.z, s.r);
  expect(run(g, 3, () => d.run!.film && binho().an.loop !== 'sentado')).toBe(true);
  expect(binho().andar).toBeNull();
});
