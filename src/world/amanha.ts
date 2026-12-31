// Museu do Amanhã. X follows the pier from the beach to the open sea.
// The GLB is loaded only in São Telmo. These coordinates also guide the GPS,
// the taxi and the parked Seal. Everything is in metres.
import type { Inst, Layout } from './layout.ts';

export const AMANHA = {
  nome: 'Museu do Amanhã', x: 1047, z: 354, y: 4.16,
  cais: [866, 1236, 42.5], acesso: [817, 866, 11.5],
  entrada: 934, taxi: 815, vaga: 842.16,
} as const;

export function pisoMuseu(x: number, z: number) {
  const dz = Math.abs(z - AMANHA.z);
  const [a, b, h] = AMANHA.acesso;
  const [, c, d] = AMANHA.cais;
  if (x >= b && x <= c && dz <= d || x >= a && x <= b && dz <= h) return AMANHA.y;
  if (x >= b - 12 && x < b && Math.abs(dz - 15.54) <= 3) return AMANHA.y - (b - x) * 4.3 / 12;
  return undefined;
}

export function museuDoAmanha(l: Layout) {
  const { x, y, z, entrada, taxi, acesso } = AMANHA;
  // Clear only the beach furniture under the approach, after the last seeded
  // street draw. The food stand to the north and the sailboat stay in place.
  const livre = (i: Inst) => {
    const dz = Math.abs(i.z - z);
    return i.x < acesso[0] - 1 || i.x > acesso[1] + 1 || dz > (i.x >= 850 ? 20 : 13);
  };
  l.inst = l.inst.filter(i => i.n !== 'guardasol' && i.n !== 'cadeira' || livre(i));
  l.plants = l.plants.filter(livre);
  const at = (n: string, px: number = x, pz: number = z) => l.put('amanha_' + n, px, pz, 0, { y, solid: false });
  at('acesso', (acesso[0] + acesso[1]) / 2);
  at('cais');
  at('sala');
  at('asas');
  at('expo');
  at('estrela', x + 151);
  at('nome', acesso[1] + 3, z - 10);
  // Two lines of palms, in the beds moulded into the stone.
  for (const side of [-1, 1]) for (let j = 0; j < 10; j++) {
    for (const dx of [-6.5, 0, 6.5]) {
      const px = x - 142 + j * 32 + dx;
      l.put(l.rng.pick(['coq_a', 'coq_b', 'coq_c']), px, z + side * 35.8, l.rng.next() * Math.PI * 2,
        { y: y + .23, s: l.rng.range(.66, .89), list: l.plants });
    }
  }
  l.spots.amanha = { x: entrada, y, z, r: Math.PI / 2 };
  l.spots.taxiAmanha = { x: taxi, y: l.ter.y(taxi, z) + .15, z, r: Math.PI / 2 };
}
