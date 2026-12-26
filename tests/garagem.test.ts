import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { exportGame, fresh, importGame, type Save } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { comprarImovel } from '../src/game/garagem.ts';
import { oficina, type Shop } from '../src/game/shops.ts';
import type { Imovel } from '../src/world/imoveis.ts';
import { newGame, run } from './headless.ts';

let g: Game, d: Director, A: Imovel, B: Imovel;
const pickup = { id: 'hum', c1: 0x904711, c2: 0xf0f0f0, kit: '', box: false };

beforeAll(async () => {
  g = await newGame();
  const s = g.lay.spots.praca;
  g.spawnPlayer('teo', s.x, s.y, s.z, 0);
  d = g.dir = new Director(g);
  [A, B] = g.lay.imoveis;
  g.traffic!.paused = true;
}, 60000);
beforeEach(() => {
  d.reset();
  const p = A.entrada;
  d.load({ ...fresh(), x: p.x, y: p.y + 0.1, z: p.z, money: 50000 });
  d.couple('teo');
  run(g, 0.12);
});
afterEach(() => {
  if (g.player.auto) g.player.leave(true);
  g.par!.join();
  for (const a of [...g.autos]) if (!g.garage.has(a) && a.role === 'jogador') g.scrap(a);
});

function ir(im: Imovel) {
  const p = im.entrada;
  g.player.warp(p.x, p.y + 0.06, p.z); g.par!.join();
}
function dirigir(id: string, im = A) {
  const p = im.entrada;
  const a = g.auto(id, p.x, p.y + 0.1, p.z, p.r, { c1: pickup.c1, c2: pickup.c2 });
  g.player.sitIn(a); a.board(g.par!.p, 1);
  return a;
}
/** Use the real proximity prompt and shop actions, without a browser. */
function abrir() {
  d.update(1 / 60);
  expect(d.near?.name[0]).toMatch(/garagem|comprar imóvel/i);
  let loja!: Shop;
  g.hud = { open: (_k: string, s: Shop) => { loja = s; } } as unknown as Game['hud'];
  try { d.near!.use(); } finally { g.hud = null; }
  expect(loja.kind).toBe('garagem');
  return loja;
}
function comprar(im = A) {
  ir(im);
  const item = abrir().items()[0];
  expect(item.name[0]).toBe('Comprar imóvel');
  expect(item.price).toBe(im.preco);
  item.buy();
}
const salvo = (): Save => importGame(exportGame(d.save))!;

describe('garagens por imóvel em São Telmo', () => {
  it('oferece cada imóvel a pé, registra quem comprou e cobra só uma vez', () => {
    const locais = d.places.filter((q) => q.kind === 'garagem');
    expect(locais.length).toBeGreaterThanOrEqual(3);
    expect(locais.map((q) => q.imovel)).toEqual(g.lay.imoveis);
    let dinheiro = g.player.money;
    for (const q of locais) {
      const im = q.imovel!;
      expect(q.name[0]).toContain('À venda');
      ir(im); const item = abrir().items()[0];
      item.buy(); item.buy(); dinheiro -= im.preco;
      expect(g.player.money).toBe(dinheiro);
      expect(q.name[0]).toContain('Garagem de Téo e Nando');
      expect(d.save.imoveis[im.id]).toBe('teo');
      expect(abrir().greet[0]).toContain('Entre com um veículo');
    }
    expect(salvo().imoveis).toEqual(d.save.imoveis);
  });

  it('recusa compra de longe, dirigindo ou sem saldo, mantendo o marcador de venda', () => {
    expect(comprarImovel(g, d, B)).toBe(false);
    dirigir('hum'); d.update(1 / 60);
    expect(d.near?.name[0]).toContain('Saia do veículo');
    expect(comprarImovel(g, d, A)).toBe(false);
    g.player.leave(true); g.par!.join(); ir(A);
    g.player.money = A.preco - 1; abrir().items()[0].buy();
    expect(g.player.money).toBe(A.preco - 1); expect(d.save.imoveis).toEqual({});
  });

  it.each(['hum', 'ferrao', 'magrela', 'estradeiro'])('mantém %s visível onde Téo estacionou, inclusive após recarregar com Nando', (id) => {
    comprar();
    const P = g.player, a = dirigir(id), p = A.vagas[1];
    a.v.hp = 725; a.dirt = 0.4;
    const custo = oficina(g, d, a).items().find((it) => it.name[0].startsWith('Trocar as placas'))!.price;
    const item = abrir().items()[1];
    expect(item.price).toBe(custo); expect(item.off).toBeUndefined();
    item.buy(); item.buy();
    expect(P.money).toBe(50000 - A.preco - custo);
    expect(P.auto).toBeNull(); expect(g.par!.p.auto).toBeNull(); expect(g.par!.p.gone).toBe(false);
    expect(g.autos).toContain(a); expect(a.gone).toBe(false);
    expect(d.owned.get(0)).toBe(a); expect(g.garage.size).toBe(1);
    expect(d.save.garage).toEqual([{ ...pickup, id, hp: 725, dirt: 0.4, vaga: { garagem: A.id, numero: 2 } }]);
    // The same impulse should move the vehicle only once its driver is back.
    const impulso = { x: Math.sin(p.r) * a.v.spec.m * 4, y: 0, z: Math.cos(p.r) * a.v.spec.m * 4 };
    a.v.b.b.applyImpulse(impulso, true);
    run(g, 0.7);
    expect(a.v.b.p.x).toBeCloseTo(p.x, 3); expect(a.p.z).toBeCloseTo(p.z, 3);
    expect(a.v.speedAbs).toBeLessThan(0.01);
    d.couple('nando'); comprar(B);
    expect(abrir().items()).toHaveLength(0);
    expect(d.fetch(0)).toMatchObject({ x: p.x, z: p.z });
    expect(d.owned.get(0)).toBe(a);
    d.load(salvo()); run(g, 0.3);
    expect(a.gone).toBe(true);
    expect(P.me.id).toBe('nando');
    expect(d.save.imoveis).toEqual({ [A.id]: 'teo', [B.id]: 'nando' });
    expect(g.garage.size).toBe(1);
    const b = d.owned.get(0)!;
    expect(b).toMatchObject({ id, c1: pickup.c1, c2: pickup.c2, dirt: 0.4, stolen: false });
    expect(b.v.hp).toBe(725); expect(b.v.b.p.x).toBeCloseTo(p.x, 3);
    ir(A); const retirada = abrir().items()[0];
    expect(retirada.note).toEqual(['Vaga 2', 'Vaga 2', 'Vaga 2']);
    retirada.buy(); retirada.buy();
    expect(P.auto).toBe(b); expect(b.driver?.id).toBe('nando'); expect(g.par!.aboard).toBe(true);
    expect(d.vaga(0)).toBeUndefined(); expect(salvo().garage[0].vaga).toBeUndefined();
    b.v.b.b.applyImpulse(impulso, true);
    run(g, 0.25);
    expect(Math.hypot(b.v.b.p.x - p.x, b.v.b.p.z - p.z)).toBeGreaterThan(0.1);
    b.v.place(B.entrada.x, B.entrada.y + 0.10, B.entrada.z, B.entrada.r); run(g, 0.15);
    const volta = abrir().items()[0]; expect(volta.price).toBe(0); volta.buy();
    expect(d.save.garage).toHaveLength(1); expect(P.money).toBe(50000 - A.preco - B.preco - custo);
    expect(d.vaga(0)).toMatchObject({ garagem: B.id, numero: 1 });
    expect(d.owned.get(0)).toBe(b); expect(P.auto).toBeNull();
    ir(A); expect(abrir().items()).toHaveLength(0);
  });

  it('preserva os índices do save antigo e distingue dois carros iguais, barcos e aviões', () => {
    const { imoveis: _, ...antigo } = fresh();
    const s = { ...antigo, done: ['m1'], garage: [{ ...pickup, id: 'arraia' }, { ...pickup }, { ...pickup, id: 'andorinha' }, { ...pickup }] };
    d.load(importGame(JSON.stringify(s))!);
    expect(d.save.imoveis).toEqual({}); expect(d.save.garage).toEqual(s.garage);
    comprar();
    expect(abrir().items()).toHaveLength(0);
    expect(d.fetch(3)).toBeTruthy();
    const a = d.owned.get(3)!;
    expect(a.v.hp).toBe(1000);
    a.v.place(A.entrada.x, A.entrada.y + 0.1, A.entrada.z, A.entrada.r);
    g.player.sitIn(a); a.paint(0xff0000, 0x00ff00);
    abrir().items()[0].buy();
    expect(d.save.done).toEqual(['m1']); expect(d.save.garage).toHaveLength(4);
    expect(d.save.garage[1]).toEqual(pickup);
    expect(d.save.garage[3]).toMatchObject({ c1: 0xff0000, c2: 0x00ff00, vaga: { garagem: A.id, numero: 1 } });
  });

  it('não sobrepõe uma vaga ocupada, respeita a capacidade e libera a vaga ao entrar pela porta', () => {
    comprar();
    const a = dirigir('hum');
    abrir().items()[0].buy();
    const b = dirigir('ferrao'), antes = g.player.money;
    const ocupada = abrir().items()[0];
    expect(ocupada.off?.[0]).toBe('Vaga ocupada');
    ocupada.buy();
    expect(g.player.money).toBe(antes); expect(g.player.auto).toBe(b); expect(a.gone).toBe(false);
    const p = A.vagas[1], bloqueio = g.auto('hum', p.x, p.y, p.z, p.r);
    abrir().items()[1].buy();
    expect(bloqueio.gone).toBe(false); expect(g.player.auto).toBe(b);
    g.scrap(bloqueio); abrir().items()[1].buy();
    expect(g.garage.size).toBe(2); expect(abrir().items()).toHaveLength(2);
    const c = dirigir('magrela');
    expect(abrir().greet[0]).toBe('Sem vaga livre');
    expect(abrir().items().every((q) => q.off)).toBe(true);
    g.player.leave(true); g.par!.join(); g.scrap(c);
    const porta = a.door(0);
    g.player.warp(porta.x, A.vagas[0].y + 0.08, porta.z);
    g.player.board(a);
    expect(run(g, 6, () => g.player.auto === a)).toBe(true);
    expect(d.vaga(0)).toBeUndefined(); expect(d.vaga(1)?.numero).toBe(2);
    expect(g.player.auto).toBe(a); expect(a.stolen).toBe(false);
    expect(abrir().items()[0].off).toBeUndefined();
  });

  it('recria todas as vagas de todos os imóveis uma vez, sem misturar as listas', () => {
    const s = salvo();
    for (const im of g.lay.imoveis) {
      s.imoveis[im.id] = 'nando';
      im.vagas.forEach((_, i) => s.garage.push({ ...pickup, vaga: { garagem: im.id, numero: i + 1 } }));
    }
    d.load(s);
    run(g, 0.3);
    expect(d.owned.size).toBe(s.garage.length);
    expect(g.garage.size).toBe(s.garage.length);
    for (const im of g.lay.imoveis) {
      ir(im);
      expect(abrir().items()).toHaveLength(im.vagas.length);
      for (const p of im.vagas) {
        const carros = g.autos.filter((a) => Math.hypot(a.p.x - p.x, a.p.z - p.z) < 1);
        expect(carros, im.nome).toHaveLength(1);
        expect(g.owned(carros[0])).toBe(true);
      }
    }
  });

  it('não cria cópias se uma vaga de um save importado for inválida ou repetida', () => {
    comprar();
    const vaga = { garagem: A.id, numero: 1 };
    d.save.garage.push({ ...pickup, vaga }, { ...pickup, vaga }, { ...pickup, vaga: { garagem: B.id, numero: 2 } });
    d.load(salvo()); d.load(salvo());
    expect(d.save.garage).toHaveLength(3);
    expect(d.save.garage.map((q) => q.vaga)).toEqual([vaga, undefined, undefined]);
    expect(d.owned.size).toBe(1); expect(g.garage.size).toBe(1);
  });

  it('recusa uma viatura, um veículo de missão e uma troca de placas sem dinheiro', () => {
    comprar();
    const a = dirigir('marujo'); a.kit = 'patrol';
    expect(abrir().items()[0].off?.[0]).toBe('Viatura não dá');
    abrir().items()[0].buy(); expect(g.player.auto).toBe(a);
    a.kit = ''; a.tag = 'missao';
    expect(abrir().items()[0].off).toBeTruthy(); abrir().items()[0].buy();
    a.tag = ''; a.stolen = true; g.player.money = 0;
    abrir().items()[0].buy(); expect(g.player.money).toBe(0); expect(g.player.auto).toBe(a);
    expect(d.save.garage).toEqual([]); expect(a.gone).toBe(false);
  });
});
