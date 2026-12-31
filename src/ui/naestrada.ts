import { tr, money, num } from '../core/i18n.ts';
import { SAVE_ERROR } from '../core/save.ts';
import { SPEC } from '../physics/specs.ts';
import { DESTINOS } from '../world/cidades/index.ts';
import { TRECHO } from '../world/rodovias.ts';
import { TAG } from '../game/pedagio.ts';
import { MODOS } from '../game/viagem.ts';
import type { Travessia, VistaViagem } from '../game/travessia.ts';
import { SomViagem } from '../game/somViagem.ts';
import { CenaViagem } from '../gfx/viagem/cena.ts';
import { button, cap, h, icon, put, show } from './dom.ts';
import type { Hud } from './hud.ts';
import { mapaBrasil } from './viagem.ts';
import './naestrada.css';

const etapa=()=>{
  return {taxi:tr(['Taxiando','Taxiing','Rodaje']),decolagem:tr(['Decolagem','Takeoff','Despegue']),
    subida:tr(['Subida','Climb','Ascenso']),cruzeiro:tr(['Cruzeiro','Cruise','Crucero']),
    descida:tr(['Descida','Descent','Descenso']),pouso:tr(['Pouso','Landing','Aterrizaje'])};
};
const distancia=(m:number)=>m<995?Math.round(Math.max(0,m))+' m':num(m/1000,1)+' km';
const dois=(n:number)=>String(Math.floor(n)).padStart(2,'0');
const horario=(horas:number)=>dois(horas%24)+':'+dois(horas*60%60);

/** Only this overlay receives travel input. Closing a city menu or changing
 * the display size must not leave a second set of pedals on the screen. */
export class PainelViagem implements VistaViagem {
  H:Hud; t:Travessia; cena:CenaViagem;
  get pronta(){return this.cena.pronto;}
  private som=new SomViagem();
  private el=h('section','em-rota');
  private trecho=h('b'); private dist=h('strong'); private prox=h('span');
  private tempo=h('span'); private clima=h('span'); private saldo=h('span');
  private pista=h('i'); private vel=h('strong'); private estado=h('span');
  private legenda=h('div','via-info');
  private caixa=h('section','via-praca');
  private cancela=h('strong'); private tipo=h('p');
  private espera=h('div','via-espera');
  private rotina=h('strong');
  private ampliado=h('section','via-fundo');
  private confirmacao=h('p','via-confirmar');
  private detalhe=h('div','via-detalhe');
  private avancar=h('span'); private piloto=h('span');
  private controle:HTMLButtonElement;private manual:HTMLButtonElement;
  private tag:HTMLButtonElement;private parar:HTMLButtonElement;
  private mapa=mapaBrasil(DESTINOS);
  private confirmar=false;
  private gestos=new Set<string>();
  private fases=etapa();
  private tempoDeTela=0;
  constructor(H:Hud,tv:Travessia){
    const g=H.g,I=g.input,v=tv.via,modo=v.p.modo,cidades=v.rota.cidades,fim=cidades.at(-1)!;
    this.H=H;this.t=tv;
    this.cena=new CenaViagem(g,v);
    this.mapa.foco(fim,modo);
    const atalho=(chave:string,nome:string|HTMLElement,f:()=>void,ic='')=>{
      const b=button(h('span','via-atalho',ic&&icon(ic),nome,cap(I,chave)),f);
      b.addEventListener('click',()=>b.blur());return b;
    };
    const mapa=atalho('mapa',tr(['Mapa','Map','Mapa']),()=>tv.pausar(true),'mapa');
    const camera=atalho('camera',tr(['Câmera','Camera','Cámara']),()=>tv.camera(),'camera');
    const pausa=atalho('pausa',tr(['Pausa','Pause','Pausa']),()=>tv.pausar(),'pausa');
    const ritmo=atalho('recarregar',this.avancar,()=>tv.ritmo(),'relogio');
    this.controle=atalho('veiculo',this.piloto,()=>v.alternarPiloto(),'carro');
    show(this.controle,modo==='estrada');
    this.manual=atalho('interagir',tr(['Pagar na cabine','Pay at booth','Pagar en cabina']),()=>tv.cobrar());
    this.tag=atalho('celular',this.rotina,()=>tv.quitar());
    const gestos=h('div','via-gestos');
    for(const [nome,simbolo,titulo] of [
      ['esq','‹',tr(['Esquerda','Left','Izquierda'])],['dir','›',tr(['Direita','Right','Derecha'])],
      ['freio','Ⅱ',tr(['Frear','Brake','Frenar'])],['re','−',tr(['Ré','Reverse','Marcha atrás'])],['gas','↑',tr(['Acelerar','Accelerate','Acelerar'])]]){
      const b=h('button','via-'+nome,simbolo);
      b.setAttribute('aria-label',titulo);
      b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);this.gestos.add(nome);});
      for(const fim of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(fim,()=>this.gestos.delete(nome));
      gestos.append(b);
    }
    show(gestos,modo==='estrada');
    const topo=h('div','via-topo',
      h('header','',h('div','via-origem',icon(MODOS[modo].ic),this.trecho),
        h('div','via-destino',h('h2','',fim.nome),this.dist),
        h('div','via-barra',this.pista),this.prox),
      h('aside','',h('div','via-tempo',icon('relogio'),this.tempo,this.clima),this.saldo));
    const vel=h('div','via-vel',h('div','',this.vel,' ',g.set.units==='mph'?'mph':'km/h'),this.estado);
    this.caixa.append(this.cancela,this.tipo,h('div','',this.manual,this.tag));
    this.caixa.setAttribute('aria-live','polite');
    const rodape=h('div','via-base',vel,h('nav','',this.controle,ritmo,camera,mapa,pausa));
    this.el.append(topo,rodape,this.legenda,gestos,this.caixa);
    this.parar=button('',()=>{
      if(this.confirmar){tv.finalizar(true);return;}
      this.confirmar=true;this.atualizar(0);
    },'via-parar');
    const voltar=button(tr(['Continuar viagem','Continue trip','Continuar viaje']),()=>tv.pausar(tv.mapa),'via-voltar');
    this.ampliado.append(h('div','via-dialogo',h('div','via-brasil',this.mapa.el),
      h('div','via-coluna',
        h('div','via-rotulo',icon(MODOS[modo].ic),tr(MODOS[modo].nome)),
        h('h2','',cidades[0].nome,' → ',fim.nome),
        h('p','via-escala',cidades.map(d=>d.nome).join('  ·  ')),
        this.detalhe,voltar,this.parar,this.confirmacao)));
    this.el.append(this.ampliado,this.espera);
    H.ui.classList.add('durante-viagem');H.ui.append(this.el);
    g.audio?.idle();
    this.atualizar(0);
  }
  dirigir(){
    const I=this.H.g.input,a=I.axes(),toque=(s:string)=>this.gestos.has(s)?1:0;
    return {gas:toque('gas')-toque('re')||a.y,lado:toque('dir')-toque('esq')||a.x,
      freio:I.held('freio')||!!toque('freio')};
  }
  private avisoPraca(){
    const tv=this.t,v=tv.via,p=v.p,pr=v.praca,d=v.distancia,espera=v.guiche;
    const carro=p.modo==='estrada',b=v.tag,ativa=b.ativa;
    const vis=!!pr&&d<1400&&!tv.pausada&&!tv.encerrando;
    show(this.caixa,vis);
    if(!vis||!pr)return;
    this.caixa.classList.toggle('aberta',v.liberada);
    this.caixa.classList.toggle('parada',espera);
    const titulo=tr(['Pedágio','Toll','Peaje'])+' · '+pr.via+'  '+'km'+' '+pr.km;
    put(this.cancela,titulo+'   /   '+(carro?money(pr.valor):tr(['Incluído na passagem','Included in fare','Incluido en el pasaje'])));
    let detalhe=ativa?TAG+'  ·  '+tr(['Pista da esquerda','Left lane','Carril izquierdo']):
      (b.vencida?TAG+' '+tr(['suspensa','suspended','suspendida'])+'  ·  ':'')+
      tr(['Faixa manual à direita','Manual lane on the right','Carril manual a la derecha']);
    if(carro&&v.entreCancelas)detalhe=ativa?TAG+' · '+tr(['Passagem liberada','Proceed','Paso autorizado']):
      (b.vencida?TAG+' '+tr(['suspensa','suspended','suspendida'])+'  ·  ':'')+tr(['Pagamento na cabine','Pay at booth','Pago en cabina']);
    if(!carro)detalhe=tr(['Pista automática','Automatic lane','Carril automático']);
    else if(!v.liberada&&!espera&&d<250)detalhe+='  ·  '+tr(['Reduza e pare','Slow down and stop','Frene y deténgase']);
    put(this.tipo,detalhe+(espera?'':'   ·   '+distancia(d)));
    show(this.manual,espera);
    const pode=espera&&v.dono>=0&&SPEC[v.modelo].kind==='carro';
    show(this.tag,pode);
    if(espera){
      this.manual.disabled=v.s.money<pr.valor;
      this.tag.disabled=v.s.money<b.valor;
      put(this.rotina,(b.instalada?tr(['Quitar boleto','Pay bill','Pagar factura']):
        tr(['Instalar tag','Install tag','Instalar tag']))+'  '+money(b.valor));
      if(this.manual.disabled&&(!pode||this.tag.disabled))put(this.tipo,tr([
        'Saldo insuficiente. Pause para voltar à última cidade.',
        'Insufficient funds. Pause to return to the last city.',
        'Saldo insuficiente. Pausa para volver a la última ciudad.']));
    }
  }


  private pausa(){
    const tv=this.t,v=tv.via,onde=tv.destino(true);
    show(this.ampliado,tv.pausada&&!tv.encerrando);
    if(!tv.pausada){this.confirmar=false;return;}
    this.gestos.clear();this.mapa.posicao(v.p.m);
    const b=v.tag;
    put(this.detalhe,distancia(v.p.m)+' / '+distancia(v.rota.metros)+'   ·   '+horario(v.s.time)+
      (b.instalada?'   ·   '+TAG+' '+money(b.valor):''));
    put(this.parar,(this.confirmar?tr(['Confirmar parada em','Confirm stop in','Confirmar parada en']):
      tr(['Encerrar em','End in','Terminar en']))+' '+onde.nome);
    show(this.confirmacao,this.confirmar||tv.erro);
    put(this.confirmacao,tv.erro?tr(SAVE_ERROR):tr([
      'Você volta à última cidade alcançada. Passagens e pedágios já pagos não são devolvidos.',
      'You return to the last city reached. Tickets and tolls already paid are not refunded.',
      'Volverás a la última ciudad alcanzada. No se reembolsan pasajes ni peajes.']));
  }

  atualizar(dt:number){
    const tv=this.t,v=tv.via,p=v.p,g=tv.g,ar=g.env.ar;
    const emEspera=!this.cena.pronto||tv.encerrando,travada=tv.pausada||emEspera;
    this.tempoDeTela+=dt;
    this.som.atualizar(g,v,travada);
    show(this.espera,emEspera&&!tv.pausada||tv.encerrando);
    if(emEspera){
      if(this.cena.erro){
        if(!this.espera.querySelector('button'))this.espera.replaceChildren(
          h('p','',tr(['Não foi possível carregar o veículo.','Could not load the vehicle.','No se pudo cargar el vehículo.'])),
          button(tr(['Voltar à cidade','Return to city','Volver a la ciudad']),()=>tv.finalizar(true),'via-voltar'));
      }else put(this.espera,tv.encerrando?tr(['Chegando a','Arriving in','Llegando a'])+' '+(DESTINOS.find(d=>d.id===v.s.cidade)?.nome??v.s.cidade):
        tr(['Preparando viagem…','Preparing your trip…','Preparando el viaje…']));
    }
    this.pausa();
    if(travada)return;
    this.cena.atualizar(dt);
    const {t:pass,trecho}=v.aqui,rodando=p.modo==='estrada',arLivre=p.modo==='aviao';
    const label=arLivre?this.fases[v.fase]:(p.modo==='onibus'?tr(['Ônibus','Bus','Autobús'])+'   ·   ':'')+pass.via.numero;
    put(this.trecho,label+'    /    '+pass.de.nome+' → '+pass.para.nome);
    put(this.dist,distancia(v.falta));
    put(this.prox,tr(['Trecho','Leg','Tramo'])+' '+(trecho+1)+' / '+v.rota.trechos.length+'    ·    '+
      (arLivre?num(v.altura)+' m':tr(['Próxima cidade','Next city','Próxima ciudad'])+'  '+distancia(TRECHO-v.aqui.noTrecho)));
    this.pista.style.transform='scaleX('+Math.max(.006,p.m/v.rota.metros)+')';
    put(this.tempo,horario(v.s.time));
    put(this.clima,Math.round(ar.temperatura-v.altura*.0065)+' °C  ·  '+ar.kmh+' km/h');
    put(this.saldo,money(v.s.money));
    put(this.vel,''+(g.set.units==='mph'?Math.round(v.kmh*.62137):v.kmh));
    put(this.estado,arLivre?this.fases[v.fase]:!rodando?tr(['Passageiro','Passenger','Pasajero']):
      p.piloto?tr(['Piloto automático','Cruise control','Piloto automático']):p.v<-.05?tr(['Ré','Reverse','Reversa']):tr(['Manual','Manual','Manual']));
    put(this.piloto,p.piloto?tr(['Dirigir','Drive','Conducir']):tr(['Piloto','Pilot','Piloto']));
    this.controle.classList.toggle('ativa',p.piloto);
    put(this.avancar,p.ritmo+'×');
    let dica='';
    if(tv.erro)dica=tr(SAVE_ERROR);
    else if(v.passou>0&&rodando)dica=(v.tag.ativa?TAG:tr(['Pedágio pago','Toll paid','Peaje pagado']))+'  ·  '+money(v.cobrou);
    else if(v.tocou>.01)dica=tr(['Impacto','Collision','Choque'])+'   ·   '+tr(['Reduza a velocidade','Slow down','Reduce la velocidad']);
    else if(rodando&&v.tag.vencida&&this.tempoDeTela<9)dica=TAG+'   ·   '+tr(['Boleto vencido','Bill overdue','Factura vencida']);
    else if(this.tempoDeTela<7&&g.input.device!=='toque'&&g.set.hints){
      dica=rodando&&!p.piloto?tr(['Acelere, freie e mude de faixa','Accelerate, brake and steer','Acelera, frena y cambia de carril']):
        tr(['Use o relógio para acelerar o tempo','Use the clock to speed up time','Usa el reloj para acelerar el tiempo']);
    }
    if(this.legenda.dataset.mensagem!==dica){
      this.legenda.dataset.mensagem=dica;
      this.legenda.replaceChildren();
      if(rodando&&!p.piloto&&this.tempoDeTela<7&&!tv.erro&&!v.passou&&!v.tag.vencida)this.legenda.append(cap(g.input,'dirigir'));
      this.legenda.append(dica);
    }
    show(this.legenda,!!dica&&v.distancia>=1400);
    this.avisoPraca();
  }
  desenhar(){this.cena.desenhar();}
  fechar(){
    this.som.fechar();this.cena.fechar();this.el.remove();
    this.H.ui.classList.remove('durante-viagem');
    this.H.visible(true);this.H.g.input.clear();
  }
}
