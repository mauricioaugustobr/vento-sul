import type { Layout, Pier } from './layout.ts';

type Berth = readonly [model: 'arraia' | 'espuma' | 'traineira', along: number, paint: number];
export interface PublicPier extends Pier {
  /** Looking from the ramp out to the water. One clear exit per side. */
  berths: [left: Berth, right: Berth];
  sign?: boolean;
}

function addDock(lay: Layout, p: PublicPier) {
  // Rendering, the map, the boarding helper and the fleet use the very same pontoon.
  lay.cais.push(p);
  lay.piers.push(p);
}

export function marinaTelmo(lay: Layout) {
  const base = { z: 523, r: 0, len: 52, w: 3, y: 1.5 };
  // The western pier is reserved for missions and deliveries.
  lay.piers.push({ ...base, x: 575 });
  for (let i = 0; i < 4; i++) lay.spots['lancha' + i] = { x: 579.2 + i * 46, y: 0, z: 552, r: 0 };
  addDock(lay, { ...base, x: 621, sign: true, berths: [['traineira', 19, 0x217782], ['espuma', 33, 0xf2b327]] });
  addDock(lay, { ...base, x: 667, sign: true, berths: [['traineira', 19, 0xb13b25], ['arraia', 33, 0x2e919b]] });
  addDock(lay, { ...base, x: 713, sign: true, berths: [['espuma', 19, 0x2366b7], ['arraia', 33, 0xe8532a]] });
  // Two shorter fingers fill the gaps without narrowing the main fairway.
  addDock(lay, { ...base, x: 644, y: 1.12, len: 32, berths: [['arraia', 13, 0x18528b], ['espuma', 21, 0xf45923]] });
  addDock(lay, { ...base, x: 690, y: 1.12, len: 38, berths: [['espuma', 14, 0x21b5ac], ['arraia', 26, 0xf2b931]] });
}

// Quays with a bench, lamp or the end of the sea wall to the right of the ramp.
const offsets: Record<string, number> = {
  cajuacu: -15, deltadaspedras: -15, pontadosventos: -15, portotuiuiu: -15,
  nazarem: -11.5, // Narrow quay between the two channels.
};
const colours = [[0x165786, 0xf7bb2f], [0x148279, 0xff5228], [0xb83226, 0x0ca9bc], [0x293e65, 0x97ce2b]];

export function marinaLocal(lay: Layout, city: string) {
  const m = lay.spots.marina;
  if (!m) return; // A ferry landing or a fishing platform alone is not a marina.
  const p = lay.piers.find(q => Math.hypot(q.x - m.x, q.z - m.z) <= 7);
  if (!p) return;
  // On the river and the lake the existing pier already has two free berths.
  // The quay in São Garoa ends nine metres past its original ramp. In
  // Candangópolis the lake bank is low and the deeper water starts farther out.
  let dock: Pier;
  if (city === 'saogaroa' || city === 'candangopolis') {
    lay.piers.splice(lay.piers.indexOf(p), 1);
    dock = city === 'saogaroa' ? { ...p, x: 736, len: 27 } : { ...p, z: 664, y: .65, len: 40 };
  } else {
    // Keep the delivery pier, its approaches and the positions used in missions free.
    const offset = offsets[city] ?? 15;
    dock = { x: p.x + Math.cos(p.r) * offset, z: p.z - Math.sin(p.r) * offset, r: p.r, len: 26, w: 3, y: 1.12 };
  }
  const [boat, ski] = colours[(Math.round(p.x) + city.length) % colours.length];
  const lake = city === 'candangopolis';
  addDock(lay, { ...dock, berths: [['arraia', lake ? 25 : 15, boat], ['espuma', lake ? 20 : city === 'nazarem' ? 23 : 21, ski]] });
}
