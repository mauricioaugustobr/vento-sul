/** Models that phones get in full: one walks or a scene is played inside of them, and their simpler level has no inner walls or no furniture. Used where the lighter files are written (tools/leves.ts) and where they are read (batch.ts); tests/interiores.test.ts looks at every building in both versions. */
export const INTEIROS = new Set(['casa_tv', 'museu_d', 'estad_m', 'teatro_nz', 'forte_nz', 'hotel_tb', 'ruina_a', 'han_a', 'cat_p'].map((n) => n + '.0'));
/** Phones keep a finest level of at most this many vertices, whatever it is. */
export const TETO = 2500;
/** Keep the open silhouette of palm fronds and the narrow base of the trunks. */
export const PALMEIRAS = /^(coq_|palm_|buriti|buri_|acai|carnauba|caranda|jucara)/;
