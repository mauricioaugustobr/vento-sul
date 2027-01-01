import { describe, expect, it } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import type { Person } from '../src/actors/person.ts';
import type { Player } from '../src/actors/player.ts';
import { Grass } from '../src/world/grass.ts';
import { Mesher, T } from '../src/world/ground.ts';
import { N } from '../src/world/map.ts';
import { PREFABS } from '../src/world/prefabs.ts';

const field = { y: (x: number, z: number) => 4 + .03 * x - .02 * z, mask: new Uint8Array((N + 1) ** 2) };
const bio = new Uint8Array(field.mask.length * 4).fill(255);
const house = { n: 'mor_a', x: 9, z: 0, r: .42, s: 1 };

function scene(detail: 'alto' | 'medio' | 'baixo') {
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
  const grass = new Grass(field, { chunks }, [house], bio, detail, false);
  chunks.clear();
  grass.update({ x: 0, z: 0 });
  return grass;
}

describe('grama', () => {
  it.each(['baixo', 'medio', 'alto'] as const)('assenta nas encostas e deixa degraus, calçada, rua e casa livres em %s', (detail) => {
    const { geometry: g } = scene(detail), p = g.getAttribute('iRoot');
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

  it.each(['baixo', 'medio', 'alto'] as const)('a máscara do piso inclinado cobre apenas os tufos que ele intercepta em %s', (detail) => {
    const m = new Mesher(), angle = .63, c = Math.cos(angle), s = Math.sin(angle);
    // Reverse the winding on one triangle and cross several 32-bit
    // boundaries in every terrain cell.
    for (const u of [-1.25, 1.25]) for (const v of [-190, 190]) {
      const x = c * u + s * v, z = c * v - s * u;
      m.v(x, field.y(x, z) + .12, z, 0, 1, 0, 0, 0, 0, T.paver);
    }
    m.tri(0, 1, 2); m.tri(1, 2, 3);
    // More than 2,048 cells away from the path force a buffer resize.
    // The first masks must survive that resize.
    for (const x of [300, 560]) for (const z of [300, 560])
      m.v(x, 5, z, 0, 1, 0, 0, 0, 0, T.lawn);
    m.tri(4, 5, 6); m.tri(5, 6, 7);
    const chunks = new Map([[1, { cx: 0, cz: 0, m }]]);
    const clear = new Grass(field, { chunks: new Map() }, [], bio, detail, false);
    const paved = new Grass(field, { chunks }, [], bio, detail, false);
    const roots = (grass: Grass) => {
      const g = grass.geometry, p = g.getAttribute('iRoot');
      return Array.from({length: g.instanceCount}, (_, i) => Math.abs(c * p.getX(i) - s * p.getZ(i)));
    };
    for (const v of [-103, 0, 107]) {
      const eye = { x: s * v, z: c * v };
      clear.update(eye); paved.update(eye);
      const expected = roots(clear).filter(d => d > 1.45);
      expect(roots(paved)).toEqual(expected);
    }
  });

  it('mantém as raízes no lugar quando a câmera anda e limita o custo no celular', () => {
    const grass = scene('medio'), g = grass.geometry, p = g.getAttribute('iRoot');
    const desktop = scene('alto').geometry;
    const low = scene('baixo').geometry;
    expect(low.index!.count).toBe(9 * 3);
    expect(low.instanceCount).toBeGreaterThan(100);
    expect(low.getAttribute('iRoot').count).toBe(2500);
    expect(low.instanceCount * low.index!.count).toBeLessThan(g.instanceCount * g.index!.count / 2);
    expect(g.index!.count).toBe(15 * 3);
    expect(desktop.index!.count).toBe(21 * 3);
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

  it('inclina cada base com o terreno e com a superfície elevada do gramado', () => {
    const g = scene('alto').geometry, slope = g.getAttribute('iSlope');
    let max = 0;
    for (let i = 0; i < g.instanceCount; i++)
      max = Math.max(max, Math.abs(slope.getX(i) - .03), Math.abs(slope.getY(i) + .02));
    expect(max).toBeLessThan(1 / 254);
    const pos = g.getAttribute('position'), stem = g.getAttribute('aStem');
    for (let i = 0; i < pos.count; i++) if (!pos.getY(i)) {
      expect(pos.getX(i)).toBeCloseTo(stem.getX(i));
      expect(pos.getZ(i)).toBeCloseTo(stem.getY(i));
    }
  });
});

function campo(detail: 'alto' | 'medio' | 'baixo') {
  const grass = new Grass(field, { chunks: new Map() }, [], bio, detail, false);
  grass.update({ x: 0, z: 0 });
  const p = { p: { x: 0, y: 4, z: 0 }, dist: 3 } as Person;
  const hero = { me: p, walker: { mode: 'chao' } } as Player;
  const g = grass.geometry, roots = g.getAttribute('iRoot'), bend = g.getAttribute('iBend');
  const marcas = () => {
    const list: number[][] = [];
    for (let i = 0; i < g.instanceCount; i++) if (bend.getZ(i)) {
      list.push([roots.getX(i), roots.getZ(i), bend.getX(i), bend.getY(i), bend.getZ(i)]);
    }
    return list;
  };
  return { grass, hero, p, marcas };
}

describe.each(['alto', 'medio', 'baixo'] as const)('contato com o gramado no nível %s', (detail) => {
  it('associa a dobra aos tufos atingidos, mesmo após trocar a célula da câmera', () => {
    const { grass, hero, p, marcas } = campo(detail);
    grass.contato(1, hero, [p], []);
    const antes = marcas();
    expect(antes.length).toBeGreaterThan(1);
    for (const [x, z, a, b, t] of antes) {
      expect(Math.hypot(x, z)).toBeLessThan(.55);
      expect(x * a + z * b).toBeGreaterThan(0);
      expect(t).toBe(1);
    }
    grass.update({ x: 5.3, z: 0 });
    expect(marcas()).toEqual(antes);
    grass.contato(2.2, hero, [], []);
    grass.update({ x: 0, z: 0 });
    expect(marcas()).toHaveLength(0);
  });

  it('deixa o gramado intacto sob saltos, pontes e mudanças instantâneas de posição', () => {
    const { grass, hero, p, marcas } = campo(detail);
    hero.walker.mode = 'ar';
    grass.contato(2, hero, [p], []);
    hero.walker.mode = 'chao';
    p.p.y = 7;
    grass.contato(2.1, hero, [p], []);
    expect(marcas()).toHaveLength(0);
    p.p.y = 4; p.p.z = -4;
    grass.contato(2.2, hero, [p], []);
    p.p.z = 4;
    grass.contato(2.3, hero, [p], []);
    expect(marcas().length).toBeGreaterThan(1);
    expect(marcas().every(([,z]) => Math.abs(z) > 3.4)).toBe(true);
  });

  it('varre duas trilhas distintas de pneus, inclusive em baixa taxa de quadros', () => {
    const { grass, hero, marcas } = campo(detail);
    const wheels = [-.9, .9].flatMap(x => [-1.35, 1.35].map(f =>
      ({ touch: true, p: { x, y: 4, z: f - 3 }, d: { w: .26 } })));
    const auto = { kind: 'carro', dist: 4, v: { ground: 4, wheels } } as unknown as Auto;
    grass.contato(1, hero, [], [auto]);
    for (const { p } of wheels) p.z += 6;
    grass.contato(1.1, hero, [], [auto]);
    const afetados = marcas();
    expect(afetados.every(([x]) => Math.abs(Math.abs(x) - .9) < .39)).toBe(true);
    for (const s of [-1, 1]) {
      expect(afetados.filter(([x,z]) => x * s > 0 && Math.abs(z) < 1)).not.toHaveLength(0);
    }
  });

  it('ao empinar a moto, só pressiona o capim no contato do pneu traseiro', () => {
    const { grass, hero, marcas } = campo(detail);
    const wheels = [-1, 1].map(z => ({ touch: z < 0, p: { x: .27, y: 4, z }, d: { w: .17 } }));
    const moto = { kind: 'moto', dist: 2, v: { ground: 1, wheels } } as unknown as Auto;
    grass.contato(1, hero, [], [moto]);
    expect(marcas().length).toBeGreaterThan(0);
    expect(marcas().every(([x,z]) => Math.hypot(x - .27, z + 1) < .334)).toBe(true);
  });
});
