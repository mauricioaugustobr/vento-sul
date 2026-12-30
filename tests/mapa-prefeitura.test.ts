import { expect, it } from 'vitest';
import { Director } from '../src/game/director.ts';
import { Gps } from '../src/ui/gps.ts';
import { ICONS } from '../src/ui/icons.ts';
import { COL, prefeituraPin } from '../src/ui/minimap.ts';
import { newGame } from './headless.ts';

it('marca a Prefeitura do Rio sem cobrir serviços e leva o GPS dos Arcos à entrada', async () => {
  const g = await newGame({}, 60, 'guanabela'), { arcos, prefeitura } = g.lay.spots;
  g.spawnPlayer('teo', arcos.x, arcos.y, arcos.z, arcos.r);
  const d = g.dir = new Director(g), pin = prefeituraPin(g.lay.spots)!;
  expect(pin).toMatchObject({ x: prefeitura.x, z: prefeitura.z, name: 'Prefeitura do Rio de Janeiro' });
  expect(ICONS[pin.n]).toBeTruthy();
  // Smallest opening zoom on the map is 0.35 px per metre, with 25 px badges.
  for (const q of d.places) expect(Math.hypot(q.x - pin.x, q.z - pin.z) * 0.35).toBeGreaterThanOrEqual(25);
  const gps = new Gps();
  gps.update(g, 1, { x: pin.x, y: 0, z: pin.z }, COL.way);
  expect(gps.pts.length).toBeGreaterThan(4);
  expect(gps.pts.slice(-2)).toEqual([prefeitura.x, prefeitura.z]);
});
