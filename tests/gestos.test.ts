// How people carry themselves: nobody's hands jump, everybody stands upright, talks in turns, holds a phone like a phone and keeps the head inside the car.
import { beforeAll, describe, expect, it } from 'vitest';
import { seatsOf } from '../src/actors/auto.ts';
import { Anim, PAPO, type Hold, type Loop } from '../src/actors/motion.ts';
import { B, RigDef } from '../src/actors/rig.ts';
import type { Assets } from '../src/core/assets.ts';
import type { Game } from '../src/game/game.ts';
import { MODEL, SPEC, TETO } from '../src/physics/specs.ts';
import { assets, newGame, run } from './headless.ts';

let A: Assets; const def = (id: string) => new RigDef(id, A.people.get(id + '/body.0')!), dt = 1 / 60;
beforeAll(async () => { A = await assets(); }, 150000);

describe('gestos', () => {
  for (const id of ['teo', 'nando']) it(id + ' mantém os olhos e a boca articulados nos três níveis de detalhe', () => {
    const face = [B.lids, B.jaw, B.eyeL, B.eyeR, B.lipL, B.lipR, B.browL, B.browR];
    for (const lod of [0, 1, 2]) {
      const g = A.people.get(id + '/body.' + lod)!, weights = g.weights!, joints = g.joints!;
      const active = new Set<number>();
      let maxError = 0;
      for (let i = 0; i < g.nv * 4; i += 4) {
        let sum = 0;
        for (let k = i; k < i + 4; k++) {
          sum += weights[k];
          if (weights[k] > 0) active.add(joints[k]);
        }
        maxError = Math.max(maxError, Math.abs(255 - sum));
      }
      expect(maxError).toBe(0);
      expect(face.filter(b => !active.has(b))).toEqual([]);
    }
    const anim = new Anim(def(id));
    Object.assign(anim, { talk: 1, blinkT: .42, glT: 9, mood: .7 });
    let blink = 0, jaw = 0;
    for (let i = 0; i < 90; i++) {
      anim.update(dt, 0, 0, 0);
      blink = Math.max(blink, Math.abs(anim.r.q[4 * B.lids]));
      jaw = Math.max(jaw, Math.abs(anim.r.q[4 * B.jaw]));
    }
    expect(blink).toBeGreaterThan(.25);
    expect(jaw).toBeGreaterThan(.075);
  });
  it('as mãos nunca dão saltos, parado, conversando, com ou sem celular', () => {
    const L: [Loop, Hold, number][] = [['', '', 0], ['conversa', '', 2], ['ouve', '', 1], ['bracos', '', 1], ['', 'celular', 0], ['', 'ligar', 0], ['', '', 0], ['cintura', '', 0], ['conversa', '', 2], ['', 'sacola', 0], ['discute', '', 2], ['', '', 0]];
    for (const id of ['teo', 'nando', 'p_suit', 'p_dress']) { const n = new Anim(def(id)), P = n.r.P, last = new Float32Array(6); let top = 0, when = ''; for (let i = 0; i < 60 * 48; i++) { const [loop, hold, vez] = L[Math.floor(i / 240) % L.length]; n.loop = loop; n.hold = hold; n.vez = vez; n.update(dt, 0, 0, 0); for (let h = 0; h < 2; h++) { const o = (h ? B.handR : B.handL) * 3, v = Math.hypot(P[o] - last[h * 3], P[o + 1] - last[h * 3 + 1], P[o + 2] - last[h * 3 + 2]) / dt; if (i > 30 && v > top) { top = v; when = `${id} ${(i * dt).toFixed(1)} s, ${loop || 'livre'} ${hold}`; } for (let k = 0; k < 3; k++) last[h * 3 + k] = P[o + k]; } } expect(top, when).toBeLessThan(7); }
  });
  it('quem está parado fica no prumo, com as mãos baixas', () => {
    for (const id of ['teo', 'p_suit', 'p_dress', 'p_old', 'brito']) { const n = new Anim(def(id)), P = n.r.P; let hip = 0, hd = 0, hi = 0, k = 0; for (let i = 0; i < 60 * 40; i++) { n.update(dt, 0, 0, 0); if (i < 60) continue; const z = (P[B.footL * 3 + 2] + P[B.footR * 3 + 2]) / 2 + 0.05; hip += P[2] - z; hd += P[B.head * 3 + 2] - z; hi = Math.max(hi, P[B.handL * 3 + 1], P[B.handR * 3 + 1]); k++; } expect(Math.abs(hip / k), id).toBeLessThan(0.05); expect(Math.abs(hd / k), id).toBeLessThan(id === 'p_old' ? 0.2 : 0.09); expect(hi, id + ' levantou a mão').toBeLessThan(P[B.head * 3 + 1]); }
  });
  it('o celular fica na orelha, com o cotovelo embaixo', () => {
    for (const id of ['teo', 'nando', 'p_suit', 'p_lady', 'kenji']) { const d = def(id), n = new Anim(d), r = n.r; n.hold = 'ligar'; for (let i = 0; i < 90; i++) n.update(dt, 0, 0, 0); const ear = r.point(B.head, -0.087 * d.h, 0.06 * d.h, 0.004), hand = r.point(B.handR, -0.545 * 0.08, -0.839 * 0.08, 0), elbow = r.P[B.foreR * 3 + 1], wrist = r.P[B.handR * 3 + 1]; expect(Math.hypot(hand[0] - ear[0], hand[1] - ear[1], hand[2] - ear[2]), id).toBeLessThan(0.09); expect(wrist, id).toBeLessThan(r.P[B.head * 3 + 1] + 0.02); expect(elbow, id).toBeLessThan(wrist - 0.04); }
  });
});

describe('cabeças', () => {
  it('cabem embaixo do teto em todos os carros, bancos e pessoas', () => {
    const bad: string[] = [], ids = [...A.people.keys()].filter((k) => k.endsWith('/body.0')).map((k) => k.split('/')[0]).filter((i) => i !== 'cavalo' && !i.includes('.')); /* garments of the heroes are files too */
    for (const car of Object.keys(TETO)) seatsOf(car).forEach((s, si) => { const T = TETO[car]!, m = MODEL[car]; expect(seatsOf(car).length).toBe(SPEC[car].seats); for (const id of ids) { const n = new Anim(def(id)); n.body = s.body; n.ride = { seat: s.p, teto: T, encosto: si < 2 ? m.encosto : undefined, steer: si ? undefined : m.steer, floor: m.floor, helm: m.helm, turn: 0, lean: 0, tilt: 0 }; for (let i = 0; i < 14; i++) n.update(1 / 20, 0, 0, 0); let over = -9; const o = [0, 0, 0]; for (const c of n.r.d.casco) { n.r.point(B.head, c[0], c[1], c[2], o); const x = Math.min(11, Math.round(Math.abs(o[0] + s.p[0]) / 0.08)), z = Math.max(0, Math.min(T.h.length - 1, Math.round((o[2] + s.p[2] - T.z) / 0.08))); over = Math.max(over, o[1] + s.p[1] - T.h[z][x]); } if (over > 0.02) bad.push(`${car} banco ${si} ${id}: ${(over * 100).toFixed(1)} cm`); } });
    expect(bad).toEqual([]);
  }, 150000);
});

describe('conversas', () => {
  it('na rua, um fala de cada vez e ninguém gesticula sozinho', async () => {
    const g: Game = await newGame(); g.spawnPlayer('teo', 185, 13.3, 354, 0); run(g, 2); let two = 0, alone = 0, turns = 0, circles = 0, last = -1; run(g, 40, () => { circles = Math.max(circles, g.rodas.rodas.length); for (const r of g.rodas.rodas) { if (r.g.filter((p) => p.an.vez === 2).length > 1) two++; expect(r.g.length).toBeGreaterThan(1); } const q = g.rodas.rodas[0]; if (q && q.quem !== last) { last = q.quem; turns++; } for (const p of g.people) if (p.tag === 'civil' && PAPO.has(p.an.loop) && p.an.loop !== 'ouve' && p.an.vez === 2 && !g.rodas.com(p)) alone++; return false; }); expect(circles).toBeGreaterThan(0); expect(two).toBe(0); expect(alone).toBe(0); expect(turns).toBeGreaterThan(2);
  }, 150000);
});
