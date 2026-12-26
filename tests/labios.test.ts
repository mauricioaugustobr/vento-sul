import { beforeAll, describe, expect, it } from 'vitest';
import { Ray, Vector3 } from 'three';
import { Anim } from '../src/actors/motion.ts';
import { B, RigDef, qRot } from '../src/actors/rig.ts';
import { fonemas } from '../src/actors/fonemas.ts';
import type { Geo } from '../src/gfx/glb.ts';
import { assets } from './headless.ts';

let people: Map<string, Geo>;
beforeAll(async () => { people = (await assets()).people; });
const step = (a: Anim) => a.update(1 / 60, 0, 0, 0);

/** Find the two surfaces touching in the middle of the mouth. Use the
 * supplied upper-lip group, independently of the mandible's weights. */
function lips(g: Geo, d: RigDef) {
  const p = g.pos, w = g.weights!, j = g.joints!;
  let upper = -1, lower = -1, error = 0;
  const candidates = [];
  for (let i = 0; i < g.nv; i++) {
    if (Math.abs(p[i * 3]) * d.h > .009 || (p[i * 3 + 2] - d.J[B.jaw][2]) * d.h < .065) continue;
    let sum = 0, lip = 0;
    for (let k = i * 4; k < i * 4 + 4; k++) {
      if (j[k] === B.lipU) lip = w[k];
      sum += w[k];
      error = Math.max(error, w[k] - w[i * 4]);
    }
    error = Math.max(error, Math.abs(255 - sum));
    if (lip > 28 && (upper < 0 || p[i * 3 + 1] < p[upper * 3 + 1])) upper = i;
    if (!lip && g.pbr[i * 4 + 2] === 10) candidates.push(i);
  }
  for (const i of candidates) {
    const y = p[i * 3 + 1];
    if (y < p[upper * 3 + 1] + .003 / d.h && (lower < 0 || y > p[lower * 3 + 1])) lower = i;
  }
  expect(error).toBe(0);
  expect(Math.min(upper, lower)).toBeGreaterThanOrEqual(0);
  return { upper, lower };
}

/** Approximate vertical deformation in the frame of the head, in metres. */
function shiftY(a: Anim, g: Geo, i: number) {
  const { q, d, mv } = a.r, v: number[] = [];
  let dy = 0;
  for (let k = i * 4; k < i * 4 + 4; k++) {
    const b = g.joints![k];
    if (b !== B.jaw && b !== B.lipU && b !== B.lipL && b !== B.lipR) continue;
    const [x, y, z] = d.J[b].map((c, axis) => (g.pos[3 * i + axis] - c) * d.h);
    qRot(v, 0, q, 4 * b, x, y, z);
    dy += (mv[3 * b + 1] + v[1] - y) * g.weights![k] / 255;
  }
  return dy;
}

describe('articulação da boca', () => {
  for (const id of ['teo', 'nando', 'dico', 'cop_f']) it(id + ' abre a boca sem inverter os lábios, em cada distância', () => {
    const d = new RigDef(id, people.get(id + '/body.0')!), a = new Anim(d);
    a.boca = fonemas('a')[0];
    step(a);
    for (const lod of [0, 1, 2]) {
      const g = people.get(id + '/body.' + lod)!, { upper, lower } = lips(g, d);
      const up = shiftY(a, g, upper), down = shiftY(a, g, lower);
      expect(up).toBeGreaterThan(-.0005);
      expect(down).toBeLessThan(-.006);
      expect(up - down).toBeGreaterThan(.008);
      expect(up - down).toBeLessThan(.021);
    }
  });

  for (const id of ['teo', 'nando']) it(id + ' oculta os incisivos em repouso e mostra a borda ao falar', () => {
    const g = people.get(id + '/body.0')!, d = new RigDef(id, g), a = new Anim(d);
    expect(g.pos.length).toBe(g.nv * 3);
    expect(g.idx.length).toBe(g.ni);
    const enamel = (i: number) => g.pbr[4 * i + 2] === 19;
    const crowns = Array.from({ length: g.nv }, (_, i) => i).filter(enamel);
    expect(crowns.length).toBeGreaterThan(0);
    const points = Array.from({ length: g.nv }, (_, i) => new Vector3().fromArray(g.pos, 3 * i).multiplyScalar(d.h));
    // Look outwards from the cutting edge of each of the two central incisors.
    const lowest = Math.min(...crowns.map(i => points[i].y));
    const rays = crowns.filter(i => Math.abs(points[i].x) < .004 && points[i].y === lowest)
      .map(i => new Ray(points[i], new Vector3(0, 0, 1)));
    expect(rays).toHaveLength(2);
    const hit = new Vector3();
    function covered(ray: Ray) {
      for (let k = 0; k < g.ni; k += 3) {
        const i = g.idx[k];
        if (!enamel(i) && ray.intersectTriangle(points[i], points[g.idx[k + 1]], points[g.idx[k + 2]], false, hit)) return true;
      }
      return false;
    }
    expect(rays.map(covered)).toEqual([true, true]);
    a.boca = fonemas('a')[0]; step(a);
    points.forEach((p, i) => { p.y += shiftY(a, g, i); });
    expect(rays.map(covered)).toEqual([false, false]);
  });

  it('fecha em M, B e P mesmo na transição do gesto e solta a mandíbula ao terminar', () => {
    const a = new Anim(new RigDef('teo', people.get('teo/body.0')!));
    a.talk = 1;
    for (const c of ['m', 'b', 'p']) {
      a.boca = fonemas('a')[0]; step(a);
      expect(a.r.q[B.jaw * 4]).toBeGreaterThan(.06);
      a.ease(.35);
      a.boca = fonemas(c)[0]; step(a);
      expect(a.r.q[B.jaw * 4]).toBe(0);
    }
    a.talk = 0; a.boca = null; step(a);
    expect(a.r.q[B.jaw * 4]).toBe(0);
  });

  it('arredonda no U, estende os cantos no I e levanta o lábio no F sem apagar a expressão', () => {
    const a = new Anim(new RigDef('nando', people.get('nando/body.0')!));
    const m = a.r.mv, left = B.lipL * 3, upper = B.lipU * 3;
    a.mood = -.5;
    a.boca = fonemas('u')[0]; step(a);
    expect(m[left]).toBeLessThan(-.003);
    expect(m[upper + 2]).toBeGreaterThan(.005);
    expect(m[B.jaw * 3 + 2]).toBeGreaterThan(.003);
    a.boca = fonemas('i')[0]; step(a);
    expect(m[left]).toBeGreaterThan(.002);
    expect(m[left]).toBe(-m[B.lipR * 3]);
    const lift = m[upper + 1];
    a.boca = fonemas('f')[0]; step(a);
    expect(m[upper + 1]).toBeGreaterThan(lift);
    expect(m[B.browL * 3 + 1]).toBeLessThan(0);
  });
});
