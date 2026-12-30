// People move like people: feet do not slide, the way into a car goes through its door, and whoever lies on the ground gets up.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import { clip, has } from '../src/actors/clips.ts';
import { Anim } from '../src/actors/motion.ts';
import { B } from '../src/actors/rig.ts';
import type { Game } from '../src/game/game.ts';
import { level, newGame, run } from './headless.ts';

let g: Game, a: Auto; const P = () => g.player, me = () => P().me, tap = (k: 'veiculo' | 'pular') => { g.input.tap(k, true); run(g, 0.05); g.input.tap(k, false); };
const beside = (x: number, z: number) => { const b = a.v.b; P().warp(b.p.x + b.l.x * x + b.f.x * z, b.p.y + 0.15, b.p.z + b.l.z * x + b.f.z * z, b.yaw()); run(g, 0.5); };
/** Mean speed of the point of contact, hip excursion and foot clearance. */
function walk(id: string, v: number, lateral = 0, crouch = 0) {
  const an = new Anim(g.crowd.defs.get(id)!), dt = 1 / 60; let slide = 0, lo = 9, hi = 0, n = 0; const last: (number[] | null)[] = [null, null]; let z = 0, up = 0;
  an.crouch = crouch;
  for (let i = 0; i < 360; i++) {
    z += v * dt; an.update(dt, lateral, v, 0); an.r.setRoot((i + 1) * lateral * dt, 0, z, 0); if (i < 90) continue; const h = an.r.P[B.hips * 3 + 1]; lo = Math.min(lo, h); hi = Math.max(hi, h);
    for (let s = 0; s < 2; s++) { const f = s ? B.footR : B.footL, H = an.r.point(f, 0, -an.r.d.ank, -0.045 * an.r.d.h), T = an.r.point(f, 0, -an.r.d.ank, 0.128 * an.r.d.h), c = H[1] < T[1] ? H : T, k = H[1] < T[1] ? 0 : 1, q = last[s]; expect(c[1]).toBeGreaterThan(-0.012); if (c[1] < 0.004 && q && q[3] === k) { const d = Math.hypot(c[0] - q[0], c[2] - q[2]) / dt; slide += d; n++; } if (c[1] > 0.02) up = Math.max(up, c[1]); last[s] = c[1] < 0.004 ? [c[0], c[1], c[2], k] : null; }
  } return { slide: slide / Math.max(1, n), contacts: n, bob: hi - lo, up };
}

describe('movimento', () => {
  beforeAll(async () => { g = await newGame(); const [x, y, z] = level(g); g.spawnPlayer('teo', x + 5, y + 0.2, z, 0, {}); run(g, 0.6); a = g.auto('hum', x, y + 0.2, z, 0, {}); run(g, 1.5); }, 60000);

  it('tem gravações de pessoas para tudo o que se faz no jogo', () => { for (const n of ['anda', 'anda_f', 'pressa', 'trote', 'corre', 'tras', 'lado', 'agacha', 'agachado', 'parado', 'pronto', 'guarda', 'pula', 'salta', 'rola', 'levanta_f', 'levanta_c', 'senta', 'crawl', 'peito', 'fala1', 'fala2', 'fala3', 'ouve']) expect(has(n), n).toBe(true); expect(clip('anda').v).toBeGreaterThan(1); });
  it('pisa sem escorregar, andando e correndo', () => { for (const [id, v] of [['teo', 1.65], ['p_old', 0.8], ['cop_m', 1.4], ['teo', 4.3], ['guard', 7]] as [string, number][]) { const w = walk(id, v); expect(w.slide, `${id} a ${v} m/s`).toBeLessThan(0.16 + v * 0.03); expect(w.bob, `${id} a ${v} m/s`).toBeLessThan(0.13); expect(w.up).toBeGreaterThan(0.03); } });
  it.each(['teo', 'nando'])('%s mantém o apoio dos dois lados, de pé e agachado', id => {
    for (const sign of [-1, 1]) for (const crouch of [0, 1]) {
      const w = walk(id, 0, sign * (crouch ? 1.1 : 1.8), crouch);
      expect(w.contacts).toBeGreaterThan(60);
      expect(w.slide).toBeLessThan(.12);
      expect(w.up).toBeGreaterThan(.025);
    }
  });
  it.each(['teo', 'nando'])('%s mantém os braços relaxados ao andar bem devagar', id => {
    const a = new Anim(g.crowd.defs.get(id)!);
    let spread = 0;
    for (let i = 0; i < 180; i++) {
      a.update(1 / 60, 0, .3, 0);
      if (i < 60) continue;
      const p = a.r.P;
      spread = Math.max(spread, Math.abs(p[B.handL * 3] - p[B.armL * 3]), Math.abs(p[B.handR * 3] - p[B.armR * 3]));
    }
    expect(spread).toBeLessThan(.14);
  });
  it.each(['teo', 'nando'])('%s encurta o passo ao circular sem virar o tronco', id => {
    const a = new Anim(g.crowd.defs.get(id)!);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 360; i++) {
      const x = 1.9 * Math.sin(3 * i / 60), z = 1.9 * Math.cos(3 * i / 60);
      a.moved = [x / 60, z / 60, 0];
      a.update(1 / 60, x, z, 0);
      if (i < 80) continue;
      const h = a.r.P[B.hips * 3 + 1];
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
    expect(hi - lo).toBeLessThan(.20);
  });
  it.each(['teo', 'nando'])('%s passa da caminhada ao trote sem puxar a bacia para baixo', id => {
    expect(walk(id, 2.45).bob).toBeLessThan(.09);
    const a = new Anim(g.crowd.defs.get(id)!);
    let jump = 0;
    for (let i = 0; i < 180; i++) {
      const h = a.r.P[1], v = Math.min(7, i / 60 * 11);
      a.moved = [0, v / 60, 0];
      a.update(1 / 60, 0, v, 0);
      if (i > 12) jump = Math.max(jump, Math.abs(a.r.P[1] - h));
    }
    expect(jump).toBeLessThan(.035);
  });
  it('entra pela porta do motorista, que abre e fecha', () => {
    beside(1.6, -0.4); expect(P().near?.a).toBe(a); tap('veiculo'); expect(P().enter).not.toBeNull(); let open = 0, hand = 9; expect(run(g, 7, () => { open = Math.max(open, a.doors[0]); const b = me().boarding; if (b && b.into.t > 0.26 && b.into.t < 0.36) { const D = a.v.model.door!, h = { x: 0, y: 0, z: 0 }; a.at(D.pivot[0] + D.handle[0], D.pivot[1] + D.handle[1], D.pivot[2] + D.handle[2], h); const q = me().an.r.point(B.fingL, 0, 0, 0); hand = Math.min(hand, Math.hypot(q[0] - h.x, q[1] - h.y, q[2] - h.z)); } return P().auto === a; })).toBe(true);
    expect(open).toBeGreaterThan(0.9); expect(hand).toBeLessThan(0.09); run(g, 0.4); expect(a.doors[0]).toBe(0); expect(a.doors[1]).toBe(0); expect(a.driver).toBe(me()); expect(me().an.body).toBe('volante');
  });
  it('sai do carro e fica de pé ao lado dele', () => {
    tap('veiculo'); expect(P().auto).toBeNull(); expect(run(g, 4, () => !P().enter)).toBe(true); run(g, 0.8); expect(a.doors[0]).toBe(0); const b = a.v.b, dx = P().x - b.p.x, dz = P().z - b.p.z, side = dx * b.l.x + dz * b.l.z; expect(side).toBeGreaterThan(0.95); expect(side).toBeLessThan(1.9); expect(P().walker.enabled).toBe(true); expect(me().an.body).toBe('pe'); expect(me().hp).toBe(100);
  });
  it('dá a volta no carro quando está do lado do carona', () => { beside(-1.6, 0); tap('veiculo'); expect(run(g, 9, () => P().auto === a)).toBe(true); expect(me().seat).toBe(0); tap('veiculo'); expect(run(g, 4, () => !P().enter)).toBe(true); });
  it('desiste de entrar quando o jogador anda', () => { beside(3.4, -2.6); run(g, 0.2); if (!P().near) return; tap('veiculo'); run(g, 0.3); g.input.touch.my = 1; run(g, 0.3); g.input.touch.my = 0; expect(P().enter).toBeNull(); expect(P().auto).toBeNull(); });
  it('levanta do chão de frente e de costas', () => { for (const spin of [2, -2]) { beside(6, 0); P().tumble(2.4 * Math.sign(spin), 1, 2, spin); expect(run(g, 9, () => !me().down)).toBe(true); expect(me().riseT).toBeGreaterThan(0.5); expect(run(g, 3, () => me().riseT <= 0)).toBe(true); run(g, 0.7); const h = me().an.r.point(B.head, 0, 0, 0); expect(h[1] - P().y).toBeGreaterThan(1.25); expect(P().walker.enabled).toBe(true); } });
  it('pula e cai em pé', () => { beside(5, 3); const hp = me().hp; tap('pular'); expect(run(g, 1, () => me().an.body === 'ar')).toBe(true); expect(run(g, 2, () => me().an.body === 'pe')).toBe(true); run(g, 1); expect(me().hp).toBe(hp); });
});
