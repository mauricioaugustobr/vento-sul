// Where the thing in somebody's hand goes: guns point along the fingers, bats and tools along the thumb, bags hang.
import type { Matrix4 } from 'three';
import { B, type Rig } from './rig.ts';
import type { Copo } from './copo.ts';

/** Rest-frame axes of the right hand: fingers, thumb, palm. */
const D = [-0.545, -0.839, 0], T = [0, 0, 1], N = [0.839, -0.545, 0], q = [0, 0, 0, 1], p = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
const rot = (o: number[], v: number[]) => { const [x, y, z] = v, tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x); o[0] = x + q[3] * tx + q[1] * tz - q[2] * ty; o[1] = y + q[3] * ty + q[2] * tx - q[0] * tz; o[2] = z + q[3] * tz + q[0] * ty - q[1] * tx; return o; };
export const ITEM: Record<string, string> = { pistola: 'w_pistola', fuzil: 'w_fuzil', taco: 'w_taco', sinal: 'w_sinal', celular: 'celular', ligar: 'celular', filmar: 'celular', sacola: 'sacola', carrinho: 'carr_gb', caixa: 'pacote', lanterna: 'lanterna_m', joga: 'w_granada', pipa: 'carretilha', sombrinha: 'sombr_p' };

/** World matrix of something worn on the head: upright and facing forward as the skull does. */
export function headMatrix(r: Rig, m: Matrix4, alto = 0.115): Matrix4 { r.rot(B.head, q); rot(a, [1, 0, 0]); rot(b, [0, 1, 0]); rot(c, [0, 0, 1]); r.point(B.head, 0, alto, 0.012, p); return m.set(a[0], b[0], c[0], p[0], a[1], b[1], c[1], p[1], a[2], b[2], c[2], p[2], 0, 0, 0, 1); }

/** World matrix of a dress worn over everything: it hangs from the neck, its hem stays over the ground, and it turns with whoever wears it. */
export function vesteMatrix(r: Rig, m: Matrix4): Matrix4 { const o = r.root, q0 = r.rq, s = 2 * q0[1] * q0[3], c = q0[3] * q0[3] - q0[1] * q0[1]; r.point(B.hips, 0, 0, 0, p); const x = p[0], z = p[2]; r.point(B.neck, 0, 0.02, 0, a); const h = Math.max(0.6, a[1] - o.y) / 1.5, i = (a[0] - x) / 1.5, k = (a[2] - z) / 1.5; return m.set(c, i, s, x, 0, h, 0, o.y, -s, k, c, z, 0, 0, 0, 1); }

/** World matrix of the held item. `kind` is the holding pose of the animation. */
export function heldMatrix(r: Rig, kind: string, m: Matrix4, swing = false, copo: Copo | null = null): Matrix4 {
  if (kind === 'carrinho') { const o = r.root, q0 = r.rq, s = 2 * q0[1] * q0[3], c = q0[3] * q0[3] - q0[1] * q0[1]; return m.set(c, 0, s, o.x + s * 1.0, 0, 1, 0, o.y, -s, 0, c, o.z + c * 1.0, 0, 0, 0, 1); }
  const h = B.handR; if (kind === 'caixa') { const l = r.point(B.handL, 0, 0, 0, a), k = r.point(h, 0, 0, 0, p), x = (l[0] + k[0]) / 2, y = (l[1] + k[1]) / 2, z = (l[2] + k[2]) / 2; q[0] = r.rq[0]; q[1] = r.rq[1]; q[2] = r.rq[2]; q[3] = r.rq[3]; rot(b, [0, 0, 1]); return m.set(b[2], 0, b[0], x + b[0] * 0.05, 0, 1, 0, y - 0.12, -b[0], 0, b[2], z + b[2] * 0.05, 0, 0, 0, 1); }
  r.rot(h, q); if (kind === 'sacola') { r.point(h, D[0] * 0.08, D[1] * 0.08, 0, p); rot(a, T); const l = Math.hypot(a[0], a[2]) || 1, x = a[0] / l, z = a[2] / l; return m.set(z, 0, x, p[0], 0, 1, 0, p[1], -x, 0, z, p[2], 0, 0, 0, 1); }
  if (kind === 'copo' && copo) { /* upright along the thumb, the hand around its middle */ rot(a, D); rot(b, T); rot(c, N); r.point(h, D[0] * 0.07 + N[0] * copo.longe, D[1] * 0.07 + N[1] * copo.longe, -copo.meio, p); const u = Math.cos(copo.gira), v = Math.sin(copo.gira), x = [0, 0, 0], z = [0, 0, 0]; for (let i = 0; i < 3; i++) { x[i] = -a[i] * u - c[i] * v; z[i] = c[i] * u - a[i] * v; } return m.set(x[0], b[0], z[0], p[0], x[1], b[1], z[1], p[1], x[2], b[2], z[2], p[2], 0, 0, 0, 1); }
  let d = 0.07, n = kind === 'joga' ? 0.045 : 0.03; if (kind === 'celular' || kind === 'ligar' || kind === 'filmar') { rot(a, T); rot(b, D); rot(c, N); d = 0.075; n = 0.032; } else if (kind === 'taco') { rot(c, T); const e = rot([0, 0, 0], D); const u = swing ? 0.94 : 0.35, w = swing ? 0.34 : 0.94; for (let i = 0; i < 3; i++) c[i] = c[i] * u + e[i] * w; const l = Math.hypot(c[0], c[1], c[2]); for (let i = 0; i < 3; i++) c[i] /= l; rot(a, N); b[0] = c[1] * a[2] - c[2] * a[1]; b[1] = c[2] * a[0] - c[0] * a[2]; b[2] = c[0] * a[1] - c[1] * a[0]; d = 0.075; } else { rot(a, N); rot(b, T); rot(c, D); }
  r.point(h, D[0] * d + N[0] * n, D[1] * d + N[1] * n, 0, p); return m.set(a[0], b[0], c[0], p[0], a[1], b[1], c[1], p[1], a[2], b[2], c[2], p[2], 0, 0, 0, 1);
}
