// Turns one of the people of the game, in a pose of the game, into a plain mesh for a statue: node --experimental-transform-types tools/estatua.ts <person> <loop> <seconds> <out.bin> [level of detail]
// Format: vertex count, triangle count, positions (metres, z up, front towards -y), indices.
import { writeFileSync } from 'node:fs';
import { assets } from '../tests/headless.ts';
import { Anim } from '../src/actors/motion.ts';
import { NB, ROOT, ROW, RigDef } from '../src/actors/rig.ts';
const [id, loop, secs, out, lod = '1'] = process.argv.slice(2), A = await assets(), g = A.people.get(`${id}/body.${lod}`)!, def = new RigDef(id, A.people.get(id + '/body.0')!), an = new Anim(def), t = new Float32Array(ROW * 4); an.body = 'pe' as never; an.loop = loop as never;
for (let k = 0; k < Number(secs) * 30 + 2; k++) an.update(1 / 30, 0, 0, 0);
// a pose nobody takes in the game: arms wide open, the right hand closed round a pole
if (loop === 'abraco') { const r = an.r; r.clear(); r.arm(0, 0.1, 1.6); r.arm(1, 0.06, 1.5); r.grip(0, 0.12); r.grip(1, 0.82); r.fk(); }
an.r.write(t, 0); void NB;
const n = g.pos.length / 3, P = new Float32Array(n * 3), J = g.joints!, W = g.weights!, h = t[ROOT * 4 + 3], v = Math.max(...g.pos) > 50 ? 1 : 1;
for (let i = 0; i < n; i++) {
  const Q = [0, 0, 0, 0], D = [0, 0, 0, 0]; for (let k = 0; k < 4; k++) { let w = W[i * 4 + k] / 255; if (w <= 0) continue; const o = J[i * 4 + k] * 8; let s = 0; for (let c = 0; c < 4; c++) s += t[o + c] * Q[c]; if (s < 0) w = -w; for (let c = 0; c < 4; c++) { Q[c] += t[o + c] * w; D[c] += t[o + 4 + c] * w; } }
  const l = 1 / Math.hypot(...Q), q = Q.map((x) => x * l), d = D.map((x) => x * l), x = g.pos[i * 3] * h * v, y = g.pos[i * 3 + 1] * h * v, z = g.pos[i * 3 + 2] * h * v, X = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], c1 = X(q, [x, y, z]), u = [c1[0] + q[3] * x, c1[1] + q[3] * y, c1[2] + q[3] * z], c2 = X(q, u), c3 = X(q, d);
  const o = [0, 1, 2].map((k) => [x, y, z][k] + 2 * c2[k] + 2 * (q[3] * d[k] - d[3] * q[k] + c3[k])); P.set([o[0], -o[2], o[1]], i * 3);
}
const b = Buffer.alloc(8 + P.byteLength + g.idx.length * 4); b.writeUInt32LE(n, 0); b.writeUInt32LE(g.idx.length / 3, 4); Buffer.from(P.buffer).copy(b, 8); g.idx.forEach((k, i) => b.writeUInt32LE(k, 8 + P.byteLength + i * 4)); writeFileSync(out, b);
let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { lo = Math.min(lo, P[i * 3 + 2]); hi = Math.max(hi, P[i * 3 + 2]); } console.log(id, loop, n, 'vertices', g.idx.length / 3, 'triangles', lo.toFixed(2), hi.toFixed(2)); process.exit(0);
