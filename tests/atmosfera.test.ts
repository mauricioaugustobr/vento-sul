import { describe, expect, it } from 'vitest';
import { Atmosfera, FAIXAS } from '../src/world/atmosfera.ts';
import { DESTINOS } from '../src/world/cidades/index.ts';
import { newGame, run } from './headless.ts';

describe('Clima e objetos expostos', () => {
  it('simula todas as cidades e mantém as rajadas que levantam objetos nas frentes de chuva', () => {
    expect(Object.keys(FAIXAS).sort()).toEqual(DESTINOS.map(c => c.id).sort());
    const ar = new Atmosfera();
    for (const { id } of DESTINOS) {
      ar.atualizar(id, 5, 1, 'limpo', 0.8, 0.3, 0);
      const manha = ar.temperatura, secagem = ar.secagem, densidade = ar.densidade;
      ar.atualizar(id, 15, 1, 'limpo', 0.8, 0.3, 0);
      expect(ar.temperatura).toBeGreaterThan(manha);
      expect(ar.secagem).toBeGreaterThan(secagem);
      expect(ar.densidade).toBeLessThan(densidade);
      expect(ar.frente).toBe(false);
    }
    ar.atualizar('novaneblina', 5, 1, 'temporal', 3, 1, 1);
    expect(ar.aderencia).toBeLessThan(0.95);
    expect(ar.desgaste).toBeGreaterThan(1.2);
    ar.atualizar('cuiabrasa', 15, 1, 'limpo', 0.8, 0.3, 0);
    expect(ar.desgaste).toBeGreaterThan(1.5);
  });

  it('a frente chega antes da água, ergue as barracas, devolve-as ao chão e recompõe longe', async () => {
    const g = await newGame(), L = g.phys.loose.filter(l => l?.inst.n === 'barraca');
    expect(L.length).toBeGreaterThan(0);
    const q = L[0]!.inst;
    g.spawnPlayer('teo', q.x, q.y + 0.1, q.z - 6, 0);
    g.env.set('nublado', true);
    run(g, 3);
    expect(L.every(l => !l!.down)).toBe(true);
    g.env.set('temporal');
    run(g, 2.6);
    expect(g.env.rain).toBe(0);
    expect(g.env.ar.velocidade).toBeGreaterThan(8);
    expect(run(g, 12, () => L.some(l => l!.down))).toBe(true);
    const p = g.debris.pieces.find(p => p.n === 'barraca')!, o = p.l!.inst;
    expect(run(g, 2, () => p.b.p.y > o.y + 1.8)).toBe(true);
    expect(p.b.v.x).toBeLessThan(0);
    expect(p.b.v.z).toBeGreaterThan(0);
    g.env.set('limpo', true);
    run(g, 8);
    expect(p.b.p.y).toBeLessThan(o.y + 3.3);
    expect(Math.abs(p.b.v.y)).toBeLessThan(0.6);
    g.debris.tidy(o.x + 300, o.z - 300, 95);
    expect(p.l!.down).toBe(false);
    expect(g.debris.pieces).not.toContain(p);
  });
});
