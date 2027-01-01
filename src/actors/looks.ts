// Wardrobe of the city: who lives where, what they wear and what colour their cars are.
import type { Outfit } from '../gfx/crowd.ts';
import { FROTA_COMPLETA as FROTA } from '../physics/esportivos.ts';
import { CIDADE } from '../world/map.ts';
type Rnd = () => number;
const pick = <T,>(l: readonly T[], r: Rnd): T => l[(r() * l.length) | 0];
export const SKIN = [0x4a2e1f, 0x5f3b27, 0x744a31, 0x8a5a3b, 0xa06c48, 0xb57f59, 0xc6916b, 0xd6a581, 0xe2b896, 0xe9c6a8];
const HAIR = [0x14100e, 0x1c1512, 0x261a14, 0x33231a, 0x45301f, 0x5d3f27, 0x7d5630, 0xb48a4e], GREY = [0xb9b6b0, 0xd2cfc9, 0x8f8b86, 0x6d6964];
const TOP = [0xf2efe8, 0xe6573f, 0x2f7f86, 0xf0b63c, 0x3c5a8c, 0x9b3d57, 0x58885a, 0xe8896b, 0x7a5ba0, 0x2d3340, 0xd9d4c7, 0x4fa3b8, 0xc94a3a, 0xf5d9a0, 0x89a56b, 0xdb7fa0];
const DENIM = [0x2b3e5c, 0x3b5478, 0x1f2a3a, 0x58708f, 0x3a3a3e, 0x6b6456, 0x8a7a5c, 0x25282c], DARK = [0x1f2329, 0x2a2f3a, 0x33302e, 0x3d4350, 0x4a4238, 0x26303f], SHOE = [0xf0eee9, 0x23211f, 0x5a4030, 0x8c8f94, 0xb8473a, 0x2f4a6b], BEACH = [0xe8503f, 0x2aa3a8, 0xf4c02f, 0x355fa8, 0xef7fa6, 0x4b9e54, 0x7d4fa0, 0xf08a3c], SUIT = [0x2a2f3a, 0x3a3f4a, 0x545862, 0x6e6455, 0x1f2430];
/** Random clothes that suit a character model. Slots: 10 skin, 11 hair, 12 top, 13 bottom, 14 shoes, 15 detail. */
export function outfit(id: string, r: Rnd): Outfit {
  const o: Outfit = { 10: pick(SKIN, r), 11: id === 'p_old' || (id === 'p_lady' && r() < 0.6) ? pick(GREY, r) : pick(HAIR, r), 12: pick(TOP, r), 13: pick(DENIM, r), 14: pick(SHOE, r) };
  if (id === 'p_suit') { o[12] = o[13] = pick(SUIT, r); o[14] = 0x1d1917; } else if (id === 'p_office') { o[12] = pick([0xf1efe9, 0xcfdde8, 0xe8d8cf, 0x9fb6c9], r); o[13] = pick(DARK, r); o[14] = 0x1d1917; } else if (id === 'p_beach' || id === 'p_run') { o[13] = pick(BEACH, r); if (id === 'p_run') o[12] = pick(BEACH, r); } else if (id === 'p_worker') { o[12] = pick([0xe27a2a, 0x3c5f8c, 0xd8c33a, 0x6b7a4a], r); o[13] = pick(DARK, r); o[14] = 0x3a2c22; } else if (id === 'p_dress') { o[12] = o[13] = pick(BEACH, r); } else if (id === 'p_moto') { o[12] = pick([0x2a2c30, 0xb8322a, 0x2d5c8a, 0x3a3f35, 0x8f9296], r); o[13] = pick(DARK, r); o[15] = pick([0xf0eee9, 0xc9302c, 0x202327, 0xf0b63c], r); } else if (id === 'p_crop') o[13] = pick([...DENIM, 0xf0eee9, 0x2a2a2d], r); return o;
}
type Mix = [string, number][];
const M: Record<string, Mix> = {
  praia: [['p_beach', 6], ['p_run', 2], ['p_crop', 4], ['p_tee', 2], ['p_dress', 2], ['p_florida', 2]], orla: [['p_beach', 3], ['p_run', 3], ['p_crop', 3], ['p_dress', 3], ['p_florida', 3], ['p_tee', 2], ['p_blouse', 1], ['p_shirt', 1]], centro: [['p_suit', 4], ['p_office', 4], ['p_blouse', 4], ['p_dress', 2], ['p_shirt', 3], ['p_tee', 2], ['p_lady', 1], ['p_old', 1]], velha: [['p_old', 3], ['p_lady', 3], ['p_dress', 3], ['p_shirt', 3], ['p_tee', 3], ['p_florida', 2], ['p_blouse', 2], ['p_crop', 2]], morro: [['p_tee', 4], ['p_crop', 3], ['p_worker', 2], ['p_lady', 2], ['p_shirt', 3], ['p_old', 1], ['p_blouse', 2]], porto: [['p_worker', 8], ['p_shirt', 2], ['p_tee', 2]], vila: [['p_tee', 3], ['p_shirt', 3], ['p_dress', 2], ['p_run', 2], ['p_old', 2], ['p_lady', 2], ['p_blouse', 2], ['p_crop', 2]],
};
const ZONE: Record<string, string> = { 'Orla Dourada': 'orla', 'Marina': 'orla', 'Centro Novo': 'centro', 'Cidade Velha': 'velha', 'Morro da Candeia': 'morro', 'Sopé': 'morro', 'Cais do Norte': 'porto', 'Campo dos Ventos': 'porto', 'Vila das Dunas': 'vila', 'Ilha do Forte': 'orla' };
export const zoneOf = (district: string) => CIDADE.povo?.[district] ?? ZONE[district] ?? 'vila';
export function weighted<T>(l: readonly (readonly [T, number])[], r: Rnd): T { let s = 0; for (const q of l) s += q[1]; let u = r() * s; for (const q of l) if ((u -= q[1]) <= 0) return q[0]; return l[0][0]; }
export const someone = (zone: string, r: Rnd): string => weighted(M[zone] ?? M.vila, r);

const PAINT: [number, number][] = [[0xe9e9e6, 5], [0xb9bcbf, 5], [0x25272a, 4], [0x5b5f64, 3], [0xa3271f, 2], [0x24466e, 2], [0x7a1f1a, 1], [0x3f6b57, 1], [0xc9b78f, 1], [0x4f7fa6, 1], [0xe08a2c, 0.6], [0xe3c33a, 0.5], [0x7b4a33, 0.6]], HOT: [number, number][] = [[0xd9231c, 3], [0xf2b705, 2], [0x1c1d20, 2], [0xf4f4f1, 2], [0x1668b3, 2], [0x2f8f4e, 1], [0xec5f1b, 2], [0x6a2c91, 1]], POP: [number, number][] = [[0x58b3a6, 2], [0xf0d9a0, 2], [0xe2715a, 2], [0x6fa3d0, 2], [0xf4f1e8, 2], [0xd8c03a, 1], [0x8a3140, 1]], OLD: [number, number][] = [[0xeceae4, 6], [0xc9c3b2, 2], [0xa9adb0, 2], [0xa8291f, 2.4], [0x1f3f73, 1.6], [0x5f8fb5, 1.2], [0x2f5d46, 1], [0x24262a, 1], [0xd9b23a, 0.5]];
const catalogo = new Map<string, (typeof FROTA)[number]>(FROTA.map(v => [v.id, v]));
export function paint(id: string, r: Rnd): [number, number] {
  const carro = catalogo.get(id);
  if (carro?.tipo === 'esportivo') return [weighted(HOT, r), 0x191e24];
  if (carro?.tipo === 'classico') return [weighted(POP, r), 0xf0ece0];
  if (carro?.tipo === 'van') id = 'carreto';
  else if (carro && carro.ano < 2000) return [weighted(OLD, r), 0x1c1c1e];
  if (id === 'vendaval' || id === 'relampago' || id === 'trovao' || id === 'ferrao' || id === 'duna') return [weighted(HOT, r), id === 'duna' ? 0x2a2a2a : 0x1c1c1e]; if (id === 'magrela') return [weighted(HOT, r), weighted([[0xf4f1e8, 2], [0xf2c230, 2], [0x1c1c1e, 1]], r)]; if (id === 'joaninha') return [weighted(POP, r), 0xf0ece0]; if (id === 'hum') return [weighted(OLD, r), 0x1c1c1e]; if (id === 'carreto') return [weighted([[0xeeeeea, 6], [0xc9c4b4, 1], [0x3d6a8f, 1], [0xd8a13a, 1]], r), 0x9aa0a4]; if (id === 'circular') return [weighted([[0xf0a92b, 2], [0x2f8a8c, 2], [0xd9493a, 1]], r), 0xf2efe6]; if (id === 'estradeiro') return [weighted([[0xb3322a, 2], [0x2d5b8c, 2], [0xe3b233, 1], [0xeeeeea, 2]], r), 0x8a8f94]; return [weighted(PAINT, r), 0x1c1c1e]; }
function base(zone: string, cls: string): Mix {
  if (cls === 'rod') return [['marujo', 4], ['pipoca', 3], ['hum', 1.4], ['jangada', 3], ['boiadeiro', 3], ['carreto', 2], ['estradeiro', 3], ['circular', 1], ['ferrao', 2], ['trovao', 1], ['vendaval', 0.6]];
  if (cls === 'terra' || cls === 'est') return [['boiadeiro', 4], ['jangada', 2], ['ferrao', 3], ['hum', 1.3], ['joaninha', 2], ['pipoca', 2], ['duna', zone === 'morro' ? 0.2 : 1]];
  if (zone === 'orla') return [['marujo', 3], ['jangada', 4], ['vendaval', 2], ['relampago', 0.7], ['trovao', 1.4], ['pipoca', 2], ['hum', 1.2], ['joaninha', 1.4], ['ferrao', 2], ['taxi', 2.5], ['duna', 0.7], ['magrela', 1.8], ['circular', cls === 'av' ? 1 : 0]];
  if (zone === 'porto') return [['estradeiro', 3], ['carreto', 3], ['boiadeiro', 3], ['marujo', 2], ['pipoca', 2], ['hum', 1.3], ['ferrao', 2]];
  return [['marujo', 4], ['pipoca', 4], ['hum', 2.2], ['jangada', 2.4], ['joaninha', 2], ['boiadeiro', 1.4], ['carreto', 1.4], ['ferrao', 3.4], ['taxi', zone === 'centro' ? 3 : 1.6], ['trovao', 0.7], ['magrela', cls === 'av' ? 0.9 : 1.6], ['vendaval', zone === 'centro' ? 0.8 : 0.3], ['circular', cls === 'av' ? 1.5 : 0]];
}

// A district changes the mix without turning off taxis, buses, bicycles,
// motorcycles, or the electrician's ladder car. Parked and moving cars
// draw from the same distribution, with just one random draw per model.
const locais: Record<string, Record<string, number>> = {
  orla: { esportivo: 4, suv: 2.4, sedan: 1.5, classico: 1.6, van: .35, compacto: .65 },
  centro: { esportivo: 1.8, sedan: 1.8, van: 2, compacto: 1.2 },
  velha: { classico: 4, perua: 1.6 },
  morro: { esportivo: .12, compacto: 1.9, perua: 1.4, suv: .4, van: .5 },
  porto: { esportivo: .25, van: 8, picape: 5, sedan: .5, compacto: .55 },
  rod: { esportivo: 2.4, picape: 2, suv: 1.7, sedan: 1.4, classico: .4 },
  terra: { esportivo: .05, picape: 6, suv: 3, sedan: .35, van: .3, compacto: .6 },
};
const misturas = new Map<string, Mix>(), comuns = new Set(['marujo', 'pipoca', 'jangada', 'boiadeiro', 'carreto', 'joaninha']);
export function model(zone: string, cls: string, r: Rnd): string {
  const key = zone + '/' + cls;
  let mix = misturas.get(key);
  if (!mix) {
    mix = base(zone, cls);
    const local = cls === 'rod' ? 'rod' : cls === 'terra' || cls === 'est' ? 'terra' : zone;
    const novos: Mix = FROTA.map(v => [v.id, v.peso * (locais[local]?.[v.tipo] ?? 1)]);
    const total = novos.reduce((s, [, n]) => s + n, 0);
    if (total > 0) {
      let share = 0;
      for (const q of mix) if (comuns.has(q[0])) { share += q[1] * .8; q[1] *= .2; }
      for (const [id, n] of novos) mix.push([id, share * n / total]);
    }
    misturas.set(key, mix);
  }
  return weighted(mix, r);
}
/** The power company's own car: always the popular one, always white. */
export { FIRM } from '../game/classificados.ts';
