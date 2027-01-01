import { afterEach, expect, it } from 'vitest';
import { abreCidade } from '../src/world/cidades/index.ts';
import { faixaExterna, horizonte } from '../src/world/horizonte.ts';
import { naRodovia } from '../src/world/leito.ts';
import { SAO_TELMO, SIZE, X0, Z0, usaMapa } from '../src/world/map.ts';
import { naCidade, regiao } from '../src/world/mundo.ts';
import { RoadNet } from '../src/world/roads.ts';
import { RODOVIAS } from '../src/world/rodovias.ts';
import { Sea } from '../src/world/sea.ts';
import { Terrain } from '../src/world/terrain.ts';

afterEach(() => usaMapa(SAO_TELMO));

it('preserva a malha original de São Telmo', () => {
  usaMapa(SAO_TELMO);
  expect(faixaExterna()).toBe(0);
  expect(horizonte({} as Terrain)).toBeNull();
});

it.each(['ouroalto', 'samauma'])('em %s a câmera lê cada triângulo de fora da cidade na mesma altura que a física', async id => {
  await abreCidade(id);
  const ter = new Terrain(new RoadNet()), m = horizonte(ter)!;
  expect(horizonte(ter)).toBe(m);
  expect(faixaExterna()).toBeGreaterThan(0);
  let erro = 0, amostras = 0;
  const { pos, idx } = m;
  for (let k = 0; k < idx.length; k += 3) {
    const a = 3 * idx[k], b = 3 * idx[k+1], c = 3 * idx[k+2];
    const area = (pos[b]-pos[a]) * (pos[c+2]-pos[a+2]) - (pos[c]-pos[a]) * (pos[b+2]-pos[a+2]);
    if (Math.abs(area) < .0001) continue;
    const centro = (i: number) => (pos[a+i] + pos[b+i] + pos[c+i]) / 3;
    const x = centro(0), z = centro(2);
    if (x >= X0 && z >= Z0 && x <= X0 + SIZE && z <= Z0 + SIZE) continue;
    erro = Math.max(erro, Math.abs(centro(1) - ter.y(x, z)));
    amostras++;
  }
  expect(amostras).toBeGreaterThan(6000);
  expect(erro).toBeLessThan(.001);
  expect(ter.y(X0 - 3800, Z0 - 3800)).toBe(-32);
});

it('mantém o mar sob a VS-201 e a pista desimpedida no acesso a Ouro Alto', async () => {
  await abreCidade('ouroalto');
  const ter = new Terrain(new RoadNet()), mar = new Sea(ter);
  const via = RODOVIAS.find(v => v.numero === 'VS-201')!;
  for (const metros of [97730, 98930, 99500]) {
    const p = naCidade('ouroalto', naRodovia(via, metros, 5));
    expect(ter.y(p.x, p.z)).toBe(-32);
    expect(mar.mask(p.x, p.z)).toBeCloseTo(mar.amp);
  }
  const acesso = regiao('ouroalto').acesso;
  let pior = -Infinity;
  for (let i = 1; i < acesso.length; i++) {
    const a = acesso[i-1], b = acesso[i];
    for (let j = 0; j < 4; j++) {
      const p = naCidade('ouroalto', { x: a.x+(b.x-a.x)*j/4, z: a.z+(b.z-a.z)*j/4 });
      if (p.x >= X0 && p.z >= Z0 && p.x <= X0 + SIZE && p.z <= Z0 + SIZE) continue;
      pior = Math.max(pior, ter.y(p.x, p.z) - (a.y+(b.y-a.y)*j/4));
    }
  }
  expect(Number.isFinite(pior)).toBe(true);
  expect(pior).toBeLessThanOrEqual(.01);
});
