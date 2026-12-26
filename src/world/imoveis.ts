// Apartments in existing São Telmo buildings. Coordinates refer to the building, not its parking lot.
import { obbHit, type Obb } from '../core/math.ts';
import type { Inst, Layout, Spot } from './layout.ts';
import { PREFABS } from './prefabs.ts';
import { nomeDe, PREDIOS } from './predios.ts';

export interface Imovel {
  id: string; nome: string; preco: number;
  /** Forecourt, facing the street. All spaces have this heading, too. */
  entrada: Spot; vagas: Spot[];
  predio: Inst; placa: Inst;
}
export const LARGURA_VAGA = 4.3;
const LOTES = [
  { id: 'oiapoque', preco: 300, x: 430, z: 322, lado: 1, vagas: 2 },
  { id: 'lencois', preco: 2500, x: 82, z: -231, lado: -1, vagas: 2 },
  { id: 'monte-roraima', preco: 4500, x: 518, z: -465, lado: -1, vagas: 2 },
  { id: 'aroeira', preco: 12000, x: 705, z: 317, lado: -1, vagas: 3 },
  { id: 'marajo', preco: 18000, x: 311, z: 63, lado: -1, vagas: 4 },
];

/** Convert one decorative frontage per block, after generation so the rest of the city stays put. */
export function apartamentos(l: Layout): Imovel[] {
  const out: Imovel[] = [];
  for (const lote of LOTES) {
    const { id, preco, lado } = lote;
    const predio = l.inst.find(i => Math.hypot(i.x - lote.x, i.z - lote.z) < 1 && PREDIOS[i.n]?.uso === 'lar');
    if (!predio) { l.apertos.push(id); continue; }
    const { n, r, s } = predio, m = PREFABS[n], nome = 'Edifício ' + nomeDe(n, predio.x, predio.z, predio.seed);
    const metade = lote.vagas * LARGURA_VAGA / 2;
    const ponto = (a: number, b: number): Spot => {
      const [x, z] = l.local(predio, lado * (m.w * s / 2 + metade + 1.35) + a, m.d * s / 2 - 5.25 + b);
      return { x, z, y: l.ground(x, z), r };
    };
    const entrada = ponto(0, 0);
    const vagas = Array.from({ length: lote.vagas }, (_, j) => ponto((j + 0.5) * LARGURA_VAGA - metade, -10));
    const centro = ponto(lado * 1.95, -6.2), portao = ponto(0, 9);
    const patio: Obb = [centro.x, centro.z, metade + 2.9, 11.25, r];
    const acesso: Obb = [portao.x, portao.z, metade + 0.5, 5.2, r];
    const livre = (o: Obb) => !obbHit(patio, o, 0.2) && !obbHit(acesso, o, 0.2);
    const fora = (i: Inst) => Math.abs(i.x - entrada.x) > 32 || Math.abs(i.z - entrada.z) > 32 ||
      livre([i.x, i.z, PREFABS[i.n].w * i.s / 2, PREFABS[i.n].d * i.s / 2, i.r]);
    // Only the decorative neighbours and yard furniture on these five surveyed plots.
    l.inst = l.inst.filter(i => !/^(loj_[abd]|sob_f|cas_b|banco|vaso|cacamba)$/.test(i.n) || fora(i));
    l.plants = l.plants.filter(fora);
    // Keep the driveway clear of ambient parked cars, including the strip at the kerb.
    l.parked = l.parked.filter(p => livre([p.x, p.z, 1.3, 3, p.r]));
    l.reserve(patio);
    const a = ponto(lado * (metade + 2.45), 4);
    const placa = l.put('placa_obra', a.x, a.z, r, { s: 0.86 });
    placa.k = out.length;
    for (const z of [2.65, -15.9]) {
      const p = ponto(lado * (metade + 2.45), z);
      l.put('jardineira', p.x, p.z, r, { s: 1.25 });
    }
    const luz = ponto(lado * (metade + 3.6), -7);
    l.put('poste_s', luz.x, luz.z, r - lado * Math.PI / 2).firme = true;
    out.push({ id, nome, preco, entrada, vagas, predio, placa });
  }
  return out;
}
