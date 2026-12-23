// The arsenal: all invented models. Damage is per hit on the torso.
import type { Hold } from '../actors/motion.ts';
import type { Txt } from '../core/i18n.ts';
export type Gun = 'punho' | 'taco' | 'pistola' | 'smg' | 'escopeta' | 'fuzil' | 'sinal';
export interface GunDef { slot: number; name: Txt; hold: Hold; prop: string; dmg: number; rate: number; mag: number; reload: number; range: number; /** radians */ spread: number; kick: number; pellets: number; auto: boolean; len: number; snd: string; price: number; ammo: number; max: number }
export const GUNS: Record<Gun, GunDef> = {
  punho: { slot: 1, name: ['Punhos', 'Fists', 'Puños'], hold: '', prop: '', dmg: 13, rate: 0.42, mag: 0, reload: 0, range: 1.35, spread: 0, kick: 0, pellets: 0, auto: true, len: 0, snd: 'soco', price: 0, ammo: 0, max: 0 },
  taco: { slot: 2, name: ['Taco', 'Bat', 'Bate'], hold: 'taco', prop: 'w_taco', dmg: 34, rate: 0.66, mag: 0, reload: 0, range: 1.8, spread: 0, kick: 0, pellets: 0, auto: true, len: 0, snd: 'taco', price: 300, ammo: 0, max: 0 },
  pistola: { slot: 3, name: ['Pistola Garça', 'Garça pistol', 'Pistola Garza'], hold: 'pistola', prop: 'w_pistola', dmg: 26, rate: 0.19, mag: 14, reload: 1.35, range: 90, spread: 0.012, kick: 0.016, pellets: 1, auto: false, len: 0.2, snd: 'pistola', price: 900, ammo: 56, max: 210 },
  smg: { slot: 4, name: ['Submetralhadora Vespa', 'Vespa SMG', 'Subfusil Avispa'], hold: 'fuzil', prop: 'w_smg', dmg: 17, rate: 0.082, mag: 30, reload: 1.7, range: 75, spread: 0.024, kick: 0.011, pellets: 1, auto: true, len: 0.32, snd: 'smg', price: 2600, ammo: 120, max: 420 },
  escopeta: { slot: 5, name: ['Escopeta Trovoada', 'Thunder shotgun', 'Escopeta Tronada'], hold: 'fuzil', prop: 'w_escopeta', dmg: 12, rate: 0.82, mag: 7, reload: 2.4, range: 32, spread: 0.055, kick: 0.05, pellets: 9, auto: false, len: 0.62, snd: 'escopeta', price: 3400, ammo: 35, max: 84 },
  fuzil: { slot: 6, name: ['Fuzil Minuano', 'Minuano rifle', 'Fusil Minuano'], hold: 'fuzil', prop: 'w_fuzil', dmg: 32, rate: 0.115, mag: 30, reload: 2, range: 160, spread: 0.011, kick: 0.017, pellets: 1, auto: true, len: 0.6, snd: 'fuzil', price: 7800, ammo: 120, max: 360 },
  sinal: { slot: 7, name: ['Sinalizador', 'Flare gun', 'Pistola de bengalas'], hold: 'sinal', prop: 'w_sinal', dmg: 60, rate: 1, mag: 1, reload: 1.5, range: 120, spread: 0.01, kick: 0.04, pellets: 0, auto: false, len: 0.22, snd: 'sinal', price: 600, ammo: 8, max: 20 },
};
export const ORDER: Gun[] = ['punho', 'taco', 'pistola', 'smg', 'escopeta', 'fuzil', 'sinal'];
