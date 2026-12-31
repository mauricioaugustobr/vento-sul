import { Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { money } from '../../core/i18n.ts';
import { DIREITA, ESQUERDA, type Percurso } from '../../game/percurso.ts';
import { MalhaVia, PaletaVia, placa } from './obras.ts';

/** Toll plaza with one tagged lane and one attended lane. The geometry is
 * aligned with the line that actually stops the front bumper. */
export class PracaVia extends Group {
  indice:number;via:Percurso;
  bracos:Group[]=[];
  semaforos:MeshBasicMaterial[]=[];
  constructor(via:Percurso,indice:number,pal:PaletaVia){
    super();this.via=via;this.indice=indice;
    const praca=via.pedagios[indice],q=via.estrada.ponto(praca.metros);
    this.position.set(q.x,q.y,q.z);this.rotation.y=-q.yaw;
    const a=new MalhaVia(), luz=new MalhaVia();
    const azul=0x11455c,teal=0x157369, cinza=0xd9dddb,aco=0x667381,amarelo=0xf1ad24;
    // Ribbed shallow arch, fascia, columns, collectors' booths and islands.
    for(let k=0;k<=26;k++){
      const x=k-13,h=6.4+.93*(1-x*x/169);
      a.caixa(x,h,0,1.02,.22,13.6,cinza);
      for(const s of [-1,1])a.caixa(x,h-.28,s*6.77,1.05,.68,.22,azul);
      if(k%2===1)a.caixa(x,h-.21,0,.16,.32,13.32,aco);
    }
    for(const x of [0,-5.5,5.5,10,-10]){
      const s=x>=0?1:-1;
      a.caixa(x,.16,0,x===0?1.58:1,.32,20,0xb5b7b0);
      for(const dz of [-4.2,4.2])a.coluna(x,.3,dz,.26,.21,6.6,aco,12);
      for(const dz of [-10,10]){
        a.coluna(x,0,dz,.53,.48,.34,amarelo,14);
        a.coluna(x,.33,dz,.22,.19,.95,azul);
        for(const y of [.58,1.03])luz.coluna(x,y,dz,.227,.214,.18,amarelo);
      }
      if(Math.abs(x)!==5.5)continue;
      a.caixa(x,1.02,-.45,1.16,1.44,3.65,teal);
      a.caixa(x,2.17,-.45,1.1,1.03,3.5,0x19323f);
      a.caixa(x,2.86,-.45,1.47,.35,4.04,cinza);
      for (const z of [-2.21,-.76,.7,1.33])a.caixa(x,2.18,z,1.14,1.06,.076,cinza);
      a.caixa(x+s*.62,1.53,.37,.39,.094,.96,cinza);
      a.caixa(x+s*.61,1.26,.74,.26,.36,.28,0x242d35);
      luz.caixa(x+s*.752,1.34,.74,.02,.14,.18,0x88e1c2);
    }
    for(const s of [-1,1]){
      for(const x of [ESQUERDA,DIREITA]) {
        const tag=x===ESQUERDA, cx=s*x;
        a.caixa(cx,5.24,s*6.51,3.79,1.64,.21,azul);
        placa(this,cx,5.24,s*6.635,3.76,1.58,s>0?0:Math.PI,tag?'#006050':'#20486a',
          tag?'VAI PARAR':'MANUAL',tag?'TAG   ↓':money(praca.valor)+'   ↓');
        luz.caixa(cx,5.84,0,.24,.08,9.1,0xf7f0d2);
        if(s<0)continue;
        const mat=new MeshBasicMaterial({color:0x4befaa});this.semaforos.push(mat);
        a.caixa(x,4.09,6.55,.64,.56,.13,0x1e282b);
        const lamp=new Mesh(new SphereGeometry(.184,12,8),mat); lamp.position.set(x,4.1,6.67);
        lamp.userData.placa=true;this.add(lamp);
        const haste=new Group(),b=new MalhaVia(),l=new MalhaVia(),lado=tag?-1:1;
        const px=x-1.49*lado;
        a.caixa(px,.67,0,.26,1.34,.36,amarelo);
        a.caixa(px,1.22,0,.28,.34,.38,azul);
        haste.position.set(px,1.23,0);
        for(let j=0;j<12;j++) (j%2?b:l).caixa((j+.5)*lado*.255,0,0,.256,.127,.08,j%2?0xe64d34:0xfff2c6);
        b.monta(haste,pal.solido,true);l.monta(haste,pal.luz);
        this.add(haste);this.bracos.push(haste);
      }
    }
    for(let k=0;k<12;k++){
      const z=11.5+k*3.6;
      for(const x of [5.5,9.65]){
        const cx=x===5.5?x:x+.035*k;
        a.caixa(cx,.04,z,.45,.08,.45,0x292725);
        a.coluna(cx,.08,z,.175,.046,.64,0xff5b18);
        luz.coluna(cx,.32,z,.132,.108,.115,0xfff7df);
      }
    }
    placa(this,0,7.52,6.94,10.1,1.19,0,'#103648','PEDÁGIO   ·   '+praca.via+'    km '+praca.km);
    for(let i=0;i<5;i++)for(const side of [-1,1]){
      const x=side*11.66,z=67+i*31;
      a.coluna(x,0,z,.105,.066,8.15,aco,10);
      a.caixa(x-side*1.36,8.11,z,2.83,.098,.13,aco);
      luz.caixa(x-side*2.64,8.02,z,.98,.082,.47,0xfee4ae);
    }
    a.monta(this,pal.solido,true);luz.monta(this,pal.luz);
  }
  atualizar(dt:number){
    const v=this.via,n=this.indice;
    const livre=n<v.p.proxima||n===v.p.proxima&&v.liberada&&v.distancia<124;
    const abriu=livre && (n===v.p.proxima||v.p.m-v.pedagios[n].metros<24);
    for(let k=0;k<2;k++){
      const sinal=abriu&&v.faixaPedagio===(k===0?ESQUERDA:DIREITA);
      this.semaforos[k].color.setHex(sinal?0x20ff79:0xff4332);
      const alvo=(k===0?-1:1)*(sinal?1.52:0);
      const r=this.bracos[k].rotation;
      r.z+=Math.min(1,dt*8*Math.min(8,v.p.ritmo))*(alvo-r.z);
    }
  }
}
