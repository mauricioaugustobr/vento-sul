// Measures the room under the roof of every closed car, so that nobody's head sticks out of it: node tools/tetos.ts [id ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { parseGLB } from '../src/gfx/glb.ts';
import { FROTA_COMPLETA as FROTA } from '../src/physics/esportivos.ts';
import { CONVERSIVEIS } from '../src/physics/cabine.ts';

const ids = new Set(process.argv.slice(2));
const target = new URL('../src/physics/tetos.json', import.meta.url);
const M = JSON.parse(readFileSync(new URL('../src/physics/models.json', import.meta.url), 'utf8')), out: Record<string, { z: number; h: number[][] }> = ids.size ? JSON.parse(readFileSync(target, 'utf8')) : {};
/** Low roofs and enclosed cockpits; buses and lorries have plenty of room. */
const CARS = ['marujo', 'pipoca', 'hum', 'jangada', 'boiadeiro', 'vendaval', 'relampago', 'trovao', 'joaninha', 'carcara', 'andorinha', 'beijaflor'], C = 0.02, STEP = 0.08, SKIN = 0.025;
// Os dois conversíveis ficam abertos. O encosto do banco não é um teto.
for (const id of [...CARS, ...FROTA.map(v => v.id).filter(id => M[id])]) {
  if (ids.size && !ids.has(id)) continue;
  if (CONVERSIVEIS.has(id)) { delete out[id]; continue; }
  const b = readFileSync(new URL(`../public/assets/v/${id}.glb`, import.meta.url)), top = new Map<string, number>();
  for (const g of await parseGLB(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)) {
    if (g.lod !== 0 || !/^(body|door|glass|bodyglass)/.test(g.name)) continue; const p = g.pos, I = g.idx, pv = (g.ex.pivot as number[] | undefined) ?? [0, 0, 0], V = [0, 1, 2].map(() => [0, 0, 0]);
    for (let t = 0; t < I.length; t += 3) {
      for (let q = 0; q < 3; q++) for (let c = 0; c < 3; c++) V[q][c] = p[I[t + q] * 3 + c] + pv[c]; const e = (a: number[], c: number[]) => Math.hypot(a[0] - c[0], a[2] - c[2]), n = Math.min(160, Math.max(1, Math.ceil(Math.max(e(V[0], V[1]), e(V[0], V[2]), e(V[1], V[2])) / (C * 0.7))));
      for (let a = 0; a <= n; a++) for (let d = 0; d <= n - a; d++) { const u = a / n, w = d / n, at = (c: number) => V[0][c] + (V[1][c] - V[0][c]) * u + (V[2][c] - V[0][c]) * w, k = `${Math.round(Math.abs(at(0)) / C)},${Math.round(at(2) / C)}`, y = at(1); if (y > (top.get(k) ?? -9)) top.set(k, y); }
    }
  }
  // rows from behind the back seat to the windscreen, columns from the middle of the car outwards
  const z0 = Math.round((M[id].seat[2] - 1.4) / STEP) * STEP, h: number[][] = []; for (let r = 0; r < 28; r++) { const row: number[] = []; for (let c = 0; c < 12; c++) { let lo = 9; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) lo = Math.min(lo, top.get(`${Math.abs(Math.round((c * STEP) / C) + i)},${Math.round((z0 + r * STEP) / C) + j}`) ?? 0); row.push(Math.round((lo - SKIN) * 1000) / 1000); } h.push(row); } out[id] = { z: Math.round(z0 * 1000) / 1000, h };
}
writeFileSync(target, JSON.stringify(out)); console.log(Object.keys(out).length, 'cars', (JSON.stringify(out).length / 1024).toFixed(1), 'KB');
