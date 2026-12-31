import type { Save, SavedCar } from '../core/save.ts';
import { SPEC } from '../physics/specs.ts';
import { TRECHO, type Caminho } from '../world/rodovias.ts';

export const TAG='VAI PARAR';
export const MENSALIDADE=20;
export const DIAS_MES=30;
export const ANTECEDENCIA=3;
export interface Tag {
  /** Primeiro dia em que a tag deixa de abrir cancelas. */
  vence:number;
  /** Passagens em aberto no boleto deste carro, em reais inteiros. */
  uso:number; passagens:number;
}

export interface Praca {
  id:string; via:string; km:number; metros:number; valor:number;
}

/** Só há praças nas rodovias. Passageiros do ônibus já pagaram no guichê. */
export function pracas(rota:Caminho):Praca[] {
  return rota.trechos.flatMap(({via,volta},i)=>[25,75].map(k=>{
    const km=volta?100-k:k;
    return {id:via.numero+'-'+km,via:via.numero,km,metros:i*TRECHO+k*1000,
      valor:8+((via.semente+km)%7)};
  }));
}

export function boleto(c:SavedCar|undefined,dia:number) {
  const tag=c?.vaiParar, faltam=tag?tag.vence-dia:0;
  return { instalada:!!tag, ativa:!!tag&&faltam>0, vencida:!!tag&&faltam<=0,
    disponivel:!!tag&&faltam<=ANTECEDENCIA, faltam, valor:MENSALIDADE+(tag?.uso??0),
    passagens:tag?.passagens??0 };
}

/** A primeira mensalidade instala a tag. Pagar no prazo conserva todos os
 * dias do ciclo. Depois de vencido, o serviço só recomeça no dia da quitação. */
export function pagarBoleto(s:Save,garagem:number,dia:number) {
  const c=s.garage[garagem], b=boleto(c,dia);
  if(!c || SPEC[c.id]?.kind!=='carro' || b.instalada&&!b.disponivel || s.money<b.valor) return false;
  s.money-=b.valor;
  c.vaiParar={vence:Math.max(dia,c.vaiParar?.vence??0)+DIAS_MES,uso:0,passagens:0};
  return true;
}

/** A leitura da antena é atômica com o avanço para a praça seguinte.
 * Aproximar-se, dar ré, atravessar em alta velocidade ou restaurar o jogo
 * dentro da cancela não pode gerar uma segunda cobrança. */
export function cobrar(s:Save,dono:number,praca:Praca,automatico:boolean,dia:number) {
  if(automatico){
    const tag=s.garage[dono]?.vaiParar;
    if(!tag||tag.vence<=dia)return false;
    tag.uso+=praca.valor; tag.passagens++;
  } else {
    if(s.money<praca.valor)return false;
    s.money-=praca.valor;
  }
  return true;
}

export function avisoDeBoleto(s:Save,dia:number){
  let atrasadas=0, pendentes=0, total=0, proximo=Infinity;
  for(const c of s.garage){
    const b=boleto(c,dia);
    if(!b.disponivel) continue;
    total+=b.valor;pendentes++;if(b.vencida)atrasadas++;
    proximo=Math.min(proximo,b.faltam);
  }
  return {atrasadas,pendentes,total,proximo};
}

