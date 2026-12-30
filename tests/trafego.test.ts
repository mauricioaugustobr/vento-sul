import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { Driver } from '../src/actors/driver.ts';
import type { Game } from '../src/game/game.ts';
import type { Lane } from '../src/world/roads.ts';
import { newGame, run } from './headless.ts';

let g: Game;
beforeAll(async () => {
  g = await newGame();
  g.spawnPlayer('teo', 80, 15, 352, 0);
  g.peds!.paused = true;
  g.police!.enabled = false;
  g.traffic!.parking = 0;
  g.preset.cars = 30;
  g.env.time = 8;
  g.env.frozen = true;
}, 60_000);

afterEach(() => {
  vi.restoreAllMocks();
  g.traffic!.reset();
});

function observe(l: Lane) {
  const [x, y, z, tx, tz] = g.net.laneAt(l.id, l.len / 2), e = g.net.edges[l.edge];
  const side = e.hw + e.c.walk / 2 - e.c.lane / 2 - .35;
  g.player.warp(x - tz * side, y + .2, z + tx * side, Math.atan2(tx, tz));
}

const highway = () => g.net.lanes.find(l => l.len > 700 && l.edge >= 0 && g.net.edges[l.edge].cls === 'rod')!;

it('a BR-101 tem tráfego em movimento e intervalos para ultrapassar mesmo no pico', () => {
  const l = highway();
  observe(l);
  g.traffic!.density = 1;
  let frames = 0, count = 0, speed = 0, ahead = 0;
  run(g, 15, () => {
    if (g.time < 5) return false;
    frames++;
    for (const a of g.traffic!.cars) {
      const d = a.brain as Driver;
      if (d && g.net.lanes[d.lane]?.edge === l.edge) {
        if (d.lane === l.id && d.s > l.len / 2 && d.s < l.len / 2 + 140) ahead++;
        speed += a.v.speedAbs * 3.6;
        count++;
      }
    }
    return false;
  });
  expect(count / frames).toBeGreaterThan(1.5);
  expect(count / frames).toBeLessThan(8);
  expect(ahead / frames).toBeLessThan(1.5);
  expect(speed / count).toBeGreaterThan(50);
});

it('a 130 km/h não cria um pelotão à frente do jogador e mantém o sentido oposto', () => {
  const l = highway(), t = g.traffic!;
  const [x, y, z, tx, tz] = g.net.laneAt(l.id, l.len / 2);
  g.player.warp(x, y + .1, z, Math.atan2(tx, tz));
  const car = g.auto('marujo', x, y + .1, z, Math.atan2(tx, tz));
  g.player.sitIn(car);
  car.v.b.b.setLinvel({ x: 36 * tx, y: 0, z: 36 * tz }, true);
  car.v.b.read();
  try {
    // Even if the camera is looking away, the spawn band must leave room.
    vi.spyOn(g, 'unseen').mockReturnValue(true);
    t.density = 1;
    for (let i = 0; i < 20; i++) t.update(.14);
    expect(t.cars.filter(a => (a.brain as Driver).lane === l.id)).toHaveLength(1);
    expect(t.cars.some(a => (a.brain as Driver).lane !== l.id)).toBe(true);
    const moving = t.cars.map(a => a.n);
    t.density = 0;
    t.update(.14);
    expect(t.cars.map(a => a.n)).toEqual(moving);
  } finally {
    g.player.leave(true);
    g.scrap(car);
  }
});
