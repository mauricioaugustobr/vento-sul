// Choreography at the lobby grand. Coordinates are local to the seated player:
// +z points at the keys. All distances are in metres and all times in seconds.
import { pianoAdvance } from '../actors/piano.ts';
import type { Person } from '../actors/person.ts';
import type { Txt } from '../core/i18n.ts';
import { clamp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import type { Vec } from '../physics/world.ts';
import type { Shot } from './camera.ts';
import type { Game } from './game.ts';

type Phase = 'idle' | 'handover' | 'playing' | 'returning';
type Point = { x: number; z: number };
const RISE = .38, STAND = 1.48, CLEAR = 2.23, SIT = 3.83, READY = 4.98;
const rest = { x: 0, z: pianoAdvance(0) };
const mix = (a: Point, b: Point, t: number) => ({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t) });
const angle = (a: number, b: number, t: number) => a + wrapPi(b - a) * t;
const heading = (p: Point, q: Point) => Math.atan2(q.x - p.x, q.z - p.z);
const distance = (p: Point, q: Point) => Math.hypot(q.x - p.x, q.z - p.z);
const empty: number[] = [];

/** Reversing the same blocking on cancellation keeps both performers clear of
 * each other and of the bench, even halfway through a step or a sit. */
export class PianoScene {
  phase: Phase = 'idle';
  private g: Game;
  private seat: NonNullable<ReturnType<Game['predios']['pianoDoSaguao']>> | null;
  private player: Person;
  private pianist: Person | null;
  private startPos: Vec;
  private startYaw: number;
  private entrance: Point;
  private side: number;
  private shot: Shot;
  private previous: Shot | null;
  private control: boolean;
  private cameraYaw: number;
  private spectator: { x: number; z: number; yaw: number } | null = null;
  private time = 0;
  private sinceChoice = 0;
  private dt = 0;
  private release = 0;
  private playingTime = 0;
  private keys: number[] = [];
  private disposed = false;

  constructor(g: Game) {
    this.g = g;
    const P = g.player, seat = this.seat = g.predios.pianoDoSaguao();
    this.player = P.me;
    this.pianist = seat?.pianist ?? null;
    this.startPos = { ...P.walker.p };
    this.startYaw = P.me.yaw;
    this.previous = g.cam.shot;
    this.cameraYaw = g.cam.yaw;
    this.control = P.control;
    const { origin, yaw } = seat ?? { origin: this.startPos, yaw: this.startYaw };
    const dx = this.startPos.x - origin.x, dz = this.startPos.z - origin.z;
    this.entrance = { x: dx * Math.cos(yaw) - dz * Math.sin(yaw), z: dx * Math.sin(yaw) + dz * Math.cos(yaw) };
    this.side = this.entrance.x > .1 ? 1 : -1;
    this.shot = { from: { ...origin }, to: { ...origin }, dur: 1 };
    if (seat) {
      g.predios.recital = this;
      this.frame();
      g.cam.play(this.shot);
      // Give the other hero a sightline from the same side of the aisle.
      // They may already be standing next to the player when the menu opens.
      const par = g.par;
      if (par && !par.away && !par.stay && !par.posto && !par.p.down && !par.p.auto && distance(par.p.p, this.startPos) < 5) {
        const mark = this.world(this.side * 2.52, 0, -.94);
        this.spectator = par.posto = { x: mark.x, z: mark.z, yaw: heading(mark, seat.origin) };
      }
    }
  }

  get status(): Txt {
    if (this.phase === 'returning') return this.time > CLEAR
      ? ['Devolvendo o lugar', 'Leaving the bench', 'Cediendo el asiento']
      : ['O pianista volta ao piano', 'The pianist returns', 'El pianista vuelve al piano'];
    if (this.time < CLEAR && this.pianist) return ['O pianista cede o lugar', 'The pianist steps aside', 'El pianista cede el lugar'];
    return this.player.id === 'teo'
      ? ['Téo assume o piano', 'Téo takes the piano', 'Téo se sienta al piano']
      : ['Nando assume o piano', 'Nando takes the piano', 'Nando se sienta al piano'];
  }

  start() {
    if (this.disposed || this.phase !== 'idle' || !this.seat) return;
    const P = this.g.player;
    this.phase = 'handover';
    this.sinceChoice = 0;
    P.control = false;
    // The ordinary capsule cannot occupy the narrow gap between keys and stool.
    // Only this scene owns its position until both feet are back on the floor.
    P.walker.enable(false);
    this.player.an.crouch = 0;
    this.player.an.act = '';
    this.player.an.loop = '';
    if (this.pianist) this.pianist.an.loop = '';
  }

  notes(keys: ReadonlySet<number>) {
    this.keys.length = 0;
    if (this.phase === 'playing') for (const key of keys) this.keys.push(key);
  }

  finish() {
    if (this.phase !== 'handover' && this.phase !== 'playing') return;
    this.release = this.phase === 'playing' ? .42 : 0;
    this.phase = 'returning';
    this.keys.length = 0;
  }

  update(dt: number) {
    if (this.disposed || !this.seat) return;
    const g = this.g;
    if (g.predios.conves !== 0 || this.player !== g.player.me || this.player.down || this.player.dead || g.cam.shot !== this.shot) {
      this.dispose();
      if (g.hud?.pages.top?.id === 'recital') g.hud.pages.pop();
      return;
    }
    this.dt = clamp(dt, 0, .1);
    if (this.phase !== 'idle') this.sinceChoice += this.dt;
    if (this.phase === 'handover') {
      this.time = Math.min(READY, this.time + this.dt);
      if (this.time >= READY) this.phase = 'playing';
    } else if (this.phase === 'playing') {
      this.playingTime += this.dt;
    } else if (this.phase === 'returning') {
      if (this.release > 0) this.release -= this.dt;
      else this.time = Math.max(0, this.time - this.dt);
      if (this.time <= 0) this.restore();
    }
    this.frame();
  }

  private world(x: number, y: number, z: number): Vec {
    const { origin, yaw } = this.seat!, s = Math.sin(yaw), c = Math.cos(yaw);
    return { x: origin.x + c * x + s * z, y: origin.y + y, z: origin.z - s * x + c * z };
  }

  /** An establishing two-shot, then a gentle push toward the keyboard.
   * In portrait the camera retreats to keep both sides of the bench in frame. */
  private frame() {
    const aspect = this.g.cam.c.aspect || 1.78;
    const portrait = sat((1.35 - aspect) / .85), s = this.side;
    const focus = smooth(2.92, READY + .35, this.time + Math.min(.36, this.playingTime) * smooth(SIT, READY, this.time));
    const dolly = Math.sin(this.playingTime * .27) * .16;
    const menu = 1 - smooth(0, .95, this.sinceChoice);
    const x = s * lerp(2.4, 2.36 + portrait * .41, focus);
    const y = lerp(2.15, 1.23 + dolly * .26, focus);
    const z = lerp(-4.6 - portrait * 3.15, -.13 + dolly, focus);
    this.shot.from = this.world(x, y, z);
    this.shot.to = this.world(-.96 * menu * (1 - portrait), lerp(.98, .705, focus) - portrait * menu * .65, lerp(.15, .32, focus));
    this.shot.fov = lerp(36 + portrait * 19, 46 + portrait * 4, focus);
  }

  /** Applied after pedestrian AI and ground physics but before skeleton updates. */
  pose() {
    if (this.disposed || !this.seat || this.phase === 'idle') return;
    const t = this.time, s = this.side, npc = this.pianist;
    const stand = sat((t - RISE) / (STAND - RISE)), sit = sat((t - SIT) / (READY - SIT));
    const clear = smooth(STAND, 3.02, t);
    // The pianist walks towards the *other* end of the bench, turns to listen.
    if (npc && !npc.gone && !npc.down) {
      const away = { x: -s * 1.78 * clear, z: pianoAdvance(1 - stand) - .98 * smooth(.39, 1, clear) };
      const yaw = -s * .82 * Math.sin(clear * Math.PI) + s * 1.09 * smooth(.55, 1, clear);
      this.direct(npc, away, yaw, 1 - stand, t < STAND, false);
      if (clear > .96) {
        npc.an.loop = 'bracos';
        npc.watch(this.world(0, 1.19, .25));
      }
    }

    // First approach the end of the stool on the player's side, then step
    // laterally into the gap. Never take the diagonal through the bench.
    const mark = { x: 1.18 * s, z: -.08 }, edge = { x: .78 * s, z: rest.z };
    const approach = smooth(.12, 1.96, t), enter = smooth(CLEAR, SIT - .13, t);
    let pos = mix(this.entrance, mark, approach);
    if (Math.abs(this.entrance.x) < .82 && this.entrance.z < -.2) pos.z -= .3 * Math.sin(approach * Math.PI);
    if (enter > 0) pos = enter < .38 ? mix(mark, edge, enter / .38) : mix(edge, rest, (enter - .38) / .62);
    if (sit > 0) pos.z = pianoAdvance(sit);
    const waitYaw = heading(mark, rest), walking = distance(this.entrance, mark) > .56
      ? heading(this.entrance, mark) : waitYaw;
    let yaw = angle(this.startYaw - this.seat.yaw, walking, smooth(0, .47, t));
    yaw = angle(yaw, waitYaw, smooth(1.05, 1.94, t));
    yaw = angle(yaw, 0, smooth(CLEAR + .12, SIT - .22, t));
    this.direct(this.player, pos, yaw, sit, t >= SIT, this.phase === 'playing');
    if (t < CLEAR && npc) this.player.watch(npc.headPos());
    const w = this.g.player.walker;
    Object.assign(w.p, this.player.p);
    Object.assign(w.p0, w.p);
    w.yaw = this.player.yaw;
  }

  private direct(p: Person, pos: Point, yaw: number, seat: number, atBench: boolean, playing: boolean) {
    const dest = this.world(pos.x, 0, pos.z);
    const inverse = !atBench && this.dt > 0 ? 1 / this.dt : 0;
    p.v.x = clamp((dest.x - p.p.x) * inverse, -2.7, 2.7);
    p.v.z = clamp((dest.z - p.p.z) * inverse, -2.7, 2.7);
    p.v.y = 0;
    Object.assign(p.p, dest);
    p.yaw = this.seat!.yaw + yaw;
    p.watch(null);
    const an = p.an;
    an.body = 'pe'; an.loop = ''; an.hold = ''; an.gl = an.gr = 0;
    an.piano = atBench ? { seat, notes: playing ? this.keys : empty, playing } : null;
  }

  private restore() {
    const { g, player, pianist, seat, startPos: p } = this;
    if (this.phase === 'idle' || !seat) return;
    this.phase = 'idle';
    player.an.piano = null;
    player.watch(null);
    if (g.player.me === player) {
      const w = g.player.walker;
      if (!player.down && !player.dead && !g.player.auto && g.predios.conves === 0) {
        w.place(p.x, p.y, p.z, this.startYaw);
        player.place(p.x, p.y, p.z, this.startYaw);
      }
      if (!player.down && !g.player.auto) w.enable(true);
      g.player.control = this.control;
    }
    if (pianist && !pianist.gone) {
      pianist.an.piano = null;
      pianist.watch(null);
      if (!pianist.down && !pianist.dead) {
        const { x, y, z } = seat.origin;
        pianist.place(x, y, z, seat.yaw);
        pianist.an.loop = 'toca';
      }
    }
    this.time = this.playingTime = 0;
  }

  dispose() {
    if (this.disposed) return;
    this.restore();
    this.disposed = true;
    const par = this.g.par;
    if (this.spectator && par?.posto === this.spectator) par.posto = null;
    if (this.g.predios.recital === this) this.g.predios.recital = null;
    if (this.g.cam.shot === this.shot) {
      this.g.cam.play(this.previous);
      this.g.cam.snap(this.cameraYaw);
    }
  }
}
