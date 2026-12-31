import type { Person } from '../actors/person.ts';
import type { Game } from './game.ts';
import { MODELOS, pecas, vestir, type Quem, type Look } from './roupas.ts';

const branco = 'tenis.' + (MODELOS.tenis.tons.length - 4);
const calcados = 'tenis.' + (MODELOS.tenis.tons.length - 3);
const kits: Record<Quem, Look[]> = {
  teo: [
    { blusa: 'top.2', calca: 'legging.0', pe: branco },
    { blusa: 'regata.0', calca: 'legging.1', pe: calcados }
  ],
  nando: [
    { blusa: 'regata.0', calca: 'bermuda.1', pe: branco },
    { blusa: 'regata.1', calca: 'bermuda.3', pe: calcados }
  ]
};
interface Armario {
  cor: Person['outfit']; pecas: string[]; camisa: string; estampa: string;
  uniforme?: string[]; opcao?: number;
}

/** Each actor keeps their own street clothes, including custom colours, print and
 * armour. Only the gym preference is saved. The permanent wardrobe never changes. */
export class Vestiario {
  private guardado = new Map<Person, Armario>();
  private g: Game;
  constructor(g: Game) { this.g = g; }

  preparar() {
    for (const q of ['teo', 'nando'] as const) for (const kit of kits[q]) {
      for (const arquivo of pecas(q, kit)) this.g.guarda.traz(arquivo);
    }
  }
  atualizar() {
    const g = this.g, E = g.predios, N = E.casa && E.nivel;
    if (!N?.academia || g.dir?.run) { if (this.guardado.size) this.sair(); return; }
    const P = g.player, par = g.par && !g.par.away ? g.par.p : null;
    for (const p of this.guardado.keys()) if (p !== P.me && p !== par) this.devolver(p);
    for (const p of [P.me, par]) {
      if (!p || (p.id !== 'teo' && p.id !== 'nando')) continue;
      const q = E.L(p.p), folga = this.guardado.has(p) ? .04 : 0;
      const dentro = !p.auto && !p.gone && !p.dead && q.y >= N.y - .3 && q.y < N.y + N.h &&
        N.academia.some(([x0, z0, x1, z1]) => q.x >= x0 - folga && q.x <= x1 + folga && q.z >= z0 - folga && q.z <= z1 + folga);
      if (!dentro) { this.devolver(p); continue; }
      let estado = this.guardado.get(p);
      if (!estado) {
        estado = { cor: { ...p.outfit }, pecas: [...p.pecas], camisa: p.camisa, estampa: p.estampa };
        this.guardado.set(p, estado);
      }
      const i = g.dir?.save.uniformes?.[p.id] ?? 0;
      if (p.pecas !== estado.uniforme || i !== estado.opcao) {
        vestir(p, kits[p.id][i] ?? kits[p.id][0]);
        estado.uniforme = p.pecas; estado.opcao = i;
      }
    }
  }
  trocar() {
    const g = this.g, p = g.player.me, d = g.dir;
    if (!d || !this.guardado.has(p) || (p.id !== 'teo' && p.id !== 'nando')) return;
    const pref = d.save.uniformes ??= {};
    pref[p.id] = pref[p.id] ? 0 : 1;
    this.atualizar();
    g.audio?.ui('clica'); d.store(false);
  }
  private devolver(p: Person) {
    const salvo = this.guardado.get(p);
    if (!salvo) return;
    this.guardado.delete(p);
    if (!p.gone && p.slot >= 0) p.wear(salvo.cor, salvo.pecas, salvo.camisa, salvo.estampa);
  }
  sair() { for (const p of this.guardado.keys()) this.devolver(p); }
}
