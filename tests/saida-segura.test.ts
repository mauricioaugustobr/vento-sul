import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import { exitAt, pierAt } from '../src/actors/embarque.ts';
import type { Game } from '../src/game/game.ts';
import { LAYER, mask, RAPIER } from '../src/physics/world.ts';
import { level, newGame, run } from './headless.ts';

let g: Game, x: number, y: number, z: number, a: Auto;
let obstacle: RAPIER.Collider | null = null;
beforeAll(async () => {
  g = await newGame();
  g.traffic!.density = g.traffic!.parking = 0;
  [x, y, z] = level(g);
  g.spawnPlayer('teo', x + 3, y + 0.05, z, 0);
  run(g, 0.5);
}, 90000);

afterEach(() => {
  const p = g.player;
  p.script = null; p.control = true;
  p.warp(x + 3, y + 0.05, z, 0);
  if (obstacle) g.phys.w.removeCollider(obstacle, false);
  obstacle = null;
  g.scrap(a);
  run(g, 0.1);
});

function drive(id: string, cx: number, cy: number, cz: number) {
  g.player.warp(cx + 3, cy + 0.1, cz, 0);
  a = g.auto(id, cx, cy, cz, 0);
  run(g, 0.5);
  g.player.sitIn(a);
  run(g, 0.3);
}

/** Check the actual walker capsule before physics has time to push it out. */
function expectClear() {
  const w = g.player.walker;
  const groups = mask(LAYER.body, LAYER.world | LAYER.car | LAYER.prop | LAYER.loose | LAYER.guarda);
  const hit = g.phys.w.intersectionWithShape(w.body.translation(), w.body.rotation(), w.col.shape, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups, w.col);
  const collision = !hit ? null : hit.handle === obstacle?.handle ? 'edificação' : hit.parent()?.handle === a.v.b.b.handle ? 'próprio veículo' : 'outro obstáculo';
  expect(collision, 'a cápsula precisa estar livre após o desembarque').toBeNull();
}

function leave() {
  const p = g.player;
  p.leave();
  if (p.enter) expect(run(g, 3, () => !p.enter)).toBe(true);
  expect(p.auto).toBeNull();
  expect(p.me.auto).toBeNull();
  expect(p.walker.enabled).toBe(true);
  expectClear();
}

function moveAway() {
  const p = g.player, start = { ...p.walker.p }, center = a.v.b.p;
  const dx = start.x - center.x, dz = start.z - center.z, d = Math.hypot(dx, dz);
  expect(d).toBeGreaterThan(0.2);
  p.control = false;
  p.script = { x: start.x + 5 * dx / d, z: start.z + 5 * dz / d, speed: 2.4 };
  run(g, 1);
  expect(Math.hypot(p.walker.p.x - start.x, p.walker.p.z - start.z)).toBeGreaterThan(1);
  expectClear();
}

describe('Desembarque em espaço livre', () => {
  for (const id of ['ferrao', 'hum']) {
    it(id + ' permite caminhar mesmo com uma marquise à altura da cabeça', () => {
      drive(id, x, y + 0.05, z);
      // The door swings freely below the overhang but the player cannot stand there.
      obstacle = g.phys.bloco([[x + a.v.model.W / 2 + 0.55, y + 1.94, z, 0.51, 0.65, 3, 0]]);
      run(g, 0.1);
      leave();
      moveAway();
      expect(g.player.walker.mode).toBe('chao');
    });
  }

  it('sai pelo canto livre de uma garagem estreita com teto baixo e pilares', () => {
    drive('hum', x, y + 0.05, z);
    const w = a.v.model.W / 2, l = a.v.model.L / 2;
    obstacle = g.phys.bloco([
      [x, y + 2.45, z, 3, 0.1, 5, 0],
      ...[-1, 1].flatMap(sign => [
        [x + sign * (w + 0.18), y + 1.2, z, 0.08, 1.2, l + 0.1, 0],
        [x, y + 1.2, z + sign * (l + 0.35), 0.08, 1.2, 0.08, 0],
      ]),
    ]);
    run(g, 0.1);
    leave();
    expect(Math.abs(g.player.walker.p.y - y)).toBeLessThan(0.2);
    moveAway();
  });

  it('permite nadar ao sair da traineira em mar aberto, sem atravessar o casco', () => {
    const s = g.lay.spots.cais;
    drive('traineira', s.x, -0.34, s.z + 130);
    expect(pierAt(a, 0)).toBeNull();
    leave();
    moveAway();
    expect(g.player.walker.mode).toBe('agua');
  });
  it('descarta um vão fechado mesmo quando cabe uma pessoa em pé junto à porta', () => {
    drive('marujo', x, y + 0.05, z);
    const sx = Math.sign(a.seats[0].p[0]) || 1;
    const door = x + sx * (a.v.model.W / 2 + .48), seatZ = z + a.seats[0].p[2];
    obstacle = g.phys.bloco([
      [door + sx * .42, y + 1.1, seatZ, .06, 1.1, .54, 0],
      ...[-1, 1].map(sign => [door, y + 1.1, seatZ + sign * .42, .44, 1.1, .06, 0]),
    ]);
    run(g, .12);
    expect(g.player.walker.fits(door, y + .02, seatZ)).toBe(true);
    g.player.leave(true);
    expectClear();
    moveAway();
  });
  it('acha uma saída diagonal quando há pilares em ambos os lados e nas duas pontas', () => {
    drive('marujo', x, y + 0.05, z);
    const w = a.v.model.W / 2, l = a.v.model.L / 2;
    obstacle = g.phys.bloco([
      [x, y + 2.3, z, 5, 0.1, 6, 0],
      ...[-1, 1].flatMap(sign => [
        [x + sign * (w + 1.9), y + 1.1, z, 1.8, 1.1, l + 0.4, 0],
        [x, y + 1.1, z + sign * (l + 1.9), w + 0.4, 1.1, 1.8, 0],
      ]),
    ]);
    run(g, 0.1);
    leave();
    moveAway();
  });
  for (const id of ['espuma', 'arraia', 'traineira']) {
    it('o fundo do mar não transforma a saída de ' + id + ' em salto de paraquedas', () => {
      const s = g.lay.spots.cais;
      drive(id, s.x, 0.1, s.z + 150);
      expect(g.sea.isWater(s.x, s.z + 150)).toBe(true);
      expect(exitAt(a, 0).high).toBeLessThan(2);
      const jumps = g.player.stats.saltos;
      leave();
      expect(g.player.stats.saltos).toBe(jumps);
      expect(g.player.walker.mode).not.toBe('queda');
      moveAway();
      expect(g.player.walker.mode).toBe('agua');
    });
  }

  for (const id of ['andorinha', 'beijaflor']) {
    it('salta de ' + id + ' em voo sem ficar preso na aeronave', () => {
      drive(id, x, y + 60, z);
      leave();
      const w = g.player.walker, start = w.p.y;
      expect(w.mode).toBe('queda');
      run(g, 1);
      expectClear();
      expect(w.mode).toBe('queda');
      expect(start - w.p.y).toBeGreaterThan(2);
    });
  }
});
