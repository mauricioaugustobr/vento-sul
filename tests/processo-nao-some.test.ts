import { expect, it } from 'vitest';
import { Driver } from '../src/actors/driver.ts';
import { Director } from '../src/game/director.ts';
import { MISSIONS } from '../src/story/missions.ts';
import { newGame, run } from './headless.ts';

it('Processo Não Some permite alcançar o carro e segui-lo até a foto na torre', async () => {
  const g = await newGame({}, 60, 'candangopolis'), s = g.lay.spots.catedral;
  g.spawnPlayer('teo', s.x, s.y, s.z, s.r);
  const dir = g.dir = new Director(g), i = MISSIONS.findIndex(m => m.id === 'v3');
  dir.save.done = MISSIONS.slice(0, i).map(m => m.id);
  g.traffic!.paused = g.peds!.paused = true;
  dir.start(MISSIONS[i], false, 1);
  const r = dir.run!;
  run(g, 0.5);
  const k = r.cars.get('carro')!, a = r.cars.get('alvo')!, D = a.brain as Driver;
  g.player.sitIn(k);
  expect(run(g, 2, () => r.film)).toBe(true);
  r.skipping = true;
  run(g, 15, undefined, 0.1);
  const mk = r.marks.find(m => m.seguir)!;
  expect(r.auto).toBe(false);
  expect(r.failed).toBeNull();
  expect(r.dist(mk.at())).toBeGreaterThan(250);
  expect(D.mode).toBe('parar');

  // Drive east from the cathedral without turning around. The target
  // must stay put until we have reached the Congress intersection.
  const start = mk.at().x;
  g.input.touch.my = 1;
  expect(run(g, 35, () => r.dist(mk.at()) < 60, 0.05)).toBe(true);
  g.input.touch.my = 0;
  expect(D.mode).toBe('rota');
  D.set('parar');
  run(g, 0.2);
  expect(D.mode).toBe('rota');

  // Wait for the car to turn, then put only the player in the return lane.
  // Both vehicles run on their own wheels down the entire avenue.
  const p = a.v.b.p;
  k.v.place(start - 40, p.y + 0.02, k.v.b.p.z, Math.PI / 2);
  expect(run(g, 35, () => mk.at().x < start - 50, 0.1)).toBe(true);
  k.v.place(p.x + 38, p.y + 0.02, p.z, -Math.PI / 2);
  for (let n = 0; n < 1500 && !r.failed && r.stage === 1; n++) {
    const gap = r.dist(mk.at());
    const speed = Math.max(0, a.v.speed + (gap - 38) * 0.8);
    g.input.touch.my = Math.max(-1, Math.min(1, (speed - k.v.speed) * 0.5));
    g.update(0.1);
  }
  g.input.touch.my = 0;
  run(g, 0.2);
  expect(r.failed).toBeNull();
  expect(r.stage).toBe(2);
  expect(Math.abs(p.x - g.lay.spots.torre.x)).toBeLessThan(20);
  expect(r.marks).not.toContain(mk);
  expect(r.marks.some(m => m.kind === 'foto')).toBe(true);
});
