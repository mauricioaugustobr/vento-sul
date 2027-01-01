// node tools/atlas.ts — Geometry for the road map. Read one city's real
// streets and terrain at a time. No city switching takes place on the client.
import { mkdirSync, writeFileSync } from 'node:fs';
import { abreCidade, DESTINOS } from '../src/world/cidades/index.ts';
import { CIDADE, SIZE, X0, Z0 } from '../src/world/map.ts';
import { Layout } from '../src/world/layout.ts';
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';
import { PREFABS } from '../src/world/prefabs.ts';

const raiz = new URL('../public/assets/atlas/', import.meta.url);
mkdirSync(raiz, { recursive: true });
const portais: Record<string, unknown> = {};
const dez = (d: number) => Math.round(d * 10) / 10;
const desenho = (pts: number[][]) => pts.flatMap(([x, z]) => [dez(x), dez(z)]);
for (const { id } of DESTINOS) {
  await abreCidade(id);
  const net = new RoadNet(), ter = new Terrain(net), lay = new Layout(net, ter);
  const { estrada, rodoviaria, embarque, trevo } = lay.spots;
  if (!estrada || !rodoviaria || !embarque) throw new Error('Falta um acesso em ' + id);
  const porta = (p: typeof estrada) => [dez(p.x), dez(p.z)];
  portais[id] = {
    x: estrada.x, z: estrada.z, y: estrada.y, r: estrada.r, tamanho: SIZE,
    metros: net.edges.reduce((m,e)=>m+e.len,0),
    rodoviaria: porta(rodoviaria), aeroporto: porta(embarque),
    pista: CIDADE.pista ? [CIDADE.pista.x0,CIDADE.pista.x1,CIDADE.pista.z,CIDADE.pista.y] : null,
    porto: !CIDADE.seca && (lay.spots.lancha0 || lay.spots.jet0 || lay.spots.marina || lay.spots.navio) ?
      porta(lay.spots.lancha0 ?? lay.spots.jet0 ?? lay.spots.marina ?? lay.spots.navio) : null,
  };
  // A coarse hillshade, nearest to 15 m. It includes rivers, beaches and
  // inland lagoons even when a city has no sea. Streets remain vector lines.
  const n = Math.round(SIZE / 15);
  const alturas: number[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const y = ter.y(X0 + (i + .5) * SIZE / n, Z0 + (j + .5) * SIZE / n);
    alturas.push(Math.max(0, Math.min(255, Math.floor(y) + 32)));
  }
  const caminhos = net.edges.map(e => [e.name, e.bridge ? 'ponte' : e.cls, e.hw * 2, desenho(e.p)]);
  const quadras = lay.blocks.map(b => [b.zone === 'parque' || b.zone === 'praca' ? 1 : 0, desenho(b.poly)]);
  const casas = lay.inst.flatMap(i => {
    const p = PREFABS[i.n];
    if (!p || p.h * i.s < 3.2 || Math.min(p.w, p.d) * i.s < 4.5 || i.n.startsWith('amanha_')) return [];
    return [dez(i.x), dez(i.z), dez(p.w * i.s), dez(p.d * i.s), Math.round(i.r * 1000), p.h > 30 ? 1 : 0];
  });
  const bairros = CIDADE.zonas.map(b => [b.x,b.z,b.nome]);
  const pista = CIDADE.pista ? (({x0,x1,z,w}) => [x0,x1,z,w])(CIDADE.pista) : null;
  const pontos = Object.values(CIDADE.lugares).map(p=>[dez(p.x),dez(p.z),p.n]);
  const dados = { n, alturas: Buffer.from(alturas).toString('base64'), caminhos, quadras, casas, bairros, pista, pontos };
  writeFileSync(new URL(id+'.json', raiz), JSON.stringify(dados)+'\n');
  const lane = net.nearestLane(estrada.x, estrada.z, [Math.sin(estrada.r + Math.PI), Math.cos(estrada.r + Math.PI)]);
  const e = lane && net.edges[net.lanes[lane.lane].edge];
  console.log(id, net.edges.length, porta(estrada), trevo && porta(trevo), e?.name, Math.round(1e2 * estrada.r) / 100);
}
writeFileSync(new URL('../src/world/portais.json', import.meta.url), JSON.stringify(portais, null, 2)+'\n');
