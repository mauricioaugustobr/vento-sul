// What the models tell the world about themselves: footprint, height, boxes to bump into, places for signs and lamps.
import META from './prefabs.json' with { type: 'json' };

export interface SignDef { p: number[]; n: number[]; w: number; h: number; k: string }
export interface PrefabMeta { g: string; t: number[]; w: number; d: number; h: number; col?: number[][]; /** convex bodies: the points of each, x y z */ hul?: number[][]; signs?: SignDef[]; lights?: (number | string)[][]; tl?: number[][]; wire?: number[][]; ramp?: number[] }
export const PREFABS = META as unknown as Record<string, PrefabMeta>;
