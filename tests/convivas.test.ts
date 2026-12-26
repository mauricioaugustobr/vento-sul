import { expect, it } from 'vitest';
import { B } from '../src/actors/rig.ts';
import { animarABordo } from '../src/game/convivas.ts';
import { NAVIO, PlantaNavio } from '../src/world/navio.ts';
import { newGame } from './headless.ts';

const ship = new PlantaNavio('navio', NAVIO, 0.4, 'Rainha do Atlântico', 4.2);

it('places diners, the audience, guests at the bar and sunbathers on furniture, including rotated tables', () => {
  for (const deck of [0, 1, 4, 5]) {
    const N = ship.nivel(deck);
    for (const e of N.gente) {
      if (e.loop !== 'sentado' && e.loop !== 'deitado') continue;
      const near = (type: string, distance: number) => N.o.moveis.some(m => m.n === type && Math.hypot(m.x - e.x, m.z - e.z) < distance);
      if (e.papel === 'plateia') expect(near('poltronas', 1.14)).toBe(true);
      else if (e.loop === 'deitado') expect(near('espreg_f', 0.04) || near('maca', 0.04)).toBe(true);
      else if (e.papel === 'atleta') expect(near('bici_e', 0.32)).toBe(true);
      else if (e.y - N.y > 0.3) expect(near('banqueta', 0.04)).toBe(true);
      else if (deck === 1) expect(near('cadeira_j', 0.04)).toBe(true);
      else if (deck === 4 && e.x > 40) {
        expect(N.o.moveis.some(m => {
          if (m.n !== 'mesa_j') return false;
          const u = e.x - m.x, v = e.z - m.z;
          return Math.abs(Math.abs(u * Math.cos(m.r) - v * Math.sin(m.r)) - 0.32) < 0.02 &&
            Math.abs(Math.abs(u * Math.sin(m.r) + v * Math.cos(m.r)) - 0.62) < 0.02;
        })).toBe(true);
      }
    }
  }
});

it('animates every crew and passenger role on six decks without moving marks or unseating guests', async () => {
  const g = await newGame();
  g.spawnPlayer('teo', 0, 20, 0, 0);
  const seen = new Set<string>();
  for (let k = 0; k < 6; k++) {
    const N = ship.nivel(k);
    expect(N.gente.length).toBeGreaterThan(0);
    for (const [n, e] of N.gente.entries()) {
      const key = [k, e.papel, e.loop].join('/');
      if (e.papel === 'pianista' || seen.has(key)) continue;
      seen.add(key);
      const p = g.person(n % 2 ? 'p_shirt' : 'p_crop', e.x, e.y, e.z, e.r);
      const ped = g.peds!.add(p);
      ped.st = 'parado'; ped.stay = true;
      animarABordo(p, N, n);
      const r = p.an.r, point = (bone: number, axis: number) => r.P[3 * bone + axis];
      const hips: number[] = [], feet: number[] = [], head: number[] = [], hands: number[] = [];
      for (let frame = 0; frame < 90; frame++) {
        g.time = 15.5 + frame / 30;
        p.an.update(1 / 30, 0, 0, 0);
        hips.push(point(B.hips, 1)); feet.push(point(B.footL, 1));
        head.push(point(B.head, 1)); hands.push(point(B.handL, 1));
      }
      const spread = (v: number[]) => Math.max(...v) - Math.min(...v);
      expect([...r.P, ...r.W].every(Number.isFinite), key).toBe(true);
      expect(p.p, key).toEqual({ x: e.x, y: e.y, z: e.z });
      if (e.loop === 'sentado') {
        expect(spread(hips), key).toBeLessThan(0.002);
        expect(Math.min(...head) - hips[0], key).toBeGreaterThan(0.44);
        if (e.papel === 'atleta') expect(spread(feet), key).toBeGreaterThan(0.22);
        else expect(Math.abs(feet[0] - p.def.ank), key).toBeLessThan(0.012);
      }
      if (e.papel === 'banhista' && !e.loop) {
        expect(Math.min(...head), key).toBeGreaterThan(1.38);
        expect(spread(head), key).toBeGreaterThan(0.05);
      }
      if (e.papel === 'atleta' && e.loop === 'trabalha') expect(spread(feet), key).toBeGreaterThan(0.1);
      if (e.papel === 'cantora' || e.papel === 'plateia') expect(spread(hands), key).toBeGreaterThan(0.045);
      ped.st = 'foge';
      p.an.update(1 / 30, 0, 0, 0);
      expect(p.an.conviva).toBeUndefined();
      g.dismiss(p);
    }
  }
}, 120000);
