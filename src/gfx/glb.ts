// Minimal GLB reader for the packed game assets (EXT_meshopt_compression + KHR_mesh_quantization).
import { MeshoptDecoder } from 'meshoptimizer/decoder';

export interface Geo { name: string; lod: number; pos: Float32Array; nor: Int8Array; col: Uint8Array; pbr: Uint8Array; idx: Uint16Array | Uint32Array; joints?: Uint8Array; weights?: Uint8Array; /** texture coordinates, 0..65535 */ uv?: Uint16Array; ex: Record<string, any>; cx: number; cy: number; cz: number; r: number }

export async function parseGLB(buf: ArrayBuffer): Promise<Geo[]> {
  await MeshoptDecoder.ready;
  const dv = new DataView(buf), jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bin = new Uint8Array(buf, 20 + jl + 8), views: (Uint8Array | null)[] = json.bufferViews.map(() => null);
  const view = (i: number): Uint8Array => {
    if (views[i]) return views[i]!; const v = json.bufferViews[i], x = v.extensions?.EXT_meshopt_compression; if (!x) return (views[i] = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength));
    const out = new Uint8Array(x.count * x.byteStride); MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, bin.subarray(x.byteOffset ?? 0, (x.byteOffset ?? 0) + x.byteLength), x.mode, x.filter ?? 'NONE'); return (views[i] = out);
  };
  const out: Geo[] = [];
  for (const n of json.nodes) {
    if (n.mesh === undefined) continue; const mesh = json.meshes[n.mesh], p = mesh.primitives[0], A = p.attributes, acc = (k: number) => json.accessors[k], T = n.translation ?? [0, 0, 0], S = n.scale ?? [1, 1, 1], ex = { ...mesh.extras, ...n.extras }, pv = ex.pivot ?? [0, 0, 0];
    const pa = acc(A.POSITION), nv = pa.count, ps = json.bufferViews[pa.bufferView].byteStride, pb = view(pa.bufferView), pos = new Float32Array(nv * 3), i16 = new Int16Array(pb.buffer, pb.byteOffset, pb.byteLength >> 1), st = ps >> 1, o0 = (pa.byteOffset ?? 0) >> 1; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < nv; i++) { const q = o0 + i * st, x = Math.max(i16[q] / 32767, -1) * S[0] + T[0] - pv[0], y = Math.max(i16[q + 1] / 32767, -1) * S[1] + T[1] - pv[1], z = Math.max(i16[q + 2] / 32767, -1) * S[2] + T[2] - pv[2]; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; if (x < x0) x0 = x; if (y < y0) y0 = y; if (z < z0) z0 = z; if (x > x1) x1 = x; if (y > y1) y1 = y; if (z > z1) z1 = z; }
    const bytes = (k: number) => { const a = acc(k), s = json.bufferViews[a.bufferView].byteStride ?? 4, b = view(a.bufferView), o = a.byteOffset ?? 0; if (s === 4 && b.byteLength >= o + nv * 4) return b.slice(o, o + nv * 4); const r = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) for (let c = 0; c < 4; c++) r[i * 4 + c] = b[o + i * s + c]; return r; };
    const ia = acc(p.indices), ib = view(ia.bufferView), io = ia.byteOffset ?? 0, idx = ia.componentType === 5125 ? new Uint32Array(ib.slice(io, io + ia.count * 4).buffer) : new Uint16Array(ib.slice(io, io + ia.count * 2).buffer), nb = bytes(A.NORMAL);
    let uv: Uint16Array | undefined; if (A.TEXCOORD_0 !== undefined) { const a = acc(A.TEXCOORD_0), b = view(a.bufferView), s = json.bufferViews[a.bufferView].byteStride ?? 4, u16 = new Uint16Array(b.buffer, b.byteOffset, b.byteLength >> 1), o = (a.byteOffset ?? 0) >> 1; uv = new Uint16Array(nv * 2); for (let i = 0; i < nv; i++) { uv[i * 2] = u16[o + i * (s >> 1)]; uv[i * 2 + 1] = u16[o + i * (s >> 1) + 1]; } }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2; let r = 0; for (let i = 0; i < nv; i++) { const a = pos[i * 3] - cx, b = pos[i * 3 + 1] - cy, c = pos[i * 3 + 2] - cz; r = Math.max(r, a * a + b * b + c * c); }
    const [name, lod] = n.name.split('.'); out.push({ name, lod: +(lod ?? 0), pos, nor: new Int8Array(nb.buffer), col: bytes(A.COLOR_0), pbr: bytes(A._PBR), idx, joints: A.JOINTS_0 !== undefined ? bytes(A.JOINTS_0) : undefined, weights: A.WEIGHTS_0 !== undefined ? bytes(A.WEIGHTS_0) : undefined, uv, ex, cx, cy, cz, r: Math.sqrt(r) });
  }
  return out;
}
