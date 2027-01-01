// Time of day, weather and the light that follows from them.
import { approach, clamp, damp, lerp, smooth, wrapPi } from '../core/math.ts';
import { U } from '../gfx/materials.ts';
import { Atmosfera } from './atmosfera.ts';
import { CIDADE } from './map.ts';
import type { Sea } from './sea.ts';

export type Weather = 'limpo' | 'nublado' | 'neblina' | 'chuva' | 'temporal';
/** Only the live crossing keeps the weather in flight. The checkpoint
 * still owns the calendar, the time of day and the forecast. */
export interface Frente {
  tempo: number; deriva: number; clima: Weather; mistura: number[];
  chuva: number; umidade: number; espera: number;
}
/** cloud cover, cloud density, fog, rain, wind, sea height, light loss */
const WX: Record<Weather, number[]> = { limpo: [0.3, 0.45, 1, 0, 0.8, 0.45, 0], nublado: [0.86, 0.85, 1.6, 0, 1.2, 0.75, 0.72], neblina: [0.75, 0.6, 7.5, 0, 0.35, 0.3, 0.72], chuva: [1, 1, 3, 0.65, 1.7, 1.1, 0.9], temporal: [1.12, 1.25, 4.4, 1, 3, 1.9, 0.97] };
// sun elevation in degrees -> zenith, horizon, glow, direct light, ambient top, ambient side, ambient bottom, exposure, night
const KEY: [number, number[], number[], number[], number[], number[], number[], number[], number, number][] = [
  [-18, [0.007, 0.012, 0.030], [0.034, 0.040, 0.062], [0, 0, 0], [0.085, 0.115, 0.185], [0.036, 0.048, 0.080], [0.036, 0.044, 0.066], [0.022, 0.024, 0.030], 2.15, 1],
  [-7, [0.024, 0.04, 0.11], [0.26, 0.15, 0.15], [0.7, 0.26, 0.12], [0.02, 0.025, 0.04], [0.09, 0.105, 0.2], [0.11, 0.085, 0.12], [0.05, 0.04, 0.045], 1.65, 0.9],
  [-1, [0.09, 0.15, 0.36], [1.0, 0.46, 0.22], [2.9, 1.05, 0.34], [0.7, 0.24, 0.08], [0.25, 0.29, 0.52], [0.40, 0.26, 0.25], [0.15, 0.1, 0.085], 1.2, 0.5],
  [6, [0.135, 0.265, 0.56], [0.98, 0.66, 0.40], [2.7, 1.3, 0.55], [3.1, 1.66, 0.72], [0.38, 0.45, 0.68], [0.56, 0.44, 0.38], [0.24, 0.17, 0.12], 1.03, 0.06],
  [16, [0.135, 0.315, 0.71], [0.76, 0.72, 0.66], [1.9, 1.2, 0.7], [3.5, 2.5, 1.55], [0.48, 0.56, 0.74], [0.56, 0.53, 0.52], [0.27, 0.215, 0.165], 0.94, 0],
  [32, [0.125, 0.325, 0.8], [0.57, 0.735, 0.92], [1, 0.9, 0.7], [3.5, 3.15, 2.6], [0.51, 0.61, 0.80], [0.52, 0.56, 0.61], [0.27, 0.24, 0.2], 0.88, 0],
  [80, [0.1, 0.29, 0.78], [0.52, 0.7, 0.92], [0.9, 0.85, 0.75], [3.9, 3.7, 3.3], [0.54, 0.63, 0.81], [0.53, 0.57, 0.62], [0.29, 0.26, 0.22], 0.84, 0],
];
export class Env {
  /** Hours, 0..24. */
  time = 16.4; day = 0; weather: Weather = 'limpo'; exposure = 1; night = 0; rain = 0; wind = 0.8; flash = 0; wet = 0; frozen = false; /** Fog multiplier used by missions and photo mode. */ fogMul = 1;
  private w = WX.limpo.slice(); private out = new Array(23).fill(0); private tick = 0; sea: Sea; sunY = 1; secondsPerHour = 75;
  readonly ar = new Atmosfera();
  private chegada = 0;
  private drift = 0;
  private tempoAnterior = 0;
  constructor(sea: Sea) { this.sea = sea; }
  /** Nearest region while moving between cities. */
  regiao?: string;
  frente(gameTime: number): Frente {
    return { tempo: this.tempoAnterior + gameTime, deriva: this.drift, clima: this.weather,
      mistura: this.w.slice(), chuva: this.rain, umidade: this.wet, espera: this.chegada };
  }
  continuar(f: Frente, gameTime: number) {
    this.tempoAnterior = f.tempo - gameTime;
    this.drift = f.deriva;
    if (this.weather !== f.clima) return;
    this.w = f.mistura.slice();
    this.rain = f.chuva;
    this.wet = f.umidade;
    this.chegada = f.espera;
    this.amostra(gameTime);
  }
  private amostra(tempo: number) {
    this.wind = this.w[4];
    this.ar.atualizar(this.regiao ?? CIDADE.id, this.time, tempo + this.tempoAnterior, this.weather, this.wind, this.w[0], this.rain);
  }
  set(w: Weather, now = false) {
    if (now || !WX[w][3]) this.chegada = 0;
    else if (!WX[this.weather][3] && this.rain < 0.05) this.chegada = w === 'temporal' ? 5 : 2;
    this.weather = w;
    if (now) { this.w = WX[w].slice(); this.rain = this.w[3]; this.wet = this.rain > 0 ? 1 : 0; this.amostra(this.sea.time); }
  }
  /** A pose for a cutscene changes only the dial. Rest and travel advance the calendar. */
  avanca(horas: number) {
    const fim = this.time + Math.max(0,horas);
    this.day += Math.floor(fim / 24);
    this.time = fim % 24;
  }
  setTime(h: number) { this.time = ((h % 24) + 24) % 24; }
  /** Natural weather changes: mostly good, with the occasional storm. */
  random(r: number) { const order: [Weather, number][] = CIDADE.clima ? (Object.entries(CIDADE.clima) as [Weather, number][]) : [['limpo', 0.56], ['nublado', 0.18], ['neblina', 0.07], ['chuva', 0.12], ['temporal', 0.07]]; for (const [w, p] of order) { r -= p; if (r <= 0) { this.set(w); return; } } }
  update(dt: number, gameTime: number, origin?: { x: number; z: number }) {
    if (!this.frozen) this.avanca(dt / this.secondsPerHour); const T = WX[this.weather], k = damp(0.12, dt); const w = this.w;
    for (let i = 0; i < 7; i++) w[i] = lerp(w[i], T[i], i === 4 ? damp(0.55, dt) : k);
    // A rajada precede as primeiras gotas. Uma mudança de previsão cancela a frente.
    const inicio = Math.min(dt, this.chegada);
    this.chegada -= inicio;
    this.rain = approach(this.rain, T[3], (dt - inicio) * 0.08);
    this.amostra(gameTime);
    U.uRainRate.value = this.rain;
    // Integrate gusts so changes in speed do not move the whole sky at once.
    this.drift += dt * (.52 * this.ar.velocidade + 2.1 * this.wind);
    const x = origin?.x ?? 0, z = origin?.z ?? 0;
    const skyTime = this.tempoAnterior + gameTime;
    U.uSkyTime.value = skyTime;
    const low = skyTime * 3.6 + this.drift, high = skyTime * 11 + this.drift * .42;
    U.uSkyShift.value.set(x - this.ar.dx * low, z - this.ar.dz * low,
      x - this.ar.dx * high, z - this.ar.dz * high);
    this.wet = approach(this.wet, this.rain > 0.05 ? 1 : 0, dt * (this.rain > 0.05 ? 0.09 : this.ar.secagem));
    this.flash = Math.max(0, this.flash - dt * 5);
    this.sea.amp = w[5] * (CIDADE.costa.length ? 1 : 0.3); this.sea.time = gameTime;
    // sun path: rises in the east (+x) and leans to the north (-z), as in the southern hemisphere
    const a = ((this.time - 6) / 12) * Math.PI, tilt = 0.46; let sx = Math.cos(a), sy = Math.sin(a) * Math.cos(tilt), sz = -Math.sin(a) * Math.sin(tilt) - 0.12; const l = Math.hypot(sx, sy, sz); sx /= l; sy /= l; sz /= l; const el = (Math.asin(sy) * 180) / Math.PI; this.sunY = sy;
    let i = 0; while (i < KEY.length - 2 && el > KEY[i + 1][0]) i++; const A = KEY[i], B = KEY[i + 1], t = clamp((el - A[0]) / (B[0] - A[0]), 0, 1), o = this.out; let n = 0; for (let c = 1; c <= 7; c++) for (let q = 0; q < 3; q++) o[n++] = lerp((A[c] as number[])[q], (B[c] as number[])[q], t); const ex = lerp(A[8], B[8], t); this.night = lerp(A[9], B[9], t);
    // weather: clouds grey the sky, kill the direct light and lift the ambient
    const loss = w[6], g = smooth(0.5, 1, w[0]), day = 1 - this.night;
    const lowSun = (1 - smooth(6, 31, el)) * day * (1 - this.rain);
    const lum = (p: number) => o[p] * 0.2126 + o[p + 1] * 0.7152 + o[p + 2] * 0.0722;
    for (const [p, mul] of [[0, 1.16], [3, 0.88]] as const) {
      const y = lum(p) * mul * (1 - 0.35 * this.rain);
      const grey = g * (p === 0 ? 0.78 : 0.90 - 0.39 * lowSun);
      for (let q = 0; q < 3; q++) o[p + q] = lerp(o[p + q], y * [0.93, 1, 1.09][q], grey);
    }
    for (let q = 0; q < 3; q++) {
      o[6 + q] *= 1 - g * (0.92 - 0.46 * lowSun);
      o[9 + q] *= 1 - loss;
    }
    // Cool skylight in open shade, warmer reflected light close to the ground.
    // Fade the split out at night, when local lamps take over.
    for (const p of [12, 15, 18]) {
      const bounce = p === 18 ? [1.08, 1, .94] : [.85, .94, 1.06];
      const y = lum(p) * (1.05 - 0.25 * this.rain);
      for (let q = 0; q < 3; q++) {
        const tint = lerp(1, bounce[q], day * (1 - .66 * g));
        o[p + q] = lerp(o[p + q], y, g * 0.75) * tint * (1 + .18 * day);
      }
    }
    // Richer zenith in clear air. A cool, broad city sky still illuminates
    // roofs, faces and the sides of cars between the street lamps at night.
    const blue = day * (1 - g);
    o[0] *= 1 - .32 * blue;
    o[1] *= 1 - .16 * blue;
    o[2] *= 1 + .045 * blue;
    for (let q = 0; q < 3; q++) {
      const nightSky = [1.01, 1.13, 1.38][q];
      o[q] *= lerp(1, nightSky, this.night);
      o[3 + q] *= lerp(1, nightSky, this.night);
      for (const p of [12, 15, 18]) o[p + q] *= lerp(1, [1.02, 1.18, 1.56][q], this.night);
    }
    const f = this.flash * this.flash; for (const p of [12, 15]) for (let q = 0; q < 3; q++) o[p + q] += f * [0.7, 0.78, 1][q] * 1.2;
    U.uZen.value.set(o[0], o[1], o[2]); U.uHor.value.set(o[3], o[4], o[5]); U.uGlow.value.set(o[6], o[7], o[8]); U.uSunC.value.set(o[9], o[10], o[11]); U.uAmbT.value.set(o[12], o[13], o[14]); U.uAmbS.value.set(o[15], o[16], o[17]); U.uAmbB.value.set(o[18], o[19], o[20]);
    // The sky always follows the actual sun, even below the horizon.
    // Hand the single shadow map over while both direct lights are dark.
    U.uSolar.value.set(sx, sy, sz);
    const lunar = (this.day + this.time / 24) * 2 * Math.PI / 29.53;
    const ma = a + Math.PI - lunar;
    const moon = U.uMoon.value.set(Math.cos(ma), Math.sin(ma) * Math.cos(tilt),
      -Math.sin(ma) * Math.sin(tilt) + .12).normalize();
    if (el < -5) {
      const phase = clamp(.5 - .5 * moon.dot(U.uSolar.value), 0, 1);
      const gain = smooth(-5, -14, el) * smooth(0, .19, moon.y) * phase;
      U.uSun.value.set(moon.x, Math.max(moon.y, .035), moon.z).normalize();
      U.uSunC.value.set(.085, .115, .185).multiplyScalar(gain * (1 - loss));
    } else {
      U.uSun.value.set(sx, Math.max(sy, .012), sz).normalize();
      U.uSunC.value.multiplyScalar(smooth(-3.5, 1, el));
    }
    U.uGlow.value.multiplyScalar(smooth(-12, -3, el));
    this.exposure = ex * (.92 + .27 * g * day + (.13 + .12 * g) * this.night);
    const fog = w[2] * this.fogMul * (CIDADE.ar ?? 1) * (1 + 0.5 * smooth(8, -2, Math.abs(el)) * 0.6); U.uAtm.value.set(0.00036 * fog, 0.0075 / Math.sqrt(fog), this.wet, this.night); U.uWind.value.set(this.ar.dx, this.ar.dz, this.wind, this.ar.rajada); U.uCloud.value.set(w[0], w[1], lerp(1, 0.9, g), f); U.uTime.value = gameTime; U.uSeaAmp.value = this.sea.amp; this.tick++;
  }
  /** Compass-like clock for the interface. */
  clock(): string { const m = Math.floor(this.time * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
}
export { wrapPi };
