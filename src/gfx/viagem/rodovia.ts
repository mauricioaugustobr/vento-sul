import { Color, Group, InstancedMesh, Matrix4, Vector3 } from 'three';
import { Rng, smooth, TAU, type V3 } from '../../core/math.ts';
import type { Percurso } from '../../game/percurso.ts';
import { localNaRota, TRECHO } from '../../world/rodovias.ts';
import type { Leito } from '../../world/leito.ts';
import { MalhaVia, PaletaVia, descarta, placa } from './obras.ts';
import { PracaVia } from './praca.ts';
import type { ModelosVia } from './modelos.ts';

const LOTE=400;
const vegetacao={
  mata:['arv_a','arv_b','arv_a','arv_b','palm_a','arv_f'],
  sertao:['mato_b','arv_f','ped_a','arv_d'],
  cerrado:['arv_d','arv_f','palm_a','arv_b','mato_b'],
  serra:['arauc','arauc','arv_b','arv_d','arv_a'],
  litoral:['coq_b','palm_a','arv_a','arv_b','arv_a','arv_b','arv_f','arv_d'],
};
const gramas={mata:0x506437,sertao:0xa68652,cerrado:0x8a834a,serra:0x6f7f48,litoral:0x73854e};
const tintas=[0xe8d4aa,0xf1e6dd,0xd99274,0x81b8b7,0xdbbb82,0xd2d6cc,0xabb2b8];
const rio=(m:number)=>Math.min(Math.abs(m-15000)-230,Math.abs(m-68000)-348);
const nucleo=(m:number)=>Math.min(m,TRECHO-m)<850;
const naPraca=(m:number)=>Math.abs(m-25000)<205||Math.abs(m-75000)<205;
const faixa=[12,14,18,24,35,50,80,120,165,230,310,420,630,940,1520,2270,3400];
const branco=new Color(0xffffff);
const ajuste=(via:Leito,m:number)=>via.paisagem(m).marca;
const M=new Matrix4();
type Plantio={ n:string; p:V3; s:number; r:number };
/** Transverse ground profile. Hills meet the graded shoulder continuously.
 * A river is cut all the way across the valley under each bridge. */
function relevo(m:number,l:number,seed:number,perfil:keyof typeof gramas){
  const o=Math.abs(l), margem=rio(m);
  const k=perfil==='serra'?1.85:perfil==='sertao'?.68:1;
  const h=k*(Math.sin(l*.024+seed+m*.012)*1.8+Math.sin(l*.071+m*.023)*.6+
    Math.sin(l*.0035+seed+m*.005)*o*.08+(.5+.5*Math.sin(l*.011+seed+m*.004))*Math.min(o*.19,178));
  const urbano=nucleo(m)||naPraca(m);
  const f=smooth(urbano?52:14,urbano?155:65,o);
  const agua=smooth(78,-12,margem);
  return -.15+f*h+(margem<80?(-16-f*h)*agua:0);
}
function normaliza(m:number){return ((m%TRECHO)+TRECHO)%TRECHO;}

class Setor extends Group {
  via:Percurso; pal:PaletaVia; a:number; b:number; x0:number; z0:number;
  arvores:Plantio[]=[]; plantado=false;
  constructor(v:Percurso,pal:PaletaVia,indice:number,barato:boolean){
    super();this.via=v;this.pal=pal;
    const a=indice*LOTE,b=a+LOTE,e=v.estrada;
    this.a=a;this.b=b;
    const base=e.ponto(a);
    this.x0=base.x;this.z0=base.z;
    this.position.set(base.x,0,base.z);
    const {bioma,marca,semente}=e.paisagem(a+LOTE*.5);
    const r=new Rng(semente+Math.round(marca)*307);
    const asfalto=new MalhaVia(), guias=new MalhaVia(), luz=new MalhaVia(),agua=new MalhaVia();
    const mato=new MalhaVia(),chao=new Color(gramas[bioma]);
    for(let d=a;d<=b;d+=10){
      const p=e.ponto(d),ca=Math.cos(p.yaw),sn=Math.sin(p.yaw);
      const pt=(x:number,h:number):V3=>[p.x-base.x+x*ca,p.y+h,p.z-base.z+x*sn];
      const m=ajuste(e,d);
      const j=asfalto.ponto(pt(-12,0),branco,0,d/24);
      asfalto.ponto(pt(12,0),branco,1,d/24);
      if(d>a)asfalto.face(j-2,j-1,j+1,j);
      if(d===b)continue;
      const nx=e.ponto(d+10),nt=(x:number,h:number):V3=>[nx.x-base.x+x*Math.cos(nx.yaw),nx.y+h,nx.z-base.z+x*Math.sin(nx.yaw)];
      const ponte=rio(m)<16;
      for(const s of [-1,1]){
        // Concrete central divider, with a sloped foot and a rounded shoulder.
        for(const [x,h,x1,h1] of [[.56,0,.5,.21],[.5,.21,.22,.5],[.22,.5,.18,.91],[.18,.91,0,.94]]){
          guias.quad(pt(s*x,h),nt(s*x,h),nt(s*x1,h1),pt(s*x1,h1),h<.25?0x92928f:0xcac8b9);
        }
        if(!naPraca(m)){
          const lateral=11.69*s;
          if(ponte||nucleo(m)||Math.abs(Math.sin((m+semente)/240))>.31){
            for(const [h,t] of [[.47,.08],[.59,-.04],[.72,.07]]){
              guias.quad(pt(lateral,h),nt(lateral,h),nt(lateral+s*t,h+.119),pt(lateral+s*t,h+.119),0x9ca9b1);
            }
            const [x,y,z]=pt(lateral,.4);
            guias.caixa(x,y,z,.105,.88,.15,0x777d82,p.yaw);
          }
          if(d%30===0){
            const [x,y,z]=pt(11.52*s,.82);
            luz.caixa(x,y,z,.14,.18,.08,s>0?0xfaf1cb:0xe0743c,p.yaw);
          }
        }
        if(ponte){
          guias.quad(pt(s*12,0),nt(s*12,0),nt(s*12,-1.4),pt(s*12,-1.4),0x909184);
          if(d%50===0){
            const [x,y,z]=pt(s*7,-22);
            guias.coluna(x,y,z,1.6,1.23,21,0xd2cabb,12);
          }
        }
      }
    }
    for(const side of [-1,1]){
      for(let d=a;d<=b;d+=20){
        const p=e.ponto(d),m=ajuste(e,d),f=faixa.length;
        for(let k=0;k<f;k++){
          const l=faixa[k]*side;
          const rot=p.yaw*(1-smooth(150,800,Math.abs(l)));
          const h=relevo(m,l,semente,bioma);
          const cor=chao.clone().multiplyScalar(.74+.23*Math.sin(l*.019+m*.026)+r.range(.03,.36));
          if(k<3)cor.lerp(new Color(0x946745),k===0?.83:.27);
          const i=mato.ponto([p.x-base.x+l*Math.cos(rot),p.y+h,p.z-base.z+l*Math.sin(rot)],cor,l/32,d/32);
          if(k&&d>a){if(side===1)mato.face(i-f-1,i-f,i,i-1);else mato.face(i-1,i,i-f,i-f-1);}
        }
        if(rio(m)<46&&d!==b){
          const x=p.x-base.x,z=p.z-base.z,y=p.y-8;
          const n=e.ponto(d+20);
          agua.quad([x,y,z],[x+side*3000,y,z],[n.x-base.x+side*3000,n.y-8,n.z-base.z],[n.x-base.x,n.y-8,n.z-base.z],0xffffff);
        }
        if(d===b ||rio(m)<18)continue;
        if(nucleo(m)&&d%40===0){
          // Distinctive district silhouettes at each town and bypass.
          for(let k=0;k<4;k++) {
            const off=side*(49+k*43+r.range(0,18));
            const [x,y,z]=this.local(d,off),w=r.range(13,24),a=p.yaw;
            const h=r.range(7,20)+Math.pow(r.next(),2)*52;
            const altura=y+relevo(m,off,semente,bioma)+h;
            guias.caixa(x,altura-h*.5-5,z,w,h+10,21,r.pick(tintas),a);
            guias.caixa(x,altura+.14,z,w+.8,.37,21.8,0x676763,a);
            for(let piso=3;piso<h;piso+=3.8){
              guias.caixa(x,altura-piso,z,w+.04,1.36,20.76,0x4b6871,a);
            }
          }
        }
      }
    }
    for(let k=0;k<(barato?88:175);k++){
      const s=r.chance(.5)?1:-1,d=r.range(a,b),m=ajuste(e,d),margem=rio(m);
      if(margem<28)continue;
      const l=s*(14.95+Math.pow(r.next(),1.8)*213);
      if(Math.abs(l)<24&&(naPraca(m)||d%1000<24))continue;
      if(nucleo(m)&&Math.abs(l)>38)continue;
      const tipo=r.pick(vegetacao[bioma]);
      const h=relevo(m,l,semente,bioma);
      const tam=r.range(.7,1.47);
      const p=this.local(d,l,h-.28);
      this.arvores.push({n:tipo,p,r:r.range(0,TAU),s:tam});
      if(k%2===0)this.arvores.push({n:k%4?'mato_b':'capim_b',p:this.local(d,s*r.range(13.7,16.5),-.18),r:d,s:r.range(.55,1.21)});
    }
    // Even at the longest view distance a wooded ridge has a silhouette.
    for(let j=0;j<60;j++){
      const k=j%2?1:-1, d=r.range(a,b),l=k*r.range(205,502),m=ajuste(e,d);
      if(rio(m)<0)continue;
      // Stagger the low-detail canopy over the hillside, letting the
      // crowns overlap. Smooth shared vertices catch the same sun as the leaves.
      const [x,y,z]=this.local(d,l,relevo(m,l,semente,bioma)-7);
      guias.copa(x,y,z,r.range(13,33),r.range(15,26),r.pick([0x425638,0x4a6136,0x39553c]));
    }
    this.sinalizar(guias,luz);
    asfalto.monta(this,pal.asfalto);guias.monta(this,pal.solido,true);
    mato.monta(this,pal.chao);luz.monta(this,pal.luz);agua.monta(this,pal.agua);
  }
  local(d:number,l:number,y=0):V3{
    const p=this.via.estrada.ponto(d,l);return [p.x-this.x0,p.y+y,p.z-this.z0];
  }
  sinalizar(a:MalhaVia,luz:MalhaVia){
    const v=this.via;
    const portico=(m:number,nome:string,baixo:string,cor='#035f51')=>{
      if(m<this.a||m>=this.b||m<0||m>v.rota.metros)return;
      for(const lado of [.92,12.63]){
        const [x,y,z]=this.local(m,lado);
        a.coluna(x,y-.5,z,.15,.129,7.65,0x67797f);
      }
      const [x,y,z]=this.local(m,6.775,6.97),rot=v.estrada.ponto(m).yaw;
      a.caixa(x,y,z,12.07,.43,.38,0x899497,rot);
      const p=this.local(m-.26,6.775,7.21);
      placa(this,...p,10.52,2.82,rot,cor,nome,baixo);
    };
    for(let d=Math.ceil(this.a/1000)*1000;d<this.b&&d<v.rota.metros;d+=1000){
      if(d<0)continue;
      const {t,noTrecho,marco}=localNaRota(v.rota,d);
      const aviso=v.pedagios.find(q=>q.metros-d===1000);
      if(aviso) portico(d,'PEDÁGIO   1 km','VAI PARAR   ↖        MANUAL   ↗','#145371');
      else if(d===0||noTrecho===0||d%10000===0&&d%25000!==0) {
        portico(d+80,t.para.nome+'   ↑',t.via.numero+'    ·    '+(TRECHO-noTrecho)/1000+' km');
      } else if(noTrecho===99000){
        portico(d,t.para.nome,'ACESSO   ·   1 km');
      }
      if(naPraca(marco))continue;
      const [x,y,z]=this.local(d,13.3);
      a.coluna(x,y-.81,z,.068,.036,2.18,0x7c806f,6);
      placa(this,x,y+1.94,z,1.16,1.42,v.estrada.ponto(d).yaw,'#155480','km '+marco/1000,t.via.numero,128);
    }
    for(const q of v.pedagios)portico(q.metros-250,'↓   TAG        |        MANUAL   ↓','250 m     ·     '+q.via,'#03604e');
    for(let d=this.a;d<this.b;d+=50){
      const m=normaliza(d);
      if(!nucleo(m))continue;
      const [x,y,z]=this.local(d,0);
      a.coluna(x,y+.75,z,.13,.057,8.87,0x767c77);
      a.caixa(x,y+9.66,z,5.6,.099,.105,0x858a87);
      for(const s of [-1,1])luz.caixa(x+s*2.56,y+9.62,z,.87,.124,.25,0xffecc5);
    }
  }
  plantar(modelos:ModelosVia) {
    if(this.plantado||!modelos.vegetacao.size)return;
    this.plantado=true;
    for(const [n,geo] of modelos.vegetacao){
      const lote=this.arvores.filter(t=>t.n===n);
      if(!lote.length)continue;
      const mesh=new InstancedMesh(geo,modelos.mata,lote.length);
      lote.forEach(({p,s,r},i)=>{
        M.makeRotationY(r).scale(new Vector3(s,s,s));M.setPosition(...p);
        mesh.setMatrixAt(i,M);
      });
      mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.castShadow=true;
      this.add(mesh);
    }
    this.arvores.length=0;
  }
}

export class RodoviaVia extends Group {
  via:Percurso; modelo:ModelosVia; pal:PaletaVia; simples:boolean;
  setores=new Map<number,Setor>(); praca?:PracaVia;
  constructor(v:Percurso,pal:PaletaVia,modelo:ModelosVia,simples:boolean){
    super();this.via=v;this.pal=pal;this.modelo=modelo;this.simples=simples;
  }
  atualizar(dt:number){
    const v=this.via,d=v.p.m, setor=Math.floor(d/LOTE);
    const atras=setor-(this.simples?1:2), frente=setor+(this.simples?3:5);
    for(const [i,g] of this.setores)if(i<atras||i>frente){descarta(g);this.setores.delete(i);}
    for(let i=atras;i<=frente;i++){
      if(!this.setores.has(i)){
        const g=new Setor(v,this.pal,i,this.simples);this.add(g);this.setores.set(i,g);
      }
      this.setores.get(i)!.plantar(this.modelo);
    }
    const indice=v.pedagios.findIndex(p=>p.metros-d<1400&&p.metros-d> -740);
    if(this.praca&&indice!==this.praca.indice){descarta(this.praca);this.praca=undefined;}
    if(indice>=0&&!this.praca){this.praca=new PracaVia(v,indice,this.pal);this.add(this.praca);}
    this.praca?.atualizar(dt);
  }
  fechar(){descarta(this);this.setores.clear();}
}
