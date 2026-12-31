// The urban simulation is suspended during a trip. Rendering, input, the
// weather, save slot and calendar keep running until the destination opens.
import { SAVE_ERROR, storeGame, type Save } from '../core/save.ts';
import type { Game } from './game.ts';
import { NEUTRO, Percurso, RITMOS, type Comando } from './percurso.ts';
import { TRECHO } from '../world/rodovias.ts';
import type { Weather } from '../world/env.ts';

export interface VistaViagem {
  readonly pronta:boolean;
  dirigir():Comando;
  atualizar(dt:number):void;
  desenhar():void;
  fechar():void;
}
export class Travessia {
  g:Game;
  via:Percurso;
  vista?:VistaViagem;
  pausada=false; mapa=false; encerrando=false;
  erro=false; aviso=''; avisoT=0;
  private desdeSalvo=0;
  private setor=-1;
  private partida:Weather;
  constructor(g:Game,s:Save){
    this.g=g;this.via=new Percurso(s); this.partida=s.weather;
    g.emViagem=this;
    if(g.hud&&g.pipe){
      g.hud.pages.clear();g.hud.visible(false);
      g.input.clear();g.input.wantLock=false;g.input.enabled=true;g.input.unlock();
      this.vista=g.hud.iniciaViagem(this);
    }
  }
  /** Keep the money in the live wallet and in an exported save identical. */
  guardar(){
    const {g,via:v}=this;
    g.player.money=v.s.money;
    if(v.p.carro&&v.dono>=0){
      const c=v.s.garage[v.dono];
      c.hp=v.p.carro.hp;c.dirt=v.p.carro.dirt;
      delete c.vaga;
    }
    this.desdeSalvo=0;
    this.erro=!storeGame(v.s);
    return !this.erro;
  }
  cobrar(){
    if(!this.via.pagar()){this.g.audio?.ui('erro');return false;}
    this.g.audio?.ui('caixa');this.guardar();return true;
  }
  quitar(){
    if(!this.via.boleto()){this.g.audio?.ui('erro');return false;}
    this.g.audio?.ui('caixa');this.guardar();return true;
  }
  camera(){
    const p=this.via.p;p.camera=(p.camera+1)%4;
  }
  ritmo(){
    const p=this.via.p;
    this.via.ritmo(RITMOS[(RITMOS.indexOf(p.ritmo)+1)%RITMOS.length]);
  }
  pausar(mapa=false){
    if(this.encerrando)return;
    const abrir=!this.pausada||this.mapa!==mapa;
    this.pausada=abrir;this.mapa=abrir&&mapa;
    if(this.pausada)this.guardar();
    this.g.input.clear();
    this.vista?.atualizar(0);
  }
  /** A stop on a long drive ends at the last junction actually passed.
   * Passenger tickets never grant visits to cities still ahead. */
  destino(antecipar=false){
    const v=this.via;
    return antecipar?v.rota.cidades[Math.min(Math.floor(v.p.m/TRECHO),v.rota.cidades.length-1)]:v.rota.cidades.at(-1)!;
  }
  finalizar(antecipar=false){
    const {g,via:v}=this;
    if(this.encerrando||(!antecipar&&!v.fim))return false;
    const s:Save={...v.s,cidade:this.destino(antecipar).id,chega:v.p.modo,carona:v.p.carro,
      percurso:undefined,moradia:undefined,weather:g.env.weather};
    if(!storeGame(s)){
      this.erro=true;this.pausada=true;
      g.hud?.toast(SAVE_ERROR,'','erro');return false;
    }
    this.encerrando=true;
    Object.assign(v.s,s);
    g.player.money=s.money;
    this.vista?.atualizar(0);
    if(g.hud)g.hud.viaja(s.cidade);
    else this.fechar();
    return true;
  }
  fechar(){
    this.vista?.fechar();this.vista=undefined;
    if(this.g.emViagem===this)this.g.emViagem=null;
  }
  private tempo(dt:number) {
    const {g,via:v}=this, e=g.env,p=v.p;
    const setor=Math.floor(p.m/20_000);
    const {t,noTrecho}=v.aqui;
    e.regiao=noTrecho<TRECHO/2?t.de.id:t.para.id;
    if(this.setor!==setor){
      if(this.setor!==-1) {
        const previsao:Weather[]=['limpo','limpo','nublado','limpo','chuva','nublado','temporal','limpo','neblina','nublado','limpo'];
        const clima=previsao[(t.via.semente+setor*3+(v.s.dia??0))%previsao.length];
        e.set(setor?clima:this.partida);
      }
      this.setor=setor;
    }
    e.time=v.s.time;e.day=v.s.dia??0;
    const parado=e.frozen;
    e.frozen=true;e.update(dt,g.time);e.frozen=parado;
    v.s.weather=e.weather;
  }
  atualizar(dt:number){
    if(this.encerrando)return;
    const {g,via:v}=this,I=g.input;
    if(I.hits('pausa'))this.pausar(this.mapa);
    else if(I.hits('mapa'))this.pausar(true);
    if(this.vista&&!this.vista.pronta){this.vista.atualizar(0);return;}
    if(this.pausada){
      if(I.hits('interagir'))this.pausar(this.mapa);
      this.vista?.atualizar(0);return;
    }
    const p=v.p;
    if(I.hits('camera'))this.camera();
    if(I.hits('recarregar'))this.ritmo();
    if(I.hits('veiculo')&&p.modo==='estrada')v.alternarPiloto();
    if(I.hits('celular')&&v.guiche&&!v.tag.ativa)this.quitar();
    if(v.guiche&&I.hits('interagir'))this.cobrar();
    const n=p.proxima, indice=v.aqui.trecho, guiche=v.guiche;
    const e=g.env;
    g.time+=dt;v.s.played+=dt;
    const cmd=this.vista?.dirigir()??(g.pipe?NEUTRO:{gas:I.axes().y,lado:I.axes().x,freio:I.held('freio')});
    v.avancar(dt,cmd,e);
    this.tempo(dt);
    this.desdeSalvo+=dt;
    if(n!==p.proxima&&p.modo==='estrada')g.audio?.ui('caixa');
    if(v.fim||guiche!==v.guiche||n!==p.proxima||indice!==v.aqui.trecho||this.desdeSalvo>=12)this.guardar();
    this.vista?.atualizar(dt);
    if(v.fim)this.finalizar();
  }
}
