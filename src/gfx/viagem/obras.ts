import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, type Material
} from 'three';
import { Rng, TAU, type V3 } from '../../core/math.ts';

/** A little local mesh per stretch. Long roads stay in double precision
 * until the centre of the stretch is subtracted from every vertex. */
export class MalhaVia {
  pos:number[]=[];rgb:number[]=[];st:number[]=[];tri:number[]=[];
  ponto([x,y,z]:V3,cor:Color,u=0,v=0){
    this.pos.push(x,y,z);this.rgb.push(cor.r,cor.g,cor.b);this.st.push(u,v);
    return this.pos.length/3-1;
  }
  face(a:number,b:number,c:number,d:number){this.tri.push(a,b,c,a,c,d);}
  quad(a:V3,b:V3,c:V3,d:V3,k:number|Color,w=1,h=1){
    const tom=typeof k==='number'?new Color(k):k, i=this.ponto(a,tom);
    this.ponto(b,tom,w,0);this.ponto(c,tom,w,h);this.ponto(d,tom,0,h);this.face(i,i+1,i+2,i+3);
  }
  /** A rotated cuboid centred at x,y,z. The long axis of the road goes
   * from local +Z to -Z, and a sign viewed on approach faces local +Z. */
  caixa(x:number,y:number,z:number,w:number,h:number,d:number,cor:number,ang=0){
    const c=Math.cos(ang),s=Math.sin(ang),T=(i:number,j:number,k:number):V3=>
      [x+(i*w*c-k*d*s)*.5,y+j*h*.5,z+(i*w*s+k*d*c)*.5];
    const a=T(-1,-1,1),b=T(1,-1,1),e=T(1,1,1),f=T(-1,1,1),
      g=T(-1,-1,-1),i=T(1,-1,-1),j=T(1,1,-1),k=T(-1,1,-1);
    this.quad(a,b,e,f,cor);this.quad(i,g,k,j,cor);this.quad(g,a,f,k,cor);
    this.quad(b,i,j,e,cor);this.quad(f,e,j,k,cor);this.quad(g,i,b,a,cor);
  }
  /** Tapered column: cones, lamps, plant stems and bridge footings. */
  coluna(x:number,y:number,z:number,base:number,topo:number,h:number,cor:number,n=10){
    const c=new Color(cor),inicio=this.pos.length/3;
    for(let i=0;i<=n;i++){
      const a=i*TAU/n,sn=Math.sin(a),cs=Math.cos(a);
      this.ponto([x+base*sn,y,z+base*cs],c);this.ponto([x+topo*sn,y+h,z+topo*cs],c);
      const k=inicio+i*2;
      if(i<n)this.face(k,k+2,k+3,k+1);
      if(i>=2)this.tri.push(inicio+1,k-1,k+1);
    }
  }
  copa(x:number,y:number,z:number,r:number,h:number,cor:number){
    const c=new Color(cor),n=8;
    let anterior=this.pos.length/3;
    for(let j=0;j<4;j++){
      const t=j*Math.PI/8, raio=r*Math.cos(t),k=y+h*Math.sin(t);
      const a=this.pos.length/3;
      for(let i=0;i<n;i++){
        const q=i*2*Math.PI/n,b=raio*(1+.083*Math.sin(q*3+x));
        this.ponto([x+b*Math.cos(q),k,z+b*Math.sin(q)*.84],c);
        if(j)this.face(anterior+i,a+i,a+(i+1)%n,anterior+(i+1)%n);
      }
      anterior=a;
    }
    const topo=this.ponto([x,y+h,z],c);
    for(let i=0;i<n;i++)this.tri.push(anterior+i,topo,anterior+(i+1)%n);
  }
  geometria(){
    const geo=new BufferGeometry();
    geo.setAttribute('position',new BufferAttribute(new Float32Array(this.pos),3));
    geo.setAttribute('color',new BufferAttribute(new Float32Array(this.rgb),3));
    geo.setAttribute('uv',new BufferAttribute(new Float32Array(this.st),2));
    geo.setIndex(this.tri);geo.computeVertexNormals();geo.computeBoundingSphere();
    return geo;
  }
  monta(g:Group,mat:Material,sombra=false){
    if(!this.tri.length)return;
    const o=new Mesh(this.geometria(),mat);o.castShadow=sombra;o.receiveShadow=true;
    g.add(o);return o;
  }
}

export function pintar(w:number,h:number,desenha:(ctx:CanvasRenderingContext2D)=>void){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  desenha(cv.getContext('2d')!);
  const t=new CanvasTexture(cv);t.colorSpace=SRGBColorSpace;t.anisotropy=4;
  return t;
}
function piso(pista:boolean){
  const w=1024,h=1024,r=new Rng(920);
  const t=pintar(w,h,c=>{
    c.fillStyle=pista?'#525860':'#e6e5d9';c.fillRect(0,0,w,h);
    if(pista){
      // One tile spans two carriageways (24 m) and two dash periods.
      const pintar=(de:number,l:number,y:number,a:number,cor:string)=>{
        c.fillStyle=cor;c.fillRect((de+12)*w/24,y*h/24,l*w/24,a*h/24);
      };
      for(const s of [-1,1]){
        pintar(s<0?-12:9.6,2.4,0,24,'#727474');
        for(const x of [3.5,7.5])for(const j of [-.83,.83]){
          const o=(12+(x+j)*s)*w/24,gr=c.createLinearGradient(o-20,0,o+20,0);
          gr.addColorStop(0,'#12181e00');gr.addColorStop(.5,'#12181e38');gr.addColorStop(1,'#12181e00');
          c.fillStyle=gr;c.fillRect(o-20,0,40,h);
        }
        pintar(s*1.49-.08,.16,0,24,'#f6bc44');pintar(s*9.48-.085,.17,0,24,'#e6e5d9');
        for(const y of [0,12])pintar(s*5.5-.084,.168,y,4,'#f5f4e7');
        for(let i=0;i<48;i++)pintar(s*9.8-.09,.18,i*.5,.14,'#c1bbb0');
      }
    }
    const img=c.getImageData(0,0,w,h),a=img.data;
    for(let i=0;i<a.length;i+=4){
      const j=i/4,x=j%w,y=Math.floor(j/w);
      const n=(r.next()+r.next()-1)*(pista?45:52)+(pista?3:9)*Math.sin(x/29+Math.sin(y/37));
      for(let q=0;q<3;q++)a[i+q]+=n;
    }
    c.putImageData(img,0,0);
  });
  t.wrapS=t.wrapT=RepeatWrapping;return t;
}
export class PaletaVia {
  asfalto=new MeshStandardMaterial({map:piso(true),roughness:.84,metalness:.02,side:DoubleSide});
  chao=new MeshLambertMaterial({map:piso(false),vertexColors:true,side:DoubleSide});
  solido=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
  luz=new MeshBasicMaterial({vertexColors:true,side:DoubleSide});
  agua=new MeshStandardMaterial({color:0x4e94a5,roughness:.32,metalness:.25,side:DoubleSide});
  fechar(){
    this.asfalto.map!.dispose();this.chao.map!.dispose();
    for(const m of [this.asfalto,this.chao,this.solido,this.luz,this.agua])m.dispose();
  }
}

export function placa(g:Group,x:number,y:number,z:number,w:number,h:number,yaw:number,cor:string,titulo:string,sub='',largura=512){
  const W=largura,H=Math.max(80,Math.round(W*h/w));
  const mapa=pintar(W,H,c=>{
    c.fillStyle=cor;c.fillRect(0,0,W,H);
    c.strokeStyle='#fff8e4';c.lineWidth=Math.max(2,W*.007);
    c.beginPath();c.roundRect(W*.014,H*.043,W*.972,H*.914,H*.06);c.stroke();
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffffff';
    c.font='700 '+Math.round(Math.min(.17*W,(sub?.387:.54)*H))+'px Arial, sans-serif';
    c.fillText(titulo,W*.5,H*(sub?.342:.52),W*.9);
    if(sub){
      c.fillStyle='#f4edcb';c.font='600 '+Math.round(.258*H)+'px Arial, sans-serif';
      c.fillText(sub,W*.5,H*.73,W*.89);
    }
  });
  const mat=new MeshBasicMaterial({map:mapa}),mesh=new Mesh(new PlaneGeometry(w,h),mat);
  mesh.position.set(x,y,z);mesh.rotation.y=-yaw;
  mesh.userData.placa=true;g.add(mesh);return mesh;
}

/** Only release buffers owned by a stretch. Trees and vehicle parts are
 * shared by many stretches and are released once, at journey's end. */
export function descarta(g:Group) {
  g.traverse(o=>{
    if(!(o instanceof Mesh))return;
    if(o instanceof InstancedMesh){o.dispose();return;}
    if(!o.userData.comum)o.geometry.dispose();
    if(o.userData.placa){o.material.map?.dispose();o.material.dispose();}
  });
  g.removeFromParent();
}
