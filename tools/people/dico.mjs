// node tools/people/dico.mjs — build the cab driver's three LODs from two
// existing cast members. The resulting mesh uses the same skin and atlas.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO, Logger, Verbosity } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, reorder, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { parseGLB } from '../../src/gfx/glb.ts';

const path = id => fileURLToPath(new URL('../../public/assets/p/' + id + '.glb', import.meta.url));
const load = id => {
  const buf = readFileSync(path(id));
  return parseGLB(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
};
const [alto, baixo] = await Promise.all([load('p_florida'), load('p_office'), MeshoptEncoder.ready]);
const ex = structuredClone(alto[0].ex);
if (JSON.stringify(ex.bones) !== JSON.stringify(baixo[0].ex.bones)) throw Error('Incompatible skeletons');
for (const n of ex.bones.slice(22, 30)) ex.joints[n] = baixo[0].ex.joints[n];
const doc = new Document().setLogger(new Logger(Verbosity.WARN)), buffer = doc.createBuffer();
const scene = doc.createScene();
const attr = (data, type, norm = false) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(data).setNormalized(norm);

function costura(lod) {
  const pos = [], nor = [], uv = [], col = [], pbr = [], joints = [], weights = [], idx = [];
  for (const superior of [true, false]) {
    const g = (superior ? alto : baixo).find(m => m.lod === lod);
    const used = new Map();
    function vertex(i) {
      if (used.has(i)) return used.get(i);
      const k = pos.length / 3, at = i * 4;
      used.set(i, k);
      const [x, y, z] = g.pos.subarray(i * 3, i * 3 + 3);
      const [r, m, kind, layer] = g.pbr.subarray(at, at + 4);
      const shirt = superior && kind === 12;
      const pants = !superior && kind === 13;
      // Tuck the hem behind the waistband. Keep the full volume at the chest.
      let t = shirt ? Math.min(1, Math.max(0, (1.147 - y) / .104)) : 0;
      t = t * t * (3 - 2 * t);
      pos.push(x * (1 - .165 * t), y, z + (.022 - z) * t * .245);
      for (let j = 0; j < 3; j++) nor.push(Math.max(-1, g.nor[at + j] / 127));
      uv.push(g.uv[i * 2] / 65535, g.uv[i * 2 + 1] / 65535);
      if (shirt || pants) {
        // Body, sleeve, collar and trousers. Preserve ambient occlusion,
        // weave, buttons and folds from the original normal atlas.
        const panel = pants ? 3 : layer === 22 ? 1 : layer === 4 || layer === 0 ? 2 : 0;
        col.push(255, 255, panel * 64, g.col[at + 3]);
        pbr.push(r, m, 18, layer);
      } else {
        col.push(...g.col.subarray(at, at + 4));
        pbr.push(r, m, kind, layer);
      }
      joints.push(...g.joints.subarray(at, at + 4));
      weights.push(...g.weights.subarray(at, at + 4));
      return k;
    }
    for (let j = 0; j < g.ni; j += 3) {
      const i = g.idx[j], kind = g.pbr[i * 4 + 2], x = g.pos[i * 3], y = g.pos[i * 3 + 1];
      // The source shirt has two detached cuffs from the long-sleeved base.
      const keep = superior
        ? kind !== 13 && kind !== 14 && !(kind === 12 && Math.abs(x) > .38) &&
          !(kind === 17 && y < .15) && !(kind === 10 && y < 1.105 && Math.abs(x) < .285)
        : kind === 13 || kind === 14 || (kind === 17 && y < 1.1);
      if (keep) idx.push(vertex(i), vertex(g.idx[j + 1]), vertex(g.idx[j + 2]));
    }
  }
  const p = doc.createPrimitive().setIndices(attr(new Uint16Array(idx), 'SCALAR'))
    .setAttribute('POSITION', attr(new Float32Array(pos), 'VEC3'))
    .setAttribute('NORMAL', attr(new Float32Array(nor), 'VEC3'))
    .setAttribute('TEXCOORD_0', attr(new Float32Array(uv), 'VEC2'))
    .setAttribute('COLOR_0', attr(new Uint8Array(col), 'VEC4', true))
    .setAttribute('_PBR', attr(new Uint8Array(pbr), 'VEC4', true))
    .setAttribute('JOINTS_0', attr(new Uint8Array(joints), 'VEC4'))
    .setAttribute('WEIGHTS_0', attr(new Uint8Array(weights), 'VEC4', true));
  const name = 'body.' + lod, node = doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p));
  if (lod === 0) node.setExtras(ex);
  scene.addChild(node);
}
for (const lod of [0, 1, 2]) costura(lod);
doc.getRoot().getAsset().generator = 'vento-sul';
await doc.transform(prune({ keepAttributes: true, keepLeaves: true, keepExtras: true }), reorder({ encoder: MeshoptEncoder }),
  quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 14, pattern: /^(POSITION|NORMAL|TEXCOORD)(_\d+)?$/ }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
await io.write(path('dico'), doc);
