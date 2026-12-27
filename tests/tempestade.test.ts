import { describe, expect, it } from 'vitest';
import { newGame, run } from './headless.ts';

describe('raios', () => {
  it('caem quando chove, longe do jogador, e só quando chove', async () => {
    const g = await newGame({}, 40), S = g.lay.spots.casa ?? { x: 0, y: 0, z: 0, r: 0 }; g.spawnPlayer('teo', S.x, S.y, S.z, S.r); const T = g.tempestade; g.env.set('limpo', true); run(g, 25); g.env.set('nublado', true); run(g, 15); expect(T.n, 'sem chuva').toBe(0);
    g.env.set('chuva', true); const d: number[] = []; let n = 0; for (let i = 0; i < 700; i++) { run(g, 0.1); if (T.n > n) { n = T.n; d.push(T.ultimo.d); } } expect(n, 'chuva: um raio a cada 6 a 15 segundos').toBeGreaterThan(4); g.env.set('temporal', true); n = T.n; const antes = n; for (let i = 0; i < 700; i++) { run(g, 0.1); if (T.n > n) { n = T.n; d.push(T.ultimo.d); } } expect(n - antes, 'temporal: mais raios').toBeGreaterThan(9); expect(Math.min(...d), 'nunca em cima de quem joga').toBeGreaterThan(30); expect(g.player.me.hp).toBe(g.player.me.max);
  });
  it('o raio desce ramificado das nuvens até o ponto certo e apaga sozinho', async () => {
    const { Raios } = await import('../src/gfx/raios.ts'), R = new Raios({}); R.cai(10, 5, -20, 480); const S = R.vivos[0].S, fim = S.filter((s) => s.u > 0.999); expect(S.length).toBeGreaterThan(80); expect(fim.some((s) => Math.hypot(s.b[0] - 10, s.b[1] - 5, s.b[2] + 20) < 0.01)).toBe(true); expect(Math.max(...S.map((s) => s.a[1]))).toBe(480); expect(S.every((s) => s.b[1] >= 4.9)).toBe(true);
    for (let i = 0; i < 90; i++) R.update(1 / 60); expect(R.vivos.length).toBe(0); expect(R.mesh.visible).toBe(false);
  });
  it('em Guanabela o Cristo Redentor é o ponto que mais chama raio', async () => {
    const g = await newGame({}, 20, 'guanabela'), S = g.lay.spots.mirante; g.spawnPlayer('teo', S.x, S.y, S.z, S.r); const p = g.tempestade.pontas[0], c = g.lay.inst.find((q) => q.n === 'monum_a')!; expect(Math.hypot(p[0] - c.x, p[2] - c.z)).toBeLessThan(1); expect(p[1] - c.y, 'no alto da cabeça').toBeGreaterThan(37);
  });
});
