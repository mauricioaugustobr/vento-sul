// Whoever sits does so on the cushion and in front of the backrest, also when the seat moves.
import { beforeAll, describe, expect, it } from 'vitest';
import { Anim, type Assento } from '../src/actors/motion.ts';
import { B, RigDef } from '../src/actors/rig.ts';
import type { Assets } from '../src/core/assets.ts';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import { assets, newGame, run } from './headless.ts';

let A: Assets; const def = (id: string) => new RigDef(id, A.people.get(id + '/body.0')!); beforeAll(async () => { A = await assets(); }, 150000);

const CADEIRA: Assento = { y: 0.455, z: -0.05, tras: 0.1 }, TELEFERICO: Assento = { y: 0.447, z: -0.06, tras: 0.1, ar: true, barra: [0.697, 0.33] };
/** Seat, height of the cushion, and the backrest: how far behind the middle at the cushion and half a metre above it. */
const LUGAR: [string, Assento | null, number, number, number][] = [['banco da praça', null, 0.447, 0.215, 0.33], ['cadeira de bar', CADEIRA, 0.455, 0.19, 0.24], ['teleférico', TELEFERICO, 0.447, 0.21, 0.27]];

describe('sentado', () => {
  it('fica em cima do assento, com as costas à frente do encosto e os joelhos para a frente', () => {
    for (const id of ['teo', 'nando', 'p_old', 'p_lady', 'p_tee', 'p_suit']) for (const [nome, lugar, alto, atras, topo] of LUGAR) {
      const d = def(id), a = new Anim(d), P = a.r.P, onde = `${id}, ${nome}`; a.loop = 'sentado'; a.assento = lugar; for (let i = 0; i < 60; i++) a.update(1 / 30, 0, 0, 0);
      for (let i = 0; i < 150; i++) {
        a.update(1 / 30, 0, 0, 0); const y = (b: number) => P[b * 3 + 1], z = (b: number) => P[b * 3 + 2];
        // the pelvis rests on the cushion: neither in it nor above it
        expect(y(B.hips) - alto, `${onde}: quadril`).toBeGreaterThan(0.075); expect(y(B.hips) - alto, `${onde}: quadril`).toBeLessThan(0.125);
        for (const [coxa, canela, pe] of [[B.thighL, B.shinL, B.footL], [B.thighR, B.shinR, B.footR]]) {
          expect(z(canela) - z(coxa), `${onde}: joelho à frente`).toBeGreaterThan(0.3); expect(Math.abs(y(canela) - y(coxa)), `${onde}: coxa deitada no assento`).toBeLessThan(0.15);
          expect(z(canela), `${onde}: joelho depois da beira`).toBeGreaterThan(0.24); expect(y(pe), `${onde}: pé abaixo do joelho`).toBeLessThan(y(canela) - 0.3); expect(z(pe), `${onde}: pé dobrado para trás`).toBeGreaterThan(0.2);
        }
        // spine and head stay in front of the backrest, whose line leans back
        for (const b of [B.spine, B.chest]) expect(z(b) - 0.09, `${onde}: tronco no encosto`).toBeGreaterThan(-(atras + ((topo - atras) * (y(b) - alto)) / 0.5)); expect(z(B.head) - 0.1, `${onde}: cabeça atrás do encosto`).toBeGreaterThan(-topo - 0.02);
      }
    }
  });
  it('o casal anda no teleférico preso à cadeira, que balança', async () => {
    const g = await newGame({}, 20, 'novaneblina'); g.spawnPlayer('teo', 0, 20, 0, 0); g.dir = new Director(g); g.dir.load({ ...fresh(), cidade: 'novaneblina' }); g.police!.clear(true); g.player.money = g.dir.save.money = 5000;
    const c = g.cabo!, s = g.lay.spots[c.L.sai[0]]; if (!g.par) g.dir.couple('teo'); g.player.warp(s.x, g.phys.floor(s.x, s.z, s.y + 2) + 0.05, s.z, 0); g.par!.join(); run(g, 1); expect(c.offer()?.name).toBeTruthy(); c.offer()!.use(); run(g, 2); expect(c.vou).toBeTruthy();
    const eu = g.player.me, ela = g.par!.p; let pior = 0; for (let i = 0; i < 40; i++) {
      run(g, 0.5); const q = c.em(c.u + c.vou!.k * (c.volta / c.n)), cs = Math.cos(q.yaw), sn = Math.sin(q.yaw);
      for (const [p, lado] of [[eu, -1], [ela, 1]] as const) { const w = p === eu ? g.player.walker.p : p.p, dx = w.x - q.x, dz = w.z - q.z; expect(p.an.loop).toBe('sentado'); expect(p.an.assento?.ar).toBe(true); pior = Math.max(pior, Math.abs(dx * cs - dz * sn - lado * 0.34), Math.abs(dx * sn + dz * cs), Math.abs(q.y - w.y - 2.747)); }
    }
    expect(pior).toBeLessThan(0.12); expect(run(g, 200, () => !c.vou)).toBe(true); run(g, 1.5); expect(eu.an.loop).toBe(''); expect(eu.an.assento).toBeNull(); expect(g.player.control).toBe(true);
  }, 200000);
});
