// Cold drinks: the straw ends between the lips of every face, somebody sells them outdoors, and they do what the label says.
import { Matrix4, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { Anim } from '../src/actors/motion.ts';
import { RigDef } from '../src/actors/rig.ts';
import { COPOS, GOLE } from '../src/actors/copo.ts';
import { heldMatrix } from '../src/actors/held.ts';
import { Director } from '../src/game/director.ts';
import { fresh } from '../src/core/save.ts';
import { assets, newGame, run } from './headless.ts';
import type { Assets } from '../src/core/assets.ts';

let A: Assets; beforeAll(async () => { A = await assets(); });
describe('beber', () => {
  for (const id of ['teo', 'nando', 'zefa', 'p_old', 'p_lady', 'p_crop', 'p_suit']) for (const n of ['guaravila', 'jesuino'] as const) it(`${n}: chega à boca de ${id}`, () => {
    const C = COPOS[n], a = new Anim(new RigDef(id, A.people.get(id + '/body.0')!)), dt = 1 / 60, m = new Matrix4(); a.hold = 'copo'; a.copo = C; a.goleT = -0.8; let perto = 9;
    for (let t = 0; t < GOLE; t += dt) { a.update(dt, 0, 0, 0); if (a.gole < 0.999) continue; heldMatrix(a.r, 'copo', m, false, C); const b = a.r.d.boca, L = a.r.point(4, 0, b[0], C.canudo ? b[1] : (b[1] + b[2]) / 2, [0, 0, 0]), alvo = new Vector3(L[0], L[1], L[2]); let d = 9; if (C.canudo) d = new Vector3(...C.canudo).applyMatrix4(m).distanceTo(alvo); else for (let k = 0; k < 24; k++) d = Math.min(d, new Vector3(Math.cos(k * 0.2618) * C.borda![1], C.borda![0], Math.sin(k * 0.2618) * C.borda![1]).applyMatrix4(m).distanceTo(alvo)); perto = Math.min(perto, d); expect(d).toBeLessThan(0.022); }
    expect(perto).toBeLessThan(0.012);
  });
});
describe('quem vende', () => {
  it('quiosques na praia, isopores nos passeios, e uma compra que mata a sede', async () => {
    const g = await newGame({}, 60), z = g.lay.spots.zefa; expect(g.lay.quiosques.length).toBeGreaterThan(7); expect(g.lay.isopores.length).toBeGreaterThan(8); expect(g.lay.geladeiras.length).toBeGreaterThan(0); g.spawnPlayer('teo', z.x, z.y, z.z, z.r); const d = (g.dir = new Director(g)); d.load(fresh()); const P = g.player, q = d.ambulantes.pontos.find((p) => !p.quiosque)!;
    P.warp(...((): [number, number, number, number] => { const [x, zz] = g.lay.local(q.p, 0, 1.3); return [x, g.phys.floor(x, zz, q.p.y + 1.5) + 0.05, zz, q.p.r + Math.PI]; })()); g.env.setTime(11); run(g, 3); expect(d.ambulantes.atende(q)).toBe(true); const v = q.who!; expect(Math.abs(v.p.y - q.p.y)).toBeLessThan(0.35);
    const loja = d.ambulantes.loja(q), it0 = loja.items()[0]; expect(it0.price).toBe(4); P.me.hp = 40; P.stamina = 0.1; it0.buy(); expect(P.me.hp).toBe(60); expect(P.stamina).toBe(1); run(g, 1.6); expect(P.copo).toBe('guaravila'); expect(P.me.an.gole).toBeGreaterThan(0.9); run(g, 3.5); expect(P.copo).toBe(''); expect(P.me.an.hold).not.toBe('copo');
    loja.items()[1].buy(); expect(P.coisas.guaravila).toBe(1); expect(P.usa('guaravila')).toBe(true); expect(P.coisas.guaravila).toBe(0); run(g, 0.5); expect(P.me.an.hold).toBe('copo');
    // behind the counter of a kiosk, not on top of it
    const k = d.ambulantes.pontos.find((p) => p.quiosque)!, [x, zz] = g.lay.local(k.p, 0, 2.9); P.warp(x, g.phys.floor(x, zz, k.p.y + 1.6) + 0.05, zz, k.p.r + Math.PI); run(g, 3); expect(d.ambulantes.atende(k)).toBe(true); expect(Math.abs(k.who!.p.y - k.p.y - 0.03)).toBeLessThan(0.05);
  }, 90000);
});
