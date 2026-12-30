import { expect, it } from 'vitest';
import { abreCidade } from '../src/world/cidades/index.ts';
import { Layout } from '../src/world/layout.ts';
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';

it.each(['novaneblina', 'candangopolis'])('%s mantém bancos e pés de quem senta fora da pista', async (id) => {
  await abreCidade(id);
  const net = new RoadNet(), lay = new Layout(net, new Terrain(net));
  const bancos = lay.inst.filter(o => o.n === 'banco');
  const [w, d] = lay.meias('banco');
  expect(bancos.length).toBeGreaterThan(0);
  for (const banco of bancos) {
    // Check the ends as well as both seats and the space in front of them.
    for (const u of [-w, -.42, 0, .42, w]) for (const v of [-d, .06, d, .78]) {
      const [x, z] = lay.local(banco, u, v);
      expect(lay.roadDist(x, z, false), `banco em ${banco.x}, ${banco.z}`).toBeGreaterThan(0);
    }
  }
});
