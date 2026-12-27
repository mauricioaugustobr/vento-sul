// Lightning when it rains: where it falls, what it does there, and the thunder that comes after. It likes high places, keeps its distance from the player, and now and then takes the light of the neighbourhood with it.
import { clamp, hypot } from '../core/math.ts';
import { PREFABS } from '../world/layout.ts';
import { zonaDe } from '../world/map.ts';
import type { Game } from './game.ts';

/** Seconds between two bolts: shortest wait, and how much longer it may take. */
const RITMO = { chuva: [6, 9], temporal: [2.6, 4.6] } as const, LONGE = 34;
export class Tempestade {
  g: Game; t = 2.5; /** bolts so far, and the last one */ n = 0; ultimo = { x: 0, y: 0, z: 0, d: 0 }; /** the tops that call the lightning, highest first */ pontas: [number, number, number][] = [];
  constructor(g: Game) {
    this.g = g; const T = g.lay.inst.filter((q) => PREFABS[q.n].h * q.s > 17).map((q): [number, number, number] => [q.x, q.y + PREFABS[q.n].h * q.s - 0.4, q.z]).sort((a, b) => b[1] - a[1]);
    for (const p of T) if (this.pontas.length < 12 && this.pontas.every((q) => hypot(q[0] - p[0], q[2] - p[2]) > 70)) this.pontas.push(p);
  }
  /** A place for the next bolt: one of the high points in sight, or the highest of a few spots, most of them in front of the camera. */
  private onde(forte: boolean): [number, number, number] {
    const g = this.g, e = g.eye, P = g.player, r = g.rnd, livre = (x: number, z: number) => hypot(x - P.x, z - P.z) > LONGE, A = this.pontas.filter((p) => hypot(p[0] - e.x, p[2] - e.z) < 1500 && livre(p[0], p[2])); if (A.length && r() < 0.34) return A[Math.floor(r() ** 2.6 * A.length)];
    let q: [number, number, number] = [e.x + 400, 0, e.z], m = -1e9; const perto = forte && r() < 0.17; for (let i = 0; i < 5; i++) { const a = g.cam.yaw + (r() < 0.78 ? (r() - 0.5) * 1.8 : r() * 6.28), d = perto ? 48 + r() * 62 : forte ? 110 + r() * 560 : 240 + r() * 760, x = e.x + Math.sin(a) * d, z = e.z + Math.cos(a) * d; if (!livre(x, z)) continue; const y = Math.max(0, g.ter.y(x, z)), k = y + r() * 30; if (k > m) { m = k; q = [x, y, z]; } }
    if (perto) q[1] = Math.max(q[1], g.phys.floor(q[0], q[2])); return q;
  }
  /** One bolt, with everything that goes with it. */
  cai(x: number, y: number, z: number, forca = 1) {
    const g = this.g, P = g.player, d = Math.hypot(x - P.x, y - P.y, z - P.z), mar = y < 0.05 && g.ter.y(x, z) < 0; this.n++; this.ultimo = { x, y, z, d }; g.fx.bolt(x, y, z, forca); g.env.flash = Math.max(g.env.flash, 0.36 + 0.3 * clamp(1 - d / 1000, 0, 1));
    if (d < 420) { if (mar) g.fx.splash(x, 0.1, z, 9); else { g.fx.sparks(x, y + 0.2, z, 60, 11); g.fx.puff(x, y + 0.5, z, 9, 2.2, [0.55, 0.56, 0.6], 0.34, 1.6, 2.2, 1.6); } }
    if (!mar && d < 160 && Math.abs(g.phys.floor(x, z, y + 1.5) - y) < 0.6) g.fx.marks.spot(x, y, z, 0, 1, 0, 1.5, 0.8, 0x0a0908); if (d < 150) g.cam.shake(0.55 * (1 - d / 150), { x, y, z }); if (d < 190) g.peds?.noise(x, z, 24, null);
    // the sound travels by itself: the audio waits for as long as it takes to arrive
    if (d < 260) g.audio?.at('raio', x, Math.min(y, P.y + 30), z, 1, 0.92 + g.rnd() * 0.16, 700); g.audio?.at('trovao', x, 60, z, 1, 0.78 + g.rnd() * 0.36, 1800);
  }
  update(dt: number) {
    const g = this.g, R = RITMO[g.env.weather as 'chuva' | 'temporal']; if (!R || g.env.rain < 0.3) { this.t = Math.min(this.t, 2.5); return; } if ((this.t -= dt) > 0) return; const forte = g.env.weather === 'temporal'; this.t = R[0] + g.rnd() * R[1];
    const T = g.apagao.paraRaio(); if (T) { this.cai(T.x, T.y + 7.6, T.z); g.combat.after(0.12, () => g.apagao.comeca(zonaDe(T.x, T.z), T)); return; } const [x, y, z] = this.onde(forte); this.cai(x, y, z, forte ? 1 : 0.8);
  }
}
