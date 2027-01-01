// Terminals, fares, continuous travel and the optional direct city selector.
import { visitas } from '../core/visitas.ts';
import { fmt, money, type Txt } from '../core/i18n.ts';
import { SAVE_ERROR, storeGame, type Save } from '../core/save.ts';
import { CIDADE } from '../world/map.ts';
import { DESTINOS, destino, longe, type Destino, type Modo } from '../world/cidades/index.ts';
import type { Spot } from '../world/layout.ts';
import type { Game } from './game.ts';
import { caminho, type Caminho } from '../world/rodovias.ts';
import type { Transporte } from './percurso.ts';
import { SPEC } from '../physics/specs.ts';
import { pay } from './shops.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export const MODOS: Record<Modo, { nome: Txt; verbo: Txt; ic: string; chega: Txt }> = {
  estrada: { nome: T('Pela estrada', 'By road', 'Por carretera'), verbo: T('Pegar a estrada', 'Hit the road', 'Salir a la carretera'), ic: 'carro', chega: T('Estacionar', 'Pull in', 'Aparcar') },
  onibus: { nome: T('De ônibus', 'By bus', 'En autobús'), verbo: T('Pegar o ônibus', 'Take the bus', 'Tomar el autobús'), ic: 'onibus', chega: T('Descer do ônibus', 'Get off the bus', 'Bajar del autobús') },
  aviao: { nome: T('De avião', 'By plane', 'En avión'), verbo: T('Embarcar', 'Board', 'Embarcar'), ic: 'aviao', chega: T('Desembarcar', 'Disembark', 'Desembarcar') },
  navio: { nome: T('De navio', 'By ship', 'En barco'), verbo: T('Zarpar', 'Set sail', 'Zarpar'), ic: 'navio', chega: T('Desembarcar', 'Disembark', 'Desembarcar') },
};
/** The itinerary belongs to its GPS marker. Replacing or removing the marker cancels the plan. */
export interface PontoGPS {
  x: number;
  z: number;
  viagem?: { id: string; modo: Transporte|'mar'|'pilotando'; alvo?: {x:number;z:number}; rota?: Caminho };
}
export const ACESSO = { estrada: 'estrada', onibus: 'rodoviaria', aviao: 'embarque' } as const;
export const PARTIDA: Record<Transporte, Txt> = {
  estrada: T('Saída de carro', 'Road exit', 'Salida en auto'),
  onibus: T('Rodoviária', 'Bus station', 'Terminal de buses'),
  aviao: T('Aeroporto', 'Airport', 'Aeropuerto'),
};

/** Kilometres, hours on the way, fare for both. */
export function trajeto(a: Destino, b: Destino, m: Modo): { km: number; horas: number; preco: number } {
  const km = m === 'navio' ? Math.round(longe(a, b)*1.5) : caminho(a.id,b.id).metros / 1000,
    v = { estrada: 103, onibus: 85, aviao: 700, navio: 42 }[m], base = { estrada: 0, onibus: 40, aviao: 180, navio: 260 }[m], q = { estrada: 0, onibus: 0.11, aviao: 0.24, navio: 0.18 }[m];
  return { km, horas: km / v + (m === 'aviao' ? .058 : m === 'navio' ? .2 : .01), preco: Math.round((base + km * q) / 10) * 10 };
}
/** Cities that can be reached from here in this way. */
export const rotas = (m: Modo, de = CIDADE.id): Destino[] => DESTINOS.filter((d) => d.id !== de && d.modos.includes(m));

/** Why one cannot leave right now, or null. */
export function preso(g: Game): Txt | null { if(g.mundo?.bilhete)return MODOS[g.mundo.bilhete.modo].nome; if (g.dir?.run) return T('Termine a missão primeiro.', 'Finish the mission first.', 'Termina la misión primero.'); if (g.police?.level) return T('A polícia está de olho em você.', 'The police have their eye on you.', 'La policía te tiene en la mira.'); return null; }
/** Only passengers buy a ticket. Drivers pay at the plazas. On the road, the save slot
 * still names the origin and includes a resumable journey. */
export function parte(g:Game,id:string,m:Modo):boolean {
  const d=g.dir!, P=g.player, no=preso(g);
  if (no) { g.hud?.toast(T('Agora não dá','Not right now','Ahora no'),no,'erro');return false; }
  const de=destino(CIDADE.id),para=destino(id);
  if(g.mundo.bilhete||para.id!==id||id===de.id||!de.modos.includes(m)||!para.modos.includes(m))return false;
  const a=m==='estrada'?P.auto:null;
  if(m==='estrada'&&(!a||!['carro','moto'].includes(a.kind)||a.v.dead))return false;
  const plano=d.way?.viagem;
  const alvo=plano?.modo===m&&plano.id===id?plano.alvo:undefined;
  if(m==='estrada'){
    g.mundo.guiar(id,'estrada',alvo,plano?.id===id?plano.rota:undefined);
    return true;
  }
  const t=trajeto(de,para,m);
  if(t.preco&&!pay(g,t.preco))return false;
  const s:Save={...d.snapshot(),cidade:de.id,chega:'',carona:null,moradia:undefined,mundo:undefined,percurso:undefined};
  if(m==='navio'){
    s.cidade=id;s.chega=m;
    s.time=(g.env.time+t.horas)%24;
    s.dia=g.env.day+Math.floor((g.env.time+t.horas)/24);
  }else{
    s.mundo={p:g.mundo.posicao(),yaw:P.me.yaw,
      bilhete:{de:de.id,para:id,modo:m,etapa:m==='onibus'?'saida':'linha',m:0,v:0,ritmo:1,alvo}};
  }
  if(!storeGame(s)){P.money+=t.preco;d.save.money=P.money;g.hud?.toast(SAVE_ERROR,'','erro');return false;}
  Object.assign(d.save,s);
  if (d.way?.viagem) d.way = null;
  visitas.anota('viagem',{de:de.id,para:id,modo:m});
  if(m==='navio')g.hud?.viaja(id);
  else {
    g.hud?.pages?.clear();
    g.mundo.embarcar(s.mundo!.bilhete!);
  }
  return true;
}

/** Straight to a city from a menu: no ticket, no station, and whatever the two of them carry comes along. */
export function pula(H: { viaja(id: string): void }, s: Save, id: string): boolean {
  const atual=s.mundo?.veiculo;
  const carro=atual&&['carro','moto'].includes(SPEC[atual.id].kind)?atual:null;
  const d = destino(id), trip: Save = { ...s, percurso: undefined, mundo: undefined, destinoGPS: undefined, moradia: undefined, cidade: id, chega: carro?'estrada':d.modos.includes('onibus') ? 'onibus' : d.modos[0], weather: 'limpo', carona: carro };
  if (!storeGame(trip)) return false;
  Object.assign(s, trip);
  visitas.anota('viagem', { de: CIDADE.id, para: id, modo: 'menu' }); H.viaja(id); return true;
}

/** Spot for each way of arriving; the first one that exists counts. */
const CHEGADAS: Record<Modo, string[]> = { estrada: ['estrada', 'rodoviaria', 'chegada'], onibus: ['rodoviaria', 'estrada', 'chegada'], aviao: ['embarque', 'chegada'], navio: ['navio', 'chegada'] };
export const desembarca = {
  onde(g: Game, m: Modo | ''): Spot { const S = g.lay.spots; for (const k of m ? CHEGADAS[m] : ['chegada', 'rodoviaria', 'embarque']) if (S[k]) return S[k]; return S.zefa ?? Object.values(S)[0]; },
  /** Puts the player where the trip ends. */
  poe(g: Game, s: Save) { const o = this.onde(g, s.chega), P = g.player; P.warp(o.x, g.phys.floor(o.x, o.z, o.y + 1.6) + 0.05, o.z, o.r);
    // Record the arrival on foot before the road trip puts the player in a car.
    s.x = P.x; s.y = P.y; s.z = P.z; s.yaw = P.me.yaw;
  },
  /** Once both of them stand there: the car around them, the welcome, the stamp of the city. */
  saida(g: Game, s: Save) {
    const P = g.player, c = s.carona, D = destino(CIDADE.id), nova = !s.visitadas.includes(D.id); if (s.chega === 'estrada' && c) {
      const o = this.onde(g, 'estrada'), l = g.net.nearestLane(o.x, o.z, [Math.sin(o.r), Math.cos(o.r)]); if (l) { const q = g.net.laneAt(l.lane, l.s), r = Math.atan2(q[3], q[4]); for (const a of [...g.autos]) if (Math.hypot(a.v.b.p.x - q[0], a.v.b.p.z - q[2]) < 9) g.scrap(a); const a = g.auto(c.id, q[0], q[1] + 0.12, q[2], r, { c1: c.c1, c2: c.c2, kit: c.kit, box: c.box, role: c.teste ? 'jogador' : 'parado', tag: c.teste ? 'teste' : c.dono >= 0 ? 'meu' : 'emprestado' }); a.keep = true; if('placa' in c&&typeof c.placa==='number')a.plate=c.placa; a.v.hp = c.hp; a.dirt = c.dirt; if (c.dono >= 0) { g.garage.add(a); g.dir!.owned.set(c.dono, a); } P.sitIn(a, 0); if (g.par && a.who.length > 1) a.board(g.par.p, 1); }
    }
    if(s.destinoGPS)g.dir!.way=s.destinoGPS;
    if(s.chega==='estrada'&&c?.vel&&P.auto){
      const b=P.auto.v.b, v=Math.min(11,Math.max(0,c.vel));
      b.b.setLinvel({x:b.f.x*v,y:0,z:b.f.z*v},true);b.read();
    }
    delete s.destinoGPS;
    s.chega = ''; s.carona = null; s.cidade = CIDADE.id; if (nova) s.visitadas.push(D.id); if (!storeGame(s)) g.hud?.toast(SAVE_ERROR, '', 'erro');
    if (nova || s.visitadas.length > 1) g.combat.after(1.2, () => g.hud?.banner(T(D.nome, D.nome, D.nome), D.id === 'saotelmo' ? D.frase : fmt(T('{e}. {f}', '{e}. {f}', '{e}. {f}'), { e: D.estado, f: D.frase }), 'lugar'));
  },
};
export { money };
