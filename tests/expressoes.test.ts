import { beforeAll, describe, expect, it } from 'vitest';
import { Fala } from '../src/actors/fala.ts';
import { amostrarExpressao, analisarEmocoes, NEUTRA } from '../src/actors/expressoes.ts';
import { Anim } from '../src/actors/motion.ts';
import { B, RigDef } from '../src/actors/rig.ts';
import type { Geo } from '../src/gfx/glb.ts';
import { assets } from './headless.ts';

let people: Map<string, Geo>;
beforeAll(async () => { people = (await assets()).people; });

describe('expressões e emoções na fala', () => {
  it('identifica emoções distintas em frases brasileiras e evolui entre cláusulas', () => {
    const out = { ...NEUTRA };
    const sample = (texto: string, t = 0.5) => {
      amostrarExpressao(analisarEmocoes(texto), t, 0.7, 0.6, out);
      return { ...out };
    };

    const alegria = sample('Prazer, Dona Zefa! Que alegria te ver!');
    expect(alegria.alegria).toBeGreaterThan(0.5);
    expect(alegria.raiva).toBeLessThan(0.2);

    const raiva = sample('O hangar não está à venda! Larga essa antena!');
    expect(raiva.raiva).toBeGreaterThan(0.5);
    expect(raiva.alegria).toBeLessThan(0.2);

    const tristeza = sample('Eu sei, Zefa... Eu devia ter vindo antes.');
    expect(tristeza.tristeza).toBeGreaterThan(0.45);

    const pergunta = sample('Que verdade? Como assim falha do piloto?!', 0.25);
    expect(pergunta.surpresa).toBeGreaterThan(0.5);

    const medo = sample('Socorro! Tão atirando, corre!');
    expect(medo.medo).toBeGreaterThan(0.6);

    // Multi-clause evolution: starts questioning, shifts into firm tension
    const multi = analisarEmocoes('Que verdade? Larga essa antena agora!');
    expect(multi.length).toBe(2);
    amostrarExpressao(multi, 0.18, 0.6, 0.5, out);
    const s1 = out.surpresa, r1 = out.raiva;
    amostrarExpressao(multi, 0.72, 0.7, 0.6, out);
    expect(s1).toBeGreaterThan(0.45);
    expect(out.raiva).toBeGreaterThan(r1 + 0.25);
  });

  it('aciona sobrancelhas, cantos da boca, pálpebras e pesos de rugas ao falar', () => {
    const d = new RigDef('teo', people.get('teo/body.0')!);
    const runLine = (texto: string) => {
      const a = new Anim(d);
      const f = new Fala(texto, 2);
      for (let i = 0; i < 36; i++) {
        f.avancar(1 / 60);
        a.boca = f.boca;
        a.emocao = f.emocao;
        a.talk = 1;
        a.update(1 / 60, 0, 0, 0);
      }
      return a;
    };

    const feliz = runLine('Prazer, Dona Zefa! Que alegria te ver!');
    const brava = runLine('O hangar não está à venda! Larga isso agora!');
    const surpresa = runLine('Que verdade?! Como assim?!');
    const triste = runLine('Eu sei, Zefa... Eu devia ter vindo antes.');

    // Smile lifts corners & engages smile shader wrinkles
    expect(feliz.r.mv[B.lipL * 3 + 1]).toBeGreaterThan(brava.r.mv[B.lipL * 3 + 1]);
    expect(feliz.expr[0]).toBeGreaterThan(0.45);

    // Anger lowers brows, tilts inner brows down (+Z on browL), and triggers glabella furrow (+expr[1])
    expect(brava.r.mv[B.browL * 3 + 1]).toBeLessThan(0);
    expect(brava.r.q[B.browL * 4 + 2]).toBeGreaterThan(0.05);
    expect(brava.expr[1]).toBeGreaterThan(0.35);

    // Surprise lifts brows high and triggers forehead lines (-expr[1])
    expect(surpresa.r.mv[B.browL * 3 + 1]).toBeGreaterThan(0.0025);
    expect(surpresa.expr[1]).toBeLessThan(-0.3);

    // Sadness tilts inner brows UP (-Z on browL, AU1+AU4 empathy brow)
    expect(triste.r.q[B.browL * 4 + 2]).toBeLessThan(-0.04);
  });
});
