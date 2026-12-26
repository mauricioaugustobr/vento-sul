import { describe, expect, it, vi } from 'vitest';
import { CANTIGAS } from '../src/audio/cantigas.ts';
import { PIANISTAS } from '../src/audio/pianistas.ts';
import { RODA } from '../src/audio/roda.ts';
import { duracao, linha, segundos } from '../src/audio/partitura.ts';
import { Sala } from '../src/audio/sala.ts';

const canto = [...CANTIGAS, ...RODA], todas = [...canto, ...PIANISTAS];

describe('Repertório do Rainha do Atlântico', () => {
  it('oferece cinco cantigas e cinco peças distintas, todas com edição e fonte', () => {
    expect(canto).toHaveLength(5);
    expect(PIANISTAS).toHaveLength(5);
    expect(new Set(todas.map(p => p.titulo)).size).toBe(10);
    for (const p of todas) {
      expect(new URL(p.fonte).protocol).toBe('https:');
      expect(p.edicao).toMatch(/\b(1866|1867|1878|1902|1916)\b/);
      expect(segundos(p)).toBeGreaterThan(20);
      expect(Number.isFinite(segundos(p))).toBe(true);
      expect(p.notas.every(([a, d, ...notas]) => a >= 0 && d > 0 && notas.length > 0 &&
        notas.every(n => Number.isInteger(n) && n >= 21 && n <= 108))).toBe(true);
    }
    expect(PIANISTAS.every(p => !p.versos)).toBe(true);
  });

  for (const p of canto) it(p.titulo + ' mantém letra e melodia no mesmo relógio', () => {
    const versos = p.versos!;
    expect(versos[0][0]).toBe(0);
    expect(linha(p, -1)).toEqual({ i: -1, atual: '', proxima: versos[0][1], parte: 0 });
    versos.forEach(([t, texto], i) => {
      const fim = versos[i + 1]?.[0] ?? duracao(p);
      expect(fim).toBeGreaterThan(t);
      expect(p.notas.some(([a]) => a === t)).toBe(true);
      expect(linha(p, t)).toEqual({ i, atual: texto, proxima: versos[i + 1]?.[1] ?? '', parte: 0 });
      expect(linha(p, (t + fim) / 2).parte).toBeCloseTo(.5);
    });
    expect(linha(p, duracao(p)).parte).toBe(1);
  });

  it('conta a entrada, pausa, retoma, encerra, repete e permite tocar piano livre', () => {
    const noop = () => {}, start = vi.fn();
    const gain = { setTargetAtTime: noop, setValueAtTime: noop, linearRampToValueAtTime: noop, exponentialRampToValueAtTime: noop };
    const ctx = {
      state: 'running', currentTime: 10,
      createGain: () => ({ gain, connect: noop, disconnect: noop }),
      createPeriodicWave: noop,
      createOscillator: () => ({ start, stop: noop, frequency: {}, connect: noop, setPeriodicWave: noop }),
    };
    const s = new Sala(ctx as unknown as AudioContext, {} as AudioNode);
    const p = canto[0];
    s.tocar(p);
    expect(s.beat).toBe(-3);
    expect(start).not.toHaveBeenCalled();
    ctx.currentTime += .045 + 4 * 60 / p.bpm;
    s.tick();
    expect(start).toHaveBeenCalled();
    expect(s.beat).toBeCloseTo(1);
    s.pausa();
    ctx.currentTime += 10;
    s.tick();
    expect(s.beat).toBeCloseTo(1);
    s.continua();
    ctx.currentTime += segundos(p);
    s.tick();
    expect(s.fim).toBe(true);
    expect(s.tocando).toBe(false);
    s.continua();
    expect(s.beat).toBe(-3);
    expect(s.fim).toBe(false);
    s.tocar(PIANISTAS[0]);
    expect(s.beat).toBe(0);
    s.tocar(null);
    start.mockClear();
    s.tecla(60);
    expect(start).toHaveBeenCalled();
    expect(s.tocando).toBe(false);
    s.fechar();
  });
});
