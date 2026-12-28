// The emergency clinic: a number, a wait, the nurse, another wait, the doctor, an X-ray that does not work, and home again, cured and with nothing to pay.
import { describe, expect, it } from 'vitest';
import type { Game } from '../src/game/game.ts';
import { LOCAL, LUGARES } from '../src/game/upa.ts';
import { ESPERA, GRAVADAS, MEDICA } from '../src/game/plantao.ts';
import { Par } from '../src/game/par.ts';
import { newGame, run } from './headless.ts';
import indice from '../public/vozes/index.json';
import sons from '../public/sons/index.json';
import { key } from '../src/audio/dub.ts';

/** The player stands at this spot of the clinic; the couple is together. */
function em(g: Game, u: number, v: number, du = 0, dv = 1) { const U = g.upa!, [x, z] = U.mundo(u, v), r = Math.atan2(du, -dv) + U.L.r; g.player.warp(x, U.L.y + 0.05, z, r); if (g.par) g.par.beside(x + Math.cos(r) * 0.9, U.L.y + 0.05, z - Math.sin(r) * 0.9, r); run(g, 0.2); }
async function chega(cidade = 'saotelmo', vida = 60): Promise<Game> { const g = await newGame({}, 60, cidade), [x, z] = g.upa!.mundo(-0.4, -4.5); g.spawnPlayer('teo', x, g.upa!.L.y + 0.05, z, 0); run(g, 0.1); g.par = new Par(g, 'nando', x + 1.1, g.upa!.L.y + 0.05, z, 0); g.env.set('limpo', true); g.env.setTime(9); g.player.me.hp = vida; run(g, 1.5); return g; }
const oferta = (g: Game) => g.upa!.offer()?.name[0] ?? '';
const usa = (g: Game, nome: string) => { const o = g.upa!.offer(); expect(o?.name[0]).toBe(nome); o!.use(); run(g, 0.1); };
const senta = (g: Game) => { const k = LUGARES.findIndex((_, n) => n % 4 < 3 && !g.upa!.gente.some((q) => q.lugar === n || q.lugar === n + 1) && n >= 24); em(g, LUGARES[k][0], LUGARES[k][1] + 0.7); usa(g, 'Sentar e esperar'); return k; };

describe('the emergency clinic', () => {
  it('takes one through the whole visit: number, nurse, doctor, broken X-ray, cured for nothing', async () => {
    const g = await chega(), U = g.upa!, P = g.player, cofre = P.money, h0 = P.stats.fila; expect(oferta(g)).toBe(''); em(g, ...LOCAL.totem, 1, 0); usa(g, 'Retirar uma senha'); expect(U.passo).toBe('espera1'); expect(U.cor).toBe('verde');
    senta(g); expect(U.assento).toBeGreaterThanOrEqual(0); expect(P.me.an.loop).toBe('sentado'); run(g, 3); expect(g.par!.p.an.loop, 'the other one sits down too').toBe('sentado'); expect(oferta(g)).toBe('Levantar'); expect(U.offer()!.alt!.name[0]).toBe('Cochilar até chamarem'); const t0 = U.numero;
    expect(run(g, 60, () => U.passo === 'triagem' && U.assento < 0), 'the number comes up').toBe(true); expect(U.numero).toBe(147); expect(t0).toBeLessThan(147); expect(P.locked).toBe(false); expect(g.par!.p.an.loop).toBe('');
    em(g, -14.9, -1.2); expect(run(g, 20, () => oferta(g) === 'Sentar com o enfermeiro')).toBe(true); usa(g, 'Sentar com o enfermeiro'); expect(run(g, 30, () => U.passo === 'espera2')).toBe(true); senta(g); run(g, 1); U.offer()!.alt!.use(); /* asleep until they call */
    expect(run(g, 40, () => U.passo === 'medica1' && U.assento < 0)).toBe(true); em(g, 8.5, 7.2); expect(run(g, 25, () => oferta(g) === 'Falar com a médica')).toBe(true); usa(g, 'Falar com a médica'); expect(run(g, 40, () => U.passo === 'raiox')).toBe(true); expect(P.me.hp).toBeLessThan(P.me.max);
    em(g, ...LOCAL.raiox); usa(g, 'Fazer o raio X'); expect(U.passo).toBe('medica2'); em(g, 8.5, 7.2); usa(g, 'Falar com a médica'); expect(run(g, 40, () => U.passo === '')).toBe(true); expect(P.me.hp).toBe(P.me.max); expect(P.money, 'nobody pays').toBe(cofre); expect(P.locked).toBe(false); expect(P.stats.fila - h0, 'hours in the queue').toBeGreaterThan(3); expect(P.stats.upas).toBe(1); expect(U.dentro(P.me.p)).toBe(true);
  });
  it('lets the badly hurt go first, and whoever leaves loses their turn', async () => {
    const g = await chega('saotelmo', 20), U = g.upa!, P = g.player; em(g, ...LOCAL.totem, 1, 0); usa(g, 'Retirar uma senha'); expect(U.cor).toBe('vermelha'); expect(U.passo).toBe('triagem'); em(g, -14.9, -1.2); expect(run(g, 20, () => oferta(g) === 'Sentar com o enfermeiro')).toBe(true); usa(g, 'Sentar com o enfermeiro'); expect(run(g, 30, () => U.passo === 'medica1')).toBe(true); em(g, 8.5, 7.2); expect(run(g, 20, () => oferta(g) === 'Falar com a médica')).toBe(true); usa(g, 'Falar com a médica'); expect(run(g, 40, () => U.passo === '')).toBe(true); expect(P.me.hp).toBe(P.me.max);
    em(g, ...LOCAL.totem, 1, 0); usa(g, 'Retirar uma senha'); expect(U.cor).toBe('azul'); const [x, z] = U.mundo(-0.4, -60); P.warp(x, g.phys.floor(x, z, U.L.y + 40) + 0.05, z, 0); run(g, 1); expect(U.passo).toBe('');
  });
  it('is full of people who sit on chairs, stand on the floor and never walk through a wall', async () => {
    const g = await chega(), U = g.upa!; run(g, 70, () => { for (const q of U.gente) { expect(Number.isFinite(q.u + q.v + q.yaw)).toBe(true); if (q.em === 'vai' && q.v > -6.4) for (const [u0, v0, u1, v1] of [[-12.1, -6.7, -12.1, -1.95], [-12.1, -0.55, -12.1, 3.1], [-18.7, 3.1, -12.1, 3.1], [10.6, -6.7, 10.6, 3.1], [-3.2, 5.5, 8.05, 5.5], [9.45, 5.5, 18.7, 5.5]]) { const d = u0 === u1 ? Math.abs(q.u - u0) : Math.abs(q.v - v0), ao = u0 === u1 ? q.v > v0 && q.v < v1 : q.u > u0 && q.u < u1; if (ao) expect(d, `${q.u.toFixed(1)},${q.v.toFixed(1)}`).toBeGreaterThan(0.05); } } return false; });
    expect(U.gente.length).toBeGreaterThan(3); const s = U.gente.filter((q) => q.em === 'sentado' && q.lugar >= 0); expect(s.length).toBeGreaterThan(1); expect(new Set(s.map((q) => q.lugar)).size, 'one to a chair').toBe(s.length); for (const q of s) expect(q.p.an.loop).toBe('sentado');
    /* a shot, and the hall is empty */ g.noise(U.L.x, U.L.z, 40, null); run(g, 0.5); expect(U.gente.length).toBeLessThan(3);
  });
  it('is where one wakes up on a bad day: beside a stretcher, with a small bill for the medicine', async () => {
    const g = await chega(), U = g.upa!, P = g.player; P.money = 1000; P.me.hp = 0; P.me.dead = true; (g.dir as unknown as { hospital: () => void } | null)?.hospital(); if (!g.dir) return; run(g, 0.5); expect(P.me.dead).toBe(false); expect(U.dentro(P.me.p)).toBe(true); expect(P.money).toBeGreaterThan(850); expect(P.money).toBeLessThan(1000);
  });
  it('has every line recorded, and coughs, sneezes and a printer', () => {
    for (const [v, t] of GRAVADAS) expect((indice as { l: Record<string, unknown> }).l[key(v, t)], `${v}: ${t}`).toBeTruthy(); expect(new Set(ESPERA.map((e) => e[0])).size).toBe(2); expect(MEDICA.quebrado[0]).toContain('olhômetro'); for (const s of ['tosse', 'tossinha', 'espirro', 'senha', 'impressora']) expect((sons as unknown as Record<string, [string, unknown]>)[s]?.[0], s).toBe('upa');
  });
});
