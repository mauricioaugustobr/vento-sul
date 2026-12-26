import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { obbHit, type Obb } from '../src/core/math.ts';
import { signAtlas, signMesh } from '../src/gfx/signs.ts';
import { Car } from '../src/physics/car.ts';
import { Walker } from '../src/physics/walker.ts';
import { Phys } from '../src/physics/world.ts';
import { Ground, T } from '../src/world/ground.ts';
import { Layout } from '../src/world/layout.ts';
import { district } from '../src/world/map.ts';
import { PREDIOS } from '../src/world/predios.ts';
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';
import { LOOSE } from '../src/world/view.ts';

let l: Layout, p: Phys, ground: Ground;
beforeAll(async () => {
  const n = new RoadNet(), t = new Terrain(n);
  l = new Layout(n, t);
  ground = new Ground(n, t, l);
  p = await Phys.create(t, ground, l, LOOSE);
}, 60000);

describe('garagens dos apartamentos de São Telmo', () => {
  it('liga cinco edifícios residenciais a pátios próprios fora da rua, com treze vagas', () => {
    expect(l.imoveis.map(i => i.id)).toEqual(['oiapoque', 'lencois', 'monte-roraima', 'aroeira', 'marajo']);
    expect(new Set(l.imoveis.map(i => district(i.entrada.x, i.entrada.z))).size).toBe(5);
    expect(l.imoveis.filter(i => i.preco > 0 && i.preco <= fresh().money)).toHaveLength(1);
    expect(l.imoveis.flatMap(i => i.vagas)).toHaveLength(13);
    for (const { predio, entrada: e, vagas } of l.imoveis) {
      expect(PREDIOS[predio.n].uso).toBe('lar');
      expect(l.roadDist(e.x, e.z)).toBeGreaterThan(4);
      expect(vagas.length).toBeGreaterThanOrEqual(2);
      for (const v of vagas) {
        expect(v.r).toBe(e.r);
        expect(l.roadDist(v.x, v.z)).toBeGreaterThan(13);
        expect(p.floor(v.x, v.z)).toBeCloseTo(v.y, 1);
        const [x, z] = l.local(v, 0, 10), caminho: Obb = [x, z, 1.6, 16, e.r];
        expect(l.parked.some(a => obbHit(caminho, [a.x, a.z, 1, 2.65, a.r]))).toBe(false);
      }
    }
  });

  it('mantém as demarcações visíveis de cima nos dois lados dos prédios', () => {
    for (const { entrada: e, vagas } of l.imoveis) {
      let area = 0;
      for (const { cx, cz, m } of ground.chunks.values()) {
        if (Math.hypot(cx - e.x, cz - e.z) > 175) continue;
        for (let k = 0; k < m.idx.length; k += 3) {
          const i = m.idx[k];
          if (m.g[i * 4 + 3] !== T.concrete + 32) continue;
          const x = m.pos[i * 3], z = m.pos[i * 3 + 2];
          if (Math.hypot(x - e.x, z - e.z) > 25) continue;
          const b = m.idx[k + 1] * 3, c = m.idx[k + 2] * 3;
          const normal = (m.pos[b + 2] - z) * (m.pos[c] - x) - (m.pos[b] - x) * (m.pos[c + 2] - z);
          expect(normal).toBeGreaterThanOrEqual(-1e-6);
          area += normal / 2;
        }
      }
      expect(area).toBeGreaterThan(vagas.length * 4);
    }
  });

  it('usa a placa do próprio prédio voltada para a rua sem sobrescrever o cais ou estourar o atlas', async () => {
    const nomes = [...new Set(l.net.edges.map(e => e.name))];
    const textos: string[] = [];
    const g = new Proxy({ fillText: (s: string) => textos.push(s), measureText: () => ({ width: 50 }),
      createLinearGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => Reflect.get(o, k) ?? (() => {}) });
    vi.stubGlobal('document', { fonts: { load: async () => {} }, createElement: () => ({ getContext: () => g }) });
    try {
      const { cells, tex } = await signAtlas(nomes, 1, l.imoveis);
      expect(cells.obra).toHaveLength(1);
      expect(cells.garagem).toHaveLength(l.imoveis.length);
      expect(Object.values(cells).flat().every(([x, y, w, h]) => x + w <= 2048 && y + h <= 4096)).toBe(true);
      const uv = signMesh(l, cells, l.net, nomes).getAttribute('uv');
      const atlas = new Set(Array.from({ length: uv.count }, (_, k) => Math.round(uv.getX(k) * 2048) + ',' + Math.round(uv.getY(k) * 4096)));
      for (const [i, { nome, placa, entrada }] of l.imoveis.entries()) {
        expect(placa.k).toBe(i);
        expect(placa.r).toBe(entrada.r);
        expect(textos).toContain(nome.replace('Edifício ', 'Ed. ').toUpperCase());
        const [x, y] = cells.garagem[i];
        expect(atlas.has((x + 2) + ',' + (y + 2))).toBe(true);
      }
      tex.dispose();
    } finally { vi.unstubAllGlobals(); }
  });

  it('permite chegar a pé e dirigindo da rua até o pátio em cada bairro', () => {
    for (const { nome, entrada: e } of l.imoveis) {
      const [x, z] = l.local(e, 0, 12), y = p.floor(x, z) + 0.07;
      const a = new Walker(p, x, y, z);
      a.wish.x = -Math.sin(e.r) * 4; a.wish.z = -Math.cos(e.r) * 4;
      for (let t = 0; t < 6 && Math.hypot(a.p.x - e.x, a.p.z - e.z) > 0.5; t += p.h) p.one();
      expect(Math.hypot(a.p.x - e.x, a.p.z - e.z), nome).toBeLessThan(0.6);
      a.remove();
      const c = new Car(p, 'marujo', x, y, z, e.r + Math.PI);
      c.occupied = c.engineOn = true; c.ctl.gas = 0.7;
      for (let t = 0; t < 6 && Math.hypot(c.b.p.x - e.x, c.b.p.z - e.z) > 0.75; t += p.h) p.one();
      expect(Math.hypot(c.b.p.x - e.x, c.b.p.z - e.z), nome).toBeLessThan(0.8);
      c.remove();
    }
  });

  it('permite ao ônibus sair de cada vaga para a via pública com as demais ocupadas', () => {
    for (const { nome, vagas } of l.imoveis) {
      for (const [k, v] of vagas.entries()) {
        const frota = vagas.map(a => new Car(p, 'circular', a.x, a.y + 0.1, a.z, a.r)), c = frota[k];
        c.occupied = c.engineOn = true; c.ctl.gas = 1;
        for (let t = 0; t < 10 && l.roadDist(c.b.p.x, c.b.p.z, false) > -1; t += p.h) p.one();
        expect(l.roadDist(c.b.p.x, c.b.p.z, false), nome + ' ' + k).toBeLessThanOrEqual(-1);
        expect(Math.abs((c.b.p.x - v.x) * Math.cos(v.r) - (c.b.p.z - v.z) * Math.sin(v.r))).toBeLessThan(0.6);
        for (const a of frota) a.remove();
      }
    }
  });
});
