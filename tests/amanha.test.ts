import { beforeAll, expect, it } from 'vitest';
import { grupos } from '../src/core/assets.ts';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { destinos } from '../src/game/taxi.ts';
import { Gps } from '../src/ui/gps.ts';
import { ICONS } from '../src/ui/icons.ts';
import { COL, museuPin } from '../src/ui/minimap.ts';
import { AMANHA } from '../src/world/amanha.ts';
import { newGame, run } from './headless.ts';

let g: Game;
const { x, y, z, taxi, entrada, vaga } = AMANHA;
beforeAll(async () => {
  g = await newGame();
  const s = g.lay.spots.zefa;
  g.spawnPlayer('teo', s.x, s.y + .04, s.z, s.r);
  g.dir = new Director(g);
  g.dir.load({ ...fresh(), x: s.x, y: s.y, z: s.z, time: 11 });
  g.dir.couple('teo');
  g.traffic!.paused = true;
  run(g, .6);
}, 90000);

function walk(to: number, lane: number = z) {
  const p = g.player;
  const dt = Math.abs(p.x - to) / 4.5 + 6;
  p.control = false;
  p.script = { x: to, z: lane, speed: 4.5 };
  run(g, dt, () => !p.script || p.walker.mode === 'agua');
  p.control = true; p.script = null;
  expect(Math.hypot(p.x - to, p.z - lane), 'destino ' + [to, lane] + ', parou em ' + [p.x, p.pos.y, p.z]).toBeLessThan(.65);
  expect(p.walker.mode).toBe('chao');
}

it('marca a entrada do Museu do Amanhã no GPS e deixa o táxi na calçada da orla', () => {
  const pin = museuPin(g.lay.spots)!;
  expect(pin).toMatchObject({ name: 'Museu do Amanhã', x: entrada, z });
  expect(ICONS[pin.n]).toBeTruthy();
  expect(museuPin({})).toBeNull();
  const gps = new Gps();
  gps.update(g, 1, { ...pin, y }, COL.way);
  expect(gps.pts.length).toBeGreaterThan(4);
  expect(gps.pts.slice(-2)).toEqual([entrada, z]);
  const stop = destinos(g).find(d => d.ponto === g.lay.spots.taxiAmanha);
  expect(stop?.ponto).toMatchObject({ x: taxi, z });
  expect(g.lay.roadDist(taxi, z, false)).toBeGreaterThan(1);
  expect(g.lay.roadDist(taxi, z, true)).toBeLessThan(0);
  expect(stop?.ponto.y).toBeCloseTo(g.phys.floor(taxi, z, y + 1.6), 1);
});

it('permite atravessar a praça, o salão e a saída para o espelho de água a pé', () => {
  g.player.warp(taxi, y + .12, z, Math.PI / 2);
  walk(entrada);
  walk(x);
  walk(x + 110);
  expect(g.player.pos.y).toBeCloseTo(y, 1);
}, 60000);

it('reserva a área do cais, mantendo o mar navegável ao redor e o modelo só em São Telmo', () => {
  expect(grupos('saotelmo')).toContain('x_saotelmo');
  expect(grupos('guanabela')).not.toContain('x_saotelmo');
  expect(g.sea.isWater(x, z)).toBe(false);
  expect(g.sea.isWater(AMANHA.cais[1] + 3, z)).toBe(true);
  for (const side of [-1, 1]) {
    expect(g.sea.isWater(x, z + side * 41)).toBe(false);
    expect(g.sea.isWater(x, z + side * 46)).toBe(true);
    expect(g.phys.floor(x, z + side * 39, y + 1)).toBeCloseTo(y, 1);
  }
});

it('ambas as escadas ligam a areia ao piso do píer', () => {
  for (const side of [-1, 1]) {
    const lane = z + side * 15.54;
    g.player.warp(852, g.ter.y(852, lane) + .08, lane, Math.PI / 2);
    walk(868, lane);
    expect(g.player.pos.y).toBeCloseTo(y, 1);
  }
}, 30000);

it('traz um BYD Seal dirigível na vaga da entrada, com a saída voltada para a avenida', () => {
  const p = g.player;
  p.warp(vaga, y + .06, z + 3.85, -Math.PI / 2);
  run(g, 1);
  const a = g.frota.lot('seal')?.a;
  expect(a?.id).toBe('br111');
  expect(a!.v.b.f.x).toBeLessThan(-.95);
  expect(a!.v.b.p.y).toBeGreaterThan(y - .05);
  g.input.tap('veiculo', true); g.update(1 / 30); g.input.tap('veiculo', false);
  expect(run(g, 6, () => p.auto === a)).toBe(true);
  expect(p.auto?.id).toBe('br111');
  expect(g.autos.filter(c => c.id === 'br111' && Math.hypot(c.v.b.p.x - vaga, c.v.b.p.z - z) < 10)).toHaveLength(1);
}, 20000);
