// The camera: shoulder view on foot, chase views for each kind of vehicle, first person, film shots and free flight for photos.
import { BOARD } from '../actors/motion.ts';
import { Vector3, type PerspectiveCamera } from 'three';
import { approach, clamp, damp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import type { Bike } from '../physics/bike.ts';
import { Plane } from '../physics/air.ts';
import { LAYER, mask, type Vec } from '../physics/world.ts';
import { U } from '../gfx/materials.ts';
import type { Vista } from '../core/settings.ts';
import { aBordo, aPe, nivelCamera } from './enquadramento.ts';
import { TETO } from '../physics/specs.ts';
import type { Game } from './game.ts';
import type { Auto } from '../actors/auto.ts';

export interface Shot { /** eye and target, world */ from: Vec; to: Vec; from2?: Vec; to2?: Vec; fov?: number; dur: number }
/** Seen from above, north is at the top as on the map. */
const NORTE = Math.PI, /** the map is seen through a long lens from high up, so that buildings hardly lean over the streets */ LENTE = 24, PARADO = { x: 0, y: 0 };
const SOLID = mask(0xffff, LAYER.world | LAYER.lente), d = new Vector3(), e = new Vector3(), tgt = new Vector3(), v3 = new Vector3();
/** Height of the lining over a point of a car. The eye of the driver's camera keeps a hand's breadth below it: closer, the picture would cut into the roof. */
export const forro = (id: string, x: number, z: number): number => { const T = TETO[id]; if (!T) return Infinity; const h = T.h; return h[clamp(Math.round((z - T.z) / 0.08), 0, h.length - 1)][clamp(Math.round(Math.abs(x) / 0.08), 0, h[0].length - 1)]; };
export class Cam {
  /** pace on foot, evened out: the camera must not follow every little change of speed */ private passo = 0; private superficie = 0; /** sideways distance to the shoulder, evened out */ private ombro = 0;
  g: Game; c: PerspectiveCamera; yaw = 0; pitch = -0.12; dist = 3.2; pos = new Vector3(); vel = new Vector3(); private look = new Vector3(); private last = new Vector3(); private fov = 62; private sh = 0; private shT = 0; /** seconds since the player last moved the view */ idle = 0; shot: Shot | null = null; shotT = 0; free: { p: Vector3; fov: number; roll: number } | null = null; /** carried along by a ride: place, direction and which way is up; the mouse looks around */ montado: { p: Vector3; d: Vector3; u: Vector3; fov: number } | null = null; private my = 0; private mp = 0; private side = 1; private lift = 0; private aimK = 0; private hd = 0; private far = 1; private rollA = 0; under = 0; back = false; zoom = 1; private snapT = 0; /** direction from the eye through the crosshair */ dir = new Vector3(0, 0, 1);
  constructor(g: Game, c: PerspectiveCamera) { this.g = g; this.c = c; }
  /** Seen through the eyes of whoever is being played. */
  get first() { return this.g.predios?.cabine || this.g.set.camera === 'olhos'; }
  set first(on: boolean) { this.g.set.camera = on ? 'olhos' : 'livre'; }
  /** Behind the steering wheel, the handlebar or the stick. On foot this one is the free camera. */
  get volante() { return this.g.set.camera === 'volante' && !!this.g.player.me.auto && !this.g.player.aiming; }
  /** The picture is taken from inside the vehicle. */
  get dentro() { return this.first || this.volante; }
  /** One of the cameras that look after themselves; taking aim needs the mouse, so it borrows the free one. */
  get fixa(): Vista | null { const v = this.g.set.camera; return this.first || v === 'livre' || v === 'volante' || this.g.player.aiming || this.g.empina.on ? null : v; }
  /** the long lens of the map camera is on */ private lente = false; /** seconds with open sky and seconds with something overhead */ private aberto = 1; private coberto = 0; private teto = false;
  /** The fixed camera that suits the place: under a roof the one from above changes to the far one. */
  private vista(dt: number): Vista | null { const v = this.fixa; if (v !== 'cima' && (v !== 'mapa' || this.g.player.me.auto)) return v; const p = this.g.player.me.auto?.p ?? this.g.player.me.p, h = this.g.phys.ray(p.x, p.y + 2.1, p.z, 0, 1, 0.12, 17, SOLID); this.aberto = h ? 0 : this.aberto + dt; this.coberto = h ? this.coberto + dt : 0; /* a footbridge or a cable on the way is no roof */ const t = this.teto ? this.aberto < 0.5 : this.coberto > 0.4 || (h !== null && this.snapT > 0); if (t !== this.teto) { this.teto = t; if (this.snapT <= 0) this.glide(0.6); } return t ? 'longe' : v; }
  /** How far the car slides away from where it points, evened out: a bump against the kerb must not throw the picture about. */
  private desvio(d: number, dt: number) { this.lado += (clamp(d, -0.8, 0.8) - this.lado) * damp(5, dt); return this.lado; }
  /** How much the mouse has been asking for a turn that a fixed camera does not give, in radians. */ teima = 0;
  private lado = 0; /** speed, evened out: how high the views from above climb */ private ritmo = 0;
  private moto: Auto | null = null;
  private vistaMoto: Vista | null = null;
  private inclinacao = 0;
  private nivel = 0;
  // Follow the road under the tyres, not the frame pitching under acceleration.
  private pisoMoto(a: Auto, dt: number, mudou: boolean) {
    const [frente, tras] = (a.v as Bike).wheels;
    const roda = tras.touch ? tras : frente;
    const slope = roda.touch ? clamp(roda.t.y, -.25, .25) : 0;
    const nivel = roda.touch ? clamp(roda.p.y - a.p.y - slope * roda.d.z, -.4, .25) : 0;
    const q = mudou ? 1 : damp(8, dt);
    this.inclinacao += (slope - this.inclinacao) * q;
    this.nivel += (nivel - this.nivel) * q;
  }
  // Blend the lens on the player's local boom, before the collision test.
  // A transition in world space would lag behind a moving vehicle.
  private plano = 2;
  private alvoPlano = 2;
  private emVeiculo = false;
  private ultimaVista: Vista = 'livre';
  private ajustando = 0;
  private nivelPlano(fixa: Vista | null, dt: number, veiculo: boolean, movendo: boolean) {
    const n = fixa === 'traseira' ? 1 : fixa === 'perto' ? 2 : fixa === 'longe' ? 3 : nivelCamera(this.g.set, veiculo);
    if (this.ultimaVista !== 'livre' && this.g.set.camera === 'livre' && !movendo) {
      const p = this.g.player;
      this.gt = 0;
      this.snap(p.me.auto?.v.b.yaw() ?? p.walker.yaw);
    }
    this.ultimaVista = this.g.set.camera;
    const entrada = this.emVeiculo !== veiculo || this.snapT > 0;
    if (entrada || fixa) this.plano = n;
    else this.plano += (n - this.plano) * damp(10, dt);
    if (Math.abs(this.plano - n) < 1e-4) this.plano = n;
    if (this.alvoPlano !== n || entrada) this.ajustando = .5;
    this.ajustando = movendo || fixa || this.g.player.aiming ? 0 : Math.max(0, this.ajustando - dt);
    this.alvoPlano = n;
    this.emVeiculo = veiculo;
    return this.plano;
  }
  private nivelar(pitch: number, dt: number) {
    if (this.ajustando > 0) this.pitch += (pitch - this.pitch) * (this.snapT > 0 ? 1 : damp(12, dt));
  }
  // The animated torso leans past the seat. Anchor both views to the bike
  // instead, either just above the bars or out over the front wheel.
  private naMoto(a: Auto, heading: number, dt: number, look: { x: number; y: number }, mudou: boolean) {
    const b = a.v.b, frente = this.volante;
    if (mudou) this.vy = this.vp = 0;
    // When the fork dives under braking the rider moves forward with it.
    // Only follow the dive relative to the road, never pull back on a wheelie.
    const mergulho = clamp((this.inclinacao - a.M.elements[9]) * 1.63, 0, .48);
    const z = this.back ? -1.12 : frente ? .58 : .1 + mergulho;
    const y = this.nivel + (frente ? 1.46 : 1.63) + z * this.inclinacao;
    this.pos.set(a.p.x + Math.sin(heading) * z, a.p.y + y, a.p.z + Math.cos(heading) * z);
    if (!this.g.player.aiming) {
      this.vy = clamp(this.vy - look.x, -2.3, 2.3);
      this.vp = clamp(this.vp - look.y, -.7, .7);
      if (this.idle > 1 && (frente || this.g.set.autoCam)) {
        const q = damp(4, dt);
        this.vy -= this.vy * q;
        this.vp -= this.vp * q;
      }
      this.yaw = wrapPi(heading + this.vy);
      this.pitch = this.vp - (frente ? .22 : .24) + this.inclinacao * (this.back ? -.8 : .8);
    }
    this.aimAt(this.yaw + (this.back ? Math.PI : 0), this.pitch);
    this.rollA = clamp(Math.atan2(-b.l.y, b.u.y) * (frente ? .06 : .15), -.12, .12);
    this.fov = clamp(this.g.set.fov + (frente ? 16 : 20), 76, 90);
    this.apply(this.fov, this.rollA, dt);
  }
  /** Follows a heading; `slow` = how reluctantly it swings round when somebody walks towards it. */
  private segue(want: number, pitch: number, rate: number, dt: number) { this.yaw = wrapPi(this.yaw + wrapPi(want - this.yaw) * damp(rate, dt)); this.pitch += (pitch - this.pitch) * damp(3.2, dt); this.idle = 9; }
  shake(k: number, at?: Vec) { if (at) k *= sat(1 - Math.hypot(at.x - this.pos.x, at.y - this.pos.y, at.z - this.pos.z) / 90); this.sh = Math.min(1.6, this.sh + k * this.g.set.shake); }
  /** Places the camera behind the player at once. */
  deslocar(dx:number,dz:number) {
    for(const p of [this.pos,this.last,this.look,this.c.position]) {p.x+=dx;p.z+=dz;}
    if(this.free){this.free.p.x+=dx;this.free.p.z+=dz;}
  }
  snap(yaw?: number) { this.moto = null; if (yaw !== undefined) this.yaw = yaw; this.pitch = -0.1; this.snapT = 0.05; this.idle = 9; }
  /** Flies over to wherever the next picture is taken from. */
  glide(secs: number) { this.gp.copy(this.pos); this.gd.copy(this.dir); this.gT = this.gt = secs; }
  private gp = new Vector3(); private gd = new Vector3(); private gt = 0; private gT = 1;
  snapYaw(yaw: number) { this.yaw = yaw; this.idle = 9; }
  play(s: Shot | null) { this.shot = s; this.shotT = 0; }

  private noElevador = false;
  private block(x: number, y: number, z: number, dx: number, dy: number, dz: number, l: number): number {
    const P = this.g.phys, n = Math.hypot(dx, dz) || 1, lx = dz / n, lz = -dx / n; let tronco = false; const ray = (o: number, a: number, max: number) => { const q = P.ray(x + lx * o + dx * a, y + dy * a, z + lz * o + dz * a, dx, dy, dz, max, SOLID); tronco = !!q && ((q.col.collisionGroups() >>> 16) & LAYER.tronco) !== 0; return q ? a + q.t : Infinity; };
    let r = l; this.fino = Infinity; for (const o of [0, 0.22, -0.22]) for (let a = 0, i = 0; i < 6; i++) { const t = ray(o, a, l + (o ? 0.1 : 0.3) - a); if (t === Infinity) break; const q = Math.max(0.25, t - (o ? 0.1 : 0.28)); if (q >= r) break; if (tronco || (ray(o - 0.48, a, t + 0.7 - a) > t + 0.65 && ray(o + 0.48, a, t + 0.7 - a) > t + 0.65)) { this.fino = Math.min(this.fino, q); a = t + 0.6; if (a >= l) break; continue; } r = q; break; }
    return r;
  }
  /** Something thin in the way counts only when it stays there: then the camera comes closer without haste. */
  private espera(r: number, dt: number): number { const f = this.fino < r; this.finoT = clamp(this.finoT + (f ? dt : -dt * 3), 0, 2); if (f) this.finoR = this.finoT < 0.05 ? this.fino : lerp(this.finoR, this.fino, damp(6, dt)); return this.finoT > 1.1 && f ? lerp(r, Math.min(r, this.finoR), smooth(1.1, 2, this.finoT)) : r; }
  /** Comes closer at once, goes back as if on a soft spring. */
  private recua(r: number, dt: number) { if (r < this.far) { this.far = r; this.farV = 0; return; } this.farV += (44 * (r - this.far) - 13.3 * this.farV) * dt; this.far += this.farV * dt; if (this.far >= r) { this.far = r; this.farV = 0; } }
  private farV = 0;
  private fino = Infinity; private finoT = 0; private finoR = 0;

  update(dt: number) {
    const g = this.g, c = this.c, I = g.input, pl = g.player, me = pl.me, a = me.auto, fixa = this.free || this.shot ? null : this.vista(dt), mouse = I.look(dt), look = fixa ? PARADO : mouse; this.teima = fixa ? this.teima + Math.abs(mouse.x) + Math.abs(mouse.y) : Math.min(0, this.teima); this.last.copy(this.pos); this.lente = fixa === 'mapa'; let fov = g.set.fov, roll = 0;
    if (me.slot >= 0 && !me.hidden) g.crowd.vis[me.slot] = 1;
    // A cabine tem sua própria câmera. Nenhuma transição ou câmera de foto atravessa o poço.
    if (g.predios.cabine) {
      if (!this.noElevador) { this.pitch = clamp(this.pitch, -.42, .42); this.fov = g.set.fov + 6; }
      this.noElevador = true; this.gt = 0; this.lente = false; this.rollA = 0;
      this.yaw = wrapPi(this.yaw - mouse.x);
      this.pitch = clamp(this.pitch - mouse.y, -1.32, 1.18);
      this.back = I.held('atras') && !pl.aiming;
      this.aimAt(this.back ? this.yaw + Math.PI : this.yaw, this.pitch);
      const p = me.p, h = me.down ? .47 : lerp(1.60, 1.02, me.an.crouch) * me.def.h;
      this.pos.set(p.x + this.dir.x * .095, p.y + h, p.z + this.dir.z * .095);
      g.predios.limitaOlhos(this.pos);
      this.fov += ((pl.luneta ? pl.scopeFov : pl.aiming ? 48 : g.set.fov + 6) - this.fov) * damp(10, dt);
      this.apply(this.fov, 0, dt);
      return;
    }
    if (this.noElevador) { this.noElevador = false; this.snapT = .05; this.dist = .45; }
    if (this.montado && !this.free && !this.shot) { const m = this.montado; this.idle = Math.abs(look.x) + Math.abs(look.y) > 0.0015 ? 0 : this.idle + dt; this.my = clamp(this.my - look.x, -2.7, 2.7); this.mp = clamp(this.mp - look.y, -0.9, 0.9); if (this.idle > 1.4) { const q = damp(2.6, dt); this.my -= this.my * q; this.mp -= this.mp * q; } const s = Math.sin(this.my) * Math.cos(this.mp), k = Math.cos(this.my) * Math.cos(this.mp); this.dir.copy(m.u).cross(m.d).multiplyScalar(s).addScaledVector(m.d, k).addScaledVector(m.u, Math.sin(this.mp)).normalize(); this.pos.copy(m.p); this.yaw = Math.atan2(this.dir.x, this.dir.z); this.pitch = Math.asin(clamp(this.dir.y, -1, 1)); this.apply(m.fov, 0, dt); return; }
    if (this.free) { const f = this.free; this.yaw = wrapPi(this.yaw - look.x); this.pitch = clamp(this.pitch - look.y, -1.5, 1.5); this.pos.copy(f.p); this.aimAt(this.yaw, this.pitch); this.apply(f.fov, f.roll, dt); return; }
    if (this.shot) { const s = this.shot, t = (this.shotT += dt), k = smooth(0, 1, sat(t / s.dur)), A = s.from, B = s.from2 ?? A, C = s.to, D = s.to2 ?? C; this.pos.set(lerp(A.x, B.x, k), lerp(A.y, B.y, k), lerp(A.z, B.z, k)); this.look.set(lerp(C.x, D.x, k), lerp(C.y, D.y, k), lerp(C.z, D.z, k)); this.dir.copy(this.look).sub(this.pos).normalize(); this.fov = s.fov ?? 45; this.apply(this.fov, 0, dt); return; }
    const moved = Math.abs(look.x) + Math.abs(look.y) > 0.0015; this.idle = moved ? 0 : this.idle + dt; const olho = pl.luneta, slow = olho ? 0.62 * (pl.scopeFov / 46) : pl.aiming ? 0.62 / Math.max(1, this.zoom * 0.8) : 1; this.yaw = wrapPi(this.yaw - look.x * slow); this.pitch = clamp(this.pitch - look.y * slow, fixa ? -1.56 : -1.25, 1.05); this.back = I.held('atras') && !pl.aiming; this.aimK = approach(this.aimK, pl.aiming ? 1 : 0, dt * 6);

    const plano = this.nivelPlano(fixa, dt, !!a, moved);
    const vistaAlta = fixa === 'mapa' || fixa === 'cima';
    const moto = a?.kind === 'moto' && !a.v.model.crank && !me.down ? a : null;
    const mudou = moto !== this.moto || g.set.camera !== this.vistaMoto;
    // A glide from behind the pillion to the handlebars passes through both bodies.
    if (moto && mudou && (this.dentro || this.vistaMoto === 'olhos' || this.vistaMoto === 'volante')) this.gt = 0;
    if (moto) this.pisoMoto(moto, dt, mudou);
    this.moto = moto;
    this.vistaMoto = moto ? g.set.camera : null;
    const estrada = moto && !this.dentro && !pl.aiming && fixa !== 'cima' && fixa !== 'mapa';
    if (a && !me.down) {
      const v = a.v, b = v.b, k = a.kind, m = v.model, air = k === 'aviao' || k === 'heli', sp = v.speedAbs, L = m.L; const heading = Math.atan2(b.v.x * 0.0 + b.f.x, b.f.z), course = sp > 5 && !air ? Math.atan2(b.v.x, b.v.z) : heading;
      this.ritmo += (sp - this.ritmo) * damp(0.9, dt);
      const flyAim = pl.mouseFly && !fixa;
      const quadro = aBordo(plano, g.set.fov, c.aspect, k, m, sp, a.id === 'traineira');
      if (estrada) {
        const pitch = quadro.pitch + this.inclinacao * (this.back ? -.7 : .7);
        this.nivelar(pitch, dt);
        // Restore a useful angle even at rest, e.g. on leaving the map.
        if (mudou && !moved) {
          this.yaw = heading;
          this.pitch = pitch;
        }
        if (fixa || (g.set.autoCam && this.idle > .42 && sp > 1.4 && v.speed > -1.5)) {
          const drift = v.speed > 5 ? wrapPi(course - heading) : 0;
          this.segue(heading + this.desvio(drift, dt) * .28, pitch, fixa === 'traseira' ? 10 : 7, dt);
        }
      } else if (moto && this.dentro) {
        this.naMoto(moto, heading, dt, look, mudou);
        return;
      } else if (fixa) {
        const s = Math.asin(clamp(b.f.y, -1, 1));
        if (fixa === 'cima') this.segue(NORTE, -1.36, 4, dt);
        else if (fixa === 'mapa') this.segue(NORTE, -1.53, 6, dt);
        else {
          const junto = fixa === 'traseira', derrape = v.speed < -1.5 || sp < 5 || air ? 0 : this.desvio(wrapPi(course - heading), dt);
          const pitch = air ? clamp(s * .8 + quadro.pitch, -.95, .7) : clamp(s * .65 + quadro.pitch, -.7, .3);
          this.segue(heading + derrape * (junto ? .2 : .35), pitch, air ? 4 : junto ? 10 : 5.5, dt);
        }
      } else if (flyAim && !this.back) { /* the mouse points where to fly: the camera leads and the aircraft follows */ } else if (g.set.autoCam && this.idle > (I.device === 'toque' ? 0.35 : k === 'moto' ? 0.4 : 0.9) && (sp > 2.5 || air) && v.speed > -1.5) { const want = lerp(0, wrapPi(course - heading), 0.55), dy = wrapPi(heading + want - this.yaw); this.yaw = wrapPi(this.yaw + dy * damp(k === 'moto' ? lerp(2.6, 5.2, sat(sp / 24)) : lerp(1.6, 3.4, sat(sp / 30)), dt)); const goal = air ? clamp(Math.asin(clamp(b.f.y, -1, 1)) * 0.75 - 0.08, -0.8, 0.7) : clamp(Math.asin(clamp(b.f.y, -1, 1)) * 0.6 + quadro.pitch, -0.5, 0.3); this.pitch += (goal - this.pitch) * damp(1.8, dt); }
      if (!fixa && !flyAim && !estrada && !this.dentro) this.nivelar(quadro.pitch, dt);
      if (this.volante) { this.aoVolante(a, dt, look, !!flyAim, heading, air); return; } this.doVolante = null;
      if (this.first) { const s = a.seats[me.seat].p, stand = a.id === 'traineira' ? 0.75 : 0; a.at(s[0], s[1] + 0.66 + stand, s[2] + 0.1, v3 as unknown as Vec); this.pos.copy(v3); const y = this.back ? this.yaw + Math.PI : this.yaw; e.set(b.f.x, b.f.y, b.f.z); const rel = wrapPi(y - heading); if (flyAim) { this.aimAt(y, this.pitch); } else { const p = this.pitch + 0.1, cp = Math.cos(p), lx = Math.sin(rel) * cp, ly = Math.sin(p), lz = Math.cos(rel) * cp; this.dir.set(b.l.x * lx + b.u.x * ly + b.f.x * lz, b.l.y * lx + b.u.y * ly + b.f.y * lz, b.l.z * lx + b.u.z * ly + b.f.z * lz).normalize(); this.look.copy(this.pos).add(this.dir); } roll = Math.atan2(-b.l.y, b.u.y) * (air ? 0.85 : 0.6); this.fov += (g.set.fov + 8 - this.fov) * damp(6, dt); this.rollA = roll; this.apply(this.fov, roll, dt); return; }
      const D = fixa === 'mapa' ? 200 + L * 3 + this.ritmo * 3.4 + (air ? 110 : 0)
        : fixa === 'cima' ? 19 + L * 1.7 + this.ritmo * .45 : quadro.distancia * (fixa ? 1 : this.zoom);
      const H = quadro.altura;
      tgt.set(a.p.x, a.p.y + H, a.p.z); const y = this.back && fixa !== 'cima' && fixa !== 'mapa' ? this.yaw + Math.PI : this.yaw; if (pl.aiming) { this.side = 1; tgt.x += Math.cos(y) * -0.55; tgt.z -= Math.sin(y) * -0.55; }
      this.aimAt(y, this.pitch); this.hd = lerp(this.hd, clamp(0, -1, 1), damp(3, dt)); const back = this.dir; let far = fixa === 'mapa' || fixa === 'cima' ? D : this.espera(this.block(tgt.x, tgt.y, tgt.z, -back.x, -back.y, -back.z, D * (pl.aiming ? 0.7 : 1)), dt); this.recua(far / D, dt); far = this.far * D; this.pos.set(tgt.x - back.x * far, tgt.y - back.y * far, tgt.z - back.z * far); const gy = g.phys.ter.y(this.pos.x, this.pos.z) + 0.35; if (this.pos.y < gy) this.pos.y = gy; const wy = g.sea.isWater(this.pos.x, this.pos.z) ? g.sea.height(this.pos.x, this.pos.z) + 0.35 : -99; if (this.pos.y < wy) this.pos.y = wy; this.look.copy(this.pos).add(this.dir);
      fov = fixa === 'mapa' ? LENTE : vistaAlta ? g.set.fov + 16 * smooth(12, 62, sp)
        : pl.aiming ? g.set.fov - 14 : quadro.fov;
      if (fixa === 'mapa') roll = 0; else if (air) roll = clamp((v as Plane).kind === 'aviao' ? (v as Plane).bank * 0.3 : 0, -0.4, 0.4); else if (k === 'moto') roll = clamp(Math.atan2(-b.l.y, b.u.y) * (estrada ? .07 : .16), -.16, .16); this.rollA = lerp(this.rollA, roll, damp(4, dt)); roll = this.rollA; if (!air && sp > 38) this.sh = Math.max(this.sh, (sp - 38) * 0.0025 * g.set.shake);
    } else {
      const w = pl.walker; this.passo += (w.speed - this.passo) * damp(2.8, dt); const mode = w.mode, fly = mode === 'queda' || mode === 'paraquedas', p = me.p, cr = me.an.crouch, dn = me.down;
      const pe = aPe(plano, g.set.fov, c.aspect, this.passo);
      const k = this.aimK, passeio = mode === 'preso' && g.brinquedos?.vou;
      let D = dn ? 4 : fly ? (mode === 'paraquedas' ? 8.5 : 5) : mode === 'agua' ? 3.6 * (.7 + .15 * plano) : pe.distancia;
      let H = dn ? .75 : fly ? 1.4 : mode === 'agua' ? 1.55 : lerp(pe.altura, 1.02, cr);
      let S = fly || dn ? 0 : pe.ombro;
      if (passeio) { D = 7.4; H = .9; S = 0; }
      if (vistaAlta && !dn && !fly) { D = fixa === 'mapa' ? 150 : 18; S = 0; }
      D = lerp(D, 1.35, k) * (k > .3 || fixa ? 1 : this.zoom);
      if (fixa) {
        const t = wrapPi(w.yaw - this.yaw);
        if (vistaAlta && !fly) this.segue(NORTE, fixa === 'mapa' ? -1.53 : -1.36, 4, dt);
        else this.segue(w.speed > .4 || fly ? w.yaw : this.yaw, pe.pitch, (1.5 + 1.3 * sat(w.speed / 5)) * (.12 + .44 * (1 + Math.cos(t))), dt);
      } else if (!fly && !dn && !this.first && !passeio && !g.empina.on) this.nivelar(pe.pitch, dt);
      H = lerp(H, lerp(1.6, 1.16, cr), k); S = lerp(S, 0.56, k); const pk = g.empina.S?.k; if (pk) { /* the kite stays in the upper part of the picture; the mouse may look elsewhere for a while */ if (this.idle > 1.1 && !this.back) { const dx = pk.p.x - p.x, dz = pk.p.z - p.z; this.yaw = wrapPi(this.yaw + wrapPi(Math.atan2(dx, dz) - this.yaw) * damp(2.4, dt)); this.pitch += (clamp(Math.atan2(pk.p.y - p.y - 1.4, Math.hypot(dx, dz)) - 0.31, -0.15, 1.02) - this.pitch) * damp(2.2, dt); } D = 3.5; H = lerp(1.45, 0.62, sat(this.pitch)); S = 0.5; } H *= me.def.h;
      const bd = me.boarding;
      let bk = 0;
      const entrando = bd && aBordo(fixa ? plano : nivelCamera(g.set, true), g.set.fov, c.aspect,
        bd.a.kind, bd.a.v.model, bd.a.v.speedAbs, bd.a.id === 'traineira');
      if (bd && entrando) {
        const m = bd.a.v.model;
        bk = smooth(.08, .95, bd.into.t / BOARD[bd.into.kind]);
        const destino = fixa === 'mapa' ? 200 + m.L * 3 : fixa === 'cima' ? 19 + m.L * 1.7 : entrando.distancia;
        D = lerp(D, destino, bk);
        S *= 1 - bk;
      }
      if (this.first && bd) { me.headPos(v3 as unknown as Vec); this.pos.set(v3.x, v3.y + 0.04, v3.z); this.aimAt(this.back ? this.yaw + Math.PI : this.yaw, this.pitch); this.pos.addScaledVector(this.dir, 0.12); this.fov += (g.set.fov + 6 - this.fov) * damp(10, dt); this.apply(this.fov, 0, dt); return; }
      if (olho && !dn && !bd) { /* through the scope: the picture starts beyond the muzzle */ me.headPos(v3 as unknown as Vec); const q = (pl.crouched ? 0.35 : 1) * (1 + w.speed * 1.2) * 0.0013, T0 = g.time; this.aimAt(this.yaw + Math.sin(T0 * 0.9) * q, this.pitch + Math.sin(T0 * 1.37 + 1) * q * 0.8); const d = this.dir, h = g.phys.ray(v3.x, v3.y, v3.z, d.x, d.y, d.z, 1.35, SOLID), f = h ? Math.max(0, h.t - 0.32) : 1.05; this.pos.set(v3.x + d.x * f, v3.y + d.y * f, v3.z + d.z * f); this.fov = pl.scopeFov; this.apply(this.fov, 0, dt); return; }
      if (this.first && !fly && !dn) { me.headPos(v3 as unknown as Vec); const s = Math.sin(this.yaw), q = Math.cos(this.yaw); this.pos.set(lerp(p.x, v3.x, 0.7) + s * 0.14, p.y + (mode === 'agua' ? 1.45 : lerp(1.6, 1.0, cr) * me.def.h) + (v3.y - p.y - 1.6) * 0.15, lerp(p.z, v3.z, 0.7) + q * 0.14); this.aimAt(this.back ? this.yaw + Math.PI : this.yaw, this.pitch); this.fov += ((pl.aiming ? 48 : g.set.fov + 6) - this.fov) * damp(10, dt); this.apply(this.fov, 0, dt); return; }
      // Follow the waterline instead of the vertical kick. Blend the camera
      // in and out at shore, and keep the player's chosen lens and free look.
      const nadando = mode === 'agua' && !w.dive && !bd && !dn && !fixa && !this.first && !pl.aiming;
      this.superficie += ((nadando ? 1 : 0) - this.superficie) * damp(5, dt);
      const nivel = fixa || this.first || bd ? 0 : this.superficie * (1 - k);
      D *= 1 - .29 * nivel;
      if (nadando) H = lerp(H, w.water + .245 - p.y, nivel);
      S *= 1 - nivel;
      this.look.set(p.x, p.y + H, p.z);
      tgt.copy(this.look);
      if (bd && entrando) {
        const v = bd.a;
        tgt.x = lerp(tgt.x, v.p.x, bk); tgt.z = lerp(tgt.z, v.p.z, bk);
        tgt.y = lerp(tgt.y, v.p.y + entrando.altura, bk);
      }
      const y = this.back && fixa !== 'cima' && fixa !== 'mapa' ? this.yaw + Math.PI : this.yaw, rx = -Math.cos(y), rz = Math.sin(y); let s = S * this.side; if (s) { const h = g.phys.ray(tgt.x, tgt.y, tgt.z, rx * this.side, 0, rz * this.side, Math.abs(S) + 0.25, SOLID); if (h && !((h.col.collisionGroups() >>> 16) & LAYER.tronco)) s = Math.max(0, h.t - 0.25) * this.side; } this.ombro += (s - this.ombro) * damp(Math.abs(s) < Math.abs(this.ombro) ? 22 : 5, dt); if (this.snapT > 0) this.ombro = s; s = this.ombro; tgt.x += rx * s; tgt.z += rz * s; if (g.set.autoCam && !fixa && this.idle > 1.6 && fly) this.yaw = wrapPi(this.yaw + wrapPi(w.yaw - this.yaw) * damp(1.5, dt));
      if (g.set.autoCam && !fixa && I.device === 'toque' && this.idle > 0.8 && w.speed > 2 && !pl.aiming) this.yaw = wrapPi(this.yaw + clamp(wrapPi(w.yaw - this.yaw), -1.2, 1.2) * damp(0.9, dt)); this.aimAt(y, this.pitch - .137 * nivel * (1 - smooth(.35, 1.17, Math.abs(this.pitch)))); const b = this.dir, up = Math.max(0, this.pitch) * 0.55; let far = (fixa === 'mapa' || fixa === 'cima') ? D : this.espera(this.block(tgt.x, tgt.y, tgt.z, -b.x, -b.y, -b.z, D * (1 - up * 0.5)), dt); const r = far / D; this.recua(r, dt); far = this.far * D; this.pos.set(tgt.x - b.x * far, tgt.y - b.y * far + Math.max(0, 0.95 - far) * 0.42 * (1 - k), tgt.z - b.z * far); { /* never inside a parked car: the camera rises over its roof */ let up = 0; for (const c of g.autos) { if (c.dist > 9 || c.gone) continue; const m = c.v.model, b = c.v.b, dx = this.pos.x - c.p.x, dy = this.pos.y - c.p.y, dz = this.pos.z - c.p.z, x = Math.abs(dx * b.l.x + dy * b.l.y + dz * b.l.z), z = Math.abs(dx * b.f.x + dy * b.f.y + dz * b.f.z), y = dx * b.u.x + dy * b.u.y + dz * b.u.z, w = Math.min(m.W, 2.6) / 2; const k = Math.min(sat((w + 0.7 - x) / 0.6), sat((m.L / 2 + 0.7 - z) / 0.6)); if (k > 0 && y < m.H + 0.4 && y > -0.5) up = Math.max(up, (m.H + 0.4 - y) * k); } this.lift += (up - this.lift) * damp(up > this.lift ? 12 : 5, dt); this.pos.y += this.lift; }
      const gy = g.phys.ter.y(this.pos.x, this.pos.z) + 0.2; if (this.pos.y < gy) this.pos.y = gy; if (mode === 'agua' && !w.dive) { const wy = w.water + 0.25; if (this.pos.y < wy) this.pos.y = wy; } const lente = fly || dn || passeio || pk || vistaAlta ? g.set.fov + (mode === 'queda' ? 14 : 0)
        : entrando ? lerp(pe.fov, entrando.fov, bk) : pe.fov;
      fov = fixa === 'mapa' && !dn && !fly ? LENTE : lerp(lente, pl.scopeFov, k); this.rollA = lerp(this.rollA, 0, damp(6, dt)); roll = this.rollA;
    }
    /* squeezed against a wall: nobody wants to look at the inside of a head */ if (me.slot >= 0) { me.headPos(v3 as unknown as Vec); g.crowd.vis[me.slot] = me.hidden || (!a && v3.distanceTo(this.pos) < 0.42) ? 0 : 1; }
    this.snapT -= dt; this.fov += (fov - this.fov) * damp(pl.aiming ? 14 : 5, dt); this.apply(this.fov, roll, dt);
  }
  /** Where the eyes are in the vehicle, evened out so that the body may move and the picture does not. */ private olhoL = new Vector3(); private doVolante: Auto | null = null; private vy = 0; private vp = 0;
  private anteriorV = new Vector3();
  private inercia = new Vector3();
  /** A restrained head, not a rigid extension of the chassis. Work with
   * velocity changes, so an origin shift cannot jolt the camera. */
  private apoio(a:Auto, dt:number, entrou:boolean) {
    const b=a.v.b, v=this.anteriorV, offset=this.inercia;
    if(entrou || a.kind!=='carro'||a.v.rail||!this.g.set.shake) {
      offset.set(0,0,0);
    } else if (dt>0) {
      const x=(b.v.x-v.x)/dt,y=(b.v.y-v.y)/dt,z=(b.v.z-v.z)/dt;
      const filtra=damp(6.5,dt), intensidade=Math.min(1,this.g.set.shake);
      // Body-frame acceleration in g, including braking, cornering and
      // vertical impacts. Keep the eye inside the seat's head clearance.
      const lateral=clamp(-(x*b.l.x+y*b.l.y+z*b.l.z)/9.81,-1,1);
      const frente=clamp(-(x*b.f.x+y*b.f.y+z*b.f.z)/9.81,-1,1);
      const vertical=clamp(-(x*b.u.x+y*b.u.y+z*b.u.z)/9.81,-1,1);
      offset.x=lerp(offset.x,lateral*.027*intensidade,filtra);
      offset.y=lerp(offset.y,vertical*.012*intensidade,filtra);
      offset.z=lerp(offset.z,frente*.036*intensidade,filtra);
    }
    v.set(b.v.x,b.v.y,b.v.z);
    return offset;
  }
  /** At the wheel: hands, dashboard and road in one picture. The mouse looks around for a moment, then the eyes go back to the road. */
  private aoVolante(a: Auto, dt: number, look: { x: number; y: number }, voa: boolean, heading: number, air: boolean) {
    const apoio=this.apoio(a,dt,this.doVolante!==a);
    const g = this.g, me = g.player.me, b = a.v.b, k = a.kind; me.headPos(v3 as unknown as Vec); const dx = v3.x - a.p.x, dy = v3.y - a.p.y, dz = v3.z - a.p.z, X = dx * b.l.x + dy * b.l.y + dz * b.l.z, Z = dx * b.f.x + dy * b.f.y + dz * b.f.z, Y = Math.min(dx * b.u.x + dy * b.u.y + dz * b.u.z, forro(a.id, X, Z) - 0.155), o = this.olhoL; if (this.doVolante !== a) { this.doVolante = a; o.set(X, Y, Z); this.vy = this.vp = 0; } else { const q = damp(k === 'moto' ? 9 : 3.5, dt); o.x += (X - o.x) * q; o.y += (Y - o.y) * q; o.z += (Z - o.z) * q; }
    a.at(o.x + apoio.x, o.y + apoio.y + (k === 'moto' ? 0.07 : 0.035), o.z + apoio.z + (k === 'moto' ? 0.02 : -0.07), v3 as unknown as Vec); this.pos.copy(v3); if (voa) { this.aimAt(this.back ? this.yaw + Math.PI : this.yaw, this.pitch); } else {
      this.vy = clamp(this.vy - look.x, -2.3, 2.3); this.vp = clamp(this.vp - look.y, -0.7, 0.7); if (this.idle > 1.1) { const q = damp(3.4, dt); this.vy -= this.vy * q; this.vp -= this.vp * q; } const curva = air ? 0 : clamp(a.steer, -1, 1) * (k === 'moto' ? 0.1 : 0.16), rel = this.vy + curva + (this.back ? Math.PI : 0), p = this.vp - (k === 'moto' ? 0.5 : air ? 0.12 : 0.17), cp = Math.cos(p), lx = Math.sin(rel) * cp, ly = Math.sin(p), lz = Math.cos(rel) * cp; this.dir.set(b.l.x * lx + b.u.x * ly + b.f.x * lz, b.l.y * lx + b.u.y * ly + b.f.y * lz, b.l.z * lx + b.u.z * ly + b.f.z * lz).normalize(); this.yaw = wrapPi(heading + this.vy); this.pitch = Math.asin(clamp(this.dir.y, -1, 1)); }
    this.look.copy(this.pos).add(this.dir); this.rollA = Math.atan2(-b.l.y, b.u.y) * (k === 'moto' ? 0.75 : 0.95); this.fov += ((k === 'moto' ? 88 : clamp(g.set.fov + 10, 62, 80)) - this.fov) * damp(8, dt); if (a.v.speedAbs > 30 && !air) this.sh = Math.max(this.sh, (a.v.speedAbs - 30) * 0.0016 * g.set.shake); this.apply(this.fov, this.rollA, dt);
  }
  private aimAt(yaw: number, pitch: number) { const c = Math.cos(pitch); this.dir.set(Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c); }
  private apply(fov: number, roll: number, dt: number) {
    if (this.gt > 0) { this.gt -= dt; const k = smooth(0, 1, 1 - sat(this.gt / this.gT)); this.pos.lerpVectors(this.gp, this.pos, k); this.pos.y += Math.sin(k * Math.PI) * Math.min(1.4, this.gp.distanceTo(this.pos) * 0.12); this.dir.lerpVectors(this.gd, this.dir, k).normalize(); }
    const c = this.c, g = this.g; this.shT += dt * 31; const s = this.sh * this.sh; this.sh = Math.max(0, this.sh - dt * (1.1 + this.sh)); d.copy(this.pos); if (s > 1e-4) { const t = this.shT; d.x += Math.sin(t * 1.13) * s * 0.12; d.y += Math.sin(t * 1.71 + 2) * s * 0.12; d.z += Math.sin(t * 1.37 + 4) * s * 0.12; roll += Math.sin(t * 0.9) * s * 0.03; }
    { const S = U.uSee.value, a = g.player.me.auto, m = g.player.me.p; if (this.free || this.dentro || this.montado) S.w = 0; else if (this.shot) { const t = this.look, l = t.distanceTo(this.pos); S.set(t.x, t.y, t.z, l < 14 ? 0.9 + l * 0.08 : 0); } else if (a) S.set(a.p.x, a.p.y + a.v.model.H * 0.5, a.p.z, a.v.model.L * 0.4 + 0.9); else S.set(m.x, m.y + 1.2, m.z, 1.35); }
    if (this.noElevador) g.predios.limitaOlhos(d);
    c.position.copy(d); c.up.set(0, 1, 0); if (!this.noElevador && this.montado && !this.free && !this.shot) c.up.copy(this.montado.u); else if (Math.abs(this.dir.y) > 0.995) c.up.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); /* seen from inside, the roof starts a hand's breadth away and the own head must not be in the picture */ const V = g.player?.me, nela = this.dentro && !!V?.auto && !this.shot && !this.free, near = this.noElevador || (this.free && g.predios?.salao?.sessao) ? .045 : nela ? 0.1 : 0.3; if (c.near !== near) { c.near = near; c.updateProjectionMatrix(); } { const S = U.uSemC.value, q = V?.def.J[4]; if ((this.noElevador || nela) && q) S.set(q[0], q[1], q[2], V!.slot); else S.w = -1; } c.lookAt(e.copy(d).add(this.dir)); if (roll) c.rotateZ(-roll * -1); if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); if (dt > 0) this.vel.copy(this.pos).sub(this.last).divideScalar(dt); if (this.vel.lengthSq() > 40000) this.vel.set(0, 0, 0); const pool = g.sea.tanque(d.x, d.y, d.z);
    const w = pool && d.y > pool.y - 1.4 ? pool.y - d.y : g.sea.isWater(d.x, d.z) ? g.sea.height(d.x, d.z) - d.y : -1;
    this.under = w > 0 ? 1 : 0; g.eye.x = d.x; g.eye.y = d.y; g.eye.z = d.z; const alto = this.lente && !this.shot && !this.free; if (alto) g.eye.y = Math.min(d.y, (V?.p.y ?? 0) + 70); if (g.pipe) g.pipe.longe = alto ? g.eye : null;
  }
}
