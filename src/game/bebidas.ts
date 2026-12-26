// Who sells cold drinks outdoors: somebody behind every cooler and behind the counter of every kiosk. They call out, sell, and say thanks.
import { fmt, tr, type Txt } from '../core/i18n.ts';
import type { Person } from '../actors/person.ts';
import type { Spot } from '../world/layout.ts';
import type { Director } from './director.ts';
import type { Game } from './game.ts';
import { PREGAO, VALEU, VENDE } from './pregao.ts';
import { gelados, levar, type Item, type Shop } from './shops.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c], CHEIO = T('Não precisa', 'Not needed', 'No hace falta'), VIDA = T('+{n} de vida', '+{n} health', '+{n} de vida');
/** Looks that take turns, and whether it is the voice of a man (0) or of a woman (1). */
const QUEM = [['p_florida', 0], ['p_crop', 1], ['p_tee', 0], ['p_blouse', 1], ['p_shirt', 0], ['p_dress', 1]] as const;
interface Ponto { p: Spot; /** a kiosk, or a cooler on the pavement */ quiosque: boolean; voz: (typeof VENDE)[number]; id: string; who: Person | null; volta: number; gritou: number; vez: number }

export class Ambulantes {
  g: Game; dir: Director; pontos: Ponto[] = []; private t = 0;
  constructor(g: Game, dir: Director) {
    this.g = g; this.dir = dir; const L = g.lay, add = (p: Spot, quiosque: boolean, k: number) => {
      const [id, m] = QUEM[k % QUEM.length], q: Ponto = { p, quiosque, voz: VENDE[m], id, who: null, volta: 0, gritou: -999, vez: k }, [x, z] = L.local(p, quiosque ? 0 : -0.1, quiosque ? 2.75 : 1.2); this.pontos.push(q);
      dir.places.push({ x, y: p.y, z, r: quiosque ? 2.7 : 2.1, kind: 'bar', name: quiosque ? T('Quiosque', 'Beach kiosk', 'Quiosco') : T('Bebida gelada', 'Cold drinks', 'Bebidas heladas'), verb: quiosque ? T('Pedir no quiosque', 'Order at the kiosk', 'Pedir en el quiosco') : T('Comprar uma bebida gelada', 'Buy a cold drink', 'Comprar una bebida helada'), when: () => this.atende(q), use: () => g.hud?.open('loja', this.loja(q)) });
    }; L.isopores.forEach((p, i) => add(p, false, i)); L.quiosques.forEach((p, i) => add(p, true, i + 1));
  }
  /** Somebody is there and has nothing to fear. */
  atende(q: Ponto) { const p = q.who; return !!p && !p.gone && !p.dead && !p.down && this.g.peds?.map.get(p)?.st === 'parado'; }
  loja(q: Ponto): Shop {
    const g = this.g, P = g.player, come = (name: Txt, vida: number, price: number): Item => ({ name, note: fmt(VIDA, { n: vida }), price, off: P.me.hp >= P.me.max ? CHEIO : undefined, buy: () => { P.me.hp = Math.min(P.me.max, P.me.hp + vida); P.me.an.play('come'); }, stay: true });
    const itens = () => [...gelados(g), ...(q.quiosque ? [levar(g, 'coco'), come(T('Pastel de camarão', 'Shrimp pastry', 'Empanada de camarón'), 45, 14), come(T('Milho cozido', 'Boiled corn on the cob', 'Maíz hervido'), 30, 8)] : [])];
    return { kind: 'bar', title: q.quiosque ? T('Quiosque', 'Beach kiosk', 'Quiosco') : T('Bebida gelada', 'Cold drinks', 'Bebidas heladas'), greet: q.quiosque ? T('Pé na areia e copo na mão. O que vai ser?', 'Feet in the sand, cup in hand. What will it be?', 'Pies en la arena y vaso en la mano. ¿Qué va a ser?') : T('Tá no fundo do gelo. Qual vai ser?', 'It’s at the bottom of the ice. Which one?', 'Está en el fondo del hielo. ¿Cuál va a ser?'), items: () => itens().map((i) => ({ ...i, buy: () => { i.buy(); this.agradece(q); } })) };
  }
  private agradece(q: Ponto) { const g = this.g, p = q.who; if (!p || g.time - q.gritou < 9) return; q.gritou = g.time; g.combat.after(0.5, () => { if (this.atende(q)) { this.fala(q, VALEU[(q.vez++) % VALEU.length]); p.an.play('sim'); } }); }
  /** Until a line is recorded it is only read. */
  private fala(q: Ponto, l: Txt) { const g = this.g, p = q.who!, s = tr(l), voz = g.audio?.dub.secs(q.voz, l[0]) ?? 0, t = Math.max(1.2 + s.length * 0.05, voz); p.say(t, l[0]); g.hud?.line(tr(q.voz === 'vendedor' ? T('Vendedor', 'Vendor', 'Vendedor') : T('Vendedora', 'Vendor', 'Vendedora')), s, '#f7b733', t + 0.3); if (voz) g.audio?.speak(q.voz, l[0], p, t); }
  reset() { for (const q of this.pontos) { if (q.who && !q.who.gone) this.g.dismiss(q.who); q.who = null; q.volta = 0; q.gritou = -999; } }

  update(dt: number) {
    const g = this.g, P = g.player.pos; if ((this.t += dt) > 0.3) {
      this.t = 0; for (const q of this.pontos) {
        const s = q.p, d = Math.hypot(s.x - P.x, s.z - P.z), p = q.who, noite = !q.quiosque && (g.env.time < 6 || g.env.time > 23.3); if (p) { const e = p.gone ? null : g.peds?.map.get(p); if (!e || p.dead || e.st !== 'parado') { q.who = null; q.volta = p.gone && !p.dead && d > 60 ? 0 : g.time + (p.dead ? 400 : e ? 100 : 6); if (e) e.stay = false; } else if (d > 105 || (noite && d > 40)) { g.dismiss(p); q.who = null; } continue; }
        if (d > 80 || noite || g.time < q.volta || !g.peds || g.crowd.left < 6 || (g.time > 4 && d < 45 && !g.unseen(s.x, s.y + 0.9, s.z, 1.6) && q.volta > 0)) continue; g.audio?.dub.prepare('gelados');
        const [x, z] = g.lay.local(s, q.quiosque ? 0.2 : -0.24, q.quiosque ? 0.6 : -0.8), y = s.y + (q.quiosque ? 0.03 : 0), v = g.person(q.id, x, y, z, s.r, {}, 'civil'), e = g.peds.add(v); if (q.quiosque) v.andar = y; /* the floor behind the counter */ v.name = q.voz; v.tone = 1; e.stay = true; e.st = 'parado'; e.loop = 'cintura'; e.t = 1e9; v.an.loop = 'cintura'; v.an.ease(0); q.who = v;
      }
    }
    if (this.dir.run || this.dir.quiet || g.player.auto || g.player.me.down || g.police!?.level > 1) return;
    for (const q of this.pontos) { const p = q.who; if (!p || g.time - q.gritou < 42 || Math.hypot(p.p.x - P.x, p.p.z - P.z) > 11 || Math.abs(P.y - q.p.y) > 2.5 || !this.atende(q)) continue; q.gritou = g.time; this.fala(q, PREGAO[(q.vez++) % PREGAO.length]); p.an.play('aponta'); break; }
  }
}
