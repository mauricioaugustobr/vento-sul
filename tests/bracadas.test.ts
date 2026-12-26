import { beforeAll, describe, expect, it } from 'vitest';
import { Anim } from '../src/actors/motion.ts';
import { B, RigDef } from '../src/actors/rig.ts';
import { assets } from './headless.ts';

const def = new Map<string, RigDef>();
const protagonistas = ['teo', 'nando'];
beforeAll(async () => {
  const a = await assets();
  for (const id of protagonistas) def.set(id, new RigDef(id, a.people.get(id + '/body.0')!));
});

function nadando(id: string, speed: number) {
  const an = new Anim(def.get(id)!);
  an.body = 'nado';
  for (let i = 0; i < 90; i++) an.update(1 / 30, 0, speed, 0);
  an.phase = 0.98;
  an.update(0, 0, speed, 0);
  return an;
}

describe.each(protagonistas)('braçadas de %s', (id) => {
  for (const speed of [1.3, 2.365, 3.85]) {
    it('acompanha a descida da mão à frente do corpo a ' + speed + ' m/s', () => {
      for (const hz of [15, 30, 60]) {
        const an = nadando(id, speed), hands = [B.fingL, B.fingR], events: number[] = [];
        const y = [0, 0];
        an.stroke = (side, v) => {
          events.push(side);
          expect(v).toBeCloseTo(speed);
          for (let i = 0; i < 2; i++) {
            if (side !== -1 && side !== i) continue;
            const j = hands[i] * 3;
            expect(an.r.P[j + 1]).toBeLessThan(y[i]);
            expect(an.r.P[j + 2]).toBeGreaterThan(0.45);
          }
        };
        // Start just before the wrap, then play two complete cycles at each frame rate.
        let wraps = 0;
        for (let i = 0; i < hz * 6 && wraps < 3; i++) {
          const p = an.phase;
          for (let j = 0; j < 2; j++) y[j] = an.r.P[hands[j] * 3 + 1];
          an.update(1 / hz, 0, speed, 0);
          if (an.phase < p) wraps++;
        }
        expect(events).toEqual(speed === 1.3 ? [-1, -1] : [0, 1, 0, 1]);
      }
    });
  }

  it('não repete a puxada ao passar do crawl para o peito', () => {
    const an = nadando(id, 3.85), events: number[] = [];
    an.stroke = side => events.push(side);
    an.phase = 0.52;
    an.update(1 / 30, 0, 3.85, 0);
    for (let i = 0; i < 14; i++) an.update(1 / 30, 0, 1.3, 0);
    expect(an.phase).toBeGreaterThan(0.67);
    expect(events).toEqual([1]);
  });

  it('silencia ao parar, boiar, derivar ou voltar à praia', () => {
    const an = nadando(id, 3.85), events: number[] = [];
    an.stroke = side => events.push(side);
    an.phase = 0.03;
    for (const speed of [0, 0.4]) for (let i = 0; i < 120; i++) an.update(1 / 30, 0, speed, 0);
    an.body = 'pe';
    for (let i = 0; i < 120; i++) an.update(1 / 30, 0, 3.85, 0);
    expect(events).toEqual([]);
  });
});
