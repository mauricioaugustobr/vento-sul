import { expect, it } from 'vitest';
import { painel } from '../src/gfx/fleet.ts';
import { U } from '../src/gfx/materials.ts';
import type { Car } from '../src/physics/car.ts';
import { Gearbox } from '../src/physics/engine.ts';
import { ESPORTIVOS } from '../src/physics/esportivos.ts';
import { SPEC } from '../src/physics/specs.ts';

// The dashboard only reads these values. No car mesh or simulation is needed.
function carro(id: string) {
  return { spec: SPEC[id], b: { p: { x: 12, z: -7 } }, speedAbs: 100 / 3.6,
    rpm: 0, box: { gear: 1 }, regenerating: false, dead: false } as Car;
}

it('acende as doze barras conforme o limite de rotação de cada esportivo, independente do velocímetro', () => {
  for (const { id } of ESPORTIVOS) {
    const c = carro(id);
    for (let n = 0; n <= 13; n++) {
      c.rpm = n * c.spec.red / 12;
      painel(c, 'kmh');
      const { z, w } = U.uPainel.value;
      expect(z).toBe((0x06 << 14) | (0x3f << 7) | 0x3f);
      expect((Math.fround(w) >> 6) & 15, id).toBe(Math.min(n, 12));
      expect(w & 63).toBe(1 | 2 | 8);
    }
  }
});

it('mostra as nove marchas em sete segmentos e apenas R ao engatar a ré', () => {
  const c = carro('sp15');
  c.rpm = c.spec.red / 2;
  const marchas = [0, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
  for (const [gear, mascara] of marchas.entries()) {
    c.box.gear = gear;
    painel(c, 'mph');
    const bits = Math.fround(U.uPainel.value.w);
    expect(bits >> 10).toBe(mascara);
    expect((bits >> 6) & 15).toBe(6);
    expect(bits & 63).toBe(1 | 4 | (gear ? 8 : 16));
  }
});

it('usa o giro do rotor nos elétricos de uma marcha e conserva a luz de regeneração', () => {
  for (const { id } of ESPORTIVOS.filter(v => v.motor === 'eletrico')) {
    const c = carro(id), r = .34;
    c.box = new Gearbox(c.spec, r);
    c.regenerating = true;
    for (const n of [0, .5, 1]) {
      const v = n * c.spec.v1 / 3.6;
      c.box.step(1 / 60, { om: v / r, v, r, gas: 0, rev: 0, on: true, burn: false, grounded: true, weak: 1 });
      c.rpm = c.box.rpm;
      painel(c, 'kmh');
      expect(U.uPainel.value.w).toBe((0x06 << 10) | ((n * 12) << 6) | 1 | 2 | 8 | 32);
    }
  }
});

it('apaga o painel ao sair ou quebrar e não deixa barras nem marcha no BYD Seal', () => {
  const c = carro('sp15');
  c.rpm = c.spec.red;
  painel(c, 'kmh');
  const seal = carro('br111');
  seal.rpm = seal.spec.red;
  painel(seal, 'kmh');
  expect(U.uPainel.value.toArray()).toEqual([12, -7, (0x06 << 14) | (0x3f << 7) | 0x3f, 1 | 2 | 8]);
  c.dead = true;
  painel(c, 'kmh');
  expect(U.uPainel.value.w).toBe(0);
  painel(seal, 'kmh');
  painel(null, 'kmh');
  expect(U.uPainel.value.w).toBe(0);
});
