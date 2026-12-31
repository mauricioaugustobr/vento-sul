import { expect, it } from 'vitest';
import { make } from '../src/audio/make.ts';
import { MOTORES, giros } from '../src/audio/motores.ts';
import { FROTA } from '../src/physics/frota.ts';
import { Audio } from '../src/core/audio.ts';
import type { Game } from '../src/game/game.ts';

function render(id: string) {
  const perfil = MOTORES[id];
  return make({ id: 1, kind: 'motor', name: 'm_' + id, motor: { ...perfil, kind: 'carro', perfil } });
}

it('cobre os 110 carros com três rotações distintas, sem saturação ou deslocamento DC', () => {
  expect(FROTA).toHaveLength(110);
  expect(Object.keys(MOTORES).sort()).toEqual(FROTA.map(c => c.id).sort());
  const assinaturas = new Set<string>();
  for (const { id } of FROTA) {
    const p = MOTORES[id], { out, rate } = render(id);
    const [lo, mid, hi] = giros(p);
    expect(0 < lo && lo < mid && mid < hi && hi < p.red, id).toBe(true);
    expect(out).toHaveLength(3);
    assinaturas.add([p.familia, p.cyl, p.litros, p.tubo, p.caixa, p.aspereza, p.tone].join('/'));
    for (const x of out) {
      expect(x.length / rate).toBeGreaterThan(.7);
      let dc = 0, energia = 0, pico = 0;
      for (let i = 0; i < x.length; i++) {
        dc += x[i]; energia += x[i] * x[i]; pico = Math.max(pico, Math.abs(x[i]));
      }
      expect(pico, id).toBeLessThan(.95);
      expect(Math.abs(dc / x.length), id).toBeLessThan(.00001);
      expect(Math.sqrt(energia / x.length), id).toBeGreaterThan(.12);
    }
  }
  expect(assinaturas.size).toBe(110);
}, 30000);

it('produz uma descarga por cilindro em cada ciclo de duas voltas', () => {
  for (const id of ['br013', 'br001', 'br099', 'br103']) {
    const p = MOTORES[id], { out, rate } = render(id), x = out[1];
    const ciclos = Math.round(x.length * giros(p)[1] / rate / 120);
    function amplitude(ordem: number) {
      let re = 0, im = 0;
      const passo = 2 * Math.PI * ciclos * ordem / x.length;
      for (let i = 0; i < x.length; i++) {
        re += x[i] * Math.cos(passo * i);
        im += x[i] * Math.sin(passo * i);
      }
      return Math.hypot(re, im);
    }
    const vizinho = Math.max(amplitude(p.cyl - 1), amplitude(p.cyl + 1));
    expect(amplitude(p.cyl), id).toBeGreaterThan(vizinho * 3);
  }
});

it('o elétrico parte sem lenta e o compressor dos turbos é uma camada separada', () => {
  expect(MOTORES.br100).toMatchObject({ familia: 'eletrico', idle: 0, cyl: 0 });
  expect(giros(MOTORES.br100)[0]).toBeGreaterThan(0);
  const { out } = make({ id: 2, kind: 'loop', name: 'compressor' });
  expect(out[0].some(x => x > .2)).toBe(true);
  expect(out[0].every(Number.isFinite)).toBe(true);
});

it('limita os motores gerados em memória sem expulsar sons dos carros antigos', () => {
  const a = new Audio({} as Game), antigos = [{}] as AudioBuffer[];
  a['give']('motor:m_hum', antigos);
  for (const { id } of FROTA) a['give']('motor:m_' + id, []);
  expect(a['bank'].get('motor:m_hum')).toBe(antigos);
  expect(a['bank'].size).toBe(17);
  expect(a['bank'].has('motor:m_br110')).toBe(true);
});
