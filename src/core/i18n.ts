// Portuguese, English and Spanish stand side by side in the source as a triple [pt, en, es]. Every other language is a dictionary in public/i18n,
// keyed by the Portuguese text; see docs/IDIOMAS.md for how to add one. Spoken lines are always in Portuguese: only subtitles and menus change.
import { arquivo } from './arquivos.ts';
export type Txt = readonly [string, string, string];
/** Languages on offer: the name each one gives itself, and its locale for numbers. */
export const LANGS = {
  pt: ['Português (Brasil)', 'pt-BR'], en: ['English', 'en-US'], es: ['Español', 'es-ES'], fr: ['Français', 'fr-FR'], it: ['Italiano', 'it-IT'], de: ['Deutsch', 'de-DE'], pl: ['Polski', 'pl-PL'], ru: ['Русский', 'ru-RU'],
  ja: ['日本語', 'ja-JP'], ko: ['한국어', 'ko-KR'], zh: ['简体中文', 'zh-CN'],
} as const satisfies Record<string, readonly [string, string]>;
export type Lang = keyof typeof LANGS;
type Dict = Record<string, string>; type Val = string | number | Txt;
let code: Lang = 'pt', cur = 0, dict: Dict | null = null; const got = new Map<Lang, Dict>();
/** Switches the language; the ones kept in files are fetched first. If the file cannot be read, nothing changes. */
export async function setLang(l: Lang): Promise<boolean> {
  let d: Dict | null = null; if (l !== 'pt' && l !== 'en' && l !== 'es') { d = got.get(l) ?? null; if (!d) try { const r = await fetch('./' + arquivo(`i18n/${l}.json`)); if (!r.ok) return false; d = (await r.json()) as Dict; got.set(l, d); } catch { return false; } }
  code = l; dict = d; cur = l === 'pt' ? 0 : l === 'es' ? 2 : 1; if (typeof document !== 'undefined') document.documentElement.lang = LANGS[l][1]; return true;
}
export const lang = () => code;
export const locale = () => LANGS[code][1];
/** The first language of the browser that the game has. */
export function firstLang(): Lang { if (typeof navigator === 'undefined') return 'pt'; for (const q of navigator.languages?.length ? navigator.languages : [navigator.language || 'en']) { const l = q.toLowerCase().split('-')[0]; if (l in LANGS) return l as Lang; if (l === 'gl') return 'pt'; if (l === 'ca' || l === 'eu') return 'es'; } return 'en'; }
/** Remembers which Portuguese text a translation came from: the visit counter needs one name for a button in all languages. */
let fonte: Map<string, string> | null = null; export const guardaFonte = () => { fonte ??= new Map(); }; export const original = (s: string): string => fonte?.get(s) ?? s;
/** Picks the current language and fills {name} placeholders. */
export function tr(t: Txt | string, v?: Record<string, Val>): string { let s = typeof t === 'string' ? t : (dict ? (dict[t[0]] ?? t[1]) : t[cur]) ?? t[0]; if (fonte && code !== 'pt' && typeof t !== 'string') fonte.set(s, t[0]); if (v) for (const k in v) { const q = v[k]; s = s.replaceAll(`{${k}}`, typeof q === 'object' ? tr(q) : String(q)); } return s; }
/** A text with its {placeholders} already filled, for whoever expects a Txt. */
export const fmt = (t: Txt, v: Record<string, Val>): Txt => { const s = tr(t, v); return [s, s, s]; };
/** What follows a position: 1st, 1º, 1er, 1位. */
export const ordinal = (n: number) => code === 'en' ? (['', 'st', 'nd', 'rd'][n] ?? 'th') : code === 'fr' ? (n === 1 ? 'er' : 'e') : code === 'ja' ? '位' : code === 'ko' ? '위' : code === 'zh' ? '名' : code === 'pt' || code === 'es' || code === 'it' ? 'º' : code === 'de' || code === 'pl' ? '.' : '';
export const num = (n: number, dec = 0) => n.toLocaleString(locale(), { minimumFractionDigits: dec, maximumFractionDigits: dec });
export const money = (n: number) => 'R$ ' + num(Math.round(n));
