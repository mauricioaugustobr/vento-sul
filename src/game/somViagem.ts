import type { Game } from './game.ts';
import type { Percurso } from './percurso.ts';
import { clamp, Rng } from '../core/math.ts';
import { SPEC } from '../physics/specs.ts';

/** Rolling noise from the tyres or the airframe plus an engine harmonic.
 * This uses the game's effects and master controls, including when muted. */
export class SomViagem {
  private motor?:OscillatorNode;
  private vento?:AudioBufferSourceNode;
  private nivel?:GainNode;
  private filtro?:BiquadFilterNode;
  private volume?:GainNode;
  ligar(c:AudioContext,saida:AudioNode){
    const f=this.filtro=c.createBiquadFilter(), os=this.motor=c.createOscillator();
    const motor=this.nivel=c.createGain(),nivel=this.volume=c.createGain();
    os.type='triangle';os.connect(motor);motor.gain.value=.09;
    motor.connect(nivel);nivel.gain.value=0;nivel.connect(saida);
    const som=this.vento=c.createBufferSource(),n=Math.round(c.sampleRate*2.33);
    const fonte=c.createBuffer(1,n,c.sampleRate),dados=fonte.getChannelData(0);
    const aleatorio=new Rng(401);
    for(let i=0;i<n;i++)dados[i]=aleatorio.range(-1,1);
    som.buffer=fonte;som.loop=true;som.connect(f);
    f.type='lowpass';f.frequency.value=225;f.Q.value=.6;f.connect(nivel);
    os.start();som.start();
  }
  atualizar(g:Game,v:Percurso,pausa:boolean){
    const a=g.audio,c=a?.ctx;
    if(!a||!c||c.state!=='running'||!a.efeitosDeViagem)return;
    if(!this.motor)this.ligar(c,a.efeitosDeViagem);
    const t=c.currentTime,ar=v.p.modo==='aviao',bus=v.p.modo==='onibus';
    const gas=clamp(v.aceleracao/3.4,0,1),sp=Math.abs(v.p.v);
    const velocidade=clamp(sp/(ar?175:bus?26:43),0,1);
    const giro=sp/(1+Math.floor(Math.min(4.9,sp/8))*.56);
    const hz=ar?46+velocidade*49+gas*24:(bus?32:45)+giro*(bus?4.8:6.8)+gas*11;
    this.motor!.frequency.setTargetAtTime(hz,t,.096);
    this.nivel!.gain.setTargetAtTime(SPEC[v.modelo].evBase?.012:ar?.059:.083+gas*.065,t,.09);
    this.filtro!.frequency.setTargetAtTime(120+(ar?650:1140)*velocidade+g.env.rain*780,t,.15);
    this.volume!.gain.setTargetAtTime(pausa?0:.14+.205*velocidade,t,.078);
  }
  fechar(){
    this.motor?.stop();this.vento?.stop();this.volume?.disconnect();
    this.motor=undefined;this.vento=undefined;
  }
}
