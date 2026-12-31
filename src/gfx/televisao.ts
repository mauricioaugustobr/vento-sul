import { BufferAttribute, CanvasTexture, LinearFilter, Mesh, PlaneGeometry } from 'three';
import { tr, type Txt } from '../core/i18n.ts';
import type { Game } from '../game/game.ts';
import { CIDADE } from '../world/map.ts';
import { mats } from './materials.ts';

const T = (pt: string, en: string, es: string) => tr([pt, en, es] as Txt);
const tau = Math.PI * 2;

/** Uma tela para o cômodo em uso. Os programas continuam no tempo do jogo. */
export class Televisao {
  canal = 0;
  private tela?: Mesh;
  private c?: CanvasRenderingContext2D;
  private tex?: CanvasTexture;
  private quadro = -1;
  private g: Game;
  constructor(g: Game) { this.g = g; }
  ligar(x: number, y: number, z: number, r: number, s: number) {
    const p = this.g.pipe;
    if (!p) return;
    if (!this.tela) {
      const canvas = document.createElement('canvas');
      canvas.width = 640; canvas.height = 360;
      this.c = canvas.getContext('2d', { alpha: false })!;
      const tex = this.tex = new CanvasTexture(canvas);
      tex.generateMipmaps = false;
      tex.minFilter = tex.magFilter = LinearFilter;
      const plane = new PlaneGeometry(1.234, .696);
      plane.setAttribute('aE', new BufferAttribute(new Float32Array(4).fill(2), 1));
      this.tela = new Mesh(plane, mats.sign({ uAtlas: { value: tex } }));
      p.add(this.tela, {});
    }
    this.tela.position.set(x, y, z);
    this.tela.rotation.y = r;
    this.tela.scale.setScalar(s);
    this.tela.visible = true;
    this.tela.updateMatrixWorld();
    this.quadro = -1;
    this.desenhar();
  }
  desligar() { if (this.tela) this.tela.visible = false; }
  mudar() { this.canal = (this.canal + 1) % 3; this.quadro = -1; this.g.audio?.ui('clica'); }
  desenhar() {
    const c = this.c, g = this.g, t = g.time, frame = Math.floor(t * 20);
    if (!c || !this.tela?.visible || frame === this.quadro) return;
    this.quadro = frame;
    const rect = (x: number, y: number, w: number, h: number, cor: string) => { c.fillStyle = cor; c.fillRect(x, y, w, h); };
    const elipse = (x: number, y: number, a: number, b: number, cor: string) => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, tau); c.fill(); };
    const titulo = (s: string, x: number, y: number, px: number, cor = '#fff') => {
      c.fillStyle = cor; c.font = 'bold ' + px + 'px sans-serif'; c.fillText(s, x, y, 568);
    };
    const fundo = (a: string, b: string) => {
      const grad = c.createLinearGradient(0, 0, 0, 360);
      grad.addColorStop(0, a); grad.addColorStop(1, b);
      c.fillStyle = grad; c.fillRect(0, 0, 640, 360);
    };
    if (this.canal === 0) {
      const ar = g.env.ar, noite = g.env.night > .55;
      fundo(noite ? '#101e48' : '#2779af', noite ? '#865b77' : '#ffc780');
      elipse(494, 118, 58, 58, noite ? '#e4edff' : '#ffe58c');
      for (let i = 0; i < 5; i++) {
        const x = 800 - (i * 159 + t * 17) % 916, y = 64 + Math.sin(i * 22) * 43;
        for (let j = 0; j < 4; j++) elipse(x + j * 30, y + 7 * Math.cos(j * 2), 34, 17 + 10 * (j === 2 ? 1 : 0), 'rgba(230,245,255,.56)');
      }
      for (let i = 0; i < 30; i++) {
        const h = 76 + 84 * Math.sin(i * 3.29) ** 2;
        rect(i * 23, 339 - h, 24, h, i % 3 ? '#245261' : '#306978');
        for (let a = 0; a < 3; a++) rect(i * 23 + 5, 346 - h + a * 17, 10, 6, '#eca864');
      }
      for (let i = 0; i < g.env.rain * 120; i++) rect((i * 37 + 700 - (t * 65) % 680) % 652, (i * 23 + t * 211) % 360, 2, 12, '#d7f1ff');
      rect(0, 0, 640, 360, '#07193322');
      rect(24, 66, 323, 185, '#092a41c0');
      titulo(CIDADE.nome, 44, 106, 29);
      titulo(Math.round(ar.temperatura) + '°C', 39, 187, 85);
      titulo(T('Vento ', 'Wind ', 'Viento ') + ar.kmh + ' km/h', 46, 228, 28, '#ffdc84');
      rect(0, 284, 640, 76, '#073c47');
      titulo(ar.frente ? T('Frente de chuva', 'Rain front', 'Frente de lluvia') : T('Tempo na cidade', 'Local weather', 'Tiempo local'), 32, 331, 33);
      titulo(g.env.clock(), 509, 331, 31, '#d8f8bb');
    } else if (this.canal === 1) {
      for (let i = 0; i < 12; i++) rect(i * 54, 0, 54, 360, i % 2 ? '#348351' : '#2e7848');
      c.strokeStyle = '#deedcc'; c.lineWidth = 3;
      c.strokeRect(22, 18, 596, 324); c.strokeRect(22, 93, 91, 174); c.strokeRect(527, 93, 91, 174);
      c.beginPath(); c.arc(320, 180, 53, 0, tau); c.stroke();
      rect(319, 18, 3, 324, '#deedcc');
      const bx = 320 + 239 * Math.sin(t * .55), by = 174 + 90 * Math.sin(t * 1.19);
      for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 8; k++) {
        const x = k ? 320 + s * (60 + 65 * (k % 3)) + (bx - 320) * .35 + 36 * Math.cos(k + t) : bx + s * 18;
        const y = k ? 48 + k * 35 + Math.sin(k * 5 + t) * 35 : by + 16 * Math.sin(t * 2.2 + s);
        elipse(x + 3, y + 10, 13, 6, '#14352677');
        elipse(x, y, 10, 13, s > 0 ? '#ffcf37' : '#73cfff');
        elipse(x, y - 8, 6.5, 6.5, k % 2 ? '#54261c' : '#281a14');
      }
      elipse(bx, by, 6, 6, '#fff');
      rect(17, 14, 297, 42, '#0a2539'); titulo('SUL   1 × 0   MAR', 28, 44, 24);
      titulo('72\u2032 ' + String(Math.floor(t) % 60).padStart(2, '0'), 235, 44, 19, '#9df3d7');
    } else {
      fundo('#299cb3', '#06213d');
      for (let j = 0; j < 34; j++) elipse(j * 21, 351 - Math.cos(j * 3.8) * 12, 24, 34, j % 2 ? '#145a61' : '#153b52');
      for (let j = 0; j < 20; j++) elipse(j * 34 + Math.sin(t + j) * 12, 364 - (t * 35 + j * 97) % 390, 4, 5, '#bef9fd66');
      for (let j = 0; j < 9; j++) {
        const x = ((t * (25 + j * 3) + j * 93) % 830) - 85, y = 67 + 29 * j + 19 * Math.sin(j * .84 + t);
        const cor = j % 2 ? '#ffc96d' : '#f27852';
        c.fillStyle = cor; c.beginPath(); c.moveTo(x - 24, y); c.lineTo(x - 50, y - 13); c.lineTo(x - 49, y + 13); c.fill();
        elipse(x, y, 34, 17, cor); elipse(x + 18, y - 5, 4, 4, '#15243c');
        elipse(x - 8, y + 5, 11, 4 + Math.sin(t * 5) * 2, '#fff6cf');
      }
      titulo(T('Vida no mar', 'Sea life', 'Vida marina'), 24, 44, 27);
    }
    rect(501, 15, 122, 35, '#092939cc');
    titulo('VS   ' + (this.canal + 1).toString().padStart(2, '0'), 519, 41, 24, '#f7ffcf');
    this.tex!.needsUpdate = true;
  }
}
