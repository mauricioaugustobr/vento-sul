import { beforeAll, describe, it, expect } from 'vitest';
import { fresh } from '../src/core/save.ts';
import type { Game } from '../src/game/game.ts';
import { Director } from '../src/game/director.ts';
import { comprarCasa } from '../src/game/garagem.ts';
import { classificados, roupas } from '../src/game/shops.ts';
import type { Acao } from '../src/world/plantas.ts';
import { newGame, run } from './headless.ts';

let g: Game, d: Director;
beforeAll(async () => {
  g = await newGame(); g.spawnPlayer('teo', 0, 20, 0, 0);
  d = g.dir = new Director(g);
});
function andar(x: number, z: number, s = 5) {
  const E = g.predios, P = g.player, pt = E.W(x, 0, z);
  P.control = false; P.script = { x: pt.x, z: pt.z, speed: 2.35 };
  const ok = run(g, s, () => !P.script);
  P.control = true; P.script = null;
  const q = E.L(P.walker.p);
  expect(ok, 'de ' + JSON.stringify(q) + ' para ' + x + ', ' + z).toBe(true);
}
function ponto(a: Acao, n = 0) {
  const q = g.predios.nivel.pontos.filter(p => p.a === a)[n];
  expect(q).toBeDefined();
  andar(q.x, q.z);
  run(g, .16);
  const menu = g.predios.offer();
  expect(menu, a).toBeTruthy();
  return menu!;
}
describe('Vida em casa', () => {
  for (const hero of ['teo', 'nando'] as const) it(hero + ' entra pela rua no Bar da Zefa, assiste, troca de roupa e dorme', () => {
    d.load({ ...fresh(), done: ['m1'], hero }); d.couple(hero);
    g.police?.clear(true); run(g, .45);
    const E = g.predios, P = g.player;
    expect(E.moradia).toBe('zefa');
    expect(E.corpo).toBeNull();
    expect(E.dentro).toBe(false);
    E.entrarZefa(); run(g, 3.6);
    expect(P.control).toBe(true);
    expect(E.dentro, JSON.stringify(E.L(P.pos))).toBe(true);
    expect(P.me.id).toBe(hero);
    expect(ponto('balcaoZefa').name?.[0]).toMatch(/pedido/);
    andar(1.45, 3); andar(1.45, -1.02);
    const tv = ponto('televisao');
    expect(tv.name?.[0]).toMatch(/TV/); tv.use(); run(g, .3);
    expect(P.me.an.loop).toBe('sentado'); expect(P.control).toBe(false);
    const antes = E.descanso.tv.canal;
    E.offer()!.use(); expect(E.descanso.tv.canal).not.toBe(antes);
    E.offer()!.alt!.use(); run(g, .4);
    expect(P.control).toBe(true); expect(g.cam.shot).toBeNull();
    andar(2.27, -1.09); andar(0, -1.05);
    expect(ponto('armario').name?.[0]).toMatch(/roupa/);
    const pecas = roupas(g, d, true).items(3);
    expect(pecas.every(it => it.price === 0)).toBe(true);
    const antesPe = d.save.veste[hero].pe;
    pecas.find(it => !it.off)!.buy();
    expect(d.save.veste[hero].pe).not.toBe(antesPe);
    const cama = ponto('cama', hero === 'teo' ? 0 : 1);
    expect(cama.name?.[0]).toMatch(/Dormir|Descansar/);
    P.me.hp = 50; P.stamina = .3; g.env.setTime(22);
    const dia = g.env.day;
    cama.use(); run(g, .6); expect(P.me.an.loop).toBe('deitado'); run(g, 1.8);
    expect(P.me.hp).toBe(P.me.max); expect(P.stamina).toBe(1);
    expect(g.env.day).toBe(dia + 1); expect(g.env.time).toBeCloseTo(6, 1);
    const salvo = structuredClone(d.snapshot()); expect(salvo.moradia).toBe('zefa');
    E.fecha(); d.load(salvo); run(g, .45);
    expect(E.moradia).toBe('zefa'); expect(E.dentro).toBe(true);
    expect(P.me.id).toBe(hero); expect(P.walker.mode).toBe('chao');
    expect(E.L(P.pos).y).toBeCloseTo(E.nivel.y, 1);
    andar(0, -1.09); andar(1.2, -1.1); andar(1.12, 3.7); andar(1.12, 7.4);
    expect(E.dentro).toBe(false);
  });
  it('só mobilia o primeiro andar de cada apartamento para quem tem as chaves', () => {
    d.load({ ...fresh(), done: ['m1'] });
    const E = g.predios;
    for (const im of g.lay.imoveis) {
      const predio = E.casas.find(c => c.i === im.predio)!;
      expect(predio, im.nome).toBeDefined();
      E.abre(predio); E.monta(1);
      expect(E.nivel.pontos.some(p => p.a === 'armario')).toBe(false);
      d.save.imoveis[im.id] = 'teo';
      expect(E.restaurar(im.id)).toBe(true);
      expect(E.moradia).toEqual(im.id);
      expect(E.nivel.pontos.map(q => q.a)).toEqual(expect.arrayContaining(['televisao', 'cama', 'armario']));
      E.fecha();
    }
  });
  it('entrega um carro na rua e uma lancha na marina e registra os dois no mesmo patrimônio', () => {
    d.load({ ...fresh(), done: ['m1'], money: 3000000 }); run(g, .6);
    const lista = classificados(g, d);
    const carro = lista.items(2)[0], lancha = lista.items(1)[2];
    const antes = g.player.money;
    expect(carro.buy()).toBe(true); expect(lancha.buy()).toBe(true);
    expect(g.player.money).toBe(antes - carro.price - lancha.price);
    expect(d.owned.get(0)?.kind).toBe('carro');
    expect(d.owned.get(1)?.id).toBe('arraia');
    const salvo = structuredClone(d.snapshot());
    expect(salvo.garage).toHaveLength(2); d.load(salvo);
    expect(d.save.garage[1].id).toBe('arraia');
    expect(d.fetch(1)?.far).toBe(true);
  });
  it('vende casas no portão e preserva as chaves dos dois ao recarregar', () => {
    const E = g.predios, P = g.player;
    d.load({ ...fresh(), done: ['m1'] }); d.couple('nando');
    const lares = g.lay.lares.filter(l => l.preco > 0);
    expect(lares).toHaveLength(3);
    for (const lar of lares) {
      const e = lar.entrada, c = E.lares.find(q => q.lar === lar)!;
      expect(comprarCasa(g, d, lar)).toBe(false);
      expect(E.acessivel(c)).toBe(false);
      E.fecha(); P.warp(e.x, e.y + .08, e.z, e.r + Math.PI); run(g, .7);
      P.money = lar.preco - 1; expect(comprarCasa(g, d, lar)).toBe(false);
      P.money++; expect(comprarCasa(g, d, lar), lar.nome).toBe(true);
      expect(P.money).toBe(0); expect(comprarCasa(g, d, lar)).toBe(false);
      expect(E.moradia).toBe(lar.id); expect(d.save.imoveis[lar.id]).toBe('nando');
      const [gx, gz] = lar.portao!, x = E.nivel.xd;
      andar(gx, gz - .65); andar(x, gz - 2.1); andar(x, lar.p.porta[3] - 1.2);
      expect(E.dentro).toBe(true);
      const salvo = structuredClone(d.snapshot());
      E.fecha(); d.load({ ...salvo, hero: 'teo' }); run(g, .5);
      expect(E.moradia).toBe(lar.id); expect(E.dentro).toBe(true);
      expect(P.me.id).toBe('teo');
      expect(E.nivel.pontos.map(p => p.a)).toEqual(expect.arrayContaining(['cama', 'televisao', 'armario']));
      d.couple('nando');
    }
  });
});
