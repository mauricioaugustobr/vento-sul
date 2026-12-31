// The script engine: a mission is a list of stages, each a generator that waits for things to happen. Every stage start is a checkpoint.
import { clamp, wrapPi } from '../core/math.ts';
import { tr, type Txt } from '../core/i18n.ts';
import type { Auto, Role } from '../actors/auto.ts';
import { Driver } from '../actors/driver.ts';
import { Fighter, Squad } from '../actors/fighter.ts';
import { Legs, between } from '../actors/legs.ts';
import { dentroDe, estaciona, fora } from '../actors/solto.ts';
import type { Loop } from '../actors/motion.ts';
import type { Person } from '../actors/person.ts';
import type { Shot } from '../game/camera.ts';
import type { Game } from '../game/game.ts';
import type { Carga } from '../actors/player.ts';
import { GUNS, type Gun } from '../game/weapons.ts';
import type { Outfit } from '../gfx/crowd.ts';
import type { Heli, Plane } from '../physics/air.ts';
import { MODEL } from '../physics/specs.ts';
import { LAYER, mask, RAPIER, yawQ, type Vec } from '../physics/world.ts';
import { PREFABS } from '../world/layout.ts';
import type { Weather } from '../world/env.ts';
import { CAST } from './cast.ts';

const DESTRUIDO: Txt = ['O veículo foi destruído.', 'The vehicle was destroyed.', 'El vehículo quedó destruido.'];
const perdido = (a: Auto) => a.gone || a.v.dead || a.v.flood > 0.55;
export const NA_AGUA: Txt = ['A aeronave caiu na água.', 'The aircraft went into the water.', 'La aeronave cayó al agua.'];

export type Wait = number | (() => boolean);
export type Flow = Generator<Wait, void, void>;
/** Speaker, then the line in Portuguese, English and Spanish. */
export type Line = readonly [who: string, pt: string, en: string, es: string];
export type MarkKind = 'lugar' | 'carro' | 'pessoa' | 'inimigo' | 'item' | 'foto' | 'anel' | 'ajuda' | 'missao' | 'loja' | 'corrida' | 'entrega' | 'pipa';
export interface Mark { seguir?: boolean; at: () => Vec; kind: MarkKind; r: number; beam: boolean; yaw?: number; tilt?: number; /** the gate after the current one */ next?: boolean; /** photographed from where one stands */ aqui?: boolean }
export interface Def { id: string; /** chapter */ n: number; /** where it is played, when that is not São Telmo */ cidade?: string; title: Txt; who: string; /** story spot or coordinates of the starting point */ at: string | readonly [number, number]; brief: Txt; reward: number; need: string[]; hour?: number; weather?: Weather; stages: ((m: Run) => Flow)[]; /** seconds for the gold medal */ par: number; side?: boolean; /** what the player gets besides money */ gift?: Txt; onPass?: (m: Run) => void }
interface Snap { x: number; y: number; z: number; yaw: number; car: { key: string; original: Auto | null; owner?: number; dirt: number; id: string; c1: number; c2: number; kit: string; box: boolean; x: number; y: number; z: number; yaw: number; v: number; air: boolean; hp: number } | null; carga: Carga; armor: number; time: number; weather: Weather; bag: Record<string, number>; t: number }

export interface Board { pos: number; of: number; gate: number; gates: number; lap: number; laps: number; t: number; names: string[] }

/** A character directed by the script. */
export class Actor {
  g: Game; p: Person; legs: Legs; goal: Vec | null = null; speed = 1.6; follow: Person | null = null; gap = 2.4; eyes: Person | Vec | null = null; yaw: number | null = null; loop: Loop = ''; then: (() => void) | null = null;
  constructor(g: Game, p: Person) { this.g = g; this.p = p; this.legs = new Legs(g, p); }
  go(x: number, z: number, speed = 1.6, then: (() => void) | null = null) { this.goal = { x, y: 0, z }; this.speed = speed; this.then = then; this.follow = null; }
  tick(dt: number) {
    const p = this.p, L = this.legs, g = this.g; if (p.gone || p.dead) return; if (p.down) { if (p.rag && p.rag.still > 0.6 && p.downT > 1.4) p.rise(); return; } if (p.auto) return;
    if (this.goal) { p.an.loop = ''; if (L.toward(this.goal.x, this.goal.z, this.speed, dt, 0.35) < 0.45) { this.goal = null; L.stop(); const f = this.then; this.then = null; f?.(); } }
    else if (this.follow) { const q = this.follow, d = between(q.p, p.p); p.an.loop = ''; L.segue(q, dt, this.gap); if (d > this.gap) { if (d > 45 && !g.onScreen(p.p.x, p.p.y, p.p.z)) { const a = g.cam.yaw + Math.PI, x = q.p.x + Math.sin(a) * 7, z = q.p.z + Math.cos(a) * 7; if (!g.sea.isWater(x, z)) p.place(x, g.phys.floor(x, z, q.p.y + 2), z, p.yaw); } } }
    else { L.stop(); if (this.yaw !== null) p.face(this.yaw, dt, 5); else if (this.eyes && 'headPos' in this.eyes) { const y = Math.atan2(this.eyes.p.x - p.p.x, this.eyes.p.z - p.p.z); if (Math.abs(wrapPi(y - p.yaw)) > 0.9) p.face(y, dt, 4); } p.an.loop = this.loop; }
    if (this.eyes) p.watch('headPos' in this.eyes ? this.eyes.headPos(E0) : this.eyes); L.step(dt);
  }
}
const E0: Vec = { x: 0, y: 0, z: 0 }, E1: Vec = { x: 0, y: 0, z: 0 }, V = (x: number, y: number, z: number): Vec => ({ x, y, z });

/** Seconds the key has to be held to skip a scene, so that a stray press does not cost anyone the story. */
const HOLD = 0.7;
export class Run {
  g: Game; def: Def; stage = -1; t = 0; bag: Record<string, number> = {}; cast = new Map<string, Actor>(); cars = new Map<string, Auto>(); foes: Fighter[] = []; allies = new Map<string, Fighter>(); squads = new Map<string, Squad>(); private things: number[] = []; marks: Mark[] = []; text: string | null = null; private guards: { f: () => boolean; why: Txt; stage: number }[] = []; private gen: Flow | null = null; private wait: Wait = 0; failed: Txt | null = null; passed = false; film = false; skipping = false; /** seconds into the current scene, and how long the skip key has been held in it (-1 until it is released once) */ private filmT = 0; private skipT = -1; private queue: { l: Line; p: Person | null }[] = []; private cur: { l: Line; p: Person | null; t: number } | null = null; private hush = 0; dt = 0; cp: Snap | null = null; retries = 0; stageFails = 0; actualFails = 0; clock: { left: number; text: Txt; end: Txt | null } | null = null; bars: { text: Txt; f: () => number }[] = []; private ticks: ((dt: number) => void)[] = []; progress: { text: Txt; f: number } | null = null; shots = 0; hurt = 0; private walk: Vec | null = null; replay = false; route = true; private rocks = new Map<number, RAPIER.RigidBody>(); /** standings shown during a race */ board: Board | null = null;
  constructor(g: Game, def: Def) { this.g = g; this.def = def; }

  // ---- running
  begin(stage = 0) { this.stage = stage - 1; this.next(); }
  private next() { this.stage++; this.endStage(); if (this.stage >= this.def.stages.length) { this.passed = true; return; } this.stageFails = this.actualFails = 0; this.cp = this.snap(); this.gen = this.def.stages[this.stage](this); this.wait = 0; }
  private endStage() { this.marks = []; this.guards = []; this.ticks = []; this.bars = []; this.clock = null; this.progress = null; this.board = null; this.g.siren = 0; this.g.hud?.prompt(null); }
  tick(dt: number) {
    if (this.passed || this.failed) return; this.dt = dt; if (!this.film) this.t += dt; else { this.filmT += dt; if ((this.clearT += dt) > 0.4) { this.clearT = 0; this.sweep(); } this.fill(); } const g = this.g; for (const a of this.cast.values()) a.tick(dt); this.speech(dt); for (const f of [...this.ticks]) f(dt);
    if (this.film && !this.skipping) { const on = g.input.held('pularcena'); this.skipT = !on ? 0 : this.skipT < 0 || this.filmT < 0.4 ? this.skipT : this.skipT + dt; g.hud?.skipping(this.skipT / HOLD); if (this.skipT > HOLD) this.skip(); } if (this.clock && !this.film) { this.clock.left -= dt; if (this.clock.left <= 0) { const e = this.clock.end; this.clock = null; if (e) { this.fail(e); return; } } }
    if (!this.film) for (const q of this.guards) if (q.f()) { this.fail(q.why); return; }
    if (typeof this.wait === 'number') { this.wait -= dt; if (this.wait > 0) return; } else if (!this.wait()) return;
    let n = 0; while (this.gen && !this.failed && n++ < 400) { const r = this.gen.next(); if (r.done) { this.gen = null; this.next(); return; } this.wait = r.value; if (typeof this.wait === 'number' || !this.wait()) return; }
  }
  fail(why: Txt) { if (!this.failed && !this.passed) this.failed = why; }
  /** Back to the start of the current stage. */
  retry() { const c = this.cp!; this.retries++; this.stageFails++; this.wipe(); this.failed = null; this.film = this.skipping = false; this.restore(c); this.endStage(); this.gen = this.def.stages[this.stage](this); this.wait = 0; }
  /** Jumps over a stage that proved too hard. */
  jump() { this.retries++; this.wipe(); this.failed = null; this.film = this.skipping = false; this.restore(this.cp!); this.next(); }
  private snap(): Snap { const g = this.g, P = g.player, a = P.auto, b = a?.v.b; let key = ''; if (a) for (const [k, c] of this.cars) if (c === a) key = k;
    // Only scripted vehicles are removed by wipe(). Remember the actual car the player brought.
    const original = a && (!key || a.tag === 'meu') ? a : null;
    const owner = original && g.dir ? [...g.dir.owned].find(([, car]) => car === original)?.[0] : undefined;
    return { x: P.x, y: P.y, z: P.z, yaw: P.me.yaw, car: a && b ? { key, original, owner, dirt: a.dirt, id: a.id, c1: a.c1, c2: a.c2, kit: a.kit, box: a.box, x: b.p.x, y: b.p.y, z: b.p.z, yaw: b.yaw(), v: a.v.speed, air: b.p.y - g.phys.floor(b.p.x, b.p.z, b.p.y) > 4, hp: a.v.hp } : null, carga: P.carga(), armor: P.me.armor, time: g.env.time, weather: g.env.weather, bag: { ...this.bag }, t: this.t }; }
  private restore(c: Snap) {
    const g = this.g, P = g.player; g.police?.clear(true); g.arsenal.clear(); this.bag = { ...c.bag }; g.env.setTime(c.time); g.env.set(c.weather, true); P.revive(c.x, c.y, c.z, c.yaw); P.poe(c.carga); for (const [k, v] of P.guns) if (GUNS[k].modo !== 'joga') v.ammo = Math.max(v.ammo, GUNS[k].mag * 2); if (this.stageFails > 1 && P.me.armor < 60) { P.ganhaColete('tatico'); P.me.armor = 60; } g.hud?.weapon(); P.control = true; g.cam.play(null);
    if (c.car) {
      const q = c.car;
      let a = (q.owner !== undefined && g.dir?.owned.get(q.owner)) || q.original;
      if (a && !a.gone) {
        a.fix(); a.v.place(q.x, q.y + 0.1, q.z, q.yaw); a.paint(q.c1, q.c2); a.sync(1);
      } else {
        a = g.auto(q.id, q.x, q.y + 0.1, q.z, q.yaw, { c1: q.c1, c2: q.c2, kit: q.kit, box: q.box, role: q.original?.role ?? 'missao', tag: q.original?.tag ?? 'missao' });
        if (q.original) { a.stolen = q.original.stolen; q.original = a; }
        if (q.owner !== undefined) { g.garage.add(a); g.dir?.owned.set(q.owner, a); }
      }
      if (q.original) { a.dirt = q.dirt; if (q.hp > 0) a.v.hp = q.hp; }
      a.keep = true; if (q.key) this.cars.set(q.key, a);
      if (q.air && 'launch' in a.v) (a.v as Plane).launch(q.x, q.y, q.z, q.yaw, Math.max(34, q.v));
      else if (q.air && 'rotor' in a.v) (a.v as Heli).rotor = 1;
      P.sitIn(a, 0); if (!q.air && a.kind !== 'barco') a.v.b.b.setLinvel({ x: Math.sin(q.yaw) * Math.min(q.v, 12), y: 0, z: Math.cos(q.yaw) * Math.min(q.v, 12) }, true); g.cam.snap(q.yaw);
    }
    if (g.par) { g.par.stay = false; const a = P.auto, s = a ? g.par.seat(a) : -1; g.par.join(); if (a && s > 0) { a.board(g.par.p, s); g.par.p.an.ease(0); } else if (a) g.par.hide(); } g.hud?.weapon(); g.hud?.fade(0, 0.8);
  }
  /** Removes everything the mission put into the city. */
  wipe() { this.calar(); const g = this.g; for (const a of g.autos) a.v.frail = 1; if (g.player.auto && [...this.cars.values()].includes(g.player.auto)) g.player.leave(true); for (const a of this.cast.values()) g.dismiss(a.p); for (const f of this.foes) g.dismiss(f.p); for (const f of this.allies.values()) g.dismiss(f.p); for (const c of this.cars.values()) if (c.tag !== 'meu') g.scrap(c); for (const h of this.things) g.props.free(h); for (const b of this.rocks.values()) g.phys.w.removeRigidBody(b); this.rocks.clear(); this.sets.clear(); this.board = null; g.siren = 0; this.cast.clear(); this.foes = []; this.allies.clear(); this.cars.clear(); this.squads.clear(); this.things = []; this.marks = []; this.queue = []; this.cur = null; this.text = null; this.walk = null; g.player.script = null; g.hud?.line(null); g.hud?.cinema(false); g.player.control = true; g.player.locked = false; g.cam.play(null); if (g.traffic) { g.traffic.density = 1; g.traffic.paused = false; } if (g.peds) { g.peds.density = 1; g.peds.paused = false; } if (g.police) { g.police.enabled = true; g.police.max = 5; } g.speed = 1; }

  // ---- places, people and things
  spot(k: string): { x: number; y: number; z: number; r: number } { const s = this.g.lay.spots[k]; if (!s) throw new Error('unknown spot ' + k); return s; }
  ground(x: number, z: number, from = 400) { return this.g.phys.floor(x, z, from); }
  /** Character, created the first time a stage asks for it. */
  actor(key: string, x: number, z: number, yaw: number, o: { id?: string; y?: number; outfit?: Outfit; mortal?: Txt; loop?: Loop } = {}): Actor {
    let a = this.cast.get(key); if (a && !a.p.gone && !a.p.dead) return a; const g = this.g, y = g.phys.floor(x, z, (o.y ?? g.lay.ground(x, z)) + 1.6), p = g.person(o.id ?? key, x, y, z, yaw, o.outfit ?? {}, 'missao'); p.name = key; p.an.ease(0); if (o.mortal) { p.hp = p.max = 220; const why = o.mortal; this.guards.push({ f: () => p.dead, why, stage: this.stage }); } else p.invincible = true; a = new Actor(g, p); a.loop = o.loop ?? ''; this.cast.set(key, a); return a;
  }
  car(key: string, id: string, x: number, z: number, yaw: number, o: { y?: number; c1?: number; c2?: number; kit?: string; box?: boolean; role?: Role; must?: Txt | false } = {}): Auto {
    const old = this.cars.get(key), g = this.g; if (old && !old.gone && !old.v.dead) { if (o.must !== false) this.keepAlive(old, o.must); this.seco(old); return old; } g.traffic?.clear(x, z, 9); g.frota.clear(x, z, 16); const M = ['arraia', 'espuma', 'traineira'].includes(id), y = o.y ?? (M ? 0.2 : g.phys.floor(x, z, g.lay.ground(x, z) + 2.5) + 0.15), a = g.auto(id, x, y, z, yaw, { c1: o.c1, c2: o.c2, kit: o.kit, box: o.box, role: o.role ?? 'missao', tag: 'missao' }); a.keep = true; this.cars.set(key, a); if (o.must !== false) this.keepAlive(a, o.must); this.seco(a); return a;
  }
  keepAlive(a: Auto, why: Txt = DESTRUIDO) { this.never(() => perdido(a), why); }
  /** An aircraft that lies in the sea with the player in it will not fly again: back to the last checkpoint. */
  private seco(a: Auto) { if ('flaps' in a.v || 'rotor' in a.v) this.never(() => this.g.player.auto === a && a.v.flood > 0.25, NA_AGUA); }
  /** Puts a character into a vehicle at once. */
  aboard(key: string, a: Auto, seat: number, o: { id?: string } = {}): Actor { const q = a.v.b.p, c = this.cast.get(key) ?? this.actor(key, q.x, q.z, 0, { id: o.id, y: q.y }); if (c.p.auto !== a) { c.goal = c.follow = null; this.g.par?.yield(a, seat); a.board(c.p, seat); c.p.an.ease(0); } return c; }
  squad(k: string): Squad { let s = this.squads.get(k); if (!s) this.squads.set(k, (s = new Squad())); return s; }
  foe(x: number, z: number, yaw: number, gun: Gun, o: { id?: string; squad?: string; route?: [number, number][]; y?: number; hp?: number; outfit?: Outfit; view?: number; still?: boolean; skill?: number; leash?: number } = {}): Fighter {
    const g = this.g, y = g.phys.floor(x, z, (o.y ?? g.lay.ground(x, z)) + 1.7), p = g.person(o.id ?? 'guard', x, y, z, yaw, o.outfit ?? {}, 'inimigo'), f = new Fighter(g, p, gun, 'inimigo', this.squad(o.squad ?? 'a')); p.hp = p.max = (o.hp ?? 90) * (g.set.level === 'dificil' ? 1.25 : g.set.level === 'historia' ? 0.75 : 1); if (o.route) f.route = o.route.map(([a, b]) => ({ x: a, y, z: b })); f.view = o.view ?? 24; f.still = !!o.still; f.skill = o.skill ?? 1; f.leash = o.leash ?? 0; this.foes.push(f); g.fighters.push(f); return f;
  }
  ally(key: string, x: number, z: number, gun: Gun, o: { id?: string; follow?: boolean } = {}): Fighter { let f = this.allies.get(key); if (f && !f.p.gone) return f; const g = this.g, old = this.cast.get(key); let p = old?.p; if (!p) { p = g.person(o.id ?? key, x, g.phys.floor(x, z, g.lay.ground(x, z) + 1.6), z, 0, {}, 'aliado'); p.name = key; p.an.ease(0); } this.cast.delete(key); f = new Fighter(g, p, gun, 'aliado', this.squad('aliados')); p.invincible = true; f.mind = 'segue'; f.lead = o.follow === false ? null : g.player.me; this.allies.set(key, f); g.fighters.push(f); return f; }
  /** An ally goes back to being directed by the script. */
  calm(key: string): Actor { const f = this.allies.get(key), g = this.g; if (!f) return this.cast.get(key)!; this.allies.delete(key); const i = g.fighters.indexOf(f); if (i >= 0) g.fighters.splice(i, 1); f.p.tag = 'missao'; f.p.an.hold = ''; f.p.item = ''; f.p.an.aiming = false; const a = new Actor(g, f.p); this.cast.set(key, a); return a; }
  thing(n: string, x: number, y: number, z: number, yaw = 0, c1 = 0xffffff, c2 = 0xffffff, s = 1): number { const h = this.g.props.alloc(n, c1, c2, 400); if (h < 0) return h; this.g.props.set(h, x, y, z, yaw, s); this.things.push(h); return h; }
  private sets = new Set<string>();
  /** Props that several stages share: created once until the mission is wiped. */
  once(key: string, f: () => void) { if (this.sets.has(key)) return; this.sets.add(key); f(); }
  drop(h: number) { const i = this.things.indexOf(h); if (i >= 0) { this.things.splice(i, 1); this.g.props.free(h); } const b = this.rocks.get(h); if (b) { this.rocks.delete(h); this.g.phys.w.removeRigidBody(b); } }
  /** A prop people and bullets cannot go through: cover, crates, containers. */
  solid(n: string, x: number, y: number, z: number, yaw = 0, c1 = 0xffffff, c2 = 0xffffff): number { const h = this.thing(n, x, y, z, yaw, c1, c2); if (h < 0) return h; const w = this.g.phys.w, b = w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z).setRotation(yawQ(yaw))); for (const [cx, cy, cz, hx, hy, hz, r] of PREFABS[n].col ?? []) w.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(cx, cy, cz).setRotation(yawQ(r ?? 0)).setCollisionGroups(mask(LAYER.world, 0xffff)).setFriction(0.8), b); this.rocks.set(h, b); return h; }
  /** Driver of a scripted car. */
  driver(a: Auto, key = '', id = 'guard'): Driver { const g = this.g; if (!a.driver) { if (key) this.aboard(key, a, 0, { id }); else { const p = g.person(id, a.v.b.p.x, a.v.b.p.y, a.v.b.p.z, 0, {}, 'inimigo'); a.board(p, 0); p.an.ease(0); this.foes.push(new Fighter(g, p, 'pistola', 'inimigo', this.squad('carros'))); g.fighters.push(this.foes[this.foes.length - 1]); } } const D = new Driver(g, a, g.traffic!.J, 'rota'); a.brain = D; a.v.engineOn = true; return D; }

  // ---- objective, markers, waits
  goal(t: Txt | null, v?: Record<string, string | number>) { this.text = t ? tr(t, v) : null; this.g.hud?.objective(this.text); }
  mark(at: Vec | (() => Vec), kind: MarkKind = 'lugar', r = 2.5, beam = kind === 'lugar'): Mark { const m: Mark = { at: typeof at === 'function' ? at : () => at, kind, r, beam }; this.marks.push(m); return m; }
  unmark(m?: Mark) { if (m) { const i = this.marks.indexOf(m); if (i >= 0) this.marks.splice(i, 1); } else this.marks = []; }
  hint(t: Txt, secs = 7) { this.g.hud?.hint(t, secs); }
  timer(secs: number, text: Txt, end: Txt | null) { this.clock = { left: secs * (this.g.set.level === 'historia' ? 1.6 : this.g.set.level === 'dificil' ? 0.88 : 1), text, end }; }
  bar(text: Txt, f: () => number) { this.bars.push({ text, f }); }
  /** Fails the mission when the condition turns true during this stage. */
  never(f: () => boolean, why: Txt) { this.guards.push({ f, why, stage: this.stage }); }
  each(f: (dt: number) => void) { this.ticks.push(f); }
  get me() { return this.g.player.me; }
  dist(p: Vec) { const q = this.g.player.pos; return Math.hypot(p.x - q.x, p.z - q.z); }
  /** Until the player gets to a place, optionally in a given vehicle, on foot or at a halt. */
  *reach(at: Vec | (() => Vec), r: number, text: Txt, o: { car?: Auto; foot?: boolean; slow?: boolean; up?: number; kind?: MarkKind; beam?: boolean; back?: Txt } = {}): Flow {
    const g = this.g, P = g.player, A = typeof at === 'function' ? at : () => at, place = this.mark(A, o.kind ?? 'lugar', r, o.beam ?? true), back = o.car ? this.mark(() => o.car!.v.b.p, 'carro', 2, false) : null; let was = -1; for (;;) {
      const inCar = !o.car || P.auto === o.car, state = inCar ? 1 : 0; if (state !== was) { was = state; if (inCar) { if (back) this.unmark(back); if (!this.marks.includes(place)) this.marks.push(place); this.goal(text); } else { this.unmark(place); if (back && !this.marks.includes(back)) this.marks.push(back); this.goal(o.back ?? ['Volte para o veículo', 'Get back in the vehicle', 'Vuelve al vehículo']); } }
      if (inCar) { const p = A(), v = P.auto ? P.auto.v.speedAbs : P.walker.speed; if (this.dist(p) < r && Math.abs(P.y - p.y) < (o.up ?? 6) && (!o.foot || !P.auto) && (!o.slow || v < 1.6) && !P.me.down) break; } yield 0;
    } this.unmark(place); if (back) this.unmark(back);
  }
  /** Until the player sits in the vehicle. */
  *ride(a: Auto, text: Txt = ['Entre no veículo', 'Get in the vehicle', 'Sube al vehículo'], seat = 0): Flow { const P = this.g.player; if (P.auto === a) return; const k = this.mark(() => a.v.b.p, 'carro', 2, false); this.goal(text); void seat; yield () => { if (perdido(a)) this.fail(DESTRUIDO); return P.auto === a; }; this.unmark(k); }
  *beat(l: Fighter[], text: Txt): Flow { const ks = l.map((f) => this.mark(() => f.p.p, 'inimigo', 1, false)); this.goal(text); const left = () => { let n = 0; l.forEach((f, i) => { if (f.p.dead || f.p.gone) this.unmark(ks[i]); else n++; }); return n; }; yield () => left() === 0; }
  /** Shakes off the police. */
  *lose(text: Txt = ['Despiste a polícia', 'Lose the police', 'Despista a la policía']): Flow { if (!this.g.police?.level) return; this.goal(text); yield () => !this.g.police!.level; }
  /** Holding the action key next to something until it is done. */
  *work(at: Vec, secs: number, text: Txt, verb: Txt, act = true): Flow {
    const g = this.g, P = g.player, k = this.mark(at, 'item', 1.2, false); let f = 0; this.goal(text); for (;;) { const near = this.dist(at) < 1.7 && Math.abs(P.y - at.y) < 2.4 && !P.auto && !P.me.down; g.hud?.prompt(near && f < 1 ? verb : null, true); if (near && (g.input.held('interagir') || this.auto)) { f += this.dt / secs; if (act) { P.me.an.loop = 'trabalha'; P.busy = 0.2; P.walker.face = Math.atan2(at.x - P.x, at.z - P.z); } this.progress = { text: verb, f: clamp(f, 0, 1) }; if (f >= 1) break; } else { if (this.progress) { this.progress = null; if (act) P.me.an.loop = ''; } f = Math.max(0, f - this.dt * 0.1); } yield 0; } if (act) P.me.an.loop = ''; this.progress = null; g.hud?.prompt(null); this.unmark(k);
  }
  /** set by the test bot: actions complete without a key */
  auto = false;
  /** One tap of the action key next to something. */
  *press(at: Vec | (() => Vec), r: number, text: Txt, verb: Txt, kind: MarkKind = 'item'): Flow { const g = this.g, P = g.player, A = typeof at === 'function' ? at : () => at, k = this.mark(A, kind, r, false); this.goal(text); for (;;) { const p = A(), near = this.dist(p) < r && Math.abs(P.y - p.y) < 3 && !P.auto && !P.me.down; g.hud?.prompt(near ? verb : null); if (near && (g.input.hits('interagir') || this.auto)) break; yield 0; } g.hud?.prompt(null); this.unmark(k); }

  /** Takes a picture of something with the phone. */
  /** `de`: where to stand for a picture of something far away; its beam shows the way until one is there. */
  *photo(at: Vec, r: number, text: Txt, de?: Vec): Flow {
    const g = this.g, P = g.player; let k = this.mark(de ?? at, de ? 'lugar' : 'foto', de ? 3 : 1.2, !!de), la = !de; let f = 0; this.goal(text); for (;;) { if (de && (this.dist(at) < r && Math.abs(P.y - at.y) < 3) !== la) { la = !la; this.unmark(k); k = this.mark(la ? at : de, la ? 'foto' : 'lugar', la ? 1.2 : 3, !la); k.aqui = la; } const near = this.dist(at) < r && Math.abs(P.y - at.y) < 3 && !P.auto && !P.me.down, on = near && (g.input.held('interagir') || this.auto); g.hud?.prompt(near && f < 1 ? ['Fotografar', 'Take a picture', 'Fotografiar'] : null, true); if (on) { f += this.dt / 1.5; P.filming = true; P.busy = 0.15; P.walker.face = Math.atan2(at.x - P.x, at.z - P.z); this.progress = { text: ['Fotografando', 'Taking the picture', 'Fotografiando'], f: clamp(f, 0, 1) }; if (f >= 1) break; } else { P.filming = false; this.progress = null; f = 0; } yield 0; } P.filming = false; this.progress = null; g.hud?.prompt(null); this.unmark(k); g.hud?.flash(); g.audio?.ui('foto');
  }

  // ---- talking
  who(k: string): Person | null { const me = this.g.player.me, q = this.g.par; if (k === me.id) return me; if (q && k === q.id) return q.away ? null : q.p; if (k === 'teo') return me; const a = this.cast.get(k)?.p ?? this.allies.get(k)?.p; return a && !a.gone ? a : null; }
  get talking() { return !!this.cur || this.queue.length > 0; }
  /** Lines spoken while the game goes on. */
  chat(...l: Line[]) { for (const q of l) this.queue.push({ l: q, p: null }); }
  /** The role in the recording can belong to a different actor on each delivery or ride. */
  chatAs(p: Person | null, l: Line) { this.queue.push({ l, p }); }
  *sayAs(p: Person, l: Line): Flow { this.chatAs(p, l); yield () => !this.talking; }
  /** Lines the script waits for. */
  *say(...l: Line[]): Flow { this.chat(...l); yield () => !this.talking; }
  private speech(dt: number) {
    const c = this.cur, g = this.g;
    if (c) {
      // Listeners in a cutscene subtly mirror the speaker's emotional tone while watching them.
      if (this.film && c.p?.fala) {
        const em = c.p.fala.emocao;
        const react = em.alegria * 0.45 - em.raiva * 0.35 - em.tristeza * 0.4 - em.medo * 0.45;
        for (const a of this.cast.values()) if (a.p !== c.p && !a.goal) a.p.mood(react, dt);
        if (c.p !== this.me) this.me.mood(react, dt);
      }
      c.t -= dt; if (c.t <= 0 && !g.audio?.dialoguePlaying(c.l[0], c.l[1])) { this.cur = null; this.hush = 0.14; if (!this.queue.length) g.hud?.line(null); } return;
    } if ((this.hush -= dt) > 0 || !this.queue.length) return; const q = this.queue.shift()!, l = q.l, S = CAST[l[0]], s = tr([l[1], l[2], l[3]]), p = q.p && !q.p.gone ? q.p : this.who(l[0]), t = Math.max((1.05 + s.length * 0.052) / (S?.speed ? 0.5 + S.speed * 0.5 : 1), (g.audio?.dub.secs(l[0], l[1]) ?? 0) + 0.12); this.cur = { l, p, t }; p?.say(t - 0.15, l[1]); if (this.film && p) for (const a of [...this.cast.values()]) if (a.p !== p && !a.goal) a.eyes = p; if (this.film && p && p !== this.me) this.me.watch(p.headPos(E1)); g.hud?.line(S ? tr(S.name) : l[0], s, S?.col ?? '#fff', t, l[0]); g.audio?.speak(l[0], l[1], p, t);
  }

  // ---- film
  calar() {
    this.cur?.p?.fala?.parar();
    if (this.cur || this.film) this.g.audio?.hush();
    this.queue = []; this.cur = null;
  }
  private skip() { this.skipping = true; this.calar(); this.g.hud?.line(null); }
  /** A cutscene. Skipping runs the rest of it at once, so the outcome is always the same. */
  *scene(body: () => Flow, o: { fadeIn?: boolean; fadeOut?: boolean } = {}): Flow {
    const g = this.g, P = g.player; this.film = true; this.skipping = false; this.filmT = 0; this.skipT = -1; g.fx.smoke.n = 0; P.control = false; P.aiming = false; g.hud?.cinema(true); g.hud?.prompt(null); if (o.fadeIn !== false) g.hud?.fade(0, 0.6); const it = body(); let r = it.next(); while (!r.done) { const w: Wait = r.value; if (typeof w === 'number') { let t = w; while (t > 0 && !this.skipping) { yield 0; t -= this.dt; } } else { let lim = 40; while (!w() && !this.skipping && lim > 0) { yield 0; lim -= this.dt; } } r = it.next(); }
    for (const a of this.cast.values()) { if (a.goal && !a.p.auto) { const q = a.goal, y = g.phys.floor(q.x, q.z, a.p.p.y + 3); a.p.place(q.x, y, q.z, Math.atan2(q.x - a.p.p.x, q.z - a.p.p.z)); a.goal = null; const f = a.then; a.then = null; f?.(); } a.eyes = null; } if (g.par) { const c = g.par.actor; c.goal = null; c.eyes = null; c.yaw = null; c.then = null; c.loop = ''; g.par.p.an.loop = ''; g.par.p.watch(null); } this.calar(); g.hud?.line(null); P.script = null; P.me.watch(null); P.me.an.loop = ''; g.cam.play(null); this.film = false; this.skipping = false; this.soltos(); P.control = true; g.hud?.cinema(false); if (!P.auto) g.cam.snap(P.me.yaw);
  }
  /** The one the scene is about. The story is Téo's homecoming, so she leads the scenes whoever is being played. */
  private get lead(): Person { return this.who('teo') ?? this.me; }
  /** Moves somebody on foot, player or not. */
  private move(p: Person, x: number, z: number, yaw: number, y: number) { const g = this.g; if (p === this.me) { g.player.warp(x, y, z, yaw); p.an.ease(0); } else if (g.par && p === g.par.p) g.par.beside(x, y - 0.02, z, yaw); else p.place(x, y, z, yaw); }
  /** Puts the couple somewhere, on foot: the lead on the spot, the other one close by. */
  put(x: number, z: number, yaw: number, y?: number) {
    const g = this.g, Y = g.phys.floor(x, z, (y ?? g.lay.ground(x, z)) + 1.6) + 0.02; if (g.par?.away) g.par.beside(x, Y, z, yaw); const p = this.lead, q = g.par ? (p === this.me ? g.par.p : this.me) : null; this.vaga(x, z, Y); this.move(p, x, z, yaw, Y); if (!q) return; if (g.par) { g.par.stay = false; g.par.actor.goal = null; g.par.actor.eyes = null; g.par.actor.yaw = null; g.par.actor.loop = ''; }
    const s = this.berth(p, q); this.move(q, s[0], s[1], s[2], s[3]); if (q === g.par?.p) g.par.actor.yaw = s[2];
  }
  /** No vehicle stays on the mark of a scene: those of strangers leave, the player's own waits a few steps away. */
  private vaga(x: number, z: number, y: number) {
    const g = this.g, meus = new Set(this.cars.values()); for (const a of [...g.autos]) {
      if (a.gone || meus.has(a) || Math.abs(a.v.b.p.y - y) > 4) continue; const b = a.v.b, m = a.v.model, dx = x - b.p.x, dz = z - b.p.z, lx = Math.abs(dx * b.l.x + dz * b.l.z) - Math.min(m.W, 3.4) / 2, lz = Math.abs(dx * b.f.x + dz * b.f.z) - m.L / 2; if (Math.hypot(Math.max(0, lx), Math.max(0, lz)) > 1.9) continue;
      if (!g.owned(a) && a !== g.player.auto && a !== g.player.lastAuto) g.traffic?.clear(b.p.x, b.p.z, 0.4); if (!a.gone && g.autos.includes(a)) estaciona(g, a, x, z);
    }
  }
  /** After a scene both stand where they can walk. */
  private soltos() { const g = this.g, P = g.player; if (!P.auto && P.walker.enabled && !P.me.down) { const p = P.walker.p; if (!P.walker.fits(p.x, p.y + 0.02, p.z)) { const q = fora(g, p); if (q) P.warp(q.x, q.y + 0.02, q.z, P.me.yaw); } } const c = g.par; if (c && !c.away && !c.p.auto && !c.p.down) { const p = c.p.p, a = dentroDe(g, p); if (a || !P.walker.fits(p.x, p.y + 0.02, p.z)) { const q = fora(g, p, a); if (q) c.beside(q.x, q.y, q.z, c.p.yaw); } } }
  /** Takes the couple out of the picture, or back into it. */
  veil(on: boolean) { const g = this.g; g.player.me.show(!on); if (g.par && !g.par.away) g.par.p.show(!on); }
  /** Where the other one of the couple stands: at the side, never in the line of the camera or of somebody else. */
  private berth(p: Person, q: Person, from?: Vec, to?: Vec): [number, number, number, number] {
    const g = this.g, a = p.yaw, c = Math.cos(a), s = Math.sin(a); let best: [number, number, number, number] = [p.p.x - s * 1.1, p.p.z - c * 1.1, a, p.p.y], bs = -1e9;
    for (const [l, f] of [[1.05, -0.35], [-1.05, -0.35], [0.8, -1.05], [-0.8, -1.05], [1.7, -0.5], [-1.7, -0.5], [0, -1.5], [1.4, 0.5], [-1.4, 0.5], [2.4, -0.8], [-2.4, -0.8]]) {
      const x = p.p.x + c * l + s * f, z = p.p.z - s * l + c * f, y = g.phys.floor(x, z, p.p.y + 1.2); if (Math.abs(y - p.p.y) > 0.5 || g.sea.isWater(x, z) || !g.player.walker.fits(x, y + 0.02, z)) continue; const d = Math.hypot(l, f); if (g.phys.ray(p.p.x, p.p.y + 0.9, p.p.z, (x - p.p.x) / d, 0, (z - p.p.z) / d, d + 0.3, mask(0xffff, LAYER.world | LAYER.car))) continue; let k = -d * 0.5;
      for (const o of this.cast.values()) if (!o.p.auto) { const e = Math.hypot(o.p.p.x - x, o.p.p.z - z); if (e < 0.95) k -= (0.95 - e) * 6; } if (from && to) for (const t of [to, p.p, ...[...this.cast.values()].filter((o) => Math.hypot(o.p.p.x - to.x, o.p.p.z - to.z) < 2.5).map((o) => o.p.p)]) { const dx = t.x - from.x, dz = t.z - from.z, L = dx * dx + dz * dz || 1, u = clamp(((x - from.x) * dx + (z - from.z) * dz) / L, 0, 1), e = Math.hypot(from.x + dx * u - x, from.z + dz * u - z); if (e < 0.62 && u < 0.97) k -= (0.62 - e) * 12; } if (k > bs) { bs = k; best = [x, z, a, y + 0.02]; }
    } void q; if (bs < -1e8) { const l = fora(g, { x: best[0], y: p.p.y, z: best[1] }); if (l) best = [l.x, l.z, a, l.y + 0.02]; } return best;
  }
  /** The companion steps out of the picture when they would hide somebody. */
  private aside(from: Vec, to: Vec) {
    const g = this.g; if (!this.film || !g.par || g.par.away || Math.hypot(from.x - to.x, from.z - to.z) > 9) return; const p = this.lead, q = p === this.me ? g.par.p : this.me; if (q.auto || q.rag || p.auto) return;
    const mine = q === this.me, end = (mine ? g.player.script : g.par.actor.goal) ?? q.p; /* where they will be standing in a moment */ if (Math.hypot(end.x - p.p.x, end.z - p.p.z) > 4 || Math.hypot(end.x - to.x, end.z - to.z) < 0.35) return; let hit = false;
    for (const t of [to, p.p]) { const dx = t.x - from.x, dz = t.z - from.z, L = dx * dx + dz * dz || 1, u = clamp(((end.x - from.x) * dx + (end.z - from.z) * dz) / L, 0, 1); if (u < 0.97 && Math.hypot(from.x + dx * u - end.x, from.z + dz * u - end.z) < 0.6) hit = true; } if (!hit) return; const s = this.berth(p, q, from, to); if (mine) g.player.script = null; else g.par.actor.goal = null; this.move(q, s[0], s[1], q.yaw, s[3]);
  }
  stroll(x: number, z: number, speed = 1.6) { const g = this.g, p = this.lead; if (!g.par || g.par.away) { g.player.script = { x, z, speed }; return; } const d = Math.hypot(x - p.p.x, z - p.p.z) || 1, q = p === this.me ? g.par.p : this.me, ox = q.p.x - p.p.x, oz = q.p.z - p.p.z, k = Math.min(1, 1.2 / (Math.hypot(ox, oz) || 1)); void d; for (const [w, a, b] of [[p, x, z], [q, x + ox * k, z + oz * k]] as [Person, number, number][]) { if (w === this.me) g.player.script = { x: a, z: b, speed }; else { g.par.actor.go(a, b, speed); } } }
  /** Keeps the camera out of walls. */
  private clip(from: Vec, to: Vec): Vec { const dx = from.x - to.x, dy = from.y - to.y, dz = from.z - to.z, l = Math.hypot(dx, dy, dz) || 1, h = this.g.phys.ray(to.x, to.y, to.z, dx / l, dy / l, dz / l, l + 0.2, mask(0xffff, LAYER.world)); if (!h || h.t >= l + 0.15) return from; const k = Math.max(0.5, h.t - 0.25) / l; return V(to.x + dx * k, to.y + dy * k, to.z + dz * k); }
  /** The angle by which a shot of people has to turn around its target so that no trunk, post or wall stands in between. */
  private open(from: Vec, to: Vec, from2: Vec, to2: Vec): number {
    const P = this.g.phys, W = mask(0xffff, LAYER.world), free = (f: Vec, t: Vec, a: number) => {
      const c = Math.cos(a), s = Math.sin(a), dx = (f.x - t.x) * c + (f.z - t.z) * s, dy = f.y - t.y, dz = (f.z - t.z) * c - (f.x - t.x) * s, l = Math.hypot(dx, dy, dz) || 1;
      for (const o of [0, 0.2, -0.2]) if (P.ray(t.x + (dz / l) * o, t.y, t.z - (dx / l) * o, dx / l, dy / l, dz / l, l + 0.12, W)) return false; return true;
    };
    for (const a of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.25, -1.25, 1.6, -1.6]) if (free(from, to, a) && (from2 === from || free(from2, to2, a))) return a; return 0;
  }
  cam(from: Vec, to: Vec, dur = 6, from2?: Vec, to2?: Vec, fov = 42) {
    { const D = Math.hypot(from.x - to.x, from.z - to.z); if (D >= 9 && D < 46) { /* a wide shot steps aside when a trunk or a post stands in the middle of it */ const P = this.g.phys, W = mask(0xffff, LAYER.world), ux = (to.x - from.x) / D, uz = (to.z - from.z) / D, dy = (to.y - from.y) / D, n = Math.hypot(1, dy), free = (s: number) => { for (const o of [0, 0.45, -0.45]) if (P.ray(from.x - uz * (s + o), from.y, from.z + ux * (s + o), ux / n, dy / n, uz / n, D * 0.72, W)) return false; return true; };
      for (const s of [0, 1.1, -1.1, 2.2, -2.2, 3.4, -3.4]) if (free(s)) { if (s) { from = V(from.x - uz * s, from.y, from.z + ux * s); if (from2) from2 = V(from2.x - uz * s, from2.y, from2.z + ux * s); } break; } } }
    const l = Math.hypot(from.x - to.x, from.y - to.y, from.z - to.z); if (l > 0.5 && l < 9) { const t2 = to2 ?? to, a = this.open(from, to, from2 ?? from, t2), c = Math.cos(a), s = Math.sin(a), turn = (f: Vec, t: Vec) => this.clip(V(t.x + (f.x - t.x) * c + (f.z - t.z) * s, f.y, t.z + (f.z - t.z) * c - (f.x - t.x) * s), t); from = turn(from, to); if (from2) from2 = turn(from2, t2); }
    const s: Shot = { from, to, from2, to2, fov, dur }; this.aside(from, to); this.g.cam.play(s); this.clearT = 0; this.sweep();
  }
  private clearT = 0;
  /** A soft lamp beside the camera keeps faces readable in night scenes. */
  private fill() { const g = this.g, s = g.cam.shot, n = g.env.night; if (!s || n < 0.25) return; const c = g.cam.pos, d = Math.hypot(s.to.x - c.x, s.to.y - c.y, s.to.z - c.z); if (d > 9) return; const k = 0.46 * n * (1 + d * d), l = 1 / (d || 1); g.fx.light(c.x + (s.to.z - c.z) * l * 0.9, c.y + 0.7, c.z - (s.to.x - c.x) * l * 0.9, d * 2.2 + 2, 1.02 * k, 0.93 * k, 0.8 * k, 5); }
  /** Strangers and cars leave the space between the camera and the people of a scene. */
  private sweep() {
    const g = this.g, s = g.cam.shot; if (!s || Math.hypot(s.to.x - s.from.x, s.to.z - s.from.z) > 16) return; const mine = new Set([...this.cast.values()].map((a) => a.p).concat(g.par ? [g.par.p] : [])), cars = new Set(this.cars.values());
    for (const a of [s.from, s.from2 ?? s.from]) {
      const b = s.to, dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, near = (x: number, z: number) => { const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / L, 0, 1); return Math.hypot(a.x + dx * t - x, a.z + dz * t - z); };
      for (const p of [...g.people]) if (p.tag === 'civil' && !p.auto && !mine.has(p) && Math.abs(p.p.y - b.y) < 4 && near(p.p.x, p.p.z) < 1.7) g.dismiss(p);
      for (const q of [...g.autos]) if ((q.role === 'parado' || q.role === 'transito') && !cars.has(q) && !g.owned(q) && q !== g.player.auto && Math.abs(q.v.b.p.y - b.y) < 4 && near(q.v.b.p.x, q.v.b.p.z) < MODEL[q.id].L / 2 + 0.3) g.traffic?.clear(q.v.b.p.x, q.v.b.p.z, 0.4);
    }
  }
  /** Portrait of somebody, seen from the side they face. */
  close(k: string | Person, side = 1, dist = 1.25, dur = 7, fov = 34) { const p = typeof k === 'string' ? this.who(k) : k; if (!p) return; const h = p.headPos(V(0, 0, 0)), y = p.yaw + 0.42 * side, f = V(h.x + Math.sin(y) * dist, h.y + 0.02, h.z + Math.cos(y) * dist), y2 = p.yaw + 0.34 * side; this.cam(f, V(h.x, h.y - 0.03, h.z), dur, V(h.x + Math.sin(y2) * dist * 0.9, h.y + 0.01, h.z + Math.cos(y2) * dist * 0.9), undefined, fov); }
  /** Over the shoulder of one towards the other. */
  over(a: string | Person, b: string | Person, side = 1, dur = 7, fov = 36) { const p = typeof a === 'string' ? this.who(a) : a, q = typeof b === 'string' ? this.who(b) : b; if (!p || !q) return; const h = p.headPos(V(0, 0, 0)), t = q.headPos(V(0, 0, 0)), dx = t.x - h.x, dz = t.z - h.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, f = V(h.x - ux * 0.75 - uz * 0.42 * side, h.y + 0.1, h.z - uz * 0.75 + ux * 0.42 * side); this.cam(this.clip(f, h), V(t.x, t.y - 0.05, t.z), dur, V(f.x + ux * 0.12, f.y, f.z + uz * 0.12), undefined, fov); }
  /** Both in the frame, from the side. */
  two(a: string | Person, b: string | Person, side = 1, dist = 3.2, dur = 8, fov = 38, up = 0) { const p = typeof a === 'string' ? this.who(a) : a, q = typeof b === 'string' ? this.who(b) : b; if (!p || !q) return; const x = (p.p.x + q.p.x) / 2, z = (p.p.z + q.p.z) / 2, y = (p.p.y + q.p.y) / 2 + 1.35, dx = q.p.x - p.p.x, dz = q.p.z - p.p.z, l = Math.hypot(dx, dz) || 1, nx = (dz / l) * side, nz = (-dx / l) * side, to = V(x, y, z), k = Math.max(dist, l * 1.25); this.cam(V(x + nx * k, y + 0.15 + up, z + nz * k), to, dur, V(x + nx * k * 0.92 + (dx / l) * 0.3, y + 0.12 + up, z + nz * k * 0.92 + (dz / l) * 0.3), undefined, fov); }
  /** People who talk stand at least an arm's length apart. */
  private apart(p: Person, q: Person) { if (p.auto || q.auto || p.rag || q.rag) return; let dx = p.p.x - q.p.x, dz = p.p.z - q.p.z; const d = Math.hypot(dx, dz), D = 1.45; if (d >= 1.2 || Math.abs(p.p.y - q.p.y) > 1) return; if (d < 0.1) { dx = Math.sin(q.yaw); dz = Math.cos(q.yaw); } else { dx /= d; dz /= d; } const x = q.p.x + dx * D, z = q.p.z + dz * D, y = this.g.phys.floor(x, z, q.p.y + 1.6) + 0.02; if (Math.abs(y - q.p.y) > 0.6) return; this.move(p, x, z, p.yaw, y); }
  face(a: string, b: string) { const p = this.who(a), q = this.who(b); if (!p || !q) return; if (this.film) this.apart(p, q); const y = Math.atan2(q.p.x - p.p.x, q.p.z - p.p.z); if (p === this.me) { this.g.player.walker.yaw = y; p.yaw = y; } else { p.yaw = y; const c = this.cast.get(a) ?? (p === this.g.par?.p ? this.g.par.actor : undefined); if (c) { c.yaw = y; c.eyes = q; } } }
  fade(k: number, secs = 0.5) { this.g.hud?.fade(k, secs); }
}
