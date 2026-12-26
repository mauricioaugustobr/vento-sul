// Rays against the triangles of a model: how far the first one is, and whether it is met from its drawn side.
/** Returns [distance, side]: side 1 from the front, −1 from behind, 0 nothing hit. Of the two faces of a sheet, a hair apart, the one that is drawn counts. */
export type Raio = (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max?: number) => [number, number];

/** vidro: kinds of material of each corner, four bytes each; panes of glass are left out, one may look through them. */
export function raios(P: ArrayLike<number>, tudo: ArrayLike<number>, vidro?: ArrayLike<number>): Raio {
  const I: number[] = []; for (let i = 0; i < tudo.length; i += 3) if (!vidro || vidro[tudo[i] * 4 + 2] !== 3) I.push(tudo[i], tudo[i + 1], tudo[i + 2]);
  const n = I.length / 3, T = new Float64Array(n * 9), C = new Float64Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = P[I[i * 3] * 3 + k], b = P[I[i * 3 + 1] * 3 + k], c = P[I[i * 3 + 2] * 3 + k]; T[i * 9 + k] = a; T[i * 9 + 3 + k] = b - a; T[i * 9 + 6 + k] = c - a; C[i * 3 + k] = (a + b + c) / 3; }
  // a tree of boxes, split at the middle triangle of the longest side
  const ord = Array.from({ length: n }, (_, i) => i), B: number[] = [], filho: number[] = [], ini: number[] = [], fim: number[] = [];
  const monta = (a: number, z: number): number => {
    const id = ini.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]; ini.push(a); fim.push(z); filho.push(0); for (let j = a; j < z; j++) { const t = ord[j]; for (let k = 0; k < 3; k++) { const p = T[t * 9 + k], q = p + T[t * 9 + 3 + k], r = p + T[t * 9 + 6 + k]; lo[k] = Math.min(lo[k], p, q, r); hi[k] = Math.max(hi[k], p, q, r); cl[k] = Math.min(cl[k], C[t * 3 + k]); ch[k] = Math.max(ch[k], C[t * 3 + k]); } } B.push(...lo, ...hi);
    if (z - a > 6) { const e = [0, 1, 2].reduce((m, k) => (ch[k] - cl[k] > ch[m] - cl[m] ? k : m), 0); if (ch[e] - cl[e] > 1e-9) { const s = ord.slice(a, z).sort((p, q) => C[p * 3 + e] - C[q * 3 + e]); for (let j = 0; j < s.length; j++) ord[a + j] = s[j]; const m = (a + z) >> 1; monta(a, m); filho[id] = monta(m, z); } } return id;
  };
  if (n) monta(0, n); const pilha = new Int32Array(96);
  return (ox, oy, oz, dx, dy, dz, max = 1e9) => {
    let t = max, fr = max, tr = max, sp = 0; const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); if (n) pilha[sp++] = 0;
    while (sp) {
      const q = pilha[--sp], o = q * 6, ax = (B[o] - ox) * ix, bx = (B[o + 3] - ox) * ix, ay = (B[o + 1] - oy) * iy, by = (B[o + 4] - oy) * iy, az = (B[o + 2] - oz) * iz, bz = (B[o + 5] - oz) * iz, a = Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz)), b = Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz)); if (b < 0 || a > b || a > t + 0.006) continue;
      if (filho[q]) { pilha[sp++] = filho[q]; pilha[sp++] = q + 1; continue; }
      for (let j = ini[q]; j < fim[q]; j++) { const k = ord[j] * 9, ux = T[k + 3], uy = T[k + 4], uz = T[k + 5], vx = T[k + 6], vy = T[k + 7], vz = T[k + 8], px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-12) continue; const f = 1 / det, tx = ox - T[k], ty = oy - T[k + 1], tz = oz - T[k + 2], u = (tx * px + ty * py + tz * pz) * f; if (u < 0 || u > 1) continue; const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) continue; const w = (vx * qx + vy * qy + vz * qz) * f; if (w > 1e-4 && w < t + 0.006) { if (det > 0) fr = Math.min(fr, w); else tr = Math.min(tr, w); t = Math.min(t, w); } }
    }
    return [t, t >= max ? 0 : fr <= tr + 0.006 ? 1 : -1];
  };
}
