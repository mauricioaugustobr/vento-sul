import { describe, expect, it } from 'vitest';
import { Grass } from '../src/world/grass.ts';
import { Mesher, T } from '../src/world/ground.ts';
import { N } from '../src/world/map.ts';
import { PREFABS } from '../src/world/prefabs.ts';

const field = { y: (x: number, z: number) => 4 + .03 * x - .02 * z, mask: new Uint8Array((N + 1) ** 2) };
const bio = new Uint8Array(field.mask.length * 4).fill(255);
const house = { n: 'mor_a', x: 9, z: 0, r: .42, s: 1 };

function scene(small: boolean) {
  const m = new Mesher();
  function strip(x0: number, x1: number, k: number, dy: number) {
    const a = m.pos.length / 3;
    for (const x of [x0, x1]) for (const z of [-30, 30]) {
      m.v(x, field.y(x, z) + dy, z, 0, 1, 0, 0, 0, 0, k);
    }
    m.tri(a, a + 1, a + 2); m.tri(a + 1, a + 3, a + 2);
  }
  strip(-16, -2, T.lawn, .15);
  strip(-11, -10.5, T.stairs, .29);
  strip(-4, -2, T.paver + 32, .17);
  strip(-2, 2, T.rua, 0);
  const chunks = new Map([[1, { cx: 0, cz: 0, m }]]);
  const grass = new Grass(field, { chunks }, [house], bio, small, false);
  chunks.clear();
  grass.update({ x: 0, z: 0 });
  return grass;
}

describe('grama', () => {
  it('assenta no gramado elevado e na encosta e deixa degraus, calçada, rua e casa livres', () => {
    const { geometry: g } = scene(false), p = g.getAttribute('iRoot');
    const { w, d } = PREFABS[house.n], c = Math.cos(house.r), s = Math.sin(house.r);
    let lawns = 0, wild = 0, err = 0;
    for (let i = 0; i < g.instanceCount; i++) {
      const x = p.getX(i), z = p.getZ(i), dx = x - house.x, dz = z - house.z;
      if ((x >= -11 && x <= -10.5) || (x >= -4 && x <= 2)) throw new Error(`piso invadido em ${x}, ${z}`);
      if (Math.abs(dx * c - dz * s) < w / 2 && Math.abs(dx * s + dz * c) < d / 2) throw new Error('casa invadida');
      const lawn = x > -16 && x < -2;
      if (lawn) lawns++; else wild++;
      err = Math.max(err, Math.abs(field.y(x, z) + (lawn ? .15 : 0) - p.getY(i)));
    }
    expect(lawns).toBeGreaterThan(100);
    expect(wild).toBeGreaterThan(100);
    expect(err).toBeLessThan(.00001);
  });

  it('mantém as raízes no lugar quando a câmera anda e limita o custo no celular', () => {
    const grass = scene(true), g = grass.geometry, p = g.getAttribute('iRoot');
    const desktop = scene(false).geometry;
    expect(g.instanceCount * g.index!.count).toBeLessThan(desktop.instanceCount * desktop.index!.count / 3);
    const roots = () => Array.from({ length: g.instanceCount }, (_, i) =>
      [p.getX(i), p.getY(i), p.getZ(i), p.getW(i)]).filter(([x]) => x > -5 && x < 10);
    const before = roots();
    expect(before.length).toBeGreaterThan(0);
    grass.update({ x: 5.2, z: 0 });
    expect(roots()).toEqual(before);
    grass.update({ x: 5000, z: 0 });
    expect(g.instanceCount).toBe(0);
  });
});
