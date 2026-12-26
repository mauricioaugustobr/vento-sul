import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { readMoves } from '../src/actors/clips.ts';
import { Anim } from '../src/actors/motion.ts';
import { pianoAdvance } from '../src/actors/piano.ts';
import { B, RigDef } from '../src/actors/rig.ts';
import { parseGLB } from '../src/gfx/glb.ts';

function bytes(file: string) {
  const b = readFileSync(new URL('../public/assets/' + file, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
}

const ids = ['p_suit', 'teo', 'nando'];
const rigs = new Map<string, RigDef>();
beforeAll(async () => {
  await readMoves(bytes('mov.bin'));
  for (const id of ids) {
    const body = (await parseGLB(bytes('p/' + id + '.glb'))).find(g => g.name === 'body' && g.lod === 0)!;
    rigs.set(id, new RigDef(id, body));
  }
});

function advance(a: Anim, frames: number) {
  for (let i = 0; i < frames; i++) a.update(1 / 60, 0, 0, 0);
}

describe.each(ids)('piano posture for %s', id => {
  it('rests on the bench with the torso upright and the feet facing the pedals', () => {
    const a = new Anim(rigs.get(id)!), r = a.r;
    a.loop = 'toca';
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 40; i++) {
      advance(a, 6);
      const p = r.P, head = B.head * 3;
      expect(p[1]).toBeGreaterThan(0.62);
      expect(p[1]).toBeLessThan(0.67);
      expect(p[2]).toBeGreaterThan(0);
      expect(p[2]).toBeLessThan(0.11);
      expect(p[head + 2] - p[2]).toBeGreaterThan(0.035);
      expect(p[head + 2] - p[2]).toBeLessThan(0.22);
      expect(p[B.footL * 3 + 1] - r.d.ank).toBeCloseTo(0, 2);
      expect(p[B.footR * 3 + 2]).toBeGreaterThan(0.58);
      for (const side of [B.shinL, B.shinR]) {
        expect(p[side * 3 + 2]).toBeGreaterThan(0.36);
        expect(p[side * 3 + 1]).toBeLessThan(0.63);
      }
      for (const hand of [B.handL, B.handR]) {
        expect(p[hand * 3 + 1]).toBeGreaterThan(0.79);
        expect(p[hand * 3 + 1]).toBeLessThan(0.91);
        expect(p[hand * 3 + 2]).toBeGreaterThan(0.43);
        expect(p[(hand + 2) * 3 + 2]).toBeGreaterThan(0.575);
      }
      lo = Math.min(lo, p[B.handR * 3]); hi = Math.max(hi, p[B.handR * 3]);
    }
    expect(hi - lo).toBeGreaterThan(0.08);
  });

  it('moves each hand towards the active keys and releases it on pause', () => {
    const a = new Anim(rigs.get(id)!), p = a.r.P, L = B.handL * 3, R = B.handR * 3;
    a.piano = { seat: 1, notes: [], playing: false };
    advance(a, 36);
    const xl = p[L], xr = p[R], rest = p[R + 1];
    a.piano.playing = true; a.piano.notes = [41, 81]; advance(a, 30);
    expect(p[L]).toBeGreaterThan(xl + 0.08);
    expect(p[R]).toBeLessThan(xr - 0.08);
    expect(p[R + 1]).toBeLessThan(rest - 0.012);
    a.piano.notes = [58, 61]; advance(a, 30);
    expect(p[L]).toBeLessThan(0.09);
    expect(p[R]).toBeGreaterThan(-0.09);
    expect(p[L] - p[R]).toBeGreaterThan(0.1);
    a.piano.playing = false; advance(a, 90);
    expect(p[R + 1]).toBeCloseTo(rest, 2);
    expect(p[R]).toBeCloseTo(xr, 2);
  });

  it('keeps the joints continuous when sitting down, getting up or interrupting the motion', () => {
    const a = new Anim(rigs.get(id)!), p = a.r.P;
    advance(a, 45);
    const bones = [B.hips, B.head, B.foreL, B.foreR, B.handL, B.handR, B.shinL, B.shinR, B.footL, B.footR];
    let last = p.slice(), z = pianoAdvance(0), jump = 0;
    for (const end of [66, 27, 0]) {
      for (let frame = 0; frame <= end * 2; frame++) {
        const seat = Math.min(frame, 2 * end - frame) / 66;
        a.piano = { seat, playing: false, notes: [] };
        advance(a, 1);
        const offset = pianoAdvance(seat);
        for (const bone of bones) {
          const b = bone * 3;
          jump = Math.max(jump, Math.hypot(p[b] - last[b], p[b + 1] - last[b + 1], p[b + 2] + offset - last[b + 2] - z));
        }
        z = offset; last.set(p);
      }
    }
    expect(jump).toBeLessThan(0.12);
  });
});
