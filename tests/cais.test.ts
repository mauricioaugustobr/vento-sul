import { beforeAll, describe, expect, it, vi } from 'vitest';
import { pierAt } from '../src/actors/embarque.ts';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { newGame, run } from './headless.ts';

let g: Game;
beforeAll(async () => {
  g = await newGame();
  const s = g.lay.spots.cais;
  g.spawnPlayer('teo', s.x, s.y + 0.05, s.z, s.r);
  g.dir = new Director(g);
  g.dir.load({ ...fresh(), x: s.x, y: s.y, z: s.z, time: 11 });
  g.dir.couple('teo');
  run(g, 2);
}, 90000);

function walk(x: number, z: number) {
  const p = g.player;
  p.control = false; p.script = { x, z, speed: 4.5 };
  const reached = run(g, 26, () => !p.script || p.walker.mode === 'agua');
  p.control = true; p.script = null;
  expect(reached && Math.hypot(p.x - x, p.z - z) < 0.6, 'caminho a pé até ' + x + ', ' + z).toBe(true);
  expect(p.walker.mode).toBe('chao');
}
function useVehicle() { g.input.tap('veiculo', true); g.update(1 / 30); g.input.tap('veiculo', false); }

describe('Cais da Marina de São Telmo', () => {
  it('sinaliza a entrada e mantém dez embarcações com saídas livres dos cinco píeres', () => {
    const s = g.lay.spots.cais;
    expect(g.dir!.places.some(q => q.kind === 'marina' && q.x === s.x && q.z === s.z)).toBe(true);
    expect(g.sea.isWater(s.x, s.z)).toBe(false);
    const lots = g.frota.lots.filter(l => l.v.key.startsWith('cais-'));
    expect(g.lay.cais).toHaveLength(5);
    expect(lots.map(l => l.a?.id).sort()).toEqual([
      'arraia', 'arraia', 'arraia', 'arraia', 'espuma', 'espuma', 'espuma', 'espuma', 'traineira', 'traineira',
    ]);
    for (const { a } of lots) {
      const v = a!.v, b = v.b.p;
      expect(b.y).toBeCloseTo(-0.34, 1);
      expect(pierAt(a!, 0)).not.toBeNull();
      for (const { a: other } of lots) if (a !== other) {
        expect(Math.abs(b.x - other!.v.b.p.x)).toBeGreaterThan((v.model.W + other!.v.model.W) / 2 + 1);
      }
      for (const side of [-1, 1]) for (let dz = -v.model.L / 2; dz < 95; dz += 2) {
        const x = b.x + side * v.model.W / 2, z = b.z + dz;
        expect(g.sea.isWater(x, z) && g.ter.y(x, z) < -2).toBe(true);
      }
    }
  });
  it('acompanha a ondulação sem deixar a embarcação à deriva', () => {
    const a = g.frota.lot('cais-3-arraia')!.a!;
    const p = { ...a.v.b.p }, draw = vi.spyOn(a.look, 'pose');
    run(g, .08);
    const pose = draw.mock.calls.at(-1)![0].clone();
    run(g, 1.13);
    expect(draw.mock.calls.at(-1)![0].equals(pose)).toBe(false);
    draw.mockRestore();
    expect(a.v.b.p).toMatchObject(p);
    expect(a.v.b.b.isSleeping()).toBe(true);
  });
  for (const [index, id] of [[0, 'traineira'], [0, 'espuma'], [1, 'arraia'], [3, 'arraia'], [3, 'espuma'], [4, 'espuma'], [4, 'arraia']] as const) {
    it('píer ' + index + ' — ' + id + ' permite embarcar, trocar de piloto, desembarcar a seco e navegar', () => {
      const s = g.lay.spots.cais, p = g.player, pier = g.lay.cais[index];
      p.warp(s.x, s.y + 0.05, s.z, s.r); g.dir!.couple('teo'); run(g, 0.4);
      const a = g.frota.lot('cais-' + index + '-' + id)!.a!, start = a.v.b.p.z;
      if (pier.x !== s.x) walk(pier.x, s.z);
      walk(pier.x, start);
      expect(p.near?.a === a).toBe(true);
      useVehicle();
      expect(run(g, 8, () => p.auto === a && g.par!.aboard)).toBe(true);
      expect(a.driver?.id).toBe('teo');
      expect(a.stolen).toBe(false);
      expect(g.par!.swap()).toBe(true);
      expect(a.driver?.id).toBe('nando');
      useVehicle(); run(g, 1.2);
      expect(p.auto).toBeNull();
      expect(g.par!.p.auto).toBeNull();
      expect(p.walker.mode).toBe('chao');
      expect(p.y).toBeCloseTo(pier.y, 1);
      expect(g.par!.p.p.y).toBeGreaterThan(1);
      useVehicle();
      expect(run(g, 8, () => p.auto === a && g.par!.aboard)).toBe(true);
      g.input.touch.my = 1;
      const clear = run(g, 16, () => a.v.b.p.z > pier.z + pier.len + 8);
      g.input.touch.my = 0;
      expect(clear).toBe(true);
      expect(pierAt(a, 0)).toBeNull();
      expect(a.driver?.id).toBe('nando');
      expect(g.sea.isWater(p.x, p.z)).toBe(true);
      expect(a.v.speedAbs).toBeGreaterThan(3);
    }, 60000);
  }
});
