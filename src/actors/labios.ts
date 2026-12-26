import { smooth } from '../core/math.ts';
import type { Dados } from '../gfx/glb.ts';
import { B } from './rig.ts';

/** The packed human meshes have the oris groups reversed: the upper lip
 * follows the mandible more than the lower one. Restore the crease on decode,
 * without changing the rest shape, or doing any work per frame. */
export function ajustarLabios(p: Float32Array, joints: Uint8Array, weights: Uint8Array, jaw: number[], h: number) {
  // The lower edge of the upper lip is a reliable landmark even in the
  // simplified meshes. Measure from each face, not from a fixed head height.
  let edge = Infinity, depth = 0, inverted = false;
  for (let v = 0, i = 0; v < p.length; v += 3, i += 4) {
    if (Math.abs(p[v] - jaw[0]) * h > .008 || (p[v + 2] - jaw[2]) * h < .065) continue;
    let upper = 0, mandible = 0;
    for (let k = i; k < i + 4; k++) {
      if (joints[k] === B.lipU) upper = weights[k];
      if (joints[k] === B.jaw) mandible = weights[k];
    }
    if (upper > 20) {
      if (p[v + 1] < edge) { edge = p[v + 1]; depth = p[v + 2]; }
      if (mandible > 110) inverted = true;
    }
  }
  if (!inverted) return;
  for (let v = 0, i = 0; v < p.length; v += 3, i += 4) {
    const x = Math.abs(p[v] - jaw[0]) * h, y = (p[v + 1] - edge) * h, z = (p[v + 2] - jaw[2]) * h;
    if (x >= .025 || Math.abs(y) >= .026 || z <= .049) continue;
    let head = -1, mandible = -1, upper = -1;
    for (let k = i; k < i + 4; k++) {
      if (joints[k] === B.head) head = k;
      if (joints[k] === B.jaw) mandible = k;
      if (joints[k] === B.lipU) upper = k;
    }
    if (head < 0 || mandible < 0) continue;
    // At the seam the two surfaces touch. Use which bone owns each vertex
    // to separate them, tapering smoothly into the cheeks and chin.
    const top = y > .005 || (upper >= 0 && weights[upper] > 0 && y > -.004);
    const influence = smooth(.025, .011, x) * smooth(.026, .012, Math.abs(y)) * smooth(.049, .074, z);
    const total = weights[mandible] + weights[head];
    const delta = Math.round(influence * ((top ? .025 : .88) * total - weights[mandible]));
    weights[mandible] += delta;
    weights[head] -= delta;
    if (top && upper >= 0 && delta < 0) {
      const lift = Math.round(-delta * .65);
      weights[upper] += lift;
      weights[head] -= lift;
    }
    // First-person culling reads the strongest joint in the first slot.
    for (let k = i + 1; k < i + 4; k++) {
      if (weights[k] <= weights[i]) continue;
      const w = weights[i], j = joints[i];
      weights[i] = weights[k]; joints[i] = joints[k];
      weights[k] = w; joints[k] = j;
    }
  }
  return { edge, depth };
}

// Four gently convex upper incisors. Each crown is three rows of four
// vertices, with a shorter, rounded outer edge in shadow.
export const INCISIVOS = { vertices: 4 * 12, indices: 4 * 6 * 6 };
export function incisivos(g: Dados, h: number, rim?: { edge: number; depth: number }) {
  const mm = .001 / h;
  let i = g.pos.length / 3 - INCISIVOS.vertices, k = g.idx.length - INCISIVOS.indices;
  if (!rim) { g.idx.fill(0, k); return; }
  for (let tooth = 0; tooth < 4; tooth++) {
    const inner = tooth === 1 || tooth === 2;
    const start = [-14, -7.7, 0, 7.7][tooth], width = inner ? 7.7 : 6.3;
    for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++, i++) {
      const side = col === 0 || col === 3;
      const x = start + width * [.006, .18, .82, .994][col];
      const y = row === 2 ? 4 : row === 1 ? .1 : -1.6 + (side ? .55 : 0) + (inner ? 0 : .65);
      const z = -1.7 - .022 * x * x - (side ? .28 : 0) - (row === 0 ? .24 : 0);
      g.pos.set([x * mm, rim.edge + y * mm, rim.depth + z * mm], i * 3);
      g.nor.set([Math.round(x * 4 + (col - 1.5) * 10), row === 0 ? -42 : -6, 113, 0], i * 4);
      const light = (inner ? 1 : .84) * (side ? .83 : 1) * (row === 2 ? .54 : 1);
      g.col.set([182 * light, 166 * light, 145 * light, 160], i * 4);
      g.pbr.set([177, 0, 19, 0], i * 4);
      g.joints!.set([B.head, 0, 0, 0], i * 4);
      g.weights!.set([255, 0, 0, 0], i * 4);
      if (row && col) {
        g.idx.set([i - 5, i - 4, i, i - 5, i, i - 1], k);
        k += 6;
      }
    }
  }
}
