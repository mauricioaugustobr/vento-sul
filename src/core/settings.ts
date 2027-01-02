// Player preferences, kept in the browser.
import { qualidadeAutomatica, type Nivel } from './qualidadeMovel.ts';
import type { Quality } from '../gfx/pipeline.ts';
import { LANGS, firstLang, type Lang } from './i18n.ts';

export type Preset = 'auto' | 'baixa' | 'media' | 'alta' | 'ultra';
export type Level = 'historia' | 'normal' | 'dificil';
export type TelaCheia = 'perguntar' | 'sim' | 'nao';
export type NivelCamera = 1 | 2 | 3;
export const ENQUADRAMENTOS: Record<NivelCamera, [string, string, string]> = {
  1: ['1 · Perto', '1 · Close', '1 · Cerca'],
  2: ['2 · Média', '2 · Medium', '2 · Media'],
  3: ['3 · Longe', '3 · Far', '3 · Lejos'],
};
export type Vista = 'livre' | 'olhos' | 'volante' | 'traseira' | 'perto' | 'longe' | 'cima' | 'mapa';
export const VISTAS: { id: Vista; name: [string, string, string] }[] = [{ id: 'livre', name: ['Livre', 'Free', 'Libre'] }, { id: 'olhos', name: ['Primeira pessoa', 'First person', 'Primera persona'] }, { id: 'volante', name: ['Ao volante', 'At the wheel', 'Al volante'] }, { id: 'traseira', name: ['Um pouco atrás', 'Just behind', 'Justo detrás'] }, { id: 'perto', name: ['Fixa, de perto', 'Fixed, close', 'Fija, de cerca'] }, { id: 'longe', name: ['Fixa, de longe', 'Fixed, far', 'Fija, de lejos'] }, { id: 'cima', name: ['Fixa, de cima', 'Fixed, from above', 'Fija, desde arriba'] }, { id: 'mapa', name: ['Mapa, visto de cima', 'Map, seen from above', 'Mapa, visto desde arriba'] }];
export interface Settings {
  lang: Lang; quality: Preset; level: Level; /** 0 none, 1 soft, 2 strong */ aimAssist: number; flightAssist: boolean; driveAssist: number; subtitles: boolean; bigText: boolean; invertY: boolean; sens: number; padSens: number; autoCam: boolean; camera: Vista; cameraPe: NivelCamera; cameraVeiculo: NivelCamera; fov: number; shake: number;
  master: number; music: number; sfx: number; voice: number; /** how lines are spoken: recorded in Brazilian Portuguese, a voice of the device, or none */ speech: 'dublagem' | 'aparelho' | 'nenhuma'; minimap: 'gira' | 'norte'; units: 'kmh' | 'mph'; hints: boolean; colour: 'padrao' | 'alto'; touch: 'auto' | 'sim' | 'nao'; fullscreen: TelaCheia; keys: Record<string, string[]>; toggleAim: boolean; toggleRun: boolean; fps: boolean;
}
export const DEFAULTS: Settings = { lang: 'pt', quality: 'auto', level: 'normal', aimAssist: 1, flightAssist: true, driveAssist: 1, subtitles: true, bigText: false, invertY: false, sens: 1, padSens: 1, autoCam: true, camera: 'livre', cameraPe: 2, cameraVeiculo: 2, fov: 62, shake: 1, master: 0.85, music: 0.6, sfx: 0.9, voice: 0.8, speech: 'dublagem', minimap: 'gira', units: 'kmh', hints: true, colour: 'padrao', touch: 'auto', fullscreen: 'perguntar', keys: {}, toggleAim: false, toggleRun: false, fps: false };
const KEY = 'vento-sul.ajustes';

export function loadSettings(): Settings {
  let s: Partial<Settings> = {};
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) s = saved;
  } catch { /* private window: defaults */ }
  if (s.quality !== 'auto' && !ORDER.includes(s.quality as Nivel)) delete s.quality;
  if (!VISTAS.some(v => v.id === s.camera)) delete s.camera;
  for (const k of ['cameraPe', 'cameraVeiculo'] as const) {
    if (s[k] !== 1 && s[k] !== 2 && s[k] !== 3) delete s[k];
  }
  if (s.lang && !(s.lang in LANGS)) delete s.lang;
  if ((s.speech as string) === 'murmurio') delete s.speech;
  if (s.fullscreen && !['perguntar', 'sim', 'nao'].includes(s.fullscreen)) delete s.fullscreen;
  return { ...DEFAULTS, lang: firstLang(), ...s, keys: { ...(s.keys ?? {}) } };
}
export function saveSettings(s: Settings) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is optional */ } }

export interface Look { q: Quality; escolhaInicial?: Preset; celular?: Nivel; lod: number; plants: number; crowd: number; cars: number; hz: number; grass: boolean; draw: number }
/** What each preset means. `auto` starts from a guess and then follows the measured frame time. */
export const PRESETS: Record<Exclude<Preset, 'auto'>, Look> = {
  baixa: { q: { scale: 0.62, shadow: 512, shq: 0, env: false, msaa: 0, npl: 1, nsl: 1, bloom: 0, sharp: false, ao: 0 }, lod: 0.55, plants: 0.55, crowd: 16, cars: 16, hz: 60, grass: true, draw: 0.7 },
  media: { q: { scale: 0.85, shadow: 1536, shq: 1, env: false, msaa: 0, npl: 3, nsl: 2, bloom: 0.045, sharp: true, ao: 0 }, lod: 0.75, plants: 0.75, crowd: 26, cars: 22, hz: 120, grass: true, draw: 0.85 },
  alta: { q: { scale: 1, shadow: 2048, shq: 2, env: true, msaa: 4, npl: 6, nsl: 4, bloom: 0.05, sharp: true, ao: 11 }, lod: 1, plants: 1, crowd: 38, cars: 30, hz: 120, grass: true, draw: 1 },
  ultra: { q: { scale: 1.5, shadow: 3072, shq: 2, env: true, msaa: 4, npl: 8, nsl: 6, bloom: 0.05, sharp: true, ao: 16 }, lod: 1.35, plants: 1.2, crowd: 48, cars: 36, hz: 120, grass: true, draw: 1.2 },
};
export const ORDER: Exclude<Preset, 'auto'>[] = ['baixa', 'media', 'alta', 'ultra'];
/** First guess from the graphics card name and the kind of device. */
export function guess(gpu: string, mobile: boolean, cores: number, ios = false, memoria?: number): Nivel {
  if (mobile) return qualidadeAutomatica(gpu, cores, ios, memoria);
  const g = gpu.toLowerCase(); if (/swiftshader|llvmpipe|software|basic render/.test(g)) return 'baixa'; if (/rtx|radeon rx [67-9]\d{3}|rx [67-9]\d{3}|arc|m[1-9] (pro|max|ultra)/.test(g)) return 'alta'; if (/gtx 1[06]|gtx 9|radeon rx|apple|radeon pro|quadro/.test(g)) return 'alta'; if (/intel|uhd|iris|vega|radeon\(tm\) graphics|hd graphics/.test(g)) return /iris|xe|arc/.test(g) ? 'media' : cores >= 8 ? 'media' : 'baixa'; return 'media';
}
