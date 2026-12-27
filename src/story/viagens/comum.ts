// What the trips to the other cities share: somebody who waits, a talk that films itself, a page of the captain's logbook, and the men of the Escudo on the way.
import type { Txt } from '../../core/i18n.ts';
import { tr } from '../../core/i18n.ts';
import type { Auto } from '../../actors/auto.ts';
import type { Fighter } from '../../actors/fighter.ts';
import type { Outfit } from '../../gfx/crowd.ts';
import type { Gun } from '../../game/weapons.ts';
import type { Loop } from '../../actors/motion.ts';
import { PREFABS } from '../../world/layout.ts';
import { Hunt, V, around, gunner, head, rel, street, type HuntOpts, type P2 } from '../kit.ts';
import type { Flow, Line, Mark, Run } from '../run.ts';

/** The friends of the captain: who lends the body, and what they wear (skin, hair, top, trousers, shoes). */
export const AMIGOS: Record<string, { id: string; outfit?: Outfit }> = {
  tiao: { id: 'p_old', outfit: { 10: 0xa06c48, 11: 0xd2cfc9, 12: 0x6b7a4a, 13: 0x4a4238, 14: 0x2a1d16 } }, lourdes: { id: 'p_lady', outfit: { 10: 0xd6a581, 11: 0x8f8b86, 12: 0x3c5a8c, 13: 0x2d3340, 14: 0x1d1917 } }, tati: { id: 'p_crop', outfit: { 10: 0x744a31, 11: 0x14100e, 12: 0xe8297b, 13: 0x2a2a2d, 14: 0xf0eee9 } },
  mundica: { id: 'p_dress', outfit: { 10: 0x7d4c31, 11: 0xd9d5cc, 12: 0xf4f1ea, 13: 0xf4f1ea, 14: 0x8a5a3a } },
  chico: { id: 'p_shirt', outfit: { 10: 0x9c6a45, 11: 0x7d766c, 12: 0x8a3a26, 13: 0x5b4a32, 14: 0x3a2416 } },
  socorro: { id: 'p_dress', outfit: { 10: 0x9a6442, 11: 0x4a4440, 12: 0xd9532c, 13: 0xd9532c, 14: 0x6b4a2e } },
  didi: { id: 'p_florida', outfit: { 10: 0x4a2e1f, 11: 0xe6e3dc, 12: 0xf4f1ea, 13: 0xe9e2cf, 14: 0x6b4a2e } }, raimunda: { id: 'p_blouse', outfit: { 10: 0x8a5a3b, 11: 0x9b958d, 12: 0x3f5a4a, 13: 0x2d3340, 14: 0x3a2c22 } }, otto: { id: 'p_office', outfit: { 10: 0xe9c6a8, 11: 0xb9b6b0, 12: 0xcfdde8, 13: 0x33363c, 14: 0x1d1917 } },
};
export interface Lugar { x: number; y: number; z: number; r: number; /** what the first shot shows behind the two who talk */ fundo?: P2 }
/** Before the front of a building, `fora` metres out and `lado` to its left, looking along the wall: the front is what one sees behind. */
export function fachada(m: Run, n: string, x: number, z: number, fora: number, lado = 0, vira = 1): Lugar { const g = m.g, L = g.lay, i = L.inst.filter((q) => q.n === n).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0], [a, b] = L.local(i, lado, PREFABS[n].d / 2 + fora); return { x: a, y: g.phys.floor(a, b, i.y + 2.4), z: b, r: i.r + vira * Math.PI / 2, fundo: [i.x, i.z] }; }
/** A place beside another: metres to its left, metres ahead, and which way it looks. */
export const perto = (m: Run, s: { x: number; z: number; r: number; y?: number }, left: number, fwd: number, r = s.r): Lugar => { const [x, z] = rel(s, left, fwd); return { x, y: m.g.phys.floor(x, z, (s.y ?? m.g.lay.ground(x, z)) + 1.7), z, r }; };
/** Somebody fits in there. */
const cabe = (m: Run, x: number, z: number, y: number, h: number) => { const f = m.g.phys.floor(x, z, y + 1.5); return Math.abs(f - y) < h && m.g.player.walker.fits(x, f + 0.04, z) && !m.g.sea.isWater(x, z); };
/** The closest spot around a point where one can stand. */
export function livre(m: Run, x: number, z: number, y: number, de = 0, ate = 9, h = 1.1): P2 { for (let r = de; r <= ate; r += 0.8) for (let a = 0; a < 6.28; a += r < 1 ? 7 : 0.5) { const [i, j] = around(x, z, r, a); if (cabe(m, i, j, y, h)) return [i, j]; } return [x, z]; }

/** A talk before the camera, which goes to whoever speaks. The first shot shows both. */
let FUNDO: P2 | undefined;
export const fundo = (p?: P2) => { FUNDO = p; };
/** Moves one of the couple, whoever is being played. */
export function poe(m: Run, quem: 'teo' | 'nando', [x, z]: P2, y: number, r: number): void { const g = m.g, p = m.who(quem), Y = g.phys.floor(x, z, y + 1.6) + 0.02; if (p === m.me) g.player.warp(x, Y, z, r); else if (p && p === g.par?.p) g.par.beside(x, Y, z, r); }
export function* conversa(m: Run, com: string, ...L: Line[]): Flow {
  m.face(com, 'teo'); m.face('teo', com); let antes = '', n = 0, s0 = 1; { const p = m.who('teo'), q = m.who(com); if (FUNDO && p && q) s0 = (FUNDO[0] - p.p.x) * (q.p.z - p.p.z) - (FUNDO[1] - p.p.z) * (q.p.x - p.p.x) > 0 ? -1 : 1; } for (const l of L) {
    const q = l[0], s = n % 2 ? 1 : -1; if (!n) m.two('teo', com, s0, 2.6, 9, 40); else if (q !== antes && m.who(q)) { if (q === com) { if (n % 3 === 1) m.over('teo', com, s); else m.close(com, s, 1.2); } else if (q === 'teo' && n % 3 === 2) m.over(com, 'teo', -s); else m.close(q, s, 1.15); }
    antes = q; n++; yield* m.say(l);
  }
}
/** One of the friends, at a place. */
export const amigo = (m: Run, quem: string, at: { x: number; z: number; r: number; y?: number }, loop: Loop = '') => { const c = m.actor(quem, at.x, at.z, at.r, { ...AMIGOS[quem], y: at.y, loop }); c.eyes = m.me; return c; };
/** A friend rides along. */
export const junto = (m: Run, quem: string, a: Auto, seat = 1) => { const b = a.v.b.p, c = m.cast.get(quem) ?? amigo(m, quem, { x: b.x, y: b.y, z: b.z, r: 0 }); m.aboard(quem, a, seat); return c; };
/** Somebody waits at a place; the couple walks up and the talk begins. */
export function* encontro(m: Run, quem: string, at: Lugar, texto: Txt, L: Line[], o: { loop?: Loop; raio?: number; depois?: () => Flow } = {}): Flow {
  const c = amigo(m, quem, at, o.loop ?? 'cintura'); c.eyes = m.me; yield* m.reach(V(at.x, at.y, at.z), o.raio ?? 3.4, texto, { foot: true, kind: 'pessoa', beam: true });
  yield* m.scene(function* () { const [x, z] = livre(m, ...rel(at, 0, 1.75), at.y); c.loop = ''; m.put(x, z, head(x, z, at.x, at.z), at.y); yield 0.35; FUNDO = at.fundo; yield* conversa(m, quem, ...L); FUNDO = undefined; if (o.depois) yield* o.depois(); });
}
/** One of the nine pages torn from the logbook, in the captain's hand. Inside a scene. */
export function* pagina(m: Run, n: number, t: Txt): Flow { const g = m.g; g.audio?.ui('papel'); g.hud?.pagina(n, tr(t)); yield 2.4 + tr(t).length * 0.052; g.hud?.pagina(0, ''); yield 0.4; }

/** Men of the Escudo around a point, on ground where they can stand. */
export function capangas(m: Run, x: number, z: number, y: number, n: number, gun: Gun, o: { raio?: number; de?: number; hp?: number; squad?: string; parados?: boolean } = {}): Fighter[] {
  const L: Fighter[] = []; for (let i = 0; i < n; i++) { const [a, b] = around(x, z, (o.raio ?? 9) * (0.85 + 0.15 * (i % 3)), (o.de ?? 0) + (i - (n - 1) / 2) * 0.55), [px, pz] = livre(m, a, b, y, 0, 9, 0.6); const f = m.foe(px, pz, head(px, pz, x, z), gun, { y, hp: o.hp ?? 78, squad: o.squad ?? 'escudo' }); if (o.parados) f.mind = 'parado'; L.push(f); } return L;
}
/** They come at the couple. */
export const ataca = (m: Run, L: Fighter[]) => { for (const f of L) { f.mind = 'posto'; f.engage(m.me); } };
/** Room for a car on this stretch of street, and nothing in the way of driving off. */
function vazia(m: Run, k: { x: number; y: number; z: number; r: number }): boolean {
  const g = m.g, s = Math.sin(k.r), c = Math.cos(k.r); for (const a of [-3, -1.2, 0.6, 2.4, 4.4, 6.6, 9]) for (const b of [-1.05, 0, 1.05]) { const x = k.x + s * a + c * b, z = k.z + c * a - s * b, y = g.lay.ground(x, z); if (Math.abs(g.phys.floor(x, z, Math.max(y, k.y + (y > k.y - 6 ? y - k.y : 0)) + 2.1) - y) > 0.34) return false; }
  return ![...g.autos].some((q) => !q.gone && Math.hypot(q.v.b.p.x - k.x - s * 2, q.v.b.p.z - k.z - c * 2) < 5.5);
}
/** A vehicle that waits at the kerb nearest to a point, where there is room to drive off. */
export function espera(m: Run, key: string, id: string, x: number, z: number, to: P2, o: { c1?: number; c2?: number; kit?: string; box?: boolean; must?: Txt | false; right?: number } = {}): Auto { let k = street(m, x, z, to, o.right ?? 1.9); if (!m.cars.get(key) && !vazia(m, k)) { const q = k; for (const d of [4, -4, 8, -8, 12, -12, 16, -16, 21, -21, 27, -27, 34, -34]) { const n = street(m, q.x + Math.sin(q.r) * d, q.z + Math.cos(q.r) * d, to, o.right ?? 1.9); if (vazia(m, n)) { k = n; break; } } } return m.car(key, id, k.x, k.z, k.r, { y: k.y + 0.2, c1: o.c1, c2: o.c2, kit: o.kit, box: o.box, must: o.must }); }
/** During a chase: whoever falls off or gets out sees where their vehicle is. */
export function perdeu(m: Run, k: Auto): void { let mk: Mark | null = null; m.each(() => { const a = m.g.player.auto; if (a || m.film) { if (mk) { m.unmark(mk); mk = null; } } else if (!mk && !m.g.player.enter) mk = m.mark(() => k.v.b.p, 'carro', 2, false); }); }
/** Cars of the Escudo behind them while the stage lasts; whoever sits beside the driver shoots back. */
export function caca(m: Run, o: Partial<HuntOpts> & { n: number }, amigo?: string): Hunt { const H = new Hunt(m, { id: ['jangada', 'boiadeiro'], every: 9, gun: 'pistola', aim: 1.3, delay: 4, c1: 0x1b2026, c2: 0xb23a2e, ...o }), p = amigo ? m.who(amigo) : null; if (p) gunner(m, p, H, 'pistola'); return H; }
