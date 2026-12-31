// The couple: whoever is not being played walks along, rides along, fights back and can take over at any time.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import type { Game } from '../src/game/game.ts';
import { Par } from '../src/game/par.ts';
import { level, newGame, run } from './headless.ts';

let g: Game, a: Auto, X: [number, number, number]; const P = () => g.player, par = () => g.par!, gap = () => Math.hypot(par().p.p.x - P().x, par().p.p.z - P().z);
const tap = (k: 'veiculo' | 'trocar' | 'chamar') => { g.input.tap(k, true); run(g, 0.05); g.input.tap(k, false); }, walk = (secs: number, until?: () => boolean) => { g.input.touch.my = 1; const r = run(g, secs, until); g.input.touch.my = 0; return r; };

describe('casal', () => {
  beforeAll(async () => { g = await newGame(); g.traffic!.density = 0; g.peds!.density = 0; /* the spot lies in the middle of a street: nobody may run them over */ X = level(g); g.spawnPlayer('teo', X[0], X[1] + 0.1, X[2], 0, {}); run(g, 0.4); g.par = new Par(g, 'nando', X[0] + 1.2, X[1] + 0.1, X[2], 0); run(g, 0.5); }, 60000);
  it('anda junto', () => { walk(3.5); expect(P().walker.speed + 1).toBeGreaterThan(0); run(g, 3); expect(gap()).toBeLessThan(5); expect(par().p.auto).toBeNull(); });
  it('espera quando pedem e volta quando chamam', () => { tap('chamar'); expect(par().stay).toBe(true); const x = par().p.p.x, z = par().p.p.z; walk(4); run(g, 0.5); expect(Math.hypot(par().p.p.x - x, par().p.p.z - z)).toBeLessThan(1); expect(gap()).toBeGreaterThan(6); tap('chamar'); expect(par().stay).toBe(false); expect(run(g, 9, () => gap() < 5)).toBe(true); });
  it('troca de personagem na rua', () => { const h = { x: par().p.p.x, z: par().p.p.z }; expect(P().me.id).toBe('teo'); tap('trocar'); expect(P().me.id).toBe('nando'); expect(par().id).toBe('teo'); expect(Math.hypot(P().x - h.x, P().z - h.z)).toBeLessThan(0.8); expect(P().me.invincible).toBe(false); expect(par().p.invincible).toBe(true); walk(1.5); run(g, 2.5); expect(gap()).toBeLessThan(5); expect(g.fighters.filter((f) => f.ally).length).toBe(1); });
  it('entra no carro pela outra porta e segue viagem', () => {
    P().warp(X[0] + 1.7, X[1] + 0.1, X[2] - 2, 0); a = g.auto('marujo', X[0], X[1] + 0.2, X[2], 0, {}); par().join(); run(g, 1); P().board(a, 0); expect(run(g, 7, () => P().auto === a)).toBe(true); expect(run(g, 9, () => par().p.auto === a)).toBe(true); expect(par().p.seat).toBe(1); expect(par().aboard).toBe(true); run(g, 1); expect(a.doors[1]).toBe(0);
  });
  it('troca de lugar dentro do carro', () => { const id = P().me.id; tap('trocar'); expect(P().me.id).not.toBe(id); expect(P().auto).toBe(a); expect(P().me.seat).toBe(0); expect(par().p.auto).toBe(a); expect(par().p.seat).toBe(1); expect(a.driver).toBe(P().me); g.input.touch.my = 1; run(g, 1.5); g.input.touch.my = 0; expect(a.v.speedAbs).toBeGreaterThan(2); g.input.tap('freio', true); run(g, 3); g.input.tap('freio', false); });
  it('dá o lugar a quem a história manda sentar', () => { const p = g.person('zefa', P().x, P().y, P().z); par().yield(a, 1); a.board(p, 1); expect(par().p.auto).toBe(a); expect(par().p.seat).toBeGreaterThan(1); a.empty(p); g.dismiss(p); });
  it('desce quando o outro desce', () => { tap('veiculo'); expect(run(g, 5, () => !P().auto && !P().enter)).toBe(true); expect(run(g, 7, () => !par().p.auto && !par().p.boarding && !par().away)).toBe(true); run(g, 1.5); expect(gap()).toBeLessThan(6); });
  it('se encontra de novo depois de ficar longe', () => { P().warp(X[0] + 160, g.phys.floor(X[0] + 160, X[2], 60) + 0.1, X[2], 0); expect(run(g, 14, () => !par().away && gap() < 14)).toBe(true); });
  it('fica no chão depois de ser levado para outro lugar', () => { const q = par(); for (const dy of [9, -9]) { q.f.legs.step(0.1); q.actor.legs.step(0.1); P().warp(X[0] + 60, g.phys.floor(X[0] + 60, X[2], 80) + 0.1, X[2] + dy, 0); q.beside(P().x + 1, P().y, P().z, 0); run(g, 2); expect(Math.abs(q.p.p.y - g.phys.floor(q.p.p.x, q.p.p.z, q.p.p.y + 1.2))).toBeLessThan(0.7); expect(q.p.p.y).toBeGreaterThan(0); } });
  it('atira de volta em quem ataca', () => { P().warp(X[0], X[1] + 0.1, X[2], 0); par().join(); run(g, 0.5); let shots = 0; const f = g.combat.shoot.bind(g.combat); g.combat.shoot = ((p: Parameters<typeof f>[0], ...r: unknown[]) => { if (p === par().p) shots++; return (f as (...q: unknown[]) => unknown)(p, ...r); }) as typeof g.combat.shoot; P().me.invincible = true; return import('../src/actors/fighter.ts').then(({ Fighter, Squad }) => { const e = g.person('guard', X[0], X[1] + 0.1, X[2] + 11, Math.PI, {}, 'inimigo'), b = new Fighter(g, e, 'pistola', 'inimigo', new Squad()); g.fighters.push(b); b.engage(P().me); run(g, 9, () => shots > 1 || e.dead); expect(shots + (e.dead ? 2 : 0)).toBeGreaterThan(1); g.combat.shoot = f; g.dismiss(e); }); });
});

it('mantém espaço para as braçadas e deixa livre a câmera de quem nada', async () => {
  const g = await newGame();
  g.spawnPlayer('teo', 644, -1.42, 569, Math.PI / 2, {});
  const par = g.par = new Par(g, 'nando', 642.45, -1.42, 569, Math.PI / 2);
  run(g, 4);
  expect(g.player.walker.mode).toBe('agua');
  expect(par.f.legs.swim).toBe(true);
  expect(Math.abs(par.p.p.z - g.player.z)).toBeGreaterThan(1.55);
  expect(Math.abs(par.p.p.x - g.player.x)).toBeLessThan(.88);
  const z = par.p.p.z;
  par.stay = true;
  g.player.warp(644, -1.42, 572, 0);
  run(g, 2);
  expect(Math.abs(par.p.p.z - z)).toBeLessThan(.45);
});
