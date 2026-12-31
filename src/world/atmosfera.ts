import { clamp, lerp, smooth } from '../core/math.ts';
import type { Weather } from './env.ts';

// Faixas de jogo em °C, ao amanhecer e no meio da tarde com céu aberto.
export const FAIXAS: Record<string, [number, number]> = {
  saotelmo: [18, 29], ouroalto: [12, 25], candangopolis: [16, 30], saogaroa: [14, 26],
  santaladeira: [23, 32], barradoboto: [24, 35], novaneblina: [7, 20], juadosertao: [21, 38],
  portotuiuiu: [20, 35], pontadosventos: [23, 32], guanabela: [21, 34], arrecifes: [24, 32],
  nazarem: [24, 34], fozdopinhao: [11, 24], blumenopolis: [13, 28], pequinopolis: [18, 33],
  cuiabrasa: [24, 40], penhadomar: [21, 32], tresreis: [16, 29], pontadoseixo: [22, 32],
  barradoscorais: [23, 32], cajuacu: [23, 33], deltadaspedras: [23, 34],
  samauma: [21, 33], linhadosol: [24, 33], portodostrilhos: [23, 35], boaserra: [24, 37], lagodourado: [22, 38],
};

/** Uma amostra por quadro. A mesma massa de ar alimenta o céu, o vento e a física. */
export class Atmosfera {
  temperatura = 24; densidade = 1.2; secagem = 0.016; desgaste = 1; aderencia = 1;
  velocidade = 0; rajada = 0; frente = false;
  readonly dx = -0.86451; readonly dz = 0.50263;
  get kmh() { return Math.round(this.velocidade * 3.6); }
  atualizar(cidade: string, h: number, tempo: number, clima: Weather, vento: number, cobertura: number, chuva: number) {
    const [min, max] = FAIXAS[cidade] ?? FAIXAS.saotelmo;
    // O ar ainda esquenta depois do meio-dia. A nebulosidade reduz a amplitude térmica.
    const dia = h < 5 ? 1 - smooth(15, 29, h + 24) : h < 15 ? smooth(5, 15, h) : 1 - smooth(15, 29, h);
    const nuvens = smooth(0.35, 1, cobertura);
    this.temperatura = lerp(min + nuvens * 1.5, max - nuvens * 4.5, dia) - chuva * 3.5;
    this.densidade = 353 / (273.15 + this.temperatura);

    this.frente = clima === 'chuva' || clima === 'temporal';
    const pulso = 0.5 + 0.32 * Math.sin(tempo * 0.7) + 0.18 * Math.sin(tempo * 1.9 + 1);
    this.rajada = smooth(0.18, 0.94, pulso);
    // As rajadas fortes só ocorrem na chegada ou durante uma frente de chuva.
    const brisa = Math.max(0.15, vento - 0.5) * (1.25 + 3 * pulso);
    const frente = this.frente ? smooth(0.92, 1.68, vento) : 0;
    const pico = lerp(10.5, 26, smooth(1.7, 3, vento));
    this.velocidade = lerp(brisa, pico * (0.46 + 0.54 * this.rajada), frente);

    const frio = smooth(17, 4, this.temperatura), calor = smooth(30, 40, this.temperatura);
    this.aderencia = 1 - 0.09 * frio;
    this.desgaste = 1 + 0.65 * calor + 0.38 * frio * (0.25 + 0.75 * chuva);
    this.secagem = 0.016 * clamp(0.36 + (this.temperatura - 10) * 0.033 + dia * 0.24 + this.velocidade * 0.026, 0.28, 2);
  }
}
