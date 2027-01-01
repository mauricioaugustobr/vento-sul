// Remote regions are cartographic data. Inspecting one never switches the
// simulation's active city, mutates its globals or instantiates its physics.
import { url } from '../core/assets.ts';
import { clamp, smooth } from '../core/math.ts';
import type { Ponto, Regiao } from '../world/mundo.ts';
import { INK } from './chart.ts';

type Terreno = {
  n: number; alturas: string;
  caminhos: [string, string, number, number[]][];
  quadras: [number, number[]][];
  casas: number[];
  bairros: [number, number, string][];
  pontos: [number, number, string][];
  pista: number[] | null;
};
type Folha = { fundo: HTMLCanvasElement; dados: Terreno };
type Ctx = CanvasRenderingContext2D;
const cache = new Map<string, Folha>();
const pendentes = new Set<string>();
const visiveis = new Map<() => void, Set<string>>();
const falhas = new Map<string, number>();

// Keep every sheet on screen, even on a wide display. Evicting visible
// sheets used to cause an endless download/repaint cycle after the fifth.
function liberar(){
  for(const id of cache.keys()){
    if(cache.size<=4)break;
    if(![...visiveis.values()].some(ids=>ids.has(id)))cache.delete(id);
  }
}
export function folhasVisiveis(repintar:()=>void, ids?:Set<string>){
  if(ids?.size)visiveis.set(repintar,ids);
  else visiveis.delete(repintar);
  liberar();
}

function relevo({n, alturas}: Terreno) {
  const fundo = document.createElement('canvas');
  fundo.width = fundo.height = n;
  const c = fundo.getContext('2d')!, im = c.createImageData(n,n);
  const bytes = atob(alturas), y = (i: number) => bytes.charCodeAt(i) - 32;
  for (let i=0; i<bytes.length; i++) {
    const h = y(i), m = clamp(h/110,0,1), a = 4*i;
    const luz = 1 + clamp((y(Math.max(0,i-n-1))-y(Math.min(n*n-1,i+n+1)))*.022, -.33, .32);
    const agua = clamp(-h/16,0,1);
    im.data[a]   = h<0 ? 32-agua*16 : (92+m*62)*luz;
    im.data[a+1] = h<0 ? 109-agua*49 : (122+m*26)*luz;
    im.data[a+2] = h<0 ? 127-agua*48 : (96+m*12)*luz;
    const x=i%n,z=Math.floor(i/n);
    im.data[a+3] = 255*smooth(0,n*.10,Math.min(x,z,n-1-x,n-1-z));
  }
  c.putImageData(im,0,0);
  return fundo;
}

export function folha(id: string) {
  const pronta = cache.get(id);
  if (pronta) return pronta;
  if (Date.now() < (falhas.get(id) ?? 0)) return;
  if (!pendentes.has(id)) {
    pendentes.add(id);
    void fetch(url('atlas/'+id+'.json')).then(async r=>{
      if (!r.ok) throw Error(id);
      const dados: Terreno = await r.json();
      const fundo = relevo(dados);
      cache.set(id,{fundo,dados});
      falhas.delete(id);
    }).catch(()=> {
      falhas.set(id,Date.now()+8000);
      setTimeout(()=>{for(const [repintar,ids] of visiveis)if(ids.has(id))repintar();},8100);
    }).finally(()=>{
      pendentes.delete(id);liberar();
      for(const [repintar,ids] of visiveis)if(ids.has(id))repintar();
    });
  }
}

/** Coarse relief, then blocks, footprints, streets, bridges and the runway.
 * The stroke floors are in screen pixels even at the smallest scales. */
export function desenharCidade(c: Ctx, r: Regiao, f: Folha, o: Ponto, k: number) {
  const {tamanho:s} = r.local, d = f.dados;
  c.save(); c.translate(o.x,o.z); c.scale(k,k);
  const x = -s/2, z = 50-s/2;
  c.beginPath(); c.rect(x,z,s,s); c.clip();
  c.drawImage(f.fundo,x,z,s,s);
  const path=(pts:number[])=>{
    c.beginPath(); c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  };
  if(k>.035)for(const [verde,pts] of d.quadras){
    path(pts);c.fillStyle=verde?INK.green:INK.block;c.fill();
  }
  if(k>.12)for(let i=0;i<d.casas.length;i+=6){
    const v=d.casas;
    c.save();c.translate(v[i],v[i+1]);c.rotate(-v[i+4]/1000);
    c.fillStyle=v[i+5]?'#d5ddd2':INK.build;
    c.fillRect(-v[i+2]/2,-v[i+3]/2,v[i+2],v[i+3]);c.restore();
  }
  c.lineCap='round';c.lineJoin='round';
  for(const borda of [true,false])for(const [,tipo,l,pts] of d.caminhos){
    if(k<.041 && !['rod','ponte','av'].includes(tipo))continue;
    path(pts);
    c.strokeStyle=borda?INK.edge:tipo==='rod'||tipo==='ponte'?INK.rod:tipo==='terra'?INK.dirt:INK.road;
    c.lineWidth=Math.max(l,1.25/k)+(borda?1.4/k:0); c.stroke();
  }
  if(d.pista){
    const [a,b,z,w]=d.pista;
    c.fillStyle='#40525a'; c.fillRect(a,z-w/2,b-a,w);
    c.strokeStyle='#f3f1df'; c.setLineDash([22,20]); c.lineWidth=Math.max(1.8,1/k);
    c.beginPath();c.moveTo(a,z);c.lineTo(b,z);c.stroke();
  }
  c.restore();
}

/** A named street under the pointer, including in a city not yet visited. */
export function ruaProxima(id: string, p: Ponto, raio: number) {
  const d=cache.get(id)?.dados;
  if (!d) return;
  let melhor = raio, nome = '';
  for (const [rua,,,linha] of d.caminhos) {
    for(let i=2;i<linha.length;i+=2) {
      const x=linha[i-2], z=linha[i-1], dx=linha[i]-x, dz=linha[i+1]-z;
      const u=clamp(((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz||1),0,1);
      const dist=Math.hypot(x+dx*u-p.x,z+dz*u-p.z);
      if (dist<melhor) {melhor=dist;nome=rua;}
    }
  }
  return nome;
}
