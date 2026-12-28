// People on foot: whoever walks straight into a lamp post gets past it, and whoever wants to cross waits at the kerb.
import { beforeAll, describe, expect, it } from 'vitest';
import { Legs } from '../src/actors/legs.ts';
import type { Game } from '../src/game/game.ts';
import { newGame, run } from './headless.ts';

let g: Game; beforeAll(async () => { g = await newGame({}, 60, 'saogaroa'); g.spawnPlayer('teo', 230, 60, -200, 0); g.player.warp(230, g.phys.floor(230, -200, 200) + 0.05, -200, 0); g.player.me.hidden = true; }, 60000);

describe('passos', () => {
  it('quem dá de cara com um poste passa por um dos lados', () => {
    const livre = (x: number, z: number) => g.lay.calcadas.folga(x, z) > 0.7, sentido = (i: { r: number }): [number, number] => [Math.cos(i.r), -Math.sin(i.r)], postes = g.lay.inst.filter((i) => { const [dx, dz] = sentido(i); return i.n === 'poste_s' && [-2.4, -1.2, 1.2, 2.2, 3].every((k) => livre(i.x + dx * k, i.z + dz * k)); }).map((i) => ({ i, d: Math.hypot(i.x - 230, i.z + 200) })).sort((a, b) => a.d - b.d).slice(0, 6); let passou = 0; g.peds!.paused = true;
    for (const { i } of postes) { const [dx, dz] = sentido(i); g.player.warp(i.x + 6 * dz, i.y + 0.1, i.z - 6 * dx, 0); run(g, 0.4); const p = g.person('p_tee', i.x - dx * 2.4, i.y + 0.05, i.z - dz * 2.4, 0), L = new Legs(g, p); let ok = false; for (let t = 0; t < 9 && !ok; t += 1 / 30) { const ex = i.x + dx * 3 - p.p.x, ez = i.z + dz * 3 - p.p.z, l = Math.hypot(ex, ez); L.go((ex / l) * 1.3, (ez / l) * 1.3); L.step(1 / 30); g.update(1 / 30); ok = l < 0.8; } if (ok) passou++; g.dismiss(p); }
    expect(passou).toBe(postes.length);
  });
  it('quem quer atravessar espera no meio-fio, diante da faixa', () => {
    g.peds!.paused = true; g.player.warp(230, g.phys.floor(230, -200, 200) + 0.05, -200, 0); run(g, 0.5); const n = g.net, C = g.lay.calcadas, faixas = n.walks.map((w, k) => ({ w, k, d: Math.hypot(w.p[0][0] - 230, w.p[0][1] + 200) })).filter((q) => q.w.cross >= 0 && q.d < 90).sort((a, b) => a.d - b.d).slice(0, 6); expect(faixas.length).toBeGreaterThan(3); let esperou = 0;
    for (const { k } of faixas) { // somebody comes to the zebra when the light for people has just turned red
      const e = C.caminho(k), fechado = (t = g.time) => !n.walkSignal(e.cross, t); if (!run(g, 60, () => fechado() && fechado(g.time + 7) && !fechado(g.time - 1.5))) continue; const [x, z] = e.p[0], p = g.person('p_tee', x, g.lay.ground(x, z), z, 0), d = g.peds!.add(p) as unknown as { st: string; e: typeof e; dir: number; seg: number; pace: number }; Object.assign(d, { st: 'anda', e, dir: 1, seg: Math.min(1, e.p.length - 1), pace: 1.4 }); const A = e.p[e.beira], B = e.p[e.beira + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); let longe = 0;
      run(g, 6.5, () => { if (d.st === 'espera') { esperou++; if (Math.hypot(p.p.x - A[0], p.p.z - A[1]) > 1.4) longe++; } const s = ((p.p.x - A[0]) * (B[0] - A[0]) + (p.p.z - A[1]) * (B[1] - A[1])) / L; expect(fechado() && d.e === e && s > 1.2, 'on the road at a red light').toBe(false); return false; }); expect(longe).toBe(0); g.dismiss(p);
    } expect(esperou).toBeGreaterThan(60);
  }, 120000);
});
