import { Driver } from '../actors/driver.ts';
import { CORES_DICO, estampaDico } from '../gfx/dico.ts';
import { fmt, money, type Txt } from '../core/i18n.ts';
import { CIDADE } from '../world/map.ts';
import type { Game } from './game.ts';
import type { Auto } from '../actors/auto.ts';
import type { Person } from '../actors/person.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export const DICO = 'Dico do Catete';
export const SEM_TAXI = T('Nenhum táxi aceita a corrida agora.', 'No taxi will take you right now.', 'Ningún taxi acepta el viaje ahora.');
export const SEM_SALDO = T('Dinheiro insuficiente', 'Not enough money', 'Dinero insuficiente');
export const EMBARCAR = T('Entrar no táxi', 'Get in the taxi', 'Subir al taxi');
export const PULAR = T('Pular trajeto', 'Skip ride', 'Saltar trayecto');
export const CHEGUEI = T('Cheguei! Tô no amarelinho.', 'I’m here! Look for the yellow cab.', '¡Ya llegué! Busca el taxi amarillo.');
export const CAMINHO = T('Tô a caminho! Me encontra na rua marcada.', 'On my way! Meet me on the marked street.', '¡Voy en camino! Nos vemos en la calle marcada.');
const PAPO = [
  T('Esse banco já ouviu mais história que mesa de bar.', 'This seat has heard more stories than a bar counter.', 'Este asiento ha oído más historias que la barra de un bar.'),
  T('Se o sinal abrir, a gente vai. Se fechar, eu conto uma boa.', 'Green light, we go. Red light, I tell you a good one.', 'Si está en verde, vamos. Si está en rojo, te cuento una buena.'),
  T('Com esse sol, até o taxímetro pediu água de coco!', 'It’s so hot even the meter asked for coconut water!', '¡Con este sol hasta el taxímetro pidió agua de coco!'),
];
const LOCAIS: [Txt, string][] = [
  [T('Bar da Zefa', 'Zefa’s Bar', 'Bar de Zefa'), 'zefa'],
  [T('Praia', 'Beach', 'Playa'), 'praia'],
  [T('Aeroclube', 'Airfield', 'Aeroclub'), 'terminal'],
  [T('Marina', 'Marina', 'Marina'), 'marina'],
  [T('Cais da Marina', 'Marina Docks', 'Muelle de la Marina'), 'cais'],
  [T('Cais do Norte', 'North Docks', 'Muelle Norte'), 'navio'],
  [T('Alto do Morro', 'Hilltop', 'Alto del Cerro'), 'morro'],
  [T('Farol', 'Lighthouse', 'Faro'), 'farol'],
  [T('Museu do Amanhã', 'Museum of Tomorrow', 'Museo del Mañana'), 'taxiAmanha'],
  [T('Oficina', 'Workshop', 'Taller'), 'oficina'],
];

interface Ponto { x: number; y: number; z: number; r: number }
export interface Destino { nome: Txt; ponto: Ponto; distancia: number; preco: number }
export function destinos(g: Game): Destino[] {
  const lista: Destino[] = [];
  function add(nome: Txt, ponto?: Ponto) {
    if (!ponto) return;
    const distancia = Math.hypot(ponto.x - g.player.x, ponto.z - g.player.z);
    lista.push({ nome, ponto, distancia, preco: Math.round(8 + distancia * .022) });
  }
  if (CIDADE.id === 'saotelmo') {
    for (const [nome, k] of LOCAIS) add(nome, g.lay.spots[k]);
    for (const casa of g.lay.imoveis) if (g.dir?.save.imoveis[casa.id]) add(T(casa.nome, casa.nome, casa.nome), casa.entrada);
  } else for (const [k, v] of Object.entries(CIDADE.lugares)) add(T(v.n, v.n, v.n), g.lay.spots[k]);
  return lista;
}

type Fase = 'buscando' | 'esperando' | 'embarque' | 'viagem' | 'parando' | 'chegando';
interface Corrida {
  fase: Fase; carro: Auto; piloto: Driver; motorista: Person; destino: Destino;
  encontro: { x: number; z: number }; tempo: number; parado: number;
}

/** One outstanding call per game. The trip and its passengers belong to the
 * simulation, independently of whether the telephone is open. */
export class Taxi {
  g: Game;
  atual: Corrida | null = null;
  private conversa = 0;
  constructor(g: Game) { this.g = g; }

  get disponivel() {
    const g = this.g, p = g.player;
    return !this.atual && !!g.traffic && !g.dir?.run && !g.dir?.ending && !g.police?.level && !g.predios.dentro &&
      !g.embarcado && !p.me.down && !p.auto && !p.enter && !p.load && !p.locked && p.control && p.busy <= 0 &&
      !g.empina.on && p.walker.mode === 'chao';
  }

  get alvo() {
    const q = this.atual;
    if (!q || q.fase === 'chegando') return null;
    return this.g.player.auto === q.carro ? q.destino.ponto : q.carro.v.b.p;
  }

  pedir(destino: Destino): Txt | null {
    const g = this.g, p = g.player, t = g.traffic;
    if (!t || !this.disponivel || destino.distancia < 40) return SEM_TAXI;
    if (p.money < destino.preco) return SEM_SALDO;
    const via = g.net.nearestLane(p.x, p.z, undefined, 180);
    if (!via) return T('Chegue mais perto de uma rua.', 'Move closer to a road.', 'Acércate a una calle.');
    const rua = g.net.lanes[via.lane];
    const ponto = (s: number) => g.net.laneAt(via.lane, s);
    const fim = Math.max(0, Math.min(rua.len - 2, via.s + 4));
    let inicio = -1;
    for (const atraso of [34, 25, 16, 9, 3, -6, -14]) {
      const s = Math.min(rua.len - 1, Math.max(1, fim - atraso)), [x, y, z] = ponto(s);
      if (Math.hypot(x - p.x, z - p.z) < 4 || Math.abs(y - p.y) > 18) continue;
      if (g.autos.some(a => !a.gone && Math.hypot(a.v.b.p.x - x, a.v.b.p.z - z) < 6.4)) continue;
      if (g.people.some(m => !m.gone && !m.hidden && !m.auto && Math.hypot(m.p.x - x, m.p.z - z) < 3.2)) continue;
      inicio = s; break;
    }
    if (inicio < 0) return SEM_TAXI;
    const [x, , z] = ponto(Math.max(fim, inicio));
    const carro = t.put('marujo', 'taxi', via.lane, inicio, 0);
    carro.role = 'figura'; carro.keep = carro.locked = true;
    const b = carro.v.b, piloto = carro.brain as Driver;
    const motorista = g.person('dico', b.p.x, b.p.y, b.p.z, b.yaw(), CORES_DICO, 'taxista');
    estampaDico(g.crowd, motorista.slot);
    carro.board(motorista, 0); motorista.an.ease(0);
    piloto.top = 8;
    if (fim - inicio < 6) piloto.set('parar'); else piloto.goTo(x, z);
    this.atual = { carro, motorista, piloto, destino, encontro: { x, z }, tempo: 0, parado: 0, fase: 'buscando' };
    g.hud?.toast(DICO, CAMINHO, 'carro');
    return null;
  }

  get embarcado() { return !!this.atual && this.g.player.auto === this.atual.carro; }
  get oferta() {
    const c = this.atual, p = this.g.player;
    if (!c) return null;
    if (c.fase === 'viagem' || c.fase === 'embarque') return { name: PULAR, use: () => this.pular() };
    if (c.fase !== 'esperando' || p.auto || p.enter || p.busy > 0 || p.load || p.me.down || p.walker.mode !== 'chao') return null;
    const b = c.carro.v.b.p;
    if (Math.hypot(b.x - p.x, b.z - p.z) > 5.5 || Math.abs(b.y - p.y) > 2.7 || c.carro.v.speedAbs > 1.2) return null;
    return { name: EMBARCAR, use: () => this.entrar(c) };
  }

  private entrar(c: Corrida) {
    const g = this.g, p = g.player;
    if (c !== this.atual || c.fase !== 'esperando' || p.auto) return;
    if (p.money < c.destino.preco) { g.hud?.toast(SEM_SALDO, money(c.destino.preco), 'erro'); this.liberar(); return; }
    const anterior = p.lastAuto;
    p.sitIn(c.carro, 2);
    p.lastAuto = anterior; c.carro.brain = c.piloto;
    p.money -= c.destino.preco;
    c.fase = 'embarque'; c.tempo = 0;
    g.hud?.toast(DICO, PAPO[this.conversa++ % PAPO.length], 'carro');
  }

  cancelar() {
    if (!this.atual || this.embarcado) return;
    this.liberar();
    this.g.hud?.toast(DICO, T('Corrida cancelada. Até a próxima!', 'Ride cancelled. See you soon!', 'Viaje cancelado. ¡Hasta la próxima!'));
  }

  parar() {
    const c = this.atual;
    if (!c || !this.embarcado || c.fase === 'chegando' || c.fase === 'parando') return;
    c.piloto.set('parar'); c.fase = 'parando'; c.tempo = 0;
  }

  pular() {
    const c = this.atual;
    if (!c || !this.embarcado || c.fase === 'chegando') return;
    c.fase = 'chegando'; c.tempo = 0;
    c.piloto.set('parar');
    this.g.hud?.fade(1, .34);
  }

  private liberar() {
    const c = this.atual;
    if (!c) return;
    this.atual = null;
    const g = this.g, a = c.carro, t = g.traffic;
    if (c.fase === 'chegando') g.hud?.fade(0, .6);
    if (g.player.auto === a) g.player.leave(true);
    if (g.par && (g.par.p.auto === a || g.par.p.boarding?.a === a)) { g.par.hide(); if (!g.player.me.down) g.par.join(); }
    t?.J.free(a.n);
    if (a.gone) return;
    a.keep = false; a.locked = false; a.ind = 0;
    if (t && a.driver === c.motorista && !c.motorista.down && !a.v.dead && !a.v.broken) {
      c.motorista.tag = 'civil';
      t.resume(a, c.motorista);
    } else g.scrap(a);
  }

  reset() { this.liberar(); }

  update(dt: number) {
    const c = this.atual;
    if (!c) return;
    const g = this.g, p = g.player, a = c.carro, v = a.v, b = v.b.p, d = c.piloto;
    const esperando = c.fase === 'buscando' || c.fase === 'esperando';
    if (g.dir?.run || g.dir?.ending || g.police?.level || p.me.down || p.enter || g.embarcado || g.predios.dentro ||
        (esperando ? p.auto !== null : p.auto !== a) || a.gone || v.dead || v.broken || v.b.u.y < .3 ||
        c.motorista.down || a.driver !== c.motorista) {
      this.liberar(); return;
    }
    c.tempo += dt;
    if (esperando && (c.tempo > 120 || Math.hypot(p.x - b.x, p.z - b.z) > 250)) { this.cancelar(); return; }
    if (c.fase === 'buscando') {
      const distancia = Math.hypot(c.encontro.x - b.x, c.encontro.z - b.z);
      if (distancia < 4 || c.tempo > 13) d.set('parar');
      if (v.speedAbs < .8 && (d.mode === 'parar' || (c.tempo > 5 && distancia < 18))) {
        d.set('parar'); c.fase = 'esperando'; c.tempo = 0; a.ind = 2;
        g.audio?.at('buzina', b.x, b.y, b.z, .7);
        g.hud?.toast(DICO, CHEGUEI, 'carro');
      }
    } else if (c.fase === 'embarque') {
      if (g.par && !g.par.stay && !g.par.aboard && c.tempo < 4) return;
      const s = c.destino.ponto, via = g.net.nearestLane(s.x, s.z);
      if (!via) { this.pular(); return; }
      const [x, , z] = g.net.laneAt(via.lane, via.s);
      a.ind = 0; d.top = 19; d.locate(); d.goTo(x, z);
      c.fase = 'viagem'; c.tempo = 0;
    } else if (c.fase === 'viagem') {
      c.parado = v.speedAbs < .6 ? c.parado + dt : 0;
      if (d.arrived || c.parado > 22 || c.tempo > 180) this.pular();
    } else if (c.fase === 'parando') {
      if (v.speedAbs < .8) { this.liberar(); return; }
      if (c.tempo >= 5) {
        // Numa ladeira ou sob empurrões, pare o táxi aqui antes de soltar os passageiros.
        v.b.b.setLinvel({ x: 0, y: 0, z: 0 }, true);
        v.b.b.setAngvel({ x: 0, y: 0, z: 0 }, true);
        v.b.read();
        this.liberar();
      }
    } else if (c.fase === 'chegando' && c.tempo > .4) {
      const { ponto: s, distancia, nome, preco } = c.destino;
      p.warp(s.x, g.phys.floor(s.x, s.z, s.y + 1.6) + .03, s.z, s.r);
      g.env.setTime((g.env.time + distancia / 9000 + .1) % 24);
      this.liberar();
      g.hud?.toast(fmt(T('Chegamos! {lugar}', 'Here we are! {lugar}', '¡Llegamos! {lugar}'), { lugar: nome }), DICO + ' · ' + money(preco), 'carro');
    }
  }
}
