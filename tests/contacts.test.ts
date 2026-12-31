import { describe, expect, it } from 'vitest';
import { SceneryContacts, type Placed } from '../src/world/contacts.ts';
import type { Inst } from '../src/world/layout.ts';
import { PREDIOS } from '../src/world/predios.ts';

function object(n: string, x = 0, y = 0): Inst {
  return { n, x, y, z: 0, r: 0, s: 1, c1: 0, c2: 0, seed: .3 };
}
function batch(...items: Inst[]): Placed {
  const slot = Int32Array.from(items, (_, i) => items.length - 1 - i);
  return { items, slot, hidden: new Uint8Array(items.length) };
}
const eye = { x: 0, y: 1.75, z: 2 };
const flat = { y: () => 0 };

describe('sombra de contato do cenário', () => {
  it('acompanha o índice real do poste ao cair e ao reaparecer', () => {
    const props = batch(object('poste_s'), object('banco', 3));
    const view = new SceneryContacts(props, batch(), flat, false);
    const mesh = view.shadow.mesh;
    view.update(eye);
    expect(view.shadow.n).toBe(2);
    props.hidden[props.slot[0]] = 1;
    view.update(eye);
    expect(view.shadow.n).toBe(1);
    expect(mesh.geometry.getAttribute('iP').getX(0)).toBe(3);
    props.hidden[props.slot[1]] = 1;
    view.update(eye);
    expect(mesh.visible).toBe(false);
    props.hidden.fill(0);
    view.update(eye);
    expect(mesh.visible).toBe(true);
    expect(view.shadow.n).toBe(2);
  });

  it('assenta a árvore na encosta e mantém o vaso no passeio elevado', () => {
    const plants = batch(object('arv_a', 0, -.18), object('vaso', 0, .15));
    const slope = { y: (x: number, z: number) => x * .14 - z * .22 };
    const view = new SceneryContacts(batch(), plants, slope, false);
    view.update(eye);
    const geometry = view.shadow.mesh.geometry;
    const a = geometry.getAttribute('iN'), p = geometry.getAttribute('iP');
    expect(a.getX(0)).toBeCloseTo(-.14);
    expect(a.getY(0)).toBeCloseTo(.22);
    expect(p.getY(0)).toBeCloseTo(.006);
    expect(p.getY(1)).toBeCloseTo(.156);
    expect(Math.abs(a.getY(1))).toBe(0);
  });

  it('reduz a distância no perfil leve e retira a sombra ao afastar a câmera', () => {
    const plants = batch(object('coq_b', 31));
    const normal = new SceneryContacts(batch(), plants, flat, false);
    const small = new SceneryContacts(batch(), plants, flat, true);
    normal.update(eye);
    small.update(eye);
    expect(normal.shadow.n).toBe(1);
    expect(small.shadow.n).toBe(0);
    normal.update({ ...eye, x: 301 });
    expect(normal.shadow.n).toBe(0);
    expect(normal.shadow.mesh.visible).toBe(false);
  });

  it('acompanha as quatro paredes de uma fachada girada e deixa livres os pilotis', () => {
    const house = { ...object('pre_a', 2), r: Math.PI / 2, s: .8 };
    const props = batch(house, object('pre_c', 18));
    const view = new SceneryContacts(props, batch(), flat, false);
    view.update(eye);
    expect(view.shadow.n).toBe(4);
    const { zc, w, d } = PREDIOS.pre_a;
    const p = view.shadow.mesh.geometry.getAttribute('iP');
    for (const i of [0, 2]) {
      const sign = i === 0 ? -1 : 1;
      expect(p.getX(i)).toBeCloseTo(house.x + (zc + sign * d / 2) * house.s);
      expect(p.getZ(i)).toBeCloseTo(0);
      expect(p.getX(i + 1)).toBeCloseTo(house.x + zc * house.s);
      expect(p.getZ(i + 1)).toBeCloseTo(-sign * w / 2 * house.s);
    }
  });
});
