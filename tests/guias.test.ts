import { expect, it } from 'vitest';
import { lerp } from '../src/core/math.ts';
import { abreCidade } from '../src/world/cidades/index.ts';
import { Ground, KERB } from '../src/world/ground.ts';
import { Layout } from '../src/world/layout.ts';
import { CELL } from '../src/world/map.ts';
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';
import { raios } from './raios.ts';

async function rua(id: string) {
  await abreCidade(id);
  const net = new RoadNet(), ter = new Terrain(net), lay = new Layout(net, ter);
  const { solid } = new Ground(net, ter, lay);
  return { net, ter, lay, cast: raios(solid.pos, solid.idx) };
}

it('nas ladeiras a guia acompanha a rua, tem chanfro e a calçada encontra a quadra sem degrau', async () => {
  const { net, ter, lay, cast } = await rua('ouroalto');
  const altura = (x: number, z: number, y: number) => 1 - cast(x, y + 1, z, 0, -1, 0, 2)[0];
  let guias = 0, juntas = 0;
  for (const e of net.edges) {
    if (e.bridge) continue;
    for (let i = 1; i + 1 < e.s.length; i++) for (const lado of [-1, 1]) {
      const s = e.s[i];
      if (!e.walk[lado > 0 ? 0 : 1] || s < e.trim[0] + 1 || s > e.len - e.trim[1] - 1) continue;
      const [x, z, y] = net.at(e.id * 2, s, lado * e.hw);
      if (Math.abs(ter.y(x, z) - y) < 0.04) continue;
      const h = (u: number) => altura(x + (x - e.p[i][0]) * u / e.hw, z + (z - e.p[i][1]) * u / e.hw, y);
      expect(h(-0.1), e.name).toBeCloseTo(0, 2);
      expect(h(0.005), e.name).toBeCloseTo(KERB - 0.02, 2);
      expect(h(0.1), e.name).toBeCloseTo(KERB, 2);
      guias++;
    }
  }

  // Compare both sides of a joint where a single straight panel would
  // have missed the terrain by at least three centimetres.
  for (const b of lay.blocks) for (let i = 0; i < b.inner.length; i++) {
    const a = b.inner[i], c = b.inner[(i + 1) % b.inner.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
    for (const k of [0, 1]) {
      const lo = Math.min(a[k], c[k]), hi = Math.max(a[k], c[k]);
      for (let q = Math.ceil(lo / CELL) * CELL; q < hi; q += CELL) {
        const t = (q - a[k]) / (c[k] - a[k]);
        if (t < 0.1 || t > 0.9) continue;
        const x = a[0] + dx * t, z = a[1] + dz * t, y = ter.y(x, z);
        if (Math.abs(y - lerp(ter.y(...a), ter.y(...c), t)) < 0.03) continue;
        const h = (s: number) => altura(x + s * dz / L, z - s * dx / L, y);
        const esquerda = h(-0.003), direita = h(0.003);
        expect(Math.min(esquerda, direita)).toBeGreaterThan(-0.4);
        expect(Math.abs(esquerda - direita), `${x}, ${z}`).toBeLessThan(0.005);
        juntas++;
      }
    }
  }
  expect(guias).toBeGreaterThan(20);
  expect(juntas).toBeGreaterThan(100);
});

it('as duas calçadas da Ponte da Guanabela ficam sobre o tabuleiro e têm fundo', async () => {
  const { net, cast } = await rua('guanabela');
  const e = net.edges.find(e => e.bridge && e.name === 'Ponte da Guanabela')!;
  for (const lado of [1, -1]) for (const t of [0.28, 0.6, 0.73]) {
    const [x, z, y] = net.at(e.id * 2, e.len * t, (e.hw + 1.4) * lado);
    const cima = cast(x, y + 1, z, 0, -1, 0, 2), baixo = cast(x, y - 1, z, 0, 1, 0, 2);
    expect(cima[1]).toBe(1);
    expect(1 - cima[0]).toBeCloseTo(KERB, 2);
    expect(baixo[1]).toBe(1);
    expect(baixo[0]).toBeLessThan(1);
  }
});
