import { describe, expect, it } from 'vitest';
import { articular, fonemas, type Boca, type Fonema } from '../src/actors/fonemas.ts';

const neutra: Boca = { abertura: 0, largura: 0, bico: 0, labio: 0 };
const amostra = (f: Fonema[], t: number) => {
  const saida = { abertura: 1, largura: 1, bico: 1, labio: 1 };
  articular(f, t, saida);
  return saida;
};
const meio = (q: Fonema) => (q.inicio + q.fim) * 0.5;

describe('articulação da fala brasileira', () => {
  it('fecha M, B e P, mostra os dentes em F e V e distingue A, I e U', () => {
    const f = fonemas('Ma bi pu fa vi');
    for (const j of [0, 2, 4]) {
      expect(f[j].pausa).toBe(false);
      expect(amostra(f, meio(f[j])).abertura).toBe(0);
    }
    expect(amostra(f, meio(f[1])).abertura).toBeGreaterThan(0.85);
    expect(amostra(f, meio(f[3])).largura).toBeGreaterThan(0.7);
    expect(amostra(f, meio(f[5])).bico).toBeGreaterThan(0.8);
    for (const j of [6, 8]) expect(amostra(f, meio(f[j])).labio).toBeGreaterThan(0.7);
  });

  it('mantém a referência à palavra original com dígrafos, emoji e acento decomposto', () => {
    const texto = '🎙 Te\u0301o, quem chegou?', f = fonemas(texto);
    const sons = f.filter(q => !q.pausa).map(q => texto[q.indice]);
    expect(sons.join('')).toBe('Teoqemcegou');
    expect(f.find(q => q.indice === texto.indexOf('m'))!.abertura).toBeGreaterThan(0);
    expect(f.find(q => q.indice === texto.indexOf('ch'))!.bico).toBeGreaterThan(0);
  });

  it('dá tempo à sílaba tônica e arredonda a saída de Nando e do ditongo em não', () => {
    const f = fonemas('Nando não');
    expect(f[1].fim - f[1].inicio).toBeGreaterThan(f[4].fim - f[4].inicio);
    expect(f[4].bico).toBeGreaterThan(0.8);
    expect(f.at(-1)!.bico).toBeGreaterThan(f.at(-2)!.bico);
  });

  it('agrupa a pontuação e volta ao repouso na pausa, ao terminar e fora da linha', () => {
    const f = fonemas('Bom dia, São Telmo!... Tudo bem?');
    const pausas = f.filter(q => q.pausa);
    expect(pausas).toHaveLength(3);
    expect(pausas[1].fim - pausas[1].inicio).toBeGreaterThan(pausas[0].fim - pausas[0].inicio);
    for (const q of pausas) expect(amostra(f, meio(q))).toEqual(neutra);
    for (const t of [0, 1, 1.1, -0.01, NaN]) expect(amostra(f, t)).toEqual(neutra);
    expect(amostra(fonemas('  …  '), 0.4)).toEqual(neutra);
  });

  it('mantém tempos contíguos e transições contínuas mesmo quando o relógio retrocede', () => {
    const f = fonemas('Vem pra cá, Téo! 2 minutos.');
    expect(f[0].inicio).toBe(0);
    expect(f.at(-1)!.fim).toBe(1);
    for (let j = f.length - 1; j > 0; j--) {
      const q = f[j];
      expect(q.inicio).toBe(f[j - 1].fim);
      expect(q.fim).toBeGreaterThan(q.inicio);
      const a = amostra(f, q.inicio - 1e-7), b = amostra(f, q.inicio + 1e-7);
      for (const k of Object.keys(neutra) as (keyof Boca)[]) expect(a[k]).toBeCloseTo(b[k], 3);
    }
  });
});
