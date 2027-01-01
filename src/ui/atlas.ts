// The world is measured in metres. A single pan/zoom transform covers the
// whole network, the road under the car and every street of the 28 towns.
import { num, tr } from '../core/i18n.ts';
import { clamp } from '../core/math.ts';
import { CIDADE } from '../world/map.ts';
import type { Destino, Modo } from '../world/cidades/index.ts';
import { REGIOES, EXTENSAO as B, acesso, cidadeNoPonto, naCidade, noMundo, porto, regiao, type Ponto } from '../world/mundo.ts';
import { RODOVIAS, TRECHO, caminho, sigla, type Caminho, type Rodovia } from '../world/rodovias.ts';
import { marcas, naRodovia, posicaoNaRota } from '../world/leito.ts';
import type { Rampa } from '../world/malha.ts';
import type { Chart } from './chart.ts';
import { desenharCidade, folha, folhasVisiveis, ruaProxima } from './folhas.ts';
import { button, h, icon } from './dom.ts';

type Escolha = (d: Destino, alvo?: Ponto) => void;
type Ret = { x: number; y: number; w: number; h: number };
export type Marco = { via:Rodovia; m:number };
type ModoMapa = Modo | 'mar' | 'pilotando';
const meio = { x:(B.x0+B.x1)/2, z:(B.z0+B.z1)/2 };
const total = RODOVIAS.length*TRECHO/1000;
const viasLocais=REGIOES.reduce((m,r)=>m+r.local.metros,0)/1000;
const acessos=REGIOES.reduce((m,r)=>m+r.metrosAcesso,0)/1000;
export const totalKM = () => num(total+viasLocais+acessos)+' km';
export const rodoviasKM = () => num(total)+' km';
export const cidadesKM = () => num(viasLocais,1)+' km';
export const acessosKM = () => num(acessos,1)+' km';
export function aeroporto(id:string) {
  const [x,z]=regiao(id).local.aeroporto;
  return noMundo(id,{x,z});
}
const fundo='#0d303b', creme='#e6f3e9', amarelo='#ffce47', laranja='#ff8651';
const costa = [
  [-377,-151],[-337,-163],[-306,-187],[-295,-245],[-246,-234],[-217,-218],
  [-182,-251],[-150,-219],[-106,-229],[-65,-202],[-28,-210],[7,-199],
  [55,-183],[84,-150],[78,-89],[92,-35],[82,12],[53,26],[27,24],[14,60],
  [10,99],[-30,112],[-67,156],[-111,154],[-143,212],[-180,225],[-199,197],
  [-208,162],[-246,135],[-260,75],[-274,32],[-280,-19],[-351,-32],[-347,-84],[-381,-96],
];
const entre=(x:number,y:number,w:number,h:number,m=0)=>x>=-m&&y>=-m&&x<=w+m&&y<=h+m;
const cabe=(a:Ret,b:Ret)=>a.x+a.w<b.x||b.x+b.w<a.x||a.y+a.h<b.y||b.y+b.h<a.y;
const regioes=REGIOES.map(r=>r.cidade);
const marcosVia = new Map(RODOVIAS.map(v=>[v,marcas(v)]));

export class Atlas {
  readonly cv = document.createElement('canvas');
  readonly el = h('div','atlas-mundo',this.cv);
  readonly c = this.cv.getContext('2d')!;
  private obs: ResizeObserver;
  private dpr=1;
  private pendente=0;
  private morto=false;
  private inicial=true;
  private escala=h('div','medida');
  private dica=h('div','dica-atlas');
  private sel?: Escolha;
  private rotulos: Ret[]=[];
  private linhas: {via:Rodovia; x:number; y:number; m:number; x1:number; y1:number; fim:number}[]=[];
  private area?: {de:string; para:string; modo:ModoMapa; rota?:Caminho; rumo?:Ponto[]};
  private pos?: Ponto;
  private rumo?:number;
  private ate?: Ponto;
  private anterior?: number;
  private panoramica=true;
  exterior=false;
  trechoAtual?:Marco;
  rampaAtual?:Rampa;
  chart?: Chart;
  local?: (x:number, y:number, p:Ponto)=>void;
  depois?: ()=>void;
  aoPassar?: (x:number,y:number)=>void;
  trecho?: (q:Marco)=>void;
  W=1; H=1; k=.001;
  centro={...meio};
  constructor(pega?: Escolha) {
    this.sel=pega;
    const mais=button('+',()=>this.zoom(1.9)),menos=button('−',()=>this.zoom(1/1.9));
    mais.setAttribute('aria-label',tr(['Aproximar','Zoom in','Acercar']));
    menos.setAttribute('aria-label',tr(['Afastar','Zoom out','Alejar']));
    const tudo=button(icon('globo'),()=>this.tudo(),'tudo');
    tudo.setAttribute('aria-label',tr(['Mapa do Brasil','Map of Brazil','Mapa de Brasil']));
    this.el.append(h('div','controles-atlas',mais,menos,tudo),this.escala,this.dica);
    this.dica.hidden=true;
    this.cv.setAttribute('aria-label',tr(['Mapa do Brasil','Map of Brazil','Mapa de Brasil'])+' · '+totalKM());
    this.cv.setAttribute('role','img');
    this.cv.dataset.cidades=String(REGIOES.length);
    this.cv.dataset.km=String(total);
    this.cv.dataset.urbano=String(viasLocais);
    this.cv.dataset.acessos=String(acessos);
    this.cv.dataset.total=String(total+viasLocais+acessos);
    this.obs=new ResizeObserver(()=>this.tamanho());
    this.obs.observe(this.cv);
    this.gestos();
  }
  fechar() {
    this.morto=true; this.obs.disconnect(); cancelAnimationFrame(this.pendente);
    folhasVisiveis(this.atualizar);
    this.cv.width=this.cv.height=1;
  }
  tamanho() {
    const w=this.cv.clientWidth,h=this.cv.clientHeight;
    if(!w||!h)return;
    this.dpr=Math.min(devicePixelRatio||1,2);
    this.W=w;this.H=h;
    const width=Math.round(w*this.dpr),height=Math.round(h*this.dpr);
    if(this.cv.width!==width)this.cv.width=width;
    if(this.cv.height!==height)this.cv.height=height;
    if(this.panoramica)this.k=this.minimo();
    else this.k=clamp(this.k,this.minimo(),3.2);
    this.inicial=false;
    this.pintar();
  }
  private minimo(){return Math.min(this.W/(B.x1-B.x0),this.H/(B.z1-B.z0));}
  tela(p:Ponto):[number,number] { return [(p.x-this.centro.x)*this.k+this.W/2,(p.z-this.centro.z)*this.k+this.H/2]; }
  mundo(x:number,y:number):Ponto {return {x:this.centro.x+(x-this.W/2)/this.k,z:this.centro.z+(y-this.H/2)/this.k};}
  tudo(){
    this.panoramica=true; this.k=this.minimo();this.centro={...meio};
    this.atualizar();
  }
  ver(p:Ponto, k:number) {
    this.panoramica=false; this.centro={...p};this.k=clamp(k,this.minimo(),3.2);
    this.atualizar();
  }
  cidade(id:string){
    const r=regiao(id);
    this.ver(r.centro,Math.max(.09,Math.min(this.W,this.H)*.95/r.local.tamanho));
  }
  mover(dx:number,dy:number) {
    this.centro.x+=dx/this.k; this.centro.z+=dy/this.k;
    this.panoramica=false;
    this.atualizar();
  }
  zoom(f:number, x=this.W/2, y=this.H/2) {
    const p=this.mundo(x,y);
    if(f<1&&this.k*f<=this.minimo()*1.001){this.tudo();return;}
    this.k=clamp(this.k*f,this.minimo(),3.2);
    this.centro={x:p.x-(x-this.W/2)/this.k,z:p.z-(y-this.H/2)/this.k};
    this.panoramica=false; this.atualizar();
  }
  foco(d:Destino|null, modo:ModoMapa='estrada', rota?:Caminho, alvo?:Ponto, rumo?:Ponto[]){
    const de=rota?.cidades[0].id??CIDADE.id;
    this.area=d?{de,para:d.id,modo,rumo,rota:modo==='navio'||modo==='mar'||rumo?undefined:rota??caminho(de,d.id)}:undefined;
    this.ate=alvo&&d?noMundo(d.id,alvo):undefined;
    this.anterior=undefined;
    this.atualizar();
  }
  jogador(p:Ponto,rumo?:number){this.pos=p;this.rumo=rumo;this.atualizar();}
  posicao(m:number,lateral=0){
    const rota=this.area?.rota;
    if(!rota?.trechos.length||m===this.anterior)return;
    this.anterior=m;
    const pos=posicaoNaRota(rota,m,lateral);
    this.jogador(pos,pos.yaw);
  }
  atualizar=()=>{
    if(this.morto||this.pendente)return;
    this.pendente=requestAnimationFrame(()=>{this.pendente=0;this.pintar();});
  };
  private gestos(){
    const cv=this.cv, dedos=new Map<number,Ponto>();
    let mov=0;
    cv.addEventListener('pointerdown',e=>{
      cv.setPointerCapture(e.pointerId);dedos.set(e.pointerId,{x:e.clientX,z:e.clientY});
      mov=dedos.size>1?99:0;this.dica.hidden=true;
    });
    cv.addEventListener('pointermove',e=>{
      const p=dedos.get(e.pointerId);
      if(!p){
        if(!dedos.size&&e.pointerType==='mouse')this.passar(e.offsetX,e.offsetY);
        return;
      }
      const dx=e.clientX-p.x,dy=e.clientY-p.z;
      mov+=Math.hypot(dx,dy);
      if(dedos.size>1){
        const outro=[...dedos.values()].find(q=>q!==p)!,b=cv.getBoundingClientRect();
        const ant=Math.hypot(outro.x-p.x,outro.z-p.z),d=Math.hypot(outro.x-e.clientX,outro.z-e.clientY);
        if(ant>3&&d>3)this.zoom(d/ant,(p.x+outro.x)/2-b.left,(p.z+outro.z)/2-b.top);
        this.mover(-dx/2,-dy/2);
      }else if(mov>5)this.mover(-dx,-dy);
      p.x=e.clientX;p.z=e.clientY;
    });
    const fim=(e:PointerEvent)=>{
      if(!dedos.delete(e.pointerId))return;
      if(e.type==='pointerup'&&!dedos.size&&mov<=5)this.escolher(e.offsetX,e.offsetY);
    };
    for(const tipo of ['pointerup','pointercancel','lostpointercapture'] as const)cv.addEventListener(tipo,fim);
    cv.addEventListener('pointerleave',()=>{this.dica.hidden=true;this.aoPassar?.(-999,-999);});
    cv.addEventListener('wheel',e=>{
      e.preventDefault();this.dica.hidden=true;
      this.zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:1),-400,400)*.0033),e.offsetX,e.offsetY);
    },{passive:false});
    cv.addEventListener('dblclick',e=>{const d=this.perto(e.offsetX,e.offsetY);if(d)this.cidade(d.id);else this.zoom(2.3,e.offsetX,e.offsetY);});
  }
  private pino(id:string){
    return !this.exterior&&this.pos&&this.anterior===undefined&&id===CIDADE.id?this.pos:acesso(id)[0];
  }
  private perto(x:number,y:number){
    const r=cidadeNoPonto(this.mundo(x,y));
    if(r)return r.cidade;
    if(this.k>.055)return;
    let melhor:Destino|undefined,dist=22;
    for(const d of regioes) {
      const [u,v]=this.tela(this.pino(d.id)),t=Math.hypot(x-u,y-v);
      if(t<dist){melhor=d;dist=t;}
    }
    return melhor;
  }
  private km(x:number,y:number) {
    let melhor:Marco|undefined,d=13;
    for(const s of this.linhas) {
      const dx=s.x1-s.x,dy=s.y1-s.y;
      const t=clamp(((x-s.x)*dx+(y-s.y)*dy)/(dx*dx+dy*dy||1),0,1);
      const dist=Math.hypot(s.x+t*dx-x,s.y+t*dy-y);
      if(dist<d){melhor={via:s.via,m:s.m+t*(s.fim-s.m)};d=dist;}
    }
    return melhor;
  }
  escolher(x:number,y:number){
    const p=this.mundo(x,y),d=this.perto(x,y);
    if(d?.id===CIDADE.id&&this.local&&this.k>.055){this.local(x,y,naCidade(d.id,p));return;}
    if(d) {
      if(this.sel)this.sel(d,this.k>.055?naCidade(d.id,p):undefined);
      else this.cidade(d.id);
      return;
    }
    const q=this.km(x,y);
    if(q&&this.trecho){this.trecho(q);return;}
    if(q||this.k<.055)this.zoom(2.3,x,y);
  }
  private passar(x:number,y:number){
    this.aoPassar?.(x,y);
    const d=this.perto(x,y),q=!d&&this.km(x,y);
    let nome=d&&this.k<.055?d.nome:'';
    if(d&&this.k>=.055&&(!this.local||d.id!==CIDADE.id))nome=ruaProxima(d.id,naCidade(d.id,this.mundo(x,y)),12/this.k)??'';
    if(q)nome=q.via.numero+'  ·  km '+num(q.m/1000,1);
    this.dica.hidden=!nome;this.cv.style.cursor=d||q?'pointer':'grab';
    if(nome){
      this.dica.textContent=nome;
      this.dica.style.left=clamp(x,75,this.W-75)+'px';
      this.dica.style.top=Math.max(y-12,36)+'px';
    }
  }
  /** Draw only the remaining portion of the road under the car. The
   * reference city can be on either side after changing direction. */
  private restante(rota:Caminho, trecho:Marco){
    const {via,m}=trecho, inicial=rota.trechos[0];
    const rumo=inicial?.via===via?inicial.para:rota.cidades[0];
    const frente=rumo===via.b;
    const p=new Path2D();
    for(const s of this.linhas){
      if(s.via!==via||(frente?s.fim<=m:s.m>=m))continue;
      const t=clamp((m-s.m)/(s.fim-s.m),0,1);
      const x=s.x+(s.x1-s.x)*t, y=s.y+(s.y1-s.y)*t;
      if(frente){p.moveTo(x,y);p.lineTo(s.x1,s.y1);}
      else {p.moveTo(s.x,s.y);p.lineTo(x,y);}
    }
    return p;
  }
  private base(){
    const {c,k,W,H}=this;
    c.fillStyle=fundo;c.fillRect(0,0,W,H);
    const contorno=new Path2D();
    const pts=costa.map(([x,z])=>this.tela({x:x*1000,z:z*1000}));
    for(let i=0;i<=pts.length;i++){
      const [x,y]=pts[i%pts.length],[a,b]=pts[(i+1)%pts.length];
      if(!i)contorno.moveTo((x+a)/2,(y+b)/2);
      else contorno.quadraticCurveTo(x,y,(x+a)/2,(y+b)/2);
    }
    c.strokeStyle='#20515b'; c.lineWidth=12; c.stroke(contorno);
    c.strokeStyle='#487b77'; c.lineWidth=2; c.stroke(contorno);
    const g=c.createLinearGradient(0,0,W*.5,H);
    g.addColorStop(0,'#18554e');g.addColorStop(1,'#20464c');
    c.fillStyle=g;c.fill(contorno);
    // Metric graticule and a scale that remain aligned during pan and zoom.
    const passo=10**Math.floor(Math.log10(110/k));
    const medida=[1,2,5,10].map(x=>x*passo).filter(x=>x*k<=110).at(-1)!;
    const tam=medida*k;
    const [ox,oy]=this.tela({x:0,z:0});
    c.lineWidth=.7;c.strokeStyle='#b4e3cf1a';c.beginPath();
    for(let x=ox%tam;x<W;x+=tam){c.moveTo(x,0);c.lineTo(x,H);}
    for(let y=oy%tam;y<H;y+=tam){c.moveTo(0,y);c.lineTo(W,y);}
    c.stroke();
    this.escala.style.width=tam+'px';
    this.escala.textContent=medida>=1000?num(medida/1000)+' km':num(medida)+' m';
  }
  private rotulo(x:number,y:number,n:string,cor:string,tam:number,caixa=''){
    const {c,W,H}=this;
    if(!n||!entre(x,y,W,H))return;
    c.font='700 '+tam+'px Barlow, sans-serif';
    const w=c.measureText(n).width+10,h=tam+6, r={x:x-w/2,y:y-h/2,w,h};
    if(r.x<1||r.x+w>W-1||r.y<1||r.y+h>H-1||this.rotulos.some(q=>!cabe(q,r)))return;
    this.rotulos.push(r);
    c.textAlign='center';c.textBaseline='middle';
    if(caixa){
      c.fillStyle=caixa;c.beginPath();c.roundRect(r.x,r.y,w,h,4);c.fill();
    }else{
      c.strokeStyle='#0a3038ca';c.lineWidth=3.8;c.strokeText(n,x,y);
    }
    c.fillStyle=cor;c.fillText(n,x,y);
  }
  private cidades(){
    const {c,W,H,k}=this;
    const perto=k<.008?[]:REGIOES.filter(r=>entre(...this.tela(r.centro),W,H,r.local.tamanho*k/2+2));
    folhasVisiveis(this.atualizar,new Set(perto.map(r=>r.cidade.id)));
    for(const r of perto){
      const [x,y]=this.tela(r.centro),s=r.local.tamanho*k;
      if(r.cidade.id===CIDADE.id&&this.chart) {
        c.drawImage(this.chart.cv,x-s/2,y-s/2,s,s);
        continue;
      }
      const f=folha(r.cidade.id);
      if(!f) {this.rotulo(x,y,r.cidade.nome,creme,14);continue;}
      const [u,v]=this.tela(r.origem);
      desenharCidade(c,r,f,{x:u,z:v},k);
      if(k>.063){
        for (const [a,b,n] of f.dados.bairros)this.rotulo(u+a*k,v+b*k,n,creme,clamp(k*20,11,18));
        if(k>.4)for(const [a,b,n] of f.dados.pontos)this.rotulo(u+a*k,v+b*k,n,'#fffad2',12,'#142e3ac9');
      }
    }
  }
  private pista(v:Rodovia) {
    const {W,H,k}=this, pontos=marcosVia.get(v)!;
    const traco = new Path2D();
    // Country views only need the km samples. Never rotate dozens of
    // detailed road profiles through the driving cache while panning.
    const geral=k<.014||Math.max(W,H)>k*100000||Math.min(W,H)>k*66000;
    const passo=geral?1000:k<.025?250:k<.07?100:k<.38?50:10;
    let anterior=-1;
    for(let i=0;i<pontos.length-2;i+=2){
      const [ax,ay]=this.tela({x:pontos[i],z:pontos[i+1]});
      if(!entre(ax,ay,W,H,k*1010+8))continue;
      const m=i*500;
      let x=ax,y=ay;
      if(passo<1000)[x,y]=this.tela(naRodovia(v,m));
      if(anterior!==m)traco.moveTo(x,y);
      for(let d=passo;d<=1000;d+=passo){
        const [x1,y1]=this.tela(passo<1000?naRodovia(v,m+d):{x:pontos[i+2],z:pontos[i+3]});
        traco.lineTo(x1,y1);
        this.linhas.push({via:v,x,y,m:m+d-passo,x1,y1,fim:m+d});
        x=x1;y=y1;
      }
      anterior=m+1000;
    }
    return anterior<0?null:traco;
  }
  private estradas(){
    const {c,k,area:a,trechoAtual}=this;
    const ativas=new Set(a?.rota?.trechos.map(t=>t.via));
    const vias=RODOVIAS.map(v=>({v,traco:this.pista(v),ativa:ativas.has(v)&&v!==trechoAtual?.via}));
    const pistas=vias.slice();
    if(trechoAtual&&a?.rota)pistas.push({v:trechoAtual.via,traco:this.restante(a.rota,trechoAtual),ativa:true});
    const reta = a?.modo==='navio';
    for(const realce of [false,true])for(const {traco,ativa} of pistas){
      if(!traco||ativa!==realce)continue;
      const w=Math.max(ativa?3.6:k<.001?1.4:2.3,k*23);
      c.lineWidth=w+(ativa?2.8:1.6);c.strokeStyle=ativa?'#0c2a31':'#0d323fa3';c.stroke(traco);
      c.strokeStyle=ativa?amarelo:k>.025?'#f5c788':'#8ec1b3';c.lineWidth=w;
      if(ativa&&a?.modo==='aviao')c.setLineDash([7,4]);
      c.stroke(traco);c.setLineDash([]);
      if(k>.22){
        c.lineWidth=Math.max(.8,k*.9);c.strokeStyle='#355958';c.stroke(traco);
      }
    }
    if(reta){
      const [x,y]=this.tela(regiao(a.de).saida), [u,v]=this.tela(regiao(a.para).saida);
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+u)/2-(v-y)*.36,(y+v)/2+(u-x)*.36,u,v);
      c.strokeStyle=amarelo;c.lineWidth=3;c.setLineDash([7,5]);c.stroke();c.setLineDash([]);
    }
    if(k<.0018)return;
    for(const {v,traco,ativa} of vias) {
      if(!traco)continue;
      const pts=marcosVia.get(v)!,passo=k<.004?100:k<.018?20:k<.125?5:1;
      for(let km=passo===100?50:passo===20?10:passo;km<100;km+=passo) {
        const [x,y]=this.tela({x:pts[2*km],z:pts[2*km+1]});
        if(km===25||km===75)continue;
        if(k>.055&&cidadeNoPonto({x:pts[2*km],z:pts[2*km+1]}))continue;
        const nome=k<.018?v.numero:v.numero+'  ·  km '+km;
        this.rotulo(x,y-(k<.018?0:Math.max(15,14*k+8)),nome,ativa?fundo:creme,11,ativa?amarelo:'#103847');
      }
      if(k<.003)continue;
      for(const km of [25,75]) {
        const [x,y]=this.tela({x:pts[2*km],z:pts[2*km+1]});
        if(!entre(x,y,this.W,this.H,8))continue;
        c.fillStyle='#112e3c';c.fillRect(x-6,y-6,12,12);c.fillStyle='#fdf6c6';c.fillRect(x-4,y-4,8,8);
        if(k>.006)this.rotulo(x,y-18,tr(['Pedágio','Toll','Peaje'])+' · km '+km,creme,11,'#103847');
      }
    }
  }
  /** Every local approach follows the actual road to its junction. Only
   * the entry and destination legs use it on a multi-city itinerary. */
  private acessos(){
    const {c,k,W,H,area}=this;
    for(const r of REGIOES){
      const id=r.cidade.id,pontos=acesso(id), [x,y]=this.tela(pontos[0]);
      if(!entre(x,y,W,H,r.metrosAcesso*k+20))continue;
      const destino=area?.para===id, origem=area?.de===id&&!this.trechoAtual;
      const ativa=area?.rota&&(origem||destino);
      const rampa=this.rampaAtual;
      const parcial=ativa&&rampa?.id===id;
      const traca=(inicio:Ponto,de:number,fim:number,destaque:boolean)=>{
        c.beginPath();c.moveTo(...this.tela(inicio));
        const inc=de<fim?1:-1;
        for(let i=de;i!==fim;i+=inc)c.lineTo(...this.tela(pontos[i]));
        const w=Math.max(destaque?3.5:k<.001?1.4:2.2,k*10);
        c.strokeStyle='#0c2a31';c.lineWidth=w+(destaque?2.5:1.4);c.stroke();
        c.strokeStyle=destaque?amarelo:k>.025?'#f5c788':'#8ec1b3';c.lineWidth=w;c.stroke();
        if(k>.24){
          c.setLineDash([3*k,4*k]);c.lineWidth=1;c.strokeStyle='#355958';c.stroke();c.setLineDash([]);
        }
      };
      traca(pontos[0],1,pontos.length,!!ativa&&!parcial);
      if(parcial&&rampa&&this.pos)traca(this.pos,destino?rampa.i:rampa.i+1,destino?-1:pontos.length,true);
      if(k>.055&&entre(x,y,W,H,6)){
        if(!this.local||id!==CIDADE.id)this.marca(pontos[0],ativa?amarelo:'#a1f1cf');
        this.rotulo(x,y-24,tr(['Saída de carro','Road exit','Salida en auto']),creme,12,'#115044');
      }
    }
  }
  private orientacao(){
    const {area,c,k}=this;
    if(!area?.rumo)return;
    const ate=area.rumo.at(-1)!;
    c.beginPath();c.moveTo(...this.tela(area.rumo[0]));
    for(const p of area.rumo.slice(1))c.lineTo(...this.tela(p));
    c.setLineDash([8,6]);c.lineWidth=5;c.strokeStyle='#082d39';c.stroke();
    c.lineWidth=2.6;c.strokeStyle=amarelo;c.stroke();c.setLineDash([]);
    if(k>.055){
      this.marca(ate,amarelo);
      const [x,y]=this.tela(ate);
      if(!this.ate||area.modo==='mar')
        this.rotulo(x,y-23,tr(area.modo==='mar'?['Porto','Port','Puerto']:['Aeroporto','Airport','Aeropuerto']),creme,12,'#115044');
    }
  }
  private pinos(){
    const {c,W,H,k,area:a}=this;
    if(k>.055)return;
    const de=a?.de??CIDADE.id;
    const raio=clamp(k*11600,7,13), tam=clamp(raio*1.12,8,13);
    const locais=REGIOES.filter(r=>entre(...this.tela(this.pino(r.cidade.id)),W,H,raio));
    for(const r of locais){
      const [x,y]=this.tela(this.pino(r.cidade.id));
      this.rotulos.push({x:x-raio,y:y-raio,w:2*raio,h:2*raio});
      const d=r.cidade, origem=!this.exterior&&d.id===de, fim=d.id===a?.para;
      c.fillStyle=fim?amarelo:origem?laranja:creme;
      c.strokeStyle=fim?'#fff':a?.rota?.cidades.includes(d)?amarelo:fundo;
      c.lineWidth=fim?2.1:1.5;
      c.beginPath();c.arc(x,y,raio,0,Math.PI*2);c.fill();c.stroke();
      c.fillStyle=fundo;c.textAlign='center';c.textBaseline='middle';c.font='bold '+tam+'px "Barlow Condensed", sans-serif';
      c.fillText(sigla(d),x,y+.6);
    }
    for(const r of locais) {
      const [x,y]=this.tela(this.pino(r.cidade.id)),d=r.cidade;
      const cor=d.id===a?.para?amarelo:d.id===de&&!this.exterior?'#ffbf99':creme;
      if(k>.0015||d.id===de||d.id===a?.para)this.rotulo(x,y+raio+11,d.nome,cor,clamp(k*3800,11,15));
    }
  }
  private marca(p:Ponto,cor:string){
    const [x,y]=this.tela(p),c=this.c;
    if(!entre(x,y,this.W,this.H,12))return;
    c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.fillStyle=cor+'45'; c.fill();
    c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fillStyle=cor;c.strokeStyle=fundo;c.lineWidth=2.5;c.fill();c.stroke();
  }
  pintar(){
    if(this.morto||this.inicial||!this.el.isConnected)return;
    const {c,dpr,k}=this;
    this.centro.x=clamp(this.centro.x,B.x0,B.x1);
    this.centro.z=clamp(this.centro.z,B.z0,B.z1);
    this.linhas=[];this.rotulos=[];
    c.setTransform(dpr,0,0,dpr,0,0);
    c.save(); c.lineJoin='round'; c.lineCap='round';
    this.base();
    // At street scale show the real streets above the regional layer.
    // The only surface entrance is the existing sign at the interchange.
    if(k>.055){this.estradas();this.cidades();}
    else {this.cidades();this.estradas();}
    this.acessos();
    this.orientacao();
    this.pinos();
    if(this.pos&&(this.anterior!==undefined||this.exterior)){
      this.marca(this.pos,this.exterior?laranja:'#ffffff');
      if(this.rumo!==undefined){
        c.save();c.translate(...this.tela(this.pos));c.rotate(this.rumo);
        c.beginPath();c.moveTo(0,-11);c.lineTo(-6,6);c.lineTo(0,4);c.lineTo(6,6);c.closePath();
        c.lineWidth=2.4;c.strokeStyle=fundo;c.fillStyle=this.exterior?laranja:'#fff';c.stroke();c.fill();c.restore();
      }
    }
    if(this.ate&&k>.04)this.marca(this.ate,amarelo);
    c.restore();
    this.depois?.();
  }
}
