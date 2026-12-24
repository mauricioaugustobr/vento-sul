// Christmas in São Telmo: the days on which it snows, what the title says and the switch that turns the snow off.
import { beforeAll, describe, expect, it } from 'vitest';
import { natal, saudacao } from '../src/core/natal.ts';
import { DEFAULTS } from '../src/core/settings.ts';
import type { Game } from '../src/game/game.ts';
import { newGame } from './headless.ts';

let g: Game; beforeAll(async () => { g = await newGame(); g.env.set('limpo', true); }, 60000); const dia = (a: number, m: number, d: number) => new Date(a, m - 1, d, 12);
/** Lets the weather run for some seconds, or until something is the case. */
const passa = (s: number, ate?: () => boolean) => { for (let t = 0; t < s && !ate?.(); t += 0.05) g.env.update(0.05, t, () => 0.5); };

describe('natal', () => {
  it('neva de 1º de dezembro a 6 de janeiro, e só', () => { for (const d of [dia(2026, 12, 1), dia(2026, 12, 24), dia(2026, 12, 31), dia(2027, 1, 1), dia(2027, 1, 6)]) expect(natal(d), d.toDateString()).toBe(true); for (const d of [dia(2026, 11, 30), dia(2027, 1, 7), dia(2027, 6, 24)]) expect(natal(d), d.toDateString()).toBe(false); });
  it('cada data tem a sua saudação', () => { expect(saudacao(dia(2026, 12, 24))[0]).toBe('Feliz Natal!'); expect(saudacao(dia(2026, 12, 25))[0]).toBe('Feliz Natal!'); expect(saudacao(dia(2026, 12, 26))[0]).toBe('Boas festas!'); expect(saudacao(dia(2027, 1, 2))[0]).toBe('Feliz Ano-Novo!'); });
  it('vem ligada, cobre a cidade aos poucos e derrete quando se desliga', () => { expect(DEFAULTS.neve).toBe(true); const e = g.env; e.neva(true); passa(4); expect(e.neve).toBeGreaterThan(0.05); expect(e.cobre).toBeLessThan(1); e.neva(true, true); expect(e.neve).toBe(1); expect(e.cobre).toBe(1); e.neva(false); passa(90, () => e.neve === 0 && e.cobre === 0); expect(e.neve).toBe(0); expect(e.cobre).toBe(0); });
  it('com neve não sorteia chuva, mas a chuva da história manda', () => { const e = g.env; e.neva(true, true); for (let r = 0; r < 1; r += 0.02) { e.random(r); expect(e.weather === 'chuva' || e.weather === 'temporal').toBe(false); } e.set('temporal', true); passa(60, () => e.neve === 0); expect(e.neve).toBe(0); e.set('limpo', true); e.neva(false, true); });
});
