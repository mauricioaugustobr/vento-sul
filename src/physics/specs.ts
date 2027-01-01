// Handling data of every vehicle. Geometry comes from the models themselves (models.json, hulls.json).
import MODELS from './models.json' with { type: 'json' };
import HULLS from './hulls.json' with { type: 'json' };
import TETOS from './tetos.json' with { type: 'json' };
import { ESPORTIVOS } from './esportivos.ts';
import { FROTA } from './frota.ts';
import { MOTORES } from '../audio/motores.ts';

export interface Model { /** how far the front backrests lean back, degrees */ encosto?: number; /** nozzle of a jet; no propeller then */ jet?: number[]; /** bottom bracket of a bicycle; `pegs` are its pedals with the left one up */ crank?: number[]; L: number; W: number; H: number; wr?: number; ww?: number; track?: number; wheel?: string; axles?: number[]; wheels?: number[][]; wheelr?: number[]; /** front doors that swing (tools/blender/doors.py) */ door?: { pivot: number[]; handle: number[]; pull: number[]; length: number; top: number; sill: number; rear: number }; seat?: number[]; /** Rear bench relative to the front seats [behind, above, lateral offset]. */ atras?: number[]; pillion?: number[]; steer?: number[]; bars?: number[][]; pegs?: number[][]; rake?: number; lamps: Record<string, number[]>; mass?: number; waterline?: number; motors?: number[][]; prop?: number[]; propr?: number; rotor?: number[]; rotorr?: number; skids?: number[][]; engine?: number[]; span?: number; wheelpos?: number[]; /** radius of the steering wheel, slope from the vertical */ helm?: number[]; /** floor under the driver's feet */ floor?: number; /** what the left and right hand hold in a cockpit, and how */ hands?: number[][]; grip?: string; intake?: number[]; nozzle?: number[]; parts: string[] }
export const MODEL = MODELS as unknown as Record<string, Model>;
export const HULL = HULLS as unknown as Record<string, number[][]>;
/** Height under the roof of a car, measured by tools/tetos.ts: rows 8 cm apart from z forwards, columns 8 cm apart from the middle outwards. */
export interface Teto { z: number; h: number[][] }
export const TETO = TETOS as unknown as Record<string, Teto | undefined>;
for (const [k, v] of [['vendaval', 24], ['relampago', 28], ['trovao', 20]] as const) MODEL[k].encosto = v;

export type Kind = 'carro' | 'moto' | 'barco' | 'aviao' | 'heli';
export interface Spec {
  kind: Kind; name: string; m: number; hp: number; /** km/h */ top: number;
  /** speed at the red line in first gear, km/h */ v1: number; gears: number; drv: 'f' | 'r' | 'a'; /** weight on the front axle */ wf: number; mu: number; /** height of the centre of mass */ h: number;
  cda: number; /** downforce, N per (m/s)^2 */ df: number; freq: number; zeta: number; /** steering lock, degrees */ lock: number; red: number; idle: number; /** share of the off-road grip loss that is recovered */ off: number;
  cyl: number; /** engine character for the synthesiser */ tone: number; seats: number; price: number; travel: number; tough: number;
  /** Rotor speed / redline where an electric drive changes from constant torque to constant power. */
  evBase?: number;
  /** Track-oriented driveline, tuned independently of the commuter fleet. */
  esportivo?: { troca:number; eletrico:number; dianteira:number };
}
const car = (name: string, m: number, hp: number, top: number, v1: number, gears: number, drv: 'f' | 'r' | 'a', wf: number, mu: number, h: number, o: Partial<Spec> = {}): Spec => ({ kind: 'carro', name, m, hp, top, v1, gears, drv, wf, mu, h, cda: 0.62, df: 0.12, freq: 1.5, zeta: 0.32, lock: 36, red: 6300, idle: 820, off: 0.1, cyl: 4, tone: 1, seats: 4, price: 20000, travel: 0.17, tough: 1, ...o });
/** Name and price with the equipment: the power company's car has its ladder on the roof. */
export const nameOf = (id: string, kit = '') => SPEC[id].name + (kit === 'escada' ? ' da firma' : ''), priceOf = (id: string, kit = '') => SPEC[id].price + (kit === 'escada' ? 2400 : 0);
export const SPEC: Record<string, Spec> = {
  marujo: car('Marujo', 1240, 142, 198, 54, 5, 'f', 0.58, 1.02, 0.52, { price: 32000 }),
  pipoca: car('Pipoca', 985, 92, 172, 48, 5, 'f', 0.59, 0.98, 0.54, { price: 16000, freq: 1.55 }),
  hum: car('Hum Mil', 830, 57, 149, 41, 5, 'f', 0.6, 0.95, 0.52, { price: 6500, cda: 0.64, red: 6000, idle: 880, tone: 1.15, freq: 1.45, travel: 0.18, tough: 1.15 }),
  jangada: car('Jangada', 1720, 205, 200, 50, 6, 'a', 0.54, 0.99, 0.64, { price: 58000, cda: 0.86, off: 0.45, cyl: 6, tone: 0.9, travel: 0.21, freq: 1.4 }),
  boiadeiro: car('Boiadeiro', 1960, 225, 188, 44, 6, 'a', 0.55, 0.97, 0.72, { price: 62000, cda: 0.98, off: 0.55, cyl: 6, tone: 0.75, red: 5000, travel: 0.24, freq: 1.35, seats: 4, tough: 1.35 }),
  vendaval: car('Vendaval', 1360, 355, 272, 76, 6, 'r', 0.5, 1.17, 0.43, { price: 148000, cda: 0.6, df: 0.6, freq: 1.95, zeta: 0.4, cyl: 6, tone: 1.25, red: 7600, seats: 2, travel: 0.13 }),
  relampago: car('Relâmpago', 1420, 640, 335, 96, 7, 'a', 0.43, 1.3, 0.37, { price: 420000, cda: 0.62, df: 1.15, freq: 2.2, zeta: 0.45, cyl: 10, tone: 1.45, red: 8600, seats: 2, travel: 0.1 }),
  trovao: car('Trovão', 1580, 385, 246, 74, 5, 'r', 0.54, 1.04, 0.5, { seats: 2, price: 74000, cda: 0.72, df: 0.2, freq: 1.6, cyl: 8, tone: 0.7, red: 6000 }),
  joaninha: car('Joaninha', 800, 58, 138, 40, 4, 'r', 0.42, 0.93, 0.5, { price: 9000, cda: 0.7, red: 5000, tone: 0.85, freq: 1.5 }),
  carreto: car('Carreto', 1750, 130, 158, 40, 5, 'r', 0.52, 0.95, 0.72, { price: 28000, cda: 1.05, red: 4700, tone: 0.65, seats: 2, freq: 1.5 }),
  circular: car('Circular', 10500, 285, 98, 20, 5, 'r', 0.4, 0.86, 0.98, { price: 120000, cda: 4.6, red: 2600, idle: 560, cyl: 6, tone: 0.35, seats: 2, freq: 1.25, zeta: 0.42, lock: 44, tough: 3.5 }),
  estradeiro: car('Estradeiro', 8200, 360, 122, 20, 6, 'r', 0.46, 0.88, 1.05, { price: 135000, cda: 4.4, red: 2700, idle: 560, cyl: 6, tone: 0.32, seats: 2, freq: 1.3, zeta: 0.42, lock: 42, tough: 3.5 }),
  apressado: car('Apressado', 6400, 300, 128, 24, 6, 'r', 0.47, 0.9, 1.0, { price: 98000, cda: 4.0, red: 2800, idle: 580, cyl: 4, tone: 0.38, seats: 3, freq: 1.35, zeta: 0.42, lock: 44, tough: 3.2 }),
  duna: car('Duna', 640, 118, 156, 46, 4, 'r', 0.41, 1.02, 0.48, { price: 24000, cda: 0.8, off: 0.8, freq: 1.35, zeta: 0.42, travel: 0.32, red: 6200, tone: 1.1, seats: 2, tough: 1.5 }),
  ferrao: { ...car('Ferrão', 215, 96, 226, 84, 6, 'r', 0.5, 1.14, 0.56, { price: 26000, cda: 0.36, df: 0, freq: 1.85, zeta: 0.62, red: 11500, idle: 1300, cyl: 4, tone: 2, seats: 2, off: 0.35, travel: 0.2 }), kind: 'moto' },
  /** the mass includes the rider, whose legs are the engine */ magrela: { ...car('Magrela', 98, 0.62, 44, 44, 1, 'r', 0.44, 0.94, 0.6, { price: 480, cda: 0.44, df: 0, freq: 3.2, zeta: 0.5, red: 110, idle: 0, cyl: 0, tone: 1, seats: 2, off: 0.4, travel: 0.06, tough: 0.6 }), kind: 'moto' },
  arraia: { ...car('Arraia', 1150, 330, 92, 30, 1, 'r', 0.5, 1, 0.55, { price: 88000, red: 6000, idle: 700, cyl: 6, tone: 0.8 }), kind: 'barco' },
  espuma: { ...car('Espuma', 400, 160, 104, 30, 1, 'r', 0.5, 1, 0.5, { price: 18000, red: 8000, idle: 1200, cyl: 3, tone: 1.6, seats: 2 }), kind: 'barco' },
  traineira: { ...car('Traineira', 5200, 210, 34, 15, 1, 'r', 0.5, 1, 0.75, { price: 64000, red: 2400, idle: 480, cyl: 4, tone: 0.3 }), kind: 'barco' },
  andorinha: { ...car('Andorinha', 1050, 230, 260, 60, 1, 'r', 0.13, 0.95, 1.18, { price: 165000, red: 2800, idle: 700, cyl: 6, tone: 0.6, freq: 1.8, zeta: 0.6 }), kind: 'aviao' },
  carcara: { ...car('Carcará', 2300, 0, 760, 60, 1, 'r', 0.13, 0.95, 1.2, { price: 980000, red: 9000, idle: 2500, cyl: 0, tone: 1, freq: 2, zeta: 0.6, seats: 1 }), kind: 'aviao' },
  tuiuiu: { ...car('Tuiuiú 72', 24000, 0, 720, 60, 1, 'r', 0.1, 0.95, 2.5, { price: 6400000, red: 9000, idle: 2600, cyl: 0, tone: 0.6, freq: 1.25, zeta: 0.7, seats: 2 }), kind: 'aviao' },
  beijaflor: { ...car('Beija-flor', 1150, 420, 210, 60, 1, 'r', 0.5, 0.9, 1.25, { price: 390000, red: 400, idle: 100, cyl: 0, tone: 1 }), kind: 'heli' },
};

for (const { id, nome, ano, tipo, preco, m, hp, top, gears, drv } of FROTA) {
  const model = MODEL[id], { cyl, idle, red, tone, familia } = MOTORES[id];
  const van = tipo === 'van', truck = tipo === 'picape' || id === 'br105' || id === 'br069';
  const high = truck || tipo === 'suv', old = ano < 2000, sport = hp / m > .12;
  const v1 = familia === 'eletrico' ? top : Math.round(Math.min(top * .34, (van ? 39 : high ? 43 : 46) + (hp / m - .08) * 120));
  const wf = familia === 'boxer' ? .43 : drv === 'f' ? .60 : truck ? .55 : .53;
  const mu = (old ? .94 : .99) + (sport ? .05 : 0) - (van ? .035 : 0);
  SPEC[id] = car(nome, m, hp, top, v1, gears, drv, wf, mu, model.H * (van ? .34 : high ? .38 : .36), {
    evBase: familia === 'eletrico' ? (id === 'br111' ? .419 : .37) : undefined,
    cyl, idle, red, tone, price: preco, seats: model.atras ? 4 : 2,
    cda: model.W * model.H * (van ? .30 : truck ? .293 : high ? .27 : old ? .272 : .235),
    freq: van || truck ? 1.35 : sport ? 1.72 : old ? 1.43 : 1.53, lock: van ? 40 : 36,
    travel: high ? .22 : van ? .20 : .17, off: high ? (drv === 'a' ? .55 : .32) : .1,
    tough: truck ? 1.32 : high || van ? 1.14 : 1,
  });
  if (id === 'br111') Object.assign(SPEC[id], { wf: .50, h: .445, cda: .51 });
  if (id === 'br103') model.encosto = 20;
}

for (const p of ESPORTIVOS) {
  const {id,nome,m,hp,top,drv,v1,gears,wf,mu,cda,df,freq}=p;
  const {cyl,idle,red,tone}=MOTORES[id], ev=p.motor==='eletrico';
  const centro=Math.min(.49,.45-(freq-1.8)*.105-(ev?.055:0));
  SPEC[id]=car(nome,m,hp,top,ev?v1*1.023:v1,gears,drv,wf,mu,centro,{
    cyl,idle,red,tone,price:p.preco,seats:2,cda,df,freq,off:.025,
    travel:.145-(freq-1.76)*.055,lock:34-4*(freq-1.76),zeta:.43+(freq-1.76)*.07,
    evBase:ev?.34:undefined,
    esportivo:{troca:gears===6?.19:hp<600?.108:.075,eletrico:p.motor==='hibrido'?.21:0,dianteira:wf-.08},
  });
  MODEL[id].encosto=p.encosto;
}
