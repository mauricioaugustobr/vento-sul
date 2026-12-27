// The highlands of Blumenópolis: araucarias only where they grow, a road one can climb, a lookout nobody falls from, food at the stall, cones that fall.
import { describe, expect, it } from 'vitest';
import { newGame, run } from './headless.ts';
import { Director } from '../src/game/director.ts';
import { fresh } from '../src/core/save.ts';
import { naEncosta, planalto, MIRANTE, ARVORE, FURADA } from '../src/world/cidades/serrasc.ts';

/** A couple that has just arrived in Blumenópolis. */
const chega = async () => { const g = await newGame({}, 60, 'blumenopolis'), s = fresh(), z = g.lay.spots.zefa; g.spawnPlayer('teo', z.x, z.y, z.z, z.r); g.dir = new Director(g); s.cidade = 'blumenopolis'; s.money = 500; g.dir.load(s); g.dir.couple('teo'); return g; };

describe('serra catarinense', () => {
  it('has its pines on the heights and none by the sea', async () => {
    const g = await newGame({}, 60, 'blumenopolis'), P = g.lay.plants.filter((i) => i.n.startsWith('arauc')); expect(P.length).toBeGreaterThan(700); const alto = P.filter((i) => planalto(i.x, i.z) > 0.85).length; expect(alto / P.length).toBeGreaterThan(0.7); expect(P.filter((i) => !naEncosta(i.x, i.z)).length).toBe(0); expect(P.some((i) => Math.hypot(i.x - ARVORE[0], i.z - ARVORE[1]) < 0.1)).toBe(true);
  });
  it('is climbed by a road in bends, never steeper than a car can take', async () => {
    const g = await newGame({}, 60, 'blumenopolis'), e = g.net.edges.find((q) => /Rastrinho/.test(q.name))!, h = e.id * 2; expect(e.len).toBeGreaterThan(900); let grampos = 0, y0 = g.net.at(h, 0)[2], giro = 0, a0: number | null = null; for (let s = 4; s <= e.len; s += 4) { const p = g.net.at(h, s), q = g.net.at(h, s - 4); expect(Math.abs(p[2] - y0) / 4).toBeLessThan(0.19); y0 = p[2]; expect(Math.abs(g.lay.ground(p[0], p[1]) - p[2])).toBeLessThan(0.4); const a = Math.atan2(p[0] - q[0], p[1] - q[1]); if (a0 !== null) { let d = a - a0; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (Math.sign(d) !== Math.sign(giro) && Math.abs(d) > 0.05) giro = 0; giro += d; if (Math.abs(giro) > 2.4) { grampos++; giro = 0; } } a0 = a; } expect(grampos).toBeGreaterThanOrEqual(4); expect(g.net.at(h, e.len)[2] - g.net.at(h, 0)[2]).toBeGreaterThan(90);
    // the parapet follows the slope, and nothing stands on the road
    expect(g.lay.inst.filter((i) => i.n === 'muret_sr').length).toBeGreaterThan(60); for (const i of g.lay.inst) if (naEncosta(i.x, i.z) && !/lanterna|muret|hort/.test(i.n)) expect(g.lay.roadDist(i.x, i.z, false), i.n).toBeGreaterThan(-0.2);
  });
  it('keeps whoever leans over the wall of the lookout on it, and shows the pierced rock', async () => {
    const g = await chega(), P = g.player; for (const dx of [-12, -4, 3, 11]) { P.warp(MIRANTE[0] + dx, g.phys.floor(MIRANTE[0] + dx, MIRANTE[1] - 6, 122) + 0.05, MIRANTE[1] - 6, 0); run(g, 0.3); g.cam.yaw = 0; g.input.tap('frente', true); run(g, 4); g.input.tap('frente', false); expect(P.y, `x ${dx}`).toBeGreaterThan(116); expect(P.z).toBeLessThan(MIRANTE[1] + 6); }
    const olho = { x: MIRANTE[0] - 3, y: g.lay.ground(MIRANTE[0] - 3, MIRANTE[1] - 4) + 1.65, z: MIRANTE[1] - 4 }, topo = g.ter.y(FURADA[0], FURADA[1]) + 11; for (let t = 0.05; t < 0.9; t += 0.02) { const x = olho.x + (FURADA[0] - olho.x) * t, z = olho.z + (FURADA[1] - olho.z) * t, y = olho.y + (topo - olho.y) * t; expect(y, `${t}`).toBeGreaterThan(g.ter.y(x, z)); }
  });
  it('serves pine nuts, and lets a cone fall sooner or later', async () => {
    const g = await chega(), S = g.lay.spots.pinhao, P = g.player; P.warp(S.x, g.phys.floor(S.x, S.z, S.y + 2) + 0.05, S.z, S.r); run(g, 1); const q = g.dir!.places.find((p) => p.kind === 'bar' && Math.hypot(p.x - S.x, p.z - S.z) < 1)!; expect(q).toBeTruthy(); let loja: { items: () => { buy: () => void }[] } | null = null; g.hud = { open: (_k: string, l: never) => { loja = l; }, toast() {}, fade() {} } as never; q.use(); expect(loja!.items().length).toBeGreaterThanOrEqual(4); P.me.hp = 20; loja!.items()[0].buy(); expect(P.me.hp).toBeGreaterThan(40); g.hud = null; const pe = g.lay.plants.find((i) => i.n === 'arauc' && planalto(i.x, i.z) > 0.95 && g.lay.roadDist(i.x, i.z) > 6)!; P.warp(pe.x + 2.4, g.phys.floor(pe.x + 2.4, pe.z, pe.y + 3) + 0.05, pe.z, 0); let caiu = false; const at = g.props.alloc.bind(g.props); g.props.alloc = ((n: string, ...r: unknown[]) => { if (n === 'pinha_a') caiu = true; return (at as (...q: unknown[]) => number)(n, ...r); }) as typeof g.props.alloc; run(g, 40, () => caiu); expect(caiu).toBe(true);
  });
});
