// Progress kept in the browser. One slot, plain JSON, so that it can also be exported and imported.
import { validaMundo, type Continuidade } from '../game/continuidade.ts';
import { validaViagem, type ViagemSalva } from '../game/percurso.ts';
import type { Tag } from '../game/pedagio.ts';
import type { Pedido } from '../game/compras.ts';
import { COLETES, GUNS, MUNI, PINTURAS, type Coisa, type Colete, type Gun, type Own } from '../game/weapons.ts';
import { DE_CASA, conjunto, doConjunto, existe, inteiro, partes, MODELOS, type Look, type Quem } from '../game/roupas.ts';
import { SPEC } from '../physics/specs.ts';
import { CAST } from '../story/cast.ts';
import { destino } from '../world/cidades/index.ts';
import type { Weather } from '../world/env.ts';

/** Stable building id and one-based space. A vehicle on the road has no parking assignment. */
export interface VagaSalva { garagem: string; numero: number }
export interface SavedCar { id: string; c1: number; c2: number; kit: string; box: boolean; hp?: number; dirt?: number; vaga?: VagaSalva; vaiParar?: Tag }
/** The car somebody travels in: `dono` is its place in the garage, or -1. */
export interface Carona extends SavedCar { hp: number; dirt: number; dono: number; vel?:number; teste?:true }
export interface Save {
  /** Dias de jogo completos, inclusive viagens e pernoites. */
  dia?: number;
  percurso?: ViagemSalva;
  mundo?: Continuidade;
  destinoGPS?: {x:number;z:number};
  /** Interior to stream before restoring a saved position. */ moradia?: string;
  /** Séries completas e aparência são individuais. A carteira continua compartilhada. */
  uniformes?: Partial<Record<Quem, number>>;
  treinos?: Partial<Record<Quem, number>>;
  cortes?: Partial<Record<Quem, number>>;
  esmalte?: number;
  v: 1; /** who is being played */ hero: Quem; /** every garment in the wardrobe, and what each of the two is wearing */ armario: string[]; veste: Record<Quem, Look>; /** fan shirt worn as the top */ camisas: Record<Quem, string>; /** missions passed, in order */ done: string[]; /** best time and medal (3 gold, 2 silver, 1 bronze) */ best: Record<string, { t: number; medal: number }>; money: number; guns: Partial<Record<Gun, Own>>; gun: Gun; /** vests owned with what each still takes, the one being worn, and the things in the bag */ coletes: Partial<Record<Colete, number>>; colete: Colete | ''; coisas: Partial<Record<Coisa, number>>; garage: SavedCar[]; /** who bought each apartment; both heroes have the keys */ imoveis: Record<string, Quem>; pipas: number[]; /** states whose dish has been tasted */ sabores: string[]; races: Record<string, number>; flags: Record<string, number>; stats: Record<string, number>; mail: { from: string; key: string; seen: boolean }[]; x: number; y: number; z: number; yaw: number; time: number; weather: Weather; armor: number; chute: boolean; played: number;
  /** city where the game goes on, how one is arriving there (empty once arrived), and in which car */ cidade: string; chega: '' | 'estrada' | 'onibus' | 'aviao' | 'navio'; carona: Carona | null; /** cities seen, and sights stamped in the passport as city.sight */ visitadas: string[]; postais: string[]; /** paid for on the telephone and not here yet */ pedidos?: Pedido[];
}
const KEY = 'vento-sul.jogo';
export const SAVE_ERROR = ['Não foi possível salvar. Baixe o arquivo em Jogo salvo.', 'Could not save. Download the file under Saved game.', 'No se pudo guardar. Descarga el archivo en Partida guardada.'] as const;
export const fresh = (): Save => ({ v: 1, hero: 'teo', armario: [...DE_CASA], veste: { teo: conjunto(0, 'teo'), nando: conjunto(0, 'nando') }, done: [], best: {}, money: 350, guns: { punho: { mag: 0, ammo: 0 } }, gun: 'punho', coletes: {}, colete: '', coisas: { celular: 1, paodequeijo: 2 }, camisas: { teo: '', nando: '' }, garage: [], imoveis: {}, pipas: [], sabores: [], races: {}, flags: {}, stats: {}, mail: [], x: 185, y: 13.3, z: 354, yaw: -1.83, time: 8.5, dia: 0, weather: 'limpo', armor: 0, chute: false, played: 0, cidade: 'saotelmo', chega: '', carona: null, visitadas: ['saotelmo'], postais: [] });
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((a) => typeof a === 'string');
const numbers = (v: unknown) => record(v) && Object.values(v).every(Number.isFinite);
const car = (v: unknown): v is SavedCar => record(v) && typeof v.id === 'string' && Object.hasOwn(SPEC, v.id)
  && Number.isFinite(v.c1) && Number.isFinite(v.c2) && typeof v.kit === 'string' && typeof v.box === 'boolean'
  && (v.hp === undefined || Number.isFinite(v.hp)) && (v.dirt === undefined || Number.isFinite(v.dirt))
  && (v.vaiParar === undefined || (record(v.vaiParar) && SPEC[v.id]?.kind === 'carro'
    && [v.vaiParar.vence, v.vaiParar.uso, v.vaiParar.passagens].every(k=>typeof k==='number'&&Number.isSafeInteger(k)&&k>=0)))
  && (v.vaga === undefined || (record(v.vaga) && typeof v.vaga.garagem === 'string' && Number.isInteger(v.vaga.numero)));

/** Validate before replacing the only save slot. Fields added since the first version may be absent. */
function ok(raw: unknown): raw is Save {
  if (!record(raw) || raw.v !== 1 || !strings(raw.done) || typeof raw.chute !== 'boolean'
    || !['money', 'x', 'y', 'z', 'yaw', 'time', 'armor', 'played'].every((k) => Number.isFinite(raw[k]))
    || !record(raw.guns) || typeof raw.gun !== 'string' || !record(raw.best) || !Array.isArray(raw.garage)
    || !Array.isArray(raw.mail) || !numbers(raw.flags) || !numbers(raw.stats) || !numbers(raw.races)
    || !strings(raw.sabores) || !Array.isArray(raw.pipas) || !raw.pipas.every(Number.isInteger)) return false;
  const s = { ...fresh(), ...raw } as Save;
  if (!['teo', 'nando'].includes(s.hero) || !strings(s.armario) || !record(s.camisas) || !record(s.veste)
    || typeof s.camisas.teo !== 'string' || typeof s.camisas.nando !== 'string'
    || !record(s.veste.teo) || !record(s.veste.nando) || !record(s.imoveis)
    || !['limpo', 'nublado', 'neblina', 'chuva', 'temporal'].includes(s.weather)
    || destino(s.cidade).id !== s.cidade || !['', 'estrada', 'onibus', 'aviao', 'navio'].includes(s.chega)
    || !strings(s.visitadas) || !strings(s.postais) || !s.garage.every(car)) return false;
  const individuais = (perfil: unknown, max: number) => perfil === undefined || (record(perfil)
    && Object.entries(perfil).every(([q, n]) => (q === 'teo' || q === 'nando') && typeof n === 'number'
      && Number.isSafeInteger(n) && n >= 0 && n <= max));
  if (s.dia !== undefined && (!Number.isSafeInteger(s.dia) || s.dia<0)) return false;
  if (!individuais(s.uniformes, 1) || !individuais(s.treinos, Number.MAX_SAFE_INTEGER) || !individuais(s.cortes, 3)
    || (s.esmalte !== undefined && (!Number.isInteger(s.esmalte) || s.esmalte < 0 || s.esmalte > 6))
    || (s.moradia !== undefined && typeof s.moradia !== 'string')) return false;
  if (!validaMundo(s) || !validaViagem(s)) return false;
  if (s.destinoGPS !== undefined && (!s.chega || !s.destinoGPS ||
      ![s.destinoGPS.x,s.destinoGPS.z].every(x=>Number.isFinite(x)&&Math.abs(x)<=2400))) return false;
  const c = s.carona;
  if (c !== null && !(car(c) && (c.vel===undefined||Number.isFinite(c.vel)) && Number.isFinite(c.hp) && Number.isFinite(c.dirt) && Number.isInteger(c.dono)
    && (c.teste === undefined || c.teste === true && c.dono === -1)
    && (c.dono === -1 || s.garage[c.dono]?.id === c.id))) return false;
  if (!numbers(s.coletes) || !numbers(s.coisas) || (s.colete !== '' && !Object.hasOwn(COLETES, s.colete))
    || !Object.hasOwn(GUNS, s.gun) || !Object.values(s.guns).every((o) => record(o) && Number.isFinite(o.mag) && Number.isFinite(o.ammo)
      && (o.tipo === undefined || Object.hasOwn(MUNI, o.tipo)) && (o.extra === undefined || numbers(o.extra))
      && (o.tinta === undefined || (Number.isInteger(o.tinta) && !!PINTURAS[o.tinta])))) return false;
  return Object.values(s.best).every((b) => record(b) && Number.isFinite(b.t) && [1, 2, 3].includes(b.medal))
    && s.mail.every((m) => record(m) && typeof m.key === 'string' && typeof m.seen === 'boolean' && typeof m.from === 'string' && Object.hasOwn(CAST, m.from))
    && (s.pedidos === undefined || (Array.isArray(s.pedidos) && s.pedidos.every((p) => record(p)
      && ['liso', 'xepee'].includes(p.loja) && Number.isInteger(p.n) && Number.isFinite(p.t) && [0, 1, 2].includes(p.st)
      && strings(p.itens) && p.itens.every((i) => i.includes(':')))));
}
/** What older games stored: one lead only at first, and clothes that were bought and worn as whole sets. */
interface Antigo { looks?: Record<Quem, number>; outfit?: number; outfits?: number[] }
const whole = (t: Save & Antigo): Save => {
  const { looks, outfit, outfits, ...s } = t, roupa = (q: Quem): Look => inteiro(s.veste?.[q] ?? conjunto(looks?.[q] ?? (q === 'teo' ? outfit ?? 0 : 0), q), q), veste = { teo: roupa('teo'), nando: roupa('nando') }, tem = [...DE_CASA, ...(s.armario ?? (outfits ?? []).flatMap(doConjunto)), ...Object.values(veste).flatMap((l) => [l.blusa, l.calca, l.pe])].filter((id) => { const m = MODELOS[partes(id)[0]]; return !!m && existe(id, m.camada, m.quem ?? 'teo'); });
  const imoveis = Object.fromEntries(Object.entries(s.imoveis ?? {}).filter(([, q]) => q === 'teo' || q === 'nando'));
  const postais = [...new Set((s.postais ?? []).map((k) => (k === 'guanabela.gari' ? 'guanabela.cristo' : k)))]; /* the statue on the peak of Guanabela became Christ the Redeemer */
  return { ...fresh(), ...s, postais, imoveis, armario: [...new Set(tem)], veste, ...(s.coletes || !s.armor ? {} : { coletes: { tatico: s.armor }, colete: 'tatico' as const }) };
};
export function loadGame(): Save | null { try { return importGame(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } }
export function storeGame(s: Save): boolean { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export function wipeGame() { try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } }
export const exportGame = (s: Save) => JSON.stringify(s);
export function importGame(t: string): Save | null { try { const s: unknown = JSON.parse(t); return ok(s) ? whole(s) : null; } catch { return null; } }
