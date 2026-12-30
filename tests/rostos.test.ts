import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { INCISIVOS } from '../src/actors/labios.ts';
import { B, RigDef } from '../src/actors/rig.ts';
import { parseGLB } from '../src/gfx/glb.ts';

const elenco = ['teo', 'nando', 'brito', 'binho', 'dico', 'iara', 'kenji', 'valadares', 'zefa'];

it.each(elenco)('%s mantém os olhos articulados e um único jogo de incisivos no close', async id => {
  const b = readFileSync(new URL(`../public/assets/p/${id}.glb`, import.meta.url));
  const meshes = await parseGLB(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  const body = meshes.filter(g => g.name === 'body').sort((a, b) => a.lod - b.lod);
  expect(body.map(g => g.lod)).toEqual([0, 1, 2]);
  const rig = new RigDef(id, body[0]);
  for (const g of body) {
    const label = `${id} LOD ${g.lod}`;
    // The loader adds enamel at close range. Baking it into the GLB would duplicate it.
    const enamel = g.pbr.filter((slot, i) => i % 4 === 2 && slot === 19);
    expect(enamel.length, label).toBe(g.lod === 0 ? INCISIVOS.vertices : 0);

    const eyes = new Set<number>(), lids = new Set<number>();
    for (const i of new Set(g.idx)) {
      const j = 4 * i, v = 3 * i, eye = g.pos[v] > 0 ? B.eyeL : B.eyeR;
      if (g.joints![j] === B.lids) lids.add(eye);
      if (g.pbr[j + 2] !== 16) continue;
      eyes.add(eye);
      expect(g.joints![j], label).toBe(eye);
      expect(g.weights![j], label).toBe(255);
      // The cornea must face out from the pivot that rotates it during a glance.
      const [x, y, z] = rig.J[eye];
      const dot = (g.pos[v] - x) * g.nor[j] + (g.pos[v + 1] - y) * g.nor[j + 1] + (g.pos[v + 2] - z) * g.nor[j + 2];
      expect(dot, label).toBeGreaterThan(0);
    }
    expect(eyes.size, label).toBe(2);
    if (g.lod < 2) expect(lids.size, label).toBe(2);
  }
});
