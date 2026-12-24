// Shots, punches, flares and explosions, for the player and for everybody else.
import { clamp, sat } from '../core/math.ts';
import type { Game } from '../game/game.ts';
import { GUNS, MUNI, type Gun, type Muni } from '../game/weapons.ts';
import { Vehicle } from '../physics/vehicle.ts';
import { LAYER, mask, type Vec } from '../physics/world.ts';
import type { Auto } from './auto.ts';
import type { Person } from './person.ts';

export interface Ray { t: number; x: number; y: number; z: number; nx: number; ny: number; nz: number; kind: 'nada' | 'mundo' | 'carro' | 'pessoa'; who: Person | null; auto: Auto | null; part: 'cabeca' | 'tronco' | 'perna' }
interface Flare { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; by: Person | null; stuck: boolean; smoke: number }
const BULLET = mask(0xffff, LAYER.world | LAYER.car | LAYER.loose | LAYER.prop), a: Vec = { x: 0, y: 0, z: 0 }, b: Vec = { x: 0, y: 0, z: 0 };

const VERDE: [number, number, number] = [1.2, 9, 2], BRASA: [number, number, number] = [9, 2.4, 0.6];

export class Combat {
  g: Game; flares: Flare[] = []; private later: { t: number; f: () => void }[] = [];
  constructor(g: Game) { this.g = g; }
  after(t: number, f: () => void) { this.later.push({ t, f }); }

  /** First thing along a ray: scenery, vehicles or people. */
  cast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, skip: Person | null, skipAuto: Auto | null = null): Ray {
    const g = this.g, h = g.phys.ray(ox, oy, oz, dx, dy, dz, max, BULLET, skipAuto?.v.b.b), o: Ray = { t: max, x: ox + dx * max, y: oy + dy * max, z: oz + dz * max, nx: -dx, ny: -dy, nz: -dz, kind: 'nada', who: null, auto: null, part: 'tronco' }; let car = 0; if (h) { o.t = h.t; o.x = h.x; o.y = h.y; o.z = h.z; o.nx = h.nx; o.ny = h.ny; o.nz = h.nz; const w = g.phys.owner.get(h.col.handle); if (w instanceof Vehicle) { o.kind = 'carro'; o.auto = g.autoOf(w); car = 1; } else o.kind = 'mundo'; }
    for (const p of g.people) {
      if (p === skip || p.gone || p.hidden || (p.auto && p.auto === skipAuto)) continue; const lim = p.auto && p.auto === o.auto ? o.t + 1.5 : o.t, cx = p.p.x - ox, cy = p.p.y + 0.9 - oy, cz = p.p.z - oz, m = cx * dx + cy * dy + cz * dz; if (m < -1 || m > lim + 1) continue; if (cx * cx + cy * cy + cz * cz - m * m > 1.7) continue; const H = p.def.h, low = p.down || p.auto; let best = 1e9, part: Ray['part'] = 'tronco';
      const ball = (x: number, y: number, z: number, r: number, k: Ray['part']) => { const ex = x - ox, ey = y - oy, ez = z - oz, q = ex * dx + ey * dy + ez * dz, d2 = ex * ex + ey * ey + ez * ez - q * q; if (q < 0 || d2 > r * r) return; const t = q - Math.sqrt(r * r - d2); if (t < best) { best = t; part = k; } };
      if (low) { p.chest(a); ball(a.x, a.y, a.z, 0.27, 'tronco'); p.headPos(b); ball(b.x, b.y, b.z, 0.15, 'cabeca'); if (!p.auto) ball(p.p.x, p.p.y + 0.12, p.p.z, 0.25, 'perna'); } else { const cr = p.an.crouch * 0.42; p.headPos(b); ball(b.x, b.y, b.z, 0.14, 'cabeca'); const x = (p.p.x + b.x) / 2, z = (p.p.z + b.z) / 2; ball(x, p.p.y + (1.32 - cr) * H, z, 0.23, 'tronco'); ball(x, p.p.y + (1.05 - cr) * H, z, 0.22, 'tronco'); for (const y of [0.78, 0.52, 0.26]) ball(p.p.x, p.p.y + y * H * (1 - cr * 0.6), p.p.z, 0.19, 'perna'); }
      if (best < lim) { o.t = best; o.x = ox + dx * best; o.y = oy + dy * best; o.z = oz + dz * best; o.kind = 'pessoa'; o.who = p; o.part = part; o.nx = -dx; o.ny = -dy; o.nz = -dz; if (!p.auto) o.auto = null; }
    } void car; return o;
  }
  /** One trigger pull from the muzzle towards a point. */
  shoot(by: Person, gun: Gun, to: Vec, o: { spread?: number; from?: Vec; mul?: number; tipo?: Muni } = {}) {
    const g = this.g, G = GUNS[gun], m = o.from ?? by.muzzle(a, G.len), mx = m.x, my = m.y, mz = m.z; let dx = to.x - mx, dy = to.y - my, dz = to.z - mz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; by.an.play('atira'); by.an.recoil = Math.min(1, by.an.recoil + G.kick * 22); g.audio?.at(G.snd, mx, my, mz, 1, G.tom * (0.97 + g.rnd() * 0.06), 260); g.noise(mx, mz, gun === 'sinal' ? 30 : 75, by); const tipo = o.tipo ?? 'comum', U = MUNI[tipo];
    if (gun === 'sinal') { this.flares.push({ x: mx, y: my, z: mz, vx: dx * 52, vy: dy * 52 + 2, vz: dz * 52, t: 0, by, stuck: false, smoke: 0 }); g.fx.flash(mx, my, mz, 10, 16, 5, 2, 0.12); return; }
    if (G.modo === 'foguete' || G.modo === 'lanca') { const r = (o.spread ?? 1) * G.spread, ex = dx + (g.rnd() - 0.5) * r, ez = dz + (g.rnd() - 0.5) * r, fg = G.modo === 'foguete', v = fg ? 30 : 44, L = Math.hypot(to.x - mx, to.z - mz); g.fx.muzzle(mx, my, mz, dx, dy, dz, fg ? 2.4 : 1.4); if (fg) { g.fx.puff(mx - dx * 1.5, my - dy * 1.5, mz - dz * 1.5, 7, 0.9, [0.85, 0.84, 0.86], 0.5, 0.5, 1.4, 2.5); } g.arsenal.solta(fg ? 'rojao' : 'jaca', by, mx, my, mz, ex * v, dy * v + (fg ? 0 : Math.min(6.5, (L * 9.8) / (2 * v))), ez * v); return; }
    g.fx.muzzle(mx, my, mz, dx, dy, dz, G.classe === 'escopeta' ? 1.6 : G.classe === 'precisao' ? 1.8 : G.classe === 'pistola' ? (gun === 'magnum' ? 1.3 : 0.9) : 1.15); const sp = (o.spread ?? 1) * G.spread * U.spread;
    for (let i = 0; i < G.pellets; i++) {
      const r = sp * Math.sqrt(g.rnd()), q = g.rnd() * 6.283, ux = Math.abs(dy) < 0.9 ? -dz : 1, uz = Math.abs(dy) < 0.9 ? dx : 0, ul = Math.hypot(ux, uz) || 1, u = ux / ul, w = uz / ul, vx = dy * w, vy = dz * u - dx * w, vz = -dy * u, cx = Math.cos(q) * r, cy = Math.sin(q) * r; let ex = dx + u * cx + vx * cy, ey = dy + vy * cy, ez = dz + w * cx + vz * cy; const el = Math.hypot(ex, ey, ez); ex /= el; ey /= el; ez /= el;
      const h = this.cast(mx - dx * 0.25, my - dy * 0.25, mz - dz * 0.25, ex, ey, ez, G.range * 1.6, by, by.auto); if (G.pellets === 1 || i < 3) g.fx.tracer(mx, my, mz, h.x, h.y, h.z, tipo === 'tracante' ? VERDE : tipo === 'fogo' ? BRASA : undefined); if (tipo === 'fogo' && i % 2 === 0) { const f = Math.min(h.t, 9); for (let j = 0; j < 3; j++) { const u = (0.15 + g.rnd() * 0.85) * f; g.fx.fire(mx + ex * u, my + ey * u, mz + ez * u, 0.34, ex * 6, ez * 6); } } this.strike(by, gun, h, ex, ey, ez, o.mul ?? 1, tipo);
    }
  }
  private strike(by: Person, gun: Gun, h: Ray, dx: number, dy: number, dz: number, mul: number, tipo: Muni = 'comum') {
    const g = this.g, G = GUNS[gun], U = MUNI[tipo], fall = clamp(1.25 - h.t / G.range, 0.25, 1); let dmg = G.dmg * fall * mul; if (h.kind === 'pessoa') { const p = h.who!, k = h.part === 'cabeca' ? 2.6 : h.part === 'perna' ? 0.62 : 1; if (tipo === 'borracha') { this.derruba(by, p, dmg * k * U.gente, dx, dz, h); return; } dmg *= p.armor > 0 ? U.colete : U.gente; g.fx.puff(h.x, h.y, h.z, 3, 0.16, [0.42, 0.05, 0.05], 0.5, 0.2, 0.35, 0.5); g.audio?.at('carne', h.x, h.y, h.z, 0.6); const was = p.dead, dead = p.hurt(dmg * k, by, 'tiro', dx, dz); if (p.rag && !was) { const i = h.part === 'cabeca' ? 2 : h.part === 'perna' ? 7 : 1; p.rag.push(i, dx * dmg * 1.6, dy * dmg * 1.2 + (dead ? 14 : 4), dz * dmg * 1.6); } if (by === g.player.me) g.player.hitmark(dead, h.part === 'cabeca'); return; }
    dmg *= U.carro; if (h.kind === 'carro') { const c = h.auto; if (tipo === 'fogo') g.fx.fire(h.x, h.y, h.z, 0.6); g.fx.sparks(h.x, h.y, h.z, 7, 4, h.nx, h.ny, h.nz); g.audio?.at('lata', h.x, h.y, h.z, 0.5); if (c) { g.blame.set(c, by); const v = c.v; v.damage(dmg * 1.15); v.b.b.applyImpulseAtPoint({ x: dx * dmg * 5, y: dy * dmg * 5, z: dz * dmg * 5 }, h, true); if (dmg > 16 && g.rnd() < 0.5) v.dent(h, 0.02); const W = (v as unknown as { wheels?: { d: { x: number; y: number; z: number; r: number }; flat: boolean }[] }).wheels; if (W && v.kind !== 'aviao') for (const w of W) { v.b.at(w.d.x, w.d.y, w.d.z, b); if (!w.flat && Math.hypot(h.x - b.x, h.y - b.y, h.z - b.z) < w.d.r + 0.06 && v.spec.m < 5000) { w.flat = true; g.audio?.at('pneu', h.x, h.y, h.z, 1); } } c.brain && g.traffic?.scare(c, by); } if (by === g.player.me) g.player.hitmark(false, false); return; }
    if (h.kind === 'mundo') { g.fx.marks.spot(h.x, h.y, h.z, h.nx, h.ny, h.nz, 0.045, 0.85, 0x0c0b0a); g.fx.puff(h.x + h.nx * 0.05, h.y + h.ny * 0.05, h.z + h.nz * 0.05, 2, 0.22, [0.7, 0.67, 0.6], 0.4, 0.4, 0.6, 0.6); if (g.rnd() < 0.5) g.fx.sparks(h.x, h.y, h.z, 3, 3, h.nx, h.ny, h.nz); if (g.rnd() < 0.3) g.audio?.at('ricochete', h.x, h.y, h.z, 0.35, 0.9 + g.rnd() * 0.3); if (h.y < 0.4 && g.sea.isWater(h.x, h.z)) g.fx.splash(h.x, 0.05, h.z, 1.4); g.debris.kick(h.x, h.y, h.z, dx * 4, dz * 4, 0.3); }
  }
  /** Rubber rounds: they hurt, they knock down, they never kill. */
  private derruba(by: Person, p: Person, d: number, dx: number, dz: number, h: Ray) { const g = this.g; g.audio?.at('pancada', h.x, h.y, h.z, 0.6, 1.3); p.borracha += d; p.hurt(Math.max(0, Math.min(d, p.hp - 4)), by, 'soco', dx, dz); if (!p.down && !p.auto && !p.invincible && (p.borracha > 26 || h.part === 'cabeca' || p.hp < 30)) { p.fall(dx * 3.2, 1.4, dz * 3.2, 2, 0.35); if (p !== g.player.me) p.tonto = 7 + g.rnd() * 5; p.borracha = 0; } if (by === g.player.me) g.player.hitmark(false, h.part === 'cabeca'); }
  /** Punch, kick or bat: whoever stands within reach in front. */
  melee(by: Person, reach: number, dmg: number, heavy: boolean, snd = heavy ? 'pancada' : 'soco', tom = 1): Person | null {
    const g = this.g, s = Math.sin(by.yaw), k = Math.cos(by.yaw); let best: Person | null = null, bd = reach; for (const p of g.people) { if (p === by || p.dead || p.gone || p.auto || Math.abs(p.p.y - by.p.y) > 1.2) continue; const dx = p.p.x - by.p.x, dz = p.p.z - by.p.z, d = Math.hypot(dx, dz); if (d > bd || (dx * s + dz * k) / (d || 1) < 0.45) continue; bd = d; best = p; }
    const dx = s, dz = k; if (best) { g.audio?.at(snd, best.p.x, best.p.y + 1.3, best.p.z, 0.9, tom * (0.92 + g.rnd() * 0.16)); const dead = best.hurt(dmg, by, 'soco', dx, dz); best.v.x += dx * 1.6; best.v.z += dz * 1.6; if (!dead && !best.down && (heavy ? g.rnd() < 0.6 : best.hp < 40 && g.rnd() < 0.5)) best.fall(dx * 2.6, 1.3, dz * 2.6, 2.5, 0.8); if (best.rag) best.rag.push(1, dx * 70, 22, dz * 70); if (by === g.player.me) { g.player.hitmark(dead, false); g.cam.shake(heavy ? 0.35 : 0.2); g.input.rumble(0.5, 0.4, 80); } return best; }
    const h = g.phys.ray(by.p.x, by.p.y + 1.15, by.p.z, s, 0, k, reach, BULLET); if (h) { const w = g.phys.owner.get(h.col.handle); if (w instanceof Vehicle) { const c = g.autoOf(w); if (c) { w.damage(dmg * 0.5); if (heavy) w.dent(h, 0.05); g.audio?.at('lataria', h.x, h.y, h.z, 0.7); g.traffic?.scare(c, by); g.crime('vandalismo', by); } } else { g.audio?.at('batida', h.x, h.y, h.z, 0.4); g.debris.kick(by.p.x + s * 0.6, by.p.y, by.p.z + k * 0.6, s * 5, k * 5, 0.8); } } return null;
  }
  tick(dt: number) {
    for (let i = this.later.length - 1; i >= 0; i--) { const l = this.later[i]; if ((l.t -= dt) <= 0) { this.later.splice(i, 1); l.f(); } } const g = this.g;
    for (let i = this.flares.length - 1; i >= 0; i--) {
      const f = this.flares[i]; f.t += dt; if (f.t > 9) { this.flares.splice(i, 1); continue; } if (!f.stuck) { f.vy -= 5.5 * dt; const l = Math.hypot(f.vx, f.vy, f.vz), d = l * dt, h = this.cast(f.x, f.y, f.z, f.vx / l, f.vy / l, f.vz / l, d, f.by); if (h.kind !== 'nada') { f.stuck = true; f.x = h.x; f.y = h.y; f.z = h.z; if (h.who) { h.who.hurt(60, f.by, 'fogo', f.vx / l, f.vz / l); } else if (h.auto) { h.auto.v.damage(420); if (f.by) g.blame.set(h.auto, f.by); } if (h.who || h.auto) f.t = Math.max(f.t, 6); } else { f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (f.t < 2.2) f.vy += 3 * dt; } }
      g.fx.light(f.x, f.y + 0.2, f.z, 34, 26, 5.5, 3, 3); g.fx.glow(f.x, f.y, f.z, 0.9, 9, 1.6, 0.9, 1); if ((f.smoke += dt) > 0.03) { f.smoke = 0; g.fx.smoke.add({ x: f.x, y: f.y, z: f.z, vy: 0.6, life: 2.6, s0: 0.15, s1: 1.2, r: 0.95, g: 0.5, b: 0.45, a: 0.34, wind: 0.5 }); g.fx.spark.add({ x: f.x, y: f.y, z: f.z, vx: (g.rnd() - 0.5) * 2, vy: g.rnd(), vz: (g.rnd() - 0.5) * 2, life: 0.4, s0: 0.05, s1: 0.01, r: 9, g: 2.4, b: 1.2, a: 1, grav: 4 }); }
    }
  }
  /** Blast: hurts, throws and sets off a chain when other vehicles are close. */
  blast(x: number, y: number, z: number, s: number, by: Person | null, from: Auto | null) {
    const g = this.g, R = 9.5 * s; g.fx.explosion(x, y, z, s); const gy = g.phys.floor(x, z, y + 1); if (y - gy < 3) g.fx.marks.spot(x, gy, z, 0, 1, 0, 3.2 * s, 0.85, 0x080706); g.audio?.at('explosao', x, y, z, 1, 0.92 + g.rnd() * 0.16, 500); g.cam.shake(1.5, { x, y, z }); g.input.rumble(1 * sat(1 - Math.hypot(x - g.eye.x, z - g.eye.z) / 60), 0.6, 420); g.noise(x, z, 140, by);
    for (const p of [...g.people]) { if (p.gone || p.auto) continue; const dx = p.p.x - x, dy = p.p.y + 0.9 - y, dz = p.p.z - z, d = Math.hypot(dx, dy, dz); if (d > R) continue; const k = 1 - d / R, dead = p.hurt(150 * k * k + 12 * k, by, 'explosao', dx / d, dz / d); if (!dead && k > 0.25 && !p.invincible) p.fall(0, 0, 0, 4); if (p.rag) p.rag.kick((dx / d) * 11 * k, 3 + 6 * k, (dz / d) * 11 * k, 5); }
    for (const c of g.autos) { if (c === from || c.gone) continue; const q = c.v.b.p, dx = q.x - x, dy = q.y + 0.5 - y, dz = q.z - z, d = Math.max(1, Math.hypot(dx, dy, dz)); if (d > R) continue; const k = 1 - d / R, m = c.v.spec.m, J = Math.min(m * 7, 9500) * k; c.v.b.b.applyImpulse({ x: (dx / d) * J, y: J * 0.7, z: (dz / d) * J }, true); c.v.damage(900 * k * k); if (by) g.blame.set(c, by); } g.debris.blast(x, y, z, R * 1.1, 11 * s); if (by) g.crime('explosao', by, x, z);
  }
}
