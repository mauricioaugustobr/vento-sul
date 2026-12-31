// The ground one sees is the ground one stands on: at every place of every city, and on every paved yard.
import { describe, expect, it } from 'vitest';
import type { Game } from '../src/game/game.ts';
import { Director } from '../src/game/director.ts';
import { fresh } from '../src/core/save.ts';
import { CIDADE } from '../src/world/map.ts';
import { DESTINOS, destino } from '../src/world/cidades/index.ts';
import { newGame, run } from './headless.ts';

/** Highest piece of drawn ground at a point, between a metre below the feet and head height. */
function visto(g: Game, x: number, z: number, y: number): number {
  let top = -1e9; for (const c of g.view.ground.chunks.values()) {
    const P = c.m.pos, I = c.m.idx; if (Math.abs(x - c.cx) > 400 || Math.abs(z - c.cz) > 400) continue;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, d = I[i + 2] * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[d], cz = P[d + 2]; if ((ax < x && bx < x && cx < x) || (ax > x && bx > x && cx > x) || (az < z && bz < z && cz < z) || (az > z && bz > z && cz > z)) continue;
      const q = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(q) < 1e-3) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / q, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / q; if (u < 0 || v < 0 || u + v > 1) continue;
      const h = u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[d + 1]; if (h > y - 1 && h < y + 1.75) top = Math.max(top, h);
    }
  } return top;
}
describe('o chão que se vê é o chão que se pisa', () => {
  it.each(['saotelmo', ...DESTINOS.map((d) => d.id).filter((id) => id !== 'saotelmo')])('%s', async (cid) => {
    const g = await newGame({}, 60, cid), Z = g.lay.spots.zefa ?? g.lay.spots.chegada, bad: string[] = []; g.spawnPlayer('teo', Z.x, Z.y, Z.z, Z.r, {}); const D = (g.dir = new Director(g)), P = g.player;
    // by road, bus, plane and ship: both of them stand on what one sees
    for (const m of destino(cid).modos) { const s = fresh(); s.cidade = cid; s.chega = m; D.load(s); run(g, 0.8); const h = visto(g, P.x, P.z, P.y), f = P.y - h; if (P.auto) continue; if (h > -1e8 && f < -0.1) bad.push(`chegada de ${m}: ${(-f).toFixed(2)} m dentro do chão em ${P.x.toFixed(0)},${P.z.toFixed(0)}`); }
    for (const [k, s] of Object.entries(g.lay.spots)) { const y = g.phys.floor(s.x, s.z, s.y + 1.6), h = visto(g, s.x, s.z, y); if (h > y + 0.1) bad.push(`${k}: ${(h - y).toFixed(2)} m dentro do chão em ${s.x.toFixed(0)},${s.z.toFixed(0)}`); }
    for (const s of g.lay.strips) { if (s.y === undefined || s.kind === 'trilho') continue; for (let i = 0; i + 1 < s.p.length; i++) { const a = s.p[i], b = s.p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; for (let t = 1; t < l; t += 5) for (const o of [-0.42, 0, 0.42]) { const x = a[0] + dx * t - dz * o * s.w, z = a[1] + dz * t + dx * o * s.w, y = g.phys.floor(x, z, s.y + 1.2); if (y < s.y - 0.15 && y > s.y - 6) { bad.push(`${s.kind} em ${x.toFixed(0)},${z.toFixed(0)}: ${(s.y - y).toFixed(2)} m acima do piso`); t = 1e9; break; } } } }
    const parque = g.lay.spots.parque;
    for (const [x0, z0, x1, z1, y, k] of CIDADE.lajes ?? []) {
      if (!parque || k !== 'calcada' || y || parque.x < x0 || parque.x > x1 || parque.z < z0 || parque.z > z1) continue;
      // Check the surface across the full width at both ends, as well as
      // the centre of the park. An invisible gap must not count as success.
      for (const x of [x0 + .8, parque.x, x1 - .8]) for (const z of [z0 + .8, parque.z, z1 - .8]) {
        const piso = g.phys.floor(x, z, g.ter.y(x, z) + 1.6);
        const h = visto(g, x, z, piso);
        if (Math.abs(h - piso) > .1) bad.push(`passeio do parque em ${x},${z}: ${h} / ${piso}`);
      }
    }
    expect(bad).toEqual([]);
  }, 90000);
});
