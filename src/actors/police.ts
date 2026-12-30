// The law. Nobody is psychic: a crime counts once an officer sees it or a witness finishes a phone call, and officers look for a description, not for "the player".
import { clamp, sat } from '../core/math.ts';
import { GUNS, type Gun } from '../game/weapons.ts';
import type { Crime, Game } from '../game/game.ts';
import { LAYER, mask, type Vec } from '../physics/world.ts';
import type { Auto } from './auto.ts';
import { Driver, HeliPilot } from './driver.ts';
import { Fighter, Squad } from './fighter.ts';
import { between } from './legs.ts';
import { outfit } from './looks.ts';
import type { Person } from './person.ts';

const POINTS: Record<Crime, number> = { velocidade: 0.3, batida: 0.7, vandalismo: 0.6, ameaca: 0.7, agressao: 1, roubo: 1.3, tiro: 1.6, atropelamento: 2, morte: 3.5, explosao: 4, policial: 4.5, invasao: 2 }, LOUD = new Set<Crime>(['tiro', 'explosao']), STEP = [0.6, 3, 7.5, 15, 28];
interface Call { who: Person; t: number; k: Crime; pts: number; x: number; z: number; look: string; auto: Auto | null }
interface Unit { a: Auto; cops: Person[]; out: boolean; t: number }
export class Police {
  g: Game; points = 0; level = 0; calls: Call[] = []; units: Unit[] = []; squad = new Squad(); /** description being looked for */ look = ''; ride: Auto | null = null; seen = false; seenT = 99; search = 0; last: Vec = { x: 0, y: 0, z: 0 }; heli: { a: Auto; pilot: HeliPilot; gunner: Person | null; t: number } | null = null; enabled = true; /** missions may cap the response */ max = 5; onBusted: (() => void) | null = null; busted = false; private mute = new Map<Crime, number>(); private t = 0; private sendT = 0; private blockT = 20; private foot: Fighter[] = []; private known = 0; private leaveT = 0;
  constructor(g: Game) { this.g = g; this.squad.lethal = false; }
  /** What a bystander could describe: clothes on foot, the vehicle otherwise. */
  private desc() { const m = this.g.player.me, o = m.outfit; return `${m.camisa}/${m.pecas.join('+')}/${o[12] ?? 0}/${o[13] ?? 0}/${o[15] ?? 0}`; }
  get cooling() { return this.level > 0 && !this.seen ? sat(1 - this.seenT / this.calm) : 1; }
  private get calm() { return 11 + this.level * 7; }
  matches(): boolean { const P = this.g.player; return P.auto ? P.auto === this.ride || (this.ride === null && this.desc() === this.look && P.auto.stolen) : this.desc() === this.look; }

  report(k: Crime, x: number, z: number) {
    const g = this.g; if (!this.enabled) return; if ((this.mute.get(k) ?? -9) > g.time) return; const pts = POINTS[k], me = g.player.me, loud = LOUD.has(k); let cop = false; const seen: Person[] = []; for (const p of g.people) {
      if (p === me || p.dead || p.down || p.hidden || p.tag === 'aliado') continue; const d = Math.hypot(p.p.x - x, p.p.z - z), law = p.tag === 'policia', reach = loud ? 78 : law ? 48 : 27; if (d > reach || p.tag === 'inimigo') continue; if (!loud || d > 40) { if (!g.sees(p.p, me.p)) continue; } if (law) { cop = true; break; } if (p.tag === 'civil' && !p.auto) seen.push(p); else if (p.tag === 'civil' && p.auto && p.auto.role === 'transito' && g.rnd() < 0.5) seen.push(p);
    }
    this.mute.set(k, g.time + (k === 'policial' || k === 'morte' ? 0.6 : k === 'ameaca' ? 6 : 2.2)); if (cop) { this.confirm(k, pts, x, z, this.desc(), g.player.auto); return; } if (!seen.length) return; seen.sort((a, b) => between(a.p, me.p) - between(b.p, me.p)); const n = pts >= 3 ? 3 : pts >= 1.5 ? 2 : 1; let c = 0; for (const w of seen) { if (c >= n) break; if (this.calls.some((q) => q.who === w)) continue; this.calls.push({ who: w, t: 4.2 + g.rnd() * 3 + (this.level ? -1.5 : 0), k, pts, x, z, look: this.desc(), auto: g.player.auto }); g.peds?.phone(w, 9); c++; }
  }
  private confirm(k: Crime, pts: number, x: number, z: number, look: string, auto: Auto | null) {
    const g = this.g; if (!this.enabled) return; if (g.set.level === 'historia') pts *= 0.7; this.points = Math.min(40, this.points + pts * (this.level >= 3 && pts < 2 ? 0.35 : 1)); const was = this.level; this.rank(); if (this.level > was) { g.audio?.ui('sirene'); g.hud?.wanted(this.level); } this.look = look; this.ride = auto; this.last = { x, y: g.player.y, z }; this.squad.last = { ...this.last }; this.squad.seen = g.time; this.seenT = 0; this.search = 0; if (k === 'tiro' || k === 'morte' || k === 'policial' || k === 'explosao') this.squad.lethal = this.level >= 2; this.known = g.time; g.dir?.wanted?.(this.level);
  }
  private rank() { let l = 0; for (let i = 0; i < 5; i++) if (this.points >= STEP[i]) l = i + 1; this.level = Math.min(l, this.max); if (this.level >= 3) this.squad.lethal = true; }
  /** Sets the level directly (missions). */
  force(l: number) { this.points = l ? STEP[l - 1] + 0.3 : 0; this.rank(); this.look = this.desc(); this.ride = this.g.player.auto; this.last = { ...this.g.player.pos }; this.squad.last = { ...this.last }; this.squad.seen = this.g.time; this.seenT = 0; this.g.hud?.wanted(this.level); }
  clear(all = false) { this.points = 0; this.level = 0; this.calls.length = 0; this.squad.lethal = false; this.squad.alarm = false; this.leaveT = 14; this.seen = false; this.g.hud?.wanted(0); for (const f of this.foot) { f.mind = 'posto'; f.target = null; f.post = { ...f.p.p }; f.arrest = true; f.aware = 0; } if (all) this.wipe(); }
  private wipe() { const g = this.g; for (const u of [...this.units]) this.dismiss(u); for (const f of this.foot) g.dismiss(f.p); this.foot.length = 0; if (this.heli) { g.scrap(this.heli.a); this.heli = null; } }
  private dismiss(u: Unit) { const g = this.g; const i = this.units.indexOf(u); if (i >= 0) this.units.splice(i, 1); for (const c of u.cops) if (!c.gone) { this.foot = this.foot.filter((f) => f.p !== c); g.dismiss(c); } if (u.a !== g.player.auto && u.a !== g.player.lastAuto) g.scrap(u.a); }

  update(dt: number) {
    const g = this.g, P = g.player, me = P.me; for (let i = this.calls.length - 1; i >= 0; i--) { const c = this.calls[i], w = c.who; if (w.gone || w.dead || w.down || (g.peds?.scaredBy(w) ?? false)) { this.calls.splice(i, 1); continue; } if ((c.t -= dt) <= 0) { this.calls.splice(i, 1); this.confirm(c.k, c.pts, c.x, c.z, c.look, c.auto); } }
    // who can see the suspect right now
    if ((this.t -= dt) <= 0) {
      this.t = 0.25; let see = false; if (this.level && !me.dead) { const fit = this.matches(), hot = P.aiming || (!P.auto && GUNS[P.gun].pellets > 0 && P.guns.size > 1 && P.me.an.hold !== ''); for (const f of this.foot) { if (f.p.dead || f.p.down || f.p.gone) continue; const d = between(f.p.p, me.p), r = fit || hot ? 62 : 9; if (d < r && g.sees(f.p.p, me.p)) { see = true; break; } } if (!see) for (const u of this.units) { if (u.out || u.a.gone || u.a.v.dead) continue; const d = between(u.a.v.b.p, me.p), r = fit ? 75 : 10; if (d < r && g.sees(u.a.v.b.p, me.p)) { see = true; break; } } if (!see && this.heli && !this.heli.a.gone && !this.heli.a.v.dead && fit) { const h = this.heli.a.v.b.p, dx = me.p.x - h.x, dy = me.p.y + 1 - h.y, dz = me.p.z - h.z, l = Math.hypot(dx, dy, dz); if (l < 130 && !g.phys.ray(h.x, h.y - 1.2, h.z, dx / l, dy / l, dz / l, l - 2, mask(0xffff, LAYER.world))) see = true; } if (see) { this.look = this.desc(); this.ride = P.auto; } }
      this.seen = see; if (see) { this.last = { ...me.p }; this.seenT = 0; this.search = 0; Object.assign(this.squad.last, me.p); this.squad.seen = g.time; }
    }
    if (this.level) { if (!this.seen) { this.seenT += dt * (this.matches() ? 1 : 2); this.search = Math.min(150 + this.level * 30, 45 + this.seenT * 4.5); const far = between(this.last, me.p) > this.search; if (this.seenT > this.calm * (far ? 0.7 : 1.25) && !me.dead) { this.clear(); g.audio?.ui('livre'); g.hud?.wanted(0); } } this.dispatch(dt); } else if (this.units.length || this.foot.length) this.leave(dt);
    this.crews(dt); this.foot = this.foot.filter((f) => !f.p.gone && !(f.p.dead && f.p.downT > 40 && !g.onScreen(f.p.p.x, f.p.p.y, f.p.p.z))); this.air(dt); this.beat(dt); void clamp;
  }
  // ---- units
  private dispatch(dt: number) {
    const g = this.g, L = this.level, want = [0, 1, 2, 3, 4, 5][L], live = this.units.filter((u) => !u.a.v.dead && u.cops.some((c) => !c.dead)).length; for (const u of [...this.units]) { const d = between(u.a.v.b.p, g.player.pos); if (d > 330 || (u.a.v.dead && d > 90) || (u.cops.every((c) => c.dead || c.gone) && d > 80 && !g.onScreen(u.a.v.b.p.x, u.a.v.b.p.y, u.a.v.b.p.z))) this.dismiss(u); }
    this.sendT -= dt; if (live < want && this.sendT < 0 && g.time - this.known > 2) { this.sendT = Math.max(2.2, 8 - L * 1.2); this.send(); } this.blockT -= dt; const v = g.player.auto?.v; if (L >= 3 && v && v.speedAbs > 16 && this.blockT < 0 && this.seen) { this.blockT = 26; this.block(); }
    if (L >= 4 && !this.heli) this.lift(); if (this.heli && L < 3) this.heli.t = Math.min(this.heli.t, 8);
  }
  private armsFor(l: number, i: number): Gun { return l <= 2 ? 'pistola' : l === 3 ? (i % 2 ? 'smg' : 'pistola') : l === 4 ? (i % 2 ? 'smg' : 'escopeta') : i % 2 ? 'fuzil' : 'smg'; }
  cop(x: number, y: number, z: number, yaw: number, gun: Gun = 'pistola'): Fighter { const g = this.g, id = g.rnd() < 0.5 ? 'cop_m' : 'cop_f', o = outfit(id, g.rnd), p = g.person(id, x, y, z, yaw, { 10: o[10], 11: o[11] }, 'policia'), f = new Fighter(g, p, gun, 'policia', this.squad); f.arrest = true; f.view = 34; p.hp = p.max = g.set.level === 'dificil' ? 120 : 90; p.armor = this.level >= 4 ? 45 : 0; return f; }
  private send(o?: { x: number; y: number; z: number; r: number }): Unit | null {
    const g = this.g, P = g.player.pos; let s = o ?? null, lane = -1, at = 0; if (!s) { const T = g.traffic!; const L: { lane: number; s: number; x: number; y: number; z: number }[] = []; T.pts.near(this.last.x, this.last.z, 215, (q) => { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d > 105 && (d > 170 || g.unseen(q.x, q.y + 1, q.z, 4)) && q.cls !== 'terra') L.push(q); }); if (!L.length) return null; for (let k = 0; k < 8; k++) { const q = g.pick(L); if (g.autos.some((a) => Math.hypot(a.v.b.p.x - q.x, a.v.b.p.z - q.z) < 9)) continue; const l = g.net.laneAt(q.lane, q.s); s = { x: q.x, y: q.y, z: q.z, r: Math.atan2(l[3], l[4]) }; lane = q.lane; at = q.s; break; } } if (!s) return null;
    const a = g.auto(this.level >= 4 && g.rnd() < 0.4 ? 'jangada' : 'marujo', s.x, s.y + 0.12, s.z, s.r, { c1: 0xf2f3f0, c2: 0x1f4f86, role: 'policia', kit: 'patrol', tag: 'policia' }); a.keep = true; const n = this.level >= 3 ? 3 : 2, cops: Person[] = []; for (let i = 0; i < Math.min(n, a.seats.length); i++) { const f = this.cop(s.x, s.y, s.z, s.r, this.armsFor(this.level, i)); a.board(f.p, i); f.p.an.ease(0); cops.push(f.p); this.foot.push(f); g.fighters.push(f); }
    const D = new Driver(g, a, g.traffic!.J, 'perseguir'); D.lane = lane; D.s = at; D.prey = () => this.prey(); a.brain = D; a.siren = !o; const u: Unit = { a, cops, out: false, t: 0 }; this.units.push(u); return u;
  }
  private prey() { const P = this.g.player, q = this.seen ? P.pos : this.last, v = P.auto && this.seen ? P.auto.v.b.v : null; return { x: q.x, y: q.y, z: q.z, vx: v ? v.x : 0, vz: v ? v.z : 0, car: !!P.auto }; }
  /** Officers step out when it makes sense and get back in when the chase moves on. */
  private crews(dt: number) {
    const g = this.g, P = g.player; for (const u of this.units) {
      const a = u.a, D = a.brain as Driver | null; if (a.gone) continue; u.t += dt; const d = between(a.v.b.p, P.pos), target = this.seen ? P.pos : this.last, dl = between(a.v.b.p, target), slow = !P.auto || P.auto.v.speedAbs < 2.5; if (!u.out) { const stuck = D && D.stuckT > 1.8 && dl < 30, wreck = a.v.broken || a.v.dead; if (((dl < (this.squad.lethal ? 26 : 15) && slow && this.level) || wreck || stuck) && a.v.speedAbs < 3.5) { u.out = true; u.t = 0; if (D) D.mode = 'parar'; for (const c of [...u.cops]) if (!c.dead && c.auto === a) this.getOut(c, a); } else if (D && a.v.speedAbs > 3.5 && dl < 26 && slow && D.mode === 'perseguir') { a.v.ctl.rev = Math.max(a.v.ctl.rev, 0.5); a.v.ctl.gas = 0; } continue; }
      // back to the car
      if (this.level && !a.v.broken && P.auto && P.auto.v.speedAbs > 7 && dl > 24 && u.t > 3) { let all = true; for (const c of u.cops) { if (c.dead || c.gone || c.auto || c.down) continue; const near = between(c.p, a.v.b.p); if (near > 40) continue; const f = this.foot.find((q) => q.p === c); if (!f) continue; f.mind = 'parado'; const s = u.cops.indexOf(c), q = a.door(Math.min(s, a.seats.length - 1)); if (near < 3.4 || f.legs.toward(q.x, q.z, 5.4, dt, 0.6) < 0.9) { a.board(c, s); c.an.ease(0.3); } else { f.legs.step(dt); all = false; } } if ((all && a.driver) || (u.t > 9 && a.driver)) { u.out = false; u.t = 0; a.siren = true; if (D) { D.set('perseguir'); D.lane = -1; D.stuckT = 0; } for (const c of u.cops) if (!c.auto && !c.dead) { const f = this.foot.find((q) => q.p === c); if (f) f.mind = 'combate'; } } } else for (const c of u.cops) { const f = this.foot.find((q) => q.p === c); if (f && f.mind === 'parado' && !c.auto) f.mind = this.level ? 'combate' : 'posto'; } void d;
    }
  }
  private getOut(c: Person, a: Auto) { const g = this.g, i = c.seat, q = a.door(i); a.empty(c); const yaw = a.v.b.yaw(); c.place(q.x, g.phys.floor(q.x, q.z, q.y + 1.3), q.z, yaw); c.an.ease(0.35); const f = this.foot.find((w) => w.p === c); if (f) { f.gun = this.armsFor(this.level, i); f.arrest = true; if (this.level) { f.mind = 'combate'; f.target = g.player.me; f.engage(g.player.me); } else f.mind = 'posto'; } g.audio?.at('portafecha', q.x, q.y, q.z, 0.6); }
  private leave(dt: number) { const g = this.g; this.leaveT -= dt; for (const u of [...this.units]) { u.a.siren = false; const p = u.a.v.b.p, d = between(p, g.player.pos); if (d > 70 && !g.onScreen(p.x, p.y, p.z, 3)) { this.dismiss(u); continue; } if (!u.out && u.a.driver && u.a.brain instanceof Driver && u.a.brain.mode === 'perseguir') { u.a.brain.set('transito'); u.a.brain.lane = -1; } else if (u.out && this.leaveT < 6) { for (const c of u.cops) { if (c.dead || c.gone || c.auto || c.down) continue; const f = this.foot.find((q) => q.p === c); if (!f) continue; f.mind = 'parado'; const s = u.cops.indexOf(c), q = u.a.door(Math.min(s, u.a.seats.length - 1)); if (between(c.p, u.a.v.b.p) < 3.2 || f.legs.toward(q.x, q.z, 1.8, dt, 0.6) < 0.9) { u.a.board(c, s); c.an.ease(0.4); } else f.legs.step(dt); } if (u.a.driver && u.cops.every((c) => c.dead || c.gone || c.auto)) { u.out = false; const D = u.a.brain as Driver; if (D) { D.set('transito'); D.lane = -1; } } } } for (const f of this.foot) if (!f.p.auto && !this.units.some((u) => u.cops.includes(f.p)) && f.p.dist > 80 && !g.onScreen(f.p.p.x, f.p.p.y, f.p.p.z)) g.dismiss(f.p); }
  /** Two cars across the street ahead of the suspect. */
  private block() {
    const g = this.g, v = g.player.auto!.v.b, P = v.p, sp = Math.hypot(v.v.x, v.v.z); const n = g.net.nearestLane(P.x, P.z, [v.v.x / sp, v.v.z / sp], 30); if (!n) return; let L = g.net.lanes[n.lane], left = 150 + sp * 1.5 - (L.len - n.s), k = 0; while (left > 0 && k++ < 14) { const c = L.next.find((q) => g.net.lanes[q].turn === 0) ?? L.next[0]; if (c === undefined) return; L = g.net.lanes[c]; if (L.edge < 0) L = g.net.lanes[L.next[0]]; left -= L.len; } const s = clamp(L.len + left, 8, L.len - 8), o = g.net.laneAt(L.id, s), x = o[0], z = o[2]; if (Math.hypot(x - P.x, z - P.z) < 85 || !g.unseen(x, o[1] + 1, z, 5)) return; g.traffic?.clear(x, z, 16); const yaw = Math.atan2(o[3], o[4]); for (const [side, turn] of [[1.6, 1.25], [-2.6, -1.25]]) { const u = this.send({ x: x + o[4] * side + o[3] * (side > 0 ? 0 : 1.5), y: o[1], z: z - o[3] * side + o[4] * (side > 0 ? 0 : 1.5), r: yaw + turn }); if (!u) continue; u.a.siren = true; const D = u.a.brain as Driver; D.mode = 'parar'; u.out = true; u.t = -6; for (const c of [...u.cops]) this.getOut(c, u.a); }
  }
  private lift() { const g = this.g, P = g.player.pos, a0 = g.rnd() * 6.28, x = P.x + Math.cos(a0) * 280, z = P.z + Math.sin(a0) * 280, y = Math.max(P.y, g.ter.y(x, z)) + 70, a = g.auto('beijaflor', x, y, z, Math.atan2(P.x - x, P.z - z), { c1: 0xf2f3f0, c2: 0x1f4f86, role: 'policia', tag: 'policia' }); a.keep = true; const f = this.cop(x, y, z, 0), q = this.cop(x, y, z, 0, 'fuzil'); a.board(f.p, 0); a.board(q.p, 1); f.p.an.ease(0); q.p.an.ease(0); (a.v as unknown as { rotor: number }).rotor = 1; const pilot = new HeliPilot(g, a, () => (this.level ? this.last : { x, y, z }), 34, 26); a.brain = pilot; this.heli = { a, pilot, gunner: q.p, t: 1e9 }; }
  private air(dt: number) {
    const h = this.heli, g = this.g; if (!h) return; const a = h.a, me = g.player.me; if (a.gone) { this.heli = null; return; } if (a.v.dead) h.t = Math.min(h.t, 0); if (!this.level) { h.pilot.height = 90; h.t = Math.min(h.t, 14); } if ((h.t -= dt) < 0 || a.v.dead) { const p = a.v.b.p; if (a.v.dead ? h.t < -30 : between(p, me.p) > 150 || !g.onScreen(p.x, p.y, p.z, 8)) { g.scrap(a); this.heli = null; } return; }
    if (this.level && g.env.night > 0.3) { a.at(0, 0.4, 2, V); const t = this.last, dx = t.x - V.x, dy = t.y - V.y, dz = t.z - V.z, l = Math.hypot(dx, dy, dz); g.fx.spot(V.x, V.y, V.z, dx / l, dy / l, dz / l, 130, 0.985, 60, 62, 68, 40); g.fx.glow(V.x, V.y, V.z, 0.9, 5, 5.2, 6, 1); }
    if (this.level >= 5 && this.seen && this.squad.lethal && h.gunner && !h.gunner.dead && !me.dead) { this.gunT -= dt; if (this.gunT < 0) { this.gunN = this.gunN > 0 ? this.gunN - 1 : 6; this.gunT = this.gunN ? 0.14 : 2.4; a.at(-1.1, 1, 0.3, V); const e = 1.6; g.combat.shoot(h.gunner, 'fuzil', { x: me.p.x + (g.rnd() - 0.5) * e, y: me.p.y + 0.9, z: me.p.z + (g.rnd() - 0.5) * e }, { from: V, mul: 0.35 }); } }
  }
  private gunT = 0; private gunN = 0;
  /** Everyday presence: officers by the station and the odd patrol car in traffic. */
  private beat(dt: number) {
    const g = this.g; if ((this.beatT -= dt) > 0) return; this.beatT = 2.5; const s = g.lay.spots.delegacia; if (!s) return; const d = Math.hypot(s.x - g.player.x, s.z - g.player.z); if (d < 85 && d > 22 && this.foot.filter((f) => !f.p.auto).length < 2 && !this.level && g.unseen(s.x, s.y + 1, s.z, 2)) { const f = this.cop(s.x + (g.rnd() - 0.5) * 8, s.y, s.z + 2 + g.rnd() * 3, s.r); f.p.p.y = g.phys.floor(f.p.p.x, f.p.p.z, s.y + 1.5); this.foot.push(f); g.fighters.push(f); }
    if (!this.level && this.units.length < 1 && g.rnd() < 0.16 && g.player.y - Math.max(0, g.ter.y(g.player.x, g.player.z)) < 30) { this.last = { ...g.player.pos }; const u = this.send(); if (u) { u.a.siren = false; (u.a.brain as Driver).set('transito'); } } for (const u of this.units) if (!this.level && between(u.a.v.b.p, g.player.pos) > 230) this.dismiss(u);
  }
  private beatT = 3;
  /** Officers nearby react to being attacked or to loud noises. */
  hurt(p: Person, by: Person | null, _how: string) { if (p.tag === 'policia' && by === this.g.player.me) this.squad.lethal = true; }
  noise(x: number, z: number, r: number, by: Person | null) { if (by !== this.g.player.me) return; for (const f of this.foot) if (f.mind === 'posto' && Math.hypot(f.p.p.x - x, f.p.p.z - z) < r) f.alert(x, f.p.p.y, z); }
  cuff() { if (this.busted || !this.level) return; this.busted = true; this.onBusted?.(); }
}
const V: Vec = { x: 0, y: 0, z: 0 };
