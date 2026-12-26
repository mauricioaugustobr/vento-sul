// On foot nobody stays inside a vehicle or a wall. A scene, a change from one hero to the other, a fall or a car that rolls up can leave somebody there, and from within a solid the walking controller finds no way out.
import { clamp } from '../core/math.ts';
import { LAYER, mask, type Vec } from '../physics/world.ts';
import type { Game } from '../game/game.ts';
import type { Auto } from './auto.ts';
import { aPe } from './contato.ts';

const PAREDE = mask(LAYER.body, LAYER.world | LAYER.guarda), CHEIO = mask(LAYER.body, LAYER.world | LAYER.car | LAYER.loose | LAYER.prop | LAYER.guarda);

/** The vehicle whose body somebody standing at `p` overlaps. */
export function dentroDe(g: Game, p: Vec): Auto | null {
  const W = g.player.walker; for (const a of g.autos) { if (a.gone) continue; const b = a.v.b, m = a.v.model, R = Math.max(m.L, m.W) / 2 + 0.6, dx = p.x - b.p.x, dz = p.z - b.p.z; if (dx * dx + dz * dz > R * R || p.y > b.p.y + m.H + 0.4 || p.y + 1.8 < b.p.y - 0.4) continue; if (W.toca(p.x, p.y + 0.02, p.z, a.v)) return a; } return null;
}

/** The nearest place where somebody at `p` can stand and take a step: beside the vehicle they are in, otherwise all around, and never on the other side of a wall while there is another way. `largo`: how far one must be able to walk from there. */
export function fora(g: Game, p: Vec, a: Auto | null = dentroDe(g, p), largo = 0.9): Vec | null {
  const W = g.player.walker, F = g.phys, nada = g.sea.isWater(p.x, p.z) && p.y < g.sea.height(p.x, p.z) - 1;
  const bom = (x: number, z: number, parede: boolean): Vec | null => {
    let y = F.floor(x, z, p.y + 1.15); if (nada && g.sea.isWater(x, z)) y = Math.max(y, p.y); else if (Math.abs(y - p.y) > 1.15) return null; if (!nada && g.sea.isWater(x, z) && g.sea.height(x, z) - y > 1.1) return null;
    if (!W.fits(x, y + 0.02, z)) return null; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (parede && d > 0.05 && F.ray(p.x, p.y + 1, p.z, dx / d, 0, dz / d, d, PAREDE)) return null;
    for (let k = 0; k < 8; k++) { const s = Math.sin((k * Math.PI) / 4), c = Math.cos((k * Math.PI) / 4); let ok = true; for (let u = 0.45; ok && u <= largo; u += 0.45) ok = W.fits(x + s * u, y + 0.12, z + c * u); if (ok) return { x, y, z }; } return null;
  };
  if (a && !a.gone) {
    const b = a.v.b, m = a.v.model, w = Math.min(m.W, 3.4) / 2 + 0.5, l = m.L / 2 + 0.5, yaw = b.yaw(), c = Math.cos(yaw), s = Math.sin(yaw), dx = p.x - b.p.x, dz = p.z - b.p.z, lx = dx * c - dz * s, lz = dx * s + dz * c, L: [number, number, number][] = [];
    for (const e of [0, 0.55, -0.55, 1.1, -1.1, 1.8, -1.8]) { const u = clamp(lx + e, -w, w), v = clamp(lz + e, -l, l), k = Math.abs(e) * 0.5; L.push([w, v, w - lx + k], [-w, v, w + lx + k], [u, l, l - lz + k], [u, -l, l + lz + k]); }
    for (const [u, v] of L.sort((i, j) => i[2] - j[2])) { const q = bom(b.p.x + u * c + v * s, b.p.z - u * s + v * c, true); if (q) return q; }
  }
  for (const parede of [true, false]) for (let r = 0.5; r <= 8; r += 0.5) for (let k = 0; k < 16; k++) { const t = (k / 16) * Math.PI * 2 + r, q = bom(p.x + Math.sin(t) * r, p.z + Math.cos(t) * r, parede); if (q) return q; }
  return null;
}

/** Is there any direction in which one can walk a metre and a half? */
function saida(g: Game, p: Vec): boolean { const W = g.player.walker; for (let k = 0; k < 16; k++) { const s = Math.sin((k * Math.PI) / 8), c = Math.cos((k * Math.PI) / 8); let ok = true; for (let u = 0.3; ok && u <= 1.5; u += 0.3) ok = W.fits(p.x + s * u, p.y + 0.12, p.z + c * u); if (ok) return true; } return false; }

/** Moves a vehicle off the mark of a scene, to the nearest place at least `longe` metres away where it fits on level ground. */
export function estaciona(g: Game, a: Auto, x: number, z: number, longe = 5): boolean {
  const F = g.phys, b = a.v.b, m = a.v.model, w = Math.min(m.W, 3.4) / 2, l = m.L / 2, yaw = b.yaw(), c = Math.cos(yaw), s = Math.sin(yaw), t0 = Math.atan2(b.p.x - x, b.p.z - z), y0 = F.floor(b.p.x, b.p.z, b.p.y + 0.6);
  for (let r = longe; r <= 26; r += 1.5) for (let k = 0; k < 16; k++) {
    const t = t0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (Math.PI / 8), px = x + Math.sin(t) * r, pz = z + Math.cos(t) * r, y = F.floor(px, pz, y0 + 1.5); if (Math.abs(y - y0) > 1 || g.sea.isWater(px, pz)) continue;
    let ok = true; for (const [u, v] of [[-w, -l], [w, -l], [w, l], [-w, l]]) if (Math.abs(F.floor(px + u * c + v * s, pz - u * s + v * c, y + 1.2) - y) > 0.4) ok = false; if (!ok || !F.livre(px, y, pz, yaw, w + 0.3, m.H / 2, l + 0.3, CHEIO, b.b)) continue;
    a.v.place(px, y + (b.p.y - y0 > 0 ? Math.min(b.p.y - y0, 0.5) : 0) + 0.05, pz, yaw); return true;
  }
  return false;
}

/** Watches over the couple, frame after frame. */
export class Solto {
  private dentro = 0; private preso = 0; private canto = 0; private rumos = 0; private x = 0; private z = 0; private cx = 0; private cz = 0; private ex = 0; private ez = 0; private par = 0;
  tick(g: Game, dt: number) {
    const P = g.player, W = P.walker, film = !!g.dir?.run?.film, q = g.par;
    if (!film && q && !q.away && aPe(q.p) && q.p !== P.me) { const a = dentroDe(g, q.p.p); this.par = a ? this.par + dt : 0; if (this.par > 0.3) { this.par = 0; const l = fora(g, q.p.p, a); if (l) { q.p.place(l.x, l.y + 0.02, l.z, q.p.yaw); q.p.an.ease(0.25); } } } else this.par = 0;
    if (film || !W.enabled || W.sai || P.auto || P.me.down || P.me.boarding || (W.mode !== 'chao' && W.mode !== 'ar' && W.mode !== 'agua')) { this.dentro = this.preso = this.canto = this.rumos = 0; this.x = this.cx = this.ex = W.p.x; this.z = this.cz = this.ez = W.p.z; return; }
    const p = W.p, a = dentroDe(g, p); this.dentro = a && !(a.kind === 'barco' && W.groundCar === a.v) ? this.dentro + dt : 0;
    // pushing without getting anywhere, inside something
    const quer = Math.hypot(W.wish.x, W.wish.z) > 0.5; if (!quer || Math.hypot(p.x - this.x, p.z - this.z) > 0.06) { this.preso = 0; this.x = p.x; this.z = p.z; } else this.preso += dt;
    // a pocket between a car and walls: tried this way and that and still there
    this.cx = Math.min(this.cx, p.x); this.cz = Math.min(this.cz, p.z); this.ex = Math.max(this.ex, p.x); this.ez = Math.max(this.ez, p.z); if (Math.hypot(this.ex - this.cx, this.ez - this.cz) > 1.7) { this.cx = this.ex = p.x; this.cz = this.ez = p.z; this.canto = this.rumos = 0; } else if (quer) { this.canto += dt; this.rumos |= 1 << (Math.round(Math.atan2(W.wish.x, W.wish.z) / (Math.PI / 4)) & 7); }
    let n = 0; for (let k = this.rumos; k; k &= k - 1) n++; const cercado = this.canto > 3 && n >= 4 && !saida(g, p); if (this.canto > 3 && !cercado) this.canto = this.rumos = 0;
    if (this.dentro > 0.12 || (this.preso > 0.45 && !W.fits(p.x, p.y + 0.02, p.z)) || cercado) { const l = fora(g, p, a, cercado ? 2.7 : 0.9); if (l) W.desliza(l.x, l.y + 0.02, l.z); this.dentro = this.preso = this.canto = this.rumos = 0; }
  }
}
