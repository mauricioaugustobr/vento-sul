// Progress kept in the browser. One slot, plain JSON, so that it can also be exported and imported.
import type { Pedido } from '../game/compras.ts';
import type { Coisa, Colete, Gun, Own } from '../game/weapons.ts';
import { DE_CASA, conjunto, doConjunto, existe, inteiro, partes, MODELOS, type Look, type Quem } from '../game/roupas.ts';
import type { Weather } from '../world/env.ts';

/** Stable building id and one-based space. A vehicle on the road has no parking assignment. */
export interface VagaSalva { garagem: string; numero: number }
export interface SavedCar { id: string; c1: number; c2: number; kit: string; box: boolean; hp?: number; dirt?: number; vaga?: VagaSalva }
/** The car somebody travels in: `dono` is its place in the garage, or -1. */
export interface Carona extends SavedCar { hp: number; dirt: number; dono: number }
export interface Save {
  v: 1; /** who is being played */ hero: Quem; /** every garment in the wardrobe, and what each of the two is wearing */ armario: string[]; veste: Record<Quem, Look>; /** fan shirt worn as the top */ camisas: Record<Quem, string>; /** missions passed, in order */ done: string[]; /** best time and medal (3 gold, 2 silver, 1 bronze) */ best: Record<string, { t: number; medal: number }>; money: number; guns: Partial<Record<Gun, Own>>; gun: Gun; /** vests owned with what each still takes, the one being worn, and the things in the bag */ coletes: Partial<Record<Colete, number>>; colete: Colete | ''; coisas: Partial<Record<Coisa, number>>; garage: SavedCar[]; /** who bought each apartment; both heroes have the keys */ imoveis: Record<string, Quem>; pipas: number[]; /** states whose dish has been tasted */ sabores: string[]; races: Record<string, number>; flags: Record<string, number>; stats: Record<string, number>; mail: { from: string; key: string; seen: boolean }[]; x: number; y: number; z: number; yaw: number; time: number; weather: Weather; armor: number; chute: boolean; played: number;
  /** city where the game goes on, how one is arriving there (empty once arrived), and in which car */ cidade: string; chega: '' | 'estrada' | 'onibus' | 'aviao' | 'navio'; carona: Carona | null; /** cities seen, and sights stamped in the passport as city.sight */ visitadas: string[]; postais: string[]; /** paid for on the telephone and not here yet */ pedidos?: Pedido[];
}
const KEY = 'vento-sul.jogo';
export const fresh = (): Save => ({ v: 1, hero: 'teo', armario: [...DE_CASA], veste: { teo: conjunto(0, 'teo'), nando: conjunto(0, 'nando') }, done: [], best: {}, money: 350, guns: { punho: { mag: 0, ammo: 0 } }, gun: 'punho', coletes: {}, colete: '', coisas: { celular: 1, paodequeijo: 2 }, camisas: { teo: '', nando: '' }, garage: [], imoveis: {}, pipas: [], sabores: [], races: {}, flags: {}, stats: {}, mail: [], x: 185, y: 13.3, z: 354, yaw: -1.83, time: 8.5, weather: 'limpo', armor: 0, chute: false, played: 0, cidade: 'saotelmo', chega: '', carona: null, visitadas: ['saotelmo'], postais: [] });
const ok = (s: unknown): s is Save => !!s && typeof s === 'object' && (s as Save).v === 1 && Array.isArray((s as Save).done);
/** What older games stored: one lead only at first, and clothes that were bought and worn as whole sets. */
interface Antigo { looks?: Record<Quem, number>; outfit?: number; outfits?: number[] }
const whole = (t: Save & Antigo): Save => {
  const { looks, outfit, outfits, ...s } = t, roupa = (q: Quem): Look => inteiro(s.veste?.[q] ?? conjunto(looks?.[q] ?? (q === 'teo' ? outfit ?? 0 : 0), q), q), veste = { teo: roupa('teo'), nando: roupa('nando') }, tem = [...DE_CASA, ...(s.armario ?? (outfits ?? []).flatMap(doConjunto)), ...Object.values(veste).flatMap((l) => [l.blusa, l.calca, l.pe])].filter((id) => { const m = MODELOS[partes(id)[0]]; return !!m && existe(id, m.camada, m.quem ?? 'teo'); });
  const imoveis = Object.fromEntries(Object.entries(s.imoveis ?? {}).filter(([, q]) => q === 'teo' || q === 'nando'));
  const postais = [...new Set((s.postais ?? []).map((k) => (k === 'guanabela.gari' ? 'guanabela.cristo' : k)))]; /* the statue on the peak of Guanabela became Christ the Redeemer */
  return { ...fresh(), ...s, postais, imoveis, armario: [...new Set(tem)], veste, ...(s.coletes || !s.armor ? {} : { coletes: { tatico: s.armor }, colete: 'tatico' as const }) };
};
export function loadGame(): Save | null { try { const s: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return ok(s) ? whole(s) : null; } catch { return null; } }
export function storeGame(s: Save): boolean { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export function wipeGame() { try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } }
export const exportGame = (s: Save) => JSON.stringify(s);
export function importGame(t: string): Save | null { try { const s: unknown = JSON.parse(t); return ok(s) ? whole(s) : null; } catch { return null; } }
