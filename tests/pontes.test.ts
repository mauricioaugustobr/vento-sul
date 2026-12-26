// Every bridge of every city is solid to the eye: from the water below, from the air above and from both sides.
import { Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { groundBatch } from '../src/gfx/chunks.ts';
import { mats } from '../src/gfx/materials.ts';
import { DESTINOS, abreCidade } from '../src/world/cidades/index.ts';
import { Ground } from '../src/world/ground.ts';
import { Layout } from '../src/world/layout.ts';
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';

describe('pontes', () => {
  it.each(DESTINOS.map((d) => d.id))('%s: nenhuma ponte é transparente', async (id) => {
    await abreCidade(id); const net = new RoadNet(), ter = new Terrain(net), lay = new Layout(net, ter), L = net.edges.filter((e) => e.bridge); if (!L.length) return; const chao = groundBatch(new Ground(net, ter, lay).chunks.values(), mats.ground());
    for (const e of L) {
      const h = e.id * 2, util = e.len - e.trim[0] - e.trim[1], vaos = Math.max(1, Math.round(util / 9)), arco = e.ponte === 'arco', fundo = arco ? 9 : 3.2; /* stone arches: under the crown of a span, not inside a pier */ for (const u of [0.22, 0.37, 0.5, 0.63, 0.78]) { const f = arco ? (e.trim[0] + ((Math.floor(u * vaos) + 0.5) * util) / vaos) / e.len : u;  for (const o of [-0.8, -0.3, 0.3, 0.8]) { const [x, z, y] = net.at(h, e.len * f, e.hw * o), olha = (dy: number) => new Raycaster(new Vector3(x, y - fundo * dy, z), new Vector3(0, dy, 0), 0, fundo + 0.4).intersectObject(chao)[0]; expect(olha(1), `${e.name}: por baixo, em ${f}, ${o}`).toBeDefined(); expect(olha(1).point.y, `${e.name}: o fundo fica abaixo da pista`).toBeLessThan(y - 0.05); expect(olha(-1)?.point.y, `${e.name}: por cima`).toBeCloseTo(y, 0); } }
      const s = e.len * 0.45, [dx, dz] = net.dir(h, s); for (const k of [-1, 1]) { const w = e.hw + Math.max(...e.walk) + 3, [x, z, y] = net.at(h, s, w * k); const r = new Raycaster(new Vector3(x, y - 0.12, z), new Vector3(dz * k, 0, -dx * k), 0, w + 1); expect(r.intersectObject(chao)[0], `${e.name}: de lado ${k}`).toBeDefined(); }
    }
  }, 60000);
});
