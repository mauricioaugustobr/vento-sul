// Cups and cans in the hand: where the palm closes around them and what meets the lips. Model space of the thing, metres, y up.
export type Bebida = 'guaravila' | 'jesuino';
export interface Copo {
  /** its model */ n: Bebida;
  /** height at which the palm lies, and how far from it the middle of the thing is */ meio: number; longe: number;
  /** what the lips take: the end of the straw, or height and radius of the rim */ canudo?: [number, number, number]; borda?: [number, number];
  /** turn in the hand: the straw bends towards the face, the name of a can looks outwards */ gira: number;
  /** how far it is tipped at the first and at the last swallow, radians */ tomba: [number, number];
}
export const COPOS: Record<Bebida, Copo> = {
  guaravila: { n: 'guaravila', meio: 0.04, longe: 0.0425, canudo: [0.052, 0.185, -0.012], gira: -0.43, tomba: [0.1, 0.22] },
  jesuino: { n: 'jesuino', meio: 0.04, longe: 0.0455, borda: [0.1215, 0.028], gira: -0.8, tomba: [0.42, 1.05] },
};
/** Seconds from the moment the hand leaves until it is back. */
export const GOLE = 3.1;
