import { describe, expect, it } from 'vitest';
import { DESTINOS } from '../src/world/cidades/index.ts';
import { CELL, N, SAO_TELMO, SIZE, X0, Z0, district, outOfMap, usaMapa } from '../src/world/map.ts';
import { BAIRROS_NOVOS } from '../src/world/telmo.ts';
import { Layout } from '../src/world/layout.ts';
import { PREDIOS } from '../src/world/predios.ts';
import { inPoly } from '../src/core/math.ts';
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';
import { nomes } from '../src/ui/chart.ts';

describe('São Telmo e as cidades de viagem', () => {
  it('alterna a grade do terreno e os limites do GPS sem alterar os outros destinos', async () => {
    try {
      for (const d of DESTINOS) {
        if (d.id === 'saotelmo') continue;
        usaMapa(await d.carrega());
        expect([X0, Z0, N, SIZE], d.nome).toEqual([-1300, -1250, 520, 2600]);
        expect(outOfMap(-1600, 350)).toBeGreaterThan(0);
      }
      const outro = new Terrain(new RoadNet());
      expect(outro.h.length).toBe(521 ** 2);
      expect(outro.h.every(Number.isFinite)).toBe(true);
    } finally { usaMapa(SAO_TELMO); }
    expect((SIZE / 2600) ** 2).toBeCloseTo(3, 2);
    expect([X0 + SIZE / 2, Z0 + SIZE / 2, CELL]).toEqual([0, 50, 5]);
    const net = new RoadNet(), t = new Terrain(net), l = new Layout(net, t);
    expect(t.h.length).toBe((N + 1) ** 2);
    expect(t.h.every(Number.isFinite)).toBe(true);
    expect(t.idx(N, N)).toBe(t.h.length - 1);
    for (const b of BAIRROS_NOVOS) {
      expect(district(b.x, b.z)).toBe(b.nome);
      expect(nomes().some(([x, z, n]) => x === b.x && z === b.z && n[0] === b.nome)).toBe(true);
      expect(t.y(b.x, b.z), b.nome).toBeGreaterThan(0);
      const dentro = (p: { x: number; z: number }) => Math.abs(p.x - b.x) < b.hx && Math.abs(p.z - b.z) < b.hz;
      const blocos = l.blocks.filter(q => dentro({ x: q.cx, z: q.cz }));
      const pracas = blocos.filter(q => q.zone === 'praca');
      expect(pracas, b.nome).toHaveLength(1);
      expect(l.quiosques.some(p => inPoly(pracas[0].inner, p.x, p.z)), b.nome).toBe(true);
      expect(l.inst.some(p => dentro(p) && PREDIOS[p.n]), b.nome).toBe(true);
      const patios = l.patches.filter(p => p.k === 'asfalto' && dentro(p));
      const vagas = l.parked.filter(p => p.k === 'lot' && dentro(p));
      expect(vagas.length, b.nome).toBeGreaterThan(0);
      expect(vagas.every(v => patios.some(p => inPoly(p.poly, v.x, v.z))), b.nome).toBe(true);
    }
  }, 120000);

  it('liga cada bairro ao Centro pelo GPS e deixa saídas alternativas', () => {
    const n = new RoadNet(), centro = n.nearestLane(370, 35)!.lane;
    expect(n.edges).toHaveLength(596);
    expect(n.nodes).toHaveLength(352);
    expect(BAIRROS_NOVOS).toHaveLength(8);
    expect(district(1510,-1180)).toBe('Praia do Coral');
    expect(n.edges.filter(e=>e.bridge).map(e=>[e.name,e.p[0],e.p.at(-1)])).toEqual([
      ['Ponte da Candeia',[-606,872],[-96,566]],
      ['Ponte das Garças',[-1390,659],[-1090,659]],
    ]);
    expect(n.edges.reduce((a, e) => a + e.len, 0)).toBeGreaterThan(78000);
    expect(n.edges.reduce((a, e) => a + (e.cls === 'rod' ? e.len : 0), 0)).toBeGreaterThan(18000);
    for (const e of n.edges) for (const [x, z] of e.p) {
      if (outOfMap(x, z)) throw new Error(e.name + ' fora do mapa');
    }
    for (const b of BAIRROS_NOVOS) {
      const dentro = (i: number) => Math.abs(n.nodes[i].x - b.x) < b.hx && Math.abs(n.nodes[i].z - b.z) < b.hz;
      const saidas = n.edges.filter(e => dentro(e.a) !== dentro(e.b));
      expect(saidas.length, b.nome).toBeGreaterThanOrEqual(2);
      const alvo = n.nearestLane(b.x, b.z, undefined, 60)!.lane;
      expect(n.route(centro, alvo).at(-1), b.nome).toBe(alvo);
      expect(n.route(alvo, centro).at(-1), b.nome).toBe(centro);
      // Mesmo o fechamento de uma saída inteira deixa o bairro acessível.
      for (const corte of saidas) {
        const vistos = new Set([n.edges[n.lanes[alvo].edge].a]);
        for (const i of vistos) for (const { he } of n.nodes[i].out) {
          const e = n.edges[he >> 1];
          if (e !== corte) vistos.add(e.a === i ? e.b : e.a);
        }
        expect(vistos.has(n.edges[n.lanes[centro].edge].a), b.nome + ' sem ' + corte.name).toBe(true);
      }
    }
  });
});
