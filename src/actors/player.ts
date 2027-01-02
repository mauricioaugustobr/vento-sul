// The player: turns actions into walking, fighting, driving, flying, swimming and parachuting.
import { ENQUADRAMENTOS, VISTAS, saveSettings } from '../core/settings.ts';
import { proximoNivel } from '../game/enquadramento.ts';
import { approach, clamp, damp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import type { Game } from '../game/game.ts';
import { COISAS, COLETES, CLASSES, GUNS, ORDER, PINTURAS, atira, corpo, daClasse, gasta, leve, reserva, total, type Classe, type Coisa, type Colete, type Gun, type GunDef, type Muni, type Own } from '../game/weapons.ts';
import type { Txt } from '../core/i18n.ts';
import type { Input } from '../core/input.ts';
import { Heli, Plane } from '../physics/air.ts';
import { Bike } from '../physics/bike.ts';
import { Car } from '../physics/car.ts';
import { LAYER, mask, type Vec } from '../physics/world.ts';
import { VELAMES, RUN, Walker } from '../physics/walker.ts';
import type { Auto } from './auto.ts';
import { Boarding, PRESSA, exitAt, ladoDe, pierAt, room, standAt, wayIn } from './embarque.ts';
import { fora } from './solto.ts';
import { Person } from './person.ts';
import type { Outfit } from '../gfx/crowd.ts';
import { COPOS, GOLE, type Bebida } from './copo.ts';

type Entering = {
  a: Auto; seat: number; t: number;
  /** Approaching, getting in or getting out. */
  stage: 0 | 1 | 2;
  /** End of the car to walk around, and whether the seat has no door animation. */
  end: number; quick: boolean;
  /** Last accepted direction on the stick, null once released. */
  push?: number | null;
  /** Current stretch of the approach, remaining metres, seconds lost on the way. */
  leg?: number; d?: number; late?: number;
  reversing?: boolean; pausedDriver?: { person: Person; brain: Auto['brain'] };
};
const t: Vec = { x: 0, y: 0, z: 0 }, aim: Vec = { x: 0, y: 0, z: 0 };
export interface Carga { guns: [Gun, Own][]; gun: Gun; coletes: Partial<Record<Colete, number>>; colete: Colete | ''; coisas: Partial<Record<Coisa, number>> }
export class Player {
  g: Game; me: Person; walker: Walker; auto: Auto | null = null; enter: Entering | null = null; aiming = false; mouseFly = false; scopeFov = 44; gun: Gun = 'punho'; guns = new Map<Gun, Own>(); /** the weapon before this one, and the last one used of each kind */ antes: Gun = 'punho'; private ult: Partial<Record<Classe, Gun>> = {}; /** vests owned and what each still takes; the one being worn */ coletes: Partial<Record<Colete, number>> = {}; colete: Colete | '' = ''; /** weapon tried on in a shop */ vitrine: Gun | null = null; /** things in the bag */ coisas: Partial<Record<Coisa, number>> = {}; luz = false; /** seconds of endless breath */ pique = 0; money = 0; chute = false; stamina = 1; private cool = 0; /** seconds the mouse still points the plane */ private aponta = 0; /** seconds the bike has been waiting for its passenger */ private garupa = 0; private combo = 0; private comboT = 0; private reloadT = 0; private hold = 0; private regen = 0; private air = 0; breath = 1; hitT = 0; hitKill = false; hitHead = false; hurtT = 0; hurtDir = 0; control = true; /** the script holds the character still */ locked = false; near: { a: Auto; seat: number } | null = null; /** how far the stick is pushed */ stick = 0; private aimT: Person | null = null; lastAuto: Auto | null = null; stats = { km: 0, mortes: 0, prisoes: 0, ar: 0, saltos: 0, juvenal: 0, pacotes: 0, carinhos: 0, lanches: 0, upas: 0, fila: 0 }; private bang = 0; crouched = false; private runOn = false; filming = false; /** walks by itself to a point (cutscenes) */ script: { x: number; z: number; speed: number } | null = null; /** seconds left with the hands full */ busy = 0; /** pose of the arms that something else asks for */ grab: '' | 'escada' | 'trilhos' = ''; /** carries the ladder */ load = false; /** the mouse wheel is being used for something else, seconds */ wheel = 0;
  constructor(g: Game, id: string, x: number, y: number, z: number, yaw: number, outfit: Outfit) {
    this.g = g; this.me = new Person(g, id, x, y, z, yaw, outfit); this.me.tag = 'jogador'; g.people.push(this.me); g.crowd.hero = this.me.slot; this.guns.set('punho', { mag: 0, ammo: 0 }); this.walker = new Walker(g.phys, x, y, z, g.sea); this.walker.yaw = yaw; const w = this.walker;
    // A basic reserve is always available in flight. The saved chute flag
    // still describes the personal equipment in the backpack.
    w.hasChute = true;
    w.onLand = (v) => { this.me.an.impact(v); g.audio?.at('queda', w.p.x, w.p.y, w.p.z, sat(v / 14) * 0.8); if (v > 12.5) { this.me.hurt((v - 11) * 7.5, null, 'queda'); if (!this.me.dead && v > 14) this.tumble(w.v.x, 0, w.v.z, 3); g.cam.shake(0.6); } if (this.air > 0.35 && v > 6) g.input.rumble(0.4, 0.2, 90); }; w.onSplash = (v) => { g.fx.splash(w.p.x, w.water, w.p.z, 1.5 + v * 0.25); g.audio?.at('mergulho', w.p.x, w.p.y, w.p.z, sat(0.3 + v / 14)); if (v > 24) this.me.hurt((v - 22) * 4, null, 'queda'); };
    this.me.onHurt = (d, by) => { this.hurtT = 1; this.regen = 6; if (by) this.hurtDir = Math.atan2(by.p.x - this.me.p.x, by.p.z - this.me.p.z); g.cam.shake(Math.min(0.6, d * 0.02)); g.input.rumble(0.7, 0.5, 120); };
  }
  get x() { return this.me.p.x; } get y() { return this.me.p.y; } get z() { return this.me.p.z; }
  get pos() { return this.me.p; }
  give(gun: Gun, ammo = GUNS[gun].mag * 3) { const G = GUNS[gun], h = this.guns.get(gun); if (!h) this.guns.set(gun, G.modo === 'joga' ? { mag: 0, ammo: Math.min(G.max, ammo) } : { mag: Math.min(G.mag, ammo), ammo: Math.max(0, ammo - G.mag) }); else h.ammo = Math.min(G.max, h.ammo + ammo); this.g.hud?.weapon(); }
  /** Has it, and there is something left to throw. */
  serve(k: Gun): boolean { const o = this.guns.get(k); return !!o && (GUNS[k].modo !== 'joga' || o.ammo > 0); }
  pick(gun: Gun) { if (!this.guns.has(gun)) return; this.ult[GUNS[gun].classe] = gun; if (gun === this.gun) return; this.antes = this.gun; this.gun = gun; this.reloadT = 0; this.cool = Math.max(this.cool, 0.25); this.combo = 0; this.me.pinta = PINTURAS[this.guns.get(gun)!.tinta ?? 0]; if (this.me.item === GUNS[gun].prop) this.me.repinta(); this.g.audio?.ui('arma'); this.g.hud?.weapon(true); }
  cycle(d: number) { const own = ORDER.filter((q) => this.serve(q) && (!this.auto || leve(q) || q === 'punho')), i = own.indexOf(this.gun); if (own.length) this.pick(own[(i + d + own.length) % own.length]); }
  /** A number key: the last weapon used of that kind, and the next one on every further press. */
  classe(c: Classe) { const L = daClasse(c).filter((k) => this.serve(k)); if (!L.length) { this.g.audio?.ui('seco'); return; } const u = this.ult[c]; if (GUNS[this.gun].classe === c) this.pick(L[(L.indexOf(this.gun) + 1) % L.length]); else this.pick(u && L.includes(u) ? u : L[0]); }
  /** Loads another kind of ammunition; what was in the magazine goes back into the bag. */
  carrega(gun: Gun, t: Muni) { const o = this.guns.get(gun), G = GUNS[gun]; if (!o || !G.munis.includes(t) || (o.tipo ?? 'comum') === t) return; gasta(o, -o.mag); o.mag = 0; o.tipo = t; if (gun === this.gun && reserva(o) > 0) this.reload(); this.g.hud?.weapon(true); }
  private outraMuni() { const o = this.guns.get(this.gun)!, G = GUNS[this.gun], L = G.munis.filter((t) => t === 'comum' || (o.extra?.[t] ?? 0) > 0 || o.tipo === t); if (L.length < 2) { this.g.audio?.ui('seco'); return; } this.carrega(this.gun, L[(L.indexOf(o.tipo ?? 'comum') + 1) % L.length]); }
  /** Puts a vest on (or none). Each vest keeps what is left of it. */
  veste(c: Colete | '') { if (this.colete) this.coletes[this.colete] = this.me.armor; this.colete = c && this.coletes[c] !== undefined ? c : ''; this.me.armor = this.colete ? this.coletes[this.colete]! : 0; this.me.blinda = !!this.colete && COLETES[this.colete].todo; this.g.dir?.arruma(); }
  /** A new vest, or an old one repaired, and on it goes. */
  ganhaColete(c: Colete) { if (this.colete === c) this.me.armor = COLETES[c].max; this.coletes[c] = COLETES[c].max; this.veste(c); this.me.armor = COLETES[c].max; }
  /** Everything carried, as plain data, and back again. */
  carga(): Carga { if (this.colete) this.coletes[this.colete] = this.me.armor; return { guns: [...this.guns].map(([k, v]) => [k, { ...v, extra: { ...v.extra } }]), gun: this.gun, coletes: { ...this.coletes }, colete: this.colete, coisas: { ...this.coisas } }; }
  poe(c: Carga) { this.guns = new Map(c.guns.filter(([k]) => k in GUNS).map(([k, v]) => [k, { ...v, extra: { ...v.extra } }])); if (!this.guns.has('punho')) this.guns.set('punho', { mag: 0, ammo: 0 }); this.gun = this.guns.has(c.gun) ? c.gun : 'punho'; this.antes = 'punho'; this.me.pinta = PINTURAS[this.guns.get(this.gun)!.tinta ?? 0]; this.coletes = { ...c.coletes }; this.colete = ''; this.me.armor = 0; this.veste(c.colete); this.coisas = { ...c.coisas }; this.g.hud?.weapon(); }
  /** The drink in the hand, and the seconds until it is empty. */ copo: Bebida | '' = ''; private copoT = 0;
  /** Drinks something cold: life and breath at once, and the hand brings it to the mouth. */
  bebe(c: Bebida) {
    const m = this.me, w = this.walker, g = this.g; m.hp = Math.min(m.max, m.hp + COISAS[c].vida!); this.stamina = 1; g.audio?.at(c === 'jesuino' ? 'lata_abre' : 'canudo_fura', this.x, this.y + 1.3, this.z, 0.8, 1, 12); if (this.auto || w.mode !== 'chao' || m.down || m.dead) return;
    this.copo = c; this.copoT = GOLE + 0.55; m.an.copo = COPOS[c]; m.an.mesa = 0; m.an.goleT = -0.45; m.an.act = ''; this.cool = Math.max(this.cool, 0.9); g.combat.after(1.35, () => { if (this.copo === c) g.audio?.at('gole', this.x, this.y + 1.5, this.z, 0.7, 1, 8); });
  }
  /** Uses something from the bag. False when there is nothing to use it for. */
  usa(c: Coisa): boolean {
    const g = this.g, m = this.me, D = COISAS[c]; if (c === 'lanterna') { if (!this.coisas.lanterna) return false; this.luz = !this.luz; g.audio?.ui('clica'); return true; } if (c === 'celular') { g.hud?.open('celular'); return true; } if (c === 'paraquedas') return false; const n = this.coisas[c] ?? 0; if (!n || m.dead || m.down) return false; if (c === 'guaravila' || c === 'jesuino') { if (this.copo) return false; this.coisas[c] = n - 1; this.bebe(c); return true; } if (D.vida) { if (m.hp >= m.max - 0.5) return false; m.hp = Math.min(m.max, m.hp + D.vida); } if (c === 'guarana') { this.pique = 40; this.stamina = 1; } this.coisas[c] = n - 1;
    if (!this.auto) { m.an.play(c === 'coco' || c === 'guarana' ? 'bebe' : c === 'curativo' ? 'pega' : 'come'); this.cool = Math.max(this.cool, 0.9); } g.audio?.ui('compra'); return true;
  }
  /** Something for the bag. */
  guarda(c: Coisa, n = 1) { if (c === 'paraquedas') { this.chute = true; return; } this.coisas[c] = Math.min(COISAS[c].max, (this.coisas[c] ?? 0) + n); }
  hitmark(dead: boolean, head: boolean) { this.hitT = 0.22; this.hitKill = dead; this.hitHead = head; this.g.audio?.ui(dead ? 'abate' : 'acerto'); }
  /** Moves the player anywhere, on foot. */
  warp(x: number, y: number, z: number, yaw = this.me.yaw) { if (this.auto) this.leave(true); this.stopBoarding(); if (this.me.rag || this.me.frozen) { this.me.rag?.remove(); this.me.rag = null; this.me.frozen = false; } this.walker.enable(true); this.walker.place(x, y, z, yaw); this.me.place(x, y, z, yaw); this.me.an.body = 'pe'; this.g.cam.snap(yaw); }
  tumble(vx: number, vy: number, vz: number, spin = 2) { if (this.me.rag) return; if (this.auto) this.leave(true); this.stopBoarding(); this.walker.enable(false); this.me.fall(vx, vy, vz, spin, 1); this.aiming = false; }
  revive(x: number, y: number, z: number, yaw: number) { const m = this.me; m.rag?.remove(); m.rag = null; m.frozen = false; m.dead = false; m.hp = m.max; if (this.colete) this.coletes[this.colete] = 0; m.armor = 0; m.riseT = 0; m.an.act = ''; m.an.loop = ''; this.breath = 1; this.warp(x, y, z, yaw); }

  /** Goes on as somebody else, wherever that person is. */
  adopt(p: Person) {
    const o = this.me, w = this.walker, hook = o.onHurt; o.onHurt = null; o.an.aiming = false; o.an.crouch = 0; o.an.hold = ''; o.item = ''; o.watch(null); p.armor = o.armor; p.blinda = o.blinda; p.pinta = o.pinta; o.armor = 0; o.blinda = false; this.me = p; p.onHurt = hook; p.tag = 'jogador'; p.invincible = false; p.an.loop = ''; p.an.crouch = 0; p.an.aiming = false; p.an.hold = ''; p.item = ''; p.watch(null); this.g.crowd.hero = p.slot; this.aiming = false; this.crouched = false; this.near = null; this.reloadT = 0; this.combo = 0; this.auto = p.auto; if (p.auto) { p.auto.setHero(true); w.enable(false); } else { w.enable(true); w.place(p.p.x, p.p.y + 0.02, p.p.z, p.yaw); w.yaw = p.yaw; if (p.an.body === 'nado') w.mode = 'agua'; else if (!w.fits(p.p.x, p.p.y + 0.02, p.p.z)) { const q = fora(this.g, w.p); if (q) { w.place(q.x, q.y + 0.02, q.z, p.yaw); p.place(q.x, q.y + 0.02, q.z, p.yaw); } } }
  }

  // ---- vehicles
  private findAuto() {
    this.near = null;
    const w = this.walker;
    if (this.auto || this.enter || this.me.down || w.mode === 'queda' || w.mode === 'paraquedas' || w.mode === 'escada') return;
    let best = 4.2; // metres to either front door, including an approach from the bumper
    for (const a of this.g.autos) {
      if (a.gone || a.v.dead || a.dist > 14 + a.v.model.L || a.locked || Math.abs(a.v.b.p.y - w.p.y) > 3.2) continue;
      if (a.v.b.u.y < 0.35 && a.kind === 'carro') continue;
      const n = a.kind === 'moto' ? 1 : Math.min(2, a.seats.length);
      for (let i = 0; i < n; i++) {
        a.door(i, t);
        const d = Math.hypot(t.x - w.p.x, t.z - w.p.z) - (w.groundCar === a.v ? 3 : 0);
        if (d < best) { best = d; this.near = { a, seat: 0 }; }
      }
    }
  }
  /** Starts getting into a vehicle: first to the door, around the car if need be. */
  board(a: Auto, seat = 0) { if (this.enter || this.auto || this.me.down || a.gone || a.v.dead || !a.seats[seat]) return; if (a.kind === 'moto') this.lado(a); this.enter = { a, seat, t: 0, stage: 0, end: 0, quick: !wayIn(a, seat) || room(a, seat) < 0.5, push: this.pushing }; this.aiming = false; }
  /** Angle of the stick on the screen, null while it is at rest. */
  private get pushing() { const m = this.g.input.move(); return this.stick > 0.4 ? Math.atan2(m.x, m.y) : null; }
  /** Is there a wall on the way to this spot? A post leaves room beside it: a wall meets both shoulders. */
  private walled(x: number, z: number) {
    const p = this.walker.p, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
    if (d < 1e-5) return false;
    const ux = dx / d, uz = dz / d;
    return [-0.3, 0.3].every((s) => this.g.phys.ray(p.x + uz * s, p.y + 1, p.z - ux * s, ux, 0, uz, d));
  }
  /** Keep the original run, even around a bend. A new direction must point
   * towards the car (within one diagonal on the keyboard) to keep boarding. */
  private givesUp(e: Entering): boolean {
    const k = this.pushing, b = e.a.v.b.p, w = this.walker.p;
    if (k === null) { e.push = null; return false; }
    if (e.push != null && Math.abs(wrapPi(k - e.push)) < Math.PI / 4) return false;
    const toward = Math.atan2(b.x - w.x, b.z - w.z);
    if (Math.abs(wrapPi(this.g.cam.yaw - k - toward)) > Math.PI / 4) return true;
    e.push = k;
    return false;
  }
  /** Which side of a motorbike to get on from: where one stands, unless something is in the way there. */
  private lado(a: Auto) { const b = a.v.b, k = a.v as Bike; if (k.fallen || b.u.y < 0.8) k.raise(); ladoDe(a, this.walker.p); }
  // Keep the door transaction until the walker is released or the seat is taken.
  // Its cleanup (including a paused driver) must survive a cleared player command.
  private attachedDoor: Entering | null = null;
  private startDoor(e: Entering) {
    this.attachedDoor = this.enter = e;
    const out = e.stage === 2;
    new Boarding(this.me, e.a, e.seat, out, out ? 1.32 : PRESSA[wayIn(e.a, e.seat)!]);
  }
  /** The seat, animation and walking controller have separate lifetimes. Release
   * the door before a mission, fall or warp takes ownership of the character. */
  private stopBoarding() {
    const e = this.attachedDoor ?? this.enter, m = this.me, w = this.walker;
    if (!e) return;
    this.attachedDoor = this.enter = null;
    w.face = null; w.wish.x = w.wish.z = 0;
    m.boarding = null; m.an.into = null;
    if (e.quick && m.an.act === 'porta') m.an.act = '';
    if (!e.stage || e.quick) return;
    if (!e.a.gone) {
      if (e.stage === 1 || e.reversing) e.a.v.ctl.hand = false;
      if (e.pausedDriver && e.a.driver === e.pausedDriver.person && !e.a.brain) e.a.brain = e.pausedDriver.brain;
      e.a.setHero(false);
    }
    if (e.stage === 2 && !e.reversing) this.g.exited?.(e.a);
  }
  // A burst of taps on the same car is one request, even across a change of seat or HUD.
  private lastPress: Auto | null = null;
  private repeatTime = 0;
  get canCancelEntry() { return !!this.enter && this.enter.stage !== 2 && this.lastPress !== this.enter.a; }
  private vehiclePress(a: Auto) {
    const fresh = this.lastPress !== a;
    this.lastPress = a; this.repeatTime = 0.5;
    return fresh;
  }
  private entering(dt: number, pressed: boolean) {
    const e = this.enter!, w = this.walker, a = e.a, m = this.me, b = a.v.b, B = m.boarding;
    e.t += dt;
    const invalid = a.gone || a.v.dead || (a.kind === 'carro' && b.u.y < 0.35);
    if (!e.stage || e.quick) {
      if (invalid || pressed || (!e.stage && this.givesUp(e))) {
        this.lastPress = null; this.stopBoarding(); return;
      }
    } else {
      // The seat may have been released before the clip was interrupted.
      if (!B || B.a !== a || B.seat !== e.seat || B.out !== (e.stage === 2) ||
          invalid || e.t > Boarding.limit || B.stalled) {
        this.letGo(); return;
      }
      if (pressed && e.stage === 1) {
        B.reverse(); e.stage = 2; e.reversing = true; e.t = 0;
      } else if (pressed) B.rate = Math.max(B.rate, 2);
      if (e.stage === 2) {
        B.tick(dt);
        if (B.done || (B.clear && ((!e.reversing && pressed) || this.stick > 0.3))) this.letGo(B.end());
        return;
      }
      const c = a.v.ctl;
      c.gas = c.rev = c.steer = 0; c.hand = true;
      B.tick(dt);
      if (B.done || (B.seated && this.g.input.axes().y > 0.5)) {
        B.end(); c.hand = false; this.attachedDoor = this.enter = null; this.sitIn(a, e.seat, true);
      }
      return;
    }
    if (e.stage === 0) {
      // in the frame of the car: straight to the door, or round the nearer end when standing on the other side
      const hw = Math.min(a.v.model.W, 2.6) / 2 + 0.5, hl = a.v.model.L / 2 + 0.5, dx = w.p.x - b.p.x, dz = w.p.z - b.p.z, lx = dx * b.l.x + dz * b.l.z, lz = dx * b.f.x + dz * b.f.z, st = e.quick ? null : standAt(a, e.seat); let sx: number, sz: number; if (st) { sx = st.x; sz = st.z; } else { const pier = w.mode === 'chao' && pierAt(a, e.seat); if (pier) Object.assign(t, pier); else a.door(e.seat, t); const qx = t.x - b.p.x, qz = t.z - b.p.z; sx = qx * b.l.x + qz * b.l.z; sz = qx * b.f.x + qz * b.f.z; if (Math.abs(lx + sx) < Math.abs(lx - sx) && a.kind !== 'barco') sx = -sx; }
      let gx = sx, gz = sz;
      // Start turning just before the corner, allowing for the runner's momentum.
      const sd = Math.sign(sx) || 1, turn = 0.09 * Math.hypot(w.v.x - b.v.x, w.v.z - b.v.z);
      if (st && a.kind === 'carro' && lx * sd < hw * 0.55) {
        if (!e.end) e.end = lz + sz > 0 ? 1 : -1;
        const beforeCorner = lz * e.end < hl - 0.15 - turn;
        gx = beforeCorner ? (lx < 0 ? -1 : 1) * Math.max(hw, Math.abs(lx) * 0.6) : sd * hw;
        gz = e.end * hl;
      } else if (st && Math.abs(lz) > hl && lx * sd < (a.kind === 'moto' ? hw * 0.4 : hw - turn)) {
        gx = sd * hw; gz = Math.sign(lz) * hl;
      }
      const ex = gx - lx, ez = gz - lz, d = Math.hypot(ex, ez), last = gx === sx && gz === sz;
      const D = Math.hypot(sx - lx, sz - lz);
      const ux = (ex * b.l.x + ez * b.f.x) / (d || 1), uz = (ex * b.l.z + ez * b.f.z) / (d || 1);
      w.face = st && last && d < 1.1 ? b.yaw() + st.yaw : null;
      // Time lost piles up while the door comes no closer; a brisk walk makes up for it.
      const leg = last ? 0 : gx * sd < 0 ? 1 : 2;
      const progress = Math.max(0, (e.d ?? d) - d);
      if (e.t >= 0.3 && e.leg === leg) e.late = Math.max(0, (e.late ?? 0) + dt - progress);
      e.leg = leg; e.d = d;
      const late = e.late ?? 0;
      // With a post or a bin on the very spot, a step short of it will do.
      const reach = late > 0.8 || e.t > (a.kind === 'moto' ? 1.4 : 4.5) ? 1.4 : late > 0.25 ? 1 : 0;
      const near = e.quick ? D < 0.5 || e.t > 1.5 || Math.hypot(dx, dz) < 0.9 : (last && d < 0.34) || D < reach;
      if (near && !this.walled(b.p.x + sx * b.l.x + sz * b.f.x, b.p.z + sx * b.l.z + sz * b.f.z)) {
        e.stage = 1; e.t = 0; w.wish.x = w.wish.z = 0; w.face = null;
        if (e.quick) {
          m.an.play('porta'); this.g.audio?.at('porta', w.p.x, w.p.y, w.p.z, 0.6);
        } else {
          if (a.driver && a.brain) e.pausedDriver = { person: a.driver, brain: a.brain };
          a.brain = null; w.enable(false); a.setHero(true);
          this.startDoor(e);
        }
      } else if (e.t > 6 || (e.quick ? e.t > 1.5 : late > 1)) this.stopBoarding();
      else {
        // Something is in the way: step round it, on the side away from the car first.
        const s = last ? Math.min(6, 1 + 4.6 * Math.sqrt(d)) : 6, n = late > 0.15 ? (late < 0.6 ? 3 : -3) * (Math.sign(uz * dx - ux * dz) || 1) : 0;
        w.wish.x = ux * s + uz * n + b.v.x; w.wish.z = uz * s - ux * n + b.v.z;
      }
      return;
    }
    if (e.quick) {
      w.wish.x = b.v.x; w.wish.z = b.v.z; w.face = Math.atan2(b.p.x - w.p.x, b.p.z - w.p.z);
      if (e.t > (a.kind === 'moto' ? 0.16 : 0.32)) {
        if (a.who[e.seat]) this.g.eject(a, e.seat, m);
        this.enter = null; w.face = null; this.sitIn(a, e.seat);
      }
    }
  }
  /** Restore movement in one step, even when the animation no longer exists. */
  private letGo(pose?: Vec & { yaw: number }) {
    const { a, seat } = (this.attachedDoor ?? this.enter)!, m = this.me, w = this.walker;
    const { x, y, z } = exitAt(a, seat, pose), yaw = pose?.yaw ?? a.v.b.yaw(), h = yaw / 2;
    this.stopBoarding();
    m.an.r.rebase(x, y + 0.02, z, [0, Math.sin(h), 0, Math.cos(h)]);
    w.enable(true); w.place(x, y + 0.02, z, yaw); m.place(x, y + 0.02, z, yaw);
    m.an.body = 'pe'; m.an.ease(0.3);
  }
  sitIn(a: Auto, seat = 0, gentle = false) {
    const m = this.me, g = this.g; this.stopBoarding(); if (this.auto) this.leave(true); if (m.rag) { m.rag.remove(); m.rag = null; } if (a.kind === 'moto' && ((a.v as Bike).fallen || a.v.b.u.y < 0.6)) (a.v as Bike).raise(); this.walker.enable(false); m.an.loop = ''; m.an.crouch = 0; this.crouched = false; m.an.aiming = false; m.an.ease(gentle ? 0.25 : a.kind === 'carro' ? 0.08 : 0.42); /* nobody stands up through the roof */ a.board(m, seat); this.auto = a; this.lastAuto = a; a.setHero(true); if (a.role === 'parado' || a.role === 'transito') { a.stolen = !g.owned(a) && !(a.kind === 'barco' && a.tag === 'patio'); a.role = 'jogador'; } a.brain = null; a.keep = true; if ('fine' in a.v) (a.v as { fine: boolean }).fine = true; a.v.assist = this.assist(a); if (a.kind === 'moto') (a.v as Bike).onThrow = (dv) => { if (this.auto === a) { const v = a.v.b.v, u = a.v.b.f; this.tumble(v.x + u.x * 1.5, v.y + 2.4, v.z + u.z * 1.5, 5); if (dv > 9) m.hurt((dv - 8) * 3, null, 'queda'); } }; if (!gentle) g.audio?.at('portafecha', a.v.b.p.x, a.v.b.p.y, a.v.b.p.z, 0.7); g.entered?.(a); if (a.kind === 'aviao') { g.cam.pitch = 0.02; g.cam.yaw = a.v.b.yaw(); } if (seat === 0 && (a.kind === 'aviao' || a.kind === 'heli')) this.dicaVoo(a.kind);
  }
  private dicas = { aviao: 0, heli: 0 };
  /** How to fly, told the first times one takes the stick. */
  private dicaVoo(k: 'aviao' | 'heli') {
    const g = this.g; if (this.dicas[k]++ > 1 || g.dir?.run || !g.hud) return; const d = g.input.device, L: Record<string, Txt[]> = {
      heli: [['{frente} vai para a frente e o mouse vira. {subir} sobe e {descer} desce. Solte tudo: ele para no ar e mantém a altura.', '{frente} flies forward and the mouse turns. {subir} goes up and {descer} goes down. Let go of everything: it stops in the air and keeps its height.', '{frente} avanza y el ratón gira. {subir} sube y {descer} baja. Suelta todo: se detiene en el aire y mantiene la altura.'], ['O direcional leva para a frente, para trás e vira. Os botões de cima e de baixo mudam a altura. Solte tudo: ele para no ar.', 'The stick flies forward, back and turns. The up and down buttons change the height. Let go of everything: it stops in the air.', 'El stick avanza, retrocede y gira. Los botones de arriba y abajo cambian la altura. Suelta todo: se detiene en el aire.']],
      aviao: [['Segure {frente} e ele decola sozinho. {esquerda} e {direita} fazem a curva, {subir} sobe e {descer} desce; o mouse também aponta o caminho. Solte tudo e ele segue reto.', 'Hold {frente} and it takes off by itself. {esquerda} and {direita} turn, {subir} climbs and {descer} descends; the mouse points the way too. Let go of everything and it flies straight on.', 'Mantén {frente} y despega solo. {esquerda} y {direita} giran, {subir} sube y {descer} baja; el ratón también señala el camino. Suelta todo y sigue recto.'], ['Mais potência e ele decola sozinho. O direcional faz a curva, sobe e desce. Solte tudo e ele segue reto.', 'More throttle and it takes off by itself. The stick turns, climbs and descends. Let go of everything and it flies straight on.', 'Más potencia y despega solo. El stick gira, sube y baja. Suelta todo y sigue recto.']] }; g.hud.hint(L[k][d === 'teclado' ? 0 : 1], 11);
  }
  assist(a: Auto) { const s = this.g.set; return a.kind === 'aviao' || a.kind === 'heli' ? (s.flightAssist ? 1 : 0) : s.driveAssist; }
  leave(quiet = false) {
    const a = this.auto, m = this.me, g = this.g; if (!a) return; if (!quiet && !a.gone && wayIn(a, m.seat) && a.v.speedAbs < 2.4 && a.v.b.u.y > 0.8 && !a.v.dead && !m.down && room(a, m.seat) > 0.55 && !g.sea.isWater(a.v.b.p.x, a.v.b.p.z)) { const s = m.seat; a.empty(m); this.auto = null; if ('fine' in a.v) (a.v as { fine: boolean }).fine = false; if (a.kind === 'moto') (a.v as Bike).onThrow = null; a.v.engineOn = false; a.v.ctl.hand = true; this.mouseFly = false; g.input.flying = false; this.startDoor({ a, seat: s, t: 0, stage: 2, end: 0, quick: false }); return; }
    const v = a.v.b.v, sp = a.v.speedAbs, yaw = a.v.b.yaw();
    const fast = !quiet && (a.kind === 'carro' || a.kind === 'moto') && sp > 7;
    const { x, y, z, high, dock } = exitAt(a, m.seat);
    a.empty(m); this.auto = null;
    if (!a.gone) a.setHero(false);
    if ('fine' in a.v && a.kind !== 'aviao') (a.v as { fine: boolean }).fine = false;
    if (a.kind === 'moto') (a.v as Bike).onThrow = null;
    if (sp < 3 && high < 2) a.v.engineOn = false;
    this.mouseFly = false; g.input.flying = false;
    if (m.down) { this.walker.enable(false); g.exited?.(a); return; }
    const w = this.walker;
    w.enable(true); w.place(x, y + 0.02, z, yaw); m.place(x, y + 0.02, z, yaw);
    w.v.x = dock ? 0 : v.x; w.v.y = high > 2 ? v.y : 0; w.v.z = dock ? 0 : v.z;
    if (high > 2) w.mode = 'ar';
    m.an.ease(0.35);
    if (!quiet) g.audio?.at('portafecha', x, y, z, 0.6);
    g.exited?.(a);
    if (fast) { this.tumble(v.x * 0.9, 1.2, v.z * 0.9, 4); m.hurt(clamp((sp - 8) * 1.6, 2, 45), null, 'queda'); }
    if (high > 14) { this.stats.saltos++; w.mode = 'queda'; }
  }

  // ---- per frame, before physics
  think(dt: number) {
    const g = this.g, I = g.input, m = this.me, w = this.walker, free = this.control && !this.locked && !g.cam.shot && !g.cam.free; this.cool -= dt; this.hitT -= dt; this.hurtT = Math.max(0, this.hurtT - dt * 1.4); this.comboT -= dt; if (this.comboT < 0) this.combo = 0; this.health(dt); const mv = free ? I.move() : { x: 0, y: 0 }; this.stick = Math.hypot(mv.x, mv.y); this.findAuto();
    if (this.lastPress && (this.repeatTime -= dt) <= 1e-6) this.lastPress = null;
    const f = free && I.hits('veiculo');
    // A fall or an external seat change can detach the person before Player is notified.
    if (!this.auto && m.auto && !this.enter && !m.down) {
      this.auto = m.auto; w.enable(false); this.near = null;
    }
    if (this.auto && (this.auto.gone || m.auto !== this.auto || this.auto.who[m.seat] !== m)) this.leave(true);
    if (m.down) { this.stopBoarding(); this.fallen(dt); return; }
    if (this.attachedDoor && this.attachedDoor !== this.enter) { this.letGo(); return; }
    if (this.enter) {
      // Repeated taps may still speed up a departure.
      this.entering(dt, f && (this.vehiclePress(this.enter.a) || this.enter.stage === 2));
      return;
    }
    if (m.riseT > 0) { w.wish.x = w.wish.z = 0; this.aiming = m.an.aiming = false; m.an.hold = ''; m.item = ''; if (m.riseT < 0.55 && this.stick > 0.5) { m.riseT = 0; m.an.act = ''; m.an.ease(0.3); } else return; }
    if (this.auto) {
      if (this.auto.v instanceof Car) this.auto.v.playerDriving = free && m.seat === 0;
      this.drive(dt, free);
      // Both keys may arrive in the same frame at a low frame rate.
      if (free && !this.auto && w.mode === 'queda' && I.hits('pular')) w.press();
      return;
    }
    this.busy -= dt; if (this.copo && ((this.copoT -= dt) <= 0 || (free && this.copoT < GOLE && (I.held('atacar') || I.held('mirar'))))) this.copo = '';
    // The jumping school may still be fading in after the player has leapt.
    if (free && this.busy > 0 && w.mode === 'queda' && I.hits('pular')) w.press();
    if (!free || this.busy > 0) { w.wish.x = w.wish.z = 0; if (this.busy <= 0) w.face = null; w.steer = w.brake = 0; this.aiming = false; m.an.aiming = false; this.crouched = false; const q = this.script; if (q) { const dx = q.x - w.p.x, dz = q.z - w.p.z, d = Math.hypot(dx, dz), v = Math.min(q.speed, d * 2.4 + 0.3); if (d < 0.3) this.script = null; else { w.wish.x = (dx / d) * v; w.wish.z = (dz / d) * v; } } if (this.busy > 0 || g.cam.shot) { m.an.hold = this.grab; m.item = ''; } else this.arms(); return; }
    if (f && this.near && !g.empina.on && this.vehiclePress(this.near.a)) { if (this.load) g.escadas.hands(this.near.a); this.board(this.near.a); return; } if (g.empina.on) { /* flying a kite: the feet stay, the hands work */ w.wish.x = w.wish.z = 0; w.steer = w.brake = 0; w.dive = 0; w.face = g.empina.rumo; this.aiming = false; this.crouched = false; m.an.aiming = false; m.an.crouch = 0; m.an.hold = 'pipa'; m.item = 'carretilha'; this.stamina = approach(this.stamina, 1, dt * 0.16); this.zoomKeys(); return; } const cy = g.cam.yaw, fx = Math.sin(cy), fz = Math.cos(cy), mode = w.mode, foot = mode === 'chao' || mode === 'ar'; this.wheel -= dt;
    if (mode === 'escada' && w.stair) { w.wish.x = w.wish.z = 0; w.stair.rise = clamp(mv.y, -1, 1); w.stair.fast = I.held('correr'); if (I.hits('pular')) w.press(); this.aiming = false; this.crouched = false; m.an.aiming = false; m.an.crouch = 0; m.an.hold = ''; m.item = ''; this.zoomKeys(); return; }
    // walking is the rule; only the run key makes anybody run, and it never switches itself on and off
    if (g.set.toggleRun || I.device === 'gamepad' || I.device === 'toque') { if (I.hits('correr')) this.runOn = !this.runOn; if (this.stick < 0.1) this.runOn = false; } else this.runOn = I.held('correr'); const run = this.runOn && this.stick > 0.3 && !this.crouched; if (this.pique > 0) { this.pique -= dt; this.stamina = 1; } else this.stamina = approach(this.stamina, run && foot && !this.load ? 0 : 1, dt * (run && foot ? 0.042 * (g.predios.dentro ? 1 : g.env.ar.desgaste) / (1 + .02 * Math.min(15, g.dir?.save.treinos?.[m.id === 'teo' ? 'teo' : 'nando'] ?? 0)) : 0.16)); if (I.hits('abaixar') && foot) this.crouched = !this.crouched; if (!foot || this.load) this.crouched = false; m.an.crouch = this.crouched ? 1 : 0;
    // The touch button already toggles its held state on each tap.
    if (g.set.toggleAim && I.device !== 'toque') { if (I.hits('mirar')) this.aiming = !this.aiming; } else this.aiming = I.held('mirar'); if (!foot || this.load || this.gun === 'punho' || (corpo(this.gun) && this.gun !== 'chinelo')) this.aiming = false; const G = GUNS[this.gun]; const s = this.aiming ? (this.crouched ? 1.3 : 2.1) : this.crouched ? 1.5 : run ? (this.load ? RUN.jog * 0.82 : lerp(RUN.cansa, RUN.sprint, smooth(0, 0.3, this.stamina)) * (this.colete && m.armor > 0 ? 1 - COLETES[this.colete].peso : 1)) : mode === 'agua' ? RUN.jog : this.load ? RUN.walk * 0.92 : RUN.walk; const k = this.stick > 0.05 ? s * (run ? 1 : sat(this.stick * 1.2)) : 0, l = this.stick || 1, ux = (fx * mv.y - fz * mv.x) / l, uz = (fz * mv.y + fx * mv.x) / l; w.wish.x = ux * k; w.wish.z = uz * k;
    const ar = g.env.ar;
    if (ar.frente && ar.velocidade > 7 && foot && k > 0 && !g.predios.dentro) {
      // Resistência ou impulso na direção da passada, sem arrastar quem está parado.
      const efeito = (ux * ar.dx + uz * ar.dz) * smooth(7, 26, ar.velocidade);
      const fator = 1 + efeito * (efeito < 0 ? 0.23 : 0.12) * (this.crouched ? 0.55 : 1);
      w.wish.x *= fator; w.wish.z *= fator;
    }
    if (I.hits('pular')) {
      if (mode === 'queda' || mode === 'paraquedas') w.press();
      else if (this.crouched) this.crouched = false;
      else if (!this.load) w.press();
    }
    w.dive = mode === 'agua' ? (I.held('abaixar') ? 1 : 0) : mode === 'queda' || mode === 'paraquedas' ? sat(mv.y) : 0; w.steer = -mv.x; w.brake = sat(-mv.y); const shooting = this.arms(); w.face = this.aiming || shooting ? cy : null; if (this.load) m.an.aiming = false; else if (mode !== 'queda' && mode !== 'paraquedas') this.weapons(dt, G); m.an.asas = w.asas; this.zoomKeys();
    if (this.stick > 0.2) g.debris.kick(w.p.x, w.p.y, w.p.z, w.v.x, w.v.z);
  }
  private zoomKeys() {
    const g = this.g;
    if (g.predios.cabine || g.cam.free || g.cam.shot || g.cam.montado) return;
    if (g.input.hits('enquadrar')) {
      const nivel = proximoNivel(g.set, !!this.me.auto);
      saveSettings(g.set);
      g.hud?.toast(['Câmera', 'Camera', 'Cámara'], ENQUADRAMENTOS[nivel], 'camera');
    } else if (g.input.hits('camera')) {
      const v = VISTAS[(VISTAS.findIndex(v => v.id === g.set.camera) + 1) % VISTAS.length];
      g.set.camera = v.id;
      saveSettings(g.set);
      g.cam.glide(.35);
      g.hud?.toast(['Câmera', 'Camera', 'Cámara'], v.name, 'camera');
    }
  }
  /** Health comes back slowly up to half; breath runs out under water. */
  private health(dt: number) {
    const m = this.me, w = this.walker; this.regen -= dt; if (this.regen < 0 && !m.dead && m.hp < m.max * 0.5) m.hp = Math.min(m.max * 0.5, m.hp + dt * 3.2);
    const sub = !this.auto && w.mode === 'agua' && w.water - w.p.y > 1.75;
    const flooded = this.auto && this.auto.kind !== 'barco' && this.auto.v.flood > 0.9;
    this.breath = approach(this.breath, sub || flooded ? 0 : 1, dt * (flooded ? 0.06 : sub ? 0.03 : 0.4));
    if (this.breath <= 0) m.hurt(dt * 9, null, 'agua');
  }
  private fallen(dt: number) { const m = this.me, r = m.rag; if (m.dead || !r) return; if (r.still > 0.45 || (m.downT > 1.1 && this.stick > 0.5 && r.still > 0.1) || m.downT > 6 || (r.inWater && m.downT > 0.7)) { const wet = r.inWater; m.rise(); this.walker.enable(true); this.walker.place(m.p.x, wet ? m.p.y - 0.4 : m.p.y, m.p.z, m.yaw); this.walker.yaw = m.yaw; } void dt; }

  /** the trolley being pushed */ carrinho: '' | 'carr_gb' | 'carr_gc' = '';
  private arms(): boolean { if (this.carrinho) { this.me.an.hold = 'carrinho'; this.me.item = this.carrinho; return false; } if (this.me.an.hold === 'carrinho') { this.me.an.hold = ''; this.me.item = ''; } if (this.copo && this.walker.mode !== 'chao') this.copo = ''; if (this.copo) { this.me.an.hold = 'copo'; this.me.item = ''; return false; } if (this.me.an.hold === 'copo') this.me.an.hold = ''; if (this.vitrine) { const V = GUNS[this.vitrine]; this.me.an.hold = V.hold; this.me.item = V.prop; return false; } if (this.grab) { this.me.an.hold = this.grab; this.me.item = ''; return false; } const G = GUNS[this.gun], an = this.me.an, w = this.walker, busy = this.filming, fone = !!this.g.apagao?.linha && !this.aiming && w.mode === 'chao'; if (fone && !busy) { an.hold = 'ligar'; this.me.item = ''; return false; } if (an.hold === 'ligar' || an.hold === 'joga' || an.hold === 'lanterna' || an.hold === 'pipa') an.hold = ''; if (this.foraDaMao()) { an.hold = ''; this.me.item = ''; return this.bang > 0; } if (this.luz && !busy && this.gun === 'punho' && (w.mode === 'chao' || w.mode === 'ar')) { an.hold = 'lanterna'; this.me.item = 'lanterna_m'; return this.bang > 0; } /* the hand holds what was chosen and nothing else: with the fists, nothing at all */ an.hold = busy ? 'filmar' : w.mode === 'chao' || w.mode === 'ar' ? G.hold : ''; this.me.item = !busy && an.hold ? G.prop : ''; return this.bang > 0; }
  /** The hand is empty for a moment: thrown away, or the flip-flop still on its way back. */
  private foraDaMao(): boolean { const G = GUNS[this.gun]; return this.vazia > 0 || (this.gun === 'chinelo' && this.g.arsenal.fora(this.me)) || (G.modo === 'joga' && !this.serve(this.gun)); }
  private vazia = 0;
  /** Where the crosshair points; soft magnetism towards people. */
  aimPoint(dt: number): Vec {
    const g = this.g, c = g.cam, G = GUNS[this.gun], d = c.dir, back = c.first ? 0 : Math.max(0, (this.me.p.x - c.pos.x) * d.x + (this.me.p.z - c.pos.z) * d.z) * 0.9, ox = c.pos.x + d.x * back, oy = c.pos.y + d.y * back, oz = c.pos.z + d.z * back; const as = g.set.aimAssist * (g.input.device === 'teclado' ? 0.55 : 1.25) * (G.luneta ? 0.35 : 1); this.aimT = null;
    if (as > 0 && G.pellets) { let best = 0.05 * (1 + as * 0.6), bx = 0, by = 0, bz = 0; for (const p of g.people) { if (p === this.me || p.dead || p.gone || !g.hostile(p)) continue; p.chest(t); const ex = t.x - ox, ey = t.y - oy, ez = t.z - oz, l = Math.hypot(ex, ey, ez); if (l > G.range || l < 1) continue; const cos = (ex * d.x + ey * d.y + ez * d.z) / l, a = Math.acos(clamp(cos, -1, 1)), lim = best + 0.12 / l; if (a < lim && !g.phys.ray(ox, oy, oz, ex / l, ey / l, ez / l, l - 0.4)) { best = a; this.aimT = p; bx = ex / l; by = ey / l; bz = ez / l; } } if (this.aimT && this.aiming) { const yaw = Math.atan2(bx, bz), pit = Math.asin(by), k = damp(as * 3.2, dt); c.yaw = wrapPi(c.yaw + wrapPi(yaw - c.yaw) * k); c.pitch += (pit - c.pitch) * k; } if (this.aimT && as > 0.4) { const l = Math.min(1, as) * 0.75, x = lerp(d.x, bx, l), y = lerp(d.y, by, l), z = lerp(d.z, bz, l), n = Math.hypot(x, y, z), h = g.combat.cast(ox, oy, oz, x / n, y / n, z / n, 220, this.me, this.auto); aim.x = h.x; aim.y = h.y; aim.z = h.z; return aim; } }
    const h = g.combat.cast(ox, oy, oz, d.x, d.y, d.z, 220, this.me, this.auto); aim.x = h.x; aim.y = h.y; aim.z = h.z; this.mirado = h.kind === 'nada' ? 0 : h.t; if (!this.aimT && h.who && !h.who.dead) this.aimT = h.who; return aim;
  }
  /** metres to what the crosshair points at, 0 for the sky */ mirado = 0; /** magnification of the scope as a field of view */ lente = 9;
  get target() { return this.aimT; }
  /** The run key is on. */
  get correndo() { return this.runOn; }
  /** Looks through a scope right now. */
  get luneta(): boolean { return this.aiming && !this.auto && !!GUNS[this.gun].luneta && this.me.an.aimW > 0.85 && this.reloadT <= 0; }
  /** Number keys, wheel, quick swap and ammunition key. */
  private escolhe(I: Input) {
    for (let i = 0; i < CLASSES.length; i++) if (I.hits(('arma' + (i + 1)) as 'arma1')) this.classe(CLASSES[i].id); if (I.hits('ultima')) { const k = this.serve(this.antes) ? this.antes : 'punho'; this.pick(k === this.gun ? 'punho' : k); } if (I.hits('municao')) this.outraMuni(); if (this.aiming && GUNS[this.gun].luneta) { if (I.hits('arma-')) this.lente = Math.max(4, this.lente / 1.5); if (I.hits('arma+')) this.lente = Math.min(20, this.lente * 1.5); } else if (this.wheel <= 0) { if (I.hits('arma+')) this.cycle(1); if (I.hits('arma-')) this.cycle(-1); }
  }
  private weapons(dt: number, G0: GunDef) {
    const g = this.g, I = g.input, m = this.me, an = m.an; this.escolhe(I); const gun = this.gun, own = this.guns.get(gun)!, G = GUNS[gun]; void G0; this.vazia -= dt; this.bang = Math.max(0, this.bang - dt); an.aiming = this.aiming || this.bang > 0; if (this.filming) return; const fire = G.auto ? I.held('atacar') : I.hits('atacar'), gunny = atira(gun);
    this.scopeFov = G.luneta ? this.lente : G.zoom; if (this.aiming || this.bang > 0 || (fire && gunny)) { const p = this.aimPoint(dt); m.aimAt(p); if (this.aiming && this.aimT && (gunny || G.modo === 'joga')) g.threat(this.aimT, dt); } this.recarga(dt, G, own);
    if (gunny) { this.dispara(dt, G, own, fire, I.hits('recarregar')); return; } if (G.modo === 'joga') { this.arremessa(G, own, fire); return; }
    if (gun === 'chinelo' && this.aiming) { if (fire && this.cool <= 0 && !an.busy && !g.arsenal.fora(m)) { this.cool = 0.9; this.bang = 0.7; an.play('lanca'); g.combat.after(0.27, () => { if (!m.down && !this.auto) g.arsenal.lanca(m, 'chinelo', this.aimPoint(0)); }); } return; }
    if (fire && this.cool <= 0 && !an.busy && !this.foraDaMao()) {
      const bat = G.modo === 'golpe', forte = gun === 'taco', curto = gun === 'chinelo' || gun === 'martelo'; this.cool = G.rate; const n = this.combo % 3; an.play(forte ? 'taco' : curto ? 'chinelada' : bat ? 'golpe' : (['soco1', 'soco2', 'soco3'] as const)[n]); this.combo++; this.comboT = 1.1; g.audio?.at('vento', m.p.x, m.p.y + 1.3, m.p.z, 0.4, forte ? 0.7 : bat ? 0.9 : 1.1); this.lunge(); const pesado = bat && !curto && gun !== 'facao';
      g.combat.after(forte ? 0.24 : curto ? 0.16 : bat ? 0.19 : n === 2 ? 0.26 : 0.17, () => { if (m.down) return; const q = g.combat.melee(m, G.range, G.dmg * (n === 2 && !bat ? 1.6 : 1), pesado || n === 2, bat ? G.snd : undefined, G.tom); if (q) g.crime('agressao', m); });
    }
  }
  private recarga(dt: number, G: GunDef, own: Own) { if (this.reloadT <= 0) return; this.reloadT -= dt; if (this.reloadT > 0) return; const n = Math.min(G.mag - own.mag, reserva(own)); own.mag += n; gasta(own, n); this.g.hud?.weapon(); }
  private dispara(dt: number, G: GunDef, own: Own, fire: boolean, again: boolean) {
    const g = this.g, m = this.me, an = m.an, gun = this.gun; if (again && own.mag < G.mag && reserva(own) > 0 && this.reloadT <= 0) this.reload(); if (!fire || this.cool > 0 || this.reloadT > 0) return; if (own.mag <= 0) { if (reserva(own) > 0) this.reload(); else if (own.tipo && own.tipo !== 'comum' && own.ammo > 0) this.carrega(gun, 'comum'); else { g.audio?.ui('seco'); this.cool = 0.3; } return; }
    if (an.aimW < 0.55) { this.bang = 0.5; this.hold += dt; this.cool = 0.02; an.aiming = true; if (an.aimW < 0.35 && this.hold < 0.25) return; } this.hold = 0; own.mag--; this.cool = G.rate; this.bang = 0.7; const mv = this.walker.speed; g.combat.shoot(m, gun, this.aimPoint(0), { spread: (this.aiming ? 0.55 : 2.1) * (1 + mv * 0.18) * (this.crouched ? 0.7 : 1), tipo: own.tipo });
    g.cam.pitch += G.kick * (0.7 + g.rnd() * 0.5) * (this.aiming ? 0.8 : 1); g.cam.yaw += (g.rnd() - 0.5) * G.kick * 0.7; g.cam.shake(G.kick * 7); g.input.rumble(0.35, 0.5, 60); g.hud?.weapon(); if (gun !== 'sinal') g.crime(own.tipo === 'borracha' ? 'agressao' : 'tiro', m);
  }
  private arremessa(G: GunDef, own: Own, fire: boolean) {
    const g = this.g, m = this.me, an = m.an, gun = this.gun as 'granada'; if (!own.ammo) { if (!an.busy && this.vazia <= 0) this.pick(this.serve(this.antes) ? this.antes : 'punho'); return; } if (this.aiming && !an.busy && this.cool <= 0) g.arsenal.previa(m, gun, this.aimPoint(0)); if (!fire || this.cool > 0 || an.busy) return;
    this.cool = G.rate + 0.35; this.bang = 0.95; an.play('lanca'); if (gun === 'granada') g.audio?.at('pino', m.p.x, m.p.y + 1.3, m.p.z, 0.6, 1, 20); g.combat.after(0.29, () => { if (m.down || this.auto || !own.ammo || this.me !== m) return; g.arsenal.lanca(m, gun, this.aimPoint(0)); own.ammo--; this.vazia = 0.42; g.hud?.weapon(); if (gun === 'granada') g.crime('ameaca', m); });
  }
  /** Steps towards the closest opponent so that punches connect. */
  private lunge() { const g = this.g, m = this.me; let best: Person | null = null, bd = 2.6; for (const p of g.people) { if (p === m || p.dead || p.gone || p.auto) continue; const dx = p.p.x - m.p.x, dz = p.p.z - m.p.z, d = Math.hypot(dx, dz), c = (dx * Math.sin(g.cam.yaw) + dz * Math.cos(g.cam.yaw)) / (d || 1); if (d < bd && c > 0.2) { bd = d; best = p; } } if (best) { const y = Math.atan2(best.p.x - m.p.x, best.p.z - m.p.z); this.walker.yaw = m.yaw = y; if (bd > 1) { this.walker.v.x += Math.sin(y) * 3.4; this.walker.v.z += Math.cos(y) * 3.4; } } }
  private reload() { const G = GUNS[this.gun]; this.reloadT = G.reload; this.me.an.play('recarrega'); this.g.audio?.at(G.rec ?? 'recarga', this.x, this.y + 1.2, this.z, 0.7, clamp(1.35 / G.reload, 0.8, 1.15)); }
  get reloading() { return this.reloadT > 0 ? 1 - this.reloadT / GUNS[this.gun].reload : 0; }

  private drive(dt: number, free: boolean) {
    const g = this.g, I = g.input, a = this.auto!, v = a.v, c = v.ctl, k = a.kind, m = this.me, air = k === 'aviao' || k === 'heli'; I.flying = air; if (free && I.hits('veiculo') && this.vehiclePress(a)) { if (g.dir?.taxi?.embarcado) g.dir.taxi.parar(); else this.leave(); return; } if (v.dead) { this.leave(true); m.hurt(200, null, 'explosao'); return; } if (free) this.zoomKeys(); v.assist = this.assist(a); if (m.seat !== 0) return; const ax = free ? I.axes() : { x: 0, y: 0 }; c.hand = false; c.pitch = c.roll = c.yaw = c.lift = 0; if (!free && a.brain) return; if (!free) { c.gas = 0; c.rev = v.speed > 1 && !air ? 0.6 : 0; c.steer = 0; if (k === 'aviao') (v as Plane).aim = null; a.horn = 0; return; }
    if (!v.engineOn && v.hp > 0) v.engineOn = true; if (I.hits('farol')) { if (a.kit === 'patrol') a.siren = !a.siren; } a.horn = I.held('buzina') ? 1 : 0;
    if (!air) {
      c.gas = Math.max(0, ax.y); c.rev = Math.max(0, -ax.y); c.steer = -ax.x; c.hand = I.held('freio'); if (k === 'moto') { c.pitch = I.held('correr') ? 1 : 0; this.garupa = g.par?.montando(this.auto!) ? this.garupa + dt : 0; if (this.garupa > 0 && this.garupa < 1.9 && v.speedAbs < 3) { c.gas = c.rev = 0; c.hand = true; } } this.driveby(dt); if (k === 'moto' || k === 'carro') { this.stats.km += (v.speedAbs * dt) / 1000; } return;
    }
    this.stats.ar += dt; this.aiming = false;
    // LB/RB control altitude on a helicopter and the rudder on a plane.
    const rudder = (I.held('lemeesq', k === 'aviao') ? 1 : 0) - (I.held('lemedir', k === 'aviao') ? 1 : 0);
    if (k === 'heli') { c.gas = Math.max(0, ax.y); c.rev = Math.max(0, -ax.y); c.steer = -ax.x; c.lift = (I.held('subir') ? 1 : 0) - (I.held('descer') ? 1 : 0); c.roll = rudder; this.mouseFly = false; /* the nose goes where one looks; holding the aim button leaves the eyes free */ const H = v as Heli, olha = g.set.flightAssist && I.device !== 'toque' && !g.cam.back && !g.cam.fixa && !I.held('mirar') && H.ground === 0; if (olha && Math.abs(c.steer) > 0.05) g.cam.yaw = wrapPi(g.cam.yaw + wrapPi(v.b.yaw() - g.cam.yaw) * damp(4, dt)); H.rumo = olha && Math.abs(c.steer) < 0.05 ? g.cam.yaw : null; return; }
    c.yaw = rudder;
    const p = v as Plane, stick = clamp((I.held('narizcima') ? 1 : 0) - (I.held('narizbaixo') ? 1 : 0) + (I.device === 'teclado' ? (I.held('subir') ? 1 : 0) - (I.held('descer') ? 1 : 0) : 0), -1, 1); c.gas = I.held('frente') ? 1 : 0; c.rev = I.held('tras') ? 1 : 0; if (I.device === 'gamepad') { const s = I.padStick(); c.gas = I.value('atacar'); c.rev = I.value('mirar'); c.roll = -s.x; c.pitch = s.y; c.steer = -s.x; this.mouseFly = false; p.aim = null; } else if (I.device === 'toque') { c.gas = I.held('subir') ? 1 : 0; c.rev = I.held('descer') ? 1 : 0; c.roll = -ax.x; c.pitch = ax.y * (g.set.invertY ? 1 : -1); c.steer = -ax.x; this.mouseFly = false; p.aim = null; } else {
      // keys turn and climb, the mouse points; once it rests and the nose has got there, the plane flies on level by itself
      c.roll = -ax.x; c.pitch = stick; c.steer = -ax.x; const f = v.b.f, d = g.cam.dir, keys = Math.abs(ax.x) > 0.1 || stick !== 0, may = g.set.flightAssist && !g.cam.back && !g.cam.fixa && !I.held('mirar'); if (keys || !may) this.aponta = 0; else if (g.cam.idle < 0.12) this.aponta = 2.2; else if (d.x * f.x + d.y * f.y + d.z * f.z > 0.985) this.aponta -= dt; this.mouseFly = may && this.aponta > 0;
      if (keys && may) { g.cam.yaw = wrapPi(g.cam.yaw + wrapPi(Math.atan2(f.x, f.z) - g.cam.yaw) * damp(3.2, dt)); g.cam.pitch += (Math.asin(clamp(f.y, -1, 1)) * 0.75 - 0.08 - g.cam.pitch) * damp(2.4, dt); } p.aim = this.mouseFly ? { x: d.x, y: d.y + 0.06, z: d.z } : null; }
    if (I.hits('tremflaps')) p.flaps = p.flaps > 0.6 ? 0 : p.flaps + 0.5; else if (g.set.flightAssist) p.flaps = approach(p.flaps, p.airspeed < p.A.vs * 1.7 && p.throttle < 0.55 ? 1 : p.airspeed > p.A.vs * 2 ? 0 : p.flaps, dt * 0.4);
  }
  /** Shooting out of the window. */
  private driveby(dt: number) {
    const g = this.g, I = g.input, m = this.me; if (this.auto!.id === 'carcara') return; this.escolhe(I); this.aiming = I.device !== 'gamepad' && I.held('mirar'); if (this.aiming && !leve(this.gun)) { const L = ORDER.filter((k) => leve(k) && this.guns.has(k) && total(this.guns.get(k)!) > 0), k = [this.antes, this.ult.rajada, this.ult.pistola].find((q) => q && L.includes(q)) ?? L[L.length - 1]; if (k) this.pick(k); else this.aiming = false; }
    const own = this.guns.get(this.gun)!, G = GUNS[this.gun]; m.an.hold = this.aiming ? 'pistola' : ''; m.item = this.aiming ? G.prop : ''; m.an.aiming = this.aiming; if (!this.aiming) return; this.scopeFov = 48; const p = this.aimPoint(dt), b = this.auto!.v.b, d = { x: p.x - m.p.x, y: p.y - m.p.y - 0.6, z: p.z - m.p.z }, l = Math.hypot(d.x, d.y, d.z); m.an.aim = [(d.x * b.l.x + d.y * b.l.y + d.z * b.l.z) / l, (d.x * b.u.x + d.y * b.u.y + d.z * b.u.z) / l, (d.x * b.f.x + d.y * b.f.y + d.z * b.f.z) / l]; if (this.reloadT > 0) { this.recarga(dt, G, own); return; }
    if ((G.auto ? I.held('atacar') : I.hits('atacar')) && this.cool <= 0) { if (own.mag <= 0) { if (reserva(own) > 0) this.reload(); else g.audio?.ui('seco'); this.cool = 0.3; return; } own.mag--; this.cool = G.rate * 1.15; g.combat.shoot(m, this.gun, p, { spread: 1.7, tipo: own.tipo }); g.hud?.weapon(); g.crime(own.tipo === 'borracha' ? 'agressao' : 'tiro', m); }
  }

  /** After physics: the drawn body follows the simulated one. */
  follow(dt: number) {
    const m = this.me, w = this.walker, g = this.g, a = g.phys.alpha; if (this.auto || m.down || m.boarding) { m.an.piso = null; if (m.down || m.boarding) { w.p.x = m.p.x; w.p.y = m.p.y; w.p.z = m.p.z; } return; } m.p.x = lerp(w.p0.x, w.p.x, a); m.p.y = lerp(w.p0.y, w.p.y, a); m.p.z = lerp(w.p0.z, w.p.z, a); m.v.x = w.v.x - (w.groundCar ? w.groundCar.b.v.x : 0); m.v.y = w.v.y; m.v.z = w.v.z - (w.groundCar ? w.groundCar.b.v.z : 0); m.yaw = w.yaw; m.carried.x = w.groundCar ? w.groundCar.b.v.x : 0; m.carried.z = w.groundCar ? w.groundCar.b.v.z : 0; const an = m.an, md = w.mode; an.vy = w.v.y; this.air = md === 'ar' ? this.air + dt : md === 'chao' ? 0 : this.air; if (md === 'ar' && this.air > 0.02 && w.airT > 0.12) an.body = 'ar'; else if (md === 'agua') { an.body = 'nado'; } else if (md === 'queda') an.body = 'queda'; else if (md === 'paraquedas') an.body = w.velame === VELAMES.asa ? 'asa' : 'paraquedas'; else if (md === 'escalando') { an.body = 'escala'; an.climb = sat(w.climb.t / w.climb.dur); an.climbH = w.climb.h; } else if (md === 'escada' && w.stair) { const q = w.stair; an.body = 'degrau'; an.stair.s = q.s; an.stair.v = q.v; an.stair.sn = q.sn; an.stair.cs = q.cs; } else an.body = 'pe'; if (md !== 'chao') { an.aiming = false; }
    // Sample each actual heel or ball of the foot. Fade to the running cycle.
    m.apoiar(md === 'chao' ? smooth(3.2, 2.6, w.speed) : 0, true);
  }
}
