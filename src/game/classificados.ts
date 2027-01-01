// Listing colours are shared with the thumbnail renderer. The catalog
// key is also the save id, with an optional roof kit after the plus sign.
import { FROTA, type CategoriaBR } from '../physics/frota.ts';
import { ESPORTIVOS } from '../physics/esportivos.ts';

export const FIRM: [number, number] = [0xf1f0eb, 0x1c1c1e];
export type Categoria = CategoriaBR | 'esportivo' | 'outro';
export type Esportivo = (typeof ESPORTIVOS)[number];
interface Oferta { tipo: Categoria; ano?: number; cores: [number, number]; esportivo?: Esportivo }
export const ANUNCIOS: Record<string, Oferta> = {
  magrela: { tipo: 'outro', cores: [0x2f8f4e, 0xf2c230] },
  hum: { tipo: 'compacto', cores: [0xa8291f, 0x1c1c1e] },
  'hum+escada': { tipo: 'outro', cores: FIRM },
  joaninha: { tipo: 'classico', cores: [0xf2c230, 0xf4f1ea] },
  pipoca: { tipo: 'compacto', cores: [0x2a9d8f, 0xf4f1ea] },
  duna: { tipo: 'outro', cores: [0xe4572e, 0x15181c] },
  ferrao: { tipo: 'outro', cores: [0xb3202c, 0x15181c] },
  carreto: { tipo: 'van', cores: [0xf4f1ea, 0x2f6f8f] },
  marujo: { tipo: 'sedan', cores: [0x2f6f8f, 0x15181c] },
  jangada: { tipo: 'suv', cores: [0x3d4a52, 0x15181c] },
  boiadeiro: { tipo: 'picape', cores: [0x8a3b1f, 0xf3ead8] },
  trovao: { tipo: 'classico', cores: [0x15181c, 0xe4572e] },
  circular: { tipo: 'outro', cores: [0xf3ead8, 0x2a9d8f] },
  estradeiro: { tipo: 'outro', cores: [0xb3202c, 0xf4f1ea] },
  vendaval: { tipo: 'outro', cores: [0x1d3f7a, 0x15181c] },
  relampago: { tipo: 'outro', cores: [0xe4572e, 0x15181c] },
};
const cores = [0xb52934, 0xe3e5e4, 0x3878ae, 0x92999d, 0x267267, 0xdf702d, 0x484d55, 0x943837, 0xe4bf63, 0x1f436c, 0xd5d0c4];
for (const [i, v] of FROTA.entries()) {
  const cor = v.id === 'br111' ? 0x8fbcd2 : v.tipo === 'van' ? 0xf4f1ea : cores[i % cores.length];
  ANUNCIOS[v.id] = { tipo: v.tipo, ano: v.ano, cores: [cor, v.tipo === 'classico' ? 0xf0ece0 : 0x1c1c1e] };
}

// One finish per demonstrator. The phone renderer and the delivered car
// read the same pair, including the contrasting roof and aero details.
const pintura: [number, number][] = [
  [0xd52a27,0x22262c], [0xf5ac25,0x262125], [0x295fce,0x16191f], [0x078276,0x171c20], [0xf5f3e8,0x242a38],
  [0x9a173a,0x151820], [0x75919d,0x142436], [0xe6591b,0x202025], [0x492477,0x1a1824], [0x0c513b,0xd2af79],
  [0x303640,0xbfac86], [0x7fb629,0x161e25], [0x195285,0x1b1f26], [0xbcc7cc,0x282735], [0xe01835,0x11141a],
  [0x26a4c4,0x16232b], [0xd8b383,0x27221c], [0xc8e633,0x111614], [0x612636,0x16171a], [0x2446ba,0x1b2026],
  [0xebeae8,0x2a2932], [0xed5e16,0x131c2a], [0x0a7171,0x15171b], [0x633eac,0x111013], [0xa5adb1,0x16191a],
  [0xf7ce27,0x24201c], [0x1f2938,0x907751], [0x8cc1cf,0x121c21], [0xcd1d18,0x14191e], [0x37695c,0x171f22],
];
for (const [i, v] of ESPORTIVOS.entries()) {
  ANUNCIOS[v.id] = { tipo: 'esportivo', ano: v.ano, cores: pintura[i], esportivo: v };
}
