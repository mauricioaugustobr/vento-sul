// The caramel mongrel: he walks without sliding, wags his tail, comes when somebody is kind, and nothing can hurt him.
import { describe, expect, it } from 'vitest';
import { CaoAnim, type Pose } from '../src/actors/cao.ts';
import { B, NB, RigDef } from '../src/actors/rig.ts';
import { VAZIO } from './vazio.ts';
import { assets, newGame, run } from './headless.ts';

const def = async () => new RigDef('caramelo', (await assets()).people.get('caramelo/body.0')!);
const PATAS = [B.toeL, B.fingL, B.toeR, B.fingR];
const mundo = (a: CaoAnim, b: number, z: number) => [a.r.P[b * 3], a.r.P[b * 3 + 1], a.r.P[b * 3 + 2] + z];

describe('the caramel mongrel moves like a dog', () => {
  it('has a body in three levels of detail, on the bones the crowd draws', async () => {
    const A = (await assets()).people, n = [0, 1, 2].map((l) => A.get('caramelo/body.' + l)!.idx.length / 3); expect(n[0]).toBeGreaterThan(8000); expect(n[1]).toBeLessThan(5000); expect(n[2]).toBeLessThan(1400); const d = await def(); expect(d.J.length).toBe(NB); expect(d.quadro).toBe(true); expect(d.hipY).toBeGreaterThan(0.4); expect(d.hipY).toBeLessThan(0.55);
  });
  it('keeps the paws that carry him where they are, at a walk, a trot and a gallop', async () => {
    const d = await def(); for (const v of [0.8, 1.15, 2.6, 6.5]) {
      const a = new CaoAnim(d), dt = 1 / 120; for (let i = 0; i < 240; i++) a.update(dt, v, 0); let z = 0, n = 0, s = 0; const ult = PATAS.map((b) => mundo(a, b, z)); for (let i = 0; i < 360; i++) { a.update(dt, v, 0); z += v * dt; PATAS.forEach((b, k) => { const q = mundo(a, b, z), o = ult[k]; if (q[1] < 0.036 && o[1] < 0.036) { n++; s += Math.abs(q[2] - o[2]) / dt; } ult[k] = q; }); }
      expect(n, `paws on the ground at ${v} m/s`).toBeGreaterThan(60); expect(s / n, `slip at ${v} m/s`).toBeLessThan(0.16 + v * 0.05);
    }
  });
  it('puts no paw into the ground and stays in one piece, whatever he does', async () => {
    const d = await def(), g = (await assets()).people.get('caramelo/body.0')!, usa = new Set<number>(); for (let i = 0; i < g.joints!.length; i++) if (g.weights![i]) usa.add(g.joints![i]); expect(usa.size).toBeGreaterThan(28); for (const p of ['pe', 'cheira', 'senta', 'deita', 'dorme', 'coca', 'xixi', 'sacode', 'brinca'] as Pose[]) for (const lado of [1, -1]) { const a = new CaoAnim(d); a.lado = lado; a.vai(p); a.t0 = a.t; for (let i = 0; i < 150; i++) a.update(1 / 60, 0, 0); expect(a.r.W.every(Number.isFinite), p).toBe(true); for (const b of usa) expect(a.r.P[b * 3 + 1], `${p}: bone ${b}`).toBeGreaterThan(-0.01); for (const b of usa) { if (!b || b === B.fin2L) continue; const q = d.par[b], l = Math.hypot(a.r.P[b * 3] - a.r.P[q * 3], a.r.P[b * 3 + 1] - a.r.P[q * 3 + 1], a.r.P[b * 3 + 2] - a.r.P[q * 3 + 2]), l0 = Math.hypot(d.off[b * 3], d.off[b * 3 + 1], d.off[b * 3 + 2]); expect(Math.abs(l - l0), `${p}: length of bone ${b}`).toBeLessThan(0.02); } }
  });
  it('wags his tail when he is happy and tucks it in when he is afraid', async () => {
    const d = await def(), ponta = (f: (a: CaoAnim) => void) => { const a = new CaoAnim(d); f(a); let lo = 9, hi = -9, y = 0; for (let i = 0; i < 240; i++) { a.update(1 / 60, 0, 0); if (i > 90) { const x = a.r.P[B.lipU * 3]; lo = Math.min(lo, x); hi = Math.max(hi, x); y = a.r.P[B.lipU * 3 + 1]; } } return [hi - lo, y]; }; const calmo = ponta(() => {}), feliz = ponta((a) => (a.abano = 1)), medo = ponta((a) => (a.medo = 1)); expect(feliz[0]).toBeGreaterThan(0.12); expect(feliz[0]).toBeGreaterThan(calmo[0] * 4); expect(medo[1]).toBeLessThan(calmo[1] - 0.12);
  });
});

describe('the caramel mongrel lives in the city', () => {
  const praca = async (cid = 'saotelmo') => { const g = await newGame({}, 60, cid), s = g.lay.spots.praca ?? g.lay.spots.chegada; g.spawnPlayer('teo', s.x, g.phys.floor(s.x, s.z, s.y + 2), s.z, 0); return g; };
  it('has a bed in every quarter, turns up near the player and stays on his feet', async () => {
    const g = await praca(); expect(g.lay.caes.length).toBeGreaterThan(4); let nan = 0, longe = 0, n = 0; run(g, 60, () => { for (const c of g.caes!.l) { n++; if (![c.p.x, c.p.y, c.p.z, c.yaw].every(Number.isFinite)) nan++; if (Math.abs(c.p.y - g.phys.floor(c.p.x, c.p.z, c.p.y + 0.6)) > 0.35 && !c.an.nada) longe++; } return false; }); expect(n).toBeGreaterThan(600); expect(nan).toBe(0); expect(longe / n).toBeLessThan(0.01);
  }, 120000);
  it('can be stroked: the hand reaches his head, and walking on lets him go', async () => {
    const g = await praca(), P = g.player, [x, y, z] = VAZIO(g); g.peds!.density = 0; P.warp(x, y + 0.05, z, 0); run(g, 0.5); g.caes!.clear(); const c = g.caes!.novo(x + 0.4, y, z + 1.1, Math.PI)!; c.para('senta', 9); run(g, 0.4); const o = g.caes!.offer()!; expect(o.name[0]).toContain('carinho'); o.use(); expect(P.locked).toBe(true); let perto = 9; run(g, 3.4, () => { const r = P.me.an.r, h = c.an.r.point(B.head, 0, 0.08, 0), k = c.an.r.point(B.neck, 0, 0.1, 0); for (const i of [B.handR, B.handL]) { const m = r.point(i, 0, 0, 0); for (const q of [h, k]) perto = Math.min(perto, Math.hypot(m[0] - q[0], m[1] - q[1], m[2] - q[2])); } return false; }); expect(perto).toBeLessThan(0.17); expect(c.an.manso).toBe(1); expect(c.an.abano).toBeGreaterThan(1); run(g, 4); expect(P.locked).toBe(false); expect(P.me.an.conviva).toBeUndefined(); expect(P.stats.carinhos).toBe(1); expect(c.amigo).toBe(1);
  }, 120000);
  it('adopts the couple after a few kind gestures: collar, company on foot and a place in the back of the car', async () => {
    const g = await praca(), P = g.player, [x, y, z] = VAZIO(g); const F: Record<string, number> = {}; Object.assign(g, { dir: null }); g.peds!.density = 0; g.traffic!.density = 0; P.warp(x, y + 0.05, z, 0); run(g, 0.5); g.caes!.clear(); g.caes!.povoa = () => {}; Object.defineProperty(g.caes!, 'flags', { get: () => F }); P.coisas.paodequeijo = 3; const c = g.caes!.novo(x + 0.3, y, z + 1.1, Math.PI)!; c.para('senta', 9); for (let i = 0; i < 3; i++) { g.caes!.lanche(c); run(g, 3); } expect(P.coisas.paodequeijo).toBe(0); expect(F.caramelo).toBe(1); expect(c.an.coleira).toBe(true); expect(g.caes!.nosso).toBe(c);
    P.warp(x + 14, g.phys.floor(x + 14, z, y + 3) + 0.05, z, 0); expect(run(g, 14, () => Math.hypot(c.p.x - P.x, c.p.z - P.z) < 2.6), 'comes along').toBe(true); const a = g.auto('marujo', P.x + 2.4, g.phys.floor(P.x + 2.4, P.z, P.y + 2) + 0.6, P.z, 0, { role: 'parado' }); run(g, 1.5); P.board(a); expect(run(g, 14, () => c.em === a), 'jumps in').toBe(true); run(g, 1); const q = a.v.b.p; expect(Math.hypot(c.p.x - q.x, c.p.z - q.z)).toBeLessThan(1.8); P.leave(true); expect(run(g, 4, () => c.em === null), 'jumps out').toBe(true);
  }, 180000);
  it('runs from a shot and comes to no harm', async () => {
    const g = await praca(), P = g.player, [x, y, z] = VAZIO(g); g.peds!.density = 0; P.warp(x, y + 0.05, z, 0); run(g, 0.5); g.caes!.clear(); const c = g.caes!.novo(x, y, z + 4, 0)!; c.para('senta', 30); run(g, 0.5); g.noise(P.x, P.z, 40, P.me); run(g, 0.3); expect(c.faz).toBe('foge'); expect(c.an.medo).toBe(1); run(g, 4); expect(Math.hypot(c.p.x - P.x, c.p.z - P.z)).toBeGreaterThan(12); expect(run(g, 40, () => c.gone || c.faz !== 'foge')).toBe(true);
  }, 120000);
});
