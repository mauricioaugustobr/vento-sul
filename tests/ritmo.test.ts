// The pace of a phone: what the picture and the number of pictures do when the phone is fast, slow, or saving its battery.
import { describe, expect, it } from 'vitest';
import { Ritmo } from '../src/core/ritmo.ts';

/** `custa(k)` is how long a picture of size k takes, `tela` the time between two calls of the browser; returns the pictures a second over the last ten seconds. */
function roda(R: Ritmo, s: number, custa: (k: number) => number, tela = 1000 / 60): number { let t = 0, livre = 0, antes = 0, n = 0; while (t < s * 1000) { t += tela; if (t < livre - 0.01) continue; if (!R.vale(t)) continue; R.mede((t - antes) / 1000); antes = t; livre = t + custa(R.k); if (t > s * 1000 - 10000) n++; } return n / 10; }

describe('ritmo do celular', () => {
  it('aparelho rápido: sessenta quadros e a imagem inteira', () => { const R = new Ritmo(), f = roda(R, 60, (k) => 9 * k * k + 2); expect(R.alvo).toBe(60); expect(R.k).toBe(1); expect(f).toBeGreaterThan(57); });
  it('por pouco: a imagem encolhe um pouco e fica em sessenta', () => { const R = new Ritmo(), f = roda(R, 60, (k) => 17 * k * k + 2); expect(R.alvo).toBe(60); expect(R.k).toBeGreaterThan(0.77); expect(R.k).toBeLessThan(0.96); expect(f).toBeGreaterThan(50); });
  it('aparelho fraco: trinta firmes, com a imagem inteira', () => { const R = new Ritmo(), f = roda(R, 60, (k) => 24 * k * k + 6); expect(R.alvo).toBe(30); expect(R.k).toBe(1); expect(f).toBeGreaterThan(28); });
  it('muito fraco: trinta com a imagem menor', () => { const R = new Ritmo(), f = roda(R, 90, (k) => 40 * k * k + 6); expect(R.alvo).toBe(30); expect(R.k).toBeLessThan(0.9); expect(f).toBeGreaterThan(26); });
  it('economia de bateria (o navegador só chama trinta vezes): a imagem não borra', () => { const R = new Ritmo(); roda(R, 60, () => 8, 1000 / 30); expect(R.alvo).toBe(30); expect(R.k).toBe(1); });
  it('tela de cento e vinte: desenha uma vez sim, outra não', () => { const R = new Ritmo(), f = roda(R, 30, () => 5, 1000 / 120); expect(f).toBeGreaterThan(57); expect(f).toBeLessThan(63); });
});
