// World metres. The gate of each town has a fixed position in the world.
// Moving the rendering origin never changes a street or a saved local position.
import { DESTINOS, type Destino } from './cidades/index.ts';
import { sigla } from './rodovias.ts';
import rampas from './acessos.json' with { type: 'json' };
import portais from './portais.json' with { type: 'json' };

export type Ponto = { x: number; z: number };
export type Portal = (typeof portais)[keyof typeof portais];
export type Regiao = {
  cidade: Destino;
  local: Portal;
  metrosAcesso: number;
  limpar?:number[];
  acesso: (Ponto & {y:number})[];
  centro: Ponto;
  origem: Ponto;
  saida: Ponto;
};
const posicoes: Record<string, [number, number]> = {
  ST:[0,0], MG:[-62792,51997], DF:[-126833,16686], SP:[-153363,73982],
  BA:[-72992,-41170], AM:[-265903,-130678], RS:[-175715,205060], CE:[-22037,-109730],
  MS:[-247391,51696], MA:[-95103,-205217], RJ:[-77912,132119], PE:[63999,-82890],
  PA:[-171353,-150506], PR:[-220418,130838], SC:[-136627,131274], GO:[-192174,2007],
  MT:[-247199,-43050], ES:[-8271,82731], RN:[-32721,-189108], PB:[47719,-162018],
  AL:[61694,1655], SE:[7198,-60923], PI:[-102009,-125245], AC:[-360520,-128850],
  AP:[-180738,-231927], RO:[-326566,-56466], RR:[-271742,-219945], TO:[-158358,-67272],
};

export const REGIOES: Regiao[] = DESTINOS.map(cidade => {
  const local = portais[cidade.id as keyof typeof portais];
  const [x, z] = posicoes[sigla(cidade)];
  const via = (rampas as Record<string, {p:number[][];metros:number;limpar?:number[]}>)[cidade.id];
  const p = via?.p ?? [[local.x,local.y,local.z],[local.x,45,local.z]];
  const fim = p[p.length-1], origem = {x:x-fim[0], z:z-fim[2]};
  const acesso = p.map(([a,y,b])=>({x:origem.x+a,y,z:origem.z+b}));
  return {cidade,local,origem,centro:{x:origem.x, z:origem.z+50},saida:{x,z},acesso,limpar:via?.limpar,metrosAcesso:via?.metros??0};
});
const porId = new Map(REGIOES.map(r=>[r.cidade.id,r]));
export function regiao(id: string) {
  const r = porId.get(id);
  if (!r) throw new RangeError('Região desconhecida');
  return r;
}

export function noMundo(id: string, p: Ponto): Ponto {
  const {origem} = regiao(id);
  return { x: origem.x+p.x, z: origem.z+p.z };
}

export function naCidade(id: string, p: Ponto): Ponto {
  const {origem} = regiao(id);
  return { x: p.x-origem.x, z:p.z-origem.z };
}

export const acesso = (id:string) => regiao(id).acesso;
export function porto(id:string):Ponto|undefined {
  const r=regiao(id), p=(r.local as {porto?:number[]|null}).porto;
  return p ? noMundo(id,{x:p[0],z:p[1]}) : undefined;
}

export function cidadeNoPonto(p: Ponto) {
  return REGIOES.find(r => Math.max(Math.abs(p.x-r.centro.x), Math.abs(p.z-r.centro.z)) <= r.local.tamanho/2);
}

export const EXTENSAO = {
  x0: Math.min(...REGIOES.map(r=>r.centro.x))-24_000,
  x1: Math.max(...REGIOES.map(r=>r.centro.x))+24_000,
  z0: Math.min(...REGIOES.map(r=>r.centro.z))-24_000,
  z1: Math.max(...REGIOES.map(r=>r.centro.z))+24_000,
};
