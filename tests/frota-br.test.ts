import { readFileSync, statSync } from 'node:fs';
import { Matrix4 } from 'three';
import { expect, it, vi } from 'vitest';
import { model } from '../src/actors/looks.ts';
import { CARS } from '../src/core/assets.ts';
import { exportGame, fresh, importGame } from '../src/core/save.ts';
import { ANUNCIOS } from '../src/game/classificados.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { veiculos } from '../src/game/shops.ts';
import { CarDetails } from '../src/gfx/carros.ts';
import { Fleet, Look, painel } from '../src/gfx/fleet.ts';
import { U } from '../src/gfx/materials.ts';
import type { Car } from '../src/physics/car.ts';
import { parseGLB, type Geo } from '../src/gfx/glb.ts';
import { ESPORTIVOS, FROTA_COMPLETA } from '../src/physics/esportivos.ts';
import { FROTA } from '../src/physics/frota.ts';
import { SPEC } from '../src/physics/specs.ts';
import { frota } from '../tools/frota.ts';
import { leve } from '../tools/leves.ts';
import { newGame } from './headless.ts';

const read = async (id: string, mobile = false) => {
  const src = readFileSync('public/assets/v/' + id + '.glb'), b = mobile ? leve('v', src) : src;
  return parseGLB(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};

it.each([false, true])('só baixa os detalhes de perto e reutiliza as vagas de GPU (celular=%s)', async mobile => {
  const b = await frota(['br001', 'br004']), cars = new Map<string, Geo>();
  for (const g of await parseGLB(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, true)) {
    expect(g.lod).toBe(2); cars.set(g.name + '.2', g);
    const original = (await read(g.name.split('/')[0])).find(v => v.name === 'body' && v.lod === 2)!;
    expect(g.idx.every((t, i) => t === original.idx[i])).toBe(true);
    expect(g.pos.every((t, i) => t === original.pos[i])).toBe(true);
  }
  const fetch = vi.fn((id: string) => read(id, mobile));
  const details = new CarDetails(cars, mobile, fetch, 1), f = new Fleet(cars, 4, details);
  const a = new Look(f, 'br001', 0xaabbcc, 0), copy = new Look(f, 'br001', 0x777777, 0);
  const far = new Look(f, 'br004', 0xeeeeee, 0);
  a.pose(new Matrix4().makeTranslation(16, 4, 12), { steer: 0, spin: 0, hubs: null, bars: 0, rotor: 0 });
  a.distance = 120; f.touch();
  expect(fetch).not.toHaveBeenCalled();
  a.distance = 6; copy.distance = 5; f.touch();
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(a.parts.map(p => p.n)).toEqual(['body']);
  await fetch.mock.results[0].value; f.touch();
  expect(a.parts.some(p => p.n === 'doorL')).toBe(!mobile);
  expect(a.parts.some(p => p.n === 'volante')).toBe(true);
  expect(f.body.pool.ids.get('br001/body.0') === f.body.pool.ids.get('br001/body.1')).toBe(mobile);
  expect(copy.parts.length).toBe(a.parts.length);
  expect(f.glass.pool.ids.has('br001/glass.1')).toBe(true);
  if (!mobile) expect(a.parts.find(p => p.n === 'doorL')!.piv.x).not.toBe(0);
  const body = a.parts.find(p => p.n === 'body')!;
  expect(f.body.mat[16 * body.i + 12]).toBe(16);
  far.hero = true; f.touch();
  expect(fetch).toHaveBeenCalledTimes(2);
  await fetch.mock.results[1].value; f.touch();
  expect(f.body.pool.ids.has('br001/body.0')).toBe(false);
  expect(a.parts.map(p => p.n)).toEqual(['body']);
  expect(f.body.mat[16 * a.parts[0].i + 12]).toBe(16);
  expect(far.parts.some(p => p.n === 'volante')).toBe(true);
  for (const q of [a, copy, far]) q.free();
  expect(details.looks.size).toBe(0);
});

it('no celular, reserva um modelo completo para o motorista sem promover o trânsito', async () => {
  const cars = new Map<string, Geo>(), silhouettes = await frota(['br001']);
  for (const g of await parseGLB(Uint8Array.from(silhouettes).buffer)) cars.set(g.name + '.2', g);
  for (const g of await read('vendaval', true)) cars.set('vendaval/' + g.name + '.' + g.lod, g);
  const load = vi.fn((id: string, full = false) => read(id, !full));
  const details = new CarDetails(cars, true, load, 1);
  details.reserveDriver(cars);
  const fleet = new Fleet(cars, 6, details);
  const sport = new Look(fleet, 'vendaval', 0xeeeeee, 0, { hero: true });
  const parked = new Look(fleet, 'br001', 0x009944, 0);
  parked.distance = 4;
  fleet.touch();
  expect(load).toHaveBeenCalledWith('vendaval', true);
  expect(load).toHaveBeenCalledTimes(2);
  await Promise.all(load.mock.results.map(r => r.value));
  fleet.touch();
  fleet.touch();
  expect(sport.parts.some(p => p.n === 'doorL')).toBe(true);
  expect(parked.parts.some(p => p.n === 'doorL')).toBe(false);
  const traffic = fleet.body.pool.ids.get('br001/body.1');
  expect(traffic).toBeDefined();
  sport.free();
  const driver = new Look(fleet, 'br001', 0x123456, 0, { hero: true });
  fleet.touch();
  expect(load).toHaveBeenLastCalledWith('br001', true);
  await load.mock.results[2].value;
  fleet.touch();
  expect(load).toHaveBeenCalledTimes(3);
  expect(driver.parts.some(p => p.n === 'doorL')).toBe(true);
  expect(parked.parts.some(p => p.n === 'doorL')).toBe(false);
  expect(fleet.body.pool.ids.get('br001/body.1')).toBe(traffic);
  expect(fleet.body.pool.ids.get('@br001/body.0')).not.toBe(traffic);
  expect(fleet.body.pool.ids.has('@vendaval/body.0')).toBe(false);
  driver.free();
  parked.free();
  expect(details.looks.size).toBe(0);
});

it('descarta a entrega atrasada ao trocar de carro e usa a versão leve se a completa falhar', async () => {
  const cars = new Map<string, Geo>(), silhouettes = await frota(['br001', 'br004']);
  for (const g of await parseGLB(Uint8Array.from(silhouettes).buffer)) cars.set(g.name + '.2', g);
  let finish!: (parts: Geo[]) => void;
  const late = new Promise<Geo[]>(done => { finish = done; });
  const load = vi.fn((id: string, full = false) =>
    !full ? read(id, true) : id === 'br001' ? late : Promise.reject(new Error('sem conexão')));
  const details = new CarDetails(cars, true, load, 1);
  details.reserveDriver(cars);
  const fleet = new Fleet(cars, 4, details);
  const first = new Look(fleet, 'br001', 0xffffff, 0, { hero: true });
  fleet.touch();
  first.free();
  const second = new Look(fleet, 'br004', 0x336699, 0, { hero: true });
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    fleet.touch();
    await expect(load.mock.results[1].value).rejects.toThrow('sem conexão');
    finish(await read('br001'));
    await late;
    fleet.touch();
    expect(load).toHaveBeenLastCalledWith('br004');
    await load.mock.results[2].value;
    fleet.touch();
    expect(fleet.body.pool.ids.has('@br001/body.0')).toBe(false);
    expect(fleet.body.pool.ids.has('br004/body.1')).toBe(true);
    expect(second.parts.some(p => p.n === 'volante')).toBe(true);
    expect(load).toHaveBeenCalledTimes(3);
    expect(warn).toHaveBeenCalledTimes(1);
  } finally {
    warn.mockRestore();
    second.free();
  }
});

it('mantém as especialidades de cada bairro e põe todos os novos veículos nas ruas', () => {
  const vistos = new Set<string>();
  const pesados = (zone: string, cls: string) => {
    let trucks = 0;
    for (let i = 0; i < 10000; i++) {
      const id = model(zone, cls, () => (i + .5) / 10000);
      vistos.add(id);
      if (['picape', 'van'].includes(ANUNCIOS[id]?.tipo)) trucks++;
    }
    return trucks;
  };
  expect(pesados('porto', 'rua')).toBeGreaterThan(pesados('orla', 'rua'));
  expect(pesados('vila', 'terra')).toBeGreaterThan(pesados('vila', 'av'));
  expect(FROTA.filter(v => !vistos.has(v.id))).toEqual([]);
  for (const id of ['taxi', 'hum', 'magrela', 'circular', 'ferrao']) expect(vistos.has(id)).toBe(true);
});

it('oferece os 111 carros brasileiros e os 30 esportivos e mantém a garagem antiga no mesmo formato', () => {
  const buyCar = vi.fn(() => true), save = fresh();
  const shop = veiculos({} as Game, { buyCar } as unknown as Director, 'terra'), all = shop.items();
  const tabs = shop.abas!.slice(1).flatMap((_, i) => shop.items(i + 1));
  expect(FROTA).toHaveLength(111);
  expect(new Set(CARS).size).toBe(CARS.length);
  expect(all.map(i => i.pic).sort()).toEqual(tabs.map(i => i.pic).sort());
  expect(ESPORTIVOS).toHaveLength(30);
  expect(all).toHaveLength(FROTA_COMPLETA.length + 16);
  expect(all.every((item, i) => i === 0 || item.price >= all[i - 1].price)).toBe(true);
  for (const item of all) expect(statSync('public/' + item.pic).size).toBeGreaterThan(100);
  for (const { id, preco, ano } of FROTA_COMPLETA) {
    expect(CARS).toContain(id);
    expect(SPEC[id].kind).toBe('carro');
    const item = all.find(i => i.pic === 'assets/classificados/' + id + '.webp')!;
    expect(item.note).toContain(String(ano)); expect(item.price).toBe(preco);
    expect(item.buy()).toBe(true);
    const [c1, c2] = ANUNCIOS[id].cores;
    expect(buyCar).toHaveBeenLastCalledWith(id, c1, c2, '');
    save.garage.push({ id, c1, c2, kit: '', box: false });
  }
  save.garage.push({ id: 'hum', c1: 0xffffff, c2: 0, kit: 'escada', box: false });
  expect(importGame(exportGame(save))?.garage).toEqual(save.garage);
});

it('anuncia o BYD Seal entre os sedãs elétricos com rodas e iluminação próprias', async () => {
  const sedan = veiculos({} as Game, {} as Director, 'terra').items(2).find(i => i.pic?.endsWith('/br111.webp'))!;
  expect(sedan.name[0]).toBe('BYD Seal');
  expect(sedan.note).toContain('AWD');
  expect(sedan.price).toBe(128_000);
  for (const mobile of [false, true]) {
    const mesh = await read('br111', mobile);
    const body = mesh.find(m => m.name === 'body' && m.lod === (mobile ? 1 : 0))!;
    expect(body.nv).toBeGreaterThan(1000);
    expect(mesh.some(m => m.name === 'glass')).toBe(true);
    expect(mesh.some(m => m.name === 'doorL')).toBe(!mobile);
    const kinds = new Set(body.pbr.filter((_, i) => i % 4 === 2));
    for (const k of [4, 5, 6, 7, 8, 9]) expect(kinds.has(k), 'tipo de luz ' + k).toBe(true);
    if (!mobile) {
      const channels = new Set(body.pbr.filter((_, i) => i % 4 === 3 && body.pbr[i - 1] === 50));
      expect([...channels].sort((a, b) => a - b)).toEqual(Array.from({ length: 27 }, (_, i) => i));
    }
    expect((await read('wheels', mobile)).some(m => m.name === 'aero')).toBe(true);
  }
});

it('sincroniza o mostrador do Seal com velocidade, unidade, ré e regeneração', () => {
  const car = { b: { p: { x: 12, z: 19 } }, speedAbs: 100 / 3.6, box: { gear: 1 }, regenerating: true };
  const screen = U.uPainel.value;
  painel(car as Car, 'kmh');
  // 100 km/h. The seven-segment masks for 1 and 0 are 6 and 63.
  expect(screen.toArray()).toEqual([12, 19, (6 << 14) | (63 << 7) | 63, 1 | 2 | 8 | 32]);
  painel(car as Car, 'mph');
  // 62 mph, with no leading zero.
  expect(screen.z).toBe((0x7d << 7) | 0x5b);
  expect(screen.w).toBe(1 | 4 | 8 | 32);
  car.box.gear = 0; car.regenerating = false; car.speedAbs = 0;
  painel(car as Car, 'kmh');
  expect(screen.z).toBe(63);
  expect(screen.w).toBe(1 | 2 | 16);
  painel(null, 'kmh');
  expect(screen.w).toBe(0);
});

it.each(['br001','br111','sp07','sp30'])('entrega %s, preserva a pintura e o banco do motorista ao reabrir a garagem', async id => {
  const g = await newGame(), s = g.lay.spots.praca;
  g.spawnPlayer('teo', s.x, s.y, s.z, 0);
  const d = g.dir = new Director(g);
  d.load({ ...fresh(), money: 2_000_000 });
  g.traffic!.paused = true;
  const item = veiculos(g, d, 'terra').items().find(it => it.pic?.endsWith('/' + id + '.webp'))!;
  expect(item.buy()).toBe(true);
  const a = d.owned.get(0)!;
  expect(a.id).toBe(id);
  expect(a.seats).toHaveLength(id.startsWith('sp') ? 2 : 4);
  expect(a.look.wheels).toHaveLength(4);
  a.paint(0xaaddff);
  expect(d.keep(a)).toBe(true);
  d.load(importGame(exportGame(d.save))!);
  expect(d.fetch(0)).toBeTruthy();
  const b = d.owned.get(0)!;
  expect(b.id).toBe(a.id);
  expect(b.c1).toBe(0xaaddff);
  expect(g.player.money).toBe(2_000_000 - item.price);
  g.player.sitIn(b);
  expect(b.look.hero).toBe(true);
  expect(b.who[0]).toBe(g.player.me);
  g.player.leave(true);
  expect(b.look.hero).toBe(false);
}, 120_000);
