import { Matrix4, Quaternion, Vector3 } from 'three';
import { B } from '../actors/rig.ts';
import type { Person } from '../actors/person.ts';
import type { Txt } from '../core/i18n.ts';
import type { Vec } from '../physics/world.ts';
import { aparelho, type Aparelho } from '../world/academia.ts';
import type { Gente, Ponto } from '../world/plantas.ts';
import type { Shot } from './camera.ts';
import { exercitar } from './convivas.ts';
import type { Game } from './game.ts';
import type { Quem } from './roupas.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
const m = new Matrix4(), q = new Quaternion(), pos = new Vector3(), unit = new Vector3(1, 1, 1);
const punho = new Float32Array(3), giro = new Float32Array(4);

interface Serie {
  ator: Person; modo: Aparelho; marca: Gente; origem: Vec; angulo: number; shot: Shot;
  tempo: number; impulso: number; alvo: number; pesos: number[]; saude: number;
}

/** The physics capsule waits on the floor at the boarding point. Training moves the
 * visible skeleton only, so a short character can't fall through a moving pedal. */
export class Treino {
  g: Game;
  serie: Serie | null = null;
  constructor(g: Game) { this.g = g; }

  iniciar(ponto: Ponto) {
    const g = this.g, P = g.player, E = g.predios, C = E.casa, a = ponto.a, m = ponto.aparelho;
    if (!C || !m || !aparelho(a) || !E.nivel.pontos.includes(ponto) || m.n !== a || this.serie || g.dir?.run ||
        P.me.an.conviva || P.me.down || P.me.dead || P.auto || !P.control || P.locked || g.police?.level || g.cam.shot) return;
    const pos = E.L(P.pos);
    if (Math.hypot(pos.x - ponto.x, pos.z - ponto.z) > 1.15 || Math.abs(pos.y - ponto.y) > .65) return;
    if (a === 'esteira' && E.escuro) {
      g.hud?.toast(T('Sem energia', 'No power', 'Sin luz'), T('Use os pesos ou a bicicleta.', 'Try the weights or bike.', 'Prueba las pesas o la bicicleta.'), 'erro');
      return;
    }
    const bike = a === 'bici_e', pesos = a === 'halteres';
    const frente = bike ? -.30 : pesos ? 1.39 : -.1, h = bike ? .43 : pesos ? 0 : .216;
    const c = Math.cos(m.r), s = Math.sin(m.r);
    const sitio = (dx: number, y: number, dz: number) => E.W(m.x + c * dx + s * (frente + dz), m.y + y,
      m.z - s * dx + c * (frente + dz));
    const origem = sitio(0, h, 0), angulo = m.r + C.i.r;
    const marca: Gente = { papel: 'atleta', ...origem, r: angulo, loop: bike ? 'sentado' : pesos ? 'aperta' : 'trabalha' };
    const shot: Shot = {
      from: pesos ? sitio(-1.18, 1.38, 1.79) : sitio(-1.68, 1.51, bike ? .63 : -.78),
      to: sitio(0, pesos ? 1.03 : 1.09, .04), fov: pesos ? 53 : 64, dur: .95
    };
    const t: Serie = this.serie = { ator: P.me, modo: a, marca, origem, angulo, shot, tempo: 0, impulso: 0,
      alvo: pesos ? 5 * Math.PI * 2 / 2.4 : 16, pesos: [], saude: P.me.hp };
    if (pesos) for (let i = 0; i < 2; i++) t.pesos.push(E.props.alloc('halter', 0xffffff, 0xffffff, 12));
    P.control = false; P.aiming = P.crouched = false;
    P.walker.wish.x = P.walker.wish.z = 0;
    P.me.an.conviva = r => exercitar(t.ator, r, marca, t.tempo);
    P.me.an.ease(0);
    g.cam.play(shot);
    this.pose();
  }

  pose() {
    const t = this.serie;
    if (!t) return;
    const a = t.ator;
    Object.assign(a.p, t.origem);
    a.yaw = t.angulo; a.an.aiming = false; a.an.crouch = 0;
  }
  /** After animation, so each dumbbell stays in the palm even at a high cadence. */
  maos() {
    const t = this.serie;
    if (!t?.pesos.length) return;
    const r = t.ator.an.r;
    for (let i = 0; i < 2; i++) {
      if (t.pesos[i] < 0) continue;
      const b = i ? B.handR : B.handL;
      r.point(b, (i ? -1 : 1) * .015, -.081, .011, punho);
      r.rot(b, giro);
      m.compose(pos.fromArray(punho), q.fromArray(giro), unit);
      this.g.predios.props.put(t.pesos[i], m);
    }
  }
  oferta() {
    const t = this.serie;
    if (!t) return null;
    const n = Math.floor(100 * t.tempo / t.alvo) + '%';
    const k = t.modo === 'halteres' ? Math.floor(10 * t.tempo / t.alvo) + '/10' :
      t.modo === 'bici_e' ? Math.floor(6.5 * t.tempo) + ' m' : Math.floor(3.1 * t.tempo) + ' m';
    const info = k + ' · ' + n + ' · ';
    return { name: T(info + 'Acelerar', info + 'Speed up', info + 'Acelerar'),
      use: () => { t.impulso = 1.6; },
      alt: { name: T('Encerrar série', 'End set', 'Terminar serie'), use: () => this.parar() } };
  }
  atualizar(dt: number) {
    const t = this.serie;
    if (!t) return;
    const g = this.g, p = g.player, a = t.ator;
    if (p.me !== a || a.down || a.dead || p.auto || a.hp < t.saude || !g.predios.casa || g.cam.shot !== t.shot ||
        g.police?.level || g.dir?.run || g.input.hits('pular') || (t.modo === 'esteira' && g.predios.escuro) ||
        Math.hypot(p.walker.p.x - a.p.x, p.walker.p.y - a.p.y, p.walker.p.z - a.p.z) > 3.6) {
      this.parar(); return;
    }
    t.impulso = Math.max(0, t.impulso - dt);
    const passo = dt * (1 + .48 * Math.min(t.impulso, 1));
    t.tempo += passo;
    p.stamina = Math.max(.08, p.stamina - .35 * passo / t.alvo);
    if (t.tempo < t.alvo) return;
    this.parar();
    if (!g.dir) return;
    const quem = a.id as Quem, series = g.dir.save.treinos ??= {};
    const n = series[quem] = (series[quem] ?? 0) + 1;
    const ganho = Math.min(n, 15) * 2 + '%';
    g.hud?.toast(T('Série concluída', 'Set complete', 'Serie completa'),
      T('Resistência +' + ganho, 'Stamina +' + ganho, 'Resistencia +' + ganho), 'lugar');
    g.dir.store(false);
  }
  parar() {
    const t = this.serie;
    if (!t) return;
    this.serie = null;
    const g = this.g, P = g.player;
    for (const k of t.pesos) if (k >= 0) g.predios.props.free(k);
    t.ator.an.conviva = undefined;
    t.ator.an.ease(.22);
    if (g.cam.shot === t.shot) { g.cam.play(null); g.cam.snap(t.angulo); }
    if (P.me === t.ator && !P.auto) { P.control = true; Object.assign(P.me.p, P.walker.p); }
    g.hud?.prompt(null);
  }
}
