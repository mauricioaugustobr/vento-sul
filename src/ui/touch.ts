// On-screen controls: a stick wherever the left thumb lands, looking around with the right one, and buttons that follow what the player is doing.
import { nivelCamera } from '../game/enquadramento.ts';
import { clamp } from '../core/math.ts';
import { tr, type Txt } from '../core/i18n.ts';
import { GUNS, atira, leve } from '../game/weapons.ts';
import { h, icon, show } from './dom.ts';
import type { Hud } from './hud.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** Position in button sizes from the lower right corner, and size. */
type Btn = [act: string, icon: string, right: number, bottom: number, size: number, name: Txt];
const SETS: Record<string, Btn[]> = {
  pe: [['atacar', 'atacar', 0.35, 0.45, 1.35, T('Atacar', 'Attack', 'Atacar')], ['pular', 'pular', 1.95, 0.2, 1, T('Pular', 'Jump', 'Saltar')], ['mirar', 'mirar', 1.75, 1.35, 1, T('Mirar', 'Aim', 'Apuntar')], ['recarregar', 'recarregar', 0.5, 2, 0.85, T('Recarregar', 'Reload', 'Recargar')], ['abaixar', 'abaixar', 3.1, 0.2, 0.9, T('Agachar', 'Crouch', 'Agacharse')], ['correr', 'correr', 3.05, 1.3, 1, T('Correr', 'Run', 'Correr')], ['veiculo', 'veiculo', 0.5, 3.05, 1.05, T('Entrar', 'Get in', 'Entrar')]],
  agua: [['pular', 'subir', 0.4, 1.5, 1.1, T('Subir', 'Up', 'Subir')], ['abaixar', 'descer', 0.4, 0.3, 1.1, T('Mergulhar', 'Dive', 'Bucear')], ['veiculo', 'veiculo', 1.8, 0.4, 1.05, T('Entrar', 'Get in', 'Entrar')]],
  escada: [['pular', 'descer', 0.4, 0.45, 1.15, T('Soltar', 'Let go', 'Soltarse')]],
  queda: [['pular', 'salto', 0.35, 0.45, 1.35, T('Abrir paraquedas', 'Open parachute', 'Abrir paracaídas')], ['atacar', 'manobra', 1.95, 0.3, 1.05, T('Cambalhota ou fumaça', 'Somersault or smoke', 'Voltereta o humo')], ['mirar', 'parafuso', 0.45, 2, 0.95, T('Parafuso', 'Spin', 'Giro')], ['correr', 'asas', 1.85, 1.55, 0.95, T('Abrir as asas', 'Spread the wings', 'Abrir las alas')]],
  carro: [['gas', 'frente', 0.3, 0.45, 1.45, T('Acelerar', 'Accelerate', 'Acelerar')], ['re', 'tras', 1.95, 0.3, 1.1, T('Frear', 'Brake', 'Frenar')], ['freio', 'freio', 3.25, 0.25, 0.9, T('Freio de mão', 'Handbrake', 'Freno de mano')], ['buzina', 'buzina', 1.95, 1.6, 0.8, T('Buzina', 'Horn', 'Claxon')], ['veiculo', 'veiculo', 0.5, 2.2, 1, T('Sair', 'Get out', 'Salir')], ['mirar', 'mirar', 3.2, 1.45, 0.8, T('Mirar', 'Aim', 'Apuntar')], ['atacar', 'atacar', 4.3, 0.9, 0.95, T('Atirar', 'Shoot', 'Disparar')]],
  barco: [['gas', 'frente', 0.3, 0.45, 1.45, T('Acelerar', 'Accelerate', 'Acelerar')], ['re', 'tras', 1.95, 0.3, 1.1, T('Ré', 'Reverse', 'Atrás')], ['buzina', 'buzina', 1.95, 1.6, 0.8, T('Buzina', 'Horn', 'Claxon')], ['veiculo', 'veiculo', 0.5, 2.2, 1, T('Sair', 'Get out', 'Salir')], ['mirar', 'mirar', 3.2, 1.45, 0.8, T('Mirar', 'Aim', 'Apuntar')], ['atacar', 'atacar', 4.3, 0.9, 0.95, T('Atirar', 'Shoot', 'Disparar')]],
  heli: [['subir', 'subir', 0.4, 1.6, 1.2, T('Subir', 'Up', 'Subir')], ['descer', 'descer', 0.4, 0.3, 1.2, T('Descer', 'Down', 'Bajar')], ['lemeesq', 'lemeesq', 2.95, 0.35, 0.95, T('Deslizar à esquerda', 'Slide left', 'Deslizar a la izquierda')], ['lemedir', 'lemedir', 1.85, 0.35, 0.95, T('Deslizar à direita', 'Slide right', 'Deslizar a la derecha')], ['veiculo', 'veiculo', 0.5, 2.95, 1, T('Sair', 'Get out', 'Salir')]],
  aviao: [['subir', 'frente', 0.35, 1.7, 1.2, T('Mais potência', 'More throttle', 'Más potencia')], ['descer', 'tras', 0.35, 0.35, 1.2, T('Menos potência, freio', 'Less throttle, brake', 'Menos potencia, freno')], ['lemeesq', 'lemeesq', 2.95, 0.35, 0.95, T('Leme à esquerda', 'Rudder left', 'Timón a la izquierda')], ['lemedir', 'lemedir', 1.85, 0.35, 0.95, T('Leme à direita', 'Rudder right', 'Timón a la derecha')], ['veiculo', 'veiculo', 0.5, 3.05, 1, T('Sair', 'Get out', 'Salir')]],
};
export class Touch {
  H: Hud; el = h('div', 'touch'); on = false; private stick = h('div', 'stk', h('i')); private pad = h('div', 'tbs'); private top = h('div', 'ttop'); private set = ''; private b = new Map<string, HTMLElement>(); private id = -1; private x0 = 0; private y0 = 0; private x = 0; private y = 0; private look = new Map<number, { x: number; y: number }>();
  private nivel = h('button', 'tq nivel-camera') as HTMLButtonElement;
  constructor(H: Hud) {
    this.H = H; const I = H.g.input, signal = H.vida?.signal; if (matchMedia('(pointer: coarse)').matches) I.device = 'toque'; this.stick.hidden = true; this.el.append(this.stick, this.pad, this.top); H.ui.append(this.el); const quick = (act: string, ic: string, name: Txt, f?: () => void) => { const b = h('button', 'tq', icon(ic)); b.setAttribute('aria-label', tr(name)); b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (f) f(); else { I.tap(act, true); setTimeout(() => I.tap(act, false), 90); } }); return b; };
    this.nivel.setAttribute('aria-label', tr(T('Distância da câmera', 'Camera distance', 'Distancia de la cámara')));
    this.nivel.addEventListener('pointerdown', e => {
      e.preventDefault();
      I.tap('enquadrar', true);
      I.tap('enquadrar', false);
    }, { signal });
    this.top.append(quick('pausa', 'pausa', T('Pausa', 'Pause', 'Pausa')), quick('celular', 'celular', T('Celular', 'Phone', 'Celular')), quick('camera', 'camera', T('Câmera', 'Camera', 'Cámara')), this.nivel, quick('radio', 'radio', T('Rádio', 'Radio', 'Radio')));
    I.el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; I.device = 'toque'; if (!this.on) this.refresh(); if (this.on) e.preventDefault(); if (e.clientX < innerWidth * 0.42 && this.id < 0) { this.id = e.pointerId; this.x0 = e.clientX; this.y0 = e.clientY; this.x = this.y = 0; this.stick.style.left = e.clientX + 'px'; this.stick.style.top = e.clientY + 'px'; (this.stick.firstElementChild as HTMLElement).style.transform = ''; show(this.stick, true); } else this.look.set(e.pointerId, { x: e.clientX, y: e.clientY }); }, { signal });
    addEventListener('pointermove', (e) => { if (e.pointerId === this.id) { const R = 58; let x = (e.clientX - this.x0) / R, y = (e.clientY - this.y0) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; if (l > 1.5) { this.x0 += (l - 1.5) * R * x; this.y0 += (l - 1.5) * R * y; this.stick.style.left = this.x0 + 'px'; this.stick.style.top = this.y0 + 'px'; } } this.x = x; this.y = -y; (this.stick.firstElementChild as HTMLElement).style.transform = `translate(${x * 34}px,${y * 34}px)`; return; } const q = this.look.get(e.pointerId); if (q) { const k = 2.3; I.dx += (e.clientX - q.x) * k; I.dy += (e.clientY - q.y) * k; I.lastMove = performance.now(); q.x = e.clientX; q.y = e.clientY; } }, { signal });
    const end = (e: PointerEvent) => { if (e.pointerId === this.id) { this.id = -1; this.x = this.y = 0; show(this.stick, false); } this.look.delete(e.pointerId); }; addEventListener('pointerup', end, { signal }); addEventListener('pointercancel', end, { signal });
  }
  refresh() { const s = this.H.g.set.touch, I = this.H.g.input, on = s === 'sim' || (s === 'auto' && I.device === 'toque'); this.on = on; I.touch.on = on; show(this.el, on); this.H.ui.classList.toggle('dedo', on); if (!on) { I.touch.gas=I.touch.re=undefined; I.touch.mx = I.touch.my = 0; I.touch.down.clear(); this.set = ''; } }
  private build(k: string) {
    const I = this.H.g.input; I.touch.down.clear(); if(this.set)I.touch.gas=I.touch.re=undefined; this.set=k; this.b.clear(); this.pad.replaceChildren(...SETS[k].map(([act, ic, r, b, s, name]) => { const e = h('button', 'tb', icon(ic)); e.setAttribute('aria-label', tr(name)); e.style.setProperty('--r', String(r)); e.style.setProperty('--b', String(b)); e.style.setProperty('--s', String(s)); const press = (on: boolean) => { e.classList.toggle('dn', on); if (act === 'gas' || act === 're') return; else if (act === 'mirar' && k !== 'queda') { if (on) I.tap('mirar', !I.touch.down.has('mirar')); } else I.tap(act, on); };
      e.addEventListener('pointerdown', (q) => { q.preventDefault(); I.device = 'toque'; e.setPointerCapture(q.pointerId); if(act==='gas'||act==='re')I.touch[act]=q.pointerId; if (act === 'atacar' || act === 'mirar') this.look.set(q.pointerId, { x: q.clientX, y: q.clientY }); press(true); }); const up = () => press(false); e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); this.b.set(act, e); return e; }));
  }
  update() {
    if (!this.on) return; const g = this.H.g, P = g.player, I = g.input, a = P.auto, w = P.walker.mode, k = a ? (a.kind === 'moto' ? 'carro' : a.kind) : w === 'agua' ? 'agua' : w === 'escada' ? 'escada' : w === 'queda' || w === 'paraquedas' ? 'queda' : 'pe'; if (k !== this.set) this.build(k); const G = GUNS[P.gun], vis = (n: string, on: boolean) => { const e = this.b.get(n); if (e) show(e, on); }; const car = k === 'carro' || k === 'barco', gunny = atira(P.gun) || G.modo === 'joga' || P.gun === 'chinelo', side = leve(P.gun) || [...P.guns.keys()].some(leve);
    const nivel = nivelCamera(g.set, !!a);
    const valor = g.set.camera === 'livre' ? nivel + '/3' : '1–3';
    if (this.nivel.textContent !== valor) this.nivel.textContent = valor;
    const bloqueada = !!(g.predios.cabine || g.cam.shot || g.cam.montado || g.cam.free);
    if (this.nivel.disabled !== bloqueada) this.nivel.disabled = bloqueada;
    if (k === 'pe') { vis('mirar', gunny); vis('recarregar', atira(P.gun) && !P.load); vis('atacar', !P.load); vis('pular', !P.load); vis('abaixar', !P.load); vis('correr', true); this.b.get('correr')?.classList.toggle('lit', P.correndo); if (P.load) vis('mirar', false); }
    if (k === 'pe' || k === 'agua') {
      // The approach clears P.near, but the same button still cancels or speeds up the exit.
      vis('veiculo', !!P.near || !!P.enter);
      if (P.near || P.enter) {
        const button = this.b.get('veiculo')!;
        const label = tr(!P.enter ? T('Entrar', 'Get in', 'Entrar')
          : P.enter.stage === 2 ? T('Sair', 'Get out', 'Salir')
          : P.canCancelEntry ? T('Cancelar', 'Cancel', 'Cancelar') : T('Entrando', 'Getting in', 'Entrando'));
        if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
      }
    }
    if (k === 'queda') { vis('pular', w === 'queda' && P.walker.hasChute); vis('mirar', w === 'queda'); vis('correr', w === 'queda' && g.voo.temAsas); }
    if(g.mundo?.bilhete){this.pad.hidden=true;I.touch.mx=I.touch.my=0;return;}
    this.pad.hidden=false;
    const aim = I.touch.down.has('mirar');
    if (k !== 'queda') this.b.get('mirar')?.classList.toggle('lit', aim);
    if (car) { vis('mirar', side); vis('atacar', side && aim); } if (k === 'carro' && a) vis('freio', true);
    const gas=I.touch.gas!==undefined,re=I.touch.re!==undefined;
    if(car){
      this.b.get('gas')?.classList.toggle('dn',gas);
      this.b.get('re')?.classList.toggle('dn',re);
    }
    I.touch.mx = car ? clamp(this.x * 1.15, -1, 1) : this.x; I.touch.my = car ? Number(gas)-Number(re) : this.y; if (!P.control) { I.touch.mx = I.touch.my = 0; }
  }
}
