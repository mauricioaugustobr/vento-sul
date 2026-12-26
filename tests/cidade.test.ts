// The city: names, streets, places and stalls.
import { describe, expect, it } from 'vitest';
import { Raycaster, Vector3 } from 'three';
import { groundBatch } from '../src/gfx/chunks.ts';
import { mats } from '../src/gfx/materials.ts';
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
  it('Ponte da Candeia is visible from below, above and both sides', () => {
    const e = net.edges.find((edge) => edge.name === 'Ponte da Candeia' && edge.bridge)!;
    const bridge = groundBatch(new Ground(net, ter, lay).chunks.values(), mats.ground());
    for (const f of [0.5, 0.8, 0.875]) for (const off of [-0.8, 0, 0.8]) {
      const [x, z, y] = net.at(e.id * 2, e.len * f, e.hw * off);
      const cast = (dy: number) => new Raycaster(new Vector3(x, y - 3 * dy, z), new Vector3(0, dy, 0), 0, 3.5).intersectObject(bridge)[0];
      const below = cast(1);
      expect(below, `under span ${f}, offset ${off}`).toBeDefined();
      expect(below.point.y).toBeLessThan(y - 1);
      expect(below.face!.normal.y).toBeLessThan(-0.8);
      expect(cast(-1).point.y).toBeCloseTo(y, 1);
    }
    const s = e.len * 0.8, [dx, dz] = net.dir(e.id * 2, s);
    for (const side of [-1, 1]) {
      const [x, z, y] = net.at(e.id * 2, s, (e.hw + 2) * side);
      const ray = new Raycaster(new Vector3(x, y - 0.5, z), new Vector3(dz * side, 0, -dx * side), 0, 2);
      expect(ray.intersectObject(bridge)[0]?.distance).toBeCloseTo(1.65, 1);
    }
  });
  it('kerbs show their front to the road', () => {
    let road = 0, away = 0; for (const { m } of new Ground(net, ter, lay).chunks.values()) for (let i = 0; i < m.idx.length; i += 3) { const a = m.idx[i]; if ((m.g[a * 4 + 3] & 31) !== T.kerb || Math.abs(m.nor[a * 4 + 1]) > 20 || m.col[a * 4 + 3] === 255) continue; const [x, z] = [0, 2].map((k) => (m.pos[m.idx[i] * 3 + k] + m.pos[m.idx[i + 1] * 3 + k] + m.pos[m.idx[i + 2] * 3 + k]) / 3), nx = (m.nor[a * 4] / 127) * 0.35, nz = (m.nor[a * 4 + 2] / 127) * 0.35; if (lay.roadDist(x + nx, z + nz, false) < lay.roadDist(x - nx, z - nz, false)) road++; else away++; }
    expect(road).toBeGreaterThan(5000); expect(away / road).toBeLessThan(0.01);
  });
  it('every skip stands on the street with its four feet, slopes and kerbs included', () => {
    const L = lay.inst.filter((i) => i.n === 'cacamba'), G = new Ground(net, ter, lay), P = PREFABS.cacamba, w = P.w / 2 - 0.35, d = P.d / 2 - 0.2; expect(L.length).toBeGreaterThan(40); G.settle(L, 1.25, 0.7);
    const pes = L.flatMap((i) => { const c = Math.cos(i.r), s = Math.sin(i.r); return [[-w, d], [w, d], [-w, -d], [w, -d]].map(([a, b]) => { const x = i.x + a * c + b * s, z = i.z - a * s + b * c; return { x, z, y: i.y + (x - i.x) * (i.gx ?? 0) + (z - i.z) * (i.gz ?? 0), h: -99 }; }); }), cel = new Map<string, typeof pes>(); for (const f of pes) { const k = `${Math.floor(f.x / 8)},${Math.floor(f.z / 8)}`; cel.set(k, [...(cel.get(k) ?? []), f]); }
    const { pos, idx } = G.solid, V = (k: number) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]]; for (let t = 0; t < idx.length; t += 3) { const a = V(idx[t]), b = V(idx[t + 1]), c = V(idx[t + 2]), lo = (k: number) => Math.floor(Math.min(a[k], b[k], c[k]) / 8), hi = (k: number) => Math.floor(Math.max(a[k], b[k], c[k]) / 8); for (let i = lo(0); i <= hi(0); i++) for (let j = lo(2); j <= hi(2); j++) for (const f of cel.get(`${i},${j}`) ?? []) { const D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(D) < 1e-9) continue; const u = ((b[2] - c[2]) * (f.x - c[0]) + (c[0] - b[0]) * (f.z - c[2])) / D, v = ((c[2] - a[2]) * (f.x - c[0]) + (a[0] - c[0]) * (f.z - c[2])) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const y = u * a[1] + v * b[1] + (1 - u - v) * c[1]; if (y < f.y + 4) f.h = Math.max(f.h, y); } }
    const erro = pes.filter((f) => f.h > -90).map((f) => Math.abs(f.h - f.y)); expect(erro.length).toBe(pes.length); expect(Math.max(...erro)).toBeLessThan(0.05);
  });
  it('yards lie inside their blocks and clear of the buildings', () => {
    const big = lay.inst.filter((i) => { const m = PREFABS[i.n]; return /^(pre|loj|sob|cas|hot|tor)_/.test(i.n) && m.w * m.d > 30; }).map((i): Obb => [i.x, i.z, (PREFABS[i.n].w * i.s) / 2, (PREFABS[i.n].d * i.s) / 2, i.r]); expect(lay.patches.length).toBeGreaterThan(300);
    for (const p of lay.patches) { const b = lay.blockAt(p.x, p.z)!; expect(b).toBeTruthy(); expect(p.poly.every((q) => inPoly(b.inner, q[0], q[1]))).toBe(true); const w = Math.hypot(p.poly[1][0] - p.poly[0][0], p.poly[1][1] - p.poly[0][1]) / 2, d = Math.hypot(p.poly[2][0] - p.poly[1][0], p.poly[2][1] - p.poly[1][1]) / 2, o: Obb = [p.x, p.z, w - 0.1, d - 0.1, p.r]; if (p.k !== 'asfalto') expect(big.some((q) => Math.abs(q[0] - p.x) < 40 && Math.abs(q[1] - p.z) < 40 && obbHit(o, q, 0)), `${p.k} ${p.x | 0},${p.z | 0}`).toBe(false); }
  });
});
