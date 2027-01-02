// Asset loading with progress. Paths are relative so that the game also works from a sub-folder (GitHub Pages) or offline.
import { parseGLB, type Geo, type Malha } from '../gfx/glb.ts';
import { ROSTOS } from '../gfx/inteiros.ts';
import { arquivo } from './arquivos.ts';
import { cenarioCompleto, type Nivel } from './qualidadeMovel.ts';
import { APARELHO } from './aparelho.ts';
import { FROTA_COMPLETA as FROTA } from '../physics/esportivos.ts';
import { loadMoves } from '../actors/clips.ts';
import PREFABS from '../world/prefabs.json' with { type: 'json' };

export const BASE = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
export const url = (p: string) => BASE + arquivo('assets/' + p);
const FIXOS = ['marujo', 'pipoca', 'hum', 'jangada', 'boiadeiro', 'vendaval', 'relampago', 'trovao', 'joaninha', 'carreto', 'circular', 'estradeiro', 'apressado', 'duna', 'ferrao', 'magrela', 'arraia', 'espuma', 'traineira', 'andorinha', 'carcara', 'tuiuiu', 'beijaflor'];
/** Complete catalog for tools and tests. In play only the original set loads in full at startup. */
export const CARS = [...FIXOS, ...FROTA.map(v => v.id)];
/** The clothes of the two heroes are not here: they are fetched one by one when somebody wears them (src/gfx/guarda.ts). */
export const PEOPLE = ['teo', 'nando', 'cavalo', 'caramelo', 'binho', 'zefa', 'kenji', 'iara', 'valadares', 'brito', 'cop_m', 'cop_f', 'guard', 'p_beach', 'p_blouse', 'p_crop', 'p_dress', 'p_eletrica', 'p_entrega', 'p_florida', 'p_lady', 'p_moto', 'p_office', 'p_old', 'p_run', 'p_shirt', 'p_suit', 'p_tee', 'p_worker', 'dico', 'prefeito'];
/** Groups named x_<city> belong to that city alone. */
export const grupos = (id: string, dispensa: string[] = [], traz: string[] = []) => [...new Set(Object.values(PREFABS as Record<string, { g: string }>).map((m) => m.g))].filter((g) => (g.startsWith('x_') ? g === 'x_' + id || traz.includes(g) : !dispensa.includes(g)));
export interface Assets { world: Map<string, Geo>; cars: Map<string, Geo>; people: Map<string, Geo> }
/** Everything is in the graphics card: the packed bytes can go, names and notes stay. */
export function solta(a: Assets) { for (const m of [a.world, a.cars, a.people]) for (const g of m.values()) (g as Partial<Malha>).fim?.(); a.world.clear(); a.people.clear(); }
// Only the next town's exclusive models are kept, still compressed. The
// active city, its physics and its GPU resources remain untouched in transit.
const reserva=new Map<string,Promise<ArrayBuffer|null>>();
let pedido:AbortController|undefined;
export function modeloCenario(grupo: string, nivel: Nivel = 'baixa') {
  const leve = APARELHO.movel && !cenarioCompleto(grupo, nivel);
  return (leve ? 'm/' : '') + 'b/' + grupo + '.glb';
}
export function antecipar(grupos:string[], nivel?: Nivel){
  pedido?.abort();
  reserva.clear();
  const {signal}=pedido=new AbortController();
  for(const grupo of grupos.filter(g=>g.startsWith('x_'))){
    const path=modeloCenario(grupo, nivel);
    reserva.set(path,fetch(url(path),{signal}).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));
  }
}

export class Loader {
  private readonly elencoCompleto: boolean;
  private readonly nivel: Nivel;
  constructor(elencoCompleto = true, nivel: Nivel = 'baixa') {
    this.elencoCompleto = elencoCompleto && !APARELHO.fraco;
    this.nivel = nivel;
  }
  /** The two protagonists have no light file. Even in recovery, keep their rig and drop the finest mesh at upload. */
  modeloPessoa(id: string) {
    const inteiro = !APARELHO.movel || id === 'teo' || id === 'nando' || (this.elencoCompleto && ROSTOS.has(id + '/body.0'));
    return (inteiro ? 'p/' : 'm/p/') + id + '.glb';
  }
  modeloVeiculo(id: string) {
    const rodas = id === 'wheels' && this.nivel !== 'baixa';
    return (APARELHO.movel && !rodas ? 'm/' : '') + 'v/' + id + '.glb';
  }
  /** A full cast download only helps if the mobile vertex budget also keeps the close-up mesh. */
  simplifica(g: Geo, key: string, teto: number) {
    return g.nv > teto && !(this.elencoCompleto && ROSTOS.has(key));
  }
  done = 0; total = 0; onProgress: (f: number) => void = () => {};
  async track<T>(p: Promise<T>): Promise<T> { this.total++; const r = await p; this.done++; this.onProgress(this.done / this.total); return r; }
  private livres = APARELHO.movel ? 6 : 64; private fila: (() => void)[] = [];
  /** A phone fetches a few files at a time. */
  private async glb(path: string): Promise<Geo[]> { if (this.livres > 0) this.livres--; else await new Promise<void>((r) => this.fila.push(r)); try {
      const pronto=reserva.get(path);
      if(pronto){
        reserva.delete(path);
        const bytes=await pronto;
        if(bytes)return await parseGLB(bytes,false);
      }
      const r = await fetch(url(path)); if (!r.ok) throw new Error(`${path}: ${r.status}`); return await parseGLB(await r.arrayBuffer(), path === 'frota.glb'); } finally { const f = this.fila.shift(); if (f) f(); else this.livres++; } }
  async all(groups: string[]): Promise<Assets> {
    const world = new Map<string, Geo>(), cars = new Map<string, Geo>(), people = new Map<string, Geo>(); const J: Promise<void>[] = [];
    for (const g of groups) J.push(this.track(this.glb(modeloCenario(g, this.nivel))).then((l) => {
      for (const q of l) world.set(`${q.name}.${q.lod}`, q);
    }));
    for (const v of [...FIXOS, 'wheels']) J.push(this.track(this.glb(this.modeloVeiculo(v))).then((l) => {
      for (const q of l) cars.set(v === 'wheels' ? `w_${q.name}.${q.lod}` : `${v}/${q.name}.${q.lod}`, q);
    }));
    for (const v of PEOPLE) {
      if (v === 'prefeito' && !groups.includes('x_prefeitura')) continue;
      J.push(this.track(this.glb(this.modeloPessoa(v))).then((l) => { for (const q of l) people.set(`${v}/${q.name}.${q.lod}`, q); }));
    }
    J.push(this.track(this.glb('frota.glb')).then(l => { for (const q of l) cars.set(`${q.name}.${q.lod}`, q); }));
    J.push(this.track(loadMoves())); await Promise.all(J); return { world, cars, people };
  }
}
