// "Sabores do Brasil": one food stall for each of the 26 states and the Federal District. Walk up, hear the vendor, eat something and learn a true story about the place.
import { fmt, money, tr, type Txt } from '../core/i18n.ts';
import type { Person } from '../actors/person.ts';
import { SABORES } from '../world/brasil.ts';
import { doConjunto } from './roupas.ts';
import type { Director } from './director.ts';
import type { Game } from './game.ts';
import { pay } from './shops.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c], N = SABORES.length;
export const ENJOY: Txt = T('Bom apetite!', 'Enjoy!', '¡Buen provecho!');
/** Look that nobody sells: the thank-you for tasting the whole country. */
export const CANARINHO = 9;

export class Sabores {
  g: Game; dir: Director; private who = new Map<number, Person>(); private back = new Float64Array(N); private said = new Float64Array(N).fill(-999); private t = 0;
  constructor(g: Game, dir: Director) {
    this.g = g; this.dir = dir; g.lay.sabores.forEach((s) => { const i = s.n, q = SABORES[i]; dir.places.push({ x: s.x + Math.sin(s.r) * 1.55, y: s.y, z: s.z + Math.cos(s.r) * 1.55, r: 2.3, verb: () => fmt(T('Provar {p} ({n})', 'Try {p} ({n})', 'Probar {p} ({n})'), { p: q.prato, n: money(q.preco) }), use: () => this.eat(i), kind: 'sabor', name: [`${q.prato} (${q.estado})`, `${q.prato} (${q.estado})`, `${q.prato} (${q.estado})`], when: () => this.open(i), sabor: i }); });
  }
  private em(i: number) { return this.g.lay.sabores.find((s) => s.n === i)!; }
  get found() { return this.dir.save.sabores.length; }
  has(i: number) { return this.dir.save.sabores.includes(SABORES[i].uf); }
  /** The vendor is behind the counter and has nothing to fear. */
  open(i: number) { const p = this.who.get(i); return !!p && !p.gone && !p.dead && !p.down && this.g.peds?.map.get(p)?.st === 'parado'; }
  reset() { for (const p of this.who.values()) if (!p.gone) this.g.dismiss(p); this.who.clear(); this.back.fill(0); this.said.fill(-999); }

  update(dt: number) { if (!this.g.lay.sabores.length) return; /* all 27 stand in São Telmo; every other city has the ones of its region */
    const g = this.g, P = g.player.pos; if ((this.t += dt) > 0.3) {
      this.t = 0; for (const s of g.lay.sabores) {
        const i = s.n, d = Math.hypot(s.x - P.x, s.z - P.z), p = this.who.get(i); if (p) { const e = p.gone ? null : g.peds?.map.get(p); if (!e || p.dead || e.st !== 'parado') { this.who.delete(i); this.back[i] = p.gone && !p.dead && d > 60 ? 0 : g.time + (p.dead ? 400 : e ? 100 : 6); if (e) e.stay = false; } else if (d > 105) { g.dismiss(p); this.who.delete(i); } continue; }
        if (d > 80 || g.time < this.back[i] || !g.peds || g.crowd.left < 6 || (g.time > 4 && d < 45 && !g.unseen(s.x, s.y + 0.9, s.z, 1.6) && this.back[i] > 0)) continue;
        g.audio?.dub.prepare('sabores');
        const q = SABORES[i], v = g.person(q.id, s.x - Math.sin(s.r) * 0.86, s.y, s.z - Math.cos(s.r) * 0.86, s.r, q.o ?? {}, 'civil'), e = g.peds.add(v); v.name = q.nome; v.tone = 1; e.stay = true; e.st = 'parado'; e.loop = 'cintura'; e.t = 1e9; v.an.loop = 'cintura'; v.an.ease(0); this.who.set(i, v);
      }
    }
    if (this.dir.run || this.dir.quiet || g.player.auto || g.player.me.down || g.police!?.level > 1) return;
    for (const [i, p] of this.who) { if (g.time - this.said[i] < 95 || Math.hypot(p.p.x - P.x, p.p.z - P.z) > 7) continue; const s = this.em(i), a = (P.x - s.x) * Math.sin(s.r) + (P.z - s.z) * Math.cos(s.r); if (a < 0.4 || !this.open(i) || Math.abs(P.y - s.y) > 2) continue; this.said[i] = g.time; const q = SABORES[i]; this.tell(p, i, q.fala); p.an.play('aponta'); break; }
  }
  private tell(p: Person, i: number, l: Txt) { const g = this.g, q = SABORES[i], s = tr(l), t = Math.max(1.2 + s.length * 0.05, g.audio?.dub.secs(q.uf, l[0]) ?? 0); p.say(t, l[0]); g.hud?.line(q.nome, s, '#ffd166', t + 0.3); g.audio?.speak(q.uf, l[0], p, t); }
  private eat(i: number) {
    const g = this.g, s = this.dir.save, q = SABORES[i], P = g.player, v = this.who.get(i); if (!pay(g, q.preco)) return; const first = !this.has(i); P.me.hp = Math.min(P.me.max, P.me.hp + 40); P.stamina = 1; P.busy = 1.6; P.me.an.play('come'); if (v) { P.walker.face = Math.atan2(v.p.x - P.x, v.p.z - P.z); this.said[i] = g.time; g.combat.after(0.5, () => { if (this.open(i)) { this.tell(v, i, ENJOY); v.an.play('sim'); } }); }
    if (!first) { g.hud?.toast(q.prato, T('+40 de vida', '+40 health', '+40 de vida'), 'sabor'); return; } s.sabores.push(q.uf); const n = s.sabores.length; g.audio?.ui('pipa'); g.hud?.toast(fmt(T('{p}: sabor {n} de {N}', '{p}: flavour {n} of {N}', '{p}: sabor {n} de {N}'), { p: q.prato, n, N }), q.fato, 'sabor');
    const gift = (m: number, t: Txt, more: Txt | '') => { P.money += m; g.audio?.ui('ganhou'); g.hud?.toast(t, more ? `+ ${money(m)}. ${tr(more)}` : '+ ' + money(m), 'bonus'); };
    g.combat.after(2.4, () => { if (n === 9) gift(1500, T('Um terço do Brasil no prato', 'A third of Brazil on your plate', 'Un tercio de Brasil en el plato'), ''); if (n === 18) { P.ganhaColete('tatico'); gift(3500, T('Dois terços do Brasil no prato', 'Two thirds of Brazil on your plate', 'Dos tercios de Brasil en el plato'), T('Colete novo', 'New vest', 'Chaleco nuevo')); } if (n === N) { this.dir.ganha(doConjunto(CANARINHO)); gift(9000, T('Você provou o Brasil inteiro!', 'You tasted all of Brazil!', '¡Probaste todo Brasil!'), T('Roupa Canarinho no seu guarda-roupa', 'Canarinho outfit in your wardrobe', 'Ropa Canarinho en tu armario')); } if (!this.dir.run) this.dir.store(); });
  }
}
