import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { exportGame, fresh, importGame } from '../src/core/save.ts';
import { SIDES } from '../src/game/activities.ts';
import { Director } from '../src/game/director.ts';
import { portaDe } from '../src/game/entregas.ts';
import type { Game } from '../src/game/game.ts';
import { armas, levar, oficina, pay, posto, veiculos, type Shop } from '../src/game/shops.ts';
import { COISAS } from '../src/game/weapons.ts';
import { Run } from '../src/story/run.ts';
import { newGame } from './headless.ts';

let g: Game, d: Director;
beforeAll(async () => {
  g = await newGame();
  const s = g.lay.spots.praca;
  g.spawnPlayer('teo', s.x, s.y, s.z, 0);
  d = g.dir = new Director(g);
});
beforeEach(() => {
  d.reset();
  d.load({ ...fresh(), money: 1_000_000 });
  g.traffic!.paused = true;
});
afterEach(() => {
  vi.restoreAllMocks();
  if (g.player.auto) g.player.leave(true);
});

function ownedCar(id = 'joaninha') {
  const p = g.player;
  const a = g.auto(id, p.x + 4, p.y, p.z, 0);
  a.v.hp = 600; a.dirt = 0.7;
  d.keep(a);
  return a;
}
function buy(shop: Shop, name: string, tab = 0) {
  const item = shop.items(tab).find((i) => i.name[0] === name)!;
  expect(item.off).toBeUndefined();
  expect(pay(g, item.price)).toBe(true);
  item.buy();
  return item.price;
}

describe('entrega de veículos', () => {
  it('recusa a entrega onde não existe marina ou pista sem perder o veículo ou cobrar', () => {
    const spots = g.lay.spots, backup = { ...spots };
    try {
      for (const key of Object.keys(spots)) if (/^(jet\d|lancha\d|heli\d|aviao\d|jato)/.test(key)) delete spots[key];
      for (const id of ['espuma', 'traineira', 'arraia', 'andorinha', 'beijaflor', 'carcara']) {
        const i = d.save.garage.push({ id, c1: 1, c2: 2, kit: '', box: false }) - 1;
        expect(d.fetch(i)).toBeNull();
        expect(d.buyCar(id, 1, 2)).toBe(false);
        expect(d.save.garage).toHaveLength(i + 1);
      }
      expect(d.owned.size).toBe(0);
      expect(g.player.money).toBe(1_000_000);
    } finally { Object.assign(spots, backup); }
  });

  it('usa um segundo píer, preserva barcos já entregues e não cobra com todos os píeres ocupados', () => {
    const items = veiculos(g, d, 'mar').items();
    const slots = Object.keys(g.lay.spots).filter((k) => /^lancha\d+$/.test(k));
    expect(slots.length).toBeGreaterThan(1);
    slots.forEach((_, i) => {
      const item = items[i ? 2 : 1], before = g.player.money;
      item.buy();
      expect(g.player.money).toBe(before - item.price);
      expect(d.owned.get(i)?.id).toBe(i ? 'arraia' : 'traineira');
    });
    const before = g.player.money;
    expect(items[1].buy()).toBe(false);
    expect(g.player.money).toBe(before);
    expect(d.save.garage).toHaveLength(slots.length);
    expect(new Set([...d.owned.values()].map((a) => a.v.b.p.x)).size).toBe(slots.length);
    expect([...d.owned.values()].every((a) => !a.gone)).toBe(true);
  });
});

describe('oficina e posto', () => {
  it('mantém o conserto pago ao salvar e recarregar, sem comprar a pintura em exibição', () => {
    const a = ownedCar(), before = a.c1, shop = oficina(g, d, a);
    shop.items().find((i) => i.swatch && !i.off)!.peek!();
    expect(buy(shop, 'Consertar tudo')).toBe(280);
    d.load(importGame(exportGame(d.save))!);
    expect(d.fetch(0)).toBeTruthy();
    const restored = d.owned.get(0)!;
    expect(restored.v.hp).toBe(1000);
    expect(restored.dirt).toBe(0);
    expect(restored.c1).toBe(before);
    expect(g.player.money).toBe(1_000_000 - 280);
  });

  it('o reparo rápido apaga o incêndio e a lavagem persiste na garagem', () => {
    const a = ownedCar();
    a.v.damage(600 * a.v.spec.tough);
    expect(a.v.fuse).toBeGreaterThan(0);
    const shop = posto(g, a);
    expect(buy(shop, 'Reparo rápido')).toBe(120);
    expect(a.v.hp).toBe(560);
    expect(a.v.fuse).toBe(-1);
    expect(d.save.garage[0]).toMatchObject({ hp: 560, dirt: 0.7 });
    buy(shop, 'Lavar');
    expect(d.save.garage[0].dirt).toBe(0);
  });

  it.each(['joaninha', 'ferrao'])('conserta todos os pneus mesmo com a lataria intacta em %s', (id) => {
    const a = ownedCar(id), shop = oficina(g, d, a);
    a.v.hp = 1000;
    for (const wheel of a.v.wheels!) wheel.flat = true;
    buy(shop, 'Consertar tudo');
    expect(a.v.wheels!.every((w) => !w.flat)).toBe(true);
    expect(shop.items()[0].off).toBeTruthy();
  });
});

describe('reservas de compras e entregas', () => {
  it('reserva equipamento pago nas lojas físicas e nas duas lojas do celular', () => {
    buy(d.compras.loja('xepee'), 'Lanterna', 4);
    for (const shop of [armas(g).items(2), posto(g, null).items(), d.compras.loja('liso').items(4)]) {
      expect(shop.find((i) => i.name[0] === 'Lanterna')?.off?.[0]).toBe('A caminho');
    }
    expect(d.compras.vindo('coisa:lanterna')).toBe(1);
    d.compras.pede('liso', 'coisa:curativo');
    g.player.coisas.curativo = COISAS.curativo.max - 2;
    expect(levar(g, 'curativo').off).toBeUndefined();
    levar(g, 'curativo').buy();
    expect(levar(g, 'curativo').off?.[0]).toBe('A caminho');
  });

  it('paga o tempo restante na chegada, mesmo depois de entregar a pé', () => {
    const a = ownedCar('ferrao');
    g.player.sitIn(a);
    const m = new Run(g, SIDES.find((s) => s.id === 'entregas')!);
    m.auto = true;
    try {
      const stage = m.def.stages[0](m);
      stage.next();
      const target = m.marks.find((mark) => mark.kind === 'entrega')!.at();
      const distance = Math.hypot(target.x - g.player.x, target.z - g.player.z);
      m.clock!.left = 23.7;
      g.player.leave(true);
      g.player.warp(target.x, target.y, target.z, 0);
      expect(stage.next().value).toBe(0.7);
      expect(m.clock).toBeNull();
      stage.next();
      expect(m.bag.bonus).toBe(60 + Math.round(distance * 0.22) + 24);
    } finally { m.wipe(); }
  });

  it('volta a chamar caminhões após uma entrega sem segundo entregador', () => {
    const e = g.entregas;
    const door = g.lay.inst.filter((i) => i.n.startsWith('cas_')).map((i) => portaDe(i, g.lay, g.net))
      .find((p) => p && p.s > 34 && p.s < g.net.lanes[p.lane].len - 25)!;
    const spawn = vi.spyOn(e, 'entra').mockImplementation(() => !!e.poe('liso', door.lane, door.s - 30, door));
    vi.spyOn(g, 'rnd').mockReturnValue(0.8);
    e.wait = 0; e.update(0.1);
    expect(e.frota).toHaveLength(1);
    e.frota[0].st = 'fim'; e.frota[0].visto = 3; e.update(0.1);
    expect(e.frota).toHaveLength(0);
    expect(e.wait).toBeGreaterThan(39);
    expect(e.wait).toBeLessThanOrEqual(110);
    e.update(111);
    expect(spawn).toHaveBeenCalledTimes(2);
  });
});
