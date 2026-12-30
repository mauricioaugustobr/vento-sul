import { beforeAll, expect, it } from 'vitest';
import { Peds } from '../src/actors/peds.ts';
import type { Game } from '../src/game/game.ts';
import { newGame } from './headless.ts';

let g: Game;
beforeAll(async () => {
  g = await newGame();
  const s = g.lay.spots.igreja;
  g.spawnPlayer('teo', s.x, s.y, s.z, s.r);
  g.rnd = () => 0.1;
});

// Offer just one of the city's actual seats so the same place is tried again after a collision.
function seat(kind: 'banco' | 'mesa') {
  const peds = new Peds(g), stands = peds['stands'];
  const spot = [...stands.m.values()].flat().find(s => s.apoio?.inst.n === kind && g.phys.floor(s.x, s.z, s.y + 2.2) < s.y + 1)!;
  stands.m.clear();
  stands.add(spot.x, spot.z, spot);
  peds.pts.m.clear();
  g.player.warp(spot.x + 24, spot.y, spot.z, 0);
  peds.update(1 / 60);
  expect(peds.map.size).toBe(1);
  const [p] = peds.map.keys();
  expect(p.an.loop).toBe('sentado');
  return { peds, p, support: spot.apoio! };
}

it("keeps Binho's bench out of the public seats", () => {
  const bench = g.lay.bancoBinho!;
  expect(bench).toBeTruthy();
  const spots = [...g.peds!['stands'].m.values()].flat();
  expect(spots.some(s => s.loop === 'sentado' && Math.hypot(s.x - bench.x, s.z - bench.z) < 0.9)).toBe(false);
});

it.each(['banco', 'mesa'] as const)('uses the floor of the %s and waits for its return after impact', kind => {
  const { peds, p, support } = seat(kind);
  const i = support.inst;
  expect(p.andar).toBe(i.y);
  expect(!!p.an.assento).toBe(kind === 'mesa');
  p.p.y += 0.25;
  peds.update(1 / 60);
  expect(p.p.y).toBe(i.y);

  const piece = g.debris.break(support, 4, 0, 0)!;
  peds.update(1 / 60);
  expect(p.an.loop).not.toBe('sentado');
  expect(p.andar).toBeNull();
  expect(p.an.assento).toBeNull();
  expect(p.an.mesa).toBe(0);
  peds.reset();
  peds.update(0.21);
  expect(peds.map.size).toBe(0);

  g.debris.heal(g.debris.pieces.indexOf(piece));
  peds.update(0.21);
  expect([...peds.map.keys()].map(q => q.an.loop)).toEqual(['sentado']);
  peds.reset();
});

it('gets up when pushed off a bench or startled at a table', () => {
  const bench = seat('banco');
  bench.p.p.x += 0.5;
  bench.peds.update(1 / 60);
  expect(bench.p.andar).toBeNull();
  expect(bench.p.an.loop).not.toBe('sentado');
  bench.peds.reset();

  const { peds, p } = seat('mesa');
  peds.noise(p.p.x, p.p.z, 5, null);
  expect(p.andar).toBeNull();
  expect(p.an.assento).toBeNull();
  expect(p.an.loop).not.toBe('sentado');
  peds.reset();
});
