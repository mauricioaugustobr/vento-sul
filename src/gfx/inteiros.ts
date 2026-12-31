/** Models that phones get in full: one walks or a scene is played inside of them, and their simpler level has no inner walls or no furniture. Used where the lighter files are written (tools/leves.ts) and where they are read (batch.ts); tests/interiores.test.ts looks at every building in both versions. */
export const INTEIROS = new Set(['casa_tv', 'museu_d', 'estad_m', 'teatro_nz', 'forte_nz', 'hotel_tb', 'ruina_a', 'han_a', 'cat_p'].map((n) => n + '.0'));
/** Only these body meshes carry the cast's close-up eyes, mouths and facial hair. */
export const ROSTOS = new Set(['teo', 'nando', 'binho', 'zefa', 'kenji', 'iara', 'valadares', 'brito', 'dico'].map(id => id + '/body.0'));
/** Default vertex budget for a phone's finest level. */
export const TETO = 2500;
/** Keep the open silhouette of palm fronds and the narrow base of the trunks. */
export const PALMEIRAS = /^(coq_|palm_|buriti|buri_|acai|carnauba|caranda|jucara)/;
