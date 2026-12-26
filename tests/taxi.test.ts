import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import { COLS, ROW } from '../src/actors/rig.ts';
import { CORES_DICO } from '../src/gfx/dico.ts';
import type { Game } from '../src/game/game.ts';
import { destinos, DICO, EMBARCAR, PULAR, SEM_SALDO, SEM_TAXI, type Destino } from '../src/game/taxi.ts';
import { newGame, run } from './headless.ts';

let g: Game, d: Director, destino: Destino;
const SALDO = 350;
// Rua do Teatro, no meio da quadra.
const x = 330, z = 105;
beforeAll(async () => {
  g = await newGame();
  g.spawnPlayer('teo', x, g.phys.floor(x, z, 60) + .05, z, 0);
  d = g.dir = new Director(g);
  g.traffic!.density = g.traffic!.parking = 0;
  g.peds!.paused = true;
  g.police!.enabled = false;
}, 60000);
beforeEach(() => {
  d.load({ ...fresh(), x, y: g.phys.floor(x, z, 60), z, money: SALDO });
  d.couple('teo');
  run(g, .35);
  destino = destinos(g).find(q => q.ponto === g.lay.spots.cais)!;
});
afterEach(() => {
  d.reset();
  g.police!.clear(true);
  for (const a of [...g.autos]) if (a.kit === 'taxi') g.scrap(a);
});

function tecla(acao: 'interagir' | 'trocar' | 'veiculo') {
  expect(g.input.keysOf(acao)).toContain({ interagir: 'KeyE', trocar: 'KeyX', veiculo: 'KeyF' }[acao]);
  g.input.tap(acao, true);
  g.update(1 / 30);
  g.input.tap(acao, false);
}

function pedir() {
  expect(d.taxi.pedir(destino)).toBeNull();
  return d.taxi.atual!;
}

function esperar() {
  const c = pedir(), b = c.carro.v.b.p, inicio = { x: b.x, z: b.z };
  expect(c.fase).toBe('buscando');
  expect(d.taxi.oferta).toBeNull();
  expect(run(g, 18, () => c.fase === 'esperando')).toBe(true);
  expect(Math.hypot(b.x - inicio.x, b.z - inicio.z)).toBeGreaterThan(8);
  expect(c.carro.v.speedAbs).toBeLessThan(1);
  expect(g.player.money).toBe(SALDO);
  // O jogador se aproxima da porta do passageiro. O táxi chega por conta própria.
  const porta = c.carro.door(2);
  g.player.warp(porta.x, g.phys.floor(porta.x, porta.z, porta.y + 1) + .05, porta.z);
  g.par!.join();
  expect(run(g, 1, () => d.near?.name === EMBARCAR)).toBe(true);
  return c;
}

function viajar() {
  const c = esperar();
  tecla('interagir');
  expect(d.taxi.embarcado).toBe(true);
  expect(g.player.money).toBe(SALDO - destino.preco);
  expect(run(g, 12, () => c.fase === 'viagem' && g.par!.aboard && c.carro.v.speedAbs > 2)).toBe(true);
  return c;
}

describe('táxi chamado pelo celular em São Telmo', () => {
  it('veste o taxista com Baile do Catete sem usar as camadas de Téo ou Nando', () => {
    const { motorista } = pedir();
    expect(motorista.id).toBe('dico');
    expect(motorista.outfit).toEqual(CORES_DICO);
    expect(g.crowd.data[(motorista.slot * ROW + COLS + 2) * 4 + 3] - 2).toBe(2);
  });


  it('calcula a tarifa e recusa trechos curtos, falta de saldo e procurados sem criar um carro', () => {
    const n = g.autos.length;
    expect(destino.preco).toBe(Math.round(8 + .022 * Math.hypot(destino.ponto.x - g.player.x, destino.ponto.z - g.player.z)));
    expect(d.taxi.pedir({ ...destino, distancia: 39 })).toBe(SEM_TAXI);
    g.police!.force(1);
    expect(d.taxi.pedir(destino)).toBe(SEM_TAXI);
    g.police!.clear();
    g.player.money = destino.preco - 1;
    expect(d.taxi.pedir(destino)).toBe(SEM_SALDO);
    expect(g.player.money).toBe(destino.preco - 1);
    expect(d.taxi.atual).toBeNull();
    expect(g.autos).toHaveLength(n);
  });

  it('marca um único táxi e devolve o carro e o motorista ao trânsito após cancelar', () => {
    const { carro, motorista } = pedir();
    expect(carro.kit).toBe('taxi');
    expect(carro.locked).toBe(true);
    expect(d.taxi.pedir(destino)).toBe(SEM_TAXI);
    expect(g.autos.filter(a => a.kit === 'taxi')).toHaveLength(1);
    expect(d.marks().find(m => m.name?.[0] === DICO)).toMatchObject({ kind: 'carro', x: carro.v.b.p.x, z: carro.v.b.p.z });
    d.taxi.cancelar();
    expect(d.taxi.atual).toBeNull();
    expect(d.marks().some(m => m.name?.[0] === DICO)).toBe(false);
    expect(g.player.money).toBe(SALDO);
    expect(carro.keep || carro.locked).toBe(false);
    expect(carro.role).toBe('transito');
    expect(carro.driver).toBe(motorista);
    expect(g.traffic!.cars.filter(a => a === carro)).toHaveLength(1);
    expect(d.taxi.disponivel).toBe(true);
  });

  it('reconfere o saldo ao embarcar e libera o táxi sem cobrar se o dinheiro acabou', () => {
    esperar();
    g.player.money = 0;
    tecla('interagir');
    expect(d.taxi.atual).toBeNull();
    expect(g.player.auto).toBeNull();
    expect(g.player.money).toBe(0);
  });

  it('leva o casal como passageiros, aceita trocar de personagem e pular o trajeto sem cobrar de novo', () => {
    const p = g.player, anterior = p.lastAuto;
    const { carro, motorista, piloto } = viajar();
    expect(carro.driver).toBe(motorista);
    expect(carro.brain).toBe(piloto);
    expect(carro.stolen).toBe(false);
    expect(p.lastAuto).toBe(anterior);
    expect(p.me.seat).toBeGreaterThan(0);
    expect(g.par!.p.seat).toBeGreaterThan(0);
    expect(g.par!.p.seat).not.toBe(p.me.seat);
    expect(d.marks().some(m => m.kind === 'lugar' && m.x === destino.ponto.x && m.z === destino.ponto.z)).toBe(true);
    tecla('trocar');
    expect(p.me.id).toBe('nando');
    expect(carro.driver).toBe(motorista);
    expect(g.par!.aboard).toBe(true);
    expect(d.near?.name).toBe(PULAR);
    tecla('interagir');
    expect(run(g, 1, () => !d.taxi.atual)).toBe(true);
    expect(p.auto).toBeNull();
    expect(g.par!.p.auto).toBeNull();
    expect(g.par!.away).toBe(false);
    expect(Math.hypot(p.x - destino.ponto.x, p.z - destino.ponto.z)).toBeLessThan(1);
    expect(Math.hypot(p.x - g.par!.p.p.x, p.z - g.par!.p.p.z)).toBeLessThan(4);
    expect(p.money).toBe(SALDO - destino.preco);
    expect(d.taxi.alvo).toBeNull();
  });

  it('leva Nando até um imóvel comprado, sem pular o percurso', () => {
    d.couple('nando');
    // Escolhe um imóvel com espaço na mesma via para ver o táxi buscar, viajar e frear.
    const { im, via } = g.lay.imoveis.map(im => ({ im, via: g.net.nearestLane(im.entrada.x, im.entrada.z)! }))
      .sort((a, b) => b.via.s - a.via.s)[0];
    const [px, py, pz, dx, dz] = g.net.laneAt(via.lane, via.s - 43);
    g.player.warp(px - dz * 3, py + .2, pz + dx * 3);
    g.par!.join();
    run(g, .5);
    expect(destinos(g).some(q => q.ponto === im.entrada)).toBe(false);
    d.save.imoveis[im.id] = 'teo';
    destino = destinos(g).find(q => q.ponto === im.entrada)!;
    const { carro } = viajar();
    expect(run(g, 20, () => !d.taxi.atual)).toBe(true);
    expect(g.player.me.id).toBe('nando');
    expect(g.player.auto).toBeNull();
    expect(g.par!.p.auto).toBeNull();
    const [fx, , fz] = g.net.laneAt(via.lane, via.s);
    expect(Math.hypot(carro.v.b.p.x - fx, carro.v.b.p.z - fz)).toBeLessThan(16);
    expect(Math.hypot(g.player.x - im.entrada.x, g.player.z - im.entrada.z)).toBeLessThan(1);
    expect(g.player.money).toBe(SALDO - destino.preco);
  });

  it('freia antes de desembarcar com F e retorna ao trânsito sem abandonar o casal', () => {
    const { carro, motorista } = viajar();
    tecla('veiculo');
    expect(d.taxi.atual?.fase).toBe('parando');
    expect(d.taxi.embarcado).toBe(true);
    expect(run(g, 8, () => !d.taxi.atual)).toBe(true);
    expect(carro.v.speedAbs).toBeLessThan(1);
    expect(carro.role).toBe('transito');
    expect(carro.driver).toBe(motorista);
    expect(g.player.auto).toBeNull();
    expect(g.par!.p.auto).toBeNull();
    expect(Math.hypot(g.player.x - carro.v.b.p.x, g.player.z - carro.v.b.p.z)).toBeLessThan(5);
    expect(g.player.money).toBe(SALDO - destino.preco);
  });

  it('desembarca o casal no local se a frenagem falhar, mesmo repetindo F', () => {
    const { carro, motorista } = viajar();
    tecla('veiculo');
    expect(carro.v.speedAbs).toBeGreaterThan(.8);
    // Avança só o relógio da corrida, mantendo a velocidade do carro até a parada de emergência.
    for (let i = 0; i < 180 && d.taxi.atual; i++) {
      if (i % 30 === 0) d.taxi.parar();
      d.taxi.update(1 / 30);
    }
    expect(d.taxi.atual).toBeNull();
    expect(carro.v.speedAbs).toBe(0);
    expect(carro.driver).toBe(motorista);
    expect(carro.role).toBe('transito');
    expect(g.player.auto).toBeNull();
    expect(g.player.walker.enabled).toBe(true);
    expect(g.par!.p.auto).toBeNull();
    expect(Math.hypot(g.player.x - carro.v.b.p.x, g.player.z - carro.v.b.p.z)).toBeLessThan(5);
    expect(g.player.money).toBe(SALDO - destino.preco);
  });

  it('interrompe a corrida se o motorista desaparecer, sem levar o casal ao destino', () => {
    const { carro, motorista } = viajar();
    g.dismiss(motorista);
    run(g, .2);
    expect(d.taxi.atual).toBeNull();
    expect(carro.gone).toBe(true);
    expect(g.player.auto).toBeNull();
    expect(g.par!.p.auto).toBeNull();
    expect(g.par!.p.gone).toBe(false);
    expect(Math.hypot(g.player.x - destino.ponto.x, g.player.z - destino.ponto.z)).toBeGreaterThan(40);
  });
});
