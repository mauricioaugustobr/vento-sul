// The same connections drive routing, road signs, fares, toll stations,
// the world map and the position of a traveller in metres.
import { DESTINOS, type Destino } from './cidades/index.ts';

export const TRECHO = 100_000;
export const sigla = (d: Destino) => d.uf==='BR'?'ST':d.uf;
export type Rodovia = {
  numero: string; a: Destino; b: Destino; semente:number;
};
export type Passagem = { de: Destino; para: Destino; via: Rodovia; volta: boolean };
export type Caminho = { cidades: Destino[]; trechos: Passagem[]; metros: number };

// Each link has a permanent number independent of the city menu order.
// Names refer to the game world. A bypass connects both sides of each town.
const ligacoes = [
  '101 RS SC', '102 SC PR', '103 PR SP', '104 SP RJ', '105 RJ ES', '106 ES ST',
  '107 ST BA', '108 BA SE', '109 SE AL', '110 AL PE', '111 PE PB', '112 PB RN',
  '113 RN CE', '114 CE PI', '115 PI MA', '116 MA PA', '117 PA AP', '118 AP RR',
  '119 RR AM', '120 AM AC', '121 AC RO', '122 RO MT', '123 MT MS', '124 MS PR',
  '201 ST MG', '202 MG RJ', '203 MG SP', '204 MG DF', '205 DF GO', '206 GO SP',
  '207 SP MS', '208 MG BA', '209 GO MS', '210 GO MT', '211 GO TO', '212 DF TO',
  '213 DF BA', '214 BA TO', '215 TO PA', '216 TO MT', '217 PA AM', '218 AM RO',
  '219 AM MT', '220 TO PI', '221 PI BA', '222 BA CE', '223 CE PE', '224 CE PB', '225 RS PR',
];
const porUF = new Map(DESTINOS.map(d=>[sigla(d),d]));
export const RODOVIAS:Rodovia[] = ligacoes.map(row=>{
  const [numero,a,b]=row.split(' ');
  return {numero:'VS-'+numero,a:porUF.get(a)!,b:porUF.get(b)!,semente:Number(numero)*491};
});
const adj=new Map<string,Passagem[]>(DESTINOS.map(d=>[d.id,[]]));
for(const via of RODOVIAS) {
  const {a,b}=via;
  adj.get(a.id)!.push({de:a,para:b,via,volta:false});
  adj.get(b.id)!.push({de:b,para:a,via,volta:true});
}
export function vizinhas(id:string):readonly Passagem[]{return adj.get(id)??[];}
export function saidaLivre(id:string){
  const vias=vizinhas(id);
  return vias.find(q=>q.via.numero==='VS-201')??vias[0];
}
const cache = new Map<string,Caminho>();
/** Fewest legs. Resolve ties once for both directions, so the way home
 * follows the same hills, plazas and service areas in the reverse order. */
export function caminho(de:string,para:string):Caminho {
  const chave=de+'-'+para, salvo=cache.get(chave);
  if(salvo)return salvo;
  const inicio=DESTINOS.find(d=>d.id===de);
  if(!inicio || !adj.has(para))throw new RangeError('Cidade desconhecida');
  if(de>para) {
    const ida=caminho(para,de);
    const trechos=ida.trechos.slice().reverse().map(t=>({de:t.para,para:t.de,via:t.via,volta:!t.volta}));
    const volta={cidades:ida.cidades.slice().reverse(),trechos,metros:ida.metros};
    cache.set(chave,volta);
    return volta;
  }
  const fila=[inicio], anterior=new Map<string,Passagem>();
  for(let i=0;i<fila.length;i++){
    const atual=fila[i];
    if(atual.id===para){
      const trechos:Passagem[]=[];
      let p=atual;
      while(p!==inicio){
        const t=anterior.get(p.id)!;
        trechos.unshift(t);p=t.de;
      }
      const r={cidades:[inicio,...trechos.map(t=>t.para)],trechos,metros:trechos.length*TRECHO};
      cache.set(chave,r); return r;
    }
    for(const t of vizinhas(atual.id)){
      if(t.para===inicio||anterior.has(t.para.id))continue;
      anterior.set(t.para.id,t);fila.push(t.para);
    }
  }
  throw new RangeError('Rodovia sem conexão');
}

/** Only contiguous roads can be used in an itinerary. This covers a driver
 * picking a particular road or changing plans without respawning in town. */
export function itinerario(ids:readonly string[]): Caminho | undefined {
  if(!Array.isArray(ids)||ids.length<2||ids.length>DESTINOS.length)return;
  const trechos:Passagem[]=[];
  const vistos=new Set<string>([ids[0]]);
  for(let i=1;i<ids.length;i++){
    const t=vizinhas(ids[i-1]).find(q=>q.para.id===ids[i]);
    if(!t || vistos.has(ids[i]))return;
    vistos.add(ids[i]);trechos.push(t);
  }
  return {cidades:[trechos[0].de,...trechos.map(q=>q.para)],trechos,metros:trechos.length*TRECHO};
}

/** Approach the selected kilometre from the nearer end and drive the
 * chosen road even where the other town has a shorter alternative route. */
export function pelaVia(de:string,via:Rodovia,m:number): Caminho {
  const a=caminho(de,via.a.id), b=caminho(de,via.b.id);
  const [comeco,fim]=a.metros<b.metros||(a.metros===b.metros&&m<=TRECHO/2)?[a,via.b]:[b,via.a];
  return itinerario([...comeco.cidades.map(q=>q.id),fim.id])!;
}

/** Coordinates in the travelled direction and on the permanent road. */
export function localNaRota(rota:Caminho,metros:number) {
  const trecho=Math.max(0,Math.min(rota.trechos.length-1,Math.floor(metros/TRECHO)));
  const t=rota.trechos[trecho], noTrecho=metros-trecho*TRECHO;
  return {trecho,t,noTrecho,marco:t?.volta?TRECHO-noTrecho:noTrecho};
}
