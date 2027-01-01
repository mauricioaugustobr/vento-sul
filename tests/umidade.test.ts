import { describe, expect, it, vi } from 'vitest';
import type { Person } from '../src/actors/person.ts';
import { Umidade } from '../src/actors/umidade.ts';
import { AO_AR_LIVRE, CONVERSIVEIS } from '../src/physics/cabine.ts';
import { aplicarPassagem, registrarPassagem } from '../src/game/continuidade.ts';
import type { Game } from '../src/game/game.ts';

const niveis = (f: Umidade) => [f.barra, f.tronco, f.rosto, f.cabelo];

describe('Superfícies molhadas', () => {
  it('leva a umidade dos dois protagonistas por identidade e a palheta só para o mesmo carro', () => {
    const cena = (inverso: boolean, plate: number) => ({
      env: { frente: () => ({}), continuar: vi.fn() }, time: 19,
      player: {
        me: { id: inverso ? 'nando' : 'teo', umidade: new Umidade() },
        auto: { id: 'sp11', plate, fasePalheta: undefined as number | undefined },
      },
      par: { p: { id: inverso ? 'teo' : 'nando', umidade: new Umidade() } },
    }) as unknown as Game;
    const origem = cena(false, 45);
    origem.player.me.umidade.molhar(.4, 0, 1.83, .014);
    origem.par!.p.umidade.molhar(.4, 0, .32, .014);
    origem.player.auto!.fasePalheta = .82;
    const estado = registrarPassagem(origem);
    origem.player.me.umidade.barra = 0;
    const chegada = cena(true, 45);
    aplicarPassagem(chegada, estado);
    expect(niveis(chegada.par!.p.umidade)).toEqual([1, 1, 1, 1]);
    expect(niveis(chegada.player.me.umidade)).toEqual([1, 0, 0, 0]);
    expect(chegada.player.auto!.fasePalheta).toBe(.82);
    const outro = cena(false, 56);
    aplicarPassagem(outro, estado);
    expect(outro.player.auto!.fasePalheta).toBeUndefined();
  });

  it('distingue molhar os pés, nadar na superfície e mergulhar', () => {
    const f = new Umidade();
    f.molhar(.4, 0, .36, .012);
    expect(niveis(f)).toEqual([1, 0, 0, 0]);
    f.molhar(.4, 0, 1.33, .012);
    expect(niveis(f)).toEqual([1, 1, 0, 0]);
    f.molhar(.4, 0, 1.83, .012);
    expect(niveis(f)).toEqual([1, 1, 1, 1]);
    f.molhar(7, 0, 0, .018);
    expect(f.rosto).toBeLessThan(f.cabelo);
    expect(f.cabelo).toBeLessThan(f.tronco);
    expect(f.tronco).toBeLessThan(f.barra);
    f.molhar(200, 0, 0, .018);
    expect(niveis(f)).toEqual([0, 0, 0, 0]);
  });

  it('seca mais rápido com o ar quente, mas não perde a umidade ao entrar no carro', () => {
    const quente = new Umidade(), frio = new Umidade();
    for (const f of [quente, frio]) f.molhar(.5, 0, 2, .01);
    quente.molhar(9, 0, -99, .024);
    frio.molhar(9, 0, -99, .009);
    expect(quente.barra).toBeLessThan(frio.barra);
    expect(quente.barra).toBeGreaterThan(0);
  });

  it('o carro fechado e a marquise oferecem abrigo, o conversível e a moto não', () => {
    const ray = vi.fn(() => false);
    const g = { player: { me: null as unknown as Person, walker: { depth: 0 } },
      env: { rain: 1, ar: { secagem: .014 } }, phys: { ray }, predios: { dentro: false } };
    const p = g.player.me = { g, p: { x: 0, y: 0, z: 0 }, auto: { id: 'sp21' } } as unknown as Person;
    const f = new Umidade();
    f.atualizar(p, 1, 3);
    expect(niveis(f)).toEqual([0, 0, 0, 0]);
    expect(ray).not.toHaveBeenCalled();
    expect([...CONVERSIVEIS].every(id => AO_AR_LIVRE.has(id))).toBe(true);
    for (const id of ['sp11', 'sp01', 'ferrao']) {
      const antes = f.tronco;
      p.auto = { id } as Person['auto'];
      f.atualizar(p, .4, 3);
      expect(f.tronco).toBeGreaterThan(antes);
    }
    p.auto = null;
    const antes = f.tronco;
    ray.mockReturnValue(true);
    f.atualizar(p, .4, 3);
    expect(f.tronco).toBeLessThan(antes);
    expect(f.tronco).toBeGreaterThan(0);
    p.auto = { id: 'sp08' } as Person['auto'];
    f.atualizar(p, .6, 3);
    expect(f.tronco).toBeGreaterThan(0);
    expect(f.tronco).toBeLessThan(antes);
  });
});
