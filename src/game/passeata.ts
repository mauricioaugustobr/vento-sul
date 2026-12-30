// Guanabela. A volta fica no passeio da Mem de Samba, entre a avenida e a Prefeitura.
import { aPe } from '../actors/contato.ts';
import { Legs } from '../actors/legs.ts';
import type { Person } from '../actors/person.ts';
import type { Outfit } from '../gfx/crowd.ts';
import type { Game } from './game.ts';
import { Bandeiras } from './bandeiras-rio.ts';

const R = 3.5, A = 16 + R, B = 77 - R, Z = -57, RETA = B - A, MEIA = RETA + Math.PI * R;

// A posição de cada fileira é uma distância ao longo da linha central. Nas
// curvas, quem está por fora alonga o passo e quem está por dentro encurta.
function percurso(m: number, lado: number) {
  const s = (m + 2 * MEIA) % (2 * MEIA), dir = s < MEIA ? 1 : -1;
  const d = s % MEIA, r = R + lado;
  if (d < RETA) return { x: dir > 0 ? A + d : B - d, z: Z - dir * r, dx: dir, dz: 0 };
  const t = (d - RETA) / R, dx = dir * Math.cos(t), dz = dir * Math.sin(t);
  return { x: (dir > 0 ? B : A) + dz * r, z: Z - dx * r, dx, dz };
}

type Gesto = 'acena' | 'palmas' | 'filma' | 'bandeira';
// modelo, metros atrás do prefeito, deslocamento lateral, gesto, roupa
const TURMA: [string, number, number, Gesto, Outfit][] = [
  ['prefeito', 0, 0, 'acena', {}],
  ['p_blouse', 1.52, 1.05, 'bandeira', { 12: 0xffc546, 13: 0x24517a }],
  ['p_run', 1.75, -1.04, 'bandeira', { 12: 0x46b6d7, 13: 0x28334e }],
  ['p_dress', 2.61, 0.03, 'palmas', { 12: 0xf55a51, 13: 0xf55a51 }],
  ['p_tee', 3.38, 1.14, 'acena', { 10: 0x784128, 12: 0xf5fbff, 13: 0x1e3a4e }],
  ['p_crop', 3.46, -1.15, 'filma', { 12: 0x1c9c90, 13: 0xece4cd }],
  ['p_florida', 4.17, -0.04, 'acena', { 12: 0x1866b0, 13: 0xfaf7ef }],
  ['p_lady', 5.08, 1.08, 'bandeira', { 12: 0xfdf3e5, 13: 0x294f97 }],
  ['p_office', 5.36, -1.14, 'palmas', { 12: 0xc9e6ff, 13: 0x26354e }],
  ['p_blouse', 5.93, 0.05, 'filma', { 10: 0x935a42, 12: 0xb7355a, 13: 0x322637 }],
  ['p_old', 6.77, 1.12, 'palmas', { 12: 0xba4845, 13: 0x274166 }],
  ['p_tee', 6.92, -1.1, 'bandeira', { 10: 0x57321d, 12: 0xffb738, 13: 0x173781 }],
];

type Morador = { p: Person; pernas: Legs; i: number };

export class Passeata {
  private g: Game;
  private turma: Morador[] = [];
  private bandeiras: Bandeiras | null = null;
  private distancia = 39 - A;
  private tempo = 0;
  private retorno = 0;

  constructor(g: Game) { this.g = g; }

  private reunir() {
    const g = this.g, n = Math.min(g.crowd.left - 9, g.preset.crowd < 20 ? 7 : g.preset.crowd < 35 ? 9 : TURMA.length);
    if (n < 3) return;
    const lugares = TURMA.slice(0, n).map(([, atraso, lado]) => {
      const q = percurso(this.distancia - atraso, lado), { x, z } = q;
      const y = g.phys.floor(x, z, g.lay.ground(x, z) + 1);
      if (!g.player.walker.fits(x, y + 0.02, z) || g.people.some(p => aPe(p) && Math.abs(p.p.y - y) < 1.6 && Math.hypot(p.p.x - x, p.p.z - z) < 0.72)) return null;
      return { ...q, y };
    });
    // Reservar a frente e as duas primeiras bandeiras antes de criar o grupo.
    if (!lugares[0] || !lugares[1] || !lugares[2]) { this.distancia += 3; return; }
    lugares.forEach((lugar, i) => {
      if (!lugar) return;
      const [id, , lado, gesto, roupa] = TURMA[i], { x, y, z, dx, dz } = lugar;
      const p = g.person(id, x, y, z, Math.atan2(dx, dz), roupa, 'passeata');
      if (i === 0) p.name = 'Prefeito do Rio';
      if (gesto === 'bandeira' && g.pipe) {
        this.bandeiras ??= new Bandeiras(g.pipe);
        this.bandeiras.add(p, lado);
      }
      this.turma.push({ p, pernas: new Legs(g, p), i });
    });
  }

  private dispersar() {
    for (const q of this.turma) this.g.dismiss(q.p);
    this.turma.length = 0;
    this.bandeiras?.dispose();
    this.bandeiras = null;
  }

  private gesto(p: Person, i: number) {
    const [, , lado, gesto] = TURMA[i], t = this.tempo, fase = t * (1 + 0.014 * i) + i * 1.4;
    const v = this.g.player.pos, dx = v.x - p.p.x, dz = v.z - p.p.z;
    const perto = dx * dx + dz * dz < 60 && Math.abs(v.y - p.p.y) < 2 && dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw) > 0;
    if (perto && (i === 0 || gesto === 'acena')) p.watch(this.g.player.me.headPos());
    else if (p.an.look) p.watch(null);
    if (gesto === 'acena') p.an.loop = i === 0 ? (perto || fase % 7 < 4.8 ? 'acena' : '') : fase % 8 < 3.5 ? 'acena' : '';
    if (gesto === 'palmas') p.an.palmas = fase % 6.2 < 4.1 ? 1 : 0;
    if (gesto === 'filma') p.an.hold = fase % 12 < 8 ? 'filmar' : '';
    if (gesto === 'bandeira') {
      // Duas mãos em alturas diferentes na mesma haste. A cinemática do
      // corrimão fecha os dedos, sem prender os pés nem mudar a caminhada.
      p.an.hold = 'trilhos';
      const k = Math.sin(fase * 2.5), u = Math.sign(lado), y = 1.17 * p.def.h + 0.05 * Math.sin(fase * 3.8);
      const cima = p.an.grab[u > 0 ? 0 : 1], baixo = p.an.grab[u > 0 ? 1 : 0];
      baixo[0] = u * 0.055 + 0.035 * k; baixo[1] = y; baixo[2] = 0.39;
      cima[0] = baixo[0] + u * 0.05 + 0.035 * k; cima[1] = y + 0.31; cima[2] = 0.41;
    }
  }

  private andar(q: Morador, dt: number) {
    const { p, pernas, i } = q, [, atraso, lado] = TURMA[i];
    const a = percurso(this.distancia - atraso + 0.65, lado + 0.065 * Math.sin(this.tempo * 1.6 + i * 2));
    let vx = (a.x - p.p.x) * 2, vz = (a.z - p.p.z) * 2;
    // Abrir passagem para quem cruza o cortejo. O contato físico continua
    // a cargo de Contatos, inclusive se o jogador vier correndo de frente.
    if (p.dist < 40) for (const b of this.g.people) {
      if (b.tag === 'passeata' || !aPe(b) || Math.abs(b.p.y - p.p.y) > 1.5) continue;
      const x = b.p.x - p.p.x, z = b.p.z - p.p.z;
      const frente = x * a.dx + z * a.dz, l = x * a.dz - z * a.dx;
      if (frente < -0.25 || frente > 1.65 || Math.abs(l) > 0.84) continue;
      const k = (l < 0 ? 1 : -1) * (0.84 - Math.abs(l)) * Math.min(1, 1.65 - frente) * 3.2;
      vx += a.dz * k; vz -= a.dx * k;
    }
    const escala = Math.max(1, Math.hypot(vx, vz) / 2.28);
    pernas.go(vx / escala, vz / escala);
    pernas.step(dt);
    p.mood(i === 0 ? 0.93 : 0.55, dt);
    this.gesto(p, i);
  }

  update(dt: number) {
    const g = this.g, v = g.player.pos, d = Math.hypot(v.x - (A + B) / 2, v.z - Z, v.y - 6.46);
    if (d > 138 || g.peds?.paused || g.dir?.run?.film) {
      if (this.turma.length) this.dispersar();
      return;
    }
    if (!this.turma.length) {
      if (d > 107 || g.time < this.retorno) return;
      this.retorno = g.time + 0.7;
      this.reunir();
    }
    const lider = this.turma[0]?.p;
    if (!lider) return;
    if (lider.gone) { this.dispersar(); return; }
    // O prefeito continua pertencendo ao cortejo mesmo depois de uma queda.
    // O grupo espera que ele se levante. Ao sair da área a única instância
    // dele é liberada junto com os demais, inclusive se estiver no chão.
    if (lider.down && !lider.dead) {
      lider.an.loop = ''; lider.watch(null);
      if (lider.frozen) lider.downT += dt;
      if (lider.downT > 7 || (lider.downT > 1.8 && (lider.frozen || (lider.rag?.still ?? 0) > 0.55))) lider.rise();
    }
    this.tempo += dt;
    if (!lider.down && lider.riseT <= 0.25) this.distancia = (this.distancia + 1.3 * dt) % (2 * MEIA);
    for (let j = this.turma.length - 1; j >= 0; j--) {
      const q = this.turma[j], p = q.p;
      if (p === lider && (p.down || p.dead || p.riseT > 0.25)) continue;
      if (!lider.dead && !p.gone && !p.down && !p.dead && (p === lider || p.hp === p.max)) { this.andar(q, dt); continue; }
      this.bandeiras?.remove(p);
      this.turma.splice(j, 1);
      if (p.gone) continue;
      p.tag = 'civil'; p.an.hold = ''; p.an.loop = ''; p.an.palmas = 0; p.watch(null);
      const e = g.peds?.add(p);
      if (e && !p.dead) { e.st = 'foge'; e.t = 9; e.tx = v.x; e.tz = v.z; }
    }
    this.bandeiras?.update();
  }
}
