// One small silhouette per model at launch. Keep the two finer levels in
// the individual GLBs, including the moving doors and the steering wheel.
import { Document, NodeIO, type Node } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { copyToDocument, unpartition } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../public/assets/v/', import.meta.url));

/** Sizes of one model in the two shared GPU buffers. The mobile version
 * uses the body with built-in doors and keeps the moving steering wheel. */
function medidas(nodes: Node[], movel: boolean) {
  const corpo = { nv: 0, ni: 0, n: 0 }, vidro = { ...corpo };
  for (const node of nodes) {
    const p = node.getMesh()?.listPrimitives()[0], name = node.getName();
    if (!p || name.endsWith('.2') || (movel && name.endsWith('.0') && name !== 'volante.0')) continue;
    const b = name.includes('glass') ? vidro : corpo;
    b.nv += p.getAttribute('POSITION')!.getCount();
    b.ni += p.getIndices()!.getCount();
    b.n++;
  }
  return { corpo, vidro };
}

export async function frota(ids: string[]) {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder,
  });
  const doc = new Document(), scene = doc.createScene();
  for (const id of ids) {
    const src = await io.read(raiz + id + '.glb'), nodes = src.getRoot().listNodes();
    const body = nodes.find(n => n.getName() === 'body.2');
    if (!body) throw new Error(`${id} sem carroceria de longe`);
    const copy = copyToDocument(doc, src, [body]).get(body) as Node;
    copy.setName(id + '/body.2').setExtras({ perto: medidas(nodes, false), celular: medidas(nodes, true) });
    scene.addChild(copy);
  }
  await doc.transform(unpartition());
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true);
  return io.writeBinary(doc);
}
