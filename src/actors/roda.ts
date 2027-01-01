// Conversation circles: people who talk stand face to face, one speaks while the others listen, and nobody waves their hands about alone.
import { wrapPi } from '../core/math.ts';
import type { Game } from '../game/game.ts';
import { between } from './legs.ts';
import { PAPO, type Loop } from './motion.ts';
import type { Person } from './person.ts';
import type { Vec } from '../physics/world.ts';

/** People within reach of each other's voice, whose turn it is, and seconds left of it (a pause when nobody speaks). */
interface Roda { g: Person[]; quem: number; t: number; pausa: boolean }
const V: Vec = { x: 0, y: 0, z: 0 }, PERTO = 2.3;
/** How somebody stands while listening: with loose arms, arms crossed, hands on the hips. Everybody has a habit. */
const JEITO: Loop[] = ['ouve', 'ouve', 'bracos', 'ouve', 'cintura', 'ouve', 'bracos'];

export class Rodas {
  g: Game; rodas: Roda[] = []; private t = 0;
  constructor(g: Game) { this.g = g; }
  /** Is this person in the middle of a conversation? */
  com(p: Person): Roda | null { return this.rodas.find((r) => r.g.includes(p)) ?? null; }
  update(dt: number) {
    if ((this.t -= dt) <= 0) { this.t = 0.5; this.forma(); }
    for (const r of this.rodas) {
      if (r.g.some((p) => p.an.fala > 0)) { /* somebody has real words to say */ r.quem = r.g.findIndex((p) => p.an.fala > 0); r.pausa = false; r.t = 0.5; } else if ((r.t -= dt) < 0) this.passa(r);
      r.g.forEach((p, i) => {
        const fala = !r.pausa && i === r.quem;
        const q = fala || r.quem === i ? r.g[(i + 1) % r.g.length] : r.g[r.quem];
        p.an.vez = fala ? 2 : 1;
        p.an.escuta = !fala && !r.pausa ? q.an.emocao : null;
        if (p.tag !== 'civil') return; // Story actors have authored poses.
        if (fala && p.dist < 14 && p.an.fala <= 0 && r.t > .4) p.murmura = .15;
        if (between(p.p, this.g.player.pos) < 1.7) { p.an.loop = fala ? 'conversa' : 'ouve'; return; }
        p.an.loop = fala ? 'conversa' : JEITO[p.n % JEITO.length]; p.watch(q.eyePos(V)); const y = Math.atan2(q.p.x - p.p.x, q.p.z - p.p.z); if (Math.abs(wrapPi(y - p.yaw)) > 0.5) p.face(y, dt, 2.2);
      });
    }
  }
  /** The next one speaks, or everybody is silent for a moment. */
  private passa(r: Roda) { const g = this.g; if (!r.pausa && g.rnd() < 0.3) { r.pausa = true; r.t = 0.8 + g.rnd() * 1.8; return; } r.pausa = false; r.quem = (r.quem + 1 + (r.g.length > 2 && g.rnd() < 0.5 ? 1 : 0)) % r.g.length; r.t = 2.6 + g.rnd() * 5.5; }
  /** Finds out who talks to whom. Whoever has nobody just waits. */
  private forma() {
    const L = this.g.people.filter((p) => !p.gone && !p.dead && !p.down && !p.auto && !p.hidden && p.dist < 90 && (PAPO.has(p.an.loop) || (p.an.vez > 0 && JEITO.includes(p.an.loop)))), seen = new Set<Person>(), R: Roda[] = [];
    for (const p of L) { if (seen.has(p)) continue; const g = [p]; seen.add(p); for (let i = 0; i < g.length && g.length < 5; i++) for (const q of L) if (!seen.has(q) && between(q.p, g[i].p) < PERTO && Math.abs(q.p.y - g[i].p.y) < 0.8) { seen.add(q); g.push(q); } if (g.length < 2) { p.an.vez = 0; continue; } const old = this.rodas.find((r) => r.g.includes(p)); R.push(old && old.g.length === g.length && old.g.every((q) => g.includes(q)) ? old : { g, quem: (this.g.rnd() * g.length) | 0, t: 1 + this.g.rnd() * 4, pausa: false }); }
    for (const r of this.rodas) for (const p of r.g) if (!R.some((q) => q.g.includes(p))) { p.an.vez = 0; p.an.escuta = null; } this.rodas = R;
  }
}
