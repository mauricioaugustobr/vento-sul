// Minimal GLB reader for the packed game assets (EXT_meshopt_compression + KHR_mesh_quantization).
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { ajustarLabios, INCISIVOS, incisivos } from '../actors/labios.ts';

export interface Dados { pos: Float32Array; nor: Int8Array; col: Uint8Array; pbr: Uint8Array; idx: Uint16Array | Uint32Array; joints?: Uint8Array; weights?: Uint8Array; /** texture coordinates, 0..65535 */ uv?: Uint16Array; cx: number; cy: number; cz: number; r: number }
export interface Geo extends Dados { name: string; lod: number; /** how many vertices and indices */ nv: number; ni: number; ex: Record<string, any> }

/** Room that is used again for every model that goes straight to the graphics card: nothing is left for the garbage collector. */
const canto: ArrayBuffer[] = []; let de = false;
function espaco(k: number, bytes: number): ArrayBuffer { if (!de) return new ArrayBuffer(bytes); if (!canto[k] || canto[k].byteLength < bytes) canto[k] = new ArrayBuffer(Math.ceil((bytes * 1.3) / 65536) * 65536); return canto[k]; }

/** One model of a file. Its data is unpacked when somebody asks for it and can be forgotten again, so that a whole city is never in memory at once. */
export class Malha implements Geo {
  name: string; lod: number; nv: number; ni: number; ex: Record<string, any>; private le: (() => Dados) | null; private d: Dados | null = null;
  constructor(name: string, lod: number, nv: number, ni: number, ex: Record<string, any>, le: () => Dados) { this.name = name; this.lod = lod; this.nv = nv; this.ni = ni; this.ex = ex; this.le = le; }
  private get t(): Dados { if (this.d) return this.d; if (!this.le) throw new Error('model data is gone: ' + this.name); return (this.d = this.le()); }
  get pos() { return this.t.pos; } get nor() { return this.t.nor; } get col() { return this.t.col; } get pbr() { return this.t.pbr; } get idx() { return this.t.idx; } get joints() { return this.t.joints; } get weights() { return this.t.weights; } get uv() { return this.t.uv; } get cx() { return this.t.cx; } get cy() { return this.t.cy; } get cz() { return this.t.cz; } get r() { return this.t.r; }
  /** Its data for a moment: what `f` is given is overwritten by the next model. */ mostra<T>(f: (d: Dados) => T): T { if (this.d || !this.le) return f(this.t); de = true; try { return f(this.le()); } finally { de = false; } }
  /** Forgets the unpacked data; it comes back when needed. */ solta() { this.d = null; }
  /** Forgets the packed bytes too: only its name, its size and its notes stay. */ fim() { this.d = null; this.le = null; }
}

export async function parseGLB(buf: ArrayBuffer, sharedIndices = false): Promise<Geo[]> {
  await MeshoptDecoder.ready;
  const dv = new DataView(buf), jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bin = new Uint8Array(buf, 20 + jl + 8), acc = (k: number) => json.accessors[k];
  /** Bytes of a view, and whether they are nobody else's; `k` says for what they are. */
  const view = (i: number, k: number): [Uint8Array, boolean] => {
    const v = json.bufferViews[i], x = v.extensions?.EXT_meshopt_compression; if (!x) return [bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), false];
    // The fleet and the moving parts of each detailed car share an
    // index stream. Decode it once, outside the reusable scratch space.
    const cache = k === 2 ? index : null, saved = cache?.get(i);
    if (saved) return [saved, false];
    const n = x.count * x.byteStride, out = cache ? new Uint8Array(n) : new Uint8Array(espaco(k, n), 0, n);
    MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, bin.subarray(x.byteOffset ?? 0, (x.byteOffset ?? 0) + x.byteLength), x.mode, x.filter ?? 'NONE');
    cache?.set(i, out);
    return [out, !cache];
  };
  const index = sharedIndices ? new Map<number, Uint8Array>() : null;
  const out: Geo[] = [];
  // Only the finest available LOD carries the rig, shared by all its siblings.
  let face: { jaw: number[]; h: number } | undefined;
  for (const n of json.nodes) {
    if (n.mesh === undefined) continue; const mesh = json.meshes[n.mesh], p = mesh.primitives[0], A = p.attributes, T = n.translation ?? [0, 0, 0], S = n.scale ?? [1, 1, 1], ex = { ...mesh.extras, ...n.extras }, pv = ex.pivot ?? [0, 0, 0], pa = acc(A.POSITION), nv = pa.count, ia = acc(p.indices), [name, lod] = n.name.split('.');
    if (name === 'body' && ex.joints?.jaw && ex.smile?.[0]?.[0]) face = { jaw: ex.joints.jaw, h: ex.h };
    const teeth = name === 'body' && !!face && Number(lod) === 0 && A.JOINTS_0 !== undefined && A.WEIGHTS_0 !== undefined;
    out.push(new Malha(name, +(lod ?? 0), nv + (teeth ? INCISIVOS.vertices : 0), ia.count + (teeth ? INCISIVOS.indices : 0), ex, () => {
      const ps = json.bufferViews[pa.bufferView].byteStride, [pb] = view(pa.bufferView, 0), pos = new Float32Array(espaco(1, nv * 12), 0, nv * 3), i16 = new Int16Array(pb.buffer, pb.byteOffset, pb.byteLength >> 1), st = ps >> 1, o0 = (pa.byteOffset ?? 0) >> 1; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      for (let i = 0; i < nv; i++) { const q = o0 + i * st, x = Math.max(i16[q] / 32767, -1) * S[0] + T[0] - pv[0], y = Math.max(i16[q + 1] / 32767, -1) * S[1] + T[1] - pv[1], z = Math.max(i16[q + 2] / 32767, -1) * S[2] + T[2] - pv[2]; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; if (x < x0) x0 = x; if (y < y0) y0 = y; if (z < z0) z0 = z; if (x > x1) x1 = x; if (y > y1) y1 = y; if (z > z1) z1 = z; }
      const bytes = (k: number, papel: number) => { const a = acc(k), s = json.bufferViews[a.bufferView].byteStride ?? 4, [b, meu] = view(a.bufferView, papel), o = a.byteOffset ?? 0; if (s === 4 && b.byteLength >= o + nv * 4) return meu && !o && b.byteLength === nv * 4 ? b : b.slice(o, o + nv * 4); const r = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) for (let c = 0; c < 4; c++) r[i * 4 + c] = b[o + i * s + c]; return r; };
      const [ib, meu] = view(ia.bufferView, 2), io = ia.byteOffset ?? 0, L = ia.count * (ia.componentType === 5125 ? 4 : 2), iq = sharedIndices ? ib.subarray(io, io + L) : meu && !io ? ib : ib.slice(io, io + L), idx = ia.componentType === 5125 ? new Uint32Array(iq.buffer, iq.byteOffset, ia.count) : new Uint16Array(iq.buffer, iq.byteOffset, ia.count), nb = bytes(A.NORMAL, 3);
      let uv: Uint16Array | undefined; if (A.TEXCOORD_0 !== undefined) { const a = acc(A.TEXCOORD_0), [b] = view(a.bufferView, 4), s = json.bufferViews[a.bufferView].byteStride ?? 4, u16 = new Uint16Array(b.buffer, b.byteOffset, b.byteLength >> 1), o = (a.byteOffset ?? 0) >> 1; uv = new Uint16Array(espaco(5, nv * 4), 0, nv * 2); for (let i = 0; i < nv; i++) { uv[i * 2] = u16[o + i * (s >> 1)]; uv[i * 2 + 1] = u16[o + i * (s >> 1) + 1]; } }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2; let r = 0; for (let i = 0; i < nv; i++) { const a = pos[i * 3] - cx, b = pos[i * 3 + 1] - cy, c = pos[i * 3 + 2] - cz; r = Math.max(r, a * a + b * b + c * c); }
      const joints = A.JOINTS_0 !== undefined ? bytes(A.JOINTS_0, 8) : undefined, weights = A.WEIGHTS_0 !== undefined ? bytes(A.WEIGHTS_0, 9) : undefined;
      const data: Dados = { pos, nor: new Int8Array(nb.buffer, nb.byteOffset, nb.byteLength), col: bytes(A.COLOR_0, 6), pbr: bytes(A._PBR, 7), idx, joints, weights, uv, cx, cy, cz, r: Math.sqrt(r) };
      if (name === 'body' && face && joints && weights) {
        const rim = ajustarLabios(pos, joints, weights, face.jaw, face.h);
        if (teeth) {
          // Reuse the loader's scratch storage when uploading directly to GL.
          let slot = 10;
          function extend<T extends Uint8Array | Int8Array | Float32Array | Uint16Array | Uint32Array>(a: T, count: number): T {
            const size = a.length + count;
            const Ctor = a.constructor as new (b: ArrayBuffer, o: number, n: number) => T;
            const out = new Ctor(espaco(slot++, size * a.BYTES_PER_ELEMENT), 0, size);
            out.set(a); out.fill(0, a.length); return out;
          }
          const v = INCISIVOS.vertices;
          data.pos = extend(pos, v * 3); data.nor = extend(data.nor, v * 4);
          data.pbr = extend(data.pbr, v * 4); data.col = extend(data.col, v * 4);
          data.joints = extend(joints, v * 4); data.weights = extend(weights, v * 4);
          data.idx = extend(idx, INCISIVOS.indices);
          if (uv) data.uv = extend(uv, v * 2);
          incisivos(data, face.h, rim);
        }
      }
      return data;
    }));
  }
  return out;
}
