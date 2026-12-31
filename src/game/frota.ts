// Vehicles that live somewhere: aircraft on the apron, helicopters on their pads, bicycles in the racks, boats at the marina.
// They stand there asleep, can be borrowed by anybody, and a new one turns up after a while.
import type { Auto } from '../actors/auto.ts';
import { between } from '../actors/legs.ts';
import { MODEL } from '../physics/specs.ts';
import { mooredY } from '../physics/boat.ts';
import { RUNWAY } from '../world/map.ts';
import { AMANHA } from '../world/amanha.ts';
import { ANUNCIOS } from './classificados.ts';
import type { Game } from './game.ts';

export interface Vaga { key: string; id: string; x: number; z: number; r: number; y?: number; c1: number; c2: number; kit?: string; /** visible from this far, metres */ far: number; /** belongs to the flight plan (voos.ts) */ voo?: boolean }
interface Lot { v: Vaga; a: Auto | null; /** not before this time */ t: number; off: boolean }

const WHITE = 0xf4f5f2;
/** Airlines: colours and markings. */
export const LINHAS: Record<string, [number, number]> = { jaci: [WHITE, 0x1f8a4c], arara: [WHITE, 0x1d57b0], boitata: [WHITE, 0xd8452a] };
/** Stands of the big jets: middle of each stand. */
export const PORTOES = [139, 173, 207, 241, 275], STAND_Z = -762.7;
const jet = (key: string, x: number, line: string, voo = false, z = STAND_Z): Vaga => ({ key, id: 'tuiuiu', x, z, r: 0, c1: LINHAS[line][0], c2: LINHAS[line][1], kit: line, far: 640, voo });
const teco = (key: string, x: number, c1: number, c2: number): Vaga => ({ key, id: 'andorinha', x, z: -768, r: Math.PI, c1, c2, far: 330 });
const heli = (key: string, x: number, z: number, r: number, c1: number, c2: number): Vaga => ({ key, id: 'beijaflor', x, z, r, c1, c2, far: 330 });
export const VAGAS: Vaga[] = [
  jet('p1', PORTOES[0], 'jaci'), jet('p2', PORTOES[1], 'arara'), jet('p3', PORTOES[2], 'jaci', true), jet('p4', PORTOES[3], 'arara'), jet('p5', PORTOES[4], 'boitata', true), jet('carga', 84, 'boitata', false, -766),
  teco('a1', 485, 0xf4f1ea, 0xc8281c), teco('a2', 510, 0xf4f1ea, 0x1d57b0), teco('a3', 535, 0xf2c230, 0x1c1c1e), teco('a4', 560, 0xf28c28, 0xf4f1ea), { key: 'jato', id: 'carcara', x: 610, z: -768, r: Math.PI, c1: 0x5f6f62, c2: 0x3f4a42, far: 330 }, teco('a5', 640, 0x2a9d8f, 0xf4f1ea),
  heli('h0', 380, -770, Math.PI, 0xf28c28, 0xf4f1ea), heli('h1', 420, -770, Math.PI, 0x2a9d8f, 0xf4f1ea), heli('h2', 349, -770, Math.PI, 0xc8281c, 0xf4f1ea), heli('h3', 452, -770, Math.PI, 0x23426b, 0xf2c230),
];

/** Positions are local to the pontoon. The bow always faces the open end. */
function marina(g: Game): Vaga[] {
  return g.lay.cais.flatMap((p, i) => p.berths.map(([id, along, c1], k) => {
    const side = (k ? 1 : -1) * ((p.w + MODEL[id].W) / 2 + .5);
    const c = Math.cos(p.r), s = Math.sin(p.r);
    return {
      key: 'cais-' + i + '-' + id, id, far: 235, r: p.r, y: mooredY(id),
      x: p.x + side * c + along * s, z: p.z - side * s + along * c, c1, c2: WHITE,
    };
  }));
}

export class Frota {
  g: Game; lots: Lot[]; private t = 0; private first = true;
  constructor(g: Game) {
    this.g = g;
    this.lots = [...VAGAS, ...marina(g)].map((v) => ({ v, a: null, t: 0, off: false }));
    if (g.lay.spots.amanha) {
      const [c1, c2] = ANUNCIOS.br111.cores;
      this.lots.push({ v: { key: 'seal', id: 'br111', x: AMANHA.vaga, z: AMANHA.z + 5.45, y: AMANHA.y + .04,
        r: -Math.PI / 2, c1, c2, far: 180 }, a: null, t: 0, off: false });
    }
    for (const s of g.lay.bikes) this.lots.push({ v: { key: 'bici', id: 'magrela', x: s.x, z: s.z, y: s.y, r: s.r, c1: [0xd9231c, 0x1668b3, 0x2f8f4e, 0xf2b705, 0xec5f1b][Math.abs(Math.round(s.x + s.z * 3)) % 5], c2: 0xf4f1e8, far: 95 }, a: null, t: 0, off: false });
  }
  lot(key: string): Lot | undefined { return this.lots.find((l) => l.v.key === key); }
  update(dt: number) {
    if ((this.t -= dt) > 0) return; this.t = 0.35; const g = this.g, P = g.player.pos; let made = 0;
    for (const l of this.lots) {
      const v = l.v, a = l.a, d = Math.hypot(v.x - P.x, v.z - P.z); if (a) { if (a.gone) { l.a = null; l.t = g.time + 90; } else if (a.role !== 'parado' || (!v.voo && Math.hypot(a.v.b.p.x - v.x, a.v.b.p.z - v.z) > 5) || (v.voo && a === g.player.auto)) { /* somebody took it */ l.a = null; l.t = g.time + 260; if (a.role === 'parado' && a !== g.player.auto) g.traffic?.loose.add(a); a.keep = false; if (a.tag === 'patio') a.tag = ''; } else if (d > v.far + 60 && a !== g.player.auto && !a.v.rail) { l.a = null; g.scrap(a); } continue; }
      if (l.off || v.voo || g.time < l.t || d > v.far || made >= 3) continue; if (!this.first && d < 60 && (l.t > 0 || v.key !== 'seal' && !v.key.startsWith('cais-')) && !g.unseen(v.x, (v.y ?? 11) + 1, v.z, MODEL[v.id].L)) continue; const s = this.make(l); if (s) made++;
    } this.first = false;
  }
  /** Puts the vehicle of a place there, unless something stands in the way. */
  make(l: Lot): Auto | null {
    const g = this.g, v = l.v, L = MODEL[v.id].L; if (g.autos.some((a) => !a.gone && Math.hypot(a.v.b.p.x - v.x, a.v.b.p.z - v.z) < Math.max(1.1, Math.min(L * 0.62, 12)) + (v.id === 'magrela' ? 0 : a.v.model.L * 0.3))) return null; const y = v.y ?? g.phys.floor(v.x, v.z, g.ter.y(v.x, v.z) + 2); const a = g.auto(v.id, v.x, y + 0.02, v.z, v.r, { c1: v.c1, c2: v.c2, kit: v.kit, role: 'parado', asleep: true, tag: 'patio' }); a.keep = true; l.a = a; return a;
  }
  /** Clears a place for a mission; the residents come back when it is over. */
  clear(x: number, z: number, r: number) { const g = this.g; if (Math.abs(z - RUNWAY.z) < RUNWAY.w && x > RUNWAY.x0 && x < RUNWAY.x1) g.voos.clear(); for (const l of this.lots) { if (Math.hypot(l.v.x - x, l.v.z - z) > r) continue; l.t = Math.max(l.t, g.time + 45); const a = l.a; if (a && a !== g.player.auto && between(a.v.b.p, { x, y: 0, z }) < r) { l.a = null; g.scrap(a); } } }
  reset() { for (const l of this.lots) { if (l.a && !l.a.gone && l.a !== this.g.player.auto) this.g.scrap(l.a); l.a = null; l.t = 0; } this.first = true; }
}
