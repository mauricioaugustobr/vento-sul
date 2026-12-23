// What wheels and feet touch: no walls or steps in the lanes, and the right kind of ground everywhere.
import { describe, expect, it } from 'vitest';
import { T } from '../src/world/ground.ts';
import { newGame } from './headless.ts';

const g = await newGame({}, 60), P = g.phys, net = g.net;

describe('lanes', () => {
  it('have no walls and no steps', () => {
    const bad: string[] = []; net.lanes.forEach((l, i) => { let last = NaN; for (let s = 0.13; s < l.len; s += 0.5) { const q = net.laneAt(i, s), y = P.floor(q[0] + 0.011, q[2] + 0.007, q[1] + 1.4); if (Math.abs(y - last) > 0.2 || Math.abs(y - q[1]) > 0.6) bad.push(`${net.edges[l.edge]?.name ?? 'junction'} ${q[0] | 0},${q[2] | 0} floor ${y.toFixed(2)} lane ${q[1].toFixed(2)}`); last = y; } });
    expect(bad).toEqual([]);
  });
});
describe('ground', () => {
  it('is known by its material', () => {
    const want: [number, string][] = [[T.av, 'asfalto'], [T.rua, 'asfalto'], [T.cross, 'asfalto'], [T.concrete, 'calcada'], [T.paver, 'calcada'], [T.wave, 'calcada'], [T.sett, 'pedra'], [T.lawn, 'grama'], [T.dirt, 'terra'], [T.wood, 'madeira']], S = P.gnd.solid;
    for (const [t, name] of want) { const got = new Map<string, number>(); let n = 0; for (let i = 0; i < S.typ.length && n < 200; i++) { if (S.typ[i] !== t) continue; const c = [0, 1, 2].map((k) => (S.pos[S.idx[i * 3] * 3 + k] + S.pos[S.idx[i * 3 + 1] * 3 + k] + S.pos[S.idx[i * 3 + 2] * 3 + k]) / 3), h = P.ray(c[0], c[1] + 0.25, c[2], 0, -1, 0, 1); if (!h || !P.kinds.has(h.col.handle)) continue; n++; const k = P.surface(h); got.set(k, (got.get(k) ?? 0) + 1); } expect(n, name).toBeGreaterThan(0); expect((got.get(name) ?? 0) / n, `${t} ${name}: ${[...got]}`).toBeGreaterThan(0.85); }
  });
});
