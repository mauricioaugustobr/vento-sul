import type { Txt } from '../core/i18n.ts';
import type { Person } from '../actors/person.ts';
import type { Vec } from '../physics/world.ts';
import type { Ponto } from '../world/plantas.ts';
import type { Game } from './game.ts';
import { reach } from './convivas.ts';
import { pay, type Shop } from './shops.ts';
import type { Quem } from './roupas.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
type Servico = 'cabelo' | 'manicure';
const cortes: Record<Quem, Txt[]> = {
  teo: [
    T('Rabo de cavalo', 'Ponytail', 'Cola de caballo'), T('Curto preso', 'Short ponytail', 'Coleta corta'),
    T('Coque baixo', 'Low bun', 'Moño bajo'), T('Preso lateral', 'Side ponytail', 'Coleta lateral')
  ],
  nando: [
    T('Clássico', 'Classic', 'Clásico'), T('Máquina baixa', 'Close crop', 'Rapado'),
    T('Risca lateral', 'Side part', 'Raya lateral'), T('Topete', 'Quiff', 'Tupé')
  ]
};
const esmaltes: [Txt, string][] = [
  [T('Natural', 'Natural', 'Natural'), '#e6b190'], [T('Cereja', 'Cherry', 'Cereza'), '#c3173b'],
  [T('Ameixa', 'Plum', 'Ciruela'), '#702362'], [T('Pêssego', 'Peach', 'Melocotón'), '#ff986f'],
  [T('Azul-piscina', 'Lagoon', 'Turquesa'), '#19858a'], [T('Pérola', 'Pearl', 'Perla'), '#f7ede0'],
  [T('Pitaya', 'Dragon fruit', 'Pitaya'), '#ea407e']
];
const aplicado = T('Visual atual', 'Current style', 'Estilo actual');

/** A preview only touches the two appearance slots of this actor. Closing it
 * re-applies the last paid style even after trying every colour in the shop. */
export class Salao {
  g: Game;
  sessao: { ator: Person; origem: Vec; angulo: number; unhas: boolean; antes: number } | null = null;
  constructor(g: Game) { this.g = g; }

  catalogo(tipo: Servico): Shop | null {
    const g = this.g, d = g.dir, P = g.player, p = P.me, q = p.id as Quem, unhas = tipo === 'manicure';
    if (!d || !cortes[q] || (unhas && q !== 'teo') || P.auto || p.down || p.dead || g.police?.level || d.run) return null;
    const s = d.save, atual = () => unhas ? s.esmalte ?? 0 : s.cortes?.[q] ?? 0;
    const nomes = unhas ? esmaltes.map(([n]) => n) : cortes[q];
    const valendo = () => g.dir === d && d.save === s && P.me === p && !p.down && !p.dead && !P.auto && !g.police?.level && !d.run;
    let saiu = false;
    return {
      kind: 'salao',
      title: unhas ? T('Viva · Manicure', 'Viva · Manicure', 'Viva · Manicura') : T('Viva · Cabelo', 'Viva · Hair', 'Viva · Pelo'),
      greet: T('Experimente e confirme o que quiser usar.', 'Preview a style, then confirm your choice.', 'Prueba un estilo y confirma tu elección.'),
      olha: () => unhas ? 'maos' : 'cabelo',
      items: () => nomes.map((name, i) => {
        const price = unhas ? i ? 22 : 5 : i ? 45 : 20;
        return { name, price, off: atual() === i ? aplicado : undefined, stay: false, swatch: unhas ? esmaltes[i][1] : undefined,
          peek: () => {
            if (!saiu && valendo()) p.visual(unhas ? s.cortes?.[q] ?? 0 : i, unhas ? i : s.esmalte ?? 0);
          },
          buy: () => {
            if (saiu || !valendo() || atual() === i || !pay(g, price)) return false;
            if (unhas) s.esmalte = i;
            else (s.cortes ??= {})[q] = i;
            d.arruma(p); d.store(false);
            return true;
          }
        };
      }),
      leave: () => {
        if (saiu) return;
        saiu = true;
        if (!p.gone) d.arruma(p);
        this.levantar();
      }
    };
  }
  abrir(e: Ponto) {
    if (e.a !== 'manicure' && e.a !== 'cabelo') return;
    const g = this.g, E = g.predios, P = g.player, p = P.me, c = E.casa, unhas = e.a === 'manicure';
    const loja = this.catalogo(e.a);
    if (!c || !loja || this.sessao || !g.hud || !P.control || P.locked || p.an.conviva) return;
    const cadeira = E.nivel.o.moveis.find(m => m.n === (unhas ? 'banqueta' : 'cadeira_salao'));
    if (!cadeira) return;
    this.sessao = { ator: p, origem: E.W(cadeira.x, cadeira.y, cadeira.z), angulo: c.i.r + cadeira.r, unhas, antes: p.yaw };
    P.aiming = P.crouched = false;
    P.walker.wish.x = P.walker.wish.z = 0;
    if (unhas) p.an.conviva = r => {
      for (let i = 0; i < 2; i++) {
        r.grip(i, 0, 0, 0);
        reach(r, i, .125, .914, .438, -.065);
      }
      return false;
    };
    p.an.ease(0); this.pose();
    g.hud.open('loja', loja);
  }
  pose() {
    const s = this.sessao;
    if (!s) return;
    const p = s.ator;
    if (p.down || p.gone || p.dead || p !== this.g.player.me) { this.levantar(); return; }
    Object.assign(p.p, s.origem);
    p.yaw = s.angulo; p.an.loop = 'sentado'; p.an.assento = { y: s.unhas ? .56 : .556, z: 0, tras: .08 };
  }
  levantar() {
    const s = this.sessao;
    if (!s) return;
    this.sessao = null;
    const p = s.ator;
    if (s.unhas) p.an.conviva = undefined;
    p.an.assento = null; p.an.loop = ''; p.yaw = s.antes; p.an.ease(.18);
    if (p === this.g.player.me && !p.auto) Object.assign(p.p, this.g.player.walker.p);
  }
}
