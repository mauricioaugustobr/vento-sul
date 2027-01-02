// A single metric world, with local Rapier coordinates near the camera.
// The origin moves in open country. It never changes the vehicle's position
// in the world, velocity, controller, seat, camera or accumulated tolls.
import type { Game } from './game.ts';
import type { Save } from '../core/save.ts';
import { SAVE_ERROR, storeGame } from '../core/save.ts';
import { money, fmt, type Txt } from '../core/i18n.ts';
import { antecipar, grupos } from '../core/assets.ts';
import type { Vec } from '../physics/world.ts';
import { Pistas } from '../gfx/pistas.ts';
import { destino } from '../world/cidades/index.ts';
import { acesso, noMundo, porto, REGIOES, regiao, type Ponto } from '../world/mundo.ts';
import { rotaMar } from '../world/marAberto.ts';
import { naPista, naRampa, pontoAcesso, type Pista, type Rampa } from '../world/malha.ts';
import { caminho, itinerario, TRECHO, type Caminho, type Passagem } from '../world/rodovias.ts';
import { TrafegoRodoviario } from './trafegoRodoviario.ts';
import { naRodovia, posicaoNaRota } from '../world/leito.ts';
import { boleto, cobrar, TAG } from './pedagio.ts';
import { motorista, propriedade, restaurarVeiculo, type Bilhete, type Continuidade, type Guia } from './continuidade.ts';
import { Linha } from './linha.ts';
import { CIDADE } from '../world/map.ts';

const dist=(a:Ponto,b:Ponto)=>Math.hypot(a.x-b.x,a.z-b.z);
const T=(a:string,b:string,c:string):Txt=>[a,b,c];

export class Mundo {
  private g:Game;
  readonly base=regiao(CIDADE.id);
  origem=this.base.origem;
  private pistas:Pistas;
  private trafego:TrafegoRodoviario;
  private pedido='';
  carregando?:string;
  private trocando=false;
  private proximaTentativa=0;
  private t=0;
  private coletor=0;
  private aberta=new Set<string>();
  private atual?:Pista;
  private rampa?:Rampa;
  private ultima?:string;
  private salvo=0;
  private dentro=true;
  exterior=false;
  linha?:Linha;
  get bilhete(){return this.linha?.b;}
  get distante(){return this.origem!==this.base.origem;}
  get pos(){return this.g.player.auto?.v.b.p??this.g.player.pos;}
  constructor(g:Game){
    this.g=g;
    // Keep mission flags, legacy arrivals and the urban map on the real exit.
    const [a,b]=this.base.acesso;
    g.lay.spots.estrada={...this.local(a),y:a.y,r:Math.atan2(b.x-a.x,b.z-a.z)};
    this.pistas=new Pistas(g);this.trafego=new TrafegoRodoviario(g);
  }
  posicao():Vec{
    const p=this.pos;
    return {x:this.origem.x+p.x,y:p.y,z:this.origem.z+p.z};
  }
  local(p:Ponto):Ponto{return {x:p.x-this.origem.x,z:p.z-this.origem.z};}
  trecho(){return this.atual;}
  referencia(){
    const q=this.atual;
    if(q)return q.m<TRECHO/2?q.via.a.id:q.via.b.id;
    if(this.rampa)return this.rampa.id;
    const p=this.posicao();
    return this.exterior?REGIOES.reduce((a,b)=>dist(a.centro,p)<dist(b.centro,p)?a:b).cidade.id:this.base.cidade.id;
  }
  guiar(id:string,modo:Guia['modo'],alvo?:Ponto,rota?:Caminho){
    const d=this.g.dir;
    if(!d||this.bilhete)return;
    const r=regiao(id), s=this.g.lay.spots;
    let ponto:Ponto;
    if(modo==='aviao'||modo==='onibus'){
      ponto=modo==='onibus'?s.rodoviaria:s.embarque;
    }else{
      const [x,z]=r.local.aeroporto;
      const meta=modo==='pilotando'?noMundo(id,alvo??{x,z}):modo==='mar'?porto(id):acesso(this.referencia())[0];
      if(!meta)return;
      ponto=this.local(meta);
    }
    d.way={x:ponto.x,z:ponto.z,viagem:{id,modo,alvo,rota}};
    this.navegar();
  }

  /** Remaining centreline samples, clipped to the GPS view. */
  guia:number[]=[];
  falta=0;
  sentido='';
  private nautica?: {id:string; p:Ponto; rota:Ponto[]};
  private navegar(){
    const d=this.g.dir,way=d?.way,guia=way?.viagem;
    if(this.guia.length)this.guia=[];this.sentido='';this.falta=0;
    if(!d||!way||!guia||this.bilhete)return;
    const {modo,id,alvo}=guia;
    if(modo==='onibus'||modo==='aviao')return;
    const p=this.posicao(),dest=regiao(id),me=this.base.cidade.id;
    const marcar=(u:Ponto)=>Object.assign(way,this.local(u));
    if(modo==='pilotando'||modo==='mar'){
      const [x,z]=dest.local.aeroporto;
      const q=modo==='mar'?porto(id):noMundo(id,alvo??{x,z});
      if(q){
        if(modo==='mar'&&(!this.nautica||this.nautica.id!==id||dist(p,this.nautica.p)>8)){
          this.nautica={id,p,rota:rotaMar(p,id)};
        }
        const rota=modo==='mar'&&this.nautica?.rota.length?this.nautica.rota:[q];
        marcar(rota[0]);
        let inicio:Ponto=p;
        this.guia=[this.pos.x,this.pos.z];
        for(const u of rota){
          const ponto=this.local(u);
          this.guia.push(ponto.x,ponto.z);
          this.falta+=dist(inicio,u);
          inicio=u;
        }
        if(this.falta<60&&id===me&&(modo==='mar'||p.y<50)){d.way=null;this.g.audio?.ui('chegada');}
      }
      return;
    }
    const entrada=acesso(me)[0],r=this.rampa,h=this.atual;
    const perto=dist(p,entrada);
    if(id===me&&!this.exterior&&(!r||r.m<6)&&!h){
      d.way=alvo??null;this.g.audio?.ui('chegada');return;
    }
    if(!h&&(!r||r.m<3&&perto>6)){
      marcar(entrada);
      return;
    }
    const a=this.guia;
    const por=(q:Ponto)=>{const b=this.local(q);a.push(b.x,b.z);};
    por(p);
    const via=(q:Passagem,m:number)=>{
      const fim=q.volta?0:TRECHO,delta=q.volta?-1:1;
      for(let k=m;Math.abs(fim-k)>24&&a.length<130;k+=24*delta)
        por(naRodovia(q.via,k,delta*4*Math.min(1,k/70,(TRECHO-k)/70)));
      if(a.length<130)por(naRodovia(q.via,fim));
    };
    const ramal=(rid:string,m:number,saindo:boolean)=>{
      const fim=saindo?regiao(rid).metrosAcesso:0,dir=saindo?1:-1;
      for(let k=m;Math.abs(fim-k)>10&&a.length<130;k+=dir*10)por(pontoAcesso(rid,k,dir*2*Math.min(k/35,1)));
      if(a.length<130)por(pontoAcesso(rid,fim));
    };
    let r0=r?.id??me;
    const plano=guia.rota;
    const rota=(de:string)=>{
      if(plano){
        const i=plano.cidades.findIndex(q=>q.id===de);
        if(i>=0)return plano.trechos.slice(i);
      }
      return caminho(de,id).trechos;
    };
    if(h&&(!r||h.d<r.d)){
      const {via:v,m}=h;
      const tre=plano?.trechos.find(q=>q.via===v);
      const volta=tre?.volta??(m+rota(v.a.id).length*TRECHO < TRECHO-m+rota(v.b.id).length*TRECHO);
      r0=volta?v.a.id:v.b.id;
      this.falta=volta?m:TRECHO-m;
      via({via:v,volta,de:volta?v.b:v.a,para:volta?v.a:v.b},m);
      this.sentido=v.numero+' → '+destino(r0).nome;
    }else if(r){
      if(id===r.id){
        this.falta=r.m;
        ramal(id,r.m,false);
      }else{
        this.falta=regiao(r.id).metrosAcesso-r.m;
        ramal(r.id,r.m,true);
      }
    }
    if(!r||r.id!==id||r0!==id||this.sentido){
      for(const q of rota(r0)){
        if(!this.sentido||a.length<8)this.sentido=q.via.numero+' → '+q.para.nome;
        if(a.length<130)via(q,q.volta?TRECHO:0);
        this.falta+=TRECHO;
      }
      this.falta+=dest.metrosAcesso;
      if(a.length<130)ramal(id,dest.metrosAcesso,false);
    }
    const i=Math.max(0,Math.min(a.length-2,r?10:14));
    way.x=a[i];way.z=a[i+1];
  }

  private localizar(p:Vec){
    const r=naRampa(p),h=naPista(p,68);
    this.rampa=r&&Math.abs(r.y-p.y)<6?r:undefined;
    this.atual=h&&Math.abs(h.y-p.y)<7&&(h.d<18||Math.min(h.m,TRECHO-h.m)<68)?h:undefined;
    if(this.atual&&this.rampa&&this.rampa.d<this.atual.d)this.atual=undefined;
    this.exterior=this.distante||!!this.atual||!!this.rampa&&this.rampa.m>12||
      Math.max(Math.abs(p.x-this.base.centro.x),Math.abs(p.z-this.base.centro.z))>this.base.local.tamanho/2;
  }
  private mover(nova:Ponto){
    const g=this.g,P=g.player,a=P.auto, dx=this.origem.x-nova.x,dz=this.origem.z-nova.z;
    this.origem=nova;
    if(a){
      const b=a.v.b;
      b.b.setTranslation({x:b.p.x+dx,y:b.p.y,z:b.p.z+dz},true);b.read();b.keep();
      a.sync(1);
      for(const pessoa of a.who)if(pessoa){pessoa.p.x+=dx;pessoa.p.z+=dz;}
    }else{
      const w=P.walker;
      w.place(w.p.x+dx,w.p.y,w.p.z+dz,w.yaw);
      P.me.p.x+=dx;P.me.p.z+=dz;
    }
    g.cam.deslocar(dx,dz);
    if(g.dir?.way){g.dir.way.x+=dx;g.dir.way.z+=dz;}
    this.t=0;
  }

  /** Preserve double precision in the world, while the tyres, waves and
   * camera only see a small number of kilometres in single precision. */
  private setor(p:Vec) {
    const g=this.g,d=g.dir!;
    const distancia=dist(p,this.base.centro);
    if(distancia>18000){
      const outra=REGIOES.find(r=>r!==this.base&&dist(p,r.centro)<21000);
      if(outra){
        const id=outra.cidade.id;
        if(g.pipe&&this.pedido!==id){
          this.pedido=id;
          outra.cidade.carrega().then(q=>{
            if(id===this.pedido)antecipar(grupos(id,q.dispensa,q.traz),g.preset.celular);
          }).catch(()=>{});
        }
        if(dist(outra.centro,p)<10500&&g.time>=this.proximaTentativa&&!d.run){
          const s={...d.snapshot(),cidade:id};
          if(s.mundo&&storeGame(s)){
            this.trocando=true;
            this.carregando=id;
            g.hud?.mudarCidade?.(id,true);
            return true;
          }
          g.hud?.toast(SAVE_ERROR,'','erro');
          this.proximaTentativa=g.time+12;
        }
      }
    }
    if(this.distante&&distancia<10500)this.mover(this.base.origem);
    else if(!this.distante&&distancia>15500||this.distante&&Math.hypot(this.pos.x-15000,this.pos.z)>5600)
      this.mover({x:p.x-15000,z:p.z});
    return false;
  }

  gravar(s:Save){
    const g=this.g,P=g.player,a=P.auto,d=g.dir!;
    delete s.mundo;
    if(P.me.down||d.run||d.quiet||s.moradia||s.chega||s.percurso||d.taxi.embarcado||g.embarcado)return;
    const bilhete=this.bilhete;
    const guia=d.way?.viagem;
    if(!a&&!this.exterior&&!guia&&!bilhete)return;
    if(a&&!bilhete&&(a.v.broken||P.me.seat!==0||a.gone||a.v.rail))return;
    const estado:Continuidade={p:this.posicao(),yaw:a?a.v.b.yaw():P.me.yaw};
    if(bilhete)estado.bilhete={...bilhete};
    else if(a)estado.veiculo=motorista(g,a);
    // A roadside stop is still part of a test drive. A save made on foot
    // resumes at the wheel so the loan isn't lost between two cities.
    else if(this.exterior&&P.lastAuto?.tag==='teste'){
      const ultimo=P.lastAuto;
      if(!ultimo.gone&&!ultimo.locked&&!ultimo.v.broken&&!ultimo.v.dead){
        const p=ultimo.v.b.p;
        estado.p={x:this.origem.x+p.x,y:p.y,z:this.origem.z+p.z};
        estado.yaw=ultimo.v.b.yaw();
        estado.veiculo=motorista(g,ultimo);
      }
    }
    if(guia){
      const {rota,...rest}=guia;
      estado.guia={...rest,cidades:rota?.trechos.length?rota.cidades.map(q=>q.id):undefined};
    }
    if(this.ultima)estado.cancela=this.ultima;
    s.mundo=estado;
  }
  // Import journeys saved by older builds once. They resume at the same
  // kilometre in normal play, without the retired travel screen.
  private migrar(s:Save){
    const p=s.percurso;
    if(!p)return;
    const rota=p.itinerario?itinerario(p.itinerario)!:caminho(p.de,p.para);
    const q=posicaoNaRota(rota,p.m,p.x),yaw=Math.PI-q.yaw;
    const c=p.carro,estado:Continuidade={p:{x:q.x,y:q.y+.14,z:q.z},yaw};
    if(c&&p.modo==='estrada'){
      estado.veiculo={...c,q:{x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},
        v:{x:Math.sin(yaw)*p.v,y:0,z:Math.cos(yaw)*p.v},w:{x:0,y:0,z:0},rpm:1350,placa:0,
        roubado:false,motor:true,rodas:[],amassados:[]};
      estado.guia={id:p.para,modo:p.modo,alvo:p.alvo,cidades:p.itinerario};
      const h=naPista(q);
      if(h){
        const m=h.m>50000?75000:25000;
        if(Math.abs(h.m-m)<80&&p.proxima>Math.floor(p.m/50000)){
          estado.cancela=h.via.numero+'/'+m+'/'+Number(rota.trechos.find(t=>t.via===h.via)?.volta);
        }
      }
    }else if(p.modo!=='estrada'){
      estado.bilhete={modo:p.modo,de:p.de,para:p.para,alvo:p.alvo,v:p.v,etapa:'linha',
        m:p.modo==='onibus'?regiao(p.de).metrosAcesso+p.m:p.m,ritmo:1};
    }
    s.mundo=estado;
    delete s.percurso;
  }
  restaurar(s:Save){
    this.trafego.fechar();
    this.migrar(s);
    this.linha?.fechar(); this.linha=undefined;
    this.carregando=undefined;this.trocando=false;this.origem=this.base.origem;
    this.coletor=0;this.aberta.clear();this.ultima=s.mundo?.cancela;
    if(this.ultima)this.aberta.add(this.ultima);
    this.t=0;this.atual=this.rampa=undefined;this.exterior=false;
    const m=s.mundo;
    if(!m)return;
    const g=this.g, p=m.p;
    if(dist(p,this.base.centro)>15500)this.origem={x:p.x-15000,z:p.z};
    const q={...this.local(p),y:p.y};
    this.localizar(p);
    if(m.bilhete)this.embarcar(m.bilhete);
    else if(m.veiculo){
      g.player.warp(q.x,q.y,q.z,m.yaw);
      restaurarVeiculo(g,m.veiculo,q);
    }else if(this.exterior)g.player.warp(q.x,q.y,q.z,m.yaw);
    this.pistas.atualizar(this.origem,this.aberta);
    if(m.guia){
      const {id,modo,alvo,cidades}=m.guia;
      this.guiar(id,modo,alvo,cidades?itinerario(cidades):undefined);
    }
  }
  embarcar(b:Bilhete){
    this.g.dir!.way=null;
    this.linha=new Linha(this.g,b);
  }

  private pedagio(dt:number){
    const g=this.g,d=g.dir!,a=g.player.auto,h=this.atual;
    if(this.coletor>0&&(this.coletor-=dt)<=0){
      d.near=null;
      g.hud?.prompt(null);
    }
    const m=h&&h.m>50000?75000:25000;
    if(!h||Math.abs(h.m-m)>140){
      this.ultima=undefined;this.aberta.clear();
      return;
    }
    const via=h.via, q=naRodovia(via,m);
    if(!a||!['carro','moto'].includes(a.kind))return;
    const b=a.v.b,sn=Math.sin(q.yaw),cs=Math.cos(q.yaw);
    const curso=b.f.x*sn-b.f.z*cs;
    const volta=curso<0,dir=volta?-1:1;
    const k=via.numero+'/'+m+'/'+Number(volta),dista=(m-h.m)*dir;
    if(this.bilhete){this.aberta.add(k);return;}
    const comprimento=a.v.model.L/2;
    if(this.ultima===k&&Math.abs(dista)<100)return;
    if(dista<-comprimento-1||dista>100||Math.abs(curso)<.45)return;
    const dono=propriedade(g,a),s=d.save;
    const tag=boleto(s.garage[dono],g.env.day);
    const km=m/1000,valor=8+((via.semente+km)%7);
    const praca={id:via.numero+'-'+km,via:via.numero,km,metros:m,valor};
    const pagar=()=>{
      if(this.ultima===k)return;
      s.money=g.player.money;
      if(!cobrar(s,dono,praca,tag.ativa,g.env.day)){
        g.hud?.toast(T('Dinheiro insuficiente','Not enough money','Dinero insuficiente'),money(valor),'erro');
        return;
      }
      g.player.money=s.money;this.aberta.add(k);this.ultima=k;
      this.coletor=0;d.near=null;g.hud?.prompt(null);
      g.audio?.ui('caixa');g.hud?.toast(tag.ativa?TAG:via.numero,money(valor),'salvo');
      d.store();
    };
    if(tag.ativa){
      if(dista<=comprimento+30)pagar();
      return;
    }
    // Bring the vehicle to rest just short of the arm, even when approaching
    // at speed. Reverse and steering remain available to leave the queue.
    const vao=dista-comprimento-2;
    const v=(b.v.x*sn-b.v.z*cs)*dir;
    const max=Math.sqrt(2*8*Math.max(0,vao));
    if(v>max){
      const reduz=(max-v)*dir;
      b.b.setLinvel({x:b.v.x+reduz*sn,y:b.v.y,z:b.v.z-reduz*cs},true);b.read();
    }
    if(vao<=10&&Math.abs(v)<2){
      this.coletor=.15;
      const name=fmt(T('Pagar pedágio · {v}','Pay toll · {v}','Pagar peaje · {v}'),{v:money(valor)});
      d.near={name,use:pagar};g.hud?.prompt(name);
      if(g.input.hits('interagir'))pagar();
    }
  }
  get noPedagio(){return this.coletor>0;}
  atualizar(dt:number) {
    const g=this.g,d=g.dir;
    if(this.trocando)return true;
    if(!d||d.quiet||!g.player)return false;
    const p=this.posicao();
    if(this.setor(p))return true;
    if((this.t-=dt)<=0||this.atual&&Math.abs(this.atual.m%50000-25000)<180){
      this.t=.08;this.localizar(p);
      this.navegar();
      if(!this.dentro&&!this.exterior&&!this.bilhete&&!d.run){
        const cidade=this.base.cidade;
        if(!d.save.visitadas.includes(cidade.id))d.save.visitadas.push(cidade.id);
        g.hud?.banner([cidade.nome,cidade.nome,cidade.nome],cidade.frase,'lugar');
        d.store();
      }
      this.dentro=!this.exterior;
    }
    this.pedagio(dt);
    this.trafego.atualizar(dt);
    this.pistas.atualizar(this.origem,this.trafego.abertas.size?new Set([...this.aberta,...this.trafego.abertas]):this.aberta);
    if(this.linha?.atualizar(dt)){
      this.linha.fechar();this.linha=undefined;this.exterior=false;d.store();
    }
    if((this.exterior||this.bilhete)&&(this.salvo+=dt)>12&&!d.run){this.salvo=0;d.store();}
    return false;
  }
  fechar(){
    this.pedido='';this.trafego.fechar();this.pistas.fechar();this.linha?.fechar();
  }
}
