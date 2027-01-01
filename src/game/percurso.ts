import { clamp, lerp, smooth } from '../core/math.ts';
import type { Carona, Save } from '../core/save.ts';
import { MODEL, SPEC } from '../physics/specs.ts';
import type { Atmosfera } from '../world/atmosfera.ts';
import { destino, type Modo } from '../world/cidades/index.ts';
import { Leito } from '../world/leito.ts';
import { caminho, itinerario, localNaRota, TRECHO, vizinhas } from '../world/rodovias.ts';
import { boleto, cobrar, pagarBoleto, pracas } from './pedagio.ts';

export type Transporte = Exclude<Modo,'navio'>;
export type ViagemSalva = {
  de:string; para:string; modo:Transporte;
  /** Metres covered on the route, speed in m/s, lateral position and speed. */
  m:number; v:number; x:number; vx:number;
  segundos:number; proxima:number; piloto:boolean; ritmo:number; camera:number;
  carro:Carona|null;
  itinerario?: string[];
  livre?: boolean;
  alvo?: {x:number;z:number};
};
export const RITMOS=[1,4,20,60,180];
export type Comando = { gas:number; lado:number; freio:boolean };
export const NEUTRO:Comando={gas:0,lado:0,freio:false};
export type VeiculoVia={ chave:string; modelo:string; m:number; lateral:number; v:number; cor:number };
export const ESQUERDA=3.5, DIREITA=7.5;
export type ClimaVia={ ar:Atmosfera; wet:number };

export function viagemInicial(de:string,para:string,modo:Transporte,carro:Carona|null,vel=0):ViagemSalva{
  return {de,para,modo,carro,
    m:0,v:Math.max(0,vel),x:modo==='aviao'?0:DIREITA,vx:0,
    segundos:0,proxima:0,piloto:modo!=='estrada',ritmo:1,camera:0};
}

/** This part of the save is optional. A route can only be resumed from the
 * town of departure, with the original tag and the original garage slot. */
export function validaViagem(s:Save) {
  const p=s.percurso;
  if(p===undefined)return true;
  if(!p || (p.de!==s.cidade && (!Array.isArray(p.itinerario)||p.itinerario[1]!==s.cidade)) || s.chega!=='' || p.de===p.para || destino(p.para).id!==p.para ||
      !['estrada','onibus','aviao'].includes(p.modo)|| !destino(p.de).modos.includes(p.modo)||
      !destino(p.para).modos.includes(p.modo) || typeof p.piloto!=='boolean')return false;
  if(![p.m,p.v,p.x,p.vx,p.segundos,p.proxima,p.camera,p.ritmo].every(Number.isFinite))return false;
  const r=p.itinerario===undefined?caminho(p.de,p.para):itinerario(p.itinerario), c=p.carro;
  if(!r||r.cidades[0].id!==p.de||r.cidades.at(-1)!.id!==p.para||(p.itinerario&&p.modo!=='estrada'))return false;
  if(p.livre!==undefined&&(typeof p.livre!=='boolean'||p.modo!=='estrada'))return false;
  if(p.alvo!==undefined&&(!p.alvo||![p.alvo.x,p.alvo.z].every(x=>Number.isFinite(x)&&Math.abs(x)<=2400)))return false;
  if(p.m<0||p.m>r.metros||p.segundos<0||Math.abs(p.v)>335||Math.abs(p.x)>18||Math.abs(p.vx)>45||
     !Number.isInteger(p.camera)||p.camera<0||p.camera>3||!RITMOS.includes(p.ritmo)||
     !Number.isInteger(p.proxima)||p.proxima<0||p.proxima>2*r.trechos.length)return false;
  if(p.modo!=='estrada')return c===null && p.piloto;
  if(!c || !Object.hasOwn(SPEC,c.id) || !['carro','moto'].includes(SPEC[c.id].kind) ||
    ![c.hp,c.dirt,c.dono,c.c1,c.c2].every(Number.isFinite) || typeof c.box!=='boolean'||typeof c.kit!=='string'||
    !Number.isInteger(c.dono)||!(c.dono===-1||s.garage[c.dono]?.id===c.id))return false;
  return pracas(r).every((q,i)=>i<p.proxima?q.metros<=p.m+60:q.metros>=p.m);
}

const tipos=['hum','marujo','boiadeiro','pipoca','jangada','apressado','estradeiro'];
const cores=[0xe4e2d5,0x42728e,0xcb5539,0xd2c6a7,0x9bb0ae,0xb53432,0x42384d,0x1f5760];
const faixas=[
  {x:DIREITA,v:22.5,d:394,start:208},{x:ESQUERDA,v:34,d:665,start:402},
  {x:-ESQUERDA,v:-32,d:508,start:254},{x:-DIREITA,v:-23,d:355,start:57},
];
function carroFaixa(i:number,indice:number,tempo:number,semente:number):VeiculoVia{
  const f=faixas[i];
  const n=Math.abs(Math.imul(indice+semente,3571)+i*773);
  return {chave:i+'/'+indice,modelo:tipos[n%(i%3?5:tipos.length)],cor:cores[n%cores.length],
    m:f.start+indice*f.d+f.v*tempo,lateral:f.x,v:f.v};
}

// Traffic moves independently, including while the player waits at a plaza.
// There is no accumulated physics error when a car is outside the view.
export function trafego(p:ViagemSalva,alcance=450):VeiculoVia[]{
  if(p.modo==='aviao')return [];
  const lista:VeiculoVia[]=[],seed=p.de.charCodeAt(0)+p.para.length;
  for(const [i,f] of faixas.entries()){
    const a=Math.ceil((p.m-alcance-f.start-f.v*p.segundos)/f.d);
    const b=Math.floor((p.m+alcance-f.start-f.v*p.segundos)/f.d);
    for(let j=a;j<=b;j++){
      const outro=carroFaixa(i,j,p.segundos,seed);
      // Reserve space behind a stopped car. It visibly queues and never
      // materialises on top of a player who is reading a bill.
      if(f.v>0 && Math.abs(p.x-f.x)<2.1&&outro.m<p.m&&outro.m>p.m-13)
        outro.m=p.m-13;
      lista.push(outro);
    }
  }
  return lista;
}

/** Height above the runway. All flight phases use the distance actually
 * flown. Rotate and flare progressively instead of lifting the whole plane
 * at a fixed time, even on the shortest route. */
export function altitude(m:number,total:number){
  const d=Math.max(0,Math.min(m-935,total-1040-m));
  const teto=Math.min(8100,total*.036);
  const r=Math.min(1,d/(teto*10)),k=1-Math.pow(1-r,1.42);
  return teto*k*smooth(0,910,d);
}
export function faseAerea(m:number,total:number){
  if(m<170)return 'taxi';
  if(m<1150)return 'decolagem';
  if(m>total-165)return 'taxi';
  if(m>total-1350)return 'pouso';
  const altura=altitude(m,total);
  return altura>=Math.min(8100,total*.036)-1?'cruzeiro':m<total/2?'subida':'descida';
}

export class Percurso {
  s:Save;
  p:ViagemSalva;
  rota;
  estrada:Leito;
  pedagios;
  readonly modelo:string;
  readonly metade:number;
  /** Short-lived values never affect whether the player owes a toll. */
  freando=false; tocou=0; curva=0; passou=0; cobrou=0; lateral=0; aceleracao=0;
  private colisao=0;
  constructor(s:Save) {
    this.s=s;
    this.p=s.percurso!;
    const p=this.p;
    this.rota=p.itinerario?itinerario(p.itinerario)!:caminho(p.de,p.para);
    this.estrada=new Leito(this.rota);
    this.pedagios=p.modo==='aviao'?[]:pracas(this.rota);
    this.modelo=p.carro?.id??(p.modo==='aviao'?'tuiuiu':'circular');
    this.metade=MODEL[this.modelo].L/2;
  }
  get fim(){return this.p.m>=this.rota.metros;}
  get falta(){return this.rota.metros-this.p.m;}
  get aqui(){return localNaRota(this.rota,this.p.m);}
  get dono(){return this.p.carro?.dono??-1;}
  get tag(){return boleto(this.s.garage[this.dono],this.s.dia??0);}
  get praca(){return this.pedagios[this.p.proxima];}
  get distancia(){return this.praca ? this.praca.metros-this.p.m-this.metade-1.9 : Infinity;}
  get liberada(){return this.p.modo!=='estrada'||this.tag.ativa;}
  /** Once past the cones, a midnight expiry or a bill paid on the spot
   * changes authorisation only. The vehicle must remain in its channel
   * until the rear bumper clears the island, including after a reload. */
  get entreCancelas(){
    const anterior=this.pedagios[this.p.proxima-1];
    return this.distancia<53||!!anterior&&this.p.m-anterior.metros<24+this.metade;
  }
  get faixaPedagio(){
    const esquerda=this.entreCancelas?this.p.x<(ESQUERDA+DIREITA)/2:this.liberada;
    return esquerda?ESQUERDA:DIREITA;
  }
  get guiche(){return !this.liberada && this.distancia<=12 && Math.abs(this.p.v)<.45;}
  get altura(){return this.p.modo==='aviao'?altitude(this.p.m,this.rota.metros):0;}
  get fase(){return faseAerea(this.p.m,this.rota.metros);}
  get kmh(){return Math.round(Math.abs(this.p.v)*3.6);}
  get via(){return this.aqui.t.via;}
  get opcoes(){
    const {t}=this.aqui;
    return vizinhas(t.para.id).filter(q=>q.para.id!==t.de.id);
  }
  get bifurcacao(){
    return this.p.modo==='estrada'&&TRECHO-this.aqui.noTrecho<=4200&&!this.fim;
  }
  /** Route from the current metre, including the unfinished leg. A U-turn
   * starts on the opposite carriageway at the exact same kilometre post. */
  plano(id:string, sentido?:'ida'|'volta') {
    if(this.p.modo!=='estrada'||this.fim||destino(id).id!==id)return;
    const {t,noTrecho:m}=this.aqui;
    const frente=caminho(t.para.id,id), tras=caminho(t.de.id,id);
    const volta=sentido?sentido==='volta':m+tras.metros<TRECHO-m+frente.metros;
    const trecho=volta?tras:frente;
    const ids=[volta?t.para.id:t.de.id,...trecho.cidades.map(q=>q.id)];
    const rota=itinerario(ids);
    if(!rota)return;
    const metros=volta?TRECHO-m:m;
    return {rota,volta,metros,falta:rota.metros-metros};
  }

  /** The new itinerary starts with the link under the wheels. Keep the
   * last reachable town in the save even if we turn before the first exit. */
  redirecionar(id:string,alvo?:{x:number;z:number},sentido?:'ida'|'volta') {
    const r=this.plano(id,sentido);
    if(!r || r.volta&&this.entreCancelas)return false;
    const {p,s}=this;
    const {t,trecho}=this.aqui;
    const pagas=p.proxima-trecho*2;
    if(trecho)s.cidade=t.de.id;
    this.rota=r.rota;
    this.estrada=new Leito(r.rota);
    this.pedagios=pracas(r.rota);
    p.itinerario=r.rota.cidades.map(c=>c.id);
    p.de=p.itinerario[0];p.para=id;p.m=r.metros;p.alvo=alvo;
    p.livre=!!p.livre&&sentido==='ida'&&id!==t.para.id;
    if(r.volta){
      // Plazas on the other side collect their own fare. Do not count a
      // booth that is already behind the car or erase any pending bills.
      p.proxima=this.pedagios.filter(q=>q.metros<p.m).length;
      p.v=Math.min(7,Math.abs(p.v));p.vx=0;p.x=ESQUERDA;
      p.ritmo=1;this.curva=this.lateral=this.aceleracao=0;
    }else p.proxima=pagas;
    return true;
  }
  alternarPiloto(){
    if(this.p.modo!=='estrada')return;
    this.p.piloto=!this.p.piloto;
    if(!this.p.piloto)this.p.ritmo=1;
  }
  ritmo(r:number){
    if(!RITMOS.includes(r))return;
    this.p.ritmo=r;
    if(r!==1)this.p.piloto=true;
  }
  boleto(){return pagarBoleto(this.s,this.dono,this.s.dia??0);}
  pagar(){
    if(!this.guiche)return false;
    return this.passar(false);
  }
  private passar(automatico:boolean) {
    const praca=this.praca;
    if(!praca)return false;
    if(this.p.modo==='estrada'){
      if(!cobrar(this.s,this.dono,praca,automatico,this.s.dia??0))return false;
      this.cobrou=praca.valor;
    }
    this.passou=3;
    this.p.proxima++;
    return true;
  }
  private choque(forca:number) {
    const c=this.p.carro;
    if(!c||this.colisao>0)return;
    this.tocou=.55;this.colisao=1.1;
    c.hp=Math.max(60,c.hp-Math.min(220,forca*6)/SPEC[c.id].tough);
  }
  private voo(dt:number,clima:ClimaVia){
    const {p}=this, falta=this.falta, ar=clima.ar;
    // Ground roll, rotation, climb, cruise, approach, braking, then taxi.
    const alvo=p.m<170?9:falta<185?Math.min(8,Math.sqrt(falta*3)+1):
      falta<1060?Math.min(71,Math.sqrt(2*2.82*(falta-185)+64)):
      Math.min(201+ar.velocidade*.48,73+Math.max(0,p.m-931)*.0061,71+(falta-1060)*.005);
    const a=clamp((alvo-p.v)*1.3,-(falta<1120?3.6:1.5),p.m<170?1.15:p.m<1100?3.34*ar.densidade/1.2:1.65);
    this.aceleracao=a;
    p.v=Math.max(.5,p.v+a*dt);
    p.m=Math.min(this.rota.metros,p.m+p.v*dt);
    if(this.fim)p.v=0;
  }
  private rodar(dt:number,c:Comando,clima:ClimaVia) {
    const {p}=this,v=p.v, spec=SPEC[this.modelo], bus=p.modo==='onibus', ar=clima.ar;
    const atual=this.estrada.ponto(p.m), dist=this.distancia, livre=this.liberada;
    this.curva=this.estrada.curva(p.m);
    const vento=(Math.sin(atual.yaw)*ar.dx-Math.cos(atual.yaw)*ar.dz)*ar.velocidade;
    const lateral=(Math.cos(atual.yaw)*ar.dx+Math.sin(atual.yaw)*ar.dz)*ar.velocidade;
    const grip=ar.aderencia*(1-clima.wet*.22)*(p.x>9.6?.62:1);
    const mu=clamp(spec.mu*grip,.45,1.4);
    let faixa=DIREITA, alvo=bus?24.5:Math.min(30.2,spec.top/4.12);
    const seed=p.de.charCodeAt(0)+p.para.length;
    const frente=(i:number)=>{
      const f=faixas[i], n=Math.ceil((p.m-f.start-f.v*p.segundos)/f.d);
      return carroFaixa(i,n,p.segundos,seed);
    };
    const a=frente(0), b=frente(1), deseja=a.m-p.m<(bus?112:96)&&a.v<alvo;
    if(deseja||a.m-p.m>faixas[0].d-40){
      if(b.m-p.m>32&&b.m-p.m<faixas[1].d-52)faixa=ESQUERDA;
      else if(deseja)alvo=Math.min(alvo,a.v+clamp((a.m-p.m-32)*.18,-8,5));
    }
    if(dist<340||this.entreCancelas)faixa=this.faixaPedagio;
    if(dist<340){
      if(!livre)alvo=Math.min(alvo,Math.sqrt(Math.max(0,dist)*5.8));
      else alvo=Math.min(alvo,14+Math.max(0,dist-46)*.085);
    } else if(bus && p.m%TRECHO<145)alvo=12;
    // Approach the terminal or the incoming road at a safe speed.
    alvo=Math.min(alvo,Math.sqrt(this.falta*5+(bus?0:11*11))+.35);
    const automatico=p.piloto;
    const sinal=automatico?clamp((alvo-v)*.72,-1,1):c.gas;
    const acelerar=Math.max(0,sinal), frear=c.freio?1:Math.max(0,-sinal);
    const re=!automatico&&sinal<0&&!c.freio&&v<.05&&dist>12&&p.m>0;
    const rel=v-vento;
    const resistencia=.5*ar.densidade*spec.cda*rel*Math.abs(rel)/spec.m+.14*Math.tanh(v)-.02;
    const potencia=spec.hp*735*.83*Math.max(.45,(p.carro?.hp??1000)/1000);
    const motor=Math.min(5.1*mu,potencia/(spec.m*Math.max(5,Math.abs(v))));
    const forca=acelerar*motor-(re?2.65:frear*8.8*mu);
    let acc=forca-resistencia-atual.slope*9.81;
    if(automatico)acc=clamp((alvo-v)*1.85,-5.6,Math.max(.7,Math.min(bus?1.44:3.15,motor-resistencia-atual.slope*9.81)));
    if(!livre && dist<Math.max(10,v*v/(2*5.8*mu)+11))acc=Math.min(acc,-Math.max(.85,v*v/(2*Math.max(.05,dist))));
    if(!livre&&dist<=.06){acc=0;p.v=0;}
    else if((c.freio&&!automatico||(!automatico&&c.gas===0))&&Math.abs(v)<.08){acc=0;p.v=0;}
    else p.v=clamp(v+acc*dt,re?-6:Math.min(0,v),spec.top/3.6);
    if(!re&&p.v<0)p.v=Math.min(0,p.v+dt*3.2);
    this.aceleracao=acc;this.freando=acc<-.8;
    const lado=automatico||dist<160||this.entreCancelas ? clamp((faixa-p.x)*1.55,-3.15,3.15) : c.lado*Math.min(5.6,Math.abs(p.v)*.63);
    const empurrao=(lateral*Math.abs(lateral)*.0012+(1-grip)*this.curva*v*v)*Math.min(1,Math.abs(v)*.35);
    p.vx+=clamp((lado+empurrao-p.vx)*4.8,-8.1*mu,8.1*mu)*dt;
    p.x+=p.vx*dt;
    const min=1.15+MODEL[this.modelo].W*.5,max=11.8-MODEL[this.modelo].W*.5;
    if(p.x<min||p.x>max){
      if(Math.abs(p.vx)>1.5){this.choque(Math.abs(p.vx));p.v*=.92;}
      p.vx*=-.14;p.x=clamp(p.x,min,max);
      p.v*=1-Math.min(.22,dt*.65);
    }
    for(const q of [a,b]){
      const vao=q.m-p.m-(MODEL[q.modelo].L/2+this.metade);
      if(Math.abs(q.lateral-p.x)>(MODEL[q.modelo].W+MODEL[this.modelo].W)/2+.22)continue;
      if(vao<Math.max(11,p.v-q.v+9)&&p.v>q.v){
        if(!automatico&&vao<1.7)this.choque(p.v-q.v);
        if(automatico||vao<1.7)p.v=Math.min(p.v,q.v+Math.max(0,(vao-2)*.51));
      }
    }
    const dx=p.v*dt;
    if(dist<=dx){
      if(!livre || !this.passar(true)){
        p.m=Math.max(0,p.m+dist);p.v=0;p.vx=0;this.freando=true;
        return;
      }
    }
    const anterior=this.pedagios[p.proxima-1];
    p.m=clamp(p.m+dx,anterior?anterior.metros-28:0,this.rota.metros);
    if(p.m<=0&&p.v<0)p.v=0;
    if(p.carro)p.carro.dirt=clamp(p.carro.dirt+Math.abs(dx)*(.0000017+clima.wet*.000001),0,1);
    this.lateral=Math.atan2(p.vx,Math.max(6,Math.abs(p.v)));
    if(this.fim&&bus)p.v=0;
  }
  /** Substep the motion even at high time compression. A red barrier or a
   * midnight rollover is never skipped by an unusually long frame. */
  avancar(real:number,comando:Comando,clima:ClimaVia){
    const {p,s}=this;
    if(this.fim||real<=0)return;
    this.passou=Math.max(0,this.passou-real);this.tocou=Math.max(0,this.tocou-real);
    if(p.modo==='estrada' && p.piloto && (Math.abs(comando.gas)>.15||Math.abs(comando.lado)>.15||comando.freio))this.alternarPiloto();
    let falta=real*(this.guiche?1:p.ritmo);
    while(falta>1e-9&&!this.fim){
      const dt=Math.min(1/30,falta);
      this.colisao=Math.max(0,this.colisao-dt);
      p.segundos+=dt;
      s.time+=dt/3600;
      if(s.time>=24){s.time-=24;s.dia=(s.dia??0)+1;}
      if(p.modo==='aviao')this.voo(dt,clima);
      else this.rodar(dt,comando,clima);
      falta-=dt;
      if(this.guiche&&p.v<.01)break;
    }
  }
}
