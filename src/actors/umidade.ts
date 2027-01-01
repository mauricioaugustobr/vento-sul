import { approach, smooth } from '../core/math.ts';
import { AO_AR_LIVRE } from '../physics/cabine.ts';
import type { Person } from './person.ts';

/** A wet hem survives the walk back to the car. Cloth holds water longer
 * than skin, and shoes get soaked before a swimmer's head goes under. */
export class Umidade {
  barra = 0;
  tronco = 0;
  rosto = 0;
  cabelo = 0;
  private abrigo = false;
  private consulta = 0;

  molhar(dt: number, chuva: number, profundidade: number, secagem: number) {
    // The water line is measured from the feet. Breakers leave a small
    // splash above it. A dive fills the last two zones very quickly.
    const pernas = smooth(.025, .27, profundidade), corpo = smooth(.78, 1.33, profundidade);
    const cara = smooth(1.34, 1.62, profundidade), topo = smooth(1.45, 1.73, profundidade);
    const seco = dt * secagem;
    this.barra = approach(this.barra, 0, seco * .68);
    this.tronco = approach(this.tronco, 0, seco * .94);
    this.rosto = approach(this.rosto, 0, seco * 3.6);
    this.cabelo = approach(this.cabelo, 0, seco * 1.33);
    this.barra = Math.min(1, this.barra + dt * (.089 * chuva + 6 * pernas));
    this.tronco = Math.min(1, this.tronco + dt * (.188 * chuva + 5 * corpo));
    this.rosto = Math.min(1, this.rosto + dt * (.34 * chuva + 6 * cara));
    this.cabelo = Math.min(1, this.cabelo + dt * (.26 * chuva + 4 * topo));
  }

  atualizar(pessoa: Person, dt: number, distancia: number) {
    const { g, auto, p } = pessoa, me = pessoa === g.player.me;
    const profundidade = me && !auto ? g.player.walker.depth : 0;
    let chuva = g.env.rain;
    if (chuva > .001) {
      if (auto && !AO_AR_LIVRE.has(auto.id) || me && g.predios.dentro) chuva = 0;
      else if (me || distancia < 17) {
        // Sample the roof above the person, not above the game camera.
        // No raycasts in dry weather or for a street full of distant NPCs.
        if ((this.consulta -= dt) <= 0) {
          this.consulta = me ? .18 : .48 + .04 * (pessoa.n % 7);
          this.abrigo = !!g.phys.ray(p.x, p.y + (auto ? 1.24 : 1.68), p.z, 0, 1, 0, 20);
        }
        if (this.abrigo) chuva = 0;
      }
    } else this.consulta = 0;
    if (chuva <= 0 && profundidade <= 0 && !(this.barra || this.tronco || this.rosto || this.cabelo)) return;
    this.molhar(dt, chuva, profundidade, g.env.ar.secagem);
  }
}
