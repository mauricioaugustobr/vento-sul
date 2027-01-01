// Estado de controle do áudio. Só lê a simulação, sem solicitar novos contatos à física.
import { clamp, damp, sat, smooth } from '../core/math.ts';
import type { Wheel } from '../physics/wheel.ts';
import { SURF } from '../physics/world.ts';

/** Pressão, freio-motor e folga da transmissão têm tempos diferentes do pedal.
 * Uma instância por veículo audível. O primeiro quadro não é uma troca de marcha. */
export class Tracao {
  carga = 0;
  admissao = 0;
  retencao = 0;
  pressao = 0;
  alivio = 0;
  engate = 0;
  private marcha = -1;
  private armado = false;
  private intervalo = 0;

  atualizar(dt: number, ligado: boolean, pedal: number, giro: number, velocidade: number,
            marcha: number, trocando: boolean, turbo: boolean, eletrico: boolean) {
    const alvo = ligado ? sat(pedal) : 0;
    this.intervalo = Math.max(0, this.intervalo - dt);
    this.engate = this.alivio = 0;
    if (ligado && !eletrico && this.marcha > 0 && marcha > 0 && marcha !== this.marcha && velocidade > 3) {
      // A física muda a relação no início da troca. A pancada vem no fechamento da embreagem.
      this.armado = true;
    }
    if (!ligado || eletrico || marcha <= 0) this.armado = false;
    if (this.armado && !trocando) {
      if (this.intervalo <= 0) {
        this.engate = (.35 + .65 * Math.max(alvo, this.carga)) * smooth(3, 12, velocidade);
        this.intervalo = .2;
      }
      this.armado = false;
    }
    this.marcha = ligado ? marcha : -1;
    this.carga += (alvo - this.carga) * damp(alvo > this.carga ? 14 : 10, dt);
    const pedalAberto = trocando ? .08 * alvo : alvo;
    const fluxo = eletrico ? 0 : pedalAberto * (.36 + .64 * smooth(.14, .86, giro));
    this.admissao += (fluxo - this.admissao) * damp(fluxo > this.admissao ? 16 : 28, dt);
    const arrasto = ligado && !eletrico && !trocando && marcha > 0
      ? (1 - smooth(.02, .31, alvo)) * smooth(.23, .73, giro) * smooth(2, 11, velocidade) : 0;
    this.retencao += (arrasto - this.retencao) * damp(arrasto > this.retencao ? 8 : 20, dt);
    const meta = ligado && turbo ? pedalAberto * smooth(.18, .67, giro) : 0;
    // Cai rapidamente quando a borboleta fecha, sem repetição de disparos por quadro.
    this.alivio = ligado && turbo ? Math.max(0, this.pressao - meta) : 0;
    this.pressao += (meta - this.pressao) * damp(meta > this.pressao ? 5 : 9, dt);
  }
}

/** O mesmo contato pode rolar, escorregar e expelir água. A carga (N) é
 * relativa ao peso estático daquela roda, inclusive em motos e aviões. */
export class Rodagem {
  piso = 0;
  solto = 0;
  spray = 0;
  deslize = 0;
  aspereza = 0;
  lado = 0;
  impacto = 0;
  private pico = -1;
  private espera = 0;

  atualizar(dt: number, rodas: readonly Wheel[], velocidade: number, molhado: number, imersao: number) {
    const agua = sat(molhado), vau = smooth(.005, .18, imersao);
    let duro = 0, terra = 0, textura = 0, escapa = 0, forca = 0, lado = 0, peso = 0;
    for (const w of rodas) {
      if (!w.touch || w.fz <= 0) continue;
      const carga = w.fz / (9.81 * w.d.load);
      const k = Math.sqrt(Math.min(1.4, carga)), solo = SURF[w.surf];
      const solto = solo.dust > .2;
      // Terra estala, areia absorve, grama amortece. O pneu furado bate mais.
      if (solto) terra += k * (w.surf === 'terra' ? 1 : w.surf === 'grama' ? .52 : .68);
      else {
        duro += k;
        const desliza = Math.max(Math.abs(w.sx), Math.abs(w.sy));
        escapa = Math.max(escapa, k * smooth(.14, 1.2, w.slip) * smooth(.45, 4.5, desliza));
      }
      textura += k * (solo.bump + (w.flat ? .64 : 0));
      peso += k;
      lado += k * Math.sign(w.d.x) * (solto ? 1 : .35);
      forca = Math.max(forca, carga);
    }
    const n = Math.max(1, rodas.length), contato = sat(peso / n);
    this.lado = peso > 0 ? lado / peso : 0;
    this.aspereza = peso > 0 ? sat(textura / peso) : 0;
    this.piso = smooth(1, 34, velocidade) * sat((duro + .36 * terra) / n) * (1 + .44 * this.aspereza);
    this.solto = smooth(.65, 16, velocidade) * sat(terra / n) * (1 - .46 * agua) * (1 - vau);
    this.spray = contato * smooth(2.5, 29, velocidade) * Math.max(
      smooth(.12, .96, agua) * (peso > 0 ? duro / peso : 0), vau);
    const alvo = sat(escapa) * (1 - .64 * agua) * (1 - vau);
    this.deslize += (alvo - this.deslize) * damp(alvo > this.deslize ? 24 : 13, dt);
    this.impacto = 0;
    this.espera -= dt;
    if (this.pico >= 0 && this.pico < 2.1 && forca > 2.55 && this.espera <= 0) {
      this.impacto = smooth(2.55, 5.5, forca);
      this.espera = .22;
    }
    this.pico = forca;
  }
}

/** O vento atravessa a cena. Uma câmera girando ao redor do carro não desloca ar. */
export function velocidadeDoAr(v: { x: number; y: number; z: number }, vento: { x: number; z: number }) {
  return Math.hypot(v.x - vento.x, v.y, v.z - vento.z);
}

/** Limita o desvio em passagens muito rápidas e preserva o tom do próprio veículo. */
export function doppler(radial: number) {
  return 343 / (343 + clamp(radial, -90, 90));
}
