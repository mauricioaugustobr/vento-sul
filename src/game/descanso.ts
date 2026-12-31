import type { Game } from './game.ts';
import type { Shot } from './camera.ts';
import type { Person } from '../actors/person.ts';
import type { Vec } from '../physics/world.ts';
import type { Ponto } from '../world/plantas.ts';
import { Televisao } from '../gfx/televisao.ts';
import type { Txt } from '../core/i18n.ts';

interface Uso { ator: Person; pos: Vec; yaw: number; shot: Shot; dormir: boolean; tempo: number }
const T = (a: string, b: string, c: string): Txt => [a, b, c];

/** A cápsula continua no piso, no ponto livre para o qual o jogador vai se levantar. */
export class Descanso {
  g: Game;
  tv: Televisao;
  uso: Uso | null = null;
  constructor(g: Game) { this.g = g; this.tv = new Televisao(g); }
  iniciar(ponto: Ponto) {
    const g = this.g, P = g.player, E = g.predios, casa = E.casa, dormir = ponto.a === 'cama';
    if (!casa || this.uso || g.dir?.run || g.police?.level || g.cam.shot || P.auto || P.me.down || !P.control) return;
    const M = E.nivel.o.moveis;
    const cama = M.filter(m => m.n.startsWith('cama_')).sort((a, b) => Math.hypot(a.x - ponto.x, a.z - ponto.z) - Math.hypot(b.x - ponto.x, b.z - ponto.z))[0];
    const sofa = M.find(m => m.n === 'sofa'), tv = M.find(m => m.n === 'rack_tv');
    const m = dormir ? cama : sofa;
    if (!m || (!dormir && !tv)) return;
    if (!dormir && E.escuro) { g.hud?.toast(T('Sem energia', 'No power', 'Sin luz'), T('A TV está desligada.', 'The TV is off.', 'La TV está apagada.'), 'erro'); return; }
    const yaw = m.r + casa.i.r;
    const sitio = (lado: number, alto: number, frente: number) => E.W(m.x + Math.sin(m.r) * frente + Math.cos(m.r) * lado,
      m.y + alto, m.z + Math.cos(m.r) * frente - Math.sin(m.r) * lado);
    const pos = sitio(0, dormir ? .56 : 0, dormir ? -.03 : .09);
    let shot: Shot;
    if (dormir) {
      shot = { from: sitio(.6, 2.11, 1.38), to: sitio(0, .55, -.06), fov: 63, dur: 1.5 };
    } else {
      const t = tv!, s = t.s * casa.i.s;
      // O plano do vidro fica 3,4 cm atrás da origem do rack.
      const centro = E.W(t.x - Math.sin(t.r) * .026 * t.s, t.y + .945 * t.s, t.z - Math.cos(t.r) * .026 * t.s);
      this.tv.ligar(centro.x, centro.y, centro.z, t.r + casa.i.r, s);
      const from = sitio(.06, 1.22, .53), distancia = Math.hypot(from.x - centro.x, from.z - centro.z);
      shot = { from, to: centro, fov: 2 * Math.atan(.63 * s / Math.max(.4, distancia)) * 180 / Math.PI, dur: 1 };
    }
    this.uso = { ator: P.me, pos, yaw, shot, dormir, tempo: 0 };
    P.aiming = false; P.crouched = false; P.control = false;
    P.walker.wish.x = P.walker.wish.z = 0;
    g.cam.play(shot); this.pose();
  }
  pose() {
    const s = this.uso;
    if (!s) return;
    const m = s.ator;
    Object.assign(m.p, s.pos); m.yaw = s.yaw;
    m.an.assento = s.dormir ? null : { y: .465, z: -.06, tras: .12 };
    m.an.loop = s.dormir ? 'deitado' : 'sentado';
    m.an.crouch = 0; m.an.aiming = false;
  }
  atualizar(dt: number) {
    const s = this.uso;
    if (!s) return;
    const g = this.g, p = g.player;
    if (p.me !== s.ator || p.me.down || p.auto || !g.predios.casa || g.cam.shot !== s.shot || g.police?.level || g.dir?.run
      || Math.hypot(p.walker.p.x - s.pos.x, p.walker.p.y - s.pos.y, p.walker.p.z - s.pos.z) > 5) { this.levantar(); return; }
    s.tempo += dt;
    if (!s.dormir) {
      if (g.predios.escuro || g.input.hits('pular')) this.levantar();
      else this.tv.desenhar();
      return;
    }
    if (s.tempo >= 1.05 && s.tempo - dt < 1.05) g.hud?.fade(1, .5);
    if (s.tempo < 1.62) return;
    const h = g.env.time + 8;
    g.env.day += Math.floor(h / 24);
    g.env.setTime(h);
    p.me.hp = p.me.max; p.stamina = 1;
    this.levantar();
    g.dir?.store(false);
  }
  oferta() {
    if (!this.uso || this.uso.dormir) return null;
    return { name: T('Trocar de canal', 'Change channel', 'Cambiar de canal'), use: () => this.tv.mudar(),
      alt: { name: T('Levantar', 'Stand up', 'Levantarse'), use: () => this.levantar() } };
  }
  levantar() {
    const s = this.uso;
    if (!s) return;
    const g = this.g, P = g.player;
    this.uso = null;
    if (s.dormir) g.hud?.fade(0, .7);
    this.tv.desligar();
    s.ator.an.loop = ''; s.ator.an.assento = null;
    if (g.cam.shot === s.shot) { g.cam.play(null); g.cam.snap(s.yaw); }
    if (P.me === s.ator && !P.auto) { P.control = true; Object.assign(P.me.p, P.walker.p); }
    g.hud?.prompt(null);
  }
}
