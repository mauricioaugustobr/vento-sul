// The body transform uses world metres. A spatial origin, collider handles,
// scene objects and indexes in a traffic pool never enter the save slot.
import type { Auto } from '../actors/auto.ts';
import type { Carona, Save } from '../core/save.ts';
import { SPEC } from '../physics/specs.ts';
import type { Vec } from '../physics/world.ts';
import { destino } from '../world/cidades/index.ts';
import { itinerario } from '../world/rodovias.ts';
import type { Ponto } from '../world/mundo.ts';
import type { Game } from './game.ts';
import type { PontoGPS } from './viagem.ts';

/** Live state between two regions. Copy values only, so a crossing cannot
 * pin the old world, its people or its graphics resources in memory. */
export function registrarPassagem(g: Game) {
  const pessoas = [g.player.me];
  if (g.par?.p) pessoas.push(g.par.p);
  const auto = g.player.auto;
  return {
    frente: g.env.frente(g.time),
    pessoas: pessoas.map(({ id, umidade: { barra, tronco, rosto, cabelo } }) =>
      ({ id, niveis: { barra, tronco, rosto, cabelo } })),
    vidro: auto && auto.fasePalheta !== undefined
      ? { id: auto.id, placa: auto.plate, fase: auto.fasePalheta } : null,
  };
}
export type Passagem = ReturnType<typeof registrarPassagem>;

export function aplicarPassagem(g: Game, estado: Passagem) {
  g.env.continuar(estado.frente, g.time);
  for (const { id, niveis } of estado.pessoas) {
    const pessoa = g.player.me.id === id ? g.player.me : g.par?.p;
    if (pessoa?.id === id) Object.assign(pessoa.umidade, niveis);
  }
  const auto = g.player.auto, vidro = estado.vidro;
  if (vidro && auto?.id === vidro.id && auto.plate === vidro.placa) auto.fasePalheta = vidro.fase;
}

export type Bilhete = {
  de:string; para:string; modo:'aviao'|'onibus'; etapa:'saida'|'linha'|'chegada';
  m:number; v:number; ritmo:number; alvo?:Ponto;
};
export type Guia = NonNullable<PontoGPS['viagem']>;
export type NoVolante = Carona & {
  q:Vec & {w:number}; v:Vec; w:Vec; rpm:number; placa:number; roubado:boolean;
  motor:boolean; rodas:[number,boolean][]; amassados:number[][];
  marcha?:number; potencia?:number; trem?:number; flaps?:number;
};
export type Continuidade = {
  p:Vec; yaw:number; veiculo?:NoVolante; bilhete?:Bilhete;
  guia?:Omit<Guia,'rota'>&{cidades?:string[]}; cancela?:string;
};

const vetor=(p?:Vec)=> !!p&&[p.x,p.y,p.z].every(k=>Number.isFinite(k)&&Math.abs(k)<1e7);
const id=(s:string)=>typeof s==='string'&&destino(s).id===s;
const alvo=(p?:Ponto)=>p===undefined||!!p&&[p.x,p.z].every(k=>Number.isFinite(k)&&Math.abs(k)<3000);
export function validaMundo(s:Save){
  const a=s.mundo;
  if(a===undefined)return true;
  if(!a||s.percurso||s.chega||s.moradia||!vetor(a.p)||!Number.isFinite(a.yaw)||
    (a.cancela!==undefined&&(typeof a.cancela!=='string'||!/^VS-\d{3}\/(25000|75000)\/[01]$/.test(a.cancela))))return false;
  const b=a.bilhete,g=a.guia,c=a.veiculo;
  if(b!==undefined&&(!b||!!c||!id(b.de)||!id(b.para)||b.de===b.para||!['aviao','onibus'].includes(b.modo)||
    !['saida','linha','chegada'].includes(b.etapa)||![b.m,b.v,b.ritmo].every(Number.isFinite)||b.m<0||b.m>2e6||b.v<0||b.v>400||
    ![1,5,20,60].includes(b.ritmo)||!alvo(b.alvo)))return false;
  if(g!==undefined&&(!g||!id(g.id)||!alvo(g.alvo)||!['estrada','aviao','onibus','mar','pilotando'].includes(g.modo)||
    (g.cidades!==undefined&&(!Array.isArray(g.cidades)||g.cidades.at(-1)!==g.id||!itinerario(g.cidades)))))return false;
  if(c===undefined)return true;
  return !!c&&typeof c.id==='string'&&Object.hasOwn(SPEC,c.id)&&Number.isInteger(c.dono)&&
    (c.teste===undefined||c.teste===true&&c.dono===-1)&&
    (c.dono===-1||s.garage[c.dono]?.id===c.id)&&[c.hp,c.c1,c.c2,c.dirt,c.placa,c.rpm].every(Number.isFinite)&&
    typeof c.kit==='string'&&[c.motor,c.box,c.roubado].every(k=>typeof k==='boolean')&&
    vetor(c.q)&&Math.abs(Math.hypot(c.q.w,c.q.x,c.q.y,c.q.z)-1)<.01&&vetor(c.v)&&vetor(c.w)&&
    [c.marcha,c.potencia,c.trem,c.flaps].every(k=>k===undefined||Number.isFinite(k))&&
    (c.marcha===undefined||Number.isInteger(c.marcha)&&c.marcha>=0&&c.marcha<=SPEC[c.id].gears)&&
    Array.isArray(c.rodas)&&c.rodas.every(t=>Array.isArray(t)&&Number.isFinite(t[0])&&typeof t[1]==='boolean')&&
    Array.isArray(c.amassados)&&c.amassados.every(t=>Array.isArray(t)&&t.length>=4&&t.every(Number.isFinite));
}

export function propriedade(g:Game,a:Auto){
  for(const [i,veiculo] of g.dir!.owned)if(a===veiculo)return i;
  return -1;
}
export function motorista(g:Game,a:Auto):NoVolante{
  const v=a.v,b=v.b,dono=propriedade(g,a);
  const c:NoVolante={
    id:a.id,dono,c1:a.c1,c2:a.c2,kit:a.kit,box:a.box,hp:v.hp,dirt:a.dirt,
    q:{...b.q},v:{...b.v},w:{...b.w},rpm:v.rpm,motor:v.engineOn,
    placa:a.plate,roubado:a.stolen,rodas:v.wheels?.map(w=>[w.om,w.flat])??[],
    amassados:v.dents.map(d=>d.slice())
  };
  if(a.tag==='teste')c.teste=true;
  if('box' in v)c.marcha=(v as {box:{gear:number}}).box.gear;
  if('throttle' in v) {
    const t=v as unknown as {throttle:number;gearOut:number;flaps:number};
    c.potencia=t.throttle;c.trem=t.gearOut;c.flaps=t.flaps;
  }else if('rotor' in v)c.potencia=Number(v.rotor);
  else if('thr' in v)c.potencia=Number(v.thr);
  return c;
}
export function restaurarVeiculo(g:Game,c:NoVolante,p:Vec){
  for(const a of [...g.autos])if(!g.owned(a)&&Math.hypot(a.v.b.p.x-p.x,a.v.b.p.y-p.y,a.v.b.p.z-p.z)<6)g.scrap(a);
  const a=g.auto(c.id,p.x,p.y,p.z,0,{c1:c.c1,c2:c.c2,kit:c.kit,box:c.box,role:c.teste?'jogador':'parado',tag:c.teste?'teste':c.dono<0?'emprestado':'meu'});
  const v=a.v,b=v.b;
  b.b.setRotation(c.q,true);b.b.setLinvel(c.v,true);b.b.setAngvel(c.w,true);b.read();b.keep();
  if(c.dono>=0){
    const d=g.dir!;delete d.save.garage[c.dono].vaga;
    g.garage.add(a);d.owned.set(c.dono,a);
  }
  g.player.sitIn(a,0,true);
  if(g.par&&a.who.length>1)a.board(g.par.p,1);
  a.keep=true;a.plate=c.placa;a.stolen=c.roubado;a.dirt=c.dirt;
  v.hp=c.hp;v.engineOn=c.motor;v.rpm=c.rpm;v.dents=c.amassados.map(d=>d.slice());v.dentVer++;
  v.wheels?.forEach((w,i)=>{if(c.rodas[i])[w.om,w.flat]=c.rodas[i];});
  if('box' in v&&c.marcha!==undefined)Object.assign(v.box as object,{gear:c.marcha,rpm:c.rpm});
  if('throttle' in v)Object.assign(v,{throttle:c.potencia??0,gearOut:c.trem??1,flaps:c.flaps??0});
  else if('rotor' in v)v.rotor=c.potencia??0;
  else if('thr' in v)v.thr=c.potencia??0;
  a.sync(1);
  g.cam.snap(b.yaw());
  return a;
}
