// Gantries, kilometre posts and toll booths in the regular world renderer.
import { BufferAttribute, CanvasTexture, Color, Mesh, type ShaderMaterial } from 'three';
import type { V3 } from '../core/math.ts';
import { pracas, TAG } from '../game/pedagio.ts';
import { caminho, TRECHO, vizinhas, type Rodovia } from '../world/rodovias.ts';
import type { Destino } from '../world/cidades/index.ts';
import { naRodovia } from '../world/leito.ts';
import { acesso } from '../world/mundo.ts';
import { mats } from './materials.ts';
import type { Pipeline } from './pipeline.ts';
import { MalhaVia } from './viagem/obras.ts';

export interface Secao { x:number; y:number; z:number; yaw:number; m:number }
export const local = (p:Secao,l:number,h=0,d=0):V3 => {
  const c=Math.cos(p.yaw), s=Math.sin(p.yaw);
  return [p.x+l*c+d*s, p.y+h, p.z+l*s-d*c];
};
type Painel={ p:Secao; l:number; h:number; w:number; altura:number; linha:string; titulo:string; fundo:string; limite?:number };
type Tranca={id:string; hastes:Mesh[]; luz:Mesh; p:Secao; aberta?:boolean; andamento:number; tempo:number};
const verso=(p:Secao)=>({...p,yaw:p.yaw+Math.PI});
const verde='#00634b', azul='#064685';
const preco=(via:Rodovia,m:number)=>{
  const q=pracas(caminho(via.a.id,via.b.id));
  return 'R$ '+q[m>50000?1:0].valor+',00';
};

/** Three linked sections fold under the roof. The first visible frame
 * after resuming a drive shows the persisted state, without a new charge. */
export function articular(t:Tranca,aberta:boolean,agora:number) {
  const destino=aberta?1:0;
  if(t.aberta===undefined)t.andamento=destino;
  const dt=Math.max(0,agora-t.tempo);
  t.tempo=agora;
  if(t.aberta===aberta&&t.andamento===destino)return;
  t.aberta=t.luz.visible=aberta;
  t.andamento=aberta?Math.min(1,t.andamento+dt*3.55):Math.max(0,t.andamento-dt*1.4);
  const k=t.andamento,a=1.54*k*k*(3-2*k);
  for(let i=0;i<t.hastes.length;i++){
    const h=t.hastes[i];
    h.rotation.set(0,-t.p.yaw,i===1?a:-a,'YXZ');
    h.position.set(...local(t.p,11.2-3.68*i*Math.cos(a),1.25+(i%2)*3.68*Math.sin(a)));
  }
}

/** Faces share a single sheet per road chunk. Removing that chunk releases
 * the canvas, its material and its texture along with the sign geometry. */
export class Sinais {
  private paineis:Painel[]=[];
  readonly trancas:Tranca[]=[];
  readonly metal=new MalhaVia();
  readonly lampadas:V3[]=[];

  private apoio(p:Secao,l:number,h:number){
    const b=this.metal;
    b.coluna(...local(p,l,-.07),.37,.285,h+.15,0x65757c,8);
    b.coluna(...local(p,l,-.07),.49,.43,.82,0x9c9a91,8);
    b.coluna(...local(p,l,.75),.42,.40,.26,0xffb436,8);
    b.coluna(...local(p,l,1.01),.40,.39,.20,0x242c35,8);
  }

  /** Tapered galvanised poles alternate across the two shoulders. */
  poste(p:Secao,l:number) {
    const b=this.metal, lado=Math.sign(l);
    const arm=Math.abs(l)>6?3.4:2.18;
    b.coluna(...local(p,l),.159,.084,9.35,0x808b92,6);
    b.coluna(...local(p,l),.22,.19,1.08,0x616968,6);
    b.caixa(...local(p,l-lado*arm/2,9.25),arm,.13,.13,0x8a999e,p.yaw);
    b.caixa(...local(p,l-lado*arm,9.22),1.24,.21,.49,0x4f5b63,p.yaw);
    b.caixa(...local(p,l-lado*arm,9.10),1.1,.044,.41,0xfff4d6,p.yaw);
    this.lampadas.push(local(p,l-lado*arm,9));
  }

  limite(p:Secao,volta:boolean,limite:number,raio=12){
    const q=volta?verso(p):p,l=raio-.54;
    this.metal.coluna(...local(q,l),.061,.061,2.92,0xbec4c3,8);
    this.paineis.push({p:q,l,h:2.62,w:1.56,altura:1.56,linha:'',titulo:'',fundo:'#fff',limite});
  }

  /** Reflective road studs and chevrons fixed to the outside of a curve.
   * Sample the angle, so the boards point into the actual bend. */
  balizar(a:Secao,p:Secao){
    const b=this.metal;
    if(p.m%20===0){
      for(const l of [-9.36,0,9.36]){
        const x=l-.08,y=l+.08;
        b.quad(local(p,x,.025,-.08),local(p,y,.025,-.08),
          local(p,y,.025,.08),local(p,x,.025,.08),l===0?0xffcd42:0xececd7);
      }
    }
    const curva=p.yaw-a.yaw;
    if(p.m%40!==0||Math.abs(curva)<.006)return;
    const lado=curva>0?-1:1;
    b.coluna(...local(p,11.44*lado),.056,.056,1.86,0x8e9391,6);
    for(const [s,q] of [[lado,p],[-lado,verso(p)]] as const){
      const vert=(x:number,y:number,d:number)=>local(q,(11.44+x)*s,2.04+y,-d);
      b.quad(vert(-.49,-.68,.02),vert(.49,-.68,.02),vert(.49,.68,.02),vert(-.49,.68,.02),0xf4b517);
      for(const j of [-1,1])
        b.quad(vert(-.39,0,.06),vert(-.01,0,.06),vert(.41,j*.59,.06),vert(.04,j*.59,.06),0x192129);
    }
  }

  /** Show the turn relative to this particular approach, not map north. */
  trevo(p:Secao,cidade:Destino,volta:boolean,via?:Rodovia){
    const q=volta?verso(p):p, r=via?11.66:4.76, b=this.metal;
    const opcoes=vizinhas(cidade.id).filter(t=>t.via!==via).map(t=>{
      const a=naRodovia(t.via,t.volta?TRECHO:0).yaw+(t.volta?Math.PI:0);
      return {a,via:t.via.numero,nome:t.para.nome};
    });
    if(via){
      const v=acesso(cidade.id),a=v.at(-1)!,d=v.at(-2)!;
      opcoes.push({a:Math.atan2(d.x-a.x,a.z-d.z),via:'CENTRO',nome:cidade.nome});
    }
    const lista=opcoes.map(o=>({...o,t:Math.atan2(Math.sin(o.a-q.yaw),Math.cos(o.a-q.yaw))})).sort((a,b)=>a.t-b.t);
    // One panel per exit over two or three bays. Keep every arrow readable
    // and never put posts between lanes or above a passenger vehicle.
    const colunas=Math.min(via?3:2,lista.length), largura=via?7.75:6.65;
    const linhas=Math.ceil(lista.length/colunas);
    for(const s of [-1,1])this.apoio(q,r*s,5.5+linhas*1.92);
    const l=Math.max(colunas*largura,2*r)+.56;
    for(const y of [5.6,5.4+linhas*1.92])b.caixa(...local(q,0,y),l,.4,.18,0x687479,q.yaw);
    for(let i=0;i<lista.length;i++){
      const o=lista[i],linha=i%linhas,coluna=Math.floor(i/linhas);
      const x=(coluna-(colunas-1)/2)*largura,y=4.54+(linhas-linha)*1.92;
      const seta=Math.abs(o.t)<.42?'↑':o.t>0?'↗':'↖';
      const w=largura-.10,h=1.86;
      b.caixa(...local(q,x,y,-.135),w,h,.11,0x596668,q.yaw);
      this.paineis.push({p:q,l:x,h:y,w,altura:h,linha:o.via+'  •  200 m',titulo:o.t<0?seta+'  '+o.nome:o.nome+'  '+seta,fundo:o.via==='CENTRO'?azul:verde});
    }
  }

  /** The local street crosses the mouth of the motorway ramp. Cantilever
   * both boards over its corners, leaving the first 15 m clear to turn. */
  saida(p:Secao) {
    const b=this.metal;
    for(const s of [-1,1]){
      const l=s*4.78;
      b.coluna(...local(p,l,-.3,16),.16,.13,7.72,0xa9afae);
      b.caixa(...local(p,l,7.26,9.72),.24,.26,12.82,0xaeb9b9,p.yaw);
      const [x,y,z]=local(p,l,0,5.95);
      const q={...p,x,y,z,yaw:p.yaw-s*Math.PI/2};
      b.caixa(...local(q,0,6.27,-.11),5.4,2,.17,0x697672,q.yaw);
      this.paineis.push({p:q,l:0,h:6.27,w:5.4,altura:2,linha:'SAÍDA',
        titulo:s>0?'Rodovias  →':'←  Rodovias',fundo:verde});
    }
    b.caixa(...local(p,0,7.26,5.95),9.7,.28,.18,0xaeb9b9,p.yaw);
    const [x,y,z]=local(p,0,0,5.95);
    b.caixa(...local(p,0,6.27,5.84),8.9,2,.17,0x697672,p.yaw);
    this.paineis.push({p:{...p,x,y,z},l:0,h:6.27,w:8.9,altura:2,
      linha:'SAÍDA',titulo:'Rodovias  ↑',fundo:verde});
  }

  arco(p:Secao,raio:number,saida:string,nome:string,volta:string,retorno:string) {
    const b=this.metal;
    for(const s of [-1,1])this.apoio(p,s*(raio-.26),8.63);
    for(const h of [5.94,8.26])b.caixa(...local(p,0,h),raio*2,.45,.24,0x58666a,p.yaw);
    const w=raio===5?8.52:17.52,altura=raio===5?2.7:3.68;
    for(const [frente,linha,titulo] of [[p,saida,nome],[verso(p),volta,retorno]] as const) {
      b.caixa(...local(frente,0,7.24,-.165),w,altura,.064,0x616865,p.yaw);
      this.paineis.push({p:frente,l:0,h:7.24,w,altura,linha,titulo,fundo:linha==='CENTRO'?azul:verde});
      this.lampadas.push(local(frente,0,5.5,-.7));
    }
  }

  marco(p:Secao,numero:string,km:number) {
    for(const q of [p,verso(p)]){
      const [x,y,z]=local(q,0,0,-1.2),r={...q,x,y,z};
      this.metal.coluna(...local(r,11.38),.06,.06,1.65,0xa2a9a6,7);
      this.metal.caixa(...local(r,11.38,1.94,-.15),1.32,1.3,.065,0x556676,q.yaw);
      this.paineis.push({p:r,l:11.38,h:1.94,w:1.32,altura:1.3,linha:numero,titulo:'km '+km,fundo:azul});
    }
  }

  aviso(p:Secao,volta:boolean,linha:string,titulo:string,fundo=azul) {
    const q=volta?verso(p):p;
    this.apoio(q,11.6,7.24);
    this.metal.caixa(...local(q,8.6,6.27),6.2,.19,.21,0xb7bbbb,q.yaw);
    this.metal.caixa(...local(q,8.6,6.37,-.14),5.5,1.64,.1,0x555856,q.yaw);
    this.paineis.push({p:q,l:8.6,h:6.37,w:5.5,altura:1.64,linha,titulo,fundo});
  }

  rodovia(p:Secao,via:Rodovia,mat:ShaderMaterial){
    const k=p.m, d=TRECHO-k, m=k<50000?25000:75000, perto=Math.abs(k-m);
    if(k%1000===0&&perto!==0)this.marco(p,via.numero,k/1000);
    if(k===80)this.arco(p,12,via.numero+'  •  100 km',via.b.nome+'  ↑','ACESSO URBANO',via.a.nome);
    else if(d===80)this.arco(p,12,'ACESSO URBANO',via.b.nome,via.numero+'  •  100 km',via.a.nome+'  ↑');
    else if(k===200||d===200)this.trevo(p,k===200?via.a:via.b,k===200,via);
    else if(k===1000||d===1000)this.aviso(p,k===1000,'TREVO  •  1 km',(k===1000?via.a:via.b).nome,verde);
    else if(perto===0)this.praca(p,via,mat);
    else if(perto===500)this.aviso(p,k>m,'PEDÁGIO  •  500 m',preco(via,m));
    else if(perto===1500)this.aviso(p,k>m,'PEDÁGIO  •  1,5 km',TAG);
    else if(perto===250||perto===90)this.limite(p,k>m,perto===250?60:40);
    else if(k===380||d===380)this.limite(p,k===380,60);
    else if(k%4000===1400&&perto>1500)for(const flip of [false,true])this.limite(p,flip,100);
    if(k%70===0&&perto>15&&Math.min(k,d)>100)this.poste(p,(k%140===0?-1:1)*11.67);
    if([80,150,220,270].includes(perto))this.alerta(k>m?verso(p):p);
    if([110,250,600].includes(Math.min(k,d)))this.alerta(k<d?verso(p):p);
  }

  /** Walkable rest areas. The same boxes support the roof and block the
   * building in Rapier. The forecourt and marked parking bays stay clear. */
  descanso(p:Secao,cor:number,desenhar:boolean){
    const b=desenhar?this.metal:undefined, caixas:number[][]=[];
    const tom=[0x246585,0x137361,0xb95a34][cor];
    const solido=(l:number,h:number,d:number,w:number,alt:number,prof:number,c:number)=>{
      const a=local(p,l,h,d);
      caixas.push([...a,w*.5,alt*.5,prof*.5,-p.yaw]);
      b?.caixa(...a,w,alt,prof,c,p.yaw);
    };
    solido(52,3,8,11,6,23,0xcfc7af);
    solido(45,5.3,-22,15.2,.7,18,tom);
    for(const l of [38,52])for(const d of [-29,-15]){
      solido(l,2.5,d,.45,5,.45,0xb7bebd);
      b?.caixa(...local(p,l,.4,d),.56,.8,.56,0xf3b535,p.yaw);
    }
    // Roadside pole. A sign also faces the parking lot on the long wall.
    solido(21,4.4,4,.44,8.8,.44,0x828e91);
    if(!b)return caixas;
    const painel=(l:number,h:number,d:number,a:number,linha:string,titulo:string)=>{
      const [x,y,z]=local(p,l,0,d),q={...p,x,y,z,yaw:p.yaw+a};
      b.caixa(...local(q,0,h,-.14),8.48,2.56,.19,0x506572,q.yaw);
      this.paineis.push({p:q,l:0,h,w:8.4,altura:2.48,linha,titulo,fundo:azul});
      this.lampadas.push(local(q,0,h+1.1,-.6));
    };
    painel(21,8.35,4,0,'P   •   APOIO','Descanso  →');
    painel(46.42,4.9,8,Math.PI/2,'ESTACIONAMENTO','Área de descanso');
    b.caixa(...local(p,52,6.24,8),12.1,.53,24.1,tom,p.yaw);
    b.caixa(...local(p,52,6.57,8),12.28,.16,24.35,0xa7acac,p.yaw);
    b.caixa(...local(p,46.45,1.97,8),.18,2.42,21,0x35556a,p.yaw);
    for(let d=-2.5;d<=18.5;d+=3){
      b.caixa(...local(p,46.35,1.97,d),.25,2.65,.16,0xb5bdbe,p.yaw);
      b.caixa(...local(p,46.35,3.38,d),.54,.13,.65,0xfff1ce,p.yaw);
    }
    b.caixa(...local(p,45,5.73,-22),15.34,.16,18.14,0xc7c6b7,p.yaw);
    for(let d=-28;d<=-16;d+=4){
      b.caixa(...local(p,45,.012,d),11.5,.016,.15,0xe5e5d9,p.yaw);
      b.caixa(...local(p,45,4.88,d),6.5,.14,.35,0xffefd4,p.yaw);
      this.lampadas.push(local(p,45,4.75,d));
    }
    return caixas;
  }

  /** Progressive warning bars and painted direction arrows. */
  private alerta(q:Secao){
    const b=this.metal;
    for(const l of [2.25,6.75]){
      const marca=(x:number,d:number):V3=>local(q,l+x,.018,d);
      b.quad(marca(-.15,-3),marca(.15,-3),marca(.15,.8),marca(-.15,.8),0xe2dfd7);
      b.quad(marca(-.74,.65),marca(.74,.65),marca(.09,3),marca(-.09,3),0xe2dfd7);
    }
    for(const d of [-6,-5])b.quad(local(q,.44,.017,d),local(q,8.9,.017,d),
      local(q,8.9,.017,d+.19),local(q,.44,.017,d+.19),0xc4c3b9);
  }

  praca(p:Secao,via:Rodovia,mat:ShaderMaterial) {
    const b=this.metal;
    const valor=preco(via,p.m);
    b.caixa(...local(p,0,6.51),26,.9,9,0x155974,p.yaw);
    b.caixa(...local(p,0,7.04),26.35,.25,9.4,0xeeb649,p.yaw);
    b.caixa(...local(p,0,7.26),26.75,.17,9.62,0xe2e5dd,p.yaw);
    for(const d of [-3.5,0,3.5])b.caixa(...local(p,0,5.93,d),25,.30,.32,0x7e8586,p.yaw);
    for(const s of [-1,1]){
      const q=s===1?p:verso(p);
      b.caixa(...local(q,11.85,.22),1.7,.42,13,0xedb631,p.yaw);
      b.caixa(...local(q,11.82,1.0),1.5,1.45,3.18,0xf5ecdd,p.yaw);
      b.caixa(...local(q,11.82,.9),1.57,.42,3.23,0x14638c,p.yaw);
      b.caixa(...local(q,11.82,2.16),1.5,1.2,3.18,0x32576b,p.yaw);
      b.caixa(...local(q,11.82,2.9),1.72,.26,3.34,0x185670,p.yaw);
      for(const v of [-.75,.75])for(const d of [-1.56,-.24,1.56])
        b.caixa(...local(q,11.82+v,2.16,d),.085,1.24,.09,0x96a4a1,p.yaw);
      b.caixa(...local(q,10.89,1.45),.31,.42,.68,0x20303a,p.yaw);
      b.caixa(...local(q,10.70,1.54),.09,.18,.5,0x47efac,p.yaw);
      // Taper the booth island into the shoulder, away from the two lanes.
      for(let i=0;i<7;i++){
        const l=10.82+i*.095,d=-8-i*4.5;
        b.coluna(...local(q,l,0,d),.24,.055,.66,0xe0521a,7);
        b.coluna(...local(q,l,.34,d),.15,.11,.13,0xeceee5,7);
      }
      for(const d of [-2,2]){
        this.apoio({...q,x:q.x+d*Math.sin(q.yaw),z:q.z-d*Math.cos(q.yaw)},11.68,6.12);
        b.caixa(...local(q,5.6,6.05,d),6.5,.086,.41,0xfff8e3,p.yaw);
        this.lampadas.push(local(q,5.6,5.79,d));
      }
      for(const l of [2.25,6.75]){ // overhead reader and its lens
        b.caixa(...local(q,l,5.57,-3.4),.8,.43,.63,0xbcc4c2,q.yaw);
        b.caixa(...local(q,l,5.56,-3.75),.66,.31,.08,0x1f3039,q.yaw);
        b.caixa(...local(q,l,5.56,-3.8),.15,.13,.09,0xc84f37,q.yaw);
      }
      const painel={...q,x:q.x-4.8*Math.sin(q.yaw),z:q.z+4.8*Math.cos(q.yaw)};
      b.caixa(...local(painel,5.72,6.64,-.13),9.8,2.37,.12,0x164362,p.yaw);
      this.paineis.push({p:painel,l:5.72,h:6.64,w:9.8,altura:2.37,linha:'PEDÁGIO   •   '+TAG,titulo:valor,fundo:azul});
      b.caixa(...local(painel,0,6.64,-.13),1.54,1.56,.12,0x164362,p.yaw);
      this.paineis.push({p:painel,l:0,h:6.64,w:1.54,altura:1.56,linha:via.numero,titulo:'km '+p.m/1000,fundo:azul});
      const haste=new MalhaVia(),lampada=new MalhaVia();
      for(let j=0;j<8;j++)haste.caixa(-.23-.46*j,0,0,.46,.175,.098,j%2?0xf9fbf9:0xe02614);
      haste.caixa(-.08,0,0,.16,.21,.14,0x3c4951);
      lampada.caixa(0,0,0,.53,.53,.12,0x1cdf75);
      b.caixa(...local(painel,10,5.12),.68,.68,.18,0x232c30,p.yaw);
      b.caixa(...local(painel,10,5.12,-.13),.53,.53,.12,0xea2813,p.yaw);
      const hastes=[0,1,2].map(()=>new Mesh(haste.geometria(),mat)),luz=new Mesh(lampada.geometria(),mat);
      luz.position.set(...local(painel,10,5.12,-.29));luz.rotation.y=-q.yaw;
      this.trancas.push({id:via.numero+'/'+p.m+'/'+(s===1?0:1),hastes,luz,p:q,tempo:0,andamento:0});
    }
  }

  instalar(pipe:Pipeline) {
    const lista=this.paineis;
    if(!lista.length)return;
    const cv=document.createElement('canvas'),ctx=cv.getContext('2d')!;
    const w=lista.every(q=>q.w<2)?144:512,h=144;
    cv.width=w;cv.height=h*lista.length;
    const f=new MalhaVia(),cor=new Color(0xffffff);
    lista.forEach(({p,l,h:y,w:larg,altura:a,linha,titulo,fundo,limite},i)=>{
      if(limite){
        ctx.save();ctx.translate(w/2,i*h+h/2);ctx.scale(w/h,1);
        ctx.fillStyle='#fff';ctx.strokeStyle='#d0171c';ctx.lineWidth=12;
        ctx.beginPath();ctx.arc(0,0,63,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.fillStyle='#101615';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='bold 56px sans-serif';ctx.fillText(String(limite),0,-9,96);
        ctx.font='bold 20px sans-serif';ctx.fillText('km/h',0,26);
        ctx.restore();
      }else{
        const largura=larg<2?h:w;
        ctx.save();ctx.scale(w/largura,1);
        ctx.fillStyle=fundo;ctx.fillRect(0,i*h,largura,h);
        ctx.strokeStyle='#f1f5f2';ctx.lineWidth=3;
        ctx.strokeRect(6,i*h+6,largura-12,h-12);
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f5e7a6';
        ctx.font='bold 39px "Barlow Condensed", sans-serif';ctx.fillText(linha,largura/2,i*h+37,largura-24);
        ctx.fillStyle='#fff';ctx.font='bold 56px "Barlow Condensed", sans-serif';ctx.fillText(titulo,largura/2,i*h+95,largura-25);
        ctx.restore();
      }
      const k=f.pos.length/3;
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
        f.ponto(local(p,l+larg*(u-.5),y+a*(v-.5),-.246),cor,u,1-(i+1-v)/lista.length);
      }
      f.face(k,k+1,k+2,k+3);
    });
    const t=new CanvasTexture(cv);t.anisotropy=4;
    const mat=mats.sign({uAtlas:{value:t}}),geo=f.geometria();
    geo.setAttribute('aE',new BufferAttribute(new Float32Array(f.pos.length/3).fill(.68),1));
    const mesh=new Mesh(geo,mat);pipe.add(mesh);
    return ()=>{pipe.remove(mesh);geo.dispose();mat.dispose();t.dispose();};
  }
}
