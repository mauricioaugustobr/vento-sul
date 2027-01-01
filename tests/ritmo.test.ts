// The pace of a phone: what the picture and the number of pictures do when the phone is fast, slow, or saving its battery.
import { describe, expect, it } from 'vitest';
import { EscalaPC, Ritmo } from '../src/core/ritmo.ts';

/** `custa(k)` is how long a picture of size k takes, `tela` the time between two calls of the browser; returns the pictures a second over the last ten seconds. */
function roda(R: Ritmo, s: number, custa: (k: number) => number, tela = 1000 / 60): number { let t = 0, livre = 0, antes = 0, n = 0; while (t < s * 1000) { t += tela; if (t < livre - 0.01) continue; if (!R.vale(t)) continue; R.mede((t - antes) / 1000); antes = t; livre = t + custa(R.k); if (t > s * 1000 - 10000) n++; } return n / 10; }

describe('ritmo do celular', () => {
  it.each([60, 90, 120, 144, 165])('respeita o limite em tela de %i Hz', hz => {
    for (const alvo of [60, 30] as const) {
      const r = new Ritmo();
      r.alvo = alvo;
      let quadros = 0;
      for (let i = 0; i < hz * 20; i++) if (r.vale(i * 1000 / hz)) quadros++;
      expect(Math.abs(quadros - alvo * 20)).toBeLessThanOrEqual(1);
      expect(r.vale(50000)).toBe(true);
      expect(r.vale(50002)).toBe(false);
    }
  });
  it('sob carga contínua passa direto a trinta sem voltar a subir a resolução', () => {
    const r = new Ritmo();
    const passos: number[] = [];
    for (let i = 0; i < 150; i++) if (r.mede(.07)) passos.push(r.k);
    expect(r.alvo).toBe(30);
    expect(passos[0]).toBe(.8);
    expect(passos.at(-1)).toBe(.55);
    expect(passos.every((k, i) => !i || k < passos[i-1])).toBe(true);
  });
  it('ao voltar de outro aplicativo pede que o desenho volte ao tamanho calculado', () => {
    const r = new Ritmo();
    for (let i = 0; i < 130; i++) r.mede(.065);
    expect(r.k).toBeLessThan(.9);
    expect(r.vale(500)).toBe(true);
    expect(r.volta()).toBe(true);
    expect(r.alvo).toBe(60);
    expect(r.k).toBe(.9);
    expect(r.vale(505)).toBe(true);
    expect(r.volta()).toBe(false);
    expect(r.mede(2)).toBe(false);
  });
  it('aparelho rápido: sessenta quadros e a imagem inteira', () => { const R = new Ritmo(), f = roda(R, 60, (k) => 9 * k * k + 2); expect(R.alvo).toBe(60); expect(R.k).toBe(1); expect(f).toBeGreaterThan(57); });
  it('por pouco: a imagem encolhe um pouco e fica em sessenta', () => { const R = new Ritmo(), f = roda(R, 60, (k) => 17 * k * k + 2); expect(R.alvo).toBe(60); expect(R.k).toBeGreaterThan(0.77); expect(R.k).toBeLessThan(0.96); expect(f).toBeGreaterThan(50); });
  it('aparelho fraco: trinta firmes, com a imagem inteira', () => { const R = new Ritmo(), f = roda(R, 60, (k) => 24 * k * k + 6); expect(R.alvo).toBe(30); expect(R.k).toBe(1); expect(f).toBeGreaterThan(28); });
  it('muito fraco: trinta com a imagem menor', () => { const R = new Ritmo(), f = roda(R, 90, (k) => 40 * k * k + 6); expect(R.alvo).toBe(30); expect(R.k).toBeLessThan(0.9); expect(f).toBeGreaterThan(26); });
  it('economia de bateria (o navegador só chama trinta vezes): a imagem não borra', () => { const R = new Ritmo(); roda(R, 60, () => 8, 1000 / 30); expect(R.alvo).toBe(30); expect(R.k).toBe(1); });
  it('tela de cento e vinte: desenha uma vez sim, outra não', () => { const R = new Ritmo(), f = roda(R, 30, () => 5, 1000 / 120); expect(f).toBeGreaterThan(57); expect(f).toBeLessThan(63); });
});

describe('resolução automática no PC', () => {
  it('preserva os detalhes numa tela de 30 Hz e ignora uma pausa isolada', () => {
    const r = new EscalaPC();
    for (let i = 0; i < 600; i++) r.mede(i === 300 ? .5 : 1 / 30);
    expect(r.k).toBe(1);
  });
  it('reduz sob carga, mantém no intervalo estável e recupera a nitidez na estrada', () => {
    const r = new EscalaPC();
    for (let i = 0; i < 69; i++) expect(r.mede(.05)).toBe(false);
    for (let i = 0; i < 400; i++) r.mede(.05);
    expect(r.k).toBe(.55);
    for (let i = 0; i < 400; i++) r.mede(.026);
    expect(r.k).toBe(.55);
    for (let i = 0; i < 1500; i++) r.mede(.020);
    expect(r.k).toBe(1);
  });
});
