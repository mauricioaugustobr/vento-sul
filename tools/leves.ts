// Lighter copies of the model files, for phones: the finest level goes where a simpler one can stand in, and so do the separate doors of the cars. The packed bytes are copied as they are.
// vite.config.ts serves them under assets/m/ while developing and writes them into the finished game; nothing is kept in the repository.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { INTEIROS, TETO } from '../src/gfx/inteiros.ts';

interface No { name: string; mesh?: number; extras?: object } interface Vista { byteOffset?: number; byteLength: number; extensions?: { EXT_meshopt_compression?: { byteOffset?: number; byteLength: number } } }
interface Cena { nodes: No[]; meshes: { extras?: object; primitives: { attributes: Record<string, number>; indices: number }[] }[]; accessors: { bufferView: number; count: number }[]; bufferViews: Vista[]; buffers: { byteLength: number }[]; scenes?: { nodes: number[] }[]; scene?: number }
const RAIZ = fileURLToPath(new URL('../public/assets/', import.meta.url)); 

/** `pasta` is b (buildings and things), v (vehicles) or p (people). */
export function leve(pasta: string, b: Buffer): Buffer {
  const jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString('utf8')) as Cena, bin = b.subarray(28 + jl), tem = new Set(j.nodes.map((n) => n.name)), nota = new Map(j.nodes.map((n) => [n.name, { ...(n.mesh === undefined ? {} : j.meshes[n.mesh].extras), ...n.extras }]));
  const fica = j.nodes.filter((n) => { if (n.mesh === undefined || (pasta === 'v' && /^door/.test(n.name))) return false; const s = n.name.replace(/\.0$/, '.1'); return s === n.name || !tem.has(s) || INTEIROS.has(n.name) || j.accessors[j.meshes[n.mesh].primitives[0].attributes.POSITION].count <= TETO; });
  // Keep the sizes of the original vehicle in the light file. The player
  // can then upgrade just their car in the shared buffers after boarding.
  if (pasta === 'v' && tem.has('body.0')) {
    const base = fica.find(n => n.name === 'body.1');
    if (base && !fica.some(n => n.name === 'body.0')) {
      const corpo = { nv: 0, ni: 0, n: 0 }, vidro = { ...corpo };
      for (const n of j.nodes) {
        if (n.mesh === undefined || n.name.endsWith('.2')) continue;
        const p = j.meshes[n.mesh].primitives[0], dest = n.name.includes('glass') ? vidro : corpo;
        dest.nv += j.accessors[p.attributes.POSITION].count;
        dest.ni += j.accessors[p.indices].count;
        dest.n++;
      }
      base.extras = { ...base.extras, motorista: { corpo, vidro } };
    }
  }
  // only what these nodes use, numbered anew
  const M: Cena['meshes'] = [], A: Cena['accessors'] = [], V: Vista[] = [], partes: Buffer[] = [], idA = new Map<number, number>(), idV = new Map<number, number>(); let at = 0;
  const vista = (i: number) => { const ja = idV.get(i); if (ja !== undefined) return ja; const v = structuredClone(j.bufferViews[i]), x = v.extensions?.EXT_meshopt_compression, w = x ?? v, o = w.byteOffset ?? 0, q = Buffer.alloc((w.byteLength + 3) & ~3); bin.copy(q, 0, o, o + w.byteLength); w.byteOffset = at; if (x) delete v.byteOffset; partes.push(q); at += q.length; idV.set(i, V.length); return V.push(v) - 1; };
  const acc = (i: number) => { const ja = idA.get(i); if (ja !== undefined) return ja; const a = structuredClone(j.accessors[i]); a.bufferView = vista(a.bufferView); idA.set(i, A.length); return A.push(a) - 1; };
  const nodes = fica.map((n) => { const m = structuredClone(j.meshes[n.mesh!]); for (const p of m.primitives) { for (const k of Object.keys(p.attributes)) p.attributes[k] = acc(p.attributes[k]); p.indices = acc(p.indices); } M.push(m); /* the notes about the skeleton are on the finest level */ const z = n.name.replace(/\.1$/, '.0'), e = pasta === 'p' && z !== n.name ? { ...nota.get(z), ...n.extras } : n.extras; return { ...n, ...(e ? { extras: e } : {}), mesh: M.length - 1 }; });
  let t = Buffer.from(JSON.stringify({ ...j, nodes, meshes: M, accessors: A, bufferViews: V, scenes: [{ nodes: nodes.map((_, i) => i) }], scene: 0, buffers: j.buffers.map((q, i) => (i ? q : { ...q, byteLength: at })) })); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]);
  const B = Buffer.concat(partes), h = Buffer.alloc(20), c = Buffer.alloc(8); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + t.length + B.length, 8); h.writeUInt32LE(t.length, 12); h.writeUInt32LE(0x4e4f534a, 16); c.writeUInt32LE(B.length, 0); c.writeUInt32LE(0x004e4942, 4); return Buffer.concat([h, t, c, B]);
}

/** The files that have a lighter copy: all but the two heroes, who are always seen from near. */
export const lista = (): string[] => ['b', 'v', 'p'].flatMap((d) => readdirSync(RAIZ + d).filter((f) => f.endsWith('.glb') && !(d === 'p' && /^(teo|nando)\./.test(f))).sort().map((f) => `${d}/${f}`));
export const faz = (f: string): Buffer => leve(f[0], readFileSync(RAIZ + f));
