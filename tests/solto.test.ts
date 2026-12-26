// Nobody stays inside a vehicle on foot: not after a scene, not after a change of hero, not after anything else that leaves them there.
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import { dentroDe } from '../src/actors/solto.ts';
import { CARS } from '../src/core/assets.ts';
import { Director } from '../src/game/director.ts';
import { fresh } from '../src/core/save.ts';
import type { Game } from '../src/game/game.ts';
import { LAYER, mask, type RAPIER } from '../src/physics/world.ts';
import { MISSIONS } from '../src/story/missions.ts';
import { level, newGame, run } from './headless.ts';

let g: Game, x: number, y: number, z: number, muro: RAPIER.Collider | null = null; const carros: Auto[] = [];
beforeAll(async () => { g = await newGame(); g.traffic!.density = g.traffic!.parking = 0; g.peds!.density = 0; [x, y, z] = level(g); g.spawnPlayer('nando', x + 4, y + 0.05, z, 0); g.dir = new Director(g); g.dir.load(fresh()); g.dir.couple('nando'); run(g, 0.3); }, 90000);
afterEach(() => { const P = g.player; if (g.dir!.run) { g.dir!.run.wipe(); g.dir!.run = null; } P.script = null; P.control = true; if (muro) g.phys.w.removeCollider(muro, false); muro = null; for (const a of carros.splice(0)) if (!a.gone) g.scrap(a); P.warp(x + 4, y + 0.05, z, 0); g.par!.join(); run(g, 0.1); });
const poe = (id: string, yaw = 0, dx = 0): Auto => { const a = g.auto(id, x + dx, y + 0.05, z, yaw); a.keep = true; carros.push(a); run(g, 0.35); return a; };
/** Puts the feet at a place inside the vehicle, in shares of its width and length. */
const dentro = (a: Auto, fx: number, fz: number) => { const b = a.v.b, m = a.v.model; g.player.walker.place(b.p.x + b.l.x * fx * m.W + b.f.x * fz * m.L, y + 0.02, b.p.z + b.l.z * fx * m.W + b.f.z * fz * m.L, 0); };
/** Can the player walk a metre and a half away, some way or other? */
const anda = () => { const P = g.player, W = P.walker, x0 = W.p.x, z0 = W.p.z; P.control = false; for (let k = 0; k < 8; k++) { const t = (k / 8) * 6.2832; P.script = { x: x0 + Math.sin(t) * 9, z: z0 + Math.cos(t) * 9, speed: 2.4 }; if (run(g, 1, () => Math.hypot(W.p.x - x0, W.p.z - z0) > 1.5)) break; } P.script = null; P.control = true; return Math.hypot(W.p.x - x0, W.p.z - z0); };

describe('ninguém fica preso dentro de um veículo', () => {
  it.each(CARS.filter((c) => !['arraia', 'espuma', 'traineira'].includes(c)))('a pé dentro de %s: sai sozinho e anda', (id) => {
    for (const [fx, fz, yaw] of [[0, 0, 0], [-0.25, 0.1, 0.7], [0.25, 0.1, 0], [0, -0.25, 0.7]]) { const a = poe(id, yaw), P = g.player; g.par!.beside(x + 9, y, z, 0); dentro(a, fx, fz); run(g, 1); expect(dentroDe(g, P.walker.p), `${id} ${fx},${fz}`).toBeNull(); expect(P.walker.mode).toBe('chao'); expect(Math.abs(P.walker.p.y - y)).toBeLessThan(0.4); expect(anda(), `${id} ${fx},${fz}`).toBeGreaterThan(1.4); g.scrap(carros.pop()!); }
  });

  it('com o carro encostado numa parede, sai pelo lado que está livre', () => {
    const a = poe('joaninha'), w = a.v.model.W / 2; muro = g.phys.bloco([[x - w - 0.35, y + 1.5, z, 0.2, 1.5, 6, 0]]); run(g, 0.1); dentro(a, -0.3, 0.12); run(g, 1); const p = g.player.walker.p; expect(dentroDe(g, p)).toBeNull(); expect(p.x, 'não atravessa a parede').toBeGreaterThan(x - w); expect(anda()).toBeGreaterThan(1.4);
  });

  it('quem está em pé na caçamba da picape continua nela', () => {
    const a = poe('boiadeiro'), P = g.player, b = a.v.b, m = a.v.model, cx = b.p.x - b.f.x * m.L * 0.3, cz = b.p.z - b.f.z * m.L * 0.3, h = g.phys.floor(cx, cz, y + 3, mask(0xffff, LAYER.world | LAYER.car)); expect(h).toBeGreaterThan(y + 0.4); P.walker.place(cx, h + 0.05, cz, 0); run(g, 1.5); expect(P.walker.p.y).toBeGreaterThan(y + 0.35); expect(Math.hypot(P.walker.p.x - cx, P.walker.p.z - cz)).toBeLessThan(0.4);
  });

  it('ao trocar de personagem, o outro nunca começa dentro de um carro', () => {
    const a = poe('joaninha'), P = g.player, C = g.par!, era = P.me.id; C.stay = true; C.p.place(a.v.b.p.x, y + 0.02, a.v.b.p.z, 0); expect(C.swap()).toBe(true); expect(P.me.id).not.toBe(era); expect(dentroDe(g, P.walker.p)).toBeNull(); expect(anda()).toBeGreaterThan(1.4); run(g, 0.2); expect(C.swap()).toBe(true); expect(P.me.id).toBe(era);
  });

  it('o par que acaba dentro de um carro sai dele', () => { const a = poe('hum'), C = g.par!; g.player.warp(x + 7, y + 0.05, z, 0); C.stay = true; C.p.place(a.v.b.p.x, y + 0.02, a.v.b.p.z, 0); run(g, 1.2); expect(dentroDe(g, C.p.p)).toBeNull(); C.stay = false; });

  it('um bolsão entre o carro e três paredes não prende ninguém', () => {
    const a = poe('hum'), P = g.player, w = a.v.model.W / 2; muro = g.phys.bloco([[x + w + 1.05, y + 1.6, z, 0.1, 1.6, 0.9, 0], [x + w + 0.5, y + 1.6, z + 0.85, 0.65, 1.6, 0.1, 0], [x + w + 0.5, y + 1.6, z - 0.85, 0.65, 1.6, 0.1, 0]]); run(g, 0.1); P.walker.place(x + w + 0.52, y + 0.02, z, 0); expect(P.walker.fits(x + w + 0.52, y + 0.04, z)).toBe(true); P.control = false;
    for (let k = 0; k < 24 && Math.hypot(P.walker.p.x - (x + w + 0.52), P.walker.p.z - z) < 1.2; k++) { const t = (k / 6) * 6.2832; P.script = { x: P.walker.p.x + Math.sin(t) * 9, z: P.walker.p.z + Math.cos(t) * 9, speed: 2.4 }; run(g, 0.4); } P.script = null; P.control = true; expect(Math.hypot(P.walker.p.x - (x + w + 0.52), P.walker.p.z - z)).toBeGreaterThan(1.2);
  });

  it.each(['nando', 'teo'] as const)('Asa Quebrada: %s chega de carro em cima da marca e sai andando da cena', (hero) => {
    const D = g.dir!, P = g.player, d = MISSIONS.find((m) => m.id === 'm6')!, q = D.spotOf(d); D.couple(hero); D.save.done = MISSIONS.slice(0, MISSIONS.indexOf(d)).map((m) => m.id); P.warp(q.x + 5, g.phys.floor(q.x + 5, q.z, q.y + 1.6) + 0.03, q.z, 0); g.par!.join(); const a = g.auto('joaninha', q.x - 0.4, g.phys.floor(q.x, q.z, q.y + 2) + 0.2, q.z - 0.2, 0.4); a.keep = true; carros.push(a); run(g, 0.5);
    D.start(d); for (let t = 0; t < 20 && D.run && (D.run.film || D.run.t < 0.2); t += 0.1) { if (D.run.film) D.run.skipping = true; run(g, 0.1); } expect(D.run?.film).toBe(false); expect(P.me.id).toBe(hero); expect(dentroDe(g, P.walker.p)).toBeNull(); expect(dentroDe(g, g.par!.p.p)).toBeNull(); expect(a.gone, 'o carro do jogador continua por perto').toBe(false); expect(Math.hypot(a.v.b.p.x - q.x, a.v.b.p.z - q.z)).toBeLessThan(30); expect(anda()).toBeGreaterThan(1.4);
  });
});
