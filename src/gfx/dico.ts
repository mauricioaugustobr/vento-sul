import { pinta } from './camisas.ts';
import type { Crowd, Outfit } from './crowd.ts';

/** Baile do Catete. The taxi driver has a dedicated texture layer. */
export const CORES_DICO: Outfit = {
  10: 0xb57a54, 11: 0x201b20, 12: 0x9b2643, 13: 0xbd6b37, 14: 0x54202a, 15: 0xf4aa48, 16: 0x4a2f1b,
};

export function estampaDico(crowd: Crowd, slot: number) {
  if (slot < 0) return;
  pinta(2, 'dico');
  crowd.estampa(slot, 2);
}
