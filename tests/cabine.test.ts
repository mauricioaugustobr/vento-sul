import { readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import { seatsOf } from '../src/actors/auto.ts';
import { readMoves } from '../src/actors/clips.ts';
import { Anim, BOARD, doorAt, type DoorData } from '../src/actors/motion.ts';
import { B, RigDef } from '../src/actors/rig.ts';
import { clamp, lerp, sat } from '../src/core/math.ts';
import { parseGLB } from '../src/gfx/glb.ts';
import { MODEL, SPEC, TETO } from '../src/physics/specs.ts';

function bytes(path: string) {
  const b = readFileSync('public/assets/' + path);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
}

const people = new Map<string, { def: RigDef; crown: number[][] }>();
beforeAll(async () => {
  await readMoves(bytes('mov.bin'));
  for (const id of ['teo', 'nando', 'kenji', 'p_suit']) {
    const mesh = (await parseGLB(bytes('p/' + id + '.glb'))).find(g => g.name === 'body' && g.lod === 0)!;
    const def = new RigDef(id, mesh);
    // Include the actual highest vertex, independent of the runtime approximation.
    let top = 0;
    for (let i = 3; i < mesh.pos.length; i += 3) if (mesh.pos[i + 1] > mesh.pos[top + 1]) top = i;
    const apex = [0, 1, 2].map(i => mesh.pos[top + i] * def.h - def.rest[B.head * 3 + i]);
    people.set(id, { def, crown: [...def.casco, apex] });
  }
});

function occupant(car: string, index: number, def: RigDef) {
  const n = new Anim(def), m = MODEL[car], s = seatsOf(car)[index];
  n.t = n.phase = 0;
  n.ride = { seat: s.p, teto: TETO[car], encosto: index < 2 ? m.encosto : undefined,
    steer: index ? undefined : m.steer, floor: m.floor, helm: m.helm, turn: 0, lean: 0, tilt: 0 };
  return n;
}

// Sample the ceiling in vehicle space using the finished skeleton, after IK.
function clearance(n: Anim, crown: number[][], door?: DoorData) {
  const { seat, teto } = n.ride, { z, h } = teto!, o = [0, 0, 0];
  let min = Infinity;
  for (const c of crown) {
    n.r.point(B.head, c[0], c[1], c[2], o);
    const side = Math.abs(o[0] + seat[0]);
    if (door && side > Math.abs(door.pivot[0])) continue;
    const u = side / .08, v = (o[2] + seat[2] - z) / .08;
    const x = clamp(Math.floor(u), 0, h[0].length - 2), y = clamp(Math.floor(v), 0, h.length - 2);
    const row = (i: number) => lerp(h[i][x], h[i][x + 1], sat(u - x));
    let limit = lerp(row(y), row(y + 1), sat(v - y));
    if (door && side > Math.abs(seat[0]) + .09) limit = Math.max(limit, door.top - .065);
    min = Math.min(min, limit - seat[1] - o[1]);
  }
  return min;
}

for (const car of Object.keys(TETO)) {
  it(car + ' mantém a cabeça e os cabelos dentro da cabine desde o primeiro quadro e nas curvas', () => {
    for (const [i, s] of seatsOf(car).entries()) for (const [id, { def, crown }] of people) {
      const n = occupant(car, i, def);
      n.update(1 / 30, 0, 0, 0);
      n.body = s.body;
      const lock = SPEC[car].kind === 'carro' ? SPEC[car].lock * Math.PI / 180 * 6 : 1;
      let min = Infinity, hip = Infinity;
      for (let j = 0; j < 100; j++) {
        n.ride.lean = Math.sin(j * .17);
        n.ride.turn = lock * Math.sin(j * .235);
        n.look = [Math.sin(j * .132), 1.7 + .9 * Math.cos(j * .14), .8];
        n.update(1 / 30, 0, 0, 0);
        min = Math.min(min, clearance(n, crown));
        hip = Math.min(hip, n.r.P[1]);
      }
      expect(min, id + ' banco ' + i).toBeGreaterThanOrEqual(0);
      expect(hip, id + ' banco ' + i).toBeGreaterThan(-.06);
    }
  });

  const m = MODEL[car], door = m.door;
  if (door) it(car + ' passa pelas duas portas sem atravessar o teto ao entrar e sair', () => {
    for (const i of [0, 1]) for (const [id, { def, crown }] of people) {
      const n = occupant(car, i, def), seat = n.ride.seat;
      n.body = 'entra';
      n.into = { kind: 'porta', seat, t: 0, w: m.W / 2, side: i ? -1 : 1, door, gy: 0, max: 1.16, open: 0 };
      let min = Infinity;
      const frames = Math.round(BOARD.porta * 60);
      for (let j = 0; j <= frames * 2; j++) {
        const t = (frames - Math.abs(frames - j)) / 60;
        n.into.t = t;
        n.into.open = doorAt(t, n.into.max);
        n.update(1 / 60, 0, 0, 0);
        if (t > .5) min = Math.min(min, clearance(n, crown, t < 1.92 ? door : undefined));
      }
      expect(min, id + ' porta ' + i).toBeGreaterThanOrEqual(0);
    }
  });
}
