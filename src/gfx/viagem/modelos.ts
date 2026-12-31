import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, MeshLambertMaterial, MeshStandardMaterial,
  Vector3
} from 'three';
import { smooth } from '../../core/math.ts';
import { url } from '../../core/assets.ts';
import { MODEL } from '../../physics/specs.ts';
import { parseGLB, type Geo } from '../glb.ts';
import { U } from '../materials.ts';
import type { Percurso } from '../../game/percurso.ts';

const tons=new Float32Array(256);
for(let i=0;i<256;i++)tons[i]=new Color(i<<16).r;
const eixo=new Vector3();
export class ModelosVia {
  arquivos=new Map<string,Promise<Geo[]>>();
  formas=new Map<string,BufferGeometry>();
  lataria=new MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.12});
  vidro=new MeshStandardMaterial({color:0x669ba9,transparent:true,opacity:.28,depthWrite:false,roughness:.1,metalness:.25,side:DoubleSide});
  mata=new MeshLambertMaterial({side:DoubleSide,vertexColors:true});
  fase={value:0}; vento={value:.6};
  pronto:Promise<void>;
  vegetacao=new Map<string,BufferGeometry>();
  fechou=false;
  constructor(){
    this.mata.onBeforeCompile=(s)=>{
      s.uniforms.folhaVia=U.uLeaf;
      s.uniforms.fase=this.fase;s.uniforms.rajada=this.vento;
      s.vertexShader='attribute vec3 atlas; varying vec3 fuv;uniform float fase,rajada;\n'+s.vertexShader;
      s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        fuv=atlas;
        #ifdef USE_INSTANCING
          float onda=sin(fase*1.7+instanceMatrix[3].x*.22+instanceMatrix[3].z*.19);
          transformed.x-=min(.075,rajada*.003)*max(0.,transformed.y)*(.43+.57*onda);
        #endif
      `);
      s.fragmentShader='varying vec3 fuv;uniform sampler2D folhaVia;\n'+s.fragmentShader;
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(fuv.z>.5){
          vec4 f=texture2D(folhaVia,fuv.xy);
          if(f.a<.42) discard;
          diffuseColor.rgb*=clamp(.3+f.g*1.3,.36,1.35);
        }
      `);
    };
    this.pronto=this.arquivo('b/flora').then(m=>{
      if(this.fechou)return;
      for(const n of ['arv_a','arv_b','arv_d','arv_f','coq_b','palm_a','arauc','mato_b','capim_b','ped_a']){
        const g=m.find(q=>q.name===n&&q.lod===2)??m.find(q=>q.name===n&&q.lod===1);
        if(g)this.vegetacao.set(n,this.geometria('flora/'+n,g,0xffffff,0xffffff,true));
      }
    }).catch(e=>console.warn('Vegetação da rodovia',e));
  }
  arquivo(nome:string){
    let tarefa=this.arquivos.get(nome);
    if(!tarefa){
      tarefa=fetch(url(nome+'.glb')).then(async r=>{
        if(!r.ok)throw new Error(nome+' '+r.status);
        return parseGLB(await r.arrayBuffer());
      });
      this.arquivos.set(nome,tarefa);
    }
    return tarefa;
  }
  geometria(id:string,g:Geo,cor:number,cor2:number,folha=false){
    const k=id+'/'+g.name+g.lod+'/'+cor+'-'+cor2;
    const existente=this.formas.get(k);
    if(existente)return existente;
    const geo=new BufferGeometry(),n=g.nv,normais=new Float32Array(n*3),cores=new Float32Array(n*3);
    const tintas=[new Color(0xffffff),new Color(cor),new Color(cor2)];
    const atlas=folha?new Float32Array(n*3):null;
    const {nor,col,pbr}=g;
    for(let i=0;i<n;i++){
      const a=i*4,b=i*3, m=pbr[a+2];
      const tinta=tintas[m===1||m===2?m:0], oc=.16+.84*col[a+3]/255;
      cores[b]=tons[col[a]]*oc*tinta.r;
      cores[b+1]=tons[col[a+1]]*oc*tinta.g;
      cores[b+2]=tons[col[a+2]]*oc*tinta.b;
      if(m===6||m===5)cores[b]+=.25;
      normais[b]=nor[a]/127;normais[b+1]=nor[a+1]/127;normais[b+2]=nor[a+2]/127;
      if(atlas&&(m===23||m===38)){
        atlas[b]=pbr[a]/255;atlas[b+1]=m===38?(2+pbr[a+1]/255)/3:pbr[a+1]/255*2/3;atlas[b+2]=1;
      }
    }
    geo.setAttribute('position',new BufferAttribute(g.pos,3));
    geo.setAttribute('normal',new BufferAttribute(normais,3));
    geo.setAttribute('color',new BufferAttribute(cores,3));
    if(atlas)geo.setAttribute('atlas',new BufferAttribute(atlas,3));
    geo.setIndex(new BufferAttribute(g.idx,1));
    geo.computeBoundingSphere();
    this.formas.set(k,geo);return geo;
  }
  async veiculo(alvo:Group,id:string,cor:number,sec:number,dono=false,kit='',caixa=false){
    const [partes,rodas]=await Promise.all([this.arquivo('v/'+id),this.arquivo('v/wheels')]);
    if(this.fechou)return;
    const m=MODEL[id];
    const modelo=(lista:Geo[],nome:string)=>{
      const op=lista.filter(g=>g.name===nome);
      return op.find(g=>g.lod===(dono?0:2))??op.find(g=>g.lod===1)??op[0];
    };
    for(const n of m.parts) {
      if(n.startsWith('kit_')?n!=='kit_'+kit:n==='box'?!caixa:n==='carga'?kit!=='escada':false)continue;
      const g=modelo(partes,n);
      if(!g||(!dono&&n==='volante'))continue;
      const vidro=n.toLowerCase().includes('glass');
      const o=new Mesh(this.geometria(id,g,cor,sec),vidro?this.vidro:this.lataria);
      o.userData.comum=true;
      o.name=n;o.castShadow=!vidro;o.receiveShadow=!vidro;
      o.userData.eixo=new Vector3().fromArray(g.ex.axis??[1,0,0]);
      if(g.ex.pivot)o.position.fromArray(g.ex.pivot);
      if(vidro)o.renderOrder=4;
      alvo.add(o);
    }
    if(!m.wheel)return;
    const geo=modelo(rodas,m.wheel);
    if(!geo)return;
    const a=m.axles,w=m.track!,r=m.wr!;
    const pos=a?[[w,r,a[0]],[-w,r,a[0]],[w,r,a[1]],[-w,r,a[1]]]:m.wheels??[];
    for(const [k,p] of pos.entries()){
      const o=new Mesh(this.geometria('rodas',geo,0xffffff,0xffffff),this.lataria);
      const raio=m.wheelr?.[k]??r;
      o.position.fromArray(p);o.scale.set(m.ww!,raio,raio);
      o.userData.comum=true;
      o.name='roda';o.castShadow=true;o.receiveShadow=true;
      o.userData.pneu={k,raio,direita:p[0]<0};
      // The wheel and its strut share the hinge when the gear folds.
      const trem=id==='tuiuiu'?alvo.getObjectByName(k===0?'gearN':p[0]>0?'gearL':'gearR'):null;
      if(trem){o.position.sub(trem.position);trem.add(o);}
      else alvo.add(o);
    }
  }
  animar(alvo:Group,metros:number,ang=0,via?:Percurso){
    for(const obj of alvo.children) {
      const pneu=obj.userData.pneu;
      if(pneu){
        const {k,raio,direita}=pneu;
        obj.visible=!via||via.altura<55;
        obj.rotation.set((direita?-1:1)*metros/raio,(k<2?ang:0)+(direita?Math.PI:0),0,'YXZ');
      }else if(obj.name==='volante')obj.quaternion.setFromAxisAngle(obj.userData.eixo,ang*13);
      else if(via?.p.modo==='aviao'){
        const fase=via.fase, pouso=fase==='pouso'||fase==='descida';
        if(obj.name.startsWith('gear')){
          const recolhido=pouso?smooth(235,415,via.altura):smooth(12,110,via.altura);
          obj.visible=recolhido<1;
          obj.quaternion.setFromAxisAngle(obj.userData.eixo,recolhido*1.55);
          for(const roda of obj.children){
            const {raio,direita}=roda.userData.pneu;
            roda.rotation.set((direita?-1:1)*metros/raio,direita?Math.PI:0,0,'YXZ');
          }
          continue;
        }
        const def=obj.name.startsWith('flap')?(pouso?.45:via.altura<150?.22:0):
          obj.name==='elev'?(fase==='decolagem'?-.15:pouso?.06:0):0;
        if(obj.userData.eixo)obj.quaternion.setFromAxisAngle(eixo.copy(obj.userData.eixo).normalize(),def);
      }
    }
  }
  fechar(){
    this.fechou=true;
    for(const geo of this.formas.values())geo.dispose();
    this.mata.dispose();this.lataria.dispose();this.vidro.dispose();
    this.arquivos.clear();this.vegetacao.clear();this.formas.clear();
  }
}
