import { afterAll, beforeAll, expect, it } from 'vitest';
import type { V2 } from '../src/core/math.ts';
import { Walker } from '../src/physics/walker.ts';
import { Phys } from '../src/physics/world.ts';
import { abreCidade } from '../src/world/cidades/index.ts';
import { Ground, T } from '../src/world/ground.ts';
import { Layout } from '../src/world/layout.ts';
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';

let lay: Layout, phys: Phys;
beforeAll(async () => {
  await abreCidade('saotelmo');
  const net = new RoadNet(), ter = new Terrain(net);
  lay = new Layout(net, ter);
  phys = await Phys.create(ter, new Ground(net, ter, lay), lay, new Set());
  phys.setRate(60);
});
afterAll(() => { phys?.ev.free(); phys?.w.free(); });

it('na Candeia, cada degrau tem piso horizontal, espelho vertical e colisão na altura do piso', () => {
  let pisos = 0, espelhos = 0, altura = 0, fundo = Infinity, folga = Infinity, erro = 0;
  for (const { m } of phys.gnd.chunks.values()) {
    const p = m.pos;
    for (let i = 0; i < m.idx.length; i += 3) {
      if (m.g[m.idx[i] * 4 + 3] !== T.stairs) continue;
      const a = m.idx[i] * 3, b = m.idx[i + 1] * 3, c = m.idx[i + 2] * 3;
      const y = p[a + 1], dx = p[b] - p[a], dz = p[b + 2] - p[a + 2];
      const u = p[c] - p[a], v = p[c + 2] - p[a + 2];
      if (p[b + 1] !== y || p[c + 1] !== y) {
        if (Math.abs(dx * v - dz * u) > 1e-7) throw new Error('rampa em lugar de degrau');
        altura = Math.max(altura, Math.abs(p[b + 1] - y), Math.abs(p[c + 1] - y));
        espelhos++;
        continue;
      }
      pisos++;
      fundo = Math.min(fundo, Math.hypot(dx, dz), Math.hypot(u - dx, v - dz), Math.hypot(u, v));
      const x = p[a] + (dx + u) / 3, z = p[a + 2] + (dz + v) / 3;
      folga = Math.min(folga, lay.roadDist(x, z), y - lay.ter.y(x, z));
      const hit = phys.ray(x, y + .6, z, 0, -1, 0, 1);
      erro = Math.max(erro, hit ? Math.abs(hit.y - y) : Infinity);
    }
  }
  expect(pisos).toBeGreaterThan(6000);
  expect(espelhos).toBeGreaterThan(5000);
  expect(altura).toBeLessThanOrEqual(.19001);
  expect(fundo).toBeGreaterThan(.16);
  expect(folga).toBeGreaterThan(0);
  expect(erro).toBeLessThan(.02);
});

// Start and finish on the surrounding ground so that an inaccessible first
// or last tread cannot be missed by spawning on top of it.
function outside([x, z]: V2, [u, v]: V2): V2 {
  const t = .6 / Math.hypot(x - u, z - v);
  return [x + (x - u) * t, z + (z - v) * t];
}

it('o personagem sobe e desce todos os acessos da comunidade sem pular ou cair', () => {
  const walker = new Walker(phys, 0, 0, 0);
  const routes = lay.strips.filter(s => s.kind === 'escada');
  expect(routes).toHaveLength(8);
  for (const route of routes) for (const reverse of [false, true]) {
    const path = route.p.slice();
    if (reverse) path.reverse();
    const [x, z] = outside(path[0], path[1]);
    path.push(outside(path.at(-1)!, path.at(-2)!));
    walker.place(x, phys.floor(x, z, lay.ter.y(x, z) + 1.5) + .03, z);
    for (const [u, v] of path) {
      for (let frame = 0; ; frame++) {
        const dx = u - walker.p.x, dz = v - walker.p.z, d = Math.hypot(dx, dz);
        if (d < .15) break;
        if (frame > 500 || walker.airT > .08) throw new Error(`travou ou caiu a caminho de ${u},${v}`);
        walker.wish.x = dx * 4.3 / d;
        walker.wish.z = dz * 4.3 / d;
        phys.step(1 / 60);
      }
    }
  }
});
