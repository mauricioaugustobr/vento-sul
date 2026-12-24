// Progress kept in the browser. One slot, plain JSON, so that it can also be exported and imported.
import type { Coisa, Colete, Gun, Own } from '../game/weapons.ts';
import type { Weather } from '../world/env.ts';

export interface SavedCar { id: string; c1: number; c2: number; kit: string; box: boolean }
export interface Save {
  v: 1; /** who is being played */ hero: 'teo' | 'nando'; /** what each of the two is wearing */ looks: Record<'teo' | 'nando', number>; /** fan shirt worn instead of the jacket */ camisas: Record<'teo' | 'nando', string>; /** missions passed, in order */ done: string[]; /** best time and medal (3 gold, 2 silver, 1 bronze) */ best: Record<string, { t: number; medal: number }>; money: number; guns: Partial<Record<Gun, Own>>; gun: Gun; /** vests owned with what each still takes, the one being worn, and the things in the bag */ coletes: Partial<Record<Colete, number>>; colete: Colete | ''; coisas: Partial<Record<Coisa, number>>; outfit: number; outfits: number[]; garage: SavedCar[]; pipas: number[]; /** states whose dish has been tasted */ sabores: string[]; races: Record<string, number>; flags: Record<string, number>; stats: Record<string, number>; mail: { from: string; key: string; seen: boolean }[]; x: number; y: number; z: number; yaw: number; time: number; weather: Weather; armor: number; chute: boolean; played: number;
}
const KEY = 'vento-sul.jogo';
export const fresh = (): Save => ({ v: 1, hero: 'teo', looks: { teo: 0, nando: 0 }, done: [], best: {}, money: 350, guns: { punho: { mag: 0, ammo: 0 } }, gun: 'punho', coletes: {}, colete: '', coisas: { celular: 1, paodequeijo: 2 }, outfit: 0, camisas: { teo: '', nando: '' }, outfits: [0], garage: [], pipas: [], sabores: [], races: {}, flags: {}, stats: {}, mail: [], x: 185, y: 13.3, z: 354, yaw: -1.83, time: 8.5, weather: 'limpo', armor: 0, chute: false, played: 0 });
const ok = (s: unknown): s is Save => !!s && typeof s === 'object' && (s as Save).v === 1 && Array.isArray((s as Save).done);
/** Older games had one lead only. */
const whole = (s: Save): Save => ({ ...fresh(), ...s, looks: s.looks ?? { teo: s.outfit ?? 0, nando: 0 }, ...(s.coletes || !s.armor ? {} : { coletes: { tatico: s.armor }, colete: 'tatico' as const }) });
export function loadGame(): Save | null { try { const s: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return ok(s) ? whole(s) : null; } catch { return null; } }
export function storeGame(s: Save): boolean { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export function wipeGame() { try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } }
export const exportGame = (s: Save) => JSON.stringify(s);
export function importGame(t: string): Save | null { try { const s: unknown = JSON.parse(t); return ok(s) ? whole(s) : null; } catch { return null; } }
