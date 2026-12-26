// The other half of the couple: walks along, gets into the car, shoots back, catches up after a flight and trades places with the player at any time.
import type { Txt } from '../core/i18n.ts';
import type { Auto } from '../actors/auto.ts';
import { Boarding, exitAt, pierAt, room, standAt, wayIn } from '../actors/embarque.ts';
import { Fighter, Squad } from '../actors/fighter.ts';
import { between } from '../actors/legs.ts';
import type { Person } from '../actors/person.ts';
import { Actor } from '../story/run.ts';
import type { Vec } from '../physics/world.ts';
import type { Game } from './game.ts';

export type Hero = 'teo' | 'nando';
export const other = (h: Hero): Hero => (h === 'teo' ? 'nando' : 'teo');
export const HERO: Record<Hero, { name: Txt; full: string }> = { teo: { name: ['Téo', 'Téo', 'Téo'], full: 'Teodora Amaral' }, nando: { name: ['Nando', 'Nando', 'Nando'], full: 'Fernando Siqueira' } };
const T: Vec = { x: 0, y: 0, z: 0 };

export class Par {
  g: Game; p!: Person; f!: Fighter; actor!: Actor; /** something to look at while waiting */ eyes: Vec | null = null; /** asked to stay where they are */ stay = false; /** out of sight until there is room again */ away = false; /** a place to stand for the moment, such as the corner of a lift */ posto: { x: number; z: number; yaw: number } | null = null; private B: Boarding | null = null; private t = 0; private outT = 0; private backT = 0;
  constructor(g: Game, id: Hero, x: number, y: number, z: number, yaw: number) { this.g = g; this.take(g.person(id, x, y, z, yaw, {}, 'aliado')); }
  get id(): Hero { return this.p.id as Hero; }
  /** From now on this person is the companion. */
  private take(p: Person) {
    const g = this.g, i = this.f ? g.fighters.indexOf(this.f) : -1; if (i >= 0) g.fighters.splice(i, 1); this.p = p; p.name = p.id; p.invincible = true; p.dead = false; p.onHurt = null; this.f = new Fighter(g, p, 'pistola', 'aliado', new Squad()); this.f.mind = 'segue'; this.f.quiet = true; this.f.lead = g.player?.me ?? null; g.fighters.push(this.f); this.actor = new Actor(g, p); this.B = null; this.t = this.outT = 0; p.tag = 'aliado';
  }
  /** Leaves the city, for instance before another game is loaded. */
  remove() { const g = this.g, i = g.fighters.indexOf(this.f); if (g.par === this) g.par = null; if (i >= 0) g.fighters.splice(i, 1); g.dismiss(this.p); }
  /** Together in one vehicle? */
  get aboard() { return !!this.p.auto && this.p.auto === this.g.player.auto; }

  tick(dt: number) {
    const g = this.g, P = g.player, me = P.me, p = this.p, f = this.f, film = !!g.dir?.run?.film; f.lead = me; f.off = film || this.away || !!this.B || !!p.auto; p.hp = Math.min(p.max, p.hp + dt * 5); p.armor = 0; if (p.gone || p === me) return;
    if (g.voo.leva(p)) { f.off = true; return; } if (this.B) { this.climb(dt); return; } if (this.away) { this.arrive(dt); return; } if (film) { this.actor.tick(dt); return; }
    const a = P.auto ?? (P.enter && P.enter.stage < 2 ? P.enter.a : null); if (p.auto) { if (p.auto === a) this.outT = 0; else this.getOut(dt); return; }
    if (a && !this.stay && !p.down && p.riseT <= 0) { f.off = true; this.getIn(a, dt); return; } this.t = 0; if (this.posto && !p.down) { const L = this.actor.legs, q = this.posto; f.off = true; p.an.crouch = 0; if (L.toward(q.x, q.z, 2.2, dt, 0.14) < 0.22) { L.stop(); p.face(q.yaw, dt, 5); } L.step(dt); return; } p.an.crouch = !p.down && P.crouched && between(p.p, me.p) < 12 ? 1 : 0;
    // too far to walk, or on the other side of the water
    const d = between(p.p, me.p), h = Math.abs(p.p.y - me.p.y); if (!this.stay && !p.down && (d > 75 || (h > 7 && d < 40 && P.walker.mode === 'chao') || (f.legs.stuck > 4 && d > 12)) && !g.onScreen(p.p.x, p.p.y + 1, p.p.z)) this.hide();
    if (this.stay && !p.down) { f.mind = 'parado'; p.watch(this.eyes ?? (d < 9 ? me.headPos(T) : null)); } else f.mind = 'segue';
  }
  /** A free seat, the front one first; -1 = none. */
  seat(a: Auto): number { for (let i = 1; i < a.seats.length; i++) if (!a.who[i] || a.who[i] === this.p) return i; return -1; }
  /** Is on the way to the seat behind the rider: the bike waits a moment. */
  montando(a: Auto): boolean { return !this.stay && !this.away && a.kind === 'moto' && a.seats.length > 1 && !this.p.down && ((!!this.B && !this.B.out && this.B.a === a) || (!this.p.auto && !this.B && this.seat(a) > 0 && this.t < 1.6 && between(this.p.p, a.v.b.p) < 3.6)); }
  private getIn(a: Auto, dt: number) {
    const g = this.g, p = this.p, L = this.actor.legs, s = this.seat(a); this.t += dt; p.an.crouch = 0; p.an.loop = ''; p.an.aiming = false; p.an.hold = ''; p.item = ''; if (s < 0 || a.v.dead) { L.stop(); L.step(dt); if (between(p.p, a.v.b.p) > 45 && !g.onScreen(p.p.x, p.p.y + 1, p.p.z)) this.hide(); return; }
    const pier = pierAt(a, s); if (pier) Object.assign(T, pier); else a.door(s, T); const d = Math.hypot(T.x - p.p.x, T.z - p.p.z), sp = a.v.speedAbs, slow = sp < 2.6 && a.v.b.u.y > 0.8, kind = wayIn(a, s), gentle = !!kind && slow && room(a, s) > 0.5;
    if (this.t > 1.1 && (sp > 4 || d > 24 || this.t > 6.5)) { this.sit(a, s); return; } if (!g.player.auto && this.t < 0.5) { L.stop(); L.step(dt); return; }
    let x = T.x, z = T.z; if (gentle) { const q = standAt(a, s); a.at(q.x, 0, q.z, T); x = T.x; z = T.z; } else { const b = a.v.b.p, k = Math.hypot(x - b.x, z - b.z) || 1; x += ((x - b.x) / k) * 0.1; z += ((z - b.z) / k) * 0.1; }
    // round the car, never through it
    { const b = a.v.b, m = a.v.model, w = Math.min(m.W, 2.6) / 2 + 0.55, l = m.L / 2 + 0.55, dx = p.p.x - b.p.x, dz = p.p.z - b.p.z, lx = dx * b.l.x + dz * b.l.z, lz = dx * b.f.x + dz * b.f.z, gx = (x - b.p.x) * b.l.x + (z - b.p.z) * b.l.z, sd = Math.sign(gx) || 1; if (lx * sd < w * 0.55 && Math.abs(lz) < l + 0.6 && Math.abs(gx) > 0.3 && a.kind !== 'barco') { const e = lz < -l * 0.2 ? -1 : lz > l * 0.2 ? 1 : -1, round = Math.abs(lz) > l - 0.2, qx = round ? sd * w : lx < 0 ? -Math.max(w, -lx) : Math.max(w, lx), qz = e * (l + 0.1); x = b.p.x + b.l.x * qx + b.f.x * qz; z = b.p.z + b.l.z * qx + b.f.z * qz; } }
    const r = L.toward(x, z, d > 3.5 ? 5.2 : 3, dt, 0.16); L.step(dt); if (pier) Object.assign(T, pier); else a.door(s, T); if (Math.hypot(p.p.x - x, p.p.z - z) > 0.6 && r > 0.45 && d > 1) return; const near = Math.hypot(T.x - p.p.x, T.z - p.p.z); if (near > (a.kind === 'barco' || a.kind === 'aviao' ? 2.4 : 1.25)) return;
    if (gentle && !a.who[s] && a.kind === 'moto' && !a.who[0]) { L.stop(); L.step(dt); p.face(a.v.b.yaw(), dt, 6); } else if (gentle && !a.who[s]) { L.stop(); this.B = new Boarding(p, a, s, false, a.kind === 'moto' ? 1.5 : 1.12); } else if (slow || a.kind !== 'carro') { p.an.play('porta'); g.audio?.at('porta', p.p.x, p.p.y + 1, p.p.z, 0.5); this.sit(a, s); }
  }
  private sit(a: Auto, s: number) { const p = this.p; if (this.away) { this.away = false; p.show(true); } a.board(p, s); p.an.ease(a.kind === 'carro' ? 0 : 0.3); p.watch(null); this.t = 0; this.outT = 0; }
  private climb(dt: number) {
    const B = this.B!, p = this.p, a = B.a, P = this.g.player;
    if (p.down || p.auto || a.gone || a.v.dead || p.boarding !== B || B.stalled) {
      this.B = null; p.boarding = null; p.an.into = null;
      if (!p.down && !p.auto) this.spill(a, B.seat);
      return;
    }
    if (!B.out && P.auto !== a && !(P.enter?.a === a && P.enter.stage < 2)) B.reverse();
    B.tick(dt);
    if (!B.done && !(B.clear && between(p.p, P.pos) > 5)) return;
    this.B = null;
    if (!B.out && !a.who[B.seat]) { B.end(); a.board(p, B.seat); p.an.ease(0.25); return; }
    const pose = B.end(), e = exitAt(a, B.seat, B.out ? pose : undefined), h = pose.yaw / 2;
    p.an.r.rebase(e.x, e.y + 0.02, e.z, [0, Math.sin(h), 0, Math.cos(h)]);
    p.place(e.x, e.y + 0.02, e.z, pose.yaw); p.an.body = 'pe'; p.an.ease(0.3);
  }
  private getOut(dt: number) {
    const g = this.g, p = this.p, a = p.auto!, s = p.seat, b = a.v.b; this.outT += dt; if (a.gone || a.v.dead) { this.spill(a); return; } if ((a.kind === 'aviao' || a.kind === 'heli') && b.p.y - g.phys.floor(b.p.x, b.p.z, b.p.y) > 6) { if (g.player.walker.mode !== 'chao' && this.outT > 0.35 && g.voo.juntos(60)) return; if (this.outT > 1.2) this.hide(); return; }
    if (this.outT < 0.45 || (a.v.speedAbs > 2.4 && this.outT < 9)) return; if (wayIn(a, s) && b.u.y > 0.8 && a.v.speedAbs < 2.4 && room(a, s) > 0.55 && !g.sea.isWater(b.p.x, b.p.z)) { a.empty(p); this.B = new Boarding(p, a, s, true, 1.35); } else this.spill(a);
  }
  /** Lets go of the person, who is somebody else's business from now on. */
  drop() { const g = this.g, i = g.fighters.indexOf(this.f); if (i >= 0) g.fighters.splice(i, 1); }
  /** Out at once, beside the door. */
  private spill(a: Auto, seat = this.p.seat) {
    const p = this.p, e = exitAt(a, seat);
    a.empty(p);
    if (this.g.sea.isWater(e.x, e.z) && a.kind !== 'barco') { this.hide(); return; }
    p.place(e.x, e.y + 0.02, e.z, p.yaw); p.an.body = 'pe'; p.an.ease(0.3);
  }
  /** Somebody from the story needs this seat: take another one, or meet again later. */
  yield(a: Auto, seat: number) { const p = this.p; if (a.who[seat] !== p) return; a.empty(p); for (let i = 1; i < a.seats.length; i++) if (i !== seat && !a.who[i]) { a.board(p, i); p.an.ease(0.2); return; } this.hide(); }
  /** Gives up whatever they were doing with a door. */
  solta() { if (this.B) { this.B.end(); this.B = null; } this.posto = null; }
  /** Back in sight, wherever the caller puts them next. */
  volta() { this.away = false; this.backT = 0; this.p.show(true); }
  hide() { const p = this.p; if (p.auto) p.auto.empty(p); if (this.B) { this.B.end(); this.B = null; } p.rag?.remove(); p.rag = null; p.frozen = false; p.riseT = 0; p.an.body = 'pe'; p.show(false); this.away = true; this.backT = 0; }
  /** Turns up again behind the player, or in the next seat. */
  private arrive(dt: number) {
    const g = this.g, P = g.player, a = P.auto; this.backT += dt; if (this.stay) this.stay = false; if (a) { const s = this.seat(a); if (s >= 0 && this.backT > 2.5 && a.kind !== 'aviao' && a.kind !== 'heli' && !a.v.dead) this.sit(a, s); return; } if (P.walker.mode !== 'chao' || P.me.down || this.backT < 1.2) return;
    for (let i = 0; i < 7; i++) { const w = g.cam.yaw + Math.PI + (g.rnd() - 0.5) * 2, r = 4 + g.rnd() * 7, x = P.x + Math.sin(w) * r, z = P.z + Math.cos(w) * r, y = g.phys.floor(x, z, P.y + 1.4); if (Math.abs(y - P.y) > 1.2 || g.sea.isWater(x, z) || g.onScreen(x, y + 1, z) || !P.walker.fits(x, y + 0.02, z) || g.phys.ray(P.x, P.y + 1, P.z, (x - P.x) / r, 0, (z - P.z) / r, r)) continue; this.beside(x, y, z, w + Math.PI); return; } if (this.backT > 6) { const y = g.phys.floor(P.x, P.z, P.y + 1); this.beside(P.x - Math.sin(P.me.yaw) * 1.2, y, P.z - Math.cos(P.me.yaw) * 1.2, P.me.yaw); }
  }
  /** Stands somewhere at once. */
  beside(x: number, y: number, z: number, yaw: number) { const p = this.p; if (p.auto) p.auto.empty(p); if (this.B) { this.B.end(); this.B = null; } p.rag?.remove(); p.rag = null; p.frozen = false; p.riseT = 0; p.an.body = 'pe'; p.an.act = ''; p.an.loop = ''; p.place(x, y + 0.02, z, yaw); this.away = false; p.show(true); p.an.ease(0); this.f.legs.stuck = 0; }
  /** Next to the player, on level ground if there is any. */
  join() { const g = this.g, P = g.player, y0 = P.me.yaw; for (const [s, b] of [[1.15, -0.25], [-1.15, -0.25], [0.9, -1.1], [-0.9, -1.1], [0, -1.4], [1.8, 0.4], [-1.8, 0.4]]) { const x = P.x + Math.cos(y0) * s + Math.sin(y0) * b, z = P.z - Math.sin(y0) * s + Math.cos(y0) * b, y = g.phys.floor(x, z, P.y + 1.2), l = Math.hypot(s, b); if (Math.abs(y - P.y) > 0.45 || g.sea.isWater(x, z) || !P.walker.fits(x, y + 0.02, z) || g.phys.ray(P.x, P.y + 0.9, P.z, (x - P.x) / l, 0, (z - P.z) / l, l + 0.25)) continue; this.beside(x, y, z, y0); return; } this.beside(P.x, P.y, P.z, y0); }

  /** May they trade places right now? */
  get ready(): boolean { const g = this.g, P = g.player, p = this.p; return !g.dir?.run?.film && !g.dir?.ending && P.control && !P.locked && !P.me.dead && !P.me.down && !p.down && !P.enter && !this.B && !this.away && !g.cam.free && !P.load && (P.auto ? this.aboard : !p.auto && (P.walker.mode === 'chao' || P.walker.mode === 'agua')); }
  /** The player goes on as the other one. */
  swap(): boolean {
    if (!this.ready) return false; const g = this.g, P = g.player, a = P.me, b = this.p, car = P.auto; g.cam.glide(car ? 0.35 : 0.85); if (car) { const s = a.seat, q = b.seat; car.empty(a); car.empty(b); car.board(b, s); car.board(a, q); } P.adopt(b); this.stay = false; this.take(a); if (car) a.an.ease(0.2); g.hud?.hero(b.id as Hero); g.audio?.ui('troca'); if (!car) g.cam.snapYaw(b.yaw); return true;
  }
  /** Come along, or wait here. */
  call() { if (this.away || this.p.auto) return; this.stay = !this.stay; this.g.hud?.toastPar(this.stay); }
}
