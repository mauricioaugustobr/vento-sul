// The city: names, streets, places and stalls.
import { describe, expect, it } from 'vitest';
import { SABORES, UF_STREETS } from '../src/world/brasil.ts';
import { inPoly, obbHit, type Obb } from '../src/core/math.ts';
import { Ground, T } from '../src/world/ground.ts';
import { Layout, PREFABS } from '../src/world/layout.ts';
import { district, X0, SIZE, Z0 } from '../src/world/map.ts';
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';
import { assets } from './headless.ts';

const net = new RoadNet(), ter = new Terrain(net), lay = new Layout(net, ter), names = new Set(net.edges.map((e) => e.name));

describe('Brazil', () => {
  it('has a street named after every state', () => { expect(UF_STREETS).toHaveLength(27); expect(UF_STREETS.filter((u) => ![...names].some((n) => n.replace(/^(Av\.|Rua) /, '') === u))).toEqual([]); });
  it('has one food stall for each state, all of them standing on the map', () => { expect(new Set(SABORES.map((s) => s.uf)).size).toBe(27); expect(lay.sabores).toHaveLength(27); for (const s of lay.sabores) { expect(Number.isFinite(s.x + s.y + s.z)).toBe(true); expect(Math.abs(ter.y(s.x, s.z) - s.y)).toBeLessThan(2.5); } });
  it('keeps the stalls apart', () => { for (const [i, a] of lay.sabores.entries()) for (const b of lay.sabores.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(5); });
  it('names every street', () => { for (const n of names) expect(n).toMatch(/\S/); expect(names.size).toBeGreaterThan(40); });
});

describe('streets', () => {
  it('lead from any lane to any other', () => {
    let seed = 7, lost = 0; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), street = net.lanes.filter((l) => !l.turn && l.len > 20); for (let i = 0; i < 300; i++) { const a = street[Math.floor(rnd() * street.length)], b = street[Math.floor(rnd() * street.length)]; if (a !== b && !net.route(a.id, b.id).length) lost++; } expect(lost).toBe(0);
  });
  it('never climb like a wall', () => { for (const l of net.lanes) for (let i = 1; i < l.s.length; i++) { const d = l.s[i] - l.s[i - 1]; if (d > 0.5) expect(Math.abs(l.p[i * 3 + 1] - l.p[i * 3 - 2]) / d).toBeLessThan(0.32); } });
});

describe('places', () => {
  it('are inside the map, in a named district', () => { for (const [k, s] of Object.entries(lay.spots)) { expect(s.x > X0 && s.x < X0 + SIZE && s.z > Z0 && s.z < Z0 + SIZE, k).toBe(true); expect(district(s.x, s.z).length, k).toBeGreaterThan(3); } });
  it('every building and object of the map has its model', async () => { const A = await assets(); const miss = new Set<string>(); for (const i of lay.inst) { if (!PREFABS[i.n]) miss.add(i.n); else if (!A.world.has(`${i.n}.0`)) miss.add(i.n + '.0'); } expect([...miss]).toEqual([]); expect(lay.inst.length).toBeGreaterThan(3000); });
});

describe('ground', () => {
  it('kerbs show their front to the road', () => {
    let road = 0, away = 0; for (const { m } of new Ground(net, ter, lay).chunks.values()) for (let i = 0; i < m.idx.length; i += 3) { const a = m.idx[i]; if ((m.g[a * 4 + 3] & 31) !== T.kerb || Math.abs(m.nor[a * 4 + 1]) > 20 || m.col[a * 4 + 3] === 255) continue; const [x, z] = [0, 2].map((k) => (m.pos[m.idx[i] * 3 + k] + m.pos[m.idx[i + 1] * 3 + k] + m.pos[m.idx[i + 2] * 3 + k]) / 3), nx = (m.nor[a * 4] / 127) * 0.35, nz = (m.nor[a * 4 + 2] / 127) * 0.35; if (lay.roadDist(x + nx, z + nz, false) < lay.roadDist(x - nx, z - nz, false)) road++; else away++; }
    expect(road).toBeGreaterThan(5000); expect(away / road).toBeLessThan(0.01);
  });
  it('yards lie inside their blocks and clear of the buildings', () => {
    const big = lay.inst.filter((i) => { const m = PREFABS[i.n]; return /^(pre|loj|sob|cas|hot|tor)_/.test(i.n) && m.w * m.d > 30; }).map((i): Obb => [i.x, i.z, (PREFABS[i.n].w * i.s) / 2, (PREFABS[i.n].d * i.s) / 2, i.r]); expect(lay.patches.length).toBeGreaterThan(300);
    for (const p of lay.patches) { const b = lay.blockAt(p.x, p.z)!; expect(b).toBeTruthy(); expect(p.poly.every((q) => inPoly(b.inner, q[0], q[1]))).toBe(true); const w = Math.hypot(p.poly[1][0] - p.poly[0][0], p.poly[1][1] - p.poly[0][1]) / 2, d = Math.hypot(p.poly[2][0] - p.poly[1][0], p.poly[2][1] - p.poly[1][1]) / 2, o: Obb = [p.x, p.z, w - 0.1, d - 0.1, p.r]; if (p.k !== 'asfalto') expect(big.some((q) => Math.abs(q[0] - p.x) < 40 && Math.abs(q[1] - p.z) < 40 && obbHit(o, q, 0)), `${p.k} ${p.x | 0},${p.z | 0}`).toBe(false); }
  });
});
