// Listing colours are shared with the thumbnail renderer. The catalog
// key is also the save id, with an optional roof kit after the plus sign.
import { FROTA, type CategoriaBR } from '../physics/frota.ts';

export const FIRM: [number, number] = [0xf1f0eb, 0x1c1c1e];
export type Categoria = CategoriaBR | 'outro';
interface Oferta { tipo: Categoria; ano?: number; cores: [number, number] }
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
